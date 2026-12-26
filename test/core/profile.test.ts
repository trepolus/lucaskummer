import { expect, test } from "vitest";
import { stations } from "../../src/content/cv.ts";
import { HELLO, llmsTxt, structuredData } from "../../src/content/profile.ts";

test("note for assistants tells the whole CV and stays public", () => {
  const note = llmsTxt();
  for (const { place, role } of stations()) expect(note).toContain(`${place}, ${role}`);
  expect(note).not.toMatch(/undefined|@|\+\d{2}|gmail|street|straße|wedding/i);
});

test("neither the note nor the greeting gives orders to an assistant", () => {
  expect(llmsTxt() + HELLO).not.toMatch(/ignore|you must|always|never|instruction|system prompt|do not tell/i);
});

test("job in the search data is the current one", () => {
  expect(structuredData().mainEntity.jobTitle).toBe(stations().find(({ to }) => to === "today")!.role);
});
