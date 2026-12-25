// Geometry of the ball mill and its dry closed circuit. x along the mill axis, y up, z towards the viewer. Metres.
// Shell 3.0 m inside the liners and 4.25 m long, balls 25–125 mm: McCabe, Smith & Harriott (1993), p. 980. Trunnion feed and discharge, liners and the girth gear: pp. 979–980 and Fig. 29.9.
// The circuit beside the mill follows Towler & Sinnott (2022) Fig. 18.71, p. 811 and Rhodes (2008) Fig. 12.18, p. 329. Every dimension not named above is the author's and drawn to look right, not to be built from.
import { cylX, cylY, ringX, ringY, at, group, mergeGeometries, box, mat } from '../../engine/geo.js';
export { cylX, cylY, ringX, ringY, at, group, mergeGeometries, box, mat };

export const RL = 1.50, TLIN = 0.065, TSH = 0.030;                                   // inside the liners, liner plate, shell plate
export const RI = RL + TLIN, RO = RI + TSH;                                          // shell inside and outside
export const L = 4.25, XI = L / 2, XH = XI + 0.46, XT = XH + 0.92;                   // length between the heads, inside face, outside of the head, end of the trunnion
export const RT = 0.45, RB = 0.35, RBR = 0.62;                                       // trunnion outside, bore, bearing housing
export const YAX = 2.60, YF = 0;                                                     // height of the axis, floor
export const RG = 1.80, XG = 1.55, WG = 0.26, NT = 96;                               // girth gear: radius over the teeth, position, width, number of teeth
export const NP = 19, ADD = 0.040, RP = (RG - ADD) * NP / NT + ADD, CP = (RG - ADD) + (RP - ADD);   // pinion: 19 teeth of the same pitch as the girth gear; ADD is the tooth height above the pitch circle; CP the distance between the two axes
export const PHI = 13 * 2 * Math.PI / NT, YP = YAX - CP * Math.cos(PHI), ZP = -CP * Math.sin(PHI);   // the pinion sits behind the mill, 13 teeth (48.75°) up from the bottom, so that its shaft and motor pass beside the bearing pedestal
export const HL = 0.065, WL = 0.11;                                                  // lifter bars: a little higher than the radius of the largest ball (Perry's p. 21-63); the width is the author's
export const MAN = { x: -0.55, w: 0.95, h: 0.62, ph: 0 };                            // liner door in the shell: position, size in metres along x and around; ph is the angle of a cylinder arc, 0 at the front (+z)
export const FRONT = Math.PI / 2;                                                    // an arc angle t of a cylinder laid along x sits at ang(r, t + FRONT); a ring laid the same way takes t + FRONT + π/2
export const ROT = { low: Math.PI / 4, next: Math.PI / 4 - Math.PI / 6, top: -Math.PI / 2 };          // shell angle with the door low on the platform side, and one row of plates back from there
export const WORK = { i: 3, j: 2 }, DOORPL = (i, j) => (i === 11 || i === 0) && (j === 1 || j === 2);   // the plate changed in the procedure; the plates that sit on the door
export const BALL = [0.125, 0.100, 0.075, 0.050, 0.025];                   // ball sizes drawn, McCabe p. 980
export const PLAT = { x0: -2.9, x1: 2.9, z: 2.35, y: 1.15, w: 1.5 };                 // working platform in front of the manhole
export const BIN = { x: -7.6, y: 3.9, r: 1.25 }, CLS = { x: 6.6, z: -3.1, r: 0.95, y0: 1.2, y1: 5.4 }, CYC = { x: 9.4, z: -3.1, r: 0.70, y: 5.0 }, FAN = { x: 9.4, z: -0.6, r: 0.60 };
export const PAN = { x: 4.9, z: 2.0 }, BUT = { x: 1.9, z: 3.4 };                      // local isolator and the start button at the mill
export const plain = gs => mergeGeometries(gs.flat(9).map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export const cX = (T3, r, x0, x1, y = YAX, z = 0, seg = 32) => cylX(T3, r, x0, x1, seg).translate(0, y, z);
export const cY = (T3, r, y0, y1, x = 0, z = 0, seg = 20) => cylY(T3, r, y0, y1, seg).translate(x, 0, z);
export const cZ = (T3, r, z0, z1, x, y, seg = 20) => { const g = new T3.CylinderGeometry(r, r, z1 - z0, seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
export const rX = (T3, ri, ro, x0, x1, y = YAX, z = 0, seg = 64) => ringX(T3, ri, ro, x0, x1, seg).translate(0, y, z);
export const sph = (T3, r, p, seg = 10) => { const g = new T3.IcosahedronGeometry(r, 1); g.translate(...p); return g; };
const flip = g => { const i = g.index.array, n = g.attributes.normal.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } for (let k = 0; k < n.length; k++) n[k] = -n[k]; return g; };   // a cylinder wall seen from inside
const ang = (r, a) => [r * Math.sin(a), r * Math.cos(a)];                             // around the mill axis, a = 0 at the top

// ---------- the mill itself ----------
const doorArc = MAN.h / RI;                                                           // half width of the door in radians
export const shellGeo = T3 => {
  const seg = 72, full = (x0, x1) => rX(T3, RI, RO, x0, x1, YAX, 0, seg), xa = MAN.x - MAN.w / 2, xb = MAN.x + MAN.w / 2;
  const a0 = MAN.ph + doorArc, a1 = MAN.ph - doorArc + 2 * Math.PI;
  const arc = (x0, x1) => { const g = new T3.CylinderGeometry(RO, RO, x1 - x0, 60, 1, true, a0, a1 - a0); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, YAX, 0); const h = new T3.CylinderGeometry(RI, RI, x1 - x0, 60, 1, true, a0, a1 - a0); h.rotateZ(-Math.PI / 2); h.translate((x0 + x1) / 2, YAX, 0); return [g, flip(h)]; };
  const edge = x => { const g = new T3.RingGeometry(RI, RO, 48, 1, a0 + Math.PI, a1 - a0); g.rotateY(Math.PI / 2); g.translate(x, YAX, 0); return g; };
  return plain([full(-XI, xa), full(xb, XI), arc(xa, xb), edge(xa), edge(xb),
    ...[-1, 1].map(s => rX(T3, RO, RO + 0.055, s * XI - (s > 0 ? 0.075 : 0), s * XI + (s > 0 ? 0 : 0.075), YAX, 0, seg))]);
};
export const linerGeo = (T3, keep = () => true) => {                                  // bolted liner plates, 12 rows around and 6 along; "in" is the working face, "out" the back and the bolts
  const nr = 12, nx = 6, face = [], back = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j < nx; j++) {
    const a0 = i / nr * 2 * Math.PI + 0.012, a1 = (i + 1) / nr * 2 * Math.PI - 0.012, x0 = -XI + L * j / nx + 0.02, x1 = -XI + L * (j + 1) / nx - 0.02;
    if (!keep(i, j)) continue;
    const g = new T3.CylinderGeometry(RI, RI, x1 - x0, 10, 1, true, a0, a1 - a0), h = new T3.CylinderGeometry(RL, RL, x1 - x0, 10, 1, true, a0, a1 - a0);
    [g, h].forEach(q => { q.rotateZ(-Math.PI / 2); q.translate((x0 + x1) / 2, YAX, 0); });
    face.push(flip(h)); back.push(g);
    const am = (a0 + a1) / 2 + FRONT;
    for (const xx of [x0 + 0.14, x1 - 0.14]) { const [bz, by] = ang(RI + 0.02, am); back.push(sph(T3, 0.035, [xx, YAX + by, bz], 6)); }
  }
  return { face: plain(face), back: plain(back) };
};
const barG = (T3, i, x0, x1) => { const a = i / 12 * 2 * Math.PI + FRONT, g = new T3.BoxGeometry(x1 - x0, HL, WL); g.translate((x0 + x1) / 2, RL - HL / 2, 0); g.rotateX(a); g.translate(0, YAX, 0); return g; };
export const barGeo = (T3, keep = () => true) => {                                    // lifter bars over the joints between the plate rows; a bar comes off with the plate next to it
  const gs = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) if (i !== 3 && keep(i, j) && keep((i + 11) % 12, j)) gs.push(barG(T3, i, -XI + L * j / 6 + 0.02, -XI + L * (j + 1) / 6 - 0.02)); return plain(gs); };
export const bar3Geo = (T3, keep = () => true) => plain(Array.from({ length: 6 }, (_, j) => j).filter(j => keep(3, j) && keep(2, j)).map(j => barG(T3, 3, -XI + L * j / 6 + 0.02, -XI + L * (j + 1) / 6 - 0.02)));   // the row that stands upright at the start, kept apart so that its height can be measured
export const headGeo = T3 => plain([-1, 1].flatMap(s => {
  const x0 = s * XI, x1 = s * XH, prof = [[x0, RO], [x0, RT], [x1, RT], [x1, RT + 0.07], [x1 - 0.05 * s, RO + 0.02], [x0, RO]];
  const g = new T3.LatheGeometry(prof.map(([x, r]) => new T3.Vector2(r, x)), 56); g.rotateZ(-Math.PI / 2); g.translate(0, YAX, 0);
  return [g, ...Array.from({ length: 16 }, (_, k) => { const [z, y] = ang(RO - 0.10, (k + 0.5) / 16 * 2 * Math.PI); return sph(T3, 0.034, [s * (XI + 0.03), YAX + y, z], 6); })];
}));
export const trunGeo = (T3, s) => plain([rX(T3, RB, RT, s > 0 ? XH : -XT, s > 0 ? XT : -XH), rX(T3, RT, RT + 0.05, s * (XT - 0.09), s * XT)]);
export const bearGeo = (T3, s) => { const x = s * (XH + 0.46); return plain([rX(T3, RT + 0.004, RBR, x - 0.34, x + 0.34, YAX, 0, 40), boxG(T3, 0.78, 0.30, 1.60, [x, YAX - RBR - 0.15, 0]), boxG(T3, 0.80, YAX - RBR - 0.30, 1.80, [x, (YAX - RBR - 0.30) / 2, 0]), ...[-1, 1].flatMap(q => [0.5, -0.5].map(w => sph(T3, 0.04, [x + w * 0.5, YAX, q * (RBR - 0.03)], 6)))]); };
export const gearGeo = T3 => plain([rX(T3, RO + 0.02, RG - 0.08, XG - WG / 2, XG + WG / 2, YAX, 0, 72), teethGeo(T3, RG, NT, WG, XG, YAX, 0)]);
export const wheelGeo = T3 => plain([rX(T3, 0.075, RP - 0.08, -0.17, 0.17, 0, 0, 40), teethGeo(T3, RP, NP, 0.34, 0, 0, 0)]);   // the pinion about its own axis
export const teethGeo = (T3, r, n, w, x, y, z, th = 0.055) => plain(Array.from({ length: n }, (_, k) => {
  const a = k / n * 2 * Math.PI, g = new T3.BoxGeometry(w, 0.085, th); g.translate(0, r - 0.042, 0); g.rotateX(-a); g.translate(x, y, z); return g;
}));
export const pinGeo = T3 => plain([cX(T3, 0.10, XG - 0.80, XG + 1.10, YP, ZP, 24),
  ...[-1, 1].map(s => boxG(T3, 0.34, 0.42, 0.60, [XG + s * 0.62, YP - 0.02, ZP])), ...[-1, 1].map(s => boxG(T3, 0.44, YP - 0.23, 0.80, [XG + s * 0.62, (YP - 0.23) / 2, ZP]))]);
export const guardGeo = T3 => {                                                       // a box around the pinion and the mesh, open towards the girth gear and clear of the shell; u runs outwards from the mill axis through the pinion
  const u0 = 1.68, u1 = CP + RP + 0.07, w = 0.24, gs = [], put = (sx, su, sv, x, u, v) => { const g = new T3.BoxGeometry(sx, su, sv); g.translate(x, -u, v); g.rotateX(PHI); g.translate(XG, YAX, 0); gs.push(g); };
  for (const q of [-1, 1]) { put(0.03, u1 - u0, 1.0, q * w, (u0 + u1) / 2, 0); put(2 * w, u1 - RG - 0.03, 0.03, 0, (u1 + RG + 0.03) / 2, q * 0.485); }
  put(2 * w, 0.03, 1.0, 0, u1, 0); return plain(gs); };
export const motorGeo = T3 => { const x = XG + 1.54, m = XG + 2.72, y = YP; return {
  body: plain([cX(T3, 0.46, XG + 2.27, XG + 3.17, y, ZP, 28), cX(T3, 0.20, XG + 2.09, XG + 2.27, y, ZP, 20), boxG(T3, 0.5, 0.30, 0.6, [m, y + 0.50, ZP]), boxG(T3, 0.95, y - 0.40, 0.9, [m, (y - 0.40) / 2, ZP])]),
  red: plain([boxG(T3, 0.90, 0.95, 0.80, [x, y, ZP]), cX(T3, 0.14, XG + 1.02, XG + 1.12, y, ZP, 16), cX(T3, 0.14, XG + 1.99, XG + 2.11, y, ZP, 16), boxG(T3, 0.95, y - 0.475, 0.9, [x, (y - 0.475) / 2, ZP])]) }; };
export const inchGeo = T3 => { const x = XG + 1.54, y = YP + 0.90; return plain([cX(T3, 0.20, x + 0.22, x + 0.75, y, ZP, 20), boxG(T3, 0.44, 0.42, 0.42, [x, y, ZP]), cY(T3, 0.10, YP + 0.475, y - 0.21, x, ZP, 14), boxG(T3, 0.36, 0.04, 0.36, [x, YP + 0.495, ZP])]); };
export const doorGeo = T3 => {                                                        // the liner door: border frame on the shell, the bolted cover, and the cover as it lies on the platform when it is off
  const a0 = MAN.ph - doorArc, a1 = MAN.ph + doorArc, xa = MAN.x - MAN.w / 2, xb = MAN.x + MAN.w / 2, R = RO + 0.06;
  const seg = (w, t0, dt, x) => { const g = new T3.CylinderGeometry(R, R, w, 24, 1, true, t0, dt); g.rotateZ(-Math.PI / 2); g.translate(x, YAX, 0); return g; };
  const frame = [seg(MAN.w + 0.30, a0 - 0.10, 0.10, MAN.x), seg(MAN.w + 0.30, a1, 0.10, MAN.x), seg(0.15, a0, a1 - a0, xa - 0.075), seg(0.15, a0, a1 - a0, xb + 0.075)];
  const mk = () => { const g = new T3.CylinderGeometry(RO + 0.055, RO + 0.055, MAN.w, 40, 1, true, a0, a1 - a0); g.rotateZ(-Math.PI / 2); return g; };
  const cover = mk(); cover.translate(MAN.x, YAX, 0);
  const aside = mk(); aside.rotateX(-Math.PI / 2); aside.translate(MAN.x + 1.75, PLAT.y + 0.10 - (RO + 0.055) * Math.cos(doorArc), PLAT.z + 0.05);   // laid on the platform, hollow side down
  const bolts = []; for (const u of [0, 1]) for (let k = 0; k < 5; k++) { const a = a0 - 0.055 + (a1 - a0 + 0.11) * k / 4 + FRONT, [z, y] = ang(RO + 0.085, a); bolts.push(sph(T3, 0.035, [xa - 0.055 + u * (MAN.w + 0.11), YAX + y, z], 6)); }
  for (const u of [0, 1]) for (let k = 0; k < 3; k++) { const a = (u ? a1 + 0.055 : a0 - 0.055) + FRONT, [z, y] = ang(RO + 0.085, a); bolts.push(sph(T3, 0.035, [xa + MAN.w * (k + 0.5) / 3, YAX + y, z], 6)); }
  return { frame: plain(frame), cover: plain([cover]), aside: plain([aside]), bolts: plain(bolts) };
};
// ---------- feed and discharge ----------
const elb = (T3, r, p) => { const g = new T3.SphereGeometry(r, 16, 10); g.translate(...p); return g; };   // rounds off a corner of a duct
export const chuteGeo = T3 => plain([boxG(T3, 0.9, 0.06, 0.9, [-XT - 0.55, YAX + 0.62, 0]), boxG(T3, 0.06, 1.0, 0.9, [-XT - 0.98, YAX + 0.15, 0]),
  ...[-1, 1].map(s => boxG(T3, 1.0, 1.1, 0.06, [-XT - 0.52, YAX + 0.15, s * 0.45])), cX(T3, 0.26, -XT - 0.1, -XT + 0.55, YAX, 0, 20), boxG(T3, 0.5, 0.5, 0.06, [-XT - 0.30, YAX - 0.30, 0])]);
export const HD = { r: 0.26, x: -XT - 0.5, y: YAX + 1.12, z: -4.4, y1: 4.52 };             // dust duct from the hood, behind the classifier, to the cyclone
export const DD = { r: 0.28, x: XT + 0.55, y: YAX + 0.35 };                          // duct from the discharge box to the classifier
export const hoodGeo = T3 => plain([boxG(T3, 1.3, 0.05, 1.3, [-XT - 0.5, YAX + 1.45, 0]), ...[-1, 1].map(s => boxG(T3, 1.3, 0.75, 0.05, [-XT - 0.5, YAX + 1.08, s * 0.65])), boxG(T3, 0.05, 0.75, 1.3, [-XT - 1.15, YAX + 1.08, 0]),
  cZ(T3, HD.r, HD.z, -0.65, HD.x, HD.y), elb(T3, HD.r, [HD.x, HD.y, HD.z]), cX(T3, HD.r, HD.x, CYC.x, HD.y, HD.z, 20), elb(T3, HD.r, [CYC.x, HD.y, HD.z]), cY(T3, HD.r, HD.y, HD.y1, CYC.x, HD.z), elb(T3, HD.r, [CYC.x, HD.y1, HD.z]), cZ(T3, HD.r, HD.z, CYC.z - CYC.r + 0.1, CYC.x, HD.y1)]);
export const boxGeoD = T3 => plain([boxG(T3, 1.35, 2.2, 1.9, [XT + 0.625, YAX - 0.55, 0]), boxG(T3, 0.06, 1.2, 1.3, [XT + 1.33, YAX - 1.5, 0]), cZ(T3, DD.r, CLS.z, -0.95, DD.x, DD.y), elb(T3, DD.r, [DD.x, DD.y, CLS.z]), cX(T3, DD.r, DD.x, CLS.x - CLS.r + 0.08, DD.y, CLS.z, 20)]);
export const tromGeo = T3 => plain([rX(T3, RB - 0.02, RB, XT + 0.05, XT + 0.85, YAX, 0, 28), ...Array.from({ length: 10 }, (_, k) => { const a = k / 10 * 2 * Math.PI, [z, y] = ang(RB - 0.01, a); return boxG(T3, 0.80, 0.03, 0.03, [XT + 0.45, YAX + y, z]); })]);
// ---------- the circuit around it ----------
export const binGeo = T3 => { const b = BIN; return plain([cY(T3, b.r, b.y - 1.6, b.y, b.x, 0, 28), (() => { const g = new T3.CylinderGeometry(b.r, 0.30, 1.1, 28, 1, true); g.translate(b.x, b.y - 2.15, 0); return g; })(), cY(T3, 0.30, b.y - 2.85, b.y - 2.7, b.x, 0, 20), ...[-1, 1].flatMap(s => [-1, 1].map(q => cY(T3, 0.09, 0, b.y - 1.6, b.x + s * 0.85, q * 0.85, 10)))]); };
export const beltGeo = T3 => { const y0 = BIN.y - 2.9, y1 = YAX + 1.0, x0 = BIN.x + 0.3, x1 = -XT - 1.0; return plain([(() => { const d = Math.hypot(x1 - x0, y1 - y0), g = new T3.BoxGeometry(d, 0.10, 0.95); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return g; })(), ...[0.3, 0.7].map(u => cY(T3, 0.10, 0, y0 + (y1 - y0) * u - 0.2, x0 + (x1 - x0) * u, 0, 10)), cZ(T3, 0.22, -0.55, 0.55, x1 - 0.05, y1 + 0.1, 16), cZ(T3, 0.22, -0.55, 0.55, x0 + 0.05, y0 + 0.1, 16)]); };
export const clsGeo = T3 => { const c = CLS; return plain([cY(T3, c.r, c.y0 + 1.1, c.y1, c.x, c.z, 28), (() => { const g = new T3.CylinderGeometry(c.r, 0.22, 1.1, 28, 1, true); g.translate(c.x, c.y0 + 0.55, c.z); return g; })(), cY(T3, 0.22, c.y0 - 0.5, c.y0, c.x, c.z, 16), ...[-1, 1].flatMap(s => [-1, 1].map(q => cY(T3, 0.07, 0, c.y0 + 1.1, c.x + s * 0.62, c.z + q * 0.62, 10))), cY(T3, c.r + 0.03, c.y1 - 0.04, c.y1, c.x, c.z, 28)]); };
export const cycGeo = T3 => { const c = CYC; return plain([cY(T3, c.r, c.y - 0.9, c.y, c.x, c.z, 28), (() => { const g = new T3.CylinderGeometry(c.r, 0.17, 1.7, 28, 1, true); g.translate(c.x, c.y - 1.75, c.z); return g; })(), cY(T3, 0.22, c.y, c.y + 0.8, c.x, c.z, 20), cY(T3, 0.17, 2.05, c.y - 2.55, c.x, c.z, 16), ...[-1, 1].flatMap(s => [-1, 1].map(q => cY(T3, 0.07, 0, c.y - 0.9, c.x + s * 0.5, c.z + q * 0.5, 10))), cX(T3, 0.24, CLS.x, c.x - c.r, c.y - 0.35, c.z, 20)]); };
export const prodGeo = T3 => plain([cY(T3, 0.95, 0.2, 1.7, CYC.x, CYC.z + 2.0, 24), (() => { const g = new T3.CylinderGeometry(0.95, 0.25, 0.9, 24, 1, true); g.translate(CYC.x, 1.65 - 0.9, CYC.z + 2.0); return g; })(), cZ(T3, 0.18, CYC.z - 0.3, CYC.z + 2.2, CYC.x, 2.05, 16), cY(T3, 0.14, 1.69, 2.05, CYC.x, CYC.z + 2.0, 14)]);
export const fanGeo = T3 => { const f = FAN; return plain([cZ(T3, f.r, -0.28, 0.28, f.x, 2.4, 28), cZ(T3, 0.22, 0.28, 0.75, f.x, 2.4, 16), boxG(T3, 0.7, 0.55, 0.6, [f.x, 2.4, 1.2]), boxG(T3, 1.3, 0.2, 1.5, [f.x, 0.1, 0.65]), boxG(T3, 0.9, 1.7, 0.4, [f.x, 1.05, 0.12]), boxG(T3, 0.6, 1.93, 0.4, [f.x, 1.165, 1.2]), cY(T3, 0.24, 2.4 + f.r - 0.1, 5.8, f.x, 0, 20), elb(T3, 0.24, [f.x, 5.8, 0]), cZ(T3, 0.24, CYC.z, 0, CYC.x, 5.8, 20), elb(T3, 0.24, [CYC.x, 5.8, CYC.z])]); };
export const RT_ = { x: CLS.x, y0: 0.42, z: -1.75, y1: YAX + 2.18, xe: -XT - 0.6 };        // oversize: conveyor under the classifier, bucket elevator, conveyor over the mill
export const retGeo = T3 => { const r = RT_; return plain([cY(T3, 0.17, r.y0, CLS.y0 - 0.5, r.x, CLS.z, 14), elb(T3, 0.17, [r.x, r.y0, CLS.z]), cZ(T3, 0.17, CLS.z, r.z, r.x, r.y0, 14), boxG(T3, 0.46, r.y1 + 0.35 - 0.10, 0.46, [r.x, (r.y1 + 0.35 + 0.10) / 2, r.z]),
  cX(T3, 0.17, r.xe, r.x, r.y1, r.z, 14), elb(T3, 0.17, [r.xe, r.y1, r.z]), cZ(T3, 0.17, r.z, -0.1, r.xe, r.y1, 14), elb(T3, 0.17, [r.xe, r.y1, -0.1]), cY(T3, 0.17, YAX + 0.6, r.y1, r.xe, -0.1, 14)]); };
// ---------- structure, safety and people ----------
export const baseGeo = T3 => plain([boxG(T3, 2 * XT + 2.6, 0.35, 4.6, [0, 0.175, 0])]);
export const platGeo = T3 => { const p = PLAT, gs = [boxG(T3, p.x1 - p.x0, 0.06, p.w, [(p.x0 + p.x1) / 2, p.y, p.z])]; for (const x of [p.x0 + 0.1, (p.x0 + p.x1) / 2, p.x1 - 0.1]) for (const z of [p.z - p.w / 2 + 0.1, p.z + p.w / 2 - 0.1]) gs.push(cY(T3, 0.055, 0, p.y, x, z, 10), cY(T3, 0.035, p.y, p.y + 1.05, x, z, 8)); for (const h of [0.55, 1.0]) gs.push(cX(T3, 0.030, p.x0, p.x1, p.y + h, p.z + p.w / 2 - 0.1, 8), ...[-1, 1].map(s => cZ(T3, 0.030, p.z - p.w / 2 + 0.1, p.z + p.w / 2 - 0.1, s > 0 ? p.x1 - 0.1 : p.x0 + 0.1, p.y + h, 8))); for (let k = 0; k < 7; k++) gs.push(boxG(T3, 0.9, 0.04, 0.26, [p.x1 + 0.75, p.y - 0.14 * k, p.z + 0.95 + 0.22 * k])); return plain(gs); };
export const panelGeo = T3 => { const p = PAN; return { body: plain([boxG(T3, 0.55, 0.75, 0.26, [p.x, 1.45, p.z]), cY(T3, 0.07, 0, 1.08, p.x, p.z, 10), boxG(T3, 0.16, 0.16, 0.06, [p.x + 0.18, 1.55, p.z + 0.15])]), lever: plain([boxG(T3, 0.07, 0.22, 0.07, [p.x + 0.18, 1.72, p.z + 0.15])]) }; };
export const lockGeo = T3 => plain([(() => { const g = new T3.TorusGeometry(0.055, 0.013, 6, 14, Math.PI); g.rotateY(Math.PI / 2); g.translate(PAN.x + 0.18, 1.62, PAN.z + 0.20); return g; })(), boxG(T3, 0.07, 0.09, 0.035, [PAN.x + 0.18, 1.53, PAN.z + 0.20]), boxG(T3, 0.10, 0.14, 0.004, [PAN.x + 0.18, 1.40, PAN.z + 0.22])]);
export const butGeo = T3 => plain([boxG(T3, 0.30, 0.40, 0.18, [BUT.x, 1.35, BUT.z]), cY(T3, 0.05, 0, 1.15, BUT.x, BUT.z, 8), cZ(T3, 0.055, BUT.z + 0.09, BUT.z + 0.14, BUT.x - 0.07, 1.42, 12), cZ(T3, 0.055, BUT.z + 0.09, BUT.z + 0.14, BUT.x + 0.07, 1.42, 12)]);
export const CHX = -1.93, CHZ = 1.05;                                                   // chocks: along the mill, and either side of the axis
export const chockGeo = T3 => { const yS = YAX - Math.sqrt((RO + 0.055) ** 2 - CHZ ** 2); return plain([-1, 1].flatMap(s => { const g = new T3.BoxGeometry(0.5, 0.34, 0.34); g.rotateX(Math.PI / 4); g.translate(CHX, yS - 0.20, s * (CHZ + 0.16)); return [boxG(T3, 0.6, yS - 0.38, 0.7, [CHX, (yS - 0.38) / 2, s * (CHZ + 0.2)]), g]; })); };
export const ballBinGeo = T3 => plain([boxG(T3, 2.0, 0.08, 1.6, [MAN.x, 0.60, 1.55]), ...[-1, 1].flatMap(s => [boxG(T3, 0.08, 0.46, 1.6, [MAN.x + s * 1.0, 0.87, 1.55]), boxG(T3, 2.0, 0.46, 0.08, [MAN.x, 0.87, 1.55 + s * 0.8])]), ...[-1, 1].flatMap(s => [-1, 1].map(q => boxG(T3, 0.12, 0.6, 0.12, [MAN.x + s * 0.9, 0.30, 1.55 + q * 0.7])))]);
export const pileGeo = T3 => { const rnd = (s => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648)(11), gs = []; for (let i = 0; i < 150; i++) { const d = BALL[i % BALL.length], u = rnd(), v = rnd(); gs.push(sph(T3, d / 2, [MAN.x + (u - 0.5) * 1.7, 0.70 + rnd() * 0.30 * (1 - Math.abs(u - 0.5) * 1.4), 1.55 + (v - 0.5) * 1.3], 6)); } return plain(gs); };
export const sampleGeo = (T3, d, k) => sph(T3, d / 2, [MAN.x - 0.5 + 0.4 * k, 1.02, 1.55 + 0.35], 6);   // the largest and the smallest ball, laid on top of the pile
export const handlerGeo = T3 => { const x = MAN.x, z = 3.9; return plain([boxG(T3, 2.4, 0.7, 1.5, [x, 0.55, z]), cY(T3, 0.22, 1.2, 2.5, x - 0.5, z, 16), (() => { const g = new T3.BoxGeometry(2.6, 0.26, 0.3); g.rotateZ(-0.35); g.translate(x + 0.7, 2.6, z); return g; })(), boxG(T3, 0.45, 0.5, 0.5, [x + 1.85, 2.05, z]), ...[-1, 1].map(s => cZ(T3, 0.30, z - 0.85, z + 0.85, x + s * 0.9, 0.35, 14))]); };
export const meterGeo = T3 => plain([boxG(T3, 0.16, 0.24, 0.09, [MAN.x + 0.5, PLAT.y + 0.95, PLAT.z - 0.5]), cY(T3, 0.012, PLAT.y + 0.1, PLAT.y + 0.83, MAN.x + 0.5, PLAT.z - 0.5, 8)]);
export const dustGeo = T3 => plain(Array.from({ length: 40 }, (_, k) => { const a = k * 2.399, r = 0.4 + 0.07 * k; return sph(T3, 0.10 + 0.004 * k, [-XT - 0.5 + r * Math.cos(a) * 0.9, YAX + 0.9 + 0.045 * k, r * Math.sin(a) * 0.9], 4); }));
export const manGeo = T3 => ({
  suit: plain([cY(T3, 0.17, 0.72, 1.42), cY(T3, 0.075, 0.08, 0.76, 0, 0.09, 8), cY(T3, 0.075, 0.08, 0.76, 0, -0.09, 8), ...[-1, 1].map(s => cY(T3, 0.055, 0.85, 1.36, s * 0.21, 0, 8))]),
  skin: plain([sph(T3, 0.105, [0, 1.56, 0], 8), ...[-1, 1].map(s => sph(T3, 0.055, [s * 0.21, 0.83, 0], 6))]),
  hat: plain([(() => { const g = new T3.SphereGeometry(0.125, 12, 6, 0, 2 * Math.PI, 0, Math.PI / 2); g.translate(0, 1.60, 0); return g; })(), (() => { const g = new T3.CylinderGeometry(0.19, 0.19, 0.015, 14); g.translate(0, 1.60, 0); return g; })()]),
});
