// Shell & tube heat exchanger, TEMA AES (split-ring floating head), 1 shell pass / 4 tube passes — Equipment3D pilot 2
// Sizes from Towler & Sinnott (2022) Ex 19.3 final design; part numbers from TEMA (2019) Table N-2 / Figure N-2 (AES).
import * as M from './model.js';
import { mat, lathe, cylX, cylY, ringX, ringY, at, group, box, boltsX, dishX, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const TE = (p) => T('TEMA (2019), ' + p, 'TEMA (2019), ' + p);
const TS = (p) => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p);
const R = {
  tema: TE('Table N-2, Figure N-2 (AES), p. 1-3'),
  ex: TS('Ex 19.3, pp. 866–870'),
};

// ---------- dimensions (m) ----------
const E = M.EX;
const YS = 1.0;                    // axis height above floor (visual)
const Ri = E.Ds / 2;              // shell inside radius 0.298 (Ex 19.3)
const Ro = Ri + 0.0095;          // shell wall (visual)
const RF = 0.372;                 // flange outside radius (visual)
const RB = E.Db / 2;              // bundle radius 0.2685 (Ex 19.3)
const X0 = -0.05, X1 = 4.92;      // tube ends: stationary tubesheet face .. floating tubesheet face (≈ 5 m tubes)
const XCH = -0.30, XSI = 0.40, XSO = 4.40;   // channel nozzles, shell inlet, shell outlet (visual)

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), chan: mat(T3, 0x7f9cb5, 0.35, 0.5), cover: mat(T3, 0x6d8aa3, 0.35, 0.5),
    ts: mat(T3, 0xb9c2cc, 0.9, 0.3), tube: mat(T3, 0xd0d5db, 1, 0.28), baffle: mat(T3, 0xa9b3bf, 0.6, 0.4),
    rod: mat(T3, 0x9aa3ad, 0.8, 0.35), ring: mat(T3, 0xd9b45a, 0.9, 0.3), gasket: mat(T3, 0x2f2f2f, 0.0, 0.9),
    hole: mat(T3, 0x1f2328, 0.2, 0.7), saddle: mat(T3, 0x3b4048, 0.4, 0.6), pipe: mat(T3, 0x9ca3af, 0.6, 0.45),
    valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5), bolt: mat(T3, 0x1b1d22, 0.3, 0.6),
    plate: mat(T3, 0x7d8894, 0.6, 0.45),
  };
  return MAT;
}
const m = (T3, g, mt, p = [0, YS, 0]) => at(T3, g, mt, p);

// ---------- tube layout: 30° triangular pitch, 4 passes in quadrants (horizontal lane y = 0, vertical lane z = 0), 90 tubes per pass ----------
// pass 1 = upper-left (z < 0), 2 = upper-right, 3 = lower-right, 4 = lower-left
function layout() {
  const p = E.pt, dy = p * Math.sin(Math.PI / 3), rmax = RB - E.do / 2, q = [[], [], [], []];
  for (let j = -14; j <= 14; j++) { if (j === 0) continue; const y = j * dy, off = (j & 1) ? p / 2 : 0;
    for (let i = -14; i <= 14; i++) { const z = i * p + off; if (Math.hypot(y, z) > rmax || Math.abs(z) < 0.75 * p) continue;
      q[y > 0 ? (z < 0 ? 0 : 1) : (z > 0 ? 2 : 3)].push({ y, z }); } }
  const per = E.Nt / E.Np, tubes = [];
  q.forEach((list, b) => { list.sort((a, c) => Math.hypot(a.y, a.z) - Math.hypot(c.y, c.z)); list.slice(0, per).forEach(t => tubes.push({ ...t, b })); });
  return { tubes, counts: q.map(l => Math.min(l.length, per)) };
}
const LAY = layout();
const PASS_C = (() => { const s = [[0, 0], [0, 0], [0, 0], [0, 0]], n = [0, 0, 0, 0]; LAY.tubes.forEach(t => { s[t.b][0] += t.y; s[t.b][1] += t.z; n[t.b]++; }); return s.map((v, i) => [v[0] / n[i], v[1] / n[i]]); })();
const ZN = -0.15;                  // channel nozzles sit over passes 1 and 4 (author's arrangement)

// ---------- baffles: 25 % cut segmental, spacing lb = 140 mm, alternating window bottom/top ----------
const BAFFLES = (() => { const xs = []; for (let x = 0.52; x < XSO - 0.07; x += E.lb) xs.push(x); return xs; })();   // last baffle upstream of the shell outlet nozzle
function baffleGeo(T3, x, up, cut = E.cut / 100) {
  const r = Ri - 0.003, h = r - cut * E.Ds, u0 = Math.sqrt(r * r - h * h), a0 = Math.atan2(h, u0);
  const sh = new T3.Shape(); sh.moveTo(-u0, h); sh.lineTo(u0, h); sh.absarc(0, 0, r, a0, Math.PI - a0, true);
  const g = new T3.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false, curveSegments: 48 });
  g.rotateY(Math.PI / 2); if (!up) g.scale(1, -1, 1); g.translate(x, YS, 0); return g;
}
function chordBox(T3, y, x0, x1, r, t, mt, zc = 0, half = 0) { const w = 2 * Math.sqrt(Math.max(r * r - y * y, 0)); const ww = half ? w / 2 : w; return box(T3, x1 - x0, t, ww, mt, [(x0 + x1) / 2, YS + y, half ? half * w / 4 : zc]); }
function vPlate(T3, x0, x1, r, t, mt) { return box(T3, x1 - x0, 2 * r, t, mt, [(x0 + x1) / 2, YS, 0]); }
function holes(T3, x, mt) {   // tube holes on a tubesheet face (instanced dark discs)
  const g = new T3.CircleGeometry(E.di / 2, 10); g.rotateY(-Math.PI / 2);
  const im = new T3.InstancedMesh(g, mt, LAY.tubes.length), d = new T3.Object3D();
  LAY.tubes.forEach((t, i) => { d.position.set(x, YS + t.y, t.z); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); return im;
}
function nozzle(T3, x, top, r, len, mt, z = 0) {   // radial nozzle with flange (TEMA 5 / 12)
  const y0 = top ? YS + Ri - 0.01 : YS - Ri + 0.01, y1 = top ? YS + Ro + len : YS - Ro - len;
  const a = Math.min(y0, y1), b = Math.max(y0, y1);
  const ff = top ? [y1 - 0.03, y1] : [y1, y1 + 0.03];
  return group(T3, at(T3, ringY(T3, r - 0.008, r, a, b, 32), mt, [x, 0, z]), at(T3, ringY(T3, r - 0.008, r + 0.05, ff[0], ff[1], 32), mt, [x, 0, z]));
}
function valveStub(T3, x, top, r, M_, z = 0) {     // short pipe + gate valve (visual, for isolation steps)
  const s = top ? 1 : -1, y0 = top ? YS + Ro + 0.23 : YS - Ro - 0.23, y1 = y0 + s * 0.16, yv = y1 + s * 0.09;
  const out = [at(T3, cylY(T3, r, Math.min(y0, y1), Math.max(y0, y1), 24), M_.pipe, [x, 0, 0]),
    box(T3, r * 2.6, 0.17, r * 2.0, M_.valve, [x, yv, 0])];
  if (top) { out.push(at(T3, cylY(T3, r * 0.35, yv, yv + 0.26, 12), M_.valve, [x, 0, 0]));
    const w = new T3.TorusGeometry(0.075, 0.008, 8, 28); w.rotateX(Math.PI / 2); out.push(at(T3, w, M_.wheel, [x, yv + 0.27, 0])); }
  else { const w = new T3.TorusGeometry(0.075, 0.008, 8, 28); out.push(at(T3, w, M_.wheel, [x, yv, r * 2.0 + 0.09])); out.push(at(T3, cylY(T3, r * 0.3, 0, 0.12, 10).rotateX(Math.PI / 2), M_.valve, [x, yv, r + 0.05])); }
  out.push(at(T3, cylY(T3, r, Math.min(yv + s * 0.085, yv + s * 0.30), Math.max(yv + s * 0.085, yv + s * 0.30), 24), M_.pipe, [x, 0, 0]));
  if (z) out.forEach(o => { o.position.z += z; });
  return out;
}

// ---------- parts (TEMA Table N-2 numbers) ----------
const BUNDLE = ['stTS', 'tubes', 'baffles', 'tierods', 'impPlate', 'fhSupport', 'flTS'];
const parts = [
  { id: 'channelCover', tag: '4', name: T('ฝาปิด channel (Channel cover)', 'Channel cover'), explode: [-0.55, 0, 0],
    func: T('ฝาเรียบที่ยึดด้วยน็อตปิดปลาย channel ถอดฝานี้อย่างเดียวก็มองเห็นปลายท่อทุกเส้นที่ด้าน stationary เพื่อตรวจและทำความสะอาดภายในท่อ', 'Bolted flat cover on the end of the channel. Removing only this cover exposes every tube end at the stationary end for inspection and cleaning inside the tubes.'),
    funcRef: TE('Figure N-2 (AES), p. 1-3; E-4.1.2(1)(a), p. 4-5'),
    build(T3) { const M_ = mats(T3); return group(T3, m(T3, cylX(T3, RF, -0.640, -0.588, 64), M_.cover), boltsX(T3, -0.660, -0.640, RF - 0.03, 20, M_.bolt, 0.012, YS)); } },
  { id: 'gasketCC', tag: '', name: T('ปะเก็นฝาปิด channel', 'Channel-cover gasket'), noCut: false, explode: [-0.42, 0, 0],
    func: T('ปะเก็นระหว่างฝาปิดกับหน้าแปลน channel เมื่อถอดเครื่องควรประกอบกลับด้วยปะเก็นใหม่', 'Gasket between cover and channel flange; when the exchanger is dismantled it should be reassembled with new gaskets.'),
    funcRef: TE('E-4.5, p. 4-7'), build(T3) { return m(T3, ringX(T3, Ri, RF - 0.04, -0.588, -0.584), mats(T3).gasket); } },
  { id: 'channel', tag: '1, 3, 5, 31', name: T('Channel (stationary head) พร้อมหน้าแปลน หัวต่อ และแผ่นกั้น pass', 'Channel (stationary head) with flanges, nozzles and pass partitions'), explode: [-0.30, 0, 0],
    func: T('หัวด้าน stationary แบบ A รับน้ำมันดิบจากหัวต่อด้านบนแล้วส่งออกทางหัวต่อด้านล่าง แผ่นกั้น pass (31) แนวตั้งและแนวนอนแบ่งของไหลฝั่งท่อเป็น 4 pass จำนวน pass ที่เป็นเลขคู่ทำให้หัวต่อขาเข้าและขาออกอยู่ปลายเดียวกัน', 'Type A front head. Crude enters at the top nozzle and leaves at the bottom one; a vertical and a horizontal pass partition (31) split the tube-side flow into four passes; an even number of passes puts both nozzles at the same end.'),
    funcRef: T('TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 866', 'TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 866'),
    dimRef: T('ID 596 mm ตาม Ex 19.3; ความยาว channel ขนาดหน้าแปลน และหัวต่อเป็นสัดส่วนเชิงภาพ ทิศของแผ่นกั้น pass และตำแหน่งหัวต่อที่เยื้องอยู่เหนือ pass 1 และ 4 เป็นการจัดของผู้จัดทำ', 'ID 596 mm from Ex 19.3; channel length, flanges and nozzles are visual; the pass-partition orientation and the nozzle offset over passes 1 and 4 are the author’s arrangement'),
    build(T3) { const M_ = mats(T3); return group(T3,
      m(T3, ringX(T3, Ri, Ro, -0.584, -0.100), M_.chan), m(T3, ringX(T3, Ri, RF, -0.584, -0.534), M_.chan), m(T3, ringX(T3, Ri, RF, -0.100, -0.052), M_.chan),
      boltsX(T3, -0.534, -0.516, RF - 0.03, 20, M_.bolt, 0.012, YS), boltsX(T3, -0.118, -0.100, RF - 0.03, 20, M_.bolt, 0.012, YS),
      nozzle(T3, XCH, true, 0.084, 0.24, M_.chan, ZN), nozzle(T3, XCH, false, 0.084, 0.24, M_.chan, ZN),
      vPlate(T3, -0.584, -0.052, Ri - 0.002, 0.010, M_.plate), chordBox(T3, 0, -0.584, -0.052, Ri - 0.002, 0.010, M_.plate, 0, -1),
      box(T3, 0.06, 0.05, 0.02, M_.chan, [-0.33, YS + Ro + 0.02, 0.18])); } },
  { id: 'gasketCh', tag: '', name: T('ปะเก็นสองหน้าของ tubesheet', 'Gaskets on both faces of the stationary tubesheet'), explode: [-0.18, 0, 0],
    func: T('ปะเก็นระหว่าง channel กับ tubesheet และระหว่าง tubesheet กับหน้าแปลน shell', 'Gaskets between channel and tubesheet and between tubesheet and shell flange.'), funcRef: TE('E-4.5, p. 4-7'),
    build(T3) { const M_ = mats(T3); return group(T3, m(T3, ringX(T3, Ri, RF - 0.04, -0.052, -0.050), M_.gasket), m(T3, ringX(T3, Ri, RF - 0.04, 0.000, 0.002), M_.gasket)); } },
  { id: 'stTS', tag: '6', name: T('Tubesheet ด้านคงที่ (Stationary tubesheet)', 'Stationary tubesheet'), explode: [-0.06, 0, 0],
    func: T('แผ่นหนาที่ปลายท่อทุกเส้นยึดเข้าไป ขอบถูกหนีบระหว่างหน้าแปลน channel กับหน้าแปลน shell เป็นปลายที่ยึดของ bundle', 'Thick plate into which all tube ends are fixed; its rim is clamped between the channel flange and the shell flange, making it the fixed end of the bundle.'),
    funcRef: R.tema, dimRef: T('ความหนาเป็นสัดส่วนเชิงภาพ', 'Thickness is visual'),
    build(T3) { const M_ = mats(T3); return group(T3, m(T3, cylX(T3, RF - 0.02, -0.050, 0.000, 64), M_.ts), holes(T3, -0.0508, M_.hole), boltsX(T3, -0.050, 0.0, RF - 0.03, 20, M_.bolt, 0.004, YS)); } },
  { id: 'tubes', tag: '7', name: T('ท่อ 360 เส้น (Tubes)', 'Tubes (360)'), noCut: true, explode: [0, 0, 0],
    func: T('ท่อเหล็กกล้าคาร์บอน 360 เส้น OD 19.05 mm ID 14.83 mm ยาว 5 m จัดแบบสามเหลี่ยม pitch 23.81 mm แบ่ง 4 pass pass ละ 90 เส้น น้ำมันดิบไหลในท่อเพราะสกปรกกว่า น้ำมันก๊าดไหลด้าน shell', '360 carbon-steel tubes, 19.05 mm OD, 14.83 mm ID, 5 m long, triangular pitch 23.81 mm, in 4 passes of 90 tubes. The crude goes through the tubes because it is the dirtier fluid; the kerosene is on the shell side.'),
    funcRef: TS('Ex 19.3, pp. 866, 868'), dimRef: T('จำนวน ขนาด และ pitch ตาม Ex 19.3 การจัด 4 pass เป็น 4 ส่วน (quadrant) pass ละ 90 เส้น และช่องว่างของแผ่นกั้น pass เป็นการจัดของผู้จัดทำ', 'Number, size and pitch from Ex 19.3; the quadrant arrangement of the 4 passes (90 tubes each) and the partition lanes are the author’s arrangement'),
    build(T3) { const M_ = mats(T3); const g = cylX(T3, E.do / 2, X0, X1, 10, true); const im = new T3.InstancedMesh(g, M_.tube, LAY.tubes.length), d = new T3.Object3D();
      LAY.tubes.forEach((t, i) => { d.position.set(0, YS + t.y, t.z); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); return group(T3, im); } },
  { id: 'baffles', tag: '28', name: T('แผ่นกั้นขวาง (Transverse baffles)', 'Transverse baffles'), noCut: true, explode: [0, 0.55, 0],
    func: T('แผ่น baffle แบบ segmental ตัด 25 % ห่างกัน 140 mm บังคับให้น้ำมันก๊าดไหลตัดขวางท่อเพื่อเพิ่มค่าการถ่ายเทความร้อน และรองรับท่อไม่ให้สั่น', 'Segmental baffles with a 25 % cut at 140 mm spacing: they make the kerosene cross the tubes, raising the heat transfer coefficient, and they support the tubes.'),
    funcRef: TS('Ex 19.3, pp. 868, 870; p. 841'), dimRef: T('การตัด 25 % และระยะ 140 mm ตาม Ex 19.3 จำนวนแผ่นและระยะช่วงหัวท้ายเป็นเชิงภาพ (Eq. 19.26 ใช้ L/lb = 35.7) และไม่ได้วาดรูท่อในแผ่น', 'Cut and spacing from Ex 19.3; the number of baffles and the end spaces are visual (Eq. 19.26 uses L/lb = 35.7); tube holes in the baffles are not drawn'),
    build(T3) { return m(T3, mergeGeometries(BAFFLES.map((x, k) => baffleGeo(T3, x, k % 2 === 1))), mats(T3).baffle, [0, 0, 0]); } },
  { id: 'tierods', tag: '27', name: T('Tie rod และ spacer', 'Tie rods and spacers'), noCut: true, explode: [0, -0.45, 0],
    func: T('baffle และแผ่นรองรับถูกยึดเข้าด้วยกันด้วย tie rod และ spacer จำนวนแท่งขึ้นกับขนาด shell', 'The baffles and support plates are held together by tie rods and spacers; the number of rods depends on the shell diameter.'), funcRef: T('TEMA (2019), Figure N-2, p. 1-3; Towler & Sinnott (2022), p. 839', 'TEMA (2019), Figure N-2, p. 1-3; Towler & Sinnott (2022), p. 839'), dimRef: T('จำนวน 4 แท่งและตำแหน่งเป็นเชิงภาพ', 'Four rods and their positions are visual'),
    build(T3) { const M_ = mats(T3), gs = []; [0.55, 2.6, 3.7, 5.75].forEach(a => { const y = (RB + 0.008) * Math.sin(a), z = (RB + 0.008) * Math.cos(a);
      const g = cylX(T3, 0.008, 0.0, 4.66, 10); g.translate(0, YS + y, z); gs.push(g); const s = cylX(T3, 0.013, 0.0, 4.66, 10); s.translate(0, YS + y, z); gs.push(s); });
      return m(T3, mergeGeometries(gs), M_.rod, [0, 0, 0]); } },
  { id: 'impPlate', tag: '29', name: T('แผ่นกันกระแทก (Impingement plate)', 'Impingement plate'), explode: [0, 0.9, 0],
    func: T('แผ่นใต้หัวต่อขาเข้าด้าน shell ป้องกัน bundle จากของไหลที่พุ่งเข้ามา (TEMA กำหนดให้มี ยกเว้นเมื่อ ρV² ที่หัวต่อไม่เกินเกณฑ์)', 'Plate under the shell inlet nozzle that protects the tube bundle against the impinging inlet fluid (required by TEMA unless ρV² in the nozzle is within its limits).'), funcRef: T('TEMA (2019), Figure N-2, p. 1-3; RCB-4.6.1, p. 5.4-6', 'TEMA (2019), Figure N-2, p. 1-3; RCB-4.6.1, p. 5.4-6'), noShadow: true,
    build(T3) { return box(T3, 0.20, 0.008, 0.20, mats(T3).plate, [XSI, YS + RB + 0.012, 0]); } },
  { id: 'fhSupport', tag: '40', name: T('แผ่นรองรับ floating head (Floating head support)', 'Floating head support'), noCut: true, explode: [0, 0.4, 0],
    func: T('แผ่นรองรับใกล้ปลาย floating (ชื่อตาม TEMA) แผ่นรองรับทำหน้าที่ประคองท่อ', 'Support plate near the floating end (TEMA name); support plates hold up the tubes.'), funcRef: T('TEMA (2019), Table N-2, p. 1-3; Towler & Sinnott (2022), p. 839', 'TEMA (2019), Table N-2, p. 1-3; Towler & Sinnott (2022), p. 839'),
    build(T3) { return m(T3, cylX(T3, Ri - 0.004, 4.62, 4.63, 64), mats(T3).baffle); } },
  { id: 'flTS', tag: '15', name: T('Tubesheet ด้านลอยตัว (Floating tubesheet)', 'Floating tubesheet'), explode: [0.25, 0, 0],
    func: T('Tubesheet ปลายอีกด้านที่ไม่ถูกยึดกับ shell จึงเลื่อนได้เมื่อท่อกับ shell ขยายตัวไม่เท่ากัน', 'The other tubesheet; it is not fixed to the shell, so it can move when the tubes and shell expand by different amounts.'),
    funcRef: T('TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 832', 'TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 832'),
    build(T3) { const M_ = mats(T3); return group(T3, m(T3, cylX(T3, RB + 0.016, X1 - 0.045, X1, 64), M_.ts), holes(T3, X1 + 0.0008, M_.hole)); } },
  { id: 'splitRing', tag: '18', name: T('แหวนรองแบบผ่า (Floating head backing device, split ring)', 'Floating head backing device (split ring)'), explode: [0.15, -0.45, 0],
    func: T('แหวนผ่าครึ่งที่อยู่หลัง floating tubesheet น็อตร้อยผ่านแหวนนี้ไปยึดฝา floating head ทำให้ช่องว่างระหว่าง bundle กับ shell แคบกว่าแบบ pull-through', 'Two-piece ring behind the floating tubesheet; the bolts pass through it into the floating-head cover flange. It allows a smaller bundle-to-shell clearance than the pull-through design.'),
    funcRef: T('TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 832', 'TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 832'),
    build(T3) { const M_ = mats(T3);
      const half = (t0) => { const sh = new T3.Shape(); sh.absarc(0, 0, Ri - 0.008, t0, t0 + Math.PI - 0.03, false); sh.absarc(0, 0, RB - 0.010, t0 + Math.PI - 0.03, t0, true);
        const x = new T3.ExtrudeGeometry(sh, { depth: 0.040, bevelEnabled: false, curveSegments: 40 }); x.rotateY(Math.PI / 2); x.translate(X1 - 0.090, YS, 0); return x; };
      return group(T3, at(T3, half(0.015), M_.ring), at(T3, half(Math.PI + 0.015), M_.ring)); } },
  { id: 'fhCover', tag: '16, 17', name: T('ฝา floating head และหน้าแปลน (Floating head cover)', 'Floating head cover and flange'), explode: [0.55, 0, 0],
    func: T('ฝาโค้งที่ปิดปลายด้านลอยตัว ของไหลฝั่งท่อกลับทิศ (flow reversal) ในฝานี้ แผ่นกั้น pass กลางฝาแยกการเลี้ยว 1→2 กับ 3→4', 'Dished cover on the floating end; the tube-side flow reverses inside it. A central pass partition separates the 1→2 turn from the 3→4 turn.'),
    funcRef: T('TEMA (2019), Table N-2, Figure N-2, p. 1-3; Towler & Sinnott (2022), p. 851 (flow reversals in the headers)', 'TEMA (2019), Table N-2, Figure N-2, p. 1-3; Towler & Sinnott (2022), p. 851 (flow reversals in the headers)'), dimRef: T('รูปทรงเป็นสัดส่วนเชิงภาพ ทิศของแผ่นกั้น pass เป็นการจัดของผู้จัดทำ', 'Shape is visual; the pass-partition orientation is the author’s arrangement'),
    build(T3) { const M_ = mats(T3); const r = RB + 0.016; return group(T3,
      m(T3, ringX(T3, r - 0.045, Ri - 0.008, X1 + 0.004, X1 + 0.044), M_.cover), m(T3, dishX(T3, r, X1 + 0.044, 0.16, +1, 0.01), M_.cover, [0, YS, 0]),
      boltsX(T3, X1 + 0.044, X1 + 0.058, Ri - 0.024, 16, M_.bolt, 0.008, YS), chordBox(T3, 0, X1 + 0.004, X1 + 0.15, r - 0.02, 0.008, M_.plate)); } },
  { id: 'gasketFH', tag: '', name: T('ปะเก็น floating head', 'Floating-head gasket'), explode: [0.38, 0, 0],
    func: T('ปะเก็นระหว่าง floating tubesheet กับฝา floating head แบบ floating head ภายในมีความเสี่ยงรั่วที่หน้าแปลนภายในเสมอ', 'Gasket between the floating tubesheet and its cover; internal floating-head designs always carry a danger of leakage at these internal flanges.'),
    funcRef: TS('p. 832'), build(T3) { return m(T3, ringX(T3, RB - 0.02, RB + 0.012, X1, X1 + 0.004), mats(T3).gasket); } },
  { id: 'shell', tag: '8, 10, 11, 12', name: T('Shell พร้อมหน้าแปลนและหัวต่อ', 'Shell with flanges and nozzles'), explode: [0, 0, 0],
    func: T('เปลือกทรงกระบอก ID 596 mm น้ำมันก๊าดเข้าทางหัวต่อด้านบนใกล้ปลาย stationary ไหลวนผ่าน baffle แล้วออกทางหัวต่อด้านล่างใกล้ปลายอีกด้าน', 'Cylindrical shell, 596 mm ID. Kerosene enters at the top nozzle near the stationary end, zig-zags across the baffles and leaves at the bottom nozzle near the far end.'),
    funcRef: T('TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 870', 'TEMA (2019), Table N-2, Figure N-2 (AES), p. 1-3; Towler & Sinnott (2022), p. 870'),
    dimRef: T('ID ตาม Ex 19.3 ความหนาผนังและหัวต่อเป็นสัดส่วนเชิงภาพ', 'ID from Ex 19.3; wall thickness and nozzles are visual'),
    build(T3) { const M_ = mats(T3); return group(T3,
      m(T3, ringX(T3, Ri, Ro, 0.002, 4.80), M_.shell), m(T3, ringX(T3, Ri, RF, 0.002, 0.052), M_.shell), m(T3, ringX(T3, Ri, RF, 4.75, 4.80), M_.shell),
      boltsX(T3, 0.052, 0.070, RF - 0.03, 20, M_.bolt, 0.012, YS), boltsX(T3, 4.732, 4.75, RF - 0.03, 20, M_.bolt, 0.012, YS),
      nozzle(T3, XSI, true, 0.057, 0.20, M_.shell), nozzle(T3, XSO, false, 0.057, 0.20, M_.shell)); } },
  { id: 'saddles', tag: '35', name: T('ฐานรองรับ (Support saddles)', 'Support saddles'), explode: [0, -0.15, 0],
    func: T('ฐานรองรับ shell สองชุด ควรคลายน็อตยึดฐานที่ปลายหนึ่งเพื่อให้ shell ขยายตัวได้ (มีรูยาวไว้)', 'Two saddles carry the shell; the foundation bolts at one end should be loosened so the shell can expand (slotted holes are provided).'),
    funcRef: TE('Figure N-2, p. 1-3; E-2.1.3, p. 4-1'),
    build(T3) { const M_ = mats(T3), out = [];
      [0.95, 3.95].forEach(x => { const c = new T3.CylinderGeometry(Ro + 0.012, Ro + 0.012, 0.22, 24, 1, true, Math.PI / 2 - 1.05, 2.1); c.rotateZ(-Math.PI / 2);
        out.push(at(T3, c, M_.saddle, [x, YS, 0]), box(T3, 0.22, 0.03, 0.66, M_.saddle, [x, 0.015, 0]), box(T3, 0.02, YS - Ro - 0.05, 0.56, M_.saddle, [x, (YS - Ro) / 2 + 0.01, 0]),
          box(T3, 0.20, YS - Ro - 0.05, 0.02, M_.saddle, [x, (YS - Ro) / 2 + 0.01, 0.27]), box(T3, 0.20, YS - Ro - 0.05, 0.02, M_.saddle, [x, (YS - Ro) / 2 + 0.01, -0.27])); });
      return group(T3, out); } },
  { id: 'gasketSC', tag: '', name: T('ปะเก็นฝา shell', 'Shell-cover gasket'), explode: [0.45, 0, 0],
    func: T('ปะเก็นระหว่างหน้าแปลนท้าย shell (11) กับหน้าแปลนฝา shell (13)', 'Gasket between the rear shell flange (11) and the shell cover flange (13).'), funcRef: TE('E-4.5, p. 4-7'),
    build(T3) { return m(T3, ringX(T3, Ri, RF - 0.04, 4.80, 4.804), mats(T3).gasket); } },
  { id: 'shellCover', tag: '9, 13, 32, 33, 36', name: T('ฝา shell พร้อม vent และ drain', 'Shell cover with vent and drain'), explode: [0.95, 0, 0],
    func: T('ฝาด้านท้ายที่ครอบชุด floating head ไว้ มีจุด vent (32) ด้านบนและ drain (33) ด้านล่าง ต้องถอดฝานี้ก่อนจึงเข้าถึงฝา floating head ได้', 'Rear cover that encloses the floating head; vent (32) on top and drain (33) at the bottom. It has to come off before the floating-head cover can be reached.'),
    funcRef: TE('Table N-2, Figure N-2 (AES), p. 1-3; E-4.1.2(2)(c), p. 4-5'),
    build(T3) { const M_ = mats(T3); return group(T3,
      m(T3, ringX(T3, Ri, RF, 4.804, 4.854), M_.cover), m(T3, ringX(T3, Ri, Ro, 4.854, 5.28), M_.cover), m(T3, dishX(T3, Ro, 5.28, 0.17, +1, 0.0095), M_.cover, [0, YS, 0]),
      at(T3, ringY(T3, 0.012, 0.022, YS + Ri, YS + Ro + 0.07, 16), M_.cover, [5.10, 0, 0]), at(T3, ringY(T3, 0.012, 0.022, YS - Ro - 0.07, YS - Ri, 16), M_.cover, [5.10, 0, 0]),
      box(T3, 0.08, 0.06, 0.02, M_.cover, [4.98, YS + Ro + 0.025, 0])); } },
  { id: 'pipingCh', tag: '', name: T('ท่อต่อและวาล์วตัดแยกฝั่งท่อ (channel)', 'Tube-side pipes and isolation valves (channel)'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อเข้าออกของน้ำมันดิบที่หัวต่อ channel พร้อมวาล์ว ใช้ตัดแยกพลังงาน (ความดัน ความร้อน) ก่อนเปิดเครื่อง', 'Crude inlet and outlet pipes at the channel nozzles, with valves used to isolate pressure and heat energy before the exchanger is opened.'),
    funcRef: T('29 CFR 1910.147(d)(3)–(4), p. 493', '29 CFR 1910.147(d)(3)–(4), p. 493'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3); return group(T3, valveStub(T3, XCH, true, 0.08, M_, ZN), valveStub(T3, XCH, false, 0.08, M_, ZN)); } },
  { id: 'pipingSh', tag: '', name: T('ท่อต่อและวาล์วตัดแยกฝั่ง shell', 'Shell-side pipes and isolation valves'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อเข้าออกของน้ำมันก๊าดที่หัวต่อ shell พร้อมวาล์วตัดแยก', 'Kerosene inlet and outlet pipes at the shell nozzles, with isolation valves.'),
    funcRef: T('29 CFR 1910.147(d)(3)–(4), p. 493', '29 CFR 1910.147(d)(3)–(4), p. 493'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3); return group(T3, valveStub(T3, XSI, true, 0.055, M_), valveStub(T3, XSO, false, 0.055, M_)); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const out = [], c = PASS_C, xr = X1 + 0.10, xl = -0.17, xt = X1 - 0.30;
  [[-0.05, -0.05], [0.05, 0.04], [0, 0], [-0.04, 0.06], [0.06, -0.04]].forEach(([dy, dz]) => {   // tube side (crude), passes 1→4 in quadrants
    const P = k => [c[k][0] + dy, c[k][1] + dz];
    const [y1, z1] = P(0), [y2, z2] = P(1), [y3, z3] = P(2), [y4, z4] = P(3);
    out.push({ color: 0x7c3f12, n: 26, pts: [[XCH, YS + Ro + 0.42, ZN], [XCH, YS + Ri - 0.05, ZN], [xl, YS + y1, z1], [xt, YS + y1, z1], [xr, YS + y1 * 0.8, z1 * 0.6],
      [xr, YS + y2 * 0.8, z2 * 0.6], [xt, YS + y2, z2], [0.2, YS + y2, z2], [xl, YS + y2 * 0.4, z2], [xl, YS + y3 * 0.4, z3], [0.2, YS + y3, z3], [xt, YS + y3, z3],
      [xr, YS + y3 * 0.8, z3 * 0.6], [xr, YS + y4 * 0.8, z4 * 0.6], [xt, YS + y4, z4], [xl, YS + y4, z4], [XCH, YS - Ri + 0.05, ZN], [XCH, YS - Ro - 0.42, ZN]] }); });
  [-0.12, 0.0, 0.12].forEach(z => {                       // shell side (kerosene), zig-zag across the baffles
    const pts = [[XSI, YS + Ro + 0.35, z * 0.3], [XSI, YS + 0.12, z]];
    BAFFLES.forEach((x, k) => { const win = k % 2 === 0 ? -1 : 1; pts.push([x - E.lb / 2, YS - win * 0.05, z], [x, YS + win * 0.22, z]); });
    pts.push([XSO, YS - 0.20, z], [XSO, YS - Ro - 0.35, z * 0.3]); out.push({ color: 0xf59e0b, n: 60, pts });
  });
  return out;
}

// ---------- field work (TEMA Section 4 + OSHA 29 CFR 1910.147) ----------
const fieldSteps = [
  { loto: true, highlight: ['pipingCh', 'pipingSh'], title: T('1. หยุดเครื่องตามลำดับ', '1. Shut down in sequence'),
    text: T('ค่อย ๆ หยุดของไหลร้อน (น้ำมันก๊าดด้าน shell) ก่อน แล้วจึงหยุดของไหลเย็น (น้ำมันดิบในท่อ) ถ้าต้องหยุดของไหลเย็น ต้องหยุดของไหลร้อนด้วย', 'Gradually stop the hot medium (kerosene, shell side) first, then the cold medium (crude, tubes). If the cold medium has to be stopped, stop the hot medium too.'),
    ref: TE('E-3.2.2, p. 4-2') },
  { loto: true, highlight: ['pipingCh', 'pipingSh'], title: T('2. ตัดแยก ล็อกและติดป้ายวาล์ว (LOTO)', '2. Isolate, lock and tag the valves (LOTO)'),
    text: T('แจ้งผู้เกี่ยวข้อง ปิดวาล์วทั้ง 4 จุดที่หัวต่อ shell และ channel แล้วคล้องกุญแจและติดป้าย', 'Notify affected people, close the valves at all four shell and channel nozzles, then lock and tag them.'),
    ref: T('29 CFR 1910.147(c)(9), (d)(3)–(4), p. 493', '29 CFR 1910.147(c)(9), (d)(3)–(4), p. 493') },
  { loto: true, highlight: ['shellCover', 'channel'], title: T('3. ลดความดัน ระบาย ไล่ไอ และไล่สารอันตราย', '3. Depressurize, vent, drain and purge'),
    text: T('ก่อนถอดต้องแน่ใจว่าลดความดันแล้ว ระบายอากาศ (vent) ระบายของเหลวออก (drain) และทำให้เป็นกลางหรือไล่สารอันตรายออกแล้ว', 'Before disassembly, make sure the unit has been depressurized, vented and drained, and neutralized and/or purged of hazardous material.'),
    ref: T('TEMA (2019), E-4.1.2, p. 4-5; 29 CFR 1910.147(d)(5), p. 493', 'TEMA (2019), E-4.1.2, p. 4-5; 29 CFR 1910.147(d)(5), p. 493') },
  { loto: true, highlight: ['pipingCh', 'pipingSh'], title: T('4. ยืนยันการตัดแยก', '4. Verify the isolation'),
    text: T('ก่อนเริ่มงาน ยืนยันว่าตัดแยกและปล่อยพลังงานสะสมหมดแล้ว (ตัวอย่างของผู้จัดทำ: ไม่มีความดันที่ vent)', 'Before work starts, verify that the unit is isolated and de-energized (author’s example: no pressure at the vent).'),
    ref: T('29 CFR 1910.147(d)(6), p. 494', '29 CFR 1910.147(d)(6), p. 494') },
  { loto: true, moves: [{ parts: ['shellCover', 'gasketSC'], by: [1.25, 0, 0] }], title: T('5. ถอดฝา shell', '5. Remove the shell cover'),
    text: T('สำหรับหัวท้ายแบบ S ให้ถอดฝา shell ออกก่อน จึงเข้าถึงฝา floating head ได้', 'For a type S rear head, remove the shell cover first; this exposes the floating-head cover.'),
    ref: TE('E-4.1.2(2)(c), p. 4-5') },
  { loto: true, moves: [{ parts: ['fhCover', 'gasketFH'], by: [0.80, 0, 0] }, { parts: ['splitRing'], by: [0.35, -0.55, 0] }], title: T('6. ถอดฝา floating head และแหวนผ่า', '6. Remove the floating-head cover and split ring'),
    text: T('ถอดฝา floating head (TEMA ระบุ) แล้วถอดแหวนผ่าสองชิ้นออกจากหลัง floating tubesheet เพื่อให้ tubesheet ผ่านช่องใน shell ได้ตอนดึง bundle (ขั้นแหวนผ่าเป็นการอ่านแบบของผู้จัดทำ)', 'Remove the floating-head cover (TEMA) and then the two halves of the split ring from behind the floating tubesheet, so the tubesheet can pass through the shell when the bundle is pulled. (The split-ring step is the author’s reading of the drawing.)'),
    ref: T('TEMA (2019), E-4.1.2(2)(c), p. 4-5; Figure N-2, p. 1-3; Towler & Sinnott (2022), p. 832', 'TEMA (2019), E-4.1.2(2)(c), p. 4-5; Figure N-2, p. 1-3; Towler & Sinnott (2022), p. 832') },
  { loto: true, moves: [{ parts: ['channelCover', 'gasketCC'], by: [-0.85, 0, -0.9] }], title: T('7. ถอดฝา channel', '7. Remove the channel cover'),
    text: T('หัวด้านหน้าแบบ A ถอดเฉพาะฝา ตอนนี้เห็นปลายท่อทั้งสองด้าน ตรวจและทำความสะอาดในท่อได้โดยไม่ต้องดึง bundle', 'For a type A front head, remove the cover only. Both ends of every tube are now open, so the inside of the tubes can be inspected and cleaned without pulling the bundle.'),
    ref: TE('E-4.1.2(1)(a), p. 4-5') },
  { loto: true, highlight: ['stTS', 'flTS'], title: T('8. หาท่อรั่วด้วยการอัดน้ำ', '8. Locate tube leaks by hydrostatic test'),
    text: T('ยึด test ring เข้ากับหน้าแปลนท้าย shell โดยมีปะเก็นและ packing รอบ floating tubesheet แล้วอัดน้ำด้าน shell น้ำที่ไหลออกตรงไหนคือท่อหรือรอยต่อท่อกับ tubesheet ที่เสีย อุณหภูมิโลหะต้องสูงกว่า 16 °C', 'Bolt a test ring to the rear shell flange, with gasket and packing around the floating tubesheet, and apply hydraulic pressure in the shell. Water escaping shows a defective tube or tube-to-tubesheet joint. Metal temperature should be above 16 °C.'),
    ref: TE('E-4.1.3(3)–(4), p. 4-5; Figure E-4.1.3-2, p. 4-6') },
  { loto: true, moves: [{ parts: ['pipingCh'], by: [0, 0, -0.85] }, { parts: ['channel'], by: [-0.75, 0, 1.25] }, { parts: ['gasketCh'], by: [-0.55, 0, 0.75] }], title: T('9. ปลดท่อฝั่งท่อและถอด channel', '9. Disconnect the tube-side piping and remove the channel'),
    text: T('ปลดท่อที่หัวต่อ channel แล้วถอด channel เพราะขอบ tubesheet ด้านคงที่ถูกหนีบระหว่างหน้าแปลน channel กับหน้าแปลน shell จึงต้องถอด channel ออกก่อนดึง bundle (ขั้นนี้ผู้จัดทำอ่านจากแบบ) TEMA ให้เผื่อที่ว่างด้าน stationary ไว้สำหรับดึง bundle', 'Disconnect the piping at the channel nozzles and remove the channel: the stationary tubesheet rim is clamped between the channel flange and the shell flange, so the channel must come off before the bundle is pulled (author’s reading of the drawing). TEMA asks for clearance at the stationary-head end for bundle removal.'),
    ref: T('TEMA (2019), Figure N-2, p. 1-3; E-2.1.1, p. 4-1', 'TEMA (2019), Figure N-2, p. 1-3; E-2.1.1, p. 4-1') },
  { loto: true, moves: [{ parts: BUNDLE, by: [-5.55, 0.10, 0] }], title: T('10. ดึง bundle ออกทางปลาย stationary', '10. Pull the bundle out from the stationary end'),
    text: T('ยึดเครื่องดึงกับ eyebolt ที่ขันเข้า tubesheet (ถ้าไม่มีรูเกลียว ใช้แท่งเหล็กหรือสลิงร้อยผ่านท่อยึดกับแผ่นรับแรง) รองรับ bundle ที่ baffle แผ่นรองรับ หรือ tubesheet ไม่ให้ท่อเสียหาย และปกป้องผิวสัมผัสปะเก็น', 'Attach the pulling device to eyebolts screwed into the tubesheet (or rods/cables through tubes with bearing plates if there are no tapped holes). Support the bundle on the baffles, supports or tubesheets so the tubes are not damaged, and protect the gasket faces.'),
    ref: TE('E-4.2, p. 4-6') },
  { loto: true, highlight: ['tubes', 'baffles'], title: T('11. ทำความสะอาด bundle', '11. Clean the bundle'),
    text: T('เมื่อ bundle อยู่นอก shell ให้เลือกวิธีตามชนิดคราบ เช่น ฉีดน้ำแรงดันสูง หรือแปรงและเครื่องขูดสำหรับตะกรันแข็ง (คราบนิ่มบางชนิดล้างได้ตั้งแต่ก่อนถอด โดยหมุนเวียนน้ำมันล้างร้อนผ่านท่อหรือ shell) ห้ามเป่าไอน้ำเข้าท่อทีละเส้น เพราะท่อร้อนแล้วขยายตัวจนรอยต่อกับ tubesheet หลวม', 'With the bundle out, choose the method for the deposit: high-pressure water jet, or brushes and scrapers for hard scale (soft deposits can often be removed earlier, in place, by circulating hot wash oil through the tubes or shell). Do not blow steam through individual tubes: the tube heats up and can loosen the tube-to-tubesheet joint.'),
    ref: TE('E-4.3.1–E-4.3.2, pp. 4-6–4-7') },
  { loto: true, reset: true, highlight: ['gasketCC', 'gasketCh', 'gasketFH', 'gasketSC'], title: T('12. ประกอบกลับด้วยปะเก็นใหม่', '12. Reassemble with new gaskets'),
    text: T('ประกอบกลับด้วยปะเก็นใหม่ทุกจุด ขันน็อตแบบไขว้อย่างน้อย 3 รอบ แล้ววนรอบจนน็อตไม่หมุน', 'Reassemble with new gaskets at every joint; tighten bolts in a cross pattern in at least three increments, then a circular pass until no nut turns.'),
    ref: TE('E-4.5, p. 4-7; E-3.2.5.5–E-3.2.5.6, p. 4-3') },
  { lotoOff: true, highlight: ['pipingCh', 'pipingSh'], title: T('13. ปลด LOTO แล้วเดินเครื่อง', '13. Release the lockout/tagout and start up'),
    text: T('ตรวจว่าเก็บเครื่องมือออกและชิ้นส่วนครบ ให้ทุกคนออกจากจุดอันตราย ผู้ที่ติดอุปกรณ์เป็นผู้ปลดกุญแจและป้ายเอง แล้วแจ้งผู้เกี่ยวข้องว่าปลดแล้วก่อนเดินเครื่อง เมื่อเดินเครื่อง ให้ของไหลเย็นไหลก่อนแล้วค่อยเปิดของไหลร้อน และเปิด vent จนไล่อากาศหมด',
      'Check that tools are removed and the components are intact, and that everyone is clear; each lock or tag is removed by the person who applied it, and the affected people are then told, before start-up. At start-up, establish the cold medium first, then introduce the hot medium gradually, with vents open until all air is purged.'),
    ref: T('29 CFR 1910.147(e)(1)–(3), p. 494; TEMA (2019), E-3.2.1, p. 4-2', '29 CFR 1910.147(e)(1)–(3), p. 494; TEMA (2019), E-3.2.1, p. 4-2') },
];

// ---------- faults ----------
const faults = [
  { id: 'foul', parts: ['tubes', 'baffles'], title: T('Fouling (คราบสะสม)', 'Fouling'),
    symptom: T('ความดันตกเพิ่มขึ้นชัดเจนและ/หรือภาระความร้อนลดลง', 'A marked increase in pressure drop and/or a reduction in performance.'),
    cause: T('คราบหรือตะกรันบางๆ บนท่อลดประสิทธิภาพลงมาก ต้องตรวจก่อนว่าไม่ใช่อากาศหรือไอค้าง (air/vapour binding)', 'Even a light sludge or scale coating greatly reduces efficiency; check first that the cause is not air or vapour binding.'),
    remedy: T('ล้างตามรอบ อย่าเว้นนาน เพราะยิ่งคราบหนายิ่งล้างยาก (ลองปรับ fouling ในแท็บสมรรถนะเพื่อดูอุณหภูมิขาออก)', 'Clean periodically and not too late, since cleaning gets harder as the deposit thickens (try the fouling slider in the performance tab).'),
    ref: TE('E-1.1(1), p. 4-1; E-4.1.1, p. 4-4; E-4.3, p. 4-6') },
  { id: 'leak', parts: ['tubes', 'stTS', 'flTS', 'gasketFH'], title: T('ท่อรั่ว / รอยต่อท่อรั่ว', 'Tube or tube-joint leak'),
    symptom: T('ตอนอัดน้ำทดสอบด้าน shell น้ำไหลออกที่ปลายท่อหรือรอยต่อท่อกับ tubesheet', 'At a shell-side hydrostatic test, water escapes at a tube end or tube-to-tubesheet joint.'),
    cause: T('ท่อทะลุหรือแตก รอยต่อท่อหลวม ท่อที่ตันจากคราบอาจทำให้เกิด thermal strain จนรอยต่อรั่ว', 'Perforated or split tubes, or leaking joints; tubes fully blocked by fouling can cause severe thermal strains and leaking tube joints.'),
    remedy: T('ขยายท่อ (tube expanding) เพื่อกระชับรอยต่อ ถ้าซ่อมไม่ได้ให้อุดท่อ (plug) แต่อุดมากไปจะลดสมรรถนะและเพิ่มความดันตก', 'Re-expand the leaking joint; if a tube cannot be repaired, plug it — but too many plugs reduce performance and raise pressure drop.'),
    ref: TE('E-4.1, p. 4-4; E-4.1.3, p. 4-5; E-4.4, E-4.8, p. 4-7') },
  { id: 'vib', parts: ['tubes', 'baffles'], title: T('ท่อสั่น', 'Tube vibration'),
    symptom: T('ท่อเสียหายจากการกระแทกกันเองหรือสึกตรงจุดที่ท่อลอดผ่าน baffle', 'Tube failure by tube-to-tube impact or wear where the tubes pass through the baffles.'),
    cause: T('vortex shedding และ turbulent buffeting ของไหลฝั่ง shell เมื่อเกินความเร็ววิกฤต หรือความถี่เข้าใกล้ความถี่ธรรมชาติของช่วงท่อที่ไม่มีที่รองรับ', 'Vortex shedding and turbulent buffeting of the shell-side flow above a critical velocity, or excitation close to the natural frequency of the unsupported tube span.'),
    remedy: T('ใช้ระยะรองรับตามมาตรฐาน และวิเคราะห์การสั่นสำหรับเครื่องใหญ่ที่ความเร็วด้าน shell สูง', 'Follow the support spacing in the standards, and analyse large exchangers with high shell-side velocities for vibration.'),
    ref: TS('p. 841') },
  { id: 'bypass', parts: ['baffles', 'shell', 'tubes'], title: T('ของไหลไหลอ้อม (bypass) ด้าน shell', 'Shell-side bypass and leakage'),
    symptom: T('ค่าการถ่ายเทความร้อนด้าน shell ต่ำกว่าที่ออกแบบ', 'Shell-side heat transfer lower than designed.'),
    cause: T('ของไหลไหลอ้อมช่องระหว่าง bundle กับ shell (stream C) ขอบ baffle กับ shell (E) และช่องแผ่นกั้น pass (F) จึงไม่ผ่านท่อ ช่องว่างที่กว้างขึ้นเพราะการกัดกร่อนก็ทำให้สมรรถนะตก', 'Fluid bypasses the tubes through the bundle-to-shell gap (stream C), the baffle-to-shell gap (E) and the pass-partition lane (F); clearances widened by corrosion also cause performance failures.'),
    remedy: T('ใช้ sealing strip ปิดช่อง bundle–shell และ dummy tube ปิดช่องแผ่นกั้น pass', 'Fit sealing strips across the bundle-to-shell gap and dummy tubes in the pass-partition lane.'),
    ref: T('Towler & Sinnott (2022), p. 853; TEMA (2019), E-1.1(5), p. 4-1', 'Towler & Sinnott (2022), p. 853; TEMA (2019), E-1.1(5), p. 4-1') },
];

// ---------- quiz ----------
const why = (th, en) => T(th, en);
const quiz = [
  { part: 'channelCover', distractors: ['shellCover', 'fhCover', 'stTS'], why: why('ฝาปิดปลาย channel (TEMA 4) ถอดแล้วเห็นปลายท่อด้านคงที่', 'Channel cover (TEMA 4); removing it exposes the stationary-end tube ends.') },
  { part: 'stTS', distractors: ['flTS', 'channelCover', 'baffles'], why: why('tubesheet ที่ถูกหนีบระหว่างหน้าแปลน channel กับ shell (TEMA 6)', 'Stationary tubesheet clamped between the channel and shell flanges (TEMA 6).') },
  { part: 'flTS', distractors: ['stTS', 'fhSupport', 'splitRing'], why: why('tubesheet ด้านลอยตัว (TEMA 15) เลื่อนได้เมื่อท่อกับ shell ขยายตัวไม่เท่ากัน', 'Floating tubesheet (TEMA 15); it moves with differential expansion.') },
  { part: 'splitRing', distractors: ['gasketFH', 'fhCover', 'flTS'], why: why('แหวนผ่าครึ่ง (TEMA 18) ต้องถอดก่อนดึง bundle', 'Split backing ring (TEMA 18); it comes off before the bundle is pulled.') },
  { part: 'fhCover', distractors: ['shellCover', 'channelCover', 'channel'], why: why('ฝา floating head (TEMA 16) ของไหลฝั่งท่อกลับทิศในนี้', 'Floating-head cover (TEMA 16); the tube-side fluid turns round inside it.') },
  { part: 'shellCover', distractors: ['fhCover', 'channel', 'shell'], why: why('ฝา shell (TEMA 9) ต้องถอดก่อนเข้าถึงฝา floating head', 'Shell cover (TEMA 9); it comes off before the floating-head cover.') },
  { part: 'baffles', distractors: ['tierods', 'fhSupport', 'impPlate'], why: why('baffle แบบ segmental ตัด 25 % (TEMA 28)', 'Segmental baffles, 25 % cut (TEMA 28).') },
  { part: 'tierods', distractors: ['tubes', 'baffles', 'pipingSh'], why: why('tie rod และ spacer (TEMA 27) ยึดระยะ baffle', 'Tie rods and spacers (TEMA 27) hold the baffle spacing.') },
  { part: 'impPlate', distractors: ['baffles', 'shell', 'fhSupport'], why: why('แผ่นกันกระแทกใต้หัวต่อขาเข้า shell (TEMA 29)', 'Impingement plate under the shell inlet nozzle (TEMA 29).') },
  { part: 'saddles', distractors: ['shell', 'pipingSh', 'fhSupport'], why: why('ฐานรองรับ (TEMA 35) คลายน็อตปลายหนึ่งให้ shell ขยายตัวได้', 'Support saddles (TEMA 35); one end is left free to expand.') },
];

// ---------- performance panel ----------
const P = { tab: 'rate', fc: 1, fh: 1, fi: 1, fo: 1, lbD: E.lb / E.Ds, cut: 25 };
const INPUTS = [
  { sym: T('อัตราไหลน้ำมันดิบ (ท่อ)', 'Crude flow (tubes)'), unit: 'kg/h', def: '70,000', range: '35,000–91,000', src: T('Towler & Sinnott (2022), Ex 19.3, p. 864 · ช่วง 50–130 % เป็นช่วงเชิงสอน', 'Towler & Sinnott (2022), Ex 19.3, p. 864 · the 50–130 % range is a teaching range') },
  { sym: T('อัตราไหลน้ำมันก๊าด (shell)', 'Kerosene flow (shell)'), unit: 'kg/h', def: '20,000', range: '10,000–26,000', src: T('Towler & Sinnott (2022), Ex 19.3, p. 864 · ช่วง 50–130 % เป็นช่วงเชิงสอน', 'Towler & Sinnott (2022), Ex 19.3, p. 864 · the 50–130 % range is a teaching range') },
  { sym: T('fouling ด้านท่อ (น้ำมันดิบ)', 'Tube-side fouling (crude)'), unit: '(W/m²°C)⁻¹', def: '0.00035', range: '0–0.00105', src: T('Towler & Sinnott (2022), Ex 19.3, p. 864 · โจทย์พิมพ์ 0.0003 แต่ Step 1 และการคำนวณใช้ 0.00035 จึงใช้ค่านี้ · ช่วง ×0–3 เป็นช่วงเชิงสอน', 'Towler & Sinnott (2022), Ex 19.3, p. 864 · the problem statement prints 0.0003 but Step 1 and the calculation use 0.00035, which is used here · the ×0–3 range is a teaching range') },
  { sym: T('fouling ด้าน shell (น้ำมันก๊าด)', 'Shell-side fouling (kerosene)'), unit: '(W/m²°C)⁻¹', def: '0.0002', range: '0–0.0006', src: T('Towler & Sinnott (2022), Ex 19.3, p. 864 · ช่วง ×0–3 เป็นช่วงเชิงสอน', 'Towler & Sinnott (2022), Ex 19.3, p. 864 · the ×0–3 range is a teaching range') },
  { sym: T('ระยะ baffle / Ds', 'Baffle spacing / Ds'), unit: '–', def: '0.235 (140 mm)', range: '0.2–1.0', src: T('Towler & Sinnott (2022), p. 838: ใช้กันในช่วง 0.2–1.0 Ds เหมาะสุด 0.3–0.5', 'Towler & Sinnott (2022), p. 838: 0.2–1.0 Ds in use, optimum 0.3–0.5') },
  { sym: T('การตัด baffle', 'Baffle cut'), unit: '%', def: '25', range: '15–45', src: T('Towler & Sinnott (2022), Figs 19.29–19.30 (เส้น 15, 25, 35, 45 %)', 'Towler & Sinnott (2022), Figs 19.29–19.30 (curves for 15, 25, 35, 45 %)') },
  { sym: T('สมบัติของไหล', 'Fluid properties'), unit: '–', def: T('ค่าเฉลี่ยในหนังสือ', 'book mean values'), range: '–', src: T('Towler & Sinnott (2022), pp. 865–866 · ไม่ปรับตามอุณหภูมิเมื่อเปลี่ยนการไหล', 'Towler & Sinnott (2022), pp. 865–866 · not updated when the flows change') },
  { sym: T('อุณหภูมิขาเข้า', 'Inlet temperatures'), unit: '°C', def: '200 / 40', range: '–', src: T('Towler & Sinnott (2022), Ex 19.3, p. 864', 'Towler & Sinnott (2022), Ex 19.3, p. 864') },
];
function geom() {
  return { ...E, mc: E.mc * P.fc, mh: E.mh * P.fh, Rfi: E.Rfi * P.fi, Rfo: E.Rfo * P.fo, lb: P.lbD * E.Ds, cut: P.cut };
}
function ctl(box_, label, v, min, max, step, fmt, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = fmt(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = fmt(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'สมรรถนะเครื่องแลกเปลี่ยนความร้อน (คำนวณสด)' : 'Exchanger performance (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['rate', th ? 'Rating (Ex 19.3)' : 'Rating (Ex 19.3)'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ rate: rateTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function rateTab(panel, api) {
  const th = api.lang === 'th';
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  const b0 = document.createElement('button'); b0.className = 'eq-tab'; b0.textContent = th ? 'ค่าตาม Ex 19.3' : 'Ex 19.3 values';
  b0.onclick = () => { Object.assign(P, { fc: 1, fh: 1, fi: 1, fo: 1, lbD: E.lb / E.Ds, cut: 25 }); api.rerenderPanel(); }; pre.appendChild(b0); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'อัตราไหลน้ำมันดิบ (ท่อ)' : 'Crude flow (tubes)', P.fc, 0.5, 1.3, 0.01, v => (E.mc * v / 1000).toFixed(1) + ' t/h', v => { P.fc = v; upd(); });
  ctl(c, th ? 'อัตราไหลน้ำมันก๊าด (shell)' : 'Kerosene flow (shell)', P.fh, 0.5, 1.3, 0.01, v => (E.mh * v / 1000).toFixed(1) + ' t/h', v => { P.fh = v; upd(); });
  ctl(c, th ? 'fouling ด้านท่อ (น้ำมันดิบ)' : 'Tube-side fouling (crude)', P.fi, 0, 3, 0.05, v => (E.Rfi * v).toFixed(5), v => { P.fi = v; upd(); });
  ctl(c, th ? 'fouling ด้าน shell (น้ำมันก๊าด)' : 'Shell-side fouling (kerosene)', P.fo, 0, 3, 0.05, v => (E.Rfo * v).toFixed(5), v => { P.fo = v; upd(); });
  ctl(c, th ? 'ระยะ baffle / Ds' : 'Baffle spacing / Ds', P.lbD, 0.2, 1.0, 0.005, v => v.toFixed(3) + ` (${(v * E.Ds * 1000).toFixed(0)} mm)`, v => { P.lbD = v; upd(); });
  ctl(c, th ? 'การตัด baffle (%)' : 'Baffle cut (%)', P.cut, 15, 45, 1, v => v.toFixed(0) + ' %', v => { P.cut = v; upd(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) Ex 19.3 pp. 864–870: hi จาก Eq. 19.15 กับ Fig. 19.23, ΔPt จาก Eq. 19.20 กับ Fig. 19.24, hs และ ΔPs ด้วยวิธีของ Kern (Eq. 19.21–19.26, p. 857, Fig. 19.29–19.30), Uo จาก Eq. 19.2 (p. 824), Ft จาก Eq. 19.8 (p. 843) · rating หาค่า Q ที่ Q = Uo·Ao·Ft·ΔTlm · กราฟอ่านจากเส้นเวกเตอร์ของรูปในหนังสือ · ละเลย viscosity correction เหมือนหนังสือ · สมบัติของไหลคงที่ที่ค่าเฉลี่ยของหนังสือ (pp. 865–866) ไม่ปรับตามอุณหภูมิใหม่'
    : 'Method of Towler & Sinnott (2022) Ex 19.3, pp. 864–870: hi from Eq. 19.15 with Fig. 19.23, ΔPt from Eq. 19.20 with Fig. 19.24, hs and ΔPs by Kern’s method (Eqs 19.21–19.26, p. 857, Figs 19.29–19.30), Uo from Eq. 19.2 (p. 824), Ft from Eq. 19.8 (p. 843) · rating solves Q = Uo·Ao·Ft·ΔTlm · charts digitized from the book’s vector figures · viscosity correction neglected, as in the book · fluid properties fixed at the book’s mean values (pp. 865–866), not updated for the new temperatures'}</div>`);
  function upd() {
    const g = geom(), r = M.rate(g), fs = [];
    for (let f = 0; f <= 3.0001; f += 0.1) { const q = M.rate({ ...g, Rfi: E.Rfi * f, Rfo: E.Rfo * f }); fs.push([f, q.T2, q.t2]); }   // both sides scaled together on the chart
    api.drawChart(cv, { x: [0, 3], y: [40, 120], xLabel: th ? 'ตัวคูณ fouling ทั้งสองฝั่ง (× ค่า Ex 19.3)' : 'Fouling, both sides (× Ex 19.3 values)', yLabel: th ? 'อุณหภูมิขาออก, °C' : 'Outlet temperature, °C',
      series: [{ pts: fs.map(v => [v[0], v[1]]), color: '#d97706', label: th ? 'น้ำมันก๊าดออก T2' : 'Kerosene out T2' }, { pts: fs.map(v => [v[0], v[2]]), color: '#7c3f12', label: th ? 'น้ำมันดิบออก t2' : 'Crude out t2' },
        { pts: [[0, 90], [3, 90]], color: '#6b7280', dash: [5, 4], label: th ? 'เป้า 90 °C' : 'Target 90 °C' }],
      points: [{ x: (P.fi + P.fo) / 2, y: r.T2, color: '#111827', label: r.T2.toFixed(1) + ' °C' }] });
    const res = [[th ? 'ฟิล์มด้าน shell 1/hs' : 'Shell film 1/hs', 1 / r.hs], [th ? 'fouling ด้าน shell' : 'Shell fouling', g.Rfo],
      [th ? 'ผนังท่อ' : 'Tube wall', g.do * Math.log(g.do / g.di) / (2 * g.kw)], [th ? 'fouling ด้านท่อ' : 'Tube fouling', g.do / g.di * g.Rfi], [th ? 'ฟิล์มด้านท่อ' : 'Tube film', g.do / g.di / r.hi]];
    const tot = res.reduce((s, v) => s + v[1], 0);
    const pd = (v, lim) => `<span class="eq-badge ${v <= lim ? 'b-ok' : 'b-bad'}">${(v / 1e5).toFixed(2)} bar</span>`;
    const regime = r.laminar ? ['b-bad', th ? 'laminar (Re < 2000, p. 849)' : 'laminar (Re < 2000, p. 849)'] : r.transition ? ['b-warn', th ? `ช่วง transition (หนังสือให้เลี่ยง, p. 849; เส้นปั่นป่วนใน Fig. 19.23 เริ่มที่ Re ≈ ${r.ReTurb.toFixed(0)})` : `transition region (the book says avoid it, p. 849; turbulent line of Fig. 19.23 from Re ≈ ${r.ReTurb.toFixed(0)})`] : ['b-ok', th ? 'ปั่นป่วน' : 'turbulent'];
    out.innerHTML = `<table class="eq-kv">
      <tr><td>Q</td><td>${(r.Q / 1e3).toFixed(0)} kW</td></tr>
      <tr><td>${th ? 'น้ำมันก๊าดออก T2 / น้ำมันดิบออก t2' : 'Kerosene out T2 / crude out t2'}</td><td>${r.T2.toFixed(1)} / ${r.t2.toFixed(1)} °C</td></tr>
      <tr><td>Ft (Eq. 19.8)</td><td>${Number.isFinite(r.F) ? r.F.toFixed(3) : '—'}</td></tr>
      <tr><td>Uo (${th ? 'รวม fouling / สะอาด' : 'dirty / clean'})</td><td>${r.Uo.toFixed(0)} / ${r.UoClean.toFixed(0)} W/m²°C</td></tr>
      <tr><td>hi · hs</td><td>${r.hi.toFixed(0)} · ${r.hs.toFixed(0)} W/m²°C</td></tr>
      <tr><td>Re ${th ? 'ท่อ / shell' : 'tube / shell'}</td><td>${r.Ret.toFixed(0)} / ${r.Res.toFixed(0)}</td></tr>
      <tr><td>ΔP ${th ? 'ท่อ / shell (ไม่รวมหัวต่อ; สเปก 0.8 bar รวมหัวต่อ ≈ 0.1 bar)' : 'tube / shell (excl. nozzles; spec 0.8 bar incl. ≈ 0.1 bar nozzles)'}</td><td>${pd(r.dPt, 0.7e5)} ${pd(r.dPs, 0.7e5)}</td></tr></table>
      <p><span class="eq-badge ${regime[0]}">${th ? 'การไหลในท่อ: ' : 'Tube flow: '}${regime[1]}</span>
      ${r.Fwarn ? `<span class="eq-badge b-bad">Ft < 0.75</span>` : ''}${r.cross ? `<span class="eq-badge b-warn">${th ? 'temperature cross (t2 > T2)' : 'temperature cross (t2 > T2)'}</span>` : ''}${r.chartOut ? `<span class="eq-badge b-warn">${th ? 'นอกช่วงกราฟ' : 'outside chart range'}</span>` : ''}</p>
      <h3>${th ? 'ความต้านทานความร้อน (สัดส่วนของ 1/Uo)' : 'Thermal resistances (share of 1/Uo)'}</h3>
      <table class="eq-kv">${res.map(([k, v]) => `<tr><td>${k}</td><td><span style="display:inline-block;height:8px;width:${(v / tot * 120).toFixed(0)}px;background:#64748b;border-radius:2px"></span> ${(v / tot * 100).toFixed(0)} %</td></tr>`).join('')}</table>
      ${r.Fwarn ? `<div class="eq-warnline">${th ? 'Ft ต่ำกว่าราว 0.75 มักออกแบบให้คุ้มไม่ได้ ควรใช้ shell หลายตัวต่ออนุกรมหรือหลาย shell pass (Towler & Sinnott 2022, p. 845)' : 'Below Ft ≈ 0.75 an economic design is not normally possible; use shells in series or more shell passes (Towler & Sinnott 2022, p. 845)'}</div>` : ''}
      ${r.cross ? `<div class="eq-warnline">${th ? 'temperature cross: น้ำมันดิบออกร้อนกว่าน้ำมันก๊าดออก (t2 > T2) เพราะพื้นที่ที่เผื่อไว้ทำให้ถ่ายเทความร้อนได้มากขึ้นจน Ft ลดลงใกล้ 0.75 ซึ่งเป็นขีดที่หนังสือให้พิจารณา shell หลายตัว (Towler & Sinnott 2022, p. 845)' : 'Temperature cross: the crude leaves hotter than the kerosene (t2 > T2) because the extra area transfers more heat, pulling Ft down towards 0.75, where the book says to consider more shells (Towler & Sinnott 2022, p. 845)'}</div>` : ''}
      <div class="eq-warnline">${th ? 'ที่ค่าตาม Ex 19.3 น้ำมันก๊าดออก ' + r.T2.toFixed(1) + ' °C ต่ำกว่าเป้า 90 °C เพราะหนังสือเลือกพื้นที่เผื่อไว้ (หนังสือประมาณ Uo 288 เทียบกับที่ต้องการ 197 W/m²°C, p. 870)' : 'With the Ex 19.3 values the kerosene leaves at ' + r.T2.toFixed(1) + ' °C, below the 90 °C target, because the book keeps the extra area as a margin (the book estimates Uo 288 vs 197 W/m²°C required, p. 870)'}</div>`;
    api.setFlowRate(Math.max(0.3, (P.fc + P.fh) / 2));
  }
  upd();
}
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function checkTab(panel, api) {
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 19.3 ในตำรา (Towler & Sinnott 2022) เกณฑ์ 0.5 % สำหรับค่าจากสูตร และ 2 % สำหรับค่าที่อ่านจากกราฟ' : 'Values computed here against the Ex 19.3 answers (Towler & Sinnott 2022). Tolerance 0.5 % for formula values, 2 % for chart readings.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>
    <div class="eq-warnline">${th ? 'H7: หนังสืออ่าน jh = 3.6×10⁻³ ด้วยตาที่ L/D 337 ซึ่งอยู่ระหว่างเส้น L/D 240 กับ 500 ในกราฟ การประมาณค่าระหว่างเส้นที่ digitize ได้ 3.74×10⁻³ · H11: ค่า hs ของหนังสือเท่ากับ jh ≈ 5.80×10⁻³ ที่ Re 10,443 แต่เส้น 25 % ที่ digitize ได้ 5.64×10⁻³ · H7b, H8b, H13b ป้อนค่ากลางของหนังสือเข้าขั้นถัดไป: hi และ ΔPt ผ่าน แต่ Uo จาก hi 680 และ hs 1177 ของหนังสือเองได้ 291.4 ไม่ใช่ 288 (หนังสือไม่แสดงวิธีคิดค่า 288) ส่วนต่าง H13 จึงมาจากทั้งการอ่านกราฟ (H7, H11) และค่าในหนังสือเอง · ไม่ได้ปรับค่าใดให้ผ่าน' : 'H7: the book reads jh = 3.6×10⁻³ by eye at L/D 337, between the printed L/D 240 and 500 curves; interpolating the digitized curves gives 3.74×10⁻³ · H11: the book’s hs implies jh ≈ 5.80×10⁻³ at Re 10,443, while the digitized 25 % curve gives 5.64×10⁻³ · H7b, H8b, H13b feed the book’s intermediate values into the next step: hi and ΔPt pass, but Uo from the book’s own hi 680 and hs 1177 is 291.4, not 288 (the book shows no working for 288), so the H13 gap comes partly from the chart readings (H7, H11) and partly from the book itself · nothing was tuned to pass'}</div>`);
}
function inputsTab(panel, api) {
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${r.range}]</td></tr>`).join('')}</table>`);
}

export default {
  id: 'hx-aes', kicker: T('Equipment3D · เครื่องแลกเปลี่ยนความร้อนแบบเปลือกและท่อ', 'Equipment3D · Shell & tube heat exchanger'),
  title: T('Shell & Tube HX (TEMA AES)', 'Shell & Tube HX (TEMA AES)'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 19.3 (360 ท่อ 4 pass, shell 596 mm) · ชื่อและเลขชิ้นส่วนตาม TEMA Table N-2', 'Teaching composite: sizes from Towler & Sinnott Ex 19.3 (360 tubes, 4 passes, 596 mm shell) · part names and numbers per TEMA Table N-2'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.016, lotoAt: [[XCH, YS + Ro + 0.95, ZN + 0.25, 'pipingCh'], [XCH, YS - Ro - 0.25, ZN + 0.32, 'pipingCh'], [XSI, YS + Ro + 0.85, 0.25, 'pipingSh'], [XSO, YS - Ro - 0.25, 0.32, 'pipingSh']], lotoScale: 2.6,
  perf: { render: perfRender }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.55, 0.42, 1.0], viewDist: 0.78,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: sizes from Towler &amp; Sinnott Ex 19.3; part names and numbers after TEMA Table N-2 / Figure N-2 (AES); flanges, nozzles and valves are visual; the quadrant tube layout, pass-partition orientation and nozzle offset are the author’s arrangement.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. Ex 19.3, pp. 864–870; Eq. 19.2 (p. 824), Eqs 19.4–19.8 (pp. 841–843), Eq. 19.15 (p. 849), Eq. 19.20 (p. 851), Eqs 19.21–19.26 (p. 857); Figs 19.23 (p. 850), 19.24 (p. 852), 19.29 (p. 855), 19.30 (p. 856); pp. 832, 838, 839, 841, 845, 849, 851, 853.',
    'Tubular Exchanger Manufacturers Association. (2019). <i>Standards of the Tubular Exchanger Manufacturers Association</i> (10th ed.). Table N-2 and Figure N-2, p. 1-3; RCB-4.6.1, p. 5.4-6; Section 4, E-1 to E-4, pp. 4-1–4-7.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), (d)(3)–(6), (e)(1)–(3), pp. 493–494.',
  ],
};
