import { ERAS, FIRST_MONTH, layerStops } from "./content/cv.ts";
import { addMonths, monthName, monthOf } from "./core/month.ts";
import { daylight, journeyAt } from "./core/journey.ts";
import { Stage } from "./scene/Stage.ts";
import { followScroll } from "./ui/followScroll.ts";
import { invite } from "./ui/invite.ts";
import { turnByDragging } from "./ui/turnByDragging.ts";

const element = <T extends Element>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`missing ${selector}`);
  return found;
};

const start = async (): Promise<void> => {
  const root = document.documentElement;
  const canvas = element<HTMLCanvasElement>("#stage");
  const layerNumber = element("#layer b");
  const layerMonth = element("#layer span");
  const layerNote = element<HTMLElement>("#layer");
  const chapters = [...document.querySelectorAll<HTMLElement>(".chapter")];
  const sides = [element("nav a[href='#lucas']"), element("nav a[href='#kummer']")];

  const stops = layerStops(ERAS, monthOf(new Date()));
  const stage = await Stage.create(canvas, stops);
  root.classList.add("scene");

  const scroll = followScroll(chapters, (chapter) => {
    const journey = journeyAt(chapter, stops);
    stage.show(journey);
    const light = daylight(journey.turn);
    root.style.setProperty("--daylight", light.toFixed(3));
    root.classList.toggle("day", light > 0.5);
    for (const [i, side] of sides.entries()) side.toggleAttribute("aria-current", (light > 0.5 ? 1 : 0) === i);
    for (const [i, block] of chapters.entries()) block.style.opacity = String(Math.max(0, 1 - Math.abs(chapter - i) * 2.6));

    const layer = Math.ceil(journey.layers);
    layerNote.style.opacity = layer > 0 ? "1" : "0";
    layerNumber.textContent = `Layer ${layer}`;
    layerMonth.textContent = monthName(addMonths(FIRST_MONTH, Math.max(0, layer - 1)));
  });
  turnByDragging(canvas, scroll);
  invite((degrees) => stage.sway(degrees));
  addEventListener("resize", () => stage.resize());
};

// The page is complete without the scene, so a browser without WebGL simply keeps the plain version.
start().catch((reason: unknown) => console.warn("Showing the plain page:", reason));
