// Finds example positions for the lessons and writes src/courses/mirror/cases.ts.
//
// Each example is a real position from a real solve: the script scrambles a
// cube, lets the solver work, and stops just before the kind of moment a
// lesson wants to show ("a thin corner in front, on the right, not lined up").
// Someone copying an example onto a real cube sees only the steps it has, so
// an example has every "turn until" step another cube might need.
// Of the first few hundred that fit, it takes the one whose pictures show best what they are about.
// Run it again with `npm run gen:cases` after changing the solver.

import { writeFileSync } from 'node:fs';
import { ALG, type Chunk, STAGES, type StageId, levelOf, randomScramble, seededRandom, solve, stageIndex } from '../src/cube/solver';
import { cellFromName, pieceIndex } from '../src/cube/pieces';
import { CubeState } from '../src/cube/state';
import type { ViewName } from '../src/view/mirror';
import { shown } from './visible';

interface Found {
  state: string;
  parts: { title: string; text: string; moves: string }[];
  pieces: string[];
}

interface Moment {
  chunks: Chunk[];
  i: number;
  state: CubeState;
}

/** A test looks at one moment in a solve and says how many chunks to keep (0 = not this one). */
type Test = (m: Moment) => number;

const kind = (m: Moment, offset = 0): string => m.chunks[m.i + offset]?.kind ?? '';
const stage = (m: Moment, offset = 0) => m.chunks[m.i + offset]?.stage;
const homeCount = (s: CubeState, names: string[]): number => names.filter((n) => s.isHome(pieceIndex(n))).length;
const petals = (s: CubeState): number =>
  ['DF', 'DR', 'DB', 'DL'].filter((n) => s.pos(pieceIndex(n))[1] === 1 && s.stickerDir(pieceIndex(n), 'D')[1] === 1).length;

/** The next chunks belong to this stage and are of exactly these kinds. Returns how many, or 0. */
const run = (m: Moment, at: StageId, ...kinds: string[]): number => (kinds.every((k, n) => kind(m, n) === k && stage(m, n) === at) ? kinds.length : 0);

/** The same, with nothing left to do in this stage afterwards. */
const all = (m: Moment, at: StageId, ...kinds: string[]): number => (stage(m, kinds.length) === at ? 0 : run(m, at, ...kinds));

/** How many edges on top are as high as the tall center? */
const flatEdges = (s: CubeState): number => TOP_EDGES.filter((cell) => s.colorAt(cellFromName(cell), [0, 1, 0]) === 'U').length;

/** Has the top been turned until exactly these arms of the cross are smooth with their sides? */
const smooth = (m: Moment, ...arms: string[]): boolean => {
  const s = m.state.clone().apply(m.chunks[m.i].moves);
  return TOP_EDGES.filter((cell) => s.isHome(s.cubieAt(cellFromName(cell)))).join() === arms.join();
};

/** Does the stage start here? */
const first = (m: Moment): boolean => stage(m, -1) !== stage(m);

const repsOf = (m: Moment, offset: number): number => m.chunks[m.i + offset]?.reps ?? 0;

const THIN_TILES = ['DF', 'DR', 'DB', 'DL'];
const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'];
const MID_EDGES = ['FR', 'FL', 'BR', 'BL'];
const TOP_EDGES = ['UF', 'UR', 'UB', 'UL'];

const TESTS: Record<string, Test> = {
  // Step 1: the tower. The tile's flat face looks at you; where is it?
  towerRight: (m) => (petals(m.state) === 2 ? run(m, 'tower', 'room', 'lift-right') : 0),
  towerLeft: (m) => (petals(m.state) === 2 ? run(m, 'tower', 'room', 'lift-left') : 0),
  towerStanding: (m) => (petals(m.state) >= 1 ? run(m, 'tower', 'room', 'tip') : 0),
  towerUnder: (m) => (petals(m.state) >= 1 ? run(m, 'tower', 'face-flat', 'room', 'flip') : 0),
  // Step 2: the bottom cross, tile by tile, each with something to line up
  crossAll: (m) =>
    first(m) && homeCount(m.state, THIN_TILES) === 0 ? all(m, 'cross', 'match', 'drop', 'next', 'match', 'drop', 'next', 'match', 'drop', 'next', 'match', 'drop') : 0,
  // Step 3: thin corners
  cornerRight: (m) => (homeCount(m.state, THIN_CORNERS) === 1 ? run(m, 'corners', 'face', 'match', 'right') : 0),
  cornerLeft: (m) => (homeCount(m.state, THIN_CORNERS) === 1 ? run(m, 'corners', 'face', 'match', 'left') : 0),
  cornerFlat: (m) => (homeCount(m.state, THIN_CORNERS) === 1 ? run(m, 'corners', 'face-flat', 'spot', 'stand') : 0),
  // Flat in the bottom, but in another corner's spot: only the bumps give it away.
  cornerStuck: (m) => {
    if (homeCount(m.state, THIN_CORNERS) < 1 || !run(m, 'corners', 'face-stuck', 'pop')) return 0;
    const c = pieceIndex(m.chunks[m.i].pieces![0]);
    return m.state.stickerDir(c, 'D')[1] === -1 ? 2 : 0;
  },
  // Step 4: the middle layer
  edgeRight: (m) => (homeCount(m.state, MID_EDGES) === 1 ? run(m, 'middle', 'face', 'match', 'right') : 0),
  edgeLeft: (m) => (homeCount(m.state, MID_EDGES) === 1 ? run(m, 'middle', 'face', 'match', 'left') : 0),
  // "No, but the middle has a bump": in the picture, every edge on top really is as high as the tall center.
  edgeStuck: (m) => (homeCount(m.state, MID_EDGES) >= 1 && flatEdges(m.state) === 4 ? run(m, 'middle', 'face-stuck', 'pop') : 0),
  // Step 5: the top cross
  topDot: (m) => all(m, 'topcross', 'dot', 'turn', 'bend', 'line'),
  topL: (m) => (first(m) ? all(m, 'topcross', 'turn', 'bend', 'line') : 0),
  topLine: (m) => (first(m) ? all(m, 'topcross', 'turn', 'line') : 0),
  // Step 6: match the cross
  armsNext: (m) => (first(m) && smooth(m, 'UF', 'UR') ? all(m, 'topedges', 'count', 'face', 'swap', 'count') : 0),
  armsAcross: (m) => (first(m) && smooth(m, 'UR', 'UL') ? all(m, 'topedges', 'count', 'swap-any', 'count', 'face', 'swap', 'count') : 0),
  // Step 7: flat corners. One that needs two goes and one that needs four.
  twistTwo: (m) => (first(m) && repsOf(m, 1) === 2 && repsOf(m, 3) === 4 ? all(m, 'twist', 'next', 'twist', 'next', 'twist', 'finish') : 0),
  // Step 8: last corners
  lastOnce: (m) => (first(m) ? all(m, 'topcorners', 'face', 'cycle') : 0),
  lastTwice: (m) => (first(m) ? all(m, 'topcorners', 'face', 'cycle', 'cycle') : 0),
  lastNone: (m) => all(m, 'topcorners', 'cycle-any', 'face', 'cycle'),
};

/**
 * What must be easy to see: after so many parts, from this side, whatever sits in these places.
 * "@2" is the piece that part 2 is about, wherever it is. That part goes and fetches it, so it is
 * enough when it can be found: a third of it says as much as half of a piece to look at closely.
 */
type Look = [after: number, view: ViewName, ...cells: string[]];
const FOUND = 1.6;

/** The pictures and pages each example is used for (fix.ts and lessons.ts). */
const LOOKS: Record<string, Look[]> = {
  towerRight: [[0, 'home', 'FR'], [1, 'home', 'FR'], [2, 'home', 'UR']],
  towerLeft: [[0, 'left', 'FL'], [1, 'left', 'FL'], [2, 'left', 'UL']],
  towerStanding: [[1, 'home', 'UF'], [2, 'home', 'FR']],
  towerUnder: [[0, 'below', '@0'], [2, 'below', 'DF'], [3, 'home', 'UF']],
  crossAll: [[0, 'front', 'UF'], [1, 'front', 'UF', 'F'], [2, 'front', '@2'], [3, 'front', 'UF'], [4, 'front', 'UF', 'F']],
  cornerRight: [[0, 'home', '@0'], [1, 'home', 'UFR'], [2, 'home', 'UFR', 'F'], [3, 'home', 'DFR']],
  cornerLeft: [[0, 'left', '@0'], [1, 'left', 'UFL'], [2, 'left', 'UFL', 'F'], [3, 'left', 'DFL']],
  cornerFlat: [[0, 'home', '@0'], [2, 'home', 'UFR'], [3, 'home', 'UFR']],
  cornerStuck: [[0, 'home', '@0'], [1, 'home', 'DFR'], [2, 'home', 'UFR']],
  edgeRight: [[0, 'home', '@0'], [1, 'home', 'UF'], [2, 'home', 'UF', 'F', 'R'], [3, 'left', 'FL']],
  edgeLeft: [[0, 'left', '@0'], [1, 'left', 'UF'], [2, 'left', 'UF', 'F', 'L'], [3, 'home', 'FR']],
  edgeStuck: [[0, 'home', '@0'], [1, 'home', 'FR'], [2, 'home', 'UF']],
  topDot: [[0, 'top', 'U'], [2, 'top', 'UB', 'UL']],
  topL: [[1, 'top', 'UB', 'UL'], [2, 'top', 'UL', 'UR']],
  topLine: [[1, 'top', 'UL', 'UR']],
  armsNext: [[1, 'top', 'UF', 'UR'], [2, 'home', 'UR']],
  armsAcross: [[1, 'top', 'UR', 'UL']],
  twistTwo: [[0, 'home', 'UFR'], [2, 'home', 'UFR'], [5, 'home', 'UFR', 'UFL']],
  lastOnce: [[1, 'home', 'UFR']],
  lastTwice: [[1, 'home', 'UFR']],
  lastNone: [[1, 'home', 'UFR']],
};

/** 0 to 1: how well an example shows what it is about. The worst picture counts most. */
function clearness(looks: Look[], start: CubeState, parts: Chunk[]): number {
  const shares = looks.flatMap(([after, view, ...cells]) => {
    const s = start.clone();
    for (const part of parts.slice(0, after)) s.apply(part.moves);
    return cells.map((cell) =>
      cell.startsWith('@')
        ? Math.min(1, FOUND * shown(s, pieceIndex(parts[Number(cell.slice(1))].pieces![0]), view))
        : shown(s, s.cubieAt(cellFromName(cell)), view),
    );
  });
  return Math.min(...shares) + shares.reduce((sum, n) => sum + n, 0) / shares.length / 10;
}

const found: Record<string, Found> = {};
const best: Record<string, number> = {};
const tried: Record<string, number> = {};
const ENOUGH = 400;

for (let seed = 1; seed < 6000; seed++) {
  const state = CubeState.from(randomScramble(seededRandom(seed)));
  const chunks = solve(state);
  for (let i = 0; i < chunks.length; i++) {
    for (const [name, test] of Object.entries(TESTS)) {
      if (tried[name] >= ENOUGH) continue;
      const n = test({ chunks, i, state });
      if (n === 0) continue;
      tried[name] = (tried[name] ?? 0) + 1;
      const parts = chunks.slice(i, i + n);
      const score = clearness(LOOKS[name], state, parts);
      if (score <= (best[name] ?? -1)) continue;
      best[name] = score;
      found[name] = {
        state: state.serialize(),
        parts: parts.map((c) => ({ title: c.title, text: c.text, moves: c.moves.join(' ') })),
        pieces: [...new Set(parts.flatMap((c) => c.pieces ?? []))],
      };
    }
    state.apply(chunks[i].moves);
  }
}

const missing = Object.keys(TESTS).filter((name) => !found[name]);
if (missing.length) throw new Error(`No example found for: ${missing.join(', ')}`);

/**
 * What the solver never does: guess wrong. An edge that belongs on the other side was sent `wrong`, and a finger
 * feels a bump. The same moves the other way round, done twice, take it out and then home. No lining up in between.
 */
function sentWrong(wrong: 'right' | 'left'): Found {
  const [there, back] = wrong === 'right' ? [ALG.goRight, ALG.goLeft] : [ALG.goLeft, ALG.goRight];
  const [view, cell]: [ViewName, string] = wrong === 'right' ? ['left', 'FL'] : ['home', 'FR'];
  let clearest: Found | null = null;
  let most = 0;
  for (let seed = 1; seed < 1000; seed++) {
    const state = CubeState.from(randomScramble(seededRandom(seed)));
    for (const chunk of solve(state)) {
      if (chunk.stage === 'middle' && chunk.kind === (wrong === 'right' ? 'left' : 'right') && homeCount(state, MID_EDGES) === 1) {
        const start = state.clone().apply(there);
        if (homeCount(start, MID_EDGES) === 1 && start.clone().apply(back).apply(back).isHome(pieceIndex(chunk.pieces![0]))) {
          const share = shown(start, start.cubieAt(cellFromName(cell)), view);
          if (share <= most) continue;
          most = share;
          clearest = {
            state: start.serialize(),
            parts: [
              { title: 'Pop it out', text: 'Your edge comes out on top.', moves: back },
              { title: wrong === 'right' ? 'Send it left' : 'Send it right', text: 'And in again, on the other side.', moves: back },
            ],
            pieces: chunk.pieces!,
          };
        }
      }
      state.apply(chunk.moves);
    }
  }
  if (!clearest) throw new Error(`No example of an edge sent ${wrong} by mistake`);
  return clearest;
}
found.edgeSentRight = sentWrong('right');
found.edgeSentLeft = sentWrong('left');

// One cube followed through the whole method, for the pictures of every goal.
const GOALS: Look[] = [
  [1, 'top', ...TOP_EDGES],
  [2, 'below', ...THIN_TILES],
  [3, 'below', ...THIN_CORNERS],
  [4, 'low', 'FR', 'FL', 'BR'],
  [5, 'top', ...TOP_EDGES],
  [6, 'top', ...TOP_EDGES],
  [7, 'home', 'UFR', 'UFL'],
];
let story: { scramble: string; states: string[] } | null = null;
let clearest = 0;
for (let seed = 100; seed < 4000; seed++) {
  const scramble = randomScramble(seededRandom(seed));
  const state = CubeState.from(scramble);
  const chunks = solve(state);
  if (chunks[0]?.stage === 'hold') continue;
  const perStage = STAGES.map((id) => chunks.filter((c) => c.stage === id).length);
  if (perStage.some((n) => n === 0)) continue;
  const states = [state.serialize()];
  let level = 0;
  for (const chunk of chunks) {
    while (stageIndex(chunk.stage) > level) {
      states.push(state.serialize());
      level++;
    }
    state.apply(chunk.moves);
  }
  states.push(state.serialize());
  if (states.length !== 9 || !states.every((s, n) => levelOf(CubeState.parse(s)) === n)) continue;
  const shares = GOALS.flatMap(([n, view, ...cells]) => {
    const s = CubeState.parse(states[n]);
    return cells.map((cell) => shown(s, s.cubieAt(cellFromName(cell)), view));
  });
  const score = Math.min(...shares) + shares.reduce((sum, n) => sum + n, 0) / shares.length / 10;
  if (score > clearest) {
    clearest = score;
    story = { scramble: scramble.join(' '), states };
  }
}
if (!story) throw new Error('No story cube found');

const order = Object.keys(found);
const body = order.map((name) => `  ${name}: ${JSON.stringify(found[name])},`).join('\n');
writeFileSync(
  new URL('../src/courses/mirror/cases.ts', import.meta.url),
  `// Generated by scripts/gen-cases.ts. Do not edit by hand: run \`npm run gen:cases\`.

export interface DemoCase {
  /** The position, as CubeState.serialize() writes it. */
  state: string;
  /** What the solver does next from here, in order. */
  parts: { title: string; text: string; moves: string }[];
  /** Home names of the pieces it is about. */
  pieces: string[];
}

export const CASES = {
${body}
} satisfies Record<string, DemoCase>;

/** One scramble followed through all eight steps: states[n] has n steps done. */
export const STORY = ${JSON.stringify(story, null, 2)};
`,
);
console.log(`Wrote ${order.length} examples and the story cube.`);
for (const name of order) console.log(name.padEnd(14), `${Math.round((best[name] ?? 0) * 100)}`.padStart(4), found[name].parts.map((p) => p.moves).join(' | '));
console.log('story'.padEnd(14), `${Math.round(clearest * 100)}`.padStart(4));
