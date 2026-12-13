import { test, expect } from "@playwright/test";
const tabs = ["enforcement", "driver", "admin", "sensor"];
test("tour plays, pauses on dismiss, and returns focus", async ({ page }) => {
  await page.goto("/");
  const play = page.locator(".play");
  await play.click();
  await expect(page.locator("dialog video")).toBeVisible();
  await expect
    .poll(() => page.locator("video").evaluate((v) => v.currentTime))
    .toBeGreaterThan(0);
  expect(await page.locator("video").evaluate((v) => v.duration)).toBeCloseTo(
    45,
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
test("keyboard navigation, deep links and staff credits", async ({ page }) => {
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
  await page.locator("summary").click();
  await expect(page.locator("dl")).toContainText("Omar Waked");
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
