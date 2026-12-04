// Restrained custom cursor: a dot + a lagging ring that opens up (with a label) over interactive things.
import { reduced } from './util';
export function initCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const root = document.getElementById('cursor')!;
  const dot = root.querySelector('.dot') as HTMLElement;
  const ring = root.querySelector('.ring') as HTMLElement;
  const label = ring.querySelector('span') as HTMLElement;
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, shown = false;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!shown) { shown = true; rx = x; ry = y; document.documentElement.classList.add('has-cursor'); }
    const t = (e.target as Element)?.closest?.('[data-cursor], a, button, [role=button]') as HTMLElement | null;
    const txt = t ? (t.dataset.cursor ?? '') : '';
    root.classList.toggle('hot', !!t);
    root.classList.toggle('label', !!txt);
    if (label.textContent !== txt) label.textContent = txt;
  }, { passive: true });
  document.addEventListener('pointerdown', () => root.classList.add('down'));
  document.addEventListener('pointerup', () => root.classList.remove('down'));
  document.documentElement.addEventListener('pointerleave', () => root.classList.add('gone'));
  document.documentElement.addEventListener('pointerenter', () => root.classList.remove('gone'));
  const tick = () => {
    const k = reduced.matches ? 1 : 0.16;
    rx += (x - rx) * k; ry += (y - ry) * k;
    dot.style.transform = `translate3d(${x}px,${y}px,0)`;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    requestAnimationFrame(tick);
  };
  tick();
}
