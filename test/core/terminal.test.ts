import { expect, test } from "vitest";
import { film, frame, SECONDS } from "../../src/terminal/film.ts";
import { COLUMNS, ROWS } from "../../src/terminal/letters.ts";
import { overview } from "../../src/terminal/overview.ts";
import worker, { guestOf } from "../../worker/index.ts";

const plain = (text: string): string => text.replace(/\x1b\[[\d;]*[A-Za-z]/g, "");
const env = { ASSETS: { fetch: async () => new Response("<html>", { headers: { "Content-Security-Policy": "x" } }) } };
const ask = (path: string, headers: Record<string, string>, method = "GET") =>
  worker.fetch(new Request(`https://x.test${path}`, { method, headers }), env);

test.each([
  ["terminal", "curl/8.7.1", "*/*"],
  ["terminal", "Wget/1.25", "*/*"],
  ["reader", "axios", "text/markdown, text/html, */*"],
  ["reader", "some agent", "text/markdown"],
  ["browser", "Mozilla/5.0 Safari", "text/html,application/xhtml+xml,*/*;q=0.8"],
  ["browser", "Mozilla/5.0 (compatible; Googlebot/2.1)", "text/html, text/markdown;q=0.5"],
  ["browser", "WhatsApp/2.23", "*/*"],
  ["browser", "Mozilla/5.0 (like curl)", "*/*"],
] as const)("%s: %s", (guest, agent, accept) => {
  expect(guestOf(new Headers({ "user-agent": agent, accept }))).toBe(guest);
});

test("overview and film fit into a window of 80 characters", () => {
  for (const line of plain(overview()).split("\n")) expect([...line].length).toBeLessThanOrEqual(80);
  for (const picture of film()) expect(plain(picture).trimStart().split("\n").length).toBeLessThanOrEqual(ROWS + 1);
  expect(plain(frame(2)).split("\n")[0]!.length).toBe(COLUMNS + 2);
});

test("film ends on KUMMER, and is short", () => {
  expect([...film()].at(-1)).toContain(frame(Infinity));
  expect(frame(2)).not.toBe(frame(Infinity));
  expect(SECONDS).toBeLessThan(10);
});

test("browsers get the page with its headers, others their text", async () => {
  const page = await ask("/", { "user-agent": "Mozilla/5.0", accept: "text/html" });
  expect(await page.text()).toBe("<html>");
  expect(page.headers.get("Content-Security-Policy")).toBe("x");
  expect(page.headers.get("Vary")).toContain("User-Agent");
  expect(plain(await (await ask("/", { "user-agent": "curl/8" })).text())).toContain("Thoughtworks");
  const note = await ask("/", { accept: "text/markdown" });
  expect(note.headers.get("Content-Type")).toContain("text/markdown");
  expect(await note.text()).toContain("# Lucas Kummer");
  expect((await ask("/", {}, "POST")).status).toBe(405);
  expect(await (await ask("/live", { "user-agent": "curl/8" }, "HEAD")).text()).toBe("");
});
