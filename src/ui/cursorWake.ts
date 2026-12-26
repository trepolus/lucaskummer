import type { Scene } from "../scene/Stage.ts";
import { frames } from "./frames.ts";

/** The splats make way for a moving mouse and close again behind it; the light follows it too. */
export const cursorWake = (show: (change: Partial<Scene>) => void): void => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const goal = { x: 0, y: 0, push: 0 };
  let cursor = { ...goal };
  let running = false;

  const follow = (_: number, delta: number): boolean => {
    const reach = 1 - 0.0008 ** delta;
    goal.push *= 0.12 ** delta;
    cursor = {
      x: cursor.x + (goal.x - cursor.x) * reach,
      y: cursor.y + (goal.y - cursor.y) * reach,
      push: cursor.push + (goal.push - cursor.push) * reach,
    };
    running = goal.push > 0.004;
    if (!running) cursor.push = 0;
    show({ cursor });
    return running;
  };
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const speed = Math.hypot(event.movementX, event.movementY);
    goal.x = (event.clientX / innerWidth) * 2 - 1;
    goal.y = 1 - (event.clientY / innerHeight) * 2;
    goal.push = Math.min(1, goal.push + speed / 160);
    if (running) return;
    running = true;
    frames(follow);
  }, { passive: true });
};
