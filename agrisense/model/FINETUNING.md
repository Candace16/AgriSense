# AgriSense fine-tuning

The Windows CPU entry point checks the approved epoch-five checkpoint, frozen v2
manifest, pretrained-weight provenance, and the 38-class order. It uses float32,
batch size 8, seed 42, and a fresh Adam optimizer at 1e-5. The upper 30
weight-bearing MobileNetV2 layers are trainable. Backbone BatchNormalization
stays frozen, and the backbone call uses inference mode. The classifier head
retains its saved configuration.

From the repository root, use the existing isolated Python environment to
inspect the configuration and layer selection without opening dataset images:

    .\.venv-training\Scripts\python.exe -B -m agrisense.model.finetune inspect

After explicit training approval, the initial one-epoch command is:

    .\.venv-training\Scripts\python.exe -B -m agrisense.model.finetune train --epochs 1 --run-dir runs/plantvillage-color-v2/mobilenetv2-160-seed42-finetune-r001

Choose a new run directory for each launch. Launch requires at least 3 GiB
available physical RAM at each startup check. The monitor samples every two
seconds. Three consecutive readings below 768 MiB latch a stop, which the
batch and validation guards honor at the next safe boundary. Low disk space,
low Windows commit headroom, and failed monitoring also stop the run.

Completed epoch bundles contain a compiled Keras archive with Adam state,
validation metrics, and a state file with the model hash, optimizer iteration,
current and next epoch seeds, and final dropout generator state. A bundle is
published only after all files have been written to its staging directory.
Following an interruption, an incomplete staging directory is not a published
checkpoint. There is no automatic continuation of a previous fine-tuning run.

Epoch seeds are derived from seed 42 and the one-based fine-tuning epoch.
Shuffle, augmentation, and dropout receive separate seeds. Each epoch rebuilds
its training data stream and resets the dropout generator. Validation uses the
unaugmented frozen v2 membership for monitoring and model selection within the
fine-tuned stage.

This is a new optimization trajectory. Changing batch size changes which
images share an optimizer update. Epoch-boundary metadata does not serialize
the position of an in-flight data iterator or prefetched batches. Exact
bitwise reproducibility across launches, runtimes, or devices has not been
verified.
