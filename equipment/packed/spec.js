// Packed absorption column, random packing (ceramic INTALOX saddles) — Equipment3D item 4 (C1)
// Sizes from Towler & Sinnott (2022) Ex 17.9 (SO2 absorbed in water: D 1.50 m, 38 mm saddles, 11 m packed height); internals after
// Towler §17.14.5 (Figs 17.56–17.65) and Kister (1990) ch. 8. Teaching composite: the 11 m is drawn as two 5.5 m beds with a full
// redistributor between them (author's arrangement, after the bed-height guidance on Towler p. 715).
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const TS = (p) => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p);
const KI = (p) => T('Kister (1990), ' + p, 'Kister (1990), ' + p);

// ---------- dimensions (m) ----------
const E = M.EX;
const R = E.Dround / 2, RO = R + 0.010;          // ID 1.50 m (Ex 17.9); wall visual
const HD = R / 2;                               // 2:1 head depth (visual)
const TL0 = 1.60, TL1 = 16.60;                  // tangent lines (visual)
const BED = E.Zbook / 2;                        // 5.5 m per bed (11 m in Ex 17.9, split in two: author's arrangement)
const SL = 3.20, BL0 = SL + 0.05, BL1 = BL0 + BED;          // lower support plate top, lower bed bottom/top
const RD = BL1 + 0.55, SU = RD + 0.45, BU0 = SU + 0.05, BU1 = BU0 + BED;   // redistributor deck, upper support, upper bed
const DS = BU1 + 0.45, FEED = DS + 0.45;        // top distributor deck, liquid feed pipe
const SUMP = 2.10, GIN = 2.65;                  // sump level, gas inlet nozzle (visual)
const YMH = [2.62, BL1 + 0.28, BU1 + 0.22];     // manholes: below the bottom support, above each bed (visual)
const YHH = [BL0 + 0.22, BU0 + 0.22];           // handholes just above each support plate, for removing packing (Kister p. 264)
const RMH = 0.25, RHH = 0.11;
const PK = M.INTALOX[E.size], AREA = Math.PI * R * R;
const BEDMASS = PK.rho * AREA * BED;            // kg of packing per bed (Table 17.2 bulk density)
const HYD0 = M.hydraulics({});

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  let bedMap = null;
  if (typeof document !== 'undefined') {          // speckled ceramic texture for the bed body (visual)
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#9c8b6e'; g.fillRect(0, 0, 256, 256); let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 520; i++) { g.fillStyle = ['#efe6d4', '#e2d6bf', '#cdbfa4', '#8f826b'][i % 4]; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 4 + rnd() * 5, 2 + rnd() * 3, rnd() * 3.14, 0, 6.3); g.fill(); }
    bedMap = new T3.CanvasTexture(c); bedMap.wrapS = bedMap.wrapT = T3.RepeatWrapping; bedMap.repeat.set(8, 14);
  }
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), ring: mat(T3, 0x6b7785, 0.5, 0.45),
    sup: mat(T3, 0x9aa6b3, 0.7, 0.38), dist: mat(T3, 0x7aa0c4, 0.6, 0.4), hd: mat(T3, 0x5b6470, 0.6, 0.45), hole: mat(T3, 0x1f2328, 0.2, 0.7),
    bed: mat(T3, 0xd8cfc0, 0.0, 0.95, { side: T3.DoubleSide, ...(bedMap ? { map: bedMap } : {}) }), saddle: mat(T3, 0xece3d0, 0.0, 0.7),
    pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5),
    blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9), clamp: mat(T3, 0x1b1d22, 0.3, 0.6),
    water: liq(0x1d4ed8, 0.5), flood: liq(0xdc2626, 0.35),
  };
  MAT.bed.userData.noHatch = true;   // a cut bed shows the packing texture on the far wall instead of a solid hatch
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
function nozzle(T3, az, y, r, out, mt) { return [at(T3, radial(T3, pipeX(T3, r, R - 0.02, R + out), az, y), mt), at(T3, radial(T3, pipeX(T3, r + 0.055, R + out - 0.03, R + out, 40), az, y), mt)]; }
const SPEC = 0.30;
function spectacle(T3, az, y, rr, xr, mt) {
  const ring = pipeX(T3, rr + 0.045, xr, xr + 0.012, 40), hole = pipeX(T3, rr, xr - 0.001, xr + 0.013, 32);
  const blank = pipeX(T3, rr + 0.045, xr, xr + 0.012, 40); blank.translate(0, SPEC, 0);
  const web = new T3.BoxGeometry(0.012, SPEC - 2 * rr - 0.05, 0.05); web.translate(xr + 0.006, SPEC / 2, 0);
  return [at(T3, radial(T3, mergeGeometries([ring, blank, web]), az, y), mt), at(T3, radial(T3, hole, az, y), mats(T3).dark)];
}
function valveX(T3, az, y, r, x, M_) {
  const body = new T3.BoxGeometry(0.18, r * 2.4, r * 2.2); body.translate(x, 0, 0);
  const stem = new T3.CylinderGeometry(0.014, 0.014, 0.24, 10); stem.translate(x, r * 1.2 + 0.12, 0);
  const w = new T3.TorusGeometry(0.08, 0.009, 8, 28); w.rotateX(Math.PI / 2); w.translate(x, r * 1.2 + 0.24, 0);
  return [at(T3, radial(T3, mergeGeometries([body, stem]), az, y), M_.valve), at(T3, radial(T3, w, az, y), M_.wheel)];
}
// gas-injection support plate (Towler Figs 17.57–17.58; Kister Fig. 8.3): a deck with raised hollow "beams" whose sides carry the gas
// openings, so gas and liquid use separate openings. Beam count and size are visual.
function gasInjectionSupport(T3, y) {
  const gs = [], w = 0.11, h = 0.22, pitch = 0.24;
  const deck = new T3.CylinderGeometry(R - 0.005, R - 0.005, 0.012, 64); deck.translate(0, y - 0.006, 0); gs.push(deck);
  for (let x = -R + 0.16; x <= R - 0.16; x += pitch) {
    const L = 2 * Math.sqrt(Math.max(0, (R - 0.03) ** 2 - x * x)) - 0.04; if (L < 0.2) continue;
    const top = new T3.BoxGeometry(w, 0.008, L); top.translate(x, y + h, 0);
    const s1 = new T3.BoxGeometry(0.006, h, L); s1.translate(x - w / 2, y + h / 2, 0); const s2 = s1.clone(); s2.translate(w, 0, 0);
    gs.push(top, s1, s2);
  }
  return gs;
}
function supportSlots(T3, y) {      // dark gas openings in the beam sides
  const gs = [], w = 0.11, h = 0.22, pitch = 0.24;
  for (let x = -R + 0.16; x <= R - 0.16; x += pitch) {
    const L = 2 * Math.sqrt(Math.max(0, (R - 0.03) ** 2 - x * x)) - 0.04; if (L < 0.2) continue;
    for (let z = -L / 2 + 0.06; z < L / 2 - 0.05; z += 0.09) [-1, 1].forEach(s => { const g = new T3.BoxGeometry(0.008, h * 0.55, 0.05); g.translate(x + s * (w / 2 + 0.001), y + h * 0.55, z); gs.push(g); });
  }
  return gs;
}
// orifice-type distributor deck with gas risers (Towler Fig. 17.59); hole and riser layout visual
const RISERS = (() => { const p = []; for (let x = -R + 0.2; x <= R - 0.2; x += 0.30) for (let z = -R + 0.2; z <= R - 0.2; z += 0.30) if (Math.hypot(x, z) < R - 0.22) p.push([x, z]); return p; })();
function distributorDeck(T3, y, riserH) {
  const gs = [], deck = new T3.CylinderGeometry(R - 0.005, R - 0.005, 0.010, 64); deck.translate(0, y, 0); gs.push(deck);
  const rim = ringY(T3, R - 0.03, R - 0.005, y, y + 0.12, 64); gs.push(rim);
  RISERS.forEach(([x, z]) => { const r = ringY(T3, 0.055, 0.062, y, y + riserH, 20); r.translate(x, 0, z); gs.push(r); });
  return gs;
}
function orificeHoles(T3, y, mt) {
  const g = new T3.CircleGeometry(0.008, 6); g.rotateX(-Math.PI / 2); const list = [];
  for (let x = -R + 0.08; x <= R - 0.08; x += 0.075) for (let z = -R + 0.08; z <= R - 0.08; z += 0.075) {
    if (Math.hypot(x, z) > R - 0.07) continue; if (RISERS.some(([a, b]) => Math.hypot(x - a, z - b) < 0.09)) continue; list.push([x, y + 0.0065, z]); }
  const im = new T3.InstancedMesh(g, mt, list.length), d = new T3.Object3D();
  list.forEach((p, i) => { d.position.set(...p); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); return im;
}
// hold-down plate (Towler Fig. 17.65): a heavy grid resting on the bed; bar pitch visual
function holdDown(T3, y) {
  const gs = [ringY(T3, R - 0.07, R - 0.012, y, y + 0.03, 64)];
  for (let x = -R + 0.1; x <= R - 0.1; x += 0.10) { const L = 2 * Math.sqrt(Math.max(0, (R - 0.03) ** 2 - x * x)); const b = new T3.BoxGeometry(0.010, 0.03, L); b.translate(x, y + 0.015, 0); gs.push(b); }
  for (let z = -R + 0.25; z <= R - 0.25; z += 0.25) { const L = 2 * Math.sqrt(Math.max(0, (R - 0.03) ** 2 - z * z)); const b = new T3.BoxGeometry(L, 0.04, 0.012); b.translate(0, y + 0.02, z); gs.push(b); }
  return gs;
}
// random bed: a solid body (speckled texture, visual) with loose 38 mm saddles on its top surface (instanced, visual shape)
function bed(T3, y0, y1, seed) {
  const M_ = mats(T3), body = at(T3, cylY(T3, R - 0.006, y0, y1 - 0.03, 64, true), M_.bed), top = new T3.CircleGeometry(R - 0.006, 64); top.rotateX(-Math.PI / 2); top.translate(0, y1 - 0.03, 0);
  const g = new T3.TorusGeometry(E.size * 0.35e-3, E.size * 0.14e-3, 3, 6, Math.PI);   // INTALOX-like curved saddle (visual)
  const list = []; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = 1800; for (let i = 0; i < n; i++) { const r = (R - 0.03) * Math.sqrt(rnd()), a = rnd() * 6.283; list.push([r * Math.cos(a), y1 - 0.035 + rnd() * 0.04, r * Math.sin(a), rnd() * 6.28, rnd() * 6.28]); }
  const im = new T3.InstancedMesh(g, M_.saddle, list.length), d = new T3.Object3D();
  list.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); d.rotation.set(p[3], p[4], 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
  return group(T3, body, at(T3, top, M_.bed), im);
}

// ---------- liquid (live) ----------
const LIQ = { sump: null, pools: [], flood: [], group: null, drained: false };
function setLiquid(h) {
  const k = Math.min(2.2, Math.max(0.4, h.d.L / M.book().L));         // pool depth follows the water rate (visual scale)
  LIQ.pools.forEach(m => { m.scale.y = 0.05 * k; });
  const fl = h.d.floodD >= 100; LIQ.flood.forEach(m => { m.visible = fl; });
}

// ---------- parts ----------
const parts = [
  { id: 'shell', tag: '', name: T('เปลือกหอ หัวบนล่าง และหัวต่อ (Shell, heads and nozzles)', 'Shell, heads and nozzles'), explode: [0, 0, 0],
    func: T('ภาชนะ ID 1.50 m ทำงานที่ความดันบรรยากาศ ก๊าซที่มี SO₂ 8 % v/v เข้าด้านล่างใต้แผ่นรองรับ packing ไหลขึ้นสวนทางกับน้ำ แล้วออกที่หัวบน น้ำเข้าที่ตัวกระจายด้านบน สารละลาย SO₂ ออกจากหัวล่าง', 'Vessel of 1.50 m ID at atmospheric pressure. Gas with 8 % v/v SO₂ enters low, below the packing support, flows up against the water and leaves at the top head. Water enters at the top distributor; the SO₂ solution leaves from the bottom head.'),
    funcRef: TS('Ex 17.9, pp. 707, 710'), dimRef: T('ID 1.50 m ตาม Ex 17.9 ความหนาผนัง หัว ความสูงส่วนที่ไม่ใช่ packing ขนาดหัวต่อ และตำแหน่ง manhole เป็นเชิงภาพ', 'ID 1.50 m from Ex 17.9; wall, heads, the heights outside the packing, nozzle sizes and manhole positions are visual'),
    build(T3) { const M_ = mats(T3); return group(T3,
      at(T3, ringY(T3, R, RO, TL0, TL1, 64), M_.shell), at(T3, headY(T3, TL0, -1, RO, 0.010), M_.shell), at(T3, headY(T3, TL1, +1, RO, 0.010), M_.shell),
      at(T3, ringY(T3, 0.14, 0.15, TL1 + HD - 0.03, TL1 + HD + 0.25, 32), M_.shell), at(T3, ringY(T3, 0.14, 0.21, TL1 + HD + 0.22, TL1 + HD + 0.25, 32), M_.shell),   // gas outlet
      nozzle(T3, Math.PI, GIN, 0.15, 0.30, M_.shell),                                                                                  // gas inlet
      nozzle(T3, 0, FEED, 0.075, 0.30, M_.shell),                                                                                      // water inlet
      at(T3, ringY(T3, 0.075, 0.085, TL0 - HD - 0.40, TL0 - HD + 0.02, 24), M_.shell),                                                 // liquid outlet
      YMH.map(y => nozzle(T3, Math.PI / 2, y, RMH, 0.22, M_.shell)).flat(),
      YHH.map(y => nozzle(T3, Math.PI / 2 + 0.75, y, RHH, 0.16, M_.shell)).flat(),
      at(T3, ringY(T3, 0.022, 0.03, TL1 + 0.15, TL1 + HD + 0.06, 16), M_.shell, [0.40, 0, 0])); } },                                 // vent
  { id: 'skirt', tag: '', name: T('Skirt (ฐานรองหอ)', 'Skirt'), explode: [0, -0.4, 0],
    func: T('ทรงกระบอกใต้หัวล่างที่รับน้ำหนักหอลงฐานราก น้ำหนักนี้รวม packing เปียก ซึ่งมากขึ้นอีกเมื่อบรรจุ packing แบบเติมน้ำ (wet packing) เพราะต้องรับน้ำเต็มหอ', 'Cylinder under the bottom head that carries the column onto the foundation, including the wet packing; wet packing adds the weight of a column full of water, which the shell and supports must be designed for.'),
    funcRef: T('ชื่อชิ้นส่วนทั่วไป; น้ำหนักน้ำเมื่อ wet packing: Kister (1990), p. 270', 'Generic part name; water load in wet packing: Kister (1990), p. 270'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3); const op = new T3.CircleGeometry(0.28, 32); op.translate(0, 0.70, RO + 0.003);
      return group(T3, at(T3, ringY(T3, R, RO, 0.03, TL0 - HD + 0.02, 64), M_.skirt), at(T3, ringY(T3, R - 0.07, RO + 0.07, 0, 0.03, 64), M_.skirt), at(T3, op, M_.dark)); } },
  { id: 'rings', tag: '', name: T('Support ring (เชื่อมติดเปลือก)', 'Support rings (welded to the shell)'), explode: [0, 0, 0],
    func: T('แหวนเชื่อมรอบเปลือกที่แผ่นรองรับ packing และตัวกระจายวางอยู่ แผ่นรองรับควรยึดกับแหวนให้แน่น เพราะแผ่นที่แค่วางไว้อาจหลุดเมื่อความดันกระชากหรือหอทำงานผิดปกติ', 'Rings welded round the shell that carry the packing supports and the distributors. Supports should be fastened to the ring: supports that only rest on it can be dislodged by pressure surges and upsets.'),
    funcRef: KI('pp. 219–220'), dimRef: T('ความกว้างและความสูงเป็นเชิงภาพ', 'Width and height are visual'),
    build(T3) { const M_ = mats(T3); return at(T3, mergeGeometries([SL - 0.03, RD - 0.03, SU - 0.03, DS - 0.03].map(y => ringY(T3, R - 0.05, R, y - 0.012, y, 64))), M_.ring); } },
  { id: 'supLow', tag: '', name: T('แผ่นรองรับ packing ล่าง แบบ gas-injection (Packing support plate)', 'Bottom packing support plate (gas-injection type)'), explode: [0, 0, 1.6],
    func: T('รับน้ำหนัก packing เปียกทั้ง bed โดยให้ก๊าซและของเหลวผ่านได้คล่อง แบบ gas-injection ให้ก๊าซเข้าทางช่องด้านข้างที่อยู่สูงกว่าจุดที่ของเหลวไหลออกจาก bed ก๊าซและของเหลวจึงใช้ช่องคนละช่อง ความดันตกต่ำและไม่มีแนวโน้ม flooding ที่แผ่นรองรับ น้ำหนักที่ต้องรับคือ bed ด้านบนในสภาพท่วมน้ำ', 'Carries the wet bed while letting gas and liquid pass freely. In the gas-injection type the gas enters through side openings above the level where the liquid leaves the bed, so gas and liquid use separate openings: low pressure drop and no tendency to flood at the support. It must carry the bed above it under flooded conditions.'),
    funcRef: T('Towler & Sinnott (2022), p. 712; Kister (1990), pp. 213, 215', 'Towler & Sinnott (2022), p. 712; Kister (1990), pp. 213, 215'),
    dimRef: T('รูปทรงคานและช่องเป็นเชิงภาพ · น้ำหนัก packing ต่อ bed ≈ ' + (BEDMASS / 1000).toFixed(1) + ' t (625 kg/m³ × ' + AREA.toFixed(2) + ' m² × 5.5 m จาก Table 17.2) บวกของเหลวค้างราว 25 % ของน้ำหนัก packing สำหรับ ceramic (p. 717)', 'Beam shape and openings are visual · packing per bed ≈ ' + (BEDMASS / 1000).toFixed(1) + ' t (625 kg/m³ × ' + AREA.toFixed(2) + ' m² × 5.5 m, Table 17.2), plus a liquid hold-up of about 25 % of the packing weight for ceramics (p. 717)'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, mergeGeometries(gasInjectionSupport(T3, SL)), M_.sup), at(T3, mergeGeometries(supportSlots(T3, SL)), M_.dark)); } },
  { id: 'bedLow', tag: '', name: T('Packing bed ล่าง: INTALOX saddle เซรามิก 38 mm', 'Lower packed bed: 38 mm ceramic INTALOX saddles'), explode: [0, 0, 3.2],
    func: T('ผิว packing เป็นที่ให้น้ำไหลเป็นฟิล์มสัมผัสก๊าซ SO₂ ละลายลงน้ำผ่านผิวนี้ ความสูงที่ต้องการ = NOG × HOG ขนาด 38 mm: พื้นที่ผิว 194 m²/m³ และ packing factor 170 m⁻¹', 'The packing surface carries the water as a film in contact with the gas; SO₂ dissolves across it. Height needed = NOG × HOG. 38 mm size: surface area 194 m²/m³, packing factor 170 m⁻¹.'),
    funcRef: TS('pp. 699–700, 697 (Table 17.2); Ex 17.9, pp. 709–711'),
    dimRef: T('สูง 5.5 m (ครึ่งหนึ่งของ 11 m ใน Ex 17.9 การแบ่งเป็นสอง bed เป็นการจัดของผู้จัดทำ) · เนื้อ bed เป็นภาพแทน มีชิ้น saddle วาดเฉพาะที่ผิวบน รูปทรง saddle เป็นเชิงภาพ', '5.5 m high (half of the 11 m in Ex 17.9; the split into two beds is the author’s arrangement) · the bed body is a stand-in; saddles are drawn only on the top surface and their shape is visual'),
    build(T3) { return bed(T3, BL0, BL1, 11); } },
  { id: 'hdLow', tag: '', name: T('Hold-down plate ล่าง', 'Lower hold-down plate'), explode: [0, 0.25, 2.0],
    func: T('ตะแกรงหนักที่วางทับผิวบนของ bed ใช้กับ packing เซรามิก เพื่อกด packing ชั้นบนไว้ไม่ให้ลอยตัว (fluidize) เมื่อก๊าซสูงหรือความดันกระชาก ซึ่งทำให้ ceramic แตก เศษร่วงลงไปอุด bed ช่องเปิดต้องเล็กพอกัน packing แต่ไม่จำกัดการไหล', 'Heavy grid resting on the top of the bed, used with ceramic packing to weigh down the top layers so they cannot fluidize at high gas rates or in a surge; fluidized ceramic breaks up and the pieces filter down and plug the bed. Openings small enough to retain the packing without restricting the flow.'),
    funcRef: T('Towler & Sinnott (2022), pp. 715–716; Kister (1990), pp. 223–224', 'Towler & Sinnott (2022), pp. 715–716; Kister (1990), pp. 223–224'),
    dimRef: T('ระยะซี่เป็นเชิงภาพ Kister ให้น้ำหนักราว 20–30 lb/ft² ออกแบบรับ packing 5 ft บนสุด', 'Bar pitch visual; Kister gives roughly 20–30 lb/ft², designed to hold down the top 5 ft of packing'),
    build(T3) { return at(T3, mergeGeometries(holdDown(T3, BL1)), mats(T3).hd); } },
  { id: 'redis', tag: '', name: T('ตัวกระจายซ้ำ (Full liquid redistributor)', 'Full liquid redistributor'), explode: [0, 0, 1.2],
    func: T('รวบรวมของเหลวที่ไหลไปเกาะผนังและที่กระจายไม่สม่ำเสมอจาก bed บน แล้วกระจายใหม่ให้ทั่ว bed ล่าง แบบ full redistributor รวมหน้าที่แผ่นรองรับ (ของ bed บน) กับตัวกระจายไว้ด้วยกัน ก๊าซผ่านขึ้นทาง riser ต้องติดตั้งให้ได้ระดับ', 'Collects the liquid that has migrated to the wall or been maldistributed in the bed above and spreads it evenly over the bed below. A full redistributor combines a packing support (for the upper bed) with a distributor; the gas passes up through risers. It must be installed level.'),
    funcRef: TS('pp. 713–715; Fig. 17.63, p. 716'),
    dimRef: T('แบบ orifice deck + riser เป็นเชิงภาพ ระยะห่างจาก bed เป็นเชิงภาพ', 'Orifice deck with risers is visual; spacing from the beds is visual'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, mergeGeometries(distributorDeck(T3, RD, 0.30)), M_.dist), orificeHoles(T3, RD, M_.hole)); } },
  { id: 'supUp', tag: '', name: T('แผ่นรองรับ packing บน (ส่วนบนของ full redistributor)', 'Upper packing support (top of the full redistributor)'), explode: [0, 0, 1.6],
    func: T('แผ่นรองรับ bed บน แบบ gas-injection เหมือนแผ่นล่าง ใน full redistributor แผ่นนี้อยู่เหนือแผ่นพื้นของตัวกระจาย ของเหลวจาก bed บนตกลงบนแผ่นพื้นแล้วกระจายลง bed ล่าง', 'Gas-injection support for the upper bed, as below. In a full redistributor it sits above the distributor deck: liquid leaving the upper bed falls onto the deck and is spread over the lower bed.'),
    funcRef: TS('pp. 712, 714; Fig. 17.63, p. 716'), dimRef: T('เชิงภาพ', 'Visual'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, mergeGeometries(gasInjectionSupport(T3, SU)), M_.sup), at(T3, mergeGeometries(supportSlots(T3, SU)), M_.dark)); } },
  { id: 'bedUp', tag: '', name: T('Packing bed บน: INTALOX saddle เซรามิก 38 mm', 'Upper packed bed: 38 mm ceramic INTALOX saddles'), explode: [0, 0, 3.2],
    func: T('เหมือน bed ล่าง Towler แนะนำว่า bed ของ Pall ring และ saddle ไม่ควรสูงเกิน 8–10 เท่าของเส้นผ่านศูนย์กลางโดยไม่มีตัวกระจายซ้ำ และในหอใหญ่จำกัดด้วยน้ำหนักที่แผ่นรองรับรับได้ราว 8 m', 'As the lower bed. Towler advises that beds of Pall rings and saddles should not exceed 8 to 10 column diameters without redistribution, and in a large column the height is limited to about 8 m by the weight the support can carry.'),
    funcRef: TS('p. 715'), dimRef: T('สูง 5.5 m (การจัดของผู้จัดทำ) ภาพเช่นเดียวกับ bed ล่าง', '5.5 m (author’s arrangement); drawn as the lower bed'),
    build(T3) { return bed(T3, BU0, BU1, 29); } },
  { id: 'hdUp', tag: '', name: T('Hold-down plate บน', 'Upper hold-down plate'), explode: [0, 0.25, 2.0],
    func: T('เหมือนแผ่นล่าง Kister แนะนำให้กำหนด hold-down plate ทุกครั้งสำหรับ packing เซรามิก และไม่ใช้กับ packing โลหะหรือพลาสติก (ใช้ bed limiter ยึดกับผนังแทน)', 'As the lower plate. Kister recommends always specifying hold-down plates for ceramic packing; they are not used on metal or plastic packing, which get bed limiters fixed to the wall instead.'),
    funcRef: KI('pp. 223–224'), dimRef: T('เชิงภาพ', 'Visual'),
    build(T3) { return at(T3, mergeGeometries(holdDown(T3, BU1)), mats(T3).hd); } },
  { id: 'dist', tag: '', name: T('ตัวกระจายของเหลวด้านบน แบบ orifice (Liquid distributor)', 'Top liquid distributor (orifice type)'), explode: [0, 0.4, 1.2],
    func: T('น้ำไหลลงผ่านรูเล็กบนแผ่นพื้น ก๊าซขึ้นทางท่อ riser สั้น รูต้องเล็กพอให้มีน้ำขังบนแผ่นพื้นที่อัตราต่ำสุด แต่ใหญ่พอไม่ให้ล้นที่อัตราสูงสุด ตัวกระจายที่อาศัยแรงโน้มถ่วงต้องติดตั้งให้ได้ระดับ ไม่เช่นนั้นของเหลวกระจายไม่สม่ำเสมอ', 'Water drains through small holes in the deck; the gas rises through short riser pipes. The holes must be small enough to keep liquid on the deck at the lowest rate and large enough not to overflow at the highest. Gravity distributors must be installed level, or the liquid will be maldistributed.'),
    funcRef: TS('pp. 712–713; Fig. 17.59, p. 714'), dimRef: T('จำนวนรู riser และท่อป้อนเป็นเชิงภาพ', 'Holes, risers and the feed pipe are visual'),
    build(T3) { const M_ = mats(T3); const feed = radial(T3, pipeX(T3, 0.06, -R + 0.15, R - 0.01), 0, FEED);
      const arms = [-0.45, 0, 0.45].map(z => { const g = new T3.CylinderGeometry(0.035, 0.035, 2 * Math.sqrt(R * R - z * z) - 0.3, 16); g.rotateX(Math.PI / 2); g.translate(0, FEED - 0.12, z); return g; });
      const drop = cylY(T3, 0.05, FEED - 0.12, FEED, 16);
      return group(T3, at(T3, mergeGeometries(distributorDeck(T3, DS, 0.25)), M_.dist), orificeHoles(T3, DS, M_.hole), at(T3, mergeGeometries([feed, ...arms, drop]), M_.pipe)); } },
  { id: 'liquid', tag: '', name: T('น้ำบนตัวกระจายและในก้นหอ', 'Water on the distributors and in the sump'), noShadow: true, explode: [0, 0, 0],
    func: T('ชั้นน้ำบนแผ่นพื้นของตัวกระจายและตัวกระจายซ้ำ และสารละลาย SO₂ ที่ก้นหอ ความลึกบนแผ่นพื้นเปลี่ยนตามอัตราน้ำในแท็บ Live (เชิงภาพ) ถ้า % flooding ถึง 100 จะแสดงชั้นสีแดงเหนือ bed', 'Water on the distributor and redistributor decks, and SO₂ solution in the sump. The depth on the decks follows the water rate in the Live tab (visual). At 100 % flooding a red layer appears above the beds.'),
    funcRef: TS('pp. 706, 713'), dimRef: T('ความลึกเชิงภาพ ไม่ได้คำนวณ', 'Depths visual, not computed'),
    build(T3) { const M_ = mats(T3), out = [];
      [DS + 0.011, RD + 0.011].forEach(y => { const m = at(T3, cylY(T3, R - 0.035, 0, 1, 48), M_.water, [0, y, 0]); out.push(m); LIQ.pools.push(m); });
      [BL1 + 0.04, BU1 + 0.04].forEach(y => { const m = at(T3, cylY(T3, R - 0.01, y, y + 0.18, 48), M_.flood); m.visible = false; out.push(m); LIQ.flood.push(m); });
      const prof = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; prof.push(new T3.Vector2((R - 0.006) * Math.sin(a) + 1e-4, TL0 - (HD - 0.01) * Math.cos(a))); }
      prof.push(new T3.Vector2(R - 0.006, SUMP), new T3.Vector2(1e-4, SUMP)); LIQ.sump = at(T3, new T3.LatheGeometry(prof, 48), M_.water); out.push(LIQ.sump);
      LIQ.group = group(T3, out); setLiquid(HYD0); return LIQ.group; } },
  { id: 'mhCovers', tag: '', name: T('ฝา manhole และ handhole', 'Manhole and handhole covers'), explode: [0, 0, 0.6],
    func: T('ฝาหน้าแปลนทึบปิด manhole (คนเข้า ตรวจ และส่งชิ้นส่วน) และ handhole เหนือแผ่นรองรับ ซึ่งเปิดเพื่อให้ packing กลิ้งออกลงถังรับตอนถอด ห้ามเปิดหรือยื่นหัวเข้าไปก่อนได้ใบอนุญาตเข้าที่อับอากาศ', 'Blind flanges closing the manholes (entry, inspection, passing parts) and the handholes just above the supports, which are opened to let the packing roll out into a drum. No opening or "sticking a head in" before the confined-space entry permit.'),
    funcRef: KI('pp. 260, 262, 264'), dimRef: T('ขนาด ตำแหน่ง และ davit เป็นเชิงภาพ', 'Sizes, positions and davits are visual'),
    build(T3) { const M_ = mats(T3), out = [];
      YMH.forEach(y => out.push(at(T3, radial(T3, pipeX(T3, RMH + 0.055, R + 0.22, R + 0.255, 40), Math.PI / 2, y), M_.cover)));
      YHH.forEach(y => out.push(at(T3, radial(T3, pipeX(T3, RHH + 0.05, R + 0.16, R + 0.19, 32), Math.PI / 2 + 0.75, y), M_.cover)));
      return group(T3, out); } },
  { id: 'piping', tag: '', name: T('ท่อต่อ วาล์ว blower และปั๊มน้ำ', 'Connected lines, valves, blower and water pump'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อก๊าซเข้าและออก ท่อน้ำเข้า และท่อสารละลายออก พร้อมวาล์วตัดแยก ก๊าซมาจาก blower น้ำมาจากปั๊ม ซึ่งต้องหยุดและล็อกตามขั้นตอนของเครื่องก่อนตัดแยก วาล์วอย่างเดียวไม่พอสำหรับเข้าในหอ ต้องใส่ blind', 'Gas inlet and outlet lines, the water feed and the solution outlet, with isolation valves. The gas comes from a blower and the water from a pump, which are shut down by their own procedures and locked out before isolation. Valves alone are not enough for column entry: the lines are blinded.'),
    funcRef: T('Kister (1990), p. 259; 29 CFR 1910.147(d)(1)–(4), p. 493', 'Kister (1990), p. 259; 29 CFR 1910.147(d)(1)–(4), p. 493'), dimRef: T('เชิงภาพทั้งหมด blower และปั๊มแสดงเป็นกล่องแทน', 'All visual; the blower and pump are shown as boxes'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.45, out = [];
      out.push(at(T3, cylY(T3, 0.15, TL1 + HD + 0.25, yv, 24), M_.pipe), at(T3, new T3.SphereGeometry(0.15, 20, 12), M_.pipe, [0, yv, 0]), at(T3, radial(T3, pipeX(T3, 0.15, 0, 1.40), Math.PI, yv), M_.pipe), ...valveX(T3, Math.PI, yv, 0.15, 1.00, M_));
      out.push(at(T3, radial(T3, pipeX(T3, 0.15, R + 0.30, R + 1.60), Math.PI, GIN), M_.pipe), ...valveX(T3, Math.PI, GIN, 0.15, R + 0.80, M_), at(T3, radial(T3, new T3.BoxGeometry(0.6, 0.6, 0.6).translate(R + 1.9, 0, 0), Math.PI, GIN), M_.valve));
      out.push(at(T3, radial(T3, pipeX(T3, 0.075, R + 0.30, R + 1.30), 0, FEED), M_.pipe), ...valveX(T3, 0, FEED, 0.075, R + 0.75, M_));
      const yb = 0.75; out.push(at(T3, cylY(T3, 0.075, yb, TL0 - HD - 0.40, 20), M_.pipe), at(T3, new T3.SphereGeometry(0.075, 16, 10), M_.pipe, [0, yb, 0]), at(T3, radial(T3, pipeX(T3, 0.075, 0, R + 1.20), 0, yb), M_.pipe), ...valveX(T3, 0, yb, 0.075, R + 0.70, M_),
        at(T3, radial(T3, new T3.BoxGeometry(0.45, 0.4, 0.35).translate(R + 1.45, 0, 0), 0, yb), M_.valve));
      return group(T3, out); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นรูปเลข 8 ระหว่างหน้าแปลนฝั่งหอของวาล์ว ด้านวงแหวนให้ของไหลผ่านเวลาเดินเครื่อง ด้านแผ่นทึบปิดท่อสนิทเวลาเข้าในหอ (positive isolation) ต้องติดป้ายและลงในรายการ blind', 'Figure-8 plate between flanges on the column side of each valve. The ring side lets fluid through in operation; the blank side closes the line for column entry (positive isolation). Tagged and entered on the blind list.'),
    funcRef: T('Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุน', 'Visual; drawn sliding down instead of swinging'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.45;
      return group(T3, spectacle(T3, Math.PI, yv, 0.15, 0.40, M_.blind), spectacle(T3, Math.PI, GIN, 0.15, R + 0.40, M_.blind),
        spectacle(T3, 0, FEED, 0.075, R + 0.40, M_.blind), spectacle(T3, 0, 0.75, 0.075, R + 0.35, M_.blind)); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const out = [];
  [-0.35, 0, 0.35].forEach((z, j) => {            // water: feed → distributor → beds → redistributor → sump → outlet
    out.push({ color: 0x1d4ed8, n: 70, pts: [[R + 1.2, FEED, 0], [0.3 * (j - 1), FEED - 0.1, z], [0.2 * (j - 1), DS + 0.05, z], [0.15 * (j - 1), DS - 0.05, z], [0.2 * (j - 1), BU0 + BED / 2, z * 0.9], [0.1 * (j - 1), RD + 0.03, z],
      [0.25 * (j - 1), RD - 0.05, z], [0.2 * (j - 1), BL0 + BED / 2, z], [0.1, SUMP - 0.1, z * 0.5], [0, TL0 - HD - 0.15, 0], [0, 0.78, 0], [R + 1.1, 0.75, 0]] }); });
  [-0.45, 0.1, 0.5].forEach((x, j) => {            // gas: inlet → under the support → up the beds through the risers → top outlet
    const rz = RISERS[(j * 7) % RISERS.length];
    out.push({ color: 0xf59e0b, n: 60, pts: [[-(R + 1.5), GIN, 0], [-(R - 0.2), GIN, 0.2 * (j - 1)], [x, SL + 0.12, 0.3 * (j - 1)], [x * 0.8, BL0 + 2.0, 0.2], [x, BL1 - 0.2, -0.2],
      [rz[0], RD + 0.15, rz[1]], [x, SU + 0.12, 0.2 * (j - 1)], [x * 0.7, BU0 + 2.5, -0.1], [rz[0], DS + 0.12, rz[1]], [0, TL1 + 0.2, 0], [0, TL1 + HD + 0.45, 0], [-1.4, TL1 + HD + 0.45, 0]] }); });
  return out;
}

// ---------- field work: column entry to replace the packing (Kister 1990 + OSHA 29 CFR 1910.146 / .147) ----------
const ALL = ['piping'];
const fieldSteps = [
  { highlight: ['piping', 'liquid'], title: T('1. หยุด blower และปั๊ม แล้วระบายของเหลว', '1. Stop the blower and the pump, then drain'),
    text: T('หยุดเครื่องตามขั้นตอนของเครื่องนั้นอย่างเป็นระเบียบ เพื่อไม่ให้เกิดอันตรายเพิ่มขึ้นจากการหยุด (หยุดก๊าซและน้ำ) แล้วระบายสารละลายจากก้นหอและตัวกระจายลงระบบรับ', 'Shut the machines down by their own procedures, in an orderly way that adds no hazard (gas and water stopped), then drain the solution from the sump and the distributors to the receiving system.'),
    ref: T('29 CFR 1910.147(d)(1)–(2), p. 493', '29 CFR 1910.147(d)(1)–(2), p. 493') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, -SPEC, 0] }], highlight: ALL, title: T('2. ตัดแยกแบบ positive isolation และ LOTO', '2. Positive isolation and lockout/tagout'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก แล้วล็อกและติดป้ายสวิตช์ของ blower และปั๊มแล้วลองสั่งเดินเพื่อยืนยัน ใส่ blind (หรือปลดท่อ) ทุกเส้นที่ต่อกับหอ ติดใกล้หอที่สุดและอยู่ฝั่งหอของวาล์ว การปิดวาล์วอย่างเดียวใช้ไม่ได้ ระวังอย่างยิ่งตอนคลายหน้าแปลนเพื่อใส่ blind โดยเฉพาะท่อก๊าซและท่อสารละลายขาออกซึ่งมี SO₂ ให้ทำตามขั้นตอนการจัดการ SO₂ อย่างปลอดภัยของโรงงาน คล้องกุญแจวาล์ว ติดป้ายห้ามใช้ และบันทึกรายการ blind', 'Tell the affected people before any lock goes on. Lock and tag the blower and pump switches and try to start them to verify. Blind (or disconnect) every line to the column, as close to the column as possible and on its side of the valve; closing valves is not enough. Take extreme care when cracking flanges to fit the blinds, above all on the gas lines and the solution outlet, which hold SO₂: follow the site’s safe-handling procedure for it. Lock the valves, tag them and keep a blind list.'),
    ref: T('Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467; 29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494', 'Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467; 29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494') },
  { loto: true, moves: [{ parts: ['mhCovers'], by: [0, 0, 0.55] }], title: T('3. เปิด manhole และระบายอากาศ', '3. Open the manholes and ventilate'),
    text: T('เปิด manhole แล้วเป่าอากาศเข้าด้วยพัดลมจากล่างขึ้นบน ช่องลมเข้าอยู่ในอากาศสะอาด และเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ในหอ กั้น manhole ไว้จนกว่าจะอนุญาตให้เข้า', 'Open the manholes and blow air in with fans, bottom to top, with the fan intake in clean air, and keep it running while anyone is inside. Barricade the manholes until entry is permitted.'),
    ref: KI('Sec. 10.3, pp. 260, 262') },
  { loto: true, highlight: ['mhCovers'], cut: true, title: T('4. ตรวจบรรยากาศในหอ', '4. Test the atmosphere inside'),
    text: T('ก่อนเข้าต้องวัดได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LFL และสารพิษ (ที่นี่คือ SO₂) ต่ำกว่าค่าที่อนุญาต วัดตามลำดับ: ออกซิเจนก่อน แล้วแก๊สไวไฟ แล้วจึงแก๊สพิษ เก็บตัวอย่างจากในหอ ไม่ใช่ใกล้ manhole และวัดซ้ำเป็นระยะ การระบายน้ำไม่ได้เอาของเหลวที่ค้างใน packing ออก (ราว 25 % ของน้ำหนัก packing สำหรับ ceramic) ของเหลวนี้คือสารละลาย SO₂ ให้ถือว่าซอกที่เข้าไม่ถึงยังมีสารเคมีของหออยู่จนกว่าจะตรวจหรือวัด และวัดซ้ำเมื่อเริ่มรื้อ packing', 'Before entry: oxygen 19.5–23.5 %, flammables below 10 % of the LFL, and toxics (here SO₂) below their permissible limits. Test in this order: oxygen first, then combustible gases, then toxic gases. Sample from inside the column, not near the manhole, and retest periodically. Draining does not remove the liquid held up in the packing (about 25 % of the packing weight for ceramics); here it is SO₂ solution. Assume unreachable pockets still contain the column chemicals until inspected or tested, and retest when the packing is disturbed.'),
    ref: T('29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; Kister (1990), Sec. 10.3, p. 260; Towler & Sinnott (2022), p. 717', '29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; Kister (1990), Sec. 10.3, p. 260; Towler & Sinnott (2022), p. 717') },
  { loto: true, highlight: ['mhCovers'], cut: true, title: T('5. ใบอนุญาตเข้า ผู้เฝ้า และแผนช่วยเหลือ', '5. Entry permit, attendant and rescue plan'),
    text: T('ผู้รับผิดชอบออกใบอนุญาตเข้าเป็นลายลักษณ์อักษร ระบุงาน เวลา และข้อกำหนด มีผู้เฝ้าที่ manhole ตลอดเวลาที่มีคนอยู่ในหอ พร้อมอุปกรณ์และแผนช่วยเหลือ ผู้เข้าต้องสวมชุดป้องกันที่เหมาะสมตลอดเวลาในหอ โดยพิจารณาอันตรายจากสารพิษและสารกัดกร่อน (ที่นี่คือ SO₂ และสารละลายของมัน)', 'A written entry permit names the work, the time and the conditions. An attendant stays at the manhole while anyone is inside, with rescue equipment and a rescue plan. Appropriate protective clothing is worn inside the column at all times, chosen for the toxic and corrosive hazards (here SO₂ and its solution).'),
    ref: T('Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472', 'Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472') },
  { loto: true, cut: true, moves: [{ parts: ['dist'], by: [0, 0.35, 0] }, { parts: ['hdUp'], by: [0, 0.25, 0] }], highlight: ['dist', 'hdUp'], title: T('6. ถอดตัวกระจายและ hold-down plate', '6. Remove the distributor and the hold-down plate'),
    text: T('ถอดตัวกระจายด้านบนและอุปกรณ์กด packing (hold-down plate) เพื่อเปิดผิวบนของ bed Kister ระบุสองชิ้นนี้เป็นชิ้นแรกที่ถอดเมื่อนำ packing ออกจากหอที่ประกอบจากท่อนหน้าแปลน สำหรับเปลือกเชื่อมแบบนี้ลำดับเป็นการจัดของผู้จัดทำ', 'Remove the top distributor and the retaining device (hold-down plate) to open up the top of the bed. Kister names these as the first parts dismantled when a column built of flanged sections is emptied; for a welded shell like this one the order is the author’s arrangement.'),
    ref: KI('Sec. 10.4, p. 264') },
  { loto: true, cut: true, moves: [{ parts: ['bedUp'], by: [0, 0, 2.6] }], highlight: ['bedUp', 'mhCovers'], title: T('7. ถอด packing ออกทาง handhole เหนือแผ่นรองรับ', '7. Remove the packing through the handhole above the support'),
    text: T('เปิด handhole ที่อยู่เหนือแผ่นรองรับพอดี ให้ packing กลิ้งออกลงถังรับ ทำอย่างระมัดระวังเพราะเป็นเซรามิกแตกง่าย การดูดด้วยเครื่องดูดผ่านท่ออ่อนใช้ได้กับ packing พลาสติก ควรเลี่ยงกับเซรามิกเพราะทำให้แตก', 'Open the handhole just above the support plate and let the packing roll out into a collection drum, carefully, because ceramic breaks easily. Suction through a flexible tube is common with plastic packing but should be avoided with ceramic, where it causes breakage.'),
    ref: KI('Sec. 10.4, p. 264') },
  { loto: true, cut: true, highlight: ['supUp', 'redis', 'dist', 'hdUp'], title: T('8. ตรวจและทำความสะอาดชิ้นส่วนภายใน', '8. Inspect and clean the internals'),
    text: T('ตรวจว่าช่องเปิดของแผ่นรองรับและ hold-down plate มีขนาดถูกต้อง (เล็กพอกัน packing หลุด) พื้นที่รูของตัวกระจายและตัวกระจายซ้ำถูกต้องและรูไม่อุด และตัวกระจายแบบแรงโน้มถ่วงได้ระดับ เศษ ceramic ที่แตกอุดช่องของแผ่นรองรับทำให้ flooding เกิดที่แผ่นรองรับก่อน', 'Check that the support and hold-down openings are the right size (small enough to retain the packing), that the hole areas of the distributor and redistributor are right and the holes are clear, and that the gravity distributors are level. Broken ceramic plugging a support can make flooding start at the support.'),
    ref: T('Kister (1990), Sec. 10.9, pp. 276–277; p. 213; Towler & Sinnott (2022), p. 715', 'Kister (1990), Sec. 10.9, pp. 276–277; p. 213; Towler & Sinnott (2022), p. 715') },
  { loto: true, cut: true, resetParts: ['bedUp'], highlight: ['bedUp'], title: T('9. บรรจุ packing ใหม่แบบเติมน้ำ (wet packing)', '9. Reload the packing wet'),
    text: T('เติมน้ำในหอแล้วเท packing เบา ๆ จากเหนือผิวน้ำ ให้ลอยลงไป รักษาน้ำให้อยู่เหนือผิว packing ตลอด (Kister: อย่างน้อย 4 ft) เกลี่ยให้ทั่วไม่ให้เป็นกอง เปลือกและแผ่นรองรับต้องออกแบบรับน้ำเต็มหอ ระหว่างบรรจุให้กันพื้นที่รอบฐานหอไม่ให้คนเข้า เพราะชิ้น packing ที่ตกลงมาเป็นอันตราย ถ้าต้องบรรจุแห้ง ให้หย่อนเป็นถังลงไป ห้ามให้ ceramic ตกสูงเกินครึ่งเมตร และในหอใหญ่ที่ต้องมีคนลงไปเกลี่ย ให้ยืนบนแผ่นไม้อัด ไม่ยืนบน packing โดยตรง (ภาพ 3D ไม่ได้วาดน้ำในหอ)', 'Fill the column with water and pour the packing gently from just above the surface so it floats down. Keep water above the packing at all times (Kister: at least 4 ft). Spread it evenly, with no hill. Shell and supports must be designed for a column full of water. Keep people out of the ground area around the tower while packing is loaded: falling pieces are hazardous. If it must be packed dry, lower it in buckets, never let ceramic fall more than half a metre, and in a large tower where workers must spread the packing, they stand on plywood, never directly on it. (The water is not drawn in 3D.)'),
    ref: T('Towler & Sinnott (2022), p. 716; Kister (1990), Sec. 10.6–10.7, pp. 266, 269–271', 'Towler & Sinnott (2022), p. 716; Kister (1990), Sec. 10.6–10.7, pp. 266, 269–271') },
  { loto: true, cut: true, resetParts: ['bedUp', 'dist', 'hdUp'], highlight: ['hdUp', 'dist'], title: T('10. ใส่ hold-down plate กลับและปรับระดับตัวกระจาย', '10. Refit the hold-down plate and level the distributor'),
    text: T('วาง hold-down plate กลับบนผิว bed แล้วติดตั้งตัวกระจาย ตรวจระดับของตัวกระจายแบบแรงโน้มถ่วงให้ละเอียด (Kister แนะนำตรวจทุกชิ้นที่มีบากหรือเป็นตัวกระจายแบบแรงโน้มถ่วง)', 'Set the hold-down plate back on the bed and refit the distributor. Check the gravity distributor for levelness thoroughly (Kister: all notched items and gravity distributors must be checked).'),
    ref: T('Towler & Sinnott (2022), pp. 713, 715; Kister (1990), Sec. 10.9, p. 277', 'Towler & Sinnott (2022), pp. 713, 715; Kister (1990), Sec. 10.9, p. 277') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCovers'], title: T('11. ปิดหอ ถอด blind และปลด LOTO', '11. Box up, remove the blinds and release LOTO'),
    text: T('ตรวจว่าเครื่องมือและของทุกชิ้นออกจากหอและทุกคนออกแล้ว ปิด manhole ถอด blind ตามรายการ ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง จากนั้นแจ้งผู้เกี่ยวข้องว่าปลดกุญแจแล้วก่อนเดินเครื่อง', 'Check that all tools and materials are out and everyone is out; close the manholes, and remove the blinds against the list. Each person removes their own lock; then tell the affected people that the locks are off, before anything is started.'),
    ref: T('Kister (1990), Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494', 'Kister (1990), Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const faults = [
  { id: 'flood', parts: ['bedUp', 'bedLow', 'liquid'], title: T('Flooding', 'Flooding'),
    symptom: T('ความดันตกของ bed สูงขึ้นมาก ของเหลวขังเหนือ bed และถูกพาออกทางท่อก๊าซ (คำอธิบายทั่วไปของผู้จัดทำ)', 'The bed pressure drop climbs steeply; liquid builds up above the bed and is carried out with the gas (general description by the author).'),
    cause: T('ก๊าซหรือน้ำมากเกินจน K4 ถึงเส้น flooding ใน Fig. 17.54 ลองเพิ่มอัตราก๊าซในแท็บ Live', 'Gas or water rates high enough that K4 reaches the flooding line of Fig. 17.54. Try a high gas rate in the Live tab.'),
    remedy: T('ออกแบบที่ ΔP 15–50 mm น้ำ/m สำหรับ absorber (ที่ 80 mm/m ความเร็วก๊าซราว 80 % ของ flooding) หรือขยายเส้นผ่านศูนย์กลาง', 'Design at 15–50 mm water per m for absorbers (at 80 mm/m the gas velocity is about 80 % of flooding), or enlarge the diameter.'),
    ref: TS('pp. 706–707') },
  { id: 'maldist', parts: ['dist', 'redis'], title: T('ของเหลวกระจายไม่สม่ำเสมอ (Maldistribution)', 'Liquid maldistribution'),
    symptom: T('การดูดซับแย่กว่าที่ออกแบบ SO₂ ในก๊าซออกสูง แม้อัตราไหลปกติ', 'Absorption below design: SO₂ in the outlet gas is high at normal rates.'),
    cause: T('ตัวกระจายแบบแรงโน้มถ่วงไม่ได้ระดับ รูอุด หรือ bed สูงเกินโดยไม่มีตัวกระจายซ้ำ ของเหลวไหลไปเกาะผนัง', 'A gravity distributor out of level, plugged holes, or a bed too tall without redistribution, so the liquid migrates to the wall.'),
    remedy: T('ติดตั้งตัวกระจายให้ได้ระดับ ใส่ตัวกระจายซ้ำ (saddle: bed ไม่เกิน 8–10 เท่าของ D)', 'Install the distributors level; add redistributors (saddles: beds no taller than 8–10 column diameters).'),
    ref: T('Towler & Sinnott (2022), pp. 713–715; Kister (1990), p. 277', 'Towler & Sinnott (2022), pp. 713–715; Kister (1990), p. 277') },
  { id: 'support', parts: ['supLow', 'supUp'], title: T('Flooding เริ่มที่แผ่นรองรับ', 'Flooding that starts at the support'),
    symptom: T('หอ flood ก่อนถึงขีดที่คำนวณได้ของ packing', 'The column floods below the capacity calculated for the packing.'),
    cause: T('แผ่นรองรับมีพื้นที่เปิดน้อย หรือเศษ packing อุดช่อง ก๊าซและของเหลวแย่งช่องเดียวกันจนเกิดน้ำขังบนแผ่น', 'A support with too little open area, or packing pieces blocking its openings, so gas and liquid compete for the same openings and liquid builds a head on the plate.'),
    remedy: T('ใช้แผ่นรองรับแบบ gas-injection ที่มีช่องก๊าซแยกจากช่องของเหลว และให้ช่องเปิดของแผ่นรองรับไม่น้อยกว่าของ packing สำหรับ packing เซรามิก แผ่นรองรับแบบ grid ที่วาง packing ขนาดใหญ่ซ้อนทับหนึ่งถึงสองชั้นให้ผลได้ดีเท่ากันหรือดีกว่า (Kister)', 'Use a gas-injection support, with gas openings separate from the liquid openings, and keep its open area no smaller than that of the packing. For ceramic packing, a grid support with one or two layers of large stacked packing on it can do as well or better (Kister).'),
    ref: T('Towler & Sinnott (2022), p. 712; Kister (1990), pp. 213, 215–216', 'Towler & Sinnott (2022), p. 712; Kister (1990), pp. 213, 215–216') },
  { id: 'breakage', parts: ['hdUp', 'hdLow', 'bedUp'], title: T('Packing เซรามิกแตกและอุด bed', 'Broken ceramic packing plugging the bed'),
    symptom: T('ความดันตกเพิ่มขึ้นเรื่อย ๆ หลังเกิดการกระชาก พบเศษ packing ในตัวกระจายหรือท่อ', 'Pressure drop rises after a surge; pieces of packing turn up in the distributors or lines.'),
    cause: T('ไม่มี hold-down plate หรือความดันกระชาก ทำให้ packing ชั้นบนลอยตัว ceramic แตก เศษร่วงลงอุด bed', 'No hold-down plate, or a pressure surge: the top layers fluidize, the ceramic breaks up and the pieces filter down and plug the bed.'),
    remedy: T('ใส่ hold-down plate กับ packing เซรามิกเสมอ หลีกเลี่ยงการกระชากในการเดินเครื่อง', 'Always fit hold-down plates on ceramic packing; avoid surges in operation.'),
    ref: T('Towler & Sinnott (2022), p. 715; Kister (1990), pp. 223–224', 'Towler & Sinnott (2022), p. 715; Kister (1990), pp. 223–224') },
  { id: 'foam', parts: ['bedUp', 'liquid'], title: T('ของเหลวเกิดฟอง (Foaming)', 'Foaming liquid'),
    symptom: T('หอที่ออกแบบด้วย ΔP ปกติเข้าใกล้หรือถึง flooding เมื่อของเหลวเกิดฟอง (ผู้จัดทำอนุมานจากเกณฑ์ใน p. 707)', 'A column designed at the normal pressure drop runs near or into flooding when the liquid foams (the author’s inference from the rule on p. 707).'),
    cause: T('ของเหลวมีแนวโน้มเกิดฟอง Towler จึงให้ลดค่า ΔP ออกแบบที่แนะนำลงครึ่งหนึ่งสำหรับกรณีนี้', 'A liquid that is likely to foam; for such liquids Towler halves the recommended design pressure drops.'),
    remedy: T('ถ้าของเหลวมีแนวโน้มเกิดฟอง ให้ลดค่า ΔP ออกแบบลงครึ่งหนึ่ง', 'Where the liquid is likely to foam, halve the design pressure drop.'),
    ref: TS('p. 707') },
  { id: 'wet', parts: ['bedLow', 'dist'], title: T('อัตราน้ำต่ำเกินจน packing เปียกไม่ทั่ว', 'Wetting rate too low'),
    symptom: T('ประสิทธิภาพการดูดซับต่ำกว่าที่คาดเมื่อเดินที่อัตราน้ำต่ำ', 'Poor absorption at low water rates.'),
    cause: T('อัตราน้ำต่อพื้นที่หน้าตัดต่ำเกิน ผิว packing เปียกไม่ทั่ว Norman แนะนำให้ absorber มีน้ำไม่ต่ำกว่า 2.7 kg/m²s', 'The liquid rate per unit area is too low to wet the packing; Norman recommends keeping absorbers above 2.7 kg/m²s.'),
    remedy: T('ลดเส้นผ่านศูนย์กลาง หรือหมุนเวียนของเหลวกลับมาเพิ่มอัตราไหล และเผื่อความสูง bed', 'Reduce the diameter or recycle liquid to raise the rate, and add a safety factor to the bed height.'),
    ref: TS('p. 717') },
];

// ---------- quiz ----------
const why = (th, en) => T(th, en);
const quiz = [
  { part: 'supLow', distractors: ['hdLow', 'redis', 'rings'], why: why('แผ่นรองรับแบบ gas-injection ที่ก๊าซเข้าทางช่องด้านข้าง', 'Gas-injection support: the gas enters through side openings.') },
  { part: 'hdUp', distractors: ['supUp', 'dist', 'redis'], why: why('ตะแกรงหนักวางทับ bed กัน ceramic ลอยตัวและแตก', 'Heavy grid on the bed that stops ceramic fluidizing and breaking.') },
  { part: 'dist', distractors: ['redis', 'hdUp', 'supUp'], why: why('ตัวกระจายแบบ orifice ด้านบน น้ำผ่านรู ก๊าซผ่าน riser', 'Top orifice distributor: water through the holes, gas through the risers.') },
  { part: 'redis', distractors: ['dist', 'supLow', 'hdLow'], why: why('ตัวกระจายซ้ำที่รวบรวมน้ำจาก bed บนแล้วกระจายลง bed ล่าง', 'Redistributor that collects the liquid from the upper bed and spreads it over the lower bed.') },
  { part: 'bedLow', distractors: ['bedUp', 'liquid', 'supLow'], why: why('bed ล่างของ saddle 38 mm ใต้ตัวกระจายซ้ำ', 'The lower bed of 38 mm saddles, below the redistributor.') },
  { part: 'bedUp', distractors: ['bedLow', 'hdUp', 'dist'], why: why('bed บน ใต้ตัวกระจายด้านบน', 'The upper bed, below the top distributor.') },
  { part: 'rings', distractors: ['supLow', 'hdLow', 'shell'], why: why('แหวนเชื่อมกับเปลือกที่แผ่นรองรับและตัวกระจายวางอยู่', 'Rings welded to the shell that carry the supports and distributors.') },
  { part: 'blinds', distractors: ['piping', 'mhCovers', 'rings'], why: why('แผ่นรูปเลข 8 สำหรับ positive isolation', 'Figure-8 plate for positive isolation.') },
  { part: 'mhCovers', distractors: ['blinds', 'shell', 'skirt'], why: why('ฝา manhole และ handhole ที่ใช้ถอด packing', 'Manhole and handhole covers; the handholes are used to remove the packing.') },
  { part: 'supUp', distractors: ['supLow', 'redis', 'hdUp'], why: why('แผ่นรองรับ bed บน ส่วนบนของ full redistributor', 'The upper-bed support, the top of the full redistributor.') },
];

// ---------- performance panel ----------
const DEF = { Gkgh: E.Gkgh, r: E.r, dP: E.dP, size: E.size };
const P = { tab: 'live', ...DEF };
const INPUTS = [
  { sym: T('อัตราก๊าซเข้า', 'Gas feed rate'), unit: 'kg/h', def: '5000', range: '2000–9000', src: T('Ex 17.9, p. 707 · ช่วงเชิงสอน', 'Ex 17.9, p. 707 · teaching range') },
  { sym: T('mGm/Lm (อัตราน้ำ)', 'mGm/Lm (sets the water rate)'), unit: '–', def: '0.8', range: '0.50–0.95', src: T('Ex 17.9, p. 709; Colburn แนะนำ 0.7–0.8, p. 701', 'Ex 17.9, p. 709; Colburn suggests 0.7–0.8, p. 701') },
  { sym: T('ΔP ออกแบบ', 'Design pressure drop'), unit: 'mm water/m', def: '20', range: '8–80', src: T('p. 707: absorber 15–50; เส้นใน Fig. 17.54 คือ 4–125 ผู้จัดทำประมาณค่าระหว่างเส้นแบบ log', 'p. 707: absorbers 15–50; Fig. 17.54 has curves for 4–125, interpolated in log by the author') },
  { sym: T('ขนาด saddle', 'Saddle size'), unit: 'mm', def: '38', range: '25 / 38 / 51', src: T('Table 17.2, p. 697 · Figs. 17.52–17.53 (Cornell) มีเฉพาะ 12, 25, 38 mm (Berl saddle)', 'Table 17.2, p. 697 · Figs 17.52–17.53 (Cornell) cover 12, 25, 38 mm only (Berl saddles)') },
  { sym: T('ระบบและสมบัติ', 'System and properties'), unit: '–', def: T('ค่าใน Ex 17.9', 'Ex 17.9 values'), range: '–', src: T('Ex 17.9, pp. 707–711: SO₂ 8 % v/v, กู้คืน 95 %, 20 °C, 1 atm, น้ำ, ค่าคงที่', 'Ex 17.9, pp. 707–711: 8 % v/v SO₂, 95 % recovery, 20 °C, 1 atm, water; fixed') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(3);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
const SIZES = [25, 38, 51];
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดหอ packed (คำนวณสด)' : 'Packed column sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th';
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  const b0 = document.createElement('button'); b0.className = 'eq-tab'; b0.textContent = th ? 'ค่าตาม Ex 17.9' : 'Ex 17.9 values';
  b0.onclick = () => { Object.assign(P, DEF); api.rerenderPanel(); }; pre.appendChild(b0); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'อัตราก๊าซเข้า' : 'Gas feed rate', P.Gkgh, 2000, 9000, 100, v => v.toFixed(0) + ' kg/h', v => { P.Gkgh = v; upd(); });
  ctl(c, 'mGm/Lm', P.r, 0.5, 0.95, 0.01, v => v.toFixed(2), v => { P.r = v; upd(); });
  ctl(c, th ? 'ΔP ออกแบบ' : 'Design ΔP', P.dP, 8, 80, 1, v => v.toFixed(0) + ' mm/m', v => { P.dP = v; upd(); });
  ctl(c, th ? 'ขนาด saddle' : 'Saddle size', SIZES.indexOf(P.size), 0, 2, 1, v => SIZES[v] + ' mm', v => { P.size = SIZES[v]; upd(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §17.14 และ Ex 17.9 pp. 707–711: NOG Eq. 17.77 (= Fig. 17.49) · เส้นผ่านศูนย์กลาง Eq. 17.81, 17.87 กับ Fig. 17.54 · HOG ของ Cornell Eq. 17.79–17.80 กับ Figs. 17.51–17.53 (Berl saddle ใช้แทน INTALOX ได้แบบเผื่อ p. 703; ไม่มีเส้นสำหรับ 51 mm) และของ Onda Eq. 17.82–17.86 · Z ใช้ HOG ที่สูงกว่าตามหนังสือ · พจน์ความสูงของ Cornell ใช้ Z ประมาณ 8 m ตามหนังสือ · กราฟอ่านจากเส้นเวกเตอร์ของรูปในหนังสือ'
    : 'Method of Towler & Sinnott (2022) §17.14 and Ex 17.9, pp. 707–711: NOG Eq. 17.77 (= Fig. 17.49) · diameter Eqs 17.81, 17.87 with Fig. 17.54 · HOG by Cornell, Eqs 17.79–17.80 with Figs 17.51–17.53 (Berl-saddle data used as a conservative estimate for INTALOX, p. 703; no curves for 51 mm), and by Onda, Eqs 17.82–17.86 · Z uses the higher HOG, as the book does · Cornell’s height term uses the book’s first estimate Z = 8 m · charts digitized from the book’s vector figures'}</div>`);
  function upd() {
    const h = M.hydraulics(P), d = h.d, zc = M.zCurve(P);
    const ymax = Math.max(14, ...zc.o.map(v => v[1]), ...zc.c.map(v => v[1] ?? 0)) * 1.05;
    api.drawChart(cv, { x: [0.5, 0.95], y: [0, Math.min(ymax, 40)], xLabel: 'mGm/Lm', yLabel: th ? 'ความสูง packing Z, m' : 'Packed height Z, m',
      series: [{ pts: zc.c, color: '#b91c1c', label: 'Cornell' }, { pts: zc.o, color: '#2563eb', label: 'Onda' }, { pts: [[0.5, E.Zbook], [0.95, E.Zbook]], color: '#6b7280', label: th ? 'วาดไว้ 11 m' : 'drawn 11 m', dash: [5, 4] }],
      points: d.floodD >= 100 ? [] : [{ x: P.r, y: h.Z, color: '#111827', label: th ? 'จุดออกแบบ' : 'design' }] });
    const ok = (b, t) => `<span class="eq-badge ${b ? 'b-ok' : 'b-bad'}">${t}</span>`;
    const outC = h.cornell && (d.psi.out || d.phi.out), outK = d.K4.out || d.K4f.out || d.K3.out, dashK3 = d.K3.dashed;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ก๊าซ / น้ำ' : 'Gas / water'}</td><td>${d.G.toFixed(2)} / ${d.L.toFixed(1)} kg/s · FLV ${d.FLV.toFixed(2)}</td></tr>
      <tr><td>NOG (Eq. 17.77)</td><td>${d.nog.toFixed(2)}</td></tr>
      <tr><td>K4 ${th ? 'ที่ ΔP ออกแบบ / ที่ flooding' : 'at design ΔP / at flooding'}</td><td>${d.K4.v.toFixed(3)} / ${d.K4f.v.toFixed(3)} ${ok(h.ok.dP, h.ok.dP ? (th ? 'ΔP ในช่วง 15–50' : 'ΔP in 15–50') : (th ? 'ΔP นอก 15–50' : 'ΔP outside 15–50'))}</td></tr>
      <tr><td>${th ? 'D ที่ต้องการ / D ที่วาด' : 'D needed / D drawn'}</td><td>${d.Dreq.toFixed(2)} / ${E.Dround.toFixed(2)} m ${ok(h.ok.D, h.ok.D ? 'OK' : (th ? 'หอเล็กไป' : 'too small'))}</td></tr>
      <tr><td>% flooding ${th ? 'ที่ D 1.50 m' : 'at D 1.50 m'}</td><td>${d.floodD.toFixed(0)} % ${ok(h.ok.flood, h.ok.flood ? 'OK' : 'FLOOD')}</td></tr>
      <tr><td>L*w (${th ? 'Norman ≥ 2.7' : 'Norman ≥ 2.7'})</td><td>${d.Lw.toFixed(1)} kg/m²s ${ok(h.ok.wet, h.ok.wet ? 'OK' : (th ? 'ต่ำ' : 'low'))}</td></tr>
      <tr><td>HOG Cornell / Onda</td><td>${h.cornell ? d.HOGc.toFixed(2) : '–'} / ${d.HOGo.toFixed(2)} m</td></tr>
      <tr><td>${th ? 'Z ที่ต้องการ / Z ที่วาด' : 'Z needed / Z drawn'}</td><td>${h.Z.toFixed(1)} / ${E.Zbook.toFixed(1)} m ${d.floodD >= 100 ? `<span class="eq-badge b-bad">${th ? 'ใช้ไม่ได้: หอ flood' : 'invalid: column floods'}</span>` : ok(h.ok.Z, h.ok.Z ? 'OK' : (th ? 'สูงกว่าที่วาด' : 'taller than drawn'))}</td></tr></table>
      ${!h.cornell ? `<div class="eq-warnline">${th ? 'Figs. 17.52–17.53 ไม่มีเส้นสำหรับ 51 mm: ใช้ HOG ของ Onda อย่างเดียว' : 'Figs 17.52–17.53 have no 51 mm curves: Onda’s HOG only'}</div>` : ''}
      ${outC ? `<div class="eq-warnline">${th ? 'อ่าน ψh หรือ φh เลยปลายเส้นในกราฟ ใช้ค่าที่ปลายเส้น (หนังสือทำแบบเดียวกันที่ 60 % flooding, C18)' : 'ψh or φh read beyond the end of the drawn curve; the end value is held (the book does the same at 60 % flooding, C18)'}</div>` : ''}
      ${dashK3 ? `<div class="eq-warnline">${th ? 'อ่าน K3 จากส่วนเส้นประของ Fig. 17.51 (เกินราว 77 % flooding)' : 'K3 read from the dashed part of Fig. 17.51 (above about 77 % flooding)'}</div>` : ''}
      ${outK ? `<div class="eq-warnline">${th ? 'บางค่าอยู่นอกช่วงของ Fig. 17.51 หรือ 17.54 ใช้ค่าที่ขอบกราฟ' : 'Some values are outside the range of Fig. 17.51 or 17.54; the edge value is used'}</div>` : ''}
      <div class="eq-src">${th ? 'โมเดล 3D วาด D 1.50 m และ packing 11 m (สอง bed) ตาม Ex 17.9 เสมอ ความลึกน้ำบนตัวกระจายเปลี่ยนตามอัตราน้ำ (เชิงภาพ) และชั้นสีแดงเหนือ bed แสดงเมื่อ % flooding ถึง 100' : 'The 3D model always draws D 1.50 m and 11 m of packing (two beds) as in Ex 17.9; the water depth on the distributors follows the water rate (visual), and a red layer above the beds shows at 100 % flooding'}</div>`;
    setLiquid(h);
    api.setFlowRate(Math.max(0.3, P.Gkgh / E.Gkgh));
  }
  upd();
}
function checkTab(panel, api) {
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 17.9 (Towler & Sinnott 2022, pp. 707–711) เกณฑ์ 0.5 % สำหรับค่าจากสูตร และ 2 % สำหรับค่าที่อ่านจากกราฟ ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่ลงท้าย b คิดซ้ำตามตัวเลขที่หนังสือพิมพ์ เพื่อชี้ว่าความต่างมาจากไหน' : 'Values computed here against the Ex 17.9 answers (Towler & Sinnott 2022, pp. 707–711). Tolerance 0.5 % for formula values, 2 % for chart readings; nothing was tuned to pass. Points ending in b redo the book’s arithmetic from its printed intermediates, to show where a difference comes from.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${typeof r.def === 'string' ? r.def : L(r.def)} [${r.range}]</td></tr>`).join('')}</table>`);
}

// field-mode hook: drained column after step 1, cutaway on for the inside work
let cutBefore = null;
function onStep(api, i, st) {
  LIQ.drained = i >= 1;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
function onFrame(api) { if (LIQ.group) LIQ.group.visible = !LIQ.drained && api.S.explode < 0.03; }
function onClose(api) { setLiquid(HYD0); if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'packed-column', kicker: T('Equipment3D · หอดูดซับแบบ packed', 'Equipment3D · Packed absorption column'),
  title: T('Packed Absorption Column', 'Packed Absorption Column'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 17.9 (ดูดซับ SO₂ ด้วยน้ำ, D 1.50 m, INTALOX saddle เซรามิก 38 mm, packing 11 m) วาดเป็นสอง bed กับตัวกระจายซ้ำ · ชิ้นส่วนภายในตาม Towler §17.14.5 และ Kister ch. 8', 'Teaching composite: sizes from Towler & Sinnott Ex 17.9 (SO₂ absorbed in water, D 1.50 m, 38 mm ceramic INTALOX saddles, 11 m of packing) drawn as two beds with a redistributor · internals after Towler §17.14.5 and Kister ch. 8'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–11 Towler & Sinnott (2022) p. 716 และ 29 CFR 1910.146/.147 แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from the guidelines in Kister (1990) Sec. 10–11, Towler & Sinnott (2022) p. 716 and 29 CFR 1910.146/.147, which do not give a numbered sequence; always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.03, onStep, onFrame,
  lotoAt: [[-1.0, TL1 + HD + 0.80, 0.2, 'piping'], [-(R + 0.80), GIN + 0.50, 0.2, 'piping'], [R + 0.75, FEED + 0.40, 0.2, 'piping'], [R + 0.70, 1.15, 0.2, 'piping'], [-(R + 1.9), GIN + 0.55, 0.2, 'piping'], [R + 1.45, 1.10, 0.2, 'piping']], lotoScale: 5,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.8, 0.25, 1.0], viewDist: 1.2,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, packing type and size and the 11 m packed height from Towler &amp; Sinnott Ex 17.9; the 11 m is drawn as two 5.5 m beds with a full redistributor (the author’s arrangement, after the bed-height guidance on p. 715; Ex 17.9 does not specify beds). Internals follow the types in Towler Figs 17.57–17.65 (gas-injection supports, orifice distributor, full redistributor, hold-down plates) with visual sizes; heads, nozzles, manholes, handholes, valves, blinds, the blower and the pump are visual. The beds are drawn as stand-in bodies with saddles only on their top surfaces. No demister is drawn: Ex 17.9 does not call for one. Ex 17.9 uses Cornell’s Berl-saddle charts for INTALOX saddles as a conservative estimate (p. 703).',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §17.14, pp. 699–717; Ex 17.9, pp. 707–711; Eqs 17.73, 17.77, 17.79–17.87; Table 17.2 (p. 697); Figs 17.49 (p. 701), 17.51–17.52 (p. 704), 17.53 (p. 705), 17.54 (p. 706), 17.56–17.65 (pp. 712–717).',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Ch. 8, pp. 211–224; Sec. 10.3–10.4, pp. 258–264; Sec. 10.6–10.7, pp. 266–270; Sec. 10.9, pp. 276–277; Sec. 11.4, pp. 292–293.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(5)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
  ],
};
