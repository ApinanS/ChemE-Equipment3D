// Equipment3D build (MIT).
//   node build.mjs all                                   build every viewer, the catalog and docs/ (GitHub Pages)
//   node build.mjs <id> <entry> <out> "<title>"          build one viewer into a self-contained offline HTML
import { build } from 'esbuild'; import fs from 'fs';
const EQUIPMENT = [
  ['pump', 'equipment/pump/entry.js', 'Centrifugal Pump (OH1) — Equipment3D'],
  ['hx-aes', 'equipment/hx/entry.js', 'Shell & Tube HX (TEMA AES) — Equipment3D'],
  ['tray-column', 'equipment/tray/entry.js', 'Sieve-Tray Column — Equipment3D'],
  ['packed-column', 'equipment/packed/entry.js', 'Packed Absorption Column — Equipment3D'],
  ['vertical-separator', 'equipment/vsep/entry.js', 'Vertical Gas–Liquid Separator — Equipment3D'],
  ['horizontal-separator', 'equipment/hsep/entry.js', 'Horizontal Gas–Liquid Separator — Equipment3D'],
  ['decanter', 'equipment/decanter/entry.js', 'Vertical Liquid–Liquid Decanter — Equipment3D'],
  ['psa-adsorber', 'equipment/psa/entry.js', 'PSA Adsorption Vessel — Equipment3D'],
  ['jacketed-reactor', 'equipment/reactor/entry.js', 'Jacketed Agitated Reactor — Equipment3D'],
  ['plate-hx', 'equipment/phe/entry.js', 'Gasketed Plate Heat Exchanger — Equipment3D'],
  ['air-cooler', 'equipment/ache/entry.js', 'Forced-Draft Air-Cooled Exchanger — Equipment3D'],
  ['kettle-reboiler', 'equipment/kettle/entry.js', 'Kettle Reboiler (Butane Vaporizer) — Equipment3D'],
  ['thermosiphon-reboiler', 'equipment/tsr/entry.js', 'Vertical Thermosiphon Reboiler — Equipment3D'],
  ['reverse-osmosis', 'equipment/ro/entry.js', 'Reverse Osmosis (RO) — Equipment3D'],
  ['cyclone', 'equipment/cyclone/entry.js', 'Gas Cyclone — Equipment3D'],
  ['ion-exchange', 'equipment/iex/entry.js', 'Ion Exchange Column — Equipment3D'],
  ['liquid-extraction', 'equipment/lle/entry.js', 'Mixer-Settler Extraction Train — Equipment3D'],
  ['fixed-bed-reactor', 'equipment/fbr/entry.js', 'Fixed-Bed Reactor — Equipment3D'],
  ['falling-film-evaporator', 'equipment/evap/entry.js', 'Falling-Film Evaporator — Equipment3D'],
  ['ball-mill', 'equipment/ballmill/entry.js', 'Ball Mill (Limestone) — Equipment3D'],
  ['shell-side-condenser', 'equipment/cond/entry.js', 'Shell-Side Condenser (Horizontal) — Equipment3D'],
  ['fermenter', 'equipment/ferm/entry.js', 'Stirred Fed-Batch Fermenter — Equipment3D'],
  ['control-valve', 'equipment/cvalve/entry.js', 'Globe Control Valve — Equipment3D'],
  ['decanter-centrifuge', 'equipment/dcent/entry.js', 'Decanter (Scroll) Centrifuge — Equipment3D'],
  ['pressure-vessel', 'equipment/pvessel/entry.js', 'Pressure Vessel (Tall Column on a Skirt) — Equipment3D'],
];
async function one(id, entry, out, title) {
  const r = await build({ entryPoints: [entry], bundle: true, format: 'iife', minify: true, write: false, legalComments: 'eof',
    loader: { '.css': 'text' }, target: ['es2020'] });
  const js = '/*! Equipment3D | code MIT, content CC BY-NC 4.0 | three.js r187, MIT License, Copyright (c) 2010-2026 three.js authors */\n' + r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><link rel="icon" href="data:,"><meta name="description" content="Equipment3D — ${title}. Code MIT; content CC BY-NC 4.0."></head>
<body><script>${js}</script></body></html>`;
  fs.writeFileSync(out, html); console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
}
const [,, id, entry, out, title] = process.argv;
if (id === 'all') {
  fs.mkdirSync('dist/embed', { recursive: true });
  for (const [k, e, t] of EQUIPMENT) await one(k, e, `dist/${k}.html`, t);
  for (const f of ['eq3d-loader.js', 'eq3d_embed.py']) fs.copyFileSync(`engine/embed/${f}`, `dist/embed/${f}`);
  fs.copyFileSync('LICENSE', 'dist/LICENSE.txt');
  await import('./engine/catalog.mjs');                       // dist/index.html, manifest.js, manifest.json
  fs.rmSync('docs', { recursive: true, force: true });
  fs.cpSync('dist', 'docs', { recursive: true });              // GitHub Pages serves docs/ (Settings → Pages → main /docs)
  const thumb = k => fs.existsSync(`dist/thumbs/${k}.jpg`) ? 'data:image/jpeg;base64,' + fs.readFileSync(`dist/thumbs/${k}.jpg`).toString('base64') : 'data:,';
  const box = (k, start, lang) => `<div class="eq3d-embed" data-eq="${k}" data-start="${start}" data-lang="${lang}" style="width:100%;aspect-ratio:16/9"><img class="eq3d-still" alt="${k}" src="${thumb(k)}"></div>`;
  fs.writeFileSync('docs/embed-example.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Equipment3D — deck embedding example</title><link rel="icon" href="data:,">
<style>body{margin:0;font:15px/1.5 system-ui,sans-serif;background:#f3f4f6;color:#111827}.slide{display:none;max-width:1100px;margin:24px auto;padding:20px 24px;background:#fff;border-radius:12px}
.slide.active{display:block}nav{text-align:center;margin:16px}button{font:inherit;padding:6px 14px;border-radius:8px;border:1px solid #d1d5db;background:#fff;cursor:pointer}code{background:#f3f4f6;padding:1px 4px;border-radius:4px}</style></head><body>
<nav><button onclick="go(-1)">◀</button> <span id="n"></span> <button onclick="go(1)">▶</button></nav>
<section class="slide active"><h2>Embedding Equipment3D in a slide deck</h2><p>Each 3D slide holds a placeholder <code>&lt;div class="eq3d-embed" data-eq="…"&gt;</code> with a still image inside, and the deck pastes <code>embed/eq3d-loader.js</code> once. The viewer is created when its slide becomes active and removed when the slide is left. In a real deck the viewers sit in an <code>equipment3d/</code> folder next to the deck; this page sets <code>window.EQ3D_BASE = './'</code> because it sits inside that folder.</p><p>Use ▶ to go to the next slide.</p></section>
<section class="slide"><h2>Sieve-tray column · cutaway</h2>${box('tray-column', 'cut', 'en')}</section>
<section class="slide"><h2>Centrifugal pump · performance</h2>${box('pump', 'perf', 'en')}</section>
<section class="slide"><h2>Shell &amp; tube heat exchanger · field work, step 2</h2><div class="eq3d-embed" data-eq="hx-aes" data-start="field" data-step="2" data-lang="th" style="width:100%;aspect-ratio:16/9"><img class="eq3d-still" alt="hx-aes" src="${thumb('hx-aes')}"></div></section>
<script>let cur=0;const S=[...document.querySelectorAll('.slide')];function go(d){S[cur].classList.remove('active');cur=Math.max(0,Math.min(S.length-1,cur+d));S[cur].classList.add('active');document.getElementById('n').textContent=(cur+1)+' / '+S.length;}go(0);</script>
<script>window.EQ3D_BASE = './';</script>
<script>${fs.readFileSync('engine/embed/eq3d-loader.js', 'utf8')}</script>
</body></html>`);
  console.log('docs/ mirrored from dist/ + embed-example.html');
} else if (id) await one(id, entry, out, title);
else console.log('usage: node build.mjs all | node build.mjs <id> <entry> <out> "<title>"');
