// Scenes built from the generated examples, shared by the lessons and the "Fix my cube" guide.
import { parseAlg } from '../../cube/notation';
import { cellFromName, pieceName, resolvePieces } from '../../cube/pieces';
import { ALG } from '../../cube/solver';
import { type CubeState, FACE_VEC } from '../../cube/state';
import { sceneStart } from '../scene';
import type { ViewName } from '../../view/Stage';
import type { AlgPart, Scene } from '../types';
import { CASES, type DemoCase, STORY } from './cases';

export type CaseName = keyof typeof CASES;

// ---------------------------------------------------------------------------
// Copying an example onto a real cube
//
// Some moves in an example are a fixed trick (the Righty Move is always the same four turns).
// Others only fit this one example: "turn the top until…" is one turn here, but another turn
// or none at all on another cube. Someone copying the example onto their own cube must be told
// what to look for, not to copy those turns.

/** Steps whose moves depend on the learner's own cube. Every solver step title is either here or a fixed trick. */
export const ADJUST_TITLES: ReadonlySet<string> = new Set([
  'Tall center on top',
  'Make room',
  'Tile to the front',
  'Flat face to you',
  'Next tile',
  'Line it up',
  'Stuck corner to the front right',
  'Corner to the front right',
  'Find a free spot',
  'Corner to you',
  'Stuck edge to the front right',
  'Edge to you',
  'Turn the top',
  'Find the smooth arms',
  'Hold it this way',
  'Next corner',
  'Line up the top',
  'Smooth corner to the front right',
]);

/** Steps that are always the same turns: copy every one. */
export const FIXED_TITLES: ReadonlySet<string> = new Set([
  'Lift the tile',
  'Tip it over',
  'Flip it up',
  'Send it down',
  'Pop it out',
  'Righty Move',
  'Lefty Move',
  'Send it right',
  'Send it left',
  'Cross Trick',
  'Arm Swap',
  'Down Move',
  'Corner Swap',
]);

/** The tricks worth knowing by heart. Longer ones are made of these: "Send it right" is one turn, a Righty Move, the whole cube, a Lefty Move. */
export const TRICKS: Readonly<Record<string, string>> = {
  'Righty Move': ALG.righty,
  'Lefty Move': ALG.lefty,
  'Down Move': ALG.twist,
  'Arm Swap': ALG.swapEdges,
  'Corner Swap': ALG.swapCorners,
};

/** Cut a row of moves into the tricks it is made of, longest first, and the turns in between. */
function inTricks(moves: string, title: string, hint?: string): AlgPart[] {
  const list = parseAlg(moves);
  const tricks = Object.entries(TRICKS)
    .map(([name, alg]) => ({ name, alg: parseAlg(alg) }))
    .sort((a, b) => b.alg.length - a.alg.length);
  const parts: AlgPart[] = [];
  for (let i = 0; i < list.length; ) {
    const trick = tricks.find((t) => t.alg.every((m, k) => list[i + k] === m));
    const before = parts[parts.length - 1];
    if (!trick) {
      parts.push({ label: title.replace(/ ×\d+$/, ''), moves: list[i], hint });
      i++;
    } else {
      const { name, alg } = trick;
      if (before?.trick && before.label === name) {
        before.moves += ` ${alg.join(' ')}`;
        before.times = (before.times ?? 1) + 1;
      } else parts.push({ label: name, moves: alg.join(' '), hint, trick: true });
      i += alg.length;
    }
  }
  return parts;
}

/** The parts of a generated example, ready to watch or to copy. */
export function partsOf(parts: DemoCase['parts']): AlgPart[] {
  return parts.flatMap((p): AlgPart[] => (ADJUST_TITLES.has(p.title) ? [{ label: p.title, moves: p.moves, hint: p.text, adjust: true }] : inTricks(p.moves, p.title, p.text)));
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

/** The cube when the "turn until" steps a scene starts with are done. */
function whenLinedUp(scene: Scene): CubeState {
  const s = sceneStart(scene);
  if (typeof scene.alg === 'string') return s;
  for (const part of scene.alg ?? []) {
    if (!part.adjust) break;
    s.apply(part.moves);
  }
  return s;
}

/**
 * Light up a piece and the center it gets lined up with: the one in front once the "turn until" steps are done.
 * A small picture asks where the piece is, so there the center in front stays gold.
 */
export function withCenter(scene: Scene, side: 'F' | 'R' | 'L' = 'F'): Scene {
  const lit = { ...scene, glow: [...(scene.glow ?? []), whenLinedUp(scene).centerColor(FACE_VEC[side])] };
  return side === 'F' ? { ...lit, poster: { glow: scene.glow, ...scene.poster } } : lit;
}

/** Light up whatever sits in `cell` once the "turn until" steps are done. */
export function glowAt(scene: Scene, ...cells: string[]): Scene {
  const s = whenLinedUp(scene);
  return { ...scene, glow: cells.map((cell) => pieceName(s.cubieAt(cellFromName(cell)))) };
}

/** What a small picture of a scene shows: its pieces where they are once the "turn until" steps are done, or as `poster` says. */
export function posterOf(scene: Scene): { state: CubeState; glow: number[]; view: ViewName } {
  const start = sceneStart(scene);
  const { poster } = scene;
  return { state: poster?.start ? start : whenLinedUp(scene), glow: resolvePieces(poster?.glow ?? scene.glow, start), view: poster?.view ?? scene.view ?? 'home' };
}

/** Change what a scene's last part says or asks. */
export function lastPart(scene: Scene, extra: Partial<AlgPart>): Scene {
  const parts = scene.alg as AlgPart[];
  return { ...scene, alg: parts.map((part, i) => (i === parts.length - 1 ? { ...part, ...extra } : part)) };
}

// Questions about the learner's own cube, asked after a trick.
export const CORNER_IN = 'Slide a finger over your corner, on both sides. Is it smooth?';
export const EDGE_IN = 'Slide a finger over your edge, on both sides. Is it smooth?';
export const CORNER_FLAT = 'Is the corner at the front right flat now?';
export const ALL_SMOOTH = 'Is the whole cube smooth now?';

export const WILD = "R U' F2 L D' R' B U2 F' L2";

export const THIN_TILES = ['DF', 'DR', 'DB', 'DL'];
export const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'];
export const MID_EDGES = ['FR', 'FL', 'BR', 'BL'];
export const TOP_EDGES = ['UF', 'UR', 'UB', 'UL'];
export const TOP_CORNERS = ['UFR', 'UFL', 'UBR', 'UBL'];
export const BOTTOM = ['D', ...THIN_TILES, ...THIN_CORNERS];
export const SIDES = ['F', 'R', 'B', 'L'];

/** For an example that goes on where the page before it stopped. */
export const KEEP = 'Keep your cube just the way it is.';
