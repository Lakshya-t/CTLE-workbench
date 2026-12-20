# instaEquilizer

Simulator-in-the-loop design and verification of a SKY130A continuous-time linear equalizer (CTLE) for a 5 Gb/s non-return-to-zero (NRZ) link.

**Author** — Lakshya Tambi, BITS Pilani, K. K. Birla Goa Campus

The research reconstruction addresses a specific question. Can a physically biased CTLE provide useful gain near the 2.5 GHz Nyquist frequency while maintaining current-sink headroom across a defined process, voltage and temperature (PVT) grid? The revised bridge circuit cleared the 50 mV sink-reserve criterion in all 45 direct-drive schematic cases. The linked receiver experiments show why the channel matters. At nominal conditions, equalization increased the modeled eye height for the higher-loss channel and reduced it for the lower-loss channel. The 5 Gb/s target is inspired by PCIe Gen2. Compliance, hardware performance and manufacturing yield require separate evidence. [Technical report](research/report.md) · [Schematic handoff](research/handoff.md)

## Run the live demonstration

Use the fresh Linux setup in the [installation guide](research/installation.md) for system dependencies. The commands below run from the repository root on x86-64 Linux with a compatible glibc and Python 3.12. The fetch script installs the pinned Ngspice 44.2 executable and official SKY130A model assets. An existing installation can supply the two paths directly. [Model provenance](research/pdk-provenance.md)

```sh
scripts/fetch-research-tools.sh results/pinned-tools --with-pdk
export NGSPICE_EXE="$PWD/results/pinned-tools/ngspice/usr/bin/ngspice"
export SKY130_PDK_ROOT="$PWD/results/pinned-tools/sky130A"

python3.12 -m research.instaequilizer.demo \
  --ngspice "$NGSPICE_EXE" \
  --pdk-root "$SKY130_PDK_ROOT" \
  --output results/research
```

A successful run prints `expected_outcomes_observed`, the run identifiers and the archive digest. Open `report.html` in the generated `ctle-demo-*` directory. The report links each result to its netlist, raw data, simulator output and manifest. The accompanying ZIP packages the report and run evidence for offline inspection. A missing or invalid result causes a nonzero exit and preserves the available evidence. [Demo documentation](research/demonstration.md) · [Fresh-run evidence archive](research/evidence/closeout-554693e.zip)

The demo executes four new Ngspice analyses. Three exercise the nominal v1 bridge through its operating point, differential AC response and 2.5 GHz transient. The fourth reproduces the historical 1.2 V circuit’s operating point. Its below-ground tail and power-delivering ideal current sink are an expected physical rejection, even though the simulator converges. The 45-corner evidence below belongs to the revised v2 bridge. [Legacy audit](research/audit/README.md) · [Bias revision](research/bias-revision-results.md)

## Circuit and measured results

The reconstructed CTLE is a resistively loaded differential NMOS pair. A parallel resistor–capacitor bridge connects the source nodes, and independently biased MOS current sinks set the branch currents. At low frequency the bridge introduces source degeneration. Its capacitive path reduces degeneration at higher frequency, lifting the gain. The differential half-circuit sees half the bridge impedance. The derivation includes the resulting pole and zero, the model assumptions and the comparison with Ngspice. [Circuit derivation](research/theory.md)

The first 1.8 V bridge was feasible at nominal bias and fell below the sink-reserve threshold at five 125 °C corners. The v2 revision raises the input common mode from 1.20 V to 1.30 V. Its direct-drive test fixture uses ideal passives and a 250 fF load per output drain. The deterministic grid covers TT, SS, FF, SF and FS at supplies of 1.71, 1.80 and 1.89 V and temperatures of 0, 27 and 125 °C. The analysis set comprises 45 independently verified operating-point/AC pairs and 180 additional direct-drive analyses. At each corner, the latter include two transient resolutions for third-harmonic distortion (HD3), an AC noise calibration and a noise sweep. [OP/AC grid](research/bias-grid-results.md) · [Direct-drive protocol and evidence](research/full-stress-checkpoints.md)

| Quantity | Revised v2 result over the 45-corner grid |
| --- | --- |
| Minimum DC device reserve | 92.971 mV |
| Minimum device reserve during tone | 73.863 mV against a 50 mV guard |
| Bias-inclusive DC power | 3.267–4.883 mW |
| CTLE boost relative to gain at 1 MHz | 3.255–4.076 dB |
| Absolute differential gain at 2.5 GHz | +0.920 to +3.230 dB |
| Fine-resolution HD3, 2.5 GHz tone at 100 mV differential input peak | −58.208 to −53.555 dBc |
| Maximum integrated input-referred noise, 100 kHz to 2.5 GHz | 0.344043 mV RMS |

The reserve is the minimum drain–source voltage minus the model’s saturation-voltage indicator across the monitored sinks, input banks and bias reference. Power covers the CTLE core and its bias circuitry. The grid does not include the power of a hardware DFE, extracted parasitics or a finite-impedance channel driver. [Measurement protocol](research/measurement-protocol.md) · [Independent raw-data replay](research/evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-replay.json)

## Research stages

The completed stages below describe the schematic handoff. The acceptance checklist covers the broader research program, including work that extends beyond the verified experiments. [Acceptance criteria](ACCEPTANCE_CRITERIA.md) · [Progress log](PROGRESS.md)

| Stage | Status | Evidence and scope |
| --- | --- | --- |
| Historical audit | Core checks complete | Reconciled the archived corner summaries and reproduced failures in bias feasibility, measurement validity and specification parsing. Historical raw waveforms, decks and model identity are still missing, so the historical pass count remains electrically unverified. [Audit report](AUDIT_REPORT.md) · [Executable audit](research/audit/README.md) |
| Toolchain and model authentication | Verified on the pinned setup | Checked the simulator and official model digests, the required model includes, an analytical RC reference and a fresh TT transistor gate sweep. [Installation](research/installation.md) · [Provenance](research/pdk-provenance.md) |
| CTLE feasibility and measurement | Complete for the registered deterministic direct-drive grid | Derived the bridge response, reproduced the historical adverse operating point and independently replayed the revised v2 results for all 45 corners. [Derivation](research/theory.md) · [Sweep](research/full-stress-checkpoints.md) |
| Automated verification | Implemented and exercised | Known-answer and fault-injection tests cover measurement, provenance and bookkeeping failures. CI also invokes Ngspice and replays raw archived data. [Verification map](research/verification.md) · [Workflow](.github/workflows/research.yml) |
| Linked receiver | Nominal schematic study complete | Two terminated passive channel profiles, short transistor-level NRZ checks, recursive behavioral one-tap DFE and frozen held-out pulse-model replay. [Short transient results](research/linked-receiver-results.md) · [Held-out results](research/heldout-receiver-results.md) |
| Sizing and optimizer benchmarks | Pilot complete | Measured analytical sizing, uniform random search, Latin hypercube sampling, differential evolution, Bayesian optimization and matched trained/untrained PPO. The pilots used two corners and one seed, with separately tracked training, search and validation costs. [Five-method pilot](research/bias-pilot-results.md) · [PPO pilot](research/ppo-pilot-results.md) |
| Statistical device behavior | Scoped probes complete | Reproduced seeded nominal CTLE local mismatch and global-process behavior in a supported paired-device geometry. The pinned global model lacks a valid bin for the canonical 4 µm device configuration. [CTLE local mismatch](research/ctle-mismatch-results.md) · [Statistical model results](research/statistical-results.md) |
| Demo and handoff | Verified | Live nominal and adverse cases produce a portable report and raw evidence. The technical report records the derivation, experiments and inference limits. [Demo](research/demonstration.md) · [Report](research/report.md) · [Literature and bibliography](research/literature.md) |

Two results matter when interpreting the pilots. The extended receiver replay observed zero errors in 131,072 modeled symbols per condition. Its confidence bounds depend on the error-dependence assumption, and the experiment leaves low-BER hardware performance and receiver ranking unresolved. In the PPO study, at 24 cumulative paid analyses before fresh validation, the trained arm selected 4.254 mW and the untrained arm selected 4.109 mW. The trained arm reached 4.069 mW after 40 analyses. This one-seed result leaves comparative sample efficiency open. [Receiver uncertainty](research/heldout-receiver-results.md) · [Optimizer cost accounting](research/ppo-pilot-results.md)

## Pending research

| Work | What remains |
| --- | --- |
| Independent replication | Re-execute the complete pinned 45-corner simulator cohort on a separate machine and compare the raw metrics and simulator diagnostics. The archive replay independently checks the retained observations and CI reruns the critical reference and demo cases. |
| Optimizer comparison | Preregister multiple seeds, equal total analysis budgets including training, an identical validation policy and ablations for physics constraints, screening fidelity and refinement. Report feasibility distributions and uncertainty before ranking the methods. |
| Linked receiver coverage | Extend channel-driven transients and held-out tests across PVT. Quantify error dependence and uncertainty, and preserve a clear boundary between behavioral feedback and a hardware DFE. |
| Statistical coverage | Establish a supported global model configuration for the full CTLE and repeat the relevant physical checks before making a yield claim. A changed device geometry would require renewed electrical validation. |
| Physical implementation | Layout, DRC, LVS, parasitic extraction, transistor-level receiver implementation, silicon measurements and PCIe compliance testing remain open. |
| Historical evidence and licensing | Recover original raw files and model lineage where possible. Resolve contributor permissions and the rights inventory before adopting the proposed MIT license. |

## Reproduce and inspect the evidence

Create the locked Python environment for numerical analysis and audit tools. These commands replay archived measurements without starting Ngspice. The separate live-demo command above generates new measurements.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install --only-binary=:all: --require-hashes \
  -r research/requirements-linux-cp312.lock

OPENBLAS_NUM_THREADS=1 .venv/bin/python -m unittest discover -s tests -v
PYTHON=.venv/bin/python scripts/replay-direct-drive.sh
```

The replay extracts the five process archives and the verified OP/AC parent, checks the analysis lineage, independently recalculates distortion, reserve and noise, and compares the result byte for byte with the retained replay. The [evidence index](research/evidence/README.md) maps each experiment to its files and digests. For test coverage and the distinction between synthetic, archival and live checks, see the [verification map](research/verification.md).

| Path | Contents |
| --- | --- |
| [research/instaequilizer/](research/instaequilizer/) | Circuit generation, simulator runner, PDK verification, measurement, receiver models and optimizer implementations |
| [research/audit/](research/audit/) | Historical defect reproductions and independent raw-data checks |
| [research/evidence/](research/evidence/) | Archived raw measurements, replay outputs, figures and digest indexes |
| [research/report.md](research/report.md) and [research/references.bib](research/references.bib) | Technical report and bibliography |
| [docs/](docs/) and [source/](source/) | Historical submission, evidence and original prototype |
| [PROGRESS.md](PROGRESS.md) | Experiment history, verification results and open issues |

## Licensing

A repository-wide MIT license remains proposed, pending contributor authorization and review of the historical material. Ngspice, the upstream SKY130 model files and other dependencies retain their respective licenses. See the [rights and third-party notices](THIRD_PARTY_NOTICES.md) and [proposed MIT text](research/PROPOSED-MIT.txt).
