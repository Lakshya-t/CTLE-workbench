#!/bin/sh
# Run from the repository root with the pinned Python dependencies available.
set -eu
python=${PYTHON:-python3}
stress=bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198
grid=bridge-grid-v2-1d663e19bae04f15b1c872003e1d9651
evidence=research/evidence
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
for process in tt ss ff sf fs; do
    "$python" -m zipfile -e "$evidence/$stress-$process.zip" "$scratch/$stress"
done
"$python" -m zipfile -e "$evidence/$grid.zip" "$scratch/grid"
cp "$evidence/$stress-report.json" "$scratch/$stress/report.json"
OPENBLAS_NUM_THREADS=1 "$python" -m research.audit.check_bias_stress \
    "$scratch/$stress" "$scratch/grid/$grid.json" > "$scratch/replay.json"
cmp "$scratch/replay.json" "$evidence/$stress-replay.json"
"$python" -c 'import json,sys; r=json.load(open(sys.argv[1])); print("Verified {} analyses across {} valid corners.".format(r["verified_runs"], r["valid_corners"]))' "$scratch/replay.json"
