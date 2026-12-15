# AgriSense frozen Keras release

The API loads the directory named by AGRISENSE_MODEL_RELEASE during FastAPI
startup. It serves one versioned Keras model. The model loader verifies the
manifest and the hashes of the model, label map, and saved validation report
against the approved release contract before invoking Keras in safe mode.
Point the API at a release directory that is read-only to the serving process.

## Bundle

- release.json declares the version, architecture, training stage, source and
  dataset hashes, artifact hashes, input and output contracts, and policy.
- model.keras is a byte-for-byte copy of the approved epoch-five checkpoint.
- class_labels.json preserves the canonical 38 model indices.
- validation.json contains the existing epoch-five PlantVillage v2 validation
  results, including support, per-class metrics, and the confusion matrix.

To build the bundle once from the workspace root:

    .\.venv-training\Scripts\python.exe -B -m agrisense.model.release

The builder hashes the frozen manifest and approved checkpoint and confirms the
label order before writing. It refuses an existing output directory and
publishes the manifest only after the copied artifacts pass verification. A
partial build without a valid manifest is unservable. A new path can be set
with --output.

## Local Windows API

Use the existing pinned TensorFlow environment and install the API packages in
a workspace-only target if they are absent:

    .\.venv-training\Scripts\python.exe -B -m pip install --target .venv-api-deps -r agrisense/api/requirements-release.txt

Then run from the workspace root:

    $env:PYTHONPATH = (Resolve-Path .venv-api-deps).Path
    $env:AGRISENSE_MODEL_RELEASE = (Resolve-Path 'models/releases/agrisense-mobilenetv2-plantvillage-v2-frozen-e005').Path
    .\.venv-training\Scripts\python.exe -B -m uvicorn agrisense.api.main:app --host 127.0.0.1 --port 8000

GET /ready returns 200 once the model has loaded and passed contract checks, or
503 otherwise. Inspect model_status, active_runtime, model_loaded, and
release_id. GET /health also exposes model state and separate dependency health.
A missing or rejected release produces model_unavailable on POST
/api/v1/predict.

## Synthetic verification

With the same PYTHONPATH, run:

    .\.venv-training\Scripts\python.exe -B -m pytest -p no:cacheprovider -q agrisense/api/tests

The tests use temporary SQLite storage and disable notification dispatch.
The release smoke test packages the approved artifact into a temporary
directory and sends a synthetic upload through FastAPI. The test never opens
PlantVillage images. It verifies that the API returns scores from the
checkpoint and does not establish accuracy, calibration, or field latency.

## Limitations

The confidence cutoff of 0.65 and top-two margin of 0.04 are the existing
provisional server values. Clients cannot change them. Healthy predictions keep
the existing success response with a canonical healthy class and no treatment.
The model always has 38 outputs. The four Corn classes, Grape healthy, Squash
powdery mildew, and Tomato mosaic virus lack verified held-out groups. Saved
metrics are validation-only for the 31 supported classes. The release has no
held-out test or field evaluation and makes no on-device or TFLite claims.

### Prediction safety gate

At startup the API binds each canonical label to the active release's hashed
validation report. It checks label order and indices. A verified class has
positive image support, positive verified-group support, and validated status.
Validation support measures coverage. Even a supported class can be wrong in
field conditions. A model prediction does not confirm a disease case.

Crop hints are optional consistency checks. Blank means unspecified. The API
trims and case-folds hints, then matches complete canonical crop prefixes or
explicit aliases. Cherry also accepts “cherry” and “cherry (including sour)”,
corn accepts “corn”, “maize”, and “corn (maize)”, and bell pepper accepts
“pepper”, “bell pepper”, and “pepper, bell”. Unknown or combined hints return
unsupported_crop before inference. A matching hint does not prove a diagnosis.

After output validation and stable ranking, the provisional 0.65 confidence
and 0.04 margin checks take precedence. An uncertain result stays uncertain.
A confident winner without verified support returns insufficient_validation_support.
A supported winner inconsistent with a supplied crop returns crop_mismatch.
Both statuses retain the original top three and omit treatment. Neither enters
detection storage, outbreak processing, or notification dispatch. Supported
healthy winners retain the healthy success response without these actions.
