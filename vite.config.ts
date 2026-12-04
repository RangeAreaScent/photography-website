import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { metaTags } from './scripts/site-meta.mjs';

const readData = () => JSON.parse(fs.readFileSync('src/data.json', 'utf8'));

// index.html: home-page meta + preload of the hero photo (postbuild swaps the meta per route and drops the preload elsewhere).
const html = (): Plugin => ({
  name: 'site-html',
  transformIndexHtml(src) {
    const d = readData();
    const p = d.monthly[0]?.photo;
    const preload = p
      ? `<link rel="preload" as="image" type="image/avif" imagesrcset="${p.sizes.map((s: any) => `/img/${p.id}-${s.w}.avif ${s.w}w`).join(', ')}" imagesizes="(max-width: 700px) 92vw, 60vw" fetchpriority="high" data-hero>`
      : '';
    return src.replace('<!--meta-->', `<!--meta:start-->\n  ${metaTags('/', d)}\n  <!--meta:end-->\n  ${preload}`);
  },
});

// dev only: when the admin GUI (or you) change anything under src/content, regenerate the site data and reload.
const watchContent = (): Plugin => ({
  name: 'watch-content',
  configureServer(server) {
    let t: NodeJS.Timeout | undefined, running = false;
    const run = () => {
      if (running) return;
      running = true;
      spawn('node', ['scripts/prepare-site.mjs'], { stdio: 'inherit' }).on('exit', () => { running = false; server.ws.send({ type: 'full-reload' }); });
    };
    server.watcher.add('src/content');
    server.watcher.on('all', (_e, file) => {
      if (/[\\/]src[\\/]content[\\/].*\.(md|jpe?g)$/i.test(file)) { clearTimeout(t); t = setTimeout(run, 400); }
    });
  },
});

export default defineConfig({
  plugins: [html(), watchContent()],
  // 4321 like the old site (start.command opens it); strictPort so it never silently lands on the admin's 4322
  server: { port: 4321, strictPort: true, host: true, watch: { ignored: ['**/originals/**', '**/public/img/**', '**/public/og/**', '**/src/data.json'] } },
  preview: { port: 4321, strictPort: true, host: true },
  build: { target: 'esnext', assetsInlineLimit: 0 },
});
