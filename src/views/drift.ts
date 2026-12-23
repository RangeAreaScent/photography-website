import { all, shuffle, picture, reduced } from '../util';
import { setAmbient, setCounter, ambientEl } from '../chrome';
import { isOn, pause, startForDrift, startedForDrift, releaseDrift, level } from '../audio';
import { go } from '../main';
import { createGL } from '../gl';

// How long each photograph stays. A visitor can cycle through these with the small control on the right (remembered).
const STEPS = [8, 12, 20];
const KEY = 'pr-drift-seconds';
const stored = Number(localStorage.getItem(KEY));
let seconds = STEPS.includes(stored) ? stored : 8;

let fsByDrift = false;
/** Fullscreen for Drift. Call it from the click that opens Drift (a user gesture; Safari needs it inside the click). */
export function enterDriftFullscreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => {
    fsByDrift = true;
    if (document.body.dataset.route !== 'drift') { document.exitFullscreen().catch(() => {}); fsByDrift = false; } // left Drift before it finished
  }).catch(() => {});
}

export function drift(el: HTMLElement) {
  const slides = shuffle(all());
  const n = slides.length;
  el.innerHTML = `
  <section class="drift" aria-label="Drift — every photograph, in random order">
    <h1 class="sr">Drift</h1>
    <canvas class="gl" aria-hidden="true"></canvas>
    <div class="layer" data-l="0"></div><div class="layer" data-l="1"></div>
    <p class="d-cap mono" aria-live="off"></p>
    <div class="d-ctl mono">
      <button type="button" data-a="prev" data-cursor="Prev" aria-label="Previous photograph">←</button>
      <button type="button" data-a="next" data-cursor="Next" aria-label="Next photograph">→</button>
    </div>
    <div class="d-dock mono">
      <button type="button" data-a="pause" aria-pressed="false" data-cursor="Pause"></button>
      <button type="button" data-a="interval" data-cursor="Interval"></button>
      <button type="button" data-a="exit" data-cursor="Leave" aria-label="Leave Drift">Esc</button>
    </div>
    <i class="d-timer" aria-hidden="true"></i>
  </section>`;
  const root = el.querySelector('.drift') as HTMLElement;
  const layers = [...root.querySelectorAll<HTMLElement>('.layer')];
  const cap = root.querySelector('.d-cap') as HTMLElement;
  const timer = root.querySelector('.d-timer') as HTMLElement;
  const pauseBtn = root.querySelector('[data-a=pause]') as HTMLButtonElement;
  const intervalBtn = root.querySelector('[data-a=interval]') as HTMLButtonElement;
  const showInterval = () => { intervalBtn.textContent = `${seconds}s`; intervalBtn.setAttribute('aria-label', `Change time per photograph, currently ${seconds} seconds`); };
  showInterval();
  const soundBtn = document.getElementById('sound') as HTMLButtonElement; // the footer toggle doubles as the hint
  const ahead = document.createElement('div'); // off-page: holds the next photograph so it downloads early
  let i = -1, front = 1, paused = reduced.matches, tm = 0, seq = 0, pulseRaf = 0;
  // WebGL dissolve when available and motion is allowed; otherwise the plain CSS crossfade.
  if (!reduced.matches) root.classList.add('gl-on'); // canvas must be displayed to be measured
  const gl = reduced.matches ? null : createGL(root.querySelector('canvas.gl') as HTMLCanvasElement);
  if (!gl) root.classList.remove('gl-on');
  const ICON_PAUSE = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.5v9M9 1.5v9" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3.2 1.6v8.8l7-4.4z" fill="currentColor"/></svg>';
  const showPause = () => { pauseBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE; pauseBtn.setAttribute('aria-label', paused ? 'Play' : 'Pause'); pauseBtn.setAttribute('aria-pressed', String(paused)); };
  showPause();

  const photo = (s: (typeof slides)[number]) => picture(s.p, { sizes: '94vw', alt: s.alt, eager: true });
  async function show(idx: number) {
    idx = (idx + n) % n; i = idx;
    const my = ++seq;
    const s = slides[idx];
    const next = layers[1 - front], prev = layers[front];
    next.innerHTML = photo(s);
    next.style.setProperty('--r', String(s.p.ratio));
    const img = next.querySelector('img')!;
    try { await img.decode(); } catch { /* still show */ }
    if (my !== seq) return;
    front = 1 - front;
    if (gl) gl.show(img as HTMLImageElement, s.p.ratio, seconds * 1000);
    else { next.classList.remove('out'); void next.offsetWidth; next.classList.add('in'); prev.classList.remove('in'); prev.classList.add('out'); }
    cap.textContent = s.cap;
    setCounter(idx + 1, n, '');
    setAmbient(s.p.glow);
    schedule();
    ahead.innerHTML = photo(slides[(idx + 1) % n]); // same markup, so the browser fetches exactly the file it will show
  }
  function schedule() {
    clearTimeout(tm);
    timer.style.animation = 'none'; void timer.offsetWidth;
    if (paused) { timer.style.animation = 'none'; return; }
    timer.style.animation = `d-timer ${seconds * 1000}ms linear forwards`;
    tm = window.setTimeout(function tick() {
      if (document.hidden) { tm = window.setTimeout(tick, 1000); return; }
      show(i + 1);
    }, seconds * 1000);
  }
  const setPaused = (p: boolean) => {
    paused = p; showPause();
    root.classList.toggle('paused', p); schedule();
  };

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-a]') as HTMLElement | null;
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'next') show(i + 1); else if (a === 'prev') show(i - 1);
    else if (a === 'pause') setPaused(!paused);
    else if (a === 'interval') { seconds = STEPS[(STEPS.indexOf(seconds) + 1) % STEPS.length]; localStorage.setItem(KEY, String(seconds)); showInterval(); schedule(); }
    else if (a === 'exit') go('/');
  });

  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'j') show(i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'k') show(i - 1);
    else if (e.key === ' ' && !(e.target as Element).closest('button')) { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'Escape') go('/');
  };
  addEventListener('keydown', key);

  // swipe
  let sx = 0, sy = 0;
  const ts = (e: TouchEvent) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; };
  const te = (e: TouchEvent) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
  };
  root.addEventListener('touchstart', ts, { passive: true });
  root.addEventListener('touchend', te, { passive: true });

  // cinema idle: chrome fades away when nothing moves
  let idle = 0;
  const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = window.setTimeout(() => document.body.classList.add('idle'), 3500); };
  ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, wake, { passive: true }));
  wake();

  // the beam breathes with the music
  const pulse = () => { ambientEl.style.setProperty('--pulse', level.toFixed(3)); pulseRaf = requestAnimationFrame(pulse); };
  pulse();

  show(0);
  // Music rule: already playing -> untouched. Otherwise Drift starts it for this visit and stops it again on leaving.
  // The click that opened Drift already tried to start it (main.ts, inside the click: Safari needs that); this is the fallback.
  let left = false;
  if (!isOn()) {
    startForDrift().then((ok) => {
      if (left) { if (ok) pause(false); releaseDrift(); return; }
      if (!ok && !isOn()) soundBtn.classList.add('nudge');
    });
  }
  return () => {
    clearTimeout(tm); clearTimeout(idle); cancelAnimationFrame(pulseRaf); seq++; gl?.destroy(); soundBtn.classList.remove('nudge');
    left = true;
    if (startedForDrift() && isOn()) pause(false); // we started it, so we stop it
    releaseDrift();
    if (fsByDrift && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    fsByDrift = false;
    removeEventListener('keydown', key);
    ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => removeEventListener(t, wake));
    document.body.classList.remove('idle'); ambientEl.style.removeProperty('--pulse');
  };
}
