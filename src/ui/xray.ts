import type { Stage } from "../scene/Stage.ts";
import { frames } from "./frames.ts";

const number = new Intl.NumberFormat("en-GB");

/** A switch between the paint and the ellipsoids it is made of, with the figures behind the picture. */
export const xraySwitch = (button: HTMLButtonElement, readout: HTMLElement, stage: Stage): { readonly off: () => void } => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const hint = matchMedia("(pointer: coarse)").matches ? "Drag the letters to turn them" : "Move the mouse through the letters";
  let on = false;
  let shown = 0;
  let running = false;
  const turn = (wanted: boolean): void => {
    if (on === wanted) return;
    on = wanted;
    button.setAttribute("aria-pressed", String(on));
    document.documentElement.classList.toggle("xray", on);
    if (running) return;
    running = true;
    let count = 0;
    let since = 0;
    frames((seconds, delta) => {
      const goal = on ? 1 : 0;
      shown = calm.matches || Math.abs(goal - shown) < 0.004 ? goal : goal + (shown - goal) * 0.004 ** delta;
      stage.show({ xray: shown });
      count++;
      if (on && (seconds - since > 0.4 || since === 0)) {
        const { splats, sortTime } = stage.facts;
        const rate = since === 0 ? "" : `\n${Math.round(count / (seconds - since))} frames per second`;
        readout.textContent = `${hint}\n${number.format(splats)} splats, one in fourteen shown\nsorted back to front in ${sortTime.toFixed(1)} ms${rate}`;
        since = seconds;
        count = 0;
      }
      running = on || shown > 0;
      return running;
    });
  };
  button.addEventListener("click", () => turn(!on));
  return { off: () => turn(false) };
};
