import json

import pytest

from agrisense.data import field_pilot
from agrisense.data.field_freeze import freeze, publish
from agrisense.data.tests.test_field_pilot import sample, reseal


def inputs():
    t = sample()
    t["captures"][0].site_id = "validation-fixture"
    reseal(t)
    obs = {c.image_id: dict(captured_at="2000-01-01T09:00:00+01:00", category="leaf", conditions=["normal"])
           for c in t["captures"]}
    return t, obs


def test_freeze_and_separate_development(tmp_path):
    t, obs = inputs()
    docs = freeze(t, obs, 42, {"external"})
    assert docs == freeze(t, obs, 42, {"external"})
    split_by_site = {}
    for row in docs["snapshot.json"]["records"]:
        assert split_by_site.setdefault(row["site_id"], row["split"]) == row["split"]
    assert set(split_by_site.values()) == {"train", "validation", "test"}
    assert all(r["site_id"] != "external" for r in docs["development.json"]["records"])
    assert docs["audit.json"]["agreement"]["quality"] == {"reviewed": 8, "unanimous": 8}
    publish(tmp_path / "bundle", docs)
    assert json.loads((tmp_path / "bundle/hashes.json").read_text()) == docs["hashes.json"]
    with pytest.raises(FileExistsError):
        publish(tmp_path / "bundle", docs)


def test_missing_capture_time_and_sites_rejected():
    t, obs = inputs()
    obs["mock-0"]["captured_at"] = "2000-01-01"
    with pytest.raises(ValueError, match="timestamp"):
        freeze(t, obs, 42, {"external"})
    with pytest.raises(ValueError, match="two independent"):
        field_pilot.prepare(sample(), 42, {"external"}, group_sites=True)


def test_screenshot_cannot_be_a_genuine_leaf_reference():
    t, obs = inputs()
    t["captures"][0].medium = "screenshot"
    reseal(t)
    with pytest.raises(ValueError, match="photograph"):
        freeze(t, obs, 42, {"external"})
