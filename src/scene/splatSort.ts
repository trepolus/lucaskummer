import { orderByDepth } from "../core/depthSort.ts";
import { clamp, mix, smooth } from "../core/maths.ts";

/** What decides the drawing order: the view direction, and which shape the splats are in. */
export type View = {
  readonly axis: readonly [number, number, number];
  readonly landing: number;
  readonly lift: number;
  readonly stretch: number;
};

/** Four numbers per splat, see SplatData. */
export type Places = { readonly home: Float32Array; readonly bed: Float32Array; readonly warren: Float32Array };

/** How far a splat with this delay has moved to the next shape. */
const progress = (whole: number, delay: number): number => smooth(clamp(whole * 1.6 - delay * 0.6, 0, 1));

/** Indices of the splats from far to near. */
export const sortSplats = ({ home, bed, warren }: Places, { axis, landing, lift, stretch }: View): Float32Array => {
  const depths = new Float32Array(home.length / 4);
  for (let i = 0; i < depths.length; i++) {
    const at = i * 4;
    const delay = home[at + 3]!;
    const fall = progress(landing, delay);
    const rise = progress(lift, delay);
    depths[i] =
      axis[0] * mix(mix(home[at]!, bed[at]!, fall), warren[at]!, rise) +
      axis[1] * mix(mix(home[at + 1]! * stretch, bed[at + 1]!, fall * fall), warren[at + 1]!, rise) +
      axis[2] * mix(mix(home[at + 2]!, bed[at + 2]!, fall), warren[at + 2]!, rise);
  }
  return orderByDepth(depths);
};
