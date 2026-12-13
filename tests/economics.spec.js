import { test, expect } from "@playwright/test";
import { scans, visit } from "../public/lab/economics.js";
import assert from "node:assert/strict";
test.use({ channel: process.env.BROWSER_CHANNEL ?? "chromium" });
const campus = {
  scan: 60000,
  votes: 3,
  stay: 45,
  rate: 2,
  arrivals: 100,
  unpaid: 20,
};
test("Campus driver, missed payment and vacancy have different accounting bases", () => {
  const v = visit(campus);
  assert.equal(v.miss, 0);
  assert.equal(v.gross, 150);
  assert.equal(v.mean, 150000);
  assert.equal(v.exposure, 25 / 3);
  assert.equal(v.missed.toFixed(2), "1.67");
  assert.equal(v.opportunity, v.exposure);
  assert.equal(visit({ ...campus, unpaid: 0 }).missed, 0);
  assert.equal(visit({ ...campus, unpaid: 100 }).missed, v.exposure);
  const short = visit({ ...campus, scan: 300000, stay: 10 });
  assert.equal(short.miss, 1);
  assert.equal(short.stale, 0);
  assert.equal(short.opportunity, 0);
  assert.equal(short.exposure, short.gross);
});
test("Independent phase sampling checks unseen time and vacancy on the same clock", () => {
  for (const scan of scans)
    for (const votes of [1, 2, 3, 4, 5])
      for (const stay of [1, 3, 9, 10, 11, 13, 20, 45, 480]) {
        const length = stay * 60000,
          n = 1200;
        let unseen = 0,
          stale = 0,
          hits = 0;
        for (let i = 0; i < n; i++) {
          const wait = ((i + 0.5) * scan) / n,
            confirmation = wait + (votes - 1) * scan;
          unseen += Math.min(length, confirmation);
          if (confirmation >= length) continue;
          hits++;
          const next = Math.ceil((length - wait) / scan);
          stale += wait + (next + votes - 1) * scan - length;
        }
        const v = visit({ ...campus, scan, stay, votes });
        assert.ok(Math.abs(v.hit - hits / n) < 1e-10);
        assert.ok(Math.abs(v.unseen - unseen / n) < 1e-6);
        assert.ok(Math.abs(v.stale - stale / n) < 1e-6);
        assert.ok(v.missed <= v.exposure && v.exposure < v.gross + 1e-10);
      }
});
test("Invalid assumptions are rejected at the calculation boundary", () => {
  for (const change of [
    { stay: 0 },
    { rate: NaN },
    { unpaid: 101 },
    { scan: 0 },
    { votes: 1.5 },
    { arrivals: -1 },
  ])
    assert.throws(() => visit({ ...campus, ...change }), RangeError);
});
test("Compare short stops, edit billing, reset and keep the accuracy test separate", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lab/");
  const find = (id) => page.locator("#" + id);
  await expect(find("missed")).toHaveText("$1.67");
  await page.locator('[data-stay="10"]').click();
  await page.locator('[data-scan="240000"]').click();
  await expect(find("whole")).toHaveText("50%");
  await expect(find("clock-start")).toContainText("9.5 min");
  await expect(find("exposure")).toHaveText("$31.67");
  await expect(find("opportunity")).toHaveText("$18.33");
  await page.locator('[data-scan="300000"]').click();
  await expect(find("whole")).toHaveText("100%");
  await expect(find("opportunity")).toHaveText("$0.00");
  await find("visit-votes").selectOption("1");
  await expect(find("whole")).toHaveText("0%");
  await find("unpaid").press("Home");
  await expect(find("missed")).toHaveText("$0.00");
  await find("stay").fill("");
  await expect(find("whole")).toBeHidden();
  await find("stay").fill("60");
  await find("rate").fill("2.35");
  await find("arrivals").fill("1000");
  await expect(find("fare")).toContainText("$2,350.00");
  await page.locator('[data-stay="480"]').click();
  await expect(find("stay")).toHaveValue("480");
  await page.locator("#visit-settings button[type=reset]").click();
  await expect(find("missed")).toHaveText("$1.67");
  await find("technical-link").click();
  await expect(find("miss")).toHaveText("0.0144%");
  await find("interval").selectOption("750");
  await expect(find("miss")).toHaveText("100%");
  await expect(find("whole")).toHaveText("0%");
  for (const width of [320, 390, 680, 681, 980, 981, 1150, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("a long stay can register despite a stale sign and an impossible volume", async ({
  page,
}) => {
  await page.goto("/lab/");
  await page.locator('[data-stay="480"]').click();
  await page.locator('[data-scan="300000"]').click();
  await expect(page.locator("#whole")).toHaveText("0%");
  await expect(page.locator("#fit")).toContainText("map can lag");
  await page.locator("#apply-scan").click();
  await expect(page.locator("#wait-range")).toHaveText("2 s – 3 s");
  await expect(page.locator("#fit")).toContainText("can meet");
  await page.locator("#arrivals").fill("361");
  await expect(page.locator("#capacity")).toContainText("at least 121 spaces");
  await page.locator("#target").selectOption("1000");
  await page.locator("#visit-votes").selectOption("5");
  await expect(page.locator("#apply-scan")).toBeHidden();
  await expect(page.locator("#advice")).toContainText("None of the listed");
  await page.locator("#visit-settings button[type=reset]").click();
  await expect(page.locator("#target")).toHaveValue("10000");
  await expect(page.locator("#capacity")).toContainText("37.5 min");
});
