// Horizontal gas–liquid separator — Equipment3D item 6 (C4)
// Sizes from Towler & Sinnott (2022) Ex 16.3 (final design: D 1.1 m, L/D 4, liquid at half the diameter, no demister);
// layout after Fig 16.12 (p. 603), including its weir variant, which the professor asked to show (not part of Ex 16.3).
import * as M from './model.js';
import { mat, cylX, ringX, at, group, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const TS = (p) => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p);
const KI = (p) => T('Kister (1990), ' + p, 'Kister (1990), ' + p);

// ---------- dimensions (m); vessel axis along x ----------
const E = M.EX, D = E.Dnew, R = D / 2, RO = R + 0.008, HD = R / 2, LV = E.LD * D;
const X0 = -LV / 2, X1 = LV / 2, YC = 1.25;          // tangent lines; axis height on the saddles (visual)
const YL = YC - R + E.hvFrac * D;                     // liquid level at half the diameter (Ex 16.3)
const XIN = X0 + 0.45, XOUT = X1 - 0.45;              // inlet and vapour outlet set in from the ends (p. 604); positions visual
const XW = X1 - 0.75;                                 // weir position (visual); its height follows the liquid level set in Live
const XLO = X1 - 0.35, XMH = 0;                       // liquid outlet beyond the weir; top manhole (visual)
const XLC = [XW + 0.26, XW + 0.60];                   // level-instrument nozzles in the end compartment beyond the weir (visual)
const HE = 0.18, LY0 = YC - R + 0.10, LY1 = YC - R + 0.45;   // end-compartment level and instrument span (visual)
const LIVE0 = M.live({ V: E.V, L: E.L, LD: E.LD, hL: 0.5, hold: E.hold, demister: false });

let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), saddle: mat(T3, 0x56606b, 0.35, 0.6), weir: mat(T3, 0x9aa6b3, 0.7, 0.38), vb: mat(T3, 0x6b7785, 0.6, 0.45),
    pad: mat(T3, 0xc9ced6, 0.6, 0.8), grid: mat(T3, 0x5b6470, 0.6, 0.45), inst: mat(T3, 0x2f5d8a, 0.4, 0.5), glass: mat(T3, 0xa5d8ff, 0.1, 0.1, { transparent: true, opacity: 0.6 }),
    pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5),
    blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9), water: liq(0x1d4ed8, 0.5),
  };
  return MAT;
}

// ---------- helpers ----------
function headX(T3, x0, dir, r, t) {                    // 2:1 head on the x axis, open at x0
  const o = [], i = [], n = 18;
  for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; o.push(new T3.Vector2(r * Math.cos(a) + 1e-4, dir * HD * Math.sin(a))); i.push(new T3.Vector2((r - t) * Math.cos(a) + 1e-4, dir * (HD - t) * Math.sin(a))); }
  const pts = [...o, ...i.reverse(), o[0]]; if (dir < 0) pts.reverse();
  const g = new T3.LatheGeometry(pts, 64); g.rotateZ(-Math.PI / 2); g.translate(x0, YC, 0); return g;
}
const vpipe = (T3, r, x, y0, y1, z = 0, seg = 24) => { const g = new T3.CylinderGeometry(r, r, y1 - y0, seg); g.translate(x, (y0 + y1) / 2, z); return g; };
function topNozzle(T3, x, r, h, mt) { return [at(T3, vpipe(T3, r, x, YC + R - 0.05, YC + R + h), mt), at(T3, vpipe(T3, r + 0.05, x, YC + R + h - 0.03, YC + R + h, 0, 40), mt)]; }
function botNozzle(T3, x, r, h, mt) { return [at(T3, vpipe(T3, r, x, YC - R - h, YC - R + 0.05), mt), at(T3, vpipe(T3, r + 0.05, x, YC - R - h, YC - R - h + 0.03, 0, 40), mt)]; }
function sideNozzle(T3, x, y, r, zEnd, mt) { const zs = Math.sqrt(Math.max(0, R * R - (y - YC) ** 2)) - 0.03, g = new T3.CylinderGeometry(r, r, zEnd - zs, 20); g.rotateX(Math.PI / 2); g.translate(x, y, (zs + zEnd) / 2); return at(T3, g, mt); }
const SPEC = 0.26;
function spectacleV(T3, x, yr, rr, mt) {              // spectacle blind in a vertical line at height yr; closing = slide sideways by SPEC (+z)
  const ring = vpipe(T3, rr + 0.04, x, yr, yr + 0.012, 0, 40), blank = vpipe(T3, rr + 0.04, x, yr, yr + 0.012, SPEC, 40);
  const web = new T3.BoxGeometry(0.05, 0.012, SPEC - 2 * rr - 0.05); web.translate(x, yr + 0.006, SPEC / 2);
  return [at(T3, mergeGeometries([ring, blank, web]), mt), at(T3, vpipe(T3, rr, x, yr - 0.001, yr + 0.013, 0, 32), mats(T3).dark)];
}
function valveV(T3, x, y, r, M_) {
  const body = new T3.BoxGeometry(r * 2.2, 0.16, r * 2.4); body.translate(x, y, 0);
  const stem = new T3.CylinderGeometry(0.012, 0.012, 0.22, 10); stem.rotateX(Math.PI / 2); stem.translate(x, y, r * 1.2 + 0.11);
  const w = new T3.TorusGeometry(0.07, 0.008, 8, 28); w.translate(x, y, r * 1.2 + 0.22);
  return [at(T3, mergeGeometries([body, stem]), M_.valve), at(T3, w, M_.wheel)];
}
// horizontal liquid slab from the bottom of the shell up to height h, between x a and b (circular segment extruded along x)
function weirGeo(T3, h) {
  const th = Math.acos(Math.max(-1, Math.min(1, 1 - h / R))), sh = new T3.Shape(), n = 28, r = R - 0.004;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 - th + 2 * th * i / n; i ? sh.lineTo(r * Math.cos(a), r * Math.sin(a)) : sh.moveTo(r * Math.cos(a), r * Math.sin(a)); } sh.closePath();
  const g = new T3.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(XW, YC, 0); return g;
}
function segSlab(T3, a, b, h) {
  const th = Math.acos(Math.max(-1, Math.min(1, 1 - h / R))), sh = new T3.Shape(), n = 32, r = R - 0.006;
  for (let i = 0; i <= n; i++) { const ang = -Math.PI / 2 - th + 2 * th * i / n; const y = r * Math.sin(ang), z = r * Math.cos(ang); i ? sh.lineTo(z, y) : sh.moveTo(z, y); }
  sh.closePath(); const g = new T3.ExtrudeGeometry(sh, { depth: b - a, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(a, YC, 0); return g;
}

// ---------- live state ----------
const LIVE = { liq: null, pad: null, group: null, weir: null, drained: false };
let liqH = E.hvFrac * D;
function setLive(hL, padOn, T3) {
  liqH = Math.min(Math.max(hL, 0.1), 0.9) * D;
  if (LIVE.liq && LIVE.T3) { LIVE.liq.geometry.dispose(); LIVE.liq.geometry = segSlab(LIVE.T3, X0 + 0.02, XW - 0.01, liqH); }
  if (LIVE.weir && LIVE.T3) { LIVE.weir.geometry.dispose(); LIVE.weir.geometry = weirGeo(LIVE.T3, liqH); }
  if (LIVE.pad) LIVE.pad.visible = !!padOn;
}

// ---------- parts ----------
const parts = [
  { id: 'shell', tag: '', name: T('เปลือกภาชนะ หัว และหัวต่อ (Shell, heads and nozzles)', 'Shell, heads and nozzles'), explode: [0, 0, 0],
    func: T('ภาชนะวางนอน ทำงานที่ 21 bar ของผสมสองเฟสเข้าทางหัวต่อด้านบนใกล้ปลายหนึ่ง ไอไหลตามแนวยาวเหนือผิวของเหลวไปออกที่หัวต่อด้านบนอีกปลาย ระหว่างทางหยดต้องตกลงถึงผิวของเหลวได้ทัน ของเหลวออกด้านล่าง เลือกแบบนอนเมื่อต้องการเวลากักของเหลวนาน', 'Horizontal vessel at 21 bar. The mixture enters at the top near one end; the vapour flows along the vessel above the liquid surface to the outlet at the other end, and the drops must settle to the liquid surface on the way; the liquid leaves at the bottom. A horizontal vessel is chosen when a longer liquid hold-up time is needed.'),
    funcRef: TS('§16.3.3, p. 602; Fig. 16.12, p. 603; Ex 16.3, pp. 603–604'),
    dimRef: T('D 1.1 m และ L 4.4 m (L/D 4) ตามผลสุดท้ายของ Ex 16.3 ตำแหน่งหัวต่อถอยเข้ามาจากปลาย (p. 604) ระยะ ความหนาผนัง หัว และขนาดหัวต่อเป็นเชิงภาพ ไม่มี inlet device เพราะ Fig. 16.12 และ Ex 16.3 ไม่ได้กำหนด หัวต่อเล็กด้านบนเป็นจุดต่อ relief/vent (เชิงภาพ ไม่ได้วาด relief valve)', 'D 1.1 m and L 4.4 m (L/D 4) from the final design of Ex 16.3; nozzles set in from the ends (p. 604), their positions, the wall, heads and nozzle sizes are visual. No inlet device: Fig. 16.12 and Ex 16.3 specify none. The small top nozzle is the relief/vent connection (visual; the relief valve is not drawn)'),
    build(T3) { const M_ = mats(T3); return group(T3,
      at(T3, ringX(T3, R, RO, X0, X1, 64), M_.shell, [0, YC, 0]), at(T3, headX(T3, X0, -1, RO, 0.008), M_.shell), at(T3, headX(T3, X1, +1, RO, 0.008), M_.shell),
      topNozzle(T3, XIN, 0.10, 0.25, M_.shell), topNozzle(T3, XOUT, 0.10, 0.25, M_.shell), botNozzle(T3, XLO, 0.05, 0.30, M_.shell),
      topNozzle(T3, XMH, 0.25, 0.22, M_.shell), [LY0, LY1].map(y => sideNozzle(T3, XLC[1], y, 0.025, R + 0.20, M_.shell)), [LY0, LY1].map(y => sideNozzle(T3, XLC[0], y, 0.02, R + 0.20, M_.shell)),
      topNozzle(T3, XOUT - 0.45, 0.03, 0.15, M_.shell)); } },
  { id: 'saddles', tag: '', name: T('Saddle (ฐานรองภาชนะนอน)', 'Saddles'), explode: [0, -0.3, 0],
    func: T('ฐานรองสองตัวที่รับภาชนะนอนลงฐานราก', 'The two supports that carry the horizontal vessel onto the foundation.'),
    funcRef: T('ชื่อชิ้นส่วนทั่วไป (ไม่มีหน้าอ้างอิงในแหล่งของโครงการ)', 'Generic part name (no page in the project sources)'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), gs = []; [X0 + 0.7, X1 - 0.7].forEach(x => { const b = new T3.BoxGeometry(0.2, YC - R + 0.15, D * 0.9); b.translate(x, (YC - R + 0.15) / 2, 0); gs.push(b); const p = new T3.BoxGeometry(0.4, 0.04, D); p.translate(x, 0.02, 0); gs.push(p); });
      return at(T3, mergeGeometries(gs), M_.saddle); } },
  { id: 'weir', tag: '', name: T('ฝาย (Weir) ตาม Fig. 16.12', 'Weir (Fig. 16.12 variant)'), explode: [0, 0, 1.0],
    func: T('Fig. 16.12 วาดฝายเป็นทางเลือกหนึ่งและระบุไว้แค่ชื่อ คำอธิบายต่อไปนี้เป็นการอ่านภาพของผู้จัดทำ: ฝายเป็นแผ่นกั้นแนวตั้งใกล้ปลายด้านทางออก ระดับของเหลวด้านต้นน้ำถูกตรึงไว้ที่ขอบบนของฝาย ของเหลวล้นข้ามไปห้องท้าย แล้วออกทางหัวต่อด้านล่าง ตัวควบคุมระดับจึงคุมระดับในห้องท้ายแทน Ex 16.3 ไม่มีฝาย การคำนวณที่นี่นับเวลากักตลอดความยาว Lv ตามหนังสือ ซึ่งไม่ตรงกับแบบที่มีฝาย (แบบมีฝาย ปริมาตรที่ใช้คุมระดับคือห้องท้าย)', 'Fig. 16.12 draws the weir as one arrangement and only labels it; what follows is the author’s reading of the figure. The weir is a vertical plate near the outlet end; the upstream level is fixed at its crest, liquid spills over into the end compartment and leaves through the bottom nozzle, so the level controller works on the end compartment instead. Ex 16.3 has no weir: the calculation here counts hold-up over the whole length Lv, as the book does, which does not match the weir arrangement (with a weir the working hold-up for level control is the end compartment).'),
    funcRef: TS('p. 603 (Fig. 16.12)'), dimRef: T('แสดงตามคำขอของอาจารย์ ตำแหน่งเชิงภาพ ความสูงวาดให้เท่าระดับ hL/D ที่ตั้งในแท็บ Live (เชิงภาพ)', 'Shown at the professor’s request; position visual; height drawn equal to the hL/D set in the Live tab (visual)'),
    build(T3) { LIVE.T3 = T3; LIVE.weir = at(T3, weirGeo(T3, liqH), mats(T3).weir); return LIVE.weir; } },
  { id: 'vortex', tag: '', name: T('ตัวกันน้ำวน (Vortex breaker)', 'Vortex breaker'), explode: [0, -0.25, 0.7],
    func: T('ตะแกรงเหนือหัวต่อของเหลวขาออก เพิ่มแรงเฉือนใกล้ทางออกเพื่อหยุดการหมุนวน ซึ่งดึงไอลงไปกับของเหลว ฟองไอทำให้ปั๊มปลายทางเกิดโพรงไอ (cavitation) Kister แนะนำให้ติดตั้งเป็นปกติ แบบตะแกรงพื้นนิยมที่สุด (เขียนสำหรับก้นหอกลั่น ใช้ที่นี่โดยอนุโลม)', 'Grating over the liquid outlet that adds shear near the outlet and stops the swirl that draws vapour into the drawoff; vapour bubbles can cavitate a downstream pump. Kister recommends one routinely; the floor-grating type is the most popular (written for column bottoms; applied here by analogy).'),
    funcRef: KI('pp. 90–91'), dimRef: T('แบบตะแกรงพื้น ขนาดเชิงภาพ', 'Floor-grating type; sizes visual'),
    build(T3) { const y = YC - R + 0.06, gs = [];
      for (let x = -0.12; x <= 0.121; x += 0.04) { const b = new T3.BoxGeometry(0.006, 0.05, 0.26); b.translate(XLO + x, y, 0); gs.push(b); }
      for (let z = -0.12; z <= 0.121; z += 0.08) { const b = new T3.BoxGeometry(0.26, 0.05, 0.006); b.translate(XLO, y, z); gs.push(b); }
      return at(T3, mergeGeometries(gs), mats(T3).vb); } },
  { id: 'level', tag: '', name: T('เครื่องวัดและควบคุมระดับ', 'Level gauge and level controller'), explode: [0, 0, 0.5],
    func: T('หลอดแก้วระดับและตัวส่งสัญญาณระดับติดที่ห้องท้ายหลังฝาย คร่อมระดับของเหลวในห้องนั้น ตัวควบคุมสั่งวาล์วที่ท่อของเหลวขาออก (การจัดวางของผู้จัดทำสำหรับแบบมีฝาย Fig. 16.12 ไม่ได้วาดเครื่องวัด) ของไหลต้องไม่พุ่งชนตัววัดหรือหัวต่อ เพราะทำให้อ่านค่าผิด (Kister ใช้ที่นี่โดยอนุโลม)', 'Level glass and transmitter on the end compartment beyond the weir, bracketing the level there; the controller sets the valve in the liquid outlet line (author’s arrangement for the weir variant; Fig. 16.12 draws no instruments). Flow must not impinge on the instruments or their connections, or they read falsely (Kister, applied here by analogy).'),
    funcRef: KI('p. 124'), dimRef: T('ตำแหน่งและขนาดเชิงภาพ', 'Positions and sizes visual'),
    build(T3) { const M_ = mats(T3), z = R + 0.22, y0 = LY0, y1 = LY1;
      const cage = vpipe(T3, 0.05, XLC[1], y0 - 0.05, y1 + 0.05, z); const glass = vpipe(T3, 0.018, XLC[0], y0, y1, z, 12);
      const lead = new T3.BoxGeometry(XLC[1] - XLC[0], 0.02, 0.02); lead.translate((XLC[0] + XLC[1]) / 2, y1, z);
      return group(T3, at(T3, mergeGeometries([cage, lead]), M_.inst), at(T3, glass, M_.glass)); } },
  { id: 'demister', tag: '', name: T('Demister pad (เปิดได้ในแท็บ Live)', 'Demister pad (switch on in the Live tab)'), explode: [0, 0.35, 0.6],
    func: T('แผ่นตาข่ายถักใต้หัวต่อไอขาออกตามที่ Fig. 16.12 วาด ดักหยดเล็ก ใช้ us = ut ได้ ภาชนะจึงเล็กลง Ex 16.3 ลองแบบไม่มี pad', 'Knitted mesh pad under the vapour outlet, as drawn in Fig. 16.12; it catches fine drops, so us = ut can be used and the vessel is smaller. Ex 16.3 tries a separator without a pad.'),
    funcRef: TS('pp. 601, 603; Ex 16.3, p. 603'), dimRef: T('หนาราว 100 mm (p. 601) ขนาดในแนวราบเชิงภาพ', 'About 100 mm thick (p. 601); plan size visual'),
    build(T3) { const M_ = mats(T3); const y = YC + R - 0.18; const pad = new T3.BoxGeometry(0.6, 0.10, D * 0.6); pad.translate(XOUT, y, 0);
      const box = new T3.BoxGeometry(0.62, 0.12, D * 0.62); box.translate(XOUT, y, 0); const bm = M_.grid.clone(); bm.wireframe = true;
      LIVE.pad = group(T3, at(T3, pad, M_.pad), at(T3, box, bm)); LIVE.pad.visible = false; return LIVE.pad; } },
  { id: 'liquid', tag: '', name: T('ของเหลวในภาชนะ', 'Liquid in the vessel'), noShadow: true, explode: [0, 0, 0],
    func: T('Ex 16.3 ตั้งระดับของเหลวที่ครึ่งเส้นผ่านศูนย์กลาง ที่ D 0.92 m ได้เวลากักเพียงราว 7 นาที (ต้องการ 10) จึงเพิ่ม D เป็น 1.1 m ได้ราว 12 นาที ความสูงในภาพเปลี่ยนตาม hL/D ในแท็บ Live ห้องท้ายฝายวาดระดับต่ำกว่า (เชิงภาพ) เวลากักในการคำนวณนับตลอดความยาว ตามหนังสือซึ่งไม่มีฝาย', 'Ex 16.3 sets the liquid at half the diameter. At D 0.92 m that gives only about 7 minutes of hold-up (10 needed), so D is raised to 1.1 m for about 12 minutes. The height drawn follows hL/D in the Live tab; the compartment beyond the weir is drawn lower (visual). The hold-up in the calculation counts the whole length, as in the book, which has no weir.'),
    funcRef: TS('p. 603; Ex 16.3, p. 604'), dimRef: T('ระดับจากแท็บ Live', 'Level from the Live tab'),
    build(T3) { const M_ = mats(T3); LIVE.T3 = T3; LIVE.liq = at(T3, segSlab(T3, X0 + 0.02, XW - 0.01, liqH), M_.water);
      const end = at(T3, segSlab(T3, XW + 0.01, X1 - 0.02, HE), M_.water);
      LIVE.group = group(T3, LIVE.liq, end); return LIVE.group; } },
  { id: 'mhCover', tag: '', name: T('ฝา manhole', 'Manhole cover'), explode: [0, 0.5, 0],
    func: T('ฝาหน้าแปลนทึบปิด manhole ใช้เข้าไปตรวจภายใน ห้ามใครยื่นหัวเข้าไปจนกว่าจะอนุญาตให้เข้า ระหว่างนั้นกั้น manhole ที่เปิดไว้ (Kister ใช้ที่นี่โดยอนุโลม)', 'Blind flange on the manhole used for inspection. Nobody puts a head in until entry is permitted; until then the open manhole is barricaded (Kister, applied here by analogy).'),
    funcRef: KI('pp. 137–138, 260, 262'), dimRef: T('ID 500 mm อยู่ในช่วง 16–24 in ที่ Kister ให้ (p. 137) ตำแหน่งเชิงภาพ', '500 mm ID, within the 16–24 in range Kister gives (p. 137); position visual'),
    build(T3) { return at(T3, vpipe(T3, 0.30, XMH, YC + R + 0.22, YC + R + 0.255, 0, 40), mats(T3).cover); } },
  { id: 'piping', tag: '', name: T('ท่อต่อ วาล์วตัดแยก และวาล์วควบคุมระดับ', 'Connected lines, isolation valves and level control valve'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อสายผสมสองเฟสเข้า ท่อไอออก และท่อของเหลวออกผ่านวาล์วควบคุมระดับ พร้อมวาล์วตัดแยก ภาชนะที่ 21 bar เก็บพลังงานความดันซึ่งต้องปล่อยออกก่อนเปิด วาล์วอย่างเดียวไม่พอสำหรับเข้าในภาชนะ ต้องใส่ blind', 'Mixed-phase inlet, vapour outlet and liquid outlet through the level control valve, with isolation valves. At 21 bar the vessel holds pressure energy that must be relieved before opening. Valves alone are not enough for vessel entry: the lines are blinded.'),
    funcRef: T('Kister (1990), p. 259; 29 CFR 1910.147(d)(5), p. 493', 'Kister (1990), p. 259; 29 CFR 1910.147(d)(5), p. 493'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), yt = YC + R + 0.55, out = [];
      [XIN, XOUT].forEach((x, k) => { out.push(at(T3, vpipe(T3, 0.10, x, YC + R + 0.25, yt), M_.pipe), at(T3, new T3.SphereGeometry(0.10, 16, 10), M_.pipe, [x, yt, 0]),
        at(T3, cylX(T3, 0.10, k ? x : x - 1.0, k ? x + 1.0 : x, 24), M_.pipe, [0, yt, 0]), ...valveV(T3, x, YC + R + 0.42, 0.10, M_)); });
      const yb = 0.35; out.push(at(T3, vpipe(T3, 0.05, XLO, yb, YC - R - 0.30), M_.pipe), at(T3, new T3.SphereGeometry(0.05, 12, 8), M_.pipe, [XLO, yb, 0]), at(T3, cylX(T3, 0.05, XLO, XLO + 1.2, 16), M_.pipe, [0, yb, 0]),
        ...valveV(T3, XLO, YC - R - 0.42, 0.05, M_), at(T3, new T3.BoxGeometry(0.16, 0.16, 0.16), M_.inst, [XLO + 0.7, yb, 0]));
      return group(T3, out); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นรูปเลข 8 ระหว่างหน้าแปลนฝั่งภาชนะของวาล์ว ด้านแผ่นทึบปิดท่อสนิทเวลาเข้าในภาชนะ (positive isolation) ต้องติดป้ายและลงในรายการ blind', 'Figure-8 plate between flanges on the vessel side of each valve; the blank side closes the line for vessel entry (positive isolation). Tagged and entered on the blind list.'),
    funcRef: T('Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนแทนการหมุน', 'Visual; drawn sliding instead of swinging'),
    build(T3) { const M_ = mats(T3); return group(T3, spectacleV(T3, XIN, YC + R + 0.30, 0.10, M_.blind), spectacleV(T3, XOUT, YC + R + 0.30, 0.10, M_.blind), spectacleV(T3, XLO, YC - R - 0.32, 0.05, M_.blind)); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const out = [];
  [-0.2, 0, 0.2].forEach((z, j) => out.push({ color: 0xf59e0b, n: 60, pts: [[XIN - 1.0, YC + R + 0.55, 0], [XIN, YC + R + 0.55, 0], [XIN, YC + R - 0.05, 0], [XIN + 0.3, YL + 0.25 + 0.05 * j, z], [0, YL + 0.22 + 0.06 * j, z], [XOUT - 0.3, YL + 0.3, z * 0.6], [XOUT, YC + R - 0.05, 0], [XOUT, YC + R + 0.55, 0], [XOUT + 1.0, YC + R + 0.55, 0]] }));
  [-0.15, 0.15].forEach((z, j) => out.push({ color: 0x1d4ed8, n: 60, pts: [[XIN - 1.0, YC + R + 0.53, 0], [XIN, YC + R + 0.53, 0], [XIN, YC + R - 0.05, 0], [XIN + 0.1, YL - 0.05, z], [0, YL - 0.15, z], [XW - 0.2, YL - 0.05, z], [XW + 0.05, YL + 0.02, z * 0.5], [XLO, YC - R + 0.12, 0], [XLO, 0.37, 0], [XLO + 1.2, 0.35, 0]] }));
  return out;
}

// ---------- field work ----------
const fieldSteps = [
  { highlight: ['piping', 'liquid'], title: T('1. หยุดป้อน', '1. Stop the feed'),
    text: T('หยุดสายป้อนตามขั้นตอนของโรงงานอย่างเป็นระเบียบ เพื่อไม่ให้การหยุดเพิ่มอันตราย ระหว่างที่ภาชนะยังมีความดัน ให้ระบบควบคุมระดับยังทำงาน อย่าระบายของเหลวจนหมดที่ 21 bar เพราะทางออกจะโผล่พ้นของเหลว แล้วก๊าซความดันสูงไหลเข้าท่อของเหลว (ข้อเตือนของผู้จัดทำ ดูอาการเสีย gas blow-by)', 'Stop the feed in an orderly way by the site procedure, so the stoppage adds no hazard. While the vessel is still under pressure, keep the level control working: do not drain the liquid out at 21 bar, or the outlet uncovers and high-pressure gas flows into the liquid line (author’s warning; see the gas blow-by fault).'),
    ref: T('29 CFR 1910.147(d)(1)–(2), p. 493', '29 CFR 1910.147(d)(1)–(2), p. 493') },
  { loto: true, highlight: ['piping'], title: T('2. ล็อกวาล์ว ปล่อยความดัน ระบายของเหลว และยืนยันว่าเป็นศูนย์', '2. Lock the valves, relieve the pressure, drain and verify zero'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก แล้วปิด ล็อก และติดป้ายวาล์วทุกตัว จากนั้นลดความดันภาชนะ (21 bar) และท่อช่วงที่ถูกตัด จากนั้นระบายของเหลวที่เหลือและที่ค้างในท่อ จนความดันเป็นศูนย์ และตรวจยืนยันก่อนเริ่มงาน', 'Tell the affected people before any lock goes on. Close, lock and tag every valve; depressure the vessel (21 bar) and the blocked-in pipe sections, then drain the remaining and trapped liquid, reach zero pressure and verify it before work starts.'),
    ref: T('29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494', '29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494') },
  { loto: true, highlight: ['piping', 'shell'], title: T('3. ไล่ของไหลค้างด้วยแก๊สเฉื่อย (purge)', '3. Purge the residual process fluid'),
    text: T('Ex 16.3 ไม่ได้บอกชนิดของไหล ถ้าภาชนะเคยมีสารไวไฟหรือสารอันตราย ให้ไล่ด้วยแก๊สเฉื่อยตอนหยุดเดินเครื่อง ไนโตรเจนใช้บ่อยที่สุด ถ้าจะ steam-out เพื่อไล่สารเคมีที่ค้างก่อนให้คนเข้า ให้ purge ด้วยไนโตรเจนก่อนอบไอน้ำ ตรวจความบริสุทธิ์ของแก๊ส purge ก่อนใช้ เปิดวาล์ว vent และ drain เป็นระยะไม่ให้มีมุมอับ purge ต่อจนผลวิเคราะห์ที่ vent และ drain ทุกจุดไม่เกินค่าที่กำหนด แล้วระบายแก๊ส purge จนความดันเป็นศูนย์ก่อนคลายหน้าแปลนในขั้นที่ 4 (Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม) การทำ inerting ด้วยไนโตรเจนทำให้บรรยากาศขาดออกซิเจนถึงระดับอันตรายต่อชีวิต (IDLH) ไนโตรเจนทำให้ขาดอากาศหายใจได้เร็ว เข้าได้หลังระบายอากาศและตรวจบรรยากาศผ่านเท่านั้น', 'Ex 16.3 does not name the fluid. If the vessel held combustible or hazardous material, purge it with an inert gas at shutdown; nitrogen is the most common. If it is to be steamed out to drive out residual chemicals before entry, purge with nitrogen before steaming. Test the purge gas purity before use. Open vents and drains intermittently so no dead pockets are left, and purge until the analyses at every vent and drain do not exceed the set value; then vent the purge gas to zero pressure before flanges are cracked in step 4 (Kister, written for columns; applied here by analogy). Inerting with nitrogen produces an IDLH oxygen-deficient atmosphere, and nitrogen can quickly cause asphyxiation: entry only after ventilation and a passing atmosphere test.'),
    ref: T('Kister (1990), Sec. 11.3, pp. 289–291; p. 295; Sec. 11.8, p. 302; 29 CFR 1910.146(b), p. 468', 'Kister (1990), Sec. 11.3, pp. 289–291; p. 295; Sec. 11.8, p. 302; 29 CFR 1910.146(b), p. 468') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, 0, -SPEC] }], highlight: ['blinds'], title: T('4. ใส่ blind (positive isolation)', '4. Fit the blinds (positive isolation)'),
    text: T('ใส่ blind (หรือปลดท่อ) ทุกเส้นที่ต่อกับภาชนะ ติดใกล้ภาชนะที่สุดและอยู่ฝั่งภาชนะของวาล์ว การปิดวาล์วอย่างเดียวใช้ไม่ได้ ท่อ vent และ relief ควรปลดออก (ในภาพไม่ได้วาด blind ที่ vent) ระวังอย่างยิ่งตอนคลายหน้าแปลน และบันทึกรายการ blind', 'Blind (or disconnect) every line to the vessel, as close to it as possible and on its side of the valve; closing valves is not enough. Vent and relief lines are best fully disconnected (the vent is not drawn blinded). Take extreme care when cracking flanges, and keep a blind list.'),
    ref: T('Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467') },
  { loto: true, moves: [{ parts: ['mhCover'], by: [0, 0.45, 0] }], title: T('5. เปิด manhole และระบายอากาศ', '5. Open the manhole and ventilate'),
    text: T('เปิด manhole แล้วกั้นไว้ เป่าอากาศเข้าด้วยพัดลม ช่องลมเข้าอยู่ในอากาศสะอาด และเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ข้างใน Ex 16.3 ไม่ระบุชนิดของไหลและอุณหภูมิ ถ้าภาชนะร้อนให้ทำให้เย็นก่อน (ผู้จัดทำเพิ่ม)', 'Open the manhole and barricade it. Blow air in with a fan, its intake in clean air, and keep it running while anyone is inside. Ex 16.3 gives neither the fluid nor the temperature; if the vessel is hot, cool it first (author’s note).'),
    ref: KI('Sec. 10.3, pp. 260, 262') },
  { loto: true, highlight: ['mhCover'], cut: true, title: T('6. ตรวจบรรยากาศภายใน', '6. Test the atmosphere inside'),
    text: T('ก่อนเข้าต้องวัดได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LFL และสารพิษต่ำกว่าค่าที่อนุญาต วัดตามลำดับ: ออกซิเจนก่อน แล้วแก๊สไวไฟ แล้วจึงแก๊สพิษ เก็บตัวอย่างจากข้างใน ไม่ใช่ใกล้ manhole และวัดซ้ำเป็นระยะ', 'Before entry: oxygen 19.5–23.5 %, flammables below 10 % of the LFL, toxics below their permissible limits. Test in this order: oxygen first, then combustible gases, then toxic gases. Sample from inside, not near the manhole, and retest periodically.'),
    ref: T('29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; Kister (1990), Sec. 10.3, p. 260', '29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; Kister (1990), Sec. 10.3, p. 260') },
  { loto: true, highlight: ['mhCover'], cut: true, title: T('7. ใบอนุญาตเข้า ผู้เฝ้า และแผนช่วยเหลือ', '7. Entry permit, attendant and rescue plan'),
    text: T('ผู้รับผิดชอบออกใบอนุญาตเข้าเป็นลายลักษณ์อักษร ระบุงาน เวลา และข้อกำหนด มีผู้เฝ้าที่ manhole ตลอดเวลาที่มีคนอยู่ข้างใน พร้อมอุปกรณ์และแผนช่วยเหลือ ผู้เข้าสวมชุดป้องกันที่เหมาะกับอันตรายตลอดเวลา', 'A written entry permit names the work, the time and the conditions. An attendant stays at the manhole while anyone is inside, with rescue equipment and a plan. Protective clothing suited to the hazards is worn inside at all times.'),
    ref: T('Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472', 'Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472') },
  { loto: true, cut: true, highlight: ['vortex', 'level', 'weir'], title: T('8. ตรวจตัวกันน้ำวน ฝาย ท่อขาออก และหัวต่อเครื่องวัดระดับ', '8. Inspect the vortex breaker, weir, outlet and level connections'),
    text: T('ตรวจว่าตัวกันน้ำวนครบ ไม่อุด และมีขนาดช่องเปิดถูกต้อง ฝายแน่นและไม่รั่ว (ผู้จัดทำเพิ่ม) ท่อของเหลวขาออกไม่มีสิ่งอุด และหัวต่อเครื่องวัดระดับเปิดโล่งและไม่อยู่ในแนวที่ของไหลพุ่งชน', 'Check that the vortex breaker is complete, clear and of the correct opening size, the weir is tight (author’s note), the liquid outlet is unobstructed, and the level connections are open and out of the path of the flow.'),
    ref: KI('pp. 90–91, 124; Sec. 10.9, p. 277') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCover'], title: T('9. ปิดภาชนะ ถอด blind และปลด LOTO', '9. Box up, remove the blinds and release LOTO'),
    text: T('ตรวจว่าเครื่องมือและของทุกชิ้นออกและทุกคนออกแล้ว ปิด manhole ถอด blind ตามรายการ ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง จากนั้นแจ้งผู้เกี่ยวข้องว่าปลดกุญแจแล้วก่อนเดินเครื่อง', 'Check that all tools and materials are out and everyone is out; close the manhole, and remove the blinds against the list. Each person removes their own lock; then tell the affected people that the locks are off, before anything is started.'),
    ref: T('Kister (1990), Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494', 'Kister (1990), Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const faults = [
  { id: 'carry', parts: ['shell', 'liquid', 'demister'], title: T('หยดติดไปกับไอ (Carry-over)', 'Liquid carry-over in the vapour'),
    symptom: T('มีของเหลวในท่อไอขาออก (คำอธิบายทั่วไปของผู้จัดทำ)', 'Liquid in the vapour outlet line (general description by the author).'),
    cause: T('เวลาที่ไออยู่ในภาชนะ (Lv/uv) สั้นกว่าเวลาที่หยดใช้ตกถึงผิวของเหลว (hv/us) เช่น อัตราไอสูงขึ้น หรือระดับของเหลวสูงจนช่องไอแคบลง ลองเพิ่มอัตราไอหรือ hL/D ในแท็บ Live', 'The vapour residence time (Lv/uv) is shorter than the time the drops need to fall to the liquid surface (hv/us): a higher vapour rate, or a high liquid level that shrinks the vapour space. Try a higher vapour rate or hL/D in the Live tab.'),
    remedy: T('ขยายภาชนะหรือเพิ่ม L/D หรือใส่ demister pad (us = ut)', 'A larger vessel or L/D, or a demister pad (us = ut).'),
    ref: TS('pp. 601, 603–604') },
  { id: 'hold', parts: ['liquid', 'level'], title: T('เวลากักของเหลวสั้นเกิน', 'Liquid hold-up time too short'),
    symptom: T('ระดับแกว่งแรง ควบคุมยาก (คำอธิบายทั่วไปของผู้จัดทำ)', 'The level swings and is hard to control (general description by the author).'),
    cause: T('ปริมาตรของเหลวไม่พอ ใน Ex 16.3 ที่ D 0.92 m ได้ราว 7 นาที ต่ำกว่า 10 นาทีที่ต้องการ', 'Not enough liquid volume: in Ex 16.3 the 0.92 m vessel gives only about 7 minutes, below the 10 minutes required.'),
    remedy: T('เพิ่มเส้นผ่านศูนย์กลาง ถ้าระดับยังอยู่ที่ครึ่งเส้นผ่านศูนย์กลาง ต้องคูณ D ด้วยราว (10/7)^0.5 = 1.2', 'Increase the diameter; with the level kept at half the diameter, D must rise by about (10/7)^0.5 = 1.2.'),
    ref: TS('Ex 16.3, p. 604') },
  { id: 'vortex', parts: ['vortex', 'piping'], title: T('ไอหลุดลงท่อของเหลว (Vortexing)', 'Vapour drawn into the liquid outlet (vortexing)'),
    symptom: T('ปั๊มปลายทางเกิดโพรงไอ (cavitation) หรือท่อของเหลวไหลติดขัด (choke)', 'The downstream pump cavitates or the liquid line chokes.'),
    cause: T('การหมุนวนรุนแรงขึ้นเมื่อของเหลวไหลรวมเข้าหาทางออก ดึงไอลงไปด้วย', 'Swirl intensifies as the liquid converges on the outlet and drags vapour into the drawoff.'),
    remedy: T('ติดตั้งตัวกันน้ำวน แบบตะแกรงพื้นหรือครีบรัศมีได้ผลกว่าแผ่นเรียบ (Kister ใช้ที่นี่โดยอนุโลม)', 'Fit a vortex breaker; floor-grating or radial-vane types work far better than flat plates (Kister, applied by analogy).'),
    ref: KI('pp. 90–91') },
  { id: 'blowby', parts: ['liquid', 'vortex', 'piping', 'level'], title: T('ก๊าซหลุดเข้าท่อของเหลว (Gas blow-by)', 'Gas blow-by into the liquid outlet'),
    symptom: T('ท่อของเหลวขาออกและภาชนะปลายทางมีก๊าซความดันสูงไหลเข้า อาจเกินความดันออกแบบของภาชนะปลายทาง (คำอธิบายทั่วไปของผู้จัดทำ)', 'High-pressure gas flows down the liquid line into the downstream equipment, which may not be rated for it (general description by the author).'),
    cause: T('ระดับของเหลวต่ำจนทางออกโผล่ เช่น ตัวควบคุมระดับหรือวาล์วขัดข้อง หรือระบายของเหลวขณะยังมีความดัน ลองลด hL/D ในแท็บ Live เพื่อดูว่าระดับลดลงเท่าใด', 'The level falls until the outlet uncovers: a failed level controller or valve, or draining while still under pressure. Lower hL/D in the Live tab to see the level drop.'),
    remedy: T('รักษาระดับให้ปิดทางออกเสมอ เตือนระดับต่ำ และลดความดันก่อนระบายของเหลวจนหมด ใกล้เคียงกับกรณีไอถูกดึงลงท่อทางออกที่ Kister อธิบาย', 'Keep the outlet covered, alarm a low level, and depressure before draining fully. Related: Kister’s account of vapour drawn into a drawoff.'),
    ref: T('คำอธิบายทั่วไปของผู้จัดทำ; เกี่ยวข้อง: Kister (1990), pp. 90–91', 'Author’s general description; related: Kister (1990), pp. 90–91') },
  { id: 'levelread', parts: ['level'], title: T('เครื่องวัดระดับอ่านค่าผิด', 'False level readings'),
    symptom: T('ระดับที่อ่านได้แกว่งหรือไม่ตรง', 'The level reading jumps or is wrong.'),
    cause: T('ของไหลพุ่งชนตัววัดหรือหัวต่อ ความดันจากความเร็วถูกอ่านเป็นความดันสถิต', 'Flow impinging on the instrument or its connections: the velocity head is read as static head.'),
    remedy: T('วางหัวต่อเครื่องวัดให้พ้นจากแนวการไหล', 'Locate the instrument connections out of the path of the flow.'),
    ref: KI('p. 124') },
];

// ---------- quiz ----------
const why = (th, en) => T(th, en);
const quiz = [
  { part: 'weir', distractors: ['vortex', 'demister', 'saddles'], why: why('แผ่นกั้นใกล้ปลายทางออกที่ Fig. 16.12 ระบุชื่อว่า weir (หน้าที่คุมระดับด้านต้นน้ำเป็นการอ่านภาพของผู้จัดทำ)', 'The plate near the outlet end labelled “Weir” in Fig. 16.12 (holding the upstream level is the author’s reading of the figure).') },
  { part: 'demister', distractors: ['weir', 'vortex', 'mhCover'], why: why('แผ่นตาข่ายใต้หัวต่อไอขาออก', 'Mesh pad under the vapour outlet.') },
  { part: 'vortex', distractors: ['weir', 'level', 'saddles'], why: why('ตะแกรงเหนือท่อของเหลวขาออก', 'Grating over the liquid outlet.') },
  { part: 'level', distractors: ['piping', 'vortex', 'blinds'], why: why('หลอดแก้วและตัวส่งสัญญาณระดับ', 'Level glass and transmitter.') },
  { part: 'saddles', distractors: ['shell', 'weir', 'piping'], why: why('ฐานรองสองตัวของภาชนะนอน', 'The two supports of the horizontal vessel.') },
  { part: 'liquid', distractors: ['demister', 'shell', 'weir'], why: why('ของเหลวที่ครึ่งเส้นผ่านศูนย์กลาง', 'Liquid at half the diameter.') },
  { part: 'blinds', distractors: ['piping', 'mhCover', 'level'], why: why('แผ่นรูปเลข 8 สำหรับ positive isolation', 'Figure-8 plate for positive isolation.') },
  { part: 'mhCover', distractors: ['blinds', 'shell', 'saddles'], why: why('ฝาช่องเข้าตรวจภายใน', 'Cover of the inspection opening.') },
  { part: 'piping', distractors: ['blinds', 'level', 'shell'], why: why('ท่อต่อพร้อมวาล์วและวาล์วควบคุมระดับ', 'Lines with valves and the level control valve.') },
  { part: 'shell', distractors: ['saddles', 'liquid', 'weir'], why: why('เปลือกภาชนะ D 1.1 m ยาว 4.4 m', 'The 1.1 m × 4.4 m shell.') },
];

// ---------- performance panel ----------
const DEF = { V: E.V, L: E.L, LD: E.LD, hL: 0.5, hold: E.hold, demister: false };
const P = { tab: 'live', ...DEF };
const INPUTS = [
  { sym: T('อัตราไอ', 'Vapour rate'), unit: 'kg/h', def: '12500', range: '4000–25000', src: T('Ex 16.3, p. 603 · ρv 23.6 kg/m³ คงที่ · ช่วงเชิงสอน', 'Ex 16.3, p. 603 · ρv 23.6 kg/m³ fixed · teaching range') },
  { sym: T('อัตราของเหลว', 'Liquid rate'), unit: 'kg/h', def: '10000', range: '2000–20000', src: T('Ex 16.3, p. 603 · ρL 962.0 kg/m³ คงที่ · ช่วงเชิงสอน', 'Ex 16.3, p. 603 · ρL 962.0 kg/m³ fixed · teaching range') },
  { sym: T('L/D', 'L/D'), unit: '–', def: '4', range: '3–5', src: T('ตารางใน p. 603 (3 ถึง 20 bar, 4 ที่ 20–35 bar, 5 เกิน 35 bar)', 'Table on p. 603 (3 up to 20 bar, 4 at 20–35 bar, 5 above 35 bar)') },
  { sym: T('ระดับของเหลว hL/D', 'Liquid level hL/D'), unit: '–', def: '0.5', range: '0.3–0.7', src: T('p. 603: เบื้องต้นตั้งที่ครึ่งหนึ่ง ค่าอื่นผู้จัดทำคำนวณพื้นที่ส่วนวงกลมจริง', 'p. 603: half the diameter for preliminary designs; other values use the exact circular-segment area (author)') },
  { sym: T('เวลากัก', 'Hold-up time'), unit: 'min', def: '10', range: '5–20', src: T('Ex 16.3, p. 604: ต้องการอย่างน้อย 10 นาที', 'Ex 16.3, p. 604: 10 minutes minimum') },
  { sym: T('Demister pad', 'Demister pad'), unit: '–', def: T('ไม่มี', 'none'), range: T('มี / ไม่มี', 'on / off'), src: T('pp. 601–602: มี pad ใช้ us = ut', 'pp. 601–602: with a pad, us = ut') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดถังแยกแนวนอน (คำนวณสด)' : 'Horizontal separator sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th';
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  const b0 = document.createElement('button'); b0.className = 'eq-tab'; b0.textContent = th ? 'ค่าตาม Ex 16.3' : 'Ex 16.3 values';
  b0.onclick = () => { Object.assign(P, DEF); api.rerenderPanel(); }; pre.appendChild(b0); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'อัตราไอ' : 'Vapour rate', P.V, 4000, 25000, 100, v => v.toFixed(0) + ' kg/h', v => { P.V = v; upd(); });
  ctl(c, th ? 'อัตราของเหลว' : 'Liquid rate', P.L, 2000, 20000, 100, v => v.toFixed(0) + ' kg/h', v => { P.L = v; upd(); });
  ctl(c, 'L/D', P.LD, 3, 5, 0.1, v => v.toFixed(1), v => { P.LD = v; upd(); });
  ctl(c, th ? 'ระดับของเหลว hL/D' : 'Liquid level hL/D', P.hL, 0.3, 0.7, 0.01, v => v.toFixed(2), v => { P.hL = v; upd(); });
  ctl(c, th ? 'เวลากัก' : 'Hold-up time', P.hold, 5, 20, 1, v => v.toFixed(0) + ' min', v => { P.hold = v; upd(); });
  ctl(c, 'Demister pad', P.demister ? 1 : 0, 0, 1, 1, v => v ? (th ? 'มี' : 'on') : (th ? 'ไม่มี' : 'off'), v => { P.demister = !!v; upd(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.3.1, 16.3.3 และ Ex 16.3, pp. 601–604: ut สมการ 16.6 · us = 0.15 ut (ไม่มี pad) หรือ ut · เวลาที่หยดต้องใช้ hv/us เท่ากับเวลาที่ไออยู่ Lv/uv ได้ Dv ต่ำสุด · เวลากัก = ปริมาตรของเหลว/อัตราไหล · ที่ hL/D ≠ 0.5 ผู้จัดทำใช้พื้นที่ส่วนวงกลมจริง · ฝายไม่ได้นับในการคำนวณ'
    : 'Method of Towler & Sinnott (2022) §16.3.1, 16.3.3 and Ex 16.3, pp. 601–604: ut Eq. 16.6 · us = 0.15 ut (no pad) or ut · the drop settling time hv/us set equal to the vapour residence time Lv/uv gives the minimum Dv · hold-up time = liquid volume/flow · for hL/D ≠ 0.5 the author uses the exact circular-segment areas · the weir is not counted'}</div>`);
  function upd() {
    const h = M.live(P), n = h.need, dr = h.drawn, pts = { s: [], f: [] };
    for (let v = 4000; v <= 25000; v += 1000) { const q = M.live({ ...P, V: v }); pts.s.push([v, q.need.Dmin]); pts.f.push([v, q.Dfit]); }
    api.drawChart(cv, { x: [4000, 26000], y: [0, Math.max(1.6, ...pts.f.map(v => v[1])) * 1.05], xLabel: th ? 'อัตราไอ, kg/h' : 'Vapour rate, kg/h', yLabel: 'D, m',
      series: [{ pts: pts.s, color: '#b91c1c', label: th ? 'D ต่ำสุดสำหรับการตกตะกอน' : 'D min, settling' }, { pts: pts.f, color: '#2563eb', label: th ? 'D ที่ได้ทั้งตกตะกอนและเวลากัก' : 'D for settling and hold-up' }, { pts: [[4000, D], [26000, D]], color: '#6b7280', label: th ? 'วาด 1.1 m' : 'drawn 1.1 m', dash: [5, 4] }],
      points: [{ x: P.V, y: h.Dfit, color: '#111827', label: th ? 'จุดนี้' : 'this case' }] });
    const ok = (b, t) => `<span class="eq-badge ${b ? 'b-ok' : 'b-bad'}">${t}</span>`;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>ut · us</td><td>${n.u_t.toFixed(3)} · ${n.us.toFixed(4)} m/s</td></tr>
      <tr><td>${th ? 'อัตราไอ / ของเหลว เชิงปริมาตร' : 'Vapour / liquid volumetric flow'}</td><td>${n.Vv.toFixed(3)} / ${n.QL.toFixed(5)} m³/s</td></tr>
      <tr><td>${th ? 'สัดส่วนพื้นที่ไอ fv' : 'Vapour area fraction fv'}</td><td>${n.fv.toFixed(3)}</td></tr>
      <tr><td>${th ? 'D ต่ำสุดสำหรับการตกตะกอน · D ที่ได้ทั้งสองเงื่อนไข' : 'D min for settling · D for both conditions'}</td><td>${n.Dmin.toFixed(2)} · ${h.Dfit.toFixed(2)} m</td></tr>
      <tr><td>${th ? 'ภาชนะที่วาด (1.1 × 4.4 m): เวลาไออยู่ / เวลาที่หยดต้องใช้' : 'Drawn vessel (1.1 × 4.4 m): vapour time / drop settling time'}</td><td>${dr.tact.toFixed(1)} / ${dr.treq.toFixed(1)} s ${ok(h.ok.settle, h.ok.settle ? 'OK' : (th ? 'หยดติดไปกับไอ' : 'carry-over'))}</td></tr>
      <tr><td>${th ? 'ภาชนะที่วาด: เวลากัก' : 'Drawn vessel: hold-up time'}</td><td>${(dr.thold / 60).toFixed(1)} min ${ok(h.ok.hold, h.ok.hold ? 'OK' : (th ? 'สั้นเกิน' : 'too short'))}</td></tr></table>
      <div class="eq-src">${th ? 'D ที่ได้ทั้งสองเงื่อนไขเป็นค่าต่อเนื่องที่เล็กที่สุด (เช่น 1.04 m ที่ค่า Ex 16.3) หนังสือปัด 0.84 เป็นขนาดท่อมาตรฐาน 0.92 m แล้วคูณ 1.2 ได้ 1.1 m จึงใหญ่กว่า' : 'D for both conditions is the smallest continuous diameter (e.g. 1.04 m at the Ex 16.3 values). The book rounds 0.84 up to the 0.92 m standard pipe size and then scales by 1.2 to 1.1 m, hence larger.'}</div>
      <div class="eq-src">${th ? 'เวลากักนับตลอดความยาว Lv ตาม Ex 16.3 (ไม่มีฝาย) ไม่ได้นับผลของฝายที่วาดไว้' : 'Hold-up counts the whole length Lv as in Ex 16.3 (no weir); the drawn weir is not counted.'}</div>
      ${P.LD !== E.LD ? `<div class="eq-warnline">${th ? 'L/D ที่ตั้งใช้กับ D ที่ต้องการเท่านั้น ภาชนะที่วาดคงที่ที่ L/D 4' : 'The L/D set here applies to the D needed only; the drawn vessel stays at L/D 4'}</div>` : ''}
      ${P.demister ? `<div class="eq-warnline">${th ? 'เปิด demister pad: ไม่ใช่การออกแบบใน Ex 16.3' : 'Demister pad on: not the Ex 16.3 design'}</div>` : ''}
      <div class="eq-src">${th ? 'โมเดล 3D วาดภาชนะ 1.1 × 4.4 m ตาม Ex 16.3 เสมอ ระดับของเหลวในภาพเปลี่ยนตาม hL/D' : 'The 3D model always draws the 1.1 × 4.4 m vessel of Ex 16.3; the liquid level drawn follows hL/D'}</div>`;
    setLive(P.hL, P.demister);
    api.setFlowRate(Math.max(0.3, P.V / E.V));
  }
  upd();
}
function checkTab(panel, api) {
  setLive(0.5, false); api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 16.3 (Towler & Sinnott 2022, pp. 603–604) เกณฑ์ 0.5 % เพราะทุกค่ามาจากสูตร ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่ลงท้าย b คิดซ้ำจากตัวเลขที่หนังสือพิมพ์' : 'Values computed here against the Ex 16.3 answers (Towler & Sinnott 2022, pp. 603–604). Tolerance 0.5 %, since every value comes from a formula; nothing was tuned to pass. Points ending in b redo the book’s arithmetic from its printed numbers.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  setLive(0.5, false); api.setFlowRate(1);
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${typeof r.range === 'string' ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

let cutBefore = null;
function onStep(api, i, st) {
  LIVE.drained = i >= 1;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
function onFrame(api) { if (LIVE.group) LIVE.group.visible = !LIVE.drained && api.S.explode < 0.03; }
function onClose(api) { setLive(0.5, false); if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'horizontal-separator', kicker: T('Equipment3D · ถังแยกก๊าซ–ของเหลวแนวนอน', 'Equipment3D · Horizontal gas–liquid separator'),
  title: T('Horizontal Gas–Liquid Separator', 'Horizontal Gas–Liquid Separator'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.3 (ของเหลว 10,000 kg/h + ไอ 12,500 kg/h ที่ 21 bar, D 1.1 m, L/D 4, ของเหลวครึ่งเส้นผ่านศูนย์กลาง, ไม่มี demister) · ฝายตาม Fig. 16.12 (ไม่อยู่ใน Ex 16.3)', 'Teaching composite: sizes from Towler & Sinnott Ex 16.3 (liquid 10,000 kg/h + vapour 12,500 kg/h at 21 bar, D 1.1 m, L/D 4, liquid at half the diameter, no demister) · weir from Fig. 16.12 (not in Ex 16.3)'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–11 (เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม) และ 29 CFR 1910.146/.147 แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from the guidelines in Kister (1990) Sec. 10–11 (written for distillation columns; applied here by analogy) and 29 CFR 1910.146/.147, which do not give a numbered sequence; always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.018, onStep, onFrame,
  lotoAt: [[XIN - 0.3, YC + R + 0.85, 0.2, 'piping'], [XOUT + 0.3, YC + R + 0.85, 0.2, 'piping'], [XLO + 0.3, YC - R - 0.2, 0.3, 'piping']], lotoScale: 3,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.35, 0.45, 1.0], viewDist: 0.95,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, length, liquid level and the absence of a demister from Towler &amp; Sinnott Ex 16.3 (final design); layout after Fig. 16.12. The weir is the Fig. 16.12 variant, shown at the professor’s request; Ex 16.3 uses none and the calculation does not count it. Nozzle positions, saddles, vortex breaker, level instruments, manhole, valves and blinds are visual; Ex 16.3 gives no inlet device, fluid identity or temperature. Kister’s guidance on outlets, instruments, manholes and entry is written for distillation columns and is applied here by analogy.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.3–16.3.3, pp. 601–603; Ex 16.3, pp. 603–604; Eq. 16.6; Fig. 16.12 (p. 603).',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. pp. 90–91, 124, 137–138; Sec. 10.3, pp. 258–262; Sec. 10.9, p. 277; Sec. 11.3, pp. 289–291; Sec. 11.4, pp. 292–293; p. 295; Sec. 11.8, p. 302.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(5)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
  ],
};
