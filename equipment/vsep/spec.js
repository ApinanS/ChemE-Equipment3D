// Vertical gas–liquid separator (knock-out drum) — Equipment3D item 5 (C3)
// Sizes from Towler & Sinnott (2022) Ex 16.2 (steam 2000 kg/h + water 1000 kg/h at 4 bar: D 1.25 m, no demister, liquid depth 0.3 m);
// heights from the Fig 16.11 distances (p. 601), arranged by the author with head room for an optional mist pad.
import * as M from './model.js';
import { T, E, D, R, HD, TL0, TL1, LL, YIN, YPAD, PADT, MX, MY, RIN, YB, YV, YMH, YG, YLC, YVB, XV, XBL, ZDR, SL, H, hy, liquidGeo, LIVE, PG } from './dims.js';
import { parts, readDrawn } from './parts.js';
import { whatIf as WI, proportions, about, CASES, speeds } from './about.js';
import { fieldSteps, faults, quiz, STATE } from './field.js';

const TS = p => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p); void TS;
const LIVE0 = M.live({ steam: E.steam, water: E.water, hold: E.hold, P: E.P, demister: false });

// ---------- flow paths ----------
const V_ = () => LIVE.S?.view?.perf, wv = () => { const v = V_(); return !v || !v.slim; }, wl = () => { const v = V_(); return !v || (!v.slim && v.id[0] !== 'l') || v.id === 'l0'; };
const PATHS = [
  ...[-0.30, -0.08, 0.22].map((z, j) => ({ wi: p => wv() && (!j || V_()?.id !== 'll' || p.x < MX - 0.05 && p.y < TL1), color: 0xf59e0b, n: 46, pts: [[-(R + 1.3), YIN, 0], [-(R - 0.05), YIN, 0], [MX - 0.10, YIN, 0], [MX, YIN - 0.12, 0], [MX, MY, 0], [MX + 0.14, MY - 0.07, z * 0.6], [0.12 * j, YIN + 0.45, z], [0.08 * j, TL1 - 0.1, z * 0.6], [0, TL1 + HD + 0.1, 0], [0, YV - 0.1, 0], [-0.12, YV, 0], [-1.3, YV, 0]] })),
  ...[-0.22, 0.12].map((z, j) => ({ wi: wl, color: 0x1d4ed8, n: 34, pts: [[-(R + 1.3), YIN - 0.03, 0], [-(R - 0.05), YIN - 0.03, 0], [MX - 0.10, YIN - 0.03, 0], [MX - 0.02, YIN - 0.13, 0], [MX, MY, 0], [MX + 0.03, LL + 0.02, z * 0.5], [0.12 + 0.1 * j, LL - 0.12, z], [0.03, YVB + 0.12, z * 0.2], [0, TL0 - HD, 0], [0, YB + 0.12, 0], [0, YB, 0.10], [0, YB, R + 1.4]] })),
];

// ---------- performance panel ----------
const DEF = { steam: E.steam, water: E.water, hold: E.hold, P: E.P, demister: false };
const P = { tab: 'live', ...DEF }, isSlim = () => P.D < 1;                 // P.D 0.5: the slim vessel, always with its pad
const INPUTS = [
  { sym: T('อัตราไอน้ำ', 'Steam rate'), unit: 'kg/h', def: '2000', range: '500–6000', src: T('Ex 16.2, p. 602 · ช่วงกำหนดโดยผู้จัดทำ', 'Ex 16.2, p. 602 · range set by the author') },
  { sym: T('อัตราน้ำ', 'Water rate'), unit: 'kg/h', def: '1000', range: '200–4000', src: T('Ex 16.2, p. 602 · ช่วงกำหนดโดยผู้จัดทำ', 'Ex 16.2, p. 602 · range set by the author') },
  { sym: T('เวลากักของเหลว', 'Liquid hold-up time'), unit: 'min', def: '10', range: '3–20', src: T('p. 602: โดยทั่วไปประมาณ 10 นาที · ช่วงกำหนดโดยผู้จัดทำ', 'p. 602: typically 10 minutes · range set by the author') },
  { sym: T('ความดัน (สัมบูรณ์)', 'Pressure (absolute)'), unit: 'bar', def: '4', range: '1.1–20', src: T('Ex 16.2: 4 bar (ผู้จัดทำอนุมานว่าเป็นความดันสัมบูรณ์จาก Tsat 143.6 °C) · สมบัติไออิ่มตัวที่ความดันอื่นมาจาก Menon (2005) Table 4.1(b), pp. 210–211 ผู้จัดทำประมาณค่าระหว่างแถว', 'Ex 16.2: 4 bar (absolute: the author’s inference from Tsat 143.6 °C) · saturated properties at other pressures from Menon (2005) Table 4.1(b), pp. 210–211, interpolated by the author') },
  { sym: T('แผ่นดักหยด (demister pad)', 'Demister pad'), unit: '–', def: T('ไม่มี', 'none'), range: T('มี / ไม่มี', 'on / off'), src: T('p. 601: มีแผ่นใช้ us = ut ไม่มีแผ่นใช้ 0.15 ut', 'p. 601: with a pad us = ut; without, 0.15 ut') },
  { sym: T('ค่าคงที่: ความหนืดของไอน้ำอิ่มตัว', 'Fixed: viscosity of saturated steam'), unit: 'µPa·s', def: (LIVE0.mu * 1e6).toFixed(2), range: T('ตามอุณหภูมิ', 'follows the temperature'), src: T('Perry’s (2008) Table 2-305, pp. 2-413 และ 2-414 ใช้หาความเร็วตกของหยด', 'Perry’s (2008) Table 2-305, pp. 2-413 and 2-414; used for the falling speed of drops') },
  { sym: T('ถังที่เลือก', 'Vessel chosen'), unit: 'm', def: '1.25', range: T('1.25 หรือ 0.5 (มีแผ่น)', '1.25 or 0.5 (with a pad)'), src: T('1.25 m จาก Ex 16.2, p. 602 ส่วน 0.5 m เป็นทางเลือกของผู้จัดทำ', '1.25 m from Ex 16.2, p. 602; 0.5 m is the author’s alternative') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดของถังแยกแบบตั้ง (คำนวณสด)' : 'Vertical separator sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th';
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตาม Ex 16.2' : 'Ex 16.2 values', {}], ['3500 kg/h', { steam: 3500 }], ['2 bar', { P: 2 }], ['10 bar', { P: 10 }], [th ? 'ใส่แผ่นดักหยด' : 'With a pad', { demister: true }], [th ? '0.5 m มีแผ่น' : '0.5 m with a pad', { demister: true, D: 0.5 }]].forEach(([t, v]) => { const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { delete P.D; P.from = null; Object.assign(P, DEF, v); api.rerenderPanel(); }; pre.appendChild(b); }); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'อัตราไอน้ำ' : 'Steam rate', P.steam, 500, 6000, 50, v => v.toFixed(0) + ' kg/h', v => { P.steam = v; upd(); });
  ctl(c, th ? 'อัตราน้ำ' : 'Water rate', P.water, 200, 4000, 50, v => v.toFixed(0) + ' kg/h', v => { P.water = v; upd(); });
  ctl(c, th ? 'เวลากักของเหลว' : 'Hold-up time', P.hold, 3, 20, 1, v => v.toFixed(0) + ' min', v => { P.hold = v; upd(); });
  ctl(c, th ? 'ความดัน (สัมบูรณ์)' : 'Pressure (abs)', P.P, 1.1, 20, 0.1, v => v.toFixed(1) + ' bar', v => { P.P = v; upd(); });
  ctl(c, th ? 'แผ่นดักหยด' : 'Demister pad', P.demister ? 1 : 0, 0, 1, 1, v => v ? (th ? 'มี' : 'on') : (th ? 'ไม่มี' : 'off'), v => { P.demister = !!v; if (!v && isSlim()) { delete P.D; api.rerenderPanel(); return; } upd(); });
  ctl(c, th ? 'ถังที่เลือก' : 'Vessel chosen', isSlim() ? 0 : 1, 0, 1, 1, v => v ? '1.25 m' : (th ? '0.5 m มีแผ่น' : '0.5 m, pad'), v => { if (v) delete P.D; else { P.D = 0.5; P.demister = true; } api.rerenderPanel(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.3.1–16.3.2 และ Ex 16.2, pp. 601–602: ut สมการ 16.6 · us = ut ถ้ามีแผ่นดักหยด หรือ 0.15 ut ถ้าไม่มี · Dv สมการ 16.7 · ปริมาตรที่กัก = อัตราน้ำ × เวลากัก · ความเร็วตกของหยด: Stewart & Arnold (2008) Eqs 3.6–3.7, pp. 110–112 กับความหนืดจาก Perry’s (2008) Table 2-305 · สมบัติไอน้ำอิ่มตัวจาก Menon (2005) Table 4.1(b) แปลงเป็น SI ผู้จัดทำประมาณ T และ v_f เชิงเส้นตาม ln p และ v_g เชิง log ตาม ln p'
    : 'Method of Towler & Sinnott (2022) §16.3.1–16.3.2 and Ex 16.2, pp. 601–602: ut Eq. 16.6 · us = ut with a demister pad, 0.15 ut without · Dv Eq. 16.7 · hold-up volume = liquid rate × hold-up time · falling speed of drops: Stewart & Arnold (2008) Eqs 3.6–3.7, pp. 110–112, with the viscosity of Perry’s (2008) Table 2-305 · saturated-steam properties from Menon (2005) Table 4.1(b), converted to SI; the author interpolates T and v_f linearly in ln p and v_g log-linearly in ln p'}</div>`);
  function upd() {
    const h = M.live(P), s = h.s, pts = { off: [], on: [] };
    for (let st = 500; st <= 6000; st += 250) { pts.off.push([st, M.live({ ...P, steam: st, demister: false }).Dneed]); pts.on.push([st, M.live({ ...P, steam: st, demister: true }).Dneed]); }
    api.drawChart(cv, { x: [500, 6300], y: [0, Math.max(2.5, ...pts.off.map(v => v[1])) * 1.05], xLabel: th ? 'อัตราไอน้ำ, kg/h' : 'Steam rate, kg/h', yLabel: th ? 'Dv ที่ต้องการ, m' : 'Dv needed, m',
      series: [{ pts: pts.off, color: '#b91c1c', label: th ? 'ไม่มีแผ่น' : 'no pad' }, { pts: pts.on, color: '#2563eb', label: th ? 'มีแผ่น' : 'with pad' }, { pts: [[500, h.D], [6000, h.D]], color: '#6b7280', label: (th ? 'วาด ' : 'drawn ') + h.D + ' m', dash: [5, 4] }],
      points: [{ x: P.steam, y: h.Dneed, color: '#111827', label: th ? 'จุดนี้' : 'this case', dy: P.demister ? -15 : 14, dx: P.demister ? 7 : -48 }] });
    const ok = (b, t) => `<span class="eq-badge ${b ? 'b-ok' : 'b-bad'}">${t}</span>`;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'อุณหภูมิอิ่มตัว · ρL · ρv' : 'Saturation T · ρL · ρv'}</td><td>${h.st.TC.toFixed(1)} °C · ${h.st.rhoL.toFixed(1)} · ${h.st.rhoV.toFixed(3)} kg/m³</td></tr>
      <tr><td>ut (Eq. 16.6) · us</td><td>${s.u_t.toFixed(3)} · ${s.us.toFixed(3)} m/s</td></tr>
      <tr><td>${th ? 'อัตราไอเชิงปริมาตร' : 'Vapour volumetric flow'}</td><td>${s.Vv.toFixed(3)} m³/s</td></tr>
      <tr><td>${th ? 'Dv ที่ต้องการ / D ที่วาด' : 'Dv needed / D drawn'}</td><td>${h.Dneed.toFixed(2)} / ${h.D.toFixed(2)} m ${ok(h.ok.D, h.ok.D ? 'OK' : (th ? 'ถังเล็กเกินไป' : 'too small'))}</td></tr>
      <tr><td>${th ? 'ความเร็วไอในถังที่วาด / us' : 'Vapour velocity in the drawn vessel / us'}</td><td>${h.usDrawn.toFixed(3)} / ${s.us.toFixed(3)} m/s ${ok(h.ok.vel, h.ok.vel ? 'OK' : (th ? 'เกินค่าที่ยอมให้' : 'over the limit'))}</td></tr>
      <tr><td>${th ? 'ปริมาตรที่กัก · ความลึกในถังนี้' : 'Hold-up volume · depth in this vessel'}</td><td>${s.Vhold.toFixed(3)} m³ · ${s.hL.toFixed(3)} m ${isSlim() ? '' : ok(h.ok.hL, h.ok.hL ? (th ? '≤ 0.3 m ที่เผื่อไว้' : '≤ the 0.3 m allowed') : (th ? 'เกิน 0.3 m ที่เผื่อไว้' : 'above the 0.3 m allowed'))}</td></tr>
      <tr><td>${th ? 'หยดเล็กที่สุดที่ตกสวนไอได้ในถังที่วาด' : 'Smallest drop that falls against the vapour in the vessel drawn'}</td><td>${(h.dcut * 1e6).toFixed(0)} µm</td></tr>
      <tr><td>${th ? 'ความเร็วตกของหยด 140 µm (ขนาดที่ Stewart ใช้ออกแบบ)' : 'Falling speed of a 140 µm drop (Stewart’s design size)'}</td><td>${h.v140.toFixed(3)} m/s ${ok(h.v140 >= h.usDrawn, h.v140 >= h.usDrawn ? (th ? 'ตกได้' : 'falls') : P.demister ? (th ? 'ถูกพาขึ้นไปถึงแผ่น' : 'carried up to the pad') : (th ? 'ถูกพาออก' : 'carried out'))}</td></tr></table>
      ${P.demister && !h.ok.padMin ? `<div class="eq-warnline">${th ? 'ไอช้ากว่า 30 % ของความเร็วออกแบบ แผ่นดักหยดจะเก็บหยดได้ไม่ดี (Stewart & Arnold, 2008, p. 98)' : 'The vapour is slower than 30 % of the design velocity, so the pad collects poorly (Stewart & Arnold, 2008, p. 98)'}</div>` : ''}
      ${h.st.out ? `<div class="eq-warnline">${th ? 'ความดันอยู่นอกช่วง 15–300 psia ของตารางที่ใช้ ใช้ค่าที่ขอบตาราง' : 'Pressure outside the 15–300 psia rows used; the edge row is used'}</div>` : ''}
      ${P.from ? `<div class="eq-warnline">${th ? 'แท็บนี้คิดที่ระดับปกติ 0.3 m เสมอ จึงไม่แสดงกรณีวาล์วค้าง ดูกรณีนั้นใน What if' : 'This tab always works at the normal level of 0.3 m, so it does not show a stuck valve; see What if for that case'}</div>` : ''}
      ${isSlim() && h.v140 < h.usDrawn ? `<div class="eq-warnline">${th ? 'หยด 140 µm ถูกพาขึ้นไปถึงแผ่น ตามเกณฑ์ของ Stewart (2008, pp. 71, 112) แผ่นอาจท่วมด้วยน้ำ' : 'Drops of 140 µm are carried up to the pad; by Stewart’s rule (2008, pp. 71, 112) the pad may flood.'}</div>` : ''}
      ${P.demister && !isSlim() ? `<div class="eq-warnline">${th ? 'ใส่แผ่นดักหยดแล้ว ซึ่ง Ex 16.2 ไม่มี ภาพแสดงแผ่นในที่ที่เผื่อไว้' : 'Pad fitted, unlike Ex 16.2; the picture shows it in the space left for it'}</div>` : ''}
      <div class="eq-src">${th ? (isSlim() ? 'ถัง 0.5 m วาดน้ำลึก 0.92 m คงที่ ' : 'ถัง 1.25 m วาดตาม Ex 16.2 โดยน้ำอยู่ที่ระดับออกแบบ 0.3 m เกจอ่านความดันสัมบูรณ์ลบ 1 bar วงแหวนสีแดงคือความลึกที่เวลากักต้องการ ') + 'หยดสีน้ำเงินตก หยดสีแดงถูกไอพาขึ้น เกณฑ์ของ Towler มีส่วนเผื่อสำหรับช่วงที่ไอมามาก จึงเข้มกว่าเกณฑ์หยด 140 µm ของ Stewart ซึ่งใช้กับถังแยกน้ำมันที่มีตัวดักหยดต่อท้าย' : (isSlim() ? 'The 0.5 m vessel is always drawn with 0.92 m of water. ' : 'The 1.25 m vessel is drawn as in Ex 16.2 with the water at its design level of 0.3 m. The gauge reads the absolute pressure less 1 bar. The red ring marks the depth that the hold-up time needs. ') + 'Blue drops fall, red ones are carried up. Towler’s limit includes a margin for surges, so it is stricter than Stewart’s 140 µm rule, which is for oil-field separators with a mist extractor after the settling space'}</div>`;
    LIVE.perf = { P: P.P, v: { ...speeds(h), pad: P.demister, slim: isSlim(), id: 'perf' }, pad: P.demister, ring: Math.min(Math.max(h.hL, 0.02), YIN - TL0 - 0.1) };
    api.setFlowRate(Math.max(0.3, P.steam / E.steam));
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = { v: { ...speeds(LIVE0), pad: false, id: 'perf' }, pad: false, ring: null, P: E.P }; api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่คำนวณเทียบกับคำตอบที่พิมพ์ใน Ex 16.2 (Towler & Sinnott, 2022, p. 602) เกณฑ์ 0.5 % เพราะทุกค่ามาจากสูตร และไม่ได้ปรับค่าใดให้ผ่าน ข้อ S8–S10 เทียบตารางของ Menon ที่ 4 bar กับค่าที่หนังสือใช้ ข้อ D1–D3 เทียบการหาความเร็วตกของหยดกับ Ex 3.1 ของ Stewart & Arnold (2008, p. 126)' : 'Values computed here against the Ex 16.2 answers (Towler & Sinnott 2022, p. 602). Tolerance 0.5 %, since every value comes from a formula; nothing was tuned to pass. S8–S10 compare the Menon table at 4 bar with the values the book uses. D1–D3 check the falling speed of a drop against Ex 3.1 of Stewart & Arnold (2008, p. 126).'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = { v: { ...speeds(LIVE0), pad: false, id: 'perf' }, pad: false, ring: null, P: E.P }; api.setFlowRate(1);
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${typeof r.range === 'string' ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- scene state ----------
const FV = [0.35, 0.12, 1], near = (p, d, dir = FV) => [p, d, dir];
const FOCUS = [near([0.2, 1.5, 0], 4.6), near([0, 2.75, 0], 9.6, [0.7, 0.2, 1]), near([0, 2.75, 0], 9.6, [0.7, 0.16, 1]), near([0, 2.75, 0], 9.6, [-0.75, 0.22, 1]), near([0, 2.75, 0], 9.6, [-0.75, 0.18, 1]), near([0.4, 2.0, 0.7], 5.6, [0.75, 0.35, 1]), near([0.1, 2.3, 0], 5.0, [0.4, 0.2, 1]), near([0.4, 2.0, 0.7], 5.6, [0.75, 0.35, 1]),
  near([0, 2.2, 0], 2.9, [0.05, 0.12, 1]), near([0.15, 1.35, 0], 2.7, [0.1, 0.35, 1]), near([0, 2.75, 0], 9.6, [0.7, 0.18, 1]), near([0, 2.75, 0], 9.6, [0.7, 0.18, 1])];
const PF = { inlet: near([MX + 0.1, YIN - 0.1, 0], 2.3, [0.2, 0.1, 1]), impinge: near([0.35, YIN, 0], 2.2, [-0.45, 0.15, 1]), vortex: near([0, YVB, 0], 1.7, [0.2, 0.45, 1]), demister: near([0, YPAD, 0], 3.0, [0.2, 0.25, 1]), liquid: near([0, 1.45, 0], 3.0), level: near([R + 0.2, 1.7, 0], 2.1, [0.6, 0.1, 1]), mhCover: near([0.1, YMH, R], 3.0, [0.7, 0.25, 1]),
  relief: near([0.35, TL1 + 0.75, 0], 2.8, [0.3, 0.2, 1]), vent: near([0, TL1 + 0.75, -0.3], 2.8, [0.9, 0.25, 0.5]), gauge: near([R + 0.25, YG + 0.1, 0], 1.6, [0.3, 0.1, 1]), lcv: near([0, YB + 0.05, 1.6], 2.2, [0.9, 0.3, 0.6]), drain: near([0, 0.6, 0.9], 2.6, [1, 0.25, 0.5]), blinds: near([-0.3, 2.9, 0], 7.6, [-0.7, 0.2, 1]), air: near([0.5, 1.7, 0.7], 5.4, [0.75, 0.3, 1]) };
const INNER = ['inlet', 'impinge', 'vortex', 'demister', 'liquid'];
// faults: [focus, level, drop picture]
const FF = { carry: [near([0, 2.6, 0], 5.6, [0.1, 0.08, 1]), E.hLbook, 's35'], high: [near([0.1, 2.2, 0], 5.0, [0.15, 0.08, 1]), 0.667, 'lh'], blowby: [near([0.1, 1.6, 0.2], 4.6, [0.45, 0.15, 1]), -HD, 'll'], vortex: [near([0, 1.25, 0], 2.3, [0.1, 0.3, 1]), 0.13, null], erosion: [near([0.1, YIN, 0], 2.7, [-0.4, 0.12, 1]), E.hLbook, null], pad: [near([0, YPAD - 0.1, 0], 3.4, [0.15, -0.12, 1]), E.hLbook, 'v0'], levelread: [near([0.35, 1.75, 0], 3.2, [0.4, 0.08, 1]), 0.55, null] };
let home = null, fly = null, cutWas = null, shown = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone(), k = api.camera.aspect < 0.9 ? 1.45 : 1.12;
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1] * k) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { LIVE.step = i; if (i >= 0) { focusOn(api, FOCUS[i], false); LIVE.ts = 0; if (!LIVE.inField) { LIVE.level = i ? STATE[i - 1].lv : E.hLbook; LIVE.press = i ? STATE[i - 1].p : PG; } LIVE.inField = true; } }
function viewState(api, key, cut, f) {                                 // key: what is on show; cut: true, false or null (leave as it was); f: close-up, null for the whole vessel, undefined to keep the camera
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = cut === null ? cutWas : cut; if (api.S.cut !== want) api.ui.setCut(want); if (f !== undefined) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0 !== 'whatif') LIVE.refit = key0.startsWith('field') ? 1.2 : 0.05; } else focusOn(api, null, true); }
}
const REAL = parts.map(q => q.id).filter(k => k !== 'slim');
function solo(api, on) { if (LIVE.solo === on) return; LIVE.solo = on; REAL.forEach(k => { api.parts.get(k).obj.visible = !on; }); api.parts.get('slim').obj.visible = on; }
// drops, steam and bubbles: small spheres placed on every frame
const SZ = [30, 50, 70, 90, 120, 160, 220, 350, 600], ND = 162, NC = 30, NS = 70, frac = x => x - Math.floor(x), rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
const BIG = { R, LL: TL0 + E.hLbook, YIN, YPAD, TL1, HD, MY, mx: MX, rin: RIN }, SLIM = { R: SL.R, LL: SL.LL, YIN: SL.YIN, YPAD: SL.YPAD, TL1: SL.TL1, HD: SL.HD, MY: SL.MY, mx: SL.mx, rin: SL.rin };
const spots = g => Array.from({ length: ND }, (_, i) => { for (let k = 0; k < 30; k++) { const r = g.R * (0.08 + 0.84 * Math.sqrt(rnd(i, k * 3 + 1))), a = Math.PI + Math.PI * rnd(i, k * 3 + 2), x = r * Math.cos(a), z = r * Math.sin(a) - 0.015; if (z < -0.015 && Math.hypot(x, z) < g.R - 0.03 && !(x < g.mx + g.rin + 0.04 && z > -g.rin - 0.03)) return [x, z]; } return [g.R * 0.4, -g.R * 0.4]; });
function extras(api) {
  const T3 = api.THREE, mk = (c, n, o = 1) => { const q = new T3.InstancedMesh(new T3.SphereGeometry(1, 10, 8), new T3.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o }), n); q.frustumCulled = false; q.visible = false; api.scene.add(q); return q; };
  LIVE.down = mk(0x1d4ed8, ND); LIVE.up = mk(0xdc2626, ND); LIVE.coal = mk(0x1e3a8a, NC); LIVE.steam = mk(0xf59e0b, NS); LIVE.bub = mk(0xffffff, 40, 0.85); BIG.sp = spots(BIG); SLIM.sp = spots(SLIM);
}
function dropAt(i, t, v, g, lev) {                                     // v: velocities of the case; returns [x, y, z, radius, rising]
  const d = SZ[i % 9], vf = v.fall(d * 1e-6) - v.V, up = vf < 0, [x, z] = g.sp[i], w = Math.max(0.03, Math.abs(vf)), hi = v.pad ? g.YPAD : g.TL1 + g.HD + 0.18, lo = TL0 + Math.max(lev, -g.HD * 0.5), y0 = lo + 0.06 + rnd(i, 91) * (g.YIN + 0.55 - lo), thro = up && v.pad && v.slow && i % 3 === 0, top = thro ? g.TL1 + g.HD + 0.18 : hi;
  const L = up ? top - y0 : y0 - lo, per = Math.min(13, L / w), u = frac(t / per + rnd(i, 57)), y = up ? y0 + L * u : y0 - L * u, r = 0.0065 + 0.0135 * Math.sqrt((d - 30) / 570);
  const c = y > g.TL1 ? Math.max(0, 1 - (y - g.TL1) / g.HD) ** 0.7 : 1, s = Math.max(0.09 / g.R * c < 0.1 ? 0.12 : 0.12, c); return [x * s, y, Math.min(-0.012, z * s), r, up];
}
function onFrame(api, dt) {
  if (!LIVE.down) extras(api);
  const S = api.S, T3 = api.THREE, field = S.mode === 'field', wi = S.mode === 'whatif' && S.view ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, F = fault ? FF[fault] : null, perf = S.mode === 'perf' ? LIVE.perf : null, s = field ? Math.max(0, LIVE.step) : -1, st = field ? STATE[s] : null, out = S.explode > 0.03;
  if (!field) LIVE.inField = false; LIVE.t += dt; LIVE.ts = (LIVE.ts || 0) + dt;
  if (S.mode === 'quiz' && S.explodeTarget) api.ui.setExplode(0);
  const qp = S.mode === 'quiz' ? S.quizOrder[S.quizIdx]?.part : null, sel = qp || (S.mode === 'view' && !S.explodeTarget ? S.selected : null), lone = S.mode === 'view' && S.selected === 'slim' && !S.explodeTarget;
  if (S.mode === 'whatif' && !wi) viewState(api, 'whatif', true); else if (wi) viewState(api, 'whatif', true); else if (F) viewState(api, 'f' + fault, true, F[0]); else if (field) viewState(api, 'field' + (st.cut ? 'c' : ''), st.cut); else if (lone) viewState(api, 'slim', true, near([0, 2.6, 0], 7)); else if (sel && PF[sel]) viewState(api, 's' + sel, INNER.includes(sel) ? true : null, PF[sel]); else if (perf) viewState(api, 'perf', true, null); else viewState(api, null);
  if (fly) { const k = Math.min(1, dt * 6); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1.2) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (S.mode !== 'view' || S.selected || S.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (LIVE.sun && LIVE.sun.castShadow === !!F) LIVE.sun.castShadow = !F;                       // no shadows of faded parts in the faults
  const slim = !!(wi && wi.slim) || !!(perf && perf.v.slim) || lone; if (perf && slim && S.flow) api.ui.setFlow(false); solo(api, slim);
  // state of the plant
  const V = st ? { ...st } : { v: { in: 1, out: 1, liq: 1 }, vent: 0, drain: 0, bl: 0, mh: 0, air: 0, lv: F ? F[1] : wi ? wi.level : E.hLbook, p: wi ? wi.P - 1 : perf ? perf.P - 1 : PG }, ts = LIVE.ts;
  if (field && s === 11 && ts < 5) { V.vent = V.drain = 1; V.v = { in: 1, out: 0, liq: 0 }; V.lv = -HD; V.p = 0.1; }
  if (field) {                                                                                 // step 3: the pressure goes first, then the water
    LIVE.press += Math.sign(V.p - LIVE.press) * Math.min(Math.abs(V.p - LIVE.press), dt * 1.2); if (s === 2 && LIVE.press > 0.02) { V.lv = 0.11; V.drain = 0; }
    LIVE.level += Math.sign(V.lv - LIVE.level) * Math.min(Math.abs(V.lv - LIVE.level), dt * 0.25);
  } else { LIVE.press = V.p; LIVE.level = V.lv; }
  if (!slim) {
    const lv = LIVE.level, vis = !out && lv > -HD + 0.02; LIVE.pool.visible = vis;
    if (vis && Math.abs(lv - LIVE.poolH) > 1e-3) { const C = LIVE.geo ??= new Map(), k = lv.toFixed(2); if (!C.has(k)) C.set(k, liquidGeo(T3, +k, R - 0.004, HD)); if (!LIVE.geo0) LIVE.geo0 = LIVE.pool.geometry; LIVE.pool.geometry = C.get(k); LIVE.poolH = lv; }
    const g = Math.max(0.002, Math.min(YLC[1] - YLC[0], (fault === 'levelread' ? E.hLbook : lv) + TL0 - YLC[0])); LIVE.gl.scale.y = g; LIVE.gl.visible = g > 0.003;
    LIVE.nd.rotation.z = 2.35 - (LIVE.press + 1) / 21 * 4.7;
    for (const k of ['in', 'out', 'liq']) LIVE.stem[k].position.y = V.v[k] ? 0.06 : 0;
    const ax = (o, on) => { o.rotation.z = on ? Math.PI / 2 : 0; }; ax(LIVE.lev.vent, V.vent); ax(LIVE.lev.drain, V.drain); ['bin', 'bout', 'bliq'].forEach(k => ax(LIVE.lev[k], V.bl));
    const a = V.mh ? 1.95 : 0; LIVE.mhA = field ? LIVE.mhA + (a - LIVE.mhA) * Math.min(1, dt * 3) : 0; LIVE.mh.rotation.y = LIVE.mhA;
    api.parts.get('air').obj.visible = field ? !!V.air : sel === 'air' || (out && S.selected === 'air');
    const pad = wi ? wi.pad : perf ? perf.pad : fault ? fault === 'pad' : !field && (sel === 'demister' || out); api.parts.get('demister').obj.visible = !!pad; LIVE.torn.visible = fault === 'pad'; LIVE.pad.visible = fault !== 'pad';
    LIVE.worn.visible = fault === 'erosion'; LIVE.vb.visible = fault !== 'vortex'; LIVE.funnel.visible = fault === 'vortex'; LIVE.funnel.rotation.y = LIVE.t * 5; LIVE.mark.visible = !!perf && perf.ring != null; if (perf && perf.ring != null) LIVE.mark.position.y = TL0 + perf.ring;
  }
  // drops
  const inside = !sel || ['shell', 'liquid', 'inlet', 'demister', 'slim'].includes(sel), id = wi ? wi.id : F ? F[2] : (S.flow || perf) && S.cut && !field && !out && inside && S.mode !== 'quiz' ? 'base' : lone ? 'v5' : null, on = !!id, v = !on ? null : wi ?? (F ? WI.solve(id).perf : perf ? perf.v : WI.solve(lone ? 'v5' : 's2').perf), g = slim ? SLIM : BIG, t = wi ? (S.viewAng ?? 0) / 6 : LIVE.t;
  const m = LIVE.m ??= new T3.Matrix4(), put = (o, on_, n, fn) => { o.visible = !!on_; if (!on_) return; for (let i = 0; i < n; i++) { const p = fn(i), k = p ? p[3] : 0; m.makeScale(k, k, k); m.setPosition(p ? p[0] : 0, p ? p[1] : -9, p ? p[2] : 0); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  const w = on && { V: v.V, fall: v.fall, pad: (v.pad || fault === 'pad'), slow: (v.pad && v.V < 0.3) || fault === 'pad' }, lev = slim ? SL.hL : LIVE.level, wet = id === 'lh';
  const P_ = on ? Array.from({ length: ND }, (_, i) => dropAt(i, t, wet && i % 9 > 3 && i % 2 ? { ...w, fall: () => 0 } : w, g, lev)) : [];   // inlet under water: more fine drops are thrown up
  put(LIVE.down, on, ND, i => P_[i][4] ? null : P_[i]); put(LIVE.up, on, ND, i => P_[i][4] ? P_[i] : null);
  put(LIVE.coal, on && w.pad, NC, i => { const [x, z] = g.sp[i * 5], u = frac(t / 1.9 + rnd(i, 7)); return [x, g.YPAD - 0.02 - (g.YPAD - TL0 - lev) * u * (0.35 + 0.65 * u), z, 0.021]; });
  const blow = id === 'll', rise = slim;
  put(LIVE.steam, blow || rise, NS, i => { const u = frac(t * (blow ? 0.55 : 0.30) + i / NS), q = rnd(i, 5) * 2 - 1, z = -0.03 - 0.10 * rnd(i, 6); if (blow) { const a = Math.min(1, u / 0.75), x = MX * (1 - a) ** 1.5 + 0.10 * q * (1 - a); return [x, MY - 0.02 - (MY - (TL0 - HD)) * a - (u > 0.75 ? (u - 0.75) * 1.6 : 0), u > 0.75 ? 0 : z * (1 - a) - 0.012, 0.014]; } const y = SL.MY + (SL.TL1 + SL.HD + 0.3 - SL.MY) * u, c = Math.min(1, u * 8) * (y > SL.TL1 ? 0.35 : 1); return [SL.mx * (1 - c) + 0.19 * q * c, y, z * 1.4 * c - 0.01, 0.012]; });
  put(LIVE.bub, wet, 40, i => { const u = frac(t * 0.9 + i / 40), q = rnd(i, 8) * 2 - 1; return [MX + 0.05 + 0.22 * q * u, MY - 0.04 + (TL0 + lev - MY + 0.04) * u + 0.0, -0.03 - 0.12 * rnd(i, 9) * u, 0.013]; });
}
const whatIf = { ...WI, onFit(api) { ['shell', 'slim'].forEach(k => { api.parts.get(k).obj.visible = true; }); LIVE.solo = null; }, toPerf: id => { delete P.D; Object.assign(P, DEF, CASES[id]); P.from = id === 'lh' || id === 'll' ? id : null; P.tab = 'live'; } };
function onClose(api) { LIVE.perf = null; P.from = null; if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'vertical-separator', kicker: T('Equipment3D · ถังแยกก๊าซกับของเหลวแบบตั้ง', 'Equipment3D · Vertical gas–liquid separator'),
  title: T('Vertical Gas–Liquid Separator', 'Vertical Gas–Liquid Separator'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.2 (ไอน้ำ 2000 kg/h กับน้ำ 1000 kg/h ที่ 4 bar ถังกว้าง 1.25 m ไม่มีแผ่นดักหยด น้ำลึก 0.3 m) · ความสูงตามระยะใน Fig. 16.11', 'Teaching composite: sizes from Towler & Sinnott Ex 16.2 (2000 kg/h of steam and 1000 kg/h of water at 4 bar, 1.25 m vessel without a mist pad, 0.3 m of water) · heights from the distances of Fig. 16.11'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติของ Kister (1990) Sec. 10–11 ซึ่งเขียนสำหรับหอกลั่น 29 CFR 1910.146/.147 (ฉบับปี 2002) และ BP Hazards of Steam แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ ไม่ได้วาดบันได นั่งร้าน และอุปกรณ์ช่วยเหลือ ถังใกล้เคียงที่ใช้ท่อร่วมกันก็ไม่ได้วาด', 'The author arranged the order of the steps from the guidelines of Kister (1990) Sec. 10–11, written for distillation columns, 29 CFR 1910.146/.147 (2002 edition) and BP Hazards of Steam. None of them gives a numbered sequence; always follow the procedure of the site. Ladders, scaffolding and rescue gear are not drawn, nor is other equipment on the same lines.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.018, onStep, onFrame,
  init(api) { LIVE.S = api.S; LIVE.mhA = 0; readDrawn(api); api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.normalBias = 0.02; LIVE.sun = o; } }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[-XV.in, YIN + 0.46, 0.12, 'piping'], [-XV.out, YV + 0.46, 0.12, 'piping'], [0.16, YB + 0.34, XV.liq, 'piping']], lotoScale: 1.9,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.62, 0.2, 1.0], viewDist: 1.05,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: the diameter, the liquid depth and the absence of a mist pad come from Towler &amp; Sinnott Ex 16.2; the wall is their least practical thickness. The author arranged the heights from the distances of Fig. 16.11, with room left for a pad that Performance and What if can switch on. The width and position of the vortex breaker follow Kister. All nozzles, the inlet pipe, the impingement plate, the level instruments, the gauge, the relief valve, the vent, the drain, the manhole, the skirt, the valves and the blinds are visual. Not drawn: the pressure control valve, the high- and low-level switches, insulation, ladders and platforms. Kister writes about distillation columns; his advice on inlets, outlets, instruments, manholes and entry is applied to a separator by the author.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.3–16.3.2, pp. 600–602; Ex 16.2, p. 602; Eqs 16.6–16.7; Fig. 16.11, p. 601; p. 450 (least wall thickness); Table 7.2, p. 254, with pp. 252 and 255 (purchase cost).',
    'Stewart, M., &amp; Arnold, K. (2008). <i>Gas-liquid and liquid-liquid separators</i>. Gulf Professional Publishing. Ch. 3, pp. 65–127; Ex 3.1, p. 126.',
    'Menon, E. S. (2005). <i>Piping calculations manual</i>. McGraw-Hill. Table 4.1(b), pp. 210–211.',
    'Green, D. W., &amp; Perry, R. H. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Table 2-305, pp. 2-413 and 2-414 (viscosity of saturated steam).',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. pp. 84–85, 87, 90–91, 117, 124, 138, 165, 277, 282, 289; Sec. 10.3, pp. 258–262; Sec. 11.4, pp. 292–294.',
    'BP. (2004). <i>Hazards of steam</i>. BP Process Safety Series, pp. 11, 15, 17, 19, 28–29.',
    'American Petroleum Institute. (2001). <i>Inspection of pressure vessels (towers, drums, reactors, heat exchangers, and condensers)</i> (API RP 572, 2nd ed.). p. 26.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(4)–(6), p. 472; Appendix C, p. 481. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
    'Economics Studio (the instructor’s teaching workbook): record D223 of Seider, W. D., Lewin, D. R., Seader, J. D., Widagdo, S., Gani, R., &amp; Ng, K. M. (2016), <i>Product and process design principles</i> (4th ed.), ch. 16, and the demister-pad equation of Turton et al., Table A.1. The books themselves were not read.',
  ],
};
void [D, H, hy, XBL, ZDR, PADT, speeds, LIVE0];
