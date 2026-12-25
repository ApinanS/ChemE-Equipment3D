// Vertical thermosiphon reboiler — Towler & Sinnott (2022) Ex 19.11, pp. 904–907; method §19.11.5, pp. 896–903. Second check: Ex 19.10, pp. 903–904.
// Added by the author, not part of the examples: the circulation at which the loop balances, the boiling rate that follows from it, sump level, inlet valve and fouling.
import CH from '../tsr_charts.json';
import { tubeJh, tubeJf } from '../hx/model.js';

export const EX = {
  V: 0.1, RL: 3, z: [0.02, 0.34, 0.64], K: [2.03, 1.06, 0.92], hv: [16, 17, 19], x: [0.02, 0.35, 0.63], MW: [58, 72, 72],      // kmol/s, –, C4 iC5 nC5, –, MJ/kmol, liquid leaving, kg/kmol; pp. 904–905
  P: 8.3, T: 120, Ts: 158.8, qd: 37900, di: 25e-3, L: 2.5, N: 246, rL: 520, muL: 0.12e-3, muV: 0.0084e-3, cp: 2.78e3, k: 0.12, Pc: 33.7, hs: 8000, g: 9.8,   // pp. 904–907
  do: 30e-3, pt: 37.5e-3, clr: 14e-3, dIn: 0.23, dOut: 0.40, kIn: 2.9, kOut: 2.2,                                               // Ex 19.10, p. 904; pipes and their fittings by the author with K values of Table 20.4, p. 962
};
const lg = Math.log10;
const tab = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; };
export const fcOf = X => 10 ** tab(CH.fc, lg(X));                                                      // Fig 19.52, p. 897
export const fsOf = Re => tab(CH.fs, lg(Re));                                                          // Fig 19.53, p. 898
export const jh = Re => tubeJh(Re, EX.L / EX.di).v, jf = Re => tubeJf(Re).v;                              // Figs 19.23 and 19.24
export const aT = Math.PI / 4 * EX.di ** 2, a1 = Math.PI * EX.di * EX.L, lam = EX.x.reduce((s, x, i) => s + x * EX.hv[i], 0), M = 58 * 0.02 + 72 * 0.98;
const br = (() => { const r = EX.P / EX.Pc; return 1.8 * r ** 0.17 + 4 * r ** 1.2 + 10 * r ** 10; })(), pre = q => 0.104 * EX.Pc ** 0.69 * q ** 0.7;
export const hnb = q => pre(q) * br;                                                                   // Eq 19.42
export const Pr = EX.cp * EX.muL / EX.k, vV = V => V * 22.4 / EX.P * (EX.T + 273) / 273, rV = M / vV(1), aIn = Math.PI / 4 * EX.dIn ** 2, aOut = Math.PI / 4 * EX.dOut ** 2;
export const rhoE = (V, R) => (1 + R) * V * M / (vV(V) + R * V * M / EX.rL);                             // density of the mixture leaving the tubes
export const xtt = x => (x / (1 - x)) ** 0.9 * (EX.rL / rV) ** 0.5 * (EX.muV / EX.muL) ** 0.1;            // 1/Xtt
export function head(V, R, N) {                                                                      // friction as the mean of the two ends; static head with a linear specific volume; pp. 905–906
  const re = rhoE(V, R), G = (1 + R) * V * M / N / aT, Re = G * EX.di / EX.muL, j = jf(Re), dp = r => 8 * j / EX.di * G * G / 2 / r;
  return { re, G, Re, j, dpo: dp(re), dpi: dp(EX.rL), fr: (dp(re) + dp(EX.rL)) / 2 * EX.L, st: EX.g * EX.L / (1 / re - 1 / EX.rL) * Math.log(EX.rL / re) };
}
export function film(V, R, N, q) {                                                                    // Chen’s method, §19.11.4 and pp. 906–907
  const E = EX, x = 1 / (1 + R), G = (1 + R) * V * M / N / aT, Re = G * E.di / E.muL, ReL = Re * (1 - x), X = xtt(x), c = r => jh(r) * r * Pr ** 0.33 * E.k / E.di;
  const hfc = c(ReL), hin = c(Re), fc = fcOf(X), s = ReL * fc ** 1.25, fs = fsOf(s), hb = hnb(q), hcb = fc * hfc + fs * hb;
  return { x, G, Re, ReL, X, hfc, hin, fc, s, fs, hb, hcb, h: (hin + hcb) / 2 };
}
export const Uof = (h, Rf = 0) => 1 / (1 / EX.hs + 1 / h + Rf);                                          // tube wall neglected, as in the book (p. 907)
export function book(p = EX) { const Q = p.V * lam * 1e3, A = p.N * a1, q = Q * 1e3 / A, H = head(p.V, p.RL, p.N), f = film(p.V, p.RL, p.N, q), dT = p.Ts - EX.T; return { Q, Ab: Q * 1e3 / EX.qd, nb: Q * 1e3 / EX.qd / a1, A, q, dT, ...H, ...f, tot: H.fr + H.st, av: EX.rL * EX.g * EX.L, U: Uof(f.h), Ur: q / dT, m: (1 + p.RL) * p.V * M }; }

// ---------- author’s part: circulation at which the head needed equals the head available ----------
export function need(V, R, N, Kv) {                                                                   // adds two velocity heads on the mean specific volume (p. 907) and the losses in the pipes
  const h = head(V, R, N), m = (1 + R) * V * M, ac = h.G * h.G * (1 / h.re + 1 / EX.rL) / 2, pipe = EX.kIn * (m / aIn) ** 2 / 2 / EX.rL + EX.kOut * (m / aOut) ** 2 / 2 / h.re, valve = Kv * (m / aIn) ** 2 / 2 / EX.rL;
  return { fr: h.fr, st: h.st, ac, pipe, valve, tot: h.fr + h.st + ac + pipe + valve };
}
export function circ(V, N, hl, Kv) {                                                                  // R = liquid to vapour leaving; null when even a very small circulation needs more head than there is
  const av = EX.rL * EX.g * EX.L * hl; let lo = 0.02, hi = 5000; if (need(V, lo, N, Kv).tot > av) return null;
  for (let i = 0; i < 90; i++) { const m = Math.sqrt(lo * hi); if (need(V, m, N, Kv).tot < av) lo = m; else hi = m; } return lo;
}
export const DEF = { V: EX.V, RL: EX.RL, N: EX.N, Ts: EX.Ts, hl: 1, Kv: 0.15, Rf: 0 };
export function boil(p) {                                                                             // boiling rate at the given steam temperature, solved together with the circulation
  const dT = p.Ts - EX.T, f = V => { const R = circ(V, p.N, p.hl, p.Kv); if (R === null) return null; const q = V * lam * 1e6 / (p.N * a1), t = film(V, R, p.N, q); return { R, q, h: t.h, U: Uof(t.h, p.Rf), e: Uof(t.h, p.Rf) * dT - q }; };
  if (dT <= 0) return null; let lo = 1e-3, hi = 2, a = f(lo); if (!a || a.e < 0) return null;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, r = f(m); if (r && r.e > 0) lo = m; else hi = m; }
  const r = f(lo); return { V: lo, ...r, x: 1 / (1 + r.R), lim: !f(lo * 1.0001) };
}
export function live(p = DEF) {
  const b = book(p), av = EX.rL * EX.g * EX.L * p.hl, R = circ(p.V, p.N, p.hl, p.Kv), o = { b, av, R, k: boil(p) };
  if (R !== null) { const n = need(p.V, R, p.N, p.Kv), f = film(p.V, R, p.N, b.q), U = Uof(f.h, p.Rf); Object.assign(o, { n, x: 1 / (1 + R), h: f.h, U, dTn: b.q / U, Tn: EX.T + b.q / U, share: n.valve / n.tot, pipeShare: (n.pipe + n.valve) / n.tot, G: f.G, uIn: (1 + R) * p.V * M / aIn / EX.rL }); }
  return o;
}
// composition table of p. 904: the balance needs L/(V·K); the book multiplies by K
export const COMP = EX.z.map((z, i) => { const F = 1 + EX.RL, v = F * z / (1 + EX.RL / EX.K[i]); return { n: ['n-C4', 'i-C5', 'n-C5'][i], K: EX.K[i], z, yb: [0.010, 0.324, 0.667][i], v }; }).map((c, i, a) => ({ ...c, y: c.v / a.reduce((s, q) => s + q.v, 0) }));

// ---------- Ex 19.10 ----------
export const E10 = { m: 6000, hv: 42000, M: 93.13, T: 190, Tc: 699, Ts: 217, L: 2.44, K1: 0.215, n1: 2.207 };
export function q55(Tr, dT) { const a = tab(CH.q55['0.6'], dT), b = tab(CH.q55['0.7'], dT); return a + (Tr - 0.6) * 10 * (b - a); }     // Fig 19.55, linear between the lines
export const bundle = N => EX.do * (N / E10.K1) ** (1 / E10.n1);                                        // Eq 19.3b, 1.25 square pitch, one pass
export function book10() { const e = E10, Q = e.m * e.hv / 3600 / e.M, Tr = (e.T + 273) / e.Tc, q = q55(Tr, e.Ts - e.T), at = Math.PI * EX.di * e.L; return { Q, Tr, q, at, Db: bundle(157), pA: 157 * aT }; }

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th], CHAIN = ['Follows from the points above.', 'เป็นผลต่อเนื่องจากข้อข้างบน'];
export const EXPLAIN = {
  T1: ['Passes. The table on p. 904 multiplies K by L/V where the balance needs L/V divided by K, so its vapour is too poor in butane (see the table below). The liquid composition it uses here is almost right, and the latent heat hardly changes.', 'ผ่าน ตารางใน p. 904 คูณ K กับ L/V ทั้งที่สมดุลต้องใช้ L/V หารด้วย K ไอในตารางจึงมีบิวเทนน้อยเกินไป (ดูตารางด้านล่าง) ส่วนองค์ประกอบของเหลวที่ใช้ตรงนี้เกือบถูก ความร้อนแฝงจึงแทบไม่เปลี่ยน'],
  T2: ['Passes with 0.1 kmol/s. The example gives 36 kmol/h and writes 36/3600 = 0.1; it is 0.01. The whole example then runs on 0.1 kmol/s (360 kmol/h), and this model follows that value.', 'ผ่านเมื่อใช้ 0.1 kmol/s โจทย์ให้ 36 kmol/h แล้วเขียน 36/3600 = 0.1 ค่าที่ถูกคือ 0.01 ทั้งตัวอย่างเดินต่อด้วย 0.1 kmol/s (360 kmol/h) โมเดลนี้ใช้ค่านั้น'],
  T9: ['Passes. The printed line has an extra “× 71.7”; the answer is right without it.', 'ผ่าน บรรทัดที่พิมพ์มี “× 71.7” เกินมา คำตอบถูกเมื่อไม่มีตัวนี้'],
  T18: RND('0.457 m/s, written as 0.46.', 'ได้ 0.457 m/s เขียนเป็น 0.46'),
  T20b: RND('Its own numbers give 56.3 Pa/m; it writes 56.', 'ตัวเลขของหนังสือเองให้ 56.3 Pa/m แล้วเขียน 56'),
  T33: RND('0.3427 m/s, written as 0.34.', 'ได้ 0.3427 m/s เขียนเป็น 0.34'),
  T34: RND('The book uses the rounded 0.34 m/s.', 'หนังสือใช้ 0.34 m/s ที่ปัดแล้ว'),
  T35: ['Chart reading. Fig 19.23 gives 3.44 × 10⁻³ at L/D = 100; the book reads 3.3 × 10⁻³.', 'การอ่านกราฟ Fig 19.23 ให้ 3.44 × 10⁻³ ที่ L/D = 100 หนังสืออ่านได้ 3.3 × 10⁻³'],
  T36: CHAIN, T40: ['Chart reading. Fig 19.53 gives 0.241 here; the book reads 0.23.', 'การอ่านกราฟ Fig 19.53 ให้ 0.241 ที่จุดนี้ หนังสืออ่านได้ 0.23'], T41: CHAIN,
  T43: ['Two small causes add up: the chart gives 3.25 × 10⁻³ against 3.2 × 10⁻³ (1.5 %), and the book’s Reynolds number carries the rounded 0.34 m/s (0.8 %).', 'เกิดจากสาเหตุเล็ก ๆ สองข้อรวมกัน กราฟให้ 3.25 × 10⁻³ เทียบกับ 3.2 × 10⁻³ (1.5 %) และ Reynolds number ของหนังสือใช้ 0.34 m/s ที่ปัดแล้ว (0.8 %)'], T45: CHAIN, T46: CHAIN,
  T47: ['The book finds ΔT = 158.8 − 120 = 38.8 °C but divides by 38.3.', 'หนังสือหา ΔT = 158.8 − 120 = 38.8 °C แต่ตอนหารใช้ 38.3'],
  S3: ['Chart reading. The author’s digitized Fig 19.55 gives about 25,800 between the lines of Tr 0.6 and 0.7; the book reads 25,000.', 'การอ่านกราฟ ค่าที่ผู้จัดทำอ่านจาก Fig 19.55 ระหว่างเส้น Tr 0.6 กับ 0.7 ได้ประมาณ 25,800 หนังสืออ่านได้ 25,000'],
  S9: RND('0.313 m, written as 0.31.', 'ได้ 0.313 m เขียนเป็น 0.31'),
};
export function testPoints() {
  const d = book(), E = EX, e = E10, t = 0.005, r = 0.02, W2 = 'W/m²°C', b = ' (from the book’s printed values)', bt = ' (จากค่าที่หนังสือพิมพ์)', V = E.V, Li = E.RL * V, v1 = vV(V), v2 = Li * M / E.rL, cs = E.N * aT, GL = Li * M / cs, s0 = book10(), at = s0.at, P23 = 2.78 ** 0.33;
  const f = film(V, E.RL, E.N, E.qd), hm = (f.hin + f.hcb) / 2;                                        // heat flux of 37,900 as in the book
  const P = [
    ['T1', 'Latent heat of the mixture', 'ความร้อนแฝงของสารผสม', lam, 18.24, 'MJ/kmol', t],
    ['T2', 'Duty', 'ภาระความร้อน', d.Q, 1824, 'kW', t],
    ['T3', 'Area at 37,900 W/m²', 'พื้นที่ที่ 37,900 W/m²', d.Ab, 48.1, 'm²', t],
    ['T4', 'Inside area of one tube', 'พื้นที่ผิวในต่อท่อ', a1, 0.196, 'm²', t],
    ['T5', 'Number of tubes', 'จำนวนท่อ', d.nb, 246, '–', t], ['T5b', 'Number of tubes' + b, 'จำนวนท่อ' + bt, 48.1 / 0.196, 246, '–', t],
    ['T6', 'Mean molar mass', 'มวลโมเลกุลเฉลี่ย', M, 71.7, 'kg/kmol', t],
    ['T7', 'Vapour volume at the exit', 'ปริมาตรไอที่ทางออก', v1, 0.389, 'm³/s', t],
    ['T8', 'Liquid volume at the exit', 'ปริมาตรของเหลวที่ทางออก', v2, 0.0413, 'm³/s', t],
    ['T8c', 'Total volume at the exit', 'ปริมาตรรวมที่ทางออก', v1 + v2, 0.430, 'm³/s', t],
    ['T9', 'Density of the mixture at the exit', 'ความหนาแน่นของผสมที่ทางออก', d.re, 66.7, 'kg/m³', t],
    ['T10', 'Mass flow', 'อัตราไหลมวล', d.m, 28.68, 'kg/s', t],
    ['T11', 'Cross-section of one tube', 'พื้นที่หน้าตัดต่อท่อ', aT, 0.00049, 'm²', t],
    ['T12', 'Cross-section of the bundle', 'พื้นที่หน้าตัดรวม', cs, 0.121, 'm²', t],
    ['T13', 'Mass flux', 'mass flux', d.G, 237, 'kg/m²s', t], ['T13b', 'Mass flux' + b, 'mass flux' + bt, 28.68 / 0.121, 237, 'kg/m²s', t],
    ['T14', 'Velocity at the exit', 'ความเร็วที่ทางออก', d.G / d.re, 3.55, 'm/s', t],
    ['T15', 'Reynolds number at the exit', 'Reynolds number ที่ทางออก', d.Re, 49330, '–', t], ['T15b', 'Reynolds number at the exit' + b, 'Reynolds number ที่ทางออก' + bt, 66.7 * 3.55 * E.di / E.muL, 49330, '–', t],
    ['T16', 'Friction factor jf, Fig 19.24', 'friction factor jf จาก Fig 19.24', d.j * 1e3, 3.2, '× 10⁻³', r],
    ['T17', 'Friction at the exit', 'แรงเสียดทานที่ทางออก', d.dpo, 430, 'Pa/m', r], ['T17b', 'Friction at the exit' + b, 'แรงเสียดทานที่ทางออก' + bt, 8 * 3.2e-3 / E.di * 66.7 * 3.55 ** 2 / 2, 430, 'Pa/m', t],
    ['T18', 'Velocity at the inlet', 'ความเร็วที่ทางเข้า', d.G / E.rL, 0.46, 'm/s', t],
    ['T19b', 'Reynolds number at the inlet' + b, 'Reynolds number ที่ทางเข้า' + bt, 520 * 0.46 * E.di / E.muL, 49833, '–', t],
    ['T20', 'Friction at the inlet', 'แรงเสียดทานที่ทางเข้า', d.dpi, 56, 'Pa/m', r], ['T20b', 'Friction at the inlet' + b, 'แรงเสียดทานที่ทางเข้า' + bt, 8 * 3.2e-3 / E.di * 520 * 0.46 ** 2 / 2, 56, 'Pa/m', t],
    ['T21', 'Friction over the tubes', 'แรงเสียดทานตลอดท่อ', d.fr, 608, 'Pa', r], ['T21b', 'Friction over the tubes' + b, 'แรงเสียดทานตลอดท่อ' + bt, 243 * 2.5, 608, 'Pa', t],
    ['T22', 'Static head in the tubes', 'static head ในท่อ', d.st, 3850, 'Pa', t], ['T22b', 'Static head in the tubes' + b, 'static head ในท่อ' + bt, 9.8 * 2.5 / (0.015 - 0.00192) * Math.log(0.015 / 0.00192), 3850, 'Pa', t],
    ['T23', 'Total head needed', 'head รวมที่ต้องใช้', d.tot, 4460, 'Pa', t],
    ['T24', 'Head available', 'head ที่มี', d.av, 12740, 'Pa', t],
    ['T25', 'Nucleate boiling coefficient', 'สัมประสิทธิ์ nucleate boiling', f.hb, 4083, W2, t],
    ['T26', 'Its part before the pressure bracket', 'ส่วนที่คูณหน้าวงเล็บความดัน', pre(E.qd), 1888.6, W2, t],
    ['T27', 'Vapour density', 'ความหนาแน่นไอ', rV, 18.43, 'kg/m³', t],
    ['T28', '1/Xtt', '1/Xtt', f.X, 1.51, '–', t],
    ['T29', 'Prandtl number of the liquid', 'Prandtl number ของของเหลว', Pr, 2.78, '–', t],
    ['T32', 'Mass flux of the liquid at the exit', 'mass flux ของของเหลวที่ทางออก', GL, 177.8, 'kg/m²s', t],
    ['T33', 'Velocity of the liquid alone', 'ความเร็วของของเหลวเพียงอย่างเดียว', GL / E.rL, 0.34, 'm/s', t],
    ['T34', 'Reynolds number of the liquid', 'Reynolds number ของของเหลว', f.ReL, 36833, '–', t], ['T34b', 'Reynolds number of the liquid' + b, 'Reynolds number ของของเหลว' + bt, 520 * 0.34 * E.di / E.muL, 36833, '–', t],
    ['T35', 'jh at the exit, Fig 19.23', 'jh ที่ทางออก จาก Fig 19.23', jh(f.ReL) * 1e3, 3.3, '× 10⁻³', r],
    ['T36', 'Forced convection coefficient at the exit', 'สัมประสิทธิ์การพาความร้อนที่ทางออก', f.hfc, 817, W2, r], ['T36b', 'Its Nusselt number' + b, 'Nusselt number ของข้อนี้' + bt, 3.3e-3 * 36833 * P23, 170.3, '–', t],
    ['T38', 'Convective boiling factor fc, Fig 19.52', 'ตัวคูณ convective boiling fc จาก Fig 19.52', f.fc, 3.6, '–', r],
    ['T39', 'ReL × fc^1.25', 'ReL × fc^1.25', f.s, 182896, '–', r],
    ['T40', 'Suppression factor fs, Fig 19.53', 'ตัวคูณ suppression fs จาก Fig 19.53', f.fs, 0.23, '–', r],
    ['T41', 'Boiling coefficient at the exit', 'สัมประสิทธิ์การเดือดที่ทางออก', f.hcb, 3880, W2, r], ['T41b', 'Boiling coefficient at the exit' + b, 'สัมประสิทธิ์การเดือดที่ทางออก' + bt, 3.6 * 817 + 0.23 * 4083, 3880, W2, t],
    ['T42', 'jh at the inlet', 'jh ที่ทางเข้า', jh(f.Re) * 1e3, 3.2, '× 10⁻³', r],
    ['T43', 'Coefficient at the inlet', 'สัมประสิทธิ์ที่ทางเข้า', f.hin, 1057, W2, r], ['T43b', 'Its Nusselt number' + b, 'Nusselt number ของข้อนี้' + bt, 3.2e-3 * 49111 * P23, 220.2, '–', t],
    ['T45', 'Mean coefficient', 'สัมประสิทธิ์เฉลี่ย', hm, 2467, W2, r],
    ['T46', 'Overall coefficient U', 'สัมประสิทธิ์รวม U', Uof(hm), 1886, W2, r], ['T46b', 'Overall coefficient U' + b, 'สัมประสิทธิ์รวม U' + bt, Uof(2467), 1886, W2, t],
    ['T47', 'U required', 'U ที่ต้องการ', E.qd / (E.Ts - E.T), 990, W2, t],
    ['S1', 'Ex 19.10: duty', 'Ex 19.10: ภาระความร้อน', s0.Q, 751, 'kW', t],
    ['S2', 'Reduced temperature', 'reduced temperature', s0.Tr, 0.66, '–', t],
    ['S3', 'Heat flux, Fig 19.55', 'heat flux จาก Fig 19.55', s0.q, 25000, 'W/m²', r],
    ['S4b', 'Area' + b, 'พื้นที่' + bt, 751e3 / 25000, 30, 'm²', t],
    ['S5', 'Inside area of one tube', 'พื้นที่ผิวในต่อท่อ', at, 0.192, 'm²', t],
    ['S6b', 'Number of tubes' + b, 'จำนวนท่อ' + bt, 751e3 / 25000 / at, 157, '–', t],
    ['S7', 'Bundle diameter', 'เส้นผ่านศูนย์กลาง bundle', s0.Db * 1e3, 595, 'mm', t],
    ['S8', 'Area of the outlet pipe', 'พื้นที่หน้าตัดท่อออก', s0.pA, 0.077, 'm²', t],
    ['S9', 'Diameter of the outlet pipe', 'เส้นผ่านศูนย์กลางท่อออก', Math.sqrt(0.077 * 4 / Math.PI), 0.31, 'm', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
