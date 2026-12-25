// Finds example positions for the lessons and writes src/courses/mirror/cases.ts.
//
// Each example is a real position from a real solve: the script scrambles a
// cube, lets the solver work, and stops just before the kind of moment a
// lesson wants to show ("a thin corner above its home that needs three Righty
// Moves"). Run it again with `npm run gen:cases` after changing the solver.

import { writeFileSync } from 'node:fs';
import { type Chunk, STAGES, levelOf, randomScramble, seededRandom, solve, stageIndex } from '../src/cube/solver';
import { pieceIndex } from '../src/cube/pieces';
import { CubeState } from '../src/cube/state';

interface Found {
  state: string;
  parts: { title: string; text: string; moves: string }[];
  pieces: string[];
}

interface Moment {
  chunks: Chunk[];
  i: number;
  state: CubeState;
  level: number;
}

/** A test looks at one moment in a solve and says how many chunks to keep (0 = not this one). */
type Test = (m: Moment) => number;

const kind = (m: Moment, offset = 0): string => m.chunks[m.i + offset]?.kind ?? '';
const moves = (m: Moment, offset = 0): string => m.chunks[m.i + offset]?.moves.join(' ') ?? '';
const stage = (m: Moment, offset = 0) => m.chunks[m.i + offset]?.stage;
const homeCount = (s: CubeState, names: string[]): number => names.filter((n) => s.isHome(pieceIndex(n))).length;
const petals = (s: CubeState): number =>
  ['DF', 'DR', 'DB', 'DL'].filter((n) => s.pos(pieceIndex(n))[1] === 1 && s.stickerDir(pieceIndex(n), 'D')[1] === 1).length;

/** How many chunks from here until (and including) the first one whose kind is in `ends`. */
const through = (m: Moment, ends: string[], allowed: string[], limit = 8): number => {
  for (let n = 0; n < limit; n++) {
    const k = kind(m, n);
    if (ends.includes(k)) return n + 1;
    if (n > 0 && !allowed.includes(k)) return 0;
  }
  return 0;
};

/** Every remaining chunk of the stage that starts here. */
const restOfStage = (m: Moment): number => {
  let n = 0;
  while (stage(m, n) === stage(m)) n++;
  return n;
};

const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'];
const MID_EDGES = ['FR', 'FL', 'BR', 'BL'];

const TESTS: Record<string, Test> = {
  // Step 1: the tower
  towerLift: (m) => (kind(m) === 'lift' && moves(m) === 'R' && kind(m, -1) !== 'room' && petals(m.state) === 1 ? 1 : 0),
  towerRoom: (m) => (kind(m) === 'room' && kind(m, 1) === 'lift' && moves(m, 1) === 'R' && petals(m.state) >= 1 ? 2 : 0),
  towerFlip: (m) => (kind(m) === 'flip' && moves(m) === 'F2' && kind(m, -1) !== 'room' && petals(m.state) >= 1 ? 1 : 0),
  towerTip: (m) => (kind(m) === 'tip' && moves(m) === 'F' && kind(m, -1) !== 'room' && kind(m, 1) === 'lift' && moves(m, 1) === 'R' ? 2 : 0),
  // The same two with a tile in the way above, for someone copying them onto a real cube.
  towerFlipRoom: (m) => (kind(m) === 'room' && kind(m, 1) === 'flip' && moves(m, 1) === 'F2' ? 2 : 0),
  towerTipRoom: (m) => (kind(m) === 'room' && kind(m, 1) === 'tip' && moves(m, 1) === 'F' ? 2 : 0),
  // Step 2: the thin cross
  crossAll: (m) =>
    kind(m) === 'match' && stage(m, -1) !== 'cross' && moves(m, 1) === 'F2' && restOfStage(m) >= 7 && homeCount(m.state, ['DF', 'DR', 'DB', 'DL']) === 0 ? restOfStage(m) : 0,
  // Step 3: thin corners
  cornerOne: (m) => (kind(m) === 'insert' && m.chunks[m.i].reps === 1 && homeCount(m.state, THIN_CORNERS) === 0 ? 1 : 0),
  cornerThree: (m) => (kind(m) === 'insert' && m.chunks[m.i].reps === 3 && homeCount(m.state, THIN_CORNERS) === 1 ? 1 : 0),
  cornerFive: (m) => (kind(m) === 'insert' && m.chunks[m.i].reps === 5 && homeCount(m.state, THIN_CORNERS) <= 2 ? 1 : 0),
  cornerPark: (m) => (kind(m) === 'park' && kind(m, -1) !== 'face' && kind(m, 1) === 'insert' && m.chunks[m.i + 1].reps === 1 && homeCount(m.state, THIN_CORNERS) === 1 ? 2 : 0),
  cornerPop: (m) => (kind(m) === 'pop' && kind(m, -1) !== 'face-stuck' ? through(m, ['insert'], ['park']) : 0),
  // Flat in the floor, but in another corner's spot: only the walls give it away.
  cornerWrong: (m) => {
    if (stage(m) !== 'corners' || kind(m) !== 'pop') return 0;
    const c = pieceIndex(m.chunks[m.i].pieces![0]);
    return m.state.stickerDir(c, 'D')[1] === -1 ? 1 : 0;
  },
  // Step 4: the middle layer
  middleRight: (m) => (kind(m) === 'right' && kind(m, -1) !== 'align' && homeCount(m.state, MID_EDGES) === 0 ? 1 : 0),
  middleLeft: (m) => (kind(m) === 'left' && kind(m, -1) !== 'align' && homeCount(m.state, MID_EDGES) === 1 ? 1 : 0),
  middleAlign: (m) => (kind(m) === 'align' && kind(m, -1) !== 'face' && kind(m, 1) === 'right' && homeCount(m.state, MID_EDGES) === 1 ? 2 : 0),
  middlePop: (m) => (kind(m) === 'pop' && kind(m, -1) !== 'face-stuck' ? through(m, ['right', 'left'], ['face', 'align']) : 0),
  // Step 5: roof cross
  roofDot: (m) => (kind(m) === 'dot' ? restOfStage(m) : 0),
  roofBend: (m) => (kind(m) === 'bend' && stage(m, -1) !== 'topcross' ? 1 : 0),
  roofLine: (m) => (kind(m) === 'line' && stage(m, -1) !== 'topcross' ? 1 : 0),
  // Step 6: roof edges
  edgesCount: (m) => (kind(m) === 'count' && stage(m, -1) !== 'topedges' && kind(m, 1) === 'swap' ? 1 : 0),
  edgesSwap: (m) => (kind(m) === 'swap' && kind(m, -1) !== 'face' && stage(m, -1) !== 'topedges' && kind(m, 1) === 'count' ? 2 : 0),
  edgesAcross: (m) => (kind(m) === 'swap-any' && stage(m, -1) !== 'topedges' ? restOfStage(m) : 0),
  // Step 7: roof corners
  cornersOnce: (m) => (kind(m) === 'cycle' && stage(m, -1) !== 'topcorners' && stage(m, 1) !== 'topcorners' ? 1 : 0),
  cornersTwice: (m) => (kind(m) === 'cycle' && stage(m, -1) !== 'topcorners' && kind(m, 1) === 'cycle' ? 2 : 0),
  cornersNone: (m) => (kind(m) === 'cycle-any' && kind(m, 1) === 'face' ? restOfStage(m) : 0),
  // Step 8: final twists
  twistTwo: (m) => {
    if (stage(m) !== 'twist' || stage(m, -1) === 'twist' || kind(m) !== 'twist') return 0;
    const n = restOfStage(m);
    const twists = m.chunks.slice(m.i, m.i + n).filter((c) => c.kind === 'twist');
    return twists.length === 2 && twists[0].reps === 2 && twists[1].reps === 4 ? n : 0;
  },
  twistThree: (m) => {
    if (stage(m) !== 'twist' || stage(m, -1) === 'twist' || kind(m) !== 'twist') return 0;
    const n = restOfStage(m);
    return m.chunks.slice(m.i, m.i + n).filter((c) => c.kind === 'twist').length === 3 ? n : 0;
  },
};

const found: Record<string, Found> = {};
const wanted = new Set(Object.keys(TESTS));

for (let seed = 1; seed < 20000 && wanted.size; seed++) {
  const state = CubeState.from(randomScramble(seededRandom(seed)));
  const chunks = solve(state);
  for (let i = 0; i < chunks.length; i++) {
    const moment: Moment = { chunks, i, state, level: levelOf(state) };
    for (const name of [...wanted]) {
      const n = TESTS[name](moment);
      if (n > 0) {
        const parts = chunks.slice(i, i + n);
        found[name] = {
          state: state.serialize(),
          parts: parts.map((c) => ({ title: c.title, text: c.text, moves: c.moves.join(' ') })),
          pieces: [...new Set(parts.flatMap((c) => c.pieces ?? []))],
        };
        wanted.delete(name);
      }
    }
    state.apply(chunks[i].moves);
  }
}

if (wanted.size) throw new Error(`No example found for: ${[...wanted].join(', ')}`);

// One cube followed through the whole method, for "where are we?" pictures.
let story: { scramble: string; states: string[] } | null = null;
for (let seed = 100; seed < 5000 && !story; seed++) {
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
  if (states.length === 9 && states.every((s, n) => levelOf(CubeState.parse(s)) === n)) story = { scramble: scramble.join(' '), states };
}
if (!story) throw new Error('No story cube found');

const order = Object.keys(TESTS);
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
for (const name of order) console.log(name.padEnd(14), found[name].parts.map((p) => p.moves).join(' | '));
