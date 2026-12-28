// A child with a real mixed-up cube who follows "Fix my cube" to the letter.
//
// The page cannot see their cube, so every example has to work on any cube that looks like that, not only
// on the example's own. Here random cubes go through the real guide: the child taps the answer that is true,
// does every turn and every "turn until" step, and answers each question honestly. The sentences they act on
// are listed in DO and QUESTIONS, what a last card says about their cube is checked in CLAIMS, and the
// questions of "Check my cube" are in TESTS. A new or changed sentence fails the test until someone has
// thought about what a child would do with it.
//
// This file is the child. What they have to manage is in kid.test.ts.

import { cellFromName, pieceIndex } from '../src/cube/pieces';
import { type Vec, addVec, sameVec } from '../src/cube/rot';
import { type StageId, randomScramble } from '../src/cube/solver';
import { CubeState, FACE_VEC, vecToFace } from '../src/cube/state';
import { CopyPlan, type CopyStep } from '../src/courses/copy';
import { CHECK_FIRST, FIX_STEPS, type FixLook, GOAL, checkAfter, firstAnswers, nextAnswers } from '../src/courses/mirror/fix';
import { type MoveGroup, sceneMoves } from '../src/courses/scene';

export interface Kid {
  s: CubeState;
  /** The piece they are working on. */
  piece: number;
  random: () => number;
  /** Cannot tell 17 mm from 21 mm, so guesses between left and right in step 4. */
  unsure?: boolean;
  /** The chance that a turn goes wrong without the child noticing. */
  slips?: number;
  /** Names of the tricks they know by heart. */
  known?: ReadonlySet<string>;
  /** Top edges that turned out to belong on top. They are left alone until something changes. */
  rejected: Set<number>;
  /** Cards seen and turns made so far. */
  cards: number;
  turns: number;
}

/** A card asks for something that cannot be done on this cube, or says something about it that is not true. */
class Wrong extends Error {}

function wordsFor<V>(from: Record<string, V>, text: string, kind: string): V {
  if (!(text in from)) throw new Error(`Nobody has said what a child does with this ${kind}: "${text}"`);
  return from[text];
}

const { U: UP, D: DOWN, F: FRONT, R: RIGHT, L: LEFT, B: BACK } = FACE_VEC;
const SIDES: Vec[] = [FRONT, RIGHT, BACK, LEFT];
const at = cellFromName;
const TILES = ['DF', 'DR', 'DB', 'DL'].map(pieceIndex);
const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'].map(pieceIndex);
const MIDDLE_EDGES = ['FR', 'FL', 'BR', 'BL'].map(pieceIndex);
const TOP_CELLS = ['UFR', 'UFL', 'UBR', 'UBL'].map(at);

// -- what the child can see -------------------------------------------------

/** Turn a layer (or the whole cube) until something is true. If it never is, leave the cube alone and say so. */
function tryUntil(k: Kid, letter: string, seen: (s: CubeState) => boolean): boolean {
  for (const move of ['', letter, `${letter}'`, `${letter}2`]) {
    const s = k.s.clone().apply(move);
    if (!seen(s)) continue;
    k.s = s;
    return true;
  }
  return false;
}

/** The same, for words on a card. A card must never ask a child without mistakes for something that cannot happen. */
function turnUntil(k: Kid, letter: string, seen: (s: CubeState) => boolean): void {
  if (!tryUntil(k, letter, seen)) throw new Wrong(`"turn ${letter} until", but that never happens on this cube`);
}

const onTop = (s: CubeState, c: number): boolean => s.pos(c)[1] === 1;
const flatFace = (s: CubeState, c: number): Vec => s.stickerDir(c, 'D');
const isUp = (s: CubeState, c: number): boolean => onTop(s, c) && sameVec(flatFace(s, c), UP);
const tileOnTop = (s: CubeState, side: Vec): boolean => s.colorAt(addVec(side, UP), UP) === 'D';
/** A finger from a piece to the center beside or below it, along one side of the cube, feels no bump. */
const isLevel = (s: CubeState, c: number, side: Vec): boolean => s.colorAt(s.pos(c), side) === s.centerColor(side);
/** No bump on any side the piece touches, and flat with the top or the bottom. */
const isSmooth = (s: CubeState, c: number): boolean => {
  const p = s.pos(c);
  return [...SIDES, UP, DOWN].filter((a) => p[0] * a[0] + p[1] * a[1] + p[2] * a[2] > 0).every((side) => isLevel(s, c, side));
};
const flatEdges = (s: CubeState): Vec[] => SIDES.filter((a) => s.colorAt(addVec(a, UP), UP) === 'U');
const smoothArms = (s: CubeState): Vec[] => SIDES.filter((a) => s.colorAt(addVec(a, UP), a) === s.centerColor(a));
const across = (two: Vec[]): boolean => sameVec(addVec(two[0], two[1]), [0, 0, 0]);
const areAt = (sides: Vec[], ...faces: string[]): boolean => sides.length === faces.length && sides.every((v) => faces.includes(vecToFace(v)));
const cornerFlat = (s: CubeState, cell: Vec): boolean => s.colorAt(cell, UP) === 'U';
const smoothCorners = (s: CubeState): Vec[] => TOP_CELLS.filter((cell) => isSmooth(s, s.cubieAt(cell)));
/** Four smooth tiles in the bottom, and so on: is that much of the cube whole? */
const allSmooth = (s: CubeState, pieces: number[], y: number): boolean => pieces.every((c) => s.pos(c)[1] === y && isSmooth(s, c));

// -- the "turn until" steps -------------------------------------------------

const tileInFront = (s: CubeState): boolean => tileOnTop(s, FRONT);

export const DO: Record<string, (k: Kid) => void> = {
  // 1 The tower
  'Is there a tile on top, on the right? Turn the top until that spot is free.': (k) => turnUntil(k, 'U', (s) => !tileOnTop(s, RIGHT)),
  'Is there a tile on top, on the left? Turn the top until that spot is free.': (k) => turnUntil(k, 'U', (s) => !tileOnTop(s, LEFT)),
  'Is there a tile on top, at the front? Turn the top until that spot is free.': (k) => turnUntil(k, 'U', (s) => !tileInFront(s)),
  'Is there another tile above it? Turn the top until that spot is free.': (k) => {
    if (!onTop(k.s, k.piece)) turnUntil(k, 'U', (s) => !tileInFront(s));
  },
  'Turn the whole cube until the tile is at the front.': (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), at('DF'))),
  // 2 The bottom cross
  'Turn the whole cube until a tile is on top, in front of you.': (k) => {
    turnUntil(k, 'y', tileInFront);
    k.piece = k.s.cubieAt(at('UF'));
  },
  'Hold the top still. Turn everything under it until the center in front is smooth with your tile. No bump!': (k) => turnUntil(k, 'd', (s) => isLevel(s, k.piece, FRONT)),
  // 3 Bottom corners
  'Turn the whole cube until the corner is in front of you and its flat face points to the side.': (k) =>
    turnUntil(k, 'y', (s) => s.pos(k.piece)[2] === 1 && flatFace(s, k.piece)[0] !== 0),
  'Hold the top still. Turn everything under it until the center in front sticks out just as far as your corner.': (k) => turnUntil(k, 'd', (s) => isLevel(s, k.piece, FRONT)),
  'Turn the whole cube until the corner is at the front right.': (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), at('UFR'))),
  'Hold the top still. Turn everything under it until the corner spot below yours is not done yet.': (k) => turnUntil(k, 'd', (s) => !isDone(s, s.cubieAt(at('DFR')))),
  'Turn the whole cube until the stuck corner is at the front right.': (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), at('DFR'))),
  // 4 Middle layer
  'Turn the whole cube until your edge is on top, in front of you.': (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), at('UF'))),
  'Hold the top still. Turn everything under it until the center in front is smooth with your edge. No bump!': (k) => turnUntil(k, 'd', (s) => isLevel(s, k.piece, FRONT)),
  'Turn the whole cube until the stuck edge is in front of you, on the right.': (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), at('FR'))),
  // 5 The top cross
  'Two flat edges make an L. Turn the top until they are at the back and on the left.': (k) => turnUntil(k, 'U', (s) => areAt(flatEdges(s), 'B', 'L')),
  'Two flat edges make a line. Turn the top until the line goes from left to right.': (k) => turnUntil(k, 'U', (s) => areAt(flatEdges(s), 'L', 'R')),
  // 6 Match the cross
  'Turn the whole cube until the two smooth arms are at the back and on the right.': (k) => turnUntil(k, 'y', (s) => areAt(smoothArms(s), 'B', 'R')),
  'Turn the top until all four arms of the cross are smooth with their sides.': (k) => turnUntil(k, 'U', (s) => smoothArms(s).length === 4),
  // 7 Flat corners
  'Turn only the top until a corner that is not flat is at the front right. Do not turn the whole cube!': (k) => turnUntil(k, 'U', (s) => !cornerFlat(s, at('UFR'))),
  'All four corners are flat. Turn the top until the cross is smooth with the sides.': (k) => turnUntil(k, 'U', (s) => smoothArms(s).length === 4),
  // 8 Last corners
  'One corner is smooth already. Turn the whole cube until it is at the front right.': (k) => turnUntil(k, 'y', (s) => smoothCorners(s).some((cell) => sameVec(cell, at('UFR')))),
};

/** Flat in the bottom, with no bump on either side. */
const isDone = (s: CubeState, c: number): boolean => THIN_CORNERS.includes(c) && s.pos(c)[1] === -1 && isSmooth(s, c);

export const QUESTIONS: Record<string, (k: Kid) => boolean> = {
  'Slide a finger over your corner, on both sides. Is it smooth?': (k) => k.s.pos(k.piece)[1] === -1 && isSmooth(k.s, k.piece),
  'Slide a finger over your edge, on both sides. Is it smooth?': (k) => k.s.pos(k.piece)[1] === 0 && isSmooth(k.s, k.piece),
  'Is the corner at the front right flat now?': (k) => cornerFlat(k.s, at('UFR')),
  'Is the whole cube smooth now?': (k) => k.s.isSolved(),
};

/** Words for a "turn until" step that may never come true: the edge belongs on top. */
export const NEVER: Record<string, (k: Kid) => void> = {
  'Never smooth? Then this edge belongs on top. Pick another one.': (k) => void k.rejected.add(k.piece),
};

// -- what the last card says about their cube -------------------------------

const lines = (s: CubeState): boolean => flatEdges(s).length === 2 && across(flatEdges(s));

export const CLAIMS: Record<string, (k: Kid) => boolean> = {
  'That tile is up! Find the next one. Turn the whole cube until its flat face looks at you. Which picture looks like yours?': (k) => isUp(k.s, k.piece),
  'Its flat face still looks at you. Where is the tile now?': (k) => sameVec(flatFace(k.s, k.piece), FRONT) && k.s.pos(k.piece)[1] === 0,
  'That tile is down! Is there another tile on top?': (k) => k.s.pos(k.piece)[1] === -1 && isSmooth(k.s, k.piece),
  'Your corner is right above its home. Where is it?': (k) => onTop(k.s, k.piece) && k.s.pos(k.piece)[2] === 1 && isLevel(k.s, k.piece, FRONT),
  'Now your corner stands up, like a book on a shelf.': (k) => onTop(k.s, k.piece) && !isUp(k.s, k.piece),
  'Now your corner is on top. How does it sit?': (k) => onTop(k.s, k.piece),
  'That corner is home! Find the next thin corner. Where is it?': (k) => k.s.isHome(k.piece),
  'Which center sticks out as far as your edge is tall? Not sure? Just try one!': (k) => sameVec(k.s.pos(k.piece), at('UF')) && isLevel(k.s, k.piece, FRONT),
  'That edge is on top now. Next, it goes home.': (k) => onTop(k.s, k.piece),
  'That edge is home! Look at the top again. Is one of the edges not smooth with the tall center?': (k) => k.s.isHome(k.piece),
  'Now two edges are flat, like an L.': (k) => flatEdges(k.s).length === 2 && !across(flatEdges(k.s)),
  'Now two flat edges make a line.': (k) => lines(k.s),
  'Now you have a flat cross!': (k) => flatEdges(k.s).length === 4,
  'All four arms are smooth with their sides!': (k) => smoothArms(k.s).length === 4,
  'Now turn the top slowly again, until two arms next to each other are smooth.': (k) => {
    turnUntil(k, 'U', (s) => smoothArms(s).length === 2);
    return !across(smoothArms(k.s));
  },
  'That corner is flat! The bottom looks broken now. That is normal. Is another corner too low?': (k) => cornerFlat(k.s, at('UFR')),
  'All flat on top, and the bottom is whole again!': (k) => TOP_CELLS.every((cell) => cornerFlat(k.s, cell)) && allSmooth(k.s, [...TILES, ...THIN_CORNERS], -1),
  'Smooth on all six sides. You did it!': (k) => k.s.isSolved(),
  'Now feel all four corners again. One of them is home.': (k) => smoothCorners(k.s).length === 1,
};

/** "Check my cube": is the goal of a step there? */
export const TESTS: Record<string, (k: Kid) => boolean> = {
  'Look at the top. Do four thin tiles lie flat around the tall center?': (k) => TILES.every((c) => isUp(k.s, c)),
  'Look under your cube. Is there a flat cross, and is every arm smooth with its side?': (k) => allSmooth(k.s, TILES, -1),
  'Is the whole bottom flat, and smooth all the way around?': (k) => allSmooth(k.s, THIN_CORNERS, -1),
  'Slide a finger around the middle layer. Is it smooth all the way around?': (k) => allSmooth(k.s, MIDDLE_EDGES, 0),
  'Look at the top. Is there a flat cross?': (k) => flatEdges(k.s).length === 4,
  'Turn the top. Can all four arms of the cross be smooth with their sides?': (k) => tryUntil(k, 'U', (s) => smoothArms(s).length === 4),
  'Is the whole top flat, corners too?': (k) => TOP_CELLS.every((cell) => cornerFlat(k.s, cell)),
  'Is the whole cube smooth?': (k) => k.s.isSolved(),
};

// -- which answer is true ---------------------------------------------------

const pickOne = <V>(k: Kid, from: V[]): V => from[Math.floor(k.random() * from.length)];

/**
 * What the child sees, for each step: one of the answers, or null when none of them is true.
 * When the answers are about the piece in their hands ("where is it now?") `same` is true.
 */
export const LOOK: Record<StageId, (k: Kid, same: boolean) => string | null> = {
  tower: (k, same) => {
    const todo = TILES.filter((c) => !isUp(k.s, c));
    if (!todo.length) return GOAL;
    if (!same) k.piece = pickOne(k, todo);
    // "Turn the whole cube until its flat face looks at you. What do you see?"
    if (!tryUntil(k, 'y', (s) => sameVec(flatFace(s, k.piece), FRONT))) return 'under';
    const x = k.s.pos(k.piece)[0];
    return x === 0 ? 'standing' : x === 1 ? 'right' : 'left';
  },
  cross: (k) => (TILES.some((c) => isUp(k.s, c)) ? 'tile' : allSmooth(k.s, TILES, -1) ? GOAL : null),
  corners: (k, same) => {
    const todo = THIN_CORNERS.filter((c) => !isDone(k.s, c));
    if (!todo.length) return GOAL;
    if (!same) k.piece = pickOne(k, todo);
    if (!onTop(k.s, k.piece)) return 'stuck';
    return isUp(k.s, k.piece) ? 'flat' : 'standing';
  },
  middle: (k, same) => {
    if (same) return 'found';
    const offTheCenter = SIDES.filter((a) => s0(k, a) !== 'U').map((a) => k.s.cubieAt(addVec(a, UP)));
    const todo = offTheCenter.filter((c) => !k.rejected.has(c));
    if (todo.length) {
      k.piece = pickOne(k, todo);
      return 'found';
    }
    const bumps = [FRONT, BACK].flatMap((a) => [RIGHT, LEFT].map((b) => k.s.cubieAt(addVec(a, b)))).filter((c) => !isSmooth(k.s, c));
    if (!bumps.length) return GOAL;
    k.piece = pickOne(k, bumps);
    return 'stuck';
  },
  topcross: (k) => {
    const flat = flatEdges(k.s);
    if (flat.length === 4) return GOAL;
    if (flat.length === 0) return 'dot';
    return flat.length === 2 ? (across(flat) ? 'line' : 'bend') : null;
  },
  topedges: (k) => {
    if (tryUntil(k, 'U', (s) => smoothArms(s).length === 4)) return GOAL;
    if (!tryUntil(k, 'U', (s) => smoothArms(s).length === 2)) return null;
    return across(smoothArms(k.s)) ? 'across' : 'next';
  },
  twist: (k) => (TOP_CELLS.every((cell) => cornerFlat(k.s, cell)) ? 'flat' : 'corner'),
  topcorners: (k) => {
    const home = smoothCorners(k.s).length;
    if (home === 4) return k.s.isSolved() ? GOAL : null;
    return home === 1 ? 'one' : home === 0 ? 'none' : null;
  },
};

const s0 = (k: Kid, side: Vec) => k.s.colorAt(addVec(side, UP), UP);

/** "Is it on the right or on the left?" A question about the piece in their hands. */
export function rightOrLeft(k: Kid, stage: StageId): string {
  if (stage !== 'middle') return k.s.pos(k.piece)[0] === 1 ? 'right' : 'left';
  // "Which center sticks out as far as your edge is tall?"
  const [right, left] = [k.s.centerColor(RIGHT), k.s.centerColor(LEFT)];
  const tall = k.s.colorAt(at('UF'), UP);
  if ((k.unsure && [right, left].sort().join('') === 'BF') || (tall !== right && tall !== left)) return k.random() < 0.5 ? 'right' : 'left';
  return tall === right ? 'right' : 'left';
}

// -- following the guide ----------------------------------------------------

/** Make a turn. Sometimes it goes the wrong way, or the wrong side turns, and the child does not notice. */
function turn(k: Kid, move: string): void {
  k.turns++;
  const slip = !!k.slips && k.random() < k.slips;
  if (!slip) k.s.apply(move);
  else if (move.includes('2')) k.s.apply(move[0]);
  else k.s.apply(k.random() < 0.7 ? (move.endsWith("'") ? move[0] : `${move}'`) : pickOne(k, ['U', 'R', 'F', 'L', 'D']));
}

type Outcome = { kind: 'done' } | { kind: 'look'; id: string } | { kind: 'ask' } | { kind: 'check' };

/** Copy an example onto their own cube, one card at a time. */
function copy(k: Kid, groups: MoveGroup[]): Outcome {
  const plan = new CopyPlan(groups, k.known);
  let step: CopyStep = plan.enter(0);
  for (let cards = 0; step.kind !== 'done'; cards++) {
    if (cards > 60) throw new Error('One example takes more than 60 cards');
    k.cards++;
    if (step.kind === 'lost') return groups[step.group].no ? { kind: 'look', id: groups[step.group].no! } : { kind: 'check' };
    const g: MoveGroup | null = step.kind === 'ready' ? null : groups[step.group];
    if (step.kind === 'adjust') {
      try {
        wordsFor(DO, g!.hint ?? '', 'thing to do')(k);
      } catch (error) {
        if (!(error instanceof Wrong)) throw error;
        if (!g!.never) return trouble(k, error.message);
        wordsFor(NEVER, g!.never, 'thing that never happens')(k);
        return { kind: 'ask' };
      }
    } else if (step.kind === 'move') turn(k, plan.moves[step.at]);
    else if (step.kind === 'trick') g!.moves.forEach((m) => turn(k, m));
    else if (step.kind === 'ask') {
      step = plan.answer(step, wordsFor(QUESTIONS, g!.until!, 'question')(k));
      continue;
    }
    step = plan.next(step);
  }
  return { kind: 'done' };
}

/** Something on the page does not fit the child's cube. Without a wrong turn that must never happen. */
function trouble(k: Kid, what: string): Outcome {
  if (!k.slips) throw new Error(what);
  return { kind: 'check' };
}

/** "Check my cube". Returns the step to go to, 9 when the cube is solved. */
export function checkUp(k: Kid): number {
  for (let step = CHECK_FIRST; ; ) {
    k.cards++;
    const next = checkAfter(step, wordsFor(TESTS, FIX_STEPS[step - 1].test, 'question')(k));
    if ('go' in next) return next.go;
    step = next.ask;
  }
}

/** The answer that is true, out of the ones on the card. */
function answer(k: Kid, i: number, offered: string[], last: boolean): string | null {
  const { stage } = FIX_STEPS[i];
  if (offered.length === 1 && last) return offered[0]; // nothing to choose: "go on"
  if (offered.every((id) => id === 'right' || id === 'left')) return rightOrLeft(k, stage);
  // "How does it sit?" is about the corner in their hands. Every other question looks for the next piece.
  const id = LOOK[stage](k, last && !offered.includes(GOAL));
  return id && offered.includes(id) ? id : null;
}

/** Which pieces of a step are right already? No example may break one of them again. */
const RIGHT_ALREADY: Partial<Record<StageId, (s: CubeState) => number>> = {
  tower: (s) => TILES.filter((c) => isUp(s, c)).length,
  cross: (s) => TILES.filter((c) => s.isHome(c)).length,
  corners: (s) => THIN_CORNERS.filter((c) => s.isHome(c)).length,
  middle: (s) => MIDDLE_EDGES.filter((c) => s.isHome(c)).length,
};

/** Work through one step of the guide (0 to 7). Returns the step to go to next, 8 when it is solved. */
export function doStep(k: Kid, i: number, limit: number): number {
  const step = FIX_STEPS[i];
  k.rejected.clear();
  k.cards++;
  let id = answer(k, i, firstAnswers(step), false);
  for (let n = 0; ; n++) {
    if (id === GOAL) return i + 1;
    if (n >= limit) throw new Error(`${step.stage} is not done after ${limit} examples`);
    const before = RIGHT_ALREADY[step.stage]?.(k.s) ?? 0;
    let out: Outcome;
    let look: FixLook | undefined;
    if (id === null) out = trouble(k, `${step.stage}: none of the answers is true`);
    else {
      look = step.looks.find((l) => l.id === id);
      if (!look) throw new Error(`${step.stage} has no answer "${id}"`);
      try {
        out = copy(k, sceneMoves(look.scene));
        if (out.kind === 'done' && !wordsFor(CLAIMS, look.check, 'last card')(k)) out = trouble(k, `not true: "${look.check}"`);
      } catch (error) {
        if (error instanceof Wrong) out = trouble(k, error.message);
        else throw new Error(`${step.stage}, "${id}": ${(error as Error).message}`, { cause: error });
      }
    }
    if (!k.slips && !k.unsure && (RIGHT_ALREADY[step.stage]?.(k.s) ?? 0) < before) throw new Error(`${step.stage}, "${id}": a piece that was right is broken`);
    if (out.kind === 'check') {
      if (!k.slips) throw new Error(`${step.stage}, "${id}": lost without a wrong turn`);
      return checkUp(k) - 1;
    }
    if (out.kind === 'look') id = out.id;
    else if (out.kind === 'ask') id = answer(k, i, firstAnswers(step), false);
    else {
      if (step.stage === 'middle') k.rejected.clear();
      id = answer(k, i, nextAnswers(step, look!), true);
    }
  }
}

/** From start to finish. Returns how many times the child had to go back to an earlier step. */
export function solveAll(k: Kid, limits: number[]): number {
  let back = 0;
  for (let i = 0; i < FIX_STEPS.length; ) {
    const next = doStep(k, i, limits[i]);
    if (next <= i) back++;
    if (back > 60) throw new Error('This child is going round in circles');
    i = next;
  }
  return back;
}

/** A mixed-up cube, picked up with the tall center on top. */
export function pickUp(random: () => number, more: Partial<Kid> = {}): Kid {
  const k: Kid = { s: CubeState.from(randomScramble(random)), piece: 0, random, rejected: new Set(), cards: 0, turns: 0, ...more };
  const topUp = (s: CubeState) => onTop(s, pieceIndex('U'));
  if (!tryUntil(k, 'x', topUp)) turnUntil(k, 'z', topUp);
  return k;
}
