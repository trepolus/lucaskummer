import { fillIntersection, type Mask } from "../core/intersection.ts";
import type { Random } from "../core/random.ts";
import { BODY } from "../core/framing.ts";

/** Paint of the LUCAS side; the CV is printed in the same colours. */
export const WARM = ["#ff4d6d", "#ffb000", "#22d3c5", "#7c5cff", "#ff7a2f", "#f4f1ff"] as const;
/** The KUMMER side is built like a print: even layers of ink, now and then a blue one. */
const COLD = ["#1b2233", "#1b2233", "#1d4ed8", "#1b2233", "#2b3754", "#1b2233", "#1b2233"] as const;
const COLD_LAYERS = 21;

/** Radius of the round first layer the strokes form on the bed. */
export const BRIM = 1.5;
const LINE = 0.03;

/** Four numbers per stroke and array, ready to become float textures. */
export type StrokeData = {
  readonly count: number;
  /** x, y, z in the letters; delay 0..1 */
  readonly home: Float32Array;
  /** x, y, z on the bed; size */
  readonly bed: Float32Array;
  /** r, g, b on the LUCAS side; how long the stroke is compared to its width */
  readonly warm: Float32Array;
  /** r, g, b on the KUMMER side; angle */
  readonly cold: Float32Array;
};

const channels = (hex: string): [number, number, number] => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
};

const pick = <T>(from: readonly T[], at: number): T => from[Math.floor(at) % from.length]!;

export const paintStrokes = (front: Mask, side: Mask, count: number, random: Random): StrokeData => {
  const points = fillIntersection(front, side, count, random);
  const data = {
    count,
    home: new Float32Array(count * 4),
    bed: new Float32Array(count * 4),
    warm: new Float32Array(count * 4),
    cold: new Float32Array(count * 4),
  };
  const warm = WARM.map(channels);
  const cold = COLD.map(channels);
  for (let i = 0; i < count; i++) {
    const x = points[i * 3]!;
    const y = points[i * 3 + 1]!;
    const z = points[i * 3 + 2]!;
    data.home.set([x * BODY.halfWidth, y * BODY.halfHeight, z * BODY.halfWidth, random()], i * 4);

    const ring = (Math.floor((Math.sqrt(random()) * BRIM) / LINE) + 0.5) * LINE;
    const angle = random() * Math.PI * 2;
    const size = 0.0095 * (1 + random() * 0.45);
    data.bed.set([Math.cos(angle) * ring, 0.006, Math.sin(angle) * ring, size], i * 4);

    // Slanted bands of colour through the body, frayed at the edges.
    data.warm.set([...pick(warm, x * 2.4 - z * 1.7 + y * 0.8 + 12 + random() * 0.25), 1 + random() * 0.8], i * 4);
    const height = ((y + 1) / 2) * COLD_LAYERS;
    // Bright along the middle of a layer, dark in the groove between two.
    const light = 0.45 + 1.05 * Math.sin((height % 1) * Math.PI);
    const [r, g, b] = pick(cold, height);
    data.cold.set([r * light, g * light, b * light, random() * Math.PI], i * 4);
  }
  return data;
};
