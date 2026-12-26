import { type Month, monthsInclusive } from "../core/month.ts";

/** Something on the CV. One month of it is one printed layer. */
type Station = {
  readonly id: string;
  readonly from: Month;
  readonly to: Month | "today";
  readonly place: string;
  readonly role: string;
  readonly text: string;
};

/** The long stretches of the CV. Together they fill the print without a gap. */
export type Era = Station & { readonly filament: Filament };

/** Short stations during an era, printed as a ring in another colour. */
export type Ring = Station & { readonly to: Month; readonly colour: Colour };

export type Colour = `#${string}`;

/** Colour and outline: a wall with `lobes` waves, each `depth` deep, around `radius`. */
export type Filament = {
  readonly colour: Colour;
  readonly lobes: number;
  readonly depth: number;
  readonly radius: number;
};

export const FIRST_MONTH: Month = { year: 2014, month: 10 };

export const ERAS = [
  {
    id: "tu-wien",
    from: FIRST_MONTH,
    to: { year: 2019, month: 12 },
    place: "TU Wien",
    role: "BSc Business Informatics",
    text: "Computer science meets economics. For my thesis I read terabytes of taxi traces from Shanghai.",
    filament: { colour: "#ffb000", lobes: 8, depth: 0.1, radius: 1.02 },
  },
  {
    id: "thoughtworks",
    from: { year: 2020, month: 1 },
    to: { year: 2025, month: 8 },
    place: "Thoughtworks",
    role: "Senior Consultant Developer",
    text: "Kotlin, Java, React and TypeScript, with the tests written first.",
    filament: { colour: "#ff4d6d", lobes: 5, depth: 0.2, radius: 1 },
  },
  {
    id: "voize",
    from: { year: 2025, month: 9 },
    to: "today",
    place: "voize",
    role: "Senior Backend Engineer",
    text: "Integrations, gateways and Kubernetes, so that nurses can speak instead of type.",
    filament: { colour: "#22d3c5", lobes: 3, depth: 0.17, radius: 0.98 },
  },
] as const satisfies readonly Era[];

export const RINGS = [
  {
    id: "techtalk",
    from: { year: 2015, month: 9 },
    to: { year: 2015, month: 9 },
    place: "TechTalk",
    role: "Intern",
    text: "First contact with modern software development and testing.",
    colour: "#ff7a2f",
  },
  {
    id: "ibm",
    from: { year: 2016, month: 8 },
    to: { year: 2016, month: 9 },
    place: "IBM",
    role: "Junior Tech Specialist, intern",
    text: "First distributed system: a Raspberry Pi that turned speech into text.",
    colour: "#2f6bff",
  },
  {
    id: "insa",
    from: { year: 2017, month: 9 },
    to: { year: 2018, month: 1 },
    place: "INSA Lyon",
    role: "Erasmus semester",
    text: "Communications, network infrastructure and operating systems.",
    colour: "#7c5cff",
  },
] as const satisfies readonly Ring[];

export const SKILLS = [
  { name: "Backend", list: "Kotlin, Java, Spring Boot, TypeScript, Python" },
  { name: "Infrastructure", list: "Kubernetes, Docker, AWS, GCP, CI/CD, Grafana" },
  { name: "Habits", list: "Tests first, pairing, small steps" },
  { name: "Languages", list: "German (native), English (C1), French (B2), Japanese (just started)" },
] as const;

/** Years as written on a CV. */
export const years = ({ from, to }: Pick<Station, "from" | "to">): string => {
  if (to === "today") return `since ${from.year}`;
  return from.year === to.year ? `${from.year}` : `${from.year} to ${to.year}`;
};

/** The whole CV, newest first: the same order as the print, seen from the top. */
export const stations = (): (Era | Ring)[] =>
  [...ERAS, ...RINGS].toSorted((a, b) => monthsInclusive(FIRST_MONTH, b.from) - monthsInclusive(FIRST_MONTH, a.from));

/** The first and the last layer of a station, counted from one. */
export const layersOf = ({ from, to }: Pick<Station, "from" | "to">, today: Month): { first: number; last: number } => ({
  first: monthsInclusive(FIRST_MONTH, from),
  last: monthsInclusive(FIRST_MONTH, to === "today" ? today : to),
});
