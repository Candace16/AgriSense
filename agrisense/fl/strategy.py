"""Custom Federated Learning strategies for AgriSense.

Provides:
- AgriSenseFedAvg: Extended FedAvg saving aggregated global weights after each round
  and aggregating validation metrics (accuracy, loss).
- AgriSenseFedProx: FedProx-style strategy configuration for non-IID data across
  different hill micro-climates in Uttarakhand.
"""

import os
from typing import Callable, Dict, List, Optional, Tuple, Union
import flwr as fl
from flwr.common import (
    EvaluateIns,
    EvaluateRes,
    FitIns,
    FitRes,
    MetricsAggregationFn,
    NDArrays,
    Parameters,
    Scalar,
    ndarrays_to_parameters,
    parameters_to_ndarrays,
)
from flwr.server.client_proxy import ClientProxy
import numpy as np


def weighted_average_metrics(metrics: List[Tuple[int, Dict[str, Scalar]]]) -> Dict[str, Scalar]:
    """Aggregate metrics by weighting according to number of samples."""
    accuracies = [num_examples * m["accuracy"] for num_examples, m in metrics if "accuracy" in m]
    examples = [num_examples for num_examples, m in metrics if "accuracy" in m]
    if not examples:
        return {}
    return {"accuracy": float(sum(accuracies) / sum(examples))}


class AgriSenseFedAvg(fl.server.strategy.FedAvg):
    """Production FedAvg strategy for AgriSense with checkpointing and metric aggregation."""

    def __init__(
        self,
        checkpoint_dir: str = "./checkpoints",
        evaluate_metrics_aggregation_fn: Optional[MetricsAggregationFn] = weighted_average_metrics,
        fit_metrics_aggregation_fn: Optional[MetricsAggregationFn] = weighted_average_metrics,
        **kwargs,
    ):
        super().__init__(
            evaluate_metrics_aggregation_fn=evaluate_metrics_aggregation_fn,
            fit_metrics_aggregation_fn=fit_metrics_aggregation_fn,
            **kwargs,
        )
        self.checkpoint_dir = checkpoint_dir
        os.makedirs(self.checkpoint_dir, exist_ok=True)
        self.latest_round_weights: Optional[NDArrays] = None

    def aggregate_fit(
        self,
        server_round: int,
        results: List[Tuple[ClientProxy, FitRes]],
        failures: List[Union[Tuple[ClientProxy, FitRes], BaseException]],
    ) -> Tuple[Optional[Parameters], Dict[str, Scalar]]:
        """Aggregate model weights using FedAvg and persist global checkpoint."""
        parameters_aggregated, metrics_aggregated = super().aggregate_fit(
            server_round, results, failures
        )

        if parameters_aggregated is not None:
            ndarrays = parameters_to_ndarrays(parameters_aggregated)
            self.latest_round_weights = ndarrays
            checkpoint_path = os.path.join(
                self.checkpoint_dir, f"global_model_round_{server_round}.npz"
            )
            # Save weights dictionary
            np.savez_compressed(checkpoint_path, *ndarrays)
            print(
                f"[AgriSense Strategy] Round {server_round} aggregated successfully. "
                f"Checkpoint saved to {checkpoint_path}."
            )

        return parameters_aggregated, metrics_aggregated


class AgriSenseFedProx(AgriSenseFedAvg):
    """FedProx strategy for handling non-IID data across Uttarakhand hill microclimates.
    
    Adds a proximal term mu to local client loss to constrain local updates from
    diverging too far from the global model when crops and soil conditions vary widely.
    """

    def __init__(self, mu: float = 0.01, **kwargs):
        super().__init__(**kwargs)
        self.mu = mu

    def configure_fit(
        self, server_round: int, parameters: Parameters, client_manager: fl.server.client_manager.ClientManager
    ) -> List[Tuple[ClientProxy, FitIns]]:
        """Pass proximal term mu in client config dictionary."""
        config_fit_list = super().configure_fit(server_round, parameters, client_manager)
        for _, fit_ins in config_fit_list:
            fit_ins.config["proximal_mu"] = self.mu
        return config_fit_list
