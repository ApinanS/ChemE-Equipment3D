// Shared by the horizontal separator spec files: text helpers, source prefixes, dimensions (m, y up, vessel axis along x at y = YC, ground y = 0), materials, geometry helpers and the state of the 3D scene.
import * as M from './model.js';
import { mat, cylX, cylY, ringX, ringY, at, group, mergeGeometries } from '../../engine/geo.js';
import { T, thr, TW, SA, KI, OS, R_, by, VIS, nm, hide, headY, pipeX, tubeX, liquidGeo } from '../vsep/dims.js';
export { mat, cylX, cylY, ringX, ringY, at, group, mergeGeometries, T, thr, TW, SA, KI, OS, R_, by, VIS, nm, hide, headY, pipeX, tubeX, liquidGeo };
export const BN = 'BP Hazards of Nitrogen (2002), ';

export const E = M.EX, D = E.Dnew, R = D / 2, WALL = M.tWall(D) / 1000, RO = R + WALL, HD = R / 2, LV = E.LD * D;     // Ex 16.3 final design; wall from Towler Eq 14.13; 2:1 ellipsoidal heads
export const X0 = -LV / 2, X1 = LV / 2, YC = 1.55, YB = YC - R, YT = YC + R;                                           // tangent lines, axis, bottom and top of the bore
export const XIN = X0 + 0.45, XOUT = X1 - 0.45, XW = X1 - M.LW, XLO = X1 - 0.35, HW = M.HCREST, HE = M.HEND;           // nozzles set in from the ends (p. 604); weir and outlet positions visual
export const ROUT = 0.04, VBW = 4 * 2 * ROUT, YVB = YB + 0.10;                                                         // liquid outlet bore 80 mm (visual); breaker 4 nozzle diameters wide, at least several inches above the bottom, which here is more than half a nozzle diameter (Kister p. 91)
export const RN = 0.10, YTOP = 2.66, YL = 0.45, YDR = 0.20, ZDR = 0.78, YF = 3.12, RMH = 0.25, XMH = X0 - HD * Math.sqrt(1 - (RMH / R) ** 2), XMF = X0 - HD - 0.24;
export const XB = { in: 2.20, out: 2.20, liq: 2.24, dr: 2.24 }, XBL = { in: 2.40, out: 2.40, liq: 2.42, dr: 2.42 }, XV = { in: 2.68, out: 2.68, liq: 2.66, dr: 2.66, fl: 2.30 }, XLCV = 3.05;     // distances from the middle of the vessel along each line
export const XVENT = 0.30, XPSV = 0.85, XG = -0.30, XN2 = -0.75, XDA = XW - 0.32, XSP = [1.36, 1.80];                 // vent, relief valve, gauge, nitrogen connection, upstream drain, removable spool in the flare line
export const YLC = [YB + 0.13, YB + 0.93], XLC = X1 + 0.46, SPEC = 0.26;                                              // level connections on the right-hand head
export const S9 = { D: E.Dstd1, R: E.Dstd1 / 2, L: 4 * E.Dstd1, t: M.tWall(E.Dstd1) / 1000 };                         // first try of Ex 16.3 (What if)
S9.HD = S9.R / 2; S9.xin = -S9.L / 2 + 0.40; S9.xout = S9.L / 2 - 0.40;
export const UP = (u => ({ ...u, R: u.D / 2, HD: u.D / 4, t: M.tWall(u.D) / 1000, TL0: 1.35 }))(M.upright());          // upright vessel for the same duty (What if)
Object.assign(UP, { LL: UP.TL0 + UP.hL, YIN: UP.TL0 + UP.hL + UP.below, TL1: UP.TL0 + UP.H });
export const headR = x => Math.abs(x) <= X1 ? R : R * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - X1) / HD) ** 2));     // inside radius at x
export const DRAWN = {};

let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  return MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), saddle: mat(T3, 0x56606b, 0.35, 0.6), defl: mat(T3, 0x9aa6b3, 0.7, 0.38), weir: mat(T3, 0xb9c2cc, 0.6, 0.4), vb: mat(T3, 0x6b7785, 0.6, 0.45), pad: mat(T3, 0xc9ced6, 0.6, 0.8), grid: mat(T3, 0x5b6470, 0.6, 0.45), sand: (m => { m.userData.noHatch = true; return m; })(mat(T3, 0xc8a165, 0.05, 0.96)),
    inst: mat(T3, 0x2f5d8a, 0.4, 0.5), glass: mat(T3, 0xa5d8ff, 0.1, 0.1, { transparent: true, opacity: 0.45, depthWrite: false }), pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5), lcv: mat(T3, 0x15803d, 0.3, 0.5),
    relief: mat(T3, 0xc2410c, 0.35, 0.5), blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9), white: mat(T3, 0xf8fafc, 0, 0.6), duct: mat(T3, 0xeab308, 0.05, 0.8), hose: mat(T3, 0x0f766e, 0.05, 0.7), liquid: liq(0x1d4ed8, 0.5), inLiq: mat(T3, 0x1d4ed8, 0, 0.3), foam: mat(T3, 0xf5f0dc, 0, 0.9, { transparent: true, opacity: 0.85 }), funnel: mat(T3, 0xe5e7eb, 0, 0.5, { transparent: true, opacity: 0.8, side: T3.DoubleSide }),
  };
}
export const mir = (T3, g) => { g.rotateY(Math.PI); return g; };                                                   // a part built towards +x, turned to face −x
// 2:1 head on the x axis, open at x0; dir +1 bulges to +x
export function headX(T3, x0, dir, r, t, hd) { const g = headY(T3, 0, 1, r, t, hd, 64); g.rotateZ(-Math.PI / 2 * dir); g.translate(x0, YC, 0); return g; }
// liquid in a vessel lying on its side: level h above the bottom, from xa to xb; a closed end is a 2:1 head, otherwise a flat wall
export function poolGeo(T3, h, xa, xb, ha, hb, r, hd, yc = YC) {
  const st = [], n = 26, q = 12, s = h - r;                                                                         // s: level above the axis
  const tip = s >= 0 ? 0.9995 : Math.sqrt(Math.max(0, 1 - (s / r) ** 2)) * 0.9995;
  if (ha) for (let i = q; i > 0; i--) { const e = Math.sin(i / q * Math.PI / 2) * tip; st.push([xa - hd * e, r * Math.sqrt(1 - e * e)]); }
  st.push([xa, r], [xb, r]);
  if (hb) for (let i = 1; i <= q; i++) { const e = Math.sin(i / q * Math.PI / 2) * tip; st.push([xb + hd * e, r * Math.sqrt(1 - e * e)]); }
  const ring = ([x, p]) => { const a = Math.acos(Math.max(-1, Math.min(1, -s / p))), o = []; for (let i = 0; i <= n; i++) { const w = -Math.PI / 2 - a + 2 * a * i / n; o.push([x, yc + p * Math.sin(w), p * Math.cos(w)]); } return o; };
  const R_s = st.map(ring), v = [], tri = (a, b, c) => v.push(...a, ...b, ...c);
  for (let k = 0; k < R_s.length - 1; k++) for (let i = 0; i <= n; i++) { const j = (i + 1) % (n + 1), a = R_s[k][i], b = R_s[k][j], c = R_s[k + 1][j], d = R_s[k + 1][i]; tri(a, d, b); tri(b, d, c); }
  for (const [k, f] of [[0, 1], [R_s.length - 1, -1]]) for (let i = 1; i < n; i++) { const a = R_s[k][0], b = R_s[k][i], c = R_s[k][i + 1]; f > 0 ? tri(a, b, c) : tri(a, c, b); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
// lever of a small ball valve; ax: the direction of its pipe ('y' or 'z'); it lies along the pipe when open
export function lever(T3, x, y, z, s = 1) {
  const M_ = mats(T3), h = at(T3, new T3.BoxGeometry(0.11 * s, 0.014 * s, 0.012 * s).translate(0.045 * s, 0, 0), M_.wheel, [0, 0, 0.032 * s]), g = group(T3, at(T3, new T3.SphereGeometry(0.026 * s, 14, 10), M_.valve), h); g.position.set(x, y, z); return { g, h };
}
export const PG = E.P - 1;                                                                                          // gauge pressure of the example, taking 21 bar as absolute and the air as 1 bar
export const LIVE = { t: 0, step: -1, fault: null, perf: null, main: HW, end: HE, press: PG, lev: {}, stem: {} };
