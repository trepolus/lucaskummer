import { expect, type Page, test } from "@playwright/test";

const daylight = (page: Page): Promise<number> =>
  page.evaluate(() => Number(document.documentElement.style.getPropertyValue("--daylight")));

const scrollToShare = (page: Page, share: number): Promise<void> =>
  page.evaluate((pages) => scrollTo({ top: innerHeight * pages, behavior: "instant" }), share);

test.describe("with the scene", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/scene/);
  });

  test("opens on LUCAS without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/scene/);
    expect(await daylight(page)).toBe(0);
    await expect(page.getByRole("link", { name: "Lucas makes things" })).toHaveAttribute("aria-current");
    expect(errors).toEqual([]);
  });

  test("keyboard reaches the other side and the CV", async ({ page }) => {
    await page.getByRole("link", { name: "Kummer builds systems" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => daylight(page)).toBe(1);
    await page.getByRole("link", { name: /See my CV/ }).click();
    await expect(page.getByRole("heading", { name: "One layer is one month" })).toBeInViewport();
  });

  test("never rests halfway through the turn", async ({ page }) => {
    await scrollToShare(page, 0.6);
    await expect.poll(() => page.evaluate(() => scrollY / innerHeight)).toBeCloseTo(1, 1);
    await expect.poll(() => daylight(page)).toBe(1);
  });

  test("dragging the letters to the left turns them", async ({ page }) => {
    const { width, height } = page.viewportSize()!;
    await page.mouse.move(width * 0.9, height * 0.35);
    await page.mouse.down();
    await page.mouse.move(width * 0.3, height * 0.35, { steps: 12 });
    await page.mouse.up();
    await expect.poll(() => daylight(page)).toBe(1);
  });

  test("prints the last layer in the current month", async ({ page }) => {
    await page.locator("#more").scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date());
    await expect(page.locator("#layer span")).toHaveText(month);
  });

  test("says how to go on, until the visitor does", async ({ page }) => {
    const cue = page.getByRole("link", { name: "Scroll to turn the name" });
    await expect(cue).toBeInViewport({ ratio: 1 });
    await cue.click();
    await expect.poll(() => daylight(page)).toBe(1);
    await expect(page.locator("#lucas")).toHaveCSS("opacity", "0");
  });

  test("nothing is wider than the screen", async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("whole CV can be read", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Lucas Kummer" })).toBeVisible();
    for (const text of ["MousePods", "131,072 Gaussian splats", "TU Wien", "Thoughtworks", "voize"]) await expect(page.locator("main")).toContainText(text);
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("jumps from side to side instead of turning", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/scene/);
    await scrollToShare(page, 0.45);
    await page.waitForTimeout(100);
    expect(await daylight(page)).toBe(0);
    await scrollToShare(page, 0.7);
    await expect.poll(() => daylight(page)).toBe(1);
  });
});
