"""Tests for the narrow Target Spot identity reconciliation."""

import unittest

from agrisense.data.review_leaf_identity import TARGET, _read_csv, reconcile


def row(name, class_name=TARGET):
    return {"class_name": class_name, "source_path": f"{class_name}/{name}",
            "validation_status": "valid", "file_sha256": "file", "pixel_sha256": "pixel"}


class LeafIdentityReviewTests(unittest.TestCase):
    def test_exact_class_scoped_bijection_preserves_original_metadata(self):
        original = {"com.g_fl 0004": [f"{TARGET}:::1.0"]}
        selected = [row("uuid___Com.G_TgS_FL 0004.JPG")]
        merged, evidence = reconcile(selected, original, {"com.g_fl 0004": 1})
        self.assertEqual(original, {"com.g_fl 0004": [f"{TARGET}:::1.0"]})
        self.assertEqual(merged["com.g_tgs_fl 0004"], [f"{TARGET}:::1.0"])
        self.assertEqual(evidence[0]["confidence"], "high_within_bundled_metadata")
        self.assertEqual(evidence[0]["source_path"], selected[0]["source_path"])

    def test_rejects_partial_ambiguous_and_wrong_class_joins(self):
        original = {"com.g_fl 0004": [f"{TARGET}:::1.0"]}
        selected = [row("x___Com.G_TgS_FL 0004.JPG")]
        for rows, lookup, identities in (
            (selected, original, {"com.g_fl 0004": 1, "com.g_fl 0005": 2}),
            (selected + [row("y___Com.G_TgS_FL 0004.JPG")], original, {"com.g_fl 0004": 1}),
            ([row("x___Com.G_TgS_FL 0004.JPG", "Apple___healthy")], original, {"com.g_fl 0004": 1}),
            (selected, {"com.g_fl 0004": [f"{TARGET}:::2.0"]}, {"com.g_fl 0004": 1}),
            (selected, {**original, "com.g_tgs_fl 0004": ["collision"]}, {"com.g_fl 0004": 1}),
        ):
            with self.subTest(rows=rows, lookup=lookup):
                with self.assertRaises(ValueError):
                    reconcile(rows, lookup, identities)

    def test_rejects_duplicate_or_malformed_metadata(self):
        for csv in (
            b'"File Name","Leaf #"\n"Com.G_FL 0004.JPG","1.0"\n"Com.G_FL 0004.JPG","2.0"\n',
            b'"File Name","Leaf #"\n"Other 0004.JPG","1.0"\n',
        ):
            with self.assertRaises(ValueError):
                _read_csv(csv)

    def test_comparison_is_independent_of_input_order(self):
        original = {
            "com.g_fl 0010": [f"{TARGET}:::1.0"],
            "com.g_fl 0011": [f"{TARGET}:::2.0"],
        }
        rows = [row(f"x___Com.G_TgS_FL {i}.JPG") for i in ("0010", "0011")]
        leaf_ids = {"com.g_fl 0010": 1, "com.g_fl 0011": 2}
        self.assertEqual(reconcile(rows, original, leaf_ids), reconcile(rows[::-1], original, leaf_ids))


if __name__ == "__main__":
    unittest.main()
