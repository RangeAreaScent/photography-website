import { data, picture, MONTHS, pad } from '../util';
import { setAmbient, setCounter } from '../chrome';

export function monthly(el: HTMLElement, focusId?: string) {
  const list: any[] = data.monthly;
  el.innerHTML = `
  <div class="monthly">
    <h1 class="sr">Monthly — one photograph a month, newest first</h1>
    <p class="m-kicker mono" aria-hidden="true">Monthly — newest first</p>
    ${list.map((m, i) => {
      const mo = MONTHS[m.month - 1];
      return `<article class="month" data-i="${i}" style="--r:${m.photo.ratio}" aria-labelledby="m-${m.id}">
        <span class="m-num" aria-hidden="true">${pad(m.month)}</span>
        <div class="m-photo">${picture(m.photo, { sizes: '(max-width: 900px) 92vw, 62vw', alt: `${m.title} — ${mo} ${m.year}`, eager: i === 0 })}</div>
        <div class="m-text">
          <p class="mono">${mo} ${m.year}</p>
          <h2 id="m-${m.id}">${m.title}</h2>
          <div class="note">${m.note.map((p: string) => `<p>${p}</p>`).join('')}</div>
        </div>
      </article>`;
    }).join('')}
    <footer class="m-end mono">${list.length} photographs so far — one more next month.</footer>
  </div>`;
  const items = [...el.querySelectorAll<HTMLElement>('.month')];
  if (!list.length) { el.innerHTML = '<div class="monthly"><h1 class="sr">Monthly</h1><p class="m-kicker mono">Nothing here yet.</p></div>'; return; }
  const set = (i: number) => { const m = list[i]; setCounter(m.month, 12, `${MONTHS[m.month - 1]} ${m.year}`); setAmbient(m.photo.glow); };
  const start = Math.max(0, list.findIndex((m) => m.id === focusId));
  set(start);
  if (focusId && start >= 0) requestAnimationFrame(() => items[start]?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' }));
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) set(Number((e.target as HTMLElement).dataset.i));
  }, { rootMargin: '-45% 0px -45% 0px' });
  items.forEach((i) => io.observe(i));
  return () => io.disconnect();
}
