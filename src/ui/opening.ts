import { swayAt } from "../core/sway.ts";
import { ITERATIONS, trained, trainingAt } from "../core/training.ts";
import type { Scene } from "../scene/Stage.ts";
import { frames } from "./frames.ts";

const number = new Intl.NumberFormat("en-GB");

/** Trains the splats until the name is sharp, then lets it sway until the visitor scrolls or touches it. */
export const open = (total: number, readout: HTMLElement, show: (change: Partial<Scene>) => void): void => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || scrollY > 0) return;
  const root = document.documentElement;
  const accepted = new AbortController();
  const accept = (): void => accepted.abort();
  addEventListener("scroll", accept, { passive: true, signal: accepted.signal });
  addEventListener("pointerdown", accept, { signal: accepted.signal });

  root.classList.add("training");
  frames((seconds) => {
    // Whoever is in a hurry gets the finished name at once.
    const training = accepted.signal.aborted ? trained(total) : trainingAt(seconds, total);
    readout.textContent = `Training step ${number.format(training.iteration)} of ${number.format(ITERATIONS)}\n${number.format(training.splats)} splats`;
    show({ training });
    if (training.iteration < ITERATIONS) return true;
    root.classList.remove("training");
    invite(accepted, show);
    return false;
  });
};

const invite = (accepted: AbortController, show: (change: Partial<Scene>) => void): void => {
  let sway = 0;
  frames((seconds) => {
    const wanted = accepted.signal.aborted ? null : swayAt(seconds);
    const before = sway;
    sway = wanted ?? (sway < 0.02 ? 0 : sway * 0.88);
    if (sway !== before) show({ sway });
    if (wanted === null && sway === 0) accepted.abort();
    return wanted !== null || sway > 0;
  });
};
