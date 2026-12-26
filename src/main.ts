import { ERAS, FIRST_MONTH, layersOf, RINGS } from "./content/cv.ts";
import { COMMAND } from "./content/profile.ts";
import { SPLATS } from "./content/splats.ts";
import { daylight, journeyAt, type Moment, MOMENTS, presence, type Stay } from "./core/journey.ts";
import { addMonths, monthName, monthOf } from "./core/month.ts";
import { printLayers } from "./core/print.ts";
import { Stage } from "./scene/Stage.ts";
import { copyButton } from "./ui/copyButton.ts";
import { cursorWake } from "./ui/cursorWake.ts";
import { cvPanel } from "./ui/cvPanel.ts";
import { footerDrawing } from "./ui/footerDrawing.ts";
import { followScroll } from "./ui/followScroll.ts";
import { kanaCards } from "./ui/kanaCards.ts";
import { open } from "./ui/opening.ts";
import { turnByDragging } from "./ui/turnByDragging.ts";
import { xraySwitch } from "./ui/xray.ts";

const element = <T extends HTMLElement>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`missing ${selector}`);
  return found;
};

const start = async (): Promise<void> => {
  const root = document.documentElement;
  const canvas = element<HTMLCanvasElement>("#stage");
  const sections = { lucas: element("#lucas"), kummer: element("#kummer"), cv: element("#cv"), works: element("#works") };
  const readout = element("#readout");
  const layerNumber = element("#layer b");
  const layerMonth = element("#layer span");

  const today = monthOf(new Date());
  const layers = printLayers(
    ERAS.map((era) => ({ ...layersOf(era, today), filament: era.filament })),
    RINGS.map((ring) => ({ ...layersOf(ring, today), colour: ring.colour })),
  );
  const splats = matchMedia("(pointer: coarse)").matches ? SPLATS / 2 : SPLATS;
  const stage = await Stage.create(canvas, layers, splats);
  element("#count").textContent = splats.toLocaleString("en-GB");
  root.classList.add("scene");
  stage.loadWarren("/models/warren.bin").catch((reason: unknown) => console.warn("No warren:", reason));

  const at = (scroll: number): Stay => ({ from: scroll, to: scroll });
  const measure = (): Stay[] => {
    const { kummer, cv, works } = sections;
    const stay: Record<Moment, Stay> = {
      lucas: at(0),
      kummer: { from: kummer.offsetTop, to: kummer.offsetTop + innerHeight * 0.6 },
      bed: at(cv.offsetTop),
      printed: at(cv.offsetTop + cv.offsetHeight - innerHeight),
      works: at(works.offsetTop),
      end: at(root.scrollHeight - innerHeight),
    };
    return MOMENTS.map((moment) => stay[moment]);
  };
  const words: [HTMLElement, Moment, Moment][] = [
    [sections.lucas, "lucas", "lucas"],
    [sections.kummer, "kummer", "kummer"],
    [sections.cv, "bed", "printed"],
    [sections.works, "works", "end"],
  ];
  const places = [...document.querySelectorAll("nav > a")];

  const xray = xraySwitch(element<HTMLButtonElement>("#xray"), readout, stage);
  const fillPanel = cvPanel(sections.cv, today, (layer) => scroll.go(MOMENTS.indexOf("bed") + layer / layers.length));
  const scroll = followScroll(measure, (chapter) => {
    const journey = journeyAt(chapter);
    stage.show({ journey });
    const light = daylight(journey);
    root.style.setProperty("--daylight", light.toFixed(3));
    root.classList.toggle("day", light > 0.5);
    root.classList.toggle("works", chapter > MOMENTS.indexOf("works") - 0.5);
    for (const [section, from, to] of words) {
      const share = presence(chapter, from, to);
      section.style.opacity = share.toFixed(3);
      // Unseen words must not catch clicks meant for the picture, but keyboards and screen readers still find them.
      section.classList.toggle("away", share === 0);
    }
    // In step with `places`: Lucas, Kummer, CV, Works.
    const here = [0.5, 1.5, 3.5, Infinity].findIndex((end) => chapter < end);
    for (const [i, place] of places.entries()) place.setAttribute("aria-current", i === here ? "location" : "false");
    if (chapter > 0.5) xray.off();

    const printed = journey.printed * layers.length;
    fillPanel(printed);
    const layer = Math.max(1, Math.ceil(printed));
    layerNumber.textContent = `Layer ${layer},`;
    layerMonth.textContent = monthName(addMonths(FIRST_MONTH, layer - 1));
  });

  const show: Stage["show"] = (change) => stage.show(change);
  // The browser looked for the place in the address before the scene changed the layout.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  for (const [section, from] of words) {
    section.addEventListener("focusin", () => {
      if (section.classList.contains("away")) scroll.go(MOMENTS.indexOf(from));
    });
  }
  footerDrawing(element<HTMLCanvasElement>("#line"));
  turnByDragging(canvas, scroll);
  cursorWake(show);
  open(splats, readout, show);
  addEventListener("resize", () => stage.resize());
};

kanaCards(element(".kana"));
copyButton(element<HTMLButtonElement>("#copy"), COMMAND);

// The page is complete without the scene, so a browser without WebGL simply keeps the plain version.
start().catch((reason: unknown) => console.warn("Showing the plain page:", reason));
