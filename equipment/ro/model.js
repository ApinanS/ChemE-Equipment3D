// Spiral-wound reverse osmosis — Towler & Sinnott (2022) Ex 16.6, pp. 618–620; Table 16.4, p. 618.
// Added by the author, not part of the example: element by element along one pressure vessel with the design equations of the FilmTec manual (2021), Tables 27–28, pp. 111–112.
export const EX = {
  S: 3.5, P: 60, Pp: 2, R: 0.96, J: 0.4, Am: 40, phi: 0.7, W: 50, tgt: 20, n: 3, rec: 1.1,       // wt%, atm, atm, –, m³/m² day, m², –, kg/s, ppm, stages, 10 % allowance for recycle; pp. 618–619
};
// Table 16.4, p. 618, 40 °C: wt% sea salts – atm, and mol NaCl per kg water – atm
export const SEA = [[0, 0], [1, 7.41], [2, 14.88], [3.45, 26.17], [5, 38.96], [7.5, 61.40], [10, 86.46], [15, 146.6], [20, 225.1], [25, 331]];
export const NACL = [[0, 0], [0.01, 0.49], [0.10, 4.76], [0.50, 23.60], [1.0, 48.08], [1.5, 73.93], [2, 101.3], [3, 161.6], [4, 230.5], [5, 309.4]];
const line = (t, x, a, b) => { let i = 1; while (i < t.length - 1 && x > t[i][a]) i++; const p = t[i - 1], q = t[i]; return p[b] + (q[b] - p[b]) * (x - p[a]) / (q[a] - p[a]); };   // straight lines; the last one is continued
export const piSea = w => line(SEA, w, 0, 1), wOf = p => line(SEA, p, 1, 0);
export const piNaCl = w => line(NACL, w / 58.44 * 1000 / (100 - w), 0, 1);

// ---------- the example ----------
export function cascade({ S, R, n }, bulk) {                                                     // basis 100 kg/s of sea water; salt S = kg/s
  const st = []; let s = S, w = 100 - S;
  for (let i = 0; i < n; i++) { const p = s * (1 - R), r = s * R, rw = r / (bulk / 100) - r, W = w - rw; st.push({ p, r, rw, W, c: 100 * p / (p + W), f: 100 * s / (s + w) }); if (W <= 0) return { st, dry: i + 1 }; s = p; w = W; }
  return { st, dry: 0 };
}
export function plant(p, bulk) {
  const c = cascade(p, bulk), l = c.st[c.st.length - 1]; if (c.dry) return { ...c, ok: false };
  const Y = l.W / (100 - p.S), fw = p.W / Y, salt = fw * p.S / (100 - p.S), F = fw + salt, p1 = c.st[0].W * F / 100, q = p1 * p.rec, V = q * 86.4, N = V / (p.Am * p.J);
  return { ...c, ok: true, Y, fw, salt, F, p1, q, V, N, Nt: N * p.n, ppm: l.c * 1e4 };
}

// ---------- author’s part: one pressure vessel, element by element ----------
export const EL = { Q: 7200, rej: 0.9975, S: 37.16, cf: 3.2, P: 800, T: 25, Y: 0.08 };              // test of one sea-water element: gal/day, –, m² (400 ft²), wt% NaCl, psi, °C, recovery; Kucera (2010), Table 4.5, p. 78 and p. 76
const ATM = 1.01325, PSI = 14.5038, GPM = 0.2271247;                                                // bar per atm, psi per bar, m³/h per US gal/min
export const TCF = T => Math.exp((T >= 25 ? 2640 : 3020) * (1 / 298 - 1 / (273 + T)));               // Eqs 53 and 54
export const pf = Y => Math.exp(0.7 * Y);                                                            // Eq 55
export const dpf = q => 0.01 * (q / GPM) ** 1.7 / PSI;                                               // Eq 67, bar; q = mean flow on the feed side, m³/h
const KT = T => (273 + T) / 313 * ATM;                                                               // the table is for 40 °C; scaled with absolute temperature as in Eq 52; atm to bar
export const CAL = (() => {                                                                          // permeability to water and salt from the test
  const e = EL, Qp = e.Q * 3.785412e-3 / 24, J = Qp / e.S * 1000, qf = Qp / e.Y, cp = e.cf * (1 - e.rej), cc = e.cf * (1 - e.Y * (1 - e.rej)) / (1 - e.Y), cav = (e.cf + cc) / 2, cm = cav * pf(e.Y), dp = dpf(qf * (1 - e.Y / 2));
  const ndp = e.P / PSI - dp / 2 - (piNaCl(cm) - piNaCl(cp)) * KT(e.T); return { J, qf, cm, dp, ndp, A: J / ndp, B: cp * J / cm };
})();
export function element(P, c, q, T, FF, Pp) {                                                         // Eqs 47–57 for one element; P in bar abs, c in wt%, q in m³/h; the recovery is found by halving the interval
  const t = TCF(T), k = KT(T), at = Y => { const J = Y * q / EL.S * 1000, x = Math.min(1, CAL.B * t / J); let cp = 0, cc, cm; for (let i = 0; i < 8; i++) { cc = c * (1 - Y * cp / c) / (1 - Y); cm = (c + cc) / 2 * pf(Y); cp = cm * x; } const dp = dpf(q * (1 - Y / 2)), ndp = P - dp / 2 - Pp - (piSea(cm) - piSea(cp)) * k; return { Y, J, cp, cc, cm, dp, ndp, pi: piSea(cm) * k, e: CAL.A * t * FF * ndp - J }; };
  let lo = 0, hi = 0.8; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (at(m).e > 0) lo = m; else hi = m; } return at((lo + hi) / 2);
}
export function vessel(p) {                                                                           // elements in a row: the concentrate of one feeds the next (FilmTec, pp. 19, 111)
  const el = []; let P = p.P * ATM, c = p.S, q = p.qf, qp = 0, sp = 0;
  for (let i = 0; i < p.ne; i++) { const e = element(P, c, q, p.T, p.FF, EX.Pp * ATM), v = q * e.Y; qp += v; sp += v * e.cp; q -= v; c = e.cc; P -= e.dp; el.push({ ...e, P, q, v, cum: sp / qp * 1e4 }); }
  const cp = sp / qp; return { el, qp, Y: qp / p.qf, cp: cp * 1e4, J: qp / (p.ne * EL.S) * 1000, cb: c, qb: q, dp: p.P * ATM - P, R: 1 - cp / p.S, Rm: 1 - cp * qp / (p.S * p.qf), Pg: (p.P - 1) * ATM };
}
export const LIM = { Y: [0.13, 0.16], J: [32, 38], qc: [3.0, 3.4], qf: [14, 16], dp: 3.5, dpe: 1, P: 83, T: 45 };   // FilmTec manual, Table 22, pp. 100–101 (sea water columns); p. 179; p. 103
export const DEF = { S: EX.S, P: EX.P, R: EX.R, phi: EX.phi, J: EX.J, n: EX.n, W: EX.W, rec: EX.rec, Am: EX.Am, qf: 10, T: 25, ne: 6, FF: 1 };
export function live(p = DEF) { const wall = wOf(p.P - EX.Pp), bulk = wall * p.phi, v = vessel(p); return { wall, bulk, b: plant(p, bulk), v, two: v.cp * (1 - p.R) }; }

// ---------- a leaking O-ring, for the probing picture: conductivity along the permeate tube ----------
export function probe(p, k, leak) {                                                                   // k = joint number (after element k); leak in m³/h of feed-side water; samples every 1/5 element, permeate leaves at the concentrate end
  const v = vessel(p), out = []; let q = 0, s = 0; v.el.forEach((e, i) => { for (let j = 0; j < 5; j++) { q += e.v / 5; s += e.v / 5 * e.cp; out.push([i + (j + 1) / 5, s / q * 1e4]); } if (leak && i + 1 === k) { q += leak; s += leak * e.cc; out.push([i + 1.001, s / q * 1e4]); } }); return out;
}

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th];
export const EXPLAIN = {
  R2: ['Table reading. Straight lines between 5.00 wt% (38.96 atm) and 7.50 wt% (61.40 atm) in the book’s own Table 16.4 give 7.12 wt% at 58 atm; the book writes 7.44. The rest of the example is followed from its 5.21 wt%.', 'การอ่านตาราง ลากเส้นตรงระหว่าง 5.00 wt% (38.96 atm) กับ 7.50 wt% (61.40 atm) ใน Table 16.4 ของหนังสือเอง ได้ 7.12 wt% ที่ 58 atm แต่หนังสือเขียน 7.44 จากนั้นตารางนี้เดินตามค่า 5.21 wt% ของหนังสือ'],
  R3: ['Follows from the point above: 70 % of 7.12 wt%.', 'เป็นผลต่อเนื่องจากข้อข้างบน คือ 70 % ของ 7.12 wt%'],
  A5: RND('0.394 wt%, written as 0.39. The printed fraction, 0.14/(0.14 + 61.1), is a slip: it gives 0.23. The answer 0.39 needs the water of the permeate, 35.4, and not that of the retentate, 61.1.', 'ได้ 0.394 wt% เขียนเป็น 0.39 เศษส่วนที่พิมพ์ไว้คือ 0.14/(0.14 + 61.1) พิมพ์ผิด เพราะได้ 0.23 คำตอบ 0.39 ต้องใช้น้ำใน permeate คือ 35.4 ไม่ใช่น้ำใน retentate คือ 61.1'),
};
export function testPoints() {
  const E = EX, t = 0.005, r = 0.02, dP = E.P - E.Pp, wall = wOf(dP), bk = 5.21, d = plant({ ...DEF }, bk), s = d.st, b = ' (from the book’s printed values)', bt = ' (จากค่าที่หนังสือพิมพ์)', nm = i => [`Stage ${i}: `, `ขั้นที่ ${i}: `], P = [
    ['R0', 'Target salt content', 'ปริมาณเกลือเป้าหมาย', E.tgt / 1e4, 0.002, 'wt%', t],
    ['R1', 'Pressure difference across the membrane', 'ผลต่างความดันคร่อมเมมเบรน', dP, 58, 'atm', t],
    ['R2', 'Concentration at the wall, Table 16.4', 'ความเข้มข้นที่ผิวเมมเบรน จาก Table 16.4', wall, 7.44, 'wt%', r],
    ['R3', 'Concentration of the retentate, 70 %', 'ความเข้มข้นของ retentate, 70 %', E.phi * wall, 5.21, 'wt%', r],
    ['R3b', 'Concentration of the retentate' + b, 'ความเข้มข้นของ retentate' + bt, E.phi * 7.44, 5.21, 'wt%', t],
  ], B = [[0.14, 3.36, 61.1, 35.4, 0.39], [0.0056, 0.1344, 2.44, 32.94, 0.017], [0.000224, 0.005376, 0.098, 32.85, 0.00068]], K = 'ABC';
  s.forEach((x, i) => { const [e, h] = nm(i + 1), q = B[i], k = K[i]; P.push([k + 1, e + 'salt in the permeate', h + 'เกลือใน permeate', x.p, q[0], 'kg/s', t], [k + 2, e + 'salt in the retentate', h + 'เกลือใน retentate', x.r, q[1], 'kg/s', t], [k + 3, e + 'water in the retentate', h + 'น้ำใน retentate', x.rw, q[2], 'kg/s', t], [k + 4, e + 'water in the permeate', h + 'น้ำใน permeate', x.W, q[3], 'kg/s', t], [k + 5, e + 'salt content of the permeate', h + 'ความเข้มข้นเกลือใน permeate', x.c, q[4], 'wt%', t]); });
  P.push(['D1', 'Share of the water recovered', 'สัดส่วนน้ำที่ได้', d.Y * 100, 34, '%', t], ['D2', 'Water in the feed', 'น้ำใน feed', d.fw, 147, 'kg/s', t], ['D3', 'Salt in the feed', 'เกลือใน feed', d.salt, 5.33, 'kg/s', t], ['D4', 'Sea water needed', 'น้ำทะเลที่ต้องใช้', d.F, 152, 'kg/s', t],
    ['D5', 'Permeate of stage 1 at full size', 'permeate ขั้นที่ 1 ที่ขนาดจริง', d.p1, 53.8, 'kg/s', t], ['D6', 'With 10 % for recycle', 'เผื่อ recycle 10 %', d.q, 59.2, 'kg/s', t], ['D7', 'The same per day', 'คิดเป็นต่อวัน', d.V, 5114, 'm³/day', t], ['D8', 'Modules in one stage', 'จำนวนโมดูลต่อขั้น', d.N, 320, '–', t], ['D9', 'Modules in three stages', 'จำนวนโมดูลสามขั้น', d.Nt, 960, '–', t]);
  return P.map(([id, what, whatTh, value, book, unit, tol]) => { const dev = (value - book) / book; return { id, what, whatTh, value, book, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
