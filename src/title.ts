// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The title screen and the credits card. The title covers the viewer when the page opens; one tap on Start
// (or Enter) goes straight to the dancer. Both are built here, in script, from credits.json.
import { TitleArt } from './titleart';
import { TitleMusic } from './titlemusic';
import { CREDITS, creditLine, creditsCard, guard, sign } from './credits';

export interface TitleApi { isOpen(): boolean; open(): void; close(): void; credits(show: boolean): void; creditsOpen(): boolean; rest(on: boolean): void; art: TitleArt; music: TitleMusic }

/** Who dances: the title asks before Start. `woman` is who dances now, `choose` hears the choice as it is made. */
export interface TitleWho { woman(): boolean; face(who: 'man' | 'woman'): string; choose(woman: boolean): void }

export function initTitle(app: HTMLElement, moves: number, onClose: (woman: boolean) => void, onFilm: () => void, who?: TitleWho): TitleApi {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const el = document.createElement('div');
  el.className = 'tt'; el.id = 'title';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ttLogo');
  el.innerHTML = `<canvas class="ttArt" aria-hidden="true"></canvas>
<div class="ttLay">
  <header class="ttHead">
    <p class="ttUk" lang="uk">Гопак</p>
    <h2 class="ttLogo" id="ttLogo" aria-label="Hopak">${'HOPAK'.split('').map((ch, i) => `<span aria-hidden="true" style="--i:${i}">${ch}</span>`).join('')}</h2>
    <p class="ttRibbon"><span>Move by move</span></p>
    <p class="ttTag">All ${moves} moves of the 1965 soldiers' dance, with a 3D dancer you can turn, slow down and follow.</p>
  </header>
  <div class="ttStage"><button type="button" class="ttSound" id="ttSound" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="spk" d="M3.5 9h3.8L12.5 4.6v14.8L7.3 15H3.5z"/><path class="on" d="M15.6 8.6a4.6 4.6 0 0 1 0 6.8M18.3 5.9a8.4 8.4 0 0 1 0 12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path class="off" d="m15.8 9.2 5.6 5.6m0-5.6-5.6 5.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Music</span></button></div>
  <footer class="ttFoot">
    ${who ? `<div class="ttWho" role="group" aria-label="Who dances">${(['man', 'woman'] as const).map(k => `<button type="button" id="tt-${k}" aria-pressed="false"><i></i><span>${k === 'man' ? 'Man' : 'Woman'}</span></button>`).join('')}</div>` : ''}
    <button type="button" class="ttStart" id="ttStart"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6L14 8z"/></svg><span>Start dancing</span></button>
    <div class="ttMore">
    <button type="button" class="ttFilm" id="ttFilm" aria-label="Watch the 1965 film"><svg viewBox="0 0 20 16" aria-hidden="true"><rect x="1.2" y="1.2" width="17.6" height="13.6" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 4.8v6.4L13.2 8z" fill="currentColor"/></svg><span><span class="ttLong">Watch the </span>1965 film</span></button></div>
    <div class="ttCredit" id="ttCredit">${creditLine()}</div>
  </footer>
</div>`;
  app.appendChild(el);

  const credits = document.createElement('div');
  credits.className = 'credits'; credits.id = 'credits'; credits.hidden = true;
  credits.setAttribute('role', 'dialog'); credits.setAttribute('aria-modal', 'true'); credits.setAttribute('aria-labelledby', 'creditsTitle');
  credits.innerHTML = creditsCard();
  app.appendChild(credits);

  const canvas = el.querySelector('canvas')!, stage = el.querySelector('.ttStage') as HTMLElement, start = el.querySelector('#ttStart') as HTMLButtonElement;
  const art = new TitleArt(canvas);
  const music = new TitleMusic(art.beats(), art.roundLength()), sound = el.querySelector('#ttSound') as HTMLButtonElement, soundText = sound.querySelector('span')!;
  let open = true, resting = false, raf = 0, last = 0, lastFocus: HTMLElement | null = null;

  function layout() {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    art.layout({ w: r.width, h: r.height, dpr: Math.min(window.devicePixelRatio || 1, 2), stage: { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height } });
    if (reduce) { art.pose(0, 0.5); art.draw(0, true); } else art.draw(0);
  }
  function frame(now: number) {
    raf = 0;
    if (!open || resting) return;
    let dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    // With the music on, the dancer goes by the music's clock (as heard), so every beat lands on its step.
    const heard = music.clock();
    if (heard !== null) {
      const round = art.roundLength();
      dt = (((heard - art.clock()) % round) + round) % round;
      if (dt > round - 0.25) dt = 0;                 // a hair ahead of the sound: wait for it
      else if (dt > 0.2) { art.step(dt - 0.05); dt = 0.05; }
    }
    art.draw(dt);
    raf = requestAnimationFrame(frame);
  }
  function run() {
    if (resting) return;
    layout();
    if (!reduce && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (open) layout(); }); ro.observe(el); ro.observe(stage); }
  window.addEventListener('resize', () => { if (open) layout(); });
  document.fonts?.ready.then(() => { if (open) layout(); });

  // The music plays only while the title shows: never behind the viewer or the film, nor in a hidden tab.
  function soundState() {
    const on = music.enabled, playing = music.playing;
    sound.hidden = music.broken;                     // a device that cannot make sound gets no music button
    sound.setAttribute('aria-pressed', String(on && playing));
    sound.classList.toggle('off', !on);
    sound.classList.toggle('ask', on && !playing && open && !resting);
    soundText.textContent = !on ? 'Music off' : playing ? 'Music on' : 'Play music';
    sound.setAttribute('aria-label', !on ? 'Music is off. Turn the music on' : playing ? 'Music is on. Turn the music off' : 'Play the music');
  }
  function soundCheck() { music.want(open && !resting, () => art.clock()); soundState(); }
  music.onChange = soundState;
  sound.addEventListener('click', () => {
    if (!music.enabled) { music.setEnabled(true); music.unlock(); }
    else if (!music.playing) music.unlock();
    else music.setEnabled(false);
    soundCheck();
  });
  // The first tap anywhere on the picture starts the music (Start and the film button go straight on instead).
  el.addEventListener('pointerdown', e => {
    if (!music.enabled || music.playing || (e.target as HTMLElement).closest('button,a')) return;
    music.unlock(); soundCheck();
  });
  document.addEventListener('visibilitychange', soundCheck);

  let leaveT = 0, woman = false;
  function choose(w: boolean) {
    woman = w;
    if (who) for (const k of ['man', 'woman'] as const) {
      const b = el.querySelector('#tt-' + k) as HTMLElement;
      b.setAttribute('aria-pressed', String((k === 'woman') === w));
      (b.querySelector('i') as HTMLElement).style.backgroundImage = `url(${who.face(k)})`;
    }
  }
  function close() {
    if (!open) return;
    open = false;
    soundCheck();
    el.classList.add('leaving');
    onClose(woman);
    const done = () => { leaveT = 0; el.hidden = true; el.classList.remove('leaving'); };
    if (reduce) done(); else leaveT = window.setTimeout(done, 520);
  }
  function show() {
    if (open) return;
    // Opened again while it was still fading out: that fade must not hide it when it ends.
    clearTimeout(leaveT); leaveT = 0;
    open = true; el.hidden = false; el.classList.remove('leaving');
    choose(who?.woman() ?? false);
    run(); start.focus({ preventScroll: true });
    // Opened by a tap (the Home button): sound may start now.
    if (music.enabled) music.unlock();
    soundCheck();
  }
  function showCredits(on: boolean) {
    if (on === !credits.hidden) return;
    if (on) lastFocus = document.activeElement as HTMLElement | null;
    credits.hidden = !on;
    if (on) (credits.querySelector('#creditsClose') as HTMLElement).focus({ preventScroll: true });
    else lastFocus?.focus?.({ preventScroll: true });
  }

  // While the film screen covers the title, the cartoon stops drawing; it picks up again when the film closes.
  function rest(on: boolean) {
    if (on === resting) return;
    resting = on;
    if (on) { if (raf) cancelAnimationFrame(raf); raf = 0; } else if (open) run();
    soundCheck();
  }

  start.addEventListener('click', close);
  el.querySelector('#ttFilm')!.addEventListener('click', onFilm);
  if (who) for (const k of ['man', 'woman'] as const) el.querySelector('#tt-' + k)!.addEventListener('click', () => { choose(k === 'woman'); who.choose(woman); });
  choose(false);
  el.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-open-credits]')) showCredits(true); });
  credits.addEventListener('click', e => { if (e.target === credits || (e.target as HTMLElement).closest('#creditsClose')) showCredits(false); });
  // Keys, ahead of the viewer's own: Escape closes the credits; on the title, Enter and Space start.
  window.addEventListener('keydown', e => {
    if (!credits.hidden) {
      if (e.key === 'Escape') { showCredits(false); e.preventDefault(); }
      if (e.key !== 'Tab') e.stopImmediatePropagation();
      return;
    }
    if (!open) return;
    const t = e.target as HTMLElement, onControl = t.tagName === 'A' || (t.tagName === 'BUTTON' && t !== start);
    if ((e.key === 'Enter' || e.key === ' ') && !onControl && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); close(); }
    if (e.key !== 'Tab') e.stopImmediatePropagation();
  }, true);
  // Keep Tab inside whichever of the two is showing.
  for (const box of [el, credits]) box.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const items = [...box.querySelectorAll<HTMLElement>('a[href],button,summary')].filter(n => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], lastItem = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastItem.focus(); }
    else if (!e.shiftKey && document.activeElement === lastItem) { e.preventDefault(); first.focus(); }
  });

  sign();
  guard(() => el.querySelector('#ttCredit [data-credit="author"]'));
  document.documentElement.dataset.author = CREDITS.author;
  run();
  start.focus({ preventScroll: true });
  // A browser that already trusts the page lets the music start at once; the others wait for the first tap.
  if (music.enabled) music.unlock();
  soundCheck();
  return { isOpen: () => open, open: show, close, credits: showCredits, creditsOpen: () => !credits.hidden, rest, art, music };
}
