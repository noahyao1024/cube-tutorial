import { useCallback, useEffect, useRef, useState } from 'react';
import { invertAlg, invertMove, parseAlg } from '../cube/notation';
import { randomScramble } from '../cube/solver';
import { CubeState } from '../cube/state';
import { MIRROR_LESSONS } from '../courses/mirror/lessons';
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
  const trail = useRef<string[]>([]);
  const { done } = useStore(progress);
  const finished = MIRROR_LESSONS.filter((l) => done[`mirror/${l.id}`]).length;
  const next = MIRROR_LESSONS.find((l) => !done[`mirror/${l.id}`]) ?? MIRROR_LESSONS[0];

  const remember = (move: string) => {
    const last = trail.current[trail.current.length - 1];
    if (last === invertMove(move) && !move.includes('2')) trail.current.pop();
    else trail.current.push(move);
  };

  const fix = useCallback(
    async (quiet = false) => {
      if (!stage) return;
      setBusy(true);
      const moves = invertAlg(trail.current);
      trail.current = [];
      const ms = Math.max(70, Math.min(190, 2600 / Math.max(1, moves.length)));
      for (const m of moves) {
        if (!quiet) tick();
        if (!(await stage.turn(m, ms))) break;
      }
      setMixed(false);
      setBusy(false);
    },
    [stage],
  );

  const mix = async () => {
    if (!stage) return;
    wake();
    setBusy(true);
    setMixed(true);
    for (const m of randomScramble(Math.random, 12)) {
      remember(m);
      tick();
      if (!(await stage.turn(m, 110))) break;
    }
    setBusy(false);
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
    const timer = window.setTimeout(() => void fix(true), 1100);
    return () => window.clearTimeout(timer);
  }, [stage, fix]);

  return (
    <main className="page home">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Mirror cube · 10 short lessons</p>
          <h1>
            Solve the cube with <span className="hero-mark">no colors</span>
          </h1>
          <p className="lead">A mirror cube is solved by shape. Every piece has its own size, and you put each one back where it fits. Learn how, one turn at a time, on a cube you can twist yourself.</p>
          <div className="hero-actions">
            <a className="btn btn-gold btn-big" href={href.lesson(next.id)}>
              {finished === 0 ? 'Start lesson 1' : finished === MIRROR_LESSONS.length ? 'Do a lesson again' : `Go on with “${next.title}”`} <ArrowRightIcon />
            </a>
            <a className="btn btn-big" href={href.course}>
              See all 10 lessons
            </a>
          </div>
          <a className="hero-fix" href={href.fix}>
            <Mira size={44} />
            <span>
              <b>Got a mixed-up cube at home?</b>
              <span>Fix it with me, one step at a time.</span>
            </span>
            <ArrowRightIcon />
          </a>
          <p className="hero-sizes">
            <SizeBars height={30} />
            <span>
              Six sizes do the job of six colors: <b>9, 13, 17, 21, 25 and 29 mm.</b>
            </span>
          </p>
        </div>

        <CubeStage className="hero-stage" stage={stage} onReady={setStage} options={{ orbit: 'free', float: !reducedMotion() }} sheet="Mirror cube · 57 mm · swipe a layer to turn it">
          <div className="deck deck-hero">
            <button type="button" className="btn" onClick={() => void mix()} disabled={busy}>
              <ShuffleIcon /> Mix it up
            </button>
            <button type="button" className="btn btn-gold" onClick={() => void fix()} disabled={busy || !mixed}>
              <WandIcon /> Put it back
            </button>
          </div>
        </CubeStage>
      </section>

      <section className="shelf" aria-labelledby="shelf-title">
        <h2 id="shelf-title">Pick a cube</h2>
        <div className="shelf-grid">
          <a className="cube-card cube-card-open" href={href.course}>
            <StepCube all size={96} />
            <div>
              <h3>Mirror cube</h3>
              <p>All gold, six sizes. Solve it by shape in 8 steps.</p>
              <span className="cube-card-meta">
                {finished} of {MIRROR_LESSONS.length} lessons done
              </span>
            </div>
            <span className="cube-card-go">
              Open <ArrowRightIcon />
            </span>
          </a>
          <div className="cube-card cube-card-plan">
            <PlanCube n={3} size={84} />
            <div>
              <h3>3×3 cube</h3>
              <p>The classic, with six colors.</p>
              <span className="cube-card-meta">On the drawing board</span>
            </div>
          </div>
          <div className="cube-card cube-card-plan">
            <PlanCube n={2} size={84} />
            <div>
              <h3>2×2 cube</h3>
              <p>Small, quick, all corners.</p>
              <span className="cube-card-meta">On the drawing board</span>
            </div>
          </div>
          <div className="cube-card cube-card-plan">
            <PlanPyramid size={84} />
            <div>
              <h3>Pyramid</h3>
              <p>Four sides and pointy tips.</p>
              <span className="cube-card-meta">On the drawing board</span>
            </div>
          </div>
        </div>
      </section>

      <section className="how" aria-labelledby="how-title">
        <h2 id="how-title">How a lesson works</h2>
        <ol className="how-list">
          <li>
            <span className="how-icon">
              <PlayIcon />
            </span>
            <h3>Watch</h3>
            <p>Every idea comes with a 3D example. Play it, pause it, or step through it one turn at a time.</p>
          </li>
          <li>
            <span className="how-icon">
              <ShuffleIcon />
            </span>
            <h3>Try</h3>
            <p>Then you get a fresh cube. Swipe its layers yourself. A coach follows along and shows the next move when you are stuck.</p>
          </li>
          <li>
            <span className="how-icon">
              <GogglesIcon size={24} />
            </span>
            <h3>Check</h3>
            <p>Not sure which piece is which? X-ray goggles paint every size in its own color.</p>
          </li>
        </ol>
      </section>
    </main>
  );
}
