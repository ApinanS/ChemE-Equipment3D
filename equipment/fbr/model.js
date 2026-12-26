// Fixed-bed reactor with cold hydrogen between the beds — Towler & Sinnott (2022) Ex 15.4, pp. 550–553; Ergun equation 15.28, p. 536. The book calls the example hypothetical and its numbers fictitious (p. 550).
// Added by the author, not part of the example: heat balance and equilibrium, from the ideal-gas heat capacities (Table 2-156) and formation data (Table 2-179) of Perry's (2008), and the hydrogen needed at each inlet.
export const EX = {
  prod: 200, hr: 8000, mB: 23.2, whsv: 10, dp: 1.588, rhoB: 700, eps: 0.40, n: 6, P: 50, dPmax: 0.5, Tmax: 300, zone: 0.914, grid: 0.305, CA: 3, S: 114.5,   // kt/y, h/y, t/h, 1/h, mm, kg/m³, –, –, bar absolute, bar, °C, m, m, mm, N/mm²; pp. 550–552
  Ti: [220, 239, 251, 259, 264, 269], F: [3445, 4781, 6065, 7403, 8744, 10030], M: [29546, 32539, 35427, 38424, 41426, 44320],                               // °C, kmol/h, kg/h; Table 15.8, p. 551
  Vi: [2860, 4172, 5465, 6843, 8254, 9642], Vo: [3214, 4566, 5892, 7299, 8738, 10151],                                                                       // m³/h, actual
  ro: [9.19, 7.13, 6.01, 5.26, 4.74, 4.37], mo: [1.87, 1.77, 1.72, 1.69, 1.66, 1.65],                                                                         // kg/m³, 1e-5 N s/m²
};
export const FT = 0.3048, R = 8314.46, T0 = 298.15, K0 = 273.15, MW = { B: 78, C: 84, H: 2.016 };                                                             // m, J/(kmol K), K; molar masses of the book, hydrogen from Table 2-156
export const CP = {                                                                                                                                          // J/(kmol K); Perry's (2008), Table 2-156
  B: [0.44767e5, 2.3085e5, 1479.2, 1.6836e5, 677.66], C: [0.432e5, 3.735e5, 1192, 1.635e5, 530.1], H: [0.27617e5, 0.0956e5, 2466, 0.0376e5, 567.6],
};
export const HF = { B: 8.288e7, C: -12.33e7, H: 0 }, GF = { B: 12.96e7, C: 3.191e7, H: 0 };                                                                  // J/kmol at 25 °C; Table 2-179
export const DEF = { prod: 200, whsv: 10, D: 8, dp: 1.588, eps: 0.40, Tf: 220, Tq: 50, r: 10.6, n: 6, lost: 0 };                                             // kt/y, 1/h, ft, mm, –, °C, °C, mol/mol, –, – ; quench temperature is the author's, the book does not give it
export const LD = [1, 4], DSHOP = 4.27, TCRACK = 260;                                                                                                       // p. 535; m, p. 535; °C, Rase (2000), p. 123

const coth = x => 1 / Math.tanh(x);
export const cp = (s, T) => { const [a, b, c, d, e] = CP[s], x = c / T, y = e / T; return a + b * (x / Math.sinh(x)) ** 2 + d * (y / Math.cosh(y)) ** 2; };
const prim = (s, T) => { const [a, b, c, d, e] = CP[s]; return a * T + b * c * coth(c / T) - d * e * Math.tanh(e / T); };                                    // integral of cp, closed form
export const H = (s, T) => HF[s] + prim(s, T) - prim(s, T0);                                                                                                 // J/kmol
export const dH = T => H('C', T) - H('B', T) - 3 * H('H', T);
const lnsh = x => x - Math.LN2 + Math.log1p(-Math.exp(-2 * x)), lnch = x => x - Math.LN2 + Math.log1p(Math.exp(-2 * x));
const sPrim = (s, T) => { const [a, b, c, d, e] = CP[s], x = c / T, y = e / T; return a * Math.log(T) + b * (x * coth(x) - lnsh(x)) - d * (y * Math.tanh(y) - lnch(y)); };   // integral of cp/T
export const G = (s, T) => { const S0 = (HF[s] - GF[s]) / T0; return H(s, T) - T * (S0 + sPrim(s, T) - sPrim(s, T0)); };                                      // formation entropies: the elements cancel in the reaction
export const lnK = T => -(G('C', T) - G('B', T) - 3 * G('H', T)) / (R * T);                                                                                  // ideal gas, 1 atm standard state
export const cpm = (a, T) => a[0] * cp('B', T) + a[1] * cp('C', T) + a[2] * cp('H', T), hm = (a, T) => a[0] * H('B', T) + a[1] * H('C', T) + a[2] * H('H', T);
export function solveT(a, h, T) { for (let i = 0; i < 8; i++) T -= (hm(a, T) - h) / cpm(a, T); return T; }                                                   // Newton, 8 steps (the workbook does the same)

export const ergun = (u, mu, rho, dp, eps, L) => L * (150 * (1 - eps) ** 2 * mu * u / (eps ** 3 * dp * dp) + 1.75 * (1 - eps) * rho * u * u / (eps ** 3 * dp));   // Pa; Eq. 15.28
export const shellT = (P, D, S) => P * D / (2 * S - 1.2 * P), headT = (P, D, S) => P * D / (4 * S - 0.4 * P);                                                // mm; Eqs. 14.13 and 14.17, joint efficiency 1
export function size(p, mB = p.prod / 8 * 78 / 84) {                                                                                                        // six beds, streams of Table 15.8 in proportion to the production; mB in t/h
  const k = p.prod / EX.prod, D = p.D * FT, A = Math.PI / 4 * D * D, W = mB * 1000 / p.whsv, V = W / EX.rhoB, L = V / A, TT = 6 * L + 5 * EX.zone + EX.grid;
  const u = EX.Vo.map(v => k * v / 3600 / A), dP = u.map((x, i) => ergun(x, EX.mo[i] * 1e-5, EX.ro[i], p.dp / 1000, p.eps, L) / 1e5);
  const Pd = (EX.P - 1) * 1.1, ts = shellT(Pd / 10, D * 1000, EX.S), th = headT(Pd / 10, D * 1000, EX.S);
  return { mB, D, A, W, V, L, TT, LD: TT / D, u, dP, sum: dP.reduce((a, b) => a + b, 0), max: Math.max(...dP), Pd, ts, th };
}
export function eqLeft(nB0, nHt, T, P) {                                                                                                                    // fraction of the benzene left at equilibrium; nHt = hydrogen if nothing had reacted
  const K = Math.exp(lnK(T)); let f = 0;
  for (let i = 0; i < 12; i++) { const h = nHt - 3 * nB0 * (1 - f), t = nB0 + h, pH = P / 1.01325 * h / t; f = 1 / (1 + K * pH ** 3); }
  return f;
}
export function heat(p) {
  const B0 = p.prod * 1e6 / EX.hr / MW.C, n = p.n, x = B0 / n, Tx = EX.Tmax + K0, Tq = p.Tq + K0, hq = H('H', Tq), beds = [];
  const run = (q, find) => { let a = [B0, 0, p.r * B0], T = p.Tf + K0, h2 = p.r * B0; const out = [];                                                         // find: size each quench so that the next bed ends at the limit
    for (let i = 0; i < n; i++) {
      const o = [a[0] - x, a[1] + x, a[2] - 3 * x], To = solveT(o, hm(a, T), T + 80), P = EX.P - EX.dPmax * (i + 1);
      const b = { i, Ti: T - K0, To: To - K0, in: a.reduce((s, v) => s + v, 0), out: o[0] + o[1] + o[2], left: Math.max(0, o[0] / B0), eq: eqLeft(B0, h2, To, P), P, q: 0 };
      if (i < n - 1) {
        const o2 = [o[0] - x, o[1] + x, o[2] - 3 * x];
        b.q = find ? Math.max(0, (hm(o2, Tx) - hm(o, To)) / (hq - H('H', Tx))) : q[i];                                                                         // heat balance over mixing and the next bed
        const m = [o[0], o[1], o[2] + b.q]; T = b.q ? solveT(m, hm(o, To) + b.q * hq, To - 40) : To; a = m; h2 += b.q;
      }
      out.push(b);
    } return { beds: out, h2 }; };
  const d = run(null, true), q = d.beds.map(b => b.q), f = p.lost > 0 && p.lost < n ? run(q.map((v, i) => i === p.lost - 1 ? 0 : v), false) : d;
  const L = f.beds[n - 1];
  return { B0, x, design: d.beds, beds: f.beds, q, qs: f.beds.map(b => b.q), sumQ: f.beds.reduce((s, b) => s + b.q, 0), h2: f.h2, out: L.out, Q: -dH(Tx) * B0 / 3.6e9, Tmax: Math.max(...f.beds.map(b => b.To)),   // MW
    ppm: 1e6 * L.eq, yH: (f.h2 - 3 * B0) / L.out, pH: L.P * (f.h2 - 3 * B0) / L.out, over: f.beds.map(b => b.To > EX.Tmax + 0.5) };
}
export const eqCurve = (B0, h2, P, T) => 1 - eqLeft(B0, h2, T, P);
export function live(p) { const s = size(p), h = heat(p), L = s.L, z = p.n * L + (p.n - 1) * EX.zone + EX.grid; return { ...s, h, TTn: z, LDn: z / s.D, Wt: p.n * s.W }; }

export const REPOSE = 30;                                                                                                                                    // degrees; catalysts often 30–45, lower for spheres: Trambouze & Euzen (2004), p. 446
export const heelAt = (x, z, outs) => Math.min(...outs.map(([a, b, r]) => Math.max(0, Math.hypot(x - a, z - b) - r))) * Math.tan(REPOSE * Math.PI / 180);      // height of the catalyst that does not run out of a flat screen
export function heel(R, L, outs) { let n = 0, s = 0; const m = 60; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) { const x = i / m * R, z = j / m * R; if (x * x + z * z < R * R) { n++; s += Math.min(L, heelAt(x, z, outs)); } } return s / n / L; }

export const BOOK = {
  ratio: 0.929, prod: 25, mB: 23.2, W: 2320, V: 3.314, D: { 6: 1.83, 7: 2.13, 8: 2.44 }, A: { 6: 2.63, 7: 3.58, 8: 4.67 }, L: { 6: 1.262, 7: 0.93, 8: 0.71 }, TT: { 6: 12.446, 7: 10.438, 8: 9.135 }, LD: { 6: 6.8, 7: 4.9, 8: 3.7 },
  u: 1.073, dPa: 73027, dP: { 6: [0.165, 0.253, 0.349, 0.464, 0.592, 0.730], 7: [0.069, 0.105, 0.145, 0.192, 0.244, 0.300], 8: [0.033, 0.050, 0.068, 0.090, 0.114, 0.140] },
  Pd: 53.9, S: 114.5, ts: 59.1, tsc: 62.1, th: 28.9, thc: 32, dH4: -50.62, dH5: -51.62,
};
export const EXPLAIN = {
  T18: ['The book rounds the ratio to one decimal; 3.746 becomes 3.7. The length and the diameter themselves agree.', 'หนังสือปัดอัตราส่วนเหลือทศนิยมหนึ่งตำแหน่ง 3.746 จึงเขียนเป็น 3.7 ส่วนความยาวและเส้นผ่านศูนย์กลางตรงกัน'],
  D7_1: ['Rounding only: 0.0694 bar is printed as 0.069. In a number this small, half of the last digit is already 0.7 %.', 'ต่างกันเพราะการปัดเลขเท่านั้น 0.0694 bar พิมพ์เป็น 0.069 เลขที่เล็กขนาดนี้ ครึ่งหนึ่งของหลักสุดท้ายก็คิดเป็น 0.7 % แล้ว'],
  D8_3: ['Rounding only: 0.0684 bar is printed as 0.068. In a number this small, half of the last digit is already 0.7 %.', 'ต่างกันเพราะการปัดเลขเท่านั้น 0.0684 bar พิมพ์เป็น 0.068 เลขที่เล็กขนาดนี้ ครึ่งหนึ่งของหลักสุดท้ายก็คิดเป็น 0.7 % แล้ว'],
  W3: ['The book adds 59.1 + 3 = 62.1 mm and in the next line writes 61 mm. The viewer keeps 62.1 mm; the 2.5 in (63.5 mm) plate covers both.', 'หนังสือบวก 59.1 + 3 = 62.1 mm แต่บรรทัดถัดไปเขียนว่า 61 mm โมเดลใช้ 62.1 mm และแผ่นหนา 2.5 in (63.5 mm) พอสำหรับทั้งสองค่า'],
  H1: ['The book sets every outlet to 300 °C with a simulator. Here the outlet is calculated from the inlet of the book, with ideal-gas data from Perry’s.', 'หนังสือกำหนดให้ขาออกทุกชั้นเป็น 300 °C ด้วยโปรแกรมจำลอง ส่วนที่นี่คำนวณขาออกจากอุณหภูมิขาเข้าของหนังสือ โดยใช้ข้อมูลก๊าซอุดมคติจาก Perry’s'],
  R1: ['Read from another book as an independent check of the heat of reaction. The equilibrium constants printed beside it do not fit these heats of reaction, so they are not used.', 'ค่าจากหนังสืออีกเล่ม ใช้ตรวจความร้อนของปฏิกิริยาแบบอิสระ ค่าคงที่สมดุลที่พิมพ์ข้างกันไม่เข้ากับความร้อนของปฏิกิริยานี้ จึงไม่นำมาใช้'],
};
export function bookBeds() {                                                                                                                                 // the inlets, flows and conversions of Table 15.8, outlet by heat balance
  const B0 = EX.mB * 1000 / MW.B, x = B0 / 6; let a = [B0, 0, EX.F[0] - B0]; const out = [];
  for (let i = 0; i < 6; i++) { const T = EX.Ti[i] + K0, o = [a[0] - x, a[1] + x, a[2] - 3 * x], To = solveT(o, hm(a, T), T + 80) - K0, q = i < 5 ? EX.F[i + 1] - (o[0] + o[1] + o[2]) : 0; out.push({ To, q }); a = [o[0], o[1], o[2] + q]; }
  return out;
}
export function testPoints() {
  const B = BOOK, P = { ...DEF }, t = (id, what, whatTh, value, book, unit, grp) => { const dev = value / book - 1; return { id, what, whatTh, value, book, unit, tol: 0.005, dev, pass: Math.abs(dev) <= 0.005, grp }; };
  const s = { 6: size({ ...P, D: 6 }, EX.mB), 7: size({ ...P, D: 7 }, EX.mB), 8: size({ ...P, D: 8 }, EX.mB) }, out = [], bb = bookBeds(); let k = 5;
  out.push(t('T1', 'Benzene for 1 kg of cyclohexane', 'Benzene ต่อ cyclohexane 1 kg', 78 / 84, B.ratio, 'kg/kg', 's'), t('T2', 'Production', 'กำลังผลิต', EX.prod * 1000 / EX.hr, B.prod, 't/h', 's'), t('T3', 'Benzene feed', 'Benzene ที่ป้อน', EX.prod * 1000 / EX.hr * 78 / 84, B.mB, 't/h', 's'), t('T4', 'Catalyst in each bed', 'ตัวเร่งปฏิกิริยาต่อชั้น', s[8].W, B.W, 'kg', 's'), t('T5', 'Volume of each bed', 'ปริมาตรต่อชั้น', s[8].V, B.V, 'm³', 's'));
  for (const f of [6, 7, 8]) { const g = s[f]; out.push(t('T' + ++k, `Diameter, ${f} ft`, `เส้นผ่านศูนย์กลาง ${f} ft`, g.D, B.D[f], 'm', 's')); }
  for (const f of [6, 7, 8]) out.push(t('T' + ++k, `Cross-section, ${f} ft`, `พื้นที่หน้าตัด ${f} ft`, s[f].A, B.A[f], 'm²', 's'));
  for (const f of [6, 7, 8]) out.push(t('T' + ++k, `Bed length, ${f} ft`, `ความยาวชั้น ${f} ft`, s[f].L, B.L[f], 'm', 's'));
  for (const f of [6, 7, 8]) out.push(t('L' + f, `Tangent length, ${f} ft`, `ความยาวระหว่างแนวต่อหัวถัง ${f} ft`, s[f].TT, B.TT[f], 'm', 's'));
  for (const f of [6, 7, 8]) out.push(t(f === 8 ? 'T18' : f === 7 ? 'T17' : 'T16', `Length/diameter, ${f} ft`, `ความยาวต่อเส้นผ่านศูนย์กลาง ${f} ft`, s[f].LD, B.LD[f], '–', 's'));
  out.push(t('E1', 'Velocity, last bed, 6 ft', 'ความเร็ว ชั้นสุดท้าย 6 ft', s[6].u[5], B.u, 'm/s', 'd'), t('E2', 'Pressure drop, last bed, 6 ft', 'ความดันลด ชั้นสุดท้าย 6 ft', s[6].dP[5] * 1e5, B.dPa, 'Pa', 'd'));
  for (const f of [6, 7, 8]) for (let i = 0; i < 6; i++) out.push(t(`D${f}_${i + 1}`, `Pressure drop, bed ${i + 1}, ${f} ft`, `ความดันลด ชั้น ${i + 1} ที่ ${f} ft`, s[f].dP[i], B.dP[f][i], 'bar', 'd'));
  const w = s[8], D = 2440, ts = shellT(5.39, D, EX.S), th = headT(5.39, D, EX.S);
  out.push(t('W1', 'Design pressure (gauge)', 'ความดันออกแบบ (เกจ)', w.Pd, B.Pd, 'bar', 'w'), t('W2', 'Shell, Eq. 14.13', 'ผนังถัง Eq. 14.13', ts, B.ts, 'mm', 'w'), t('W3', 'Shell with 3 mm for corrosion', 'ผนังถังรวมเผื่อกัดกร่อน 3 mm', ts + EX.CA, B.tsc, 'mm', 'w'), t('W4', 'Hemispherical head, Eq. 14.17', 'หัวครึ่งทรงกลม Eq. 14.17', th, B.th, 'mm', 'w'), t('W5', 'Head with 3 mm for corrosion', 'หัวรวมเผื่อกัดกร่อน 3 mm', th + EX.CA, B.thc, 'mm', 'w'));
  bb.forEach((b, i) => out.push(t('H' + (i + 1), `Outlet of bed ${i + 1} from its inlet`, `ขาออกชั้น ${i + 1} จากอุณหภูมิขาเข้า`, b.To, EX.Tmax, '°C', 'h')));
  for (let i = 0; i < 5; i++) out.push(t('Q' + (i + 1), `Hydrogen ${i + 1}: from kmol/h, against kg/h`, `ไฮโดรเจน ${i + 1}: จาก kmol/h เทียบกับ kg/h`, bb[i].q * MW.H, EX.M[i + 1] - EX.M[i], 'kg/h', 'h'));
  out.push(t('R1', 'Heat of reaction, 400 K', 'ความร้อนของปฏิกิริยา 400 K', dH(400) / 4.184e6, B.dH4, 'kcal/mol', 'h'), t('R2', 'Heat of reaction, 500 K', 'ความร้อนของปฏิกิริยา 500 K', dH(500) / 4.184e6, B.dH5, 'kcal/mol', 'h'));
  return out;
}
