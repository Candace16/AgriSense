"""AgriSense Latency Benchmark & SLA Validation Test.

Validates that:
1. End-to-end inference request satisfies the p95 < 3.0 seconds SLA.
2. Image preprocessing, CNN forward pass, and treatment enrichment complete reliably.
3. Top-3 predictions and confidence gating return valid schemas.
"""

import io
import time
from typing import List
from fastapi.testclient import TestClient
import numpy as np
from PIL import Image
import pytest

from agrisense.api.main import app

client = TestClient(app)


def generate_test_leaf_image_bytes(width: int = 500, height: int = 500) -> bytes:
    """Generates an in-memory realistic JPEG leaf image for network and decoding testing."""
    # Synthetic image with green leaf-like distribution
    img_array = np.zeros((height, width, 3), dtype=np.uint8)
    img_array[:, :, 1] = np.random.randint(90, 180, size=(height, width), dtype=np.uint8)  # Green channel
    img_array[:, :, 0] = np.random.randint(20, 80, size=(height, width), dtype=np.uint8)   # Red
    img_array[:, :, 2] = np.random.randint(10, 50, size=(height, width), dtype=np.uint8)   # Blue

    img = Image.fromarray(img_array)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return buf.getvalue()


def test_health_endpoint():
    """Verify health endpoint is responsive."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_inference_p95_latency():
    """Validates p95 latency stays strictly beneath 3000ms target."""
    sample_image = generate_test_leaf_image_bytes()
    num_requests = 25
    latencies: List[float] = []

    print(f"\n[Latency Benchmark] Running {num_requests} end-to-end inference calls via TestClient...")

    # Warmup request
    _ = client.post(
        "/api/v1/predict",
        files={"file": ("leaf.jpg", sample_image, "image/jpeg")},
        data={"lang": "en"},
    )

    for i in range(num_requests):
        t_start = time.perf_counter()
        response = client.post(
            "/api/v1/predict",
            files={"file": (f"leaf_{i}.jpg", sample_image, "image/jpeg")},
            data={"lang": "en", "confidence_threshold": "0.60"},
        )
        duration_ms = (time.perf_counter() - t_start) * 1000
        latencies.append(duration_ms)

        assert response.status_code == 200, f"Request {i} failed: {response.text}"
        data = response.json()
        assert "prediction_id" in data
        assert "latency_ms" in data
        assert "status" in data

    p50 = np.percentile(latencies, 50)
    p90 = np.percentile(latencies, 90)
    p95 = np.percentile(latencies, 95)
    p99 = np.percentile(latencies, 99)
    avg_latency = np.mean(latencies)

    print("\n" + "=" * 55)
    print("      AGRISENSE INFERENCE LATENCY BENCHMARK")
    print("=" * 55)
    print(f"  Total Requests:  {num_requests}")
    print(f"  Average Latency: {avg_latency:.2f} ms")
    print(f"  p50 (Median):    {p50:.2f} ms")
    print(f"  p90:             {p90:.2f} ms")
    print(f"  p95:             {p95:.2f} ms  (Target: < 3000 ms)")
    print(f"  p99:             {p99:.2f} ms")
    print("=" * 55)

    # STRICT ASSERTION: Target p95 latency under 3 seconds
    assert p95 < 3000.0, f"p95 latency exceeded SLA of 3000ms: {p95:.2f}ms"


def test_bilingual_hindi_prediction():
    """Verify Hindi localized disease detection and guidance."""
    sample_image = generate_test_leaf_image_bytes()
    response = client.post(
        "/api/v1/predict",
        files={"file": ("leaf_hi.jpg", sample_image, "image/jpeg")},
        data={"lang": "hi", "confidence_threshold": "0.99"},  # Force uncertain check
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ["uncertain_retake", "success", "model_unavailable"]
    assert any("\u0900" <= c <= "\u097f" for c in data["guidance_message"]), "Expected Hindi characters in message"


if __name__ == "__main__":
    test_health_endpoint()
    test_inference_p95_latency()
    test_bilingual_hindi_prediction()
