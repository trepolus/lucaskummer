import { layersOf, stations } from "../content/cv.ts";
import { clamp } from "../core/maths.ts";
import type { Month } from "../core/month.ts";

/** Fills the stations of the CV while their layers are printed. A click on a station prints up to its end. */
export const cvPanel = (panel: HTMLElement, today: Month, printUpTo: (layer: number) => void): ((layers: number) => void) => {
  const rows = stations().map((station) => {
    const row = panel.querySelector<HTMLElement>(`[data-station="${station.id}"]`);
    if (!row) throw new Error(`no row for ${station.id}`);
    const run = layersOf(station, today);
    row.style.setProperty("--station", row.dataset["colour"]!);
    row.querySelector("a")!.addEventListener("click", (event) => {
      event.preventDefault();
      printUpTo(run.last);
    });
    return { row, ...run };
  });
  return (layers) => {
    // Rings lie inside an era, and the newest station comes first: the first match is the most precise one.
    const current = rows.find(({ first, last }) => first <= Math.ceil(layers) && Math.ceil(layers) <= last);
    for (const { row, first, last } of rows) {
      row.style.setProperty("--done", clamp((layers - first + 1) / (last - first + 1), 0, 1).toFixed(3));
      row.classList.toggle("current", row === current?.row);
    }
  };
};
