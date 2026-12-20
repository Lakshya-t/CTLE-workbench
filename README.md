# instaEquilizer

A 5 Gb/s continuous-time linear equalizer (CTLE) built and tested in Ngspice with SKY130A device models. It compensates for channel loss by boosting high-frequency components of a serial signal.

**[Open the browser demo](https://lakshya-t.github.io/instaEquilizer/)**. No download or installation is needed. See the CTLE schematic, enter bridge resistor and capacitor values, select **Apply settings**, and compare the calculated response with the original simulation. Explore 45 saved operating conditions or compare the eye opening on two channels. To run new simulations, use the local setup below.

## What’s built

- **Differential CTLE.** A source-degeneration bridge shapes the response. MOS current sinks set the bias, and the simulator checks that each device has enough voltage headroom.
- **Operating-condition sweep.** The revised circuit cleared a 50 mV headroom check at all 45 process, supply, and temperature combinations. The smallest margin during a 2.5 GHz tone was 73.86 mV.
- **Receiver comparison.** The CTLE opened the modeled eye on the higher-loss channel and reduced it on the lower-loss channel. A one-tap decision-feedback model lets you compare a third receiver configuration.
- **Circuit sizing and verification.** The project includes sizing methods, simulation checks, and the netlists, measurements, and logs behind the results. The sizing runs are preliminary comparisons.

The results cover schematic simulation. [Circuit derivation](ctle/theory.md) · [Sweep measurements](ctle/full-stress-checkpoints.md) · [Receiver measurements](ctle/heldout-receiver-results.md)

## Run on a laptop

Use x86-64 Linux with glibc 2.38 or newer. The commands below use Debian 13. On Windows, use a compatible Linux distribution under WSL. Start with a full Git clone so the demo can retrieve the original circuit revision for its comparison case.

```sh
git clone https://github.com/Lakshya-t/instaEquilizer.git
cd instaEquilizer
sudo apt-get install ca-certificates curl git python3 zstd \
  libfontconfig1 libgcc-s1 libgomp1 libreadline8t64 libstdc++6 libtinfo6 \
  libx11-6 libxaw7 libxft2 libxt6t64
scripts/fetch-tools.sh results/pinned-tools --with-pdk
scripts/run-demo.sh
```

Open the generated `report.html` under `results/demo-runs/`. It includes the plots and links to each run’s netlist, raw data, and logs. The older circuit is included as a comparison. It converges in the simulator but fails the physical bias check because its tail voltage falls below ground. [Setup and offline viewer](docs/setup.md)

## What’s next

- Test the channel and receiver across the same 45 operating conditions.
- Compare sizing methods at equal simulation cost across multiple seeds.
- Add extracted parasitics and evaluate device variation before drawing conclusions about hardware performance.

[Verification](ctle/verification.md) · [Data and run archives](ctle/evidence/README.md) · [Licensing and notices](THIRD_PARTY_NOTICES.md)
