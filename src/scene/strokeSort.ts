import { orderByDepth } from "../core/depthSort.ts";
import { clamp, mix, smooth } from "../core/maths.ts";

/** What decides the drawing order: the view direction, how far the strokes have fallen, how tall the letters are. */
export type View = {
  readonly axis: readonly [number, number, number];
  readonly landing: number;
  readonly stretch: number;
};

/** How far a stroke with this delay has fallen. */
const progress = (landing: number, delay: number): number => smooth(clamp(landing * 1.6 - delay * 0.6, 0, 1));

/** Indices of the strokes from far to near. `home` and `bed` hold four numbers per stroke, see StrokeData. */
export const sortStrokes = (home: Float32Array, bed: Float32Array, { axis, landing, stretch }: View): Float32Array => {
  const depths = new Float32Array(home.length / 4);
  for (let i = 0; i < depths.length; i++) {
    const at = i * 4;
    const fall = progress(landing, home[at + 3]!);
    depths[i] =
      axis[0] * mix(home[at]!, bed[at]!, fall) +
      axis[1] * mix(home[at + 1]! * stretch, bed[at + 1]!, fall * fall) +
      axis[2] * mix(home[at + 2]!, bed[at + 2]!, fall);
  }
  return orderByDepth(depths);
};
