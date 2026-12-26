// Geometry of the six-stage mixer-settler train. x along one stage (mixer left, settler right), y up, stages follow each other towards −z; stage 1 stands in the plane z = 0. Metres.
// Mixer 0.5 × 0.5 m with a 0.15 m six-blade disk turbine: Treybal (1980), Illustration 10.7, p. 525. Settler 0.483 × 1.93 m: Eq. (10.72) with length/diameter 4, p. 528, for the flow of that mixer. Everything else is the author's.
import { plain, boxG, rev, ring, cY, cZ, cX, ringZ, rX, tube } from '../cyclone/geom.js';
import { at, group } from '../../engine/geo.js';
import { GEO, LEG } from './model.js';
export { plain, boxG, rev, ring, cY, cZ, cX, ringZ, rX, tube, at, group };

export const DS = GEO.TS, RS = DS / 2, LS = 4 * DS, TW_ = 0.008, YS = 1.25, YB = YS - RS;                          // settler: diameter, radius, length, wall, axis height, bottom
export const XM = -1.10, RM = 0.25, YM = 0.80, HM = 0.50, YT = YM + HM, DI = 0.15, YI = YM + HM / 2;               // mixer: axis, radius, bottom, height, top, turbine diameter and height
export const PITCH = 1.20, NS = 6, ZN = n => -PITCH * (n - 1);                                                     // stages 1–6
export const Z1 = YB + LEG.Z1 * DS, Z3 = YB + LEG.Z3 * DS, Z2 = f => YB + f * DS;                                  // light overflow, interface, heavy overflow
export const RP = 0.026, YP = 0.45;                                                                                // process pipe radius, height of the two inlet lines
export const XF = -1.18, XE2 = -1.02, XR1 = 2.12, ZR1 = 0.24, XH = 1.72, YL = 0.84, XL = 2.40, XD = 2.62;          // risers to the mixer, raffinate riser, heavy outlet, foot of the leg, rising leg, falling leg
export const V = { V1: { p: [-1.78, YP, 0], a: 'x' }, V2: { p: [-0.42, YP, 0], a: 'x' }, V3: { p: [XR1, 0.62, ZR1], a: 'y' }, V4: { p: [XD, 0.62, 0], a: 'y' }, V5: { p: [1.52, 1.735, 0], a: 'x', r: 0.016 }, V6: { p: [-0.77, 1.42, 0], a: 'x', r: 0.016 } };   // V5 vent of the settler to the header, V6 nitrogen at the mixer lid, so that a purge sweeps mixer, spool and settler
export const B = [{ p: [-1.48, YP, 0], a: 'x' }, { p: [-0.72, YP, 0], a: 'x' }, { p: [XR1, 0.98, ZR1], a: 'y' }, { p: [XD, 0.98, 0], a: 'y' }, { p: [1.335, 1.735, 0], a: 'x', r: 0.016 }];   // figure-8 blinds; the last one in the vent
export const BL = [[-1.62, YP, 0], [-0.57, YP, 0], [XR1, 0.72, ZR1], [XD, 0.72, 0], [1.405, 1.735, 0]], DR = [1.95, YL, 0];              // bleeds between valve and blind; drain at the lowest point of settler and leg
export const SW = [-2.02, 1.18, 0.12], DROP = [-0.05, 2.36, 0], RD = 0.27, XV = 1.24, DRUM = [2.72, 0, 0.72], RAG = [LS + 0.10, YS - 0.012, 0];
const arcX = (T3, ri, ro, x0, x1, y, a, b, seg = 48) => { const g = new T3.LatheGeometry([[ri, x0], [ro, x0], [ro, x1], [ri, x1], [ri, x0]].map(p => new T3.Vector2(...p)), seg, a, b); g.rotateZ(-Math.PI / 2); g.translate(0, y, 0); return g; };   // angle 90° = straight down, −90° = straight up
const boltsX = (T3, r, x0, x1, n, y, z = 0, rb = 0.006) => Array.from({ length: n }, (_, k) => cX(T3, rb, x0, x1, y + r * Math.sin((k + 0.5) / n * 2 * Math.PI), z + r * Math.cos((k + 0.5) / n * 2 * Math.PI), 6));
const boltsY = (T3, r, y0, y1, n, x, z = 0, rb = 0.006) => Array.from({ length: n }, (_, k) => cY(T3, rb, y0, y1, x + r * Math.sin((k + 0.5) / n * 2 * Math.PI), z + r * Math.cos((k + 0.5) / n * 2 * Math.PI), 6));
const plate = (T3, r, y0, t, x, z, holes) => { const s = new T3.Shape(); s.absarc(0, 0, r, 0, 2 * Math.PI, false); holes.forEach(([hx, hr]) => { const p = new T3.Path(); p.absarc(hx, 0, hr, 0, 2 * Math.PI, true); s.holes.push(p); }); const g = new T3.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 32 }); g.rotateX(-Math.PI / 2); g.translate(x, y0, z); return g; };
export const DEPTH = 0.10, dishAt = r => DEPTH * Math.sqrt(Math.max(0, 1 - (r / RS) ** 2));                        // depth of the right-hand dished end at radius r

// ---------- stage 1, the one shown in detail ----------
const da = 0.17;
export const mixWall = T3 => plain([ring(T3, RM, RM + 0.006, YM, YS - 0.041, XM, 0, 56), ring(T3, RM, RM + 0.006, YS - 0.041, YS + 0.041, XM, 0, 56, Math.PI / 2 + da, 2 * Math.PI - 2 * da), ring(T3, RM, RM + 0.006, YS + 0.041, YT, XM, 0, 56)]);   // the straight wall alone, so that the real proportions are measured on it
export const mixGeo = T3 => plain([plate(T3, RM + 0.006, YM - 0.012, 0.012, XM, 0, [[XF - XM, RP], [XE2 - XM, RP]]), ring(T3, RM + 0.006, RM + 0.045, YT - 0.014, YT, XM, 0, 56),
  rX(T3, 0.041, 0.046, XM + RM * 0.985, -0.775, YS, 0, 32), rX(T3, 0.046, 0.080, -0.789, -0.775, YS, 0, 32), ...[0.6, 2.54, 3.74, 5.68].map(a => boxG(T3, 0.035, YM - 0.01, 0.035, [XM + (RM - 0.01) * Math.sin(a), (YM - 0.01) / 2, (RM - 0.01) * Math.cos(a)]))]);
export const lidGeo = T3 => plain([ring(T3, 0.014, RM + 0.045, YT + 0.002, YT + 0.016, XM, 0, 56), ...boltsY(T3, RM + 0.026, YT - 0.024, YT + 0.026, 16, XM), ring(T3, 0.014, 0.055, YT + 0.016, YT + 0.10, XM, 0, 32), ring(T3, 0.055, 0.075, YT + 0.016, YT + 0.028, XM, 0, 32)]);
export const driveGeo = (T3, x = XM, z = 0) => plain([...[-1, 1].map(s => boxG(T3, 0.014, 0.17, 0.10, [x + s * 0.075, YT + 0.10, z])), boxG(T3, 0.20, 0.014, 0.20, [x, YT + 0.192, z]), cY(T3, 0.085, YT + 0.20, YT + 0.46, x, z, 28), ...Array.from({ length: 14 }, (_, k) => { const a = k / 14 * 2 * Math.PI, g = boxG(T3, 0.006, 0.22, 0.014, [0, YT + 0.33, 0.088]); g.rotateY(a); g.translate(x, 0, z); return g; }), cY(T3, 0.090, YT + 0.46, YT + 0.50, x, z, 28), boxG(T3, 0.09, 0.08, 0.05, [x, YT + 0.34, z + 0.115])]);
export function rotorGeo(T3) {                                                                                     // about its own axis at the origin, height as built
  const h = 0.2 * DI, w = 0.25 * DI, rd = 0.375 * DI, g = [cY(T3, 0.010, YI - 0.02, YT + 0.20, 0, 0, 16), cY(T3, 0.020, YI - 0.022, YI + 0.022, 0, 0, 20), cY(T3, rd, YI - 0.002, YI + 0.002, 0, 0, 36), cY(T3, 0.026, YT + 0.105, YT + 0.165, 0, 0, 20), boxG(T3, 0.060, 0.022, 0.012, [0, YT + 0.135, 0])];
  for (let k = 1; k < 6; k++) { const b = boxG(T3, w, h, 0.003, [DI / 2 - w / 2, YI, 0]); b.rotateY(k * Math.PI / 3); g.push(b); } return plain(g);
}
export const bladeGeo = T3 => plain([boxG(T3, 0.25 * DI, 0.2 * DI, 0.003, [DI / 2 - 0.125 * DI, YI, 0])]);   // the first blade, left along x so that it can be measured
export const SPIN = { o: null };                                                                                   // the rotating group, so that the proportions are measured with it standing still
export const spoolGeo = T3 => plain([rX(T3, 0.041, 0.046, -0.771, -0.144, YS, 0, 32), rX(T3, 0.046, 0.080, -0.771, -0.757, YS, 0, 32), rX(T3, 0.046, 0.080, -0.158, -0.144, YS, 0, 32), ...boltsX(T3, 0.063, -0.798, -0.748, 8, YS), ...boltsX(T3, 0.063, -0.167, -0.117, 8, YS)]);
export const headGeo = T3 => plain([rX(T3, 0.041, RS + 0.055, -0.024, -0.004, YS, 0, 56), rX(T3, 0.041, 0.046, -0.140, -0.024, YS, 0, 32), rX(T3, 0.046, 0.080, -0.140, -0.126, YS, 0, 32), ...boltsX(T3, RS + 0.032, -0.036, 0.034, 20, YS), ...[-1, 1].map(s => boxG(T3, 0.012, 0.04, 0.012, [-0.045, YS + 0.17, s * 0.06])), boxG(T3, 0.012, 0.012, 0.132, [-0.065, YS + 0.17, 0])]);
export function shellBore(T3) {                                                                                    // the straight shell alone, so that the real proportions are measured on it
  const ro = RS + TW_, d = Math.asin(RP / RS), P = Math.PI;
  return plain([rX(T3, RS, ro, 0, XH - RP, YS, 0, 64), arcX(T3, RS, ro, XH - RP, XH + RP, YS, P / 2 + d, 2 * P - 2 * d, 60), rX(T3, RS, ro, XH + RP, LS, YS, 0, 64)]);
}
export function shellGeo(T3) {                                                                                     // open at the heavy outlet (bottom) and, in the dished end, at the light outlet (top) and the rag nozzle (centre)
  const ro = RS + TW_, d = Math.asin(RP / RS), P = Math.PI, dish = (r0, r1, a, b, n = 6) => { const i = [], o = []; for (let k = 0; k <= n; k++) { const r = r0 + (r1 - r0) * k / n; i.push([r, LS + dishAt(r)]); o.push([r1 === RS && k === n ? ro : r, LS + dishAt(r) + (k === n && r1 === RS ? 0 : TW_)]); } const g = new T3.LatheGeometry([...i, ...o.reverse(), i[0]].map(p => new T3.Vector2(...p)), 56, a, b); g.rotateZ(-P / 2); g.translate(0, YS, 0); return g; };
  const rl = Z1 - YS, dl = 0.024, dd = 0.13;
  return plain([rX(T3, ro, RS + 0.055, 0, 0.020, YS, 0, 64),
    dish(0.013, rl - dl, 0, 2 * P), dish(rl - dl, rl + dl, -P / 2 + dd, 2 * P - 2 * dd), dish(rl + dl, RS, 0, 2 * P, 8), ...[0.42, 1.50].flatMap(x => [boxG(T3, 0.10, 0.14, 0.40, [x, YB - 0.055, 0]), ...[-1, 1].map(s => boxG(T3, 0.05, YB - 0.12, 0.05, [x, (YB - 0.12) / 2, s * 0.17]))])]);
}
export const railGeo = T3 => plain([-1, 1].map(s => boxG(T3, 0.62, 0.008, 0.012, [0.32, YB + 0.044, s * 0.128])));
export function baffleGeo(T3) {                                                                                    // picket fence: upright bars on a ring
  const x = 0.13, g = [rX(T3, RS - 0.018, RS - 0.006, x - 0.008, x + 0.008, YS, 0, 48)]; for (let k = -6; k <= 6; k++) { const z = k * 0.034, h = Math.sqrt((RS - 0.010) ** 2 - z * z); g.push(boxG(T3, 0.012, 2 * h, 0.018, [x, YS, z])); } return plain(g);
}
export const XC = [0.29, 0.41];
export const coalFrame = T3 => plain([...XC.map(x => rX(T3, RS - 0.020, RS - 0.006, x - 0.005, x + 0.005, YS, 0, 48)), ...[-1, 1].flatMap(s => [-1, 1].map(q => cX(T3, 0.005, XC[0], XC[1], YS + s * 0.155, q * 0.160, 8))), boxG(T3, 0.010, 0.012, 0.16, [XC[0] - 0.045, YS, 0]), ...[-1, 1].map(s => boxG(T3, 0.045, 0.012, 0.010, [XC[0] - 0.022, YS, s * 0.075]))]);
export const coalPad = T3 => plain([cX(T3, RS - 0.020, XC[0] + 0.006, XC[1] - 0.006, YS, 0, 56)]);
export const lightGeo = T3 => plain([rX(T3, 0.022, 0.026, LS + dishAt(Z1 - YS) - 0.002, XR1 - 0.02, Z1 + 0.010, 0, 24), tube(T3, [[XR1 - 0.02, Z1 + 0.010, 0], [XR1, Z1 + 0.010, 0], [XR1, Z1 + 0.010, ZR1], [XR1, B[2].p[1] + 0.02, ZR1]], RP)]);
export const LEGTOP = 0.88;
export const legLow = T3 => plain([ring(T3, RP - 0.003, RP + 0.002, YL, YB + 0.004, XH, 0, 24), tube(T3, [[XH, YL, 0], [XL, YL, 0]], RP)]);
export const legUp = T3 => plain([rev(T3, [[RP + 0.004, YL], [RP + 0.010, YL], [RP + 0.010, YS - 0.10], [RP + 0.004, YS - 0.10], [RP + 0.004, YL]], XL, 0, 24)]);
export const legTop = T3 => plain([tube(T3, [[XL, YS - 0.16, 0], [XL, 1.5, 0], [XD, 1.5, 0]].map(p => [p[0], p[1] === 1.5 ? Z2(LEGTOP) + RP : p[1], 0]), RP), cY(T3, 0.034, YS - 0.13, YS - 0.09, XL, 0, 6), cY(T3, 0.014, Z2(LEGTOP) + RP, 1.585, (XL + XD) / 2, 0, 12)]);
export const legDown = T3 => plain([tube(T3, [[XD, Z2(LEGTOP) + RP, 0], [XD, B[3].p[1] + 0.02, 0]], RP)]);
export const ragGeo = T3 => plain([-0.062, 0].map((d, i) => { const x0 = LS + dishAt(Math.abs(RAG[1] + d - YS)); return [cX(T3, 0.011, x0 - 0.002, x0 + 0.12, RAG[1] + d, 0, 14), cX(T3, 0.022, x0 + 0.03, x0 + 0.075, RAG[1] + d, 0, 16), boxG(T3, 0.012, 0.012, 0.07, [x0 + 0.052, RAG[1] + d, 0.045])]; }));
export const sightGeo = T3 => ({ frame: plain([boxG(T3, 0.085, 0.44, 0.022, [1.06, YS, RS + 0.012]), ...[-1, 1].flatMap(s => [-0.19, -0.06, 0.06, 0.19].map(d => cZ(T3, 0.006, RS + 0.02, RS + 0.034, 1.06 + s * 0.033, YS + d, 6)))]) });
export const GY = 48;                                                                                              // the glass is painted row by row from the level in the vessel
export const sightFace = T3 => { const g = new T3.PlaneGeometry(0.036, 0.38, 1, GY - 1).translate(1.06, YS, RS + 0.026); g.setAttribute('color', new T3.Float32BufferAttribute(new Float32Array(GY * 6), 3)); return g; };
const breakGeo = (T3, n, y) => tube(T3, [[(XL + XD) / 2, y, ZN(n)], [(XL + XD) / 2, 1.62, ZN(n)], [(XL + XD) / 2, 1.62, ZN(n) - 0.12], [XV, 1.62, ZN(n) - 0.12], [XV, 1.62, ZN(n)]], 0.009, 10);   // siphon break: top of the leg to the gas space (Perry Fig. 15-65)
export const ventGeo = T3 => plain([ring(T3, 0.014, 0.020, YS + RS, 1.735, XV, 0, 20), tube(T3, [[XV, 1.72, 0], [XV, 1.735, 0], [1.52, 1.735, 0], [1.70, 1.735, 0], [1.70, 2.02, 0]], 0.016, 12), breakGeo(T3, 1, Z2(LEGTOP) + RP), tube(T3, [[XM + 0.17, YT + 0.010, 0], [XM + 0.17, 1.42, 0], [-0.77, 1.42, 0], [-0.67, 1.42, 0]], 0.016, 12), cX(T3, 0.030, -0.67, -0.62, 1.42, 0, 20), cY(T3, 0.014, 1.735, 1.765, XV, 0, 12)]);
export const gaugeGeo = T3 => plain([cY(T3, 0.008, 1.765, 1.80, XV, 0, 10), cZ(T3, 0.045, -0.014, 0.014, XV, 1.845, 28)]);
export const capGeo = T3 => cX(T3, 0.036, -0.635, -0.600, 1.42, 0, 20);
export const headerGeo = T3 => { const z = ZN(NS) - 0.2; return plain([cZ(T3, 0.030, z, 0.12, 1.70, 2.05), cY(T3, 0.030, 2.05, 2.62, 1.70, z)]); };
export const dialGeo = T3 => cZ(T3, 0.038, 0.0142, 0.0155, XV, 1.845, 28);
export const needle = T3 => boxG(T3, 0.004, 0.030, 0.002, [0, 0.011, 0]);
export const drainGeo = T3 => plain([cY(T3, 0.013, YL - 0.15, YL, DR[0], 0, 14), cY(T3, 0.024, YL - 0.105, YL - 0.060, DR[0], 0, 16)]);
export const bleedGeo = T3 => plain(BL.map(([x, y, z], i) => i < 2 || i === 4 ? [cY(T3, 0.009, y - 0.12, y, x, z, 12), cY(T3, 0.018, y - 0.085, y - 0.050, x, z, 14)] : [cX(T3, 0.009, x, x + 0.13, y, z, 12), cX(T3, 0.018, x + 0.055, x + 0.090, y, z, 14)]));
export const lever = T3 => boxG(T3, 0.075, 0.010, 0.010, [0.030, 0, 0]);
export function valveGeo(T3, k) { const { p: [x, y, z], a, r = RP } = V[k], q = r / RP;                             // body along x or y, stem to the front
  const b = a === 'x' ? [cX(T3, r + 0.014, x - 0.055, x + 0.055, y, z, 18), ...[-1, 1].map(s => rX(T3, 0.01, r + 0.028, x + s * 0.060 - 0.006, x + s * 0.060 + 0.006, y, z, 20))] : [cY(T3, r + 0.014, y - 0.055, y + 0.055, x, z, 18), ...[-1, 1].map(s => ring(T3, 0.01, r + 0.028, y + s * 0.060 - 0.006, y + s * 0.060 + 0.006, x, z, 20))];
  return plain([...b, cZ(T3, 0.022 * Math.max(0.8, q), z, z + 0.085, x, y, 14), cZ(T3, 0.006, z + 0.085, z + 0.15, x, y, 8)]); }
export const wheelGeo = (T3, r = 0.050) => plain([new T3.TorusGeometry(r, 0.006, 8, 24), boxG(T3, 2 * r, 0.008, 0.007, [0, 0, 0]), boxG(T3, 0.008, 2 * r, 0.007, [0, 0, 0])]);
export function blindGeo(T3, b, solid) { const r = b.r ?? RP, d = 2 * r + 0.045, mk = (z, s) => b.a === 'x' ? (s ? cX(T3, r + 0.016, -0.004, 0.004, 0, z, 24) : rX(T3, r, r + 0.016, -0.004, 0.004, 0, z, 24)) : (s ? cY(T3, r + 0.016, -0.004, 0.004, 0, z, 24) : ring(T3, r, r + 0.016, -0.004, 0.004, 0, z, 24));
  return solid ? mk(d, true) : plain([mk(0, false), b.a === 'x' ? boxG(T3, 0.008, 0.016, 0.030, [0, 0, d / 2]) : boxG(T3, 0.016, 0.008, 0.030, [0, 0, d / 2])]); }
export const blOff = b => 2 * (b.r ?? RP) + 0.045;
export const flangeGeo = T3 => plain(B.map(({ p: [x, y, z], a, r = RP }) => [-1, 1].map(s => a === 'x' ? [rX(T3, r, r + 0.028, x + s * 0.013 - 0.007, x + s * 0.013 + 0.007, y, z, 24), ...(s > 0 ? boltsX(T3, r + 0.020, x - 0.026, x + 0.026, 4, y, z, 0.0035) : [])] : [ring(T3, r, r + 0.028, y + s * 0.013 - 0.007, y + s * 0.013 + 0.007, x, z, 24), ...(s > 0 ? boltsY(T3, r + 0.020, y - 0.026, y + 0.026, 4, x, z, 0.0035) : [])])));

// ---------- pipes ----------
export const LR = n => ZN(n) - 0.78, LE = n => ZN(n) - 0.46, YR = 0.13, YE = 0.27, XPR = 0.95, XPE = 0.20;          // lanes behind stage n: raffinate n going back, extract n + 1 coming forward; pump positions
export const pipeFeed = T3 => plain([tube(T3, [[-2.45, YP, 0], [B[0].p[0] - 0.02, YP, 0]], RP), tube(T3, [[B[0].p[0] + 0.02, YP, 0], [XF, YP, 0], [XF, YM - 0.004, 0]], RP), rX(T3, RP, RP + 0.03, -2.46, -2.445, YP, 0, 20)]);
export const rPath = n => [[XR1, 1.0, ZN(n) + ZR1], [XR1, YR, ZN(n) + ZR1], [XR1, YR, LR(n)], [XF, YR, LR(n)], [XF, YR, ZN(n + 1)], [XF, YM, ZN(n + 1)]];
export const ePath = n => [[XD, 1.0, ZN(n)], [XD, YE, ZN(n)], [XD, YE, LE(n - 1)], ...(n === 2 ? [[-0.12, YE, LE(1)], [-0.12, YP, LE(1)], [-0.12, YP, 0], [XE2, YP, 0], [XE2, YM, 0]] : [[XE2, YE, LE(n - 1)], [XE2, YE, ZN(n - 1)], [XE2, YM, ZN(n - 1)]])];
export const pipeR1 = T3 => plain([tube(T3, [[XR1, B[2].p[1] - 0.02, ZR1], ...rPath(1).slice(1)], RP)]);
export const pipeE2 = T3 => plain([tube(T3, [...ePath(2).slice(0, -2), [B[1].p[0] + 0.02, YP, 0]], RP), tube(T3, [[B[1].p[0] - 0.02, YP, 0], [XE2, YP, 0], [XE2, YM - 0.004, 0]], RP)]);
export const pipeE1 = T3 => plain([tube(T3, [[XD, B[3].p[1] - 0.02, 0], [XD, YE, 0], [3.25, YE, 0]], RP), rX(T3, RP, RP + 0.03, 3.24, 3.255, YE, 0, 20)]);
export const pipesR = T3 => plain([2, 3, 4, 5].map(n => tube(T3, rPath(n), RP, 10)).concat([tube(T3, [[XR1, 1.0, ZN(6) + ZR1], [XR1, YR, ZN(6) + ZR1], [3.25, YR, ZN(6) + ZR1]], RP, 10)]));
export const pipesE = T3 => plain([3, 4, 5, 6].map(n => tube(T3, ePath(n), RP, 10)).concat([tube(T3, [[-2.45, YP, ZN(6)], [XE2, YP, ZN(6)], [XE2, YM, ZN(6)]], RP, 10)]));
const pump = (T3, x, y, z) => [cX(T3, 0.075, x - 0.03, x + 0.03, y, z, 24), cX(T3, 0.055, x + 0.07, x + 0.25, y + 0.02, z, 20), cX(T3, 0.020, x + 0.03, x + 0.07, y + 0.02, z, 12), boxG(T3, 0.36, 0.02, 0.13, [x + 0.10, 0.045, z]), boxG(T3, 0.05, Math.max(0.02, y - 0.055), 0.08, [x + 0.16, 0.05 + (y - 0.055) / 2, z])];
export const pumpsGeo = T3 => plain([1, 2, 3, 4, 5].map(n => [pump(T3, XPR, YR + 0.0, LR(n)), pump(T3, XPE, YE, LE(n))]));

// ---------- stages 2–6, outside only ----------
export const otherMix = T3 => plain([2, 3, 4, 5, 6].map(n => { const z = ZN(n); return [cY(T3, RM + 0.006, YM, YT, XM, z, 40), cY(T3, RM + 0.045, YT - 0.012, YT + 0.014, XM, z, 40), cX(T3, 0.046, XM + RM, 0, YS, z, 20), rX(T3, 0.046, 0.08, -0.79, -0.76, YS, z, 24), rX(T3, 0.046, 0.08, -0.16, -0.13, YS, z, 24), ...[0.6, 2.54, 3.74, 5.68].map(a => boxG(T3, 0.035, YM, 0.035, [XM + (RM - 0.01) * Math.sin(a), YM / 2, z + (RM - 0.01) * Math.cos(a)]))]; }));
export const otherSet = T3 => plain([2, 3, 4, 5, 6].map(n => { const z = ZN(n), g = new T3.SphereGeometry(RS + TW_, 32, 12, 0, 2 * Math.PI, 0, Math.PI / 2); g.scale(1, (DEPTH + TW_) / (RS + TW_), 1); g.rotateZ(-Math.PI / 2); g.translate(LS, YS, z); return [cX(T3, RS + TW_, 0, LS, YS, z, 44), cX(T3, RS + 0.055, -0.022, 0.020, YS, z, 44), g, ...[0.42, 1.50].flatMap(x => [boxG(T3, 0.10, 0.14, 0.40, [x, YB - 0.055, z]), ...[-1, 1].map(s => boxG(T3, 0.05, YB - 0.12, 0.05, [x, (YB - 0.12) / 2, z + s * 0.17]))])]; }));
export const otherDrive = T3 => plain([2, 3, 4, 5, 6].map(n => [driveGeo(T3, XM, ZN(n))]));
export const otherOut = T3 => ({ r: plain([2, 3, 4, 5, 6].map(n => tube(T3, [[LS + 0.03, Z1 + 0.01, ZN(n)], [XR1, Z1 + 0.01, ZN(n)], [XR1, Z1 + 0.01, ZN(n) + ZR1], [XR1, 1.0, ZN(n) + ZR1]], RP, 10))), e: plain([2, 3, 4, 5, 6].map(n => { const y = Z2([0, 0, 0.872, 0.860, 0.845, 0.827, 0.808][n]) + RP; return [tube(T3, [[XH, YB, ZN(n)], [XH, YL, ZN(n)], [XL, YL, ZN(n)], [XL, y, ZN(n)], [XD, y, ZN(n)], [XD, 1.0, ZN(n)]], RP, 10)]; })), v: plain([2, 3, 4, 5, 6].map(n => [breakGeo(T3, n, Z2([0, 0, 0.872, 0.860, 0.845, 0.827, 0.808][n]) + RP), cY(T3, 0.016, YS + RS, 1.735, XV, ZN(n), 12), tube(T3, [[XV, 1.735, ZN(n)], [1.70, 1.735, ZN(n)], [1.70, 2.02, ZN(n)]], 0.016, 10)])) });

// ---------- surroundings and job ----------
export const switchGeo = T3 => { const [x, y, z] = SW; return { box: plain([-0.17, 0, 0.17].map(d => boxG(T3, 0.13, 0.20, 0.08, [x + d, y, z]))), post: plain([boxG(T3, 0.05, y - 0.08, 0.05, [x, (y - 0.08) / 2, z - 0.05]), boxG(T3, 0.52, 0.26, 0.015, [x, y, z - 0.05])]), face: plain([-0.17, 0, 0.17].map(d => boxG(T3, 0.09, 0.05, 0.004, [x + d, y - 0.055, z + 0.042]))), handle: boxG(T3, 0.018, 0.075, 0.020, [0, 0, 0]) }; };
export const bundGeo = T3 => { const x0 = -2.40, x1 = 3.20, z0 = ZN(NS) - 0.55, z1 = 1.25, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; return plain([boxG(T3, x1 - x0, 0.03, z1 - z0, [cx, 0.005, cz]), ...[z0, z1].map(z => boxG(T3, x1 - x0, 0.09, 0.05, [cx, 0.045, z])), ...[x0, x1].map(x => boxG(T3, 0.05, 0.09, z1 - z0, [x, 0.045, cz]))]); };
export const cdGeo = T3 => plain([cX(T3, 0.040, -2.2, 2.35, 0.075, 0.46, 20), ...[-1.62, -0.57, 1.42, 1.95, 2.30].map(x => [cY(T3, 0.020, 0.075, 0.17, x, 0.46, 14), cY(T3, 0.030, 0.15, 0.17, x, 0.46, 16)])]);
export const drumGeo = T3 => { const [x, , z] = DRUM; return plain([cY(T3, 0.17, 0.05, 0.56, x, z, 36), ...[0.06, 0.22, 0.39, 0.55].map(y => ring(T3, 0.17, 0.178, y - 0.006, y + 0.006, x, z, 36)), cY(T3, 0.018, 0.56, 0.62, x - 0.08, z, 12), cY(T3, 0.012, 0.56, 0.74, x + 0.09, z, 12), cY(T3, 0.030, 0.74, 0.80, x + 0.09, z, 16), boxG(T3, 0.44, 0.03, 0.44, [x, 0.035, z])]); };
export const bondGeo = T3 => tube(T3, [[DRUM[0] - 0.17, 0.45, DRUM[2]], [2.36, 0.30, 0.52], [1.95, 0.55, 0.26], [1.62, 0.93, 0.20]], 0.006, 8);
export const ragHose = T3 => tube(T3, [[RAG[0] + 0.12, RAG[1], 0], [2.23, RAG[1] - 0.10, 0.12], [2.32, 0.95, 0.42], [2.50, 0.72, 0.66], [DRUM[0] - 0.08, 0.64, DRUM[2]]], 0.013, 12);
export const HOSE = [[[-1.62, 0.33, 0], [-1.62, 0.25, 0.18], [-1.62, 0.17, 0.46]], [[-0.57, 0.33, 0], [-0.57, 0.25, 0.18], [-0.57, 0.17, 0.46]], [[XR1 + 0.13, 0.72, ZR1], [XR1 + 0.19, 0.58, 0.34], [2.30, 0.30, 0.44], [2.30, 0.17, 0.46]], [[XD + 0.13, 0.72, 0], [XD + 0.15, 0.52, 0.20], [2.42, 0.32, 0.42], [2.30, 0.17, 0.46]], [[1.405, 1.615, 0], [1.405, 1.52, 0.16], [1.42, 1.25, 0.34], [1.42, 0.60, 0.42], [1.42, 0.17, 0.46]], [[DR[0], YL - 0.15, 0], [DR[0], 0.42, 0.22], [DR[0], 0.17, 0.46]]];   // bleeds B1–B5, then the drain
export const hoseGeo = (T3, k) => { const [a, b] = HOSE[k]; return plain([tube(T3, HOSE[k], 0.012, 10), new T3.SphereGeometry(0.024, 14, 10).translate(...a.map((v, i) => v + 0.75 * (b[i] - v)))]); };   // the bulge is the sight piece
export const outHose = T3 => tube(T3, OUTH, 0.013, 12);
export const OUTH = [[1.405, 1.615, 0], [1.405, 1.54, 0.16], [1.80, 1.62, 0.40], [2.55, 1.95, 0.50], [3.10, 2.50, 0.50]];   // first purge gas outdoors in step 13
export const WHOSE = [[-1.62, 0.33, 0], [-1.66, 0.22, 0.30], [-1.74, 0.16, 0.62], [-1.74, 0.20, 0.80]];               // water from the break tank to B1
export const waterGeo = T3 => { const x = -1.74, z = 1.02, w = 0.40, h = 0.36, y = 0.05; return plain([boxG(T3, w, 0.02, w, [x, y + 0.01, z]), ...[-1, 1].flatMap(s => [boxG(T3, 0.015, h, w, [x + s * (w - 0.015) / 2, y + h / 2, z]), boxG(T3, w, h, 0.015, [x, y + h / 2, z + s * (w - 0.015) / 2])]), cY(T3, 0.014, y + h + 0.10, y + h + 0.40, x, z + 0.05, 12), boxG(T3, 0.03, y + h + 0.36, 0.03, [x, (y + h + 0.40) / 2, z + 0.24]), boxG(T3, 0.03, 0.03, 0.20, [x, y + h + 0.385, z + 0.15]), cY(T3, 0.040, 0.05, 0.16, x, z - 0.28 + 0.03, 16), tube(T3, WHOSE, 0.013, 10)]); };   // open tank, filled from above through an air gap
export const bagGeo = T3 => cX(T3, RS - 0.003, XC[0] - 0.075, XC[1] + 0.020, YS, 0, 40);
export const n2Hose = T3 => tube(T3, [[-0.63, 1.42, 0], [-0.48, 1.40, 0.14], [-0.30, 1.05, 0.48], [0.10, 0.62, 0.88], [0.36, 0.42, 1.00]], 0.012, 12);
export const n2Geo = T3 => plain([cY(T3, 0.085, 0.05, 0.98, 0.42, 1.02, 28), cY(T3, 0.030, 0.98, 1.06, 0.42, 1.02, 16), boxG(T3, 0.24, 0.02, 0.24, [0.42, 0.04, 1.02])]);
export const trolley = T3 => plain([boxG(T3, 0.70, 0.02, 0.44, [-0.42, 0.52, 0.94]), ...[-1, 1].flatMap(s => [-1, 1].map(q => boxG(T3, 0.025, 0.46, 0.025, [-0.42 + s * 0.32, 0.29, 0.94 + q * 0.19]))), ...[-1, 1].flatMap(s => [-1, 1].map(q => cZ(T3, 0.035, 0.94 + q * 0.19 - 0.012, 0.94 + q * 0.19 + 0.012, -0.42 + s * 0.32, 0.055, 16)))]);
export const standGeo = T3 => plain([boxG(T3, 0.03, 0.03, 0.44, [-0.45, 0.93, 0]), ...[-1, 1].map(s => boxG(T3, 0.03, 0.88, 0.03, [-0.45, 0.47, s * 0.19])), boxG(T3, 0.32, 0.025, 0.44, [-0.45, 0.035, 0]), boxG(T3, 0.05, 0.26, 0.05, [-0.45, 1.075, 0])]);
export const detGeo = T3 => plain([boxG(T3, 0.07, 0.12, 0.035, [-0.20, 0.60, 0.86]), cX(T3, 0.004, -0.60, -0.24, 0.545, 0.86, 8)]);

// ---------- contents, painted in the plane of the cutaway ----------
export const NX = 120, NY = 48;
export function faceGeo(T3) { const g = new T3.PlaneGeometry(1, 1, NX - 1, NY - 1), p = g.attributes.position; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const y = (1 - 2 * j / (NY - 1)) * (RS - 0.0005), x1 = LS + dishAt(Math.abs(y)); p.setXYZ(j * NX + i, x1 * i / (NX - 1), YS + y, 0); } g.setAttribute('color', new T3.Float32BufferAttribute(new Float32Array(NX * NY * 3), 3)); return g; }
export const mixFace = T3 => new T3.PlaneGeometry(2 * RM, HM).translate(XM, YM + HM / 2, 0);
export const leadGeo = T3 => tube(T3, [[DROP[0] - 0.24, DROP[1] - 0.12, 0], [-0.62, 1.95, 0.02], [XM + 0.12, YS - 0.03, 0.02]], 0.004, 8);
