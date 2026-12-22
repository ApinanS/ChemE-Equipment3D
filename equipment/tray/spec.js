// Sieve-tray distillation column, single-pass cross-flow trays with segmental downcomers — Equipment3D pilot 3
// Tray sizes from Towler & Sinnott (2022) Ex 17.6 (bottom plate design: Dc 0.914 m, spacing 0.5 m, 12 % downcomer, 5 mm holes,
// 50 mm weir, 40 mm apron clearance); part names after Kister (1990) Fig. 7.1. Teaching composite: 5 of the 17 real trays, shortened shell.
import * as M from './model.js';
import { mat, cylY, ringY, at, group, box, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const TS = (p) => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p);
const KI = (p) => T('Kister (1990), ' + p, 'Kister (1990), ' + p);
const OS = (p) => T('29 CFR 1910.146, ' + p, '29 CFR 1910.146, ' + p);

// ---------- dimensions (m) ----------
const E = M.EX;
const R = E.Dc / 2, RO = R + 0.008;                    // shell ID 914 mm (Ex 17.6); wall visual
const SEG = M.segment(E.adFrac), DCW = SEG.hFrac * E.Dc, XC = R - DCW;   // downcomer width, weir chord position
const LW = 2 * Math.sqrt(R * R - XC * XC);            // weir length 0.698 m (lw/Dc 0.764)
const TP = E.tp / 1000, HW = E.hw / 1000, HAP = (E.hw - E.hapBelow) / 1000;
const TL0 = 1.40, TL1 = 5.40, HD = R / 2;              // tangent lines, 2:1 head depth (visual)
const YT = [2.70, 3.20, 3.70, 4.20, 4.70];             // tray decks, bottom → top, spacing lt = 0.5 m
const SIDE = k => (k % 2 === 0 ? 1 : -1);              // outlet (downcomer) side of tray k: +x or −x
const SUMP = 1.85;                                     // sump liquid level (visual)
const YMH = [2.27, 5.05];                              // shell manholes (below the bottom tray, above the top tray)
const RMH = 0.25;                                      // manhole ID 500 mm (visual, about 20 in)
const HYD0 = M.hydraulics({ load: 1 });

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), deck: mat(T3, 0xb9c2cc, 0.8, 0.32), man: mat(T3, 0xd3b35a, 0.8, 0.32),
    weir: mat(T3, 0x9aa6b3, 0.7, 0.38), apron: mat(T3, 0x7d8894, 0.6, 0.42), ring: mat(T3, 0x6b7785, 0.5, 0.45), hole: mat(T3, 0x1f2328, 0.2, 0.7),
    clamp: mat(T3, 0x1b1d22, 0.3, 0.6), pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5),
    blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9),
    clear: liq(0x1d4ed8, 0.55), froth: liq(0x93c5fd, 0.38),
  };
  return MAT;
}

// ---------- plane geometry helpers (x–z plane, extruded in y) ----------
function circlePoly(r, n = 96) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([r * Math.cos(a), r * Math.sin(a)]); } return p; }
function clip(poly, a, b, c) {      // keep a·x + b·z ≤ c (Sutherland–Hodgman)
  const out = [], f = p => a * p[0] + b * p[1] - c;
  for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length], fp = f(P), fq = f(Q);
    if (fp <= 0) out.push(P); if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); } }
  return out;
}
function slab(T3, poly, h) {         // extrude a convex x–z polygon from y = 0 up to y = h
  const sh = new T3.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  const g = new T3.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
}
const deckPoly = (s, zlo, zhi) => { let p = clip(circlePoly(R - 0.004), s, 0, XC); if (zlo !== undefined) { p = clip(p, 0, -1, -zlo); p = clip(p, 0, 1, zhi); } return p; };
const MW = 0.20;                     // tray-manway half-width: 400 mm wide centre strip (Kister 1990 p. 199 gives at least 16 × 20 in)

// sieve holes: 30° triangular pitch lp = (lp/dh)·dh from Eq 17.54 at Ah/Ap of the drawn layout; perforated zone inside the calming zones and edge strip
const LP = HYD0.lpdh * E.dh / 1000;
const HOLES = (() => {
  const pts = [], dz = LP * Math.sin(Math.PI / 3), xm = XC - E.calm, rm = R - E.edge;
  for (let j = -80; j <= 80; j++) { const z = j * dz, off = (j & 1) ? LP / 2 : 0;
    for (let i = -80; i <= 80; i++) { const x = i * LP + off; if (Math.abs(x) > xm || Math.hypot(x, z) > rm) continue;
      if (Math.abs(Math.abs(z) - MW) < 0.012) continue;   // no holes on the panel joint
      pts.push([x, z]); } }
  return pts;
})();
function holeMesh(T3, mt, pick) {
  const g = new T3.CircleGeometry(E.dh / 2000, 8); g.rotateX(-Math.PI / 2);
  const list = []; YT.forEach(y => HOLES.forEach(([x, z]) => { if (pick(z)) list.push([x, y + 0.0006, z]); }));
  const im = new T3.InstancedMesh(g, mt, list.length), d = new T3.Object3D();
  list.forEach((p, i) => { d.position.set(...p); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); return im;
}
function arcRingY(T3, ri, ro, y0, y1, phi0, dphi, seg = 48) {   // ring sector about y; LatheGeometry: x = r·sinφ, z = r·cosφ
  const pts = [[ri, y0], [ro, y0], [ro, y1], [ri, y1], [ri, y0]].map(([r, y]) => new T3.Vector2(r, y));
  return new T3.LatheGeometry(pts, seg, phi0, dphi);
}
function headY(T3, y0, dir, r, t) {   // 2:1 elliptical-looking head about y, open at y0, crown at y0 + dir·HD
  const o = [], i = [], n = 18;
  for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; o.push(new T3.Vector2(r * Math.cos(a) + 1e-4, y0 + dir * HD * Math.sin(a))); i.push(new T3.Vector2((r - t) * Math.cos(a) + 1e-4, y0 + dir * (HD - t) * Math.sin(a))); }
  const pts = [...o, ...i.reverse(), o[0]]; if (dir < 0) pts.reverse();   // keep outward normals for a downward head
  return new T3.LatheGeometry(pts, 64);
}
// radial nozzle on the shell at azimuth az (0 = +x, π/2 = +z): pipe and flange built along +x, then turned
function radial(T3, g, az, y) { g.rotateY(-az); g.translate(0, y, 0); return g; }
function pipeX(T3, r, x0, x1, seg = 32) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg, 1, false); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
function flangeX(T3, r, x0, x1) { return pipeX(T3, r, x0, x1, 40); }
function nozzle(T3, az, y, r, out, mt) {
  return [at(T3, radial(T3, pipeX(T3, r, R - 0.02, R + out), az, y), mt), at(T3, radial(T3, flangeX(T3, r + 0.055, R + out - 0.03, R + out), az, y), mt)];
}
// spectacle blind in a horizontal line along direction az, in its open position (ring in line, blank above); closing = slide down by SPEC
const SPEC = 0.26;
function spectacle(T3, az, y, rr, xr, mt) {
  const ring = pipeX(T3, rr + 0.045, xr, xr + 0.012, 40), hole = pipeX(T3, rr, xr - 0.001, xr + 0.013, 32);
  const blank = pipeX(T3, rr + 0.045, xr, xr + 0.012, 40); blank.translate(0, SPEC, 0);
  const web = new T3.BoxGeometry(0.012, SPEC - 2 * rr - 0.05, 0.05); web.translate(xr + 0.006, SPEC / 2, 0);
  return [at(T3, radial(T3, mergeGeometries([ring, blank, web]), az, y), mt), at(T3, radial(T3, hole, az, y), mats(T3).dark)];
}
function valveX(T3, az, y, r, x, M_) {   // gate valve with handwheel on a horizontal line (visual)
  const body = new T3.BoxGeometry(0.16, r * 2.4, r * 2.2); body.translate(x, 0, 0);
  const stem = new T3.CylinderGeometry(0.012, 0.012, 0.22, 10); stem.translate(x, r * 1.2 + 0.11, 0);
  const w = new T3.TorusGeometry(0.07, 0.008, 8, 28); w.rotateX(Math.PI / 2); w.translate(x, r * 1.2 + 0.22, 0);
  return [at(T3, radial(T3, mergeGeometries([body, stem]), az, y), M_.valve), at(T3, radial(T3, w, az, y), M_.wheel)];
}

// ---------- liquid (live: heights follow the Live tab) ----------
const LIQ = { weirs: [], tray: [], dcClear: [], dcFroth: [], sump: null, group: null, drained: false };
function setLiquid(h) {               // h: hydraulics() result
  const hl = (h.hw ?? E.hw) + h.how, top = E.lt * 1000 + (h.hw ?? E.hw);
  LIQ.tray.forEach(m => { m.scale.y = hl / 1000; }); LIQ.weirs.forEach(m => { m.scale.y = (h.hw ?? E.hw) / 1000; });
  const froth = Math.min(h.hb / 0.5, top + 40);            // froth density 0.5 (Towler 2022, p. 685); capped just above the weir of the tray above
  LIQ.dcClear.forEach(m => { m.scale.y = Math.min(h.hb, top + 40) / 1000; });
  LIQ.dcFroth.forEach(m => { m.position.y = m.userData.y0 + Math.min(h.hb, top) / 1000; m.scale.y = Math.max(froth - h.hb, 1) / 1000; });
}

// ---------- parts (names after Kister 1990, Fig. 7.1) ----------
const parts = [
  { id: 'shell', tag: '', name: T('เปลือกหอ หัวบนล่าง และหัวต่อ (Shell, heads and nozzles)', 'Shell, heads and nozzles'), explode: [0, 0, 0],
    func: T('ภาชนะรับความดัน ID 914 mm ความดันก้นหอประมาณ 1.18 bar หัวต่อ: ไอออกที่หัวบน reflux เข้าเหนือถาดบนสุด ไอจาก reboiler กลับเข้าใต้ถาดล่างสุด และผลิตภัณฑ์ก้นหอออกที่หัวล่าง', 'Pressure vessel, 914 mm ID, about 1.18 bar at the base. Nozzles: vapour out at the top head, reflux in above the top tray, reboiler vapour return below the bottom tray, bottoms out of the bottom head.'),
    funcRef: TS('Ex 17.6, pp. 686–688'), dimRef: T('ID ตาม Ex 17.6 ความหนาผนัง หัว ความสูง และขนาดหัวต่อเป็นเชิงภาพ แสดงเพียง 5 จาก 17 ถาด (ส่วนล่าง) และย่อความสูงของหอ', 'ID from Ex 17.6; wall, heads, height and nozzle sizes are visual; only 5 of the 17 trays (bottom section) are shown and the shell is shortened'),
    build(T3) { const M_ = mats(T3); return group(T3,
      at(T3, ringY(T3, R, RO, TL0, TL1, 64), M_.shell), at(T3, headY(T3, TL0, -1, RO, 0.008), M_.shell), at(T3, headY(T3, TL1, +1, RO, 0.008), M_.shell),
      at(T3, ringY(T3, 0.09, 0.10, TL1 + HD - 0.03, TL1 + HD + 0.20, 32), M_.shell), at(T3, ringY(T3, 0.09, 0.155, TL1 + HD + 0.17, TL1 + HD + 0.20, 32), M_.shell),   // vapour outlet
      nozzle(T3, Math.PI, 5.10, 0.04, 0.20, M_.shell), at(T3, cylY(T3, 0.04, 4.98, 5.10, 16), M_.pipe, [-(R - 0.07), 0, 0]),                                          // reflux in + internal down-pipe
      nozzle(T3, -Math.PI / 2, 2.12, 0.10, 0.25, M_.shell),                                                                                                          // reboiler return (back)
      at(T3, ringY(T3, 0.065, 0.075, TL0 - HD - 0.35, TL0 - HD + 0.02, 24), M_.shell),                                                                               // bottoms nozzle
      YMH.map(y => nozzle(T3, Math.PI / 2, y, RMH, 0.20, M_.shell)).flat(),
      at(T3, ringY(T3, 0.022, 0.03, TL1 + 0.12, TL1 + HD + 0.05, 16), M_.shell, [0.26, 0, 0]),                                                                       // vent
      nozzle(T3, 1.05 * Math.PI, 1.62, 0.03, 0.15, M_.shell)); } },                                                                                                  // steam-out / N2 purge connection
  { id: 'skirt', tag: '', name: T('Skirt (ฐานรองหอ)', 'Skirt'), explode: [0, -0.35, 0],
    func: T('ทรงกระบอกที่เชื่อมใต้หัวล่างรับน้ำหนักทั้งหอลงฐานราก มีช่องเข้าและช่องให้ท่อก้นหอลอดออก', 'Cylinder welded under the bottom head that carries the column onto the foundation; it has an access opening and a sleeve for the bottoms line.'),
    funcRef: T('ชื่อชิ้นส่วนทั่วไป (ไม่มีหน้าอ้างอิงในแหล่งของโครงการ)', 'Generic part name (no page in the project sources)'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3); const op = new T3.CircleGeometry(0.24, 32); op.translate(0, 0.62, RO + 0.003);
      return group(T3, at(T3, ringY(T3, R, RO, 0.03, TL0 - 0.06, 64), M_.skirt), at(T3, ringY(T3, R - 0.06, RO + 0.06, 0, 0.03, 64), M_.skirt), at(T3, op, M_.dark)); } },
  { id: 'rings', tag: '', name: T('Tray support ring และ downcomer bar (เชื่อมติดเปลือก)', 'Tray support rings and downcomer bars (welded)'), noCut: false, explode: [0, 0, 0],
    func: T('แหวนเชื่อมรอบเปลือกรองรับขอบถาด แท่งแนวตั้งที่เชื่อมกับเปลือกเป็นที่ยึดแผ่น downcomer แหวนไม่ควรยื่นเข้าไปในพื้นที่ downcomer และควรติดตั้งให้ได้ระดับ', 'A ring welded round the shell carries the tray edge; vertical bars welded to the shell carry the downcomer panels. The ring should not extend into the downcomer area and must be installed level.'),
    funcRef: T('Kister (1990), pp. 193–194, 196; Towler & Sinnott (2022), p. 681', 'Kister (1990), pp. 193–194, 196; Towler & Sinnott (2022), p. 681'), dimRef: T('แหวนกว้าง 50 mm (ปลายล่างของช่วง 50–75 mm ใน Towler p. 681) ขนาดแท่งเป็นเชิงภาพ · Ex 17.6 กำหนดถาดแบบ cartridge (p. 690) แต่โมเดลวาดถาดแบบแยกแผ่นบน support ring (Kister Fig. 7.1) เพื่อแสดงงานถอดในหอ', '50 mm ring (low end of the 50–75 mm on Towler p. 681); bar sizes visual · Ex 17.6 specifies cartridge-type trays (p. 690); the model draws sectional trays on support rings (Kister Fig. 7.1) so the field work can be shown'),
    build(T3) { const M_ = mats(T3), th = SEG.theta, gs = [];
      YT.forEach((y, k) => { const s = SIDE(k), c = s > 0 ? Math.PI / 2 : 3 * Math.PI / 2;
        gs.push(arcRingY(T3, R - 0.050, R, y - TP - 0.010, y - TP, c + th / 2, 2 * Math.PI - th));
        const y0 = (k ? YT[k - 1] : YT[0] - E.lt) + HAP; [-1, 1].forEach(sz => { const b = new T3.BoxGeometry(0.010, y - y0, 0.045); b.translate(s * (XC + 0.012), (y + y0) / 2, sz * (LW / 2 - 0.03)); gs.push(b); }); });
      return at(T3, mergeGeometries(gs), M_.ring); } },
  { id: 'decks', tag: '', name: T('แผ่นถาดเจาะรู (Sieve tray deck panels)', 'Sieve tray deck panels'), explode: [0, 0, 1.25],
    func: T('แผ่นเหล็กหนา 5 mm เจาะรู 5 mm ไอขึ้นผ่านรูเป็นฟองผ่านของเหลวบนถาด พื้นที่รูเท่ากับ 7 % ของพื้นที่ active ขอบรอบถาด 50 mm และ calming zone 50 mm ที่ฝั่งขาเข้าและขาออกไม่เจาะรู ฝั่งขาเข้าใต้ downcomer ของถาดบนเป็นแผ่นทึบ', '5 mm plate with 5 mm holes; vapour bubbles up through the holes into the liquid on the tray. Hole area is 7 % of the active area. A 50 mm edge strip and 50 mm calming zones at the inlet and outlet sides are unperforated; the inlet area under the downcomer from the tray above is solid.'),
    funcRef: TS('Ex 17.6, pp. 687–690; pp. 681–682'), dimRef: T('รูเรียงแบบสามเหลี่ยม pitch ' + (LP * 1000).toFixed(1) + ' mm (lp/dh = ' + HYD0.lpdh.toFixed(2) + ' จาก Eq. 17.54 ที่พื้นที่ของแบบนี้) วาดไว้ ' + (HOLES.length) + ' รูต่อถาด หนังสือได้ 1502 รูด้วย Ac 0.556 m² (ดู T27) การแบ่งแผ่นเป็นเชิงภาพ', 'Triangular pitch ' + (LP * 1000).toFixed(1) + ' mm (lp/dh = ' + HYD0.lpdh.toFixed(2) + ' from Eq. 17.54 for this layout); ' + HOLES.length + ' holes drawn per tray (the book gets 1502 with Ac 0.556 m², see T27); panel split is visual'),
    build(T3) { const M_ = mats(T3), gs = [];
      YT.forEach((y, k) => [[-R, -MW - 0.002], [MW + 0.002, R]].forEach(([a, b]) => { const g = slab(T3, deckPoly(SIDE(k), a, b), TP); g.translate(0, y - TP, 0); gs.push(g); }));
      return group(T3, at(T3, mergeGeometries(gs), M_.deck), holeMesh(T3, M_.hole, z => Math.abs(z) > MW)); } },
  { id: 'manways', tag: '', name: T('แผ่นทางลอด (Tray manway panels)', 'Tray manway panels'), explode: [0, 0.12, 1.55],
    func: T('แผ่นกลางของถาดแต่ละชั้นที่ถอดได้ทั้งจากด้านบนและด้านล่าง ให้คนงานผ่านจากถาดหนึ่งไปอีกถาดหนึ่ง ต้องใหญ่พอให้ปีนออกได้เร็วเมื่อฉุกเฉิน แต่ไม่หนักเกิน 65 lb และต้องผ่านช่อง manhole ของหอได้', 'Centre panel of each tray, removable from above and below, so workers can pass from tray to tray. Large enough to climb out quickly in an emergency, but no heavier than 65 lb and small enough to pass through the column manholes.'),
    funcRef: KI('p. 199 (Sec. 7.6)'), dimRef: T('กว้าง 400 mm ตลอดความยาวถาด (เชิงภาพ) Kister แนะนำอย่างน้อย 16 × 20 in · ถาดแบบ cartridge ของ Ex 17.6 (p. 690) ไม่มี manway แบบนี้', '400 mm wide across the tray (visual); Kister recommends at least 16 × 20 in · the cartridge trays of Ex 17.6 (p. 690) have no manways of this kind'),
    build(T3) { const M_ = mats(T3), gs = [];
      YT.forEach((y, k) => { const g = slab(T3, deckPoly(SIDE(k), -MW + 0.002, MW - 0.002), TP); g.translate(0, y - TP + 0.0003, 0); gs.push(g); });
      return group(T3, at(T3, mergeGeometries(gs), M_.man), holeMesh(T3, M_.hole, z => Math.abs(z) < MW)); } },
  { id: 'weirs', tag: '', name: T('ฝายขาออก (Outlet weirs)', 'Outlet weirs'), explode: [0, 0, 0.95],
    func: T('แผ่นตั้งสูง 50 mm ที่ขอบขาออกของถาดคุมความลึกของของเหลวบนถาด ของเหลวล้นข้ามฝายลง downcomer ฝายสูงขึ้นประสิทธิภาพถาดดีขึ้นแต่ความดันตกเพิ่ม', '50 mm high plate at the outlet edge of the tray that sets the liquid depth on the tray; the liquid spills over it into the downcomer. A higher weir raises tray efficiency but also the pressure drop.'),
    funcRef: TS('p. 680; Ex 17.6, p. 688'), dimRef: T('ความสูง 50 mm และยาว ' + (LW * 1000).toFixed(0) + ' mm (lw/Dc 0.764 จากเรขาคณิตของ Ad/Ac 0.12; หนังสืออ่าน 0.76 จาก Fig. 17.39)', '50 mm high, ' + (LW * 1000).toFixed(0) + ' mm long (lw/Dc 0.764 from the geometry of Ad/Ac 0.12; the book reads 0.76 from Fig. 17.39)'),
    build(T3) { const M_ = mats(T3), out = [];
      YT.forEach((y, k) => { const g = new T3.BoxGeometry(0.005, 1, LW - 0.01); g.translate(0, 0.5, 0); const w = at(T3, g, M_.weir, [SIDE(k) * (XC - 0.003), y, 0]); w.scale.y = HW; LIQ.weirs.push(w); out.push(w); });
      return group(T3, out); } },
  { id: 'downcomers', tag: '', name: T('แผ่น downcomer (Downcomer aprons)', 'Downcomer aprons'), explode: [0, 0, 0.7],
    func: T('แผ่นตั้งแนวคอร์ดที่กั้นช่อง downcomer (12 % ของพื้นที่หอ) ของเหลวไหลลงในช่องนี้ ไอที่ติดมาแยกตัวออก แล้วของเหลวลอดใต้ขอบล่างของแผ่นซึ่งสูงจากถาดล่าง 40 mm (hap = hw − 10 mm) ระยะลอดนี้ต้องตั้งให้ตรงตอนติดตั้ง', 'Chordal plate that walls off the downcomer (12 % of the column area). Liquid falls through it, entrained vapour disengages, and the liquid flows out under the apron edge, 40 mm above the tray below (hap = hw − 10 mm). The clearance must be set correctly at installation.'),
    funcRef: T('Towler & Sinnott (2022), pp. 684–685; Ex 17.6, p. 689; Kister (1990), p. 265', 'Towler & Sinnott (2022), pp. 684–685; Ex 17.6, p. 689; Kister (1990), p. 265'), dimRef: T('downcomer ล่างสุดวาดสั้นตามระยะถาด ไม่ได้วาด seal pan', 'The bottom downcomer is drawn to a normal tray spacing; no seal pan is drawn'),
    build(T3) { const M_ = mats(T3), gs = [];
      YT.forEach((y, k) => { const s = SIDE(k), y0 = (k ? YT[k - 1] : YT[0] - E.lt) + HAP; const g = new T3.BoxGeometry(0.005, y - y0, LW - 0.01); g.translate(s * (XC + 0.003), (y + y0) / 2, 0); gs.push(g); });
      return at(T3, mergeGeometries(gs), M_.apron); } },
  { id: 'clamps', tag: '', name: T('ตัวหนีบและน็อตยึดถาด (Hold-down clamps and bolts)', 'Hold-down clamps and bolts'), noShadow: true, explode: [0, 0.10, 1.25],
    func: T('ตัวหนีบยึดแผ่นถาดเข้ากับ support ring และน็อตยึดแผ่น manway ควรถอดได้จากด้านบนของถาด ระยะห่างควรให้ผู้ผลิตถาดกำหนด', 'Clamps hold the tray panels to the support ring, and bolts hold the manway panel; they should be accessible from the top of the tray. Let the tray manufacturer specify fastener type and spacing.'),
    funcRef: KI('pp. 196–197, 199 (Sec. 7.5)'), dimRef: T('จำนวนและระยะเป็นเชิงภาพ', 'Number and spacing are visual'),
    build(T3) { const gs = [];
      YT.forEach((y, k) => { const s = SIDE(k), c = s > 0 ? 0 : Math.PI, th = SEG.theta;
        for (let a = c + th / 2 + 0.06; a < c + 2 * Math.PI - th / 2 - 0.03; a += 0.17) { const b = new T3.BoxGeometry(0.03, 0.010, 0.022); b.rotateY(-a); b.translate((R - 0.022) * Math.cos(a), y + 0.005, (R - 0.022) * Math.sin(a)); gs.push(b); }
        [-1, 1].forEach(sz => { for (let x = -XC - (s < 0 ? -0.04 : 0); x < XC - 0.03; x += 0.11) { if (s * x > XC - 0.02) continue; const b = new T3.CylinderGeometry(0.007, 0.007, 0.008, 6); b.translate(x + 0.02, y + 0.004, sz * MW); gs.push(b); } }); });
      return at(T3, mergeGeometries(gs), mats(T3).clamp); } },
  { id: 'liquid', tag: '', name: T('ของเหลวและฟองขณะเดินเครื่อง', 'Liquid and froth in operation'), noShadow: true, explode: [0, 0, 0],
    func: T('สีเข้ม: ของเหลวใส (clear liquid) บนถาดสูง hw + how และใน downcomer สูง hb · สีอ่อน: ฟองใน downcomer ที่ความหนาแน่นฟอง 0.5 สูงถึง hb/0.5 ความสูงเปลี่ยนตามแท็บ Live ถ้าฟองใน downcomer สูงเกินฝายของถาดบน หอจะ flood', 'Dark: clear liquid on the trays (hw + how) and in the downcomers (hb). Light: downcomer froth at a froth density of 0.5, up to hb/0.5. Heights follow the Live tab; if the downcomer froth rises above the weir of the tray above, the column floods.'),
    funcRef: TS('pp. 679, 684–685'), dimRef: T('ความสูงจากการคำนวณ ไม่ได้วาดฟองบนถาด', 'Heights from the calculation; the froth on the trays is not drawn'),
    build(T3) { const M_ = mats(T3), out = [];
      YT.forEach((y, k) => { const s = SIDE(k), m = at(T3, slab(T3, deckPoly(s), 1), M_.clear, [0, y, 0]); out.push(m); LIQ.tray.push(m);
        if (k) { const yb = YT[k - 1], poly = clip(clip(circlePoly(R - 0.004), -s, 0, -(XC + 0.006)), 0, 0, 1);
          const c = at(T3, slab(T3, poly, 1), M_.clear, [0, yb, 0]); out.push(c); LIQ.dcClear.push(c);
          const f = at(T3, slab(T3, poly, 1), M_.froth, [0, yb, 0]); f.userData.y0 = yb; out.push(f); LIQ.dcFroth.push(f); } });
      const prof = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; prof.push(new T3.Vector2((R - 0.004) * Math.sin(a) + 1e-4, TL0 - (HD - 0.008) * Math.cos(a))); }
      prof.push(new T3.Vector2(R - 0.004, SUMP), new T3.Vector2(1e-4, SUMP)); LIQ.sump = at(T3, new T3.LatheGeometry(prof, 48), M_.clear); out.push(LIQ.sump);
      LIQ.group = group(T3, out); setLiquid(HYD0); return LIQ.group; } },
  { id: 'mhCovers', tag: '', name: T('ฝา manhole ของหอ (Column manhole covers)', 'Column manhole covers'), explode: [0, 0, 0.6],
    func: T('ฝาหน้าแปลนทึบที่ปิด manhole ของหอ แขวนกับ davit ให้เปิดได้ คนงานเข้า ส่งเครื่องมือ และลำเลียงแผ่นถาดผ่านช่องนี้ ห้ามเปิดหรือ "ยื่นหัวเข้าไป" ก่อนได้ใบอนุญาตเข้าที่อับอากาศ', 'Blind flange that closes each column manhole, hung on a davit. Workers, tools and tray panels pass through the manhole. No opening or "sticking a head in" before the confined-space entry permit is issued.'),
    funcRef: T('Kister (1990), pp. 260, 262', 'Kister (1990), pp. 260, 262'), dimRef: T('ID 500 mm และ davit เป็นเชิงภาพ', '500 mm ID and davit are visual'),
    build(T3) { const M_ = mats(T3), out = [];
      YMH.forEach(y => { out.push(at(T3, radial(T3, flangeX(T3, RMH + 0.055, R + 0.20, R + 0.235), Math.PI / 2, y), M_.cover));
        const h = new T3.TorusGeometry(0.06, 0.008, 8, 20, Math.PI); h.translate(0, 0, 0); h.rotateY(Math.PI / 2); h.translate(R + 0.24, 0, 0); out.push(at(T3, radial(T3, h, Math.PI / 2, y), M_.clamp));
        out.push(at(T3, cylY(T3, 0.016, y - 0.02, y + 0.42, 10), M_.clamp, [RMH + 0.08, 0, R + 0.22]), at(T3, new T3.BoxGeometry(0.03, 0.03, 0.16).translate(0, 0, -0.06), M_.clamp, [RMH + 0.08, y + 0.42, R + 0.30])); });
      return group(T3, out); } },
  { id: 'piping', tag: '', name: T('ท่อต่อและวาล์วตัดแยก', 'Connected lines and isolation valves'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อไอออก reflux ไอจาก reboiler และท่อก้นหอ พร้อมวาล์วตัดแยก วาล์วอย่างเดียวไม่พอสำหรับเข้าในหอ เพราะอาจรั่วหรือถูกเปิดโดยไม่ตั้งใจ ต้องใส่ blind และคล้องกุญแจวาล์ว', 'Vapour, reflux, reboiler-return and bottoms lines with isolation valves. Valves alone are not enough for column entry, because they may leak or be opened by mistake: the lines are blinded and the valves locked.'),
    funcRef: KI('p. 259'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.32, out = [];
      out.push(at(T3, cylY(T3, 0.10, TL1 + HD + 0.20, yv, 24), M_.pipe), at(T3, new T3.SphereGeometry(0.10, 20, 12), M_.pipe, [0, yv, 0]), at(T3, radial(T3, pipeX(T3, 0.10, 0, 1.15), Math.PI, yv), M_.pipe), ...valveX(T3, Math.PI, yv, 0.10, 0.80, M_));
      out.push(at(T3, radial(T3, pipeX(T3, 0.04, R + 0.20, R + 0.95), Math.PI, 5.10), M_.pipe), ...valveX(T3, Math.PI, 5.10, 0.04, R + 0.62, M_));
      out.push(at(T3, radial(T3, pipeX(T3, 0.10, R + 0.25, R + 1.10), -Math.PI / 2, 2.12), M_.pipe), ...valveX(T3, -Math.PI / 2, 2.12, 0.10, R + 0.75, M_));
      const yb = 0.70; out.push(at(T3, cylY(T3, 0.065, yb, TL0 - HD - 0.35, 20), M_.pipe), at(T3, new T3.SphereGeometry(0.065, 16, 10), M_.pipe, [0, yb, 0]), at(T3, radial(T3, pipeX(T3, 0.065, 0, R + 0.95), Math.PI / 2, yb), M_.pipe), ...valveX(T3, Math.PI / 2, yb, 0.065, R + 0.62, M_));
      return group(T3, out); } },
  { id: 'utilities', tag: '', name: T('Vent และหัวต่อไอน้ำ/ไนโตรเจน', 'Vent and steam / nitrogen connection'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('vent ที่หัวบนใช้ระบายไอตอนลดความดัน ไล่ไนโตรเจน และไล่ไอน้ำ หัวต่อที่ส่วนล่างใช้ป้อนไนโตรเจนหรือไอน้ำ ท่อ purge ควรปลดออก (หรืออย่างน้อยใส่ blind) ระหว่างเดินเครื่องปกติ', 'The vent on the top head is used when depressuring, nitrogen purging and steaming out; the low connection admits nitrogen or steam. Purge lines should be disconnected (or at least blinded) in normal operation.'),
    funcRef: KI('pp. 290, 303'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), out = [];
      out.push(at(T3, cylY(T3, 0.022, TL1 + HD + 0.05, TL1 + HD + 0.30, 12), M_.pipe, [0.26, 0, 0]), at(T3, new T3.BoxGeometry(0.07, 0.09, 0.07), M_.valve, [0.26, TL1 + HD + 0.20, 0]));
      out.push(at(T3, radial(T3, pipeX(T3, 0.03, R + 0.15, R + 0.55), 1.05 * Math.PI, 1.62), M_.pipe), ...valveX(T3, 1.05 * Math.PI, 1.62, 0.03, R + 0.34, M_));
      return group(T3, out); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นปิดรูปเลข 8 ที่ติดระหว่างหน้าแปลนฝั่งหอของวาล์ว ด้านวงแหวนให้ของไหลผ่านเวลาเดินเครื่อง ด้านแผ่นทึบปิดท่อสนิทเวลาเข้าในหอ (positive isolation) ต้องทนความดันสูงสุดของท่อ ติดป้าย และลงในรายการ blind', 'Figure-8 plate between flanges on the column side of each valve. The ring side lets fluid through in operation; the blank side closes the line completely for column entry (positive isolation). It must hold the line’s maximum pressure, be tagged, and be entered on the blind list.'),
    funcRef: T('Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุนเพื่อให้เห็นตำแหน่งปิด', 'Visual; drawn sliding down instead of swinging, to show the closed position'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.32;
      return group(T3, spectacle(T3, Math.PI, yv, 0.10, 0.30, M_.blind), spectacle(T3, Math.PI, 5.10, 0.04, R + 0.23, M_.blind),
        spectacle(T3, -Math.PI / 2, 2.12, 0.10, R + 0.28, M_.blind), spectacle(T3, Math.PI / 2, 0.70, 0.065, R + 0.25, M_.blind)); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const out = [];
  [-0.12, 0.05, 0.16].forEach((z, j) => {              // liquid: reflux → tray by tray across and down → sump → bottoms
    const pts = [[-(R + 0.5), 5.10, 0], [-(R - 0.07), 5.06, 0], [-(R - 0.07), 4.78, z]];
    for (let k = YT.length - 1; k >= 0; k--) { const s = SIDE(k), y = YT[k];
      pts.push([-s * (XC - 0.02), y + 0.04, z], [s * (XC - 0.06), y + 0.04, z], [s * (XC + 0.05), y - 0.02, z * 0.8], [s * (XC + 0.08), (k ? YT[k - 1] : SUMP) + 0.14, z * 0.8]);
      if (k) pts.push([s * (XC - 0.04), YT[k - 1] + 0.025, z]); }
    pts.push([0.1 * j, SUMP - 0.15, z], [0, TL0 - HD - 0.1, 0], [0, 0.72, 0], [0, 0.70, R + 1.0]);
    out.push({ color: 0x1d4ed8, n: 70, pts }); });
  [-0.22, 0.0, 0.2].forEach((x, j) => {                // vapour: reboiler return → up through the holes → top → vapour line
    const pts = [[0, 2.12, -(R + 1.0)], [0, 2.12, -(R - 0.1)], [x, 2.35, -0.10 + 0.08 * j]];
    YT.forEach((y, k) => { pts.push([x + 0.04 * SIDE(k), y - 0.10, 0.05 * (j - 1)], [x, y + 0.12, 0.08 * (j - 1)]); });
    pts.push([x * 0.5, 5.2, 0], [0, TL1 + HD + 0.1, 0], [0, TL1 + HD + 0.32, 0], [-1.15, TL1 + HD + 0.32, 0]);
    out.push({ color: 0xf59e0b, n: 50, pts }); });
  return out;
}

// ---------- field work: column entry for tray work (Kister 1990 + OSHA 29 CFR 1910.146 / .147) ----------
const ALLVALVES = ['piping', 'utilities'];
const fieldSteps = [
  { highlight: ['liquid', 'piping'], title: T('1. หยุดหอ ทำให้เย็นลงช้า ๆ และระบายของเหลว', '1. Shut down, cool slowly and drain'),
    text: T('หอที่มีของร้อนที่ควบแน่นได้ต้องทำให้เย็นลงช้า ๆ ตอนหยุด เพราะการควบแน่นเร็วเกินไปทำให้เกิดปัญหา ระบายของเหลวด้วยอัตราที่จำกัดเมื่อถาดล่างยังท่วม ถ้าดึงของเหลวออกเร็วกว่าที่ไหลลงผ่านถาดได้ จะเกิดช่องไอใต้ถาดล่างจนถาดรับน้ำหนักของเหลวทั้งหมดและพังต่อเนื่องขึ้นไป', 'Columns containing hot condensable material must be cooled slowly at shutdown, since rapid condensation causes trouble. Restrict the drain rate while the bottom trays are flooded: if liquid is withdrawn faster than it can flow down through the trays, a vapour gap forms below the bottom tray, which then carries all the liquid above it and can collapse, with a cascade of trays failing up the column.'),
    ref: KI('Sec. 12.6, p. 324; Sec. 12.9, p. 332') },
  { highlight: ['utilities'], title: T('2. ลดความดันแล้วไล่สารไวไฟด้วยไนโตรเจน', '2. Depressure, then purge with nitrogen'),
    text: T('ลดความดันโดยไม่ให้อัตราไอสูงเกิน (ไอมากเกินทำให้ flood และของเหลวพุ่งเข้าท่อระบาย) แล้วไล่ด้วยไนโตรเจนก่อนอบไอน้ำเพื่อกำจัดสารไวไฟ การไล่แบบอัดแล้วระบายซ้ำหลายรอบเข้าถึงซอกในหอได้ดีกว่าการกวาดผ่าน ตรวจความบริสุทธิ์ของแก๊สที่ใช้ไล่ และเปิดวาล์วตัดแยกในท่อของหอไว้ระหว่างไล่ เพื่อไม่ให้ของเหลวค้างใน bonnet', 'Depressure without excessive vapour rates (they can flood the column and lift liquid into the relief header). Then purge with nitrogen before steaming, to remove combustibles. Repeated pressuring and depressuring reaches pockets that a sweep bypasses. Test the purity of the purge gas, and keep the isolation valves in the column piping open during the purge so nothing is trapped in their bonnets.'),
    ref: KI('Sec. 11.2, p. 289; Sec. 11.3, pp. 289–290') },
  { highlight: ['utilities', 'shell'], title: T('3. อบไอน้ำ (steam out) แล้วระบายจุดต่ำ', '3. Steam out and drain the low points'),
    text: T('เปิด drain และ vent หลักก่อน (ถ้ามีสารอันตราย ให้อบไอน้ำโดยระบายไปท่อ flare ก่อน) ป้อนไอน้ำช้ามากจนหอร้อนขึ้น อบจนไอน้ำแห้งไหลออกจากทุก vent ต่อเนื่อง 20–30 นาที เมื่อเลิกอบให้เปิดหอรับอากาศหรือแก๊สทันที ไม่เช่นนั้นไอน้ำที่ควบแน่นทำให้เกิดสุญญากาศ แล้วระบายน้ำที่จุดต่ำทุกจุด', 'Open the key drains and vents first (when hazardous chemicals are present, steam first to the flare header). Admit steam extremely slowly until the column warms up, and continue until dry steam flows freely from all vents for 20–30 minutes. When steaming stops, open the column to air (or gas) at once, or condensing steam can pull a vacuum; then drain all low points.'),
    ref: KI('Sec. 11.8, p. 303') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, -SPEC, 0] }], highlight: ALLVALVES, title: T('4. ตัดแยกแบบ positive isolation และ LOTO', '4. Positive isolation and lockout/tagout'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก แล้วใส่ blind (หรือปลดท่อ) ทุกเส้นที่ต่อกับหอ รวมไอน้ำ ไนโตรเจน น้ำ และสื่อร้อนของ reboiler การปิดวาล์วอย่างเดียวใช้ไม่ได้ ติด blind ใกล้หอที่สุดและอยู่ฝั่งหอของวาล์ว ท่อ vent และ blowdown ควรปลดออกเลย คล้องกุญแจวาล์ว ติดป้าย "Danger: workers in column" ทำรายการ blind พร้อมลงชื่อเวลาที่ติด และ lock out อุปกรณ์ไฟฟ้า', 'Tell the affected people before any lock goes on. Blind (or disconnect) every line to the column, including steam, nitrogen, water and the reboiler heating medium; closing valves is not enough. Fit blinds as close to the column as possible, on the column side of the valves; disconnect vent and blowdown lines altogether. Lock the valves, post "Danger: workers in column", keep a signed blind list, and lock out electrical equipment.'),
    ref: T('Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467; 29 CFR 1910.147(c)(9), p. 493; (d)(3)–(4), p. 493', 'Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467; 29 CFR 1910.147(c)(9), p. 493; (d)(3)–(4), p. 493') },
  { loto: true, moves: [{ parts: ['mhCovers'], by: [0.55, 0, 0.30] }], title: T('5. เปิด manhole และระบายอากาศ', '5. Open the manholes and ventilate'),
    text: T('เปิด manhole แล้วใช้พัดลมเป่าอากาศเข้าจากล่างขึ้นบน ไม่ใช้พัดลมดูดออก (ไอไวไฟอาจผ่านใบพัด) ช่องลมเข้าต้องอยู่ในอากาศสะอาด และเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ในหอ ปิดกั้น manhole ด้วยแผงกั้นเมื่อยังไม่อนุญาตให้เข้า', 'Open the manholes and force air in from the bottom up with a blower; avoid exhaust fans (a combustible mixture may pass through the impeller). The intake must be in clear air, and the supply must run continuously while people are inside. Barricade the manholes while entry is not authorized.'),
    ref: KI('Sec. 10.3, pp. 260, 262') },
  { loto: true, highlight: ['mhCovers'], cut: true, title: T('6. ตรวจบรรยากาศในหอ', '6. Test the atmosphere inside'),
    text: T('ก่อนเข้าต้องวัดได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LEL และสารพิษต่ำกว่า TLV เก็บตัวอย่างจากในหอด้วยท่อเก็บตัวอย่าง ไม่ใช่ใกล้ manhole และวัดซ้ำเป็นระยะ วัดตามลำดับ: ออกซิเจนก่อน แล้วแก๊สและไอไวไฟ แล้วจึงแก๊สและไอพิษ ส่วนที่เข้าไม่ถึงให้ถือว่ายังมีสารเคมีอยู่ คราบที่พบให้เปียกหรือคลุมด้วยแก๊สเฉื่อยจนทำความสะอาด', 'Before entry the atmosphere must contain 19.5–23.5 % oxygen, less than 10 % of the LEL of combustibles, and toxics below their TLV. Sample from inside the column with a sampling tube, not near the manhole, and repeat at intervals. Test in this order: oxygen first, then combustible gases and vapours, then toxic gases and vapours. Assume unreachable pockets still hold column chemicals; keep any deposits wet or inerted until cleaned.'),
    ref: T('Kister (1990), Sec. 10.3, p. 260; 29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472', 'Kister (1990), Sec. 10.3, p. 260; 29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472') },
  { loto: true, highlight: ['mhCovers'], cut: true, title: T('7. ใบอนุญาตเข้า ผู้เฝ้า และแผนช่วยเหลือ', '7. Entry permit, attendant and rescue plan'),
    text: T('ผู้รับผิดชอบความปลอดภัยออกใบอนุญาตเข้าเป็นลายลักษณ์อักษร ระบุงาน วันเวลา และข้อกำหนดทั้งหมด มีอายุไม่เกินหนึ่งกะหรือหนึ่งวัน สำเนาหนึ่งอยู่หน้างานอีกหนึ่งในห้องควบคุม ต้องมีผู้เฝ้าที่ manhole ตลอดเวลาที่มีคนอยู่ข้างใน มีแผนอพยพและช่วยเหลือที่ฝึกซ้อมแล้ว การ "ยื่นหัวเข้าไปดู" อันตรายเท่ากับการเข้า', 'The safety officer issues a written entry permit stating the job, date, duration and all requirements, valid for one shift or at most one day; one copy at the job site and one in the control room. An attendant stands at the manhole whenever anyone is inside, and evacuation and rescue procedures are prepared and practised. "Sticking a head in" is as hazardous as entry.'),
    ref: T('Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472', 'Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472') },
  { loto: true, cut: true, moves: [{ parts: ['clamps'], by: [0, 0.05, 0] }, { parts: ['manways'], by: [0, 0.16, 0] }], title: T('8. ถอดน็อตและยก manway ของถาด', '8. Unbolt and lift the tray manways'),
    text: T('ถอดน็อตและตัวหนีบจากด้านบนของถาด ในงานที่มีการกัดกร่อนให้เตรียมลูกบ๊อกหลายขนาดเพราะหัวน็อตหลายตัวมักผุ ยกแผ่น manway (ถอดได้ทั้งบนและล่าง) เพื่อเดินทางลงถาดถัดไป ในหอที่ใช้กับสารกัดกร่อนให้ยืนบนคานรองรับ (ถ้ามี) ไม่ใช่บนแผ่นถาดที่อาจผุ ระวังของหล่นเมื่อมีหลายทีมทำงานคนละระดับ', 'Remove the bolts and clamps from the top side of the tray; in corrosive service carry several socket sizes, since several bolt heads will be corroded. Lift the manway panels (top- and bottom-removable) to pass down from tray to tray. In corrosive service stand on the support beams (where fitted), not on tray sections that may be weakened. Guard against dropped tools when crews work at different levels.'),
    ref: T('Kister (1990), Sec. 7.5–7.6, p. 199; Sec. 10.3, p. 261; Sec. 10.4, p. 263', 'Kister (1990), Sec. 7.5–7.6, p. 199; Sec. 10.3, p. 261; Sec. 10.4, p. 263') },
  { loto: true, cut: true, moves: [{ parts: ['clamps'], by: [0, 0.05, 0] }, { parts: ['manways'], by: [0.0, 0.16, 0] }, { parts: ['decks'], by: [0, 0.10, 0] }], highlight: ['decks', 'rings'], title: T('9. ถอดแผ่นถาด ส่งออกทาง manhole แล้วทำความสะอาด', '9. Remove the tray panels through the manhole and clean'),
    text: T('ก่อนเริ่มตรวจว่าแผ่นถาดผ่าน manhole ได้ ถ้าคราบอาจติดไฟเองได้ (pyrophoric) ให้ท่วมถาดด้วยน้ำแล้วลดระดับลงทีละถาด ตั้งแผงกั้นเคลื่อนที่บน support ring เหนือหัวคนงานขณะชักรอกชิ้นส่วน และมี safety line ตลอด ล้างถาดและเปลือกด้วยน้ำแรงดันสูงหรือขัดมือ (หมายเหตุ: ภาพยกแผ่นขึ้นเล็กน้อยแทนการส่งออกทีละชิ้น)', 'Check first that the panels fit through the manhole. If deposits may be pyrophoric, cover the trays with water and lower the level one tray at a time. Set a movable bulkhead on a support ring above the workers while pieces are hoisted, and keep a safety line in place. Clean trays and shell by high-pressure water jetting or by hand. (The animation lifts the panels slightly instead of passing them out piece by piece.)'),
    ref: KI('Sec. 10.3, p. 262; Sec. 10.4, pp. 262–264') },
  { loto: true, resetParts: ['decks', 'manways', 'clamps'], cut: true, highlight: ['downcomers', 'weirs', 'decks', 'clamps'], title: T('10. ติดตั้งถาดกลับและตรวจระยะ', '10. Reinstall the trays and check the settings'),
    text: T('ติดตั้งจากล่างขึ้นบน ส่งชิ้นตามลำดับ: downcomer ก่อน แล้วแผ่นใต้ downcomer แผ่นด้านข้าง แผ่นกลาง และ manway สุดท้าย ตั้งความยาวแผ่น downcomer ให้ได้ระยะลอด 40 mm (ใช้ไม้ตัดเป็นตัววัด) ติดแผ่น downcomer ด้านผนังของแท่งรองรับ support ring (และคานรองรับ ถ้ามี) ต้องได้ระดับ วิศวกรควรสุ่มตรวจระหว่างติดตั้ง', 'Install from the bottom up, passing pieces in the order they go in: downcomers first, then under-downcomer panels, side panels, centre panels and finally the manways. Adjust the downcomer panels to the 40 mm clearance (wooden spacer blocks help); fit them on the wall side of the support bars. Rings (and beams, where fitted) must be level. The engineer should spot-check during installation.'),
    ref: T('Kister (1990), Sec. 7.3, p. 193; Sec. 10.5, pp. 264–265; Towler & Sinnott (2022), Ex 17.6, p. 689', 'Kister (1990), Sec. 7.3, p. 193; Sec. 10.5, pp. 264–265; Towler & Sinnott (2022), Ex 17.6, p. 689') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCovers'], title: T('11. ปิดหอ ถอด blind ปลด LOTO และไล่อากาศ', '11. Box up, remove the blinds, release LOTO and purge'),
    text: T('ตรวจว่าเครื่องมือและของทุกชิ้นออกจากหอ ทุกคนออกแล้ว ปิด manhole ถอด blind ตามรายการ (ลงชื่อเวลา) ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง แล้วแจ้งผู้เกี่ยวข้องว่าปลดกุญแจแล้ว ก่อนเดินเครื่องไล่อากาศด้วยแก๊สเฉื่อย แล้วจึงอัดความดันจากด้านล่างของหอขึ้นไป (สำคัญมากกับถาดแบบ valve)', 'Check that every tool and loose item is out of the column and that everyone is clear; close the manholes. Remove the blinds against the signed list and have each lock removed by the person who applied it; then tell the affected people that the locks are off. Before start-up, purge the air with inert gas, then pressure the column from the bottom upward (most important with valve trays).'),
    ref: T('Kister (1990), Sec. 11.2, p. 289; Sec. 11.3, p. 289; Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494', 'Kister (1990), Sec. 11.2, p. 289; Sec. 11.3, p. 289; Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const faults = [
  { id: 'flood', parts: ['decks', 'downcomers', 'liquid'], title: T('Flooding', 'Flooding'),
    symptom: T('ความดันตกของหอสูงขึ้นมาก ของเหลวสะสมในหอ การแยกแย่ลง', 'Column pressure drop climbs sharply, liquid builds up in the column and separation falls off.'),
    cause: T('อัตราไอสูงเกินขีด flooding (Eq. 17.49) หรือของเหลวและฟองใน downcomer สูงเกินฝายของถาดบน (Eq. 17.59) ลองตั้ง throughput สูงในแท็บ Live', 'Vapour rate above the flooding limit (Eq. 17.49), or liquid and froth in the downcomer rising above the weir of the tray above (Eq. 17.59). Try a high throughput in the Live tab.'),
    remedy: T('ออกแบบที่ 80–85 % ของ flooding ให้ hb ไม่เกินครึ่งหนึ่งของ (lt + hw) และฟองใน downcomer ไม่เกิน 80 % ของระยะถาด (Kister 1992) ลดภาระหรือขยาย downcomer', 'Design at 80–85 % of flooding, keep hb below half of (lt + hw) and the downcomer froth below 80 % of the tray spacing (Kister 1992); cut the load or enlarge the downcomer.'),
    ref: TS('pp. 676, 684–685') },
  { id: 'weep', parts: ['decks', 'liquid'], title: T('Weeping / dumping', 'Weeping and dumping'),
    symptom: T('ของเหลวรั่วลงผ่านรูของถาด ประสิทธิภาพถาดลดลงเมื่อเดินที่อัตราต่ำ', 'Liquid leaks down through the tray holes; tray efficiency drops at low rates.'),
    cause: T('ความเร็วไอในรูที่อัตราต่ำสุดต่ำกว่าจุด weep (Eq. 17.52) เพราะพื้นที่รูมากเกินหรือเดินเครื่องต่ำเกินไป', 'At the lowest rate the hole velocity falls below the weep point (Eq. 17.52), from too much hole area or too low a throughput.'),
    remedy: T('เลือกพื้นที่รูให้ความเร็วที่อัตราต่ำสุดยังสูงกว่าจุด weep ชัดเจน (ใน Ex 17.6 ลดจาก 10 % เป็น 7 %)', 'Choose the hole area so that at the lowest rate the hole velocity is still well above the weep point (Ex 17.6 cuts it from 10 % to 7 %).'),
    ref: TS('p. 678; Ex 17.6, pp. 688–689') },
  { id: 'entrain', parts: ['decks', 'liquid'], title: T('Entrainment สูง', 'Excessive entrainment'),
    symptom: T('ประสิทธิภาพถาดลดลงเมื่อใกล้ flooding', 'Tray efficiency falls as flooding is approached.'),
    cause: T('ไอพาหยดของเหลวขึ้นไปถาดบน fractional entrainment ψ จาก Fig. 17.36 เพิ่มตาม % flooding', 'Vapour carries liquid drops up to the tray above; the fractional entrainment ψ from Fig. 17.36 rises with the percentage of flooding.'),
    remedy: T('ให้ ψ ไม่เกินประมาณ 0.1 ถ้าเกินให้กลับไปเพิ่มเส้นผ่านศูนย์กลางหรือระยะถาด', 'Keep ψ below about 0.1; if it is higher, go back and enlarge the diameter or tray spacing.'),
    ref: TS('pp. 676–678') },
  { id: 'dc', parts: ['downcomers', 'liquid'], title: T('Downcomer backup / clearance ผิด', 'Downcomer backup or wrong clearance'),
    symptom: T('หอ flood ก่อนถึงขีด flooding ของไอ', 'The column floods before its vapour flooding limit.'),
    cause: T('ความดันตกของถาดหรือความดันตกใต้ apron สูง (ระยะลอดแคบ Eq. 17.60) ทำให้ของเหลวค้างใน downcomer สูง หรือระยะลอดตั้งผิดตอนติดตั้ง เวลาอยู่ใน downcomer น้อยกว่า 3 s ไอแยกตัวไม่ทัน', 'High tray pressure drop or a high apron loss (small clearance, Eq. 17.60) backs liquid up the downcomer; or the clearance was set wrongly at installation. Below 3 s residence time, entrained vapour has no time to disengage.'),
    remedy: T('ตั้ง hap = hw − (5 ถึง 10 mm) ตรวจด้วยตัววัดตอนติดตั้ง ให้เวลาอยู่อย่างน้อย 3 s', 'Set hap = hw − (5 to 10 mm), check it with spacers at installation, and allow at least 3 s residence time.'),
    ref: T('Towler & Sinnott (2022), pp. 684–685; Kister (1990), p. 265', 'Towler & Sinnott (2022), pp. 684–685; Kister (1990), p. 265') },
  { id: 'collapse', parts: ['decks', 'manways', 'clamps'], title: T('ถาดยุบหรือหลุดขณะหยุด/เริ่มเดินเครื่อง', 'Trays dislodged at shutdown or start-up'),
    symptom: T('หลังเปิดหอพบถาดโก่ง แผ่นหลุด manway หลวม หรือถาดพังต่อเนื่องหลายชั้น', 'On opening, trays are bowed, panels or manway covers loose, or several trays have collapsed in a row.'),
    cause: T('ระบายของเหลวเร็วเกินจนเกิดช่องไอใต้ถาดล่าง อัดความดันจากด้านบนของหอ (โดยเฉพาะถาดแบบ valve) หรือไอพุ่งแรงตอนลดความดัน', 'Draining too fast so a vapour gap forms below the bottom tray, pressuring the column from the top (above all with valve trays), or excessive vapour flow while depressuring.'),
    remedy: T('จำกัดอัตราระบาย อัดความดันจากด้านล่าง ลดความดันช้า ๆ', 'Restrict drain rates, pressure from the bottom, depressure slowly.'),
    ref: KI('Sec. 11.2, p. 289; Sec. 12.9, p. 332') },
];

// ---------- quiz ----------
const why = (th, en) => T(th, en);
const quiz = [
  { part: 'decks', distractors: ['manways', 'rings', 'weirs'], why: why('แผ่นถาดเจาะรู 5 mm ที่ไอผ่านขึ้นมา', 'The perforated deck that the vapour bubbles up through (5 mm holes).') },
  { part: 'manways', distractors: ['decks', 'mhCovers', 'clamps'], why: why('แผ่นกลางที่ถอดได้ทั้งบนล่าง ใช้เดินทางระหว่างถาด (Kister p. 199)', 'Centre panel, removable from above and below, for passing between trays (Kister p. 199).') },
  { part: 'weirs', distractors: ['downcomers', 'rings', 'decks'], why: why('ฝายขาออก 50 mm คุมความลึกของเหลวบนถาด', 'The 50 mm outlet weir that sets the liquid depth on the tray.') },
  { part: 'downcomers', distractors: ['weirs', 'shell', 'rings'], why: why('แผ่น apron ของ downcomer ขอบล่างสูงจากถาดล่าง 40 mm', 'Downcomer apron; its bottom edge is 40 mm above the tray below.') },
  { part: 'rings', distractors: ['clamps', 'decks', 'skirt'], why: why('support ring เชื่อมกับเปลือก ไม่ยื่นเข้าพื้นที่ downcomer', 'Support ring welded to the shell; it stops short of the downcomer area.') },
  { part: 'clamps', distractors: ['rings', 'manways', 'blinds'], why: why('ตัวหนีบและน็อตที่ควรถอดได้จากด้านบน', 'Clamps and bolts, which should be accessible from the top of the tray.') },
  { part: 'mhCovers', distractors: ['manways', 'blinds', 'shell'], why: why('ฝา manhole ของหอ เปิดหลังตัดแยกและได้ใบอนุญาตเข้า', 'Column manhole cover, opened only after isolation and the entry permit.') },
  { part: 'blinds', distractors: ['piping', 'mhCovers', 'utilities'], why: why('spectacle blind สำหรับ positive isolation ฝั่งหอของวาล์ว', 'Spectacle blind for positive isolation, on the column side of the valve.') },
  { part: 'skirt', distractors: ['shell', 'rings', 'piping'], why: why('skirt รับน้ำหนักหอลงฐานราก', 'The skirt carries the column onto its foundation.') },
  { part: 'utilities', distractors: ['piping', 'blinds', 'shell'], why: why('vent และหัวต่อไอน้ำ/ไนโตรเจนที่ใช้ไล่และอบไอน้ำ', 'Vent and steam/nitrogen connection used for purging and steaming out.') },
];

// ---------- performance panel ----------
const DEF = { load: 1, Dc: E.Dc, lt: E.lt, adFrac: E.adFrac, ahFrac: E.ahFrac, hw: E.hw, dh: E.dh };
const P = { tab: 'live', ...DEF };
const INPUTS = [
  { sym: T('Throughput (ไอและของเหลวพร้อมกัน)', 'Throughput (vapour and liquid together)'), unit: '× Ex 17.6', def: '1.0', range: '0.4–2.2', src: T('ภาระฐาน: Ex 17.6 ส่วนล่าง V 97.5 kmol/h, L 508.5 kmol/h, p. 686 · ช่วงเป็นช่วงเชิงสอน', 'Base load: Ex 17.6 bottom section, V 97.5 kmol/h, L 508.5 kmol/h, p. 686 · the range is a teaching range') },
  { sym: T('Turndown สำหรับเช็ค weep', 'Turndown for the weep check'), unit: '–', def: '0.7', range: '–', src: TS('Ex 17.6, p. 686') },
  { sym: T('เส้นผ่านศูนย์กลางหอ Dc', 'Column diameter Dc'), unit: 'm', def: '0.914', range: '0.60–1.40', src: TS('Ex 17.6, p. 688 (ข้อความ: ID 914.4 mm, 36 in)') },
  { sym: T('ระยะถาด lt', 'Plate spacing lt'), unit: 'm', def: '0.50', range: '0.15–0.90', src: TS('Ex 17.6, p. 687; Fig. 17.34 (เส้น 0.15–0.90 m)') },
  { sym: T('พื้นที่ downcomer Ad/Ac', 'Downcomer area Ad/Ac'), unit: '%', def: '12', range: '8–20', src: TS('Ex 17.6, p. 688 · ช่วงเชิงสอน') },
  { sym: T('พื้นที่รู Ah/Aa', 'Hole area Ah/Aa'), unit: '%', def: '7', range: '5–12', src: TS('Ex 17.6, p. 688 (ลดจาก 10 % เป็น 7 %); K1 ถูกคูณ 0.8–1.0 เมื่อ Ah/Aa < 0.10, p. 677') },
  { sym: T('ความสูงฝาย hw', 'Weir height hw'), unit: 'mm', def: '50', range: '25–90', src: TS('p. 680: 40–90 mm สำหรับความดันเหนือบรรยากาศ แนะนำ 40–50 mm') },
  { sym: T('ขนาดรู dh', 'Hole diameter dh'), unit: 'mm', def: '5', range: '2.5–6.5', src: TS('p. 681: ใช้ 2.5–19 mm, 5 mm ดีที่สุดสำหรับงานไม่สกปรก · Fig. 17.34 ใช้ได้เมื่อรู < 6.5 mm (p. 676)') },
  { sym: T('สมบัติของไหล', 'Fluid properties'), unit: '–', def: T('ค่าที่ก้นหอใน Ex 17.6', 'Ex 17.6 base values'), range: '–', src: TS('Ex 17.6, p. 686: ρv 0.693, ρL 944 kg/m³, σ 58.9 mN/m · คงที่') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(3);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
const params = () => ({ load: P.load, Dc: P.Dc, lt: P.lt, adFrac: P.adFrac, ahFrac: P.ahFrac, hw: P.hw, dh: P.dh, tp: E.tp });
// operating-window lines for the chart: at each liquid rate, the vapour rate where a limit is reached (bisection)
function windowLines(p) {
  const h0 = M.hydraulics(p), L0 = h0.Lw, V0 = h0.Vmass, lines = { flood: [], ent: [], weep: [], dc: [] };
  const bis = (f, lo, hi) => { let flo = f(lo), fhi = f(hi); if (!(flo < 0 && fhi > 0)) return null; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2, fm = f(m); fm < 0 ? lo = m : hi = m; } return (lo + hi) / 2; };
  for (let L = 0.2 * L0; L <= 2.6 * L0 + 1e-9; L += 0.06 * L0) {
    const at_ = V => M.hydraulics({ ...p, Lmass: L, Vmass: V, turndown: 1 });
    const add = (k, V) => { if (V) lines[k].push([L, V]); };
    const fl = bis(V => at_(V).pctFlood - 100, 0.01 * V0, 6 * V0); if (fl && !at_(fl).k1Out) add('flood', fl);
    const en = bis(V => Math.log(at_(V).psi / 0.1), 0.05 * V0, 6 * V0); if (en) { const r = at_(en); if (!r.psiOut && r.pctFlood <= 95) add('ent', en); }   // only inside Fig. 17.36
    const we = bis(V => { const r = at_(V); return r.uh - r.uhWeep; }, 0.01 * V0, 6 * V0); if (we && !at_(we).k2Out) add('weep', we);
    add('dc', bis(V => { const r = at_(V); return r.hb - r.hbLimit; }, 0.01 * V0, 8 * V0));
  }
  return { lines, L0, V0 };
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'Hydraulics ของถาดล่างสุด (คำนวณสด)' : 'Bottom-tray hydraulics (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th';
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  const b0 = document.createElement('button'); b0.className = 'eq-tab'; b0.textContent = th ? 'ค่าตาม Ex 17.6' : 'Ex 17.6 values';
  b0.onclick = () => { Object.assign(P, DEF); api.rerenderPanel(); }; pre.appendChild(b0); panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  ctl(c, th ? 'Throughput (× Ex 17.6)' : 'Throughput (× Ex 17.6)', P.load, 0.4, 2.2, 0.02, v => '× ' + v.toFixed(2), v => { P.load = v; upd(); });
  ctl(c, th ? 'เส้นผ่านศูนย์กลาง Dc' : 'Diameter Dc', P.Dc, 0.6, 1.4, 0.01, v => v.toFixed(2) + ' m', v => { P.Dc = v; upd(); });
  ctl(c, th ? 'ระยะถาด lt' : 'Plate spacing lt', P.lt, 0.15, 0.9, 0.01, v => v.toFixed(2) + ' m', v => { P.lt = v; upd(); });
  ctl(c, th ? 'พื้นที่ downcomer Ad/Ac' : 'Downcomer area Ad/Ac', P.adFrac, 0.08, 0.20, 0.005, v => (v * 100).toFixed(1) + ' %', v => { P.adFrac = v; upd(); });
  ctl(c, th ? 'พื้นที่รู Ah/Aa' : 'Hole area Ah/Aa', P.ahFrac, 0.05, 0.12, 0.0025, v => (v * 100).toFixed(1) + ' %', v => { P.ahFrac = v; upd(); });
  ctl(c, th ? 'ความสูงฝาย hw' : 'Weir height hw', P.hw, 25, 90, 1, v => v.toFixed(0) + ' mm', v => { P.hw = v; upd(); });
  ctl(c, th ? 'ขนาดรู dh' : 'Hole diameter dh', P.dh, 2.5, 6.5, 0.5, v => v.toFixed(1) + ' mm', v => { P.dh = v; upd(); });
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §17.13 และ Ex 17.6 pp. 686–690: flooding Eq. 17.49–17.51 กับ Fig. 17.34 (ปรับด้วย (σ/0.02)^0.2 และตัวคูณพื้นที่รู, p. 677) · entrainment Fig. 17.36 · weep Eq. 17.52 กับ Fig. 17.37 · how Eq. 17.53 · ความดันตก Eq. 17.55–17.58 กับ Fig. 17.42 · downcomer Eq. 17.59–17.63 · กราฟอ่านจากเส้นเวกเตอร์ของรูปในหนังสือ · แท็บนี้ใช้ Ac = π/4·Dc² และ lw จากเรขาคณิตของ Ad/Ac (ต่างจากหนังสือ ดู T27) · C0 อ่านที่ Ah/Ap ของแบบนี้ (หนังสือประมาณ Ah/Ap ≈ Ah/Aa) · ถาดล่างสุดเท่านั้น สมบัติของไหลคงที่'
    : 'Method of Towler & Sinnott (2022) §17.13 and Ex 17.6, pp. 686–690: flooding Eqs 17.49–17.51 with Fig. 17.34 (corrected by (σ/0.02)^0.2 and the hole-area factor, p. 677) · entrainment Fig. 17.36 · weep Eq. 17.52 with Fig. 17.37 · how Eq. 17.53 · pressure drop Eqs 17.55–17.58 with Fig. 17.42 · downcomer Eqs 17.59–17.63 · charts digitized from the book’s vector figures · this tab uses Ac = π/4·Dc² and lw from the Ad/Ac geometry (unlike the book, see T27) · C0 read at the Ah/Ap of this layout (the book approximates Ah/Ap ≈ Ah/Aa) · bottom tray only, fixed fluid properties'}</div>`);
  function upd() {
    const p = params(), h = M.hydraulics(p), w = windowLines(p);
    const s = (k, col, lab, dash) => ({ pts: w.lines[k], color: col, label: lab, dash });
    const xs = [0, 2.6 * w.L0], ys = [0, Math.max(3 * w.V0, ...w.lines.flood.map(v => v[1]).filter(Number.isFinite)) * 1.05];
    api.drawChart(cv, { x: xs, y: [0, Math.min(ys[1], 6 * w.V0)], xLabel: th ? 'อัตราของเหลว L, kg/s' : 'Liquid rate L, kg/s', yLabel: th ? 'อัตราไอ V, kg/s' : 'Vapour rate V, kg/s',
      series: [s('flood', '#b91c1c', 'flood'), s('ent', '#d97706', 'ψ 0.1', [5, 4]), s('dc', '#7c3aed', th ? 'hb ขีด' : 'hb limit', [2, 3]), s('weep', '#2563eb', 'weep')],
      points: [{ x: h.Lw, y: h.Vmass, color: '#111827', label: th ? 'จุดเดินเครื่อง' : 'operating' }, { x: E.turndown * h.Lw, y: E.turndown * h.Vmass, color: '#6b7280', label: '70 %' }] });
    const ok = (b, t) => `<span class="eq-badge ${b ? 'b-ok' : 'b-bad'}">${t}</span>`;
    const W = h.warn;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ไอ / ของเหลว' : 'Vapour / liquid'}</td><td>${h.Vmass.toFixed(3)} / ${h.Lw.toFixed(2)} kg/s · FLV ${h.FLV.toFixed(3)}</td></tr>
      <tr><td>% flooding (${th ? 'ออกแบบ 80–85 %' : 'design 80–85 %'})</td><td>${h.pctFlood.toFixed(1)} % ${ok(h.ok.flood, h.pctFlood <= 85 ? 'OK' : (h.pctFlood <= 100 ? (th ? 'สูงกว่าค่าออกแบบ' : 'above design') : 'FLOOD'))}</td></tr>
      <tr><td>${th ? 'Entrainment ψ (≤ 0.1)' : 'Entrainment ψ (≤ 0.1)'}</td><td>${h.psi.toPrecision(2)} ${ok(h.ok.entrain, h.ok.entrain ? 'OK' : (th ? 'สูง' : 'high'))}</td></tr>
      <tr><td>${th ? 'uh ที่ 70 % / จุด weep' : 'uh at 70 % / weep point'}</td><td>${h.uhMin.toFixed(1)} / ${h.uhWeep.toFixed(1)} m/s ${ok(h.ok.weep, h.ok.weep ? 'OK' : 'WEEP')}</td></tr>
      <tr><td>how ${th ? 'สูงสุด / ต่ำสุด (≥ 10 mm)' : 'max / min (≥ 10 mm)'}</td><td>${h.how.toFixed(1)} / ${h.howMin.toFixed(1)} mm</td></tr>
      <tr><td>hd · hr · ht</td><td>${h.hd.toFixed(1)} · ${h.hr.toFixed(1)} · ${h.ht.toFixed(0)} mm ${th ? 'ของเหลว' : 'liquid'}</td></tr>
      <tr><td>hb / ½(lt + hw)</td><td>${h.hb.toFixed(0)} / ${h.hbLimit.toFixed(0)} mm ${ok(h.ok.backup, h.ok.backup ? 'OK' : 'FLOOD')}</td></tr>
      <tr><td>${th ? 'ฟองใน downcomer hb/0.5 (Kister ≤ 80 % ของ lt)' : 'Downcomer froth hb/0.5 (Kister ≤ 80 % of lt)'}</td><td>${(h.hb / 0.5).toFixed(0)} / ${(0.8 * P.lt * 1000).toFixed(0)} mm ${ok(h.hb / 0.5 <= 0.8 * P.lt * 1000, h.hb / 0.5 <= 0.8 * P.lt * 1000 ? 'OK' : (th ? 'สูง' : 'high'))}</td></tr>
      <tr><td>${th ? 'เวลาอยู่ใน downcomer (≥ 3 s)' : 'Downcomer residence (≥ 3 s)'}</td><td>${h.tr.toFixed(1)} s ${ok(h.ok.residence, h.ok.residence ? 'OK' : (th ? 'สั้น' : 'short'))}</td></tr>
      <tr><td>lw/Dc · lp/dh · ${th ? 'จำนวนรู' : 'holes'}</td><td>${h.lwDc.toFixed(3)} · ${h.lpdh.toFixed(2)} · ${h.nHoles.toFixed(0)}</td></tr></table>
      ${W.hole ? `<div class="eq-warnline">${th ? 'รู ≥ 6.5 mm: Fig. 17.34 ใช้ได้กับรูเล็กกว่า 6.5 mm (p. 676)' : 'Holes ≥ 6.5 mm: Fig. 17.34 applies to holes below 6.5 mm (p. 676)'}</div>` : ''}
      ${W.weirHigh ? `<div class="eq-warnline">${th ? 'ฝายสูงเกิน 15 % ของระยะถาด: นอกเงื่อนไขของ Fig. 17.34 (p. 676)' : 'Weir above 15 % of the plate spacing: outside the conditions of Fig. 17.34 (p. 676)'}</div>` : ''}
      ${W.crestLow ? `<div class="eq-warnline">${th ? 'how ที่อัตราต่ำสุดต่ำกว่า 10 mm (p. 680)' : 'Weir crest below 10 mm at the lowest rate (p. 680)'}</div>` : ''}
      ${W.pitch ? `<div class="eq-warnline">${th ? 'pitch ต่ำกว่า 2 เท่าของรู (p. 682)' : 'Hole pitch below 2 hole diameters (p. 682)'}</div>` : (W.pitchRange ? `<div class="eq-warnline">${th ? 'pitch นอกช่วงปกติ 2.5–4.0 เท่าของรู (p. 682)' : 'Hole pitch outside the normal 2.5–4.0 diameters (p. 682)'}</div>` : '')}
      ${W.chart ? `<div class="eq-warnline">${th ? 'บางค่าอยู่นอกช่วงของกราฟ ใช้ค่าที่ขอบกราฟ' : 'Some values are outside a chart’s range; the edge value is used'}</div>` : ''}
      ${W.holeArea ? `<div class="eq-warnline">${th ? 'Ah/Aa ต่ำกว่า 0.06: นอกตารางแก้ค่า K1 (p. 677) ใช้ตัวคูณ 0.8 ที่ขอบตาราง' : 'Ah/Aa below 0.06: outside the K1 correction table (p. 677); the edge factor 0.8 is used'}</div>` : ''}
      ${h.haf < 1 ? `<div class="eq-warnline">${th ? 'Ah/Aa < 0.10: คูณ K1 ด้วย ' + h.haf.toFixed(2) + ' (p. 677)' : 'Ah/Aa < 0.10: K1 multiplied by ' + h.haf.toFixed(2) + ' (p. 677)'}</div>` : ''}
      ${(P.load === 1 && P.Dc === E.Dc && P.ahFrac === E.ahFrac && P.dh === E.dh && P.hw === E.hw && !h.ok.weep) ? `<div class="eq-warnline">${th ? 'ที่ค่าตาม Ex 17.6 จุด 70 % อยู่บนเส้น weep เพราะแท็บนี้ใช้ Ac = π/4·Dc² = 0.656 m² พื้นที่รู 7 % จึงเป็น ' + h.Ah.toFixed(4) + ' m² มากกว่า 0.0295 m² ของหนังสือ (Ac 0.556, T27) ความเร็วในรูจึงต่ำกว่า หนังสือได้ 17.1 m/s ซึ่งผ่าน · ลองลดพื้นที่รูเหลือ 6 %' : 'With the Ex 17.6 values the 70 % point sits on the weep line: this tab uses Ac = π/4·Dc² = 0.656 m², so 7 % hole area is ' + h.Ah.toFixed(4) + ' m², more than the book’s 0.0295 m² (Ac 0.556, T27), and the hole velocity is lower. The book gets 17.1 m/s, which passes · try 6 % hole area'}</div>` : ''}
      <div class="eq-src">${th ? 'โมเดล 3D แสดงขนาดของ Ex 17.6 เสมอ ความสูงของเหลวและฟองใน 3D เปลี่ยนตามค่าในแท็บนี้ (เปิด Cutaway เพื่อดู)' : 'The 3D model always shows the Ex 17.6 sizes; the liquid and froth heights in 3D follow this tab (turn on Cutaway to see them)'}</div>`;
    setLiquid(h);
    api.setFlowRate(Math.max(0.3, P.load));
  }
  upd();
}
function checkTab(panel, api) {
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 17.6 (Towler & Sinnott 2022, pp. 686–690) เกณฑ์ 0.5 % สำหรับค่าจากสูตร และ 2 % สำหรับค่าที่อ่านจากกราฟ แท็บนี้ใช้ Ac = 0.556 m² ตามที่หนังสือพิมพ์ ไม่ได้ปรับค่าใดให้ผ่าน' : 'Values computed here against the Ex 17.6 answers (Towler & Sinnott 2022, pp. 686–690). Tolerance 0.5 % for formula values, 2 % for chart readings. This tab uses the printed Ac = 0.556 m²; nothing was tuned to pass.'}</p>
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
function onClose() { setLiquid(HYD0); }

export default {
  id: 'tray-column', kicker: T('Equipment3D · หอกลั่นแบบถาดเจาะรู', 'Equipment3D · Sieve-tray column'),
  title: T('Sieve-Tray Distillation Column', 'Sieve-Tray Distillation Column'),
  subtitle: T('โมเดลเชิงสอน: ขนาดถาดตาม Towler & Sinnott Ex 17.6 (Dc 914 mm, ระยะถาด 0.5 m, downcomer 12 %, รู 5 mm) · แสดง 5 จาก 17 ถาด · ชื่อชิ้นส่วนตาม Kister Fig. 7.1', 'Teaching composite: tray sizes from Towler & Sinnott Ex 17.6 (Dc 914 mm, 0.5 m spacing, 12 % downcomer, 5 mm holes) · 5 of the 17 trays shown · part names after Kister Fig. 7.1'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–12 และ 29 CFR 1910.146/.147 แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from the guidelines in Kister (1990) Sec. 10–12 and 29 CFR 1910.146/.147, which do not give a numbered sequence; always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.014, onStep, onFrame,
  lotoAt: [[-0.80, TL1 + HD + 0.62, 0.15, 'piping'], [-(R + 0.62), 5.40, 0.15, 'piping'], [0.15, 2.42, -(R + 0.75), 'piping'], [0.15, 1.00, R + 0.62, 'piping'], [-(R + 0.30), 1.92, -0.2, 'utilities']], lotoScale: 2.4,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.75, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: tray sizes from Towler &amp; Sinnott Ex 17.6; only 5 of the 17 real trays of the bottom section are drawn and the shell is shortened; part names after Kister Fig. 7.1; heads, nozzles, manholes, valves and blinds are visual; the 3D model uses Ac = π/4·Dc² (0.656 m²), not the book’s 0.556 m² (see T27). Ex 17.6 specifies cartridge-type trays (p. 690); the model shows sectional trays on support rings with manways (Kister Fig. 7.1) so that the field work can be shown. The feed nozzle lies above the drawn section; a demister and support beams are left out of this teaching model.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §17.13, pp. 676–685; Ex 17.6, pp. 686–690; Eqs 17.49–17.63; Figs 17.34 (p. 677), 17.36 (p. 679), 17.37 (p. 680), 17.42 (p. 684).',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 7.3–7.6, pp. 193–199; Sec. 10.3–10.5, pp. 258–265; Sec. 11.2–11.4, pp. 289–293; Sec. 11.8, p. 303; Sec. 12.6, p. 324; Sec. 12.9, p. 332.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(3)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(3)–(4), p. 493; (e)(1)–(3), p. 494.',
  ],
};
