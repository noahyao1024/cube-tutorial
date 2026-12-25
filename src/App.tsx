import { useEffect } from 'react';
import { mirrorLesson } from './courses/mirror/localize';
import { useT } from './i18n';
import { settings, useStore } from './lib/store';
import { CoursePage } from './pages/Course';
import { FixPage } from './pages/Fix';
import { HomePage } from './pages/Home';
import { LessonPage } from './pages/Lesson';
import { PlaygroundPage } from './pages/Playground';
import { href, useRoute } from './router';
import { Logo, cx } from './ui/bits';
import { SoundIcon } from './ui/icons';

export function App() {
  const route = useRoute();
  const { sound, lang } = useStore(settings);
  const t = useT();
  const key = route.page === 'lesson' ? `lesson-${route.id}` : route.page;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [key]);

  const lesson = route.page === 'lesson' ? mirrorLesson(route.id, lang) : undefined;

  // Chinese text needs the page's language set, so phones pick Chinese fonts and screen readers read it right.
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = lang === 'zh' ? 'Cube Lab 镜面魔方课' : 'Cube Lab mirror cube lessons';
  }, [lang]);

  return (
    <>
      <header className="top">
        <a className="top-logo" href={href.home} aria-label={t('Cube Lab home', 'Cube Lab 首页')}>
          <Logo />
        </a>
        <nav className="top-nav" aria-label={t('Main', '主菜单')}>
          <a className={cx(route.page === 'home' && 'here')} href={href.home}>
            {t('Cubes', '魔方')}
          </a>
          <a className={cx((route.page === 'course' || route.page === 'lesson' || route.page === 'fix') && 'here')} href={href.course}>
            {t('Mirror cube', '镜面魔方')}
          </a>
          <a className={cx(route.page === 'play' && 'here')} href={href.play}>
            {t('Playground', '自由玩')}
          </a>
        </nav>
        <div className="top-tools">
          <button
            type="button"
            className="tool tool-plain lang-switch"
            lang={lang === 'zh' ? 'en' : 'zh-CN'}
            onClick={() => settings.set({ lang: lang === 'zh' ? 'en' : 'zh' })}
            title={lang === 'zh' ? 'Switch to English' : '切换到中文'}
          >
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
          <button
            type="button"
            className="tool tool-plain"
            aria-pressed={sound}
            onClick={() => settings.set({ sound: !sound })}
            title={sound ? t('Sound is on', '声音：开') : t('Sound is off', '声音：关')}
          >
            <SoundIcon on={sound} />
            <span className="sr-only">{sound ? t('Sound on', '声音开') : t('Sound off', '声音关')}</span>
          </button>
        </div>
      </header>

      {route.page === 'home' && <HomePage />}
      {route.page === 'course' && <CoursePage />}
      {route.page === 'play' && <PlaygroundPage />}
      {route.page === 'fix' && <FixPage />}
      {lesson && <LessonPage key={lesson.id} lesson={lesson} />}

      <footer className="foot">
        <Logo />
        <p>{t('Learn to solve cubes, one turn at a time. Works on computers, tablets and phones, and after the first visit also without internet.', '一次转一下，学会还原魔方。电脑、平板和手机都能用。打开过一次以后，没有网络也能用。')}</p>
      </footer>
    </>
  );
}
