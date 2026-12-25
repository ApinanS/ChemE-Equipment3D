// Horizontal gas–liquid separator — Equipment3D item (C4)
// Sizes from Towler & Sinnott (2022) Ex 16.3 (10,000 kg/h of liquid + 12,500 kg/h of vapour at 21 bar: 1.1 × 4.4 m, half full, no demister);
// layout after Fig 16.12, with the weir of its second arrangement in the default view.
import * as M from './model.js';
import { T, TW, SA, E, D, R, HD, LV, X0, X1, YC, YB, YT, XIN, XOUT, XW, XLO, HW, HE, YVB, YTOP, YL, YDR, ZDR, YF, RMH, XMH, XMF, XV, XLCV, XVENT, XPSV, XG, XN2, XDA, YLC, XLC, S9, UP, headR, LIVE, PG, poolGeo } from './dims.js';
import { parts, readDrawn } from './parts.js';
import { whatIf as WI, proportions, about, CASES, speeds } from './about.js';
import { fieldSteps, faults, quiz, STATE } from './field.js';

// ---------- flow paths (used in every mode except Performance, which shows drops only) ----------
const V_ = () => LIVE.S?.view?.perf, wv = () => { const v = V_(); return !v || v.kind === 'big'; }, wl = p => { const v = V_(); return !v || (v.kind === 'big' && (v.id === 'cs' || v.id === 'cn' ? p.x < 0 && p.y > YB + 0.05 : v.weir || p.x < -0.6 || (p.x > XLO - 0.06 && p.y < YVB + 0.04))); };
const PATHS = [
  ...[-0.30, -0.10, 0.12].map((z, j) => ({ wi: wv, color: 0xf59e0b, n: 40, pts: [[-3.3, YTOP, 0], [XIN - 0.13, YTOP, 0], [XIN - 0.02, YTOP - 0.10, 0], [XIN, YT + 0.02, 0], [XIN, YT - 0.10, z * 0.2], [XIN + 0.27 * (j === 1 ? -1 : 1), YT - 0.14, z], [XIN + 0.55, YT - 0.16 - 0.05 * j, z * 1.1], [0, YT - 0.14 - 0.05 * j, z * 1.1], [XOUT - 0.35, YT - 0.14 - 0.03 * j, z], [XOUT, YT - 0.04, z * 0.2], [XOUT, YTOP - 0.12, 0], [XOUT + 0.12, YTOP, 0], [3.3, YTOP, 0]] })),
  ...[-0.20, 0.10].map((z, j) => ({ wi: wl, color: 0x1d4ed8, n: 34, pts: [[-3.3, YTOP - 0.03, 0], [XIN - 0.13, YTOP - 0.03, 0], [XIN - 0.02, YTOP - 0.12, 0], [XIN, YT + 0.02, 0], [XIN, YT - 0.12, z * 0.2], [XIN + 0.24, YT - 0.18, z], [XIN + 0.27, YB + HW, z], [XIN + 0.5, YB + 0.30, z], [XW - 0.35, YB + 0.30, z], [XW - 0.05, YB + HW + 0.02, z], [XW + 0.05, YB + HW + 0.015, z], [XW + 0.12, YB + HE, z * 0.8], [XLO, YVB + 0.12, z * 0.3], [XLO, YB - 0.06, 0], [XLO, YL + 0.10, 0], [XLO + 0.10, YL, 0], [3.4, YL, 0]] })),
];

// ---------- performance panel ----------
const DEF = { V: E.V, L: E.L, LD: E.LD, hL: 0.5, hold: E.hold, demister: false };
const P = { tab: 'live', ...DEF }, isSmall = () => P.D < 1;                 // P.D 0.92: the first try of Ex 16.3
const rng = (a, b) => T(a + ' · ช่วงกำหนดโดยผู้จัดทำ', b + ' · range set by the author');
const INPUTS = [
  { sym: T('อัตราไอ', 'Vapour rate'), unit: 'kg/h', def: '12,500', range: '4000–25,000', src: rng('Ex 16.3, p. 603 · ความหนาแน่น 23.6 kg/m³ คงที่', 'Ex 16.3, p. 603 · density fixed at 23.6 kg/m³') },
  { sym: T('อัตราของเหลว', 'Liquid rate'), unit: 'kg/h', def: '10,000', range: '2000–20,000', src: rng('Ex 16.3, p. 603 · ความหนาแน่น 962.0 kg/m³ คงที่', 'Ex 16.3, p. 603 · density fixed at 962.0 kg/m³') },
  { sym: T('ระดับของเหลว / เส้นผ่านศูนย์กลาง (hL/D)', 'Liquid level / diameter (hL/D)'), unit: '–', def: '0.5', range: '0.3–0.7', src: rng('p. 603: ใช้ครึ่งหนึ่งในการออกแบบเบื้องต้น ที่ค่าอื่นผู้จัดทำใช้พื้นที่ส่วนของวงกลม', 'p. 603: half for preliminary designs; at other values the author uses the area of the circular segment') },
  { sym: T('เวลากักของเหลวที่ต้องการ', 'Liquid hold-up time required'), unit: 'min', def: '10', range: '5–20', src: rng('Ex 16.3, p. 604: อย่างน้อย 10 นาที', 'Ex 16.3, p. 604: at least 10 minutes') },
  { sym: T('ความยาว / เส้นผ่านศูนย์กลาง (L/D) ของถังที่ต้องการ', 'Length / diameter (L/D) of the vessel needed'), unit: '–', def: '4', range: '3–5', src: T('ตารางใน p. 603: 3 ถึง 20 bar, 4 ที่ 20–35 bar, 5 เมื่อเกิน 35 bar ไม่มีผลต่อถังที่เลือก', 'Table on p. 603: 3 up to 20 bar, 4 at 20–35 bar, 5 above 35 bar. It does not change the vessel chosen') },
  { sym: T('แผ่นดักหยด (demister pad)', 'Demister pad'), unit: '–', def: T('ไม่มี', 'none'), range: T('มี / ไม่มี', 'on / off'), src: T('p. 601: มีแผ่นใช้ us = ut ไม่มีแผ่นใช้ 0.15 ut', 'p. 601: with a pad us = ut; without, 0.15 ut') },
  { sym: T('ถังที่เลือก', 'Vessel chosen'), unit: 'm', def: '1.1 × 4.4', range: T('1.1 หรือ 0.92', '1.1 or 0.92'), src: T('ทั้งสองขนาดจาก Ex 16.3, p. 604', 'Both sizes from Ex 16.3, p. 604') },
  { sym: T('ค่าคงที่: ความหนืดของไอ', 'Fixed: viscosity of the vapour'), unit: 'mPa·s', def: '0.013', range: T('คงที่', 'fixed'), src: T('โจทย์ไม่ให้ ผู้จัดทำใช้ค่าของก๊าซใน Ex 3.1 ของ Stewart & Arnold (2008, p. 126) สำหรับหาความเร็วตกของหยด', 'Not given in the example; the author uses the gas of Ex 3.1 in Stewart & Arnold (2008, p. 126) for the falling speed of drops') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดของถังแยกแบบนอน (คำนวณสด)' : 'Horizontal separator sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
const n0 = v => v.toLocaleString('en-US', { maximumFractionDigits: 0 });
function liveTab(panel, api) {
  const th = api.lang === 'th', L_ = (a, b) => th ? a : b;
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[L_('ค่าตาม Ex 16.3', 'Ex 16.3 values'), {}], ['25,000 kg/h', { V: 25000 }], [L_('ระดับ 0.3', 'Level 0.3'), { hL: 0.3 }], [L_('ระดับ 0.7', 'Level 0.7'), { hL: 0.7 }], [L_('ใส่แผ่นดักหยด', 'With a pad'), { demister: true }], [L_('ถัง 0.92 m', '0.92 m vessel'), { D: E.Dstd1 }]].forEach(([t, v]) => { const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { delete P.D; P.from = null; Object.assign(P, DEF, v); api.rerenderPanel(); }; pre.appendChild(b); }); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, L_('อัตราไอ', 'Vapour rate'), P.V, 4000, 25000, 100, v => n0(v) + ' kg/h', v => { P.V = v; upd(); });
  ctl(c, L_('อัตราของเหลว', 'Liquid rate'), P.L, 2000, 20000, 100, v => n0(v) + ' kg/h', v => { P.L = v; upd(); });
  ctl(c, L_('ระดับของเหลว hL/D', 'Liquid level hL/D'), P.hL, 0.3, 0.7, 0.01, v => v.toFixed(2), v => { P.hL = v; upd(); });
  ctl(c, L_('เวลากักที่ต้องการ', 'Hold-up required'), P.hold, 5, 20, 1, v => v.toFixed(0) + ' min', v => { P.hold = v; upd(); });
  ctl(c, L_('L/D ของถังที่ต้องการ', 'L/D of the vessel needed'), P.LD, 3, 5, 0.1, v => v.toFixed(1), v => { P.LD = v; upd(); });
  ctl(c, L_('แผ่นดักหยด', 'Demister pad'), P.demister ? 1 : 0, 0, 1, 1, v => v ? L_('มี', 'on') : L_('ไม่มี', 'off'), v => { P.demister = !!v; upd(); });
  ctl(c, L_('ถังที่เลือก', 'Vessel chosen'), isSmall() ? 0 : 1, 0, 1, 1, v => v ? '1.1 × 4.4 m' : '0.92 × 3.68 m', v => { if (v) delete P.D; else P.D = E.Dstd1; api.rerenderPanel(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.3.1, §16.3.3 และ Ex 16.3, pp. 601–604: ut จากสมการ 16.6 · us = 0.15 ut ถ้าไม่มีแผ่นดักหยด หรือ ut ถ้ามี · เวลาที่หยดต้องใช้คือ hv/us เวลาที่มีคือ Lv/uv เมื่อเท่ากันจะได้เส้นผ่านศูนย์กลางเล็กสุด · เวลากัก = ปริมาตรของเหลว / อัตราไหล โดยไม่นับหัวถังและฝาย · ความเร็วตกของหยด: Stewart & Arnold (2008), pp. 110–112'
    : 'Method of Towler & Sinnott (2022) §16.3.1, §16.3.3 and Ex 16.3, pp. 601–604: ut Eq. 16.6 · us = 0.15 ut without a demister pad, ut with one · the drops need hv/us and have Lv/uv; setting the two equal gives the least diameter · hold-up time = liquid volume / flow, leaving out the heads and the weir · falling speed of drops: Stewart & Arnold (2008), pp. 110–112'}</div>`);
  function upd() {
    const h = M.live(P), n = h.need, dr = h.drawn, pts = { s: [], f: [] };
    for (let v = 4000; v <= 25000; v += 1000) { const q = M.live({ ...P, V: v }); pts.s.push([v, q.need.Dmin]); pts.f.push([v, q.Dfit]); }
    api.drawChart(cv, { x: [4000, 26000], y: [0, Math.max(1.6, ...pts.f.map(v => v[1])) * 1.05], xLabel: L_('อัตราไอ, kg/h', 'Vapour rate, kg/h'), yLabel: L_('เส้นผ่านศูนย์กลาง, m', 'Diameter, m'),
      series: [{ pts: pts.s, color: '#b91c1c', label: L_('หยดตกทัน', 'drops') }, { pts: pts.f, color: '#2563eb', label: L_('หยดและเวลากัก', 'drops and hold-up') }, { pts: [[4000, h.D], [25000, h.D]], color: '#6b7280', label: L_('ถังที่เลือก', 'chosen'), dash: [5, 4] }],
      points: [{ x: P.V, y: h.Dfit, color: '#111827', label: L_('จุดนี้', 'this case'), dy: 14, dx: P.V > 20000 ? -52 : 7 }] });
    const ok = (b, t) => `<span class="eq-badge ${b ? 'b-ok' : 'b-bad'}">${t}</span>`, um = d => (d * 1e6).toFixed(0), warn = t => `<div class="eq-warnline">${t}</div>`;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>ut (Eq. 16.6) · us</td><td>${n.u_t.toFixed(3)} · ${n.us.toFixed(3)} m/s</td></tr>
      <tr><td>${L_('อัตราไหลของไอ · ของเหลว', 'Flow of vapour · liquid')}</td><td>${n.Vv.toFixed(3)} · ${n.QL.toFixed(5)} m³/s</td></tr>
      <tr><td>${L_('เส้นผ่านศูนย์กลางเล็กสุดให้หยดตกทัน · ให้กักของเหลวพอด้วย', 'Least diameter for the drops · for the hold-up as well')}</td><td>${n.Dmin.toFixed(2)} · ${h.Dfit.toFixed(2)} m</td></tr>
      <tr><td>${L_('ความเร็วไอในถังที่เลือก', 'Vapour velocity in the vessel chosen')}</td><td>${dr.uv.toFixed(3)} m/s</td></tr>
      <tr><td>${L_('เวลาที่หยดต้องใช้ / เวลาที่ไออยู่ในถัง', 'Time the drops need / time the vapour spends')}</td><td>${dr.treq.toFixed(1)} / ${dr.tact.toFixed(1)} s ${ok(h.ok.settle, h.ok.settle ? 'OK' : L_('ตกไม่ทัน', 'not in time'))}</td></tr>
      <tr><td>${L_('เวลากักของเหลว / ที่ต้องการ', 'Liquid hold-up / required')}</td><td>${(dr.thold / 60).toFixed(1)} / ${P.hold.toFixed(0)} min ${ok(h.ok.hold, h.ok.hold ? 'OK' : L_('สั้นเกินไป', 'too short'))}</td></tr>
      <tr><td>${L_('หยดเล็กที่สุดที่ตกทันแม้เริ่มจากบนสุด', 'Smallest drop that falls in time even from the top')}</td><td>${um(dr.dcut)} µm</td></tr></table>
      <div class="eq-src">${L_('หนังสือปัด 0.84 m เป็นขนาดท่อมาตรฐาน 0.92 m แล้วคูณ 1.2 ได้ 1.1 m จึงใหญ่กว่าค่าเล็กสุดที่คำนวณตรง ๆ คือ 1.04 m', 'The book rounds 0.84 m up to the standard pipe size of 0.92 m and multiplies by 1.2 to get 1.1 m, so its answer is larger than the exact minimum of 1.04 m')}</div>
      ${P.from ? warn(L_('แท็บนี้ไม่มีฝายและไม่แสดงวาล์วที่ค้าง ดูกรณีนั้นใน What if', 'This tab has no weir and does not show a stuck valve; see What if for that case')) : ''}
      ${P.up ? warn(L_('แท็บนี้คำนวณเฉพาะถังนอน ตัวเลขของถังตั้งอยู่ใน What if', 'This tab works on horizontal vessels only; the figures of the upright one are in What if')) : ''}
      ${P.LD !== E.LD ? warn(L_('L/D มีผลเฉพาะเส้นผ่านศูนย์กลางที่ต้องการ ถังที่เลือกยังยาว 4 เท่าของเส้นผ่านศูนย์กลาง', 'L/D only changes the diameter needed; the vessel chosen stays 4 diameters long')) : ''}
      ${P.demister ? warn(L_('ใส่แผ่นดักหยดแล้ว ซึ่ง Ex 16.3 ไม่มี หยดเล็กที่ลอยไปถึงทางออกถูกแผ่นดักไว้ในภาพ', 'Pad fitted, unlike Ex 16.3; in the picture it catches the fine drops that reach the outlet')) + (dr.uv < 0.3 * n.u_t ? warn(L_('ไอในถังช้ากว่า 30 % ของความเร็วออกแบบ แผ่นอาจเก็บหยดได้ไม่ดี (Stewart & Arnold, 2008, p. 98) ให้ดูความเร็วผ่านตัวแผ่นซึ่งเล็กกว่าหน้าตัดถัง', 'The vapour in the vessel is slower than 30 % of the design velocity, so a pad may collect poorly (Stewart & Arnold, 2008, p. 98). Check the velocity through the pad itself, which is smaller than the vessel')) : '') : ''}
      <div class="eq-src">${L_('ภาพไม่มีฝาย ตาม Ex 16.3 ระดับของเหลวเลื่อนตาม hL/D หยดสีน้ำเงินตกทัน หยดสีแดงไปถึงทางออก', 'The picture has no weir, as in Ex 16.3. The level follows hL/D. Blue drops fall in time, red ones reach the outlet')}</div>`;
    LIVE.perf = { v: { ...speeds(h), kind: isSmall() ? 'small' : 'big', id: 'perf', pad: P.demister, main: P.hL * h.D, end: P.hL * h.D, weir: false } };
    api.setFlowRate(Math.max(0.3, P.V / E.V));
  }
  upd();
}
const LIVE0 = M.live(DEF), rest = api => { LIVE.perf = { v: { ...speeds(LIVE0), kind: 'big', id: 'perf', pad: false, main: HW, end: HW, weir: false } }; api.setFlowRate(1); };
function checkTab(panel, api) {
  rest(api); const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่คำนวณเทียบกับคำตอบที่พิมพ์ใน Ex 16.3 (Towler & Sinnott, 2022, pp. 603–604) เกณฑ์ 0.5 % เพราะทุกค่ามาจากสูตร และไม่ได้ปรับค่าใดให้ผ่าน ข้อที่ลงท้ายด้วย b คิดซ้ำจากตัวเลขที่หนังสือพิมพ์' : 'Values computed here against the Ex 16.3 answers (Towler & Sinnott 2022, pp. 603–604). Tolerance 0.5 %, since every value comes from a formula; nothing was tuned to pass. Points ending in b redo the book’s arithmetic from its printed numbers.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  rest(api); const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${typeof r.range === 'string' ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- scene state ----------
const near = (p, d, dir = [0.1, 0.12, 1]) => [p, d, dir], ALL = d => near([0, 1.65, 0], d, [0.12, 0.2, 1]);
const FOCUS = [ALL(8.2), ALL(8.6), near([0.8, 2.3, 0], 6.0, [0.1, 0.15, 1]), near([0.8, 1.3, 0.2], 6.6, [0.12, 0.3, 1]), ALL(8.4), ALL(8.6), ALL(8.6), near([-2.7, 1.2, 0.2], 4.4, [-0.7, 0.3, 1]), ALL(7.6), near([-2.7, 1.2, 0.2], 4.4, [-0.7, 0.3, 1]),
  near([-0.4, 1.55, 0], 5.6, [0.05, 0.12, 1]), near([1.9, 1.35, 0], 3.0, [0.1, 0.25, 1]), ALL(8.6), ALL(8.4)];
const PF = { saddles: near([0, 0.8, 0], 6.4, [0.2, 0.2, 1]), diverter: near([XIN, YT - 0.15, 0], 2.2, [0.25, 0.1, 1]), weir: near([XW, YB + 0.35, 0], 2.6, [-0.35, 0.3, 1]), vortex: near([XLO, YVB, 0], 1.7, [0.1, 0.45, 1]), demister: near([XOUT, YT - 0.2, 0], 2.4, [0.1, 0.05, 1]), liquid: near([0, YC, 0], 5.6), level: near([XLC, YB + 0.55, 0], 2.4, [0.5, 0.1, 1]), mhCover: near([X0 - 0.35, YC, 0], 2.9, [-0.9, 0.2, 0.9]),
  relief: near([XPSV + 0.1, YT + 0.45, 0], 2.4, [0.15, 0.15, 1]), vent: near([1.1, YT + 0.75, 0], 3.6, [0.1, 0.2, 1]), spool: near([1.6, YF, 0], 2.4, [0.1, 0.2, 1]), gauge: near([XG, YT + 0.3, 0], 1.5, [0.1, 0.1, 1]), lcv: near([XLCV - 0.2, YL + 0.05, 0], 2.0, [0.3, 0.3, 1]), drain: near([2.0, 0.6, 0.3], 3.4, [0.3, 0.35, 1]), blinds: ALL(8.0), n2: near([XN2, 1.7, -0.3], 4.6, [-0.5, 0.35, 1]), air: near([-1.6, 1.3, 0.1], 5.6, [-0.3, 0.2, 1]), small: near([0, YC, 0], 6.0), upright: near([0, 2.8, 0], 8.0) };
const INNER = ['diverter', 'weir', 'vortex', 'demister', 'liquid', 'small', 'upright', 'air'];
// faults: [focus, level in the main body, level at the outlet, drop picture]
const CS = WI.solve('cs').perf, FF = { carry: [near([0, 1.75, 0], 6.0), HW, HE, 'v25'], high: [near([0, 1.7, 0], 6.0), CS.main, CS.end, 'cs'], blowby: [near([1.6, 1.3, 0], 4.0, [0.1, 0.2, 1]), HW, 0, 'co'], vortex: [near([XLO, 1.2, 0], 2.2, [0.1, 0.3, 1]), HW, 0.15, null], foam: [near([0, 1.7, 0], 6.0), HW, HE, null], sand: [near([0, 1.45, 0], 5.6), HW, HE, null], levelread: [near([1.9, 1.5, 0], 3.6, [0.3, 0.08, 1]), 0.70, 0.70, null] };
let home = null, fly = null, cutWas = null, shown = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone(), as = api.camera.aspect, k = f && f[1] >= 4.5 ? Math.max(1.12, 1.5 / as) : as < 0.9 ? 1.45 : 1.12;   // the wide views must fit the width of the picture
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1] * k) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { LIVE.step = i; if (i >= 0) { LIVE.asp = api.camera.aspect; focusOn(api, FOCUS[i], false); LIVE.ts = 0; { const q = i ? STATE[i - 1] : { main: HW, end: HE, p: PG }; LIVE.main = q.main; LIVE.end = q.end; LIVE.press = q.p; } } }
function viewState(api, key, cut, f) {                                 // key: what is on show; cut: true, false or null (leave as it was); f: close-up, null for the whole vessel, undefined to keep the camera
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = cut === null ? cutWas : cut; if (api.S.cut !== want) api.ui.setCut(want); if (f !== undefined) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected) { home = fly = null; if (key0 && key0 !== 'whatif') LIVE.refit = key0.startsWith('field') ? 1.2 : 0.05; } else focusOn(api, null, true); }
}
const REAL = parts.map(q => q.id).filter(k => k !== 'small' && k !== 'upright');
function solo(api, k) { if (LIVE.solo === k) return; LIVE.solo = k; REAL.forEach(q => { api.parts.get(q).obj.visible = !k; }); ['small', 'upright'].forEach(q => { api.parts.get(q).obj.visible = q === k; }); }
// drops, spilling liquid and escaping gas: small spheres placed on every frame
const SZ = [15, 20, 28, 40, 55, 75, 110, 160, 240], ND = 234, NC = 24, NG = 80, NF = 60, frac = x => x - Math.floor(x), rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
const BIG = { R, xa: XIN + 0.22, xb: XOUT, top: YT + 0.22 }, SMALL = { R: S9.R, xa: S9.xin + 0.10, xb: S9.xout, top: YC + S9.R + 0.22 };
function extras(api) {
  const T3 = api.THREE, mk = (c, n, o = 1) => { const q = new T3.InstancedMesh(new T3.SphereGeometry(1, 10, 8), new T3.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o }), n); q.frustumCulled = false; q.visible = false; api.scene.add(q); return q; };
  LIVE.down = mk(0x1d4ed8, ND); LIVE.up = mk(0xdc2626, ND); LIVE.coal = mk(0x1e3a8a, NC); LIVE.gas = mk(0xf59e0b, NG); LIVE.spill = mk(0x3b82f6, NF);
}
// horizontal vessel: the drop is carried from the inlet to the outlet in the time that the vapour spends in the vessel, and falls at its own speed meanwhile
function dropAt(i, t, v, g, lev) {
  const d = SZ[i % 9], lo = YC - g.R + lev, hi = YC + g.R - 0.02, y0 = lo + 0.02 + (hi - lo - 0.02) * rnd(i, 91), vf = v.fall(d * 1e-6), tf = (y0 - lo) / vf, falls = tf < v.tact, per = v.tact * 1.12, s = frac(t / per + rnd(i, 57)) * per, r = 0.008 + 0.012 * Math.sqrt((d - 15) / 225);
  const zm = Math.min(Math.sqrt(Math.max(0, g.R ** 2 - (y0 - YC) ** 2)), Math.sqrt(Math.max(0, g.R ** 2 - (lo - YC) ** 2))) - 0.03, z = -0.02 - Math.max(0, zm - 0.02) * rnd(i, 13) * 0.8;
  if (s > (falls ? tf : v.pad ? v.tact : per)) return null;
  if (s <= v.tact) return [g.xa + (g.xb - g.xa) * s / v.tact, y0 - vf * s, z, r, !falls];
  const u = (s - v.tact) / (per - v.tact), y1 = y0 - vf * v.tact; return [g.xb, y1 + (g.top - y1) * u, z * (1 - u) ** 2 * 0.3 - 0.012, r, true];
}
// upright vessel: the drop moves up or down at the difference of the two speeds
function dropUp(i, t, v) {
  const d = SZ[i % 9], vf = v.fall(d * 1e-6) - UP.u, up = vf < 0, w = Math.max(0.03, Math.abs(vf)), lo = UP.LL, hi = UP.TL1 + UP.HD + 0.2, y0 = lo + 0.06 + rnd(i, 91) * (UP.YIN + 0.4 - lo), L = up ? hi - y0 : y0 - lo, u = frac(t / Math.min(14, L / w) + rnd(i, 57)), y = up ? y0 + L * u : y0 - L * u;
  const c = y > UP.TL1 ? Math.max(0, 1 - (y - UP.TL1) / UP.HD) ** 0.7 : 1, q = UP.R * (0.06 + 0.86 * Math.sqrt(rnd(i, 3))) * Math.max(0.05, c), a = Math.PI + Math.PI * rnd(i, 5); return [q * Math.cos(a), y, Math.min(-0.012, q * Math.sin(a)), 0.010 + 0.016 * Math.sqrt((d - 15) / 225), up];
}
function pool(T3, o, key, h, xa, xb, ha, hb) { o.visible = h > 0.015; if (!o.visible) return; const C = LIVE.geo ??= new Map(), k = key + h.toFixed(2); if (o.userData.k === k) return; if (!C.has(k)) C.set(k, poolGeo(T3, +h.toFixed(2), xa, xb, ha, hb, R - 0.004, HD - 0.004)); o.geometry = C.get(k); o.userData.k = k; }
const step1 = (a, b, d) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), d);
function onFrame(api, dt) {
  if (!LIVE.down) extras(api);
  const S = api.S, T3 = api.THREE, field = S.mode === 'field', wi = S.mode === 'whatif' && S.view ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, F = fault ? FF[fault] : null, perf = S.mode === 'perf' ? LIVE.perf : null, s = field ? Math.max(0, LIVE.step) : -1, st = field ? STATE[s] : null, out = S.explode > 0.03;
  LIVE.t += dt; LIVE.ts = (LIVE.ts || 0) + dt; const ts = LIVE.ts;
  if (S.mode === 'quiz' && S.explodeTarget) api.ui.setExplode(0);
  const qp = S.mode === 'quiz' ? S.quizOrder[S.quizIdx]?.part : null, sel = qp || (S.mode === 'view' && !S.explodeTarget ? S.selected : null), lone = S.mode === 'view' && !S.explodeTarget && (S.selected === 'small' || S.selected === 'upright') ? S.selected : null;
  if (S.mode === 'whatif') viewState(api, 'whatif', true); else if (F) viewState(api, 'f' + fault, true, F[0]); else if (field) viewState(api, 'field' + (st.cut ? 'c' : ''), st.cut); else if (sel && PF[sel]) viewState(api, 's' + sel, INNER.includes(sel) ? true : null, PF[sel]); else if (perf) viewState(api, 'perf', true, null); else viewState(api, null);
  if (fly) { const k = Math.min(1, dt * 6); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1.2) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (S.mode !== 'view' || S.selected || S.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (LIVE.sun && LIVE.sun.castShadow === !!F) LIVE.sun.castShadow = !F;                       // no shadows of faded parts in the faults
  const pv = wi ?? perf?.v ?? null, alone = lone ?? (pv && pv.kind !== 'big' ? pv.kind : null); if (perf && S.flow) api.ui.setFlow(false); solo(api, alone);
  // state of the plant
  const weir = pv ? pv.weir : true, V = st ? { ...st } : { v: { in: 1, out: 1, liq: 1, dr: 0, fl: 1 }, vent: 0, da: 0, db: 0, n2: 0, hose: sel === 'n2' ? 1 : 0, bl: 0, mh: 0, air: 0, spool: 1, main: F ? F[1] : pv ? pv.main : HW, end: F ? F[2] : pv ? pv.end : HE, p: PG };
  if (field && LIVE.step >= 0 && Math.abs(api.camera.aspect - LIVE.asp) > 0.02) { LIVE.asp = api.camera.aspect; focusOn(api, FOCUS[LIVE.step], false); }   // the side panel has opened or the window has changed
  if (field) {
    if (s === 3 && ts < 9) { V.v = { ...V.v, dr: 1 }; V.n2 = 1; if (ts < 1) { V.main = HW; V.end = 0.20; V.da = V.db = 0; } }                                      // drain with a gentle flow of nitrogen, then shut the common line
    if (s === 4 && ts < 12) { const up = ts % 4 < 2; V.hose = 1; V.n2 = up ? 1 : 0; V.vent = up ? 0 : 1; V.bl = up ? 0 : 1; V.p = up ? 4 : 0; }                                         // raise and lower the pressure
    if (s === 13 && ts < 19) { const up = ts % 4 < 2, n = ts < 8; V.v = { in: n ? 0 : 1, out: ts < 12 ? 0 : 1, liq: 0, dr: 0, fl: 1 }; V.hose = n ? 1 : 0; V.n2 = n && up ? 1 : 0; V.bl = n && !up ? 1 : 0; V.da = V.db = n ? 1 : 0; V.main = ts < 12 ? 0 : HW; V.end = ts < 17 ? 0 : HE; if (n) V.p = up ? 4 : 0; }   // purge through the bleeds, then pressure, vapour outlet, main body, end compartment and last the liquid outlet
    LIVE.press = step1(LIVE.press, V.p, dt * (s === 4 || (s === 13 && ts < 8) ? 2.4 : 6)); LIVE.main = step1(LIVE.main, V.main, dt * 0.12); LIVE.end = step1(LIVE.end, V.end, dt * 0.12);
    if (LIVE.end > LIVE.main && V.main > 0.3) LIVE.end = LIVE.main;
  } else { LIVE.press = V.p; LIVE.main = V.main; LIVE.end = V.end; }
  if (!alone) {
    const one = !weir || LIVE.main > HW + 0.004, a = one ? 0 : LIVE.main; LIVE.pm.visible = LIVE.pe.visible = LIVE.pa.visible = false;
    if (!out) { if (one) pool(T3, LIVE.pa, 'a', LIVE.main, X0, X1, 1, 1); else { pool(T3, LIVE.pm, 'm', a, X0, XW - 0.005, 1, 0); pool(T3, LIVE.pe, 'e', LIVE.end, XW + 0.005, X1, 0, 1); } }
    api.parts.get('weir').obj.visible = weir; api.parts.get('spool').obj.visible = !!V.spool; LIVE.cap.visible = !V.spool; LIVE.hose.visible = !!V.hose || (out && S.selected === 'n2');
    const seen = fault === 'levelread' ? HE : one ? LIVE.main : LIVE.end, g = Math.max(0.002, Math.min(YLC[1] - YLC[0], seen + YB - YLC[0])); LIVE.gl.scale.y = g; LIVE.gl.visible = g > 0.003;
    LIVE.nd.rotation.z = 2.35 - Math.max(0, LIVE.press) / 40 * 4.7;
    for (const k of ['in', 'out', 'liq', 'dr', 'fl']) LIVE.stem[k].position.y = V.v[k] ? 0.06 : 0;
    const ax = (o, on) => { o.rotation.z = on ? Math.PI / 2 : 0; }; for (const k of ['vent', 'da', 'db', 'n2']) ax(LIVE.lev[k], V[k]); ['bin', 'bout', 'bliq', 'bdr'].forEach(k => ax(LIVE.lev[k], V.bl));
    const ang = V.mh ? 1.95 : 0; LIVE.mhA = field ? LIVE.mhA + (ang - LIVE.mhA) * Math.min(1, dt * 3) : 0; LIVE.mh.rotation.y = LIVE.mhA * LIVE.mhDir;
    api.parts.get('air').obj.visible = field ? !!V.air : sel === 'air' || (out && S.selected === 'air');
    api.parts.get('demister').obj.visible = pv ? !!pv.pad : !field && !fault && (sel === 'demister' || out);
    LIVE.sand.visible = fault === 'sand'; LIVE.foam.visible = fault === 'foam'; LIVE.vb.visible = fault !== 'vortex'; LIVE.funnel.visible = fault === 'vortex'; LIVE.funnel.rotation.y = LIVE.t * 5;
  }
  // drops
  const inside = !sel || ['shell', 'liquid', 'diverter', 'demister', 'weir'].includes(sel), v = wi ?? (F ? (F[3] ? WI.solve(F[3]).perf : null) : perf ? perf.v : lone ? WI.solve(lone === 'small' ? 'z9' : 'zu').perf : S.flow && S.cut && !field && !out && inside && S.mode !== 'quiz' ? WI.solve('v12').perf : null), t = wi ? (S.viewAng ?? 0) / 6 : LIVE.t;
  const m = LIVE.m ??= new T3.Matrix4(), put = (o, on, n, fn) => { o.visible = !!on; if (!on) return; for (let i = 0; i < n; i++) { const p = fn(i), k = p ? p[3] : 0; m.makeScale(k, k, k); m.setPosition(p ? p[0] : 0, p ? p[1] : -9, p ? p[2] : 0); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  const g = alone === 'small' ? SMALL : BIG, lev = alone === 'small' ? S9.R : v && wi ? v.main : LIVE.main, dry = v && v.id === 'cn';
  const P_ = v ? Array.from({ length: ND }, (_, i) => alone === 'upright' ? dropUp(i, t, v) : dropAt(i, t, v, g, dry ? 0.03 : lev)) : [];
  put(LIVE.down, v, ND, i => P_[i] && !P_[i][4] ? P_[i] : null); put(LIVE.up, v, ND, i => P_[i] && P_[i][4] ? P_[i] : null);
  put(LIVE.coal, v && v.pad && !alone, NC, i => { const u = frac(t / 1.6 + rnd(i, 7)), y0 = YT - 0.27; return [XOUT + 0.36 * (rnd(i, 2) - 0.5), y0 - (y0 - YB - LIVE.main) * u * (0.35 + 0.65 * u), -0.02 - 0.3 * rnd(i, 4), 0.022]; });
  // liquid spilling over the weir, and gas escaping through the liquid outlet
  const spill = !alone && !out && weir && !field && Math.abs(LIVE.main - HW) < 0.005 && LIVE.end < HW - 0.05 && S.cut && (v || S.flow || F) && S.mode !== 'quiz', gas = v && v.blow && !alone;
  put(LIVE.spill, spill, NF, i => { const u = frac(t * 1.1 + rnd(i, 21)), h = HW - LIVE.end - 0.01, w = Math.sqrt(R * R - (HW - R) ** 2) - 0.03; return [XW + 0.012 + 0.16 * u, YB + HW - h * u * u, -0.015 - w * rnd(i, 22) * 0.93, 0.012]; });
  put(LIVE.gas, gas, NG, i => { const u = frac(t * 0.5 + i / NG), q = rnd(i, 5), x0 = XLO + (weir ? 0.5 * (q - 0.62) : 2.2 * (q - 0.85)), y0 = YC + 0.10 + 0.25 * rnd(i, 8), z0 = -0.03 - 0.25 * rnd(i, 6), yo = YB - 0.02; if (u < 0.55) { const a = u / 0.55, e = 1 - (1 - a) ** 1.6; return [x0 + (XLO - x0) * e, y0 + (yo - y0) * a, z0 * (1 - e) - 0.012, 0.014]; } const b = (u - 0.55) / 0.45, L1 = yo - YL, L2 = 1.35, q1 = b * (L1 + L2); return q1 < L1 ? [XLO, yo - q1, 0.06, 0.014] : [XLO + q1 - L1, YL, 0.062, 0.014]; });
}
// the view is fitted to the tall upright vessel only while its group is on show
const whatIf = { ...WI, note(id) { const z = id[0] === 'z', c = id[0] === 'c'; if (LIVE.wz !== z || LIVE.wc !== c) { LIVE.wz = z; LIVE.wc = c; whatIf.focus = c ? ['shell', 'lcv', 'level'] : z ? ['shell', 'upright'] : ['shell']; setTimeout(() => { if (LIVE.S?.mode === 'whatif') LIVE.api.ui.frame({ keepDir: true }); }, 0); } return WI.note(id); },
  onFit(api) { api.parts.get('shell').obj.visible = true; api.parts.get('upright').obj.visible = !!LIVE.wz; LIVE.solo = undefined; }, toPerf: id => { delete P.D; const { ...o } = CASES[id]; Object.assign(P, DEF, o); P.from = id === 'co' || id === 'cn' || id === 'cs' || id === 'c0' ? id : null; P.up = id === 'zu'; P.tab = 'live'; } };
function onClose(api) { LIVE.perf = null; P.from = null; P.up = false; if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'horizontal-separator', kicker: T('Equipment3D · ถังแยกก๊าซกับของเหลวแบบนอน', 'Equipment3D · Horizontal gas–liquid separator'),
  title: T('Horizontal Gas–Liquid Separator', 'Horizontal Gas–Liquid Separator'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.3 (ของเหลว 10,000 kg/h กับไอ 12,500 kg/h ที่ 21 bar ถัง 1.1 × 4.4 m ของเหลวครึ่งถัง ไม่มีแผ่นดักหยด) · ฝายตาม Fig. 16.12 ซึ่ง Ex 16.3 ไม่มี', 'Teaching composite: sizes from Towler & Sinnott Ex 16.3 (10,000 kg/h of liquid and 12,500 kg/h of vapour at 21 bar, 1.1 × 4.4 m, half full, no mist pad) · weir from Fig. 16.12, not part of Ex 16.3'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติของ Kister (1990) Sec. 10–11 ซึ่งเขียนสำหรับหอกลั่น 29 CFR 1910.146/.147 (ฉบับปี 2002) และ BP Hazards of Nitrogen แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ ไม่ได้วาดแหล่งไนโตรเจน จุดต่อไนโตรเจนของท่อ flare ตัว flare ถังรับของระบบระบาย บันได อุปกรณ์ช่วยเหลือ และเครื่องอื่นที่ใช้ท่อร่วมกัน', 'The author arranged the order of the steps from the guidelines of Kister (1990) Sec. 10–11, written for distillation columns, 29 CFR 1910.146/.147 (2002 edition) and BP Hazards of Nitrogen. None of them gives a numbered sequence; always follow the procedure of the site. Not drawn: the nitrogen supply, the nitrogen connection of the flare branch, the flare, the vessel of the closed drain system, ladders, rescue gear and other equipment on the shared lines.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.018, onStep, onFrame,
  init(api) { LIVE.S = api.S; LIVE.api = api; LIVE.mhA = 0; LIVE.mhDir ??= 1; readDrawn(api); api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.normalBias = 0.02; LIVE.sun = o; } }); onFrame(api, 0); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[-XV.in, YTOP + 0.46, 0.12, 'piping'], [XV.out, YTOP - 0.24, 0.14, 'piping'], [XV.liq, YL + 0.36, 0.12, 'piping'], [XV.dr, YDR + 0.32, ZDR + 0.10, 'drain'], [XV.fl, YF + 0.36, 0.12, 'vent'], [XN2, YT + 0.44, 0.12, 'n2']], lotoScale: 1.9,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.3, 0.32, 1.0], viewDist: 0.95,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, length, liquid level and the absence of a mist pad come from Towler &amp; Sinnott Ex 16.3. The weir and the place of the pad follow their Fig. 16.12; Ex 16.3 has no weir, so the calculation and Performance leave it out. The author calculated the wall and chose the steel. The inlet diverter follows Stewart &amp; Arnold; the width and position of the vortex breaker follow Kister. The saddles, all nozzles, the level instruments, the gauge, the relief valve, the vent and flare line, the drains, the nitrogen connection, the manhole, the valves and the blinds are visual. The example does not name the fluid; the author treats it as flammable. Not drawn: the pressure control valve, the high- and low-level switches, wave breakers, insulation, ladders and platforms. Kister writes about distillation columns; the author applies his advice to a separator.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.3.1–16.3.3, pp. 600–604; Ex 16.3, pp. 603–604; Eqs 16.6–16.7; Fig. 16.12, p. 603; Eq. 14.13, pp. 447–450, with Table 14.2, p. 448, and Table 14.3, p. 449; saddles, p. 472; Table 7.2, p. 254, with pp. 252 and 255 (purchase cost).',
    'Stewart, M., &amp; Arnold, K. (2008). <i>Gas-liquid and liquid-liquid separators</i>. Gulf Professional Publishing. Ch. 3, pp. 65–127; Ex 3.1, p. 126.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. pp. 90–91, 124, 138, 277, 282; Sec. 10.3, pp. 258–262; Sec. 11.3, pp. 289–291; Sec. 11.4, pp. 292–294; p. 295.',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i>. BP Process Safety Series, pp. 11–14, 18–19.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(4)–(6), p. 472; Appendix C, p. 481. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
    'Economics Studio (the instructor’s teaching workbook): record D222 of Seider, W. D., Lewin, D. R., Seader, J. D., Widagdo, S., Gani, R., &amp; Ng, K. M. (2016), <i>Product and process design principles</i> (4th ed.), ch. 16. The book itself was not read.',
  ],
};
void [TW, SA, LV, headR, RMH, XMH, XMF, XVENT, XDA];
