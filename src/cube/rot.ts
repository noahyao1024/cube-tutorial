// The 24 rotations of a cube, as indexes into precomputed tables.
// Everything here is plain integer maths: no three.js, so the cube logic
// and the solver run the same in the browser, in tests and in scripts.

export type Vec = readonly [number, number, number];
type Mat = readonly number[]; // 3x3, row-major

const mulMat = (a: Mat, b: Mat): number[] => {
  const out = new Array<number>(9).fill(0);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      for (let k = 0; k < 3; k++) out[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c];
  return out;
};

const applyMat = (m: Mat, v: Vec): Vec => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

// Quarter turns of +90° (right-hand rule) about +x, +y and +z.
const GENERATORS: Mat[] = [
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [0, 0, 1, 0, 1, 0, -1, 0, 0],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
];

const mats: Mat[] = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
const index = new Map<string, number>([[mats[0].join(), 0]]);
for (let i = 0; i < mats.length; i++) {
  for (const g of GENERATORS) {
    const m = mulMat(g, mats[i]);
    const key = m.join();
    if (!index.has(key)) {
      index.set(key, mats.length);
      mats.push(m);
    }
  }
}

/** Rotation matrices, 24 of them. Index 0 is "not rotated". */
export const ROT_MATS: readonly Mat[] = mats;
export const ROT_COUNT = mats.length;
export const ROT_ID = 0;

/** MUL[a][b] is the rotation "b first, then a". */
export const MUL: Uint8Array[] = mats.map((a) => Uint8Array.from(mats.map((b) => index.get(mulMat(a, b).join())!)));

export const INV: Uint8Array = Uint8Array.from(mats.map((_, a) => MUL[a].findIndex((r) => r === ROT_ID)));

const QUARTER = GENERATORS.map((g) => index.get(g.join())!);

/** Rotation index for `quarters` quarter turns (+ is right-handed) about an axis. */
export function axisRot(axis: number, quarters: number): number {
  let r = ROT_ID;
  const n = ((quarters % 4) + 4) % 4;
  for (let i = 0; i < n; i++) r = MUL[QUARTER[axis]][r];
  return r;
}

// The 27 grid cells of a 3x3x3, each coordinate in {-1, 0, 1}.
export const vecIndex = (v: Vec): number => (v[0] + 1) * 9 + (v[1] + 1) * 3 + (v[2] + 1);

export const VECS: readonly Vec[] = Array.from({ length: 27 }, (_, i) => [
  Math.floor(i / 9) - 1,
  (Math.floor(i / 3) % 3) - 1,
  (i % 3) - 1,
] as Vec);

/** ROT_VEC[r][i] is the grid index that cell i lands on after rotation r. */
export const ROT_VEC: Uint8Array[] = mats.map((m) => Uint8Array.from(VECS.map((v) => vecIndex(applyMat(m, v)))));

export const rotate = (r: number, v: Vec): Vec => VECS[ROT_VEC[r][vecIndex(v)]];

export const sameVec = (a: Vec, b: Vec): boolean => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const addVec = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const negVec = (a: Vec): Vec => [-a[0], -a[1], -a[2]];
