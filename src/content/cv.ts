import { type Month, monthsInclusive } from "../core/month.ts";

/** What a visitor sees of one working period, and how it is printed. */
export type Era = {
  readonly id: string;
  readonly from: Month;
  readonly to: Month | "today";
  readonly heading: string;
  readonly place: string;
  readonly role: string;
  readonly text: string;
  readonly filament: Filament;
};

/** Colour and outline: a wall with `lobes` waves, each `depth` deep, around `radius`. */
export type Filament = {
  readonly colour: `#${string}`;
  readonly lobes: number;
  readonly depth: number;
  readonly radius: number;
};

export const FIRST_MONTH: Month = { year: 2014, month: 10 };

export const ERAS = [
  {
    id: "vienna",
    from: FIRST_MONTH,
    to: { year: 2019, month: 12 },
    heading: "Vienna",
    place: "TU Wien",
    role: "Business Informatics",
    text: "A term at INSA in Lyon, internships at TechTalk and IBM. For my thesis I read terabytes of taxi traces from Shanghai.",
    filament: { colour: "#ffb000", lobes: 8, depth: 0.1, radius: 1.02 },
  },
  {
    id: "consulting",
    from: { year: 2020, month: 1 },
    to: { year: 2025, month: 8 },
    heading: "Consulting",
    place: "Thoughtworks",
    role: "Senior Consultant Developer",
    text: "Kotlin, Java, React and a lot of tests.",
    filament: { colour: "#ff4d6d", lobes: 5, depth: 0.2, radius: 1 },
  },
  {
    id: "hospitals",
    from: { year: 2025, month: 9 },
    to: "today",
    heading: "Hospitals",
    place: "voize",
    role: "Senior Backend Engineer",
    text: "Integrations, gateways and Kubernetes, so that nurses can speak instead of type.",
    filament: { colour: "#22d3c5", lobes: 3, depth: 0.17, radius: 0.98 },
  },
] as const satisfies readonly Era[];

export const eraYears = ({ from, to }: Era): string => {
  if (to === "today") return `since ${from.year}`;
  return `${from.year} to ${to.year}`;
};

/** The number of finished layers at the end of each era. One layer is one month. */
export const layerStops = (eras: readonly Era[], today: Month): number[] =>
  eras.map(({ to }) => monthsInclusive(FIRST_MONTH, to === "today" ? today : to));
