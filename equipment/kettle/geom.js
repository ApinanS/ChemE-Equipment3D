// Geometry of the kettle reboiler. Axis along x: tubesheet face on the shell side at x = 0, channel towards −x, U-bends towards +x. y up, z to the viewer. Metres.
// From Ex 19.12: tubes 30/25 mm, 26 U-tubes of 4.8 m on a 45 mm square pitch, 420 mm bundle, 840 mm shell, 500 mm liquid. Everything else is the author's.
import * as M from './model.js';
import { cylX, cylY, ringX, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const E = M.EX;
export const Y0 = 1.10, YB = Y0 + M.YC, YS = Y0 + E.Ds / 2, RS = E.Ds / 2, RP = 0.22, TW = 0.012;          // inside bottom of the shell; bundle axis; shell axis; shell and port radius; wall
export const HOLES = M.ROWS.flatMap(([y, k]) => [-1, 1].flatMap(s => Array.from({ length: k }, (_, i) => [y / 1000, s * (i + 0.5) * E.pt])));   // 26 upper holes [y, z]; the lower half is the mirror image
export const LSt = (E.Lt - HOLES.reduce((a, [y]) => a + Math.PI * y, 0) / HOLES.length) / 2;             // straight leg that makes the average tube 4.8 m long
export const XE = LSt + 0.18 + E.do / 2, XC0 = 0.16, XC1 = 0.72, XH = 2.72, XEnd = XH + 0.22, TS = 0.05;   // end of the bundle; cone; start and end of the rear head; tubesheet thickness
export const XPL = [0.42, 0.95, 1.48, 2.02], XJ = -TS, XF = -0.52, XN = -0.29, XV = 1.75, XR = 2.36, XI = 1.215, XD = 2.60, XT = 0.98;   // support plates; channel; nozzles: steam/condensate, vapour, relief, feed, blowdown, shell vent
export const YVT = 2.19, YRL = 2.12, YFB = 0.90, YST = 1.78, YCB = 0.90;                                 // nozzle face heights
export const YL = { steam: 2.12, vap: 2.55, rel: 2.44, feed: 0.62, blow: 0.42, cond: 0.36 };              // line heights
export const ZB = -0.80, ZV1 = -1.05, ZV2 = -1.55, ZC = -2.05, ZE = -2.45, XP = -0.29, ZP = -0.42;       // blinds, first and second valve, control valve, end of the lines; condensate pot
export { cylX, cylY, ringX, ringY, at, group, mergeGeometries };

export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export const plain = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export const cylZ = (T3, r, z0, z1, x, y, seg = 20) => { const g = new T3.CylinderGeometry(r, r, z1 - z0, seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
export const ringZ = (T3, ri, ro, z0, z1, x, y, seg = 28) => { const g = ringX(T3, ri, ro, z0, z1, seg); g.rotateY(-Math.PI / 2); g.translate(x, y, 0); return g; };
export function tube(T3, pts, r, seg = 14) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}

// ---------- shell: stations [x, centre y, inside radius], wall outwards; cells inside a nozzle bore are left out ----------
const head = n => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [XH + (XEnd - XH) * Math.sin(a), YS, Math.max(1e-3, RS * Math.cos(a))]; });
export const STN = [[0.055, YB, RP], [XC0, YB, RP], [XC1, YS, RS], [XH, YS, RS], ...head(14).slice(1)];
export const secAt = x => { for (let i = 1; i < STN.length; i++) if (x <= STN[i][0]) { const [a, b] = [STN[i - 1], STN[i]], u = (x - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } return [YS, 0]; };
const BORES = [[XV, 1, 0.077], [XR, 1, 0.039], [XI, -1, 0.026], [XD, -1, 0.026], [XT, 1, 0.013]];
export function shellGeo(T3) {
  const xs = new Set(STN.map(s => s[0])); BORES.forEach(([x, , r]) => { for (let k = -7; k <= 7; k++) xs.add(+(x + k * r / 6).toFixed(5)); }); const X = [...xs].sort((a, b) => a - b), n = 120, pos = [], nor = [];
  const P = (x, k, t) => { const [cy, r] = secAt(x), a = k / n * 2 * Math.PI, R = r + t * (r > 0.01 ? 1 : 0); return [x + (x >= XEnd - 1e-6 ? t : 0), cy + R * Math.cos(a), R * Math.sin(a)]; };
  const cut = (i, k) => { const x = (X[i] + X[i + 1]) / 2, [, r] = secAt(x), a = (k + 0.5) / n * 2 * Math.PI, z = r * Math.sin(a), c = Math.cos(a); return BORES.some(([bx, s, br]) => s * c > 0 && Math.hypot(x - bx, z) < br); };
  const tri = (...v) => v.forEach(p => pos.push(...p)), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < X.length - 1; i++) for (let k = 0; k < n; k++) { if (cut(i, k)) continue; const a = X[i], b = X[i + 1];
    quad(P(a, k, TW), P(a, k + 1, TW), P(b, k + 1, TW), P(b, k, TW)); quad(P(a, k, 0), P(b, k, 0), P(b, k + 1, 0), P(a, k + 1, 0)); }
  for (let k = 0; k < n; k++) quad(P(X[0], k, 0), P(X[0], k + 1, 0), P(X[0], k + 1, TW), P(X[0], k, TW));
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function liquidGeo(T3) {                                       // liquid up to a level; set(level) moves the vertices
  const X = [0.03, 0.055, XC0, 0.30, 0.44, 0.58, XC1, 1.2, 1.7, 2.2, ...head(8).map(h => h[0])], n = 48, m = X.length, g = new T3.BufferGeometry(), pos = new Float32Array((m * (n + 1) + 1) * 3), idx = [];
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } const c = m * (n + 1); for (let k = 0; k < n; k++) idx.push(c, k + 1, k);
  g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setIndex(idx);
  const set = z => { const y = Y0 + z; X.forEach((x, i) => { const [cy, r0] = secAt(x), r = Math.max(0, r0 - 0.003); for (let k = 0; k <= n; k++) { const a = k / n * 2 * Math.PI, o = (i * (n + 1) + k) * 3, yy = cy + r * Math.cos(a), t = Math.min(yy, y), w = yy > y ? Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)) : Math.abs(r * Math.sin(a)); pos[o] = x; pos[o + 1] = t; pos[o + 2] = yy > y ? Math.max(-w, Math.min(w, r * Math.sin(a))) : r * Math.sin(a); } }); pos.set([X[0], Math.min(YB, y), 0], c * 3); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
  set(E.zl); return { g, set };
}
// ---------- flanges and nozzles ----------
export const boltsC = (T3, x0, x1, R, n, rb, cy) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return cylX(T3, rb, x0, x1, 6).translate(0, cy + R * Math.cos(a), R * Math.sin(a)); });
const flY = (T3, x, y, z, ri, s, big = 1) => { const ro = ri * 1.0 + 0.055 * big, R = ro - 0.018, n = ri > 0.05 ? 8 : 4; return [ringY(T3, ri, ro, Math.min(y, y - s * 0.020), Math.max(y, y - s * 0.020), 28).translate(x, 0, z), ...Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return cylY(T3, 0.007, y - 0.03, y + 0.03, 6).translate(x + R * Math.cos(a), 0, z + R * Math.sin(a)); })]; };
const flZ = (T3, x, y, z, ri) => { const ro = ri + 0.055; return ringZ(T3, ri, ro, z - 0.010, z + 0.010, x, y, 26); };
const noz = (T3, x, y0, y1, r) => { const s = Math.sign(y1 - y0); return [ringY(T3, r, r + 0.007, Math.min(y0, y1), Math.max(y0, y1), 28).translate(x, 0, 0), ...flY(T3, x, y1, 0, r, s)]; };
export const shellNozzles = T3 => plain([...noz(T3, XV, Y0 + 0.832, YVT, 0.077), ...noz(T3, XR, Y0 + 0.836, YRL, 0.039), ...noz(T3, XI, Y0 + 0.004, YFB, 0.026), ...noz(T3, XD, Y0 + 0.004, YFB, 0.026), ringX(T3, RP + 0.001, 0.30, 0.008, 0.058, 64).translate(0, YB, 0)]);
export const channelGeo = T3 => ({ body: plain([ringX(T3, RP, RP + 0.012, XF + 0.05, XJ - 0.05, 64).translate(0, YB, 0), ringX(T3, RP, 0.30, XJ - 0.052, XJ - 0.004, 64).translate(0, YB, 0), ringX(T3, RP, 0.30, XF + 0.002, XF + 0.05, 64).translate(0, YB, 0), ...noz(T3, XN, YB + 0.215, YST, 0.077), ...noz(T3, XN, YB - 0.215, YCB, 0.026)]),
  part: boxG(T3, XJ - XF - 0.004, 0.012, 2 * RP - 0.002, [(XJ + XF) / 2, YB, 0]), cover: plain([cylX(T3, 0.30, XF - 0.055, XF - 0.004, 64).translate(0, YB, 0), new T3.TorusGeometry(0.030, 0.008, 8, 20).translate(XF - 0.03, YB + 0.325, 0)]) });
export const boltGeo = T3 => ({ front: plain(boltsC(T3, XF - 0.075, XF + 0.075, 0.272, 20, 0.0095, YB)), rear: plain(boltsC(T3, XJ - 0.078, 0.082, 0.272, 20, 0.0095, YB)) });
export const gasketGeo = T3 => ({ front: ringX(T3, RP + 0.001, 0.252, XF - 0.0045, XF + 0.0025, 64).translate(0, YB, 0), rear: plain([[XJ - 0.0045, XJ + 0.0005], [-0.0005, 0.0085]].map(([a, b]) => ringX(T3, RP + 0.001, 0.252, a, b, 64).translate(0, YB, 0))) });

// ---------- bundle ----------
const ALLH = HOLES.flatMap(([y, z]) => [[y, z], [-y, z]]);
export function plateGeo(T3, R, x0, x1, bore, seg = 12) { const s = new T3.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2); ALLH.forEach(([y, z]) => { const h = new T3.Path(); h.absarc(-z, y, bore, 0, Math.PI * 2, true); s.holes.push(h); }); const g = new T3.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: seg }); g.rotateY(Math.PI / 2); g.translate(x0, YB, 0); return g; }
export function uTube(T3, y, r, x0 = -TS - 0.003, seg = 16) {           // one U-tube of half height y: two legs and the bend
  const c = new T3.CatmullRomCurve3([[0, 0, 0], [1, 0, 0]].map(p => new T3.Vector3(...p))); c.getPoint = u => { const a = Math.PI * u - Math.PI / 2; return new T3.Vector3(LSt + y * Math.cos(a), YB + y * Math.sin(a), 0); };
  return plain([cylX(T3, r, x0, LSt, seg, true).translate(0, YB + y, 0), cylX(T3, r, x0, LSt, seg, true).translate(0, YB - y, 0), new T3.TubeGeometry(c, y > 0.1 ? 22 : 14, r, seg, false)]);
}
export const tieGeo = T3 => plain([[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => { const y = YB + a * 0.140, z = b * 0.147; return [cylX(T3, 0.005, -0.02, XPL[3] + 0.03, 8).translate(0, y, z), ...XPL.map((x, i) => cylX(T3, 0.008, i ? XPL[i - 1] + 0.006 : 0.002, x - 0.006, 10).translate(0, y, z)), cylX(T3, 0.010, XPL[3] + 0.006, XPL[3] + 0.018, 6).translate(0, y, z)]; }));
export const skidGeo = T3 => plain([1, -1].map(s => boxG(T3, XPL[3] + 0.10, 0.014, 0.022, [(XPL[3] + 0.12) / 2, Y0 + 0.0175, s * 0.075])));
export const railGeo = T3 => plain([1, -1].flatMap(s => [boxG(T3, 2.1, 0.006, 0.030, [1.12, Y0 + 0.008, s * 0.080]), boxG(T3, 0.05, 0.012, 0.215, [XPL[3], Y0 + 0.328, s * 0.298]), boxG(T3, 0.05, 0.07, 0.012, [XPL[3], Y0 + 0.30, s * 0.392])]));
export const baffleGeo = T3 => plain([boxG(T3, 0.34, 0.005, 0.10, [XI, Y0 + 0.020, 0])]);

// ---------- supports, instruments ----------
export const saddleGeo = T3 => plain([0.86, 2.36].flatMap(x => [...[-0.24, 0, 0.24].map(z => { const h = YS - Math.sqrt((RS + TW) ** 2 - z * z) - 0.60; return boxG(T3, 0.14, h, 0.012, [x, 0.60 + h / 2, z]); }), (() => { const s = new T3.Shape(), n = 20, R = RS + TW; s.moveTo(-0.33, 0.62 - YS); s.lineTo(0.33, 0.62 - YS); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + 0.86 - i / n * 1.72; s.lineTo(R * Math.cos(a), R * Math.sin(a)); } const g = new T3.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - 0.006, YS, 0); return g; })(), boxG(T3, 0.18, 0.02, 0.70, [x, 0.61, 0])]));
export const pierGeo = T3 => plain([0.86, 2.36].map(x => boxG(T3, 0.26, 0.60, 0.80, [x, 0.30, 0])));
export function levelGeo(T3) {                                        // bridle with a gauge glass on the rear head
  const x = XEnd + 0.20, a = Y0 + 0.13, b = Y0 + 0.71; return { pipe: plain([tube(T3, [[XEnd - 0.03, a, 0.10], [x, a, 0.10], [x, a - 0.07, 0.10]], 0.013), tube(T3, [[XEnd - 0.03, b, 0.10], [x, b, 0.10], [x, b + 0.07, 0.10]], 0.013), boxG(T3, 0.045, 0.045, 0.045, [XEnd + 0.09, a, 0.10]), boxG(T3, 0.045, 0.045, 0.045, [XEnd + 0.09, b, 0.10])]), frame: boxG(T3, 0.034, b - a - 0.05, 0.05, [x, (a + b) / 2, 0.10]), x, a, b };
}
// ---------- process and utility lines ----------
export const LN = { steam: { x: XN, r: 0.077, y: YL.steam }, vap: { x: XV, r: 0.077, y: YL.vap }, rel: { x: XR + 0.17, r: 0.045, y: YL.rel }, feed: { x: XI, r: 0.026, y: YL.feed }, blow: { x: XD, r: 0.026, y: YL.blow }, cond: { x: XP, r: 0.026, y: YL.cond } };
const run = (T3, k, z0, part) => { const { x, y, r } = LN[k], R = r + 0.007, cv = k === 'steam' || k === 'feed' || k === 'cond', all = [[z0, ZB + 0.012], [ZB - 0.012, ZV1 + 0.11], [ZV1 - 0.11, ZV2 + 0.11], [ZV2 - 0.11, cv ? ZC + 0.12 : ZE]]; if (cv) all.push([ZC - 0.12, ZE]); return (part === 'spool' ? all.slice(0, 1) : part === 'rest' ? all.slice(1) : all).flatMap(([a, b]) => [cylZ(T3, R, b, a, x, y), flZ(T3, x, y, b, R), ...(a === z0 ? [] : [flZ(T3, x, y, a, R)])]); };
export const lineGeo = (T3, k, part) => {                            // part: 'spool' = up to the blind, 'rest' = from the blind on
  const { x, y, r } = LN[k], R = r + 0.007, up = { steam: YST, vap: YVT, feed: YFB, blow: YFB }[k], g = run(T3, k, k === 'cond' ? ZP : 0, part);
  if (up !== undefined && part !== 'rest') { const s = Math.sign(y - up); g.push(tube(T3, [[x, up + s * 0.02, 0], [x, y, 0], [x, y, -0.01]], R, 18), ringY(T3, r, r + 0.055, Math.min(up, up + s * 0.02), Math.max(up, up + s * 0.02), 28).translate(x, 0, 0)); }
  return plain(g);
};
export const spoolGeo = T3 => plain([tube(T3, [[XN, YCB - 0.02, 0], [XN, 0.80, 0], [XP, 0.80, ZP]], 0.033, 16), ringY(T3, 0.026, 0.081, YCB - 0.02, YCB, 26).translate(XN, 0, 0)]);   // condensate drop leg
export const eqGeo = T3 => tube(T3, [[XP, 1.10, ZP], [XP, 1.20, ZP], [XN - 0.10, YB - 0.05, ZP], [XN - 0.10, YB - 0.05, -0.22]], 0.013, 10);   // pressure-equalising line
export const potGeo = T3 => plain([cylY(T3, 0.11, YL.cond - 0.06, 1.02, 32).translate(XP, 0, ZP), new T3.SphereGeometry(0.11, 28, 12).scale(1, 0.45, 1).translate(XP, 1.02, ZP), new T3.SphereGeometry(0.11, 28, 12).scale(1, 0.45, 1).translate(XP, YL.cond - 0.06, ZP), cylY(T3, 0.013, 1.04, 1.12, 10).translate(XP, 0, ZP), ...[0.8, 2.4].map(a => boxG(T3, 0.03, 0.32, 0.03, [XP + 0.10 * Math.cos(a), 0.15, ZP + 0.10 * Math.sin(a)])), boxG(T3, 0.03, 0.32, 0.03, [XP, 0.15, ZP - 0.10]), boxG(T3, 0.03, 0.46, 0.05, [XP - 0.15, 0.72, ZP]), ...[0.52, 0.92].map(y => cylX(T3, 0.008, XP - 0.15, XP - 0.09, 8).translate(0, y, ZP))]);
const gate = (T3, x, y, z, r) => { const b = Math.max(0.045, r + 0.02), h = b + 0.09 + r; return { body: [cylZ(T3, b, z - 0.095, z + 0.095, x, y, 18), cylY(T3, b * 0.72, y, y + b + 0.05, 16).translate(x, 0, z), cylY(T3, 0.010, y, y + h + 0.05, 8).translate(x, 0, z)], wheel: [new T3.TorusGeometry(0.055 + r * 0.7, 0.008, 8, 24).rotateX(Math.PI / 2).translate(x, y + h + 0.05, z), boxG(T3, 0.11 + r * 1.4, 0.008, 0.012, [x, y + h + 0.05, z])] }; };
export const wheelY = k => LN[k].y + Math.max(0.045, LN[k].r + 0.02) + 0.14 + LN[k].r;
export const valvesGeo = T3 => { const v = Object.values(LN).flatMap(({ x, y, r }) => [ZV1, ZV2].map(z => gate(T3, x, y, z, r))); return { body: plain(v.flatMap(q => q.body)), wheel: plain(v.flatMap(q => q.wheel)) }; };
export const controlGeo = T3 => plain(['steam', 'feed', 'cond'].flatMap(k => { const { x, y, r } = LN[k], b = Math.max(0.045, r + 0.015); return [new T3.SphereGeometry(b, 18, 12).translate(x, y, ZC), cylZ(T3, b * 0.7, ZC - 0.11, ZC + 0.11, x, y), cylY(T3, 0.012, y, y + b + 0.13, 8).translate(x, 0, ZC), cylY(T3, 0.085, y + b + 0.12, y + b + 0.165, 24).translate(x, 0, ZC), new T3.SphereGeometry(0.085, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(x, y + b + 0.165, ZC)]; }));
export const blindStep = k => 2 * (LN[k].r + 0.030) + 0.05;
export const oneBlind = (T3, k) => { const { x, y, r } = LN[k], R = r + 0.030, d = blindStep(k); return plain([ringZ(T3, r, R, ZB - 0.010, ZB + 0.010, x, y), cylZ(T3, R, ZB - 0.010, ZB + 0.010, x + d, y, 28), boxG(T3, d - 2 * R + 0.03, 0.035, 0.014, [x + d / 2, y, ZB])]); };
export const reliefGeo = T3 => plain([...flY(T3, XR, YRL + 0.022, 0, 0.039, -1), cylY(T3, 0.052, YRL + 0.02, YRL + 0.40, 22).translate(XR, 0, 0), cylY(T3, 0.040, YRL + 0.40, YRL + 0.66, 20).translate(XR, 0, 0), cylY(T3, 0.022, YRL + 0.66, YRL + 0.72, 12).translate(XR, 0, 0), cylX(T3, 0.052, XR, XR + 0.17, 20).translate(0, YL.rel, 0), new T3.SphereGeometry(0.052, 18, 12).translate(XR + 0.17, YL.rel, 0)]);
// small valves: [id, x, y, z, up (1) or down (−1)]
export const TAPS = [['shell', XT, YS + RS + 0.01, 0, 1], ['chTop', XN + 0.15, YB + RP + 0.01, 0, 1], ['chBot', XN + 0.15, YB - RP - 0.01, 0, -1], ['chMid', XN - 0.10, YB - 0.045, RP + 0.01, 0], ...Object.entries(LN).map(([k, { x, y, r }]) => ['b_' + k, x, y - r - 0.005, (ZV1 + ZV2) / 2, -1]), ['blowIn', XD, YL.blow - 0.03, -0.35, -1], ['feedIn', XI, YL.feed - 0.03, -0.35, -1], ['potB', XP, YL.cond - 0.10, ZP, -1]];
export const tapGeo = (T3, [, x, y, z, s]) => { if (s === 0) return { pipe: cylZ(T3, 0.013, z - 0.01, z + 0.12, x, y, 10), valve: plain([cylZ(T3, 0.024, z + 0.045, z + 0.095, x, y, 12), boxG(T3, 0.08, 0.010, 0.012, [x + 0.03, y + 0.028, z + 0.07])]), cap: cylZ(T3, 0.019, z + 0.12, z + 0.145, x, y, 8), end: [x, y, z + 0.13] };
  const o = (a, b) => [Math.min(y + s * a, y + s * b), Math.max(y + s * a, y + s * b)]; return { pipe: cylY(T3, 0.013, ...o(-0.01, 0.12), 10).translate(x, 0, z), valve: plain([cylY(T3, 0.024, ...o(0.045, 0.095), 12).translate(x, 0, z), boxG(T3, 0.012, 0.010, 0.08, [x + 0.028, y + s * 0.07, z + 0.03])]), cap: cylY(T3, 0.019, ...o(0.12, 0.145), 8).translate(x, 0, z), end: [x, y + s * 0.13, z] }; };
// ---------- job equipment ----------
export const pullerGeo = T3 => ({ bed: plain([...[0.17, -0.17].map(z => boxG(T3, 2.55, 0.10, 0.06, [-2.02, YB - 0.335, z])), ...[-3.15, -2.0, -0.90].flatMap(x => [boxG(T3, 0.08, 0.08, 0.60, [x, YB - 0.42, 0]), ...[0.26, -0.26].map(z => boxG(T3, 0.07, YB - 0.46, 0.07, [x, (YB - 0.46) / 2, z])), boxG(T3, 0.30, 0.02, 0.80, [x, 0.01, 0])]), ...[-3.0, -2.45, -1.9, -1.35, -0.95].map(x => cylZ(T3, 0.038, -0.20, 0.20, x, YB - 0.2475, 16)), boxG(T3, 0.10, 0.50, 0.42, [-3.30, YB - 0.10, 0])]), drum: cylZ(T3, 0.09, -0.14, 0.14, -3.18, YB, 24) });
export const ropeGeo = T3 => plain([1, -1].map(q => tube(T3, [[0, 0, q * 0.10], [1, 0, q * 0.20]], 0.006, 8)));                  // unit length, stretched in x
export const eyeGeo = T3 => plain([1, -1].map(s => new T3.TorusGeometry(0.022, 0.006, 8, 16).rotateY(Math.PI / 2).rotateZ(Math.PI / 2).translate(-TS - 0.025, YB + 0.0, s * 0.200)));
// blank flange with studs that holds the steam blind while the first pipe length is out
export const blankGeo = T3 => { const { x, y, r } = LN.steam, R = r + 0.030; return plain([cylZ(T3, R, ZB + 0.010, ZB + 0.034, x, y, 28), ...Array.from({ length: 8 }, (_, i) => { const t = (i + 0.5) * Math.PI / 4; return cylZ(T3, 0.008, ZB - 0.045, ZB + 0.052, x + (R - 0.013) * Math.cos(t), y + (R - 0.013) * Math.sin(t), 8); })]); };
