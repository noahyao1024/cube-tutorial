// Scenes built from the generated examples, shared by the lessons and the "Fix my cube" guide.
import { parseAlg } from '../../cube/notation';
import type { AlgPart, Scene } from '../types';
import { CASES, type DemoCase, STORY } from './cases';

export type CaseName = keyof typeof CASES;

// ---------------------------------------------------------------------------
// Copying an example onto a real cube
//
// Some moves in an example are a fixed trick (the Righty Move is always R U R' U').
// Others only fit this one example: "turn the top until the corner sits above its
// home" is U here, but U' or nothing on another cube. Someone copying the example
// onto their own cube must be told what to look for, not to copy those turns.

/** Steps whose moves depend on the learner's own cube. Every solver step title is either here or a fixed trick. */
export const ADJUST_TITLES: ReadonlySet<string> = new Set([
  'Roof on top',
  'Make room',
  'Lift the tile',
  'Flip it up',
  'Tip it over',
  'Match the side',
  'Send it down',
  "Face the corner's home",
  'Face the stuck corner',
  'Park it above',
  'Face the stuck edge',
  'Face its center',
  'Line it up',
  'Turn the roof',
  'Count the matches',
  'Hold it right',
  'Find the corner that is home',
  'Next corner',
  'Last turn',
]);

/** Steps that are a fixed trick: copy every turn. */
export const FIXED_TITLES: ReadonlySet<string> = new Set([
  'Pop it out',
  'Righty Move',
  'Send it right',
  'Send it left',
  'Dot to corner',
  'Corner to line',
  'Line to cross',
  'Swap two edges',
  'Shuffle three corners',
  'Down Move',
]);

export const CORNER_FLAT = 'Is the corner sitting flat in the floor now?';
export const TWIST_FLAT = 'Is the front-right corner lying flat on top now?';
export const CORNERS_HOME = 'Are all four roof corners home now? Twisted is fine.';

/**
 * Tricks done "until": one round at a time, then a question about the learner's own cube.
 * The Down Move is checked after every two goes, because one go never makes a corner flat.
 */
const ROUNDS: Record<string, { label: string; reps: number; until: string }> = {
  'Righty Move': { label: 'Righty Move', reps: 1, until: CORNER_FLAT },
  'Down Move': { label: 'Down Move ×2', reps: 2, until: TWIST_FLAT },
};

/**
 * How to hold your own cube before copying an example. Without one of these the learner is told to hold
 * the piece "in the same spot" as the glowing one, which is wrong whenever the example's spot is chance.
 */
export const HOLD = {
  anyWall: 'Hold your cube with the thick center on top. Any wall can face you.',
  standingTile: 'Hold your cube with the thick center on top and the standing tile at the front. It can be on the floor or on the roof.',
  standingCorner: 'Hold your cube with the thick center on top. Find a thin corner on the roof that stands up, like the glowing corner.',
  openSpot: 'Turn the top until your corner is above a floor spot that is not done yet. Then turn the whole cube until that spot is at the front-right.',
  levelEdge: 'Turn the whole cube until your edge is at the front, level with the center below it.',
  twoLevelEdges: 'Turn the whole cube so the two matching edges are at the back and the right.',
  homeCorner: 'One corner is already in its own spot. Turn the whole cube so it is at the front-right.',
  twistedCorner: 'Turn the whole cube until a twisted corner is at the front-right of the roof.',
  keep: 'Keep holding your cube the same way as before. Do not turn the whole cube!',
} as const;

/** Shuffling the corners with one already home: maybe once more. Without a home corner it is done once, then you look again. */
const SHUFFLE_WITH_HOME = 'The front-right corner stays. The other three trade places.';

/** The parts of a generated example, ready to watch or to copy. */
export function partsOf(parts: DemoCase['parts']): AlgPart[] {
  return parts.flatMap((p): AlgPart[] => {
    const many = /^(.*) ×(\d+)$/.exec(p.title);
    const name = many ? many[1] : p.title;
    const rounds = ROUNDS[name];
    const times = many ? Number(many[2]) : 1;
    // A count that does not make whole rounds (never made by the solver) is kept as one part, so no move is lost.
    if (rounds && times % rounds.reps === 0) {
      const moves = parseAlg(p.moves);
      const count = times / rounds.reps;
      const size = moves.length / count;
      return Array.from({ length: count }, (_, k) => ({
        label: rounds.label,
        moves: moves.slice(k * size, (k + 1) * size).join(' '),
        hint: p.text,
        until: rounds.until,
      }));
    }
    const part: AlgPart = { label: p.title, moves: p.moves, hint: p.text };
    if (ADJUST_TITLES.has(p.title)) part.adjust = true;
    if (p.text === SHUFFLE_WITH_HOME) part.until = CORNERS_HOME;
    return [part];
  });
}

/** A scene from a generated example: start `skip` parts in, play the next `count` parts. */
export function demo(name: CaseName, skip = 0, count = 1, extra: Partial<Scene> = {}): Scene {
  const c = CASES[name];
  return {
    state: c.state,
    setup: c.parts
      .slice(0, skip)
      .map((p) => p.moves)
      .join(' '),
    alg: partsOf(c.parts.slice(skip, skip + count)),
    glow: c.pieces,
    ...extra,
  };
}

/** The position after an example has been played to the end. */
export const after = (name: CaseName, extra: Partial<Scene> = {}): Scene => ({
  state: CASES[name].state,
  setup: CASES[name].parts.map((p) => p.moves).join(' '),
  ...extra,
});

export const story = (level: number, extra: Partial<Scene> = {}): Scene => ({ state: STORY.states[level], ...extra });

export const WILD = "R U' F2 L D' R' B U2 F' L2";

export const THIN_TILES = ['DF', 'DR', 'DB', 'DL'];
export const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'];
export const MID_EDGES = ['FR', 'FL', 'BR', 'BL'];
export const ROOF_EDGES = ['UF', 'UR', 'UB', 'UL'];
export const ROOF_CORNERS = ['UFR', 'UFL', 'UBR', 'UBL'];
export const FLOOR = ['D', ...THIN_TILES, ...THIN_CORNERS];
export const WALLS = ['F', 'R', 'B', 'L'];

export const RIGHTY: AlgPart = { label: 'Righty Move', moves: "R U R' U'" };

/**
 * A thin corner that stands up on the roof, all the way home on any cube: find its home by leveling,
 * bring it to the front-right, drop it in. In the generated example its home is at the front-right already,
 * which would leave out a turn that three cubes in four need.
 */
export const standingCornerScene = (): Scene =>
  demo('cornerPark', 0, 2, {
    setup: "U y' U",
    alg: [
      { ...partsOf(CASES.cornerPark.parts)[0], moves: "U'" },
      { label: 'Turn the cube', moves: 'y', hint: 'Turn the whole cube until that corner is at the front-right.', adjust: true },
      partsOf(CASES.cornerPark.parts)[1],
    ],
    glow: ['DFR', 'F'], // and the center it has to be level with
    hold: HOLD.standingCorner,
  });

/** The two halves of "send it right" and "send it left". */
export const SEND_RIGHT: AlgPart[] = [
  { label: 'Away and up', moves: "U R U' R'" },
  { label: 'Tuck it in', moves: "U' F' U F" },
];
export const SEND_LEFT: AlgPart[] = [
  { label: 'Away and up', moves: "U' L' U L" },
  { label: 'Tuck it in', moves: "U F U' F'" },
];

/** F, the Righty Move, F': the roof-cross trick. */
export const ROOF_TRICK: AlgPart[] = [{ moves: 'F' }, RIGHTY, { moves: "F'" }];
