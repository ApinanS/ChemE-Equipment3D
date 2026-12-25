// Shared by the pressure vessel spec files: text helpers, source prefixes, dimensions, materials, geometry helpers and the live state of the 3D scene.
import * as M from './model.js';
import { mat, at, group, mergeGeometries } from '../../engine/geo.js';

export { at, group };
export const T = (th, en) => ({ th, en });
export const same = s => T(s, s);
export const TW = 'Towler & Sinnott (2022), ', BW = 'BP Hazards of Water (2004), ', KI = 'Kister (1990), ', BI = 'BP Pakistan (2001), ', OS = '29 CFR 1910.147', A5 = 'API 510 (1997), ', A7 = 'API RP 572 (2001), ', AS = 'ASME Code Simplified (2004), ', AV = 'ASME VIII-1 (2007), ';
export const VIS = T('เชิงภาพทั้งหมด', 'All visual');
export const DEF = M.DEF, BOOK = M.book(), X2 = M.EX2, X3 = M.EX3;
export const f1 = (v, d = 1) => v.toFixed(d), num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- dimensions (m; y up, vessel axis at x = 0, z = 0; the foundation top is y = 0; angles about the axis: 0 = +z (towards the viewer), 90° = +x) ----------
export const PI = Math.PI, DEG = PI / 180;
export const R = X2.Di / 2, HS = X3.Hs, YB = HS, YT = HS + X2.Hv;            // inside radius 1 m (Ex 14.2), bottom and top tangent lines (skirt 3 m, 50 m between tangent lines)
export const COURSE = X2.courses.map((t, i) => ({ t: t / 1000, y1: YT - i * 10, y0: YT - (i + 1) * 10 }));   // five courses from the top: 10, 12, 14, 16, 18 mm (Ex 14.2)
export const TTOP = COURSE[0].t, TBOT = COURSE[4].t, TSK = (X3.tsk + X3.ca) / 1000;                          // head thickness as the next course (author's); skirt 20 mm (Ex 14.3)
export const TINS = X2.tins / 1000, RINS = R + TBOT + 0.004, ROUT = RINS + TINS;                             // 75 mm mineral wool (Ex 14.2), drawn outside the thickest course
export const NTRAY = X2.N, PITCH = X2.Hv / X2.N;                                                             // 100 plates, equally spaced (Ex 14.2)
// nozzles (visual sizes): point where the axis meets the inside surface, direction, bore radius, wall, projection from the inside surface, flange radius
const hy = x => Math.sqrt(R * R - x * x);
export const NZ = {
  feed: { p: [R, 28, 0], d: [1, 0, 0], r: 0.10, t: 0.012, len: 0.50 },
  reflux: { p: [-R, 51.6, 0], d: [-1, 0, 0], r: 0.075, t: 0.010, len: 0.50 },
  ret: { p: [-R, 4.6, 0], d: [-1, 0, 0], r: 0.20, t: 0.014, len: 0.55 },
  vapour: { p: [0, YT + R, 0], d: [0, 1, 0], r: 0.20, t: 0.014, len: 0.55 },
  bottoms: { p: [0, YB - R, 0], d: [0, -1, 0], r: 0.125, t: 0.012, len: 0.30 },
  vent: { p: [0.55, YT + hy(0.55), 0], d: [0, 1, 0], r: 0.025, t: 0.006, len: 0.40 },
  prv: { p: [-0.55, YT + hy(0.55), 0], d: [0, 1, 0], r: 0.075, t: 0.010, len: 0.42 },
};
export const MW = [6.2, 25.5, 50.2].map(y => ({ p: [R, y, 0], d: [1, 0, 0], r: 0.30, t: 0.014, len: 0.48 }));   // three manways on the +x side
export const rf = n => n.r * 1.55 + 0.045, tf = n => 0.025 + n.r * 0.09, GAP = 0.008;                           // flange radius and thickness, gasket gap (visual)
export const tip = n => n.p.map((v, i) => v + n.d[i] * n.len);                                                  // flange face
// bottoms line: down from the nozzle, elbow, out through the skirt to a flange outside it
export const YBL = 1.00, XBF = 1.70, XDR = 1.38, YDR = 0.62;                 // level of the horizontal run, flange face, drain branch and the level of its valve
export const YPL = MW.map(m => m.p[1] - 1.15);                               // platform levels
export const PUMP = [3.1, 0, -1.3];                                          // test pump (field steps only)
export const BLINDS = [['feed', NZ.feed], ['reflux', NZ.reflux], ['ret', NZ.ret], ['vapour', NZ.vapour], ['prv', NZ.prv]].map(([k, n]) => ({ k, c: tip(n).map((v, i) => v + n.d[i] * GAP / 2), d: n.d, r: rf(n) }))
  .concat([{ k: 'bottoms', c: [XBF + GAP / 2, YBL, 0], d: [1, 0, 0], r: rf(NZ.bottoms) }]);
// handle of a blind: the direction in which its tail sticks out (away from the vessel for the side nozzles, towards the viewer side that the cutaway keeps for the top ones)
export const tail = b => b.k === 'vapour' ? [0, 0, -1] : b.k === 'prv' ? [-1, 0, 0] : [0, 1, 0];
export const tagAt = b => { const h = tail(b); return b.c.map((v, i) => v + h[i] * (b.r + 0.22)); };

// ---------- materials ----------
let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x), tr = (c, o) => { const q = m(c, 0.1, 0.5, { transparent: true, opacity: o, depthWrite: false }); q.userData.noHatch = true; return q; };
  MAT = {
    shellA: m(0xc3ccd3, 0.8, 0.3), shellB: m(0xaab5be, 0.8, 0.32), head: m(0xb6c0c8, 0.8, 0.3), weld: m(0x4b5563, 0.5, 0.6), noz: m(0x9aa7b2, 0.75, 0.35), pad: m(0x7f8c98, 0.7, 0.4), bolt: m(0x3f4650, 0.6, 0.5),
    cover: m(0x8796a3, 0.7, 0.4), gasket: m(0x1f2937, 0.1, 0.9), skirt: m(0x6b7785, 0.5, 0.55), base: m(0x566270, 0.5, 0.6), anchor: m(0x3b424b, 0.6, 0.5), concrete: m(0xb9b7b0, 0.0, 0.95),
    wool: m(0xe6d9a8, 0.0, 0.95), clad: m(0xdfe4e8, 0.9, 0.25), tray: m(0x8fb7c9, 0.6, 0.4), pipe: m(0x9ca3af, 0.6, 0.45), valve: m(0x2f5d8a, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), prv: m(0xc2410c, 0.4, 0.5),
    plat: m(0xeab308, 0.3, 0.6), ladder: m(0xd9a441, 0.4, 0.55), blind: m(0xdc2626, 0.3, 0.5), pump: m(0x3f7a5c, 0.4, 0.55), hose: m(0x27272a, 0.1, 0.8), gauge: m(0xf8fafc, 0.2, 0.5), dark: m(0x22262b, 0.1, 0.9),
    water: tr(0x38bdf8, 0.38),
  };
  return MAT;
}

// ---------- geometry helpers ----------
export const plain = gs => mergeGeometries(gs.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
// closed profile [[r, y], ...], wound counter-clockwise when r points right and y up, revolved about the y axis from angle a0 to a1 (0 = +z, 90° = +x)
export const revY = (T3, pts, seg = 64, a0 = 0, a1 = 2 * PI) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(Math.max(r, 1e-4), y)), seg, a0, a1 - a0);
export const tubeY = (T3, ri, ro, y0, y1, seg = 64, a0 = 0, a1 = 2 * PI) => revY(T3, [[ri, y0], [ro, y0], [ro, y1], [ri, y1], [ri, y0]], seg, a0, a1);
export const boxG = (T3, sx, sy, sz, p) => new T3.BoxGeometry(sx, sy, sz).translate(...p);
export const cylYg = (T3, r, y0, y1, x = 0, z = 0, seg = 16) => new T3.CylinderGeometry(r, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z);
// turn a geometry built along +y at the origin to the direction d and move it to p
export function orient(T3, g, d, p) { g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), new T3.Vector3(...d).normalize())); g.translate(...p); return g; }
// ---- walls with round openings ----
// one opening: from the outline (closed list of points [a, b] in the plane normal to the nozzle) to the circle of radius r about c; lift puts a point of that plane on the inner (0) or outer (1) surface
function patch(outline, c, r, lift, flip) {
  const n = outline.length, K = 4, A = outline.map(([a, b]) => Math.atan2(b - c[1], a - c[0])), pt = (i, k) => { const u = (k / K) ** 1.4, q = outline[i % n], e = [c[0] + r * Math.cos(A[i % n]), c[1] + r * Math.sin(A[i % n])]; return [e[0] + (q[0] - e[0]) * u, e[1] + (q[1] - e[1]) * u]; };
  const out = [], inn = [], edge = [], quad = (to, a, b, d, e, f) => f ? to.push(...a, ...d, ...b, ...a, ...e, ...d) : to.push(...a, ...b, ...d, ...a, ...d, ...e);
  for (let i = 0; i < n; i++) { for (let k = 0; k < K; k++) { const q = [pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)]; quad(out, ...q.map(v => lift(v, 1)), flip); quad(inn, ...q.map(v => lift(v, 0)), !flip); }
    const a = pt(i, 0), b = pt(i + 1, 0); quad(edge, lift(a, 0), lift(b, 0), lift(b, 1), lift(a, 1), flip); }
  return { out, inn, edge };
}
const raw = (T3, pos, nrm) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); if (nrm) { const n = []; for (let i = 0; i < pos.length; i += 3) n.push(...nrm(pos[i], pos[i + 1], pos[i + 2])); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); } else g.computeVertexNormals(); return g; };
const lathe = (T3, pts, seg, a0, a1) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(r, y)), seg, a0, a1 - a0);
// shell course with round side openings, holes = [[sx, yc, r], ...] on ±x at different heights; returns the outside with its ends and the inside apart
export function courseG(T3, ri, ro, y0, y1, holes = [], seg = 72) {
  const outer = [], inner = [], da = 2 * PI / seg, wall = (a, b, k0 = 0, k1 = seg) => { outer.push(lathe(T3, [[ro, a], [ro, b]], k1 - k0, k0 * da, k1 * da)); inner.push(lathe(T3, [[ri, b], [ri, a]], k1 - k0, k0 * da, k1 * da)); };
  let y = y0; for (const [sx, yc, r] of holes.filter(h => h[1] > y0 && h[1] < y1).sort((a, b) => a[1] - b[1])) {
    const w = Math.ceil(Math.asin(Math.min(1, r / ri)) * 1.35 / da) + 1, ya = yc - r * 1.4, yb = yc + r * 1.4, mid = sx > 0 ? seg / 4 : 3 * seg / 4; wall(y, ya); wall(ya, yb, mid + w, mid - w + seg);
    // outline in (z, y): the vertical sides sit on facet edges; every point is lifted along the facets of the wall, so no step shows at the join
    const ol = []; for (let k = -w; k < w; k++) ol.push([Math.sin(k * da), ya, k]); for (let i = 0; i < 6; i++) ol.push([Math.sin(w * da), ya + (yb - ya) * i / 6, w]); for (let k = w; k > -w; k--) ol.push([Math.sin(k * da), yb, k]); for (let i = 0; i < 6; i++) ol.push([Math.sin(-w * da), yb - (yb - ya) * i / 6, -w]);
    const o = patch(ol.map(q => [q[0] * ri, q[1]]), [0, yc], r, ([z, h], s) => { const R_ = s ? ro : ri; return [sx * Math.sqrt(R_ * R_ - z * z), h, z]; }, sx < 0); outer.push(raw(T3, o.out, (a, b, c) => [a / ro, 0, c / ro]), raw(T3, o.edge)); inner.push(raw(T3, o.inn, (a, b, c) => [-a / ri, 0, -c / ri])); y = yb; }
  wall(y, y1); outer.push(lathe(T3, [[ri, y0], [ro, y0]], seg, 0, 2 * PI), lathe(T3, [[ro, y1], [ri, y1]], seg, 0, 2 * PI));
  return { outer, inner };
}
// hemispherical shell about the y axis with its equator at yc: up = +1 (top head) or −1 (bottom head); rh = radius of the opening at the pole
export function hemiY(T3, ri, ro, yc, up, rh = 0, seg = 64, a0 = 0, a1 = 2 * PI) {
  const n = 20, ao = Math.acos(Math.min(1, rh / ro)), ai = Math.acos(Math.min(1, rh / ri)), out = [], inn = [];
  for (let i = 0; i <= n; i++) { const a = ao * i / n, b = ai * i / n; out.push([ro * Math.cos(a), yc + up * ro * Math.sin(a)]); inn.push([ri * Math.cos(b), yc + up * ri * Math.sin(b)]); }
  const pts = up > 0 ? [inn[0], ...out, ...inn.reverse()] : [out[0], ...inn, ...out.reverse()];
  return revY(T3, pts, seg, a0, a1);
}
// top head with an opening at the crown (rh) and round vertical openings on ±x, holes = [[xc, r], ...], one on each side
export function topHeadG(T3, ri, ro, yc, rh, holes, seg = 72) {
  const da = 2 * PI / seg, g = [], ra = Math.min(...holes.map(([x, r]) => Math.abs(x) - r * 1.5)), rb = Math.max(...holes.map(([x, r]) => Math.abs(x) + r * 1.5)), Y = (R_, r) => yc + Math.sqrt(Math.max(0, R_ * R_ - r * r));
  const zone = (r0, r1, n, k0 = 0, k1 = seg) => { const p = [], q = []; for (let i = 0; i <= n; i++) { const r = r1 + (r0 - r1) * i / n; p.push([r, Y(ro, r)]); q.unshift([r, Y(ri, r)]); } g.push(lathe(T3, p, k1 - k0, k0 * da, k1 * da), lathe(T3, q, k1 - k0, k0 * da, k1 * da)); };
  zone(rh, ra, 6); const w = holes.map(([x, r]) => Math.ceil(Math.asin(r / Math.abs(x)) * 1.4 / da) + 1);
  holes.forEach(([x, r], i) => { const mid = x > 0 ? seg / 4 : 3 * seg / 4, k = w[i], j = 1 - i, nx = x > 0 ? 3 * seg / 4 - w[j] : seg / 4 - w[j] + seg; zone(ra, rb, 6, mid + k, nx);
    const C = (R_, q) => [R_ * Math.sin((mid + q) * da), R_ * Math.cos((mid + q) * da)], ol = []; for (let q = -k; q < k; q++) ol.push(C(ra, q)); for (let s = 0; s < 6; s++) ol.push(C(ra + (rb - ra) * s / 6, k)); for (let q = k; q > -k; q--) ol.push(C(rb, q)); for (let s = 0; s < 6; s++) ol.push(C(rb - (rb - ra) * s / 6, -k));
    const o = patch(ol, [x, 0], r, ([a, b], s) => [a, Y(s ? ro : ri, Math.hypot(a, b)), b], true); g.push(raw(T3, o.out, (a, b, c) => [a / ro, (b - yc) / ro, c / ro]), raw(T3, o.inn, (a, b, c) => [-a / ri, (yc - b) / ri, -c / ri]), raw(T3, o.edge)); });
  const a1 = Math.acos(rb / ro), n = 14, p = [], q = []; for (let i = 0; i <= n; i++) { const r = ri + (rb - ri) * i / n, e = a1 * i / n; p.push([ro * Math.cos(e), yc + ro * Math.sin(e)]); const f = Math.acos(rb / ri) * i / n; q.unshift([ri * Math.cos(f), yc + ri * Math.sin(f)]); }
  g.push(lathe(T3, p, seg, 0, 2 * PI), lathe(T3, q, seg, 0, 2 * PI), lathe(T3, [[ri, yc], [ro, yc]], seg, 0, 2 * PI), lathe(T3, [[rh, Y(ro, rh)], [rh, Y(ri, rh)]], seg, 0, 2 * PI));
  return g;
}
// a skirt band with square openings: holes = [[angle, half-angle, y0, y1], ...] that do not overlap in y
export function bandY(T3, ri, ro, y0, y1, holes = [], seg = 72) {
  const gs = [], hs = holes.filter(h => h[2] < y1 && h[3] > y0).sort((a, b) => a[2] - b[2]); let y = y0;
  for (const [a, da, h0, h1] of hs) { if (h0 > y) gs.push(tubeY(T3, ri, ro, y, h0, seg)); gs.push(tubeY(T3, ri, ro, Math.max(h0, y0), Math.min(h1, y1), seg, a + da, a - da + 2 * PI)); y = Math.min(h1, y1); }
  if (y < y1) gs.push(tubeY(T3, ri, ro, y, y1, seg));
  return gs;
}
// make the inner end of a nozzle neck flush with the inside of the vessel: the points at the start of the neck slide along its axis d onto the inside surface
export function flush(g, n) {
  const p = g.attributes.position, s = n.d[0] || n.d[1]; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = n.d[0] ? 0 : 1; if (Math.abs(v[k] - n.p[k]) > 1e-4) continue;
    if (k === 0) p.setX(i, s * Math.sqrt(R * R - v[2] * v[2])); else p.setY(i, (s > 0 ? YT : YB) + s * Math.sqrt(Math.max(0, R * R - v[0] * v[0] - v[2] * v[2]))); }
  p.needsUpdate = true; return g;
}
// nozzle neck with a welding-neck flange, built along +y from the inside surface (y = 0) to the flange face (y = len); set bolts to add the bolt heads
export function neckG(T3, n) {
  const F = rf(n), tfl = tf(n), ro = n.r + n.t, hub = Math.min(0.12, n.len * 0.3), y1 = n.len - tfl;
  const g = [revY(T3, [[n.r, 0], [ro, 0], [ro, y1 - hub], [ro + n.t, y1], [F, y1], [F, n.len], [n.r, n.len], [n.r, 0]], 40)];
  return g.concat(boltsG(T3, n, y1 - 0.012, n.len + GAP + tfl + 0.012));
}
export function boltsG(T3, n, y0, y1) { const F = rf(n), nb = Math.max(8, Math.round(n.r * 60 / 4) * 4), rb = (F + n.r + 2 * n.t) / 2, g = []; for (let i = 0; i < nb; i++) { const a = (i + 0.5) / nb * 2 * PI; g.push(cylYg(T3, Math.min(0.016, F * 0.07), y0, y1, rb * Math.cos(a), rb * Math.sin(a), 6)); } return g; }
// mating flange and a short spool beyond the flange face of a nozzle (along +y, starting at len + GAP)
export function spoolG(T3, n, L = 0.6) { const F = rf(n), tfl = tf(n), y0 = n.len + GAP, ro = n.r + n.t; return revY(T3, [[n.r, y0], [F, y0], [F, y0 + tfl], [ro + n.t, y0 + tfl], [ro, y0 + tfl + 0.1], [ro, y0 + L], [n.r, y0 + L], [n.r, y0]], 40); }
export const gasketG = (T3, n) => tubeY(T3, n.r, n.r + (rf(n) - n.r) * 0.45, n.len, n.len + GAP, 40);
// reinforcing pad on a cylinder of outside radius Rs: a curved plate around a side nozzle whose axis is ±x at the height yc; ri and ro are measured in the plane normal to the nozzle axis
export function padG(T3, Rs, tp, ri, ro, yc, sx) {
  const nr = 4, na = 48, pos = [], idx = [], P = (rho, a, Rr) => { const z = rho * Math.sin(a); return [sx * Math.sqrt(Rr * Rr - z * z), yc + rho * Math.cos(a), z]; };
  for (let j = 0; j <= na; j++) for (let i = 0; i <= nr; i++) { const rho = ri + (ro - ri) * i / nr, a = j / na * 2 * PI; pos.push(...P(rho, a, Rs + tp), ...P(rho, a, Rs)); }
  const v = (i, j, in_) => 2 * (j * (nr + 1) + i) + in_, q = (a, b, c, d) => sx > 0 ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let j = 0; j < na; j++) { for (let i = 0; i < nr; i++) { q(v(i, j, 0), v(i + 1, j, 0), v(i + 1, j + 1, 0), v(i, j + 1, 0)); q(v(i, j, 1), v(i, j + 1, 1), v(i + 1, j + 1, 1), v(i + 1, j, 1)); }
    q(v(nr, j, 0), v(nr, j, 1), v(nr, j + 1, 1), v(nr, j + 1, 0)); q(v(0, j, 0), v(0, j + 1, 0), v(0, j + 1, 1), v(0, j, 1)); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
export function tube(T3, pts, r, seg = 12) {                              // straight runs with ball corners
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
export function handValve(T3, p, axis, r = 0.03) {                        // simple hand valve on a pipe along 'x' or 'y' through p; the wheel points to −z
  const b = new T3.SphereGeometry(r * 2.1, 16, 12), n = new T3.CylinderGeometry(r * 1.4, r * 1.4, r * 7, 12), st = new T3.CylinderGeometry(r * 0.35, r * 0.35, r * 5, 8), wh = new T3.TorusGeometry(r * 2.4, r * 0.35, 8, 24);
  if (axis === 'x') n.rotateZ(PI / 2); st.rotateX(PI / 2); st.translate(0, 0, -r * 3.5); wh.translate(0, 0, -r * 6);
  return { body: plain([b, n]).translate(...p), wheel: plain([st, wh, boxG(T3, r * 4.6, r * 0.5, r * 0.5, [0, 0, -r * 6]), boxG(T3, r * 0.5, r * 4.6, r * 0.5, [0, 0, -r * 6])]).translate(...p) };
}

// ---------- live state of the 3D scene ----------
export const LIVE = { step: -1, fault: null, perf: null, level: 0, water: null, blinds: [] };
