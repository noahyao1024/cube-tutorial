import { mirrorLessons } from '../courses/mirror/localize';
import { useLang, useT } from '../i18n';
import type { Lesson } from '../courses/types';
import { progress, settings, useStore } from '../lib/store';
import { href } from '../router';
import { SizeRuler, StepCube, cx } from '../ui/bits';
import { ArrowRightIcon, StarIcon } from '../ui/icons';

function LessonRow({ lesson, done, next }: { lesson: Lesson; done: boolean; next: boolean }) {
  const t = useT();
  return (
    <li>
      <a className={cx('lesson-row', done && 'lesson-row-done', next && 'lesson-row-next')} href={href.lesson(lesson.id)}>
        <StepCube picture={lesson.picture} size={58} all={lesson.id === 'topcorners' && done} />
        <span className="lesson-row-text">
          <span className="eyebrow">
            {lesson.step ? t(`Step ${lesson.step}`, `第 ${lesson.step} 步`) : t('Get ready', '准备')} · {t(`about ${lesson.minutes} min`, `约 ${lesson.minutes} 分钟`)}
          </span>
          <b>{lesson.title}</b>
          <span>{lesson.blurb}</span>
        </span>
        <span className="lesson-row-end">
          {done ? (
            <span className="star" title={t('Done', '已完成')}>
              <StarIcon size={26} />
            </span>
          ) : next ? (
            <span className="btn btn-gold btn-small">
              {t('Start', '开始')} <ArrowRightIcon />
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
  const lang = useLang();
  const t = useT();
  const lessons = mirrorLessons(lang);
  const isDone = (l: Lesson) => !!done[`mirror/${l.id}`];
  const finished = lessons.filter(isDone).length;
  const next = lessons.find((l) => !isDone(l));
  const warmup = lessons.filter((l) => !l.step);
  const steps = lessons.filter((l) => l.step);

  return (
    <main className="page course">
      <header className="course-head">
        <div>
          <p className="eyebrow">{t('Cube 01', '魔方 01')}</p>
          <h1>{t('Mirror cube', '镜面魔方')}</h1>
          <p className="lead">
            {t(
              'It looks impossible, but inside it is an ordinary 3×3 cube. You build it like a tower of blocks: first the bottom, then the middle, then the top.',
              '它看起来很难，其实里面就是一个普通的三阶魔方。你会像搭积木一样还原它：先是底层，再是中间层，最后是顶层。',
            )}
          </p>
          <div className="meter" role="img" aria-label={t(`${finished} of ${lessons.length} lessons done`, `已学完 ${finished} / ${lessons.length} 课`)}>
            {lessons.map((l) => (
              <span key={l.id} className={cx(isDone(l) && 'meter-on')} />
            ))}
            <b>
              {finished} / {lessons.length}
            </b>
          </div>
        </div>
        <SizeRuler xray={xray} />
      </header>

      <section aria-labelledby="warmup-title">
        <h2 id="warmup-title">{t('Get ready', '准备')}</h2>
        <ol className="lesson-list">
          {warmup.map((l) => (
            <LessonRow key={l.id} lesson={l} done={isDone(l)} next={l === next} />
          ))}
        </ol>
      </section>

      <section aria-labelledby="steps-title">
        <h2 id="steps-title">{t('The 8 steps', '8 个步骤')}</h2>
        <ol className="lesson-list">
          {steps.map((l) => (
            <LessonRow key={l.id} lesson={l} done={isDone(l)} next={l === next} />
          ))}
        </ol>
      </section>

      <section className="course-play course-fix">
        <div>
          <h2>{t('Fix my cube', '还原我的魔方')}</h2>
          <p>
            {t(
              'Got a mixed-up mirror cube at home? Take it in your hands. Tap the picture that looks like it, and do what the cube on the screen does.',
              '家里有一个打乱的镜面魔方？拿在手里。点一下和它一样的图片，屏幕上的魔方怎么转，你就怎么转。',
            )}
          </p>
        </div>
        <a className="btn btn-gold btn-big" href={href.fix}>
          {t('Fix my cube', '还原我的魔方')} <ArrowRightIcon />
        </a>
      </section>

      <section className="course-play">
        <div>
          <h2>{t('Playground', '自由玩')}</h2>
          <p>
            {t(
              'Mix the cube up as much as you like and solve it your own way. Switch the coach on when you want help, or watch a whole solve from start to finish.',
              '想怎么打乱就怎么打乱，用你自己的办法还原。需要帮忙就打开教练，也可以从头到尾看它还原一遍。',
            )}
          </p>
        </div>
        <a className="btn btn-blue btn-big" href={href.play}>
          {t('Open the playground', '去自由玩')} <ArrowRightIcon />
        </a>
      </section>
    </main>
  );
}
