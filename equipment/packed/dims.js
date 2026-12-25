// Shared by the spec files of the packed column: text helpers, source prefixes, dimensions (m, y up, column axis x = z = 0, ground y = 0), materials, geometry helpers and the state of the 3D scene.
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';
import { T, thr, TW, KI, OS, R_, by, VIS, nm, hide, headY, radial, pipeX, tubeX } from '../vsep/dims.js';
import { lever } from '../hsep/dims.js';
export { T, thr, TW, KI, OS, R_, by, VIS, nm, hide, headY, radial, pipeX, tubeX, lever, mat, cylY, ringY, at, group, mergeGeometries };
export const MC = 'McCabe et al. (1993), ', BN = 'BP Hazards of Nitrogen (2002), ', ES = 'Economics Studio, ';

export const E = M.EX, D = E.Dround, R = D / 2, WALL = M.TMIN(D) / 1000, RO = R + WALL, HD = R / 2;            // 7 mm wall: least practical for 1 to 2 m (Towler p. 450); 2:1 heads
export const BED = E.Zbook / 2, TL0 = 1.60, SUMP = 2.10, RG = 0.15, RW = 0.10, RS = 0.075;                     // two beds of 5.5 m; bores of the gas, water and solution nozzles 0.30, 0.20 and 0.15 m
export const GIN = 2.60, SL = 3.30, BL0 = SL, BL1 = BL0 + BED;                                                 // bottom of the gas nozzle ≥ 12 in above the level, its top ≥ 12 in + half a nozzle diameter below the support (Kister pp. 84–87)
export const RISH = 0.22, GAPU = 0.09, RD = BL1 + 0.72, SU = RD + RISH + GAPU, BU0 = SU, BU1 = BU0 + BED;       // riser tops no more than 4 in below the support above (Kister p. 75)
export const DS = BU1 + 0.30, FEED = DS + 0.62, YEND = DS + 0.28, TL1 = 17.40;                                  // distributor 6 to 12 in above the packing (Kister p. 65); feed pipe ends 2 to 8 in above the rim of the pan (p. 69)
export const RMH = 0.25, RHH = 0.10, YM = [GIN + 0.02, BL1 + 0.37, 17.02], AZM = [1, -1, -1], YH = [BL0 + 0.26, BU0 + 0.26], MHO = 0.24, HHO = 0.16;   // manholes (bottom on +x, the others on −x) and handholes, the lower on +x and the upper on −x
export const AZH = [1, -1];
export const YTOP = TL1 + HD + 0.55, YSOL = 0.75, XR = 2.15, ZP = -1.15, YUT = 1.86, XBLO = -3.6;               // pipe levels, water riser, pump, utility connection, blower
export const XB = { gi: 0.36, go: TL1 + HD + 0.30, wi: 0.34, so: 0.30 }, XV = { gi: R + 1.05, go: 1.05, wi: R + 0.95, so: R + 0.85 }, XBL = { gi: R + 0.68, go: 0.55, wi: R + 0.62, so: R + 0.52 };
export const RINGW = Math.round((D / 0.3048 / 4 + 0.5) * 25.4) / 1000;                                          // width of the support ring, in = D(ft)/4 + 0.5 (Kister p. 220)
// ---------- decks: 0.15 m risers on a hexagonal layout, 15 mm holes on a square grid between them ----------
export const RRIS = 0.075, RISERS = []; for (const [q, n] of [[0.31, 6], [0.58, 12]]) for (let i = 0; i < n; i++) RISERS.push([q * Math.cos((i + (n === 12 ? 0.5 : 0)) * 2 * Math.PI / n), q * Math.sin((i + (n === 12 ? 0.5 : 0)) * 2 * Math.PI / n)]);
export const HOLES = []; { const p = 0.0825; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = (i + 0.5) * p, z = (j + 0.5) * p; if (Math.hypot(x, z) < R - 0.045 && !RISERS.some(([a, b]) => Math.hypot(x - a, z - b) < RRIS + 0.015)) HOLES.push([x, z]); } }
export const AREA = M.G0 && Math.PI * R * R, FT2 = AREA / 0.09290304, DRIP = HOLES.length / FT2, RISA = RISERS.length * Math.PI * RRIS ** 2 / AREA, HEAD0 = M.headOn(M.rate().L, HOLES.length);
export const BEDKG = M.INTALOX[E.size].rho * AREA * BED, HOLDKG = 0.25 * BEDKG, POR = 0.76, WATERKG = 1000 * (AREA * (BU1 + 1.22 - TL0) + Math.PI * R * R * HD * 2 / 3 - (1 - POR) * AREA * BED);   // hold-up 25 % (Towler p. 717); porosity McCabe Table 22.1; water for wet loading with only the lower bed in place
export const DRAWN = {};
let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), ring: mat(T3, 0x6b7785, 0.5, 0.45), sup: mat(T3, 0x9aa6b3, 0.7, 0.38), dist: mat(T3, 0x7aa0c4, 0.6, 0.4), hd: mat(T3, 0x5b6470, 0.6, 0.45), saddle: mat(T3, 0xece3d0, 0, 0.7),
    pipe: mat(T3, 0x9ca3af, 0.6, 0.45), valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5), grid: mat(T3, 0x5b6470, 0.6, 0.45), blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9), white: mat(T3, 0xf8fafc, 0, 0.6),
    motor: mat(T3, 0x3f7d58, 0.3, 0.5), inst: mat(T3, 0x2f5d8a, 0.4, 0.5), hose: mat(T3, 0x15803d, 0.05, 0.7), duct: mat(T3, 0xeab308, 0.05, 0.8), drum: mat(T3, 0x1f6feb, 0.3, 0.5), glass: mat(T3, 0xa5d8ff, 0.1, 0.1, { transparent: true, opacity: 0.45, depthWrite: false }), dirt: mat(T3, 0x7a5a36, 0.1, 0.95),
    inWater: mat(T3, 0x1d4ed8, 0, 0.3), water: liq(0x1d4ed8, 0.5), foam: liq(0xe2e8f0, 0.7), fill: liq(0x3b82f6, 0.32),
  };
  return MAT;
}
// speckled picture of the packing at its real size: one tile is 0.5 m wide
export function bedMap(T3, w, h) {
  if (typeof document === 'undefined') return null;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#6f624c'; g.fillRect(0, 0, N, N); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, q = N / 0.5 * 0.038;
  for (let i = 0; i < 900; i++) { const x = rnd() * N, y = rnd() * N, a = rnd() * 6.28, l = q * (0.34 + 0.16 * rnd()); g.strokeStyle = ['#efe6d4', '#e2d6bf', '#cdbfa4', '#b3a487'][i % 4]; g.lineWidth = q * 0.22; for (const [dx, dy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) { if (x + dx < -q || x + dx > N + q || y + dy < -q || y + dy > N + q) continue; g.beginPath(); g.arc(x + dx, y + dy, l, a, a + 2.6); g.stroke(); } }
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(w / 0.5, h / 0.5); t.colorSpace = T3.SRGBColorSpace ?? t.colorSpace; t.anisotropy = 4; return t;
}
export const LIVE = { t: 0, step: -1, fault: null, perf: null, stem: {}, lev: {}, pool: [], mh: [], S: null };
void [thr];
