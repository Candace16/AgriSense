# Phase 1 implementation checklist

Phase 1 stabilizes the current React/FastAPI scan flow. The project retains its existing server inference path. Phase 2 is pending approval.

## Completed

- [x] Preserve the FastAPI prediction ID, status, class, crop, disease, confidence, ranked results, guidance, treatment fields, and latency in the web client.
- [x] Validate response payloads and report timeout, network, HTTP, and malformed-response failures without substituting example results.
- [x] Separate the result and treatment rules. Invalid, unsupported, and unavailable responses display their own messages. Uncertain responses identify the model scores as candidates. Only a confident disease result with server-provided treatment exposes treatment.
- [x] Keep Demo independent and local, with a visible mode selector. Make fixture-backed dashboard, heatmap, FL console, and field history views Demo-only while their live data paths are pending. The model-health fixture remains Demo-only.
- [x] Describe server upload on Real scans and keep time displayed in scans tied to the response. Remove fabricated timings and unverified sample metrics from the live scan experience.
- [x] Preserve existing photo capture, browse, sample, speech, reset, and local correction affordances. The correction form retains existing notes and makes clear that new notes are saved on the device.
- [x] Keep the existing offline scan storage intact. Stop adding fabricated diagnoses to it and show that Real prediction needs connectivity.
- [x] Add regression coverage and verify TypeScript, lint, and in-memory bundles.

## Verification

| Check | Result |
|---|---|
| `npm test` (Node test suite run directly on Node 24) | 15 passed. Covers multipart capture, exact payload preservation, errors and timeout, healthy/uncertain treatment suppression, independent Demo, and English/Hindi result rendering. |
| TypeScript app and Vite config | Both passed with emit and incremental caches disabled. |
| Oxlint | 0 errors and 2 existing effect warnings in Navbar and VoiceAlertModal. |
| Vite production and mobile profiles | Both generated an HTML entry and assets in memory, without replacing `dist/`. |
| FastAPI integration, trained-model inference, physical Android verification | Pending. Frontend tests use controlled HTTP responses. |

## Pending approval and dependencies

- [ ] Phase 2 approval. Prepare dataset splits, supply or train a compatible model, validate the global label map, produce TFLite artifacts, and measure model quality and latency.
- [ ] Install backend test dependencies in an isolated environment. Run FastAPI integration with a disposable database and an approved model artifact.
- [ ] Review where production inference runs, whether images may leave the device, and retention before implementing offline storage or synchronization.
- [ ] Implement authenticated feedback/history persistence, live dashboards, verified model health, outbreak delivery, and FL telemetry in their approved phases.
- [ ] Verify browser camera and upload, slow connectivity, and physical Android behavior before release.
