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

/** Height of the finished print; its layers share it. */
export const PRINT_HEIGHT = 3.4;

/** So narrow that both words stay sharp: with a wider lens the far ends of the body smear. */
const LETTER_LENS = 1.8;
const OBJECT_LENS = 26;

export const framingAt = ({ turn, landing, printed, lift, stroll }: Journey, aspect: number): Framing => {
  const portrait = aspect < 1;
  // Seen from the corner the body is wider than either word, so the camera steps back during the turn.
  const stepBack = 1 + 0.3 * Math.sin(Math.PI * turn);
  const letters = {
    height: (portrait ? 4.35 / aspect : Math.max(4.75 / aspect, 2.85)) * stepBack,
    elevation: 9 * Math.sin(Math.PI * turn),
    shiftX: 0,
    shiftY: portrait ? 0.13 : 0.1,
  };
  const print = {
    height: portrait ? 8.2 + printed * 2.8 : 5.2 + printed * 0.7,
    elevation: 21,
    targetY: printed * PRINT_HEIGHT * 0.5 + 0.25,
    shiftX: portrait ? 0 : -0.27,
    shiftY: portrait ? 0.27 : 0,
  };
  const warren = {
    height: portrait ? 6.6 : 3.5,
    elevation: 7,
    targetY: 1.15,
    shiftX: portrait ? 0 : -0.22,
    shiftY: portrait ? 0.27 : 0,
  };
  return {
    // The warren is flat: it turns gently around its best side instead of all the way.
    azimuth: mix(90 * turn + 34 * landing + printed * 66, 360 - 20 + stroll * 48, lift),
    elevation: mix(mix(letters.elevation, print.elevation, landing), warren.elevation, lift),
    lens: mixLog(LETTER_LENS, OBJECT_LENS, landing),
    height: mix(mixLog(letters.height, print.height, landing), warren.height, lift),
    targetY: mix(mix(0, print.targetY, landing), warren.targetY, lift),
    shift: {
      x: mix(mix(letters.shiftX, print.shiftX, landing), warren.shiftX, lift),
      y: mix(mix(letters.shiftY, print.shiftY, landing), warren.shiftY, lift),
    },
  };
};

/** How far away the camera must stand to show `height` through `lens`. */
export const distanceFor = ({ height, lens }: Framing): number => height / 2 / Math.tan((lens * Math.PI) / 360);
