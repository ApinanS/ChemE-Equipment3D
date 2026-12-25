// Geometry of the falling-film evaporator. x to the right, y up, z to the viewer; the axis of the tube bundle is x = z = 0. Metres.
// 37 tubes of 50.8 mm o.d., 5.6 m between the tubesheets: chosen by the author so that the area is that of Towler & Sinnott (2022), Ex 16.5, p. 613 (32.6 m²).
// Distributor plate 3/8 in with 1/4 in holes: Minton (1986), Fig. 7-10B, p. 31. Everything else is the author's.
import { plain, boxG, rev, ring, cY, cZ, cX, ringZ, rX, tube } from '../cyclone/geom.js';
import { blindG, blOff, wheelGeo } from '../iex/geom.js';
import { manGeo } from '../fbr/geom.js';
import { at, group } from '../../engine/geo.js';
import { GEO } from './model.js';
export { plain, boxG, rev, ring, cY, cZ, cX, ringZ, rX, tube, at, group, blindG, blOff, wheelGeo, manGeo };

export const RT = GEO.od / 2, RTI = RT - GEO.tw, PT = GEO.pitch, RS = 0.235, TS = 0.008, RV = GEO.Dsep / 2, RC = GEO.Dcol / 2;     // tube, pitch, steam chest, separator, collar
export const Y = { suc: 0.60, out: 0.92, t0: 1.25, lev: 1.55, col: 1.98, m0: 2.40, m1: 2.52, vap: 2.96, sc: 3.20, ts0: 3.22, ts1: 3.25, ut0: 8.85, ut1: 8.88, pl: 9.03, liq: 9.27, ch: 9.40, cr: 9.62, pf: 8.12 };   // suction, separator outlet, tangent, level, collar end, mesh, vapour nozzle, closure, tubesheets, distributor plate, liquid on it, top flange, crown, platform
export const RCH = 0.262, XR = 0.98, ZR = -0.36, XS = 1.78, YSN = 7.90, YSB = 3.05, YSE = 2.25, XSV = 2.30, YRI = 9.15;            // top chamber; riser; steam: downcomer, nozzle, blind, elbow, valve; juice inlet
export const XK = 1.36, YK = 3.38, YKB = 2.45, YKV = 1.80, YA = 3.62, XAB = -0.86, XAV = -1.30;                                    // condensate: line, nozzle, blind, valve; air vent
export const XVB = -0.98, XVV = -1.50, XC = -2.75, RVN = 0.15;                                                                     // vapour line: blind, valve, condenser, bore
export const YP = 1.12, XPB = 1.40, XPV = 1.95, XJB = -0.62, XF = -1.10, XW = -1.50, XCL = -1.90, YH = 0.98, XBV = 0.78, YBV = 2.96, YD = 0.33;   // product; juice header: blind, feed, water, cleaning; vacuum break; drain
export const ROOT3 = Math.sqrt(3), TUBES = (() => { const a = []; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) if (Math.abs(q + r) <= 3) a.push([PT * (q + r / 2), PT * r * ROOT3 / 2]); return a; })();   // seven tubes in the plane z = 0
export const HOLES = (() => { const a = [], ok = (x, z) => TUBES.some(t => Math.hypot(t[0] - x, t[1] - z) < 1e-6); for (const [x, z] of TUBES) for (const s of [1, -1]) if (ok(x + PT, z) && ok(x + PT / 2, z + s * PT * ROOT3 / 2)) a.push([x + PT / 2, z + s * PT / 2 / ROOT3]); return a; })();   // one hole over the middle of each three tubes
export const BAD = ([x]) => x > 0.09;                                                                                              // tubes that stay dry when the plate is tilted
const box = boxG, sph = (T3, r, x, y, z = 0) => new T3.SphereGeometry(r, 20, 12).translate(x, y, z);
const bY = (T3, r, y0, y1, n, b = 0.008) => Array.from({ length: n }, (_, k) => cY(T3, b, y0, y1, r * Math.sin((k + .5) / n * 2 * Math.PI), r * Math.cos((k + .5) / n * 2 * Math.PI), 6));
const flX = (T3, r, x, y, z = 0) => [-1, 1].map(s => rX(T3, r, r + 0.045, x + s * 0.016 - 0.007, x + s * 0.016 + 0.007, y, z, 28)), flY = (T3, r, y, x, z = 0) => [-1, 1].map(s => ring(T3, r, r + 0.045, y + s * 0.016 - 0.007, y + s * 0.016 + 0.007, x, z, 28));

// ---------- tube bundle and steam chest ----------
export const tubesGeo = T3 => plain(TUBES.map(([x, z]) => ring(T3, RTI, RT, Y.ts0 - 0.004, Y.ut1 + 0.006, x, z, 24)));
export const filmGeo = (T3, bad) => { const gs = TUBES.filter(t => BAD(t) === bad).map(([x, z]) => { const g = new T3.CylinderGeometry(RTI - 0.0016, RTI - 0.0016, Y.ut1 - Y.ts0 + 0.02, 20, 1, true); g.translate(x, (Y.ut1 + Y.ts0) / 2, z); return g.toNonIndexed(); }); return merge(T3, gs); };
function merge(T3, gs) { const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), o = new T3.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let i = 0; gs.forEach(g => { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); o.setAttribute(k, new T3.BufferAttribute(a, s)); } return o; }
export const scaleGeo = (T3, sel = () => true) => plain(TUBES.filter(sel).map(([x, z], i) => { const p = [[RTI - 0.0002, Y.ts0]], n = 26; for (let k = 0; k <= n; k++) p.push([RTI - 0.0030 - 0.0028 * Math.abs(Math.sin(k * 2.1 + i)) * (1 - 0.6 * k / n), Y.ts0 + (Y.ut1 - Y.ts0) * k / n]); p.push([RTI - 0.0002, Y.ut1]); return rev(T3, p, x, z, 14); }));   // drawn thicker than real, thickest at the bottom where the juice is strongest
export function sheetGeo(T3, y0, y1, ro) { const s = new T3.Shape(); s.absarc(0, 0, ro, 0, 2 * Math.PI); TUBES.forEach(([x, z]) => { const h = new T3.Path(); h.absarc(x, -z, RT + 0.0002, 0, 2 * Math.PI, true); s.holes.push(h); }); const g = new T3.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 20 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g; }
export const sheetsGeo = T3 => plain([sheetGeo(T3, Y.ts0, Y.ts1, 0.305), sheetGeo(T3, Y.ut0, Y.ut1, 0.315)]);
export const chestGeo = T3 => { const hole = 0.60; return plain([ring(T3, RS, RS + TS, Y.ts1, 7.76, 0, 0, 56), ring(T3, RS, RS + TS, 7.76, 8.04, 0, 0, 48, Math.PI / 2 + hole / 2 + 0.16, 2 * Math.PI - hole - 0.32), ring(T3, RS, RS + TS, 8.04, Y.ut0, 0, 0, 56), rX(T3, 0.102, 0.110, RS - 0.05, 0.60, YSN, 0, 32), ...flX(T3, 0.110, 0.61, YSN),
  cX(T3, 0.034, RS, 0.50, YK, 0, 20), cX(T3, 0.022, -0.50, -RS, YA, 0, 16)]); };
export const impGeo = T3 => { const g = ring(T3, 0.2255, 0.2295, YSN - 0.14, YSN + 0.14, 0, 0, 14, Math.PI / 2 - 0.55, 1.10); return plain([g]); };
export const bafGeo = T3 => plain([4.65, 6.05, 7.45].map((y, k) => { const s = new T3.Shape(), r = RS - 0.003, c = 0.13, a = Math.acos(c / r), d = k % 2 ? 1 : -1; if (d > 0) s.absarc(0, 0, r, a, 2 * Math.PI - a); else s.absarc(0, 0, r, Math.PI + a, Math.PI - a + 2 * Math.PI); s.closePath(); TUBES.forEach(([x, z]) => { if (d * x > c - RT - 0.002) return; const h = new T3.Path(); h.absarc(x, -z, RT + 0.0004, 0, 2 * Math.PI, true); s.holes.push(h); }); const g = new T3.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 20 }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }));

// ---------- top chamber, distributor, head ----------
export const chamGeo = T3 => plain([ring(T3, RCH, RCH + 0.008, Y.ut1, Y.ch, 0, 0, 56), ring(T3, RCH + 0.008, 0.335, Y.ch - 0.022, Y.ch, 0, 0, 56), ring(T3, RCH + 0.008, 0.315, Y.ut1, Y.ut1 + 0.018, 0, 0, 56), ring(T3, RCH - 0.022, RCH, Y.pl - 0.012, Y.pl - 0.0005, 0, 0, 48), cZ(T3, 0.034, -0.40, -RCH, 0, YRI, 20), ringZ(T3, 0.034, 0.075, -0.40, -0.386, 0, YRI)]);
export function plateGeo(T3) { const s = new T3.Shape(); s.absarc(0, 0, RCH - 0.003, 0, 2 * Math.PI); HOLES.forEach(([x, z]) => { const h = new T3.Path(); h.absarc(x, -z, 0.003175, 0, 2 * Math.PI, true); s.holes.push(h); }); const g = new T3.ExtrudeGeometry(s, { depth: 0.0095, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2); return plain([g]); }   // drawn about its own height
export const plateLugs = T3 => plain([...[-1, 1].map(k => box(T3, 0.012, 0.05, 0.012, [k * 0.236, 0.030, 0])), ...[-1, 1].map(k => box(T3, 0.012, 0.012, 0.05, [k * 0.236, 0.055, 0]))]);
export const headGeo = T3 => { const p = [], q = [], n = 16, d = Y.cr - Y.ch - 0.022; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([RCH * Math.cos(a), Y.ch + 0.022 + (d - 0.008) * Math.sin(a)]); q.push([(RCH + 0.008) * Math.cos(a), Y.ch + 0.022 + d * Math.sin(a)]); } return plain([rev(T3, [...p, ...q.reverse(), p[0]].reverse(), 0, 0, 56), ring(T3, RCH, 0.335, Y.ch + 0.002, Y.ch + 0.024, 0, 0, 56), ring(T3, 0.012, 0.022, Y.cr - 0.004, Y.cr + 0.07, 0, 0, 14), cY(T3, 0.05, Y.cr + 0.06, Y.cr + 0.075, 0, 0, 20)]); };
export const headBolts = T3 => plain(bY(T3, 0.312, Y.ch - 0.045, Y.ch + 0.048, 20));
export const gasketGeo = T3 => ring(T3, RCH + 0.004, 0.292, Y.ch - 0.0005, Y.ch + 0.0035, 0, 0, 56);
export const levelGeo = T3 => plain([box(T3, 0.36, 0.030, 0.045, [0, 0, 0])]);
export const poolGeo = (T3, y0, y1, r) => cY(T3, r, y0, y1, 0, 0, 40);
export const jetsGeo = T3 => plain(HOLES.map(([x, z]) => cY(T3, 0.0030, Y.ut1 + 0.010, Y.pl, x, z, 8)));

// ---------- separator ----------
export const sepGeo = T3 => plain([ring(T3, RV, RV + 0.006, Y.t0, Y.vap - RVN - 0.005, 0, 0, 64), ring(T3, RV, RV + 0.006, Y.vap - RVN - 0.005, Y.vap + RVN + 0.005, 0, 0, 56, 3 * Math.PI / 2 + 0.29, 2 * Math.PI - 0.58), ring(T3, RV, RV + 0.006, Y.vap + RVN + 0.005, Y.sc, 0, 0, 64), rev(T3, [[0.05, Y.out], [0.056, Y.out], [RV + 0.006, Y.t0], [RV, Y.t0], [0.05, Y.out]], 0, 0, 64), ring(T3, RC, RV + 0.006, Y.sc - 0.010, Y.sc, 0, 0, 64)]);
export const sepFix = T3 => plain([ring(T3, RC, 0.305, Y.sc, Y.ts0, 0, 0, 48),
  rX(T3, RVN, RVN + 0.006, -0.76, -RV + 0.04, Y.vap, 0, 36), cX(T3, 0.022, RV - 0.005, 0.62, YBV, 0, 16), ring(T3, 0.045, 0.050, Y.out - 0.08, Y.out, 0, 0, 24), ...flY(T3, 0.05, Y.out - 0.09, 0),
  ...[0.79, 2.36, 3.93, 5.50].flatMap(a => { const x = 0.60 * Math.sin(a), z = 0.60 * Math.cos(a); return [box(T3, 0.075, 1.62, 0.075, [x, 0.81, z]), box(T3, 0.19, 0.02, 0.19, [x, 0.01, z])]; })]);
export const collarGeo = T3 => ring(T3, RC, RC + 0.005, Y.col, Y.sc - 0.010, 0, 0, 56);
export const meshGeo = T3 => ring(T3, RC + 0.006, RV - 0.002, Y.m0, Y.m1, 0, 0, 64);
export const meshRing = T3 => plain([ring(T3, RV - 0.035, RV, Y.m0 - 0.012, Y.m0 - 0.002, 0, 0, 48), ring(T3, RC + 0.005, RC + 0.035, Y.m0 - 0.012, Y.m0 - 0.002, 0, 0, 48)]);
export const HHX = [0.44, 1.98];                                                                                                   // hand hole on the front right of the separator: angle from +z and height
const turnH = g => g.rotateY(HHX[0]).translate(0, HHX[1], 0);
export const handGeo = T3 => turnH(plain([ringZ(T3, 0.085, 0.092, RV - 0.02, RV + 0.075, 0, 0, 32), ringZ(T3, 0.085, 0.120, RV + 0.060, RV + 0.075, 0, 0, 32), cZ(T3, 0.084, RV + 0.004, RV + 0.008, 0, 0, 32)]));
export const handCov = T3 => turnH(plain([cZ(T3, 0.120, RV + 0.077, RV + 0.093, 0, 0, 32), ...Array.from({ length: 8 }, (_, k) => cZ(T3, 0.007, RV + 0.057, RV + 0.112, 0.104 * Math.cos((k + .5) * Math.PI / 4), 0.104 * Math.sin((k + .5) * Math.PI / 4), 6)), box(T3, 0.10, 0.014, 0.03, [0, 0, RV + 0.115])]));
export const sightGeo = T3 => { const m = g => g.rotateY(-0.44).translate(0, 1.56, 0); return { frame: m(plain([box(T3, 0.10, 0.52, 0.03, [0, 0, RV + 0.012])])), glass: m(plain([box(T3, 0.05, 0.42, 0.006, [0, 0, RV + 0.030])])) }; };
export const bottomPool = (T3, y) => { const p = [[0, Y.out - 0.06], [0.045, Y.out - 0.06], [0.050, Y.out]]; if (y < Y.t0) { p.push([0.05 + (RV - 0.05) * (y - Y.out) / (Y.t0 - Y.out) - 0.002, y]); } else p.push([RV - 0.002, Y.t0], [RV - 0.002, y]); p.push([0, y]); return rev(T3, p, 0, 0, 48); };

// ---------- juice circulation ----------
export const sucGeo = T3 => plain([cY(T3, 0.036, Y.suc, Y.out - 0.11, 0, 0, 20), sph(T3, 0.036, 0, Y.suc), cZ(T3, 0.036, ZR, 0, 0, Y.suc), sph(T3, 0.036, 0, Y.suc, ZR), cX(T3, 0.036, 0, XR - 0.08, Y.suc, ZR), cY(T3, 0.020, 0.10, Y.suc, 0, 0, 16), rX(T3, 0.020, 0.045, XJB + 0.02, XJB + 0.034, Y.suc, 0, 20), cX(T3, 0.026, XJB + 0.02, 0, Y.suc, 0)]);
export const pumpGeo = T3 => { const x = XR, y = Y.suc; return { body: plain([cX(T3, 0.125, x - 0.045, x + 0.05, y, ZR, 32), cX(T3, 0.045, x - 0.12, x - 0.045, y, ZR, 20), cX(T3, 0.055, x + 0.05, x + 0.15, y, ZR, 20), cY(T3, 0.040, y + 0.10, y + 0.19, x, ZR, 20), box(T3, 0.80, 0.05, 0.30, [x + 0.24, 0.40, ZR]), box(T3, 0.72, 0.37, 0.22, [x + 0.24, 0.19, ZR]), box(T3, 0.06, 0.10, 0.16, [x, 0.46, ZR])]), motor: plain([cX(T3, 0.105, x + 0.19, x + 0.52, y, ZR, 28), cX(T3, 0.112, x + 0.52, x + 0.56, y, ZR, 28), box(T3, 0.10, 0.07, 0.10, [x + 0.34, y + 0.13, ZR]), ...[-0.08, 0, 0.08].map(q => rX(T3, 0.105, 0.113, x + 0.35 + q, x + 0.358 + q, y, ZR, 24)), box(T3, 0.30, 0.10, 0.16, [x + 0.35, 0.47, ZR])]) }; };
export const riseGeo = T3 => { const a = [XR, Y.suc + 0.19, ZR], z1 = -0.80; return plain([tube(T3, [a, [XR, YRI, ZR], [XR, YRI, z1], [0, YRI, z1], [0, YRI, -0.40]], 0.034, 14), ringZ(T3, 0.034, 0.075, -0.416, -0.402, 0, YRI)]); };
export const prodGeo = T3 => plain([cX(T3, 0.022, XR, XPB - 0.02, YP, ZR), cX(T3, 0.022, XPB + 0.02, 3.0, YP, ZR), ...flX(T3, 0.022, XPB, YP, ZR), sph(T3, 0.044, XR, YP, ZR)]);
export const headerGeo = T3 => plain([cX(T3, 0.026, XCL, XJB - 0.02, Y.suc, 0), rX(T3, 0.026, 0.055, XJB - 0.034, XJB - 0.02, Y.suc, 0, 20), ...[XF, XW, XCL].flatMap(x => [sph(T3, 0.030, x, Y.suc), cY(T3, 0.024, Y.suc, 1.42, x, 0), sph(T3, 0.024, x, 1.42), cZ(T3, 0.024, -1.30, 0, x, 1.42)])]);

// ---------- steam, condensate, vent, vapour ----------
export const steamGeo = T3 => plain([cX(T3, 0.110, 0.63, XS, YSN, 0, 28), sph(T3, 0.110, XS, YSN), cY(T3, 0.110, YSB + 0.02, YSN, XS, 0, 28), ...flY(T3, 0.110, YSB, XS), cY(T3, 0.110, YSE, YSB - 0.02, XS, 0, 28), sph(T3, 0.110, XS, YSE), cX(T3, 0.110, XS, 3.05, YSE, 0, 28)]);
export const condGeo = T3 => plain([rX(T3, 0.034, 0.07, 0.49, 0.504, YK, 0, 20), tube(T3, [[0.50, YK, 0], [XK, YK, 0], [XK, YKB + 0.02, 0]], 0.030, 14), ...flY(T3, 0.030, YKB, XK), tube(T3, [[XK, YKB - 0.02, 0], [XK, 0.86, 0], [3.0, 0.86, 0]], 0.030, 14), cX(T3, 0.075, 2.05, 2.30, 0.86, 0, 24), cY(T3, 0.035, 0.86, 0.985, 2.175, 0, 18)]);
export const ventGeo = T3 => plain([rX(T3, 0.022, 0.055, -0.504, -0.49, YA, 0, 18), cX(T3, 0.022, XAB + 0.02, -0.50, YA, 0), ...flX(T3, 0.022, XAB, YA), tube(T3, [[XAB - 0.02, YA, 0], [-2.02, YA, 0], [-2.02, Y.vap + 0.10, 0]], 0.022, 12)]);
export const vapGeo = T3 => plain([rX(T3, RVN, RVN + 0.006, XVB + 0.02, -0.75, Y.vap, 0, 36), ...flX(T3, RVN + 0.006, XVB, Y.vap), rX(T3, RVN, RVN + 0.006, XC, XVB - 0.02, Y.vap, 0, 36), sph(T3, RVN + 0.006, XC, Y.vap), cY(T3, RVN + 0.006, 2.62, Y.vap, XC, 0, 32)]);
export const condsGeo = T3 => { const x = XC; return plain([cY(T3, 0.27, 1.62, 2.42, x, 0, 40), rev(T3, [[0, 1.50], [0.16, 1.52], [0.27, 1.62], [0, 1.62]], x, 0, 40), rev(T3, [[0, 2.42], [0.27, 2.42], [0.156, 2.64], [0, 2.64]], x, 0, 40), ring(T3, 0.27, 0.315, 1.61, 1.635, x, 0, 40), ring(T3, 0.27, 0.315, 2.405, 2.43, x, 0, 40), cX(T3, 0.055, x - 0.60, x - 0.25, 1.80, 0, 20), cX(T3, 0.055, x - 0.60, x - 0.25, 2.24, 0, 20), rX(T3, 0.055, 0.09, x - 0.60, x - 0.58, 1.80, 0, 24), rX(T3, 0.055, 0.09, x - 0.60, x - 0.58, 2.24, 0, 24),
  cY(T3, 0.040, 1.26, 1.52, x, 0, 18), cY(T3, 0.23, 0.62, 1.18, x, 0, 36), sph(T3, 0.23, x, 1.18).scale(1, 1, 1), rev(T3, [[0, 0.52], [0.14, 0.545], [0.23, 0.62], [0, 0.62]], x, 0, 36), cY(T3, 0.025, 0.30, 0.54, x, 0, 14), tube(T3, [[x, 0.30, 0], [x, 0.30, 0.35], [x - 0.75, 0.30, 0.35]], 0.025, 12), ...[-1, 1].map(s => box(T3, 0.06, 1.75, 0.06, [x + s * 0.32, 0.875, -0.18])), ...[-1, 1].map(s => box(T3, 0.06, 0.06, 0.20, [x + s * 0.30, 1.70, -0.12]))]); };
export const XM = -3.72, vacGeo = T3 => ({ body: plain([tube(T3, [[XC - 0.20, 1.12, 0], [XM + 0.16, 1.12, 0], [XM + 0.16, 0.62, 0]], 0.030, 12), cX(T3, 0.15, XM, XM + 0.30, 0.46, 0, 32), cX(T3, 0.165, XM - 0.012, XM + 0.008, 0.46, 0, 32), cX(T3, 0.165, XM + 0.292, XM + 0.312, 0.46, 0, 32), tube(T3, [[XM + 0.05, 0.58, 0], [XM + 0.05, 1.55, 0]], 0.030, 12), box(T3, 0.98, 0.26, 0.34, [XM - 0.12, 0.13, 0])]), motor: plain([cX(T3, 0.11, XM - 0.52, XM - 0.12, 0.46, 0, 28), cX(T3, 0.035, XM - 0.12, XM, 0.46, 0, 14), box(T3, 0.10, 0.07, 0.10, [XM - 0.32, 0.60, 0]), box(T3, 0.32, 0.10, 0.18, [XM - 0.32, 0.31, 0])]) });

// ---------- valves, bleeds, gauges ----------
// letter, lamp centre, valve body centre, axis, bore
export const VAL = [['S', XSV, YSE, 0, 'x', 0.110], ['K', XK, YKV, 0, 'y', 0.030], ['A', XAV, YA, 0, 'x', 0.022], ['V', XVV, Y.vap, 0, 'x', 0.156], ['F', XF, YH, 0, 'y', 0.024], ['W', XW, YH, 0, 'y', 0.024], ['C', XCL, YH, 0, 'y', 0.024], ['P', XPV, YP, ZR, 'x', 0.022], ['B', XBV, YBV, 0, 'x', 0.022], ['D', 0, YD, 0, 'y', 0.020]];
export const zL = r => r + 0.10;                                                                                                   // front of the valve, where the wheel and lamp sit
export const valvesGeo = T3 => plain(VAL.map(([, x, y, z, a, r]) => { const L = Math.max(0.055, r * 0.85), R0 = r + 0.022, e = a === 'x' ? [cX(T3, R0, x - L, x + L, y, z, 24), ...[-1, 1].map(s => rX(T3, r, r + 0.045, x + s * L - 0.007, x + s * L + 0.007, y, z, 26))] : [cY(T3, R0, y - L, y + L, x, z, 24), ...[-1, 1].map(s => ring(T3, r, r + 0.045, y + s * L - 0.007, y + s * L + 0.007, x, z, 26))]; return [e, cZ(T3, 0.012 + r * 0.12, z, z + zL(r), x, y, 14)]; }));
export const wheels = T3 => plain(VAL.map(([, x, y, z, , r]) => { const k = r > 0.1 ? 1.25 : 0.62, g = wheelGeo(T3); g.scale(k, k, 1); g.translate(x, y, z + zL(r)); return g; }));
export const breakGeo = T3 => plain([cX(T3, 0.022, 0.61, 0.93, YBV, 0), sph(T3, 0.022, 0.93, YBV), cY(T3, 0.022, YBV - 0.14, YBV, 0.93, 0), cY(T3, 0.040, YBV - 0.18, YBV - 0.13, 0.93, 0, 18)]);
// bleeds between valve and blind: S, K, A, V, juice header, product; and the chest drain
export const BLP = [[XS, 2.72, 0, 0.110], [XK, 2.12, 0, 0.030], [-1.08, YA, 0, 0.022], [-1.22, Y.vap, 0, 0.156], [-0.84, Y.suc, 0, 0.026], [1.66, YP, ZR, 0.022], [XK, 2.78, 0, 0.030]];
export const bleedGeo = T3 => plain(BLP.map(([x, y, z, r]) => [cZ(T3, 0.011, z + r - 0.004, z + r + 0.09, x, y, 10), cZ(T3, 0.022, z + r + 0.03, z + r + 0.065, x, y, 12), tube(T3, [[x, y, z + r + 0.09], [x, y - 0.09, z + r + 0.10]], 0.011, 8)]));
export const GAU = [[-0.40, 4.10, 0.10, 'chest'], [-0.58, 2.30, 0.30, 'sep']];
export const gaugeGeo = T3 => ({ body: plain([...GAU.map(([x, y, z]) => cZ(T3, 0.085, z - 0.03, z + 0.03, x, y, 30)), tube(T3, [[-RS, 4.0, 0], [-0.40, 4.0, 0], [-0.40, 4.04, 0.08]], 0.010, 8), tube(T3, [[-0.52, 2.20, 0.18], [-0.58, 2.20, 0.28], [-0.58, 2.24, 0.29]], 0.010, 8)]), face: plain(GAU.map(([x, y, z]) => cZ(T3, 0.074, z + 0.03, z + 0.033, x, y, 30))) });

// ---------- structure, field equipment ----------
const LX = -0.80;   // middle of the ladder
export const structGeo = T3 => { const y = Y.pf, x0 = -1.30, x1 = 0.86, z0 = -1.05, z1 = 0.95, g = [], s = new T3.Shape(); s.moveTo(x0, -z0); s.lineTo(x1, -z0); s.lineTo(x1, -z1); s.lineTo(x0, -z1); s.closePath(); const h = new T3.Path(); h.absarc(0, 0, 0.31, 0, 2 * Math.PI, true); s.holes.push(h); const e = new T3.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); e.rotateX(-Math.PI / 2); e.translate(0, y, 0); g.push(e);
  for (const x of [x0 + 0.05, x1 - 0.05]) { g.push(box(T3, 0.09, y, 0.09, [x, y / 2, z0 + 0.05]), box(T3, 0.06, 0.07, z1 - z0, [x, y - 0.035, (z0 + z1) / 2])); g.push(tube(T3, [[x, y - 1.2, z0 + 0.05], [x, y - 0.05, z1 - 0.25]], 0.022, 8)); }
  for (const yy of [2.6, 5.2]) g.push(box(T3, x1 - x0, 0.07, 0.07, [(x0 + x1) / 2, yy, z0 + 0.05]));
  for (const [a, b] of [[[x0, z0], [x1, z0]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]], [[x0, z1], [x1, z1]]]) for (const q of z0 === a[1] && z0 === b[1] ? [] : [0.55, 1.10]) g.push(tube(T3, [[a[0], y + q, a[1]], [b[0], y + q, b[1]]], 0.014, 8));
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [-0.22, z1], [LX - 0.26, z0], [LX + 0.26, z0], [0.10, z0]]) g.push(cY(T3, 0.016, y, y + 1.11, x, z, 8));
  for (const [a, b] of [[x0, LX - 0.26], [LX + 0.26, x1]]) for (const q of [0.55, 1.10]) g.push(tube(T3, [[a, y + q, z0], [b, y + q, z0]], 0.014, 8));   // back rail, open at the ladder
  for (const q of [0.55, 1.10]) g.push(tube(T3, [[LX - 0.26, y + q, z0], [LX - 0.13, y + q - 0.045, z0], [LX, y + q - 0.06, z0], [LX + 0.13, y + q - 0.045, z0], [LX + 0.26, y + q, z0]], 0.008, 6));   // two chains across the opening
  const zl = z0 - 0.20, yt = y + 1.10, n = 27, w = 0.225, c0 = 2.30;   // ladder: 27 equal rung spaces, the last rung level with the platform; cage from 2.3 m, open towards the platform
  for (const x of [LX - w, LX + w]) { g.push(cY(T3, 0.018, 0, yt, x, zl, 8)); for (const yy of [2.6, 5.2, y - 0.035]) g.push(box(T3, 0.03, 0.05, 0.20 + (yy < 7 ? 0.05 : 0), [x, yy, z0 - 0.10 + (yy < 7 ? 0.025 : 0)])); }
  for (let k = 1; k <= n; k++) g.push(cX(T3, 0.010, LX - w, LX + w, k * (y + 0.03) / n, zl, 6));
  for (let i = 0; i <= 7; i++) g.push(tube(T3, Array.from({ length: 13 }, (_, q) => [LX + 0.36 * Math.cos(Math.PI * q / 12), c0 + (yt - c0) * i / 7, zl - 0.70 * Math.sin(Math.PI * q / 12)]), 0.012, 6));
  for (let i = 0; i <= 7; i++) for (const s_ of [-1, 1]) g.push(cX(T3, 0.012, LX + s_ * (s_ < 0 ? 0.36 : w), LX + s_ * (s_ < 0 ? w : 0.36), c0 + (yt - c0) * i / 7, zl, 6));
  for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8; g.push(box(T3, 0.03, yt - c0, 0.008, [LX + 0.36 * Math.cos(a), (c0 + yt) / 2, zl - 0.70 * Math.sin(a)])); }
  g.push(cY(T3, 0.035, y, 10.35, -0.62, -0.42, 14), cY(T3, 0.045, 10.28, 10.42, -0.62, -0.42, 16)); return plain(g); };
export const davitArm = T3 => cX(T3, 0.028, 0, Math.hypot(0.62, 0.42), 0, 0, 12);
export const rinseHose = T3 => plain([tube(T3, [[1.45, 0.03, 1.25], [1.05, 0.04, 1.35], [0.80, 0.95, 1.22], [0.52, 1.72, 0.98], [0.30, 1.96, 0.64]], 0.014, 8)]);   // the davit stands on the platform behind the head
export const barrGeo = T3 => { const c = [[-2.3, 1.75], [2.7, 1.75], [2.7, 0.75], [-2.3, 0.75]], g = []; c.forEach(([x, z]) => g.push(cY(T3, 0.025, 0, 1.02, x, z, 10), cY(T3, 0.12, 0, 0.03, x, z, 16))); [[0, 1], [1, 2], [0, 3]].forEach(([a, b]) => [0.6, 0.98].forEach(y => g.push(tube(T3, [[c[a][0], y, c[a][1]], [c[b][0], y, c[b][1]]], 0.012, 6)))); return plain(g); };
export const LNX = 0.0635, lanceGeo = T3 => plain([cY(T3, 0.0065, 0, 6.6, 0, 0, 10), cY(T3, 0.015, -0.04, 0.03, 0, 0, 12)]);         // lance drawn from its nozzle at y = 0
export const lanceHose = T3 => plain([tube(T3, [[0.40, Y.pf + 0.06, 0.75], [0.24, Y.pf + 0.06, 0.66], [0.22, 8.70, 0.52], [0.42, 9.10, 0.55]], 0.012, 8), tube(T3, [[0.50, Y.pf + 0.05, 0.75], [0.70, Y.pf + 0.05, 0.62], [0.90, Y.pf + 0.05, 0.62], [0.97, 8.0, 0.68], [0.97, 7.0, 1.05], [1.0, 3.5, 1.15], [1.15, 0.35, 1.30], [1.45, 0.30, 1.35]], 0.016, 8)]);
export const jetPump = T3 => plain([box(T3, 0.80, 0.42, 0.45, [1.85, 0.40, 1.38]), ...[-1, 1].flatMap(s => [-1, 1].map(q => cZ(T3, 0.10, 1.38 + q * 0.20 - 0.03, 1.38 + q * 0.20 + 0.03, 1.85 + s * 0.28, 0.10, 18))), cX(T3, 0.07, 1.6, 2.1, 0.70, 1.38, 18)]);
export const pedalGeo = T3 => plain([box(T3, 0.16, 0.05, 0.11, [0.45, Y.pf + 0.055, 0.75]), box(T3, 0.10, 0.012, 0.09, [0.44, Y.pf + 0.095, 0.75])]);
export const hoseGeo = T3 => plain([tube(T3, [[0, 0.10, 0], [0.05, 0.04, 0.25], [0.35, 0.03, 0.55]], 0.024, 10), ring(T3, 0.10, 0.16, 0.0, 0.012, 0.42, 0.60, 28), cY(T3, 0.10, 0.0, 0.006, 0.42, 0.60, 24)]);
export const screenGeo = T3 => plain([box(T3, 0.62, 0.62, 0.012, [0, 0, 0])]);
export const lampHand = T3 => plain([cY(T3, 0.022, 0, 0.16, 0, 0, 14), cY(T3, 0.034, -0.05, 0, 0, 0, 16)]);
export const THM = [[XR, 2.10, ZR + 0.06], [-0.42, 3.42, 0.10]];                                                                  // thermometers: juice to the top, foot of the steam chest
export const thermoGeo = T3 => ({ body: plain([...THM.map(([x, y, z]) => cZ(T3, 0.060, z - 0.02, z + 0.03, x, y, 26)), cX(T3, 0.012, -0.42, -RS, 3.42, 0.05, 8)]), face: plain(THM.map(([x, y, z]) => cZ(T3, 0.050, z + 0.03, z + 0.033, x, y, 26))) });
