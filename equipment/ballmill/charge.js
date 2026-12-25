// The ball charge of the ball mill, drawn at its real level. Balls lie on the skin of the charge; the core behind them has the colour of the rock that fills the voids.
// Shoulder of the charge: a ball leaves the wall where cos(alpha) = 4 pi^2 n^2 (R - r)/g, McCabe et al. (1993) Eq. 29.17, p. 982, that is cos(alpha) = (n/nc)^2 for the outermost layer.
// The straight surface between shoulder and toe, the largest slope of 50 degrees, the number of balls in flight and the speed at which balls roll down the surface are the author's.
import { RL, L, YAX, BALL } from './geom.js';

export const R1 = RL - 0.0625, XE = L / 2 - 0.07, SLOPE_MAX = 50 * Math.PI / 180, SHEET = 2 * Math.PI * R1 + 2 * RL + 0.2;
export const halfAngle = f => { let a = 0, b = Math.PI; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if ((m - Math.sin(m) * Math.cos(m)) / Math.PI < f) a = m; else b = m; } return (a + b) / 2; };   // half angle of the filled segment, seen from the axis
export const leave = s => s >= 1 ? 0 : Math.acos(s * s);                               // angle from the top at which the outermost ball leaves the wall
export function shape(fill, speed, run) {                                             // fill as a fraction, speed as a fraction of the critical
  const ring = run && speed >= 1, Rb = ring ? RL - 0.125 : RL;
  const f = ring ? Math.max(0.02, (fill * RL * RL - (RL * RL - Rb * Rb)) / (Rb * Rb)) : fill;   // the wall layer rides round, the rest stays behind
  const th = halfAngle(f), slope = !run ? 0 : ring ? SLOPE_MAX : Math.min(SLOPE_MAX, Math.max(0, Math.PI - th - leave(speed)));
  return { ring, Rb, th, slope, chord: 2 * (Rb - 0.0625) * Math.sin(th), h: Rb * Math.cos(th) };   // h: distance of the surface below the axis (negative above it)
}
const rng = s => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
let SHEETPTS = null;
function sheet() {                                                                     // balls laid out without overlap on a flat strip: s along the skin, x along the mill
  if (SHEETPTS) return SHEETPTS;
  const rnd = rng(7), cell = 0.13, nx = Math.ceil(2 * XE / cell), ns = Math.ceil(SHEET / cell), grid = Array.from({ length: nx * ns }, () => []), out = [];
  BALL.forEach((d, k) => { const tries = [2600, 5200, 7000, 16000, 16000][k];
    for (let i = 0; i < tries; i++) { const s = rnd() * SHEET, x = (rnd() * 2 - 1) * (XE - d / 2), ci = Math.floor((x + XE) / cell), cj = Math.floor(s / cell); let ok = true;
      for (let a = ci - 1; a <= ci + 1 && ok; a++) for (let b = cj - 1; b <= cj + 1 && ok; b++) if (a >= 0 && a < nx && b >= 0 && b < ns) for (const q of grid[a * ns + b]) if ((q.s - s) ** 2 + (q.x - x) ** 2 < ((q.d + d) / 2) ** 2 * 0.96) { ok = false; break; }
      if (ok) { const q = { s, x, d }; grid[Math.min(nx - 1, Math.max(0, ci)) * ns + cj].push(q); out.push(q); } } });
  return SHEETPTS = out;
}
export function makeCharge(T3, ballMat, rockMat) {
  const pts = sheet(), big = pts.filter(p => p.d >= 0.075), small = pts.filter(p => p.d < 0.075), NF = 130, rnd = rng(23);
  const inst = (n, detail) => { const g = new T3.IcosahedronGeometry(detail ? 0.5 : 0.53, detail), m = new T3.InstancedMesh(g, ballMat, n); m.frustumCulled = false; m.name = detail ? 'large' : 'small'; if (!detail) m.userData.noShadow = true; return m; };
  const A = inst(big.length + NF, 1), B = inst(small.length, 0), fly = Array.from({ length: NF }, () => ({ x: (rnd() * 2 - 1) * (XE - 0.07), r: 0.90 + 0.10 * rnd(), u: rnd(), d: BALL[Math.floor(rnd() * 3)] }));
  const core = new T3.Mesh(new T3.BufferGeometry(), rockMat); core.name = 'bed';
  const g = new T3.Group(); g.add(core, A, B);
  const M4 = new T3.Matrix4(); let key = '', sh = null;
  const put = (m, i, x, y, z, d) => { M4.makeScale(d, d, d); M4.setPosition(x, YAX + y, z); m.setMatrixAt(i, M4); };
  function coreGeo() {                                                                 // the segment of the drum behind the balls, turned by the slope of the surface
    const Rc = sh.Rb - 0.045, th = sh.th, n = 40, h = sh.h + 0.045, w = Math.sqrt(Math.max(0.0001, Rc * Rc - h * h)), t = Math.atan2(w, h), prof = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI - t + 2 * t * i / n + 0; prof.push([Rc * Math.sin(a), Rc * Math.cos(a)]); }   // from the +z end round the bottom to the −z end
    const c = Math.cos(sh.slope), s = Math.sin(sh.slope), q = prof.map(([z, y]) => [z * c + y * s, y * c - z * s]), pos = [], tri = (a, b, d) => pos.push(...a, ...b, ...d), X = XE + 0.05;   // rising side, −z, goes up
    for (let i = 0; i <= n; i++) { const a = q[i], b = q[(i + 1) % (n + 1)], P = (x, v) => [x, YAX + v[1], v[0]];
      tri(P(-X, a), P(X, a), P(X, b)); tri(P(-X, a), P(X, b), P(-X, b)); if (i > 0 && i < n) { tri(P(X, q[0]), P(X, q[i + 1]), P(X, q[i])); tri(P(-X, q[0]), P(-X, q[i]), P(-X, q[i + 1])); } }
    const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); G.computeVertexNormals(); core.geometry.dispose(); core.geometry = G;
  }
  // s along the skin: up the wall from the toe (+z side, low) round the bottom to the shoulder (−z side), then down the surface back to the toe
  g.userData.set = (fill, speed, run, phase) => {
    const k = [fill.toFixed(4), speed.toFixed(4), run].join(); if (k !== key) { key = k; sh = shape(fill, speed, run); coreGeo(); }
    const { ring, Rb, th, slope, chord, h } = sh, arc = 2 * th * Rb, loop = arc + chord, c = Math.cos(slope), sn = Math.sin(slope), wall = 2 * Math.PI * RL, adv = phase * RL, a0 = Math.PI - th + slope;   // a0: angle of the toe from the top, towards +z
    const place = (list, m) => { let i = 0; for (const p of list) {
      if (ring) { if (p.s < wall) { const a = p.s / RL + phase, r = RL - p.d / 2; put(m, i++, p.x, r * Math.cos(a), r * Math.sin(a), p.d); continue; } if (p.s >= wall + chord) continue; surf(m, i++, p, (p.s - wall + adv) % chord); continue; }
      if (p.s >= loop) continue; const s = (p.s + adv) % loop;
      if (s < arc) { const a = a0 + s / Rb, r = Rb - p.d / 2; put(m, i++, p.x, r * Math.cos(a), r * Math.sin(a), p.d); } else surf(m, i++, p, s - arc); } return i; };
    const surf = (m, i, p, s) => { const z = -chord / 2 + s, y = -h - p.d / 2 + 0.012; put(m, i, p.x, y * c - z * sn, z * c + y * sn, p.d); };   // rolling down, from −z to +z
    let n = place(big, A);
    if (run && !ring) for (const f of fly) {                                           // balls thrown off the shoulder: free flight from the point where Eq. 29.17 lets each layer go
      const r = f.r * (RL - f.d / 2), cosA = speed * speed * f.r, sinA = Math.sqrt(1 - cosA * cosA), T = Math.PI, t = (f.u * T + phase) % T;
      const z = r * (-sinA + cosA * t), y = r * (cosA + sinA * t - t * t / (2 * cosA)), up = y * c + z * sn;   // height above the surface line
      if (up < -h + f.d / 2 || z * z + y * y > (RL - f.d / 2) ** 2 * 1.0001) continue; put(A, n++, f.x, y, z, f.d); }
    A.count = n; B.count = place(small, B); A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
    g.userData.drawn = A.count + B.count; g.userData.shape = sh;
  };
  g.userData.set(0.5, 0.7, false, 0);
  return g;
}
