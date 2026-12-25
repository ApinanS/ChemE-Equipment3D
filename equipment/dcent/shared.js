// Shared by the decanter centrifuge spec files: text helpers, source prefixes, dimensions, materials, geometry helpers and the live state of the 3D scene.
import * as M from './model.js';
import { mat, at, group, mergeGeometries } from '../../engine/geo.js';

export { at, group };
export const T = (th, en) => ({ th, en });
export const same = s => T(s, s);
export const TW = 'Towler & Sinnott (2022), ', PE = 'Perry’s (2008), ', AL = 'Alfa Laval (2020), ', ST = 'Alfa Laval (2017), ', OS = '29 CFR 1910.147';
export const VIS = T('เชิงภาพทั้งหมด', 'All visual'), AU = T('ผู้จัดทำเพิ่ม', 'Added by the author');
export const DEF = M.DEF, BOOK = M.book(), LIVE0 = M.live(DEF), B = M.BOWL;
export const f1 = (v, d = 1) => v.toFixed(d), num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- dimensions (m; x along the axis of rotation, large end and gearbox at −x, conical end and feed tube at +x; y up; axis at y = 0, z = 0) ----------
export const RB = B.rb, TB = 0.012, RBO = RB + TB;                         // bowl inside radius (14 in inside diameter, Perry's Table 18-13), wall (visual)
export const XC0 = -B.L, XC1 = 0, TANB = Math.tan(B.beach * Math.PI / 180), RS = B.rs, XN = (RB - RS) / TANB, XN1 = XN + 0.057;   // cylinder, beach, neck with the solids openings
export const RHUB = 0.062, PITCH = 0.10, XS0 = XC0 + 0.015, XS1 = XN - 0.010, XFZ0 = -0.090, XFZ1 = -0.020;   // conveyor hub, flight pitch, conveyor ends, feed zone
export const XBL = -0.525, XBR = 0.512, RTR = 0.05, XGB0 = -0.86, XGB1 = -0.64, RGB = 0.125;   // main bearings, trunnion radius, gearbox
export const XPU = 0.595, RPU = 0.085, YM = -0.08, ZM = -0.50, RMP = 0.192, XFT = 0.80;          // bowl pulley, main motor axis, motor pulley (ratio 4000/1770 = 2.26: the motor turns slower than the bowl), feed tube flange
export const RCS = 0.27, TCS = 0.006, XK0 = -0.47, XK1 = -0.395, XK2 = 0.30, XK3 = 0.455, AOP = 35 * Math.PI / 180;   // casing radius and wall, end wall and partitions, half-angle of the chute openings
export const YBT = -0.30, YBB = -0.38, ZBM = 0.30, YST = -0.44, YFL = -1.10, YCH = -0.95;      // frame beam top and bottom, beam centre z, top of the support structure, floor, chute flanges
export const XFL = 1.00, YFD = -0.70, ZFW = -0.30, XSW = 0.95, ZSW = -0.85;                    // feed riser, feed header level, flush water branch, main switch post

// ---------- materials ----------
let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x), tr = (c, o) => { const q = m(c, 0.1, 0.5, { transparent: true, opacity: o, depthWrite: false }); q.userData.noHatch = true; return q; };
  MAT = {
    bowl: m(0xb9c4cc, 0.75, 0.3), hub: m(0x9aa8b3, 0.7, 0.35), scroll: m(0xd9a441, 0.6, 0.35), feedz: m(0xc2410c, 0.5, 0.45), wear: m(0x3f3f46, 0.4, 0.5), dam: m(0x2563eb, 0.5, 0.4), tube: m(0xe3e7ea, 0.85, 0.2),
    brg: m(0x4b5563, 0.6, 0.45), race: m(0xd1d5db, 0.85, 0.2), gear: m(0x35518a, 0.45, 0.5), steel: m(0x7b8794, 0.5, 0.5), motor: m(0x3f7a5c, 0.4, 0.55), back: m(0x4f8f6c, 0.4, 0.55), belt: m(0x1f2937, 0.05, 0.9), pulley: m(0x8d9aa7, 0.7, 0.35),
    frame: m(0x4a5a6a, 0.45, 0.6), stand: m(0x8a8f96, 0.4, 0.7), rubber: m(0x18181b, 0.05, 0.95), casing: m(0x9fb3c1, 0.55, 0.45), cover: m(0xaec2cf, 0.55, 0.45), chute: m(0x8fa3b1, 0.55, 0.5),
    pipe: m(0x9ca3af, 0.6, 0.45), hose: m(0x27272a, 0.1, 0.8), valve: m(0x2f5d8a, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), wheelB: m(0x1d4ed8, 0.3, 0.5), sw: m(0xd1d5db, 0.4, 0.6), red: m(0xdc2626, 0.3, 0.5), yellow: m(0xeab308, 0.3, 0.5), dark: m(0x22262b, 0.1, 0.9),
    guard: tr(0xf59e0b, 0.28), pond: tr(0x38bdf8, 0.42), cake: m(0x8b5e34, 0.05, 0.95),
  };
  MAT.cake.userData.noHatch = true;
  return MAT;
}

// ---------- geometry helpers ----------
export const plain = gs => mergeGeometries(gs.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
// closed profile [[x, r], ...] revolved about the x axis, from angle a0 to a1 (0 = up, +π/2 = towards the viewer, π = down)
export const arcX = (T3, pts, a0 = 0, a1 = 2 * Math.PI, seg = 48) => { const g = new T3.LatheGeometry(pts.map(([x, r]) => new T3.Vector2(Math.max(r, 1e-4), x)), seg, a0 - Math.PI / 2, a1 - a0); g.rotateZ(-Math.PI / 2); return g; };
export const revX = (T3, pts, seg = 48) => arcX(T3, pts, 0, 2 * Math.PI, seg);
export const tubeX = (T3, ri, ro, x0, x1, seg = 48, a0 = 0, a1 = 2 * Math.PI) => arcX(T3, [[x0, ri], [x0, ro], [x1, ro], [x1, ri], [x0, ri]], a0, a1, seg);
export const tubeXa = (T3, ri, ro, x0, x1, a0, a1) => tubeX(T3, ri, ro, x0, x1, 32, a0, a1);
export const cylXg = (T3, r, x0, x1, p = [0, 0], seg = 24) => { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, p[0], p[1]); return g; };
export const cylYg = (T3, r, y0, y1, x = 0, z = 0, seg = 20) => new T3.CylinderGeometry(r, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z);
export const boxG = (T3, sx, sy, sz, p) => new T3.BoxGeometry(sx, sy, sz).translate(...p);
export const aboutX = (g, a) => g.rotateX(a);                              // turn a geometry built at "up" (+y) to the angle a about the axis
export function tube(T3, pts, r, seg = 12) {                              // straight runs with ball corners
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
// disc in the plane x = const with round holes: outer radius ro, centre hole ri, n holes of radius rh on the circle rc; from x0 to x1
export function holedDisc(T3, ro, ri, n, rc, rh, x0, x1, ph = 0) {
  const s = new T3.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2, false);
  const hole = (cx, cy, r) => { const h = new T3.Path(); h.absarc(cx, cy, r, 0, Math.PI * 2, true); s.holes.push(h); };
  if (ri > 0) hole(0, 0, ri);
  for (let i = 0; i < n; i++) { const a = ph + i / n * Math.PI * 2; hole(rc * Math.cos(a), rc * Math.sin(a), rh); }
  const g = new T3.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 20 }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); return g;   // shape plane (X, Y) → (−z, y); thickness along +x
}
// helical flight of the conveyor: a closed thin solid between the hub radius and ro(x)
export function flight(T3, x0, x1, pitch, ri, ro, t, seg = 40) {
  const n = Math.round((x1 - x0) / pitch * seg), pos = [], idx = [], h = t / 2;
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, a = 2 * Math.PI * x / pitch, c = Math.cos(a), s = Math.sin(a), r = ro(x);
    pos.push(x - h, ri * c, ri * s, x - h, r * c, r * s, x + h, r * c, r * s, x + h, ri * c, ri * s); }
  const q = (a, b, c, d) => idx.push(a, c, b, a, d, c);
  for (let i = 0; i < n; i++) { const k = 4 * i, m = k + 4; q(k, k + 1, m + 1, m); q(k + 1, k + 2, m + 2, m + 1); q(k + 2, k + 3, m + 3, m + 2); q(k + 3, k, m, m + 3); }
  q(0, 3, 2, 1); q(4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
// convex hull of two circles in the (z, y) plane, as a Shape (belt run and guard outline)
export function hullShape(T3, c1, r1, c2, r2, cls = T3.Shape) {
  const pts = []; for (const [c, r] of [[c1, r1], [c2, r2]]) for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const hull = lo.slice(0, -1).concat(up.slice(0, -1)), s = new cls(); hull.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s;
}
// loop of constant thickness around two pulleys; shape coordinates (X, Y) = (−z, y), extruded along +x from x0 to x1
export function loopX(T3, c1, r1, c2, r2, th, x0, x1) {
  const s = hullShape(T3, c1, r1 + th, c2, r2 + th), h = hullShape(T3, c1, r1, c2, r2, T3.Path); s.holes.push(h);
  const g = new T3.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); return g;
}
export function handValve(T3, p, axis, r = 0.022) {                       // simple hand valve on a pipe along 'x', 'y' or 'z' through p; the stem points to +z ('x', 'y') or +y ('z')
  const b = new T3.SphereGeometry(r * 2.1, 16, 12), f1 = new T3.CylinderGeometry(r * 2.4, r * 2.4, 0.014, 16), f2 = f1.clone(); f1.translate(0, 0.07, 0); f2.translate(0, -0.07, 0);
  const n = new T3.CylinderGeometry(r * 1.3, r * 1.3, 0.14, 12), body = plain([b, f1, f2, n]);
  const st = new T3.CylinderGeometry(0.008, 0.008, 0.11, 8), wh = new T3.TorusGeometry(0.05, 0.008, 8, 24), sp1 = new T3.BoxGeometry(0.1, 0.008, 0.01), sp2 = new T3.BoxGeometry(0.01, 0.008, 0.1); wh.rotateX(Math.PI / 2);
  st.rotateX(Math.PI / 2); st.translate(0, 0, 0.085); const whl = plain([wh, sp1, sp2]); whl.rotateX(Math.PI / 2); whl.translate(0, 0, 0.14);
  const top = plain([st]), R = g => { if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') { g.rotateX(Math.PI / 2); } g.translate(...p); return g; };
  return { body: R(body), stem: R(top), wheel: R(whl) };
}

// ---------- live state of the 3D scene ----------
// depth: pond depth in metres; dams: the four dam plates (each moves along its own radius); pond and cake meshes are rebuilt when the depth changes
export const LIVE = { step: -1, fault: null, perf: null, t: 0, lag: 0, depth: -1, dams: [], pond: null, cake: null, T3: null };
export function pondGeo(T3, depth) {
  const rp = RB - depth, xw = Math.min(XN, depth / TANB);
  return revX(T3, [[XC0, rp], [XC0, RB - 0.0005], [XC1, RB - 0.0005], [xw, rp], [XC0, rp]], 64);   // 0.5 mm inside the wall
}
export function cakeGeo(T3) {                                             // a thin layer of settled solids on the wall and up the beach (visual)
  const t = 0.007, x0 = XFZ1 - 0.26;
  return revX(T3, [[x0, RB - 0.0015], [XC1, RB - 0.0015], [XN, RS + 0.0005], [XN, RS - t * 0.6], [XC1, RB - t], [x0 + 0.05, RB - t], [x0, RB - 0.0015]], 64);
}
export function setDepth(d) {                                             // pond depth in metres: moves the dam plates and rebuilds the pond
  if (Math.abs(d - LIVE.depth) < 1e-6 || !LIVE.pond) return; LIVE.depth = d; LIVE.dams.forEach(o => { o.position.y = RB - d; });
  LIVE.pond.geometry.dispose(); LIVE.pond.geometry = pondGeo(LIVE.T3, d);
}
