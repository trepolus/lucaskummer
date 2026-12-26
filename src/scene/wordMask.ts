import type { Mask } from "../core/intersection.ts";

const WIDTH = 1400;
const HEIGHT = 420;

/** Draws a word so that its ink fills the whole mask. The font must be loaded before. */
export const wordMask = (word: string, font: string): Mask => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no 2D canvas");
  context.font = font;
  context.letterSpacing = "26px";
  context.textBaseline = "alphabetic";
  const ink = context.measureText(word);
  const inkWidth = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
  const inkHeight = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
  context.scale(WIDTH / inkWidth, HEIGHT / inkHeight);
  context.fillText(word, ink.actualBoundingBoxLeft, ink.actualBoundingBoxAscent);
  const pixels = context.getImageData(0, 0, WIDTH, HEIGHT).data;
  const set = new Uint8Array(WIDTH * HEIGHT);
  for (let i = 0; i < set.length; i++) set[i] = pixels[i * 4 + 3]! > 127 ? 1 : 0;
  return { width: WIDTH, height: HEIGHT, set };
};
