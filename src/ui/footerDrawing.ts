import type { Point } from "../line/geometry.ts";
import { footerLine, GAP } from "../line/footerLine.ts";
import { VibratingString } from "../line/string.ts";
import { clamp } from "../core/maths.ts";
import { frames } from "./frames.ts";

/** Pixels per second. */
const PEN_SPEED = 1100;
const STEPS_PER_SECOND = 240;
const TOUCH = 22;
const MAX_PULL = 26;

/** One line at the end of the page. It is drawn while it is in view, taken back when it leaves, and swings when touched. */
export const footerDrawing = (canvas: HTMLCanvasElement): void => {
  const pencil = canvas.getContext("2d");
  if (!pencil) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let line: Point[] = [];
  let string = new VibratingString(0);
  let pen = 0;
  let goal = 0;
  let inView = false;
  let running = false;

  /** The place of a point right now, moved by its swing across the direction of the line. */
  const place = (i: number): Point => {
    const { x, y } = line[i]!;
    const [a, b] = [line[Math.max(0, i - 2)]!, line[Math.min(line.length - 1, i + 2)]!];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const swing = string.offset[i]!;
    return { x: x - ((b.y - a.y) / length) * swing, y: y + ((b.x - a.x) / length) * swing };
  };
  const draw = (): void => {
    const ratio = canvas.width / canvas.clientWidth;
    pencil.setTransform(ratio, 0, 0, ratio, 0, 0);
    pencil.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    pencil.strokeStyle = getComputedStyle(canvas).color;
    pencil.lineWidth = 2.5;
    pencil.lineJoin = pencil.lineCap = "round";
    pencil.beginPath();
    for (let i = 0; i < Math.floor(pen); i++) {
      const { x, y } = place(i);
      pencil.lineTo(x, y);
    }
    pencil.stroke();
  };
  const wake = (): void => {
    goal = inView ? line.length : 0;
    if (calm.matches) pen = goal;
    if (running) return;
    running = true;
    frames((_, delta) => {
      const seconds = Math.min(0.05, delta);
      const step = (PEN_SPEED / GAP) * seconds;
      pen += clamp(goal - pen, -step * 3, step);
      for (let i = 0; i < seconds * STEPS_PER_SECOND; i++) string.step();
      draw();
      running = pen !== goal || !string.still;
      return running;
    });
  };

  new ResizeObserver(() => {
    const share = line.length === 0 ? 0 : pen / line.length;
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    line = footerLine({ x: 2, y: 0, width: canvas.clientWidth - 4, height: canvas.clientHeight });
    string = new VibratingString(line.length);
    pen = Math.floor(share * line.length);
    wake();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    inView = entry!.isIntersecting;
    wake();
  }, { threshold: 0.35 }).observe(canvas);

  canvas.addEventListener("pointermove", (event) => {
    if (calm.matches) return;
    const hand = { x: event.offsetX, y: event.offsetY };
    let [nearest, distance] = [-1, TOUCH];
    for (let i = 2; i < Math.min(pen, line.length - 3); i++) {
      const d = Math.hypot(line[i]!.x - hand.x, line[i]!.y - hand.y);
      if (d < distance) [nearest, distance] = [i, d];
    }
    if (nearest < 0) return;
    const [a, b] = [line[nearest - 2]!, line[nearest + 2]!];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const across = (-event.movementX * (b.y - a.y) + event.movementY * (b.x - a.x)) / length;
    const room = MAX_PULL - Math.abs(string.offset[nearest]!);
    if (room > 0) string.pluck(nearest, clamp(across * 0.7, -room, room));
    wake();
  }, { passive: true });
};
