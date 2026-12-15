"""AgriSense MobileNetV2 architecture with explicit offline backbone weights."""

from hashlib import sha256
import os
from pathlib import Path

from agrisense.model.labels import PLANT_VILLAGE_CLASSES

IMAGE_SIZE = (160, 160)
INPUT_SHAPE = (*IMAGE_SIZE, 3)
NUM_CLASSES = len(PLANT_VILLAGE_CLASSES)
BACKBONE_NAME = "mobilenetv2_1.00_160"
APPROVED_BACKBONE_SHA256 = "1e9310d901d6e4346c8b4d89ad04267c3299ccf252dbe2641dd2b0eb048bf04e"

try:
    import tensorflow as tf
except ImportError:
    tf = None


def verify_backbone_weights(path: str | Path, expected_sha256: str) -> Path:
    if not isinstance(expected_sha256, str) or len(expected_sha256) != 64:
        raise ValueError("Supply the verified local backbone SHA-256.")
    resolved = Path(path).resolve(strict=True)
    digest = sha256()
    with resolved.open("rb") as weights:
        if weights.read(8) != b"\x89HDF\r\n\x1a\n":
            raise ValueError("Backbone weights are not a Keras HDF5 file.")
        weights.seek(0)
        for block in iter(lambda: weights.read(1 << 20), b""):
            digest.update(block)
    if digest.hexdigest() != expected_sha256.lower():
        raise ValueError("MobileNetV2 backbone weight SHA-256 mismatch.")
    return resolved


def configured_backbone_weights() -> dict:
    """Explicit local configuration for the existing Flower entry points."""
    path = os.environ.get("AGRISENSE_BACKBONE_WEIGHTS")
    digest = os.environ.get("AGRISENSE_BACKBONE_SHA256")
    if not path or not digest:
        raise ValueError("Set AGRISENSE_BACKBONE_WEIGHTS and AGRISENSE_BACKBONE_SHA256 to use Flower.")
    return {"weights_path": path, "weights_sha256": digest}


def create_crop_disease_model(
    num_classes: int = NUM_CLASSES,
    input_shape: tuple[int, int, int] = INPUT_SHAPE,
    freeze_base: bool = True,
    dropout_rate: float = 0.3,
    *,
    weights_path: str | Path,
    weights_sha256: str,
):
    verified = verify_backbone_weights(weights_path, weights_sha256)
    if weights_sha256.lower() != APPROVED_BACKBONE_SHA256:
        raise ValueError("The local file is not the approved MobileNetV2 ImageNet backbone.")
    if tf is None:
        raise ImportError("TensorFlow is required to construct the AgriSense model.")
    if input_shape != INPUT_SHAPE or num_classes != NUM_CLASSES:
        raise ValueError("The approved backbone requires 160x160 RGB and the existing 38 output classes.")

    base = tf.keras.applications.MobileNetV2(
        input_shape=input_shape, include_top=False, weights=str(verified), name=BACKBONE_NAME,
    )
    base.trainable = not freeze_base
    inputs = tf.keras.Input(shape=input_shape, name="image_input")
    x = tf.keras.layers.Rescaling(1.0 / 127.5, offset=-1.0, name="mobilenet_preprocessing")(inputs)
    x = base(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D(name="avg_pool")(x)
    x = tf.keras.layers.BatchNormalization(name="batch_norm")(x)
    x = tf.keras.layers.Dropout(dropout_rate, name="top_dropout")(x)
    x = tf.keras.layers.Dense(256, activation="relu", name="dense_features")(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax", name="predictions")(x)
    model = tf.keras.Model(inputs, outputs, name="AgriSense_MobileNetV2_160")
    compile_classifier(model, 1e-4)
    return model


def compile_classifier(model, learning_rate: float) -> None:
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )


def enable_upper_backbone(model, layer_count: int = 30) -> None:
    backbone = model.get_layer(BACKBONE_NAME)
    backbone.trainable = True
    selected = set(backbone.layers[-layer_count:])
    for layer in backbone.layers:
        layer.trainable = layer in selected and not isinstance(layer, tf.keras.layers.BatchNormalization)
