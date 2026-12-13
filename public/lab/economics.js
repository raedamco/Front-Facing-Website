// This is a timing experiment. It does not call the noisy, short-deadline
// classifier in model.js. Inputs use minutes, USD/hour and milliseconds.
export const scans = [
  250, 1000, 10000, 30000, 60000, 120000, 240000, 300000, 600000,
];

export function visit({ stay, rate, arrivals, unpaid, scan, votes }) {
  if (
    ![stay, rate, arrivals, unpaid, scan, votes].every(Number.isFinite) ||
    !Number.isInteger(stay) ||
    stay < 1 ||
    stay > 1440 ||
    rate < 0 ||
    rate > 100 ||
    !Number.isInteger(arrivals) ||
    arrivals < 1 ||
    arrivals > 100000 ||
    unpaid < 0 ||
    unpaid > 100 ||
    !scans.includes(scan) ||
    !Number.isInteger(votes) ||
    votes < 1 ||
    votes > 5
  )
    throw new RangeError("Invalid visit assumptions");
  // The first scan has a uniformly distributed phase within the interval.
  const duration = stay * 60000,
    low = (votes - 1) * scan,
    high = votes * scan;
  const hit = Math.min(1, Math.max(0, (duration - low) / scan));
  const miss = 1 - hit;
  const before = hit * (low + (hit * scan) / 2);
  const unseen = before + miss * duration;
  // For a partial catch, only early phases qualify. At departure these
  // phases fall in the last fraction of the same periodic scan cycle.
  const stale = hit * (high - (hit * scan) / 2);
  const dailyCharge = (ms) => (arrivals * rate * ms) / 3600000;
  const gross = dailyCharge(duration);
  const exposure = dailyCharge(unseen);
  return {
    low,
    high,
    hit,
    miss,
    mean: (low + high) / 2,
    unseen,
    stale,
    before,
    gross,
    exposure,
    missed: exposure * (unpaid / 100),
    opportunity: dailyCharge(stale),
  };
}
