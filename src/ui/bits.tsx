import { type ReactNode, useEffect, useRef } from 'react';
import { cellName } from '../cube/pieces';
import { chantOf, moveWordsIn, phrase, useLang, useT } from '../i18n';
import type { MoveGroup } from '../courses/scene';
import type { StepPicture } from '../courses/types';
import { SIZE_ORDER, THICKNESS, XRAY } from '../view/mirror';
import { reducedMotion, settings, useStore } from '../lib/store';
import { TurnPicture } from './turn';

export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ');

// ---------------------------------------------------------------------------
// Logo: six bars, one for each layer size of a mirror cube.

export function SizeBars({ height = 28 }: { height?: number }) {
  const unit = height / THICKNESS.U;
  const w = height * 0.2;
  return (
    <svg width={(w + 2.5) * 6} height={height + 3} viewBox={`0 0 ${(w + 2.5) * 6} ${height + 3}`} aria-hidden="true">
      {SIZE_ORDER.map((face, i) => {
        const h = THICKNESS[face] * unit;
        return <rect key={face} x={1.2 + i * (w + 2.5)} y={height + 1.5 - h} width={w} height={h} rx={1.6} fill="var(--gold)" stroke="var(--ink)" strokeWidth="1.8" />;
      })}
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <SizeBars />
      <span className="logo-word">
        Cube <b>Lab</b>
      </span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Mira, the helper: a small mirror cube with a face.

export function Mira({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="4" y="5" width="40" height="40" rx="9" fill="var(--gold)" stroke="var(--ink)" strokeWidth="3" />
      <path d="M17 6.5v37M5.5 31h37" stroke="var(--gold-deep)" strokeWidth="2" />
      <path d="M9 12.5c3-3 7-4 11-4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity=".85" />
      <circle cx="22" cy="23" r="3.2" fill="var(--ink)" />
      <circle cx="35" cy="23" r="3.2" fill="var(--ink)" />
      <circle cx="23" cy="22" r="1" fill="#fff" />
      <circle cx="36" cy="22" r="1" fill="#fff" />
      <path d="M24 31.5c2.5 3 6.5 3 9 0" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Note({ children }: { children: ReactNode }) {
  const t = useT();
  return (
    <aside className="note">
      <Mira size={40} />
      <p>
        <b>{t('Mira says', '米拉说')}</b>
        {children}
      </p>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Turns, as pictures

export type CapState = 'idle' | 'next' | 'now' | 'done';

interface CapProps {
  move: string;
  state?: CapState;
  size?: 'small' | 'big';
  /** Write the short word under it: up, left, down, right. */
  word?: boolean;
  onClick?: () => void;
}

/** The letter cubers write for a turn, with its little marks. */
function Letter({ move }: { move: string }) {
  return (
    <small className="cap-letter">
      {move[0]}
      {move.includes('2') ? '2' : move.endsWith("'") ? '′' : ''}
    </small>
  );
}

/** The picture of one turn. The letter shows too, for those who switched the letters on. */
export function Cap({ move, state = 'idle', size, word, onClick }: CapProps) {
  const { lang, letters } = useStore(settings);
  const words = moveWordsIn(move, lang);
  const className = cx('cap', size && `cap-${size}`, state !== 'idle' && `cap-${state}`);
  const face = (
    <>
      <TurnPicture move={move} />
      {letters && <Letter move={move} />}
      {word && <span className="cap-word">{chantOf([move], lang)}</span>}
    </>
  );
  if (onClick)
    return (
      <button type="button" className={className} onClick={onClick} aria-label={words} title={words}>
        {face}
      </button>
    );
  return (
    <span className={className} title={words}>
      {face}
      {!word && <span className="sr-only">{words}</span>}
    </span>
  );
}

/** A row of turns in named groups that fills in as they are made. */
export function AlgStrip({ groups, index, active = -1, onPick }: { groups: MoveGroup[]; index: number; active?: number; onPick?: (count: number) => void }) {
  const lang = useLang();
  let n = 0;
  return (
    <div className="alg" role="list" aria-label={lang === 'zh' ? '转法' : 'Turns'}>
      {groups.map((group, g) => (
        <div className={cx('alg-group', group.label && 'alg-group-named')} key={g} role="listitem">
          <div className="alg-caps">
            {group.moves.map((move) => {
              const at = n++;
              const state: CapState = at === active ? 'now' : at < index ? 'done' : at === index && active < 0 ? 'next' : 'idle';
              return <Cap key={at} move={move} state={state} onClick={onPick ? () => onPick(at) : undefined} />;
            })}
          </div>
          {group.label && <span className="alg-label">{phrase(group.label, lang)}</span>}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The six sizes, as a ruler

export function SizeRuler({ xray }: { xray: boolean }) {
  const t = useT();
  return (
    <figure className="ruler">
      <div className="ruler-bars">
        {SIZE_ORDER.map((face) => (
          <div className="ruler-bar" key={face}>
            <span style={{ height: THICKNESS[face] * 2.6, background: xray ? XRAY[face].css : undefined }} />
            <b>{THICKNESS[face]}</b>
          </div>
        ))}
      </div>
      <figcaption>
        <span>{t('bottom', '底层')}</span>
        <span>{t('thickness in millimeters', '厚度（毫米）')}</span>
        <span>{t('top', '顶层')}</span>
      </figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// "Smooth": seen from the side, a piece and the center below it line up, or make a bump

function SmoothPair({ smooth }: { smooth: boolean }) {
  const shift = smooth ? 0 : 13;
  return (
    <svg viewBox="0 0 120 104" width="120" height="104" aria-hidden="true">
      <rect x={22 + shift} y="8" width="62" height="40" rx="5" fill="var(--gold)" stroke="var(--ink)" strokeWidth="3" />
      <rect x="22" y="52" width="62" height="40" rx="5" fill="var(--gold-pale)" stroke="var(--ink)" strokeWidth="3" />
      {smooth ? (
        <path d="M90 2v96" stroke="var(--good)" strokeWidth="3" strokeDasharray="6 5" />
      ) : (
        <path d={`M${84 + shift} 50h${-shift}`} stroke="var(--marker)" strokeWidth="5" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** Two little side views: a piece that is smooth with the center below it, and one that makes a bump. */
export function SmoothFigure() {
  const t = useT();
  return (
    <figure className="smooth">
      <div className="smooth-pair smooth-yes">
        <SmoothPair smooth />
        <figcaption>
          <b>{t('Smooth', '平')}</b> {t('Your finger slides straight down', '手指可以一直滑下去')}
        </figcaption>
      </div>
      <div className="smooth-pair smooth-no">
        <SmoothPair smooth={false} />
        <figcaption>
          <b>{t('Not smooth', '不平')}</b> {t('Your finger feels a bump', '手指会摸到台阶')}
        </figcaption>
      </div>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Step picture: a small drawing of the mirror cube with some pieces filled in

const CUTS = {
  x: [0, 13, 32, 57],
  y: [0, 9, 28, 57],
  z: [0, 17, 36, 57],
};
const COS = Math.cos(Math.PI / 6);
const iso = (x: number, y: number, z: number): [number, number] => [(x - z) * COS, (x + z) * 0.5 - y];

interface Tile {
  key: string;
  face: 'U' | 'F' | 'R';
  piece: string;
  points: [number, number][];
}

function tiles(cuts: typeof CUTS): Tile[] {
  const out: Tile[] = [];
  const top = cuts.y[3];
  const front = cuts.z[3];
  const right = cuts.x[3];
  for (let a = 0; a < 3; a++) {
    for (let b = 0; b < 3; b++) {
      const [x0, x1] = [cuts.x[a], cuts.x[a + 1]];
      const [z0, z1] = [cuts.z[b], cuts.z[b + 1]];
      out.push({ key: `U${a}${b}`, face: 'U', piece: cellName([a - 1, 1, b - 1]), points: [iso(x0, top, z0), iso(x1, top, z0), iso(x1, top, z1), iso(x0, top, z1)] });
      const [y0, y1] = [cuts.y[b], cuts.y[b + 1]];
      out.push({ key: `F${a}${b}`, face: 'F', piece: cellName([a - 1, b - 1, 1]), points: [iso(x0, y1, front), iso(x1, y1, front), iso(x1, y0, front), iso(x0, y0, front)] });
      const [w0, w1] = [cuts.z[a], cuts.z[a + 1]];
      out.push({ key: `R${a}${b}`, face: 'R', piece: cellName([1, b - 1, a - 1]), points: [iso(right, y1, w1), iso(right, y1, w0), iso(right, y0, w0), iso(right, y0, w1)] });
    }
  }
  return out;
}

const MIRROR_TILES = tiles(CUTS);

const inset = (points: [number, number][], by: number): string => {
  const cx0 = points.reduce((s, p) => s + p[0], 0) / 4;
  const cy0 = points.reduce((s, p) => s + p[1], 0) / 4;
  return points
    .map(([x, y]) => {
      const d = Math.hypot(x - cx0, y - cy0) || 1;
      return `${(x - ((x - cx0) / d) * by).toFixed(1)},${(y - ((y - cy0) / d) * by).toFixed(1)}`;
    })
    .join(' ');
};

const SHADE = { U: 0, F: 0.07, R: 0.16 };

/** Which pieces are done (pale), which belong to this step (gold), drawn on a mirror cube. */
export function StepCube({ picture, size = 88, all }: { picture?: StepPicture; size?: number; all?: boolean }) {
  const done = new Set(picture?.done);
  const hot = new Set(picture?.hot);
  const style = picture?.style ?? 'fill';
  const hull = [iso(0, 57, 0), iso(57, 57, 0), iso(57, 0, 0), iso(57, 0, 57), iso(0, 0, 57), iso(0, 57, 57)];
  return (
    <svg className="stepcube" width={size} height={size * 1.12} viewBox="-53 -60 106 120" aria-hidden="true">
      <polygon points={hull.map((p) => p.join(',')).join(' ')} fill="var(--ink)" stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" />
      {MIRROR_TILES.map((t) => {
        const isHot = all || (hot.has(t.piece) && (style !== 'top' || t.face === 'U'));
        const isDone = done.has(t.piece) || (hot.has(t.piece) && style === 'top' && done.has('F'));
        const ring = isHot && style === 'ring';
        const fill = isHot && !ring ? 'var(--gold)' : isDone ? 'var(--gold-pale)' : '#fff';
        return (
          <g key={t.key}>
            <polygon points={inset(t.points, 1.7)} fill={fill} stroke={ring ? 'var(--gold-deep)' : 'none'} strokeWidth={ring ? 3.2 : 0} strokeLinejoin="round" />
            <polygon points={inset(t.points, 1.7)} fill="#0a1440" opacity={SHADE[t.face]} />
          </g>
        );
      })}
    </svg>
  );
}

/** A cube that is still only a plan: white lines, nothing filled in. */
export function PlanCube({ n, size = 88 }: { n: number; size?: number }) {
  const step = 57 / n;
  const cuts = Array.from({ length: n + 1 }, (_, i) => i * step);
  const lines: string[] = [];
  for (const c of cuts) {
    lines.push(`M${iso(c, 57, 0)}L${iso(c, 57, 57)}L${iso(c, 0, 57)}`);
    lines.push(`M${iso(0, 57, c)}L${iso(57, 57, c)}L${iso(57, 0, c)}`);
    lines.push(`M${iso(0, c, 57)}L${iso(57, c, 57)}L${iso(57, c, 0)}`);
  }
  return (
    <svg className="plancube" width={size} height={size * 1.12} viewBox="-53 -60 106 120" aria-hidden="true">
      <path d={lines.join('')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray="5 3.5" />
    </svg>
  );
}

export function PlanPyramid({ size = 88 }: { size?: number }) {
  const a: [number, number] = [0, -50];
  const b: [number, number] = [-48, 40];
  const c: [number, number] = [14, 52];
  const d: [number, number] = [48, 26];
  const mix = (p: [number, number], q: [number, number], t: number) => `${p[0] + (q[0] - p[0]) * t},${p[1] + (q[1] - p[1]) * t}`;
  const lines = [`M${a}L${b}L${c}Z`, `M${a}L${c}L${d}Z`];
  for (const t of [1 / 3, 2 / 3]) {
    lines.push(`M${mix(a, b, t)}L${mix(a, c, t)}L${mix(a, d, t)}`);
    lines.push(`M${mix(b, a, t)}L${mix(b, c, t)}`, `M${mix(c, a, t)}L${mix(c, b, t)}`);
    lines.push(`M${mix(c, a, t)}L${mix(c, d, t)}`, `M${mix(d, a, t)}L${mix(d, c, t)}`);
  }
  return (
    <svg className="plancube" width={size} height={size * 1.12} viewBox="-53 -60 106 120" aria-hidden="true">
      <path d={lines.join('')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray="5 3.5" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Confetti: a burst of little blocks

export function Confetti({ burst }: { burst: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || burst === 0 || reducedMotion()) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const colors = ['#ffc53a', '#1d46c9', '#ff3d6e', '#ffffff', '#101a3a'];
    const bits = Array.from({ length: 130 }, (_, i) => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3,
      y: h * 0.42,
      vx: (Math.random() - 0.5) * 15,
      vy: -Math.random() * 15 - 4,
      size: 7 + Math.random() * 9,
      spin: Math.random() * 6,
      color: colors[i % colors.length],
    }));
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      g.clearRect(0, 0, w, h);
      if (t > 2.6) return;
      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.42;
        b.vx *= 0.99;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.spin + t * 5);
        g.globalAlpha = Math.max(0, 1 - t / 2.6);
        g.fillStyle = b.color;
        g.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.7);
        g.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      g.clearRect(0, 0, w, h);
    };
  }, [burst]);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
