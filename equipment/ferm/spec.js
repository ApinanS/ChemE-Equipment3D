// Stirred fed-batch fermenter — Equipment3D item 22 (E2)
// Arrangement after Towler & Sinnott (2022) Fig. 15.53; sizes, times and heat transfer from Ex 15.6. Mixing proportions, seal and drive after Paul et al. (2004).
// Heads, nozzles, piping, valves, blinds, filters, safety valves, probes, manway, supports and all heights not given by the example are the author's (visual).
import * as M from './model.js';
import * as S from './shared.js';
import { T, TW, PA, E, DEF, BOOK, LIVE0, f1, num, LIVE, polar } from './shared.js';
import { parts } from './parts.js';
import { fieldSteps, faults, quiz, FCASE, BLINDED } from './field.js';
import { about, whatIf, proportions, CASES } from './about.js';

const { R, RO, Y0, Y1, HC, LIQ0, LIQ1, J0, J1, RJ, DA, YI, RC, YC0, YC1, AC, RR, YJOG, RSP, YSP, AA, RA, YT, YM, XE, SP, NZ, nzTop, SPRAY, RH, LN, end, sgn, ORDER, VX, wheelY, PITCH, NT } = S;

// ---------- flow paths ----------
const rev = k => [...LN[k].p].reverse(), air = polar(RA, 0, AA), ci = polar(RR, 0, AC);
const ringPts = (r, y, a0, n = 24) => Array.from({ length: n + 1 }, (_, k) => polar(r, y, a0 + k / n * Math.PI * 2));
const coilPts = Array.from({ length: NT * 10 + 1 }, (_, k) => polar(RC, YC0 + k / 10 * PITCH, AC + k / 10 * Math.PI * 2));
const jac = Array.from({ length: 61 }, (_, k) => polar((RO + RJ) / 2, J1 - 0.30 - (J1 - J0 - 0.44) * k / 60, k / 60 * Math.PI * 6));
const PATHS = [
  { color: 0x14b8a6, n: 46, pts: [...rev('air'), [air[0], YSP, air[2]], ...ringPts(RSP, YSP, AA)] },                                               // 0 air to the sparger
  { color: 0x1d4ed8, n: 230, pts: [...rev('cin'), [ci[0], YC0, ci[2]], ...coilPts, polar(RC, YJOG, AC), [-ci[0], YJOG, ci[2]], ...LN.cout.p] },   // 1 chilled water through the coil
  { color: 0x65a30d, n: 22, pts: [...rev('feed'), [NZ.feed[0], Y0 + LIQ1, NZ.feed[1]]] },                                                           // 2 growth medium feed
  { color: 0x94a3b8, n: 26, pts: [[0.5, Y0 + LIQ1 + 0.1, -0.5], [-0.2, Y1 - 0.2, -0.5], [NZ.off[0], Y1 + 0.3, NZ.off[1]], ...LN.off.p] },           // 3 off-gas
  { color: 0xea580c, n: 70, pts: [...rev('steam'), ...jac, ...LN.cond.p] },                                                                         // 4 steam and condensate (sterilization only)
];

// ---------- performance panel ----------
const P = { ...DEF, tab: 'live' }, SZ = M.SIZES;
const fmt = v => Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : Math.abs(v) < 0.01 ? v.toExponential(3) : +v.toPrecision(4) + '';
const FIX = T('คงที่', 'fixed'), AUR = T(' ช่วงเป็นของผู้จัดทำ', '; range by the author'), X = 'Ex 15.6, ';
const INPUTS = [
  { sym: T('กำลังผลิตที่ต้องการ', 'Production wanted'), unit: 't/y', def: '40', range: '20–80', src: T(TW + X + 'p. 570' + AUR.th, TW + X + 'p. 570' + AUR.en) },
  { sym: T('ความเข้มข้นผลิตภัณฑ์ตอนจบ', 'Final product concentration'), unit: 'g/l', def: '21', range: '10–30', src: T(TW + X + 'p. 570 (ข้อมูลจากสิทธิบัตร)' + AUR.th, TW + X + 'p. 570 (patent data)' + AUR.en) },
  { sym: T('เวลาหมักต่อ batch', 'Fermentation time per batch'), unit: 'h', def: '200', range: '100–300', src: T(TW + X + 'p. 570' + AUR.th, TW + X + 'p. 570' + AUR.en) },
  { sym: T('ขนาดถัง', 'Vessel size'), unit: 'm³', def: '25', range: SZ.join(' · '), src: T(TW + 'Table 15.15, p. 567 (ขนาดมาตรฐาน)', TW + 'Table 15.15, p. 567 (standard sizes)') },
  { sym: T('อุณหภูมิไอน้ำ', 'Steam temperature'), unit: '°C', def: '180', range: '130–200', src: T(TW + X + 'p. 573' + AUR.th, TW + X + 'p. 573' + AUR.en) },
  { sym: T('U ของแจ็กเก็ต', 'Jacket U'), unit: 'W/m²K', def: '1000', range: '700–2100', src: T(TW + X + 'p. 573: 700 จาก Table 19.1, ประมาณ 2,140 จากสมการ 19.70c, หนังสือเลือก 1,000', TW + X + 'p. 573: 700 from Table 19.1, about 2,140 from Eq 19.70c; the book adopts 1,000') },
  { sym: T('เวลารอยืนยันความปลอดเชื้อ', 'Sterility hold'), unit: 'h', def: '48', range: '0–72', src: T(TW + X + 'p. 574' + AUR.th, TW + X + 'p. 574' + AUR.en) },
  { sym: T('ส่วนของผู้จัดทำ: พื้นที่ขดท่อ', 'Author’s part: coil area'), unit: 'm²', def: f1(E.Acoil, 2), range: T(`${f1(E.Acoil, 2)} (หนังสือ) หรือ ${f1(BOOK.Ac, 1)} (ผิวนอกเต็ม)`, `${f1(E.Acoil, 2)} (book) or ${f1(BOOK.Ac, 1)} (full outside surface)`), src: T(TW + X + 'p. 574 ดูข้อ B27', TW + X + 'p. 574; see point B27') },
  { sym: T('ส่วนของผู้จัดทำ: ความเร็วน้ำเย็นในท่อ', 'Author’s part: chilled water velocity'), unit: 'm/s', def: '4', range: '1–4', src: T(TW + X + 'p. 574 (สูงสุด 4 m/s) รูท่อ 1 นิ้วเป็นสมมติฐานของผู้จัดทำ', TW + X + 'p. 574 (maximum 4 m/s); the 1-inch bore is the author’s assumption') },
  { sym: T('ส่วนของผู้จัดทำ: อุณหภูมิน้ำเย็นเข้า', 'Author’s part: chilled water inlet temperature'), unit: '°C', def: '10', range: '5–25', src: T(TW + X + 'p. 574' + AUR.th, TW + X + 'p. 574' + AUR.en) },
  { sym: T('ส่วนของผู้จัดทำ: อัตราอากาศ', 'Author’s part: air rate'), unit: 'vvm', def: '0.5', range: '0.1–1.5', src: T('ผู้จัดทำเลือก โจทย์ไม่ให้ค่า (p. 574 ระบุว่าต้องมีข้อมูลทดลองเพิ่ม)', 'Author’s choice; the example gives none (p. 574 says more experimental data would be needed)') },
  { sym: T('ส่วนของผู้จัดทำ: ความเร็วกวนตอนผลิต', 'Author’s part: agitator speed in production'), unit: 'rpm', def: '60', range: '20–120', src: T('ผู้จัดทำเลือก โจทย์คิดเฉพาะ 18 rpm สำหรับตอนฆ่าเชื้อ (p. 573)', 'Author’s choice; the example works out only 18 rpm for the sterilization (p. 573)') },
  { sym: T('ส่วนของผู้จัดทำ: ออกซิเจนละลาย', 'Author’s part: dissolved oxygen'), unit: T('% ของค่าอิ่มตัว', '% of saturation'), def: '40', range: '10–80', src: T(TW + X + 'p. 570 (40 % ในสิทธิบัตร)' + AUR.th, TW + X + 'p. 570 (40 % in the patent)' + AUR.en) },
  { sym: T('ค่าคงที่: ชั่วโมงเดินเครื่อง · เติมถังตอนจบ · สัดส่วนถัง', 'Fixed: operating hours · fill at the end · aspect ratio'), unit: 'h/y · % · –', def: '8000 · 75 · 2', range: FIX, src: TW + X + 'pp. 571, 573' },
  { sym: T('ค่าคงที่: ท่อถ่าย · ความเร็วถ่าย · หัวฉีด', 'Fixed: drain line · drain velocity · nozzles'), unit: 'in · m/s · l/min', def: '6 · 1 · 6 × 272.5', range: FIX, src: TW + X + 'p. 571' },
  { sym: T('ค่าคงที่: ปริมาตรที่เติมระหว่าง batch', 'Fixed: volume added during the batch'), unit: 'm³', def: '2 (25 m³)', range: FIX, src: T(TW + X + 'p. 572 ถังขนาดอื่นใช้สัดส่วนเดียวกัน (ผู้จัดทำ)', TW + X + 'p. 572; other sizes use the same fraction (author)') },
  { sym: T('ค่าคงที่: สมบัติของน้ำ C<sub>p</sub> · ρ · μ · Pr · k', 'Fixed: water properties C<sub>p</sub> · ρ · μ · Pr · k'), unit: 'kJ/kg°C · kg/m³ · mN s/m² · – · W/m K', def: '4.2 · 1000 · 0.4 · 1.5 · 0.66', range: FIX, src: TW + X + 'pp. 572–573' },
  { sym: T('ค่าคงที่: ใบกวน 0.6 D · กำลัง · power number', 'Fixed: agitator 0.6 D · power · power number'), unit: '– · kW/m³ · –', def: '0.6 · 0.05 · 4', range: FIX, src: TW + X + 'p. 573; Table 15.5 and Fig. 15.16, p. 524' },
  { sym: T('ค่าคงที่: อุณหภูมิเริ่ม · ฆ่าเชื้อ · หมัก · เวลาคง', 'Fixed: start · sterilization · fermentation temperature · hold'), unit: '°C · °C · °C · min', def: '20 · 120 · 30 · 30', range: FIX, src: TW + X + 'pp. 570, 573' },
  { sym: T('ค่าคงที่: ขดท่อ 1.83 m ท่อ 1 นิ้ว 44 รอบ · สัมประสิทธิ์ในท่อ', 'Fixed: coil 1.83 m, 1-inch tube, 44 turns · coefficient inside the tube'), unit: 'W/m²K', def: '1000', range: FIX, src: TW + X + 'pp. 573–574' },
  { sym: T('ค่าคงที่ ส่วนของผู้จัดทำ: ออกซิเจนในอากาศ · ความดัน', 'Fixed, author’s part: oxygen in air · pressure'), unit: '– · atm', def: '0.21 · 1', range: FIX, src: T('ค่าการละลายจาก Perry’s (2008), Table 2-123, p. 2-130', 'Solubility from Perry’s (2008), Table 2-123, p. 2-130') },
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดถัง รอบการผลิต และการเติมอากาศ (คำนวณสด)' : 'Sizing, batch cycle and aeration (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
const hm = h => isFinite(h) ? (h >= 1 ? h.toFixed(1) + ' h' : (h * 60).toFixed(0) + ' min') : '–';
function liveTab(panel, api) {
  const th = api.lang === 'th', L2 = (a, b) => th ? a : b;
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[L2('ตามโจทย์', 'The example'), DEF], [L2('80 t/y', '80 t/y'), { ...DEF, prod: 80 }], [L2('ถัง 15 m³', '15 m³ vessels'), { ...DEF, Vv: 15 }], [L2('ไม่รอ 48 h', 'No 48 h hold'), { ...DEF, sterHold: 0 }], [L2('ผิวขดท่อเต็ม', 'Full coil surface'), { ...DEF, coil: 1 }], [L2('ใบกวนท่วมก๊าซ', 'Flooded impeller'), FCASE.flood]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const mk = () => { const c = document.createElement('div'); c.className = 'eq-ctl'; return c; }, c1 = mk(), c2 = mk(), c3 = mk();
  const add = (box_, a, b, k, lo, hi, s, f) => ctl(box_, th ? a : b, P[k], lo, hi, s, f, v => { P[k] = v; upd(); });
  add(c1, 'กำลังผลิตที่ต้องการ', 'Production wanted', 'prod', 20, 80, 5, v => v + ' t/y');
  add(c1, 'ความเข้มข้นตอนจบ', 'Final concentration', 'titre', 10, 30, 1, v => v + ' g/l');
  add(c1, 'เวลาหมัก', 'Fermentation time', 'tb', 100, 300, 10, v => v + ' h');
  ctl(c1, L2('ขนาดถัง', 'Vessel size'), Math.max(0, SZ.indexOf(P.Vv)), 0, SZ.length - 1, 1, i => SZ[i] + ' m³', i => { P.Vv = SZ[i]; upd(); });
  add(c1, 'อุณหภูมิไอน้ำ', 'Steam temperature', 'Ts', 130, 200, 5, v => v + ' °C');
  add(c1, 'U ของแจ็กเก็ต', 'Jacket U', 'U', 700, 2100, 50, v => num(v) + ' W/m²K');
  add(c1, 'เวลารอยืนยันความปลอดเชื้อ', 'Sterility hold', 'sterHold', 0, 72, 6, v => v + ' h');
  ctl(c2, L2('พื้นที่ขดท่อ', 'Coil area'), P.coil, 0, 1, 1, v => v ? L2('ผิวนอกเต็ม', 'full outside surface') : L2('ตามหนังสือ', 'as in the book'), v => { P.coil = v; upd(); });
  add(c2, 'ความเร็วน้ำเย็น', 'Chilled water velocity', 'vcw', 1, 4, 0.25, v => v.toFixed(2) + ' m/s');
  add(c2, 'น้ำเย็นเข้า', 'Chilled water in', 'Tcw', 5, 25, 1, v => v + ' °C');
  add(c3, 'อัตราอากาศ', 'Air rate', 'vvm', 0.1, 1.5, 0.05, v => v.toFixed(2) + ' vvm');
  add(c3, 'ความเร็วกวน', 'Agitator speed', 'rpm', 20, 120, 2, v => v + ' rpm');
  add(c3, 'ออกซิเจนละลาย', 'Dissolved oxygen', 'DO', 10, 80, 5, v => v + ' %');
  const o1 = document.createElement('div'), o2 = document.createElement('div'), o3 = document.createElement('div'), cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart';
  panel.append(c1, o1); panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ผู้จัดทำเพิ่ม 1: การเย็นตัวหลังฆ่าเชื้อ', 'Added by the author 1: cool-down after sterilization')}</h3>`); panel.append(c2, o2, cv);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ผู้จัดทำเพิ่ม 2: การเติมอากาศตอนจบ batch', 'Added by the author 2: aeration at the end of the batch')}</h3>`); panel.append(c3, o3, cv2);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `ส่วนบนเดินตามขั้นของ Towler & Sinnott (2022) Ex 15.6 (pp. 570–574): ผลิตภาพและปริมาตร (p. 571) เวลาถ่ายและเวลาล้าง (p. 571) เวลาให้ความร้อนจากสมการ 15.32 (pp. 572–573) และลำดับของ batch (p. 574) ต่างจากหนังสือสองจุด คือเวลาเย็นตัวมาจากส่วนของผู้จัดทำด้านล่าง ไม่ใช่ 11 ชั่วโมงของหนังสือ และจำนวนถังปัดขึ้นเป็นจำนวนเต็มแล้วบวกถังสำรองหนึ่งถัง ส่วนที่ 1 แก้สมการ 15.33–15.34 ของหนังสือโดยตรง: น้ำออกที่ T₂ = T − (T − T₁) exp(−UA/m<sub>w</sub>C<sub>pw</sub>) ถังจึงเย็นตัวแบบ first order ค่า U ของขดท่อคำนวณจากสมการ 19.70f ด้วย Re ที่คำนวณได้จริง (ดูข้อ B20) ส่วนที่ 2 ใช้กำลังเมื่อมีก๊าซของ Calderbank (${PA}สมการ 18-22 และ 18-23, p. 1081) จุดเริ่มท่วมของ Nienow et al. (สมการ 11-4, p. 601) k<sub>L</sub>a จากสมการ 15.14 ของ Towler (p. 513) ตามที่พิมพ์ โดย Q เป็น m³/s และค่าการละลายของออกซิเจนจาก Perry’s (2008) Table 2-123 ${M.EXPLAIN.note36[1]} ผู้จัดทำเห็นว่าสมการ 15.14 ให้เพียงขนาดโดยประมาณ: ${PA}พิมพ์ค่าคงที่ชุดเดียวกันกับความเร็วก๊าซ v<sub>s</sub> แทน Q (สมการ 18-45, p. 1086 สำหรับสารละลายเกลือในถังไม่เกิน 4.4 m³ ซึ่งเล็กกว่าถังนี้) ซึ่งที่ค่าเริ่มต้นจะได้ 0.117 แทน 0.161 1/s ทั้งสองส่วนไม่มีคำตอบในหนังสือ ใช้ใบกวนชั้นเดียวตามโจทย์ แม้ภาพวาดสามชั้นตาม Fig. 15.53`
    : `The upper part follows the steps of Towler & Sinnott (2022) Ex 15.6 (pp. 570–574): productivity and volume (p. 571), drain and cleaning times (p. 571), heat-up time from Eq 15.32 (pp. 572–573) and the batch sequence (p. 574). It differs from the book in two places: the cool-down time comes from the author’s part below, not the book’s 11 hours, and the number of fermenters is rounded up to a whole number before one spare is added. Part 1 solves the book’s Eqs 15.33–15.34 directly: the water leaves at T₂ = T − (T − T₁) exp(−UA/m<sub>w</sub>C<sub>pw</sub>), so the vessel cools as a first-order lag. The coil U is calculated from Eq 19.70f with the Reynolds number actually obtained (see point B20). Part 2 uses Calderbank’s gassed power (${PA}Eqs 18-22 and 18-23, p. 1081), the flooding point of Nienow et al. (Eq 11-4, p. 601), k<sub>L</sub>a from Towler’s Eq 15.14 (p. 513) as printed, with Q in m³/s, and the oxygen solubility of Perry’s (2008), Table 2-123. ${M.EXPLAIN.note36[0]} In the author’s view Eq 15.14 gives an order of magnitude only: ${PA}print the same constants with the superficial gas velocity v<sub>s</sub> in place of Q (Eq 18-45, p. 1086, for salt solutions in vessels up to 4.4 m³, smaller than this one), which at the default settings gives 0.117 instead of 0.161 1/s. Neither part has an answer in the book. One impeller is counted, as in the example, although three are drawn after Fig. 15.53.`}</div>`);
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, fl = h.flags;
    o1.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('ผลิตภาพ', 'Productivity')}</td><td>${h.rate.toFixed(3)} kg/m³·h · ${num(h.perYear)} kg/m³·y</td></tr>
      <tr><td>${L2('ปริมาตรที่ใช้งาน 100 %', 'Volume at 100 % utilization')}</td><td>${h.V100.toFixed(1)} m³</td></tr>
      <tr><td>${L2('ถัง: เส้นผ่านศูนย์กลาง · ของเหลวตอนเริ่ม', 'Vessel: diameter · liquid at the start')}</td><td>${h.D.toFixed(3)} m · ${h.V0.toFixed(2)} m³ (${h.depth.toFixed(2)} m)</td></tr>
      <tr><td>${L2('ถ่ายออก · ฉีดล้างถึง 80 %', 'Drain · spray to 80 %')}</td><td>${h.tDr.toFixed(1)} · ${h.tSpray.toFixed(1)} min</td></tr>
      <tr><td>${L2('ให้ความร้อนถึง 120 °C', 'Heat-up to 120 °C')}</td><td>${isFinite(h.tHeat) ? h.tHeat.toFixed(1) + ' min' : '–'}</td></tr>
      <tr><td>${L2('เย็นตัวถึง 30 °C (ส่วนของผู้จัดทำ)', 'Cool-down to 30 °C (author’s part)')}</td><td>${hm(h.tCool)}</td></tr>
      <tr><td>${L2('เวลาที่ไม่ได้ผลิต · รอบ batch', 'Nonproduction time · batch cycle')}</td><td>${isFinite(h.non) ? h.non.toFixed(1) + ' · ' + h.cycle.toFixed(1) + ' h' : '–'}</td></tr>
      <tr><td><b>${L2('สัดส่วนเวลาที่ใช้ผลิต', 'Utilization')}</b></td><td><b>${isFinite(h.util) ? (h.util * 100).toFixed(1) + ' %' : '–'}</b></td></tr>
      <tr><td><b>${L2('จำนวนถัง', 'Fermenters')}</b></td><td><b>${isFinite(h.nR) ? `${h.nWork} + 1 ${L2('สำรอง', 'spare')} = ${h.nR}` : '–'}</b></td></tr>
      <tr><td>${L2('กำลังผลิตของถังที่ทำงาน', 'Capacity of the working fermenters')}</td><td>${isFinite(h.cap) ? h.cap.toFixed(1) + ' t/y' : '–'} (${L2('ต่อ batch', 'per batch')} ${num(h.perBatch)} kg)</td></tr></table>
      ${fl.steam ? w(L2('ไอน้ำต้องร้อนกว่า 120 °C จึงจะฆ่าเชื้อได้', 'The steam must be hotter than 120 °C to reach the sterilization temperature.')) : ''}
      ${fl.spray ? w(L2('การฉีดถึง 80 % ใช้เวลาเกิน 12 นาทีของรอบล้าง ต้องเพิ่มหัวฉีด (p. 571)', 'Spraying to 80 % takes more than the 12 minutes of the cleaning cycle; more nozzles are needed (p. 571).')) : ''}
      ${fl.drain ? w(L2('การถ่ายจาก 80 % ใช้เวลาเกิน 20 นาทีที่เผื่อไว้ ต้องใช้ท่อใหญ่ขึ้น (p. 571)', 'Draining from 80 % takes more than the 20 minutes allowed; a larger line is needed (p. 571).')) : ''}
      <div class="eq-src">${L2(`ที่ค่าตามโจทย์ หน้านี้ได้ ${LIVE0.nR} ถัง เท่ากับหนังสือ ส่วนสัดส่วนเวลา ${(LIVE0.util * 100).toFixed(1)} % ต่างจาก 75.2 % ของหนังสือเล็กน้อย เพราะเวลาเย็นตัวและการปัดเลข`, `With the example’s values this page gives ${LIVE0.nR} fermenters, as the book does. The utilization of ${(LIVE0.util * 100).toFixed(1)} % differs a little from the book’s 75.2 % because of the cool-down time and of rounding.`)}</div>`;
    o2.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('พื้นที่ขดท่อ', 'Coil area')}</td><td>${h.Ac.toFixed(2)} m² (${h.turns} ${L2('รอบ', 'turns')})</td></tr>
      <tr><td>${L2('U ของขดท่อ', 'Coil U')}</td><td>${num(h.Uc)} W/m²K</td></tr>
      <tr><td>${L2('น้ำเย็น', 'Chilled water')}</td><td>${h.mw.toFixed(2)} kg/s</td></tr>
      <tr><td><b>${L2('เวลาเย็นตัว 120 ถึง 30 °C', 'Cool-down, 120 to 30 °C')}</b></td><td><b>${hm(h.tCool)}</b> (${L2('หนังสือ 11 h', 'book: 11 h')})</td></tr></table>
      ${fl.cw ? w(L2('น้ำเย็นต้องเย็นกว่า 30 °C', 'The chilled water must be colder than 30 °C.')) : ''}`;
    const none = fl.noGas;
    o3.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('อากาศ · ความเร็วก๊าซเทียบหน้าตัดถัง', 'Air · superficial gas velocity')}</td><td>${(h.Q * 3600).toFixed(0)} m³/h · ${(h.vs * 1000).toFixed(1)} mm/s</td></tr>
      <tr><td>${L2('flow number · ค่าเริ่มท่วม', 'Flow number · flooding value')}</td><td>${h.Fl.toFixed(3)} · ${h.FlF.toFixed(3)}</td></tr>
      <tr><td>${L2('กำลังเมื่อไม่มีก๊าซ · อัตราส่วนเมื่อมีก๊าซ', 'Ungassed power · gassed ratio')}</td><td>${(h.Pu / 1000).toFixed(1)} kW · ${h.ratio.toFixed(2)}</td></tr>
      <tr><td><b>${L2('กำลังเมื่อมีก๊าซ', 'Gassed power')}</b></td><td><b>${(h.Pg / 1000).toFixed(1)} kW</b> · ${h.PgV.toFixed(2)} kW/m³</td></tr>
      <tr><td colspan="2" style="font-size:11px;color:#5d6b7a">${L2('คิดใบกวนชั้นเดียวตามโจทย์ ถังที่วาดมีสามชั้น กำลังจริงจึงสูงกว่านี้ (ผู้จัดทำไม่ได้คำนวณ)', 'One impeller, as in the example. The vessel drawn has three, so the real power is higher (not calculated by the author).')}</td></tr>
      <tr><td>${L2('ความเร็วปลายใบ', 'Tip speed')}</td><td>${h.tip.toFixed(1)} m/s</td></tr>
      <tr><td>k<sub>L</sub>a</td><td>${h.kla.toFixed(3)} 1/s</td></tr>
      <tr><td>${L2('ออกซิเจนอิ่มตัว · ในของเหลว', 'Oxygen at saturation · in the liquid')}</td><td>${(h.cs * 32).toFixed(2)} · ${(h.cL * 32).toFixed(2)} mg/l</td></tr>
      <tr><td><b>${L2('อัตราถ่ายเทออกซิเจน', 'Oxygen transfer rate')}</b></td><td><b>${h.otrKg.toFixed(2)} kg/m³·h</b></td></tr></table>
      ${fl.flood ? w(L2('ใบกวนท่วมก๊าซ: อากาศมากเกินกว่าที่จะกระจายได้ที่ความเร็วนี้ ค่าด้านบนจึงใช้ไม่ได้ ฟองในภาพลอยขึ้นตรง ๆ รอบเพลา', 'Flooded impeller: more air than can be dispersed at this speed, so the figures above do not hold. The bubbles in the picture rise straight up around the shaft.')) : ''}
      ${none ? w(L2('สมการของ Calderbank ให้กำลังเป็นศูนย์ที่ flow number นี้ อยู่นอกช่วงใช้งาน', 'Calderbank’s equation gives zero power at this flow number; it is outside its range.')) : ''}
      ${fl.lowFr ? w(L2('Froude number ต่ำกว่า 0.04: ที่ความเร็วต่ำเช่นนี้ใบกวนแทบไม่มีผลต่อก๊าซ (Paul et al., สมการ 11-3, p. 601)', 'Froude number below 0.04: at so low a speed the impeller has no discernible action on the gas (Paul et al., Eq 11-3, p. 601).')) : ''}
      ${fl.highP ? w(L2('กำลังสูงกว่า 2.0 kW/m³ เกินช่วงของงานดูดซึมก๊าซใน Table 15.5 (p. 524) การกวนแรงมากทำให้เซลล์แตกได้ (p. 566)', 'The power is above 2.0 kW/m³, beyond the range for gas absorption in Table 15.5 (p. 524). Very high agitation can break the cells (p. 566).')) : ''}
      ${fl.lowP ? w(L2('กำลังต่ำกว่า 1.5 kW/m³ ซึ่งต่ำกว่าช่วงของงานดูดซึมก๊าซใน Table 15.5 (p. 524) ถ้าออกซิเจนที่ถ่ายเทยังพออยู่ในแถบความต้องการก็ยังใช้ได้', 'The power is below 1.5 kW/m³, under the range for gas absorption in Table 15.5 (p. 524); that is still workable as long as the transfer stays inside the demand band.')) : ''}
      <div class="eq-src">${L2('อัตราใช้ออกซิเจนทั่วไปของการหมักคือ 1.5 ถึง 4 g/l·h (Green & Southard อ้างใน Towler, p. 566) ซึ่งเท่ากับ kg/m³·h แถบสีเทาในกราฟ', 'Typical oxygen consumption in fermentation is 1.5 to 4 g/l·h (Green & Southard, quoted by Towler, p. 566), which is the same in kg/m³·h: the grey band in the chart.')}</div>`;
    // sterilization cycle: heat-up (Eq 15.32), hold, cool-down (Eqs 15.33–15.34)
    if (isFinite(h.tHeat) && isFinite(h.tCool)) {
      const tH = h.tHeat / 60, tS = E.hold / 60, k1 = (P.U / 1e3) * h.Aj / (h.mL * E.cp) * 3600, tau = h.tCool / Math.log((E.Tster - P.Tcw) / (E.Tferm - P.Tcw)), pts = [];
      for (let i = 0; i <= 30; i++) { const t = tH * i / 30; pts.push([t, P.Ts - (P.Ts - E.T0) * Math.exp(-k1 * t)]); }
      pts.push([tH + tS, E.Tster]); for (let i = 1; i <= 60; i++) { const t = h.tCool * i / 60; pts.push([tH + tS + t, P.Tcw + (E.Tster - P.Tcw) * Math.exp(-t / tau)]); }
      const end_ = tH + tS + h.tCool;
      api.drawChart(cv, { x: [0, Math.ceil(end_ / 2) * 2], y: [0, 140], xLabel: L2('เวลาตั้งแต่เริ่มให้ความร้อน, h', 'Time from the start of heating, h'), yLabel: L2('อุณหภูมิในถัง, °C', 'Vessel temperature, °C'),
        series: [{ pts, color: '#dc2626', label: L2('ในถัง', 'vessel') }, { pts: [[0, E.Tster], [Math.ceil(end_ / 2) * 2, E.Tster]], color: '#6b7280', label: '120 °C', dash: [5, 4] }], points: [{ x: end_, y: E.Tferm, color: '#111827', label: hm(end_) }] });
    }
    const XR = Array.from({ length: 51 }, (_, i) => 20 + i * 2), K = XR.map(r => M.live({ ...P, rpm: r })), ok = K.map((k, i) => [XR[i], k.flags.flood || k.flags.noGas ? null : k.otrKg]).filter(q => q[1] !== null), top = Math.max(5, Math.ceil(Math.max(...ok.map(q => q[1]), 0) + 0.5));
    api.drawChart(cv2, { x: [20, 120], y: [0, top], xLabel: L2('ความเร็วกวน, rpm', 'Agitator speed, rpm'), yLabel: L2('อัตราถ่ายเทออกซิเจน, kg/m³·h', 'Oxygen transfer rate, kg/m³·h'),
      series: [{ pts: ok, color: '#0d9488', label: L2('ถ่ายเทได้ (ไม่ท่วม)', 'transfer (not flooded)') }, { pts: [[20, 1.5], [120, 1.5]], color: '#9ca3af', label: '1.5', dash: [5, 4] }, { pts: [[20, 4], [120, 4]], color: '#9ca3af', label: '4', dash: [5, 4] }],
      points: fl.flood || none ? [] : [{ x: P.rpm, y: h.otrKg, color: '#111827', label: h.otrKg.toFixed(2) }] });
    LIVE.perf = { rpm: P.rpm, vvm: P.vvm, flood: fl.flood };
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<p>${th ? `ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 15.6 (Towler & Sinnott 2022, pp. 570–574) ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % ข้อที่มี b คำนวณซ้ำจากค่ากลางที่หนังสือพิมพ์ ข้อที่ไม่ผ่านแสดงเป็น FAIL พร้อมเหตุผล ไม่ได้ปรับค่าใดให้ผ่าน` : `Values computed by this program against the answers of Ex 15.6 (Towler & Sinnott 2022, pp. 570–574): ${ok} of ${tp.length} pass. The tolerance is 0.5 %. Points marked b repeat the book’s line from its own printed intermediate values. Points that miss are shown as FAIL with the reason; nothing was tuned to pass.`}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', Lx = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${Lx(r.sym)} · ${Lx(r.unit)}<br><span class="eq-src">${Lx(r.src)}</span></td><td>${r.def} [${Lx(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
// camera close-ups: [target, distance, view direction]; null = whole unit
const TOPV = [[0.9, YT + 0.2, 0], 9.5, [0.25, 0.5, 1]], INV = [[1.2, Y0 + 2.6, 0], 16, [0.15, 0.2, 1]];
const FOCUS = [null, null, TOPV, null, null, TOPV, INV, TOPV, INV, TOPV, null, TOPV, null];
const CUTS = fieldSteps.map(s => !!s.cut);
const FFOCUS = { foam: [[0, Y0 + 4.6, 0], 7, [0.15, 0.25, 1], true], contam: [[0, Y0 + 2.4, 0], 9, [0.15, 0.2, 1], true], flood: [[0, Y0 + 1.8, 0], 8, [0.15, 0.2, 1], true], warm: [[0, Y0 + 2.2, 0], 9, [0.2, 0.2, 1], true], cold: [[0.6, Y0 + 2.2, 0], 10, [0.45, 0.15, 1], false], seal: [[0, YT + 0.6, 0], 4.5, [-0.35, 0.3, 1], false] };
let home = null, fly = null, cutWas = null, shown = null, flows = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i; }
function viewState(api, key, f, cam) {                                 // opens the cutaway where the subject is inside the vessel and restores it afterwards
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = !!(f && f[3]); if (api.S.cut !== want) api.ui.setCut(want); if (cam) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0.startsWith('field')) LIVE.refit = 1.2; } else focusOn(api, null, true); }
}
const NB = 240, ND = 96;
function extras(api) {                                                 // bubbles in the broth and water drops from the cleaning nozzles
  const T3 = api.THREE, mk = (r, c, n, o) => { const q = new T3.InstancedMesh(new T3.SphereGeometry(r, 8, 6), new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o }), n); q.frustumCulled = false; q.renderOrder = 6; q.visible = false; api.scene.add(q); return q; };
  LIVE.bub = mk(0.028, 0xffffff, NB, 0.85); LIVE.drop = mk(0.022, 0x38bdf8, ND, 0.9); api.scene.add(LIVE.duct);
}
const between = (s, a, b) => s >= a && s <= b;
function onFrame(api, dt) {
  if (!LIVE.tagged) { const q = []; api.scene.traverse(o => { if (o.isSprite) q.push(o); }); if (q.length) { q.forEach(o => { o.material.depthTest = true; }); LIVE.tagged = true; } }   // lock tags behind the vessel stay hidden
  const St = api.S, field = St.mode === 'field', wi = St.mode === 'whatif' && St.view, perf = St.mode === 'perf' ? LIVE.perf : wi ? St.view.perf : null, fault = St.mode === 'faults' ? LIVE.fault : null, s = LIVE.step; if (!LIVE.bub) extras(api);
  const inner = St.mode === 'view' && !St.explodeTarget && ['coil', 'baffles', 'impellers', 'foamb', 'shaft', 'sparger', 'liquid'].includes(St.selected);
  viewState(api, fault ? 'f' + fault : field ? 'field' + (CUTS[s] ? 'c' : '') : wi ? 'whatif' : perf ? 'perf' : inner ? 'inner' : null, fault ? FFOCUS[fault] : field ? [0, 0, 0, CUTS[s]] : wi || perf || inner ? [0, 0, 0, true] : null, !!fault);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (St.mode !== 'view' || St.selected || St.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (St.playing) LIVE.t += dt * St.speed; const t = LIVE.t, out = St.explode > 0.03, F = k => fault === k;
  // state of the vessel: production, cleaning, empty, or sterilization
  const prod = !field || s === 0, clean = field && s === 1, ster = field && s === 12, turning = prod || clean || ster;
  const rpm = perf ? perf.rpm : F('flood') ? FCASE.flood.rpm : prod ? DEF.rpm : 18;
  if (St.playing && turning) LIVE.ang = (LIVE.ang + dt * St.speed * rpm / 60 * Math.PI * 2 / 4 * (out ? 0.15 : 1)) % (Math.PI * 2);
  LIVE.rot.forEach(o => { o.rotation.y = -LIVE.ang; });
  const level = prod ? LIQ1 : clean ? HC * E.fillClean * (0.55 + 0.45 * Math.abs(Math.sin(t * 0.35))) : ster ? LIQ0 : 0, colour = clean ? 0x38bdf8 : F('contam') ? 0x6b7f3a : ster ? 0xe8d9a0 : 0xd9b93a;
  if (Math.abs(LIVE.level - level) > 0.002) { LIVE.level = level; LIVE.col.scale.y = Math.max(level, 0.001); }
  LIVE.col.visible = LIVE.dish.visible = !out && level > 0.01; if (LIVE.colour !== colour) { LIVE.colour = colour; LIVE.col.material.color.setHex(colour); }
  LIVE.foam.visible = F('foam') && !out; LIVE.dirt.visible = field && between(s, 6, 8); LIVE.duct.visible = field && between(s, 5, 8);
  LIVE.potLevel.scale.y = F('seal') ? 0.2 : 1;
  const bl = field ? BLINDED[s] : []; ORDER.forEach(k => { LIVE.blinds[k].position.y = bl.includes(k) ? -SP : 0; });
  // bubbles: from the sparger ring to the lowest impeller, thrown outward, then up to the surface; a flooded impeller lets them rise around the shaft
  const m = LIVE.m ??= new api.THREE.Matrix4(), put = (o, n, fn) => { if (!o.visible) return; for (let i = 0; i < n; i++) { const p = fn(i); m.makeScale(p[3], p[3], p[3]); m.setPosition(p[0], p[1], p[2]); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  const flooded = perf ? perf.flood : F('flood'), vvm = perf ? perf.vvm : F('flood') ? FCASE.flood.vvm : DEF.vvm, nb = Math.round(NB * Math.min(1, 0.25 + vvm / 1.5 * 0.75)), ytop = Y0 + LIQ1 - 0.03;
  LIVE.bub.visible = prod && !out && !F('contam');
  put(LIVE.bub, NB, i => { if (i >= nb) return [0, -5, 0, 0.001]; const u = (t * 0.16 + i * 0.6180339) % 1, a = i * 2.399963 + (flooded ? 0 : u * 2.2), q = ((i * 7) % 11) / 11;
    if (flooded) return [...polar(0.18 + 0.42 * q + 0.05 * Math.sin(u * 20 + i), YSP + u * (ytop - YSP), a), 1.5];
    if (u < 0.10) return [...polar(RSP, YSP + u / 0.10 * (YI[0] - YSP), a), 1];
    if (u < 0.18) return [...polar(RSP + (u - 0.10) / 0.08 * (0.55 + 0.45 * q) * (R - 0.12 - RSP), YI[0] + 0.05 * Math.sin(i), a), 0.8];
    const v = (u - 0.18) / 0.82, r0 = RSP + (0.55 + 0.45 * q) * (R - 0.12 - RSP); return [...polar(r0 - 0.35 * q * Math.sin(v * Math.PI * 3 + i), YI[0] + v * (ytop - YI[0]), a), 0.8]; });
  LIVE.drop.visible = clean && !out;
  put(LIVE.drop, ND, i => { const p = SPRAY[i % 6], u = (t * 0.9 + i / ND * 7.3) % 1, a = i * 2.399963, y0 = Y1 + S.headY(RH) - 0.20, d = 0.9 * u * (0.4 + ((i * 5) % 7) / 7); return [p[0] + d * Math.cos(a), y0 - 2.6 * u * u - 0.2 * u, p[2] + d * Math.sin(a), 1]; });
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  flows.forEach((o, i) => { o.visible = !out && (i === 4 ? ster || F('cold') : i === 1 ? prod || ster : prod && !F('cold')); });
}
function onClose() { LIVE.perf = null; }

const tagAt = k => [sgn(k) * VX[k], wheelY(k) + 0.16, end(k)[2], 'valves'];
export default {
  id: 'fermenter', kicker: T('Equipment3D · ถังหมักแบบกวน', 'Equipment3D · Stirred fermenter'),
  title: T('Stirred Fed-Batch Fermenter', 'Stirred Fed-Batch Fermenter'),
  subtitle: T('โมเดลเชิงสอน: การจัดวางตาม Towler & Sinnott Fig. 15.53 ขนาดและเวลาตาม Ex 15.6 (ไรโบฟลาวิน 40 t/y ถัง 25 m³ แจ็กเก็ตไอน้ำ ขดท่อหล่อเย็น 44 รอบ ล้างและฆ่าเชื้อในที่) · สัดส่วนการกวน ซีล และชุดขับตาม Paul et al. (2004)', 'Teaching composite: arrangement after Towler & Sinnott Fig. 15.53; sizes and times from Ex 15.6 (40 t/y of riboflavin, 25 m³ vessels, steam jacket, 44-turn cooling coil, cleaning and sterilization in place) · mixing proportions, seal and drive after Paul et al. (2004)'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจาก 29 CFR 1910.146/.147, Kister (1990), BP (2004) และ Towler & Sinnott (2022) Kister เขียนสำหรับหอกลั่น จึงนำมาเทียบใช้ที่นี่ ให้ทำตามขั้นตอนของโรงงาน รวมทั้งขั้นตอนความปลอดภัยทางชีวภาพและ GMP เสมอ', 'Step order arranged by the author from 29 CFR 1910.146/.147, Kister (1990), BP (2004) and Towler & Sinnott (2022). Kister writes for distillation columns and is applied here by analogy. Always follow the site’s own procedures, including its biosafety and GMP procedures.'),
  parts, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.022, onStep, onFrame,
  about, proportions,
  whatIf: { ...whatIf, toPerf: id => { Object.assign(P, DEF, CASES[id], { tab: 'live' }); } },
  init(api) { api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.shadow.normalBias = 0.02; }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[0.62, YM + 0.45, 0.2, 'drive'], ...ORDER.map(tagAt)], lotoScale: 2.6,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x64748b,
  viewDir: [0.35, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: the arrangement (agitator drive, three impellers, foam breaker, baffles, cooling coil with both connections through the top, sparger, steam jacket, feed, air, condensate and product connections) follows Towler &amp; Sinnott Fig. 15.53. Vessel volume and diameter, liquid volumes, agitator diameter, coil diameter, tube, pitch and number of turns, the 6-inch drain and the six cleaning nozzles come from Ex 15.6. Baffle, impeller and sparger proportions are from Paul et al. (2004). The example treats the vessel as a plain cylinder: the dished heads are visual and their volume is not counted. The off-gas line and both filters, the safety valves, probes, manway, seal, drive details, valves, blinds, piping routes, supports and all heights are the author’s arrangement. The cool-down solution and the aeration part of the Live tab were added by the author and have no answer in the example. Not modelled: cell growth kinetics, heat of fermentation, oxygen demand of the culture, sterilization kinetics, foam, pressure and relief sizing, shaft critical speed, coil supports, a bottom bearing, and mechanical design. Not drawn: the antifoam, inoculum and sample connections, which a real fermenter has and which would be isolated like the other lines. The two filter housings are drawn between the blind and the vessel for simplicity. In the table of proportions below, most rows measure the mesh against the very figure the model was built from, so they confirm that the drawing keeps the numbers of Ex 15.6; only the disc diameter is set against a band the book gives (0.66 to 0.75 D), and the blade width, blade length and sparger ring against the ratios in Paul et al.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §15.3.4, p. 513; §15.5, p. 524; §15.9.3–15.9.8, pp. 560–570; Fig. 15.49, p. 560; Fig. 15.53, p. 566; Table 15.15, p. 567; Ex 15.6, pp. 570–574; §7.5, p. 252; Table 7.2, p. 254; §19.18, pp. 937–938.',
    'Paul, E. L., Atiemo-Obeng, V. A., &amp; Kresta, S. M. (Eds.). (2004). <i>Handbook of industrial mixing: Science and practice</i>. Wiley. pp. 350, 356, 596, 601, 1071–1076, 1081–1090, 1095–1101, 1113, 1268, 1280–1283, 1296, 1303, 1311–1313.',
    'Green, D. W., &amp; Perry, R. H. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Table 2-123, p. 2-130.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 10.3, pp. 259–260; Sec. 11.4–11.5, pp. 291–295.',
    'BP. (2004). <i>Hazards of steam</i> (BP Process Safety Series). pp. 15, 19, 28.',
    'BP Pakistan Exploration &amp; Production Inc. <i>Lifting operations</i> (PRO/SFTY/017). §§ 7.1, 7.2, 7.4, p. 11.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)–(e), pp. 472–473. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494; 1910.146 (d)(4), p. 472; non-mandatory appendix on entry into tanks, p. 482.',
  ],
};
void [f1, HC, J0, DA, YC1, nzTop, XE, RH];
