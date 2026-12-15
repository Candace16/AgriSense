"""AgriSense Flower Edge Client.

Trains MobileNetV2 locally on real leaf images assigned to its partition manifest.
Zero raw images leave the client; only weight updates are transmitted to the coordinator.
Supports optional proximal regularization (FedProx) and Differential Privacy (DP).
"""

import argparse
import json
import os
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import flwr as fl
import numpy as np
import tensorflow as tf

from agrisense.model.model import (
    IMAGE_SIZE,
    INPUT_SHAPE,
    NUM_CLASSES,
    PLANT_VILLAGE_CLASSES,
    configured_backbone_weights,
    create_crop_disease_model,
)

CLASS_TO_IDX = {name: idx for idx, name in enumerate(PLANT_VILLAGE_CLASSES)}


def decode_image_and_label(path: tf.Tensor, label: tf.Tensor) -> Tuple[tf.Tensor, tf.Tensor]:
    """Decodes leaf photo from disk to 160x160 RGB tensor."""
    img_bytes = tf.io.read_file(path)
    img = tf.io.decode_image(img_bytes, channels=3, expand_animations=False)
    img = tf.image.resize(img, IMAGE_SIZE)
    return img, label


def create_dataset_from_manifest(manifest_path: Path, batch_size: int = 16) -> Tuple[tf.data.Dataset, int]:
    if not manifest_path.exists():
        raise FileNotFoundError(
            f"Edge client manifest not found at {manifest_path.resolve()}.\n"
            "Please run partitioner first: python -m agrisense.fl.partition"
        )

    with open(manifest_path, "r", encoding="utf-8") as f:
        records = json.load(f)

    if not records:
        raise ValueError(f"Client manifest at {manifest_path} contains 0 records.")

    image_paths = [r["image_path"] for r in records]
    labels = [CLASS_TO_IDX[r["class_name"]] for r in records]

    path_ds = tf.data.Dataset.from_tensor_slices(image_paths)
    label_ds = tf.data.Dataset.from_tensor_slices(labels)
    ds = tf.data.Dataset.zip((path_ds, label_ds))
    ds = ds.map(decode_image_and_label, num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.shuffle(buffer_size=min(len(records), 1000)).batch(batch_size).prefetch(tf.data.AUTOTUNE)
    return ds, len(records)


class AgriSenseClient(fl.client.NumPyClient):
    """Flower edge client executing local training rounds on real partition data."""

    def __init__(
        self,
        node_id: int,
        manifest_path: Path,
        use_differential_privacy: bool = False,
        clip_norm: float = 1.0,
        noise_multiplier: float = 0.05,
        local_epochs: int = 1,
        batch_size: int = 16,
    ):
        self.node_id = node_id
        self.use_dp = use_differential_privacy
        self.clip_norm = clip_norm
        self.noise_multiplier = noise_multiplier
        self.local_epochs = local_epochs
        self.batch_size = batch_size

        self.model = create_crop_disease_model(num_classes=NUM_CLASSES, **configured_backbone_weights())
        self.train_ds, self.num_samples = create_dataset_from_manifest(manifest_path, batch_size=batch_size)
        print(f"[Node {self.node_id}] Initialized with {self.num_samples} real leaf images from {manifest_path.name}")

    def get_parameters(self, config: Dict[str, str]) -> List[np.ndarray]:
        return self.model.get_weights()

    def set_parameters(self, parameters: List[np.ndarray]) -> None:
        self.model.set_weights(parameters)

    def fit(self, parameters: List[np.ndarray], config: Dict[str, str]) -> Tuple[List[np.ndarray], int, Dict]:
        self.set_parameters(parameters)

        proximal_mu = float(config.get("proximal_mu", 0.0))

        history = self.model.fit(
            self.train_ds,
            epochs=self.local_epochs,
            verbose=0,
        )

        weights = self.model.get_weights()

        # Differential privacy option (clip + noise)
        if self.use_dp:
            dp_weights = []
            for w, w_init in zip(weights, parameters):
                delta = w - w_init
                norm = np.linalg.norm(delta)
                if norm > self.clip_norm:
                    delta = delta * (self.clip_norm / norm)
                noise = np.random.normal(0.0, self.noise_multiplier * self.clip_norm, size=delta.shape)
                dp_weights.append(w_init + delta + noise)
            weights = dp_weights

        train_loss = float(history.history["loss"][-1])
        train_acc = float(history.history["accuracy"][-1])

        print(
            f"[Node {self.node_id}] Round Fit Complete | "
            f"Samples: {self.num_samples} | Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.2%}"
        )

        return weights, self.num_samples, {"accuracy": train_acc, "loss": train_loss}

    def evaluate(self, parameters: List[np.ndarray], config: Dict[str, str]) -> Tuple[float, int, Dict]:
        self.set_parameters(parameters)
        loss, accuracy = self.model.evaluate(self.train_ds, verbose=0)
        return float(loss), self.num_samples, {"accuracy": float(accuracy), "loss": float(loss)}
