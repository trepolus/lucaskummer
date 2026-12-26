import { bitmap, COLUMNS, ROWS } from "./letters.ts";

/** The page as a short film for the terminal: paint gathers into LUCAS, and LUCAS turns into KUMMER. */
export const FRAMES_PER_SECOND = 14;
/** From here on LUCAS is complete. */
export const GATHER = 1.6;
const REST = 1.2;
const TURN = 1.8;
export const SECONDS = GATHER + REST + TURN + REST;

const ESCAPE = "\x1b[";
export const RESET = `${ESCAPE}0m`;
const LUCAS = bitmap("LUCAS");
const KUMMER = bitmap("KUMMER");
const NIGHT = [[255, 176, 0], [255, 77, 109], [124, 92, 255], [34, 211, 197]] as const;
/** Neighbouring columns share a colour, which keeps a frame small. */
const STRIPE = 6;

export const paint = (share: number): string => {
  const at = Math.min(0.9999, Math.max(0, share)) * (NIGHT.length - 1);
  const [from, to] = [NIGHT[Math.floor(at)]!, NIGHT[Math.floor(at) + 1]!];
  return `${ESCAPE}38;2;${from.map((value, i) => Math.round(value + (to[i]! - value) * (at % 1))).join(";")}m`;
};

/** The same place always gets the same number between 0 and 1. */
const grain = (row: number, column: number): number => {
  const wave = Math.sin(row * 127.1 + column * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

const signAt = (row: number, column: number, second: number): string => {
  if (second < GATHER) {
    const wet = second / GATHER - grain(row, column) * 0.7;
    if (!LUCAS[row]![column]) return wet > 0 && wet < 0.12 ? "·" : " ";
    return wet <= 0 ? " " : wet < 0.1 ? "░" : wet < 0.2 ? "▒" : wet < 0.3 ? "▓" : "█";
  }
  const share = Math.min(1, Math.max(0, (second - GATHER - REST) / TURN));
  const width = Math.max(0.04, Math.abs(Math.cos(((1 - Math.cos(share * Math.PI)) / 2) * Math.PI)));
  const middle = (COLUMNS - 1) / 2;
  const word = share < 0.5 ? LUCAS : KUMMER;
  const isPaint = word[row]![Math.round(middle + (column - middle) / width)] ?? false;
  return !isPaint ? " " : width > 0.85 ? "█" : width > 0.5 ? "▓" : "▒";
};

export const frame = (second: number): string =>
  Array.from({ length: ROWS }, (_, row) => {
    let line = "  ";
    for (let column = 0; column < COLUMNS; column++) {
      if (column % STRIPE === 0) line += paint(column / COLUMNS);
      line += signAt(row, column, second);
    }
    return `${line}${RESET}\n`;
  }).join("");

/** Every picture of the film. Each one after the first goes back up and draws over the one before. */
export function* film(): Generator<string> {
  for (let i = 0; i <= SECONDS * FRAMES_PER_SECOND; i++) yield (i ? `${ESCAPE}${ROWS}A` : "\n") + frame(i / FRAMES_PER_SECOND);
}
