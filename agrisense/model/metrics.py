"""Streaming 38-output classification and abstention statistics."""

import numpy as np

from agrisense.model.labels import PLANT_VILLAGE_CLASSES

CLASS_COUNT = len(PLANT_VILLAGE_CLASSES)
CONFIDENCE_GRID = (0.0, 0.40, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95)
MARGIN_GRID = (0.0, 0.02, 0.04, 0.08, 0.12, 0.20)
MIN_VALIDATION_COVERAGE = 0.70


class Evaluation:
    def __init__(self):
        self.confusion = np.zeros((CLASS_COUNT, CLASS_COUNT), dtype=np.int64)
        self.groups = [set() for _ in PLANT_VILLAGE_CLASSES]
        self.top3_correct = 0
        self.loss_sum = 0.0
        # Only three scalar summaries per image, never images or probability matrices.
        self.scores = []

    def update(self, labels, probabilities, groups) -> None:
        labels = np.asarray(labels)
        scores = np.asarray(probabilities)
        if (labels.ndim != 1 or labels.dtype.kind not in "iu" or np.any(labels < 0)
                or np.any(labels >= CLASS_COUNT) or len(groups) != len(labels)):
            raise ValueError("Invalid evaluation labels or group support.")
        if (scores.shape != (len(labels), CLASS_COUNT) or not np.isfinite(scores).all()
                or np.any(scores < 0) or not np.allclose(scores.sum(axis=1), 1.0, atol=1e-4)):
            raise ValueError("Expected 38 finite softmax scores for each image.")

        ranked = np.argsort(-scores, axis=1, kind="stable")[:, :3]
        predicted = ranked[:, 0]
        np.add.at(self.confusion, (labels, predicted), 1)
        self.top3_correct += int(np.sum(np.any(ranked == labels[:, None], axis=1)))
        rows = np.arange(len(labels))
        self.loss_sum -= float(np.log(np.clip(scores[rows, labels].astype(np.float64), 1e-7, 1.0)).sum())
        best = scores[rows, predicted]
        margin = best - scores[rows, ranked[:, 1]]
        self.scores.extend(zip(best.tolist(), margin.tolist(), (predicted == labels).tolist()))
        for label, group in zip(labels, groups):
            if group:
                self.groups[label].add(str(group))

    def report(self) -> dict:
        support = self.confusion.sum(axis=1)
        predicted = self.confusion.sum(axis=0)
        hits = self.confusion.diagonal()
        total = int(support.sum())
        if not total:
            raise ValueError("No evaluation samples were streamed.")
        per_class = {}
        validated = []
        for index, name in enumerate(PLANT_VILLAGE_CLASSES):
            count = int(support[index])
            row = {
                "class_index": index, "status": "validated" if count else "unvalidated",
                "image_support": count, "verified_group_support": len(self.groups[index]),
                "predicted_images": int(predicted[index]),
                "precision": None, "recall": None, "f1": None,
            }
            if count:
                precision = float(hits[index] / predicted[index]) if predicted[index] else 0.0
                recall = float(hits[index] / count)
                row.update(precision=precision, recall=recall,
                           f1=2 * precision * recall / (precision + recall) if precision + recall else 0.0)
                validated.append(row)
            per_class[name] = row

        return {
            "image_support": total,
            "verified_group_support": len(set().union(*self.groups)),
            "validated_classes": len(validated),
            "accuracy": float(hits.sum() / total),
            "macro_precision": float(np.mean([row["precision"] for row in validated])),
            "macro_recall": float(np.mean([row["recall"] for row in validated])),
            "macro_f1": float(np.mean([row["f1"] for row in validated])),
            "weighted_f1": sum(row["f1"] * row["image_support"] for row in validated) / total,
            "top3_accuracy": self.top3_correct / total,
            "loss": self.loss_sum / total,
            "per_class": per_class,
            "confusion_matrix": self.confusion.tolist(),
            "confusion_class_names_by_index": list(PLANT_VILLAGE_CLASSES),
        }

    def abstention(self, confidence: float, margin: float) -> dict:
        if not self.scores or not 0 <= confidence <= 1 or not 0 <= margin <= 1:
            raise ValueError("Abstention requires samples and cutoffs between zero and one.")
        scores = np.asarray(self.scores, dtype=np.float64)
        accepted = (scores[:, 0] >= confidence) & (scores[:, 1] >= margin)
        count = int(accepted.sum())
        return {
            "confidence_threshold": confidence, "top_two_margin": margin,
            "images": len(scores), "accepted_images": count, "coverage": count / len(scores),
            "accepted_accuracy": float(scores[accepted, 2].mean()) if count else None,
        }


def select_validation_thresholds(validation: Evaluation) -> dict:
    candidates = [
        validation.abstention(confidence, margin)
        for confidence in CONFIDENCE_GRID for margin in MARGIN_GRID
    ]
    eligible = [item for item in candidates if item["coverage"] >= MIN_VALIDATION_COVERAGE]
    selected = max(eligible, key=lambda item: (
        item["accepted_accuracy"], item["coverage"],
        -item["confidence_threshold"], -item["top_two_margin"],
    ))
    return {
        "source_partition": "validation",
        "minimum_coverage": MIN_VALIDATION_COVERAGE,
        "selected": selected,
        "candidates": candidates,
        "note": "Softmax scores and score margins are not calibrated probabilities.",
    }


def stream_evaluation(model, dataset, *, guard=None) -> Evaluation:
    evaluation = Evaluation()
    for images, labels, groups in dataset:
        if guard is not None:
            guard()
        probabilities = model(images, training=False)
        evaluation.update(labels.numpy(), np.asarray(probabilities),
                          [group.decode("utf-8") for group in groups.numpy()])
    return evaluation
