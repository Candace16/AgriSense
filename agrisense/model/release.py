"""Build and verify the approved, versioned frozen Keras release."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import shutil

from agrisense.model.labels import PLANT_VILLAGE_CLASSES

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001"
DATASET = ROOT / "agrisense/data/prepared/plantvillage/plantvillage-color-v2"
RELEASE_ID = "agrisense-mobilenetv2-plantvillage-v2-frozen-e005"
DEFAULT_RELEASE = ROOT / "models/releases" / RELEASE_ID
CHECKPOINT_SHA256 = "389baf16ac729c0e8f09129d14e2eafbb9601a56e1855790123b06847f1cd6b9"
DATASET_SHA256 = "90efe911a31226a0e226f60a0b096c9367b984a088b31268f69ebc50df0aa634"
LABEL_SHA256 = "55d5952bdf013a9a40a78f1467a5874e293dbfeddb437b4b8423a0ec3bab782d"
VALIDATION_SHA256 = "17aa0b0761b1ebd19c29ba65b2b785d5afcf48576c4aaa9cb2a382d7b5783a88"
CONFIDENCE_THRESHOLD = 0.65
TOP_TWO_MARGIN = 0.04
RELEASE_ENV = "AGRISENSE_MODEL_RELEASE"

MANIFEST = {
    "schema_version": 1,
    "release_id": RELEASE_ID,
    "model_version": "plantvillage-v2-frozen-e005",
    "architecture": "AgriSense_MobileNetV2_160",
    "training": {"stage": "frozen_backbone", "epoch": 5, "optimizer_iterations": 12135},
    "dataset": {"version": "plantvillage-color-v2", "manifest_sha256": DATASET_SHA256},
    "input": {
        "shape": [None, 160, 160, 3], "color": "RGB", "dtype": "float32",
        "resize": "pillow_bilinear", "pixel_range": [0, 255],
        "preprocessing": {"location": "inside_model", "scale": 1 / 127.5, "offset": -1.0},
    },
    "output": {"shape": [None, 38], "dtype": "float32", "type": "softmax_probabilities"},
    "model": {"file": "model.keras", "sha256": CHECKPOINT_SHA256},
    "labels": {"file": "class_labels.json", "sha256": LABEL_SHA256},
    "metrics": {"partition": "validation", "file": "validation.json", "sha256": VALIDATION_SHA256},
    "confidence_policy": {
        "status": "provisional", "confidence_threshold": CONFIDENCE_THRESHOLD,
        "top_two_margin": TOP_TWO_MARGIN,
    },
}


def file_hash(path):
    digest = sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_hash(path, expected):
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"Required regular file missing: {path.name}")
    if file_hash(path) != expected:
        raise ValueError(f"SHA-256 mismatch: {path.name}")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def verify_labels(path):
    labels = read_json(path)["class_names_by_index"]
    if len(labels) != 38 or labels != PLANT_VILLAGE_CLASSES:
        raise ValueError("Expected exactly 38 canonical class labels in model order.")


def verify_release(directory):
    """Validate the explicit release and all of its members before deserialization."""
    manifest = directory / "release.json"
    if not directory.is_dir() or manifest.is_symlink() or not manifest.is_file():
        raise ValueError("The release manifest is unavailable.")
    if json.dumps(read_json(manifest), sort_keys=True) != json.dumps(MANIFEST, sort_keys=True):
        raise ValueError("The release manifest does not match the approved contract.")
    for key in ("model", "labels", "metrics"):
        artifact = MANIFEST[key]
        verify_hash(directory / artifact["file"], artifact["sha256"])
    verify_labels(directory / MANIFEST["labels"]["file"])
    return directory / MANIFEST["model"]["file"]


def build_release(directory):
    if directory.exists() or directory.is_symlink():
        raise FileExistsError(f"Release directory already exists: {directory}")
    artifacts = {
        "model": SOURCE / "checkpoints/head-epoch-005.keras",
        "labels": SOURCE / "class_labels.json",
        "metrics": SOURCE / "reports/validation-epoch-005.json",
    }
    verify_hash(DATASET / "manifest.jsonl", DATASET_SHA256)
    verify_hash(DATASET / "class_labels.json", LABEL_SHA256)
    for key, original in artifacts.items():
        verify_hash(original, MANIFEST[key]["sha256"])
    verify_labels(artifacts["labels"])

    directory.mkdir(parents=True, exist_ok=False)
    for key, original in artifacts.items():
        artifact = MANIFEST[key]
        target = directory / artifact["file"]
        with original.open("rb") as source, target.open("xb") as destination:
            shutil.copyfileobj(source, destination)
        verify_hash(target, artifact["sha256"])
    # Release verification requires this file. Write it only after all artifacts are verified.
    with (directory / "release.json").open("x", encoding="utf-8") as stream:
        json.dump(MANIFEST, stream, indent=2)
        stream.write("\n")


def verify_keras_model(model):
    if len(model.inputs) != 1 or len(model.outputs) != 1 or model.name != MANIFEST["architecture"]:
        raise ValueError("Expected the approved single-input, single-output Keras architecture.")
    for tensor, kind in ((model.inputs[0], "input"), (model.outputs[0], "output")):
        contract = MANIFEST[kind]
        if list(tensor.shape) != contract["shape"] or str(tensor.dtype) != contract["dtype"]:
            raise ValueError(f"Keras {kind} tensor differs from the release contract.")
    rescaling = model.get_layer("mobilenet_preprocessing")
    spec = MANIFEST["input"]["preprocessing"]
    if rescaling.scale != spec["scale"] or rescaling.offset != spec["offset"]:
        raise ValueError("Unexpected in-model input scaling.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_RELEASE)
    args = parser.parse_args()
    build_release(args.output)
    print(f"Verified Keras release created at {args.output}")


if __name__ == "__main__":
    main()
