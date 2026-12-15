"""Prepare reproducible, manifest-only splits of the local PlantVillage RGB dataset."""

import argparse
from collections import Counter
from dataclasses import fields
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from typing import Iterator

from PIL import Image, ImageStat, __version__ as pillow_version

from agrisense.data.grouping import (
    COLOR_DISTANCE,
    NEAR_DISTANCE,
    PARTITIONS,
    ImageRecord,
    assign_leaf_identity,
    assign_partitions,
    group_images,
)
from agrisense.model.labels import PLANT_VILLAGE_CLASSES

PACKAGE_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = PACKAGE_ROOT / "data/raw/plantvillage/color"
DEFAULT_LEAF_MAP = PACKAGE_ROOT / "ml/data/raw/plantvillage/color/leaf-map.json"
DEFAULT_ALIASES = PACKAGE_ROOT / "data/leaf_aliases.json"
DEFAULT_OUTPUT = PACKAGE_ROOT / "data/prepared/plantvillage"
SEED = 42
MANIFEST_SCHEMA = 1
MIN_HELD_OUT_GROUPS = 5
EXTENSIONS = {".jpg", ".jpeg", ".png"}
CLASS_INDICES = {name: index for index, name in enumerate(PLANT_VILLAGE_CLASSES)}
PUBLIC_FIELDS = tuple(
    item.name for item in fields(ImageRecord) if item.name not in {"perceptual_hash", "color_mean"}
)


def _fingerprint(rgb: Image.Image) -> tuple[int, tuple[float, ...]]:
    monochrome = rgb.convert("L")
    horizontal = list(monochrome.resize((9, 8), Image.Resampling.BILINEAR).get_flattened_data())
    vertical = list(monochrome.resize((8, 9), Image.Resampling.BILINEAR).get_flattened_data())
    value = 0
    for row in range(8):
        for column in range(8):
            value = (value << 1) | (horizontal[row * 9 + column] < horizontal[row * 9 + column + 1])
    for index in range(64):
        value = (value << 1) | (vertical[index] < vertical[index + 8])
    mean = ImageStat.Stat(rgb.resize((16, 16), Image.Resampling.BOX)).mean
    return value, tuple(mean)


def _inspect_image(path: Path, source_root: Path) -> ImageRecord:
    relative = path.relative_to(source_root)
    label = relative.parts[0]
    record = ImageRecord(relative.as_posix(), label, CLASS_INDICES.get(label))
    if path.is_symlink():
        record.validation_status = "unsupported"
        record.exclusion_reason = "source_symlink"
        return record

    try:
        content = path.read_bytes()
    except OSError:
        record.validation_status = "unreadable"
        record.exclusion_reason = "read_failed"
        return record

    record.file_sha256 = sha256(content).hexdigest()
    try:
        with Image.open(BytesIO(content)) as image:
            record.width, record.height = image.size
            if image.format not in {"JPEG", "PNG"} or max(image.size) > 4096:
                record.validation_status = "unsupported"
                record.exclusion_reason = "unsupported_image_format_or_dimensions"
                return record
            image.verify()

        with Image.open(BytesIO(content)) as image:
            with image.convert("RGB") as rgb:
                pixels = sha256(f"{rgb.width}x{rgb.height}:RGB:".encode())
                pixels.update(rgb.tobytes())
                record.pixel_sha256 = pixels.hexdigest()
                record.perceptual_hash, record.color_mean = _fingerprint(rgb)
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        record.validation_status = "corrupt"
        record.exclusion_reason = "image_decode_failed"
        return record

    if record.class_index is None:
        record.exclusion_reason = "unknown_class"
    return record


def _source_images(source_root: Path) -> Iterator[Path]:
    for folder in sorted(source_root.iterdir()):
        if folder.is_dir() and not folder.is_symlink():
            for path in sorted(folder.iterdir()):
                if path.suffix.lower() in EXTENSIONS and (not path.is_dir() or path.is_symlink()):
                    yield path


def _read_metadata(leaf_map_path: Path, aliases_path: Path) -> tuple[dict, dict, dict]:
    leaf_bytes = leaf_map_path.read_bytes()
    alias_bytes = aliases_path.read_bytes()
    leaf_map = json.loads(leaf_bytes)
    aliases = json.loads(alias_bytes)
    if not isinstance(leaf_map, dict) or any(
        not isinstance(values, list) or not all(isinstance(item, str) for item in values)
        for values in leaf_map.values()
    ):
        raise ValueError("Leaf metadata must map normalized filenames to lists of leaf identities.")
    if not isinstance(aliases, dict) or any(
        not isinstance(entry, dict)
        or entry.get("class_name") not in CLASS_INDICES
        or not isinstance(entry.get("evidence"), str)
        or not entry["evidence"].strip()
        for entry in aliases.values()
    ):
        raise ValueError("Each reviewed metadata alias must identify a class and document the evidence.")
    hashes = {"leaf_map_sha256": sha256(leaf_bytes).hexdigest(), "aliases_sha256": sha256(alias_bytes).hexdigest()}
    return leaf_map, aliases, hashes


def _manifest_row(record: ImageRecord) -> dict:
    row = {name: getattr(record, name) for name in PUBLIC_FIELDS}
    row["grouping_methods"] = sorted(record.grouping_methods)
    return row


def _line(handle, record: dict) -> None:
    handle.write(json.dumps(record, sort_keys=True, ensure_ascii=False, separators=(",", ":")) + "\n")


def _write_json(path: Path, data: dict) -> None:
    with path.open("x", encoding="utf-8", newline="\n") as handle:
        handle.write(json.dumps(data, sort_keys=True, ensure_ascii=False, indent=2) + "\n")


def _verify_assignments(records: list[ImageRecord]) -> None:
    seen = {}
    for record in records:
        if (record.partition is None) != (record.exclusion_reason is not None):
            raise RuntimeError(f"Missing or invalid partition assignment for {record.source_path}")
        if record.partition is None:
            continue
        if record.partition != "train" and record.grouping_review_status != "verified_leaf":
            raise RuntimeError(f"Unverified identity in held-out data: {record.source_path}")
        for attribute in ("file_sha256", "pixel_sha256", "confirmed_group_id", "split_group_id", "leaf_id"):
            value = getattr(record, attribute)
            if value and seen.setdefault((attribute, value), record.partition) != record.partition:
                raise RuntimeError(f"{attribute} crossed partitions at {record.source_path}")


def _statistics(records: list[ImageRecord]) -> dict:
    selected = [record for record in records if record.partition is not None]
    stats = {
        "images_scanned": len(records),
        "images_included": len(selected),
        "images_excluded": len(records) - len(selected),
        "validation_statuses": dict(Counter(r.validation_status for r in records)),
        "exclusion_reasons": dict(Counter(r.exclusion_reason for r in records if r.exclusion_reason)),
        "leaf_metadata_statuses": dict(Counter(r.leaf_metadata_status for r in records if r.validation_status == "valid")),
        "grouping_statuses_included": dict(Counter(r.grouping_review_status for r in selected)),
        "grouping_statuses_all_valid": dict(Counter(r.grouping_review_status for r in records if r.validation_status == "valid")),
        "source_classes": len({r.class_name for r in records}),
        "exact_duplicate_representatives": sum(r.duplicate_status == "representative" for r in records),
        "exact_duplicate_label_conflicts": sum(r.duplicate_status == "cross_class_conflict" for r in records),
        "confirmed_leaf_ids": len({r.leaf_id for r in selected if r.leaf_id and r.grouping_review_status == "verified_leaf"}),
        "partitions": {},
        "per_class": {},
        "insufficient_held_out_group_support": {},
    }
    by_class = {name: [] for name in PLANT_VILLAGE_CLASSES}
    for record in selected:
        by_class[record.class_name].append(record)

    def split_stats(images):
        verified = [r for r in images if r.grouping_review_status == "verified_leaf"]
        return {
            "images": len(images),
            "split_groups": len({r.split_group_id for r in images}),
            "verified_leaf_groups": len({r.confirmed_group_id for r in verified}),
            "review_adjusted_independent_groups": len({r.split_group_id for r in verified}),
            "images_without_verified_leaf": len(images) - len(verified),
        }

    for partition in PARTITIONS:
        stats["partitions"][partition] = split_stats([r for r in selected if r.partition == partition])
    for label, images in by_class.items():
        counts = {partition: split_stats([r for r in images if r.partition == partition]) for partition in PARTITIONS}
        stats["per_class"][label] = {"class_index": CLASS_INDICES[label], "partitions": counts}
        insufficient = {
            partition: counts[partition]["review_adjusted_independent_groups"]
            for partition in ("validation", "test")
            if counts[partition]["review_adjusted_independent_groups"] < MIN_HELD_OUT_GROUPS
        }
        if insufficient:
            stats["insufficient_held_out_group_support"][label] = insufficient
    return stats


def prepare(
    source_root: Path,
    output_root: Path,
    version: str,
    leaf_map_path: Path = DEFAULT_LEAF_MAP,
    aliases_path: Path = DEFAULT_ALIASES,
    seed: int = SEED,
) -> dict:
    source_root = source_root.resolve(strict=True)
    if source_root.name.casefold() in {"grayscale", "segmented"}:
        raise ValueError("This baseline only accepts the PlantVillage color representation.")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,79}", version):
        raise ValueError("Version must be a directory name containing letters, digits, dots, underscores or hyphens.")
    output = output_root.resolve() / version
    workspace = PACKAGE_ROOT.parent
    protected = (
        source_root, PACKAGE_ROOT / "data/raw", PACKAGE_ROOT / "ml/data",
        workspace / "ml/data", workspace / "models", workspace / "checkpoints",
        PACKAGE_ROOT / "models", PACKAGE_ROOT / "checkpoints",
    )
    if any(output.is_relative_to(directory.resolve()) for directory in protected):
        raise ValueError("Output must be outside the raw dataset, datasets used as input, and model artifacts.")
    if output.exists() or output.is_symlink():
        raise FileExistsError(f"Version already exists: {output}. Choose a new version.")
    leaf_map, aliases, hashes = _read_metadata(leaf_map_path, aliases_path)

    records = []
    for path in _source_images(source_root):
        record = _inspect_image(path, source_root)
        if record.exclusion_reason is None:
            assign_leaf_identity(record, leaf_map, aliases)
        records.append(record)
        if len(records) % 5000 == 0:
            print(f"Inspected {len(records):,} source images.", flush=True)
    usable = [record for record in records if record.exclusion_reason is None]
    if not usable:
        raise ValueError(f"No valid images from the model taxonomy found in {source_root}")

    print(f"Grouping {len(usable):,} valid color images before assignment.", flush=True)
    # Claim a new directory atomically, then publish the audit last as the completion marker.
    output.mkdir(parents=True, exist_ok=False)
    with (output / "review_matches.jsonl").open("x", encoding="utf-8", newline="\n") as review:
        groups, match_counts = group_images(usable, lambda match: _line(review, match))
    assign_partitions(usable, groups, seed)
    _verify_assignments(records)

    with (output / "manifest.jsonl").open("x", encoding="utf-8", newline="\n") as manifest:
        for record in records:
            _line(manifest, _manifest_row(record))
    _write_json(output / "class_labels.json", {"class_names_by_index": PLANT_VILLAGE_CLASSES})
    manifest_digest = sha256()
    with (output / "manifest.jsonl").open("rb") as manifest:
        for block in iter(lambda: manifest.read(1 << 20), b""):
            manifest_digest.update(block)
    manifest_hash = manifest_digest.hexdigest()
    stats = _statistics(records)
    stats.update({
        "version": version,
        "schema_version": MANIFEST_SCHEMA,
        "seed": seed,
        "target_ratios": PARTITIONS,
        "pillow_version": pillow_version,
        "minimum_independent_held_out_groups_per_class": MIN_HELD_OUT_GROUPS,
        "evidence_files": hashes,
        "manifest_sha256": manifest_hash,
        "matches": {key: match_counts[key] for key in (
            "confirmed_repeat_matches", "review_matches", "cross_class_review_matches"
        )},
        "near_match_policy": {
            "maximum_difference_hash_bits": NEAR_DISTANCE,
            "maximum_mean_color_delta_per_channel": COLOR_DISTANCE,
            "requires_review_unless_copy_name_corroborates_match": True,
            "review_matches_share_partition": True,
        },
        "limitations": [
            "Unresolved, conflicting, and repeat-without-leaf identities are train-only.",
            "A review match conservatively co-locates images and does not establish physical leaf identity.",
            "Visually different repeat captures may evade the match check where leaf metadata is missing.",
            "Exact cross-class duplicates are all excluded. Other cross-class candidates require review.",
            "This split estimates performance on PlantVillage and does not validate field performance.",
        ],
    })
    _write_json(output / "audit.json", stats)
    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True, help="New version directory name")
    parser.add_argument("--source", "--plantvillage_dir", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output-root", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--leaf-map", type=Path, default=DEFAULT_LEAF_MAP)
    parser.add_argument("--aliases", type=Path, default=DEFAULT_ALIASES)
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args()
    try:
        report = prepare(args.source, args.output_root, args.version, args.leaf_map, args.aliases, args.seed)
    except (OSError, ValueError) as exc:
        parser.exit(1, f"Preparation failed: {exc}\n")

    print(f"Included {report['images_included']:,}; excluded {report['images_excluded']:,}.")
    for partition, counts in report["partitions"].items():
        print(f"{partition}: {counts['images']:,} images; "
              f"{counts['review_adjusted_independent_groups']:,} review-adjusted verified groups")
    print(f"Audit: {args.output_root / args.version / 'audit.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
