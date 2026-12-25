// Geometry of the reverse-osmosis rack. x = direction of flow in the vessels, y up, z to the viewer. Metres.
// Elements 201 mm in diameter and 1,016 mm long, six in a row: FilmTec manual (2021), pp. 21, 106. Everything else is the author's.
import { cylX, cylY, ringX, ringY, at, group, mergeGeometries, lathe } from '../../engine/geo.js';
export { cylX, cylY, ringX, ringY, at, group, mergeGeometries, lathe };

export const LE = 1.016, RE = 0.1005, PE = 1.022, NE = 6, X0 = i => -NE / 2 * PE + 0.003 + i * PE;                                   // element length, radius, spacing; feed end of element i
export const XV = 3.42, XH = 3.36, XP_ = 3.24, RVI = 0.1035, RVO = 0.125, RT = 0.0145, RTO = 0.0190;                               // half length of the vessel, inner face of the heads, side ports, vessel radii, permeate tube
export const ROWS = [1.15, 1.55, 1.95, 2.35], COLS = [0, -0.42, -0.84], YV = ROWS[1];                                              // the vessel shown in detail is the front one of the second row
export const ZH = -1.28, YL = 0.42, ZL = -0.30, YD = 0.80, XPH = 3.80, YP = 0.26, ZV1 = -1.95, ZV2 = -2.30, ZE = -2.65, XF = 2.72;   // headers, pump line, discharge line, permeate header, isolation valves, end of the lines, feed line
export const LN = { feed: { x: XF, y: YL, r: 0.057 }, conc: { x: XP_, y: YL, r: 0.045 }, perm: { x: XPH, y: YP, r: 0.038 } };
export const BIG = { x0: -2.0, x1: 1.0, y: 3.42, z: -0.30, R: 0.50, r0: 0.10, turns: 7.0 };                                         // magnified element

export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export const plain = gs => mergeGeometries(gs.flat(9).map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export const cylZ = (T3, r, z0, z1, x, y, seg = 18) => { const g = new T3.CylinderGeometry(r, r, z1 - z0, seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
export const ringZ = (T3, ri, ro, z0, z1, x, y, seg = 24) => { const g = ringX(T3, ri, ro, z0, z1, seg); g.rotateY(-Math.PI / 2); g.translate(x, y, 0); return g; };
export const rX = (T3, ri, ro, x0, x1, y = 0, z = 0, seg = 40) => ringX(T3, ri, ro, x0, x1, seg).translate(0, y, z);
export const cX = (T3, r, x0, x1, y = 0, z = 0, seg = 24) => cylX(T3, r, x0, x1, seg).translate(0, y, z);
export const cY = (T3, r, y0, y1, x, z, seg = 18) => cylY(T3, r, y0, y1, seg).translate(x, 0, z);
export function tube(T3, pts, r, seg = 12) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}

// ---------- vessels ----------
export const vesselGeo = (T3, y, z, seg = 40) => plain([rX(T3, RVI, RVO, -XV, XV, y, z, seg), ...[-1, 1].map(s => rX(T3, RVO - 0.004, RVO + 0.014, s * XV - (s > 0 ? 0.10 : -0.003), s * XV + (s > 0 ? -0.003 : 0.10), y, z, seg))]);
export const portsGeo = T3 => plain(ROWS.flatMap(y => [-1, 1].flatMap(s => [...COLS.slice(1).map((z, i) => cylZ(T3, 0.036, z + RVO - 0.004, COLS[i] - RVO + 0.004, s * XP_, y)), ...COLS.slice(1).map(z => ringZ(T3, 0.036, 0.052, z + 0.18, z + 0.24, s * XP_, y))])));
export const others = () => ROWS.flatMap(y => COLS.map(z => [y, z])).filter(([y, z]) => !(y === YV && z === 0));
export const othersGeo = T3 => plain(others().map(([y, z]) => vesselGeo(T3, y, z, 24)));
export const othersIn = T3 => ({ cap: plain(others().flatMap(([y, z]) => [-1, 1].flatMap(s => [cX(T3, RVI - 0.001, s > 0 ? XH : -XV + 0.012, s > 0 ? XV - 0.012 : -XH, y, z, 24), cX(T3, 0.021, s > 0 ? XV - 0.02 : -XV - 0.06, s > 0 ? XV + 0.06 : -XV + 0.02, y, z, 14)]))), el: plain(others().filter(q => q[1] === 0).map(([y, z]) => cX(T3, RE - 0.001, -NE / 2 * PE, NE / 2 * PE, y, z, 24))) });
// head with its adapter; s = -1 feed end, +1 concentrate end; drawn about the vessel axis
export const headGeo = (T3, s) => plain([ring2(T3, s, 0.0225, RVI - 0.001, XH, XV - 0.012), ring2(T3, s, 0.0225, 0.045, XV - 0.012, XV + 0.004), ring2(T3, s, RTO + 0.0035, 0.0225, XH - 0.03, XV + 0.055), ...(s < 0 ? [ring2(T3, s, RTO + 0.0045, 0.040, XEND + 0.0805, XH + 0.002)] : [])]);   // the inner hub of the feed head reaches to the shims
const ring2 = (T3, s, ri, ro, a, b, seg = 40) => s > 0 ? rX(T3, ri, ro, a, b, 0, 0, seg) : rX(T3, ri, ro, -b, -a, 0, 0, seg);
export const headSeal = (T3, s) => { const g = new T3.TorusGeometry(RVI - 0.0035, 0.0034, 8, 40); g.rotateY(Math.PI / 2); g.translate(s * (XH + 0.018), 0, 0); return g; };
export const snapGeo = T3 => plain([-1, 1].map(s => ring2(T3, s, RVI - 0.018, RVI + 0.006, XV - 0.011, XV - 0.004)));
const XEND = NE / 2 * PE - 0.003;                                                                                                   // outer end of the row of elements
export const adapterGeo = (T3, s) => plain([ring2(T3, s, 0.0095, RT - 0.0012, XEND - 0.055, XH + 0.03, 28), ring2(T3, s, RT - 0.0012, 0.036, XEND + 0.045, XEND + 0.060, 28), ring2(T3, s, 0.0095, RTO + 0.003, XEND + 0.060, XH + 0.05, 28)]);
export const adapterO = (T3, s) => plain([[XEND - 0.04, RT - 0.0018, 0.0020], [XH + 0.02, RTO + 0.0022, 0.0020]].map(([x, R, r]) => { const g = new T3.TorusGeometry(R, r, 8, 24); g.rotateY(Math.PI / 2); g.translate(s * x, 0, 0); return g; }));
export const shimGeo = T3 => plain([0, 1, 2].map(i => rX(T3, RTO + 0.0045, 0.040, -XEND - 0.0610 - i * 0.0062 - 0.0052, -XEND - 0.0610 - i * 0.0062, 0, 0, 28)));   // three spacers of 5 mm between adapter hub and head
export const thrustGeo = T3 => plain([rX(T3, 0.060, RE - 0.002, XEND + 0.004, XEND + 0.022), rX(T3, 0.060, 0.082, XH - 0.020, XH - 0.002), ...[0, 1, 2, 3, 4, 5].map(k => { const a = (k + 0.5) / 6 * 2 * Math.PI; return cX(T3, 0.008, XEND + 0.02, XH - 0.018, 0.072 * Math.cos(a), 0.072 * Math.sin(a), 8); })]);

// ---------- one real element, drawn from its feed end x = 0 ----------
const spokes = (T3, x0, x1, R, r, n, w) => Array.from({ length: n }, (_, k) => { const g = boxG(T3, x1 - x0, R - r, w, [(x0 + x1) / 2, (R + r) / 2, 0]); g.rotateX(k / n * 2 * Math.PI); return g; });
const wheel = (T3, x0, x1) => [rX(T3, 0.086, RE, x0, x1, 0, 0, 40), rX(T3, RT, 0.031, x0, x1, 0, 0, 24), ...spokes(T3, x0, x1, 0.088, 0.030, 8, 0.006)];
export const elemWrap = T3 => plain([rX(T3, RE - 0.0030, RE, 0.030, LE - 0.022)]);
export const elemEnds = T3 => plain([...wheel(T3, 0.004, 0.030), ...wheel(T3, LE - 0.022, LE - 0.002), rX(T3, RT, RTO, 0, LE, 0, 0, 28)]);
export const elemSeal = T3 => lathe(T3, [[0.012, RE - 0.002], [0.007, RVI - 0.0004], [0.010, RVI - 0.0001], [0.021, RE + 0.0006], [0.021, RE - 0.002], [0.012, RE - 0.002]], 48);   // U-cup, lip open to the feed
export const LAY = Array.from({ length: 7 }, (_, k) => 0.0245 + k * 0.0112);                                                        // section through the roll: feed channel every 11 mm (enlarged; a real channel is 0.7–0.9 mm)
export function elemLayers(T3) {                                                                                                    // thin strips just behind the plane of the section
  const st = (y, h, x0, x1, z) => boxG(T3, x1 - x0, h, 0.001, [(x0 + x1) / 2, y, z]), a = 0.032, b = LE - 0.024, feed = [], leaf = [], perm = [];
  for (const s of [1, -1]) LAY.forEach(r => { for (let k = 0; k < 10; k++) feed.push(st(s * r, 0.0044, a + (b - a) * k / 10, a + (b - a) * (k + 1) / 10, -0.002)); leaf.push(st(s * (r + 0.0028), 0.0012, a, b, -0.0021), st(s * (r + 0.0078), 0.0012, a, b, -0.0021)); perm.push(st(s * (r + 0.0053), 0.0038, a, b, -0.0022)); });
  const f = plain(feed); f.setAttribute('color', new T3.BufferAttribute(new Float32Array(f.attributes.position.count * 3), 3)); return { feed: f, leaf: plain(leaf), perm: plain(perm) };
}
export const couplerGeo = T3 => plain([rX(T3, 0.0088, 0.0118, -0.052, 0.052, 0, 0, 24), ...[-1, 1].map(s => ring2(T3, s, 0.0100, RT - 0.0014, 0.030, 0.052, 24))]);
export const couplerO = T3 => plain([-1, 1].map(s => { const g = new T3.TorusGeometry(RT - 0.0018, 0.0022, 8, 24); g.rotateY(Math.PI / 2); g.translate(s * 0.041, 0, 0); return g; }));

// ---------- lines and headers ----------
const flg = (T3, p, d, r) => { const R = r + 0.030, h = 0.010; return d === 'x' ? cX(T3, R, p[0] - h, p[0] + h, p[1], p[2], 22) : d === 'y' ? cY(T3, R, p[1] - h, p[1] + h, p[0], p[2], 22) : cylZ(T3, R, p[2] - h, p[2] + h, p[0], p[1], 22); };
export const gate = (T3, x, y, z, r, d = 'z') => {                                                                                  // hand valve: body, bonnet, wheel on top
  const R = Math.max(0.045, r + 0.018), b = d === 'z' ? cylZ(T3, R, z - 0.06, z + 0.06, x, y) : cX(T3, R, x - 0.06, x + 0.06, y, z), w = new T3.TorusGeometry(0.055 + r * 0.3, 0.008, 8, 24); w.rotateX(Math.PI / 2); w.translate(x, y + R + 0.14, z);
  return { body: [b, cY(T3, 0.022, y + R - 0.01, y + R + 0.10, x, z), flg(T3, d === 'z' ? [x, y, z - 0.07] : [x - 0.07, y, z], d, r), flg(T3, d === 'z' ? [x, y, z + 0.07] : [x + 0.07, y, z], d, r)], wheel: [w, cY(T3, 0.009, y + R + 0.09, y + R + 0.15, x, z, 8), boxG(T3, 0.11, 0.010, 0.012, [x, y + R + 0.14, z]), boxG(T3, 0.012, 0.010, 0.11, [x, y + R + 0.14, z])] };
};
export const wheelY = k => LN[k].y + Math.max(0.045, LN[k].r + 0.018) + 0.14;
const ctlv = (T3, x, y, z, r, d) => { const v = gate(T3, x, y, z, r, d), R = Math.max(0.045, r + 0.018); return [...v.body, cY(T3, 0.012, y + R + 0.08, y + R + 0.14, x, z, 10), cY(T3, 0.085, y + R + 0.14, y + R + 0.165, x, z, 24), new T3.SphereGeometry(0.080, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(x, y + R + 0.165, z)]; };
export const XCV = -2.42, XCK = -1.60, XRV = -1.98, ZCV = -1.62, ZPC = -1.62, ZPD = -1.38, XCIP = -2.88;
export const feedLow = T3 => plain([tube(T3, [[XF, YL, ZE], [XF, YL, ZL], [2.36, YL, ZL]], 0.057), flg(T3, [XF, YL, ZE], 'z', 0.057), tube(T3, [[1.14, YL, ZL], [0.42, YL, ZL]], 0.057), flg(T3, [0.44, YL, ZL], 'x', 0.057)]);
const ball = (T3, x, y) => new T3.SphereGeometry(0.045, 12, 8).translate(x, y, ZH);
export const riser = (T3, x, y0) => cY(T3, 0.045, y0, ROWS[3] + 0.16, x, ZH, 12);                                                  // vertical part of a header, its own mesh so that its diameter can be measured
export const feedHigh = T3 => plain([tube(T3, [[-0.42, YL + 0.12, ZL], [-0.42, YD, ZL], [-XP_, YD, ZL], [-XP_, YD, ZH]], 0.045), ball(T3, -XP_, YD), flg(T3, [-0.42, YL + 0.20, ZL], 'y', 0.045), ...ROWS.flatMap(y => [cylZ(T3, 0.036, ZH, COLS[2] - RVO + 0.004, -XP_, y), ringZ(T3, 0.036, 0.052, -1.12, -1.06, -XP_, y)])]);
export const concGeo = T3 => plain([tube(T3, [[XP_, YL, ZH], [XP_, YL, ZE]], 0.045), ball(T3, XP_, YL), flg(T3, [XP_, YL, ZE], 'z', 0.045), ...ROWS.flatMap(y => [cylZ(T3, 0.036, ZH, COLS[2] - RVO + 0.004, XP_, y), ringZ(T3, 0.036, 0.052, -1.12, -1.06, XP_, y)])]);
const ZPH = z => z - 0.21;
export const spoolGeo = (T3, y, z) => plain([tube(T3, [[XV + 0.075, y, z], [XPH, y, z], [XPH, y, ZPH(z) + 0.05]], 0.0165), cX(T3, 0.028, XV + 0.045, XV + 0.095, y, z, 18), cylZ(T3, 0.028, ZPH(z) + 0.03, ZPH(z) + 0.07, XPH, y)]);    // permeate piece of one vessel with its two unions
export const spoolRest = T3 => plain(others().map(([y, z]) => spoolGeo(T3, y, z)));
export const sampleGeo = (T3, list) => plain(list.map(([y, z]) => [cY(T3, 0.007, y - 0.085, y - 0.01, 3.62, z, 10), cY(T3, 0.013, y - 0.062, y - 0.036, 3.62, z, 12), boxG(T3, 0.010, 0.010, 0.045, [3.62, y - 0.049, z + 0.024])]));
export const permHdr = T3 => plain([...COLS.map(z => tube(T3, [[XPH, ROWS[3] + 0.04, ZPH(z)], [XPH, YP, ZPH(z)]], 0.026)), ...others().concat([[YV, 0]]).map(([y, z]) => cylZ(T3, 0.0165, ZPH(z), ZPH(z) + 0.035, XPH, y)), tube(T3, [[XPH, YP, ZPH(0) + 0.05], [XPH, YP, ZE]], 0.038), flg(T3, [XPH, YP, ZE], 'z', 0.038)]);
export const plugV = (T3, y, z) => ({ body: plain([cX(T3, 0.012, -XV - 0.10, -XV - 0.05, y, z, 14), cX(T3, 0.022, -XV - 0.165, -XV - 0.095, y, z, 16), boxG(T3, 0.085, 0.010, 0.014, [-XV - 0.10, y + 0.032, z]), cY(T3, 0.007, y + 0.015, y + 0.032, -XV - 0.13, z, 8)]), cap: cX(T3, 0.018, -XV - 0.195, -XV - 0.165, y, z, 14) });
export const safeGeo = T3 => plain([cylZ(T3, 0.066, ZPC - 0.07, ZPC + 0.07, XPH, YP), flg(T3, [XPH, YP, ZPC - 0.08], 'z', 0.038), flg(T3, [XPH, YP, ZPC + 0.08], 'z', 0.038), boxG(T3, 0.05, 0.03, 0.05, [XPH, YP + 0.075, ZPC]),
  tube(T3, [[XPH, YP, ZPD], [XPH, 0.62, ZPD], [XPH + 0.28, 0.62, ZPD], [XPH + 0.28, 0.06, ZPD]], 0.026), ...gate(T3, XPH + 0.14, 0.62, ZPD, 0.026, 'x').body]);                       // check valve, and a drain valve that opens to the air
export const pumpGeo = T3 => ({ body: plain([cX(T3, 0.115, -0.50, 0.42, YL, ZL, 40), ...[-0.40, -0.25, -0.10, 0.05, 0.20, 0.35].map(x => cX(T3, 0.128, x - 0.012, x + 0.012, YL, ZL, 40)), cX(T3, 0.075, -0.66, -0.50, YL, ZL, 24), cY(T3, 0.060, YL + 0.08, YL + 0.19, -0.42, ZL, 22), boxG(T3, 0.10, 0.22, 0.26, [-0.30, 0.20, ZL]), boxG(T3, 0.10, 0.22, 0.26, [0.20, 0.20, ZL])]),
  motor: plain([cX(T3, 0.165, -1.52, -0.80, YL, ZL, 40), ...Array.from({ length: 14 }, (_, k) => { const g = boxG(T3, 0.60, 0.022, 0.010, [-1.15, 0.172, 0]); g.rotateX(k / 14 * 2 * Math.PI); g.translate(0, YL, ZL); return g; }), cX(T3, 0.150, -1.62, -1.52, YL, ZL, 32), boxG(T3, 0.18, 0.12, 0.10, [-1.10, YL + 0.08, ZL + 0.19]), boxG(T3, 0.56, 0.16, 0.24, [-1.15, 0.18, ZL])]), cpl: plain([cX(T3, 0.055, -0.82, -0.64, YL, ZL, 24)]), base: boxG(T3, 2.35, 0.05, 0.42, [-0.55, 0.085, ZL]) });
export const filterGeo = T3 => ({ shell: plain([rX(T3, 0.165, 0.172, 1.30, 2.20, YL, ZL, 44), ...[[1, 2.20], [-1, 1.30]].map(([s, x]) => new T3.SphereGeometry(0.172, 36, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.48, 1).rotateZ(-s * Math.PI / 2).translate(x, YL, ZL)), rX(T3, 0.172, 0.215, 2.02, 2.05, YL, ZL, 44), rX(T3, 0.172, 0.215, 2.055, 2.085, YL, ZL, 44), ...[1.45, 1.90].map(x => boxG(T3, 0.07, 0.20, 0.24, [x, 0.17, ZL]))]) });
export const checkGeo = T3 => plain([cX(T3, 0.072, XCK - 0.08, XCK + 0.08, YD, ZL), flg(T3, [XCK - 0.09, YD, ZL], 'x', 0.045), flg(T3, [XCK + 0.09, YD, ZL], 'x', 0.045), boxG(T3, 0.06, 0.03, 0.06, [XCK, YD + 0.08, ZL])]);
export const pcvGeo = T3 => plain(ctlv(T3, XCV, YD, ZL, 0.045, 'x'));
export const ccvGeo = T3 => plain(ctlv(T3, XP_, YL, ZCV, 0.045, 'z'));
export const reliefGeo = T3 => plain([cylZ(T3, 0.030, ZL + 0.03, ZL + 0.16, XRV, YD), cY(T3, 0.040, YD - 0.06, YD + 0.10, XRV, ZL + 0.20, 20), cY(T3, 0.026, YD + 0.10, YD + 0.24, XRV, ZL + 0.20, 18), tube(T3, [[XRV, YD - 0.04, ZL + 0.20], [XRV, 0.06, ZL + 0.20]], 0.030)]);
export const cipGeo = T3 => ({ body: plain([cylZ(T3, 0.034, ZL + 0.03, ZL + 0.26, XCIP, YD), ...gate(T3, XCIP, YD, ZL + 0.34, 0.034, 'z').body, cylZ(T3, 0.034, ZL + 0.40, ZL + 0.47, XCIP, YD), cX(T3, 0.034, XP_ + 0.02, XP_ + 0.14, 0.80, ZH), ...gate(T3, XP_ + 0.22, 0.80, ZH, 0.034, 'x').body, cX(T3, 0.034, XP_ + 0.28, XP_ + 0.35, 0.80, ZH)]), cap: plain([cylZ(T3, 0.060, ZL + 0.47, ZL + 0.50, XCIP, YD), cX(T3, 0.060, XP_ + 0.35, XP_ + 0.38, 0.80, ZH)]) });
export const isoGeo = T3 => { const v = Object.values(LN).flatMap(({ x, y, r }) => [ZV1, ZV2].map(z => gate(T3, x, y, z, r))); return { body: plain(v.map(q => q.body)), wheel: plain(v.map(q => q.wheel)) }; };
export const XHD = -1.80;                                                                                                             // drain and gauge between check valve and pressure control valve
export const TAPS = [['fV', [-XP_, ROWS[3] + 0.20, ZH], 1], ['cV', [XP_, ROWS[3] + 0.20, ZH], 1], ['fD', [-XP_, YD - 0.04, ZH], -1], ['cD', [XP_, YL - 0.04, ZH], -1], ['hD', [XHD, YD - 0.04, ZL], -1], ['lD', [2.52, YL - 0.05, ZL], -1], ['pD', [XPH, YP - 0.035, ZH], -1], ...Object.entries(LN).map(([k, { x, y, r }]) => ['b_' + k, [x, y - r + 0.004, (ZV1 + ZV2) / 2], -1])];
export function tapGeo(T3, [, p, s]) { const L = p[1] < 0.45 && s < 0 ? 0.5 : 1, y = d => p[1] + s * d * L, a = (u, v, r, n = 14) => cY(T3, r, Math.min(y(u), y(v)), Math.max(y(u), y(v)), p[0], p[2], n); return { pipe: a(-0.02, 0.14, 0.011), valve: plain([a(0.05, 0.10, 0.021), boxG(T3, 0.075, 0.010, 0.012, [p[0] + 0.035, y(0.075), p[2] + 0.022])]), cap: a(0.14, 0.17, 0.017), end: [p[0], y(0.15), p[2]] }; }
export const instGeo = T3 => { const dial = (x, y, z) => [cylZ(T3, 0.050, z - 0.014, z + 0.014, x, y, 28)], st = []; return { body: plain([dial(-1.80, YD + 0.22, ZL), cY(T3, 0.007, YD + 0.03, YD + 0.18, -1.80, ZL, 8), dial(-2.62, YD + 0.22, ZL), cY(T3, 0.007, YD + 0.03, YD + 0.18, -2.62, ZL, 8), dial(0.72, YL + 0.24, ZL), cY(T3, 0.007, YL + 0.04, YL + 0.20, 0.72, ZL, 8), dial(1.22, YL + 0.24, ZL), cY(T3, 0.007, YL + 0.03, YL + 0.20, 1.22, ZL, 8), boxG(T3, 0.62, 0.42, 0.10, [-4.05, 1.38, -0.95]), boxG(T3, 0.06, 1.17, 0.06, [-4.05, 0.585, -0.95]), boxG(T3, 0.40, 0.03, 0.30, [-4.05, 0.015, -0.95]), ...st]), face: plain([cylZ(T3, 0.043, ZL + 0.0142, ZL + 0.0152, -1.80, YD + 0.22, 28), cylZ(T3, 0.043, ZL + 0.0142, ZL + 0.0152, -2.62, YD + 0.22, 28), cylZ(T3, 0.043, ZL + 0.0142, ZL + 0.0152, 0.72, YL + 0.24, 28), cylZ(T3, 0.043, ZL + 0.0142, ZL + 0.0152, 1.22, YL + 0.24, 28)]) }; };
export const SW = [-4.05, 0.98, -0.87];
export const switchGeo = T3 => plain([boxG(T3, 0.22, 0.26, 0.10, [SW[0], SW[1], SW[2]]), cylZ(T3, 0.030, SW[2] + 0.05, SW[2] + 0.065, SW[0], SW[1], 18), boxG(T3, 0.018, 0.11, 0.022, [SW[0], SW[1], SW[2] + 0.075])]);
export const frameGeo = T3 => { const b = [], X = [-2.55, 0, 2.55], zs = [0.17, -0.21, -0.63, -1.01]; X.forEach(x => { zs.forEach((z, i) => { if (i === 0 || i === 3) b.push(boxG(T3, 0.055, 2.52, 0.055, [x, 1.31, z])); }); ROWS.forEach(y => b.push(boxG(T3, 0.055, 0.045, 1.18, [x, y - RVO - 0.024, -0.42]))); b.push(boxG(T3, 0.055, 0.055, 1.235, [x, 2.585, -0.42])); }); [0.17, -1.01].forEach(z => b.push(boxG(T3, 5.6, 0.06, 0.07, [0, 0.03, z]), boxG(T3, 5.155, 0.055, 0.055, [0, 2.585, z]))); return plain(b); };
export const strapGeo = T3 => plain([-2.55, 0, 2.55].flatMap(x => ROWS.flatMap(y => COLS.map(z => { const g = new T3.TorusGeometry(RVO + 0.003, 0.005, 6, 24, Math.PI); g.rotateY(Math.PI / 2); g.translate(x, y, z); return g; }))));

// ---------- magnified element, partly unrolled ----------
export const TH = { feed: 0.022, mem: 0.007, perm: 0.014 }, PITCH = TH.feed + 2 * TH.mem + TH.perm;
export const OFF = { feed: 0, m1: TH.feed, perm: TH.feed + TH.mem, m2: TH.feed + TH.mem + TH.perm };                                 // distance of each layer from the inner face of the turn
export const FLAT = { feed: 0.46, m1: 0.86, perm: 1.24, m2: 1.50 };                                                                 // how far each layer lies unrolled in front of the roll
const ANG = th => -Math.PI / 2 - (BIG.turns * 2 * Math.PI - th);                                                                    // the roll ends at its lowest point and runs on towards the viewer
export function layerPts(off, flat, n = 44) {                                                                                       // [z, y] along one layer, from the centre tube outwards, then flat
  const p = [], N = Math.round(BIG.turns * n); for (let i = 0; i <= N; i++) { const th = i / n * 2 * Math.PI, r = BIG.r0 + PITCH * th / (2 * Math.PI) + off, a = ANG(th); p.push([BIG.z + r * Math.cos(a), BIG.y + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const l = p[p.length - 1]; for (let i = 1; i <= 8; i++) p.push([l[0] + flat * i / 8, l[1], 0, -1]); return p;
}
export function sheetGeo(T3, off, t, flat, x0 = BIG.x0, x1 = BIG.x1, from = 0) {                                                     // solid ribbon of thickness t
  const P = layerPts(off, flat).slice(from), pos = [], q = (a, b, c, d) => [a, b, c, a, c, d].forEach(v => pos.push(...v)), V = (k, x, w) => { const p = P[k]; return [x, p[1] + p[3] * w, p[0] + p[2] * w]; };
  for (let i = 0; i < P.length - 1; i++) { q(V(i, x0, t), V(i + 1, x0, t), V(i + 1, x1, t), V(i, x1, t)); q(V(i, x0, 0), V(i, x1, 0), V(i + 1, x1, 0), V(i + 1, x0, 0)); q(V(i, x0, 0), V(i + 1, x0, 0), V(i + 1, x0, t), V(i, x0, t)); q(V(i, x1, 0), V(i, x1, t), V(i + 1, x1, t), V(i + 1, x1, 0)); }
  const e = P.length - 1; q(V(e, x0, 0), V(e, x1, 0), V(e, x1, t), V(e, x0, t)); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function meshGeo(T3) {                                                                                                       // diagonal net of the feed spacer on its flat part
  const P = layerPts(0, FLAT.feed), a = P[P.length - 9], z0 = a[0], y = a[1], w = FLAT.feed, gs = [], L = BIG.x1 - BIG.x0, d = 0.075; for (const s of [1, -1]) for (let c = -w; c < L + w; c += d) { const pts = []; for (const u of [0, w]) pts.push([BIG.x0 + c + (s > 0 ? u : w - u), z0 + u]); let [[xa, za], [xb, zb]] = pts; const clip = (x, z, X, Z, lim) => { const k = (lim - x) / (X - x); return [lim, z + (Z - z) * k]; }; const lo = BIG.x0 + 0.004, hi = BIG.x1 - 0.004; if (Math.max(xa, xb) < lo || Math.min(xa, xb) > hi) continue; if (xa < lo) [xa, za] = clip(xa, za, xb, zb, lo); if (xb < lo) [xb, zb] = clip(xb, zb, xa, za, lo); if (xa > hi) [xa, za] = clip(xa, za, xb, zb, hi); if (xb > hi) [xb, zb] = clip(xb, zb, xa, za, hi); if (Math.hypot(xa - xb, za - zb) < 0.01) continue; gs.push(tube(T3, [[xa, y + s * 0.0045 - 0.010, za], [xb, y + s * 0.0045 - 0.010, zb]], 0.0052, 6)); }
  return plain(gs);
}
export const glueGeo = T3 => { const P = layerPts(OFF.perm, FLAT.perm), a = P[P.length - 9], y = a[1] - 0.0005, z0 = a[0] + FLAT.m1 - 0.02, z1 = a[0] + FLAT.perm, w = 0.10; return plain([boxG(T3, w, 0.004, z1 - z0, [BIG.x0 + w / 2, y, (z0 + z1) / 2]), boxG(T3, w, 0.004, z1 - z0, [BIG.x1 - w / 2, y, (z0 + z1) / 2]), boxG(T3, BIG.x1 - BIG.x0, 0.004, w, [(BIG.x0 + BIG.x1) / 2, y, z1 - w / 2])]); };
export const bigTube = T3 => { const n = [], a = BIG.x0 - 0.42, b = BIG.x1 + 0.42; n.push(rX(T3, 0.066, 0.092, a, b, BIG.y, BIG.z, 32)); return plain(n); };
export const bigHoles = T3 => plain([1, -1].flatMap(s => Array.from({ length: 2 }, (_, i) => cX(T3, 0.013, 0, 0.001, 0, 0, 12).rotateZ(Math.PI / 2).translate((s > 0 ? BIG.x1 : BIG.x0) + s * (0.14 + i * 0.15), BIG.y + 0.0925, BIG.z))));
export const bigCap = T3 => { const x = BIG.x0 - 0.30, R = BIG.R + 0.02, g = [rX(T3, R - 0.05, R, x, x + 0.10, 0, 0, 56), rX(T3, 0.095, 0.15, x, x + 0.10, 0, 0, 32), ...spokes(T3, x, x + 0.10, R - 0.04, 0.14, 8, 0.026)]; return plain(g).translate(0, BIG.y, BIG.z); };
export const bigStand = T3 => plain([[-1.55, 0], [0.55, 0]].flatMap(([x]) => [boxG(T3, 0.06, 0.05, 0.9, [x, 2.64, BIG.z]), boxG(T3, 0.06, 0.32, 0.05, [x, 2.78, BIG.z - 0.36]), boxG(T3, 0.06, 0.32, 0.05, [x, 2.78, BIG.z + 0.30])]));

// ---------- equipment of the field job ----------
export const cartGeo = T3 => plain([boxG(T3, 1.25, 0.05, 0.35, [0, YV - RE - 0.075, 0]), ...[-0.075, 0.075].map(z => boxG(T3, 1.20, 0.05, 0.03, [0, YV - RE - 0.028, z])), ...[[-0.5, -0.15], [0.5, -0.15], [-0.5, 0.15], [0.5, 0.15]].flatMap(([x, z]) => [boxG(T3, 0.045, 1.26, 0.045, [x, 0.74, z]), cylZ(T3, 0.055, z - 0.02, z + 0.02, x, 0.055)]), boxG(T3, 1.04, 0.04, 0.34, [0, 0.35, 0])]);
export const TR = { y: 0.60, z: 1.15 };
export const trestleGeo = T3 => plain([...[-0.07, 0.07].map(z => boxG(T3, 6.4, 0.05, 0.03, [0, TR.y - RE - 0.03, TR.z + z])), ...[-2.9, -0.97, 0.97, 2.9].flatMap(x => [boxG(T3, 0.05, 0.05, 0.5, [x, TR.y - RE - 0.08, TR.z]), ...[-0.2, 0.2].map(z => boxG(T3, 0.045, 0.44, 0.045, [x, 0.22, TR.z + z]))])]);
export const TIP = -XV - 0.20;                                                                                                       // the tube goes in at the plugged end of the permeate port
export const fittingGeo = T3 => plain([cX(T3, 0.018, -XV - 0.23, -XV - 0.165, YV, 0, 14), cX(T3, 0.012, -XV - 0.27, -XV - 0.23, YV, 0, 6)]);
export const meterGeo = T3 => plain([boxG(T3, 0.20, 0.26, 0.20, [-5.05, 0.92, 0.55]), boxG(T3, 0.34, 0.03, 0.34, [-5.05, 0.775, 0.55]), boxG(T3, 0.05, 0.76, 0.05, [-5.05, 0.38, 0.55]), boxG(T3, 0.36, 0.03, 0.36, [-5.05, 0.015, 0.55])]);
export const trayGeo = T3 => plain([-1, 1].flatMap(s => [boxG(T3, 0.44, 0.015, 0.44, [s * 3.62, 0.62, 0.11]), ...[-0.11, 0.33].map(z => boxG(T3, 0.44, 0.07, 0.015, [s * 3.62, 0.655, z])), ...[-0.215, 0.215].map(x => boxG(T3, 0.015, 0.07, 0.44, [s * 3.62 + x, 0.655, 0.11])), ...[-0.18, 0.18].map(x => boxG(T3, 0.04, 0.60, 0.04, [s * 3.62 + x, 0.31, 0.28])),
  boxG(T3, 0.98, 0.03, 0.66, [s * 4.22, 0.710, 0.87]), ...[-0.065, 0.065].map(z => boxG(T3, 0.90, 0.026, 0.018, [s * 4.22, 0.738, 0.75 + z])), ...[-0.45, 0.45].flatMap(x => [0.58, 1.16].map(z => boxG(T3, 0.04, 0.695, 0.04, [s * 4.22 + x, 0.3475, z])))]));
