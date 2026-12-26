import type { Journey } from "./journey.ts";
import { mix, mixLog } from "./maths.ts";

/** A camera described by what it shows, not by where it stands. Angles in degrees, lengths in scene units. */
export type Framing = {
  /** 0 looks at the front, 90 at the right side. */
  readonly azimuth: number;
  readonly elevation: number;
  readonly lens: number;
  /** Height of the picture at the target. */
  readonly height: number;
  readonly targetY: number;
  /** Moves the picture sideways and up, in shares of the screen. */
  readonly shift: { readonly x: number; readonly y: number };
};

/** Half the size of the lettered body. Portrait screens get letters twice as tall. */
export const BODY = { halfWidth: 1.95, halfHeight: 0.78 } as const;
export const bodyStretch = (aspect: number): number => (aspect < 1 ? 2 : 1);

/** Height of one printed layer. */
export const LAYER = 0.024;

/** So narrow that both words stay sharp: with a wider lens the far ends of the body smear. */
const LETTER_LENS = 1.8;
const PRINT_LENS = 26;

export const framingAt = ({ turn, landing, layers }: Journey, aspect: number): Framing => {
  const portrait = aspect < 1;
  const letterHeight = portrait ? 4.35 / aspect : Math.max(4.75 / aspect, 2.85);
  const printed = layers * LAYER;
  const printHeight = portrait ? 7.4 + printed * 0.5 : 4.4 + printed * 0.35;
  // Seen from the corner the body is wider than either word, so the camera steps back during the turn.
  const stepBack = 1 + 0.3 * Math.sin(Math.PI * turn);
  return {
    azimuth: 90 * turn + 34 * landing + layers * 0.45,
    elevation: mix(9 * Math.sin(Math.PI * turn), 21, landing),
    lens: mixLog(LETTER_LENS, PRINT_LENS, landing),
    height: mixLog(letterHeight * stepBack, printHeight, landing),
    targetY: mix(0, printed * 0.5 + 0.25, landing),
    shift: {
      x: portrait ? 0 : -0.18 * landing,
      y: portrait ? mix(0.13, 0.17, landing) : mix(0.1, 0, landing),
    },
  };
};

/** How far away the camera must stand to show `height` through `lens`. */
export const distanceFor = ({ height, lens }: Framing): number => height / 2 / Math.tan((lens * Math.PI) / 360);
