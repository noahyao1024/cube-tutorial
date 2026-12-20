import { INV, MUL, ROT_COUNT, ROT_ID, ROT_VEC, VECS, type Vec, axisRot, rotate, vecIndex } from './rot';
import { type Turn, parseAlg, parseMove } from './notation';

export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B';

export const FACE_VEC: Record<Face, Vec> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  R: [1, 0, 0],
  L: [-1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
};

export const FACES: readonly Face[] = ['U', 'D', 'L', 'R', 'F', 'B'];

export function vecToFace(v: Vec): Face {
  const f = FACES.find((k) => FACE_VEC[k][0] === v[0] && FACE_VEC[k][1] === v[1] && FACE_VEC[k][2] === v[2]);
  if (!f) throw new Error(`Not a face direction: ${v}`);
  return f;
}

const CENTER_U = vecIndex(FACE_VEC.U);
const CENTER_F = vecIndex(FACE_VEC.F);

// FRAME[u * 27 + f] is the whole-cube rotation that puts the U and F centers on cells u and f.
const FRAME = new Int8Array(27 * 27).fill(-1);
for (let r = 0; r < ROT_COUNT; r++) FRAME[ROT_VEC[r][CENTER_U] * 27 + ROT_VEC[r][CENTER_F]] = r;

const SERIAL = 'abcdefghijklmnopqrstuvwx';

/**
 * A 3x3x3 cube position. Each of the 27 cubies is named by its home cell
 * and stores one number: how it has been rotated about the cube's center.
 * Where it sits now follows from that rotation.
 */
export class CubeState {
  readonly rot: Uint8Array;

  constructor(rot?: Uint8Array) {
    this.rot = rot ? Uint8Array.from(rot) : new Uint8Array(27);
  }

  static solved(): CubeState {
    return new CubeState();
  }

  static from(alg: string | readonly string[]): CubeState {
    return new CubeState().apply(alg);
  }

  clone(): CubeState {
    return new CubeState(this.rot);
  }

  equals(other: CubeState): boolean {
    return this.rot.every((r, i) => r === other.rot[i]);
  }

  /** Grid index of the cell cubie `i` sits in now. */
  posIndex(i: number): number {
    return ROT_VEC[this.rot[i]][i];
  }

  pos(i: number): Vec {
    return VECS[this.posIndex(i)];
  }

  /** The cubie sitting in a cell. */
  cubieAt(cell: Vec): number {
    const target = vecIndex(cell);
    for (let i = 0; i < 27; i++) if (ROT_VEC[this.rot[i]][i] === target) return i;
    throw new Error('Broken cube state');
  }

  applyTurn(turn: Turn): this {
    const r = axisRot(turn.axis, turn.q);
    for (let i = 0; i < 27; i++) {
      const layer = VECS[ROT_VEC[this.rot[i]][i]][turn.axis] + 1;
      if (turn.mask & (1 << layer)) this.rot[i] = MUL[r][this.rot[i]];
    }
    return this;
  }

  apply(alg: string | readonly string[]): this {
    for (const move of parseAlg(alg)) this.applyTurn(parseMove(move));
    return this;
  }

  /** How the whole cube is being held: the rotation that carries the centers to where they are. */
  frame(): number {
    return FRAME[this.posIndex(CENTER_U) * 27 + this.posIndex(CENTER_F)];
  }

  /** Rotation of cubie `i` measured against the centers, so it ignores how the cube is held. */
  relRot(i: number): number {
    return MUL[INV[this.frame()]][this.rot[i]];
  }

  /** Is cubie `i` exactly home (right cell, right way round)? */
  isHome(i: number): boolean {
    return this.rot[i] === this.frame();
  }

  isSolved(): boolean {
    const g = this.frame();
    for (let i = 0; i < 27; i++) {
      const v = VECS[i];
      const kind = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]);
      if (kind >= 2 && this.rot[i] !== g) return false;
    }
    return true;
  }

  /**
   * Which side a sticker belongs to. Look at the cubie in `cell`, at its
   * surface facing `dir`. On a mirror cube this is its thickness; on a
   * colored cube it is its color.
   */
  colorAt(cell: Vec, dir: Vec): Face {
    const cubie = this.cubieAt(cell);
    return vecToFace(rotate(INV[this.rot[cubie]], dir));
  }

  /** The side whose center currently faces `dir`. */
  centerColor(dir: Vec): Face {
    return this.colorAt(dir, dir);
  }

  /** Direction a cubie's home-`face` sticker points now. */
  stickerDir(cubie: number, face: Face): Vec {
    return rotate(this.rot[cubie], FACE_VEC[face]);
  }

  serialize(): string {
    return Array.from(this.rot, (r) => SERIAL[r]).join('');
  }

  static parse(text: string): CubeState {
    if (text.length !== 27) throw new Error('Bad cube state text');
    return new CubeState(Uint8Array.from(text, (ch) => SERIAL.indexOf(ch)));
  }
}

export { ROT_ID };
