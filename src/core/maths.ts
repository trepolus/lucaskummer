export const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Mixes on a logarithmic scale, for lens angles and distances that span orders of magnitude. */
export const mixLog = (from: number, to: number, share: number): number => from * (to / from) ** share;

export const smooth = (share: number): number => {
  const t = clamp(share, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Smooth from 0 to 1, but resting at both ends: small scroll movements there change nothing. */
export const smoothWithRest = (share: number, rest = 0.12): number => smooth((share - rest) / (1 - 2 * rest));
