import { chapterAt, settle, withoutMotion } from "../core/journey.ts";

/** Share of the remaining way that is still left after one second. */
const LAG = 0.002;
const REST_AFTER = 180;

export type Scroll = {
  /** Holds back the settling while a finger or mouse is turning the letters. */
  readonly hold: () => void;
  readonly release: () => void;
};

/** Follows the scroll position with a little inertia and reports the current chapter whenever it changes. */
export const followScroll = (chapters: readonly HTMLElement[], show: (chapter: number) => void): Scroll => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let tops: number[] = [];
  let shown = 0;
  let before: number | undefined;
  let held = false;
  let resting: ReturnType<typeof setTimeout> | undefined;

  const measure = (): void => {
    const end = document.documentElement.scrollHeight - innerHeight;
    tops = chapters.map((chapter) => Math.min(end, chapter.offsetTop + (chapter.offsetHeight - innerHeight) / 2));
  };
  const target = (): number => {
    const chapter = chapterAt(tops, scrollY);
    return calm.matches ? withoutMotion(chapter, tops.length) : chapter;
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
  const rest = (): void => {
    if (held) return;
    const chapter = settle(chapterAt(tops, scrollY));
    if (chapter !== null) scrollTo({ top: tops[chapter]!, behavior: calm.matches ? "auto" : "smooth" });
  };
  const restSoon = (): void => {
    clearTimeout(resting);
    resting = setTimeout(rest, REST_AFTER);
  };

  addEventListener("scroll", () => { wake(); restSoon(); }, { passive: true });
  addEventListener("resize", () => { measure(); wake(); });
  measure();
  shown = target();
  show(shown);
  return {
    hold: () => { held = true; },
    release: () => { held = false; restSoon(); },
  };
};
