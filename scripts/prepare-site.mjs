// Content (src/content/**.md + processed JPEGs) → what the site renders from:
//   public/img/*.avif|webp   responsive images (3 sizes), named by a hash of the source file so edits never serve stale copies
//   public/og/*.jpg          1200x630 link-preview images
//   src/data.json            everything the front end needs (works, monthly, about)
// All three are generated (gitignored). Runs before dev/build, after prepare-photos (originals → src/content).
// Missing or unreadable files are skipped with a warning; they never break the build.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import matter from 'gray-matter';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'src/content');
const IMG = path.join(ROOT, 'public/img');
const OG = path.join(ROOT, 'public/og');
const LONG = [900, 1800, 2800]; // long-side targets

const hashOf = (file) => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const mdFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : []);

export async function prepareSite({ quiet = false } = {}) {
  fs.mkdirSync(IMG, { recursive: true });
  fs.mkdirSync(OG, { recursive: true });
  const keepImg = new Set(), keepOg = new Set();
  const log = (...a) => { if (!quiet) console.log(...a); };

  async function processPhoto(abs, idBase) {
    const hash = hashOf(abs);
    const id = `${idBase}-${hash}`;
    const meta = await sharp(abs).metadata();
    const swap = meta.orientation && meta.orientation >= 5;
    const rw = swap ? meta.height : meta.width, rh = swap ? meta.width : meta.height;
    const landscape = rw >= rh;
    const sizes = [];
    for (const L of LONG) {
      const long = Math.min(L, Math.max(rw, rh));
      const tw = landscape ? long : Math.round((long * rw) / rh);
      if (sizes.some((s) => s.w === tw)) continue;
      const f = `${id}-${tw}`;
      keepImg.add(`${f}.avif`); keepImg.add(`${f}.webp`);
      if (!fs.existsSync(`${IMG}/${f}.avif`) || !fs.existsSync(`${IMG}/${f}.webp`)) {
        const base = sharp(abs).rotate().resize({ width: tw });
        await base.clone().avif({ quality: 52, effort: 3 }).toFile(`${IMG}/${f}.avif`);
        await base.clone().webp({ quality: 80 }).toFile(`${IMG}/${f}.webp`);
      }
      sizes.push({ w: tw });
    }
    const tiny = await sharp(abs).rotate().resize({ width: 24 }).blur(0.5).webp({ quality: 60 }).toBuffer();
    // 1200x630 cover crop for link previews
    const og = `${id}.jpg`;
    keepOg.add(og);
    if (!fs.existsSync(`${OG}/${og}`)) await sharp(abs).rotate().resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82 }).toFile(`${OG}/${og}`);
    return { id, w: rw, h: rh, ratio: Math.round((rw / rh) * 1000) / 1000, sizes, glow: 'data:image/webp;base64,' + tiny.toString('base64'), og };
  }

  const data = { works: [], monthly: [], about: null };

  // ---- works: slug = md file name (same as the old site and the admin GUI)
  for (const f of mdFiles(path.join(CONTENT, 'works'))) {
    const slug = f.replace(/\.md$/, '');
    let fm;
    try { fm = matter(fs.readFileSync(path.join(CONTENT, 'works', f), 'utf8')).data; } catch (e) { console.warn(`[site] skipped ${f}: ${e.message}`); continue; }
    const photos = [];
    for (const [i, p] of (fm.photos ?? []).entries()) {
      const abs = path.resolve(CONTENT, 'works', String(p.src ?? ''));
      if (!p.src || !fs.existsSync(abs)) { console.warn(`[site] works/${slug}: missing photo ${p.src}`); continue; }
      try {
        const info = await processPhoto(abs, `w-${clean(slug)}-${clean(path.basename(abs, path.extname(abs)))}`);
        photos.push({ ...info, title: p.title || undefined, caption: p.caption || undefined, series: fm.title, year: fm.year });
      } catch (e) { console.warn(`[site] works/${slug}: cannot read ${p.src}: ${e.message}`); }
    }
    data.works.push({ slug, title: fm.title ?? slug, year: fm.year, order: fm.order ?? 0, intro: fm.intro || undefined, photos });
  }
  data.works.sort((a, b) => a.order - b.order);

  // ---- monthly: id = md file name
  for (const f of mdFiles(path.join(CONTENT, 'monthly'))) {
    const id = f.replace(/\.md$/, '');
    let parsed;
    try { parsed = matter(fs.readFileSync(path.join(CONTENT, 'monthly', f), 'utf8')); } catch (e) { console.warn(`[site] skipped ${f}: ${e.message}`); continue; }
    const { data: fm, content } = parsed;
    const abs = path.resolve(CONTENT, 'monthly', String(fm.photo ?? ''));
    if (!fm.photo || !fs.existsSync(abs)) { console.warn(`[site] monthly/${id}: missing photo ${fm.photo}`); continue; }
    const date = new Date(fm.date);
    if (Number.isNaN(date.getTime())) { console.warn(`[site] monthly/${id}: bad date`); continue; }
    try {
      const photo = await processPhoto(abs, `m-${clean(id)}`);
      data.monthly.push({
        id, date: date.toISOString().slice(0, 10), month: date.getUTCMonth() + 1, year: date.getUTCFullYear(),
        title: fm.caption || id,
        note: content.trim().split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean),
        photo,
      });
    } catch (e) { console.warn(`[site] monthly/${id}: cannot read photo: ${e.message}`); }
  }
  data.monthly.sort((a, b) => b.date.localeCompare(a.date));

  // ---- about portrait
  const portrait = path.join(ROOT, 'src/assets/doohee.webp');
  if (fs.existsSync(portrait)) {
    const pm = await sharp(portrait).metadata();
    const h = hashOf(portrait);
    for (const w of [640, 1100]) {
      const name = `about-${h}-${w}.webp`;
      keepImg.add(name);
      if (!fs.existsSync(`${IMG}/${name}`)) await sharp(portrait).resize({ width: w }).webp({ quality: 82 }).toFile(`${IMG}/${name}`);
    }
    const og = `about-${h}.jpg`;
    keepOg.add(og);
    if (!fs.existsSync(`${OG}/${og}`)) await sharp(portrait).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82 }).toFile(`${OG}/${og}`);
    const ab = await sharp(portrait).resize({ width: 24 }).webp({ quality: 60 }).toBuffer();
    data.about = { id: `about-${h}`, w: pm.width, h: pm.height, ratio: pm.width / pm.height, glow: 'data:image/webp;base64,' + ab.toString('base64'), og };
  }

  // drop generated files nothing refers to any more
  let pruned = 0;
  for (const [dir, keep] of [[IMG, keepImg], [OG, keepOg]]) {
    for (const f of fs.readdirSync(dir)) if (!keep.has(f) && !f.startsWith('.')) { fs.unlinkSync(path.join(dir, f)); pruned++; }
  }

  fs.writeFileSync(path.join(ROOT, 'src/data.json'), JSON.stringify(data));
  log(`site data: ${data.works.length} series (${data.works.reduce((n, w) => n + w.photos.length, 0)} photos), ${data.monthly.length} months${pruned ? `, ${pruned} stale files removed` : ''}`);
  return data;
}

// run when invoked as a script (compare as URLs: a plain string compare breaks on folder names with spaces)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await prepareSite();
