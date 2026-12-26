/** A number in [0, 1), like Math.random. */
export type Random = () => number;

/** Park-Miller generator: the same seed paints the same picture on every visit. */
export const seededRandom = (seed: number): Random => {
  let state = Math.max(1, Math.floor(seed) % 2147483647);
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};
