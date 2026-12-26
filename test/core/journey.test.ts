import { describe, expect, test } from "vitest";
import { chapterAt, journeyAt, settle } from "../../src/core/journey.ts";

const tops = [0, 800, 1600, 2600];
const stops = [63, 131, 147];

describe("scroll position becomes a chapter", () => {
  test.each([
    ["above the page", -40, 0],
    ["at the start", 0, 0],
    ["halfway to the second chapter", 400, 0.5],
    ["exactly on a chapter", 800, 1],
    ["inside a taller chapter", 2100, 2.5],
    ["past the end", 9000, 3],
  ])("%s", (_, scroll, chapter) => expect(chapterAt(tops, scroll)).toBeCloseTo(chapter));
});

describe("a chapter decides what the scene shows", () => {
  test.each([
    ["LUCAS first", 0, { turn: 0, landing: 0, layers: 0 }],
    ["a nudge does not disturb LUCAS", 0.1, { turn: 0, landing: 0, layers: 0 }],
    ["KUMMER in the second chapter", 1, { turn: 1, landing: 0, layers: 0 }],
    ["strokes on the empty bed in the third", 2, { turn: 1, landing: 1, layers: 0 }],
    ["first era fully printed", 3, { turn: 1, landing: 1, layers: 63 }],
    ["halfway through the second era", 3.5, { turn: 1, landing: 1, layers: 97 }],
    ["whole print at the end", 5, { turn: 1, landing: 1, layers: 147 }],
    ["closing chapter keeps the whole print", 6, { turn: 1, landing: 1, layers: 147 }],
  ])("%s", (_, chapter, expected) => {
    const actual = journeyAt(chapter, stops);
    expect(actual.turn).toBeCloseTo(expected.turn);
    expect(actual.landing).toBeCloseTo(expected.landing);
    expect(actual.layers).toBeCloseTo(expected.layers);
  });
});

describe("page never rests between two words", () => {
  test.each([
    ["on LUCAS", 0, null],
    ["just after leaving LUCAS", 0.3, 0],
    ["closer to KUMMER", 0.7, 1],
    ["while the strokes fall", 1.6, 2],
    ["anywhere in the CV", 3.4, null],
  ])("%s", (_, chapter, target) => expect(settle(chapter)).toBe(target));
});
