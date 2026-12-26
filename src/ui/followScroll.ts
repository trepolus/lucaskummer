import { chapterAt, scrollOf, settle, withoutMotion } from "../core/journey.ts";

/** Share of the remaining way that is still left after one second. */
const LAG = 0.0015;
const REST_AFTER = 180;

export type Scroll = {
  /** Travels to a chapter. */
  readonly go: (chapter: number) => void;
  /** Holds back the settling while a finger or mouse is turning the letters. */
  readonly hold: () => void;
  readonly release: () => void;
};

/**
 * Follows the scroll position with a little inertia and reports the current chapter whenever it changes.
 * `measure` returns the scroll position of every moment, in order.
 */
export const followScroll = (measure: () => number[], show: (chapter: number) => void): Scroll => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let tops = measure();
  let shown = 0;
  let before: number | undefined;
  let held = false;
  let direction: "forward" | "back" = "forward";
  let scrolled = scrollY;
  let width = innerWidth;
  let resting: ReturnType<typeof setTimeout> | undefined;

  const target = (): number => {
    const chapter = chapterAt(tops, scrollY);
    return calm.matches ? withoutMotion(chapter) : chapter;
  };
  const step = (now: number): void => {
    const goal = target();
    const seconds = Math.min(0.05, (now - (before ?? now - 16)) / 1000);
    shown = calm.matches || Math.abs(goal - shown) < 0.0005 ? goal : goal + (shown - goal) * LAG ** seconds;
    show(shown);
    before = shown === goal ? undefined : now;
    if (before !== undefined) requestAnimationFrame(step);
  };
  const wake = (): void => {
    if (before !== undefined) return;
    before = performance.now();
    requestAnimationFrame(step);
  };
  const go = (chapter: number): void =>
    scrollTo({ top: scrollOf(tops, chapter), behavior: calm.matches ? "auto" : "smooth" });
  const restSoon = (): void => {
    clearTimeout(resting);
    resting = setTimeout(() => {
      const chapter = held ? null : settle(chapterAt(tops, scrollY), direction);
      if (chapter !== null) go(chapter);
    }, REST_AFTER);
  };

  addEventListener("scroll", () => {
    if (scrollY !== scrolled) direction = scrollY > scrolled ? "forward" : "back";
    scrolled = scrollY;
    wake();
    restSoon();
  }, { passive: true });
  // Pictures and fonts change the height of the page after it was measured.
  new ResizeObserver(() => {
    const chapter = chapterAt(tops, scrollY);
    tops = measure();
    // A turned phone gets a new layout; the visitor stays where they were reading.
    if (innerWidth !== width) scrollTo({ top: scrollOf(tops, chapter), behavior: "instant" });
    width = innerWidth;
    wake();
  }).observe(document.body);
  shown = target();
  show(shown);
  return {
    go,
    hold: () => { held = true; },
    release: () => { held = false; restSoon(); },
  };
};
