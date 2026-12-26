import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

/** Films a slow scroll through the page and measures the frame rate: `npm run film`. Writes shots/film.webm. */
const SECONDS = 30;

await mkdir("shots", { recursive: true });
const server = await createServer({ server: { port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
await page.goto(server.resolvedUrls!.local[0]!);
await page.waitForSelector("html.scene");
await page.waitForSelector("html:not(.training)");

const travel = (seconds: number): Promise<number[]> =>
  page.evaluate(
    (duration) =>
      new Promise<number[]>((done) => {
        const end = document.documentElement.scrollHeight - innerHeight;
        const frames: number[] = [];
        const start = performance.now();
        let last = start;
        const step = (now: number): void => {
          frames.push(now - last);
          last = now;
          const share = Math.min(1, (now - start) / 1000 / duration);
          // Slower through the turn and the fall, quicker through the print.
          scrollTo({ top: end * share, behavior: "instant" });
          if (share < 1) requestAnimationFrame(step);
          else done(frames.slice(2).sort((a, b) => a - b));
        };
        requestAnimationFrame(step);
      }),
    seconds,
  );

const frames = await travel(12);
const at = (share: number): string => frames[Math.floor(frames.length * share)]!.toFixed(1);
console.log(`frame time in ms: median ${at(0.5)}, 95 % ${at(0.95)}, worst ${at(0.999)}`);

await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
await page.reload({ waitUntil: "commit" });
await page.screencast.start({ path: "shots/film.webm", size: { width: 1280, height: 800 } });
await page.waitForSelector("html.scene:not(.training)");
await page.waitForTimeout(2600);
await travel(SECONDS);
await page.waitForTimeout(900);
await page.screencast.stop();
await browser.close();
await server.close();
