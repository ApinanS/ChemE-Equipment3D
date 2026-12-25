// Decanter (scroll) centrifuge — Equipment3D item 24 (D2)
// Machine drawn: a horizontal countercurrent decanter with a 14 inch bowl (inside diameter and speed from the scroll conveyor row of Perry's Table 18-13).
// Part names after the Alfa Laval decanter manual, ch. 5, and Perry's Section 18. Every other size is the author's (visual).
import * as M from './model.js';
import * as S from './shared.js';
import { T, TW, PE, AL, ST, OS, DEF, B, num, LIVE, setDepth } from './shared.js';
import { parts, XSO } from './parts.js';
import { fieldSteps, faults, quiz, RUNNING, WET } from './field.js';
import { whatIf as WI, proportions, about, CASES } from './about.js';

const { RB, XC0, XN, RS, XFZ0, XFZ1, XFT, XFL, YFD, ZFW, XK0, XK1, XK2, XK3, RCS, YCH, XSW, ZSW } = S;
const XP = (XFZ0 + XFZ1) / 2, XL = (XK0 + XK1) / 2, XS = (XK2 + XK3) / 2, RP0 = RB - B.depth, RL = RP0 + 0.012, RW = RB - 0.008;

// ---------- flow paths ----------
const FEED = 0x0d9488, LIQ = 0x0ea5e9, SOL = 0x92400e;
const PATHS = [
  { color: FEED, n: 46, pts: [[XFL + 0.38, YFD, 0], [XFL, YFD, 0], [XFL, 0, 0], [XFT, 0, 0], [XFZ1, 0, 0], [XP, 0, 0], [XP, 0.07, 0], [XP, RL, 0]] },                      // 0 feed slurry to the feed zone and out through a port (upper)
  { color: FEED, n: 14, pts: [[XFZ1, 0, 0], [XP, 0, 0], [XP, -0.07, 0], [XP, -RL, 0]] },                                                                                  // 1 the same, lower port
  { color: LIQ, n: 30, pts: [[XP, RL, 0], [XC0 + 0.01, RL, 0], [XC0 - 0.05, RP0 - 0.006, 0], [XL, 0.24, -0.06], [XL, 0.05, -0.255], [XL, -0.20, -0.13], [XL, YCH, -0.02]] },  // 2 clarified liquid to the weirs, into the casing and down the liquid outlet (upper)
  { color: LIQ, n: 22, pts: [[XP, -RL, 0], [XC0 + 0.01, -RL, 0], [XC0 - 0.05, -RP0 + 0.006, 0], [XL, -0.25, 0], [XL, YCH, 0.02]] },                                         // 3 the same, lower
  { color: SOL, n: 26, pts: [[XP, RW, 0], [0, RW, 0], [XN, RS + 0.004, 0], [XSO, RS + 0.006, 0], [XSO, 0.245, -0.03], [XS, 0.05, -0.255], [XS, -0.20, -0.13], [XS, YCH, -0.02]] },   // 4 cake along the wall, up the beach, out of a port and down the solids outlet (upper)
  { color: SOL, n: 20, pts: [[XP, -RW, 0], [0, -RW, 0], [XN, -RS - 0.004, 0], [XSO, -RS - 0.006, 0], [XSO, -0.25, 0], [XS, YCH, 0.02]] },                                  // 5 the same, lower
  // { color: LIQ, n: 16, pts: [[XFL + 0.38, YFD, ZFW], [XFL, YFD, ZFW], [XFL, -0.16, ZFW], [XFL, -0.16, 0], [XFL, 0, 0], [XFT, 0, 0], [XFZ1, 0, 0]] },                       // 6 flush water (field step 3 only)
];

// ---------- performance panel ----------
const P = { ...DEF, tab: 'live' }, TY = M.TYPES;
const whatIf = { ...WI, toPerf: id => { Object.assign(P, DEF, { type: 2 }, CASES[id]); P.tab = 'live'; } };
const TN = [T('Tubular bowl', 'Tubular bowl'), T('Disc', 'Disc'), T('Solid bowl (scroll discharge)', 'Solid bowl (scroll discharge)'), T('Solid bowl (basket)', 'Solid bowl (basket)')];
const sci = v => { if (!Number.isFinite(v) || v === 0) return Number.isFinite(v) ? '0' : '–'; const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e; return `${m.toFixed(2)} × 10<sup>${e}</sup>`; };
const fmt = v => v === 0 ? '0' : Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : Math.abs(v) < 0.01 ? sci(v) : +v.toPrecision(4) + '';
const LONG14 = M.SCROLLS.findIndex(q => q.dia === 14 && q.long);
const FIX = T('คงที่', 'fixed'), AUR = T(' ช่วงเป็นของผู้จัดทำ', '; range by the author'), AUT = T('ผู้จัดทำเลือก', 'Author’s choice');
const r = (sym, unit, def, range, src) => ({ sym, unit, def, range, src });
const E3 = TW + 'Ex 18.3, p. 786';
const INPUTS = [
  r(T('ส่วนที่ 1: อัตราป้อนของผสม', 'Part 1: slurry feed rate'), 'm³/h', '5.5', '1–20', T(E3 + AUR.th, E3 + AUR.en)),
  r(T('ส่วนที่ 1: ความเข้มข้นของแข็ง', 'Part 1: solids concentration'), '%', '5', '1–15', T(E3 + ' (หนังสือใช้ 0.95 × อัตราป้อน จึงเป็นร้อยละโดยปริมาตร)' + AUR.th, E3 + ' (the book takes 0.95 × the feed rate, so a volume percentage)' + AUR.en)),
  r(T('ส่วนที่ 1: ความหนาแน่นของเหลว', 'Part 1: liquid density'), 'kg/m³', '1050', '800–1200', T(E3 + AUR.th, E3 + AUR.en)),
  r(T('ส่วนที่ 1: ความหนืดของเหลว', 'Part 1: liquid viscosity'), 'cP (mN·s/m²)', '4', '0.5–10', T(E3 + AUR.th, E3 + AUR.en)),
  r(T('ส่วนที่ 1: ความหนาแน่นของแข็ง', 'Part 1: solid density'), 'kg/m³', '2300', '1300–4000', T(E3 + AUR.th, E3 + AUR.en)),
  r(T('ส่วนที่ 1: ขนาดอนุภาค cut-off', 'Part 1: cut-off particle size'), 'µm', '10', '1–50', T(E3 + AUR.th, E3 + AUR.en)),
  r(T('ส่วนที่ 1: ชนิดเครื่องที่ใช้ค่าประสิทธิภาพ', 'Part 1: type whose efficiency is used'), '–', 'Solid bowl (basket)', 'tubular · disc · scroll · basket', TW + 'Table 18.11, p. 785; Ex 18.3, pp. 786–787'),
  r(T('ส่วนที่ 2: ความเร็วโบว์ล', 'Part 2: bowl speed'), 'r/min', '4000', '1500–4000', T(PE + 'Table 18-13, p. 18-127 (4000 r/min สำหรับเครื่อง 14 นิ้ว ใช้เป็นค่าสูงสุด)' + AUR.th, PE + 'Table 18-13, p. 18-127 (4000 r/min for the 14 in machine, used as the maximum)' + AUR.en)),
  r(T('ส่วนที่ 2: ความลึก pond', 'Part 2: pond depth'), 'mm', '40', '20–65', T(AUT.th + ' ไม่มีค่าพิมพ์ในแหล่งอ้างอิง', AUT.en + '; no printed value in the sources')),
  r(T('ส่วนที่ 2: ความเร็วเพลา pinion', 'Part 2: pinion shaft speed'), 'r/min', '0', '0–3900', T(AUT.th + ' (0 คือ pinion ยึดอยู่กับที่ ' + PE + 'p. 18-123)', AUT.en + ' (0 is a fixed pinion; ' + PE + 'p. 18-123)')),
  r(T('ส่วนที่ 2: อัตราทดเกียร์', 'Part 2: gear ratio'), '–', '100', '40–160', T(AUT.th + ' ไม่มีค่าพิมพ์ในแหล่งอ้างอิง', AUT.en + '; no printed value in the sources')),
  r(T('ค่าคงที่: g', 'Fixed: g'), 'm/s²', '9.81', FIX, TW + 'p. 785'),
  r(T('ค่าคงที่ ส่วนที่ 1: ประสิทธิภาพ tubular · disc · scroll · basket', 'Fixed, part 1: efficiency, tubular · disc · scroll · basket'), '%', TY.map(t => t.eff).join(' · '), FIX, TW + 'Table 18.11, p. 785'),
  r(T('ค่าคงที่ ส่วนที่ 2: เส้นผ่านศูนย์กลางภายในของโบว์ล', 'Fixed, part 2: bowl inside diameter'), 'in', '14 (355.6 mm)', FIX, PE + 'Table 18-13, p. 18-127'),
  r(T('ค่าคงที่ ส่วนที่ 2: ความยาวส่วนทรงกระบอก L', 'Fixed, part 2: cylinder length L'), 'mm', '400', FIX, T(AUT.th + ' ไม่มีค่าพิมพ์ในแหล่งอ้างอิง', AUT.en + '; no printed value in the sources')),
  r(T('ค่าคงที่ ส่วนที่ 2: ครึ่งมุมกรวย · รัศมีช่องกากออก', 'Fixed, part 2: half cone angle · solids discharge radius'), '° · mm', '10 · 120', FIX, T(AUT.th + ' (ครึ่งมุมกรวย 5° ถึง 20° ตาม ' + PE + 'p. 18-123)', AUT.en + ' (half cone angle 5° to 20° per ' + PE + 'p. 18-123)')),
  r(T('ค่าคงที่ ส่วนที่ 2: ตาราง 18-12 เครื่อง 14 นิ้ว 4000 r/min: G · ของเหลว · ของแข็ง', 'Fixed, part 2: Table 18-12, 14 in at 4000 r/min: G · liquid · solids'), '× g · gal/min · tons/h', '3,180 · to 75 · 0.5–1.5', FIX, PE + 'Table 18-12, p. 18-121'),
  r(T('ค่าคงที่ ส่วนที่ 2: ประสิทธิภาพของชนิด scroll', 'Fixed, part 2: efficiency of the scroll type'), '%', '60', FIX, TW + 'Table 18.11, p. 785'),
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'การเลือกเครื่องด้วยค่า Σ และค่า Σ ของเครื่องที่วาด (คำนวณสด)' : 'Selection by the sigma value, and sigma of the machine drawn (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
const lg = Math.log10;
function liveTab(panel, api) {
  const th = api.lang === 'th', L2 = (a, b) => th ? a : b;
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[L2('ตามตัวอย่าง', 'The example'), DEF], [L2('ใช้แถว scroll', 'Scroll row'), { ...DEF, type: 2 }], [L2('cut-off 5 µm', 'Cut-off 5 µm'), { ...DEF, d: 5, type: 2 }], [L2('โบว์ล 2500 r/min', 'Bowl at 2500 r/min'), { ...DEF, N: 2500 }], [L2('pond ลึก 62 mm', 'Pond 62 mm deep'), { ...DEF, depth: 62 }], [L2('back-drive 3900 r/min', 'Back-drive at 3900 r/min'), { ...DEF, Np: 3900 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  const mk = () => { const c = document.createElement('div'); c.className = 'eq-ctl'; return c; }, c1 = mk(), c2 = mk();
  const add = (box_, a, b, k, lo, hi, s, f) => ctl(box_, th ? a : b, P[k], lo, hi, s, f, v => { P[k] = v; upd(); });
  add(c1, 'อัตราป้อนของผสม', 'Slurry feed rate', 'Qf', 1, 20, 0.5, v => v.toFixed(1) + ' m³/h');
  add(c1, 'ความเข้มข้นของแข็ง', 'Solids concentration', 'xs', 1, 15, 0.5, v => v.toFixed(1) + ' %');
  add(c1, 'ความหนาแน่นของเหลว', 'Liquid density', 'rhoL', 800, 1200, 10, v => v + ' kg/m³');
  add(c1, 'ความหนืดของเหลว', 'Liquid viscosity', 'mu', 0.5, 10, 0.1, v => v.toFixed(1) + ' cP');
  add(c1, 'ความหนาแน่นของแข็ง', 'Solid density', 'rhoS', 1300, 4000, 50, v => v + ' kg/m³');
  add(c1, 'ขนาดอนุภาค cut-off', 'Cut-off particle size', 'd', 1, 50, 0.5, v => v.toFixed(1) + ' µm');
  add(c1, 'ชนิดที่ใช้ค่าประสิทธิภาพ', 'Type whose efficiency is used', 'type', 0, 3, 1, v => api.L(TN[v]) + ' (' + TY[v].eff + ' %)');
  add(c2, 'ความเร็วโบว์ล', 'Bowl speed', 'N', 1500, 4000, 50, v => v + ' r/min');
  add(c2, 'ความลึก pond', 'Pond depth', 'depth', 20, 65, 1, v => v + ' mm');
  add(c2, 'ความเร็วเพลา pinion', 'Pinion shaft speed', 'Np', 0, 3900, 50, v => v + ' r/min');
  add(c2, 'อัตราทดเกียร์', 'Gear ratio', 'ratio', 40, 160, 1, v => v + ' : 1');
  const o1 = document.createElement('div'), o2 = document.createElement('div'), cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart';
  panel.appendChild(pre);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 1: Towler & Sinnott Ex 18.3 (เลือกชนิดเครื่องและหาค่า Σ ที่ต้องการ)', 'Part 1: Towler & Sinnott Ex 18.3 (choose the type and find the sigma value needed)')}</h3>`); panel.append(c1, o1, cv);
  panel.insertAdjacentHTML('beforeend', `<h3>${L2('ส่วนที่ 2 (ผู้จัดทำเพิ่ม): ค่า Σ ของโบว์ล 14 นิ้วที่วาด และ differential speed', 'Part 2 (added by the author): sigma of the 14 inch bowl drawn, and the differential speed')}</h3>`); panel.append(c2, o2, cv2);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `ส่วนที่ 1 ใช้สมการ 18.25 (Q = 2 u<sub>g</sub> Σ) และ 18.26 (กฎของ Stokes) กับตาราง 18.11 ของ Towler & Sinnott (2022), pp. 785–787 ตัวประกอบ 2 มาจากนิยามของขนาด cut-off คืออนุภาคขนาดนี้ถูกแยกออกได้ 50 % การตัดสินว่าจุดทำงาน “อยู่ในแถว” ของตาราง 18.11 เมื่อ Q/Σ อยู่ระหว่างปลายทั้งสองที่พิมพ์ไว้ และเส้นตรงบนกราฟ log-log ที่ลากเชื่อมปลายทั้งสอง เป็นวิธีอ่านของผู้จัดทำ ส่วนที่ 2 ใช้สมการ 18-117 ของ Perry’s (2008), p. 18-127 สำหรับโบว์ลทรงกระบอก โดยใช้เฉพาะความยาวส่วนทรงกระบอกและไม่นับส่วนกรวย ซึ่งเป็นข้อสมมติของผู้จัดทำ สมการ 18-116 แสดงไว้เทียบ ความเร่ง G = Ω²r/g ตาม p. 18-115 อัตราของเหลวและของแข็งในตาราง 18-12 (p. 18-121) เป็นค่าทั่วไปของเครื่อง 14 นิ้ว แปลงหน่วยด้วยตัวคูณที่พิมพ์ใต้ตารางนั้น Reynolds number ของอนุภาคที่ผนังโบว์ลคิดจาก ρ<sub>L</sub> u<sub>g</sub> G d / μ เป็นข้อตรวจของผู้จัดทำ เพราะ Towler ให้สมการ 18.26 ไว้สำหรับกรณีที่กฎของ Stokes ใช้ได้ (p. 785) และ Perry’s นับการใช้กฎของ Stokes ที่หลายเท่าของ g เป็นข้อสมมติอย่างง่ายข้อหนึ่งของทฤษฎี Σ (p. 18-127) ความยาวโบว์ล ความลึก pond อัตราทดเกียร์ และรูปทรงของ beach เป็นค่าที่ผู้จัดทำเลือก ค่า Σ ในตาราง 18-13 จึงแสดงไว้ข้างกันเพื่อดูอันดับขนาดเท่านั้น ไม่ใช่การตรวจสอบ ขนาด cut-off ที่เครื่องทำได้ใช้ประสิทธิภาพ 60 % ของชนิด scroll จากตาราง 18.11 ซึ่ง Perry’s เตือนว่าประสิทธิภาพของ decanter แปรได้กว้างตามความยากง่ายในการลำเลียงกากและปัจจัยอื่น differential speed = (ความเร็วโบว์ล − ความเร็ว pinion) / อัตราทด ตาม p. 18-123`
    : `Part 1 uses Eq 18.25 (Q = 2 u<sub>g</sub> Σ) and Eq 18.26 (Stokes’ law) with Table 18.11 of Towler & Sinnott (2022), pp. 785–787. The factor 2 comes from the definition of the cut-off size: 50 % of particles of this size are removed. Taking the operating point as “inside a row” of Table 18.11 when Q/Σ lies between the two printed ends, and the straight lines that join the two ends on the log-log chart, are the author’s reading. Part 2 uses Eq 18-117 of Perry’s (2008), p. 18-127, for a straight rotating bowl, with the length of the cylindrical section only and no credit for the cone, which is the author’s assumption; Eq 18-116 is shown beside it. G = Ω²r/g as on p. 18-115. The liquid and solids rates of Table 18-12 (p. 18-121) are typical values for the 14 in machine, converted with the factors printed under that table. The particle Reynolds number at the bowl wall, ρ<sub>L</sub> u<sub>g</sub> G d / μ, is the author’s check, because Towler gives Eq 18.26 for where Stokes’ law applies (p. 785) and Perry’s lists Stokes’ law extended to many g among the simplifying assumptions of the sigma theory (p. 18-127). The bowl length, the pond depth, the gear ratio and the beach geometry are the author’s choices, so the Σ value of Table 18-13 is shown beside the result for the order of magnitude only, not as a check. The cut-off size the machine reaches uses the 60 % efficiency of the scroll type from Table 18.11; Perry’s warns that the efficiency of decanters varies widely with cake conveyability and other factors. Differential speed = (bowl speed − pinion speed) / gear ratio, p. 18-123.`}</div>`);
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, fl = h.flags, yes = L2('อยู่ในช่วง', 'inside'), no = L2('นอกช่วง', 'outside');
    o1.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('ของเหลวล้น Q = (1 − ส่วนของแข็ง) × อัตราป้อน', 'Liquid overflow Q = (1 − solids fraction) × feed')}</td><td>${fmt(h.Q)} m³/h = ${sci(h.Qs)} m³/s</td></tr>
      <tr><td>${L2('ของแข็งที่เข้า (โดยปริมาตร)', 'Solids fed (by volume)')}</td><td>${fmt(h.Vs)} m³/h</td></tr>
      <tr><td>Δρ</td><td>${fmt(h.dRho)} kg/m³</td></tr>
      <tr><td>${L2('ความเร็วตกภายใต้แรงโน้มถ่วง u<sub>g</sub> (สมการ 18.26)', 'Settling velocity under gravity u<sub>g</sub> (Eq 18.26)')}</td><td>${sci(h.ug)} m/s</td></tr>
      <tr><td>Q/Σ = 2 u<sub>g</sub> ${L2('(สมการ 18.25)', '(Eq 18.25)')}</td><td>${sci(h.qs)} m/s</td></tr>
      <tr><td>${L2('Σ ตามทฤษฎี (ประสิทธิภาพ 100 %)', 'Theoretical Σ (100 % efficiency)')}</td><td>${fmt(h.sigTh)} m²</td></tr>
      <tr><td><b>${L2('Σ ที่ต้องการ เมื่อใช้ประสิทธิภาพของ ', 'Σ needed with the efficiency of ')}${api.L(TN[P.type])}</b></td><td><b>${fmt(h.sig)} m²</b></td></tr></table>
      <table class="eq-kv"><tr><td><b>${L2('ตาราง 18.11: ชนิด · ประสิทธิภาพ · ช่วง Q/Σ (m/s) · Q (m³/h)', 'Table 18.11: type · efficiency · Q/Σ range (m/s) · Q (m³/h)')}</b></td><td><b>Q/Σ · Σ (m²)</b></td></tr>
      ${TY.map((t, i) => `<tr><td>${api.L(TN[i])} · ${t.eff} % · ${sci(t.a[1])} ${L2('ถึง', 'to')} ${sci(t.b[1])} · ${t.a[0]} ${L2('ถึง', 'to')} ${t.b[0]}</td><td><span class="eq-badge ${h.fits[i] ? 'b-ok' : 'b-warn'}">${h.fits[i] ? yes : no}</span> ${fmt(h.sigAll[i])}</td></tr>`).join('')}</table>`
      + (fl.noType ? w(L2('Q/Σ นี้อยู่นอกช่วงของทุกแถวในตาราง 18.11', 'This Q/Σ is outside every row of Table 18.11.')) : '')
      + (!fl.noType && fl.notFit ? w(L2('Q/Σ นี้อยู่นอกช่วงของชนิดที่เลือก ดูแถวที่ขึ้นว่าอยู่ในช่วง', 'This Q/Σ is outside the row of the type selected; see the rows marked inside.')) : '')
      + (!fl.notFit && fl.bigQ ? w(L2(`Q ${fmt(h.Q)} m³/h สูงกว่าค่าบนของแถวนี้ (${TY[P.type].b[0]} m³/h) ตัวอย่างในหนังสือก็เป็นกรณีนี้ (5.23 เทียบกับ 4 m³/h ของชนิด basket) แต่ในรูป 18.51 หน้าเดียวกัน จุดทำงานของตัวอย่างดูจะอยู่ในพื้นที่ basket type (ผู้จัดทำอ่านจากรูป) อัตราไหลอย่างเดียวจึงไม่ตัดชนิดนี้ออก ดูหมายเหตุของข้อ T5 ในแท็บ Book check`, `Q of ${fmt(h.Q)} m³/h is above the upper flow of this row (${TY[P.type].b[0]} m³/h). The book’s example is such a case (5.23 against the 4 m³/h of the basket type), but in Fig 18.51 on the same page its duty appears to fall inside the basket area (the author’s reading), so the flow alone does not rule the type out. See the note of point T5 in the Book check tab.`)) : '')
      + (!fl.notFit && fl.smallQ ? w(L2('Q ต่ำกว่าค่าล่างของแถวนี้', 'Q is below the lower flow of this row.')) : '');
    api.drawChart(cv, { x: [-8, -3.5], y: [-1.2, 2.2], xLabel: 'log₁₀ (Q/Σ, m/s)', yLabel: 'log₁₀ (Q, m³/h)',
      series: TY.map((t, i) => ({ pts: [[lg(t.a[1]), lg(t.a[0])], [lg(t.b[1]), lg(t.b[0])]], color: ['#7c3aed', '#059669', '#d97706', '#2563eb'][i], label: ['tubular', 'disc', 'scroll', 'basket'][i], width: i === P.type ? 3.5 : 2 })),
      points: [{ x: Math.max(-8, Math.min(-3.5, lg(h.qs))), y: Math.max(-1.2, Math.min(2.2, lg(h.Q))), color: '#b91c1c', label: L2('จุดทำงาน', 'duty') }] });
    o2.innerHTML = `<table class="eq-kv">
      <tr><td>${L2('ความเร็วเชิงมุม Ω', 'Angular speed Ω')}</td><td>${fmt(h.W)} rad/s</td></tr>
      <tr><td>${L2('รัศมีโบว์ล r<sub>b</sub> · รัศมีผิว pond r<sub>p</sub>', 'Bowl radius r<sub>b</sub> · pond surface radius r<sub>p</sub>')}</td><td>${(B.rb * 1000).toFixed(1)} · ${(h.rp * 1000).toFixed(1)} mm</td></tr>
      <tr><td><b>Σ ${L2('ของโบว์ลที่วาด (สมการ 18-117, L = 400 mm)', 'of the bowl drawn (Eq 18-117, L = 400 mm)')}</b></td><td><b>${fmt(h.s117)} m²</b></td></tr>
      <tr><td>Σ ${L2('จากสมการ 18-116', 'from Eq 18-116')}</td><td>${fmt(h.s116)} m²</td></tr>
      <tr><td>${L2('Σ ในตาราง 18-13 ของ Perry’s: เครื่อง 14 นิ้ว 4000 r/min (1.34 × 10⁴ ft²)', 'Σ in Perry’s Table 18-13: 14 in machine at 4000 r/min (1.34 × 10⁴ ft²)')}</td><td>${fmt(h.tab14)} m²</td></tr>
      <tr><td>${L2('G ที่ผนังโบว์ล · ที่ผิว pond', 'G at the bowl wall · at the pond surface')}</td><td>${fmt(h.Gw)} · ${fmt(h.Gp)} g</td></tr>
      <tr><td><b>${L2('ขนาด cut-off ที่เครื่องนี้ทำได้ที่ Q ของส่วนที่ 1 (ประสิทธิภาพ 60 %)', 'Cut-off size this machine reaches at the Q of part 1 (60 % efficiency)')}</b></td><td><b>${fmt(h.dCut)} µm</b></td></tr>
      <tr><td>${L2('Q ที่สมการ Σ เพียงอย่างเดียวให้ขนาด cut-off ของส่วนที่ 1 (ไม่ใช่กำลังการผลิตของเครื่อง)', 'Q at which the sigma equation alone gives the cut-off size of part 1 (not a rated capacity)')}</td><td>${fmt(h.Qmax)} m³/h</td></tr>
      <tr><td>${L2('ตาราง 18-12 ของ Perry’s เครื่อง 14 นิ้ว 4000 r/min: ของเหลวถึง 75 gal/min · ของแข็ง 0.5–1.5 tons/h (แปลงด้วยตัวคูณในหมายเหตุของตาราง)', 'Perry’s Table 18-12, 14 in at 4000 r/min: liquid to 75 gal/min · solids 0.5–1.5 tons/h (converted with the factors in the table’s note)')}</td><td>${fmt(h.Q12)} m³/h · ${fmt(h.ms12)} kg/h</td></tr>
      <tr><td>${L2('ของแข็งที่ป้อนในส่วนที่ 1 (ปริมาตรของแข็ง × ความหนาแน่นของแข็ง)', 'Solids fed in part 1 (solids volume × solid density)')}</td><td>${fmt(h.ms)} kg/h</td></tr>
      <tr><td>${L2('Reynolds number ของอนุภาคขนาด cut-off ที่ผนังโบว์ล (ข้อตรวจของผู้จัดทำ)', 'Particle Reynolds number of the cut-off size at the bowl wall (author’s check)')}</td><td>${fmt(h.Rew)}</td></tr>
      <tr><td>${L2('Σ ในตาราง 18-13 แถว 14 นิ้วอีกแถว (long bowl configuration 3.0 × 10⁴ ft²)', 'Σ of the other 14 in row of Table 18-13 (long bowl configuration, 3.0 × 10⁴ ft²)')}</td><td>${fmt(M.SCROLLS[LONG14].S)} m²</td></tr>
      <tr><td>${L2('beach: ความยาวตามแกนช่วงจมใน pond · ช่วงแห้ง (รูปทรงของผู้จัดทำ)', 'Beach: axial length under the pond · dry (author’s geometry)')}</td><td>${(h.beachWet * 1000).toFixed(0)} · ${(h.beachDry * 1000).toFixed(0)} mm</td></tr>
      <tr><td>Differential speed = (${P.N} − ${P.Np}) / ${P.ratio}</td><td>${fmt(h.dn)} r/min</td></tr></table>`
      + (fl.coarse ? w(L2(`ที่อัตราไหลนี้ เครื่องที่วาดแยกได้ถึงขนาด ${fmt(h.dCut)} µm ซึ่งหยาบกว่าขนาด cut-off ที่ต้องการ (${P.d} µm) ต้องลดอัตราไหล เพิ่มความเร็วโบว์ล หรือใช้เครื่องที่มี Σ มากกว่า`, `At this flow the machine drawn cuts at ${fmt(h.dCut)} µm, coarser than the cut-off size wanted (${P.d} µm). Lower the flow, raise the bowl speed, or use a machine with a larger Σ.`)) : '')
      + (fl.negLevel ? w(L2('ผิว pond อยู่ที่รัศมีเล็กกว่ารัศมีช่องกากออก (120 mm) คู่มือเรียกว่า liquid level เป็นลบ ต้องมี baffle disc และ differential ต่ำ มิฉะนั้นของเหลวจะออกทางปลายกาก (Alfa Laval, 2020, p. 55) โมเดลไม่ได้วาด baffle disc', 'The pond surface is at a smaller radius than the solids discharge radius (120 mm). The manual calls this a negative liquid level: it needs a baffle disc and a low differential, or liquid leaves at the solids end (Alfa Laval, 2020, p. 55). No baffle disc is drawn.')) : '')
      + (fl.overRow ? w(L2(`ค่า Q ${fmt(h.Qmax)} m³/h ข้างบนมาจากสมการ Σ เท่านั้น แถว scroll ของตาราง 18.11 พิมพ์อัตราไหลไว้ 0.7 ถึง 15 m³/h ที่ Q/Σ 1.5 × 10⁻⁶ ถึง 1.5 × 10⁻⁵ m/s จุดนี้อยู่นอกช่วงนั้น จึงไม่ควรอ่านเป็นกำลังการผลิต`, `The Q of ${fmt(h.Qmax)} m³/h above comes from the sigma equation only. The scroll row of Table 18.11 prints flows of 0.7 to 15 m³/h at Q/Σ of 1.5 × 10⁻⁶ to 1.5 × 10⁻⁵ m/s; this point is outside that range, so do not read it as a capacity.`)) : '')
      + (fl.over12 ? w(L2(`อัตราของเหลว ${fmt(h.Q)} m³/h หรือของแข็ง ${fmt(h.ms)} kg/h ของส่วนที่ 1 เกินค่าที่ตาราง 18-12 ของ Perry’s พิมพ์ไว้สำหรับเครื่อง 14 นิ้ว (ของเหลวถึง ${fmt(h.Q12)} m³/h ของแข็งถึง ${fmt(h.ms12)} kg/h) งานนี้ใหญ่เกินเครื่องที่วาด`, `The liquid rate of ${fmt(h.Q)} m³/h or the solids rate of ${fmt(h.ms)} kg/h of part 1 is above what Perry’s Table 18-12 prints for the 14 in machine (liquid to ${fmt(h.Q12)} m³/h, solids to ${fmt(h.ms12)} kg/h). The duty is too large for the machine drawn.`)) : '')
      + (fl.stokes ? w(L2(`Reynolds number ของอนุภาคที่ผนังโบว์ลเท่ากับ ${fmt(h.Rew)} สมการ 18.26 ใช้ได้เมื่อกฎของ Stokes ใช้ได้ (Towler & Sinnott, 2022, p. 785) ซึ่งต้องการ Reynolds number ต่ำ ผู้จัดทำใช้ค่า 1 เป็นเส้นเตือน (ค่านี้ไม่ได้มาจากหน้าที่อ้าง) เมื่อเกินเส้นนี้อนุภาคตกช้ากว่าที่สมการให้ ค่า Q ข้างบนจึงดีเกินจริง (ขนาด cut-off ที่เครื่องทำได้ ค่า Σ และ G ไม่ได้ใช้อนุภาคขนาดนี้)`, `The particle Reynolds number at the bowl wall is ${fmt(h.Rew)}. Eq 18.26 holds where Stokes’ law applies (Towler & Sinnott, 2022, p. 785), which needs a low Reynolds number; the author uses 1 as the warning line (this value is not from the pages cited). Above it the particle settles more slowly than the equation gives, so the Q above is too favourable (the cut-off size reached, Σ and G do not use this particle size).`)) : '')
      + (fl.noDiff ? w(L2('differential เป็นศูนย์หรือติดลบ: สกรูไม่ลำเลียงกากไปทางปลายกรวย', 'Zero or negative differential: the conveyor does not carry the cake towards the conical end.')) : '');
    const xs = []; for (let n = 1500; n <= 4000; n += 100) xs.push(n);
    api.drawChart(cv2, { x: [1500, 4400], y: [0, 1500], xLabel: L2('ความเร็วโบว์ล (r/min)', 'Bowl speed (r/min)'), yLabel: 'Σ (m²)',
      series: [{ pts: xs.map(n => [n, M.live({ ...P, N: n }).s117]), color: '#2563eb', label: L2('สมการ 18-117 ที่ความลึก pond นี้', 'Eq 18-117 at this pond depth') }],
      points: [{ x: 4000, y: h.tab14, color: '#6b7280', label: 'Table 18-13', r: 4, dx: -74, dy: 14 }, { x: P.N, y: h.s117, color: '#b91c1c', label: L2('ที่วาด', 'drawn'), dx: 8, dy: -14 }] });
    LIVE.perf = { depth: P.depth / 1000, lag: h.dn > 0 };
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `เทียบกับค่าที่พิมพ์ใน Towler & Sinnott (2022) Ex 18.3, pp. 786–787 ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % ข้อที่มี b คำนวณซ้ำจากค่าที่หนังสือพิมพ์ ข้อที่ไม่ผ่านแสดงเป็น FAIL พร้อมเหตุผล ไม่มีการปรับค่าให้ตรง ข้อ G1 เทียบ G ของเครื่องที่วาดกับค่าที่พิมพ์ในตาราง 18-12 ของ Perry’s (2008), p. 18-121 นอกจากข้อนี้ ส่วนที่ 2 ของแท็บ Live ไม่มีตัวอย่างคำนวณในแหล่งอ้างอิงให้เทียบ จึงไม่มีข้อตรวจ`
    : `Against the values printed in Towler & Sinnott (2022) Ex 18.3, pp. 786–787: ${ok} of ${tp.length} points pass at a tolerance of 0.5 %. Points marked b recompute from the book’s printed values. A point that misses is shown as FAIL with the reason; nothing is tuned to match. Point G1 compares the G of the machine drawn with the value printed in Perry’s Table 18-12 (2008), p. 18-121. Apart from that, part 2 of the Live tab has no worked example in the sources to compare with.`}</div>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book < 0.01 ? sci(t.book) : t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null;
  const th = api.lang === 'th', Lx = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(q => `<tr><td>${Lx(q.sym)} · ${Lx(q.unit)}<br><span class="eq-src">${Lx(q.src)}</span></td><td>${Lx(q.def)} [${Lx(q.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
// camera close-ups: [target, distance, view direction]
const LOCKS = [[0.75, -0.35, -0.3], 2.6, [0.75, 0.25, 1]], OPEN = [[0, 0.15, 0], 2.9, [0.3, 0.5, 1]], BOWLV = [[0.05, 0.05, 0], 2.1, [0.35, 0.45, 1]], INSIDE = [[0, 0, 0], 2.3, [0.2, 0.15, 1]], DRIVE = [[-0.6, 0, 0], 2.6, [-0.45, 0.25, 1]];
const FOCUS = [null, INSIDE, INSIDE, null, LOCKS, LOCKS, OPEN, OPEN, BOWLV, OPEN, LOCKS, null];
const CUTS = fieldSteps.map(s => !!s.cut);
const FFOCUS = { vib: [[0, 0, 0], 2.8, [0.3, 0.2, 1], true], cloudy: [[-0.25, 0.08, 0], 1.5, [-0.2, 0.2, 1], true], wet: [[0.2, 0.08, 0], 1.4, [0.3, 0.2, 1], true], torque: [[-0.7, 0, 0], 1.7, [-0.4, 0.2, 1], true], wear: [[0.3, 0.05, 0], 1.2, [0.4, 0.25, 1], true], block: [[0, -0.45, 0], 2.8, [0.3, -0.03, 1], true], level: [[0.15, 0.08, 0], 1.6, [0.25, 0.2, 1], true] };
const FDEPTH = { cloudy: 0.025, wet: 0.055, level: 0.064 };
const INNER = ['scroll', 'feedzone', 'pond', 'convbearings', 'feedtube'], SPINNING = parts.filter(p => p.spin).map(p => p.id);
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
  const St = api.S, field = St.mode === 'field', perf = St.mode === 'perf' ? LIVE.perf : null, fault = St.mode === 'faults' ? LIVE.fault : null, s = LIVE.step;
  const inner = St.mode === 'view' && !St.explodeTarget && INNER.includes(St.selected);
  viewState(api, fault ? 'f' + fault : field ? 'field' + (CUTS[s] ? 'c' : '') : perf ? 'perf' : inner ? 'inner' : null, fault ? FFOCUS[fault][3] : field ? CUTS[s] : true, fault ? FFOCUS[fault] : null);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (St.mode !== 'view' || St.selected || St.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  const out = St.explode > 0.03, run = field ? RUNNING[s] : true, w = St.playing ? dt * 6 * St.speed * (out ? 0.15 : 1) : 0;
  // the engine holds every spinning part still in field mode; in the steps where the machine still runs, turn them here
  if (field && run) for (const k of SPINNING) api.parts.get(k).spinner.rotation.x += w;
  // the conveyor lags the bowl (exaggerated); no lag when the differential is zero (overload fault, or a live setting with no differential)
  const lagOn = run && fault !== 'torque' && !(perf && !perf.lag); if (lagOn) LIVE.lag += w * 0.12;
  const lag = St.mode === 'whatif' ? St.viewAng * 0.12 : LIVE.lag;   // the what-if views keep their own angle
  const b = api.parts.get('bowl').spinner.rotation.x; for (const k of ['scroll', 'feedzone']) api.parts.get(k).spinner.rotation.x = b - lag;
  // pond: depth from the live panel or a fault case; no pond once the machine is stopped and drained, or when exploded
  setDepth(St.mode === 'whatif' && St.view ? St.view.depth : perf ? perf.depth : fault && FDEPTH[fault] ? FDEPTH[fault] : B.depth);
  const wet = !out && (field ? WET[s] : true); LIVE.pond.visible = wet; LIVE.cake.visible = wet && !(field && s === 11);
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  flows.forEach(o => { o.visible = !out; });   // the engine shows no flow in field mode
}
function onClose() { LIVE.perf = null; }

export default {
  id: 'decanter-centrifuge', kicker: T('Equipment3D · เครื่องเหวี่ยงแยกแบบ decanter', 'Equipment3D · Decanter centrifuge'),
  title: T('Decanter (Scroll) Centrifuge', 'Decanter (Scroll) Centrifuge'),
  subtitle: T('โมเดลเชิงสอน: decanter แนวนอนแบบไหลสวนทาง โบว์ล 14 นิ้ว 4000 r/min ตามแถว scroll conveyor ของ Perry’s Table 18-13 ชื่อชิ้นส่วนตามคู่มือ decanter ของ Alfa Laval · การเลือกเครื่องด้วยค่า Σ เทียบกับ Towler & Sinnott Ex 18.3', 'Teaching model: a horizontal countercurrent decanter with a 14 inch bowl at 4000 r/min, after the scroll conveyor row of Perry’s Table 18-13; part names after the Alfa Laval decanter manual · selection by the sigma value checked against Towler & Sinnott Ex 18.3'),
  fieldNote: T('ผู้จัดทำจัดลำดับขั้นจากบทความปลอดภัยในคู่มือ decanter ของ Alfa Laval (2020) และ 29 CFR 1910.147 คู่มือส่วนที่อ่านให้เพียงข้อกำหนดและข้อห้าม แต่ไม่ได้ให้ลำดับการหยุดและสตาร์ตโดยละเอียด ขีดจำกัดการสั่นและอุณหภูมิลูกปืน หรือขั้นตอนถอดโบว์ล จึงต้องใช้คู่มือของเครื่องจริงเสมอ ส่วนขั้นตอนนี้ใช้กับของผสมที่ไม่ไวไฟและไม่เป็นพิษ สิ่งที่ไม่ได้วาด: ปั๊มป้อน แหล่งน้ำ flush อุปกรณ์รับของเหลว อุปกรณ์ลำเลียงกาก วาล์วทางออก แผงควบคุม เครื่องมือยก สลักยึดฝาครอบ และ baffle disc', 'The order of the steps is the author’s, built from the safety chapter of the Alfa Laval decanter manual (2020) and 29 CFR 1910.147. The pages read give requirements and prohibitions; they do not give the detailed stop and start sequence, the vibration and bearing temperature limits, or the procedure for taking the bowl apart. Always use the manual of the real machine. The procedure is for a slurry that is neither flammable nor toxic. Not drawn: the feed pump, the flush water source, the liquid receiving equipment, the solids conveyor, any discharge valves, the control panel, the lifting gear, the cover bolts and a baffle disc.'),
  parts, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.008, onStep, onFrame,
  init(api) { api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.shadow.normalBias = 0.02; }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[XSW, 0.06, ZSW + 0.11, 'mainswitch'], [XFL, -0.42, 0.17, 'feedvalve'], [XFL, -0.42, ZFW + 0.17, 'flushvalve']], lotoScale: 0.5,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, spinAxis: [0, 0], capColor: 0x64748b, whatIf, proportions, about,
  viewDir: [0.35, 0.28, 1.0], viewDist: 0.92,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: a horizontal, countercurrent, two-phase decanter centrifuge with gravity liquid discharge over dam plates. The 14 inch inside diameter of the bowl and the 4000 r/min speed are those of a scroll conveyor row of Perry’s Table 18-13; part names follow the Alfa Laval decanter manual (ch. 5) and Perry’s Section 18. It is not a drawing of any one product. The gearbox is drawn at the liquid end and the feed tube and belt drive at the conical end, as in the section drawing of the Alfa Laval (2017) leaflet; Fig 18-155 of Perry’s (p. 18-123) has the bowl drive at the solids end as well, but puts the scroll drive at that same end and the feed inlet at the liquid end. The cylinder length (400 mm), the 10° half cone angle, the solids discharge radius, the pond depth, the flight pitch, the gear ratio, the feed and flush piping with its valves, the single main switch, the support structure and every other size are the author’s choices and are visual, except the main motor: a 20 hp motor (the typical size in Perry’s Table 18-12 for the 14 in scroll machine) drawn to the NEMA 256T frame sizes. The guards are drawn see-through, one gear stage is drawn inside the gearbox, the bearings are plain rings, and the cake layer is not calculated. The animation turns far slower than the machine and exaggerates the lag of the conveyor. The textbook example (Towler & Sinnott Ex 18.3) sizes a machine by its sigma value and selects a basket type; it does not describe this machine. Options named in the sources but not drawn: a paring disc for pressurised liquid discharge, a baffle disc, three-phase and cocurrent designs, vertical machines, and shaft seals for pressure service.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §7.5, Table 7.2, p. 253; §18.6.3, pp. 782–787; Eqs 18.25, 18.26; Table 18.11; Fig. 18.51; Ex 18.3.',
    'Green, D. W., &amp; Perry, R. H. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Section 18, Centrifuges, pp. 18-115, 18-121 to 18-124, 18-127, 18-140 to 18-142; Eqs 18-116, 18-117; Tables 18-12 and 18-13; Fig. 18-180.',
    'Alfa Laval. (2020). <i>Decanter centrifuge manual</i> (document 200000331-4-EN-GB). Ch. 2, Safety instructions, pp. 31–36; Ch. 5, Operation, pp. 53–55.',
    'Alfa Laval. (2017). <i>STNX decanter centrifuge: High-performance decanter centrifuge for starch production</i> [Product leaflet], pp. 1–4.',
    'ABB Motors and Mechanical. (n.d.). <i>Baldor-Reliance EM2334T: 20 HP, 1770 RPM, 3 PH, 60 Hz, 256T, TEFC</i> [Product page]. Viewed 25 December 2026. Used for the overall length of the main motor.',
    'The Engineering ToolBox. (n.d.). <i>Electrical motors: Frame dimensions</i> [Web table of NEMA frame dimensions]. Viewed 25 December 2026. A secondary source that repeats the NEMA values; used for frame 256T.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494; (f)(3), pp. 494–495; Appendix A, p. 496.',
  ],
};
void [AL, ST, OS, XK1, XK2, RCS, XC0];
