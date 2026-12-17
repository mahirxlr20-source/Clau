#!/usr/bin/env node
// Builds website/index.html from src/index.template.html, filling in the brand art (lockup, mark,
// sticker, marker underline, tab icons) and the 25 planners from the app's own catalogue, so the
// site always shows the same planners, colours and motifs as the app.
//
//   node website/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const planners = join(here, '../mobile/src/planners');
const art = JSON.parse(readFileSync(join(planners, 'art.json'), 'utf8'));
const catalogSrc = readFileSync(join(planners, 'catalog.ts'), 'utf8');
const CATALOG = JSON.parse(catalogSrc.match(/CATALOG: CatalogEntry\[\] = (\[[\s\S]*?\n\]);/)[1]);
const byId = Object.fromEntries(CATALOG.map((c) => [c.id, c]));

const strip = (svg) => svg.replace(/\sclass="[^"]*"/, '');
const lockup = strip(art.lockup).replace('<svg', '<svg class="tb-lockup" aria-hidden="true" focusable="false"');
const markInner = art.lockup.match(/<g>[\s\S]*?<\/g>/)[0];
const mark = `<svg class="tb-mark" viewBox="14 8 84 84" aria-hidden="true" focusable="false">${markInner}</svg>`;
const wordInner = art.lockup.match(/<g transform="translate[\s\S]*?<\/g>/)[0];
const wordmark = `<svg class="tb-wordmark" viewBox="122 9 210 82" aria-hidden="true" focusable="false">${wordInner}</svg>`;
// The sticker's lettering (Caveat and Inter) traced to paths once (src/sticker-outlined.json), so the
// page loads no Caveat file; it is defined once as a symbol and reused.
const stickerSvg = JSON.parse(readFileSync(join(here, 'src/sticker-outlined.json'), 'utf8'));
const stickerSymbol = stickerSvg
  .replace(/^<svg[^>]*viewBox="([^"]*)"[^>]*>/, '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="tb-sticker" viewBox="$1">')
  .replace(/<\/svg>$/, '</symbol></svg>');
const sticker = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#tb-sticker"/></svg>';
const ul = `<svg class="tb-ul" viewBox="0 0 120 14" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${art.ul[0]}" fill="none" stroke="#F2A900" stroke-width="3.2" stroke-linecap="round"/><path d="${art.ul[1]}" fill="none" stroke="#F2A900" stroke-width="2.2" stroke-linecap="round" opacity=".7"/></svg>`;
const motif = (id) => strip(byId[id].motif).replace('<svg', '<svg aria-hidden="true" focusable="false"');

const TABS = [['home', 'Home'], ['degree', 'Degree'], ['cgpa', 'CGPA'], ['money', 'Money'], ['semester', 'Semester'], ['toolkit', 'Toolkit'], ['rules', 'Rules'], ['more', 'More']];
const tabs = (active) =>
  TABS.map(([k, label]) => `<span class="tb-tab${k === active ? ' is-on' : ''}">${strip(art.icons[k]).replace('<svg', '<svg aria-hidden="true" focusable="false"')}${label}</span>`).join('');

const tile = (c) =>
  `<div class="tb-tile" role="listitem" style="--acc:${c.accent}"><div class="tb-tile__motif">${motif(c.id)}</div><b>${c.deptShort}</b><small>${c.uniShort}</small></div>`;
const wall = CATALOG.map(tile).join('\n        ');
const picks = CATALOG.filter((c) => c.uni === 'bracu')
  .slice(0, 4)
  .map((c) => `<div class="tb-pick" style="--acc:${c.accent}"><div class="tb-tile__motif">${motif(c.id)}</div><small>${c.deptShort}</small><b>${c.title}</b></div>`)
  .join('');

let html = readFileSync(join(here, 'src/index.template.html'), 'utf8')
  .replaceAll('{{LOCKUP}}', lockup)
  .replaceAll('{{MARK}}', mark)
  .replaceAll('{{WORDMARK}}', wordmark)
  .replaceAll('{{STICKER}}', sticker)
  .replaceAll('{{UL}}', ul)
  .replaceAll('{{WALL}}', wall)
  .replaceAll('{{PICKS}}', picks)
  .replace(/\{\{MOTIF:([\w-]+)\}\}/g, (_, id) => motif(id))
  .replace(/\{\{TABS:(\w+)\}\}/g, (_, k) => tabs(k))
  .replace('{{STICKER_SYMBOL}}', stickerSymbol);
const left = html.match(/\{\{[A-Z]+[^}]*\}\}/);
if (left) throw new Error(`unfilled placeholder ${left[0]}`);
writeFileSync(join(here, 'index.html'), html);

// favicon: the mark on a Marigold square, 62% of the square (Tabula Brand Guide, favicon)
const inkMark = markInner.replace(/#F2A900/g, '#2B2520');
writeFileSync(
  join(here, 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="18" fill="#F2A900"/><g transform="translate(50 50) scale(0.849) translate(-56 -49.5)">${inkMark}</g></svg>\n`,
);
console.log(`index.html written: ${CATALOG.length} planners`);
