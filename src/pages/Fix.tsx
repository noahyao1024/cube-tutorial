import { useEffect, useState } from 'react';
import { FIX_READY_SCENE, FIX_SOLVED_SCENE, FIX_STEPS, type FixLook } from '../courses/mirror/fix';
import { mirrorLesson, fixSteps } from '../courses/mirror/localize';
import { useLang, useT } from '../i18n';
import type { Scene } from '../courses/types';
import { chime, wake } from '../lib/sound';
import { fixProgress, reducedMotion, settings, useStore } from '../lib/store';
import { href } from '../router';
import type { Stage } from '../view/Stage';
import { Confetti, LevelFigure, Note, StepCube, cx } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { MovesDeck } from '../ui/copy';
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
      <Note>
        {t('New to the mirror cube? Do the two short warm-up lessons first: ', '第一次玩镜面魔方？先上两节很短的热身课：')}
        <a href={href.lesson('meet')}>{meet}</a>
        {t(' and ', '和')}
        <a href={href.lesson('turns')}>{turns}</a>
        {t('.', '。')}
      </Note>
      <button type="button" className="btn btn-gold btn-big fix-go" onClick={() => go(1)}>
        {t('It is all mixed up. Start!', '它全乱了。开始！')} <ArrowRightIcon />
      </button>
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
  const { step } = useStore(fixProgress);
  const [pick, setPick] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [burst, setBurst] = useState(0);
  const at = Math.max(0, Math.min(SOLVED, Math.round(step) || 0));
  const fix = at >= 1 && at <= steps.length ? steps[at - 1] : null;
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

  const sheet =
    at === 0
      ? t('Fix my cube · get ready', '还原我的魔方 · 准备')
      : !fix
        ? t('Fix my cube · solved', '还原我的魔方 · 还原了')
        : t(`Fix my cube · step ${at} · ${look?.scene ? look.label : 'the goal'}`, `还原我的魔方 · 第 ${at} 步 · ${look?.scene ? look.label : '目标'}`);

  return (
    <main className="page lesson fix">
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
          <MovesDeck
            key={`${at}-${pick ?? 'goal'}`}
            stage={stage}
            scene={scene}
            finish={t('Look at your cube again, and tap what it looks like now.', '再看看你的魔方，然后点一下它现在的样子。')}
          />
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
                  <button type="button" className="chip-toggle" onClick={() => setPick(null)}>
                    <EyeIcon /> {t('Show the goal', '看目标')}
                  </button>
                )}
              </div>
              <p className="fix-ask">
                <Rich text={fix.ask} />
              </p>
              {fix.figure === 'level' && <LevelFigure />}
              <div className="fix-looks" role="group" aria-label={t('What your cube looks like', '你的魔方是什么样子')}>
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
                      <HandIcon />{' '}
                      {t(
                        'Press “Copy it on my cube” under the cube. It shows one move at a time and waits while you do it.',
                        '按魔方下面的“用我的魔方跟着做”。它一次只出一步，等你做好了再继续。',
                      )}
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
                <button type="button" className="btn btn-gold btn-big" onClick={() => go(at + 1)}>
                  {at === steps.length ? t('Solved it!', '还原了！') : t('Done! Next step', '做好了！下一步')} <ArrowRightIcon />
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
