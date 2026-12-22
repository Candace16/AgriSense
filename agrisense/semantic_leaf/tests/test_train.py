import numpy as np
import pytest

from agrisense.semantic_leaf.train import thresholds, select_rows, batches


def test_validation_operating_point():
    policy = dict(max_false_accept=0, max_false_reject=0, max_abstention=0)
    rules, rates = thresholds([.19, .81], [0, 1], policy)
    assert .19 <= rules["reject_at"] < .5 < rules["accept_at"] <= .81
    assert not any(rates.values())
    with pytest.raises(ValueError, match="no approved"):
        thresholds([.95, .05], [0, 1], policy)
    with pytest.raises(ValueError, match="scores"):
        thresholds([np.nan, .8], [0, 1], policy)


def test_reserved_and_empty_exports():
    dev = dict(rule="field-pilot-v2-whole-sites", records=[{"split": "test"}])
    with pytest.raises(ValueError, match="reserved"):
        select_rows(dev)
    dev["records"] = []
    with pytest.raises(ValueError, match="Both classes"):
        select_rows(dev)


def test_invalid_image_digest(tmp_path):
    with pytest.raises(ValueError, match="digest"):
        list(batches([("../x", 1)], tmp_path))
