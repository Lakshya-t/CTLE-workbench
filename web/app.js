"use strict";

const element = (id) => document.getElementById(id);
const format = (value, digits, unit) => value.toFixed(digits).replace("-", "−") + " " + unit;
const data = window.demoData;

// Magnitude of the finite-conductance half circuit, documented in ctle/theory.md.
function calculatedGain(frequencyHz, resistance, capacitanceFf, bridge) {
  const omega = 2 * Math.PI * frequencyHz;
  const sourceReal = 2 / resistance + bridge.sinkGds;
  const sourceImaginary = 2 * omega * capacitanceFf * 1e-15;
  const drainReal = 1 / bridge.drainResistance;
  const drainImaginary = omega * bridge.loadCapacitance;
  const transistor = bridge.gm + bridge.gmbs + bridge.gds;
  const real = (drainReal + bridge.gds) * sourceReal - drainImaginary * sourceImaginary
    + transistor * drainReal;
  const imaginary = (drainReal + bridge.gds) * sourceImaginary + drainImaginary * sourceReal
    + transistor * drainImaginary;
  const magnitude = bridge.gm * Math.hypot(sourceReal, sourceImaginary) / Math.hypot(real, imaginary);
  return 20 * Math.log10(magnitude);
}

function drawWaveform(mode, prediction) {
  const isFrequency = mode === "ac";
  const canvas = element("waveform");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.scale(ratio, ratio);

  const bounds = { left: 39, right: width - 14, top: 12, bottom: height - 47 };
  const boundValues = prediction.map(([, gain]) => gain);
  const gainLower = 6 * Math.floor(Math.min(-24, ...boundValues) / 6);
  const gainUpper = 6 * Math.ceil(Math.max(6, ...boundValues) / 6);
  const domain = isFrequency
    ? { x: [6, 11], y: [gainLower, gainUpper] }
    : { x: [4.4, 6.4], y: [-160, 160] };
  const x = (v) => bounds.left + (v - domain.x[0]) / (domain.x[1] - domain.x[0]) * (bounds.right - bounds.left);
  const y = (v) => bounds.bottom - (v - domain.y[0]) / (domain.y[1] - domain.y[0]) * (bounds.bottom - bounds.top);

  function line(start, end) {
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.lineTo(...end);
    ctx.stroke();
  }

  const ticks = isFrequency
    ? [[6, "1M"], [7, "10M"], [8, "100M"], [9, "1G"], [10, "10G"], [11, "100G"]]
    : [[4.4, "4.4"], [4.8, "4.8"], [5.2, "5.2"], [5.6, "5.6"], [6, "6.0"], [6.4, "6.4"]];
  ctx.font = "11px ui-monospace, monospace";
  ctx.fillStyle = "#aabacf";
  ctx.strokeStyle = "#344459";
  ctx.textAlign = "center";
  for (const [value, label] of ticks) {
    const position = x(value);
    line([position, bounds.top], [position, bounds.bottom]);
    ctx.fillText(label, position, bounds.bottom + 16);
  }
  ctx.fillText(isFrequency ? "Frequency (Hz, log scale)" : "Time (ns)", width / 2, height - 8);
  ctx.textAlign = "right";
  const gainTicks = Array.from({length: (gainUpper - gainLower) / 6 + 1}, (_, i) => gainLower + 6 * i);
  for (const value of isFrequency ? gainTicks : [-160, -80, 0, 80, 160]) {
    const position = y(value);
    line([bounds.left, position], [bounds.right, position]);
    ctx.fillText(String(value), bounds.left - 7, position + 4);
  }

  if (isFrequency) {
    const nyquist = x(Math.log10(2.5e9));
    ctx.strokeStyle = "#ffc694";
    ctx.setLineDash([4, 5]);
    line([nyquist, bounds.top], [nyquist, bounds.bottom]);
    ctx.setLineDash([]);
  }
  const traces = isFrequency
    ? [[data.nominal.ac, "#8fe9cf", []], [prediction, "#c5abff", [6, 4]]]
    : [[data.nominal.tone.Input, "#ffc694", []], [data.nominal.tone.Output, "#8fe9cf", []]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  ctx.clip();
  for (const [points, color, pattern] of traces) {
    ctx.setLineDash(pattern);
    ctx.strokeStyle = color;
    ctx.lineJoin = "round";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [index, [frequency, gain]] of points.entries()) {
      if (index === 0) ctx.moveTo(x(frequency), y(gain));
      else ctx.lineTo(x(frequency), y(gain));
    }
    ctx.stroke();
  }
  ctx.restore();
}

function init() {
  let mode = "ac";
  let prediction = [];
  const resistance = element("resistance");
  const capacitance = element("capacitance");
  const bridge = data.nominal.bridge;
  const tuningInputs = [resistance, capacitance];
  const defaultGain = calculatedGain(2.5e9, bridge.resistance, bridge.capacitanceFf, bridge);
  let applied = [bridge.resistance, bridge.capacitanceFf];
  function showMode(next) {
    mode = next;
    const isFrequency = mode === "ac";
    element("frequency-button").setAttribute("aria-pressed", isFrequency);
    element("tone-button").setAttribute("aria-pressed", !isFrequency);
    element("plot-title").textContent = isFrequency ? "Gain (dB)" : "Differential voltage (mV)";
    element("main-trace").textContent = isFrequency ? "Saved simulation" : "Saved output";
    element("secondary-trace").textContent = isFrequency ? "Nyquist" : "Saved input";
    element("prediction-legend").hidden = !isFrequency;
    element("waveform").setAttribute("aria-label", isFrequency
      ? "Saved and calculated differential gain in decibels versus frequency, with Nyquist marked at 2.5 GHz"
      : "Differential input and output voltage for the settled 2.5 GHz tone");
    drawWaveform(mode, prediction);
  }

  function showPendingSettings() {
    element("tune-pending").hidden = tuningInputs.every((input, index) => input.valueAsNumber === applied[index]);
  }

  function updateBridge() {
    const invalid = tuningInputs.find(input => !input.validity.valid);
    for (const input of tuningInputs) input.setAttribute("aria-invalid", !input.validity.valid);
    element("tune-error").hidden = !invalid;
    if (invalid) {
      invalid.focus();
      invalid.reportValidity();
      return;
    }

    const rs = resistance.valueAsNumber;
    const cs = capacitance.valueAsNumber;
    applied = [rs, cs];
    showPendingSettings();
    const gain = (frequencyHz) => calculatedGain(frequencyHz, rs, cs, bridge);
    prediction = data.nominal.ac.map(([logFrequency]) => [logFrequency, gain(10 ** logFrequency)]);
    const atNyquist = gain(2.5e9);
    const change = atNyquist - defaultGain;
    element("applied-settings").textContent = `Applied ${rs} Ω and ${cs} fF`;
    element("calculated-gain").textContent = format(atNyquist, 2, "dB");
    element("calculated-change").textContent = (change >= 0.005 ? "+" : "") + format(change, 2, "dB");
    showMode("ac");
  }

  function resetBridge() {
    resistance.value = bridge.resistance;
    capacitance.value = Math.round(bridge.capacitanceFf);
    updateBridge();
  }

  const selects = ["process", "voltage", "temperature"].map(element);
  function showCorner() {
    const key = selects.map((select) => select.value).join("|");
    const record = data.corners[key];
    element("corner-headroom").textContent = format(record.headroom, 2, "mV");
    element("corner-hd3").textContent = format(record.hd3, 2, "dBc");
    element("corner-noise").textContent = format(record.noise, 3, "mV RMS");
  }

  function showReceiver(profile) {
    const higher = profile === "higher-loss";
    element("lower-loss").setAttribute("aria-pressed", !higher);
    element("higher-loss").setAttribute("aria-pressed", higher);
    element("channel-description").textContent = higher
      ? "Higher-loss channel. The CTLE increases vertical eye opening."
      : "Lower-loss channel. The CTLE reduces vertical eye opening.";
    for (const [method, value] of Object.entries(data.receiver[profile])) {
      element(method + "-bar").style.width = value / 2 + "%";
      element(method + "-value").textContent = format(value, 1, "mV");
    }
  }

  element("coverage").textContent = Object.keys(data.corners).length;
  element("nominal-gain").textContent = format(data.nominal.gain, 2, "dB");
  element("nominal-peak").textContent = format(data.nominal.peak, 2, "GHz");
  element("nominal-power").textContent = format(data.nominal.power, 2, "mW");
  element("legacy-tail").textContent = format(data.nominal.tail, 3, "V");
  const source = element("source-link");
  source.href = data.source;
  source.hidden = false;
  element("frequency-button").addEventListener("click", () => showMode("ac"));
  element("tone-button").addEventListener("click", () => showMode("tone"));
  for (const select of selects) select.addEventListener("change", showCorner);
  for (const profile of ["higher-loss", "lower-loss"]) {
    element(profile).addEventListener("click", () => showReceiver(profile));
  }
  element("bridge-settings").addEventListener("submit", (event) => {
    event.preventDefault();
    updateBridge();
  });
  for (const input of tuningInputs) input.addEventListener("input", showPendingSettings);
  element("reset-bridge").addEventListener("click", resetBridge);
  element("remove-capacitor").addEventListener("click", () => {
    capacitance.value = 0;
    updateBridge();
  });
  new ResizeObserver(() => drawWaveform(mode, prediction)).observe(element("waveform"));
  resetBridge();
  showCorner();
  showReceiver("higher-loss");
}

if (data) init();
else element("data-error").hidden = false;
