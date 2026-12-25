import { useSyncExternalStore } from 'react';
import type { CopyStep } from '../courses/copy';
import { type Lang, detectLang } from './lang';

export interface Store<T> {
  get: () => T;
  set: (patch: Partial<T>) => void;
  subscribe: (listener: () => void) => () => void;
}

/** A tiny saved-in-the-browser store. Works (without saving) when storage is blocked. */
export function createStore<T extends object>(key: string, initial: T): Store<T> {
  let value = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw) value = { ...initial, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    /* storage unavailable: keep defaults */
  }
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(patch) {
      value = { ...value, ...patch };
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* not saved, still works for this visit */
      }
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useStore = <T,>(store: Store<T>): T => useSyncExternalStore(store.subscribe, store.get);

export interface Settings {
  sound: boolean;
  /** Show each size as a color. */
  xray: boolean;
  skin: 'gold' | 'silver';
  /** Show the pink arrow for the next move while practicing. */
  arrows: boolean;
  pace: 'slow' | 'normal' | 'fast';
  lang: Lang;
  /** Read the steps aloud while copying moves onto a real cube. */
  voice: boolean;
}

export const settings = createStore<Settings>('cubelab.settings.v1', { sound: true, xray: false, skin: 'gold', arrows: true, pace: 'normal', lang: detectLang(), voice: true });

export const PACE_MS: Record<Settings['pace'], number> = { slow: 900, normal: 480, fast: 240 };

/** Finished lessons, keyed "course/lesson". */
export const progress = createStore<{ done: Record<string, boolean> }>('cubelab.progress.v1', { done: {} });

export const markDone = (course: string, lesson: string): void => {
  progress.set({ done: { ...progress.get().done, [`${course}/${lesson}`]: true } });
};

/**
 * Where the learner is in "Fix my cube". Saved after every move: their real cube is halfway through a trick,
 * and a phone may drop the page while the screen is off.
 */
export interface FixPlace {
  /** 0 getting ready, 1–8 the steps, 9 solved. */
  step: number;
  /** What their cube looked like: the id of the answer they tapped. */
  look: string | null;
  /** Copying onto their own cube, not just watching. Stays on from one example to the next. */
  own: boolean;
  /** How far they are in copying this example. */
  copy: CopyStep | null;
}

export const fixProgress = createStore<FixPlace>('cubelab.fix.v1', { step: 0, look: null, own: false, copy: null });

/** Go to the start of a step. */
export const fixAt = (step: number): void => fixProgress.set({ step, look: null, copy: null });

export const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
