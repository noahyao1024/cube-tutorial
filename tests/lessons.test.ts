import { describe, expect, it } from 'vitest';
import { parseAlg } from '../src/cube/notation';
import { pieceKind, resolvePieces } from '../src/cube/pieces';
import { STAGES, levelOf } from '../src/cube/solver';
import { CubeState } from '../src/cube/state';
import { CASES, STORY } from '../src/courses/mirror/cases';
import { FIX_READY_SCENE, FIX_STEPS } from '../src/courses/mirror/fix';
import { MIRROR_LESSONS } from '../src/courses/mirror/lessons';
import { sceneStart, sceneMoves } from '../src/courses/scene';
import type { Scene } from '../src/courses/types';

describe('mirror cube lessons', () => {
  it('every scene has a valid start, valid moves and valid piece names', () => {
    for (const lesson of MIRROR_LESSONS) {
      for (const slide of lesson.slides) {
        if (!slide.scene) continue;
        const start = sceneStart(slide.scene);
        const moves = sceneMoves(slide.scene).flatMap((p) => p.moves);
        start.clone().apply(moves);
        resolvePieces(slide.scene.glow, start);
        if (slide.task?.kind === 'follow') parseAlg(slide.task.alg).forEach((m) => CubeState.solved().apply(m));
      }
    }
  });

  it('the eight steps come in order and each ends with practice', () => {
    const steps = MIRROR_LESSONS.filter((l) => l.step);
    expect(steps.map((l) => l.id)).toEqual([...STAGES]);
    for (const lesson of steps) {
      const last = lesson.slides[lesson.slides.length - 1];
      expect(last.task).toEqual({ kind: 'practice', stage: lesson.id });
    }
  });

  it('the story cube has one more step done in every picture', () => {
    expect(STORY.states.map((s) => levelOf(CubeState.parse(s)))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('a center glows only next to the piece that ends up level with it', () => {
    const scenes = [...MIRROR_LESSONS.flatMap((l) => l.slides.map((s) => s.scene)), ...FIX_STEPS.flatMap((s) => s.looks.map((l) => l.scene))];
    let seen = 0;
    for (const scene of scenes) {
      if (!scene) continue;
      const s = sceneStart(scene);
      const glow = resolvePieces(scene.glow, s);
      const center = glow.find((i) => pieceKind(i) === 'center');
      const piece = glow.find((i) => pieceKind(i) !== 'center');
      if (center === undefined || piece === undefined || glow.length > 2) continue;
      seen++;
      const level = () => {
        const side = s.pos(center);
        const p = s.pos(piece);
        return p.some((n, axis) => n !== 0 && n === side[axis]) && s.colorAt(p, side) === s.centerColor(side);
      };
      // Before any fixed trick: once home, a corner is level with two centers, and either would pass.
      let found = level();
      for (const g of sceneMoves(scene)) {
        if (!g.adjust) break;
        s.apply(g.moves.join(' '));
        found ||= level();
      }
      expect(found, `${scene.glow?.join(' and ')}`).toBe(true);
    }
    expect(seen).toBeGreaterThanOrEqual(6);
  });

  it('the last example ends solved', () => {
    const c = CASES.twistTwo;
    expect(CubeState.parse(c.state).apply(c.parts.map((p) => p.moves).join(' ')).isSolved()).toBe(true);
  });
});

describe('fix my cube guide', () => {
  it('has one entry per step, in order, each pointing at its lesson', () => {
    expect(FIX_STEPS.map((s) => s.stage)).toEqual([...STAGES]);
    for (const step of FIX_STEPS) expect(MIRROR_LESSONS.some((l) => l.id === step.lesson && l.step)).toBe(true);
  });

  it('every goal picture shows exactly that step finished', () => {
    FIX_STEPS.forEach((step, i) => {
      expect(levelOf(sceneStart(step.goalScene)), step.stage).toBe(i + 1);
    });
  });

  it('every example starts in its own step and never undoes an earlier one', () => {
    FIX_STEPS.forEach((step, i) => {
      expect(step.looks.length).toBeGreaterThan(0);
      for (const look of step.looks) {
        if (look.done) {
          expect(look.scene).toBeUndefined();
          continue;
        }
        // In the last step the floor looks broken on purpose until the end. Checked below.
        if (step.stage === 'twist') continue;
        expect(look.scene, `${step.stage}/${look.id}`).toBeDefined();
        const start = sceneStart(look.scene);
        expect(levelOf(start), `${step.stage}/${look.id} start`).toBe(i);
        const moves = sceneMoves(look.scene).flatMap((g) => g.moves);
        expect(moves.length, `${step.stage}/${look.id} moves`).toBeGreaterThan(0);
        expect(levelOf(start.clone().apply(moves)), `${step.stage}/${look.id} end`).toBeGreaterThanOrEqual(i);
        resolvePieces(look.scene!.glow, start);
      }
    });
  });

  it('the getting-ready cube is mixed', () => {
    expect(levelOf(sceneStart(FIX_READY_SCENE))).toBe(0);
  });

  it('the last step goes corner by corner, each example picking up where the one before ends, and ends solved', () => {
    const twist = FIX_STEPS[FIX_STEPS.length - 1];
    expect(twist.looks.map((l) => l.id)).toEqual(['first', 'next', 'last']);
    const [first, next, last] = twist.looks.map((l) => l.scene!);
    const end = (scene: Scene) => sceneStart(scene).apply(sceneMoves(scene).flatMap((g) => g.moves));
    expect(levelOf(sceneStart(first))).toBe(7);
    expect(sceneStart(next).serialize()).toBe(end(first).serialize());
    expect(sceneStart(last).serialize()).toBe(end(next).serialize());
    expect(end(last).isSolved()).toBe(true);
    for (const scene of [first, next, last]) {
      expect(sceneMoves(scene).length).toBeGreaterThan(0);
      resolvePieces(scene.glow, sceneStart(scene));
    }
  });
});
