import { type ReactNode, useEffect, useRef, useState } from 'react';
import { FIX_READY_SCENE, FIX_SOLVED_SCENE, FIX_STEPS, type FixLook } from '../courses/mirror/fix';
import { mirrorLesson, fixSteps } from '../courses/mirror/localize';
import { useLang, useT } from '../i18n';
import type { Scene } from '../courses/types';
import { chime, wake } from '../lib/sound';
import { fixAt, fixProgress, reducedMotion, settings, useStore } from '../lib/store';
import { href } from '../router';
import type { Stage } from '../view/Stage';
import { Confetti, LevelFigure, Note, StepCube, cx } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { CopyDeck } from '../ui/copy';
import { DemoDeck } from '../ui/decks';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, EyeIcon, HandIcon, RestartIcon, StarIcon } from '../ui/icons';
import { Rich } from '../ui/rich';

/** Step number of the "solved" screen, after the eight steps. */
const SOLVED = FIX_STEPS.length + 1;

const smooth = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth');

function Ready({ go }: { go: (step: number) => void }) {
  const lang = useLang();
  const t = useT();
  const zh = lang === 'zh';
  const meet = mirrorLesson('meet', lang)?.title;
  const turns = mirrorLesson('turns', lang)?.title;
  return (
    <>
      <p className="eyebrow">{t('Fix my cube', '还原我的魔方')}</p>
      <h1>{t('Fix your mixed-up cube', '把打乱的魔方还原')}</h1>
      <p>{t('Keep your own mirror cube in your hands. We fix it together, one step at a time.', '把你自己的镜面魔方拿在手里。我们一起，一步一步把它还原。')}</p>
      {zh ? (
        <ol className="fix-how">
          <li>
            <b>找到“屋顶”。</b>找那个<b>厚中心块</b>：凸出来最多的那个中心块。这里它在发光。
          </li>
          <li>
            <b>让它朝上。</b>从头到尾都让屋顶朝上。
          </li>
          <li>
            <b>看一看，点一点，跟着做。</b>每一步，先点一下你的魔方是什么样子。然后跟着转，一次转一下。
          </li>
        </ol>
      ) : (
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
      )}
      <button type="button" className="btn btn-gold btn-big fix-go" onClick={() => go(1)}>
        {t('It is all mixed up. Start!', '它全乱了。开始！')} <ArrowRightIcon />
      </button>
      <Note>
        {t('New to the mirror cube? Do the two short warm-up lessons first: ', '第一次玩镜面魔方？先上两节很短的热身课：')}
        <a href={href.lesson('meet')}>{meet}</a>
        {t(' and ', '和')}
        <a href={href.lesson('turns')}>{turns}</a>
        {t('.', '。')}
      </Note>
      <div className="fix-jump">
        <p>
          <b>{t('Did some steps already?', '已经做好几步了？')}</b>
          {t(' Tap the step to work on next.', '点一下接下来要做的那一步。')}
        </p>
        <ol>
          {fixSteps(lang).map((s, i) => (
            <li key={s.stage}>
              <button type="button" onClick={() => go(i + 1)}>
                <StepCube picture={mirrorLesson(s.lesson, lang)?.picture} size={44} />
                <span>
                  <small>{t(`Step ${i + 1}`, `第 ${i + 1} 步`)}</small>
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
  const t = useT();
  return (
    <div className="finished">
      <span className="finished-star">
        <StarIcon size={54} />
      </span>
      <h2>{t('You fixed your cube!', '你把魔方还原了！')}</h2>
      <p>{t('Smooth on all six sides. Mix it up and fix it again. Every time is a little faster.', '六个面都平平整整。再打乱，再还原一次吧。每一次都会快一点。')}</p>
      <div className="finished-actions">
        <button type="button" className="btn btn-gold btn-big" onClick={() => go(1)}>
          {t('Fix it again', '再还原一次')} <ArrowRightIcon />
        </button>
        <a className="btn" href={href.course}>
          {t('All lessons', '全部课程')}
        </a>
      </div>
    </div>
  );
}

export function FixPage() {
  const lang = useLang();
  const t = useT();
  const steps = fixSteps(lang);
  const [stage, setStage] = useState<Stage | null>(null);
  const place = useStore(fixProgress);
  /** Counts the answers tapped, so the same answer twice (the next tile, the next corner) starts its example again. */
  const [taps, setTaps] = useState(0);
  const [lost, setLost] = useState(false);
  const [burst, setBurst] = useState(0);
  const page = useRef<HTMLElement>(null);
  const at = Math.max(0, Math.min(SOLVED, Math.round(place.step) || 0));
  const fix = at >= 1 && at <= steps.length ? steps[at - 1] : null;
  const look = fix?.looks.find((l) => l.id === place.look) ?? null;
  const copying = place.own && !!look?.scene;
  const scene: Scene = at === 0 ? FIX_READY_SCENE : !fix ? FIX_SOLVED_SCENE : (look?.scene ?? fix.goalScene);
  const letterOf = (l: FixLook) => 'ABCD'[fix?.looks.indexOf(l) ?? 0];
  const nextStep = at === steps.length ? t('Solved it!', '还原了！') : t('Goal reached! Next step', '目标达成！下一步');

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

  // A new step starts at the top of the page. On a phone that leaves the question below the fold,
  // so there it starts at the cube: the goal, the question and the first answers show together.
  useEffect(() => {
    if (copying) return; // the copy panel brings itself into view
    const id = requestAnimationFrame(() => {
      const ask = page.current?.querySelector('.fix-ask');
      const board = page.current?.querySelector('.stage');
      const low = !!ask && ask.getBoundingClientRect().bottom + window.scrollY > window.innerHeight;
      window.scrollTo({ top: low && board ? board.getBoundingClientRect().top + window.scrollY - 8 : 0, behavior: smooth() });
    });
    return () => cancelAnimationFrame(id);
    // Only when the step changes, not when copying starts or stops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const go = (to: number) => {
    wake();
    const next = Math.max(0, Math.min(SOLVED, to));
    if (next === SOLVED && at !== SOLVED) {
      chime();
      setBurst((n) => n + 1);
    }
    fixAt(next);
    setLost(false);
  };

  const choose = (l: FixLook) => {
    wake();
    setTaps((n) => n + 1);
    fixProgress.set({ look: l.id, copy: null });
    // On a phone the cube sits above the notebook: bring the example into view.
    const board = page.current?.querySelector('.stage');
    if (l.scene && !copying && board && board.getBoundingClientRect().top < 0) board.scrollIntoView({ behavior: smooth(), block: 'start' });
  };

  // After copying an example: what does the cube look like now? The answers are right there on the card.
  const after = (back: ReactNode) => {
    if (!fix || !look) return null;
    const { then, redo } = look;
    const next = fix.looks.filter((l) => (then ? then.includes(l.id) : !l.done));
    const sure = then?.length === 1; // nothing to choose
    return (
      <>
        {next.length > 0 && !sure && (
          <div className="copy-looks" role="group" aria-label={t('What your cube looks like', '你的魔方是什么样子')}>
            {next.map((l) => (
              <button key={l.id} type="button" className="quiz-option copy-look" onClick={() => choose(l)}>
                <span className="quiz-letter">{letterOf(l)}</span> {l.label}
              </button>
            ))}
          </div>
        )}
        <div className="copy-actions copy-actions-one">
          {back}
          {sure && (
            <button type="button" className="btn btn-gold btn-big copy-main" onClick={() => choose(next[0])}>
              {t('Go on', '继续')} <ArrowRightIcon />
            </button>
          )}
          {redo && (
            <button type="button" className="btn" onClick={() => go(redo)}>
              {t(`Go to step ${redo}`, `去第 ${redo} 步`)}
            </button>
          )}
          {!then?.length && (
            <button type="button" className="btn btn-gold btn-big copy-main" onClick={() => go(at + 1)}>
              {at === steps.length ? nextStep : t('Goal reached!', '目标达成！')} <ArrowRightIcon />
            </button>
          )}
        </div>
      </>
    );
  };

  const sheet =
    at === 0
      ? t('Fix my cube · get ready', '还原我的魔方 · 准备')
      : !fix
        ? t('Fix my cube · solved', '还原我的魔方 · 还原了')
        : t(`Step ${at} · ${look?.scene ? look.label : 'the goal'}`, `第 ${at} 步 · ${look?.scene ? look.label : '目标'}`);

  return (
    <main className="page lesson fix" ref={page}>
      <nav className="lesson-bar" aria-label={t('Fix my cube', '还原我的魔方')}>
        <a className="back" href={href.course}>
          <ArrowLeftIcon /> {t('All lessons', '全部课程')}
        </a>
        <ol className="fix-steps" aria-label={t('Steps', '步骤')}>
          {steps.map((s, i) => (
            <li key={s.stage} className={cx(at > i + 1 && 'step-done', at === i + 1 && 'step-now')}>
              <button type="button" onClick={() => go(i + 1)} aria-current={at === i + 1 ? 'step' : undefined} aria-label={t(`Step ${i + 1}: ${s.title}`, `第 ${i + 1} 步：${s.title}`)} title={s.title}>
                {at > i + 1 ? <CheckIcon size={16} /> : i + 1}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="lesson-grid">
        <CubeStage stage={stage} onReady={setStage} sheet={sheet} homeView={scene.view ?? 'home'}>
          {copying ? (
            <CopyDeck
              key={`copy-${at}-${look.id}-${taps}`}
              stage={stage}
              scene={scene}
              from={place.copy}
              onStep={(copy) => fixProgress.set({ copy })}
              onExit={() => fixProgress.set({ own: false, copy: null })}
              finish={look.check}
              after={after}
            />
          ) : (
            <DemoDeck
              key={`${at}-${look?.id ?? 'goal'}-${taps}`}
              stage={stage}
              scene={scene}
              onCopy={() => {
                wake();
                fixProgress.set({ own: true, copy: null });
              }}
            />
          )}
        </CubeStage>

        <article className="notebook">
          {at === 0 && <Ready go={go} />}
          {at === SOLVED && <Solved go={go} />}
          {fix && (
            <>
              <p className="eyebrow">{t(`Fix my cube · step ${at} of ${steps.length}`, `还原我的魔方 · 第 ${at} / ${steps.length} 步`)}</p>
              <h1>{fix.title}</h1>
              <div className="fix-goal">
                <span className="fix-goal-tag">{t('Goal', '目标')}</span>
                <span>{fix.goal}</span>
                {look?.scene && (
                  <button type="button" className="chip-toggle" onClick={() => fixProgress.set({ look: null, copy: null })}>
                    <EyeIcon /> {t('Show the goal', '看目标')}
                  </button>
                )}
              </div>
              <p className="fix-ask">
                <Rich text={fix.ask} />
              </p>
              <div className="fix-looks" role="group" aria-label={t('What your cube looks like', '你的魔方是什么样子')}>
                {fix.looks.map((l, i) => (
                  <button
                    key={l.id}
                    type="button"
                    className={cx('quiz-option fix-look', l === look && 'fix-look-on', l.done && 'fix-look-done')}
                    aria-pressed={l === look}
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
                  {look.done && (
                    <button type="button" className="btn btn-gold fix-go" onClick={() => go(at + 1)}>
                      {nextStep} <ArrowRightIcon />
                    </button>
                  )}
                  {look.scene && !copying && (
                    <p className="fix-copy">
                      <HandIcon />{' '}
                      {t(
                        'Press “Copy it on my cube” under the cube. It shows one move at a time and waits while you do it.',
                        '按魔方下面的“用我的魔方跟着做”。它一次只出一步，等你做好了再继续。',
                      )}
                    </p>
                  )}
                </div>
              )}
              {fix.figure === 'level' && <LevelFigure />}
              {fix.repeat && (
                <p className="fix-repeat">
                  <RestartIcon /> {fix.repeat}
                </p>
              )}
              {lost ? (
                <Note>
                  {t(
                    'That happens to everyone! Look at the goal of each step, starting with step 1. Find the first goal your cube does not have, and tap that step’s number at the top.',
                    '每个人都会这样！从第 1 步开始，看每一步的目标。找到你的魔方第一个没做到的目标，然后点上面那一步的数字。',
                  )}
                </Note>
              ) : (
                <button type="button" className="fix-lost" onClick={() => setLost(true)}>
                  {t('Uh-oh, my cube got messed up', '哎呀，我的魔方又乱了')}
                </button>
              )}
              <div className="notebook-nav">
                <button type="button" className="btn" onClick={() => go(at - 1)}>
                  <ArrowLeftIcon /> {t('Back', '上一步')}
                </button>
                <button type="button" className={cx('btn btn-big', copying ? 'btn-quiet' : 'btn-gold')} onClick={() => go(at + 1)}>
                  {nextStep} <ArrowRightIcon />
                </button>
              </div>
              <a className="fix-lesson" href={href.lesson(fix.lesson)}>
                {t(`Need more help? Watch the lesson for step ${at}`, `还需要帮忙？去看第 ${at} 步的课`)}
              </a>
            </>
          )}
        </article>
      </div>
      <Confetti burst={burst} />
    </main>
  );
}
