// Pump performance model — Equipment3D pilot 1 (centrifugal pump, OH1)
// Every constant carries its source. "illustrative" = not verified against a textbook.
import FIG from '../pump_fig2017.json' with { type: 'json' };

export const G_BOOK = 9.8;            // Towler & Sinnott (2022) Ex 20.8 uses g = 9.8 m/s2
export const PATM_BAR = 1.013;        // Towler & Sinnott (2022) Ex 20.8, p. 980

// --- Pump curve: Towler & Sinnott (2022) Fig. 20.17 (digitized vector path) ---
export const PUMP_QH = FIG.QH;        // [Q m3/h, H m] at rated speed
export const PUMP_DASHED_FROM = FIG.dashedFrom; // book draws curve dashed beyond this flow
// Efficiency marks printed on Fig. 20.17 (digitized positions of the 77/79/80/79/77 ticks)
export const ETA_MARKS = [[35.6, 77], [40.2, 79], [44.6, 80], [49.1, 79], [53.0, 77]];
export const Q_BEP = 44.6;            // flow where the 80 % tick crosses the curve (highest printed efficiency)

const interp = (x, xs, ys) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) {
    const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[i - 1] + t * (ys[i] - ys[i - 1]);
  }
  return ys[ys.length - 1];
};

// Affinity laws (speed ratio s = N/Nrated): Q ~ s, H ~ s^2, efficiency unchanged
export function pumpHead(q, s = 1) {
  const qr = q / s; const Qs = PUMP_QH.map(p => p[0]), Hs = PUMP_QH.map(p => p[1]);
  if (qr > Qs[Qs.length - 1]) return NaN;
  return s * s * interp(qr, Qs, Hs);
}
export function pumpQmax(s = 1) { return s * PUMP_QH[PUMP_QH.length - 1][0]; }
// Efficiency only inside the printed range (35.6–53.0 m3/h at rated speed; each mark = where its tick crosses the curve); outside → null (not verified)
export function pumpEff(q, s = 1) {
  const qr = q / s; const xs = ETA_MARKS.map(p => p[0]);
  if (qr < xs[0] || qr > xs[xs.length - 1]) return null;
  return interp(qr, xs, ETA_MARKS.map(p => p[1])) / 100;
}
// Shaft power, kW: P = rho g Q H / eta  (Towler & Sinnott 2022, Eq. 20.18 form: power = W m / eta)
export function shaftPower_kW(q, H, eta, rho, g = G_BOOK) {
  if (!eta) return null; return rho * g * (q / 3600) * H / eta / 1000;
}
// API 610 10th ed. (2004) §5.1.14, p. 18: preferred operating region 70–120 % of BEP flow
export function porRange(s = 1) { return [0.7 * Q_BEP * s, 1.2 * Q_BEP * s]; }

// --- Friction: basic friction factor f as used by Towler & Sinnott (dP = 8 f (L/d) rho u^2/2), f = f_Darcy/8 ---
// Churchill (1977) as printed in Menon (2005), Eqs. 5.21–5.23, p. 279: f = [(8/Re)^12 + (A+B)^-1.5]^(1/12)
export function fChurchill(Re, rr) {
  if (Re < 1) return 0;
  const A = Math.pow(2.457 * Math.log(1 / (Math.pow(7 / Re, 0.9) + 0.27 * rr)), 16);
  const B = Math.pow(37530 / Re, 16);
  const fD = 8 * Math.pow(Math.pow(8 / Re, 12) + 1 / Math.pow(A + B, 1.5), 1 / 12);
  return fD / 8;
}

// --- System curve, Towler & Sinnott Ex 20.8 ---
export const EX208 = {
  rho: 900, mu: 1.36e-3, d: 0.080, L: 100, Lmisc_diam: 600, rough_mm: 0.046,
  dz: 3.0 - 1.5, P1_bar: PATM_BAR, P2_bar: 1.7,
  // Book's tabulated system curve (Ex 20.8 solution table): [Q m3/h, total head m]
  HsBook: 9.4,   // book's printed static head (p. 980; built with ΔP rounded to 0.7e5)
  bookTable: [[18.1, 11.4], [27.2, 14.0], [36.2, 16.2], [45.3, 20.1], [54.3, 24.6]],
  answer: { Q: 41, H: 18.5, eta: 0.79 }
};
export function staticHead(c = EX208, g = G_BOOK) { return c.dz + (c.P2_bar - c.P1_bar) * 1e5 / (c.rho * g); }
export function systemHead(q, c = EX208, opts = {}) {
  const g = opts.g ?? G_BOOK; const kv = opts.kValve ?? 0;     // extra valve loss, velocity heads
  if (opts.mode === 'book') {                                    // book table, quadratic fit through its points (only source data)
    // book mode: straight lines through the book's printed points (Hs = 9.4 m at Q = 0);
    // beyond the last point, extend with the dynamic head scaled as Q^2 from that point
    const t = [[0, c.HsBook], ...c.bookTable]; const last = t[t.length - 1];
    const H = q <= last[0] ? interp(q, t.map(p => p[0]), t.map(p => p[1])) : c.HsBook + (last[1] - c.HsBook) * (q / last[0]) ** 2;
    return H + kv * velHead(q, c, g);
  }
  const A = Math.PI / 4 * c.d ** 2, u = q / 3600 / A, Re = c.rho * u * c.d / c.mu;
  const f = fChurchill(Re, c.rough_mm / 1000 / c.d);
  const Lt = c.L + c.Lmisc_diam * c.d;
  const dPf = 8 * f * (Lt / c.d) * c.rho * u * u / 2;
  return staticHead(c, g) + dPf / (c.rho * g) + kv * velHead(q, c, g);
}
function velHead(q, c, g) { const u = q / 3600 / (Math.PI / 4 * c.d ** 2); return u * u / (2 * g); }

export function operatingPoint(c = EX208, opts = {}) {
  const s = opts.s ?? 1; let lo = 0.01, hi = pumpQmax(s) - 1e-6;
  const F = q => pumpHead(q, s) - systemHead(q, c, opts);
  if (F(lo) < 0) return null; if (F(hi) > 0) return { Q: hi, H: pumpHead(hi, s), runout: true };
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (F(m) > 0 ? lo = m : hi = m); }
  const Q = (lo + hi) / 2; return { Q, H: pumpHead(Q, s) };
}

// --- NPSH available, Towler & Sinnott (2022) Eq. 20.21 / Ex 20.7, p. 978 ---
// NPSHa = P/(rho g) + z_s - dPf/(rho g) - Pv/(rho g); z_s > 0 flooded suction, < 0 suction lift
export const EX207 = { m_kgh: 16000, L: 50, Lmisc_diam: 1000, d: 0.050, z: 10, rho: 1286, mu: 0.364e-3,
  Pv_kPa: 685, P_bar: 7, rough_mm: 0.046, answer: 5.4, fBook: 0.00225 };
export function npshA(q_m3h, c = EX207, opts = {}) {
  const g = opts.g ?? G_BOOK; const A = Math.PI / 4 * c.d ** 2, u = q_m3h / 3600 / A;
  const Re = c.rho * u * c.d / c.mu; const f = opts.f ?? fChurchill(Re, c.rough_mm / 1000 / c.d);
  const Lt = c.L + c.Lmisc_diam * c.d; const dPf = 8 * f * (Lt / c.d) * c.rho * u * u / 2;
  return { NPSHa: (c.P_bar * 1e5) / (c.rho * g) + c.z - dPf / (c.rho * g) - (c.Pv_kPa * 1e3) / (c.rho * g), u, Re, f, dPf };
}
export const NPSH_GUIDE = 3.0;  // Towler & Sinnott (2022) p. 977: NPSH should be above 3 m for capacities up to 100 m3/h (guide)
export const NPSH_MARGIN = 1.0; // ADNOC AGES-SP-05-001 (on API 610 11th ed.), p. 17: NPSHA ≥ NPSH3 + 1 m (company practice)
export function npshStatus(NPSHa, NPSHr3, margin = NPSH_MARGIN) {
  if (NPSHa < NPSHr3) return 'cavitating';          // NPSH3 = 3 % head drop already (API 610 10th ed. §3.30, p. 6)
  if (NPSHa < NPSHr3 + margin) return 'low-margin';
  return 'ok';
}

// --- Ex 20.6: pump power, toluene unloading (Towler & Sinnott 2022, p. 976) ---
export const EX206 = { d: 0.225, L: 900, Lmisc_diam: 600, dz: 30, P1_bar: 1.05, P2_bar: 1.1, rho: 874, mu: 0.62e-3,
  m_t: 1000, hours: 5, eta: 0.70, fBook: 0.0019, answer_kW: 31 };
export function ex206Power(c = EX206, opts = {}) {
  const g = opts.g ?? G_BOOK; const A = Math.PI / 4 * c.d ** 2; const m = c.m_t * 1000 / (c.hours * 3600);
  const u = m / c.rho / A; const Re = c.rho * u * c.d / c.mu;
  const f = opts.f ?? fChurchill(Re, c.rough_mm ? c.rough_mm / 1000 / c.d : 0.046e-3 / c.d);
  const Lt = c.L + c.Lmisc_diam * c.d; const dPf = 8 * f * (Lt / c.d) * c.rho * u * u / 2;
  const W = g * c.dz + (c.P2_bar - c.P1_bar) * 1e5 / c.rho + dPf / c.rho; // J/kg (Eq. 20.16 rearranged)
  return { u, Re, f, dPf, W, P_kW: W * m / c.eta / 1000 };
}

// --- Test points (viewer exposes these; workbook recomputes the same) ---
export function testPoints() {
  const tp = [];
  const op = operatingPoint(EX208, { mode: 'book' });
  tp.push({ id: 'P1', what: 'Ex 20.8 operating point Q (book system table)', value: op.Q, unit: 'm3/h', book: 41, tol: 0.02 });
  tp.push({ id: 'P2', what: 'Ex 20.8 operating point H (book system table)', value: op.H, unit: 'm', book: 18.5, tol: 0.02 });
  tp.push({ id: 'P3', what: 'Ex 20.8 efficiency at operating point', value: pumpEff(op.Q) * 100, unit: '%', book: 79, tol: 0.02 });
  const opC = operatingPoint(EX208, { mode: 'churchill' });
  tp.push({ id: 'P4', what: 'Ex 20.8 operating point Q (Churchill friction, full chain)', value: opC.Q, unit: 'm3/h', book: 41, tol: 0.02 });
  tp.push({ id: 'P5', what: 'Ex 20.8 static head (exact ΔP)', value: staticHead(), unit: 'm', book: 9.4, tol: 0.005,
    note: 'book rounds ΔP 0.687e5 to 0.7e5' });
  tp.push({ id: 'P5b', what: 'Ex 20.8 static head with book rounding ΔP = 0.7e5 (step anchor)', value: 1.5 + 0.7e5 / (900 * G_BOOK), unit: 'm', book: 9.4, tol: 0.005 });
  const n7b = npshA(EX207.m_kgh / EX207.rho, EX207, { f: EX207.fBook }); const rg = EX207.rho * G_BOOK;
  // Book prints each NPSH term rounded to 0.1 m (55.5 + 10 - 5.7 - 54.4 = 5.4): anchor the terms, not the rounded sum
  tp.push({ id: 'P6a', what: 'Ex 20.7 pressure head P/(rho g)', value: EX207.P_bar * 1e5 / rg, unit: 'm', book: 55.5, tol: 0.005 });
  tp.push({ id: 'P6b', what: 'Ex 20.7 friction loss dPf (book f = 0.00225)', value: n7b.dPf, unit: 'N/m2', book: 71703, tol: 0.005 });
  tp.push({ id: 'P6c', what: 'Ex 20.7 vapour-pressure head Pv/(rho g)', value: EX207.Pv_kPa * 1e3 / rg, unit: 'm', book: 54.4, tol: 0.005 });
  tp.push({ id: 'P6d', what: 'Ex 20.7 NPSHa from unrounded terms (book sum of rounded terms = 5.4)', value: n7b.NPSHa, unit: 'm', book: 5.4, tol: 0.005,
    note: 'book adds four terms each rounded to 0.1 m; unrounded sum is 5.50 m' });
  const n7c = npshA(EX207.m_kgh / EX207.rho, EX207);
  tp.push({ id: 'P7', what: 'Ex 20.7 NPSHa (Churchill friction, full chain)', value: n7c.NPSHa, unit: 'm', book: 5.4, tol: 0.02 });
  const p6b = ex206Power(EX206, { f: EX206.fBook });
  tp.push({ id: 'P8', what: 'Ex 20.6 pump power with book f = 0.0019 (step anchor)', value: p6b.P_kW, unit: 'kW', book: 31, tol: 0.005 });
  const p6c = ex206Power(EX206);
  tp.push({ id: 'P9', what: 'Ex 20.6 pump power (Churchill friction, full chain)', value: p6c.P_kW, unit: 'kW', book: 31, tol: 0.02 });
  const TH = { P1: 'Ex 20.8 จุดทำงาน Q (ตารางระบบในหนังสือ)', P2: 'Ex 20.8 จุดทำงาน H (ตารางระบบในหนังสือ)', P3: 'Ex 20.8 ประสิทธิภาพที่จุดทำงาน', P4: 'Ex 20.8 จุดทำงาน Q (แรงเสียดทาน Churchill ทั้งสาย)', P5: 'Ex 20.8 static head (ΔP ไม่ปัด)', P5b: 'Ex 20.8 static head ปัด ΔP = 0.7e5 แบบหนังสือ', P6a: 'Ex 20.7 head ความดัน P/(ρg)', P6b: 'Ex 20.7 แรงเสียดทาน ΔPf (f หนังสือ)', P6c: 'Ex 20.7 head ความดันไอ Pv/(ρg)', P6d: 'Ex 20.7 NPSHa จากเทอมที่ไม่ปัด', P7: 'Ex 20.7 NPSHa (Churchill ทั้งสาย)', P8: 'Ex 20.6 กำลังปั๊ม (f หนังสือ)', P9: 'Ex 20.6 กำลังปั๊ม (Churchill ทั้งสาย)' };
  for (const t of tp) { t.whatTh = TH[t.id]; t.dev = (t.value - t.book) / t.book; t.pass = Math.abs(t.dev) <= t.tol; }
  return tp;
}
