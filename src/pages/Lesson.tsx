import { useEffect, useMemo, useReducer, useState } from 'react';
import { parseAlg } from '../cube/notation';
import { Practice } from '../cube/practice';
import { STAGES, practiceState } from '../cube/solver';
import { mirrorLessons } from '../courses/mirror/localize';
import { stageName, useLang, useT } from '../i18n';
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
  const t = useT();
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
      {picked !== null && <p className={cx('quiz-result', right && 'quiz-result-right')}>{right ? t(`Yes! ${task.why}`, `对了！${task.why}`) : t('Not quite. Have another look and try again.', '不太对。再看一看，然后再试一次。')}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Finished({ lesson }: { lesson: Lesson }) {
  const lang = useLang();
  const t = useT();
  const lessons = mirrorLessons(lang);
  const at = lessons.findIndex((l) => l.id === lesson.id);
  const next = lessons[at + 1];
  const last = !next;
  return (
    <div className="finished">
      <span className="finished-star">
        <StarIcon size={54} />
      </span>
      <h2>
        {last
          ? t('You solved the mirror cube!', '你还原了镜面魔方！')
          : lesson.step
            ? t(`Step ${lesson.step} done`, `第 ${lesson.step} 步完成！`)
            : t('Lesson done', '这节课完成！')}
      </h2>
      <p>
        {last
          ? t(
              'All eight steps, from a spiky mess to a smooth cube. Now try it from the very start, on your own cube or in the playground.',
              '八个步骤全学完了，从乱七八糟到平平整整。现在从头试一遍吧，用你自己的魔方，或者去自由玩。',
            )
          : lesson.step
            ? t(`You can now build “${lesson.title.toLowerCase()}”. Try it on your own cube before you go on.`, `你已经会“${lesson.title}”了。继续之前，先在你自己的魔方上试一试。`)
            : t('Nice work. On to the next one.', '做得好！去下一课吧。')}
      </p>
      <div className="finished-actions">
        {next ? (
          <a className="btn btn-gold btn-big" href={href.lesson(next.id)}>
            {t(`Next: ${next.title}`, `下一课：${next.title}`)} <ArrowRightIcon />
          </a>
        ) : (
          <a className="btn btn-gold btn-big" href={href.play}>
            {t('Open the playground', '去自由玩')} <ArrowRightIcon />
          </a>
        )}
        <a className="btn" href={href.course}>
          {t('All lessons', '全部课程')}
        </a>
      </div>
    </div>
  );
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const lang = useLang();
  const t = useT();
  const number = mirrorLessons(lang).findIndex((l) => l.id === lesson.id) + 1;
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
  const turn = session ? Math.min(times, times - session.plan.length + 1) : 0;
  const coachLabel =
    !session || !task ? '' : task.kind === 'practice' ? stageName(task.stage, lang) : times > 1 ? t(`Round ${turn} of ${times}`, `第 ${turn} 轮，共 ${times} 轮`) : t('Your turn', '轮到你了');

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

  const sheetNo = String(number).padStart(2, '0');
  const sheet = t(`Sheet ${sheetNo} · ${lesson.step ? `Step ${lesson.step} · ` : ''}${lesson.title}`, `图纸 ${sheetNo} · ${lesson.step ? `第 ${lesson.step} 步 · ` : ''}${lesson.title}`);

  return (
    <main className="page lesson">
      <nav className="lesson-bar" aria-label={t('Lesson', '课程')}>
        <a className="back" href={href.course}>
          <ArrowLeftIcon /> {t('All lessons', '全部课程')}
        </a>
        <ol className="dots" aria-label={t(`Page ${Math.min(at + 1, total)} of ${total}`, `第 ${Math.min(at + 1, total)} 页，共 ${total} 页`)}>
          {lesson.slides.map((s, i) => (
            <li key={i}>
              <button type="button" className={cx(i < at && 'dot-done', i === at && 'dot-now', s.task && 'dot-task')} onClick={() => go(i)} aria-label={t(`Page ${i + 1}: ${s.title}`, `第 ${i + 1} 页：${s.title}`)} aria-current={i === at ? 'step' : undefined} />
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
                    <CheckIcon /> {task?.kind === 'practice' ? t('You did it!', '你做到了！') : t('Perfect!', '完美！')}
                  </strong>
                  <p>
                    {task?.kind === 'practice'
                      ? t('Want another go? Every new cube is different.', '再来一次？每个新魔方都不一样。')
                      : t('Those moves are in your fingers now.', '这些转法，你的手指已经记住了。')}
                  </p>
                  <button type="button" className="btn btn-small" onClick={again}>
                    <PlusIcon /> {task?.kind === 'practice' ? t('New cube', '换个新魔方') : t('Do it again', '再做一次')}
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
                {lesson.step ? t(`Step ${lesson.step} · ${lesson.title}`, `第 ${lesson.step} 步 · ${lesson.title}`) : lesson.title} ·{' '}
                {t(`page ${at + 1} of ${total}`, `第 ${at + 1} / ${total} 页`)}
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
                  {won ? <CheckIcon /> : <Mira size={30} />} {won
                    ? t('Goggles on. Every size has its color.', '眼镜戴上了。每种厚度都有了自己的颜色。')
                    : t('Press the X-ray button in the corner of the blue board.', '按一下蓝色画板角上的“透视”按钮。')}
                </p>
              )}
              {session && (
                <>
                  <p className={cx('todo', won && 'todo-done')}>
                    {won ? <CheckIcon /> : <Mira size={30} />} {won
                      ? t('Done! You can go on, or try again.', '完成了！可以继续，也可以再试一次。')
                      : t('Swipe a layer of the cube to turn it, or tap a letter.', '在魔方上划动一层来转它，或者点字母按钮。')}
                  </p>
                  <MovePad onMove={coach.move} want={session.done ? null : session.expected()} />
                  <button type="button" className={cx('chip-toggle', arrows && 'chip-toggle-on')} aria-pressed={arrows} onClick={() => settings.set({ arrows: !arrows })}>
                    <ArrowHintIcon /> {arrows ? t('Arrow hints on', '箭头提示：开') : t('Arrow hints off', '箭头提示：关')}
                  </button>
                </>
              )}
              {slide.tip && <Note>{slide.tip}</Note>}
            </>
          )}
          {!finished && (
            <div className="notebook-nav">
              <button type="button" className="btn" onClick={() => go(at - 1)} disabled={at === 0}>
                <ArrowLeftIcon /> {t('Back', '上一页')}
              </button>
              <button type="button" className={cx('btn btn-big', !task || won ? 'btn-gold' : 'btn-quiet')} onClick={() => go(at + 1)}>
                {at === total - 1 ? t('Finish', '完成') : task && !won ? t('Skip', '跳过') : t('Next', '下一页')} <ArrowRightIcon />
              </button>
            </div>
          )}
        </article>
      </div>
      <Confetti burst={burst} />
    </main>
  );
}
