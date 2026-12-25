// Sieve-tray distillation column, single-pass cross-flow trays with segmental downcomers — Equipment3D pilot 3
// Tray sizes from Towler & Sinnott (2022) Ex 17.6 (bottom plate design: Dc 0.914 m, spacing 0.5 m, 12 % downcomer, 5 mm holes,
// 50 mm weir, 40 mm apron clearance); part names after Kister (1990) Fig. 7.1. All 17 real trays at 0.5 m; clearances at the bottom and top after Kister (1990) Sec. 4 and 5.8; platforms and ladders after 29 CFR 1910.23/.27.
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
const NT = 17, YT0 = 2.90;                             // 17 real trays (Ex 17.6: 10 stages / 0.6); bottom tray floor level
const YT = Array.from({ length: NT }, (_, k) => YT0 + k * E.lt);   // tray decks, bottom → top, spacing lt = 0.5 m
const YTOP = YT[NT - 1];
const TL0 = 1.40, TL1 = YTOP + 0.95, HD = R / 2;       // tangent lines: 0.95 m above the top tray (a manhole needs at least 36 in, Kister p. 138); 2:1 head depth D/4
const YRB = 2.27, RRB = 0.10;                          // reboiler return: pipe bottom 0.32 m above the sump level, pipe top 0.525 m below the bottom tray (Kister pp. 85, 87)
const NF = 3, YFD = YT[NF] + 0.30, AZF = -0.35 * Math.PI, RFD = 0.04;   // feed: onto the 4th tray from the bottom (author's placement, see card), pipe bottom 0.26 m above the tray floor (Kister p. 33)
const YRF = YTOP + 0.40;                               // reflux nozzle
const YPL = [5.15, YTOP + 0.50 - 1.10];                // landing platform, top platform (floor levels)
const SIDE = k => (k % 2 === 0 ? 1 : -1);              // outlet (downcomer) side of tray k: +x or −x
const SUMP = 1.85;                                     // sump liquid level (visual)
const YMH = [2.42, YTOP + 0.50];                       // shell manholes: bottom sump and above the top tray, each serving the trays next to it (Kister p. 137: one manhole usually serves 10 to 20 trays)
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
    blind: mat(T3, 0xe0a100, 0.5, 0.45), plat: mat(T3, 0xd9a441, 0.4, 0.55), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9),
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
  const g = new T3.CircleGeometry(E.dh / 2000, 6); g.rotateX(-Math.PI / 2);   // hexagons: 17 trays of holes must stay inside the triangle budget
  const list = []; YT.forEach(y => HOLES.forEach(([x, z]) => { if (pick(z)) list.push([x, y + 0.0006, z]); }));
  const im = new T3.InstancedMesh(g, mt, list.length), d = new T3.Object3D();
  list.forEach((p, i) => { d.position.set(...p); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.userData.noShadow = true; return im;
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
// platforms and ladders (azimuth in radians: 0 = +x, π/2 = +z, the manhole side)
const DEGR = Math.PI / 180;
const PLAT = [[YPL[0], 54 * DEGR, 126 * DEGR], [YPL[1], 54 * DEGR, 135 * DEGR]], PLATOPEN = [[0, 1], [0]];   // [floor level, from, to]; the ends left open where a ladder lands (0 = first end, 1 = second)
const LAD = [[150 * DEGR, 0.03, YPL[0], -1], [30 * DEGR, YPL[0], YPL[1], 1]];                             // [azimuth, base, landing level, side of the landing]: two offset sections (29 CFR 1910.27(d)(2)), clear of the manholes (90°) and the reflux line (180°)
function arcAz(T3, ri, ro, y0, y1, a0, a1) { return arcRingY(T3, ri, ro, y0, y1, Math.PI / 2 - a1, a1 - a0, Math.max(8, Math.round((a1 - a0) / 0.08))); }   // ring sector between azimuths a0 and a1
function polar(g, r, az) { g.translate(r, 0, 0); g.rotateY(-az); return g; }                             // geometry built at the origin with +x pointing outward
function plain(g) { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; }
// radial nozzle on the shell at azimuth az (0 = +x, π/2 = +z): pipe and flange built along +x, then turned
function radial(T3, g, az, y) { g.rotateY(-az); g.translate(0, y, 0); return g; }
function pipeX(T3, r, x0, x1, seg = 32) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg, 1, false); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
function flangeX(T3, r, x0, x1) { return pipeX(T3, r, x0, x1, 40); }
const named = (m, n) => { m.name = n; return m; };   // lets the proportions list measure this mesh alone ('part/name')
function nozzle(T3, az, y, r, out, mt, name) {
  return [named(at(T3, radial(T3, pipeX(T3, r, R - 0.02, R + out), az, y), mt), name ?? ''), at(T3, radial(T3, flangeX(T3, r + 0.055, R + out - 0.03, R + out), az, y), mt)];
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
    func: T('เปลือกหอเป็นภาชนะรับความดัน ID 914 mm ความดันก้นหอประมาณ 1.18 bar หัวต่อมีดังนี้ ไอออกที่หัวบน reflux เข้าเหนือถาดบนสุด ของเหลวป้อนเข้าเหนือถาดที่ 4 จากล่าง ไอจาก reboiler กลับเข้าใต้ถาดล่างสุด และผลิตภัณฑ์ก้นหอออกที่หัวล่าง ตำราใช้เส้นผ่านศูนย์กลางเดียวทั้งเหนือและใต้จุดป้อน แล้วลดพื้นที่เจาะรูของถาดเหนือจุดป้อนแทน ส่วนโมเดลนี้วาดทั้ง 17 ถาดด้วยแบบของถาดล่าง', 'Pressure vessel, 914 mm ID, about 1.18 bar at the base. Nozzles: vapour out at the top head, reflux in above the top tray, liquid feed above the 4th tray from the bottom, reboiler vapour return below the bottom tray, bottoms out of the bottom head. The book keeps one diameter above and below the feed and reduces the perforated area of the plates above it; the model draws all 17 trays with the bottom-plate layout.'),
    funcRef: TS('Ex 17.6, pp. 686–688; Ex 17.2, p. 644'), dimRef: T('ID 914 mm และ 17 ถาดที่ระยะ 0.5 m ตาม Ex 17.6 (pp. 686–688) · ระยะก้นหอและยอดหอตาม Kister (1990): ท้องท่อไอกลับจาก reboiler สูงกว่าระดับของเหลวสูงสุดอย่างน้อย 12 in (p. 85) หลังท่อนี้ต่ำกว่าถาดล่างอย่างน้อย 12 in บวกขนาดท่อ (p. 87) ของเหลวก้นหอค้างอย่างน้อย 1 นาที (p. 93) และเว้น 0.95 m เหนือถาดบนสุดสำหรับ manhole (ผู้ออกแบบรายหนึ่งแนะนำอย่างน้อย 36 in, p. 138) · ตำแหน่งท่อป้อนเหนือถาดที่ 4 จากล่างเป็นการวางของผู้จัดทำ: Ex 17.2 (p. 644) ได้ 2 ใน 10 stage อยู่ใต้จุดป้อน และ Ex 17.6 ใช้ประสิทธิภาพ 60 % · ความหนาผนัง ขนาดหัวต่อ และระดับของเหลวก้นหอเป็นเชิงภาพ', 'ID 914 mm and 17 trays at 0.5 m from Ex 17.6 (pp. 686–688) · bottom and top clearances after Kister (1990): the bottom of the reboiler return nozzle at least 12 in above the highest liquid level (p. 85), its top at least 12 in plus the nozzle diameter below the bottom tray (p. 87), at least 1 minute of liquid hold-up in the sump (p. 93), and 0.95 m above the top tray for the manhole (one designer recommends at least 36 in, p. 138) · the feed above the 4th tray from the bottom is the author’s placement: Ex 17.2 (p. 644) puts 2 of the 10 stages below the feed and Ex 17.6 takes a 60 % efficiency · wall thickness, nozzle sizes and the sump level are visual'),
    build(T3) { const M_ = mats(T3); return group(T3,
      named(at(T3, ringY(T3, R, RO, TL0, TL1, 64), M_.shell), 'cyl'), at(T3, headY(T3, TL0, -1, RO, 0.008), M_.shell), at(T3, headY(T3, TL1, +1, RO, 0.008), M_.shell),
      at(T3, ringY(T3, 0.09, 0.10, TL1 + HD - 0.03, TL1 + HD + 0.20, 32), M_.shell), at(T3, ringY(T3, 0.09, 0.155, TL1 + HD + 0.17, TL1 + HD + 0.20, 32), M_.shell),   // vapour outlet
      nozzle(T3, Math.PI, YRF, 0.04, 0.20, M_.shell), at(T3, cylY(T3, 0.04, YRF - 0.12, YRF, 16), M_.pipe, [-(R - 0.07), 0, 0]),                                      // reflux in + internal down-pipe
      nozzle(T3, -Math.PI / 2, YRB, RRB, 0.25, M_.shell, 'reboilerReturn'),                                                                                          // reboiler return (back)
      nozzle(T3, AZF, YFD, RFD, 0.20, M_.shell, 'feed'),                                                                                                             // feed (liquid) onto tray NF + 1
      at(T3, ringY(T3, 0.065, 0.075, TL0 - HD - 0.35, TL0 - HD + 0.02, 24), M_.shell),                                                                               // bottoms nozzle
      YMH.map((y, i) => nozzle(T3, Math.PI / 2, y, RMH, 0.20, M_.shell, 'manhole' + i)).flat(),
      ...YMH.flatMap((y, i) => [at(T3, radial(T3, new T3.CircleGeometry(RMH, 32).rotateY(Math.PI / 2).translate(R + 0.2005, 0, 0), Math.PI / 2, y), M_.dark),               // dark opening, seen when the cover is swung away
        at(T3, cylY(T3, 0.016, y - 0.02, y + 0.42, 10), M_.clamp, [MHSIDE[i] * (RMH + 0.08), 0, R + 0.22]), at(T3, new T3.BoxGeometry(0.03, 0.03, 0.16).translate(0, 0, -0.06), M_.clamp, [MHSIDE[i] * (RMH + 0.08), y + 0.42, R + 0.30])]),   // davit post and arm stay on the shell (visual)
      at(T3, ringY(T3, 0.022, 0.03, TL1 + 0.12, TL1 + HD + 0.05, 16), M_.shell, [0.26, 0, 0]),                                                                       // vent
      nozzle(T3, 1.05 * Math.PI, 1.62, 0.03, 0.15, M_.shell)); } },                                                                                                  // steam-out / N2 purge connection
  { id: 'skirt', tag: '', name: T('Skirt (ฐานรองหอ)', 'Skirt'), explode: [0, -0.35, 0],
    func: T('ทรงกระบอกที่เชื่อมใต้หัวล่าง ทำหน้าที่รับน้ำหนักทั้งหอลงฐานราก และมีช่องเข้ากับช่องให้ท่อก้นหอลอดออก', 'Cylinder welded under the bottom head that carries the column onto the foundation; it has an access opening and a sleeve for the bottoms line.'),
    funcRef: T('ชื่อชิ้นส่วนทั่วไป (ไม่มีหน้าอ้างอิงในแหล่งของโครงการ)', 'Generic part name (no page in the project sources)'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3); const op = new T3.CircleGeometry(0.24, 32); op.translate(0, 0.62, RO + 0.003);
      return group(T3, at(T3, ringY(T3, R, RO, 0.03, TL0 - 0.06, 64), M_.skirt), at(T3, ringY(T3, R - 0.06, RO + 0.06, 0, 0.03, 64), M_.skirt), at(T3, op, M_.dark)); } },
  { id: 'rings', tag: '', name: T('Tray support ring และ downcomer bar (เชื่อมติดเปลือก)', 'Tray support rings and downcomer bars (welded)'), noCut: false, explode: [0, 0, 0],
    func: T('แหวนที่เชื่อมรอบเปลือกทำหน้าที่รองรับขอบถาด ส่วนแท่งแนวตั้งที่เชื่อมกับเปลือกเป็นที่ยึดแผ่น downcomer แหวนไม่ควรยื่นเข้าไปในพื้นที่ downcomer และควรติดตั้งให้ได้ระดับ', 'A ring welded round the shell carries the tray edge; vertical bars welded to the shell carry the downcomer panels. The ring should not extend into the downcomer area and must be installed level.'),
    funcRef: T('Kister (1990), pp. 193–194, 196; Towler & Sinnott (2022), p. 681', 'Kister (1990), pp. 193–194, 196; Towler & Sinnott (2022), p. 681'), dimRef: T('แหวนกว้าง 50 mm (ปลายล่างของช่วง 50–75 mm ใน Towler p. 681) ขนาดแท่งเป็นเชิงภาพ · Ex 17.6 กำหนดถาดแบบ cartridge (p. 690) แต่โมเดลวาดถาดแบบแยกแผ่นบน support ring (Kister Fig. 7.1) เพื่อแสดงงานถอดในหอ', '50 mm ring (low end of the 50–75 mm on Towler p. 681); bar sizes visual · Ex 17.6 specifies cartridge-type trays (p. 690); the model draws sectional trays on support rings (Kister Fig. 7.1) so the field work can be shown'),
    build(T3) { const M_ = mats(T3), th = SEG.theta, gs = [];
      YT.forEach((y, k) => { const s = SIDE(k), c = s > 0 ? Math.PI / 2 : 3 * Math.PI / 2;
        gs.push(arcRingY(T3, R - 0.050, R, y - TP - 0.010, y - TP, c + th / 2, 2 * Math.PI - th));
        const y0 = (k ? YT[k - 1] : YT[0] - E.lt) + HAP; [-1, 1].forEach(sz => { const b = new T3.BoxGeometry(0.010, y - y0, 0.045); b.translate(s * (XC + 0.012), (y + y0) / 2, sz * (LW / 2 - 0.03)); gs.push(b); }); });
      return at(T3, mergeGeometries(gs), M_.ring); } },
  { id: 'decks', tag: '', name: T('แผ่นถาดเจาะรู (Sieve tray deck panels)', 'Sieve tray deck panels'), explode: [0, 0, 1.25],
    func: T('แผ่นเหล็กหนา 5 mm เจาะรู 5 mm ไอไหลขึ้นผ่านรูเป็นฟองผ่านของเหลวบนถาด พื้นที่รูเท่ากับ 7 % ของพื้นที่ active ส่วนขอบรอบถาด 50 mm และ calming zone 50 mm ที่ฝั่งขาเข้าและขาออกไม่เจาะรู และฝั่งขาเข้าใต้ downcomer ของถาดบนเป็นแผ่นทึบ', '5 mm plate with 5 mm holes; vapour bubbles up through the holes into the liquid on the tray. Hole area is 7 % of the active area. A 50 mm edge strip and 50 mm calming zones at the inlet and outlet sides are unperforated; the inlet area under the downcomer from the tray above is solid.'),
    funcRef: TS('Ex 17.6, pp. 687–690; pp. 681–682'), dimRef: T('รูเรียงแบบสามเหลี่ยม pitch ' + (LP * 1000).toFixed(1) + ' mm (lp/dh = ' + HYD0.lpdh.toFixed(2) + ' จาก Eq. 17.54 ที่พื้นที่ของแบบนี้) วาดไว้ ' + (HOLES.length) + ' รูต่อถาด หนังสือได้ 1502 รูด้วย Ac 0.556 m² (ดู T27) การแบ่งแผ่นเป็นเชิงภาพ', 'Triangular pitch ' + (LP * 1000).toFixed(1) + ' mm (lp/dh = ' + HYD0.lpdh.toFixed(2) + ' from Eq. 17.54 for this layout); ' + HOLES.length + ' holes drawn per tray (the book gets 1502 with Ac 0.556 m², see T27); panel split is visual'),
    build(T3) { const M_ = mats(T3), gs = [];
      YT.forEach((y, k) => [[-R, -MW - 0.002], [MW + 0.002, R]].forEach(([a, b]) => { const g = slab(T3, deckPoly(SIDE(k), a, b), TP); g.translate(0, y - TP, 0); gs.push(g); }));
      return group(T3, at(T3, mergeGeometries(gs), M_.deck), holeMesh(T3, M_.hole, z => Math.abs(z) > MW)); } },
  { id: 'manways', tag: '', name: T('แผ่นทางลอด (Tray manway panels)', 'Tray manway panels'), explode: [0, 0.12, 1.55],
    func: T('แผ่นกลางของถาดแต่ละชั้นถอดได้ทั้งจากด้านบนและด้านล่าง คนงานจึงใช้ผ่านจากถาดหนึ่งไปอีกถาดหนึ่งได้ แผ่นนี้ต้องใหญ่พอให้ปีนออกได้เร็วเมื่อฉุกเฉิน แต่ต้องไม่หนักเกิน 65 lb และผ่านช่อง manhole ของหอได้', 'Centre panel of each tray, removable from above and below, so workers can pass from tray to tray. Large enough to climb out quickly in an emergency, but no heavier than 65 lb and small enough to pass through the column manholes.'),
    funcRef: KI('p. 199 (Sec. 7.6)'), dimRef: T('กว้าง 400 mm ตลอดความยาวถาด (เชิงภาพ) Kister แนะนำอย่างน้อย 16 × 20 in · ถาดแบบ cartridge ของ Ex 17.6 (p. 690) ไม่มี manway แบบนี้', '400 mm wide across the tray (visual); Kister recommends at least 16 × 20 in · the cartridge trays of Ex 17.6 (p. 690) have no manways of this kind'),
    build(T3) { const M_ = mats(T3), gs = [];
      YT.forEach((y, k) => { const g = slab(T3, deckPoly(SIDE(k), -MW + 0.002, MW - 0.002), TP); g.translate(0, y - TP + 0.0003, 0); gs.push(g); });
      return group(T3, at(T3, mergeGeometries(gs), M_.man), holeMesh(T3, M_.hole, z => Math.abs(z) < MW)); } },
  { id: 'weirs', tag: '', name: T('ฝายขาออก (Outlet weirs)', 'Outlet weirs'), explode: [0, 0, 0.95],
    func: T('แผ่นตั้งสูง 50 mm ที่ขอบขาออกของถาด ทำหน้าที่คุมความลึกของของเหลวบนถาด ของเหลวจะล้นข้ามฝายลง downcomer เมื่อฝายสูงขึ้น ประสิทธิภาพถาดก็ดีขึ้น แต่ความดันลดเพิ่มขึ้นด้วย', '50 mm high plate at the outlet edge of the tray that sets the liquid depth on the tray; the liquid spills over it into the downcomer. A higher weir raises tray efficiency but also the pressure drop.'),
    funcRef: TS('p. 680; Ex 17.6, p. 688'), dimRef: T('ความสูง 50 mm และยาว ' + (LW * 1000).toFixed(0) + ' mm (lw/Dc 0.764 จากเรขาคณิตของ Ad/Ac 0.12; หนังสืออ่าน 0.76 จาก Fig. 17.39)', '50 mm high, ' + (LW * 1000).toFixed(0) + ' mm long (lw/Dc 0.764 from the geometry of Ad/Ac 0.12; the book reads 0.76 from Fig. 17.39)'),
    build(T3) { const M_ = mats(T3), out = [];
      YT.forEach((y, k) => { const g = new T3.BoxGeometry(0.005, 1, LW); g.translate(0, 0.5, 0); const w = at(T3, g, M_.weir, [SIDE(k) * (XC - 0.003), y, 0]); w.scale.y = HW; LIQ.weirs.push(w); out.push(w); });
      return group(T3, out); } },
  { id: 'downcomers', tag: '', name: T('แผ่น downcomer (Downcomer aprons)', 'Downcomer aprons'), explode: [0, 0, 0.7],
    func: T('แผ่นตั้งแนวคอร์ดที่กั้นช่อง downcomer (12 % ของพื้นที่หอ) ของเหลวไหลลงในช่องนี้ ไอที่ติดมาแยกตัวออก แล้วของเหลวก็ลอดใต้ขอบล่างของแผ่น ซึ่งสูงจากถาดล่าง 40 mm (hap = hw − 10 mm) ระยะลอดนี้ต้องตั้งให้ตรงตอนติดตั้ง', 'Chordal plate that walls off the downcomer (12 % of the column area). Liquid falls through it, entrained vapour disengages, and the liquid flows out under the apron edge, 40 mm above the tray below (hap = hw − 10 mm). The clearance must be set correctly at installation.'),
    funcRef: T('Towler & Sinnott (2022), pp. 684–685; Ex 17.6, p. 689; Kister (1990), p. 265', 'Towler & Sinnott (2022), pp. 684–685; Ex 17.6, p. 689; Kister (1990), p. 265'), dimRef: T('downcomer ล่างสุดวาดสั้นตามระยะถาด ไม่ได้วาด seal pan', 'The bottom downcomer is drawn to a normal tray spacing; no seal pan is drawn'),
    build(T3) { const M_ = mats(T3), gs = [];
      YT.forEach((y, k) => { const s = SIDE(k), y0 = (k ? YT[k - 1] : YT[0] - E.lt) + HAP; const g = new T3.BoxGeometry(0.005, y - y0, LW - 0.01); g.translate(s * (XC + 0.003), (y + y0) / 2, 0); gs.push(g); });
      return at(T3, mergeGeometries(gs), M_.apron); } },
  { id: 'clamps', tag: '', name: T('ตัวหนีบและน็อตยึดถาด (Hold-down clamps and bolts)', 'Hold-down clamps and bolts'), noShadow: true, explode: [0, 0.10, 1.25],
    func: T('ตัวหนีบยึดแผ่นถาดเข้ากับ support ring และน็อตยึดแผ่น manway ควรถอดได้จากด้านบนของถาด ส่วนระยะห่างควรให้ผู้ผลิตถาดเป็นผู้กำหนด', 'Clamps hold the tray panels to the support ring, and bolts hold the manway panel; they should be accessible from the top of the tray. Let the tray manufacturer specify fastener type and spacing.'),
    funcRef: KI('pp. 196–197, 199 (Sec. 7.5)'), dimRef: T('จำนวนและระยะเป็นเชิงภาพ', 'Number and spacing are visual'),
    build(T3) { const gs = [];
      YT.forEach((y, k) => { const s = SIDE(k), c = s > 0 ? 0 : Math.PI, th = SEG.theta;
        for (let a = c + th / 2 + 0.06; a < c + 2 * Math.PI - th / 2 - 0.03; a += 0.17) { const b = new T3.BoxGeometry(0.03, 0.010, 0.022); b.rotateY(-a); b.translate((R - 0.022) * Math.cos(a), y + 0.005, (R - 0.022) * Math.sin(a)); gs.push(b); }
        [-1, 1].forEach(sz => { for (let x = -XC - (s < 0 ? -0.04 : 0); x < XC - 0.03; x += 0.11) { if (s * x > XC - 0.02) continue; const b = new T3.CylinderGeometry(0.007, 0.007, 0.008, 6); b.translate(x + 0.02, y + 0.004, sz * MW); gs.push(b); } }); });
      return at(T3, mergeGeometries(gs), mats(T3).clamp); } },
  { id: 'liquid', tag: '', name: T('ของเหลวและฟองขณะเดินเครื่อง', 'Liquid and froth in operation'), noShadow: true, explode: [0, 0, 0],
    func: T('สีเข้มคือของเหลวใส (clear liquid) ซึ่งบนถาดสูง hw + how และใน downcomer สูง hb ส่วนสีอ่อนคือฟองใน downcomer ที่ความหนาแน่นฟอง 0.5 จึงสูงถึง hb/0.5 ความสูงเหล่านี้เปลี่ยนตามแท็บ Live ถ้าฟองใน downcomer สูงเกินฝายของถาดบน หอจะ flood', 'Dark: clear liquid on the trays (hw + how) and in the downcomers (hb). Light: downcomer froth at a froth density of 0.5, up to hb/0.5. Heights follow the Live tab; if the downcomer froth rises above the weir of the tray above, the column floods.'),
    funcRef: TS('pp. 679, 684–685'), dimRef: T('ความสูงจากการคำนวณ ไม่ได้วาดฟองบนถาด', 'Heights from the calculation; the froth on the trays is not drawn'),
    build(T3) { const M_ = mats(T3), out = [];
      YT.forEach((y, k) => { const s = SIDE(k), m = at(T3, slab(T3, deckPoly(s), 1), M_.clear, [0, y, 0]); out.push(m); LIQ.tray.push(m);
        if (k) { const yb = YT[k - 1], poly = clip(clip(circlePoly(R - 0.004), -s, 0, -(XC + 0.006)), 0, 0, 1);
          const c = at(T3, slab(T3, poly, 1), M_.clear, [0, yb, 0]); out.push(c); LIQ.dcClear.push(c);
          const f = at(T3, slab(T3, poly, 1), M_.froth, [0, yb, 0]); f.userData.y0 = yb; out.push(f); LIQ.dcFroth.push(f); } });
      const prof = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; prof.push(new T3.Vector2((R - 0.004) * Math.sin(a) + 1e-4, TL0 - (HD - 0.008) * Math.cos(a))); }
      prof.push(new T3.Vector2(R - 0.004, SUMP), new T3.Vector2(1e-4, SUMP)); LIQ.sump = named(at(T3, new T3.LatheGeometry(prof, 48), M_.clear), 'sump'); out.push(LIQ.sump);
      LIQ.group = group(T3, out); setLiquid(HYD0); return LIQ.group; } },
  { id: 'mhCovers', tag: '', name: T('ฝา manhole ของหอ (Column manhole covers)', 'Column manhole covers'), explode: [0, 0, 0.6],
    func: T('ฝาหน้าแปลนทึบที่ปิด manhole ของหอ แขวนกับ davit ให้เปิดได้ คนงานเข้า ส่งเครื่องมือ และลำเลียงแผ่นถาดผ่านช่องนี้ เราเปิดฝาได้เมื่อตัดแยกหอแล้วเท่านั้น และเมื่อเปิดแล้วต้องกั้นช่องไว้ ห้ามเข้าหรือ "ยื่นหัวเข้าไป" ก่อนได้ใบอนุญาตเข้าที่อับอากาศ', 'Blind flange that closes each column manhole, hung on a davit. Workers, tools and tray panels pass through the manhole. Opened only after the column is isolated, then barricaded; no entry or "sticking a head in" before the confined-space entry permit is issued.'),
    funcRef: T('Kister (1990), pp. 260, 262', 'Kister (1990), pp. 260, 262'), dimRef: T('ช่อง 500 mm อยู่ในช่วง 16–24 in ที่ Kister (1990) p. 137 ให้ไว้ manhole สองช่องหันทางเดียวกัน และท่อก้นหอออกอีกด้านหนึ่ง (p. 138) · ฝาเปิดออกด้านที่ห่างจากบันไดที่ขึ้นมายังชานของช่องนั้น (p. 138) · davit และหน้าแปลนเป็นเชิงภาพ ฝาที่เปิดแล้ววาดเลื่อนออกด้านข้าง ของจริงฝาแขวนอยู่กับแขน davit และหมุนออก', 'The 500 mm opening lies in the 16–24 in range of Kister (1990) p. 137; both manholes face the same way and the bottoms line leaves on another side (p. 138) · each cover opens away from the ladder that leads to its platform (p. 138) · davit and flange are visual; the open cover is drawn shifted aside, a real one hangs from the davit arm and swings out'),
    build(T3) { const M_ = mats(T3), out = [];
      YMH.forEach((y, i) => { const h = new T3.TorusGeometry(0.06, 0.008, 8, 20, Math.PI); h.rotateY(Math.PI / 2); h.translate(R + 0.24, 0, 0);
        const g = group(T3, [at(T3, radial(T3, flangeX(T3, RMH + 0.055, R + 0.20, R + 0.235), Math.PI / 2, y), M_.cover), at(T3, radial(T3, h, Math.PI / 2, y), M_.clamp)]);
        if (i === 0) MHBOT = g; out.push(g); });   // the bottom cover opens the other way (see onFrame)
      return group(T3, out); } },
  { id: 'piping', tag: '', name: T('ท่อต่อและวาล์วตัดแยก', 'Connected lines and isolation valves'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อไอออก ท่อ reflux ท่อป้อน ท่อไอจาก reboiler และท่อก้นหอ แต่ละเส้นมีวาล์วตัดแยก แต่วาล์วอย่างเดียวไม่พอสำหรับการเข้าในหอ เพราะวาล์วอาจรั่วหรือมีคนเปิดโดยไม่ตั้งใจ จึงต้องใส่ blind และคล้องกุญแจวาล์วด้วย', 'Vapour, reflux, feed, reboiler-return and bottoms lines with isolation valves. Valves alone are not enough for column entry, because they may leak or be opened by mistake: the lines are blinded and the valves locked.'),
    funcRef: KI('p. 259'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.32, out = [];
      out.push(at(T3, cylY(T3, 0.10, TL1 + HD + 0.20, yv, 24), M_.pipe), at(T3, new T3.SphereGeometry(0.10, 20, 12), M_.pipe, [0, yv, 0]), at(T3, radial(T3, pipeX(T3, 0.10, 0, 1.15), Math.PI, yv), M_.pipe), ...valveX(T3, Math.PI, yv, 0.10, 0.80, M_));
      out.push(at(T3, radial(T3, pipeX(T3, 0.04, R + 0.20, R + 0.95), Math.PI, YRF), M_.pipe), ...valveX(T3, Math.PI, YRF, 0.04, R + 0.62, M_));
      out.push(at(T3, radial(T3, pipeX(T3, RRB, R + 0.25, R + 1.10), -Math.PI / 2, YRB), M_.pipe), ...valveX(T3, -Math.PI / 2, YRB, RRB, R + 0.75, M_));
      out.push(at(T3, radial(T3, pipeX(T3, RFD, R + 0.20, R + 0.95), AZF, YFD), M_.pipe), ...valveX(T3, AZF, YFD, RFD, R + 0.62, M_));
      const yb = 0.70; out.push(at(T3, cylY(T3, 0.065, yb, TL0 - HD - 0.35, 20), M_.pipe), at(T3, new T3.SphereGeometry(0.065, 16, 10), M_.pipe, [0, yb, 0]), at(T3, radial(T3, pipeX(T3, 0.065, 0, R + 0.95), 0, yb), M_.pipe), ...valveX(T3, 0, yb, 0.065, R + 0.62, M_));   // bottoms line leaves on +x, clear of the manhole side (Kister p. 138)
      return group(T3, out); } },
  { id: 'utilities', tag: '', name: T('Vent และหัวต่อไอน้ำ/ไนโตรเจน', 'Vent and steam / nitrogen connection'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('vent ที่หัวบนใช้ระบายไอตอนลดความดัน ตอนไล่ด้วยไนโตรเจน และตอนอบไอน้ำ ส่วนหัวต่อที่ส่วนล่างใช้ป้อนไนโตรเจนหรือไอน้ำ ระหว่างเดินเครื่องปกติควรปลดท่อ purge ออก หรืออย่างน้อยใส่ blind ไว้', 'The vent on the top head is used when depressuring, nitrogen purging and steaming out; the low connection admits nitrogen or steam. Purge lines should be disconnected (or at least blinded) in normal operation.'),
    funcRef: KI('pp. 290, 303'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const M_ = mats(T3), out = [];
      out.push(at(T3, cylY(T3, 0.022, TL1 + HD + 0.05, TL1 + HD + 0.30, 12), M_.pipe, [0.26, 0, 0]), at(T3, new T3.BoxGeometry(0.07, 0.09, 0.07), M_.valve, [0.26, TL1 + HD + 0.20, 0]));
      out.push(at(T3, radial(T3, pipeX(T3, 0.03, R + 0.15, R + 0.55), 1.05 * Math.PI, 1.62), M_.pipe), ...valveX(T3, 1.05 * Math.PI, 1.62, 0.03, R + 0.34, M_));
      return group(T3, out); } },
  { id: 'platforms', tag: '', name: T('ชานพักและราวกันตก (Platforms and railings)', 'Platforms and railings'), noCut: true, noShadow: true, explode: [0.9, 0, 1.3],
    func: T('ชานบนใช้เข้าถึง manhole เหนือถาดบนสุด ส่วนชานกลางเป็นชานพักของบันได manhole ที่สูงจากพื้นตั้งแต่ 12 ft ขึ้นไปควรมีชานเข้าถึง ราวกันตกมาตรฐานประกอบด้วยราวบน ราวกลาง และเสา โดยราวบนสูง 42 in จากพื้นชาน และขอบกันของตก (toeboard) สูง 4 in', 'The top platform gives access to the manhole above the top tray; the lower one is the ladder landing. Manholes 12 ft or more above grade should have an access platform. A standard railing has a top rail, an intermediate rail and posts, with the top rail 42 in above the floor; a standard toeboard is 4 in high.'),
    funcRef: T('Kister (1990), Sec. 5.8, p. 138; 29 CFR 1910.23(e)(1), p. 120; (e)(3)(ii), p. 120; (e)(4), p. 121', 'Kister (1990), Sec. 5.8, p. 138; 29 CFR 1910.23(e)(1), p. 120; (e)(3)(ii), p. 120; (e)(4), p. 121'),
    dimRef: T('ราวบนสูง 1.07 m (42 in) ราวกลางอยู่กึ่งกลาง toeboard 0.10 m (4 in) เสาห่างกันไม่เกิน 8 ft ตาม 29 CFR 1910.23(e) ฉบับ 1 ก.ค. 2002 (OSHA ออกกฎแก้ไขหมวดนี้เมื่อ 18 พ.ย. 2016 ซึ่งผู้จัดทำยังไม่ได้อ่าน ต้องตรวจกฎฉบับปัจจุบันก่อนนำไปใช้) · ช่องผ่านราวตรงบันไดต้องมีประตูบานสวิงหรือจัดเยื้องไม่ให้เดินตรงลงช่องได้ ตาม 1910.23(a)(2) ซึ่งไม่ได้วาดไว้ · ความกว้างชาน 0.9 m ระดับชาน และโครงรับเป็นเชิงภาพ', 'Top rail 1.07 m (42 in), intermediate rail halfway, toeboard 0.10 m (4 in), posts not more than 8 ft apart, after the 1 July 2002 edition of 29 CFR 1910.23(e) (OSHA issued a revised Subpart D on 18 Nov. 2016, which the author has not read: check the current rule before using these figures) · the passage through the railing at each ladder needs a swinging gate or an offset so that nobody can walk straight into the opening, 1910.23(a)(2); the gates are not drawn · the 0.9 m width, the levels and the brackets are visual'),
    build(T3) { const M_ = mats(T3), gs = [];
      PLAT.forEach(([y, a0, a1]) => { const ri = RO + 0.04, ro = RO + 0.94, n = Math.max(3, Math.round((a1 - a0) / 0.42)) + 1;
        gs.push(arcAz(T3, ri, ro, y - 0.04, y, a0, a1), arcAz(T3, ro - 0.008, ro, y, y + 0.10, a0, a1));                       // floor, toeboard
        [0.535, 1.067].forEach(h => gs.push(arcAz(T3, ro - 0.032, ro - 0.008, y + h - 0.024, y + h, a0, a1)));                  // intermediate and top rail
        for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); gs.push(polar(new T3.CylinderGeometry(0.02, 0.02, 1.067, 8).translate(0, y + 0.5335, 0), ro - 0.02, a)); }
        [a0, a1].forEach((a, e) => { if (PLATOPEN[PLAT.findIndex(q => q[0] === y)].includes(e)) return;                                // end rails, except where the ladder lands
          [0.535, 1.067].forEach(h => gs.push(polar(new T3.BoxGeometry(ro - ri - 0.02, 0.024, 0.024).translate((ri - ro) / 2 + 0.0, y + h - 0.012, 0), ro - 0.02, a)));
          gs.push(polar(new T3.BoxGeometry(ro - ri, 0.10, 0.008).translate((ri - ro) / 2, y + 0.05, 0), ro, a)); });                               // toeboard on the closed end
        for (let i = 0; i < 3; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / 3; const b = new T3.BoxGeometry(0.9, 0.05, 0.05).translate(-0.45, y - 0.065, 0); const k = new T3.BoxGeometry(0.80, 0.04, 0.04).rotateZ(0.62).translate(-0.50, y - 0.33, 0); gs.push(polar(b, ro, a), polar(k, ro, a)); } });   // brackets
      return at(T3, mergeGeometries(gs.map(plain)), M_.plat); } },
  { id: 'ladders', tag: '', name: T('บันไดติดตายและโครงกันตก (Fixed ladders and cages)', 'Fixed ladders and cages'), noCut: true, noShadow: true, explode: [-0.9, 0, 1.3],
    func: T('บันไดเป็นทางขึ้นชานพักและชานบน ตามกฎฉบับปี 2002 บันไดที่ขึ้นสูงเกิน 20 ft ต้องมีชานพักทุกช่วง 30 ft (หรือทุกช่วง 20 ft ถ้าไม่มีโครงกันตก ช่องบันไดแบบมีผนังล้อม (well) หรืออุปกรณ์นิรภัยของบันได) และแต่ละช่วงต้องเยื้องกัน ขั้นบันไดห่างกันไม่เกิน 12 in และความยาวใช้งานของขั้นอย่างน้อย 16 in ฉบับนั้นยังกำหนดให้บันไดที่ยาวเกิน 20 ft มีโครงกันตก (cage) ซึ่งเริ่มที่ 7 ถึง 8 ft จากฐาน และสูงเลยชานพักอย่างน้อย 42 in · ตัวเลขเหล่านี้มาจากฉบับ 1 ก.ค. 2002 ต่อมา OSHA ออกกฎแก้ไขหมวดนี้ (Subpart D) เมื่อ 18 พ.ย. 2016 ซึ่งผู้จัดทำยังไม่ได้อ่าน จึงต้องตรวจกฎฉบับปัจจุบันก่อนนำไปใช้', 'The way up to the landing and the top platform. Under the 2002 rule, where a ladder climbs more than 20 ft a landing platform was required for each 30 ft of height (each 20 ft where there is no cage, well or ladder safety device), with each section offset from the next. Rungs not more than 12 in apart with at least 16 in of clear length. That edition required a cage on ladders of more than 20 ft; it starts 7 to 8 ft above the base and extends at least 42 in above the landing. · These figures are from the 1 July 2002 edition. OSHA issued a revised Subpart D on 18 Nov. 2016, which the author has not read: check the current rule before using them.'),
    funcRef: T('29 CFR 1910.27(b)(1)(ii)–(iii), p. 126; (d)(1)(ii), p. 128; (d)(1)(iii)–(v), p. 129; (d)(2)–(3), p. 131', '29 CFR 1910.27(b)(1)(ii)–(iii), p. 126; (d)(1)(ii), p. 128; (d)(1)(iii)–(v), p. 129; (d)(2)–(3), p. 131'),
    dimRef: T('ขั้นห่าง 0.30 m ยาว 0.45 m โครงกันตกยื่น 0.70 m จากแนวขั้นและกว้าง 0.70 m เริ่มที่ 2.3 m ราวข้างและขั้นบันไดต่อขึ้นไปถึงขั้นแรกที่สูงเลยชาน 1.07 m (3½ ft) ตาม 29 CFR 1910.27 ฉบับปี 2002 · เหนือชาน โครงกันตกเปิดด้านที่ก้าวเข้าชาน (เชิงภาพ) · บันไดแต่ละช่วงยาว ' + YPL[0].toFixed(2) + ' m (ไม่เกิน 20 ft) กฎจึงไม่บังคับให้มีโครงกันตก ที่วาดไว้เป็นการเลือกของผู้จัดทำ · ระยะห่างจากผนัง ตัวยึด และตำแหน่งรอบหอ (บันไดที่ 150° และ 30° หลบ manhole ที่ 90° และท่อ reflux ที่ 180°) เป็นเชิงภาพ', 'Rungs 0.30 m apart and 0.45 m long; cage 0.70 m out from the rungs and 0.70 m wide, starting at 2.3 m; side rails and rungs carried to the first rung above 1.07 m (3½ ft) over each landing, after the 2002 edition of 29 CFR 1910.27 · above the landing the cage is open on the side where one steps off (visual) · each section is ' + YPL[0].toFixed(2) + ' m long (not more than 20 ft), so the rule does not require the cages: drawing them is the author’s choice · stand-off from the shell, the clips and the azimuths (ladders at 150° and 30°, clear of the manholes at 90° and the reflux line at 180°) are visual'),
    build(T3) { const M_ = mats(T3), gs = [];
      LAD.forEach(([az, y0, y1, side]) => { const rl = RO + 0.22, w = 0.45, g = [], pitch = (y1 - y0) / Math.ceil((y1 - y0) / 0.3048); let yr = y1; while (yr < y1 + 1.067 - 1e-6) yr += pitch; const top = yr + 0.10;   // equal rung spaces of at most 12 in, one rung level with the landing;   // rails end just above the first rung past 3½ ft
        [-1, 1].forEach(sg => g.push(new T3.BoxGeometry(0.012, top - y0, 0.05).translate(0, (y0 + top) / 2, sg * (w / 2 + 0.006))));                    // side rails
        for (let y = y0 + pitch; y <= yr + 1e-6; y += pitch) g.push(new T3.CylinderGeometry(0.0095, 0.0095, w, 6).rotateX(Math.PI / 2).translate(0, y, 0));   // rungs, 3/4 in, carried to the next rung above 3½ ft over the landing
        const c0 = y0 + 2.30, open = y => y > y1 - 0.25;                                                                                              // above the landing the cage is open on the landing side
        for (let y = c0; y <= top + 1e-6; y += (top - c0) / Math.round((top - c0) / 0.9)) { const qs = Array.from({ length: 13 }, (_, q) => q).filter(q => !open(y) || (side > 0 ? q >= 6 : q <= 6));
          const cv = new T3.CatmullRomCurve3(qs.map(q => new T3.Vector3(0.70 * Math.sin(Math.PI * q / 12), y, 0.35 * Math.cos(Math.PI * q / 12)))); g.push(new T3.TubeGeometry(cv, 24, 0.012, 5, false)); }   // cage hoops: 0.70 m out, 0.70 m wide
        for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8, onSide = side > 0 ? i < 4 : i > 4, t = onSide ? y1 - 0.25 : top; g.push(new T3.BoxGeometry(0.008, t - c0, 0.03).translate(0.70 * Math.sin(a), (c0 + t) / 2, 0.35 * Math.cos(a))); }   // vertical bars
        for (let y = y0 + 1.2; y < y1; y += 2.4) [-1, 1].forEach(sg => g.push(new T3.BoxGeometry(0.22, 0.03, 0.008).translate(-0.11, y, sg * (w / 2 + 0.006))));       // clips to the shell
        g.forEach(q => gs.push(polar(q, rl, az))); });
      return at(T3, mergeGeometries(gs.map(plain)), M_.plat); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นปิดรูปเลข 8 ที่ติดระหว่างหน้าแปลนฝั่งหอของวาล์ว ด้านวงแหวนให้ของไหลผ่านเวลาเดินเครื่อง ส่วนด้านแผ่นทึบปิดท่อสนิทเวลาเข้าในหอ (positive isolation) แผ่นนี้ต้องทนความดันสูงสุดของท่อได้ ต้องติดป้าย และต้องลงไว้ในรายการ blind', 'Figure-8 plate between flanges on the column side of each valve. The ring side lets fluid through in operation; the blank side closes the line completely for column entry (positive isolation). It must hold the line’s maximum pressure, be tagged, and be entered on the blind list.'),
    funcRef: T('Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุนเพื่อให้เห็นตำแหน่งปิด', 'Visual; drawn sliding down instead of swinging, to show the closed position'),
    build(T3) { const M_ = mats(T3), yv = TL1 + HD + 0.32;
      return group(T3, spectacle(T3, Math.PI, yv, 0.10, 0.30, M_.blind), spectacle(T3, Math.PI, YRF, 0.04, R + 0.23, M_.blind),
        spectacle(T3, -Math.PI / 2, YRB, RRB, R + 0.28, M_.blind), spectacle(T3, 0, 0.70, 0.065, R + 0.25, M_.blind), spectacle(T3, AZF, YFD, RFD, R + 0.23, M_.blind)); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const out = [];
  [-0.12, 0.05, 0.16].forEach((z, j) => {              // liquid: reflux → tray by tray across and down → sump → bottoms
    const pts = [[-(R + 0.5), YRF, 0], [-(R - 0.07), YRF - 0.04, 0], [-(R - 0.07), YTOP + 0.08, z]];
    for (let k = YT.length - 1; k >= 0; k--) { const s = SIDE(k), y = YT[k];
      pts.push([-s * (XC - 0.02), y + 0.04, z], [s * (XC - 0.06), y + 0.04, z], [s * (XC + 0.05), y - 0.02, z * 0.8], [s * (XC + 0.08), (k ? YT[k - 1] : SUMP) + 0.14, z * 0.8]);
      if (k) pts.push([s * (XC - 0.04), YT[k - 1] + 0.025, z]); }
    pts.push([0.1 * j, SUMP - 0.15, z], [0, TL0 - HD - 0.1, 0], [0, 0.72, 0], [R + 1.0, 0.70, 0]);
    out.push({ color: 0x1d4ed8, n: 70, pts }); });
  [-0.22, 0.0, 0.2].forEach((x, j) => {                // vapour: reboiler return → up through the holes → top → vapour line
    const pts = [[0, YRB, -(R + 1.0)], [0, YRB, -(R - 0.1)], [x, YRB + 0.23, -0.10 + 0.08 * j]];
    YT.forEach((y, k) => { pts.push([x + 0.04 * SIDE(k), y - 0.10, 0.05 * (j - 1)], [x, y + 0.12, 0.08 * (j - 1)]); });
    pts.push([x * 0.5, YTOP + 0.5, 0], [0, TL1 + HD + 0.1, 0], [0, TL1 + HD + 0.32, 0], [-1.15, TL1 + HD + 0.32, 0]);
    out.push({ color: 0xf59e0b, n: 50, pts }); });
  return out;
}

// ---------- field work: column entry for tray work (Kister 1990 + OSHA 29 CFR 1910.146 / .147) ----------
const ALLVALVES = ['piping', 'utilities'];
const FR_MH = [[-0.9, YMH[1] - 0.8, -0.3], [0.9, YMH[1] + 0.8, 1.5]], FR_TR = [[-0.6, YT[14] - 0.15, -0.6], [0.6, YTOP + 0.75, 0.6]];   // camera boxes: top manhole; top three trays
const fieldSteps = [
  { highlight: ['liquid', 'piping'], title: T('1. หยุดหอ ทำให้เย็นลงช้า ๆ และระบายของเหลว', '1. Shut down, cool slowly and drain'),
    text: T('หอที่มีของร้อนซึ่งควบแน่นได้ต้องทำให้เย็นลงช้า ๆ ตอนหยุด เพราะการควบแน่นที่เร็วเกินไปทำให้เกิดปัญหา เมื่อถาดล่างยังท่วมอยู่ ให้ระบายของเหลวด้วยอัตราที่จำกัด เพราะถ้าดึงของเหลวออกเร็วกว่าที่ไหลลงผ่านถาดได้ จะเกิดช่องไอใต้ถาดล่าง ถาดจึงต้องรับน้ำหนักของเหลวทั้งหมดและพังต่อเนื่องขึ้นไป', 'Columns containing hot condensable material must be cooled slowly at shutdown, since rapid condensation causes trouble. Restrict the drain rate while the bottom trays are flooded: if liquid is withdrawn faster than it can flow down through the trays, a vapour gap forms below the bottom tray, which then carries all the liquid above it and can collapse, with a cascade of trays failing up the column.'),
    ref: KI('Sec. 12.6, p. 324; Sec. 12.9, p. 332') },
  { highlight: ['utilities'], title: T('2. ลดความดันแล้วไล่สารไวไฟด้วยไนโตรเจน', '2. Depressure, then purge with nitrogen'),
    text: T('ลดความดันโดยไม่ให้อัตราไอสูงเกิน เพราะไอที่มากเกินทำให้ flood และของเหลวพุ่งเข้าท่อระบาย จากนั้นไล่ด้วยไนโตรเจนก่อนอบไอน้ำเพื่อกำจัดสารไวไฟ การไล่แบบอัดแล้วระบายซ้ำหลายรอบเข้าถึงซอกในหอได้ดีกว่าการกวาดผ่าน ต้องตรวจความบริสุทธิ์ของแก๊สที่ใช้ไล่ด้วย และเปิดวาล์วตัดแยกในท่อของหอไว้ระหว่างไล่ เพื่อไม่ให้ของเหลวค้างใน bonnet', 'Depressure without excessive vapour rates (they can flood the column and lift liquid into the relief header). Then purge with nitrogen before steaming, to remove combustibles. Repeated pressuring and depressuring reaches pockets that a sweep bypasses. Test the purity of the purge gas, and keep the isolation valves in the column piping open during the purge so nothing is trapped in their bonnets.'),
    ref: KI('Sec. 11.2, p. 289; Sec. 11.3, pp. 289–290') },
  { highlight: ['utilities', 'shell'], title: T('3. อบไอน้ำ (steam out) แล้วระบายจุดต่ำ', '3. Steam out and drain the low points'),
    text: T('เปิด drain และ vent หลักก่อน (ถ้ามีสารอันตราย ให้อบไอน้ำโดยระบายไปท่อ flare ก่อน) แล้วป้อนไอน้ำช้ามากจนหอร้อนขึ้น อบจนไอน้ำแห้งไหลออกจากทุก vent ต่อเนื่อง 20–30 นาที เมื่อเลิกอบต้องเปิดหอรับอากาศหรือแก๊สทันที ไม่เช่นนั้นไอน้ำที่ควบแน่นจะทำให้เกิดสุญญากาศ จากนั้นระบายน้ำที่จุดต่ำทุกจุด', 'Open the key drains and vents first (when hazardous chemicals are present, steam first to the flare header). Admit steam extremely slowly until the column warms up, and continue until dry steam flows freely from all vents for 20–30 minutes. When steaming stops, open the column to air (or gas) at once, or condensing steam can pull a vacuum; then drain all low points.'),
    ref: KI('Sec. 11.8, p. 303') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, -SPEC, 0] }], highlight: ALLVALVES, title: T('4. ตัดแยกแบบ positive isolation และ LOTO', '4. Positive isolation and lockout/tagout'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก แล้วใส่ blind (หรือปลดท่อ) ทุกเส้นที่ต่อกับหอ รวมทั้งไอน้ำ ไนโตรเจน น้ำ และสื่อร้อนของ reboiler เพราะการปิดวาล์วอย่างเดียวใช้ไม่ได้ ติด blind ให้ใกล้หอที่สุดและอยู่ฝั่งหอของวาล์ว ส่วนท่อ vent และ blowdown ควรปลดออกเลย จากนั้นคล้องกุญแจวาล์ว ติดป้าย "Danger: workers in column" ทำรายการ blind พร้อมลงชื่อเวลาที่ติด และ lock out อุปกรณ์ไฟฟ้า', 'Tell the affected people before any lock goes on. Blind (or disconnect) every line to the column, including steam, nitrogen, water and the reboiler heating medium; closing valves is not enough. Fit blinds as close to the column as possible, on the column side of the valves; disconnect vent and blowdown lines altogether. Lock the valves, post "Danger: workers in column", keep a signed blind list, and lock out electrical equipment.'),
    ref: T('Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467; 29 CFR 1910.147(c)(9), p. 493; (d)(3)–(4), p. 493', 'Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467; 29 CFR 1910.147(c)(9), p. 493; (d)(3)–(4), p. 493') },
  { loto: true, frame: FR_MH, moves: [{ parts: ['mhCovers'], by: [-0.55, 0, 0.35] }], title: T('5. เปิด manhole และระบายอากาศ', '5. Open the manholes and ventilate'),
    text: T('เปิด manhole แล้วใช้พัดลมเป่าอากาศเข้าจากล่างขึ้นบน ไม่ใช้พัดลมดูดออก เพราะไอไวไฟอาจผ่านใบพัด ช่องลมเข้าต้องอยู่ในอากาศสะอาด และต้องเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ในหอ เมื่อยังไม่อนุญาตให้เข้า ให้ปิดกั้น manhole ด้วยแผงกั้น', 'Open the manholes and force air in from the bottom up with a blower; avoid exhaust fans (a combustible mixture may pass through the impeller). The intake must be in clear air, and the supply must run continuously while people are inside. Barricade the manholes while entry is not authorized.'),
    ref: KI('Sec. 10.3, pp. 260, 262') },
  { loto: true, highlight: ['mhCovers'], cut: true, title: T('6. ตรวจบรรยากาศในหอ', '6. Test the atmosphere inside'),
    text: T('ก่อนเข้าต้องวัดได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LEL และสารพิษต่ำกว่า TLV ให้เก็บตัวอย่างจากในหอด้วยท่อเก็บตัวอย่าง ไม่ใช่จากใกล้ manhole และวัดซ้ำเป็นระยะ ลำดับการวัดคือออกซิเจนก่อน แล้วแก๊สและไอไวไฟ แล้วจึงแก๊สและไอพิษ ส่วนที่เข้าไม่ถึงให้ถือว่ายังมีสารเคมีอยู่ และคราบที่พบให้ทำให้เปียกหรือคลุมด้วยแก๊สเฉื่อยไว้จนกว่าจะทำความสะอาด', 'Before entry the atmosphere must contain 19.5–23.5 % oxygen, less than 10 % of the LEL of combustibles, and toxics below their TLV. Sample from inside the column with a sampling tube, not near the manhole, and repeat at intervals. Test in this order: oxygen first, then combustible gases and vapours, then toxic gases and vapours. Assume unreachable pockets still hold column chemicals; keep any deposits wet or inerted until cleaned.'),
    ref: T('Kister (1990), Sec. 10.3, p. 260; 29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472', 'Kister (1990), Sec. 10.3, p. 260; 29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472') },
  { loto: true, highlight: ['mhCovers'], cut: true, title: T('7. ใบอนุญาตเข้า ผู้เฝ้า และแผนช่วยเหลือ', '7. Entry permit, attendant and rescue plan'),
    text: T('ผู้รับผิดชอบความปลอดภัยออกใบอนุญาตเข้าเป็นลายลักษณ์อักษร โดยระบุงาน วันเวลา และข้อกำหนดทั้งหมด ใบอนุญาตมีอายุไม่เกินหนึ่งกะหรือหนึ่งวัน สำเนาหนึ่งอยู่หน้างานและอีกหนึ่งอยู่ในห้องควบคุม ต้องมีผู้เฝ้าที่ manhole ตลอดเวลาที่มีคนอยู่ข้างใน และมีแผนอพยพและช่วยเหลือที่ฝึกซ้อมแล้ว การ "ยื่นหัวเข้าไปดู" อันตรายเท่ากับการเข้า', 'The safety officer issues a written entry permit stating the job, date, duration and all requirements, valid for one shift or at most one day; one copy at the job site and one in the control room. An attendant stands at the manhole whenever anyone is inside, and evacuation and rescue procedures are prepared and practised. "Sticking a head in" is as hazardous as entry.'),
    ref: T('Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472', 'Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472') },
  { loto: true, cut: true, frame: FR_TR, hide: ['platforms', 'ladders'], moves: [{ parts: ['clamps'], by: [0, 0.05, 0]  }, { parts: ['manways'], by: [0, 0.16, 0] }], title: T('8. ถอดน็อตและยก manway ของถาด', '8. Unbolt and lift the tray manways'),
    text: T('ถอดน็อตและตัวหนีบจากด้านบนของถาด ในงานที่สารกัดกร่อนให้เตรียมลูกบ๊อกหลายขนาด เพราะหัวน็อตหลายตัวมักผุ แล้วยกแผ่น manway (ถอดได้ทั้งบนและล่าง) เพื่อเปิดทางลงถาดถัดไป ในหอที่ใช้กับสารกัดกร่อนให้ยืนบนคานรองรับ (ถ้ามี) ไม่ยืนบนแผ่นถาดที่อาจผุ และระวังของหล่นเมื่อมีหลายทีมทำงานคนละระดับ (ภาพนี้ซ่อนชานและบันไดไว้เพื่อให้เห็นถาด)', 'Remove the bolts and clamps from the top side of the tray; in corrosive service carry several socket sizes, since several bolt heads will be corroded. Lift the manway panels (top- and bottom-removable) to pass down from tray to tray. In corrosive service stand on the support beams (where fitted), not on tray sections that may be weakened. Guard against dropped tools when crews work at different levels. (Platforms and ladders are hidden in this view so that the trays can be seen.)'),
    ref: T('Kister (1990), Sec. 7.5–7.6, p. 199; Sec. 10.3, p. 261; Sec. 10.4, p. 263', 'Kister (1990), Sec. 7.5–7.6, p. 199; Sec. 10.3, p. 261; Sec. 10.4, p. 263') },
  { loto: true, cut: true, frame: FR_TR, hide: ['platforms', 'ladders'], moves: [{ parts: ['clamps'], by: [0, 0.05, 0]  }, { parts: ['manways'], by: [0.0, 0.16, 0] }, { parts: ['decks'], by: [0, 0.10, 0] }], highlight: ['decks', 'rings'], title: T('9. ถอดแผ่นถาด ส่งออกทาง manhole แล้วทำความสะอาด', '9. Remove the tray panels through the manhole and clean'),
    text: T('ก่อนเริ่มให้ตรวจว่าแผ่นถาดผ่าน manhole ได้ ถ้าคราบอาจติดไฟเองได้ (pyrophoric) ให้ท่วมถาดด้วยน้ำแล้วลดระดับลงทีละถาด ขณะชักรอกชิ้นส่วน ให้ตั้งแผงกั้นเคลื่อนที่บน support ring เหนือหัวคนงาน และมี safety line ตลอด จากนั้นล้างถาดและเปลือกด้วยน้ำแรงดันสูงหรือขัดมือ (หมายเหตุ: ภาพยกแผ่นขึ้นเล็กน้อยแทนการส่งออกทีละชิ้น) (ภาพนี้ซ่อนชานและบันไดไว้เพื่อให้เห็นถาด)', 'Check first that the panels fit through the manhole. If deposits may be pyrophoric, cover the trays with water and lower the level one tray at a time. Set a movable bulkhead on a support ring above the workers while pieces are hoisted, and keep a safety line in place. Clean trays and shell by high-pressure water jetting or by hand. (The animation lifts the panels slightly instead of passing them out piece by piece.) (Platforms and ladders are hidden in this view so that the trays can be seen.)'),
    ref: KI('Sec. 10.3, p. 262; Sec. 10.4, pp. 262–264') },
  { loto: true, resetParts: ['decks', 'manways', 'clamps'], cut: true, frame: FR_TR, hide: ['platforms', 'ladders'], highlight: ['downcomers', 'weirs', 'decks', 'clamps'], title: T('10. ติดตั้งถาดกลับและตรวจระยะ', '10. Reinstall the trays and check the settings'),
    text: T('ติดตั้งจากล่างขึ้นบน โดยส่งชิ้นตามลำดับ คือ downcomer ก่อน แล้วแผ่นใต้ downcomer แผ่นด้านข้าง แผ่นกลาง และ manway เป็นชิ้นสุดท้าย ตั้งความยาวแผ่น downcomer ให้ได้ระยะลอด 40 mm (ใช้ไม้ตัดเป็นตัววัด) และติดแผ่น downcomer ด้านผนังของแท่งรองรับ ส่วน support ring (และคานรองรับ ถ้ามี) ต้องได้ระดับ วิศวกรควรสุ่มตรวจระหว่างติดตั้ง (ภาพนี้ซ่อนชานและบันไดไว้เพื่อให้เห็นถาด)', 'Install from the bottom up, passing pieces in the order they go in: downcomers first, then under-downcomer panels, side panels, centre panels and finally the manways. Adjust the downcomer panels to the 40 mm clearance (wooden spacer blocks help); fit them on the wall side of the support bars. Rings (and beams, where fitted) must be level. The engineer should spot-check during installation. (Platforms and ladders are hidden in this view so that the trays can be seen.)'),
    ref: T('Kister (1990), Sec. 7.3, p. 193; Sec. 10.5, pp. 264–265; Towler & Sinnott (2022), Ex 17.6, p. 689', 'Kister (1990), Sec. 7.3, p. 193; Sec. 10.5, pp. 264–265; Towler & Sinnott (2022), Ex 17.6, p. 689') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCovers'], title: T('11. ปิดหอ ถอด blind ปลด LOTO และไล่อากาศ', '11. Box up, remove the blinds, release LOTO and purge'),
    text: T('ตรวจว่าเครื่องมือและของทุกชิ้นออกจากหอแล้ว และทุกคนออกแล้ว จึงปิด manhole แล้วถอด blind ตามรายการ (ลงชื่อเวลา) ผู้ที่คล้องกุญแจต้องเป็นผู้ปลดเอง แล้วแจ้งผู้เกี่ยวข้องว่าปลดกุญแจแล้ว ก่อนเดินเครื่องให้ไล่อากาศด้วยแก๊สเฉื่อย แล้วจึงอัดความดันจากด้านล่างของหอขึ้นไป ซึ่งสำคัญมากกับถาดแบบ valve', 'Check that every tool and loose item is out of the column and that everyone is clear; close the manholes. Remove the blinds against the signed list and have each lock removed by the person who applied it; then tell the affected people that the locks are off. Before start-up, purge the air with inert gas, then pressure the column from the bottom upward (most important with valve trays).'),
    ref: T('Kister (1990), Sec. 11.2, p. 289; Sec. 11.3, p. 289; Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494', 'Kister (1990), Sec. 11.2, p. 289; Sec. 11.3, p. 289; Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const faults = [
  { id: 'flood', parts: ['decks', 'downcomers', 'liquid'], title: T('Flooding', 'Flooding'),
    symptom: T('ความดันลดของหอสูงขึ้นมาก ของเหลวสะสมในหอ และการแยกแย่ลง', 'Column pressure drop climbs sharply, liquid builds up in the column and separation falls off.'),
    cause: T('อัตราไอสูงเกินขีด flooding (Eq. 17.49) หรือของเหลวและฟองใน downcomer สูงเกินฝายของถาดบน (Eq. 17.59) ลองตั้ง throughput ให้สูงในแท็บ Live เพื่อดูผล', 'Vapour rate above the flooding limit (Eq. 17.49), or liquid and froth in the downcomer rising above the weir of the tray above (Eq. 17.59). Try a high throughput in the Live tab.'),
    remedy: T('ออกแบบที่ 80–85 % ของ flooding ให้ hb ไม่เกินครึ่งหนึ่งของ (lt + hw) และให้ฟองใน downcomer ไม่เกิน 80 % ของระยะถาด (Kister 1992) ส่วนทางแก้คือลดภาระหรือขยาย downcomer', 'Design at 80–85 % of flooding, keep hb below half of (lt + hw) and the downcomer froth below 80 % of the tray spacing (Kister 1992); cut the load or enlarge the downcomer.'),
    ref: TS('pp. 676, 684–685') },
  { id: 'weep', parts: ['decks', 'liquid'], title: T('Weeping / dumping', 'Weeping and dumping'),
    symptom: T('ของเหลวรั่วลงผ่านรูของถาด ประสิทธิภาพถาดจึงลดลงเมื่อเดินที่อัตราต่ำ', 'Liquid leaks down through the tray holes; tray efficiency drops at low rates.'),
    cause: T('ความเร็วไอในรูที่อัตราต่ำสุดต่ำกว่าจุด weep (Eq. 17.52) เพราะพื้นที่รูมากเกินไปหรือเดินเครื่องที่อัตราต่ำเกินไป', 'At the lowest rate the hole velocity falls below the weep point (Eq. 17.52), from too much hole area or too low a throughput.'),
    remedy: T('เลือกพื้นที่รูให้ความเร็วที่อัตราต่ำสุดยังสูงกว่าจุด weep อย่างชัดเจน (Ex 17.6 ลดจาก 10 % เหลือ 7 %)', 'Choose the hole area so that at the lowest rate the hole velocity is still well above the weep point (Ex 17.6 cuts it from 10 % to 7 %).'),
    ref: TS('p. 678; Ex 17.6, pp. 688–689') },
  { id: 'entrain', parts: ['decks', 'liquid'], title: T('Entrainment สูง', 'Excessive entrainment'),
    symptom: T('ประสิทธิภาพถาดลดลงเมื่อใกล้ flooding', 'Tray efficiency falls as flooding is approached.'),
    cause: T('ไอพาหยดของเหลวขึ้นไปถาดบน โดย fractional entrainment ψ จาก Fig. 17.36 เพิ่มขึ้นตาม % flooding', 'Vapour carries liquid drops up to the tray above; the fractional entrainment ψ from Fig. 17.36 rises with the percentage of flooding.'),
    remedy: T('ให้ ψ ไม่เกินประมาณ 0.1 ถ้าเกินให้กลับไปเพิ่มเส้นผ่านศูนย์กลางหรือระยะถาด', 'Keep ψ below about 0.1; if it is higher, go back and enlarge the diameter or tray spacing.'),
    ref: TS('pp. 676–678') },
  { id: 'dc', parts: ['downcomers', 'liquid'], title: T('Downcomer backup / clearance ผิด', 'Downcomer backup or wrong clearance'),
    symptom: T('หอ flood ก่อนถึงขีด flooding ของไอ', 'The column floods before its vapour flooding limit.'),
    cause: T('ความดันลดของถาดหรือความดันลดใต้ apron สูง (ระยะลอดแคบ Eq. 17.60) ของเหลวจึงค้างใน downcomer สูง หรือระยะลอดตั้งผิดตอนติดตั้ง และถ้าเวลาอยู่ใน downcomer น้อยกว่า 3 s ไอก็แยกตัวไม่ทัน', 'High tray pressure drop or a high apron loss (small clearance, Eq. 17.60) backs liquid up the downcomer; or the clearance was set wrongly at installation. Below 3 s residence time, entrained vapour has no time to disengage.'),
    remedy: T('ตั้ง hap = hw − (5 ถึง 10 mm) ตรวจด้วยตัววัดตอนติดตั้ง และให้เวลาอยู่อย่างน้อย 3 s', 'Set hap = hw − (5 to 10 mm), check it with spacers at installation, and allow at least 3 s residence time.'),
    ref: T('Towler & Sinnott (2022), pp. 684–685; Kister (1990), p. 265', 'Towler & Sinnott (2022), pp. 684–685; Kister (1990), p. 265') },
  { id: 'collapse', parts: ['decks', 'manways', 'clamps'], title: T('ถาดยุบหรือหลุดขณะหยุด/เริ่มเดินเครื่อง', 'Trays dislodged at shutdown or start-up'),
    symptom: T('หลังเปิดหอพบถาดโก่ง แผ่นหลุด manway หลวม หรือถาดพังต่อเนื่องหลายชั้น', 'On opening, trays are bowed, panels or manway covers loose, or several trays have collapsed in a row.'),
    cause: T('ระบายของเหลวเร็วเกินไปจนเกิดช่องไอใต้ถาดล่าง อัดความดันจากด้านบนของหอ (โดยเฉพาะถาดแบบ valve) หรือไอพุ่งแรงตอนลดความดัน', 'Draining too fast so a vapour gap forms below the bottom tray, pressuring the column from the top (above all with valve trays), or excessive vapour flow while depressuring.'),
    remedy: T('จำกัดอัตราระบาย อัดความดันจากด้านล่าง และลดความดันช้า ๆ', 'Restrict drain rates, pressure from the bottom, depressure slowly.'),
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
  { part: 'mhCovers', distractors: ['manways', 'blinds', 'shell'], why: why('ฝา manhole ของหอ เปิดได้หลังตัดแยกหอแล้วเท่านั้น และห้ามเข้าก่อนได้ใบอนุญาตเข้า', 'Column manhole cover, opened only after isolation; nobody enters before the entry permit.') },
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
    ? 'วิธีของ Towler & Sinnott (2022) §17.13 และ Ex 17.6 pp. 686–690: flooding Eq. 17.49–17.51 กับ Fig. 17.34 (ปรับด้วย (σ/0.02)^0.2 และตัวคูณพื้นที่รู, p. 677) · entrainment Fig. 17.36 · weep Eq. 17.52 กับ Fig. 17.37 · how Eq. 17.53 · ความดันลด Eq. 17.55–17.58 กับ Fig. 17.42 · downcomer Eq. 17.59–17.63 · กราฟอ่านจากเส้นเวกเตอร์ของรูปในหนังสือ · แท็บนี้ใช้ Ac = π/4·Dc² และ lw จากเรขาคณิตของ Ad/Ac (ต่างจากหนังสือ ดู T27) · C0 อ่านที่ Ah/Ap ของแบบนี้ (หนังสือประมาณ Ah/Ap ≈ Ah/Aa) · ถาดล่างสุดเท่านั้น สมบัติของไหลคงที่'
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

// ---------- what if: one-tap cases on the bottom tray, computed by the same hydraulics() as the Live tab ----------
const CASES = { normal: { load: 1 }, half: { load: 0.5 }, high: { load: 2.0 }, over: { load: 2.2 }, sp50: { load: 1.5 }, sp35: { load: 1.5, lt: 0.35 } };
const solved = {};
function solve(id) {
  if (solved[id]) return solved[id];
  const c = CASES[id], p = { ...DEF, ...c, tp: E.tp, turndown: 1 }, h = M.hydraulics(p);
  const st = !h.ok.backup || h.pctFlood > 100 ? 'flood' : !h.ok.weep ? 'weep' : !h.ok.flood ? 'above' : 'ok';
  return solved[id] = { flow: Math.max(0.3, c.load), speed: 1, h, p, lt: p.lt,
    kpis: [{ name: T('% flooding', '% flooding'), value: h.pctFlood, digits: 0, unit: '%', main: true },
      { name: T('ความเร็วไอในรู uh', 'Hole velocity uh'), value: h.uh, digits: 1, unit: 'm/s', main: true }, { name: T('จุด weep', 'Weep point'), value: h.uhWeep, digits: 1, unit: 'm/s' },
      { name: T('ของเหลวใน downcomer hb', 'Downcomer backup hb'), value: h.hb, digits: 0, unit: 'mm', main: true }, { name: T('ขีด ½(lt + hw)', 'Limit ½(lt + hw)'), value: h.hbLimit, digits: 0, unit: 'mm' },
      { name: T('ความดันลดต่อถาด ht', 'Plate pressure drop ht'), value: h.ht, digits: 0, unit: 'mm' }, { name: T('Entrainment ψ', 'Entrainment ψ'), value: h.psiOut ? null : h.psi, digits: 3 },
      { name: T('เวลาอยู่ใน downcomer', 'Downcomer residence'), value: h.tr, digits: 1, unit: 's' }],
    badge: { ok: { cls: 'b-ok', text: T('อยู่ในช่วงทำงาน', 'Inside the operating range') }, above: { cls: 'b-warn', text: T('เกินค่าออกแบบ 85 %', 'Above the 85 % design value') }, weep: { cls: 'b-bad', text: T('Weeping', 'Weeping') }, flood: { cls: 'b-bad', text: T('Flooding', 'Flooding') } }[st] };
}
const wr = { flood: TS('pp. 676–677 (Eq. 17.49, Fig. 17.34); คำนวณด้วยขนาดของ Ex 17.6'), weep: TS('p. 678 (Eq. 17.52, Fig. 17.37); Ex 17.6, pp. 688–689'), dc: TS('pp. 684–685 (Eq. 17.59–17.63); Ex 17.6, p. 689'), sp: TS('p. 667 (ระยะถาด); pp. 676–677, 684–685') };
wr.flood.en = 'Towler & Sinnott (2022), pp. 676–677 (Eq. 17.49, Fig. 17.34); computed with the Ex 17.6 sizes'; wr.sp.en = 'Towler & Sinnott (2022), p. 667 (plate spacing); pp. 676–677, 684–685';
const n0 = v => v.toFixed(0), n1 = v => v.toFixed(1);
function explain(id) {
  const r = solve(id), h = r.h;
  return { normal: () => ({ ref: wr.flood, text: T(`ที่ภาระของ Ex 17.6 ถาดล่างเดินที่ ${n0(h.pctFlood)} % ของ flooding ไอผ่านรูเร็ว ${n1(h.uh)} m/s สูงกว่าจุด weep ${n1(h.uhWeep)} m/s และของเหลวใน downcomer สูง ${n0(h.hb)} mm ต่ำกว่าขีด ${n0(h.hbLimit)} mm`, `At the Ex 17.6 load the bottom tray runs at ${n0(h.pctFlood)} % of flooding. Vapour passes the holes at ${n1(h.uh)} m/s, above the ${n1(h.uhWeep)} m/s weep point, and the liquid in the downcomer stands at ${n0(h.hb)} mm, below the ${n0(h.hbLimit)} mm limit.`) }),
    half: () => ({ ref: wr.weep, text: T(`ลดภาระเหลือครึ่งหนึ่ง ความเร็วไอในรูเหลือ ${n1(h.uh)} m/s ต่ำกว่าจุด weep ${n1(h.uhWeep)} m/s ไอจึงพยุงของเหลวไว้ได้ไม่หมด และของเหลวส่วนหนึ่งก็รั่วลงรู`, `At half the load the hole velocity falls to ${n1(h.uh)} m/s, below the ${n1(h.uhWeep)} m/s weep point. The vapour can no longer hold all the liquid up, so part of the liquid leaks through the holes.`) }),
    high: () => ({ ref: wr.flood, text: T(`ที่ 2 เท่าของภาระ ถาดเดินที่ ${n0(h.pctFlood)} % ของ flooding ใกล้ค่าออกแบบ 85 % และ hb ขึ้นถึง ${n0(h.hb)} mm เกือบถึงขีด ${n0(h.hbLimit)} mm ความดันลดต่อถาดเพิ่มเป็น ${n0(h.ht)} mm ของเหลว`, `At twice the load the tray runs at ${n0(h.pctFlood)} % of flooding, close to the 85 % design value, and the backup reaches ${n0(h.hb)} mm, almost at the ${n0(h.hbLimit)} mm limit. The plate pressure drop rises to ${n0(h.ht)} mm of liquid.`) }),
    over: () => ({ ref: wr.dc, text: T(`ที่ 2.2 เท่า hb เป็น ${n0(h.hb)} mm เกินขีด ${n0(h.hbLimit)} mm ตามเกณฑ์ของตำรา (สมมุติความหนาแน่นฟองเป็น 0.5 ของของเหลว) ฟองใน downcomer จะขึ้นถึงถาดบนและเกิด flooding จาก downcomer backup ตำราระบุว่าเกณฑ์นี้ค่อนไปทางปลอดภัยเกิน`, `At 2.2 times the load the backup is ${n0(h.hb)} mm, over the ${n0(h.hbLimit)} mm limit. By the book’s criterion (froth density taken as 0.5 of the liquid) the froth in the downcomer would reach the tray above: flooding by downcomer backup. The book calls this criterion, if anything, oversafe.`) }),
    sp50: () => ({ ref: wr.sp, text: T(`ที่ 1.5 เท่าของภาระและระยะถาด 0.5 m ถาดเดินที่ ${n0(h.pctFlood)} % ของ flooding และ hb ${n0(h.hb)} mm ยังต่ำกว่าขีด ${n0(h.hbLimit)} mm`, `At 1.5 times the load with 0.5 m plate spacing the tray runs at ${n0(h.pctFlood)} % of flooding and the ${n0(h.hb)} mm backup is still below the ${n0(h.hbLimit)} mm limit.`) }),
    sp35: () => ({ ref: wr.sp, text: T(`ที่ภาระเท่ากันแต่ระยะถาด 0.35 m ความเร็ว flooding ต่ำลง ถาดจึงเดินที่ ${n0(h.pctFlood)} % และขีดของ hb ลดเหลือ ${n0(h.hbLimit)} mm ซึ่ง hb ${n0(h.hb)} mm เกินไปแล้ว (โมเดล 3D ยังวาดระยะ 0.5 m)`, `Same load, 0.35 m spacing: the flooding velocity is lower, so the tray runs at ${n0(h.pctFlood)} %, and the backup limit drops to ${n0(h.hbLimit)} mm, which the ${n0(h.hb)} mm backup already exceeds. (The 3D model still shows 0.5 m.)`) }) }[id]();
}
function explainPair(a, b) {
  const k = [a, b].sort().join('+');
  if (k === 'sp35+sp50') { const x = solve('sp50').h, y = solve('sp35').h;
    return { ref: wr.sp, text: T(`ที่ภาระเท่ากัน เมื่อลดระยะถาดจาก 0.5 เหลือ 0.35 m หอจะเตี้ยลง แต่ % flooding เพิ่มจาก ${n0(x.pctFlood)} เป็น ${n0(y.pctFlood)} % และขีดของ hb ลดจาก ${n0(x.hbLimit)} เหลือ ${n0(y.hbLimit)} mm จน downcomer flood ระยะถาดจึงเป็นการชั่งน้ำหนักระหว่างความสูงหอกับช่วงภาระที่เดินได้`, `Same load. Cutting the spacing from 0.5 to 0.35 m makes the column shorter, but flooding rises from ${n0(x.pctFlood)} to ${n0(y.pctFlood)} % and the backup limit falls from ${n0(x.hbLimit)} to ${n0(y.hbLimit)} mm, so the downcomer floods. Plate spacing trades column height against the load the trays can carry.`) }; }
  if (k === 'half+normal') return explain('half');
  if (k === 'normal+over') return explain('over');
  return null;
}
function whatIfChart(cv, api, ids, col) {
  const th = api.lang === 'th', rs = ids.map(solve), w = windowLines(rs[0].p), series = [];
  const s = (k, c, lab, dash, lines = w.lines) => ({ pts: lines[k], color: c, label: lab, dash });
  series.push(s('flood', '#b91c1c', 'flood'), s('dc', '#7c3aed', th ? 'hb ขีด' : 'hb limit', [2, 3]), s('weep', '#2563eb', 'weep'));
  if (rs[1] && rs[1].lt !== rs[0].lt) { const w2 = windowLines(rs[1].p); series.push({ ...s('flood', '#b91c1c', undefined, [6, 4], w2.lines), width: 1.2 }, { ...s('dc', '#7c3aed', undefined, [6, 4], w2.lines), width: 1.2 }); }
  api.drawChart(cv, { x: [0, 2.6 * w.L0], y: [0, 3 * w.V0], xLabel: th ? 'อัตราของเหลว L, kg/s' : 'Liquid rate L, kg/s', yLabel: th ? 'อัตราไอ V, kg/s' : 'Vapour rate V, kg/s', series,
    points: rs.map((r, i) => ({ x: r.h.Lw, y: r.h.Vmass, color: col[i], label: n0(r.h.pctFlood) + ' %' })) });
}
const whatIf = {
  focus: ['decks', 'weirs', 'downcomers', 'liquid'],
  groups: [
    { title: T('ภาระของถาดล่าง (Ex 17.6)', 'Load on the bottom tray (Ex 17.6)'), cases: [{ id: 'normal', name: T('ภาระตาม Ex 17.6', 'Ex 17.6 load') }, { id: 'half', name: T('ลดเหลือครึ่ง', 'Half load') }, { id: 'high', name: T('2 เท่า', 'Twice the load') }, { id: 'over', name: T('2.2 เท่า', '2.2 times') }] },
    { title: T('ระยะถาดที่ภาระ 1.5 เท่า', 'Plate spacing at 1.5 times the load'), cases: [{ id: 'sp50', name: T('ระยะ 0.5 m', '0.5 m spacing') }, { id: 'sp35', name: T('ระยะ 0.35 m', '0.35 m spacing') }] },
  ],
  solve, explain, explainPair, chart: whatIfChart,
  note: () => T('เส้นคือขอบเขตการทำงานของถาดล่าง จุดคือสถานการณ์ที่เลือก ไอและของเหลวเปลี่ยนไปพร้อมกันตามตัวคูณภาระ ส่วนสมบัติของไหลคงที่ตาม Ex 17.6 ตัวคูณภาระและระยะ 0.35 m เป็นค่าที่ผู้จัดทำเลือก ระดับของเหลวและฟองใน 3D เปลี่ยนตามค่าที่คำนวณ ใช้ Ac = π/4·Dc² เหมือนแท็บ Live · จุด weep ที่นี่ตรวจที่อัตราไอของสถานการณ์นั้นเอง ส่วนแท็บสมรรถนะตรวจที่ 70 % ของอัตรานั้น (turndown ของ Ex 17.6) ผลเรื่อง weep จึงต่างกันได้ เช่น ที่ภาระ Ex 17.6 แท็บสมรรถนะแสดง weep ที่จุด 70 %', 'The lines are the operating limits of the bottom tray and the points are the chosen cases. Vapour and liquid change together with the load multiplier; fluid properties stay at the Ex 17.6 values. The multipliers and the 0.35 m spacing are the author’s choices. Liquid and froth levels in 3D follow the computed values. Ac = π/4·Dc², as in the Live tab. Weeping is tested here at the vapour rate of the case itself, while the Performance tab tests it at 70 % of that rate (the Ex 17.6 turndown), so the two can differ: at the Ex 17.6 load the Performance tab shows weeping at its 70 % point.'),
  toPerf: id => { const c = CASES[id]; P.tab = 'live'; Object.assign(P, DEF, c); },
};

// ---------- proportions: measured on the drawn meshes against cited real sizes ----------
const IN = 0.0254, kis = p => T('Kister (1990), ' + p, 'Kister (1990), ' + p), QB = M.flows(E, 1).Lbot * E.base.M / E.base.rhoL / 3600;   // all the liquid from the bottom tray, m³/s (Kister p. 92: total liquid leaving the sump)
const proportions = [
  { id: 'dc', name: T('เส้นผ่านศูนย์กลางในของหอ', 'Column inside diameter'), unit: 'mm', real: 0.9144, tol: 0.005, measure: d => d('rings').x, ref: TS('Ex 17.6, p. 688 (914.4 mm, 36 in)') },
  { id: 'lt', name: T('ระยะถาด (เฉลี่ย 17 ถาด)', 'Plate spacing (mean of 17 trays)'), unit: 'mm', real: 0.5, tol: 0.005, measure: d => (d('weirs').y - HW) / (NT - 1), ref: TS('Ex 17.6, p. 687') },
  { id: 'ntH', name: T('ถาดล่างสุดถึงถาดบนสุด (16 ช่วง)', 'Bottom tray to top tray (16 spaces)'), unit: 'mm', real: 16 * 0.5, tol: 0.005, measure: d => d('decks').y - TP, ref: TS('Ex 17.6, pp. 686–687 (17 ถาดจริง ระยะ 0.5 m)') },
  { id: 'lw', name: T('ความยาวฝาย / เส้นผ่านศูนย์กลาง', 'Weir length / diameter'), range: [0.75, 0.77], measure: d => d('weirs').z / d('rings').x, ref: TS('Ex 17.6, p. 688 (0.76 จาก Fig. 17.39 ที่ Ad/Ac 12 %)') },
  { id: 'rbLow', name: T('ท้องท่อไอกลับจาก reboiler เหนือระดับของเหลว', 'Reboiler return: bottom of nozzle above the liquid level'), unit: 'mm', min: 12 * IN, measure: d => d('shell/reboilerReturn').min.y - d('liquid/sump').max.y, ref: kis('Sec. 4.1, p. 85 (อย่างน้อย 12 in)') },
  { id: 'rbTop', name: T('หลังท่อไอกลับถึงถาดล่าง', 'Reboiler return: top of nozzle to the bottom tray'), unit: 'mm', min: 12 * IN + 2 * RRB, measure: d => d('decks').min.y - d('shell/reboilerReturn').max.y, ref: kis('Sec. 4.1, p. 87 (อย่างน้อย 12 in บวกขนาดท่อ)') },
  { id: 'sump', name: T('เวลาที่ของเหลวค้างก้นหอ (นาที)', 'Liquid hold-up time in the sump (min)'), min: 1, measure: d => ((d('liquid/sump').max.y - d('shell/cyl').min.y) * Math.PI / 4 * d('rings').x ** 2 + Math.PI * d('rings').x ** 3 / 24) / QB / 60, ref: T('Kister (1990), Sec. 4.4, pp. 92–93 (อย่างน้อย 1 นาทีเพื่อให้ไอแยกตัว คิดจากอัตราของเหลวทั้งหมดที่ออกจากก้นหอ และปริมาตรเหนือหัวต่อทางออก) · ใช้ของเหลวใต้จุดป้อน 508.5 kmol/h ของ Ex 17.6 (p. 686) โดยสมมุติว่าของเหลวทั้งหมดออกทางท่อก้นหอท่อเดียว ถ้า reboiler เป็นแบบหมุนเวียน อัตราไหลจะมากกว่านี้และเวลาจะน้อยลง', 'Kister (1990), Sec. 4.4, pp. 92–93 (at least 1 minute for vapour disengagement, on the total liquid leaving the sump and the volume above the outlet nozzle) · uses the 508.5 kmol/h of liquid below the feed in Ex 17.6 (p. 686), assuming all of it leaves through the one bottom outlet; with a circulating reboiler the flow is larger and the time shorter') },
  { id: 'mh', name: T('ช่อง manhole', 'Manhole opening'), unit: 'mm', range: [16 * IN, 24 * IN], measure: d => d('shell/manhole0').y, ref: kis('Sec. 5.8, p. 137 (16–24 in)') },
  { id: 'top', name: T('ถาดบนสุดถึงแนวเชื่อมหัวบน (ช่อง manhole)', 'Top tray to the top tangent line (manhole space)'), unit: 'mm', min: 36 * IN, measure: d => d('shell/cyl').max.y - d('decks').max.y, ref: kis('Sec. 5.8, p. 138 (อย่างน้อย 36 in ที่ manhole ตามผู้ออกแบบรายหนึ่ง)') },
  { id: 'feed', name: T('ท้องท่อป้อนเหนือพื้นถาด', 'Feed pipe: bottom above the tray floor'), unit: 'mm', min: 8 * IN, measure: d => d('shell/feed').min.y - (d('decks').min.y + TP + NF * 0.5), ref: kis('Sec. 2.2, p. 33 (ของเหลว: อย่างน้อย 8 in)') },
];
proportions.forEach(q => { if (!q.ref.en || q.ref.en === q.ref.th) q.ref = { th: q.ref.th, en: q.ref.th.replace('อย่างน้อย 12 in บวกขนาดท่อ', 'at least 12 in plus the nozzle diameter').replace('อย่างน้อย 12 in', 'at least 12 in').replace('17 ถาดจริง ระยะ 0.5 m', '17 real trays at 0.5 m').replace('0.76 จาก Fig. 17.39 ที่ Ad/Ac 12 %', '0.76 from Fig. 17.39 at Ad/Ac 12 %').replace('อย่างน้อย 1 นาที; Table 4.1 ให้ 1–7 นาทีตามงาน', 'at least 1 minute; Table 4.1 gives 1–7 minutes by duty').replace('อัตราก้นหอ 411 kmol/h จาก Ex 17.6', 'bottoms 411 kmol/h from Ex 17.6').replace('อย่างน้อย 36 in ที่ manhole ตามผู้ออกแบบรายหนึ่ง', 'at least 36 in at a manhole, one designer’s recommendation').replace('ของเหลว: อย่างน้อย 8 in', 'liquid feeds: at least 8 in') }; });

// field-mode hook: drained column after step 1, cutaway on for the inside work
let cutBefore = null;
function onStep(api, i, st) {
  LIQ.drained = i >= 1;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
let liqOf = null;
const MHSIDE = [1, -1];   // side of the davit post: bottom manhole +x, top manhole -x
let MHBOT = null;
function onFrame(api) {
  if (MHBOT) MHBOT.position.x = -2 * api.parts.get('mhCovers').obj.position.x;   // each cover opens away from the ladder that leads to its platform: top to -x, bottom to +x
  if (LIQ.group) LIQ.group.visible = !LIQ.drained && api.S.explode < 0.03;
  if (api.S.mode === 'whatif' && api.S.view?.h) { if (liqOf !== api.S.view.h) setLiquid(liqOf = api.S.view.h); }   // each what-if view shows its own levels
  else if (liqOf) { liqOf = null; setLiquid(api.S.mode === 'perf' ? M.hydraulics(params()) : HYD0); }
}
function onClose() { setLiquid(HYD0); }

// ---------- about (student notes; every statement from a page read in full) ----------
const TRAY_COST = (D) => 130 + 440 * D ** 1.8;          // Towler & Sinnott (2022) Table 7.2, sieve trays, US$ per tray, Jan. 2010
const about = {
  sections: {
    what: [
      { t: T('หอกลั่น (distillation column) แยกสารโดยอาศัยความต่างของความสามารถในการระเหย ตำราระบุว่าการกลั่นน่าจะเป็นกระบวนการแยกที่ใช้กว้างขวางที่สุดในอุตสาหกรรมเคมีและอุตสาหกรรมที่เกี่ยวข้อง', 'A distillation column separates components by their difference in volatility. The textbook calls distillation probably the most widely used separation process in the chemical and allied industries.'), ref: TS('Sec. 17.1, p. 631') },
      { t: T('ในหอ ไอไหลขึ้นสวนทางกับของเหลวที่ไหลลง ไอที่ยอดหอควบแน่นแล้วส่วนหนึ่งป้อนกลับเข้าหอเป็น reflux ส่วนของเหลวที่ก้นหอระเหยบางส่วนใน reboiler แล้วกลับเข้าหอเป็นไอ', 'Vapour flows up against liquid flowing down. The overhead vapour is condensed and part of it is returned as reflux; part of the liquid at the base is vaporised in the reboiler and returned as vapour.'), ref: TS('Sec. 17.2, p. 632') },
      { t: T('ส่วนใต้จุดป้อนเรียกว่า stripping section ทำหน้าที่ไล่สารระเหยง่ายออกจากของเหลว ส่วนเหนือจุดป้อนเรียกว่า rectifying section ทำให้สารระเหยง่ายเข้มข้นขึ้น', 'The part below the feed is the stripping section, where the more volatile components are stripped from the liquid; the part above it is the rectifying section, where their concentration is raised.'), ref: TS('Sec. 17.2, p. 632') },
      { t: T('บนถาดแบบ cross-flow ของเหลวไหลข้ามถาดแล้วลงช่อง downcomer ไปยังถาดล่าง ส่วนไอไหลขึ้นผ่านถาด โดยมีฝายทางออกกักของเหลวไว้บนถาด', 'On a cross-flow plate the liquid flows across the plate and passes to the plate below through a downcomer, while the vapour flows up through the plate; an outlet weir keeps a pool of liquid on it.'), ref: TS('Sec. 17.12, p. 668') },
    ],
    principle: [
      { t: T('ถาดเจาะรู (sieve plate) เป็นถาดแบบ cross-flow ที่เรียบง่ายที่สุด ไอที่ไหลขึ้นผ่านรูเป็นตัวพยุงของเหลวไว้บนถาด และไม่มีซีลของเหลวที่แน่นอน', 'The sieve plate is the simplest cross-flow plate. The vapour rising through the holes is what holds the liquid on the plate; there is no positive liquid seal.'), ref: TS('Sec. 17.12, p. 668') },
      { t: T('ฝายทางออก (weir) กำหนดระดับของเหลวบนถาด เมื่อฝายสูง ประสิทธิภาพถาดจะดีขึ้น แต่ความดันลดของถาดก็สูงขึ้นด้วย', 'The outlet weir sets the depth of liquid on the plate. A higher weir improves plate efficiency but raises the plate pressure drop.'), ref: TS('Sec. 17.13.8, p. 680'), go: 'perf' },
      { t: T('ถาดทำงานได้ดีเฉพาะในช่วงอัตราไอและของเหลวที่จำกัด ขีดบนของอัตราไอคือ flooding ส่วนขีดล่างคือ weeping', 'A plate works well only inside a limited range of vapour and liquid rates: flooding sets the upper limit of vapour rate and weeping the lower one.'), ref: TS('Sec. 17.13, Fig. 17.33, p. 675'), go: 'whatif' },
      { t: T('ถาดที่ดีต้องให้ไอกับของเหลวสัมผัสกันดี มีของเหลวค้างบนถาดพอสำหรับการถ่ายโอนมวล (mass transfer) มีพื้นที่และระยะถาดพอให้ entrainment กับความดันลดอยู่ในเกณฑ์ และมีพื้นที่ downcomer พอให้ของเหลวไหลลงได้สะดวก', 'A good plate gives good vapour–liquid contact, holds enough liquid for mass transfer, has the area and spacing to keep entrainment and pressure drop acceptable, and has enough downcomer area for the liquid to flow down freely.'), ref: TS('Sec. 17.13, p. 674') },
    ],
    selection: [
      { t: T('เมื่อเทียบถาดแบบ bubble-cap, sieve และ valve เราดูปัจจัยหลัก คือ ราคา กำลังการผลิต ช่วงใช้งาน ประสิทธิภาพ และความดันลด', 'The main factors when comparing bubble-cap, sieve and valve plates are cost, capacity, operating range, efficiency and pressure drop.'), ref: TS('Sec. 17.12.1, p. 670') },
      { t: T('ถาด sieve ราคาถูกที่สุด อุดตันยากที่สุด และใช้ได้กับงานส่วนใหญ่ ส่วนถาด fixed valve ราคาใกล้เคียงกันแต่ turndown ดีกว่า จึงเป็นแบบที่เลือกบ่อยที่สุดในงานที่ไม่สกปรก', 'Sieve plates are the cheapest, the least prone to fouling and satisfactory for most duties. Fixed valve plates cost almost the same but turn down better, so they are the type most often chosen for non-fouling duties.'), ref: TS('Sec. 17.12.1, p. 671') },
      { t: T('หอแบบถาดออกแบบให้รับช่วงอัตราไหลของของเหลวและแก๊สได้กว้างกว่าหอ packing ดึง side stream ได้ง่ายกว่า และเมื่อของเหลวสกปรกหรือมีของแข็งก็ทำความสะอาดได้ง่ายกว่า', 'Plate columns can be designed for a wider range of liquid and gas rates than packed columns, side streams are easier to take off, and cleaning is easier when the liquid fouls or carries solids.'), ref: TS('Sec. 17.14, p. 694') },
      { t: T('เมื่อหอมีเส้นผ่านศูนย์กลางเล็ก ประมาณน้อยกว่า 0.6 m ควรพิจารณา packing เสมอ และควรพิจารณาด้วยสำหรับหอสุญญากาศ ระบบที่เกิดฟอง และของเหลวกัดกร่อน', 'Packing should always be considered for small columns, say under 0.6 m in diameter, and is worth considering for vacuum columns, foaming systems and corrosive liquids.'), ref: TS('Sec. 17.14, p. 694') },
    ],
    pros: [
      { t: T('ราคาถูกที่สุดในกลุ่มถาด อัตราส่วนราคาโดยประมาณสำหรับเหล็กกล้าคาร์บอนคือ bubble-cap : valve : fixed valve : sieve = 3.0 : 1.2 : 1.1 : 1.0', 'The cheapest of the plate types: for mild steel the cost ratios bubble-cap : valve : fixed valve : sieve are roughly 3.0 : 1.2 : 1.1 : 1.0.'), ref: TS('Sec. 17.12.1, p. 670') },
      { t: T('โดยทั่วไปความดันลดต่ำที่สุดในกลุ่มถาด รองลงมาคือ valve และสูงสุดคือ bubble-cap', 'In general the lowest pressure drop of the plate types, followed by valve plates, with bubble-caps the highest.'), ref: TS('Sec. 17.12.1, p. 671') },
      { t: T('อุดตันยากที่สุดในกลุ่มถาด และเมื่อของเหลวสกปรกให้ใช้รูขนาดใหญ่ขึ้น', 'The least prone to fouling of the plate types, and larger holes are recommended for fouling systems.'), ref: TS('Sec. 17.12.1, p. 671; Sec. 17.13.10, p. 681') },
      { t: T('กำลังการผลิตของถาดทั้งสามแบบต่างกันน้อย เรียงจากดีไปแย่ได้เป็น sieve, valve, bubble-cap', 'The three types differ little in capacity; ranked from best to worst they are sieve, valve, bubble-cap.'), ref: TS('Sec. 17.12.1, p. 671') },
    ],
    cons: [
      { t: T('เดินที่อัตราไอต่ำมากไม่ได้ เพราะถาด sieve อาศัยไอที่ไหลผ่านรูพยุงของเหลวไว้ เมื่ออัตราไอต่ำ ของเหลวจะรั่วลงรู (weep) และประสิทธิภาพถาดก็ลดลง', 'It cannot run at very low vapour rates, because a sieve plate relies on the vapour flow through the holes to hold the liquid; at low rates liquid weeps through the holes and plate efficiency falls.'), ref: TS('Sec. 17.12, p. 668; Sec. 17.12.1, p. 671'), go: 'whatif' },
      { t: T('ช่วงใช้งานแคบกว่าถาดแบบอื่น ถาด fixed valve มี turndown ดีกว่าเล็กน้อย และเมื่อ turndown ที่กำหนดทำไม่ได้ด้วยถาด sieve หรือ fixed valve ควรพิจารณาถาด valve แบบขยับได้', 'Its operating range is narrower than the other types: fixed valve plates turn down somewhat better, and moving valve plates should be considered when the specified turndown cannot be met otherwise.'), ref: TS('Sec. 17.12.1, p. 671') },
      { t: T('ของเหลวค้างในหอแบบถาดมากกว่าหอ packing อย่างชัดเจน ข้อนี้สำคัญเมื่อต้องจำกัดปริมาณของเหลวที่เป็นพิษหรือไวไฟ', 'A plate column holds appreciably more liquid than a packed one, which matters when the inventory of toxic or flammable liquid has to be kept small.'), ref: TS('Sec. 17.14, p. 694') },
      { t: T('หอเส้นผ่านศูนย์กลางเล็กติดตั้งถาดยากและแพง หอที่เล็กเกินกว่าคนจะเข้าไปประกอบได้ ประมาณน้อยกว่า 1.2 m ต้องใช้ถาดแบบซ้อนเป็นชุด (cartridge) หอที่วาดไว้ (0.914 m) ก็อยู่ในกลุ่มนี้ แต่โมเดลวาดถาดแบบแผ่นประกอบเพื่อแสดงงานถอดถาด', 'Plates are difficult and expensive to fit in small columns; where the column is too small for a worker to enter, say under 1.2 m, stacked (cartridge) plates are used. The column drawn (0.914 m) is in that group; the model shows sectional trays so that tray removal can be shown.'), ref: TS('Sec. 17.12.2, p. 672; Sec. 17.14, p. 694') },
    ],
    sizing: [
      { t: T('เส้นผ่านศูนย์กลางหอกำหนดจากอัตราไอเป็นหลัก เพราะความเร็วไอต้องต่ำกว่าค่าที่ทำให้ entrainment มากเกินหรือความดันลดสูงเกิน', 'The column diameter is fixed mainly by the vapour flow rate: the vapour velocity must stay below the value that gives excessive entrainment or a high pressure drop.'), ref: TS('Sec. 17.11, p. 667'), go: 'perf' },
      { t: T('ความสูงของหอขึ้นกับจำนวนถาดและระยะห่างถาด และต้องเผื่อระยะมากขึ้นที่ถาดป้อน จุดดึง side stream และ manway', 'The height of the column depends on the number of plates and the plate spacing, with a larger spacing where there are feed and side-stream arrangements and manways.'), ref: TS('Sec. 17.11, p. 667') },
      { t: T('ส่วนที่เป็นขนาดมาตรฐานคือหัวถัง เราจึงควรปัดเส้นผ่านศูนย์กลางที่คำนวณได้ขึ้นเป็นขนาดหัวถังมาตรฐาน เพื่อใช้หัวถังสำเร็จรูปได้ ขนาดมาตรฐานของอเมริกาเหนือเพิ่มทีละ 6 in (152.4 mm)', 'What comes in standard sizes is the head: the calculated diameter is rounded up to the next standard head size, so that the vessel can be closed with preformed heads; North American standard sizes come in 6-in (152.4-mm) steps.'), ref: TS('Sec. 17.11, p. 667') },
      { t: T('ถาด valve เป็นแบบเฉพาะของผู้ผลิตและออกแบบร่วมกับผู้ขาย ส่วนถาด sieve มีวิธีออกแบบที่ตีพิมพ์แล้ว เราจึงคำนวณเองได้ โดยให้มิติของถาดอยู่ในช่วงที่ทราบว่าทำงานได้ดี', 'Valve plates are proprietary and are designed with the vendor, while sieve plates have published design methods that can be worked by hand, keeping the plate dimensions inside the range known to perform well.'), ref: TS('Sec. 17.13, pp. 674–675') },
      { t: T('การออกแบบถาดเป็นการลองผิดลองถูก เราเริ่มจากผังถาดคร่าว ๆ ตรวจ flooding, weeping, ความดันลด และ downcomer backup แล้วปรับจนได้เส้นผ่านศูนย์กลางและระยะถาดที่เล็กที่สุดที่ยอมรับได้', 'Plate design is trial and error: start from a rough layout, check flooding, weeping, pressure drop and downcomer backup, and revise until the smallest acceptable diameter and spacing are found.'), ref: TS('Sec. 17.13.1, pp. 675–676') },
    ],
    cost: [
      { t: T('สำหรับการประมาณเบื้องต้น ตำราให้สมการราคาอุปกรณ์ Ce = a + b·Sⁿ ซึ่งเป็นราคาซื้ออุปกรณ์เหล็กกล้าคาร์บอน ฐาน U.S. Gulf Coast เดือนมกราคม 2010 (CEPCI 532.9) และใช้ได้เฉพาะในช่วง S ที่ระบุ', 'The textbook gives a correlation for preliminary estimates, Ce = a + b·Sⁿ: purchased cost of carbon steel equipment, U.S. Gulf Coast basis, January 2010 (CEPCI 532.9), valid only inside the stated range of S.'), ref: TS('Eq. 7.9, p. 252') },
      { t: T('สำหรับถาด sieve ตัวแปรขนาด S คือเส้นผ่านศูนย์กลางถาด 0.5 ถึง 5.0 m โดย a = 130, b = 440, n = 1.8 ผลที่ได้เป็นราคาต่อถาดเมื่อสั่งเป็นชุด 30 ถาด', 'For sieve trays the size parameter S is the tray diameter, 0.5 to 5.0 m, with a = 130, b = 440 and n = 1.8; it is the cost per tray, based on a stack of 30 trays.'), ref: TS('Table 7.2, p. 254; note 5, p. 255') },
      { t: T('หอที่วาดมีเส้นผ่านศูนย์กลาง 0.914 m สมการจึงให้ประมาณ 504 ดอลลาร์สหรัฐต่อถาด รวม 17 ถาดประมาณ 8,570 ดอลลาร์สหรัฐ (ราคาปี 2010 ไม่ได้ปรับเป็นปีปัจจุบัน) แต่หอนี้มี 17 ถาด ไม่ใช่ 30 ถาดตามฐานของสมการ ค่านี้จึงเป็นค่าประมาณหยาบ', 'The column drawn is 0.914 m in diameter: the correlation gives about US$504 per tray, about US$8,570 for 17 trays (2010 prices, not escalated). This column has 17 trays, not the 30 the correlation is based on, so treat it as a rough figure.'), ref: TS('Table 7.2, p. 254; note 5, p. 255') },
      { t: T('ราคานี้เป็นราคาเฉพาะถาด ส่วนตัวหอคิดราคาแยกเป็นถังความดันแนวตั้งจากมวลของเปลือกถัง (160 ถึง 250,000 kg, a = 11,600, b = 34, n = 0.85) ซึ่งยังไม่รวมหัวถัง หัวต่อ ขายึด และชิ้นส่วนภายใน', 'This is the trays only. The shell is costed separately as a vertical pressure vessel from its shell mass (160 to 250,000 kg; a = 11,600, b = 34, n = 0.85), which excludes heads, ports, brackets and internals.'), ref: TS('Table 7.2, p. 254; note 4, p. 255') },
      { t: T('ตำราไม่ได้ให้ความแม่นยำของสมการนี้โดยเฉพาะ แต่ระบุว่าการประมาณราคาโครงการระดับเบื้องต้น (Class 4) มีความแม่นยำโดยทั่วไป ±30 % นอกจากนี้ราคาถาดยังขึ้นกับวัสดุมาก เมื่อเทียบกับเหล็กกล้าคาร์บอน = 1 ถาด Type 304 มีราคาประมาณ 2.5 และ Type 316 ประมาณ 3.5', 'The book gives no accuracy for this correlation itself; it says a preliminary (Class 4) capital cost estimate is typically accurate to ±30 %. Tray cost also depends strongly on material: with carbon steel = 1, Type 304 trays are about 2.5 and Type 316 about 3.5.'), ref: T('Towler & Sinnott (2022), Sec. 7.3, p. 242; Kister (1990), Table 7.1, p. 192', 'Towler & Sinnott (2022), Sec. 7.3, p. 242; Kister (1990), Table 7.1, p. 192') },
    ],
    problems: [
      { t: T('จากกรณีศึกษาเกือบ 300 กรณี สาเหตุที่พบมากที่สุดของหอที่ทำงานผิดปกติคือ เครื่องมือวัดและระบบควบคุม (18 %) ชิ้นส่วนภายในหอ (17 %) และการเริ่มหรือหยุดเดินเครื่อง (16 %) มีเพียงหนึ่งในสิบสี่กรณีที่มาจากการออกแบบขั้นต้น ตารางนี้ช่วยชี้ว่าเราควรเริ่มมองที่ใด แต่ผู้เขียนตำราเตือนว่าอย่านำไปใช้กับหอใดหอหนึ่งโดยไม่พิจารณา เช่น ฟองเป็นสาเหตุที่พบน้อยในตาราง แต่พบบ่อยในหอดูดซึม amine', 'In close to 300 case histories the commonest causes of column trouble were instruments and control (18 %), internals (17 %) and start-up or shutdown (16 %); only one in fourteen came from primary design. The table shows where to look first, but its author warns against applying it blindly: foaming is rare in it yet common in amine absorbers.'), ref: KI('Table 1.1, p. 2; p. 3') },
      { t: T('Flooding: ประสิทธิภาพถาดลดลงฉับพลันและความดันลดเพิ่มขึ้น สาเหตุคือ entrainment มากเกินหรือของเหลวท่วมย้อนใน downcomer ค่าที่ใช้ออกแบบคือ 80 ถึง 85 % ของความเร็ว flooding', 'Flooding: plate efficiency drops sharply and pressure drop rises, caused by excessive entrainment or by liquid backing up in the downcomers. Design at 80 to 85 % of the flooding velocity.'), ref: TS('Sec. 17.13, p. 675; Sec. 17.13.3, p. 676'), go: 'faults' },
      { t: T('Weeping: ไอไม่พอจะพยุงระดับของเหลวบนถาด ขั้นตอนออกแบบจึงให้ตรวจอัตรา weeping ที่อัตราไหลต่ำสุด ถ้าไม่ผ่านก็กลับไปแก้ผังถาด เช่น ลดพื้นที่รู', 'Weeping: the vapour flow is too low to keep a liquid level on the plate. The design procedure checks weeping at the minimum rate and, if it fails, goes back to the plate layout, for example to cut the hole area.'), ref: TS('Sec. 17.13, p. 675; Sec. 17.13.1, p. 676; Ex 17.6, pp. 688–689'), go: 'whatif' },
      { t: T('Downcomer backup: ระดับของเหลวใน downcomer ต้องไม่สูงเกินไป และของเหลวต้องอยู่ใน downcomer อย่างน้อย 3 วินาทีเพื่อให้ไอแยกตัวออก ถ้าไม่ผ่านให้เพิ่มระยะถาดหรือแก้ผังถาด', 'Downcomer backup: the liquid level in the downcomer must not rise too high, and at least 3 seconds of residence time is recommended there for the vapour to disengage; otherwise increase the spacing or change the layout.'), ref: TS('Sec. 17.13.1, p. 676; Sec. 17.13.15, pp. 684–685'), go: 'faults' },
      { t: T('ถาดเสียหายตอนเริ่มหรือหยุดเดินเครื่อง: มีรายงานว่าการอัดความดันจากด้านบนของหอถาด valve ขณะมีของเหลวหมุนเวียนทำให้ถาดบน 12 ชั้นแอ่นลงและฝา manway หลวม วิธีแก้คืออัดความดันจากด้านล่าง', 'Tray damage at start-up or shutdown: one reported column with valve trays was pressured from the top while circulating liquid, which bowed the top 12 trays and loosened manway covers; the cure was to pressure it from the bottom.'), ref: KI('Sec. 11.2, p. 289'), go: 'faults' },
    ],
    range: [
      { t: T('ความเร็วไอปกติอยู่ที่ 70 ถึง 90 % ของความเร็วที่ทำให้ flooding และค่าที่ใช้ออกแบบคือ 80 ถึง 85 %', 'The vapour velocity is normally 70 to 90 % of the flooding velocity; 80 to 85 % is used for design.'), ref: TS('Sec. 17.13.3, p. 676'), go: 'whatif' },
      { t: T('เมื่อออกแบบดี ถาด sieve มีช่วงใช้งานโดยทั่วไป 50 ถึง 120 % ของกำลังการผลิตออกแบบ แต่นี่เป็นค่าทั่วไป ถาดของ Ex 17.6 ที่วาดไว้ออกแบบให้ลดได้ถึง 70 % และในแท็บลองสถานการณ์จะ weep ที่ครึ่งภาระ', 'With good design a sieve plate typically operates satisfactorily from 50 to 120 % of design capacity. That is a typical figure: the Ex 17.6 tray drawn here is designed for a turndown to 70 % and weeps at half load in What if.'), ref: TS('Sec. 17.12.1, p. 671; Ex 17.6, pp. 686, 688'), go: 'whatif' },
      { t: T('ระยะห่างถาดที่ใช้ทั่วไปคือ 0.15 ถึง 1 m สำหรับหอที่ใหญ่กว่า 1 m มักใช้ 0.3 ถึง 0.6 m และใช้ 0.5 m เป็นค่าเริ่มต้นได้', 'Plate spacings from 0.15 to 1 m are normally used; above 1 m in diameter 0.3 to 0.6 m is usual, and 0.5 m can be taken as a first estimate.'), ref: TS('Sec. 17.11, p. 667') },
      { t: T('ฝายสูง 40 ถึง 90 mm สำหรับหอที่ความดันสูงกว่าบรรยากาศ (แนะนำ 40 ถึง 50 mm) และ 6 ถึง 12 mm สำหรับหอสุญญากาศ', 'Weir heights are normally 40 to 90 mm for columns above atmospheric pressure (40 to 50 mm recommended) and 6 to 12 mm for vacuum operation.'), ref: TS('Sec. 17.13.8, p. 680') },
      { t: T('รูของถาดมีขนาด 2.5 ถึง 19 mm โดย 5 mm เป็นขนาดที่นิยมสำหรับงานที่ไม่สกปรก', 'Hole sizes run from 2.5 to 19 mm; 5 mm is the preferred size for non-fouling duties.'), ref: TS('Sec. 17.13.10, p. 681') },
    ],
    materials: [
      { t: T('เราเลือกวัสดุของถาดจากความเข้ากันได้กับสารเคมีและกับวัสดุของตัวหอ อัตราการกัดกร่อนที่คาดไว้ วิธีและความถี่ของการทำความสะอาด และราคาเริ่มต้นของวัสดุ', 'Tray material is chosen for its compatibility with the chemicals and with the column material, the expected corrosion rate, how and how often the trays are cleaned, and the initial cost of the material.'), ref: KI('Sec. 7.1, pp. 191–192') },
      { t: T('ราคาถาดสัมพัทธ์ตามวัสดุ: เหล็กกล้าคาร์บอน 1, Type 410 (โครเมียม 11–13 %) 2, Type 304 2.5, Type 316 3.5, Monel 4 ผู้เขียนตำราระบุว่าเป็นแนวทางคร่าว ๆ ที่ทำไว้นานแล้วจากถาด bubble-cap แต่ใกล้เคียงกับราคาถาด sieve ที่เขาพบ', 'Relative tray cost by material: carbon steel 1, Type 410 (11–13 % chrome) 2, Type 304 2.5, Type 316 3.5, Monel 4. The author calls these rough, decades-old guides based on bubble-cap trays that roughly match his experience with sieve trays.'), ref: KI('Table 7.1, p. 192') },
      { t: T('ความหนาขั้นต่ำของแผ่นถาดโดยทั่วไปคือ 14 gage (0.0747 in) สำหรับโลหะผสมทนการกัดกร่อน และ 10 gage (0.1345 in) สำหรับเหล็กกล้าคาร์บอน', 'Decks are usually at least 14 gage thick (0.0747 in) in corrosion-resistant alloy and at least 10 gage (0.1345 in) in carbon steel.'), ref: KI('Sec. 7.2, p. 192') },
      { t: T('ความหนาถาดที่ใช้ทั่วไปคือ 5 mm สำหรับเหล็กกล้าคาร์บอน และ 3 mm สำหรับสเตนเลส รูที่เจาะด้วยการปั๊มในเหล็กกล้าคาร์บอนมีขนาดได้ประมาณเท่าความหนา ส่วนสเตนเลสรูเล็กสุดประมาณสองเท่าของความหนา', 'Typical plate thicknesses are 5 mm for carbon steel and 3 mm for stainless steel. Holes about equal to the plate thickness can be punched in carbon steel; in stainless steel the smallest punched hole is about twice the thickness.'), ref: TS('Sec. 17.13.10, p. 681') },
    ],
    control: [
      { t: T('เป้าหมายหลักของการควบคุมหอกลั่นคือรักษาองค์ประกอบของผลิตภัณฑ์ยอดหอและก้นหอ โดยชดเชยการรบกวนจากสายป้อน ไอน้ำหรือยูทิลิตีร้อน สภาพน้ำหล่อเย็น และสภาพอากาศ', 'The main aim of column control is to hold the specified composition of the top and bottom products against disturbances in the feed, the steam or hot utility, the cooling conditions and the weather.'), ref: TS('Sec. 5.4.7, p. 206') },
      { t: T('ในกรณีปกติที่หน่วยต้นทางเป็นตัวกำหนดอัตราป้อน หอที่ให้ผลิตภัณฑ์ยอดหอเป็นของเหลวมีวาล์วควบคุม 5 ตัว จึงมี degrees of freedom 5 ค่า หนึ่งค่าใช้คุมความดันหอ ซึ่งมักคุมที่คอนเดนเซอร์ให้คงที่', 'In the usual case where the feed rate is set upstream, a column with a liquid distillate has five control valves and so five degrees of freedom. One sets the column pressure, usually through the condenser, and it is normally held constant.'), ref: TS('Sec. 5.4.7, Fig. 5.15, p. 207') },
      { t: T('อีกสองค่าใช้คุมปริมาณของเหลว คือระดับที่ก้นหอ (sump) และระดับใน reflux drum ส่วนสองค่าที่เหลือใช้ทำให้ได้การแยกที่ต้องการ', 'Two more hold the liquid inventories: the level in the column sump and the level in the reflux drum. The remaining two are used to get the required separation.'), ref: TS('Sec. 5.4.7, p. 207') },
      { t: T('ในสองค่าที่เหลือ ค่าหนึ่งคุมด้วย flow หรือ flow ratio controller อีกค่าหนึ่งมักคุมด้วยอุณหภูมิในหอเพื่อให้ได้องค์ประกอบที่ต้องการ ตอนออกแบบจึงควรเผื่อ thermowell ไว้หลายถาด เพื่อหาจุดควบคุมที่ดีที่สุดเมื่อหอเดินจริง', 'Of those two, one is set by a flow or flow-ratio controller and the other is usually set by a column temperature to give the wanted composition, so it is a good idea to allow for thermowells on several trays and find the best control point once the column is running.'), ref: TS('Sec. 5.4.7, p. 207') },
    ],
    hazards: [
      { t: T('ก่อนให้คนเข้าหอ ต้องตัดหอออกจากสายสารเคมีและสายยูทิลิตีทุกสายอย่างเด็ดขาด รวมทั้งน้ำ ไนโตรเจน และอากาศอัด การปิดวาล์วอย่างเดียวไม่พอ เพราะวาล์วอาจรั่วหรือมีคนเปิดโดยไม่ตั้งใจ จึงต้องใส่ blind หรือถอดท่อออก', 'Before anyone enters, the column must be positively isolated from every chemical and service line, including water, nitrogen and compressed air. Valves alone are not enough because they may leak or be opened by mistake: lines must be blinded or disconnected.'), ref: KI('Sec. 10.3, p. 259'), go: 'field' },
      { t: T('ก่อนเข้าต้องวัดบรรยากาศในหอให้มีออกซิเจน 19.5 ถึง 23.5 % สารติดไฟต่ำกว่า 10 % ของ LEL และสารพิษแต่ละชนิดต่ำกว่า TLV โดยเก็บตัวอย่างจากภายในหอ ไม่ใช่บริเวณใกล้ manhole และวัดซ้ำเป็นระยะ', 'Before entry the atmosphere inside must test at 19.5 to 23.5 % oxygen, under 10 % of the LEL for combustibles and under the TLV of each toxic chemical, sampled from inside the column rather than near the manhole, and re-tested at intervals.'), ref: KI('Sec. 10.3, p. 260'), go: 'field' },
      { t: T('วาล์วนิรภัย bursting disk และ vent หลัก ปกติควรอยู่ที่ยอดหอ (หรือในระบบ overhead) สำหรับหอที่ความดันสูงกว่าบรรยากาศ ส่วนอุปกรณ์ทำลายสุญญากาศปกติควรอยู่ที่ก้นหอ เพื่อไม่ให้ถาดเสียหาย', 'Relief valves, bursting disks and major vents should normally be at the top of a superatmospheric column (or in its overhead system), and the vacuum-breaking device normally at the bottom, to avoid damaging the trays.'), ref: KI('Sec. 11.2, p. 289') },
      { t: T('ของเหลวที่ค้างในหอแบบถาดมีมากกว่าหอ packing อย่างชัดเจน จึงต้องนำมาคิดเมื่อของเหลวเป็นพิษหรือไวไฟ', 'A plate column holds appreciably more liquid than a packed column, which has to be weighed when the liquid is toxic or flammable.'), ref: TS('Sec. 17.14, p. 694') },
    ],
    alternatives: [
      { t: T('ตารางด้านล่างเทียบถาด sieve กับถาดแบบอื่นและ packing ตามที่ตำราเขียนไว้ ช่องที่ตำราไม่ได้ให้ค่าเว้นเป็นขีด', 'The table below sets the sieve plate against the other plate types and packing as the textbook describes them; a dash means the textbook gives no value there.'), ref: TS('Sec. 17.12, pp. 669–671; Sec. 17.14, p. 694') },
      { t: T('ประสิทธิภาพ Murphree ของถาดทั้งสามแบบแทบไม่ต่างกันเมื่อเดินในช่วงอัตราไหลที่ออกแบบ จึงไม่ใช้ประสิทธิภาพเป็นตัวตัดสินระหว่างถาดสามแบบนี้', 'The Murphree efficiency of the three plate types is virtually the same over their design flow range, so efficiency does not decide between them.'), ref: TS('Sec. 17.12.1, p. 671') },
    ],
    misconceptions: [
      { t: T('"ปัญหาของหอกลั่นส่วนใหญ่มาจากการออกแบบถาดผิด" ไม่ตรงกับข้อมูล: ในกรณีศึกษาที่รวบรวมไว้ ผังถาดและ downcomer เป็นสาเหตุ 4 % และการออกแบบขั้นต้น 7 % ขณะที่เครื่องมือวัดและระบบควบคุมเป็น 18 % ชิ้นส่วนภายในที่มีปัญหา 17 % และการเริ่มหรือหยุดเดินเครื่อง 16 %', '"Most column trouble comes from a badly designed tray" does not fit the data: in the collected case histories tray and downcomer layout caused 4 % and primary design 7 %, against 18 % for instruments and control, 17 % for troublesome internals and 16 % for start-up or shutdown.'), ref: KI('Table 1.1, p. 2') },
      { t: T('"ลดอัตราการผลิตลงแล้วหอจะแยกได้ดีขึ้นเสมอ" ไม่จริงสำหรับถาด sieve เพราะเมื่ออัตราไอต่ำ ของเหลวจะรั่วลงรูและประสิทธิภาพถาดก็ลดลง', '"Cutting the throughput always improves the separation" is not true for a sieve plate: at low vapour rates liquid weeps through the holes and plate efficiency falls.'), ref: TS('Sec. 17.12, p. 668'), go: 'whatif' },
      { t: T('"ปิดวาล์วแล้วก็เข้าหอได้" ไม่ถูก: การตัดแยกด้วยวาล์วถือว่าไม่เพียงพอ ต้องใส่ blind หรือถอดท่อ และล็อกวาล์วที่ใช้ตัดแยก', '"Once the valves are shut the column can be entered" is wrong: isolation by valves is not satisfactory; lines are blinded or disconnected and the isolating valves locked shut.'), ref: KI('Sec. 10.3, p. 259'), go: 'field' },
      { t: T('ถ้าต้องเดินหอนี้ที่ครึ่งหนึ่งของกำลังการผลิตเป็นเวลานาน เราจะเปลี่ยนอะไรในผังถาด และจะเสียอะไรเมื่อกลับมาเดินเต็มกำลัง ลองดูกรณี "ลดเหลือครึ่ง" ในแท็บลองสถานการณ์', 'If this column had to run at half its capacity for a long time, what would you change in the tray layout, and what would that cost you back at full rate? Try the half-load case in What if.'), own: true, go: 'whatif' },
      { t: T('สมการราคาให้ราคาถาดปี 2010 ถ้าจะใช้ประมาณราคาวันนี้ เราต้องรู้อะไรเพิ่ม และความแม่นยำ ±30 % มีความหมายอย่างไรต่อการตัดสินใจเลือกระหว่างถาดสองแบบที่ราคาต่างกัน 10 %', 'The cost correlation gives 2010 prices. What more would you need to estimate today\'s price, and what does a ±30 % estimate mean for choosing between two tray types whose costs differ by 10 %?'), own: true },
    ],
  },
  cost: { x: [0.5, 5.0], xLabel: T('เส้นผ่านศูนย์กลางถาด (m)', 'Tray diameter (m)'), yLabel: T('US$ ต่อถาด (ม.ค. 2010)', 'US$ per tray (Jan. 2010)'), fn: TRAY_COST,
    formula: T('Ce = 130 + 440·D^1.8 (US$ ต่อถาด, D เป็น m, ใช้ได้เมื่อ 0.5 ≤ D ≤ 5.0)', 'Ce = 130 + 440·D^1.8 (US$ per tray, D in m, valid for 0.5 ≤ D ≤ 5.0)'),
    basis: T('ราคาซื้อถาด sieve เหล็กกล้าคาร์บอน ฐาน U.S. Gulf Coast ม.ค. 2010 (CEPCI 532.9) ต่อถาดเมื่อสั่งชุดละ 30 ถาด ไม่ได้ปรับเป็นราคาปัจจุบันและไม่ได้แปลงเป็นเงินบาท ไม่รวมตัวหอและค่าติดตั้ง', 'Purchased cost of carbon steel sieve trays, U.S. Gulf Coast basis, Jan. 2010 (CEPCI 532.9), per tray in a stack of 30. Not escalated to today and not converted to baht; shell and installation not included.'),
    ref: TS('Eq. 7.9, p. 252; Table 7.2, p. 254; notes 5 and 7, p. 255'), here: { S: E.Dc, label: T('หอที่วาด 0.914 m', 'Column drawn, 0.914 m') },
    check: [[0.5, 256.35681904967385], [1, 570], [2, 1662.1689914011786], [5, 8102.576300454651]] },
  alternatives: { head: [T('แบบ', 'Type'), T('ราคาสัมพัทธ์ (เหล็กกล้าคาร์บอน)', 'Relative cost (mild steel)'), T('ช่วงใช้งาน', 'Operating range'), T('ความดันลด', 'Pressure drop'), T('ใช้เมื่อ', 'Where used')],
    rows: [
      [T('Sieve (เครื่องนี้)', 'Sieve (this unit)'), T('1.0', '1.0'), T('โดยทั่วไป 50–120 % ของค่าออกแบบ เดินที่อัตราไอต่ำมากไม่ได้', 'Typically 50–120 % of design; cannot run at very low vapour rates'), T('ต่ำสุดในกลุ่มถาด', 'Lowest of the plates'), T('ถูกที่สุด อุดตันยากที่สุด ใช้ได้กับงานส่วนใหญ่', 'Cheapest, least prone to fouling, satisfactory for most duties')],
      [T('Fixed valve', 'Fixed valve'), T('1.1', '1.1'), T('turndown ดีกว่า sieve เล็กน้อย', 'Somewhat better turndown than sieve'), T('—', '—'), T('เลือกบ่อยที่สุดในงานที่ไม่สกปรก', 'Most often chosen for non-fouling duties')],
      [T('Valve (ขยับได้)', 'Valve (moving)'), T('1.2', '1.2'), T('ยืดหยุ่นกว่า sieve', 'More flexible than sieve'), T('อยู่ระหว่าง sieve กับ bubble-cap', 'Between sieve and bubble-cap'), T('เมื่อ turndown ที่กำหนดทำไม่ได้ด้วยแบบอื่น เป็นแบบเฉพาะของผู้ผลิต', 'When the specified turndown cannot be met otherwise; proprietary designs')],
      [T('Bubble-cap', 'Bubble-cap'), T('3.0', '3.0'), T('เดินที่อัตราไอต่ำมากได้ เพราะมีซีลของเหลว', 'Runs at very low vapour rates: it has a positive liquid seal'), T('สูงสุด', 'Highest'), T('แพงกว่า กัดกร่อนและอุดตันง่ายกว่า มักพบในหอรุ่นเก่า', 'Dearer and more prone to corrosion, fouling and plugging; mostly on older columns')],
      [T('Packing', 'Packing'), T('—', '—'), T('ไม่เหมาะกับอัตราของเหลวต่ำมาก', 'Not suitable for very low liquid rates'), T('ต่อขั้นสมดุลต่ำกว่าถาดได้', 'Can be lower per equilibrium stage than plates'), T('หอเล็กกว่าประมาณ 0.6 m สุญญากาศ ระบบเกิดฟอง ของเหลวกัดกร่อน', 'Columns under about 0.6 m, vacuum, foaming systems, corrosive liquids')],
    ], ref: TS('Sec. 17.12, pp. 669–671; Sec. 17.14, p. 694') },
};

export default {
  id: 'tray-column', kicker: T('Equipment3D · หอกลั่นแบบถาดเจาะรู', 'Equipment3D · Sieve-tray column'),
  title: T('Sieve-Tray Distillation Column', 'Sieve-Tray Distillation Column'),
  subtitle: T('โมเดลเชิงสอน: ขนาดถาดตาม Towler & Sinnott Ex 17.6 (Dc 914 mm, ระยะถาด 0.5 m, downcomer 12 %, รู 5 mm) · ครบ 17 ถาด · ชื่อชิ้นส่วนตาม Kister Fig. 7.1', 'Teaching composite: tray sizes from Towler & Sinnott Ex 17.6 (Dc 914 mm, 0.5 m spacing, 12 % downcomer, 5 mm holes) · all 17 trays · part names after Kister Fig. 7.1'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–12 และ 29 CFR 1910.146/.147 แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from the guidelines in Kister (1990) Sec. 10–12 and 29 CFR 1910.146/.147, which do not give a numbered sequence; always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.014, onStep, onFrame,
  lotoAt: [[-0.80, TL1 + HD + 0.62, 0.15, 'piping'], [-(R + 0.62), YRF + 0.30, 0.15, 'piping'], [0.15, YRB + 0.30, -(R + 0.75), 'piping'], [R + 0.62, 1.00, 0.15, 'piping'], [-(R + 0.30), 1.92, -0.2, 'utilities'], [(R + 0.62) * Math.cos(AZF) + 0.12, YFD + 0.30, -(R + 0.62) * Math.sin(-AZF) , 'piping']], lotoScale: 2.4,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb, whatIf, proportions, about,
  labels: ['shell', 'skirt', 'decks', 'downcomers', 'weirs', 'mhCovers', 'piping', 'blinds', 'platforms', 'ladders', 'manways', 'utilities'],
  viewDir: [0.75, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: tray sizes from Towler &amp; Sinnott Ex 17.6; all 17 real trays are drawn at 0.5 m with the bottom-plate layout (the book reduces the perforated area above the feed); bottom and top clearances, manholes and the feed height follow Kister (1990) Sec. 2, 4 and 5.8; platforms and ladders follow 29 CFR 1910.23 and 1910.27; the feed tray is the author’s placement; part names after Kister Fig. 7.1; wall thickness, nozzle sizes, skirt, valves and blinds are visual; the 3D model uses Ac = π/4·Dc² (0.656 m²), not the book’s 0.556 m² (see T27). Ex 17.6 specifies cartridge-type trays (p. 690); the model shows sectional trays on support rings with manways (Kister Fig. 7.1) so that the field work can be shown. A demister, support beams, insulation, the condenser, the reboiler and instruments are left out of this teaching model.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §5.4.7, pp. 206–207; §7.3, p. 242; Eq. 7.9, p. 252; Table 7.2, pp. 254–255; §17.1–17.2, pp. 631–632; §17.11–17.12, pp. 667–672; §17.14, p. 694; Ex 17.2, pp. 643–644; §17.13, pp. 676–685; Ex 17.6, pp. 686–690; Eqs 17.49–17.63; Figs 17.34 (p. 677), 17.36 (p. 679), 17.37 (p. 680), 17.42 (p. 684).',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 1.1, pp. 2–3; Sec. 2.2, p. 33; Sec. 4.1, pp. 85–87; Sec. 4.4, pp. 92–93; Sec. 5.8, pp. 137–138; Sec. 7.1–7.6, pp. 191–199; Sec. 10.3–10.5, pp. 258–265; Sec. 11.2–11.4, pp. 289–293; Sec. 11.8, p. 303; Sec. 12.6, p. 324; Sec. 12.9, p. 332.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.23(e) Railing and toeboard specifications, pp. 120–121. 29 CFR 1910.27 Fixed ladders, (b)(1), p. 126; (d)(1)–(3), pp. 128–131. 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(3)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(3)–(4), p. 493; (e)(1)–(3), p. 494. The railing and ladder paragraphs are those of the 1 July 2002 edition; OSHA issued a revised Subpart D (Walking-Working Surfaces) in the Federal Register of 18 Nov. 2016, which was not read for this model.',
  ],
};
