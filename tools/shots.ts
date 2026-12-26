import { chromium } from "@playwright/test";
import { createServer } from "vite";

/** Photographs the journey at fixed chapters: `npm run shots`. Writes to shots/. */
const CHAPTERS = [0, 0.5, 0.8, 1, 1.5, 2];
const SCREENS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

const server = await createServer({ server: { port: 0 }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });

await Promise.all(
  Object.entries(SCREENS).map(async ([name, viewport]) => {
    const page = await browser.newPage({ viewport, deviceScaleFactor: name === "phone" ? 2 : 1 });
    page.on("console", (message) => message.type() !== "debug" && console.log(name, message.text()));
    page.on("pageerror", (error) => console.log(name, error.message));
    await page.goto(url);
    await page.waitForSelector("html.scene", { timeout: 20_000 });
    for (const chapter of CHAPTERS) {
      await page.evaluate((at) => {
        const tops = [...document.querySelectorAll<HTMLElement>(".chapter")].map(
          (element) => element.offsetTop + (element.offsetHeight - innerHeight) / 2,
        );
        const from = Math.floor(at);
        scrollTo({ top: tops[from]! + (at - from) * ((tops[from + 1] ?? 0) - tops[from]!), behavior: "instant" });
        // Keeps the page from settling, so that the moments in between can be photographed.
        document.querySelector("#stage")!.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1 }));
      }, chapter).catch(() => undefined);
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `shots/${name}-${chapter}.png` });
    }
  }),
);
await browser.close();
await server.close();
