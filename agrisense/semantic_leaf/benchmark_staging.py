"""Offline software timing with a disposable forced-accept semantic graph and a synthetic PNG."""
from hashlib import file_digest, sha256
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter

STARTED = perf_counter()

import numpy as np
from PIL import Image

from .detector import ARCHITECTURE, PREPROCESSING, Detector, build_model


def timed(call):
    start = perf_counter()
    result = call()
    return result, round((perf_counter() - start) * 1000, 2)


def main():
    from agrisense.api.services.inference import AgriSenseInferenceEngine
    from agrisense.model.release import DEFAULT_RELEASE
    from agrisense.model.benchmark import WindowsResources
    from .staging import assess

    monitor = WindowsResources()
    data = BytesIO()
    Image.fromarray(np.random.default_rng(42).integers(0, 255, (160, 160, 3), dtype=np.uint8)).save(data, "PNG")
    image = data.getvalue()
    with TemporaryDirectory() as temp:
        path = Path(temp)
        model = build_model()
        head = model.layers[-1]
        kernel, bias = head.get_weights()
        head.set_weights([np.zeros_like(kernel), np.full_like(bias, 5)])
        weights = path / "detector.weights.h5"
        model.save_weights(weights)
        with weights.open("rb") as stream:
            whash = file_digest(stream, "sha256").hexdigest()
        spec = dict(architecture=ARCHITECTURE, preprocessing=PREPROCESSING, model_version="timing-fixture",
                    weights_sha256=whash, calibration_manifest_sha256="0"*64, reject_at=.25, accept_at=.75)
        payload = json.dumps(spec).encode()
        (path / "detector.json").write_bytes(payload)
        det, sem_load = timed(lambda: Detector.load(path, sha256(payload).hexdigest()))
        engine, dis_load = timed(lambda: AgriSenseInferenceEngine(DEFAULT_RELEASE))
        if not engine.is_model_loaded:
            raise RuntimeError("Release unavailable")
        batch, _ = engine.preprocess_image(image)
        chain = lambda: assess(image, "Apple", det, engine)
        out, first = timed(chain)
        if not out.ranked:
            raise RuntimeError("Benchmark did not exercise disease inference")
        metrics = dict(semantic_load_ms=sem_load, disease_load_ms=dis_load, first_chain_ms=first)
        metrics["fresh_process_to_first_result_ms"] = round((perf_counter() - STARTED) * 1000, 2)
        for key, call in (("semantic", lambda: det.assess(image)), ("disease_forward", lambda: engine._run_raw_inference(batch)), ("chain", chain)):
            times = [timed(call)[1] for _ in range(10)]
            metrics[key] = dict(median_ms=float(np.median(times)), max_ms=max(times))
        memory = monitor.read(path)
        metrics["rss_mib"] = round(memory["rss_bytes"] / 2**20, 1)
        metrics["peak_working_set_mib"] = round(memory["process_peak_rss_bytes"] / 2**20, 1)
        print(json.dumps(metrics))


if __name__ == "__main__":
    main()
