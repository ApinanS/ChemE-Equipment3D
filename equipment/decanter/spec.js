// Vertical liquid–liquid decanter — Equipment3D item (C5)
// Sizes from Towler & Sinnott (2022) Ex 16.4 (1000 kg/h of oil dispersed in 5000 kg/h of water: 1.2 × 2.4 m); heavy-liquid leg after Fig. 16.13, feed baffle and common vent after Perry Figs. 15-65 and 15-66.
import * as M from './model.js';
import { T, E, D, R, HD, H, Y0, Z1, ZF, Z2, RB, YB, XR, YH, ZMH, XMF, ZDR, AZL, ZLG, XV, XD, XN2, YN2, YSP, LIVE, layer, radAt } from './dims.js';
import { parts, readDrawn, V5, HV } from './parts.js';
import { whatIf as WI, proportions, about, CASES, DEF } from './about.js';
import { fieldSteps, faults, quiz, STATE, START } from './field.js';

// ---------- flow paths (in What if only outside the vessel, where the drops take over; not in Performance) ----------
const AMBER = 0xf59e0b, BLUE = 0x1e5bd8, f0 = Y0 + ZF, top0 = Y0 + Z1 - 0.05, xb = -R + 0.09;
const wi = p => { const v = LIVE.S?.view?.perf; return !v || (v.kind === 'main' && (p.x < -R - 0.02 || p.y < Y0 - 0.02 || p.x > R + 0.05)); };
const PATHS = [
  ...[-0.22, -0.03, 0.20].map((z, j) => ({ wi, color: AMBER, n: 34, pts: [[-(R + 1.0), f0, 0], [-R, f0, 0], [xb, f0 + 0.05, z * 0.4], [xb + 0.04, f0 + 0.24, z], [-0.15 + 0.15 * j, f0 + 0.45, z], [-0.15 + 0.12 * j, top0 - 0.15, z], [-R + 0.12, top0 + 0.03, 0], [-R - 0.05, Y0 + Z1, 0], [-(R + 1.0), Y0 + Z1, 0]] })),
  ...[-0.22, 0.20].map(z => ({ wi, color: BLUE, n: 60, pts: [[-(R + 1.0), f0 - 0.01, 0], [-R, f0 - 0.01, 0], [xb, f0 - 0.05, z * 0.4], [xb + 0.04, f0 - 0.24, z], [-0.1, f0 - 0.5, z], [-0.02, Y0 + 0.25, z * 0.5], [0, Y0 + 0.02, 0], [0, YB + 0.05, 0], [0.05, YB, 0], [XR - 0.05, YB, 0], [XR, YB + 0.05, 0], [XR, Y0 + 1.2, 0], [XR, Y0 + Z2 - 0.05, 0], [XR + 0.05, Y0 + Z2, 0], [XR + 0.60, Y0 + Z2, 0]] })),
];

// ---------- performance panel ----------
const P = { tab: 'live', ...DEF }, LIVE0 = M.live(DEF);
function setLive(h, p) { const c = z => Math.min(Math.max(z, 0), Z1); LIVE.perf = { id: 'perf', kind: 'main', uc: h.uc, uo: h.uo, dR: h.dR, muW: p.muW, muO: p.muO, z2: p.z2, lo: c(h.lo), hi: c(h.hi), one: 0 }; }
const INPUTS = [
  { sym: T('อัตราน้ำมัน', 'Oil rate'), unit: 'kg/h', def: '1000', range: '200–3000', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('อัตราน้ำ', 'Water rate'), unit: 'kg/h', def: '5000', range: '1000–12000', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ขนาดหยดน้ำมัน', 'Oil droplet size'), unit: 'µm', def: '150', range: '50–400', src: T('p. 606: สมมติ 150 µm ซึ่งเล็กกว่าขนาดที่พบทั่วไปมาก · ช่วงเชิงสอน', 'p. 606: 150 µm assumed, well below the sizes normally found · teaching range') },
  { sym: T('ความหนาแน่นน้ำมัน', 'Oil density'), unit: 'kg/m³', def: '900', range: '750–960', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความหนาแน่นน้ำ', 'Water density'), unit: 'kg/m³', def: '1000', range: '980–1100', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความหนืดน้ำมัน', 'Oil viscosity'), unit: 'mN·s/m²', def: '3', range: '0.5–20', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความหนืดน้ำ', 'Water viscosity'), unit: 'mN·s/m²', def: '1', range: '0.3–2', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความสูงทางออกน้ำ z2', 'Water take-off height z2'), unit: 'm', def: '2.06', range: '1.80–2.16', src: T('Ex 16.4, p. 608: คำนวณได้ 2.06 แล้วปัดเป็น 2.0 · ช่วงเชิงสอน', 'Ex 16.4, p. 608: 2.06 calculated, then “say 2.0” · teaching range') },
  { sym: T('คงที่: D · ความสูง · ทางออกน้ำมัน · ชั้นหยด · ท่อป้อน', 'Fixed: D · height · oil take-off · band · feed pipe'), unit: 'm', def: '1.2 · 2.4 · 2.16 · 0.24 · 0.050', range: T('ไม่ปรับ', 'not adjustable'), src: T('Ex 16.4, pp. 607–608', 'Ex 16.4, pp. 607–608') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาด decanter และผิวแบ่งชั้น (คำนวณสด)' : 'Decanter sizing and interface (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
const BAND_AT = {
  ok: T('ชั้นหยดอยู่ในช่วงใช้งาน', 'band inside the vessel'), low: T('ชั้นหยดลงถึงก้นถัง', 'band reaches the bottom'), high: T('ชั้นหยดถึงทางออกน้ำมัน', 'band reaches the oil take-off'),
  oilout: T('ผิวแบ่งชั้นหลุดลงก้นถัง น้ำมันออกทางท่อน้ำ', 'interface lost at the bottom: oil leaves by the water line'), waterover: T('ผิวแบ่งชั้นถึงทางออกน้ำมัน น้ำออกทางท่อน้ำมัน', 'interface at the oil take-off: water leaves by the oil line'),
};
function liveTab(panel, api) {
  const th = api.lang === 'th', L = api.L;
  if (api.S.explodeTarget) api.ui.setExplode(0);         // the layers are hidden while exploded
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตาม Ex 16.4 (z2 2.06 m)' : 'Ex 16.4 values (z2 2.06 m)', DEF], [th ? 'หนังสือปัดเป็น 2.0 m' : 'Book’s rounded 2.0 m', { ...DEF, z2: E.z2say }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { P.from = null; Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (label, k, a, b, s, show) => ctl(c, label, P[k], a, b, s, show, v => { P[k] = v; upd(); });
  add(th ? 'ความสูงทางออกน้ำ z2' : 'Water take-off z2', 'z2', 1.80, 2.16, 0.005, v => v.toFixed(3) + ' m');
  add(th ? 'อัตราน้ำมัน' : 'Oil rate', 'oil', 200, 3000, 50, v => v.toFixed(0) + ' kg/h');
  add(th ? 'อัตราน้ำ' : 'Water rate', 'water', 1000, 12000, 100, v => v.toFixed(0) + ' kg/h');
  add(th ? 'ขนาดหยดน้ำมัน' : 'Oil droplet size', 'dd', 50, 400, 5, v => v.toFixed(0) + ' µm');
  add(th ? 'ความหนาแน่นน้ำมัน' : 'Oil density', 'rhoO', 750, 960, 5, v => v.toFixed(0) + ' kg/m³');
  add(th ? 'ความหนาแน่นน้ำ' : 'Water density', 'rhoW', 980, 1100, 5, v => v.toFixed(0) + ' kg/m³');
  add(th ? 'ความหนืดน้ำมัน' : 'Oil viscosity', 'muO', 0.5, 20, 0.5, v => v.toFixed(1) + ' mN·s/m²');
  add(th ? 'ความหนืดน้ำ' : 'Water viscosity', 'muW', 0.3, 2, 0.1, v => v.toFixed(1) + ' mN·s/m²');
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.4.1, pp. 605–608: ud สมการ 16.10 ไม่เกิน 4×10⁻³ m/s · uc < ud สมการ 16.9 · ผิวแบ่งชั้นจากสมการ 16.8 จัดรูปหา z3 โดยผู้จัดทำ ไม่คิดแรงเสียดทานในท่อ · ชั้นหยด 10 % ของความสูง · เวลาในชั้นหยดที่แนะนำ 2–5 นาที · ใช้กับกรณีน้ำมันกระจายตัวในน้ำเท่านั้น'
    : 'Method of Towler & Sinnott (2022) §16.4.1, pp. 605–608: ud Eq. 16.10, capped at 4×10⁻³ m/s · uc < ud Eq. 16.9 · interface from Eq. 16.8, rearranged by the author for z3, pipe friction neglected · band 10 % of the height · 2–5 minutes recommended in the band · valid only for oil dispersed in water'}</div>`);
  function upd() {
    const h = M.live(P), ln = [];
    for (let z = 1.80; z <= 2.1601; z += 0.005) { const y = M.interfaceAt(Z1, z, P.rhoO, P.rhoW); if (y >= 0 && y <= Z1) ln.push([z, y]); }
    const onLine = h.z3 >= 0 && h.z3 <= Z1, hw = h.band / 2;       // no point on the chart once the interface has left the vessel
    api.drawChart(cv, { x: [1.78, 2.18], y: [0, 2.4], xLabel: th ? 'ความสูงทางออกน้ำ z2, m' : 'Water take-off height z2, m', yLabel: th ? 'ความสูงผิวแบ่งชั้น z3, m' : 'Interface height z3, m',
      series: [{ pts: ln, color: '#1d4ed8', label: th ? 'สมการ 16.8' : 'Eq. 16.8' }, { pts: [[1.78, hw], [2.18, hw]], color: '#b91c1c', label: th ? 'ชั้นหยดถึงก้นถัง' : 'band at the bottom', dash: [5, 4] },
        { pts: [[1.78, Z1 - hw], [2.18, Z1 - hw]], color: '#b45309', label: th ? 'ชั้นหยดถึงทางออกน้ำมัน' : 'band at the oil take-off', dash: [5, 4] }],
      points: onLine ? [{ x: P.z2, y: h.z3, color: '#111827', label: th ? 'จุดนี้' : 'this case' }] : [] });
    const bd = (c_, t) => `<span class="eq-badge ${c_}">${t}</span>`, ok = (b, t) => bd(b ? 'b-ok' : 'b-bad', t);
    const settle = h.ok.settle ? bd('b-ok', 'OK') : h.ok.edge ? bd('b-warn', th ? 'อยู่ที่ขีดจำกัดพอดี' : 'at the limit') : bd('b-bad', th ? 'น้ำมันติดไปกับน้ำ' : 'oil carried out');
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ผิวแบ่งชั้น z3 · ชั้นหยด' : 'Interface z3 · band'}</td><td>${h.state === 'oilout' ? '≤ 0' : h.state === 'waterover' ? '≥ ' + Z1.toFixed(2) : h.z3.toFixed(2)} m · ${h.band.toFixed(2)} m ${ok(h.state === 'ok', L(BAND_AT[h.state]))}</td></tr>
      <tr><td>${th ? 'ขยับทางออก 1 cm ผิวเลื่อน' : 'Interface shift per 1 cm of take-off'}</td><td>${h.sens.toFixed(1)} cm</td></tr>
      <tr><td>${th ? 'z2 ที่ทำให้ผิวอยู่ที่ 1.2 m' : 'z2 that puts the interface at 1.2 m'}</td><td>${h.z2half.toFixed(3)} m</td></tr>
      <tr><td>${th ? 'ความเร็วลอยตัวของหยด ud' : 'Droplet settling velocity ud'}</td><td>${(h.ud * 1e3).toFixed(3)} mm/s</td></tr>
      <tr><td>${th ? 'ความเร็วน้ำ uc / ud' : 'Water velocity uc / ud'}</td><td>${(h.uc * 1e3).toFixed(3)} mm/s · ${h.ratio.toFixed(3)} ${settle}</td></tr>
      <tr><td>${th ? 'D ที่ต้องการ / D ที่วาด' : 'D needed / D drawn'}</td><td>${h.Dneed.toFixed(3)} / ${D.toFixed(3)} m</td></tr>
      <tr><td>${th ? 'เวลาในชั้นหยด' : 'Time in the band'}</td><td>${h.tBand.toFixed(0)} s ${bd(h.ok.tBand ? 'b-ok' : 'b-warn', h.ok.tBand ? '2–5 min' : (th ? 'นอกช่วง 2–5 นาที' : 'outside 2–5 min'))}</td></tr>
      <tr><td>${th ? 'หยดน้ำที่อาจติดไปกับน้ำมัน' : 'Water droplet that could leave with the oil'}</td><td>${h.dW.toFixed(0)} µm ${ok(h.ok.drop, h.ok.drop ? '< 150 µm' : '≥ 150 µm')}</td></tr>
      <tr><td>${th ? 'ความเร็วในท่อป้อน 50 mm' : 'Velocity in the 50 mm feed pipe'}</td><td>${h.vIn.toFixed(2)} m/s ${ok(h.ok.inlet, h.ok.inlet ? '< 1 m/s' : '≥ 1 m/s')}</td></tr></table>
      ${h.ok.edge ? `<div class="eq-warnline">${th ? 'D ที่คำนวณได้คือ 1.201 m แต่หนังสือใช้ 1.2 m ถังจึงอยู่ที่ขีดจำกัดพอดี ไม่มีส่วนเผื่อ Perry & Green (2008), p. 15-99 ระบุว่ามักเผื่อ 20 %' : 'The calculated D is 1.201 m and the book uses 1.2 m, so the vessel sits at the limit with no margin. Perry & Green (2008), p. 15-99, note that a safety factor of 20 percent is often applied.'}</div>` : ''}
      ${h.capped ? `<div class="eq-warnline">${th ? 'สมการ 16.10 ให้ค่าเกิน 4 mm/s จึงใช้ 4 mm/s ตาม p. 606' : 'Eq. 16.10 gives more than 4 mm/s, so 4 mm/s is used (p. 606)'}</div>` : ''}
      ${Math.abs(P.z2 - E.z2say) < 1e-6 && P.rhoO === E.rhoO && P.rhoW === E.rhoW ? `<div class="eq-warnline">${th ? 'หนังสือปัด 2.06 เป็น 2.0 m แต่สมการ 16.8 ให้ผิวแบ่งชั้นที่ 0.56 m ไม่ใช่ 1.2 m ที่ใช้ออกแบบ สมการนี้ไม่คิด head loss ในท่อ' : 'The book rounds 2.06 to 2.0 m, but Eq. 16.8 then puts the interface at 0.56 m, not at the 1.2 m taken for the design. The equation neglects the head loss in the pipe.'}</div>` : ''}
      ${h.Lo > h.Lc ? `<div class="eq-warnline">${th ? 'อัตราไหลเชิงปริมาตรของน้ำมันมากกว่าน้ำ ตรวจก่อนว่าเฟสใดกระจายตัว วิธีนี้ใช้เมื่อน้ำมันกระจายในน้ำเท่านั้น (หมายเหตุของผู้จัดทำ)' : 'The oil volume flow exceeds the water flow. Check which phase is dispersed: this method holds only for oil dispersed in water (author’s note).'}</div>` : ''}
      ${P.from ? `<div class="eq-warnline">${th ? 'แท็บนี้คำนวณเฉพาะถัง 1.2 × 2.4 m ตัวเลขของอีกสองถังอยู่ใน What if' : 'This tab works on the 1.2 × 2.4 m vessel only; the figures of the other two are in What if'}</div>` : ''}
      <div class="eq-src">${th ? `head loss 1 cm ในท่อยกจะยกผิวแบ่งชั้นขึ้น ${h.sens.toFixed(1)} cm (ผู้จัดทำคิดจากสมการ 15-184 ของ Perry & Green (2008), p. 15-97) · uc คิดจากหน้าตัดเต็ม 1.2 m แม้ผิวแบ่งชั้นจะอยู่ในหัวล่าง` : `1 cm of head loss in the leg raises the interface ${h.sens.toFixed(1)} cm (author’s calculation from Eq 15-184 of Perry & Green (2008), p. 15-97) · uc uses the full 1.2 m circle even when the interface lies in the bottom head`}</div>
      <div class="eq-src">${th ? 'โมเดล 3D วาดถังตาม Ex 16.4 เสมอ เฉพาะทางออกน้ำ ชั้นน้ำมัน ชั้นหยด และชั้นน้ำที่ขยับตามค่าในแท็บนี้ ที่ z2 2.06 m ผิวอยู่ที่ 1.16 m เพราะ 2.06 ปัดมาจาก 2.064' : 'The 3D model always draws the Ex 16.4 vessel; only the water take-off and the oil, band and water layers move with this tab. At z2 = 2.06 m the interface is at 1.16 m, because 2.06 is rounded from 2.064.'}</div>`;
    setLive(h, P);
    api.setFlowRate(Math.min(2.5, Math.max(0.3, (h.Lc + h.Lo) / (LIVE0.Lc + LIVE0.Lo))));
  }
  upd();
}
function checkTab(panel, api) {
  setLive(LIVE0, DEF); api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 16.4 (Towler & Sinnott 2022, pp. 607–608) เกณฑ์ 0.5 % เพราะทุกค่ามาจากสูตร ไม่ได้ปรับค่าใดให้ผ่าน หนังสือพิมพ์คำตอบเพียงสองถึงสามตัวเลข ข้อที่ไม่ผ่านทุกข้อมาจากการปัดนี้ ข้อที่มี b คิดซ้ำจากค่ากลางทางที่หนังสือพิมพ์' : 'Values computed here against the Ex 16.4 answers (Towler & Sinnott 2022, pp. 607–608). Tolerance 0.5 %, since every value comes from a formula; nothing was tuned to pass. The book prints two or three figures, and every FAIL comes from that rounding. The “b” rows recompute from the intermediate values the book prints.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  setLive(LIVE0, DEF); api.setFlowRate(1);
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${r.def} [${typeof r.range === 'string' ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- scene state ----------
const near = (p, d, dir = [0.1, 0.12, 1]) => [p, d, dir], ALL = d => near([0.1, 2.15, 0], d, [0.18, 0.16, 1]);
const FOCUS = [near([0.1, 2.2, 0], 7.0, [0.15, 0.12, 1]), ALL(7.6), ALL(7.6), near([0.3, 2.15, 0.2], 7.9, [0.25, 0.22, 1]), ALL(7.4), ALL(7.6), ALL(7.6), near([-0.95, 1.75, 0.1], 8.2, [-0.15, 0.25, 1]), near([-0.2, 2.1, 0], 6.8, [-0.1, 0.15, 1]), near([-0.95, 1.75, 0.1], 8.2, [-0.15, 0.25, 1]),
  near([-0.15, 2.2, 0], 5.8, [0.35, 0.12, 1]), near([0.4, 2.3, 0], 6.6, [0.3, 0.1, 1]), ALL(7.6), ALL(7.4), ALL(7.4)];
const PF = { legs: near([0, 0.8, 0], 4.2, [0.3, 0.2, 1]), baffle: near([-0.35, Y0 + ZF, 0], 2.0, [0.5, 0.1, 1]), oil: near([0, Y0 + 1.7, 0], 3.8), band: near([0, Y0 + 1.16, 0], 3.2, [0.1, 0.2, 1]), water: near([0, Y0 + 0.7, 0], 3.8), riser: near([1.2, 2.0, 0], 4.8, [0.3, 0.1, 1]), takeoff: near([1.55, Y0 + 2.0, 0], 2.0, [0.3, 0.15, 1]), drains: near([0.78, Y0 + 1.2, 0], 1.8, [0.4, 0.15, 1]), level: near([0.42, Y0 + 1.3, -0.6], 4.4, [0.9, 0.25, 0.35]),
  vent: near([0.8, 3.6, 0], 4.0, [0.1, 0.2, 1]), spool: near([0, YSP[0] + 0.15, 0], 1.9, [0.2, 0.25, 1]), mhCover: near([XMF, Y0 + ZMH, 0], 2.4, [-0.9, 0.2, 0.8]), piping: ALL(7.4), lowdrain: near([0.65, 0.6, 0.3], 3.4, [0.25, 0.4, 1]), blinds: ALL(7.4), n2: near([-0.3, 2.4, -0.3], 5.2, [-0.6, 0.3, 1]), air: near([-1.5, 1.2, 0.1], 5.8, [-0.2, 0.22, 1]), tall: near([0.3, 2.1, 0], 7.0), lying: near([0.4, 1.4, 0], 6.4) };
const INNER = ['baffle', 'oil', 'band', 'water', 'tall', 'lying', 'air'];
// faults: [focus, levels of the band, drop picture]
const lv = id => { const v = WI.solve(id).perf; return { lo: v.lo, hi: v.hi, z2: v.z2 }; }, FF = { interface: [near([0.3, 2.0, 0], 5.8), lv('z0'), 'z0'], emulsion: [near([0, 2.1, 0], 4.8), { lo: 0.76, hi: 1.56, z2: Z2 }, null], jet: [near([-0.3, 2.2, 0], 5.0, [0.3, 0.12, 1]), lv('r8'), 'r8'], overload: [near([0, 2.1, 0], 5.4), lv('r8'), 'r8'], siphon: [near([0.4, 2.4, 0], 7.6), lv('r5'), null], levelfoul: [near([0.35, 2.3, -0.2], 5.4, [0.75, 0.2, 0.7]), lv('r5'), null] };
let home = null, fly = null, cutWas = null, shown = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone(), as = api.camera.aspect, k = f && f[1] >= 4.5 ? Math.max(1.05, 1.18 / as) : as < 0.9 ? 1.4 : 1.05;   // the wide views must fit the width of the picture
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1] * k) : home.p.clone(), n: 0 }; if (leave) home = null;
}
const NOW = { top: Z1, lo: START.lo, hi: START.hi, leg: Z2 };
function onStep(api, i) { LIVE.step = i; if (i >= 0) { LIVE.asp = api.camera.aspect; focusOn(api, FOCUS[i], false); LIVE.ts = 0; const q = i ? STATE[i - 1] : START; for (const k of ['top', 'lo', 'hi', 'leg']) NOW[k] = q[k]; } }
function viewState(api, key, cut, f) {                                 // key: what is on show; cut: true, false or null (leave as it was); f: close-up, null for the whole vessel, undefined to keep the camera
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = cut === null ? cutWas : cut; if (api.S.cut !== want) api.ui.setCut(want); if (f !== undefined) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0 !== 'whatif') LIVE.refit = key0.startsWith('field') ? 1.2 : 0.05; } else focusOn(api, null, true); }
}
const REAL = parts.map(q => q.id).filter(k => k !== 'tall' && k !== 'lying');
function solo(api, k) { if (LIVE.solo === k) return; LIVE.solo = k; REAL.forEach(q => { api.parts.get(q).obj.visible = !k; }); ['tall', 'lying'].forEach(q => { api.parts.get(q).obj.visible = q === k; }); }
// ---------- drops: small spheres placed on every frame; time runs 60 times faster than real ----------
const SZ = [40, 60, 85, 110, 140, 170, 205, 255, 320], X60 = 60, NO = 207, NW = 90, NB = 150, NJ = 40, frac = x => x - Math.floor(x), rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453), size = d => 0.008 + 0.013 * Math.sqrt(Math.max(0, d - 40) / 280);
const VMAIN = { r: R, hd: HD, h: H, z1: Z1, y0: Y0 }, VTALL = { r: V5.D / 2, hd: V5.hd, h: V5.H, z1: V5.z1, y0: Y0 };
const speedO = (v, d) => Math.min(M.stokes(d, v.dR, v.muW ?? E.muW), E.udMax), speedW = (v, d) => Math.min(M.stokes(d, v.dR, v.muO ?? E.muO), E.udMax);
function extras(api) {
  const T3 = api.THREE, mk = (c, n) => { const q = new T3.InstancedMesh(new T3.SphereGeometry(1, 10, 8), new T3.MeshBasicMaterial({ color: c }), n); q.frustumCulled = false; q.visible = false; api.scene.add(q); return q; };
  LIVE.d = { oil: mk(0xfbbf24, NO), oilBad: mk(0xdc2626, NO), wat: mk(0x1e40af, NW), watBad: mk(0xdc2626, NW), band: mk(0xf59e0b, NB), gas: mk(0x64748b, NJ) };
}
// upright vessel: a drop moves at the difference between its own speed and that of the liquid around it
function upDrop(i, t, G, a, b, u, d, k) {                               // between heights a and b, u > 0 moves up; returns the position
  const up = u > 0, w = Math.max(0.006, Math.abs(u) * X60), z0 = a + (b - a) * (0.04 + 0.92 * rnd(i, 91 + k)), L = up ? b - z0 : z0 - a, per = Math.min(14, L / w), s = frac(t / per + rnd(i, 57 + k)), z = up ? z0 + w * per * s : z0 - w * per * s;
  const q = Math.max(0.01, radAt(Math.max(0.004, z), G.r - 0.02, G.hd, G.h)) * (0.05 + 0.9 * Math.sqrt(rnd(i, 3 + k))), an = Math.PI + Math.PI * rnd(i, 5 + k); return [q * Math.cos(an), G.y0 + z, Math.min(-0.014, q * Math.sin(an)), size(d) * Math.min(1, 9 * s, 9 * (1 - s) + 0.25)];
}
// vessel on its side: carried along by the liquid while it rises (oil) or falls (water)
function sideDrop(i, t, lo, hi, u, uh, d, k, sg) {                      // y between lo and hi; sg +1 rises to hi, −1 falls to lo
  const h = HV.L / 2, xa = -h + 0.12, xe = h - 0.2, tact = (xe - xa) / (uh * X60), y0 = lo + (hi - lo) * (0.03 + 0.94 * rnd(i, 91 + k)), w = u * X60, tf = (sg > 0 ? hi - y0 : y0 - lo) / w, bad = tf > tact, end = Math.min(tf, tact), s = frac(t / (tact * 1.15) + rnd(i, 57 + k)) * tact * 1.15;
  if (s > end && !(bad && s < tact * 1.13)) return null; const y = y0 + sg * w * Math.min(s, end), c = Math.sqrt(Math.max(0.0004, (HV.r - 0.02) ** 2 - (y - HV.yc) ** 2)), z = -0.014 - (c - 0.014) * rnd(i, 13 + k);
  if (s <= end) return [xa + uh * X60 * s, y, z, size(d), bad]; const e = (s - end) / (tact * 0.13), ye = HV.yc - sg * (HV.r + 0.12); return [xe, y + (ye - y) * e, z * (1 - e) - 0.01, size(d), true];
}
const step1 = (a, b, d) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), d);
function setLayers(T3) {                                                // oil, band and water follow the levels in NOW
  const C = LIVE.geo ??= new Map(), q = v => +Math.min(Z1, Math.max(0, v)).toFixed(2), top = q(NOW.top), hi = Math.min(top, q(NOW.hi)), lo = Math.min(hi, q(NOW.lo));
  for (const [o, a, b] of [[LIVE.oilM, hi, top], [LIVE.bandM, lo, hi], [LIVE.watM, Math.min(0.004, lo), lo]]) { o.visible = b - a > 0.012; if (!o.visible) continue; const k = a + '|' + b; if (o.userData.k === k) continue; if (C.size > 400) C.clear(); if (!C.has(k)) C.set(k, layer(T3, a, b)); o.geometry = C.get(k); o.userData.k = k; }
  const h = Math.max(0.002, NOW.leg + Y0 - YB); LIVE.legM.scale.y = h; LIVE.legM.visible = NOW.leg > -0.2;
}
const SU = M.startUp(ZF, Z2);
let blue = null;
function onFrame(api, dt) {
  if (!LIVE.d) extras(api);
  const S = api.S, T3 = api.THREE, field = S.mode === 'field', wif = S.mode === 'whatif' && S.view ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, F = fault ? FF[fault] : null, perf = S.mode === 'perf' ? LIVE.perf : null, s = field ? Math.max(0, LIVE.step) : -1, st = field ? STATE[s] : null, out = S.explode > 0.03;
  LIVE.t += dt; LIVE.ts = (LIVE.ts || 0) + dt; const ts = LIVE.ts;
  if (S.mode === 'quiz' && S.explodeTarget) api.ui.setExplode(0);
  const qp = S.mode === 'quiz' ? S.quizOrder[S.quizIdx]?.part : null, sel = qp || (S.mode === 'view' && !S.explodeTarget ? S.selected : null), lone = sel === 'tall' || sel === 'lying' ? sel : null;
  if (S.mode === 'whatif') viewState(api, 'whatif', true); else if (F) viewState(api, 'f' + fault, true, F[0]); else if (field) viewState(api, 'field' + (st.cut ? 'c' : ''), st.cut); else if (sel && PF[sel]) viewState(api, 's' + sel, INNER.includes(sel) ? true : null, PF[sel]); else if (perf) viewState(api, 'perf', true, null); else viewState(api, null);
  if (fly) { const k = Math.min(1, dt * 6); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1.2) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (S.mode !== 'view' || S.selected || S.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (LIVE.sun && LIVE.sun.castShadow === !!F) LIVE.sun.castShadow = !F;                       // no shadows of faded parts in the faults
  const pv = wif ?? perf, alone = lone ?? (pv && pv.kind !== 'main' ? pv.kind : null); if (perf && S.flow) api.ui.setFlow(false); solo(api, alone);
  if (field && LIVE.step >= 0 && Math.abs(api.camera.aspect - LIVE.asp) > 0.02) { LIVE.asp = api.camera.aspect; focusOn(api, FOCUS[LIVE.step], false); }   // the side panel has opened or the window has changed
  // state of the plant
  const V = st ? { ...st, iv: [st.id, st.id, st.id] } : { v: { in: 1, oil: 1, wat: 1 }, n2: 0, hose: sel === 'n2' ? 1 : 0, da: 0, db: 0, dh: sel === 'lowdrain' ? 1 : 0, iv: [0, 0, 0], bl: 0, mh: sel === 'air' ? 1 : 0, spool: sel === 'air' ? 0 : 1 };
  let z2 = Z2, gas = null;
  if (field) {
    const sweep = u => { const n = Math.floor(u / 1.6) % 5; V.n2 = V.hose = 1; V.da = n === 0 ? 1 : 0; V.db = n === 1 ? 1 : 0; V.iv = [2, 3, 4].map(q => n === q ? 1 : 0); gas = ['da', 'db', 'i0', 'i1', 'i2'][n]; };
    if (s === 0) { NOW.lo = step1(NOW.lo, st.lo, dt * 0.03); NOW.hi = step1(NOW.hi, st.hi, dt * 0.03); }
    else if (s === 2) gas = 'vent';
    else if (s === 3) { const q = Math.max(0, ts - 1) * 0.32, a = STATE[2]; NOW.top = Math.max(0, a.top - q); NOW.hi = Math.max(0, a.hi - q); NOW.lo = Math.max(0, a.lo - q); const u = Math.max(0, ts - 8.5) * 0.9; NOW.leg = Math.max(-0.35, a.leg - u); V.da = ts > 1 && q < Z1 ? 1 : 0; V.db = u > 0 && NOW.leg > -0.34 ? 1 : 0; V.dh = NOW.leg > -0.34 ? 1 : 0; if (V.dh) V.n2 = V.hose = 1; gas = 'vent'; }
    else if ((s === 4 || s === 13) && ts < 13) sweep(ts);
    else if (s === 11) V.db = ts > 2 && ts < 9 ? 1 : 0;                       // a short look into the leg
    else if (s === 14) {
      if (ts < 6) { const z = ZF * ts / 6; NOW.top = NOW.hi = NOW.lo = NOW.leg = z; }
      else { const u = Math.min(1, (ts - 6) / 12), q = SU.at(u * SU.tOil * 1.0001), b = (START.hi - START.lo) / 2 * Math.min(1, 4 * u); NOW.top = q.hw + q.ho; NOW.lo = q.hw - b; NOW.hi = Math.min(NOW.top, q.hw + b); NOW.leg = Math.min(Z2, q.hw + q.ho * E.rhoO / E.rhoW); }
    } else { for (const k of ['top', 'lo', 'hi']) NOW[k] = st[k]; NOW.leg = st.top ? st.leg : -0.35; }
  } else {
    const q = F ? F[1] : pv && pv.kind === 'main' ? pv : START; z2 = q.z2 ?? Z2; NOW.top = Z1; NOW.lo = q.lo; NOW.hi = q.hi; NOW.leg = z2;
    if (sel === 'air') { NOW.top = NOW.lo = NOW.hi = 0; NOW.leg = -0.35; }                          // the fan is only there when the vessel is empty and open
    if (fault === 'siphon') { const u = Math.min(1, frac(ts / 11) * 1.25), f = 0.86 * u; NOW.top = Z1 - f; NOW.lo = START.lo - f; NOW.hi = START.hi - f; }                          // water pulled out faster than the feed comes in
  }
  if (!alone) {
    if (out) { LIVE.oilM.visible = LIVE.bandM.visible = LIVE.watM.visible = S.explode > 0.9 && ['oil', 'band', 'water'].includes(S.selected); } else setLayers(T3);
    LIVE.branch.position.y = Y0 + z2; LIVE.plug.visible = fault === 'siphon';
    api.parts.get('spool').obj.visible = !!V.spool; LIVE.cap.visible = !V.spool; LIVE.hose.visible = !!V.hose || (out && S.selected === 'n2'); LIVE.dhose.visible = !!V.dh;
    for (const k of ['in', 'oil', 'wat']) LIVE.stem[k].position.y = V.v[k] ? 0.06 : 0;
    const ax = (o, on) => { o.rotation.z = on ? Math.PI / 2 : 0; }, hz = (o, on) => { o.rotation.z = on ? 0 : Math.PI / 2; };
    for (const k of ['da', 'db', 'n2']) ax(LIVE.lev[k], V[k]); ['bin', 'boil', 'bwat'].forEach(k => ax(LIVE.lev[k], V.bl)); V.iv.forEach((q, i) => hz(LIVE.lev['i' + i], q));
    LIVE.mhA = field ? LIVE.mhA + ((V.mh ? 1.95 : 0) - LIVE.mhA) * Math.min(1, dt * 3) : V.mh ? 1.95 : 0; LIVE.mh.rotation.y = -LIVE.mhA;
    api.parts.get('air').obj.visible = field ? !!V.air : sel === 'air' || (out && S.selected === 'air');
  }
  // drops
  const inside = !sel || ['shell', 'oil', 'band', 'water', 'baffle'].includes(sel), v = wif ?? (F ? (F[2] ? WI.solve(F[2]).perf : null) : perf ? perf : lone ? WI.solve(lone === 'tall' ? 'v5' : 'vh').perf : S.flow && S.cut && !field && !out && inside && S.mode !== 'quiz' ? WI.solve('r5').perf : null), t = wif ? (S.viewAng ?? 0) / 6 : LIVE.t;
  const m = LIVE.m ??= new T3.Matrix4(), put = (o, on, n, fn) => { o.visible = !!on; if (!on) return; for (let i = 0; i < n; i++) { const p = fn(i), k = p ? p[3] : 0; m.makeScale(k, k, k); m.setPosition(p ? p[0] : 0, p ? p[1] : -9, p ? p[2] : 0); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  const lie = alone === 'lying', G = alone === 'tall' ? VTALL : VMAIN, a = alone === 'tall' ? { lo: V5.H / 2 - V5.band / 2, hi: V5.H / 2 + V5.band / 2 } : lie ? null : { lo: NOW.lo, hi: NOW.hi }, hb = HV.band / 2, q = LIVE.d, stir = fault === 'jet';
  const O = [], W = [];
  if (v) for (let i = 0; i < NO; i++) { const d = v.one || SZ[i % 9]; if (lie) { O.push(sideDrop(i, t, HV.yc - HV.r + 0.02, HV.yc - hb, speedO(v, d), HV.uh, d, 0, 1)); continue; } const u = speedO(v, d) - v.uc, even = Math.abs(u) < 0.005 * v.uc, p = a.lo > 0.05 ? upDrop(i, even ? 0 : t, G, 0.01, a.lo, u, d, 0) : null; if (p) { p.push(u < 0 && !even); if (even) p[1] += 0.006 * Math.sin(2 * t + i); if (stir) { p[0] = Math.max(-R + 0.03, Math.min(R - 0.03, p[0] + 0.10 * Math.sin(5 * t + i))); p[1] += 0.07 * Math.sin(4 * t + 2 * i); const zz = Math.max(0.02, Math.min(a.lo, p[1] - Y0)), rr = Math.hypot(p[0], p[2]), rm = Math.max(0.01, radAt(zz, R - 0.03, HD, H)); p[1] = Y0 + zz; if (rr > rm) { p[0] *= rm / rr; p[2] *= rm / rr; } } } O.push(p); }
  if (v && !v.one && fault !== 'overload') for (let i = 0; i < NW; i++) { const d = SZ[i % 9]; if (lie) { W.push(sideDrop(i, t, HV.yc + hb, HV.yc + HV.r - 0.02, speedW(v, d), HV.uho, d, 200, -1)); continue; } const u = v.uo - speedW(v, d), p = G.z1 - a.hi > 0.04 ? upDrop(i, t, G, a.hi, G.z1 - 0.01, u, d, 200) : null; if (p) p.push(u > 0); W.push(p); }
  put(q.oil, v, NO, i => O[i] && !O[i][4] ? O[i] : null); put(q.oilBad, v, NO, i => O[i] && O[i][4] ? O[i] : null); put(q.wat, W.length, NW, i => W[i] && !W[i][4] ? W[i] : null); put(q.watBad, W.length, NW, i => W[i] && W[i][4] ? W[i] : null);
  // drops waiting in the band: they cross it in the time that the model gives
  put(q.band, v && !(v.one && !lie && speedO(v, v.one) < 0.995 * v.uc), NB, i => { const lo = lie ? -hb : a.lo, hi = lie ? hb : a.hi; if (hi - lo < 0.02) return null; const d = v.one || SZ[3 + i % 6], per = Math.max(1, (hi - lo) / Math.max(1e-4, speedO(v, v.one || 150)) / X60), z = lo + (hi - lo) * frac(t / per + rnd(i, 61)); if (lie) { const y = HV.yc + z; return [-HV.L / 2 + 0.12 + (HV.L - 0.3) * rnd(i, 62), y, -0.012 - 0.26 * rnd(i, 63), size(d)]; } const r = Math.max(0.02, radAt(Math.max(0.01, z), G.r - 0.02, G.hd, G.h)) * (0.05 + 0.92 * Math.sqrt(rnd(i, 64))), an = Math.PI * (1 + rnd(i, 65)); return [r * Math.cos(an), G.y0 + z, Math.min(-0.012, r * Math.sin(an)), size(d)]; });
  // gas leaving at the point that is open during a purge
  put(q.gas, gas, NJ, i => { const u = frac(LIVE.t * 0.7 + i / NJ), w = 0.05 * u, a1 = (rnd(i, 6) - 0.5) * w, b1 = (rnd(i, 7) - 0.5) * w, r = 0.006 + 0.008 * u; if (gas === 'vent') return [2.0 + 0.45 * u, YH + a1, b1, r]; if (gas === 'da' || gas === 'db') { const x = XD[gas === 'da' ? 0 : 1]; return [x + a1, YB - 0.29 - 0.22 * u, b1, r]; } return [R + 0.25 + a1, Y0 + ZDR[+gas[1]] - 0.07 - 0.25 * u, b1, r]; });
  // the water of the flow paths turns off at the take-off, wherever it is set
  if (S.flow && !field && Math.abs(z2 - Z2) > 0.002) { if (!blue) { blue = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.material.color && o.material.color.getHex() === BLUE) blue.push(o); }); } const dz = z2 - Z2, y1 = Y0 + 1.95; blue.forEach(b => { for (let i = 0; i < b.count; i++) { b.getMatrixAt(i, m); const e = m.elements; if (e[12] > XR - 0.03 && e[13] > y1 - 0.1) { e[13] += dz * Math.min(1, (e[13] - y1 + 0.1) / 0.1); b.setMatrixAt(i, m); } } b.instanceMatrix.needsUpdate = true; }); }
}
// the view is fitted to the other vessels only while their group is on show
const whatIf = { ...WI, note(id) { const k = id[0]; if (LIVE.wg !== k) { LIVE.wg = k; whatIf.focus = k === 'v' ? ['shell', 'tall', 'lying', 'riser'] : k === 'z' ? ['shell', 'riser'] : ['shell']; setTimeout(() => { if (LIVE.S?.mode === 'whatif') LIVE.api.ui.frame({ keepDir: true }); }, 0); } return WI.note(id); },
  onFit(api) { const v = LIVE.wg === 'v'; api.parts.get('shell').obj.visible = api.parts.get('riser').obj.visible = true; api.parts.get('tall').obj.visible = api.parts.get('lying').obj.visible = v; LIVE.solo = undefined; }, toPerf: id => { Object.assign(P, DEF, CASES[id]); P.from = id === 'v5' || id === 'vh' ? id : null; P.tab = 'live'; } };
function onClose(api) { LIVE.perf = null; P.from = null; if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'decanter', kicker: T('Equipment3D · ถังแยกของเหลวกับของเหลว', 'Equipment3D · Liquid–liquid decanter'),
  title: T('Vertical Liquid–Liquid Decanter', 'Vertical Liquid–Liquid Decanter'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.4 (น้ำมัน 1000 kg/h เป็นหยดในน้ำ 5000 kg/h ถังกว้าง 1.2 m สูง 2.4 m) · ทางออกของน้ำปรับความสูงได้', 'Teaching composite: sizes from Towler & Sinnott Ex 16.4 (1000 kg/h of oil dispersed in 5000 kg/h of water, 1.2 m wide, 2.4 m high) · adjustable water take-off'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติของ Kister (1990) Sec. 10–11 ซึ่งเขียนสำหรับหอกลั่น 29 CFR 1910.146/.147 (ฉบับปี 2002) และ BP Hazards of Nitrogen แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ ไม่ได้วาดแหล่งไนโตรเจน แหล่งน้ำที่ใช้เติมก่อนเดินเครื่อง ถังรับของระบบระบาย สวิตช์ไฟของเครื่องวัด ปลายทางของท่อระบายก๊าซ บันได และอุปกรณ์ช่วยเหลือ', 'The author arranged the order of the steps from the guidelines of Kister (1990) Sec. 10–11, written for distillation columns, 29 CFR 1910.146/.147 (2002 edition) and BP Hazards of Nitrogen. None of them gives a numbered sequence; always follow the procedure of the site. Not drawn: the supplies of nitrogen and of start-up water, the receivers of the drain system, the power switch of the instrument, the end of the vent line, ladders and rescue gear.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.014, onStep, onFrame,
  init(api) { LIVE.S = api.S; LIVE.api = api; LIVE.mhA = 0; readDrawn(api); api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.normalBias = 0.02; LIVE.sun = o; } }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[-XV.in, Y0 + ZF + 0.36, 0.10, 'piping'], [-XV.oil, Y0 + Z1 + 0.36, 0.10, 'piping'], [XV.wat, YB + 0.36, 0.10, 'piping'], [(R + 0.17) * Math.cos(AZL), Y0 + ZLG[1] + 0.27, (R + 0.17) * Math.sin(AZL) + 0.08, 'level'], [XN2, YN2 + 0.30, 0.10, 'n2']], lotoScale: 1.6,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.45, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, height, feed pipe and its height, both take-off heights and the interface drains come from Towler &amp; Sinnott Ex 16.4, the heavy-liquid leg with its vent from their Fig. 16.13. Heights are measured from the lowest point of the vessel and the heads lie inside the 2.4 m, the author’s reading of the sketch on p. 608. The feed baffle, the common vent line and the number of drains follow Perry’s Figs. 15-65 and 15-66. The author chose the wall (least practical thickness) and carbon steel. The sliding take-off sleeve, clear leg, interface instrument, support legs, manhole, bottom and leg drains, nitrogen connection, valves, spool and blinds are visual. The example does not name the oil; the author treats it as flammable. Kister writes about distillation columns; the author applies his advice to a decanter. The two other vessels of the What if tab are the author’s, by the method of the book. Not drawn: coalescers, plate packs, insulation, ladders and platforms.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.4.1–16.4.4, pp. 604–609; Ex 16.4, pp. 607–608; Eqs 16.8–16.10; Figs. 16.13–16.15; least wall thickness, p. 450; Table 7.2, p. 254, with pp. 252 and 255 (purchase cost).',
    'Perry, R. H., &amp; Green, D. W. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Section 15, pp. 15-97 to 15-102; Eq. 15-184; Table 15-24; Figs. 15-65 and 15-66.',
    'Perry, R. H., &amp; Green, D. W. (Eds.). (1997). <i>Perry’s chemical engineers’ handbook</i> (7th ed.). McGraw-Hill. Section 15, p. 15-26.',
    'Treybal, R. E. (1980). <i>Mass-transfer operations</i> (3rd ed.). McGraw-Hill. pp. 527–529; Eq. 10.72.',
    'Stewart, M., &amp; Arnold, K. (2008). <i>Gas-liquid and liquid-liquid separators</i>. Gulf Professional Publishing. p. 131.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. pp. 120, 124, 282; Sec. 10.3, pp. 258–262; Sec. 11.3, pp. 289–291; Sec. 11.4, pp. 292–294; p. 295.',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i>. BP Process Safety Series, pp. 11–14, 18–19. BP. (2004). <i>Hazards of water</i>. BP Process Safety Series, pp. 8, 10, 42.',
    'American Petroleum Institute. (2001). <i>API RP 572: Inspection of pressure vessels</i> (2nd ed.). p. 29.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(4)–(6), p. 472; Appendix C, p. 481. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
    'Economics Studio (the instructor’s teaching workbook): record W126 of Woods, D. R. (2007), <i>Rules of thumb in engineering practice</i>, Appendix D, Sec. 5.3.1. The book itself was not read.',
  ],
};
void [D, RB];
