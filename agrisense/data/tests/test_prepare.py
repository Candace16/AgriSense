"""Regression tests using temporary local images and metadata only."""

from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, PngImagePlugin

from agrisense.data.grouping import ImageRecord, assign_leaf_identity, assign_partitions, group_images
from agrisense.data.prepare import prepare
from agrisense.model.labels import PLANT_VILLAGE_CLASSES

APPLE = "Apple___Apple_scab"
POTATO = "Potato___healthy"


def _read_rows(path):
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]


class PreparationTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.source = self.root / "color"
        self.output = self.root / "prepared"
        self.leaf_map = self.root / "leaf-map.json"
        self.aliases = self.root / "aliases.json"
        self.leaf_map.write_text("{}", encoding="utf-8")
        self.aliases.write_text("{}", encoding="utf-8")

    def image(self, label, name, color, metadata=None):
        destination = self.source / label / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        with Image.new("RGB", (20, 16), color=color) as img:
            img.save(destination, pnginfo=metadata)
        return destination

    def launch(self, version="v1", seed=42):
        return prepare(self.source, self.output, version, self.leaf_map, self.aliases, seed)

    def test_repeatability_and_source_is_preserved(self):
        metadata = {}
        for index in range(28):
            label = APPLE if index < 14 else POTATO
            self.image(label, f"sample-{index}.png", (index % 7 * 35, index // 7 * 50, 0))
            metadata[f"sample-{index}"] = [f"{label}:::{index}"]
        self.leaf_map.write_text(json.dumps(metadata), encoding="utf-8")
        before = {
            f: (sha256(f.read_bytes()).digest(), f.stat().st_mtime_ns)
            for f in self.source.rglob("*.png")
        }
        first = self.launch("v1")
        second = self.launch("v2")
        for name in ("manifest.jsonl", "review_matches.jsonl", "class_labels.json"):
            self.assertEqual((self.output / "v1" / name).read_bytes(), (self.output / "v2" / name).read_bytes())
        self.assertEqual(first["partitions"], second["partitions"])
        self.assertTrue(all(result["images"] for result in first["partitions"].values()))
        self.assertEqual(before, {
            f: (sha256(f.read_bytes()).digest(), f.stat().st_mtime_ns)
            for f in self.source.rglob("*.png")
        })

    def test_extensions_invalid_files_and_label_indices(self):
        for name, color in zip(("tiny.jpg", "upper.JPG", "extension.jpeg", "valid.png"), (0, 50, 120, 210)):
            self.image(POTATO, name, (color, 0, 0))
        corrupt = self.source / POTATO / "corrupt.JPG"
        corrupt.write_bytes(b"fake JPEG")
        # The header opens, but fully decoding this file fails.
        truncated = self.image(POTATO, "truncated.png", "blue")
        truncated.write_bytes(truncated.read_bytes()[:48])
        self.image("Unknown___leaf", "unexpected.png", "black")
        report = self.launch()
        rows = _read_rows(self.output / "v1/manifest.jsonl")
        self.assertEqual(report["images_scanned"], 7)
        self.assertEqual(report["images_included"], 4)
        self.assertEqual(report["exclusion_reasons"], {"image_decode_failed": 2, "unknown_class": 1})
        selected = [r for r in rows if r["partition"]]
        self.assertEqual({Path(r["source_path"]).suffix for r in selected}, {".jpg", ".JPG", ".jpeg", ".png"})
        for row in selected:
            self.assertEqual(row["partition"], "train")
            self.assertEqual(PLANT_VILLAGE_CLASSES[row["class_index"]], row["class_name"])
            self.assertIsNotNone(row["pixel_sha256"])
        self.assertEqual(corrupt.read_bytes(), b"fake JPEG")
        self.assertEqual(report["insufficient_held_out_group_support"][POTATO], {"test": 0, "validation": 0})

    def test_exact_and_leaf_groups_are_transitive(self):
        original = self.image(APPLE, "first.png", "red")
        self.image(APPLE, "second.png", "blue")
        exact = self.source / APPLE / "third.png"
        exact.write_bytes(original.read_bytes())
        meta = PngImagePlugin.PngInfo()
        meta.add_text("memo", "changed file bytes, same image")
        different_bytes = self.image(APPLE, "fourth.png", "red", metadata=meta)
        self.assertNotEqual(original.read_bytes(), different_bytes.read_bytes())
        self.leaf_map.write_text(json.dumps({
            "first": [f"{APPLE}:::42"], "second": [f"{APPLE}:::42"],
        }), encoding="utf-8")

        report = self.launch()
        rows = _read_rows(self.output / "v1/manifest.jsonl")
        self.assertEqual(report["images_included"], 2)
        self.assertEqual(report["exclusion_reasons"]["exact_duplicate"], 2)
        self.assertEqual(len({r["confirmed_group_id"] for r in rows}), 1)
        self.assertEqual(len({r["split_group_id"] for r in rows}), 1)
        self.assertEqual(len({r["partition"] for r in rows if r["partition"]}), 1)
        self.assertEqual(len({r["file_sha256"] for r in rows if r["source_path"].endswith(("first.png", "fourth.png"))}), 2)
        self.assertTrue(all(
            r["duplicate_of"] == f"{APPLE}/first.png"
            for r in rows if r["duplicate_status"] == "excluded_exact"
        ))

    def test_cross_label_exact_duplicates_are_excluded_from_both_classes(self):
        a = self.image(APPLE, "shared.png", "red")
        b = self.image(POTATO, "shared.png", "red")
        self.assertEqual(a.read_bytes(), b.read_bytes())
        self.launch()
        rows = _read_rows(self.output / "v1/manifest.jsonl")
        self.assertTrue(all(r["exclusion_reason"] == "exact_duplicate_label_conflict" for r in rows))
        self.assertTrue(all(r["partition"] is None for r in rows))
        self.assertTrue(any(r["cross_class"] for r in _read_rows(self.output / "v1/review_matches.jsonl")))

    def test_output_cannot_overwrite_existing_version_or_live_inside_source(self):
        self.image(APPLE, "sample.png", "red")
        self.launch()
        manifest = self.output / "v1/manifest.jsonl"
        saved = manifest.read_bytes()
        with self.assertRaises(FileExistsError):
            self.launch()
        self.assertEqual(manifest.read_bytes(), saved)
        with self.assertRaises(ValueError):
            prepare(self.source, self.source, "unsafe", self.leaf_map, self.aliases)
        self.assertFalse((self.source / "unsafe").exists())

    def test_bundled_taxonomy_matches_model_reexport_without_loading_tensorflow(self):
        # Isolate the class import from heavyweight model imports.
        import ast
        from agrisense.model import labels

        model_file = Path(labels.__file__).with_name("model.py")
        tree = ast.parse(model_file.read_text(encoding="utf-8"))
        self.assertTrue(any(
            isinstance(node, ast.ImportFrom)
            and node.module == "agrisense.model.labels"
            and any(alias.name == "PLANT_VILLAGE_CLASSES" for alias in node.names)
            for node in tree.body
        ))
        self.assertEqual(len(PLANT_VILLAGE_CLASSES), 38)
        self.assertEqual(len(set(PLANT_VILLAGE_CLASSES)), 38)
        self.assertEqual(PLANT_VILLAGE_CLASSES[0], APPLE)
        self.assertEqual(PLANT_VILLAGE_CLASSES[-1], "Tomato___healthy")


class GroupingTests(unittest.TestCase):
    @staticmethod
    def record(label, name, fingerprint, leaf=None):
        return ImageRecord(f"{label}/{name}", label, PLANT_VILLAGE_CLASSES.index(label),
                           leaf_id=leaf, perceptual_hash=fingerprint, color_mean=(10, 10, 10))

    def test_visual_candidate_links_partition_but_never_verifies_identity(self):
        a = self.record(APPLE, "a.png", 0, f"{APPLE}:::1")
        b = self.record(POTATO, "different.png", 1)
        matches = []
        records = [a, b]
        groups, counts = group_images(records, matches.append)
        assign_partitions(records, groups, seed=42)

        self.assertEqual(matches[0]["kind"], "candidate_review")
        self.assertEqual(counts["cross_class_review_matches"], 1)
        self.assertEqual(a.split_group_id, b.split_group_id)
        self.assertEqual(b.grouping_review_status, "candidate_only")
        self.assertIsNone(b.confirmed_group_id)
        self.assertEqual({a.partition, b.partition}, {"train"})

    def test_repeat_confirmation_requires_explicit_copy_name_and_visual_match(self):
        a = self.record(APPLE, "leaf.png", 0, f"{APPLE}:::1")
        b = self.record(APPLE, "leaf copy 2.png", 3)
        matches = []
        group_images([a, b], matches.append)
        self.assertEqual(matches[0]["kind"], "confirmed_repeat_capture")
        self.assertEqual(a.confirmed_group_id, b.confirmed_group_id)
        self.assertEqual(b.grouping_review_status, "verified_leaf")

        far = self.record(APPLE, "leaf copy 3.png", 0xffff)
        matches.clear()
        group_images([self.record(APPLE, "leaf.png", 0), far], matches.append)
        self.assertFalse(matches)
        self.assertEqual(far.grouping_review_status, "unresolved")

    def test_alias_and_ambiguous_metadata_are_handled_explicitly(self):
        record = self.record(APPLE, "UUID___leaf.JPG", 0)
        assign_leaf_identity(record, {"leaf": ["Old label:::2"]}, {
            "Old label": {"class_name": APPLE, "evidence": "Verified test fixture."},
        })
        self.assertEqual(record.leaf_id, f"{APPLE}:::2")
        self.assertEqual(record.leaf_metadata_status, "reviewed_alias")
        ambiguous = self.record(APPLE, "ambiguous.png", 0)
        assign_leaf_identity(ambiguous, {"ambiguous": [f"{APPLE}:::1", f"{APPLE}:::2"]}, {})
        self.assertIsNone(ambiguous.leaf_id)
        self.assertEqual(ambiguous.leaf_metadata_status, "ambiguous")


if __name__ == "__main__":
    unittest.main()
