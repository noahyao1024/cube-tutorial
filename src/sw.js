// Keeps a copy of the site, so that after the first visit it also opens without internet.
//
// The build puts three lines on top of this file (see scripts/offline.ts): VERSION, PAGE (the text of
// index.html) and FILES (the scripts, styles and fonts that page needs).
//
// With internet, the page always comes from the server, so a new version shows right away. Its files come
// from the copy: their names change with their content, so the copy of a file is never out of date.

/* global VERSION, PAGE, FILES */

const NAME = `cubelab-${VERSION}`;
/** No answer by then: as good as no internet. */
const WAIT_MS = 3000;

async function save() {
  const copy = await caches.open(NAME);
  // All or nothing: when one file does not arrive, the copy from before stays in use.
  await copy.addAll(FILES);
  // The page is part of this file, so a page and the files it asks for always belong together.
  await copy.put('./', new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  await self.skipWaiting();
}

async function tidy() {
  // Other sites can live at the same address, so only our own old copies go.
  const old = (await caches.keys()).filter((name) => name.startsWith('cubelab-') && name !== NAME);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function page(url) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    // no-cache: ask the server, even when the browser thinks the page it has is still good.
    const fresh = await fetch(url, { cache: 'no-cache', signal: stop.signal });
    if (fresh.status < 500) return fresh.redirected ? Response.redirect(fresh.url) : fresh;
  } catch {
    // no internet, or too slow
  } finally {
    clearTimeout(timer);
  }
  const copy = await caches.open(NAME);
  return (await copy.match('./')) ?? Response.error();
}

async function file(request) {
  const copy = await caches.open(NAME);
  return (await copy.match(request, { ignoreVary: true })) ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(save()));
self.addEventListener('activate', (event) => event.waitUntil(tidy()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(request.mode === 'navigate' ? page(request.url) : file(request));
});
