// A beginner, layer-by-layer solver that works exactly the way the lessons
// teach. It never "sees" a shortcut a child would not see: it looks at the
// cube, names what it found, and plays the one trick for that case.
//
// The mirror cube is held with the thick center (home U) on top and the thin
// center (home D) on the bottom. "Color" below means "which side a surface
// belongs to", which on a mirror cube is its thickness.

import { VECS, type Vec, addVec, negVec, rotate, sameVec } from './rot';
import { parseAlg, repeatAlg } from './notation';
import { cellFromName, pieceIndex, pieceName } from './pieces';
import { CubeState, FACE_VEC, type Face, vecToFace } from './state';

export type StageId = 'tower' | 'cross' | 'corners' | 'middle' | 'topcross' | 'topedges' | 'topcorners' | 'twist';

/** The eight steps, in solving order. */
export const STAGES: readonly StageId[] = ['tower', 'cross', 'corners', 'middle', 'topcross', 'topedges', 'topcorners', 'twist'];

export const STAGE_NAMES: Record<StageId, string> = {
  tower: 'The tower',
  cross: 'The thin cross',
  corners: 'Floor corners',
  middle: 'Middle layer',
  topcross: 'Roof cross',
  topedges: 'Roof edges',
  topcorners: 'Roof corners',
  twist: 'Final twists',
};

/** One small thing to do: a reason and the moves for it. */
export interface Chunk {
  /** "hold" is just "pick the cube up the right way round". */
  stage: StageId | 'hold';
  kind: string;
  title: string;
  text: string;
  moves: string[];
  /** Home names of the pieces this is about, so the view can light them up. */
  pieces?: string[];
  /** How many times the trick is repeated. */
  reps?: number;
}

/** The tricks. Everything in the method is built from these. */
export const ALG = {
  righty: "R U R' U'",
  lefty: "L' U' L U",
  goRight: "U R U' R' U' F' U F",
  goLeft: "U' L' U L U F U' F'",
  roofCross: "F R U R' U' F'",
  swapEdges: "R U R' U R U2 R'",
  cycleCorners: "U R U' L' U R' U' L",
  twist: "R' D' R D",
} as const;

const UP = FACE_VEC.U;
const FRONT = FACE_VEC.F;
const BACK = FACE_VEC.B;
const RIGHT = FACE_VEC.R;
const LEFT = FACE_VEC.L;
const SIDES: readonly Vec[] = [FRONT, RIGHT, BACK, LEFT];

const top = (side: Vec): Vec => addVec(side, UP);

const CELL = {
  UFR: cellFromName('UFR'),
  DFR: cellFromName('DFR'),
  FR: cellFromName('FR'),
  UF: cellFromName('UF'),
};

const THIN_EDGES = ['DF', 'DR', 'DB', 'DL'].map(pieceIndex);
const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'].map(pieceIndex);
const MID_EDGES = ['FR', 'FL', 'BR', 'BL'].map(pieceIndex);
const ROOF_EDGES = ['UF', 'UR', 'UB', 'UL'].map(pieceIndex);
const ROOF_CORNERS = ['UFR', 'UFL', 'UBR', 'UBL'].map(pieceIndex);
const ROOF_CORNER_CELLS = ['UFR', 'UFL', 'UBR', 'UBL'].map(cellFromName);

const TURN_OPTIONS = (letter: string): string[][] => [[], [letter], [`${letter}'`], [`${letter}2`]];

// ---------------------------------------------------------------------------
// How far along is a cube? (Works however the cube is held.)

/**
 * 0 nothing yet · 1 tower · 2 thin cross · 3 floor done · 4 middle done ·
 * 5 roof cross · 6 roof edges · 7 roof corners placed · 8 solved.
 */
export function levelOf(s: CubeState): number {
  const home = (c: number) => s.isHome(c);
  const relPos = (c: number) => rotate(s.relRot(c), VECS[c]);
  const relDir = (c: number, face: Face) => rotate(s.relRot(c), FACE_VEC[face]);

  if (!THIN_EDGES.every(home)) {
    const petal = (c: number) => relPos(c)[1] === 1 && sameVec(relDir(c, 'D'), UP);
    return THIN_EDGES.every((c) => home(c) || petal(c)) ? 1 : 0;
  }
  if (!THIN_CORNERS.every(home)) return 2;
  if (!MID_EDGES.every(home)) return 3;
  if (!ROOF_EDGES.every((c) => sameVec(relDir(c, 'U'), UP))) return 4;
  if (!ROOF_EDGES.every(home)) return 5;
  if (!ROOF_CORNERS.every((c) => sameVec(relPos(c), VECS[c]))) return 6;
  if (!ROOF_CORNERS.every(home)) return 7;
  return 8;
}

/** Index of a chunk's stage in STAGES; "hold" counts as -1. */
export const stageIndex = (stage: Chunk['stage']): number => (stage === 'hold' ? -1 : STAGES.indexOf(stage));

// ---------------------------------------------------------------------------

class Work {
  s: CubeState;
  out: Chunk[] = [];

  constructor(state: CubeState) {
    this.s = state.clone();
  }

  emit(stage: Chunk['stage'], kind: string, title: string, text: string, moves: string | string[], extra: Partial<Chunk> = {}): void {
    const list = parseAlg(moves);
    if (!list.length) return;
    this.s.apply(list);
    this.out.push({ stage, kind, title, text, moves: list, ...extra });
  }

  /** The fewest turns of `letter` after which `test` is true, or null. */
  turnsUntil(letter: string, test: (s: CubeState) => boolean): string[] | null {
    for (const option of TURN_OPTIONS(letter)) if (test(this.s.clone().apply(option))) return option;
    return null;
  }
}

const isPetal = (s: CubeState, c: number): boolean => s.pos(c)[1] === 1 && sameVec(s.stickerDir(c, 'D'), UP);
const petalAt = (s: CubeState, side: Vec): boolean => s.colorAt(top(side), UP) === 'D';
const opposite = (a: Vec, b: Vec): boolean => sameVec(a, negVec(b));

function hold(w: Work): void {
  const dir = vecToFace(w.s.pos(pieceIndex('U')));
  const moves: Record<Face, string> = { U: '', D: 'x2', F: 'x', B: "x'", R: "z'", L: 'z' };
  w.emit('hold', 'hold', 'Roof on top', 'Hold the cube with the thick center on top.', moves[dir], { pieces: ['U'] });
}

// Step 1: four thin tiles around the thick center, flat side up.
function tower(w: Work): void {
  for (let guard = 0; guard < 20; guard++) {
    const s = w.s;
    const pending = THIN_EDGES.filter((c) => !isPetal(s, c) && !s.isHome(c)).map((c) => {
      const p = s.pos(c);
      const thin = s.stickerDir(c, 'D');
      const kind = p[1] === 0 ? 1 : p[1] === -1 && thin[1] === -1 ? 2 : p[1] === 1 ? 3 : 4;
      return { c, p, thin, kind };
    });
    if (!pending.length) return;
    const { c, p, thin, kind } = pending.sort((a, b) => a.kind - b.kind)[0];
    const pieces = [pieceName(c)];

    if (kind === 1) {
      // In the middle layer. Turning the side its other surface is on lifts it.
      const side: Vec = [p[0] - thin[0], 0, p[2] - thin[2]];
      const room = w.turnsUntil('U', (t) => !petalAt(t, side)) ?? [];
      w.emit('tower', 'room', 'Make room', 'Its flat side shows on one wall. Turn the top until no tile sits above the other wall it touches.', room, { pieces });
      const face = vecToFace(side);
      const lift = [face, `${face}'`].find((m) => isPetal(w.s.clone().apply(m), c))!;
      w.emit('tower', 'lift', 'Lift the tile', 'Its flat side shows on one wall. Turn the other wall it touches, and the tile swings up flat.', lift, { pieces });
    } else if (kind === 2) {
      // Flat on the floor but under the wrong wall: bring it up.
      const side: Vec = [p[0], 0, p[2]];
      const room = w.turnsUntil('U', (t) => !petalAt(t, side)) ?? [];
      w.emit('tower', 'room', 'Make room', 'Turn the top to bring an empty spot above this tile.', room, { pieces });
      w.emit('tower', 'flip', 'Flip it up', 'This thin tile is on the floor. Turn its side twice to bring it to the top.', `${vecToFace(side)}2`, { pieces });
    } else {
      // Standing up, on the roof or on the floor: tip it into the middle layer.
      const side: Vec = [p[0], 0, p[2]];
      if (kind === 4) {
        const room = w.turnsUntil('U', (t) => !petalAt(t, side)) ?? [];
        w.emit('tower', 'room', 'Make room', 'Turn the top so no other tile sits above this one.', room, { pieces });
      }
      const face = vecToFace(side);
      const options = [face, `${face}'`];
      // Prefer the direction that leaves an empty spot waiting for it.
      const tip =
        options.find((m) => {
          const t = w.s.clone().apply(m);
          const q = t.pos(c);
          const d = t.stickerDir(c, 'D');
          return !petalAt(t, [q[0] - d[0], 0, q[2] - d[2]]);
        }) ?? options[0];
      w.emit('tower', 'tip', 'Tip it over', 'This tile is standing up. Turn its side once to tip it into the middle layer.', tip, { pieces });
    }
  }
}

// Step 2: send each tile down to the floor, under the wall it matches.
function cross(w: Work): void {
  const match = (t: CubeState) => SIDES.find((a) => petalAt(t, a) && t.colorAt(top(a), a) === t.centerColor(a));
  for (let guard = 0; guard < 6; guard++) {
    if (THIN_EDGES.every((c) => w.s.isHome(c))) return;
    const turn = w.turnsUntil('U', (t) => !!match(t));
    if (!turn) return;
    const after = w.s.clone().apply(turn);
    const side = match(after)!;
    const pieces = [pieceName(after.cubieAt(top(side)))];
    w.emit('cross', 'match', 'Match the side', "Turn the top until this tile's side wall is level with the center below it.", turn, { pieces });
    w.emit('cross', 'drop', 'Send it down', 'Turn that side twice. The tile drops to the floor.', `${vecToFace(side)}2`, { pieces });
  }
}

// Step 3: the four thin corners.
function corners(w: Work): void {
  for (let guard = 0; guard < 12; guard++) {
    const s = w.s;
    const pending = THIN_CORNERS.filter((c) => !s.isHome(c));
    if (!pending.length) return;
    const c = pending.find((k) => s.pos(k)[1] === 1) ?? pending[0];
    const pieces = [pieceName(c)];

    if (s.pos(c)[1] === -1) {
      const face = w.turnsUntil('y', (t) => sameVec(t.pos(c), CELL.DFR)) ?? [];
      w.emit('corners', 'face-stuck', 'Face the stuck corner', 'This thin corner is in the floor, but twisted or in the wrong spot. Turn the whole cube so it is at the front-right.', face, { pieces });
      w.emit('corners', 'pop', 'Pop it out', 'One Righty Move lifts it up to the roof.', ALG.righty, { pieces, reps: 1 });
      continue;
    }

    const face = w.turnsUntil('y', (t) => sameVec(rotate(t.frame(), VECS[c]), CELL.DFR)) ?? [];
    w.emit('corners', 'face', "Face the corner's home", "Turn the whole cube so this corner's home is at the front-right.", face, { pieces });
    const park = w.turnsUntil('U', (t) => sameVec(t.pos(c), CELL.UFR)) ?? [];
    // With its thin side on a wall, the corner's other wall is level with that side's center only above its own home.
    const standing = s.stickerDir(c, 'D')[1] === 0;
    const where = standing ? 'Turn the top until the wall that is not thin is level with the center of that side. Now the corner is right above its home.' : 'Turn the top until the thin corner sits right above its home.';
    w.emit('corners', 'park', 'Park it above', where, park, { pieces });
    const t = w.s.clone();
    let reps = 0;
    while (!t.isHome(c) && reps < 6) {
      t.apply(ALG.righty);
      reps++;
    }
    w.emit('corners', 'insert', reps > 1 ? `Righty Move ×${reps}` : 'Righty Move', 'Do the Righty Move until the corner drops in flat.', repeatAlg(ALG.righty, reps), { pieces, reps });
  }
}

const HOME_FACES = (c: number): Face[] => [...pieceName(c)] as Face[];

// Step 4: the four middle-layer edges.
function middle(w: Work): void {
  for (let guard = 0; guard < 12; guard++) {
    const s = w.s;
    const pending = MID_EDGES.filter((c) => !s.isHome(c));
    if (!pending.length) return;
    const c = pending.find((k) => s.pos(k)[1] === 1) ?? pending[0];
    const pieces = [pieceName(c)];

    if (s.pos(c)[1] !== 1) {
      const face = w.turnsUntil('y', (t) => sameVec(t.pos(c), CELL.FR)) ?? [];
      w.emit('middle', 'face-stuck', 'Face the stuck edge', 'This edge is in the middle layer, but flipped or in the wrong spot. Turn the whole cube so it is at the front-right.', face, { pieces });
      w.emit('middle', 'pop', 'Pop it out', 'Use the "send it right" moves. They push the stuck edge up to the roof.', ALG.goRight, { pieces });
      continue;
    }

    const faces = HOME_FACES(c);
    const sideFace = faces.find((f) => s.stickerDir(c, f)[1] === 0)!;
    const topFace = faces.find((f) => f !== sideFace)!;
    const face = w.turnsUntil('y', (t) => t.centerColor(FRONT) === sideFace) ?? [];
    w.emit('middle', 'face', 'Face its center', 'Turn the whole cube so the center that matches this edge is in front.', face, { pieces });
    const align = w.turnsUntil('U', (t) => sameVec(t.pos(c), CELL.UF)) ?? [];
    w.emit('middle', 'align', 'Line it up', "Turn the top until the edge's wall is level with the center below it.", align, { pieces });
    if (w.s.centerColor(RIGHT) === topFace) {
      w.emit('middle', 'right', 'Send it right', 'This edge belongs on the right. Push it away, then bring it down.', ALG.goRight, { pieces });
    } else {
      w.emit('middle', 'left', 'Send it left', 'This edge belongs on the left. Push it away, then bring it down.', ALG.goLeft, { pieces });
    }
  }
}

const flatOnRoof = (s: CubeState, side: Vec): boolean => s.colorAt(top(side), UP) === 'U';

// Step 5: a flat cross on the roof.
function roofCross(w: Work): void {
  for (let guard = 0; guard < 5; guard++) {
    const flat = SIDES.filter((a) => flatOnRoof(w.s, a));
    if (flat.length === 4) return;
    const say = 'F, then the Righty Move, then F\'.';
    if (flat.length === 2 && opposite(flat[0], flat[1])) {
      const turn = w.turnsUntil('U', (t) => flatOnRoof(t, LEFT) && flatOnRoof(t, RIGHT)) ?? [];
      w.emit('topcross', 'turn', 'Turn the roof', 'Two flat edges make a line. Turn the top until the line goes from left to right.', turn);
      w.emit('topcross', 'line', 'Line to cross', say, ALG.roofCross);
    } else if (flat.length === 2) {
      const turn = w.turnsUntil('U', (t) => flatOnRoof(t, BACK) && flatOnRoof(t, LEFT)) ?? [];
      w.emit('topcross', 'turn', 'Turn the roof', 'Two flat edges make a corner shape. Turn the top until they are at the back and the left.', turn);
      w.emit('topcross', 'bend', 'Corner to line', say, ALG.roofCross);
    } else {
      w.emit('topcross', 'dot', 'Dot to corner', `No roof edge is flat yet. ${say}`, ALG.roofCross);
    }
  }
}

const matchedSides = (s: CubeState): Vec[] => SIDES.filter((a) => s.colorAt(top(a), a) === s.centerColor(a));

// Step 6: each roof edge above its own wall.
function roofEdges(w: Work): void {
  for (let guard = 0; guard < 5; guard++) {
    let best: string[] = [];
    let bestCount = -1;
    for (const option of TURN_OPTIONS('U')) {
      const n = matchedSides(w.s.clone().apply(option)).length;
      if (n > bestCount) {
        bestCount = n;
        best = option;
      }
    }
    w.emit('topedges', 'count', 'Count the matches', bestCount === 4 ? 'Turn the top until all four roof edges are level with their side centers.' : 'Turn the top until two roof edges are level with their side centers.', best);
    if (bestCount === 4) return;

    const ok = matchedSides(w.s);
    if (ok.length === 2 && !opposite(ok[0], ok[1])) {
      const works = (t: CubeState) => {
        const after = t.clone().apply(ALG.swapEdges);
        return TURN_OPTIONS('U').some((option) => matchedSides(after.clone().apply(option)).length === 4);
      };
      const face = w.turnsUntil('y', works) ?? [];
      w.emit('topedges', 'face', 'Hold it right', 'Turn the whole cube so the two matching edges are at the back and the right.', face);
      w.emit('topedges', 'swap', 'Swap two edges', 'These moves swap the front and left roof edges.', ALG.swapEdges);
    } else {
      w.emit('topedges', 'swap-any', 'Swap two edges', 'The matching edges are across from each other. Do the moves once from here, then count again.', ALG.swapEdges);
    }
  }
}

const placedCorners = (s: CubeState): Vec[] => {
  const g = s.frame();
  return ROOF_CORNER_CELLS.filter((cell) => sameVec(rotate(g, VECS[s.cubieAt(cell)]), cell));
};

// Step 7: each roof corner in its own spot (it may still be twisted).
function roofCorners(w: Work): void {
  for (let guard = 0; guard < 5; guard++) {
    const ok = placedCorners(w.s);
    if (ok.length === 4) return;
    if (ok.length > 0) {
      const face = w.turnsUntil('y', (t) => placedCorners(t).some((cell) => sameVec(cell, CELL.UFR))) ?? [];
      const pieces = [pieceName(w.s.cubieAt(ok[0]))];
      w.emit('topcorners', 'face', 'Find the corner that is home', 'One corner is already in its own spot. Turn the whole cube so it is at the front-right.', face, { pieces });
      w.emit('topcorners', 'cycle', 'Shuffle three corners', 'The front-right corner stays. The other three trade places.', ALG.cycleCorners, { pieces });
    } else {
      w.emit('topcorners', 'cycle-any', 'Shuffle three corners', 'No corner is home yet. Do the moves once from any side, then look again.', ALG.cycleCorners);
    }
  }
}

const twisted = (s: CubeState): boolean => s.colorAt(CELL.UFR, UP) !== 'U';

// Step 8: twist the roof corners flat.
function twist(w: Work): void {
  for (let guard = 0; guard < 6; guard++) {
    const finish = w.turnsUntil('U', (t) => t.isSolved());
    if (finish) {
      w.emit('twist', 'finish', 'Last turn', 'Turn the top until everything lines up. Solved!', finish);
      return;
    }
    const next = w.turnsUntil('U', twisted);
    if (!next) return;
    w.emit('twist', 'next', 'Next corner', 'Turn only the top until a twisted corner is at the front-right. Do not turn the whole cube.', next);
    const t = w.s.clone();
    let reps = 0;
    do {
      t.apply(ALG.twist).apply(ALG.twist);
      reps += 2;
    } while (twisted(t) && reps < 6);
    const pieces = [pieceName(w.s.cubieAt(CELL.UFR))];
    w.emit('twist', 'twist', `Down Move ×${reps}`, "Repeat R' D' R D until this corner lies flat on top. The rest of the cube looks broken for a while. That is normal!", repeatAlg(ALG.twist, reps), { pieces, reps });
  }
}

/** The whole solution from any position, as a list of small reasons-and-moves. */
export function solve(state: CubeState): Chunk[] {
  const w = new Work(state);
  hold(w);
  tower(w);
  cross(w);
  corners(w);
  middle(w);
  roofCross(w);
  roofEdges(w);
  roofCorners(w);
  twist(w);
  return w.out;
}

// ---------------------------------------------------------------------------
// Scrambles and practice positions

/** A tiny seeded random number generator, so scrambles can be repeated. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SCRAMBLE_FACES = ['U', 'D', 'L', 'R', 'F', 'B'];
const AXIS_OF_FACE: Record<string, number> = { U: 1, D: 1, L: 0, R: 0, F: 2, B: 2 };

export function randomScramble(random: () => number = Math.random, length = 22): string[] {
  const out: string[] = [];
  let last = '';
  let beforeLast = '';
  while (out.length < length) {
    const face = SCRAMBLE_FACES[Math.floor(random() * 6)];
    if (face === last) continue;
    if (AXIS_OF_FACE[face] === AXIS_OF_FACE[last] && face === beforeLast) continue;
    out.push(face + ['', "'", '2'][Math.floor(random() * 3)]);
    beforeLast = last;
    last = face;
  }
  return out;
}

/**
 * A fresh practice position for one step: a random scramble with every
 * earlier step already solved, and this step still to do.
 */
export function practiceState(stage: StageId, random: () => number = Math.random): CubeState {
  const target = STAGES.indexOf(stage);
  for (let attempt = 0; attempt < 200; attempt++) {
    const s = CubeState.from(randomScramble(random));
    for (const chunk of solve(s)) {
      if (stageIndex(chunk.stage) >= target) break;
      s.apply(chunk.moves);
    }
    if (levelOf(s) === target) return s;
  }
  throw new Error(`Could not build a practice position for ${stage}`);
}
