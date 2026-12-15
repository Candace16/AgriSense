# PlantVillage targeted leaf identity review

This review covers the eight classes without verified held-out groups in color v1. V1 and the color source tree were treated as read-only. The candidate stays within the same 38-class taxonomy and uses seed 42.

## Evidence and limits

The original and archived Tomato workbook are byte-identical. Its **Target Spot Bacteria** sheet agrees with both bundled CSV exports and every corresponding identity in the original leaf map. The workbook uses the prefix `Com.G_FL`, while the local color filenames use `Com.G_TgS_FL`. Restricting the alias to Tomato Target Spot and preserving the exact four-digit capture number gives a unique match for all 1,404 images. It recovers 351 existing workbook leaf IDs, each with four photos. No label changed.

The workbook uses cached formula cells for 1,400 of the 1,404 IDs. Two contact sheets show 12 sampled groups and six sampled boundaries. Matching leaf outlines, venation, and markings under changing illumination support the grouping in these examples. This sample does not independently verify every group or whether different leaves came from the same plant. The per-image evidence file retains the v1 file and pixel hashes, both filename keys, and the workbook identity.

The other seven classes have no class-consistent leaf identities in the reviewed metadata. Neither the loose nor archived workbooks contain a Corn or Squash sheet, a Grape healthy sheet, or a Tomato mosaic virus sheet. For the classes with repeated capture names, matching names support review of possible copy families, but different names cannot establish independent leaves. Samples from the Corn family illustrate both useful visual corroboration and ambiguous changes in crop or view.

The legacy SVM split maps do not supply leaf IDs. They share 86 recovered Target Spot leaf IDs between their train and test lists. Their train and test lists also share six normalized Corn gray leaf spot names, 48 Corn healthy names, and six Corn northern leaf blight names. These legacy split labels were not used as evidence of independent specimens.

## Reproduce

From the workspace root, use the Pillow-only environment in the [preparation guide](PLANTVILLAGE_PREPARATION.md). Use new version names for reruns.

~~~powershell
& "$prepEnv\Scripts\python.exe" -B -m unittest discover -s agrisense/data/tests -v
& "$prepEnv\Scripts\python.exe" -B -m agrisense.data.review_leaf_identity --output agrisense/data/prepared/plantvillage/leaf-identity-review-v2-repro
& "$prepEnv\Scripts\python.exe" -B -m agrisense.data.review_leaf_identity --output agrisense/data/prepared/plantvillage/leaf-identity-review-v2-repro --contact-sheets-only
& "$prepEnv\Scripts\python.exe" -B -m agrisense.data.prepare --version plantvillage-color-v2-repro --seed 42 --leaf-map agrisense/data/prepared/plantvillage/leaf-identity-review-v2-repro/reviewed_leaf_map.json
Get-FileHash agrisense/data/prepared/plantvillage/plantvillage-color-v2/manifest.jsonl
Get-FileHash agrisense/data/prepared/plantvillage/plantvillage-color-v2-repro/manifest.jsonl
~~~

The optional contact-sheet command only creates local review images. The canonical preparation command still decodes the RGB corpus and repeats global duplicate and perceptual group checks. No training was performed.

## Candidate split

The candidate has 54284 included images and 21 exact-copy exclusions. Validation and test cover 31 of 38 classes.

| Partition | All images | Review-adjusted verified groups | Target Spot images | Target Spot leaf groups |
|---|---:|---:|---:|---:|
| train | 38830 | 5107 | 964 | 241 |
| validation | 7725 | 1419 | 220 | 55 |
| test | 7729 | 1418 | 220 | 55 |

The other seven reviewed classes remain train-only. The [candidate audit](../data/prepared/plantvillage/plantvillage-color-v2/audit.json) contains per-class counts and all held-out support flags. The [review evidence](../data/prepared/plantvillage/leaf-identity-review-v2/review.json) records the recovered identities and unresolved cases. The candidate supports a 31-class PlantVillage holdout evaluation. It does not establish performance for the seven training-only classes or external field performance.

## Verification outcome

All 13 dataset tests passed. Two full runs produced identical hashes for all four candidate outputs. The independent [verification report](../data/prepared/plantvillage/leaf-identity-review-v2/verification.json) records matching source path, dimensions, class index, file hash, and decoded-pixel hash for all 54,305 v1 and v2 rows. All four original v1 artifact checksums still match. The check found zero cross-partition violations for hashes, confirmed groups, leaf IDs, or recorded review pairs.

V2 recomputes membership with the recovered evidence. Use it as a complete split instead of combining partitions across versions. The v2 manifest SHA-256 is `90efe911a31226a0e226f60a0b096c9367b984a088b31268f69ebc50df0aa634`.
