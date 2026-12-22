# Phase 6 final engineering report

**Overall status: PHASE_6_BLOCKED_PENDING_DATA**  
**Production deployment: NO-GO**

The software can collect and review metadata, prepare a whole-site split, consume a custodian-pinned development export and exercise the combined gate offline. The field pilot contains zero images. The first genuine collection, detector training, external field measurements and release decision based on field evidence remain pending.

| Workstream | Outcome |
|---|---|
| Pilot scope | Apple and Tomato, minimum group counts and numerical targets proposed. No site, expert, permission or numerical criterion has been approved. [Pilot specification](PHASE_6A_FIELD_PILOT_SPECIFICATION.md) |
| Intake | Five empty ledgers. Zero captures, votes, decisions, experts and disease terms. No ratios or field class/site distributions can be calculated. Custodian, access-controlled storage, signed permissions, logging and field collection remain operational prerequisites. [Readiness checklist](PHASE_6B_COLLECTION_READINESS_REPORT.md) |
| Dataset audit | Validator returned empty (expected exit 1). Zero recorded candidate duplicates or disagreements. No real dataset was frozen. Whole-site split, capture context, agreement counts, development-only export, hashes and re-verification are available to a custodian. [Dataset audit](PHASE_6D_DATASET_AUDIT_REPORT.md) |
| Detector | Reproducible candidate training entry point prepared; no model fitted. Validation-only threshold selection and bundle round-trip are implemented. No validation policy or trained weights approved. [Training report](PHASE_6E_LEAF_DETECTOR_TRAINING_REPORT.md) |
| Independent evaluation | No reserved field data was accessed. Semantic precision, rejection rates, disease accuracy and combined safety performance are unmeasured. Offline metric arithmetic uses synthetic tests. [Evaluation protocol](PHASE_6F_INDEPENDENT_EVALUATION_REPORT.md) |
| Staging and performance | Offline synthetic positive, negative, uncertain, invalid and failure paths exercised. On the local CPU the repeated combined path had median 318.11 ms; peak process working set was 372.2 MiB. A trained model, target hardware and production load still require measurements. [Readiness and rollback](PHASE_6I_DEPLOYMENT_READINESS.md) |

## Regression and integrity evidence

| Suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Backend API | 72 | 0 | 0 |
| Data pipeline | 59 plus 5 subtests | 0 | 0 |
| Model infrastructure | 24 plus 8 subtests | 0 | 0 |
| Offline semantic, training guards, scoring and staging | 53 | 0 | 0 |
| Frontend | 21 | 0 | 0 |

The project interpreter ran pytest separately under agrisense/api/tests, agrisense/data/tests, agrisense/model/tests and agrisense/semantic_leaf/tests with PYTHONPATH=.venv-api-deps. Node ran agrisense/web/tests/prediction.test.mjs. There were dependency warnings (API 1, model 268, semantic 262). No automated test failed during this phase. The initial optional benchmark dependency failure and correction are documented in the readiness report. The model preflight uses existing PlantVillage training examples for preprocessing checks. Its mocked training controls and the staging timing fixture do not fit a model.

Existing Real-mode error and Demo separation regressions passed. Staging calls the semantic screen before the disease forward; unavailable weights, rejected images and ambiguous scores stop there. Crop restrictions and existing disease confidence, validation-support and mismatch decisions apply on the accepted path. Tests include blocked database/network and alert-recording calls, absence of disease calls on rejected paths, and the production API's existing downstream safety regressions. No real notifications, API activation or deployment occurred.

The existing read-only release verifier passed before and after work. All 16 SHA-256 entries matched the [Phase 5C baseline inventory](PHASE_5C_SEMANTIC_LEAF_DETECTOR.md), including model.keras, all five checkpoints, pretrained backbone, release and validation metadata, dataset manifest, label files/order and the workspace database. No protected artifact was edited.

## File handover

| Change | Files |
|---|---|
| Modified | agrisense/data/field_pilot.py (optional whole-site grouping); agrisense/semantic_leaf/detector.py (shared preprocessing and local encoder initialization) |
| Added data tooling | agrisense/data/field_freeze.py and agrisense/data/tests/test_field_freeze.py |
| Added detector tooling | agrisense/semantic_leaf/train.py, staging.py, evaluation.py and benchmark_staging.py |
| Added semantic tests | agrisense/semantic_leaf/tests/test_train.py, test_staging.py and test_evaluation.py |
| Added reports | The six workstream reports linked above and this final report |

## Remaining work in dependency order

1. The project owner and agricultural lead approve or revise the pilot scope, acquisition quotas, field criteria and operating policy. The custodian reserves actual sites, documents rights, provisions secure storage and appoints independent reviewers.
2. Collect permissioned originals, review leaf presence and suitability twice, independently adjudicate disease references and resolve identity/duplicate issues. Re-evaluate coverage and withdrawals before signing a freeze.
3. Release only the development export. Supply a licensed independent encoder, train under the recorded environment, and check reproducibility and validation coverage. Keep ambiguous and unsupported submissions in the evaluation plan.
4. The independent custodian evaluates frozen candidates at reserved sites. Check clustered confidence intervals, subgroup failures, disease-only accuracy and combined error. Field data, signed scope, verified custody and subgroup evidence are prerequisites to reconsidering NO-GO.
5. Only after evidence review, exercise target-hardware integration, monitoring and rollback under a separately authorized staging plan. The production API currently has the original disease gates and lacks an independently validated semantic barrier.
