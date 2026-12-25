// Gas cyclones, Stairmand's method — Towler & Sinnott (2022) Ex 18.2, pp. 771–773; method pp. 767–771; curves of Figs 18.33 (p. 769) and 18.35 (p. 771).
// Added by the author, not part of the example: a second method with Stokes and Euler numbers (Rhodes 2008, pp. 249, 253–255) and uneven flow between the cyclones.
import CH from '../cyclone_charts.json';
export const EX = {
  Q: 4000, T: 150, rhoS: 2500, u: 15, need: 80, N: 4, D: 0.42, mu: 0.023,                              // m³/h, °C, kg/m³, m/s, %, –, m, mN s/m²; pp. 771–772
  size: [[50, 50, 10], [40, 50, 15], [30, 40, 10], [20, 30, 10], [10, 20, 25], [5, 10, 20], [2, 5, 6], [0, 2, 4]],   // µm from, µm to, wt% in the range; p. 771; the coarsest class is taken at 50 µm, as in the book
};
export const STD = { D: 0.203, Q: { HE: 223, HR: 669 }, rho: 2000, mu: 0.018 };                        // conditions of the two curves, p. 769
export const GEO = {                                                                                   // as fractions of the barrel diameter, Fig. 18.32, p. 768
  HE: { a: 0.5, b: 0.2, De: 0.5, S: 0.5, h: 1.5, H: 4, B: 0.375, rt: 0.4 },                            // rt: axis to the centre line of the inlet; tangential inlet, 0.5 − 0.2/2
  HR: { a: 0.75, b: 0.375, De: 0.75, S: 0.875, h: 1.5, H: 4, B: 0.375, rt: 0.6875 },                   // wrap-round inlet outside the barrel, 0.5 + 0.375/2 (author's reading of the figure)
};
export const NUM = { HE: { Eu: 320, Stk: 1.4e-4 }, HR: { Eu: 46, Stk: 6e-3 } };                        // Rhodes (2008), Fig. 9.5, p. 255
const itp = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = t[i - 1], [c, d] = t[i]; return b + (d - b) * (x - a) / (c - a); } return t[t.length - 1][1]; };
export const grade = (kind, x) => itp(CH[kind], x);                                                    // % collected at size x (µm) under the standard conditions
export function phi(psi, r) {                                                                          // Fig. 18.35: straight in r along a curve; between two curves logarithmic, below 0.05 straight in psi
  const S = CH.psi, v = CH.phi.map(c => itp(CH.rt.map((q, i) => [q, c[i]]), r)), p = Math.min(psi, S[S.length - 1]); let i = 1; while (i < S.length - 1 && p > S[i]) i++;
  const t = S[i - 1] ? Math.log(p / S[i - 1]) / Math.log(S[i] / S[i - 1]) : p / S[i]; return v[i - 1] * (v[i] / v[i - 1]) ** t;
}
export const rhoGas = T => 28 / 22.4 * 273 / (273 + T);                                                // nitrogen at 1 atm, as on p. 772
const NV = Math.log(EX.mu / STD.mu) / Math.log(423 / 293);
export const muGas = T => STD.mu * ((273 + T) / 293) ** NV;                                            // power law through the book's two viscosities, 0.018 at 20 °C and 0.023 at 150 °C (author)
export const scale = (kind, D, q, rhoS, mu) => Math.sqrt((D / STD.D) ** 3 * STD.Q[kind] / q * STD.rho / rhoS * mu / STD.mu);   // Eq. 18.23; q in m³/h for one cyclone
export function dp(rho, u1, u2, f, r) { return rho / 203 * (u1 * u1 * (1 + 2 * f * f * (2 * r - 1)) + 2 * u2 * u2); }          // Eq. 18.24, mbar
export function stair(kind, D, q, T, rhoS) {                                                           // one cyclone by Stairmand's method
  const g = GEO[kind], A1 = g.a * g.b * D * D, As = Math.PI * D * g.H * D, psi = 0.005 * As / A1, r = g.rt / (g.De / 2), f = phi(psi, r), u1 = q / 3600 / A1, u2 = q / 3600 / (Math.PI / 4 * (g.De * D) ** 2);
  const s = scale(kind, D, q, rhoS, muGas(T)); return { A1, As, psi, r, f, u1, u2, dp: dp(rhoGas(T), u1, u2, f, r), s, eta: x => grade(kind, x / s), d50: s * itp(CH[kind].map(([a, b]) => [b, a]), 50) };
}
export function stokes(kind, D, q, T, rhoS) {                                                          // the same cyclone with Eqs 9.1, 9.2, 9.21 and 9.22 of Rhodes
  const n = NUM[kind], v = q / 3600 / (Math.PI / 4 * D * D), x50 = Math.sqrt(n.Stk * 18 * muGas(T) * 1e-3 * D / (rhoS * v)) * 1e6; return { v, x50, dp: n.Eu * rhoGas(T) * v * v / 2 / 100, eta: x => { const z = (x / x50) ** 2; return 100 * z / (1 + z); } };
}
export const DEF = { kind: 'HE', Q: EX.Q, N: EX.N, D: EX.D, T: EX.T, rhoS: EX.rhoS, mix: 1, load: 5, un: 0 };
export const shares = (N, un) => Array.from({ length: N }, (_, i) => N > 1 ? 1 + un * (1 - 2 * i / (N - 1)) : 1);     // flow of each cyclone as a share of the mean; even steps from + to −
const mean = ([a, b], k) => (a + b) / 2 * k;
export function live(p = DEF) {
  const q = p.Q / p.N, A = stair(p.kind, p.D, q, p.T, p.rhoS), B = stokes(p.kind, p.D, q, p.T, p.rhoS), row = EX.size.map(c => { const x = mean(c, p.mix), e = A.eta(x), e2 = B.eta(x); return { a: c[0] * p.mix, b: c[1] * p.mix, w: c[2], x, xs: x / A.s, e, got: c[2] * e / 100, out: c[2] * (1 - e / 100), e2 }; });
  const tot = (f) => EX.size.reduce((t, c) => t + c[2] / 100 * f(mean(c, p.mix)), 0), E = tot(A.eta), E2 = tot(B.eta), sh = shares(p.N, p.un), each = sh.map(f => { const s = stair(p.kind, p.D, q * f, p.T, p.rhoS); return { f, u: s.u1, dp: s.dp, E: tot(s.eta) }; });
  const Eu = each.reduce((t, c) => t + c.f * c.E, 0) / p.N, feed = p.load * p.Q / 1000, g = GEO[p.kind];
  return { q, A, B, row, E, E2, each, Eu, feed, lost: feed * (1 - Eu / 100), cOut: p.load * 1000 * (1 - Eu / 100), D15: Math.sqrt(q / 3600 / EX.u / (g.a * g.b)), rho: rhoGas(p.T), mu: muGas(p.T) };
}
export const LIM = { u: [9, 27], uopt: 15, dp: [5, 15], load: 5 };                                    // inlet velocity, Towler p. 770; pressure drop in mbar and dust load in g/m³, Rhodes pp. 254, 256

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th], W = (a, b) => RND(`Written as ${b} instead of ${a}.`, `เขียน ${b} แทน ${a}`);
export const EXPLAIN = {
  A2: W('0.0741', '0.07'), A3: RND('With 0.0741 m² the diameter is 0.861 m; the book goes on from 0.07 m² (next point).', 'ถ้าใช้ 0.0741 m² จะได้ 0.861 m หนังสือคำนวณต่อจาก 0.07 m² (ข้อถัดไป)'),
  S1: W('35.2', '35'), S2: W('31.7', '32'), S3: W('24.6', '25'), S4: W('17.6', '18'), S5: W('10.6', '11'), S6: W('5.28', '5'), S7: W('2.46', '3'), S8: W('0.70', '1'),
  E7: ['Chart reading. The curve of Fig. 18.33a, taken from its drawn line, is at 78 % for 3 µm; the book writes 72, which the curve reaches at about 2.5 µm, the size before rounding.', 'การอ่านกราฟ เส้นใน Fig. 18.33a อยู่ที่ 78 % ที่ 3 µm แต่หนังสือเขียน 72 ซึ่งตรงกับเส้นที่ประมาณ 2.5 µm คือขนาดก่อนปัดเลข'],
  E8: ['Chart reading. The same curve is at about 42 % for 1 µm and 32 % for 0.70 µm; the book writes 10. The curve rises very steeply here, so a reading by eye is uncertain, but 10 % belongs to about 0.16 µm.', 'การอ่านกราฟ เส้นเดียวกันอยู่ที่ประมาณ 42 % ที่ 1 µm และ 32 % ที่ 0.70 µm แต่หนังสือเขียน 10 เส้นช่วงนี้ชันมาก อ่านด้วยตาจึงไม่แน่นอน แต่ค่า 10 % ตรงกับขนาดประมาณ 0.16 µm'],
  T1: ['Mostly from the two finest classes above, which make up 1.6 of the 2.4 points; the other readings add the rest. The conclusion of the example, more than 80 % collected, does not change.', 'ส่วนใหญ่มาจากสองช่วงที่ละเอียดที่สุดข้างบน คือ 1.6 จาก 2.4 จุด ที่เหลือมาจากการอ่านช่วงอื่น ข้อสรุปของโจทย์ที่ว่าเก็บได้เกิน 80 % ไม่เปลี่ยน'],
  P4: ['The book divides 420 − 80/2 by 210. By the definition on p. 770, r_t is the radius of the circle that the centre line of the inlet touches: 210 − 40 = 170 mm, and r_e = 105 mm, so the ratio is 1.62 (1.60 with the standard inlet of 0.2 D). The Live tab uses 1.60. Here the book’s 1.81 is followed.', 'หนังสือหาร 420 − 80/2 ด้วย 210 แต่ตามนิยามหน้า 770 r_t คือรัศมีของวงกลมที่เส้นกลางช่องเข้าสัมผัส คือ 210 − 40 = 170 mm และ r_e = 105 mm อัตราส่วนจึงเป็น 1.62 (1.60 เมื่อช่องเข้ากว้าง 0.2 D ตามมาตรฐาน) แท็บ Live ใช้ 1.60 ส่วนตารางนี้เดินตามค่า 1.81 ของหนังสือ'],
  P9: ['Arithmetic. The book’s own numbers in Eq. 18.24, with φ = 0.9, r_t/r_e = 1.81 and rounded velocities, give 6.2 mbar, not 6.4. With the ratio 1.62 it would be 5.5, and 5.3 without rounding on the way. The Live tab gives 4.9, because its inlet has the standard width of 84 mm instead of 80 mm and the gas enters more slowly.', 'การคำนวณ แทนค่าของหนังสือเองในสมการ 18.24 (φ = 0.9, r_t/r_e = 1.81 และความเร็วที่ปัดแล้ว) ได้ 6.2 mbar ไม่ใช่ 6.4 ถ้าใช้อัตราส่วน 1.62 จะได้ 5.5 และ 5.3 ถ้าไม่ปัดเลขระหว่างทาง แท็บ Live ได้ 4.9 เพราะช่องเข้ากว้าง 84 mm ตามสัดส่วนมาตรฐานแทน 80 mm ก๊าซจึงเข้าช้ากว่า'],
  P10: ['1 mbar is 10.2 mm of water, so 6.4 mbar is 65 mm and 6.2 mbar is 63 mm; the book writes 67.', '1 mbar เท่ากับน้ำ 10.2 mm ดังนั้น 6.4 mbar คือ 65 mm และ 6.2 mbar คือ 63 mm แต่หนังสือเขียน 67'],
};
export const BOOK = { xs: [35, 32, 25, 18, 11, 5, 3, 1], e: [98, 97, 96, 95, 93, 86, 72, 10] };
export function testPoints() {
  const t = 0.005, r = 0.02, E = EX, q = E.Q / E.N, s = scale('HE', E.D, q, E.rhoS, E.mu), A = E.Q / 3600 / E.u, A1 = 0.210 * 0.080, As = Math.PI * 0.420 * 1.680, u1 = q / 3600 / A1, A2 = Math.PI / 4 * 0.21 ** 2, u2 = q / 3600 / A2, psi = 0.005 * As / A1, rr = (420 - 40) / 210, P9 = dp(0.81, 16.5, 8.0, 0.9, 1.81);
  const P = [
    ['A1', 'Gas flow', 'อัตราการไหลของก๊าซ', E.Q / 3600, 1.11, 'm³/s', t], ['A2', 'Inlet area at 15 m/s', 'พื้นที่ช่องเข้าที่ 15 m/s', A, 0.07, 'm²', t], ['A3', 'Diameter of a single cyclone', 'เส้นผ่านศูนย์กลางถ้าใช้ตัวเดียว', Math.sqrt(A / 0.1), 0.84, 'm', t], ['A3b', 'Diameter from the printed area', 'เส้นผ่านศูนย์กลางจากพื้นที่ที่หนังสือพิมพ์', Math.sqrt(0.07 / 0.1), 0.84, 'm', t],
    ['A4', 'Density of nitrogen at 150 °C', 'ความหนาแน่นของไนโตรเจนที่ 150 °C', rhoGas(E.T), 0.81, 'kg/m³', t], ['A5', 'Scaling factor, Eq. 18.23', 'scaling factor จากสมการ 18.23', s, 1.42, '–', t],
  ];
  E.size.forEach((c, i) => { const n = i ? `${c[0]}–${c[1]} µm` : '>50 µm'; P.push([`S${i + 1}`, `Scaled size, ${n}`, `ขนาดที่ปรับแล้ว ${n}`, mean(c, 1) / s, BOOK.xs[i], 'µm', t]); });
  E.size.forEach((c, i) => P.push([`E${i + 1}`, `Share collected at ${BOOK.xs[i]} µm, Fig. 18.33a`, `สัดส่วนที่เก็บได้ที่ ${BOOK.xs[i]} µm จาก Fig. 18.33a`, grade('HE', BOOK.xs[i]), BOOK.e[i], '%', r]));
  P.push(['T1', 'Total collected', 'เก็บได้ทั้งหมด', E.size.reduce((a, c, i) => a + c[2] / 100 * grade('HE', BOOK.xs[i]), 0), 88.7, '%', r], ['T1b', 'Total from the printed efficiencies', 'เก็บได้ทั้งหมดจากค่าที่หนังสือพิมพ์', E.size.reduce((a, c, i) => a + c[2] * BOOK.e[i] / 100, 0), 88.7, '%', t],
    ['P1', 'Inlet area, 210 × 80 mm', 'พื้นที่ช่องเข้า 210 × 80 mm', A1 * 1e6, 16800, 'mm²', t], ['P2', 'Inner surface', 'พื้นที่ผิวด้านใน', As, 2.218, 'm²', t], ['P3', 'Parameter ψ', 'พารามิเตอร์ ψ', psi, 0.66, '–', t], ['P4', 'Ratio r_t/r_e, worked as in the book', 'อัตราส่วน r_t/r_e คิดแบบหนังสือ', rr, 1.81, '–', t], ['P5', 'Factor φ, Fig. 18.35', 'ตัวประกอบ φ จาก Fig. 18.35', phi(0.66, 1.81), 0.9, '–', r],
    ['P6', 'Inlet velocity', 'ความเร็วที่ช่องเข้า', u1, 16.5, 'm/s', t], ['P7', 'Area of the outlet tube', 'พื้นที่ท่อออก', A2 * 1e6, 34636, 'mm²', t], ['P8', 'Velocity in the outlet tube', 'ความเร็วในท่อออก', u2, 8.0, 'm/s', t], ['P9', 'Pressure drop, Eq. 18.24', 'ความดันลดจากสมการ 18.24', P9, 6.4, 'mbar', t], ['P10', 'The same in mm of water', 'คิดเป็นความสูงน้ำ', P9 * 10.197, 67, 'mm', t]);
  return P.map(([id, what, whatTh, value, book, unit, tol]) => { const dev = (value - book) / book; return { id, what, whatTh, value, book, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
