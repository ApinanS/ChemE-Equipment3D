// Centrifugal pump, OH1 end-suction chemical process pump (ASME B73.1M size A60, 3x2x8) — Equipment3D pilot 1
import * as M from './model.js';
import { about, whatIf as WHATIF, CASES } from './about.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- sources (short keys used on cards) ----------
const R = {
  b73: { th: 'ASME B73.1M-1991, Table 1, p. 2 (ขนาด A60 3×2×8: CP, D, X, Y, F, 2E₁, 2E₂)', en: 'ASME B73.1M-1991, Table 1, p. 2 (size A60 3×2×8: CP, D, X, Y, F, 2E₁, 2E₂)' },
  b73base: { th: 'ASME B73.1M-1991, Table 2, p. 4 (baseplate 245: HB 45, HG ≤ 3.75, HD ≤ 12, HT ≥ 3.5, HL 4.5, HP 1.25 in)', en: 'ASME B73.1M-1991, Table 2, p. 4 (baseplate 245: HB 45, HG ≤ 3.75, HD ≤ 12, HT ≥ 3.5, HL 4.5, HP 1.25 in)' },
  k21: { th: 'Karassik et al. (2008), pp. 2.249, 2.252 (Table 1 ชื่อและเลขชิ้นส่วน)', en: 'Karassik et al. (2008), pp. 2.249, 2.252 (Table 1 part names and numbers)' },
  kar: { th: 'Karassik et al. (2008), p. 12.170', en: 'Karassik et al. (2008), p. 12.170' },
};
const T = (th, en) => ({ th, en });

// ---------- dimensions (m) ----------
const IN = 0.0254;
const D = 8.25 * IN;            // shaft centreline to bottom of pump feet (B73.1M Table 1, A60)
const X = 9.5 * IN;             // shaft centreline to discharge face (Table 1)
const Ycp = 4 * IN;             // suction face to discharge centreline (Table 1, "Y")
const CP = 23.5 * IN;           // suction face to coupling end of shaft (Table 1)
const F = 12.5 * IN;            // discharge centreline to support-foot bolt (Table 1)
const E1 = 9.75 * IN / 2;       // half casing-foot bolt spacing (Table 1, 2E1)
const HD = 12 * IN;             // baseplate bottom to shaft centreline, max (Table 2, baseplate 245, D = 8.25)
const HG = 3.75 * IN;           // baseplate height, max (Table 2, HG)
const HT = 3.5 * IN;            // min. gap between pump and motor shaft ends (Table 2, HT)
const HLP = (4.5 + 1.25) * IN;  // discharge centreline to baseplate end, HL + HP (Table 2)
const HB = 45 * IN;             // baseplate length (Table 2)
const SPACER = HT;              // coupling spacer spans the shaft-end gap HT (API OH2 practice is ≥ 5 in: Karassik 2008, p. 12.170)
const YS = HD;                  // shaft centreline height above floor
const xs = -Ycp;                // suction flange face (impeller / discharge centreline at x = 0)
const xShaftEnd = xs + CP;      // coupling end of pump shaft
const RIMP = 8 * IN / 2;
const xBaseEnd = -HLP + HB;      // motor end of the baseplate
// TEFC motor, frame 184T: Nidec Motor (U.S. Motors) dimension print 07-2807, 18-Sep-2014 (letters as on the print)
const MO = { C: 16.09 * IN, P: 9.34 * IN, O: 9.25 * IN, D: 4.5 * IN, A: 8.88 * IN, B: 6.75 * IN, E2: 7.5 * IN, F2: 5.5 * IN, BA: 2.75 * IN, N: 2.94 * IN, NW: 2.75 * IN, U: 1.125 * IN, AB: 7.88 * IN, G: 0.5 * IN, T: 2.03 * IN };
// ASME B16.5 Class 150 raised-face flanges: outside diameter, thickness, bolt circle, hole diameter
const FL3 = { od: 7.5 * IN, t: 0.75 * IN, bc: 6.0 * IN, h: 0.75 * IN }, FL2 = { od: 6.0 * IN, t: 0.62 * IN, bc: 4.75 * IN, h: 0.75 * IN };

// ---------- materials ----------
function mat(T3, c, metal, rough, extra = {}) { return new T3.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, ...extra }); }
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  MAT = {
    casing: mat(T3, 0x9db4c9, 0.35, 0.5), bronze: mat(T3, 0xc89234, 0.9, 0.32), steel: mat(T3, 0xc3c7ce, 1, 0.28),
    frame: mat(T3, 0x8ea6bb, 0.35, 0.5), motor: mat(T3, 0x1f4fb4, 0.35, 0.45), base: mat(T3, 0x30343c, 0.4, 0.6),
    ring: mat(T3, 0xd9b45a, 0.9, 0.3), gasket: mat(T3, 0x3a3a3a, 0.0, 0.9), carbon: mat(T3, 0x22252b, 0.2, 0.4),
    ceramic: mat(T3, 0xf1f1ee, 0.0, 0.25), guard: mat(T3, 0xf2b705, 0.2, 0.5, { transparent: true, opacity: 0.38, depthWrite: false }),
    pipe: mat(T3, 0x9ca3af, 0.6, 0.45), brass: mat(T3, 0xb8962e, 0.9, 0.35), glass: mat(T3, 0xcfe8ff, 0, 0.05, { transparent: true, opacity: 0.55 }),
    black: mat(T3, 0x1b1d22, 0.3, 0.6), red: mat(T3, 0xb91c1c, 0.2, 0.5),
  };
  return MAT;
}

// ---------- geometry helpers (axis = +x) ----------
function lathe(T3, prof, seg = 64) {               // prof: [[x, r], ...] closed outline
  const g = new T3.LatheGeometry(prof.map(([x, r]) => new T3.Vector2(r, x)), seg); g.rotateZ(-Math.PI / 2); return g;
}
function cylX(T3, r, x0, x1, seg = 48) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
function ringX(T3, ri, ro, x0, x1, seg = 64) { return lathe(T3, [[x0, ri], [x0, ro], [x1, ro], [x1, ri], [x0, ri]], seg); }
function mesh(T3, g, m, at = [0, YS, 0]) { const o = new T3.Mesh(g, m); o.position.set(...at); return o; }
function bolts(T3, x0, x1, r, n, m, rb = 0.0055, phase = 0) {   // hex bolt heads/nuts on a circle about the shaft axis (visual)
  const gs = [];
  for (let i = 0; i < n; i++) { const a = phase + i / n * Math.PI * 2; const c = new T3.CylinderGeometry(rb, rb, x1 - x0, 6); c.rotateZ(-Math.PI / 2);
    c.translate((x0 + x1) / 2, YS + r * Math.cos(a), r * Math.sin(a)); gs.push(c); }
  return new T3.Mesh(mergeGeometries(gs), m);           // one draw call per bolt circle
}
function group(T3, ...objs) { const g = new T3.Group(); objs.forEach(o => g.add(o)); return g; }
function box(T3, sx, sy, sz, m, at) { const r = Math.min(0.004, sx / 4, sy / 4, sz / 4); const o = new T3.Mesh(new RoundedBoxGeometry(sx, sy, sz, 2, r), m); o.position.set(...at); return o; }
function flip(g) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); return g; }
function flange(T3, F_, x0, m, bore) { // flange disc on the x axis, 4 bolt holes straddling the centrelines, F_ = FL2 or FL3
  const sh = new T3.Shape(), r = F_.od / 2 - 0.001; sh.absarc(0, 0, r, 0, Math.PI * 2);
  const hole = new T3.Path(); hole.absarc(0, 0, bore, 0, Math.PI * 2, true); sh.holes.push(hole);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2, p = new T3.Path(); p.absarc(Math.cos(a) * F_.bc / 2, Math.sin(a) * F_.bc / 2, F_.h / 2, 0, Math.PI * 2, true); sh.holes.push(p); }
  const g = new T3.ExtrudeGeometry(sh, { depth: F_.t - 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2, curveSegments: 36 });
  g.rotateY(Math.PI / 2); g.translate(x0 + 0.001, 0, 0); return new T3.Mesh(g, m);
}
function studs(T3, F_, x0, m) { // four studs with nuts through a flange pair that starts at x0 (axis x)
  const gs = [], L_ = 2 * F_.t, d = 0.625 * IN;
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2; for (const [r, x, l, n] of [[d / 2, L_ / 2, L_ + 0.036, 12], [d * 0.92, -0.0075, 0.015, 6], [d * 0.92, L_ + 0.0075, 0.015, 6]]) { const c = new T3.CylinderGeometry(r, r, l, n); c.rotateZ(-Math.PI / 2); c.translate(x0 + x, Math.cos(a) * F_.bc / 2, Math.sin(a) * F_.bc / 2); gs.push(c.index ? c.toNonIndexed() : c); } }
  return new T3.Mesh(mergeGeometries(gs), m);
}

// volute: spiral tube around x axis at x = 0 (sections grow linearly with angle)
const VOL = { R3: RIMP + 0.006, r0: 0.010, r1: 0.032, a0: Math.PI / 2 + 0.35, sweep: Math.PI * 2 - 0.35 };
function voluteCentre(u) { // u in [0,1] along the spiral; returns [y, z, r]
  const r = VOL.r0 + (VOL.r1 - VOL.r0) * u, R = VOL.R3 + r, a = VOL.a0 - VOL.sweep * u;
  return [R * Math.sin(a), R * Math.cos(a), r];
}
function voluteGeo(T3, wall) {
  const nU = 72, nC = 22, pos = [], idx = [];
  for (let i = 0; i <= nU; i++) {
    const u = i / nU, [cy, cz, r] = voluteCentre(u), a = VOL.a0 - VOL.sweep * u, ey = Math.sin(a), ez = Math.cos(a);
    for (let j = 0; j < nC; j++) { const p = j / nC * Math.PI * 2; const rr = r + wall; pos.push(rr * Math.sin(p) * 1.25, cy + rr * Math.cos(p) * ey, cz + rr * Math.cos(p) * ez); }
  }
  for (let i = 0; i < nU; i++) for (let j = 0; j < nC; j++) { const a = i * nC + j, b = i * nC + (j + 1) % nC, c = a + nC, d = b + nC; idx.push(a, c, b, b, c, d); }
  const ends = [0, nU]; for (const e of ends) { const ci = pos.length / 3; const [cy, cz] = voluteCentre(e / nU); pos.push(0, cy, cz); for (let j = 0; j < nC; j++) { const a = e * nC + j, b = e * nC + (j + 1) % nC; e === 0 ? idx.push(ci, a, b) : idx.push(ci, b, a); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- parts ----------
const parts = [
  {
    id: 'casing', tag: '1', name: T('เรือนปั๊มแบบ volute (Volute casing)', 'Volute casing'),
    func: T('รับของเหลวจาก impeller แล้วเปลี่ยนความเร็วเป็นความดันในช่องก้นหอย (volute) ก่อนส่งออก discharge ขาของเรือนวางบนฐาน (ขนาด D, 2E₁ ตาม ASME B73.1M Table 1) และเรือนยังต่อกับท่ออยู่ระหว่างถอดซ่อมแบบ back pull-out',
      'Collects liquid from the impeller and converts velocity to pressure in the spiral volute before the discharge. Its feet sit on the baseplate (dimensions D, 2E₁ per ASME B73.1M Table 1), and it stays connected to the piping during back pull-out maintenance.'),
    funcRef: T('Karassik et al. (2008), pp. 2.249, 2.252 (Table 1); ASME B73.1M-1991, §4.3.3–4.3.4, p. 6, Table 1, p. 2', 'Karassik et al. (2008), pp. 2.249, 2.252 (Table 1); ASME B73.1M-1991, §4.3.3–4.3.4, p. 6, Table 1, p. 2'),
    note: T('ช่องก้นหอยเริ่มที่ลิ้น volute (cutwater/tongue) ใกล้ขอบนอกใบพัด ถ้าลิ้นอยู่ใกล้ใบพัดเกินไปจะเกิดแรงดันกระเพื่อมที่ความถี่ใบพัด (Karassik et al. 2008, pp. 2.252, 2.234)', 'The volute starts at the tongue (cutwater) close to the impeller rim; a tongue too close to the impeller gives strong pressure pulsations at vane-pass frequency (Karassik et al. 2008, pp. 2.252, 2.234).'),
    dimRef: T(R.b73.th + ' ส่วนเส้นผ่านศูนย์กลาง volute และความหนาเป็นสัดส่วนเชิงภาพ', R.b73.en + '; volute diameter and wall are visual'), explode: [-0.30, 0, 0],
    build(T3) {
      const m = mats(T3).casing, g = new T3.Group();
      g.add(mesh(T3, lathe(T3, [[xs, 0.0395], [xs, 0.052], [-0.045, 0.052], [-0.032, 0.085], [-0.026, VOL.R3 + 0.006], [-0.016, VOL.R3 + 0.02], [-0.016, 0.0495], [-0.024, 0.044], [-0.034, 0.0395], [xs, 0.0395]]), m));
      g.add(mesh(T3, voluteGeo(T3, 0.006), m)); g.add(mesh(T3, flip(voluteGeo(T3, 0)), m));
      g.add(mesh(T3, lathe(T3, [[-0.017, VOL.R3 + 0.02], [-0.017, VOL.R3 + 0.03], [0.022, VOL.R3 + 0.03], [0.022, VOL.R3 + 0.02], [-0.017, VOL.R3 + 0.02]]), m));
      const [ty, tz] = voluteCentre(1); // throat → discharge nozzle (turned to the vertical centreline)
      const path = new T3.CatmullRomCurve3([new T3.Vector3(0, ty, tz), new T3.Vector3(0, ty + 0.05, tz * 0.55), new T3.Vector3(0, X - 0.08, 0.004), new T3.Vector3(0, X - 0.02, 0)]);
      g.add(mesh(T3, new T3.TubeGeometry(path, 40, 0.036, 24, false), m)); g.add(mesh(T3, flip(new T3.TubeGeometry(path, 40, 0.029, 24, false)), m));
      const fl = flange(T3, FL2, 0, m, 0.0265); fl.rotation.z = Math.PI / 2; fl.position.set(0, YS + X - FL2.t, 0); g.add(fl); // 2 in discharge flange
      const fs = flange(T3, FL3, xs, m, 0.0395); fs.position.y = YS; g.add(fs);                                           // 3 in suction flange
      for (const s of [-1, 1]) { g.add(box(T3, 0.07, D - 0.11, 0.05, m, [0.0, YS - D + (D - 0.11) / 2, s * E1])); g.add(box(T3, 0.11, 0.016, 0.07, m, [0.0, YS - D + 0.008, s * E1])); }
      return g;
    },
  },
  {
    id: 'impeller', tag: '2', name: T('ใบพัดแบบปิด (Closed impeller)', 'Closed impeller'), spin: true, noCut: true,
    func: T('ใบพัดหมุนส่งพลังงานให้ของเหลว ใบพัดเหวี่ยงของเหลวออกที่ขอบนอกด้วยความเร็วสูง เป็นแบบปิด (enclosed) ที่มี shroud ปิดทางน้ำทั้งสองข้าง',
      'Adds energy to the liquid: the rotating vanes discharge it at the impeller periphery at a higher velocity. An enclosed impeller, with shrouds enclosing the waterways on both sides.'),
    funcRef: T('Karassik et al. (2008), pp. 2.249–2.250, 2.252 (Table 1)', 'Karassik et al. (2008), pp. 2.249–2.250, 2.252 (Table 1)'),
    dimRef: T('เส้นผ่านศูนย์กลางระบุ 8 in ตามขนาด 3×2×8 (ASME B73.1M Table 1) รูปใบเป็นสัดส่วนเชิงภาพ', 'Nominal diameter 8 in from size 3×2×8 (ASME B73.1M Table 1); vane shape is visual'),
    explode: [-0.14, 0, 0],
    build(T3) {
      const m = mats(T3).bronze, g = new T3.Group();
      g.add(mesh(T3, lathe(T3, [[0.008, 0.018], [0.008, RIMP], [0.013, RIMP], [0.013, 0.018], [0.008, 0.018]]), m));               // back shroud
      g.add(mesh(T3, lathe(T3, [[-0.012, 0.034], [-0.006, 0.06], [-0.003, RIMP], [0.001, RIMP], [-0.002, 0.06], [-0.008, 0.0375], [-0.028, 0.0375], [-0.028, 0.034], [-0.012, 0.034]]), m)); // front shroud + eye neck
      g.add(mesh(T3, lathe(T3, [[-0.002, 0.012], [-0.002, 0.026], [0.03, 0.026], [0.03, 0.012], [-0.002, 0.012]]), m));            // hub
      for (let i = 0; i < 6; i++) {
        const sh = new T3.Shape(), a0 = i / 6 * Math.PI * 2, pts = [];
        for (let k = 0; k <= 12; k++) { const t = k / 12, r = 0.03 + (RIMP - 0.031) * t, a = a0 - 1.1 * t; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
        const th = 0.0045; pts.forEach(([y, z], k) => k ? sh.lineTo(y, z) : sh.moveTo(y, z));
        for (let k = 12; k >= 0; k--) { const t = k / 12, r = 0.03 + (RIMP - 0.031) * t, a = a0 - 1.1 * t + th / r; sh.lineTo(r * Math.cos(a), r * Math.sin(a)); }
        const vg = new T3.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }); vg.rotateY(Math.PI / 2); vg.translate(-0.003, 0, 0);
        g.add(mesh(T3, vg, m));
      }
      return g;
    },
  },
  {
    id: 'cwr', tag: '7', name: T('แหวนกันสึกฝั่งเรือน (Casing wear ring; Table 1: Casing ring)', 'Casing wear ring (Table 1: Casing ring)'),
    func: T('แหวนที่เปลี่ยนได้รอบตาใบพัด จำกัดการรั่วภายในจากด้านส่งกลับด้านดูด เมื่อแหวนสึกการรั่วเพิ่มและสมรรถนะลดลง ควรเปลี่ยนเมื่อช่องว่างเพิ่มเป็นสองเท่าของค่าเดิม ค่าช่องว่างต่ำสุดตาม API 610 ที่เส้นผ่านศูนย์กลาง 80–89.99 mm คือ 0.33 mm',
      'Replaceable ring around the impeller eye that limits internal leakage from discharge back to suction. As the rings wear, leakage rises and performance falls off; replace when the nominal clearance has doubled. API 610 minimum diametral clearance for 80–89.99 mm is 0.33 mm.'),
    funcRef: T('Karassik et al. (2008), pp. 2.130–2.131; API 610 10th ed. (2004), Table 5, p. 34', 'Karassik et al. (2008), pp. 2.130–2.131; API 610 10th ed. (2004), Table 5, p. 34'),
    explode: [-0.21, 0.06, 0],
    build(T3) { return group(T3, mesh(T3, ringX(T3, 0.0411, 0.0475, -0.030, -0.014), mats(T3).ring)); },
  },
  {
    id: 'gasket', tag: '', name: T('ปะเก็นระหว่างเรือนกับฝาปิด (Joint ring)', 'Casing joint ring'),
    func: T('ซีลรอยต่อระหว่าง volute casing กับ casing cover เมื่อแยกเรือนออกให้ตรวจผิวหน้าปะเก็น', 'Seals the joint between volute casing and casing cover; the gasket face is inspected when the casing is separated.'),
    funcRef: T('Girdhar และ Moniz (2005), p. 165', 'Girdhar & Moniz (2005), p. 165'),
    explode: [-0.06, 0.09, 0], build(T3) { return group(T3, mesh(T3, ringX(T3, VOL.R3 + 0.019, VOL.R3 + 0.029, 0.022, 0.025), mats(T3).gasket)); },
  },
  {
    id: 'cover', tag: '11', name: T('ฝาปิดเรือนปั๊ม (Casing cover; Table 1: Stuffing box cover)', 'Casing cover (Table 1: Stuffing box cover)'),
    func: T('ส่วนที่อยู่นิ่งที่ปิดด้านหลังของ volute casing และเป็นห้องบรรจุ seal (stuffing box cover)', 'Stationary part that closes the back of the volute casing and houses the seal (stuffing box cover).'),
    funcRef: T('Karassik et al. (2008), p. 2.249; Girdhar และ Moniz (2005), pp. 165–166', 'Karassik et al. (2008), p. 2.249; Girdhar & Moniz (2005), pp. 165–166'),
    explode: [0.06, 0, 0],
    build(T3) { return group(T3, mesh(T3, lathe(T3, [[0.025, 0.031], [0.025, VOL.R3 + 0.029], [0.037, VOL.R3 + 0.029], [0.037, 0.06], [0.095, 0.052], [0.095, 0.030], [0.04, 0.030], [0.04, 0.031], [0.025, 0.031]]), mats(T3).casing)); },
  },
  {
    id: 'seal', tag: '89', name: T('ซีลกล (Mechanical seal)', 'Mechanical seal'), noCut: true,
    func: T('กันของเหลวรั่วตามเพลาที่ทะลุเรือนปั๊ม ส่วนหัวที่หมุน (rotary head) อยู่บนปลอกเพลาและถอดออกพร้อมปลอก ตรวจหน้าสัมผัสหลักและซีลรอง (O-ring, ปะเก็น)', 'Prevents leakage where the shaft passes through the casing. The rotary head sits on the shaft sleeve and comes off with it; check the primary seal face and secondary seals (O-rings, gaskets).'),
    funcRef: T('Girdhar และ Moniz (2005), p. 166', 'Girdhar & Moniz (2005), p. 166'),
    explode: [0.14, 0.07, 0],
    build(T3) { const M_ = mats(T3); return group(T3, mesh(T3, ringX(T3, 0.0205, 0.028, 0.05, 0.058), M_.ceramic), mesh(T3, ringX(T3, 0.0205, 0.027, 0.058, 0.066), M_.carbon), mesh(T3, ringX(T3, 0.0205, 0.026, 0.066, 0.086), M_.steel)); },
  },
  {
    id: 'sleeve', tag: '14', name: T('ปลอกเพลา (Shaft sleeve)', 'Shaft sleeve'), spin: true, noCut: true,
    func: T('ปลอกสวมบนเพลาช่วงที่ผ่าน seal chamber เวลาซ่อมจะดึงออกมาพร้อมส่วนหัวที่หมุนของ seal', 'Sleeve on the shaft where it passes through the seal chamber; pulled out with the rotary head of the seal at overhaul.'), funcRef: T('Karassik et al. (2008), p. 2.252 (Table 1); ASME B73.1M-1991, §4.5, p. 6; Girdhar และ Moniz (2005), p. 166', 'Karassik et al. (2008), p. 2.252 (Table 1); ASME B73.1M-1991, §4.5, p. 6; Girdhar & Moniz (2005), p. 166'),
    explode: [0.20, -0.06, 0], build(T3) { return group(T3, mesh(T3, ringX(T3, 0.0165, 0.0205, 0.026, 0.11), mats(T3).steel)); },
  },
  {
    id: 'nut', tag: '24', name: T('น็อตยึดใบพัด (Impeller nut)', 'Impeller nut'), spin: true, noCut: true,
    func: T('ยึดใบพัดเข้ากับปลายเพลา คลายออกก่อนดึงใบพัด', 'Locks the impeller on the shaft end; opened before the impeller is removed.'),
    funcRef: T('Girdhar และ Moniz (2005), p. 166', 'Girdhar & Moniz (2005), p. 166'),
    explode: [-0.22, -0.05, 0], build(T3) { const g = new T3.CylinderGeometry(0.019, 0.019, 0.016, 6); g.rotateZ(-Math.PI / 2); g.translate(-0.012, 0, 0); return group(T3, mesh(T3, g, mats(T3).steel)); },
  },
  {
    id: 'shaft', tag: '6', name: T('เพลาปั๊ม (Pump shaft)', 'Pump shaft'), spin: true, noCut: true,
    func: T('ส่งแรงบิดจากมอเตอร์ผ่าน coupling ไปยังใบพัด รองรับด้วยแบริ่ง 2 ชุดใน bearing bracket', 'Transmits torque from the motor through the coupling to the impeller; carried by two bearings in the bearing bracket.'), funcRef: R.k21,
    dimRef: T('ความยาว CP และ Ø ปลายเพลา U = 1⅛ in จาก ASME B73.1M Table 1 ส่วนขั้นเพลาอื่นและร่องลิ่มปลายเพลาเป็นสัดส่วนเชิงภาพ', 'Length CP and drive-end diameter U = 1⅛ in from ASME B73.1M Table 1; other steps and the drive-end keyway are visual'),
    explode: [0.34, -0.02, 0],
    build(T3) { return group(T3, mesh(T3, lathe(T3, [[-0.004, 0], [-0.004, 0.0115], [0.026, 0.0125], [0.026, 0.0165], [0.115, 0.0165], [0.115, 0.0175], [0.43, 0.0175], [0.43, 1.125 * IN / 2], [xShaftEnd, 1.125 * IN / 2], [xShaftEnd, 0], [-0.004, 0]]), mats(T3).steel),
      box(T3, 0.085, 0.004, 0.0075, mats(T3).black, [xShaftEnd - 0.0425, YS + 1.125 * IN / 2 - 0.0012, 0])); },
  },
  {
    id: 'bracket', tag: '19', name: T('โครงรองรับแบริ่ง (Bearing bracket; Table 1: Frame)', 'Bearing bracket (Table 1: Frame)'),
    func: T('รองรับเพลาและแบริ่ง ยึดเข้ากับ casing cover เป็นชุด back pull-out ที่ถอดออกได้โดยไม่ต้องปลดท่อดูดและท่อส่ง', 'Carries the shaft and bearings; bolted to the casing cover to form the back pull-out unit that comes out without disconnecting the suction or discharge piping.'),
    funcRef: R.kar, dimRef: T('ความยาวพอดีกับเพลา CP และระยะขา F ตาม ASME B73.1M Table 1 ส่วนเส้นผ่านศูนย์กลางเป็นสัดส่วนเชิงภาพ', 'Length fits the shaft length CP and the foot position F of ASME B73.1M Table 1; the diameters are visual'), explode: [0.30, 0.10, 0],
    build(T3) { const m = mats(T3).frame; return group(T3, mesh(T3, lathe(T3, [[0.095, 0.06], [0.095, 0.12], [0.11, 0.12], [0.15, 0.08], [0.43, 0.08], [0.43, 0.035], [0.415, 0.035], [0.415, 0.07], [0.15, 0.07], [0.11, 0.105], [0.105, 0.06], [0.095, 0.06]]), m)); },
  },
  {
    id: 'bearings', tag: '16 / 18', name: T('แบริ่ง (Bearings)', 'Bearings'), noCut: true,
    func: T('แบริ่งด้านใน (inboard) และด้านนอก (outboard) รองรับเพลา เมื่อถอดซ่อมให้ตรวจความขรุขระและวัด endplay ของเพลา ควรอยู่ประมาณ 0.02–0.07 mm', 'Inboard and outboard bearings carry the shaft. On overhaul, check them for roughness and measure the shaft endplay, about 0.02–0.07 mm.'),
    funcRef: T('Girdhar และ Moniz (2005), p. 166', 'Girdhar & Moniz (2005), p. 166'),
    explode: [0.24, -0.11, 0],
    build(T3) { const s = mats(T3).steel; return group(T3, mesh(T3, ringX(T3, 0.0176, 0.036, 0.16, 0.183), s), mesh(T3, ringX(T3, 0.0176, 0.036, 0.385, 0.425), s)); },
  },
  {
    id: 'foot', tag: '', name: T('ขารองรับ (Support foot)', 'Support foot'),
    func: T('รองรับ bearing bracket บนฐาน ห่างจากแนวท่อส่ง F = 12.5 in ระยะระหว่างน็อตยึดขา 2E₂ = 7¼ in', 'Supports the bearing bracket on the baseplate, F = 12.5 in from the discharge centreline; its hold-down bolts are 2E₂ = 7¼ in apart.'),
    funcRef: R.b73, dimRef: R.b73,
    explode: [0.30, -0.16, 0],
    build(T3) { const m = mats(T3).frame, h = YS - 0.08 - (YS - D); return group(T3, box(T3, 0.05, h, 0.10, m, [F, YS - D + h / 2, 0]), box(T3, 0.09, 0.016, 0.225, m, [F, YS - D + 0.008, 0])); },
  },
  {
    id: 'oiler', tag: '125', name: T('ถ้วยน้ำมันหล่อลื่น (Table 1: Grease (oil) cup)', 'Oil cup (Table 1: Grease (oil) cup)'),
    func: T('ถ้วยเติมน้ำมันหล่อลื่นแบริ่ง ตรวจสภาพและระดับน้ำมันเป็นส่วนหนึ่งของการตรวจก่อนถอดปั๊ม', 'Lubricating oil cup for the bearings; oil condition and level are checked before the pump is removed.'),
    funcRef: T('Karassik et al. (2008), p. 2.252 (Table 1, item 125); Girdhar และ Moniz (2005), p. 165', 'Karassik et al. (2008), p. 2.252 (Table 1, item 125); Girdhar & Moniz (2005), p. 165'), explode: [0.30, 0.18, 0.10],
    build(T3) { const M_ = mats(T3); const g = new T3.Group();
      const c = new T3.Mesh(new T3.CylinderGeometry(0.018, 0.018, 0.06, 24), M_.glass); c.position.set(0.25, YS - 0.03, 0.105); g.add(c);
      const st = new T3.Mesh(new T3.CylinderGeometry(0.006, 0.006, 0.05, 12), M_.brass); st.rotation.x = Math.PI / 2; st.position.set(0.25, YS - 0.06, 0.09); g.add(st);
      const sg = new T3.Mesh(new T3.CylinderGeometry(0.012, 0.012, 0.008, 24), M_.glass); sg.rotation.x = Math.PI / 2; sg.position.set(0.33, YS - 0.03, 0.083); g.add(sg); return g; },
  },
  {
    id: 'drain', tag: '', name: T('ปลั๊กระบาย (Screw plug / drain)', 'Screw plug (drain)'),
    func: T('จุดระบายของเหลวออกจากเรือนปั๊มเพื่อปล่อยพลังงานสะสม (ความดัน) ก่อนถอดซ่อม', 'Drain point used to empty the casing and relieve stored pressure before dismantling.'), funcRef: T('29 CFR 1910.147(d)(5), p. 493', '29 CFR 1910.147(d)(5), p. 493'),
    explode: [-0.30, -0.08, 0], build(T3) { const g = new T3.CylinderGeometry(0.008, 0.008, 0.03, 6); const o = mesh(T3, g, mats(T3).red, [-0.0, YS - VOL.R3 - 0.035, -0.02]); return group(T3, o); },
  },
  {
    id: 'hubP', tag: '44', noCut: true, name: T('ดุมคัปปลิงฝั่งปั๊ม (Table 1: Coupling (pump half))', 'Coupling hub, pump side (Table 1: Coupling (pump half))'), spin: true,
    func: T('คัปปลิงครึ่งฝั่งปั๊ม ยึดกับปลายเพลาปั๊ม', 'Coupling pump half, fixed on the pump shaft end.'),
    funcRef: R.k21, explode: [0.40, 0, 0],
    build(T3) { const s_ = mats(T3).steel; return group(T3, mesh(T3, cylX(T3, 0.045, xShaftEnd - 0.045, xShaftEnd - 0.008), s_), mesh(T3, cylX(T3, 0.058, xShaftEnd - 0.008, xShaftEnd), s_), bolts(T3, xShaftEnd - 0.014, xShaftEnd - 0.008, 0.050, 6, mats(T3).black)); },
  },
  {
    id: 'spacer', tag: '', noCut: true, name: T('ตัวคั่นคัปปลิง (Coupling spacer)', 'Coupling spacer'), spin: true,
    func: T('ชิ้นกลางของคัปปลิงที่คร่อมช่องว่างระหว่างปลายเพลาปั๊มกับเพลามอเตอร์ (HT ≥ 3.5 in สำหรับปั๊ม ASME B73.1) ถอด spacer ออกแล้วดึงชุด back pull-out ได้โดยไม่ต้องย้ายมอเตอร์ หมายเหตุ: ปั๊ม API OH2 ใช้ spacer ยาวอย่างน้อย 5 in',
      'Middle piece spanning the gap between pump and motor shaft ends (HT ≥ 3.5 in for an ASME B73.1 pump). With the spacer out, the back pull-out unit comes out without moving the motor. Note: API OH2 pumps use a spacer of at least 5 in.'),
    funcRef: T('ASME B73.1M-1991, Table 2, p. 4 (HT); Karassik et al. (2008), p. 12.170 (API OH2, 5 in)', 'ASME B73.1M-1991, Table 2, p. 4 (HT); Karassik et al. (2008), p. 12.170 (API OH2, 5 in)'),
    dimRef: T('ช่องว่าง HT = 3.5 in (ASME B73.1M Table 2, ค่าต่ำสุด) ส่วน flange เป็นสัดส่วนเชิงภาพ', 'Gap HT = 3.5 in (ASME B73.1M Table 2, minimum); flanges are visual'), explode: [0.50, 0.12, 0],
    build(T3) { const s_ = mats(T3).steel; return group(T3, mesh(T3, cylX(T3, 0.058, xShaftEnd + 0.001, xShaftEnd + 0.009), s_),
      mesh(T3, cylX(T3, 0.026, xShaftEnd + 0.009, xShaftEnd + HT - 0.009), s_), mesh(T3, cylX(T3, 0.058, xShaftEnd + HT - 0.009, xShaftEnd + HT - 0.001), s_),
      bolts(T3, xShaftEnd + 0.009, xShaftEnd + 0.015, 0.050, 6, mats(T3).black), bolts(T3, xShaftEnd + HT - 0.015, xShaftEnd + HT - 0.009, 0.050, 6, mats(T3).black, 0.0055, Math.PI / 6)); },
  },
  {
    id: 'hubM', tag: '42', noCut: true, name: T('ดุมคัปปลิงฝั่งมอเตอร์ (Table 1: Coupling (driver half))', 'Coupling hub, motor side (Table 1: Coupling (driver half))'), spin: true,
    func: T('ดุมที่ยึดกับเพลามอเตอร์ อยู่กับมอเตอร์ตลอดการถอดแบบ back pull-out', 'Hub on the motor shaft; stays with the motor during back pull-out.'), funcRef: T('Karassik et al. (2008), pp. 2.252, 12.170', 'Karassik et al. (2008), pp. 2.252, 12.170'), explode: [0.60, 0, 0],
    build(T3) { const s_ = mats(T3).steel; const x = xShaftEnd + HT; return group(T3, mesh(T3, cylX(T3, 0.058, x, x + 0.008), s_), mesh(T3, cylX(T3, 0.045, x + 0.008, x + 0.045), s_), bolts(T3, x + 0.008, x + 0.014, 0.050, 6, mats(T3).black, 0.0055, Math.PI / 6)); },
  },
  {
    id: 'guard', tag: '', noCut: true, name: T('ฝาครอบคัปปลิง (Coupling guard)', 'Coupling guard'),
    func: T('ครอบชิ้นที่หมุนของคัปปลิงไม่ให้เป็นอันตรายต่อผู้ปฏิบัติงาน', 'Guards the revolving coupling so that it presents no hazard to people.'),
    funcRef: T('29 CFR 1910.219(i)(2), p. 664', '29 CFR 1910.219(i)(2), p. 664'), dimRef: T('รูปทรงและขนาดเป็นเชิงภาพ ฝาครอบจริงแยกเป็นส่วนเพื่อให้ถอดออกได้', 'Shape and size are visual; a real guard is split so that it can be lifted off'), explode: [0.50, 0.30, 0],
    build(T3) { const L_ = HT + 0.11; const g = new T3.CylinderGeometry(0.085, 0.085, L_, 48, 1, true); g.rotateZ(-Math.PI / 2); g.translate(xShaftEnd - 0.05 + L_ / 2, YS, 0);
      const m = new T3.Mesh(g, mats(T3).guard); m.renderOrder = 3; return group(T3, m); },
  },
  {
    id: 'motor', tag: '', noCut: true, name: T('มอเตอร์ไฟฟ้า (Electric motor)', 'Electric motor'),
    func: T('ต้นกำลังขับปั๊ม เมื่อใช้ spacer coupling มอเตอร์ยึดอยู่กับฐานต่อไปได้ขณะดึงชุด back pull-out ออก', 'Drives the pump. With a spacer coupling the motor can stay bolted to the baseplate while the back pull-out unit is removed.'),
    funcRef: R.kar, dimRef: T('ขนาดตามแบบมอเตอร์ TEFC โครง 184T (Nidec Motor 07-2807, 2014: C 16.09, P 9.34, O 9.25, D 4.50, 2E 7.50, 2F 5.50, AB 7.88 in) การเลือกโครง 184T และแท่นรองใต้ขามอเตอร์เป็นการจัดของผู้จัดทำ ครีบและรูปฝาครอบพัดลมเป็นสัดส่วนเชิงภาพ',
      'Sizes from a TEFC 184T motor drawing (Nidec Motor 07-2807, 2014: C 16.09, P 9.34, O 9.25, D 4.50, 2E 7.50, 2F 5.50, AB 7.88 in). Choosing frame 184T and the riser under the motor feet are the author’s arrangement; fins and fan-cover shape are visual'), explode: [0.66, 0, 0],
    build(T3) { const M_ = mats(T3), g = new T3.Group(), m = M_.motor, x0 = xShaftEnd + HT, xe = x0 + MO.C, xb = x0 + MO.N, r = MO.P / 2, yF = YS - MO.D;
      g.add(mesh(T3, cylX(T3, MO.U / 2, x0, xb + 0.01), M_.steel));
      const xf = xe - 0.30 * MO.C;                                                      // front end of the fan cover (scaled from the drawing's side view)
      g.add(mesh(T3, lathe(T3, [[xb, 0], [xb, 0.045], [xb + 0.012, 0.07], [xb + 0.03, r * 0.90], [xf, r * 0.90], [xf, 0], [xb, 0]]), m));      // end bracket and frame
      g.add(mesh(T3, lathe(T3, [[xf + 0.002, 0], [xf + 0.002, r * 0.985], [xe - 0.022, r * 0.97], [xe - 0.006, r * 0.88], [xe, r * 0.78], [xe, 0], [xf + 0.002, 0]]), m)); // fan cover
      const fins = [], n = 44; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, f = new T3.BoxGeometry(xf - xb - 0.045, r * 0.13, 0.003); f.translate((xb + 0.035 + xf) / 2, r * 0.935, 0); f.rotateX(a); fins.push(f); }
      g.add(mesh(T3, mergeGeometries(fins), m));
      const xh = x0 + MO.NW + MO.BA, xm = xh + MO.F2 / 2;                               // first foot hole, middle of the feet
      for (const s_ of [-1, 1]) { g.add(box(T3, MO.B, MO.G, 0.0396, m, [xm, yF + MO.G / 2, s_ * (MO.A / 2 - 0.0198)])); g.add(box(T3, MO.B * 0.8, 0.045, 0.022, m, [xm, yF + 0.030, s_ * (MO.E2 / 2 - 0.014)])); }
      g.add(box(T3, 0.105, 0.105, MO.AB - r + 0.012, m, [xm, YS + 0.004, (MO.AB + r - 0.012) / 2]));                                              // conduit box on the side, as on the drawing
      const eye = new T3.TorusGeometry(0.017, 0.005, 10, 24); eye.rotateY(Math.PI / 2); eye.translate(xm, MO.O - MO.D + MO.T - 0.022, 0); g.add(mesh(T3, eye, M_.steel));   // eyebolt, top at O − D + T
      { const st = new T3.CylinderGeometry(0.007, 0.011, 0.022, 16); st.translate(xm, r + 0.006, 0); g.add(mesh(T3, st, M_.steel)); }
      for (const s_ of [-1, 1]) g.add(box(T3, MO.B + 0.03, yF - HG, 0.055, M_.base, [xm, HG + (yF - HG) / 2, s_ * MO.E2 / 2]));                    // riser under each pair of feet
      return g; },
  },
  {
    id: 'base', tag: '', noCut: true, name: T('ฐานแท่นปั๊ม (Baseplate)', 'Baseplate'),
    func: T('ฐานแข็งแรงที่รองรับปั๊มและมอเตอร์ให้อยู่ในแนวศูนย์เดียวกัน ยึดกับฐานราก', 'Rigid frame that keeps pump and motor aligned and is grouted to the foundation.'),
    funcRef: R.b73base, dimRef: R.b73base, explode: [0, -0.08, 0],
    build(T3) { const m = mats(T3).base, x0 = -HLP; const g = new T3.Group();
      g.add(box(T3, HB, 0.012, 15 * IN, m, [x0 + HB / 2, HG - 0.006, 0]));
      for (const s_ of [-1, 1]) g.add(box(T3, HB, HG - 0.012, 0.012, m, [x0 + HB / 2, (HG - 0.012) / 2, s_ * (15 * IN / 2 - 0.006)]));
      return g; },
  },
  {
    id: 'piping', tag: '', dimRef: T('หน้าแปลน 3 in และ 2 in Class 150 ตาม ASME B16.5 (ผ่านตาราง Projectmaterials) ความยาวท่อเป็นสัดส่วนเชิงภาพ', '3 in and 2 in Class 150 flanges per ASME B16.5 (via the Projectmaterials table); pipe lengths are visual'), name: T('ท่อดูดและท่อส่ง (Suction and discharge piping)', 'Suction and discharge piping'),
    func: T('ท่อยังต่ออยู่กับ volute casing ระหว่างการถอดแบบ back pull-out ท่อในโมเดลมีขนาด 80 mm เท่ากับท่อทั้งเส้นใน Example 20.8', 'The piping stays connected to the volute casing during back pull-out. The modelled line is 80 mm, the size of the whole line in Example 20.8.'),
    funcRef: T('Karassik et al. (2008), p. 12.170; Towler และ Sinnott (2022), Ex 20.8, p. 980', 'Karassik et al. (2008), p. 12.170; Towler & Sinnott (2022), Ex 20.8, p. 980'), explode: [-0.30, 0, 0],
    build(T3) { const m = mats(T3).pipe, g = new T3.Group();
      g.add(mesh(T3, ringX(T3, 0.0395, 0.0445, xs - 0.40, xs - 0.02), m)); const f = flange(T3, FL3, xs - FL3.t, m, 0.0395); f.position.y = YS; g.add(f); const b3 = studs(T3, FL3, xs - FL3.t, mats(T3).black); b3.position.y = YS; g.add(b3);
      const dg = ringX(T3, 0.0265, 0.0305, 0, 0.30); dg.rotateZ(Math.PI / 2); const d = new T3.Mesh(dg, m); d.position.set(0, YS + X + 0.002, 0); g.add(d);
      const f2 = flange(T3, FL2, 0, m, 0.0265); f2.rotation.z = Math.PI / 2; f2.position.set(0, YS + X, 0); g.add(f2); const b2 = studs(T3, FL2, 0, mats(T3).black); b2.rotation.z = Math.PI / 2; b2.position.set(0, YS + X - FL2.t, 0); g.add(b2); return g; },
  },
  {
    id: 'iwr', tag: '8', name: T('แหวนกันสึกฝั่งใบพัด (Impeller wear ring; Table 1: Impeller ring)', 'Impeller wear ring (Table 1: Impeller ring)'), spin: true, noCut: true,
    func: T('แหวนบนคอตาใบพัดที่หมุนคู่กับ casing wear ring เมื่อแหวนสึก การรั่วภายในเพิ่มและสมรรถนะปั๊มลดลง', 'Ring on the impeller eye neck running inside the casing wear ring; as the rings wear, leakage rises and pump performance falls off.'),
    funcRef: T('Karassik et al. (2008), pp. 2.130, 2.252', 'Karassik et al. (2008), pp. 2.130, 2.252'), explode: [-0.17, -0.07, 0],
    build(T3) { return group(T3, mesh(T3, ringX(T3, 0.0375, 0.0409, -0.028, -0.016), mats(T3).ring)); },
  },
  {
    id: 'key', tag: '32', name: T('ลิ่มใบพัด (Impeller key)', 'Impeller key'), spin: true, noCut: true,
    func: T('ลิ่มยึดใบพัดกับเพลา', 'Keys the impeller to the shaft.'), funcRef: R.k21, explode: [-0.05, 0.10, 0],
    build(T3) { const o = mesh(T3, new T3.BoxGeometry(0.03, 0.004, 0.006), mats(T3).steel, [0.012, YS + 0.0125, 0]); return group(T3, o); },
  },
  {
    id: 'lipseal', tag: '', name: T('ซีลน้ำมันแบริ่ง (Lip seal)', 'Bearing lip seal'), noCut: true,
    func: T('ซีลน้ำมันที่ปลาย bearing bracket ตรวจบริเวณที่ lip seal สัมผัสเพลา ถ้าเสียหายต้องซ่อมหรือใส่ปลอก', 'Oil seal at the ends of the bearing bracket; the lip-seal area on the shaft is inspected and repaired or sleeved if damaged.'), funcRef: T('Girdhar และ Moniz (2005), p. 172', 'Girdhar & Moniz (2005), p. 172'), explode: [0.36, 0.06, 0],
    build(T3) { const c = mats(T3).carbon; return group(T3, mesh(T3, ringX(T3, 0.0176, 0.026, 0.100, 0.106), c), mesh(T3, ringX(T3, 0.0145, 0.026, 0.431, 0.437), c)); },
  },
];

// ---------- flow paths (suction → eye → vanes → volute → discharge) ----------
function flowPaths() {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const u0 = k / 5, pts = [[xs - 0.35, YS, 0], [xs, YS, 0], [-0.03, YS, 0], [-0.005, YS, 0]];
    const [y0, z0] = voluteCentre(u0); pts.push([0, YS + y0 * 0.62, z0 * 0.62]);
    for (let u = u0; u <= 1.0001; u += 0.08) { const [y, z] = voluteCentre(Math.min(u, 1)); pts.push([0, YS + y, z]); }
    const [ty, tz] = voluteCentre(1); pts.push([0, YS + ty + 0.05, tz * 0.55], [0, YS + X - 0.05, 0], [0, YS + X + 0.30, 0]);
    out.push({ pts, color: 0x2563eb, n: 34 });
  }
  return out;
}

// ---------- field disassembly (real work order) ----------
const BPO = ['cover', 'seal', 'sleeve', 'shaft', 'bracket', 'bearings', 'foot', 'oiler', 'impeller', 'iwr', 'nut', 'key', 'lipseal', 'hubP'];
const GM = (pg) => T('Girdhar และ Moniz (2005), ' + pg, 'Girdhar & Moniz (2005), ' + pg);
const S2 = (...x) => T(x.join('; ').replace(/ & /g, ' และ ').replace(/ and /g, ' และ '), x.join('; ')), OS = '29 CFR 1910.147', PB = 'Perez & Bloch (2022), ', GI = 'Girdhar & Moniz (2005), ', KR = 'Karassik et al. (2008), ';
const LIFT = [HT - 0.01, 0.32, 0.18];     // where the back pull-out unit stands while it is worked on
const fieldNote = T('ลำดับขั้นจัดโดยผู้จัดทำ งานถอดและประกอบตาม Girdhar และ Moniz (2005) การหยุดและเริ่มเดินตาม Perez และ Bloch (2022) การตัดพลังงานตาม 29 CFR 1910.147 วาล์วกับกุญแจของวาล์ว ท่อ vent ท่อช่วย แผ่น blind และมาตรความดันไม่ได้วาด ป้ายในภาพแทนกุญแจที่สวิตช์มอเตอร์ งานจริงต้องทำตามใบอนุญาตและคู่มือของปั๊มตัวนั้น', 'The order is the author’s. Dismantling and assembly follow Girdhar & Moniz (2005), shutdown and start-up Perez & Bloch (2022), energy isolation 29 CFR 1910.147. The valves and their locks, the vent, the auxiliary lines, the blinds and the gauges are not drawn; the tag in the picture stands for the lock on the motor switch. Real work follows the permit and the manual of the pump.');
const fieldSteps = [
  { loto: true, highlight: ['motor'], title: T('1. หยุดปั๊ม ล็อกมอเตอร์ แล้วลองเดิน', '1. Stop the pump, lock out the motor and try it'),
    text: T('แจ้งผู้เกี่ยวข้อง ถ้ามีปั๊มสำรองให้เดินแทนก่อน ปิดวาล์วส่งหรือเหลือเปิดประมาณ 5 % แล้วหยุดมอเตอร์ทันที ตัดไฟ คล้องกุญแจและติดป้ายที่สวิตช์มอเตอร์ จากนั้นลองกดเดิน ปั๊มต้องไม่หมุน แล้วบิดสวิตช์กลับไปที่ตำแหน่งหยุด',
      'Tell the people affected. If there is a spare pump, put it on line first. Close the discharge valve or leave it about 5 % open, then stop the motor at once. Switch off the supply and put lock and tag on the motor switch. Now press start: the pump must not turn. Return the control to off.'),
    ref: S2(OS + '(c)(9), (d)(1)–(4), (d)(6), pp. 493–494, App. A, p. 496', PB + 'pp. 120–121', GI + 'p. 165') },
  { loto: true, highlight: ['piping'], title: T('2. ปิดและล็อกวาล์วรอบปั๊ม', '2. Close and lock the valves around the pump'),
    text: T('ปิดวาล์วส่งให้สนิทแล้วปิดวาล์วดูด รวมทั้งท่อ minimum flow และท่อ flush ของ seal ถ้ามีไอน้ำอุ่นท่อ น้ำหล่อเย็น หรือน้ำมัน seal ให้ปิดด้วย คล้องกุญแจและติดป้ายทุกตัว ถ้าของเหลวเป็นพิษหรือไวไฟ วาล์วปิดตัวเดียวไม่พอ ต้องใช้ double block and bleed หรือใส่ blind หลังระบายแล้วในขั้นที่ 3',
      'Shut the discharge valve fully and then the suction valve, as well as any minimum-flow line and seal flush. Shut off steam tracing, cooling water and seal oil if fitted. Lock and tag every one. If the liquid is toxic or flammable, one closed valve is not enough: use double block and bleed, or fit blinds once the pump is drained in step 3.'),
    ref: T('29 CFR 1910.147(d)(3)–(4), p. 493; Perez และ Bloch (2022), p. 121; BP Pakistan (2001), pp. 14–15 (เกณฑ์ใช้ blind กับของเหลวอันตรายเป็นของผู้จัดทำ)', '29 CFR 1910.147(d)(3)–(4), p. 493; Perez & Bloch (2022), p. 121; BP Pakistan (2001), pp. 14–15 (asking for blinds with hazardous liquids is the author’s rule)') },
  { loto: true, moves: [{ parts: ['drain'], by: [0, -0.045, 0.03] }], highlight: ['casing'], title: T('3. ระบายของเหลวและพิสูจน์ว่าไม่มีความดัน', '3. Drain and prove zero pressure'),
    text: T('เปิด vent และจุดระบายไปยังระบบปิดหรือที่ปลอดภัย รอจนของเหลวหยุดไหลทั้งสองจุด ถ้ายังไหลไม่หยุดแสดงว่าวาล์วรั่ว ห้ามเปิดหน้าแปลนใด ให้ปิด คล้องกุญแจ และติดป้ายวาล์วตัวถัดออกไป แล้วระบายใหม่ ของเหลวที่ร้อน เป็นพิษ หรือไวไฟต้องล้างและไล่ก๊าซ เมื่อไม่มีความดันแล้วจึงใส่ blind ที่หน้าแปลนด้านปั๊มของวาล์วที่ล็อกไว้ถ้างานกำหนด เปิดจุดระบายค้างไว้ตลอดงาน',
      'Open vent and drain to a closed system or a safe place and wait until both stop running. If the flow does not stop, a valve is leaking: open no flange, close, lock and tag the next valve further out and drain again. Flush and purge a pump that held hot, toxic or flammable liquid. Only at zero pressure fit blinds at the pump side of the locked valves, if the job calls for them. Leave the drain open for the whole job.'),
    ref: T('29 CFR 1910.147(d)(5)–(6), pp. 493–494; Perez และ Bloch (2022), p. 121 (วิธีดูวาล์วรั่ว การล้าง และลำดับการใส่ blind เป็นของผู้จัดทำ)', '29 CFR 1910.147(d)(5)–(6), pp. 493–494; Perez & Bloch (2022), p. 121 (the leak check, the flushing and the order for blinds are the author’s)') },
  { loto: true, moves: [{ parts: ['guard'], by: [0, 0.30, 0] }, { parts: ['spacer'], by: [0, 0.20, 0] }], title: T('4. ถอดฝาครอบและตัวคั่นคัปปลิง', '4. Remove guard and coupling spacer'),
    text: T('ถอดฝาครอบคัปปลิง วัดแนวศูนย์ไว้เทียบกับตอนประกอบ แล้วถอดตัวคั่นออก ถ้าแนวเสียไปจากครั้งก่อน ให้สงสัยว่าท่อดึงปั๊ม ดุมทั้งสองยังอยู่บนเพลา และมอเตอร์ยังอยู่บนฐาน จากนั้นวัดระยะขยับแนวรัศมีและแนวแกนของเพลาทั้งสอง', 'Take off the coupling guard, record the alignment for comparison in step 14, then take out the spacer. If the alignment has drifted since the last job, suspect pull from the piping. Both hubs stay on their shafts and the motor stays on the baseplate. Then measure the radial and end play of both shafts.'),
    ref: T('Karassik et al. (2008), p. 12.170; Girdhar และ Moniz (2005), p. 165 (การวัดแนวไว้เทียบเป็นขั้นที่ผู้จัดทำเพิ่ม)', 'Karassik et al. (2008), p. 12.170; Girdhar & Moniz (2005), p. 165 (recording the alignment first is the author’s addition)') },
  { loto: true, highlight: ['foot', 'bracket', 'casing'], title: T('5. ถอดท่อช่วย พยุงชุด แล้วคลายน็อตเรือน', '5. Free the auxiliary lines, support the unit, open the casing bolts'),
    text: T('ปล่อยความดันและระบายท่อ flush น้ำหล่อเย็น น้ำมัน seal และสายวัดเท่าที่มีไปยังที่ปลอดภัยก่อน เพราะจุดระบายของเรือนปั๊มไม่ได้ลดความดันในท่อเหล่านี้ แล้วจึงถอดออกและอุดปลายทั้งสองด้าน ระบายน้ำมันแบริ่ง และทำเครื่องหมายคู่บนชิ้นส่วน จากนั้นใช้อุปกรณ์ยกรับน้ำหนักชุดหมุนไว้ก่อน แล้วคลายน็อตเรือนทีละน้อยโดยยืนด้านข้าง เพราะอาจยังมีของเหลวค้างอยู่หลังใบพัดและในห้อง seal สุดท้ายจึงคลายน็อตขารองรับ เรือนปั๊มยังต่อกับท่ออยู่ตามเดิม', 'Relieve the pressure in whatever flush, cooling-water, seal-oil and instrument lines run to the pump and drain them to a safe place, because the casing drain does not relieve them. Then take them off and cap both ends. Drain the bearing oil and match-mark the parts. Take the weight of the rotating unit with lifting gear. Only then ease the casing bolts a little at a time, standing to the side, since liquid may remain behind the impeller and in the seal chamber. Undo the support-foot bolts last. The casing stays on the piping.'),
    ref: T('29 CFR 1910.147(d)(5), p. 493; Perez และ Bloch (2022), p. 106; Girdhar และ Moniz (2005), p. 165; Karassik et al. (2008), p. 12.170 (การถอดท่อช่วย ระบายน้ำมัน ใช้อุปกรณ์ยก คลายทีละน้อย และน็อตขารองรับเป็นขั้นที่ผู้จัดทำเพิ่ม)', '29 CFR 1910.147(d)(5), p. 493; Perez & Bloch (2022), p. 106; Girdhar & Moniz (2005), p. 165; Karassik et al. (2008), p. 12.170 (the auxiliary lines, the oil, the lifting gear, easing the bolts and the support-foot bolts are the author’s additions)') },
  { loto: true, moves: [{ parts: BPO, by: [HT - 0.01, 0, 0] }], title: T('6. ดึงชุด back pull-out ถอยออก', '6. Draw the back pull-out unit back'),
    text: T('ให้อุปกรณ์ยกรับน้ำหนักอยู่ตลอด ดันชุดออกด้วยสกรูดัน (jackscrew) ห้ามใช้ลิ่มตอก แล้วดึง bearing bracket และ casing cover พร้อมชุดหมุนถอยออกตามแนวแกน เข้าไปในช่องที่ตัวคั่นเคยอยู่ โดยไม่ต้องถอดท่อดูดหรือท่อส่ง จากนั้นตรวจเรือนและผิวหน้าปะเก็น', 'Keep the weight on the lifting gear. Start the unit off its fit with the jackscrews, never with wedges. Draw the bearing bracket and casing cover with the rotating element back along the axis into the gap left by the spacer, without undoing suction or discharge piping. Then inspect the casing and the gasket face.'),
    ref: T('Karassik et al. (2008), p. 12.170; ASME B73.1M-1991, §4.3.4, p. 6; Girdhar และ Moniz (2005), p. 165 (การใช้อุปกรณ์ยกเป็นของผู้จัดทำ)', 'Karassik et al. (2008), p. 12.170; ASME B73.1M-1991, §4.3.4, p. 6; Girdhar & Moniz (2005), p. 165 (the lifting gear is the author’s addition)') },
  { loto: true, moves: [{ parts: BPO, by: [0, 0.32, 0.18] }], title: T('7. ยกชุดไปโรงซ่อม', '7. Lift the unit out to the workshop'),
    text: T('เมื่อใบพัดพ้นเรือนแล้ว ยกชุดไปถอดต่อที่โรงซ่อม ปิดช่องเปิดของเรือนไม่ให้สิ่งแปลกปลอมเข้า และคงกุญแจไว้ทุกจุดจนกว่างานจะเสร็จ', 'Once the impeller is clear of the casing, lift the unit out and take it to the workshop. Cover the open casing against foreign matter. All locks stay on until the job is finished.'), ref: T('Girdhar และ Moniz (2005), p. 165 (การปิดช่องและคงกุญแจเป็นของผู้จัดทำ)', 'Girdhar & Moniz (2005), p. 165 (covering the casing and keeping the locks are the author’s)') },
  { loto: true, moves: [{ parts: ['nut'], by: [-0.10, -0.04, 0] }, { parts: ['impeller', 'iwr'], by: [-0.14, 0.05, 0] }, { parts: ['key'], by: [-0.06, 0.08, 0] }], title: T('8. ถอดน็อตและใบพัด', '8. Remove impeller nut and impeller'),
    text: T('คลายน็อตแล้วถอดใบพัดออกจากเพลา ตรวจใบพัดและน็อตว่าสึก กัดกร่อน หรือมีหลุมจาก cavitation และตรวจ wear ring ว่ามีรอยเสียดสีหรือไม่', 'Undo the nut and take the impeller off the shaft. Look at impeller and nut for wear, corrosion or the pits of cavitation, and at the wear rings for rubbing.'),
    ref: GM('pp. 165–166') },
  { loto: true, moves: [{ parts: ['cover'], by: [-0.08, 0.10, 0] }, { parts: ['sleeve', 'seal'], by: [-0.24, -0.08, 0] }], title: T('9. ถอดฝาปิดและ mechanical seal', '9. Remove casing cover and mechanical seal'),
    text: T('คลายน็อตหน้าแปลนของ seal ถอด casing cover แล้วดึงปลอกเพลาออกพร้อมส่วนหัวที่หมุนของ seal ตรวจหน้าสัมผัสหลักและซีลรอง (O-ring และปะเก็น)', 'Undo the seal-flange nuts, take off the casing cover, then pull the shaft sleeve out with the rotary head of the seal. Check the primary seal faces and the secondary seals (O-rings and gaskets).'),
    ref: T('Girdhar และ Moniz (2005), pp. 165–166; Karassik et al. (2008), p. 12.170 (ลำดับการถอดฝาปิดเป็นของผู้จัดทำ)', 'Girdhar & Moniz (2005), pp. 165–166; Karassik et al. (2008), p. 12.170 (taking the cover off at this point is the author’s order)') },
  { loto: true, moves: [{ parts: ['hubP'], by: [0.12, 0.06, 0] }, { parts: ['shaft'], by: [0.20, -0.12, 0.20] }, { parts: ['bearings'], by: [0.20, -0.20, 0.34] }], title: T('10. ตรวจแบริ่งและเพลา', '10. Check bearings and shaft'),
    text: T('วัด endplay ของเพลาก่อนถอด ค่าที่ควรได้คือประมาณ 0.02–0.07 mm และตรวจว่าแบริ่งหมุนสะดุดหรือไม่ จากนั้นถอดดุมคัปปลิงและแบริ่งจนเหลือเพลาเปล่า วางบน V-block แล้ววัด runout', 'Measure the shaft endplay before dismantling; it should be about 0.02–0.07 mm. Feel the bearings for roughness. Then take off the coupling hub and the bearings until the shaft is bare, rest it on V-blocks and measure the runout.'),
    ref: GM('p. 166') },
  { loto: true, highlight: ['cwr', 'iwr'], title: T('11. ตรวจช่องว่าง wear ring', '11. Check the wear-ring clearance'),
    text: T('วัดเส้นผ่านศูนย์กลางของแหวนทั้งสองแล้วหาช่องว่าง เปลี่ยนแหวนเมื่อช่องว่างเพิ่มเป็นสองเท่าของค่าเดิม แหวน Ø80–89.99 mm ของปั๊ม API 610 มีค่าต่ำสุด 0.33 mm จึงควรเปลี่ยนที่ประมาณ 0.66 mm ปั๊ม B73.1 ให้ใช้ค่าเดิมจากผู้ผลิต', 'Measure the diameters of both rings to find the clearance, and renew the rings once it has doubled. For Ø80–89.99 mm rings of an API 610 pump the minimum is 0.33 mm, so renew at about 0.66 mm. For a B73.1 pump take the original value from the maker.'),
    ref: T('Karassik et al. (2008), p. 2.131; API 610 10th ed. (2004), Table 5, p. 34 (0.66 mm คำนวณจากสองแหล่ง)', 'Karassik et al. (2008), p. 2.131; API 610 10th ed. (2004), Table 5, p. 34 (0.66 mm combined from the two)') },
  { loto: true, resetParts: BPO, moves: [{ parts: BPO, by: LIFT }], title: T('12. ประกอบชุดหมุนกลับ', '12. Rebuild the rotating unit'),
    text: T('กดแบริ่งใหม่เข้าเพลาที่วงใน หล่อลื่นแล้วใส่เข้าเรือนแบริ่งที่สะอาดพร้อม lip seal ใหม่ ใส่หน้าสัมผัสที่อยู่นิ่งของ seal เข้ากับฝาปิด สวมฝาปิดผ่านเพลาแล้วยึดกับ bearing bracket ให้เครื่องหมายคู่ตรงกัน จากนั้นใส่ปลอกเพลาพร้อมส่วนหัวที่หมุน ลิ่ม ใบพัด และน็อต โดยใช้ O-ring ใหม่ทั้งหมดและตั้งระยะกดสปริงตามคู่มือ ใส่ดุมคัปปลิงกลับ แล้ววัด runout ของแหวนใบพัด ไม่ควรเกิน 0.05 mm', 'Press new bearings onto the shaft by the inner ring, lubricate them and fit them into the clean bearing housing with new lip seals. Put the stationary seal face into the casing cover, slide the cover over the shaft and bolt it to the bearing bracket on its match marks. Then fit the sleeve with the rotary head, key, impeller and nut, with all O-rings new and the spring compression as in the manual. Refit the coupling hub, then measure the runout of the impeller ring: no more than 0.05 mm.'),
    ref: T('Girdhar และ Moniz (2005), pp. 172, 174–179 (การใส่ดุมคัปปลิงเป็นขั้นที่ผู้จัดทำเพิ่ม)', 'Girdhar & Moniz (2005), pp. 172, 174–179 (refitting the hub is the author’s addition)') },
  { loto: true, resetParts: BPO, highlight: ['gasket', 'casing', 'cover'], title: T('13. ใส่ชุดกลับเข้าเรือน', '13. Put the unit back into the casing'),
    text: T('เปิดฝาที่ปิดเรือนไว้ ดูให้แน่ใจว่าไม่มีสิ่งของค้างข้างใน ขัดผิวหน้าปะเก็นให้สะอาด ใส่ปะเก็นใหม่ นำชุดเข้าเรือนให้เครื่องหมายคู่ตรงกัน ขันน็อตให้ได้แรงบิดตามที่กำหนด น็อตที่ทาสารกันติดใช้ประมาณสองในสามของค่าแห้ง ขันขารองรับแล้วจึงปลดอุปกรณ์ยก ต่อท่อช่วยและสายวัดที่ถอดในขั้นที่ 5 กลับให้ครบ เติมน้ำมันแบริ่ง แล้วหมุนเพลาด้วยมือ ต้องหมุนได้โดยไม่เสียดสี', 'Take the cover off the casing opening and check that nothing is left inside. Clean the gasket face and fit a new gasket. Bring the unit into the casing with the match marks in line and tighten the bolts to the specified torque; with anti-seize use about two-thirds of the dry value. Bolt down the support foot before releasing the lifting gear. Reconnect every line taken off in step 5 and refill the bearing oil. Then turn the shaft by hand: it must turn without rubbing.'),
    ref: T('Girdhar และ Moniz (2005), pp. 171, 179 (การเปิดฝาตรวจข้างใน ต่อท่อช่วย เติมน้ำมัน และหมุนเพลาด้วยมือเป็นขั้นที่ผู้จัดทำเพิ่ม)', 'Girdhar & Moniz (2005), pp. 171, 179 (the look inside, the auxiliary lines, the oil and turning the shaft by hand are the author’s additions)') },
  { loto: true, resetParts: ['spacer', 'guard'], highlight: ['hubP', 'hubM', 'spacer', 'guard'], title: T('14. ถอด blind ตั้งแนวศูนย์ แล้วใส่ตัวคั่นและฝาครอบ', '14. Blinds out, align, refit spacer and guard'),
    text: T('ถ้าใส่ blind ไว้ ให้ถอดขณะวาล์วยังล็อก ถือว่าช่องระหว่างวาล์วกับ blind มีของเหลวและความดัน จึงระบายช่องนี้ไปยังระบบปิดหรือที่ปลอดภัยก่อน ถ้าไม่มีจุดระบายให้คลายน็อตทีละน้อยโดยยืนด้านข้างและสวมอุปกรณ์ป้องกัน จากนั้นใส่ปะเก็นใหม่และขันหน้าแปลน เมื่อท่อต่อครบแล้วจึงวัดแนวเพลาด้วย dial indicator แบบ reverse หรือเลเซอร์ แล้วปรับที่มอเตอร์ เกณฑ์ทั่วไปที่ 3,600 rpm คือเยื้องไม่เกิน 2 mil (0.05 mm) ปั๊มที่ร้อนขณะเดินต้องเผื่อการขยายตัว จากนั้นใส่ตัวคั่นและฝาครอบก่อนปลดกุญแจ', 'If blinds were fitted, take them out while the valves are still locked. Treat the space between valve and blind as full and under pressure: drain it first to a closed system or a safe place or, without a drain point, ease the bolts slowly, standing to the side in protective equipment. Fit new gaskets and make up the flanges. Only with the piping made up, check the shaft alignment with reverse dial indicators or a laser and correct it at the motor. A general guide at 3,600 rpm is an offset below 2 mils (0.05 mm); a pump that runs hot needs an allowance for expansion. Fit spacer and guard before any lock comes off.'),
    ref: T('Karassik et al. (2008), pp. 2.231–2.232; 29 CFR 1910.219(i)(2), p. 664 (การถอด blind และการปรับที่มอเตอร์เป็นของผู้จัดทำ)', 'Karassik et al. (2008), pp. 2.231–2.232; 29 CFR 1910.219(i)(2), p. 664 (taking out the blinds and correcting at the motor are the author’s)') },
  { loto: true, resetParts: ['drain'], highlight: ['drain', 'casing', 'piping', 'oiler'], title: T('15. เติมของเหลวและหารอยรั่วขณะมอเตอร์ยังล็อก', '15. Fill and look for leaks with the motor still locked'),
    text: T('ตรวจว่าเก็บเครื่องมือครบ คนพ้นพื้นที่ และระดับน้ำมันถูกต้อง จากนั้นปิดจุดระบายและ bleed ทุกจุด ให้ผู้ที่คล้องกุญแจวาล์วปลดเอง เปิดไอน้ำอุ่นท่อ น้ำหล่อเย็น น้ำมัน seal และ flush เท่าที่มีกลับก่อน และดูระดับในถังน้ำมัน seal จากนั้นเปิดวาล์วด้านดูดตัวอื่นที่ปิดไว้เพื่องานนี้ แล้วเปิดวาล์วดูดช้า ๆ โดยเปิด vent ไปที่ปลอดภัย จนของเหลวไหลสม่ำเสมอไม่มีไอ แล้วปิด vent และตรวจรอยรั่วที่หน้าแปลนและท่อช่วย',
      'Check that tools are cleared away, people are out of the area and the oil level is right. Close the drain and every bleed. Each valve lock is removed by the person who put it on. First restore whatever steam tracing, cooling water, seal oil and flush the pump has, and check the seal pot level. Open any other valve closed for the job on the suction side, then the suction valve slowly, venting to a safe place until liquid runs steadily without vapour. Shut the vent and look for leaks at flanges and auxiliary lines.'),
    ref: T('29 CFR 1910.147(e)(1)–(3), p. 494; Perez และ Bloch (2022), pp. 117–119 (การเติมก่อนปลดกุญแจมอเตอร์เป็นลำดับของผู้จัดทำ)', '29 CFR 1910.147(e)(1)–(3), p. 494; Perez & Bloch (2022), pp. 117–119 (filling before the motor lock comes off is the author’s order)') },
  { lotoOff: true, reset: true, highlight: ['motor', 'piping', 'bearings', 'seal'], title: T('16. ปลดกุญแจมอเตอร์และเดินเครื่อง', '16. Release the motor and start'),
    text: T('ปลดกุญแจมอเตอร์และแจ้งผู้เกี่ยวข้อง ตรวจว่าวาล์วดูดเปิดสุดและ flush ของ seal ไหลอยู่ เปิดท่อ minimum flow และวาล์วด้านส่งตัวอื่นที่ปิดไว้ถ้ามี จากนั้นเปิดวาล์วส่งประมาณ 10 % แล้วเดินปั๊ม ถ้าความดันส่งไม่ขึ้นให้หยุดทันที ถ้าขึ้นให้ค่อย ๆ เปิดวาล์วส่ง แล้วตรวจเสียง การสั่น อุณหภูมิแบริ่ง และการรั่วที่ seal',
      'Take the lock off the motor and tell the people affected. Check that the suction valve is fully open and the seal flush is running, and open the minimum-flow line and any other valve closed for the job on the discharge side. Open the discharge valve about 10 % and start. If the discharge pressure does not rise, stop at once. If it does, open the valve slowly, then check noise, vibration, bearing temperature and seal leakage.'),
    ref: S2(OS + '(e)(2)–(3), p. 494', PB + 'pp. 117–119') },
];

// ---------- faults ----------
const faults = [
  { id: 'cav', parts: ['impeller', 'cwr', 'iwr'], title: T('Cavitation', 'Cavitation'),
    symptom: T('เสียงดังคล้ายกรวดไหลผ่านปั๊ม ความดันส่งไม่นิ่ง และการสั่นแบบ broadband เพิ่มขึ้นเมื่อ NPSH ลดลง โดยเฉพาะที่อัตราไหลสูง ตำราให้ย่านความถี่ต่างกัน Karassik ให้ต่ำกว่ารอบหมุน ส่วน Perez และ Bloch ให้ความถี่สูงใกล้ blade pass', 'A sound like gravel in the pump, an unsteady discharge pressure, and broadband vibration that rises as NPSH falls, especially at high flow. The books differ on its frequency: Karassik puts it below running speed, Perez & Bloch at higher frequencies near blade pass.'),
    cause: T('NPSH ที่มี (NPSHa) ไม่พอ เมื่อความดันต่ำกว่าความดันไอจะเกิดฟองไอ แล้วฟองยุบตัวสร้างคลื่นกระแทกที่ทำให้ปั๊มเสียหายได้ ส่วน NPSHR ของผู้ผลิตนิยามที่จุดที่ head ลดลง 3 %', 'Insufficient NPSH available: vapour bubbles form where the pressure falls below the vapour pressure and collapse with shock waves that can damage the pump. The vendor’s NPSHR is defined at a 3 % head drop.'),
    remedy: T('ออกแบบด้านดูดให้ NPSHa มากกว่า NPSHR ทุกสภาวะ เช่น วางปั๊มต่ำลง (Ex 20.7 วางปั๊มในหลุม) ลดการสูญเสียในท่อดูด และเผื่อ margin (ลองในแท็บ NPSH)', 'Design the suction so NPSHa exceeds NPSHR at all conditions — e.g. lower the pump (Ex 20.7 puts it in a pit), cut suction losses, keep a margin (try the NPSH tab).'),
    ref: T('Towler และ Sinnott (2022), pp. 977–978; API 610 10th ed. (2004), §3.30, p. 6; Karassik et al. (2008), p. 2.233; Perez และ Bloch (2022), p. 125', 'Towler & Sinnott (2022), pp. 977–978; API 610 10th ed. (2004), §3.30, p. 6; Karassik et al. (2008), p. 2.233; Perez & Bloch (2022), p. 125') },
  { id: 'por', parts: ['impeller', 'bearings'], title: T('ทำงานนอกช่วง POR', 'Operation outside the POR'),
    symptom: T('การสั่นสูงขึ้นเมื่ออัตราไหลห่างจากจุดประสิทธิภาพสูงสุด (BEP) ที่ภาระต่ำอาจมีเสียงครางจาก internal recirculation', 'Vibration rises as flow moves away from the best efficiency point; at part load, rumbling from internal recirculation may appear.'),
    cause: T('API 610 กำหนดช่วงทำงานที่ต้องการ (POR) 70–120 % ของอัตราไหลที่ BEP ซึ่งการสั่นอยู่ในขีดจำกัดพื้นฐาน ส่วนขอบของช่วงที่ยอมให้ทำงาน (AOR) คืออัตราไหลที่การสั่นขึ้นถึงระดับสูงกว่าแต่ยังยอมรับได้ ซึ่งผู้ผลิตเป็นผู้กำหนด', 'API 610 sets a preferred operating region of 70–120 % of BEP flow, where vibration stays within the basic limit; the allowable operating region ends where vibration reaches a higher but still acceptable level, as stated by the manufacturer.'),
    remedy: T('เลือกปั๊มให้จุดทำงานอยู่ใน 80–110 % ของ BEP และปรับวาล์วหรือรอบให้อยู่ใน POR (ลองในแท็บจุดทำงาน)', 'Select the pump so the rated point lies at 80–110 % of BEP flow and keep operation inside the POR (try the operating-point tab).'),
    ref: T('API 610 10th ed. (2004), §3.39–3.40, p. 7, §5.1.14, p. 18, p. 38; Karassik et al. (2008), p. 2.233', 'API 610 10th ed. (2004), §3.39–3.40, p. 7, §5.1.14, p. 18, p. 38; Karassik et al. (2008), p. 2.233') },
  { id: 'wear', parts: ['cwr', 'iwr'], title: T('Wear ring สึก', 'Worn wear rings'),
    symptom: T('Head และอัตราไหลค่อย ๆ ลดลง แม้รอบและวาล์วเหมือนเดิม', 'Head and flow slowly fall off although speed and valves are unchanged.'),
    cause: T('เมื่อแหวนกันสึก (wear ring) สึก ช่องว่างจะกว้างขึ้น ของเหลวจึงรั่วภายในจากด้านส่งกลับไปด้านดูดมากขึ้น', 'As the wearing rings wear, the clearance opens and internal leakage from discharge back to suction increases.'),
    remedy: T('ถอดชุด back pull-out ออกมาวัดช่องว่าง และเปลี่ยนแหวนเมื่อช่องว่างเพิ่มเป็นสองเท่าของค่าเดิม (แหวน Ø80–89.99 mm: ค่าต่ำสุด 0.33 mm ตาม API 610)', 'Remove the back pull-out unit and measure the clearance; replace the rings when the nominal clearance has doubled (Ø80–89.99 mm rings: API 610 minimum 0.33 mm).'),
    ref: T('Karassik et al. (2008), pp. 2.130–2.131; API 610 10th ed. (2004), Table 5, p. 34', 'Karassik et al. (2008), pp. 2.130–2.131; API 610 10th ed. (2004), Table 5, p. 34') },
  { id: 'mis', parts: ['hubP', 'spacer', 'hubM', 'bearings'], title: T('แนวศูนย์คัปปลิงเยื้อง', 'Coupling misalignment'),
    symptom: T('การสั่นที่ 1× รอบหมุน โดยการสั่นแนวแกนมากกว่าครึ่งหนึ่งของการสั่นแนวนอนหรือแนวตั้ง บางครั้งมี 2× ด้วย และอุณหภูมิน้ำมันแบริ่งสูง', 'Vibration at 1× running speed with axial vibration over half of the horizontal or vertical vibration, sometimes 2× as well, and high bearing-oil temperature.'),
    cause: T('เพลาปั๊มกับเพลามอเตอร์ไม่อยู่ในแนวเดียวกันที่คัปปลิง', 'Pump and driver shafts misaligned at the coupling.'),
    remedy: T('ตั้งศูนย์เพลา (alignment) ใหม่ จากนั้นวัดการสั่นซ้ำ', 'Re-align the shafts and re-measure vibration.'),
    ref: T('Karassik et al. (2008), p. 2.234; Perez และ Bloch (2022), p. 125', 'Karassik et al. (2008), p. 2.234; Perez & Bloch (2022), p. 125') },
];

// ---------- quiz (identify the highlighted part) ----------
const why = (th, en) => T(th, en);
const quiz = [
  { part: 'impeller', distractors: ['cover', 'cwr', 'iwr'], why: why('ใบพัดคือชิ้นที่หมุนและส่งพลังงานให้ของเหลว', 'The impeller is the rotating part that adds energy to the liquid.') },
  { part: 'casing', distractors: ['bracket', 'cover', 'base'], why: why('volute casing เปลี่ยนความเร็วเป็นความดัน และยังต่อกับท่อขณะถอด back pull-out', 'The volute casing converts velocity to pressure and stays on the piping during back pull-out.') },
  { part: 'cwr', distractors: ['gasket', 'sleeve', 'seal'], why: why('casing wear ring อยู่รอบตาใบพัด จำกัดการรั่วย้อนภายใน', 'The casing wear ring surrounds the impeller eye and limits internal leakage.') },
  { part: 'seal', distractors: ['bearings', 'gasket', 'cwr'], why: why('mechanical seal กันการรั่วตามเพลาที่ทะลุ casing cover', 'The mechanical seal stops leakage where the shaft passes through the casing cover.') },
  { part: 'cover', distractors: ['casing', 'gasket', 'bracket'], why: why('casing cover ปิดหลัง volute และเป็นห้อง seal', 'The casing cover closes the back of the volute and forms the seal chamber.') },
  { part: 'bracket', distractors: ['foot', 'motor', 'cover'], why: why('bearing bracket รองรับเพลา/แบริ่งและเป็นส่วนหนึ่งของ back pull-out unit', 'The bearing bracket carries shaft and bearings and is part of the back pull-out unit.') },
  { part: 'spacer', distractors: ['shaft', 'guard', 'sleeve'], why: why('ถอด spacer ออกแล้วดึงชุดหมุนได้โดยไม่ย้ายมอเตอร์', 'With the spacer removed, the rotating unit comes out without moving the motor.') },
  { part: 'foot', distractors: ['base', 'bracket', 'drain'], why: why('support foot รองรับ bearing bracket บนฐาน', 'The support foot carries the bearing bracket on the baseplate.') },
  { part: 'sleeve', distractors: ['shaft', 'seal', 'nut'], why: why('shaft sleeve กันเพลาสึกบริเวณ seal', 'The shaft sleeve protects the shaft from wear in the seal area.') },
  { part: 'oiler', distractors: ['drain', 'bearings', 'guard'], why: why('ถ้วยน้ำมันหล่อลื่นแบริ่ง (Table 1 ข้อ 125) ก่อนถอดปั๊มต้องตรวจสภาพและระดับน้ำมัน', 'The bearing oil cup (Table 1, item 125); oil condition and level are checked before the pump is removed.') },
];

// ---------- performance panel ----------
const P = { tab: 'op', kValve: 0, s: 1, fmode: 'book', npsh: { P_kPa: 700, Pv_kPa: 685, z: 10, q: M.EX207.m_kgh / M.EX207.rho, rho: M.EX207.rho, NPSHr: M.NPSH_GUIDE, margin: M.NPSH_MARGIN } };
// input table: symbol · unit · default · min · max · source · validity (plan item 5)
const INPUTS = [
  { sym: 'k_valve', unit: T('velocity heads', 'velocity heads'), def: 0, min: 0, max: 150, src: T('Towler และ Sinnott (2022), p. 979: control-valve loss ≈ 6 ถึงมากกว่า 100 velocity heads', 'Towler & Sinnott (2022), p. 979: control-valve loss from about 6 to over 100 velocity heads'), val: T('ช่วงเชิงสอน', 'teaching range') },
  { sym: 'N/N_rated', unit: T('–', '–'), def: 1, min: 0.6, max: 1, src: T('ช่วงเชิงสอน (ไม่มีแหล่ง)', 'teaching range (no source)'), val: T('affinity laws ถือว่า η คงที่ (Girdhar และ Moniz 2005, pp. 99–100 ความคลาดเคลื่อนมากขึ้นเมื่อเปลี่ยนรอบเกิน ±25 %)', 'affinity laws assume constant η (Girdhar & Moniz 2005, pp. 99–100; the error grows beyond ±25 % change of speed)') },
  { sym: 'ρ, μ (Ex 20.8)', unit: T('kg/m³, mPa s', 'kg/m³, mPa s'), def: '900, 1.36', min: '–', max: '–', src: T('Towler และ Sinnott (2022), Ex 20.8, p. 980', 'Towler & Sinnott (2022), Ex 20.8, p. 980'), val: T('μ < 50 mPa s จึงใช้กราฟน้ำได้ (p. 977)', 'μ < 50 mPa s, so the water curve applies (p. 977)') },
  { sym: 'P_surface', unit: T('kPa(a)', 'kPa(a)'), def: 700, min: 100, max: 1200, src: T('Ex 20.7: 7 bar a, p. 978', 'Ex 20.7: 7 bar a, p. 978'), val: T('ความดันสัมบูรณ์', 'absolute pressure') },
  { sym: 'Pv', unit: T('kPa(a)', 'kPa(a)'), def: 685, min: 0, max: 1100, src: T('Ex 20.7, p. 978', 'Ex 20.7, p. 978'), val: T('ที่อุณหภูมิสูงสุดที่ปั๊ม', 'at the highest temperature at the pump') },
  { sym: 'z_s', unit: T('m', 'm'), def: 10, min: -5, max: 15, src: T('Ex 20.7, p. 978', 'Ex 20.7, p. 978'), val: T('บวก = ระดับของเหลวสูงกว่าปั๊ม', 'positive = liquid above the pump') },
  { sym: 'Q (NPSH)', unit: T('m³/h', 'm³/h'), def: 12.4, min: 2, max: 25, src: T('Ex 20.7: 16,000 kg/h, p. 978', 'Ex 20.7: 16,000 kg/h, p. 978'), val: T('Re ที่ได้อยู่ในช่วงปั่นป่วน', 'resulting Re is turbulent') },
  { sym: 'NPSHR (3 %)', unit: T('m', 'm'), def: 3.0, min: 1, max: 8, src: T('ค่าเริ่มต้นจากแนวทาง Towler และ Sinnott (2022), p. 977 — ไม่ใช่ข้อมูลผู้ผลิต', 'Default from the Towler & Sinnott (2022) guide, p. 977 — not vendor data'), val: T('ใส่ค่าจากผู้ผลิตจริงแทนได้', 'replace with the vendor value') },
];
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'สมรรถนะปั๊ม (คำนวณสด)' : 'Pump performance (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['op', th ? 'จุดทำงาน (Ex 20.8)' : 'Operating point (Ex 20.8)'], ['npsh', 'NPSH (Ex 20.7)'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ op: opTab, npsh: npshTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function ctl(box, label, v, min, max, step, fmt, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = fmt(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = fmt(+i.value); on(+i.value); };
  box.append(l, o, i, document.createElement('span'));
}
function opTab(panel, api) {
  const th = api.lang === 'th';
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'หรี่วาล์วด้านส่ง (velocity heads)' : 'Discharge valve throttling (velocity heads)', P.kValve, 0, 150, 1, v => v.toFixed(0), v => { P.kValve = v; upd(); });
  ctl(c, th ? 'รอบ N/N rated (ไดรฟ์ปรับรอบ)' : 'Speed N/N rated (variable-speed drive)', P.s, 0.6, 1, 0.01, v => (v * 100).toFixed(0) + ' %', v => { P.s = v; upd(); });
  const fm = document.createElement('div'); fm.className = 'eq-tabs';
  [['book', th ? 'ระบบ: จุดในตารางของหนังสือ' : 'System: book table points'], ['churchill', th ? 'ระบบ: คำนวณ f ด้วย Churchill' : 'System: Churchill friction']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.fmode === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.fmode = k; api.rerenderPanel(); }; fm.appendChild(b); });
  panel.appendChild(fm);
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'กราฟปั๊มและ η: Towler และ Sinnott (2022) Fig. 20.17, p. 980 (digitize จากเส้นเวกเตอร์; เส้นประคือช่วงที่หนังสือวาดเป็นเส้นประ; η แสดงเฉพาะช่วงที่หนังสือพิมพ์ค่าไว้ 35.6–53.0 m³/h; ตำแหน่ง η คือจุดที่ขีดตัดเส้นกราฟ) · ระบบ: Ex 20.8, pp. 980–981 (โหมดหนังสือ: ลากเส้นตรงผ่านจุดในตาราง, static head 9.4 m ตามหนังสือ) · POR: API 610 10th ed. (2004), §5.1.14, p. 18 · AOR ผู้ผลิตเป็นผู้กำหนด (§3.39, p. 7) จึงไม่แสดง · affinity laws สำหรับการเปลี่ยนรอบ: Girdhar และ Moniz (2005), pp. 99–100'
    : 'Pump curve and η: Towler & Sinnott (2022) Fig. 20.17, p. 980 (digitized vector path; dashed where the book draws it dashed; η only where the book prints values, 35.6–53.0 m³/h; each η mark taken where its tick crosses the curve) · System: Ex 20.8, pp. 980–981 (book mode: straight lines through the table points, static head 9.4 m as printed) · POR: API 610 10th ed. (2004), §5.1.14, p. 18 · the AOR is set by the manufacturer (§3.39, p. 7), so it is not drawn · affinity laws for speed changes: Girdhar & Moniz (2005), pp. 99–100'}</div>`);
  function upd() {
    const opts = { mode: P.fmode, kValve: P.kValve, s: P.s }, op = M.operatingPoint(M.EX208, opts);
    const qmax = M.pumpQmax(P.s), qs = []; for (let q = 0; q <= qmax + 1e-9; q += qmax / 80) qs.push(q);
    const por = M.porRange(P.s);
    const solid = qs.filter(q => q / P.s <= M.PUMP_DASHED_FROM).map(q => [q, M.pumpHead(q, P.s)]), dash = qs.filter(q => q / P.s >= M.PUMP_DASHED_FROM - 1).map(q => [q, M.pumpHead(q, P.s)]);
    const eta = qs.map(q => [q, (M.pumpEff(q, P.s) ?? null) && M.pumpEff(q, P.s) * 100]);
    api.drawChart(cv, { x: [0, 70], y: [0, 30], y2: [60, 90], xLabel: 'Q, m³/h', yLabel: 'Head, m', y2Label: 'η, %',
      bands: [{ x0: por[0], x1: por[1], color: '#10b98118', label: 'POR' }],
      series: [{ pts: solid, color: '#b3312a', label: th ? 'ปั๊ม' : 'Pump' }, { pts: dash, color: '#b3312a', dash: [5, 4] },
        { pts: qs.map(q => [q, M.systemHead(q, M.EX208, opts)]), color: '#2563eb', label: th ? 'ระบบ' : 'System' },
        { pts: eta, color: '#059669', axis: 2, dash: [2, 3], label: 'η' }],
      points: op ? [{ x: op.Q, y: op.H, color: '#111827', label: `${op.Q.toFixed(1)} m³/h, ${op.H.toFixed(1)} m` }] : [] });
    if (!op) { out.innerHTML = `<div class="eq-warnline">${th ? 'ปั๊มไม่สามารถเอาชนะ static head ได้ (ไม่มีการไหล)' : 'Pump cannot overcome the static head (no flow)'}</div>`; api.setFlowRate(0); api.setSpeed(P.s); return; }
    const eta1 = M.pumpEff(op.Q, P.s), Pk = M.shaftPower_kW(op.Q, op.H, eta1, M.EX208.rho);
    const inPor = op.Q >= por[0] && op.Q <= por[1];
    out.innerHTML = `<table class="eq-kv"><tr><td>Q</td><td>${op.Q.toFixed(1)} m³/h</td></tr><tr><td>H</td><td>${op.H.toFixed(1)} m</td></tr>
      <tr><td>η</td><td>${eta1 ? (eta1 * 100).toFixed(0) + ' %' : '— ' + (th ? '(นอกช่วงที่หนังสือให้ค่า)' : '(outside the printed range)')}</td></tr>
      <tr><td>${th ? 'กำลังเพลา' : 'Shaft power'} ρgQH/η</td><td>${Pk ? Pk.toFixed(2) + ' kW' : '—'}</td></tr>
      <tr><td>Q / Q<sub>BEP</sub></td><td>${(op.Q / (M.Q_BEP * P.s) * 100).toFixed(0)} %</td></tr></table>
      <p><span class="eq-badge ${inPor ? 'b-ok' : 'b-warn'}">${inPor ? (th ? 'อยู่ใน POR' : 'Inside POR') : (th ? 'นอก POR (70–120 % BEP)' : 'Outside POR (70–120 % BEP)')}</span>
      ${op.runout ? `<span class="eq-badge b-bad">${th ? 'ปลายกราฟ (runout)' : 'Runout'}</span>` : ''}</p>
      ${P.fmode === 'churchill' ? `<div class="eq-warnline">${th ? 'โหมด Churchill ให้จุดทำงานต่ำกว่าคำตอบในหนังสือประมาณ 3 % เพราะหนังสืออ่านค่า f จากกราฟ (Fig. 20.5) ได้ต่ำกว่าสมการที่ Re สูง' : 'Churchill mode puts the operating point about 3 % below the book answer because the book reads f from a chart (Fig. 20.5) that is lower than the equation at high Re'}</div>` : ''}`;
    api.setFlowRate(op.Q / 41); api.setSpeed(P.s);
  }
  upd();
}
function npshTab(panel, api) {
  const th = api.lang === 'th', n = P.npsh;
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'Ex 20.7 (คลอรีน)' : 'Ex 20.7 (chlorine)', () => Object.assign(n, { P_kPa: 700, Pv_kPa: 685, z: 10 })],
   [th ? 'ถังที่จุดเดือด (P = Pv)' : 'Drum at saturation (P = Pv)', () => Object.assign(n, { P_kPa: n.Pv_kPa })]].forEach(([t, f]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { f(); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'ความดันผิวของเหลว P (kPa a)' : 'Liquid surface pressure P (kPa a)', n.P_kPa, 100, 1200, 5, v => v.toFixed(0), v => { n.P_kPa = v; upd(); });
  ctl(c, th ? 'ความดันไอ Pv (kPa a)' : 'Vapour pressure Pv (kPa a)', n.Pv_kPa, 0, 1100, 5, v => v.toFixed(0), v => { n.Pv_kPa = v; upd(); });
  ctl(c, th ? 'ระดับของเหลวเหนือปั๊ม z (m, ลบ = ยกดูด)' : 'Liquid level above pump z (m, negative = lift)', n.z, -5, 15, 0.5, v => v.toFixed(1), v => { n.z = v; upd(); });
  ctl(c, th ? 'อัตราไหล (m³/h)' : 'Flow (m³/h)', n.q, 2, 25, 0.1, v => v.toFixed(1), v => { n.q = v; upd(); });
  ctl(c, th ? 'NPSHR (3 %) — ค่าเริ่มต้น 3 m จากแนวทางในตำรา ใส่ค่าผู้ผลิตแทนได้' : 'NPSHR (3 %) — 3 m default is the textbook guide; enter the vendor value', n.NPSHr, 1, 8, 0.1, v => v.toFixed(1), v => { n.NPSHr = v; upd(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'สมการ NPSHa และระบบท่อดูด: Towler และ Sinnott (2022) Eq. 20.21, Ex 20.7, pp. 978–979 · ค่าเริ่มต้น 3 m: แนวทางทั่วไปใน Towler และ Sinnott (2022), p. 977 · NPSHR = NPSH ที่ head ลด 3 %: API 610 10th ed. (2004), §3.30, p. 6 · margin 1 m: ADNOC AGES-SP-05-001, p. 17 (ข้อกำหนดบริษัท; ที่ปลายกราฟอย่างน้อย 0.3 m; บริการสุญญากาศหรือต่ำกว่า 0 °C ใช้ 2 m; ของเหลวมีก๊าซละลายให้ NPSHa ≥ 1.5 × NPSH3 โดย margin อย่างน้อย 5 m และที่ปลายกราฟอย่างน้อย 0.5 m) ส่วน API 610 §5.1.10, p. 17 ให้ผู้ซื้อพิจารณา margin เอง'
    : 'NPSHa equation and suction system: Towler & Sinnott (2022) Eq. 20.21, Ex 20.7, pp. 978–979 · 3 m default: general guide in Towler & Sinnott (2022), p. 977 · NPSHR = NPSH at a 3 % head drop: API 610 10th ed. (2004), §3.30, p. 6 · 1 m margin: ADNOC AGES-SP-05-001, p. 17 (company spec; at least 0.3 m at end of curve; 2 m for vacuum or below-0 °C service; for liquids with dissolved gas NPSHa ≥ 1.5 × NPSH3 with a margin of at least 5 m, and 0.5 m at end of curve) — API 610 §5.1.10, p. 17 leaves the margin to the purchaser'}</div>`);
  function upd() {
    const cfg = { ...M.EX207, P_bar: n.P_kPa / 100, Pv_kPa: n.Pv_kPa, z: n.z }, qs = []; for (let q = 1; q <= 25; q += 0.5) qs.push(q);
    const cur = M.npshA(n.q, cfg), st = M.npshStatus(cur.NPSHa, n.NPSHr, n.margin);
    api.drawChart(cv, { x: [0, 25], y: [-5, 20], xLabel: 'Q, m³/h', yLabel: 'NPSH, m',
      series: [{ pts: qs.map(q => [q, M.npshA(q, cfg).NPSHa]), color: '#2563eb', label: 'NPSHa' },
        { pts: [[0, n.NPSHr], [25, n.NPSHr]], color: '#b3312a', label: 'NPSHR (3 %)' }, { pts: [[0, n.NPSHr + n.margin], [25, n.NPSHr + n.margin]], color: '#f59e0b', dash: [5, 4], label: '+ margin' }],
      points: [{ x: n.q, y: cur.NPSHa, color: '#111827', label: cur.NPSHa.toFixed(2) + ' m' }] });
    const badge = { ok: ['b-ok', th ? 'NPSH พอ' : 'NPSH adequate'], 'low-margin': ['b-warn', th ? 'margin ไม่พอ' : 'Margin too small'], cavitating: ['b-bad', th ? 'NPSHa < NPSHR: head ลดลงเกิน 3 %' : 'NPSHa < NPSHR: head drop beyond 3 %'] }[st];
    out.innerHTML = `<table class="eq-kv"><tr><td>P/(ρg)</td><td>${(n.P_kPa * 1e3 / (n.rho * M.G_BOOK)).toFixed(2)} m</td></tr><tr><td>z</td><td>${n.z.toFixed(1)} m</td></tr>
      <tr><td>ΔPf/(ρg) (f = ${cur.f.toFixed(5)}, Re = ${(cur.Re / 1e5).toFixed(2)}×10⁵)</td><td>${(cur.dPf / (n.rho * M.G_BOOK)).toFixed(2)} m</td></tr><tr><td>Pv/(ρg)</td><td>${(n.Pv_kPa * 1e3 / (n.rho * M.G_BOOK)).toFixed(2)} m</td></tr>
      <tr><td><b>NPSHa</b></td><td><b>${cur.NPSHa.toFixed(2)} m</b></td></tr></table><p><span class="eq-badge ${badge[0]}">${badge[1]}</span></p>
      <div class="eq-warnline">${th ? 'หนังสือใช้ f = 0.00225 จากกราฟ ผลรวมที่ไม่ปัดเศษได้ NPSHa = 5.50 m (หนังสือพิมพ์ 5.4 m เพราะปัดแต่ละเทอม) ส่วนสมการ Churchill ให้ f = 0.00255 NPSHa จึงเหลือ 4.75 m เพราะ NPSHa เป็นผลต่างของตัวเลขใหญ่ ความต่างเล็กน้อยของ f จึงมีผลมาก' : 'With the book’s chart value f = 0.00225 the unrounded NPSHa is 5.50 m (the book prints 5.4 m after rounding each term); the Churchill equation gives f = 0.00255 and NPSHa = 4.75 m — NPSHa is a small difference of large terms, so a small change in f matters'}</div>`;
    api.S.cav = st === 'cavitating' ? 1 : st === 'low-margin' ? 0.35 : 0;
  }
  upd();
}
function checkTab(panel, api) {
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบในตำรา (Towler และ Sinnott 2022) จุดที่ไม่ผ่านมีคำอธิบายด้านล่าง' : 'Values computed here against the textbook answers (Towler & Sinnott 2022); failing points are explained below'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>
    <div class="eq-warnline">${th ? 'P4, P7: ใช้ f จากสมการ Churchill แทนค่าที่หนังสืออ่านจากกราฟ · P5: หนังสือปัด ΔP 0.687×10⁵ เป็น 0.7×10⁵ (P5b ใช้ค่าปัดเดียวกันแล้วผ่าน) · P6d: หนังสือรวมสี่เทอมที่ปัดเป็นทศนิยม 1 ตำแหน่ง ผลรวมที่ไม่ปัดคือ 5.50 m' : 'P4, P7 use Churchill f instead of the book’s chart reading · P5: the book rounds ΔP 0.687×10⁵ to 0.7×10⁵ (P5b uses the same rounding and passes) · P6d: the book adds four terms each rounded to 0.1 m; the unrounded sum is 5.50 m'}</div>`);
}
function inputsTab(panel, api) {
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ต่ำสุด–สูงสุด]' : 'Default [min–max]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${r.sym} · ${L(r.unit)}<br><span class="eq-src">${L(r.src)} · ${L(r.val)}</span></td><td>${r.def} [${r.min}–${r.max}]</td></tr>`).join('')}</table>`);
}
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);

// ---------- what if (scenarios and texts in about.js): carry a scenario into the Performance tab ----------
const whatIf = { ...WHATIF, toPerf: id => { const c = CASES[id]; if (c.z != null) { P.tab = 'npsh'; Object.assign(P.npsh, { P_kPa: 700, Pv_kPa: 685, z: c.z, q: M.EX207.m_kgh / M.EX207.rho * c.m, NPSHr: M.NPSH_GUIDE }); } else { P.tab = 'op'; P.fmode = 'book'; P.kValve = c.kValve; P.s = c.s; } } };

// ---------- proportions: lengths measured on the drawn meshes against cited real sizes ----------
const mo = T('Nidec Motor (2014), แบบ 07-2807, โครง 184T', 'Nidec Motor (2014), print 07-2807, frame 184T'), b165 = T('ASME B16.5 Class 150 (ผ่านตาราง Projectmaterials)', 'ASME B16.5 Class 150 (via the Projectmaterials table)');
const proportions = [
  { id: 'motorC', name: T('ความยาวมอเตอร์ C', 'Motor length C'), unit: 'mm', real: MO.C, tol: 0.02, measure: d => d('motor').x, ref: mo },
  { id: 'motorTop', name: T('ศูนย์เพลาถึงยอดหูยกมอเตอร์ O − D + T', 'Shaft centre to top of motor eyebolt O − D + T'), unit: 'mm', real: MO.O - MO.D + MO.T, tol: 0.02, measure: d => d('motor').max.y - YS, ref: mo },
  { id: 'motorAB', name: T('ศูนย์เพลาถึงขอบกล่องสายไฟ AB', 'Shaft centre to edge of conduit box AB'), unit: 'mm', real: MO.AB, tol: 0.02, measure: d => d('motor').max.z, ref: mo },
  { id: 'baseL', name: T('ความยาวฐาน HB', 'Baseplate length HB'), unit: 'mm', real: 45 * IN, tol: 0.01, measure: d => d('base').x, ref: R.b73base },
  { id: 'shaftH', name: T('ศูนย์เพลาเหนือพื้น HD', 'Shaft centre above floor HD'), unit: 'mm', real: 12 * IN, tol: 0.01, measure: d => (d('shaft').min.y + d('shaft').max.y) / 2 - d('base').min.y, ref: R.b73base },
  { id: 'cp', name: T('หน้าแปลนดูดถึงปลายเพลา CP', 'Suction face to shaft end CP'), unit: 'mm', real: 23.5 * IN, tol: 0.01, measure: d => d('shaft').max.x - d('casing').min.x, ref: R.b73 },
  { id: 'x', name: T('ศูนย์เพลาถึงหน้าแปลนส่ง X', 'Shaft centre to discharge face X'), unit: 'mm', real: 9.5 * IN, tol: 0.01, measure: d => d('casing').max.y - YS, ref: R.b73 },
  { id: 'd', name: T('ศูนย์เพลาเหนือฐาน D', 'Shaft centre above the baseplate D'), unit: 'mm', real: 8.25 * IN, tol: 0.01, measure: d => YS - d('casing').min.y, ref: R.b73 },
  { id: 'f', name: T('แนวท่อส่งถึงขารองรับ F', 'Discharge centreline to support foot F'), unit: 'mm', real: 12.5 * IN, tol: 0.01, measure: d => (d('foot').min.x + d('foot').max.x) / 2, ref: R.b73 },
  { id: 'fl2', name: T('หน้าแปลนส่ง 2 in', '2 in discharge flange'), unit: 'mm', real: FL2.od, tol: 0.01, measure: d => 2 * d('piping').max.x, ref: b165 },
  { id: 'imp', name: T('เส้นผ่านศูนย์กลางใบพัด', 'Impeller diameter'), unit: 'mm', real: 8 * IN, tol: 0.02, measure: d => d('impeller').z, ref: R.b73 },
  { id: 'fl3', name: T('หน้าแปลนดูด 3 in', '3 in suction flange'), unit: 'mm', real: FL3.od, tol: 0.01, measure: d => d('piping').z, ref: b165 },
];

// cavitation bubbles at the impeller eye (shown when NPSH tab says so)
let bubbles;
function onFrame(api, dt) {
  const T3 = api.THREE;
  if (!bubbles) {
    bubbles = new T3.InstancedMesh(new T3.SphereGeometry(0.0035, 8, 6), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }), 60);
    bubbles.renderOrder = 6; api.scene.add(bubbles); bubbles.userData.seed = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random()]);
  }
  const lvl = api.S.mode === 'whatif' ? (api.S.view?.cav ?? 0) : api.S.mode === 'perf' && P.tab === 'npsh' ? (api.S.cav ?? 0) : (api.S.mode === 'faults' && api.S.faultCav ? 1 : 0);
  const imp = api.parts.get('impeller').obj.position, d = new T3.Object3D(), t = api.S.t;
  bubbles.visible = lvl > 0; if (!lvl) return; bubbles.count = Math.round(60 * lvl);
  bubbles.userData.seed.forEach(([a, b, c], i) => { if (i >= bubbles.count) return; const ph = (t * 1.5 + a) % 1, ang = b * Math.PI * 2 + t * 4, r = 0.03 + ph * 0.05;
    d.position.set(imp.x - 0.02 + ph * 0.02, imp.y + YS + Math.sin(ang) * r, imp.z + Math.cos(ang) * r); d.scale.setScalar(1 - ph * 0.8); d.updateMatrix(); bubbles.setMatrixAt(i, d.matrix); });
  bubbles.instanceMatrix.needsUpdate = true;
}

export default {
  id: 'pump-oh1', kicker: T('Equipment3D · ปั๊มหอยโข่ง', 'Equipment3D · Centrifugal pump'),
  title: T('Centrifugal Pump (OH1)', 'Centrifugal Pump (OH1)'),
  subtitle: T('โมเดลเชิงสอนที่รวมจากหลายแหล่ง: ขนาดตาม ASME B73.1M A60 (3×2×8) · ชื่อและเลขชิ้นส่วนตาม Karassik Table 1 · กราฟจาก Towler และ Sinnott Ex 20.8', 'Teaching composite: envelope per ASME B73.1M A60 (3×2×8) · part names and numbers per Karassik Table 1 · curves from Towler & Sinnott Ex 20.8'),
  parts, fieldSteps, faults: faults.map(f => f.id === 'cav' ? { ...f, onShow: api => { api.S.faultCav = true; } } : { ...f, onShow: api => { api.S.faultCav = false; } }),
  quiz, flowPaths: flowPaths(), particleR: 0.0055, spinAxis: [YS, 0], lotoAt: [xShaftEnd + HT + 0.20, YS + 0.24, 0],
  perf: { render: perfRender, onClose: api => { api.S.cav = 0; } }, onFrame, testPoints: M.testPoints, whatIf, proportions, about, fieldNote,
  labels: ['casing', 'impeller', 'motor', 'bracket', 'spacer', 'base', 'piping', 'cover', 'shaft', 'bearings', 'seal', 'foot', 'hubP', 'hubM', 'oiler'],
  viewDir: [0.32, 0.42, 1.0], viewDist: 0.62,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอนที่รวมจากหลายแหล่ง / This is a teaching composite</b>: envelope ASME B73.1M A60; part names after Karassik Table 1; procedure after Girdhar &amp; Moniz and OSHA; performance from Towler &amp; Sinnott Ex 20.6–20.8.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. Table 7.2, pp. 254–255; Table 20.2, p. 957; §20.7, pp. 973–982; Ex 20.6–20.8, Fig. 20.17, pp. 976–981.',
    'American Petroleum Institute. (2004). <i>Centrifugal pumps for petroleum, petrochemical and natural gas industries</i> (API Standard 610, 10th ed.; ISO 13709:2003). pp. 6–7, 17–18, 34 (Table 5), 38.',
    'ASME. (1991). <i>Specification for horizontal end suction centrifugal pumps for chemical process</i> (ASME B73.1M-1991). Table 1 (p. 2), Table 2 (p. 4), §4.3–4.5 (p. 6), §4.8 (p. 11).',
    'Karassik, I. J., Messina, J. P., Cooper, P., &amp; Heald, C. C. (2008). <i>Pump handbook</i> (4th ed.). McGraw-Hill. pp. 2.130–2.131, 2.231–2.234, 2.249, 2.252, 12.170.',
    'Girdhar, P., &amp; Moniz, O. (2005). <i>Practical centrifugal pumps: Design, operation and maintenance</i>. Newnes. pp. 4, 31, 99–100, 111–121, 165–179.',
    'Perez, R. X., &amp; Bloch, H. P. (2022). <i>Pump wisdom: Essential centrifugal pump knowledge for operators and specialists</i> (2nd ed.). AIChE/Wiley. pp. 1–18, 34–35, 117–127, 191–196.',
    'Bachus, L., &amp; Custodio, A. (2003). <i>Know and understand centrifugal pumps</i>. Elsevier. pp. 25–29, 41, 53, 57–64.',
    'BP. (2005). <i>Hazardous substances in refineries</i>. IChemE. p. 50 (chlorine).',
    'BP Pakistan Exploration &amp; Production. (2001). <i>Energy isolation</i> (PRO/SFTY/006, Rev. 3), pp. 14–15.',
    'Economics Studio (instructor’s workbook), record D229: Seider et al. (2016), <i>Product and process design principles</i> (4th ed.), ch. 16, via the AssessCCUS cost database. The book itself was not read.',
    'Menon, E. S. (2005). <i>Piping calculations manual</i>. McGraw-Hill. Churchill equation, Eqs. 5.21–5.23, p. 279.',
    'Churchill, S. W. (1977, November). [Friction-factor equation]. <i>Chemical Engineering</i> (title, volume and pages not verified in the library; cited via Menon, 2005, p. 279).',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), (d)(1)–(6), (e)(1)–(3), pp. 493–494; 29 CFR 1910.219(i)(2) Couplings, p. 664.',
    'Nidec Motor Corporation. (2014). <i>Dimension print 07-2807: TEFC Corro-Duty, frame 182, 184T</i>. U.S. Motors.',
    'Projectmaterials. (n.d.). <i>Flange dimensions class 150</i> (values per ASME B16.5-2020; secondary source).',
    'ADNOC. (n.d.). <i>AGES-SP-05-001 Centrifugal pumps specification</i> (amendments to API 610 11th ed.), p. 17.',
  ],
};
