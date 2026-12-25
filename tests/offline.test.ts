// The copy of the site that is used without internet: is it whole, and is it used at the right moments?
// A mistake here could keep a child on an old version, or on an empty page, so it is tried out in full.

import { type Rollup, build } from 'vite';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const SITE = 'https://site.test/cube/';
const PAGE_URL = `${SITE}?lang=zh`;

let worker = '';
let made: Rollup.OutputBundle[string][] = [];
beforeAll(async () => {
  const result = (await build({ logLevel: 'silent', build: { write: false } })) as Rollup.RollupOutput;
  made = result.output;
  const sw = made.find((f) => f.fileName === 'sw.js');
  worker = sw?.type === 'asset' ? sw.source.toString() : '';
}, 30_000);

const built = (): { VERSION: string; PAGE: string; FILES: string[] } =>
  new Function('self', `${worker}\nreturn { VERSION, PAGE, FILES };`)({ addEventListener: () => {} });

/** A browser with this version of the worker. `shelves` are the copies it keeps, by name. */
function browser(server: (url: string, init?: RequestInit) => Promise<Response>, shelves = new Map<string, Map<string, Response>>()) {
  const full = (key: string | { url: string }) => new URL(typeof key === 'string' ? key : key.url, SITE).href;
  const caches = {
    keys: async () => [...shelves.keys()],
    delete: async (name: string) => shelves.delete(name),
    open: async (name: string) => {
      const shelf = shelves.get(name) ?? new Map<string, Response>();
      shelves.set(name, shelf);
      return {
        match: async (key: string | { url: string }) => shelf.get(full(key))?.clone(),
        put: async (key: string, answer: Response) => void shelf.set(full(key), answer),
        addAll: async (keys: string[]) => {
          const answers = await Promise.all(keys.map((key) => server(full(key))));
          if (answers.some((a) => !a.ok)) throw new TypeError('a file did not arrive');
          keys.forEach((key, i) => shelf.set(full(key), answers[i]));
        },
      };
    },
  };
  const on: Record<string, (event: object) => void> = {};
  const self = { addEventListener: (type: string, f: (event: object) => void) => (on[type] = f), skipWaiting: async () => {}, clients: { claim: async () => {} }, registration: { scope: SITE } };
  const net = (what: string | { url: string }, init?: RequestInit) => server(full(what), init);
  new Function('self', 'caches', 'fetch', worker)(self, caches, net);
  const wait = (type: string) => new Promise<void>((done, fail) => on[type]({ waitUntil: (p: Promise<void>) => void p.then(done, fail) }));
  return {
    shelves,
    install: () => wait('install').then(() => wait('activate')),
    /** The answer the page gets, or null when the worker leaves the request alone. */
    ask: async (url: string, mode = 'no-cors', method = 'GET') => {
      let answer: Promise<Response> | null = null;
      on.fetch({ request: { url, mode, method }, respondWith: (p: Promise<Response>) => (answer = p) });
      return answer as Promise<Response> | null;
    },
  };
}

const up = async (url: string) => new Response(`server: ${url}`);
const down = async (): Promise<Response> => {
  throw new TypeError('no internet');
};
const text = async (answer: Response | null) => (answer ? answer.text() : null);

afterEach(() => {
  vi.useRealTimers();
});

describe('the copy for when there is no internet', () => {
  it('holds every file the site needs, and only files that exist', () => {
    const { PAGE, FILES } = built();
    const names = made.map((f) => f.fileName);
    for (const file of FILES) expect(names).toContain(file.replace('./', ''));
    // All scripts and styles, whatever the HTML names, and one part of each of the three fonts.
    for (const f of made) if (/^assets\/.*\.(js|css)$/.test(f.fileName)) expect(FILES).toContain(`./${f.fileName}`);
    const asked = [...PAGE.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
    expect(asked.length).toBeGreaterThanOrEqual(3);
    for (const file of asked) expect(FILES).toContain(file);
    expect(FILES.filter((f) => f.endsWith('.woff2'))).toHaveLength(3);
    const html = made.find((f) => f.fileName === 'index.html');
    expect(html?.type === 'asset' && html.source.toString()).toBe(PAGE);
  });

  it('with internet, the page comes from the server and its files from the copy', async () => {
    const b = browser(up);
    await b.install();
    expect(await text(await b.ask(PAGE_URL, 'navigate'))).toBe(`server: ${PAGE_URL}`);
    const file = new URL(built().FILES[0], SITE).href;
    let asked = 0;
    const later = browser(async (url) => (asked++, up(url)), b.shelves);
    expect(await text(await later.ask(file))).toBe(`server: ${file}`);
    expect(asked).toBe(0);
    // A file that is not in the copy, such as a newer one, is fetched.
    expect(await text(await later.ask(`${SITE}assets/new.js`))).toBe(`server: ${SITE}assets/new.js`);
  });

  it('asks the server for the page itself, not the browser for an older one', async () => {
    let how: RequestInit | undefined;
    const b = browser(async (url, init) => ((how = init), up(url)));
    await b.install();
    await b.ask(PAGE_URL, 'navigate');
    expect(how?.cache).toBe('no-cache');
  });

  it('without internet, the page comes from the copy, in any language', async () => {
    const b = browser(up);
    await b.install();
    const off = browser(down, b.shelves);
    expect(await text(await off.ask(PAGE_URL, 'navigate'))).toBe(built().PAGE);
    expect(await text(await off.ask(SITE, 'navigate'))).toBe(built().PAGE);
  });

  it('when the server is broken or does not answer in 3 seconds, too', async () => {
    const b = browser(up);
    await b.install();
    expect(await text(await browser(async () => new Response('oops', { status: 503 }), b.shelves).ask(PAGE_URL, 'navigate'))).toBe(built().PAGE);

    vi.useFakeTimers();
    const silent = (_url: string, init?: RequestInit) => new Promise<Response>((_, fail) => init?.signal?.addEventListener('abort', () => fail(new Error('stopped'))));
    let answer: string | null = null;
    void browser(silent, b.shelves).ask(PAGE_URL, 'navigate').then(text).then((words) => (answer = words));
    await vi.advanceTimersByTimeAsync(2900);
    expect(answer).toBeNull();
    await vi.advanceTimersByTimeAsync(200);
    expect(answer).toBe(built().PAGE);
  });

  it('a wrong address is still a wrong address', async () => {
    const b = browser(up);
    await b.install();
    const answer = await browser(async () => new Response('not here', { status: 404 }), b.shelves).ask(`${SITE}nothing`, 'navigate');
    expect(answer?.status).toBe(404);
  });

  it('a new version replaces the old copy, and leaves other sites at this address alone', async () => {
    const b = browser(up, new Map([['cubelab-old', new Map()], ['someone-else', new Map()]]));
    await b.install();
    expect([...b.shelves.keys()].sort()).toEqual([`cubelab-${built().VERSION}`, 'someone-else']);
  });

  it('a new version that does not arrive whole leaves the old copy alone', async () => {
    const font = built().FILES.find((f) => f.endsWith('.woff2'))!.replace('./', '');
    const b = browser(async (url) => (url.endsWith(font) ? new Response('', { status: 404 }) : up(url)), new Map([['cubelab-old', new Map()]]));
    await expect(b.install()).rejects.toThrow('did not arrive');
    expect([...b.shelves.keys()]).toContain('cubelab-old');
  });

  it('keeps out of everything else', async () => {
    const b = browser(up);
    await b.install();
    expect(await b.ask(`${SITE}form`, 'cors', 'POST')).toBeNull();
    expect(await b.ask('https://site.test/another-site/app.js')).toBeNull();
    expect(await b.ask('https://elsewhere.test/a.js')).toBeNull();
  });
});
