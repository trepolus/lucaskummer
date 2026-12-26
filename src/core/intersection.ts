import type { Random } from "./random.ts";

/** A drawn word as pixels: set[row * width + column] is 1 where there is ink. Row 0 is the top. */
export type Mask = { readonly width: number; readonly height: number; readonly set: Uint8Array };

const inkedColumns = (mask: Mask): number[][] =>
  Array.from({ length: mask.height }, (_, row) => {
    const columns: number[] = [];
    for (let column = 0; column < mask.width; column++) if (mask.set[row * mask.width + column]) columns.push(column);
    return columns;
  });

/** Picks the row whose slice of the running total contains the target. */
const rowAt = (running: Float64Array, target: number): number => {
  let low = 0;
  let high = running.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (running[middle]! > target) high = middle;
    else low = middle + 1;
  }
  return low;
};

/**
 * Fills the one body whose shadow is `front` seen along z and `side` seen from +x.
 *
 * A point belongs to it when it lies inside both words, so for every height we may pick any inked column of
 * each word independently. Heights are weighted by the area of their slice, which spreads the points evenly.
 * Returns x, y, z triples in -1..1.
 */
export const fillIntersection = (front: Mask, side: Mask, count: number, random: Random): Float32Array => {
  if (front.height !== side.height) throw new Error("both masks need the same height");
  const frontRows = inkedColumns(front);
  const sideRows = inkedColumns(side);
  const running = new Float64Array(front.height);
  let total = 0;
  for (let row = 0; row < front.height; row++) {
    total += frontRows[row]!.length * sideRows[row]!.length;
    running[row] = total;
  }
  if (total === 0) throw new Error("the two masks share no height");

  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const row = rowAt(running, random() * total);
    const xs = frontRows[row]!;
    const zs = sideRows[row]!;
    const x = xs[Math.floor(random() * xs.length)]! + random();
    const z = zs[Math.floor(random() * zs.length)]! + random();
    points[i * 3] = (x / front.width) * 2 - 1;
    points[i * 3 + 1] = 1 - ((row + random()) / front.height) * 2;
    // Seen from +x, the viewer's right is -z.
    points[i * 3 + 2] = 1 - (z / side.width) * 2;
  }
  return points;
};
