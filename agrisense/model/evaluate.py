"""Final, explicit evaluation of a frozen checkpoint on the approved v2 test split."""

import argparse
import json
from pathlib import Path

import tensorflow as tf

from agrisense.model.metrics import stream_evaluation
from agrisense.model.training_data import (
    PACKAGE, audited_image_root, batches, configure_execution, file_sha256, read_frozen_splits,
)

RUNS_ROOT = PACKAGE.parent / "runs"


def write_json(path: Path, contents: dict) -> None:
    with path.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(contents, stream, indent=2, allow_nan=False)
        stream.write("\n")


def training_run_dir(path: Path) -> Path:
    root = RUNS_ROOT.absolute()
    resolved = path.resolve()
    if not resolved.is_relative_to(root) or resolved == root:
        raise ValueError(f"Choose a run directory under {root}.")
    return resolved


def frozen_selection(run_dir: Path, dataset_sha256: str) -> tuple[Path, dict]:
    selected = run_dir / "selected"
    approval = json.loads((selected / "selection.json").read_text(encoding="utf-8"))
    if approval["manifest_sha256"] != dataset_sha256.lower() or approval["source_partition"] != "validation":
        raise ValueError("Checkpoint selection does not match this dataset and validation policy.")
    weights = selected / "best.keras"
    policy_path = selected / "thresholds.json"
    if (file_sha256(weights) != approval["model_sha256"]
            or file_sha256(policy_path) != approval["thresholds_sha256"]):
        raise ValueError("The selected model or validation policy has changed.")
    policy = json.loads(policy_path.read_text(encoding="utf-8"))
    if policy["source_partition"] != "validation":
        raise ValueError("Evaluation requires frozen, validation-only thresholds.")
    return weights, policy["selected"]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--dataset-sha256", required=True)
    parser.add_argument("--image-root", type=Path, required=True)
    parser.add_argument("--run-dir", type=Path, required=True)
    parser.add_argument("--partition", choices=("test",), required=True)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--device", choices=("cpu", "gpu"), default="cpu")
    args = parser.parse_args()

    run_dir = training_run_dir(args.run_dir)
    selected_weights, threshold = frozen_selection(run_dir, args.dataset_sha256)
    report_path = run_dir / "reports/test.json"
    if report_path.exists() or report_path.is_symlink():
        raise FileExistsError(f"Final test report already exists: {report_path}")
    records = read_frozen_splits(args.dataset, args.dataset_sha256, ("test",))["test"]
    root = audited_image_root(args.image_root)
    configure_execution(args.device, 42)
    model = tf.keras.models.load_model(selected_weights, compile=False)
    evaluation = stream_evaluation(model, batches(root, records, args.batch_size))
    report = evaluation.report()
    report.update(
        manifest_sha256=args.dataset_sha256.lower(),
        model_sha256=file_sha256(selected_weights),
        partition="test",
        abstention=evaluation.abstention(threshold["confidence_threshold"], threshold["top_two_margin"]),
    )
    write_json(report_path, report)
    print(f"Final evaluation report saved to {report_path}")


if __name__ == "__main__":
    main()
