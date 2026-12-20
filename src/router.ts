import { useSyncExternalStore } from 'react';
import { MIRROR_LESSONS } from './courses/mirror/lessons';

// Every screen has a plain #name, so links work on any static host
// and inside viewers that only pass simple hashes through.
export type Route = { page: 'home' } | { page: 'course' } | { page: 'play' } | { page: 'fix' } | { page: 'lesson'; id: string };

export const href = {
  home: '#home',
  course: '#mirror',
  play: '#mirror-play',
  fix: '#mirror-fix',
  lesson: (id: string): string => `#mirror-${id}`,
};

function parse(hash: string): Route {
  const name = hash.replace(/^#/, '');
  if (name === 'mirror') return { page: 'course' };
  if (name === 'mirror-play') return { page: 'play' };
  if (name === 'mirror-fix') return { page: 'fix' };
  if (name.startsWith('mirror-')) {
    const id = name.slice('mirror-'.length);
    if (MIRROR_LESSONS.some((l) => l.id === id)) return { page: 'lesson', id };
    return { page: 'course' };
  }
  return { page: 'home' };
}

const subscribe = (listener: () => void): (() => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parse(hash);
}

export const go = (to: string): void => {
  window.location.hash = to;
};
