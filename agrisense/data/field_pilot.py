"""Offline metadata validation and grouped manifest preparation for the field pilot."""
import argparse
from collections import Counter, defaultdict
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import sys
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from agrisense.data.check_independent_split import check_split
from agrisense.data.grouping import Components
from agrisense.model.labels import PLANT_VILLAGE_CLASSES

Code = Annotated[str, Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$")]
Digest = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
CROPS = {name.split("___")[0] for name in PLANT_VILLAGE_CLASSES}
RULE = "field-pilot-v2"


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Capture(Record):
    image_id: Code
    source_id: Code
    source_asset_id: Code
    collection_date: date
    site_id: Code
    region_code: Code | None
    region_permitted: bool
    device_family: Code
    medium: Literal["photograph", "illustration", "screenshot", "synthetic"]
    conditions: list[Literal["multiple_leaves", "multiple_plants", "occlusion", "shadow", "low_light",
                             "wet", "complex_background", "blur"]] = Field(default_factory=list)
    permission: Literal["approved", "pending", "denied", "withdrawn"]
    license_ref: Code | None
    permission_ref: Code | None
    permitted_uses: list[Literal["retention", "evaluation", "detector_training"]]
    identity_review: Literal["complete", "unresolved"]
    independence_ref: Code | None
    plant_ids: list[Code]
    capture_session_id: Code
    duplicate_family_id: Code
    sha256: Digest
    dhash128: Annotated[str, Field(pattern=r"^[0-9a-f]{32}$")]

    @model_validator(mode="after")
    def privacy(self):
        if self.region_code and not self.region_permitted:
            raise ValueError("region_code requires region permission")
        if len(set(self.plant_ids)) != len(self.plant_ids):
            raise ValueError("repeated plant ID")
        if "multiple_plants" in self.conditions and len(self.plant_ids) < 2 and self.identity_review == "complete":
            raise ValueError("complete multiple-plant capture requires all plant IDs")
        return self


class Labels(Record):
    crop_scope: Literal["supported", "unsupported", "unknown", "not_applicable"]
    species: Annotated[str, Field(min_length=1, max_length=96)] | None
    quality: Literal["usable", "limited", "unusable"]
    leaf: Literal["target_leaf", "non_leaf", "uncertain"]
    health: Literal["healthy", "diseased", "uncertain", "not_applicable"]
    diseases: list[str]
    severity: Literal["unknown", "early", "moderate", "severe"] = "unknown"

    @model_validator(mode="after")
    def coherent(self):
        if self.crop_scope in ("supported", "unsupported"):
            if not self.species or not self.species.strip() or (self.species in CROPS) != (self.crop_scope == "supported"):
                raise ValueError("crop identity and scope conflict")
            if self.species != self.species.strip() or (
                self.crop_scope == "unsupported" and self.species.casefold() in {crop.casefold() for crop in CROPS}
            ):
                raise ValueError("use the registered spelling for the crop")
        elif self.species is not None:
            raise ValueError("unidentified crop must have null species")
        if self.health in ("healthy", "diseased") and (self.leaf != "target_leaf" or self.quality == "unusable"):
            raise ValueError("unassessable leaf health")
        if self.leaf == "target_leaf" and self.crop_scope == "not_applicable":
            raise ValueError("target leaf requires a crop scope")
        if self.health != "diseased" and self.severity != "unknown":
            raise ValueError("severity requires a diseased target")
        if (self.health == "diseased") != bool(self.diseases) or len(self.diseases) != len(set(self.diseases)):
            raise ValueError("diseased requires distinct disease IDs or unknown")
        for disease in self.diseases:
            if disease == "unknown" or disease.startswith("field:"):
                continue
            if disease not in PLANT_VILLAGE_CLASSES or disease.endswith("___healthy") or disease.split("___")[0] != self.species:
                raise ValueError("invalid disease ID for crop; use unknown for an unmapped disease")
        return self


class Annotation(Record):
    image_id: Code
    annotator_id: Code
    confidence: Literal["low", "medium", "high"]
    labels: Labels


class Expert(Record):
    expert_id: Code
    qualification_ref: Code
    valid_until: date
    species: list[str]


class DiseaseTerm(Record):
    term_id: Annotated[str, Field(pattern=r"^field:[a-z0-9_]+$")]
    species: str
    reference_id: Code
    expert_id: Code


class Decision(Record):
    image_id: Code
    reviewer_id: Code
    evidence_ref: Code
    status: Literal["pending", "verified", "unresolved"]
    reviewed_on: date
    valid_until: date
    review_digest: Digest
    labels: Labels


TABLES = {"captures": Capture, "annotations": Annotation, "decisions": Decision, "experts": Expert,
          "disease_terms": DiseaseTerm}


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def digest(value):
    return sha256(canonical(value).encode()).hexdigest()


def unique_fields(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"repeated JSON field {key}")
        result[key] = value
    return result


def read_tables(directory):
    tables = {}
    for name, model in TABLES.items():
        path = directory / f"{name}.jsonl"
        rows = []
        with path.open(encoding="utf-8") as stream:
            for line_no, line in enumerate(stream, 1):
                try:
                    json.loads(line, object_pairs_hook=unique_fields)
                    rows.append(model.model_validate_json(line))
                except ValueError as error:
                    raise ValueError(f"{path.name}:{line_no}: {error}") from error
        tables[name] = rows
    return tables


def audit(tables):
    issues, candidates, disagreements = [], [], []
    today = date.today()
    spellings = {}

    def register(kind, code):
        previous = spellings.setdefault((kind, code.casefold()), code)
        if previous != code:
            issues.append(f"{kind}: conflicting identifier spelling {previous}/{code}")

    images = {}
    experts = {}
    for expert in tables["experts"]:
        register("person", expert.expert_id)
        if expert.expert_id in experts:
            issues.append(f"duplicate expert {expert.expert_id}")
        experts[expert.expert_id] = expert
    terms = {}
    for term in tables["disease_terms"]:
        expert = experts.get(term.expert_id)
        if term.term_id in terms or not expert or expert.valid_until < today or term.species not in expert.species:
            issues.append(f"{term.term_id}: duplicate term or missing crop-qualified term reviewer")
        terms[term.term_id] = term.species
    for reviewed in [*tables["annotations"], *tables["decisions"]]:
        for disease in reviewed.labels.diseases:
            if disease.startswith("field:") and (disease not in terms or terms[disease] != reviewed.labels.species):
                issues.append(f"{reviewed.image_id}: unregistered or crop-inconsistent disease term {disease}")
    hashes = {}
    identity_sites = {}
    for c in tables["captures"]:
        for field in ("image_id", "source_asset_id", "capture_session_id", "duplicate_family_id", "site_id", "source_id"):
            register(field, getattr(c, field))
        for kind, code in [("plant", p) for p in c.plant_ids] + [("session", c.capture_session_id)]:
            register(kind, code)
            if identity_sites.setdefault((kind, code), c.site_id) != c.site_id:
                issues.append(f"{c.image_id}: {kind} ID assigned to conflicting sites")
        if c.image_id in images or c.sha256 in hashes:
            issues.append(f"{c.image_id}: duplicate image ID or SHA-256 (prior hash owner {hashes.get(c.sha256)})")
        images[c.image_id] = c
        hashes[c.sha256] = c.image_id
        if c.permission != "approved" or not c.license_ref or not c.permission_ref or not {"retention","evaluation"} <= set(c.permitted_uses):
            issues.append(f"{c.image_id}: permission/license incomplete or withdrawn")
        if c.identity_review != "complete" or not c.independence_ref:
            issues.append(f"{c.image_id}: unresolved plant/session/source identity")
    ordered = sorted(images.values(), key=lambda c: c.image_id)
    for index, left in enumerate(ordered):
        for right in ordered[index + 1:]:
            distance = (int(left.dhash128, 16) ^ int(right.dhash128, 16)).bit_count()
            if distance <= 4:
                candidates.append([left.image_id, right.image_id, distance])
                if left.duplicate_family_id != right.duplicate_family_id:
                    issues.append(f"{left.image_id}/{right.image_id}: candidate pair requires common conservative split family")
    reviews = defaultdict(list)
    decisions = {}
    for a in tables["annotations"]:
        register("person", a.annotator_id)
        reviews[a.image_id].append(a)
    for d in tables["decisions"]:
        register("person", d.reviewer_id)
        if d.image_id in decisions:
            issues.append(f"{d.image_id}: multiple current decisions")
        decisions[d.image_id] = d
    for key in (set(reviews) | set(decisions)) - images.keys():
        issues.append(f"{key}: orphan review")

    labels, references = {}, {}
    plant_species = {}
    for c in ordered:
        key = c.image_id
        votes = sorted(reviews[key], key=lambda a: a.annotator_id)
        ids = {a.annotator_id for a in votes}
        if len(ids) != len(votes) or len(ids) < 2:
            issues.append(f"{key}: two independent reviewers required; duplicate votes forbidden")
        references[key] = digest([c.model_dump(mode="json"), [a.model_dump() for a in votes]])
        variants = {canonical(dict(a.labels.model_dump(), diseases=sorted(a.labels.diseases))) for a in votes}
        if len(variants) > 1:
            disagreements.append(key)
        decision = decisions.get(key)
        if not decision:
            issues.append(f"{key}: final review missing")
            continue
        lab = decision.labels
        if not (c.collection_date <= decision.reviewed_on <= today <= decision.valid_until):
            issues.append(f"{key}: expired review or invalid capture/review dates")
        if decision.status != "verified" or decision.review_digest != references[key] or decision.reviewer_id in ids:
            issues.append(f"{key}: pending, unresolved, stale or non-independent final review")
        if lab.leaf == "target_leaf" and not c.plant_ids:
            issues.append(f"{key}: target leaf lacks plant identity")
        if decision.status == "verified" and lab.leaf == "target_leaf" and lab.species and len(c.plant_ids) == 1:
            plant = c.plant_ids[0]
            if plant_species.setdefault(plant, lab.species) != lab.species:
                issues.append(f"{key}: conflicting species for plant {plant}")
        if lab.health in ("healthy", "diseased"):
            expert = experts.get(decision.reviewer_id)
            if not expert or expert.valid_until < today or not lab.species or lab.species not in expert.species:
                issues.append(f"{key}: crop-qualified expert verification missing")
        labels[key] = lab
    counts = Counter(class_key(lab) for lab in labels.values())
    return {"captures": len(images), "state": "blocked" if issues else ("reviewed" if images else "empty"),
            "issues": sorted(issues), "duplicate_candidates": candidates,
            "disagreements": disagreements, "review_digests": references, "decision_distribution": dict(counts)}


def class_key(lab):
    return canonical([lab.crop_scope, lab.species, lab.leaf, lab.health, sorted(lab.diseases)])


def prepare(tables, seed, holdout_sites, *, group_sites=False):
    report = audit(tables)
    if report["issues"]:
        raise ValueError("\n".join(report["issues"]))
    captures = sorted(tables["captures"], key=lambda c: c.image_id)
    if any(c.medium == "synthetic" for c in captures):
        raise ValueError("keep synthetic challenge controls in a separate intake from the field split")
    sites = {c.site_id for c in captures}
    if not holdout_sites or not holdout_sites <= sites:
        raise ValueError("supply observed sites reserved in advance for external test")
    groups = Components(len(captures))
    owners = {}
    for i, c in enumerate(captures):
        keys = [("plant", p) for p in c.plant_ids]
        if group_sites:
            keys.append(("site", c.site_id))
        keys.extend((f, getattr(c, f)) for f in ("capture_session_id", "source_asset_id", "duplicate_family_id"))
        for key in keys:
            groups.join(i, owners.setdefault(key, i))
    final = {d.image_id: d for d in tables["decisions"]}
    partitions = {}
    development = []
    for members in groups.groups():
        held = {captures[i].site_id in holdout_sites for i in members}
        if len(held) != 1:
            raise ValueError("linked component crosses designated external-site boundary")
        if True in held:
            partitions.update(dict.fromkeys(members, "test"))
        else:
            development.append(members)
    if len(development) < 2:
        raise ValueError("need at least two independent development groups")
    def tie(members):
        return digest([seed, [captures[i].image_id for i in members]])
    development.sort(key=lambda g: (-len(g), tie(g)))
    strata = {i: class_key(final[c.image_id].labels) for i, c in enumerate(captures)}
    # Give each independent component one vote, even for a long camera burst.
    def group_weights(members):
        counts = Counter(strata[i] for i in members)
        return Counter({k: n / len(members) for k, n in counts.items()})

    totals = Counter()
    for members in development:
        totals.update(group_weights(members))
    validation = Counter()
    assigned = set()
    for pos, members in enumerate(development):
        batch = group_weights(members)
        # Marginal change in squared error from the 25% validation target per stratum.
        delta = sum(((validation[k] + n - totals[k]/4)**2 - (validation[k] - totals[k]/4)**2) / totals[k]
                    for k, n in batch.items())
        split = "validation" if delta < 0 else "train"
        if pos == len(development) - 1 and len(assigned) == 1:
            split = "train" if "validation" in assigned else "validation"
        assigned.add(split)
        if split == "validation":
            validation.update(batch)
        partitions.update(dict.fromkeys(members, split))
    rows = []
    distribution = defaultdict(Counter)
    for i, c in enumerate(captures):
        split = partitions[i]
        if split == "train" and "detector_training" not in c.permitted_uses:
            raise ValueError(f"{c.image_id}: no permission for assigned training use")
        row = c.model_dump(mode="json")
        decision = final[c.image_id]
        row.update(split=split, decision=decision.model_dump(mode="json"))
        rows.append(row)
        distribution[split][strata[i]] += 1
    counts = check_split(map(canonical, rows))
    group_counts = Counter(partitions[g[0]] for g in groups.groups())
    return {"rule": RULE + ("-whole-sites" if group_sites else ""), "seed": seed, "external_sites": sorted(holdout_sites), "counts": counts,
            "group_counts": group_counts,
            "distribution": distribution, "manifest_sha256": digest(rows), "records": rows,
            "inputs_sha256": digest({k: sorted(canonical(x.model_dump(mode="json")) for x in v)
                                     for k, v in tables.items()})}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("schema", "validate", "split", "verify"))
    parser.add_argument("--snapshot", type=Path)
    parser.add_argument("--directory", type=Path, default=Path("field_pilot"))
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--holdout-site", action="append", default=[])
    args = parser.parse_args()
    try:
        if args.command == "schema":
            print(json.dumps({k: m.model_json_schema() for k, m in TABLES.items()}, indent=2))
            return 0
        tables = read_tables(args.directory)
        if args.command in ("split", "verify"):
            snapshot = canonical(prepare(tables, args.seed, set(args.holdout_site)))
            if args.command == "verify":
                if args.snapshot is None:
                    raise ValueError("verify requires --snapshot")
                saved = json.loads(args.snapshot.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_fields)
                if canonical(saved) != snapshot:
                    raise ValueError("snapshot differs from independently regenerated manifest")
                print("Verified current reviewed inputs, split policy and complete snapshot.")
            else:
                print(snapshot)
            return 0
        report = audit(tables)
        print(canonical(report))
        return int(bool(report["issues"]) or not report["captures"])
    except (ValueError, OSError) as error:
        print(error, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
