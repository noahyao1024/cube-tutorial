// The shape of a real mirror cube, in millimeters.
//
// Inside, it is an ordinary 3x3x3. The trick is that the cuts are off-center:
// the middle block is a 19 mm cube, and the layer on each of the six sides has
// its own thickness. Six sizes do the job that six colors do on a normal cube.

import type { Face } from '../cube/state';

export const CORE = 19;
export const HALF = CORE / 2;

/** Thickness of the layer on each side. Opposite sides always add up to 38. */
export const THICKNESS: Record<Face, number> = { D: 9, L: 13, B: 17, F: 21, R: 25, U: 29 };

/** The six sides from thinnest to thickest. */
export const SIZE_ORDER: readonly Face[] = ['D', 'L', 'B', 'F', 'R', 'U'];

const NEGATIVE: readonly Face[] = ['L', 'D', 'B'];
const POSITIVE: readonly Face[] = ['R', 'U', 'F'];

/** Where a layer starts and ends along an axis (0 = x, 1 = y, 2 = z). */
export function layerRange(axis: number, layer: number): [number, number] {
  if (layer === 0) return [-HALF, HALF];
  return layer < 0 ? [-HALF - THICKNESS[NEGATIVE[axis]], -HALF] : [HALF, HALF + THICKNESS[POSITIVE[axis]]];
}

/** The farthest any piece can reach from the center, however the cube is scrambled. */
export const REACH = Math.hypot(HALF + THICKNESS.U, HALF + THICKNESS.R, HALF + THICKNESS.F);

export type ViewName = 'home' | 'left' | 'top' | 'low' | 'below' | 'front' | 'side';

/** Camera angles: [turn around the cube, tilt down from straight above], in degrees. */
export const VIEWS: Record<ViewName, [number, number]> = {
  home: [33, 62],
  left: [-33, 62],
  top: [24, 30],
  low: [33, 104],
  below: [33, 126],
  front: [14, 74],
  side: [58, 66],
};

export type Skin = 'gold' | 'silver' | 'xray';

/**
 * "X-ray" colors: each size shown as a color, laid out like a normal cube
 * that is held yellow side up (thick = yellow roof, thin = white floor).
 */
export const XRAY: Record<Face, { hex: number; css: string; name: string }> = {
  D: { hex: 0xf4f4ee, css: '#f4f4ee', name: 'white' },
  L: { hex: 0xe5363b, css: '#e5363b', name: 'red' },
  B: { hex: 0x2b66e8, css: '#2b66e8', name: 'blue' },
  F: { hex: 0x1fae5d, css: '#1fae5d', name: 'green' },
  R: { hex: 0xff8a1c, css: '#ff8a1c', name: 'orange' },
  U: { hex: 0xffd417, css: '#ffd417', name: 'yellow' },
};
