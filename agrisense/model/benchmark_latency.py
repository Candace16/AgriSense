"""AgriSense Latency Benchmark Runner with Hardware Introspection.

Profiles 200 requests across both Keras and INT8 TFLite runtimes.
Gathers and embeds comprehensive host hardware information:
- CPU model, architecture, and thread count
- Total and available System RAM
- GPU accelerator device name, compute capability, and memory
- Operating System & Python/TensorFlow runtime environment

Exports complete results to JSON.
"""

import argparse
from datetime import datetime
import json
import os
import platform
import time
from typing import Dict, List, Optional
import numpy as np

try:
    import psutil
    HAS_PSUTIL = True
except ImportError:
    HAS_PSUTIL = False

try:
    import tensorflow as tf
    HAS_TF = True
except ImportError:
    tf = None
    HAS_TF = False

from agrisense.model.model import INPUT_SHAPE


def collect_hardware_specs() -> Dict:
    """Introspects host machine hardware and platform environment."""
    specs = {
        "os": platform.system(),
        "os_release": platform.release(),
        "os_version": platform.version(),
        "architecture": platform.machine(),
        "processor": platform.processor() or "Unknown CPU",
        "cpu_count_logical": os.cpu_count() or 1,
        "python_version": platform.python_version(),
    }

    if HAS_PSUTIL:
        mem = psutil.virtual_memory()
        specs["ram_total_gb"] = round(mem.total / (1024 ** 3), 2)
        specs["ram_available_gb"] = round(mem.available / (1024 ** 3), 2)
    else:
        specs["ram_total_gb"] = "psutil_not_installed"

    if HAS_TF and tf is not None:
        specs["tensorflow_version"] = tf.__version__
        gpus = tf.config.list_physical_devices("GPU")
        if gpus:
            specs["gpu_available"] = True
            specs["gpu_devices"] = [g.name for g in gpus]
            try:
                device_details = tf.config.experimental.get_device_details(gpus[0])
                specs["gpu_name"] = device_details.get("device_name", "NVIDIA GPU")
                specs["gpu_compute_capability"] = device_details.get("compute_capability", "N/A")
            except Exception:
                specs["gpu_name"] = "Detected NVIDIA GPU"
        else:
            specs["gpu_available"] = False
            specs["gpu_devices"] = []
    else:
        specs["gpu_available"] = False
        specs["gpu_devices"] = []

    return specs


def benchmark_keras_runtime(model_path: str, num_requests: int = 200) -> Dict:
    if not (HAS_TF and os.path.exists(model_path)):
        return {"status": "skipped", "reason": f"Model not found at {model_path}"}

    print(f"\n[Benchmark] Loading Keras model from {model_path}...")
    model = tf.keras.models.load_model(model_path)
    sample_tensor = np.random.uniform(0.0, 255.0, size=(1, *INPUT_SHAPE)).astype(np.float32)

    # Warmup
    for _ in range(10):
        _ = model.predict(sample_tensor, verbose=0)

    latencies = []
    for _ in range(num_requests):
        t0 = time.perf_counter()
        _ = model.predict(sample_tensor, verbose=0)
        latencies.append((time.perf_counter() - t0) * 1000)

    p95 = float(np.percentile(latencies, 95))
    return {
        "num_requests": num_requests,
        "mean_ms": round(float(np.mean(latencies)), 2),
        "min_ms": round(float(np.min(latencies)), 2),
        "max_ms": round(float(np.max(latencies)), 2),
        "p50_ms": round(float(np.percentile(latencies, 50)), 2),
        "p90_ms": round(float(np.percentile(latencies, 90)), 2),
        "p95_ms": round(p95, 2),
        "p99_ms": round(float(np.percentile(latencies, 99)), 2),
        "sla_met_under_3s": bool(p95 < 3000.0),
    }


def benchmark_tflite_runtime(tflite_path: str, num_requests: int = 200) -> Dict:
    if not (HAS_TF and os.path.exists(tflite_path)):
        return {"status": "skipped", "reason": f"TFLite model not found at {tflite_path}"}

    print(f"[Benchmark] Loading TFLite model from {tflite_path}...")
    interpreter = tf.lite.Interpreter(model_path=tflite_path)
    interpreter.allocate_tensors()
    input_details = interpreter.get_input_details()
    output_details = interpreter.get_output_details()

    sample_tensor = np.random.uniform(0.0, 255.0, size=(1, *INPUT_SHAPE)).astype(np.float32)

    # Warmup
    for _ in range(10):
        interpreter.set_tensor(input_details[0]["index"], sample_tensor)
        interpreter.invoke()
        _ = interpreter.get_tensor(output_details[0]["index"])

    latencies = []
    for _ in range(num_requests):
        t0 = time.perf_counter()
        interpreter.set_tensor(input_details[0]["index"], sample_tensor)
        interpreter.invoke()
        _ = interpreter.get_tensor(output_details[0]["index"])
        latencies.append((time.perf_counter() - t0) * 1000)

    p95 = float(np.percentile(latencies, 95))
    return {
        "num_requests": num_requests,
        "mean_ms": round(float(np.mean(latencies)), 2),
        "min_ms": round(float(np.min(latencies)), 2),
        "max_ms": round(float(np.max(latencies)), 2),
        "p50_ms": round(float(np.percentile(latencies, 50)), 2),
        "p90_ms": round(float(np.percentile(latencies, 90)), 2),
        "p95_ms": round(p95, 2),
        "p99_ms": round(float(np.percentile(latencies, 99)), 2),
        "sla_met_under_3s": bool(p95 < 3000.0),
    }


def run_benchmark(
    keras_path: str = "./models/centralized_mobilenetv2.keras",
    tflite_path: str = "./models/agrisense_quantized.tflite",
    num_requests: int = 200,
    output_json: str = "./models/latency_benchmark_with_hardware.json",
):
    os.makedirs(os.path.dirname(output_json) or ".", exist_ok=True)
    hw_specs = collect_hardware_specs()

    print("\n" + "=" * 75)
    print("      AGRISENSE INFERENCE LATENCY BENCHMARK WITH HARDWARE SPECS")
    print("=" * 75)
    print(f"  OS / Architecture:  {hw_specs['os']} ({hw_specs['architecture']})")
    print(f"  CPU Cores:          {hw_specs['cpu_count_logical']} threads")
    print(f"  Total RAM:          {hw_specs.get('ram_total_gb', 'N/A')} GB")
    print(f"  GPU Accelerator:    {hw_specs.get('gpu_name', 'None (CPU Execution)')}")
    print(f"  Benchmark Requests: {num_requests} per runtime")
    print("=" * 75)

    keras_res = benchmark_keras_runtime(keras_path, num_requests=num_requests)
    tflite_res = benchmark_tflite_runtime(tflite_path, num_requests=num_requests)

    report = {
        "timestamp": datetime.utcnow().isoformat(),
        "hardware_specs": hw_specs,
        "benchmark_requests": num_requests,
        "keras_model": keras_res,
        "tflite_model": tflite_res,
    }

    print("\nBenchmark Results:")
    print("-" * 65)
    if "p50_ms" in keras_res:
        print(f"  Keras Model  -> p50: {keras_res['p50_ms']} ms | p95: {keras_res['p95_ms']} ms | p99: {keras_res['p99_ms']} ms | SLA Met: {keras_res['sla_met_under_3s']}")
    else:
        print(f"  Keras Model: {keras_res.get('reason')}")

    if "p50_ms" in tflite_res:
        print(f"  TFLite Model -> p50: {tflite_res['p50_ms']} ms | p95: {tflite_res['p95_ms']} ms | p99: {tflite_res['p99_ms']} ms | SLA Met: {tflite_res['sla_met_under_3s']}")
    else:
        print(f"  TFLite Model: {tflite_res.get('reason')}")
    print("-" * 65)

    with open(output_json, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"\n[Done] Full benchmark with hardware report saved to: {os.path.abspath(output_json)}\n")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgriSense Latency & Hardware Benchmark")
    parser.add_argument("--keras_path", default="./models/centralized_mobilenetv2.keras")
    parser.add_argument("--tflite_path", default="./models/agrisense_quantized.tflite")
    parser.add_argument("--requests", type=int, default=200)
    parser.add_argument("--output", default="./models/latency_benchmark_with_hardware.json")

    args = parser.parse_args()
    run_benchmark(
        keras_path=args.keras_path,
        tflite_path=args.tflite_path,
        num_requests=args.requests,
        output_json=args.output,
    )
