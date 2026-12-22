# Field pilot specification

**Proposed for approval before collection.** Initial disease scope is Apple and Tomato, chosen because both have registered healthy and disease labels. The pilot serves collectors, agricultural reviewers and evaluation engineers. Farmer-facing decisions require a later release decision. No sites or participants are enrolled. Recruit at least two development sites and two independent external sites, with both crops and both semantic classes represented at each where feasible. Reserve named external sites in a dated, access-controlled register before development.

A usable leaf has identifiable genuine leaf tissue in focus at a scale an independent reviewer can inspect. A real leaf of an unsupported crop is a semantic positive and outside disease scope. A road, printed leaf or distant landscape without inspectable tissue is a negative. An obscured or indistinguishable subject is ambiguous. A corrupt, featureless or illegible capture is unusable. Include naturally difficult photographs without forcing a disease label. Capture originals on at least two device families using close and wider views, different orientations, diffuse daylight and natural shade. Record distance/orientation and camera context in custody notes. Retain difficult conditions as separate strata. The four semantic decisions do not establish plant species.

**Proposed minimum acquisition targets.** Seek at least 100 independently grouped usable leaves and 100 negative groups per site, across at least ten sessions and two device families. Include at least 30 independent external groups per disease class proposed for release and 30 per difficult-condition stratum. These are recruitment floors. Correlated exposures and small strata can still leave uncertainty too wide for approval. Recruit additional independent sites if site-level uncertainty cannot be estimated. Review feasibility, rights and the precision required before signing.

| Proposed field criterion requiring approval | Operating target |
|---|---|
| Non-leaves called leaf or reaching the disease classifier | At most 2% for each rate |
| Genuine leaves called non-leaf / genuine leaves denied admission for any reason | At most 5% / 10% |
| Semantic precision / recall on determinate references | At least 95% / 90% |
| Semantic uncertain / end-to-end non-success on eligible known disease references | At most 10% / 20% |
| Disease-only top-1 / top-3 / macro F1 | At least 85% / 95% / 80% |
| Each claimed class | Recall at least 75% |
| Each claimed crop, external site and difficult condition | Top-1 at least 80%, unrelated forwarding at most 5% |

Use one-sided 95% upper bounds for harm rates and lower bounds for performance floors, with site/session or linked-group resampling. Report denominators, class coverage and effective independent group counts. With few sites report each site and qualify generalization. An inconclusive bound leaves that claim unapproved. Keep the same objectives for training selection and a separately sealed external evaluation. Clinical scope, quotas, safety operating policy and business acceptance all require owners’ signatures; none has been supplied.

The custodian verifies ownership, permitted uses, withdrawal and retention, issues pseudonymous identifiers and controls originals. Two blinded people independently assess presence and quality. A third reviewer resolves disagreements and a species-qualified agricultural expert verifies disease and healthy labels. Follow the collection checklist and independent evaluation protocol in the companion reports.
