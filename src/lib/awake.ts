// Keeping the screen on while the learner's hands are on their own cube.
// Phones go dark after half a minute without a tap, and a trick can take longer than that.

import { useEffect } from 'react';

/** Left alone for this long, the screen may sleep again. The next tap keeps it on once more. */
const LEFT_ALONE_MS = 10 * 60 * 1000;

export function useAwake(): void {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let asking = false;
    let gone = false;
    let timer = 0;

    const letGo = () => {
      void lock?.release().catch(() => {});
      lock = null;
    };

    const keepOn = async () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(letGo, LEFT_ALONE_MS);
      if (lock || asking || document.hidden) return;
      asking = true;
      try {
        const got = await navigator.wakeLock.request('screen');
        // The browser takes the lock back whenever the page is hidden.
        got.addEventListener('release', () => {
          if (lock === got) lock = null;
        });
        lock = got;
        if (gone) letGo();
      } catch {
        /* low battery, or not allowed: the screen sleeps as usual */
      }
      asking = false;
    };

    void keepOn();
    window.addEventListener('pointerdown', keepOn);
    window.addEventListener('keydown', keepOn);
    document.addEventListener('visibilitychange', keepOn);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', keepOn);
      window.removeEventListener('keydown', keepOn);
      document.removeEventListener('visibilitychange', keepOn);
      letGo();
    };
  }, []);
}
