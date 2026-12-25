// Pressure vessel: tall column on a skirt — Equipment3D item 25 (F1)
// Vessel drawn: the distillation column of Towler & Sinnott (2022) Ex 14.2 and 14.3: 2 m × 50 m, hemispherical heads, five shell courses, 3 m skirt.
// Nozzles, manways, platforms, ladder and the test equipment are the author's (visual).
import * as M from './model.js';
import * as S from './shared.js';
import { T, TW, BW, KI, BI, OS, DEF, LIVE, num } from './shared.js';
import { parts } from './parts.js';
import { whatIf as WI, proportions, about, CASES } from './about.js';
import { hang, showStress } from './stress.js';
import { fieldSteps, faults, quiz, CUTS, BLIND_ON, RIG_ON, LEVEL, ALL } from './field.js';

const { R, YB, YT, NZ, MW, YBL, XBF, BLINDS, tagAt } = S;
const X2 = M.EX2, X3 = M.EX3, X1 = M.EX1, NC = M.NC;

// ---------- flow paths (process streams of the column in service; what happens on the plates is in the sieve-tray viewer) ----------
const PATHS = [
  { wi: () => false, color: 0x0d9488, n: 16, pts: [[3.4, 28, 0], [1.6, 28, 0], [0.4, 28, 0], [0.2, 27.4, 0]] },                                              // feed
  { wi: () => false, color: 0xf59e0b, n: 70, pts: [[0.3, 5.5, 0], [0.35, 30, 0], [0.15, 53.0, 0], [0, 54.6, 0], [0, 56.2, 0]] },                             // vapour up and out
  { wi: () => false, color: 0x0ea5e9, n: 70, pts: [[-0.3, 51.2, 0], [-0.35, 28, 0], [-0.15, 4, 0], [0, 2.2, 0], [0, 1.4, 0], [0.3, YBL, 0], [XBF, YBL, 0], [XBF + 0.9, YBL, 0]] },   // liquid down and out
  { wi: () => false, color: 0x0ea5e9, n: 14, pts: [[-3.2, 51.6, 0], [-1.6, 51.6, 0], [-0.4, 51.6, 0], [-0.3, 51.2, 0]] },                                    // reflux
  { wi: () => false, color: 0xf59e0b, n: 14, pts: [[-3.4, 4.6, 0], [-1.6, 4.6, 0], [-0.4, 4.6, 0], [0.3, 5.5, 0]] },                                         // reboiler return
];

// ---------- performance panel ----------
const P = { ...DEF, tab: 'live' };
const fmt = v => !Number.isFinite(v) ? '–' : v === 0 ? '0' : Math.abs(v) >= 1e9 ? (v / 10 ** Math.floor(Math.log10(Math.abs(v)))).toFixed(2) + ' × 10<sup>' + Math.floor(Math.log10(Math.abs(v))) + '</sup>' : Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : +v.toPrecision(4) + '';
const FIX = T('คงที่', 'fixed'), AUR = T(' ช่วงเป็นของผู้จัดทำ', '; range by the author'), AUT = T('ผู้จัดทำเลือก', 'Author’s choice');
const r = (sym, unit, def, range, src) => ({ sym, unit, def, range, src });
const E2 = TW + 'Ex 14.2, p. 468', E3 = TW + 'Ex 14.3, pp. 475–476', E1 = TW + 'Ex 14.1, pp. 457–458', au = s => T(s + AUR.th, s + AUR.en);
const INPUTS = [
  r(T('ส่วนที่ 1: ความดันออกแบบ', 'Part 1: design pressure'), 'bar', '10', '2–30', T(E2 + ' (9.9 bar ปัดเป็น 10 bar)' + AUR.th, E2 + ' (9.9 bar, taken as 10 bar)' + AUR.en)),
  r(T('ส่วนที่ 1: เส้นผ่านศูนย์กลางภายใน', 'Part 1: inside diameter'), 'm', '2', '1–4', au(E2)),
  r(T('ส่วนที่ 1: ความสูงระหว่าง tangent line', 'Part 1: height between tangent lines'), 'm', '50', '10–80', au(E2)),
  r(T('ส่วนที่ 1: ความเค้นที่ยอมให้ของเปลือกถัง', 'Part 1: maximum allowable stress of the shell'), 'N/mm²', '135', '80–200', au(E2)),
  r(T('ส่วนที่ 1: จำนวน plate', 'Part 1: number of plates'), '–', '100', '0–150', au(E2)),
  r(T('ส่วนที่ 1: ความหนาฉนวน', 'Part 1: insulation thickness'), 'mm', '75', '0–150', au(E2)),
  r(T('ส่วนที่ 1: ความเร็วลม', 'Part 1: wind speed'), 'km/h', '160', '0–250', au(TW + 'pp. 466, 469')),
  r(T('ส่วนที่ 1: ความหนาช่วงล่างสุด', 'Part 1: thickness of the bottom course'), 'mm', '18', '6–40', au(E2)),
  r(T('ส่วนที่ 1: ความหนาที่ลดลงต่อช่วง (5 ช่วง)', 'Part 1: thickness step per course (five courses)'), 'mm', '2', '0–4', au(E2)),
  r(T('ส่วนที่ 2: ความสูง skirt', 'Part 2: skirt height'), 'm', '3', '1–6', au(E2)),
  r(T('ส่วนที่ 2: ความหนา skirt ที่ลอง', 'Part 2: trial skirt thickness'), 'mm', '18', '6–40', au(E3)),
  r(T('ส่วนที่ 2: ความเค้นที่ยอมให้ของ skirt', 'Part 2: maximum allowable stress of the skirt'), 'N/mm²', '89', '60–150', au(E3)),
  r(T('ส่วนที่ 2: joint efficiency ของ skirt', 'Part 2: joint efficiency of the skirt'), '–', '0.85', '0.45–1.0', T(E3 + ' ช่วงตามค่าในตาราง 14.3, p. 449', E3 + '; range after the values of Table 14.3, p. 449')),
  r(T('ส่วนที่ 2: มุมฐานของ skirt', 'Part 2: base angle of the skirt'), '°', '90', '80–90', T(E3 + ' ช่วง 80 ถึง 90° จาก p. 474', E3 + '; the 80 to 90° range is from p. 474')),
  r(T('ส่วนที่ 3: ความดันออกแบบ', 'Part 3: design pressure'), 'bar', '14.3', '2–40', au(E1)),
  r(T('ส่วนที่ 3: เส้นผ่านศูนย์กลางภายใน', 'Part 3: inside diameter'), 'm', '1.5', '0.5–4', au(E1)),
  r(T('ส่วนที่ 3: ความเค้นที่ยอมให้', 'Part 3: maximum allowable stress'), 'N/mm²', '89', '60–200', au(E1)),
  r(T('ส่วนที่ 3: ค่าเผื่อการกัดกร่อน', 'Part 3: corrosion allowance'), 'mm', '2', '0–4', T(E1 + ' ช่วง 0 ถึง 4 mm ตาม p. 450', E1 + '; the 0 to 4 mm range follows p. 450')),
  r(T('ส่วนที่ 3: ความเค้นที่ยอมให้ที่อุณหภูมิทดสอบ S<sub>a</sub>', 'Part 3: maximum allowable stress at the test temperature, S<sub>a</sub>'), 'N/mm²', '137.9', '100–200', T(TW + 'Table 14.2, p. 448: 20.0 ksi ที่ 100 °F ของเหล็กกล้าไร้สนิม 304, 347, 321 และ 316 ผู้จัดทำเลือก เพราะ Ex 14.2 ไม่ระบุเกรด ค่า 135 N/mm² ของตัวอย่างไม่ตรงกับแถวใดในกลุ่มนี้ที่ 200 °C (ประมาณ 97 ถึง 111 N/mm² จากการประมาณในช่วง) S<sub>a</sub> และ S<sub>n</sub> ต้องเป็นของวัสดุเดียวกัน ถ้าใช้แถวเดียวกันทั้งสองค่า ความดันทดสอบตั้งต้นจะเป็น 16.1 ถึง 18.5 bar แทน 13.3 bar' + AUR.th, TW + 'Table 14.2, p. 448: 20.0 ksi at 100 °F for the 304, 347, 321 and 316 stainless steels; the author’s choice, because Ex 14.2 names no grade. The 135 N/mm² of the example matches none of these rows at 200 °C (about 97 to 111 N/mm² by interpolation); S<sub>a</sub> and S<sub>n</sub> must be for the same material, and with one row for both the default test pressure would be 16.1 to 18.5 bar instead of 13.3 bar' + AUR.en)),
  r(T('ค่าคงที่: g · ความหนาแน่นน้ำ', 'Fixed: g · density of water'), 'm/s² · kg/m³', '9.81 · 1000', FIX, TW + 'pp. 463–464, 475'),
  r(T('ค่าคงที่ ส่วนที่ 1: joint efficiency ของเปลือกถัง', 'Fixed, part 1: joint efficiency of the shell'), '–', '1', FIX, E2),
  r(T('ค่าคงที่ ส่วนที่ 1: C<sub>w</sub> · น้ำหนัก plate รวมของเหลว', 'Fixed, part 1: C<sub>w</sub> · weight of a plate with its liquid'), '– · kN/m²', '1.15 · 1.2', FIX, TW + 'pp. 463–464'),
  r(T('ค่าคงที่ ส่วนที่ 1: ความหนาแน่นใยแร่ (คูณสองเผื่ออุปกรณ์ยึด)', 'Fixed, part 1: density of mineral wool (doubled for fittings)'), 'kg/m³', '130', FIX, TW + 'p. 464'),
  r(T('ค่าคงที่ ส่วนที่ 1: ตัวคูณความดันลม P<sub>w</sub> = 0.05 u<sub>w</sub>²', 'Fixed, part 1: wind pressure factor, P<sub>w</sub> = 0.05 u<sub>w</sub>²'), '–', '0.05', FIX, T(TW + 'Eq 14.37, p. 466 (หอผิวเรียบ ถ้ามีบันไดหรือท่อให้ใช้ 0.07)', TW + 'Eq 14.37, p. 466 (smooth column; 0.07 with ladders or pipework)')),
  r(T('ค่าคงที่ ส่วนที่ 2: Young’s modulus · ค่าเผื่อการกัดกร่อนของ skirt', 'Fixed, part 2: Young’s modulus · corrosion allowance of the skirt'), 'N/mm² · mm', '200,000 · 2', FIX, E3),
  r(T('ค่าคงที่ ส่วนที่ 3: C ของหัวถังแบน · bolt circle D<sub>e</sub>', 'Fixed, part 3: C of the flat head · bolt circle D<sub>e</sub>'), '– · m', '0.25 · D + 0.2', FIX, T(TW + 'Ex 14.1, p. 458 (1.7 m สำหรับถัง 1.5 m การใช้ D + 0.2 m กับขนาดอื่นเป็นของผู้จัดทำ)', TW + 'Ex 14.1, p. 458 (1.7 m for the 1.5 m vessel; D + 0.2 m for other sizes is the author’s)')),
  r(T('ค่าคงที่ ส่วนที่ 3: torispherical R<sub>c</sub> = D<sub>i</sub> · E ของหัวถังขึ้นรูป', 'Fixed, part 3: torispherical R<sub>c</sub> = D<sub>i</sub> · E of a formed head'), '–', '1', FIX, TW + 'pp. 455, 457–458'),
  r(T('ค่าคงที่ ส่วนที่ 3: yield strength ขั้นต่ำของเหล็กกล้าไร้สนิมในตาราง 14.2', 'Fixed, part 3: minimum yield strength of the stainless steels of Table 14.2'), 'ksi', '30 (206.8 N/mm²)', FIX, TW + 'Table 14.2, p. 448'),
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ความหนาเปลือกถัง skirt หัวถัง และความดันทดสอบ (คำนวณสด)' : 'Shell thickness, skirt, heads and test pressure (live)'}</h2>`);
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
  [[L2('ตามตัวอย่าง', 'The examples'), DEF], [L2('หนา 10 mm ตลอด', '10 mm throughout'), { ...DEF, tb: 10, dt: 0 }], [L2('ลม 220 km/h', 'Wind 220 km/h'), { ...DEF, uw: 220 }], [L2('หอสูง 80 m', '80 m column'), { ...DEF, Hv: 80 }], [L2('skirt 8 mm', 'Skirt 8 mm'), { ...DEF, tsk: 8 }], [L2('หัวถังที่ 30 bar', 'Heads at 30 bar'), { ...DEF, P1: 30 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  const mk = () => { const c = document.createElement('div'); c.className = 'eq-ctl'; return c; }, c1 = mk(), c2 = mk(), c3 = mk();
  const add = (box_, a, b, k, lo, hi, s, f) => ctl(box_, th ? a : b, P[k], lo, hi, s, f, v => { P[k] = v; upd(); });
  add(c1, 'ความดันออกแบบ', 'Design pressure', 'Pd', 2, 30, 0.5, v => v.toFixed(1) + ' bar');
  add(c1, 'เส้นผ่านศูนย์กลางภายใน', 'Inside diameter', 'Di', 1, 4, 0.1, v => v.toFixed(1) + ' m');
  add(c1, 'ความสูงระหว่าง tangent line', 'Height between tangent lines', 'Hv', 10, 80, 1, v => v + ' m');
  add(c1, 'ความเค้นที่ยอมให้', 'Maximum allowable stress', 'S', 80, 200, 1, v => v + ' N/mm²');
  add(c1, 'จำนวน plate', 'Number of plates', 'N', 0, 150, 5, v => v + '');
  add(c1, 'ความหนาฉนวน', 'Insulation thickness', 'tins', 0, 150, 5, v => v + ' mm');
  add(c1, 'ความเร็วลม', 'Wind speed', 'uw', 0, 250, 5, v => v + ' km/h');
  add(c1, 'ความหนาช่วงล่างสุด', 'Bottom course thickness', 'tb', 6, 40, 1, v => v + ' mm');
  add(c1, 'ลดลงต่อช่วง', 'Step per course', 'dt', 0, 4, 0.5, v => v.toFixed(1) + ' mm');
  add(c2, 'ความสูง skirt', 'Skirt height', 'Hs', 1, 6, 0.5, v => v.toFixed(1) + ' m');
  add(c2, 'ความหนา skirt ที่ลอง', 'Trial skirt thickness', 'tsk', 6, 40, 1, v => v + ' mm');
  add(c2, 'ความเค้นที่ยอมให้ของ skirt', 'Allowable stress of the skirt', 'Ss', 60, 150, 1, v => v + ' N/mm²');
  add(c2, 'joint efficiency ของ skirt', 'Joint efficiency of the skirt', 'Es', 0.45, 1, 0.05, v => v.toFixed(2));
  add(c2, 'มุมฐานของ skirt', 'Base angle of the skirt', 'theta', 80, 90, 1, v => v + '°');
  add(c3, 'ความดันออกแบบ', 'Design pressure', 'P1', 2, 40, 0.1, v => v.toFixed(1) + ' bar');
  add(c3, 'เส้นผ่านศูนย์กลางภายใน', 'Inside diameter', 'D1', 0.5, 4, 0.1, v => v.toFixed(1) + ' m');
  add(c3, 'ความเค้นที่ยอมให้', 'Maximum allowable stress', 'S1', 60, 200, 1, v => v + ' N/mm²');
  add(c3, 'ค่าเผื่อการกัดกร่อน', 'Corrosion allowance', 'c1', 0, 4, 0.5, v => v.toFixed(1) + ' mm');
  add(c3, 'S ที่อุณหภูมิทดสอบ (ถังของส่วนที่ 1)', 'S at the test temperature (vessel of part 1)', 'Sa', 100, 200, 0.1, v => v.toFixed(1) + ' N/mm²');
  const o1 = document.createElement('div'), o2 = document.createElement('div'), o3 = document.createElement('div'), cv = document.createElement('canvas'), cv3 = document.createElement('canvas'); cv.className = cv3.className = 'eq-chart';
  panel.appendChild(pre);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 1: Towler & Sinnott Ex 14.2 (เปลือกถังรับความดัน น้ำหนัก และลม)', 'Part 1: Towler & Sinnott Ex 14.2 (the shell under pressure, dead weight and wind)')}</h3>`); panel.append(c1, o1, cv);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 2: Towler & Sinnott Ex 14.3 (skirt ของถังในส่วนที่ 1)', 'Part 2: Towler & Sinnott Ex 14.3 (the skirt of the vessel of part 1)')}</h3>`); panel.append(c2, o2);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 3: Towler & Sinnott Ex 14.1 (ส่วนทรงกระบอกและหัวถังแต่ละแบบ) และความดันทดสอบของถังในส่วนที่ 1 (ผู้จัดทำเพิ่ม)', 'Part 3: Towler & Sinnott Ex 14.1 (cylinder and each type of head), and the test pressure of the vessel of part 1 (added by the author)')}</h3>`); panel.append(c3, o3, cv3);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `ส่วนที่ 1 ใช้สมการ 14.7, 14.10, 14.13, 14.22 ถึง 14.24, 14.28, 14.31, 14.33, 14.34, 14.37 และ 14.38 ของ Towler & Sinnott (2022), pp. 452, 460–466 ตามลำดับของ Ex 14.2, pp. 468–470 หนังสือตรวจความเค้นเฉพาะที่ bottom tangent line การตรวจที่ขอบล่างของช่วงอื่น โดยคิดน้ำหนักเหนือระนาบนั้นเป็นสัดส่วนกับความสูง เป็นของผู้จัดทำ ผลต่างสูงสุดของความเค้นหลักคิดจากสามคู่ของ σ<sub>h</sub>, σ<sub>z</sub> และ σ<sub>3</sub> = −0.5P ตาม p. 462 ส่วนที่ 2 ใช้สมการ 14.41 ถึง 14.46, pp. 472–474 ตาม Ex 14.3, pp. 475–476 ส่วนที่ 3 ใช้สมการ 14.13 และ 14.16 ถึง 14.19, pp. 452–455 ตาม Ex 14.1, pp. 457–458 ความดันทดสอบใช้สมการ 14.50, p. 486 โดยไม่มีค่าเผื่อการกัดกร่อน ความดันทดสอบคิดที่ยอดถัง เพราะ code (ASME Sec. VIII Div. 1 ฉบับปี 2007 ข้อ UG-99(b)) กำหนดความดันขั้นต่ำที่ทุกจุดในถัง และจุดที่ความดันต่ำสุดคือยอดถัง การบวกความดันจากความสูงของน้ำแล้วเทียบกับ yield strength เป็นของผู้จัดทำ ไม่ใช่เกณฑ์ของ code ค่า S<sub>a</sub> ตั้งต้น (20.0 ksi ที่ 100 °F ตาราง 14.2) กับ S = 135 N/mm² ของหนังสือไม่ได้มาจากแถวเดียวกันของตาราง ค่าตั้งต้น 13.3 bar จึงเป็นค่าด้านต่ำ ถ้าใช้ทั้งสองค่าจากแถวเหล็กกล้าไร้สนิมแถวเดียวกันจะได้ 16.1 ถึง 18.5 bar แถบเลื่อนเปลี่ยนเฉพาะการคำนวณ ภาพ 3 มิติเป็นถังขนาดตามตัวอย่างเสมอ ผลทั้งหมดเป็นการประมาณขั้นต้นตามหนังสือ ไม่ใช่การออกแบบตาม code`
    : `Part 1 uses Eqs 14.7, 14.10, 14.13, 14.22 to 14.24, 14.28, 14.31, 14.33, 14.34, 14.37 and 14.38 of Towler & Sinnott (2022), pp. 452, 460–466, in the order of Ex 14.2, pp. 468–470. The book checks the stresses only at the bottom tangent line; the check at the lower edge of the other courses, with the weight above each plane taken in proportion to the height, is the author’s. The greatest difference between the principal stresses is taken over the three pairs of σ<sub>h</sub>, σ<sub>z</sub> and σ<sub>3</sub> = −0.5P, after p. 462. Part 2 uses Eqs 14.41 to 14.46, pp. 472–474, as in Ex 14.3, pp. 475–476. Part 3 uses Eqs 14.13 and 14.16 to 14.19, pp. 452–455, as in Ex 14.1, pp. 457–458. The test pressure uses Eq 14.50, p. 486, with no corrosion allowance. The test pressure is taken at the top of the vessel because the code (ASME Sec. VIII Div. 1, 2007 edition, UG-99(b)) sets the minimum at every point in the vessel and the pressure is lowest at the top. Adding the head of water and comparing with the yield strength is the author’s, not a criterion of the code. The default S<sub>a</sub> (20.0 ksi at 100 °F, Table 14.2) and the book’s S = 135 N/mm² are not from the same row of the table, so the default 13.3 bar is at the low end: with both from one stainless steel row it would be 16.1 to 18.5 bar. The sliders change the calculation only; the 3D picture always shows the vessel of the example. All results are preliminary estimates as in the book, not a design to the code.`}</div>`);
  const tbl = (head, rows) => `<table class="eq-kv"><tr><td><b>${head[0]}</b></td><td><b>${head[1]}</b></td></tr>${rows.map(q => `<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('')}</table>`;
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, fl = h.flags, b = h.bot, kN = v => fmt(v / 1000) + ' kN';
    o1.innerHTML = tbl([L2('ค่า', 'Quantity'), L2('ผล', 'Result')], [
      [L2('ความหนาขั้นต่ำสำหรับความดัน (สมการ 14.13)', 'Minimum thickness for pressure (Eq 14.13)'), fmt(h.tmin) + ' mm'],
      [L2('ความหนา 5 ช่วงจากยอดลงฐาน · ค่าเฉลี่ย', 'Five course thicknesses, top to base · average'), h.courses.map(v => +v.toFixed(1)).join(', ') + ' · ' + fmt(h.tavg) + ' mm'],
      [L2('น้ำหนักเปลือกถัง (สมการ 14.33)', 'Weight of the shell (Eq 14.33)'), kN(h.Wv)],
      [L2('น้ำหนัก plate รวมของเหลว', 'Weight of the plates with their liquid'), kN(h.Wpl)],
      [L2('น้ำหนักฉนวน (คูณสองแล้ว)', 'Weight of the insulation (doubled)'), kN(h.Wins)],
      ['<b>' + L2('น้ำหนักรวม', 'Total weight') + '</b>', '<b>' + kN(h.Wtot) + '</b>'],
      [L2('ความดันลม (สมการ 14.37) · เส้นผ่านศูนย์กลางรวมฉนวน', 'Wind pressure (Eq 14.37) · diameter with insulation'), fmt(h.Pw) + ' N/m² · ' + fmt(h.Deff) + ' m'],
      [L2('แรงลมต่อเมตร (สมการ 14.38) · โมเมนต์ที่ bottom tangent line', 'Wind load per metre (Eq 14.38) · moment at the bottom tangent line'), fmt(h.W) + ' N/m · ' + fmt(h.Mx / 1000) + ' kN m'],
      [L2('ที่ bottom tangent line: σ<sub>L</sub> · σ<sub>h</sub> · σ<sub>w</sub> · σ<sub>b</sub>', 'At the bottom tangent line: σ<sub>L</sub> · σ<sub>h</sub> · σ<sub>w</sub> · σ<sub>b</sub>'), [b.sL, b.sh, b.sw, b.sb].map(fmt).join(' · ') + ' N/mm²'],
      [L2('σ<sub>z</sub> ด้านรับลม · ด้านใต้ลม', 'σ<sub>z</sub> upwind · downwind'), fmt(b.up) + ' · ' + fmt(b.dn) + ' N/mm²'],
      ['<b>' + L2('ผลต่างสูงสุดของความเค้นหลัก เทียบกับ S', 'Greatest difference between the principal stresses, against S') + '</b>', '<b>' + fmt(b.dif) + ' / ' + P.S + ' N/mm²</b>'],
      [L2('ความเค้นอัดสูงสุดเมื่อไม่มีความดัน เทียบกับความเค้นวิกฤต (สมการ 14.31)', 'Greatest compressive stress with no pressure, against the critical buckling stress (Eq 14.31)'), fmt(b.comp) + ' / ' + fmt(b.sc) + ' N/mm²'],
      [L2('น้ำหนักน้ำเต็มถัง · น้ำหนักรวมเทียบกับตอนใช้งาน', 'Weight of water to fill the vessel · total against the operating weight'), kN(h.Wwater) + ' · × ' + h.wRatio.toFixed(2)],
    ]) + tbl([L2('ช่วง (จากยอด): หนา · ระยะจากยอดถึงขอบล่าง', 'Course (from the top): thickness · distance from the top to its lower edge'), L2('ผลต่างความเค้นหลัก · ความเค้นอัด / วิกฤต (N/mm²)', 'Stress difference · compressive / critical (N/mm²)')],
      h.rows.map((q, i) => [`${i + 1}: ${+q.t.toFixed(1)} mm · ${fmt(q.x)} m`, `<span class="eq-badge ${q.dif <= P.S && q.comp <= Math.min(q.sc, P.S) ? 'b-ok' : 'b-warn'}">${fmt(q.dif)}</span> · ${fmt(q.comp)} / ${fmt(q.sc)}`]))
      + (fl.neg ? w(L2('ความหนาของช่วงบนสุดเป็นศูนย์หรือติดลบ ลดค่าที่ลดลงต่อช่วง หรือเพิ่มความหนาช่วงล่างสุด', 'The top course has zero or negative thickness: reduce the step or thicken the bottom course.')) : '')
      + (!fl.neg && fl.thin ? w(L2(`มีช่วงที่บางกว่าความหนาขั้นต่ำสำหรับความดัน ${fmt(h.tmin)} mm`, `A course is thinner than the ${fmt(h.tmin)} mm needed for pressure alone.`)) : '')
      + (!fl.neg && fl.over ? w(L2(`มีช่วงที่ผลต่างของความเค้นหลักเกินความเค้นที่ยอมให้ ${P.S} N/mm² ต้องเพิ่มความหนา`, `In at least one course the difference between the principal stresses exceeds the allowable ${P.S} N/mm²: more thickness is needed.`)) : '')
      + (!fl.neg && fl.buckle ? w(L2('มีช่วงที่ความเค้นอัดเมื่อไม่มีความดันเกินค่าจากสมการ 14.31 หรือความเค้นที่ยอมให้ แล้วแต่ค่าใดต่ำกว่า (Towler & Sinnott, 2022, p. 463)', 'In at least one course the compressive stress with no pressure exceeds the value of Eq 14.31 or the allowable stress, whichever is less (Towler & Sinnott, 2022, p. 463).')) : '');
    const xs = [], difs = [], comps = [], scs = []; for (let i = 0; i < NC; i++) for (let k = 0; k <= 10; k++) { const x = P.Hv * (i + k / 10 - (k === 0 ? 0 : 1e-9)) / NC + (k === 0 ? 1e-6 : 0), q = M.plane(h.P, P.Di * 1000, Math.max(h.courses[i], 0.1), h.Wtot * x / P.Hv, h.W, x); xs.push(x); difs.push([x, q.dif]); comps.push([x, q.comp]); scs.push([x, q.sc]); }
    const ym = Math.max(200, P.S * 1.2);
    api.drawChart(cv, { x: [0, P.Hv], y: [0, ym], xLabel: L2('ระยะจาก top tangent line (m)', 'Distance below the top tangent line (m)'), yLabel: 'N/mm²',
      series: [{ pts: difs.map(([x, y]) => [x, Math.min(y, ym)]), color: '#b91c1c', label: L2('ผลต่างความเค้น', 'difference') }, { pts: [[0, P.S], [P.Hv, P.S]], color: '#111827', dash: [5, 4], label: 'S' },
        { pts: comps.map(([x, y]) => [x, Math.min(y, ym)]), color: '#2563eb', label: L2('ความเค้นอัด', 'compression') }, { pts: scs.map(([x, y]) => [x, Math.min(y, ym)]), color: '#2563eb', dash: [2, 3], label: 'σc' }] });
    o2.innerHTML = tbl([L2('ค่า', 'Quantity'), L2('ผล', 'Result')], [
      [L2('น้ำหนักน้ำในส่วนทรงกระบอก · น้ำหนักรวมขณะทดสอบ', 'Weight of water in the cylinder · total weight in the test'), kN(h.Wcyl) + ' · ' + kN(h.Wtest)],
      [L2('โมเมนต์ดัดที่ฐาน skirt (สมการ 14.34)', 'Bending moment at the base of the skirt (Eq 14.34)'), fmt(h.Ms / 1000) + ' kN m'],
      [L2('σ<sub>bs</sub> (สมการ 14.43)', 'σ<sub>bs</sub> (Eq 14.43)'), fmt(h.sbs) + ' N/mm²'],
      [L2('σ<sub>ws</sub> ขณะทดสอบ · ขณะใช้งาน (สมการ 14.44)', 'σ<sub>ws</sub> in the test · in operation (Eq 14.44)'), fmt(h.swsT) + ' · ' + fmt(h.swsO) + ' N/mm²'],
      ['<b>' + L2('ความเค้นดึงสูงสุด เทียบกับ S E sin θ (สมการ 14.45)', 'Greatest tensile stress against S E sin θ (Eq 14.45)') + '</b>', `<span class="eq-badge ${fl.skT ? 'b-warn' : 'b-ok'}">${fmt(h.sTens)} / ${fmt(h.limT)}</span> N/mm²`],
      ['<b>' + L2('ความเค้นอัดสูงสุด เทียบกับ 0.125 E<sub>Y</sub> (t/D) sin θ (สมการ 14.46)', 'Greatest compressive stress against 0.125 E<sub>Y</sub> (t/D) sin θ (Eq 14.46)') + '</b>', `<span class="eq-badge ${fl.skC ? 'b-warn' : 'b-ok'}">${fmt(h.sComp)} / ${fmt(h.limC)}</span> N/mm²`],
      [L2('ความหนาออกแบบเมื่อบวก 2 mm สำหรับการกัดกร่อน', 'Design thickness with 2 mm for corrosion'), fmt(h.tskD) + ' mm'],
    ]) + (fl.skT || fl.skC ? w(L2('ความหนา skirt ที่ลองไม่ผ่านเกณฑ์ ต้องเพิ่มความหนา', 'The trial skirt thickness fails a criterion: more thickness is needed.')) : '')
      + (fl.skMin ? w(L2('ความหนา skirt ไม่ควรต่ำกว่า 6 mm (Towler & Sinnott, 2022, p. 474)', 'The skirt thickness should be not less than 6 mm (Towler & Sinnott, 2022, p. 474).')) : '');
    const hd = h.h, c = P.c1, row = (n, v) => [n, fmt(v) + ' · ' + fmt(v + c) + ' mm'];
    o3.innerHTML = tbl([L2('ชิ้นส่วน (ความดันอย่างเดียว)', 'Component (pressure alone)'), L2('ความหนา · รวมค่าเผื่อการกัดกร่อน', 'Thickness · with the corrosion allowance')], [
      row(L2('ส่วนทรงกระบอก (สมการ 14.13)', 'Cylindrical section (Eq 14.13)'), hd.cyl), row(L2('หัวถังครึ่งทรงกลม (สมการ 14.17)', 'Hemispherical head (Eq 14.17)'), hd.hemi), row(L2('หัวถัง ellipsoidal 2:1 (สมการ 14.18)', 'Ellipsoidal head 2:1 (Eq 14.18)'), hd.ellip),
      row(L2('หัวถัง torispherical, R<sub>c</sub> = D<sub>i</sub> (สมการ 14.19)', 'Torispherical head, R<sub>c</sub> = D<sub>i</sub> (Eq 14.19)'), hd.tori), row(L2('หัวถังแบน C = 0.25, D<sub>e</sub> = ', 'Flat head, C = 0.25, D<sub>e</sub> = ') + fmt(h.De / 1000) + L2(' m (สมการ 14.16)', ' m (Eq 14.16)'), hd.flat)])
      + tbl([L2('การทดสอบด้วยน้ำของถังในส่วนที่ 1 (ผู้จัดทำเพิ่ม)', 'Hydraulic test of the vessel of part 1 (added by the author)'), L2('ผล', 'Result')], [
        ['<b>' + L2('ความดันทดสอบ = 1.30 P<sub>d</sub> (S<sub>a</sub>/S<sub>n</sub>) (สมการ 14.50, c = 0)', 'Test pressure = 1.30 P<sub>d</sub> (S<sub>a</sub>/S<sub>n</sub>) (Eq 14.50, c = 0)') + '</b>', '<b>' + fmt(h.Ptest) + ' N/mm² = ' + fmt(h.Ptest * 10) + ' bar</b>'],
        [L2('ความสูงภายในของถัง · ความดันจากความสูงของน้ำ', 'Inside height of the vessel · head of water'), fmt(h.Htot) + ' m · ' + fmt(h.Phead) + ' N/mm² = ' + fmt(h.Phead * 10) + ' bar'],
        [L2('เกจที่ยอดถัง · เกจที่ก้นถัง', 'Gauge at the top · gauge at the bottom'), fmt(h.Ptest * 10) + ' · ' + fmt((h.Ptest + h.Phead) * 10) + ' bar'],
        ...h.test.map((q, i) => [L2(`ช่วง ${i + 1} (${+q.t.toFixed(1)} mm): ความดันที่ขอบล่าง · σ<sub>h</sub> · ร้อยละของ yield strength`, `Course ${i + 1} (${+q.t.toFixed(1)} mm): pressure at its lower edge · σ<sub>h</sub> · per cent of the yield strength`), `${fmt(q.Pb * 10)} bar · ${fmt(q.sh)} N/mm² · <span class="eq-badge ${q.fy > 1 ? 'b-warn' : 'b-ok'}">${(q.fy * 100).toFixed(0)} %</span>`])])
      + (fl.testOver ? w(L2('ในการทดสอบ ความเค้นตามเส้นรอบวงของอย่างน้อยหนึ่งช่วงเกิน yield strength ขั้นต่ำ 206.8 N/mm² ของตาราง 14.2 เส้นเตือนนี้เป็นของผู้จัดทำ ข้อ UG-99(d) ของ code ฉบับปี 2007 ไม่ได้กำหนดขีดจำกัดบนของความดันทดสอบ แต่ให้สิทธิ์ผู้ตรวจไม่รับถังที่เสียรูปถาวรจนมองเห็นได้', 'In the test the hoop stress of at least one course exceeds the minimum yield strength of 206.8 N/mm² of Table 14.2. This warning line is the author’s: UG-99(d) of the 2007 code sets no upper limit for the test pressure, but lets the inspector reject a vessel with visible permanent distortion.')) : '');
    const ps = []; for (let q = 2; q <= 40; q += 1) ps.push(q); const D1 = P.D1 * 1000, ser = (f, col, lab) => ({ pts: ps.map(q => [q, f(q * 0.1)]), color: col, label: lab });
    const ymax = Math.max(40, Math.ceil(M.tTori(4, D1, P.S1) / 10) * 10);
    api.drawChart(cv3, { x: [0, 40], y: [0, ymax], xLabel: L2('ความดันออกแบบ (bar)', 'Design pressure (bar)'), yLabel: L2('ความหนา (mm)', 'Thickness (mm)'),
      series: [ser(q => M.tTori(q, D1, P.S1), '#d97706', 'torispherical'), ser(q => M.tCyl(q, D1, P.S1), '#111827', L2('ทรงกระบอก', 'cylinder')), ser(q => M.tEllip(q, D1, P.S1), '#2563eb', 'ellipsoidal'), ser(q => M.tHemi(q, D1, P.S1), '#059669', L2('ครึ่งกลม', 'hemisphere'))],
      points: [{ x: P.P1, y: Math.min(ymax, hd.tori), color: '#d97706' }, { x: P.P1, y: hd.ellip, color: '#2563eb' }, { x: P.P1, y: hd.hemi, color: '#059669' }] });
    LIVE.perf = {};
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length, bk = v => Math.abs(v) >= 1e9 ? fmt(v) : Math.abs(v) >= 1000 ? num(v) : v;
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `เทียบกับค่าที่พิมพ์ใน Towler & Sinnott (2022): ข้อ A คือ Ex 14.2, pp. 468–470 ข้อ B คือ Ex 14.3, pp. 475–476 ข้อ C คือ Ex 14.1, pp. 457–458 ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % ข้อที่มี b หรือ c คำนวณซ้ำจากค่าที่หนังสือพิมพ์ ข้อที่ไม่ผ่านแสดงเป็น FAIL พร้อมเหตุผล ไม่มีการปรับค่าให้ตรง ข้อที่ไม่ผ่านทั้งหมดมาจากการปัดเลขสองตำแหน่งของหนังสือ การบวกเลขพลาดหนึ่งบรรทัด และตัวพิมพ์ผิดหนึ่งจุด ส่วนการทดสอบด้วยน้ำในแท็บ Live ส่วนที่ 3 เป็นการคำนวณของผู้จัดทำ ไม่มีค่าพิมพ์ให้เทียบ`
    : `Against the values printed in Towler & Sinnott (2022): points A are Ex 14.2, pp. 468–470; points B are Ex 14.3, pp. 475–476; points C are Ex 14.1, pp. 457–458. ${ok} of ${tp.length} points pass at a tolerance of 0.5 %. Points marked b or c recompute from the book’s printed values. A point that misses is shown as FAIL with the reason; nothing is tuned to match. Every miss comes from the book’s rounding to two figures, one slip of addition and one misprint. The hydraulic test in part 3 of the Live tab is the author’s calculation and has no printed value to compare with.`}</div>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${bk(t.book)} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', Lx = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(q => `<tr><td>${Lx(q.sym)} · ${Lx(q.unit)}<br><span class="eq-src">${Lx(q.src)}</span></td><td>${Lx(q.def)} [${Lx(q.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
// camera close-ups: [target, distance, view direction]
const VD = [0.35, 0.22, 1], BASE = [[0.8, 1.3, 0], 10, [0.55, 0.25, 1]], TOP = [[0, 53.9, 0], 9, [0.2, 0.3, 1]], MID = [[0.8, 26.5, 0], 13, [0.5, 0.15, 1]];
const FOCUS = [null, BASE, [[1.4, 6.2, 0], 7, [1, 0.2, 0.9]], TOP, [[1.6, 0.9, -0.3], 8, [0.6, 0.3, 1]], null, [[0.3, 54.1, 0], 6.5, [0.25, 0.25, 1]], MID, null, [[0.8, 2.6, 0], 11, [0.5, 0.2, 1]], [[-0.5, 54.4, 0], 5.5, [-0.3, 0.25, 1]], null];
const near = (p, d, dir = VD) => [p, d, dir];
const PF = { tophead: TOP, vapournoz: near([0, 54.4, 0], 6), vent: near([0.55, 54.4, 0], 4.5), prv: near([-0.55, 54.6, 0], 5, [-0.3, 0.25, 1]), refluxnoz: near([-1.2, 51.6, 0], 5, [-0.5, 0.2, 1]), feednoz: near([1.2, 28, 0], 5, [0.5, 0.2, 1]),
  returnnoz: near([-1.2, 4.6, 0], 6, [-0.5, 0.2, 1]), manways: near([1.2, MW[0].p[1], 0], 6, [0.9, 0.2, 1]), manwaycovers: near([1.3, MW[0].p[1], 0], 6, [0.9, 0.2, 1]), pads: near([1.1, MW[0].p[1], 0], 5, [0.9, 0.2, 1]), platforms: near([0.8, MW[0].p[1] - 0.6, 0], 10, [0.6, 0.35, 1]),
  skirt: BASE, basering: near([0, 0.3, 0], 6.5, [0.5, 0.35, 1]), anchorbolts: near([0, 0.3, 0], 6, [0.5, 0.35, 1]), foundation: near([0, 0, 0], 9, [0.5, 0.3, 1]), drain: near([1.3, 0.8, 0], 4.5, [0.5, 0.2, 1]), bottomsnoz: near([0.7, 1.4, 0], 6), bottomhead: near([0, 2.5, 0], 6.5),
  welds: near([0.4, 13, 0], 7, [0.3, 0.1, 1]), piping: near([1.6, 28, 0], 5, [0.5, 0.2, 1]), blinds: TOP, testrig: near([1.8, 0.8, -0.4], 8, [0.6, 0.3, 1]), trays: near([0, 28, 0], 9), ladder: near([-0.9, 6, 1], 11, [-0.4, 0.2, 1]), insulation: near([0, 28, 0], 16) };
const INNER = ['trays', 'testwater', 'bottomhead', 'bottomsnoz'];
// faults: [focus, cutaway, water level, test set shown, blinds shown]
const FF = { support: [BASE, true, 0.75, false, ALL], brittle: [MID, true, 1, true, ALL], vacuum: [TOP, true, 0.55, false, ALL], overfill: [[[1.0, 1.6, 0], 9, [0.5, 0.25, 1]], true, 0.6, true, ALL], blind: [TOP, false, 0, false, ALL], buckle: [[[0, 6, 0], 17, [0.5, 0.15, 1]], false, 0, false, []] };
const NONE = ['stress'], REAL = parts.map(q => q.id).filter(k => k !== 'stress');            // parts out of sight: the coloured column in normal use, everything else in What if
let home = null, fly = null, cutWas = null, shown = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { LIVE.step = i; if (i >= 0) { focusOn(api, FOCUS[i], false); if (!LIVE.inField) LIVE.level = LEVEL[i]; LIVE.inField = true; } }
function setHid(api, hid) { if (hid === LIVE.hid) return; (LIVE.hid || []).forEach(k => { api.parts.get(k).obj.visible = true; }); hid.forEach(k => { api.parts.get(k).obj.visible = false; }); LIVE.hid = hid; }
function viewState(api, key, cut, f) {                                 // key: what is on show; cut: true, false or null (leave as it was); f: close-up, or undefined to keep the camera
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = cut === null ? cutWas : cut; if (api.S.cut !== want) api.ui.setCut(want); if (f !== undefined) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0 !== 'whatif') LIVE.refit = key0.startsWith('field') ? 1.2 : 0.05; } else focusOn(api, null, true); }
}
function onFrame(api, dt) {
  const St = api.S, field = St.mode === 'field', fault = St.mode === 'faults' ? LIVE.fault : null, s = Math.max(0, LIVE.step), F = fault ? FF[fault] : null;
  if (!field) LIVE.inField = false;
  if (api.camera.near > 0.2) { api.camera.near = 0.2; api.camera.updateProjectionMatrix(); }
  const sel = !field && !fault && St.mode !== 'perf' && St.mode !== 'quiz' && !St.explodeTarget && (PF[St.selected] || INNER.includes(St.selected)) ? St.selected : null;
  const wi = St.mode === 'whatif' && St.view, lone = !field && !F && !wi && St.mode === 'view' && St.selected === 'stress' && !St.explodeTarget, hid = wi || lone ? REAL : NONE;
  if (St.mode === 'quiz' && St.explodeTarget) api.ui.setExplode(0);
  if (LIVE.sun && LIVE.sun.castShadow === !!F) { LIVE.sun.castShadow = !F; }     // no shadows of faded parts in the faults
  setHid(api, hid);
  if (wi) showStress(St.view.perf.id, St.viewAng); else { hang(['p10']); showStress('p10', 0); }
  const qp = St.mode === 'quiz' && St.quizOrder[St.quizIdx]?.part;        // quiz: close-up on small parts, the whole column for the shell and the insulation
  if (wi) viewState(api, 'whatif', true); else if (qp) viewState(api, 'q' + qp, null, ['shell', 'insulation'].includes(qp) ? null : PF[qp] ?? null); else if (lone) viewState(api, 'stress', null, [[-2, 27, 0], 78, [0.1, 0.05, 1]]); else if (F) viewState(api, 'f' + fault, F[1], F[0]); else if (field) viewState(api, 'field' + (CUTS[s] ? 'c' : ''), CUTS[s]); else if (sel) viewState(api, 's' + sel, INNER.includes(sel) ? true : null, PF[sel] ?? null); else viewState(api, null);
  if (fly) { const k = Math.min(1, dt * 6); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1.2) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (St.mode !== 'view' || St.selected || St.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (wi || lone) return;
  // temporary equipment: the blinds, the test set and the test water show in the field steps, in the faults that involve them, or when selected
  const out = St.explode > 0.03, on = F ? F[4] : field ? BLIND_ON[s] : St.selected === 'blinds' || out ? ALL : [];
  LIVE.blinds.forEach((o, i) => { o.visible = on.includes(i); });
  if (LIVE.prvBody) LIVE.prvBody.visible = !((field && s < 10) || (F && F[4].length === ALL.length && fault !== 'blind'));        // API 510 §6.5: the relief valve is off for the test and returns in step 11
  api.parts.get('testrig').obj.visible = F ? F[3] : field ? RIG_ON[s] : St.selected === 'testrig' || out;
  const to = out ? 0 : F ? F[2] : field ? LEVEL[s] : St.selected === 'testwater' ? 1 : 0, W = LIVE.water, H = X2.Hv;
  LIVE.level += Math.sign(to - LIVE.level) * Math.min(Math.abs(to - LIVE.level), dt * (field ? 0.5 : 3));
  const lv = LIVE.level, vis = lv > 0.002; W.cyl.visible = W.bot.visible = W.surf.visible = vis; W.top.visible = lv > 0.998; W.cyl.scale.y = Math.max(1e-3, lv * H); W.surf.position.y = YB + lv * H; W.surf.visible = vis && lv < 0.998;
}
// the column of the cases on show hangs on the part before the engine frames it; a change of height without a change of layout is framed again here
let tallest = 0;
const whatIf = { ...WI, chart(cv, api, ids, col) { hang(ids); setHid(api, REAL); const h = Math.max(...ids.map(id => CASES[id].Hv ?? DEF.Hv)); const phone = innerWidth < 600; if (phone || (tallest && h !== tallest)) setTimeout(() => { if (api.S.mode !== 'whatif') return; api.ui.frame({ keepDir: true }); if (phone) { const c = api.camera.position, t = api.controls.target; c.sub(t).multiplyScalar(ids.length < 2 ? 1.2 : 1.12).add(t); c.y += h * 0.05; t.y += h * 0.05; api.controls.update(); } }); tallest = h; return WI.chart(cv, api, ids, col); }, toPerf: id => { Object.assign(P, DEF, CASES[id]); P.tab = 'live'; } };
function onClose() { LIVE.perf = null; }

export default {
  id: 'pressure-vessel', kicker: T('Equipment3D · ถังความดัน', 'Equipment3D · Pressure vessel'),
  title: T('Pressure Vessel (Tall Column on a Skirt)', 'Pressure Vessel (Tall Column on a Skirt)'),
  subtitle: T('โมเดลเชิงสอน: หอกลั่นสูง 50 m เส้นผ่านศูนย์กลาง 2 m บน skirt สูง 3 m วาดตามมาตราส่วนจาก Towler & Sinnott Ex 14.2 และ 14.3 · ความหนาเปลือกถัง skirt และหัวถัง เทียบกับ Ex 14.1, 14.2 และ 14.3', 'Teaching model: a 50 m distillation column of 2 m diameter on a 3 m skirt, drawn to scale from Towler & Sinnott Ex 14.2 and 14.3 · shell thickness, skirt and heads checked against Ex 14.1, 14.2 and 14.3'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำ ขั้นตอนเริ่มหลังซ่อมเสร็จ จึงไม่รวมการหยุดเดินเครื่อง การไล่ก๊าซ การใส่ blind และการเข้าที่อับอากาศ API 510 (1997), API RP 572 (2001) และ ASME Sec. VIII Div. 1 (2007) ที่อ้างเป็นฉบับเก่า ฉบับปัจจุบันอาจต่างออกไป ให้ใช้ code ฉบับที่บังคับใช้กับถังจริงและขั้นตอนของโรงงานเสมอ ข้อที่อ่านไม่ได้กำหนดเวลาคงความดันและขั้นของการเพิ่มความดัน หนังสือ ASME Code Simplified (2004) ใช้เฉพาะกรณีอุบัติเหตุและแนวปฏิบัติ เพราะยังพิมพ์ตัวคูณ 1½ และให้ตรวจที่สองในสามของความดันทดสอบ สิ่งที่ไม่ได้วาด: วาล์วตัดแยกของท่อแต่ละเส้น ท่อน้ำเข้าปั๊มทดสอบ bleed อุปกรณ์ระบายความดันและ compound gauge ของชุดทดสอบ ท่อทางออกของวาล์วนิรภัย ทางระบายน้ำ จุดต่อก๊าซเฉื่อย reboiler และ condenser ชานพักที่ยอดเป็นเชิงภาพ หอจริงเข้าถึง vent และวาล์วนิรภัยจากชานพักเหนือหัวถัง',
    'The order of the steps is the author’s. The procedure starts when the repair is finished, so it leaves out the shutdown, the purging, the blinding and the confined space entry. API 510 (1997), API RP 572 (2001) and ASME Sec. VIII Div. 1 (2007) are old editions and the current ones may differ; always use the edition that applies to the real vessel, and the site procedure. The paragraphs read set no holding time and no stages for raising the pressure. The ASME Code Simplified (2004) is used only for accident cases and practice, since it still prints a factor of 1½ and an examination at two-thirds of the test pressure. Not drawn: the block valves of the lines, the water supply to the test pump, the bleed, relief device and compound gauge of the test set, the tail pipe of the relief valve, the drain it leads to, the inert gas connection, the reboiler and the condenser. The platform at the top is visual; on a real column the vent and the relief valve are reached from a platform over the head.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.09, onStep, onFrame,
  init(api) { api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.normalBias = 0.05; LIVE.sun = o; } }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: BLINDS.map(b => [...tagAt(b), 'blinds']), lotoScale: 4,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x64748b,
  viewDir: VD, viewDist: 1.1,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: the tall distillation column of Examples 14.2 and 14.3 of Towler &amp; Sinnott (2022), drawn to scale. Printed sizes: 2 m inside diameter, 50 m between tangent lines, hemispherical heads, five shell courses of 10, 12, 14, 16 and 18 mm, a straight skirt 3 m high and 20 mm thick, 75 mm of mineral wool and 100 plates. Everything else is the author’s and is marked as visual on the cards: the nozzles and their positions, the manways, the reinforcing pads, the flanges, the base ring and anchor bolts, the platforms and ladder, the vent, the drain, the relief valve and the temporary test equipment. Five equal courses of 10 m are the author’s reading of the example. The insulation is left open at the front so that the shell can be seen. The plates are drawn in outline only; how they work is in the sieve-tray column viewer. Not drawn: a nameplate, tray support rings, the reboiler, the condenser and the block valves of the connected lines. The calculations are the preliminary estimates of the book, not a design to a pressure vessel code.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. Ch. 14, pp. 441–458, 460–470, 472–481, 483, 486–487; Tables 14.2 and 14.3; Ex 14.1, 14.2 and 14.3. Ch. 7, p. 252 and Table 7.2, pp. 254–255 (purchase cost).',
    'BP. (2004). <i>Hazards of water</i> (8th ed.). BP Process Safety Series, pp. 7–9, 13–14, 38, 48.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. §10.9.7–10.9.8, p. 282; §11.3, p. 290; §11.4, pp. 291–294; §11.5, pp. 294–295.',
    'BP Pakistan Exploration &amp; Production. (2001). <i>Energy isolation</i> (PRO/SFTY/006, Rev. 3), p. 4.',
    'American Petroleum Institute. (1997). <i>Pressure vessel inspection code: Maintenance inspection, rating, repair, and alteration</i> (API 510, 8th ed., with addenda to 2001). §5.1–5.2, 5.4–5.5, 6.3–6.6, 7.2.10.',
    'American Petroleum Institute. (2001). <i>Inspection of pressure vessels (towers, drums, reactors, heat exchangers, and condensers)</i> (API RP 572, 2nd ed.). Pp. 2–4, 8, 10–12, 15, 19–22; §10.8.1–10.8.3, pp. 34–36.',
    'American Society of Mechanical Engineers. (2007). <i>ASME BPVC Section VIII, Division 1: Rules for construction of pressure vessels</i>. UG-99, UG-100, pp. 74–75; UG-102, p. 80.',
    '<i>Pressure vessels: The ASME code simplified</i>. (2004). McGraw-Hill (first author Ellenberger, from the data of the file; the title page was not in the copy read). Ch. 4, p. 126; ch. 5, pp. 147, 161–163.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (d)(3)–(4), p. 493; (e)(1)–(3), p. 494.',
    'Economics Studio (the instructor’s teaching workbook), record D224 of Seider, W. D., Lewin, D. R., Seader, J. D., Widagdo, S., Gani, R., &amp; Ng, K. M. (2016), <i>Product and process design principles</i> (4th ed.), ch. 16, taken from the AssessCCUS capital equipment cost database (Townsend &amp; Faber, 2021). The book itself was not read.',
  ],
};
void [BW, KI, BI, OS, X3, X1, R, YT, NZ];
