// Horizontal shell-side condenser — Equipment3D item 21 (A6)
// Thermal design from Towler & Sinnott (2022) Ex 19.7; component names after TEMA (2019) Table N-2.
// TEMA type AET chosen by the author. Tube positions, pass lanes, thicknesses, nozzles, supports, piping, valves, blinds, vent and relief are the author’s (visual).
import * as M from './model.js';
import * as G from './geom.js';
import { T, TW, E, DEF, BOOK, LIVE0, f1, num, LIVE, BRASS, FLOOD } from './shared.js';
import { parts } from './parts.js';
import { fieldSteps, faults, quiz, FCASE } from './field.js';
import { about, whatIf, proportions, CASES } from './about.js';

const { YS, RS, L, TS, XB, XV, XC, XT, XW, LN, ZV1, ZE, YTOP, TUBES, JOB, VALVES } = G;

// ---------- flow paths ----------
const VAP = 0xeab308, CON = 0x16a34a, WAT = 0x0ea5e9, GAS = 0x94a3b8, YB = YS - RS + 0.012, ZT = -0.0125, R1 = 0.3615, R2 = 0.1205, XH = L + TS;
const zig = (y, a) => [[XV, LN.vap.y, ZE + 0.1], [XV, LN.vap.y, ZV1], [XV, LN.vap.y, -0.12], [XV, LN.vap.y - 0.08, 0], [XV, YTOP + 0.12, 0], [XV, YS + 0.552, 0], [XV + 0.26 * a, YS + 0.545, -0.12], [XV + 0.30 * a, YS + 0.40, -0.30], [0.72, YS + y, -0.40], [XB[0], YS + y, -0.42], [1.25, YS + y, -0.36],
  [1.75, YS + y, 0.34], [XB[1], YS + y, 0.42], [2.35, YS + y, 0.36], [2.85, YS + y, -0.34], [XB[2], YS + y, -0.42], [3.5, YS + y, -0.36], [3.95, YS + y, 0.34], [XB[3], YS + y, 0.42], [4.55, YS + y * 0.6, 0.25]];
const drip = (x, z) => [[x, YS + 0.10, z], [x, YS - 0.30, z], [x + 0.05, YB, z * 0.3], ...XB.filter(b => b > x).map(b => [b, YB, 0]), [XC - 0.1, YB, 0], [XC, YB - 0.05, 0], [XC, LN.cond.y + 0.12, 0], [XC, LN.cond.y, -0.10], [XC, LN.cond.y, ZV1], [XC, LN.cond.y, ZE + 0.1]];
const PATHS = [
  { color: VAP, n: 60, pts: zig(0.26, 1) }, { color: VAP, n: 60, pts: zig(-0.20, -1) },
  { color: CON, n: 34, pts: drip(1.45, -0.25) }, { color: CON, n: 30, pts: drip(2.6, 0.22) }, { color: CON, n: 22, pts: drip(3.7, -0.2) },
  { color: GAS, n: 10, pts: [[4.5, YS + 0.30, 0.15], [XT, YS + 0.48, 0], [XT, YTOP + 0.05, 0], [XT, LN.vent.y - 0.03, 0], [XT, LN.vent.y, -0.08], [XT, LN.vent.y, ZV1], [XT, LN.vent.y, ZE + 0.1]] },
  { color: WAT, n: 170, pts: [[XW, LN.win.y, ZE + 0.1], [XW, LN.win.y, ZV1], [XW, LN.win.y, -0.10], [XW, LN.win.y + 0.10, 0], [XW, YS - RS - 0.05, 0], [XW, YS - 0.42, ZT], [-TS - 0.12, YS - R1, ZT], [-TS, YS - R1, ZT], [2.4, YS - R1, ZT], [XH, YS - R1, ZT], [XH + 0.13, YS - 0.24, ZT], [XH, YS - R2, ZT], [2.4, YS - R2, ZT], [-TS, YS - R2, ZT],
    [-TS - 0.30, YS, ZT], [-TS, YS + R2, ZT], [2.4, YS + R2, ZT], [XH, YS + R2, ZT], [XH + 0.13, YS + 0.24, ZT], [XH, YS + R1, ZT], [2.4, YS + R1, ZT], [-TS, YS + R1, ZT], [-TS - 0.12, YS + R1, ZT], [XW, YS + 0.42, ZT], [XW, YS + RS + 0.05, 0], [XW, LN.wout.y - 0.10, 0], [XW, LN.wout.y, -0.10], [XW, LN.wout.y, ZV1], [XW, LN.wout.y, ZE + 0.1]] },
];

// ---------- performance panel ----------
const LENS = [2.44, 3.66, 4.88, 6.10, 7.32], P = { ...DEF, tab: 'live' };
const fmt = v => Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : Math.abs(v) < 0.01 ? v.toExponential(3) : +v.toPrecision(4) + '';
const FIX = T('คงที่', 'fixed'), AU = T(' ช่วงเป็นของผู้จัดทำ', '; range by the author'), INPUTS = [
  { sym: T('อัตราไหลไอ', 'Vapour flow'), unit: 'kg/h', def: '45,000', range: '20,000–60,000', src: T(TW + 'p. 887' + AU.th, TW + 'p. 887' + AU.en) },
  { sym: T('อุณหภูมิน้ำหล่อเย็นเข้า', 'Cooling water inlet temperature'), unit: '°C', def: '30', range: '20–34', src: T(TW + 'p. 887' + AU.th, TW + 'p. 887' + AU.en) },
  { sym: T('อุณหภูมิน้ำที่เพิ่มขึ้น', 'Water temperature rise'), unit: '°C', def: '10', range: '5–10', src: T(TW + 'p. 887 (จำกัดไว้ที่ 10 °C)' + AU.th, TW + 'p. 887 (limited to 10 °C)' + AU.en) },
  { sym: T('ความยาวท่อ', 'Tube length'), unit: 'm', def: '4.88', range: '2.44 · 3.66 · 4.88 · 6.10 · 7.32', src: T(TW + 'p. 887 ค่าที่เลือกได้คือความยาวมาตรฐานใน p. 834', TW + 'p. 887; the choices are the preferred lengths of p. 834') },
  { sym: T('U ที่สมมติ', 'Assumed U'), unit: 'W/m²°C', def: '750', range: '700–1000', src: T(TW + 'p. 889 (รอบที่สอง) ช่วงตาม Table 19.1, p. 826 (ไออินทรีย์กับน้ำ)', TW + 'p. 889 (second trial); range from Table 19.1, p. 826 (organic vapours and water)') },
  { sym: T('สัมประสิทธิ์คราบ ทั้งสองฝั่ง', 'Fouling coefficient, both sides'), unit: 'W/m²°C', def: '6000', range: '2000–6000', src: T(TW + 'p. 889; Table 19.2, p. 829 ให้น้ำหอหล่อเย็น 3000–6000 และไออินทรีย์ 5000' + AU.th, TW + 'p. 889; Table 19.2, p. 829 gives 3000–6000 for tower cooling water and 5000 for organic vapours' + AU.en) },
  { sym: T('ส่วนของผู้จัดทำ: อัตราไหลน้ำจริง', 'Author’s part: actual water flow'), unit: 'kg/s', def: f1(BOOK.mw), range: '60–140', src: T('ค่าเริ่มต้นคือค่าของหนังสือ (p. 887)' + AU.th, 'The default is the book’s value (p. 887)' + AU.en) },
  { sym: T('ส่วนของผู้จัดทำ: ระดับของเหลวควบแน่นจากก้น shell', 'Author’s part: condensate level above the shell bottom'), unit: 'mm', def: '0', range: '0–500', src: T('โจทย์ไม่มีการ subcool (p. 887) ระดับเป็นของผู้จัดทำ', 'The example has no subcooling (p. 887); the level is the author’s') },
  { sym: T('ค่าคงที่: ความดัน · ไอเข้า · ควบแน่นหมด · มวลโมเลกุล', 'Fixed: pressure · vapour in · fully condensed · molecular weight'), unit: 'bar · °C · °C · –', def: '10 · 60 · 45 · 52', range: FIX, src: TW + 'p. 887' },
  { sym: T('ค่าคงที่: enthalpy ของไอ · ของเหลว', 'Fixed: enthalpy of vapour · liquid'), unit: 'kJ/kg', def: '596.5 · 247.0', range: FIX, src: T(TW + 'p. 887 หนังสือไม่ให้เส้นโค้งการควบแน่น อุณหภูมิและความดันของไอจึงไม่เป็นตัวเลื่อน', TW + 'p. 887; the book gives no condensing curve, so the vapour temperatures and pressure are not sliders') },
  { sym: T('ค่าคงที่: ท่อ 20/16.8 mm ระยะ 25 mm สี่เหลี่ยมจัตุรัส สี่ pass k<sub>w</sub> 50', 'Fixed: tubes 20/16.8 mm, 25 mm square pitch, four passes, k<sub>w</sub> 50'), unit: 'W/m°C', def: '–', range: FIX, src: TW + 'pp. 887, 889' },
  { sym: T('ค่าคงที่: ของเหลวควบแน่น μ · ρ · k', 'Fixed: condensate μ · ρ · k'), unit: 'mN s/m² · kg/m³ · W/m°C', def: '0.16 · 551 · 0.13', range: FIX, src: TW + 'p. 888' },
  { sym: T('ค่าคงที่: น้ำ ρ · μ · C<sub>p</sub>', 'Fixed: water ρ · μ · C<sub>p</sub>'), unit: 'kg/m³ · mN s/m² · kJ/kg°C', def: '993 · 0.6 · 4.18', range: FIX, src: T(TW + 'pp. 887, 888, 890 (หนังสือใช้ 0.6 ในบรรทัดคำนวณ Re)', TW + 'pp. 887, 888, 890 (the book uses 0.6 in its Re line)') },
  { sym: T('ค่าคงที่: baffle ระยะเท่า shell ตัด 45 % · ตัวคูณความดันลดฝั่ง shell', 'Fixed: baffle spacing equal to the shell, 45 % cut · shell-side pressure drop factor'), unit: '–', def: '0.5', range: FIX, src: TW + 'pp. 886, 889' },
  { sym: T('ค่าคงที่ ส่วนของผู้จัดทำ: ท่อที่ติดตั้ง · shell · สัมประสิทธิ์ของท่อที่จม', 'Fixed, author’s part: tubes installed · shell · coefficient of covered tubes'), unit: '– · mm · W/m²°C', def: '1,194 · 1,130 · 200', range: FIX, src: TW + 'pp. 883, 889' },
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'การควบแน่นและการถ่ายเทความร้อน (คำนวณสด)' : 'Condensing and heat transfer (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
const RES = { shell: [T('ฟิล์มควบแน่น', 'Condensing film'), '#16a34a'], foulS: [T('คราบฝั่ง shell', 'Fouling, shell side'), '#854d0e'], wall: [T('ผนังท่อ', 'Tube wall'), '#6b7280'], foulT: [T('คราบฝั่งน้ำ', 'Fouling, water side'), '#a16207'], tube: [T('ฟิล์มน้ำในท่อ', 'Water film in the tubes'), '#0ea5e9'] };
function liveTab(panel, api) {
  const th = api.lang === 'th';
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ตามโจทย์' : 'The example', DEF], [th ? 'น้ำอุ่น 34 °C' : 'Warm water, 34 °C', { ...DEF, t1: 34 }], [th ? 'น้ำเย็น 24 °C' : 'Cold water, 24 °C', { ...DEF, t1: 24 }], [th ? 'คราบมาก' : 'Fouled', { ...DEF, hd: 2500 }], [th ? 'ไม่มีคราบ' : 'No deposit', { ...DEF, hd: 1e9 }], [th ? 'ระดับ 200 mm' : 'Level 200 mm', { ...DEF, z: 0.20 }], [th ? 'น้ำน้อย 80 kg/s' : 'Low water, 80 kg/s', { ...DEF, mw2: 80 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (box_, a, b, k, lo, hi, s, f, u = 1) => ctl(box_, th ? a : b, Math.round(P[k] * u * 1e6) / 1e6, lo, hi, s, f, v => { P[k] = v / u; upd(); });
  add(c, 'อัตราไหลไอ', 'Vapour flow', 'm', 20000, 60000, 500, v => num(v) + ' kg/h');
  add(c, 'น้ำหล่อเย็นเข้า', 'Cooling water in', 't1', 20, 34, 0.5, v => v.toFixed(1) + ' °C');
  add(c, 'อุณหภูมิน้ำที่เพิ่มขึ้น', 'Water temperature rise', 'dtw', 5, 10, 0.5, v => v.toFixed(1) + ' °C');
  ctl(c, th ? 'ความยาวท่อ' : 'Tube length', Math.max(0, LENS.indexOf(P.L)), 0, 4, 1, i => LENS[i].toFixed(2) + ' m', i => { P.L = LENS[i]; upd(); });
  add(c, 'U ที่สมมติ', 'Assumed U', 'Ua', 700, 1000, 10, v => v + ' W/m²°C');
  add(c, 'สัมประสิทธิ์คราบ ทั้งสองฝั่ง', 'Fouling coefficient, both sides', 'hd', 2000, 6000, 100, v => v > 1e8 ? (th ? 'ไม่มีคราบ' : 'no deposit') : num(v) + ' W/m²°C');
  const out = document.createElement('div'), out2 = document.createElement('div'), c2 = document.createElement('div'), cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart'; c2.className = 'eq-ctl';
  panel.append(out); panel.insertAdjacentHTML('beforeend', `<h3>${th ? 'ส่วนที่ผู้จัดทำเพิ่ม: เครื่องที่สร้างแล้วควบแน่นได้เท่าไร' : 'Added by the author: what the finished unit can condense'}</h3>`); panel.append(c2, out2, cv, cv2);
  ctl(c2, th ? 'อัตราไหลน้ำจริง' : 'Actual water flow', Math.round((P.mw2 ?? BOOK.mw) * 10) / 10, 60, 140, 0.5, v => v.toFixed(1) + ' kg/s', v => { P.mw2 = v; upd(); });
  add(c2, 'ระดับของเหลวควบแน่น', 'Condensate level', 'z', 0, 500, 10, v => v + ' mm', 1000);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'ส่วนบนเดินตามขั้นของ Towler & Sinnott (2022) Ex 19.7: ภาระความร้อนและน้ำ (p. 887) F<sub>t</sub> ตามสมการ 19.8 (p. 843) จำนวนท่อจากพื้นที่ bundle ตามสมการ 19.3b (p. 837) ฟิล์มควบแน่นตามสมการ 19.29 (p. 877) น้ำในท่อตามสมการ 19.17 (p. 850) U ตามสมการ 19.2 ความดันลดในท่อตามสมการ 19.20 ซึ่งใช้ 2.5 velocity head ต่อ pass (p. 851) และความดันลดฝั่ง shell ตามวิธีของ Kern (pp. 852–857, 886) ค่าฟิล์มควบแน่นคิดตัวแก้จำนวนแถวท่อ N<sub>r</sub><sup>−1/6</sup> ตามที่ตัวอย่างทำ หนังสือเองระบุว่าสำหรับของเหลวควบแน่นที่มีความหนืดต่ำมักไม่คิดตัวแก้นี้ (p. 877) ซึ่งจะให้ค่าฟิล์มสูงกว่านี้ เราปัดจำนวนท่อขึ้นเป็นจำนวนเต็ม ส่วนล่างเป็นของผู้จัดทำ ซึ่งใช้สมการชุดเดียวกันกับเครื่องที่หนังสือได้ คือ 1,194 ท่อ ยาว 4.88 m แล้วหาอัตราไอที่เครื่องนี้ถ่ายเทได้พอดี ท่อที่จมมิดใต้ระดับของเหลวควบแน่นไม่นับเป็นพื้นที่ควบแน่น โดยยังใช้จำนวนแถวท่อเท่าเดิม และไม่คิดว่าท่อที่จมเป็นท่อของ pass ที่น้ำเย็นที่สุด เราจำกัดน้ำขาออกไม่ให้ถึง 45 °C และถ้าข้อจำกัดนี้เป็นตัวกำหนด แผงจะบอก ส่วนช่วง 60 ถึง 45 °C และสมบัติของสารคงที่ โมเดลไม่คิด subcooling และก๊าซไม่ควบแน่น'
    : 'The upper part follows the steps of Towler & Sinnott (2022) Ex 19.7: duty and water (p. 887), F<sub>t</sub> by Eq 19.8 (p. 843), number of tubes from the area, bundle by Eq 19.3b (p. 837), condensing film by Eq 19.29 (p. 877), water in the tubes by Eq 19.17 (p. 850), U by Eq 19.2, the tube-side pressure drop by Eq 19.20 with 2.5 velocity heads per pass (p. 851) and the shell-side pressure drop by Kern’s method (pp. 852–857, 886). The condensing film carries the tube-row correction N<sub>r</sub><sup>−1/6</sup>, as the example does; the book itself notes that for low-viscosity condensates this correction is generally ignored (p. 877), which would give a higher film coefficient. The number of tubes is rounded up to a whole tube. The lower part is the author’s: the same equations for the unit the book arrives at, 1,194 tubes of 4.88 m, solved for the vapour rate that it can just transfer. Tubes fully under the condensate level do not count as condensing area; the number of tube rows is kept, and the fact that the covered tubes are those of the coldest water pass is ignored. The water outlet is not allowed to reach 45 °C, and the panel says so when this limit sets the capacity. The 60 to 45 °C range and the properties are fixed; subcooling and noncondensables are not modelled'}</div>`);
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, fl = h.flags;
    const bars = Object.entries(h.share).map(([k, s]) => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px"><span style="flex:0 0 128px">${api.L(RES[k][0])}</span><span style="flex:1;background:rgba(127,127,127,.18);border-radius:4px;height:12px"><span style="display:block;height:12px;border-radius:4px;width:${(s * 100).toFixed(1)}%;background:${RES[k][1]}"></span></span><span style="flex:0 0 40px;text-align:right">${(s * 100).toFixed(0)} %</span></div>`).join('');
    out.innerHTML = `<table class="eq-kv">
      <tr><td><b>${th ? 'ภาระความร้อน' : 'Duty'}</b></td><td><b>${num(h.Q, 1)} kW</b></td></tr>
      <tr><td>${th ? 'น้ำหล่อเย็นที่ต้องใช้' : 'Cooling water needed'}</td><td>${h.mw.toFixed(1)} kg/s</td></tr>
      <tr><td>ΔT<sub>lm</sub> · F<sub>t</sub> · ΔT<sub>m</sub></td><td>${h.lm.toFixed(1)} °C · ${h.F.toFixed(3)} · ${h.dTm.toFixed(1)} °C</td></tr>
      <tr><td>${th ? 'พื้นที่ที่ต้องใช้' : 'Area needed'}</td><td>${num(h.A)} m²</td></tr>
      <tr><td><b>${th ? 'จำนวนท่อ' : 'Number of tubes'}</b></td><td><b>${num(h.N)}</b></td></tr>
      <tr><td>${th ? 'bundle · shell' : 'Bundle · shell'}</td><td>${num(h.Db * 1000)} · ${num(h.Ds * 1000)} mm</td></tr>
      <tr><td>${th ? 'สัมประสิทธิ์ฟิล์มควบแน่น' : 'Condensing coefficient'}</td><td>${num(h.hc)} W/m²°C</td></tr>
      <tr><td>${th ? 'ความเร็วน้ำ · สัมประสิทธิ์ในท่อ' : 'Water velocity · coefficient in the tubes'}</td><td>${h.ut.toFixed(2)} m/s · ${num(h.hi)} W/m²°C</td></tr>
      <tr><td><b>${th ? 'U ที่คำนวณได้ · เทียบกับที่สมมติ' : 'U calculated · against the assumed'}</b></td><td><b>${num(h.U)}</b> W/m²°C · ${h.ratio.toFixed(2)}</td></tr>
      <tr><td>${th ? 'ความดันลด shell · ท่อ' : 'Pressure drop, shell · tubes'}</td><td>${(h.dPs / 1000).toFixed(2)} · ${(h.dPt / 1000).toFixed(1)} kPa</td></tr></table>
      <h3>${th ? 'สัดส่วนความต้านทานความร้อน' : 'Share of the thermal resistance'}</h3>${bars}
      ${fl.short ? w(th ? 'U ที่คำนวณได้ต่ำกว่าที่สมมติ พื้นที่จึงไม่พอ ให้ลดค่า U ที่สมมติแล้วคำนวณใหม่' : 'The calculated U is below the assumed one, so the area is too small. Lower the assumed U and repeat.') : ''}
      ${fl.slow ? w(th ? 'ความเร็วน้ำต่ำกว่า 1.5 m/s คราบจับง่าย (p. 845)' : 'Water velocity is below 1.5 m/s: fouling is more likely (p. 845).') : ''}
      ${fl.fast ? w(th ? 'ความเร็วน้ำสูงกว่า 2.5 m/s เกินช่วงที่แนะนำ (p. 845)' : 'Water velocity is above 2.5 m/s, outside the recommended range (p. 845).') : ''}
      ${fl.ft ? w(th ? 'F<sub>t</sub> ต่ำกว่า 0.75 การจัดแบบหนึ่ง shell pass มักออกแบบให้ประหยัดไม่ได้ (p. 845)' : 'F<sub>t</sub> is below about 0.75: an economic design cannot normally be reached with one shell pass (p. 845).') : ''}
      ${fl.chart ? w(th ? 'ค่า Reynolds อยู่นอกช่วงของกราฟ เราจึงใช้ค่าที่ขอบกราฟคิดความดันลด' : 'A Reynolds number is outside the chart; the pressure drop uses the value at its edge.') : ''}
      <div class="eq-src">${th ? `เมื่อใช้ค่าตามโจทย์ หน้านี้ได้ ${num(LIVE0.N)} ท่อ ส่วนหนังสือได้ 1,194 ท่อ เพราะหนังสืออ่าน F<sub>t</sub> = 0.92 จากกราฟและปัด ΔT<sub>m</sub> เป็น 16 °C แต่หน้านี้ใช้สมการ 19.8 ซึ่งให้ ${LIVE0.F.toFixed(3)} และ ${LIVE0.dTm.toFixed(2)} °C ภาพสามมิติวาด 1,194 ท่อตามหนังสือ` : `With the example’s values this gives ${num(LIVE0.N)} tubes, where the book has 1,194: the book reads F<sub>t</sub> = 0.92 from the chart and rounds ΔT<sub>m</sub> to 16 °C, while this page uses Eq 19.8, which gives ${LIVE0.F.toFixed(3)} and ${LIVE0.dTm.toFixed(2)} °C. The 3D model shows the book’s 1,194 tubes.`}</div>`;
    const none = !(h.cap > 0);
    out2.innerHTML = `<table class="eq-kv">
      <tr><td><b>${th ? 'ควบแน่นได้' : 'Can condense'}</b></td><td><b>${num(h.cap)} kg/h</b> (${th ? 'งานตามโจทย์' : 'duty of the example'} ${num(E.m)})</td></tr>
      <tr><td>${th ? 'น้ำออก · ความเร็วในท่อ' : 'Water out · velocity in the tubes'}</td><td>${none ? '–' : h.t2c.toFixed(1) + ' °C'} · ${h.ut2.toFixed(2)} m/s</td></tr>
      <tr><td>${th ? 'U ขณะนั้น' : 'U then'}</td><td>${none ? '–' : num(h.Uc) + ' W/m²°C'}</td></tr>
      <tr><td>${th ? 'ท่อที่จมในของเหลวควบแน่น' : 'Tubes under the condensate'}</td><td>${num(h.Nf)} (${(h.f * 100).toFixed(1)} %)</td></tr>
      <tr><td>${th ? 'พื้นที่ควบแน่นที่เหลือ' : 'Condensing area left'}</td><td>${num(h.Ac, 1)} m²</td></tr></table>
      ${none ? w(th ? 'ไม่มีท่อเหลือให้ควบแน่น หรือทำงานไม่ได้ที่เงื่อนไขนี้' : 'No tube is left to condense on, or the unit cannot work at these conditions.') : ''}
      ${!none && fl.under ? w(th ? `ควบแน่นได้ไม่ถึงงานตามโจทย์ ขาดประมาณ ${((1 - h.over) * 100).toFixed(0)} %` : `It cannot do the duty of the example; about ${((1 - h.over) * 100).toFixed(0)} % is missing.`) : ''}
      ${!none && fl.tlim ? w(th ? 'ที่เงื่อนไขนี้ ตัวจำกัดคืออุณหภูมิน้ำขาออก ซึ่งโมเดลไม่ยอมให้ถึง 45 °C ไม่ใช่พื้นที่ถ่ายเทความร้อน' : 'Here the limit is the water outlet temperature, which the model does not allow to reach 45 °C, not the heat transfer area.') : ''}
      ${h.Nf > 0 ? w(th ? `ท่อ ${num(h.Nf)} ท่อจมอยู่ใต้ระดับ (สีน้ำเงินในภาพ) ถ่ายเทได้เพียงความร้อนสัมผัส ค่า U ของส่วนนี้ประมาณ ${num(h.Uf)} W/m²°C เมื่อใช้ 200 W/m²°C ฝั่งนอก (p. 883) ส่วนนี้ไม่นับในอัตราควบแน่น` : `${num(h.Nf)} tubes are under the level (blue in the picture) and transfer sensible heat only. Their U is about ${num(h.Uf)} W/m²°C with 200 W/m²°C outside (p. 883). They are not counted in the condensing rate.`) : ''}
      ${fl.slow2 ? w(th ? 'ความเร็วน้ำต่ำกว่า 1.5 m/s คราบจับง่าย (p. 845)' : 'Water velocity is below 1.5 m/s: fouling is more likely (p. 845).') : ''}
      ${fl.fast2 ? w(th ? 'ความเร็วน้ำสูงกว่า 2.5 m/s เกินช่วงที่แนะนำ (p. 845)' : 'Water velocity is above 2.5 m/s, outside the recommended range (p. 845).') : ''}`;
    const X = Array.from({ length: 29 }, (_, i) => 20 + i * 0.5), R = X.map(t => M.live({ ...P, t1: t }).cap / 1000), top = v => Math.ceil(v / 10) * 10;
    api.drawChart(cv, { x: [20, 34], y: [0, top(Math.max(...R, E.m / 1000 * 1.1))], xLabel: th ? 'อุณหภูมิน้ำหล่อเย็นเข้า, °C' : 'Cooling water inlet temperature, °C', yLabel: th ? 'ควบแน่นได้, t/h' : 'Condensing rate, t/h',
      series: [{ pts: X.map((t, i) => [t, R[i]]), color: '#16a34a', label: th ? 'ควบแน่นได้' : 'can condense' }, { pts: [[20, E.m / 1000], [34, E.m / 1000]], color: '#6b7280', label: th ? 'งานตามโจทย์' : 'duty of the example', dash: [5, 4] }], points: [{ x: P.t1, y: h.cap / 1000, color: '#111827', label: (h.cap / 1000).toFixed(1) }] });
    const Z = Array.from({ length: 51 }, (_, i) => i * 10), K = Z.map(z => M.live({ ...P, z: z / 1000 }));
    api.drawChart(cv2, { x: [0, 500], y: [0, top(Math.max(K[0].cap / 1000, E.m / 1000 * 1.1))], y2: [0, 100], xLabel: th ? 'ระดับของเหลวควบแน่น, mm' : 'Condensate level, mm', yLabel: th ? 'ควบแน่นได้, t/h' : 'Condensing rate, t/h', y2Label: '%',
      series: [{ pts: Z.map((z, i) => [z, K[i].cap / 1000]), color: '#16a34a', label: th ? 'ควบแน่นได้ (ซ้าย)' : 'can condense (left)' }, { pts: Z.map((z, i) => [z, K[i].f * 100]), color: '#2563eb', label: th ? 'ท่อที่จม (ขวา)' : 'tubes covered (right)', axis: 2 }], points: [{ x: P.z * 1000, y: h.cap / 1000, color: '#111827', label: (h.cap / 1000).toFixed(1) }] });
    LIVE.perf = { z: P.z, nf: h.Nf, dirt: P.hd < 3000 ? 2 : null, rate: Math.max(0.15, Math.min(1.5, h.cap / LIVE0.cap)) };
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<p>${th ? `ตารางนี้เทียบค่าที่หน้านี้คำนวณกับคำตอบของ Ex 19.7 (Towler & Sinnott 2022, pp. 887–890) ผ่าน ${ok} จาก ${tp.length} ข้อ เราใช้เกณฑ์ 0.5 % กับสูตร และ 2 % กับค่าที่อ่านจากกราฟหรือที่ตามมาจากค่านั้น ข้อที่มี b คำนวณซ้ำจากค่ากลางที่หนังสือพิมพ์ไว้ ข้อที่ไม่ผ่านแสดงเป็น FAIL พร้อมเหตุผล และเราไม่ได้ปรับค่าใดเพื่อให้ผ่าน ส่วนที่ผู้จัดทำเพิ่มไม่มีคำตอบในหนังสือให้เทียบ` : `Values computed here against the answers of Ex 19.7 (Towler & Sinnott 2022, pp. 887–890): ${ok} of ${tp.length} pass. Tolerance 0.5 % for formulas and 2 % for chart readings and for values that follow from one. Points with a b are recomputed from the book’s printed intermediate values. Points that miss are shown as FAIL with the reason; nothing was tuned to pass. The book has no answers for the author’s part.`}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', Lx = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${Lx(r.sym)} · ${Lx(r.unit)}<br><span class="eq-src">${Lx(r.src)}</span></td><td>${r.def} [${Lx(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
// camera close-ups: [target, distance, view direction, cutaway]; null = whole unit
const ALL = [[2.55, 1.45, -0.3], 11.2, [-0.45, 0.42, 1]], VV = [[1.9, 1.75, -1.1], 9.8, [-0.30, 0.55, -1]], RV = [[4.9, 1.75, 0.3], 4.4, [0.9, 0.25, 0.65]], FV = [[-0.5, 1.8, 0.2], 4.6, [-1, 0.2, 0.55]];
const FOCUS = [ALL, [[0.9, 2.2, -0.9], 8.4, [-0.55, 0.5, -1]], VV, VV, VV, VV, [[2.2, 1.0, 0.6], 14.8, [-0.12, 0.42, 1]], RV, [[4.95, YS + JOB[0], JOB[1]], 1.5, [1, 0.12, 0.3]], FV, [[2.7, 1.3, 0], 13.4, [-0.30, 0.40, 1]], ALL, ALL];
const FFOCUS = { inert: [[4.2, 1.85, 0], 4.8, [0.12, 0.18, 1], true], backup: [[3.0, 1.45, 0], 5.6, [0.10, 0.10, 1], true], foul: [[-0.4, 1.75, 0], 3.4, [-1, 0.12, 0.45], true], warm: [[-0.5, 1.75, 0], 5.6, [-0.7, 0.2, 1], true], lowflow: [[-0.5, 1.75, 0], 5.6, [-0.7, 0.2, 1], true], leak: [[2.3, 1.95, 0], 8.6, [0.05, 0.16, 1], true] };
let home = null, fly = null, cutWas = null, shown = null, flows = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i; }
function viewState(api, key, f, cam) {                                 // opens the cutaway where the subject is inside the shell and restores it afterwards
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = !!(f && f[3]); if (api.S.cut !== want) api.ui.setCut(want); if (cam) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 === 'field') LIVE.refit = 1.2; } else focusOn(api, null, true); }   // on exit the engine has framed the model already
}
function extras(api) {                                                 // water at the leaking tube, hydrocarbon in the cooling water
  const T3 = api.THREE, mk = (r, c, n, o) => { const q = new T3.InstancedMesh(new T3.SphereGeometry(r, 8, 6), new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false }), n); q.frustumCulled = false; q.renderOrder = 6; q.visible = false; api.scene.add(q); return q; };
  LIVE.jet = mk(0.007, 0x2563eb, 44, 0.9); LIVE.orange = mk(0.011, 0xf97316, 70, 0.95);
  const y = YS + JOB[0], z = JOB[1];
  LIVE.path = new T3.CatmullRomCurve3([[2.6, y, z], [3.6, y, z], [XH, y, z], [XH + 0.13, YS + 0.24, z], [XH, YS + R1, z], [2.4, YS + R1, z], [-TS, YS + R1, z], [-TS - 0.12, YS + R1, z * 0.6], [XW, YS + 0.42, 0], [XW, YS + RS + 0.05, 0], [XW, LN.wout.y - 0.10, 0], [XW, LN.wout.y, -0.10], [XW, LN.wout.y, ZV1]].map(p => new T3.Vector3(...p)), false, 'catmullrom', 0.2);
}
const between = (s, a, b) => s >= a && s <= b, NT = TUBES.length;
function paint(api, nf, brown) {                                              // the lowest nf tubes are under the condensate
  const key = nf + (brown ? 'd' : ''), dry = brown ? 0x8f6a35 : BRASS; if (LIVE.nf === key) return; LIVE.nf = key; const c = new api.THREE.Color(), o = LIVE.tubes;
  for (let i = 0; i < NT; i++) o.setColorAt(i, c.setHex(i < nf ? FLOOD : dry)); LIVE.two.forEach(o2 => o2.material.color.setHex(dry)); o.instanceColor.needsUpdate = true;
}
function onFrame(api, dt) {
  if (!LIVE.tagged) { const q = []; api.scene.traverse(o => { if (o.isSprite) q.push(o); }); if (q.length) { q.forEach(o => { o.material.depthTest = true; }); LIVE.tagged = true; } }   // lock tags behind the shell stay hidden
  const S = api.S, field = S.mode === 'field', wi = S.mode === 'whatif' && S.view, perf = S.mode === 'perf' ? LIVE.perf : wi ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, s = LIVE.step; if (!LIVE.jet) extras(api);
  const inner = S.mode === 'view' && !S.explodeTarget && ['tubes', 'baffles', 'ties', 'imp', 'liquid', 'fsheet', 'fcover', 'partition'].includes(S.selected);
  viewState(api, fault ? 'f' + fault : field ? 'field' : wi ? 'whatif' : perf ? 'perf' : inner ? 'inner' : null, fault ? FFOCUS[fault] : perf || inner ? [0, 0, 0, true] : null, !!fault);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (S.mode !== 'view' || S.selected || S.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }     // the parts are back: frame the whole unit again
  if (S.playing) LIVE.t += dt * S.speed; const t = wi ? (S.viewAng ?? 0) / 6 : LIVE.t, out = S.explode > 0.03, F = k => fault === k;
  // liquid: condensate in service, falling while it is drained, water during the leak test
  const water = field && (s === 7 || s === 8), z = F('backup') ? FCASE.backup : perf ? Math.max(perf.z, 0.03) : !field ? 0.03 : s <= 2 || s === 12 ? 0.03 : s === 3 ? 0.03 * (0.5 + 0.5 * Math.cos(t * 0.6)) : water ? 2 * RS - 0.004 : 0;
  if (Math.abs((LIVE.z ?? -1) - z) > 0.002) { LIVE.z = z; LIVE.setLevel(Math.max(z, 0.004)); } LIVE.liq.visible = !out && z > 0.005; LIVE.liq.material.color.setHex(water ? 0x2563eb : 0x16a34a);
  paint(api, F('backup') ? LIVE.nfB ??= M.live({ ...DEF, z: FCASE.backup }).Nf : perf ? perf.nf : 0, F('foul') || perf?.dirt === 2);
  LIVE.gas.visible = F('inert') && !out; const bore = F('foul') || perf?.dirt === 2 ? 0x8a5a2b : perf?.dirt === 1 ? 0x5a4530 : 0x1f2937; if (LIVE.bore !== bore) { LIVE.bore = bore; LIVE.endF.material.color.setHex(bore); }
  // job state in the field procedure
  const f = field, sel = S.mode === 'view' && S.selected === 'ring';
  LIVE.markF.visible = LIVE.markR.visible = f && between(s, 7, 8); LIVE.plugF.visible = LIVE.plugR.visible = f && s >= 8;
  LIVE.ring.visible = (f && between(s, 7, 9)) || sel; LIVE.lance.visible = (f && s === 9) || sel; if (LIVE.lance.visible) LIVE.lance.position.x = f ? 0.25 * Math.sin(t * 1.5) : 0;
  LIVE.bC.visible = LIVE.gC.visible = LIVE.bF.visible = LIVE.gF.visible = !(f && between(s, 6, 9)); LIVE.bR.visible = LIVE.gR.visible = !(f && between(s, 6, 10));
  Object.keys(LIVE.blinds).forEach(k => { const bl = f && between(s, 5, k === 'rel' ? 10 : 11); LIVE.blinds[k].position.x = bl ? -G.blindStep(k) : 0; });
  const H = { nShell: f && (s === 4 || s === 11), dCond: f && (between(s, 3, 5) || s === 11), wCond: f && (s === 7 || s === 8), dTop: f && between(s, 3, 4), dRel: f && between(s, 5, 10), dVent: f && between(s, 5, 11), dBot: f && between(s, 3, 5), wBot: f && s === 10 }; for (const k in H) LIVE.hose[k].visible = H[k];
  const bled = k => f && k !== 'b_rel' && k !== 'b_vent' && between(s, 2, 11); for (const k in LIVE.bleed) LIVE.bleed[k].visible = bled(k);
  const hosed = k => Object.keys(H).some(q => H[q] && LIVE.hoseOf[q] === k);
  for (const k in LIVE.caps) LIVE.caps[k].visible = !(hosed(k) || (k === 'b_vap' || k === 'b_cond' ? bled(k) : k === 'chTop' ? f && between(s, 6, 10) : k === 'chBot' ? f && between(s, 3, 10) : k === 'shellTop' || k === 'condLow' ? f && between(s, 6, 10) : false));
  // moving spheres
  const m = LIVE.m ??= new api.THREE.Matrix4(), put = (o, n, fn) => { if (!o.visible) return; for (let i = 0; i < n; i++) { const p = fn(i); m.makeScale(p[3] ?? 1, p[3] ?? 1, p[3] ?? 1); m.setPosition(p[0], p[1], p[2]); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  LIVE.jet.visible = f && s === 7; put(LIVE.jet, 44, i => { const v = i % 2 ? 1 : -1, u = (t * 1.1 + i / 44) % 1, x = v > 0 ? XH + 0.01 + u * 0.22 : -TS - 0.01 - u * 0.22; return [x, YS + JOB[0] - 0.9 * u * u, JOB[1] + 0.004 * Math.sin(i * 7)]; });
  LIVE.orange.visible = F('leak'); put(LIVE.orange, 70, i => { const p = LIVE.path.getPointAt((t * 0.07 + i / 70) % 1); return [p.x, p.y + 0.004 * Math.sin(i * 5), p.z + 0.004 * Math.cos(i * 3)]; });
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  const fl = !out && (field ? s === 0 || s === 12 : !fault || F('warm') || F('lowflow') || F('leak')); flows.forEach(o => { o.visible = fl; });
  const rate = perf ? perf.rate : F('lowflow') ? 0.55 : 1; if (LIVE.rate !== rate) { LIVE.rate = rate; api.setFlowRate(rate); }
}
function onClose(api) { LIVE.perf = null; LIVE.rate = 1; if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'shell-side-condenser', kicker: T('Equipment3D · เครื่องควบแน่นแบบ shell and tube', 'Equipment3D · Shell and tube condenser'),
  title: T('Shell-Side Condenser (Horizontal)', 'Shell-Side Condenser (Horizontal)'),
  subtitle: T('โมเดลเชิงสอน: งาน ท่อ และขนาด shell ตาม Towler & Sinnott Ex 19.7 (ควบแน่นไอไฮโดรคาร์บอนเบา 45,000 kg/h ที่ 10 bar ด้วยน้ำหล่อเย็น 30 °C มีท่อ 1,194 ท่อและน้ำไหลสี่ pass) · ชื่อชิ้นส่วนตาม TEMA แบบ AET', 'Teaching composite: duty, tubes and shell size from Towler & Sinnott Ex 19.7 (45,000 kg/h of light hydrocarbon vapour condensed at 10 bar with cooling water at 30 °C, 1,194 tubes, four passes) · parts named after TEMA, type AET'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำ การหยุดและเริ่มเดินเครื่อง การเปิดเครื่อง การหารอยรั่วด้วย test ring การล้าง ปะเก็น และการขันสลักตาม TEMA (2019) ส่วนที่ 4 การอุดท่อเสริมด้วย EPRI (2002) ซึ่งเขียนสำหรับเครื่องอุ่นน้ำป้อนในโรงไฟฟ้า งาน blind และไล่ก๊าซตาม Kister (1990) ซึ่งเขียนสำหรับหอกลั่น ทั้งสองเล่มใช้ที่นี่โดยอนุโลม การตัดพลังงานตาม 29 CFR 1910.147 แหล่งอ้างอิงไม่ให้ค่าแรงบิด ชนิดปลั๊ก หรือความดันทดสอบของเครื่องนี้ จึงไม่ระบุ ในภาพไม่ได้วาดสายดิน เครื่องช่วยหายใจ เครน สามทาง ตัวปรับความดัน วาล์วกันกลับและวาล์วปิดของท่ออ่อน ถังระบบปิด ปั๊มทดสอบ ใบอนุญาตและป้ายของ blind วาล์วของมาตรวัดความดัน และแหล่งไนโตรเจนกับน้ำทดสอบพร้อมตัวล็อก ท่ออ่อนในภาพสิ้นสุดที่พื้น ส่วนขั้นที่ 12 วาดสภาพเมื่อท่อหลังวาล์วนิรภัยกลับมาใช้งานและจุดถ่ายของท่อนี้ปิดฝาแล้ว แต่ยังไม่ได้หมุน blind อีกสามแผ่นกลับ ให้ทำตามขั้นตอนของโรงงานและคู่มือของเครื่องเสมอ', 'Step order arranged by the author. Shut-down and start-up, opening, leak finding with a test ring, cleaning, gaskets and bolting follow TEMA (2019), Section 4. Tube plugging is supplemented from EPRI (2002), written for feedwater heaters in power plants, and blinding and purging follow Kister (1990), written for distillation columns; both are applied here by analogy. Energy isolation follows 29 CFR 1910.147. The sources give no torque, plug type or test pressure for this unit, so none is stated. Not drawn: the earthing wire, breathing apparatus, crane, tee, pressure regulator, non-return valves and shut-off valves on the hoses, the closed tank, the test pump, the tags of the blinds, the valve of the pressure gauge, and the nitrogen and test-water supplies with their locks. The hoses in the picture end on the floor. Step 12 is drawn when the relief outlet is back in service and its drain capped, before the other three blinds are turned. Always follow the site’s own procedure and the manual of the unit.'),
  parts, fieldSteps, faults, quiz, about, proportions, flowPaths: PATHS, particleR: 0.014, onStep, onFrame,
  init(api) { const css = document.createElement('style'); css.textContent = '.eq-head{background:rgba(243,244,246,.80);border-radius:8px;box-shadow:0 0 0 6px rgba(243,244,246,.80)}'; document.head.appendChild(css); api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.shadow.normalBias = 0.02; }); onFrame(api, 0); api.ui.exitMode(); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: VALVES.map(([k, z]) => [LN[k].x - 0.02, G.wheelY(k) + 0.09, z, 'valves']), lotoScale: 1.5,
  whatIf: { ...whatIf, toPerf: id => { Object.assign(P, DEF, CASES[id], { tab: 'live' }); } },
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x64748b,
  viewDir: [-0.55, 0.40, 1.0], viewDist: 0.62,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: duty, temperatures, tube size, length, pitch and number, four tube passes, bundle and shell diameters, baffle spacing and cut from Towler &amp; Sinnott Ex 19.7. Component names from TEMA (2019), Table N-2. The example fixes only a horizontal exchanger with condensation in the shell, a pull-through floating head and four tube passes: the TEMA type AET, the positions of the tubes, the pass lanes and the unequal number of tubes per pass (the book takes all passes as equal), the number and position of the baffles, the impingement plate, tubesheet, wall and flange sizes, nozzles, saddles, piping, valves, blinds, vent, relief valve and all small connections are the author’s arrangement. Tube holes are not drilled in the tubesheets and baffles of the picture. The Live tab computes F<sub>t</sub> by Eq 19.8 and rounds the tubes up, so its default gives 1,201 tubes where the book has 1,194; the 3D model shows the book’s 1,194. The capacity of the finished unit, the effect of the water temperature and flow, and the condensate level were added by the author and have no answer in the example. Not modelled: the condensing curve of the mixture, vapour pressure, subcooling duty, noncondensable gas, desuperheating, relief and vent sizing, tube vibration, wall thickness and mechanical design.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §7.5 and Table 7.2, pp. 252–255; Table 19.1, p. 826; Table 19.2, p. 829; §19.5, pp. 832–837; §19.7–19.9, pp. 843–857; §19.10, pp. 874–890; Ex 19.7, pp. 887–890.',
    'Tubular Exchanger Manufacturers Association. (2019). <i>Standards of the Tubular Exchanger Manufacturers Association</i> (10th ed.). pp. 1-1 to 1-5, 4-1 to 4-7, 5.4-6.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. p. 259; pp. 288–295; pp. 367–368; Sec. 15.9–15.12, pp. 463–476; Sec. 17.2, pp. 527–535.',
    'Perry, R. H., &amp; Green, D. W. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Section 11.',
    'Economics Studio (the instructor’s teaching workbook on equipment cost). Correlation for a floating-head exchanger, attributed there to Woods. The book itself was not checked.',
    'Electric Power Research Institute. (2002). <i>Feedwater heater maintenance guide</i> (Report 1003470). pp. 7-4, 7-9 to 7-11, 8-16; written for power-plant feedwater heaters and applied here by analogy.',
    'BP. (2005). <i>Hazardous substances in refineries</i> (1st ed.). pp. 57–58.',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i> (1st ed., Booklet Ten). pp. 6–8, 17–18, 23.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), p. 468. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3) and (f)(1), p. 494.',
  ],
};
void [f1, XB];
