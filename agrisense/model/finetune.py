"""Fine-tune only the approved AgriSense epoch-five checkpoint."""
import argparse
from hashlib import sha256
import json
from math import ceil, isfinite, prod
from pathlib import Path
from time import monotonic

import tensorflow as tf

from agrisense.model.benchmark import (
    MIB, MIN_COMMIT_MIB, MIN_DISK_MIB, ResourceMonitor, WindowsResources, _utc,
)
from agrisense.model.evaluate import RUNS_ROOT, training_run_dir, write_json
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.model.metrics import stream_evaluation
from agrisense.model.model import (
    APPROVED_BACKBONE_SHA256, BACKBONE_NAME, INPUT_SHAPE, compile_classifier,
)
from agrisense.model.train import training_batches
from agrisense.model.training_data import (
    FROZEN_DATASET, FROZEN_SHA256, IMAGE_ROOT, PACKAGE, SPLIT_COUNTS,
    audited_image_root, batches, configure_execution, file_sha256, read_frozen_splits,
)

RUNS = RUNS_ROOT / "plantvillage-color-v2"
SOURCE = RUNS / "mobilenetv2-160-seed42-frozen-resume-r001"
CHECKPOINT = SOURCE / "checkpoints/head-epoch-005.keras"
CHECKPOINT_SHA256 = "389baf16ac729c0e8f09129d14e2eafbb9601a56e1855790123b06847f1cd6b9"
BACKBONE_SHA256 = "73c1f5228a9497f035f2c1e6b27072465eba80d54649115f004e0286292578f6"
WEIGHTS = PACKAGE.parent / "artifacts/pretrained/mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_160_no_top.h5"
LOCK = SOURCE / "environment.lock"
LOCK_SHA256 = "9635001dc6403ea242134caa921d84bb932b46ed923acbb18a1b34e4e9393175"
BATCH_SIZE = 8
SEED = 42
LAYER_COUNT = 30
LEARNING_RATE = 1e-5
START_RAM_MIB = 3072
STOP_RAM_MIB = 768
STEPS = ceil(SPLIT_COUNTS["train"] / BATCH_SIZE)
DEVICE = "cpu"


def verify_inputs():
    artifacts = (
        (CHECKPOINT, CHECKPOINT_SHA256),
        (FROZEN_DATASET / "manifest.jsonl", FROZEN_SHA256),
        (WEIGHTS, APPROVED_BACKBONE_SHA256),
        (LOCK, LOCK_SHA256),
    )
    for path, expected in artifacts:
        if file_sha256(path) != expected:
            raise ValueError(f"SHA-256 mismatch for {path}")
    for directory in (SOURCE, FROZEN_DATASET):
        labels = json.loads((directory / "class_labels.json").read_text(encoding="utf-8"))
        if labels["class_names_by_index"] != PLANT_VILLAGE_CLASSES:
            raise ValueError(f"Class index order differs in {directory}")
    return {path.name: digest for path, digest in artifacts}


def prepare_model():
    configure_execution(DEVICE, SEED)
    tf.keras.mixed_precision.set_global_policy("float32")
    model = tf.keras.models.load_model(CHECKPOINT, compile=False, safe_mode=True)
    backbone = model.get_layer(BACKBONE_NAME)
    scaling = model.get_layer("mobilenet_preprocessing")
    nodes = next(layer for layer in model.get_config()["layers"] if layer["name"] == BACKBONE_NAME)
    digest = sha256()
    for weight in backbone.weights:
        digest.update(weight.numpy().tobytes())
    if (model.input_shape != (None, *INPUT_SHAPE) or model.output_shape != (None, 38)
            or model.compute_dtype != "float32" or backbone.trainable or backbone.trainable_weights
            or digest.hexdigest() != BACKBONE_SHA256 or scaling.scale != 1.0 / 127.5
            or scaling.offset != -1.0 or len(nodes["inbound_nodes"]) != 1
            or nodes["inbound_nodes"][0]["kwargs"].get("training") is not False):
        raise ValueError("The checkpoint differs from the approved frozen model architecture.")

    eligible = [layer for layer in backbone.layers if layer.weights
                and not isinstance(layer, tf.keras.layers.BatchNormalization)]
    if len(eligible) < LAYER_COUNT:
        raise ValueError("MobileNetV2 has fewer than 30 eligible layers.")
    selected = eligible[-LAYER_COUNT:]
    backbone.trainable = True
    for layer in backbone.layers:
        layer.trainable = layer in selected
    if [layer for layer in backbone.layers if layer.trainable_weights] != selected:
        raise RuntimeError("Unexpected trainable weights after layer selection.")
    compile_classifier(model, LEARNING_RATE)
    return model, {
        "selected_layers": [layer.name for layer in selected],
        "trainable_backbone_parameters": sum(prod(weight.shape) for weight in backbone.trainable_weights),
        "trainable_parameters": sum(prod(weight.shape) for weight in model.trainable_weights),
        "non_trainable_parameters": sum(prod(weight.shape) for weight in model.non_trainable_weights),
        "total_parameters": model.count_params(),
    }


def check_new_run(path):
    output = training_run_dir(path)
    # Disallow paths inside any prior run, including the frozen source.
    if path.is_symlink() or output.parent != RUNS.resolve() or output.exists():
        raise FileExistsError(f"Choose a new run directory directly under {RUNS}")
    return output


def require_headroom(reader, drive):
    reading = reader.read(drive)
    if (reading["physical_available_bytes"] < START_RAM_MIB * MIB
            or reading["commit_available_bytes"] < MIN_COMMIT_MIB * MIB
            or reading["disk_free_bytes"] < MIN_DISK_MIB * MIB):
        raise RuntimeError("Fine-tuning requires 3 GiB available physical RAM, "
                           "512 MiB available commit, and 1 GiB free disk space at launch.")
    return reading


def epoch_seeds(epoch):
    offset = SEED + 100 * epoch
    return {"shuffle": offset, "augmentation": offset + 10, "dropout": offset + 20}


class EpochGuard(tf.keras.callbacks.Callback):
    def __init__(self, monitor, previous_steps):
        super().__init__()
        self.monitor = monitor
        self.previous_steps = previous_steps

    def on_train_batch_begin(self, batch, logs=None):
        self.monitor.guard()

    def on_train_batch_end(self, batch, logs=None):
        with self.monitor.lock:
            self.monitor.steps = self.previous_steps + batch + 1
        self.monitor.guard()
        if not all(isfinite(float(value)) for value in (logs or {}).values()):
            raise RuntimeError("Fine-tuning produced a nonfinite training metric.")


def save_epoch(model, output, state, validation):
    epoch = state["epoch"]
    directory = output / "checkpoints"
    final = directory / f"epoch-{epoch:03d}"
    if final.exists() or final.is_symlink():
        raise FileExistsError(final)
    staging = directory / f".epoch-{epoch:03d}-incomplete"
    staging.mkdir()
    model.save(staging / "model.keras")
    write_json(staging / "state.json", {
        **state, "model_sha256": file_sha256(staging / "model.keras"),
    })
    write_json(staging / "validation.json", validation)
    staging.rename(final)


def run_epoch(model, root, records, validation, monitor, output, epoch):
    seeds = epoch_seeds(epoch)
    # Reset stage RNGs at each epoch boundary rather than replaying earlier draws.
    tf.keras.utils.set_random_seed(seeds["shuffle"])
    dropout = model.get_layer("top_dropout").seed_generator.state
    dropout.assign([seeds["dropout"], 0])
    train = training_batches(
        batches(root, records, BATCH_SIZE, shuffle_seed=seeds["shuffle"]),
        seeds["augmentation"],
    )
    monitor.phase = f"training_epoch_{epoch}"
    monitor.guard()
    start = monotonic()
    expected_previous = (epoch - 1) * STEPS
    if int(model.optimizer.iterations.numpy()) != expected_previous:
        raise RuntimeError("Fine-tuning optimizer step count is inconsistent.")
    history = model.fit(
        train, initial_epoch=epoch - 1, epochs=epoch, shuffle=False, verbose=2,
        callbacks=[EpochGuard(monitor, expected_previous)],
    )
    training_seconds = monotonic() - start
    iterations = int(model.optimizer.iterations.numpy())
    if iterations != epoch * STEPS:
        raise RuntimeError("Fine-tuning epoch did not complete all expected steps.")
    monitor.phase = f"validation_epoch_{epoch}"
    monitor.guard()
    start = monotonic()
    report = stream_evaluation(model, validation, guard=monitor.guard).report()
    validation_seconds = monotonic() - start
    if report["image_support"] != SPLIT_COUNTS["validation"] or report["validated_classes"] != 31:
        raise RuntimeError("Unexpected held-out validation support.")
    score = {
        "epoch": epoch, "validation_macro_f1": report["macro_f1"], "validation_loss": report["loss"],
    }
    state = {
        **score, "seeds": seeds,
        "next_epoch_seeds": epoch_seeds(epoch + 1), "dropout_state": dropout.numpy().tolist(),
        "optimizer_iterations": iterations, "training_seconds": training_seconds,
        "steps_per_second": STEPS / training_seconds if training_seconds > 0 else None,
        "validation_seconds": validation_seconds,
        "training_metrics": {name: float(values[-1]) for name, values in history.history.items()},
    }
    monitor.phase = f"checkpoint_epoch_{epoch}"
    monitor.guard()
    save_epoch(model, output, state, report)
    return score


def launch(run_dir, epochs):
    if not 1 <= epochs <= 3:
        raise ValueError("Choose an explicit fine-tuning limit of one to three epochs.")
    output = check_new_run(run_dir)
    reader = WindowsResources()
    launch_reading = require_headroom(reader, output.parent)
    provenance = verify_inputs()
    model, parameters = prepare_model()
    require_headroom(reader, output.parent)
    records = read_frozen_splits(FROZEN_DATASET, FROZEN_SHA256, ("train", "validation"))
    root = audited_image_root(IMAGE_ROOT)
    validation = batches(root, records["validation"], BATCH_SIZE)
    require_headroom(reader, output.parent)
    output.mkdir(exist_ok=False)
    for directory in ("checkpoints", "reports"):
        (output / directory).mkdir()
    write_json(output / "class_labels.json", {"class_names_by_index": PLANT_VILLAGE_CLASSES})
    write_json(output / "config.json", {
        **parameters, "source_checkpoint": str(CHECKPOINT), "artifacts_sha256": provenance,
        "seed": SEED, "batch_size": BATCH_SIZE, "dtype": "float32", "device": DEVICE,
        "maximum_epochs": epochs, "optimizer": "fresh Adam", "learning_rate": LEARNING_RATE,
        "class_weight": None, "augmentations": {"horizontal_flip": True, "rotation": 0.04, "contrast": 0.10},
        "minimum_launch_ram_mib": START_RAM_MIB, "sustained_stop_ram_mib": STOP_RAM_MIB,
        "launch_resource_reading": launch_reading, "tensorflow": tf.__version__,
        "keras": tf.keras.__version__, "started_utc": _utc(),
    })
    monitor = ResourceMonitor(output, min_ram_mib=STOP_RAM_MIB, reader=reader)
    history = []
    result = {"status": "interrupted"}
    try:
        with monitor:
            require_headroom(reader, output)
            for epoch in range(1, epochs + 1):
                history.append(run_epoch(model, root, records["train"], validation, monitor, output, epoch))
        monitor.guard()
        result["status"] = "completed"
    except (Exception, KeyboardInterrupt) as error:
        result["reason"] = str(error)
        raise
    finally:
        best = max(history, key=lambda item: (item["validation_macro_f1"], -item["validation_loss"]), default=None)
        write_json(output / "reports/summary.json", {
            **result, "epochs": history, "best_finetuned_epoch": best, "ended_utc": _utc(),
            "resources": monitor.summary(),
        })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("inspect", help="Verify the artifacts and layer selection without reading images or writing files.")
    training = commands.add_parser("train", help="Launch an explicitly approved fine-tuning run.")
    training.add_argument("--run-dir", required=True, type=Path)
    training.add_argument("--epochs", required=True, type=int, choices=range(1, 4))
    args = parser.parse_args()
    if args.command == "inspect":
        provenance = verify_inputs()
        model, counts = prepare_model()
        backbone = model.get_layer(BACKBONE_NAME)
        print(json.dumps({
            "artifacts_sha256": provenance, **counts,
            "input_shape": model.input_shape, "output_shape": model.output_shape,
            "trainable_backbone_batchnorm_layers": sum(
                layer.trainable for layer in backbone.layers
                if isinstance(layer, tf.keras.layers.BatchNormalization)
            ),
            "classifier_head_batchnorm_trainable": model.get_layer("batch_norm").trainable,
            "optimizer": type(model.optimizer).__name__,
            "optimizer_iterations": int(model.optimizer.iterations.numpy()),
            "learning_rate": float(model.optimizer.learning_rate.numpy()),
        }, indent=2))
    else:
        launch(args.run_dir, args.epochs)


if __name__ == "__main__":
    main()
