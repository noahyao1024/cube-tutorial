import { VECS, type Vec, vecIndex } from './rot';
import { type CubeState, FACE_VEC, type Face } from './state';

export type PieceKind = 'core' | 'center' | 'edge' | 'corner';

const KINDS: PieceKind[] = ['core', 'center', 'edge', 'corner'];

export const pieceKind = (i: number): PieceKind => {
  const v = VECS[i];
  return KINDS[Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2])];
};

/** Name of a cell or a piece from its home cell, e.g. "UFR", "DF", "U". */
export function cellName(v: Vec): string {
  return (v[1] > 0 ? 'U' : v[1] < 0 ? 'D' : '') + (v[2] > 0 ? 'F' : v[2] < 0 ? 'B' : '') + (v[0] > 0 ? 'R' : v[0] < 0 ? 'L' : '');
}

export function cellFromName(name: string): Vec {
  const v: [number, number, number] = [0, 0, 0];
  for (const ch of name) {
    const f = FACE_VEC[ch as Face];
    if (!f) throw new Error(`Bad piece name "${name}"`);
    v[0] += f[0];
    v[1] += f[1];
    v[2] += f[2];
  }
  return v;
}

export const pieceName = (i: number): string => cellName(VECS[i]);
export const pieceIndex = (name: string): number => vecIndex(cellFromName(name));

export const ALL_PIECES: readonly number[] = VECS.map((_, i) => i).filter((i) => pieceKind(i) !== 'core');
export const CENTERS = ALL_PIECES.filter((i) => pieceKind(i) === 'center');
export const EDGES = ALL_PIECES.filter((i) => pieceKind(i) === 'edge');
export const CORNERS = ALL_PIECES.filter((i) => pieceKind(i) === 'corner');

const AXIS_OF: Record<Face, [number, number]> = { U: [1, 1], D: [1, -1], R: [0, 1], L: [0, -1], F: [2, 1], B: [2, -1] };

/** Pieces whose home is in the layer of a face. */
export const homeLayer = (face: Face): number[] => ALL_PIECES.filter((i) => VECS[i][AXIS_OF[face][0]] === AXIS_OF[face][1]);

/**
 * Turn piece references into cubie indexes.
 *   "DF"        the piece whose home is DF
 *   "@UF"       whatever piece sits in cell UF right now
 *   "centers" | "edges" | "corners" | "all"
 *   "layer:D"   every piece whose home is in the D layer
 */
export function resolvePieces(refs: readonly string[] | undefined, state: CubeState): number[] {
  if (!refs) return [];
  const out = new Set<number>();
  for (const ref of refs) {
    if (ref === 'all') ALL_PIECES.forEach((i) => out.add(i));
    else if (ref === 'centers') CENTERS.forEach((i) => out.add(i));
    else if (ref === 'edges') EDGES.forEach((i) => out.add(i));
    else if (ref === 'corners') CORNERS.forEach((i) => out.add(i));
    else if (ref.startsWith('layer:')) homeLayer(ref.slice(6) as Face).forEach((i) => out.add(i));
    else if (ref.startsWith('@')) out.add(state.cubieAt(cellFromName(ref.slice(1))));
    else out.add(pieceIndex(ref));
  }
  return [...out];
}
