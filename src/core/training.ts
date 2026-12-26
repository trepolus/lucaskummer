import { mixLog, smooth } from "./maths.ts";

/** Gaussian splat scenes are usually trained for this many steps. */
export const ITERATIONS = 30_000;
const SECONDS = 3.2;
const FIRST_SPLATS = 900;

export type Training = {
  readonly iteration: number;
  /** How many splats exist by now. */
  readonly splats: number;
  /** How large they are, compared to the finished ones. */
  readonly size: number;
};

/**
 * The page opens the way a splat scene is trained: a few large soft blobs split into ever more, ever smaller ones
 * until the letters are sharp. The covered area stays about the same, and so does the work per frame.
 */
export const trainingAt = (seconds: number, total: number): Training => {
  const done = smooth(Math.min(1, seconds / SECONDS));
  const splats = Math.round(mixLog(Math.min(FIRST_SPLATS, total), total, done));
  return { iteration: Math.round((ITERATIONS * done) / 100) * 100, splats, size: Math.sqrt(total / splats) };
};

export const trained = (total: number): Training => trainingAt(SECONDS, total);
