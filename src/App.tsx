import { useEffect } from 'react';
import { lessonById } from './courses/mirror/lessons';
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
  const { sound } = useStore(settings);
  const key = route.page === 'lesson' ? `lesson-${route.id}` : route.page;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [key]);

  const lesson = route.page === 'lesson' ? lessonById(route.id) : undefined;

  return (
    <>
      <header className="top">
        <a className="top-logo" href={href.home} aria-label="Cube Lab home">
          <Logo />
        </a>
        <nav className="top-nav" aria-label="Main">
          <a className={cx(route.page === 'home' && 'here')} href={href.home}>
            Cubes
          </a>
          <a className={cx((route.page === 'course' || route.page === 'lesson' || route.page === 'fix') && 'here')} href={href.course}>
            Mirror cube
          </a>
          <a className={cx(route.page === 'play' && 'here')} href={href.play}>
            Playground
          </a>
        </nav>
        <button type="button" className="tool tool-plain" aria-pressed={sound} onClick={() => settings.set({ sound: !sound })} title={sound ? 'Sound is on' : 'Sound is off'}>
          <SoundIcon on={sound} />
          <span className="sr-only">Sound {sound ? 'on' : 'off'}</span>
        </button>
      </header>

      {route.page === 'home' && <HomePage />}
      {route.page === 'course' && <CoursePage />}
      {route.page === 'play' && <PlaygroundPage />}
      {route.page === 'fix' && <FixPage />}
      {lesson && <LessonPage key={lesson.id} lesson={lesson} />}

      <footer className="foot">
        <Logo />
        <p>Learn to solve cubes, one turn at a time. Works on computers, tablets and phones.</p>
      </footer>
    </>
  );
}
