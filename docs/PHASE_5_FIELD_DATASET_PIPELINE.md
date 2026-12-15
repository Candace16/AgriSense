# Phase 5 — Independent field pilot intake, annotation and split preparation

## Current state

The workspace now has an offline metadata pipeline and an empty intake in `field_pilot/`. There are zero enrolled images, permissions, independent reviewers, expert appointments or field annotations in the delivered intake. Synthetic metadata lives only in software tests. The pipeline has no inference, camera, network, database or notification dependency. No uploads, raw PlantVillage images or held-out partitions are required.

The Phase 4 plan calls for independent plants, sessions, sources and an external cohort. The earlier production and OOD audits showed that image quality checks and 38-class confidence cannot establish leaf presence. The pilot therefore labels leaf content separately from health and disease. The existing v2 aggregate audit and release label map were inspected; the protected dataset manifest was hashed without reading sample records for development. Existing preparation uses perceptual grouping, and the new code reuses its disjoint-set implementation and the Phase 4 metadata-only split validator. No legacy partition is a source for this pilot.

## Operator workflow

Use the workspace root in PowerShell. Pydantic v2 from the existing API dependency target supplies the executable schema. Each JSONL line holds one UTF-8 JSON object. The CLI reads only the five named tables in the supplied directory. It does not open image references. Use a new permission-controlled intake version for real work; keep the empty templates in source control.

```powershell
$env:PYTHONPATH = (Resolve-Path .venv-api-deps).Path
$pilotPython = '.\.venv-training\Scripts\python.exe'
& $pilotPython -B -m agrisense.data.field_pilot schema
& $pilotPython -B -m agrisense.data.field_pilot validate --directory field_pilot
```

1. **Register sources.** Obtain written permission covering retention, evaluation, and training where applicable. Record withdrawal handling, attribution, allowed recipients and redistribution restrictions in a controlled rights register. Register authorized experts against species and qualifications. Use opaque references in the intake. A reference string is an attestation to be checked by a custodian, not independent evidence of legal rights or professional qualifications.
2. **Register captures.** A custodian retains originals outside the project and assigns stable pseudonymous IDs. Record every identifiable plant in a multi-plant capture. Share session IDs across bursts and source asset IDs across edits. Record the collection date and site code. Region is optional, coarse and permission-gated. Omit precise GPS, names, contact details, access tokens and EXIF from manifests. Obtain consent or exclude identifiable human subjects. Use device family rather than serial number.
3. **Prepare fingerprints and identity evidence.** Compute SHA-256 over original file bytes in authorized storage. Provide a 32-hex-character, 128-bit difference hash using the existing `agrisense/data/prepare.py::_fingerprint` intensity algorithm: grayscale, Pillow bilinear 9×8 horizontal and 8×9 vertical adjacent comparisons, horizontal then vertical bits. Assign reviewed duplicate/split-family IDs including singletons. Preserve IDs across recaptures and derivatives. Complete the custodian provenance/legacy-overlap review using authorized metadata and link its evidence. Quarantine missing, ambiguous or withdrawn records.
4. **Collect blind annotations.** Give at least two annotators separate worklists with pixels and the annotation guide. Withhold predictions, treatment output and each other's votes. The custodian merges the submissions by image ID into the current annotations table. Keep signed originals or versioned exports in restricted storage. The tool can detect a repeated reviewer ID, but cannot establish that reviewers actually worked blind.
5. **Adjudicate.** Run `validate` on intake in progress. Its JSON includes distinct-review disagreements, issues and a per-image review digest. A separate reviewer examines the votes, source and evidence, chooses final labels, records a rationale/evidence reference and copies that digest into the decision. Unknown or uncertain is an acceptable final finding. Mark unresolved cases explicitly. Healthy or diseased decisions require an expert registered for the exact species. Identified diseases outside the approved map require reviewed field terms. A change to a capture or vote invalidates the old decision digest. Archive prior versions rather than replacing original evidence.
6. **Validate and freeze.** Resolve blockers through documented review, or version a clean cohort with a separate exclusion ledger. Never silently fix a conflict, infer missing rights or assign labels from model outputs. Duplicate candidates, annotation disagreement and final distribution are returned even when review issues block splitting. Structural parsing stops at the first invalid file/line. A nonzero exit means no ready intake. Empty intake is explicitly reported as empty.
7. **Prepare a split.** Predeclare external site IDs before viewing results, freeze the input tables and run the command below with those actual IDs. The CLI prints one JSON snapshot to stdout only after validation and leakage checks. Save successful output to a **new** UTF-8 file in restricted storage; verify exit code before accepting it. Preserve the five inputs, the tool version and snapshot together. Never reuse a released test set for development.

```powershell
& $pilotPython -B -m agrisense.data.field_pilot split --directory PATH_TO_REVIEWED_INTAKE --holdout-site RESERVED_SITE_ID --seed 42
```

## Executable annotation schema

The `schema` command emits JSON Schemas for all five tables; the validator also enforces cross-field and cross-table rules. Unknown fields, duplicate JSON keys, absent required fields, malformed digests and invalid enum values are errors. Use one current record per image/reviewer and one current adjudication per image in a freeze.

| Table | Required record content and rules |
|---|---|
| `captures.jsonl` | Image ID; original source and asset references; ISO date; opaque site, permitted coarse region or null, region permission flag and device family; photograph/illustration/screenshot/synthetic medium; permission state, license and permission evidence references or null and permitted uses; plant IDs, session and duplicate-family IDs; identity review status, independence evidence reference or null; SHA-256 and perceptual hash. Optional condition tags include shadows, blur, wet/occluded leaves, multiple plants and complex background. |
| `annotations.jsonl` | Image ID, pseudonymous annotator ID, low/medium/high annotation confidence and a structured label object. Confidence describes the human judgment. |
| `decisions.jsonl` | Image ID, independent final reviewer ID, pending/verified/unresolved status, evidence reference, digest of capture plus all votes, final structured labels. Verification can establish that the evidence supports only an uncertain outcome. |
| `experts.jsonl` | Expert ID, qualification evidence reference and exact species in scope. Custodian approves access and credentials. Distinct IDs alone do not prove expertise. |
| `disease_terms.jsonl` | Additional `field:` term ID, species, controlled vocabulary reference and qualified expert owner. Field vocabulary never expands the deployed classifier output order. |

**Label guide.** Specify supported/unsupported/unknown/not-applicable crop scope; record exact canonical crop prefix for supported species and a standardized species name for other identified crops. A photographed target leaf, non-leaf and uncertain target are distinct. Annotate incidental foliage separately from the primary subject via the target judgment; use medium to distinguish a photograph from a depiction. Choose usable, limited or unusable quality. Health is healthy, diseased, uncertain or not applicable. An unusable image or absent target cannot receive a definitive health assessment. Record disease IDs as a list: empty for healthy/uncertain/not applicable, one or more for diseased. Use `unknown` for an unidentified disease; additional independently verified conditions may coexist. Never substitute the classifier's nearest known class. Optional severity is early/moderate/severe/unknown. Use unresolved when reviewers cannot justify a final decision. Retain both original votes and the adjudicated result.

## Quality controls and split methodology

Exact duplicate SHA-256 values or image IDs block release. At pilot scale the validator compares supplied perceptual hashes pairwise and reports every pair within Hamming distance four. Matches are review candidates; the code never merges records or determines that two plants are identical. To include such a pair in a freeze, assign a common conservative split family under review or explicitly exclude the records from a new version. A family means “keep together,” even if visual identity remains unproven. Crops, rotations, illumination and recompression can evade the fingerprint, and uniform images can collide. Manual provenance review and derivative lineage remain essential.

The splitter computes connected components across all plant IDs, capture sessions, source asset IDs and reviewed duplicate families. A chain through different keys stays together. Any component crossing the reserved-site boundary blocks the freeze. All reserved-site components go into test. At least two development components must remain. Within development the target is 75% training and 25% validation by group, approximating Phase 4's overall 60/20/20 when about one fifth of groups are independently reserved. The site selection determines actual test size.

Components are sorted by decreasing record count, with a seeded SHA-256 tie-break on stable image IDs. Each component contributes one unit divided among its label strata (crop scope, species, target leaf status, health and sorted disease list). A deterministic greedy assignment minimizes the change in weighted squared validation-target error, preserves nonempty development splits, and keeps every group intact. Tiny strata cannot be guaranteed representation. Inspect image counts, group counts and per-split class distributions. Report absent classes and collect additional independent groups instead of moving linked images across a boundary. Training assignments without explicit training permission fail. Synthetic challenge records belong in separate intake and cannot be exported as field splits.

The output includes rule version, seed, reserved sites, counts, class distribution, complete capture/decision records with split, a digest of canonical output records, and a digest of all five canonical input tables. Hashes use compact sorted-key UTF-8 JSON. Row order in input files does not affect the generated split. The final rows are checked by Phase 4's `check_split` for nonempty partitions, duplicate hashes and cross-partition identifiers. Preserve the custodian's original file hashes separately for byte-level evidence. The splitter checks declared identities; no software here can certify an undetected shared source or a mislabeled plant.

## Limits and next phase

This is an offline pilot workflow with metadata validation, not an image repository, multiuser access-control service, rights authority or forensic provenance system. Permissions and credentials must be authenticated externally. Access control, secure retention, withdrawal propagation to previous exports, audit history and test-set custody are operator responsibilities. Near-duplicate search is quadratic and intended for a pilot. Larger collections need indexed retrieval with measured recall and continued manual review.

Recruit independent farms, devices and conditions; include unrelated scenes and genuine agricultural near-misses such as fruit, stems, flowers and unsupported crops. Register external sites and risk targets before collection. Measure reviewer agreement, adjudication and missing expertise by stratum. Only after a rights-cleared, reviewed and adequately powered cohort exists should a separate detector be fit on the training split, calibrated on validation and evaluated once on locked external groups. No accuracy, OOD capability or farmer-facing suitability follows from these software checks.

## Verification results

| Scope | Result |
|---|---|
| Shipped intake | Validation reported `state=empty`, 0 captures, empty distribution and no review digests. Exit 1 as designed. An attempted split with an unobserved site also exited 1 without emitting a manifest. |
| API and data suites | 110 pytest cases passed: 72 API, 9 Phase 4 metadata, 13 pre-existing preparation/grouping/review and 16 new Phase 5 cases. Pytest separately reported five passing subtests and one existing Starlette/httpx deprecation warning. |
| Frontend | All 21 existing prediction tests passed. The earlier 102 figure combined 72 API + 9 Phase 4 + 21 frontend. |
| Synthetic metadata checks | Covered transitive leakage, external-site conflicts, identical bytes and perceptual candidates, deterministic output under reordered inputs, stale votes, adjudication and uncertain outcomes, qualified expert and local disease vocabulary checks, revoked or insufficient rights, forbidden precise-location fields, empty or malformed input, synthetic-control exclusion and full CLI snapshot generation. |
| Integrity | Release verifier passed before and after. All protected digests and the existing SQLite digest matched. No original images or held-out partitions were opened. No training, model activation, deployment or external notifications occurred. |

Backend command used the existing API dependency target and training Python with `-B -m pytest -p no:cacheprovider -q agrisense/api/tests agrisense/data/tests`. Frontend used `node --test agrisense/web/tests/prediction.test.mjs`. Phase 5 tests used invented metadata in memory or temporary directories; pre-existing API/preparation suites use isolated synthetic controls. Five empty intake tables are the only delivered pilot records files.

| Artifact | SHA-256 before and after |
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
