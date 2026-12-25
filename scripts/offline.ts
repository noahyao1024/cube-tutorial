// Part of the build: puts together sw.js, which keeps a copy of the site for when there is no internet.
// What it does with that copy is in src/sw.js.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

/** Fonts come in one file per alphabet. The site's own words need only the Latin one. */
const otherAlphabet = (name: string): boolean => name.endsWith('.woff2') && !name.includes('-latin-wght-');

export function offline(): Plugin {
  let root = '';
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post', // index.html has to be finished
    configResolved(config) {
      root = config.root;
    },
    generateBundle(_options, bundle) {
      const html = bundle['index.html'];
      if (html?.type !== 'asset') this.error('There is no index.html to keep a copy of.');
      const page = html.source.toString();
      const files = Object.keys(bundle)
        .filter((name) => name !== 'index.html' && !otherAlphabet(name))
        .sort()
        .map((name) => `./${name}`);
      const worker = readFileSync(resolve(root, 'src/sw.js'), 'utf8');
      const version = createHash('sha256').update([page, ...files, worker].join('\n')).digest('hex').slice(0, 8);
      const top = Object.entries({ VERSION: version, PAGE: page, FILES: files }).map(([name, value]) => `const ${name} = ${JSON.stringify(value)};\n`);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `${top.join('')}\n${worker}` });
    },
  };
}
