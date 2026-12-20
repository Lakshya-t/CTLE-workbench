#!/usr/bin/env python3
"""Build a static viewer from the committed Ngspice and replay evidence."""

import argparse
import hashlib
import json
import shutil
from itertools import product
from pathlib import Path
from statistics import mean
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "ctle/evidence"
CLOSEOUT = "closeout-554693e"
SWEEP = "bridge-stress-v2-33a6b3a75cc64054a2e6c4c159096198"
RECEIVER = "nominal-v2-heldout-pulse-replay-v1.json"


def read_json(path):
    return json.loads(path.read_bytes())


def read_bridge(archive, report_path, case, file_digests):
    directory = Path(report_path).parent / "runs" / case["run_id"]
    files = {}
    for name in ("deck.cir", "metrics.json"):
        member = (directory / name).as_posix()
        raw = archive.read(member)
        if hashlib.sha256(raw).hexdigest() != file_digests[member]:
            raise ValueError(f"Nominal {name} does not match its digest")
        files[name] = raw
    elements = {parts[0]: parts for line in files["deck.cir"].decode().splitlines()
                if (parts := line.split())}
    op = json.loads(files["metrics.json"])["operating_point"]
    pair = sum(name.startswith("Xqp") for name in elements)
    sink = sum(name.startswith("Xkp") for name in elements)
    return {
        "resistance": float(elements["Rs"][-1]),
        "capacitanceFf": float(elements["Cs"][-1]) * 1e15,
        "drainResistance": float(elements["Rdp"][-1]),
        "loadCapacitance": float(elements["Clp"][-1]),
        "gm": pair * op["qp_gm"],
        "gmbs": pair * op["qp_gmbs"],
        "gds": pair * op["qp_gds"],
        "sinkGds": sink * op["kp_gds"],
    }


def read_nominal():
    index = read_json(EVIDENCE / f"{CLOSEOUT}-index.json")
    path = EVIDENCE / f"{CLOSEOUT}.zip"
    if hashlib.sha256(path.read_bytes()).hexdigest() != index["archive_sha256"]:
        raise ValueError("Nominal evidence archive does not match its digest")
    with ZipFile(path) as archive:
        report_path, = (name for name in archive.namelist() if name.endswith("/report.json"))
        raw = archive.read(report_path)
        if hashlib.sha256(raw).hexdigest() != index["file_sha256"][report_path]:
            raise ValueError("Nominal report does not match its digest")
        report = json.loads(raw)
        if report["status"] != "expected_outcomes_observed":
            raise ValueError("The nominal or adverse case is unavailable")
        cases = {case["case"]: case for case in report["cases"]}
        bridge = read_bridge(archive, report_path, cases["op"], index["file_sha256"])
    ac = cases["ac"]["measurements"]
    return {
        "bridge": bridge,
        "ac": cases["ac"]["curve"]["series"]["Output / input"],
        "tone": {
            name: [point for point in points if 4.4 <= point[0] <= 6.4]
            for name, points in cases["tran"]["curve"]["series"].items()
        },
        "gain": ac["Gain at 2.5 GHz (dB)"],
        "peak": ac["Peak frequency (GHz)"],
        "power": cases["op"]["measurements"]["Supply power (mW)"],
        "tail": cases["legacy"]["measurements"]["Tail node (V)"],
    }


def read_corners():
    report = read_json(EVIDENCE / f"{SWEEP}-replay.json")
    expected = set(product(("tt", "ss", "ff", "sf", "fs"), (1.71, 1.8, 1.89), (0, 27, 125)))
    rows = report["corners"]
    identities = [(row["corner"]["process"], row["corner"]["vdd_v"], row["corner"]["temp_c"])
                  for row in rows]
    if (len(rows) != len(expected) or set(identities) != expected
            or report["experiment_id"] != SWEEP or not report["full_direct_drive_grid"]
            or report["verified_runs"] != 4 * len(expected)
            or any(row["status"] != "valid" for row in rows)):
        raise ValueError("The archived corner sweep is incomplete")
    return {
        f"{process.upper()}|{supply:.2f} V|{temperature} °C": {
            "headroom": row["min_margin_v"] * 1000,
            "hd3": max(row["hd3_replay"][-1]["fft_dbc"]),
            "noise": row["noise_replay"]["input_noise_v_rms"] * 1000,
        }
        for (process, supply, temperature), row in zip(identities, rows, strict=True)
    }


def read_receiver():
    report = read_json(EVIDENCE / RECEIVER)
    if report["scope"] != "nominal_v2_spice_pulse_superposition" or len(report["blocks"]) != 8:
        raise ValueError("The nominal held-out receiver blocks are incomplete")
    return {
        profile: {
            key: 1000 * mean(b["profiles"][profile]["clean"][method]["eye_height_v"]
                             for b in report["blocks"])
            for key, method in (("channel", "channel"), ("ctle", "ctle"), ("dfe", "ctle_calibrated_dfe"))
        }
        for profile in ("lower-loss", "higher-loss")
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "results/project-demo")
    args = parser.parse_args()
    data = {"nominal": read_nominal(), "corners": read_corners(), "receiver": read_receiver(),
            "source": "https://github.com/Lakshya-t/instaEquilizer"}
    script = "window.demoData = " + json.dumps(data, allow_nan=False, separators=(",", ":")) + ";\n"
    args.output.mkdir(parents=True, exist_ok=True)
    for name in ("index.html", "style.css", "app.js", "circuit.svg"):
        shutil.copyfile(ROOT / "web" / name, args.output / name)
    (args.output / "data.js").write_text(script, encoding="utf-8")
    print(f"Built {args.output / 'index.html'} from {len(data['corners'])} archived conditions.")


if __name__ == "__main__":
    main()
