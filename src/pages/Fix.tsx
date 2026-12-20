import { useEffect, useState } from 'react';
import { FIX_READY_SCENE, FIX_SOLVED_SCENE, FIX_STEPS, type FixLook } from '../courses/mirror/fix';
import { lessonById } from '../courses/mirror/lessons';
import type { Scene } from '../courses/types';
import { chime, wake } from '../lib/sound';
import { fixProgress, reducedMotion, settings, useStore } from '../lib/store';
import { href } from '../router';
import type { Stage } from '../view/Stage';
import { Confetti, Note, StepCube, cx } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { DemoDeck } from '../ui/decks';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, EyeIcon, RestartIcon, StarIcon, StepForwardIcon } from '../ui/icons';
import { Rich } from '../ui/rich';

/** Step number of the "solved" screen, after the eight steps. */
const SOLVED = FIX_STEPS.length + 1;

const smooth = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth');

function Ready({ go }: { go: (step: number) => void }) {
  return (
    <>
      <p className="eyebrow">Fix my cube</p>
      <h1>Fix your mixed-up cube</h1>
      <p>Keep your own mirror cube in your hands. We fix it together, one step at a time.</p>
      <ol className="fix-how">
        <li>
          <b>Find the roof.</b> Look for the <b>thick center</b>: the center piece that sticks up the most. It is glowing here.
        </li>
        <li>
          <b>Hold it on top.</b> Keep the roof on top the whole time.
        </li>
        <li>
          <b>Look, tap, copy.</b> At every step, tap what your cube looks like. Then copy the moves, one at a time.
        </li>
      </ol>
      <Note>
        New to the mirror cube? Do the two short warm-up lessons first: <a href={href.lesson('meet')}>Meet the mirror cube</a> and{' '}
        <a href={href.lesson('turns')}>How to turn it</a>.
      </Note>
      <button type="button" className="btn btn-gold btn-big fix-go" onClick={() => go(1)}>
        It is all mixed up. Start! <ArrowRightIcon />
      </button>
      <div className="fix-jump">
        <p>
          <b>Did some steps already?</b> Tap the step to work on next.
        </p>
        <ol>
          {FIX_STEPS.map((s, i) => (
            <li key={s.stage}>
              <button type="button" onClick={() => go(i + 1)}>
                <StepCube picture={lessonById(s.lesson)?.picture} size={44} />
                <span>
                  <small>Step {i + 1}</small>
                  {s.title}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

function Solved({ go }: { go: (step: number) => void }) {
  return (
    <div className="finished">
      <span className="finished-star">
        <StarIcon size={54} />
      </span>
      <h2>You fixed your cube!</h2>
      <p>Smooth on all six sides. Mix it up and fix it again. Every time is a little faster.</p>
      <div className="finished-actions">
        <button type="button" className="btn btn-gold btn-big" onClick={() => go(1)}>
          Fix it again <ArrowRightIcon />
        </button>
        <a className="btn" href={href.course}>
          All lessons
        </a>
      </div>
    </div>
  );
}

export function FixPage() {
  const [stage, setStage] = useState<Stage | null>(null);
  const { step } = useStore(fixProgress);
  const [pick, setPick] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [burst, setBurst] = useState(0);
  const at = Math.max(0, Math.min(SOLVED, Math.round(step) || 0));
  const fix = at >= 1 && at <= FIX_STEPS.length ? FIX_STEPS[at - 1] : null;
  const look = fix?.looks.find((l) => l.id === pick) ?? null;
  const scene: Scene = at === 0 ? FIX_READY_SCENE : !fix ? FIX_SOLVED_SCENE : (look?.scene ?? fix.goalScene);

  // Each picture sets the cube up the way it wants it.
  useEffect(() => {
    if (!stage) return;
    if (scene.xray !== undefined) settings.set({ xray: scene.xray });
    stage.setLabels(!!scene.labels);
    stage.setOrbit(scene.orbit ?? 'guided');
    stage.setView(scene.view ?? 'home');
    stage.setAutoRotate(!!scene.spin && !reducedMotion());
  }, [stage, scene]);

  useEffect(() => {
    if (burst) stage?.celebrate();
  }, [burst, stage]);

  const go = (to: number) => {
    wake();
    const next = Math.max(0, Math.min(SOLVED, to));
    if (next === SOLVED && at !== SOLVED) {
      chime();
      setBurst((n) => n + 1);
    }
    fixProgress.set({ step: next });
    setPick(null);
    setLost(false);
    window.scrollTo({ top: 0, behavior: smooth() });
  };

  const choose = (l: FixLook) => {
    wake();
    setPick(l.id);
    // On a phone the cube sits above the notebook: bring the example into view.
    const board = document.querySelector('.fix .stage');
    if (l.scene && board && board.getBoundingClientRect().top < 0) board.scrollIntoView({ behavior: smooth(), block: 'start' });
  };

  const sheet = at === 0 ? 'Fix my cube · get ready' : !fix ? 'Fix my cube · solved' : `Fix my cube · step ${at} · ${look?.scene ? look.label : 'the goal'}`;

  return (
    <main className="page lesson fix">
      <nav className="lesson-bar" aria-label="Fix my cube">
        <a className="back" href={href.course}>
          <ArrowLeftIcon /> All lessons
        </a>
        <ol className="fix-steps" aria-label="Steps">
          {FIX_STEPS.map((s, i) => (
            <li key={s.stage} className={cx(at > i + 1 && 'step-done', at === i + 1 && 'step-now')}>
              <button type="button" onClick={() => go(i + 1)} aria-current={at === i + 1 ? 'step' : undefined} aria-label={`Step ${i + 1}: ${s.title}`} title={s.title}>
                {at > i + 1 ? <CheckIcon size={16} /> : i + 1}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="lesson-grid">
        <CubeStage stage={stage} onReady={setStage} sheet={sheet} homeView={scene.view ?? 'home'}>
          <DemoDeck key={`${at}-${pick ?? 'goal'}`} stage={stage} scene={scene} />
        </CubeStage>

        <article className="notebook">
          {at === 0 && <Ready go={go} />}
          {at === SOLVED && <Solved go={go} />}
          {fix && (
            <>
              <p className="eyebrow">
                Fix my cube · step {at} of {FIX_STEPS.length}
              </p>
              <h1>{fix.title}</h1>
              <div className="fix-goal">
                <span className="fix-goal-tag">Goal</span>
                <span>{fix.goal}</span>
                {look?.scene && (
                  <button type="button" className="chip-toggle" onClick={() => setPick(null)}>
                    <EyeIcon /> Show the goal
                  </button>
                )}
              </div>
              <p className="fix-ask">
                <Rich text={fix.ask} />
              </p>
              <div className="fix-looks" role="group" aria-label="What your cube looks like">
                {fix.looks.map((l, i) => (
                  <button
                    key={l.id}
                    type="button"
                    className={cx('quiz-option fix-look', l.id === pick && 'fix-look-on', l.done && 'fix-look-done')}
                    aria-pressed={l.id === pick}
                    onClick={() => choose(l)}
                  >
                    <span className="quiz-letter">{l.done ? <CheckIcon size={16} /> : 'ABCD'[i]}</span>
                    <span className="fix-look-text">
                      <b>{l.label}</b>
                      {l.hint && <small>{l.hint}</small>}
                    </span>
                  </button>
                ))}
              </div>
              {look && (
                <div className={cx('fix-todo', look.done && 'fix-todo-done')} aria-live="polite">
                  {look.todo.map((text) => (
                    <p key={text}>
                      <Rich text={text} />
                    </p>
                  ))}
                  {look.scene && (
                    <p className="fix-copy">
                      <StepForwardIcon /> Press this button under the cube to see one move at a time. Copy each move on your cube.
                    </p>
                  )}
                </div>
              )}
              {fix.repeat && (
                <p className="fix-repeat">
                  <RestartIcon /> {fix.repeat}
                </p>
              )}
              {lost ? (
                <Note>
                  That happens to everyone! Look at the goal of each step, starting with step 1. Find the first goal your cube does not have, and tap that step&apos;s number at the top.
                </Note>
              ) : (
                <button type="button" className="fix-lost" onClick={() => setLost(true)}>
                  Uh-oh, my cube got messed up
                </button>
              )}
              <div className="notebook-nav">
                <button type="button" className="btn" onClick={() => go(at - 1)}>
                  <ArrowLeftIcon /> Back
                </button>
                <button type="button" className="btn btn-gold btn-big" onClick={() => go(at + 1)}>
                  {at === FIX_STEPS.length ? 'Solved it!' : 'Done! Next step'} <ArrowRightIcon />
                </button>
              </div>
              <a className="fix-lesson" href={href.lesson(fix.lesson)}>
                Need more help? Watch the lesson for step {at}
              </a>
            </>
          )}
        </article>
      </div>
      <Confetti burst={burst} />
    </main>
  );
}
