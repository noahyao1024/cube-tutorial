import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { shown } from '../scripts/visible';
import { parseAlg } from '../src/cube/notation';
import { pieceKind, pieceName, resolvePieces } from '../src/cube/pieces';
import { STAGES, levelOf } from '../src/cube/solver';
import { CubeState, FACE_VEC } from '../src/cube/state';
import { CASES, STORY } from '../src/courses/mirror/cases';
import { FIX_READY_SCENE, FIX_STEPS } from '../src/courses/mirror/fix';
import { MIRROR_LESSONS } from '../src/courses/mirror/lessons';
import { posterOf } from '../src/courses/mirror/scenes';
import { sceneStart, sceneMoves } from '../src/courses/scene';
import type { Scene } from '../src/courses/types';
import { TurnPicture } from '../src/ui/turn';
import { type Kid, LOOK, TESTS, rightOrLeft } from './kid';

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
      // The tall center on top is there to be compared with, not to be lined up.
      if (center === undefined || piece === undefined || glow.length > 2 || pieceName(center) === 'U') continue;
      seen++;
      const level = () => {
        const side = s.pos(center);
        const p = s.pos(piece);
        // "Which center sticks out as far as your edge is tall?"
        if (p[0] === 0 && side[0] !== 0) return s.colorAt(p, FACE_VEC.U) === s.centerColor(side);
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

  it('the last examples end solved', () => {
    for (const name of ['lastOnce', 'lastTwice', 'lastNone'] as const) {
      const c = CASES[name];
      expect(CubeState.parse(c.state).apply(c.parts.map((p) => p.moves).join(' ')).isSolved(), name).toBe(true);
    }
  });

  it('every turn in the lessons and the guide has a picture of its own', () => {
    const scenes = [...MIRROR_LESSONS.flatMap((l) => l.slides.map((s) => s.scene)), ...FIX_STEPS.flatMap((s) => s.looks.map((l) => l.scene))];
    const used = new Set(scenes.flatMap((scene) => sceneMoves(scene).flatMap((g) => g.moves)));
    for (const letter of 'RLUDFBdxyz') for (const suffix of ['', "'", '2']) used.add(letter + suffix);
    const pictures = new Map<string, string>();
    for (const move of used) {
      const drawn = renderToStaticMarkup(createElement(TurnPicture, { move }));
      // Two pictures that look the same would be two turns a child cannot tell apart.
      expect(pictures.get(drawn), move).toBeUndefined();
      pictures.set(drawn, move);
      expect(drawn, move).toContain('turn-gold');
      expect(drawn, move).toContain('turn-arrow');
    }
  });
});

describe('fix my cube guide', () => {
  const everyLook = FIX_STEPS.flatMap((step) => step.looks.map((look) => ({ step, look, where: `${step.stage}/${look.id}` })));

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
    for (const { step, look, where } of everyLook) {
      const i = STAGES.indexOf(step.stage);
      const start = sceneStart(look.scene);
      const moves = sceneMoves(look.scene).flatMap((g) => g.moves);
      expect(moves.length, where).toBeGreaterThan(0);
      resolvePieces(look.scene.glow, start);
      // In step 7 the bottom looks broken on purpose until every corner on top is flat. Checked below.
      if (step.stage === 'twist') continue;
      expect(levelOf(start), `${where} start`).toBe(i);
      expect(levelOf(start.clone().apply(moves)), `${where} end`).toBeGreaterThanOrEqual(i);
    }
  });

  it('step 7 breaks the bottom for a while, and its last example ends with everything whole again', () => {
    const twist = FIX_STEPS[STAGES.indexOf('twist')];
    const [corner, flat] = twist.looks.map((l) => l.scene);
    const end = (scene: Scene) => sceneStart(scene).apply(sceneMoves(scene).flatMap((g) => g.moves));
    expect(levelOf(sceneStart(corner))).toBe(6);
    expect(levelOf(end(corner))).toBeLessThan(3);
    expect(levelOf(end(flat))).toBe(7);
  });

  it('the getting-ready cube is mixed', () => {
    expect(levelOf(sceneStart(FIX_READY_SCENE))).toBe(0);
  });

  it('the picture on an answer is a picture of that answer', () => {
    for (const { step, look, where } of everyLook) {
      const { state, glow } = posterOf(look.scene);
      const piece = glow.find((i) => pieceKind(i) !== 'center') ?? 0;
      const k: Kid = { s: state, piece, random: () => 0, rejected: new Set(), cards: 0, turns: 0 };
      if (look.id.startsWith('wrong')) continue; // reached with "no", never picked from a picture
      const sees = look.id === 'right' || look.id === 'left' ? (step.stage === 'tower' ? LOOK.tower(k, true) : rightOrLeft(k, step.stage)) : LOOK[step.stage](k, step.stage !== 'middle');
      expect(sees, where).toBe(look.id);
    }
    for (const step of FIX_STEPS) {
      const k: Kid = { s: posterOf(step.goalScene).state, piece: 0, random: () => 0, rejected: new Set(), cards: 0, turns: 0 };
      expect(TESTS[step.test](k), `${step.stage} goal`).toBe(true);
    }
  });

  it('nothing hides the pieces a picture is about', () => {
    const pictures = [...everyLook.map(({ look, where }) => ({ scene: look.scene, where })), ...FIX_STEPS.map((step) => ({ scene: step.goalScene, where: `${step.stage} goal` }))];
    for (const { scene, where } of pictures) {
      const { state, glow, view } = posterOf(scene);
      // Of four pieces around the cube one is always at the back: three will do.
      const shares = glow.map((piece) => shown(state, piece, view)).sort((a, b) => b - a);
      for (const share of shares.slice(0, 3)) expect(share, where).toBeGreaterThan(1 / 3);
    }
  });

  it('the piece an example is about is in sight when it opens, and when it ends', () => {
    const examples = [
      ...everyLook.map(({ look, where }) => ({ scene: look.scene, where })),
      ...MIRROR_LESSONS.flatMap((lesson) => lesson.slides.flatMap((slide, i) => (slide.scene ? [{ scene: slide.scene, where: `${lesson.id} page ${i + 1}` }] : []))),
    ];
    let checked = 0;
    for (const { scene, where } of examples) {
      const start = sceneStart(scene);
      const about = resolvePieces(scene.glow, start).filter((i) => pieceKind(i) !== 'center');
      if (about.length !== 1 || !sceneMoves(scene).length) continue;
      checked++;
      expect(shown(start, about[0], scene.view ?? 'home'), `${where}, at the start`).toBeGreaterThan(1 / 3);
      const end = sceneMoves(scene).reduce((s, part) => s.apply(part.moves), start.clone());
      expect(shown(end, about[0], scene.end ?? scene.view ?? 'home'), `${where}, at the end`).toBeGreaterThan(1 / 3);
    }
    expect(checked).toBeGreaterThan(25);
  });
});
