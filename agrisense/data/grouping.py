"""Evidence-based grouping and deterministic partition assignment."""

from collections import Counter, defaultdict
from dataclasses import dataclass, field
from hashlib import sha256
from itertools import groupby
from random import Random
import re
from typing import Callable

PARTITIONS = {"train": 0.70, "validation": 0.15, "test": 0.15}
NEAR_DISTANCE = 4
COLOR_DISTANCE = 9
COPY_SUFFIX = re.compile(r"(?:[ _-]+copy(?:[ _-]*\d+)?)+$", re.IGNORECASE)


@dataclass
class ImageRecord:
    source_path: str
    class_name: str
    class_index: int | None
    width: int | None = None
    height: int | None = None
    file_sha256: str | None = None
    pixel_sha256: str | None = None
    validation_status: str = "valid"
    exclusion_reason: str | None = None
    duplicate_status: str = "not_detected"
    duplicate_of: str | None = None
    leaf_id: str | None = None
    leaf_metadata_status: str = "missing"
    confirmed_group_id: str | None = None
    split_group_id: str | None = None
    grouping_methods: set[str] = field(default_factory=set)
    grouping_review_status: str = "unresolved"
    review_match_count: int = 0
    partition: str | None = None
    perceptual_hash: int = field(default=0, repr=False)
    color_mean: tuple[float, ...] = field(default=(), repr=False)


class Components:
    """Disjoint sets with stable numeric roots."""

    def __init__(self, count: int):
        self.parents = list(range(count))

    def root(self, index: int) -> int:
        while self.parents[index] != index:
            self.parents[index] = self.parents[self.parents[index]]
            index = self.parents[index]
        return index

    def join(self, first: int, second: int) -> int:
        a, b = sorted((self.root(first), self.root(second)))
        self.parents[b] = a
        return a

    def groups(self) -> list[list[int]]:
        ordered = sorted(range(len(self.parents)), key=self.root)
        return [list(indices) for _, indices in groupby(ordered, key=self.root)]


def _group_id(prefix: str, records: list[ImageRecord], members: list[int]) -> str:
    paths = "\n".join(records[index].source_path for index in members)
    return f"{prefix}-{sha256(paths.encode()).hexdigest()[:20]}"


def image_key(filename: str) -> str:
    """Remove representation/copy suffixes used in the bundled leaf map."""
    stem = filename.rsplit(".", 1)[0].removesuffix("_final_masked")
    stem = stem.rsplit("___", 1)[-1].strip()
    return COPY_SUFFIX.sub("", stem).strip().casefold()


def assign_leaf_identity(record: ImageRecord, leaf_map: dict, aliases: dict) -> None:
    key = image_key(record.source_path.rsplit("/", 1)[-1])
    proposals = leaf_map.get(key, ())
    matching = set()
    for proposal in proposals:
        label, _, identifier = proposal.partition(":::")
        canonical = aliases.get(label, {}).get("class_name", label)
        if canonical == record.class_name and identifier:
            matching.add((canonical, identifier, label != canonical))
    ids = {(label, identifier) for label, identifier, _ in matching}
    if len(ids) == 1:
        label, identifier = ids.pop()
        record.leaf_id = f"{label}:::{identifier}"
        aliased = any(using_alias for _, _, using_alias in matching)
        record.leaf_metadata_status = "reviewed_alias" if aliased else "matched"
        record.grouping_methods.add("leaf_metadata_alias" if aliased else "leaf_metadata")
    elif proposals:
        record.leaf_metadata_status = "ambiguous" if ids else "class_mismatch"


def _link_equal(records: list[ImageRecord], components: Components, attribute: str) -> None:
    first = {}
    for index, record in enumerate(records):
        value = getattr(record, attribute)
        if not value:
            continue
        if value in first:
            other = first[value]
            components.join(index, other)
            record.grouping_methods.add(attribute)
            records[other].grouping_methods.add(attribute)
        else:
            first[value] = index


def _stamp_exact_duplicates(records: list[ImageRecord], exact: Components) -> None:
    for members in exact.groups():
        if len(members) == 1:
            continue
        if len({records[index].class_name for index in members}) > 1:
            for index in members:
                records[index].duplicate_status = "cross_class_conflict"
                records[index].exclusion_reason = "exact_duplicate_label_conflict"
            continue

        # Retain a labeled representative with a metadata identity when available.
        chosen = min(members, key=lambda index: (not records[index].leaf_id, records[index].source_path))
        records[chosen].duplicate_status = "representative"
        for index in members:
            if index != chosen:
                records[index].duplicate_status = "excluded_exact"
                records[index].duplicate_of = records[chosen].source_path
                records[index].exclusion_reason = "exact_duplicate"


def _near_pairs(records: list[ImageRecord]):
    # Five disjoint bands cover 128 bits. A pair within four bit changes shares at least one band.
    bands = [(offset, min(26, 128 - offset)) for offset in range(0, 128, 26)]
    buckets = defaultdict(list)
    for index, image in enumerate(records):
        keys = [
            (offset, (image.perceptual_hash >> offset) & ((1 << width) - 1))
            for offset, width in bands
        ]
        earlier = {other for key in keys for other in buckets[key]}
        for other in sorted(earlier):
            distance = (image.perceptual_hash ^ records[other].perceptual_hash).bit_count()
            if distance > NEAR_DISTANCE:
                continue
            if any(abs(a - b) > COLOR_DISTANCE for a, b in zip(image.color_mean, records[other].color_mean)):
                continue
            yield other, index, distance
        for key in keys:
            buckets[key].append(index)


def _copy_evidence(first: ImageRecord, second: ImageRecord) -> bool:
    names = [record.source_path.rsplit("/", 1)[-1] for record in (first, second)]
    return (
        first.class_name == second.class_name
        and image_key(names[0]) == image_key(names[1])
        and any(COPY_SUFFIX.search(name.rsplit(".", 1)[0]) for name in names)
    )


def group_images(records: list[ImageRecord], emit_match: Callable[[dict], None]) -> tuple[list[list[int]], Counter]:
    """Keep review matches together without converting visual similarity into leaf identity."""
    exact = Components(len(records))
    _link_equal(records, exact, "file_sha256")
    _link_equal(records, exact, "pixel_sha256")
    _stamp_exact_duplicates(records, exact)

    confirmed = Components(len(records))
    split = Components(len(records))
    for group in exact.groups():
        for index in group[1:]:
            confirmed.join(group[0], index)
            split.join(group[0], index)
            if records[index].class_name != records[group[0]].class_name:
                emit_match({"first": records[group[0]].source_path, "second": records[index].source_path,
                            "kind": "exact_label_conflict", "cross_class": True, "distance": None})

    _link_equal(records, confirmed, "leaf_id")
    leaf_ids = defaultdict(set)
    for group in confirmed.groups():
        for index in group[1:]:
            split.join(group[0], index)
        leaf_ids[confirmed.root(group[0])].update(records[index].leaf_id for index in group if records[index].leaf_id)

    counts = Counter()
    for first, second, distance in _near_pairs(records):
        a, b = confirmed.root(first), confirmed.root(second)
        if a == b:
            continue

        left, right = records[first], records[second]
        cross_class = left.class_name != right.class_name
        evidence = leaf_ids[a] | leaf_ids[b]
        if len(evidence) <= 1 and _copy_evidence(left, right):
            root = confirmed.join(a, b)
            leaf_ids[root] = evidence
            left.grouping_methods.add("copy_name_and_visual_match")
            right.grouping_methods.add("copy_name_and_visual_match")
            counts["confirmed_repeat_matches"] += 1
            kind = "confirmed_repeat_capture"
        else:
            left.grouping_methods.add("perceptual_review")
            right.grouping_methods.add("perceptual_review")
            left.review_match_count += 1
            right.review_match_count += 1
            counts["review_matches"] += 1
            counts["cross_class_review_matches"] += int(cross_class)
            kind = "candidate_review"
        split.join(first, second)
        emit_match({"first": left.source_path, "second": right.source_path, "kind": kind,
                    "cross_class": cross_class, "distance": distance})

    for group in confirmed.groups():
        identifier = _group_id("identity", records, group)
        evidence = leaf_ids[confirmed.root(group[0])]
        classes = {records[index].class_name for index in group}
        methods = set().union(*(records[index].grouping_methods for index in group))
        for index in group:
            image = records[index]
            if len(group) > 1 or evidence:
                image.confirmed_group_id = identifier
            image.grouping_methods.update(methods)
            if len(classes) > 1 or len(evidence) > 1:
                image.grouping_review_status = "conflicting_identity"
            elif evidence:
                image.grouping_review_status = "verified_leaf"
            elif "copy_name_and_visual_match" in methods:
                image.grouping_review_status = "confirmed_repeat_without_leaf_id"
            elif len(group) > 1:
                image.grouping_review_status = "exact_match_without_leaf_id"
            elif image.review_match_count:
                image.grouping_review_status = "candidate_only"

    groups = split.groups()
    for group in groups:
        identifier = _group_id("split", records, group)
        for index in group:
            records[index].split_group_id = identifier
    return groups, counts


def assign_partitions(records: list[ImageRecord], groups: list[list[int]], seed: int) -> None:
    rng = Random(seed)
    totals = Counter(r.class_name for r in records if r.exclusion_reason is None)
    assigned = {partition: Counter() for partition in PARTITIONS}
    split_sizes = Counter()
    total_images = sum(totals.values())
    eligible = []

    def allocate(members, histogram, partition):
        for index in members:
            records[index].partition = partition
        assigned[partition].update(histogram)
        split_sizes[partition] += len(members)

    for group in groups:
        selected = [index for index in group if records[index].exclusion_reason is None]
        if not selected:
            continue
        histogram = Counter(records[index].class_name for index in selected)
        if all(records[index].grouping_review_status == "verified_leaf" for index in group):
            eligible.append((selected, histogram, rng.random()))
        else:
            allocate(selected, histogram, "train")

    def penalty(partition, histogram, size):
        ratio = PARTITIONS[partition]
        difference = 0.0
        for label, amount in histogram.items():
            target = totals[label] * ratio
            before = assigned[partition][label] - target
            difference += amount * (2 * before + amount) / max(target, 1)
        target = total_images * ratio
        before = split_sizes[partition] - target
        return difference + size * (2 * before + size) / max(target, 1)

    eligible.sort(key=lambda entry: (-len(entry[0]), entry[2]))
    for selected, histogram, _ in eligible:
        partition = min(PARTITIONS, key=lambda name: penalty(name, histogram, len(selected)))
        allocate(selected, histogram, partition)
