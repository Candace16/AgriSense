# CropDet Phase 3 image validity and OOD audit

## Audit and implementation proposal

The previous audit observed a 0.991005 Corn healthy score on a uniform gray PNG. The release support gate blocked that particular class. A supported winner on an equally uninformative image could still authorize advice. Maximum softmax confidence measures the classifier's preference among its 38 labels. None of those labels represents an invalid input.

At baseline, `api/routers/predict.py::predict_crop_disease` checks multipart presence, declared type and empty uploads, and reads at most 10 MiB + 1 from the selected file. Multipart spooling precedes this limit. In `api/services/inference.py::predict`, unavailable model and unknown explicit crop hint take precedence. Serving calls the shared `model/image_input.py::decode_rgb` to check Pillow's detected format (JPEG, MPO, PNG or WebP), convert RGB, resize bilinearly and produce float32 160×160 pixels. Training uses the same pixel conversion. MobileNetV2 scaling happens inside the verified model.

**Implement now.** Cap source dimensions by pixel count before full RGB conversion. Use a serving-only engineering budget of 16,000,000 source pixels (about 64 MB for one four-byte-per-pixel buffer; decoder and conversion buffers add overhead). Require at least eight samples on each axis to exclude extremely small inputs. Eight is a conservative product input floor; there is no measured clinical or agronomic boundary there. Check for exact spatial uniformity on the actual resized RGB tensor immediately before inference. This catches any constant color, including saturated colors with unequal RGB channels. Keep all checks independent of model weights. Give valid but unusable inputs a localized retake status and no candidates. Decoder failures retain invalid_image. Preserve existing status precedence and all gates for accepted inputs.

**Layer order.** Upload and decoder checks → native size and memory bounds → shared RGB resize → exact uniformity → reserved leaf-plausibility and OOD stages → verified classifier → probability contract → confidence/margin → validation support → optional crop consistency → response. The two reserved stages have no runtime implementation. Passing the implemented checks only permits inference. The router authorizes outbreak work solely on geotagged non-healthy success.

## Comparison of candidate methods

All options can leave the approved classifier intact. Learned alternatives would require separately versioned components, their own compatibility checks and independent acceptance criteria.

| Method | Detectable condition and blind spot | Runtime cost | Valid-input rejection risk | Data requirement and decision |
|---|---|---|---|---|
| Format and decoder integrity | Unrecognized type or undecodable pixels. A valid encoding can depict anything; decoder acceptance does not establish exhaustive container integrity. | Header parsing then full decode | Unusual but legitimate formats or damaged recoverable photos | No labels for software tests. Keep existing checks. |
| Exact RGB uniformity | Every resized pixel equals the first RGB triplet. One differing pixel can pass. | One bounded tensor comparison | Real detail can disappear in resize; classifier sees a constant tensor in that case | No labeled data needed for the invariant. Implement. |
| Native resolution and pixel budget | Rejects tiny short axes and inputs exceeding the memory budget. Upscaled thumbnails evade a native-size check. | Constant work after header parsing | Legitimate thumbnails, panoramas or high-resolution phone photos may require a retake or resize | No labels to enforce limits. Measure rejection on target devices before rollout. |
| Histograms, variance, entropy and color | Describe contrast, saturation and noise. Green objects and noise can pass, while senescent leaves may lack green. | Linear in analyzed pixels | Lighting, crop color, disease and backgrounds shift distributions | Calibration and annotated field examples required for semantic cutoffs. Defer. |
| Blur and focus | Gradient or Laplacian statistics measure local texture, also affected by noise and resize. A sharp background can hide a blurred leaf. | One or more bounded convolutions | Smooth healthy leaves and low-light scenes could be rejected | Need representative focus and usability labels. Defer. |
| Leaf shape, masks and content plausibility | Can locate leaf-like regions. Occlusion, framing, multiple leaves and look-alike objects complicate decisions. | Cheap shape rules to a segmentation forward pass | Partial leaves and severe disease are at risk | Leaf/non-leaf examples and, for segmentation, annotated regions. No validated component established here. |
| Frozen embedding nearest neighbors | Detects distance from reference embeddings. Novel scenes can have familiar features. | Feature extraction plus index storage/search | New cultivars, phones or locations can look distant | Representative independent reference bank and labeled evaluation negatives. Separate extractor/index, no edits to the serving graph. [Sun et al.](https://proceedings.mlr.press/v162/sun22d.html) |
| Class-conditional feature distances | Mahalanobis scores compare embeddings against class means and covariance. Multimodal classes and poorly estimated covariance weaken the score. | Feature pass plus distance calculations; offline fitting | Sparse classes or shifted lighting may be rejected | Labeled reference features per class, independent calibration and OOD evaluation. Separate fitted parameters. [Lee et al.](https://arxiv.org/abs/1807.03888) |
| Independent lightweight classifier | Could screen leaf/non-leaf or estimate acquisition suitability. Correctly recognizing a leaf still cannot establish a known disease. | Additional model load and forward pass before classification | Unseen crops, injury patterns or device settings can be missed | Independently labeled positives, hard negatives and outliers. A separate model using outlier exposure is a research option. [Hendrycks et al.](https://arxiv.org/abs/1812.04606) |

## Implementation and safety contract

Serving supplies the size bounds to `decode_rgb`; its training caller uses the previous defaults. Successful decode preserves the prior resized tensor. The inference engine compares each spatial RGB triplet with the first triplet. Exactly constant input or a dimension outside the serving limits yields `image_quality_retake` with bilingual guidance, null winner, empty top three, false confidence flag and null treatment. An unreadable stream remains `invalid_image`; missing or empty multipart files can still receive an HTTP input error. The frontend recognizes the new status, shows the server's guidance and renders neither candidates nor treatment. No classifier call, treatment lookup or downstream disease-success branch is needed. The 0.65 confidence threshold, 0.04 margin, score ordering and support checks remain in force for all inputs that reach inference.

## Experiments with the approved release

These are individual software probes on one local runtime. The engine was loaded from the verified release and called directly without coordinates, using an in-memory database configuration. The final column indicates whether the response contained a catalog entry. No advice was delivered to a farmer. Scores below are rounded only for this table.

| Input | Status | Top candidate and score | Catalog entry |
|---|---|---|---|
| Solid gray, black and white, each 64×64 PNG | image_quality_retake on all three | None | No |
| Nonuniform building drawing resized to 3×3 | image_quality_retake | None | No |
| Invalid bytes | invalid_image | None | No |
| Seeded 96×96 random RGB noise | success | Strawberry leaf scorch, 0.751598 | No |
| Synthetic building drawing | insufficient_validation_support | Corn healthy, 0.908938 | No |
| Synthetic leaf drawing, Gaussian blur radius 12 | uncertain_retake | Tomato early blight, 0.406551 | No |
| Synthetic plain leaf with vein | uncertain_retake | Cherry healthy, 0.331965 | No |
| Same type of drawing with brown spots | success | Apple scab, 0.658341 | Yes |
| Windows ThemeC landscape JPEG, img28.jpg | success | Tomato early blight, 0.815656 | Yes |
| Windows ThemeC landscape JPEG, img31.jpg | success | Tomato early blight, 0.982727 | Yes |

Scene generation is reproducible with `api/tests/test_model_release.py::synthetic_scene`: seed 11 for noise, an ellipse and vein for the plain leaf, added spots for the lesion-like illustration, and a building with windows for unrelated geometry. The two unrelated landscape images were inspected as thumbnails and read from the machine's stock Windows wallpaper directory. They are supplementary photographic-scene controls, separate from the synthetic drawings. None of the leaf-like drawings has a verified botanical or disease label. The blur example reached the classifier; its eventual uncertainty came from the existing score gate. No OOD sensitivity, specificity, accuracy or field rejection rate can be inferred from these cases.

**Release decision.** Keep farmer-facing diagnosis, advice and outbreak dispatch on hold. Both landscape scenes reached a supported class and received catalog guidance. Noise also obtained success despite having no meaningful plant content. Missing catalog guidance on the noise example would not by itself prevent a geotagged disease success from entering outbreak processing. The local probes supplied no coordinates.

## Performance, errors and research requirements

The header check precedes RGB allocation. A 160×160×3 float32 input occupies 307,200 bytes, excluding the batch view and runtime overhead. The equality comparison uses up to 76,800 boolean elements and a reduction per decoded upload. These figures are derived from array shapes; no production latency, concurrency or memory benchmark was performed. The 16 MP limit constrains decoded dimensions, while additional decoder buffers, multipart spooling, concurrent workers and total request-body size still need independent capacity controls. An earlier Pillow decoder error, including an extreme-size rejection, follows the invalid-image path.

Exact uniformity has intentionally narrow coverage. A noisy, nearly flat, transparent, blurred or unrelated scene may retain spatial variation. RGB conversion can discard alpha; the check sees the same RGB representation as the classifier. Conversely, valid photos exceeding 16 MP, thumbnail crops with a short axis below eight, or scenes whose details disappear at model resolution can request a retake. The 8-pixel and 16 MP limits are engineering choices without measured field acceptance rates. A supported disease on the correct crop can still be wrong.

For independent validation, assemble permissioned, expert-reviewed inputs from multiple sites, seasons and devices. Include true leaf/non-leaf labels, healthy and diseased leaves, non-leaf plant parts, mixed scenes, realistic blur, unrelated objects, unseen crops and diseases, and difficult positives such as discolored or occluded leaves. Split by plant and capture session with independent sites/devices where feasible. Reserve separate development, calibration and untouched external evaluation sets; keep the protected classifier test partition out of this work. Compare candidates at a prespecified acceptable valid-leaf rejection rate. Report non-leaf and unknown-disease false acceptance separately, subgroup rejection rates with uncertainty intervals, retained coverage, end-to-end incorrect actionable predictions and per-device resource cost. Any future detector needs its own version, artifact verification, calibration evidence, failure status and side-effect regression tests before activation.

## Test and artifact verification

| Check | Result |
|---|---|
| Full FastAPI suite | 72 passed, including the existing 60 and 12 added cases. One existing Starlette/httpx deprecation warning. |
| Full frontend suite | 21 passed, including the existing 19 and two added English/Hindi Real result cases. Existing Demo isolation, unavailable handling and transport-failure regressions passed. |
| Rejection boundary | Geotagged HTTP tests guard the model, treatment lookup, detection recording, database context, Redis and notification dispatcher. Solid gray/black/white/green, tiny nonuniform input and corrupt bytes reached none of them. |
| Admission boundary | Five nonuniform controls reached the existing gate with a known mocked distribution. A reduced test budget verified the exact inclusive pixel boundary and rejection before RGB conversion. |
| Release integrity | `verify_release(DEFAULT_RELEASE)` passed before and after. All digests below matched exactly. |

Commands used the existing training Python with `PYTHONPATH=.venv-api-deps` and `-B -m pytest -p no:cacheprovider -q agrisense/api/tests`, plus `node --test agrisense/web/tests/prediction.test.mjs`. HTTP tests used isolated storage and blocked notification delivery. Frontend tests exercised the request parser and rendered component; a live camera/browser was not exercised. No model training, fine-tuning, partition evaluation, dataset image access, deployment or external notification took place. Dataset manifest access was limited to metadata hashing and existing release-test verification.

| Workspace file | SHA-256 before and after |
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
