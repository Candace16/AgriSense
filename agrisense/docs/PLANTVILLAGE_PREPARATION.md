# PlantVillage color split preparation

This workflow produces versioned manifests for the existing 38-class PlantVillage RGB corpus. It reads each source file in place, writes no image copies, downloads no datasets, and performs no model training. The ordered taxonomy is shared with the existing model through `agrisense/model/labels.py`.

## Reproduce on Windows

From the workspace root in PowerShell, use a separate Python environment. Preparation requires Pillow only. The training environment is independent.

~~~powershell
$prepEnv = Join-Path $env:TEMP "agrisense-plantvillage-prep-v1"
python -m venv $prepEnv
& "$prepEnv\Scripts\python.exe" -m pip install -r agrisense/data/requirements-preparation.txt
& "$prepEnv\Scripts\python.exe" -B -m unittest discover -s agrisense/data/tests -v
& "$prepEnv\Scripts\python.exe" -B -m agrisense.data.prepare --version plantvillage-color-v1 --seed 42
~~~

The final command assumes that the version directory does not exist. To reproduce an already generated split, change only the version name, for example to `plantvillage-color-v1-repro`. Compare the two manifest checksums.

~~~powershell
Get-FileHash agrisense/data/prepared/plantvillage/plantvillage-color-v1/manifest.jsonl
Get-FileHash agrisense/data/prepared/plantvillage/plantvillage-color-v1-repro/manifest.jsonl
~~~

`python -B -m agrisense.ml.scripts.prepare_plantvillage --version <new-version> --seed 42` is a compatibility entry point with the same defaults and behavior. The version argument is required. `--source` (or its legacy alias `--plantvillage_dir`) sets the local color root. `--output-root` sets the parent for version directories. The previous PlantDoc copy step is outside this color baseline, and the command has no download option. The existing training scripts still expect image folders. Training integration with this manifest belongs to a later step.

## Outputs

Each completed version under `agrisense/data/prepared/plantvillage/` contains:

| File | Contents |
|---|---|
| `manifest.jsonl` | One row per supported source file, including exclusions. Source paths are relative to the color root. Selected rows have a `partition`; excluded rows have a reason and no partition. |
| `class_labels.json` | Class names in the model output order. |
| `review_matches.jsonl` | Cross-label exact conflicts, perceptual review candidates, and confirmed filename-corroborated repeat matches. Pair records include both source paths and the perceptual distance when applicable. |
| `audit.json` | Counts, per-class split support, metadata fingerprints, verification policy, and manifest SHA-256. The audit is written last, so a directory without it is incomplete. Pick a new version for a rerun. |

## How to interpret a split

- Byte-identical and decoded RGB-identical files share a confirmed component. The pipeline retains one representative for a same-class group and excludes all members of a cross-class exact conflict.
- Class-consistent leaf IDs and the reviewed Apple alias can establish verified identity. Explicit copy-filename evidence combined with a close visual match can establish a repeat relationship. Conflicts remain visible.
- The global perceptual search uses a horizontal and vertical difference hash plus a mean-color check. Visual-only pairs are co-located as a precaution and remain pending review. A `split_group_id` identifies this co-location component. It does not imply that all of its members show the same leaf.
- Groups containing any unresolved or conflicting identity are train-only. The allocator targets 70% train, 15% validation, and 15% test while accounting for this constraint. It reports actual counts rather than forcing the requested ratios.
- The audit separates verified identity groups from review-adjusted independent groups. The latter count a co-location component with verified evidence at most once. Each validation and test class with fewer than five such groups is flagged. Five is a reporting threshold, not a statistical adequacy claim.
- Missing metadata and changes in angle, crop, or lighting can hide relationships from the duplicate search. A held-out PlantVillage split does not establish field accuracy.

## Recorded run for `plantvillage-color-v1`

Pillow 12.2.0 decoded all 54,305 images. The output selected 54,284 files and excluded one copy from each of 21 exact duplicate pairs. No exact or perceptual cross-class match was detected by the configured checks. The run confirmed four repeat-capture links and recorded one perceptual-only review link.

| Partition | Images | Share | Review-adjusted verified groups |
|---|---:|---:|---:|
| train | 39,050 | 71.94% | 4,835 |
| validation | 7,620 | 14.04% | 1,379 |
| test | 7,614 | 14.03% | 1,379 |

The 13,180 selected images without verified leaf identity stayed in training. Eight classes have zero validation and test groups. These are the four corn classes, healthy grape, squash powdery mildew, tomato target spot, and tomato mosaic virus. The remaining 30 classes have at least five review-adjusted groups in each held-out partition. The [versioned audit](../data/prepared/plantvillage/plantvillage-color-v1/audit.json) reports per-class counts.

All nine regression tests passed. An independent check streamed the saved manifest and matched the audit checksum, confirmed all 38 class indices, and found no partition crossing for recorded hashes, identities, or review constraints. Manifest SHA-256 `1beeebda47c1d3463acb1e9c97cba6882d91b48c6c77bde44510c19263d8cdd5`.

## Follow-up leaf identity review

See the [targeted review](PLANTVILLAGE_LEAF_IDENTITY_REVIEW.md) for the metadata reconciliation and separate color v2 candidate. Color v1 remains available unchanged.
