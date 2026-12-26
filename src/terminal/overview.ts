import { SKILLS, stations, years } from "../content/cv.ts";
import { LINKS } from "../content/links.ts";
import { ADDRESS } from "../content/profile.ts";
import { WORKS } from "../content/works.ts";
import { frame, GATHER, paint, RESET, SECONDS } from "./film.ts";

const BOLD = "\x1b[1m";
const FAINT = "\x1b[2m";
const LINE = 76;

const wrap = (text: string, indent: string): string => {
  const lines = [""];
  for (const word of text.split(" ")) {
    if (lines.at(-1)!.length + word.length + indent.length + 1 > LINE) lines.push("");
    lines.push(`${lines.pop()!} ${word}`.trimStart());
  }
  return lines.map((line) => indent + line).join("\n");
};

const title = (text: string, colour: number): string => `\n  ${BOLD}${paint(colour)}${text}${RESET}\n`;
const row = (left: string, right: string): string => `  ${BOLD}${left.padEnd(16)}${RESET}${right}\n`;

/** Everything under the name: short enough for one window. */
export const facts = (): string =>
  [
    `\n${wrap("Senior backend engineer in Berlin. By day I build integrations and gateways, so that nurses can speak instead of type. At night I print, scan and render things nobody asked for.", "  ")}\n`,
    title("Work", 0),
    ...stations().map((entry) => row(entry.place, `${entry.role} ${FAINT}${years(entry)}${RESET}`)),
    title("Skills", 0.33),
    ...SKILLS.map(({ name, list }) => row(name, list.replace(" (native)", "").replace(" (just started)", " (new)"))),
    title("Made at night", 0.66),
    ...WORKS.map(({ name, text }) => `  ${BOLD}${name}${RESET}\n${FAINT}${wrap(text, "  ")}${RESET}\n`),
    title("Say hello", 1),
    ...LINKS.map(({ label, href }) => row(label, href)),
    row("Website", ADDRESS),
  ].join("");

/** What `curl` shows. It stands still, because scripts and assistants use curl too and would wait for a film. */
export const overview = (): string =>
  `\n${frame(GATHER)}\n${frame(SECONDS)}${facts()}\n  ${FAINT}It also moves:  curl ${ADDRESS}live${RESET}\n  ${FAINT}As plain text:  curl ${ADDRESS}llms.txt${RESET}\n\n`;
