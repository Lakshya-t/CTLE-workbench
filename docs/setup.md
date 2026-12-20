# Run and inspect the demo

The [browser demo](https://lakshya-t.github.io/instaEquilizer/) runs entirely in the browser. Select **Apply settings** to recalculate a small-signal prediction with fixed nominal transistor parameters. The reference plots and operating-condition selector use committed Ngspice outputs and replay data.

## Open an offline copy

From the project root, build the same viewer with Python 3.11 or later. The viewer build uses the standard library and works from a checkout or source archive.

```sh
python3 scripts/build-demo.py
```

Open `results/project-demo/index.html` and keep the generated files together. The builder checks the nominal archive digest and the exact 45-condition grid before copying the viewer.

## Run new simulations

Follow the Linux package and pinned-tool commands in the [README](../README.md). The bundled installer verifies the Ngspice package and model archives against pinned digests. You can also supply existing compatible paths.

```sh
NGSPICE_EXE=/absolute/path/to/ngspice \
SKY130_PDK_ROOT=/absolute/path/to/sky130A \
scripts/run-demo.sh
```

The script runs the nominal bridge operating point, differential AC sweep, 2.5 GHz transient, and original-circuit operating point. It prints the evidence path, run identifiers, and archive digest. The nominal operating point and tone must clear the physical checks. The original circuit must reproduce the expected bias failure. Open the new report in `results/demo-runs/` to inspect the plots and follow the links to the netlists, output tables, and manifests.

## Replay the complete sweep

The numerical checks use pinned wheels for x86-64 Linux and CPython 3.12. This replay recalculates metrics from the archived raw output.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install --only-binary=:all: --require-hashes \
  -r ctle/requirements-linux-cp312.lock
PYTHON=.venv/bin/python scripts/replay-direct-drive.sh
```

[Simulator and model checks](../ctle/verification.md) · [Pinned device model files](../ctle/pdk-provenance.md)
