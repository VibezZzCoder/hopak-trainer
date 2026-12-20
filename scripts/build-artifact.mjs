// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// Builds dist/artifact.html: the whole app as one page fragment (title, fonts, styles, markup, script),
// which is the form a private Claude artifact page takes; and dist/standalone.html, the same as a complete
// HTML document for any browser or web host. three.js and the fonts are bundled in, so nothing loads from
// another server.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { credits, headerLines } from './credit-lines.mjs';

// A step to run before the build, where there is one.
if (existsSync(new URL('./prebuild.mjs', import.meta.url))) await import('./prebuild.mjs');
const c = credits();
const built = new Date().toISOString().slice(0, 10);
const notice = [...headerLines(c), `Built ${built}. Includes three.js, © 2010-2023 three.js authors, MIT License, and the fonts Manrope and Unbounded, SIL Open Font License 1.1 (full texts in the app, under Credits).`];

// The full licence and notices go inside the page (Credits), since a single-file copy has no room for the files.
const legal = { license: readFileSync('LICENSE', 'utf8'), notice: readFileSync('NOTICE.md', 'utf8') };

const html = readFileSync('index.html', 'utf8');
const title = html.match(/<title>[^<]*<\/title>/)[0];
const meta = html.match(/<!--credits-->[\s\S]*?<!--\/credits-->/)[0];
const body = html.split('<!--app-->')[1].split('<!--/app-->')[0].trim();
// The fonts go inside the page too, so a single-file copy asks no other server for anything.
const css = readFileSync('src/style.css', 'utf8').replace(/url\(\.\/fonts\/([\w-]+\.woff2)\)/g,
  (m, f) => `url(data:font/woff2;base64,${readFileSync('src/fonts/' + f).toString('base64')})`);
// Files imported with ?url (the HD dancer's mesh and pictures) go inside the page as data: addresses, which the app
// decodes itself, so the single page still asks no server for anything.
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const inline = { name: 'inline-url', setup(b) {
  b.onResolve({ filter: /\?url$/ }, a => ({ path: path.join(a.resolveDir, a.path.slice(0, -4)), namespace: 'inline-url' }));
  b.onLoad({ filter: /.*/, namespace: 'inline-url' }, a => ({ loader: 'js',
    contents: `export default ${JSON.stringify(`data:${MIME[path.extname(a.path)] ?? 'application/octet-stream'};base64,${readFileSync(a.path).toString('base64')}`)};` }));
} };
const out = await build({ entryPoints: ['src/main.ts'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false,
  loader: { '.json': 'json' }, legalComments: 'none', define: { __LEGAL__: JSON.stringify(legal), __SITE__: 'false' }, plugins: [inline],
  banner: { js: '/*!\n' + notice.map(l => ' * ' + l).join('\n') + '\n */' } });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
mkdirSync('dist', { recursive: true });
const top = `<!--\n${notice.map(l => '  ' + l).join('\n')}\n-->`;
const page = `${top}\n${title}\n${meta}\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n${css}</style>\n\n${body}\n\n<script>\n${js}</script>\n`;
writeFileSync('dist/artifact.html', page);
console.log('dist/artifact.html', (page.length / 1024).toFixed(0) + ' KB');
// The same app as a whole HTML document, to open straight in a browser or put on any web host: the fragment above
// relies on its host page for the doctype and the phone viewport, and without them a phone lays it out 980 px wide.
// It carries its own Content-Security-Policy: only this page's one script may run (named by its hash), nothing is
// fetched from anywhere, and the only frame allowed is YouTube's player for the film screen.
const hash = createHash('sha256').update('\n' + js).digest('base64');
const csp = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data:; frame-src https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'`;
const standalone = `<!doctype html>\n${top}\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${title}\n${meta}\n<style>\n${css}</style>\n</head>\n<body>\n${body}\n<script>\n${js}</script>\n</body>\n</html>\n`;
writeFileSync('dist/standalone.html', standalone);
console.log('dist/standalone.html', (standalone.length / 1024).toFixed(0) + ' KB');
