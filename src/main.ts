import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/geist-mono';
import './style.css';
import { reduced, data } from './util';
import { initCursor } from './cursor';
import { setCounter, setAmbient, say } from './chrome';
import { play, userMuted, startForDrift, isOn } from './audio';
import { home } from './views/home';
import { works } from './views/works';
import { contents } from './views/contents';
import { monthly } from './views/monthly';
import { drift, enterDriftFullscreen } from './views/drift';
import { about } from './views/about';
import { notFound } from './views/notfound';
import { metaFor } from '../scripts/site-meta.mjs';

type Mount = (el: HTMLElement) => void | (() => void);
const NOT_FOUND = '/__404__';
const seriesOf = (p: string) => (data.works as any[]).find((w) => p === `/works/${w.slug}`);
const monthOf = (p: string) => (data.monthly as any[]).find((m) => p === `/monthly/${m.id}`);
const routes: Record<string, Mount> = { '/': home, '/works': contents, '/monthly': (el) => monthly(el), '/drift': drift, '/about': about, [NOT_FOUND]: notFound };
const resolve = (p: string): { title: string; mount: Mount } => {
  const w = seriesOf(p), m = monthOf(p);
  const mount: Mount = w ? (el) => works(el, w.slug) : m ? (el) => monthly(el, m.id) : routes[p];
  return { title: metaFor(p, data).title, mount };
};
const view = document.getElementById('view')!;
let current = '', cleanup: void | (() => void);
const norm = (p: string) => { p = p.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/'; return routes[p] && p !== NOT_FOUND || seriesOf(p) || monthOf(p) ? p : NOT_FOUND; };
const section = (p: string) => (p === '/' ? 'home' : p === NOT_FOUND ? 'notfound' : p === '/works' ? 'contents' : p.split('/')[1]);

function render(path: string, first: boolean) {
  cleanup?.(); cleanup = undefined;
  view.replaceChildren();
  setCounter(null); setAmbient(null);
  const r = resolve(path);
  document.body.dataset.route = section(path);
  document.title = r.title;
  document.querySelectorAll<HTMLAnchorElement>('header nav a').forEach((a) => {
    if (norm(a.pathname) === path || (a.pathname !== '/' && path.startsWith(a.pathname + '/'))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
  cleanup = r.mount(view);
  if (!first) { view.focus({ preventScroll: true }); say(r.title); }
}

export function go(href: string, push = true) {
  const path = norm(new URL(href, location.href).pathname);
  if (path === NOT_FOUND) { location.href = href; return; }
  if (path === current) return;
  const run = () => { if (push) history.pushState({}, '', path); current = path; render(path, false); };
  if ('startViewTransition' in document && !reduced.matches) (document as any).startViewTransition(run); else run();
}

document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[data-link]') as HTMLAnchorElement | null;
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (a.hasAttribute('data-enter') && !userMuted()) play(); // the click is the gesture that allows sound
  if (new URL(a.href).pathname.replace(/\/+$/, '') === '/drift' && !isOn()) startForDrift(); // start inside the click itself (Safari)
  if (new URL(a.href).pathname.replace(/\/+$/, '') === '/drift') enterDriftFullscreen();
  go(a.href);
});
addEventListener('popstate', () => {
  const path = norm(location.pathname);
  const run = () => { current = path; render(path, false); };
  if ('startViewTransition' in document && !reduced.matches) (document as any).startViewTransition(run); else run();
});

current = norm(location.pathname);
render(current, true);
initCursor();
