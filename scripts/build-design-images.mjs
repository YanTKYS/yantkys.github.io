#!/usr/bin/env node
// 「デザイン」タブの図版（images/design/）を、紹介先リポジトリの clone から作り直す。手元で使う道具で、Actions からは実行しない。
//   node scripts/build-design-images.mjs <clone を並べたディレクトリ> [名前の一部]
// 並べておくもの: design-lab / itoman-design / okinawa-icons / okinawa-patterns
// 必要なもの: Node.js 20 以上、Playwright（Chromium）、Noto Sans CJK JP・Noto Serif CJK JP
// 図版ごとの出典と権利は docs/design-images.md を参照。
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'images', 'design');
const [srcArg, only = ''] = process.argv.slice(2);
if (!srcArg) { console.error('使い方: node scripts/build-design-images.mjs <clone を並べたディレクトリ> [名前の一部]'); process.exit(2); }
const src = resolve(srcArg);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const root = path.startsWith('/_self/') ? join(here, 'design-images') : src;
  const file = join(root, path.replace(/^\/_self/, ''));
  try {
    if (!file.startsWith(root + sep)) throw new Error('範囲外');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

/* 画面写真の一覧。高さは、文字や部品の途中で切れない位置を選んである（紹介先の画面が変わったら見直す）
   url: 開くページ / view: ブラウザの幅と高さ / of: 切り抜きの起点にする要素 / below: この要素の下端から切り抜く（図版を避ける）
   clip: 起点からの [x, y, 幅, 高さ]（幅 'fit' は要素の幅）/ frame: iframe の中で開く（比較用の場面条件は埋め込み時だけ働くため）
   noArt: 切り抜き範囲に画像・SVG があれば失敗させる */
const lab = (id, w, h, extra) => ({ url: `/design-lab/site/?design=${id}&width=${w}`, view: [Math.max(w + 60, 900), 1400], of: '.pane__root', clip: [0, 0, w, h], ...extra });
const itoman = (id, w, h) => ({ frame: true, url: `/itoman-design/systems/?theme=${id}&view=dashboard&scene=quarter`, view: [w, 2400], of: '#screen', below: '#screen img', clip: [0, 0, 'fit', h], noArt: true });
const sample = (dir, w, h, extra) => ({ url: `/design-lab/examples/${dir}/`, view: [w, h + 400], of: 'body', clip: [0, 0, w, h], ...extra });
const shots = {
  // 折本は 375px では横組みに切り替わるため、狭い画面用にも縦組みの面を切り出す
  'lab-orihon': lab('h-prime', 768, 798), 'lab-orihon-narrow': lab('h-prime', 768, 798, { clip: [372, 405, 384, 393] }),
  'lab-riso': lab('j-risograph', 768, 632), 'lab-riso-narrow': lab('j-risograph', 375, 530),
  'lab-shore': lab('k-shoreline', 768, 798), 'lab-shore-narrow': lab('k-shoreline', 375, 520),
  'lab-signage': lab('l-signage', 768, 632), 'lab-signage-narrow': lab('l-signage', 375, 600),
  'itoman-kikubatake': itoman('light', 860, 808), 'itoman-kikubatake-narrow': itoman('light', 390, 552),
  'itoman-hare': itoman('hare', 860, 744), 'itoman-hare-narrow': itoman('hare', 390, 566),
  'skill-signage': sample('l-signage-counter-queue', 960, 694), 'skill-signage-narrow': sample('l-signage-counter-queue', 375, 512),
  'skill-orihon': sample('h-prime-room-booking', 960, 720, { clip: [0, 196, 960, 620] }), 'skill-orihon-narrow': sample('h-prime-room-booking', 960, 720, { clip: [474, 398, 464, 418] }),
  'skill-stencil': sample('n-stencil-workshop-registration', 1120, 790), 'skill-stencil-narrow': sample('n-stencil-workshop-registration', 375, 570),
  // 目次に使う縦長の切り抜き
  'cover-lab': lab('h-prime', 768, 1000, { clip: [387, 424, 350, 452] }),
  'cover-itoman': { ...itoman('light', 390, 440), clip: [0, 108, 390, 495] },
  'cover-skills': sample('l-signage-counter-queue', 375, 900, { clip: [16, 300, 343, 440] }),
  'pattern-flyer': { url: '/_self/flyer.html', view: [720, 1018], of: 'body', clip: [0, 0, 720, 1018] },
  'pattern-slide': { url: '/_self/slide.html', view: [960, 540], of: 'body', clip: [0, 0, 960, 540] }
};

/* そのまま使う SVG（CC0 の原本） */
const P = 'okinawa-patterns/assets/', I = 'okinawa-icons/icons/';
const copies = {
  'pattern-breeze': P + 'breeze', 'pattern-blossom': P + 'blossom', 'pattern-gettou': P + 'gettou', 'pattern-reeffish': P + 'reeffish',
  'pattern-turtle': P + 'turtle', 'pattern-indigo': P + 'indigo', 'pattern-hibiscus': P + 'hibiscus',
  'pattern-band-flowerhat': P + 'flowerhat', 'pattern-band-karate': P + 'karate', 'pattern-band-roof': P + 'roof',
  'icon-shisa-outline': I + 'outline/shisa', 'icon-shisa-solid': I + 'solid/shisa', 'icon-shisa-color': I + 'color/shisa'
};

const browser = await chromium.launch();
await mkdir(out, { recursive: true });
const failed = [];

async function shoot(name, s) {
  const narrow = s.view[0] < 500 || s.clip[2] < 500;
  const page = await browser.newPage({ viewport: { width: s.view[0], height: s.view[1] }, deviceScaleFactor: narrow ? 2 : 1.6, locale: 'ja-JP', colorScheme: 'light', reducedMotion: 'reduce' });
  try {
    let doc = page;
    if (s.frame) {
      await page.goto(base + '/_self/frame.html');
      await page.evaluate((u) => { document.querySelector('iframe').src = u; }, s.url);
      await page.waitForLoadState('networkidle');
      doc = page.frames()[1];
    } else await page.goto(base + s.url, { waitUntil: 'networkidle' });
    await doc.waitForSelector(s.below || s.of);
    await doc.evaluate(() => document.fonts.ready);
    const clip = await doc.evaluate(({ of, below, clip: [x, y, width, height] }) => {
      const box = document.querySelector(of).getBoundingClientRect();
      const top = below ? document.querySelector(below).getBoundingClientRect().bottom : box.top;
      return { x: box.left + scrollX + x, y: Math.ceil(top + scrollY + y), width: width === 'fit' ? Math.floor(box.width) : width, height };
    }, s);
    if (s.noArt) {
      const art = await doc.evaluate((c) => [...document.querySelectorAll('body *')].filter((e) => {
        const r = e.getBoundingClientRect(), x = r.left + scrollX, y = r.top + scrollY;
        if (!r.width || !r.height || x >= c.x + c.width || x + r.width <= c.x || y >= c.y + c.height || y + r.height <= c.y) return false;
        const css = [null, '::before', '::after'].map((p) => getComputedStyle(e, p)).map((v) => v.backgroundImage + v.content + v.maskImage).join();
        return /^(img|svg|picture|canvas|video)$/i.test(e.tagName) || css.includes('url(');
      }).map((e) => `${e.tagName}.${e.getAttribute('class') || ''}`), clip);
      if (art.length) throw new Error(`許諾の対象外の図版が範囲に入っています: ${art.join(', ')}`);
    }
    const png = await page.screenshot({ clip, fullPage: true });
    await page.goto('about:blank');
    const webp = await page.evaluate(async (b64) => {   // Chromium で WebP に変換する（追加の道具を使わない）
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', .84).split(',')[1];
    }, png.toString('base64'));
    await writeFile(join(out, name + '.webp'), Buffer.from(webp, 'base64'));
  } catch (e) { failed.push(`${name}: ${e.message}`); }
  await page.close();
}

/* 収録アイコン（Color）を1枚の SVG に並べる。held（保留中）の題材は CC0 の対象外なので含めない */
async function iconWall(name, cols) {
  const meta = JSON.parse(await readFile(join(src, 'okinawa-icons/icons/metadata.json'), 'utf8'));
  const list = (Array.isArray(meta) ? meta : meta.icons).filter((i) => i.status === 'included');
  const cell = 72, pad = 12, rows = Math.ceil(list.length / cols);
  const cells = await Promise.all(list.map(async (icon, i) => {
    const svg = await readFile(join(src, `${I}color/${icon.slug}.svg`), 'utf8');
    if (/\bid="/.test(svg)) throw new Error(`${icon.slug}: id が重複するおそれがあります`);
    return svg.trim().replace(/^<svg [^>]*>/, `<svg x="${(i % cols) * cell + pad}" y="${Math.floor(i / cols) * cell + pad}" width="48" height="48" viewBox="0 0 48 48" fill="none">`);
  }));
  await writeFile(join(out, name + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" viewBox="0 0 ${cols * cell} ${rows * cell}">\n${cells.join('\n')}\n</svg>\n`);
}

const queue = Object.entries(shots).filter(([n]) => n.includes(only));
await Promise.all(Array.from({ length: 5 }, async () => { for (let j; (j = queue.shift());) await shoot(...j); }));
for (const [n, path] of Object.entries(copies)) if (n.includes(only)) await copyFile(join(src, path + '.svg'), join(out, n + '.svg'));
/* 配色違いは公開中の配色表（palettes.js）の値で原本の色を置き換える。配布版の -light / -mono と同じ色になる */
const palettes = new Function((await readFile(join(src, 'okinawa-patterns/palettes.js'), 'utf8')) + '\nreturn palettes;')();
const hibiscus = await readFile(join(src, P + 'hibiscus.svg'), 'utf8');
for (const [i, tone] of [[1, 'light'], [2, 'mono']]) {
  const map = new Map(palettes.hibiscus.map((row) => [row[0], row[i]]));
  await writeFile(join(out, `pattern-hibiscus-${tone}.svg`), hibiscus.replace(/#[0-9a-f]{6}/g, (c) => map.get(c) || c));
}
await iconWall('icon-wall', 10);
await iconWall('icon-wall-narrow', 5);

await browser.close();
server.close();
if (failed.length) { failed.forEach((f) => console.error(f)); process.exit(1); }
console.log('images/design/ を更新しました');
