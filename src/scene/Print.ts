import * as THREE from "three";
import { PRINT_HEIGHT } from "../core/framing.ts";
import { type Layer, wallRadius } from "../core/print.ts";
import { BRIM } from "./splatData.ts";

const SEGMENTS = 180;
/** Points across the round outer face of one line of filament. */
const PROFILE = 5;
const BULGE = 0.02;
const INDICES_PER_SEGMENT = (PROFILE - 1) * 6;
/** The first layer is made of splats; the walls stand on it. */
const BASE = 0.012;

const wallGeometry = (layers: readonly Layer[], thickness: number): THREE.BufferGeometry => {
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  for (const [layer, { filament, ring }] of layers.entries()) {
    const colour = new THREE.Color(ring ?? filament.colour);
    const start = positions.length / 3;
    for (let segment = 0; segment <= SEGMENTS; segment++) {
      const angle = (segment / SEGMENTS) * Math.PI * 2;
      const wall = wallRadius(layers, layer, angle);
      const shade = 0.97 + 0.04 * Math.sin(segment * 1.7 + layer * 3.1);
      for (let point = 0; point < PROFILE; point++) {
        const tilt = (point / (PROFILE - 1) - 0.5) * Math.PI;
        const radius = wall + (Math.cos(tilt) - 1) * BULGE;
        positions.push(Math.cos(angle) * radius, BASE + (layer + 0.5 + Math.sin(tilt) / 2) * thickness, Math.sin(angle) * radius);
        normals.push(Math.cos(angle) * Math.cos(tilt), Math.sin(tilt), Math.sin(angle) * Math.cos(tilt));
        colours.push(colour.r * shade, colour.g * shade, colour.b * shade);
      }
    }
    for (let segment = 0; segment < SEGMENTS; segment++) {
      for (let point = 0; point < PROFILE - 1; point++) {
        const a = start + segment * PROFILE + point;
        const b = a + PROFILE;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  return geometry;
};

const nozzle = (): THREE.Group => {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, colour: string, y: number, metalness = 0.1): void => {
    const part = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colour, metalness, roughness: 0.4 }));
    part.position.y = y;
    part.castShadow = true;
    group.add(part);
  };
  add(new THREE.CylinderGeometry(0.075, 0.018, 0.11, 24), "#c79a3a", 0.055, 0.6);
  add(new THREE.BoxGeometry(0.28, 0.15, 0.24), "#39435a", 0.185);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 16), "#aab3c4", 0.31, 0.6);
  for (let fin = 0; fin < 6; fin++) add(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 32), "#14161c", 0.37 + fin * 0.055);
  add(new THREE.CylinderGeometry(0.022, 0.022, 9, 12), "#f4f1ff", 5.1);
  return group;
};

/** The CV as a 3D print: bed, walls and the nozzle that draws them. */
export class Print {
  readonly group = new THREE.Group();
  readonly #layers: readonly Layer[];
  readonly #thickness: number;
  readonly #walls: THREE.Mesh;
  readonly #nozzle = nozzle();
  readonly #bed: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

  constructor(layers: readonly Layer[]) {
    this.#layers = layers;
    this.#thickness = PRINT_HEIGHT / layers.length;
    const wallMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide });
    this.#walls = new THREE.Mesh(wallGeometry(layers, this.#thickness), wallMaterial);
    this.#walls.castShadow = true;
    this.#walls.receiveShadow = true;
    this.#bed = new THREE.Mesh(
      new THREE.CylinderGeometry(BRIM * 1.12, BRIM * 1.12, 0.08, 128),
      new THREE.MeshStandardMaterial({ color: "#c3ccda", roughness: 0.8, transparent: true }),
    );
    this.#bed.position.y = -0.045;
    this.#bed.receiveShadow = true;
    this.group.add(this.#bed, this.#walls, this.#nozzle);
  }

  /** `printed` is the finished share of the print; `lift` takes it away to make room for the warren. */
  update(landing: number, printed: number, lift: number): void {
    const layers = printed * this.#layers.length;
    this.group.visible = landing > 0 && lift < 1;
    this.group.position.y = -lift * 7;
    this.#bed.material.opacity = landing ** 3;
    this.#bed.material.depthWrite = landing > 0.99;

    const segments = Math.floor(layers * SEGMENTS);
    this.#walls.geometry.setDrawRange(0, segments * INDICES_PER_SEGMENT);

    const layer = Math.min(Math.floor(layers), this.#layers.length - 1);
    const angle = (layers - Math.floor(layers)) * Math.PI * 2;
    const radius = wallRadius(this.#layers, layer, angle);
    const descent = (1 - landing) * 5 + lift * 14;
    this.#nozzle.position.set(Math.cos(angle) * radius, BASE + (layer + 1) * this.#thickness + descent, Math.sin(angle) * radius);
  }
}
