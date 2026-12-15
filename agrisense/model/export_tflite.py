"""AgriSense TFLite Model Exporter.

Converts the trained Keras CNN model (160x160) to TensorFlow Lite (.tflite) format.
Supports:
1. Standard Float32 edge model.
2. Post-training INT8 Quantization using representative calibration samples.
"""

import argparse
import os
from typing import Generator
import numpy as np
import tensorflow as tf

from agrisense.model.model import INPUT_SHAPE


def representative_dataset_gen() -> Generator:
    """Representative dataset generator for INT8 post-training quantization calibration."""
    for _ in range(100):
        sample = np.random.uniform(0.0, 255.0, size=(1, *INPUT_SHAPE)).astype(np.float32)
        yield [sample]


def export_to_tflite(
    model_path: str = "./models/centralized_mobilenetv2.keras",
    output_dir: str = "./models",
    quantize: bool = True,
) -> str:
    if not os.path.exists(model_path):
        raise FileNotFoundError(
            f"Keras model not found at {model_path}.\n"
            "Please train the model first: python -m agrisense.model.train"
        )

    os.makedirs(output_dir, exist_ok=True)
    print(f"[TFLite Exporter] Loading trained model from {model_path}...")
    model = tf.keras.models.load_model(model_path)

    converter = tf.lite.TFLiteConverter.from_keras_model(model)

    if quantize:
        print("[TFLite Exporter] Applying INT8 post-training quantization...")
        converter.optimizations = [tf.lite.Optimize.DEFAULT]
        converter.representative_dataset = representative_dataset_gen
        converter.target_spec.supported_ops = [
            tf.lite.OpsSet.TFLITE_BUILTINS_INT8,
            tf.lite.OpsSet.TFLITE_BUILTINS,
        ]
        tflite_filename = "agrisense_quantized.tflite"
    else:
        tflite_filename = "agrisense_float32.tflite"

    tflite_model = converter.convert()
    output_path = os.path.join(output_dir, tflite_filename)

    with open(output_path, "wb") as f:
        f.write(tflite_model)

    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"[TFLite Exporter] Successfully saved {output_path} ({size_mb:.2f} MB)")
    return output_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export AgriSense Model to TFLite")
    parser.add_argument("--model_path", default="./models/centralized_mobilenetv2.keras")
    parser.add_argument("--output_dir", default="./models")
    parser.add_argument("--no_quantize", action="store_true")

    args = parser.parse_args()
    export_to_tflite(
        model_path=args.model_path,
        output_dir=args.output_dir,
        quantize=not args.no_quantize,
    )
