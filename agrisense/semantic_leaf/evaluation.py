"""Summarize custodian-scored observations. Undefined rates remain null."""
from collections import Counter, defaultdict
from statistics import mean

from agrisense.model.labels import PLANT_VILLAGE_CLASSES


def ratio(num, den):
    return num / den if den else None


def summarize(rows):
    sem = defaultdict(Counter)
    disease = defaultdict(Counter)
    top3 = []
    ranks = []
    brier = []
    bins = defaultdict(list)
    missing_disease = 0
    admissions = errors = forwarded_negatives = 0
    statuses = Counter()
    for row in rows:
        ref, decision = row["reference"], row["semantic"]
        if ref not in {"leaf", "non_leaf", "ambiguous", "unusable"} or decision not in {"leaf", "non_leaf", "uncertain", "invalid_image"}:
            raise ValueError("Unknown semantic reference or decision")
        sem[ref][decision] += 1
        statuses[row["status"]] += 1
        if ref in {"leaf", "non_leaf"} and row["leaf_score"] is not None:
            score = row["leaf_score"]
            if not 0 <= score <= 1:
                raise ValueError("Invalid calibration score")
            brier.append((score - int(ref == "leaf"))**2)
            bins[min(int(score * 10), 9)].append((score, int(ref == "leaf")))
        forwarded_negatives += bool(row["forwarded"] and ref == "non_leaf")
        truth = row["disease_reference"]
        if truth is not None:
            if ref != "leaf" or truth not in PLANT_VILLAGE_CLASSES:
                raise ValueError("Disease reference requires an eligible genuine leaf")
            # Independent disease-only pass includes leaves rejected by the semantic chain.
            ranked = row["disease_top3"]
            if row["status"] == "success":
                admissions += 1
                errors += row["chain_prediction"] != truth
            if ranked is None:
                missing_disease += 1
                ranks.append(False)
                top3.append(False)
                disease[truth]["unavailable"] += 1
                continue
            if len(set(ranked)) != 3 or any(c not in PLANT_VILLAGE_CLASSES for c in ranked):
                raise ValueError("Expected three distinct taxonomy labels")
            disease[truth][ranked[0]] += 1
            ranks.append(ranked[0] == truth)
            top3.append(truth in ranked)
    tp, fp = sem["leaf"]["leaf"], sem["non_leaf"]["leaf"]
    leaves, negatives = sum(sem["leaf"].values()), sum(sem["non_leaf"].values())
    classes = {}
    for label, counts in disease.items():
        hits = counts[label]
        predicted = sum(col[label] for col in disease.values())
        classes[label] = dict(support=sum(counts.values()), precision=ratio(hits, predicted),
                              recall=hits/sum(counts.values()), f1=2*hits/(sum(counts.values())+predicted))
    return dict(count=len(rows), semantic_matrix=dict(sem), statuses=dict(statuses), disease_matrix=dict(disease),
                precision=ratio(tp,tp+fp), recall=ratio(tp,leaves), f1=ratio(2*tp,tp+fp+leaves),
                false_accept=ratio(fp,negatives), hard_false_reject=ratio(sem["leaf"]["non_leaf"],leaves),
                genuine_non_admission=ratio(leaves-tp,leaves), brier=mean(brier) if brier else None,
                calibration_count=len(brier), abstention=ratio(sum(c["uncertain"] for c in sem.values()),len(rows)),
                calibration_bins={k: dict(count=len(v), mean_score=mean(x[0] for x in v),
                                          observed_leaf_rate=mean(x[1] for x in v)) for k, v in bins.items()},
                disease_unavailable=missing_disease,
                unrelated_forwarded=ratio(forwarded_negatives,negatives), chain_error=ratio(errors,admissions),
                chain_non_success=ratio(len(rows)-statuses["success"],len(rows)),
                top1=mean(ranks) if ranks else None, top3=mean(top3) if top3 else None, per_class=classes,
                macro={key: mean(c[key] or 0 for c in classes.values()) if classes else None
                       for key in ("precision", "recall", "f1")})


def grouped(rows):
    reports = {"overall": summarize(rows)}
    for key in ("crop", "site", "category", "conditions", "session", "device"):
        subsets = defaultdict(list)
        for row in rows:
            values = row[key] if key == "conditions" else [row.get(key, "unrecorded")]
            for value in set(values):
                subsets[value].append(row)
        reports[key] = {name: summarize(group) for name, group in subsets.items()}
    return reports
