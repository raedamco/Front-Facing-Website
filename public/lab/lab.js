import { baseline, estimate, intervals, methods } from "./model.js";

const find = (id) => document.getElementById(id);
const write = (id, value) => {
  find(id).textContent = value;
};
const ms = (n) =>
  n === null
    ? "—"
    : n >= 1000
      ? +(n / 1000).toFixed(3) + " s"
      : Math.round(n) + " ms";
const round = (x, places = 2) => +x.toFixed(places);
function probability(p) {
  if (p === 0) return "0%";
  if (p === 1) return "100%";
  if (p < 1e-8) return "<0.000001%";
  if (p > 0.999999) return ">99.9999%";
  const percent = 100 * p;
  const digits =
    percent < 1
      ? Math.min(6, 2 - Math.floor(Math.log10(percent)))
      : percent > 99.99
        ? 4
        : 2;
  return round(percent, digits) + "%";
}
const fields = [
  ["distanceNoise", "Distance noise σ", 0, 30, 0.5, "cm", "ultrasonic"],
  ["distanceBias", "Distance bias", -60, 60, 1, "cm", "ultrasonic"],
  ["soundSpeed", "Actual sound speed", 320, 365, 1, "m/s", "ultrasonic"],
  ["lightNoise", "Light noise σ", 0, 200, 5, "counts", "light"],
  ["lightBias", "Lighting shift", -260, 260, 5, "counts", "light"],
  ["tofNoise", "Optical noise σ", 0, 15, 0.5, "cm", "tof"],
  ["tofBias", "Optical bias", -30, 30, 1, "cm", "tof"],
  ["digitalFalse", "False occupied bit", 0, 10, 0.05, "%", "digital"],
  ["digitalMiss", "Missed occupied bit", 0, 10, 0.05, "%", "digital"],
  ["stray", "Opposite reference", 0, 5, 0.01, "%", "continuous"],
  ["shared", "Shared interference", 0, 100, 5, "%", "pair"],
  ["loss", "Invalid read", 0, 10, 0.05, "%", "all"],
];
find("fields").innerHTML =
  fields
    .map(
      ([id, label, min, max, step, unit, group]) => `
  <div class="control" data-group="${group}">
    <label for="${id}">${label}</label><output for="${id}"></output>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${round(baseline[id] * (unit === "%" ? 100 : 1), 6)}">
  </div>`,
    )
    .join("") +
  `
  <label class="polarity" data-group="digital">Occupied signal
    <select id="activeHigh"><option value="0">Low</option><option value="1">High</option></select>
  </label>`;

find("axis").innerHTML = intervals
  .map(
    (interval) =>
      `<button type="button" data-interval="${interval}">${ms(interval).replace(" ", ' <span class="unit">')}</span></button>`,
  )
  .join("");
find("axis").addEventListener("click", (e) => {
  const value = e.target.closest("button")?.dataset.interval;
  if (!value) return;
  find("interval").value = value;
  render();
});

function settings() {
  const o = { ...baseline, method: find("controls").elements.method.value };
  for (const id of ["interval", "confirmations", "duration", "memory"])
    o[id] = Number(find(id).value);
  o.activeHigh = Boolean(Number(find("activeHigh").value));
  const announce = (id, label) => {
    document.querySelector('output[for="' + id + '"]').textContent = label;
    find(id).setAttribute("aria-valuetext", label);
  };
  announce("duration", ms(o.duration));
  announce("memory", o.memory ? ms(o.memory) : "Independent");
  for (const [id, , , , , unit] of fields) {
    const value = find(id).valueAsNumber;
    o[id] = unit === "%" ? value / 100 : value;
    announce(id, value + (unit === "%" ? "" : " ") + unit);
  }
  for (const el of document.querySelectorAll("[data-group]")) {
    const group = el.dataset.group;
    el.hidden = !(
      group === o.method ||
      group === "all" ||
      (o.method === "pair" && ["ultrasonic", "light"].includes(group)) ||
      (group === "continuous" && o.method !== "digital")
    );
  }
  return o;
}

function graph(points, current) {
  const x = (i) => i * 100;
  const y = (p) => -Math.log10(Math.max(0.00001, p)) * 44;
  const spot = points.findIndex((v) => v === current);
  function curve(measure, style) {
    const values = points.map(measure);
    const line = values.map((p, i) => x(i) + "," + y(p)).join(" ");
    return (
      `<polyline points="${line}" class="${style}" fill="none" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` +
      values
        .map(
          (p, i) =>
            `<path class="${style}" d="M${x(i)} ${y(p)}h0.01" stroke-width="${i === spot ? 13 : 8}"/><path class="core" d="M${x(i)} ${y(p)}h0.01" stroke-width="${i === spot ? 9 : 4}"/>`,
        )
        .join("")
    );
  }
  find("plot").innerHTML =
    `<div class="ticklabels">${["100%", "10%", "1%", "0.1%", "0.01%", "0.001%"].map((v) => "<span>" + v + "</span>").join("")}</div>
    <svg viewBox="0 0 700 220" preserveAspectRatio="none" aria-hidden="true">
      ${[0, 44, 88, 132, 176, 220].map((y) => `<path d="M0 ${y}H700" stroke="#ffffff2d" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/>`).join("")}
      <path d="M${x(spot)} -10V230" stroke="#ffffff85" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
      ${curve((v) => v.arrival.miss, "arrivals")}
      ${curve((v) => v.falseOccupied, "false-occupied")}
    </svg>`;
  for (const b of find("axis").children)
    b.setAttribute(
      "aria-pressed",
      String(+b.dataset.interval === current.interval),
    );
}

function tolerances(o, m) {
  const ultra = o.method === "ultrasonic";
  const tof = o.method === "tof";
  const unit = ultra || tof ? " cm" : " counts";
  if (o.method === "pair") {
    write(
      "rule",
      "The ultrasonic and light sensors must return the same valid vote. When they disagree, the paired read is invalid. The thresholds and each sensor’s noise settings are the same as in the individual modes.",
    );
    const result = (name, value) =>
      `<div><h3>${name}</h3><strong>${probability(value.invalid)}</strong><p>Invalid or conflicting paired vote</p><p class="band">${probability(value.enter)} occupied · ${probability(value.clear)} open</p></div>`;
    find("tolerance-results").innerHTML =
      result("Car present", m.car) + result("Space empty", m.empty);
    write(
      "tolerance-note",
      `On ${probability(o.shared)} of fresh paired scans, both sensors share the decision to use the opposite reference. Otherwise that decision is independent. Read losses and measurement noise stay independent. The persistence setting applies to the resulting joint vote.`,
    );
    write(
      "vote-rule",
      "At zero shared interference, multiply the two probabilities of the same vote. With shared interference, mix independent scans with scans where both sensors draw the same reference. Matching hold votes count as hold.",
    );
    return;
  }
  if (o.method === "digital") {
    const signal = o.activeHigh ? "high" : "low";
    write(
      "rule",
      `A ${signal} input is configured as occupied. The model assumes the wiring and firmware agree. Swapping both polarities leaves the logical error rates unchanged.`,
    );
    find("tolerance-results").innerHTML =
      `<div><h3>Car present</h3><strong>${probability(m.car.enter)}</strong><p>Chance of an occupied vote</p></div><div><h3>Space empty</h3><strong>${probability(m.empty.clear)}</strong><p>Chance of an open vote</p></div>`;
    write(
      "tolerance-note",
      "A binary input has no distance or brightness margin. The two bit error settings apply to valid reads. Invalid reads interrupt the confirmation streak.",
    );
    write(
      "vote-rule",
      "For an occupied space, multiply the valid-read probability by one minus the missed-bit probability. For an empty space, multiply the valid-read probability by the false occupied bit probability.",
    );
    return;
  }
  write(
    "rule",
    tof
      ? "The optical time-of-flight example uses a small-scale test bench. It votes occupied from 3 to 35 cm and open from 45 to 100 cm. Distances in between preserve the prior state and clear the pending streak."
      : ultra
        ? "The firmware converts the round-trip echo to distance at 343 m/s. From 2 to 100 cm it votes occupied. From 110 to 400 cm it votes open. In between, it keeps the last state and clears the pending streak."
        : "An empty reference of 800 counts and a covered reference of 300 set the scale. Readings of 0–500 vote occupied. Readings of 600–1023 vote open. In between, the controller keeps its last state and clears the pending streak.",
  );
  const describe = (name, mean, margin) => {
    const left = margin - 3 * m.sd;
    return `<div><h3>${name} · ${round(mean)}${unit}</h3>
      <strong>${round(margin, 3)}${unit}</strong><p>Margin to the nearest vote boundary</p>
      <p class="band">±3σ range &nbsp; ${round(mean - 3 * m.sd)} to ${round(mean + 3 * m.sd)}${unit}</p>
      <p>${left > 0 ? round(left, 3) + unit + " left at 3σ" : left < 0 ? "Crosses a boundary by " + round(-left, 3) + unit + " at 3σ" : "Touches a boundary at 3σ"}</p></div>`;
  };
  find("tolerance-results").innerHTML =
    describe("Car present", m.carMean, m.carMargin) +
    describe("Space empty", m.emptyMean, m.emptyMargin);
  write(
    "tolerance-note",
    "Margins include rounding to " +
      (ultra
        ? "whole echo microseconds."
        : tof
          ? "whole millimeters."
          : "whole ADC counts.") +
      " A negative margin puts the mean outside the correct voting range. The ±3σ band describes normal noise around that mean. It excludes opposite-reference and invalid-read events.",
  );
  write(
    "vote-rule",
    tof
      ? "The optical sensor reports millimeters. The model adds bias and noise to 20 cm and 70 cm bench targets. Invalid reads are simulated at each scan. The sketch’s separate timeout and initialization retries are outside the estimate."
      : ultra
        ? `Mean distance = true distance × 343 / ${o.soundSpeed} + bias. The synthetic references are 68.6 cm and 205.8 cm. One microsecond changes the reported distance by 0.01715 cm.`
        : "Score = (reading − 800) / (300 − 800), clamped to 0–1. A score of at least 0.6 means occupied. At most 0.4 means open. A shadow can mimic a parked vehicle.",
  );
}

function comparisonRow(label, v, selected) {
  const values = [
    v.arrival.miss,
    v.departure.miss,
    v.falseOccupied,
    v.falseOpen,
    v.unknownEmpty,
  ];
  return `<tr${selected ? ' class="selected"' : ""}><th scope="row">${label}</th>${values.map((p) => `<td>${probability(p)}</td>`).join("")}<td>${ms(v.arrival.mean)}</td></tr>`;
}

function render() {
  const o = settings();
  const { method, interval, confirmations: k, duration: t } = o;
  const cases = intervals.map((interval) => estimate({ ...o, interval }));
  const v = cases.find((c) => c.interval === interval);
  const m = v.measurements;
  const independent = o.memory ? estimate({ ...o, memory: 0 }) : v;
  graph(cases, v);
  write(
    "memory-info",
    o.memory
      ? `Each scan has a ${probability(v.rho)} chance of copying the prior vote instead of taking a fresh reading.`
      : "Every scan draws a fresh vote.",
  );
  write("miss", probability(v.arrival.miss));
  write("miss-window", "No confirmation by " + ms(t));
  write("false", probability(v.falseOccupied));
  write("delay", ms(v.arrival.mean));
  for (const id of ["miss", "false"])
    find(id).classList.toggle("long", find(id).textContent.length > 8);
  const low = (k - 1) * interval;
  write(
    "reason",
    v.idealMiss === 1
      ? "The window closes before confirmation."
      : v.idealMiss > 0
        ? "The arrival time matters."
        : "There is time to confirm a clean signal.",
  );
  write(
    "explanation",
    `With perfect readings, ${k} matching ${k === 1 ? "scan takes" : "scans take"} ${ms(low)} to ${ms(k * interval)}. Timing alone misses ${probability(v.idealMiss)} of arrivals by ${ms(t)}.`,
  );
  write(
    "sensitivity",
    `With independent scans at ${ms(interval)}, the same assumptions give ${probability(independent.arrival.miss)} missed arrivals and ${probability(independent.falseOccupied)} false occupied risk per empty hour.`,
  );
  tolerances(o, m);
  write(
    "conditions",
    `${k} matching ${k === 1 ? "scan" : "scans"} · ${ms(t)} deadline · ${o.memory ? ms(o.memory) + " persistence" : "Independent scans"}. Each sensor uses its own noise settings. The interval, time limit and invalid-read setting apply to all configurations. ToF uses a shorter bench geometry.`,
  );
  write("interval-caption", methods[method] + " at each scan interval");
  find("scan-rows").innerHTML = cases
    .map((item) => comparisonRow(ms(item.interval), item, item === v))
    .join("");
  find("sensor-rows").innerHTML = Object.keys(methods)
    .map((key) =>
      comparisonRow(
        methods[key],
        key === method ? v : estimate({ ...o, method: key }),
        key === method,
      ),
    )
    .join("");
  write(
    "unknown",
    `Unknown means three invalid scans in succession. For ${methods[method].toLowerCase()} at ${ms(interval)}, this occurs at least once in ${probability(v.unknownCar)} of occupied hours and ${probability(v.unknownEmpty)} of empty hours.`,
  );
  write(
    "votes",
    (["digital", "pair"].includes(method)
      ? ""
      : "A fresh scan can use the opposite reference, as with a stray echo. The model integrates normally distributed noise over each rounded voting range. ") +
      `An occupied vote occurs on ${probability(m.car.enter)} of scans with a car and ${probability(m.empty.enter)} of scans without one.`,
  );
  const n = Math.floor(t / interval),
    fraction = t / interval - n;
  write(
    "opportunities",
    fraction
      ? `Here, ${probability(1 - fraction)} of arrivals get ${n} scans and ${probability(fraction)} get ${n + 1}.`
      : `Here, each arrival gets ${n} ${n === 1 ? "scan" : "scans"}. The ideal mean delay with no deadline is (k − ½)Δ = ${ms(v.idealDelay)}.`,
  );
  const p = m.empty.enter;
  const firstBlock = p * (v.rho + (1 - v.rho) * p) ** (k - 1);
  write(
    "run-example",
    `If q is the chance of a stray occupied vote on an empty space, the first k scans all vote occupied with probability q × [ρ + (1 − ρ)q]ᵏ⁻¹. Here that is ${probability(firstBlock)}. A full hour contains ${(3600000 / interval).toLocaleString("en-US")} scans.`,
  );
  write(
    "legacy",
    `Even with perfect readings, a single scan every minute would miss ${probability(1 - t / 60000)} of arrivals by this ${ms(t)} deadline.`,
  );
}

if (window.matchMedia("(max-width:980px)").matches)
  find("assumptions").open = false;
find("controls").addEventListener("input", render);
// Native reset restores control values after dispatching the reset event.
find("controls").addEventListener("reset", () => requestAnimationFrame(render));
render();
