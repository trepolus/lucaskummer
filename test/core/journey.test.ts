import { describe, expect, test } from "vitest";
import { chapterAt, daylight, journeyAt, presence, scrollOf, settle, withoutMotion } from "../../src/core/journey.ts";

const tops = [0, 800, 1600, 4200, 5000, 6400];

describe("scroll position becomes a chapter, and back", () => {
  test.each([
    ["at the start", 0, 0],
    ["halfway to the second moment", 400, 0.5],
    ["exactly on a moment", 800, 1],
    ["inside the tall CV", 2900, 2.5],
    ["at the end", 6400, 5],
  ])("%s", (_, scroll, chapter) => {
    expect(chapterAt(tops, scroll)).toBeCloseTo(chapter);
    expect(scrollOf(tops, chapter)).toBeCloseTo(scroll);
  });

  test("overscrolling stays on the page", () => {
    expect(chapterAt(tops, -40)).toBe(0);
    expect(chapterAt(tops, 9000)).toBe(5);
  });
});

describe("a chapter decides what the scene shows", () => {
  test.each([
    ["LUCAS first", 0, { turn: 0, landing: 0, printed: 0, lift: 0, stroll: 0 }],
    ["a nudge does not disturb LUCAS", 0.1, { turn: 0, landing: 0, printed: 0, lift: 0, stroll: 0 }],
    ["KUMMER in the second chapter", 1, { turn: 1, landing: 0, printed: 0, lift: 0, stroll: 0 }],
    ["splats on the empty bed", 2, { turn: 1, landing: 1, printed: 0, lift: 0, stroll: 0 }],
    ["halfway through the CV", 2.5, { turn: 1, landing: 1, printed: 0.5, lift: 0, stroll: 0 }],
    ["whole print", 3, { turn: 1, landing: 1, printed: 1, lift: 0, stroll: 0 }],
    ["warren", 4, { turn: 1, landing: 1, printed: 1, lift: 1, stroll: 0 }],
    ["end of the page", 5, { turn: 1, landing: 1, printed: 1, lift: 1, stroll: 1 }],
  ])("%s", (_, chapter, expected) => {
    for (const [name, value] of Object.entries(journeyAt(chapter))) {
      expect(value, name).toBeCloseTo(expected[name as keyof typeof expected]);
    }
  });

  test.each([[0, 0], [1, 1], [3, 1], [4, 0], [5, 0]])("chapter %d has daylight %d", (chapter, light) => {
    expect(daylight(journeyAt(chapter))).toBeCloseTo(light);
  });
});

describe("page never rests between two shapes", () => {
  test.each([
    ["on LUCAS", 0, null, null, 0],
    ["one arrow key away from LUCAS", 0.05, 0, 1, 0],
    ["closer to KUMMER", 0.7, 0, 1, 1],
    ["while the splats fall", 1.6, 1, 2, 2],
    ["anywhere in the CV", 2.4, null, null, 2.4],
    ["while the warren takes shape", 3.6, 3, 4, 4],
    ["among the works", 4.4, null, null, 4.4],
  ])("%s", (_, chapter, back, forward, calm) => {
    expect(settle(chapter, "back")).toBe(back);
    expect(settle(chapter, "forward")).toBe(forward);
    expect(withoutMotion(chapter)).toBe(calm);
  });
});

test("words are there for their moments and gone in between", () => {
  expect(presence(1, "kummer")).toBe(1);
  expect(presence(1.5, "kummer")).toBe(0);
  expect(presence(2.5, "bed", "printed")).toBe(1);
  expect(presence(3.5, "bed", "printed")).toBe(0);
});
