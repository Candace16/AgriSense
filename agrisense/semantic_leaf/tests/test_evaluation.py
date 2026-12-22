from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.semantic_leaf.evaluation import grouped


def test_empty_and_abstaining_denominators():
    assert grouped([])["overall"]["false_accept"] is None
    labels = PLANT_VILLAGE_CLASSES[:3]
    row = dict(reference="leaf", semantic="uncertain", crop="fixture", site="fixture", session="fixture",
               category="fixture", conditions=["normal"], leaf_score=.5, forwarded=False,
               status="uncertain", disease_reference=labels[0], disease_top3=labels)
    neg = dict(row, reference="non_leaf", semantic="leaf", leaf_score=.9, forwarded=True,
               disease_reference=None, status="crop_mismatch")
    result = grouped([row, neg])
    s = result["overall"]
    assert s["recall"] == 0 and s["false_accept"] == 1 and s["abstention"] == .5
    assert s["unrelated_forwarded"] == 1 and s["top1"] == 1 and s["chain_error"] is None
    assert result["conditions"]["normal"]["count"] == 2
    failed = grouped([dict(row, disease_top3=None)])["overall"]
    assert failed["disease_unavailable"] == 1 and failed["top1"] == 0
