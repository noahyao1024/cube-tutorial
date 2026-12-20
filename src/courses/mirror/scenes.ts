// Scenes built from the generated examples, shared by the lessons and the "Fix my cube" guide.
import type { AlgPart, Scene } from '../types';
import { CASES, STORY } from './cases';

export type CaseName = keyof typeof CASES;

/** A scene from a generated example: start `skip` parts in, play the next `count` parts. */
export function demo(name: CaseName, skip = 0, count = 1, extra: Partial<Scene> = {}): Scene {
  const c = CASES[name];
  return {
    state: c.state,
    setup: c.parts
      .slice(0, skip)
      .map((p) => p.moves)
      .join(' '),
    alg: c.parts.slice(skip, skip + count).map((p): AlgPart => ({ label: p.title, moves: p.moves })),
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
