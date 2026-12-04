import { data, picture, MONTHS, pad } from '../util';
import { setAmbient, setCounter } from '../chrome';

export function home(el: HTMLElement) {
  const m = (data.monthly as any[])[0];
  if (!m) { el.innerHTML = '<section class="home"><h1 class="sr">Doohee Lee — Photographs</h1><p class="home-word" style="--ch:9">Soon</p></section>'; return; }
  const mo = MONTHS[m.month - 1];
  el.innerHTML = `
  <section class="home">
    <h1 class="sr">Doohee Lee — Photographs</h1>
    <a class="home-photo" style="--r:${m.photo.ratio}" href="/monthly" data-link data-cursor="Monthly" aria-label="Latest monthly photograph: ${m.title}, ${mo} ${m.year}">
      ${picture(m.photo, { sizes: '(max-width: 700px) 92vw, 60vw', alt: `${m.title} — ${mo} ${m.year}`, eager: true })}
    </a>
    <p class="home-word" aria-hidden="true" style="--ch:${mo.length}">${mo}</p>
    <div class="home-meta">
      <span class="mono">Latest — Monthly ${pad(data.monthly.length)}</span>
      <p>${m.title}</p>
    </div>
    <nav class="home-cta" aria-label="Start">
      <a href="/works" data-link data-enter class="enter">Enter the room <i aria-hidden="true">→</i></a>
      <a href="/drift" data-link class="alt">or just drift</a>
    </nav>
  </section>`;
  setAmbient(m.photo.glow);
  setCounter(m.month, 12, `${mo} ${m.year}`);
}
