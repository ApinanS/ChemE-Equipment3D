// Shared geometry/material helpers for equipment specs (axis = +x unless noted). Units: metres.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { mergeGeometries };

export function mat(T3, c, metal, rough, extra = {}) { return new T3.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, ...extra }); }
// profile [[x, r], ...] revolved about the x axis
export function lathe(T3, prof, seg = 64) { const g = new T3.LatheGeometry(prof.map(([x, r]) => new T3.Vector2(r, x)), seg); g.rotateZ(-Math.PI / 2); return g; }
export function cylX(T3, r, x0, x1, seg = 48, open = false) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg, 1, open); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
export function cylY(T3, r, y0, y1, seg = 32, open = false) { const g = new T3.CylinderGeometry(r, r, y1 - y0, seg, 1, open); g.translate(0, (y0 + y1) / 2, 0); return g; }
export function ringX(T3, ri, ro, x0, x1, seg = 64) { return lathe(T3, [[x0, ri], [x0, ro], [x1, ro], [x1, ri], [x0, ri]], seg); }
export function ringY(T3, ri, ro, y0, y1, seg = 48) { const g = ringX(T3, ri, ro, y0, y1, seg); g.rotateZ(Math.PI / 2); return g; }
export function at(T3, g, m, p = [0, 0, 0]) { const o = new T3.Mesh(g, m); o.position.set(...p); return o; }
export function group(T3, ...objs) { const g = new T3.Group(); objs.flat().forEach(o => o && g.add(o)); return g; }
export function box(T3, sx, sy, sz, m, p) { const r = Math.min(0.006, sx / 4, sy / 4, sz / 4); return at(T3, new RoundedBoxGeometry(sx, sy, sz, 2, r), m, p); }
// bolt heads on a circle about the x axis, merged to one mesh
export function boltsX(T3, x0, x1, r, n, m, rb, cy = 0, cz = 0, phase = 0) {
  const gs = [];
  for (let i = 0; i < n; i++) { const a = phase + (i + 0.5) / n * Math.PI * 2; const c = new T3.CylinderGeometry(rb, rb, x1 - x0, 6); c.rotateZ(-Math.PI / 2); c.translate((x0 + x1) / 2, cy + r * Math.cos(a), cz + r * Math.sin(a)); gs.push(c); }
  return new T3.Mesh(mergeGeometries(gs), m);
}
// dished (torispherical-looking) head on the x axis: open side at x0, crown at x0 + dir*depth
export function dishX(T3, r, x0, depth, dir, t, seg = 64) {
  const out = [], inn = [], n = 18;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; out.push([x0 + dir * depth * Math.sin(a), r * Math.cos(a) + 1e-4]); inn.push([x0 + dir * (depth - t) * Math.sin(a), (r - t) * Math.cos(a) + 1e-4]); }
  return lathe(T3, [...out, ...inn.reverse(), out[0]], seg);
}
