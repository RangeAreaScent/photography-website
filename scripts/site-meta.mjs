// Titles, descriptions and link-preview images per route. Shared by the build (static HTML, sitemap) and the app (document.title),
// so the two can never disagree. Wording matches the previous (Astro) site.
export const SITE = 'https://d612.space';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtMonth = (m) => `${MONTHS[m.month - 1]} ${m.year}`;

export function routePaths(data) {
  return ['/', '/works', ...data.works.map((w) => `/works/${w.slug}`), '/monthly', ...data.monthly.map((m) => `/monthly/${m.id}`), '/drift', '/about'];
}

/** @returns {{title:string, description:string, og?:string, type:'website'|'article'}} */
export function metaFor(path, data) {
  const latest = data.monthly[0];
  if (path === '/') {
    return {
      title: 'Doohee Lee — Photographs',
      description: latest?.title ? `${fmtMonth(latest)} — ${latest.title}. Photographs by Doohee Lee.` : 'Selected photographs and a monthly photograph by Doohee Lee.',
      og: latest?.photo.og, type: 'website',
    };
  }
  if (path === '/works') return { title: 'Works — Doohee Lee', description: 'Photo series by Doohee Lee.', og: data.works[0]?.photos[0]?.og, type: 'website' };
  if (path === '/monthly') return { title: 'Monthly — Doohee Lee', description: 'A photograph a month, newest first.', og: latest?.photo.og, type: 'website' };
  if (path === '/drift') return { title: 'Drift — Doohee Lee', description: 'Every photograph, in no particular order.', og: latest?.photo.og, type: 'website' };
  if (path === '/about') return { title: 'About — Doohee Lee', description: 'Doohee Lee — based in Georgia, pursuing photography as a part of everyday life.', og: data.about?.og, type: 'website' };
  const w = data.works.find((x) => path === `/works/${x.slug}`);
  if (w) return { title: `${w.title} — Doohee Lee`, description: `${w.title}, ${w.year}${w.intro ? ` — ${w.intro}` : ''}`, og: w.photos[0]?.og, type: 'article' };
  const m = data.monthly.find((x) => path === `/monthly/${x.id}`);
  if (m) return { title: `${fmtMonth(m)} — Doohee Lee`, description: `Monthly photograph — ${fmtMonth(m)}${m.title && m.title !== m.id ? ` · ${m.title}` : ''}.`, og: m.photo.og, type: 'article' };
  return { title: 'Not here — Doohee Lee', description: 'A page that does not exist on this archive.', type: 'website' };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The <head> block between <!--meta:start--> and <!--meta:end--> for a route. */
export function metaTags(path, data) {
  const m = metaFor(path, data);
  const nf = path === '/__404__';
  const url = SITE + (path === '/' ? '/' : path);
  const img = m.og ? `${SITE}/og/${m.og}` : null;
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}">`,
    !nf && `<link rel="canonical" href="${url}">`,
    nf && `<meta name="robots" content="noindex">`,
    `<meta property="og:type" content="${m.type}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    !nf && `<meta property="og:url" content="${url}">`,
    `<meta property="og:site_name" content="Doohee Lee — Photographs">`,
    img && `<meta property="og:image" content="${img}">`,
    img && `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${esc(m.title)}">`,
    `<meta name="twitter:description" content="${esc(m.description)}">`,
    img && `<meta name="twitter:image" content="${img}">`,
  ].filter(Boolean).join('\n  ');
}
