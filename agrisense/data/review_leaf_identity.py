"""Reproduce the local, one-to-one Tomato Target Spot leaf identity review."""

import argparse
from collections import Counter
import csv
from hashlib import sha256
from io import BytesIO, StringIO
import json
from pathlib import Path
import re
from xml.etree import ElementTree as XML
from zipfile import ZipFile

from agrisense.data.grouping import image_key
from agrisense.model.labels import PLANT_VILLAGE_CLASSES

PACKAGE = Path(__file__).resolve().parents[1]
SOURCE = PACKAGE / "data/raw/plantvillage/color"
METADATA = PACKAGE / "ml/data/raw/plantvillage/color"
PREPARED = PACKAGE / "data/prepared/plantvillage"
TARGET = "Tomato___Target_Spot"
CLASSES = {
    label for label in PLANT_VILLAGE_CLASSES if label.startswith("Corn_")
} | {"Grape___healthy", "Squash___Powdery_mildew", TARGET, "Tomato___Tomato_mosaic_virus"}
TARGET_KEY = re.compile(r"com\.g_tgs_fl (\d{4})")
CSV_KEY = re.compile(r"com\.g_fl \d{4}")
WORKBOOK_NAME = "Tomato Leaf Counts.xlsx"
SHEET_NAME = "Target Spot Bacteria"
CSV_NAME = "Tomato_Target Spot Bacteria.csv"
RECONCILIATION = "reviewed_class_scoped_capture_prefix_alias"


def _read_csv(data: bytes) -> dict[str, int]:
    rows = csv.DictReader(StringIO(data.decode("utf-8-sig")))
    return _identity_map((row["File Name"], row["Leaf #"]) for row in rows)


def _identity_map(rows) -> dict[str, int]:
    identities = {}
    for name, number in rows:
        key = image_key(name)
        if not CSV_KEY.fullmatch(key) or not re.fullmatch(r"[1-9]\d*(?:\.0+)?", number):
            raise ValueError(f"Invalid Target Spot metadata entry: {name!r}, {number!r}")
        leaf = int(number.split(".", 1)[0])
        if key in identities:
            raise ValueError(f"Duplicate capture key in Target Spot metadata: {key}")
        identities[key] = leaf
    return identities


def _workbook_data(content: bytes) -> tuple[dict[str, int], int]:
    with ZipFile(BytesIO(content)) as book:
        sheets = XML.fromstring(book.read("xl/workbook.xml"))
        sheet = next(node for node in sheets.iter() if node.attrib.get("name") == SHEET_NAME)
        relationship = next(value for key, value in sheet.attrib.items() if key.endswith("}id"))
        links = XML.fromstring(book.read("xl/_rels/workbook.xml.rels"))
        target = next(node.attrib["Target"] for node in links if node.attrib["Id"] == relationship)
        names = XML.fromstring(book.read("xl/sharedStrings.xml"))
        strings = ["".join(n.text or "" for n in node.findall(".//{*}t")) for node in names]
        table = XML.fromstring(book.read(f"xl/{target}"))
    rows = []
    formula_cells = 0
    for row in table.findall(".//{*}row")[1:]:
        cells = {column.attrib["r"].rstrip("0123456789"): column for column in row}
        if "A" not in cells and "B" not in cells:
            continue
        first, second = cells["A"], cells["B"]
        rows.append((strings[int(first.findtext("{*}v"))], second.findtext("{*}v")))
        formula_cells += second.find("{*}f") is not None
    return _identity_map(rows), formula_cells


def reconcile(rows: list[dict], original_map: dict, identities: dict[str, int]) -> tuple[dict, list[dict]]:
    merged = dict(original_map)
    evidence = []
    used = set()
    for row in sorted(rows, key=lambda item: item["source_path"]):
        name = Path(row["source_path"]).name
        if row["class_name"] != TARGET or row["validation_status"] != "valid":
            raise ValueError(f"Unexpected review row: {row['source_path']}")
        key = image_key(name)
        match = TARGET_KEY.fullmatch(key)
        if match is None or key in merged:
            raise ValueError(f"Unexpected or already mapped Target Spot key: {key}")
        capture = f"com.g_fl {match[1]}"
        if capture not in identities or capture in used:
            raise ValueError(f"Unmatched or non-unique metadata capture: {capture}")
        used.add(capture)
        identity = f"{TARGET}:::{identities[capture]}.0"
        existing = [label for label in original_map.get(capture, ()) if label.startswith(TARGET + ":::")]
        if existing != [identity]:
            raise ValueError(f"Conflicting leaf identity at {capture}")
        merged[key] = [identity]
        evidence.append({
            "source_path": row["source_path"],
            "file_sha256": row["file_sha256"],
            "pixel_sha256": row["pixel_sha256"],
            "source_key": key,
            "workbook_capture_key": capture,
            "workbook_sheet": SHEET_NAME,
            "leaf_id": identity,
            "method": RECONCILIATION,
            "confidence": "high_within_bundled_metadata",
        })
    if not evidence or len(used) != len(identities):
        raise ValueError("The color images and Target Spot metadata must form a complete bijection.")
    return merged, evidence


def _json(path: Path, data) -> None:
    with path.open("x", encoding="utf-8", newline="\n") as stream:
        stream.write(json.dumps(data, ensure_ascii=False, sort_keys=True, indent=2) + "\n")


def review(output: Path) -> None:
    output = output.absolute()
    # Restrict generated evidence to a new version under the preparation output root.
    if output.parent.resolve() != PREPARED.resolve() or not re.fullmatch(
        r"leaf-identity-review-v[1-9][0-9]*(?:-[A-Za-z0-9-]+)?", output.name
    ):
        raise ValueError("Use a new leaf-identity-review-vN directory under the prepared output root.")
    if output.exists() or output.is_symlink():
        raise FileExistsError(f"Review already exists: {output}")

    original_bytes = (METADATA / "leaf-map.json").read_bytes()
    original_map = json.loads(original_bytes)
    local = METADATA / "leaf_grouping"
    workbook = (local / "leaf_maps" / WORKBOOK_NAME).read_bytes()
    with ZipFile(local / "Google Leaf Counts.zip") as archive:
        archived = archive.read("Google Leaf Counts/" + WORKBOOK_NAME)
    original_csv = (local / "leaf_maps" / CSV_NAME).read_bytes()
    filtered_csv = (local / "filtered_leafmaps" / f"{TARGET}.csv").read_bytes()
    workbook_ids, formula_count = _workbook_data(workbook)
    if archived != workbook or _read_csv(original_csv) != workbook_ids or _read_csv(filtered_csv) != workbook_ids:
        raise ValueError("The archived workbook, workbook rows, and CSV identities must agree.")

    baseline = PREPARED / "plantvillage-color-v1"
    v1_digests = {}
    for entry in sorted(baseline.iterdir()):
        if entry.is_file():
            digest = sha256()
            with entry.open("rb") as stream:
                for block in iter(lambda: stream.read(1 << 20), b""):
                    digest.update(block)
            v1_digests[entry.name] = digest.hexdigest()
    v1_audit = json.loads((baseline / "audit.json").read_text(encoding="utf-8"))
    if v1_digests["manifest.jsonl"] != v1_audit["manifest_sha256"]:
        raise ValueError("The v1 manifest no longer matches its audit.")

    affected = {label: [] for label in CLASSES}
    with (baseline / "manifest.jsonl").open(encoding="utf-8") as stream:
        for line in stream:
            row = json.loads(line)
            if row["class_name"] in affected:
                affected[row["class_name"]].append(row)
    source_paths = {f"{TARGET}/{entry.name}" for entry in (SOURCE / TARGET).iterdir() if entry.is_file()}
    if source_paths != {row["source_path"] for row in affected[TARGET]}:
        raise ValueError("Target Spot source inventory differs from the reviewed v1 manifest.")
    merged, evidence = reconcile(affected[TARGET], original_map, workbook_ids)
    leaf_sizes = Counter(row["leaf_id"] for row in evidence)
    report = {}
    for label, rows in sorted(affected.items()):
        named = Counter(image_key(Path(row["source_path"]).name) for row in rows)
        report[label] = {
            "images": len(rows),
            "exact_duplicate_exclusions_in_v1": sum(row["duplicate_of"] is not None for row in rows),
            "confirmed_v1_repeat_components_without_leaf_id": len({
                row["confirmed_group_id"] for row in rows
                if row["grouping_review_status"] == "confirmed_repeat_without_leaf_id"
            }),
            "repeated_capture_name_candidates": sum(count > 1 for count in named.values()),
            "new_metadata_leaf_ids": len(leaf_sizes) if label == TARGET else 0,
            "images_with_no_confirmed_leaf_id_after_review": 0 if label == TARGET else len(rows),
        }

    output.mkdir(exist_ok=False)
    _json(output / "reviewed_leaf_map.json", merged)
    with (output / "leaf_identity_evidence.jsonl").open("x", encoding="utf-8", newline="\n") as stream:
        for row in evidence:
            stream.write(json.dumps(row, ensure_ascii=False, sort_keys=True) + "\n")
    _json(output / "review.json", {
        "method": RECONCILIATION,
        "classes": report,
        "target_group_sizes": dict(Counter(leaf_sizes.values())),
        "target_workbook_formula_cells": formula_count,
        "v1_sha256": v1_digests,
        "original_leaf_map_sha256": sha256(original_bytes).hexdigest(),
        "original_workbook_sha256": sha256(workbook).hexdigest(),
        "filtered_csv_sha256": sha256(filtered_csv).hexdigest(),
        "limitations": [
            "Leaf identities are metadata-backed rather than independently sampled specimens.",
            "The workbook uses cached formula cells for many leaf identifiers.",
            "A repeated filename may identify a copy family without establishing independent leaves.",
        ],
    })


def contact_sheets(output: Path) -> None:
    """Create focused, optional visual evidence for the workbook and copy-name review."""
    from PIL import Image, ImageDraw, ImageOps

    def render(name, rows):
        canvas = Image.new("RGB", (760, 166 * len(rows)), "white")
        draw = ImageDraw.Draw(canvas)
        for index, (label, paths) in enumerate(rows):
            top = index * 166
            draw.text((10, top + 4), label, fill="black")
            for column, source in enumerate(paths[:4]):
                left = column * 190 + 12
                with Image.open(SOURCE / source) as image:
                    thumbnail = ImageOps.contain(image.convert("RGB"), (144, 126))
                canvas.paste(thumbnail, (left, top + 20))
                draw.text((left, top + 147), Path(source).name.split("___")[-1], fill="black")
        with (output / name).open("xb") as stream:
            canvas.save(stream, format="PNG")

    groups = {}
    with (output / "leaf_identity_evidence.jsonl").open(encoding="utf-8") as stream:
        for line in stream:
            row = json.loads(line)
            groups.setdefault(row["leaf_id"], []).append(row["source_path"])
    for index, ids in enumerate(((1, 2, 50, 51, 175, 176), (195, 196, 255, 256, 350, 351)), 1):
        render(f"target-spot-sample-{index}.png", [
            (f"Workbook leaf {leaf}", sorted(groups[f"{TARGET}:::{leaf}.0"], key=lambda p: image_key(Path(p).name)))
            for leaf in ids
        ])

    examples = (
        ("Corn_(maize)___healthy", "r.s_hl 0607"),
        ("Corn_(maize)___healthy", "r.s_hl 8315"),
        ("Corn_(maize)___Northern_Leaf_Blight", "rs_nlb 4044"),
        ("Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot", "rs_glsp 4378"),
    )
    render("copy-name-sample.png", [
        (f"{label} | {key}", [
            f"{label}/{entry.name}" for entry in sorted((SOURCE / label).iterdir())
            if image_key(entry.name) == key
        ]) for label, key in examples
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=PREPARED / "leaf-identity-review-v2")
    parser.add_argument("--contact-sheets-only", action="store_true",
                        help="Render optional evidence from a completed review using Pillow")
    args = parser.parse_args()
    if args.contact_sheets_only:
        output = args.output.absolute()
        if output.parent.resolve() != PREPARED.resolve() or not output.name.startswith("leaf-identity-review-v"):
            parser.error("Contact sheets require a versioned leaf review output.")
        contact_sheets(output)
    else:
        review(args.output)


if __name__ == "__main__":
    main()
