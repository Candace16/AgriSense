"""Offline candidate training with a custodian-pinned development-only export."""
import argparse
from hashlib import file_digest, sha256
from datetime import date
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np

from agrisense.data.field_pilot import canonical, unique_fields
from .detector import ARCHITECTURE, PREPROCESSING, Detector, build_model


def checked_json(path, pin):
    data = path.read_bytes()
    if sha256(data).hexdigest() != pin:
        raise ValueError("Unapproved document digest")
    return json.loads(data, object_pairs_hook=unique_fields)


def select_rows(dev):
    if dev["rule"] != "field-pilot-v2-whole-sites":
        raise ValueError("Require the whole-site freeze")
    parts = {"train": [], "validation": []}
    for row in dev["records"]:
        split = row["split"]
        if split not in parts:
            raise ValueError("Development export contains a reserved partition")
        if row["permission"] != "approved" or not {"retention", "evaluation"} <= set(row["permitted_uses"]):
            raise ValueError("Missing approval")
        if split == "train" and "detector_training" not in row["permitted_uses"]:
            raise ValueError("Missing training rights")
        labels = row["decision"]["labels"]
        if (row["medium"] == "synthetic" or row["decision"]["status"] != "verified"
                or date.fromisoformat(row["decision"]["valid_until"]) < date.today()):
            raise ValueError("Ineligible record")
        if labels["quality"] == "usable" and labels["leaf"] in ("non_leaf", "target_leaf"):
            parts[split].append((row["sha256"], int(labels["leaf"] == "target_leaf")))
    if any({label for _, label in rows} != {0, 1} for rows in parts.values()):
        raise ValueError("Both classes required in training and validation")
    return parts


def batches(rows, root):
    import re
    for digest, label in rows:
        if not re.fullmatch("[a-f0-9]{64}", digest):
            raise ValueError("Invalid image digest")
        path = root / digest
        if path.resolve().parent != root.resolve() or path.is_symlink():
            raise ValueError("Image outside approved store")
        with path.open("rb") as stream:
            data = stream.read(10 * 1024 * 1024 + 1)
        if sha256(data).hexdigest() != digest:
            raise ValueError("Image digest mismatch")
        batch, error, _ = Detector.preprocess(data)
        if error:
            raise ValueError(f"Reviewed usable image failed preprocessing: {digest} {error}")
        yield batch[0], np.array([label], dtype=np.float32)


def thresholds(scores, labels, policy):
    scores, labels = np.asarray(scores), np.asarray(labels)
    if scores.shape != labels.shape or not np.isfinite(scores).all() or ((scores < 0) | (scores > 1)).any():
        raise ValueError("Invalid validation scores")
    if set(labels) != {0, 1}:
        raise ValueError("Both classes required")
    limits = [policy[k] for k in ("max_false_accept", "max_false_reject", "max_abstention")]
    if any(type(v) not in (int, float) or not 0 <= v <= 1 for v in limits):
        raise ValueError("Invalid operating policy")
    best = None
    for lo in np.arange(0, 50) / 100:
        for hi in np.arange(51, 101) / 100:
            far = float((scores[labels == 0] >= hi).mean())
            frr = float((scores[labels == 1] <= lo).mean())
            abstain = float(((scores > lo) & (scores < hi)).mean())
            if far <= limits[0] and frr <= limits[1] and abstain <= limits[2]:
                rank = (far + frr, abstain, far, lo, -hi)
                if best is None or rank < best[0]:
                    best = rank, dict(reject_at=float(lo), accept_at=float(hi)), dict(false_accept=far, false_reject=frr, abstention=abstain)
    if best is None:
        raise ValueError("Validation meets no approved operating point")
    return best[1:]


def train(args):
    if args.output.exists():
        raise FileExistsError(args.output)
    dev = checked_json(args.development, args.development_sha256)
    parts = select_rows(dev)
    policy = checked_json(args.policy, args.policy_sha256)
    with args.encoder.open("rb") as stream:
        if file_digest(stream, "sha256").hexdigest() != args.encoder_sha256:
            raise ValueError("Encoder hash mismatch")
    import tensorflow as tf
    tf.keras.utils.set_random_seed(args.seed)
    tf.config.experimental.enable_op_determinism()
    dataset = {}
    for split, rows in parts.items():
        ds = tf.data.Dataset.from_generator(lambda r=rows: batches(r, args.images), output_signature=(
            tf.TensorSpec((160, 160, 3), tf.float32), tf.TensorSpec((1,), tf.float32)))
        if split == "train":
            ds = ds.shuffle(len(rows), seed=args.seed)
        dataset[split] = ds.batch(16)
    model = build_model(str(args.encoder.resolve()))
    model.compile(optimizer=tf.keras.optimizers.Adam(0.001), loss="binary_crossentropy")
    history = model.fit(dataset["train"], validation_data=dataset["validation"], epochs=args.epochs,
                        callbacks=[tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=3, restore_best_weights=True)])
    scores = model.predict(dataset["validation"], verbose=0).reshape(-1)
    operating, metrics = thresholds(scores, [y for _, y in parts["validation"]], policy)
    with TemporaryDirectory(dir=args.output.parent) as tmp:
        bundle = Path(tmp) / "bundle"
        bundle.mkdir()
        weights = bundle / "detector.weights.h5"
        model.save_weights(weights)
        with weights.open("rb") as stream:
            weights_hash = file_digest(stream, "sha256").hexdigest()
        spec = dict(architecture=ARCHITECTURE, preprocessing=PREPROCESSING, model_version=args.version,
                    weights_sha256=weights_hash, calibration_manifest_sha256=sha256(canonical(parts["validation"]).encode()).hexdigest(), **operating)
        training = dict(seed=args.seed, epochs=args.epochs, batch_size=16, learning_rate=.001,
                        classes=["non_leaf", "leaf"], development_sha256=args.development_sha256,
                        dataset_sha256=dev["parent_sha256"], encoder_sha256=args.encoder_sha256,
                        policy_sha256=args.policy_sha256, tensorflow=tf.__version__, keras=tf.keras.__version__, numpy=np.__version__,
                        history=history.history, validation=metrics, policy=policy)
        for name, doc in (("training.json", training), ("detector.json", spec)):
            (bundle / name).write_text(canonical(doc), encoding="utf8")
        Detector.load(bundle, sha256((bundle / "detector.json").read_bytes()).hexdigest())
        bundle.rename(args.output)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("development", "policy", "encoder", "images", "output"):
        p.add_argument("--" + name, required=True, type=Path)
    for name in ("development-sha256", "policy-sha256", "encoder-sha256", "version"):
        p.add_argument("--" + name, required=True)
    p.add_argument("--seed", default=42, type=int)
    p.add_argument("--epochs", default=15, type=int, choices=range(1, 101))
    train(p.parse_args())
