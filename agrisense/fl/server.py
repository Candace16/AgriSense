"""Flower Federated Learning server for AgriSense.

Manages FL aggregation rounds with edge nodes, aggregates weights with FedAvg/FedProx,
and outputs model checkpoints.
"""

import argparse
import os
from typing import Dict, Optional
import flwr as fl

from agrisense.fl.strategy import AgriSenseFedAvg, AgriSenseFedProx, weighted_average_metrics


def get_server_strategy(
    strategy_type: str = "fedavg",
    min_clients: int = 5,
    checkpoint_dir: str = "./checkpoints",
    mu: float = 0.01,
) -> fl.server.strategy.Strategy:
    """Instantiate federated learning strategy."""
    if strategy_type.lower() == "fedprox":
        print(f"[FL Server] Initializing AgriSenseFedProx (mu={mu}, min_clients={min_clients})...")
        return AgriSenseFedProx(
            mu=mu,
            fraction_fit=1.0,
            fraction_evaluate=1.0,
            min_fit_clients=min_clients,
            min_evaluate_clients=min_clients,
            min_available_clients=min_clients,
            checkpoint_dir=checkpoint_dir,
            evaluate_metrics_aggregation_fn=weighted_average_metrics,
            fit_metrics_aggregation_fn=weighted_average_metrics,
        )

    print(f"[FL Server] Initializing AgriSenseFedAvg (min_clients={min_clients})...")
    return AgriSenseFedAvg(
        fraction_fit=1.0,
        fraction_evaluate=1.0,
        min_fit_clients=min_clients,
        min_evaluate_clients=min_clients,
        min_available_clients=min_clients,
        checkpoint_dir=checkpoint_dir,
        evaluate_metrics_aggregation_fn=weighted_average_metrics,
        fit_metrics_aggregation_fn=weighted_average_metrics,
    )


def start_server(
    server_address: str = "0.0.0.0:8080",
    num_rounds: int = 5,
    min_clients: int = 5,
    strategy_type: str = "fedavg",
    checkpoint_dir: str = "./checkpoints",
    mu: float = 0.01,
) -> None:
    """Launch Flower server."""
    os.makedirs(checkpoint_dir, exist_ok=True)
    strategy = get_server_strategy(
        strategy_type=strategy_type,
        min_clients=min_clients,
        checkpoint_dir=checkpoint_dir,
        mu=mu,
    )

    print(f"[FL Server] Starting AgriSense FL server at {server_address} for {num_rounds} rounds.")
    fl.server.start_server(
        server_address=server_address,
        config=fl.server.ServerConfig(num_rounds=num_rounds),
        strategy=strategy,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgriSense Federated Learning Server")
    parser.add_argument("--address", default="0.0.0.0:8080", help="Address to bind server to")
    parser.add_argument("--rounds", type=int, default=5, help="Number of FL rounds")
    parser.add_argument("--min_clients", type=int, default=5, help="Minimum active clients per round")
    parser.add_argument("--strategy", choices=["fedavg", "fedprox"], default="fedavg", help="Aggregation strategy")
    parser.add_argument("--checkpoint_dir", default="./checkpoints", help="Directory to save aggregated weights")
    parser.add_argument("--mu", type=float, default=0.01, help="FedProx proximal regularization parameter")

    args = parser.parse_args()
    start_server(
        server_address=args.address,
        num_rounds=args.rounds,
        min_clients=args.min_clients,
        strategy_type=args.strategy,
        checkpoint_dir=args.checkpoint_dir,
        mu=args.mu,
    )
