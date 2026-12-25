/** After the first visit the site also opens without internet. The build writes sw.js: see scripts/offline.ts. */
export function keepCopy(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // After everything else has loaded, so that the first visit does not get slower.
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
    } catch {
      /* not allowed here (a private window, a page inside another page): the site works, with internet */
    }
  });
}
