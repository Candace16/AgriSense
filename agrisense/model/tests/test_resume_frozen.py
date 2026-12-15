"""Verify resumed random streams and the epoch ceiling without fitting a model."""

from pathlib import Path
import unittest
from unittest.mock import Mock, patch

import numpy as np
import tensorflow as tf

from agrisense.model.resume_frozen import FrozenContinuation
from agrisense.model.train import training_batches
from agrisense.model.training_data import Sample, batches


class FrozenResumeTests(unittest.TestCase):
    def test_metadata_replay_advances_shuffle_without_decoding_a_previous_epoch(self):
        samples = [Sample(f"fixture/{i}.jpg", i, "", "") for i in range(12)]

        def sequence(dataset):
            return [int(label) for _, labels, _ in dataset for label in labels.numpy()]

        with patch("agrisense.model.training_data.decode_verified_rgb") as decoder:
            decoder.return_value = np.zeros((160, 160, 3), dtype=np.float32)
            tf.keras.utils.set_random_seed(42)
            complete = batches(Path("."), samples, 4, shuffle_seed=42)
            first, second = sequence(complete), sequence(complete)
            self.assertNotEqual(first, second)
            decoder.reset_mock()
            tf.keras.utils.set_random_seed(42)
            resumed = batches(Path("."), samples, 4, shuffle_seed=42, completed_shuffle_epochs=1)
            self.assertEqual(decoder.call_count, 0)
            self.assertEqual(sequence(resumed), second)
            self.assertEqual(decoder.call_count, len(samples))

    def test_augmenter_cursor_matches_the_next_batch_of_an_uninterrupted_stream(self):
        image = np.arange(160 * 160 * 3, dtype=np.float32).reshape(160, 160, 3) % 256
        fixture = tf.data.Dataset.from_tensor_slices((np.stack([image] * 3), [0, 0, 0], ["x"] * 3)).batch(1)
        baseline = iter(training_batches(fixture, 42))
        next(baseline)
        next(baseline)
        expected = next(baseline)[0]
        resumed = next(iter(training_batches(fixture, 42, completed_batches=2)))[0]
        np.testing.assert_array_equal(expected, resumed)

    def test_frozen_resume_refuses_restart_and_epoch_six(self):
        monitor = Mock()
        cb = FrozenContinuation(monitor, None, Path("."), "frozen", {})
        with self.assertRaisesRegex(RuntimeError, "epoch range"):
            cb.on_epoch_begin(0)
        cb.epochs_started[:] = [2, 3, 4, 5]
        with self.assertRaisesRegex(RuntimeError, "epoch range"):
            cb.on_epoch_begin(5)
        monitor.guard.assert_not_called()


if __name__ == "__main__":
    unittest.main()
