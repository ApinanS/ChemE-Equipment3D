// Shared by the decanter spec files: text helpers, source prefixes, dimensions (m, y up, vessel axis x = z = 0, ground y = 0), materials, geometry helpers and the state of the 3D scene.
// Heights called z… are measured from the lowest point inside the vessel, as in Towler & Sinnott Ex 16.4.
import * as M from './model.js';
import { mat, cylX, cylY, ringX, ringY, at, group, mergeGeometries } from '../../engine/geo.js';
import { T, thr, TW, KI, OS, R_, by, VIS, nm, hide, headY, radial, pipeX, tubeX } from '../vsep/dims.js';
import { poolGeo } from '../hsep/dims.js';
export { mat, cylX, cylY, ringX, ringY, at, group, mergeGeometries, T, thr, TW, KI, OS, R_, by, VIS, nm, hide, headY, radial, pipeX, tubeX, poolGeo };
export const PE = 'Perry & Green (2008), ', P7 = 'Perry & Green (1997), ', TR = 'Treybal (1980), ', SA = 'Stewart & Arnold (2008), ', BN = 'BP Hazards of Nitrogen (2002), ', BW = 'BP Hazards of Water (2004), ', A5 = 'API RP 572 (2001), ';

export const E = M.EX, D = E.D, R = D / 2, WALL = M.tMin(D) / 1000, RO = R + WALL, H = E.H, HD = M.HEADF * D;   // 7 mm: least practical wall for 1 to 2 m (Towler p. 450)
export const Y0 = 0.90, Z1 = E.offFrac * H, ZF = E.intFrac * H, Z2 = E.z2calc, TL0 = Y0 + HD, TL1 = Y0 + H - HD;    // lowest point above the floor (visual); light-liquid take-off 2.16 m, feed 1.2 m, heavy-liquid take-off 2.06 m
export const RB = E.dPipe / 2, RP = RB + 0.004, YB = 0.55, XR = 1.35, YH = Y0 + H + 0.62;                            // 50 mm bore; low run, leg position and vent header (visual)
export const ZMH = 0.68, RMH = 0.22, XMF = -(R + 0.17), ZDR = [1.0, 1.2, 1.4], AZL = -0.95, ZLG = [0.45, 1.95];      // manhole, interface drains (three as in Perry Fig. 15-65; heights visual), interface instrument
export const XB = { in: R + 0.32, oil: R + 0.32, wat: 0.45 }, XBL = { in: R + 0.48, oil: R + 0.48, wat: 0.62 }, XV = { in: R + 0.70, oil: R + 0.70, wat: 0.86 }, XD = [0.13, 1.18], XN2 = -0.28, YSP = [Y0 + H + 0.13, Y0 + H + 0.45], SPEC = 0.26;
export const HUB = [0.72, 0.13, 0.95];                                                                              // connection of the closed drain system
export const YN2 = TL1 + HD * Math.sqrt(1 - (XN2 / R) ** 2);
export const DRAWN = {};
let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  const own = m => { const c = m.clone(); c.userData = { noHatch: true }; return c; };                                 // solids that the plane cuts without a hatch
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), defl: mat(T3, 0x9aa6b3, 0.7, 0.38), grid: mat(T3, 0x5b6470, 0.6, 0.45), inst: mat(T3, 0x2f5d8a, 0.4, 0.5), pipe: mat(T3, 0x9ca3af, 0.6, 0.45), sleeve: mat(T3, 0x0f766e, 0.4, 0.45), spool: mat(T3, 0x15803d, 0.3, 0.5),
    valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5), blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9), duct: mat(T3, 0xeab308, 0.05, 0.8), hose: mat(T3, 0x0f766e, 0.05, 0.7),
    glass: liq(0x7cc4f5, 0.45), water: liq(0x1d4ed8, 0.45), oil: liq(0xf59e0b, 0.42), band: liq(0x92400e, 0.75),
  };
  for (const k of ['pipe', 'skirt', 'defl']) MAT[k + 'N'] = own(MAT[k]); return MAT;
}
// inside radius at height z above the lowest point (bottom and top heads), for the liquid
export const radAt = (z, r = R, hd = HD, h = H) => { const q = z < hd ? (hd - z) / hd : z > h - hd ? (z - h + hd) / hd : 0; return r * Math.sqrt(Math.max(0, 1 - q * q)); };
// liquid between heights a and b
export function layer(T3, a, b, r = R - 0.004, hd = HD - 0.004, h = H, y0 = Y0) {
  const p = [new T3.Vector2(1e-4, y0 + a)], n = 24; for (let k = 0; k <= n; k++) { const z = a + (b - a) * k / n; p.push(new T3.Vector2(Math.max(1e-4, radAt(z, r, hd, h)), y0 + z)); }
  if (a < hd) for (let k = 1; k < 12; k++) { const z = hd * (1 - Math.cos(k / 12 * Math.PI / 2)); if (z > a && z < b) p.push(new T3.Vector2(radAt(z, r, hd, h), y0 + z)); }
  const mid = p.slice(1).sort((u, v) => u.y - v.y); return new T3.LatheGeometry([p[0], ...mid, new T3.Vector2(1e-4, y0 + b)], 48);
}
// gate valve with a rising stem on a line along ±x: the wheel stands higher when it is open
export function lever(T3, x, y, z, s = 1) { const m = mats(T3), h = at(T3, new T3.BoxGeometry(0.11 * s, 0.014 * s, 0.012 * s).translate(0.045 * s, 0, 0), m.wheel, [0, 0, 0.032 * s]), g = group(T3, at(T3, new T3.SphereGeometry(0.026 * s, 14, 10), m.valve), h); g.position.set(x, y, z); return { g, h }; }
export const LIVE = { t: 0, step: -1, fault: null, perf: null, lev: {}, stem: {}, z2: Z2, tot: Z1, lo: 1.04, hi: 1.28, leg: Z2 };
