import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ALL_PIECES } from '../cube/pieces';
import { ROT_MATS, VECS } from '../cube/rot';
import type { CubeState, Face } from '../cube/state';
import { type Skin, XRAY, layerRange } from './mirror';

/** How fast glowing pieces breathe, in radians a second. */
const PULSE = 4.2;

const GAP = 0.28; // air between neighboring pieces
const MARGIN = 0.95; // black plastic showing around each sticker
const BODY = 0x0b0d14;
const MARKER = 0xff3d6e;
/** What a glowing piece turns into: the piece to look at is the pink one, on the big cube and in every small picture. */
const PINK = new THREE.Color(0xff7a9c);
const SHINE: Record<Exclude<Skin, 'xray'>, THREE.Color> = { gold: new THREE.Color(0xffcd42), silver: new THREE.Color(0xe6ebf5) };

const QUATS = ROT_MATS.map((m) =>
  new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1)),
);

interface StickerSpec {
  face: Face;
  normal: [number, number, number];
  u: [number, number, number];
  v: [number, number, number];
}

// For each side: its outward direction and two in-plane directions with u × v = normal.
const STICKERS: StickerSpec[] = [
  { face: 'R', normal: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { face: 'L', normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { face: 'U', normal: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { face: 'D', normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { face: 'F', normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { face: 'B', normal: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

interface Sticker {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  face: Face;
}

interface Cubie {
  group: THREE.Group;
  body: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  stickers: Sticker[];
  look: 'plain' | 'glow' | 'dim';
}

/** The meshes of one mirror cube. Knows nothing about moves, only how to show a position. */
export class CubeView {
  readonly root = new THREE.Group();
  readonly pickables: THREE.Object3D[] = [];
  private cubies = new Map<number, Cubie>();
  private skin: Skin = 'gold';
  private glowing = false;
  private looksKey = '|';

  constructor() {
    for (const i of ALL_PIECES) this.cubies.set(i, this.buildCubie(i));
    const core = new THREE.Mesh(new THREE.BoxGeometry(17, 17, 17), new THREE.MeshStandardMaterial({ color: BODY, roughness: 0.6 }));
    this.root.add(core);
    this.paint();
  }

  private buildCubie(index: number): Cubie {
    const cell = VECS[index];
    const ranges = [0, 1, 2].map((axis) => layerRange(axis, cell[axis]));
    const size = ranges.map(([lo, hi]) => hi - lo - GAP * 2);
    const center = ranges.map(([lo, hi]) => (lo + hi) / 2);

    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(size[0], size[1], size[2], 3, 1.15),
      new THREE.MeshStandardMaterial({ color: BODY, roughness: 0.42, metalness: 0.1, emissive: MARKER, emissiveIntensity: 0 }),
    );
    body.position.set(center[0], center[1], center[2]);
    body.userData.cubie = index;
    group.add(body);
    this.pickables.push(body);

    const stickers: Sticker[] = [];
    for (const spec of STICKERS) {
      const axis = spec.normal.findIndex((n) => n !== 0);
      if (cell[axis] !== spec.normal[axis]) continue; // not an outside surface of this piece
      const uAxis = spec.u.findIndex((n) => n !== 0);
      const vAxis = spec.v.findIndex((n) => n !== 0);
      const w = size[uAxis] - MARGIN * 2;
      const h = size[vAxis] - MARGIN * 2;
      const geometry = new THREE.ExtrudeGeometry(roundedRect(w, h, Math.min(1.7, w / 4, h / 4)), {
        depth: 0.3,
        bevelEnabled: true,
        bevelThickness: 0.22,
        bevelSize: 0.22,
        bevelSegments: 2,
        curveSegments: 5,
      });
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ emissive: MARKER, emissiveIntensity: 0 }));
      const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(...spec.u), new THREE.Vector3(...spec.v), new THREE.Vector3(...spec.normal));
      mesh.quaternion.setFromRotationMatrix(basis);
      const surface = size[axis] / 2 + 0.12;
      mesh.position.set(center[0] + spec.normal[0] * surface, center[1] + spec.normal[1] * surface, center[2] + spec.normal[2] * surface);
      mesh.userData.cubie = index;
      group.add(mesh);
      this.pickables.push(mesh);
      stickers.push({ mesh, face: spec.face });
    }

    this.root.add(group);
    return { group, body, stickers, look: 'plain' };
  }

  group(index: number): THREE.Group {
    return this.cubies.get(index)!.group;
  }

  /** The space each piece takes up right now. */
  boxes(): THREE.Box3[] {
    return [...this.cubies.values()].map(({ body }) => {
      body.geometry.computeBoundingBox();
      return body.geometry.boundingBox!.clone().applyMatrix4(body.matrixWorld);
    });
  }

  /** Show a position exactly (no animation). */
  sync(state: CubeState): void {
    for (const [i, cubie] of this.cubies) cubie.group.quaternion.copy(QUATS[state.rot[i]]);
  }

  setSkin(skin: Skin): void {
    if (skin === this.skin) return;
    this.skin = skin;
    this.paint();
  }

  /** Light some pieces up and gray some out. */
  setLooks(glow: readonly number[], dim: readonly number[]): void {
    const key = `${[...glow].sort().join()}|${[...dim].sort().join()}`;
    if (key === this.looksKey) return;
    this.looksKey = key;
    const glowSet = new Set(glow);
    const dimSet = new Set(dim);
    for (const [i, cubie] of this.cubies) cubie.look = glowSet.has(i) ? 'glow' : dimSet.has(i) ? 'dim' : 'plain';
    this.glowing = glowSet.size > 0;
    this.paint();
  }

  private paint(): void {
    const dimColor = new THREE.Color(0x4a5578);
    for (const cubie of this.cubies.values()) {
      for (const { mesh, face } of cubie.stickers) {
        const m = mesh.material;
        if (this.skin === 'xray') {
          m.color.setHex(XRAY[face].hex);
          m.metalness = 0;
          m.roughness = 0.38;
        } else {
          m.color.copy(SHINE[this.skin]);
          m.metalness = 1;
          m.roughness = 0.07;
        }
        // Among six bright colors a glowing piece would not stand out: in X-ray the others fade.
        const fade = cubie.look === 'dim' ? 0.72 : cubie.look === 'plain' && this.glowing && this.skin === 'xray' ? 0.6 : 0;
        if (fade) {
          m.color.lerp(dimColor, fade);
          m.metalness *= 0.25;
          m.roughness = 0.75;
        }
        m.emissiveIntensity = 0;
      }
      cubie.body.material.emissiveIntensity = 0;
    }
  }

  /** Animate the glow. Returns true while something is glowing. */
  pulse(seconds: number): boolean {
    if (!this.glowing) return false;
    this.blush(0.6 + 0.4 * Math.sin(seconds * PULSE));
    return true;
  }

  /** How brightly the glowing pieces shine, from 0 to 1. They are always pink. In X-ray they keep their color, and only the edges glow. */
  blush(much: number): void {
    for (const cubie of this.cubies.values()) {
      if (cubie.look !== 'glow') continue;
      cubie.body.material.emissiveIntensity = 0.5 + much * 0.6;
      for (const { mesh } of cubie.stickers) {
        const m = mesh.material;
        if (this.skin === 'xray') {
          m.emissiveIntensity = much * 0.3;
          continue;
        }
        m.color.copy(PINK);
        m.metalness = 0;
        m.roughness = 0.5;
        m.emissiveIntensity = 0.1 + much * 0.35;
      }
    }
  }

  dispose(): void {
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
  }
}
