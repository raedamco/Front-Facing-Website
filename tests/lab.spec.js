import assert from "node:assert/strict";
import { test, expect } from "@playwright/test";
import {
  baseline,
  classify,
  estimate,
  firstRun,
  intervals,
  limits,
  measurements,
  methods,
  normalCdf,
} from "../public/lab/model.js";

// The shared Playwright install includes the full Chromium channel.
test.use({ channel: process.env.BROWSER_CHANNEL ?? "chromium" });

function near(actual, expected, tolerance = 1e-12) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} differs from ${expected}`,
  );
}

// Independent oracle: enumerate every short binary string, then mix over
// event phases. No run recurrence, normal approximations or random trials.
function enumerate(q, k, rho, interval, duration) {
  const full = Math.floor(duration / interval),
    f = duration / interval - full;
  let hit = 0,
    total = 0;
  for (const [n, weight, wait] of [
    [full, 1 - f, ((f + 1) * interval) / 2],
    [full + 1, f, (f * interval) / 2],
  ]) {
    if (!weight) continue;
    for (let bits = 0; bits < 2 ** n; bits++) {
      let probability = weight,
        previous = null,
        pattern = "";
      for (let i = 0; i < n; i++) {
        const vote = Boolean(bits & (1 << i));
        const marginal = vote ? q : 1 - q;
        probability *=
          i === 0
            ? marginal
            : (1 - rho) * marginal + rho * Number(vote === previous);
        previous = vote;
        pattern += vote ? "1" : "0";
      }
      const start = pattern.indexOf("1".repeat(k));
      if (start === -1) continue;
      hit += probability;
      total += probability * ((start + k - 1) * interval + wait);
    }
  }
  return { hit, mean: hit ? total / hit : null };
}

test("First-passage probability and delay agree with exhaustive sequence enumeration", () => {
  for (const q of [0, 0.17, 0.8, 1])
    for (const k of [1, 2, 3, 5])
      for (const rho of [0, 0.72, 1])
        for (const duration of [0, 110, 499, 500, 650, 1050, 1500, 1830]) {
          const expected = enumerate(q, k, rho, 250, duration);
          const actual = firstRun(q, k, rho, 250, duration);
          near(actual.hit, expected.hit);
          near(actual.miss, 1 - expected.hit);
          if (expected.mean === null) assert.equal(actual.mean, null);
          else near(actual.mean, expected.mean, 1e-8);
        }
});

test("Perfect sensors can still miss short arrivals", () => {
  assert.deepEqual(firstRun(1, 3, 0, 250, 500), {
    hit: 0,
    miss: 1,
    mean: null,
  });
  assert.deepEqual(firstRun(1, 3, 0, 250, 625), {
    hit: 0.5,
    miss: 0.5,
    mean: 562.5,
  });
  assert.deepEqual(firstRun(1, 3, 0, 250, 750), { hit: 1, miss: 0, mean: 625 });
  const independent = firstRun(0.008, 1, 0, 250, 10000);
  near(independent.miss, 0.992 ** 40);
  near(firstRun(0.4, 3, 0, 250, 1000).hit, 2 * 0.4 ** 3 - 0.4 ** 4);
  near(firstRun(0.4, 3, 0.6, 250, 750).hit, 0.4 * (0.6 + 0.4 * 0.4) ** 2);
  near(firstRun(0.5, 3, 1, 250, 3600000).hit, 0.5);
});

test("The normal integral is accurate at the center and both tails", () => {
  near(normalCdf(0), 0.5);
  near(normalCdf(1), 0.8413447460685429);
  near(normalCdf(-1.96), 0.0249978951482204);
  near(normalCdf(2), 0.9772498680518208);
  near(normalCdf(-3), 0.001349898031630095);
  near(normalCdf(-8), 6.220960574271784e-16, 1e-28);
  near(normalCdf(-20), 2.7536241186063314e-89, 1e-101);
  near(classify(500.5, 1, limits("light")).enter, 0.5);
});

test("Rounded ultrasonic, 10-bit light and optical readings follow the firmware boundaries", () => {
  const outcome = (sensor, v) =>
    Object.entries(classify(v, 0, limits(sensor))).find(
      ([, p]) => p === 1,
    )?.[0];
  for (let us = 0; us <= 24000; us++) {
    const cm = (us * 0.0343) / 2;
    assert.equal(
      outcome("ultrasonic", cm),
      cm < 2 || cm > 400
        ? "invalid"
        : cm <= 100
          ? "enter"
          : cm >= 110
            ? "clear"
            : "hold",
    );
  }
  for (let adc = -1; adc <= 1024; adc++) {
    const score = (adc - 800) / (300 - 800);
    assert.equal(
      outcome("light", adc),
      adc < 0 || adc > 1023
        ? "invalid"
        : score >= 0.6
          ? "enter"
          : score <= 0.4
            ? "clear"
            : "hold",
    );
  }
  for (let mm = 0; mm <= 1001; mm++) {
    assert.equal(
      outcome("tof", mm / 10),
      mm < 30 || mm > 1000
        ? "invalid"
        : mm <= 350
          ? "enter"
          : mm >= 450
            ? "clear"
            : "hold",
    );
  }
  for (const [value, expected] of [
    [-0.5, "enter"],
    [500.499, "enter"],
    [500.5, "hold"],
    [599.5, "clear"],
    [1023.5, "invalid"],
  ])
    assert.equal(outcome("light", value), expected);
});

test("Only matching pair votes are accepted and shared interference changes the result", () => {
  const options = {
    ...baseline,
    method: "pair",
    stray: 0.1,
    loss: 0,
    distanceNoise: 0,
    lightNoise: 0,
  };
  const independent = measurements({ ...options, shared: 0 });
  near(independent.empty.enter, 0.01);
  near(independent.empty.invalid, 0.18);
  const shared = measurements({ ...options, shared: 1 });
  near(shared.empty.enter, 0.1);
  near(shared.empty.invalid, 0);
  const conflict = measurements({ ...options, stray: 0, lightBias: 300 });
  near(conflict.car.invalid, 1);
  const held = measurements({
    ...options,
    stray: 0,
    distanceBias: 36,
    lightBias: 250,
  });
  near(held.car.hold, 1);
  const digital = measurements({ ...baseline, method: "digital" });
  assert.deepEqual(
    digital,
    measurements({ ...baseline, method: "digital", activeHigh: true }),
  );
  near(digital.car.enter, 0.992 * 0.998);
});

test("Invalid reads interrupt confirmation and never count as an open vote", () => {
  for (const method of Object.keys(methods)) {
    const result = estimate({ ...baseline, method, loss: 1 });
    assert.equal(result.arrival.miss, 1);
    assert.equal(result.departure.miss, 1);
    assert.equal(result.falseOpen, 0);
    assert.equal(result.falseOccupied, 0);
    assert.equal(result.unknownEmpty, 1);
    assert.equal(result.unknownCar, 1);
  }
  assert.throws(() => estimate({ ...baseline, interval: 5000 }), RangeError);
  assert.throws(() => estimate({ ...baseline, confirmations: 0 }), RangeError);
  assert.throws(() => measurements({ ...baseline, loss: 2 }), RangeError);
});

test("Every assumption set yields normalized votes and bounded risks", () => {
  for (const method of Object.keys(methods)) {
    for (const inputs of [
      {},
      { distanceBias: 60, lightBias: 260, tofBias: -30, memory: 1000 },
      {
        distanceNoise: 0,
        lightNoise: 0,
        tofNoise: 0,
        stray: 0,
        loss: 0,
        memory: 0,
      },
      {
        distanceNoise: 30,
        lightNoise: 200,
        tofNoise: 15,
        loss: 0.1,
        stray: 0.05,
      },
    ]) {
      for (const interval of intervals) {
        const v = estimate({ ...baseline, ...inputs, method, interval });
        for (const votes of [v.measurements.car, v.measurements.empty]) {
          near(
            Object.values(votes).reduce((a, b) => a + b),
            1,
          );
          assert.ok(Object.values(votes).every((p) => p >= 0 && p <= 1));
        }
        for (const event of [v.arrival, v.departure]) {
          near(event.hit + event.miss, 1);
          assert.ok(
            event.mean === null ||
              (event.mean >= 0 && event.mean <= baseline.duration),
          );
        }
        for (const p of [
          v.falseOccupied,
          v.falseOpen,
          v.unknownCar,
          v.unknownEmpty,
        ])
          assert.ok(p >= 0 && p <= 1);
      }
    }
  }
});

test("The documented ultrasonic baseline and independence comparison stay reproducible", () => {
  const v = estimate(baseline);
  near(v.arrival.miss, 0.00014420426353135336);
  near(v.falseOccupied, 0.01345171780395805);
  near(v.unknownEmpty, 0.05612236401151238);
  near(v.arrival.mean, 628.5584160534565, 1e-7);
  const iid = estimate({ ...baseline, memory: 0 });
  assert.ok(iid.falseOccupied < v.falseOccupied);
  assert.ok(iid.arrival.miss < v.arrival.miss);
});

test("The local calculator responds to controls, keyboard input and reset without fetching external data", async ({
  page,
  baseURL,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (new URL(req.url()).origin !== baseURL) errors.push(req.url());
  });
  await page.goto("/lab/");
  await expect(page.locator("#miss")).toHaveText("0.0144%");
  await expect(page.locator("#sensor-rows tr")).toHaveCount(5);
  await expect(page.locator("#scan-rows tr")).toHaveCount(8);
  await page.locator("#interval").selectOption("750");
  await expect(page.locator("#miss")).toHaveText("100%");
  await expect(page.locator("#delay")).toHaveText("—");
  await page.locator('[data-interval="250"]').click();
  await expect(page.locator("#interval")).toHaveValue("250");
  await expect(page.locator("#miss")).toHaveText("0.0144%");
  await page.locator("#memory").press("Home");
  await expect(page.locator('output[for="memory"]')).toHaveText("Independent");
  await page.locator('input[value="light"]').check();
  await expect(page.locator("#rule")).toContainText("800 counts");
  if (!(await page.locator("#lightBias").isVisible()))
    await page.locator("#assumptions summary").click();
  await page.locator("#lightBias").press("End");
  await expect(page.locator("#tolerance-results")).toContainText(
    "Crosses a boundary",
  );
  for (const method of ["digital", "pair", "tof", "ultrasonic"]) {
    await page.locator('input[value="' + method + '"]').check();
    await expect(page.locator("#interval-caption")).toContainText(
      methods[method],
    );
    expect(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  }
  await page.locator("#reset").click();
  await expect(page.locator("#miss")).toHaveText("0.0144%");
  await expect(page.locator("#interval")).toHaveValue("250");
  await expect(page.locator("#false")).toHaveText("1.35%");
  expect(errors).toEqual([]);
});
