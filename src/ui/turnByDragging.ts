import type { Scroll } from "./followScroll.ts";

/** Pages of scrolling for a drag across the whole window. */
const PAGES_PER_WIDTH = 1.4;

/** Dragging the letters sideways turns them, by scrolling the page. */
export const turnByDragging = (canvas: HTMLCanvasElement, scroll: Scroll): void => {
  let last: number | undefined;
  canvas.addEventListener("pointerdown", (event) => {
    last = event.clientX;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("dragging");
    scroll.hold();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (last === undefined) return;
    scrollBy({ top: ((last - event.clientX) / innerWidth) * innerHeight * PAGES_PER_WIDTH, behavior: "instant" });
    last = event.clientX;
  });
  const end = (): void => {
    if (last === undefined) return;
    last = undefined;
    canvas.classList.remove("dragging");
    scroll.release();
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
};
