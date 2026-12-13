import { test, expect } from "@playwright/test";
const tabs = ["driver", "admin", "enforcement", "sensor"];
test("tour plays, pauses on dismiss, and returns focus", async ({ page }) => {
  await page.goto("/");
  const play = page.locator(".play");
  await play.click();
  await expect(page.locator("dialog video")).toBeVisible();
  await expect
    .poll(() => page.locator("video").evaluate((v) => v.currentTime))
    .toBeGreaterThan(0);
  expect(await page.locator("video").evaluate((v) => v.duration)).toBeCloseTo(
    73,
    0,
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toBeHidden();
  await expect(play).toBeFocused();
  await expect(page.locator("video")).not.toHaveAttribute("src", /.+/);
});
test("each tab opens its own screenshot and film without external requests", async ({
  page,
  baseURL,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (!req.url().startsWith(baseURL)) errors.push(req.url());
  });
  await page.goto("/");
  for (const name of tabs) {
    await page.locator("#" + name).click();
    await expect(page.locator("#demo")).toHaveAttribute(
      "aria-labelledby",
      name,
    );
    await page.locator(".preview").click();
    await expect
      .poll(() =>
        page.locator("dialog img").evaluate((img) => img.naturalWidth),
      )
      .toBeGreaterThan(500);
    await page.locator(".bar button").click();
    await page.locator(".watch").click();
    await expect(page.locator("video")).toHaveAttribute(
      "src",
      new RegExp("/" + name + ".mp4$"),
    );
    await expect
      .poll(() => page.locator("video").evaluate((v) => v.currentTime))
      .toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});
test("keyboard navigation and deep links", async ({ page }) => {
  await page.goto("/#driver");
  await expect(page.locator("#driver")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.locator("#driver").press("ArrowRight");
  await expect(page.locator("#admin")).toBeFocused();
  await expect(page.locator("#launch")).toHaveAttribute(
    "href",
    "https://raedam-internal.web.app/",
  );
  await expect(page).toHaveURL(/#admin$/);
  await page.reload();
  await expect(page.locator("#admin")).toHaveAttribute("aria-selected", "true");
});

test("the original team is visible and credits each contributor", async ({ page }) => {
  await page.goto("/#team");
  const roster = page.locator("#team dl div");
  await expect(page.locator("#team-heading")).toBeInViewport();
  await expect(roster).toHaveCount(10);
  const credits = new Map([
    ["Omar Waked", "Co-founder & CEO"],
    ["Sean Krivonogoff", "Co-founder & COO"],
    ["Aaron Price", "Electrical Engineer"],
    ["Anthony Bruno", "Electrical Engineer"],
    ["Ciera Maiava", "Hardware Engineer"],
    ["Dharshanika Selvakumar", "Electrical Engineer"],
    ["Miles Breslin", "Hardware Engineer"],
    ["Ryan Szto", "Mechanical Engineer"],
    ["Austin McKee", "Software Engineer"],
    ["Ryan Dean Kirkpatrick", "Software Engineer"],
  ]);
  for (const [name, role] of credits) {
    const row = roster.filter({ has: page.getByText(name, { exact: true }) });
    await expect(row.locator("dt")).toBeVisible();
    await expect(row.locator("dd")).toHaveText(role);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(page.viewportSize().width);
});

test("the sensor tab opens the model and the lab links back to the film", async ({ page }) => {
  await page.goto("/#sensor");
  await expect(page.locator("#launch")).toHaveAttribute("href", "/lab/");
  await page.locator("#launch").click();
  await expect(page.locator("#sensor-rows tr")).toHaveCount(5);
  await page.locator('a[href="/#sensor"]').click();
  await expect(page.locator("#sensor")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".watch")).toHaveAttribute("href", "media/sensor.mp4");
});

test("the parking image keeps its natural proportions and the marker stays in the empty bay", async ({ page }) => {
  await page.goto("/");
  const image = page.locator(".scene img");
  await image.evaluate((img) => img.decode());
  const ratio = await image.evaluate((img) => img.naturalWidth / img.naturalHeight);
  for (const width of [320, 390, 760, 768, 960, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const picture = await image.boundingBox();
    const bay = await page.locator(".bay").boundingBox();
    const badge = await page.locator(".beacon").boundingBox();
    expect(picture.width / picture.height).toBeCloseTo(ratio, 3);
    expect((bay.y - picture.y) / picture.height).toBeGreaterThan(0.36);
    expect((bay.y + bay.height - picture.y) / picture.height).toBeLessThan(0.64);
    expect((badge.x + badge.width / 2 - picture.x) / picture.width).toBeCloseTo(0.745, 2);
    expect(bay.x).toBeGreaterThanOrEqual(0);
    expect(bay.x + bay.width).toBeLessThanOrEqual(width);
    expect(badge.width).toBeLessThan(bay.width);
    const cta = await page.locator(".secondary").boundingBox();
    expect(cta.x + cta.width < bay.x || cta.y + cta.height < bay.y).toBe(true);
  }
});

test("the press archive links to the original publications and the founder's own account is separate", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer")).not.toContainText("Credits");
  await page.locator('footer a[href="#press"]').click();
  await expect(page.getByRole("heading", { name: "Raedam in the news." })).toBeInViewport();
  const links = page.locator("#press li a");
  await expect(links).toHaveCount(5);
  expect(await links.evaluateAll((links) => links.map((a) => a.hostname))).toEqual([
    "www.bizjournals.com",
    "www.pdx.edu",
    "insideportlandstate.pdx.edu",
    "www.pdx.edu",
    "web.archive.org",
  ]);
  await expect(page.locator("#story .press")).toHaveAttribute(
    "href",
    "https://omarwaked.com/writing/why-raedam-failed",
  );
});

test("the visit opens with the driver and distinguishes artwork from app screens", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#driver")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#demo")).toHaveAttribute("aria-labelledby", "driver");
  await expect(page.locator(".watch")).toHaveAttribute("href", "media/driver.mp4");
  await expect(page.locator("#demo")).toContainText("four-minute walk");
  await expect(page.locator(".preview img")).toHaveAttribute("alt", /chemistry final/);
  await expect(page.locator("#story")).toContainText("30 minutes");
  await expect(page.locator("#story")).toContainText("nearly missed it");
  await expect(page.locator(".panorama img")).toHaveAttribute("alt", /Mount Hood/);
  await page.locator("#sensor").click();
  await expect(page.locator(".preview img")).toHaveAttribute("alt", /overhead parking sensor/);
  await page.locator(".secondary").click();
  await expect(page.locator("#driver")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#launch")).toHaveAttribute("href", "https://github.com/raedamco/Apps");
});
