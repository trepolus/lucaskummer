import { BODY } from "../core/framing.ts";
import { fillIntersection, type Mask } from "../core/intersection.ts";
import { fieldOf, sample } from "../core/normals.ts";
import { mix, smooth } from "../core/maths.ts";
import type { Random } from "../core/random.ts";

/** Paint of the LUCAS side, flowing from one colour into the next and back; the CV is printed in the same ones. */
const WARM = ["#ffb000", "#ff7a2f", "#ff4d6d", "#7c5cff", "#22d3c5", "#7c5cff", "#ff4d6d", "#ff7a2f"] as const;
/** The KUMMER side is built like a print: even layers of ink, now and then a blue one. */
const COLD = ["#1b2233", "#1b2233", "#1d4ed8", "#1b2233", "#2b3754", "#1b2233", "#1b2233"] as const;
const COLD_LAYERS = 21;

const SIZE = 0.0064;
/** Radius of the round first layer the splats form on the bed. */
export const BRIM = 1.5;
const LINE = 0.03;

const WARREN_SCALE = 1.2;
const WARREN_BYTES = 10;

/** Four numbers per splat and array, ready to become float textures. */
export type SplatData = {
  readonly count: number;
  /** x, y, z in the letters; delay 0..1 */
  readonly home: Float32Array;
  /** which way the letter's surface faces there */
  readonly homeNormal: Float32Array;
  /** x, y, z on the bed; size */
  readonly bed: Float32Array;
  /** r, g, b on the LUCAS side; how long the splat is compared to its width */
  readonly warm: Float32Array;
  /** r, g, b on the KUMMER side; angle */
  readonly cold: Float32Array;
};

/** Positions and normals of a second shape, laid out like SplatData. */
export type Shape = { readonly place: Float32Array; readonly normal: Float32Array };

type Rgb = readonly [number, number, number];

const channels = (hex: string): Rgb => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
};

const pick = <T>(from: readonly T[], at: number): T => from[Math.floor(at) % from.length]!;

const flow = (colours: readonly Rgb[], at: number): Rgb => {
  const from = pick(colours, at);
  const to = pick(colours, at + 1);
  const share = smooth(at % 1);
  return [mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share)];
};

export const letterSplats = (front: Mask, side: Mask, count: number, random: Random): SplatData => {
  // Three candidates per splat, and the one closest to the surface wins: what lies deep inside is never seen.
  const candidates = fillIntersection(front, side, count * 3, random);
  const frontField = fieldOf(front, 13);
  const sideField = fieldOf(side, 13);
  const data = {
    count,
    home: new Float32Array(count * 4),
    homeNormal: new Float32Array(count * 4),
    bed: new Float32Array(count * 4),
    warm: new Float32Array(count * 4),
    cold: new Float32Array(count * 4),
  };
  const warm = WARM.map(channels);
  const cold = COLD.map(channels);
  const inspect = (candidate: number) => {
    const [x, y, z] = [candidates[candidate * 3]!, candidates[candidate * 3 + 1]!, candidates[candidate * 3 + 2]!];
    const f = sample(frontField, x, y);
    // Seen from the right, the viewer's right is -z.
    const s = sample(sideField, -z, y);
    return { x, y, z, f, s, depth: Math.min(f.depth, s.depth) };
  };
  for (let i = 0; i < count; i++) {
    const { x, y, z, f, s } = [inspect(i * 3), inspect(i * 3 + 1), inspect(i * 3 + 2)].reduce((a, b) => (a.depth < b.depth ? a : b));
    // Where the surface is flat it faces the side of the body it lies on.
    const normal = [f.outX + 0.05 * x, f.outY + s.outY, -s.outX + 0.05 * z] as const;
    const length = Math.hypot(...normal) || 1;
    data.home.set([x * BODY.halfWidth, y * BODY.halfHeight, z * BODY.halfWidth, random()], i * 4);
    data.homeNormal.set(normal.map((part) => part / length), i * 4);

    const ring = (Math.floor((Math.sqrt(random()) * BRIM) / LINE) + 0.5) * LINE;
    const angle = random() * Math.PI * 2;
    data.bed.set([Math.cos(angle) * ring, 0.006, Math.sin(angle) * ring, SIZE * (1 + random() * 0.5)], i * 4);

    // The colours run diagonally through the body.
    data.warm.set([...flow(warm, x * 2.2 - z * 1.5 + y * 0.9 + 10.6 + random() * 0.12), 1 + random() * 1.1], i * 4);
    const height = ((y + 1) / 2) * COLD_LAYERS;
    // Bright along the middle of a layer, dark in the groove between two.
    const light = 0.4 + 1.05 * Math.sin((height % 1) * Math.PI);
    const [r, g, blue] = pick(cold, height);
    data.cold.set([r * light, g * light, blue * light, random() * Math.PI], i * 4);
  }
  return data;
};

/** Reads the warren: per point three 16 bit positions, three 8 bit normals and one spare byte. */
export const warrenShape = (file: ArrayBuffer, count: number, random: Random): Shape => {
  const view = new DataView(file);
  const points = Math.floor(file.byteLength / WARREN_BYTES);
  const shape = { place: new Float32Array(count * 4), normal: new Float32Array(count * 4) };
  const jitter = (): number => (random() - 0.5) * 0.014;
  for (let i = 0; i < count; i++) {
    const at = (i % points) * WARREN_BYTES;
    const place = [0, 2, 4].map((offset) => (view.getInt16(at + offset, true) / 32000) * WARREN_SCALE);
    const normal = [6, 7, 8].map((offset) => view.getInt8(at + offset) / 127);
    // Copies of the same point spread along the surface, never out of it.
    const spread = place.map((part, axis) => part + jitter() * (1 - Math.abs(normal[axis]!)));
    shape.place.set([spread[0]!, spread[1]! + WARREN_SCALE, spread[2]!], i * 4);
    shape.normal.set(normal, i * 4);
  }
  return shape;
};
