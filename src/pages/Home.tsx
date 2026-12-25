import { useCallback, useEffect, useRef, useState } from 'react';
import { invertMove, parseAlg } from '../cube/notation';
import { randomScramble } from '../cube/solver';
import { CubeState } from '../cube/state';
import { mirrorLessons } from '../courses/mirror/localize';
import { useLang, useT } from '../i18n';
import { tick, wake } from '../lib/sound';
import { progress, reducedMotion, useStore } from '../lib/store';
import { href } from '../router';
import type { Stage } from '../view/Stage';
import { Mira, PlanCube, PlanPyramid, SizeBars, StepCube } from '../ui/bits';
import { CubeStage } from '../ui/CubeStage';
import { ArrowRightIcon, GogglesIcon, PlayIcon, ShuffleIcon, WandIcon } from '../ui/icons';

const OPENING = "R U' F2 L D' R' B U2 F'";

export function HomePage() {
  const [stage, setStage] = useState<Stage | null>(null);
  const [mixed, setMixed] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Every move away from the solved cube. Playing it backward solves the cube. */
  const trail = useRef<string[]>([]);
  /** Counts mixing and putting back. A new one stops the one before. */
  const job = useRef(0);
  const { done } = useStore(progress);
  const lang = useLang();
  const t = useT();
  const lessons = mirrorLessons(lang);
  const finished = lessons.filter((l) => done[`mirror/${l.id}`]).length;
  const next = lessons.find((l) => !done[`mirror/${l.id}`]) ?? lessons[0];

  const remember = (move: string) => {
    const last = trail.current[trail.current.length - 1];
    if (last === invertMove(move) && !move.includes('2')) trail.current.pop();
    else trail.current.push(move);
  };

  const fix = useCallback(
    async (quiet = false) => {
      if (!stage) return;
      const mine = ++job.current;
      setBusy(true);
      const ms = Math.max(70, Math.min(190, 2600 / Math.max(1, trail.current.length)));
      // One move at a time off the trail, so a layer swiped in the meantime is put back too.
      while (trail.current.length > 0 && job.current === mine) {
        const m = invertMove(trail.current.pop()!);
        if (!quiet) tick();
        if (!(await stage.turn(m, ms))) break;
      }
      if (job.current !== mine) return;
      setMixed(trail.current.length > 0);
      setBusy(false);
    },
    [stage],
  );

  const mix = async () => {
    if (!stage) return;
    const mine = ++job.current;
    wake();
    setBusy(true);
    setMixed(true);
    for (const m of randomScramble(Math.random, 12)) {
      remember(m);
      tick();
      if (!(await stage.turn(m, 110)) || job.current !== mine) break;
    }
    if (job.current === mine) setBusy(false);
  };

  // The page opens on a scrambled cube that pulls itself back into shape.
  useEffect(() => {
    if (!stage) return;
    stage.interactive = true;
    stage.onSwipe = (m) => {
      wake();
      remember(m);
      tick();
      setMixed(trail.current.length > 0);
      void stage.turn(m, 190);
    };
    if (reducedMotion()) return;
    stage.setState(CubeState.from(OPENING));
    trail.current = parseAlg(OPENING);
    setMixed(true);
    const timer = window.setTimeout(() => {
      if (job.current === 0) void fix(true); // unless a button was quicker
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [stage, fix]);

  return (
    <main className="page home">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">{t('Mirror cube · 10 short lessons', '镜面魔方 · 10 节小课')}</p>
          {lang === 'zh' ? (
            <h1>
              还原<span className="hero-mark">没有颜色</span>的魔方
            </h1>
          ) : (
            <h1>
              Solve the cube with <span className="hero-mark">no colors</span>
            </h1>
          )}
          <p className="lead">
            {t(
              'A mirror cube is solved by shape. Every piece has its own size, and you put each one back where it fits. Learn how, one turn at a time, on a cube you can twist yourself.',
              '镜面魔方要按形状来还原。每个块都有自己的大小，把它放回合适的位置就对了。在一个你能亲手转的魔方上，一次转一下，学会它。',
            )}
          </p>
          <div className="hero-actions">
            <a className="btn btn-gold btn-big" href={href.lesson(next.id)}>
              {finished === 0
                ? t('Start lesson 1', '开始第 1 课')
                : finished === lessons.length
                  ? t('Do a lesson again', '再上一节课')
                  : t(`Go on with “${next.title}”`, `继续学“${next.title}”`)}{' '}
              <ArrowRightIcon />
            </a>
            <a className="btn btn-big" href={href.course}>
              {t('All 10 lessons', '全部 10 节课')}
            </a>
          </div>
          <a className="hero-fix" href={href.fix}>
            <Mira size={44} />
            <span>
              <b>{t('Got a mixed-up cube at home?', '家里有打乱的魔方吗？')}</b>
              <span>{t('Fix it with me, one step at a time.', '跟着我，一步一步把它还原。')}</span>
            </span>
            <ArrowRightIcon />
          </a>
          <p className="hero-sizes">
            <SizeBars height={30} />
            <span>
              {t('Six sizes do the job of six colors:', '六种厚度代替了六种颜色：')} <b>{t('9, 13, 17, 21, 25 and 29 mm.', '9、13、17、21、25 和 29 毫米。')}</b>
            </span>
          </p>
        </div>

        <CubeStage className="hero-stage" stage={stage} onReady={setStage} options={{ orbit: 'free', float: !reducedMotion() }} sheet={t('Mirror cube · 57 mm · swipe a layer to turn it', '镜面魔方 · 57 毫米 · 划动一层来转它')}>
          <div className="deck deck-hero">
            <button type="button" className="btn" onClick={() => void mix()} disabled={!stage || busy}>
              <ShuffleIcon /> {t('Mix it up', '打乱')}
            </button>
            <button type="button" className="btn btn-gold" onClick={() => void fix()} disabled={busy || !mixed}>
              <WandIcon /> {t('Put it back', '还原')}
            </button>
          </div>
        </CubeStage>
      </section>

      <section className="shelf" aria-labelledby="shelf-title">
        <h2 id="shelf-title">{t('Pick a cube', '选一个魔方')}</h2>
        <div className="shelf-grid">
          <a className="cube-card cube-card-open" href={href.course}>
            <StepCube all size={96} />
            <div>
              <h3>{t('Mirror cube', '镜面魔方')}</h3>
              <p>{t('All gold, six sizes. Solve it by shape in 8 steps.', '全是金色，六种厚度。按形状分 8 步还原。')}</p>
              <span className="cube-card-meta">{t(`${finished} of ${lessons.length} lessons done`, `已学完 ${finished} / ${lessons.length} 课`)}</span>
            </div>
            <span className="cube-card-go">
              {t('Open', '打开')} <ArrowRightIcon />
            </span>
          </a>
          <div className="cube-card cube-card-plan">
            <PlanCube n={3} size={84} />
            <div>
              <h3>{t('3×3 cube', '三阶魔方')}</h3>
              <p>{t('The classic, with six colors.', '最经典的魔方，有六种颜色。')}</p>
              <span className="cube-card-meta">{t('On the drawing board', '正在设计')}</span>
            </div>
          </div>
          <div className="cube-card cube-card-plan">
            <PlanCube n={2} size={84} />
            <div>
              <h3>{t('2×2 cube', '二阶魔方')}</h3>
              <p>{t('Small, quick, all corners.', '小巧好转，全是角块。')}</p>
              <span className="cube-card-meta">{t('On the drawing board', '正在设计')}</span>
            </div>
          </div>
          <div className="cube-card cube-card-plan">
            <PlanPyramid size={84} />
            <div>
              <h3>{t('Pyramid', '金字塔魔方')}</h3>
              <p>{t('Four sides and pointy tips.', '四个面，尖尖的角。')}</p>
              <span className="cube-card-meta">{t('On the drawing board', '正在设计')}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="how" aria-labelledby="how-title">
        <h2 id="how-title">{t('How a lesson works', '一节课怎么上')}</h2>
        <ol className="how-list">
          <li>
            <span className="how-icon">
              <PlayIcon />
            </span>
            <h3>{t('Watch', '看')}</h3>
            <p>{t('Every idea comes with a 3D example. Play it, pause it, or step through it one turn at a time.', '每个方法都有 3D 示范。可以播放、暂停，也可以一下一下地看。')}</p>
          </li>
          <li>
            <span className="how-icon">
              <ShuffleIcon />
            </span>
            <h3>{t('Try', '试')}</h3>
            <p>{t('Then you get a fresh cube. Swipe its layers yourself. A coach follows along and shows the next move when you are stuck.', '然后你会得到一个新魔方，自己动手划着转。教练一直陪着你，卡住的时候会告诉你下一步。')}</p>
          </li>
          <li>
            <span className="how-icon">
              <GogglesIcon size={24} />
            </span>
            <h3>{t('Check', '查')}</h3>
            <p>{t('Not sure which piece is which? X-ray goggles paint every size in its own color.', '分不清哪块是哪块？透视眼镜会给每种厚度涂上不同的颜色。')}</p>
          </li>
        </ol>
      </section>
    </main>
  );
}
