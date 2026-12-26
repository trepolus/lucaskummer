import { clamp, mix, smooth, smoothWithRest } from "./maths.ts";

/** Everything the scene needs to know about where the visitor is. */
export type Journey = {
  /** 0 reads LUCAS, 1 reads KUMMER. */
  readonly turn: number;
  /** 0 the splats form letters, 1 they lie on the print bed as the first layer. */
  readonly landing: number;
  /** How much of the CV is printed, 0 to 1. */
  readonly printed: number;
  /** 0 the splats lie on the bed, 1 they form the rabbit warren. */
  readonly lift: number;
  /** How far the visitor has walked through the works, 0 to 1. */
  readonly stroll: number;
};

/** Moments of the page, in order. The scroll position moves between them. */
export const MOMENTS = ["lucas", "kummer", "bed", "printed", "works", "end"] as const;
export type Moment = (typeof MOMENTS)[number];

/** The scroll positions between which a moment stands still. */
export type Stay = { readonly from: number; readonly to: number };

/**
 * Turns a scroll position into chapters: 0 is the first moment, 1.5 is halfway from the second to the third.
 * `stays` holds one entry per moment, in ascending order.
 */
export const chapterAt = (stays: readonly Stay[], scroll: number): number => {
  const next = stays.findIndex(({ from }) => from > scroll);
  if (next === 0) return 0;
  if (next === -1) return Math.max(0, stays.length - 1);
  const { to } = stays[next - 1]!;
  return next - 1 + clamp((scroll - to) / (stays[next]!.from - to), 0, 1);
};

/** The first scroll position of a chapter; the way back from `chapterAt`. */
export const scrollOf = (stays: readonly Stay[], chapter: number): number => {
  const moment = clamp(Math.floor(chapter), 0, stays.length - 1);
  const share = chapter - moment;
  const { from, to } = stays[moment]!;
  const next = stays[moment + 1];
  return share === 0 || !next ? from : mix(to, next.from, share);
};

/** The share of the way from one moment to the next that is behind the visitor. */
const since = (chapter: number, moment: Moment): number => clamp(chapter - MOMENTS.indexOf(moment), 0, 1);

export const journeyAt = (chapter: number): Journey => ({
  turn: smoothWithRest(since(chapter, "lucas")),
  landing: smoothWithRest(since(chapter, "kummer")),
  printed: since(chapter, "bed"),
  lift: smoothWithRest(since(chapter, "printed")),
  stroll: since(chapter, "works"),
});

/** Dawn comes late and quickly, so the colours glow against the night for most of the turn. Night returns for the works. */
export const daylight = ({ turn, lift }: Journey): number => smooth((turn - 0.55) / 0.25) * (1 - smooth((lift - 0.1) / 0.45));

/** How visible the words of a moment are: fully from `from` to `to`, gone half a chapter away. */
export const presence = (chapter: number, from: Moment, to: Moment = from): number => {
  const before = MOMENTS.indexOf(from) - chapter;
  const after = chapter - MOMENTS.indexOf(to);
  return clamp(1.3 - Math.max(before, after, 0) * 2.9, 0, 1);
};

/** Between two shapes the splats show nothing that could be read. */
const shapeless = (chapter: number): boolean => {
  const between = chapter < MOMENTS.indexOf("bed") || (chapter > MOMENTS.indexOf("printed") && chapter < MOMENTS.indexOf("works"));
  return between && Math.abs(chapter - Math.round(chapter)) > 0.01;
};

/**
 * The page never rests between two shapes. Returns the chapter to move on to, or null where resting is fine.
 * It goes on in the direction of the visitor, so that a single press of an arrow key is enough to get ahead.
 */
export const settle = (chapter: number, direction: "forward" | "back"): number | null => {
  if (!shapeless(chapter)) return null;
  return direction === "forward" ? Math.ceil(chapter) : Math.floor(chapter);
};

/** Chapters per second: slow enough to watch one shape become the next, quicker along the print. */
const PACE = { shapes: 0.36, print: 0.9 } as const;
/** How much of the way is still left after one second. */
const LAG = 0.004;

/** Follows the scroll position gently. Long jumps, for example from the menu, speed up so that nobody has to wait. */
export const travel = (shown: number, goal: number, seconds: number): number => {
  const way = goal - shown;
  if (Math.abs(way) < 0.0005) return goal;
  const pace = (shapeless(shown) || shapeless(goal) ? PACE.shapes : PACE.print) * Math.max(1, Math.abs(way) * 1.6);
  const eased = way * (1 - LAG ** seconds);
  return shown + clamp(eased, -pace * seconds, pace * seconds);
};

/** Without motion the scene jumps from shape to shape instead of travelling. The print still follows the scroll. */
export const withoutMotion = (chapter: number): number => (shapeless(chapter) ? Math.round(chapter) : chapter);
