// Questions about the learner's own cube. The page cannot see it, so it asks,
// and an answer is a picture to tap: "which one looks like yours?"

import { type MouseEvent, type ReactNode, type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { type FixStep, checkAfter } from '../courses/mirror/fix';
import { posterOf } from '../courses/mirror/scenes';
import type { Scene } from '../courses/types';
import { useT } from '../i18n';
import { wake } from '../lib/sound';
import { reducedMotion, settings, useStore } from '../lib/store';
import type { Stage } from '../view/Stage';
import { Mira, cx } from './bits';
import { CheckIcon, CloseIcon, SearchIcon } from './icons';
import { Rich } from './rich';
import { SayButton } from './voice';

/**
 * Keeps the cube and the panel under it on the screen together, whenever `card` changes: the panel grows
 * and shrinks, and on a phone it may have been opened from further down the page.
 */
export function useInView(root: RefObject<HTMLElement | null>, card: unknown): void {
  useEffect(() => {
    // A frame later, so it has the last word after the page's own scroll to the top.
    const id = requestAnimationFrame(() => {
      const box = root.current?.closest('.stage');
      if (!box) return;
      const r = box.getBoundingClientRect();
      const high = window.innerHeight;
      if (r.top >= 0 && r.bottom <= high) return;
      // When it all fits, scroll just enough to show it all. When it does not, the panel matters most.
      const by = r.height <= high && r.top < 0 ? r.top : r.bottom - high;
      window.scrollBy({ top: by, behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [root, card]);
}

/** How long a new card is looked at before a tap can be meant for it, in ms. */
const CALM = 500;

/**
 * Quick fingers tap twice. The second tap would land on the card that has just come: it would skip a turn,
 * or answer a question nobody has read. Give the result to the panel as `onClickCapture`.
 */
export function useCalm(card: unknown): (event: MouseEvent) => void {
  const since = useRef(0);
  useLayoutEffect(() => {
    since.current = performance.now();
  }, [card]);
  return (event) => {
    if (performance.now() - since.current >= CALM) return;
    event.preventDefault();
    event.stopPropagation();
  };
}

/** A small picture of a scene, drawn with the page's own 3D cube. Stays empty where 3D does not work. */
export function Still({ stage, scene }: { stage: Stage | null; scene: Scene }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { xray, skin } = useStore(settings);
  const poster = useMemo(() => posterOf(scene), [scene]);
  useEffect(() => {
    if (!stage) return;
    // A frame later the big cube has its new finish too.
    const id = requestAnimationFrame(() => canvas.current && stage.still(canvas.current, poster.state, poster));
    return () => cancelAnimationFrame(id);
  }, [stage, poster, xray, skin]);
  return <canvas className="still" ref={canvas} aria-hidden="true" />;
}

export interface Answer {
  id: string;
  label: string;
  hint?: string;
  /** What the picture shows. */
  scene: Scene;
  /** "The goal is reached": gets a bar of its own. */
  goal?: boolean;
}

export function Answers({ stage, answers, onPick }: { stage: Stage | null; answers: Answer[]; onPick: (id: string) => void }) {
  const t = useT();
  const pictures = answers.filter((a) => !a.goal).length;
  return (
    <div className={cx('answers', `answers-${pictures}`)} role="group" aria-label={t('What your cube looks like', '你的魔方是什么样子')}>
      {answers.map((a) => (
        <button key={a.id} type="button" className={cx('answer', a.goal && 'answer-goal')} onClick={() => onPick(a.id)}>
          <Still stage={stage} scene={a.scene} />
          <span className="answer-text">
            <b>{a.label}</b>
            {a.hint && <small>{a.hint}</small>}
          </span>
          {a.goal && <CheckIcon size={24} />}
        </button>
      ))}
    </div>
  );
}

/** The question a step starts with. The big cube above shows the goal. */
export function AskDeck({ stage, step, answers, found, onPick, onCheck }: { stage: Stage | null; step: FixStep; answers: Answer[]; found?: string; onPick: (id: string) => void; onCheck: () => void }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  useInView(root, step);
  const calm = useCalm(step);
  return (
    <div className="deck ask" ref={root} onClickCapture={calm}>
      {found && (
        <p className="ask-found">
          <CheckIcon size={20} /> {found}
        </p>
      )}
      <p className="ask-goal">
        <span className="goal-tag">{t('Goal', '目标')}</span> {step.goal}
      </p>
      <div className="ask-head">
        <p className="ask-question">
          <Rich text={step.ask} />
        </p>
        <SayButton text={step.ask} />
      </div>
      <Answers stage={stage} answers={answers} onPick={onPick} />
      <button type="button" className="link ask-none" onClick={onCheck}>
        {t('My cube looks different', '我的魔方不是这样')}
      </button>
    </div>
  );
}

/**
 * "Check my cube": yes or no, goal by goal from the bottom up, until the step to do is found.
 * The big cube above shows the goal in question. `asked` 0 is the word of warning in step 7.
 */
export function CheckDeck({ steps, asked, onAsk, onGo, onClose }: { steps: FixStep[]; asked: number; onAsk: (step: number) => void; onGo: (step: number) => void; onClose: () => void }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  useInView(root, asked);
  const calm = useCalm(asked);
  const step = steps[asked - 1];
  const answer = (yes: boolean) => {
    wake();
    const next = checkAfter(asked, yes);
    if ('go' in next) onGo(next.go);
    else onAsk(next.ask);
  };
  let card: ReactNode;
  if (!step) {
    card = (
      <>
        <div className="copy-card copy-row">
          <Mira size={44} />
          <div>
            <strong className="copy-head-line">{t('The bottom looks broken? That is normal!', '底层看起来乱了？这很正常！')}</strong>
            <p>
              {t(
                'While you turn the corners flat, the bottom looks broken. It comes back when all four corners are flat.',
                '把角块转平的时候，底层看起来会乱。等四个角块都平了，它自己会变回来。',
              )}
            </p>
          </div>
        </div>
        <div className="copy-actions">
          <button type="button" className="btn" onClick={() => onAsk(2)}>
            {t('Check it anyway', '还是检查一下')}
          </button>
          <button type="button" className="btn btn-gold btn-big copy-main" onClick={onClose}>
            {t('Keep going', '接着做')}
          </button>
        </div>
      </>
    );
  } else {
    card = (
      <>
        <div className="copy-card copy-row copy-ask">
          <div>
            <strong className="copy-question">{step.test}</strong>
            <p className="copy-sub">{t('It should look like the cube up here. Keep the tall center on top.', '应该和上面这个魔方一样。最高的中心块一直朝上。')}</p>
          </div>
          <SayButton text={step.test} />
        </div>
        <div className="copy-actions copy-actions-two">
          <button type="button" className="btn btn-big" onClick={() => answer(false)}>
            <CloseIcon /> {t('No', '不是')}
          </button>
          <button type="button" className="btn btn-gold btn-big" onClick={() => answer(true)}>
            <CheckIcon /> {t('Yes', '是的')}
          </button>
        </div>
      </>
    );
  }
  return (
    <div className="deck copy check" ref={root} onClickCapture={calm}>
      <div className="copy-top">
        <span className="copy-title">
          <SearchIcon /> {t('Check my cube', '检查我的魔方')}
        </span>
        <div className="copy-tools">
          <button type="button" className="chip-toggle" onClick={onClose}>
            <CloseIcon /> {t('Close', '关闭')}
          </button>
        </div>
      </div>
      <div className="copy-body" aria-live="polite">
        {card}
      </div>
    </div>
  );
}
