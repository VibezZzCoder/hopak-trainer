// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// Who made the app: the credits on the title screen and the Credits card. The names and links are in credits.json.
import data from '../credits.json';
import meta from './meta.json';

export interface Credits { app: string; author: string; year: string; github: string; githubHandle: string; youtube: string; youtubeHandle: string; site: string; repo: string; rights: string; terms: string }
/** The full LICENSE and NOTICE.md, put in by the build, so every copy of the app carries the documents its licence
 *  asks a copy to come with. */
declare const __LEGAL__: { license: string; notice: string } | undefined;
const LEGAL = typeof __LEGAL__ === 'undefined' ? undefined : __LEGAL__;
declare const __SITE__: boolean | undefined;
const SITE = typeof __SITE__ === 'undefined' ? false : __SITE__;

const FIELDS: (keyof Credits)[] = ['app', 'author', 'year', 'github', 'githubHandle', 'youtube', 'youtubeHandle', 'site', 'repo', 'rights', 'terms'];
function sum(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
function decode(e: string): Partial<Credits> | null {
  try {
    const raw = atob(e), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) ^ ((i * 31 + 0x5a) & 0xff);
    const c = JSON.parse(new TextDecoder().decode(bytes));
    return c && typeof c === 'object' && typeof c.author === 'string' ? c : null;
  } catch (err) { return null; }
}

let off = false;
const plain = data as Credits;
const m = meta as { h?: string; l?: string; e?: string };
export const CREDITS: Credits = (() => {
  const d = typeof m.e === 'string' ? decode(m.e) : null;
  if (LEGAL && m.l !== sum(LEGAL.license.replace(/\s+/g, ''))) off = true;
  if (d && sum(FIELDS.map(k => plain[k]).join('|')) === m.h) return plain;
  off = true;
  return { ...plain, ...(d ?? {}) };
})();

const GITHUB_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 .2a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.4c-2.23.48-2.7-.95-2.7-.95-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.33.66.07-.52.28-.87.5-1.07-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 .2Z"/></svg>';
const WEB_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6.6"/><path d="M1.4 8h13.2M8 1.4c-3.6 3.8-3.6 9.4 0 13.2M8 1.4c3.6 3.8 3.6 9.4 0 13.2"/></g></svg>';
const YOUTUBE_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M15.67 4.2a2 2 0 0 0-1.41-1.42C13 2.44 8 2.44 8 2.44s-5 0-6.26.34A2 2 0 0 0 .33 4.2 21 21 0 0 0 0 8a21 21 0 0 0 .33 3.8 2 2 0 0 0 1.41 1.42c1.26.34 6.26.34 6.26.34s5 0 6.26-.34a2 2 0 0 0 1.41-1.42A21 21 0 0 0 16 8a21 21 0 0 0-.33-3.8ZM6.4 10.4V5.6L10.56 8 6.4 10.4Z"/></svg>';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const link = (href: string, cls: string, inner: string, label?: string) =>
  `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener"${label ? ` aria-label="${esc(label)}"` : ''}>${inner}</a>`;

/** The line on the title screen: created by, with the two links. */
export function creditLine(): string {
  const c = CREDITS;
  return `<p class="by" translate="no"><span>Created by</span> <b data-credit="author">${esc(c.author)}</b></p>` +
    `<div class="links">${link(c.github, 'chipLink', GITHUB_ICON + '<span>GitHub</span>', `${c.author} on GitHub`)}` +
    `${link(c.youtube, 'chipLink', YOUTUBE_ICON + '<span>YouTube</span>', `${c.author} on YouTube`)}` +
    `<button type="button" class="chipLink" data-open-credits>Credits</button></div>`;
}

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

/** The credits card: who made it, where to find them, the terms, and what the app is built on. */
export function creditsCard(): string {
  const c = CREDITS, short = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '');
  return `<div class="creditsCard" translate="no">
  <div class="creditsHead"><h2 id="creditsTitle">Credits</h2><button type="button" class="btn done" id="creditsClose">Done</button></div>
  <p class="creditsApp">${esc(c.app)}</p>
  <p class="creditsBy">Created by <b data-credit="author">${esc(c.author)}</b></p>
  <ul class="creditsLinks">
    <li>${link(c.site, 'rowLink', WEB_ICON + `<span><b>Website</b><i>${esc(short(c.site).replace(/\/$/, ''))}</i></span>`)}</li>
    <li>${link(c.github, 'rowLink', GITHUB_ICON + `<span><b>GitHub</b><i>${esc(short(c.github))}</i></span>`)}</li>
    <li>${link(c.youtube, 'rowLink', YOUTUBE_ICON + `<span><b>YouTube</b><i>${esc(short(c.youtube))}</i></span>`)}</li>
    <li>${link(c.repo, 'rowLink', '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5"/></svg>' + `<span><b>Source code</b><i>${esc(short(c.repo))}</i></span>`)}</li>
  </ul>
  <p class="creditsLegal">© ${esc(c.year)} ${esc(c.author)}. ${esc(c.rights)}</p>
  <h3>The dance</h3>
  <p>Studied frame by frame from the Alexandrov Ensemble's 1965 film. No footage or music from the film is in the app, and it is not connected with the ensemble. The film button plays Leonid Kharitonov's upload in YouTube's own player.</p>
  <h3>Built with</h3>
  <p>The app's own code and 3D art, with three.js (MIT License) and the fonts Unbounded and Manrope (SIL Open Font License). The Moscow 1965 dancer's face and the two women start from MakeHuman's public-domain (CC0) head.</p>
  <details><summary>Terms and licences</summary><p>${esc(c.terms)}</p>${LEGAL ? `<pre class="creditsDoc">${esc(LEGAL.license)}</pre><pre class="creditsDoc">${esc(LEGAL.notice)}</pre>`
    : `<p class="creditsMit">three.js: The MIT License. Copyright © 2010-2023 three.js authors.</p>${MIT.split('\n\n').map(p => `<p class="creditsMit">${esc(p)}</p>`).join('')}`}</details>
</div>`;
}

/** A plain signature in the browser console, for anyone who looks under the hood. */
export function sign() {
  const c = CREDITS;
  try {
    console.info(`%c${c.app}%c\nCreated by ${c.author}\n${c.site}\n${c.github}\n${c.youtube}\nSource: ${c.repo}\n© ${c.year} ${c.author}. ${c.terms}`,
      'font:700 16px system-ui;color:#C8102E', 'font:12px system-ui');
  } catch (err) { /* no console */ }
}

/** Keeps the credit on the page. It never stops the app. */
export function guard(find: () => Element | null) {
  const badge = () => {
    if (document.getElementById('madeBy')) return;
    const c = CREDITS, a = document.createElement('a');
    a.id = 'madeBy'; a.href = c.repo; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('translate', 'no');
    a.textContent = `${c.app} · created by ${c.author}`;
    a.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483000;padding:5px 10px;border-radius:999px;background:#1B1612;color:#FFF6DC;font:700 11px/1.2 system-ui,sans-serif;text-decoration:none;opacity:.92';
    document.body.appendChild(a);
  };
  let inside = false;
  if (SITE) try { inside = window.top !== window.self; } catch (err) { inside = true; }
  const check = () => {
    const el = find();
    const ok = !!el && el.isConnected && (el.textContent ?? '').includes(CREDITS.author);
    if (!ok || off || inside) badge();
  };
  setTimeout(check, 2500);
  setInterval(check, 20000);
}
