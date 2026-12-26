/** Calls `draw` with the seconds since the start on every frame, until it returns false. */
export const frames = (draw: (seconds: number, delta: number) => boolean): void => {
  let start: number | undefined;
  let last = 0;
  const step = (now: number): void => {
    start ??= now;
    const seconds = (now - start) / 1000;
    const goOn = draw(seconds, seconds - last);
    last = seconds;
    if (goOn) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
