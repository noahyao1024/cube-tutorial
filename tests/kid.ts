// A child with a real mixed-up cube who follows "Fix my cube" to the letter.
//
// The page cannot see their cube, so every example has to work on any cube that looks like that, not only
// on the example's own. Here random cubes go through the real guide: the child taps the answer that is true,
// holds the cube the way the card says, does every move and every "turn until" step, and answers each
// question honestly. The sentences they act on are listed in HOLDS, DO and QUESTIONS, and what the last
// card says about their cube is checked in CLAIMS. A new or changed sentence fails the test until someone
// has thought about what a child would do with it.
//
// This file is the child. What they have to manage is in kid.test.ts.

import { cellFromName, pieceIndex, pieceKind, resolvePieces } from '../src/cube/pieces';
import { type Vec, VECS, addVec, rotate, sameVec } from '../src/cube/rot';
import { type StageId, levelOf, randomScramble } from '../src/cube/solver';
import { CubeState, FACE_VEC, vecToFace } from '../src/cube/state';
import { CopyPlan, type CopyStep } from '../src/courses/copy';
import { FIX_STEPS } from '../src/courses/mirror/fix';
import { CORNERS_HOME, CORNER_FLAT, HOLD, TWIST_FLAT } from '../src/courses/mirror/scenes';
import { sceneMoves, sceneStart } from '../src/courses/scene';
import type { Scene } from '../src/courses/types';

export interface Kid {
  s: CubeState;
  /** The piece they are working on. */
  piece: number;
  random: () => number;
  /** Cannot tell 17 mm from 21 mm, so guesses between left and right in step 4. */
  unsure?: boolean;
  /** The edge that went in wrong. The card said: take it out, then send it to the right. */
  sendRight?: number;
}

function must(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(what);
}

/** The words for a card. */
function wordsFor<V>(from: Record<string, V>, text: string, kind: string): V {
  must(text in from, `Nobody has said what a child does with this ${kind}: "${text}"`);
  return from[text];
}

const UP = FACE_VEC.U;
const DOWN = FACE_VEC.D;
const SIDES: Vec[] = [FACE_VEC.F, FACE_VEC.R, FACE_VEC.B, FACE_VEC.L];
const FRONT_RIGHT = cellFromName('UFR');
const TILES = ['DF', 'DR', 'DB', 'DL'].map(pieceIndex);
const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'].map(pieceIndex);
const MIDDLE_EDGES = ['FR', 'FL', 'BR', 'BL'].map(pieceIndex);
const ROOF_CELLS = ['UFR', 'UFL', 'UBR', 'UBL'].map(cellFromName);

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

/** The same, for words on a card. A card must never ask for something that cannot happen. */
function turnUntil(k: Kid, letter: string, seen: (s: CubeState) => boolean): void {
  if (!tryUntil(k, letter, seen)) throw new Error(`A card says "turn ${letter} until", but that never happens on this cube`);
}

const onRoof = (s: CubeState, c: number): boolean => s.pos(c)[1] === 1;
const thinSide = (s: CubeState, c: number): Vec => s.stickerDir(c, 'D');
/** A tile of the finished tower: on the roof, flat side up. */
const isUp = (s: CubeState, c: number): boolean => onRoof(s, c) && sameVec(thinSide(s, c), UP);
const flatInFloor = (s: CubeState, c: number): boolean => s.pos(c)[1] === -1 && sameVec(thinSide(s, c), DOWN);
const tileAbove = (s: CubeState, side: Vec): boolean => s.colorAt(addVec(side, UP), UP) === 'D';
/** The one wall an edge touches, on the roof or the floor. */
const wallOf = (s: CubeState, c: number): Vec => [s.pos(c)[0], 0, s.pos(c)[2]];
/** Of the two walls a piece touches, the one where its thin side does not show. */
function otherWall(s: CubeState, c: number): Vec {
  const p = s.pos(c);
  const thin = thinSide(s, c);
  return [p[0] - thin[0], 0, p[2] - thin[2]];
}
const isLevel = (s: CubeState, c: number, wall: Vec): boolean => s.colorAt(s.pos(c), wall) === s.centerColor(wall);
const flatEdges = (s: CubeState): Vec[] => SIDES.filter((a) => s.colorAt(addVec(a, UP), UP) === 'U');
const levelEdges = (s: CubeState): Vec[] => SIDES.filter((a) => s.colorAt(addVec(a, UP), a) === s.centerColor(a));
/** A finger along the walls a piece touches feels no bump. */
const smooth = (s: CubeState, c: number): boolean =>
  SIDES.filter((a) => s.pos(c)[0] * a[0] + s.pos(c)[2] * a[2] > 0).every((wall) => isLevel(s, c, wall));
const across = (two: Vec[]): boolean => sameVec(addVec(two[0], two[1]), [0, 0, 0]);
const areAt = (sides: Vec[], ...faces: string[]): boolean => sides.length === faces.length && sides.every((v) => faces.includes(vecToFace(v)));
const homeCorners = (s: CubeState): Vec[] => ROOF_CELLS.filter((cell) => sameVec(rotate(s.frame(), VECS[s.cubieAt(cell)]), cell));
const twistedFrontRight = (s: CubeState): boolean => s.colorAt(FRONT_RIGHT, UP) !== 'U';
const twistedCorners = (s: CubeState): number[] => ROOF_CELLS.filter((cell) => s.colorAt(cell, UP) !== 'U').map((cell) => s.cubieAt(cell));

// -- how the cards say to hold the cube -------------------------------------

export const HOLDS: Record<string, (k: Kid) => void> = {
  [HOLD.anyWall]: (k) => void k.s.apply(['', 'y', "y'", 'y2'][Math.floor(k.random() * 4)]),
  [HOLD.standingTile]: (k) => turnUntil(k, 'y', (s) => sameVec(wallOf(s, k.piece), FACE_VEC.F)),
  [HOLD.standingCorner]: (k) => void k.s.apply(['', 'y', "y'", 'y2'][Math.floor(k.random() * 4)]),
  [HOLD.openSpot]: (k) => {
    turnUntil(k, 'y', (s) => !s.isHome(s.cubieAt(cellFromName('DFR'))));
    turnUntil(k, 'U', (s) => sameVec(s.pos(k.piece), FRONT_RIGHT));
  },
  [HOLD.levelEdge]: (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), cellFromName('UF'))),
  [HOLD.twoLevelEdges]: (k) => turnUntil(k, 'y', (s) => areAt(levelEdges(s), 'B', 'R')),
  [HOLD.homeCorner]: (k) => turnUntil(k, 'y', (s) => homeCorners(s).some((cell) => sameVec(cell, FRONT_RIGHT))),
  [HOLD.twistedCorner]: (k) => turnUntil(k, 'y', twistedFrontRight),
  [HOLD.keep]: () => {},
};

/** What an edge or corner on the roof shows: does it lie flat? Once every edge does: is it level with its wall? */
function shows(s: CubeState, spot: Vec): boolean {
  const isEdge = spot[0] === 0 || spot[2] === 0;
  if (isEdge && flatEdges(s).length === 4) return levelEdges(s).some((side) => sameVec(addVec(side, UP), spot));
  return s.colorAt(spot, UP) === 'U';
}

/** Without its own words, the card says to hold the piece (or the two pieces) where the glowing ones are. */
export function hold(k: Kid, scene: Scene): void {
  if (scene.hold) {
    wordsFor(HOLDS, scene.hold, 'way to hold the cube')(k);
    return;
  }
  const start = sceneStart(scene);
  const spots = resolvePieces(scene.glow, start)
    .filter((c) => pieceKind(c) !== 'center') // only there to compare with
    .map((c) => start.pos(c));
  if (spots.length === 1) turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), spots[0]));
  if (spots.length === 2) turnUntil(k, 'y', (s) => spots.every((spot) => shows(s, spot) === shows(start, spot)));
}

// -- the "turn until" steps -------------------------------------------------

export const DO: Record<string, (k: Kid) => void> = {
  // 1 The tower
  'Its flat side shows on one wall. Turn the other wall it touches, and the tile swings up flat.': (k) => {
    const face = vecToFace(otherWall(k.s, k.piece));
    k.s.apply([face, `${face}'`].find((m) => onRoof(k.s.clone().apply(m), k.piece))!);
  },
  'Its flat side shows on one wall. Turn the top until no tile sits above the other wall it touches.': (k) => turnUntil(k, 'U', (s) => !tileAbove(s, otherWall(s, k.piece))),
  'Turn the top to bring an empty spot above this tile.': (k) => turnUntil(k, 'U', (s) => !tileAbove(s, wallOf(s, k.piece))),
  'This thin tile is on the floor. Turn its side twice to bring it to the top.': (k) => void k.s.apply(`${vecToFace(wallOf(k.s, k.piece))}2`),
  'Turn the top so no other tile sits above this one.': (k) => {
    if (!onRoof(k.s, k.piece)) turnUntil(k, 'U', (s) => !tileAbove(s, wallOf(s, k.piece)));
  },
  'This tile is standing up. Turn its side once to tip it into the middle layer.': (k) => void k.s.apply(vecToFace(wallOf(k.s, k.piece)) + (k.random() < 0.5 ? '' : "'")),
  // 2 The thin cross
  "Turn the top until this tile's side wall is level with the center below it.": (k) => turnUntil(k, 'U', (s) => isLevel(s, k.piece, wallOf(s, k.piece))),
  'Turn that side twice. The tile drops to the floor.': (k) => void k.s.apply(`${vecToFace(wallOf(k.s, k.piece))}2`),
  // 3 Floor corners
  'Turn the top until the wall that is not thin is level with the center of that side. Now the corner is right above its home.': (k) =>
    turnUntil(k, 'U', (s) => isLevel(s, k.piece, otherWall(s, k.piece))),
  'Turn the whole cube until that corner is at the front-right.': (k) => turnUntil(k, 'y', (s) => sameVec(s.pos(k.piece), FRONT_RIGHT)),
  // 5 Roof cross
  'Two flat edges make a corner shape. Turn the top until they are at the back and the left.': (k) => turnUntil(k, 'U', (s) => areAt(flatEdges(s), 'B', 'L')),
  // 6 Roof edges
  'Turn the top until two roof edges are level with their side centers.': (k) => turnUntil(k, 'U', (s) => levelEdges(s).length >= 2),
  'Turn the top until all four roof edges are level with their side centers.': (k) => turnUntil(k, 'U', (s) => levelEdges(s).length === 4),
  [HOLD.twoLevelEdges]: HOLDS[HOLD.twoLevelEdges],
  // 7 Roof corners
  [HOLD.homeCorner]: HOLDS[HOLD.homeCorner],
  // 8 Final twists
  'Turn only the top until a twisted corner is at the front-right. Do not turn the whole cube.': (k) => turnUntil(k, 'U', twistedFrontRight),
  'Turn the top until everything lines up. Solved!': (k) => turnUntil(k, 'U', (s) => levelEdges(s).length === 4),
};

export const QUESTIONS: Record<string, (k: Kid) => boolean> = {
  [CORNER_FLAT]: (k) => flatInFloor(k.s, k.piece),
  [CORNERS_HOME]: (k) => homeCorners(k.s).length === 4,
  [TWIST_FLAT]: (k) => !twistedFrontRight(k.s),
};

// -- what the last card says about their cube -------------------------------

export const CLAIMS: Record<string, (k: Kid) => boolean> = {
  // 1 The tower
  'That tile is up, flat side on top! Find the next thin tile. Where is it?': (k) => isUp(k.s, k.piece),
  'Now the tile is in the middle layer. Next, lift it to the top.': (k) => k.s.pos(k.piece)[1] === 0,
  // 2 The thin cross
  'That tile is down, level with its wall! Pick the next tile of the tower.': (k) => flatInFloor(k.s, k.piece) && smooth(k.s, k.piece),
  // 3 Floor corners
  'Slide a finger along the two walls next to it. A bump? Tap C. Smooth? It is home! Find the next corner.': (k) =>
    flatInFloor(k.s, k.piece) && smooth(k.s, k.piece) && k.s.isHome(k.piece),
  'Now the corner stands up on the roof. Next, put it in its home.': (k) => onRoof(k.s, k.piece) && !sameVec(thinSide(k.s, k.piece), UP),
  'Now it is up on the roof. Is it standing up, or lying flat?': (k) => onRoof(k.s, k.piece),
  // 4 Middle layer. Only a child who has to guess may feel a bump, and never twice for one edge.
  'Slide a finger across its walls. A bump? Tap C to take it out, then send it to the right. Smooth? It is home! Find the next edge.': (k) =>
    k.s.pos(k.piece)[1] === 0 && smooth(k.s, k.piece) === k.s.isHome(k.piece) && (k.s.isHome(k.piece) || (!!k.unsure && k.sendRight !== k.piece)),
  'Now the edge is up on the roof. Turn the top until its wall is level. Which wall is as thick as its top side?': (k) => onRoof(k.s, k.piece),
  // 5 Roof cross
  'Is there a flat cross on the roof? Goal reached! If not, tap what you see.': (k) => flatEdges(k.s).length === 4,
  'Now the two flat edges make a line. Next, turn the line into a cross.': (k) => flatEdges(k.s).length === 2 && across(flatEdges(k.s)),
  // 6 Roof edges
  'Are all four roof edges level with their walls? Goal reached! If not, tap what you see.': (k) => levelEdges(k.s).length === 4,
  // 7 Roof corners
  'All four corners are home. Goal reached!': (k) => homeCorners(k.s).length === 4,
  // 8 Final twists
  'Keep holding your cube the same way. What does the roof look like now?': (k) => !twistedFrontRight(k.s),
  'Smooth on all six sides? You did it! Still a bump on a wall? Then a corner is not home yet: go back to step 7.': (k) =>
    k.s.isSolved() === (homeCorners(k.s).length === 4),
};

// -- which answer is true ---------------------------------------------------

const pickOne = <V>(k: Kid, from: V[]): V => from[Math.floor(k.random() * from.length)];

/**
 * The answer the child taps, or null when the goal of the step is reached. Sets the piece they look at.
 * With `same`, the card is still about the piece they had, not about the next one.
 */
export const LOOK: Record<StageId, (k: Kid, same: boolean) => string | null> = {
  tower: (k, same) => {
    const todo = TILES.filter((c) => !isUp(k.s, c));
    if (!todo.length) return null;
    if (!same) k.piece = pickOne(k, todo);
    if (k.s.pos(k.piece)[1] === 0) return 'middle';
    return flatInFloor(k.s, k.piece) ? 'floor' : 'standing';
  },
  cross: (k) => {
    const todo = TILES.filter((c) => isUp(k.s, c));
    if (!todo.length) return null;
    k.piece = pickOne(k, todo);
    return 'tile';
  },
  corners: (k, same) => {
    const todo = THIN_CORNERS.filter((c) => !k.s.isHome(c)); // twisted, or a bump in a wall
    if (!todo.length) return null;
    if (!same) k.piece = pickOne(k, todo);
    if (!onRoof(k.s, k.piece)) return 'stuck';
    return sameVec(thinSide(k.s, k.piece), UP) ? 'flat' : 'standing';
  },
  middle: (k, same) => {
    const todo = MIDDLE_EDGES.filter((c) => !k.s.isHome(c));
    if (!todo.length) return null;
    if (!same) k.piece = pickOne(k, todo.some((c) => onRoof(k.s, c)) ? todo.filter((c) => onRoof(k.s, c)) : todo);
    if (!onRoof(k.s, k.piece)) return 'stuck';
    // "Turn the top until its wall is level with the center below. Which wall is just as thick as its top side?"
    turnUntil(k, 'U', (s) => isLevel(s, k.piece, wallOf(s, k.piece)));
    const facing = { ...k, s: k.s.clone() };
    turnUntil(facing, 'y', (s) => sameVec(s.pos(k.piece), cellFromName('UF')));
    const [right, left] = [facing.s.centerColor(FACE_VEC.R), facing.s.centerColor(FACE_VEC.L)];
    if (k.sendRight === k.piece) return 'right';
    if (k.unsure && [right, left].sort().join('') === 'BF') return k.random() < 0.5 ? 'right' : 'left';
    return facing.s.colorAt(cellFromName('UF'), UP) === right ? 'right' : 'left';
  },
  topcross: (k) => {
    const flat = flatEdges(k.s);
    if (flat.length === 4) return null;
    return flat.length === 0 ? 'dot' : across(flat) ? 'line' : 'bend';
  },
  topedges: (k) => {
    if (tryUntil(k, 'U', (s) => levelEdges(s).length === 4)) return null;
    turnUntil(k, 'U', (s) => levelEdges(s).length === 2);
    return across(levelEdges(k.s)) ? 'across' : 'next';
  },
  topcorners: (k) => {
    const home = homeCorners(k.s).length;
    return home === 4 ? null : home === 0 ? 'none' : 'one';
  },
  twist: (k, same) => {
    const todo = twistedCorners(k.s);
    if (!todo.length) return !same && k.s.isSolved() ? null : 'last';
    k.piece = pickOne(k, todo);
    return same || levelOf(k.s) < 6 ? 'next' : 'first'; // is the floor still whole?
  },
};

/** Copy an example onto their own cube, one card at a time. */
export function copy(k: Kid, scene: Scene): void {
  const groups = sceneMoves(scene);
  const plan = new CopyPlan(groups);
  hold(k, scene);
  let step: CopyStep = { kind: 'ready' };
  for (let cards = 0; step.kind !== 'done'; cards++) {
    must(cards <= 150, 'This child is going round in circles');
    if (step.kind === 'adjust') {
      wordsFor(DO, groups[step.group].hint ?? '', 'thing to do')(k);
    } else if (step.kind === 'move') {
      k.s.apply(plan.moves[step.at]);
    } else if (step.kind === 'ask') {
      const yes: boolean = wordsFor(QUESTIONS, groups[step.group].until ?? '', 'question')(k);
      step = plan.answer(step, yes).step;
      continue;
    }
    step = plan.next(step);
  }
}

/** How many pieces of a step are right already. No example may break one of them again. */
const RIGHT: Partial<Record<StageId, (s: CubeState) => number>> = {
  tower: (s) => TILES.filter((c) => isUp(s, c)).length,
  cross: (s) => TILES.filter((c) => s.isHome(c)).length,
  corners: (s) => THIN_CORNERS.filter((c) => s.isHome(c)).length,
  middle: (s) => MIDDLE_EDGES.filter((c) => s.isHome(c)).length,
};

/**
 * What the child taps on the last card of an example: the next answer, or null for "goal reached".
 * First checks that what the card says about their cube is true, and that the card offers that answer.
 */
export function afterwards(k: Kid, i: number, id: string): { next: string | null; redo?: number } {
  const { stage, looks } = FIX_STEPS[i];
  const { check: said = '', then, redo } = looks.find((l) => l.id === id)!;
  must(wordsFor(CLAIMS, said, 'last card')(k), `not true: "${said}"`);
  if (then?.length === 0) {
    const next = LOOK[stage](k, false);
    if (next !== null && redo) return { next: null, redo };
    must(next === null, 'the card says the goal is reached, but it is not');
    return { next: null };
  }
  if (then) {
    const next = LOOK[stage](k, true);
    must(next !== null && then.includes(next), `the card offers ${then.join(' or ')}, but the cube looks like "${next}"`);
    return { next };
  }
  // "A bump? Tap C": about the piece they just put in.
  const bump = /A bump\? Tap ([A-D])/.exec(said);
  if (bump && !smooth(k.s, k.piece)) {
    if (said.includes('then send it to the right')) k.sendRight = k.piece;
    return { next: looks['ABCD'.indexOf(bump[1])].id };
  }
  return { next: LOOK[stage](k, false) };
}

/**
 * Work through one step of the guide until its goal is reached, in at most `limit` examples.
 * Returns the step to go back to, when the last card says so.
 */
export function doStep(k: Kid, i: number, limit: number): number | undefined {
  const { stage, looks } = FIX_STEPS[i];
  let id = LOOK[stage](k, false);
  for (let n = 0; id !== null; n++) {
    must(n < limit, `${stage} is not done after ${limit} examples`);
    const look = looks.find((l) => l.id === id);
    must(!!look?.scene, `${stage} has no example for "${id}"`);
    const before = RIGHT[stage]?.(k.s) ?? 0;
    try {
      copy(k, look.scene);
      must(!!k.unsure || (RIGHT[stage]?.(k.s) ?? 0) >= before, 'a piece that was right is broken');
      const after = afterwards(k, i, id);
      if (after.redo) return after.redo;
      id = after.next;
    } catch (error) {
      throw new Error(`${stage}, "${id}": ${(error as Error).message}`, { cause: error });
    }
  }
  return undefined;
}

/** A mixed-up cube, picked up with the thick center on top. */
export function pickUp(random: () => number): Kid {
  const k: Kid = { s: CubeState.from(randomScramble(random)), piece: 0, random };
  const roofUp = (s: CubeState) => onRoof(s, pieceIndex('U'));
  if (!tryUntil(k, 'x', roofUp)) turnUntil(k, 'z', roofUp);
  return k;
}
