// A small picture for every turn, so nobody has to learn letters first.
//
// Always the same idea: the gold part is what turns. It is drawn slid a little way
// in the direction it goes, with an arrow on it. The white part holds still.
// When everything is gold, the whole cube turns. "×2" means: two turns.

import type { ReactNode } from 'react';
import { isHalfTurn } from '../cube/notation';

const W = 14; // width of the moving layer
const SLIDE = 5;

const box = (x: number, y: number, w: number, h: number, className: string, turned?: string): ReactNode => (
  <rect className={className} x={x} y={y} width={w} height={h} rx="3.5" transform={turned && `rotate(${turned})`} />
);

const grid = (d: string): ReactNode => <path className="turn-grid" d={d} />;

/** The two barbs of an arrowhead whose tip is at (x, y), pointing along `angle`. */
function head(x: number, y: number, angle: number, size = 7.5): string {
  const barb = (turn: number) => `${(x + Math.cos(angle + turn) * size).toFixed(1)} ${(y + Math.sin(angle + turn) * size).toFixed(1)}`;
  return `M${barb(Math.PI * 0.77)}L${x.toFixed(1)} ${y.toFixed(1)}L${barb(-Math.PI * 0.77)}`;
}

const arrow = (x1: number, y1: number, x2: number, y2: number): ReactNode => (
  <path className="turn-arrow" d={`M${x1} ${y1}L${x2} ${y2}${head(x2, y2, Math.atan2(y2 - y1, x2 - x1))}`} />
);

/** Round and round, clockwise or not, like a steering wheel. */
function wheel(cx: number, cy: number, r: number, clockwise: boolean): ReactNode {
  const s = clockwise ? 1 : -1;
  const from = -Math.PI / 2 - s * Math.PI * 0.75;
  const to = -Math.PI / 2 + s * Math.PI * 0.5;
  const point = (a: number): [number, number] => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const [x0, y0] = point(from);
  const [x1, y1] = point(to);
  return <path className="turn-arrow" d={`M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 1 ${clockwise ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}${head(x1, y1, to + s * Math.PI * 0.44)}`} />;
}

/** A column at x that slides up or down. */
const column = (x: number, up: boolean): ReactNode => {
  const s = up ? -1 : 1;
  return (
    <>
      {box(x, 8 + s * SLIDE, W, 32, 'turn-gold')}
      {arrow(x + W / 2, 24 + s * -5, x + W / 2, 24 + s * 16)}
    </>
  );
};

/** A row at y, of some height, that slides left or right. */
const row = (y: number, left: boolean, height = W): ReactNode => {
  const s = left ? -1 : 1;
  return (
    <>
      {box(8 + s * SLIDE, y, 32, height, 'turn-gold')}
      {arrow(24 + s * -5, y + height / 2, 24 + s * 16, y + height / 2)}
    </>
  );
};

function drawing(face: string, back: boolean): ReactNode {
  switch (face) {
    case 'R':
      return (
        <>
          {box(7, 8, 34 - W, 32, 'turn-still')}
          {grid('M17 9.5V38.5M8.5 24H25.5')}
          {column(41 - W, !back)}
        </>
      );
    case 'L':
      return (
        <>
          {box(7 + W, 8, 34 - W, 32, 'turn-still')}
          {grid('M31 9.5V38.5M22.5 24H39.5')}
          {column(7, back)}
        </>
      );
    case 'U':
      return (
        <>
          {box(8, 7 + W, 32, 34 - W, 'turn-still')}
          {grid('M9.5 31H38.5M24 22.5V39.5')}
          {row(7, !back)}
        </>
      );
    case 'D':
      return (
        <>
          {box(8, 7, 32, 34 - W, 'turn-still')}
          {grid('M9.5 17H38.5M24 8.5V25.5')}
          {row(41 - W, back)}
        </>
      );
    case 'd': // everything under the top
      return (
        <>
          {box(8, 6, 32, 11, 'turn-still')}
          {grid('M24 7.5V15.5')}
          {row(17, back, 24)}
        </>
      );
    case 'F':
      return (
        <>
          {box(9, 9, 30, 30, 'turn-still')}
          {box(8.5, 8.5, 31, 31, 'turn-gold', `${back ? -16 : 16} 24 24`)}
          {wheel(24, 25, 8.2, !back)}
        </>
      );
    case 'B': // seen from the front, behind the cube
      return (
        <>
          {box(17, 5, 26, 26, 'turn-gold', `${back ? 14 : -14} 30 18`)}
          {wheel(32, 16, 7, back)}
          {box(5, 17, 26, 26, 'turn-still')}
          {grid('M18 18.5V41.5M6.5 30H29.5')}
        </>
      );
    case 'y':
      return (
        <>
          {box(13, 20, 22, 22, 'turn-gold')}
          {grid('M24 21.5V40.5M14.5 31H33.5')}
          <path className="turn-arrow" d={back ? `M7 14C13 6 34 6 41 13${head(41, 13, 0.85)}` : `M41 14C35 6 14 6 7 13${head(7, 13, Math.PI - 0.85)}`} />
        </>
      );
    case 'x': // tipped away from you, or toward you
      return (
        <>
          {box(6, 13, 22, 22, 'turn-gold')}
          {grid('M17 14.5V33.5M7.5 24H26.5')}
          <path className="turn-arrow" d={back ? `M34 7C42 13 42 34 35 41${head(35, 41, Math.PI / 2 + 0.72)}` : `M34 41C42 35 42 14 35 7${head(35, 7, -Math.PI / 2 - 0.72)}`} />
        </>
      );
    default: // z: rolled over to a side
      return (
        <>
          {box(9, 9, 30, 30, 'turn-gold', `${back ? -16 : 16} 24 24`)}
          {wheel(24, 25, 8.2, !back)}
        </>
      );
  }
}

export function TurnPicture({ move }: { move: string }): ReactNode {
  return (
    <span className="turn" aria-hidden="true">
      <svg viewBox="0 0 48 48">{drawing(move[0], move.endsWith("'"))}</svg>
      {isHalfTurn(move) && <b className="turn-twice">×2</b>}
    </span>
  );
}
