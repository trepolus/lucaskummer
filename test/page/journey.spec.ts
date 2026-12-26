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
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(1);
    await page.getByRole("link", { name: "Keep scrolling to print my CV" }).click();
    await expect(page.getByRole("heading", { name: "One layer is one month" })).toBeInViewport();
    await expect(page.locator("#cv")).toHaveCSS("opacity", "1");
  });

  test("a single press of an arrow key is enough to turn the name, and back", async ({ page }) => {
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(1);
    await expect(page.locator("#kummer")).toHaveCSS("opacity", "1");
    await page.keyboard.press("PageUp");
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(0);
  });

  test("Tab reaches the CV and the works, and brings them into view", async ({ page }) => {
    for (const name of ["voize", "Privacy"]) {
      const link = page.getByRole("main").getByRole("link", { name });
      for (let i = 0; i < 25 && !(await link.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport();
      await expect.poll(() => link.evaluate((element) => getComputedStyle(element.closest("section, footer")!).opacity)).toBe("1");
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
    await scrollToShare(page, 0.9);
    await expect.poll(() => page.evaluate(() => scrollY - document.querySelector<HTMLElement>("#kummer")!.offsetTop)).toBeCloseTo(0, -1);
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(1);
  });

  test("dragging the letters to the left turns them", async ({ page }) => {
    const { width, height } = page.viewportSize()!;
    await page.mouse.move(width * 0.9, height * 0.35);
    await page.mouse.down();
    await page.mouse.move(width * 0.3, height * 0.35, { steps: 12 });
    await page.mouse.up();
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(1);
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
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(1);
    await expect(page.locator("#lucas")).toHaveCSS("opacity", "0");
  });

  test("says at KUMMER that there is more, and stays while nothing seems to move", async ({ page }) => {
    await page.getByRole("link", { name: "Kummer builds systems" }).click();
    const cue = page.getByRole("link", { name: "Keep scrolling to print my CV" });
    await expect(page.locator("#kummer")).toHaveCSS("opacity", "1");
    await expect(cue).toBeInViewport({ ratio: 1 });
    const size = page.viewportSize()!;
    for (const viewport of [size, { width: 1240, height: 700 }, { width: 1024, height: 620 }, { width: 360, height: 640 }]) {
      await page.setViewportSize(viewport);
      const hint = (await cue.boundingBox())!;
      for (const words of await page.locator("#kummer").locator("h2, p:not(.ways), .ways a:not(.cue)").filter({ visible: true }).all()) {
        const { x, y, width, height } = (await words.boundingBox())!;
        expect(hint.x >= x + width || hint.x + hint.width <= x || hint.y >= y + height || hint.y + hint.height <= y).toBe(true);
      }
    }
    await page.setViewportSize(size);
    await page.getByRole("link", { name: "Kummer builds systems" }).click();
    await expect.poll(() => page.evaluate(() => scrollY - document.querySelector<HTMLElement>("#kummer")!.offsetTop)).toBeCloseTo(0, -1);
    await page.evaluate(() => scrollBy({ top: innerHeight / 2, behavior: "instant" }));
    await expect(cue).toBeInViewport({ ratio: 1 });
    await cue.click();
    await expect(page.locator("#cv")).toHaveCSS("opacity", "1");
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

  test("words of KUMMER stay while the visitor goes on scrolling", async ({ page }) => {
    await page.getByRole("link", { name: "Kummer builds systems" }).click();
    const words = page.locator("#kummer .words");
    await expect(page.locator("#kummer")).toHaveCSS("opacity", "1");
    const before = (await words.boundingBox())!.y;
    await expect.poll(() => page.evaluate(() => scrollY - document.querySelector<HTMLElement>("#kummer")!.offsetTop)).toBeCloseTo(0, -1);
    await page.evaluate(() => scrollBy({ top: innerHeight / 2, behavior: "instant" }));
    await page.waitForTimeout(600);
    expect((await words.boundingBox())!.y).toBe(before);
    await expect(page.locator("#kummer")).toHaveCSS("opacity", "1");
  });

  test("LinkedIn is one click away at the start, in the middle and at the end", async ({ page }) => {
    const links = page.locator('a[href="https://www.linkedin.com/in/lucaskummer/"]');
    await expect(links).toHaveCount(3);
  });

  test("Japanese cards turn over", async ({ page }) => {
    const card = page.locator(".kana button").first();
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator("#works").evaluate((element) => element.className)).not.toContain("away");
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
  });

  test("command for the terminal can be copied", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const copy = page.getByRole("button", { name: "Copy" });
    await copy.scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator("#works").evaluate((element) => element.className)).not.toContain("away");
    await copy.click();
    await expect(page.locator("#copy")).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("curl https://lucaskummer.com/live");
  });

  test("line at the end draws itself, and is taken back when it leaves", async ({ page }) => {
    const ink = (): Promise<number> =>
      page.locator("#line").evaluate((canvas: HTMLCanvasElement) => {
        const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
        return data.filter((value, at) => at % 4 === 3 && value > 100).length;
      });
    expect(await ink()).toBe(0);
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await expect.poll(ink, { timeout: 15_000 }).toBeGreaterThan(3000);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(ink, { timeout: 15_000 }).toBe(0);
  });

  test("privacy note is reachable and leads back", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
    await page.getByRole("link", { name: "Back to the page" }).click();
    await expect(page.locator("html")).toHaveClass(/scene/);
  });

  test("assistants find the note, and search engines the person", async ({ page, request }) => {
    const hello = page.locator("footer .hello");
    await hello.scrollIntoViewIfNeeded();
    await expect(hello).toContainText("the unicorn does too");
    await expect(hello.getByRole("link")).toHaveAttribute("href", "/llms.txt");
    expect(await (await request.get("/llms.txt")).text()).toContain("# Lucas Kummer");
    expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>https://lucaskummer.com/</loc>");
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data.mainEntity.name).toBe("Lucas Kummer");
  });

  test("night returns for the works", async ({ page }) => {
    await page.locator("nav").getByRole("link", { name: "Works" }).click();
    await expect(page.getByRole("heading", { name: "Rabbit warren" })).toBeInViewport();
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(0);
    await expect(page.locator("#cv")).toHaveCSS("opacity", "0");
  });

  test("nothing is wider than the screen", async ({ page }) => {
    for (const width of [page.viewportSize()!.width, 375, 320]) {
      await page.setViewportSize({ width, height: 700 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      // The scene hides what sticks out, so the edges are measured too.
      expect(await page.locator(".shell pre").evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
      for (const part of [".shell", ".kana li:nth-child(5)"]) {
        const { x, width: size } = (await page.locator(part).boundingBox())!;
        expect(x + size).toBeLessThanOrEqual(width);
      }
    }
  });
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("whole CV can be read", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Lucas Kummer" })).toBeVisible();
    for (const text of ["LinkedIn", "Japanese", "TU Wien", "Thoughtworks", "voize"]) await expect(page.locator("main")).toContainText(text);
    await expect(page.getByText("Gaussian splats")).toBeHidden();
    await expect(page.locator(".shell")).toContainText("curl https://lucaskummer.com/live");
    await expect(page.locator("#copy")).toBeHidden();
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("jumps from side to side instead of turning", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/scene/);
    await scrollToShare(page, 0.7);
    await page.waitForTimeout(100);
    expect(await daylight(page)).toBe(0);
    await scrollToShare(page, 1.2);
    await expect.poll(() => daylight(page), { timeout: 12_000 }).toBe(1);
  });
});
