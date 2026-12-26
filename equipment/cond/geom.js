// Geometry of the horizontal shell-side condenser (TEMA type AET). Real: tube size, length, pitch, count, passes, bundle and shell diameter, baffle spacing and cut (Ex 19.7).
// Everything else here (thicknesses, flanges, nozzles, heads, saddles, piping, valves) is visual and chosen by the author.
import { lathe, cylX, cylY, ringX, ringY, dishX, at, group, mergeGeometries } from '../../engine/geo.js';
import * as M from './model.js';
const E = M.EX, BK = M.book();
export const YS = 1.75, RS = BK.d.Ds / 2, TW = 0.012, L = E.L, TS = 0.06, RF = BK.p2.Db / 2 + 0.022, RFL = RS + 0.095;      // shell axis; inside radius; wall; tube length; tubesheet thickness; floating tubesheet radius; flange radius
export const XR = L + TS + 0.01, XCH = -TS - 0.80, XCV = XCH - 0.08, XSC = XR + 0.30, XEND = XSC + 0.28;                    // rear shell flange face; channel front face; cover front; shell cover barrel end; far end
export const XB = [0.90, 0.90 + 2 * RS, 0.90 + 4 * RS, 0.90 + 6 * RS];                                                    // baffles, one shell diameter apart
export const YLANE = E.pt / 2 + M.LANE / 2 + (M.SPLIT - 1) * E.pt + (E.pt + M.LANE) / 2;                                   // centre of the upper pass lane above the shell axis
export const XV = 0.45, XC = 4.45, XT = 4.70, XP = 2.60, XW = -TS - 0.40, XD = -TS - 0.14;                                // vapour inlet, condensate outlet, vent, relief valve, water nozzles, channel vent and drain
export const NZ = { vap: 0.17, cond: 0.09, vent: 0.025, rel: 0.05, win: 0.14, wout: 0.14 };
export const YTOP = YS + RS + TW, YBOT = YS - RS - TW;
export const LN = { vap: { x: XV, r: NZ.vap, y: YTOP + 0.74, up: YTOP + 0.30 }, cond: { x: XC, r: NZ.cond, y: 0.62, up: YBOT - 0.25 }, vent: { x: XT, r: NZ.vent, y: YTOP + 0.34, up: YTOP + 0.16 }, rel: { x: XP + 0.16, r: 0.06, y: YTOP + 0.50 },
  win: { x: XW, r: NZ.win, y: 0.62, up: YBOT - 0.25 }, wout: { x: XW, r: NZ.wout, y: YTOP + 0.74, up: YTOP + 0.30 } };
export const ZB = -1.05, ZV1 = -1.45, ZV2 = -2.00, ZE = -2.55;
export const VALVES = [['vap', ZV1], ['vap', ZV2], ['cond', ZV1], ['cond', ZV2], ['vent', ZV1], ['rel', ZV1], ['win', ZV1], ['wout', ZV1]];   // order of the lock tags
export const BLINDS = ['vap', 'cond', 'vent', 'rel'];
export { cylX, cylY, ringX, ringY, dishX, at, group, mergeGeometries };

export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export const plain = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export const cylZ = (T3, r, z0, z1, x, y, seg = 20) => { const g = new T3.CylinderGeometry(r, r, Math.abs(z1 - z0), seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
export const ringZ = (T3, ri, ro, z0, z1, x, y, seg = 28) => { const g = ringX(T3, ri, ro, Math.min(z0, z1), Math.max(z0, z1), seg); g.rotateY(-Math.PI / 2); g.translate(x, y, 0); return g; };
export function tube(T3, pts, r, seg = 14) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
const onAxis = g => g.translate(0, YS, 0);
export const boltsC = (T3, x0, x1, R, n, rb) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return cylX(T3, rb, x0, x1, 6).translate(0, YS + R * Math.cos(a), R * Math.sin(a)); });

// ---------- tubes: positions [y, z] about the shell axis, lowest first ----------
export const TUBES = M.LAY().tubes.map(([z, y]) => [y, z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
export const tubeGeo = (T3, r = E.do / 2, x0 = -TS, x1 = L + TS, seg = 8) => cylX(T3, r, x0, x1, seg, true);
export const endGeo = (T3, dir) => { const g = new T3.CircleGeometry(E.di / 2, 8); g.rotateY(dir * Math.PI / 2); return g; };                // dark bore at a tube end
export const passOf = y => (y < -YLANE ? 1 : y < 0 ? 2 : y < YLANE ? 3 : 4);                                                                // water pass of a tube row, 1 = bottom
export const JOB = TUBES.find(([y, z]) => y > 0.10 && y < 0.13 && z < -0.10 && z > -0.14);                                                    // the leaking tube of the field job

// ---------- shell, heads, covers ----------
const flange = (T3, x0, x1, ri = RS + TW, ro = RFL) => onAxis(ringX(T3, ri, ro, x0, x1, 64));
export const shellGeo = T3 => plain([onAxis(ringX(T3, RS + 0.0004, RS + TW, 0, XR, 72)), flange(T3, 0, 0.07), flange(T3, XR - 0.07, XR)]);
export const boreGeo = T3 => onAxis(lathe(T3, [[XR, RS], [0, RS]], 72));                      // inside surface of the shell, a mesh of its own so that the bore can be measured
export const shellCoverGeo = T3 => plain([onAxis(ringX(T3, RS, RS + TW, XR, XSC, 72)), flange(T3, XR, XR + 0.07), onAxis(dishX(T3, RS + TW, XSC, XEND - XSC, 1, TW, 72))]);
export const channelGeo = T3 => plain([onAxis(ringX(T3, RS, RS + TW, XCH, -TS, 72)), flange(T3, -TS - 0.07, -TS), flange(T3, XCH, XCH + 0.07)]);
export const coverGeo = T3 => onAxis(cylX(T3, RFL, XCV, XCH, 64));
export const sheetGeo = T3 => onAxis(cylX(T3, RFL, -TS, 0, 64));
export const floatSheetGeo = T3 => onAxis(cylX(T3, RF, L, L + TS, 64));
export const floatCoverGeo = T3 => plain([onAxis(ringX(T3, RF - 0.075, RF, L + TS, L + TS + 0.05, 64)), onAxis(dishX(T3, RF - 0.03, L + TS + 0.05, 0.22, 1, TW, 64))]);
export const partitionGeo = T3 => ({ front: plain([1, -1].map(s => { const w = Math.sqrt(RS * RS - YLANE * YLANE); return boxG(T3, -TS - XCH - 0.004, 0.012, 2 * w - 0.004, [(XCH - TS) / 2, YS + s * YLANE, 0]); })),
  rear: boxG(T3, 0.24, 0.012, 2 * (RF - 0.08), [L + TS + 0.12, YS, 0]) });
export const boltGeo = T3 => ({ cover: plain(boltsC(T3, XCV - 0.03, XCH + 0.10, RFL - 0.04, 36, 0.013)), sheet: plain(boltsC(T3, -TS - 0.10, 0.10, RFL - 0.04, 36, 0.013)), rear: plain(boltsC(T3, XR - 0.10, XR + 0.10, RFL - 0.04, 36, 0.013)),
  float: plain(boltsC(T3, L + TS - 0.02, L + TS + 0.08, RF - 0.035, 28, 0.010)) });
export const gasketGeo = T3 => ({ cover: onAxis(ringX(T3, RS + 0.002, RS + 0.06, XCH - 0.004, XCH + 0.002, 64)), sheet: plain([-TS, 0].map(x => onAxis(ringX(T3, RS + 0.002, RS + 0.06, x - 0.003, x + 0.003, 64)))),
  rear: onAxis(ringX(T3, RS + 0.002, RS + 0.06, XR - 0.003, XR + 0.003, 64)), float: onAxis(ringX(T3, RF - 0.07, RF - 0.01, L + TS - 0.002, L + TS + 0.004, 64)) });
// test ring: bolted to the rear shell flange, with a packing gland around the floating tubesheet (after TEMA Figure E-4.1.3-2)
export const testRingGeo = T3 => ({ ring: plain([onAxis(ringX(T3, RF + 0.022, RFL, XR + 0.003, XR + 0.05, 64)), ...boltsC(T3, XR - 0.10, XR + 0.08, RFL - 0.04, 18, 0.013)]), gland: onAxis(ringX(T3, RF + 0.002, RF + 0.05, XR + 0.05, XR + 0.085, 64)),
  packing: onAxis(ringX(T3, RF + 0.001, RF + 0.022, XR - 0.02, XR + 0.05, 64)) });

// ---------- baffles: segmental, cut vertical, alternating sides; a notch at the bottom lets condensate pass ----------
export function baffleGeo(T3, x, side) {                                  // side +1: the plate covers z ≤ c and leaves its window at +z
  const R = RS - 0.004, c = (1 - 2 * E.cut / 100) * R, a0 = Math.acos(c / R), s = new T3.Shape(), n = 40, pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (2 * Math.PI - 2 * a0) * i / n, u = side * R * Math.cos(a), v = R * Math.sin(a); if (v < -R + 0.035 && Math.abs(u) < 0.05) continue; pts.push([-u, v]); }   // shape x = −z, shape y = up
  s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
  const g = new T3.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - 0.006, YS, 0); return g;
}
export const bafflesGeo = T3 => XB.map((x, i) => baffleGeo(T3, x, i % 2 ? 1 : -1));       // the first plate leaves its window on the −z side, the next on the +z side
// tie rods with spacers: the rods on the +z side hold the plates that cover that side (first and third), the others the second and fourth
export const TIE = [[0, 0.522], [0, -0.522], [YLANE, 0.478], [YLANE, -0.478], [-YLANE, 0.478], [-YLANE, -0.478]];
export const tieGeo = T3 => plain(TIE.flatMap(([y, z]) => { const xs = XB.filter((_, i) => (z > 0) === (i % 2 === 0)), end = xs[xs.length - 1];
  return [cylX(T3, 0.008, 0, end + 0.03, 8).translate(0, YS + y, z), ...xs.map(x => cylX(T3, 0.014, x + 0.006, x + 0.03, 8).translate(0, YS + y, z)), ...xs.map((x, i) => cylX(T3, 0.013, i ? xs[i - 1] + 0.03 : 0, x - 0.006, 8, true).translate(0, YS + y, z))]; }));
export const impGeo = T3 => plain([boxG(T3, 0.46, 0.010, 0.34, [XV, YS + 0.525, 0]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => boxG(T3, 0.012, 0.022, 0.012, [XV + a * 0.21, YS + 0.541, b * 0.06]))]);

// ---------- nozzles ----------
const flY = (T3, x, y, ri, s) => { const ro = ri + 0.06, R = ro - 0.02, n = ri > 0.05 ? 12 : 4; return [ringY(T3, ri, ro, Math.min(y, y - s * 0.03), Math.max(y, y - s * 0.03), 32).translate(x, 0, 0), ...Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return cylY(T3, 0.008, y - 0.05, y + 0.05, 6).translate(x + R * Math.cos(a), 0, R * Math.sin(a)); })]; };
const noz = (T3, x, y0, y1, r) => [ringY(T3, r, r + 0.008, Math.min(y0, y1), Math.max(y0, y1), 32).translate(x, 0, 0), ...flY(T3, x, y1, r, Math.sign(y1 - y0))];
export const shellNozzles = T3 => plain([...noz(T3, XV, YTOP - 0.02, LN.vap.up, NZ.vap), ...noz(T3, XC, YBOT + 0.02, LN.cond.up, NZ.cond), ...noz(T3, XT, YTOP - 0.01, LN.vent.up, NZ.vent), ...noz(T3, XP, YTOP - 0.01, YTOP + 0.18, NZ.rel)]);
export const chanNozzles = T3 => plain([...noz(T3, XW, YBOT + 0.02, LN.win.up, NZ.win), ...noz(T3, XW, YTOP - 0.02, LN.wout.up, NZ.wout)]);
const SX = [1.0, 3.9];
export const saddleGeo = T3 => plain(SX.flatMap(x => [...[-0.36, 0, 0.36].map(z => { const h = YS - Math.sqrt((RS + TW) ** 2 - z * z) - 0.62; return boxG(T3, 0.18, h, 0.014, [x, 0.62 + h / 2, z]); }), boxG(T3, 0.014, YS - RS - 0.62, 0.86, [x, 0.62 + (YS - RS - 0.62) / 2, 0]), boxG(T3, 0.24, 0.02, 0.92, [x, 0.61, 0]),
  (() => { const g = new T3.CylinderGeometry(RS + TW + 0.012, RS + TW + 0.012, 0.20, 40, 1, true, Math.PI / 2 - 0.72, 1.44); g.rotateZ(-Math.PI / 2); g.translate(x, YS, 0); return g; })()]));
export const pierGeo = T3 => plain(SX.map(x => boxG(T3, 0.34, 0.60, 1.04, [x, 0.30, 0])));

// ---------- lines: from the nozzle to the pipe rack on the −z side; a blind, then one or two valves ----------
const flZ = (T3, x, y, z, ri) => ringZ(T3, ri, ri + 0.055, z - 0.012, z + 0.012, x, y, 28);
const cuts = k => { const two = k === 'vap' || k === 'cond', bl = BLINDS.includes(k), c = []; if (bl) c.push(ZB); c.push(ZV1); if (two) c.push(ZV2); return c; };
export function lineGeo(T3, k) {
  const { x, y, r, up } = LN[k], R = r + 0.008, g = [], c = cuts(k), gap = z => (BLINDS.includes(k) && z === ZB ? 0.012 : Math.max(0.05, r + 0.025) * 1.05);
  let z0 = k === 'rel' ? -0.20 : 0; c.forEach(z => { const h = gap(z); g.push(cylZ(T3, R, z0, z + h, x, y), flZ(T3, x, y, z + h, R)); if (z0 !== 0 && z0 !== -0.20) g.push(flZ(T3, x, y, z0, R)); z0 = z - h; }); g.push(cylZ(T3, R, z0, ZE, x, y), flZ(T3, x, y, z0, R));
  if (up !== undefined) { const s = Math.sign(y - up); g.push(tube(T3, [[x, up, 0], [x, y, 0], [x, y, -0.02]], R, 20), ...flY(T3, x, up, r, -s).slice(0, 1)); }
  return plain(g);
}
const gate = (T3, x, y, z, r) => { const b = Math.max(0.05, r + 0.025), h = b + 0.10 + r; return { body: [cylZ(T3, b, z - b * 1.05, z + b * 1.05, x, y, 20), cylY(T3, b * 0.72, y, y + b + 0.06, 16).translate(x, 0, z), cylY(T3, 0.011, y, y + h + 0.06, 8).translate(x, 0, z)],
  wheel: [new T3.TorusGeometry(0.06 + r * 0.6, 0.009, 8, 24).rotateX(Math.PI / 2).translate(x, y + h + 0.06, z), boxG(T3, 0.12 + r * 1.2, 0.009, 0.014, [x, y + h + 0.06, z])] }; };
export const wheelY = k => LN[k].y + Math.max(0.05, LN[k].r + 0.025) + 0.16 + LN[k].r;
export const valvesGeo = T3 => { const v = VALVES.map(([k, z]) => gate(T3, LN[k].x, LN[k].y, z, LN[k].r)); return { body: plain(v.flatMap(q => q.body)), wheel: plain(v.flatMap(q => q.wheel)) }; };
export const blindStep = k => 2 * (LN[k].r + 0.035) + 0.05;
export const oneBlind = (T3, k) => { const { x, y, r } = LN[k], R = r + 0.035, d = blindStep(k); return plain([ringZ(T3, r, R, ZB - 0.010, ZB + 0.010, x, y), cylZ(T3, R, ZB - 0.010, ZB + 0.010, x + d, y, 28), boxG(T3, Math.max(0.02, d - 2 * R + 0.03), 0.04, 0.014, [x + d / 2, y, ZB])]); };
export const reliefGeo = T3 => plain([cylY(T3, 0.075, YTOP + 0.18, YTOP + 0.42, 22).translate(XP, 0, 0), cylY(T3, 0.055, YTOP + 0.42, YTOP + 0.74, 20).translate(XP, 0, 0), new T3.SphereGeometry(0.055, 18, 10).translate(XP, YTOP + 0.74, 0),
  tube(T3, [[XP, LN.rel.y, 0], [LN.rel.x, LN.rel.y, 0], [LN.rel.x, LN.rel.y, -0.21]], LN.rel.r + 0.008, 18)]);
// small connections: [id, x, y, z, direction]; 1 = up, −1 = down, 0 = towards −z
export const TAPS = [['b_rel', LN.rel.x, LN.rel.y - LN.rel.r - 0.008, -1.22, -1], ['b_vent', XT, LN.vent.y - NZ.vent - 0.008, -1.22, -1], ['chTop', XD, YTOP, 0, 1], ['chBot', XD, YBOT, 0, -1], ['condLow', XC, 0.62 - NZ.cond - 0.008, -0.45, -1], ['b_vap', XV, LN.vap.y - NZ.vap - 0.008, (ZV1 + ZV2) / 2, -1], ['b_cond', XC, 0.62 - NZ.cond - 0.008, (ZV1 + ZV2) / 2, -1], ['shellTop', 2.0, YTOP, 0, 1]];
export const tapGeo = (T3, [, x, y, z, s]) => ({ pipe: cylY(T3, 0.014, Math.min(y, y + s * 0.13), Math.max(y, y + s * 0.13), 10).translate(x, 0, z), valve: plain([cylY(T3, 0.026, Math.min(y + s * 0.05, y + s * 0.10), Math.max(y + s * 0.05, y + s * 0.10), 12).translate(x, 0, z), boxG(T3, 0.09, 0.012, 0.016, [x, y + s * 0.075, z + 0.03])]),
  cap: cylY(T3, 0.020, Math.min(y + s * 0.13, y + s * 0.155), Math.max(y + s * 0.13, y + s * 0.155), 10).translate(x, 0, z), end: [x, y + s * 0.14, z] });
export const gaugeGeo = T3 => plain([cylY(T3, 0.010, YTOP, YTOP + 0.16, 8).translate(3.4, 0, 0), cylZ(T3, 0.06, -0.02, 0.02, 3.4, YTOP + 0.21, 24)]);                       // pressure gauge on the shell
// condensate in the bottom of the shell up to level z above the inside bottom
export function liquidGeo(T3, z, x0 = 0.012, x1 = L - 0.012) {
  const h = Math.min(Math.max(z, 0.004), 2 * RS - 0.004), a = Math.acos(1 - h / RS), s = new T3.Shape(), n = 28;
  for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n, u = (RS - 0.002) * Math.sin(t), v = -(RS - 0.002) * Math.cos(t); i ? s.lineTo(u, v) : s.moveTo(u, v); } s.closePath();
  const g = new T3.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, YS, 0); return g;
}
export const gasGeo = T3 => { const x0 = XB[3] + 0.02, x1 = L - 0.01, s = new T3.Shape(), R = RS - 0.004, n = 24; s.moveTo(x0, YS + 0.02); s.lineTo(x1, YS + 0.02); for (let i = 0; i <= n; i++) { const x = x1 - (x1 - x0) * i / n; s.lineTo(x, YS + R); } s.closePath(); const g = new T3.ShapeGeometry(s); g.translate(0, 0, -0.0012); return g; };   // noncondensable gas in the upper half of the last compartment, drawn as a sheet on the cut plane
export const lanceGeo = T3 => plain([cylX(T3, 0.006, -3.4, -0.4, 8), boxG(T3, 0.5, 0.35, 0.4, [-3.7, -YS + 0.40 + 0.175, 0.2]), tube(T3, [[-3.45, 0, 0], [-3.55, -0.3, 0.1], [-3.6, -YS + 0.6, 0.2]], 0.012, 8)]);                  // water-jet lance and its pump (about the tube axis)
