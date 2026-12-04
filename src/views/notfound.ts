import { data, picture, MONTHS } from '../util';
import { setAmbient, setCounter } from '../chrome';

export function notFound(el: HTMLElement) {
  const m = (data.monthly as any[])[0];
  el.innerHTML = `
  <section class="notfound">
    <h1>Nothing <em>here.</em></h1>
    <p class="mono"><a href="/" data-link data-cursor="Home">Return</a></p>
    ${m ? `<a class="nf-photo" style="--r:${m.photo.ratio}" href="/monthly/${m.id}" data-link data-cursor="View" aria-label="Latest monthly photograph — ${MONTHS[m.month - 1]} ${m.year}">${picture(m.photo, { sizes: '(max-width: 700px) 92vw, 40vw', alt: `${m.title}`, eager: true })}</a>` : ''}
  </section>`;
  setAmbient(m?.photo.glow ?? null);
  setCounter(null);
}
