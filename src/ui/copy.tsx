// "Copy it on my cube": the screen shows one step at a time, turning it over and
// over, and waits while the learner does it on their own cube. Now and then it
// asks what their cube looks like. See courses/copy.ts for the steps themselves.

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { invertMove, isHalfTurn, isRotation } from '../cube/notation';
import { ALL_PIECES, pieceKind, resolvePieces } from '../cube/pieces';
import { CopyPlan, type CopyStep } from '../courses/copy';
import { sceneMoves, sceneStart } from '../courses/scene';
import type { Scene } from '../courses/types';
import { moveWordsIn, phrase, useLang, useT } from '../i18n';
import { useAwake } from '../lib/awake';
import { chime, tick, wake } from '../lib/sound';
import { hush, speak, useCanSpeak } from '../lib/speech';
import { PACE_MS, reducedMotion, settings, useStore } from '../lib/store';
import { Copier } from '../view/Copier';
import type { Stage } from '../view/Stage';
import { AlgStrip, Cap, Mira, cx } from './bits';
import { DemoDeck, PaceSwitch } from './decks';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CloseIcon, HandIcon, PlayIcon, RestartIcon, StarIcon, VoiceIcon } from './icons';

interface CopyProps {
  stage: Stage | null;
  scene: Scene;
  /** Leave copying, back to watching. */
  onExit?: () => void;
  /** Called once, when the last step is done. */
  onFinish?: () => void;
  /** Said on the "all done" card. */
  finish?: string;
  /** What comes next, on the "all done" card, in place of the usual buttons. It is given the Back button to place. */
  after?: (back: ReactNode) => ReactNode;
  /** Where to begin: a place saved with `onStep`. */
  from?: CopyStep | null;
  /** Called with every new step. */
  onStep?: (step: CopyStep) => void;
}

export function CopyDeck({ stage, scene, onExit, onFinish, finish, after, from, onStep }: CopyProps) {
  const lang = useLang();
  const t = useT();
  const { pace, voice } = useStore(settings);
  const canSpeak = useCanSpeak(lang);
  const groups = useMemo(() => sceneMoves(scene), [scene]);
  const plan = useMemo(() => new CopyPlan(groups), [groups]);
  const [step, setStep] = useState<CopyStep>(() => (from && plan.has(from) ? from : { kind: 'ready' }));
  /** Rounds done beyond the example's own, for "round 4" when the example only had three. */
  const [extra, setExtra] = useState({ run: -1, n: 0 });
  const [oops, setOops] = useState(false);
  const copier = useRef<Copier | null>(null);
  const finished = useRef(step.kind === 'done');
  const root = useRef<HTMLDivElement>(null);
  // A glowing center is only there to compare with: it is not a piece to find.
  const glowing = useMemo(() => resolvePieces(scene.glow, sceneStart(scene)).filter((i) => pieceKind(i) !== 'center').length, [scene]);
  useAwake();

  // Keep the turning cube and the buttons in view: when copying starts (also when it was started
  // from the notebook further down the page, as on a phone), and when the panel grows or shrinks.
  useEffect(() => {
    // A frame later, so it has the last word after the page's own scroll to the top.
    const id = requestAnimationFrame(() => {
      const box = root.current?.closest('.stage');
      if (!box) return;
      const r = box.getBoundingClientRect();
      const high = window.innerHeight;
      if (r.top >= 0 && r.bottom <= high) return;
      // When it all fits, scroll just enough to show it all. When it does not, keep the moves and "done" in view.
      const by = r.height <= high && r.top < 0 ? r.top : r.bottom - high;
      window.scrollBy({ top: by, behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [step, oops]);

  // One copier per example, with its pieces lit up.
  useEffect(() => {
    if (!stage) return;
    const start = sceneStart(scene);
    const c = new Copier(stage, start, plan.moves);
    copier.current = c;
    const glow = resolvePieces(scene.glow, start);
    stage.setLooks(glow, scene.dimRest ? ALL_PIECES.filter((i) => !glow.includes(i)) : []);
    return () => {
      c.dispose();
      copier.current = null;
      stage.setLooks([], []);
      hush();
    };
  }, [stage, scene, plan]);

  useEffect(() => {
    if (copier.current) copier.current.ms = Math.round(PACE_MS[pace] * 1.4);
  }, [pace, stage, plan]);

  // The cube shows where the learner should be, and the turn to make, again and again.
  useEffect(() => {
    copier.current?.show(plan.movesBefore(step), plan.showing(step), !reducedMotion());
  }, [step, plan, stage, pace]);

  useEffect(() => {
    if (step.kind !== 'done' || finished.current) return;
    finished.current = true;
    chime();
    onFinish?.();
  }, [step, onFinish]);

  const readyText = scene.hold
    ? phrase(scene.hold, lang)
    : glowing === 1
      ? t(
          'Hold your cube with the thick center on top. Find the piece on your cube that looks like the glowing one, and hold it in the same spot.',
          '拿好魔方，让厚中心块朝上。在你的魔方上找到和发光的那块一样的块，让它待在同样的位置。',
        )
      : glowing === 2
        ? t(
            'Hold your cube with the thick center on top. Find the two pieces that look like the glowing ones, and hold them in the same spots.',
            '拿好魔方，让厚中心块朝上。在你的魔方上找到和发光的两块一样的块，让它们待在同样的位置。',
          )
        : t('Hold your cube with the thick center on top, like the one on the screen.', '拿好魔方，让厚中心块朝上，就像屏幕上这样。');

  const doneTitle = after ? t('Now look at your cube', '现在看看你的魔方') : t('All done!', '全部做完了！');
  const doneText = finish ?? t('Nice copying. Does your piece sit like the one on the screen?', '跟得真好！你的那块和屏幕上的一样了吗？');

  const sep = t('. ', '。');
  const textOf = (s: CopyStep): string => {
    switch (s.kind) {
      case 'ready':
        return readyText;
      case 'move': {
        const g = groups[s.group];
        const words = moveWordsIn(plan.moves[s.at], lang);
        return s.at === plan.starts[s.group] && g.label ? `${phrase(g.label, lang)}${sep}${words}` : words;
      }
      case 'adjust': {
        const g = groups[s.group];
        return phrase(g.hint ?? g.label ?? '', lang);
      }
      case 'ask':
        return `${t('Look at your cube.', '看看你的魔方。')} ${phrase(groups[s.group].until ?? '', lang)}`;
      case 'done':
        return `${doneTitle}${/[.!?。！？]$/.test(doneTitle) ? ' ' : sep}${doneText}`;
    }
  };

  /** Move on. Called from taps, so the voice is allowed to speak. */
  const go = (next: CopyStep) => {
    wake();
    setOops(false);
    setStep(next);
    onStep?.(next);
    speak(textOf(next), lang);
  };

  const done = () => {
    tick();
    go(plan.next(step));
  };

  const answer = (yes: boolean) => {
    if (step.kind !== 'ask') return;
    const result = plan.answer(step, yes);
    if (result.again) {
      const first = step.group - plan.round(step.group).index + 1;
      setExtra((e) => ({ run: first, n: (e.run === first ? e.n : 0) + 1 }));
    }
    go(result.step);
  };

  const again = () => {
    finished.current = false;
    setExtra({ run: -1, n: 0 });
    go(plan.enter(0));
  };

  // Keys, for a learner whose hands are full: Space or Enter for "done", arrows to step.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const onControl = !!(event.target as HTMLElement).closest?.('button, a, input, textarea, select');
      const forward = event.key === 'ArrowRight' || ((event.key === ' ' || event.key === 'Enter') && !onControl);
      // With nothing left to copy (or nothing yet to go back to) the keys are left to the page, to turn it.
      if (forward && step.kind !== 'done') {
        event.preventDefault();
        event.stopPropagation();
        // A question needs a real answer: "yes" or "not yet" is tapped.
        if (step.kind !== 'ask') done();
      } else if (event.key === 'ArrowLeft' && step.kind !== 'ready') {
        event.preventDefault();
        event.stopPropagation();
        go(plan.back(step));
      } else if (event.key === 'Escape' && onExit) onExit();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const roundOf = (g: number): string => {
    const r = plan.round(g);
    const first = g - r.index + 1;
    const index = r.index + (extra.run === first ? extra.n : 0);
    const open = !!groups[g].until || index > r.of;
    if (r.of < 2 && index < 2) return '';
    return open ? t(`round ${index}`, `第 ${index} 轮`) : t(`round ${index} of ${r.of}`, `第 ${index} 轮，共 ${r.of} 轮`);
  };

  const say = canSpeak && voice && (
    <button type="button" className="round copy-say" onClick={() => speak(textOf(step), lang)} aria-label={t('Say it again', '再说一遍')} title={t('Say it again', '再说一遍')}>
      <VoiceIcon size={18} />
    </button>
  );

  const back = (
    <button type="button" className="btn" onClick={() => go(plan.back(step))}>
      <ArrowLeftIcon /> {t('Back', '上一步')}
    </button>
  );

  const strip = <AlgStrip groups={groups} index={plan.movesBefore(step)} onPick={(n) => go(plan.at(n))} />;

  let body: ReactNode;
  if (step.kind === 'ready') {
    body = (
      <>
        <div className="copy-card copy-row copy-ready">
          <Mira size={44} />
          <div>
            <strong className="copy-head-line">{t('Get your cube ready', '准备好你的魔方')}</strong>
            <p>{readyText}</p>
            <p className="copy-sub">{t('You will see one move at a time. Do it on your cube, then press Done.', '每次只出现一步。在你的魔方上做好，然后按“做好了”。')}</p>
          </div>
        </div>
        <div className="copy-actions">
          <button type="button" className="btn btn-gold btn-big copy-main" onClick={done}>
            {t("I'm ready", '准备好了')} <ArrowRightIcon />
          </button>
        </div>
      </>
    );
  } else if (step.kind === 'move') {
    const g = groups[step.group];
    const move = plan.moves[step.at];
    const place = plan.place(step);
    const round = roundOf(step.group);
    const undo = invertMove(move);
    body = (
      <>
        <div className="copy-card">
          <p className="copy-label">
            {[g.label && phrase(g.label, lang), round, place.of > 1 && t(`move ${place.index} of ${place.of}`, `第 ${place.index} 下，共 ${place.of} 下`)].filter(Boolean).join(' · ')}
          </p>
          <div className="copy-now">
            <Cap move={move} big />
            <div className="copy-now-text">
              <strong className="copy-words">{moveWordsIn(move, lang)}</strong>
              {isRotation(move) && <span className="copy-sub">{t('Turn the whole cube in your hands. The thick center stays on top.', '整个魔方在手里转。厚中心块一直朝上。')}</span>}
              {isHalfTurn(move) && <span className="copy-sub">{t('Two turns, the same way.', '往同一个方向转两下。')}</span>}
              {!isRotation(move) && !isHalfTurn(move) && <span className="copy-sub">{t('The pink arrow shows the way.', '粉色箭头指的就是方向。')}</span>}
            </div>
            {say}
          </div>
          {strip}
        </div>
        <div className="copy-actions copy-actions-one">
          {back}
          <button type="button" className={cx('btn btn-quiet', oops && 'btn-pressed')} onClick={() => setOops(!oops)} aria-expanded={oops}>
            {t('Oops', '转错了')}
          </button>
          <button type="button" className="btn btn-gold btn-big copy-main" onClick={done}>
            <CheckIcon /> {t('Done', '做好了')}
          </button>
        </div>
        {oops && (
          <p className="copy-oops">
            {isHalfTurn(move) ? (
              t('Turned it once, or three times? Count again: it is two turns the same way.', '转了一下或者三下？再数一数：要往同一个方向转两下。')
            ) : (
              <>
                {t('Turned it the wrong way? Turn it back with', '转反了？先')} <Cap move={undo} small /> {moveWordsIn(undo, lang)}
                {t(', then try again.', '，转回来，再试一次。')}
              </>
            )}
          </p>
        )}
      </>
    );
  } else if (step.kind === 'adjust') {
    const g = groups[step.group];
    body = (
      <>
        <div className="copy-card copy-until">
          <p className="copy-label">{g.label ? phrase(g.label, lang) : ''}</p>
          <div className="copy-now">
            <div className="copy-now-text">
              <strong className="copy-words copy-words-long">{phrase(g.hint ?? g.label ?? '', lang)}</strong>
              <span className="copy-sub copy-example">
                {t('On this cube:', '这个魔方上是：')}{' '}
                {g.moves.map((m, i) => (
                  <Cap key={i} move={m} small />
                ))}{' '}
                {g.moves.length === 1 ? moveWordsIn(g.moves[0], lang) : ''}
                {t('. Yours may need a different turn, or none at all.', '。你的魔方可能要转别的方向，也可能不用转。')}
              </span>
            </div>
            {say}
          </div>
          {strip}
        </div>
        <div className="copy-actions copy-actions-one">
          {back}
          <button type="button" className="btn btn-gold btn-big copy-main" onClick={done}>
            <CheckIcon /> {t('Done', '做好了')}
          </button>
        </div>
      </>
    );
  } else if (step.kind === 'ask') {
    const g = groups[step.group];
    body = (
      <>
        <div className="copy-card copy-row copy-ask">
          <Mira size={44} />
          <div>
            <strong className="copy-head-line">{t('Look at your cube', '看看你的魔方')}</strong>
            <p className="copy-question">{phrase(g.until ?? '', lang)}</p>
          </div>
          {say}
        </div>
        <div className="copy-actions">
          {back}
          <button type="button" className="btn btn-big" onClick={() => answer(false)}>
            <RestartIcon /> {t('Not yet: again', '还没有，再来一次')}
          </button>
          <button type="button" className="btn btn-gold btn-big copy-main" onClick={() => answer(true)}>
            <CheckIcon /> {t('Yes!', '是的！')}
          </button>
        </div>
      </>
    );
  } else {
    body = (
      <>
        <div className="copy-card copy-row copy-done">
          <span className="copy-star">
            <StarIcon size={34} />
          </span>
          <div>
            <strong className="copy-head-line">{doneTitle}</strong>
            <p>{doneText}</p>
          </div>
          {say}
        </div>
        {after ? (
          after(back)
        ) : (
          <div className="copy-actions">
            {back}
            <button type="button" className="btn" onClick={again}>
              <RestartIcon /> {t('Copy it again', '再做一遍')}
            </button>
            {onExit && (
              <button type="button" className="btn" onClick={onExit}>
                <PlayIcon /> {t('Watch it', '看演示')}
              </button>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <div className={cx('deck copy', step.kind === 'done' && !!after && 'copy-next')} ref={root}>
      <div className="copy-top">
        <span className="copy-title">
          <HandIcon /> {t('Copy it on your cube', '用你的魔方跟着做')}
        </span>
        <div className="copy-tools">
          {canSpeak && (
            <button
              type="button"
              className={cx('chip-toggle', voice && 'chip-toggle-on')}
              aria-pressed={voice}
              aria-label={t('Read aloud', '朗读')}
              title={t('Read aloud', '朗读')}
              onClick={() => {
                const on = !voice;
                settings.set({ voice: on });
                if (on) speak(textOf(step), lang);
                else hush();
              }}
            >
              <VoiceIcon size={16} /> <span className="copy-tool-text">{voice ? t('Read aloud: on', '朗读：开') : t('Read aloud: off', '朗读：关')}</span>
            </button>
          )}
          <PaceSwitch />
          {onExit && (
            <button type="button" className="chip-toggle" onClick={onExit}>
              <CloseIcon /> {t('Stop', '停止')}
            </button>
          )}
        </div>
      </div>
      <div className="copy-body" aria-live="polite">
        {body}
      </div>
    </div>
  );
}

/** Moves to watch, with a way to copy them onto your own cube one step at a time. */
export function MovesDeck({ stage, scene, finish }: { stage: Stage | null; scene: Scene; finish?: string }) {
  const [copying, setCopying] = useState(false);
  if (copying) return <CopyDeck stage={stage} scene={scene} finish={finish} onExit={() => setCopying(false)} />;
  return (
    <DemoDeck
      stage={stage}
      scene={scene}
      onCopy={() => {
        wake();
        setCopying(true);
      }}
    />
  );
}
