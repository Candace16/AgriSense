import json

import pytest

from agrisense.data.check_independent_split import check_split


def rows():
    return [
        dict(image_id=f"i{i}", sha256=f"{i:064x}", plant_ids=[f"p{i}"],
             capture_session_id=f"s{i}", source_asset_id=f"a{i}", duplicate_family_id=f"d{i}", split=split)
        for i, split in enumerate(("train", "validation", "test"), 1)
    ]


def check(records):
    return check_split(map(json.dumps, records))


def test_distinct_groups_and_nonplant_record():
    records = rows()
    records[2]["plant_ids"] = []
    assert check(records) == {"train": 1, "validation": 1, "test": 1}


@pytest.mark.parametrize("field", ["image_id", "sha256", "source_asset_id", "duplicate_family_id", "capture_session_id"])
def test_cross_split_overlap(field):
    records = rows()
    records[2][field] = records[0][field]
    with pytest.raises(ValueError, match="line 3"):
        check(records)


def test_secondary_plant_overlap():
    records = rows()
    records[2]["plant_ids"].append("p1")
    with pytest.raises(ValueError, match="plant_id conflicts"):
        check(records)


def test_duplicate_bytes_within_split():
    records = rows()
    records.append(dict(records[0], image_id="new"))
    with pytest.raises(ValueError, match="sha256 conflicts"):
        check(records)


def test_incomplete_assignment():
    with pytest.raises(ValueError, match="nonempty"):
        check(rows()[:2])
