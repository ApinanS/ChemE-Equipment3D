// Geometry of the vertical thermosiphon reboiler beside its column base. y up, z to the viewer, column towards +x. Metres.
// From Ex 19.11: 246 tubes of 25 mm inside and 2.5 m. From Ex 19.10: 30 mm outside, 1.25 square pitch, 14 mm clearance. Everything else is the author's.
import * as M from './model.js';
import { cylX, cylY, ringX, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const E = M.EX;
export { cylX, cylY, ringX, ringY, at, group, mergeGeometries };
export const YB = 1.50, YT = YB + E.L, TT = 0.06;                                                       // lower and upper end of the tubes; tubesheet thickness
export const HOLES = (() => { const h = []; for (let i = -10; i < 10; i++) for (let j = -10; j <= 10; j++) if ((i + 0.5) ** 2 + j * j < 78.3) h.push([(i + 0.5) * E.pt, j * E.pt]); return h; })();   // 246 places [x, z]
export const RS = 0.372, WS = 0.010, RF = 0.470, RIN = E.dIn / 2, ROUT = E.dOut / 2;                      // shell and bonnet inside radius, wall, flange radius, pipe radii
export const YBT = 4.60, YBB = 1.25, HD = 0.19, YOUT = 4.30, YIN = 0.60, YNB = 0.98;                       // ends of the bonnet cylinders, depth of the heads, outlet and inlet pipe height, face of the lower nozzle
export const XC = 2.05, RC = 0.75, WC = 0.014, YC0 = 1.70, YC1 = 5.60, HC = 0.35, XBAF = XC + 0.08, YWEIR = YT; // column base
export const XSUMP = XC - 0.38, XBOT = XC + 0.38, XO1 = 0.56, XO2 = 1.10, XI1 = 0.42, XTV = 0.66, XIB = 0.95, XTEE = 1.13, YST = 3.62, YCD = 1.66, YREV = 3.86;
export const ZB = -0.98, ZV1 = -1.25, ZV2 = -1.75, ZC = -2.25, ZE = -2.65, XS = -1.00, XP = -0.66;          // blinds, first and second valve, control valve, end of the lines; steam riser; condensate pot
export const LN = { steam: { x: XS, r: 0.077, y: 1.15 }, cond: { x: XP, r: 0.026, y: 0.32 }, bot: { x: XBOT, r: 0.052, y: 0.42 } };

export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export const plain = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export const cylZ = (T3, r, z0, z1, x, y, seg = 20) => { const g = new T3.CylinderGeometry(r, r, z1 - z0, seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
export const ringZ = (T3, ri, ro, z0, z1, x, y, seg = 28) => { const g = ringX(T3, ri, ro, z0, z1, seg); g.rotateY(-Math.PI / 2); g.translate(x, y, 0); return g; };
const rX = (T3, ri, ro, x0, x1, y, z = 0, seg = 40) => ringX(T3, ri, ro, x0, x1, seg).translate(0, y, z), rY = (T3, ri, ro, y0, y1, x, z = 0, seg = 40) => ringY(T3, ri, ro, y0, y1, seg).translate(x, 0, z);
export function tube(T3, pts, r, seg = 14) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
const flip = g => { const h = g.index ? g.toNonIndexed() : g, p = h.attributes.position, n = h.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) for (let k = 0; k < 3; k++) { const q = a.array[i * 3 + k]; a.array[i * 3 + k] = a.array[(i + 2) * 3 + k]; a.array[(i + 2) * 3 + k] = q; } for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i]; return h; };
export const pipeY = (T3, ri, ro, y0, y1, x, z = 0, seg = 28) => rY(T3, ri, ro, y0, y1, x, z, seg);
// hollow pipe in the plane z = 0 with rounded bends: outside, inside and end rings, so that the section shows the bore
export function hollow(T3, pts, ri, ro, R, seg = 26) {
  const P = [], V = pts.map(p => new T3.Vector3(...p));
  V.forEach((v, i) => { if (!i || i === V.length - 1) return void P.push(v); const a = V[i - 1].clone().sub(v).normalize(), b = V[i + 1].clone().sub(v).normalize(), c = v.clone().addScaledVector(a, R).addScaledVector(b, R); for (let k = 0; k <= 9; k++) { const t = k / 9 * Math.PI / 2; P.push(c.clone().addScaledVector(b, -R * Math.cos(t)).addScaledVector(a, -R * Math.sin(t))); } });
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + P[i].distanceTo(P[i - 1]));
  const ring = r => P.map((p, i) => { const t = (P[i + 1] ?? p).clone().sub(P[i - 1] ?? p).normalize(), n = new T3.Vector3(-t.y, t.x, 0), z = new T3.Vector3(0, 0, 1); return Array.from({ length: seg + 1 }, (_, k) => { const a = k / seg * 2 * Math.PI; return p.clone().addScaledVector(n, r * Math.cos(a)).addScaledVector(z, r * Math.sin(a)); }); });
  const o = ring(ro), n = ring(ri), pos = [], q = (a, b, c, d) => [a, b, c, a, c, d].forEach(v => pos.push(v.x, v.y, v.z));
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < seg; k++) { q(o[i][k], o[i][k + 1], o[i + 1][k + 1], o[i + 1][k]); q(n[i][k], n[i + 1][k], n[i + 1][k + 1], n[i][k + 1]); }
  const e = P.length - 1; for (let k = 0; k < seg; k++) { q(o[0][k], n[0][k], n[0][k + 1], o[0][k + 1]); q(o[e][k], o[e][k + 1], n[e][k + 1], n[e][k]); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const vol = pos.length && signed(pos); return vol < 0 ? flip(g) : g;
}
function signed(p) { let v = 0; for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]); return v; }
// vertical vessel wall: stations [y, inside radius]; bores {o, d, r} are left open
export function wall(T3, cx, t, ST, bores = [], n = 96) {
  const ys = new Set(ST.map(s => s[0])); bores.forEach(b => { if (Math.abs(b.d[1]) < 0.5) for (let k = -7; k <= 7; k++) ys.add(+(b.o[1] + k * b.r / 6).toFixed(5)); });
  const lo = ST[0][0], hi = ST[ST.length - 1][0], Y = [...ys].filter(y => y >= lo && y <= hi).sort((a, b) => a - b), rad = y => { for (let i = 1; i < ST.length; i++) if (y <= ST[i][0]) { const [a, b] = [ST[i - 1], ST[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0] || 1); } return hi; };
  const slope = y => { const h = 1e-3, a = rad(Math.max(lo, y - h)), b = rad(Math.min(hi, y + h)); return (b - a) / (2 * h); };
  const P = (y, k, w) => { const a = k / n * 2 * Math.PI, s = slope(y), L = Math.hypot(1, s), r = rad(y) + w / L; return [cx + r * Math.cos(a), y - w * s / L, r * Math.sin(a)]; };
  const cut = (i, k) => { const y = (Y[i] + Y[i + 1]) / 2, a = (k + 0.5) / n * 2 * Math.PI, r = rad(y), p = [cx + r * Math.cos(a), y, r * Math.sin(a)]; return bores.some(b => { const v = p.map((q, j) => q - b.o[j]), u = v[0] * b.d[0] + v[1] * b.d[1] + v[2] * b.d[2]; return u > 0 && Math.hypot(...v.map((q, j) => q - u * b.d[j])) < b.r; }); };
  const pos = [], tri = (...v) => v.forEach(p => pos.push(...p)), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < Y.length - 1; i++) for (let k = 0; k < n; k++) { if (cut(i, k)) continue; const a = Y[i], b = Y[i + 1]; quad(P(a, k, t), P(b, k, t), P(b, k + 1, t), P(a, k + 1, t)); quad(P(a, k, 0), P(a, k + 1, 0), P(b, k + 1, 0), P(b, k, 0)); }
  for (let k = 0; k < n; k++) { quad(P(lo, k, 0), P(lo, k, t), P(lo, k + 1, t), P(lo, k + 1, 0)); quad(P(hi, k, 0), P(hi, k + 1, 0), P(hi, k + 1, t), P(hi, k, t)); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
const headUp = (r, y, d, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [y + d * Math.sin(a), Math.max(1e-3, r * Math.cos(a))]; }), headDn = (r, y, d, n) => headUp(r, 0, d, n).map(([h, q]) => [y - h, q]).reverse();

// ---------- flanges ----------
const boltsY = (T3, y0, y1, R, n, rb, x = 0) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return cylY(T3, rb, y0, y1, 6).translate(x + R * Math.cos(a), 0, R * Math.sin(a)); });
const boltsXx = (T3, x0, x1, R, n, rb, y) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return cylX(T3, rb, x0, x1, 6).translate(0, y + R * Math.cos(a), R * Math.sin(a)); });
const flZ = (T3, x, y, z, ri) => ringZ(T3, ri, ri + 0.055, z - 0.010, z + 0.010, x, y, 26);
export const FO = ROUT + 0.085, FI = RIN + 0.065;                                                      // flange radii of the outlet and inlet pipes

// ---------- exchanger ----------
export const shellGeo = T3 => plain([wall(T3, 0, WS, [[YB + TT, RS], [2.69, RS]], [{ o: [0, YCD, 0], d: [-1, 0, 0], r: 0.026 }]), wall(T3, 0, WS, [[2.81, RS], [YT - TT, RS]], [{ o: [0, YST, 0], d: [-1, 0, 0], r: 0.077 }, { o: [0, YREV, 0], d: [1, 0, 0], r: 0.013 }]),
  rX(T3, 0.077, 0.084, -0.50, -RS - 0.002, YST), rX(T3, 0.077, 0.132, -0.52, -0.50, YST), rX(T3, 0.026, 0.033, -0.46, -RS - 0.002, YCD), rX(T3, 0.026, 0.081, -0.48, -0.46, YCD)]);
export const jointGeo = T3 => wall(T3, 0, 0.006, [[2.69, RS], [2.705, RS + 0.004], [2.712, RS + 0.02], [2.715, RS + 0.05], [2.725, RS + 0.075], [2.75, RS + 0.085], [2.775, RS + 0.075], [2.785, RS + 0.05], [2.788, RS + 0.02], [2.795, RS + 0.004], [2.81, RS]]);
export function plateGeo(T3, R, y0, y1, bore, keep = () => true, chord = null, seg = 10) {               // horizontal plate with the tube holes; chord = side (±1) cut away
  const s = new T3.Shape(), c = R * 0.5, a = Math.acos(c / R); if (chord === null) s.absarc(0, 0, R, 0, Math.PI * 2); else { s.absarc(0, 0, R, chord > 0 ? a : a - Math.PI, chord > 0 ? 2 * Math.PI - a : Math.PI - a); s.closePath(); }
  HOLES.filter(h => keep(h) && (chord === null || h[0] * chord < c - 0.02)).forEach(([x, z]) => { const h = new T3.Path(); h.absarc(x, -z, bore, 0, Math.PI * 2, true); s.holes.push(h); });
  const g = new T3.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: seg }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;
}
export const YBAF = [1.87, 2.18, 2.49, 2.98, 3.24, 3.48];
export const baffleGeo = T3 => plain(YBAF.map((y, i) => plateGeo(T3, 0.366, y - 0.004, y + 0.004, 0.0156, undefined, i % 2 ? 1 : -1, 5)));
export const tieGeo = T3 => plain([0.28, 1.29, 1.85, 4.43, 5.0, 6.0].flatMap(a => { const p = [0.359 * Math.cos(a), 0.359 * Math.sin(a)]; return [cylY(T3, 0.005, YB + TT - 0.01, 3.50, 8).translate(p[0], 0, p[1])]; }));
export const tubeGeo = T3 => { const seg = 12, o = new T3.CylinderGeometry(E.do / 2, E.do / 2, E.L, seg, 1, true), i = flip(new T3.CylinderGeometry(E.di / 2, E.di / 2, E.L, seg, 1, true)), r = [1, -1].map(s => { const g = new T3.RingGeometry(E.di / 2, E.do / 2, seg, 1); g.rotateX(-s * Math.PI / 2); g.translate(0, s * E.L / 2, 0); return g; }); return plain([o, i, ...r]).translate(0, YB + E.L / 2, 0); };
const sheet1 = (T3, a, b) => plain([plateGeo(T3, 0.382, a, b, 0.0151, undefined, null, 8), rY(T3, 0.372, RF, a, b, 0, 0, 64)]);
export const sheetGeo = T3 => ({ top: sheet1(T3, YT - TT, YT - 0.0005), bot: sheet1(T3, YB + 0.0005, YB + TT) });
export const topBonnet = T3 => plain([wall(T3, 0, WS, [[YT + 0.055, RS], ...headUp(RS, YBT, HD)], [{ o: [0, YOUT, 0], d: [1, 0, 0], r: ROUT }]), rY(T3, RS, RF, YT + 0.005, YT + 0.057, 0, 0, 64),
  rX(T3, ROUT, ROUT + 0.010, 0.315, XO1 - 0.03, YOUT), rX(T3, ROUT, FO, XO1 - 0.034, XO1 - 0.002, YOUT), ...[1, -1].map(s => new T3.TorusGeometry(0.035, 0.009, 8, 20).translate(0.10 * s, YBT + HD + 0.032, 0))]);
export const botBonnet = T3 => plain([wall(T3, 0, WS, [...headDn(RS, YBB, HD), [YB - 0.055, RS]], [{ o: [0, 1.4, 0], d: [0, -1, 0], r: RIN }]), rY(T3, RS, RF, YB - 0.057, YB - 0.005, 0, 0, 64),
  rY(T3, RIN, RIN + 0.008, YNB + 0.024, YBB - HD + 0.018, 0), rY(T3, RIN, FI, YNB + 0.002, YNB + 0.028, 0)]);
export const boltGeo = T3 => ({ top: plain(boltsY(T3, YT - TT - 0.03, YT + 0.09, 0.442, 28, 0.010)), bot: plain(boltsY(T3, YB - 0.09, YB + TT + 0.03, 0.442, 28, 0.010)), sheet: plain(boltsY(T3, 0, 0.001, 0.442, 1, 0.001)) });
export const gasketGeo = T3 => ({ top: rY(T3, RS + 0.001, 0.425, YT - 0.0002, YT + 0.0048, 0, 0, 64), bot: rY(T3, RS + 0.001, 0.425, YB - 0.0048, YB + 0.0002, 0, 0, 64) });
// ---------- pipes between column and reboiler ----------
export const outSpool = T3 => plain([rX(T3, ROUT, ROUT + 0.010, XO1 + 0.02, XO2 - 0.06, YOUT), rX(T3, ROUT, FO, XO1 + 0.002, XO1 + 0.034, YOUT), rX(T3, ROUT, FO, XO2 - 0.046, XO2 - 0.012, YOUT), ...boltsXx(T3, XO1 - 0.06, XO1 + 0.06, FO - 0.022, 16, 0.009, YOUT), ...boltsXx(T3, XO2 - 0.072, XO2 - 0.012, FO - 0.022, 16, 0.009, YOUT)]);
export const outStub = T3 => plain([rX(T3, ROUT, ROUT + 0.010, XO2 + 0.03, XC - Math.sqrt(RC * RC) + 0.03, YOUT), rX(T3, ROUT, FO, XO2 + 0.012, XO2 + 0.046, YOUT)]);
export const inSpool = T3 => plain([hollow(T3, [[0, YNB - 0.026, 0], [0, YIN, 0], [XI1 - 0.028, YIN, 0]], RIN, RIN + 0.008, 0.20), rY(T3, RIN, FI, YNB - 0.028, YNB - 0.002, 0), rX(T3, RIN, FI, XI1 - 0.028, XI1 - 0.002, YIN), ...boltsY(T3, YNB - 0.05, YNB + 0.05, FI - 0.018, 12, 0.008), ...boltsXx(T3, XI1 - 0.05, XI1 + 0.05, FI - 0.018, 12, 0.008, YIN)]);
export const inPipe = T3 => plain([rX(T3, RIN, FI, XIB + 0.012, XIB + 0.038, YIN), hollow(T3, [[XIB + 0.030, YIN, 0], [XSUMP, YIN, 0], [XSUMP, YC0 - HC * Math.sqrt(1 - (0.38 / RC) ** 2) + 0.012, 0]], RIN, RIN + 0.008, 0.20)]);
export const throttleGeo = T3 => ({ body: plain([rX(T3, RIN, RIN + 0.030, XTV - 0.10, XTV + 0.10, YIN), ...[[XI1 + 0.002, XI1 + 0.028], [XIB - 0.038, XIB - 0.012]].map(([a, b]) => rX(T3, RIN, FI, a, b, YIN)), rX(T3, RIN, RIN + 0.008, XI1 + 0.02, XTV - 0.09, YIN), rX(T3, RIN, RIN + 0.008, XTV + 0.09, XIB - 0.03, YIN), cylY(T3, 0.055, YIN + RIN + 0.02, YIN + RIN + 0.14, 20).translate(XTV, 0, 0), cylY(T3, 0.030, YIN + RIN + 0.12, YIN + RIN + 0.20, 16).translate(XTV, 0, 0)]),
  disc: cylX(T3, RIN - 0.003, -0.010, 0.010, 40), wheel: plain([new T3.TorusGeometry(0.085, 0.009, 8, 28).rotateX(Math.PI / 2).translate(XTV, YIN + RIN + 0.21, 0), boxG(T3, 0.17, 0.008, 0.014, [XTV, YIN + RIN + 0.21, 0]), cylY(T3, 0.008, YIN - 0.10, YIN + RIN + 0.22, 8).translate(XTV, 0, 0)]) });
export const dumpGeo = T3 => plain([tube(T3, [[XTEE, YIN, -RIN * 0.9], [XTEE, YIN, -0.86], [XBOT, YIN, -0.86], [XBOT, 0.45, -0.86]], 0.033, 16)]);
export const ZDV = -0.48;
// ---------- column base ----------
export const colST = [...headDn(RC, YC0, HC, 14), [YC1, RC]];
export const columnGeo = T3 => plain([wall(T3, XC, WC, colST, [{ o: [XC, YOUT, 0], d: [-1, 0, 0], r: ROUT }, { o: [XSUMP, 1.75, 0], d: [0, -1, 0], r: RIN }, { o: [XBOT, 1.75, 0], d: [0, -1, 0], r: LN.bot.r }], 112), rY(T3, RC, RC + 0.05, YC1 - 0.02, YC1, XC, 0, 80)]);
export const skirtGeo = T3 => plain([wall(T3, XC, 0.012, [[0.02, RC + 0.016], [YC0 - 0.02, RC + 0.016]], [{ o: [XC, YIN, 0], d: [-1, 0, 0], r: 0.17 }, { o: [XTEE, YIN, 0], d: [0, 0, -1], r: 0.001 }, { o: [XBOT, 0.42, 0], d: [0, 0, -1], r: 0.10 }], 180), rX(T3, 0.150, 0.205, XC - RC - 0.045, XC - RC + 0.030, YIN), rY(T3, RC - 0.02, RC + 0.13, 0, 0.022, XC, 0, 64)]);
export function weirGeo(T3) { const d = XBAF - XC, w = y => Math.sqrt(Math.max(0, (y >= YC0 ? RC : RC * Math.sqrt(Math.max(0, 1 - ((YC0 - y) / HC) ** 2))) ** 2 - d * d)) - 0.002, s = new T3.Shape(), y0 = YC0 - HC * Math.sqrt(1 - (d / RC) ** 2) + 0.004, n = 14, P = Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (YC0 - y0) * i / n; return [w(y), y]; }); s.moveTo(-P[0][0], y0); P.forEach(([a, y]) => s.lineTo(a, y)); s.lineTo(w(YWEIR), YWEIR); s.lineTo(-w(YWEIR), YWEIR); [...P].reverse().forEach(([a, y]) => s.lineTo(-a, y)); const g = new T3.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(XBAF, 0, 0); return g; }
export const PAN = { z0: -0.72, z1: -0.40, y: 4.88, x: XC - 0.34, z: -0.55 };
export function trayGeo(T3) {
  const s = new T3.Shape(), R = RC - 0.003, a = Math.acos(0.47 / R); s.absarc(0, 0, R, Math.PI / 2 - a + 2 * a, Math.PI / 2 - a + 2 * Math.PI); s.closePath(); for (let i = -4; i <= 4; i++) for (let j = -3; j <= 5; j++) { const x = i * 0.14, z = j * 0.115; if (Math.hypot(x, z) < 0.66 && z > -0.38) { const h = new T3.Path(); h.absarc(x, -z, 0.022, 0, 2 * Math.PI, true); s.holes.push(h); } }
  const g = new T3.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2); g.translate(XC, 5.25, 0);
  const w = 2 * Math.sqrt(R * R - 0.47 * 0.47), v = z => 2 * Math.sqrt(R * R - z * z), seg = (z, y, t) => { const q = new T3.Shape(), b = Math.acos(-z / R); q.absarc(0, 0, R, Math.PI / 2 - b, Math.PI / 2 + b); q.closePath(); const e = new T3.ExtrudeGeometry(q, { depth: t, bevelEnabled: false, curveSegments: 20 }); e.rotateX(-Math.PI / 2); e.translate(XC, y, 0); return e; };
  return plain([g, boxG(T3, w, 0.40, 0.008, [XC, 5.10, -0.47]), seg(PAN.z1, PAN.y, 0.008), boxG(T3, v(PAN.z1), 0.12, 0.008, [XC, PAN.y + 0.06, PAN.z1]), rY(T3, 0.055, 0.061, 3.45, PAN.y + 0.004, PAN.x, PAN.z, 20)]);
}
// liquid in the column base: side −1 = reboiler side of the baffle, +1 = bottom product side
export function sumpGeo(T3, side) {
  const Y = [...headDn(RC, YC0, HC, 9).map(h => h[0]), 2.4, 3.1, YT + 0.5], n = 40, d = XBAF - XC, r = y => (y >= YC0 ? RC : RC * Math.sqrt(Math.max(0, 1 - ((YC0 - y) / HC) ** 2))) - 0.004, g = new T3.BufferGeometry(), m = Y.length, pos = new Float32Array((m * (n + 1) + 1) * 3), idx = [];
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const c = m * (n + 1); for (let k = 0; k < n; k++) idx.push(c, (m - 1) * (n + 1) + k + 1, (m - 1) * (n + 1) + k);
  g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setIndex(idx);
  const x0 = side < 0 ? d - 0.004 : d + 0.016, set = y1 => { Y.forEach((yy, i) => { const y = Math.min(yy, y1), R = Math.max(0, r(y)), h = side < 0 ? Math.min(R, x0) : Math.min(R, x0), a0 = side < 0 ? Math.acos(R > 0 ? h / R : 1) : -Math.acos(R > 0 ? h / R : 1), span = side < 0 ? 2 * Math.PI - 2 * a0 : -2 * a0; for (let k = 0; k <= n; k++) { const o = (i * (n + 1) + k) * 3, last = k === n; const a = last ? a0 : a0 + span * k / (n - 1); pos[o] = XC + R * Math.cos(a); pos[o + 1] = y; pos[o + 2] = -R * Math.sin(a) * (side < 0 ? 1 : 1); } }); pos.set([XC + side * -0 + (side < 0 ? -0.2 : 0.4), y1, 0], c * 3); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
  set(YT); return { g, set };
}
export const gaugeGeo = T3 => { const x = XC - 0.30, z = 0.86, a = 2.2, b = 4.62, zc = Math.sqrt((RC + WC) ** 2 - 0.3 ** 2) - 0.02; return { x, z, a, b, pipe: plain([[a, -0.09], [b, 0.09]].flatMap(([y, s]) => [tube(T3, [[x, y, zc], [x, y, z], [x, y - s, z]], 0.013, 10), boxG(T3, 0.045, 0.045, 0.045, [x, y, z - 0.05])])), frame: boxG(T3, 0.05, b - a - 0.05, 0.034, [x, (a + b) / 2, z]) }; };
// ---------- supports ----------
export const frameGeo = T3 => plain([...[1, -1].flatMap(s => [...[-0.52, 0.52].map(x => boxG(T3, 0.07, 2.12, 0.07, [x, 1.06, s * 0.60])), boxG(T3, 1.11, 0.09, 0.07, [0, 2.165, s * 0.60]), boxG(T3, 0.16, 0.02, 0.70 - RS - WS, [0, 2.225, s * (RS + WS + (0.70 - RS - WS) / 2)]), ...[-0.06, 0.06].map(x => { const q = new T3.Shape(); q.moveTo(0, 0); q.lineTo(0.22, 0); q.lineTo(0, 0.20); q.closePath(); const g = new T3.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false }); g.rotateY(-s * Math.PI / 2); g.translate(x + s * 0.006, 2.235, s * (RS + WS - 0.004)); return g; })]), ...[-0.52, 0.52].map(x => boxG(T3, 0.06, 0.06, 1.13, [x, 2.09, 0])), ...[-0.52, 0.52].flatMap(x => [1, -1].map(s => boxG(T3, 0.18, 0.02, 0.18, [x, 0.01, s * 0.60])))]);
// ---------- utility lines ----------
const run = (T3, k, z0) => { const { x, y, r } = LN[k], R = r + 0.007, all = [[z0, ZB + 0.012], [ZB - 0.012, ZV1 + 0.11], [ZV1 - 0.11, ZV2 + 0.11], [ZV2 - 0.11, ZC + 0.12], [ZC - 0.12, ZE]]; return all.flatMap(([a, b]) => [cylZ(T3, R, b, a, x, y), flZ(T3, x, y, b, R), ...(a === z0 ? [] : [flZ(T3, x, y, a, R)])]); };
export const YPOT = 0.36, ZPP = 0.0;
export const lineGeo = (T3, k) => plain(k === 'steam' ? [...run(T3, k, 0), tube(T3, [[-0.54, YST, 0], [XS, YST, 0], [XS, LN.steam.y, 0], [XS, LN.steam.y, -0.02]], 0.084, 20), cylY(T3, 0.046, YST + 0.05, YST + 0.16, 20).translate(XS, 0, 0), rX(T3, 0.077, 0.132, -0.542, -0.522, YST)]
  : k === 'cond' ? run(T3, k, -0.09) : [...run(T3, k, 0), tube(T3, [[XBOT, YC0 - HC * Math.sqrt(1 - (0.38 / RC) ** 2) + 0.02, 0], [XBOT, LN.bot.y, 0], [XBOT, LN.bot.y, -0.02]], LN.bot.r + 0.007, 18)]);
export const potGeo = T3 => plain([tube(T3, [[-0.50, YCD, 0], [XP, YCD, 0], [XP, 1.10, 0]], 0.033, 16), rX(T3, 0.026, 0.081, -0.502, -0.482, YCD), cylY(T3, 0.11, YPOT, 1.10, 32).translate(XP, 0, 0), new T3.SphereGeometry(0.11, 28, 12).scale(1, 0.45, 1).translate(XP, 1.10, 0), new T3.SphereGeometry(0.11, 28, 12).scale(1, 0.45, 1).translate(XP, YPOT, 0), ...[0.8, 2.4, 4.7].map(a => boxG(T3, 0.03, 0.36, 0.03, [XP + 0.095 * Math.cos(a), 0.18, 0.095 * Math.sin(a)])), boxG(T3, 0.03, 0.46, 0.05, [XP - 0.15, 0.74, 0]), ...[0.54, 0.94].map(y => cylX(T3, 0.008, XP - 0.15, XP - 0.09, 8).translate(0, y, 0)), tube(T3, [[XP, 1.12, -0.06], [XP, 1.80, -0.06], [XP, 1.82, -0.08], [XP, 1.82, -0.17], [XP + 0.02, 1.82, -0.19], [-0.32, 1.82, -0.19]], 0.010, 8)]);
const gate = (T3, x, y, z, r) => { const b = Math.max(0.045, r + 0.02), h = b + 0.09 + r; return { body: [cylZ(T3, b, z - 0.095, z + 0.095, x, y, 18), cylY(T3, b * 0.72, y, y + b + 0.05, 16).translate(x, 0, z), cylY(T3, 0.010, y, y + h + 0.05, 8).translate(x, 0, z)], wheel: [new T3.TorusGeometry(0.055 + r * 0.7, 0.008, 8, 24).rotateX(Math.PI / 2).translate(x, y + h + 0.05, z), boxG(T3, 0.11 + r * 1.4, 0.008, 0.012, [x, y + h + 0.05, z])] }; };
export const wheelY = k => LN[k].y + Math.max(0.045, LN[k].r + 0.02) + 0.14 + LN[k].r;
export const valvesGeo = T3 => { const v = [...Object.values(LN).flatMap(({ x, y, r }) => [ZV1, ZV2].map(z => gate(T3, x, y, z, r))), gate(T3, XTEE, YIN, ZDV, 0.026)]; return { body: plain(v.flatMap(q => q.body)), wheel: plain(v.flatMap(q => q.wheel)) }; };
export const controlGeo = T3 => plain(Object.values(LN).flatMap(({ x, y, r }) => { const b = Math.max(0.045, r + 0.015); return [new T3.SphereGeometry(b, 18, 12).translate(x, y, ZC), cylZ(T3, b * 0.7, ZC - 0.11, ZC + 0.11, x, y), cylY(T3, 0.012, y, y + b + 0.13, 8).translate(x, 0, ZC), cylY(T3, 0.085, y + b + 0.12, y + b + 0.165, 24).translate(x, 0, ZC), new T3.SphereGeometry(0.085, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(x, y + b + 0.165, ZC)]; }));
export const reliefGeo = T3 => plain([rY(T3, 0.040, 0.095, YST + 0.16, YST + 0.20, XS), cylY(T3, 0.052, YST + 0.20, YST + 0.52, 22).translate(XS, 0, 0), cylY(T3, 0.040, YST + 0.52, YST + 0.76, 20).translate(XS, 0, 0), cylY(T3, 0.020, YST + 0.76, YST + 0.82, 12).translate(XS, 0, 0), tube(T3, [[XS, YST + 0.36, 0], [XS - 0.18, YST + 0.36, 0], [XS - 0.18, YST + 1.75, 0]], 0.052, 18)]);
// spectacle blinds: ring in the joint, blank plate outside; the outlet and inlet blinds lie in the plane x = const
export const BL = { steam: 2 * (LN.steam.r + 0.030) + 0.05, cond: 2 * (LN.cond.r + 0.030) + 0.05, inlet: 2 * (RIN + 0.036) + 0.05, outlet: 2 * (ROUT + 0.050) + 0.05 };
export const oneBlind = (T3, k) => { const d = BL[k]; if (k === 'steam' || k === 'cond') { const { x, y, r } = LN[k], R = r + 0.030; return plain([ringZ(T3, r, R, ZB - 0.010, ZB + 0.010, x, y), cylZ(T3, R, ZB - 0.010, ZB + 0.010, x - d, y, 28), boxG(T3, d - 2 * R + 0.03, 0.035, 0.014, [x - d / 2, y, ZB])]); }
  const [x, y, r, R] = k === 'inlet' ? [XIB, YIN, RIN, RIN + 0.036] : [XO2, YOUT, ROUT, ROUT + 0.050], s = k === 'inlet' ? 1 : 1; return plain([rX(T3, r, R, x - 0.010, x + 0.010, y), cylX(T3, R, x - 0.010, x + 0.010, 36).translate(0, y, s * d), boxG(T3, 0.014, 0.05, d - 2 * R + 0.04, [x, y, s * d / 2])]); };
export const blankGeo = T3 => plain([cylX(T3, FO, XO2 - 0.046, XO2 - 0.012, 40).translate(0, YOUT, 0), ...boltsXx(T3, XO2 - 0.075, XO2 + 0.075, FO - 0.022, 16, 0.009, YOUT)]);       // blank flange that holds the outlet blind while the pipe length is out
// small valves: [id, [x, y, z], direction]
export const TAPS = [['topV', [0, YBT + HD + 0.008, 0], [0, 1, 0]], ['shV', [RS + WS, YREV, 0], [1, 0, 0]], ['shD', [0.30, YB + TT + 0.035, 0.245], [0.62, 0, 0.785]], ['spD', [0.10, YIN - RIN - 0.006, 0], [0, -1, 0]], ['inD', [XIB + 0.09, YIN - RIN - 0.006, 0], [0, -1, 0]], ['potB', [XP, YPOT - 0.05, 0], [0, -1, 0]], ['stF', [XS, LN.steam.y - LN.steam.r - 0.005, -0.40], [0, -1, 0]], ['botD', [XBOT, LN.bot.y - 0.055, -0.92], [0, -1, 0]], ...Object.entries(LN).map(([k, { x, y, r }]) => ['b_' + k, [x, y - r - 0.005, (ZV1 + ZV2) / 2], [0, -1, 0]])];
export function tapGeo(T3, [, p, d]) {
  const q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), new T3.Vector3(...d)), put = g => { g.applyQuaternion(q); g.translate(...p); return g; };
  return { pipe: put(cylY(T3, 0.013, -0.012, 0.12, 10)), valve: put(plain([cylY(T3, 0.024, 0.045, 0.095, 12), boxG(T3, 0.012, 0.010, 0.08, [0.028, 0.07, 0.03])])), cap: put(cylY(T3, 0.019, 0.12, 0.145, 8)), end: p.map((v, i) => v + d[i] * 0.13) };
}
// ---------- magnified tube: diameter about eleven times, height as drawn ----------
export const BT = { x: -1.72, z: 0.62, r: 0.145 };
export const bigTube = T3 => { const a = Math.PI * 0.6, s = -0.40 + a / 2, C = r => new T3.CylinderGeometry(r, r, E.L, 40, 1, true, s, 2 * Math.PI - a), o = C(BT.r + 0.022), i = flip(C(BT.r)); const cap = [1, -1].map(q => { const g = new T3.RingGeometry(BT.r, BT.r + 0.022, 40, 1, s - Math.PI / 2, 2 * Math.PI - a); g.rotateX(-Math.PI / 2); g.translate(0, q * E.L / 2, 0); return g; }); return plain([o, i, ...cap]).translate(BT.x, YB + E.L / 2, BT.z); };
export const bigStand = T3 => plain([cylY(T3, 0.24, 0, 0.03, 40).translate(BT.x, 0, BT.z), cylY(T3, 0.030, 0.03, YB - 0.01, 16).translate(BT.x, 0, BT.z), cylY(T3, BT.r + 0.03, YB - 0.03, YB - 0.002, 40).translate(BT.x, 0, BT.z)]);
// ---------- job equipment ----------
export const cartGeo = T3 => plain([boxG(T3, 0.70, 0.04, 0.80, [0, 0.20, 0]), ...[-0.28, 0.28].flatMap(x => [-0.33, 0.33].map(z => cylX(T3, 0.075, x - 0.025, x + 0.025, 18).translate(0, 0.075, z))), ...[-0.24, 0.24].flatMap(x => [-0.24, 0.24].map(z => boxG(T3, 0.05, 0.36, 0.05, [x, 0.40, z]))), rY(T3, 0.27, 0.36, 0.56, 0.60, 0, 0, 40)]);
export const panGeo = T3 => plain([wall(T3, 0, 0.006, [[1.02, 0.05], [1.30, 0.46], [1.47, 0.46]], [], 40), pipeY(T3, 0.040, 0.050, 0.90, 1.03, 0), tube(T3, [[0, 0.90, 0], [0, 0.06, 0.02], [0, 0.05, 0.75], [-0.5, 0.05, 1.45]], 0.048, 12), ...[0.6, 2.7, 4.4].map(a => boxG(T3, 0.03, 1.28, 0.03, [0.42 * Math.cos(a), 0.64, 0.42 * Math.sin(a)]))]);
export const LANCE = HOLES.find(h => Math.abs(h[0] - 0.0938) < 1e-3 && h[1] === 0);
export const lanceGeo = T3 => ({ rod: plain([cylY(T3, 0.0075, 0, 2.6, 10), new T3.SphereGeometry(0.010, 12, 8)]), stand: plain([rY(T3, 0.0095, 0.045, YT + 0.30, YT + 0.36, LANCE[0], 0, 20), boxG(T3, 0.98, 0.04, 0.04, [0, YT + 0.33, 0.07]), ...[-0.47, 0.47].map(x => boxG(T3, 0.04, 0.33, 0.04, [x, YT + 0.165, 0.07])), boxG(T3, 0.10, 0.04, 0.09, [LANCE[0], YT + 0.33, 0.035])]) });
