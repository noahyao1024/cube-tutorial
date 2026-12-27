import { useState } from 'react';
import { Practice } from '../cube/practice';
import { STAGES, levelOf, randomScramble, stageIndex } from '../cube/solver';
import { CubeState } from '../cube/state';
import { tick, wake } from '../lib/sound';
import { settings, useStore } from '../lib/store';
import { href } from '../router';
import { stageName, useT } from '../i18n';
import type { Stage } from '../view/Stage';
import { Confetti, cx } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { CoachBox, LettersSwitch, MovePad, PaceSwitch, useCoach } from '../ui/decks';
import { ArrowHintIcon, ArrowLeftIcon, CheckIcon, PauseIcon, PlayIcon, RestartIcon, ShuffleIcon, UndoIcon } from '../ui/icons';

const newSession = (state: CubeState, coached: boolean): Practice => new Practice(state, { goalLevel: 8, protect: coached });

export function PlaygroundPage() {
  const [stage, setStage] = useState<Stage | null>(null);
  const [coached, setCoached] = useState(false);
  const [session, setSession] = useState(() => newSession(CubeState.solved(), false));
  const [mixing, setMixing] = useState(false);
  const [burst, setBurst] = useState(0);
  const s = useStore(settings);
  const t = useT();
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
      <nav className="lesson-bar" aria-label={t('Playground', '自由玩')}>
        <a className="back" href={href.course}>
          <ArrowLeftIcon /> {t('All lessons', '全部课程')}
        </a>
        <ol className="steps" aria-label={t('Steps done', '完成的步骤')}>
          {STAGES.map((id, i) => (
            <li key={id} className={cx(level > i && 'step-done', !session.done && working === i && 'step-now')} title={stageName(id, s.lang)}>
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
          sheet={t('Playground · swipe a layer, drag the background to look around', '自由玩 · 划动一层来转，拖动背景来转着看')}
          tools={
            <button type="button" className="tool" onClick={() => settings.set({ skin: s.skin === 'gold' ? 'silver' : 'gold' })} title={t("Change the cube's finish", '换魔方的颜色')}>
              <span className={cx('swatch', `swatch-${s.skin}`)} />
              <span>{s.skin === 'gold' ? t('Gold', '金色') : t('Silver', '银色')}</span>
            </button>
          }
        >
          <div className="deck">
            <div className="deck-row deck-buttons">
              <button type="button" className="btn btn-gold" onClick={() => void scramble()} disabled={!stage || mixing || coach.watching}>
                <ShuffleIcon /> {t('Mix it up', '打乱')}
              </button>
              <button type="button" className="btn" onClick={coach.undo} disabled={!session.canUndo || mixing || coach.watching}>
                <UndoIcon /> {t('Undo', '退一步')}
              </button>
              <button type="button" className="btn" onClick={reset} disabled={mixing}>
                <RestartIcon /> {t('Start over', '重新开始')}
              </button>
            </div>
            <MovePad onMove={coach.move} want={coached && !session.done ? session.expected() : null} tilt />
          </div>
        </CubeStage>

        <article className="notebook">
          <p className="eyebrow">{t('Mirror cube', '镜面魔方')}</p>
          <h1>{t('Playground', '自由玩')}</h1>
          {session.done ? (
            <p>
              {coach.won
                ? t('Smooth on all six sides. You solved it!', '六个面都平平整整。你还原了！')
                : t('The cube is solved. Press “Mix it up”, then put it back together.', '魔方是好的。按“打乱”，然后把它拼回来。')}
            </p>
          ) : (
            <p>
              {level === 0 ? t('Nothing built yet.', '还什么都没拼好。') : t(`${level} of 8 steps built.`, `8 步里已经完成了 ${level} 步。`)}
              {t(' ', '')}
              {coached ? t('The coach shows one small job at a time.', '小教练每次只给你一件小事。') : t('Solve it your own way, or switch the coach on.', '用你自己的办法拼，或者打开小教练。')}
            </p>
          )}

          <div className="play-switches">
            <button type="button" className={cx('chip-toggle', coached && 'chip-toggle-on')} aria-pressed={coached} onClick={toggleCoach}>
              <CheckIcon size={18} /> {coached ? t('Coach on', '小教练：开') : t('Coach off', '小教练：关')}
            </button>
            <button type="button" className={cx('chip-toggle', s.arrows && 'chip-toggle-on')} aria-pressed={s.arrows} onClick={() => settings.set({ arrows: !s.arrows })}>
              <ArrowHintIcon /> {s.arrows ? t('Arrow hints on', '箭头提示：开') : t('Arrow hints off', '箭头提示：关')}
            </button>
            <LettersSwitch />
          </div>

          {coached && !session.done && (
            <CoachBox session={session} coach={coach} label={current ? t(`Step ${working + 1} · ${stageName(STAGES[working], 'en')}`, `第 ${working + 1} 步 · ${stageName(STAGES[working], 'zh')}`) : t('Get ready', '准备')} />
          )}

          {!session.done && (
            <div className="watch">
              <button type="button" className="btn btn-blue" onClick={watch} disabled={mixing}>
                {coach.watching ? <PauseIcon /> : <PlayIcon />} {coach.watching ? t('Pause', '暂停') : t('Watch it solve', '看它自己还原')}
              </button>
              <PaceSwitch />
            </div>
          )}

          <ul className="keys">
            <li>
              <b>{t('Swipe', '划动')}</b>
              {t(' a layer to turn it.', '一层，就能转它。')}
            </li>
            <li>
              <b>{t('Drag', '拖动')}</b>
              {t(' the blue background to look around.', '蓝色背景，就能转着看。')}
            </li>
            {s.letters && (
              <li>
                <b>{t('Keys', '键盘')}</b>
                {t(' U D L R F B turn the sides. Hold Shift to go the other way.', '：U D L R F B 转各个面。按住 Shift 就反着转。')}
              </li>
            )}
          </ul>
        </article>
      </div>
      <Confetti burst={burst} />
    </main>
  );
}
