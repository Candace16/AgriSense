"""Exercise the benchmark stopping boundary without fitting a real model."""

from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

from agrisense.model.benchmark import MIB, OneEpochProgress, resource_stop_reason
from agrisense.model.train import train


class BenchmarkBoundaryTests(unittest.TestCase):
    def args(self):
        return SimpleNamespace(
            benchmark_one_epoch=True, epochs_head=1, epochs_finetune=0, device="cpu",
            seed=42, batch_size=16, class_weight="none", run_dir=Path("unused"),
            dataset=Path("manifest-dir"), dataset_sha256="a" * 64, image_root=Path("rgb"),
            weights=Path("backbone.h5"), weights_sha256="b" * 64,
        )

    def test_benchmark_rejects_any_finetuning_or_extra_head_epoch(self):
        for name, value in [("epochs_finetune", 10), ("epochs_head", 2), ("batch_size", 8)]:
            args = self.args()
            setattr(args, name, value)
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "approved benchmark"):
                train(args)

    def test_benchmark_branch_cannot_reach_full_training_or_threshold_selection(self):
        args = self.args()
        sample = SimpleNamespace(class_index=0)
        with (
            TemporaryDirectory() as temporary,
            patch("agrisense.model.train.training_run_dir", return_value=Path(temporary) / "once"),
            patch("agrisense.model.train.read_frozen_splits", return_value={"train": [sample], "validation": [sample]}),
            patch("agrisense.model.train.audited_image_root", return_value=args.image_root),
            patch("agrisense.model.train.configure_execution"),
            patch("agrisense.model.train.create_crop_disease_model"),
            patch("agrisense.model.train.batches"),
            patch("agrisense.model.train.training_batches"),
            patch("agrisense.model.train.run_frozen_benchmark") as benchmark,
            patch("agrisense.model.train.run_stage") as full_schedule,
            patch("agrisense.model.train.enable_upper_backbone") as unfreeze,
            patch("agrisense.model.train.select_validation_thresholds") as choose_threshold,
            patch("agrisense.model.train.read_frozen_splits", return_value={"train": [sample], "validation": [sample]}) as splits,
        ):
            train(args)
            splits.assert_called_once_with(args.dataset, args.dataset_sha256, ("train", "validation"))
            benchmark.assert_called_once()
            self.assertEqual(benchmark.call_args.args[-1], 1)
            full_schedule.assert_not_called()
            unfreeze.assert_not_called()
            choose_threshold.assert_not_called()
            self.assertFalse((Path(temporary) / "once/selected").exists())

    def test_second_epoch_is_rejected_and_resource_cutoffs_are_enforced(self):
        callback = OneEpochProgress(Mock(), 2427)
        callback.on_epoch_begin(0)
        with self.assertRaisesRegex(RuntimeError, "only one epoch"):
            callback.on_epoch_begin(1)
        resources = {"disk_free_bytes": 2048 * MIB, "commit_available_bytes": 1024 * MIB}
        self.assertIsNone(resource_stop_reason(resources, 2))
        self.assertIn("physical memory", resource_stop_reason(resources, 3))
        self.assertIn("commit", resource_stop_reason({**resources, "commit_available_bytes": 1}, 0))
        self.assertIn("drive", resource_stop_reason({**resources, "disk_free_bytes": 1}, 0))


if __name__ == "__main__":
    unittest.main()
