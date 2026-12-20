import { describe, expect, it } from 'vitest';
import { parseAlg } from '../src/cube/notation';
import { resolvePieces } from '../src/cube/pieces';
import { STAGES, levelOf } from '../src/cube/solver';
import { CubeState } from '../src/cube/state';
import { CASES, STORY } from '../src/courses/mirror/cases';
import { MIRROR_LESSONS } from '../src/courses/mirror/lessons';
import { sceneStart, sceneMoves } from '../src/courses/scene';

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

  it('the last example ends solved', () => {
    const c = CASES.twistTwo;
    expect(CubeState.parse(c.state).apply(c.parts.map((p) => p.moves).join(' ')).isSolved()).toBe(true);
  });
});
