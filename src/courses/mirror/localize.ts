// The mirror cube course in the learner's language. The English objects stay the
// source of truth: a translation only swaps text, never scenes, tasks or order.

import type { Lang } from '../../lib/lang';
import type { Lesson, Slide, Task } from '../types';
import { FIX_STEPS, type FixStep } from './fix';
import { FIX_ZH } from './fix.zh';
import { MIRROR_LESSONS } from './lessons';
import { MIRROR_ZH, type SlideZh } from './lessons.zh';

function slideZh(slide: Slide, zh: SlideZh | undefined): Slide {
  if (!zh) return slide;
  let task: Task | undefined = slide.task;
  if (task?.kind === 'follow' && zh.name) task = { ...task, name: zh.name };
  if (task?.kind === 'quiz' && zh.quiz) task = { ...task, ...zh.quiz };
  return { ...slide, title: zh.title, body: zh.body, tip: slide.tip ? (zh.tip ?? slide.tip) : undefined, task };
}

function lessonZh(lesson: Lesson): Lesson {
  const zh = MIRROR_ZH[lesson.id];
  if (!zh) return lesson;
  return { ...lesson, title: zh.title, blurb: zh.blurb, slides: lesson.slides.map((slide, i) => slideZh(slide, zh.slides[i])) };
}

function stepZh(step: FixStep): FixStep {
  const zh = FIX_ZH[step.stage];
  return {
    ...step,
    title: zh.title,
    goal: zh.goal,
    ask: zh.ask,
    repeat: step.repeat ? (zh.repeat ?? step.repeat) : undefined,
    looks: step.looks.map((look) => ({ ...look, ...(zh.looks[look.id] ?? {}) })),
  };
}

// Made once per language, so the objects keep their identity between renders.
let lessonsZh: Lesson[] | null = null;
let stepsZh: FixStep[] | null = null;

export function mirrorLessons(lang: Lang): Lesson[] {
  if (lang === 'en') return MIRROR_LESSONS;
  return (lessonsZh ??= MIRROR_LESSONS.map(lessonZh));
}

export const mirrorLesson = (id: string, lang: Lang): Lesson | undefined => mirrorLessons(lang).find((l) => l.id === id);

export function fixSteps(lang: Lang): FixStep[] {
  if (lang === 'en') return FIX_STEPS;
  return (stepsZh ??= FIX_STEPS.map(stepZh));
}
