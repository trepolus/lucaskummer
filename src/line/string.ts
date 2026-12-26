/** How strongly neighbours pull on each other, how fast the thread returns to its drawing, and how fast it calms down. */
const TENSION = 0.24;
const RETURN = 0.004;
const DAMPING = 0.99;
const STILL = 0.02;

/**
 * The thread as a string: every point can swing sideways and pulls its neighbours along.
 * Only the part that moves is calculated.
 */
export class VibratingString {
  readonly offset: Float32Array;
  readonly #speed: Float32Array;
  #from = 0;
  #to = 0;

  constructor(points: number) {
    this.offset = new Float32Array(points);
    this.#speed = new Float32Array(points);
  }

  get still(): boolean {
    return this.#from >= this.#to;
  }

  /** Pulls the string sideways around a point. */
  pluck(point: number, distance: number, width = 16): void {
    const from = Math.max(1, point - width * 3);
    const to = Math.min(this.offset.length - 1, point + width * 3);
    for (let i = from; i < to; i++) this.offset[i]! += distance * Math.exp(-(((i - point) / width) ** 2));
    this.#from = this.still ? from : Math.min(this.#from, from);
    this.#to = Math.max(this.#to, to);
  }

  /** One step of 1/240 second. */
  step(): void {
    if (this.still) return;
    const { offset } = this;
    const speed = this.#speed;
    const from = Math.max(1, this.#from - 1);
    const to = Math.min(offset.length - 1, this.#to + 1);
    for (let i = from; i < to; i++) {
      const pull = offset[i - 1]! - 2 * offset[i]! + offset[i + 1]!;
      speed[i] = (speed[i]! + pull * TENSION - offset[i]! * RETURN) * DAMPING;
    }
    let [first, last] = [to, from];
    for (let i = from; i < to; i++) {
      offset[i]! += speed[i]!;
      if (Math.abs(offset[i]!) < STILL && Math.abs(speed[i]!) < STILL) {
        offset[i] = speed[i] = 0;
        continue;
      }
      first = Math.min(first, i);
      last = i + 1;
    }
    this.#from = first;
    this.#to = last;
  }
}
