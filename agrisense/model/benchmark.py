"""Resource sampling and the deliberately single-epoch CPU benchmark."""

import ctypes as ct
from datetime import datetime, timezone
import json
import math
import os
import shutil
from threading import Event, Lock, Thread
from time import monotonic, process_time

import tensorflow as tf

from agrisense.model.evaluate import write_json
from agrisense.model.metrics import stream_evaluation
from agrisense.model.model import BACKBONE_NAME
from agrisense.model.training_data import file_sha256

MIB = 1 << 20
MIN_RAM_MIB = 192
MIN_COMMIT_MIB = 512
MIN_DISK_MIB = 1024
LOW_RAM_SAMPLES = 3
SAMPLE_SECONDS = 2


class MemoryStatus(ct.Structure):
    _fields_ = [("length", ct.c_uint32), ("load", ct.c_uint32)] + [
        (name, ct.c_uint64) for name in (
            "physical", "physical_available", "commit", "commit_available",
            "virtual", "virtual_available", "extended_available",
        )
    ]


class ProcessMemory(ct.Structure):
    _fields_ = [("size", ct.c_uint32), ("faults", ct.c_uint32)] + [
        (name, ct.c_size_t) for name in (
            "peak_rss", "rss", "peak_paged_pool", "paged_pool", "peak_nonpaged_pool",
            "nonpaged_pool", "pagefile", "peak_pagefile",
        )
    ]


def _utc():
    return datetime.now(timezone.utc).isoformat()


class WindowsResources:
    def __init__(self):
        if os.name != "nt":
            raise RuntimeError("The current CPU benchmark monitor requires Windows.")
        self.kernel = ct.WinDLL("kernel32", use_last_error=True)
        self.psapi = ct.WinDLL("psapi", use_last_error=True)
        self.kernel.GetCurrentProcess.restype = ct.c_void_p
        self.kernel.GlobalMemoryStatusEx.argtypes = [ct.POINTER(MemoryStatus)]
        self.kernel.GetSystemTimes.argtypes = [ct.POINTER(ct.c_uint64)] * 3
        self.psapi.GetProcessMemoryInfo.argtypes = [ct.c_void_p, ct.POINTER(ProcessMemory), ct.c_uint32]
        self.process = self.kernel.GetCurrentProcess()

    def read(self, drive):
        memory = MemoryStatus()
        memory.length = ct.sizeof(memory)
        process = ProcessMemory()
        process.size = ct.sizeof(process)
        idle, kernel, user = (ct.c_uint64() for _ in range(3))
        if not (self.kernel.GlobalMemoryStatusEx(ct.byref(memory))
                and self.psapi.GetProcessMemoryInfo(self.process, ct.byref(process), process.size)
                and self.kernel.GetSystemTimes(ct.byref(idle), ct.byref(kernel), ct.byref(user))):
            raise ct.WinError(ct.get_last_error())
        return {
            "rss_bytes": process.rss, "process_peak_rss_bytes": process.peak_rss,
            "physical_available_bytes": memory.physical_available,
            "commit_available_bytes": memory.commit_available, "disk_free_bytes": shutil.disk_usage(drive).free,
            "host_cpu_idle_ticks": idle.value,
            "host_cpu_total_ticks": kernel.value + user.value,
        }


def resource_stop_reason(reading, low_ram_samples, min_ram_mib=MIN_RAM_MIB):
    if reading["disk_free_bytes"] < MIN_DISK_MIB * MIB:
        return "Workspace drive free space fell below 1 GiB."
    if reading["commit_available_bytes"] < MIN_COMMIT_MIB * MIB:
        return "Available Windows commit headroom fell below 512 MiB."
    if low_ram_samples >= LOW_RAM_SAMPLES:
        return f"Available physical memory stayed below {min_ram_mib} MiB for three samples."
    return None


class ResourceMonitor:
    def __init__(self, run_dir, *, min_ram_mib=MIN_RAM_MIB, reader=None):
        self.run_dir = run_dir
        self.reader = reader if reader is not None else WindowsResources()
        self.min_ram_mib = min_ram_mib
        self.done = Event()
        self.lock = Lock()
        self.phase = "setup"
        self.steps = 0
        self.reason = None
        self.elapsed_start = monotonic()
        self.low_ram_samples = 0
        self.rows = []

    def _sample(self):
        try:
            reading = self.reader.read(self.run_dir)
            with self.lock:
                self.low_ram_samples = (self.low_ram_samples + 1
                                        if reading["physical_available_bytes"] < self.min_ram_mib * MIB else 0)
                self.reason = self.reason or resource_stop_reason(reading, self.low_ram_samples, self.min_ram_mib)
                self.rows.append({
                    **reading, "phase": self.phase, "steps": self.steps,
                    "elapsed_seconds": monotonic() - self.elapsed_start,
                    "process_cpu_seconds": process_time(), "time_utc": _utc(),
                })
                self.output.write(json.dumps(self.rows[-1]) + "\n")
                self.output.flush()
        except Exception as error:
            with self.lock:
                self.reason = f"Resource monitor failed: {error}"

    def _poll(self):
        while not self.done.wait(SAMPLE_SECONDS):
            self._sample()

    def __enter__(self):
        self.output = (self.run_dir / "reports/resources.jsonl").open("x", encoding="utf-8")
        self._sample()
        self.thread = Thread(target=self._poll, daemon=True)
        self.thread.start()
        return self

    def __exit__(self, exc_type, exc, traceback):
        self.done.set()
        self.thread.join()
        self._sample()
        self.output.close()

    def guard(self):
        with self.lock:
            if self.reason:
                raise RuntimeError(self.reason)

    def summary(self):
        if not self.rows:
            return {"samples": 0}
        a, b = self.rows[0], self.rows[-1]
        seconds = b["elapsed_seconds"] - a["elapsed_seconds"]
        ticks = b["host_cpu_total_ticks"] - a["host_cpu_total_ticks"]
        idle = b["host_cpu_idle_ticks"] - a["host_cpu_idle_ticks"]
        return {
            "samples": len(self.rows), "sample_interval_seconds": SAMPLE_SECONDS,
            "peak_process_rss_bytes": max(row["process_peak_rss_bytes"] for row in self.rows),
            "minimum_physical_available_bytes": min(row["physical_available_bytes"] for row in self.rows),
            "minimum_commit_available_bytes": min(row["commit_available_bytes"] for row in self.rows),
            "mean_process_cpu_percent_of_host_capacity": (
                100 * (b["process_cpu_seconds"] - a["process_cpu_seconds"]) / (seconds * (os.cpu_count() or 1))
                if seconds else None
            ),
            "mean_host_cpu_percent": 100 * (ticks - idle) / ticks if ticks else None,
            "disk_free_start_bytes": a["disk_free_bytes"],
            "disk_free_end_bytes": b["disk_free_bytes"],
            "run_artifact_bytes_before_summary": sum(p.stat().st_size for p in self.run_dir.rglob("*") if p.is_file()),
            "safety_stop_reason": self.reason,
        }


class OneEpochProgress(tf.keras.callbacks.Callback):
    def __init__(self, monitor, expected_steps):
        super().__init__()
        self.monitor = monitor
        self.expected_steps = expected_steps
        self.epochs_started = 0

    def on_epoch_begin(self, epoch, logs=None):
        if epoch != 0 or self.epochs_started:
            raise RuntimeError("The benchmark may start only one epoch.")
        self.epochs_started += 1
        self.monitor.guard()

    def on_train_batch_end(self, batch, logs=None):
        with self.monitor.lock:
            self.monitor.steps = batch + 1
        self.monitor.guard()
        for name, value in (logs or {}).items():
            if not math.isfinite(float(value)):
                raise RuntimeError(f"Nonfinite training metric: {name}")
        if self.monitor.steps % 100 == 0 or self.monitor.steps == self.expected_steps:
            print(f"Frozen epoch {self.monitor.steps}/{self.expected_steps} steps, "
                  f"loss={logs['loss']:.5f}, accuracy={logs['accuracy']:.5f}", flush=True)


def run_frozen_benchmark(model, train, validation, run_dir, expected_steps):
    monitor = ResourceMonitor(run_dir)
    progress = OneEpochProgress(monitor, expected_steps)
    benchmark = {"status": "interrupted", "started_utc": _utc(), "expected_steps": expected_steps}
    training_started = None
    try:
        with monitor:
            if model.get_layer(BACKBONE_NAME).trainable:
                raise RuntimeError("Benchmark requires a frozen MobileNetV2 backbone.")
            monitor.guard()
            monitor.phase = "training"
            training_started = monotonic()
            cpu_started = process_time()
            history = model.fit(train, epochs=1, verbose=0, callbacks=[progress])
            training_seconds = monotonic() - training_started
            training_cpu_seconds = process_time() - cpu_started
            if progress.epochs_started != 1 or monitor.steps != expected_steps:
                raise RuntimeError("The benchmark did not consume exactly one full training epoch.")
            benchmark.update(training_seconds=training_seconds,
                             training_steps_per_second=monitor.steps / training_seconds,
                             training_process_cpu_seconds=training_cpu_seconds,
                             training_process_cpu_percent_of_host_capacity=
                             100 * training_cpu_seconds / (training_seconds * (os.cpu_count() or 1)),
                             training_metrics={name: float(values[-1]) for name, values in history.history.items()})
            monitor.phase = "validation"
            started = monotonic()
            monitor.guard()
            validation_report = stream_evaluation(model, validation, guard=monitor.guard).report()
            benchmark["validation_seconds"] = monotonic() - started
            benchmark["epoch_train_and_validation_seconds"] = training_seconds + benchmark["validation_seconds"]
            write_json(run_dir / "reports/validation.json", validation_report)
            monitor.phase = "checkpoint"
            monitor.guard()
            checkpoint = run_dir / "checkpoints/head-epoch-001.keras"
            if checkpoint.exists() or checkpoint.is_symlink():
                raise FileExistsError(checkpoint)
            model.save(checkpoint)
            restored = tf.keras.models.load_model(checkpoint, compile=False)
            if (restored.output_shape != (None, 38) or restored.input_shape != (None, 160, 160, 3)
                    or restored.get_layer(BACKBONE_NAME).trainable):
                raise RuntimeError("Reloaded benchmark checkpoint has an unexpected architecture.")
            result = restored(tf.zeros((1, 160, 160, 3), dtype=tf.float32), training=False)
            if not bool(tf.reduce_all(tf.math.is_finite(result)).numpy()):
                raise RuntimeError("Reloaded checkpoint returned a nonfinite prediction.")
            benchmark.update(checkpoint=str(checkpoint.relative_to(run_dir)),
                             checkpoint_sha256=file_sha256(checkpoint), checkpoint_reload_verified=True)
            monitor.guard()
            benchmark["status"] = "completed"
    except (Exception, KeyboardInterrupt) as error:
        benchmark["failure"] = str(error)
        raise
    finally:
        benchmark.update(ended_utc=_utc(), steps=monitor.steps, epochs_started=progress.epochs_started,
                         resources=monitor.summary())
        write_json(run_dir / "reports/benchmark.json", benchmark)
