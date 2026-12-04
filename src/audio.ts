// One persistent <audio>, a Web Audio analyser for the little visualiser, fades, ducking.
import { reduced } from './util';
const audio = document.getElementById('bgm') as HTMLAudioElement;
const btn = document.getElementById('sound') as HTMLButtonElement;
const canvas = btn.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const lbl = btn.querySelector('em')!;
const KEY = 'pr-sound';
let ctx: AudioContext | null = null, an: AnalyserNode, buf: Uint8Array<ArrayBuffer>;
let base = 0.85, duck = 1, fadeRaf = 0, vizRaf = 0;
export let level = 0;
const bars = new Float32Array(7);

export const isOn = () => !audio.paused;
export const userMuted = () => localStorage.getItem(KEY) === 'off';

function graph() {
  if (ctx) return;
  ctx = new AudioContext();
  const src = ctx.createMediaElementSource(audio);
  an = ctx.createAnalyser(); an.fftSize = 128; an.smoothingTimeConstant = 0.8;
  buf = new Uint8Array(an.frequencyBinCount);
  src.connect(an); an.connect(ctx.destination);
}
function fadeTo(v: number, ms: number, done?: () => void) {
  cancelAnimationFrame(fadeRaf);
  const from = audio.volume, t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms);
    audio.volume = Math.max(0, Math.min(1, from + (v - from) * (k * k * (3 - 2 * k))));
    if (k < 1) fadeRaf = requestAnimationFrame(step); else done?.();
  };
  fadeRaf = requestAnimationFrame(step);
}
function ui() {
  const on = isOn();
  btn.setAttribute('aria-pressed', String(on));
  btn.classList.toggle('on', on);
  lbl.textContent = on ? 'on' : 'off';
  if (on) startViz();
}
/** remember=false: don't overwrite the visitor's saved on/off preference (used by Drift's temporary start). */
export async function play(remember = true): Promise<boolean> {
  try {
    graph();
    if (audio.paused) audio.volume = 0;
    // Both calls are made synchronously, before any await: Safari only honours them inside the original click.
    const started = audio.play();
    const resumed = ctx!.resume();
    await Promise.all([started, resumed]);
    if (ctx!.state !== 'running') { audio.pause(); ui(); return false; }
    fadeTo(base * duck, 2200);
    if (remember) localStorage.setItem(KEY, 'on');
    ui(); return true;
  } catch { ui(); return false; }
}

/** Drift's temporary start: music that was off is switched on for the visit and switched off again on leaving Drift.
 *  Call it from the click that opens Drift (a user gesture), and again from Drift as a fallback. */
let temp = false;
export const startedForDrift = () => temp;
export const releaseDrift = () => { temp = false; };
export async function startForDrift(): Promise<boolean> {
  if (isOn()) return true; // already playing (by the visitor, or just started by this same click): leave it as it is
  temp = true;
  const ok = await play(false);
  if (!ok) temp = false;
  return ok;
}
export function pause(remember = true) {
  fadeTo(0, 700, () => { audio.pause(); ui(); });
  if (remember) localStorage.setItem(KEY, 'off');
}
/** Gentle ducking while a viewer/lightbox is open. */
export function setDuck(on: boolean) { duck = on ? 0.45 : 1; if (isOn()) fadeTo(base * duck, 900); }

btn.addEventListener('click', () => { temp = false; /* the visitor is in charge now */ return isOn() ? pause() : play(); });

function startViz() {
  if (vizRaf) return;
  const loop = () => {
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    const live = isOn() && an;
    if (live) an.getByteFrequencyData(buf);
    let low = 0, active = false;
    for (let i = 0; i < bars.length; i++) {
      const bin = live ? buf[1 + i * 3] / 255 : 0;
      bars[i] += (bin - bars[i]) * (bin > bars[i] ? 0.5 : 0.12);
      if (i < 3) low += bars[i];
      if (bars[i] > 0.01) active = true;
      const bh = Math.max(2, bars[i] * h * (reduced.matches ? 0.6 : 1));
      g.fillStyle = live ? '#e6b04a' : '#6b655c';
      g.fillRect(i * 8 + 1, h - bh, 4, bh);
    }
    level = reduced.matches ? 0 : Math.min(1, (low / 3) * 1.3);
    if (live || active) vizRaf = requestAnimationFrame(loop); else { vizRaf = 0; level = 0; }
  };
  vizRaf = requestAnimationFrame(loop);
}
ui(); // draw the idle bars
{ g.fillStyle = '#6b655c'; for (let i = 0; i < 7; i++) g.fillRect(i * 8 + 1, canvas.height - 2, 4, 2); }
