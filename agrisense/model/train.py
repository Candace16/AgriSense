"""Two-stage MobileNetV2 training on the approved v2 train and validation splits."""

import argparse
from math import ceil
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path
import platform
import shutil

import numpy as np
import tensorflow as tf

from agrisense.model.benchmark import run_frozen_benchmark
from agrisense.model.evaluate import training_run_dir, write_json
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.model.metrics import select_validation_thresholds, stream_evaluation
from agrisense.model.model import compile_classifier, create_crop_disease_model, enable_upper_backbone
from agrisense.model.training_data import (
    PACKAGE, audited_image_root, batches, configure_execution, file_sha256, read_frozen_splits,
)


class ValidationCheckpoint(tf.keras.callbacks.Callback):
    """Rank epochs by held-out validation macro F1 and then lower validation loss."""

    def __init__(self, validation, output: Path, stage: str, patience: int = 3):
        super().__init__()
        self.validation = validation
        self.output = output
        self.stage = stage
        self.patience = patience
        self.best = None
        self.best_path = None
        self.wait = 0
        self.history = []

    def on_epoch_end(self, epoch, logs=None):
        report = stream_evaluation(self.model, self.validation).report()
        epoch_log = {} if logs is None else logs
        epoch_log["val_macro_f1"] = report["macro_f1"]
        epoch_log["val_loss"] = report["loss"]
        score = (report["macro_f1"], -report["loss"])
        self.history.append({"epoch": epoch + 1, **{key: float(value) for key, value in epoch_log.items()}})
        if self.best is None or score > self.best:
            checkpoint = self.output / f"{self.stage}-epoch-{epoch + 1:03d}.keras"
            if checkpoint.exists() or checkpoint.is_symlink():
                raise FileExistsError(checkpoint)
            self.model.save(checkpoint)
            self.best, self.best_path, self.wait = score, checkpoint, 0
        else:
            self.wait += 1
            if self.wait >= self.patience:
                self.model.stop_training = True


def training_batches(dataset, seed: int, *, completed_batches: int = 0):
    augmenter = tf.keras.Sequential([
        tf.keras.layers.RandomFlip("horizontal", seed=seed),
        tf.keras.layers.RandomRotation(0.04, fill_mode="reflect", seed=seed + 1),
        tf.keras.layers.RandomContrast(0.10, seed=seed + 2),
    ])
    if completed_batches:
        for layer in augmenter.layers:
            state = layer.generator.state
            state.assign([int(state[0]), completed_batches])
    return dataset.map(
        lambda images, labels, groups: (tf.clip_by_value(augmenter(images, training=True), 0.0, 255.0), labels)
    )


def run_stage(model, train, validation, output, name, epochs, class_weights):
    checkpoint = ValidationCheckpoint(validation, output, name)
    scheduler = tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.2, patience=2, min_lr=1e-7,
    )
    model.fit(train, epochs=epochs, callbacks=[checkpoint, scheduler], class_weight=class_weights)
    if checkpoint.best_path is None:
        raise RuntimeError(f"No checkpoint was saved for {name}.")
    return checkpoint


def train(args) -> None:
    benchmark = getattr(args, "benchmark_one_epoch", False)
    if benchmark:
        if (args.epochs_head, args.epochs_finetune, args.device, args.seed, args.batch_size, args.class_weight) != (1, 0, "cpu", 42, 16, "none"):
            raise ValueError("The approved benchmark requires one head epoch, zero fine-tune epochs, CPU, seed 42, batch 16, and no class weighting.")
    elif min(args.batch_size, args.epochs_head, args.epochs_finetune) < 1:
        raise ValueError("Batch size and both epoch limits must be positive.")
    run_dir = training_run_dir(args.run_dir)
    if run_dir.exists() or run_dir.is_symlink():
        raise FileExistsError(f"Choose a new training run directory: {run_dir}")
    records = read_frozen_splits(args.dataset, args.dataset_sha256, ("train", "validation"))
    root = audited_image_root(args.image_root)
    configure_execution(args.device, args.seed)
    model = create_crop_disease_model(weights_path=args.weights, weights_sha256=args.weights_sha256)
    run_dir.mkdir(parents=True, exist_ok=False)
    checkpoints = run_dir / "checkpoints"
    reports = run_dir / "reports"
    selected = run_dir / "selected"
    for directory in (checkpoints, reports) if benchmark else (checkpoints, reports, selected):
        directory.mkdir()

    counts = np.bincount([sample.class_index for sample in records["train"]], minlength=38)
    class_weights = None
    if args.class_weight == "sqrt-inverse":
        weights = 1.0 / np.sqrt(counts)
        weights /= float(np.average(weights, weights=counts))
        class_weights = dict(enumerate(np.clip(weights, 0.5, 3.0).tolist()))

    write_json(run_dir / "config.json", {
        "dataset": str(args.dataset), "manifest_sha256": args.dataset_sha256.lower(),
        "weights": str(args.weights), "weights_sha256": args.weights_sha256.lower(),
        "image_root": str(root), "seed": args.seed, "device": args.device, "batch_size": args.batch_size,
        "epochs_head": args.epochs_head, "epochs_finetune": args.epochs_finetune,
        "benchmark_one_epoch": benchmark,
        "head_learning_rate": 1e-4, "finetune_learning_rate": 1e-5, "upper_layer_count": 30,
        "deterministic_ops": True, "class_weight_mode": args.class_weight, "class_weights": class_weights,
        "train_class_counts": counts.tolist(),
        "augmentations": {"horizontal_flip": True, "rotation_factor": 0.04, "contrast_factor": 0.10},
    })
    write_json(run_dir / "class_labels.json", {"class_names_by_index": PLANT_VILLAGE_CLASSES})
    write_json(run_dir / "runtime.json", {
        "python": platform.python_version(), "platform": platform.platform(),
        "packages": {name: version(name) for name in ("tensorflow", "keras", "numpy", "Pillow", "h5py")},
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    train_data = training_batches(batches(root, records["train"], args.batch_size, shuffle_seed=args.seed), args.seed)
    validation = batches(root, records["validation"], args.batch_size)

    if benchmark:
        lock = PACKAGE / "model/requirements-training-win-x64-py311.lock"
        with lock.open("rb") as source, (run_dir / "environment.lock").open("xb") as target:
            shutil.copyfileobj(source, target)
        write_json(run_dir / "benchmark_provenance.json", {
            "manifest_sha256": args.dataset_sha256.lower(), "weights_sha256": args.weights_sha256.lower(),
            "environment_lock_sha256": file_sha256(run_dir / "environment.lock"),
        })
        run_frozen_benchmark(model, train_data, validation, run_dir, ceil(len(records["train"]) / args.batch_size))
        return

    head = run_stage(model, train_data, validation, checkpoints, "head", args.epochs_head, class_weights)
    model = tf.keras.models.load_model(head.best_path, compile=False)
    enable_upper_backbone(model)
    compile_classifier(model, 1e-5)
    finetune = run_stage(model, train_data, validation, checkpoints, "finetune", args.epochs_finetune, class_weights)
    chosen = max((head, finetune), key=lambda stage: stage.best)
    best_path = selected / "best.keras"
    with chosen.best_path.open("rb") as source, best_path.open("xb") as target:
        shutil.copyfileobj(source, target)
    best_model = tf.keras.models.load_model(best_path, compile=False)
    validation_result = stream_evaluation(best_model, validation)
    write_json(reports / "validation.json", validation_result.report())
    write_json(reports / "history.json", {"head": head.history, "finetune": finetune.history})
    threshold_path = selected / "thresholds.json"
    write_json(threshold_path, select_validation_thresholds(validation_result))
    # Written last so a partial run cannot unlock test evaluation.
    write_json(selected / "selection.json", {
        "source_partition": "validation",
        "manifest_sha256": args.dataset_sha256.lower(),
        "selected_stage_checkpoint": str(chosen.best_path.relative_to(run_dir).as_posix()),
        "model_sha256": file_sha256(best_path),
        "thresholds_sha256": file_sha256(threshold_path),
        "ranking": ["validation macro F1 descending", "validation loss ascending"],
    })


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--dataset-sha256", required=True)
    parser.add_argument("--image-root", type=Path, required=True)
    parser.add_argument("--weights", type=Path, required=True)
    parser.add_argument("--weights-sha256", required=True)
    parser.add_argument("--run-dir", type=Path, required=True)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--epochs-head", type=int, default=5)
    parser.add_argument("--epochs-finetune", type=int, default=10)
    parser.add_argument("--device", choices=("cpu", "gpu"), default="cpu")
    parser.add_argument("--class-weight", choices=("none", "sqrt-inverse"), default="none")
    parser.add_argument("--benchmark-one-epoch", action="store_true",
                        help="Run exactly one frozen CPU epoch with one validation pass.")
    train(parser.parse_args())


if __name__ == "__main__":
    main()
