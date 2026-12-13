// All times in this model use milliseconds. Probabilities are fractions.
// The scenario inputs below are hypotheses. They are not a sensor rating.
export const intervals = [100, 125, 200, 250, 500, 750, 1000, 1500];
export const methods = {
  ultrasonic: "Ultrasonic",
  light: "Light sensor",
  digital: "Digital switch",
  pair: "Range + light",
  tof: "Time of flight",
};
export const baseline = Object.freeze({
  method: "ultrasonic",
  interval: 250,
  confirmations: 3,
  duration: 1500,
  memory: 80,
  loss: 0.002,
  stray: 0.0005,
  soundSpeed: 343,
  distanceNoise: 6,
  distanceBias: 0,
  lightNoise: 55,
  lightBias: 0,
  digitalFalse: 0.001,
  digitalMiss: 0.008,
  activeHigh: false,
  shared: 0.2,
  tofNoise: 3,
  tofBias: 0,
});

const clamp = (x) => Math.max(0, Math.min(1, x));

// P(Z > x), for x >= 0 and a standard normal Z. Integrate from zero near
// the center. In the tail evaluate the continued fraction for Mills' ratio
// to avoid subtracting two numbers indistinguishable from one.
function normalTail(x) {
  if (x >= 39) return 0;
  const density = Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
  if (x >= 2) {
    let r = 0;
    for (let n = 130; n >= 1; n--) r = n / (x + r);
    return density / (x + r);
  }
  let sum = x,
    term = x;
  for (let n = 3; n < 80; n += 2) {
    term *= (x * x) / n;
    sum += term;
    if (term < 1e-18) break;
  }
  return 0.5 - density * sum;
}

export function normalCdf(z) {
  return z < 0 ? normalTail(-z) : 1 - normalTail(z);
}

function inRange(low, high, mean, sd) {
  if (sd === 0) return Number(mean >= low && mean < high);
  const a = (low - mean) / sd,
    b = (high - mean) / sd;
  return clamp(
    a > 0 ? normalTail(a) - normalTail(b) : normalCdf(b) - normalCdf(a),
  );
}

// Transform the inclusive boundaries on the rounded hardware value to
// half-open bounds on the noisy continuous measurement before quantization.
export function limits(method) {
  if (method === "tof")
    return { min: 2.95, enter: 35.05, clear: 44.95, max: 100.05 };
  if (method === "light")
    return { min: -0.5, enter: 500.5, clear: 599.5, max: 1023.5 };
  if (method !== "ultrasonic")
    throw new RangeError("Unknown continuous sensor");
  const step = 0.0343 / 2;
  return {
    min: (Math.ceil(2 / step) - 0.5) * step,
    enter: (Math.floor(100 / step) + 0.5) * step,
    clear: (Math.ceil(110 / step) - 0.5) * step,
    max: (Math.floor(400 / step) + 0.5) * step,
  };
}

export function classify(mean, sd, bounds) {
  if (sd < 0 || !Number.isFinite(sd) || !Number.isFinite(mean))
    throw new RangeError("Invalid measurement");
  const { min, enter, clear, max } = bounds;
  const invalid =
    sd === 0
      ? Number(mean < min || mean >= max)
      : normalCdf((min - mean) / sd) + normalCdf((mean - max) / sd);
  return {
    enter: inRange(min, enter, mean, sd),
    hold: inRange(enter, clear, mean, sd),
    clear: inRange(clear, max, mean, sd),
    invalid,
  };
}

export function measurements(o) {
  for (const value of [
    o.loss,
    o.stray,
    o.digitalFalse,
    o.digitalMiss,
    o.shared,
  ])
    if (!(value >= 0 && value <= 1))
      throw new RangeError("Invalid probability");
  if (o.method === "pair") {
    // Occasionally both sensors draw the same opposite-reference flag.
    // This preserves each sensor's marginal contamination probability.
    // The Gaussian errors and read losses are conditionally independent.
    const both = (method, stray) => measurements({ ...o, method, stray });
    const range = both("ultrasonic", o.stray),
      light = both("light", o.stray);
    const rangeClean = both("ultrasonic", 0),
      lightClean = both("light", 0);
    const rangeCross = both("ultrasonic", 1),
      lightCross = both("light", 1);
    const agreement = (state) => {
      const match = (vote) => {
        const product = (a, b) => a[state][vote] * b[state][vote];
        return (
          (1 - o.shared) * product(range, light) +
          o.shared *
            ((1 - o.stray) * product(rangeClean, lightClean) +
              o.stray * product(rangeCross, lightCross))
        );
      };
      const enter = match("enter"),
        clear = match("clear"),
        hold = match("hold");
      return { enter, clear, hold, invalid: clamp(1 - enter - clear - hold) };
    };
    return { car: agreement("car"), empty: agreement("empty"), range, light };
  }
  if (o.method === "digital") {
    const vote = (enter) => ({
      enter: enter * (1 - o.loss),
      clear: (1 - enter) * (1 - o.loss),
      hold: 0,
      invalid: o.loss,
    });
    return { car: vote(1 - o.digitalMiss), empty: vote(o.digitalFalse) };
  }
  const bounds = limits(o.method);
  // The optical time-of-flight example uses a short-range bench geometry.
  const [carRef, emptyRef, scale, bias, sd] = {
    light: [300, 800, 1, o.lightBias, o.lightNoise],
    tof: [20, 70, 1, o.tofBias, o.tofNoise],
    ultrasonic: [
      68.6,
      205.8,
      343 / o.soundSpeed,
      o.distanceBias,
      o.distanceNoise,
    ],
  }[o.method];
  const carMean = carRef * scale + bias;
  const emptyMean = emptyRef * scale + bias;
  const car = classify(carMean, sd, bounds),
    empty = classify(emptyMean, sd, bounds);
  function mix(normal, stray) {
    return Object.fromEntries(
      Object.keys(normal).map((key) => [
        key,
        clamp(
          (1 - o.loss) * ((1 - o.stray) * normal[key] + o.stray * stray[key]) +
            (key === "invalid" ? o.loss : 0),
        ),
      ]),
    );
  }
  return {
    car: mix(car, empty),
    empty: mix(empty, car),
    carMean,
    emptyMean,
    sd,
    bounds,
    carMargin: Math.min(carMean - bounds.min, bounds.enter - carMean),
    emptyMargin: Math.min(emptyMean - bounds.clear, bounds.max - emptyMean),
  };
}

// First passage to k votes, starting with no partial run. A stationary draw
// starts each window. At each subsequent scan, copy the previous category
// with probability rho or redraw from its marginal distribution otherwise.
// Both inactive and invalid votes interrupt a run for a specific target.
export function firstRun(q, k, rho, interval, duration) {
  if (
    !Number.isInteger(k) ||
    k < 1 ||
    k > 10 ||
    !(q >= 0 && q <= 1) ||
    !(rho >= 0 && rho <= 1) ||
    !(interval > 0 && duration >= 0) ||
    !Number.isFinite(duration / interval) ||
    duration / interval > 1000000
  )
    throw new RangeError("Bad scan window");
  const n = duration / interval;
  const scans = Math.ceil(n);
  if (scans < k || !q) return { hit: 0, miss: 1, mean: null };
  const fresh = q * (1 - rho),
    repeat = rho + fresh;
  let hit = 0,
    weighted = 0,
    miss = 1;
  const state = new Float64Array(k);
  state[0] = 1;
  for (let i = 1; i <= scans; i++) {
    // A uniformly timed event admits its last scan only for the fraction
    // of phases that place that scan before the event ends.
    const coverage = Math.min(1, n - i + 1);
    const start = state[0] * (i === 1 ? q : fresh);
    const finish = k === 1 ? start : state[k - 1] * repeat;
    let reset = state[0] * (1 - (i === 1 ? q : fresh));
    for (let j = k - 1; j > 0; j--) {
      reset += state[j] * (1 - repeat);
      state[j] = j === 1 ? start : state[j - 1] * repeat;
    }
    state[0] = reset;
    hit += finish * coverage;
    weighted += finish * coverage * (i - 1 + coverage / 2) * interval;
    // Keep the tiny tail independent of 1 - hit when hit rounds to one.
    const before = miss;
    miss = 0;
    for (const p of state) miss += p;
    if (coverage < 1) miss = (1 - coverage) * before + coverage * miss;
    if (!miss) break;
  }
  return {
    hit: clamp(hit),
    miss: clamp(miss),
    mean: hit ? weighted / hit : null,
  };
}

export function estimate(o) {
  if (
    !intervals.includes(o.interval) ||
    !Number.isInteger(o.confirmations) ||
    o.confirmations < 1 ||
    o.confirmations > 5 ||
    !(o.memory >= 0) ||
    !(o.duration > 0)
  )
    throw new RangeError("Outside portable polling range");
  const m = measurements(o);
  const rho = o.memory === 0 ? 0 : Math.exp(-o.interval / o.memory);
  const run = (q, duration, k = o.confirmations) =>
    firstRun(q, k, rho, o.interval, duration);
  return {
    interval: o.interval,
    measurements: m,
    rho,
    arrival: run(m.car.enter, o.duration),
    departure: run(m.empty.clear, o.duration),
    falseOccupied: run(m.empty.enter, 3600000).hit,
    falseOpen: run(m.car.clear, 3600000).hit,
    unknownCar: run(m.car.invalid, 3600000, 3).hit,
    unknownEmpty: run(m.empty.invalid, 3600000, 3).hit,
    idealMiss: clamp(o.confirmations - o.duration / o.interval),
    idealDelay: (o.confirmations - 0.5) * o.interval,
  };
}
