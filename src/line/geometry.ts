export type Point = { readonly x: number; readonly y: number };
export type Box = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

export const at = (x: number, y: number): Point => ({ x, y });

/** Places points given in shares of a box, (0, 0) being its top left corner. */
export const within = (box: Box, points: readonly Point[]): Point[] =>
  points.map(({ x, y }) => at(box.x + x * box.width, box.y + y * box.height));

/** The largest box of the given proportions in the middle of another one. */
export const fit = (box: Box, ratio: number): Box => {
  const width = Math.min(box.width, box.height * ratio);
  const height = width / ratio;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
};

/** Points on a circle or ellipse. Angles in turns, 0 is the right, a quarter is the bottom. */
export const arc = (centre: Point, radius: number, from: number, to: number, squash = 1): Point[] => {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) * 72));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (from + ((to - from) * i) / steps) * Math.PI * 2;
    return at(centre.x + Math.cos(angle) * radius, centre.y + Math.sin(angle) * radius * squash);
  });
};

const STEPS = 14;

/** A smooth curve through all points (centripetal Catmull-Rom, so it never loops between close ones). */
export const curve = (points: readonly Point[]): Point[] => {
  if (points.length < 3) return [...points];
  const result: Point[] = [points[0]!];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p0 = points[i - 1] ?? at(2 * p1.x - p2.x, 2 * p1.y - p2.y);
    const p3 = points[i + 2] ?? at(2 * p2.x - p1.x, 2 * p2.y - p1.y);
    const knot = (a: Point, b: Point): number => Math.max(1e-4, Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)));
    const [d1, d2, d3] = [knot(p0, p1), knot(p1, p2), knot(p2, p3)];
    const tangent = (a: number, b: number, c: number, e: number, f: number): number =>
      ((b - a) / e - (c - a) / (e + f) + (c - b) / f) * d2;
    const slope = (axis: "x" | "y"): [number, number] => [
      tangent(p0[axis], p1[axis], p2[axis], d1, d2),
      tangent(p1[axis], p2[axis], p3[axis], d2, d3),
    ];
    const [m1x, m2x] = slope("x");
    const [m1y, m2y] = slope("y");
    for (let step = 1; step <= STEPS; step++) {
      const t = step / STEPS;
      const [h1, h2] = [2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t];
      const [h3, h4] = [-2 * t ** 3 + 3 * t ** 2, t ** 3 - t ** 2];
      result.push(at(h1 * p1.x + h2 * m1x + h3 * p2.x + h4 * m2x, h1 * p1.y + h2 * m1y + h3 * p2.y + h4 * m2y));
    }
  }
  return result;
};

/** The same line with a point every `gap` units. */
export const resample = (points: readonly Point[], gap: number): Point[] => {
  const result: Point[] = [points[0]!];
  let left = gap;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]!;
    const to = points[i]!;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    let done = 0;
    while (length - done >= left) {
      done += left;
      left = gap;
      result.push(at(from.x + ((to.x - from.x) * done) / length, from.y + ((to.y - from.y) * done) / length));
    }
    left -= length - done;
  }
  result.push(points.at(-1)!);
  return result;
};
