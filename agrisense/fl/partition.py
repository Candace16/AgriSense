"""AgriSense Non-IID Dirichlet Dataset Partitioner.

Splits the real training set across 5 edge clients using a Dirichlet distribution (Dir(alpha)).
Lower alpha (e.g. 0.5) creates strong non-IID skew reflecting real-world hill terrain
(where Almora grows Apples/Potatoes, Chamoli grows Corn/Millets, etc.).

Outputs:
1. Per-client image manifests: client_1_manifest.json ... client_5_manifest.json
2. Per-client class histogram table: client_class_histogram.csv
3. Partition summary: partition_summary.json
"""

import argparse
from collections import defaultdict
import csv
import json
import os
from pathlib import Path
import numpy as np

from agrisense.model.model import PLANT_VILLAGE_CLASSES


def partition_dirichlet(
    train_dir: str = "./data/processed/train",
    num_clients: int = 5,
    alpha: float = 0.5,
    seed: int = 42,
    output_dir: str = "./data/partitions",
):
    train_path = Path(train_dir)
    if not train_path.exists() or not any(train_path.iterdir()):
        error_msg = f"""
================================================================================
CRITICAL ERROR: TRAINING DATASET NOT FOUND AT:
  {train_path.resolve()}

AgriSense requires genuine held-out training data to partition across FL edge nodes.
Synthetic data fallback has been permanently removed.

Run the data preparation script first:
  python -m agrisense.data.prepare --plantvillage_dir ./data/plantvillage_raw
================================================================================
"""
        raise FileNotFoundError(error_msg)

    np.random.seed(seed)
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    print("\n" + "=" * 70)
    print("      AGRISENSE DIRICHLET NON-IID DATASET PARTITIONING")
    print("=" * 70)
    print(f"  Source Train Dir: {train_path.resolve()}")
    print(f"  Number of Clients: {num_clients}")
    print(f"  Dirichlet Alpha:   {alpha} (smaller = higher non-IID hill skew)")
    print("=" * 70 + "\n")

    # Discover images per class
    class_images = defaultdict(list)
    for cls_name in PLANT_VILLAGE_CLASSES:
        cls_dir = train_path / cls_name
        if cls_dir.exists():
            for img in cls_dir.glob("*"):
                if img.suffix.lower() in [".jpg", ".jpeg", ".png"]:
                    class_images[cls_name].append(str(img.resolve()))

    client_data = {i: defaultdict(list) for i in range(num_clients)}
    histogram = {cls_name: [0] * num_clients for cls_name in PLANT_VILLAGE_CLASSES}

    for cls_name, img_paths in class_images.items():
        n_samples = len(img_paths)
        if n_samples == 0:
            continue

        np.random.shuffle(img_paths)
        # Sample proportions from Dirichlet(alpha)
        proportions = np.random.dirichlet(np.repeat(alpha, num_clients))
        # Convert proportions to counts
        counts = (proportions * n_samples).astype(int)
        # Fix rounding remainder
        diff = n_samples - np.sum(counts)
        counts[np.argmax(counts)] += diff

        idx = 0
        for client_id, count in enumerate(counts):
            client_images = img_paths[idx : idx + count]
            idx += count
            client_data[client_id][cls_name].extend(client_images)
            histogram[cls_name][client_id] += len(client_images)

    # Save per-client manifests
    for client_id in range(num_clients):
        manifest_file = out_path / f"client_{client_id + 1}_manifest.json"
        flat_records = []
        for cls_name, paths in client_data[client_id].items():
            for p in paths:
                flat_records.append({"image_path": p, "class_name": cls_name})

        with open(manifest_file, "w", encoding="utf-8") as f:
            json.dump(flat_records, f, indent=2)

    # Save CSV histogram
    csv_file = out_path / "client_class_histogram.csv"
    with open(csv_file, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["class_name"] + [f"client_{i + 1}" for i in range(num_clients)] + ["total"]
        writer.writerow(header)
        for cls_name in PLANT_VILLAGE_CLASSES:
            row = [cls_name] + histogram[cls_name] + [sum(histogram[cls_name])]
            writer.writerow(row)

    # Print summary table
    print("Client Partition Summary:")
    print("-" * 55)
    print(f"{'Client ID':<12} | {'Total Samples':<15} | {'Dominant Class Share'}")
    print("-" * 55)
    summary_data = {}
    for i in range(num_clients):
        total_c = sum(len(v) for v in client_data[i].values())
        max_cls = max(client_data[i].keys(), key=lambda k: len(client_data[i][k])) if client_data[i] else "None"
        max_cnt = len(client_data[i][max_cls]) if client_data[i] else 0
        pct = (max_cnt / total_c * 100) if total_c > 0 else 0.0
        print(f"Node {i + 1:<7} | {total_c:<15} | {max_cls} ({pct:.1f}%)")
        summary_data[f"client_{i + 1}"] = {
            "total_samples": total_c,
            "dominant_class": max_cls,
            "dominant_class_percent": round(pct, 2),
            "manifest_path": str((out_path / f"client_{i + 1}_manifest.json").resolve()),
        }

    summary_file = out_path / "partition_summary.json"
    with open(summary_file, "w", encoding="utf-8") as f:
        json.dump(summary_data, f, indent=2)

    print("-" * 55)
    print(f"[Done] Class histogram exported: {csv_file}")
    print(f"[Done] Partition summary: {summary_file}\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgriSense Non-IID Dirichlet Partitioner")
    parser.add_argument("--train_dir", default="./data/processed/train")
    parser.add_argument("--num_clients", type=int, default=5)
    parser.add_argument("--alpha", type=float, default=0.5, help="Dirichlet concentration parameter")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output_dir", default="./data/partitions")

    args = parser.parse_args()
    partition_dirichlet(
        train_dir=args.train_dir,
        num_clients=args.num_clients,
        alpha=args.alpha,
        seed=args.seed,
        output_dir=args.output_dir,
    )
