"""Read-only and mocked checks for the separate fine-tuning entry point."""
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

from agrisense.model import finetune


def reading(available_mib):
    return {
        "physical_available_bytes": available_mib * finetune.MIB,
        "commit_available_bytes": 4096 * finetune.MIB,
        "disk_free_bytes": 4096 * finetune.MIB,
        "rss_bytes": 123, "process_peak_rss_bytes": 456,
        "host_cpu_idle_ticks": 0, "host_cpu_total_ticks": 0,
    }


class FineTuneTests(unittest.TestCase):
    def test_inspect_cannot_enter_launch_or_split_loading(self):
        model = Mock(input_shape=(None, 160, 160, 3), output_shape=(None, 38))
        model.get_layer.return_value = SimpleNamespace(layers=[], trainable=True)
        model.optimizer.iterations.numpy.return_value = 0
        model.optimizer.learning_rate.numpy.return_value = 1e-5
        with (patch("sys.argv", ["finetune", "inspect"]),
              patch("sys.stdout", new_callable=StringIO) as output,
              patch.object(finetune, "verify_inputs", return_value={"manifest": "verified"}),
              patch.object(finetune, "prepare_model", return_value=(model, {"selected_layers": []})),
              patch.object(finetune, "launch") as launch,
              patch.object(finetune, "read_frozen_splits") as splits):
            finetune.main()
        launch.assert_not_called()
        splits.assert_not_called()
        self.assertIn('"manifest": "verified"', output.getvalue())

    def test_checkpoint_and_manifest_mismatches_fail(self):
        actual = finetune.file_sha256
        for path in (finetune.CHECKPOINT, finetune.FROZEN_DATASET / "manifest.jsonl"):
            with (self.subTest(path=path.name),
                  patch.object(finetune, "file_sha256", side_effect=lambda candidate:
                               "0" * 64 if candidate == path else actual(candidate))):
                with self.assertRaisesRegex(ValueError, path.name):
                    finetune.verify_inputs()

    def test_epochs_have_separate_repeatable_seed_streams(self):
        first = finetune.epoch_seeds(1)
        self.assertEqual(first, finetune.epoch_seeds(1))
        self.assertEqual(len(set(first.values())), 3)
        self.assertTrue(set(first.values()).isdisjoint(finetune.epoch_seeds(2).values()))

    def test_too_little_ram_prevents_model_loading_or_directory_creation(self):
        reader = Mock()
        reader.read.return_value = reading(3071)
        output = finetune.RUNS / "mock-never-created"
        with (patch.object(finetune, "check_new_run", return_value=output),
              patch.object(finetune, "WindowsResources", return_value=reader),
              patch.object(finetune, "verify_inputs") as verify,
              patch.object(finetune, "prepare_model") as prepare):
            with self.assertRaisesRegex(RuntimeError, "3 GiB"):
                finetune.launch(output, 1)
        verify.assert_not_called()
        prepare.assert_not_called()
        self.assertFalse(output.exists())
        reader.read.return_value = reading(3072)
        self.assertEqual(finetune.require_headroom(reader, output.parent), reading(3072))

    def test_sustained_ram_limit_is_latched_and_benchmark_default_is_unchanged(self):
        reader = Mock()
        reader.read.side_effect = [reading(mib) for mib in (767, 767, 768, 700, 700, 700, 999)]
        monitor = finetune.ResourceMonitor(Path("."), min_ram_mib=768, reader=reader)
        monitor.output = StringIO()
        for _ in range(5):
            monitor._sample()
            monitor.guard()
        for _ in range(2):
            monitor._sample()
            with self.assertRaisesRegex(RuntimeError, "below 768 MiB"):
                monitor.guard()
        standard = finetune.ResourceMonitor(Path("."), reader=reader)
        self.assertEqual(standard.min_ram_mib, 192)

    def test_disk_pressure_stops_monitor(self):
        reader = Mock()
        reader.read.return_value = {**reading(3072), "disk_free_bytes": finetune.MIB}
        monitor = finetune.ResourceMonitor(Path("."), min_ram_mib=768, reader=reader)
        monitor.output = StringIO()
        monitor._sample()
        with self.assertRaisesRegex(RuntimeError, "drive free space"):
            monitor.guard()

    def test_output_protection_refuses_the_frozen_run_and_nested_destinations(self):
        for directory in (finetune.SOURCE, finetune.SOURCE / "reports/unapproved",
                          finetune.RUNS.parent / "wrong-dataset"):
            with self.subTest(directory=directory):
                with self.assertRaises(FileExistsError):
                    finetune.check_new_run(directory)
        unused = finetune.RUNS / "mock-output-check"
        self.assertEqual(finetune.check_new_run(unused), unused.resolve())
        self.assertFalse(unused.exists())

    def test_interrupted_save_never_publishes_or_overwrites_an_epoch(self):
        with TemporaryDirectory() as directory:
            output = Path(directory)
            (output / "checkpoints/epoch-001").mkdir(parents=True)
            model = Mock()
            with self.assertRaises(FileExistsError):
                finetune.save_epoch(model, output, {"epoch": 1}, {})
            model.save.assert_not_called()
            model.save.side_effect = KeyboardInterrupt()
            with self.assertRaises(KeyboardInterrupt):
                finetune.save_epoch(model, output, {"epoch": 2}, {})
            self.assertFalse((output / "checkpoints/epoch-002").exists())
            self.assertTrue((output / "checkpoints/epoch-001").is_dir())

    def test_mocked_epoch_uses_only_one_fit_and_persists_epoch_state(self):
        model = Mock()
        model.optimizer.iterations.numpy.side_effect = [0, finetune.STEPS]
        model.fit.return_value = SimpleNamespace(history={"loss": [0.5]})
        dropout = model.get_layer.return_value.seed_generator.state
        dropout.numpy.return_value.tolist.return_value = [162, finetune.STEPS]
        report = {"image_support": 7725, "validated_classes": 31, "macro_f1": 0.8, "loss": 0.5}
        with (patch.object(finetune.tf.keras.utils, "set_random_seed") as seed,
              patch.object(finetune, "batches", return_value="mock-batches") as batches,
              patch.object(finetune, "training_batches", return_value="mock-augmented") as augment,
              patch.object(finetune, "stream_evaluation") as evaluate,
              patch.object(finetune, "save_epoch") as save,
              patch.object(finetune, "monotonic", side_effect=[10, 20, 20, 25])):
            evaluate.return_value.report.return_value = report
            result = finetune.run_epoch(model, "mock-root", "mock-train", "mock-val", Mock(), "mock-output", 1)
        seed.assert_called_once_with(142)
        dropout.assign.assert_called_once_with([162, 0])
        batches.assert_called_once_with("mock-root", "mock-train", 8, shuffle_seed=142)
        augment.assert_called_once_with("mock-batches", 152)
        model.fit.assert_called_once()
        self.assertEqual(model.fit.call_args.kwargs["initial_epoch"], 0)
        self.assertEqual(model.fit.call_args.kwargs["epochs"], 1)
        self.assertEqual(evaluate.call_args.args[-1], "mock-val")
        self.assertEqual(save.call_args.args[2]["optimizer_iterations"], finetune.STEPS)
        self.assertEqual(save.call_args.args[2]["validation_seconds"], 5)
        self.assertEqual(save.call_args.args[2]["next_epoch_seeds"], finetune.epoch_seeds(2))
        self.assertEqual(result["validation_macro_f1"], 0.8)
