// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The film screen: the 1965 film of the soldiers' dance, played inside the app in YouTube's own player, so a
// learner can watch the real dancers without leaving. The app stores none of the film: the player streams it
// from YouTube, from the upload named below. Opened from the title screen and from Tools → Help.
//
// Where a page may not hold another site's frame (a private Claude artifact, a strict host, no network), the
// player never answers; after a few seconds the screen says so and offers the same film on YouTube instead.

export const FILM = {
  id: 'a0fTVnhg7S0',
  title: '“Soldier’s dance”, The Alexandrov Ensemble (1965)',
  uploader: 'Leonid Kharitonov',
  uploaderNative: 'Леонид Харитонов',
  channel: 'https://www.youtube.com/@LHaritonov',
  uploaded: '3 December 2016',
  aspect: 1472 / 1080,
};
export const FILM_URL = `https://www.youtube.com/watch?v=${FILM.id}`;
const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const WAIT_MS = 7000;

export interface FilmApi { isOpen(): boolean; open(): void; close(): void }

const YT_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M15.67 4.2a2 2 0 0 0-1.41-1.42C13 2.44 8 2.44 8 2.44s-5 0-6.26.34A2 2 0 0 0 .33 4.2 21 21 0 0 0 0 8a21 21 0 0 0 .33 3.8 2 2 0 0 0 1.41 1.42c1.26.34 6.26.34 6.26.34s5 0 6.26-.34a2 2 0 0 0 1.41-1.42A21 21 0 0 0 16 8a21 21 0 0 0-.33-3.8ZM6.4 10.4V5.6L10.56 8 6.4 10.4Z"/></svg>';
const BACK_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2 4.5 8l6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** `onShow(true)` when the screen opens and `onShow(false)` when it closes, so whatever sits behind can rest. */
export function initFilm(app: HTMLElement, onShow: (open: boolean) => void): FilmApi {
  const el = document.createElement('div');
  el.className = 'film'; el.id = 'film'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'filmTitle');
  el.innerHTML = `<div class="filmLay">
  <header class="filmHead">
    <button type="button" class="filmBack" id="filmClose">${BACK_ICON}<span>Back</span></button>
    <h2 id="filmTitle">The 1965 film</h2>
  </header>
  <div class="filmStage"><div class="filmScreen" id="filmScreen">
    <div class="filmEnd" id="filmEnd" hidden>
      <p><b>That’s the whole film.</b> <span>Watch it again, or go back and learn the moves.</span></p>
      <div class="filmMissBtns">
        <button type="button" class="filmYt" id="filmAgain"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8A5.5 5.5 0 1 1 8 2.5c1.8 0 3.3.8 4.3 2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13.6 1.6v3.6H10z" fill="currentColor"/></svg><span>Watch again</span></button>
        <button type="button" class="filmRetry" id="filmDone">Back</button>
      </div>
    </div>
    <div class="filmMiss" id="filmMiss" hidden>
      <p><b>The film can’t play inside the app here.</b> <span>This page isn’t allowed to show YouTube’s player, or YouTube didn’t answer.</span></p>
      <div class="filmMissBtns">
        <a class="filmYt" href="${FILM_URL}" target="_blank" rel="noopener">${YT_ICON}<span>Watch on YouTube</span></a>
        <button type="button" class="filmRetry" id="filmRetry">Try again</button>
      </div>
    </div>
  </div></div>
  <footer class="filmInfo">
    <p class="filmName">${FILM.title}</p>
    <p class="filmBy">Uploaded to YouTube by <a href="${FILM.channel}" target="_blank" rel="noopener">${FILM.uploader}</a> <span lang="ru">(${FILM.uploaderNative})</span>, ${FILM.uploaded}. It plays in YouTube’s own player; the app keeps no copy. Every move in the app was traced from this film.</p>
    <a class="filmYt small" href="${FILM_URL}" target="_blank" rel="noopener">${YT_ICON}<span>Open on YouTube</span></a>
  </footer>
</div>`;
  app.appendChild(el);

  const stage = el.querySelector('.filmStage') as HTMLElement, screen = el.querySelector('#filmScreen') as HTMLElement;
  const miss = el.querySelector('#filmMiss') as HTMLElement, end = el.querySelector('#filmEnd') as HTMLElement, back = el.querySelector('#filmClose') as HTMLButtonElement;
  let open = false, frame: HTMLIFrameElement | null = null, heard = false, waitT = 0, pingT = 0, lastFocus: HTMLElement | null = null;

  // The screen keeps the film's shape and grows as large as the space allows. Upright, the screen and the words
  // under it sit together in the middle, so the space left over has to be worked out here; on a short wide window
  // the words sit beside the screen and the screen fills its cell.
  const lay = el.querySelector('.filmLay') as HTMLElement, head = el.querySelector('.filmHead') as HTMLElement, info = el.querySelector('.filmInfo') as HTMLElement;
  const side = window.matchMedia('(min-aspect-ratio: 5/4) and (max-height: 600px)');
  function fit() {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    let room = r.height;
    if (!side.matches) {
      const cs = getComputedStyle(lay), gap = parseFloat(cs.rowGap) || 0;
      room = lay.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - head.offsetHeight - info.offsetHeight - 4 * gap;
    }
    room -= 10;                                                       // the crimson block under the screen
    if (room <= 0) return;
    let w = r.width - 10, h = w / FILM.aspect;
    if (h > room) { h = room; w = h * FILM.aspect; }
    screen.style.width = Math.floor(w) + 'px'; screen.style.height = Math.floor(h) + 'px';
  }
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (open) fit(); }); ro.observe(lay); ro.observe(info); }
  window.addEventListener('resize', () => { if (open) fit(); });

  // The player says it is there only after it is asked to talk (YouTube's iframe API handshake, done by hand so
  // no script has to load from YouTube). Its first answer clears the wait; an error code or silence shows the note.
  function ping() {
    if (!frame?.contentWindow) return;
    try { frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'hopak-film', channel: 'widget' }), PLAYER_ORIGIN); } catch (err) { /* blocked */ }
  }
  function onMessage(e: MessageEvent) {
    if (!frame || e.source !== frame.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    let m: { event?: string; info?: unknown } | null = null;
    try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.event === 'onError') { showMiss(true); return; }
    if (!heard) { heard = true; clearTimeout(waitT); clearInterval(pingT); showMiss(false); }
    // When the film ends the player is taken away and the app's own card takes its place, so no other video is
    // offered or started, and nothing is laid over YouTube's player while it is there.
    const state = m.event === 'onStateChange' ? m.info : m.event === 'infoDelivery' ? (m.info as { playerState?: number } | null)?.playerState : undefined;
    if (state === 0) { unload(); showEnd(true); }
  }
  window.addEventListener('message', onMessage);

  function showMiss(on: boolean) { miss.hidden = !on; screen.classList.toggle('missing', on); }
  function showEnd(on: boolean) {
    if (on === !end.hidden) return;
    end.hidden = !on;
    if (on) (end.querySelector('#filmAgain') as HTMLElement).focus({ preventScroll: true });
  }

  function load(play = false) {
    unload();
    heard = false; showMiss(false); showEnd(false);
    const origin = /^https?:$/.test(location.protocol) && location.origin !== 'null' ? `&origin=${encodeURIComponent(location.origin)}` : '';
    frame = document.createElement('iframe');
    frame.className = 'filmFrame';
    frame.title = 'The 1965 film of the soldiers’ dance, in YouTube’s player';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    // YouTube refuses to play for a page that sends no address with its request (error 153), so send the site's.
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `${PLAYER_ORIGIN}/embed/${FILM.id}?rel=0&playsinline=1&enablejsapi=1&iv_load_policy=3${play ? '&autoplay=1' : ''}${origin}`;
    frame.addEventListener('load', ping);
    screen.prepend(frame);
    pingT = window.setInterval(ping, 400);
    waitT = window.setTimeout(() => { clearInterval(pingT); if (!heard) showMiss(true); }, WAIT_MS);
  }
  // Taking the frame out is what stops the sound: nothing keeps playing behind the app.
  function unload() {
    clearTimeout(waitT); clearInterval(pingT);
    frame?.remove(); frame = null;
  }

  function show() {
    if (open) return;
    open = true; lastFocus = document.activeElement as HTMLElement | null;
    el.hidden = false; onShow(true);
    fit(); load();
    back.focus({ preventScroll: true });
  }
  function close() {
    if (!open) return;
    open = false; unload(); el.hidden = true; onShow(false);
    lastFocus?.focus?.({ preventScroll: true });
  }
  back.addEventListener('click', close);
  el.querySelector('#filmRetry')!.addEventListener('click', () => load());
  // Watch again: a fresh player, started by this tap.
  el.querySelector('#filmAgain')!.addEventListener('click', () => { load(true); back.focus({ preventScroll: true }); });
  el.querySelector('#filmDone')!.addEventListener('click', close);
  // Keys, ahead of the title's and the viewer's: Escape closes; nothing reaches the dancer behind.
  window.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key !== 'Tab') e.stopImmediatePropagation();
  }, true);
  el.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const items = [...el.querySelectorAll<HTMLElement>('a[href],button,iframe')].filter(n => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  return { isOpen: () => open, open: show, close };
}
