import { useState } from 'react';
import { Practice } from '../cube/practice';
import { STAGES, STAGE_NAMES, levelOf, randomScramble, stageIndex } from '../cube/solver';
import { CubeState } from '../cube/state';
import { tick, wake } from '../lib/sound';
import { settings, useStore } from '../lib/store';
import { href } from '../router';
import type { Stage } from '../view/Stage';
import { Confetti, cx } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { CoachBox, MovePad, PaceSwitch, useCoach } from '../ui/decks';
import { ArrowHintIcon, ArrowLeftIcon, CheckIcon, PauseIcon, PlayIcon, RestartIcon, ShuffleIcon, UndoIcon } from '../ui/icons';

const newSession = (state: CubeState, coached: boolean): Practice => new Practice(state, { goalLevel: 8, protect: coached });

export function PlaygroundPage() {
  const [stage, setStage] = useState<Stage | null>(null);
  const [coached, setCoached] = useState(false);
  const [session, setSession] = useState(() => newSession(CubeState.solved(), false));
  const [mixing, setMixing] = useState(false);
  const [burst, setBurst] = useState(0);
  const s = useStore(settings);
  const coach = useCoach(stage, session, { hints: coached, onWin: () => setBurst((n) => n + 1) });
  const level = levelOf(session.state);
  const current = session.plan.find((c) => c.stage !== 'hold');
  const working = current ? stageIndex(current.stage) : -1;

  const scramble = async () => {
    if (!stage || mixing) return;
    wake();
    setMixing(true);
    coach.setWatching(false);
    stage.setArrow(null);
    stage.setLooks([], []);
    const state = session.state.clone();
    for (const m of randomScramble(Math.random, 20)) {
      state.apply(m);
      tick();
      if (!(await stage.turn(m, 85))) break;
    }
    setSession(newSession(state, coached));
    setMixing(false);
  };

  const reset = () => {
    coach.setWatching(false);
    setSession(newSession(CubeState.solved(), coached));
  };

  // The coach can come and go in the middle of a solve: same cube, same undo history.
  const coachOn = (on: boolean) => {
    session.protect = on;
    setCoached(on);
  };

  const toggleCoach = () => {
    coach.setWatching(false);
    coachOn(!coached);
  };

  const watch = () => {
    wake();
    coachOn(true);
    coach.setWatching(!coach.watching);
  };

  return (
    <main className="page play">
      <nav className="lesson-bar" aria-label="Playground">
        <a className="back" href={href.course}>
          <ArrowLeftIcon /> All lessons
        </a>
        <ol className="steps" aria-label="Steps done">
          {STAGES.map((id, i) => (
            <li key={id} className={cx(level > i && 'step-done', !session.done && working === i && 'step-now')} title={STAGE_NAMES[id]}>
              {level > i ? <CheckIcon size={16} /> : i + 1}
            </li>
          ))}
        </ol>
      </nav>

      <div className="lesson-grid">
        <CubeStage
          stage={stage}
          onReady={setStage}
          options={{ orbit: 'free' }}
          sheet="Playground · swipe a layer, drag the background to look around"
          tools={
            <button type="button" className="tool" onClick={() => settings.set({ skin: s.skin === 'gold' ? 'silver' : 'gold' })} title="Change the cube's finish">
              <span className={cx('swatch', `swatch-${s.skin}`)} />
              <span>{s.skin === 'gold' ? 'Gold' : 'Silver'}</span>
            </button>
          }
        >
          <div className="deck">
            <div className="deck-row deck-buttons">
              <button type="button" className="btn btn-gold" onClick={() => void scramble()} disabled={mixing || coach.watching}>
                <ShuffleIcon /> Mix it up
              </button>
              <button type="button" className="btn" onClick={coach.undo} disabled={!session.canUndo || mixing || coach.watching}>
                <UndoIcon /> Undo
              </button>
              <button type="button" className="btn" onClick={reset} disabled={mixing}>
                <RestartIcon /> Start over
              </button>
            </div>
            <MovePad onMove={coach.move} want={coached && !session.done ? session.expected() : null} tilt />
          </div>
        </CubeStage>

        <article className="notebook">
          <p className="eyebrow">Mirror cube</p>
          <h1>Playground</h1>
          {session.done ? (
            <p>
              {coach.won ? 'Smooth on all six sides. You solved it!' : 'The cube is solved. Press “Mix it up”, then put it back together.'}
            </p>
          ) : (
            <p>
              {level === 0 ? 'Nothing built yet.' : `${level} of 8 steps built.`} {coached ? 'The coach shows one small job at a time.' : 'Solve it your own way, or switch the coach on.'}
            </p>
          )}

          <div className="play-switches">
            <button type="button" className={cx('chip-toggle', coached && 'chip-toggle-on')} aria-pressed={coached} onClick={toggleCoach}>
              <CheckIcon size={18} /> Coach {coached ? 'on' : 'off'}
            </button>
            <button type="button" className={cx('chip-toggle', s.arrows && 'chip-toggle-on')} aria-pressed={s.arrows} onClick={() => settings.set({ arrows: !s.arrows })}>
              <ArrowHintIcon /> Arrow hints {s.arrows ? 'on' : 'off'}
            </button>
          </div>

          {coached && !session.done && (
            <CoachBox session={session} coach={coach} label={current ? `Step ${working + 1} · ${STAGE_NAMES[STAGES[working]]}` : 'Get ready'} />
          )}

          {!session.done && (
            <div className="watch">
              <button type="button" className="btn btn-blue" onClick={watch} disabled={mixing}>
                {coach.watching ? <PauseIcon /> : <PlayIcon />} {coach.watching ? 'Pause' : 'Watch it solve'}
              </button>
              <PaceSwitch />
            </div>
          )}

          <ul className="keys">
            <li>
              <b>Swipe</b> a layer to turn it.
            </li>
            <li>
              <b>Drag</b> the blue background to look around.
            </li>
            <li>
              <b>Keys</b> U D L R F B turn the sides. Hold Shift to go the other way.
            </li>
          </ul>
        </article>
      </div>
      <Confetti burst={burst} />
    </main>
  );
}
