import { expect, test } from "vitest";
import { fillIntersection, type Mask } from "../../src/core/intersection.ts";
import { seededRandom } from "../../src/core/random.ts";

const mask = (...rows: string[]): Mask => ({
  width: rows[0]!.length,
  height: rows.length,
  set: Uint8Array.from(rows.join(""), (pixel) => (pixel === "#" ? 1 : 0)),
});

const L = mask("#..", "#..", "###");
const K = mask("#.#", "##.", "#.#");

/** Projects the points the way a viewer sees them and returns the pixels they cover. */
const shadow = (points: Float32Array, column: (x: number, z: number) => number): string[] => {
  const rows = [[".", ".", "."], [".", ".", "."], [".", ".", "."]];
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = points.subarray(i, i + 3) as unknown as [number, number, number];
    rows[Math.min(2, Math.floor(((1 - y) / 2) * 3))]![Math.min(2, Math.floor(column(x, z)))] = "#";
  }
  return rows.map((row) => row.join(""));
};

test("one body shows the first word from the front and the second from the right", () => {
  const points = fillIntersection(L, K, 2000, seededRandom(3));
  expect(shadow(points, (x) => ((x + 1) / 2) * 3)).toEqual(["#..", "#..", "###"]);
  expect(shadow(points, (_, z) => ((1 - z) / 2) * 3)).toEqual(["#.#", "##.", "#.#"]);
});

test("words without a common height are refused", () => {
  expect(() => fillIntersection(mask("#", "."), mask(".", "#"), 1, seededRandom(1))).toThrow("share no height");
});
