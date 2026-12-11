// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The ordinary build (npm run build): the app in dist/, with LICENSE and NOTICE.md beside it and inside it
// (Credits), because the licence lets a copy be shared only together with those two documents. The built page
// carries a Content-Security-Policy, and the built script and stylesheet carry the credit lines at their top.
import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
// @ts-ignore: a plain script, shared with the other build
import { credits, headerLines } from './scripts/credit-lines.mjs';

const doc = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const banner = '/*!\n' + headerLines(credits()).map((l: string) => ' * ' + l).join('\n') + '\n */';
// Only this site's own files may load or run; the one frame allowed is YouTube's player for the film screen.
// (Inline styles are allowed because the title's letters and three.js set style attributes.)
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'";

export default defineConfig({
  // public/ here holds the public repository's own files (its README), not files to serve.
  publicDir: false,
  // Relative addresses, so the built app works at a site's root and in a subfolder alike.
  base: './',
  define: { __LEGAL__: JSON.stringify({ license: doc('./LICENSE'), notice: doc('./NOTICE.md') }), __SITE__: 'true' },
  build: { rollupOptions: { output: { banner } } },
  plugins: [{
    name: 'licence-files',
    apply: 'build',
    transformIndexHtml: html => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`),
    generateBundle(_, bundle) {
      for (const fileName of ['LICENSE', 'NOTICE.md']) this.emitFile({ type: 'asset', fileName, source: doc('./' + fileName) });
      // The stylesheet's credit lines: the minifier drops ordinary comments, so they are put back here.
      for (const f of Object.values(bundle)) if (f.type === 'asset' && f.fileName.endsWith('.css') && typeof f.source === 'string') f.source = banner + '\n' + f.source;
    },
  }],
});
