import { data, picture } from '../util';
import { setAmbient, setCounter } from '../chrome';

export function about(el: HTMLElement) {
  const a = (data.about ?? { id: '', w: 3, h: 2, ratio: 1.5 }) as any;
  el.innerHTML = `
  <div class="about">
    <section class="a-hero">
      <figure class="a-portrait" style="--r:${a.ratio}">
        <picture><source type="image/webp" srcset="/img/${a.id}-640.webp 640w, /img/${a.id}-1100.webp 1100w" sizes="(max-width:700px) 92vw, 46vw">
        <img src="/img/${a.id}-1100.webp" width="${a.w}" height="${a.h}" alt="Portrait of Doohee Lee" fetchpriority="high" decoding="async"></picture>
      </figure>
      <div class="a-name"><p class="mono">About</p><h1>Doohee <em>Lee</em></h1></div>
    </section>
    <section class="a-lines" aria-label="Biography">
      <p class="line">Based in Georgia.<br>Pursuing photography as a part of everyday life.</p>
      <p class="line">Drawn to stillness; longing for the <em>natural.</em></p>
      <p class="line">Music, film, and the sound of <em>rain.</em></p>
      <p class="line">Grateful that photography allows for <em>thought.</em></p>
    </section>
    <section class="a-contact">
      <p class="mono">Write</p>
      <a class="mail" href="mailto:dui0828@gmail.com" data-cursor="Email">dui0828@gmail.com</a>
    </section>
  </div>`;
  setAmbient((a?.glow as string) || (data.monthly as any[])[0]?.photo.glow || null);
  setCounter(null);
}
