# Deployment readiness

**Production decision: NO-GO.** The only combined entry point is an offline Python function. It takes explicit inputs and returns a status, semantic evidence and any disease ranking. It uses the existing raw disease forward and decision gate without invoking the prediction router, treatment service, detection persistence, Redis, outbreak workflows or notifications. Apple and Tomato are provisional evaluation hints. An accepted semantic result and a crop hint cannot verify species.

## Local CPU measurement

Command: `python -m agrisense.semantic_leaf.benchmark_staging`. On the development Windows i5-1135G7, a fresh process constructed a disposable semantic graph with a forced positive head, saved and loaded it, loaded the verified disease release, and processed seeded noise. There was no fitting. One first forward preceded ten timed calls per measured path.

| Local measurement | Result |
|---|---:|
| Detector bundle load | 881.49 ms |
| Verified disease release load | 1,339.52 ms |
| First combined request after loads | 381.31 ms |
| Fresh benchmark startup through first result, including imports and temporary fixture creation | 11,145.69 ms |
| Repeated detector including decoding, median / max | 139.06 / 193.37 ms |
| Repeated disease forward on preprocessed input, median / max | 168.84 / 221.08 ms |
| Repeated combined path including gates, median / max | 318.11 / 446.19 ms |
| End working set / peak process working set | 360.9 / 372.2 MiB |

These are in-process software timings. The extra fixture graph and its preparation affect memory and fresh-process timing. Target hardware, concurrent requests, HTTP upload time, a trained detector and a deployment SLA remain unmeasured. An initial benchmark invocation failed on an unavailable optional psutil dependency. The benchmark now uses the project's Windows resource monitor; both subsequent benchmark runs succeeded.

## Operator procedure after independent approval

1. Archive the approved source revision, environment lock, hardware profile, custodian-signed dataset hashes and validation policy. Stage a new versioned detector directory on read-only storage. Verify the independent manifest pin, weights pin, approved disease release and published protected inventory. Where model replacement is contemplated, rerun the external review for that version.
2. Start a separate staging process with egress and persistence disabled. Load the approved bundle explicitly with Detector.load. Run known software regressions and cold/warm/concurrent trials. Check response status, latency, memory and absence of downstream activity on all stopped requests. A failed load must keep the disease path closed.
3. For a future approved integration, require readiness on both release pins, record model version, gate status/reason and timing, and aggregate rates of rejection, unavailability and accepted disease results. Log a pseudonymous request ID and an error category. Keep image bytes, coordinates, rights documents and farmer identifiers out of operational logs. Review subgroup shifts only where collection permissions permit.
4. Roll back by disabling the integrated decision endpoint or restoring the last independently approved complete bundle. Confirm blocked inputs stay blocked, verify pins, and rerun smoke tests before reopening. No automatic bypass to an unguarded disease route or Demo result. An operator must own the stop decision and investigate divergence.

There is no approved semantic bundle, production feature flag or new network route. Deployment, real publication and farmer guidance require separate authorization.
