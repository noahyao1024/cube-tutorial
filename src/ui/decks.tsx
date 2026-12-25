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
import { CubeTurnIcon, HandIcon, PauseIcon, PlayIcon, RestartIcon, StepBackIcon, StepForwardIcon, UndoIcon, WandIcon } from './icons';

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

// ---------------------------------------------------------------------------
// Watching: play an example through, one move at a time

export function DemoDeck({ stage, scene, onCopy }: { stage: Stage | null; scene: Scene; onCopy?: () => void }) {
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

  // The pink arrow shows the move that is turning, or the one that comes next.
  const at = active >= 0 ? active : index;
  const arrow = player && at < moves.length && !(active >= 0 && active < index) ? moves[at] : null;
  useEffect(() => {
    stage?.setArrow(arrow);
  }, [stage, arrow, at]);

  // Without the 3D cube (still on its way, or this browser cannot draw it) there is nothing to play,
  // but copying the moves works.
  if (moves.length === 0) return null;
  return (
    <div className="deck">
      <div className="deck-row">
        <div className="transport">
          <button type="button" className="round" onClick={() => player?.jump(0)} disabled={!player || (index === 0 && active < 0)} aria-label={t('Start again', '从头开始')} title={t('Start again', '从头开始')}>
            <RestartIcon />
          </button>
          <button type="button" className="round" onClick={() => void player?.back()} disabled={!player || index === 0} aria-label={t('One move back', '退一步')} title={t('One move back', '退一步')}>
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
          <button type="button" className="round" onClick={() => void player?.next()} disabled={!player || atEnd} aria-label={t('One move forward', '走一步')} title={t('One move forward', '走一步')}>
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
              <Cap move={moves[at]} small /> {moveWordsIn(moves[at], lang)}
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
          <span>{t('One move at a time. It waits for you.', '一次一步，它会等你做好。')}</span>
        </div>
      )}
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
    (m: string) => {
      if (!stage || !session) return;
      wake();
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
    ? t('Not that one. Look for the glowing keycap.', '不是这个。找找发光的按键。')
    : t('That turn would break what you have already built. Try a different one.', '这样转会弄坏已经拼好的部分。换一个试试。');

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

const PAD_FACES = ['U', 'D', 'L', 'R', 'F', 'B'];

/** Letter buttons for every turn. `want` is the move the coach hopes for. */
export function MovePad({ onMove, want, tilt }: { onMove: (m: string) => void; want?: string | null; tilt?: boolean }) {
  const wanted = want?.replace('2', '') ?? null;
  const state = (m: string) => (want && (m === wanted || (want.includes('2') && m[0] === want[0])) ? 'next' : 'idle');
  const whole = tilt ? ['y', "y'", 'x', "x'", 'z', "z'"] : ['y', "y'"];
  const lang = useLang();
  const t = useT();
  return (
    <div className="pad">
      <div className="pad-grid" role="group" aria-label={t('Turn a side', '转一个面')}>
        {PAD_FACES.map((f) => (
          <Cap key={f} move={f} state={state(f)} onClick={() => onMove(f)} />
        ))}
        {PAD_FACES.map((f) => (
          <Cap key={`${f}'`} move={`${f}'`} state={state(`${f}'`)} onClick={() => onMove(`${f}'`)} />
        ))}
      </div>
      <div className="pad-whole" role="group" aria-label={t('Turn the whole cube', '转动整个魔方')}>
        {whole.map((m) =>
          m[0] === 'y' ? (
            <button key={m} type="button" className={cx('btn btn-small', state(m) === 'next' && 'btn-wanted')} onClick={() => onMove(m)} aria-label={moveWordsIn(m, lang)} title={moveWordsIn(m, lang)}>
              <CubeTurnIcon left={m === 'y'} /> {m === 'y' ? t('Cube left', '魔方左转') : t('Cube right', '魔方右转')}
            </button>
          ) : (
            <Cap key={m} move={m} state={state(m)} onClick={() => onMove(m)} />
          ),
        )}
      </div>
    </div>
  );
}
