// Geometry of the gasketed plate heat exchanger. Pack axis x (frame plate face at x = 0), y up, z across the plates.
// From Ex 19.13: effective plate 1.5 × 0.5 m, 121 plates of 0.75 mm, 3 mm gap, 100 mm ports. Everything else is visual.
import * as M from './model.js';
import { cylX, cylY, ringX, at, group, mergeGeometries } from '../../engine/geo.js';

const E = M.EX;
export const YC = 1.40, ZC = -0.19, PY = 0.86, PZ = 0.19, HW = 0.33, HH = 0.98, CW = 0.43, CH = 1.16, CT = 0.05;   // plate centre; port offsets; half sizes of plates and covers; cover thickness
export const A0 = M.packA(E.n2), NMAX = 145, BAR = 2.05, RP = 0.057, SP = 0.27;
export const YT = YC + PY, YB = YC - PY, ZM = ZC + PZ, ZW = ZC - PZ;         // nozzle heights; methanol at z = 0 (on the cut plane), water behind it
export const XTEE = -0.19, XBL = -0.34, XV = -0.60, XE = -0.95;             // vent/drain tee, blind, valve, line end
export const LINES = { mIn: [YT, ZM], mOut: [YB, ZM], wIn: [YB, ZW], wOut: [YT, ZW] };

// ---------- small helpers ----------
export const boxG = (T3, sx, sy, sz, p) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); return g; };
const plain = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }));
export function tube(T3, pts, r, seg = 14) {
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 8); s.translate(...pts[i]); gs.push(s); }
  }
  return mergeGeometries(gs);
}
// extrude a [z', y'] outline (relative to the plate centre) along +x by t; the outline is seen from the +x side
function slab(T3, pts, t, holes = [], seg = 20) {
  const sh = new T3.Shape(pts.map(([z, y]) => new T3.Vector2(-z, y)));
  holes.forEach(([z, y, r]) => { const h = new T3.Path(); h.absarc(-z, y, r, 0, Math.PI * 2, true); sh.holes.push(h); });
  const g = new T3.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: seg });
  g.rotateY(Math.PI / 2); return g;                                 // shape x → −z, depth → +x
}
function loop(T3, out, inn, t) {                                    // closed band between two outlines
  const sh = new T3.Shape(out.map(([z, y]) => new T3.Vector2(-z, y))); sh.holes.push(new T3.Path(inn.map(([z, y]) => new T3.Vector2(-z, y))));
  const g = new T3.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateY(Math.PI / 2); return g;
}
function inset(p, d) {                                              // miter offset of a counter-clockwise polygon, inwards
  const n = p.length; return p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv], k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [q[0] + (n1[0] + n2[0]) * k, q[1] + (n1[1] + n2[1]) * k]; });
}
const mir = p => p.map(([z, y]) => [-z, y]).reverse();

// ---------- plates and gaskets ----------
const PORTS = [[PZ, PY], [PZ, -PY], [-PZ, PY], [-PZ, -PY]];
const OUTLINE = [[-HW, -HH], [-0.045, -HH], [-0.045, -HH - 0.035], [-0.026, -HH - 0.035], [-0.026, -HH + 0.012], [0.026, -HH + 0.012], [0.026, -HH - 0.035], [0.045, -HH - 0.035], [0.045, -HH], [HW, -HH],
  [HW, HH], [0.05, HH], [0.05, 1.047], [0.010, 1.047], [0.010, 1.035], [0.036, 1.035], [0.036, 1.017], [-0.036, 1.017], [-0.036, 1.035], [-0.010, 1.035], [-0.010, 1.047], [-0.05, 1.047], [-0.05, HH], [-HW, HH]];
export function plateGeo(T3, holes = true) {                        // 1 thick in x; scaled per instance
  const g = slab(T3, OUTLINE, 1, holes ? PORTS.map(([z, y]) => [z, y, E.dp / 2]) : [], 7), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) + HW) / (2 * HW), (p.getY(i) + HH) / (2 * HH));
  return g;
}
// edge corrugation: a zigzag strip along both long edges, 1 high in x; turned plates carry it the other way up, so neighbours make the honeycomb
export function edgeGeo(T3, flip) {
  const pos = [], idx = [], cell = 0.0301, n = Math.round(2 * (HH - 0.03) / cell) * 2, s = flip ? -1 : 1;
  [HW - 0.012, -HW].forEach(z => { const o = pos.length / 3; for (let i = 0; i <= n; i++) { const y = -HH + 0.03 + i * cell / 2, x = (i % 2 ? 0.5 : -0.5) * s; pos.push(x, y, z, x, y, z + 0.012); } for (let i = 0; i < n; i++) { const a = o + 2 * i; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } });
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); h.computeVertexNormals(); return h;
}
const FIELD_W = [[-0.29, -0.94], [0.070, -0.94], [0.090, -0.80], [0.125, -0.758], [0.29, -0.758], [0.29, 0.758], [0.125, 0.758], [0.090, 0.80], [0.070, 0.94], [-0.29, 0.94]];   // water channel: shuts out the methanol ports
export function gasketGeo(T3, water) {
  const o = water ? FIELD_W : mir(FIELD_W), s = water ? 1 : -1, w = 0.010;
  return plain([loop(T3, o, inset(o, w), 1), ...[PY, -PY].map(y => ringX(T3, 0.060, 0.070, 0, 1, 22).translate(0, y, s * PZ))]);
}
export function fluidGeo(T3, water, hot, cold) {                    // the liquid inside the field gasket, coloured from inlet to outlet
  const o = inset(water ? FIELD_W : mir(FIELD_W), 0.0101), n = 14;  // rows of quads, so that the colour can run along y
  const ys = [...new Set([...o.map(p => p[1]), ...Array.from({ length: n + 1 }, (_, i) => -0.74 + 1.48 * i / n)])].sort((a, b) => a - b);
  const span = y => { const c = []; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; if (a[1] === b[1]) { if (a[1] === y) c.push(a[0], b[0]); } else if ((y - a[1]) * (y - b[1]) <= 0) c.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } return [Math.min(...c), Math.max(...c)]; };
  const pos = [], col = [], cA = new T3.Color(hot), cB = new T3.Color(cold), C = y => cB.clone().lerp(cA, Math.min(1, Math.max(0, (y + 0.75) / 1.5)));
  const quad = (a, b, c, d) => [a, b, c, a, c, d].forEach(v => { pos.push(...v); const k = C(v[1]); col.push(k.r, k.g, k.b); });
  for (let i = 0; i < ys.length - 1; i++) { const [a0, a1] = span(ys[i]), [b0, b1] = span(ys[i + 1]), y0 = ys[i], y1 = ys[i + 1];
    quad([1, y0, a1], [1, y0, a0], [1, y1, b0], [1, y1, b1]); quad([0, y0, a0], [0, y0, a1], [0, y1, b1], [0, y1, b0]); quad([0, y0, a1], [1, y0, a1], [1, y1, b1], [0, y1, b1]); quad([1, y0, a0], [0, y0, a0], [0, y1, b0], [1, y1, b0]); }
  const r = new T3.BufferGeometry(); r.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); r.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); r.computeVertexNormals(); return r;
}
// chevron corrugation as a tangent-space normal map; dir +1 or −1 turns the arrows
export function chevron(T3, dir) {
  const w = 192, h = 576, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const z = (i / w - 0.5) * 2 * HW, y = (0.5 - j / h) * 2 * HH, side = z < 0 ? -1 : 1, k = 2 * Math.PI / 0.034, inA = Math.abs(z) < 0.27 && Math.abs(y) < 0.745;
    const ph = k * (y * 0.87 + dir * side * z * 0.5), s = inA ? Math.cos(ph) * 0.62 : 0, ny = -s * 0.87, nz = -s * dir * side * 0.5, n = Math.hypot(ny, nz, 1), o = (j * w + i) * 4;
    im.data[o] = (nz / n * 0.5 + 0.5) * 255; im.data[o + 1] = (ny / n * 0.5 + 0.5) * 255; im.data[o + 2] = (1 / n * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new T3.CanvasTexture(c); t.anisotropy = 2; return t;
}

// ---------- covers ----------
export const TBY = [0.62, -0.62], LBY = [1.02, 0, -1.02], ZB = 0.385;       // bolt heights and half width between bolts
function coverOutline(slots, topCut) {
  const s = 0.019, side = sg => { const r = []; const ys = [...slots].sort((a, b) => a - b); ys.forEach(y => r.push([sg * CW, y - s], [sg * (ZB - s), y - s], [sg * (ZB - s), y + s], [sg * CW, y + s])); return r; };
  const R = [[CW, -CH], ...side(1), [CW, CH]], L = [...side(-1), [-CW, -CH]].slice(0, -1).reverse();
  const top = topCut ? [[0.045, CH], [0.045, 0.99], [-0.045, 0.99], [-0.045, CH]] : [], bot = topCut ? [[-0.035, -CH], [-0.035, -0.975], [0.035, -0.975], [0.035, -CH]] : [];
  return [[-CW, -CH], ...bot, ...R, ...top, [-CW, CH], ...L];
}
export const coverGeo = (T3, fixed) => plain([slab(T3, coverOutline([...TBY, ...LBY], !fixed), CT, fixed ? PORTS.map(([z, y]) => [z, y, 0.053]) : [], 24)]).translate(fixed ? -CT : 0, YC, ZC);
export function boltSet(T3, ys, sg, len, r) { return plain(ys.flatMap(y => [cylX(T3, r, -CT - 0.055, len, 12), cylX(T3, r * 1.7, -CT - 0.034, -CT - 0.006, 6), cylX(T3, r * 2.1, -CT - 0.006, -CT, 18)].map(g => g.translate(0, YC + y, ZC + sg * ZB)))); }
export function nutSet(T3, ys, sg, r) { return plain(ys.flatMap(y => [cylX(T3, r * 2.1, CT, CT + 0.006, 18), cylX(T3, r * 1.7, CT + 0.006, CT + 0.036, 6)].map(g => g.translate(0, YC + y, ZC + sg * ZB)))); }
export const sleeveSet = (T3, ys, sg) => plain(ys.map(y => ringX(T3, 0.0175, 0.021, 0, 1, 14).translate(0, YC + y, ZC + sg * ZB)));

// ---------- lines ----------
const flange = (T3, x, y, z, t = 0.018) => cylX(T3, 0.108, x, x + t, 28).translate(0, y, z);
export function lineGeo(T3, k) {
  const [y, z] = LINES[k], up = y > YC ? 1 : -1, c = (r, a, b) => cylX(T3, r, a, b, 24).translate(0, y, z);
  return plain([c(RP, XBL + 0.008, -CT), c(RP, XE, XBL - 0.008), flange(T3, -CT - 0.018, y, z), flange(T3, XBL + 0.008, y, z), flange(T3, XBL - 0.026, y, z), flange(T3, XE, y, z), flange(T3, XV + 0.085, y, z), flange(T3, XV - 0.103, y, z), cylY(T3, 0.014, 0, 0.10, 12).translate(XTEE, up > 0 ? y + 0.05 : y - 0.15, z)]);
}
export const teeEnd = k => { const [y, z] = LINES[k]; return [XTEE, y > YC ? y + 0.20 : y - 0.20, z]; };
export function teeGeo(T3, k) { const [y, z] = LINES[k], up = y > YC ? 1 : -1, y0 = y + up * 0.17; return { body: plain([boxG(T3, 0.045, 0.05, 0.045, [XTEE, y0, z]), cylY(T3, 0.011, 0, 0.03, 10).translate(XTEE, up > 0 ? y0 + 0.022 : y0 - 0.052, z)]), lever: boxG(T3, 0.075, 0.007, 0.012, [XTEE - 0.030, y0, z + 0.030]), cap: cylY(T3, 0.018, -0.009, 0.009, 12).translate(XTEE, y0 + up * 0.055, z) }; }
export function valveGeo(T3, k) { const [y, z] = LINES[k]; const t = new T3.TorusGeometry(0.085, 0.009, 8, 26); t.rotateX(Math.PI / 2); t.translate(XV, y + 0.235, z);
  return { body: plain([cylX(T3, 0.095, XV - 0.085, XV + 0.085, 24).translate(0, y, z), cylY(T3, 0.022, y + 0.05, y + 0.235, 12).translate(XV, 0, z), cylY(T3, 0.045, y + 0.08, y + 0.14, 16).translate(XV, 0, z)]), wheel: plain([t, boxG(T3, 0.17, 0.010, 0.012, [XV, y + 0.235, z]), boxG(T3, 0.012, 0.010, 0.17, [XV, y + 0.235, z])]) }; }
export function blindGeo(T3, k) { const [y, z] = LINES[k]; return plain([ringX(T3, RP - 0.004, 0.100, XBL - 0.008, XBL + 0.008, 28).translate(0, y, z), cylX(T3, 0.100, XBL - 0.008, XBL + 0.008, 28).translate(0, y + SP, z), boxG(T3, 0.016, SP - 0.19, 0.034, [XBL, y + SP / 2, z])]); }
export { at, group, plain, cylX, cylY, ringX };
