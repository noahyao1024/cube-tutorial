import { parseAlg } from '../cube/notation';
import { CubeState } from '../cube/state';
import type { Scene } from './types';

/** The position a scene starts from. */
export function sceneStart(scene: Scene | undefined): CubeState {
  const state = scene?.state ? CubeState.parse(scene.state) : CubeState.solved();
  if (scene?.setup) state.apply(scene.setup);
  return state;
}

export interface MoveGroup {
  label?: string;
  moves: string[];
  hint?: string;
  adjust?: boolean;
  until?: string;
}

/** A scene's moves, in labeled groups. */
export function sceneMoves(scene: Scene | undefined): MoveGroup[] {
  if (!scene?.alg) return [];
  if (typeof scene.alg === 'string') return [{ moves: parseAlg(scene.alg) }];
  return scene.alg
    .map((part) => ({ label: part.label, moves: parseAlg(part.moves), hint: part.hint, adjust: part.adjust, until: part.until }))
    .filter((g) => g.moves.length > 0);
}
