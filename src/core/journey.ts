import { clamp, mix, smooth, smoothWithRest } from "./maths.ts";

/** Everything the scene needs to know about where the visitor is. */
export type Journey = {
  /** 0 reads LUCAS, 1 reads KUMMER. */
  readonly turn: number;
  /** 0 the strokes form letters, 1 they lie on the print bed as the first layer. */
  readonly landing: number;
  /** How many layers of the CV are printed; fractions are a layer in progress. */
  readonly layers: number;
};

/** The first three chapters are LUCAS, KUMMER and the empty bed; every later one prints up to its stop. */
export const CHAPTERS_BEFORE_PRINT = 3;

/**
 * Turns a scroll position into chapters: 0 is the first chapter, 1.5 is halfway from the second to the third.
 * `tops` are the scroll positions at which each chapter is in place, in ascending order.
 */
export const chapterAt = (tops: readonly number[], scroll: number): number => {
  const next = tops.findIndex((top) => top > scroll);
  if (next === 0) return 0;
  if (next === -1) return Math.max(0, tops.length - 1);
  const from = tops[next - 1]!;
  return next - 1 + (scroll - from) / (tops[next]! - from);
};

/** `stops` holds the number of finished layers for every chapter after the bed. */
export const journeyAt = (chapter: number, stops: readonly number[]): Journey => {
  const printed = Math.max(0, chapter - (CHAPTERS_BEFORE_PRINT - 1));
  const step = Math.floor(printed);
  const before = step === 0 ? 0 : (stops[step - 1] ?? stops.at(-1) ?? 0);
  const after = stops[step] ?? stops.at(-1) ?? 0;
  return {
    turn: smoothWithRest(chapter),
    landing: smoothWithRest(chapter - 1),
    layers: mix(before, after, printed - step),
  };
};

/** Dawn comes late and quickly, so the colours glow against the night for most of the turn. */
export const daylight = (turn: number): number => smooth((turn - 0.55) / 0.25);

/**
 * Halfway through the turn nothing can be read, so the page never rests there.
 * Returns the chapter to move on to, or null where resting is fine.
 */
export const settle = (chapter: number): number | null => {
  const nearest = Math.round(chapter);
  const between = Math.abs(chapter - nearest) > 0.01;
  return between && chapter < CHAPTERS_BEFORE_PRINT - 1 ? nearest : null;
};

/** Without motion the scene jumps from chapter to chapter instead of travelling. */
export const withoutMotion = (chapter: number, chapters: number): number => clamp(Math.round(chapter), 0, chapters - 1);
