import { chapterAt, scrollOf, settle, type Stay, travel, withoutMotion } from "../core/journey.ts";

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
 * `measure` returns where every moment stands on the page, in order.
 */
export const followScroll = (measure: () => Stay[], show: (chapter: number) => void): Scroll => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let stays = measure();
  let shown = 0;
  let before: number | undefined;
  let held = false;
  let direction: "forward" | "back" = "forward";
  let scrolled = scrollY;
  let width = innerWidth;
  let resting: ReturnType<typeof setTimeout> | undefined;

  const target = (): number => {
    const chapter = chapterAt(stays, scrollY);
    return calm.matches ? withoutMotion(chapter) : chapter;
  };
  const step = (now: number): void => {
    const goal = target();
    const seconds = Math.min(0.05, (now - (before ?? now - 16)) / 1000);
    shown = calm.matches ? goal : travel(shown, goal, seconds);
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
    scrollTo({ top: scrollOf(stays, chapter), behavior: calm.matches ? "auto" : "smooth" });
  const restSoon = (): void => {
    clearTimeout(resting);
    resting = setTimeout(() => {
      const chapter = held ? null : settle(chapterAt(stays, scrollY), direction);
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
    const chapter = chapterAt(stays, scrollY);
    stays = measure();
    // A turned phone gets a new layout; the visitor stays where they were reading.
    if (innerWidth !== width) scrollTo({ top: scrollOf(stays, chapter), behavior: "instant" });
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
