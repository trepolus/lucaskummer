import * as THREE from "three";
import { ERAS } from "../content/cv.ts";
import { SPLATS } from "../content/splats.ts";
import { bodyStretch, distanceFor, framingAt } from "../core/framing.ts";
import type { Journey } from "../core/journey.ts";
import { filamentPerLayer } from "../core/print.ts";
import { seededRandom } from "../core/random.ts";
import { Print } from "./Print.ts";
import { Strokes } from "./Strokes.ts";
import { paintStrokes } from "./strokeData.ts";
import { wordMask } from "./wordMask.ts";

const LETTERS = '720 300px "Overpass Variable"';
/** Strokes are soft anyway, so more pixels only cost time. */
const MAX_PIXEL_RATIO = 1.5;

/** The whole picture behind the page. Draws only when something changed. */
export class Stage {
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera();
  readonly #strokes: Strokes;
  readonly #print: Print;
  #journey: Journey = { turn: 0, landing: 0, layers: 0 };
  #sway = 0;

  /** Resolves when the letters can be drawn. Rejects where there is no WebGL. */
  static async create(canvas: HTMLCanvasElement, stops: readonly number[]): Promise<Stage> {
    await document.fonts.load(LETTERS, "LUCASKUMMER");
    return new Stage(canvas, stops);
  }

  private constructor(canvas: HTMLCanvasElement, stops: readonly number[]) {
    this.#renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.#renderer.shadowMap.enabled = true;
    const data = paintStrokes(wordMask("LUCAS", LETTERS), wordMask("KUMMER", LETTERS), SPLATS, seededRandom(3));
    this.#strokes = new Strokes(data, { axis: [0, 0, 1], landing: 0, stretch: 1 }, () => this.#draw());
    this.#print = new Print(filamentPerLayer(ERAS.map((era) => era.filament), stops));
    this.#scene.add(this.#strokes.mesh, this.#print.group, ...lights());
    this.resize();
  }

  resize(): void {
    this.#renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, devicePixelRatio));
    this.#renderer.setSize(innerWidth, innerHeight, false);
    this.show(this.#journey);
  }

  /** Turns the picture a few degrees away from where the journey puts it. */
  sway(degrees: number): void {
    this.#sway = degrees;
    this.show(this.#journey);
  }

  show(journey: Journey): void {
    this.#journey = journey;
    const aspect = innerWidth / innerHeight;
    this.#aim(aspect);
    const { x, y, z } = this.#camera.position.clone().sub(this.#target(aspect)).normalize();
    const view = { axis: [x, y, z], landing: journey.landing, stretch: bodyStretch(aspect) } as const;
    this.#strokes.update(view, journey.turn, this.#renderer.domElement.height);
    this.#print.update(journey.landing, journey.layers);
    this.#draw();
  }

  #target(aspect: number): THREE.Vector3 {
    return new THREE.Vector3(0, framingAt(this.#journey, aspect).targetY, 0);
  }

  #aim(aspect: number): void {
    const framing = framingAt(this.#journey, aspect);
    const distance = distanceFor(framing);
    const target = this.#target(aspect);
    const direction = new THREE.Vector3().setFromSphericalCoords(
      distance,
      THREE.MathUtils.degToRad(90 - framing.elevation),
      THREE.MathUtils.degToRad(framing.azimuth + this.#sway),
    );
    this.#camera.position.copy(target).add(direction);
    this.#camera.lookAt(target);
    this.#camera.fov = framing.lens;
    this.#camera.aspect = aspect;
    this.#camera.near = Math.max(0.1, distance - 12);
    this.#camera.far = distance + 12;
    const { x, y } = framing.shift;
    this.#camera.setViewOffset(innerWidth, innerHeight, -x * innerWidth, y * innerHeight, innerWidth, innerHeight);
    this.#camera.updateMatrixWorld();
  }

  #draw(): void {
    this.#renderer.render(this.#scene, this.#camera);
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
