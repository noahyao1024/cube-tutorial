import { type ReactNode, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { invertMove } from '../cube/notation';
import { ALL_PIECES, resolvePieces } from '../cube/pieces';
import type { Practice } from '../cube/practice';
import { type T, moveWordsIn, phrase, useLang, useT } from '../i18n';
import { sceneMoves, sceneStart } from '../courses/scene';
import type { Scene } from '../courses/types';
import { bonk, chime, tick, wake } from '../lib/sound';
import { PACE_MS, type Settings, settings, useStore } from '../lib/store';
import { Player } from '../view/Player';
import type { Stage } from '../view/Stage';
import { AlgStrip, Cap, cx } from './bits';
import { HandIcon, PauseIcon, PlayIcon, RestartIcon, StepBackIcon, StepForwardIcon, UndoIcon, WandIcon } from './icons';

const PACES: Settings['pace'][] = ['slow', 'normal', 'fast'];

const PACE_ZH: Record<Settings['pace'], string> = { slow: '慢', normal: '中', fast: '快' };

export function PaceSwitch() {
  const { pace, lang } = useStore(settings);
  return (
    <div className="pace" role="group" aria-label={lang === 'zh' ? '速度' : 'Speed'}>
      {PACES.map((p) => (
        <button key={p} type="button" className={cx(p === pace && 'pace-on')} aria-pressed={p === pace} onClick={() => settings.set({ pace: p })}>
          {lang === 'zh' ? PACE_ZH[p] : p}
        </button>
      ))}
    </div>
  );
}

/** Show the letters cubers use, under every picture of a turn. */
export function LettersSwitch() {
  const { letters } = useStore(settings);
  const t = useT();
  return (
    <button type="button" className={cx('chip-toggle', letters && 'chip-toggle-on')} aria-pressed={letters} onClick={() => settings.set({ letters: !letters })}>
      {letters ? t('Letters on', '字母：开') : t('Letters off', '字母：关')}
    </button>
  );
}

/** Some examples end with their piece on the far side. Then the cube is shown from there when the moves are done. */
export function useEndView(stage: Stage | null, scene: Scene, done: boolean): void {
  useEffect(() => {
    if (scene.end) stage?.setView(done ? scene.end : (scene.view ?? 'home'));
  }, [stage, scene, done]);
}

// ---------------------------------------------------------------------------
// Watching: play an example through, one move at a time

export function DemoDeck({ stage, scene, onCopy, children }: { stage: Stage | null; scene: Scene; onCopy?: () => void; children?: ReactNode }) {
  const groups = useMemo(() => sceneMoves(scene), [scene]);
  const moves = useMemo(() => groups.flatMap((g) => g.moves), [groups]);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [player, setPlayer] = useState<Player | null>(null);
  const { pace, lang } = useStore(settings);
  const t = useT();
  const ms = scene.ms ?? PACE_MS[pace];

  useEffect(() => {
    if (!stage) return;
    const start = sceneStart(scene);
    const p = new Player(stage, start, moves, redraw, tick, scene.ms ?? PACE_MS[settings.get().pace]);
    const glow = resolvePieces(scene.glow, start);
    stage.setLooks(glow, scene.dimRest ? ALL_PIECES.filter((i) => !glow.includes(i)) : []);
    setPlayer(p);
    const timer = scene.autoplay ? window.setTimeout(() => void p.play(), 700) : 0;
    return () => {
      window.clearTimeout(timer);
      p.dispose();
      stage.setArrow(null);
      stage.setLooks([], []);
      setPlayer(null);
    };
  }, [stage, scene, moves]);

  useEffect(() => {
    if (player) player.ms = ms;
  }, [player, ms]);

  const index = player?.index ?? 0;
  const active = player?.active ?? -1;
  const atEnd = !!player?.atEnd;
  useEndView(stage, scene, atEnd);

  // The pink arrow shows the move that is turning, or the one that comes next.
  const at = active >= 0 ? active : index;
  const arrow = player && at < moves.length && !(active >= 0 && active < index) ? moves[at] : null;
  useEffect(() => {
    stage?.setArrow(arrow);
  }, [stage, arrow, at]);

  // Without the 3D cube (still on its way, or this browser cannot draw it) there is nothing to play,
  // but copying the moves works.
  if (moves.length === 0) return null;
  // The part of the example that is turning, or comes next. At the end the last one stays.
  let last = 0;
  const part = groups.find((g) => (last += g.moves.length) > at) ?? groups[groups.length - 1];
  return (
    <div className="deck">
      {part.hint && <p className="deck-hint">{phrase(part.hint, lang)}</p>}
      <div className="deck-row">
        <div className="transport">
          <button type="button" className="round" onClick={() => player?.jump(0)} disabled={!player || (index === 0 && active < 0)} aria-label={t('Start again', '从头开始')} title={t('Start again', '从头开始')}>
            <RestartIcon />
          </button>
          <button type="button" className="round" onClick={() => void player?.back()} disabled={!player || index === 0} aria-label={t('One turn back', '退一步')} title={t('One turn back', '退一步')}>
            <StepBackIcon />
          </button>
          <button
            type="button"
            className="round round-main"
            onClick={() => {
              wake();
              if (player?.playing) player.pause();
              else void player?.play();
            }}
            disabled={!player}
            aria-label={player?.playing ? t('Pause', '暂停') : t('Play', '播放')}
          >
            {player?.playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button type="button" className="round" onClick={() => void player?.next()} disabled={!player || atEnd} aria-label={t('One turn forward', '走一步')} title={t('One turn forward', '走一步')}>
            <StepForwardIcon />
          </button>
        </div>
        <AlgStrip groups={groups} index={index} active={active} onPick={(n) => player?.jump(n)} />
      </div>
      <div className="deck-foot">
        <p className="deck-words" aria-live="polite">
          {atEnd ? (
            t('Done. Press play to watch again.', '放完了。按播放可以再看一遍。')
          ) : (
            <>
              <Cap move={moves[at]} size="small" /> {moveWordsIn(moves[at], lang)}
            </>
          )}
        </p>
        <PaceSwitch />
      </div>
      {onCopy && (
        <div className="deck-copy">
          <button type="button" className="btn btn-blue" onClick={onCopy}>
            <HandIcon /> {t('Copy it on my cube', '用我的魔方跟着做')}
          </button>
          <span>{t('One turn at a time. It waits for you.', '一次转一下，它会等你做好。')}</span>
        </div>
      )}
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Doing: the learner turns the cube and a coach follows along

const KEY_MOVES: Record<string, string> = { u: 'U', d: 'D', l: 'L', r: 'R', f: 'F', b: 'B', y: 'y', x: 'x', z: 'z' };

export interface Coach {
  move: (m: string) => void;
  show: () => void;
  undo: () => void;
  /** Why the last move was refused, if it was. */
  slip: 'wrong' | 'breaks' | null;
  /** Has the goal been reached at some point in this session? */
  won: boolean;
  watching: boolean;
  setWatching: (on: boolean) => void;
  redraw: () => void;
}

/** "Turn everything under the top": on the screen, a swipe on either of the two layers does it. */
const bothLayers = (move: string, want: string | null): string => (want?.startsWith('d') ? move.replace(/^[DE]/, 'd') : move);

/** Connects a practice session to a stage: swipes, keys, arrows, glow, sounds. */
export function useCoach(stage: Stage | null, session: Practice | null, options: { onWin?: () => void; hints?: boolean } = {}): Coach {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [slip, setSlip] = useState<Coach['slip']>(null);
  const [won, setWon] = useState(false);
  const [watching, setWatching] = useState(false);
  const { arrows, pace } = useStore(settings);
  const hints = options.hints ?? true;
  const onWin = useRef(options.onWin);
  onWin.current = options.onWin;
  const wonRef = useRef(false);
  // Only a session that started unfinished can be won.
  const armed = useRef(false);

  const settle = useCallback(() => {
    redraw();
    if (session?.done && armed.current && !wonRef.current) {
      wonRef.current = true;
      setWon(true);
      setWatching(false);
      chime();
      stage?.celebrate();
      onWin.current?.();
    }
  }, [session, stage]);

  const move = useCallback(
    (made: string) => {
      if (!stage || !session) return;
      wake();
      const m = bothLayers(made, session.expected());
      const result = session.tryMove(m);
      if (!result.ok) {
        if (session.done) return;
        setSlip(result.reason ?? 'wrong');
        bonk();
        stage.nudge(m);
        return;
      }
      setSlip(null);
      tick();
      stage.setArrow(null);
      void stage.turn(m, 190).then(settle);
      redraw();
    },
    [stage, session, settle],
  );

  const show = useCallback(() => {
    if (!stage || !session) return;
    wake();
    const m = session.auto();
    if (!m) return;
    setSlip(null);
    tick();
    stage.setArrow(null);
    void stage.turn(m, PACE_MS[settings.get().pace]).then(settle);
    redraw();
  }, [stage, session, settle]);

  const undo = useCallback(() => {
    if (!stage || !session) return;
    const m = session.undo();
    if (!m) return;
    setSlip(null);
    tick();
    stage.setArrow(null);
    void stage.turn(invertMove(m), 190).then(redraw);
    redraw();
  }, [stage, session]);

  // A new session: show its cube and listen for swipes.
  useEffect(() => {
    if (!stage || !session) return;
    wonRef.current = false;
    armed.current = !session.done;
    setWon(false);
    setSlip(null);
    setWatching(false);
    stage.setState(session.state);
    stage.interactive = true;
    stage.onSwipe = move;
    return () => {
      stage.interactive = false;
      stage.onSwipe = null;
      stage.setArrow(null);
      stage.setLooks([], []);
    };
  }, [stage, session, move]);

  // Letter keys turn the cube. Hold Shift for the other way.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || (event.target as HTMLElement).closest?.('input, textarea, select')) return;
      const base = KEY_MOVES[event.key.toLowerCase()];
      if (!base) return;
      event.preventDefault();
      move(event.shiftKey ? `${base}'` : base);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  // "Watch": the coach makes every move until the goal.
  useEffect(() => {
    if (!watching || !stage || !session) return;
    let stop = false;
    void (async () => {
      while (!stop && !session.done) {
        const m = session.auto();
        if (!m) break;
        tick();
        stage.setArrow(null);
        redraw();
        await stage.turn(m, PACE_MS[settings.get().pace]);
        settle();
        await new Promise((r) => setTimeout(r, 110));
      }
      if (!stop) setWatching(false);
    })();
    return () => {
      stop = true;
    };
  }, [watching, stage, session, settle, pace]);

  // Between turns, point at the next move and light up the piece it is about.
  useEffect(() => {
    if (!stage || !session || stage.busy) return;
    const want = hints && !session.done ? session.expected() : null;
    stage.setArrow(arrows || watching ? want : null);
    stage.setLooks(hints && !session.done ? resolvePieces(session.current?.pieces, session.state) : [], []);
  });

  return { move, show, undo, slip, won, watching, setWatching, redraw };
}

const slipText = (slip: NonNullable<Coach['slip']>, t: T): string =>
  slip === 'wrong'
    ? t('Not that one. Look for the picture with the pink frame.', '不是这个。找一找有粉色框的那张图。')
    : t('That turn would break what you have built. Try another one.', '这样转会弄坏已经拼好的部分。换一个试试。');

/** What the coach is asking for right now: a reason and its moves. */
export function CoachBox({ session, coach, label, children }: { session: Practice; coach: Coach; label?: string; children?: ReactNode }) {
  const chunk = session.current;
  const active = session.half ? session.progress : -1;
  const lang = useLang();
  const t = useT();
  return (
    <div className="coach" aria-live="polite">
      {chunk && !session.done ? (
        <>
          <div className="coach-text">
            {label && <span className="eyebrow">{label}</span>}
            <strong>{phrase(chunk.title, lang)}</strong>
            {chunk.text && <p>{phrase(chunk.text, lang)}</p>}
          </div>
          <div className="deck-row">
            <AlgStrip groups={[{ moves: chunk.moves }]} index={session.progress} active={active} />
            <div className="coach-actions">
              <button type="button" className="btn btn-small" onClick={coach.show} disabled={coach.watching}>
                <WandIcon /> {t('Show me', '做给我看')}
              </button>
              <button type="button" className="btn btn-small" onClick={coach.undo} disabled={!session.canUndo || coach.watching}>
                <UndoIcon /> {t('Undo', '退一步')}
              </button>
            </div>
          </div>
        </>
      ) : (
        children
      )}
      {coach.slip && <p className="slip">{slipText(coach.slip, t)}</p>}
    </div>
  );
}

const PAD_SIDES = ['U', 'D', 'L', 'R', 'F', 'B'];
const PAD_MORE = ['d', 'y'];
const PAD_TILT = ['x', 'z'];

/** A picture button for every turn. `want` is the turn the coach hopes for. */
export function MovePad({ onMove, want, tilt }: { onMove: (m: string) => void; want?: string | null; tilt?: boolean }) {
  const t = useT();
  const key = (m: string) => {
    const wanted = !!want && (m === want || (want.includes('2') && m[0] === want[0]));
    return <Cap key={m} move={m} state={wanted ? 'next' : 'idle'} onClick={() => onMove(m)} />;
  };
  const more = tilt ? [...PAD_MORE, ...PAD_TILT] : PAD_MORE;
  return (
    <div className="pad">
      <div className="pad-grid" role="group" aria-label={t('Turn a side', '转一个面')}>
        {PAD_SIDES.map(key)}
        {PAD_SIDES.map((f) => key(`${f}'`))}
      </div>
      <div className="pad-more" role="group" aria-label={t('Turn the whole cube, or all but the top', '转动整个魔方，或者除了顶层都转')}>
        {more.map((f) => [key(f), key(`${f}'`)])}
      </div>
    </div>
  );
}
