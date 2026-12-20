# Revised direct-drive grid checkpoints

Experiment `bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198` uses clean source `0eae96c` and the verified revised OP/AC parent. Each of the 45 registered process, supply and temperature triples calls two HD3 transients, an AC noise calibration and a noise analysis. The simulator can reject a case or block a dependent analysis. Each completed process slice is independently reconciled and archived as it becomes available. [Protocol](bias-stress-protocol.md)

| Process | Valid direct-drive corners | Authenticated analyses | Minimum tone reserve | Archive |
| --- | ---: | ---: | ---: | --- |
| TT | 9 of 9 | 36 | 149.010 mV | [Evidence](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-tt.zip) · [SHA-256 index](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-tt-index.json) |
| SS | 9 of 9 | 36 | 90.411 mV | [Evidence](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-ss.zip) · [SHA-256 index](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-ss-index.json) |
| FF | 9 of 9 | 36 | 211.286 mV | [Evidence](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-ff.zip) · [SHA-256 index](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-ff-index.json) |
| SF | 9 of 9 | 36 | 222.929 mV | [Evidence](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-sf.zip) · [SHA-256 index](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-sf-index.json) |
| FS | 9 of 9 | 36 | 73.863 mV | [Evidence](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-fs.zip) · [SHA-256 index](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-fs-index.json) |

The TT archive SHA-256 is `5a3c8af22dd1e8c354c7e5ba6aba025ac5027855be33cda7a4be4a5470d82c5e`. It preserves the full registration and all 36 sealed analysis files for TT. The partial replay recomputes distortion, power, reserve and noise from raw data for the exact three supplies and three temperatures. The process-level replay preserves the coverage of each individual slice.

```sh
stress=bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198
grid=bridge-grid-v2-1d663e19bae04f15b1c872003e1d9651
python3 -m zipfile -e "research/evidence/$stress-tt.zip" "results/$stress"
python3 -m zipfile -e "research/evidence/$grid.zip" results/revised-grid
OPENBLAS_NUM_THREADS=1 python3 -m research.audit.check_bias_stress \
  "results/$stress" "results/revised-grid/$grid.json" --process tt
```

## Completed direct-drive cohort

The independent raw-data replay verified all 180 analyses at all 45 registered corners. Minimum tone reserve was 73.863 mV against the 50 mV guard. Independent fine-resolution HD3 ranged from −58.208 to −53.555 dBc. The maximum input-referred noise was 0.344043 mVrms over 100 kHz to 2.5 GHz. The completed cohort establishes deterministic direct-drive schematic coverage. Per-corner linked receiver performance and global Monte Carlo for the canonical geometry remain open. [Simulator report](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-report.json) · [Independent replay](evidence/bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198-replay.json)

For a complete replay, extract all five process ZIPs into the same experiment directory, copy the simulator report into that directory as `report.json`, and run the command above without `--process tt`.
