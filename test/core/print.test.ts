import { expect, test } from "vitest";
import { ERAS, FIRST_MONTH, layerStops } from "../../src/content/cv.ts";
import { orderByDepth } from "../../src/core/depthSort.ts";
import { addMonths, monthName } from "../../src/core/month.ts";
import { filamentPerLayer } from "../../src/core/print.ts";

const december = { year: 2026, month: 12 } as const;

test("one layer per month, and the last layer is the current month", () => {
  const stops = layerStops(ERAS, december);
  expect(stops).toEqual([63, 131, 147]);
  expect(monthName(addMonths(FIRST_MONTH, stops.at(-1)! - 1))).toBe("December 2026");
});

test("eras follow each other without a gap", () => {
  for (const [i, era] of ERAS.entries()) {
    const next = ERAS[i + 1];
    if (era.to === "today") expect(next).toBeUndefined();
    else expect(addMonths(era.to, 1)).toEqual(next?.from);
  }
});

test("every layer has the filament of its era", () => {
  const layers = filamentPerLayer(ERAS.map((era) => era.filament), layerStops(ERAS, december));
  expect(layers).toHaveLength(147);
  expect([0, 62, 63, 130, 131, 146].map((i) => layers[i]!.lobes)).toEqual([8, 8, 5, 5, 3, 3]);
});

test("depth order runs from far to near and keeps every stroke", () => {
  expect([...orderByDepth(Float32Array.of(3, -2, 9, 0.5))]).toEqual([1, 3, 0, 2]);
  expect([...orderByDepth(Float32Array.of(4, 4, 4))]).toEqual([0, 1, 2]);
});
