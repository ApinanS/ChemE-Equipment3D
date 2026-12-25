// Globe control valve — Equipment3D item 23 (B6)
// Valve drawn: the NPS 4 Class 300 globe valve with equal-percentage cage of Emerson, Control Valve Handbook (5th ed.), §5.8.4, in an 8-inch line with reducers.
// Part names after the handbook's figures. Trim balance, fail action, actuator size, block valves, blinds, bleeds, bypass and all sizes not named on the cards are the author's (visual).
import * as M from './model.js';
import * as S from './shared.js';
import { T, TW, EH, BA, DEF, LIVE0, f1, num, LIVE } from './shared.js';
import { parts, YSEAT, XVC, XPOS } from './parts.js';
import { whatIf as WI, proportions, about, CASES, WIHIDE } from './about.js';
import { fieldSteps, faults, quiz, BLINDED, AIROFF, FLIFT } from './field.js';

const { XF, TRAVEL, XT, XE, ZB, SP, YDP, YTOP, YCN, HCN } = S;

// ---------- flow paths ----------
const PATHS = [
  { color: 0x0ea5e9, n: 70, pts: [[-XE, 0, 0], [-XF, 0, 0], [-0.125, 0.012, 0], [-0.088, 0.050, 0], [-0.064, 0.036, 0], [-0.034, 0.022, 0], [-0.012, -0.012, 0], [0, -0.060, 0], [0.050, -0.072, 0], [0.110, -0.030, 0], [XF, 0, 0], [XE, 0, 0]], wi: p => Math.abs(p.x) < XF + 0.04 },   // 0 process liquid: in through the cage windows, down through the seat ring
  { color: 0x0ea5e9, n: 60, pts: [[-XE, 0, 0], [-XT, 0, 0], [-XT, 0, ZB], [XT, 0, ZB], [XT, 0, 0], [XE, 0, 0]] },                                                                                                                             // 1 bypass (only while the control valve is out of service)
  { color: 0xf59e0b, n: 16, pts: [[XPOS, 0.19, -0.32], [XPOS, 0.19, 0], [XPOS, YCN + HCN / 2, 0], [XPOS, 0.84, 0], [-0.15, 0.84, 0], [-0.15, 0.88, 0]] },                                                                                     // 2 instrument air to the actuator
];

// ---------- performance panel ----------
const P = { ...DEF, tab: 'live' }, VV = M.VALVES, EM = M.EM;
const fmt = v => Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : Math.abs(v) < 0.01 ? v.toExponential(3) : +v.toPrecision(4) + '';
const FIX = T('คงที่', 'fixed'), AUR = T(' ช่วงเป็นของผู้จัดทำ', '; range by the author'), AUT = T('ผู้จัดทำเลือก', 'Author’s choice');
const CLS = M.SEATCLASS, PK = [T('PTFE ชุดเดียว', 'single PTFE'), T('PTFE สองชุด', 'double PTFE'), T('graphite', 'graphite')];
const r = (sym, unit, def, range, src) => ({ sym, unit, def, range, src });
const INPUTS = [
  r(T('ส่วนที่ 1: อัตราไหล', 'Part 1: flow rate'), 'm³/h', '0.2', '0.05–1', T(TW + 'Ex 20.13, p. 996' + AUR.th, TW + 'Ex 20.13, p. 996' + AUR.en)),
  r(T('ส่วนที่ 1: ความถ่วงจำเพาะ', 'Part 1: specific gravity'), '–', '1.03', '0.7–1.3', T(TW + 'Ex 20.13, p. 996 (สารละลายกลูโคสในน้ำที่ 40 °C)' + AUR.th, TW + 'Ex 20.13, p. 996 (glucose solution in water at 40 °C)' + AUR.en)),
  r(T('ส่วนที่ 1: ความดันลดคร่อมวาล์ว', 'Part 1: pressure drop across the valve'), 'bar', '1.25', '0.5–3', T(TW + 'Ex 20.13, p. 996' + AUR.th, TW + 'Ex 20.13, p. 996' + AUR.en)),
  r(T('ส่วนที่ 1: กฎเผื่อขนาด', 'Part 1: allowance rule'), '–', '2 ×', '2 × · 1.3/0.7', TW + '§20.11, pp. 995–996'),
  r(T('ส่วนที่ 1: ความดันลดของส่วนอื่นในระบบ', 'Part 1: pressure drop in the rest of the system'), 'bar', '2.5', '0.5–6', T('ผู้จัดทำกำหนด โจทย์ไม่ให้ค่า ใช้เทียบกับเกณฑ์ 30 % ของ ' + TW + 'p. 995', 'Set by the author; the example gives none. Used against the 30 % guideline of ' + TW + 'p. 995')),
  r(T('ส่วนที่ 2: อัตราไหล', 'Part 2: flow rate'), 'US gpm', '800', '200–1400', T(EH + '§5.8.4, p. 102' + AUR.th, EH + '§5.8.4, p. 102' + AUR.en)),
  r(T('ส่วนที่ 2: ความดันลด', 'Part 2: pressure drop'), 'psi', '25', '5–250', T(EH + '§5.8.4, p. 102' + AUR.th, EH + '§5.8.4, p. 102' + AUR.en)),
  r(T('ส่วนที่ 2: ความถ่วงจำเพาะ', 'Part 2: specific gravity'), '–', '0.50', '0.4–1.1', T(EH + '§5.8.4, p. 102' + AUR.th, EH + '§5.8.4, p. 102' + AUR.en)),
  r(T('ส่วนที่ 2: ความดันไอ', 'Part 2: vapor pressure'), 'psia', '124.3', '5–250', T(EH + '§5.8.4, p. 102' + AUR.th, EH + '§5.8.4, p. 102' + AUR.en)),
  r(T('ส่วนที่ 2: ขนาดวาล์ว', 'Part 2: valve size'), 'NPS', '4', '2 · 3 · 4 · 6', T(EH + 'NPS 3 และ 4 จากตัวอย่าง pp. 102–103, NPS 2 และ 6 จากตาราง p. 109', EH + 'NPS 3 and 4 from the example, pp. 102–103; NPS 2 and 6 from the table, p. 109')),
  r(T('ส่วนที่ 2: ข้อลดติดกับวาล์ว', 'Part 2: reducers on the valve'), '–', T('มี', 'yes'), T('มี · ไม่มี', 'yes · no'), EH + 'pp. 100–102'),
  r(T('ส่วนที่ 3: คุณลักษณะการไหล', 'Part 3: flow characteristic'), '–', 'equal-percentage', 'linear · equal-percentage', T(BA + 'pp. 29–30; ' + EH + 'p. 69', BA + 'pp. 29–30; ' + EH + 'p. 69')),
  r(T('ส่วนที่ 3: rangeability R', 'Part 3: rangeability R'), '–', '50', '20–50', T(TW + 'p. 996 (ช่วงทั่วไป 20 ถึง 50)', TW + 'p. 996 (typical range 20 to 50)')),
  r(T('ส่วนที่ 3: plug', 'Part 3: plug'), '–', 'balanced', 'balanced · unbalanced', T(EH + 'Fig 5.2, p. 111 (พื้นที่ไม่สมดุล)', EH + 'Fig 5.2, p. 111 (unbalance areas)')),
  r(T('ส่วนที่ 3: ระดับการรั่วของบ่า', 'Part 3: seat leakage class'), '–', 'IV', CLS.join(' · '), T(EH + 'pp. 95, 112 (แรงกดบ่าที่แนะนำ)', EH + 'pp. 95, 112 (recommended seat load)')),
  r(T('ส่วนที่ 3: packing', 'Part 3: packing'), '–', T('PTFE ชุดเดียว', 'single PTFE'), T('PTFE ชุดเดียว · สองชุด · graphite', 'single PTFE · double PTFE · graphite'), T(EH + 'Fig 5.5, p. 113 (ก้าน 3/4 นิ้ว Class 300 ผู้จัดทำอ่านจากตารางในรูป)', EH + 'Fig 5.5, p. 113 (3/4 inch stem, Class 300; read from the table in the figure by the author)')),
  r(T('ส่วนที่ 3: พื้นที่ไดอะแฟรม', 'Part 3: diaphragm area'), 'in²', '150', '50–250', T(AUT.th + ' ตัวอย่างในคู่มือใช้ 100 in² (' + EH + 'p. 114)', AUT.en + '; the handbook’s example uses 100 in² (' + EH + 'p. 114)')),
  r(T('ส่วนที่ 3: bench set ค่าล่าง · ค่าบน', 'Part 3: bench set, lower · upper'), 'psig', '6 · 15', '3–12 · 9–30', T(EH + 'p. 114' + AUR.th, EH + 'p. 114' + AUR.en)),
  r(T('ส่วนที่ 3: ความดันลมต่ำสุดจากตัวควบคุม · ลมจ่าย', 'Part 3: lowest controller output · air supply'), 'psig', '0 · 20', '0–3 · 15–35', T(AUT.th + ' (' + EH + 'p. 114 ใช้ช่วง 3 ถึง 15 psig)', AUT.en + ' (' + EH + 'p. 114 uses a 3 to 15 psig range)')),
  r(T('ค่าคงที่ ส่วนที่ 1: N ของสมการ 20.32', 'Fixed, part 1: N of Eq 20.32'), '–', '0.865', FIX, T(TW + 'p. 996 (Q เป็น m³/h และ ΔP เป็น bar)', TW + 'p. 996 (Q in m³/h, ΔP in bar)')),
  r(T('ค่าคงที่ ส่วนที่ 2: P<sub>1</sub> · P<sub>c</sub> · ท่อ', 'Fixed, part 2: P<sub>1</sub> · P<sub>c</sub> · line'), 'psia · psia · in', '314.7 · 616.3 · 7.98', FIX, EH + '§5.8.4, p. 102'),
  r(T('ค่าคงที่ ส่วนที่ 2: N<sub>1</sub> · N<sub>2</sub>', 'Fixed, part 2: N<sub>1</sub> · N<sub>2</sub>'), '–', '1.0 · 890', FIX, T(EH + 'p. 99 (gpm, psia, นิ้ว)', EH + 'p. 99 (gpm, psia, inch)')),
  r(T('ค่าคงที่ ส่วนที่ 2: C<sub>v</sub> · F<sub>L</sub> ของวาล์ว NPS 2 · 3 · 4 · 6', 'Fixed, part 2: C<sub>v</sub> · F<sub>L</sub> of the NPS 2 · 3 · 4 · 6 valves'), '–', VV.map(v => `${v.Cv} · ${v.FL}`).join(' | '), FIX, EH + 'pp. 102–103, 109'),
  r(T('ค่าคงที่ ส่วนที่ 3: port · ระยะเคลื่อน ของ NPS 4', 'Fixed, part 3: port · travel of NPS 4'), 'in', '4-3/8 · 2', FIX, EH + 'p. 109'),
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดวาล์ว การเปิด และแรงของตัวขับ (คำนวณสด)' : 'Valve sizing, opening and actuator force (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th', L2 = (a, b) => th ? a : b;
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[L2('ตามตัวอย่าง', 'The examples'), DEF], [L2('NPS 3 (เล็กไป)', 'NPS 3 (too small)'), { ...DEF, vi: 1 }], [L2('NPS 6 (ใหญ่ขึ้นหนึ่งขั้น)', 'NPS 6 (next size up)'), { ...DEF, vi: 3 }], [L2('ΔP 200 psi', 'ΔP 200 psi'), { ...DEF, dP: 200 }], [L2('plug ไม่สมดุล', 'Unbalanced plug'), { ...DEF, bal: 0 }], [L2('ตัวขับ 100 in²', '100 in² actuator'), { ...DEF, area: 100 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  const mk = () => { const c = document.createElement('div'); c.className = 'eq-ctl'; return c; }, c1 = mk(), c2 = mk(), c3 = mk();
  const add = (box_, a, b, k, lo, hi, s, f) => ctl(box_, th ? a : b, P[k], lo, hi, s, f, v => { P[k] = v; upd(); });
  add(c1, 'อัตราไหล', 'Flow rate', 'Q', 0.05, 1, 0.05, v => v.toFixed(2) + ' m³/h');
  add(c1, 'ความถ่วงจำเพาะ', 'Specific gravity', 'SG1', 0.7, 1.3, 0.01, v => v.toFixed(2));
  add(c1, 'ความดันลดคร่อมวาล์ว', 'Pressure drop across the valve', 'dP1', 0.5, 3, 0.05, v => v.toFixed(2) + ' bar');
  add(c1, 'กฎเผื่อขนาด', 'Allowance rule', 'rule', 0, 1, 1, v => v ? '1.3 / 0.7' : '2 ×');
  add(c1, 'ความดันลดส่วนอื่นของระบบ', 'Rest of the system', 'dPsys', 0.5, 6, 0.1, v => v.toFixed(1) + ' bar');
  add(c2, 'อัตราไหล', 'Flow rate', 'q', 200, 1400, 25, v => v + ' gpm');
  add(c2, 'ความดันลด', 'Pressure drop', 'dP', 5, 250, 5, v => v + ' psi');
  add(c2, 'ความถ่วงจำเพาะ', 'Specific gravity', 'SG', 0.4, 1.1, 0.01, v => v.toFixed(2));
  add(c2, 'ความดันไอ', 'Vapor pressure', 'Pv', 5, 250, 0.1, v => v.toFixed(1) + ' psia');
  add(c2, 'ขนาดวาล์ว', 'Valve size', 'vi', 0, 3, 1, v => 'NPS ' + VV[v].nps);
  add(c2, 'ข้อลดติดกับวาล์ว', 'Reducers on the valve', 'red', 0, 1, 1, v => v ? L2('มี (ท่อ 8 นิ้ว)', 'yes (8 inch line)') : L2('ไม่มี (ท่อขนาดเท่าวาล์ว)', 'no (line-size valve)'));
  add(c3, 'คุณลักษณะการไหล', 'Flow characteristic', 'kind', 0, 1, 1, v => v ? 'equal-percentage' : 'linear');
  add(c3, 'rangeability R', 'Rangeability R', 'R', 20, 50, 1, v => v + '');
  add(c3, 'plug', 'Plug', 'bal', 0, 1, 1, v => v ? 'balanced' : 'unbalanced');
  add(c3, 'ระดับการรั่วของบ่า', 'Seat leakage class', 'cls', 0, 3, 1, v => 'Class ' + CLS[v]);
  add(c3, 'packing', 'Packing', 'pack', 0, 2, 1, v => api.L(PK[v]));
  add(c3, 'พื้นที่ไดอะแฟรม', 'Diaphragm area', 'area', 50, 250, 5, v => v + ' in²');
  add(c3, 'bench set ค่าล่าง', 'Lower bench set', 'bsLo', 3, 12, 0.5, v => v.toFixed(1) + ' psig');
  add(c3, 'bench set ค่าบน', 'Upper bench set', 'bsHi', 9, 30, 0.5, v => v.toFixed(1) + ' psig');
  add(c3, 'ลมต่ำสุดจากตัวควบคุม', 'Lowest controller output', 'pMin', 0, 3, 0.5, v => v.toFixed(1) + ' psig');
  add(c3, 'ลมจ่าย', 'Air supply', 'supply', 15, 35, 1, v => v + ' psig');
  const o1 = document.createElement('div'), o2 = document.createElement('div'), o3 = document.createElement('div'), cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart';
  panel.appendChild(pre);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 1: Towler & Sinnott Ex 20.13 (วาล์วเล็กสำหรับสารละลายกลูโคสที่ป้อนถังหมัก)', 'Part 1: Towler & Sinnott Ex 20.13 (a small valve for a glucose feed to a fermenter)')}</h3>`); panel.append(c1, o1);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 2: Emerson §5.8.4 (โพรเพนเหลว วาล์วที่วาด)', 'Part 2: Emerson §5.8.4 (liquid propane; the valve drawn)')}</h3>`); panel.append(c2, o2, cv);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 3 (ผู้จัดทำเพิ่ม): การเปิดของวาล์วและแรงของตัวขับ', 'Part 3 (added by the author): valve opening and actuator force')}</h3>`); panel.append(c3, o3, cv2);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `ส่วนที่ 1 ใช้สมการ 20.32 และกฎเผื่อขนาดของ Towler & Sinnott (2022) §20.11, pp. 995–996 ส่วนที่ 2 เดินตามขั้นของ Emerson (2019) §5.8, pp. 98–103 ซึ่งเป็นวิธีของ ANSI/ISA-75.01.01 (IEC 60534-2-1 Mod) สำหรับของเหลว โดยใช้ C<sub>v</sub> ที่พิกัดของวาล์วในการหา F<sub>P</sub> และ F<sub>LP</sub> เหมือนตัวอย่างในคู่มือ ไม่ได้คำนวณวนซ้ำ และไม่ได้แก้ผลของความหนืด (คู่มือระบุว่าวิธีนี้ใช้กับของไหลแบบ Newtonian สมมติการไหลแบบปั่นป่วนเต็มที่ และของไหลหนืดมากต้องพิจารณาเพิ่ม, pp. 97–98) ส่วนที่ 3 เป็นของผู้จัดทำ: ใช้นิยามคุณลักษณะ linear และ equal-percentage (Baumann 2019, pp. 29–30) กับ rangeability จาก Towler p. 996 และวิธีหาแรงของ Emerson §5.11, pp. 111–114 ไม่ได้ตรวจการโก่งของก้านและแรงพลวัตของของไหล ทั้งสองตัวอย่างเป็นวาล์วคนละตัว: ส่วนที่ 1 เป็นวาล์วเล็กมาก (C<sub>v</sub> ประมาณ 0.4) ส่วนที่ 2 และ 3 เป็นวาล์ว NPS 4 ที่วาด plug ในภาพขยับตามค่าการเปิดของส่วนที่ 3`
    : `Part 1 uses Eq 20.32 and the allowance rules of Towler & Sinnott (2022) §20.11, pp. 995–996. Part 2 follows the steps of Emerson (2019) §5.8, pp. 98–103, the ANSI/ISA-75.01.01 (IEC 60534-2-1 Mod) method for liquids. Like the handbook’s example it takes the rated C<sub>v</sub> of the valve to find F<sub>P</sub> and F<sub>LP</sub>, without iteration, and it applies no viscosity correction (the handbook gives the method for Newtonian fluids, assumes fully turbulent flow, and says that high-viscosity fluids need additional considerations, pp. 97–98). Part 3 is the author’s: it combines the definitions of the linear and equal-percentage characteristics (Baumann 2019, pp. 29–30) with the rangeability of Towler p. 996 and the force method of Emerson §5.11, pp. 111–114. Stem buckling and dynamic fluid forces are not checked. The two examples are different valves: part 1 is a very small one (C<sub>v</sub> about 0.4); parts 2 and 3 are the NPS 4 valve drawn. The plug in the picture follows the opening of part 3.`}</div>`);
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, fl = h.flags, v = h.v, pc = x => (x * 100).toFixed(1) + ' %';
    o1.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('C<sub>v</sub> ที่อัตราไหลออกแบบ (สมการ 20.32)', 'C<sub>v</sub> at the design flow (Eq 20.32)')}</td><td>${h.cv1.toFixed(4)}</td></tr>
      <tr><td>${L2('ตัวคูณเผื่อ', 'Allowance factor')}</td><td>${h.f.toFixed(3)}</td></tr>
      <tr><td><b>${L2('C<sub>v</sub> ที่ต้องเลือก', 'C<sub>v</sub> to select')}</b></td><td><b>${h.sel1.toFixed(3)}</b></td></tr>
      <tr><td>${L2('การเปิดที่อัตราไหลออกแบบ: trim แบบ linear · แบบ equal-percentage (R = ' + P.R + ')', 'Opening at the design flow: linear trim · equal-percentage trim (R = ' + P.R + ')')}</td><td>${pc(h.x1Lin)} · ${pc(h.x1Eq)}</td></tr>
      <tr><td>${L2('ส่วนของความดันลดทั้งระบบที่ตกคร่อมวาล์ว', 'Share of the system pressure drop taken by the valve')}</td><td>${pc(h.share)}</td></tr></table>
      ${fl.lowDP ? w(L2('ความดันลดคร่อมวาล์วต่ำกว่า 100 kPa ซึ่งเป็นค่าต่ำสุดที่ Towler แนะนำ (p. 995)', 'The drop across the valve is below 100 kPa, the minimum Towler recommends (p. 995).')) : ''}
      ${fl.lowShare ? w(L2('วาล์วรับความดันลดไม่ถึง 30 % ของทั้งระบบ ต่ำกว่าเกณฑ์สำหรับการควบคุมที่ดี (p. 995)', 'The valve takes less than 30 % of the system pressure drop, below the guideline for good control (p. 995).')) : ''}
      <div class="eq-src">${L2('หนังสือกล่าวว่าตัวคูณ 2 ทำให้วาล์วเปิดประมาณ 50 % ที่อัตราไหลออกแบบ ซึ่งตรงกับ trim แบบ linear เท่านั้น ถ้าเป็น equal-percentage วาล์วจะเปิดมากกว่านั้น ตามตัวเลขในแถวด้านบน (ข้อสังเกตของผู้จัดทำ)', 'The book says a factor of 2 leaves the valve about 50 % open at the design flow. That holds for linear trim only; an equal-percentage valve would be further open, as the row above shows (author’s remark).')}</div>`;
    o2.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('วาล์ว: C<sub>v</sub> ที่พิกัด · F<sub>L</sub> · ขนาดท่อ', 'Valve: rated C<sub>v</sub> · F<sub>L</sub> · line size')}</td><td>${v.Cv} · ${v.FL} · ${h.D.toFixed(2)} in</td></tr>
      <tr><td>ΣK · F<sub>P</sub> · F<sub>LP</sub></td><td>${h.sumK.toFixed(3)} · ${h.FP.toFixed(3)} · ${h.FLP.toFixed(3)}</td></tr>
      <tr><td>F<sub>F</sub></td><td>${h.FF.toFixed(3)}</td></tr>
      <tr><td>ΔP<sub>choked</sub></td><td>${h.dPch.toFixed(1)} psi (${(h.dPchSI / 100).toFixed(1)} bar)</td></tr>
      <tr><td>${L2('ความดันลดที่ใช้คำนวณขนาด', 'Sizing pressure drop')}</td><td>${h.dPs.toFixed(1)} psi</td></tr>
      <tr><td><b>${L2('C<sub>v</sub> ที่ต้องการ', 'Required C<sub>v</sub>')}</b></td><td><b>${h.Cv.toFixed(1)}</b> (${pc(h.rel)} ${L2('ของพิกัด', 'of rated')})</td></tr>
      <tr><td>${L2('อัตราไหล · ความดันขาออก', 'Flow · outlet pressure')}</td><td>${h.qSI.toFixed(0)} m³/h · ${h.P2.toFixed(1)} psia</td></tr>
      <tr><td>C<sub>v</sub>/d²</td><td>${h.cvd2.toFixed(1)}</td></tr></table>
      ${fl.over ? w(L2('C<sub>v</sub> ที่ต้องการสูงกว่าพิกัดของวาล์ว วาล์วเล็กเกินไป ต้องเลือกขนาดใหญ่ขึ้น (ขั้นเดียวกับที่คู่มือทำกับ NPS 3, p. 103)', 'The required C<sub>v</sub> is above the rating: the valve is too small and the next size is tried (the step the handbook takes with NPS 3, p. 103).')) : ''}
      ${fl.flash ? w(fl.choked ? L2('ความดันขาออกไม่สูงกว่าความดันไอ: flashing และการไหลถูก choke ที่ ΔP<sub>choked</sub> (pp. 101, 117)', 'The outlet pressure is not above the vapor pressure: flashing, and the flow is choked at ΔP<sub>choked</sub> (pp. 101, 117).') : L2('ความดันขาออกไม่สูงกว่าความดันไอ: flashing (p. 117) ความดันลดยังไม่ถึง ΔP<sub>choked</sub> ที่คำนวณได้ จึงยังไม่ได้คิดว่า choke', 'The outlet pressure is not above the vapor pressure: flashing (p. 117). The drop is still below the calculated ΔP<sub>choked</sub>, so the sizing does not treat the flow as choked.')) : fl.cavit ? w(L2('ความดันลดถึง ΔP<sub>choked</sub> และความดันขาออกสูงกว่าความดันไอ: การไหล choke และมี cavitation (pp. 101, 116–117)', 'The drop has reached ΔP<sub>choked</sub> and the outlet pressure is above the vapor pressure: choked flow with cavitation (pp. 101, 116–117).')) : ''}
      ${fl.cvd2 ? w(L2('C<sub>v</sub>/d² ไม่ต่ำกว่า 30 อยู่นอกขอบเขตที่มาตรฐานรองรับ (p. 98)', 'C<sub>v</sub>/d² is not below 30, outside the range the standard covers (p. 98).')) : ''}
      <div class="eq-src">${L2(`ตารางใน p. 109 ให้ C<sub>v</sub> ${M.TABLE4.Cv} และ F<sub>L</sub> ${M.TABLE4.FL} สำหรับ NPS 4 แบบ equal-percentage แต่ตัวอย่างใน p. 103 ใช้ ${VV[2].Cv} และ ${VV[2].FL} หน้านี้ใช้ค่าของตัวอย่างสำหรับ NPS 3 และ 4`, `The table on p. 109 lists C<sub>v</sub> ${M.TABLE4.Cv} and F<sub>L</sub> ${M.TABLE4.FL} for the NPS 4 equal-percentage valve, whereas the example on p. 103 uses ${VV[2].Cv} and ${VV[2].FL}. This page takes the example’s values for NPS 3 and 4.`)}</div>`;
    o3.innerHTML = `<table class="eq-kv">
      <tr><td><b>${L2('การเปิดของวาล์ว', 'Valve opening')}</b></td><td><b>${fl.over ? '–' : pc(h.x)}</b> (linear ${pc(h.xLin)} · equal-percentage ${pc(h.xEq)})</td></tr>
      <tr><td>${L2('ระยะยกของ plug', 'Plug lift')}</td><td>${fl.over ? '–' : `${h.lift.toFixed(2)} in (${(h.lift * M.IN).toFixed(1)} mm) ${L2('จาก', 'of')} ${v.travel} in`}</td></tr>
      <tr><td>${L2('A แรงไม่สมดุลตอนปิด', 'A unbalance force when shut')}</td><td>${h.dPshut.toFixed(0)} psi × ${h.au} in² = ${h.A.toFixed(0)} lbf</td></tr>
      <tr><td>${L2('B แรงกดบ่า', 'B seat load')}</td><td>${h.load} lb/in × π × ${v.port} in = ${h.B.toFixed(0)} lbf</td></tr>
      <tr><td>${L2('C ความเสียดทานของ packing', 'C packing friction')}</td><td>${h.C} lbf</td></tr>
      <tr><td><b>${L2('แรงรวมที่ต้องใช้ A + B + C (p. 111)', 'Total force required, A + B + C (p. 111)')}</b></td><td><b>${h.need.toFixed(0)} lbf</b> (${(h.needN / 1000).toFixed(2)} kN)</td></tr>
      <tr><td>${L2('แรงปิดที่สปริงมีให้', 'Closing force from the spring')}</td><td>(${P.bsLo} − ${P.pMin}) psi × ${P.area} in² = ${h.avail.toFixed(0)} lbf</td></tr>
      <tr><td>${L2('ลมที่ต้องใช้ยก plug ออกจากบ่า (ผู้จัดทำ)', 'Air needed to lift the plug off the seat (author’s)')}</td><td>${P.bsLo} + (${h.A.toFixed(0)} + ${h.C}) / ${P.area} = ${h.pOff.toFixed(1)} psig</td></tr>
      <tr><td>${L2('ลมที่ต้องใช้เปิดสุด', 'Air needed to open fully')}</td><td>${h.pOpen.toFixed(1)} psig</td></tr></table>
      ${fl.lowTravel ? w(L2('วาล์วเปิดไม่ถึง 10 %: ทำงานใกล้บ่า ควบคุมยากและบ่าสึกเร็ว วาล์วใหญ่เกินไป (เกณฑ์ 10 % เป็นของผู้จัดทำ; Emerson p. 46)', 'The valve is less than 10 % open: it works near the seat, controls poorly and wears its seat. It is oversized (the 10 % mark is the author’s; Emerson p. 46).')) : ''}
      ${!fl.over && !fl.lowTravel && h.rel < 0.5 ? w(L2(`C<sub>v</sub> ที่ต้องใช้คือ ${pc(h.rel)} ของพิกัด ถ้า trim เป็นแบบ linear จะเปิดเพียง ${pc(h.xLin)} ให้ตรวจว่าขนาดที่เล็กกว่าหนึ่งขั้นพอหรือไม่ กฎเผื่อของ Towler (pp. 995–996) ให้ค่า C<sub>v</sub> ขั้นต่ำแต่ไม่ได้ให้ค่าสูงสุด ในตัวอย่างของคู่มือกฎนี้จึงให้ NPS 6 ส่วน Emerson เลือก NPS 4 สำหรับอัตราไหลปัจจุบัน (ข้อสังเกตของผู้จัดทำ; Emerson pp. 46, 102–103)`, `The required C<sub>v</sub> is ${pc(h.rel)} of the rating: with linear trim it would be only ${pc(h.xLin)} open. Check whether the next smaller size would do. Towler’s margin (pp. 995–996) sets a least C<sub>v</sub> but no upper limit; in the handbook’s example it leads to NPS 6, while Emerson takes NPS 4 for the present flow (author’s remark; Emerson pp. 46, 102–103).`)) : ''}
      ${fl.weak ? w(P.bal ? L2('สปริงให้แรงน้อยกว่าแรงรวมที่ต้องใช้ ต้องใช้ตัวขับใหญ่ขึ้นหรือ bench set สูงขึ้น (p. 114)', 'The spring supplies less than the total force required: a larger actuator or a higher bench set is needed (p. 114).') : L2('ตามผลรวม A + B + C ของคู่มือ สปริงให้แรงไม่พอ (p. 114) แต่ในวาล์วที่วาด ของไหลเข้าทางด้านบนของ plug ความดันขาเข้าจึงกด plug แบบ unbalanced ลงบนบ่า แรง A จึงช่วยปิดและไปเพิ่มลมที่ต้องใช้ยก plug ออกจากบ่าแทน ดูค่าลมข้างบน (ข้อสังเกตของผู้จัดทำ)', 'By the handbook’s sum A + B + C the spring is too weak (p. 114). In the valve drawn, however, the flow enters above the plug, so the inlet pressure presses an unbalanced plug onto its seat: force A then helps to close, and it adds to the air needed to lift the plug off the seat instead; see the air figure above (author’s remark).')) : ''}
      ${fl.lowSupply ? w(L2('ลมจ่ายต่ำกว่าที่ต้องใช้ยก plug ออกจากบ่าหรือเปิดสุด', 'The air supply is below what lifting the plug off the seat or full opening needs.')) : ''}
      ${P.bsHi <= P.bsLo ? w(L2('bench set ค่าบนต้องสูงกว่าค่าล่าง', 'The upper bench set must be above the lower.')) : ''}
      <div class="eq-src">${L2(`วาล์วที่วาดมี plug แบบ balanced ถ้าเลือก unbalanced พื้นที่ไม่สมดุลของ port นี้เพิ่มจาก ${M.UNB[4.375][1]} เป็น ${M.UNB[4.375][0]} in² (Fig 5.2) ซึ่งภาพไม่ได้เปลี่ยนตาม แรง A คิดที่ความดันขาเข้าเต็มและขาออกเป็นบรรยากาศ (สมมติฐานของผู้จัดทำ) คู่มือรวม A เข้าในแรงที่ต้องใช้โดยไม่แยกทิศ ส่วนค่าลมที่ใช้ยก plug ออกจากบ่าเป็นของผู้จัดทำ คิดตามทิศการไหลที่วาด สำหรับ plug แบบ unbalanced ความดันขาเข้ากด plug ลงบนบ่า ลมจึงต้องชนะ bench set ค่าล่าง แรง A และความเสียดทานของ packing สำหรับ plug แบบ balanced แรง A มีค่าน้อย ทิศของแรงนี้ขึ้นกับเส้นผ่านศูนย์กลางของซีลเทียบกับ port จึงบวกเข้าไว้ให้อยู่ด้านปลอดภัย แรงปิดคิดแบบตัวอย่างใน p. 114 คือผลต่างระหว่าง bench set ค่าล่างกับความดันลมต่ำสุด คูณพื้นที่ไดอะแฟรม`, `The valve drawn has a balanced plug. With “unbalanced” the unbalance area of this port rises from ${M.UNB[4.375][1]} to ${M.UNB[4.375][0]} in² (Fig 5.2); the picture does not change. Force A takes the full inlet pressure with the outlet at atmosphere (author’s assumption). The handbook adds A to the force required without regard to direction. The air needed to lift the plug off the seat is the author’s, for the flow direction drawn. With an unbalanced plug the inlet pressure presses the plug onto the seat, so the air must overcome the lower bench set, force A and the packing friction. With a balanced plug A is small and its direction depends on the seal diameter against the port diameter; it is added to stay on the safe side. The closing force follows the example on p. 114: the lower bench set less the lowest air pressure, times the diaphragm area.`)}</div>`;
    // flow through the fully open valve against pressure drop: rises with the square root, then stays at the choked value
    const qAt = d => EM.N1 * h.FP * v.Cv * Math.sqrt(Math.min(d, h.dPch) / P.SG), xm = 250, pts = Array.from({ length: 126 }, (_, i) => [i * 2, qAt(i * 2)]), top = Math.ceil(Math.max(qAt(xm), P.q) * 1.15 / 200) * 200;
    api.drawChart(cv, { x: [0, xm], y: [0, top], xLabel: L2('ความดันลดคร่อมวาล์ว, psi', 'Pressure drop across the valve, psi'), yLabel: L2('อัตราไหล, gpm', 'Flow, gpm'),
      series: [{ pts, color: '#0284c7', label: L2('วาล์วเปิดสุด', 'valve fully open') }, { pts: [[h.dPch, 0], [h.dPch, top]], color: '#dc2626', label: 'ΔP choked', dash: [5, 4] }], points: [{ x: P.dP, y: P.q, color: '#111827', label: L2('จุดทำงาน', 'duty') }] });
    const lin = Array.from({ length: 51 }, (_, i) => [i * 2, i * 2]), eq = Array.from({ length: 51 }, (_, i) => [i * 2, 100 * P.R ** (i / 50 - 1)]);
    api.drawChart(cv2, { x: [0, 100], y: [0, 100], xLabel: L2('ระยะเคลื่อน, %', 'Travel, %'), yLabel: L2('C<sub>v</sub>, % ของพิกัด', 'Cv, % of rated').replace(/<[^>]+>/g, ''),
      series: [{ pts: lin, color: '#6b7280', label: 'linear' }, { pts: eq, color: '#0d9488', label: 'equal-percentage, R = ' + P.R }], points: fl.over ? [] : [{ x: h.x * 100, y: h.rel * 100, color: '#111827', label: pc(h.x) }] });
    LIVE.perf = { lift: fl.over ? 1 : h.x };
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<p>${th ? `ค่าที่โปรแกรมคำนวณเทียบกับค่าที่พิมพ์ใน Towler & Sinnott (2022) Ex 20.13, p. 996 (ข้อ T) และ Emerson (2019) §5.8.4, pp. 102–103 กับ §5.11, pp. 111–114 (ข้อ E และ A) ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % ข้อที่มี b คำนวณซ้ำจากค่ากลางที่หนังสือพิมพ์ ข้อที่ไม่ผ่านแสดงเป็น FAIL พร้อมเหตุผล ไม่มีการปรับค่าให้ตรง` : `Values computed by this page against those printed in Towler & Sinnott (2022) Ex 20.13, p. 996 (points T) and Emerson (2019) §5.8.4, pp. 102–103 and §5.11, pp. 111–114 (points E and A). ${ok} of ${tp.length} pass at a tolerance of 0.5 %. Points marked b recompute a step from the intermediate values the book prints. Points that miss are shown as FAIL with the reason; nothing is tuned to fit.`}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', Lx = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(q => `<tr><td>${Lx(q.sym)} · ${Lx(q.unit)}<br><span class="eq-src">${Lx(q.src)}</span></td><td>${Lx(q.def)} [${Lx(q.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
// camera close-ups: [target, distance, view direction, cutaway]
const VALVE = [[0, 0.38, 0], 2.7, [0.3, 0.18, 1]], ACTR = [[-0.1, 0.62, 0], 1.9, [-0.25, 0.15, 1]], LIFT = [[0, 0.80, 0], 4.2, [0.3, 0.15, 1]], BLINDS = [[0, 0.12, 0], 2.2, [0.3, 0.3, 1]], WORK = [[0, 0.40, 0.25], 3.0, [0.25, 0.40, 1]];
const FOCUS = [null, null, null, VALVE, BLINDS, ACTR, LIFT, WORK, WORK, WORK, WORK, ACTR, BLINDS, null];
const CUTS = fieldSteps.map(s => !!s.cut);
const FFOCUS = { pack: [[0, 0.30, 0], 0.9, [0.2, 0.15, 1], true], seat: [[0, 0.03, 0], 0.75, [0.15, 0.2, 1], true], cavit: [[0, 0.02, 0], 0.8, [0.2, 0.15, 1], true], over: [[0, 0.06, 0], 0.9, [0.15, 0.2, 1], true], air: [[-0.1, 0.72, 0], 1.7, [-0.3, 0.15, 1], true], travel: [[0.05, 0.50, 0], 1.3, [0.35, 0.1, 1], false] };
const INNER = ['seat', 'cage', 'plug', 'gaskets', 'packing', 'spring', 'diaphragm'];
let home = null, fly = null, cutWas = null, shown = null, flows = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i; }
function viewState(api, key, cut, f) {                                 // opens the cutaway where the subject is inside and restores it afterwards
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; if (api.S.cut !== cut) api.ui.setCut(cut); if (f) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0.startsWith('field')) LIVE.refit = 1.2; } else focusOn(api, null, true); }
}
function onFrame(api, dt) {
  const St = api.S, field = St.mode === 'field', perf = St.mode === 'perf' ? LIVE.perf : null, fault = St.mode === 'faults' ? LIVE.fault : null, s = LIVE.step, wi = St.mode === 'whatif' && St.view ? St.view.perf : null;
  const inner = St.mode === 'view' && !St.explodeTarget && INNER.includes(St.selected);
  viewState(api, fault ? 'f' + fault : field ? 'field' + (CUTS[s] ? 'c' : '') : perf ? 'perf' : inner ? 'inner' : null, fault ? FFOCUS[fault][3] : field ? CUTS[s] : true, fault ? FFOCUS[fault] : null);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (St.mode !== 'view' || St.selected || St.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (St.playing) LIVE.t += dt * St.speed; const t = LIVE.t, out = St.explode > 0.03;
  // plug lift as a fraction of the rated travel: live panel, fault case, field step, or the duty point of the example
  const want = wi ? wi.lift : perf ? perf.lift : fault ? (fault === 'travel' ? 0.5 + 0.5 * Math.sin(t * 0.8) : fault === 'air' ? 0.15 + 0.15 * Math.sin(t * 0.6) : FLIFT[fault]) : field ? (s <= 0 || s === 13 ? LIVE0.x : s === 11 ? 0.5 - 0.5 * Math.cos(t * 0.9) : 0) : LIVE0.x;
  const lift = LIVE.lift < 0 || dt === 0 || wi ? want : LIVE.lift + (want - LIVE.lift) * Math.min(1, dt * 4);
  if (lift !== LIVE.lift) { LIVE.lift = lift; const y = lift * TRAVEL; LIVE.move.forEach(o => { o.position.y = y; });
    if (LIVE.spring) LIVE.spring.scale.y = (LIVE.L0 - y) / LIVE.L0;
    if (LIVE.dia) { const y0 = YDP + 0.0115 + y; LIVE.dia.position.y = y0; LIVE.dia.scale.y = S.YRIM - y0; } }
  const bl = field && BLINDED[s]; LIVE.blinds.forEach(o => { o.position.z = bl ? -SP : 0; });
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  const iso = field && s >= 2 && s <= 12, byp = field && s >= 1 && s <= 12, noAir = field && AIROFF[s];
  flows.forEach((o, i) => { o.visible = !out && (i === 0 ? !iso && lift > 0.01 : wi ? false : i === 1 ? byp : !noAir); if (i === 0) o.scale.setScalar(wi ? wi.k : 1); });
  setScale(api, wi ? wi.k : 1);
  bubbles(api, wi && wi.bub, (St.viewAng ?? 0) / 6);
}
// bubbles below the seat ring in the choked cases of What if: they vanish on the way out (cavitation) or stay and grow (flashing); number and size are not calculated
function bubbles(api, kind, t) {
  if (!LIVE.bub) { if (!kind) return; const T3 = api.THREE; LIVE.bub = new T3.InstancedMesh(new T3.SphereGeometry(0.0032, 8, 6), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }), 170); LIVE.bub.frustumCulled = false; LIVE.bub.renderOrder = 6; api.scene.add(LIVE.bub);
    LIVE.bcv = new T3.CatmullRomCurve3([[-0.004, 0.004], [0.004, -0.030], [0.022, -0.066], [0.060, -0.070], [0.110, -0.032], [0.182, 0]].map(([x, y]) => new T3.Vector3(x, y, 0))); LIVE.bm = new T3.Matrix4(); }
  const o = LIVE.bub; o.visible = !!kind; if (!kind) return; const h = i => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); }, end = kind === 'cav' ? 0.55 : 1;
  for (let i = 0; i < 170; i++) { const u = (i / 170 + t * 0.35) % 1, s = kind === 'cav' ? Math.sin(Math.PI * u) * 1.25 : 0.7 + 1.1 * u, p = LIVE.bcv.getPoint(u * end), w = 0.020 + 0.016 * Math.min(1, u * end * 2); LIVE.bm.makeScale(s, s, s).setPosition(p.x + (h(i) - 0.5) * w, p.y + (h(i + 400) - 0.5) * 2 * w, -0.002 - h(i + 900) * w); o.setMatrixAt(i, LIVE.bm); }
  o.instanceMatrix.needsUpdate = true;
}
// NPS 3, 4 and 6 are the same model drawn at the ratio of their face-to-face lengths; NPS 6 fills the view
function setScale(api, k) { if (LIVE.k !== k) { LIVE.k = k; api.parts.forEach(p => { if (!WIHIDE.includes(p.def.id)) p.obj.scale.setScalar(k); }); } }
const whatIf = { ...WI, onFit: api => setScale(api, 1), toPerf: id => { Object.assign(P, DEF, CASES[id]); P.tab = 'live'; } };
// visibility that follows the mode at once, so that the engine frames the right parts on the way in and out of What if
function gate(o, on) { let own = o.visible; Object.defineProperty(o, 'visible', { get: () => own && on(), set: v => { own = v; }, configurable: true }); }
function setGates(api) { WIHIDE.forEach(k => gate(api.parts.get(k).obj, () => api.S.mode !== 'whatif')); api.frame(); }
function onClose() { LIVE.perf = null; }

export default {
  id: 'control-valve', kicker: T('Equipment3D · วาล์วควบคุม', 'Equipment3D · Control valve'),
  title: T('Globe Control Valve', 'Globe Control Valve'),
  subtitle: T('โมเดลเชิงสอน: วาล์ว globe NPS 4 Class 300 trim แบบ cage คุณลักษณะ equal-percentage ในท่อ 8 นิ้ว ตามตัวอย่าง §5.8.4 ของ Emerson Control Valve Handbook (ฉบับที่ 5) ตัวขับแบบสปริงกับไดอะแฟรมและ positioner · การคำนวณขนาดเทียบกับ Towler & Sinnott Ex 20.13 และตัวอย่างของ Emerson', 'Teaching model: an NPS 4 Class 300 globe valve with equal-percentage cage trim in an 8 inch line, after the example of §5.8.4 in the Emerson Control Valve Handbook (5th ed.), with a spring-and-diaphragm actuator and a positioner · sizing checked against Towler & Sinnott Ex 20.13 and the Emerson example'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจาก Emerson (2019) บทที่ 8, 29 CFR 1910.147 และ Kister (1990) Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม การใช้ blind กับงานนี้ ชุด bleed และการจัดวาง bypass เป็นของผู้จัดทำ สิ่งที่ไม่ได้วาด: ปลายทางของท่อ bleed และวาล์วตัดแยกที่ปลายด้านระบบรับ จุดต่อไนโตรเจน และตัวปรับความดันลมแบบมือ ให้ทำตามคู่มือของผู้ผลิตวาล์วและขั้นตอนของโรงงาน รวมทั้งมาตรฐานการตัดแยกและการไล่ของไหลไวไฟของโรงงาน', 'The order of the steps is the author’s, from Emerson (2019) chapter 8, 29 CFR 1910.147 and Kister (1990). Kister wrote for distillation columns and is applied here by analogy. The blinds on this job, the bleeds and the bypass arrangement are the author’s. Not drawn: where the bleed lines end and the isolating valve at their receiving-system end, the nitrogen connection, and the hand air regulator. Follow the valve maker’s manual and the site’s procedures, including its standards for isolation and for clearing flammable fluid.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.009, onStep, onFrame,
  init(api) { api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.shadow.normalBias = 0.02; }); const css = document.createElement('style'); css.textContent = '.eq-head{background:rgba(243,244,246,.80);border-radius:8px;box-shadow:0 0 0 6px rgba(243,244,246,.80)}'; document.head.appendChild(css); setGates(api); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[-XVC, 0.80, 0, 'blocks'], [XVC, 0.80, 0, 'blocks'], [XPOS, 0.245, 0.12, 'airvalve']], lotoScale: 0.5,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x64748b,
  viewDir: [0.3, 0.2, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: the valve is the NPS 4 Class 300 globe valve with an equal-percentage cage of the sizing example in Emerson §5.8.4, with reducers in an 8 inch line. Face-to-face length, port diameter, travel and line bore are from the handbook; part names follow its Figs 1.2, 1.3, 1.11, 1.12, 3.4, 3.15 and 3.20. It is not a drawing of any one product. The balanced plug, the fail-closed (air-to-open) action, the 150 in² diaphragm, the 3/4 inch stem, the body cavity and web, the cage windows, the positioner, the block valves, spectacle blinds, bleeds, gauges and bypass, and every size not named on a card are the author’s (visual). Not drawn: pipe plug of the bonnet, packing wipers, travel stops, vent of the upper diaphragm case, pressure taps, bleed destinations. The Towler example (Ex 20.13) is a different and much smaller valve; it is used for the calculation only.',
    'Emerson. (2019). <i>Control valve handbook</i> (5th ed.). Fisher Controls International LLC. Ch. 1, pp. 15–25; Ch. 2, pp. 35–37, 41–48; Ch. 3, pp. 51–62, 65, 69–72; Ch. 4, pp. 75–77; Ch. 5, pp. 87–88, 95–103, 109, 111–118, 126–128, 130; Ch. 8, pp. 159–167.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §20.5, p. 964; §20.11, pp. 995–996; Eq 20.32; Ex 20.13, p. 996.',
    'Baumann, H. D. (2019). <i>Fluid mechanics of control valves</i>. International Society of Automation. pp. 1–2, 5–9, 12, 18, 24, 29–31, 36, 52–53, 99, 101–102.',
    'Woods, D. R. (2007). <i>Rules of thumb in engineering practice</i>. Wiley-VCH. Appendix D, § 1.4, as recorded in Economics Studio (records W002, control valve, and W003, butterfly valve); the book itself was not read.',
    'BP. (2005). <i>Hazardous substances in refineries</i> (1st ed.). pp. 57–58.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 10.3, p. 259; Sec. 11.3–11.5, pp. 290–295.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), (f)(1), p. 494; (f)(3), pp. 494–495.',
  ],
};
void [f1, YSEAT, YTOP, XF];
