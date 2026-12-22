// Geometry of one bay of the forced-draft air cooler. Tubes along x (front tubesheet face at x = 0), y up, z across the tubes.
// From Ex 19.14: tube 25.4/22.1 mm, 18 m long, pitch 76.2 mm, one row. Fins from the typical sizes on p. 924. Everything else is the author's.
import * as M from './model.js';
import { cylX, cylY, ringX, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const E = M.EX;
export const L = E.L, PT = E.pt, NB = 75, YB = 4.0, FR = E.do / 2 + 15.9e-3, FP = 2.3e-3, FT = 0.48e-3;    // 75 tubes in this bay; tube height; fin radius, pitch and thickness
export const zT = i => (i - 37) * PT, ZP = -PT / 2, ZW = 2.93, ZH = 2.90;                                   // tube i; pass partition; side frame; header half length
export const XF = [3, 9, 15], RF = 2.15, RR = 2.162, YF = 2.68, YD = 2.90, YPT = 3.80;                      // fan centres; blade tip and ring radius (12 mm clearance); blade plane; fan deck; plenum top
export const YS = 1.50, XM = 1.30, RS = 0.60, Rs = 0.11, YG = 2.34;                                         // sheaves; motor offset; guard height
export const HX0 = -0.24, ZI = 1.45, ZO = -1.45, YNI = 4.42, YNO = 3.58, YLI = 4.90, YLO = 2.55, XV = -2.30, XM2 = -3.55, XE = -4.4, SP = 0.27, RN = 0.057;   // header depth; nozzle positions and flange heights; lines
export { cylX, cylY, ringX, ringY, at, group, mergeGeometries };

export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
export const plain = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export function tube(T3, pts, r, seg = 14) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return plain(gs);
}

// ---------- tube bundle ----------
export function finTexture(T3) {                                     // one fin and one gap; the bundle repeats it at the real pitch
  const w = 8, d = new Uint8Array(w * 4); for (let i = 0; i < w; i++) { const v = i < 2 ? 235 : i < 3 ? 195 : 140; d.set([v, v, v, 255], i * 4); }
  const t = new T3.DataTexture(d, w, 1); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.colorSpace = T3.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function finBody(T3, x0, x1) {                                // smooth body with the stripe texture along x
  const g = new T3.CylinderGeometry(FR, FR, x1 - x0, 14, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * (x1 - x0) / FP, 0);
  g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g;
}
export function finReal(T3, x0, x1, seg = 14) {                      // true fins: used on a few tubes at the front header
  const n = Math.floor((x1 - x0) / FP), pos = [], idx = [], ro = E.do / 2, C = Array.from({ length: seg + 1 }, (_, k) => [Math.cos(k / seg * 2 * Math.PI), Math.sin(k / seg * 2 * Math.PI)]);
  for (let j = 0; j < n; j++) { const a = x0 + j * FP, b = a + FT; [[a, ro], [a, FR], [b, FR], [b, ro]].forEach(([x, r]) => C.forEach(([c, s]) => pos.push(x, r * c, r * s)));
    for (let q = 0; q < 3; q++) for (let k = 0; k < seg; k++) { const o = (j * 4 + q) * (seg + 1) + k, p = o + seg + 1; idx.push(o, o + 1, p, o + 1, p + 1, p); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); h.computeVertexNormals(); return h;
}
export function headerGeo(T3, x0, x1) {                              // welded box: tubesheet, plug sheet, top, bottom and end plates (the box is open inside)
  const t = 0.03, h = 0.10; return plain([boxG(T3, t, 2 * h, 2 * ZH, [x0 + t / 2, YB, 0]), boxG(T3, t, 2 * h, 2 * ZH, [x1 - t / 2, YB, 0]), ...[1, -1].map(s => boxG(T3, x1 - x0 - 2 * t, 0.02, 2 * ZH, [(x0 + x1) / 2, YB + s * (h - 0.01), 0])), ...[1, -1].map(s => boxG(T3, x1 - x0 - 2 * t, 2 * h - 0.04, 0.02, [(x0 + x1) / 2, YB, s * (ZH - 0.01)]))]);
}
export const plugGeo = (T3, s) => { const g = new T3.CylinderGeometry(0.022, 0.022, 0.020, 6); g.rotateZ(Math.PI / 2); g.translate(s * 0.019, 0, 0); const c = new T3.CylinderGeometry(0.0255, 0.0255, 0.007, 18); c.rotateZ(Math.PI / 2); c.translate(s * 0.0055, 0, 0); const q = new T3.CylinderGeometry(0.0131, 0.0131, 0.030, 12); q.rotateZ(Math.PI / 2); q.translate(-s * 0.013, 0, 0); return plain([g, c, q]); };
export const gasketGeo = (T3, s) => ringX(T3, 0.0135, 0.0215, s > 0 ? 0 : -0.002, s > 0 ? 0.002 : 0, 18);
const flange = (T3, x, y, z, s) => [ringY(T3, 0.0511, 0.115, y - (s > 0 ? 0.024 : 0), y + (s > 0 ? 0 : 0.024), 28).translate(x, 0, z), ...Array.from({ length: 8 }, (_, i) => cylY(T3, 0.009, y - 0.034, y + 0.034, 6).translate(x + 0.093 * Math.cos((i + 0.5) * Math.PI / 4), 0, z + 0.093 * Math.sin((i + 0.5) * Math.PI / 4)))];
export const nozzleGeo = (T3, y0, y1, z) => plain([ringY(T3, 0.0511, RN, Math.min(y0, y1), Math.max(y0, y1), 28).translate(HX0 / 2, 0, z), ...flange(T3, HX0 / 2, y1, z, Math.sign(y1 - y0))]);
export function lineGeo(T3, inlet) {
  const y = inlet ? YNI + 0.02 : YNO - 0.02, yl = inlet ? YLI : YLO, z = inlet ? ZI : ZO, x = HX0 / 2, s = inlet ? 1 : -1;
  return plain([tube(T3, [[x, y, z], [x, yl, z], [XV + 0.17, yl, z]], RN, 20), tube(T3, [[XV - 0.17, yl, z], [XM2 + 0.17, yl, z]], RN, 20), tube(T3, [[XM2 - 0.17, yl, z], [XE, yl, z]], RN, 20), ringY(T3, 0.0511, 0.115, y - (inlet ? 0 : 0.024), y + (inlet ? 0.024 : 0), 28).translate(x, 0, z), ...[XV + 0.17, XV - 0.19, XM2 + 0.17, XM2 - 0.19, XE].map(q => ringX(T3, 0.05, 0.115, q, q + 0.02, 28).translate(0, yl, z))]);
}
export const valveGeo = (T3, y, z, xv = XV) => ({ body: plain([cylX(T3, 0.075, xv - 0.17, xv + 0.17, 20).translate(0, y, z), cylY(T3, 0.055, 0, 0.17, 16).translate(xv, y, z), cylY(T3, 0.013, 0.17, 0.34, 10).translate(xv, y, z)]), wheel: plain([new T3.TorusGeometry(0.12, 0.012, 8, 28).rotateX(Math.PI / 2).translate(xv, y + 0.34, z), boxG(T3, 0.22, 0.012, 0.018, [xv, y + 0.34, z]), boxG(T3, 0.018, 0.012, 0.22, [xv, y + 0.34, z])]) });
export const blindGeo = (T3, y, z) => { const x = HX0 / 2; return plain([ringY(T3, 0.0511, 0.082, y - 0.009, y + 0.009, 28).translate(x, 0, z), cylY(T3, 0.082, y - 0.009, y + 0.009, 28).translate(x, 0, z + SP), boxG(T3, 0.05, 0.014, SP - 0.15, [x, y, z + SP / 2])]); };

// ---------- air side ----------
export function deckGeo(T3) {                                        // fan deck with three openings
  const s = new T3.Shape([[0, -ZH], [L, -ZH], [L, ZH], [0, ZH]].map(p => new T3.Vector2(...p))); XF.forEach(x => { const h = new T3.Path(); h.absarc(x, 0, RR, 0, Math.PI * 2, true); s.holes.push(h); });
  const g = new T3.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 40 }); g.rotateX(Math.PI / 2); g.translate(0, YD, 0); return g;
}
export const ringGeo = T3 => plain(XF.map(x => { const pr = [[2.46, RR + 0.14], [2.50, RR + 0.045], [2.56, RR], [YD, RR], [YD, RR + 0.006], [2.56, RR + 0.006], [2.50, RR + 0.055], [2.46, RR + 0.15], [2.46, RR + 0.14]]; const g = new T3.LatheGeometry(pr.map(([y, r]) => new T3.Vector2(r, y)), 64); g.translate(x, 0, 0); return g; }));
export function fanGeo(T3, nb = 6) {                                 // twisted tapered blades about the y axis, centred on the hub
  const gs = [], st = 8; for (let b = 0; b < nb; b++) {
    const pos = [], idx = []; for (let i = 0; i <= st; i++) { const u = i / st, r = 0.24 + u * (RF - 0.24), c = 0.40 - 0.16 * u, a = (30 - 19 * u) * Math.PI / 180, t = 0.020 - 0.010 * u;
      [[-0.5, 0], [-0.15, 1], [0.5, 0], [-0.15, -0.4]].forEach(([q, h]) => pos.push(r, q * c * Math.sin(a) + h * t * Math.cos(a), q * c * Math.cos(a) - h * t * Math.sin(a))); }
    for (let i = 0; i < st; i++) for (let k = 0; k < 4; k++) { const o = i * 4 + k, p = i * 4 + (k + 1) % 4; idx.push(o, p, o + 4, p, p + 4, o + 4); } const e = st * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); h.rotateY(b / nb * 2 * Math.PI); h.computeVertexNormals(); gs.push(h);
    gs.push(plain([cylX(T3, 0.032, 0.12, 0.30, 12).rotateY(b / nb * 2 * Math.PI)]));
  }
  gs.push(plain([cylY(T3, 0.17, -0.05, 0.05, 28), cylY(T3, 0.075, -0.10, 0.10, 20)])); return mergeGeometries(gs);
}
export function crackGeo(T3) {                                        // crack across the chord of the first blade, in the pitched plane of the blade at r = 0.42
  const u = (0.42 - 0.24) / (RF - 0.24), a = (30 - 19 * u) * Math.PI / 180, z = [-0.19, -0.12, -0.06, 0.01, 0.06], x = [0, 0.03, -0.01, 0.025, 0.005];
  return plain(z.slice(1).map((q, i) => { const dx = x[i + 1] - x[i], dz = q - z[i], g = new T3.BoxGeometry(0.012, 0.034, Math.hypot(dx, dz) + 0.006); g.rotateY(Math.atan2(dx, dz)); g.translate((x[i] + x[i + 1]) / 2, 0.004, (q + z[i]) / 2); return g; })).rotateX(-a).translate(0.42, 0, 0);
}
export function guardGeo(T3) {                                       // rings and spokes: openings drawn wider than a real guard
  return plain(XF.flatMap(x => [...Array.from({ length: 17 }, (_, i) => { const r = 0.35 + i * 0.12; return ringY(T3, r - 0.004, r + 0.004, YG - 0.004, YG + 0.004, 40).translate(x, 0, 0); }), ...Array.from({ length: 16 }, (_, k) => boxG(T3, 1.95, 0.012, 0.012, [1.31, YG - 0.01, 0]).rotateY(k * Math.PI / 8).translate(x, 0, 0)), ringY(T3, 2.27, 2.30, YG - 0.02, 2.46, 48).translate(x, 0, 0)]));
}
export const frameGeo = T3 => plain(XF.flatMap(x => [boxG(T3, 0.16, 0.14, 4.80, [x - 0.14, 2.20, 0]), boxG(T3, 0.08, 0.70, 0.08, [x - 0.14, 2.55, 2.36]), boxG(T3, 0.08, 0.70, 0.08, [x - 0.14, 2.55, -2.36]), boxG(T3, 1.62, 0.12, 0.10, [x + 0.68, 2.20, 0.13]), boxG(T3, 1.62, 0.12, 0.10, [x + 0.68, 2.20, -0.13]), boxG(T3, 0.10, 0.62, 0.14, [x - 0.12, 1.86, 0])]));
export const shaftGeo = T3 => ({ shaft: plain(XF.map(x => cylY(T3, 0.032, 1.42, YF + 0.12, 20).translate(x, 0, 0))), brg: plain(XF.flatMap(x => [2.20, 1.68].flatMap(y => [cylY(T3, 0.075, y - 0.045, y + 0.045, 24).translate(x, 0, 0), boxG(T3, 0.10, 0.09, 0.15, [x - 0.06, y, 0])]))), grease: plain(XF.flatMap(x => [2.20, 1.68].map((y, i) => tube(T3, [[x, y, 0.07], [x, y, 0.16], [x - 0.32, y, 0.16], [x - 0.32, 2.10 - i * 0.06, 0.16], [x - 0.32, 2.10 - i * 0.06, 2.50]], 0.006, 6)))) });
const sheave = (T3, r, y, bore) => { const p = [[-0.045, bore], [-0.045, r], [-0.034, r], [-0.024, r - 0.018], [-0.014, r], [-0.010, r], [0, r - 0.018], [0.010, r], [0.014, r], [0.024, r - 0.018], [0.034, r], [0.045, r], [0.045, bore]].map(([h, q]) => new T3.Vector2(q, h)); p.push(p[0].clone()); const g = new T3.LatheGeometry(p, 56); g.translate(0, y, 0); return g; };
export const sheaveBig = T3 => { const rim = plain([sheave(T3, RS, 0, RS - 0.07), cylY(T3, 0.10, -0.05, 0.05, 24), ...Array.from({ length: 5 }, (_, k) => boxG(T3, 0.48, 0.03, 0.07, [0.30, 0, 0]).rotateY(k * 2 * Math.PI / 5))]); return rim; };
export const sheaveSmall = T3 => plain([sheave(T3, Rs, 0, 0.02), boxG(T3, 0.05, 0.012, 0.022, [0.05, 0.048, 0])]);
export function loopPts(R, r, d, n = 28) {                           // belt line round two wheels, centres d apart on x
  const a = Math.acos((R - r) / d), p = []; for (let i = 0; i <= n; i++) { const q = a + i / n * (2 * Math.PI - 2 * a); p.push([R * Math.cos(q), R * Math.sin(q)]); } for (let i = 0; i <= n; i++) { const q = -a + i / n * 2 * a; p.push([d + r * Math.cos(q), r * Math.sin(q)]); } return p;
}
export function beltGeo(T3, sag = 0) {                               // three V-belts; sag bows the two straight runs
  const o = 0.004, mk = (R, r) => { const p = loopPts(R, r, XM), out = []; p.forEach((q, i) => { out.push(q); const w = p[(i + 1) % p.length]; if (Math.hypot(w[0] - q[0], w[1] - q[1]) > 0.5) for (let k = 1; k < 12; k++) { const u = k / 12, s = 4 * u * (1 - u) * sag; out.push([q[0] + (w[0] - q[0]) * u, q[1] + (w[1] - q[1]) * u - Math.sign(q[1]) * s]); } }); return out; };
  const s = new T3.Shape(mk(RS + o, Rs + o).map(p => new T3.Vector2(...p))); s.holes.push(new T3.Path(mk(RS - 0.012, Rs - 0.012).map(p => new T3.Vector2(...p))));
  return plain([-0.024, 0, 0.024].map(y => { const g = new T3.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, y + 0.008, 0); return g; }));
}
export function beltGuardGeo(T3) {
  const s = new T3.Shape(loopPts(RS + 0.09, Rs + 0.10, XM, 20).map(p => new T3.Vector2(...p))), i = new T3.Path(loopPts(RS + 0.085, Rs + 0.095, XM, 20).map(p => new T3.Vector2(...p))), w = s.clone(); w.holes.push(i);
  const wall = new T3.ExtrudeGeometry(w, { depth: 0.18, bevelEnabled: false }); wall.rotateX(Math.PI / 2); wall.translate(0, YS + 0.09, 0); const pl = new T3.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }); pl.rotateX(Math.PI / 2); const lo = pl.clone().translate(0, YS - 0.086, 0);
  return plain(XF.flatMap(x => [wall.clone(), lo.clone()].map(g => g.translate(x, 0, 0))));
}
export function motorGeo(T3) {                                       // vertical motor, shaft down, on a plate with jack screws
  const y0 = 1.66; return { body: plain([cylY(T3, 0.15, y0, y0 + 0.42, 28), cylY(T3, 0.165, y0 + 0.42, y0 + 0.50, 28), cylY(T3, 0.175, y0 - 0.02, y0 + 0.02, 28), ...Array.from({ length: 24 }, (_, k) => boxG(T3, 0.022, 0.36, 0.006, [0.158, y0 + 0.21, 0]).rotateY(k * Math.PI / 12)), boxG(T3, 0.12, 0.14, 0.12, [0.20, y0 + 0.22, 0])]), shaft: cylY(T3, 0.024, YS - 0.05, y0, 16), plate: plain([boxG(T3, 0.02, 0.44, 0.42, [-0.175, y0 + 0.26, 0]), boxG(T3, 0.30, 0.02, 0.42, [-0.06, 2.13, 0]), ...[0.12, -0.12].map(z => cylX(T3, 0.010, -0.36, -0.16, 10).translate(0, 2.10, z)), ...[0.12, -0.12].map(z => boxG(T3, 0.02, 0.07, 0.05, [-0.30, 2.11, z]))]) };
}
export function louvreFrame(T3) { const y = 4.24, x0 = 12.05, x1 = 17.95; return plain([...[-ZH, -ZH / 3, ZH / 3, ZH].map(z => boxG(T3, x1 - x0, 0.20, 0.03, [(x0 + x1) / 2, y, z])), ...[x0, x1].map(x => boxG(T3, 0.03, 0.20, 2 * ZH, [x, y, 0]))]); }
export const bladeGeo = T3 => plain([boxG(T3, 0.19, 0.004, 2 * ZH / 3 - 0.05, [0, 0, 0]), new T3.CylinderGeometry(0.007, 0.007, 2 * ZH / 3 - 0.02, 8).rotateX(Math.PI / 2)]);
export function columnsGeo(T3) {
  const c = []; [0.15, 6, 12, 17.85].forEach(x => [1, -1].forEach(s => { const z = s * 3.04; c.push(boxG(T3, 0.16, 3.80, 0.02, [x, 1.90, z + 0.07]), boxG(T3, 0.16, 3.80, 0.02, [x, 1.90, z - 0.07]), boxG(T3, 0.02, 3.80, 0.12, [x, 1.90, z]), boxG(T3, 0.32, 0.02, 0.32, [x, 0.01, z])); }));
  [1, -1].forEach(s => c.push(boxG(T3, 18, 0.18, 0.08, [9, 2.80, s * 3.04]), boxG(T3, 18, 0.14, 0.08, [9, 3.74, s * 3.04]))); [0.15, 6, 12, 17.85].forEach(x => c.push(boxG(T3, 0.10, 0.14, 6.0, [x, 2.82, 0]))); return plain(c);
}
export function platformGeo(T3) {
  const d = [], y = 2.95, dk = (x0, x1) => { d.push(boxG(T3, x1 - x0, 0.04, 6.1, [(x0 + x1) / 2, y - 0.02, 0])); }; dk(-1.55, -0.42); dk(18.42, 19.45);
  const rail = (x, z0, z1) => [0.55, 1.10].forEach(h => d.push(tube(T3, [[x, y + h, z0], [x, y + h, z1]], 0.018, 8)));
  const post = (x, z) => d.push(cylY(T3, 0.02, y, y + 1.10, 8).translate(x, 0, z)); rail(-1.52, -3.02, 3.02); rail(19.42, -3.02, 3.02); [-3.02, -1.5, 0, 1.5, 3.02].forEach(z => { post(-1.52, z); post(19.42, z); });
  [[-1.52, -0.45], [18.45, 19.42]].forEach(([a, b]) => { d.push(...[0.55, 1.10].map(h => tube(T3, [[a, y + h, -3.02], [b, y + h, -3.02]], 0.018, 8))); }); 
  [-1.45, 19.35].forEach(x => [2.95, -2.95].forEach(z => d.push(boxG(T3, 0.10, y - 0.04, 0.10, [x, (y - 0.04) / 2, z]))));
  [-1.22, 18.72].forEach(a => { [a, a + 0.44].forEach(x => d.push(tube(T3, [[x, 0, 3.12], [x, y + 1.10, 3.12]], 0.02, 8))); for (let k = 1; k < 10; k++) d.push(tube(T3, [[a, k * 0.30, 3.12], [a + 0.44, k * 0.30, 3.12]], 0.012, 6)); }); return plain(d);
}
export function baysGeo(T3) {                                        // a plain outline of one more bay
  return plain([boxG(T3, 18.4, 0.20, 5.8, [9, YB, 0]), boxG(T3, 18, 0.88, 5.7, [9, 3.35, 0]), ...XF.map(x => cylY(T3, RR, 2.46, YD, 32).translate(x, 0, 0)), ...[0.15, 6, 12, 17.85].flatMap(x => [2.9, -2.9].map(z => boxG(T3, 0.14, 2.9, 0.14, [x, 1.45, z])))]);
}
export const tapGeo = (T3, x, z, s) => ({ pipe: cylY(T3, 0.013, 0, 0.10, 12).translate(0, s > 0 ? 0 : -0.10, 0).translate(x, YB + s * 0.10, z), valve: plain([cylY(T3, 0.026, -0.03, 0.03, 12).translate(x, YB + s * 0.17, z), boxG(T3, 0.012, 0.012, 0.09, [x + 0.03, YB + s * 0.17, z + 0.03])]), cap: cylY(T3, 0.020, -0.018, 0.018, 8).translate(x, YB + s * 0.225, z) });
