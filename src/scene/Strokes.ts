import * as THREE from "three";
import type { SortRequest } from "./sort.worker.ts";
import type { StrokeData } from "./strokeData.ts";
import { strokeFragment, strokeVertex } from "./strokeShader.ts";
import { sortStrokes, type View } from "./strokeSort.ts";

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
  Math.hypot(a.axis[0] - b.axis[0], a.axis[1] - b.axis[1], a.axis[2] - b.axis[2]) > 0.02 ||
  Math.abs(a.landing - b.landing) > 0.02 ||
  a.stretch !== b.stretch;

/** The paint strokes that form both words. They are blended, so a worker keeps them sorted from far to near. */
export class Strokes {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  readonly #index: THREE.InstancedBufferAttribute;
  readonly #worker = new Worker(new URL("./sort.worker.ts", import.meta.url), { type: "module" });
  #sorted: View;
  #busy = false;

  /** `onSorted` is called when a new order has arrived and the picture should be drawn again. */
  constructor(data: StrokeData, first: View, onSorted: () => void) {
    const geometry = new THREE.InstancedBufferGeometry();
    const corners = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
    geometry.setAttribute("position", new THREE.BufferAttribute(corners, 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.#index = new THREE.InstancedBufferAttribute(sortStrokes(data.home, data.bed, first), 1);
    this.#index.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("index", this.#index);
    geometry.instanceCount = data.count;
    this.#sorted = first;

    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: strokeVertex,
      fragmentShader: strokeFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        home: { value: texture(data.home) },
        bed: { value: texture(data.bed) },
        warm: { value: texture(data.warm) },
        cold: { value: texture(data.cold) },
        turn: { value: 0 },
        landing: { value: 0 },
        stretch: { value: 1 },
        pixels: { value: 1 },
      },
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;

    this.#ask({ kind: "strokes", home: data.home, bed: data.bed });
    this.#worker.addEventListener("message", ({ data: order }: MessageEvent<Float32Array>) => {
      this.#index.array.set(order);
      this.#index.needsUpdate = true;
      this.#busy = false;
      onSorted();
    });
  }

  update(view: View, turn: number, pixels: number): void {
    const { uniforms } = this.mesh.material;
    uniforms["turn"]!.value = turn;
    uniforms["landing"]!.value = view.landing;
    uniforms["stretch"]!.value = view.stretch;
    uniforms["pixels"]!.value = pixels;
    if (this.#busy || !differs(view, this.#sorted)) return;
    this.#busy = true;
    this.#sorted = view;
    this.#ask({ kind: "view", view });
  }

  #ask(request: SortRequest): void {
    this.#worker.postMessage(request);
  }
}
