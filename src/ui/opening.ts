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
    showWake(accepted, show);
    addEventListener("pointermove", accept, { once: true, signal: accepted.signal });
    setTimeout(() => invite(accepted, show), 3200);
    return false;
  });
};

/** The cursor wake runs through the name once by itself, so that visitors know they can do the same. */
const showWake = (accepted: AbortController, show: (change: Partial<Scene>) => void): void =>
  frames((seconds) => {
    const share = (seconds - 0.5) / 2.4;
    if (accepted.signal.aborted || share > 1) {
      show({ cursor: { x: 0, y: 0, push: 0 } });
      return false;
    }
    if (share > 0) show({ cursor: { x: -1 + share * 2, y: 0.32 + Math.sin(share * 9) * 0.22, push: Math.sin(share * Math.PI) * 0.8 } });
    return true;
  });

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
