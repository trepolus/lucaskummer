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
    await expect(page.getByRole("link", { name: "Lucas makes things" })).toHaveAttribute("aria-current", "location");
    expect(errors).toEqual([]);
  });

  test("keyboard reaches the other side and the CV", async ({ page }) => {
    await page.getByRole("link", { name: "Kummer builds systems" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => daylight(page)).toBe(1);
    await page.getByRole("link", { name: /See my CV/ }).click();
    await expect(page.getByRole("heading", { name: "One layer is one month" })).toBeInViewport();
    await expect(page.locator("#cv")).toHaveCSS("opacity", "1");
  });

  test("a single press of an arrow key is enough to turn the name, and back", async ({ page }) => {
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => daylight(page)).toBe(1);
    await expect.poll(() => page.evaluate(() => scrollY / innerHeight)).toBeCloseTo(1, 2);
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => daylight(page)).toBe(0);
  });

  test("Tab reaches the CV and the works, and brings them into view", async ({ page }) => {
    for (const name of ["voize", "See MousePods"]) {
      const link = page.getByRole("main").getByRole("link", { name });
      for (let i = 0; i < 25 && !(await link.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport();
      await expect.poll(() => link.evaluate((element) => getComputedStyle(element.closest("section")!).opacity)).toBe("1");
    }
  });

  test("address with a place opens there", async ({ page }) => {
    await page.goto("about:blank");
    await page.goto("/#works");
    await expect(page.getByRole("heading", { name: "Rabbit warren" })).toBeInViewport();
  });

  test("CV fits into low windows", async ({ page }) => {
    for (const [width, height] of [[1280, 600], [1024, 700], [844, 390], [1440, 820]] as const) {
      await page.setViewportSize({ width, height });
      const overflow = await page.locator(".panel").evaluate((panel) => {
        const [first, last] = [panel.firstElementChild!, panel.querySelector("li:last-child")!];
        const top = panel.getBoundingClientRect().top;
        return { above: first.getBoundingClientRect().top - top, below: panel.clientHeight - (last.getBoundingClientRect().bottom - top) };
      });
      expect(overflow.above, `${width} x ${height}`).toBeGreaterThan(40);
      expect(overflow.below, `${width} x ${height}`).toBeGreaterThanOrEqual(0);
    }
  });

  test("X-ray ends with the name", async ({ page }) => {
    await page.getByRole("button", { name: "X-ray the paint" }).click();
    await page.keyboard.press("End");
    await expect(page.locator("html")).not.toHaveClass(/xray/);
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
    await page.evaluate(() => scrollTo({ top: document.querySelector<HTMLElement>("#works")!.offsetTop, behavior: "instant" }));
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

  test("whole CV stands beside the print, and a click prints up to a station", async ({ page }) => {
    await page.locator("nav").getByRole("link", { name: "CV" }).click();
    const places = ["voize", "Thoughtworks", "INSA Lyon", "IBM", "TechTalk", "TU Wien"];
    for (const place of places) await expect(page.locator("#cv").getByRole("link", { name: place })).toBeInViewport({ ratio: 1 });
    await page.locator("#cv").getByRole("link", { name: "IBM" }).click();
    await expect(page.locator("#layer")).toHaveText("Layer 24, September 2016");
    await expect(page.locator("[data-station=ibm]")).toHaveClass(/current/);
    await expect(page.locator("[data-station=voize]")).toHaveCSS("--done", "0.000");
  });

  test("X-ray shows the figures behind the paint and goes away again", async ({ page }) => {
    await expect(page.locator("html")).not.toHaveClass(/training/);
    const button = page.getByRole("button", { name: "X-ray the paint" });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#readout")).toContainText(/sorted back to front in [\d.]+ ms/);
    await button.click();
    await expect(page.locator("html")).not.toHaveClass(/xray/);
  });

  test("night returns for the works", async ({ page }) => {
    await page.locator("nav").getByRole("link", { name: "Works" }).click();
    await expect(page.getByRole("heading", { name: "Rabbit warren" })).toBeInViewport();
    await expect.poll(() => daylight(page)).toBe(0);
    await expect(page.locator("#cv")).toHaveCSS("opacity", "0");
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
    for (const text of ["MousePods", "TU Wien", "Thoughtworks", "voize"]) await expect(page.locator("main")).toContainText(text);
    await expect(page.getByText("Gaussian splats")).toBeHidden();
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
