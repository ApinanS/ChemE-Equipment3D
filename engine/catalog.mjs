// Build dist/manifest.js, dist/manifest.json and dist/index.html (offline catalog, thumbnails inlined) from the equipment specs.
// Called by `node build.mjs all` (after the viewers are built and dist/thumbs/*.jpg exist).
import { build } from 'esbuild'; import fs from 'fs';
const ITEMS = [   // key = file stem used by decks: equipment3d/<key>.html
  { key: 'pump', group: 'momentum', spec: 'equipment/pump/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 20.6–20.8 · API 610 · ASME B73.1M', en: 'Towler & Sinnott (2022) Ex 20.6–20.8 · API 610 · ASME B73.1M' } },
  { key: 'hx-aes', group: 'heat', spec: 'equipment/hx/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.3 · TEMA (2019)', en: 'Towler & Sinnott (2022) Ex 19.3 · TEMA (2019)' } },
  { key: 'tray-column', group: 'mass', spec: 'equipment/tray/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 17.6 · Kister (1990)', en: 'Towler & Sinnott (2022) Ex 17.6 · Kister (1990)' } },
  { key: 'packed-column', group: 'mass', spec: 'equipment/packed/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 17.9 · Kister (1990)', en: 'Towler & Sinnott (2022) Ex 17.9 · Kister (1990)' } },
  { key: 'vertical-separator', group: 'momentum', spec: 'equipment/vsep/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.2 · Menon (2005) · Kister (1990)', en: 'Towler & Sinnott (2022) Ex 16.2 · Menon (2005) · Kister (1990)' } },
  { key: 'horizontal-separator', group: 'momentum', spec: 'equipment/hsep/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.3 · Kister (1990)', en: 'Towler & Sinnott (2022) Ex 16.3 · Kister (1990)' } },
  { key: 'decanter', group: 'momentum', spec: 'equipment/decanter/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.4 · Perry & Green (2008) · Kister (1990)', en: 'Towler & Sinnott (2022) Ex 16.4 · Perry & Green (2008) · Kister (1990)' } },
  { key: 'psa-adsorber', group: 'mass', spec: 'equipment/psa/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.1 · BP (2002) · Kister (1990)', en: 'Towler & Sinnott (2022) Ex 16.1 · BP (2002) · Kister (1990)' } },
  { key: 'jacketed-reactor', group: 'reaction', spec: 'equipment/reactor/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.15–19.16 · Paul et al. (2004) · Bloch & Geitner (1990)', en: 'Towler & Sinnott (2022) Ex 19.15–19.16 · Paul et al. (2004) · Bloch & Geitner (1990)' } },
  { key: 'plate-hx', group: 'heat', spec: 'equipment/phe/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.13 · API Std 662 (1995) · Alfa Laval (2019, 2026)', en: 'Towler & Sinnott (2022) Ex 19.13 · API Std 662 (1995) · Alfa Laval (2019, 2026)' } },
  { key: 'air-cooler', group: 'heat', spec: 'equipment/ache/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.14 · API Std 661 (2002) · GPSA Section 10 · Eads Cooling (2022)', en: 'Towler & Sinnott (2022) Ex 19.14 · API Std 661 (2002) · GPSA Section 10 · Eads Cooling (2022)' } },
  { key: 'kettle-reboiler', group: 'heat', spec: 'equipment/kettle/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.12 · TEMA (2019) · Kister (1990) · EPRI (2002)', en: 'Towler & Sinnott (2022) Ex 19.12 · TEMA (2019) · Kister (1990) · EPRI (2002)' } },
  { key: 'thermosiphon-reboiler', group: 'heat', spec: 'equipment/tsr/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.11 · Kister (1990) · TEMA (2019)', en: 'Towler & Sinnott (2022) Ex 19.11 · Kister (1990) · TEMA (2019)' } },
  { key: 'reverse-osmosis', group: 'mass', spec: 'equipment/ro/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.6 · FilmTec manual (2021) · Kucera (2010)', en: 'Towler & Sinnott (2022) Ex 16.6 · FilmTec manual (2021) · Kucera (2010)' } },
  { key: 'cyclone', group: 'momentum', spec: 'equipment/cyclone/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 18.2 · Rhodes (2008) · Schifftner (2013)', en: 'Towler & Sinnott (2022) Ex 18.2 · Rhodes (2008) · Schifftner (2013)' } },
  { key: 'ion-exchange', group: 'mass', spec: 'equipment/iex/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.7 · Perry’s (2008) · Kirk-Othmer vol. 14 · Purolite', en: 'Towler & Sinnott (2022) Ex 16.7 · Perry’s (2008) · Kirk-Othmer vol. 14 · Purolite' } },
  { key: 'liquid-extraction', group: 'mass', spec: 'equipment/lle/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 17.10 · Treybal (1951, 1980) · Perry’s (2008)', en: 'Towler & Sinnott (2022) Ex 17.10 · Treybal (1951, 1980) · Perry’s (2008)' } },
  { key: 'fixed-bed-reactor', group: 'reaction', spec: 'equipment/fbr/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 15.4 · Rase (1990, 2000) · Trambouze & Euzen (2004) · BP (2002)', en: 'Towler & Sinnott (2022) Ex 15.4 · Rase (1990, 2000) · Trambouze & Euzen (2004) · BP (2002)' } },
  { key: 'falling-film-evaporator', group: 'heat', spec: 'equipment/evap/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 16.5 · McCabe et al. (1993) Ex 16.1, 16.2 · Minton (1986)', en: 'Towler & Sinnott (2022) Ex 16.5 · McCabe et al. (1993) Ex 16.1, 16.2 · Minton (1986)' } },
  { key: 'ball-mill', group: 'momentum', spec: 'equipment/ballmill/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 18.5 · McCabe et al. (1993) Ex 29.1, ch. 29 · Rhodes (2008) ch. 12', en: 'Towler & Sinnott (2022) Ex 18.5 · McCabe et al. (1993) Ex 29.1, ch. 29 · Rhodes (2008) ch. 12' } },
  { key: 'shell-side-condenser', group: 'heat', spec: 'equipment/cond/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 19.7 · TEMA (2019) · Kister (1990) · EPRI (2002)', en: 'Towler & Sinnott (2022) Ex 19.7 · TEMA (2019) · Kister (1990) · EPRI (2002)' } },
  { key: 'fermenter', group: 'reaction', spec: 'equipment/ferm/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 15.6, Fig. 15.53 · Paul et al. (2004) · 29 CFR 1910.146', en: 'Towler & Sinnott (2022) Ex 15.6, Fig. 15.53 · Paul et al. (2004) · 29 CFR 1910.146' } },
  { key: 'control-valve', group: 'momentum', spec: 'equipment/cvalve/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 20.13 · Emerson (2019) Control Valve Handbook §5.8.4 · 29 CFR 1910.147', en: 'Towler & Sinnott (2022) Ex 20.13 · Emerson (2019) Control Valve Handbook §5.8.4 · 29 CFR 1910.147' } },
  { key: 'decanter-centrifuge', group: 'momentum', spec: 'equipment/dcent/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 18.3 · Perry’s (2008) Section 18 · Alfa Laval (2020) · 29 CFR 1910.147', en: 'Towler & Sinnott (2022) Ex 18.3 · Perry’s (2008) Section 18 · Alfa Laval (2020) · 29 CFR 1910.147' } },
  { key: 'pressure-vessel', group: 'momentum', spec: 'equipment/pvessel/spec.js', anchor: { th: 'Towler & Sinnott (2022) Ex 14.1, 14.2, 14.3 · API 510 (1997) · API RP 572 (2001) · BP Hazards of Water (2004) · Kister (1990) · 29 CFR 1910.147', en: 'Towler & Sinnott (2022) Ex 14.1, 14.2, 14.3 · API 510 (1997) · API RP 572 (2001) · BP Hazards of Water (2004) · Kister (1990) · 29 CFR 1910.147' } },
];
// Catalogue groups by unit operation. An item that touches more than one goes where its main duty lies (the reason is in `why`).
const GROUPS = [
  { id: 'heat', th: 'หน่วยปฏิบัติการถ่ายเทความร้อน', en: 'Heat transfer operation units' },
  { id: 'mass', th: 'หน่วยปฏิบัติการถ่ายเทมวล', en: 'Mass transfer operation units' },
  { id: 'momentum', th: 'หน่วยปฏิบัติการถ่ายเทโมเมนตัม', en: 'Momentum transfer operation units',
    why: { th: 'กลุ่มนี้รวมการไหลของของไหล (ปั๊ม วาล์วควบคุม) การแยกเฟสเชิงกลด้วยการตกตะกอนหรือแรงหนีศูนย์กลาง (ถังแยก decanter cyclone เครื่องเหวี่ยงแยก) การลดขนาดของแข็ง (ball mill) และถังความดัน (pressure vessel) ซึ่งเป็นงานเชิงกลที่ไม่มีกลุ่มของตัวเอง', en: 'This group holds fluid flow (pump, control valve), mechanical phase separation by settling or centrifugal force (separators, decanter, cyclone, centrifuge) size reduction (ball mill) and the pressure vessel, mechanical subjects with no group of their own.' } },
  { id: 'reaction', th: 'หน่วยปฏิกิริยา', en: 'Reaction units' },
];
const VERSION = '1.26.0-about5';
const items = [];
for (const it of ITEMS) {
  const out = `/tmp/cat_${it.key}.mjs`;
  await build({ entryPoints: [it.spec], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
  const s = (await import(out + '?' + Date.now())).default; const tp = s.testPoints ? s.testPoints() : [];
  items.push({ key: it.key, group: it.group, file: it.key + '.html', specId: s.id, kicker: s.kicker, title: s.title, subtitle: s.subtitle, anchor: it.anchor,
    parts: s.parts.length, steps: s.fieldSteps.length, faults: s.faults.length, quiz: s.quiz.length,
    check: { pass: tp.filter(t => t.pass).length, total: tp.length }, thumb: `thumbs/${it.key}.jpg`, bytes: fs.statSync(`dist/${it.key}.html`).size });
}
for (const x of items) if (!GROUPS.some(g => g.id === x.group)) throw new Error('catalogue: item without a group: ' + x.key);
const manifest = { name: 'Equipment3D', version: VERSION, license: { code: 'MIT', content: 'CC BY-NC 4.0' }, groups: GROUPS.map(g => ({ id: g.id, title: { th: g.th, en: g.en } })), items };
fs.writeFileSync('dist/manifest.json', JSON.stringify(manifest, null, 1));
fs.writeFileSync('dist/manifest.js', '// Equipment3D manifest: decks load this file to check that the viewers sit next to them (see README, "Embedding in a deck").\nwindow.EQ3D_MANIFEST = ' + JSON.stringify(manifest) + ';\n');

const b64 = f => fs.existsSync('dist/' + f) ? 'data:image/jpeg;base64,' + fs.readFileSync('dist/' + f).toString('base64') : 'data:,';   // thumbnails are committed images
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const card = x => `
  <article class="card">
    <a class="th" href="${x.file}"><img src="${b64(x.thumb)}" alt="${esc(x.title.en)}" width="640" height="360"></a>
    <div class="body">
      <div class="kick" data-th="${esc(x.kicker.th)}" data-en="${esc(x.kicker.en)}"></div>
      <h2 data-th="${esc(x.title.th)}" data-en="${esc(x.title.en)}"></h2>
      <p class="sub" data-th="${esc(x.subtitle.th)}" data-en="${esc(x.subtitle.en)}"></p>
      <p class="anc">${esc(x.anchor.en)}</p>
      <ul class="stats">
        <li><b>${x.parts}</b> <span data-th="ชิ้นส่วน" data-en="parts"></span></li>
        <li><b>${x.steps}</b> <span data-th="ขั้นถอดงานจริง" data-en="field steps"></span></li>
        <li><b>${x.faults}</b> <span data-th="อาการเสีย" data-en="faults"></span></li>
        <li><b>${x.quiz}</b> <span data-th="ข้อ quiz" data-en="quiz items"></span></li>
        <li><b>${x.check.pass}/${x.check.total}</b> <span data-th="จุดตรวจกับตำราผ่าน (ที่ไม่ผ่านมีคำอธิบาย)" data-en="book checks pass (each FAIL explained)"></span></li>
      </ul>
      <div class="go">
        <a class="btn primary" href="${x.file}" data-th="เปิด" data-en="Open"></a>
        <a class="btn" href="${x.file}?start=cut" data-th="ภาพตัด" data-en="Cutaway"></a>
        <a class="btn" href="${x.file}?start=field" data-th="ถอดตามงานจริง" data-en="Field work"></a>
        <a class="btn" href="${x.file}?start=perf" data-th="สมรรถนะ" data-en="Performance"></a>
        <button class="btn" data-copy="${x.key}" data-th="โค้ดฝังในเด็ค" data-en="Deck embed code"></button>
      </div>
    </div>
  </article>`;
const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Equipment3D — 3D anatomy of chemical process equipment</title><link rel="icon" href="data:,">
<meta name="description" content="Equipment3D: offline 3D viewers of process equipment for teaching. Code MIT; content CC BY-NC 4.0.">
<style>
:root{--ink:#111827;--muted:#4b5563;--line:#e5e7eb;--bg:#f3f4f6;--red:#b91c1c;--card:#fff}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,"Noto Sans Thai",sans-serif;color:var(--ink);background:var(--bg)}
header{padding:28px 32px 8px;max-width:1240px;margin:auto;display:flex;gap:16px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
h1{margin:0;font-size:28px}header p{margin:6px 0 0;color:var(--muted);max-width:760px}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff}.seg button{border:0;background:none;padding:6px 12px;font:inherit;cursor:pointer}.seg button.on{background:var(--ink);color:#fff}
nav.jump{max-width:1240px;margin:auto;padding:10px 32px 0;display:flex;flex-wrap:wrap;gap:8px}nav.jump a{border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 12px;font-size:13px;color:var(--ink);text-decoration:none}nav.jump b{color:var(--red)}
section.grp{max-width:1240px;margin:auto;padding:22px 32px 0;scroll-margin-top:8px}h2.gh{margin:0;font-size:21px;border-left:5px solid var(--red);padding-left:10px}h2.gh small{font-size:14px;color:var(--muted);font-weight:400}.gw{margin:6px 0 0;color:var(--muted);font-size:13px;max-width:900px}
main{padding:12px 0 8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column}
.th img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:#f3f4f6}
.body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1}.kick{font-size:12px;letter-spacing:.04em;color:var(--muted);text-transform:uppercase}
h2{margin:0;font-size:20px}.card h2{font-size:20px}.sub{margin:0;color:var(--muted);font-size:14px}.anc{margin:0;font-size:13px;color:var(--red)}
.stats{list-style:none;margin:4px 0;padding:0;display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--muted)}.stats b{color:var(--ink)}
.go{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:6px}.btn{border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 10px;font:inherit;font-size:13px;color:var(--ink);text-decoration:none;cursor:pointer}.btn.primary{background:var(--red);border-color:var(--red);color:#fff}
section.info{max-width:1240px;margin:auto;padding:0 32px 40px;color:var(--muted);font-size:14px}section.info h3{color:var(--ink);font-size:16px;margin:22px 0 6px}
pre{background:#111827;color:#e5e7eb;padding:12px;border-radius:8px;overflow:auto;font-size:12px;white-space:pre-wrap}
dialog{border:1px solid var(--line);border-radius:12px;max-width:760px;width:92vw}dialog pre{max-height:50vh;word-break:break-all}
</style></head><body>
<header><div><h1>Equipment3D</h1>
<p data-th="โมเดล 3 มิติเชิงสอนของอุปกรณ์ในกระบวนการเคมี เปิดออฟไลน์ได้ทุกไฟล์ แต่ละตัวมีการ์ดชิ้นส่วน ภาพแยกชิ้น ภาพตัด เส้นทางการไหล ขั้นตอนถอดตามงานจริงพร้อม LOTO แผงคำนวณสดที่ตรวจกับตัวอย่างในตำรา อาการเสีย และ quiz ทุกโมเดลเป็นโมเดลเชิงสอนที่รวมขนาดจากตำรา (teaching composite) ไม่ใช่แบบของผู้ผลิตรายใด" data-en="Teaching 3D models of chemical process equipment; every file works offline. Each has part cards, exploded and cutaway views, flow paths, a field procedure with LOTO, a live calculation panel checked against a textbook worked example, faults and a quiz. Every model is a teaching composite sized from textbooks, not a vendor design."></p></div>
<div class="seg" id="lang"><button data-l="th">TH</button><button data-l="en">EN</button></div></header>
<nav class="jump">${GROUPS.map(g => `<a href="#g-${g.id}"><span data-th="${esc(g.th)}" data-en="${esc(g.en)}"></span> <b>${items.filter(x => x.group === g.id).length}</b></a>`).join('')}</nav>
${GROUPS.map(g => { const its = items.filter(x => x.group === g.id); return `<section class="grp" id="g-${g.id}"><h2 class="gh"><span data-th="${esc(g.th)}" data-en="${esc(g.en)}"></span> <small>${its.length}</small></h2>${g.why ? `<p class="gw" data-th="${esc(g.why.th)}" data-en="${esc(g.why.en)}"></p>` : ''}
<main>${its.map(card).join('')}</main></section>`; }).join('\n')}
<section class="info">
<h3 data-th="ฝังในเด็คสไลด์" data-en="Embedding in a slide deck"></h3>
<p data-th="วางโฟลเดอร์นี้ (ชื่อ equipment3d) ไว้ในโฟลเดอร์เดียวกับไฟล์เด็ค แล้วใช้โค้ดจากปุ่ม &quot;โค้ดฝังในเด็ค&quot; เด็คโหลด equipment3d/manifest.js เพื่อตรวจว่ามีไฟล์อยู่ ถ้าไม่มี (เช่นส่งเด็คไฟล์เดียวทางอีเมล) จะแสดงภาพนิ่งพร้อมข้อความแทน ใช้ได้ทั้งเปิดจากไฟล์และจากเว็บ" data-en="Put this folder (named equipment3d) in the same folder as the deck file and paste the code from the &quot;Deck embed code&quot; button. The deck loads equipment3d/manifest.js to check that the viewers are there; if they are not (for example a deck sent alone by e-mail) it shows a still image with a note instead. Works from file:// and from a web server."></p>
<p data-th="พารามิเตอร์ของ viewer: ?embed=1 (แถบเครื่องมือย่อสำหรับ iframe) · ?lang=th|en · ?start=cut|flow|explode|field|perf|faults|quiz|parts · &amp;step=N (ใช้กับ start=field)" data-en="Viewer parameters: ?embed=1 (compact toolbar for iframes) · ?lang=th|en · ?start=cut|flow|explode|field|perf|faults|quiz|parts · &amp;step=N (with start=field)"></p>
<h3 data-th="สัญญาอนุญาต" data-en="Licence"></h3>
<p data-th="โค้ด: MIT · เนื้อหา (ข้อความ โมเดล ภาพ): CC BY-NC 4.0 · ไฟล์ viewer ที่ build แล้วรวมทั้งสองส่วน จึงเผยแพร่ภายใต้ CC BY-NC 4.0 (ดู LICENSE.txt) · Three.js: MIT · ตัวเลขจากตำรามีการอ้างหน้าในแต่ละการ์ดและแท็บตรวจกับตำรา · © 2026 Apinan Soottitantawat, Department of Chemical Engineering, Chulalongkorn University" data-en="Code: MIT · Content (text, models, images): CC BY-NC 4.0 · Built viewer files combine both and are distributed under CC BY-NC 4.0 (see LICENSE.txt) · Three.js: MIT · Textbook values carry page citations on each card and in the Book check tab · © 2026 Apinan Soottitantawat, Department of Chemical Engineering, Chulalongkorn University"></p>
<p>Equipment3D ${VERSION}</p>
</section>
<dialog id="dlg"><h3 data-th="โค้ดฝังในเด็ค" data-en="Deck embed code"></h3><pre id="code"></pre>
<div class="go"><button class="btn primary" id="cp" data-th="คัดลอก" data-en="Copy"></button><button class="btn" id="cl" data-th="ปิด" data-en="Close"></button></div></dialog>
<script>
const M = ${JSON.stringify({ items: items.map(x => ({ key: x.key, title: x.title })) })};
let lang = 'th'; try { const q = new URLSearchParams(location.search).get('lang'); lang = q === 'en' || q === 'th' ? q : (localStorage.getItem('eq3d.lang') === 'en' ? 'en' : 'th'); } catch (e) {}
function setLang(l) { lang = l; try { localStorage.setItem('eq3d.lang', l); } catch (e) {} document.documentElement.lang = l;
  document.querySelectorAll('[data-th]').forEach(e => { e.textContent = e.dataset[l]; });
  document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('on', b.dataset.l === l));
  document.querySelectorAll('.go a[href]').forEach(a => { const u = a.getAttribute('href').split('#')[0]; const base = u.replace(/[?&]lang=(th|en)/, ''); a.setAttribute('href', base + (base.includes('?') ? '&' : '?') + 'lang=' + l); }); }
document.querySelectorAll('#lang button').forEach(b => b.onclick = () => setLang(b.dataset.l)); setLang(lang);
const LOADER = ${JSON.stringify(fs.readFileSync('engine/embed/eq3d-loader.js', 'utf8')).replace(/</g, '\\u003c')};
const LT = '<', SCRIPT_END = LT + '/script>', C0 = LT + '!-- ', C1 = ' --' + '>';
const snippet = key => { const img = document.querySelector('[data-copy="' + key + '"]').closest('.card').querySelector('img').src;
  return [C0 + 'Equipment3D: the folder equipment3d/ must sit next to this deck file' + C1,
    '<div class="eq3d-embed" data-eq="' + key + '" data-start="cut" data-lang="' + lang + '" style="width:100%;aspect-ratio:16/9"><img class="eq3d-still" alt="' + key + '" src="' + img + '"></div>',
    C0 + 'paste the loader below once per deck, after the slides' + C1,
    LT + 'script>' + LOADER + SCRIPT_END].join('\\n'); };
const dlg = document.getElementById('dlg');
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { document.getElementById('code').textContent = snippet(b.dataset.copy); dlg.showModal(); });
document.getElementById('cl').onclick = () => dlg.close();
document.getElementById('cp').onclick = () => { const t = document.getElementById('code').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('code')); getSelection().removeAllRanges(); getSelection().addRange(r); }); };
</script></body></html>`;
fs.writeFileSync('dist/index.html', html);
console.log('catalog', items.map(x => `${x.key} ${x.check.pass}/${x.check.total}`).join(', '), '·', (fs.statSync('dist/index.html').size / 1024).toFixed(0) + ' KB');
