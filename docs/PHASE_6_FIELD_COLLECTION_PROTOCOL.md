# Phase 6 — Field collection protocol and QA report

## Collection decision

**The metadata workflow is ready for a supervised first collection once a custodian completes the checklist below. Actual collection remains pending.** The shipped intake contains five empty tables. There is no evidence here of a granted license, appointed reviewer, reserved site, storage authorization, or enrolled plant. A passing software test does not supply any of these.

## Custodian checklist — complete before accepting the first real image

Keep the signed checklist and supporting records in the controlled project register. Leave a box open until the evidence exists.

- [ ] A named custodian in the private register owns intake, quarantine, withdrawals, backups and test-set access. The approved storage location, access controls, encryption, recovery test and retention period are recorded.
- [ ] The rights holder has authorized capture, retention and evaluation for this project. Record the grant, license, restrictions, dates and revocation contact privately. Confirm detector-training rights separately before any training assignment. Verify the permission is still effective.
- [ ] The collection and external sites have unique approved codes. An independent custodian has frozen and dated the external-site list and seed before labels or outcomes are inspected. A test-site custodian can keep test media and annotations out of development access.
- [ ] The collectors can assign stable plant, session, source and asset IDs. Check for collisions, case variants, aliases, mixed-site records and previously used development specimens. Agree how to quarantine an unidentified plant.
- [ ] Two distinct blind annotators and a separate adjudicator are available. Check person-to-ID uniqueness privately. For definitive health decisions, verify crop-specific qualifications, review authority and expiry. Record evidence references and renewal responsibilities.
- [ ] The guide, supported crop spellings, allowed field terms, blinded worklists, capture metadata form and duplicate-review procedure have been rehearsed with synthetic metadata.
- [ ] Camera/location settings, privacy review, transfer path, approved metadata extraction and removal of identifying metadata from reviewer copies are confirmed. Precise coordinates and personal identifiers stay out of these tables.
- [ ] The custodian can reproduce validation, split and verification in the pinned environment. Archive the tool version, intake version and independent policy; never populate the repository's empty templates with real records.

Any open item affecting permission, custody, independence or reviewer availability holds acceptance. If permission to retain an image is absent or withdrawn, follow the custodian's rights procedure before any further handling; metadata quarantine alone cannot enforce withdrawal.

## Field procedure

1. **Identify before photographing.** At the site, assign a pseudonymous plant tag or stable field-map reference. Reuse it for all leaves of that plant across sessions. Give each visit/burst a session ID and each original capture an asset and image ID. Record every identifiable plant in a mixed image. Keep derivatives linked to the original asset. Never use a filename, disease guess or GPS coordinate as the sole plant identity.
2. **Capture the intended subject.** Use an ordinary phone camera with a clean lens. Focus on visible leaf tissue, use sufficient natural or diffuse light, and retain a view with crop context plus a closer view if useful. Avoid beauty filters, screenshots, digital sharpening and color manipulation on original photos. Keep natural shadows, wet leaves, partial occlusion, varied cameras/backgrounds and real acquisition difficulties as tagged challenge examples. Capture related views in the same group. Record unusable examples explicitly where rights allow. Do not select photos using model predictions.
3. **Capture negatives deliberately.** Include representative soil, buildings, scenery, unrelated objects and non-leaf plant parts on the same devices and sites as positives. Record a plant identifier for known plants even when the primary subject is a stem or fruit. Leaves in the background of a landscape do not make it a target-leaf photo. Isolate computationally generated controls from the field split. Avoid identifiable people, addresses and documents unless the specific collection has separate authority.
4. **Register the original.** Enter collection date, source and asset codes, site, optional permissioned coarse region, device family, medium, condition tags, plant IDs, session, rights references and permitted uses. Retain originals under restricted custody. Calculate SHA-256 over original bytes and the specified 128-bit difference hash in authorized storage. Assign a reviewed duplicate-family code, including singletons. Document the prior-source independence check in the protected register. Do not mark identity review complete while unresolved.
5. **Triage quality.** Mark usable, limited or unusable based on whether the target supplies assessable visual evidence. Flag darkness, motion, glare, extreme crop, occlusion or multiple plants. An unusable image can remain a permissioned quality example; it cannot receive a definitive healthy or diseased label. A retake gets a new image ID with the same plant/session linkage.

## Annotation and independent review

Each annotator works without model output, the other's votes, adjudication or treatment suggestions. Record target leaf/non-leaf/uncertain, crop scope and species, quality, health, disease IDs, severity when supported, and human annotation confidence. Use the exact canonical prefix for supported crops. Use a custodian-standardized species name for an identified unsupported crop. An unknown species stays unknown. A real unsupported leaf can be a leaf-presence positive and a disease-scope negative.

Keep health uncertainty separate from an unidentified disease: use uncertain health with an empty disease list when disease itself cannot be established; use diseased with `["unknown"]` when disease is established but identity is unknown. Keep multiple supported disease IDs when evidence warrants each. Out-of-taxonomy names need a registered species-specific field term approved by a qualified expert. No nearest-class substitution. Mark unresolved when the evidence is insufficient to adjudicate.

Keep both original votes. `validate` reports disagreement and a digest of the capture and votes. A third reviewer documents the evidence/rationale for the final label and links that digest. Healthy and diseased decisions require a qualified expert for the exact species. Reviewer appointments now require `valid_until`; decisions require `reviewed_on` and `valid_until` (ISO dates). Derive these from actual review/appointment evidence. The review must occur on or after capture and by today, and its validity must include the current date. The last valid day is inclusive, using the workstation's local date. Revalidate on the intended freeze day. An expired review requires renewed examination and evidence, never just a changed date. Use current qualifications for field-term approval. Archive dated decisions and revocations externally.

## Validation and freeze procedure

Use a restricted, versioned copy of the intake layout. Run from the workspace root; substitute real authorized paths and independently recorded policy values.

```powershell
$env:PYTHONPATH = (Resolve-Path .venv-api-deps).Path
$pilotPython = '.\.venv-training\Scripts\python.exe'
& $pilotPython -B -m agrisense.data.field_pilot schema
& $pilotPython -B -m agrisense.data.field_pilot validate --directory INTAKE
& $pilotPython -B -m agrisense.data.field_pilot split --directory INTAKE --holdout-site RESERVED_SITE --seed 42
& $pilotPython -B -m agrisense.data.field_pilot verify --directory INTAKE --snapshot SNAPSHOT.json --holdout-site RESERVED_SITE --seed 42
```

Repeat the holdout argument for each reserved site. Save successful split output as a new UTF-8 snapshot. Stop on nonzero exit. Compare image counts, connected-group counts and per-stratum distributions against the sampling plan. Archive all five source tables, independent rights/identity evidence, review history, signed site policy, seed, rule and a custodian-controlled digest of the output. Reopen the saved snapshot with `verify` against those inputs. Verification re-runs current eligibility and compares the **entire** snapshot, including records, assignments, rule, counts, distribution and input/output digests. A successful historical snapshot may legitimately become ineligible after expiry or withdrawal. Unsigned hashes do not authenticate their issuer.

The splitter keeps transitive links by plant, session, original asset and duplicate family together. A common plant/session reported at different sites needs identity investigation even when both sites are development sites. A component connecting reserved and development sites blocks the freeze. Groups wholly at reserved sites go into test. Group-aware stratification of remaining sites is best effort. Report sparse classes, missing coverage and actual group counts; collect new independent material rather than separating related images to improve percentages.

## Audit findings and corrections

Reviewed the Phase 5 pipeline module, its tests, the five empty intake files, intake README, Phase 5 guide and the Phase 4 split checker it invokes. All production corrections are confined to the offline metadata tool. Rule identifier is now `field-pilot-v2`. Existing populated v1 metadata, if held elsewhere, needs evidence-backed date fields and a new independently archived freeze. No migration of the shipped empty intake was needed.

| Area | Finding, correction and evidence |
|---|---|
| Rights and structural validation | Existing code rejects absent grant/license references, missing retention/evaluation use, non-approved status, training without rights, missing required IDs, extra fields and duplicate JSON keys. Added regression cases for absent rights references, evaluation use and blank source asset. Opaque references still need private register checks. |
| Reviewer independence | Phase 5 compared literal IDs. Case variants could count as different people. The audit now reports conflicting spellings across votes, adjudicators and expert registrations. Existing unique-vote and independent final-review requirements remain. The custodian must detect distinct aliases for the same person. |
| Expert and adjudication validity | Previously a verified decision or qualification could remain effective indefinitely. Current review dates, expiry and species-specific qualification are checked before freeze. Missing experts, future or pre-capture reviews, expired decisions/appointments and unresolved disagreement are regression cases. Final uncertainty is permitted when explicitly adjudicated. |
| Plant/crop consistency | Phase 5 could accept a completed multiple-plant capture with fewer than two plant IDs, and a case variant of a canonical crop as unsupported. Schema now rejects those contradictions. The crop vocabulary still requires human synonym control, including local names. |
| Site, session and identity collisions | Case variants across site, plant, asset, family and session codes could split one identity. New checks flag rather than repair conflicting spellings; contradictory site assignments for one plant/session also block. Tests cover each cross-holdout link, invalid site selection, and a transitive multi-key group. Consistent reuse within a site joins records as intended. |
| Duplicate evidence | Exact image ID/file hash duplication blocks. Perceptual candidates at distance ≤4 require a shared reviewed conservative family before splitting. Pairwise hash review does not identify all crops, rotations, compression variants or common plants. Source lineage and human review remain necessary. |
| Manifest integrity | Phase 5 emitted digests but lacked a saved-artifact verification command. The new command regenerates from reviewed inputs and the supplied site policy/seed, checks all fields and rejects mismatches. Tests verify an exported snapshot and reject altered counts. Existing tests cover order invariance, group isolation and snapshot record digest. |
| Class coverage | A two-stratum fixture with sufficient independent groups preserves both strata in train and validation. Coverage is conditional on the data; a rare singleton or external-only class cannot be guaranteed in every split. There is no field distribution to measure yet. |
| Empty versus invalid intake | An orphan review with no captures previously had an empty state alongside reported errors. Errors now take precedence in the state. Clean empty intake still exits nonzero and cannot produce a split. |

## Residual limits

Custodians must establish actual plant identity, permissions, qualifications, source independence, date accuracy and site policy externally. A permission reference has no automated rights-register or expiry lookup. The tool does not detect intentional aliases or forged evidence, sign snapshots, control access to raw media, or judge image quality or disease accuracy. Workstation clock, secure storage, blind-review process, restricted test access and off-system immutable records remain operational dependencies.

## Final verification

The single-plant consistency check also rejects different adjudicated species assigned to the same sole target plant. Multi-plant photos require separate human attribution. No species is inferred by the software.

| Check | Observed result |
|---|---|
| Complete API and data pipeline suites | **128 passed** (72 API and 56 data cases, 18 more than Phase 5). Pytest also reported five passing subtests and one existing Starlette/httpx deprecation warning. An intermediate run exposed a date-serialization error in decision export; ISO JSON serialization corrected it before the final full rerun. |
| Complete frontend suite | **21 passed**, including Real/Demo separation. |
| Shipped intake | All five JSONL files were zero bytes. Validate reported zero captures, empty distribution and state empty, with exit 1. A split attempt exited 1 and emitted no snapshot. |
| Model and database integrity | Existing release verifier passed before and after. The complete inventory below compared equal, including the existing workspace SQLite file. |
| Operational boundary | Only synthetic test metadata and existing synthetic software test fixtures were exercised. No real image, held-out image or held-out partition was accessed. The protected manifest was hashed as opaque bytes. No model training, real expert annotation, deployment or external notification occurred. |

Verification commands were the existing training Python with `PYTHONPATH=.venv-api-deps` and `-B -m pytest -p no:cacheprovider -q agrisense/api/tests agrisense/data/tests`, and `node --test agrisense/web/tests/prediction.test.mjs`. The API suite isolates database and notification operations. The only release corruption exercises act on temporary copies.

| File | SHA-256 both before and after |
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
