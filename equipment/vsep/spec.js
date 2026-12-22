// Vertical gas–liquid separator (knock-out drum) — Equipment3D item 5 (C3)
// Sizes from Towler & Sinnott (2022) Ex 16.2 (steam 2000 kg/h + water 1000 kg/h at 4 bar: D 1.25 m, no demister, liquid depth 0.3 m);
// heights from the Fig 16.11 proportions (p. 601), arranged by the author with head room for an optional demister pad.
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const TS = (p) => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p);
const KI = (p) => T('Kister (1990), ' + p, 'Kister (1990), ' + p);

// ---------- dimensions (m) ----------
const E = M.EX, D = E.Dstd, R = D / 2, RO = R + 0.008, HD = R / 2;
const H = M.heights(D, false);
const TL0 = 1.30;                          // bottom tangent line (skirt height visual)
const LL = TL0 + E.hLbook;                 // design liquid level: 0.3 m (Ex 16.2)
const YIN = LL + H.below;                  // inlet: max(Dv/2, 0.6 m) above the level (Fig 16.11)
const YPAD = YIN + H.above;                // max(Dv, 1.0 m) above the inlet: underside of an optional pad (Fig 16.11)
const PADT = 0.10;                         // pad thickness about 100 mm (p. 601)
const TL1 = YPAD + PADT + 0.40;            // 0.4 m min above the pad (Fig 16.11): top tangent (author's arrangement)
const YMH = YIN + 0.55, RMH = 0.25;        // manhole above the inlet (visual)
const YLC = [TL0 + 0.10, YIN - 0.15];      // level-instrument nozzles bridging the liquid range (visual)
const LIVE0 = M.live({ steam: E.steam, water: E.water, hold: E.hold, P: E.P, demister: false });

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), defl: mat(T3, 0x9aa6b3, 0.7, 0.38), vb: mat(T3, 0x6b7785, 0.6, 0.45),
    pad: mat(T3, 0xc9ced6, 0.6, 0.8), grid: mat(T3, 0x5b6470, 0.6, 0.45), inst: mat(T3, 0x2f5d8a, 0.4, 0.5), glass: mat(T3, 0xa5d8ff, 0.1, 0.1, { transparent: true, opacity: 0.6 }),
    pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5),
    blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9),
    water: liq(0x1d4ed8, 0.5),
  };
  return MAT;
}

// ---------- geometry helpers (y up) ----------
function headY(T3, y0, dir, r, t) {
  const o = [], i = [], n = 18;
  for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; o.push(new T3.Vector2(r * Math.cos(a) + 1e-4, y0 + dir * HD * Math.sin(a))); i.push(new T3.Vector2((r - t) * Math.cos(a) + 1e-4, y0 + dir * (HD - t) * Math.sin(a))); }
  const pts = [...o, ...i.reverse(), o[0]]; if (dir < 0) pts.reverse(); return new T3.LatheGeometry(pts, 64);
}
function radial(T3, g, az, y) { g.rotateY(-az); g.translate(0, y, 0); return g; }
function pipeX(T3, r, x0, x1, seg = 32) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg, 1, false); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
function nozzle(T3, az, y, r, out, mt) { return [at(T3, radial(T3, pipeX(T3, r, R - 0.02, R + out), az, y), mt), at(T3, radial(T3, pipeX(T3, r + 0.05, R + out - 0.03, R + out, 40), az, y), mt)]; }
const SPEC = 0.26;
function spectacle(T3, az, y, rr, xr, mt) {
  const ring = pipeX(T3, rr + 0.04, xr, xr + 0.012, 40), hole = pipeX(T3, rr, xr - 0.001, xr + 0.013, 32);
  const blank = pipeX(T3, rr + 0.04, xr, xr + 0.012, 40); blank.translate(0, SPEC, 0);
  const web = new T3.BoxGeometry(0.012, SPEC - 2 * rr - 0.05, 0.05); web.translate(xr + 0.006, SPEC / 2, 0);
  return [at(T3, radial(T3, mergeGeometries([ring, blank, web]), az, y), mt), at(T3, radial(T3, hole, az, y), mats(T3).dark)];
}
function valveX(T3, az, y, r, x, M_) {
  const body = new T3.BoxGeometry(0.16, r * 2.4, r * 2.2); body.translate(x, 0, 0);
  const stem = new T3.CylinderGeometry(0.012, 0.012, 0.22, 10); stem.translate(x, r * 1.2 + 0.11, 0);
  const w = new T3.TorusGeometry(0.07, 0.008, 8, 28); w.rotateX(Math.PI / 2); w.translate(x, r * 1.2 + 0.22, 0);
  return [at(T3, radial(T3, mergeGeometries([body, stem]), az, y), M_.valve), at(T3, radial(T3, w, az, y), M_.wheel)];
}

// ---------- live state ----------
const LIVE = { pool: null, mark: null, pad: null, group: null, drained: false, padOn: false };
function setLive(h, padOn) {
  const depth = Math.min(Math.max(h.hL, 0.02), YIN - TL0 - 0.1);                  // hold-up depth above the tangent line, capped below the inlet
  if (LIVE.mark) LIVE.mark.position.y = TL0 + depth;
  LIVE.padOn = !!padOn; if (LIVE.pad) LIVE.pad.visible = LIVE.padOn;
}

// ---------- parts ----------
const parts = [
  { id: 'shell', tag: '', name: T('เปลือกภาชนะ หัวบนล่าง และหัวต่อ (Shell, heads and nozzles)', 'Shell, heads and nozzles'), explode: [0, 0, 0],
    func: T('ภาชนะตั้ง ID 1.25 m ที่ 4 bar ไอน้ำผสมน้ำเข้าทางหัวต่อด้านข้าง ไอลอยขึ้นช้าพอให้หยดน้ำตกลง แล้วออกที่หัวบน น้ำรวมที่ก้นและออกทางหัวล่าง ความเร็วไอในภาชนะต้องไม่เกิน us ที่ทำให้หยดตกตะกอนได้', 'Vertical vessel, 1.25 m ID at 4 bar. The steam–water mixture enters at the side nozzle; the vapour rises slowly enough for the drops to settle and leaves at the top; the water collects at the bottom and leaves through the bottom nozzle. The vapour velocity in the vessel must not exceed the us at which the drops settle.'),
    funcRef: TS('pp. 601–602; Ex 16.2, p. 602'),
    dimRef: T('ID 1.25 m ตาม Ex 16.2 (Dv 1.23 m ปัดขึ้นเป็นขนาดมาตรฐาน) ความสูงจัดตามสัดส่วนขั้นต่ำใน Fig. 16.11 โดยผู้จัดทำ: ระดับของเหลว 0.3 m, หัวเข้า ' + H.below.toFixed(2) + ' m เหนือระดับ, เหนือหัวเข้า ' + H.above.toFixed(2) + ' m, เผื่อที่ pad 0.1 m และ 0.4 m ด้านบน · ความหนาผนัง หัว และขนาดหัวต่อเป็นเชิงภาพ', 'ID 1.25 m from Ex 16.2 (Dv 1.23 m rounded up to a standard size). Heights arranged by the author from the Fig. 16.11 minimum proportions: liquid level 0.3 m, inlet ' + H.below.toFixed(2) + ' m above it, ' + H.above.toFixed(2) + ' m above the inlet, 0.1 m allowed for a pad and 0.4 m above it · wall, heads and nozzle sizes are visual'),
    build(T3) { const M_ = mats(T3); return group(T3,
      at(T3, ringY(T3, R, RO, TL0, TL1, 64), M_.shell), at(T3, headY(T3, TL0, -1, RO, 0.008), M_.shell), at(T3, headY(T3, TL1, +1, RO, 0.008), M_.shell),
      at(T3, ringY(T3, 0.10, 0.11, TL1 + HD - 0.03, TL1 + HD + 0.22, 32), M_.shell), at(T3, ringY(T3, 0.10, 0.16, TL1 + HD + 0.19, TL1 + HD + 0.22, 32), M_.shell),   // vapour outlet
      nozzle(T3, Math.PI, YIN, 0.10, 0.30, M_.shell),                                                                                  // two-phase inlet
      at(T3, ringY(T3, 0.05, 0.058, TL0 - HD - 0.35, TL0 - HD + 0.02, 24), M_.shell),                                                  // liquid outlet
      YLC.map(y => nozzle(T3, 0, y, 0.025, 0.18, M_.shell)).flat(),                                                                    // level nozzles
      nozzle(T3, Math.PI / 2, YMH, RMH, 0.22, M_.shell),                                                                               // manhole
      at(T3, ringY(T3, 0.022, 0.03, TL1 + 0.10, TL1 + HD + 0.05, 16), M_.shell, [0.32, 0, 0])); } },                                 // relief / vent connection
  { id: 'skirt', tag: '', name: T('Skirt (ฐานรองภาชนะ)', 'Skirt'), explode: [0, -0.35, 0],
    func: T('ทรงกระบอกที่เชื่อมใต้หัวล่าง รับน้ำหนักภาชนะลงฐานราก มีช่องให้ท่อของเหลวขาออกลอดออก', 'Cylinder welded under the bottom head that carries the vessel onto the foundation, with an opening for the liquid outlet line.'),
    funcRef: T('ชื่อชิ้นส่วนทั่วไป (ไม่มีหน้าอ้างอิงในแหล่งของโครงการ)', 'Generic part name (no page in the project sources)'), dimRef: T('เชิงภาพทั้งหมด (อาจใช้ขาแทน skirt ก็ได้)', 'All visual (legs could be used instead)'),
    build(T3) { const M_ = mats(T3); const op = new T3.CircleGeometry(0.22, 32); op.translate(0, 0.55, RO + 0.003);
      return group(T3, at(T3, ringY(T3, R, RO, 0.03, TL0 - HD + 0.02, 64), M_.skirt), at(T3, ringY(T3, R - 0.06, RO + 0.06, 0, 0.03, 64), M_.skirt), at(T3, op, M_.dark)); } },
  { id: 'inlet', tag: '', name: T('ท่อเข้าหันลง (Down-turned inlet pipe)', 'Down-turned inlet pipe'), explode: [-0.9, 0, 0],
    func: T('ท่อเข้าที่ต่อเข้าไปในภาชนะแล้วโค้งหันลง ตามที่ Fig. 16.11 วาดไว้ ส่งสายผสมลงด้านล่าง ไอแยกตัวขึ้นและของเหลวตกลงสู่ผิวของเหลว Kister เตือนให้เลี่ยงหัวเข้าแบบสัมผัสวง (tangential) ซึ่งทำให้ของเหลวที่ก้นหมุนวนและเกิด vortex (เขียนสำหรับหัวป้อนด้านล่างของหอกลั่น ใช้ที่นี่โดยอนุโลม)', 'The inlet pipe continues into the vessel and turns down, as drawn in Fig. 16.11, sending the mixture downward; the vapour turns up and the liquid falls to the liquid surface. Kister warns against tangential inlets, which swirl the sump liquid and promote vortexing (written for column bottom-feed nozzles; applied here by analogy).'),
    funcRef: T('Towler & Sinnott (2022), Fig. 16.11, p. 601; Kister (1990), p. 87', 'Towler & Sinnott (2022), Fig. 16.11, p. 601; Kister (1990), p. 87'),
    dimRef: T('Fig. 16.11 ไม่ให้ขนาด ขนาดท่อและระยะเป็นเชิงภาพ', 'Fig. 16.11 gives no sizes; pipe size and lengths are visual'),
    build(T3) { const M_ = mats(T3); const run = pipeX(T3, 0.085, -R + 0.02, -R + 0.30); run.translate(0, YIN, 0);
      const down = cylY(T3, 0.085, YIN - 0.30, YIN - 0.02, 20); down.translate(-R + 0.40, 0, 0);
      const elbow = new T3.SphereGeometry(0.09, 16, 12); elbow.translate(-R + 0.40, YIN, 0);
      return at(T3, mergeGeometries([run, down, elbow]), M_.defl); } },
  { id: 'impinge', tag: '', name: T('แผ่นกันการกระแทกบนผนังตรงข้าม (Impingement plate)', 'Impingement plate on the opposite wall'), explode: [0.6, 0, 0],
    func: T('แผ่นที่ติดบนผนังด้านตรงข้ามหัวเข้า Kister รายงานว่าผนังตรงข้ามหัวป้อนด้านล่างของหอกลั่นมักถูกกัดกร่อนและสึก โดยเฉพาะเมื่อความเร็วเข้าสูง หอเล็ก และสารกัดกร่อน และให้ติดแผ่นกันการกระแทกบนผนังเพื่อป้องกัน (ใช้ที่นี่โดยอนุโลม)', 'Plate fixed on the wall opposite the inlet. Kister reports that the column wall opposite a bottom-feed nozzle is prone to corrosion and erosion, above all with high inlet velocities, small diameters and corrosive chemicals, and that an impingement plate on the wall shields it (applied here by analogy).'),
    funcRef: KI('p. 87'), dimRef: T('ขนาดเชิงภาพ', 'Size visual'),
    build(T3) { const g = new T3.CylinderGeometry(R - 0.012, R - 0.012, 0.45, 16, 1, true, Math.PI / 2 - 0.35, 0.7); g.translate(0, YIN - 0.05, 0); const m = at(T3, g, mats(T3).defl); m.material = mats(T3).defl.clone(); m.material.side = T3.DoubleSide; return m; } },
  { id: 'vortex', tag: '', name: T('ตัวกันน้ำวน (Vortex breaker)', 'Vortex breaker'), explode: [0, -0.25, 0.7],
    func: T('ตะแกรงหรือครีบเหนือหัวต่อของเหลวขาออก เพิ่มแรงเฉือนใกล้ทางออกเพื่อหยุดการหมุนวน การหมุนวนดึงไอลงไปกับของเหลว ฟองไอในของเหลวอาจทำให้ปั๊มปลายทางเกิดโพรงไอ (cavitation) และท่อไหลติดขัด (choke) Kister แนะนำให้ติดตั้งเป็นปกติ แบบตะแกรงพื้น (floor grating) นิยมที่สุด', 'Grating or vanes over the liquid outlet that add shear near the outlet and stop the swirl. Swirl draws vapour into the drawoff; vapour bubbles in the liquid can cavitate a downstream pump and choke the line. Kister recommends installing one routinely; the floor-grating type is the most popular.'),
    funcRef: KI('pp. 90–91'), dimRef: T('แบบตะแกรงพื้น ขนาดเป็นเชิงภาพ', 'Floor-grating type; sizes visual'),
    build(T3) { const M_ = mats(T3), y = TL0 - HD + 0.05, g = [];
      for (let x = -0.16; x <= 0.161; x += 0.04) { const b = new T3.BoxGeometry(0.006, 0.05, 0.34); b.translate(x, y, 0); g.push(b); }
      for (let z = -0.16; z <= 0.161; z += 0.08) { const b = new T3.BoxGeometry(0.34, 0.05, 0.006); b.translate(0, y, z); g.push(b); }
      return at(T3, mergeGeometries(g), M_.vb); } },
  { id: 'level', tag: '', name: T('เครื่องวัดและควบคุมระดับ (Level gauge and controller)', 'Level gauge and level controller'), explode: [0.5, 0, 0],
    func: T('หลอดแก้วระดับและตัวส่งสัญญาณระดับต่อกับหัวต่อสองจุดที่คร่อมช่วงระดับของเหลว ตัวควบคุมสั่งวาล์วที่ท่อของเหลวขาออกให้ระดับคงที่ Ex 16.2 เพิ่มความลึกของเหลวจาก 0.15 เป็น 0.3 m เพื่อให้มีที่วางตัวควบคุมระดับ ของไหลต้องไม่พุ่งชนตัววัดหรือหัวต่อ เพราะทำให้อ่านค่าผิดและลูกลอยแกว่ง', 'Level glass and level transmitter on two nozzles that bracket the liquid range; the controller sets the valve in the liquid outlet line to hold the level. Ex 16.2 raises the liquid depth from 0.15 to 0.3 m to allow space for the level controller. Flow must not impinge on the instruments or their connections: it gives false readings and makes floats move erratically.'),
    funcRef: T('Towler & Sinnott (2022), Ex 16.2, p. 602; Kister (1990), p. 124', 'Towler & Sinnott (2022), Ex 16.2, p. 602; Kister (1990), p. 124'), dimRef: T('ตำแหน่งหัวต่อและขนาดเป็นเชิงภาพ', 'Nozzle positions and sizes are visual'),
    build(T3) { const M_ = mats(T3), x = R + 0.24;
      const cage = cylY(T3, 0.05, YLC[0] - 0.05, YLC[1] + 0.05, 20); cage.translate(x, 0, -0.10);
      const glass = cylY(T3, 0.018, YLC[0], YLC[1], 12); glass.translate(x, 0, 0.12);
      const tx = new T3.BoxGeometry(0.14, 0.16, 0.12); tx.translate(x + 0.12, YLC[1] - 0.02, -0.10);
      return group(T3, at(T3, mergeGeometries([cage, tx]), M_.inst), at(T3, glass, M_.glass)); } },
  { id: 'demister', tag: '', name: T('Demister pad (เปิดได้ในแท็บ Live)', 'Demister pad (switch on in the Live tab)'), explode: [0, 0.3, 0.9],
    func: T('แผ่นตาข่ายถักสแตนเลสหนาราว 100 mm ความหนาแน่นราว 150 kg/m³ ดักหยดเล็กถึง 1 µm ประสิทธิภาพแยกเกิน 99 % ใช้ความเร็ว us = ut ได้ ภาชนะจึงเล็กลง ไม่มีใน Ex 16.2 (หนังสือไม่กำหนดเพราะการแยก condensate ออกจากไอน้ำไม่วิกฤต) เปิดในแท็บ Live เพื่อดูผล', 'Knitted stainless-steel mesh pad about 100 mm thick, nominal density about 150 kg/m³; it catches drops down to 1 µm with separating efficiencies above 99 %, so us = ut can be used and the vessel is smaller. Not in Ex 16.2 (the book specifies none, since separating condensate from steam is unlikely to be critical); switch it on in the Live tab.'),
    funcRef: TS('pp. 601–602'), dimRef: T('หนา 100 mm ตาม p. 601 ตะแกรงรองรับเป็นเชิงภาพ ภาพนี้วาดในที่ที่เผื่อไว้ ซึ่งเว้น 0.4 m ด้านบนตาม Fig. 16.11', '100 mm thick as on p. 601; support grid visual; drawn in the space left for it, with 0.4 m above as in Fig. 16.11'),
    build(T3) { const M_ = mats(T3);
      const pad = at(T3, cylY(T3, R - 0.01, YPAD, YPAD + PADT, 64), M_.pad); const gs = [];
      for (let x = -R + 0.1; x <= R - 0.1; x += 0.15) { const L = 2 * Math.sqrt(Math.max(0, (R - 0.02) ** 2 - x * x)); const b = new T3.BoxGeometry(0.01, 0.03, L); b.translate(x, YPAD - 0.015, 0); gs.push(b); }
      LIVE.pad = group(T3, pad, at(T3, mergeGeometries(gs), M_.grid)); LIVE.pad.visible = false; return LIVE.pad; } },
  { id: 'liquid', tag: '', name: T('ของเหลวที่กักในภาชนะ', 'Liquid held in the vessel'), noShadow: true, explode: [0, 0, 0],
    func: T('ภาชนะกักของเหลวไว้ราว 10 นาทีเพื่อให้การควบคุมราบรื่น ใน Ex 16.2 น้ำ 1000 kg/h กักไว้ 10 นาทีได้ 0.18 m³ คิดเป็นความลึก 0.147 m เหนือ tangent line ในภาชนะ 1.25 m (หนังสือพิมพ์ 0.15 m ไม่นับปริมาตรในหัวล่าง) แล้วหนังสือเพิ่มระดับออกแบบเป็น 0.3 m ภาพวาดของเหลวถึงระดับ 0.3 m นี้ วงแหวนสีแดงคือความลึกที่ต้องใช้กักของเหลวตามค่าในแท็บ Live', 'The vessel holds the liquid for about 10 minutes for smooth operation and control. In Ex 16.2, 1000 kg/h of water held for 10 minutes is 0.18 m³, a depth of 0.147 m above the tangent line of the 1.25 m vessel (printed 0.15 m; the bottom-head volume is not counted); the book then sets the design level at 0.3 m. The liquid is drawn to that 0.3 m level; the red ring marks the depth the hold-up needs for the Live-tab values.'),
    funcRef: TS('p. 602; Ex 16.2, p. 602'), dimRef: T('ระดับ 0.3 m ตาม Ex 16.2 วงแหวนจากการคำนวณ (จำกัดไม่ให้ถึงหัวเข้า)', 'Level 0.3 m from Ex 16.2; ring from the calculation (capped below the inlet)'),
    build(T3) { const M_ = mats(T3);
      const prof = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; prof.push(new T3.Vector2((R - 0.004) * Math.sin(a) + 1e-4, TL0 - (HD - 0.006) * Math.cos(a))); }
      prof.push(new T3.Vector2(1e-4, TL0)); const bottom = at(T3, new T3.LatheGeometry(prof, 48), M_.water);
      LIVE.pool = at(T3, cylY(T3, R - 0.004, TL0, LL, 48), M_.water);
      const ring = new T3.TorusGeometry(R - 0.01, 0.008, 6, 64); ring.rotateX(Math.PI / 2); LIVE.mark = at(T3, ring, mats(T3).wheel, [0, TL0, 0]);
      LIVE.group = group(T3, bottom, LIVE.pool, LIVE.mark); setLive(LIVE0, false); return LIVE.group; } },
  { id: 'mhCover', tag: '', name: T('ฝา manhole', 'Manhole cover'), explode: [0, 0, 0.55],
    func: T('ฝาหน้าแปลนทึบปิด manhole ใช้เข้าไปตรวจภายใน manhole ที่ใหญ่เกิน 24 in ควรเลี่ยง ยกเว้นจำเป็นสำหรับคนที่สวมชุดป้องกันขนาดใหญ่ เช่นเครื่องช่วยหายใจ ห้ามใครยื่นหัวเข้าไปจนกว่าจะอนุญาตให้เข้า ระหว่างนั้นกั้น manhole ที่เปิดไว้ (Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม)', 'Blind flange closing the manhole used for inspection. Manholes over 24 in should be avoided unless needed to admit a person wearing bulky protective clothing such as a breathing apparatus. Nobody puts a head in until entry is permitted; until then the open manhole is barricaded (Kister writes for distillation columns; applied here by analogy).'),
    funcRef: KI('pp. 138, 260, 262'), dimRef: T('ID 500 mm เชิงภาพ', '500 mm ID, visual'),
    build(T3) { return at(T3, radial(T3, pipeX(T3, RMH + 0.05, R + 0.22, R + 0.255, 40), Math.PI / 2, YMH), mats(T3).cover); } },
  { id: 'piping', tag: '', name: T('ท่อต่อ วาล์วตัดแยก และวาล์วควบคุมระดับ', 'Connected lines, isolation valves and level control valve'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อไอน้ำผสมเข้า ท่อไอน้ำออก และท่อ condensate ออกผ่านวาล์วควบคุมระดับ พร้อมวาล์วตัดแยก ไอน้ำและ condensate ร้อนและมีความดันเป็นพลังงานสะสม ต้องปล่อยออกก่อนเปิด วาล์วอย่างเดียวไม่พอสำหรับเข้าในภาชนะ ต้องใส่ blind', 'Mixed inlet, steam outlet and condensate outlet through the level control valve, with isolation valves. Hot, pressurised steam and condensate are stored energy that must be relieved before opening. Valves alone are not enough for vessel entry: the lines are blinded.'),
    funcRef: T('Kister (1990), p. 259; 29 CFR 1910.147(d)(5), p. 493', 'Kister (1990), p. 259; 29 CFR 1910.147(d)(5), p. 493'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.40, out = [];
      out.push(at(T3, cylY(T3, 0.10, TL1 + HD + 0.22, yv, 24), M_.pipe), at(T3, new T3.SphereGeometry(0.10, 20, 12), M_.pipe, [0, yv, 0]), at(T3, radial(T3, pipeX(T3, 0.10, 0, 1.30), Math.PI, yv), M_.pipe), ...valveX(T3, Math.PI, yv, 0.10, 0.95, M_));
      out.push(at(T3, radial(T3, pipeX(T3, 0.10, R + 0.30, R + 1.40), Math.PI, YIN), M_.pipe), ...valveX(T3, Math.PI, YIN, 0.10, R + 0.75, M_));
      const yb = 0.60; out.push(at(T3, cylY(T3, 0.05, yb, TL0 - HD - 0.35, 20), M_.pipe), at(T3, new T3.SphereGeometry(0.05, 16, 10), M_.pipe, [0, yb, 0]), at(T3, radial(T3, pipeX(T3, 0.05, 0, R + 1.40), Math.PI / 2, yb), M_.pipe),
        ...valveX(T3, Math.PI / 2, yb, 0.05, R + 0.55, M_), at(T3, radial(T3, new T3.BoxGeometry(0.16, 0.16, 0.16).translate(R + 1.0, 0, 0), Math.PI / 2, yb), M_.inst),
        at(T3, radial(T3, new T3.CylinderGeometry(0.06, 0.06, 0.12, 16).translate(R + 1.0, 0.16, 0), Math.PI / 2, yb), M_.inst));
      return group(T3, out); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นรูปเลข 8 ระหว่างหน้าแปลนฝั่งภาชนะของวาล์ว ด้านแผ่นทึบปิดท่อสนิทเวลาเข้าในภาชนะ (positive isolation) ต้องติดป้ายและลงในรายการ blind', 'Figure-8 plate between flanges on the vessel side of each valve; the blank side closes the line for vessel entry (positive isolation). Tagged and entered on the blind list.'),
    funcRef: T('Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุน', 'Visual; drawn sliding down instead of swinging'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.40;
      return group(T3, spectacle(T3, Math.PI, yv, 0.10, 0.35, M_.blind), spectacle(T3, Math.PI, YIN, 0.10, R + 0.38, M_.blind), spectacle(T3, Math.PI / 2, 0.60, 0.05, R + 0.30, M_.blind)); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const out = [], mx = -R + 0.40, my = YIN - 0.30;   // mouth of the down-turned inlet pipe
  [-0.25, 0, 0.25].forEach((z, j) => {             // vapour: inlet pipe → elbow → down out of the mouth → turns up → top outlet
    out.push({ color: 0xf59e0b, n: 50, pts: [[-(R + 1.3), YIN, 0], [-(R - 0.05), YIN, 0], [mx, YIN - 0.02, 0], [mx, my, 0], [mx + 0.15, my - 0.05, z * 0.6], [0.1 * (j - 1), YIN + 0.4, z], [0.05 * (j - 1), TL1 - 0.1, z * 0.5], [0, TL1 + HD + 0.1, 0], [0, TL1 + HD + 0.40, 0], [-1.3, TL1 + HD + 0.40, 0]] });
  });
  [-0.2, 0.15].forEach((z, j) => {                 // liquid: inlet pipe → down out of the mouth → falls to the pool → outlet
    out.push({ color: 0x1d4ed8, n: 40, pts: [[-(R + 1.3), YIN - 0.02, 0], [-(R - 0.05), YIN - 0.02, 0], [mx, YIN - 0.04, 0], [mx, my, 0], [mx + 0.05, LL + 0.05, z], [0.15 * j, LL - 0.05, z], [0, TL0 - 0.1, 0], [0, TL0 - HD - 0.2, 0], [0, 0.62, 0], [0, 0.60, R + 1.4]] });
  });
  return out;
}

// ---------- field work: vessel entry for inspection (Kister 1990 + OSHA 29 CFR 1910.146 / .147) ----------
const ALL = ['piping'];
const fieldSteps = [
  { highlight: ['piping', 'liquid'], title: T('1. หยุดป้อนและระบาย condensate', '1. Stop the feed and drain the condensate'),
    text: T('หยุดสายป้อนตามขั้นตอนของโรงงานอย่างเป็นระเบียบ เพื่อไม่ให้การหยุดเพิ่มอันตราย แล้วระบาย condensate ออกผ่านท่อของเหลวขาออก', 'Stop the feed in an orderly way by the site procedure, so that the stoppage adds no hazard, and drain the condensate through the liquid outlet.'),
    ref: T('29 CFR 1910.147(d)(1)–(2), p. 493', '29 CFR 1910.147(d)(1)–(2), p. 493') },
  { loto: true, highlight: ALL, title: T('2. ล็อกวาล์ว ปล่อยพลังงานสะสม และยืนยันว่าเป็นศูนย์', '2. Lock the valves, relieve stored energy and verify zero'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก แล้วปิด ล็อก และติดป้ายวาล์วทุกตัวที่ต่อกับภาชนะ จากนั้นระบายไอน้ำและ condensate ที่ค้างอยู่ในภาชนะและในท่อช่วงที่ถูกตัด จนความดันเป็นศูนย์ แล้วตรวจยืนยันก่อนเริ่มงาน ไอน้ำและ condensate ร้อนอาจค้างอยู่หลังวาล์วที่ปิดไว้', 'Tell the affected people before any lock goes on. Close, lock and tag every valve to the vessel. Then vent the steam and drain the condensate left in the vessel and in the blocked-in pipe sections to zero pressure, and verify it before work starts. Hot steam and condensate can be trapped behind a closed valve.'),
    ref: T('29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494', '29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, -SPEC, 0] }], highlight: ['blinds'], title: T('3. ใส่ blind (positive isolation)', '3. Fit the blinds (positive isolation)'),
    text: T('ใส่ blind (หรือปลดท่อ) ทุกเส้นที่ต่อกับภาชนะ ติดใกล้ภาชนะที่สุดและอยู่ฝั่งภาชนะของวาล์ว การปิดวาล์วอย่างเดียวใช้ไม่ได้ ท่อ vent และ relief ควรปลดออก (ในภาพไม่ได้วาด blind ที่ vent) ระวังอย่างยิ่งตอนคลายหน้าแปลน และบันทึกรายการ blind ผู้จัดทำเพิ่ม: ในงานไอน้ำ ให้ถือว่าหน้าแปลนอาจยังร้อนหรือมีความดันค้าง', 'Blind (or disconnect) every line to the vessel, as close to it as possible and on its side of the valve; closing valves is not enough. Vent and relief lines are best fully disconnected (the vent is not drawn blinded). Take extreme care when cracking flanges, and keep a blind list. Author’s note for steam service: treat each flange as possibly still hot or under residual pressure.'),
    ref: T('Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467') },
  { loto: true, moves: [{ parts: ['mhCover'], by: [0, 0, 0.5] }], title: T('4. เปิด manhole ระบายอากาศและทำให้เย็น', '4. Open the manhole, ventilate and cool'),
    text: T('เปิด manhole แล้วกั้นไว้ เป่าอากาศเข้าด้วยพัดลม ช่องลมเข้าอยู่ในอากาศสะอาด และเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ข้างใน การระบายอากาศช่วยให้ภาชนะเย็นลงด้วย (ตัวอย่างใน Appendix C ของ OSHA สำหรับภาชนะที่ให้ความร้อนด้วยไอน้ำ ใช้ที่นี่โดยอนุโลม)', 'Open the manhole and barricade it. Blow air in with a fan, its intake in clean air, and keep it running while anyone is inside; the ventilation also cools the vessel (OSHA Appendix C example for steam-heated vessels, applied here by analogy).'),
    ref: T('Kister (1990), Sec. 10.3, pp. 260, 262; 29 CFR 1910.146 App. C, Example 2, p. 481', 'Kister (1990), Sec. 10.3, pp. 260, 262; 29 CFR 1910.146 App. C, Example 2, p. 481') },
  { loto: true, highlight: ['mhCover'], cut: true, title: T('5. ตรวจบรรยากาศและอุณหภูมิภายใน', '5. Test the atmosphere and the temperatures inside'),
    text: T('ก่อนเข้าต้องวัดได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LFL และสารพิษต่ำกว่าค่าที่อนุญาต วัดตามลำดับ: ออกซิเจนก่อน แล้วแก๊สไวไฟ แล้วจึงแก๊สพิษ เก็บตัวอย่างจากข้างใน ไม่ใช่ใกล้ manhole และวัดซ้ำเป็นระยะ ตรวจอุณหภูมิอากาศและผิวด้านในว่าอยู่ในเกณฑ์ที่ยอมรับได้ก่อนเข้า มิฉะนั้นให้ใช้ชุดป้องกันที่เหมาะสม', 'Before entry: oxygen 19.5–23.5 %, flammables below 10 % of the LFL, toxics below their permissible limits. Test in this order: oxygen first, then combustible gases, then toxic gases. Sample from inside, not near the manhole, and retest periodically. Check that the air and inner-surface temperatures are within acceptable limits before entering, or use proper protective clothing.'),
    ref: T('29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; App. C, Example 2, p. 481; Kister (1990), Sec. 10.3, p. 260', '29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; App. C, Example 2, p. 481; Kister (1990), Sec. 10.3, p. 260') },
  { loto: true, highlight: ['mhCover'], cut: true, title: T('6. ใบอนุญาตเข้า ผู้เฝ้า และแผนช่วยเหลือ', '6. Entry permit, attendant and rescue plan'),
    text: T('ผู้รับผิดชอบออกใบอนุญาตเข้าเป็นลายลักษณ์อักษร ระบุงาน เวลา และข้อกำหนด มีผู้เฝ้าที่ manhole ตลอดเวลาที่มีคนอยู่ข้างใน พร้อมอุปกรณ์และแผนช่วยเหลือ ผู้เข้าสวมชุดป้องกันที่เหมาะกับอันตรายตลอดเวลา', 'A written entry permit names the work, the time and the conditions. An attendant stays at the manhole while anyone is inside, with rescue equipment and a plan. Protective clothing suited to the hazards is worn inside at all times.'),
    ref: T('Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472', 'Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472') },
  { loto: true, cut: true, highlight: ['inlet', 'impinge'], title: T('7. ตรวจท่อเข้าและผนังตรงข้าม', '7. Inspect the inlet pipe and the opposite wall'),
    text: T('ตรวจว่าท่อเข้าที่หันลงยังยึดแน่นและไม่สึก และตรวจแผ่นกันการกระแทกกับผนังตรงข้ามหัวเข้าหาการกัดกร่อนและการสึกบาง Kister รายงานปัญหานี้ตรงข้ามหัวป้อนด้านล่างของหอกลั่นที่ความเร็วสูง (ใช้ที่นี่โดยอนุโลม)', 'Check that the down-turned inlet pipe is secure and not worn, and inspect the impingement plate and the wall opposite the inlet for corrosion and thinning. Kister reports this problem opposite high-velocity bottom-feed nozzles of distillation columns (applied here by analogy).'),
    ref: KI('p. 87') },
  { loto: true, cut: true, highlight: ['vortex', 'level'], title: T('8. ตรวจตัวกันน้ำวน ท่อขาออก และหัวต่อเครื่องวัดระดับ', '8. Inspect the vortex breaker, the outlet and the level connections'),
    text: T('ตรวจว่าตัวกันน้ำวนครบ ไม่อุด และมีขนาดช่องเปิดถูกต้อง ท่อของเหลวขาออกไม่มีสิ่งอุด และหัวต่อของเครื่องวัดระดับเปิดโล่งและไม่อยู่ในแนวที่สายป้อนพุ่งชน', 'Check that the vortex breaker is complete, clear and of the correct opening size, the liquid outlet is unobstructed, and the level-instrument connections are open and out of the path of the incoming stream.'),
    ref: KI('pp. 90–91, 124; Sec. 10.9, p. 277') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCover'], title: T('9. ปิดภาชนะ ถอด blind และปลด LOTO', '9. Box up, remove the blinds and release LOTO'),
    text: T('ตรวจว่าเครื่องมือและของทุกชิ้นออกและทุกคนออกแล้ว ปิด manhole ถอด blind ตามรายการ ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง จากนั้นแจ้งผู้เกี่ยวข้องว่าปลดกุญแจแล้วก่อนเดินเครื่อง', 'Check that all tools and materials are out and everyone is out; close the manhole, and remove the blinds against the list. Each person removes their own lock; then tell the affected people that the locks are off, before anything is started.'),
    ref: T('Kister (1990), Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494', 'Kister (1990), Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const faults = [
  { id: 'carry', parts: ['shell', 'demister'], title: T('หยดน้ำติดไปกับไอ (Liquid carry-over)', 'Liquid carry-over in the vapour'),
    symptom: T('ไอน้ำขาออกเปียก มีน้ำในท่อไอ (คำอธิบายทั่วไปของผู้จัดทำ)', 'Wet steam at the outlet, water in the vapour line (general description by the author).'),
    cause: T('ความเร็วไอในภาชนะสูงกว่า us ที่หยดตกตะกอนได้ (สมการ 16.6–16.7) เช่น อัตราไอสูงกว่าที่ออกแบบ หรือความดันต่ำลงจนไอขยายตัว ลองเพิ่มอัตราไอน้ำหรือลดความดันในแท็บ Live', 'Vapour velocity above the us at which the drops settle (Eqs 16.6–16.7): a vapour rate above design, or a lower pressure, which expands the vapour. Try a higher steam rate or a lower pressure in the Live tab.'),
    remedy: T('ขยายภาชนะ หรือใส่ demister pad ซึ่งให้ใช้ us = ut ได้แทน 0.15 ut', 'A larger vessel, or a demister pad, which allows us = ut instead of 0.15 ut.'),
    ref: TS('pp. 601–602') },
  { id: 'vortex', parts: ['vortex', 'piping'], title: T('ไอหลุดลงท่อของเหลว (Vortexing)', 'Vapour drawn into the liquid outlet (vortexing)'),
    symptom: T('ปั๊มปลายทางเกิดโพรงไอ (cavitation) หรือท่อของเหลวขาออกไหลติดขัด (choke)', 'The downstream pump cavitates or the liquid outlet line chokes.'),
    cause: T('การหมุนวนรุนแรงขึ้นเมื่อของเหลวไหลรวมเข้าหาทางออก ดึงไอลงไปกับของเหลว หรือฟองไอแยกออกจากของเหลวไม่ทันเพราะเวลาอยู่สั้น', 'Swirl intensifies as the liquid converges on the outlet and drags vapour into the drawoff; or vapour bubbles have too little residence time to disengage.'),
    remedy: T('ติดตั้งตัวกันน้ำวน (แบบตะแกรงพื้นหรือครีบรัศมีได้ผลกว่าแผ่นเรียบ) และให้เวลาอยู่ของของเหลวพอ', 'Fit a vortex breaker (floor-grating or radial-vane types work far better than flat plates) and allow enough liquid residence time.'),
    ref: KI('pp. 90–91') },
  { id: 'erosion', parts: ['impinge', 'shell'], title: T('ผนังตรงข้ามหัวเข้าสึกกร่อน', 'Erosion of the wall opposite the inlet'),
    symptom: T('ผนังบางลงหรือรั่วตรงข้ามหัวเข้า', 'Wall thinning, or a leak, opposite the inlet.'),
    cause: T('สายเข้าความเร็วสูงพุ่งชนผนัง ภาชนะเล็ก และสารกัดกร่อน Kister รายงานกรณีผนังถูกกัดจนทะลุตรงข้ามหัวป้อนด้านล่างของหอ', 'A high-velocity inlet jet striking the wall, a small vessel, corrosive chemicals; Kister reports a case where the wall opposite a bottom inlet was eventually punctured.'),
    remedy: T('ติดแผ่นกันการกระแทกบนผนังตรงข้ามหัวเข้า (Kister เขียนสำหรับหัวป้อนด้านล่างของหอกลั่น) และตรวจความหนาผนังเมื่อเปิดตรวจ', 'Fit an impingement plate on the wall opposite the inlet (Kister writes this for column bottom-feed nozzles), and check the wall thickness at each inspection.'),
    ref: KI('p. 87') },
  { id: 'swirl', parts: ['shell', 'liquid'], title: T('ผิวของเหลวปั่นป่วนจากหัวเข้าแบบสัมผัสวง', 'Swirl from a tangential inlet'),
    symptom: T('ผิวของเหลวปั่นป่วนและเกิดน้ำวน', 'A disturbed liquid surface and vortexing.'),
    cause: T('หัวเข้าแบบสัมผัสวงหรือรูปทรงที่ทำให้เกิดความเร็วตามแนวสัมผัส ทำให้ของเหลวที่ก้นหมุน', 'Tangential inlet nozzles, or geometries that promote tangential velocities, swirl the liquid in the sump.'),
    remedy: T('เลี่ยงหัวเข้าแบบสัมผัสวง ยกเว้น vapor horn ที่ออกแบบมาอย่างดี', 'Avoid tangential inlets, except a well-designed vapour horn.'),
    ref: KI('p. 87') },
  { id: 'levelread', parts: ['level'], title: T('เครื่องวัดระดับอ่านค่าผิด', 'False level readings'),
    symptom: T('ระดับที่อ่านได้แกว่งหรือไม่ตรง ลูกลอยเคลื่อนไหวผิดปกติ', 'The level reading jumps or is wrong; floats move erratically.'),
    cause: T('ของไหลพุ่งชนตัววัดหรือหัวต่อ ความดันจากความเร็วถูกอ่านเป็นความดันสถิต', 'Flow impinging on the instrument or its connections: the velocity head is read as static head.'),
    remedy: T('วางหัวต่อเครื่องวัดให้พ้นจากแนวสายป้อน', 'Locate the instrument connections out of the path of the incoming stream.'),
    ref: KI('p. 124') },
];

// ---------- quiz ----------
const why = (th, en) => T(th, en);
const quiz = [
  { part: 'inlet', distractors: ['vortex', 'demister', 'impinge'], why: why('ท่อเข้าที่ต่อเข้าไปแล้วโค้งหันลง ตาม Fig. 16.11', 'The inlet pipe that continues inside and turns down, as in Fig. 16.11.') },
  { part: 'impinge', distractors: ['inlet', 'vortex', 'level'], why: why('แผ่นบนผนังตรงข้ามหัวเข้า กันการสึกกร่อน', 'The plate on the wall opposite the inlet that shields it from erosion.') },
  { part: 'vortex', distractors: ['inlet', 'demister', 'skirt'], why: why('ตะแกรงเหนือท่อของเหลวขาออก กันการหมุนวน', 'Grating over the liquid outlet that stops the swirl.') },
  { part: 'demister', distractors: ['vortex', 'inlet', 'mhCover'], why: why('แผ่นตาข่ายถักใต้หัวบน ดักหยดเล็ก (เปิดในแท็บ Live)', 'Knitted mesh pad under the top head that catches fine drops (switch on in the Live tab).') },
  { part: 'level', distractors: ['piping', 'vortex', 'blinds'], why: why('หลอดแก้วและตัวส่งสัญญาณระดับ', 'Level glass and level transmitter.') },
  { part: 'liquid', distractors: ['demister', 'shell', 'level'], why: why('ของเหลวที่กักไว้ราว 10 นาที', 'The liquid held up for about 10 minutes.') },
  { part: 'blinds', distractors: ['piping', 'mhCover', 'level'], why: why('แผ่นรูปเลข 8 สำหรับ positive isolation', 'Figure-8 plate for positive isolation.') },
  { part: 'mhCover', distractors: ['blinds', 'shell', 'skirt'], why: why('ฝาปิดช่องเข้าตรวจภายใน', 'Cover of the inspection opening.') },
  { part: 'piping', distractors: ['blinds', 'level', 'shell'], why: why('ท่อต่อพร้อมวาล์วตัดแยกและวาล์วควบคุมระดับ', 'Lines with isolation valves and the level control valve.') },
  { part: 'shell', distractors: ['skirt', 'liquid', 'inlet'], why: why('เปลือกภาชนะ ID 1.25 m กับหัวต่อ', 'The 1.25 m ID shell with its nozzles.') },
];

// ---------- performance panel ----------
const DEF = { steam: E.steam, water: E.water, hold: E.hold, P: E.P, demister: false };
const P = { tab: 'live', ...DEF };
const INPUTS = [
  { sym: T('อัตราไอน้ำ', 'Steam rate'), unit: 'kg/h', def: '2000', range: '500–6000', src: T('Ex 16.2, p. 602 · ช่วงเชิงสอน', 'Ex 16.2, p. 602 · teaching range') },
  { sym: T('อัตราน้ำ', 'Water rate'), unit: 'kg/h', def: '1000', range: '200–4000', src: T('Ex 16.2, p. 602 · ช่วงเชิงสอน', 'Ex 16.2, p. 602 · teaching range') },
  { sym: T('เวลากักของเหลว', 'Liquid hold-up time'), unit: 'min', def: '10', range: '3–20', src: T('p. 602: โดยทั่วไป 10 นาที', 'p. 602: typically 10 minutes') },
  { sym: T('ความดัน (สัมบูรณ์)', 'Pressure (absolute)'), unit: 'bar', def: '4', range: '1.1–20', src: T('Ex 16.2: 4 bar (ผู้จัดทำอนุมานว่าเป็นความดันสัมบูรณ์จาก Tsat 143.6 °C) · สมบัติอิ่มตัวที่ความดันอื่นจาก Menon (2005) Table 4.1(b), pp. 210–211 ประมาณค่าระหว่างแถวโดยผู้จัดทำ', 'Ex 16.2: 4 bar (absolute: the author’s inference from Tsat 143.6 °C) · saturated properties at other pressures from Menon (2005) Table 4.1(b), pp. 210–211, interpolated by the author') },
  { sym: T('Demister pad', 'Demister pad'), unit: '–', def: T('ไม่มี', 'none'), range: T('มี / ไม่มี', 'on / off'), src: T('p. 601: มี pad ใช้ us = ut ไม่มี pad ใช้ 0.15 ut', 'p. 601: with a pad us = ut; without, 0.15 ut') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดถังแยกแนวตั้ง (คำนวณสด)' : 'Vertical separator sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th';
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  const b0 = document.createElement('button'); b0.className = 'eq-tab'; b0.textContent = th ? 'ค่าตาม Ex 16.2' : 'Ex 16.2 values';
  b0.onclick = () => { Object.assign(P, DEF); api.rerenderPanel(); }; pre.appendChild(b0); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'อัตราไอน้ำ' : 'Steam rate', P.steam, 500, 6000, 50, v => v.toFixed(0) + ' kg/h', v => { P.steam = v; upd(); });
  ctl(c, th ? 'อัตราน้ำ' : 'Water rate', P.water, 200, 4000, 50, v => v.toFixed(0) + ' kg/h', v => { P.water = v; upd(); });
  ctl(c, th ? 'เวลากักของเหลว' : 'Hold-up time', P.hold, 3, 20, 1, v => v.toFixed(0) + ' min', v => { P.hold = v; upd(); });
  ctl(c, th ? 'ความดัน (สัมบูรณ์)' : 'Pressure (abs)', P.P, 1.1, 20, 0.1, v => v.toFixed(1) + ' bar', v => { P.P = v; upd(); });
  ctl(c, 'Demister pad', P.demister ? 1 : 0, 0, 1, 1, v => v ? (th ? 'มี' : 'on') : (th ? 'ไม่มี' : 'off'), v => { P.demister = !!v; upd(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.3.1–16.3.2 และ Ex 16.2, pp. 601–602: ut สมการ 16.6 · us = ut ถ้ามี demister pad หรือ 0.15 ut ถ้าไม่มี · Dv สมการ 16.7 · ปริมาตรกัก = อัตราของเหลว × เวลากัก · สมบัติไอน้ำอิ่มตัวจาก Menon (2005) Table 4.1(b) แปลงเป็น SI ผู้จัดทำประมาณ T และ v_f เชิงเส้นตาม ln p และ v_g เชิง log ตาม ln p'
    : 'Method of Towler & Sinnott (2022) §16.3.1–16.3.2 and Ex 16.2, pp. 601–602: ut Eq. 16.6 · us = ut with a demister pad, 0.15 ut without · Dv Eq. 16.7 · hold-up volume = liquid rate × hold-up time · saturated-steam properties from Menon (2005) Table 4.1(b), converted to SI; the author interpolates T and v_f linearly in ln p and v_g log-linearly in ln p'}</div>`);
  function upd() {
    const h = M.live(P), s = h.s, pts = { off: [], on: [] };
    for (let st = 500; st <= 6000; st += 250) { pts.off.push([st, M.live({ ...P, steam: st, demister: false }).Dneed]); pts.on.push([st, M.live({ ...P, steam: st, demister: true }).Dneed]); }
    api.drawChart(cv, { x: [500, 6300], y: [0, Math.max(2.5, ...pts.off.map(v => v[1])) * 1.05], xLabel: th ? 'อัตราไอน้ำ, kg/h' : 'Steam rate, kg/h', yLabel: th ? 'Dv ที่ต้องการ, m' : 'Dv needed, m',
      series: [{ pts: pts.off, color: '#b91c1c', label: th ? 'ไม่มี pad' : 'no pad' }, { pts: pts.on, color: '#2563eb', label: th ? 'มี pad' : 'with pad' }, { pts: [[500, E.Dstd], [6000, E.Dstd]], color: '#6b7280', label: th ? 'วาด 1.25 m' : 'drawn 1.25 m', dash: [5, 4] }],
      points: [{ x: P.steam, y: h.Dneed, color: '#111827', label: th ? 'จุดนี้' : 'this case' }] });
    const ok = (b, t) => `<span class="eq-badge ${b ? 'b-ok' : 'b-bad'}">${t}</span>`;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'อุณหภูมิอิ่มตัว · ρL · ρv' : 'Saturation T · ρL · ρv'}</td><td>${h.st.TC.toFixed(1)} °C · ${h.st.rhoL.toFixed(1)} · ${h.st.rhoV.toFixed(3)} kg/m³</td></tr>
      <tr><td>ut (Eq. 16.6) · us</td><td>${s.u_t.toFixed(3)} · ${s.us.toFixed(3)} m/s</td></tr>
      <tr><td>${th ? 'อัตราไอเชิงปริมาตร' : 'Vapour volumetric flow'}</td><td>${s.Vv.toFixed(3)} m³/s</td></tr>
      <tr><td>${th ? 'Dv ที่ต้องการ / D ที่วาด' : 'Dv needed / D drawn'}</td><td>${h.Dneed.toFixed(2)} / ${E.Dstd.toFixed(2)} m ${ok(h.ok.D, h.ok.D ? 'OK' : (th ? 'ภาชนะเล็กไป' : 'too small'))}</td></tr>
      <tr><td>${th ? 'ความเร็วไอในภาชนะที่วาด / us' : 'Vapour velocity in the drawn vessel / us'}</td><td>${h.usDrawn.toFixed(3)} / ${s.us.toFixed(3)} m/s ${ok(h.ok.vel, h.ok.vel ? 'OK' : (th ? 'หยดติดไปกับไอ' : 'carry-over'))}</td></tr>
      <tr><td>${th ? 'ปริมาตรกัก · ความลึกในภาชนะ 1.25 m' : 'Hold-up volume · depth in a 1.25 m vessel'}</td><td>${s.Vhold.toFixed(3)} m³ · ${s.hL.toFixed(3)} m ${ok(h.ok.hL, h.ok.hL ? (th ? '≤ 0.3 m ที่เผื่อไว้' : '≤ the 0.3 m allowed') : (th ? 'เกิน 0.3 m ที่เผื่อไว้' : 'above the 0.3 m allowed'))}</td></tr></table>
      ${h.st.out ? `<div class="eq-warnline">${th ? 'ความดันอยู่นอกช่วง 15–300 psia ของตารางที่ใช้ ใช้ค่าที่ขอบตาราง' : 'Pressure outside the 15–300 psia rows used; the edge row is used'}</div>` : ''}
      ${P.demister ? `<div class="eq-warnline">${th ? 'เปิด demister pad: ไม่ใช่การออกแบบใน Ex 16.2 ภาพ 3D แสดง pad ในที่ที่เผื่อไว้' : 'Demister pad on: not the Ex 16.2 design; the 3D shows the pad in the space left for it'}</div>` : ''}
      <div class="eq-src">${th ? 'โมเดล 3D วาด D 1.25 m ตาม Ex 16.2 เสมอ ของเหลววาดที่ระดับออกแบบ 0.3 m วงแหวนสีแดงแสดงความลึกที่ปริมาตรกักต้องใช้' : 'The 3D model always draws the Ex 16.2 vessel, D 1.25 m; the liquid is drawn at the 0.3 m design level; the red ring marks the depth the hold-up volume needs'}</div>`;
    setLive(h, P.demister);
    api.setFlowRate(Math.max(0.3, P.steam / E.steam));
  }
  upd();
}
function checkTab(panel, api) {
  setLive(LIVE0, false); api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 16.2 (Towler & Sinnott 2022, p. 602) เกณฑ์ 0.5 % เพราะทุกค่ามาจากสูตร ไม่ได้ปรับค่าใดให้ผ่าน ข้อ S8–S10 เทียบตาราง Menon ที่ 4 bar กับค่าที่หนังสือใช้' : 'Values computed here against the Ex 16.2 answers (Towler & Sinnott 2022, p. 602). Tolerance 0.5 %, since every value comes from a formula; nothing was tuned to pass. S8–S10 compare the Menon table at 4 bar with the values the book uses.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  setLive(LIVE0, false); api.setFlowRate(1);
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${typeof r.range === 'string' ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

let cutBefore = null;
function onStep(api, i, st) {
  LIVE.drained = i >= 0 && i >= 1;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
function onFrame(api) { if (LIVE.group) LIVE.group.visible = !LIVE.drained && api.S.explode < 0.03; }
function onClose(api) { setLive(LIVE0, false); if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'vertical-separator', kicker: T('Equipment3D · ถังแยกก๊าซ–ของเหลวแนวตั้ง', 'Equipment3D · Vertical gas–liquid separator'),
  title: T('Vertical Gas–Liquid Separator', 'Vertical Gas–Liquid Separator'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.2 (ไอน้ำ 2000 kg/h + น้ำ 1000 kg/h ที่ 4 bar, D 1.25 m, ไม่มี demister, ของเหลวลึก 0.3 m) · ความสูงตามสัดส่วนใน Fig. 16.11', 'Teaching composite: sizes from Towler & Sinnott Ex 16.2 (steam 2000 kg/h + water 1000 kg/h at 4 bar, D 1.25 m, no demister, 0.3 m liquid depth) · heights from the Fig. 16.11 proportions'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–11 (เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม) และ 29 CFR 1910.146/.147 แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from the guidelines in Kister (1990) Sec. 10–11 (written for distillation columns; applied here by analogy) and 29 CFR 1910.146/.147, which do not give a numbered sequence; always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.02, onStep, onFrame,
  lotoAt: [[-0.95, TL1 + HD + 0.75, 0.15, 'piping'], [-(R + 0.75), YIN + 0.45, 0.15, 'piping'], [0.15, 0.95, R + 0.55, 'piping']], lotoScale: 3,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.8, 0.3, 1.0], viewDist: 1.05,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, liquid depth and the absence of a demister pad from Towler &amp; Sinnott Ex 16.2; heights arranged by the author from the minimum proportions of Fig. 16.11 (Ex 16.2 gives none), with space left for an optional pad that the Live tab can switch on. The down-turned inlet pipe follows Fig. 16.11; the impingement plate, vortex breaker, level instruments, nozzles, manhole, skirt, valves and blinds are visual. Kister’s guidance on inlets, outlets, instruments, manholes and column entry is written for distillation columns and is applied here by analogy; the steam-service cooling and temperature check follow the OSHA 1910.146 Appendix C example for steam-heated vessels.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.3–16.3.2, pp. 601–602; Ex 16.2, p. 602; Eqs 16.6–16.7; Fig. 16.11 (p. 601).',
    'Menon, E. S. (2005). <i>Piping calculations manual</i>. McGraw-Hill. Table 4.1(b), pp. 210–211.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. pp. 87, 90–91, 124, 138; Sec. 10.3, pp. 258–262; Sec. 10.9, p. 277; Sec. 11.4, pp. 292–293.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(5)–(6), p. 472; Appendix C, Example 2, p. 481. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
  ],
};
