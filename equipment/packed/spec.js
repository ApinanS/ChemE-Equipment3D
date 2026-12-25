// Packed absorption column — Equipment3D item (A3)
// Sizes from Towler & Sinnott (2022) Ex 17.9 (SO2 absorbed in water: 1.50 m, 11 m of 38 mm ceramic INTALOX saddles); internals after Towler §17.14.5 and Kister (1990) ch. 3, 4 and 8.
import * as M from './model.js';
import { T, KI, E, D, R, HD, BED, TL0, TL1, SUMP, RG, RW, GIN, SL, BL0, BL1, RISH, RD, SU, BU0, BU1, DS, FEED, YEND, YM, AZM, YH, YTOP, YSOL, XR, ZP, YUT, XBLO, XB, XV, RISERS, HOLES, MHO, HHO, LIVE } from './dims.js';
import { parts, readDrawn, setBed, setJets, SPB, CHUTE, OPEN } from './parts.js';
import { whatIf as WI, proportions, about, viewOf, headOf, solve } from './about.js';
import { fieldSteps, faults, quiz, STATE, DRY, SUMPHI, FILL1 } from './field.js';

// ---------- flow paths (in What if and Performance only outside the column, where the coloured gas and the drops take over) ----------
const inside = p => Math.hypot(p.x, p.z) < R + 0.05 && p.y > TL0 - HD - 0.05 && p.y < TL1 + HD + 0.05, wi = p => !inside(p), xb = XBLO + 0.32, s0 = TL1 + HD;
const PATHS = [
  ...[-0.42, 0.05, 0.45].map((x, j) => { const a = RISERS[[8, 1, 16][j]], b = RISERS[[2, 9, 17][j]], z = -0.25 + 0.2 * j; return { wi, color: 0xf59e0b, n: 60, pts: [[xb, 1.4, 0], [xb, GIN - 0.1, 0], [xb + 0.15, GIN, 0], [-(R + 0.3), GIN, 0], [-R + 0.1, GIN, z * 0.4], [x * 0.6, GIN + 0.25, z], [x, SL + 0.15, z], [x * 0.85, BL0 + 2.5, z], [x, BL1 - 0.1, z], [a[0], RD - 0.05, a[1]], [a[0], RD + RISH + 0.05, a[1]], [x, SU + 0.4, z], [x * 0.8, BU0 + 2.8, z], [x, BU1, z], [b[0], DS - 0.05, b[1]], [b[0], DS + RISH + 0.08, b[1]], [x * 0.6, FEED + 0.5, z], [0, s0 - 0.05, 0], [0, s0 + 0.35, 0], [-0.1, YTOP, 0], [-2.0, YTOP, 0]] }; }),
  ...[-0.35, 0.3].map(z => ({ wi, color: 0x1d4ed8, n: 100, pts: [[XR, 0.9, ZP], [XR, 1.45, ZP], [XR, 1.5, ZP + 0.2], [XR, 1.5, -0.2], [XR, 1.7, 0], [XR, FEED - 0.15, 0], [XR - 0.12, FEED, 0], [0.12, FEED, 0], [0, FEED - 0.12, 0], [0, YEND - 0.05, 0], [z, DS + 0.05, z], [z, DS - 0.1, z], [z * 1.2, BU0 + 2.7, z], [z * 1.3, SU - 0.1, z], [z, RD + 0.05, z * 0.8], [z, RD - 0.1, z], [z * 1.1, BL0 + 2.7, z], [z * 0.9, SL - 0.1, z], [z * 0.6, SUMP, z * 0.5], [0, TL0 - HD, 0], [0, YSOL + 0.1, 0], [0.1, YSOL, 0], [3.0, YSOL, 0]] })),
];

// ---------- performance panel ----------
const DEF = { Gkgh: E.Gkgh, r: M.rate().r, dP: E.dP, size: E.size }, P = { tab: 'live', ...DEF }, water = p => M.book().m * p.Gkgh / 3600 / 29 / p.r * 18, rating = p => M.rate({ Gkgh: p.Gkgh, L: water(p), size: p.size });
const setLive = p => { LIVE.perf = viewOf('perf', rating(p)); };
const INPUTS = [
  { sym: T('อัตราก๊าซเข้า', 'Gas feed rate'), unit: 'kg/h', def: '5000', range: '2000–10,000', src: T('Ex 17.9, p. 707 · ช่วงเชิงสอน', 'Ex 17.9, p. 707 · teaching range') },
  { sym: T('mGm/Lm (กำหนดอัตราน้ำ)', 'mGm/Lm (sets the water rate)'), unit: '–', def: '0.8', range: '0.40–1.70', src: T('Ex 17.9, p. 709 · Colburn แนะนำ 0.7–0.8, p. 701 · ช่วงเชิงสอน', 'Ex 17.9, p. 709 · Colburn suggests 0.7–0.8, p. 701 · teaching range') },
  { sym: T('ความดันลดที่ใช้ออกแบบ', 'Design pressure drop'), unit: 'mm water/m', def: '20', range: '8–80', src: T('p. 707: หอดูดซับ 15–50 · Fig. 17.54 มีเส้น 4–125 ผู้จัดทำประมาณค่าระหว่างเส้นแบบ log', 'p. 707: absorbers 15–50 · Fig. 17.54 has curves for 4–125, interpolated in log by the author') },
  { sym: T('ขนาด saddle', 'Saddle size'), unit: 'mm', def: '38', range: '25 / 38 / 51', src: T('Table 17.2, p. 697 · Figs. 17.52–17.53 (Cornell, Berl saddle) มีเฉพาะ 12, 25 และ 38 mm', 'Table 17.2, p. 697 · Figs 17.52–17.53 (Cornell, Berl saddles) cover 12, 25 and 38 mm only') },
  { sym: T('คงที่: ก๊าซ · อุณหภูมิ · หอที่วาด', 'Fixed: gas · temperature · column drawn'), unit: '–', def: T('SO₂ 8 % v/v · 20 °C, 1 atm · 1.50 m, 11 m', '8 % v/v SO₂ · 20 °C, 1 atm · 1.50 m, 11 m'), range: T('ไม่ปรับ', 'not adjustable'), src: T('Ex 17.9, pp. 707–711', 'Ex 17.9, pp. 707–711') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(3);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
const SIZES = [25, 38, 51];
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดหอ packed (คำนวณสด)' : 'Packed column sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th', L_ = (a, b) => th ? a : b;
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  const b0 = document.createElement('button'); b0.className = 'eq-tab'; b0.textContent = L_('ค่าตาม Ex 17.9', 'Ex 17.9 values');
  b0.onclick = () => { Object.assign(P, DEF); P.from = null; api.rerenderPanel(); }; pre.appendChild(b0); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, L_('อัตราก๊าซเข้า', 'Gas feed rate'), P.Gkgh, 2000, 10000, 100, v => v.toFixed(0) + ' kg/h', v => { P.Gkgh = v; upd(); });
  ctl(c, 'mGm/Lm', P.r, 0.4, 1.7, 0.01, v => v.toFixed(2), v => { P.r = v; upd(); });
  ctl(c, L_('ความดันลดที่ใช้ออกแบบ', 'Design pressure drop'), P.dP, 8, 80, 1, v => v.toFixed(0) + ' mm/m', v => { P.dP = v; upd(); });
  ctl(c, L_('ขนาด saddle', 'Saddle size'), SIZES.indexOf(P.size), 0, 2, 1, v => SIZES[v] + ' mm', v => { P.size = SIZES[v]; upd(); });
  const out1 = document.createElement('div'); panel.appendChild(out1); const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${L_('วิธีของ Towler & Sinnott (2022) §17.14 และ Ex 17.9, pp. 707–711: NOG สมการ 17.77 (= Fig. 17.49) · เส้นผ่านศูนย์กลางจากสมการ 17.81 และ 17.87 กับ Fig. 17.54 · HOG ของ Cornell สมการ 17.79–17.80 กับ Figs. 17.51–17.53 (Berl saddle ใช้แทน INTALOX ได้แบบเผื่อ p. 703 และไม่มีเส้นสำหรับ 51 mm) และของ Onda สมการ 17.82–17.86 · Z ใช้ HOG ที่สูงกว่าตามหนังสือ · พจน์ความสูงของ Cornell ใช้ Z ประมาณ 8 m ตามหนังสือ · กราฟอ่านจากเส้นเวกเตอร์ของรูปในหนังสือ · ส่วน “หอที่วาด” ใช้ HOG ของ Onda คูณ 1.3/0.78 และอ่านความดันลดจาก Fig. 17.54 ย้อนทาง โดยผู้จัดทำ', 'Method of Towler & Sinnott (2022) §17.14 and Ex 17.9, pp. 707–711: NOG Eq. 17.77 (= Fig. 17.49) · diameter Eqs 17.81 and 17.87 with Fig. 17.54 · HOG by Cornell, Eqs 17.79–17.80 with Figs 17.51–17.53 (Berl-saddle data as a conservative estimate for INTALOX, p. 703; no curves for 51 mm), and by Onda, Eqs 17.82–17.86 · Z uses the higher HOG, as the book does · Cornell’s height term uses the book’s first estimate Z = 8 m · charts digitized from the book’s vector figures · “column drawn” uses Onda’s HOG times 1.3/0.78 and reads the pressure drop from Fig. 17.54 backwards, both by the author')}</div>`);
  function upd() {
    const h = M.hydraulics(P), d = h.d, zc = M.zCurve(P), c1 = rating(P), can = Number.isFinite(h.Z) && P.r < 1.045, fl = c1.flood >= 100, bd = (k, t) => `<span class="eq-badge b-${k}">${t}</span>`, ok = (b, t) => bd(b ? 'ok' : 'bad', t), hd = headOf(c1);
    out1.innerHTML = `<h3>${L_('หอที่วาด: 1.50 m, packing 11 m', 'Column drawn: 1.50 m, 11 m of packing')}</h3><table class="eq-kv">
      <tr><td>${L_('ก๊าซ / น้ำ', 'Gas / water')}</td><td>${c1.G.toFixed(2)} / ${c1.L.toFixed(1)} kg/s</td></tr>
      <tr><td>${L_('SO₂ ที่ดูดซับได้ · ในก๊าซออก', 'SO₂ absorbed · in the outlet gas')}</td><td>${fl ? '–' : (c1.rec * 100).toFixed(1) + ' % · ' + (c1.y2 * 100).toFixed(2) + ' % v/v'} ${fl ? bd('bad', L_('หอท่วม', 'flooded')) : ok(c1.rec >= 0.95, c1.rec >= 0.95 ? '≥ 95 %' : '< 95 %')}</td></tr>
      <tr><td>${L_('ความเร็วก๊าซเทียบกับจุดท่วม', 'Gas velocity against flooding')}</td><td>${c1.flood.toFixed(0)} % ${bd(c1.flood < 80 ? 'ok' : fl ? 'bad' : 'warn', c1.flood < 80 ? 'OK' : fl ? L_('ท่วม', 'flooded') : L_('ใกล้ท่วม', 'close to flooding'))}</td></tr>
      <tr><td>${L_('ความดันลดที่เกิดจริง', 'Pressure drop that results')}</td><td>${Number.isFinite(c1.dP.v) ? (c1.dP.high ? '> 125' : c1.dP.low ? '< 4' : c1.dP.v.toFixed(0)) + L_(' mm น้ำ/m', ' mm water/m') : '–'}</td></tr>
      <tr><td>${L_('L*w (หอดูดซับควรเกิน 2.7)', 'L*w (absorbers: above 2.7)')}</td><td>${c1.Lw.toFixed(1)} kg/m²s ${ok(c1.Lw >= 2.7, c1.Lw >= 2.7 ? 'OK' : L_('ต่ำ', 'low'))}</td></tr>
      <tr><td>${L_('น้ำบนตัวกระจาย (riser 22 cm)', 'Water on the distributor (risers 22 cm)')}</td><td>${hd < RISH ? (hd * 100).toFixed(0) + ' cm' : '> 22 cm'} ${bd(hd >= RISH ? 'bad' : hd > 0.7 * RISH ? 'warn' : 'ok', hd >= RISH ? L_('ล้น riser', 'spills into the risers') : hd > 0.7 * RISH ? L_('เกิน 70 % ของ riser', 'above 70 % of the riser') : 'OK')}</td></tr></table>
      <h3>${L_('หอที่ต้องออกแบบเพื่อเก็บ SO₂ 95 %', 'Column to be designed for 95 % recovery')}</h3>`;
    const ymax = Math.max(14, ...zc.o.map(v => v[1]), ...zc.c.map(v => v[1] ?? 0)) * 1.05;
    api.drawChart(cv, { x: [0.5, 0.95], y: [0, Math.min(ymax, 40)], xLabel: 'mGm/Lm', yLabel: L_('ความสูง packing Z, m', 'Packed height Z, m'),
      series: [{ pts: zc.c, color: '#b91c1c', label: 'Cornell' }, { pts: zc.o, color: '#2563eb', label: 'Onda' }, { pts: [[0.5, E.Zbook], [0.95, E.Zbook]], color: '#6b7280', label: L_('ที่วาด 11 m', 'drawn 11 m'), dash: [5, 4] }],
      points: d.floodD >= 100 || !can || P.r < 0.5 || P.r > 0.95 || h.Z > 40 ? [] : [{ x: P.r, y: h.Z, color: '#111827', label: L_('จุดนี้', 'this case'), dy: -14 }] });
    const outC = h.cornell && (d.psi.out || d.phi.out), outK = d.K4.out || d.K4f.out || d.K3.out, dashK3 = d.K3.dashed;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>NOG (Eq. 17.77) · FLV</td><td>${can ? d.nog.toFixed(2) : L_('ทำไม่ได้', 'impossible')} · ${d.FLV.toFixed(2)}</td></tr>
      <tr><td>K4 ${L_('ที่ความดันลดออกแบบ / ที่จุดท่วม', 'at the design pressure drop / at flooding')}</td><td>${d.K4.v.toFixed(3)} / ${d.K4f.v.toFixed(3)} ${ok(h.ok.dP, h.ok.dP ? L_('ในช่วง 15–50', 'in 15–50') : L_('นอกช่วง 15–50', 'outside 15–50'))}</td></tr>
      <tr><td>${L_('D ที่ต้องการ / D ที่วาด', 'D needed / D drawn')}</td><td>${d.Dreq.toFixed(2)} / ${E.Dround.toFixed(2)} m ${ok(h.ok.D, h.ok.D ? 'OK' : L_('หอที่วาดเล็กไป', 'drawn column too small'))}</td></tr>
      <tr><td>HOG Cornell / Onda</td><td>${h.cornell ? d.HOGc.toFixed(2) : '–'} / ${d.HOGo.toFixed(2)} m</td></tr>
      <tr><td>${L_('Z ที่ต้องการ / Z ที่วาด', 'Z needed / Z drawn')}</td><td>${can ? h.Z.toFixed(1) : '–'} / ${E.Zbook.toFixed(1)} m ${d.floodD >= 100 ? bd('bad', L_('ใช้ไม่ได้ เพราะหอท่วม', 'not valid: the column floods')) : !can ? bd('bad', L_('ต้องเพิ่มน้ำ', 'needs more water')) : ok(h.ok.Z, h.ok.Z ? 'OK' : L_('สูงกว่าที่วาด', 'taller than drawn'))}</td></tr></table>
      ${!can ? `<div class="eq-warnline">${L_('mGm/Lm เกิน 1.05 น้ำรับ SO₂ 95 % ไม่ไหว แม้ packing จะสูงเพียงใด', 'With mGm/Lm above 1.05 the water cannot take up 95 % of the SO₂, however tall the packing')}</div>` : ''}
      ${P.from ? `<div class="eq-warnline">${L_('แท็บนี้ถือว่าน้ำลงทั่วทั้งหอเสมอ ผลของน้ำที่ลงไม่ทั่วอยู่ใน What if', 'This tab always assumes evenly spread water; the effect of uneven water is in What if')}</div>` : ''}
      ${!h.cornell ? `<div class="eq-warnline">${L_('Figs. 17.52–17.53 ไม่มีเส้นสำหรับ 51 mm จึงใช้ HOG ของ Onda อย่างเดียว ค่า Z ข้างบนจึงไม่มีส่วนเผื่อแบบที่ใช้กับหอที่วาด', 'Figs 17.52–17.53 have no 51 mm curves, so only Onda’s HOG is used; the Z above therefore lacks the margin that the column drawn is given')}</div>` : ''}
      ${outC ? `<div class="eq-warnline">${L_('อ่าน ψh หรือ φh เลยปลายเส้นในกราฟ จึงใช้ค่าที่ปลายเส้น หนังสือทำแบบเดียวกันที่ 60 % (C18)', 'ψh or φh read beyond the end of the drawn curve; the end value is held, as the book does at 60 % flooding (C18)')}</div>` : ''}
      ${dashK3 ? `<div class="eq-warnline">${L_('อ่าน K3 จากส่วนเส้นประของ Fig. 17.51 (เกินประมาณ 77 % ของจุดท่วม)', 'K3 read from the dashed part of Fig. 17.51 (above about 77 % flooding)')}</div>` : ''}
      ${outK ? `<div class="eq-warnline">${L_('บางค่าอยู่นอกช่วงของ Fig. 17.51 หรือ 17.54 จึงใช้ค่าที่ขอบกราฟ', 'Some values are outside the range of Fig. 17.51 or 17.54; the edge value is used')}</div>` : ''}
      <div class="eq-src">${L_('โมเดล 3 มิติวาดหอตาม Ex 17.9 เสมอ เฉพาะสีของก๊าซ ปริมาณน้ำ ความลึกน้ำบนถาด และเข็มความดันลดที่เปลี่ยนตามแท็บนี้', 'The 3D model always draws the column of Ex 17.9. Only the colour of the gas, the amount of water, its depth on the pans and the pressure-drop needle follow this tab.')}</div>`;
    setLive(P); api.setFlowRate(Math.min(2, Math.max(0.4, P.Gkgh / E.Gkgh)));
  }
  upd();
}
function checkTab(panel, api) {
  setLive(DEF); api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 17.9 (Towler & Sinnott 2022, pp. 707–711) เกณฑ์ 0.5 % สำหรับค่าจากสูตร และ 2 % สำหรับค่าที่อ่านจากกราฟ ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่ลงท้าย b คิดซ้ำตามตัวเลขที่หนังสือพิมพ์ เพื่อชี้ว่าความต่างมาจากไหน' : 'Values computed here against the Ex 17.9 answers (Towler & Sinnott 2022, pp. 707–711). Tolerance 0.5 % for formula values, 2 % for chart readings; nothing was tuned to pass. Points ending in b redo the book’s arithmetic from its printed intermediates, to show where a difference comes from.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  setLive(DEF); api.setFlowRate(1);
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${typeof r.range === "string" ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- scene state ----------
const near = (p, d, dir = [0.12, 0.10, 1]) => [p, d, dir], ALL = near([-0.3, 9.9, 0], 41, [0.22, 0.10, 1]), LOW = (d = 10, x = -0.4) => near([x, 2.3, 0], d, [0.18, 0.14, 1]);
const TOP = near([0.2, 17.0, 0], 12.5, [0.12, 0.10, 1]), MID = near([0, 10.0, 0], 5.4, [0.1, 0.16, 1]);
const FOCUS = [ALL, LOW(11, -0.1), LOW(11, -0.4), ALL, LOW(11, -0.2), ALL, ALL, ALL, near([-0.2, 2.3, 0.2], 11.5, [0.3, 0.16, 1]), TOP, near([-0.6, 9.8, -0.3], 41, [-0.25, 0.10, 1]), MID, ALL, TOP, ALL, ALL];
const TOUR = { 2: [LOW(11, -0.4), TOP], 3: [ALL, LOW(11, -0.2), TOP], 4: [LOW(11, -0.2), TOP], 5: [ALL, LOW(11, -0.2), TOP], 6: [ALL, TOP, LOW(12, 0.2)], 12: [ALL, near([-0.2, 14.8, 0], 18)], 14: [ALL, LOW(11, -0.2), TOP] };   // steps whose parts are far apart: the camera goes round them, until the viewer takes over
const PF = { shell: ALL, skirt: near([0, 1.0, 0], 6, [0.2, 0.15, 1]), rings: near([0, 9.7, 0], 5, [0.1, 0.25, 1]), supLow: near([0, SL, 0], 3.6, [0.25, 0.35, 1]), bedLow: near([0, 6.0, 0], 12), hdLow: near([0, BL1, 0], 3.6, [0.2, 0.4, 1]), redis: near([0, RD + 0.1, 0], 3.8, [0.2, 0.35, 1]), supUp: near([0, SU, 0], 3.6, [0.25, 0.35, 1]), bedUp: near([0, 12.6, 0], 12), hdUp: near([0, BU1, 0], 3.6, [0.2, 0.4, 1]), dist: near([0, DS + 0.1, 0], 3.8, [0.2, 0.4, 1]), feed: near([0.2, FEED - 0.1, 0], 3.4, [0.2, 0.2, 1]), liquid: near([0, 1.9, 0], 5), mhCovers: near([0, 13.4, 0], 17, [-0.5, 0.12, 1]),
  blower: near([XBLO + 0.2, 1.3, 0], 5.5, [0.25, 0.2, 1]), pump: near([XR + 0.2, 0.9, ZP], 5, [0.5, 0.3, 1]), piping: ALL, blinds: ALL, dp: near([0.3, 9.4, 0.3], 24, [0.35, 0.08, 1]), level: near([0.6, 2.1, -0.5], 4.6, [0.9, 0.2, 0.25]), util: near([-1.5, 1.4, 0.6], 5.5, [-0.2, 0.2, 1]), drains: near([0.7, 0.6, 0.4], 5, [0.2, 0.3, 1]), air: near([1.7, 1.8, 0.5], 7.5, [0.3, 0.2, 1]), chute: near([-0.9, 5.6, -0.6], 18, [-0.6, 0.15, 1]) };
const INNER = ['rings', 'supLow', 'bedLow', 'hdLow', 'redis', 'supUp', 'bedUp', 'hdUp', 'dist', 'feed', 'liquid'], FF = { flood: near([0, 15.6, 0], 14), maldist: near([0, 14.6, 0], 13), support: near([0, 4.2, 0], 8.5), breakage: near([0, 15.0, 0], 4.4, [0.15, 0.25, 1]), foam: near([0, 15.3, 0], 9), wet: near([0, 15.3, 0], 9), sump: LOW(9.5, -0.6) };
let home = null, fly = null, cutWas = null, shown = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone(), as = api.camera.aspect, k = f && f[1] > 20 ? Math.max(1.0, 0.62 / as) : Math.max(1.0, 1.1 / as);
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1] * k) : home.p.clone(), n: 0 }; if (leave) home = null;
}
const NOW = { sump: SUMP, fill: 0, bed: BED, sb: { gi: 0, go: 0, wi: 0, so: 0 }, mh: [0, 0, 0, 0, 0] };
function onStep(api, i) { LIVE.step = i; if (i >= 0) { LIVE.asp = api.camera.aspect; focusOn(api, FOCUS[i], false); LIVE.ts = 0; LIVE.tour = 0; const q = STATE[Math.max(0, i - 1)]; NOW.sump = i ? q.sump : SUMP; NOW.fill = q.fill; NOW.bed = i ? q.bed : BED; for (const k in NOW.sb) NOW.sb[k] = i ? q.bk : 0; NOW.mh = i ? [...q.mh] : [0, 0, 0, 0, 0]; } }
function viewState(api, key, cut, f) {                                 // key: what is on show; cut: true, false or null (leave as it was); f: close-up, null for the whole column, undefined to keep the camera
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = cut === null ? cutWas : cut; if (api.S.cut !== want) api.ui.setCut(want); if (f !== undefined) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0 !== 'whatif') LIVE.refit = key0.startsWith('field') ? 1.2 : 0.05; } else focusOn(api, null, true); }
}
// ---------- gas and water: instanced spheres placed on every frame in front of the cut face; time runs three times faster than real ----------
const X3 = 3, NG = 460, NW = 520, NP = 60, XZ = -0.265 * R, frac = x => x - Math.floor(x), rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453), step1 = (a, b, d) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), d), mix = (a, b, f) => a + (b - a) * Math.min(1, Math.max(0, f));
const RX = [...new Set(RISERS.map(q => +q[0].toFixed(2)))].filter(x => Math.abs(x) < 0.6).sort((a, b) => a - b), rx = x => RX.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
function extras(api) {
  const T3 = api.THREE, mk = (c, n, g = new T3.SphereGeometry(1, 8, 6)) => { const q = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ color: c }), n); q.frustumCulled = false; q.visible = false; api.scene.add(q); return q; };
  LIVE.d = { gas: mk(0xffffff, NG), wat: mk(0x1d4ed8, NW), pack: mk(0xe9dcc0, NP, new T3.TorusGeometry(0.75, 0.3, 6, 8, 2.6)), puff: mk(0x64748b, 40) }; LIVE.c0 = new T3.Color(0xf97316); LIVE.c1 = new T3.Color(0x94a3b8); LIVE.cc = new T3.Color(); for (let i = 0; i < NG; i++) LIVE.d.gas.setColorAt(i, LIVE.c0);
  LIVE.curve = new T3.CatmullRomCurve3(CHUTE.map(p => new T3.Vector3(...p)));
}
const hOf = y => y < BL0 ? 0 : y < BL1 ? y - BL0 : y < BU0 ? BED : y < BU1 ? BED + y - BU0 : 2 * BED;       // height in the packing
const Y1 = TL1 + HD * 0.8;
function gasAt(i, t, v) {
  const L = Y1 - GIN, w = v.ug * X3, y = GIN + L * frac(t * w / L + rnd(i, 1)), x0 = (R - 0.07) * (2 * rnd(i, 2) - 1); let x = x0;
  if (y < SL + 0.1) x = mix(-R, x0, (y - GIN) / 0.45 + rnd(i, 3) * 0.3); else if (y > TL1 - 0.4) x = mix(x0, x0 * 0.15, (y - TL1 + 0.4) / 0.7);
  else { x += 0.035 * Math.sin(y * 17 + i); for (const d of [RD, DS]) { if (y > d - 0.3 && y < d + RISH + 0.3) { const r = rx(x0); x = y < d ? mix(x, r, (y - d + 0.3) / 0.25) : y < d + RISH ? r : mix(r, x0, (y - d - RISH) / 0.3); } } }
  const h = hOf(y), q = v.y(h, x0 < XZ ? 0 : 1); return [x, y, 0.02, 0.026, Math.pow(Math.min(1, q), 0.6)];
}
function waterAt(i, t, v) {                                             // half of the drops run through each bed
  const up = i % 2, a = up ? DS - 0.02 : RD - 0.02, b = up ? SU - 0.05 : SUMP + 0.02; if (rnd(i, 14) > v.L / 42) return null;
  const free = (up ? SU : SL), w = v.uw * X3, y = a - (a - b) * frac(t * w / (a - b) + rnd(i, 11)); let u = rnd(i, 12);
  if (v.zones && (up || !v.mix)) u = rnd(i, 13) < v.zones[0].w ? u * (XZ + R - 0.04) / (2 * R - 0.08) : (XZ + R - 0.04 + u * (R - 0.04 - XZ)) / (2 * R - 0.08);
  void free; return [(R - 0.04) * (2 * u - 1) + 0.02 * Math.sin(y * 23 + i), y, 0.024, 0.017];
}
const left = x => x < XZ;
let VF = null;
const FV = () => VF ??= { flood: { ...viewOf('flood', solve('g99').h), over: true }, maldist: viewOf('maldist', solve('d1').h), support: viewOf('support', solve('g50').h), breakage: viewOf('breakage', solve('g50').h), foam: viewOf('foam', solve('g50').h), wet: viewOf('wet', DRY), sump: viewOf('sump', solve('g50').h) };
const DPF = { flood: 1400, support: 900, breakage: 420, foam: 700, sump: 600 };                                       // needle of the gauge in the faults, mm water: for show
function onFrame(api, dt) {
  if (!LIVE.d) extras(api);
  const S = api.S, T3 = api.THREE, field = S.mode === 'field', wif = S.mode === 'whatif' && S.view ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, perf = S.mode === 'perf' ? LIVE.perf : null, s = field ? Math.max(0, LIVE.step) : -1, st = field ? STATE[s] : null, out = S.explode > 0.03;
  LIVE.t += dt; LIVE.ts = (LIVE.ts || 0) + dt; const ts = LIVE.ts, part = id => api.parts.get(id).obj;
  if (S.mode === 'quiz' && S.explodeTarget) api.ui.setExplode(0);
  const sel = S.mode === 'quiz' ? S.quizOrder[S.quizIdx]?.part : S.mode === 'view' && !S.explodeTarget ? S.selected : null;
  if (S.mode === 'whatif') viewState(api, 'whatif', true); else if (fault) viewState(api, 'f' + fault, true, FF[fault]); else if (field) viewState(api, 'field' + (st.cut ? 'c' : ''), st.cut); else if (sel && PF[sel]) viewState(api, 's' + sel, INNER.includes(sel) ? true : null, PF[sel]); else if (perf) viewState(api, 'perf', true, null); else viewState(api, null);
  if (fly) { const k = Math.min(1, dt * 6); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1.2) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  const tour = field && TOUR[s]; if (tour && LIVE.tour >= 0 && LIVE.step >= 0) { const k = Math.floor(ts / 5) % tour.length; if (k !== LIVE.tour) { LIVE.tour = k; focusOn(api, tour[k], false); } }
  if (LIVE.refit > 0) { if (S.mode !== 'view' || S.selected || S.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (LIVE.sun && LIVE.sun.castShadow === !!fault) LIVE.sun.castShadow = !fault;
  if (perf && S.flow) api.ui.setFlow(false);
  if (field && LIVE.step >= 0 && Math.abs(api.camera.aspect - LIVE.asp) > 0.02) { LIVE.asp = api.camera.aspect; focusOn(api, tour && LIVE.tour > 0 ? tour[LIVE.tour] : FOCUS[LIVE.step], false); }
  // state of the plant
  const V = st ? { ...st } : { ...STATE[15], cut: false, u: 0, h: sel === 'util' ? 'a' : '', hd: sel === 'drains' ? 1 : 0, air: sel === 'air' ? 1 : 0, ch: sel === 'chute' ? 1 : 0, mh: [sel === 'air' ? 1 : 0, 0, sel === 'air' ? 1 : 0, 0, sel === 'chute' ? 1 : 0] };
  let puff = null, pour = 0, roll = 0;
  if (field) {
    const d1 = dt * 0.35, F = V.v = { ...V.v };
    NOW.sump = step1(NOW.sump, s === 15 && ts < 3 ? 0 : V.sump, d1 * (s === 15 ? 1.2 : 0.7));
    if (s === 1) { const n = ts < 3; F.so = n ? 1 : 0; V.ds = V.hd = n ? 0 : 1; }
    if (s === 3) { const q = Math.floor(ts / 2) % 5; V.ds = q === 0 ? 1 : 0; V.blk = ['', 'gi', 'go', 'wi', 'so'][q]; puff = q === 0 ? 'ds' : 'b' + V.blk; }
    if (s === 12) { NOW.fill = step1(NOW.fill || TL0, FILL1, dt * 2.6); const full = NOW.fill > FILL1 - 0.02; V.u = full ? 0 : 1; if (full) NOW.bed = Math.min(BED, NOW.bed + dt * 0.42); pour = full && NOW.bed < BED - 0.02 ? 1 : 0; V.ds = pour; }
    else if (s === 13) NOW.fill = Math.max(0, step1(NOW.fill, TL0 - HD, dt * 2.2)); else NOW.fill = V.fill;
    if (s === 10) { const go = ts > 1.5; NOW.bed = go ? Math.max(0, NOW.bed - dt * 0.42) : NOW.bed; roll = go && NOW.bed > 0.02 ? 1 : 0; } else if (s !== 12) NOW.bed = V.bed;
    if (s === 13) { V.top = NOW.fill > TL0 - HD + 0.1 ? 0 : 1; V.air = V.mh[0] = NOW.fill > TL0 - HD + 0.1 ? 0 : 1; }
    if (s === 15) { V.wat = 1; V.gas = ts > 6 ? 1 : 0; F.so = ts > 4 ? 1 : 0; F.gi = V.gas; }
  } else { NOW.sump = fault === 'sump' ? SUMPHI + 0.04 * Math.sin(LIVE.t * 5) : SUMP; NOW.fill = 0; NOW.bed = BED; }
  const ease = Math.min(1, dt * 3); for (const k in NOW.sb) { NOW.sb[k] = field ? NOW.sb[k] + (V.bk - NOW.sb[k]) * ease : 0; const q = LIVE['sb' + k]; if (k === 'go') q.position.x = -SPB[k] * NOW.sb[k]; else q.position.y = -SPB[k] * NOW.sb[k]; }
  LIVE.mh.forEach((m, i) => { NOW.mh[i] = field ? NOW.mh[i] + (V.mh[i] - NOW.mh[i]) * ease : V.mh[i]; m.g.rotation.y = m.sg * 1.95 * NOW.mh[i]; });
  for (const k of ['gi', 'go', 'wi', 'so']) { LIVE.stem[k].position.y = V.v[k] ? 0.09 : 0; LIVE.lev['b' + k].rotation.z = V.bl || V.blk === k ? PI2 : 0; }
  LIVE.lev.ds.rotation.z = V.ds ? PI2 : 0; LIVE.lev.u.rotation.z = V.u ? PI2 : 0;
  LIVE.hoseA.visible = V.h === 'a'; LIVE.hoseW.visible = V.h === 'w'; LIVE.hoseD.visible = !!V.hd;
  part('air').visible = !!V.air || (out && S.selected === 'air'); part('chute').visible = !!V.ch || (out && S.selected === 'chute');
  const v = wif ?? perf ?? (fault ? FV()[fault] : null), noRed = v && (v.id === 'd1' || v.id === 'maldist'), lift = V.top === 0.5 ? 0.35 * Math.min(1, ts / 2) : 0;
  for (const k of ['dist', 'feed', 'hdUp']) { part(k).visible = V.top > 0; if (field) part(k).position.y = lift * (k === 'hdUp' ? 0.6 : 1); else if (!out) part(k).position.y = 0; }
  part('redis').visible = !noRed;
  // liquids and the packing
  const wat = !out && (field ? !!V.wat : true), hd = v ? Math.max(0.004, v.head) : headOf(solve('g50').h), z1 = NOW.sump;
  LIVE.sumpH.visible = !out && z1 > 0.05; LIVE.sumpC.visible = !out && z1 > TL0 + 0.02; LIVE.sumpC.scale.y = Math.max(0.01, z1 - TL0); LIVE.gl.visible = z1 > LIVE.glY[0]; LIVE.gl.scale.y = Math.max(0.01, Math.min(z1, LIVE.glY[1]) - LIVE.glY[0]);
  LIVE.fill.visible = NOW.fill > TL0 + 0.05; if (LIVE.fill.visible) { LIVE.fill.scale.y = NOW.fill - TL0; LIVE.sumpH.visible = true; }
  LIVE.pool.forEach(p => { p.visible = wat; p.scale.y = hd; });
  const allH = () => true, half = (x, z, i) => !left(x) || i % 2 === 0, few = (x, z, i) => i % 5 === 0, k1 = !wat ? 'off' : fault === 'wet' ? 'few' : v && v.zones ? 'half' : 'all'; setJets(T3, 'jD', { off: () => false, few, half, all: allH }[k1], k1); const k2 = !wat ? 'off' : fault === 'wet' ? 'few' : 'all'; setJets(T3, 'jR', { off: () => false, few, all: allH }[k2], k2);
  setBed('bL', BED, v ? v.size : 38); setBed('bU', NOW.bed, v ? v.size : 38);
  const over = !out && (fault === 'flood' || (v && v.flood >= 100)), fp = LIVE.floodP; fp.visible = over || (!out && fault === 'support'); if (fault === 'support') { fp.position.y = SL; fp.scale.y = 1.15 + 0.12 * Math.sin(LIVE.t * 2.2); } else { fp.position.y = BU1 - 0.5; fp.scale.y = 1.45 + 0.12 * Math.sin(LIVE.t * 2.6); } LIVE.foamP.visible = !out && fault === 'foam'; if (LIVE.foamP.visible) { LIVE.foamP.scale.y = 1.25 + 0.1 * Math.sin(LIVE.t * 1.7); }
  const dp = field ? (s === 0 ? 40 : s === 15 && V.gas ? 129 : 0) : fault && DPF[fault] ? DPF[fault] + 90 * Math.sin(LIVE.t * 3) * (fault === 'breakage' ? 0 : 1) : v ? (Number.isFinite(v.c.dPtot) ? v.c.dPtot : 1500) : 129; LIVE.nd.rotation.z = 2.356 - 4.712 * Math.min(1.02, dp / 1500);
  // particles
  const m = LIVE.m ??= new T3.Matrix4(), putN = (o, on, n, fn) => { o.visible = !!on; if (!on) return; for (let i = 0; i < n; i++) { const p = fn(i), k = p ? p[3] : 0; m.makeScale(k * big, k * big * (p && p[5] || 1), k); m.setPosition(p ? p[0] : 0, p ? p[1] : -9, p ? p[2] : 0); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  const q = LIVE.d, big = (wif || perf) ? 1.6 : 1, show = v && !out && S.cut, t = wif ? (S.viewAng ?? 0) / 6 : LIVE.t, vp = field && V.cut && (s === 0 || s === 15) ? FV().support : null;
  putN(q.gas, show || (vp && V.gas), NG, i => { const p = gasAt(i, t, v ?? vp); LIVE.cc.copy(LIVE.c1).lerp(LIVE.c0, p[4]); q.gas.setColorAt(i, LIVE.cc); return p; }); if (q.gas.visible) q.gas.instanceColor.needsUpdate = true;
  putN(q.wat, show || (vp && V.wat), NW, i => { const w = v ?? vp; if (over && i % 6 === 0) { const y = BU1 + (Y1 - BU1) * frac(t * 0.5 + rnd(i, 31)), x = (R - 0.1) * (2 * rnd(i, 32) - 1); return [mix(x, 0.1 * x, (y - TL1) / 0.4), y, 0.03, 0.022, 0, 1]; } const p = waterAt(i, t, w); if (p) p[5] = 1.8; return p; });
  putN(q.pack, pour || roll || fault === 'breakage', NP, i => {
    if (fault === 'breakage') { const a = Math.abs(Math.sin(LIVE.t * (3 + 2 * rnd(i, 41)) + i)), x = (R - 0.08) * (2 * rnd(i, 42) - 1); return i % 3 ? [x, BU1 - 0.05 + 0.06 * a, 0.0, 0.018] : [x, BU1 - 0.1 - 1.4 * frac(LIVE.t * 0.12 + rnd(i, 43)), 0.02, 0.008]; }
    const u = frac(LIVE.t * (roll ? 0.35 : 0.45) + i / NP); if (roll) { const p = LIVE.curve.getPoint(Math.min(1, u)); return [p.x, p.y + 0.02, p.z + 0.12, 0.026]; }
    const y0 = YM[2] - 0.1, yb = BU0 + NOW.bed, x1 = (R - 0.15) * (2 * rnd(i, 44) - 1); return u < 0.15 ? [mix(-R - MHO, -0.45, u / 0.15), y0 + 0.1 - 0.1 * u / 0.15, 0.02, 0.026] : [mix(-0.45, x1, (u - 0.15) * 2.5), y0 + (yb - y0) * (u - 0.15) / 0.85, 0.02, 0.026]; });
  putN(q.puff, puff, 40, i => { const u = frac(LIVE.t * 0.7 + i / 40), w = 0.08 * u, a = (rnd(i, 6) - 0.5) * w, b = (rnd(i, 7) - 0.5) * w, r = 0.012 + 0.018 * u, p = LIVE.bp[puff]; return [p[0] + a, p[1] - 0.25 * u, b, r]; });
}
const PI2 = Math.PI / 2;
const whatIf = { ...WI, toPerf: id => { const c = solve(id).h; Object.assign(P, DEF, { Gkgh: c.Gkgh, r: c.r, size: c.size }); P.from = id === 'd1' || id === 'd2' ? id : null; P.tab = 'live'; } };
function onClose(api) { LIVE.perf = null; P.from = null; if (api && api.setFlowRate) api.setFlowRate(1); }
const tk = s => T(s, s);

export default {
  id: 'packed-column', kicker: T('Equipment3D · หอดูดซับแบบ packed', 'Equipment3D · Packed absorption column'),
  title: T('Packed Absorption Column', 'Packed Absorption Column'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 17.9 (ดูดซับ SO₂ ด้วยน้ำ หอกว้าง 1.50 m, INTALOX saddle เซรามิก 38 mm สูง 11 m) วาดเป็นสอง bed กับตัวกระจายซ้ำ', 'Teaching composite: sizes from Towler & Sinnott Ex 17.9 (SO₂ absorbed in water, 1.50 m wide, 11 m of 38 mm ceramic INTALOX saddles), drawn as two beds with a redistributor'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–11 ซึ่งเขียนสำหรับหอกลั่น Towler & Sinnott (2022) p. 716 และ 29 CFR 1910.146/.147 (ฉบับปี 2002) แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ ไม่ได้วาดต้นทางของก๊าซ อากาศ และน้ำ ปลายทางของก๊าซและสารละลาย ระบบรับแบบปิด รางระบาย สายของจุดระบายข้างวาล์ว บันไดและชานพัก รอก และอุปกรณ์ช่วยเหลือ', 'The author arranged the order of the steps from the guidelines in Kister (1990) Sec. 10–11, written for distillation columns, Towler & Sinnott (2022) p. 716 and 29 CFR 1910.146/.147 (2002 edition). None of them gives a numbered sequence; always follow the procedure of the site. Not drawn: the sources of gas, air and water, where gas and solution go, the closed receiver, the gully, the hoses of the bleeds, ladders and platforms, hoists and rescue gear.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.035, onStep, onFrame,
  init(api) { LIVE.S = api.S; LIVE.api = api; LIVE.bp = { ds: [0.42, YSOL - 0.35], bgi: [-(R + 0.68), GIN - RG - 0.2], bgo: [-0.55, YTOP - RG - 0.2], bwi: [R + 0.62, FEED - RW - 0.2], bso: [R + 0.52, YSOL - 0.28] }; readDrawn(api); api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.normalBias = 0.03; LIVE.sun = o; } }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; LIVE.tour = -1; }); },
  lotoAt: [[-XV.gi, GIN + 0.62, 0.15, 'piping'], [-XV.go, YTOP + 0.62, 0.15, 'piping'], [XV.wi, FEED + 0.52, 0.15, 'piping'], [XV.so, YSOL + 0.46, 0.15, 'piping'], [XBLO, 1.52, 0.30, 'blower'], [XR + 0.55, 0.86, ZP + 0.25, 'pump'], [-(R + 0.26), YUT + 0.24, 0.10, 'util']], lotoScale: 3,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.45, 0.14, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, packing type and size and the 11 m packed height come from Towler &amp; Sinnott Ex 17.9. The author draws the 11 m as two 5.5 m beds with a redistributor, after the bed heights on p. 715; the example does not mention beds. The internals follow the types in Towler Figs 17.57–17.65. The spaces around them follow the distances that Kister recommends for distillation columns. The author chose the wall (least practical thickness), 15 mm holes, 150 mm risers and pipe sizes. Heads, nozzles, manholes, handholes, valves, blinds, bleeds, blower, pump, instruments, drain and hose connection are visual. The beds show single saddles only on top and near their ends; the rest is a picture at true size. The example names no material; 304 stainless steel is used only for the price and must be checked against corrosion data for SO₂ solutions. Not drawn: demister, vortex breaker, gas distributor, stripping column, control valves, platforms.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §17.14, pp. 693–717; Ex 17.9, pp. 707–711; Eqs 17.73, 17.77, 17.79–17.87; Table 17.2 (p. 697); Figs 17.49 (p. 701), 17.51–17.54 (pp. 704–706), 17.56–17.65 (pp. 712–717); absorption of acid gases, p. 600; least wall thickness, p. 450; Eq 14.33, p. 464; Table 7.2, p. 254, with pp. 252 and 255 (purchase cost).',
    'McCabe, W. L., Smith, J. C., &amp; Harriott, P. (1993). <i>Unit operations of chemical engineering</i> (5th ed.). McGraw-Hill. Ch. 22, pp. 687–692; Table 22.1, p. 689.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Ch. 3, pp. 36–38, 56–58, 65–69, 75; ch. 4, pp. 84–87; ch. 8, pp. 213–224; Sec. 10.3–10.4, pp. 258–264; Sec. 10.6–10.7, pp. 266–271; Sec. 10.9, pp. 276–277; Sec. 11.3–11.6, pp. 289–298.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(5)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
    'Economics Studio (the instructor’s teaching workbook): record epa-absorber-frp from the <i>EPA Air Pollution Control Cost Manual</i>, Sec. 5, Ch. 1 (2021), Eq. 1.96. The manual itself was not read.',
  ],
};
void [tk, D, KI, HOLES, AZM, YH, HHO, OPEN, XB, BL1];
