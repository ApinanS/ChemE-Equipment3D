// Gasketed plate heat exchanger — Towler & Sinnott (2022) Ex 19.13, pp. 916–918, with the duty of Ex 19.1, p. 858.
// Method §19.12.1, pp. 913–916: Eq 19.56 (film coefficient), Eq 19.57 with jf = 0.6 Re^-0.3 (channel friction), Eq 19.58 (ports), Fig 19.58 (Ft).
// Added by the author, not part of the example: effective plates counted as total less two (the book's own rule, p. 915), outlet temperatures by an energy balance.
import CH from '../phe_charts.json' with { type: 'json' };         // Fig 19.58, curve 1.1

export const EX = {
  mM: 100000, T1: 95, T2: 40, t1: 25, t2: 40, Q: 4340e3, mW: 68.9,  // kg/h, °C, W, kg/s, p. 916
  cpM: 2840, cpW: 4200,                                             // J/kg°C, Ex 19.1, p. 858
  rM: 750, rW: 995, muM: 0.34e-3, muW: 0.8e-3, PrM: 5.1, PrW: 5.7, kM: 0.19, kW: 0.59,   // viscosity 0.34 as used on p. 917 (the table on p. 916 prints 3.4)
  Uas: 2000, FtB: 0.96, Ap: 0.75, L: 1.5, W: 0.5, gap: 3e-3, tw: 0.75e-3, kPl: 21, hfM: 10000, hfW: 6000, dp: 0.1, n1: 48, n2: 60,
};
export function ftChart(ntu) { const [X, Y] = CH.ft_1_1; if (ntu <= X[0]) return Y[0]; if (ntu >= X[X.length - 1]) return Y[Y.length - 1]; let i = 1; while (X[i] < ntu) i++; return Y[i - 1] + (ntu - X[i - 1]) / (X[i] - X[i - 1]) * (Y[i] - Y[i - 1]); }
export const lmtd = (T1, T2, t1, t2) => { const a = T1 - t2, b = T2 - t1; return Math.abs(a - b) < 1e-9 ? a : (a - b) / Math.log(a / b); };

// one stream: m kg/s, properties, n channels
function side(m, r, mu, Pr, k, n, g) {
  const Af = g.gap * g.W, de = 2 * g.gap, u = m / r / Af / n, Re = r * u * de / mu, Nu = 0.26 * Re ** 0.65 * Pr ** 0.4, h = Nu * k / de;
  const jf = 0.6 * Re ** -0.3, dPp = 8 * jf * (g.L / de) * r * u * u / 2, up = m / r / (Math.PI * g.dp ** 2 / 4), dPt = 1.3 * r * up * up / 2;
  return { u, Re, Nu, h, jf, dPp, up, dPt, dP: dPp + dPt };
}
export function rate(n, g = EX) {
  const M = side(g.mM / 3600, g.rM, g.muM, g.PrM, g.kM, n, g), W = side(g.mW, g.rW, g.muW, g.PrW, g.kW, n, g);
  const res = { filmM: 1 / M.h, foulM: g.RM ?? 1 / g.hfM, plate: g.tw / g.kPl, foulW: g.RW ?? 1 / g.hfW, filmW: 1 / W.h };
  return { M, W, res, U: 1 / Object.values(res).reduce((a, b) => a + b, 0) };
}
export function book(g = EX) {
  const lm = lmtd(g.T1, g.T2, g.t1, g.t2), NTU = (g.T1 - g.T2) / lm, A = g.Q / (g.Uas * g.FtB * lm), N = A / g.Ap;
  return { lm, NTU, Ft: ftChart(NTU), A, N, a: rate(g.n1, g), b: rate(g.n2, g), Ureq: g.Uas * g.n1 / g.n2, Af: g.gap * g.W, de: 2 * g.gap };
}
export function bookChain() {                                       // recomputed from the numbers the book prints
  const nu = (Re, Pr) => 0.26 * Re ** 0.65 * Pr ** 0.4, U = (a, b) => 1 / (1 / a + 1e-4 + 0.75e-3 / 21 + 1 / b + 1 / 6000), f = (j, r, u) => 8 * j * (1.5 / 6e-3) * r * u * u / 2, p = (r, u) => 1.3 * r * u * u / 2;
  return { A: 4340e3 / (2000 * 0.96 * 31), NuM: nu(6750, 5.1), NuW: nu(7164, 5.7), Ua: U(4870, 16439), hMb: nu(5400, 5.1) * 0.19 / 6e-3, hWb: nu(5746, 5.7) * 0.59 / 6e-3, Ub: U(4215, 14244),
    jfW: 0.6 * 5501 ** -0.3, dPpM: f(0.046, 750, 0.41), dPpW: f(0.045, 995, 0.77), dPtM: p(750, 4.72), dPtW: p(995, 8.88) };
}
// Author's check: heat transfer plates = total less two (p. 915)
export function areaCheck(n = EX.n2) { const b = book(), A = (2 * n + 1 - 2) * EX.Ap, need = EX.Q / (A * EX.FtB * b.lm); return { A, need, have: rate(n).U, margin: rate(n).U / need - 1 }; }
export const packA = (n, gap = EX.gap) => (2 * n + 1) * EX.tw + 2 * n * gap;                      // plate pack between the end plates, m

// Live panel. p: n (channels per stream), gap m, mM kg/h, mW kg/s, RM, RW m²°C/W, kPl, dp m
export function live(p) {
  const g = { ...EX, ...p }, r = rate(g.n, g), plates = 2 * g.n + 1, A = (plates - 2) * g.Ap, Cm = g.mM / 3600 * g.cpM, Cw = g.mW * g.cpW, R = Cm / Cw;
  let Ft = EX.FtB, T2, t2, lm, NTU;
  for (let i = 0; i < 12; i++) {                                    // counter-flow energy balance with UA·Ft; Ft from Fig 19.58 at the NTU that results
    const N = r.U * A * Ft / Cm, e = Math.exp(-N * (1 - R)), eff = Math.abs(1 - R) < 1e-9 ? N / (1 + N) : (1 - e) / (1 - R * e);
    T2 = g.T1 - eff * (g.T1 - g.t1); t2 = g.t1 + R * (g.T1 - T2); lm = lmtd(g.T1, T2, g.t1, t2); NTU = Math.max(g.T1 - T2, t2 - g.t1) / lm; Ft = ftChart(NTU);
  }
  const Q = Cm * (g.T1 - T2), sum = 1 / r.U, share = Object.fromEntries(Object.entries(r.res).map(([k, x]) => [k, x / sum])), top = Object.entries(r.res).sort((a, b) => b[1] - a[1])[0][0];
  const Uneed = EX.Q / (A * EX.FtB * lmtd(EX.T1, EX.T2, EX.t1, EX.t2));
  return { ...r, plates, A, Q, T2, t2, lm, NTU, Ft, share, top, Uclean: 1 / (r.res.filmM + r.res.plate + r.res.filmW), Uneed, pack: packA(g.n, g.gap),
    ok: { dp: Math.max(r.M.dP, r.W.dP) <= 3e5, ntu: NTU <= 4, port: Math.max(r.M.up, r.W.up) <= EX.mW / EX.rW / (Math.PI * EX.dp ** 2 / 4) + 1e-9, tm: Math.abs(T2 - EX.T2) <= 10 && Math.abs(t2 - EX.t2) <= 10 } };
}
export const DEF = { n: EX.n2, gap: EX.gap, mM: EX.mM, mW: EX.mW, RM: 1 / EX.hfM, RW: 1 / EX.hfW, kPl: EX.kPl, dp: EX.dp };

const RND = ['Rounding in the book.', 'หนังสือปัดเลข'];
const ex = (en, th) => [`${RND[0]} ${en}`, `${RND[1]} ${th}`];
const UM = ['It carries the methanol velocity as 0.51 m/s instead of 0.5144.', 'ใช้ความเร็วเมทานอล 0.51 m/s แทน 0.5144'];
export const EXPLAIN = {
  P1: ex('30.79 °C is printed as 31 °C and carried on.', '30.79 °C พิมพ์เป็น 31 °C และใช้ต่อทั้งข้อ'),
  P2: ex('1.787 is printed as 1.8.', '1.787 พิมพ์เป็น 1.8'),
  P4: ex('The area uses the rounded 31 °C. With 31 °C it is 72.92 (P4b).', 'พื้นที่คิดจาก 31 °C ที่ปัดแล้ว ถ้าใช้ 31 °C จะได้ 72.92 (P4b)'),
  P5: ex('Follows from the area. The book takes 97 plates, an odd number, which gives equal channels for both streams.', 'เป็นผลจากพื้นที่ หนังสือเลือก 97 แผ่น ซึ่งเป็นเลขคี่ จึงได้จำนวนช่องเท่ากันสองสาย'),
  P8: ex(...UM), P9: ex(...UM), P10: ex(UM[0] + ' With Re 6750 it is 153.8 (P10b).', UM[1] + ' ถ้าใช้ Re 6750 จะได้ 153.8 (P10b)'), P11: ex(...UM),
  P18: ex('It scales the rounded 6750 by 48/60, which gives 5400 exactly; without rounding it is 5447.', 'คูณค่าที่ปัดแล้ว 6750 ด้วย 48/60 ได้ 5400 พอดี ถ้าไม่ปัดจะได้ 5447'),
  P21: ex('It follows from Re 5400; from that value it is 4214 (P21b).', 'เป็นผลจาก Re 5400 ถ้าใช้ค่านั้นได้ 4214 (P21b)'),
  P24: ['Passes. The book’s check scales the assumed 2000 W/m²°C by channels, 48/60. Counting only the plates that transfer heat (119 of 121), as p. 915 says, the duty needs 1645 W/m²°C.', 'ผ่าน หนังสือตรวจโดยคูณค่าสมมติ 2000 W/m²°C ด้วยสัดส่วนช่อง 48/60 ถ้านับเฉพาะแผ่นที่ถ่ายเทความร้อน (119 จาก 121) ตามหน้า 915 ภาระนี้ต้องใช้ 1645 W/m²°C'],
  P25: ex('From its own Re 5400 the factor is 0.0455, printed as 0.046; from the unrounded 5447 it is 0.0454.', 'ถ้าใช้ Re 5400 ของหนังสือจะได้ 0.0455 พิมพ์เป็น 0.046 ถ้าใช้ 5447 ที่ไม่ปัดจะได้ 0.0454'),
  P26: ex('It uses jf 0.046 and 0.41 m/s. From those it is 5799 (P26b).', 'ใช้ jf 0.046 กับ 0.41 m/s ถ้าใช้ค่าเหล่านั้นได้ 5799 (P26b)'),
  P30: ['The book puts Re 5501 in this formula although it has just found 5746; 5746 gives 0.0447. It prints 0.045.', 'หนังสือแทน Re 5501 ในสูตรนี้ ทั้งที่เพิ่งคำนวณได้ 5746 ซึ่งให้ 0.0447 แล้วพิมพ์ 0.045'],
  P31: ex('It uses jf 0.045. From the printed values it is 26,547 (P31b).', 'ใช้ jf 0.045 ถ้าใช้ค่าที่พิมพ์ได้ 26,547 (P31b)'),
  P32: ['The book uses a port area of 0.0078 m² here, but 0.00785 m² for the methanol port of the same size.', 'ตรงนี้หนังสือใช้พื้นที่รู 0.0078 m² แต่ใช้ 0.00785 m² กับรูเมทานอลที่ขนาดเท่ากัน'],
  P33: ['Follows from P32, squared.', 'เป็นผลจาก P32 ยกกำลังสอง'],
  P34: ['Sum of P31 and P33.', 'ผลรวมของ P31 และ P33'],
  P30b: ex('Re 5501 gives 0.0453, printed as 0.045.', 'Re 5501 ให้ 0.0453 พิมพ์เป็น 0.045'),
};
export function testPoints() {
  const d = book(), c = bookChain(), t = 0.005, r = 0.02, a = d.a, b = d.b, m = 'methanol', w = 'water', mt = 'เมทานอล', wt = 'น้ำ';
  const P = [
    ['P1', 'Log mean temperature difference', 'ผลต่างอุณหภูมิเฉลี่ยแบบ log', d.lm, 31, '°C', t],
    ['P2', 'Number of transfer units', 'NTU', d.NTU, 1.8, '–', t],
    ['P3', 'Correction factor Ft (Fig 19.58)', 'Ft (กราฟ 19.58)', d.Ft, 0.96, '–', r],
    ['P4', 'Area required at U 2000', 'พื้นที่ที่ต้องใช้เมื่อ U 2000', d.A, 72.92, 'm²', t],
    ['P5', 'Number of plates, first trial', 'จำนวนแผ่น รอบแรก', d.N, 97, '–', t],
    ['P6', 'Channel cross-section', 'พื้นที่หน้าตัดช่อง', d.Af, 0.0015, 'm²', t],
    ['P7', 'Hydraulic mean diameter', 'hydraulic mean diameter', d.de * 1000, 6, 'mm', t],
    ['P8', `Channel velocity, ${m}, 48 channels`, `ความเร็วในช่อง ${mt} 48 ช่อง`, a.M.u, 0.51, 'm/s', t],
    ['P9', `Reynolds number, ${m}, 48 channels`, `Reynolds number ${mt} 48 ช่อง`, a.M.Re, 6750, '–', t],
    ['P10', `Nusselt number, ${m}, 48 channels`, `Nusselt number ${mt} 48 ช่อง`, a.M.Nu, 153.8, '–', t],
    ['P11', `Film coefficient, ${m}, 48 channels`, `สัมประสิทธิ์ฟิล์ม ${mt} 48 ช่อง`, a.M.h, 4870, 'W/m²°C', t],
    ['P12', `Channel velocity, ${w}, 48 channels`, `ความเร็วในช่อง ${wt} 48 ช่อง`, a.W.u, 0.96, 'm/s', t],
    ['P13', `Reynolds number, ${w}, 48 channels`, `Reynolds number ${wt} 48 ช่อง`, a.W.Re, 7164, '–', t],
    ['P14', `Nusselt number, ${w}, 48 channels`, `Nusselt number ${wt} 48 ช่อง`, a.W.Nu, 167.2, '–', t],
    ['P15', `Film coefficient, ${w}, 48 channels`, `สัมประสิทธิ์ฟิล์ม ${wt} 48 ช่อง`, a.W.h, 16439, 'W/m²°C', t],
    ['P16', 'Overall coefficient, 97 plates', 'U รวม 97 แผ่น', a.U, 1759, 'W/m²°C', t],
    ['P17', `Channel velocity, ${m}, 60 channels`, `ความเร็วในช่อง ${mt} 60 ช่อง`, b.M.u, 0.41, 'm/s', t],
    ['P18', `Reynolds number, ${m}, 60 channels`, `Reynolds number ${mt} 60 ช่อง`, b.M.Re, 5400, '–', t],
    ['P19', `Channel velocity, ${w}, 60 channels`, `ความเร็วในช่อง ${wt} 60 ช่อง`, b.W.u, 0.77, 'm/s', t],
    ['P20', `Reynolds number, ${w}, 60 channels`, `Reynolds number ${wt} 60 ช่อง`, b.W.Re, 5746, '–', t],
    ['P21', `Film coefficient, ${m}, 60 channels`, `สัมประสิทธิ์ฟิล์ม ${mt} 60 ช่อง`, b.M.h, 4215, 'W/m²°C', t],
    ['P22', `Film coefficient, ${w}, 60 channels`, `สัมประสิทธิ์ฟิล์ม ${wt} 60 ช่อง`, b.W.h, 14244, 'W/m²°C', t],
    ['P23', 'Overall coefficient, 121 plates', 'U รวม 121 แผ่น', b.U, 1640, 'W/m²°C', t],
    ['P24', 'Overall coefficient required, by channels', 'U ที่ต้องใช้ คิดตามจำนวนช่อง', d.Ureq, 1600, 'W/m²°C', t],
    ['P25', `Friction factor jf, ${m}`, `jf ${mt}`, b.M.jf, 0.046, '–', t],
    ['P26', `Channel pressure drop, ${m}`, `ความดันลดในช่อง ${mt}`, b.M.dPp, 5799, 'N/m²', t],
    ['P27', `Port velocity, ${m}`, `ความเร็วในรูพอร์ต ${mt}`, b.M.up, 4.72, 'm/s', t],
    ['P28', `Port pressure loss, ${m}`, `ความดันลดที่พอร์ต ${mt}`, b.M.dPt, 10860, 'N/m²', t],
    ['P29', `Total pressure drop, ${m}`, `ความดันลดรวม ${mt}`, b.M.dP, 16659, 'N/m²', t],
    ['P30', `Friction factor jf, ${w}`, `jf ${wt}`, b.W.jf, 0.045, '–', t],
    ['P31', `Channel pressure drop, ${w}`, `ความดันลดในช่อง ${wt}`, b.W.dPp, 26547, 'N/m²', t],
    ['P32', `Port velocity, ${w}`, `ความเร็วในรูพอร์ต ${wt}`, b.W.up, 8.88, 'm/s', t],
    ['P33', `Port pressure loss, ${w}`, `ความดันลดที่พอร์ต ${wt}`, b.W.dPt, 50999, 'N/m²', t],
    ['P34', `Total pressure drop, ${w}`, `ความดันลดรวม ${wt}`, b.W.dP, 77546, 'N/m²', t],
    ['P4b', 'Area from the printed 31 °C', 'พื้นที่จาก 31 °C ที่พิมพ์', c.A, 72.92, 'm²', t],
    ['P10b', `Nu, ${m}, from the printed Re 6750`, `Nu ${mt} จาก Re 6750 ที่พิมพ์`, c.NuM, 153.8, '–', t],
    ['P14b', `Nu, ${w}, from the printed Re 7164`, `Nu ${wt} จาก Re 7164 ที่พิมพ์`, c.NuW, 167.2, '–', t],
    ['P16b', 'U from the printed 4870 and 16,439', 'U จาก 4870 และ 16,439 ที่พิมพ์', c.Ua, 1759, 'W/m²°C', t],
    ['P21b', `Film coefficient, ${m}, from the printed Re 5400`, `สัมประสิทธิ์ฟิล์ม ${mt} จาก Re 5400 ที่พิมพ์`, c.hMb, 4215, 'W/m²°C', t],
    ['P22b', `Film coefficient, ${w}, from the printed Re 5746`, `สัมประสิทธิ์ฟิล์ม ${wt} จาก Re 5746 ที่พิมพ์`, c.hWb, 14244, 'W/m²°C', t],
    ['P23b', 'U from the printed 4215 and 14,244', 'U จาก 4215 และ 14,244 ที่พิมพ์', c.Ub, 1640, 'W/m²°C', t],
    ['P26b', `Channel pressure drop, ${m}, from the printed jf and velocity`, `ความดันลดในช่อง ${mt} จาก jf และความเร็วที่พิมพ์`, c.dPpM, 5799, 'N/m²', t],
    ['P28b', `Port loss, ${m}, from the printed 4.72 m/s`, `ความดันลดที่พอร์ต ${mt} จาก 4.72 m/s ที่พิมพ์`, c.dPtM, 10860, 'N/m²', t],
    ['P30b', `jf, ${w}, from the printed Re 5501`, `jf ${wt} จาก Re 5501 ที่พิมพ์`, c.jfW, 0.045, '–', t],
    ['P31b', `Channel pressure drop, ${w}, from the printed jf and velocity`, `ความดันลดในช่อง ${wt} จาก jf และความเร็วที่พิมพ์`, c.dPpW, 26547, 'N/m²', t],
    ['P33b', `Port loss, ${w}, from the printed 8.88 m/s`, `ความดันลดที่พอร์ต ${wt} จาก 8.88 m/s ที่พิมพ์`, c.dPtW, 50999, 'N/m²', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
