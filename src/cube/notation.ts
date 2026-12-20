// Cube move notation: R U R' U' and friends.

/** One turn: some layers along an axis, by a number of quarter turns. */
export interface Turn {
  /** 0 = x (left-right), 1 = y (down-up), 2 = z (back-front). */
  axis: 0 | 1 | 2;
  /** Bit 0 = layer -1, bit 1 = middle layer, bit 2 = layer +1. */
  mask: number;
  /** Quarter turns, right-handed about the positive axis: 1, -1 or 2. */
  q: number;
}

interface Base {
  axis: 0 | 1 | 2;
  mask: number;
  dir: 1 | -1;
}

// A face letter means "turn that face clockwise as you look at it".
const BASES: Record<string, Base> = {
  R: { axis: 0, mask: 0b100, dir: -1 },
  L: { axis: 0, mask: 0b001, dir: 1 },
  M: { axis: 0, mask: 0b010, dir: 1 },
  x: { axis: 0, mask: 0b111, dir: -1 },
  r: { axis: 0, mask: 0b110, dir: -1 },
  l: { axis: 0, mask: 0b011, dir: 1 },
  U: { axis: 1, mask: 0b100, dir: -1 },
  D: { axis: 1, mask: 0b001, dir: 1 },
  E: { axis: 1, mask: 0b010, dir: 1 },
  y: { axis: 1, mask: 0b111, dir: -1 },
  u: { axis: 1, mask: 0b110, dir: -1 },
  d: { axis: 1, mask: 0b011, dir: 1 },
  F: { axis: 2, mask: 0b100, dir: -1 },
  B: { axis: 2, mask: 0b001, dir: 1 },
  S: { axis: 2, mask: 0b010, dir: -1 },
  z: { axis: 2, mask: 0b111, dir: -1 },
  f: { axis: 2, mask: 0b110, dir: -1 },
  b: { axis: 2, mask: 0b011, dir: 1 },
};

const MOVE_RE = /^([UDLRFBMESxyzudlrfb])(2'|2|')?$/;

export function parseMove(move: string): Turn {
  const m = MOVE_RE.exec(move);
  if (!m) throw new Error(`Unknown move "${move}"`);
  const base = BASES[m[1]];
  const suffix = m[2] ?? '';
  const q = suffix.startsWith('2') ? 2 : suffix === "'" ? -base.dir : base.dir;
  return { axis: base.axis, mask: base.mask, q };
}

/** Split "R U R' U'" into moves. Brackets and commas are ignored. */
export function parseAlg(alg: string | readonly string[]): string[] {
  if (typeof alg !== 'string') return [...alg];
  return alg
    .replace(/[()[\],]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function invertMove(move: string): string {
  if (move.endsWith('2') || move.endsWith("2'")) return move.replace("2'", '2');
  return move.endsWith("'") ? move.slice(0, -1) : `${move}'`;
}

export const invertAlg = (alg: string | readonly string[]): string[] => parseAlg(alg).reverse().map(invertMove);

/** The notation for a turn, e.g. { axis: 0, mask: 0b100, q: -1 } is "R". */
export function turnToMove(turn: Turn): string {
  const letter = Object.keys(BASES).find((k) => BASES[k].axis === turn.axis && BASES[k].mask === turn.mask);
  if (!letter) throw new Error('No notation for this turn');
  if (Math.abs(turn.q) === 2) return `${letter}2`;
  return turn.q === BASES[letter].dir ? letter : `${letter}'`;
}

export const isRotation = (move: string): boolean => /^[xyz]/.test(move);
export const isHalfTurn = (move: string): boolean => move.includes('2');

/** Repeat an algorithm n times. */
export const repeatAlg = (alg: string, n: number): string[] => Array.from({ length: n }, () => parseAlg(alg)).flat();
