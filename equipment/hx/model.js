// Shell & tube HX (TEMA AES, 1 shell pass / 4 tube passes) — Towler & Sinnott (2022) Example 19.3, pp. 864–870
// All chart values (jh, jf) come from Figs 19.23, 19.24, 19.29, 19.30 digitized from the vector paths of the book figures (digitizing script not published).
import CH from '../hx_charts.json';

const lg = Math.log10;
function interpLog(curve, x) {             // log–log interpolation on a digitized curve [[x...],[y...]]
  const [X, Y] = curve; const lx = lg(x);
  if (x <= X[0]) return { v: Y[0], out: x < X[0] }; if (x >= X[X.length - 1]) return { v: Y[Y.length - 1], out: x > X[X.length - 1] };
  let i = 1; while (X[i] < x) i++;
  const t = (lx - lg(X[i - 1])) / (lg(X[i]) - lg(X[i - 1]));
  return { v: 10 ** (lg(Y[i - 1]) + t * (lg(Y[i]) - lg(Y[i - 1]))), out: false };
}
const LDS = [24, 48, 120, 240, 500];
// Fig 19.23: tube-side jh at given Re and L/di (log interpolation between the printed L/D curves)
export function tubeJh(Re, LD) {
  const ld = Math.min(Math.max(LD, 24), 500); let k = 0; while (k < LDS.length - 2 && LDS[k + 1] < ld) k++;
  const a = interpLog(CH.tube_jh[String(LDS[k])], Re), b = interpLog(CH.tube_jh[String(LDS[k + 1])], Re);
  const w = (Math.log(ld) - Math.log(LDS[k])) / (Math.log(LDS[k + 1]) - Math.log(LDS[k]));
  return { v: a.v ** (1 - w) * b.v ** w, out: a.out || b.out || LD < 24 || LD > 500 };
}
export const tubeJf = Re => interpLog(CH.tube_jf, Re);                    // Fig 19.24
// Re at which the dashed transition curve of Fig 19.23 joins the turbulent line, for the given L/D (log interpolation)
export function transEnd(LD) {
  const ld = Math.min(Math.max(LD, 24), 500); let k = 0; while (k < LDS.length - 2 && LDS[k + 1] < ld) k++;
  const a = CH.tube_trans_end[String(LDS[k])], b = CH.tube_trans_end[String(LDS[k + 1])];
  const w = (Math.log(ld) - Math.log(LDS[k])) / (Math.log(LDS[k + 1]) - Math.log(LDS[k])); return a ** (1 - w) * b ** w;
}
const CUTS = [15, 25, 35, 45];
function byCut(set, Re, cut) {                                             // Figs 19.29 / 19.30, interpolate between baffle cuts
  const c = Math.min(Math.max(cut, 15), 45); let k = 0; while (k < 2 && CUTS[k + 1] < c) k++;
  const a = interpLog(CH[set][String(CUTS[k])], Re), b = interpLog(CH[set][String(CUTS[k + 1])], Re);
  const w = (c - CUTS[k]) / 10; return { v: a.v ** (1 - w) * b.v ** w, out: a.out || b.out };
}
export const shellJh = (Re, cut) => byCut('shell_jh', Re, cut);
export const shellJf = (Re, cut) => byCut('shell_jf', Re, cut);

// ---------- Ex 19.3 data (final design, p. 870) ----------
export const EX = {
  mh: 20000, T1: 200, T2: 90,              // kerosene (shell side), kg/h, °C
  mc: 70000, t1: 40,                       // crude oil (tube side)
  hot: { cp: 2.47e3, k: 0.132, rho: 730, mu: 0.43e-3 },     // kerosene at mean 145 °C (Step 2 table, p. 865)
  cold: { cp: 2.05e3, k: 0.134, rho: 820, mu: 3.2e-3 },     // crude at mean 59 °C (p. 866)
  Nt: 360, Np: 4, L: 5.0, do: 19.05e-3, di: 14.83e-3, pt: 23.81e-3, kw: 55,
  Db: 0.537, clear: 0.059, Ds: 0.596, lb: 0.140, cut: 25,
  Rfi: 0.00035, Rfo: 0.0002,               // crude (tube) and kerosene (shell) fouling, (W/m2 °C)^-1
  dPspec: 0.8e5,                            // permissible pressure drop each stream, N/m2 (0.8 bar)
};

// Eq 19.8: Ft for one shell pass, two or more even tube passes
export function Ft(R, S) {
  const r = Math.sqrt(R * R + 1);
  if (Math.abs(R - 1) < 1e-6) {             // limit R → 1
    const num = (r * S) / (1 - S); const a = 2 - S * (2 - r), b = 2 - S * (2 + r);
    if (a / b <= 0 || b <= 0) return NaN; return num / Math.log(a / b);
  }
  const a = (1 - S) / (1 - R * S); const A = 2 - S * (R + 1 - r), B = 2 - S * (R + 1 + r);
  if (a <= 0 || B <= 0 || A / B <= 0) return NaN;
  return (r * Math.log(a)) / ((R - 1) * Math.log(A / B));
}
export const Smax = R => 2 / (R + 1 + Math.sqrt(R * R + 1));             // S at which Eq 19.8 breaks down (temperature cross limit)
export const lmtd = (T1, T2, t1, t2) => { const a = T1 - t2, b = T2 - t1; return Math.abs(a - b) < 1e-9 ? a : (a - b) / Math.log(a / b); };

// Film coefficients and pressure drops for a given geometry and flows (properties fixed at the book's mean values)
export function sides(g) {
  const { hot, cold } = g;
  // tube side (Eq 19.15, 19.20)
  const Ntp = g.Nt / g.Np, at = Ntp * Math.PI * g.di ** 2 / 4, Qc = g.mc / 3600 / cold.rho, ut = Qc / at;
  const Ret = cold.rho * ut * g.di / cold.mu, Prt = cold.cp * cold.mu / cold.k, LD = g.L / g.di;
  const jht = tubeJh(Ret, LD), jft = tubeJf(Ret);
  const hi = cold.k / g.di * jht.v * Ret * Prt ** 0.33;
  const dPt = g.Np * (8 * jft.v * (g.L / g.di) + 2.5) * cold.rho * ut ** 2 / 2;
  // shell side, Kern's method (Eq 19.21–19.26)
  const As = (g.pt - g.do) / g.pt * g.Ds * g.lb, de = 1.10 / g.do * (g.pt ** 2 - 0.917 * g.do ** 2);
  const Qh = g.mh / 3600 / hot.rho, us = Qh / As, Res = hot.rho * us * de / hot.mu, Prs = hot.cp * hot.mu / hot.k;
  const jhs = shellJh(Res, g.cut), jfs = shellJf(Res, g.cut);
  const hs = hot.k / de * jhs.v * Res * Prs ** 0.33;
  const dPs = 8 * jfs.v * (g.Ds / de) * (g.L / g.lb) * hot.rho * us ** 2 / 2;
  // overall coefficient, Eq 19.2 (outside area basis)
  const r = g.do / g.di;
  const invU = 1 / hs + g.Rfo + g.do * Math.log(r) / (2 * g.kw) + r * g.Rfi + r / hi;
  const Uo = 1 / invU, Ao = g.Nt * Math.PI * g.do * g.L;
  const UoClean = 1 / (1 / hs + g.do * Math.log(r) / (2 * g.kw) + r / hi);
  return { ut, Ret, Prt, LD, jht: jht.v, jft: jft.v, hi, dPt, As, de, us, Res, Prs, jhs: jhs.v, jfs: jfs.v, hs, dPs, Uo, UoClean, Ao,
    chartOut: jht.out || jft.out || jhs.out || jfs.out, ReTurb: transEnd(LD), transition: Ret > 2000 && Ret < transEnd(LD), laminar: Ret <= 2000 };
}

// Design check: book duty with the book's outlet temperature (Steps 1, 4, 5)
export function design(g = EX) {
  const Q = g.mh / 3600 * g.hot.cp * (g.T1 - g.T2);              // W
  const t2 = g.t1 + Q / (g.mc / 3600 * g.cold.cp);
  const dTlm = lmtd(g.T1, g.T2, g.t1, t2), R = (g.T1 - g.T2) / (t2 - g.t1), S = (t2 - g.t1) / (g.T1 - g.t1);
  const F = Ft(R, S), dTm = F * dTlm; const s = sides(g);
  return { Q, t2, dTlm, R, S, F, dTm, ...s, UoReq: Q / (s.Ao * dTm) };
}

// Rating: given geometry, flows and inlet temperatures, find Q with Q = Uo Ao Ft ΔTlm (Eqs 19.1, 19.4–19.8)
export function rate(g) {
  const s = sides(g); const Ch = g.mh / 3600 * g.hot.cp, Cc = g.mc / 3600 * g.cold.cp; const UA = s.Uo * s.Ao;
  const R = Cc / Ch;                                               // R = (T1-T2)/(t2-t1) = Cc/Ch
  const f = S => { const t2 = g.t1 + S * (g.T1 - g.t1), T2 = g.T1 - R * (t2 - g.t1); return Cc * (t2 - g.t1) - UA * Ft(R, S) * lmtd(g.T1, T2, g.t1, t2); };
  let lo = 1e-6, hi = Smax(R) * (1 - 1e-9); for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; const v = f(m); if (v > 0 || Number.isNaN(v)) hi = m; else lo = m; }
  const S = (lo + hi) / 2, t2 = g.t1 + S * (g.T1 - g.t1), T2 = g.T1 - R * (t2 - g.t1), Q = Cc * (t2 - g.t1);
  const F = Ft(R, S), dTlm = lmtd(g.T1, T2, g.t1, t2);
  return { ...s, Q, t2, T2, R, S, F, dTlm, dTm: F * dTlm, cross: t2 > T2, Fwarn: F < 0.75 };
}

// Book anchors (Example 19.3 final design). tol: 0.005 = formula, 0.02 = chart reading (plan §7)
// Step-by-step check (plan §7): the book's own intermediate values fed into the next equation
export function bookChain(g = EX) {
  const d = design(g), r = g.do / g.di;
  const hiB = g.cold.k / g.di * 3.6e-3 * 5792 * (g.cold.cp * g.cold.mu / g.cold.k) ** 0.33;                     // Eq 19.15 with book jh 3.6e-3, Re 5792 (p. 869)
  const dPtB = g.Np * (8 * 5.5e-3 * (g.L / g.di) + 2.5) * g.cold.rho * 1.524 ** 2 / 2;                         // Eq 19.20 with book jf 5.5e-3, ut 1.524 (p. 869)
  const UoB = 1 / (1 / 1177 + g.Rfo + g.do * Math.log(r) / (2 * g.kw) + r * g.Rfi + r / 680);               // Eq 19.2 with book hi 680, hs 1177 (pp. 869–870)
  return { hiB, dPtB, UoB, d };
}
export function testPoints() {
  const d = design(), b = bookChain();
  const pts = [
    ['H1', 'Ex 19.3 duty', 'Ex 19.3 ภาระความร้อน', d.Q / 1e3, 1509.4, 'kW', 0.005],
    ['H2', 'Ex 19.3 crude outlet t2', 'Ex 19.3 อุณหภูมิน้ำมันดิบขาออก', d.t2, 77.9, '°C', 0.005],
    ['H3', 'Ex 19.3 ΔTlm', 'Ex 19.3 ΔTlm', d.dTlm, 80.7, '°C', 0.005],
    ['H4', 'Ex 19.3 Ft (Eq 19.8; book reads Fig 19.19)', 'Ex 19.3 Ft (สมการ 19.8; หนังสืออ่านจากกราฟ)', d.F, 0.88, '–', 0.02],
    ['H5', 'Ex 19.3 tube velocity', 'Ex 19.3 ความเร็วในท่อ', d.ut, 1.524, 'm/s', 0.005],
    ['H6', 'Ex 19.3 tube Re', 'Ex 19.3 Re ในท่อ', d.Ret, 5792, '–', 0.005],
    ['H7', 'Ex 19.3 hi (Fig 19.23)', 'Ex 19.3 hi (กราฟ 19.23)', d.hi, 680, 'W/m²°C', 0.02],
    ['H7b', 'Ex 19.3 hi from the book’s jh 3.6e-3', 'Ex 19.3 hi จาก jh 3.6e-3 ของหนังสือ', b.hiB, 680, 'W/m²°C', 0.005],
    ['H8', 'Ex 19.3 tube ΔP (Fig 19.24)', 'Ex 19.3 ΔP ฝั่งท่อ (กราฟ 19.24)', d.dPt, 66029, 'N/m²', 0.02],
    ['H8b', 'Ex 19.3 tube ΔP from the book’s jf 5.5e-3', 'Ex 19.3 ΔP ฝั่งท่อจาก jf 5.5e-3 ของหนังสือ', b.dPtB, 66029, 'N/m²', 0.005],
    ['H9', 'Ex 19.3 shell flow area As', 'Ex 19.3 พื้นที่การไหลฝั่ง shell', d.As, 0.0167, 'm²', 0.005],
    ['H10', 'Ex 19.3 shell Re', 'Ex 19.3 Re ฝั่ง shell', d.Res, 10443, '–', 0.005],
    ['H11', 'Ex 19.3 hs (Fig 19.29)', 'Ex 19.3 hs (กราฟ 19.29)', d.hs, 1177, 'W/m²°C', 0.02],
    ['H12', 'Ex 19.3 shell ΔP (Fig 19.30)', 'Ex 19.3 ΔP ฝั่ง shell (กราฟ 19.30)', d.dPs / 1e5, 0.47, 'bar', 0.02],
    ['H13', 'Ex 19.3 Uo dirty', 'Ex 19.3 Uo รวม fouling', d.Uo, 288, 'W/m²°C', 0.02],
    ['H13b', 'Ex 19.3 Uo from the book’s hi 680 and hs 1177', 'Ex 19.3 Uo จาก hi 680 และ hs 1177 ของหนังสือ', b.UoB, 288, 'W/m²°C', 0.005],
    ['H14', 'Ex 19.3 area Ao', 'Ex 19.3 พื้นที่ Ao', d.Ao, 107.7, 'm²', 0.005],
  ];
  return pts.map(([id, what, whatTh, value, book, unit, tol]) => ({ id, what, whatTh, value, book, unit, tol, dev: (value - book) / book, pass: Math.abs((value - book) / book) <= tol }));
}
