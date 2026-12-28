import { describe, expect, it } from 'vitest';
import { STAGES, STAGE_NAMES, practiceState, randomScramble, seededRandom, solve } from '../src/cube/solver';
import { CubeState } from '../src/cube/state';
import { CASES } from '../src/courses/mirror/cases';
import { FIX_STEPS } from '../src/courses/mirror/fix';
import { FIX_ZH } from '../src/courses/mirror/fix.zh';
import { MIRROR_LESSONS } from '../src/courses/mirror/lessons';
import { MIRROR_ZH } from '../src/courses/mirror/lessons.zh';
import { fixSteps, mirrorLessons } from '../src/courses/mirror/localize';
import { sceneMoves } from '../src/courses/scene';
import type { Scene } from '../src/courses/types';
import { chantOf, hasPhrase, moveWordsIn, phrase, stageName } from '../src/i18n';

const MOVES = ['U', 'D', 'd', 'L', 'R', 'F', 'B', 'x', 'y', 'z'].flatMap((f) => [f, `${f}'`, `${f}2`]);

/** Latin words left in Chinese text, once the `moves` in backticks are taken out. Single letters (U, R…) are fine. */
function englishIn(text: string): string[] {
  return text.replace(/`[^`]*`/g, '').match(/[A-Za-z]{2,}/g) ?? [];
}

function allZhText(): string[] {
  const out: string[] = [];
  for (const lesson of mirrorLessons('zh')) {
    out.push(lesson.title, lesson.blurb);
    for (const slide of lesson.slides) {
      out.push(slide.title, ...slide.body);
      if (slide.tip) out.push(slide.tip);
      if (slide.task?.kind === 'follow') out.push(phrase(slide.task.name, 'zh'));
      if (slide.task?.kind === 'quiz') out.push(slide.task.question, slide.task.why, ...slide.task.options);
    }
  }
  for (const step of fixSteps('zh')) {
    out.push(step.title, step.goal, step.test, step.ask, step.yes);
    if (step.tip) out.push(step.tip);
    for (const look of step.looks) {
      out.push(look.label, look.check);
      if (look.hint) out.push(look.hint);
    }
  }
  return out;
}

describe('Chinese lessons', () => {
  it('every lesson has a translation with the same pages', () => {
    for (const lesson of MIRROR_LESSONS) {
      const zh = MIRROR_ZH[lesson.id];
      expect(zh, lesson.id).toBeDefined();
      expect(zh.slides.length, lesson.id).toBe(lesson.slides.length);
      lesson.slides.forEach((slide, i) => {
        const where = `${lesson.id} page ${i + 1}`;
        const z = zh.slides[i];
        expect(z.body.length, where).toBe(slide.body.length);
        expect(!!z.tip, where).toBe(!!slide.tip);
        if (slide.task?.kind === 'follow') expect(hasPhrase(slide.task.name), where).toBe(true);
        if (slide.task?.kind === 'quiz') {
          expect(z.quiz, where).toBeDefined();
          expect(z.quiz?.options.length, where).toBe(slide.task.options.length);
        }
      });
    }
  });

  it('the moves in backticks are the same as in English', () => {
    const ticks = (text: string) => text.match(/`[^`]*`/g) ?? [];
    MIRROR_LESSONS.forEach((lesson, l) => {
      const zh = mirrorLessons('zh')[l];
      lesson.slides.forEach((slide, i) => {
        const en = [...slide.body, slide.tip ?? ''].flatMap(ticks);
        const z = [...zh.slides[i].body, zh.slides[i].tip ?? ''].flatMap(ticks);
        expect(z.sort(), `${lesson.id} page ${i + 1}`).toEqual(en.sort());
      });
    });
  });

  it('keeps every scene and task, only the words change', () => {
    MIRROR_LESSONS.forEach((lesson, l) => {
      const zh = mirrorLessons('zh')[l];
      expect(zh.id).toBe(lesson.id);
      expect(zh.picture).toBe(lesson.picture);
      lesson.slides.forEach((slide, i) => {
        expect(zh.slides[i].scene).toBe(slide.scene);
        expect(zh.slides[i].task?.kind).toBe(slide.task?.kind);
        const task = zh.slides[i].task;
        if (slide.task?.kind === 'quiz' && task?.kind === 'quiz') expect(task.answer).toBe(slide.task.answer);
      });
    });
  });

  it('the Fix my cube guide is translated, look by look', () => {
    for (const step of FIX_STEPS) {
      const zh = FIX_ZH[step.stage];
      expect(zh, step.stage).toBeDefined();
      for (const text of [zh.title, zh.goal, zh.test, zh.ask, zh.yes]) expect(text, step.stage).toBeTruthy();
      expect(!!zh.tip, step.stage).toBe(!!step.tip);
      // Bold words mark the same number of things.
      const bold = (text: string) => text.match(/\*\*/g)?.length ?? 0;
      expect(bold(zh.ask), step.stage).toBe(bold(step.ask));
      for (const look of step.looks) {
        const z = zh.looks[look.id];
        expect(z, `${step.stage}/${look.id}`).toBeDefined();
        expect(z.check, `${step.stage}/${look.id}`).toBeTruthy();
        expect(!!z.hint, `${step.stage}/${look.id}`).toBe(!!look.hint);
      }
      expect(Object.keys(zh.looks).sort()).toEqual(step.looks.map((l) => l.id).sort());
    }
    fixSteps('zh').forEach((step, i) => {
      expect(step.goalScene).toBe(FIX_STEPS[i].goalScene);
      step.looks.forEach((look, k) => expect(look.scene).toBe(FIX_STEPS[i].looks[k].scene));
    });
  });

  it('no English is left in the Chinese course text', () => {
    const left = allZhText()
      .map((text) => ({ text, words: englishIn(text) }))
      .filter((x) => x.words.length > 0);
    expect(left).toEqual([]);
  });
});

describe('Chinese coach words', () => {
  it('every step name has a Chinese name', () => {
    for (const stage of STAGES) {
      expect(stageName(stage, 'zh')).not.toBe(STAGE_NAMES[stage]);
      expect(englishIn(stageName(stage, 'zh'))).toEqual([]);
    }
  });

  it('every move has Chinese words', () => {
    for (const move of MOVES) {
      const words = moveWordsIn(move, 'zh');
      expect(words, move).not.toBe(move);
      expect(englishIn(words), move).toEqual([]);
      // Said out loud there are no letters at all, in either language.
      expect(chantOf([move], 'zh'), move).not.toMatch(/[A-Za-z]/);
      expect(chantOf([move], 'en'), move).not.toMatch(/\b[A-Zd]\b|'/);
    }
  });

  it('every title and hint the solver can give has a Chinese version', () => {
    const seen = new Set<string>();
    const add = (state: CubeState) => {
      for (const chunk of solve(state)) {
        seen.add(chunk.title);
        if (chunk.text) seen.add(chunk.text);
      }
    };
    const random = seededRandom(7);
    for (let i = 0; i < 300; i++) add(CubeState.solved().apply(randomScramble(random, 25)));
    for (const stage of STAGES) for (let i = 0; i < 40; i++) add(practiceState(stage, random));
    for (const c of Object.values(CASES)) for (const p of c.parts) seen.add(p.title).add(p.text);
    const missing = [...seen].filter((text) => !hasPhrase(text));
    expect(missing).toEqual([]);
    for (const text of seen) expect(englishIn(phrase(text, 'zh')), text).toEqual([]);
  });

  it('every label, hint, question and way to hold the cube in the lessons and the guide has Chinese', () => {
    const scenes: Scene[] = [];
    for (const lesson of MIRROR_LESSONS) for (const slide of lesson.slides) if (slide.scene) scenes.push(slide.scene);
    for (const step of FIX_STEPS) {
      scenes.push(step.goalScene);
      for (const look of step.looks) scenes.push(look.scene);
    }
    const groups = scenes.flatMap((s) => sceneMoves(s));
    const texts = new Set([...scenes.map((s) => s.hold), ...groups.flatMap((g) => [g.label, g.hint, g.until, g.never])].filter((t): t is string => !!t));
    expect([...texts].filter((text) => !hasPhrase(text))).toEqual([]);
    for (const text of texts) expect(englishIn(phrase(text, 'zh')), text).toEqual([]);
  });

  it('keeps the ×N count on repeated moves', () => {
    expect(phrase('Righty Move ×3', 'zh')).toBe(`${phrase('Righty Move', 'zh')} ×3`);
    expect(phrase('Righty Move ×3', 'en')).toBe('Righty Move ×3');
  });
});
