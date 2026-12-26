import { describe, expect, test } from "vitest";
import { chapterAt, daylight, journeyAt, presence, scrollOf, settle, travel, withoutMotion } from "../../src/core/journey.ts";

const tops = [
  { from: 0, to: 0 }, { from: 800, to: 1300 }, { from: 2100, to: 2100 },
  { from: 4700, to: 4700 }, { from: 5500, to: 5500 }, { from: 6900, to: 6900 },
];

describe("scroll position becomes a chapter, and back", () => {
  test.each([
    ["at the start", 0, 0],
    ["halfway to the second moment", 400, 0.5],
    ["exactly on a moment", 800, 1],
    ["halfway from the second to the third", 1700, 1.5],
    ["inside the tall CV", 3400, 2.5],
    ["at the end", 6900, 5],
  ])("%s", (_, scroll, chapter) => {
    expect(chapterAt(tops, scroll)).toBeCloseTo(chapter);
    expect(scrollOf(tops, chapter)).toBeCloseTo(scroll);
  });

  test("a moment that lasts stands still", () => {
    expect(chapterAt(tops, 1000)).toBe(1);
    expect(chapterAt(tops, 1300)).toBe(1);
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
  expect(presence(1.15, "kummer")).toBeGreaterThan(0.8);
  expect(presence(1.5, "kummer")).toBe(0);
  expect(presence(2.5, "bed", "printed")).toBe(1);
  expect(presence(3.5, "bed", "printed")).toBe(0);
});

describe("scene follows the visitor at its own pace", () => {
  const seconds = (from: number, to: number): number => {
    let shown = from;
    let frames = 0;
    while (shown !== to && frames < 6000) {
      const before = shown;
      shown = travel(shown, to, 1 / 60);
      expect(Math.sign(shown - before)).toBe(Math.sign(to - from));
      frames++;
    }
    return frames / 60;
  };

  test("turn from LUCAS to KUMMER takes long enough to be seen, in both directions", () => {
    expect(seconds(0, 1)).toBeGreaterThan(2.2);
    expect(seconds(0, 1)).toBeLessThan(5);
    expect(seconds(1, 0)).toBeGreaterThan(2.2);
  });

  test("long jumps do not make anyone wait", () => expect(seconds(0, 4)).toBeLessThan(6));
  test("nothing moves at the goal", () => expect(travel(2, 2, 1 / 60)).toBe(2));
});
