// Packed absorption column — Towler & Sinnott (2022) Example 17.9 (SO2 absorbed in water), pp. 707–711; method §17.14, pp. 699–707.
// Chart values K3, psi_h, phi_h, K4 from Figs 17.51–17.54 digitized from the vector paths of the book figures (digitizing script not published).
import CH from '../packed_charts.json';

const lg = Math.log10;
function iLog(c, x) {          // log–log interpolation on [[x],[y]], clamped; returns {v, out}
  const [X, Y] = c; if (x <= X[0]) return { v: Y[0], out: x < X[0] * 0.999 }; if (x >= X[X.length - 1]) return { v: Y[Y.length - 1], out: x > X[X.length - 1] * 1.001 };
  let i = 1; while (X[i] < x) i++; const t = (lg(x) - lg(X[i - 1])) / (lg(X[i]) - lg(X[i - 1]));
  return { v: 10 ** (lg(Y[i - 1]) + t * (lg(Y[i]) - lg(Y[i - 1]))), out: false };
}
function iLin(c, x) {          // linear interpolation, clamped (holds the end value); returns {v, out}
  const [X, Y] = c; if (x <= X[0]) return { v: Y[0], out: x < X[0] - 1e-9 }; if (x >= X[X.length - 1]) return { v: Y[Y.length - 1], out: x > X[X.length - 1] + 0.01 };
  let i = 1; while (X[i] < x) i++; return { v: Y[i - 1] + (x - X[i - 1]) / (X[i] - X[i - 1]) * (Y[i] - Y[i - 1]), out: false };
}

// Table 17.2 (p. 697): ceramic INTALOX saddles, size mm -> bulk density kg/m3, surface area a m2/m3, packing factor Fp 1/m
export const INTALOX = { 25: { rho: 673, a: 253, Fp: 300 }, 38: { rho: 625, a: 194, Fp: 170 }, 51: { rho: 609, a: 108, Fp: 130 } };

// Eq 17.77 (p. 700), plotted as Fig 17.49: straight lines, solute-free solvent
export function NOG(r, y1y2) { return Math.abs(1 - r) < 1e-9 ? y1y2 - 1 : Math.log((1 - r) * y1y2 + r) / (1 - r); }

// Fig 17.54: K4 at a design pressure drop. The printed curves are 4, 8, 21, 42, 83, 125 mm water/m;
// between curves the author interpolates log K4 linearly in log(dP) (author's choice; the book reads its 20 mm/m on the 21 curve).
const DP = [4, 8, 21, 42, 83, 125];
export function K4chart(FLV, dP) {
  const v = DP.map(d => iLog(CH.GPDC[String(d)], FLV));
  let i = 1; if (dP <= DP[0]) i = 1; else if (dP >= DP[5]) i = 5; else while (DP[i] < dP) i++;
  const t = (lg(dP) - lg(DP[i - 1])) / (lg(DP[i]) - lg(DP[i - 1]));
  return { v: 10 ** (lg(v[i - 1].v) + t * (lg(v[i].v) - lg(v[i - 1].v))), out: v[i].out || dP < 4 || dP > 125 };
}
export const K4flood = FLV => iLog(CH.GPDC.flood, FLV);
export const K3_SOLID = 77.4;                                              // Fig 17.51 is solid to about 77 % flooding, dashed beyond
export const K3chart = pct => { const r = iLin(CH.K3, pct); return { ...r, dashed: pct > K3_SOLID }; };   // Fig 17.51
export function psiChart(size, pct) {                                     // Fig 17.52, Berl saddles 12/25/38 mm
  const c = CH.psi_h[String(size)]; if (!c) return { v: NaN, out: true, none: true };
  return iLin(c, pct);                                                    // beyond the drawn end the curve's last value is held (flagged)
}
export function phiChart(size, Lw) {                                      // Fig 17.53, Berl saddles 12/25/38 mm
  const c = CH.phi_h[String(size)]; if (!c) return { v: NaN, out: true, none: true }; return iLog(c, Lw);
}

export const EX = {
  Gkgh: 5000, ySO2: 0.08, rec: 0.95, P: 760, Pbar: 1.013, T: 293, Mair: 29, MSO2: 64, Mw: 18,
  sol: { w: [0.05, 0.1, 0.15, 0.2, 0.3, 0.5, 0.7, 1.0, 1.5], p: [1.2, 3.2, 5.8, 8.5, 14.1, 26, 39, 59, 92] },   // Green & Southard (2018), quoted p. 708
  r: 0.8, dP: 20, size: 38,
  rhoL: 1000, muL: 1e-3, DL: 1.7e-9, sigmaL: 70e-3, sigmaC: 61e-3, muV: 0.018e-3, Dv: 1.45e-5, g: 9.81, R: 0.08314,
  Dround: 1.50, Zest: 8, dcorr: 2.3, f123: 1, K5: 5.23, Zbook: 11,
};

// Everything in Example 17.9 as computed from its data, with the charts read by the digitized curves
export function book(g = EX) {
  const y1 = g.ySO2 * g.P, y2 = y1 * (1 - g.rec), y1y2 = y1 / y2;                         // mmHg, p. 708
  const yv = 59 / g.P, xl = (1 / g.MSO2) / (1 / g.MSO2 + 99 / g.Mw), m = yv / xl;       // at 1.0 % w/w
  const x1 = r => r / m * g.ySO2 * g.rec;                                                  // Lm x1 = Gm (y1 - y2), p. 709
  const nog = NOG(g.r, y1y2);
  const G = g.Gkgh / 3600, Gm = G / g.Mair, Lm = m / g.r * Gm, L = Lm * g.Mw;              // kg/s, kmol/s
  const pk = INTALOX[g.size], rhoV = g.Mair / 22.4 * 273 / g.T;
  const FLV = L / G * Math.sqrt(rhoV / g.rhoL);
  const K4 = K4chart(FLV, g.dP), K4f = K4flood(FLV), flood = Math.sqrt(K4.v / K4f.v) * 100;   // Eq 17.81
  const Vw = Math.sqrt(K4.v * rhoV * (g.rhoL - rhoV) / (13.1 * pk.Fp * (g.muL / g.rhoL) ** 0.1));   // Eq 17.87
  const Areq = G / Vw, Dreq = Math.sqrt(4 / Math.PI * Areq), A = Math.PI / 4 * g.Dround ** 2;
  const ratio = g.Dround / (g.size * 1e-3), floodD = flood * Areq / A;
  // Cornell (Eqs 17.79, 17.80)
  const ScV = g.muV / (rhoV * g.Dv), ScL = g.muL / (g.rhoL * g.DL), Lw = L / A;
  const K3 = K3chart(floodD), psi = psiChart(g.size, floodD), phi = phiChart(g.size, Lw);
  const HLc = 0.305 * phi.v * ScL ** 0.5 * K3.v * (g.Zest / 3.05) ** 0.15;
  const HGc = 0.011 * psi.v * ScV ** 0.5 * g.dcorr * (g.Zest / 3.05) ** 0.33 / (Lw * g.f123) ** 0.5;
  const HOGc = HGc + g.r * HLc, Zc = nog * HOGc;
  // Onda (Eqs 17.82–17.86)
  const a = pk.a, dp = g.size * 1e-3;
  const awa = 1 - Math.exp(-1.45 * (g.sigmaC / g.sigmaL) ** 0.75 * (Lw / (a * g.muL)) ** 0.1 * (Lw ** 2 * a / (g.rhoL ** 2 * g.g)) ** -0.05 * (Lw ** 2 / (g.rhoL * g.sigmaL * a)) ** 0.2);
  const aw = awa * a;
  const kL = 0.0051 * (Lw / (aw * g.muL)) ** (2 / 3) * (g.muL / (g.rhoL * g.DL)) ** -0.5 * (a * dp) ** 0.4 / (g.rhoL / (g.muL * g.g)) ** (1 / 3);
  const VwA = G / A;
  const kG = g.K5 * (VwA / (a * g.muV)) ** 0.7 * ScV ** (1 / 3) * (a * dp) ** -2.0 * a * g.Dv / (g.R * g.T);
  const GmA = VwA / g.Mair, LmA = Lw / g.Mw, Ct = g.rhoL / g.Mw;
  const HGo = GmA / (kG * aw * g.Pbar), HLo = LmA / (kL * aw * Ct), HOGo = HGo + g.r * HLo;
  return { y1, y2, y1y2, yv, xl, m, x1_06: x1(0.6), x1_08: x1(0.8), nog, G, Gm, Lm, L, rhoV, FLV, K4, K4f, flood, Vw, Areq, Dreq, A, ratio, floodD,
    ScV, ScL, Lw, K3, psi, phi, HLc, HGc, HOGc, Zc, awa, aw, kL, VwA, kG, GmA, LmA, Ct, HGo, HLo, HOGo };
}

// The book's own arithmetic from its printed intermediates (shows where each FAIL comes from)
export function bookChain(g = EX) {
  const HLp = 0.305 * 0.1 * 588 ** 0.5 * 0.85 * (8 / 3.05) ** 0.15;                       // book readings phi 0.1, K3 0.85
  const HGp = 0.011 * 80 * 1.04 ** 0.5 * 2.3 * (8 / 3.05) ** 0.33 / 16.7 ** 0.5;            // book psi 80, (Sc)v 1.04
  const HOGp = 0.7 + 0.8 * 0.7, Zp = 8 * 1.3, HOGo = 0.39 + 0.8 * 0.49;
  const Lw = 17.6, a = 194;                                                                 // the Onda section prints L*w = 17.6
  const awa176 = 1 - Math.exp(-1.45 * (61 / 70) ** 0.75 * (Lw / (a * 1e-3)) ** 0.1 * (Lw ** 2 * a / (1000 ** 2 * 9.81)) ** -0.05 * (Lw ** 2 / (1000 * 70e-3 * a)) ** 0.2);
  const ScV = 0.018e-3 / (1.21 * 1.45e-5);
  return { HLp, HGp, HOGp, Zp, HOGo, awa176, ScV, flood60: 66 * 1.6 / 1.77 };
}

// Live panel: same method, user inputs; the drawn column is D 1.50 m with 2 beds of 5.5 m (author's arrangement)
// Live panel helper: bed height needed across water rates, for the chart
export function zCurve(p) { const out = { c: [], o: [] }; for (let r = 0.5; r <= 0.951; r += 0.025) { const h = hydraulics({ ...p, r }); out.o.push([r, h.d.nog * h.d.HOGo]); out.c.push([r, h.cornell && h.d.floodD < 100 ? h.d.nog * h.d.HOGc : null]); if (h.d.floodD >= 100) out.o[out.o.length - 1][1] = null; } return out; }
export function hydraulics(p) {
  const g = { ...EX, Gkgh: p.Gkgh ?? EX.Gkgh, r: p.r ?? EX.r, dP: p.dP ?? EX.dP, size: p.size ?? EX.size };
  const d = book(g), cornell = !(d.psi.none || d.phi.none);
  const HOG = cornell ? Math.max(d.HOGc, d.HOGo) : d.HOGo, Z = d.nog * HOG;
  return { g, d, cornell, HOG, Z, Ddrawn: EX.Dround, Zdrawn: EX.Zbook,
    ok: { flood: d.floodD < 100, dP: g.dP >= 15 && g.dP <= 50, D: d.Dreq <= EX.Dround, Z: Z <= EX.Zbook, wet: d.Lw >= 2.7 } };   // dP range p. 707; wetting 2.7 kg/m2s (Norman 1961) p. 717
}

// ---------- the column as drawn: what it does at given flows (author's rating with the equations of Ex 17.9) ----------
// Pressure drop from Fig 17.54 read backwards: K4 from the real gas flux, FLV from the real flows; between curves the same log interpolation as K4chart
export function dPreal(FLV, K4) {
  if (K4 >= K4flood(FLV).v) return { v: NaN, out: true, flood: true };
  if (K4 <= K4chart(FLV, 4).v) return { v: 4, out: true, low: true };
  if (K4 >= K4chart(FLV, 125).v) return { v: 125, out: true, high: true };
  let a = 4, b = 125; for (let i = 0; i < 60; i++) { const c = Math.sqrt(a * b); if (K4chart(FLV, c).v < K4) a = c; else b = c; } return { v: Math.sqrt(a * b), out: false };
}
export function onda(Lw, Vw, size = EX.size) {                            // Eqs 17.82–17.86 at local mass fluxes, kg/m2s
  const g = EX, { a } = INTALOX[size], dp = size * 1e-3, rhoV = g.Mair / 22.4 * 273 / g.T, ScV = g.muV / (rhoV * g.Dv);
  const awa = 1 - Math.exp(-1.45 * (g.sigmaC / g.sigmaL) ** 0.75 * (Lw / (a * g.muL)) ** 0.1 * (Lw ** 2 * a / (g.rhoL ** 2 * g.g)) ** -0.05 * (Lw ** 2 / (g.rhoL * g.sigmaL * a)) ** 0.2), aw = awa * a;
  const kL = 0.0051 * (Lw / (aw * g.muL)) ** (2 / 3) * (g.muL / (g.rhoL * g.DL)) ** -0.5 * (a * dp) ** 0.4 / (g.rhoL / (g.muL * g.g)) ** (1 / 3);
  const kG = g.K5 * (Vw / (a * g.muV)) ** 0.7 * ScV ** (1 / 3) * (a * dp) ** -2.0 * a * g.Dv / (g.R * g.T);
  return { awa, aw, HG: Vw / g.Mair / (kG * aw * g.Pbar), HL: Lw / g.Mw / (kL * aw * (g.rhoL / g.Mw)) };
}
// y1/y2 reached with N transfer units above a level (Eq 17.77 solved for y1/y2; solute-free water)
export const yRatio = (r, N) => Math.abs(1 - r) < 1e-9 ? 1 + N : (Math.exp((1 - r) * N) - r) / (1 - r);
// Gkgh gas, L water kg/s, size mm, Z m of packing, D m; margin: Onda's HOG times the ratio of the book's design HOG to its Onda HOG, 1.3/0.78
export const HFAC = 1.3 / 0.78;
export function rate({ Gkgh = EX.Gkgh, L = 29.5, size = EX.size, Z = EX.Zbook, D = EX.Dround } = {}) {
  const g = EX, A = Math.PI / 4 * D * D, G = Gkgh / 3600, Vw = G / A, Lw = L / A, m = book().m, rhoV = g.Mair / 22.4 * 273 / g.T;
  const r = m * (G / g.Mair) / (L / g.Mw), pk = INTALOX[size], FLV = L / G * Math.sqrt(rhoV / g.rhoL);
  const K4 = 13.1 * Vw ** 2 * pk.Fp * (g.muL / g.rhoL) ** 0.1 / (rhoV * (g.rhoL - rhoV)), K4f = K4flood(FLV), flood = Math.sqrt(K4 / K4f.v) * 100, dP = dPreal(FLV, K4);
  const o = onda(Lw, Vw, size), HOG = HFAC * (o.HG + r * o.HL), N = Z / HOG, q = yRatio(r, N), rec = 1 - 1 / q, x1 = r / m * g.ySO2 * rec;
  return { Gkgh, L, size, Z, D, A, G, Vw, Lw, m, r, FLV, K4, K4f, flood, dP, dPtot: dP.v * Z, HG: HFAC * o.HG, HL: HFAC * o.HL, HOG, N, ratio: q, rec, y2: g.ySO2 / q, x1, ug: Vw / rhoV, uL: Lw / g.rhoL, wet: Lw / g.rhoL,
    y: h => g.ySO2 * yRatio(r, (Z - h) / HOG) / q };                      // mole fraction of SO2 at height h above the bottom of the packing
}
// Uneven water: a part f of the cross-section gets the share s of the water, the gas is spread evenly, and the two zones do not mix inside a bed.
// mix false: the pattern goes through the whole height. mix true: a redistributor collects and mixes both streams halfway, and the lower bed is watered evenly.
export function uneven({ f = 1 / 3, s = 1 / 6, mix = false, ...p } = {}) {
  const c = rate(p), m = c.m, y1 = EX.ySO2, zone = [[f, s], [1 - f, 1 - s]].map(([a, w]) => { const Lw = c.Lw * w / a, r = c.r * a / w, o = onda(Lw, c.Vw, c.size); return { a, w, Lw, r, HOG: HFAC * (o.HG + r * o.HL) }; });
  const Zb = mix ? c.Z / 2 : c.Z, up = (yb, xt, z, Z) => { const q = yRatio(z.r, Z / z.HOG); return m * xt + (yb - m * xt) / q; };   // y at the top of a bed from y below and x above
  let ym = y1, xm = 0;                                                      // gas and water between the beds
  if (mix) for (let i = 0; i < 200; i++) { ym = up(y1, xm, { r: c.r, HOG: c.HOG }, Zb); xm = zone.reduce((t, z) => t + z.w * z.r / m * (ym - up(ym, 0, z, Zb)), 0); }
  const top = zone.map(z => up(ym, 0, z, Zb)), y2 = zone.reduce((t, z, i) => t + z.a * top[i], 0);
  const y = (h, i) => { const z = zone[i]; if (mix && h < Zb) { const yt = m * xm; return yt + (y1 - yt) * yRatio(c.r, (Zb - h) / c.HOG) / yRatio(c.r, Zb / c.HOG); } const H = mix ? h - Zb : h; return ym * yRatio(z.r, (Zb - H) / z.HOG) / yRatio(z.r, Zb / z.HOG); };
  return { ...c, zone, top, ym, xm, y2, rec: 1 - y2 / y1, ratio: y1 / y2, x1: c.r / m * (y1 - y2), Neff: NOG(c.r, y1 / y2), y, mix };
}
// Liquid head on an orifice distributor, Kister Eq 3.2: Q (gpm) = 5.46 K n d² h^½, d and h in inches; K 0.707 for punched holes
export const HOLE = { K: 0.707, d: 15 / 25.4 };                          // 15 mm holes: author’s choice
export const headOn = (L, n) => (L / EX.rhoL / 6.30902e-5 / (5.46 * HOLE.K * n * HOLE.d ** 2)) ** 2 * 0.0254;
export const G0 = 9.81, CS = 7850;
export const TMIN = D => D <= 1 ? 5 : D <= 2 ? 7 : D <= 2.5 ? 9 : D <= 3 ? 10 : 12;   // least practical wall, mm, Towler p. 450; corrosion allowance of 2 mm included
export const shellMass = (D, H, t) => 240 * (D + t / 1000) * H * t / G0;                // Eq 14.33 without its factor and head term, kg
export const costV304 = S => 17400 + 79 * S ** 0.85, costVcs = S => 11600 + 34 * S ** 0.85, PACKUSD = { ceramic: 2000, pall304: 8500, struct304: 7600 };   // Table 7.2, p. 254, Jan. 2010 US$, US$/m3 for packing

// Why each FAIL fails, and notes on passing points next to a book error (Book check tab and self-check)
export const EXPLAIN = {
  C4a: ['Eq 17.77 (and Fig 17.49) gives NOG 4.70 at mGm/Lm 0.5 and y1/y2 20; the table on p. 709 prints 3.7. The 0.7–1.0 entries agree with the equation within 2 %, so the 0.5 and 0.6 entries do not match it (apparently misread off the chart). The design value at 0.8 (C3) is not affected.', 'สมการ 17.77 (และกราฟ 17.49) ให้ NOG 4.70 ที่ mGm/Lm 0.5 และ y1/y2 20 ตารางหน้า 709 พิมพ์ 3.7 ค่าที่ 0.7–1.0 ตรงกับสมการภายใน 2 % ค่าที่ 0.5 และ 0.6 จึงไม่ตรงกับสมการ (ดูเหมือนอ่านกราฟผิด) ค่าออกแบบที่ 0.8 (C3) ไม่ได้รับผลกระทบ'],
  C4b: ['Same as C4a: the equation gives 5.38 at 0.6; the table prints 4.1.', 'เหมือน C4a: สมการให้ 5.38 ที่ 0.6 ตารางพิมพ์ 4.1'],
  C3: ['Passes at the edge of the 2 % chart tolerance: Eq 17.77 gives 7.84; the book reads 8 off Fig 17.49.', 'ผ่านที่ขอบเกณฑ์ 2 % ของการอ่านกราฟ: สมการ 17.77 ให้ 7.84 หนังสืออ่านกราฟ 17.49 ได้ 8'],
  C7: ['The book designs for 20 mm water/m but Fig 17.54 has no 20 curve; it reads 0.35 near the 21 curve. The digitized 21 curve gives 0.36 at FLV 0.74; interpolated to 20 mm/m (author\'s log interpolation) it gives the value shown.', 'หนังสือออกแบบที่ 20 mm น้ำ/m แต่กราฟ 17.54 ไม่มีเส้น 20 หนังสืออ่านได้ 0.35 ใกล้เส้น 21 เส้น 21 ที่ digitize ให้ 0.36 ที่ FLV 0.74 เมื่อประมาณไปที่ 20 mm/m (ผู้จัดทำประมาณแบบ log) ได้ค่าที่แสดง'],
  C14: ['Arithmetic in the book: 0.018×10⁻³/(1.21 × 1.45×10⁻⁵) = 1.026, printed 1.04. The panel uses the unrounded gas density 1.206 kg/m³ (29/22.4 × 273/293), which gives 1.029.', 'เลขคณิตในหนังสือ: 0.018×10⁻³/(1.21 × 1.45×10⁻⁵) = 1.026 แต่พิมพ์ 1.04 แผงคำนวณใช้ความหนาแน่นก๊าซที่ไม่ปัด 1.206 kg/m³ (29/22.4 × 273/293) จึงได้ 1.029'],
  C18: ['Fig 17.52 ends at 50 % flooding for 38 mm saddles (ψh = 80 there); the book reads 80 at 60 %, i.e. it holds the end value. The panel does the same and flags the reading as beyond the drawn curve.', 'กราฟ 17.52 ของ saddle 38 mm สิ้นสุดที่ 50 % flooding (ψh = 80 ตรงนั้น) หนังสืออ่าน 80 ที่ 60 % คือใช้ค่าปลายเส้นต่อ แผงคำนวณทำแบบเดียวกันและแจ้งว่าเกินเส้นที่วาดไว้'],
  C19: ['Fig 17.53 at L*w 16.7 kg/m²s on the 38 mm curve reads 0.094 on the digitized curve; the book reads 0.1 (one significant figure). The log scale makes this a 6 % difference.', 'กราฟ 17.53 ที่ L*w 16.7 kg/m²s บนเส้น 38 mm อ่านได้ 0.094 จากเส้นที่ digitize หนังสืออ่าน 0.1 (เลขนัยสำคัญตัวเดียว) แกน log ทำให้ต่างกัน 6 %'],
  C20: ['Passes: the digitized φh (C19, lower) and K3 (C17, higher) offset each other. With the book\'s own readings (φh 0.1, K3 0.85) Eq 17.80 gives 0.727 m (C20b), which the book prints as 0.7.', 'ผ่าน: φh ที่ digitize (C19 ต่ำกว่า) กับ K3 (C17 สูงกว่า) หักล้างกัน ถ้าใช้ค่าที่หนังสืออ่าน (φh 0.1, K3 0.85) สมการ 17.80 ให้ 0.727 m (C20b) ซึ่งหนังสือพิมพ์เป็น 0.7'],
  C20b: ['The book rounds 0.727 m to 0.7 m.', 'หนังสือปัด 0.727 m เป็น 0.7 m'],
  C21: ['Passes. Eq 17.79 with the book\'s ψh 80 and (Sc)v 1.04 gives 0.694 m (C21b); with (Sc)v 1.029 it gives the value shown. The book prints 0.7.', 'ผ่าน สมการ 17.79 ด้วย ψh 80 และ (Sc)v 1.04 ของหนังสือได้ 0.694 m (C21b) ถ้าใช้ (Sc)v 1.029 ได้ค่าที่แสดง หนังสือพิมพ์ 0.7'],
  C22: ['The book rounds twice: HL 0.727 → 0.7 and HG 0.694 → 0.7, then 0.7 + 0.8 × 0.7 = 1.26 → 1.3 m (C22b). Unrounded, the chain gives 1.24 m (1.28 m with the book\'s own chart readings and (Sc)v). The book\'s 1.3 m is conservative.', 'หนังสือปัดสองชั้น: HL 0.727 → 0.7 และ HG 0.694 → 0.7 แล้ว 0.7 + 0.8 × 0.7 = 1.26 → 1.3 m (C22b) ถ้าไม่ปัด สายคำนวณให้ 1.24 m (1.28 m ถ้าใช้ค่าที่หนังสืออ่านจากกราฟและ (Sc)v ของหนังสือ) ค่า 1.3 m ของหนังสือจึงเผื่อไว้'],
  C22b: ['0.7 + 0.8 × 0.7 = 1.26, printed 1.3.', '0.7 + 0.8 × 0.7 = 1.26 พิมพ์ 1.3'],
  C23: ['Carries C22 and C3: the book multiplies its rounded NOG 8 by its rounded HOG 1.3 m = 10.4 m (C23b); unrounded 7.84 × 1.24 = 9.7 m. The book then rounds the bed up to 11 m, which the 3D model draws.', 'ผลจาก C22 และ C3: หนังสือคูณ NOG 8 ที่ปัดแล้วกับ HOG 1.3 m ที่ปัดแล้วได้ 10.4 m (C23b) ถ้าไม่ปัดได้ 7.84 × 1.24 = 9.7 m จากนั้นหนังสือปัด bed ขึ้นเป็น 11 m ซึ่งโมเดล 3D วาดตามนั้น'],
  C24: ['Book inconsistency: the Onda section prints L*w = 17.6 kg/m²s; the column area 1.77 m² gives 29.5/1.77 = 16.7, which the book itself uses for Cornell and for Lm. With 17.6 Eq 17.82 gives 0.712 (C24b). The page also cites Table 17.3 for a = 194 m²/m³; the value is in Table 17.2.', 'ความไม่สอดคล้องในหนังสือ: ส่วน Onda พิมพ์ L*w = 17.6 kg/m²s แต่พื้นที่หอ 1.77 m² ให้ 29.5/1.77 = 16.7 ซึ่งหนังสือเองใช้ใน Cornell และใน Lm ถ้าใช้ 17.6 สมการ 17.82 ให้ 0.712 (C24b) หน้านี้ยังอ้าง Table 17.3 สำหรับ a = 194 m²/m³ แต่ค่านี้อยู่ใน Table 17.2'],
  C25: ['Uses L*w 16.7 (the book prints 17.6 here, see C24), which lowers aw and kL. With the book\'s 17.6 and aw 138, Eq 17.83 gives 2.54×10⁻⁴ m/s, printed 2.5×10⁻⁴.', 'ใช้ L*w 16.7 (หน้านี้หนังสือพิมพ์ 17.6 ดู C24) ซึ่งทำให้ aw และ kL ต่ำลง ถ้าใช้ 17.6 และ aw 138 ของหนังสือ สมการ 17.83 ให้ 2.54×10⁻⁴ m/s หนังสือพิมพ์ 2.5×10⁻⁴'],
  C27: ['Inside Eq 17.84 the book writes the Schmidt group with ρv 1.21 (= 1.026) and uses its rounded V*w 0.79; with those the equation gives 4.99×10⁻⁴, printed 5.0×10⁻⁴. The unrounded V*w 0.785 and ρv 1.206 give the value shown.', 'ในสมการ 17.84 หนังสือเขียนกลุ่ม Schmidt ด้วย ρv 1.21 (= 1.026) และใช้ V*w 0.79 ที่ปัดแล้ว ซึ่งให้ 4.99×10⁻⁴ แล้วพิมพ์ 5.0×10⁻⁴ ถ้าใช้ V*w 0.785 และ ρv 1.206 ที่ไม่ปัดได้ค่าที่แสดง'],
  C28: ['Carries kG (C27) and aw (C26). From the book\'s printed Gm 0.027, kG 5.0×10⁻⁴ and aw 138, Eq 17.85 gives 0.386 m, printed 0.39.', 'ผลจาก kG (C27) และ aw (C26) ถ้าใช้ Gm 0.027, kG 5.0×10⁻⁴ และ aw 138 ที่หนังสือพิมพ์ สมการ 17.85 ให้ 0.386 m หนังสือพิมพ์ 0.39'],
  C29: ['Carries kL (C25) and aw (C26), both from L*w 16.7. From the book\'s printed Lm 0.93, kL 2.5×10⁻⁴, aw 138 and Ct 55.6, Eq 17.86 gives 0.485 m, printed 0.49.', 'ผลจาก kL (C25) และ aw (C26) ซึ่งมาจาก L*w 16.7 ถ้าใช้ Lm 0.93, kL 2.5×10⁻⁴, aw 138 และ Ct 55.6 ที่หนังสือพิมพ์ สมการ 17.86 ให้ 0.485 m หนังสือพิมพ์ 0.49'],
  C26: ['Carries C24 (L*w 16.7 instead of 17.6); with 17.6 the book\'s 138 m²/m³ is reproduced (0.712 × 194).', 'ผลจาก C24 (L*w 16.7 แทน 17.6) ถ้าใช้ 17.6 จะได้ 138 m²/m³ ตามหนังสือ (0.712 × 194)'],
  C30: ['The book adds its rounded HG 0.39 and HL 0.49: 0.39 + 0.8 × 0.49 = 0.782 m (C30b). Computed without rounding, and with L*w 16.7, the chain gives the value shown.', 'หนังสือรวม HG 0.39 กับ HL 0.49 ที่ปัดแล้ว: 0.39 + 0.8 × 0.49 = 0.782 m (C30b) ถ้าคิดโดยไม่ปัดและใช้ L*w 16.7 ได้ค่าที่แสดง'],
};

// Book anchors (Ex 17.9). tol 0.005 formula, 0.02 chart reading (plan §7)
export function testPoints() {
  const d = book(), c = bookChain(), y = d.y1y2;
  const P = [
    ['C1', 'Ex 17.9 equilibrium slope m', 'Ex 17.9 ความชันเส้นสมดุล m', d.m, 27.4, '–', 0.005],
    ['C2a', 'Ex 17.9 outlet liquid x₁ at mGm/Lm 0.6', 'Ex 17.9 x₁ ขาออก ที่ mGm/Lm 0.6', d.x1_06 * 1e3, 1.66, '×10⁻³', 0.005],
    ['C2b', 'Ex 17.9 outlet liquid x₁ at mGm/Lm 0.8', 'Ex 17.9 x₁ ขาออก ที่ mGm/Lm 0.8', d.x1_08 * 1e3, 2.22, '×10⁻³', 0.005],
    ['C3', 'Ex 17.9 NOG at mGm/Lm 0.8 (Fig 17.49 = Eq 17.77)', 'Ex 17.9 NOG ที่ mGm/Lm 0.8 (กราฟ 17.49 = สมการ 17.77)', d.nog, 8, '–', 0.02],
    ['C4a', 'Ex 17.9 NOG table, mGm/Lm 0.5', 'Ex 17.9 ตาราง NOG, mGm/Lm 0.5', NOG(0.5, y), 3.7, '–', 0.02],
    ['C4b', 'Ex 17.9 NOG table, mGm/Lm 0.6', 'Ex 17.9 ตาราง NOG, mGm/Lm 0.6', NOG(0.6, y), 4.1, '–', 0.02],
    ['C4c', 'Ex 17.9 NOG table, mGm/Lm 0.7', 'Ex 17.9 ตาราง NOG, mGm/Lm 0.7', NOG(0.7, y), 6.3, '–', 0.02],
    ['C4d', 'Ex 17.9 NOG table, mGm/Lm 0.9', 'Ex 17.9 ตาราง NOG, mGm/Lm 0.9', NOG(0.9, y), 10.8, '–', 0.02],
    ['C4e', 'Ex 17.9 NOG table, mGm/Lm 1.0', 'Ex 17.9 ตาราง NOG, mGm/Lm 1.0', NOG(1.0, y), 19.0, '–', 0.02],
    ['C5', 'Ex 17.9 liquid flow rate', 'Ex 17.9 อัตราไหลของเหลว', d.L, 29.5, 'kg/s', 0.005],
    ['C6', 'Ex 17.9 flow factor FLV', 'Ex 17.9 FLV', d.FLV, 0.74, '–', 0.005],
    ['C7', 'Ex 17.9 K4 at 20 mm water/m (Fig 17.54)', 'Ex 17.9 K4 ที่ 20 mm น้ำ/m (กราฟ 17.54)', d.K4.v, 0.35, '–', 0.02],
    ['C8', 'Ex 17.9 K4 at flooding (Fig 17.54)', 'Ex 17.9 K4 ที่ flooding (กราฟ 17.54)', d.K4f.v, 0.8, '–', 0.02],
    ['C9', 'Ex 17.9 percentage flooding at design ΔP', 'Ex 17.9 % flooding ที่ ΔP ออกแบบ', d.flood, 66, '%', 0.02],
    ['C10', 'Ex 17.9 gas mass flux V*w (Eq 17.87)', 'Ex 17.9 ฟลักซ์ก๊าซ V*w (สมการ 17.87)', d.Vw, 0.87, 'kg/m²s', 0.02],
    ['C11', 'Ex 17.9 column diameter required', 'Ex 17.9 เส้นผ่านศูนย์กลางที่ต้องการ', d.Dreq, 1.43, 'm', 0.02],
    ['C12', 'Ex 17.9 column area at D 1.50 m', 'Ex 17.9 พื้นที่หอที่ D 1.50 m', d.A, 1.77, 'm²', 0.005],
    ['C13', 'Ex 17.9 percentage flooding at D 1.50 m', 'Ex 17.9 % flooding ที่ D 1.50 m', d.floodD, 60, '%', 0.02],
    ['C14', 'Ex 17.9 gas Schmidt number (Sc)v', 'Ex 17.9 (Sc)v', d.ScV, 1.04, '–', 0.005],
    ['C15', 'Ex 17.9 liquid Schmidt number (Sc)L', 'Ex 17.9 (Sc)L', d.ScL, 588, '–', 0.005],
    ['C16', 'Ex 17.9 liquid mass flux L*w', 'Ex 17.9 ฟลักซ์ของเหลว L*w', d.Lw, 16.7, 'kg/m²s', 0.005],
    ['C17', 'Ex 17.9 K3 at 60 % flooding (Fig 17.51)', 'Ex 17.9 K3 ที่ 60 % flooding (กราฟ 17.51)', d.K3.v, 0.85, '–', 0.02],
    ['C18', 'Ex 17.9 ψh at 60 % flooding (Fig 17.52)', 'Ex 17.9 ψh ที่ 60 % flooding (กราฟ 17.52)', d.psi.v, 80, '–', 0.02],
    ['C19', 'Ex 17.9 φh at L*w 16.7 (Fig 17.53)', 'Ex 17.9 φh ที่ L*w 16.7 (กราฟ 17.53)', d.phi.v, 0.1, '–', 0.02],
    ['C20', 'Ex 17.9 Cornell HL (Eq 17.80)', 'Ex 17.9 HL ของ Cornell (สมการ 17.80)', d.HLc, 0.7, 'm', 0.02],
    ['C21', 'Ex 17.9 Cornell HG (Eq 17.79)', 'Ex 17.9 HG ของ Cornell (สมการ 17.79)', d.HGc, 0.7, 'm', 0.02],
    ['C22', 'Ex 17.9 Cornell HOG (Eq 17.73)', 'Ex 17.9 HOG ของ Cornell (สมการ 17.73)', d.HOGc, 1.3, 'm', 0.02],
    ['C23', 'Ex 17.9 bed height Z = NOG × HOG', 'Ex 17.9 ความสูง bed Z = NOG × HOG', d.Zc, 10.4, 'm', 0.02],
    ['C24', 'Ex 17.9 Onda aw/a (Eq 17.82)', 'Ex 17.9 aw/a ของ Onda (สมการ 17.82)', d.awa, 0.71, '–', 0.005],
    ['C25', 'Ex 17.9 Onda kL (Eq 17.83)', 'Ex 17.9 kL ของ Onda (สมการ 17.83)', d.kL * 1e4, 2.5, '×10⁻⁴ m/s', 0.005],
    ['C26', 'Ex 17.9 effective area aw', 'Ex 17.9 พื้นที่ประสิทธิผล aw', d.aw, 138, 'm²/m³', 0.005],
    ['C27', 'Ex 17.9 Onda kG (Eq 17.84)', 'Ex 17.9 kG ของ Onda (สมการ 17.84)', d.kG * 1e4, 5.0, '×10⁻⁴ kmol/m²s bar', 0.005],
    ['C28', 'Ex 17.9 Onda HG (Eq 17.85)', 'Ex 17.9 HG ของ Onda (สมการ 17.85)', d.HGo, 0.39, 'm', 0.005],
    ['C29', 'Ex 17.9 Onda HL (Eq 17.86)', 'Ex 17.9 HL ของ Onda (สมการ 17.86)', d.HLo, 0.49, 'm', 0.005],
    ['C30', 'Ex 17.9 Onda HOG', 'Ex 17.9 HOG ของ Onda', d.HOGo, 0.78, 'm', 0.005],
  ];
  P.push(
    ['C20b', 'Ex 17.9 Cornell HL with the book\'s readings φh 0.1, K3 0.85', 'Ex 17.9 HL ของ Cornell ด้วยค่าที่หนังสืออ่าน φh 0.1, K3 0.85', c.HLp, 0.7, 'm', 0.02],
    ['C21b', 'Ex 17.9 Cornell HG with the book\'s ψh 80, (Sc)v 1.04', 'Ex 17.9 HG ของ Cornell ด้วย ψh 80, (Sc)v 1.04 ของหนังสือ', c.HGp, 0.7, 'm', 0.02],
    ['C22b', 'Ex 17.9 Cornell HOG from the book\'s 0.7 + 0.8 × 0.7', 'Ex 17.9 HOG ของ Cornell จาก 0.7 + 0.8 × 0.7 ของหนังสือ', c.HOGp, 1.3, 'm', 0.02],
    ['C23b', 'Ex 17.9 Z from the book\'s 8 × 1.3', 'Ex 17.9 Z จาก 8 × 1.3 ของหนังสือ', c.Zp, 10.4, 'm', 0.005],
    ['C24b', 'Ex 17.9 Onda aw/a with the printed L*w 17.6', 'Ex 17.9 aw/a ของ Onda ด้วย L*w 17.6 ที่พิมพ์', c.awa176, 0.71, '–', 0.005],
    ['C30b', 'Ex 17.9 Onda HOG from the book\'s 0.39 + 0.8 × 0.49', 'Ex 17.9 HOG ของ Onda จาก 0.39 + 0.8 × 0.49 ของหนังสือ', c.HOGo, 0.78, 'm', 0.005],
  );
  return P.map(([id, what, whatTh, value, bookV, unit, tol]) => ({ id, what, whatTh, value, book: bookV, unit, tol, dev: (value - bookV) / bookV, pass: Math.abs((value - bookV) / bookV) <= tol }));
}
