import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { offline } from './scripts/offline';

/**
 * three.js is in a file of its own that the page's script asks for. Naming that file in the HTML as well
 * lets the browser fetch both at once: the words still show first, and the cube does not wait its turn.
 */
const preloadDrawing = (): Plugin => ({
  name: 'preload-drawing',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) =>
      Object.values(bundle ?? {})
        .filter((file) => file.type === 'chunk' && file.isDynamicEntry)
        .map((file) => ({
          tag: 'link',
          attrs: { rel: 'modulepreload', crossorigin: true, fetchpriority: 'low', href: `./${file.fileName}` },
          injectTo: 'head',
        })),
  },
});

// Relative base so the built site works from any folder
// (GitHub Pages project sites, static hosts, file previews).
export default defineConfig({
  base: './',
  plugins: [react(), preloadDrawing(), offline()],
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'] },
});
