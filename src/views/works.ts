import { data, picture, pad, reduced } from '../util';
import { setAmbient, setCounter, say } from '../chrome';
import { setDuck } from '../audio';

const vt = (fn: () => void) => {
  if ('startViewTransition' in document && !reduced.matches) return (document as any).startViewTransition(fn) as { finished: Promise<void> };
  fn(); return { finished: Promise.resolve() };
};

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const countWord = (n: number) => WORDS[n] ?? String(n);

export function works(el: HTMLElement, startSlug?: string) {
  const series: any[] = data.works;
  const flat: { p: any; s: any; k: number }[] = series.flatMap((s) => s.photos.map((p: any, k: number) => ({ p, s, k })));
  const total = flat.length;
  let g = 0;
  const panels = series.map((s, si) => {
    const start = g;
    const frames = s.photos.map((p: any, k: number) => {
      const i = g++;
      return `<div class="frame" data-i="${i}" style="--r:${p.ratio}">
        <button type="button" class="frame-btn" data-cursor="View" aria-label="Open frame ${k + 1} of ${s.photos.length}, ${s.title}">
          ${picture(p, { sizes: '(max-width: 700px) 86vw, 62vh', alt: p.caption || p.title || `${s.title} — frame ${k + 1} of ${s.photos.length}`, eager: i < 3 })}
        </button>
        <span class="fn mono" aria-hidden="true">${pad(i + 1)}</span>
      </div>`;
    }).join('');
    return `<div class="panel" data-start="${start}">
        <span class="p-num mono" aria-hidden="true">${pad(si + 1)} — ${pad(series.length)}</span>
        <h2 class="p-title">${s.title}</h2>
        ${s.intro ? `<p class="p-intro">${s.intro}</p>` : ''}
        <p class="p-meta mono">${s.year} · ${s.photos.length} frames</p>
      </div>${frames}`;
  }).join('');

  el.innerHTML = `
  <h1 class="sr">Works</h1>
  <a class="reel-toc mono" href="/works" data-link data-cursor="Contents">← Contents</a>
  <section class="reel" id="reel" aria-label="Works — a horizontal reel. Scroll, drag, swipe or use the arrow keys.">
    <div class="track">
      <div class="panel lead">
        <p class="p-num mono" aria-hidden="true">Works</p>
        <h2 class="p-title">${countWord(series.length)} series,<br><em>${total} frames.</em></h2>
        <p class="p-meta mono hint"><span class="hint-fine">Scroll · drag · ← →</span><span class="hint-touch">Swipe →</span></p>
      </div>
      ${panels}
      <div class="panel end"><button type="button" class="again" data-cursor="Rewind">Back to the start ↺</button></div>
    </div>
  </section>
  <div class="reel-progress" aria-hidden="true"><i></i></div>
  <dialog class="lightbox" id="lb" aria-label="Photograph viewer">
    <div class="lb-stage" tabindex="-1" autofocus></div>
    <p class="lb-cap mono"><span class="lb-series"></span><span class="lb-n"></span></p>
    <button type="button" class="lb-btn lb-close" data-cursor="Close">Close</button>
    <button type="button" class="lb-btn lb-prev" aria-label="Previous frame" data-cursor="Prev">←</button>
    <button type="button" class="lb-btn lb-next" aria-label="Next frame" data-cursor="Next">→</button>
  </dialog>`;

  const reel = el.querySelector('.reel') as HTMLElement;
  const bar = el.querySelector('.reel-progress i') as HTMLElement;
  const frames = [...el.querySelectorAll<HTMLElement>('.frame')];
  const lb = el.querySelector('#lb') as HTMLDialogElement;
  const stage = lb.querySelector('.lb-stage') as HTMLElement;

  // ---- geometry
  let centers: number[] = [];
  const measure = () => { centers = frames.map((f) => f.offsetLeft + f.offsetWidth / 2); };
  const max = () => reel.scrollWidth - reel.clientWidth;
  const clamp = (v: number) => Math.max(0, Math.min(max(), v));
  const centerOf = (i: number) => clamp(centers[i] - reel.clientWidth / 2);

  // ---- smooth scrolling physics (wheel → lerp, drag w/ inertia). Touch uses native scrolling + snap.
  let target = 0, cur = 0, raf = 0;
  const loop = () => {
    const d = target - cur;
    cur = Math.abs(d) < 0.4 ? target : cur + d * (reduced.matches ? 1 : 0.1);
    reel.scrollLeft = cur;
    raf = cur === target ? 0 : requestAnimationFrame(loop);
  };
  const kick = (t: number, instant = false) => {
    target = clamp(t);
    if (instant) { cancelAnimationFrame(raf); raf = 0; cur = target; reel.scrollLeft = cur; return; }
    if (!raf) raf = requestAnimationFrame(loop);
  };
  reel.addEventListener('scroll', () => {
    if (!raf && Math.abs(reel.scrollLeft - cur) > 1.5) { cur = target = reel.scrollLeft; }
    update();
  }, { passive: true });
  reel.addEventListener('wheel', (e) => {
    if (e.ctrlKey || lb.open) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      kick((raf ? target : cur) + e.deltaY * (e.deltaMode === 1 ? 32 : 1.15));
    }
  }, { passive: false });

  // mouse drag with inertia
  let drag: { x: number; s: number; id: number; moved: boolean; v: number; lx: number; lt: number } | null = null;
  let justDragged = false;
  reel.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    drag = { x: e.clientX, s: reel.scrollLeft, id: e.pointerId, moved: false, v: 0, lx: e.clientX, lt: performance.now() };
  });
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  function onMove(e: PointerEvent) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; reel.setPointerCapture(drag.id); reel.classList.add('dragging'); }
    if (!drag.moved) return;
    const now = performance.now();
    drag.v = (drag.lx - e.clientX) / Math.max(1, now - drag.lt);
    drag.lx = e.clientX; drag.lt = now;
    kick(drag.s - dx, true);
  }
  function onUp() {
    if (!drag) return;
    if (drag.moved) { justDragged = true; setTimeout(() => (justDragged = false), 0); reel.classList.remove('dragging'); kick(cur + drag.v * 260); }
    drag = null;
  }

  // ---- active frame
  let active = -1;
  function update() {
    const mid = reel.scrollLeft + reel.clientWidth / 2;
    let best = 0, bd = 1e9;
    for (let i = 0; i < centers.length; i++) { const d = Math.abs(centers[i] - mid); if (d < bd) { bd = d; best = i; } }
    bar.style.transform = `scaleX(${max() > 0 ? reel.scrollLeft / max() : 0})`;
    if (best !== active) {
      frames[active]?.classList.remove('is-active');
      active = best; frames[best].classList.add('is-active');
      const { p, s, k } = flat[best];
      setCounter(best + 1, total, s.title);
      setAmbient(p.glow);
      say(`${s.title}, frame ${k + 1} of ${s.photos.length}`);
    }
  }
  const ro = new ResizeObserver(() => { measure(); update(); });
  ro.observe(reel); ro.observe(el.querySelector('.track')!);
  document.fonts?.ready.then(() => { measure(); update(); });
  measure(); update();
  const jumpToStart = () => {
    if (!startSlug) return;
    const idx = series.findIndex((x) => x.slug === startSlug);
    const panel = el.querySelectorAll<HTMLElement>('.panel[data-start]')[idx];
    if (panel) kick(panel.offsetLeft - parseFloat(getComputedStyle(el.querySelector('.track')!).paddingLeft), true);
    update();
  };
  jumpToStart();
  document.fonts?.ready.then(jumpToStart);

  const step = (dir: number) => kick(centerOf(Math.max(0, Math.min(total - 1, active + dir))));
  el.querySelector('.again')!.addEventListener('click', () => kick(0));

  // ---- lightbox (shared-element morph via View Transitions)
  let li = 0;
  // Slides are sized and positioned in px from the viewport (not by CSS layout) so a new slide can never
  // be laid out at a transient size/position while it is being inserted.
  const place = (d: HTMLElement) => {
    const r = Number(d.dataset.r), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const vw = lb.clientWidth, vh = lb.clientHeight, top = 4.5 * rem, bot = 5 * rem;
    const h = Math.min(vh - top - bot, (vw * 0.94) / r), w = h * r;
    Object.assign((d.querySelector('img') as HTMLElement).style, { width: `${w}px`, height: `${h}px`, left: `${(vw - w) / 2}px`, top: `${top + (vh - top - bot - h) / 2}px` });
  };
  const placeAll = () => stage.querySelectorAll<HTMLElement>('.lb-slide').forEach(place);
  addEventListener('resize', placeAll);
  const slide = (i: number) => {
    const { p, s, k } = flat[i];
    const d = document.createElement('div');
    d.className = 'lb-slide';
    d.dataset.r = String(p.ratio);
    d.innerHTML = picture(p, { sizes: '94vw', alt: p.caption || p.title || `${s.title} — frame ${k + 1} of ${s.photos.length}`, eager: true });
    return d;
  };
  const caps = (i: number) => {
    const { p, s, k } = flat[i];
    (lb.querySelector('.lb-series') as HTMLElement).textContent = p.title ? `${s.title}, ${s.year} — ${p.title}` : `${s.title}, ${s.year}`;
    (lb.querySelector('.lb-n') as HTMLElement).textContent = `${pad(k + 1)} / ${pad(s.photos.length)}`;
    setAmbient(p.glow);
  };
  const fill = (i: number) => { li = i; const d = slide(i); stage.replaceChildren(d); place(d); caps(i); };
  const imgOf = (i: number) => frames[i].querySelector('img') as HTMLElement;
  const photoVT = (fn: () => void) => {
    document.documentElement.dataset.vt = 'photo';
    const t = vt(fn);
    t.finished.catch(() => {}).finally(() => { delete document.documentElement.dataset.vt; });
    return t;
  };
  function openLb(i: number) {
    const img = imgOf(i);
    img.style.viewTransitionName = 'hero';
    const t = photoVT(() => {
      img.style.viewTransitionName = '';
      lb.showModal(); fill(i);
      (stage.querySelector('img') as HTMLElement).style.viewTransitionName = 'hero';
    });
    t.finished.catch(() => {}).finally(() => { (stage.querySelector('img') as HTMLElement | null)?.style.removeProperty('view-transition-name'); });
    setDuck(true);
  }
  function closeLb() {
    if (!lb.open) return;
    kick(centerOf(li), true); update();
    const img = imgOf(li);
    (stage.querySelector('img') as HTMLElement).style.viewTransitionName = 'hero';
    const t = photoVT(() => { lb.close(); img.style.viewTransitionName = 'hero'; });
    t.finished.catch(() => {}).finally(() => { img.style.viewTransitionName = ''; });
    frames[li].querySelector('button')!.focus({ preventScroll: true });
    setDuck(false);
  }
  // Stepping: no page-level view transition (it replayed the whole enter animation). The next photo
  // fades in over the current one; the old one is released afterwards.
  const stepLb = async (d: number) => {
    const n = li + d; if (n < 0 || n >= total) return;
    const old = [...stage.children] as HTMLElement[];
    const nu = slide(n); nu.classList.add('enter');
    li = n; caps(n);
    // decode first, insert after: inserting an undecoded image gave one frame of wrong size (a visible twitch)
    const im = nu.querySelector('img') as HTMLImageElement;
    try { await im.decode(); } catch { /* show anyway */ }
    if (li !== n) return;
    stage.append(nu); place(nu);
    void nu.offsetWidth;
    requestAnimationFrame(() => { nu.classList.remove('enter'); old.forEach((o) => o.classList.add('leave')); });
    setTimeout(() => old.forEach((o) => o.remove()), 1100);
  };
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('.frame-btn');
    if (b && !justDragged) openLb(Number((b.parentElement as HTMLElement).dataset.i));
  });
  lb.querySelector('.lb-close')!.addEventListener('click', closeLb);
  lb.querySelector('.lb-prev')!.addEventListener('click', () => stepLb(-1));
  lb.querySelector('.lb-next')!.addEventListener('click', () => stepLb(1));
  lb.addEventListener('cancel', (e) => { e.preventDefault(); closeLb(); });
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target === stage) closeLb(); });
  let sx = 0, sy = 0;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepLb(dx < 0 ? 1 : -1);
    else if (dy > 90) closeLb();
  }, { passive: true });

  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (lb.open) {
      if (e.key === 'ArrowRight') { e.preventDefault(); stepLb(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLb(-1); }
      return; // Esc handled by dialog 'cancel'
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' && !(e.target as Element).closest('button')) { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') { e.preventDefault(); kick(0); }
    else if (e.key === 'End') { e.preventDefault(); kick(max()); }
  };
  addEventListener('keydown', key);
  // keyboard focus moves the reel
  reel.addEventListener('focusin', (e) => {
    const f = (e.target as Element).closest('.frame') as HTMLElement | null;
    if (f && !lb.open) kick(centerOf(Number(f.dataset.i)));
  });

  return () => {
    removeEventListener('keydown', key); removeEventListener('resize', placeAll); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp);
    cancelAnimationFrame(raf); ro.disconnect(); if (lb.open) lb.close(); setDuck(false);
  };
}
