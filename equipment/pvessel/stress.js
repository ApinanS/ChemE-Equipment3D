// The plain column of the "What if" tab: true diameter and height, coloured by how much of the strength is used, bent by the wind (10 times too large),
// with the wall thickness on a strip beside it (150 times too large). One group per case; only the groups of the cases on show hang on the part.
import * as M from './model.js';
import { CASES, solve, BEND, WALL, DRAWN } from './about.js';
import { R, HS, LIVE, at, group, plain } from './shared.js';

const NS = 40, NA = 32, XS = -9, XW = -5.1, LW = 3.0, NW = 9;                // levels, facets, left edge of the strip, start of the wind arrows, length of an arrow at 220 km/h, arrows
const RAMP = [[0, [0.10, 0.25, 0.75]], [0.5, [0.10, 0.62, 0.30]], [0.8, [0.96, 0.82, 0.15]], [1, [0.86, 0.12, 0.10]]], OVER = [0.30, 0.03, 0.32];
export const useColor = u => { if (u > 1) return OVER; let i = 1; while (i < RAMP.length - 1 && RAMP[i][0] < u) i++; const [a, p] = RAMP[i - 1], [b, q] = RAMP[i], k = Math.max(0, Math.min(1, (u - a) / (b - a))); return p.map((v, j) => v + (q[j] - v) * k); };
const lin = c => c.map(v => v ** 2.2);
let MT;
function mats2(T3) {
  if (MT) return MT; const s = (o, h = true) => { const m = new T3.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05, side: T3.DoubleSide, ...o }); if (h) m.userData.noHatch = true; return m; };
  return MT = { col: s({ vertexColors: true, color: 0xb4b4b4, roughness: 0.8 }), flat: new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide, toneMapped: false }), red: new T3.MeshBasicMaterial({ color: 0xdc2626, toneMapped: false }), wind: new T3.MeshBasicMaterial({ color: 0x38a3e0, toneMapped: false }) };
}
function label(T3, txt, x, y) {
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 80; const c = cv.getContext('2d'); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(4, 6, 184, 68, 12); c.fill(); c.fillStyle = '#111827'; c.font = '600 46px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 96, 42);
  const tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; const o = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); o.scale.set(6.0, 2.5, 1); o.position.set(x, y, 0.2); o.renderOrder = 9; return o;
}
const mesh = (T3, pos, col, m) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return new T3.Mesh(g, m); };
function build1(T3, id) {
  const m = mats2(T3), { h } = solve(id), p = h.p, H = p.Hv + p.Hs, pos = [], col = [], sp = [], sc = [], y0 = HS;
  const bx = y => { const u = Math.max(0, Math.min(1, y / H)) * (h.line.length - 1), i = Math.min(h.line.length - 2, Math.floor(u)); return BEND * (h.line[i] + (h.line[i + 1] - h.line[i]) * (u - i)); };
  const P = (r, y, a, b = bx(y)) => [b + r * Math.sin(a), y, r * Math.cos(a)];
  const band = (ra, ya, rb, yb, ca, cb) => { for (let k = 0; k < NA; k++) { const a = k / NA * 2 * Math.PI, b = (k + 1) / NA * 2 * Math.PI, q = [P(ra, ya, a), P(ra, ya, b), P(rb, yb, b), P(rb, yb, a)]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); col.push(...(i < 2 ? ca : cb)); } } };
  const cs = lin(useColor(h.skirt)); for (let i = 0; i < 4; i++) band(R, y0 * i / 4, R, y0 * (i + 1) / 4, cs, cs);
  const per = NS / 5, use = (i, x) => lin(useColor(h.use(M.plane(h.P, p.Di * 1000, h.courses[i], h.Wtot * x / p.Hv, h.W, Math.max(x, 0.01)))));
  for (let i = 0; i < 5; i++) for (let k = 0; k < per; k++) {                // from the top down, so that a step in thickness is a sharp step in colour
    const xa = p.Hv * (i + k / per) / 5, xb = p.Hv * (i + (k + 1) / per) / 5, ya = y0 + p.Hv - xa, yb = y0 + p.Hv - xb, ca = use(i, xa), cb = use(i, xb), t = h.courses[i] / 1000 * WALL;
    band(R, yb, R, ya, cb, ca);
    const q = [[XS, yb], [XS + t, yb], [XS + t, ya], [XS, ya]]; for (const j of [0, 1, 2, 0, 2, 3]) { sp.push(...q[j], 0); sc.push(...(j < 2 ? cb : ca)); }
  }
  const top = y0 + p.Hv, bt = bx(top), ct = use(0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI / 2, b = (i + 1) / 8 * Math.PI / 2; for (let k = 0; k < NA; k++) { const u = k / NA * 2 * Math.PI, v = (k + 1) / NA * 2 * Math.PI, Q = (e, w) => P(Math.cos(e), top + Math.sin(e), w, bt), q = [Q(a, u), Q(a, v), Q(b, v), Q(b, u)]; for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(...q[j]); col.push(...ct); } } }
  if (id === 'u160') { let mx = 0; for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i + 1] - top) < 1e-6) mx = Math.max(mx, pos[i]); DRAWN.sway = mx - R; }
  const box = (sx, sy, sz, x, y, z = 0) => new T3.BoxGeometry(sx, sy, sz).translate(x, y, z), lim = R + BEND * h.lim / 1000, xt = XS + h.tmin / 1000 * WALL;
  const red = at(T3, plain([box(0.16, 4, 0.16, lim, top), box(0.12, p.Hv, 0.05, xt, y0 + p.Hv / 2, 0.06)]), m.red);
  const L = LW * h.Pw / 2420, head = Math.min(0.9, L * 0.55), wind = group(T3, ...(L < 0.05 ? [] : [at(T3, plain(Array.from({ length: NW }, (_, i) => { const y = y0 + p.Hv * (i + 0.5) / NW; return [new T3.CylinderGeometry(0.10, 0.10, L - head, 10).rotateZ(-Math.PI / 2).translate((L - head) / 2, y, 0), new T3.ConeGeometry(0.34, head, 14).rotateZ(-Math.PI / 2).translate(L - head / 2, y, 0)]; }).flat()), m.wind)]));
  wind.position.x = XW; wind.userData.run = 3.9 - L;
  const g = group(T3, mesh(T3, pos, col, m.col), mesh(T3, sp, sc, m.flat), red, wind, ...h.courses.map((t, i) => label(T3, t + ' mm', XS - 3.3, y0 + p.Hv * (1 - (i + 0.5) / 5))));
  g.userData = { id, wind }; return g;
}
export function stressPart(T3) { LIVE.sg = Object.fromEntries(Object.keys(CASES).map(id => [id, build1(T3, id)])); LIVE.so = group(T3); hang(['p10']); return LIVE.so; }
export function hang(ids) {                                              // hang only these cases on the part, so that the camera frames what is on show
  const o = LIVE.so, key = ids.join(); if (o.userData.key === key) return; o.userData.key = key; o.children.slice().forEach(c => o.remove(c)); ids.forEach(id => o.add(LIVE.sg[id]));
}
export function showStress(id, ang) { for (const g of LIVE.so.children) { g.visible = g.userData.id === id; const w = g.userData.wind; w.position.x = XW + w.userData.run * (((ang * 0.05) % 1 + 1) % 1); } }
