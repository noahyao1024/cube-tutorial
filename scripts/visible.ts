// How much of a piece the camera sees. A picture is only as good as the piece it is about:
// on a mixed mirror cube, a thin piece easily hides behind the tall ones next to it.

import { ROT_MATS, VECS } from '../src/cube/rot';
import type { CubeState } from '../src/cube/state';
import { VIEWS, type ViewName, layerRange } from '../src/view/mirror';

type Point = [number, number, number];
interface Box {
  lo: Point;
  hi: Point;
}

/** Every piece as a box, in millimeters, on a solved cube. */
const HOME: Box[] = VECS.map((cell) => {
  const ranges = [0, 1, 2].map((axis) => layerRange(axis, cell[axis]));
  return { lo: ranges.map((r) => r[0]) as Point, hi: ranges.map((r) => r[1]) as Point };
});

function boxesOf(state: CubeState): Box[] {
  return HOME.map(({ lo, hi }, i) => {
    const m = ROT_MATS[state.rot[i]];
    const turn = (p: Point): Point => [0, 3, 6].map((row) => m[row] * p[0] + m[row + 1] * p[1] + m[row + 2] * p[2]) as Point;
    const a = turn(lo);
    const b = turn(hi);
    return { lo: a.map((n, k) => Math.min(n, b[k])) as Point, hi: a.map((n, k) => Math.max(n, b[k])) as Point };
  });
}

/** The direction from the cube to the camera. */
function toCamera(view: ViewName): Point {
  const [around, tilt] = VIEWS[view].map((deg) => (deg * Math.PI) / 180);
  return [Math.sin(tilt) * Math.sin(around), Math.cos(tilt), Math.sin(tilt) * Math.cos(around)];
}

/** Does a line from `p` in direction `d` run into the box? */
function blocks({ lo, hi }: Box, p: Point, d: Point): boolean {
  let from = 0;
  let to = Infinity;
  for (let k = 0; k < 3; k++) {
    const a = (lo[k] - p[k]) / d[k];
    const b = (hi[k] - p[k]) / d[k];
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  return to - from > 1e-6;
}

const GRID = 7;

/**
 * The share of a piece that shows, from 0 to 1: what the camera sees of it, out of what it would see with nothing
 * in the way. With `side`, only the face that points that way counts.
 */
export function shown(state: CubeState, piece: number, view: ViewName, side?: readonly number[]): number {
  const boxes = boxesOf(state);
  const d = toCamera(view);
  const { lo, hi } = boxes[piece];
  const others = boxes.filter((_, i) => i !== piece);
  let all = 0;
  let seen = 0;
  for (let axis = 0; axis < 3; axis++) {
    if (side && Math.sign(d[axis]) !== side[axis]) continue;
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    const weight = (Math.abs(d[axis]) * (hi[u] - lo[u]) * (hi[v] - lo[v])) / GRID ** 2;
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const p: Point = [0, 0, 0];
        p[axis] = d[axis] > 0 ? hi[axis] : lo[axis];
        p[u] = lo[u] + ((i + 0.5) / GRID) * (hi[u] - lo[u]);
        p[v] = lo[v] + ((j + 0.5) / GRID) * (hi[v] - lo[v]);
        all += weight;
        if (!others.some((box) => blocks(box, p, d))) seen += weight;
      }
    }
  }
  return all ? seen / all : 0;
}
