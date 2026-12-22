# Collection readiness and field workflow

**Human collection pending.** The five intake ledgers are empty. The software provides schema and consistency checks. Site authorization, rights documents, reviewer appointments, access controls and physical custody require real evidence.

Before the first original is retained, the custodian must complete these items:

- [ ] Approve the pilot scope and operating objectives. Reserve sites and appoint named, independent site custodians in the private register.
- [ ] Verify owner, license, consent, retention and evaluation rights, separate training rights and withdrawal procedure. Store evidence under the referenced codes. Avoid identifiable people, addresses and GPS; human subjects require appropriate explicit permission.
- [ ] Provision encrypted restricted storage for originals, separated external-site storage, backups, restore tests and access logs. Keep identity keys outside the repo. Verify least-privilege roles and time-bound access with the storage administrator.
- [ ] Appoint two independent annotators and a third adjudicator. Verify crop-specific expert qualifications and expiry. Keep annotators blind to each other and to model predictions.
- [ ] Start an append-only custody log of actor, timestamp, capture ID, action, prior/new digest, reason and permission changes. Archive signed freeze digests independently. Software hashes alone cannot authenticate a signer or enforce storage ACLs.
- [ ] Assign image, original asset, site, plant, duplicate-family and session IDs. Record original-byte SHA-256 and 128-bit perceptual hash using the existing field protocol. Keep views of the same plant linked. Record capture date plus local timestamp with UTC offset, device, source and permission references.
- [ ] Run the metadata validator, resolve disagreements explicitly and run the whole-site freeze only after independent review. Recheck withdrawals, expiry and original-byte hashes before releasing a development export.

**Collector coverage.** Capture healthy and symptomatic plants at differing angles, distances, backgrounds and devices. Sample roads, buildings, soil, landscapes, consenting subjects when authorized, animals, print, screens, artificial leaves, lookalikes, distant vegetation and other non-leaf objects at the same sites. Tag motion blur, poor light, over/underexposure, occlusion, low resolution and uncertain visibility. Register unsupported crops, unknown disease, mixed plants, multiple diseases and uncertain identity without coercing labels. Keep drawings and automated fixtures outside intake.

**Data entry.** Use the existing five JSONL schemas via `python -m agrisense.data.field_pilot schema`. The freeze command also accepts a private JSON object keyed by image ID. Each value has exactly `captured_at` (offset-aware ISO 8601, same local date as the capture), `category` (one dominant challenge category) and `conditions` (one or more registered tags). The accepted vocabulary is in `agrisense/data/field_freeze.py`. Use the original annotation schema for species, quality, leaf, health and multiple disease labels. Preserve acquisition notes for secondary challenges. Original permissions, identity resolution, authentic timestamps, storage controls and independence of actual people cannot be proven from populated metadata alone.

Run `python -m agrisense.data.field_pilot validate --directory field_pilot`. The current expected exit is 1 with state `empty`; this prevents mistaking an empty intake for collection readiness. The [field collection protocol](PHASE_6_FIELD_COLLECTION_PROTOCOL.md) contains capture, adjudication and withdrawal procedures.
