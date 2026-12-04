import { data, pad } from '../util';
import { setAmbient, setCounter } from '../chrome';

/** Works table of contents: a typographic index; hovering/focusing a series lights the room with its first frame. */
export function contents(el: HTMLElement) {
  const list: any[] = data.works;
  const total = list.reduce((n, w) => n + w.photos.length, 0);
  el.innerHTML = `
  <section class="toc" aria-label="Works — contents">
    <h1 class="sr">Works</h1>
    <p class="toc-kicker mono">Contents — ${list.length} series, ${total} frames</p>
    <ol class="toc-list">
      ${list.map((w, i) => `<li>
        <a class="toc-row" href="/works/${w.slug}" data-link data-i="${i}" data-cursor="Enter">
          <span class="toc-n mono">${pad(i + 1)}</span>
          <span class="toc-t">${w.title}</span>
          <span class="toc-m mono">${w.year} · ${w.photos.length} frames</span>
          ${w.intro ? `<span class="toc-i">${w.intro}</span>` : ''}
        </a>
      </li>`).join('')}
    </ol>
    <a class="toc-all mono" href="/works/${list[0].slug}" data-link data-cursor="Play">Or travel the whole reel →</a>
  </section>`;
  const rows = [...el.querySelectorAll<HTMLElement>('.toc-row')];
  const root = el.querySelector('.toc') as HTMLElement;
  const light = (i: number | null) => {
    root.classList.toggle('lit', i != null);
    rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    setAmbient(list[i ?? 0].photos[0].glow);
  };
  rows.forEach((r, k) => {
    r.addEventListener('pointerenter', () => light(k));
    r.addEventListener('focus', () => light(k));
  });
  root.addEventListener('pointerleave', () => light(null));
  light(null);
  setCounter(list.length, undefined, 'series');
}
