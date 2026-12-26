import { expect, test } from "vitest";
import { swayAt } from "../../src/core/sway.ts";

test("name waits, leans to one side only, and comes to rest for good", () => {
  expect(swayAt(1)).toBe(0);
  expect(swayAt(3)).toBeCloseTo(11);
  const during = Array.from({ length: 200 }, (_, i) => swayAt(i / 10)).filter((degrees) => degrees !== null);
  expect(Math.min(...during)).toBeGreaterThanOrEqual(0);
  expect(swayAt(60)).toBeNull();
});
