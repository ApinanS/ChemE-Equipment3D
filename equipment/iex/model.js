// Ion exchange of thiocyanate — Towler & Sinnott (2022) Ex 16.7, pp. 620–621; method p. 620.
// Added by the author, not part of the example: outlet concentration against time (Perry's 2008, Tables 16-12 and 16-13, item F), pressure drop (Ergun, Towler & Sinnott 2022, Eq. 18.13, p. 745) and the timetable of the columns.
export const EX = { Q: 40, c: 10, cap: 1.8, tc: 2, load: 0.8, HD: 4, nEq: 1.5, wt: 4, tN: 1, M: 58, MN: 40, MOH: 17 };   // m³/h, g/L, eq/L, h, –, –, –, wt%, h, g/mol; pp. 620–621
export const LIM = {
  vel: [3, 17], depthMin: 0.75, naoh: [35, 70], use: [0.8, 1.4],                          // m/h, m, g/L of resin, eq/L used: weak and intermediate base, water treatment; Perry's (2008), Table 16-19, p. 16-68
  depth: [1, 3], free: [0.5, 1.0], regBV: [4, 6], excess: 1.15, stop: [0.05, 0.10],   // Kirk-Othmer, pp. 22, 28, 26
  dp: 100, dpMax: 200, contact: 20,                                      // kPa, kPa, min; DuPont, pp. 2–3
};
export const FL = { rho: 1050, mu: 1.0e-3, eps: 0.40 };                  // author's assumptions for the liquid and the packing
export const DEF = { ...EX, Ds: 1.3e-7, R: 0.3, dp: 0.65, bw: 20, r1: 1.5, r2: 3 };   // cm²/s, –, mm, min, bed volumes, bed volumes
export function size(p) {                                                // the book's chain, without rounding
  const m = p.Q * p.c * p.tc, n = m / p.M, V0 = n / p.cap, V = V0 / p.load, D = Math.cbrt(4 * V / (Math.PI * p.HD)), H = p.HD * D, A = Math.PI / 4 * D * D;
  const kgOH = p.wt * p.MOH / p.MN, molOH = kgOH * 1000 / p.MOH, bOH = molOH / 100, ncap = V * p.cap, nOH = p.nEq * ncap, mN = nOH / bOH, F = mN / p.tN;   // mN in t of solution
  return { m, n, V0, V, D, H, A, kgOH, molOH, bOH, ncap, nOH, mN, F, u: p.Q / A, bv: p.Q / V, uN: F / A, bvN: F / V, gL: nOH * p.MN / V, exc: nOH / n, kgN: nOH * p.MN, elu: m / mN };   // 1 t of 4 % NaOH taken as 1 m³ (author)
}
export const ergun = (u, dp, L) => { const U = u / 3600, d = dp / 1000, e = FL.eps; return L * (150 * (1 - e) ** 2 * FL.mu * U / (e ** 3 * d * d) + 1.75 * (1 - e) * FL.rho * U * U / (e ** 3 * d)) / 1000; };   // kPa; Eq. 18.13
export const psi = R => 0.894 / (1 - 0.106 * Math.sqrt(R));              // Table 16-12, column 2A
export function front(R, x) {                                            // c/c0 at x = N(ζ − τ): Table 16-13, item F
  const f = c => (Math.log1p(-c) - R * Math.log(c)) / (1 - R) + 1; let a = 1e-12, b = 1 - 1e-12; if (x >= f(a)) return 0; if (x <= f(b)) return 1;
  for (let i = 0; i < 60; i++) { const m = i < 40 && b / a > 4 ? Math.sqrt(a * b) : (a + b) / 2; if (f(m) > x) a = m; else b = m; } return (a + b) / 2;
}
const pos = (R, c) => (Math.log1p(-c) - R * Math.log(c)) / (1 - R) + 1;
export function live(p) {
  const s = size(p), c0 = p.c / p.M, Lam = p.cap / c0, rp = p.dp / 20, kn = 15 * psi(p.R) * p.Ds / (rp * rp), res = s.V / p.Q * 3600, N = kn * Lam * res;   // eq/L, –, cm, 1/s, s (empty bed), –
  const tau = t => (t * 3600 / res - FL.eps) / Lam, cOut = t => tau(t) <= 0 ? 0 : front(p.R, N * (1 - tau(t))), tAt = c => (FL.eps + Lam * (1 - pos(p.R, c) / N)) * res / 3600;      // t = (L/εv)(ε + Λτ), p. 16-36
  const prof = (t, z) => front(p.R, N * (z - tau(t)));
  const cE = cOut(p.tc), G = c => c + Math.log1p(-c) / (1 - p.R), lost = cE > 0 ? res * Lam / (3600 * N) * (G(front(p.R, N)) - G(cE)) : 0;        // part of the feed that leaves with the product: item F integrated over the cycle, in closed form (author)
  const sBW = p.bw / 60, sW = p.tN, sN = p.tN, sR1 = p.r1 / s.bvN, sR2 = p.r2 / s.bv, off = sBW + sW + sN + sR1 + sR2, cols = Math.ceil(1 + off / p.tc - 1e-9);
  return { ...s, c0, Lam, kn, N, res, tau, cOut, tAt, prof, cEnd: cE, t5: tAt(0.05), t10: tAt(0.10), lost: lost / p.tc, dpk: ergun(s.u, p.dp, s.H), steps: [sBW, sW, sN, sR1, sR2], off, cols, Hs: s.H * 1.5, D17: Math.sqrt(4 * p.Q / LIM.vel[1] / Math.PI), n115: LIM.excess * s.n };
}
export const EXPLAIN = {
  P2: ['The book adds 32 + 12 + 14 and rounds to 58 g/mol. The model uses the same values.', 'หนังสือบวก 32 + 12 + 14 และใช้ 58 g/mol โมเดลใช้ค่าเดียวกัน'],
  P5: ['The 80 % is given in the example; the text on p. 620 gives 70 % of breakthrough as a rough guide.', 'ค่า 80 % กำหนดไว้ในโจทย์ ส่วนเนื้อหาหน้า 620 ให้ค่าคร่าว ๆ ว่า 70 % ของ breakthrough'],
  P7: ['This is the height of the resin alone. A real vessel is taller, because backwash needs free space above the bed.', 'ความสูงนี้เป็นของเรซินอย่างเดียว ถังจริงต้องสูงกว่านี้เพราะการล้างย้อนต้องมีที่ว่างเหนือชั้นเรซิน'],
  P12: ['The 1.5 is taken on the whole capacity (17.24 kmol). Against the 13.79 kmol of thiocyanate actually loaded it is 1.88 times.', 'ค่า 1.5 คิดจากความจุทั้งหมด (17.24 kmol) ถ้าเทียบกับ thiocyanate ที่จับไว้จริง 13.79 kmol จะเป็น 1.88 เท่า'],
};
export const BOOK = { m: 800, M: 58, n: 13.79, V0: 7.66, V: 9.58, D: 1.45, H: 5.8, kgOH: 1.7, molOH: 100, bOH: 1, ncap: 17.24, nOH: 25.87, F: 25.87 };
export function testPoints() {
  const s = size(EX), B = BOOK, t = (id, what, whatTh, value, book, unit) => { const dev = value / book - 1; return { id, what, whatTh, value, book, unit, tol: 0.005, dev, pass: Math.abs(dev) <= 0.005 }; };
  return [
    t('P1', 'Thiocyanate taken up in 2 h', 'Thiocyanate ที่จับใน 2 h', s.m, B.m, 'kg'), t('P2', 'Molar mass of SCN⁻', 'มวลโมลาร์ของ SCN⁻', 32 + 12 + 14, B.M, 'g/mol'), t('P3', 'The same in kmol', 'คิดเป็น kmol', s.n, B.n, 'kmol'),
    t('P4', 'Resin volume if fully loaded', 'ปริมาตรเรซินถ้าใช้ความจุเต็ม', s.V0, B.V0, 'm³'), t('P5', 'Resin volume at 80 % loading', 'ปริมาตรเรซินที่ใช้ความจุ 80 %', s.V, B.V, 'm³'), t('P6', 'Diameter of the 4:1 bed', 'เส้นผ่านศูนย์กลาง ที่สัดส่วน 4:1', s.D, B.D, 'm'), t('P7', 'Height of the bed', 'ความสูงของชั้นเรซิน', s.H, B.H, 'm'),
    t('P8', 'OH⁻ in 100 kg of 4 wt% NaOH', 'OH⁻ ใน NaOH 4 wt% 100 kg', s.kgOH, B.kgOH, 'kg'), t('P9', 'The same in mol', 'คิดเป็น mol', s.molOH, B.molOH, 'mol'), t('P10', 'Strength of the NaOH solution', 'ความเข้มข้นของ NaOH', s.bOH, B.bOH, 'mol/kg'),
    t('P11', 'Capacity of the bed', 'ความจุของชั้นเรซิน', s.ncap, B.ncap, 'kmol'), t('P12', 'OH⁻ for 1.5 equivalents', 'OH⁻ ที่ 1.5 เท่าของความจุ', s.nOH, B.nOH, 'kmol'), t('P13', 'Flow of 4 wt% NaOH for 1 h', 'อัตราการไหลของ NaOH 4 wt% ใน 1 h', s.F, B.F, 't/h'),
  ];
}
