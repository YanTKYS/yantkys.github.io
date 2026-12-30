#!/usr/bin/env node
// 配信するデータファイルの形式を検証する。問題があれば終了コード 1。
//   node scripts/check-data.mjs [dir]   （既定: カレントディレクトリ）
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] || '.';
const errors = [];
const warnings = [];
const load = (name) => {
  try { return JSON.parse(readFileSync(join(dir, name), 'utf8')); }
  catch (e) { errors.push(`${name}: ${e.message}`); return null; }
};

const sites = load('sites.json');
if (sites && !Array.isArray(sites.sites)) errors.push('sites.json: "sites" が配列ではありません');

const featured = load('featured.json');
if (featured && (!Array.isArray(featured.featured) || featured.featured.some((n) => typeof n !== 'string' || !n.trim()))) {
  errors.push('featured.json: "featured" はリポジトリ名（文字列）の配列にしてください');
}

const repos = load('repositories.json');
if (repos) {
  if (!Array.isArray(repos.repositories) || !repos.repositories.length) errors.push('repositories.json: repositories が空、または配列ではありません');
  else {
    const names = new Set();
    repos.repositories.forEach((r, i) => {
      if (!r || typeof r.name !== 'string' || !/^https:\/\/github\.com\//.test(r.html_url || '')) errors.push(`repositories[${i}]: name / html_url が不正です`);
      else if (names.has(r.name.toLowerCase())) errors.push(`repositories[${i}]: 名前が重複しています (${r.name})`);
      else names.add(r.name.toLowerCase());
    });
    for (const n of (featured && Array.isArray(featured.featured) ? featured.featured : [])) {
      if (!names.has(n.toLowerCase())) warnings.push(`featured.json: 「${n}」は公開リポジトリに存在しないため、代表作品に表示されません`);
    }
  }
}

/* デザインタブ: 必須項目、リンク、図版の実在・寸法・代替テキスト・出典を確かめる */
const webpSize = (buf) => {
  const kind = buf.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  return null;   // VP8L などは寸法を照合しない
};
const designs = load('designs.json');
if (designs) {
  const text = (v) => typeof v === 'string' && v.trim() !== '';
  const list = (v) => (Array.isArray(v) ? v : []);
  const https = (v) => text(v) && URL.canParse(v) && new URL(v).protocol === 'https:';
  const bad = (where, what) => errors.push(`designs.json: ${where}: ${what}`);
  const credits = new Set(list(designs.credits).map((c) => c.id));
  const image = (where, path, size) => {
    if (!text(path) || !/^images\/[\w./-]+$/.test(path) || path.includes('..')) return bad(where, `図版は images/ の中のファイルにしてください (${path})`);
    if (!existsSync(join(dir, path))) return bad(where, `図版が見つかりません (${path})`);
    const real = path.endsWith('.webp') ? webpSize(readFileSync(join(dir, path))) : null;
    if (real && String(real) !== String(size)) bad(where, `寸法が実物と違います (${path}: 記載 ${size} / 実物 ${real})`);
  };
  for (const key of ['name', 'lead']) if (!text(designs[key])) bad(key, '文字列を指定してください');
  if (!list(designs.headline).length) bad('headline', '1行以上の配列にしてください');
  if (!https(designs.creditsUrl)) bad('creditsUrl', 'https の URL にしてください');
  if (!list(designs.fields).length) bad('fields', '1件以上の配列にしてください');
  const ids = new Set();
  for (const field of list(designs.fields)) {
    if (!text(field.id) || !text(field.name) || !list(field.works).length) bad(`fields (${field.id})`, 'id / name / works が必要です');
    for (const work of list(field.works)) {
      const where = `works (${work.id})`;
      if (!/^[a-z0-9-]+$/.test(work.id || '')) bad(where, 'id は半角英小文字・数字・ハイフンにしてください');
      if (ids.has(work.id)) bad(where, 'id が重複しています');
      ids.add(work.id);
      for (const key of ['name', 'kind', 'tagline']) if (!text(work[key])) bad(where, `${key} がありません`);
      if (!list(work.body).length) bad(where, 'body は1段落以上の配列にしてください');
      if (work.cover) image(`${where} cover`, work.cover.src, work.cover.size); else bad(where, 'cover がありません');
      if (!list(work.links).length || work.links.some((l) => !text(l.label) || !https(l.url))) bad(where, 'links には label と https の url が必要です');
      if (!work.terms || !text(work.terms.text) || !https(work.terms.url)) bad(where, 'terms には text と正本への url が必要です');
      const figures = list(work.plates).flatMap((p) => list(p.figures));
      if (!figures.length) bad(where, '図版がありません');
      figures.forEach((f, i) => {
        const at = `${where} 図版${i + 1}`;
        if (!text(f.alt)) bad(at, '代替テキスト（alt）がありません');
        if (!credits.has(f.credit)) bad(at, `credit が credits にありません (${f.credit})`);
        image(at, f.src, f.size);
        if (f.narrow) image(at, f.narrow, f.narrowSize);
      });
    }
  }
}

warnings.forEach((w) => console.log(`::warning::${w}`));
if (errors.length) { errors.forEach((e) => console.error(`::error::${e}`)); process.exit(1); }
console.log('データファイルの検証に成功しました');
