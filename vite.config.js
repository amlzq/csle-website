import { generateSite, localeInit } from './seo.js';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'csle-dev-locale',
      apply: 'serve',
      transformIndexHtml() {
        return [{ tag: 'script', children: localeInit, injectTo: 'head-prepend' }];
      },
    },
    {
      name: 'csle-static-pages',
      writeBundle({ dir }) { generateSite(dir); },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        home: resolve(__dirname, 'index.html'),
        docs: resolve(__dirname, 'docs/index.html'),
      },
    },
  },
});
