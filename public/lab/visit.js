import { scans, visit } from "./economics.js";
const byId = (id) => document.getElementById(id);
const show = (id, text) => (byId(id).textContent = text);
const amount = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const cash = (x) => (x > 0 && x < 0.005 ? "<$0.01" : amount.format(x));
const percent = (x) =>
  x > 0 && x < 0.00005
    ? "<0.01%"
    : x < 1 && x > 0.99995
      ? ">99.99%"
      : Number((x * 100).toFixed(2)) + "%";
function time(ms) {
  if (ms === 0) return "0 s";
  if (ms < 1000) return Number(ms.toFixed(1)) + " ms";
  if (ms < 60000) return Number((ms / 1000).toFixed(2)) + " s";
  return Number((ms / 60000).toFixed(2)) + " min";
}
const form = byId("visit-settings");
let scan = 60000;
const options = byId("speeds");
for (const interval of scans) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = time(interval);
  button.dataset.scan = interval;
  button.addEventListener("click", () => {
    scan = interval;
    render();
  });
  options.append(button);
}
const presets = form.querySelectorAll("[data-stay]");
for (const button of presets)
  button.addEventListener("click", () => {
    byId("stay").value = button.dataset.stay;
    render();
  });
function render() {
  for (const button of presets)
    button.setAttribute(
      "aria-pressed",
      button.dataset.stay === byId("stay").value,
    );
  for (const button of options.children)
    button.setAttribute("aria-pressed", +button.dataset.scan === scan);
  const unpaid = +byId("unpaid").value;
  show("share", unpaid + "%");
  const results = document.querySelector(".visit-results");
  const context = document.querySelector(".context");
  const bad = form.querySelector("input:invalid");
  results.hidden = context.hidden = byId("guide").hidden = Boolean(bad);
  byId("capacity").hidden = Boolean(bad);
  if (bad) {
    show("fare", bad.validationMessage);
    return;
  }
  const stay = +byId("stay").value,
    rate = +byId("rate").value,
    arrivals = +byId("arrivals").value,
    votes = +byId("visit-votes").value;
  const v = visit({ stay, rate, arrivals, unpaid, scan, votes });
  const length = stay * 60000;
  show(
    "fare",
    cash(v.gross / arrivals) +
      " per visit · " +
      cash(v.gross) +
      " in daily charges before any missed payments.",
  );
  show("wait-range", time(v.low) + " – " + time(v.high));
  show("average", time(v.mean) + " average if the car stays");
  show("whole", percent(v.miss));
  byId("unseen").style.width = (v.unseen / length) * 100 + "%";
  const unseen = time(v.unseen) + " unseen on average";
  show("clock-start", unseen);
  show("clock-end", time(length) + " stay");
  byId("clock").setAttribute(
    "aria-label",
    unseen + " during a " + time(length) + " visit.",
  );
  // Compare the visit with the full confirmation window for a state change.
  // A long stay may be easy to register and still leave the map out of date.
  const target = +byId("target").value;
  const limit = Math.min(length, target) / votes;
  const suggested = scans.findLast((interval) => interval <= limit);
  const fits = scan <= limit;
  show(
    "fit",
    v.miss > 0
      ? "A stay can end before the map changes."
      : fits
        ? "The sensor can meet this target."
        : "It catches the car, but the map can lag.",
  );
  show(
    "advice",
    "With " +
      votes +
      (votes === 1 ? " reading" : " readings") +
      ", allow up to " +
      time(v.high) +
      " per change. " +
      (suggested
        ? "The longest listed interval that covers the stay and the target is " +
          time(suggested) +
          " (" +
          Math.round(3600000 / suggested).toLocaleString("en-US") +
          " scans per space per hour)."
        : "None of the listed intervals meet both goals. Try fewer readings or a longer target.") +
      " Allow extra time for the network and any missed readings.",
  );
  const apply = byId("apply-scan");
  apply.hidden = !suggested || suggested === scan;
  if (suggested) {
    apply.textContent = "Try " + time(suggested) + " between scans";
    apply.dataset.suggestion = suggested;
  }
  const hours = (stay * arrivals) / (60 * 120);
  show(
    "capacity",
    hours > 24
      ? "This volume exceeds the capacity of the 120-space demo garage, even with no gaps between visits. It needs at least " +
          Math.ceil((hours * 120) / 24).toLocaleString("en-US") +
          " spaces."
      : "Across Riverplace’s 120 spaces, these visits would use " +
          (hours >= 1
            ? Number(hours.toFixed(2)) + " h"
            : time(hours * 3600000)) +
          " per space per day on average, before turnover.",
  );
  show("exposure", cash(v.exposure));
  show("missed", cash(v.missed));
  show("unpaid-label", unpaid + "% of daily exposure");
  show("opportunity", cash(v.opportunity));
  show(
    "verdict",
    !v.hit
      ? "The driver leaves before confirmation."
      : v.miss
        ? "The first scan decides whether the visit registers."
        : v.unseen > length * 0.1
          ? "Every visit registers. Over 10% goes unseen on average."
          : "The sensor sees at least 90% of the stay on average.",
  );
  const wait =
    votes === 1
      ? "One scan is enough."
      : "After the first reading, " +
        (votes - 1) +
        " more " +
        (votes === 2 ? "interval adds " : "intervals add ") +
        time(v.low) +
        ".";
  show(
    "effect",
    wait +
      " " +
      percent(v.unseen / length) +
      " of each stay goes unseen on average." +
      (scan >= 5000
        ? " This pace requires a longer freshness limit than the firmware default."
        : ""),
  );
  show(
    "collection",
    "At " +
      unpaid +
      "% unpaid, " +
      cash(v.missed) +
      " of the " +
      cash(v.exposure) +
      " exposed each day could go uncollected. If the driver pays from arrival, the delay costs no fare.",
  );
  show(
    "vacancy",
    !v.hit
      ? "A car the system never registers cannot leave a stale occupied signal."
      : "After a registered visit the space still looks occupied for " +
          time(v.stale / v.hit) +
          " on average. The " +
          cash(v.opportunity) +
          " daily ceiling assumes someone would fill it immediately. With no queue, it could be $0.",
  );
}
byId("target").addEventListener("change", render);
byId("apply-scan").addEventListener("click", (event) => {
  scan = +event.currentTarget.dataset.suggestion;
  render();
  options.querySelector('[aria-pressed="true"]').focus();
});
form.addEventListener("input", render);
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("reset", () => {
  scan = 60000;
  byId("target").value = "10000";
  requestAnimationFrame(render);
});
render();
