// Jacketed agitated reactor — Equipment3D item 9 (A1)
// Sizes from Towler & Sinnott (2022) Ex 19.15–19.16 (vessel 1.5 m, hemispherical base, flat flanged top; jacket 1 m high, 75 mm gap, spiral at 200 mm pitch;
// flat-blade disc turbine 0.6 m, baffled). Turbine and baffle proportions, seal, coupling, gearbox and mounting after Paul, Atiemo-Obeng & Kresta (2004).
// Piping, valves, frame, support collar and all heights not given by the example are the author's (visual).
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';
import { T, same, E, DEF, LIVE, LIVE0, DUTY, SP, DROP, f1 } from './shared.js';
import { CARD } from './cards.js';
import { makeSteps, faults, quiz } from './field.js';
import { about, whatIf, proportions, CASES } from './about.js';


// ---------- dimensions (m) ----------
const R = E.Dv / 2, TW = E.tw, RO = R + TW;             // ID 1.5 m, wall 10 mm (Ex 19.15–19.16)
const YT = 1.55, J0 = 1.60, J1 = J0 + E.Hj, YF = 2.95, YL = 2.74;  // tangent line, jacket 1 m high (Ex 19.15), flange face, liquid level (heights visual)
const RJ = RO + E.gap, TJ = 0.008;                                // 75 mm jacket gap (Ex 19.15); jacket wall visual
const YI = 1.62, D = E.Da, RS = 0.03;                             // turbine 0.6 m (Ex 19.16); height and shaft visual
const YB = YT - R;                                                // lowest inside point of the hemispherical base
const YN = YF + 0.06, YG = YN + 0.16;                             // lid top; mixer nozzle face
const YC1 = YG + 0.24, YS = YC1 + 0.10, YU = YS + 0.32, YP = YU + 0.14;   // cartridge top; lower and upper coupling faces; pedestal top
const XE = 1.75;                                       // line ends; spacing of the figure-8 blinds
const LN = {                                                      // pipe runs (visual): points, radius
  feed: { p: [[0.46, YN, -0.36], [0.46, 3.50, -0.36], [XE, 3.50, -0.36]], r: 0.032 },
  n2: { p: [[0.46, YN, 0.30], [0.46, 3.28, 0.30], [XE, 3.28, 0.30]], r: 0.022 },
  vent: { p: [[-0.24, YN, -0.56], [-0.24, 3.42, -0.56], [-XE, 3.42, -0.56]], r: 0.032 },
  out: { p: [[0, YB, 0], [0, 0.42, 0], [XE, 0.42, 0]], r: 0.04 },
  jin: { p: [[RJ, J0 + 0.10, 0], [XE, J0 + 0.10, 0]], r: 0.045 },
  jout: { p: [[RJ, J1 - 0.10, 0], [XE, J1 - 0.10, 0]], r: 0.045 },
};
const VALVES = [['feed', 1.42], ['n2', 1.42], ['out', 1.42], ['jin', 1.42], ['jout', 1.42]], BLINDS = [['feed', 0.86], ['n2', 0.86], ['out', 0.60], ['jin', 1.12], ['jout', 1.12]];
const end = k => LN[k].p[LN[k].p.length - 1];

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  MAT = {
    shell: m(0xb8c4cf, 0.55, 0.38), jacket: m(0x5b8db8, 0.35, 0.5), spiral: m(0xd99a2b, 0.45, 0.45), lid: m(0x9fb0bf, 0.55, 0.4), baffle: m(0x7f93a6, 0.55, 0.4), imp: m(0xdadfe4, 0.75, 0.28), shaft: m(0xaab4bd, 0.8, 0.28),
    pipe: m(0x9ca3af, 0.6, 0.45), cool: m(0x3b82c4, 0.35, 0.5), warm: m(0xc2703d, 0.35, 0.5), valve: m(0x2f5d8a, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), blind: m(0xe0a100, 0.5, 0.45), dark: m(0x22262b, 0.1, 0.9), steel: m(0x7b8794, 0.45, 0.55), bolt: m(0x4b5563, 0.7, 0.4),
    gear: m(0x2f6f62, 0.35, 0.5), motor: m(0x35518a, 0.35, 0.5), ped: m(0x64748b, 0.4, 0.55), coup: m(0xc4622d, 0.45, 0.45), house: m(0x8d9aa7, 0.6, 0.4), carbon: m(0x2b2f36, 0.2, 0.6), sic: m(0x3f7d5a, 0.25, 0.45), spring: m(0xd4b106, 0.6, 0.35), ball: m(0xf3f4f6, 0.85, 0.2), tab: m(0x0e7490, 0.3, 0.5),
    pot: m(0x9b6bb3, 0.35, 0.45), duct: m(0xf59e0b, 0.05, 0.85, { side: T3.DoubleSide }), fan: m(0x15803d, 0.3, 0.5), frame: m(0x4b5563, 0.35, 0.6), foul: m(0x7a4a24, 0.05, 0.95, { side: T3.DoubleSide }), crack: m(0xdc2626, 0.1, 0.6),
    liquid: m(0x7cc4d8, 0.0, 0.15, { transparent: true, opacity: 0.34, depthWrite: false }),
  };
  MAT.liquid.userData.noHatch = MAT.duct.userData.noHatch = MAT.foul.userData.noHatch = MAT.crack.userData.noHatch = true;
  Object.entries({ carbon: 0x111827, sic: 0x15803d, house: 0x64748b, spring: 0xb45309, ball: 0x9ca3af }).forEach(([k, c]) => { MAT[k].userData.capColor = c; });   // section colours that tell the seal parts apart
  return MAT;
}

// ---------- geometry helpers (y up) ----------
const revY = (T3, pts, seg = 72) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(Math.max(r, 1e-4), y)), seg);
function tube(T3, pts, r, seg = 16) {                              // straight pipe runs with ball corners, one geometry
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 10); s.translate(...pts[i]); gs.push(s); }
  }
  return mergeGeometries(gs);
}
const discX = (T3, r, t, p, seg = 28) => { const g = new T3.CylinderGeometry(r, r, t, seg); g.rotateZ(Math.PI / 2); g.translate(...p); return g; };
const boxG = (T3, sx, sy, sz, p, ry = 0) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); if (ry) g.rotateY(ry); return g; };
function boltsY(T3, r, n, rb, y0, y1, c = [0, 0]) { return mergeGeometries(Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return cylY(T3, rb, y0, y1, 6).translate(c[0] + r * Math.cos(a), 0, c[1] + r * Math.sin(a)); })); }
// spiral baffle: closed strip of rectangular section, wound up the annulus from J0 to J1
function helix(T3, r0, r1, t, turns, seg, k0) {                    // turn number k0 of the spiral
  const pos = [], idx = [], n = turns * seg;
  for (let i = k0 * seg; i <= (k0 + 1) * seg; i++) { const a = i / seg * Math.PI * 2, y = J0 + t / 2 + (E.Hj - t) * i / n, c = Math.cos(a), s = -Math.sin(a);
    [[r0, -t / 2], [r1, -t / 2], [r1, t / 2], [r0, t / 2]].forEach(([r, h]) => pos.push(r * c, y + h, r * s)); }
  for (let i = 0; i < seg; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  idx.push(0, 2, 1, 0, 3, 2); const e = seg * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
// figure-8 blind on a line running along x; the open ring is in the line, the blank above it
function spectacle(T3, p, rr, sp) {
  return mergeGeometries([discX(T3, rr + 0.028, 0.016, p), discX(T3, rr + 0.028, 0.016, [p[0], p[1] + sp, p[2]]), boxG(T3, 0.016, Math.max(0.01, sp - 2 * rr - 0.05), 0.03, [p[0], p[1] + sp / 2, p[2]])]);
}

// ---------- parts (texts in cards.js) ----------
const nm = (o, name) => { o.name = name; return o; };
const parts = [
  { id: 'shell', tag: '', name: T('ถังและก้นครึ่งทรงกลม (Vessel, hemispherical base)', 'Vessel with hemispherical base'), explode: [0, 0, 0],
    build(T3) { const M_ = mats(T3), o = [], i = [], n = 20;
      for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + k / n * Math.PI / 2; o.push([RO * Math.cos(a), YT + RO * Math.sin(a)]); i.push([R * Math.cos(a), YT + R * Math.sin(a)]); }
      const body = revY(T3, [...o, [RO, YF], [R, YF], ...i.reverse(), o[0]]);
      LIVE.foulJ = at(T3, ringY(T3, RO, RO + 0.012, J0, J1), M_.foul); LIVE.foulV = at(T3, ringY(T3, R - 0.012, R, J0, J1), M_.foul);
      LIVE.crack = at(T3, mergeGeometries(Array.from({ length: 34 }, (_, k) => { const a = k / 34 * Math.PI * 2, w = 0.05 + 0.06 * ((k * 7) % 5) / 5; return boxG(T3, 0.012, 0.010, w, [R - 0.004, J1 - 0.02 + 0.03 * ((k * 3) % 4) / 3, 0], a); })), M_.crack);
      LIVE.foulJ.visible = LIVE.foulV.visible = LIVE.crack.visible = false;
      nm(LIVE.foulV, 'inner'); return group(T3, nm(at(T3, body, M_.shell), 'body'), at(T3, ringY(T3, RO, 0.88, YF - 0.05, YF), M_.shell), LIVE.foulJ, LIVE.foulV, LIVE.crack); } },
  { id: 'lid', tag: '', name: T('ฝาบนแบบแบน (Flat flanged top)', 'Flat flanged top'), explode: [0, 0, 0],
    build(T3) { const M_ = mats(T3), MW = [-0.50, 0];
      const g = [ringY(T3, 0.13, 0.27, YF, YN), ringY(T3, 0.70, 0.88, YF, YN), ringY(T3, 0.13, 0.145, YN, YG), ringY(T3, 0.13, 0.20, YG - 0.025, YG)];
      const sh = new T3.Shape(); sh.absarc(0, 0, 0.72, 0, Math.PI * 2); const h1 = new T3.Path(); h1.absarc(0, 0, 0.25, 0, Math.PI * 2, true); const h2 = new T3.Path(); h2.absarc(MW[0], 0, 0.20, 0, Math.PI * 2, true); sh.holes.push(h2);
      const h3 = new T3.Path(); h3.absarc(0, 0, 0.26, 0, Math.PI * 2, true); sh.holes.push(h3); const HH = [0.08, -0.50], h4 = new T3.Path(); h4.absarc(HH[0], HH[1], 0.065, 0, Math.PI * 2, true); sh.holes.push(h4);
      const pl = new T3.ExtrudeGeometry(sh, { depth: YN - YF, bevelEnabled: false, curveSegments: 40 }); pl.rotateX(Math.PI / 2); pl.translate(0, YN, 0); pl.deleteAttribute('uv'); g.forEach(x => x.deleteAttribute('uv'));
      const mw = ringY(T3, 0.20, 0.215, YN, YN + 0.09).translate(MW[0], 0, 0), mf = ringY(T3, 0.20, 0.235, YN + 0.07, YN + 0.09).translate(MW[0], 0, 0);
      const gus = [45, 135, 225, 315].map(a => boxG(T3, 0.10, 0.09, 0.012, [0.19, YN + 0.045, 0], a * Math.PI / 180));
      const hn = ringY(T3, 0.065, 0.073, YN, YN + 0.09).translate(HH[0], 0, HH[1]), hf = ringY(T3, 0.065, 0.10, YN + 0.075, YN + 0.09).translate(HH[0], 0, HH[1]);          // hand-hole for the air duct
      const parts_ = [...g.map(x => x.toNonIndexed()), pl, ...[mw, mf, hn, hf, ...gus].map(x => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; })];
      const duct = group(T3, at(T3, tube(T3, [[-1.55, 0.38, -1.30], [-1.55, 3.75, -1.30], [HH[0], 3.75, HH[1]], [HH[0], 1.22, HH[1]]], 0.055), M_.duct), at(T3, mergeGeometries([boxG(T3, 0.30, 0.30, 0.30, [-1.55, 0.23, -1.30])]), M_.fan), at(T3, cylY(T3, 0.11, -0.17, -0.15, 24).rotateZ(Math.PI / 2).translate(-1.55, 0.23, -1.30), M_.dark));
      LIVE.handCover = group(T3, at(T3, cylY(T3, 0.10, YN + 0.092, YN + 0.108, 32).translate(HH[0], 0, HH[1]), M_.lid), at(T3, boltsY(T3, 0.086, 8, 0.006, YN + 0.068, YN + 0.118, HH), M_.bolt));
      LIVE.duct = duct; duct.visible = false; LIVE.lidCover = at(T3, ringY(T3, RS + 0.004, 0.158, YG + 0.001, YG + 0.012), M_.blind); LIVE.lidCover.visible = false;
      return group(T3, at(T3, mergeGeometries(parts_), M_.lid), at(T3, boltsY(T3, 0.82, 28, 0.014, YF - 0.075, YN + 0.025), M_.bolt), duct, LIVE.lidCover, LIVE.handCover); } },
  { id: 'jacket', tag: '', name: T('แจ็กเก็ต (Jacket)', 'Jacket'), explode: [-2.15, 0, 0],
    build(T3) { return group(T3, nm(at(T3, ringY(T3, RJ, RJ + TJ, J0, J1), mats(T3).jacket), 'wall'), at(T3, mergeGeometries([ringY(T3, RO, RJ + TJ, J0 - 0.014, J0), ringY(T3, RO, RJ + TJ, J1, J1 + 0.014)]), mats(T3).jacket)); } },
  { id: 'spiral', tag: '', name: T('แผ่นเกลียวในแจ็กเก็ต (Spiral baffle)', 'Spiral baffle'), explode: [-4.15, 0, 0],
    build(T3) { return group(T3, ...[0, 1, 2, 3, 4].map(k => nm(at(T3, helix(T3, RO + 0.002, RJ - 0.002, 0.012, E.Hj / E.pitch, 72, k), mats(T3).spiral), 't' + (k + 1)))); } },
  { id: 'jlines', tag: '', name: T('ท่อน้ำเย็นเข้าและออกแจ็กเก็ต', 'Jacket water lines'), noCut: true, explode: [0, 0, 0],
    build(T3) { const M_ = mats(T3), s = (y, d) => tube(T3, [[-RJ, y, 0], [-RJ - 0.16, y, 0], [-RJ - 0.16, y + d, 0]], 0.014, 10), v = (y, d) => boxG(T3, 0.05, 0.06, 0.05, [-RJ - 0.16, y + d * 0.55, 0]);
      const fl = k => { const y = LN[k].p[0][1]; return [discX(T3, 0.085, 0.02, [1.02, y, 0]), discX(T3, 0.085, 0.02, [1.02 + 0.2, y, 0]), discX(T3, 0.085, 0.02, [XE, y, 0])]; };
      return group(T3, at(T3, mergeGeometries([tube(T3, LN.jin.p, LN.jin.r), ...fl('jin')]), M_.cool), at(T3, mergeGeometries([tube(T3, LN.jout.p, LN.jout.r), ...fl('jout')]), M_.warm),
        at(T3, mergeGeometries([s(J0 + 0.03, -0.16), s(J1 - 0.03, 0.16)]), M_.pipe), at(T3, mergeGeometries([v(J0 + 0.03, -0.16), v(J1 - 0.03, 0.16)]), M_.valve)); } },
  { id: 'impeller', tag: '', name: T('ใบพัดจานหกใบ (Disc turbine, Rushton)', 'Disc turbine (Rushton)'), noCut: true, explode: [4.15, 0, 0],
    build(T3) { const M_ = mats(T3), g = group(T3, nm(at(T3, cylY(T3, 0.35 * D, YI - 0.005, YI + 0.005, 60), M_.imp), 'disc'), nm(at(T3, boxG(T3, D / 4, D / 5, 0.010, [D / 2 - D / 8, YI, 0]), M_.imp), 'b1'), at(T3, mergeGeometries([1, 2, 3, 4, 5].map(k => boxG(T3, D / 4, D / 5, 0.010, [D / 2 - D / 8, YI, 0], k * Math.PI / 3))), M_.imp), at(T3, ringY(T3, RS + 0.001, 0.058, YI - 0.06, YI + 0.07), M_.shaft), at(T3, boxG(T3, 0.03, 0.022, 0.022, [0.062, YI + 0.045, 0]), M_.bolt));
      LIVE.rot.push(g); return g; } },
  { id: 'shaft', tag: '', name: T('เพลากวนแบบแขวน (Overhung shaft)', 'Overhung agitator shaft'), noCut: true, explode: [4.15, 0, 0],
    build(T3) { const M_ = mats(T3), g = group(T3, at(T3, mergeGeometries([cylY(T3, RS, YI - 0.08, YS, 32), boxG(T3, 0.012, 0.08, 0.012, [RS, YS - 0.06, 0])]), M_.shaft)); LIVE.rot.push(g); return g; } },
  { id: 'support', tag: '', name: T('ปลอกคอและบ่ารับเพลา (Shaft support collar)', 'Shaft support collar and seat'), noCut: true, explode: [0, 0, 0],
    build(T3) { const M_ = mats(T3), y = YN + 0.05, c = group(T3, at(T3, ringY(T3, RS, 0.085, y + 0.032, y + 0.062), M_.coup)); LIVE.collar = c; LIVE.rot.push(c); return group(T3, at(T3, ringY(T3, 0.05, 0.131, y, y + 0.02), M_.steel), c); } },
  { id: 'baffles', tag: '', name: T('แผ่นกั้นในถัง (Wall baffles)', 'Wall baffles'), explode: [2.75, 0, 0],
    build(T3) { const w = E.Dv / 10, gp = 0.015 * E.Dv, y0 = 1.62, y1 = 2.86, g = [], q = [];
      [45, 135, 225, 315].forEach(d => { const a = d * Math.PI / 180; q.push(boxG(T3, w, y1 - y0, 0.012, [R - gp - w / 2, (y0 + y1) / 2, 0], a)); [1.75, 2.75].forEach(y => g.push(boxG(T3, gp + 0.03, 0.04, 0.024, [R - gp / 2 - 0.013, y, 0], a))); });
      return group(T3, nm(at(T3, q[0], mats(T3).baffle), 'b1'), at(T3, mergeGeometries([...q.slice(1), ...g]), mats(T3).baffle)); } },
  { id: 'liquid', tag: '', name: T('สารในถัง (Contents)', 'Contents'), noShadow: true, explode: [0, 0, 0],
    build(T3) { const n = 20, i = []; for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + k / n * Math.PI / 2; i.push([(R - 0.004) * Math.cos(a), YT + (R - 0.004) * Math.sin(a)]); }
      LIVE.liquid = at(T3, revY(T3, [...i, [R - 0.004, YL], [0, YL]], 56), mats(T3).liquid); LIVE.liquid.renderOrder = 2; return LIVE.liquid; } },
  { id: 'seal', tag: '', name: T('ซีลเชิงกลคู่แบบ cartridge (Double mechanical seal)', 'Double mechanical seal, cartridge'), explode: [0, 0.10, 0.75],
    build(T3) { const M_ = mats(T3), y = YG, r0 = RS + 0.001, r1 = RS + 0.008;
      const house = revY(T3, [[0.062, y], [0.16, y], [0.16, y + 0.022], [0.112, y + 0.022], [0.112, y + 0.196], [0.055, y + 0.196], [0.055, y + 0.180], [0.094, y + 0.180], [0.094, y + 0.018], [0.062, y + 0.018], [0.062, y]].reverse(), 56);
      const st = [ringY(T3, 0.050, 0.093, y + 0.020, y + 0.036), ringY(T3, 0.050, 0.093, y + 0.160, y + 0.176)], ro = [ringY(T3, r1, 0.074, y + 0.037, y + 0.055), ringY(T3, r1, 0.074, y + 0.141, y + 0.159)];
      const sp = [y + 0.056, y + 0.121].flatMap(yy => Array.from({ length: 8 }, (_, k) => cylY(T3, 0.006, yy, yy + 0.020, 8).translate(0.058 * Math.cos(k * Math.PI / 4 + 0.2), 0, 0.058 * Math.sin(k * Math.PI / 4 + 0.2))));
      const hold = ringY(T3, r1, 0.076, y + 0.0765, y + 0.082), hold2 = ringY(T3, r1, 0.076, y + 0.114, y + 0.1205);
      const race = ringY(T3, 0.084, 0.0935, y + 0.086, y + 0.110), race2 = ringY(T3, r1, 0.056, y + 0.086, y + 0.110), balls = Array.from({ length: 14 }, (_, k) => new T3.SphereGeometry(0.0125, 12, 8).translate(0.070 * Math.cos(k * Math.PI / 7), y + 0.098, 0.070 * Math.sin(k * Math.PI / 7)));
      const sleeve = mergeGeometries([ringY(T3, r0, r1, y - 0.004, y + 0.236), ringY(T3, r1, 0.052, y + 0.206, y + 0.234), hold, hold2]);
      return group(T3, at(T3, house, M_.house), at(T3, mergeGeometries(st), M_.sic), at(T3, mergeGeometries(ro), M_.carbon), at(T3, mergeGeometries(sp), M_.spring), at(T3, mergeGeometries([race, race2]), M_.steel), at(T3, mergeGeometries(balls), M_.ball), at(T3, sleeve, M_.shaft), at(T3, boltsY(T3, 0.142, 8, 0.009, y + 0.018, y + 0.034), M_.bolt)); } },
  { id: 'tabs', tag: '', name: T('แผ่นตั้งศูนย์ของซีล (Centring tabs)', 'Seal centring tabs'), noCut: true, explode: [0.50, 0, 0.35],
    build(T3) { return at(T3, mergeGeometries([0, 1, 2].flatMap(k => { const a = k * Math.PI * 2 / 3 + 0.5; return [boxG(T3, 0.075, 0.010, 0.026, [0.080, 0, 0], a), cylY(T3, 0.008, 0.005, 0.016, 12).translate(0.105 * Math.cos(a), 0, -0.105 * Math.sin(a))]; })), mats(T3).tab, [0.30, 3.66, 0]); } },
  { id: 'barrier', tag: '', name: T('ถังของไหลกั้น (Barrier fluid pot)', 'Barrier fluid pot'), noCut: true, explode: [-0.55, 0.32, 0],
    build(T3) { const M_ = mats(T3), x = -0.36, z = -0.16, y = 3.62; LIVE.potLevel = at(T3, new T3.BoxGeometry(0.022, 0.18, 0.012).translate(0, 0.09, 0), M_.spring, [x, y + 0.05, z + 0.062]);
      return group(T3, at(T3, mergeGeometries([cylY(T3, 0.06, y, y + 0.28, 28), cylY(T3, 0.068, y - 0.012, y, 28), cylY(T3, 0.068, y + 0.28, y + 0.292, 28)]).translate(x, 0, z), M_.pot), at(T3, boxG(T3, 0.034, 0.20, 0.010, [x, y + 0.14, z + 0.058]), M_.dark), LIVE.potLevel,
        at(T3, mergeGeometries([tube(T3, [[x, y, z], [x, YG + 0.05, z], [-0.10, YG + 0.05, -0.05]], 0.009, 10), tube(T3, [[x + 0.06, y + 0.22, z], [-0.21, y + 0.22, z], [-0.21, YG + 0.15, z], [-0.10, YG + 0.15, -0.05]], 0.009, 10)]), M_.pipe), at(T3, boxG(T3, 0.18, 0.02, 0.03, [-0.24, y + 0.02, z]), M_.ped)); } },
  { id: 'coupling', tag: '', name: T('ข้อต่อแบบมีท่อนคั่น (Spacer coupling)', 'Spacer coupling'), noCut: true, explode: [0.62, 0.40, 0.55],
    build(T3) { const M_ = mats(T3), g = group(T3, at(T3, mergeGeometries([ringY(T3, RS + 0.001, 0.052, YS - 0.075, YS - 0.018), ringY(T3, RS + 0.001, 0.098, YS - 0.018, YS), cylY(T3, 0.098, YS + 0.001, YS + 0.018, 40), cylY(T3, 0.042, YS + 0.018, YU - 0.018, 32), cylY(T3, 0.098, YU - 0.018, YU - 0.001, 40)]), M_.coup), at(T3, mergeGeometries([boltsY(T3, 0.078, 6, 0.008, YS - 0.030, YS + 0.030), boltsY(T3, 0.078, 6, 0.008, YU - 0.030, YU + 0.030)]), M_.bolt)); LIVE.rot.push(g); return g; } },
  { id: 'pedestal', tag: '', name: T('แท่นรับชุดขับ (Drive pedestal)', 'Drive pedestal'), noCut: true, explode: [0, 0.32, 0],
    build(T3) { return at(T3, mergeGeometries([ringY(T3, 0.164, 0.20, YG, YG + 0.022), ringY(T3, 0.05, 0.21, YP - 0.025, YP), boxG(T3, 0.022, YP - YG - 0.04, 0.10, [0.182, (YG + YP) / 2, 0]), boxG(T3, 0.022, YP - YG - 0.04, 0.10, [-0.182, (YG + YP) / 2, 0]), boxG(T3, 0.10, YP - YG - 0.04, 0.022, [0, (YG + YP) / 2, -0.182]), boxG(T3, 0.10, 0.010, 0.05, [0.215, 3.648, 0]), cylY(T3, 0.135, 3.643, 3.654, 36).translate(0.30, 0, 0)]), mats(T3).ped); } },
  { id: 'gearbox', tag: '', name: T('ชุดเกียร์ทดรอบ (Gear reducer)', 'Gear reducer'), noCut: true, explode: [0, 0.34, 0],
    build(T3) { const M_ = mats(T3), up = group(T3, at(T3, mergeGeometries([ringY(T3, 0.02, 0.098, YU, YU + 0.018), cylY(T3, 0.05, YU + 0.018, YU + 0.07, 32), cylY(T3, 0.034, YU + 0.07, YP + 0.03, 24)]), M_.shaft)); LIVE.rot.push(up);
      return group(T3, at(T3, mergeGeometries([boxG(T3, 0.44, 0.30, 0.34, [0.03, YP + 0.17, 0]), boxG(T3, 0.50, 0.025, 0.40, [0.03, YP + 0.0125, 0]), boxG(T3, 0.50, 0.02, 0.40, [0.03, YP + 0.19, 0]), cylY(T3, 0.14, YP + 0.32, YP + 0.35, 36).translate(0.10, 0, 0)]), M_.gear), at(T3, boltsY(T3, 0.185, 8, 0.010, YP - 0.04, YP + 0.045), M_.bolt), up); } },
  { id: 'motor', tag: '', name: T('มอเตอร์ (Motor)', 'Motor'), noCut: true, explode: [0, 0.36, 0],
    build(T3) { const M_ = mats(T3), y = YP + 0.35, x = 0.10; return group(T3, at(T3, mergeGeometries([cylY(T3, 0.115, y, y + 0.34, 36).translate(x, 0, 0), ...Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2; return boxG(T3, 0.022, 0.28, 0.006, [0.12, y + 0.17, 0], a).translate(x, 0, 0); }), cylY(T3, 0.13, y + 0.34, y + 0.42, 36).translate(x, 0, 0), boxG(T3, 0.10, 0.12, 0.10, [x + 0.16, y + 0.16, 0])]), M_.motor), at(T3, cylY(T3, 0.10, y + 0.42, y + 0.424, 28).translate(x, 0, 0), M_.dark)); } },
  { id: 'manway', tag: '', name: T('ฝา manway', 'Manway cover'), noCut: true, explode: [-0.25, 0.42, 0.3],
    build(T3) { const M_ = mats(T3), y = YN + 0.09, c = [-0.50, 0]; return group(T3, at(T3, mergeGeometries([cylY(T3, 0.235, y + 0.002, y + 0.024, 44).translate(c[0], 0, 0), boxG(T3, 0.14, 0.014, 0.014, [c[0], y + 0.06, 0]), boxG(T3, 0.014, 0.05, 0.014, [c[0] - 0.063, y + 0.04, 0]), boxG(T3, 0.014, 0.05, 0.014, [c[0] + 0.063, y + 0.04, 0])]), M_.lid), at(T3, boltsY(T3, 0.218, 16, 0.009, y - 0.03, y + 0.040, c), M_.bolt)); } },
  { id: 'nozzles', tag: '', name: T('ท่อป้อน ไนโตรเจน และท่อระบาย', 'Feed, nitrogen and vent lines'), noCut: true, explode: [0, 0, 0],
    build(T3) { const M_ = mats(T3), v = LN.vent, X = [-0.62, -1.12]; const fl = (k, xs) => xs.map(x => discX(T3, LN[k].r + 0.034, 0.016, [x, end(k)[1], end(k)[2]]));
      const neck = k => cylY(T3, LN[k].r + 0.034, YN, YN + 0.02, 24).translate(LN[k].p[0][0], 0, LN[k].p[0][2]);
      LIVE.cap = at(T3, discX(T3, 0.066, 0.02, [X[1] - 0.026, 3.42, -0.56]), M_.blind); LIVE.cap.visible = false;
      return group(T3, at(T3, mergeGeometries([tube(T3, LN.feed.p, LN.feed.r), tube(T3, LN.n2.p, LN.n2.r), tube(T3, [v.p[0], v.p[1], [X[0], 3.42, -0.56]], v.r), tube(T3, [[X[1], 3.42, -0.56], v.p[2]], v.r), ...fl('feed', [0.76, 0.96, XE]), ...fl('n2', [0.76, 0.96, XE]), ...fl('vent', [X[0], X[1], -XE]), neck('feed'), neck('n2'), neck('vent')]), M_.pipe), LIVE.cap); } },
  { id: 'spool', tag: '', name: T('ท่อท่อนถอดได้ของสายระบาย (Vent spool)', 'Removable vent spool'), noCut: true, explode: [0, 0.35, 0],
    build(T3) { const p = x => [x, 3.42, -0.56]; return at(T3, mergeGeometries([tube(T3, [p(-0.64), p(-1.10)], 0.034), discX(T3, 0.066, 0.016, p(-0.637)), discX(T3, 0.066, 0.016, p(-1.103))]), mats(T3).warm); } },
  { id: 'outlet', tag: '', name: T('ท่อออกก้นถัง (Bottom outlet)', 'Bottom outlet'), noCut: true, explode: [0, 0, 0],
    build(T3) { const L_ = LN.out; return at(T3, mergeGeometries([tube(T3, L_.p, L_.r), cylY(T3, 0.075, 0.68, 0.70, 28), ...[0.50, 0.70, XE].map(x => discX(T3, 0.075, 0.018, [x, 0.42, 0]))]), mats(T3).pipe); } },
  { id: 'valves', tag: '', name: T('วาล์วตัดแยก (Isolation valves)', 'Isolation valves'), noCut: true, explode: [0, 0, 0],
    build(T3) { const M_ = mats(T3), b = [], w = []; [...VALVES, ['vent', -1.42]].forEach(([k, x]) => { const [, y, z] = end(k), r = LN[k].r; b.push(discX(T3, r * 1.75, 0.13, [x, y, z]), cylY(T3, r * 0.45, y, y + r * 1.6 + 0.09, 12).translate(x, 0, z)); const t = new T3.TorusGeometry(r * 1.5 + 0.02, 0.009, 8, 24); t.rotateX(Math.PI / 2); t.translate(x, y + r * 1.6 + 0.09, z); w.push(t, boxG(T3, r * 3 + 0.04, 0.010, 0.010, [x, y + r * 1.6 + 0.09, z])); });
      return group(T3, at(T3, mergeGeometries(b), M_.valve), at(T3, mergeGeometries(w), M_.wheel)); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    build(T3) { const f = n2 => at(T3, mergeGeometries(BLINDS.filter(b => (b[0] === 'n2') === n2).map(([k, x]) => spectacle(T3, [x, end(k)[1], end(k)[2]], LN[k].r, SP))), mats(T3).blind); LIVE.n2Blind = f(true); return group(T3, f(false), LIVE.n2Blind); } },
  { id: 'frame', tag: '', name: T('หูรับและโครงรองรับ (Support lugs and frame)', 'Support lugs and frame'), explode: [0, 0, 0],
    build(T3) { const s = 1.02, h = 0.09, g = [], y = 2.70; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => g.push(boxG(T3, 0.08, y - h / 2, 0.08, [a * s, (y - h / 2) / 2, b * s]), boxG(T3, 0.18, 0.02, 0.18, [a * s, 0.01, b * s])));
      [1, -1].forEach(a => { g.push(boxG(T3, 2 * s + 0.08, h, 0.07, [0, y, a * s]), boxG(T3, 0.07, h, 2 * s - 0.08, [a * s, y, 0]), boxG(T3, s - RO + 0.05, 0.03, 0.16, [a * (s + RO) / 2, y + h / 2 + 0.015, 0]), boxG(T3, 0.16, 0.03, s - RO + 0.05, [0, y + h / 2 + 0.015, a * (s + RO) / 2]), boxG(T3, 0.10, 0.11, 0.02, [a * (RO + 0.05), y + h / 2 + 0.085, 0]), boxG(T3, 0.02, 0.11, 0.10, [0, y + h / 2 + 0.085, a * (RO + 0.05)])); });
      return at(T3, mergeGeometries(g), mats(T3).frame); } },
].map(p => ({ ...p, ...CARD[p.id] }));

// ---------- flow paths ----------
const polar = (r, y, a) => [r * Math.cos(a), y, -r * Math.sin(a)];
const PATHS = [];
{ const n = 4 * 40, h = [[XE, J0 + 0.10, 0]]; for (let i = 0; i <= n; i++) { const a = i / 40 * Math.PI * 2; h.push(polar((RO + RJ) / 2, J0 + 0.10 + E.pitch * i / 40, a)); } h.push([XE, J1 - 0.10, 0]);
  PATHS.push({ color: 0x1d4ed8, n: 130, pts: h });
  [18, 72, 108, 162, 198, 252, 288, 342].forEach(d => { const a = d * Math.PI / 180, q = l => l.map(([r, y]) => polar(r, y, a));
    PATHS.push({ color: 0xc2410c, n: 9, pts: q([[0.12, YI + 0.10], [0.20, YI + 0.02], [0.32, YI + 0.02], [0.60, YI + 0.05], [0.69, YI + 0.22], [0.69, 2.36], [0.58, 2.62], [0.34, 2.67], [0.14, 2.52], [0.10, 2.10], [0.12, YI + 0.10]]) });
    PATHS.push({ color: 0xc2410c, n: 7, pts: q([[0.12, YI - 0.10], [0.20, YI - 0.02], [0.32, YI - 0.02], [0.58, YI - 0.05], [0.66, YI - 0.20], [0.52, 1.12], [0.30, 0.93], [0.10, 0.95], [0.08, 1.25], [0.12, YI - 0.10]]) }); }); }

const fieldSteps = makeSteps(YC1 + 0.008 - 3.66, [0.36, YN - YS + 0.076, 0.56], [0.02, YN - YG + 0.005, 0.62]);

// ---------- performance panel ----------
const P = { tab: 'live', ...DEF };
const TR = T(' · ช่วงเชิงสอน', ' · teaching range'), TX = s => T(s + TR.th, s + TR.en);
const INPUTS = [
  { sym: T('อัตราไหลน้ำเย็น', 'Chilled water flow'), unit: 'kg/h', def: '32,500', range: '5,000–60,000', src: TX('Ex 19.15, p. 938') },
  { sym: T('ความเร็วใบพัด', 'Agitator speed'), unit: 'rpm', def: '120', range: '40–200', src: TX('Ex 19.16, p. 939') },
  { sym: T('ความหนืดของสารในถัง', 'Viscosity of the contents'), unit: 'mPa·s', def: '80', range: '10–500', src: TX('Ex 19.16, p. 939') },
  { sym: T('ค่าการนำความร้อนของผนัง', 'Wall conductivity'), unit: 'W/m°C', def: '16', range: T('16 หรือ 52', '16 or 52'), src: T('สเตนเลส 16: Ex 19.16, p. 939 · เหล็กกล้าคาร์บอน 52: Paul et al. (2004), Table 14-1, p. 871 (ตารางนั้นให้สเตนเลส 17)', 'Stainless 16: Ex 19.16, p. 939 · carbon steel 52: Paul et al. (2004), Table 14-1, p. 871 (that table gives 17 for stainless)') },
  { sym: T('fouling ด้านแจ็กเก็ต', 'Jacket-side fouling'), unit: 'm²°C/W', def: '0', range: '0–0.001', src: T('Ex 19.16 คิดผิวสะอาด · Table 19.2, p. 829: น้ำหล่อเย็น 0.00017–0.0003' + TR.th, 'Ex 19.16 is for clean surfaces · Table 19.2, p. 829: cooling water 0.00017–0.0003' + TR.en) },
  { sym: T('fouling ด้านในถัง', 'Vessel-side fouling'), unit: 'm²°C/W', def: '0', range: '0–0.001', src: T('Ex 19.16 คิดผิวสะอาด · Table 19.2, p. 829: ของเหลวอินทรีย์ 0.0002' + TR.th, 'Ex 19.16 is for clean surfaces · Table 19.2, p. 829: organic liquids 0.0002' + TR.en) },
  { sym: T('ระยะพิทช์ของเกลียว', 'Spiral pitch'), unit: 'mm', def: '200', range: '100–500', src: TX('Ex 19.15, p. 938') },
  { sym: T('ช่องว่างแจ็กเก็ต', 'Jacket gap'), unit: 'mm', def: '75', range: '50–300', src: T('Ex 19.15, p. 938; p. 935: 50 mm สำหรับถังเล็ก ถึง 300 mm สำหรับถังใหญ่', 'Ex 19.15, p. 938; p. 935: 50 mm for small vessels to 300 mm for large ones') },
  { sym: T('อุณหภูมิสารในถัง', 'Contents temperature'), unit: '°C', def: '60', range: '30–180', src: T('ผู้จัดทำเลือก หนังสือไม่ได้ให้ค่า' + TR.th, 'Author’s choice; the book gives none' + TR.en) },
  { sym: T('คงที่: ถัง · แจ็กเก็ต · ผนัง · ใบพัด', 'Fixed: vessel · jacket · wall · turbine'), unit: 'm', def: '1.5 · 1.0 · 0.010 · 0.6', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.15–19.16, pp. 938–939') },
  { sym: T('คงที่: น้ำที่ 15 °C (ρ · μ · Pr · k)', 'Fixed: water at 15 °C (ρ · μ · Pr · k)'), unit: T('kg/m³ · mPa·s · – · W/m°C', 'kg/m³ · mPa·s · – · W/m°C'), def: '999 · 1.136 · 7.99 · 0.595', range: T('เข้าที่ 10 °C', 'enters at 10 °C'), src: same('Ex 19.15, p. 938') },
  { sym: T('คงที่: Cp ของน้ำ', 'Fixed: water Cp'), unit: 'J/kg°C', def: f1(M.CPW, 0), range: T('ไม่ปรับ', 'not adjustable'), src: T('ผู้จัดทำคำนวณจาก Pr·k/μ ของหนังสือ', 'Author’s calculation from the book’s Pr·k/μ') },
  { sym: T('คงที่: สารในถัง (ρ · k · Cp)', 'Fixed: contents (ρ · k · Cp)'), unit: 'kg/m³ · W/m°C · J/kg°C', def: '850 · 0.400 · 2650', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.16, p. 939') },
  { sym: T('power number ของใบพัดจาน', 'Power number of the disc turbine'), unit: '–', def: f1(LIVE0.Np, 2), range: T('Re 1,000–100,000', 'Re 1,000–100,000'), src: T('Paul et al. (2004), Fig. 6-14 เส้นที่ 1, p. 361 อ่านกราฟโดยผู้จัดทำ · หนังสือเล่มเดียวกันให้ 5.2 ที่ p. 1341 และ 5.0 ที่ p. 58 สำหรับใบพัดแบบนี้', 'Paul et al. (2004), Fig. 6-14 curve 1, p. 361, digitised by the author · the same book quotes 5.2 on p. 1341 and 5.0 on p. 58 for this type') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
const num = (v, d = 0) => isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'การถ่ายเทความร้อน (คำนวณสด)' : 'Heat transfer (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
let cutLive = null;                                                // the spiral and turbine are inside: open the cutaway for the Live tab, restore on leaving
const RES = { jacket: [T('ฟิล์มน้ำในแจ็กเก็ต', 'Jacket film'), '#1d4ed8'], foulJ: [T('คราบด้านแจ็กเก็ต', 'Jacket fouling'), '#7a4a24'], wall: [T('ผนังโลหะ', 'Metal wall'), '#6b7280'], foulV: [T('คราบด้านในถัง', 'Vessel fouling'), '#a16207'], vessel: [T('ฟิล์มในถัง', 'Vessel film'), '#c2410c'] };
function liveTab(panel, api) {
  const th = api.lang === 'th';
  if (cutLive === null) { cutLive = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตามโจทย์' : 'Example values', DEF], [th ? 'มีคราบสองด้าน' : 'Fouled on both sides', { ...DEF, Rj: 0.0003, Rv: 0.0002 }], [th ? 'ให้น้ำออก 20 °C' : 'Water out at 20 °C', { ...DEF, T: Math.round(DUTY.T * 10) / 10 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (a, b, k, lo, hi, s, f, u = 1) => ctl(c, th ? a : b, P[k] * u, lo, hi, s, f, v => { P[k] = v / u; upd(); });
  add('อัตราไหลน้ำเย็น', 'Chilled water flow', 'mc', 5000, 60000, 500, v => num(v) + ' kg/h');
  add('ความเร็วใบพัด', 'Agitator speed', 'rpm', 40, 200, 1, v => v.toFixed(0) + ' rpm');
  add('ความหนืดของสาร', 'Viscosity of the contents', 'mu', 10, 500, 5, v => v.toFixed(0) + ' mPa·s', 1000);
  add('fouling ด้านแจ็กเก็ต', 'Jacket-side fouling', 'Rj', 0, 0.001, 0.00005, v => v.toFixed(5) + ' m²°C/W');
  add('fouling ด้านในถัง', 'Vessel-side fouling', 'Rv', 0, 0.001, 0.00005, v => v.toFixed(5) + ' m²°C/W');
  add('ระยะพิทช์ของเกลียว', 'Spiral pitch', 'pitch', 100, 500, 5, v => v.toFixed(0) + ' mm', 1000);
  add('ช่องว่างแจ็กเก็ต', 'Jacket gap', 'gap', 50, 300, 5, v => v.toFixed(0) + ' mm', 1000);
  const wl = document.createElement('div'); wl.className = 'eq-tabs'; [[16, th ? 'ผนังสเตนเลส (k 16)' : 'Stainless wall (k 16)'], [52, th ? 'ผนังเหล็กกล้าคาร์บอน (k 52)' : 'Carbon steel wall (k 52)']].forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'eq-tab' + (P.kWall === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.kWall = k; api.rerenderPanel(); }; wl.appendChild(b); }); panel.appendChild(wl);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<h3>${th ? 'ส่วนที่ผู้จัดทำเพิ่ม: ความร้อนและกำลังกวน' : 'Added by the author: heat and power'}</h3>`);
  const c2 = document.createElement('div'); c2.className = 'eq-ctl'; panel.appendChild(c2);
  ctl(c2, th ? 'อุณหภูมิสารในถัง' : 'Contents temperature', P.T, 30, 180, 0.1, v => v.toFixed(1) + ' °C', v => { P.T = v; upd(); });
  const out2 = document.createElement('div'); panel.appendChild(out2);
  const cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart'; panel.append(cv, cv2);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §19.18, pp. 936–939: สมการ 19.11, 19.18 (jf จากกราฟ 19.24) และ 19.70c ไม่คิดตัวแก้ความหนืดที่ผนัง · ส่วนที่เพิ่ม: สารในถังอุณหภูมิเดียวทั้งถัง น้ำไหลแบบ plug flow จึงได้ T<sub>ออก</sub> = T − (T − 10)·exp(−UA/ṁCp) · กำลัง P = Np·ρ·N³·D⁵ (Paul et al. 2004, สมการ 6-5, p. 360; Fig. 6-14, p. 361) · ไม่คิดความร้อนของปฏิกิริยาและ runaway'
    : 'Method of Towler & Sinnott (2022) §19.18, pp. 936–939: Eqs. 19.11, 19.18 (jf from Fig. 19.24) and 19.70c, wall viscosity corrections neglected · Added part: contents at one temperature, water in plug flow, so T<sub>out</sub> = T − (T − 10)·exp(−UA/ṁCp) · power P = Np·ρ·N³·D⁵ (Paul et al. 2004, Eq. 6-5, p. 360; Fig. 6-14, p. 361) · heat of reaction and runaway are not modelled'}</div>`);
  function upd() {
    const h = M.live(P), bd = (c_, t) => `<span class="eq-badge ${c_}">${t}</span>`, w = t => `<div class="eq-warnline">${t}</div>`;
    const bars = Object.entries(h.share).map(([k, s]) => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px"><span style="flex:0 0 118px">${api.L(RES[k][0])}</span><span style="flex:1;background:rgba(127,127,127,.18);border-radius:4px;height:12px"><span style="display:block;height:12px;border-radius:4px;width:${(s * 100).toFixed(1)}%;background:${RES[k][1]}"></span></span><span style="flex:0 0 40px;text-align:right">${(s * 100).toFixed(0)} %</span></div>`).join('');
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ความเร็วน้ำในช่อง · Re' : 'Water velocity in the channel · Re'}</td><td>${h.u.toFixed(3)} m/s · ${num(h.Rej)}</td></tr>
      <tr><td>${th ? 'hj ด้านแจ็กเก็ต' : 'Jacket coefficient hj'}</td><td>${num(h.hj)} W/m²°C</td></tr>
      <tr><td>${th ? 'ความดันลดในแจ็กเก็ต' : 'Jacket pressure drop'}</td><td>${h.dP < 100 ? h.dP.toPrecision(3) : num(h.dP)} N/m²</td></tr>
      <tr><td>${th ? 'Re ของใบพัด · Pr' : 'Impeller Re · Pr'}</td><td>${num(h.Rev)} · ${num(h.Prv)}</td></tr>
      <tr><td>${th ? 'hv ด้านในถัง' : 'Vessel coefficient hv'}</td><td>${num(h.hv)} W/m²°C</td></tr>
      <tr><td><b>U</b> (${th ? 'ที่ตั้งไว้ / ผิวสะอาด' : 'as set / clean'})</td><td><b>${num(h.U)}</b> / ${num(h.Uclean)} W/m²°C</td></tr></table>
      <h3>${th ? 'สัดส่วนความต้านทานความร้อน' : 'Share of the thermal resistance'}</h3>${bars}
      <p>${th ? 'ความต้านทานที่ใหญ่ที่สุดคือ' : 'Largest resistance:'} <b>${api.L(RES[h.top][0])}</b></p>
      ${!h.ok.turb ? w(th ? `Re ในช่องแจ็กเก็ต ${num(h.Rej)} ต่ำกว่า 10,000 สมการ 19.11 ใช้กับ turbulent flow ค่า hj จึงเป็นเพียงแนวโน้ม (เกณฑ์ 10,000 จากหมายเหตุของสมการ 19.12, p. 848)` : `The channel Re of ${num(h.Rej)} is below 10,000. Eq. 19.11 is for turbulent flow, so hj is only a trend (the 10,000 limit is the one given with Eq. 19.12, p. 848).`) : ''}
      <div class="eq-src">${th ? 'Towler & Sinnott ให้ U ทั่วไปของถังมีแจ็กเก็ต น้ำกับสารอินทรีย์เบา 200–300 W/m²°C (Table 19.1, p. 827) ค่า 530 ของโจทย์สูงกว่าเพราะผิวสะอาดและน้ำเร็ว (ผู้จัดทำตีความ) · โมเดล 3D วาดระยะพิทช์และช่องว่างตามโจทย์เสมอ ความเร็วเพลาในภาพช้ากว่าจริง 4 เท่า' : 'Towler & Sinnott give 200–300 W/m²°C as typical for jacketed vessels with water and light organics (Table 19.1, p. 827). The example’s 530 is higher because its surfaces are clean and the water is fast (author’s reading) · The 3D model always shows the example’s pitch and gap; the shaft turns four times slower than in reality'}</div>`;
    out2.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ความร้อนที่ดึงออกได้ Q' : 'Heat removed, Q'}</td><td>${num(h.Q / 1000, 1)} kW</td></tr>
      <tr><td>${th ? 'น้ำออก' : 'Water outlet temperature'}</td><td>${h.tOut.toFixed(1)} °C</td></tr>
      <tr><td>Np · ${th ? 'กำลังที่ใบพัด' : 'impeller power'}</td><td>${h.ok.np ? h.Np.toFixed(2) + ' · ' + num(h.P / 1000, 2) + ' kW' : '–'}</td></tr>
      <tr><td>${th ? 'มอเตอร์อย่างน้อย (ใบพัดไม่เกิน 85 %)' : 'Smallest motor (impeller at most 85 %)'}</td><td>${num(h.Pmotor / 1000, 2)} kW</td></tr>
      <tr><td>${th ? 'ความร้อนสุทธิที่ดึงได้ Q − P' : 'Net heat removed, Q − P'}</td><td>${num(h.net / 1000, 1)} kW</td></tr></table>
      ${!h.ok.np ? w(th ? 'Re ของใบพัดต่ำกว่า 1,000 ซึ่งหนังสือไม่ให้ใช้กราฟ power number (Paul et al., p. 361) จึงไม่แสดงกำลัง' : 'The impeller Re is below 1,000, where the book says the power number chart should not be used (Paul et al., p. 361), so no power is shown.') : ''}
      ${!h.ok.tMean ? w(th ? 'อุณหภูมิเฉลี่ยของน้ำห่างจาก 15 °C เกิน 10 °C แต่สมบัติของน้ำคงไว้ที่ 15 °C ค่า hj และ Q จึงเป็นค่าประมาณ (เกณฑ์ของผู้จัดทำ)' : 'The mean water temperature is more than 10 °C from 15 °C, but the water properties are held at 15 °C, so hj and Q are approximate (author’s limit).') : ''}
      <div class="eq-src">${th ? `ข้อสังเกตของผู้จัดทำ: ให้น้ำ 32,500 kg/h ร้อนขึ้นจาก 10 เป็น 20 °C ต้องรับความร้อน ${num(DUTY.Q / 1000)} kW ที่ U ${num(LIVE0.U)} และพื้นที่ ${M.AREA.toFixed(2)} m² ต้องมีผลต่างอุณหภูมิเฉลี่ย ${num(DUTY.dTm)} °C สารในถังจึงต้องอยู่ที่ประมาณ ${num(DUTY.T)} °C หนังสือไม่ได้ตรวจข้อนี้` : `Author’s note: heating 32,500 kg/h of water from 10 to 20 °C takes ${num(DUTY.Q / 1000)} kW. With U ${num(LIVE0.U)} and ${M.AREA.toFixed(2)} m² that needs a mean temperature difference of ${num(DUTY.dTm)} °C, so contents at about ${num(DUTY.T)} °C. The book does not check this.`}</div>`;
    const N = Array.from({ length: 41 }, (_, i) => 40 + 4 * i), S = N.map(n => [n, M.live({ ...P, rpm: n })]), top = Math.max(...S.map(([, s]) => s.U)), pw = S.filter(([, s]) => s.ok.np);
    api.drawChart(cv, { x: [40, 200], y: [0, Math.ceil(top / 200) * 200], xLabel: th ? 'ความเร็วใบพัด, rpm' : 'Agitator speed, rpm', yLabel: 'W/m²°C',
      series: [{ pts: S.map(([n, s]) => [n, s.U]), color: '#1d4ed8', label: 'U' }], points: [{ x: P.rpm, y: h.U, color: '#111827', label: num(h.U) }] });
    const q = S.map(([n, s]) => [n, s.Q / 1000]), ym = Math.max(...q.map(a => a[1]), 1), stepY = ym > 200 ? 100 : ym > 80 ? 40 : ym > 20 ? 20 : 5;
    api.drawChart(cv2, { x: [40, 200], y: [0, Math.ceil(ym / stepY) * stepY], xLabel: th ? 'ความเร็วใบพัด, rpm' : 'Agitator speed, rpm', yLabel: 'kW',
      series: [{ pts: q, color: '#1d4ed8', label: th ? 'ดึงออก Q' : 'removed Q' }, { pts: pw.map(([n, s]) => [n, s.net / 1000]), color: '#047857', label: th ? 'สุทธิ Q − P' : 'net Q − P', dash: [5, 4] }, { pts: pw.map(([n, s]) => [n, s.P / 1000]), color: '#c2410c', label: th ? 'กำลังใบพัด P' : 'impeller power P' }] });
    LIVE.perf = { rpm: P.rpm, Rj: P.Rj, Rv: P.Rv }; api.setFlowRate(Math.min(2, Math.max(0.2, P.mc / E.mc)));
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 19.15–19.16 (Towler & Sinnott 2022, pp. 938–939) เกณฑ์ 0.5 % สำหรับสูตร และ 2 % สำหรับค่าที่มาจากกราฟ 19.24 (R8, R9) ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่มี b คิดซ้ำจากค่าที่หนังสือพิมพ์ ส่วนความร้อนและกำลังไม่มีคำตอบในหนังสือให้เทียบ' : 'Values computed here against the answers of Ex 19.15–19.16 (Towler & Sinnott 2022, pp. 938–939). Tolerance 0.5 % for formulas and 2 % for values that come from Fig. 19.24 (R8, R9); nothing was tuned to pass. The “b” rows recompute from what the book prints. The book has no answers for the heat and power part.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', L = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${L(r.unit)}<br><span class="eq-src">${L(r.src)}</span></td><td>${r.def} [${L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
let cutBefore = null, faultCut = null;
// camera close-ups: [target, distance, optional view direction]; null = whole model
const SEALV = [[0, 3.52, 0], 1.9, [0.45, 0.22, 1]];
const FOCUS = [null, [[0.05, 4.2, 0], 2.6], null, null, [[0.55, 2.0, 0], 9.0], [[-0.35, 1.85, 0.2], 9.4], SEALV, [[0.25, 3.5, 0.1], 2.6, [0.45, 0.22, 1]], [[0.55, 3.5, 0.3], 2.8, [0.45, 0.25, 1]], [[-0.2, 2.2, 0], 4.6], [[0, 2.0, 0], 3.6, [0.35, 0.25, 1]], SEALV, null, null, null];
const FFOCUS = { foul: [[0, 2.1, 0], 2.9, [0.25, 0.12, 1]], flow: null, slow: [[0, 1.9, 0], 3.6], seal: [[-0.12, 3.5, 0], 1.7, [0.1, 0.14, 1]], critical: null, crack: [[0.1, 2.5, 0], 2.3, [0.25, -0.05, 1]] };
let home = null, fly = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i, st) {
  focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
let shown = null, flows = null;
function faultView(api, key) {                                     // faults open the cutaway and a close-up; both are undone on leaving
  if (key === shown) return; shown = key;
  if (key) { if (faultCut === null) faultCut = api.S.cut; if (!api.S.cut) api.ui.setCut(true); focusOn(api, FFOCUS[key], false); }
  else { if (faultCut !== null && api.S.cut !== faultCut) api.ui.setCut(faultCut); faultCut = null; if (api.S.mode !== 'field') focusOn(api, null, true); }
}
function onFrame(api, dt) {
  const S = api.S, field = S.mode === 'field', wi = S.mode === 'whatif' && S.view, perf = S.mode === 'perf' ? LIVE.perf : wi ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, s = LIVE.step;
  faultView(api, fault);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  // rotation: 1/4 of the real speed; stopped in the field procedure
  const rpm = perf ? perf.rpm : fault === 'slow' ? 60 : E.rpm;
  if (S.playing && !field) LIVE.ang = (LIVE.ang + dt * S.speed * rpm / 60 * Math.PI * 2 / 4 * (S.explode < 0.05 ? 1 : 0.15)) % (Math.PI * 2);
  if (wi) LIVE.ang = (S.viewAng ?? 0) / 6 * rpm / 60 * Math.PI * 2 / 4; else if (field) LIVE.ang = 0;
  LIVE.rot.forEach(o => { o.rotation.y = -LIVE.ang; });
  const sway = fault === 'critical' ? 0.045 : 0;                    // exaggerated whirl about the gearbox
  ['shaft', 'impeller'].forEach(id => { const o = api.parts.get(id).obj.children[0]?.parent; if (!o) return; if (sway) { const a = LIVE.ang * 1.0, L = YP; o.rotation.set(sway * Math.cos(a), 0, sway * Math.sin(a)); o.position.set(L * Math.sin(o.rotation.z), L * (1 - Math.cos(sway)), -L * Math.sin(o.rotation.x)); } else { o.rotation.x = o.rotation.z = 0; } });
  LIVE.collar.position.y = field && s >= 7 && s <= 10 ? DROP : 0;
  LIVE.n2Blind.position.y = field && s === 12 ? SP : 0;           // the nitrogen blind goes back first, for the air purge
  LIVE.liquid.visible = !(field && s >= 3 && s < 14) && S.explode < 0.03;
  LIVE.duct.visible = field && s >= 5 && s <= 11;
  LIVE.handCover.visible = !LIVE.duct.visible;
  LIVE.lidCover.visible = field && s >= 8 && s <= 10;
  api.parts.get('coupling').obj.traverse(o => { if (o.isMesh) o.visible = !(field && (s === 9 || s === 10)); });   // it stands on the part of the lid that the section takes away
  LIVE.cap.visible = field && s >= 5 && s <= 11;
  LIVE.foulJ.visible = fault === 'foul' || !!(perf && perf.Rj > 0); LIVE.foulV.visible = fault === 'foul' || !!(perf && perf.Rv > 0);
  LIVE.crack.visible = fault === 'crack';
  LIVE.potLevel.scale.y = fault === 'seal' ? 0.18 : field && s >= 3 && s <= 11 ? 0.01 : 1;
  if (S.mode === 'faults') api.setFlowRate(fault === 'flow' ? 0.31 : 1), flowOn = true; else if (flowOn) { flowOn = false; if (!perf) api.setFlowRate(1); }
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  const fl = !field && S.explode < 0.03; flows.forEach(o => { o.visible = fl; });
}
let flowOn = false;
function onClose(api) {
  LIVE.perf = null;
  if (cutLive !== null && api) { const c = cutLive; cutLive = null; if (api.S.cut !== c) api.ui.setCut(c); }
  if (api && api.setFlowRate) api.setFlowRate(1);
}

const tagAt = (k, x) => [x, end(k)[1] + LN[k].r * 1.6 + 0.24, end(k)[2], 'valves'];
export default {
  id: 'jacketed-reactor', kicker: T('Equipment3D · ถังกวนมีแจ็กเก็ต', 'Equipment3D · Jacketed agitated reactor'),
  title: T('Jacketed Agitated Reactor', 'Jacketed Agitated Reactor'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 19.15–19.16 (ถัง 1.5 m แจ็กเก็ตมีแผ่นเกลียวสูง 1 m น้ำเย็น 32,500 kg/h ใบพัดจาน 0.6 m ที่ 120 rpm) · ชุดขับและซีลตาม Paul et al. (2004)', 'Teaching composite: sizes from Towler & Sinnott Ex 19.15–19.16 (1.5 m vessel, 1 m spirally baffled jacket, 32,500 kg/h chilled water, 0.6 m disc turbine at 120 rpm) · drive and seal after Paul et al. (2004)'),
  fieldNote: T('ผู้จัดทำจัดลำดับขั้นจาก 29 CFR 1910.146/.147, Kister (1990), BP (2002), Paul et al. (2004) และ Bloch และ Geitner (1990) Kister เขียนสำหรับหอกลั่น ส่วน Bloch และ Geitner เขียนสำหรับปั๊ม จึงเป็นการนำมาเทียบใช้ ในภาพไม่ได้วาดวาล์วนิรภัย จุดระบายเล็กบนฝาและท่ออ่อน หัวต่อล้างถัง จุดเก็บตัวอย่าง แหล่งความดันของของไหลกั้น สายดิน รอก บันไดในถัง อุปกรณ์ดึงคนขึ้น การ์ดข้อต่อ เครื่องมือวัด และคน ให้ทำตามขั้นตอนของโรงงานและคู่มือซีลเสมอ', 'The author arranged the steps from 29 CFR 1910.146/.147, Kister (1990), BP (2002), Paul et al. (2004) and Bloch & Geitner (1990). Kister writes for distillation columns and Bloch & Geitner for pumps; both are applied here by analogy. Not drawn: the relief device, the small bleed on the lid with its hose, the rinsing nozzle, the sampling point, the pressure supply of the barrier fluid, the ground wire, hoist, ladder in the vessel, rescue hoist, coupling guard, instruments and people. Always follow the site’s own procedure and the seal maker’s manual.'),
  parts, fieldSteps, faults, quiz, about, proportions, flowPaths: PATHS, particleR: 0.016, onStep, onFrame, init(api) { const css = document.createElement('style'); css.textContent = '.eq-head{background:rgba(243,244,246,.80);border-radius:8px;box-shadow:0 0 0 6px rgba(243,244,246,.80)}'; document.head.appendChild(css); api.controls.addEventListener('start', () => { fly = null; }); },
  lotoAt: [[0.45, YP + 0.62, 0.05, 'motor'], ...VALVES.map(([k, x]) => tagAt(k, x)), tagAt('vent', -1.42)], lotoScale: 1.5,
  whatIf: { ...whatIf, toPerf: id => { Object.assign(P, DEF, CASES[id], { tab: 'live' }); } },
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.42, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: vessel diameter, hemispherical base, flat top, wall, jacket height, gap, spiral pitch, coolant flow and turbine diameter from Towler &amp; Sinnott Ex 19.15–19.16; turbine and baffle proportions from Paul et al. (2004). The example gives no drive, seal, piping or supports: these follow the descriptions in Paul et al. and EEUA, with visual sizes. The shaft support collar, the spacer coupling, all lines and valves, the blinds, the frame and the heights are the author’s arrangement. Heat removed, water outlet temperature, fouling and agitator power were added by the author and have no answer in the example. Not modelled: heat of reaction and runaway, relief devices, instruments, critical speed, a jacket on the base, and heat lost to the room.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. Tables 19.1–19.2, pp. 827, 829; Eqs 19.10–19.12, p. 848; Fig. 19.24; §19.18, pp. 934–937; Ex 19.15–19.16, pp. 938–939; Table 7.2, pp. 252–255; Ch. 5, p. 209; Ch. 15, pp. 500–503, 520–528, 575–582.',
    'Paul, E. L., Atiemo-Obeng, V. A., &amp; Kresta, S. M. (Eds.). (2004). <i>Handbook of industrial mixing: Science and practice</i>. Wiley. pp. 58, 350–351, 356, 360–361, 376, 870–873, 1030–1031, 1268, 1278–1289, 1296, 1303, 1311–1315, 1341.',
    'Engineering Equipment Users Association. (1963). <i>Agitator selection and design</i> (EEUA Handbook No. 9). Constable. pp. 3, 5, 7, 46–48, 52–53.',
    'Bloch, H. P., &amp; Geitner, F. K. (1990). <i>Machinery component maintenance and repair</i> (2nd ed.). Gulf. pp. 435–436, 439.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 10.3, pp. 259–261; Sec. 11.3–11.5, pp. 289–295.',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i> (1st ed., Booklet Ten). pp. 6, 8, 10–15, 17–18, 20–21, 23.',
    'ABB Consulting. (n.d.). <i>Cracking of a mixing vessel</i> [Training slides]. Slides 2–4, 8, 10.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(3)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3) and (f)(1), p. 494.',
    'Trambouze, P., &amp; Euzen, J.-P. (2004). <i>Chemical reactors: From design to operation</i>. Technip. pp. 124, 142.',
    'National Fire Protection Association. (2000). <i>NFPA 77: Recommended practice on static electricity</i>. 7.10.3–7.10.5, p. 77-23.',
    'Economics Studio (the instructor’s teaching workbook on equipment cost), record W224. Correlation for a jacketed, agitated pressure vessel, attributed there to Woods (2007), Appendix D, § 6.26. The book itself was not checked.',
  ],
};
