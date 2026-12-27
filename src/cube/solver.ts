// A beginner, layer-by-layer solver that works exactly the way the lessons
// teach. It never "sees" a shortcut a child would not see: it looks at the
// cube, names what it found, and plays the one trick for that case.
//
// The method is picked for small hands and for fingers rather than eyes:
//  - three short tricks (Righty, Lefty, Down Move) do steps 3, 4, 5 and 7;
//  - corners and edges go in with one trick, never "again until it fits";
//  - the last corners are made flat first and sent home after that, because on
//    a flat corner a finger can feel whether it is home: smooth, or a bump.
//
// The mirror cube is held with the tall center (home U) on top and the thin
// center (home D) on the bottom. "Color" below means "which side a surface
// belongs to", which on a mirror cube is its thickness.

import { VECS, type Vec, addVec, negVec, rotate, sameVec } from './rot';
import { parseAlg, repeatAlg } from './notation';
import { cellFromName, pieceIndex, pieceName } from './pieces';
import { CubeState, FACE_VEC, type Face, vecToFace } from './state';

export type StageId = 'tower' | 'cross' | 'corners' | 'middle' | 'topcross' | 'topedges' | 'twist' | 'topcorners';

/** The eight steps, in solving order. */
export const STAGES: readonly StageId[] = ['tower', 'cross', 'corners', 'middle', 'topcross', 'topedges', 'twist', 'topcorners'];

export const STAGE_NAMES: Record<StageId, string> = {
  tower: 'The tower',
  cross: 'The bottom cross',
  corners: 'Bottom corners',
  middle: 'Middle layer',
  topcross: 'The top cross',
  topedges: 'Match the cross',
  twist: 'Flat corners',
  topcorners: 'Last corners',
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
  /** The edge steps aside, Righty, the cube turns, Lefty. */
  goRight: "U R U R' U' y L' U' L U",
  goLeft: "U' L' U' L U y' R U R' U'",
  topCross: "F R U R' U' F'",
  swapEdges: "R U R' U R U2 R'",
  twist: "R' D' R D",
  /** Three flat top corners trade places and stay flat. The front-right one stays. */
  swapCorners: "L F' L B2 L' F L B2 L2",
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
  DF: cellFromName('DF'),
};

const THIN_EDGES = ['DF', 'DR', 'DB', 'DL'].map(pieceIndex);
const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'].map(pieceIndex);
const MID_EDGES = ['FR', 'FL', 'BR', 'BL'].map(pieceIndex);
const TOP_EDGES = ['UF', 'UR', 'UB', 'UL'].map(pieceIndex);
const TOP_CORNERS = ['UFR', 'UFL', 'UBR', 'UBL'].map(pieceIndex);
const TOP_CORNER_CELLS = ['UFR', 'UFL', 'UBR', 'UBL'].map(cellFromName);

const TURN_OPTIONS = (letter: string): string[][] => [[], [letter], [`${letter}'`], [`${letter}2`]];

// ---------------------------------------------------------------------------
// How far along is a cube? (Works however the cube is held.)

/**
 * 0 nothing yet · 1 tower · 2 bottom cross · 3 bottom done · 4 middle done ·
 * 5 top cross · 6 cross matches its sides · 7 top corners flat · 8 solved.
 */
export function levelOf(s: CubeState): number {
  const home = (c: number) => s.isHome(c);
  const relPos = (c: number) => rotate(s.relRot(c), VECS[c]);
  const relDir = (c: number, face: Face) => rotate(s.relRot(c), FACE_VEC[face]);
  const flat = (c: number) => sameVec(relDir(c, 'U'), UP);

  if (!THIN_EDGES.every(home)) {
    const petal = (c: number) => relPos(c)[1] === 1 && sameVec(relDir(c, 'D'), UP);
    return THIN_EDGES.every((c) => home(c) || petal(c)) ? 1 : 0;
  }
  if (!THIN_CORNERS.every(home)) return 2;
  if (!MID_EDGES.every(home)) return 3;
  if (!TOP_EDGES.every(flat)) return 4;
  if (!TOP_EDGES.every(home)) return 5;
  if (!TOP_CORNERS.every(flat)) return 6;
  if (!TOP_CORNERS.every(home)) return 7;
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

  /** Turn the whole cube until something is true. */
  face(stage: Chunk['stage'], kind: string, title: string, text: string, test: (s: CubeState) => boolean, pieces?: string[]): void {
    this.emit(stage, kind, title, text, this.turnsUntil('y', test) ?? [], { pieces });
  }

  /**
   * The same step in three stages: the piece stays in front of the learner, on top, and everything under it
   * turns until the center in front is as thick as the piece's front. Then the piece is above its own side.
   */
  lineUp(stage: Chunk['stage'], c: number, text: string): void {
    const level = (t: CubeState) => t.colorAt(t.pos(c), FRONT) === t.centerColor(FRONT);
    this.emit(stage, 'match', 'Line it up', text, this.turnsUntil('d', level) ?? [], { pieces: [pieceName(c)] });
  }
}

const isPetal = (s: CubeState, c: number): boolean => s.pos(c)[1] === 1 && sameVec(s.stickerDir(c, 'D'), UP);
const petalAt = (s: CubeState, side: Vec): boolean => s.colorAt(top(side), UP) === 'D';
const opposite = (a: Vec, b: Vec): boolean => sameVec(a, negVec(b));

function hold(w: Work): void {
  const dir = vecToFace(w.s.pos(pieceIndex('U')));
  const moves: Record<Face, string> = { U: '', D: 'x2', F: 'x', B: "x'", R: "z'", L: 'z' };
  w.emit('hold', 'hold', 'Tall center on top', 'Hold the cube with the tall center on top.', moves[dir], { pieces: ['U'] });
}

// Step 1: four thin tiles around the tall center, flat side up.
// One rule for every tile: its flat face looks at you. Then it is on the right, on the left, or standing in between.
function tower(w: Work): void {
  const room = (side: Vec, text: string, pieces: string[]) => w.emit('tower', 'room', 'Make room', text, w.turnsUntil('U', (t) => !petalAt(t, side)) ?? [], { pieces });
  for (let guard = 0; guard < 20; guard++) {
    const s = w.s;
    const pending = THIN_EDGES.filter((c) => !isPetal(s, c) && !s.isHome(c)).map((c) => {
      const p = s.pos(c);
      return { c, kind: p[1] === 0 ? 1 : s.stickerDir(c, 'D')[1] === -1 ? 2 : p[1] === 1 ? 3 : 4 };
    });
    if (!pending.length) return;
    const { c, kind } = pending.sort((a, b) => a.kind - b.kind)[0];
    const pieces = [pieceName(c)];

    if (kind === 2) {
      // Lying flat on the bottom, but under the wrong side: bring it up.
      w.face('tower', 'face-flat', 'Tile to the front', 'Turn the whole cube until the tile is at the front.', (t) => sameVec(t.pos(c), CELL.DF), pieces);
      room(FRONT, 'Is there a tile on top, at the front? Turn the top until that spot is free.', pieces);
      w.emit('tower', 'flip', 'Flip it up', 'Turn the front twice. The tile lands flat on top.', 'F2', { pieces });
      continue;
    }

    w.face('tower', 'face', 'Flat face to you', "Turn the whole cube until the tile's flat face looks at you.", (t) => sameVec(t.stickerDir(c, 'D'), FRONT), pieces);
    if (kind !== 1) {
      // Standing up, on the top or on the bottom: tip it over to the right.
      if (kind === 4) room(FRONT, 'Is there a tile on top, at the front? Turn the top until that spot is free.', pieces);
      w.emit('tower', 'tip', 'Tip it over', 'The tile is standing up. Turn the front once, and it moves to the side.', kind === 3 ? 'F' : "F'", { pieces });
    } else if (w.s.pos(c)[0] === 1) {
      room(RIGHT, 'Is there a tile on top, on the right? Turn the top until that spot is free.', pieces);
      w.emit('tower', 'lift-right', 'Lift the tile', 'The tile is on the right. Turn the right side up, and it lands flat on top.', 'R', { pieces });
    } else {
      room(LEFT, 'Is there a tile on top, on the left? Turn the top until that spot is free.', pieces);
      w.emit('tower', 'lift-left', 'Lift the tile', 'The tile is on the left. Turn the left side up, and it lands flat on top.', "L'", { pieces });
    }
  }
}

// Step 2: send each tile down to the bottom, under the side it matches.
function cross(w: Work): void {
  for (let guard = 0; guard < 6; guard++) {
    if (THIN_EDGES.every((c) => w.s.isHome(c))) return;
    const next = w.turnsUntil('y', (t) => petalAt(t, FRONT));
    if (!next) return;
    const c = w.s.clone().apply(next).cubieAt(CELL.UF);
    const pieces = [pieceName(c)];
    w.emit('cross', 'next', 'Next tile', 'Turn the whole cube until a tile is on top, in front of you.', next, { pieces });
    w.lineUp('cross', c, 'Hold the top still. Turn everything under it until the center in front is smooth with your tile. No bump!');
    w.emit('cross', 'drop', 'Send it down', 'Turn the front twice. The tile goes down to the bottom.', 'F2', { pieces });
  }
}

// Step 3: the four thin corners. Lined up, a corner goes in with one Righty Move or one Lefty Move.
function corners(w: Work): void {
  let c = -1;
  for (let guard = 0; guard < 20; guard++) {
    const s = w.s;
    const pending = THIN_CORNERS.filter((k) => !s.isHome(k));
    if (!pending.length) return;
    const onTop = (k: number) => s.pos(k)[1] === 1;
    const standing = (k: number) => onTop(k) && s.stickerDir(k, 'D')[1] === 0;
    // Stay with the same corner until it is home. Then the easiest one next.
    if (!pending.includes(c)) c = pending.find(standing) ?? pending.find(onTop) ?? pending[0];
    const pieces = [pieceName(c)];

    if (!onTop(c)) {
      w.face('corners', 'face-stuck', 'Stuck corner to the front right', 'Turn the whole cube until the stuck corner is at the front right.', (t) => sameVec(t.pos(c), CELL.DFR), pieces);
      w.emit('corners', 'pop', 'Pop it out', 'One Righty Move, and the corner pops up to the top.', ALG.righty, { pieces, reps: 1 });
    } else if (!standing(c)) {
      w.face('corners', 'face-flat', 'Corner to the front right', 'Turn the whole cube until the corner is at the front right.', (t) => sameVec(t.pos(c), CELL.UFR), pieces);
      const free = (t: CubeState) => !t.isHome(t.cubieAt(CELL.DFR));
      w.emit('corners', 'spot', 'Find a free spot', 'Hold the top still. Turn everything under it until the corner spot below yours is not done yet.', w.turnsUntil('d', free) ?? [], { pieces });
      w.emit('corners', 'stand', 'Righty Move ×2', 'Two Righty Moves, and the corner stands up.', repeatAlg(ALG.righty, 2), { pieces, reps: 2 });
    } else {
      w.face('corners', 'face', 'Corner to you', 'Turn the whole cube until the corner is in front of you and its flat face points to the side.', (t) => t.pos(c)[2] === 1 && t.stickerDir(c, 'D')[0] !== 0, pieces);
      w.lineUp('corners', c, 'Hold the top still. Turn everything under it until the center in front sticks out just as far as your corner.');
      if (w.s.pos(c)[0] === 1) w.emit('corners', 'right', 'Righty Move', 'The corner is on the right. One Righty Move, and it drops in.', ALG.righty, { pieces, reps: 1 });
      else w.emit('corners', 'left', 'Lefty Move', 'The corner is on the left. One Lefty Move, and it drops in.', ALG.lefty, { pieces, reps: 1 });
    }
  }
}

// Step 4: the four middle-layer edges.
function middle(w: Work): void {
  let c = -1;
  for (let guard = 0; guard < 12; guard++) {
    const s = w.s;
    const pending = MID_EDGES.filter((k) => !s.isHome(k));
    if (!pending.length) return;
    if (!pending.includes(c)) c = pending.find((k) => s.pos(k)[1] === 1) ?? pending[0];
    const pieces = [pieceName(c)];

    if (s.pos(c)[1] !== 1) {
      w.face('middle', 'face-stuck', 'Stuck edge to the front right', 'Turn the whole cube until the stuck edge is in front of you, on the right.', (t) => sameVec(t.pos(c), CELL.FR), pieces);
      w.emit('middle', 'pop', 'Pop it out', 'The same moves as “Send it right”. The stuck edge comes out on top.', ALG.goRight, { pieces });
      continue;
    }

    w.face('middle', 'face', 'Edge to you', 'Turn the whole cube until your edge is on top, in front of you.', (t) => sameVec(t.pos(c), CELL.UF), pieces);
    w.lineUp('middle', c, 'Hold the top still. Turn everything under it until the center in front is smooth with your edge. No bump!');
    if (w.s.colorAt(CELL.UF, UP) === w.s.centerColor(RIGHT)) {
      w.emit('middle', 'right', 'Send it right', 'The center on the right sticks out as far as your edge is tall. So it goes to the right.', ALG.goRight, { pieces });
    } else {
      w.emit('middle', 'left', 'Send it left', 'The center on the left sticks out as far as your edge is tall. So it goes to the left.', ALG.goLeft, { pieces });
    }
  }
}

const flatOnTop = (s: CubeState, side: Vec): boolean => s.colorAt(top(side), UP) === 'U';

// Step 5: a flat cross on top.
function topCross(w: Work): void {
  for (let guard = 0; guard < 5; guard++) {
    const flat = SIDES.filter((a) => flatOnTop(w.s, a));
    if (flat.length === 4) return;
    if (flat.length === 2 && opposite(flat[0], flat[1])) {
      const turn = w.turnsUntil('U', (t) => flatOnTop(t, LEFT) && flatOnTop(t, RIGHT)) ?? [];
      w.emit('topcross', 'turn', 'Turn the top', 'Two flat edges make a line. Turn the top until the line goes from left to right.', turn);
      w.emit('topcross', 'line', 'Cross Trick', 'The line turns into a cross!', ALG.topCross);
    } else if (flat.length === 2) {
      const turn = w.turnsUntil('U', (t) => flatOnTop(t, BACK) && flatOnTop(t, LEFT)) ?? [];
      w.emit('topcross', 'turn', 'Turn the top', 'Two flat edges make an L. Turn the top until they are at the back and on the left.', turn);
      w.emit('topcross', 'bend', 'Cross Trick', 'The L turns into a line.', ALG.topCross);
    } else {
      w.emit('topcross', 'dot', 'Cross Trick', 'No edge is flat yet. After this trick, two are.', ALG.topCross);
    }
  }
}

const matchedSides = (s: CubeState): Vec[] => SIDES.filter((a) => s.colorAt(top(a), a) === s.centerColor(a));

// Step 6: each arm of the top cross above its own side.
function topEdges(w: Work): void {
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
    w.emit('topedges', 'count', 'Find the smooth arms', bestCount === 4 ? 'Turn the top until all four arms of the cross are smooth with their sides.' : 'Turn the top until two arms of the cross are smooth with their sides.', best);
    if (bestCount === 4) return;

    const ok = matchedSides(w.s);
    if (ok.length === 2 && !opposite(ok[0], ok[1])) {
      const works = (t: CubeState) => {
        const after = t.clone().apply(ALG.swapEdges);
        return TURN_OPTIONS('U').some((option) => matchedSides(after.clone().apply(option)).length === 4);
      };
      w.face('topedges', 'face', 'Hold it this way', 'Turn the whole cube until the two smooth arms are at the back and on the right.', works);
      w.emit('topedges', 'swap', 'Arm Swap', 'The front arm and the left arm trade places.', ALG.swapEdges);
    } else {
      w.emit('topedges', 'swap-any', 'Arm Swap', 'The smooth arms are across from each other. Do the Arm Swap once from here, then look again.', ALG.swapEdges);
    }
  }
}

const twisted = (s: CubeState, cell: Vec = CELL.UFR): boolean => s.colorAt(cell, UP) !== 'U';

// Step 7: make the four top corners lie flat. They may still sit in each other's places.
function twist(w: Work): void {
  for (let guard = 0; guard < 6; guard++) {
    if (!TOP_CORNER_CELLS.some((cell) => twisted(w.s, cell))) {
      const finish = w.turnsUntil('U', (t) => matchedSides(t).length === 4) ?? [];
      w.emit('twist', 'finish', 'Line up the top', 'All four corners are flat. Turn the top until the cross is smooth with the sides.', finish);
      return;
    }
    const next = w.turnsUntil('U', twisted) ?? [];
    w.emit('twist', 'next', 'Next corner', 'Turn only the top until a corner that is not flat is at the front right. Do not turn the whole cube!', next);
    const t = w.s.clone();
    let reps = 0;
    do {
      t.apply(ALG.twist).apply(ALG.twist);
      reps += 2;
    } while (twisted(t) && reps < 6);
    const pieces = [pieceName(w.s.cubieAt(CELL.UFR))];
    w.emit('twist', 'twist', `Down Move ×${reps}`, 'Do the Down Move until this corner lies flat. The bottom looks broken now. That is normal!', repeatAlg(ALG.twist, reps), { pieces, reps });
  }
}

const homeCorners = (s: CubeState): Vec[] => TOP_CORNER_CELLS.filter((cell) => s.isHome(s.cubieAt(cell)));

// Step 8: the flat top corners go home. A finger tells which one already is: it feels smooth on both sides.
function topCorners(w: Work): void {
  for (let guard = 0; guard < 5; guard++) {
    const ok = homeCorners(w.s);
    if (ok.length === 4) return;
    if (ok.length > 0) {
      const pieces = [pieceName(w.s.cubieAt(ok[0]))];
      w.face('topcorners', 'face', 'Smooth corner to the front right', 'One corner is smooth already. Turn the whole cube until it is at the front right.', (t) => homeCorners(t).some((cell) => sameVec(cell, CELL.UFR)), pieces);
      w.emit('topcorners', 'cycle', 'Corner Swap', 'The corner at the front right stays. The other three trade places.', ALG.swapCorners, { pieces });
    } else {
      w.emit('topcorners', 'cycle-any', 'Corner Swap', 'Every corner still has a bump. Do the Corner Swap once from here, then look again.', ALG.swapCorners);
    }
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
  topCross(w);
  topEdges(w);
  twist(w);
  topCorners(w);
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
