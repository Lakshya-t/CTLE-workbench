# Schematic CTLE handoff

The handoff covers the reproducible SKY130A schematic reconstruction of the 5 Gb/s NRZ CTLE. Start with the pinned setup, technical report, and live demo. The demo runs the nominal v1 bridge and the historical adverse case. The completed deterministic sweep uses the revised v2 bridge with 1.30 V input common mode. [Setup](installation.md) · [Technical report](report.md) · [Live demo](demonstration.md)

| Closeout item | Evidence |
| --- | --- |
| Simulator and model authentication | Pinned Ngspice 44.2 and official SKY130A include closure, with ideal RC and transistor references. [Provenance](pdk-provenance.md) |
| Revised direct-drive CTLE | All 45 OP/AC corners and 180 direct-drive analyses independently verified. Minimum tone reserve was 73.863 mV against a 50 mV guard. [Sweep](full-stress-checkpoints.md) |
| Receiver behavior | Two nominal passive channels, recursive behavioral DFE and a frozen held-out pulse-model replay. [Receiver results](heldout-receiver-results.md) |
| Optimizer comparison | Five conventional methods and matched trained/untrained PPO pilots, with all measured search, validation and training costs preserved. [Conventional](bias-pilot-results.md) · [PPO](ppo-pilot-results.md) |
| Evidence and demo | Authenticated positive and adverse schematic runs, independently audited raw data, and per-run manifests. [Evidence index](evidence/README.md) · [Verification map](verification.md) |

Run the archive replay from the repository root after installing the pinned Python dependencies. This checks the restored five process archives against the retained independent replay.

```sh
PYTHON=.venv/bin/python scripts/replay-direct-drive.sh
```

Run the live demo with the pinned executable and PDK to produce fresh netlists, logs, raw data and a browser-readable report. The workflow also runs the live demo on the official PDK and retains its evidence. [Workflow](../.github/workflows/verification.yml)

The broader research program retains the multi-seed equal-total-cost optimizer comparison, linked receiver coverage across PVT, and global Monte Carlo at the canonical geometry. Layout and silicon are outside this schematic handoff. MIT remains a proposal pending contributor authorization. [Progress](https://github.com/Lakshya-t/instaEquilizer/blob/58fff9e6e8a6060289eb148be084f717fc86809a/PROGRESS.md) · [Rights](../THIRD_PARTY_NOTICES.md)

## Clean-checkout verification

At clean source `554693e`, 124 tests and three archive-integrity tests passed. The fresh RC reference reproduced the 159.161 MHz cutoff. The authenticated TT device gate sweep verified all 151 samples. The demo completed with a valid nominal operating point, valid AC and transient measurements, and the expected physical rejection of the historical design. The six fresh analyses and their logs are preserved in the closeout archive. [Archive](evidence/closeout-554693e.zip) · [SHA-256 index](evidence/closeout-554693e-index.json)
