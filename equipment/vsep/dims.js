// Shared by the vertical separator spec files: text helpers, source prefixes, dimensions (m, y up, vessel axis x = z = 0, ground y = 0), materials, geometry helpers and the state of the 3D scene.
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';
export { mat, cylY, ringY, at, group, mergeGeometries };

export const T = (th, en) => ({ th, en }), thr = s => s.replace(/ & /g, ' และ ').replace(/ and /g, ' และ ');
export const TW = 'Towler & Sinnott (2022), ', SA = 'Stewart & Arnold (2008), ', KI = 'Kister (1990), ', BS = 'BP Hazards of Steam (2004), ', OS = '29 CFR ';
export const R_ = (...a) => T(thr(a.join('; ')), a.join('; ')), by = (s, th, en) => T(thr(s) + ' (' + th + ')', s + ' (' + en + ')');
export const VIS = T('เชิงภาพทั้งหมด', 'All visual');

export const E = M.EX, D = E.Dstd, R = D / 2, WALL = M.TMIN(D) / 1000, RO = R + WALL, HD = R / 2;           // 7 mm wall: least practical for 1 to 2 m (Towler p. 450); 2:1 ellipsoidal heads
export const H = M.heights(D, true), TL0 = 1.30, LL = TL0 + E.hLbook, YIN = LL + H.below, YPAD = YIN + H.above, PADT = 0.10, TL1 = YPAD + PADT + H.pad;   // Ex 16.2 level; Fig 16.11 distances
export const MX = -R + 0.40, MY = YIN - 0.30, RIN = 0.085;                                                    // mouth of the down-turned inlet pipe
export const ROUT = 0.05, VBW = 4 * 2 * ROUT, VBG = ROUT;                                                     // liquid outlet bore 100 mm (visual); breaker 4 nozzle diameters wide, half a diameter above the outlet (Kister p. 91)
export const YVB = TL0 - HD + VBG, YMH = YIN + 0.55, RMH = 0.25, YLC = [TL0 + 0.10, YIN - 0.10], YV = TL1 + HD + 0.40, YB = 0.60, YG = TL1 - 0.22;
export const XB = { out: 0.35, in: R + 0.38, liq: R + 0.32 }, XBL = { out: 0.58, in: R + 0.60, liq: R + 0.50 }, XV = { out: 0.90, in: R + 0.88, liq: R + 0.74 }, XLCV = R + 1.10, ZDR = R + 0.16;
export const SPEC = 0.26, hy = x => HD * Math.sqrt(1 - (x / R) ** 2);                                          // spectacle blind: distance between ring and blank; height of the head at radius x
export const SL = { R: 0.25, t: M.TMIN(0.5) / 1000, HD: 0.125, hL: M.live({ steam: E.steam, water: E.water, hold: E.hold, P: E.P, demister: true, D: 0.5 }).hL, mx: -0.07, rin: 0.06 };          // the 0.5 m vessel with a pad (What if)
{ const h = M.heights(SL.R * 2, true); SL.LL = TL0 + SL.hL; SL.YIN = SL.LL + h.below; SL.YPAD = SL.YIN + h.above; SL.TL1 = SL.YPAD + PADT + h.pad; SL.MY = SL.YIN - 0.26; }
export const DRAWN = {};                                                                                      // positions read back from the built meshes for the proportions table

let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  return MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), defl: mat(T3, 0x9aa6b3, 0.7, 0.38), vb: mat(T3, 0x6b7785, 0.6, 0.45), pad: mat(T3, 0xc9ced6, 0.6, 0.8), dirty: mat(T3, 0x7a5a36, 0.2, 0.9), grid: mat(T3, 0x5b6470, 0.6, 0.45),
    inst: mat(T3, 0x2f5d8a, 0.4, 0.5), glass: mat(T3, 0xa5d8ff, 0.1, 0.1, { transparent: true, opacity: 0.45, depthWrite: false }), pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5), lcv: mat(T3, 0x15803d, 0.3, 0.5),
    relief: mat(T3, 0xc2410c, 0.35, 0.5), blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9), white: mat(T3, 0xf8fafc, 0, 0.6), duct: mat(T3, 0xeab308, 0.05, 0.8), water: liq(0x1d4ed8, 0.5), inWater: mat(T3, 0x1d4ed8, 0, 0.3),
    worn: mat(T3, 0x9a3412, 0.2, 0.95), funnel: mat(T3, 0xe5e7eb, 0, 0.5, { transparent: true, opacity: 0.8, side: T3.DoubleSide }),
  };
}
export const nm = (o, n) => { o.name = n; return o; }, hide = o => { o.visible = false; return o; };
export function headY(T3, y0, dir, r, t, hd = r / 2, seg = 64) {                                              // r, hd: outside radius and height
  const o = [], i = [], n = 18;
  for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; o.push(new T3.Vector2(r * Math.cos(a) + 1e-4, y0 + dir * hd * Math.sin(a))); i.push(new T3.Vector2((r - t) * Math.cos(a) + 1e-4, y0 + dir * (hd - t) * Math.sin(a))); }
  const pts = [...o, ...i.reverse(), o[0]]; if (dir < 0) pts.reverse(); return new T3.LatheGeometry(pts, seg);
}
export function radial(T3, g, az, y) { g.rotateY(-az); g.translate(0, y, 0); return g; }                      // az: 0 = +x, 90° = +z (towards the reader), 180° = −x
export function pipeX(T3, r, x0, x1, seg = 32) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg, 1, false); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
export function tubeX(T3, r, ro, x0, x1, seg = 32) { const g = ringY(T3, r, ro, x0, x1, seg).clone(); g.rotateZ(-Math.PI / 2); return g; }
// liquid in a vessel up to h above the bottom tangent line (negative: only in the bottom head)
export function liquidGeo(T3, h, r, hd) {
  const b = hd - 0.004, a1 = h < 0 ? Math.acos(Math.min(1, -h / b)) : Math.PI / 2, p = [];
  for (let i = 0; i <= 14; i++) { const a = i / 14 * a1; p.push(new T3.Vector2(r * Math.sin(a) + 1e-4, -b * Math.cos(a))); }
  if (h > 0) p.push(new T3.Vector2(r, h)); p.push(new T3.Vector2(1e-4, h)); return new T3.LatheGeometry(p, 48);
}
// ball valve on a small vertical pipe; the lever lies along the pipe when it is open
export function lever(T3, x, y, z, s = 1) {
  const M_ = mats(T3), h = at(T3, new T3.BoxGeometry(0.11 * s, 0.014 * s, 0.012 * s).translate(0.045 * s, 0, 0), M_.wheel, [0, 0, 0.032 * s]), g = group(T3, at(T3, new T3.SphereGeometry(0.026 * s, 14, 10), M_.valve), h); g.position.set(x, y, z); return { g, h };
}
export const LIVE = { t: 0, step: -1, fault: null, perf: null, level: E.hLbook, press: 3, lev: {} };
export const PG = E.P - 1;                                                                                   // gauge pressure of the example, taking 4 bar as absolute and the air as 1 bar
