// Shared by the fermenter spec files: text helpers, source prefixes, dimensions, materials, geometry helpers and the live state of the 3D scene.
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

export { at, group, cylY, ringY };
const thr = s => typeof s === 'string' ? s.replace(/ & /g, ' และ ') : s;          // Thai text joins names with "และ", not "&"
export const T = (th, en) => ({ th: thr(th), en });
export const same = s => T(s.replace(/ and /g, ' และ ').replace(/ & /g, ' และ '), s);
export const TW = 'Towler & Sinnott (2022), ', PA = 'Paul et al. (2004), ', KI = 'Kister (1990), ', BS = 'BP Hazards of Steam (2004), ', OS = '29 CFR 1910.147', EN = '29 CFR 1910.146';
export const TS_ = p => same(TW + p), VIS = T('เชิงภาพทั้งหมด', 'All visual'), OWN = T('คำอธิบายทั่วไปของผู้จัดทำ', 'General description by the author');
export const E = M.EX, DEF = M.DEF, BOOK = M.book(), LIVE0 = M.live(DEF);
export const f1 = (v, d = 1) => v.toFixed(d), num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- dimensions (m, y up) ----------
export const D = BOOK.D, R = D / 2, TWALL = 0.012, RO = R + TWALL;      // 2.515 m inside (Ex 15.6, p. 573); wall visual
export const Y0 = 1.70, HC = D * E.aspect, Y1 = Y0 + HC, HD = 0.45;     // bottom tangent line; cylinder 2 × D (aspect ratio 2:1, p. 573); head depth visual
export const headY = (r, out = 0) => (HD + out) * Math.sqrt(Math.max(0, 1 - (r / (R + out)) ** 2));   // height of the head surface above the tangent line
export const LIQ0 = BOOK.depth, LIQ1 = HC * E.fill;                      // 3.37 m at the start (p. 573); 75 % full at the end (p. 571)
export const J0 = Y0 + 0.02, J1 = Y0 + 3.45, RJ = RO + 0.06, TJ = 0.010; // steam jacket over the filled depth; gap and wall visual
export const DA = BOOK.da, RS = 0.06, YI = [Y0 + 0.55, Y0 + 1.60, Y0 + 2.65], YFB = Y0 + 4.25;   // agitator 0.6 × D (p. 573); heights, shaft and foam breaker visual
export const RC = E.Dcoil / 2, RT = E.dTube / 2, PITCH = E.pitchN * E.dTube, NT = BOOK.turns, YC0 = Y0 + 0.06, YC1 = YC0 + NT * PITCH;   // coil 1.83 m, 1-inch tube, 44 turns (pp. 573–574)
export const AC = 20 * Math.PI / 180, RR = RC + 0.07, YJOG = YC1 + 0.25; // azimuth and radius of the coil risers, height of the outlet cross-over (visual)
export const RSP = 0.75 * DA / 2, YSP = Y0 - 0.12, AA = -15 * Math.PI / 180, RA = 1.10;   // ring sparger 0.75 × impeller diameter (Paul et al., p. 596); dip pipe position visual
export const YT = Y1 + HD + TWALL, YG = YT + 0.16, YSEAL = YG + 0.34, YCP = YSEAL + 0.30, YP = YCP + 0.22, YM = YP + 0.55;   // crown, agitator nozzle face, seal top, coupling top, pedestal top, gearbox top
export const XE = 2.75, SP = 0.26;                                       // line ends; spacing of the figure-8 blinds
export const polar = (r, y, a) => [r * Math.cos(a), y, -r * Math.sin(a)];
const top = (x, z, up = 0.14) => Y1 + headY(Math.hypot(x, z), TWALL) + up;
const CI = polar(RR, 0, AC), CO = [-CI[0], 0, CI[2]], AIR = polar(RA, 0, AA);
// top head nozzles [x, z, bore radius]
export const NZ = { feed: [-0.55, 0.25, 0.040], off: [-0.42, -0.48, 0.050], cout: [CO[0], CO[2], 0.030], cin: [CI[0], CI[2], 0.030], air: [AIR[0], AIR[2], 0.040], relief: [0.40, -0.85, 0.040], man: [0, 0.82, 0.25], foam: [-0.25, 0.45, 0.02], gauge: [0.18, -0.52, 0.015] };
export const nzTop = k => top(NZ[k][0], NZ[k][1]);
export const RH = 0.80;
export const SPRAY = Array.from({ length: E.nNoz }, (_, k) => polar(RH, 0, k * Math.PI / 3)), YH = Y1 + 0.62;      // six cleaning nozzles (p. 571) and their ring header (visual)
const rise = (k, y, sx) => { const [x, z, r] = NZ[k]; return { p: [[x, nzTop(k), z], [x, y, z], [sx * XE, y, z]], r }; };
// pipe runs (visual): points, radius. Every run ends at x = ±XE; the blind is nearer the vessel than the valve.
export const LN = {
  cip: { p: [[-RH, YH, 0], [-XE, YH, 0]], r: 0.035 },
  cout: rise('cout', YT + 0.42, -1), feed: rise('feed', YT + 0.72, -1), off: rise('off', YT + 1.04, -1),
  cin: rise('cin', YT + 0.42, 1), air: rise('air', YT + 0.76, 1),
  steam: { p: [[RJ, J1 - 0.30, 0], [XE, J1 - 0.30, 0]], r: 0.050 },
  cond: { p: [[RJ, J0 + 0.14, 0], [XE, J0 + 0.14, 0]], r: 0.030 },
  prod: { p: [[0, Y0 - HD, 0], [0, 0.50, 0], [XE, 0.50, 0]], r: E.dPipe / 2 },                       // 6-inch drain (p. 571)
};
export const end = k => LN[k].p[LN[k].p.length - 1], sgn = k => Math.sign(end(k)[0]);
// lock order: 0 is the agitator motor; then one valve per line
export const ORDER = ['steam', 'cond', 'air', 'feed', 'cip', 'cin', 'cout', 'prod', 'off'];
export const VX = { steam: 2.35, cond: 2.35, air: 2.42, feed: 2.42, cip: 2.30, cin: 2.20, cout: 2.20, prod: 2.35, off: 2.42 };
export const BX = { steam: 1.85, cond: 1.85, air: 2.02, feed: 1.72, cip: 1.80, cin: 1.72, cout: 1.72, prod: 1.75, off: 2.02 };
export const FILT = { air: [1.36, 1.78], off: [1.36, 1.78] };          // sterile filter housings between the vessel and the blind (|x| range)
export const wheelY = k => end(k)[1] + LN[k].r * 1.6 + 0.10;

// ---------- materials ----------
let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x), clear = o => ({ transparent: true, opacity: o, depthWrite: false });
  MAT = {
    shell: m(0xc3ccd4, 0.6, 0.35), jacket: m(0x6f8195, 0.4, 0.5), coil: m(0x3b82c4, 0.45, 0.4), baffle: m(0x7f93a6, 0.55, 0.4), imp: m(0xdadfe4, 0.75, 0.28), shaft: m(0xaab4bd, 0.8, 0.28), foamb: m(0xe0a44a, 0.5, 0.4),
    sparger: m(0x0e9488, 0.45, 0.4), pipe: m(0x9ca3af, 0.6, 0.45), cool: m(0x3b82c4, 0.35, 0.5), warm: m(0x60a5d8, 0.35, 0.5), steam: m(0xc2703d, 0.35, 0.5), condl: m(0x9a6b4c, 0.35, 0.5), airl: m(0x14b8a6, 0.35, 0.5), offl: m(0x8b8fa3, 0.35, 0.5), feedl: m(0x65a30d, 0.35, 0.5), cipl: m(0x7c3aed, 0.35, 0.5), prodl: m(0xb7791f, 0.35, 0.5),
    valve: m(0x2f5d8a, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), blind: m(0xe0a100, 0.5, 0.45), dark: m(0x22262b, 0.1, 0.9), steel: m(0x7b8794, 0.45, 0.55), bolt: m(0x4b5563, 0.7, 0.4), filt: m(0xf1f5f9, 0.3, 0.4),
    gear: m(0x2f6f62, 0.35, 0.5), motor: m(0x35518a, 0.35, 0.5), ped: m(0x64748b, 0.4, 0.55), coup: m(0xc4622d, 0.45, 0.45), house: m(0x8d9aa7, 0.6, 0.4), relief: m(0xb91c1c, 0.3, 0.5), probe: m(0x111827, 0.3, 0.5),
    duct: m(0xf59e0b, 0.05, 0.85, { side: T3.DoubleSide }), fan: m(0x15803d, 0.3, 0.5), frame: m(0x4b5563, 0.35, 0.6), lid: m(0x9fb0bf, 0.55, 0.4), dirt: m(0x7a4a24, 0.05, 0.95),
    liquid: m(0xd9b93a, 0.0, 0.15, { ...clear(0.36), side: T3.DoubleSide }), foam: m(0xfef9c3, 0.0, 0.9, { ...clear(0.78), side: T3.DoubleSide }),
  };
  ['liquid', 'foam', 'duct', 'dirt'].forEach(k => { MAT[k].userData.noHatch = true; });
  return MAT;
}

// ---------- geometry helpers ----------
export const plain = gs => mergeGeometries(gs.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
export const revY = (T3, pts, seg = 72) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(Math.max(r, 1e-4), y)), seg);
export function tube(T3, pts, r, seg = 14) {                              // straight pipe runs with ball corners, one geometry
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}
export const discX = (T3, r, t, p, seg = 24) => { const g = new T3.CylinderGeometry(r, r, t, seg); g.rotateZ(Math.PI / 2); g.translate(...p); return g; };
export const boxG = (T3, sx, sy, sz, p, ry = 0) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); if (ry) g.rotateY(ry); return g; };
export const cyl = (T3, r, y0, y1, x = 0, z = 0, seg = 20) => cylY(T3, r, y0, y1, seg).translate(x, 0, z);
export const ring = (T3, ri, ro, y0, y1, x = 0, z = 0, seg = 32) => ringY(T3, ri, ro, y0, y1, seg).translate(x, 0, z);
export function boltsY(T3, r, n, rb, y0, y1, c = [0, 0]) { return plain(Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return cylY(T3, rb, y0, y1, 6).translate(c[0] + r * Math.cos(a), 0, c[1] + r * Math.sin(a)); })); }
// figure-8 blind on a line running along x; the open ring is in the line, the blank above it
export const spectacle = (T3, p, rr, sp) => plain([discX(T3, rr + 0.03, 0.018, p), discX(T3, rr + 0.03, 0.018, [p[0], p[1] + sp, p[2]]), boxG(T3, 0.018, Math.max(0.01, sp - 2 * rr - 0.05), 0.034, [p[0], p[1] + sp / 2, p[2]])]);
// the cooling coil: a helix of NT whole turns, wound upward from azimuth AC
export function helix(T3, seg = 44, rad = 6) {
  class H extends T3.Curve { getPoint(t, o = new T3.Vector3()) { const a = AC + t * NT * Math.PI * 2; return o.set(RC * Math.cos(a), YC0 + t * NT * PITCH, -RC * Math.sin(a)); } }
  return new T3.TubeGeometry(new H(), NT * seg, RT, rad, false);
}

// ---------- live state of the scene ----------
export const LIVE = { rot: [], ang: 0, step: -1, fault: null, perf: null, t: 0, blinds: {}, level: -1 };
export const hide = o => { o.visible = false; return o; };
