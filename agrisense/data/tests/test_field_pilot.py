"""Invented metadata for software checks only. No images or field observations."""
import json
from datetime import date, timedelta
from hashlib import sha256

import pytest
from pydantic import ValidationError

from agrisense.data import field_pilot as fp


def sample():
    tables = {name: [] for name in fp.TABLES}
    labels = fp.Labels(crop_scope="supported", species="Apple", quality="usable", leaf="target_leaf",
                       health="diseased", diseases=["Apple___Apple_scab"])
    expert = fp.Expert(expert_id="expert-test", qualification_ref="fixture-only", species=["Apple"],
                       valid_until=date.max)
    tables["experts"].append(expert)
    for i in range(8):
        key = f"mock-{i}"
        hashed = sha256(key.encode()).hexdigest()
        capture = dict(image_id=key, source_id="fixture", source_asset_id=key, collection_date="2000-01-01",
                       site_id="external" if i == 7 else "development", region_code=None, region_permitted=False,
                       device_family="fixture", medium="photograph", permission="approved", license_ref="fixture",
                       permission_ref="fixture", permitted_uses=["retention", "evaluation", "detector_training"],
                       identity_review="complete", independence_ref="fixture", plant_ids=[key], capture_session_id=key,
                       duplicate_family_id=key, sha256=hashed, dhash128=hashed[:32])
        tables["captures"].append(fp.Capture.model_validate_json(json.dumps(capture)))
        for reviewer in ["r1", "r2"]:
            tables["annotations"].append(fp.Annotation(image_id=key, annotator_id=reviewer,
                                                      confidence="high", labels=labels))
    refs = fp.audit(tables)["review_digests"]
    for key, ref in refs.items():
        tables["decisions"].append(fp.Decision(image_id=key, reviewer_id=expert.expert_id, evidence_ref="fixture",
                                              review_digest=ref, status="verified", labels=labels,
                                              reviewed_on=date(2000, 1, 2), valid_until=date.max))
    return tables


def reseal(tables):
    refs = fp.audit(tables)["review_digests"]
    for d in tables["decisions"]:
        d.review_digest = refs[d.image_id]


def test_reproducible_transitive_split():
    t = sample()
    a, b, c, d = t["captures"][:4]
    a.plant_ids.append(b.plant_ids[0])
    b.capture_session_id = c.capture_session_id
    c.source_asset_id = d.source_asset_id
    reseal(t)
    result = fp.prepare(t, 42, {"external"})
    rows = result["records"]
    assert {r["split"] for r in rows[:4]} in ({"train"}, {"validation"})
    assert rows[-1]["split"] == "test"
    assert result["counts"].keys() == {"train", "validation", "test"}
    for records in t.values():
        records.reverse()
    assert fp.canonical(fp.prepare(t, 42, {"external"})) == fp.canonical(result)


def test_near_duplicate_review_and_boundary_conflict():
    t = sample()
    first, last = t["captures"][0], t["captures"][-1]
    last.dhash128 = f"{int(first.dhash128, 16) ^ 1:032x}"
    report = fp.audit(t)
    assert [first.image_id, last.image_id, 1] in report["duplicate_candidates"]
    assert any("candidate pair" in s for s in report["issues"])
    last.duplicate_family_id = first.duplicate_family_id
    reseal(t)
    with pytest.raises(ValueError, match="external-site boundary"):
        fp.prepare(t, 42, {"external"})


@pytest.mark.parametrize(("edit", "message"), [
    (lambda t: setattr(t["captures"][0], "permission", "withdrawn"), "permission/license"),
    (lambda t: setattr(t["captures"][0], "identity_review", "unresolved"), "unresolved plant"),
    (lambda t: setattr(t["captures"][0], "sha256", t["captures"][1].sha256), "duplicate image"),
    (lambda t: t["experts"].clear(), "crop-qualified expert"),
    (lambda t: t["annotations"].pop(0), "two independent"),
    (lambda t: setattr(t["decisions"][0], "reviewer_id", "r1"), "non-independent"),
    (lambda t: setattr(t["captures"][0], "plant_ids", []), "lacks plant"),
    (lambda t: setattr(t["annotations"][0], "confidence", "low"), "stale"),
])
def test_blocked_metadata(edit, message):
    t = sample()
    edit(t)
    with pytest.raises(ValueError, match=message):
        fp.prepare(t, 42, {"external"})


def test_disagreement_resolution_and_unknown():
    t = sample()
    label = fp.Labels(crop_scope="unsupported", species="Coffee", leaf="target_leaf",
                      quality="limited", health="uncertain", diseases=[])
    t["annotations"][0].labels = label
    report = fp.audit(t)
    assert report["disagreements"] == ["mock-0"]
    assert report["issues"]
    t["decisions"][0].labels = label
    reseal(t)
    assert fp.prepare(t, 7, {"external"})["records"][0]["decision"]["labels"] == label.model_dump()


def test_clinical_terms():
    t = sample()
    t["disease_terms"].append(fp.DiseaseTerm(term_id="field:fixture", species="Apple",
                                            expert_id="expert-test", reference_id="fixture"))
    labels = fp.Labels(crop_scope="supported", species="Apple", quality="usable", leaf="target_leaf",
                       health="diseased", diseases=["field:fixture", "unknown"])
    t["decisions"][0].labels = labels
    assert not fp.audit(t)["issues"]
    t["disease_terms"].clear()
    assert any("unregistered" in s for s in fp.audit(t)["issues"])
    with pytest.raises(ValidationError):
        fp.Labels(**dict(labels.model_dump(), diseases=["Tomato___Late_blight"]))


def test_ingest_and_empty_directory(tmp_path):
    for name in fp.TABLES:
        (tmp_path / f"{name}.jsonl").write_text("", encoding="utf8")
    t = fp.read_tables(tmp_path)
    assert fp.audit(t)["state"] == "empty"
    with pytest.raises(ValueError):
        fp.prepare(t, 1, {"external"})
    p = tmp_path / "captures.jsonl"
    for content in ['{"image_id":"x","image_id":"y"}', '{}', '{"gps":"private"}']:
        p.write_text(content, encoding="utf8")
        with pytest.raises(ValueError, match="captures.jsonl:1"):
            fp.read_tables(tmp_path)


def test_challenge_and_rights_boundaries():
    t = sample()
    t["captures"][0].medium = "synthetic"
    reseal(t)
    with pytest.raises(ValueError, match="synthetic challenge"):
        fp.prepare(t, 42, {"external"})
    t["captures"][0].medium = "photograph"
    for c in t["captures"]:
        c.permitted_uses.remove("detector_training")
    reseal(t)
    with pytest.raises(ValueError, match="training use"):
        fp.prepare(t, 42, {"external"})


def test_region_consent_and_strict_fields():
    row = sample()["captures"][0].model_dump(mode="json")
    for additions in [{"region_code": "region1"}, {"gps": [12, 34]}]:
        with pytest.raises(ValidationError):
            fp.Capture.model_validate_json(json.dumps(row | additions))


def test_cli_snapshot(tmp_path, monkeypatch, capsys):
    import sys

    for name, records in sample().items():
        (tmp_path / f"{name}.jsonl").write_text(
            "".join(row.model_dump_json() + "\n" for row in records), encoding="utf8")
    monkeypatch.setattr(sys, "argv", ["pilot", "split", "--directory", str(tmp_path), "--holdout-site", "external"])
    assert fp.main() == 0
    snapshot = json.loads(capsys.readouterr().out)
    assert snapshot["manifest_sha256"] == fp.digest(snapshot["records"])
    assert snapshot["group_counts"]["test"] == 1
    assert snapshot["counts"]["test"] == 1
    saved = tmp_path / "snapshot.json"
    saved.write_text(json.dumps(snapshot), encoding="utf8")
    monkeypatch.setattr(sys, "argv", ["pilot", "verify", "--directory", str(tmp_path), "--holdout-site",
                                      "external", "--snapshot", str(saved)])
    assert fp.main() == 0
    snapshot["counts"]["test"] += 1
    saved.write_text(json.dumps(snapshot), encoding="utf8")
    assert fp.main() == 1


@pytest.mark.parametrize("kind", ["grant", "license", "evaluation", "decision_expired", "appointment_expired",
                                  "pre_capture", "future_review", "reviewer_alias", "plant_alias", "site_alias"])
def test_blocked_freeze(kind):
    t = sample()
    c, d = t["captures"][0], t["decisions"][0]
    if kind == "grant":
        c.permission_ref = None
    elif kind == "license":
        c.license_ref = None
    elif kind == "evaluation":
        c.permitted_uses.remove("evaluation")
    elif kind == "decision_expired":
        d.valid_until = date.today() - timedelta(days=1)
    elif kind == "appointment_expired":
        t["experts"][0].valid_until = date.today() - timedelta(days=1)
    elif kind == "pre_capture":
        d.reviewed_on = c.collection_date - timedelta(days=1)
    elif kind == "future_review":
        d.reviewed_on = date.today() + timedelta(days=1)
    elif kind == "reviewer_alias":
        t["annotations"][1].annotator_id = "R1"
    elif kind == "plant_alias":
        c.plant_ids = [t["captures"][1].plant_ids[0].upper()]
    else:
        c.site_id = "EXTERNAL"
    reseal(t)
    with pytest.raises(ValueError):
        fp.prepare(t, 42, {"external"})


@pytest.mark.parametrize("field", ["plant_ids", "capture_session_id", "source_asset_id", "duplicate_family_id"])
def test_external_identity_conflict(field):
    t = sample()
    a, b = t["captures"][0], t["captures"][-1]
    setattr(b, field, getattr(a, field))
    reseal(t)
    with pytest.raises(ValueError, match="conflicting sites|external-site boundary"):
        fp.prepare(t, 42, {"external"})


def test_metadata_boundaries():
    t = sample()
    data = t["captures"][0].model_dump(mode="json")
    for edit in [{"source_asset_id": ""}, {"conditions": ["multiple_plants"]}]:
        with pytest.raises(ValidationError):
            fp.Capture.model_validate_json(json.dumps(data | edit))
    with pytest.raises(ValidationError):
        fp.Labels(crop_scope="unsupported", species="apple", leaf="target_leaf",
                  quality="usable", health="uncertain", diseases=[])
    for sites in (set(), {"not-registered"}, {"external", "development"}):
        with pytest.raises(ValueError):
            fp.prepare(t, 42, sites)


def test_resolved_unknown_and_multiple_diseases_survive_export():
    t = sample()
    for i, diseases in enumerate((["unknown"], ["Apple___Apple_scab", "Apple___Black_rot"])):
        labels = fp.Labels(crop_scope="supported", species="Apple", leaf="target_leaf",
                           health="diseased", quality="limited", diseases=diseases)
        t["annotations"][2*i].labels = labels
        t["decisions"][i].labels = labels
    reseal(t)
    assert fp.audit(t)["disagreements"] == ["mock-0", "mock-1"]
    result = fp.prepare(t, 42, {"external"})
    assert result["records"][0]["decision"]["labels"]["diseases"] == ["unknown"]
    assert result["records"][1]["decision"]["labels"]["diseases"] == ["Apple___Apple_scab", "Apple___Black_rot"]
    t["decisions"][0].status = "unresolved"
    with pytest.raises(ValueError, match="unresolved"):
        fp.prepare(t, 42, {"external"})


def test_distribution_when_each_class_has_enough_independent_groups():
    t = sample()
    for pos in range(3):
        leaf = fp.Labels(crop_scope="unsupported", species="Coffee", quality="limited", leaf="target_leaf",
                        health="uncertain", diseases=[])
        t["decisions"][pos].labels = leaf
        for a in t["annotations"][2*pos:2*pos+2]:
            a.labels = leaf
    reseal(t)
    result = fp.prepare(t, 42, {"external"})
    assert set(result["distribution"]["train"]) == set(result["distribution"]["validation"])
    assert len(result["distribution"]["validation"]) == 2


def test_same_plant_with_contradictory_species():
    t = sample()
    t["captures"][0].plant_ids = t["captures"][1].plant_ids.copy()
    t["decisions"][0].labels = fp.Labels(crop_scope="unsupported", species="Coffee", leaf="target_leaf",
                                        health="uncertain", quality="usable", diseases=[])
    reseal(t)
    with pytest.raises(ValueError, match="conflicting species"):
        fp.prepare(t, 42, {"external"})
