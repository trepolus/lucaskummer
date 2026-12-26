const WAIT = 1.4;
const SWING = 3.2;
const PAUSE = 2.2;
const SWINGS = 4;
const DEGREES = 11;

/**
 * How far the name leans to show that it can be turned, `seconds` after the page opened.
 * Null once the invitation is over.
 */
export const swayAt = (seconds: number): number | null => {
  const since = seconds - WAIT;
  if (since < 0) return 0;
  if (since >= SWINGS * (SWING + PAUSE)) return null;
  const within = since % (SWING + PAUSE);
  return within < SWING ? DEGREES * Math.sin((within / SWING) * Math.PI) ** 2 : 0;
};
