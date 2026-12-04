import data from './data.json';
export { data };
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const pad = (n: number, l = 2) => String(n).padStart(l, '0');
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/** <picture> with AVIF + WebP at 3 sizes. Width/height are intrinsic so layout never shifts. */
export function picture(p: any, o: { sizes: string; alt: string; eager?: boolean; cls?: string; id?: string } ) {
  const set = (ext: string) => p.sizes.map((s: any) => `/img/${p.id}-${s.w}.${ext} ${s.w}w`).join(', ');
  const mid = p.sizes[Math.min(1, p.sizes.length - 1)].w;
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${o.sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${o.sizes}">` +
    `<img ${o.cls ? `class="${o.cls}"` : ''} src="/img/${p.id}-${mid}.webp" width="${p.w}" height="${p.h}" alt="${o.alt.replace(/"/g, '&quot;')}" ` +
    `style="--r:${p.ratio}" decoding="async" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'}></picture>`;
}

export const all = () => [
  ...data.works.flatMap((w: any) => w.photos.map((p: any, i: number) => ({ p, cap: `${w.title}, ${w.year}`, alt: p.caption || p.title || `${w.title} — frame ${i + 1} of ${w.photos.length}` }))),
  ...data.monthly.map((m: any) => ({ p: m.photo, cap: `${MONTHS[m.month - 1]} ${m.year} — ${m.title}`, alt: `${m.title}, ${MONTHS[m.month - 1]} ${m.year}` })),
];

export function shuffle<T>(a: T[]): T[] {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
