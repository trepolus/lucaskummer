import * as THREE from "three";
import { bodyStretch, distanceFor, framingAt } from "../core/framing.ts";
import { type Journey, journeyAt } from "../core/journey.ts";
import type { Layer } from "../core/print.ts";
import { seededRandom } from "../core/random.ts";
import { trained, type Training } from "../core/training.ts";
import { Print } from "./Print.ts";
import { letterSplats, warrenShape } from "./splatData.ts";
import { Splats } from "./Splats.ts";
import { wordMask } from "./wordMask.ts";

const LETTERS = '720 300px "Overpass Variable"';
/** Sharper than this cannot be told apart, and in motion not even that. */
const STILL_RATIO = 2;
const MOVING_RATIO = 1.4;
const STILL_AFTER = 220;

/** Everything that can change in the picture. */
export type Scene = {
  readonly journey: Journey;
  /** Degrees by which the name leans out of its place. */
  readonly sway: number;
  readonly training: Training;
  /** 0 shows paint, 1 shows the splats it is made of. */
  readonly xray: number;
  readonly cursor: { readonly x: number; readonly y: number; readonly push: number };
};

/** The whole picture behind the page. Draws only when something changed, and at most once per frame. */
export class Stage {
  readonly #renderer: THREE.WebGLRenderer;
  readonly #world = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera();
  readonly #splats: Splats;
  readonly #print: Print;
  #scene: Scene;
  #waiting = false;
  #ratio = 0;
  #still: ReturnType<typeof setTimeout> | undefined;

  /** Resolves when the letters can be drawn. Rejects where there is no WebGL. */
  static async create(canvas: HTMLCanvasElement, layers: readonly Layer[], splats: number): Promise<Stage> {
    await document.fonts.load(LETTERS, "LUCASKUMMER");
    return new Stage(canvas, layers, splats);
  }

  private constructor(canvas: HTMLCanvasElement, layers: readonly Layer[], splats: number) {
    // Smoothing edges multiplies the work for every splat, and on a fine screen nobody sees it.
    this.#renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: devicePixelRatio < 2, powerPreference: "high-performance" });
    this.#renderer.shadowMap.enabled = true;
    const data = letterSplats(wordMask("LUCAS", LETTERS), wordMask("KUMMER", LETTERS), splats, seededRandom(3));
    this.#splats = new Splats(data, { axis: [0, 0, 1], landing: 0, lift: 0, stretch: 1 }, () => this.show({}));
    this.#print = new Print(layers);
    this.#world.add(this.#splats.mesh, this.#print.group, ...lights());
    this.#scene = { journey: journeyAt(0), sway: 0, training: trained(splats), xray: 0, cursor: { x: 0, y: 0, push: 0 } };
    this.resize();
  }

  /** What an X-ray of the picture tells: how many splats there are and how long sorting them takes. */
  get facts(): { readonly splats: number; readonly sortTime: number } {
    return { splats: this.#splats.count, sortTime: this.#splats.sortTime };
  }

  async loadWarren(url: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`warren: ${response.status}`);
    this.#splats.setWarren(warrenShape(await response.arrayBuffer(), this.#splats.count, seededRandom(5)));
    this.show({});
  }

  resize(): void {
    this.#ratio = 0;
    this.show({});
  }

  /** Draws coarser while the picture moves and sharpens it when it comes to rest. */
  #sharpen(limit: number): void {
    const ratio = Math.min(limit, devicePixelRatio);
    if (ratio === this.#ratio) return;
    this.#ratio = ratio;
    this.#renderer.setPixelRatio(ratio);
    this.#renderer.setSize(innerWidth, innerHeight, false);
  }

  show(change: Partial<Scene>): void {
    this.#scene = { ...this.#scene, ...change };
    if (this.#waiting) return;
    this.#waiting = true;
    requestAnimationFrame(() => {
      this.#waiting = false;
      this.#sharpen(MOVING_RATIO);
      this.#arrange();
      this.#draw();
      clearTimeout(this.#still);
      this.#still = setTimeout(() => {
        this.#sharpen(STILL_RATIO);
        this.#arrange();
        this.#draw();
      }, STILL_AFTER);
    });
  }

  #arrange(): void {
    const { journey, sway, training, xray, cursor } = this.#scene;
    const { turn, landing, printed, lift } = journey;
    const aspect = innerWidth / innerHeight;
    const { x, y, z } = this.#aim(aspect, sway);
    const view = { axis: [x, y, z], landing, lift, stretch: bodyStretch(aspect) } as const;
    this.#splats.update(view, { turn, training, xray, cursor, pixels: this.#renderer.domElement.height });
    this.#print.update(landing, printed, lift);
  }

  /** Points the camera and returns the direction from the target to it. */
  #aim(aspect: number, sway: number): THREE.Vector3 {
    const framing = framingAt(this.#scene.journey, aspect);
    const distance = distanceFor(framing);
    const target = new THREE.Vector3(0, framing.targetY, 0);
    const direction = new THREE.Vector3().setFromSphericalCoords(
      1,
      THREE.MathUtils.degToRad(90 - framing.elevation),
      THREE.MathUtils.degToRad(framing.azimuth + sway),
    );
    this.#camera.position.copy(target).addScaledVector(direction, distance);
    this.#camera.lookAt(target);
    this.#camera.fov = framing.lens;
    this.#camera.aspect = aspect;
    this.#camera.near = Math.max(0.1, distance - 12);
    this.#camera.far = distance + 12;
    const { x, y } = framing.shift;
    this.#camera.setViewOffset(innerWidth, innerHeight, -x * innerWidth, y * innerHeight, innerWidth, innerHeight);
    this.#camera.updateMatrixWorld();
    return direction;
  }

  #draw(): void {
    this.#renderer.render(this.#world, this.#camera);
  }
}

const lights = (): THREE.Object3D[] => {
  const sun = new THREE.DirectionalLight("#fff4e2", 2.6);
  sun.position.set(3, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3 });
  return [sun, new THREE.HemisphereLight("#ffffff", "#8f9bb3", 2)];
};
