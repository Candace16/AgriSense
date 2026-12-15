"""Check split membership using an independent JSONL manifest only."""
import argparse
import json
from pathlib import Path
import re


def identifier(value):
    if not isinstance(value, str) or not value or value != value.strip():
        raise ValueError("expected a nonblank identifier without surrounding whitespace")
    return value


def check_split(lines):
    counts = dict.fromkeys(("train", "validation", "test"), 0)
    owners = {}
    for number, line in enumerate(lines, 1):
        try:
            row = json.loads(line)
            if not isinstance(row, dict):
                raise ValueError("expected a JSON object")
            split = identifier(row["split"])
            if split not in counts:
                raise ValueError("unknown split")
            digest = identifier(row["sha256"]).lower()
            if not re.fullmatch("[0-9a-f]{64}", digest):
                raise ValueError("invalid SHA-256")
            plants = row["plant_ids"]
            if not isinstance(plants, list):
                raise ValueError("plant_ids must be a list")
            keys = [("image_id", identifier(row["image_id"])), ("sha256", digest)]
            for field in ("source_asset_id", "duplicate_family_id", "capture_session_id"):
                keys.append((field, identifier(row[field])))
            keys.extend(("plant_id", identifier(plant)) for plant in plants)
            for key in keys:
                previous = owners.setdefault(key, (split, number))
                if previous[1] != number and (previous[0] != split or key[0] in ("image_id", "sha256")):
                    raise ValueError(f"{key[0]} conflicts with line {previous[1]} ({previous[0]})")
            counts[split] += 1
        except (ValueError, KeyError) as error:
            raise ValueError(f"line {number}: {error}") from error
    if not all(counts.values()):
        raise ValueError("expected nonempty train, validation and test splits")
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    args = parser.parse_args()
    try:
        with args.manifest.open(encoding="utf-8") as stream:
            print(json.dumps(check_split(stream)))
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
