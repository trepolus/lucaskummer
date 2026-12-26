import { expect, test } from "vitest";
import { ERAS, FIRST_MONTH, layersOf, RINGS, stations, years } from "../../src/content/cv.ts";
import { orderByDepth } from "../../src/core/depthSort.ts";
import { addMonths, monthName } from "../../src/core/month.ts";
import { printLayers } from "../../src/core/print.ts";

const today = { year: 2026, month: 12 } as const;
const layers = printLayers(
  ERAS.map((era) => ({ ...layersOf(era, today), filament: era.filament })),
  RINGS.map((ring) => ({ ...layersOf(ring, today), colour: ring.colour })),
);

test("one layer per month, and the last layer is the current month", () => {
  expect(layers).toHaveLength(147);
  expect(monthName(addMonths(FIRST_MONTH, layers.length - 1))).toBe("December 2026");
});

test("eras follow each other without a gap", () => {
  for (const [i, era] of ERAS.entries()) {
    const next = ERAS[i + 1];
    if (era.to === "today") expect(next).toBeUndefined();
    else expect(addMonths(era.to, 1)).toEqual(next?.from);
  }
});

test("every layer has the filament of its era", () => {
  expect([0, 62, 63, 130, 131, 146].map((i) => layers[i]!.filament.lobes)).toEqual([8, 8, 5, 5, 3, 3]);
});

test("short stations are rings in their own months", () => {
  const months = layers.flatMap(({ ring }, i) => (ring ? [monthName(addMonths(FIRST_MONTH, i))] : []));
  expect(months).toEqual([
    "September 2015", "August 2016", "September 2016",
    "September 2017", "October 2017", "November 2017", "December 2017", "January 2018",
  ]);
});

test("CV runs from the newest station to the oldest, like the print from top to bottom", () => {
  expect(stations().map(({ id }) => id)).toEqual(["voize", "thoughtworks", "insa", "ibm", "techtalk", "tu-wien"]);
  expect(stations().map(years)).toEqual(["since 2025", "2020 to 2025", "2017 to 2018", "2016", "2015", "2014 to 2019"]);
});

test("depth order runs from far to near and keeps every splat", () => {
  expect([...orderByDepth(Float32Array.of(3, -2, 9, 0.5))]).toEqual([1, 3, 0, 2]);
  expect([...orderByDepth(Float32Array.of(4, 4, 4))]).toEqual([0, 1, 2]);
});
