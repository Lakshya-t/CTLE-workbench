#!/bin/sh
# Run the four nominal and adverse cases with the pinned simulator and models.
set -eu
cd "$(dirname "$0")/.."
tool_dir="$PWD/results/pinned-tools"
ngspice=${NGSPICE_EXE:-"$tool_dir/ngspice/usr/bin/ngspice"}
pdk=${SKY130_PDK_ROOT:-"$tool_dir/sky130A"}
output=${1:-results/demo-runs}

if ! git cat-file -e 'd95bd38cb1d4155a8b84fb13e8ac6dea59bcc362^{commit}' 2>/dev/null; then
    printf '%s\n' 'The live demo needs the original circuit revision. Use a full Git clone.' >&2
    exit 1
fi
if [ ! -x "$ngspice" ] || [ ! -d "$pdk" ]; then
    printf '%s\n' 'Install the pinned tools: scripts/fetch-tools.sh results/pinned-tools --with-pdk' >&2
    exit 1
fi
exec "${PYTHON:-python3}" -m ctle.instaequilizer.demo --ngspice "$ngspice" --pdk-root "$pdk" --output "$output"
