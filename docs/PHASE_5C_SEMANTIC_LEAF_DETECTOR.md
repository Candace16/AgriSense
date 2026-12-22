# Phase 5C semantic leaf detector

**EVALUATION_BLOCKED_PENDING_DATA.** The offline component and software verification are available. The field intake has zero captures. There are no trained semantic weights, validation-selected operating thresholds or independent estimates of non-leaf rejection. The production API has no semantic screen.

## Dataset readiness

All five files in `field_pilot/` are empty: captures, annotations, decisions, experts and disease terms. The intake therefore supplies zero permission records, adjudicated labels, identifiable plant/session groups, reviewed duplicate families or reserved evaluation examples. There is no defensible independent split. The disease release’s existing validation report concerns the 38-class task.

For collection, follow the [field collection protocol](PHASE_6_FIELD_COLLECTION_PROTOCOL.md). Record permission for the intended uses, original source and asset ID, capture session, site, device, capture conditions, and plant identity where applicable. Include close-ups of healthy and damaged leaves, supported and unsupported crops, and difficult negatives such as grass landscapes, buildings, people, animals, leaf prints and screens. Collect negatives with permission and avoid identifiable people when possible. Capture both classes across devices and sites so that background alone does not predict the label.

Two independent reviewers, blind to model output and each other, should label leaf presence and suitability separately. Define a usable leaf as a genuine, sufficiently visible leaf that can be inspected in the photograph. A distant canopy, a severely obscured leaf and an image with too little detail need an explicit suitability decision. Retain ambiguous and unusable references. Resolve disagreements through documented adjudication before freezing reference labels. Disease identity is unnecessary for the binary target. A genuine leaf may still belong to an unsupported crop.

## Offline implementation

`agrisense/semantic_leaf/detector.py` builds a separate 160 × 160 RGB MobileNetV2 with width multiplier 0.35, global average pooling and a one-unit sigmoid head. Its frozen encoder starts with random parameters. Construction never downloads weights. A future transfer-learning experiment would initialize this independent encoder from a separately licensed, pinned source. Fitting only a head on the current random encoder has no evidentiary basis. Compared with training an encoder from scratch, transfer learning offers a starting representation for a small pilot. An embedding-distance baseline would also need independently reviewed reference images and validation-selected distances. Neither method addresses unseen backgrounds by construction.

The graph has 411,489 parameters. A disposable weights file occupied 2,071,088 bytes. On the local i5-1135G7 CPU a synthetic tensor took a median 222 ms and maximum 316 ms over ten eager forwards after two warmups. These figures exclude decode, cold start and HTTP, and other tests shared the host. Measure end-to-end latency, memory and concurrency on the intended hardware before integration.

`Detector().assess(image_bytes)` works without a bundle. It checks the encoded size (up to 10 MiB), decoded format (JPEG, MPO, PNG or WebP), dimensions (both sides at least 8 pixels, at most 16 million pixels), successful RGB conversion and spatial variation after bilinear resizing. It converts the resulting RGB values to float32 in [−1, 1]. Decode uses the initially selected frame. The checks cannot establish focus, authenticity, sufficient leaf coverage or suitability for disease classification. Resizing can hide a small subject. Color statistics provide no semantic ground truth.

| Decision | Condition | Meaning for a future caller |
|---|---|---|
| `invalid_image` | Input fails a quality check | Return the reason and request recapture |
| `non_leaf` | Valid scalar score at or below the rejection threshold | End the request |
| `uncertain` | Score in the open interval, absent detector, execution failure or malformed output | End the request and distinguish recapture from service unavailability |
| `leaf` | Valid scalar score at or above the acceptance threshold | Eligible for existing disease checks only after separate activation approval |

The result carries `decision`, `reason`, `model_version`, `quality_checks_passed`, `leaf_score` and `confidence`. For a usable score p, confidence is max(p, 1−p), including in the abstention region. It is an uncalibrated binary model score. Missing scores are null. The model version is null for the default unloaded instance. Only a floating (1, 1) output in [0, 1] is accepted.

`Detector.load(directory, manifest_sha256)` checks the externally supplied pin for `detector.json`, the exact architecture/preprocessing identifiers, model version, calibration-manifest digest representation, threshold configuration and digest of `detector.weights.h5`. Missing or mismatched files and failed weight loading raise before returning a usable detector. Callers must keep the component unavailable on startup failure. A digest binds bytes to a manifest; review of provenance, calibration and permissions is a separate release step. Use protected read-only storage and an independently trusted pin since Keras reopens the weights path. Apply transport-size, resource and concurrency limits at any future service boundary.

## Independent evaluation protocol

1. Pre-register the target definition, acceptance criteria for non-leaf false acceptance and genuine-leaf non-admission, subgroup minimums, and confidence interval requirements. Choose sample sizes from required uncertainty and number of independent sites/sessions. Obtain adequate independent negative examples even for rare hard-negative categories.
2. Reserve whole external sites before development. Group transitively by plant, session, original source image, exact hash and reviewed near-duplicate family. Check overlap against prior development sources. Refuse ambiguous group identities and cross-site links. Freeze manifest digests, grouping rules and seeds. Apply augmentation only within training groups.
3. Fit a separate detector using permissioned training records. Compare a lightweight transfer-learning candidate with a simple baseline using development data. Freeze preprocessing. Use validation groups alone for calibration and choosing the two thresholds. The current loader requires the lower threshold below 0.5 and the upper above 0.5. If this constraint or any candidate fails the preregistered targets, withhold the bundle. Fixture thresholds 0.25 and 0.75 exercise the software only.
4. After freezing weights, thresholds and evaluation code, have an independent custodian evaluate once on reserved data. Tabulate a matrix with reference rows usable leaf, non-leaf, ambiguous and unusable, and all four output decisions as columns. Count unsafe admissions of ambiguous or unusable references separately.
5. For determinate references report precision (accepted genuine leaves / accepted images with determinate labels), recall (accepted genuine leaves / all genuine leaves), and their harmonic mean F1. Report non-leaf false acceptance (accepted non-leaves / all non-leaves), hard false rejection (genuine leaves called non-leaf / all genuine leaves), and all-cause genuine-leaf non-admission. Report uncertain, invalid and total non-admission rates separately over all submissions. Publish raw numerators and denominators, including abstentions. Mark undefined metrics explicitly.
6. Report each metric overall and by crop, background, lighting, image quality, session and external site. Show uncertainty intervals that account for clustered observations, for example by resampling sites and then independent capture groups when enough sites exist. Flag underrepresented groups. A release decision requires independent review of error examples, subgroup bounds, practical recapture burden and runtime reliability. Until then, field precision, recall, F1 and false acceptance/rejection are all unmeasured.

## Proposed API contract

After separate review and approval, existing upload and quality checks would run first. Only an accepted leaf would reach the disease classifier. Every other decision would terminate before diagnosis, treatment, detection persistence, outbreak processing, Redis publication and notifications. Preserve release availability, validation-support, confidence and crop-consistency gates on accepted leaves. An unavailable detector should yield a retryable service status. Never substitute a Demo prediction. Before activation, add endpoint-level integration tests with spies on the classifier and each downstream service. This phase exercises a standalone component with no API import or route, and provides image-level decisions only.

## Verification

| Suite | Result |
|---|---:|
| Offline detector | 35 passed |
| Backend API | 72 passed |
| Data pipeline | 56 passed, plus 5 subtests |
| Existing model infrastructure | 24 passed, plus 8 subtests |
| Frontend | 21 passed |

Python suites ran with the project training interpreter, `PYTHONPATH=.venv-api-deps`, and `-B -m pytest -p no:cacheprovider -q` against each suite directory. The frontend command was `node --test agrisense/web/tests/prediction.test.mjs`. Subtests are reported separately. Dependency warnings occurred in the Keras/API runs.

Drawings and injected scores tested all four decisions, both inclusive cutoffs, both sides of each cutoff, score endpoints, invalid threshold configurations, input conversion and structured failure reasons. Missing files, bad hashes, a malformed calibration digest, a load exception and invalid outputs failed closed. A disposable randomly initialized graph verified serialization and reload equivalence. Tests checked module dependencies and guarded database/network calls on rejection. There was no detector training or independent field evaluation. Existing model infrastructure tests decoded PlantVillage **training** examples to verify preprocessing. No held-out evaluation partition was opened. The frozen dataset manifest was read for integrity. No real notifications were sent.

The existing release verifier `agrisense.model.release.verify_release(DEFAULT_RELEASE)` passed. The HTTP release regression compared top-three scores from the real checkpoint against direct inference on a synthetic image. The approved model bytes, label order and serving code were preserved. These checks do not constitute a new validation of disease-classifier accuracy. No production code was edited or activation performed.

## Protected SHA-256 comparison

Each listed digest matched after the tests. The first fifteen baselines are independently recorded in the Phase 6 protocol. The final row compares the label-order source with the pre-change Phase 5C inventory.

| File | Matching baseline and final SHA-256 |
|---|---|
| `models/releases/agrisense-mobilenetv2-plantvillage-v2-frozen-e005/class_labels.json` | `55d5952bdf013a9a40a78f1467a5874e293dbfeddb437b4b8423a0ec3bab782d` |
| `models/releases/agrisense-mobilenetv2-plantvillage-v2-frozen-e005/model.keras` | `389baf16ac729c0e8f09129d14e2eafbb9601a56e1855790123b06847f1cd6b9` |
| `models/releases/agrisense-mobilenetv2-plantvillage-v2-frozen-e005/release.json` | `0247bcd08ea6a90504088b71c95a6cae6cc4226a28fff6574e96059457e5be50` |
| `models/releases/agrisense-mobilenetv2-plantvillage-v2-frozen-e005/validation.json` | `17aa0b0761b1ebd19c29ba65b2b785d5afcf48576c4aaa9cb2a382d7b5783a88` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-benchmark-r001/checkpoints/head-epoch-001.keras` | `bf65194ac9d72667a7a887ed0976b25cbb9f98c24a7ae147787afb348a68a9e9` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001/checkpoints/head-epoch-002.keras` | `3516aa157684fbbd8c425d738dc525292951850fd315c58a6814bb735693c38b` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001/checkpoints/head-epoch-003.keras` | `af496834c86c1714bfa1a386dd7858ac37fcc6b2a6111435c2cee44e9d19a589` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001/checkpoints/head-epoch-004.keras` | `4fd8a1b503406912986b0585c6058c65b1fc7b30c41f9111f262e19450e02158` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001/checkpoints/head-epoch-005.keras` | `389baf16ac729c0e8f09129d14e2eafbb9601a56e1855790123b06847f1cd6b9` |
| `artifacts/pretrained/mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_160_no_top.h5` | `1e9310d901d6e4346c8b4d89ad04267c3299ccf252dbe2641dd2b0eb048bf04e` |
| `agrisense/data/prepared/plantvillage/plantvillage-color-v2/manifest.jsonl` | `90efe911a31226a0e226f60a0b096c9367b984a088b31268f69ebc50df0aa634` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001/class_labels.json` | `55d5952bdf013a9a40a78f1467a5874e293dbfeddb437b4b8423a0ec3bab782d` |
| `agrisense/data/prepared/plantvillage/plantvillage-color-v2/class_labels.json` | `55d5952bdf013a9a40a78f1467a5874e293dbfeddb437b4b8423a0ec3bab782d` |
| `runs/plantvillage-color-v2/mobilenetv2-160-seed42-frozen-resume-r001/reports/validation-epoch-005.json` | `17aa0b0761b1ebd19c29ba65b2b785d5afcf48576c4aaa9cb2a382d7b5783a88` |
| `agrisense.db` | `2671eb15e28bd55ac8921cc8592a6c28b949e0966ae1575fc8051739c4683834` |
| `agrisense/model/labels.py` | `912050d988e491b89da61f7b44a992151f9d3ce09c1ffd2bda6512d14fdca873` |

## File scope and remaining decision

Inspection covered the Phase 4 OOD plan, Phase 5 dataset guide, Phase 6 field protocol, image-validity and production-readiness audits, `agrisense/docs/KERAS_RELEASE.md`, the field intake and its README, data grouping and split-checker code, `model/image_input.py`, `model/labels.py`, `model/release.py`, the API prediction router and inference service, and the API, data, model, detector and frontend test suites. The protected inventory above identifies the files verified by hash.

Phase 5C changes are confined to `agrisense/semantic_leaf/detector.py`, `agrisense/semantic_leaf/tests/test_detector.py` and this report. The resumed review tightened calibration-digest typing and added boundary and configuration regressions. The next milestone is a permissioned, independently reviewed collection with enough unrelated photographs and genuine leaves across independent sites. Production readiness depends on measured rejection performance on that collection.
