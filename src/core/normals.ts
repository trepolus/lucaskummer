import type { Mask } from "./intersection.ts";

/** How deep inside the ink each pixel lies, 0 to 1: a blurred copy of the mask. */
export type Field = { readonly width: number; readonly height: number; readonly depth: Float32Array };

const blurLines = (from: Float32Array, lines: number, length: number, along: number, across: number, radius: number): Float32Array => {
  const to = new Float32Array(from.length);
  for (let line = 0; line < lines; line++) {
    const start = line * across;
    let sum = 0;
    for (let i = -radius; i < length + radius; i++) {
      if (i + radius < length) sum += from[start + (i + radius) * along]!;
      if (i - radius - 1 >= 0) sum -= from[start + (i - radius - 1) * along]!;
      if (i >= 0 && i < length) to[start + i * along] = sum / (2 * radius + 1);
    }
  }
  return to;
};

export const fieldOf = ({ width, height, set }: Mask, radius: number): Field => {
  let depth: Float32Array = Float32Array.from(set);
  for (let pass = 0; pass < 2; pass++) {
    depth = blurLines(depth, height, width, 1, width, radius);
    depth = blurLines(depth, width, height, width, 1, radius);
  }
  return { width, height, depth };
};

const at = ({ width, height, depth }: Field, column: number, row: number): number =>
  column < 0 || row < 0 || column >= width || row >= height ? 0 : depth[row * width + column]!;

/** Depth and slope at x, y in -1..1. The slope points out of the ink. */
export const sample = (field: Field, x: number, y: number): { depth: number; outX: number; outY: number } => {
  const column = Math.floor(((x + 1) / 2) * field.width);
  const row = Math.floor(((1 - y) / 2) * field.height);
  const step = 3;
  return {
    depth: at(field, column, row),
    outX: at(field, column - step, row) - at(field, column + step, row),
    outY: at(field, column, row + step) - at(field, column, row - step),
  };
};
