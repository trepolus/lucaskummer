import { chromium } from "@playwright/test";
import { createServer } from "vite";

/** Photographs the opening, the X-ray and the journey at fixed chapters: `npm run shots`. Writes to shots/. */
const CHAPTERS = [0, 0.5, 1, 1.3, 2.6, 4, 4.7, 5];
const SCREENS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

const server = await createServer({ server: { port: 0 }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });

await Promise.all(
  Object.entries(SCREENS).map(async ([name, viewport]) => {
    const phone = name === "phone";
    const page = await browser.newPage({ viewport, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
    page.on("console", (message) => message.type() !== "debug" && console.log(name, message.text()));
    page.on("pageerror", (error) => console.log(name, error.message));
    const shoot = (label: string | number) => page.screenshot({ path: `shots/${name}-${label}.png` });
    await page.goto(url);
    await page.waitForSelector("html.scene", { timeout: 20_000 });
    await page.waitForTimeout(900);
    await shoot("training");
    await page.waitForSelector("html:not(.training)");
    await page.locator("#xray").click();
    await page.waitForTimeout(1300);
    await shoot("xray");
    await page.locator("#xray").click();
    for (const chapter of CHAPTERS) {
      await page.evaluate((at) => {
        const box = (id: string) => document.querySelector<HTMLElement>(id)!;
        const cv = box("#cv");
        const tops = [0, box("#kummer").offsetTop + (at > 1 ? innerHeight * 0.6 : 0), cv.offsetTop, cv.offsetTop + cv.offsetHeight - innerHeight, box("#works").offsetTop, document.documentElement.scrollHeight - innerHeight];
        const from = Math.floor(at);
        scrollTo({ top: tops[from]! + (at - from) * ((tops[from + 1] ?? 0) - tops[from]!), behavior: "instant" });
        // Keeps the page from settling, so that the moments in between can be photographed.
        try { document.querySelector("#stage")!.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1 })); } catch {}
      }, chapter);
      await page.waitForTimeout(chapter === 5 ? 9000 : 3600);
      await shoot(chapter);
    }
  }),
);
await browser.close();
await server.close();
