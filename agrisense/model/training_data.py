"""Frozen PlantVillage manifest and bounded image streaming for the baseline."""

from dataclasses import dataclass
from hashlib import file_digest, sha256
from io import BytesIO
import json
from pathlib import Path, PurePosixPath

import numpy as np
import tensorflow as tf

from agrisense.model.image_input import decode_rgb
from agrisense.model.labels import PLANT_VILLAGE_CLASSES

PACKAGE = Path(__file__).resolve().parents[1]
FROZEN_DATASET = PACKAGE / "data/prepared/plantvillage/plantvillage-color-v2"
IMAGE_ROOT = PACKAGE / "data/raw/plantvillage/color"
FROZEN_SHA256 = "90efe911a31226a0e226f60a0b096c9367b984a088b31268f69ebc50df0aa634"
SPLIT_COUNTS = {"train": 38830, "validation": 7725, "test": 7729}


def file_sha256(path: Path) -> str:
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest()


@dataclass(frozen=True)
class Sample:
    path: str
    class_index: int
    sha256: str
    verified_group: str


def _sample(row: dict) -> Sample:
    index = row["class_index"]
    relative = PurePosixPath(row["source_path"])
    if type(index) is not int or not 0 <= index < len(PLANT_VILLAGE_CLASSES):
        raise ValueError("Invalid class index in the manifest.")
    if (relative.is_absolute() or len(relative.parts) != 2 or ".." in relative.parts
            or "\\" in row["source_path"] or ":" in row["source_path"]
            or row["class_name"] != PLANT_VILLAGE_CLASSES[index]
            or relative.parts[0] != row["class_name"]):
        raise ValueError("Invalid image path or class in the manifest.")
    if row["validation_status"] != "valid" or row["exclusion_reason"] is not None:
        raise ValueError("A selected manifest image was excluded or invalid.")
    group = ""
    if row["grouping_review_status"] == "verified_leaf":
        group = row["split_group_id"]
        if not group:
            raise ValueError("A verified leaf has no split group.")
    if row["partition"] != "train" and not group:
        raise ValueError("Unverified leaf in a held-out partition.")
    return Sample(relative.as_posix(), index, row["file_sha256"], group)


def read_frozen_splits(dataset: Path, expected_sha256: str, partitions: tuple[str, ...]) -> dict[str, list[Sample]]:
    if dataset.resolve() != FROZEN_DATASET.resolve() or expected_sha256.lower() != FROZEN_SHA256:
        raise ValueError("Supply the approved PlantVillage color v2 directory and SHA-256.")
    if not partitions or len(set(partitions)) != len(partitions) or set(partitions) - SPLIT_COUNTS.keys():
        raise ValueError("Select known, unique manifest partitions.")
    manifest = dataset / "manifest.jsonl"
    # Verify and parse the same bytes; no source image path is opened here.
    raw_manifest = manifest.read_bytes()
    if sha256(raw_manifest).hexdigest() != FROZEN_SHA256:
        raise ValueError("Frozen v2 manifest SHA-256 mismatch.")
    labels = json.loads((dataset / "class_labels.json").read_text(encoding="utf-8"))
    if labels["class_names_by_index"] != PLANT_VILLAGE_CLASSES:
        raise ValueError("Frozen class order differs from the model taxonomy.")
    splits = {partition: [] for partition in partitions}
    for line in BytesIO(raw_manifest):
        row = json.loads(line)
        if row["partition"] in splits:
            splits[row["partition"]].append(_sample(row))
    for partition, samples in splits.items():
        if len(samples) != SPLIT_COUNTS[partition]:
            raise ValueError(f"Unexpected number of samples in {partition}.")
    return splits


def audited_image_root(root: Path) -> Path:
    resolved = root.resolve(strict=True)
    if resolved != IMAGE_ROOT.resolve(strict=True):
        raise ValueError("Use the original audited PlantVillage RGB color directory.")
    return resolved


def decode_verified_rgb(root: Path, relative: str, expected_sha256: str) -> np.ndarray:
    target = (root / relative).resolve(strict=True)
    if not target.is_relative_to(root) or target.parent != root / PurePosixPath(relative).parts[0]:
        raise ValueError(f"Image path escapes its audited class directory: {relative}")
    data = target.read_bytes()
    if sha256(data).hexdigest() != expected_sha256:
        raise ValueError(f"Source image SHA-256 mismatch: {relative}")
    return decode_rgb(data)


def batches(root: Path, samples: list[Sample], batch_size: int, *, shuffle_seed: int | None = None,
            completed_shuffle_epochs: int = 0):
    if batch_size < 1 or not samples:
        raise ValueError("A positive batch size and a nonempty partition are required.")
    if completed_shuffle_epochs < 0 or (completed_shuffle_epochs and shuffle_seed is None):
        raise ValueError("Shuffle replay requires an explicit seed and nonnegative epoch count.")
    dataset = tf.data.Dataset.from_tensor_slices((
        [s.path for s in samples],
        tf.constant([s.class_index for s in samples], dtype=tf.int32),
        [s.sha256 for s in samples],
        [s.verified_group for s in samples],
    ))
    if shuffle_seed is not None:
        # Shuffle file references before decoding, never the pixel arrays.
        dataset = dataset.shuffle(len(samples), seed=shuffle_seed, reshuffle_each_iteration=True)
        # Consume previous permutations before the decoder is attached.
        for _ in range(completed_shuffle_epochs):
            for _ in dataset:
                pass

    def decode(relative, digest):
        return decode_verified_rgb(root, relative.decode("utf-8"), digest.decode("ascii"))

    def map_image(relative, label, digest, group):
        image = tf.numpy_function(decode, [relative, digest], tf.float32)
        image.set_shape((160, 160, 3))
        return image, label, group

    options = tf.data.Options()
    options.deterministic = True
    options.threading.private_threadpool_size = 2
    options.threading.max_intra_op_parallelism = 1
    return dataset.map(map_image, num_parallel_calls=2).batch(batch_size).prefetch(1).with_options(options)


def configure_execution(device: str, seed: int) -> None:
    if device == "cpu":
        tf.config.set_visible_devices([], "GPU")
    elif device == "gpu" and not tf.config.list_physical_devices("GPU"):
        raise RuntimeError("GPU requested, but TensorFlow did not detect a GPU.")
    tf.keras.utils.set_random_seed(seed)
    tf.config.experimental.enable_op_determinism()
