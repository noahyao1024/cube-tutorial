import { MIRROR_LESSONS } from '../courses/mirror/lessons';
import type { Lesson } from '../courses/types';
import { progress, settings, useStore } from '../lib/store';
import { href } from '../router';
import { SizeRuler, StepCube, cx } from '../ui/bits';
import { ArrowRightIcon, StarIcon } from '../ui/icons';

function LessonRow({ lesson, done, next }: { lesson: Lesson; done: boolean; next: boolean }) {
  return (
    <li>
      <a className={cx('lesson-row', done && 'lesson-row-done', next && 'lesson-row-next')} href={href.lesson(lesson.id)}>
        <StepCube picture={lesson.picture} size={58} all={lesson.id === 'twist' && done} />
        <span className="lesson-row-text">
          <span className="eyebrow">{lesson.step ? `Step ${lesson.step}` : 'Get ready'} · about {lesson.minutes} min</span>
          <b>{lesson.title}</b>
          <span>{lesson.blurb}</span>
        </span>
        <span className="lesson-row-end">
          {done ? (
            <span className="star" title="Done">
              <StarIcon size={26} />
            </span>
          ) : next ? (
            <span className="btn btn-gold btn-small">
              Start <ArrowRightIcon />
            </span>
          ) : (
            <ArrowRightIcon />
          )}
        </span>
      </a>
    </li>
  );
}

export function CoursePage() {
  const { done } = useStore(progress);
  const { xray } = useStore(settings);
  const isDone = (l: Lesson) => !!done[`mirror/${l.id}`];
  const finished = MIRROR_LESSONS.filter(isDone).length;
  const next = MIRROR_LESSONS.find((l) => !isDone(l));
  const warmup = MIRROR_LESSONS.filter((l) => !l.step);
  const steps = MIRROR_LESSONS.filter((l) => l.step);

  return (
    <main className="page course">
      <header className="course-head">
        <div>
          <p className="eyebrow">Cube 01</p>
          <h1>Mirror cube</h1>
          <p className="lead">It looks impossible, but inside it is an ordinary 3×3 cube. You will solve it like a builder: thin floor first, then the middle, then the thick roof.</p>
          <div className="meter" role="img" aria-label={`${finished} of ${MIRROR_LESSONS.length} lessons done`}>
            {MIRROR_LESSONS.map((l) => (
              <span key={l.id} className={cx(isDone(l) && 'meter-on')} />
            ))}
            <b>
              {finished} / {MIRROR_LESSONS.length}
            </b>
          </div>
        </div>
        <SizeRuler xray={xray} />
      </header>

      <section aria-labelledby="warmup-title">
        <h2 id="warmup-title">Get ready</h2>
        <ol className="lesson-list">
          {warmup.map((l) => (
            <LessonRow key={l.id} lesson={l} done={isDone(l)} next={l === next} />
          ))}
        </ol>
      </section>

      <section aria-labelledby="steps-title">
        <h2 id="steps-title">The 8 steps</h2>
        <ol className="lesson-list">
          {steps.map((l) => (
            <LessonRow key={l.id} lesson={l} done={isDone(l)} next={l === next} />
          ))}
        </ol>
      </section>

      <section className="course-play course-fix">
        <div>
          <h2>Fix my cube</h2>
          <p>Got a real mirror cube that is all mixed up? Keep it in your hands. At every step, tap what your cube looks like and copy the moves.</p>
        </div>
        <a className="btn btn-gold btn-big" href={href.fix}>
          Fix my cube <ArrowRightIcon />
        </a>
      </section>

      <section className="course-play">
        <div>
          <h2>Playground</h2>
          <p>Mix the cube up as much as you like and solve it your own way. Switch the coach on when you want help, or watch a whole solve from start to finish.</p>
        </div>
        <a className="btn btn-blue btn-big" href={href.play}>
          Open the playground <ArrowRightIcon />
        </a>
      </section>
    </main>
  );
}
