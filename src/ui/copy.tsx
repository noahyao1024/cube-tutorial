// "Copy it on my cube": the screen shows one thing to do at a time, turning it over
// and over, and waits while the learner does it on their own cube. Now and then it
// asks what their cube looks like. See courses/copy.ts for the steps themselves.

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { isHalfTurn, isRotation } from '../cube/notation';
import { ALL_PIECES, pieceKind, resolvePieces } from '../cube/pieces';
import { CopyPlan, type CopyStep, afterWrongWay } from '../courses/copy';
import { CHECK_FIRST } from '../courses/mirror/fix';
import { sceneMoves, sceneStart } from '../courses/scene';
import type { Scene } from '../courses/types';
import { chantOf, moveWordsIn, phrase, useLang, useT } from '../i18n';
import { useAwake } from '../lib/awake';
import { chime, tick, wake } from '../lib/sound';
import { hush, speak } from '../lib/speech';
import { PACE_MS, fixAt, fixProgress, reducedMotion, setKnown, settings, useStore } from '../lib/store';
import { go as goTo, href } from '../router';
import { Copier } from '../view/Copier';
import type { Stage } from '../view/Stage';
import { useCalm, useInView } from './ask';
import { Cap, Mira, cx } from './bits';
import { DemoDeck, PaceSwitch, useEndView } from './decks';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CloseIcon, HandIcon, PlayIcon, RestartIcon, SearchIcon, StarIcon } from './icons';
import { SayButton, VoiceSwitch } from './voice';

/** What the "Fix my cube" guide adds: it knows where to go when something does not fit. */
export interface Guide {
  /** The answers to what the last card asks, or a button to go on. */
  after: ReactNode;
  /** An extra line on the first card. */
  intro?: string;
  /** Go on with another example of this step: what "no" means at some questions. */
  onLook: (id: string) => void;
  /** Ask the step's question again. */
  onAgain: () => void;
}

interface CopyProps {
  stage: Stage | null;
  scene: Scene;
  guide?: Guide;
  /** The step the example is about, when it is not the guide that shows it. */
  lessonStep?: number;
  /** Leave copying. */
  onExit: () => void;
  /** Leaving means: watch the example instead. */
  watch?: boolean;
  /** Called once, when the last step is done. */
  onFinish?: () => void;
  /** Said on the last card. */
  finish?: string;
  /** Where to begin: a place saved with `onStep`. */
  from?: CopyStep | null;
  /** Called with every new step. */
  onStep?: (step: CopyStep) => void;
}

/** Open "Check my cube" in the guide. From a lesson: with the step it teaches. */
export function checkMyCube(step?: number): void {
  wake();
  hush();
  if (step) fixAt(step);
  // In the step with the flat corners the bottom looks broken, and it is not. Say so first.
  fixProgress.set({ check: fixProgress.get().step === 7 ? 0 : CHECK_FIRST });
  goTo(href.fix);
}

export function CopyDeck({ stage, scene, guide, lessonStep, onExit, watch, onFinish, finish, from, onStep }: CopyProps) {
  const lang = useLang();
  const t = useT();
  const { pace, known } = useStore(settings);
  const groups = useMemo(() => sceneMoves(scene), [scene]);
  const plan = useMemo(() => new CopyPlan(groups, new Set(known)), [groups, known]);
  // In the guide the answer that was just tapped is the preparation.
  const [step, setStep] = useState<CopyStep>(() => (from && plan.has(from) ? from : guide ? plan.enter(0) : { kind: 'ready' }));
  /** The panel for "Oops" or "That does not work" is open. */
  const [help, setHelp] = useState(false);
  const copier = useRef<Copier | null>(null);
  const finished = useRef(step.kind === 'done');
  const root = useRef<HTMLDivElement>(null);
  // A glowing center is only there to compare with: it is not a piece to find.
  const glowing = useMemo(() => resolvePieces(scene.glow, sceneStart(scene)).filter((i) => pieceKind(i) !== 'center').length, [scene]);
  useAwake();
  useInView(root, `${JSON.stringify(step)}${help}`);
  useEndView(stage, scene, step.kind === 'done');
  const calm = useCalm(step);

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
      ? t('Hold your cube with the tall center on top. Find the piece that looks like the pink one.', '拿好魔方，让最高的中心块朝上。在你的魔方上找到和粉色那块一样的块。')
      : t('Hold your cube with the tall center on top.', '拿好魔方，让最高的中心块朝上。');

  const doneText = finish ?? t('Nice work! Does your cube look like the one up here?', '做得真好！你的魔方和上面这个一样了吗？');

  const lostText = (g: number): string =>
    groups[g].no
      ? t('No problem, that happens! We take it out and try again.', '没关系，常有的事！把它取出来，再来一次。')
      : t('One turn went another way. That happens to everyone! Answer a few questions, and we find the right step.', '可能有一下转错了，每个人都会这样！回答几个问题，我们就能找到该做的那一步。');

  /** What a group is for. Said once, when the same words come again and again. */
  const hintOf = (g: number): string => (groups[g].hint && groups[g].hint !== groups[g - 1]?.hint ? phrase(groups[g].hint ?? '', lang) : '');

  const sep = t('. ', '。');
  const end = (text: string) => (/[.!?。！？]$/.test(text) ? text : `${text}${sep.trim()}`);
  const textOf = (s: CopyStep): string => {
    switch (s.kind) {
      case 'ready':
        return readyText;
      case 'move': {
        const g = groups[s.group];
        const words = end(moveWordsIn(plan.moves[s.at], lang));
        if (s.at !== plan.starts[s.group] || !g.label) return words;
        return `${end(phrase(g.label, lang))} ${words}`;
      }
      case 'trick': {
        const g = groups[s.group];
        const one = g.moves.slice(0, g.moves.length / (g.times ?? 1));
        return `${end(phrase(`${g.label}${(g.times ?? 1) > 1 ? ` ×${g.times}` : ''}`, lang))} ${end(chantOf(one, lang))}`;
      }
      case 'adjust':
        return phrase(groups[s.group].hint ?? groups[s.group].label ?? '', lang);
      case 'ask':
        return phrase(groups[s.group].until ?? '', lang);
      case 'lost':
        return lostText(s.group);
      default:
        return doneText;
    }
  };

  /** Move on. Called from taps, so the voice is allowed to speak. */
  const go = (next: CopyStep) => {
    wake();
    setHelp(false);
    setStep(next);
    onStep?.(next);
    speak(textOf(next), lang);
  };

  // In the guide the first card comes right after a tap on an answer, so it is read aloud too.
  useEffect(() => {
    if (guide && !from) speak(textOf(step), lang);
    // Only when the example opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const done = () => {
    tick();
    go(plan.next(step));
  };

  const goBack = () => {
    const before = plan.back(step);
    if (before.kind === 'ready' && guide) guide.onAgain();
    else go(before);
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
        // A question needs a real answer: "yes" or "not yet" is tapped. A key held down counts once.
        if (step.kind !== 'ask' && step.kind !== 'lost' && !event.repeat) done();
      } else if (event.key === 'ArrowLeft' && step.kind !== 'ready') {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) goBack();
      } else if (event.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const back = (
    <button type="button" className="btn" onClick={goBack}>
      <ArrowLeftIcon /> {t('Back', '上一步')}
    </button>
  );
  const main = (label: string, onClick: () => void, icon: ReactNode = <CheckIcon />) => (
    <button type="button" className="btn btn-gold btn-big copy-main" onClick={onClick}>
      {icon} {label}
    </button>
  );
  const checkUp = () => checkMyCube(lessonStep);
  const check = (
    <button type="button" className="btn btn-small" onClick={checkUp}>
      <SearchIcon /> {t('Check my cube', '检查我的魔方')}
    </button>
  );
  const helpButton = (label: string) => (
    <button type="button" className={cx('btn btn-quiet', help && 'btn-pressed')} onClick={() => setHelp(!help)} aria-expanded={help}>
      {label}
    </button>
  );
  const first = guide?.intro && plan.movesBefore(step) === 0 && step.kind !== 'done' && <p className="copy-intro">{guide.intro}</p>;

  let body: ReactNode;
  if (step.kind === 'ready') {
    body = (
      <>
        <div className="copy-card copy-row copy-ready">
          <Mira size={44} />
          <div>
            <strong className="copy-head-line">{t('Get your cube ready', '准备好你的魔方')}</strong>
            <p>{readyText}</p>
            <p className="copy-sub">{t('You see one turn at a time. Do it on your cube, then press Done.', '每次只出现一下。在你的魔方上转好，然后按“做好了”。')}</p>
          </div>
        </div>
        <div className="copy-actions">{main(t("I'm ready", '准备好了'), done, <ArrowRightIcon />)}</div>
      </>
    );
  } else if (step.kind === 'move' || step.kind === 'trick') {
    const g = groups[step.group];
    const trick = !!g.trick && !!g.label;
    const row = plan.round(step.group);
    const place = step.kind === 'move' ? plan.place(step) : { index: 1, of: g.moves.length / (g.times ?? 1), time: 1, times: 1 };
    const [time, times] = row.of > 1 ? [row.index, row.of] : [place.time, place.times];
    const one = g.moves.slice((place.time - 1) * place.of, place.time * place.of);
    const hint = hintOf(step.group);
    const label = [
      g.label && phrase(step.kind === 'trick' && (g.times ?? 1) > 1 ? `${g.label} ×${g.times}` : g.label, lang),
      times > 1 && t(`time ${time} of ${times}`, `第 ${time} 遍，共 ${times} 遍`),
    ].filter(Boolean);
    if (step.kind === 'trick') {
      body = (
        <>
          <div className="copy-card">
            <p className="copy-label">{label.join(' · ')}</p>
            <div className="copy-now">
              <div className="copy-trick">
                {one.map((move, i) => (
                  <Cap key={i} move={move} word />
                ))}
              </div>
              <SayButton text={textOf(step)} />
            </div>
            {(g.times ?? 1) > 1 && <p className="copy-sub">{t(`All of this ${g.times} times.`, `这一整串做 ${g.times} 遍。`)}</p>}
            {hint && <p className="copy-sub">{hint}</p>}
            <button
              type="button"
              className="link"
              onClick={() => {
                setKnown(g.label!, false);
                go({ kind: 'move', group: step.group, at: plan.starts[step.group], ...(step.round ? { round: step.round } : {}) });
              }}
            >
              {t('Show me one turn at a time', '一下一下地教我')}
            </button>
          </div>
          <div className="copy-actions copy-actions-one">
            {back}
            {main(t('Done', '做好了'), done)}
          </div>
        </>
      );
    } else {
      const move = plan.moves[step.at];
      const start = place.index === 1 && place.time === 1;
      body = (
        <>
          <div className="copy-card">
            <p className="copy-label">
              {label.join(' · ')}
              {place.of > 1 && <span className="copy-count"> · {t(`turn ${place.index} of ${place.of}`, `第 ${place.index} 下，共 ${place.of} 下`)}</span>}
            </p>
            <div className="copy-now">
              <Cap move={move} size="big" />
              <div className="copy-now-text">
                <strong className="copy-words">{moveWordsIn(move, lang)}</strong>
                {start && hint ? (
                  <span className="copy-sub">{hint}</span>
                ) : isRotation(move) ? (
                  <span className="copy-sub">{t('Turn the whole cube in your hands. The tall center stays on top.', '在手里转动整个魔方。最高的中心块一直朝上。')}</span>
                ) : (
                  isHalfTurn(move) && <span className="copy-sub">{t('Two turns, the same way.', '往同一个方向转两下。')}</span>
                )}
              </div>
              <SayButton text={textOf(step)} />
            </div>
            {place.of > 1 && (
              <div className="copy-strip" aria-hidden="true">
                {one.map((m, i) => (
                  <Cap key={i} move={m} state={i < place.index - 1 ? 'done' : i === place.index - 1 ? 'next' : 'idle'} />
                ))}
              </div>
            )}
            {trick && start && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  setKnown(g.label!, true);
                  go({ kind: 'trick', group: step.group, ...(step.round ? { round: step.round } : {}) });
                }}
              >
                {t(`I know the ${g.label}!`, `我会${phrase(g.label!, 'zh')}了！`)}
              </button>
            )}
          </div>
          {first}
          <div className="copy-actions copy-actions-one">
            {back}
            {helpButton(t('Oops', '转错了'))}
            {main(t('Done', '做好了'), done)}
          </div>
          {help && (
            <div className="copy-help">
              {isHalfTurn(move) ? (
                <p>{t('Count again: it is two turns, the same way.', '再数一数：要往同一个方向转两下。')}</p>
              ) : (
                <>
                  <p>
                    {t('Turned it the wrong way? Then do this turn two times:', '转反了？那就这样转两下：')}{' '}
                    {afterWrongWay(move).map((m, i) => (
                      <Cap key={i} move={m} size="small" />
                    ))}{' '}
                    {end(moveWordsIn(move, lang))}
                  </p>
                  {!isRotation(move) && <p>{t('Turned another side? Turn that side back first.', '转错边了？先把那一边转回来。')}</p>}
                </>
              )}
              <p>
                {t('Not sure what went wrong?', '不知道哪里错了？')} {check}
              </p>
            </div>
          )}
        </>
      );
    }
  } else if (step.kind === 'adjust') {
    const g = groups[step.group];
    body = (
      <>
        <div className="copy-card copy-until">
          <p className="copy-label">{g.label ? phrase(g.label, lang) : ''}</p>
          <div className="copy-now">
            <strong className="copy-words copy-words-long">{phrase(g.hint ?? g.label ?? '', lang)}</strong>
            <SayButton text={textOf(step)} />
          </div>
          <div className="copy-example">
            {g.moves.map((m, i) => (
              <Cap key={i} move={m} />
            ))}
            <span className="copy-sub">
              {t('That is what this cube needs. Yours may need another turn, or none at all.', '上面这个魔方是这样转的。你的魔方可能要转别的方向，也可能不用转。')}
            </span>
          </div>
        </div>
        {first}
        <div className="copy-actions copy-actions-one">
          {back}
          {helpButton(t('It does not work', '做不到'))}
          {main(t('Done', '做好了'), done)}
        </div>
        {help && (
          <div className="copy-help">
            <p>{t('Did you try all four ways round?', '四个方向都试过了吗？')}</p>
            {g.never && guide ? (
              <p>
                {phrase(g.never, lang)}{' '}
                <button type="button" className="btn btn-small" onClick={guide.onAgain}>
                  <ArrowLeftIcon /> {t('Pick another one', '换一个')}
                </button>
              </p>
            ) : (
              <p>
                {t('Still no? Then one turn went another way before.', '还是不行？那可能是前面有一下转错了。')} {check}
              </p>
            )}
          </div>
        )}
      </>
    );
  } else if (step.kind === 'ask') {
    const g = groups[step.group];
    const more = (step.round ?? 1) < (g.most ?? 1);
    body = (
      <>
        <div className="copy-card copy-row copy-ask">
          <Mira size={44} />
          <div>
            <strong className="copy-question">{phrase(g.until ?? '', lang)}</strong>
          </div>
          <SayButton text={textOf(step)} />
        </div>
        <div className="copy-actions copy-actions-two">
          <button type="button" className="btn btn-big" onClick={() => go(plan.answer(step, false))}>
            {more ? <RestartIcon /> : <CloseIcon />} {more ? t('Not yet', '还没有') : t('No', '不是')}
          </button>
          <button type="button" className="btn btn-gold btn-big" onClick={() => go(plan.answer(step, true))}>
            <CheckIcon /> {t('Yes', '是的')}
          </button>
        </div>
      </>
    );
  } else if (step.kind === 'lost') {
    const no = guide && groups[step.group].no;
    body = (
      <>
        <div className="copy-card copy-row">
          <Mira size={44} />
          <div>
            <p className="copy-lost">{lostText(step.group)}</p>
          </div>
          <SayButton text={textOf(step)} />
        </div>
        <div className="copy-actions">
          {back}
          {no ? main(t('Go on', '继续'), () => guide.onLook(no), <ArrowRightIcon />) : main(t('Check my cube', '检查我的魔方'), checkUp, <SearchIcon />)}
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
          <strong className="copy-question">{doneText}</strong>
          <SayButton text={doneText} />
        </div>
        {guide ? (
          <>
            {guide.after}
            <div className="copy-foot">
              <button type="button" className="link" onClick={goBack}>
                {t('One step back', '退一步')}
              </button>
              <button type="button" className="link" onClick={checkUp}>
                {t('My cube looks different', '我的魔方不是这样')}
              </button>
            </div>
          </>
        ) : (
          <div className="copy-actions">
            {back}
            <button
              type="button"
              className="btn"
              onClick={() => {
                finished.current = false;
                go(plan.enter(0));
              }}
            >
              <RestartIcon /> {t('Do it again', '再做一遍')}
            </button>
          </div>
        )}
      </>
    );
  }

  const share = plan.moves.length ? plan.movesBefore(step) / plan.moves.length : 0;
  return (
    <div className={cx('deck copy', step.kind === 'done' && !!guide && 'copy-next')} ref={root} onClickCapture={calm}>
      <div className="copy-top">
        <span className="copy-title">
          <HandIcon /> {t('Your cube', '你的魔方')}
        </span>
        <div className="copy-tools">
          <VoiceSwitch text={textOf(step)} />
          <PaceSwitch />
          <button type="button" className="chip-toggle" onClick={onExit}>
            {watch ? <PlayIcon /> : <CloseIcon />} {watch ? t('Just watch', '只看示范') : t('Stop', '停止')}
          </button>
        </div>
      </div>
      <div className="copy-bar" aria-hidden="true">
        <span style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
      <div className="copy-body" aria-live="polite">
        {body}
      </div>
    </div>
  );
}

/** Moves to watch, with a way to copy them onto your own cube one step at a time. */
export function MovesDeck({ stage, scene, finish, step }: { stage: Stage | null; scene: Scene; finish?: string; step?: number }) {
  const [copying, setCopying] = useState(false);
  if (copying) return <CopyDeck stage={stage} scene={scene} finish={finish} lessonStep={step} watch onExit={() => setCopying(false)} />;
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
