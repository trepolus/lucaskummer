import type { Filament } from "../content/cv.ts";
import { clamp } from "./maths.ts";

/** Layers over which one outline blends into the next. */
const BLEND = 4;

/** Which filament each layer is printed with. */
export const filamentPerLayer = (filaments: readonly Filament[], stops: readonly number[]): Filament[] =>
  filaments.flatMap((filament, era) =>
    Array.from({ length: stops[era]! - (stops[era - 1] ?? 0) }, () => filament),
  );

/** Distance of the wall from the centre at `angle`, for a print that twists and swells a little as it grows. */
export const wallRadius = (layers: readonly Filament[], layer: number, angle: number): number => {
  const twist = layer * 0.012;
  let radius = 0;
  for (let offset = -BLEND; offset <= BLEND; offset++) {
    const { lobes, depth, radius: base } = layers[clamp(layer + offset, 0, layers.length - 1)]!;
    radius += base * (1 + depth * Math.cos(lobes * (angle + twist)));
  }
  return radius / (2 * BLEND + 1) + 0.05 * Math.sin(layer / 9);
};
