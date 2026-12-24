// Shared by the control valve spec files: text helpers, source prefixes, dimensions, materials, geometry helpers and the live state of the 3D scene.
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

export { at, group, cylY, ringY };
export const T = (th, en) => ({ th, en });
export const same = s => T(s, s);
export const TW = 'Towler & Sinnott (2022), ', EH = 'Emerson (2019), ', BA = 'Baumann (2019), ', KI = 'Kister (1990), ', OS = '29 CFR 1910.147';
export const ES_ = p => same(EH + p), VIS = T('เชิงภาพทั้งหมด', 'All visual'), AU = T('ผู้จัดทำเพิ่ม', 'Added by the author');
export const DEF = M.DEF, BOOK = M.book(), LIVE0 = M.live(DEF), V4 = M.VALVES[2];
export const f1 = (v, d = 1) => v.toFixed(d), num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- dimensions (m; x along the pipe, flow towards +x; y up along the stem) ----------
const IN = 0.0254;
export const XF = 0.368 / 2;                                              // face-to-face 368 mm, NPS 4 Class 300 RF (ANSI/ISA-75.08.01 table, Emerson p. 88)
export const RP = V4.port * IN / 2, TRAVEL = V4.travel * IN;              // port 4-3/8 in, rated travel 2 in (Emerson p. 109)
export const R4 = 0.0511, RO4 = 0.057, R8 = M.EM.D * IN / 2, RO8 = 0.1095; // 8-inch line of 7.98 in inside diameter (Emerson p. 102); the rest nominal
export const RB = 0.127, RC = 0.108, RFL = 0.127, TFL = 0.032;            // body shell, cavity, end flange (visual)
export const YW = -0.015, TW_ = 0.018, XL = 0.074, SL = 1.6, RH = 0.0637; // web between the inlet side (above) and the outlet side (below)
export const YN = 0.165, RNB = 0.090, RNO = 0.112, RBF = 0.155;           // top of the body neck, neck bore and outside, bonnet flange
export const YS = 0.008, RPL = 0.0585, RCI = 0.0592, RCO = 0.070, HPL = 0.080;   // seat line, plug, cage inside and outside, plug height
export const RST = 0.75 * IN / 2;                                         // 3/4 inch stem (author's choice; the packing friction of Emerson Fig 5.5 is read for this size)
export const YB1 = 0.205, YB2 = 0.300, YB3 = 0.345, RBN = 0.052, RBX = 0.0175, YPK0 = 0.240, YPK1 = 0.325;   // bonnet flange top, neck top, yoke boss top; packing box
export const XLEG = 0.095, YY0 = 0.295, YBAR = 0.60, YTOP = 0.86, RBAR = 0.088;   // yoke: legs, base, spring barrel
export const YCN = 0.44, HCN = 0.06, YSS = 0.63, YDP = 0.905, YRIM = 0.93, RDC = 0.21, RDP = 0.13, YCT = 1.0;   // stem connector, spring seat, diaphragm plate (valve closed), case rim, case, plate, crown
export const XBL = XF + 0.009, XR0 = XF + 0.018, XR1 = XR0 + 0.030, XR2 = XR1 + 0.140, XR3 = XR2 + 0.032, XV0 = XR3, XV1 = XV0 + 0.42, XT = 1.20, XE = 1.50, RF8 = 0.19, ZB = -0.62, SP = 0.44;
export const YFLOOR = -0.78;

// ---------- materials ----------
let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  MAT = {
    body: m(0x5f8a72, 0.45, 0.55), bonnet: m(0x79a58b, 0.45, 0.55), bolt: m(0x4b5563, 0.7, 0.4), gasket: m(0x1f2937, 0.1, 0.85), seat: m(0xd9a441, 0.7, 0.3), cage: m(0xcfd6dc, 0.75, 0.3), plug: m(0xa9b7c2, 0.8, 0.25), stem: m(0xe3e7ea, 0.85, 0.2),
    pack: m(0xf5f5f0, 0.05, 0.6), follow: m(0x8d9aa7, 0.6, 0.4), yoke: m(0x3f7a5c, 0.4, 0.55), conn: m(0xc4622d, 0.5, 0.45), astem: m(0xbfc7cd, 0.85, 0.22), spring: m(0xb7791f, 0.6, 0.4), dia: m(0x1d1d22, 0.05, 0.9, { side: T3.DoubleSide }), plate: m(0x9aa6b0, 0.6, 0.4),
    dcase: m(0x4f8f6c, 0.4, 0.55), pos: m(0x35518a, 0.35, 0.5), tubeAir: m(0xb87333, 0.7, 0.35), pipe: m(0x9ca3af, 0.6, 0.45), valve: m(0x2f5d8a, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), blind: m(0xe0a100, 0.5, 0.45), steel: m(0x7b8794, 0.45, 0.55), dark: m(0x22262b, 0.1, 0.9), scale: m(0xf1f5f9, 0.2, 0.5),
  };
  return MAT;
}

// ---------- geometry helpers ----------
export const plain = gs => mergeGeometries(gs.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
export const revY = (T3, pts, seg = 64) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(Math.max(r, 1e-4), y)), seg);
export const revX = (T3, pts, seg = 48) => { const g = new T3.LatheGeometry(pts.map(([x, r]) => new T3.Vector2(Math.max(r, 1e-4), x)), seg); g.rotateZ(-Math.PI / 2); return g; };
export const tubeX = (T3, ri, ro, x0, x1, seg = 48) => revX(T3, [[x0, ri], [x0, ro], [x1, ro], [x1, ri], [x0, ri]], seg);
export function tube(T3, pts, r, seg = 12) {                              // straight runs with ball corners
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
export const discX = (T3, r, t, p, seg = 32) => { const g = new T3.CylinderGeometry(r, r, t, seg); g.rotateZ(Math.PI / 2); g.translate(...p); return g; };
export const boxG = (T3, sx, sy, sz, p, ry = 0) => { const g = new T3.BoxGeometry(sx, sy, sz); if (ry) g.rotateY(ry); g.translate(...p); return g; };
export const cyl = (T3, r, y0, y1, x = 0, z = 0, seg = 24) => cylY(T3, r, y0, y1, seg).translate(x, 0, z);
export const ring = (T3, ri, ro, y0, y1, x = 0, z = 0, seg = 48) => ringY(T3, ri, ro, y0, y1, seg).translate(x, 0, z);
export function boltsY(T3, r, n, rb, y0, y1, ph = 0.5) { return plain(Array.from({ length: n }, (_, i) => { const a = (i + ph) / n * Math.PI * 2; return cylY(T3, rb, y0, y1, 6).translate(r * Math.cos(a), 0, r * Math.sin(a)); })); }
export function boltsXg(T3, r, n, rb, x0, x1, c = [0, 0]) { return plain(Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2, g = new T3.CylinderGeometry(rb, rb, x1 - x0, 6); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)); return g; })); }
export const spectacle = (T3, x, rr, bore = R8) => plain([tubeX(T3, bore, rr, x - 0.009, x + 0.009), discX(T3, rr, 0.018, [x, SP, 0]), boxG(T3, 0.018, Math.max(0.01, SP - 2 * rr + 0.02), 0.05, [x, SP / 2, 0])]);
export function helixY(T3, r, rw, y0, y1, turns, seg = 20) {              // spring wound about the y axis; built from y0 upward
  class H extends T3.Curve { getPoint(t, o = new T3.Vector3()) { const a = t * turns * Math.PI * 2; return o.set(r * Math.cos(a), y0 + t * (y1 - y0), r * Math.sin(a)); } }
  return new T3.TubeGeometry(new H(), Math.round(turns * seg), rw, 8, false);
}

// ---------- the valve body as a solid: signed distance (negative inside the metal) ----------
const cx = (y, z, x, r, x0, x1) => Math.max(Math.hypot(y, z) - r, Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2);
const cy = (x, z, y, r, y0, y1) => Math.max(Math.hypot(x, z) - r, Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const webY = x => Math.abs(x) <= XL ? YW : YW + SL * (x - Math.sign(x) * XL);                 // mid-plane of the web: falls towards the inlet wall, rises towards the outlet wall
export function bodySDF(x, y, z) {
  let o = smin(Math.hypot(x, y, z) - RB, cx(y, z, x, 0.070, -XF, XF), 0.025);
  o = Math.min(o, cx(y, z, x, RFL, -XF, -XF + TFL), cx(y, z, x, RFL, XF - TFL, XF));
  o = smin(o, cy(x, z, y, RNO, 0.04, YN), 0.02); o = Math.min(o, cy(x, z, y, RBF, YN - 0.032, YN));
  const cav = Math.min(Math.hypot(x, y, z) - RC, cx(y, z, x, R4, -0.3, 0.3), cy(x, z, y, RNB, 0.03, 0.3));
  const w = Math.abs(y - webY(x)) / (Math.abs(x) <= XL ? 1 : Math.hypot(1, SL)) - TW_ / 2;
  const c2 = Math.min(Math.max(cav, -w), cy(x, z, y, RH, -0.05, 0.02));
  return Math.max(o, -c2, Math.abs(x) - XF, y - YN);
}
// naive surface nets on a regular grid; normals from the gradient of the field
export function nets(T3, f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], Eg = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(c => V[id(i + c[0], j + c[1], k + c[2])]); let m = 0, sx = 0, sy = 0, sz = 0;
    for (const [a, b] of Eg) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += C[a][0] + t * (C[b][0] - C[a][0]); sy += C[a][1] + t * (C[b][1] - C[a][1]); sz += C[a][2] + t * (C[b][2] - C[a][2]); m++; }
    if (m) { vi[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / m) * h, lo[1] + (j + sy / m) * h, lo[2] + (k + sz / m) * h); }
  }
  const idx = [], quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== (V[id(i + 1, j, k)] < 0)) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== (V[id(i, j + 1, k)] < 0)) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== (V[id(i, j, k + 1)] < 0)) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  const nor = new Float32Array(pos.length), e = h * 0.5;
  for (let q = 0; q < pos.length; q += 3) { const x = pos[q], y = pos[q + 1], z = pos[q + 2], gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; nor[q] = gx / l; nor[q + 1] = gy / l; nor[q + 2] = gz / l; }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// ---------- live state of the scene ----------
// lift: plug travel in metres (0 = on the seat). The parts that move with the stem keep an inner group in LIVE.move.
export const LIVE = { move: [], lift: -1, step: -1, fault: null, perf: null, t: 0, blinds: [], spring: null, dia: null };
export const mover = (T3, ...o) => { const g = group(T3, ...o); LIVE.move.push(g); return g; };
