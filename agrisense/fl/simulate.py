"""AgriSense 5-Node Federated Learning Simulation.

Executes a 15-round Federated Learning simulation across 5 real partitions:
- Strategy options: FedAvg or FedProx (with proximal term mu for non-IID hill skew)
- Evaluates aggregated global model after every round on the real held-out validation set
- Logs per-round validation accuracy and loss
- Saves the trained global model to ./models/federated_mobilenetv2.keras
- Strict validation: Raises clear FileNotFoundError if partitions or val set missing.
"""

import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import sys
from typing import Dict, List, Optional, Tuple
import flwr as fl
import numpy as np
import tensorflow as tf

from agrisense.fl.client import AgriSenseClient
from agrisense.fl.strategy import AgriSenseFedAvg, AgriSenseFedProx, weighted_average_metrics
from agrisense.model.model import (
    IMAGE_SIZE,
    NUM_CLASSES,
    configured_backbone_weights,
    create_crop_disease_model,
)


def verify_simulation_inputs(partitions_dir: Path, val_dir: Path, num_clients: int) -> None:
    if not partitions_dir.exists():
        error_msg = f"""
================================================================================
CRITICAL ERROR: PARTITIONS DIRECTORY NOT FOUND AT:
  {partitions_dir.resolve()}

AgriSense simulation requires genuine Dirichlet partitioned datasets.
Please generate partitions first:
  python -m agrisense.fl.partition --train_dir ./data/processed/train --num_clients {num_clients}
================================================================================
"""
        raise FileNotFoundError(error_msg)

    for i in range(1, num_clients + 1):
        manifest = partitions_dir / f"client_{i}_manifest.json"
        if not manifest.exists():
            raise FileNotFoundError(f"Missing partition manifest for client {i}: {manifest.resolve()}")

    if not val_dir.exists() or not any(val_dir.iterdir()):
        raise FileNotFoundError(
            f"Validation dataset not found at {val_dir.resolve()}.\n"
            "Please run data preparation: python -m agrisense.data.prepare"
        )


def evaluate_on_val_set(model: tf.keras.Model, val_dir: Path, batch_size: int = 32) -> Tuple[float, float]:
    val_ds = tf.keras.utils.image_dataset_from_directory(
        str(val_dir),
        image_size=IMAGE_SIZE,
        batch_size=batch_size,
        shuffle=False,
    ).prefetch(tf.data.AUTOTUNE)
    loss, acc = model.evaluate(val_ds, verbose=0)
    return float(loss), float(acc)


def run_federated_simulation(
    partitions_dir: str = "./data/partitions",
    val_dir: str = "./data/processed/val",
    num_rounds: int = 15,
    num_clients: int = 5,
    strategy_name: str = "fedprox",
    mu: float = 0.01,
    output_dir: str = "./models",
    checkpoints_dir: str = "./checkpoints",
):
    part_path = Path(partitions_dir)
    val_path = Path(val_dir)
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    os.makedirs(checkpoints_dir, exist_ok=True)

    verify_simulation_inputs(part_path, val_path, num_clients)

    print("\n" + "=" * 70)
    print("      AGRISENSE FEDERATED LEARNING SIMULATION (15 ROUNDS)")
    print("=" * 70)
    print(f"  Edge Nodes:         {num_clients} Clients (Uttarakhand Regional Partitions)")
    print(f"  Federated Strategy: {strategy_name.upper()} (mu={mu if strategy_name == 'fedprox' else 'N/A'})")
    print(f"  Total FL Rounds:    {num_rounds}")
    print(f"  Validation Set:     {val_path.resolve()}")
    print("  Privacy Guarantee:  Raw photos never leave edge nodes; weights only.")
    print("=" * 70 + "\n")

    # Strategy setup
    if strategy_name.lower() == "fedprox":
        strategy = AgriSenseFedProx(
            mu=mu,
            fraction_fit=1.0,
            fraction_evaluate=1.0,
            min_fit_clients=num_clients,
            min_available_clients=num_clients,
            checkpoint_dir=checkpoints_dir,
            evaluate_metrics_aggregation_fn=weighted_average_metrics,
            fit_metrics_aggregation_fn=weighted_average_metrics,
        )
    else:
        strategy = AgriSenseFedAvg(
            fraction_fit=1.0,
            fraction_evaluate=1.0,
            min_fit_clients=num_clients,
            min_available_clients=num_clients,
            checkpoint_dir=checkpoints_dir,
            evaluate_metrics_aggregation_fn=weighted_average_metrics,
            fit_metrics_aggregation_fn=weighted_average_metrics,
        )

    # Instantiate real clients
    print("[FL Coordinator] Instantiating 5 edge clients with on-disk leaf partitions...")
    clients = [
        AgriSenseClient(
            node_id=i + 1,
            manifest_path=part_path / f"client_{i + 1}_manifest.json",
            local_epochs=1,
            batch_size=16,
        )
        for i in range(num_clients)
    ]

    # Initialize global model
    global_model = create_crop_disease_model(num_classes=NUM_CLASSES, **configured_backbone_weights())
    current_weights = global_model.get_weights()
    current_params = fl.common.ndarrays_to_parameters(current_weights)

    round_history = []
    best_val_acc = 0.0
    best_model_path = out_path / "federated_mobilenetv2.keras"

    for r in range(1, num_rounds + 1):
        print(f"\n--- [FL Round {r:02d}/{num_rounds:02d}] Aggregating Weights Across {num_clients} Edge Nodes ---")
        fit_results = []
        config = {"proximal_mu": mu}

        # Local training on each edge client
        for client in clients:
            client_weights = fl.common.parameters_to_ndarrays(current_params)
            weights, num_examples, metrics = client.fit(client_weights, config)
            fit_res = fl.common.FitRes(
                status=fl.common.Status(code=fl.common.Code.OK, message="Success"),
                parameters=fl.common.ndarrays_to_parameters(weights),
                num_examples=num_examples,
                metrics=metrics,
            )
            fit_results.append((None, fit_res))

        # FedAvg / FedProx Aggregation
        aggregated_params, _ = strategy.aggregate_fit(r, fit_results, [])
        if aggregated_params is not None:
            current_params = aggregated_params

        # Update global model and evaluate on held-out validation set
        aggregated_weights = fl.common.parameters_to_ndarrays(current_params)
        global_model.set_weights(aggregated_weights)
        val_loss, val_acc = evaluate_on_val_set(global_model, val_path)

        print(f"[Round {r:02d} Validation] Loss: {val_loss:.4f} | Accuracy: {val_acc:.2%}")

        round_record = {
            "round": r,
            "val_loss": round(val_loss, 4),
            "val_accuracy": round(val_acc, 4),
            "timestamp": datetime.utcnow().isoformat(),
        }
        round_history.append(round_record)

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            global_model.save(best_model_path)
            print(f"  >>> New Best Federated Model saved! (Val Acc: {val_acc:.2%})")

    # Export full federated training history
    history_file = out_path / "federated_training_history.json"
    with open(history_file, "w", encoding="utf-8") as f:
        json.dump(
            {
                "strategy": strategy_name,
                "mu": mu if strategy_name == "fedprox" else 0.0,
                "num_rounds": num_rounds,
                "num_clients": num_clients,
                "best_val_accuracy": round(best_val_acc, 4),
                "history": round_history,
            },
            f,
            indent=2,
        )

    print("\n" + "=" * 70)
    print("      FEDERATED LEARNING SIMULATION COMPLETE")
    print("=" * 70)
    print(f"  Peak Validation Accuracy: {best_val_acc:.2%}")
    print(f"  Saved Global Model:       {best_model_path.resolve()}")
    print(f"  Saved Training History:   {history_file.resolve()}")
    print("=" * 70 + "\n")

    return global_model, round_history


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgriSense 15-Round FL Simulation")
    parser.add_argument("--partitions_dir", default="./data/partitions")
    parser.add_argument("--val_dir", default="./data/processed/val")
    parser.add_argument("--rounds", type=int, default=15)
    parser.add_argument("--clients", type=int, default=5)
    parser.add_argument("--strategy", choices=["fedavg", "fedprox"], default="fedprox")
    parser.add_argument("--mu", type=float, default=0.01)
    parser.add_argument("--output_dir", default="./models")
    parser.add_argument("--checkpoints_dir", default="./checkpoints")

    args = parser.parse_args()
    run_federated_simulation(
        partitions_dir=args.partitions_dir,
        val_dir=args.val_dir,
        num_rounds=args.rounds,
        num_clients=args.clients,
        strategy_name=args.strategy,
        mu=args.mu,
        output_dir=args.output_dir,
        checkpoints_dir=args.checkpoints_dir,
    )
