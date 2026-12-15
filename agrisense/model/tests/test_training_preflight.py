"""CPU preflight. Never fits a model or reads real validation or test images."""

import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import h5py
import numpy as np
from PIL import Image
import tensorflow as tf

from agrisense.model.evaluate import frozen_selection, write_json
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.model.metrics import Evaluation, select_validation_thresholds, stream_evaluation
from agrisense.model.model import BACKBONE_NAME, create_crop_disease_model, enable_upper_backbone
from agrisense.model.train import ValidationCheckpoint, training_batches
from agrisense.model.training_data import (
    FROZEN_DATASET, FROZEN_SHA256, IMAGE_ROOT, PACKAGE, _sample,
    audited_image_root, batches, configure_execution, decode_verified_rgb, file_sha256,
    read_frozen_splits,
)

WEIGHTS = PACKAGE.parent / "artifacts/pretrained/mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_160_no_top.h5"


class TrainingPreflight(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        configure_execution("cpu", 42)
        cls.weight_hash = WEIGHTS.with_suffix(".h5.sha256").read_text(encoding="ascii").strip()
        cls.root = audited_image_root(IMAGE_ROOT)
        cls.train_records = read_frozen_splits(FROZEN_DATASET, FROZEN_SHA256, ("train",))["train"]

    def test_frozen_manifest_and_label_order(self):
        self.assertEqual(file_sha256(FROZEN_DATASET / "manifest.jsonl"), FROZEN_SHA256)
        self.assertEqual(len(self.train_records), 38830)
        self.assertEqual(len(set(PLANT_VILLAGE_CLASSES)), 38)
        self.assertEqual({s.class_index for s in self.train_records}, set(range(38)))
        with self.assertRaises(ValueError):
            read_frozen_splits(FROZEN_DATASET, "0" * 64, ("train",))
        row = {
            "class_index": 0, "class_name": PLANT_VILLAGE_CLASSES[0],
            "source_path": PLANT_VILLAGE_CLASSES[0] + "/../../outside.png",
        }
        with self.assertRaises(ValueError):
            _sample(row)
        # The training interface must not request the test partition.
        with patch("agrisense.model.train.read_frozen_splits", side_effect=ValueError("stop before images")) as load:
            from types import SimpleNamespace
            from agrisense.model.train import train
            args = SimpleNamespace(batch_size=16, epochs_head=5, epochs_finetune=10,
                                   run_dir=PACKAGE.parent / "runs/preflight-no-write",
                                   dataset=FROZEN_DATASET, dataset_sha256=FROZEN_SHA256)
            with self.assertRaisesRegex(ValueError, "stop before images"):
                train(args)
            load.assert_called_once_with(FROZEN_DATASET, FROZEN_SHA256, ("train", "validation"))

    def test_training_batch_matches_inference_rgb_resize_and_manifest_labels(self):
        records = self.train_records[:3]
        images, indices, _ = next(iter(batches(self.root, records, 3)))
        self.assertEqual(images.shape, (3, 160, 160, 3))
        self.assertEqual(images.dtype, tf.float32)
        self.assertEqual(indices.numpy().tolist(), [s.class_index for s in records])
        for image, sample in zip(images, records):
            # Match the existing API's Pillow RGB conversion and bilinear resizing.
            with Image.open(self.root / sample.path) as photo:
                if photo.mode != "RGB":
                    photo = photo.convert("RGB")
                expected = np.asarray(photo.resize((160, 160), Image.Resampling.BILINEAR), dtype=np.float32)
            np.testing.assert_array_equal(image.numpy(), expected)
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            decode_verified_rgb(self.root, records[0].path, "0" * 64)

    def test_seeds_produce_identical_training_batch_order_and_synthetic_augmentation(self):
        def first_images():
            return next(iter(batches(self.root, self.train_records[:12], 2, shuffle_seed=42)))[0].numpy()

        np.testing.assert_array_equal(first_images(), first_images())
        image = np.arange(160 * 160 * 3, dtype=np.float32).reshape(1, 160, 160, 3) % 256
        synthetic = tf.data.Dataset.from_tensor_slices((image, [0], ["fixture"])).batch(1)
        first = next(iter(training_batches(synthetic, 42)))[0].numpy()
        second = next(iter(training_batches(synthetic, 42)))[0].numpy()
        np.testing.assert_array_equal(first, second)
        self.assertFalse(np.array_equal(first, image))
        self.assertTrue(np.all((first >= 0) & (first <= 255)))

    def test_missing_or_bad_weights_fail_without_model_construction(self):
        with tempfile.TemporaryDirectory() as tmp:
            with patch("tensorflow.keras.applications.MobileNetV2") as network_path:
                with self.assertRaises(FileNotFoundError):
                    create_crop_disease_model(weights_path=Path(tmp) / "missing.h5", weights_sha256=self.weight_hash)
                with self.assertRaisesRegex(ValueError, "SHA-256"):
                    create_crop_disease_model(weights_path=WEIGHTS, weights_sha256="0" * 64)
                bad = Path(tmp) / "bad.h5"
                bad.write_bytes(b"invalid")
                with self.assertRaisesRegex(ValueError, "HDF5"):
                    create_crop_disease_model(weights_path=bad, weights_sha256=file_sha256(bad))
                alternate = Path(tmp) / "alternate.h5"
                alternate.write_bytes(b"\x89HDF\r\n\x1a\n" + b"unapproved contents")
                with self.assertRaisesRegex(ValueError, "not the approved"):
                    create_crop_disease_model(weights_path=alternate, weights_sha256=file_sha256(alternate))
                network_path.assert_not_called()

    def test_official_weights_cpu_forward_rescaling_and_save_reload(self):
        self.assertEqual(file_sha256(WEIGHTS), self.weight_hash)
        with h5py.File(WEIGHTS, "r") as handle:
            self.assertGreater(len(handle.keys()), 0)
        self.assertTrue(tf.config.list_physical_devices("CPU"))
        self.assertEqual(tf.config.get_visible_devices("GPU"), [])
        model = create_crop_disease_model(weights_path=WEIGHTS, weights_sha256=self.weight_hash)
        first = model.layers[1]
        self.assertEqual(first.name, "mobilenet_preprocessing")
        values = first(tf.constant([0., 127.5, 255.])).numpy()
        np.testing.assert_allclose(values, [-1, 0, 1], atol=1e-6)
        expected = next(iter(batches(self.root, self.train_records[:1], 1)))[0]
        outputs = model(expected, training=False)
        self.assertEqual(outputs.shape, (1, 38))
        np.testing.assert_allclose(np.asarray(outputs).sum(), 1.0, atol=1e-5)
        self.assertIn("CPU", outputs.device)
        self.assertFalse(model.get_layer(BACKBONE_NAME).trainable)
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "forward-only.keras"
            model.save(target)
            loaded = tf.keras.models.load_model(target, compile=False)
            np.testing.assert_allclose(loaded(expected, training=False), outputs, atol=1e-6)
        enable_upper_backbone(model)
        backbone = model.get_layer(BACKBONE_NAME)
        self.assertTrue(any(layer.trainable and layer.weights for layer in backbone.layers[-30:]))
        self.assertFalse(any(layer.trainable for layer in backbone.layers[:-30]))
        self.assertFalse(any(layer.trainable for layer in backbone.layers
                             if isinstance(layer, tf.keras.layers.BatchNormalization)))


class SyntheticEvaluationTests(unittest.TestCase):
    def test_full_taxonomy_streaming_metrics_and_abstention(self):
        outputs = np.zeros((4, 38), np.float32)
        outputs[0, [0, 1]] = [0.9, 0.1]
        outputs[1, [0, 1]] = [0.8, 0.2]
        outputs[2, [5, 1, 0]] = [0.6, 0.3, 0.1]
        outputs[3, [0, 1]] = [0.55, 0.45]
        synthetic = tf.data.Dataset.from_tensor_slices((
            outputs, tf.constant([0, 0, 1, 1]), ["leaf-a", "leaf-a", "leaf-b", "leaf-c"],
        )).batch(2)

        def synthetic_model(inputs, training):
            self.assertFalse(training)
            return inputs

        accumulated = stream_evaluation(synthetic_model, synthetic)
        report = accumulated.report()
        self.assertEqual(report["accuracy"], 0.5)
        self.assertEqual(report["top3_accuracy"], 1.0)
        self.assertEqual(report["verified_group_support"], 3)
        self.assertEqual(report["confusion_matrix"][1][5], 1)
        self.assertAlmostEqual(report["macro_f1"], 0.4)
        self.assertAlmostEqual(report["weighted_f1"], 0.4)
        self.assertEqual(report["per_class"][PLANT_VILLAGE_CLASSES[5]]["status"], "unvalidated")
        self.assertIsNone(report["per_class"][PLANT_VILLAGE_CLASSES[5]]["f1"])
        self.assertEqual(report["per_class"][PLANT_VILLAGE_CLASSES[5]]["predicted_images"], 1)
        policy = select_validation_thresholds(accumulated)
        self.assertEqual(policy["source_partition"], "validation")
        self.assertGreaterEqual(policy["selected"]["coverage"], 0.70)
        self.assertIsNone(accumulated.abstention(1.0, 1.0)["accepted_accuracy"])

    def test_rejects_malformed_predictions(self):
        stats = Evaluation()
        with self.assertRaises(ValueError):
            stats.update([0], np.ones((1, 37)), ["synthetic"])

    def test_checkpoint_ranking_uses_macro_f1_then_lower_validation_loss(self):
        class MemoryModel:
            stop_training = False

            def save(self, path):
                with path.open("xb") as stream:
                    stream.write(b"synthetic checkpoint")

        with tempfile.TemporaryDirectory() as tmp:
            cb = ValidationCheckpoint(None, Path(tmp), "fixture", patience=2)
            cb.set_model(MemoryModel())
            from unittest.mock import Mock
            reports = [
                Mock(report=lambda f=f, loss=l: {"macro_f1": f, "loss": loss})
                for f, l in [(0.5, 0.4), (0.4, 0.1), (0.5, 0.3), (0.5, 0.35), (0.49, 0.1)]
            ]
            with patch("agrisense.model.train.stream_evaluation", side_effect=reports):
                for epoch in range(5):
                    cb.on_epoch_end(epoch, {})
            self.assertEqual(cb.best_path.name, "fixture-epoch-003.keras")
            self.assertEqual(len(list(Path(tmp).glob("*.keras"))), 2)
            self.assertTrue(cb.model.stop_training)

    def test_final_selection_gate_refuses_missing_or_tampered_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            run = Path(tmp)
            parent = run / "selected"
            parent.mkdir()
            with self.assertRaises(FileNotFoundError):
                frozen_selection(run, FROZEN_SHA256)
            model = parent / "best.keras"
            model.write_bytes(b"fixture, no weights")
            thresholds = parent / "thresholds.json"
            rule = {"confidence_threshold": 0.65, "top_two_margin": 0.04}
            write_json(thresholds, {"source_partition": "validation", "selected": rule})
            write_json(parent / "selection.json", {
                "source_partition": "validation", "manifest_sha256": FROZEN_SHA256,
                "model_sha256": file_sha256(model), "thresholds_sha256": file_sha256(thresholds),
            })
            self.assertEqual(frozen_selection(run, FROZEN_SHA256), (model, rule))
            model.write_bytes(b"tampered fixture")
            with self.assertRaisesRegex(ValueError, "has changed"):
                frozen_selection(run, FROZEN_SHA256)


if __name__ == "__main__":
    unittest.main()
