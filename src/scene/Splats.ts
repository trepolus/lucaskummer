import * as THREE from "three";
import type { Training } from "../core/training.ts";
import type { Sorted, SortRequest } from "./sort.worker.ts";
import type { Shape, SplatData } from "./splatData.ts";
import { splatFragment, splatVertex } from "./splatShader.ts";
import { sortSplats, type View } from "./splatSort.ts";

const TEXTURE_WIDTH = 512;

const texture = (data: Float32Array): THREE.DataTexture => {
  const height = Math.ceil(data.length / 4 / TEXTURE_WIDTH);
  const padded = new Float32Array(TEXTURE_WIDTH * height * 4);
  padded.set(data);
  const result = new THREE.DataTexture(padded, TEXTURE_WIDTH, height, THREE.RGBAFormat, THREE.FloatType);
  result.needsUpdate = true;
  return result;
};

const differs = (a: View, b: View): boolean =>
  Math.hypot(a.axis[0] - b.axis[0], a.axis[1] - b.axis[1], a.axis[2] - b.axis[2]) > 0.015 ||
  Math.abs(a.landing - b.landing) > 0.02 ||
  Math.abs(a.lift - b.lift) > 0.02 ||
  a.stretch !== b.stretch;

export type Look = {
  readonly turn: number;
  readonly pixels: number;
  readonly training: Training;
  readonly xray: number;
  readonly cursor: { readonly x: number; readonly y: number; readonly push: number };
};

/** The splats that form name, first layer and warren. They are blended, so a worker keeps them sorted from far to near. */
export class Splats {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  readonly #data: SplatData;
  readonly #index: THREE.InstancedBufferAttribute;
  readonly #worker = new Worker(new URL("./sort.worker.ts", import.meta.url), { type: "module" });
  #sorted: View;
  #busy = false;
  #sortTime = 0;

  /** `onSorted` is called when a new order has arrived and the picture should be drawn again. */
  constructor(data: SplatData, first: View, onSorted: () => void) {
    this.#data = data;
    // Until the warren has arrived, "up" means staying on the bed.
    const places = { home: data.home, bed: data.bed, warren: data.bed };
    const geometry = new THREE.InstancedBufferGeometry();
    const corners = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
    geometry.setAttribute("position", new THREE.BufferAttribute(corners, 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const start = performance.now();
    this.#index = new THREE.InstancedBufferAttribute(sortSplats(places, first), 1);
    this.#sortTime = performance.now() - start;
    this.#index.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("index", this.#index);
    geometry.instanceCount = data.count;
    this.#sorted = first;

    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: splatVertex,
      fragmentShader: splatFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        home: { value: texture(data.home) },
        homeNormal: { value: texture(data.homeNormal) },
        bed: { value: texture(data.bed) },
        warm: { value: texture(data.warm) },
        cold: { value: texture(data.cold) },
        warren: { value: texture(data.bed) },
        warrenNormal: { value: texture(data.homeNormal) },
        turn: { value: 0 },
        landing: { value: 0 },
        lift: { value: 0 },
        stretch: { value: 1 },
        pixels: { value: 1 },
        visible: { value: data.count },
        size: { value: 1 },
        xray: { value: 0 },
        cursor: { value: new THREE.Vector3() },
      },
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;

    this.#ask({ kind: "places", places });
    this.#worker.addEventListener("message", ({ data: { order, milliseconds } }: MessageEvent<Sorted>) => {
      this.#index.array.set(order);
      this.#index.needsUpdate = true;
      this.#sortTime = milliseconds;
      this.#busy = false;
      onSorted();
    });
  }

  get count(): number {
    return this.#data.count;
  }

  /** Milliseconds the last sorting took. */
  get sortTime(): number {
    return this.#sortTime;
  }

  setWarren({ place, normal }: Shape): void {
    const { uniforms } = this.mesh.material;
    uniforms["warren"]!.value = texture(place);
    uniforms["warrenNormal"]!.value = texture(normal);
    this.#ask({ kind: "places", places: { home: this.#data.home, bed: this.#data.bed, warren: place } });
    this.#ask({ kind: "view", view: this.#sorted });
  }

  update(view: View, { turn, pixels, training, xray, cursor }: Look): void {
    const { uniforms } = this.mesh.material;
    uniforms["turn"]!.value = turn;
    uniforms["landing"]!.value = view.landing;
    uniforms["lift"]!.value = view.lift;
    uniforms["stretch"]!.value = view.stretch;
    uniforms["pixels"]!.value = pixels;
    uniforms["visible"]!.value = training.splats;
    uniforms["size"]!.value = training.size * Math.sqrt(262144 / this.count);
    uniforms["xray"]!.value = xray;
    (uniforms["cursor"]!.value as THREE.Vector3).set(cursor.x, cursor.y, cursor.push);
    if (this.#busy || !differs(view, this.#sorted)) return;
    this.#busy = true;
    this.#sorted = view;
    this.#ask({ kind: "view", view });
  }

  #ask(request: SortRequest): void {
    this.#worker.postMessage(request);
  }
}
