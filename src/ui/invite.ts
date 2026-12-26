import { swayAt } from "../core/sway.ts";

/** Lets the name sway until the visitor scrolls or touches it, then brings it back to rest. */
export const invite = (sway: (degrees: number) => void): void => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || scrollY > 0) return;
  const accepted = new AbortController();
  let degrees = 0;
  let start: number | undefined;

  const step = (now: number): void => {
    start ??= now;
    const wanted = accepted.signal.aborted ? null : swayAt((now - start) / 1000);
    const before = degrees;
    degrees = wanted ?? (degrees < 0.02 ? 0 : degrees * 0.88);
    if (degrees !== before) sway(degrees);
    if (wanted !== null || degrees > 0) requestAnimationFrame(step);
    else accepted.abort();
  };
  const accept = (): void => accepted.abort();
  addEventListener("scroll", accept, { passive: true, signal: accepted.signal });
  addEventListener("pointerdown", accept, { signal: accepted.signal });
  requestAnimationFrame(step);
};
