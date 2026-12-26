import { expect, test } from "vitest";
import { footerLine, GAP } from "../../src/line/footerLine.ts";

test.each([[360, 110], [1300, 300], [2400, 300]])("line at the end of a page of %d pixels is unbroken and stays in its box", (width, height) => {
  const line = footerLine({ x: 0, y: 0, width, height });
  for (const [i, { x, y }] of line.entries()) {
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(width);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(height);
    const before = line[i - 1];
    if (before) expect(Math.hypot(x - before.x, y - before.y)).toBeLessThanOrEqual(GAP + 0.001);
  }
  expect(line.at(-1)!.x).toBeGreaterThan(width * 0.9);
});
