// Forced-draft air-cooled exchanger — Towler & Sinnott (2022) Ex 19.14, pp. 926–929, with the duty of Ex 19.1, p. 858.
// Method §19.16, pp. 924–926: Eq 19.2 (overall coefficient), Eq 19.59 and 19.63 (air side), Eq 19.11 (tube side), Eq 19.64 (bundle area), Eq 19.65 (fan power), Eq 19.8 (Ft).
// Added by the author, not part of the example: effect of face velocity on the air side, stopped fans, outlet temperature by an energy balance.
export const EX = {
  mM: 100000, T1: 95, T2: 40, Q: 4340e3, cpM: 2840, rM: 750, muM: 0.34e-3, PrM: 5.1, kM: 0.19,          // kg/h, °C, W; p. 926 (cp from Ex 19.1, p. 858)
  do: 25.4e-3, di: 22.1e-3, kw: 55, hfi: 5000, ho: 600, u0: 1.5, L: 18, L6: 6, pt: 76.2e-3,              // pp. 926–927
  Ta: 34, uf: 2.5, dPb: 150, etaF: 0.7, etaM: 0.95, rA: 1.15, cpA: 1000, cost: 0.06, FtA: 0.9, FtB: 0.95, // pp. 927–929
  N1: 67, bk1: 5, nt1: 168, n2: 3, N2: 150,                                                             // first trial 5 × 67 tubes; final design 3 coolers × 150 tubes
  ra: 1.13, mua: 1.9e-5, ka: 0.0272, Pra: 0.7, Ef: 0.9, hdf: 5000, AfAo: 20, hfAv: 32,                   // air at 40 °C and fin data, p. 924
};
export const lmtd = (T1, T2, t1, t2) => { const a = T1 - t2, b = T2 - t1; return Math.abs(a - b) < 1e-9 ? a : (a - b) / Math.log(a / b); };
export const Ft = (R, S) => { const r = Math.hypot(R, 1), a = (1 - S) / (1 - R * S), A = 2 - S * (R + 1 - r), B = 2 - S * (R + 1 + r); return a <= 0 || B <= 0 ? NaN : r * Math.log(a) / ((R - 1) * Math.log(A / B)); };   // Eq 19.8
export const ai = Math.PI * EX.di ** 2 / 4, aT = Math.PI * EX.do * EX.L;                                 // bore of one tube; outside area of one 18 m tube
export function tube(u) { const Re = EX.rM * u * EX.di / EX.muM, Nu = 0.023 * Re ** 0.8 * EX.PrM ** 0.33; return { u, Re, Nu, h: Nu * EX.kM / EX.di }; }   // Eq 19.11
export function res(ho, hi, Rf = 1 / EX.hfi) { const k = EX.do / EX.di; return { air: 1 / ho, wall: EX.do * Math.log(k) / (2 * EX.kw), film: k / hi, foul: k * Rf }; }              // Eq 19.2
export const U = r => 1 / Object.values(r).reduce((a, b) => a + b, 0);
export function fin(uf) {                                            // fin coefficient from Eqs 19.61 and 19.62, p. 924
  const Re = EX.ra * uf * EX.do / EX.mua, c = EX.Pra ** 0.33, n1 = 0.28 * Re ** 0.6 * c, n2 = 0.104 * Re ** 0.681 * c, k = EX.ka / EX.do;
  return { Re, n1, n2, h1: n1 * k, h2: n2 * k, hf: (n1 + n2) / 2 * k };
}
export const ho59 = hf => EX.AfAo / (1 / (EX.Ef * hf) + 1 / EX.hdf);  // Eq 19.59 with the numbers of p. 924
export const hoAt = uf => EX.ho * ho59(fin(uf).hf) / ho59(fin(EX.uf).hf);                                  // author: the book’s 600 scaled with face velocity
const fanW = (uf, Ab, dP) => uf * Ab * dP / EX.etaF;                  // Eq 19.65

export function book() {
  const E = EX, t0 = tube(E.u0), r0 = res(E.ho, t0.h), U0 = U(r0), lm0 = lmtd(E.T1, E.T2, E.Ta, E.Ta), A0 = E.Q / (U0 * E.FtA * lm0), a6 = Math.PI * E.do * E.L6, q = E.mM / 3600 / E.rM;
  const AbA = E.L * E.pt * E.N1, WA = fanW(E.uf, AbA, E.dPb), ta = tube(q / E.nt1 / ai), Ua = U(res(E.ho, ta.h)), Aa = E.Q / (Ua * E.FtA * lm0), dtA = E.Q / (E.uf * AbA * E.rA * E.cpA);
  const Ab = E.L * E.pt * E.N2, V = E.n2 * E.uf * Ab, dt = E.Q / (V * E.rA * E.cpA), R = (E.T1 - E.T2) / dt, S = dt / (E.T1 - E.Ta), lm = lmtd(E.T1, E.T2, E.Ta, E.Ta + dt), tb = tube(q / (E.n2 * E.N2 / 2) / ai), Ub = U(res(E.ho, tb.h)), A = E.Q / (Ub * E.FtB * lm), W = fanW(E.uf, Ab, E.dPb);
  return { t0, r0, U0, lm0, A0, a6, q, AbA, WA, ta, Ua, Aa, dtA, Ab, V, dt, R, S, Ft: Ft(R, S), lm, tb, Ub, A, W, n6: A0 / a6, n18: A0 / a6 / 3, nA: Aa / a6, tot: E.n2 * W / E.etaM, f: fin(E.uf), ho: ho59(E.hfAv) };
}

// live panel. n coolers, N tubes per bank, bk banks, uf m/s, Ta °C, mM kg/h, Rf m²°C/W, fans running in each bay (of 3)
export const DEF = { n: EX.n2, N: EX.N2, bk: 1, uf: EX.uf, Ta: EX.Ta, mM: EX.mM, Rf: 1 / EX.hfi, fans: 3 };
export function live(p = DEF) {
  const E = EX, Nt = p.n * p.N * p.bk, npass = Math.ceil(Nt / (p.np ?? 2)), m = p.mM / 3600, t = tube(m / E.rM / npass / ai), ho = hoAt(p.uf), r = res(ho, t.h, p.Rf), Uo = U(r), on = p.fans / 3;
  const Ab = E.L * E.pt * p.N, A = Nt * aT, V = p.n * Ab * p.uf * on, Ca = V * E.rA * E.cpA, Cm = m * E.cpM, Q = E.Q * p.mM / E.mM, dt = Q / Ca, t2 = p.Ta + dt;
  const ok = p.Ta < E.T2 && t2 < E.T1, R = (E.T1 - E.T2) / dt, S = dt / (E.T1 - p.Ta), F = ok ? Ft(R, S) : NaN, lm = ok ? lmtd(E.T1, E.T2, p.Ta, t2) : NaN, Areq = Q / (Uo * F * lm);
  const dP = E.dPb * (p.uf / E.uf) ** 2, W = fanW(p.uf, Ab, dP) * on, tot = p.n * W / E.etaM;                // author: pressure drop with the square of velocity
  // outlet temperature: the exchanger of Eq 19.8 solved for the methanol outlet; the part of the tubes over a stopped fan is left out
  const C = Cm / Ca, NTU = Uo * A * on / Cm, q = Math.hypot(1, C), eff = 2 / (1 + C + q / Math.tanh(NTU * q / 2)), To = E.T1 - eff * (E.T1 - p.Ta), to = p.Ta + C * (E.T1 - To);
  const share = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v * Uo]));
  return { Nt, npass, t, ho, U: Uo, r, share, Ab, A, V, dt, F, lm, Areq, Nreq: Areq / on / aT, ok: ok && isFinite(Areq), dP, W, tot, cost: tot / 1000 * E.cost, NTU, C, To, to, Q: Cm * (E.T1 - To) };
}

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th];
export const EXPLAIN = {
  P1: ['Passes. 1.5 m/s is only a starting guess; the real velocity in both designs is far lower (P20, P31).', 'ผ่าน 1.5 m/s เป็นค่าสมมติตอนเริ่มต้น ความเร็วจริงของทั้งสองแบบต่ำกว่านี้มาก (P20, P31)'],
  P8: ['Passes. No air temperature rise yet: both ends use 34 °C.', 'ผ่าน ตรงนี้ยังไม่คิดว่าอากาศร้อนขึ้น จึงใช้ 34 °C ทั้งสองปลาย'],
  P27: ['Passes. This is the rise that makes the book reject the first design: the approach at the cold end is only 6 °C.', 'ผ่าน ค่านี้ทำให้หนังสือไม่รับแบบแรก เพราะปลายเย็นมีผลต่างอุณหภูมิเพียง 6 °C'],
  P32: ['Passes. The book reads about 0.95; here it is computed from Eq. 19.8, the equation behind the chart.', 'ผ่าน หนังสืออ่านได้ประมาณ 0.95 ที่นี่คำนวณจากสมการ 19.8 ซึ่งเป็นสมการของกราฟนั้น'],
  P44: ['The numbers the book puts into Eq. 19.59 give 573; it writes “about 600” and uses 600 from then on, and so does this page.', 'ตัวเลขที่หนังสือแทนในสมการ 19.59 ให้ 573 แต่หนังสือเขียนว่าประมาณ 600 และใช้ 600 ต่อทั้งข้อ หน้านี้จึงใช้ 600 ด้วย'],
};
export function testPoints() {
  const d = book(), E = EX, t = 0.005, r = 0.02, W2 = 'W/m²°C', a = ' (first design)', at = ' (แบบแรก)', f = ' (final design)', ft = ' (แบบสุดท้าย)';
  const P = [
    ['P1', 'Tube-side Reynolds number at 1.5 m/s', 'Reynolds number ในท่อที่ 1.5 m/s', d.t0.Re, 73.1e3, '–', t],
    ['P2', 'Tube-side Nusselt number', 'Nusselt number ในท่อ', d.t0.Nu, 306.5, '–', t],
    ['P3', 'Inside coefficient at 1.5 m/s', 'สัมประสิทธิ์ในท่อที่ 1.5 m/s', d.t0.h, 2635, W2, t],
    ['P4', 'Wall term of Eq 19.2, as a coefficient', 'พจน์ผนังท่อในสมการ 19.2', 1 / d.r0.wall, 31120, W2, t],
    ['P5', 'Inside film term, on the outside area', 'พจน์ฟิล์มในท่อ คิดบนผิวนอก', 1 / d.r0.film, 2292, W2, t],
    ['P6', 'Inside fouling term, on the outside area', 'พจน์คราบในท่อ คิดบนผิวนอก', 1 / d.r0.foul, 4350, W2, t],
    ['P7', 'Overall coefficient, first estimate', 'U ประมาณครั้งแรก', d.U0, 423, W2, t],
    ['P8', 'Log mean temperature difference, air at 34 °C', 'ผลต่างอุณหภูมิเฉลี่ยแบบ log อากาศ 34 °C', d.lm0, 23.7, '°C', t],
    ['P9', 'Mean temperature difference with Ft 0.9', 'ผลต่างอุณหภูมิเมื่อ Ft 0.9', E.FtA * d.lm0, 21.3, '°C', t],
    ['P10', 'Bare tube area required', 'พื้นที่ท่อเปล่าที่ต้องใช้', d.A0, 481.7, 'm²', t],
    ['P11', 'Area of one 6 m tube', 'พื้นที่ท่อยาว 6 m หนึ่งท่อ', d.a6, 0.479, 'm²', t],
    ['P12', 'Number of 6 m tubes', 'จำนวนท่อยาว 6 m', d.n6, 1006, '–', t],
    ['P13', 'Number of 18 m tubes', 'จำนวนท่อยาว 18 m', d.n18, 335, '–', t],
    ['P14', 'Bundle area' + a, 'พื้นที่ bundle' + at, d.AbA, 91.9, 'm²', t],
    ['P15', 'Air flow' + a, 'อัตราไหลอากาศ' + at, E.uf * d.AbA, 229.7, 'm³/s', t],
    ['P16', 'Fan power' + a, 'กำลังพัดลม' + at, d.WA / 1000, 49.2, 'kW', t],
    ['P17', 'Total power' + a, 'กำลังรวม' + at, d.WA / 1000 / E.etaM, 51.8, 'kW', t],
    ['P18', 'Methanol flow', 'อัตราไหลเมทานอล', d.q, 0.037, 'm³/s', t],
    ['P19', 'Inside cross-section of one tube', 'พื้นที่หน้าตัดในท่อหนึ่งท่อ', ai, 3.836e-4, 'm²', t],
    ['P20', 'Tube-side velocity' + a, 'ความเร็วในท่อ' + at, d.ta.u, 0.574, 'm/s', t],
    ['P21', 'Inside coefficient' + a, 'สัมประสิทธิ์ในท่อ' + at, d.ta.h, 1222, W2, t],
    ['P22', 'Overall coefficient' + a, 'U รวม' + at, d.Ua, 349, W2, t],
    ['P23', 'Area required' + a, 'พื้นที่ที่ต้องใช้' + at, d.Aa, 584, 'm²', t],
    ['P24', '6 m tubes required' + a, 'จำนวนท่อ 6 m ที่ต้องใช้' + at, d.nA, 1220, '–', t],
    ['P25', 'Bundle area of one cooler' + f, 'พื้นที่ bundle ต่อเครื่อง' + ft, d.Ab, 205.7, 'm²', t],
    ['P26', 'Air flow of one cooler' + f, 'อัตราไหลอากาศต่อเครื่อง' + ft, E.uf * d.Ab, 514.3, 'm³/s', t],
    ['P27', 'Air temperature rise' + a, 'อากาศร้อนขึ้น' + at, d.dtA, 16.4, '°C', t],
    ['P28', 'Total air flow' + f, 'อัตราไหลอากาศรวม' + ft, d.V, 1543, 'm³/s', t],
    ['P29', 'Air temperature rise' + f, 'อากาศร้อนขึ้น' + ft, d.dt, 2.45, '°C', t],
    ['P30', 'Temperature ratio R', 'อัตราส่วนอุณหภูมิ R', d.R, 22.4, '–', t],
    ['P30a', 'Temperature ratio S', 'อัตราส่วนอุณหภูมิ S', d.S, 0.040, '–', t],
    ['P31', 'Tube-side velocity' + f, 'ความเร็วในท่อ' + ft, d.tb.u, 0.429, 'm/s', t],
    ['P32', 'Correction factor Ft from Eq 19.8', 'Ft จากสมการ 19.8', d.Ft, 0.95, '–', r],
    ['P33', 'Log mean temperature difference' + f, 'ผลต่างอุณหภูมิเฉลี่ยแบบ log' + ft, d.lm, 23.1, '°C', t],
    ['P34', 'Mean temperature difference with Ft 0.95', 'ผลต่างอุณหภูมิเมื่อ Ft 0.95', E.FtB * d.lm, 21.9, '°C', t],
    ['P35', 'Inside coefficient' + f, 'สัมประสิทธิ์ในท่อ' + ft, d.tb.h, 967, W2, t],
    ['P36', 'Overall coefficient' + f, 'U รวม' + ft, d.Ub, 321, W2, t],
    ['P37', 'Area required' + f, 'พื้นที่ที่ต้องใช้' + ft, d.A, 617.6, 'm²', t],
    ['P38', 'Area of one 18 m tube', 'พื้นที่ท่อยาว 18 m หนึ่งท่อ', aT, 1.437, 'm²', t],
    ['P39', 'Tubes required' + f, 'จำนวนท่อที่ต้องใช้' + ft, d.A / aT, 430, '–', t],
    ['P40', 'Fan power of one cooler' + f, 'กำลังพัดลมต่อเครื่อง' + ft, d.W / 1000, 110.2, 'kW', t],
    ['P41', 'Total power, three coolers', 'กำลังรวมสามเครื่อง', d.tot / 1000, 348, 'kW', t],
    ['P42', 'Power cost', 'ค่าไฟฟ้า', d.tot / 1000 * E.cost, 20.9, '$/h', t],
    ['P43', 'Nu from Eq 19.61 at 2.5 m/s', 'Nu จากสมการ 19.61 ที่ 2.5 m/s', d.f.n1, 34.8, '–', t],
    ['P43a', 'Fin coefficient from Eq 19.61', 'สัมประสิทธิ์ของครีบจากสมการ 19.61', d.f.h1, 37.2, W2, t],
    ['P43b', 'Nu from Eq 19.62 at 2.5 m/s', 'Nu จากสมการ 19.62 ที่ 2.5 m/s', d.f.n2, 25.2, '–', t],
    ['P43c', 'Fin coefficient from Eq 19.62', 'สัมประสิทธิ์ของครีบจากสมการ 19.62', d.f.h2, 27.0, W2, t],
    ['P44', 'Air-side coefficient from Eq 19.59', 'สัมประสิทธิ์ฝั่งอากาศจากสมการ 19.59', d.ho, 600, W2, t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
