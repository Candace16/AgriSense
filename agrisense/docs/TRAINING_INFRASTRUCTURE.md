# AgriSense training infrastructure

The Windows CPU runtime and preflight checks are ready. No model epoch, real validation, or real test evaluation has run.

## Frozen inputs and environment

- Dataset directory is `agrisense/data/prepared/plantvillage/plantvillage-color-v2`.
- Frozen manifest SHA-256 is `90efe911a31226a0e226f60a0b096c9367b984a088b31268f69ebc50df0aa634`.
- The dataset loader validates the manifest bytes and all 38 ordered class labels. It reads each selected file only beneath the audited RGB class directory, verifies the original byte hash, and applies the existing Pillow RGB/bilinear preprocessing at 160×160. The model rescales 0–255 inputs once.
- The workspace-only runtime uses CPython 3.11.9 x64 from the [CPython NuGet package](https://www.nuget.org/packages/python/3.11.9). The base package is in `artifacts/runtime/`. The isolated interpreter is `.venv-training/Scripts/python.exe` and system site packages are disabled.
- The [Windows dependency lock](../model/requirements-training-win-x64-py311.lock) records all 39 installed package versions, including pip and its bootstrap tools. The direct pins are TensorFlow 2.20.0, Keras 3.15.1, NumPy 2.2.6, Pillow 12.2.0, and h5py 3.15.1.
- The approved no-top ImageNet file and SHA-256 sidecar are in `artifacts/pretrained/`. The exact URL is recorded in the provenance file. The constructor requires both the local file and its explicit checksum, verifies the HDF5 signature, and accepts only the approved artifact. The existing Flower callers use `AGRISENSE_BACKBONE_WEIGHTS` and `AGRISENSE_BACKBONE_SHA256` to supply the same offline configuration.

## Safe checks

~~~powershell
$python = ".venv-training/Scripts/python.exe"
& $python -B -m pip check
& $python -B -m unittest discover -s agrisense/model/tests -v
& $python -B -m unittest discover -s agrisense/data/tests -v
~~~

These tests load only a few genuine training images and use synthetic fixtures for evaluation and checkpoint selection. The temporary model used to verify Keras serialization is discarded. Native Windows TensorFlow detected a CPU only. No GPU execution was verified.

## Training and evaluation contract

Training creates a new directory under `runs/`, streams only train and validation rows, and uses deterministic seeds and training-only augmentation. Stage one fits the classifier with the backbone frozen. Stage two enables the upper 30 backbone layers except BatchNorm, recompiles at a lower learning rate, and still calls the backbone in inference mode. Each stage uses validation macro F1 to rank checkpoints, lower validation loss to break ties, and early stopping. Each improving epoch writes a distinct checkpoint. The selected checkpoint may come from either stage.

Validation selects a confidence and top-two margin pair from a fixed grid. The default policy maximizes accepted accuracy with at least 70% validation coverage, breaking ties in favor of greater coverage and then lower thresholds. It records all grid results. The scores are model scores, and calibration was not assumed. Image and group support, 38-output confusion counts, image accuracy, precision, recall, macro F1, weighted F1, and top-3 accuracy come from the streamed predictions. Classes without true held-out support have `unvalidated` status and null metrics.

The final evaluation command requires the selected checkpoint and threshold policy to match the hashes in the completed validation selection record. It is the sole CLI path that opens the test partition. Validation and test support 31 classes. Predictions into training-only classes still count as errors when the true class differs.

## Future training command

Run only after explicit model-training approval. Use a fresh run identifier each time.

~~~powershell
$python = ".venv-training/Scripts/python.exe"
$dataset = "agrisense/data/prepared/plantvillage/plantvillage-color-v2"
$source = "agrisense/data/raw/plantvillage/color"
$sha = "90efe911a31226a0e226f60a0b096c9367b984a088b31268f69ebc50df0aa634"
$weights = "artifacts/pretrained/mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_160_no_top.h5"
$weightsSha = (Get-Content -Raw "${weights}.sha256").Trim()
$run = "runs/plantvillage-color-v2/mobilenetv2-160-seed42-r001"

& $python -B -m agrisense.model.train --dataset $dataset --dataset-sha256 $sha --image-root $source --weights $weights --weights-sha256 $weightsSha --run-dir $run --seed 42 --batch-size 16 --epochs-head 5 --epochs-finetune 10 --device cpu
~~~

The later final evaluation command is `python -B -m agrisense.model.evaluate --dataset $dataset --dataset-sha256 $sha --image-root $source --run-dir $run --partition test --batch-size 16 --device cpu`, using the same isolated interpreter. Run it only once the selected model and validation policy are complete and final evaluation is approved.

## Recorded preflight results

CPython 3.11.9 x64 imported all five pinned packages. `pip check` reported no broken requirements. All 9 CPU preflight tests and all 13 dataset-preparation regression tests passed. The Keras save/reload test emitted a NumPy array-conversion deprecation warning and completed successfully. All four frozen v2 file hashes matched the earlier verification. No training run directory or selected model was created.

Approved backbone SHA-256 `1e9310d901d6e4346c8b4d89ad04267c3299ccf252dbe2641dd2b0eb048bf04e`. Windows dependency lock SHA-256 `9635001dc6403ea242134caa921d84bb932b46ed923acbb18a1b34e4e9393175`.
