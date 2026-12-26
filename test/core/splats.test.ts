import { expect, test } from "vitest";
import { fieldOf, sample } from "../../src/core/normals.ts";
import { ITERATIONS, trainingAt } from "../../src/core/training.ts";

test("training splits few large splats into many small ones and covers the same area", () => {
  const steps = [0, 1, 2, 3.2, 9].map((seconds) => trainingAt(seconds, 100_000));
  expect(steps[0]!.splats).toBe(900);
  expect(steps.at(-1)).toEqual({ iteration: ITERATIONS, splats: 100_000, size: 1 });
  for (const { splats, size } of steps) expect(splats * size ** 2).toBeCloseTo(100_000);
  expect(steps.map(({ splats }) => splats)).toEqual(steps.map(({ splats }) => splats).toSorted((a, b) => a - b));
});

test("surface of a square faces outwards on all four sides", () => {
  const size = 100;
  const set = Uint8Array.from({ length: size * size }, (_, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    return x >= 25 && x < 75 && y >= 25 && y < 75 ? 1 : 0;
  });
  const field = fieldOf({ width: size, height: size, set }, 5);
  expect(sample(field, 0.45, 0).outX).toBeGreaterThan(0);
  expect(sample(field, -0.45, 0).outX).toBeLessThan(0);
  expect(sample(field, 0, 0.45).outY).toBeGreaterThan(0);
  expect(sample(field, 0, -0.45).outY).toBeLessThan(0);
  expect(sample(field, 0, 0).depth).toBeCloseTo(1);
  expect(sample(field, 0.95, 0.95).depth).toBeCloseTo(0);
});
