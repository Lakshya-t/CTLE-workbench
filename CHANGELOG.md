# Changelog

## Browser demo

- Added a static viewer for the measured AC response, tone waveform, corner results, and channel comparison.
- Added a one-command local simulation entry point after tool installation.
- Kept the simulator, verification tools, and measurement archives in the default checkout. Earlier prototypes and development records are available in the commit history.

## Circuit and simulator

- Built a source-degenerated differential CTLE with MOS current sinks. The revised input bias cleared the electrical headroom check across 45 deterministic conditions.
- Added pinned tool and model installation, simulator manifests, numerical checks, and an independent raw-data replay.
- Added two channel profiles, a behavioral one-tap DFE, and initial comparisons of circuit-sizing methods.
