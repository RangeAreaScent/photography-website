// Shared chrome: ambient light, big counter, screen-reader status.
const amb = document.getElementById('ambient')!;
const layers = [amb.querySelector('.a') as HTMLElement, amb.querySelector('.b') as HTMLElement];
let cur = 0, lastUrl = '';
export function setAmbient(url: string | null) {
  if (url === lastUrl) return;
  lastUrl = url || '';
  const next = layers[1 - cur];
  next.style.backgroundImage = url ? `url(${url})` : '';
  next.classList.add('on'); layers[cur].classList.remove('on');
  cur = 1 - cur;
}
export const ambientEl = amb;

const counter = document.getElementById('counter')!;
const nEl = counter.querySelector('.n') as HTMLElement;
const ofEl = counter.querySelector('.of') as HTMLElement;
const lblEl = counter.querySelector('.lbl') as HTMLElement;
const status = document.getElementById('status')!;
let lastN = '';
export function setCounter(n: number | null, total?: number, label = '') {
  counter.classList.toggle('off', n == null);
  if (n == null) return;
  const s = String(n).padStart(2, '0');
  if (s !== lastN) { nEl.textContent = s; nEl.classList.remove('tick'); void nEl.offsetWidth; nEl.classList.add('tick'); lastN = s; }
  ofEl.textContent = total ? `/ ${String(total).padStart(2, '0')}` : '';
  lblEl.textContent = label;
}
export function say(t: string) { status.textContent = t; }
