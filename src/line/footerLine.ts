import { arc, at, type Box, curve, type Point, resample } from "./geometry.ts";

/** Distance between two points of the line, in pixels. */
export const GAP = 2.5;

const back = (points: readonly Point[]): Point[] => points.toReversed();
const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/** Units: the ground is at 0 and y goes up. Everything is drawn without lifting the pen. */
const bicycle = (x: number): Point[] => {
  const size = 0.26;
  const [rear, front] = [at(x + 0.28, size), at(x + 0.95, size)];
  const [seat, saddle, pedals, head] = [at(x + 0.51, 0.62), at(x + 0.49, 0.7), at(x + 0.59, 0.24), at(x + 0.85, 0.74)];
  const bar = curve([at(x + 0.83, 0.86), at(x + 0.92, 0.91), at(x + 0.96, 0.82), at(x + 0.91, 0.76)]);
  const spokes = (hub: Point): Point[] => range(5).flatMap((i) => [hub, ...arc(hub, size, -0.25 + i / 5, -0.25 + i / 5), hub]);
  return [
    ...arc(rear, size, -0.25, 0.75), ...spokes(rear), seat, saddle, at(x + 0.43, 0.71), at(x + 0.56, 0.72), saddle, pedals, rear, pedals,
    ...arc(pedals, 0.055, 0, 1), pedals, head, seat, head, ...bar, ...back(bar),
    ...curve([head, at(x + 0.88, 0.52), front]), ...back(spokes(front)), ...arc(front, size, -0.25, 0.75),
  ];
};

const mountains = (x: number): Point[] => {
  const cap = [at(x + 0.95, 0.88), at(x + 0.89, 0.95), at(x + 0.83, 0.81), at(x + 0.77, 0.93), at(x + 0.68, 0.81)];
  const ski = (foot: Point, tip: Point, lean: number): Point[] =>
    curve([foot, at((foot.x + tip.x) / 2, (foot.y + tip.y) / 2), tip, at(tip.x + lean * 0.03, tip.y + 0.035), at(tip.x + lean * 0.065, tip.y + 0.03)]);
  const skis = [ski(at(x + 1.62, 0), at(x + 1.75, 0.46), 1), ski(at(x + 1.75, 0), at(x + 1.62, 0.46), -1)] as const;
  return [
    at(x, 0), at(x + 0.3, 0.42), at(x + 0.38, 0.35), at(x + 0.68, 0.81), at(x + 0.82, 1.12), at(x + 0.95, 0.88), ...cap, ...back(cap),
    at(x + 1.08, 0.64), at(x + 1.17, 0.74), at(x + 1.42, 0.31),
    ...curve([at(x + 1.42, 0.31), at(x + 1.24, 0.3), at(x + 1.04, 0.32), at(x + 0.98, 0.25), at(x + 1.24, 0.19), at(x + 1.38, 0.14), at(x + 1.24, 0.08), at(x + 1.34, 0.02), at(x + 1.62, 0)]),
    ...skis[0], ...back(skis[0]), at(x + 1.75, 0), ...skis[1], ...back(skis[1]), at(x + 1.75, 0),
  ];
};

/** Heights above and below the ground that the drawing needs. */
const [TOP, BOTTOM] = [1.18, -0.06];
const NARROWEST = 3.5;

/** From one side to the other: bicycle, mountains, skis, and a full stop. Evenly spaced, in pixels of the box. */
export const footerLine = ({ x, y, width, height }: Box): Point[] => {
  const scale = Math.min(height / (TOP - BOTTOM), width / NARROWEST);
  const units = width / scale;
  // Wide pages get more road between the things, not larger things.
  const road = units - NARROWEST;
  const end = at(units - 0.07, 0.05);
  const stop = Array.from({ length: 60 }, (_, i) => {
    const angle = (-0.25 + i / 12) * 2 * Math.PI;
    return at(end.x + Math.cos(angle) * 0.05 * (1 - i / 60), end.y + Math.sin(angle) * 0.05 * (1 - i / 60));
  });
  const line = [at(0, 0), ...bicycle(0.1 + road * 0.25), ...mountains(1.5 + road * 0.8), ...stop];
  return resample(line.map((point) => at(x + point.x * scale, y + (TOP - point.y) * scale)), GAP);
};
