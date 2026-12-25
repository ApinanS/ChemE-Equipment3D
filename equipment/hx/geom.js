// Geometry of the shell & tube exchanger TEMA AES. Axis along +x at height YS, channel towards -x, z to the viewer. Metres.
// From Ex 19.3: 360 tubes of 19.05 mm, 5 m long, pitch 23.81 mm, bundle 537 mm, shell 596 mm, baffles 140 mm apart with 25 % cut. Everything else is the author's.
import * as M from './model.js';
import { cylX, cylY, ringX, ringY, dishX, at, group, mergeGeometries } from '../../engine/geo.js';

export const E = M.EX, YS = 1.0, Ri = E.Ds / 2, WS = 0.0095, Ro = Ri + WS, RF = 0.372, RB = E.Db / 2;
export const RSC = 0.345, RFR = 0.425, RFH = 0.330;                                                   // rear end (visual): bore of the shell cover > floating-head flange and split ring > bore of the shell
export const X0 = -0.05, X1 = X0 + E.L, XCH = -0.30, ZN = -0.15, XSI = 0.40, XSO = 4.40, RC = 0.084, RK = 0.057;   // tube ends, nozzle positions, nozzle radii (crude, kerosene)
export const plain = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export function tube(T3, pts, r, seg = 14) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
export const hoseG = (T3, pts, r = 0.017) => new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => new T3.Vector3(...p)), false, 'centripetal'), 36, r, 8);

// ---------- tubes: 30° triangular pitch, 4 passes in quadrants, 90 tubes per pass ----------
// pass 1 = upper-left (z < 0), 2 = upper-right, 3 = lower-right, 4 = lower-left
export const TUBES = (() => {
  const p = E.pt, dy = p * Math.sin(Math.PI / 3), rmax = RB - E.do / 2, q = [[], [], [], []];
  for (let j = -14; j <= 14; j++) { if (j === 0) continue; const y = j * dy, off = (j & 1) ? p / 2 : 0;
    for (let i = -14; i <= 14; i++) { const z = i * p + off; if (Math.hypot(y, z) > rmax || Math.abs(z) < 0.75 * p) continue; q[y > 0 ? (z < 0 ? 0 : 1) : (z > 0 ? 2 : 3)].push({ y, z }); } }
  const per = E.Nt / E.Np, out = []; q.forEach((l, b) => { l.sort((a, c) => Math.hypot(a.y, a.z) - Math.hypot(c.y, c.z)); l.slice(0, per).forEach(t => out.push({ ...t, b })); }); return out;
})();
const near = (y, z, b = null) => TUBES.filter(t => b === null || t.b === b).reduce((a, t) => (Math.hypot(t.y - y, t.z - z) < Math.hypot(a.y - y, a.z - z) ? t : a));
export const LEAK = near(0.13, 0.17, 1);                                                              // the leaking tube of the field job (in pass 2, near the front)

// ---------- baffles ----------
export const baffleX = lb => { const xs = []; for (let x = 0.52; x < XSO - 0.07; x += lb) xs.push(x); return xs; };   // the last one stays upstream of the outlet nozzle
function notched(sh, r, a0) {                                         // arc below the cut with a drainage notch 10 mm high (API 660, 4.6.3.2) and 30 mm wide
  const d = 0.015 / r, b = -Math.PI / 2; sh.absarc(0, 0, r, a0, b + d, true); sh.lineTo(0.015, -r + 0.010); sh.lineTo(-0.015, -r + 0.010); sh.absarc(0, 0, r, b - d, -Math.PI - a0, true);
}
export function supportG(T3, x0, x1) {                                // full support plate, notched at the lowest and the highest point
  const r = Ri - 0.004, sh = new T3.Shape(), d = 0.015 / r, h = r - 0.010; sh.absarc(0, 0, r, Math.PI / 2 - d, -Math.PI / 2 + d, true); sh.lineTo(0.015, -h); sh.lineTo(-0.015, -h); sh.absarc(0, 0, r, -Math.PI / 2 - d, -1.5 * Math.PI + d, true); sh.lineTo(-0.015, h); sh.lineTo(0.015, h);
  const g = new T3.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 40 }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); return g;
}
function baffle1(T3, x, up) {
  const r = Ri - 0.003, h = r - E.cut / 100 * E.Ds, u0 = Math.sqrt(r * r - h * h), a0 = Math.atan2(h, u0), sh = new T3.Shape(); sh.moveTo(-u0, h); sh.lineTo(u0, h); notched(sh, r, a0);
  const g = new T3.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false, curveSegments: 40 }); g.rotateY(Math.PI / 2); if (!up) g.scale(1, -1, 1); g.translate(x, YS, 0); return g;
}
export const baffles = (T3, lb) => mergeGeometries(baffleX(lb).map((x, k) => { const g = baffle1(T3, x, k % 2 === 1); if (k % 2 === 0) flip(g); return g; }));
function flip(g) { for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n], s = a.itemSize, v = a.array; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < s; k++) { const q = v[i * s + k]; v[i * s + k] = v[(i + 2) * s + k]; v[(i + 2) * s + k] = q; } } }   // the mirrored plate needs its faces turned round

// ---------- barrel with round openings ----------
const NSEG = 64, YIMP = 0.2665;                                                                       // height of the impingement plate above the axis: leaves an entrance area above it at least equal to the bore of the nozzle
export { YIMP };
// surface patch around an opening: from the rectangle x ± 4 divisions, angle ± k facets to the edge of the hole; holes = [x, z, radius, +1 top / -1 bottom]
export function barrel(T3, R0, x0, x1, holes, inward) {
  const da = 2 * Math.PI / NSEG, pos = [], push = (a, b, c) => pos.push(...(inward ? [a, c, b] : [a, b, c]).flat()), P = (x, th) => [x, R0 * Math.cos(th), R0 * Math.sin(th)];   // th from the top towards +z
  const H = holes.map(([x, z, r, up]) => { const t0 = up > 0 ? Math.asin(z / R0) : Math.PI - Math.asin(z / R0), w = Math.ceil((r / Math.sqrt(R0 * R0 - z * z) * 1.5) / da) + 1, k0 = Math.round(t0 / da); return { x, z, r, up, a: k0 - w, b: k0 + w, xa: x - r * 1.35, xb: x + r * 1.35 }; }).sort((p, q) => p.x - q.x);
  const strip = (xa, xb, ka, kb) => { for (let k = ka; k < kb; k++) { const a = P(xa, k * da), b = P(xb, k * da), c = P(xb, (k + 1) * da), d = P(xa, (k + 1) * da); push(a, c, b); push(a, d, c); } };
  let x = x0; const bands = []; H.forEach(h => { const l = bands[bands.length - 1]; if (l && Math.abs(l.xa - h.xa) < 1e-6) l.h.push(h); else bands.push({ xa: h.xa, xb: h.xb, h: [h] }); });
  for (const b of bands) {
    strip(x, b.xa, 0, NSEG); x = b.xb; const s = b.h.slice().sort((p, q) => p.a - q.a); let k = s[0].a;
    s.forEach((h, i) => { const nx = i + 1 < s.length ? s[i + 1].a : s[0].a + NSEG; strip(b.xa, b.xb, h.b, nx); });
    for (const h of b.h) {
      const nd = 6, per = []; for (let j = h.a; j < h.b; j++) per.push([b.xa, j * da]); for (let j = 0; j < nd; j++) per.push([b.xa + (b.xb - b.xa) * j / nd, h.b * da]); for (let j = h.b; j > h.a; j--) per.push([b.xb, j * da]); for (let j = nd; j > 0; j--) per.push([b.xa + (b.xb - b.xa) * j / nd, h.a * da]);
      const edge = per.map(([px, pt]) => { const dz = R0 * Math.sin(pt) - h.z, dx = px - h.x, l = Math.hypot(dx, dz), zz = h.z + h.r * dz / l, t = Math.asin(zz / R0); return [h.x + h.r * dx / l, h.up > 0 ? t : Math.PI - t]; });
      const near = (t, r) => t + Math.round((r - t) / (2 * Math.PI)) * 2 * Math.PI;
      for (let i = 0; i < per.length; i++) { const j = (i + 1) % per.length, ei = [edge[i][0], near(edge[i][1], per[i][1])], ej = [edge[j][0], near(edge[j][1], per[j][1])];
        const at_ = (p, e, f) => P(p[0] + (e[0] - p[0]) * f, p[1] + (e[1] - p[1]) * f); for (let m = 0; m < 3; m++) { const a = at_(per[i], ei, m / 3), b2 = at_(per[j], ej, m / 3), c = at_(per[j], ej, (m + 1) / 3), d = at_(per[i], ei, (m + 1) / 3); push(a, b2, c); push(a, c, d); } }
    }
  }
  strip(x, x1, 0, NSEG);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); const nrm = []; for (let i = 0; i < pos.length; i += 3) { const l = Math.hypot(pos[i + 1], pos[i + 2]) * (inward ? -1 : 1); nrm.push(0, pos[i + 1] / l, pos[i + 2] / l); } g.setAttribute('normal', new T3.Float32BufferAttribute(nrm, 3)); return g;
}
export const wallG = (T3, ri, ro, x0, x1, holes) => mergeGeometries([barrel(T3, ro, x0, x1, holes, false), barrel(T3, ri, x0, x1, holes, true)]);

// ---------- nozzles and lines ----------
export const YTC = YS + Ro + 0.24, YBC = YS - Ro - 0.24, YTK = YS + Ro + 0.20, YBK = YS - Ro - 0.20, GAP = 0.016;   // nozzle faces, gap for a spectacle blind
const rx = (T3, ri, ro, a, b, p) => ringY(T3, ri, ro, a, b, 32).translate(...p), rz = (T3, ri, ro, a, b, x, y) => ringY(T3, ri, ro, a, b, 32).rotateX(Math.PI / 2).translate(x, y, 0);
export function nozzle(T3, x, top, r, face, z = 0) {
  const yb = top ? YS : YS, y0 = top ? yb : face, y1 = top ? face : yb, neck = rx(T3, r - 0.008, r, y0, y1, [x, 0, z]), a = neck.attributes.position;
  for (let i = 0; i < a.count; i++) if (Math.abs(a.getY(i) - YS) < 1e-6) { const q = Math.sqrt(Ri * Ri - a.getZ(i) ** 2); a.setY(i, top ? YS + q : YS - q); }   // the inner end follows the bore, flush with it
  return plain([neck, rx(T3, r - 0.008, r + 0.05, top ? face - 0.03 : face, top ? face : face + 0.03, [x, 0, z])]);
}
export const YL = { ci: YTC + 0.304, ki: YTK + GAP }, ZL = 0.304, YP = 0.28;                          // line flanges (top lines), line flange of the bottom lines, height of the bottom lines
export const LINES = { ci: { x: XCH, z: ZN, r: RC, top: true }, co: { x: XCH, r: RC }, ki: { x: XSI, z: 0, r: RK, top: true }, ko: { x: XSO, r: RK } };
export const V1 = 0.20, V2 = 0.56, END = 0.95;                                                         // first and second valve and pipe end, from the line flange
export const valveAt = k => { const l = LINES[k]; return [V1, V2].map(d => l.top ? [l.x, YL[k] + d, l.z] : [l.x, YP, ZL + d]); };
function lineGeo(T3, k) {
  const l = LINES[k], r = l.r, seg = (a, b) => l.top ? cylY(T3, r, YL[k] + a, YL[k] + b, 24).translate(l.x, 0, l.z) : cylY(T3, r, a, b, 24).rotateX(Math.PI / 2).translate(l.x, YP, ZL);
  const fl = d => l.top ? cylY(T3, r + 0.05, YL[k] + d, YL[k] + d + 0.03, 32).translate(l.x, 0, l.z) : cylY(T3, r + 0.05, d, d + 0.03, 32).rotateX(Math.PI / 2).translate(l.x, YP, ZL);
  const g = [seg(0.03, V1 - 0.09), seg(V1 + 0.09, V2 - 0.09), seg(V2 + 0.09, END), fl(V1 - 0.12), fl(V1 + 0.09), fl(V2 - 0.12), fl(V2 + 0.09)];
  g.push(l.top ? rx(T3, r - 0.008, r + 0.05, YL[k], YL[k] + 0.03, [l.x, 0, l.z]) : rz(T3, r - 0.008, r + 0.05, ZL, ZL + 0.03, l.x, YP));
  if (k === 'ko') { g.push(rx(T3, r - 0.008, r + 0.05, YBK - GAP - 0.03, YBK - GAP, [l.x, 0, 0]), tube(T3, [[l.x, YBK - GAP - 0.028, 0], [l.x, YP, 0], [l.x, YP, ZL + 0.02]], r, 24)); }
  return plain(g);
}
export const lines = (T3, ks) => plain(ks.map(k => lineGeo(T3, k)));
export const spoolIn = T3 => plain([rx(T3, RC - 0.008, RC + 0.05, YTC + 0.004, YTC + 0.034, [XCH, 0, ZN]), rx(T3, RC - 0.008, RC, YTC + 0.03, YL.ci - 0.03, [XCH, 0, ZN]), rx(T3, RC - 0.008, RC + 0.05, YL.ci - 0.034, YL.ci - 0.004, [XCH, 0, ZN])]);
export const spoolOut = T3 => plain([rx(T3, RC - 0.008, RC + 0.05, YBC - 0.034, YBC - 0.004, [XCH, 0, ZN]), tube(T3, [[XCH, YBC - 0.03, ZN], [XCH, YP, ZN], [XCH, YP, ZL - 0.03]], RC, 24), rz(T3, RC - 0.008, RC + 0.05, ZL - 0.034, ZL - 0.004, XCH, YP)]);
export function valves(T3) {
  const b = [], w = [];
  Object.keys(LINES).forEach(k => valveAt(k).forEach(c => { const l = LINES[k], r = l.r, top = l.top, H = r + 0.21;
    b.push(top ? boxG(T3, r * 2.5, 0.12, r * 2.5, c) : boxG(T3, r * 2.5, r * 2.5, 0.12, c));
    const st = cylY(T3, 0.022, 0, H, 12), yk = cylY(T3, r * 0.62, 0, r + 0.06, 16), wh = new T3.TorusGeometry(0.085, 0.009, 8, 28); wh.rotateX(Math.PI / 2); wh.translate(0, H, 0); const sp = [cylX(T3, 0.006, -0.085, 0.085, 6), cylX(T3, 0.006, -0.085, 0.085, 6).rotateY(Math.PI / 2)].map(g => g.translate(0, H, 0));
    [st, yk].forEach(g => { if (top) g.rotateX(Math.PI / 2); g.translate(...c); b.push(g); }); [wh, ...sp].forEach(g => { if (top) g.rotateX(Math.PI / 2); g.translate(...c); w.push(g); }); }));
  return { body: plain(b), wheel: plain(w) };
}
export const wheelAt = k => valveAt(k).map(c => LINES[k].top ? [c[0], c[1], c[2] + LINES[k].r + 0.24] : [c[0], c[1] + LINES[k].r + 0.24, c[2]]);

// ---------- small valves: [start, direction, owner] ----------
const yS = z => Math.sqrt(Ro * Ro - z * z);
export const TAPS = {
  gI: [[XCH - RC, 1.41, ZN], [-1, 0, 0], 'channel'], gO: [[XCH - RC, 0.585, ZN], [-1, 0, 0], 'channel'], vC: [[-0.19, YS + yS(0.13), 0.13], [0, 1, 0], 'channel'], dC: [[-0.19, YS - yS(0.13), 0.13], [0, -1, 0], 'channel'],
  gK: [[XSI + RK, 1.41, 0], [1, 0, 0], 'shell'], gS: [[XSO - RK, 0.585, 0], [-1, 0, 0], 'shell'], vS: [[5.10, YS + RSC + WS, 0], [0, 1, 0], 'shellCover'], dS: [[5.10, YS - RSC - WS, 0], [0, -1, 0], 'shellCover'],
  lC: [[XCH, YP - RC, 0.12], [0, -1, 0], 'spoolOut'], lS: [[XSO, YP - RK, 0.15], [0, -1, 0], 'pipingSh'],
  bCi: [[XCH - RC, YL.ci + 0.38, ZN], [-1, 0, 0], 'pipingCh'], bCo: [[XCH, YP - RC, ZL + 0.38], [0, -1, 0], 'pipingCh'], bKi: [[XSI + RK, YL.ki + 0.38, 0], [1, 0, 0], 'pipingSh'], bKo: [[XSO, YP - RK, ZL + 0.38], [0, -1, 0], 'pipingSh'],
};
const IN = { vC: -0.0075, dC: -0.0075, vS: -0.0095, dS: -0.0095 };                                  // these end flush with the inside of the wall
const along = (p, d, s) => p.map((q, i) => q + d[i] * s);
export function tapGeo(T3, k) {
  const [p, d] = TAPS[k], L = p[1] < 0.3 ? 0.12 : 0.17, q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), new T3.Vector3(...d)), put = g => { g.applyQuaternion(q); g.translate(...p); return g; };
  return { pipe: put(cylY(T3, 0.013, IN[k] ?? -0.02, L, 12)), valve: plain([put(cylY(T3, 0.024, L * 0.40, L * 0.74, 12)), put(boxG(T3, 0.012, 0.010, 0.09, [0, L * 0.57, 0.05]))]), cap: put(cylY(T3, 0.021, L, L + 0.022, 6)), end: along(p, d, L), dir: d };
}
// way of the hose from each small valve to the edge of the working area; the far ends keep apart
const HX_ = { gI: [-1.35, 1], gO: [-0.95, 1], vC: [-0.55, 1], dC: [0.1, 1], gK: [1.2, 1], gS: [3.3, 1], vS: [5.7, 1], dS: [5.4, 1], lC: [0.45, 1], lS: [3.75, 1], bCi: [-1.6, -1], bCo: [0.9, 1], bKi: [1.6, -1], bKo: [4.05, 1] };
export function hosePts(T3, k) {
  const t = tapGeo(T3, k), e = t.end, a = along(e, t.dir, 0.06), [x, s] = HX_[k], z = s > 0 ? 1.95 : -1.5, zf = s > 0 ? Math.max(0.78, e[2] + 0.35) : -0.75;
  if (e[1] < 0.25) return [e, along(e, t.dir, 0.02), [(e[0] * 2 + x) / 3, 0.03, e[2] + 0.12], [x, 0.022, Math.max(1.1, e[2] + 0.5)], [x, 0.022, z]];
  return [e, a, [(a[0] + x) / 2, a[1], (zf + a[2]) / 2], [x, Math.max(0.3, a[1] * 0.55), zf], [x, 0.05, zf + s * 0.12], [x, 0.022, zf + s * 0.35], [x, 0.022, z]];
}

// ---------- blinds ----------
export const DSP = 0.255;                                                                             // distance between the open and the solid half of a spectacle blind
export const spectacle = (T3, y) => plain([ringY(T3, RK - 0.006, RK + 0.045, y + 0.002, y + 0.014, 32), cylY(T3, RK + 0.045, y + 0.002, y + 0.014, 32).translate(DSP, 0, 0), boxG(T3, DSP - 2 * RK - 0.075, 0.012, 0.045, [DSP / 2, y + 0.008, 0])]);
export const blindTop = T3 => plain([cylY(T3, RC + 0.05, YL.ci - 0.034, YL.ci - 0.004, 32).translate(XCH, 0, ZN)]), blindBot = T3 => plain([cylY(T3, RC + 0.05, ZL - 0.034, ZL - 0.004, 32).rotateX(Math.PI / 2).translate(XCH, YP, 0)]);
export const testBlanks = T3 => plain([cylY(T3, RC + 0.05, YTC + 0.003, YTC + 0.033, 32).translate(XCH, 0, ZN), cylY(T3, RC + 0.05, YBC - 0.033, YBC - 0.003, 32).translate(XCH, 0, ZN)]);
export const nozCovers = T3 => plain([cylY(T3, RC + 0.055, YTC + 0.001, YTC + 0.013, 32).translate(XCH, 0, ZN), cylY(T3, RC + 0.055, YBC - 0.013, YBC - 0.001, 32).translate(XCH, 0, ZN)]);   // light covers against falling objects
export const testRing = T3 => plain([ringX(T3, RB + 0.018, RFR, 4.804, 4.834), ringX(T3, RB + 0.018, RB + 0.028, 4.834, 4.935), ringX(T3, RB + 0.018, RB + 0.062, 4.935, 4.955)].map(g => g.translate(0, YS, 0)));
export const cradle = T3 => { const g = [], y = YS + 0.10 - Ri; [-5.25, -3.95, -2.60, -1.25].forEach(x => { g.push(boxG(T3, 0.10, y - 0.10, 0.46, [x, (y - 0.10) / 2 + 0.06, 0]), boxG(T3, 0.10, 0.16, 0.05, [x, y + 0.03, 0.235]), boxG(T3, 0.10, 0.16, 0.05, [x, y + 0.03, -0.235])); }); [-0.30, 0.30].forEach(z => g.push(boxG(T3, 4.6, 0.06, 0.07, [-3.25, 0.03, z]))); return plain(g); };
export const chock = (T3, x, y, z, w = 0.5, d = 0.15) => plain([boxG(T3, 0.10, y, w, [x - d, y / 2, z]), boxG(T3, 0.10, y, w, [x + d, y / 2, z])]);

// ---------- enlarged section of one tube ----------
export const BG = { p: [2.45, 0.36, 0.95], r1: E.do / 2 * 20, r0: E.di / 2 * 20, L: 0.10, k: 130 };        // radii 20 times real size; thickness of the deposit drawn = k × resistance × 0.5 (not to the same scale)
export const bigDir = [0.40, 0.34, 1.0];
const zr = (T3, a, b, L, z = 0) => ringY(T3, a, b, 0, L, 56).rotateX(Math.PI / 2).translate(0, 0, z);
export const bigRing = (T3, a, b, L = BG.L, z = 0) => zr(T3, a, b, L, z);
export const bigDisc = (T3, r, L) => cylY(T3, r, 0, L, 56).rotateX(Math.PI / 2);
export { cylX, cylY, ringX, ringY, dishX, at, group, mergeGeometries };
