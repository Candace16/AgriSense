"""Continue the verified epoch-one checkpoint through exactly four frozen epochs."""

import argparse
from hashlib import sha256
from importlib.metadata import distributions
from io import BytesIO
import json
from math import ceil, isfinite
import os
from pathlib import Path
import shutil
from time import monotonic, process_time
from zipfile import ZipFile

import h5py
import numpy as np
import tensorflow as tf

from agrisense.model.benchmark import ResourceMonitor, _utc
from agrisense.model.evaluate import RUNS_ROOT, training_run_dir, write_json
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.model.metrics import stream_evaluation
from agrisense.model.model import APPROVED_BACKBONE_SHA256, BACKBONE_NAME, create_crop_disease_model
from agrisense.model.train import training_batches
from agrisense.model.training_data import (
    FROZEN_DATASET, FROZEN_SHA256, IMAGE_ROOT, PACKAGE, SPLIT_COUNTS, audited_image_root,
    batches, configure_execution, file_sha256, read_frozen_splits,
)

SEED = 42
BATCH_SIZE = 16
PREVIOUS_EPOCHS = 1
FINAL_EPOCH = 5
STEPS = ceil(SPLIT_COUNTS["train"] / BATCH_SIZE)
ORIGINAL_RUN = RUNS_ROOT / "plantvillage-color-v2/mobilenetv2-160-seed42-benchmark-r001"
WEIGHTS = PACKAGE.parent / "artifacts/pretrained/mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_160_no_top.h5"
LOCK = PACKAGE / "model/requirements-training-win-x64-py311.lock"
CHECKPOINT_RELATIVE = Path("checkpoints/head-epoch-001.keras")


def _json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def _frozen_digest(model):
    backbone = model.get_layer(BACKBONE_NAME)
    if backbone.trainable or backbone.trainable_weights or model.output_shape != (None, 38):
        raise RuntimeError("Continuation requires the frozen backbone and all 38 outputs.")
    digest = sha256()
    for weight in backbone.weights:
        digest.update(weight.numpy().tobytes())
    return digest.hexdigest()


def _check_dependencies(lock):
    versions = {item.metadata["Name"].lower().replace("_", "-"): item.version for item in distributions()}
    for line in lock.read_text(encoding="utf-8").splitlines():
        name, required = line.split("==")
        if versions.get(name.lower().replace("_", "-")) != required:
            raise RuntimeError(f"Installed version differs from the benchmark lock: {name}")


def check_benchmark(source):
    if source.resolve(strict=True) != ORIGINAL_RUN.resolve(strict=True):
        raise ValueError("Resume only the approved epoch-one benchmark.")
    config = _json(source / "config.json")
    expected = {
        "seed": SEED, "batch_size": BATCH_SIZE, "device": "cpu", "epochs_head": 1,
        "epochs_finetune": 0, "benchmark_one_epoch": True, "class_weight_mode": "none",
        "head_learning_rate": 1e-4, "deterministic_ops": True,
        "manifest_sha256": FROZEN_SHA256, "weights_sha256": APPROVED_BACKBONE_SHA256,
        "augmentations": {"horizontal_flip": True, "rotation_factor": 0.04, "contrast_factor": 0.10},
    }
    if any(config.get(key) != value for key, value in expected.items()):
        raise ValueError("Benchmark settings differ from the approved continuation.")
    for key, path in (("dataset", FROZEN_DATASET), ("image_root", IMAGE_ROOT), ("weights", WEIGHTS)):
        if Path(config[key]).resolve(strict=True) != path.resolve(strict=True):
            raise ValueError(f"The benchmark {key} path differs from the approved asset.")

    summary = _json(source / "reports/benchmark.json")
    provenance = _json(source / "benchmark_provenance.json")
    verification = _json(source / "reports/verification.json")
    checkpoint = source / CHECKPOINT_RELATIVE
    checkpoint_digest = file_sha256(checkpoint)
    lock_digest = file_sha256(source / "environment.lock")
    if (summary["status"] != "completed" or summary["epochs_started"] != 1 or summary["steps"] != STEPS
            or summary["expected_steps"] != STEPS or not summary["checkpoint_reload_verified"]
            or Path(summary["checkpoint"]) != CHECKPOINT_RELATIVE
            or verification["process_exit_code"] != 0
            or any(digest != checkpoint_digest for digest in (
                summary["checkpoint_sha256"], verification["checkpoint"]["sha256"],
            ))
            or provenance["manifest_sha256"] != FROZEN_SHA256
            or provenance["weights_sha256"] != APPROVED_BACKBONE_SHA256
            or provenance["environment_lock_sha256"] != lock_digest
            or file_sha256(LOCK) != lock_digest
            or file_sha256(WEIGHTS) != APPROVED_BACKBONE_SHA256):
        raise ValueError("The benchmark checkpoint, lock, or input provenance failed verification.")
    for name, digest in verification["frozen_artifact_sha256"].items():
        if file_sha256(FROZEN_DATASET / name) != digest:
            raise ValueError(f"Frozen v2 artifact SHA-256 mismatch: {name}")
    labels = _json(source / "class_labels.json")["class_names_by_index"]
    if labels != PLANT_VILLAGE_CLASSES or _json(FROZEN_DATASET / "class_labels.json")["class_names_by_index"] != labels:
        raise ValueError("The saved classifier class order differs from frozen v2.")
    _check_dependencies(source / "environment.lock")
    return checkpoint, checkpoint_digest, summary, lock_digest


def restore_epoch_one(checkpoint):
    configure_execution("cpu", SEED)
    # Keras does not persist the Dropout seed generator in this archive. Reconstruct the
    # initial seed with the same model factory and advance one draw per completed batch.
    original = create_crop_disease_model(weights_path=WEIGHTS, weights_sha256=APPROVED_BACKBONE_SHA256)
    original_seed = int(original.get_layer("top_dropout").seed_generator.state[0])
    backbone_digest = _frozen_digest(original)
    del original
    tf.keras.backend.clear_session()
    tf.keras.utils.set_random_seed(SEED)
    model = tf.keras.models.load_model(checkpoint, compile=True)
    optimizer = model.optimizer
    if (not isinstance(optimizer, tf.keras.optimizers.Adam)
            or int(optimizer.iterations.numpy()) != STEPS
            or not np.isclose(float(optimizer.learning_rate.numpy()), 1e-4, rtol=1e-6, atol=0)
            or _frozen_digest(model) != backbone_digest):
        raise RuntimeError("Checkpoint did not restore the original optimizer or frozen backbone.")
    with ZipFile(checkpoint) as archive:
        with h5py.File(BytesIO(archive.read("model.weights.h5")), "r") as file:
            saved = file["optimizer/vars"]
            variables = optimizer.variables
            if (len(variables) != 14 or len(variables) != len(saved)
                    or not all(np.array_equal(variable.numpy(), saved[str(i)][...])
                               for i, variable in enumerate(variables))):
                raise RuntimeError("Saved Adam iteration or slot tensors did not restore exactly.")
    model.get_layer("top_dropout").seed_generator.state.assign([original_seed, STEPS])
    return model, backbone_digest, original_seed


class FrozenContinuation(tf.keras.callbacks.Callback):
    def __init__(self, monitor, validation, output, backbone_digest, first_epoch):
        super().__init__()
        self.monitor = monitor
        self.validation = validation
        self.output = output
        self.backbone_digest = backbone_digest
        self.rows = [first_epoch]
        self.epochs_started = []
        self.started = None
        self.cpu_started = None

    def on_epoch_begin(self, epoch, logs=None):
        number = epoch + 1
        expected = PREVIOUS_EPOCHS + 1 + len(self.epochs_started)
        if number != expected or number > FINAL_EPOCH:
            raise RuntimeError("Frozen continuation would exceed the approved epoch range.")
        self.monitor.guard()
        if (_frozen_digest(self.model) != self.backbone_digest
                or int(self.model.optimizer.iterations.numpy()) != epoch * STEPS):
            raise RuntimeError("Frozen weights or optimizer continuity failed before an epoch.")
        self.epochs_started.append(number)
        self.monitor.phase = f"training_epoch_{number}"
        self.started = monotonic()
        self.cpu_started = process_time()
        print(f"Frozen epoch {number}/{FINAL_EPOCH} started.", flush=True)

    def on_train_batch_end(self, batch, logs=None):
        number = self.epochs_started[-1]
        with self.monitor.lock:
            self.monitor.steps = (number - 1) * STEPS + batch + 1
        self.monitor.guard()
        if batch >= STEPS or any(not isfinite(float(value)) for value in (logs or {}).values()):
            raise RuntimeError("Invalid or excess training step in the frozen run.")
        if (batch + 1) % 200 == 0 or batch + 1 == STEPS:
            print(f"Frozen epoch {number}/{FINAL_EPOCH}, {batch + 1}/{STEPS} steps, "
                  f"loss={logs['loss']:.5f}, accuracy={logs['accuracy']:.5f}", flush=True)

    def on_epoch_end(self, epoch, logs=None):
        number = epoch + 1
        seconds = monotonic() - self.started
        cpu_seconds = process_time() - self.cpu_started
        if (self.monitor.steps != number * STEPS or int(self.model.optimizer.iterations.numpy()) != number * STEPS
                or _frozen_digest(self.model) != self.backbone_digest):
            raise RuntimeError("Epoch ended before its expected steps or frozen weights changed.")
        self.monitor.phase = f"checkpoint_epoch_{number}"
        self.monitor.guard()
        checkpoint = self.output / f"checkpoints/head-epoch-{number:03d}.keras"
        if checkpoint.exists() or checkpoint.is_symlink():
            raise FileExistsError(checkpoint)
        self.model.save(checkpoint)
        write_json(self.output / f"reports/train-epoch-{number:03d}.json", {
            "epoch": number, "train_loss": float(logs["loss"]), "train_accuracy": float(logs["accuracy"]),
            "optimizer_iterations": number * STEPS, "training_seconds": seconds,
            "steps_per_second": STEPS / seconds, "checkpoint_sha256": file_sha256(checkpoint),
        })

        self.monitor.phase = f"validation_epoch_{number}"
        validation_start = monotonic()
        report = stream_evaluation(self.model, self.validation, guard=self.monitor.guard).report()
        validation_seconds = monotonic() - validation_start
        if report["image_support"] != SPLIT_COUNTS["validation"] or report["validated_classes"] != 31:
            raise RuntimeError("Validation membership differs from frozen v2.")
        write_json(self.output / f"reports/validation-epoch-{number:03d}.json", report)
        checkpoint_hash = file_sha256(checkpoint)
        self.rows.append({
            "epoch": number, "optimizer_iterations": number * STEPS, "training_steps": STEPS,
            "train_loss": float(logs["loss"]), "train_accuracy": float(logs["accuracy"]),
            "validation_loss": report["loss"], "validation_accuracy": report["accuracy"],
            "validation_macro_f1": report["macro_f1"], "validation_weighted_f1": report["weighted_f1"],
            "validation_top3_accuracy": report["top3_accuracy"],
            "training_seconds": seconds, "validation_seconds": validation_seconds,
            "steps_per_second": STEPS / seconds,
            "training_cpu_percent_of_host_capacity": 100 * cpu_seconds / (seconds * (os.cpu_count() or 1)),
            "checkpoint": str(checkpoint), "checkpoint_sha256": checkpoint_hash,
        })
        print(f"Frozen epoch {number}/{FINAL_EPOCH} validated, loss={report['loss']:.5f}, "
              f"accuracy={report['accuracy']:.5f}, macro F1={report['macro_f1']:.5f}.", flush=True)


def resume(source, destination, inspect_only=False):
    checkpoint, checkpoint_digest, previous, lock_digest = check_benchmark(source)
    model, backbone_digest, dropout_seed = restore_epoch_one(checkpoint)
    details = {
        "source_checkpoint": str(checkpoint), "source_checkpoint_sha256": checkpoint_digest,
        "lock_sha256": lock_digest, "manifest_sha256": FROZEN_SHA256,
        "weights_sha256": APPROVED_BACKBONE_SHA256, "frozen_backbone_sha256": backbone_digest,
        "starting_optimizer_iterations": STEPS, "optimizer_slots_restored_exactly": True,
        "seed": SEED, "batch_size": BATCH_SIZE, "device": "cpu",
        "dropout_seed": dropout_seed, "random_draws_replayed": STEPS,
        "completed_shuffle_epochs_replayed_without_images": PREVIOUS_EPOCHS,
        "initial_epoch": PREVIOUS_EPOCHS, "final_epoch": FINAL_EPOCH, "outputs": 38,
    }
    if inspect_only:
        print(json.dumps(details, indent=2))
        return
    output = training_run_dir(destination)
    if output.exists() or output.is_symlink():
        raise FileExistsError(f"Choose a new continuation directory: {output}")
    records = read_frozen_splits(FROZEN_DATASET, FROZEN_SHA256, ("train", "validation"))
    root = audited_image_root(IMAGE_ROOT)
    counts = np.bincount([record.class_index for record in records["train"]], minlength=38)
    original_config = _json(source / "config.json")
    if counts.tolist() != original_config["train_class_counts"]:
        raise RuntimeError("Frozen training counts differ from the benchmark.")
    output.mkdir(parents=True, exist_ok=False)
    for child in ("reports", "checkpoints"):
        (output / child).mkdir()
    with LOCK.open("rb") as src, (output / "environment.lock").open("xb") as dst:
        shutil.copyfileobj(src, dst)
    write_json(output / "config.json", {**original_config, **details, "epochs_head_total": FINAL_EPOCH,
                                        "epochs_head_additional": FINAL_EPOCH - PREVIOUS_EPOCHS,
                                        "benchmark_one_epoch": False})
    write_json(output / "class_labels.json", {"class_names_by_index": PLANT_VILLAGE_CLASSES})

    previous_validation = _json(source / "reports/validation.json")
    first_epoch = {
        "epoch": 1, "train_loss": previous["training_metrics"]["loss"],
        "train_accuracy": previous["training_metrics"]["accuracy"], "training_steps": STEPS,
        "optimizer_iterations": STEPS,
        "validation_loss": previous_validation["loss"], "validation_accuracy": previous_validation["accuracy"],
        "validation_macro_f1": previous_validation["macro_f1"],
        "validation_weighted_f1": previous_validation["weighted_f1"],
        "validation_top3_accuracy": previous_validation["top3_accuracy"],
        "training_seconds": previous["training_seconds"], "validation_seconds": previous["validation_seconds"],
        "steps_per_second": previous["training_steps_per_second"],
        "checkpoint": str(checkpoint), "checkpoint_sha256": checkpoint_digest,
    }

    monitor = ResourceMonitor(output)
    monitor.steps = STEPS
    summary = {"status": "interrupted", "started_utc": _utc(), **details}
    callback = None
    try:
        with monitor:
            monitor.guard()
            train = training_batches(
                batches(root, records["train"], BATCH_SIZE, shuffle_seed=SEED,
                        completed_shuffle_epochs=PREVIOUS_EPOCHS),
                SEED, completed_batches=STEPS,
            )
            validation = batches(root, records["validation"], BATCH_SIZE)
            callback = FrozenContinuation(monitor, validation, output, backbone_digest, first_epoch)
            model.fit(train, initial_epoch=PREVIOUS_EPOCHS, epochs=FINAL_EPOCH, verbose=0, callbacks=[callback])
            if (callback.epochs_started != list(range(PREVIOUS_EPOCHS + 1, FINAL_EPOCH + 1))
                    or len(callback.rows) != FINAL_EPOCH
                    or int(model.optimizer.iterations.numpy()) != FINAL_EPOCH * STEPS):
                raise RuntimeError("The continuation did not complete precisely five total frozen epochs.")
            best = max(callback.rows, key=lambda row: (row["validation_macro_f1"], -row["validation_loss"]))
            if file_sha256(Path(best["checkpoint"])) != best["checkpoint_sha256"]:
                raise RuntimeError("Best checkpoint changed after saving.")
            monitor.phase = "checkpoint_verification"
            monitor.guard()
            restored = tf.keras.models.load_model(best["checkpoint"], compile=True)
            if (_frozen_digest(restored) != backbone_digest
                    or int(restored.optimizer.iterations.numpy()) != best["optimizer_iterations"]):
                raise RuntimeError("Best frozen checkpoint did not reload with its optimizer and backbone.")
            write_json(output / "best_frozen.json", best)
            summary.update(status="completed", best_epoch=best["epoch"], best_checkpoint_reload_verified=True)
    except (Exception, KeyboardInterrupt) as error:
        summary["failure"] = str(error)
        raise
    finally:
        summary.update(
            ended_utc=_utc(), optimizer_iterations=int(model.optimizer.iterations.numpy()),
            epochs_started=callback.epochs_started if callback else [],
            resources=monitor.summary(),
        )
        write_json(output / "reports/history.json", {"epochs": callback.rows if callback else [first_epoch]})
        write_json(output / "reports/continuation.json", summary)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-run", type=Path, required=True)
    parser.add_argument("--run-dir", type=Path)
    parser.add_argument("--inspect-only", action="store_true")
    args = parser.parse_args()
    if not args.inspect_only and args.run_dir is None:
        parser.error("Supply a new --run-dir for the frozen continuation.")
    resume(args.source_run, args.run_dir, args.inspect_only)


if __name__ == "__main__":
    main()
