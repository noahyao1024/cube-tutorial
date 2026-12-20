import { useEffect, useMemo, useReducer, useState } from 'react';
import { parseAlg } from '../cube/notation';
import { Practice } from '../cube/practice';
import { STAGES, STAGE_NAMES, practiceState } from '../cube/solver';
import { MIRROR_LESSONS } from '../courses/mirror/lessons';
import { sceneStart } from '../courses/scene';
import type { Lesson, Scene, Slide, Task } from '../courses/types';
import { chime, wake } from '../lib/sound';
import { markDone, reducedMotion, settings, useStore } from '../lib/store';
import { href } from '../router';
import type { Stage } from '../view/Stage';
import { Confetti, Mira, Note, SizeRuler, cx } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { CoachBox, DemoDeck, MovePad, useCoach } from '../ui/decks';
import { ArrowHintIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, PlusIcon, StarIcon } from '../ui/icons';
import { Rich } from '../ui/rich';

const EMPTY: Scene = {};

// ---------------------------------------------------------------------------
// A slide where the learner turns the cube

function makeSession(task: Extract<Task, { kind: 'follow' | 'practice' }>, scene: Scene): Practice {
  if (task.kind === 'practice') return new Practice(practiceState(task.stage), { goalLevel: STAGES.indexOf(task.stage) + 1 });
  const round = { stage: 'hold' as const, kind: 'follow', title: task.name, text: '', moves: parseAlg(task.alg) };
  return new Practice(sceneStart(scene), { fixed: Array.from({ length: task.times ?? 1 }, () => ({ ...round })) });
}

// ---------------------------------------------------------------------------
// Small tasks in the notebook

function Quiz({ task, onWin }: { task: Extract<Task, { kind: 'quiz' }>; onWin: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === task.answer;
  return (
    <div className="quiz">
      <p className="quiz-q">{task.question}</p>
      <div className="quiz-options">
        {task.options.map((option, i) => (
          <button
            key={option}
            type="button"
            className={cx('quiz-option', picked === i && (right ? 'quiz-right' : 'quiz-wrong'))}
            onClick={() => {
              wake();
              setPicked(i);
              if (i === task.answer) {
                chime();
                onWin();
              }
            }}
          >
            <span className="quiz-letter">{'ABC'[i]}</span> {option}
          </button>
        ))}
      </div>
      {picked !== null && <p className={cx('quiz-result', right && 'quiz-result-right')}>{right ? `Yes! ${task.why}` : 'Not quite. Have another look and try again.'}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Finished({ lesson }: { lesson: Lesson }) {
  const at = MIRROR_LESSONS.indexOf(lesson);
  const next = MIRROR_LESSONS[at + 1];
  const last = !next;
  return (
    <div className="finished">
      <span className="finished-star">
        <StarIcon size={54} />
      </span>
      <h2>{last ? 'You solved the mirror cube!' : `${lesson.step ? `Step ${lesson.step}` : 'Lesson'} done`}</h2>
      <p>
        {last
          ? 'All eight steps, from a spiky mess to a smooth cube. Now try it from the very start, on your own cube or in the playground.'
          : lesson.step
            ? `You can now build “${lesson.title.toLowerCase()}”. Try it on your own cube before you go on.`
            : 'Nice work. On to the next one.'}
      </p>
      <div className="finished-actions">
        {next ? (
          <a className="btn btn-gold btn-big" href={href.lesson(next.id)}>
            Next: {next.title} <ArrowRightIcon />
          </a>
        ) : (
          <a className="btn btn-gold btn-big" href={href.play}>
            Open the playground <ArrowRightIcon />
          </a>
        )}
        <a className="btn" href={href.course}>
          All lessons
        </a>
      </div>
    </div>
  );
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const number = MIRROR_LESSONS.indexOf(lesson) + 1;
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<Stage | null>(null);
  const [wins, setWins] = useState<Record<number, boolean>>({});
  const [burst, setBurst] = useState(0);
  const { xray, arrows } = useStore(settings);
  const total = lesson.slides.length;
  const finished = at >= total;
  const slide: Slide = lesson.slides[Math.min(at, total - 1)];
  const scene = slide.scene ?? EMPTY;
  const task = slide.task;
  const doing = task?.kind === 'follow' || task?.kind === 'practice';
  const won = !!wins[at] || (task?.kind === 'goggles' && xray);
  const win = () => setWins((w) => ({ ...w, [at]: true }));

  // On a "your turn" page the learner turns the cube and a coach follows along.
  const [round, again] = useReducer((n: number) => n + 1, 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const session = useMemo(() => (doing ? makeSession(task, scene) : null), [doing, task, scene, round]);
  const coach = useCoach(stage, session, { onWin: win });
  const times = task?.kind === 'follow' ? (task.times ?? 1) : 1;
  const coachLabel = !session || !task ? '' : task.kind === 'practice' ? STAGE_NAMES[task.stage] : times > 1 ? `Round ${Math.min(times, times - session.plan.length + 1)} of ${times}` : 'Your turn';

  // Each slide sets the cube up the way it wants it.
  useEffect(() => {
    if (!stage) return;
    if (scene.xray !== undefined) settings.set({ xray: scene.xray });
    stage.setLabels(!!scene.labels);
    stage.setOrbit(scene.orbit ?? 'guided');
    stage.setView(scene.view ?? 'home');
    stage.setAutoRotate(!!scene.spin && !reducedMotion());
  }, [stage, scene]);

  useEffect(() => {
    if (!finished) return;
    markDone('mirror', lesson.id);
    chime();
    stage?.celebrate();
    setBurst((n) => n + 1);
  }, [finished, lesson.id, stage]);

  const go = (to: number) => {
    wake();
    setAt(Math.max(0, Math.min(total, to)));
  };

  // Arrow keys turn the pages.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setAt((n) => Math.min(total, n + 1));
      if (event.key === 'ArrowLeft') setAt((n) => Math.max(0, n - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total]);

  const sheet = `Sheet ${String(number).padStart(2, '0')} · ${lesson.step ? `Step ${lesson.step} · ` : ''}${lesson.title}`;

  return (
    <main className="page lesson">
      <nav className="lesson-bar" aria-label="Lesson">
        <a className="back" href={href.course}>
          <ArrowLeftIcon /> All lessons
        </a>
        <ol className="dots" aria-label={`Page ${Math.min(at + 1, total)} of ${total}`}>
          {lesson.slides.map((s, i) => (
            <li key={i}>
              <button type="button" className={cx(i < at && 'dot-done', i === at && 'dot-now', s.task && 'dot-task')} onClick={() => go(i)} aria-label={`Page ${i + 1}: ${s.title}`} aria-current={i === at ? 'step' : undefined} />
            </li>
          ))}
        </ol>
      </nav>

      <div className="lesson-grid">
        <CubeStage stage={stage} onReady={setStage} sheet={sheet} homeView={scene.view ?? 'home'}>
          {finished ? null : session ? (
            <div className="deck">
              <CoachBox session={session} coach={coach} label={coachLabel}>
                <div className="coach-text coach-won">
                  <strong>
                    <CheckIcon /> {task?.kind === 'practice' ? 'You did it!' : 'Perfect!'}
                  </strong>
                  <p>{task?.kind === 'practice' ? 'Want another go? Every new cube is different.' : 'Those moves are in your fingers now.'}</p>
                  <button type="button" className="btn btn-small" onClick={again}>
                    <PlusIcon /> {task?.kind === 'practice' ? 'New cube' : 'Do it again'}
                  </button>
                </div>
              </CoachBox>
            </div>
          ) : (
            <DemoDeck key={at} stage={stage} scene={scene} />
          )}
        </CubeStage>

        <article className="notebook">
          {finished ? (
            <Finished lesson={lesson} />
          ) : (
            <>
              <p className="eyebrow">
                {lesson.step ? `Step ${lesson.step} · ${lesson.title}` : lesson.title} · page {at + 1} of {total}
              </p>
              <h1>{slide.title}</h1>
              {slide.body.map((text) => (
                <p key={text}>
                  <Rich text={text} />
                </p>
              ))}
              {slide.extra === 'sizes' && <SizeRuler xray={xray} />}
              {task?.kind === 'quiz' && <Quiz key={at} task={task} onWin={win} />}
              {task?.kind === 'goggles' && (
                <p className={cx('todo', won && 'todo-done')}>
                  {won ? <CheckIcon /> : <Mira size={30} />} {won ? 'Goggles on. Every size has its color.' : 'Press the X-ray button in the corner of the blue board.'}
                </p>
              )}
              {session && (
                <>
                  <p className={cx('todo', won && 'todo-done')}>
                    {won ? <CheckIcon /> : <Mira size={30} />} {won ? 'Done! You can go on, or try again.' : 'Swipe a layer of the cube to turn it, or tap a letter.'}
                  </p>
                  <MovePad onMove={coach.move} want={session.done ? null : session.expected()} />
                  <button type="button" className={cx('chip-toggle', arrows && 'chip-toggle-on')} aria-pressed={arrows} onClick={() => settings.set({ arrows: !arrows })}>
                    <ArrowHintIcon /> Arrow hints {arrows ? 'on' : 'off'}
                  </button>
                </>
              )}
              {slide.tip && <Note>{slide.tip}</Note>}
            </>
          )}
          {!finished && (
            <div className="notebook-nav">
              <button type="button" className="btn" onClick={() => go(at - 1)} disabled={at === 0}>
                <ArrowLeftIcon /> Back
              </button>
              <button type="button" className={cx('btn btn-big', !task || won ? 'btn-gold' : 'btn-quiet')} onClick={() => go(at + 1)}>
                {at === total - 1 ? 'Finish' : task && !won ? 'Skip' : 'Next'} <ArrowRightIcon />
              </button>
            </div>
          )}
        </article>
      </div>
      <Confetti burst={burst} />
    </main>
  );
}
