// After `vite build`: a real HTML file per route (works on any static host, correct title/OG tags for link previews),
// sitemap, and a 404 page. The app itself (client-side router) takes over once loaded.
import fs from 'node:fs';
import { metaTags, routePaths, SITE } from './site-meta.mjs';

const data = JSON.parse(fs.readFileSync('src/data.json', 'utf8'));
const html = fs.readFileSync('dist/index.html', 'utf8');
const block = /<!--meta:start-->[\s\S]*?<!--meta:end-->/;
if (!block.test(html)) throw new Error('postbuild: meta block markers missing from dist/index.html');
const heroPreload = /<link rel="preload"[^>]*data-hero>/;

for (const p of routePaths(data)) {
  if (p === '/') continue;
  const out = html.replace(heroPreload, '').replace(block, `<!--meta:start-->\n  ${metaTags(p, data)}\n  <!--meta:end-->`);
  fs.mkdirSync(`dist${p}`, { recursive: true });
  fs.writeFileSync(`dist${p}/index.html`, out);
}
fs.writeFileSync('dist/404.html', html.replace(heroPreload, '').replace(block, `<!--meta:start-->\n  ${metaTags('/__404__', data)}\n  <!--meta:end-->`));

// sitemap (same file names the previous site published, so robots.txt and Search Console keep working)
const urls = routePaths(data).map((p) => `<url><loc>${SITE}${p === '/' ? '/' : p}</loc></url>`).join('');
fs.writeFileSync('dist/sitemap-0.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
fs.writeFileSync('dist/sitemap-index.xml', `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE}/sitemap-0.xml</loc></sitemap></sitemapindex>`);
console.log(`postbuild: ${routePaths(data).length} routes, sitemap, 404`);
