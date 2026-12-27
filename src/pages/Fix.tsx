import { useEffect, useRef, useState } from 'react';
import { FIX_READY_SCENE, FIX_SOLVED_SCENE, FIX_STEPS, GOAL, firstAnswers, nextAnswers } from '../courses/mirror/fix';
import { fixSteps, mirrorLesson } from '../courses/mirror/localize';
import type { Scene } from '../courses/types';
import { useLang, useT } from '../i18n';
import { chime, wake } from '../lib/sound';
import { hush, speak } from '../lib/speech';
import { fixAt, fixProgress, reducedMotion, settings, useStore } from '../lib/store';
import { href } from '../router';
import { type Answer, Answers, AskDeck, CheckDeck, useInView } from '../ui/ask';
import { Confetti, Note, SmoothFigure, StepCube, cx } from '../ui/bits';
import { CopyDeck, checkMyCube } from '../ui/copy';
import { CubeStage } from '../ui/CubeStage';
import { DemoDeck } from '../ui/decks';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, EyeIcon, SearchIcon, StarIcon } from '../ui/icons';
import { Rich } from '../ui/rich';
import { SayButton } from '../ui/voice';
import type { Stage } from '../view/Stage';

/** Step number of the "solved" screen, after the eight steps. */
const SOLVED = FIX_STEPS.length + 1;

/** What to do before the first step, right under the cube. */
function ReadyDeck({ go }: { go: (step: number) => void }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  useInView(root, 0);
  const text = t(
    'Find the **tall center** on your cube. It sticks out the most. Hold it on top, all the time.',
    '在你的魔方上找到**最高的中心块**，就是凸出来最多的那个。从头到尾都让它朝上。',
  );
  return (
    <div className="deck ask" ref={root}>
      <div className="ask-head">
        <p className="ask-question">
          <Rich text={text} />
        </p>
        <SayButton text={text} />
      </div>
      <div className="copy-actions">
        <button type="button" className="btn" onClick={() => checkMyCube()}>
          <SearchIcon /> {t('Some steps are done already', '我已经做好几步了')}
        </button>
        <button type="button" className="btn btn-gold btn-big copy-main" onClick={() => go(1)}>
          {t('Start!', '开始！')} <ArrowRightIcon />
        </button>
      </div>
    </div>
  );
}

function Ready({ go }: { go: (step: number) => void }) {
  const lang = useLang();
  const t = useT();
  return (
    <>
      <p className="eyebrow">{t('Fix my cube', '还原我的魔方')}</p>
      <h1>{t('Fix your mixed-up cube', '把打乱的魔方还原')}</h1>
      <p>{t('Take your own mirror cube in your hands. We fix it together, one small thing at a time.', '把你自己的镜面魔方拿在手里。我们一起还原它，一次只做一件小事。')}</p>
      <ol className="fix-how">
        <li>
          <b>{t('Look.', '看一看。')}</b> {t('What does your cube look like?', '你的魔方是什么样子？')}
        </li>
        <li>
          <b>{t('Tap.', '点一点。')}</b> {t('Tap the picture that looks like it.', '点一下和它一样的图片。')}
        </li>
        <li>
          <b>{t('Copy.', '跟着做。')}</b> {t('The cube on the screen turns. Do the same with yours, then press Done.', '屏幕上的魔方会转。你也照着转，然后按“做好了”。')}
        </li>
      </ol>
      <p>{t('You can stop any time. This page remembers where you are.', '随时可以休息。这个页面会记住你做到哪里。')}</p>
      <Note>
        {t('First time with a mirror cube? Do these two short lessons first: ', '第一次玩镜面魔方？先上这两节很短的课：')}
        <a href={href.lesson('meet')}>{mirrorLesson('meet', lang)?.title}</a>
        {t(' and ', '和')}
        <a href={href.lesson('turns')}>{mirrorLesson('turns', lang)?.title}</a>
        {t('.', '。')}
      </Note>
      <div className="fix-jump">
        <p>
          <b>{t('The eight steps', '八个步骤')}</b>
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
  /** The step "Check my cube" has just found. */
  const [found, setFound] = useState(0);
  const [burst, setBurst] = useState(0);
  const at = Math.max(0, Math.min(SOLVED, Math.round(place.step) || 0));
  const fix = at >= 1 && at <= steps.length ? steps[at - 1] : null;
  const checking = place.check !== null;
  const asked = place.check ?? 0;
  const look = checking ? null : (fix?.looks.find((l) => l.id === place.look) ?? null);
  const goalOf = (step: number): Scene => (step === 0 ? FIX_READY_SCENE : (steps[step - 1]?.goalScene ?? FIX_SOLVED_SCENE));
  const scene = look?.scene ?? goalOf(checking ? asked || at : at);

  // Each picture sets the cube up the way it wants it.
  useEffect(() => {
    if (!stage) return;
    if (scene.xray !== undefined) settings.set({ xray: scene.xray });
    stage.setLabels(null);
    stage.setOrbit(scene.orbit ?? 'guided');
    // Back on the last card of an example, after a break: the camera belongs where the example ends.
    stage.setView((place.copy?.kind === 'done' && scene.end) || scene.view || 'home');
    stage.setAutoRotate(!!scene.spin && !reducedMotion());
    // Only when the picture changes. While copying, the panel moves the camera itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, scene]);

  useEffect(() => {
    if (burst) stage?.celebrate();
  }, [burst, stage]);

  // A new step starts at the top of the page. On a phone the panel under the cube then brings itself into view.
  useEffect(() => {
    if (!look) window.scrollTo({ top: 0, behavior: 'auto' });
    // Only when the step changes, not when copying starts or stops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const go = (to: number, byCheck = false) => {
    wake();
    hush();
    const next = Math.max(0, Math.min(SOLVED, to));
    if (next === SOLVED && at !== SOLVED) {
      chime();
      setBurst((n) => n + 1);
    }
    fixAt(next);
    setFound(byCheck ? next : 0);
    const step = steps[next - 1];
    if (step) speak(step.ask, lang);
  };

  /** Open an example of this step, or go on when the goal is reached. */
  const pick = (id: string) => {
    if (id === GOAL) return go(at + 1);
    wake();
    setFound(0);
    setTaps((n) => n + 1);
    fixProgress.set({ look: id, own: true, copy: null, check: null });
  };

  /** Back to the question of this step. */
  const ask = () => {
    wake();
    hush();
    fixProgress.set({ look: null, copy: null, check: null });
  };

  const answersOf = (ids: string[]): Answer[] =>
    fix
      ? ids.map((id) => {
          const l = fix.looks.find((x) => x.id === id);
          return l ? { id, label: l.label, hint: l.hint, scene: l.scene } : { id: GOAL, label: fix.yes, scene: fix.goalScene, goal: true };
        })
      : [];

  // After copying an example: the answers to what the last card asks. With only one, there is nothing to ask.
  const next = fix && look ? nextAnswers(fix, look) : [];
  const after =
    next.length === 1 ? (
      <div className="copy-actions">
        <button type="button" className="btn btn-gold btn-big copy-main" onClick={() => pick(next[0])}>
          {next[0] !== GOAL ? t('Go on', '继续') : at === steps.length ? t('Solved!', '还原了！') : t('Next step', '下一步')} <ArrowRightIcon />
        </button>
      </div>
    ) : (
      <Answers stage={stage} answers={answersOf(next)} onPick={pick} />
    );

  const sheet = checking
    ? asked
      ? t(`Is step ${asked} done?`, `第 ${asked} 步做好了吗？`)
      : t('Check my cube', '检查我的魔方')
    : at === 0
      ? t('The tall center is pink here', '粉色的是最高的中心块')
      : !fix
        ? t('Solved', '还原了')
        : look
          ? t(`Step ${at} · example`, `第 ${at} 步 · 例子`)
          : t(`Step ${at} · the goal`, `第 ${at} 步 · 目标`);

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
          {checking ? (
            <>
              <CheckDeck
                steps={steps}
                asked={asked}
                onAsk={(check) => {
                  fixProgress.set({ check });
                  speak(steps[check - 1].test, lang);
                }}
                onGo={(step) => go(step, true)}
                onClose={() => {
                  hush();
                  fixProgress.set({ check: null });
                }}
              />
              <DemoDeck key={`check-${asked}`} stage={stage} scene={scene} />
            </>
          ) : at === 0 ? (
            <>
              <ReadyDeck go={go} />
              <DemoDeck key="ready" stage={stage} scene={scene} />
            </>
          ) : look && place.own ? (
            <CopyDeck
              key={`copy-${at}-${look.id}-${taps}`}
              stage={stage}
              scene={look.scene}
              from={place.copy}
              onStep={(copy) => fixProgress.set({ copy })}
              watch
              onExit={() => fixProgress.set({ own: false, copy: null })}
              finish={look.check}
              guide={{
                after,
                intro: at === 1 ? t('Your cube looks different from this one? That is fine. Just watch the pink piece.', '你的魔方和这个不一样？没关系，只看粉色的那一块就好。') : undefined,
                onLook: pick,
                onAgain: ask,
              }}
            />
          ) : look ? (
            <DemoDeck
              key={`watch-${at}-${look.id}-${taps}`}
              stage={stage}
              scene={look.scene}
              onCopy={() => {
                wake();
                fixProgress.set({ own: true, copy: null });
              }}
            >
              <button type="button" className="link" onClick={ask}>
                {t('Back to the question', '回到问题')}
              </button>
            </DemoDeck>
          ) : (
            <>
              {fix && (
                <AskDeck
                  stage={stage}
                  step={fix}
                  answers={answersOf(firstAnswers(fix))}
                  found={found === at ? t(`Found it! Go on with step ${at}: ${fix.title}.`, `找到了！接着做第 ${at} 步：${fix.title}。`) : undefined}
                  onPick={pick}
                  onCheck={() => checkMyCube()}
                />
              )}
              <DemoDeck key={`goal-${at}`} stage={stage} scene={scene} />
            </>
          )}
        </CubeStage>

        <article className="notebook">
          {at === 0 && !checking && <Ready go={go} />}
          {at === SOLVED && !checking && <Solved go={go} />}
          {checking && (
            <>
              <p className="eyebrow">{t('Fix my cube', '还原我的魔方')}</p>
              <h1>{t('Check my cube', '检查我的魔方')}</h1>
              <p>{t('Compare your cube with the one on the screen. Then say yes or no.', '比一比你的魔方和屏幕上的魔方，然后回答“是”或“不是”。')}</p>
              <p>{t('We begin at the bottom and go up. The first “no” shows us the step to do.', '我们从底层开始，一步一步往上看。第一个“不是”，就是该做的那一步。')}</p>
              {asked > 0 && <SmoothFigure />}
            </>
          )}
          {fix && !checking && (
            <>
              <p className="eyebrow">{t(`Fix my cube · step ${at} of ${steps.length}`, `还原我的魔方 · 第 ${at} / ${steps.length} 步`)}</p>
              <h1>{fix.title}</h1>
              <div className="fix-goal">
                <span className="goal-tag">{t('Goal', '目标')}</span>
                <span>{fix.goal}</span>
                {look && (
                  <button type="button" className="chip-toggle" onClick={ask}>
                    <EyeIcon /> {t('Show the goal', '看目标')}
                  </button>
                )}
              </div>
              {fix.figure === 'smooth' && <SmoothFigure />}
              {fix.tip && <Note>{fix.tip}</Note>}
              <div className="fix-help">
                <button type="button" className="btn" onClick={() => checkMyCube()}>
                  <SearchIcon /> {t('Check my cube', '检查我的魔方')}
                </button>
                <p>{t('Is something wrong? Answer yes or no, and we find the right step.', '哪里不对吗？回答“是”或“不是”，我们帮你找到该做的那一步。')}</p>
              </div>
              <p className="fix-saved">{t('Need a break? Put your cube down just as it is. This page remembers where you are.', '想休息一下？把魔方原样放好。这个页面会记住你做到哪里。')}</p>
              <div className="notebook-nav">
                <button type="button" className="btn btn-quiet" onClick={() => go(at - 1)}>
                  <ArrowLeftIcon /> {at === 1 ? t('Start', '开头') : t(`Step ${at - 1}`, `第 ${at - 1} 步`)}
                </button>
                <button type="button" className="btn btn-quiet" onClick={() => go(at + 1)}>
                  {at === steps.length ? t('Solved!', '还原了！') : t(`Step ${at + 1}`, `第 ${at + 1} 步`)} <ArrowRightIcon />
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
