import type { Colour, Filament } from "../content/cv.ts";
import { clamp } from "./maths.ts";

/** Layers over which one outline blends into the next. */
const BLEND = 4;
/** How far a ring stands out from the wall. */
const RING = 0.035;

export type Layer = { readonly filament: Filament; readonly ring: Colour | null };

/** A run of layers, both ends included and counted from one. */
export type Run = { readonly first: number; readonly last: number };

/** Every layer of the print, from the bottom. */
export const printLayers = (
  eras: readonly (Run & { readonly filament: Filament })[],
  rings: readonly (Run & { readonly colour: Colour })[],
): Layer[] =>
  eras.flatMap(({ first, last, filament }) =>
    Array.from({ length: last - first + 1 }, (_, i) => ({
      filament,
      ring: rings.find((ring) => ring.first <= first + i && first + i <= ring.last)?.colour ?? null,
    })),
  );

/** Distance of the wall from the centre at `angle`, for a print that twists and swells a little as it grows. */
export const wallRadius = (layers: readonly Layer[], layer: number, angle: number): number => {
  const twist = layer * 0.012;
  let radius = 0;
  for (let offset = -BLEND; offset <= BLEND; offset++) {
    const { lobes, depth, radius: base } = layers[clamp(layer + offset, 0, layers.length - 1)]!.filament;
    radius += base * (1 + depth * Math.cos(lobes * (angle + twist)));
  }
  const ring = layers[layer]?.ring ? RING : 0;
  return radius / (2 * BLEND + 1) + 0.05 * Math.sin(layer / 9) + ring;
};
