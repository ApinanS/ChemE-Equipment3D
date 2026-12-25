// Falling-film evaporator for apple juice — Towler & Sinnott (2022) Ex 16.5, p. 613; energy balance and several effects from McCabe, Smith & Harriott (1993) Ex 16.1 and 16.2, pp. 480–484.
// Added by the author, not part of the example: wetting of the tubes, film coefficients and time in the machine, from Minton (1986), Towler & Sinnott Fig. 19.39 and Perry's (2008).
import CH from '../evap_charts.json';
export const EX = { F: 4000, frac: 0.4, Ts: 120, Tb: 100, lam: 2200, U: 1500 };                                                    // kg/h, –, °C, °C, kJ/kg, W/(m² K); p. 613
export const NA = { F: 20000, x: 0.20, xp: 0.50, Tb: 197, Tw: 124, Ts: 259, U: 250, lam: 939, Hf: 55, Hp: 221, Hv: 1149, qs: 14036000 };   // lb/h, –, –, °F, °F, °F, Btu/(ft² h °F), Btu/lb; McCabe Ex 16.1, pp. 480–481
export const TR = { Ts: 108, T3: 52, U: [2500, 2000, 1000] };                                                                      // °C, W/(m² K); McCabe Ex 16.2, p. 484
export const C5 = { W: 0.015, od: 0.025, id: 0.021, rl: 931, rv: 1.65, k: 0.688, mu: 0.21e-3, Pr: 1.27 };                          // Towler & Sinnott Ex 19.5, p. 879
export const G = 9.81, LB = 0.45359237, FT = 0.3048, BTU = 1055.056, MW = 18.015;                                                  // m/s², kg, m, J, kg/kmol
export const GEO = { N: 37, od: 0.0508, tw: 0.00165, L: 5.6, pitch: 0.0635, Dsep: 1.10, Dcol: 0.52, hold: 0.30 }, KW = 9.4 * BTU / 3600 / FT / (5 / 9);   // tubes, bundle and separator (author's); wall conductivity of type 304, Perry's Table 2-328, p. 2-461
export const DEF = { F: 4000, frac: 40, Ts: 120, Tb: 100, Tf: 100, U: 1500, n: 1, x: 12, basis: 0, lam: 0, R: 1, v: 1, Rf: 0, air: 0 };    // basis 0 = share of the whole feed, 1 = share of its water; lam 0 = 2,200 kJ/kg of the example, 1 = steam table

// saturated water and steam, Perry's (2008), Table 2-305, p. 2-413: K, MPa, mol/dm³ (liquid, vapour), kJ/mol (liquid, vapour), J/(mol K), mW/(m K), µPa s
export const SAT = [
  [330, 0.017213, 54.662, 0.006304, 4.2876, 46.900, 75.373, 651.18, 489.49], [340, 0.027188, 54.371, 0.009681, 5.0419, 47.212, 75.456, 660.55, 421.97], [350, 0.041682, 54.049, 0.014448, 5.7972, 47.519, 75.567, 668.00, 368.77],
  [360, 0.062194, 53.698, 0.021014, 6.5538, 47.819, 75.708, 673.76, 326.10], [370, 0.090535, 53.321, 0.029859, 7.3121, 48.111, 75.883, 678.02, 291.36], [380, 0.12885, 52.918, 0.041537, 8.0725, 48.393, 76.098, 681.00, 262.69],
  [390, 0.17964, 52.490, 0.056683, 8.8354, 48.665, 76.357, 682.83, 238.77], [400, 0.24577, 52.038, 0.076014, 9.6013, 48.924, 76.664, 683.64, 218.60], [410, 0.33045, 51.563, 0.10034, 10.371, 49.170, 77.026, 683.52, 201.43],
];
export const SIG = 73;                                                                                                             // dyn/cm, water at room conditions (Minton 1986, p. 216); hot liquid is lower, so the limits below are on the safe side
const at = (T, c) => { const K = T + 273.15; let i = 0; while (i < SAT.length - 2 && K > SAT[i + 1][0]) i++; const a = SAT[i], b = SAT[i + 1]; return c === 1 || c === 3 ? a[c] * (b[c] / a[c]) ** ((1 / a[0] - 1 / K) / (1 / a[0] - 1 / b[0])) : a[c] + (b[c] - a[c]) * (K - a[0]) / (b[0] - a[0]); };   // straight lines between the rows; pressure and vapour density as ln y against 1/T
export const water = T => { const r = { P: at(T, 1) * 10, rl: at(T, 2) * MW, rv: at(T, 3) * MW, lam: (at(T, 5) - at(T, 4)) / MW * 1000, cp: at(T, 6) / MW, k: at(T, 7) / 1000, mu: at(T, 8) * 1e-6 }; r.Pr = r.cp * 1000 * r.mu / r.k; return r; };   // bar, kg/m³, kg/m³, kJ/kg, kJ/(kg K), W/(m K), Pa s

const lin = (xs, ys, x) => { let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++; return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PRS = [1, 2, 5, 10];
export function film(Re, Pr) {                                                                                                     // Minton Fig. 7-8: h[µ²/(ρ²gk³)]^(1/3); between the curves on log scales
  const x = clamp(Math.log10(Re), 2, 5), y = PRS.map(p => lin(CH.re, CH.f78[p], x)); return 10 ** lin(PRS.map(Math.log), y, Math.log(clamp(Pr, 1, 10)));
}
export function cond(Re, Pr) {                                                                                                     // Towler Fig. 19.39; below 2,000 the Nusselt line of Eq. 19.30 (Re^-1/3 form)
  if (Re <= 2000) return 0.926 * (4 / Re) ** (1 / 3); const x = Math.min(5, Math.log10(Re)), a = lin(CH.re39, CH.f39.A, x), b = lin(CH.re39, CH.f39.B, x); return 10 ** (b + (a - b) * clamp(Math.log(Pr) / Math.log(5), 0, 1));
}
export function bpr(T, w, salt = 'sucrose') {                                                                                      // boiling-point rise, °C; Perry's Fig. 11-124: two straight lines on the nomograph
  if (w <= 0) return 0; const b = CH.bpr, [sx, sy] = b[salt], F = T * 1.8 + 32, yT = b.y100 + (b.y340 - b.y100) * (F - 100) / 240, yL = sy + (yT - sy) / (b.xT - sx) * (b.xL - sx);
  const px = lin(b.w, b.p.map(q => q[0]), Math.min(60, w)), py = lin(b.w, b.p.map(q => q[1]), Math.min(60, w)), y = yL + (py - yL) / (px - b.xL) * (b.xB - b.xL); return Math.max(0, 12 * (b.y0 - y) / (b.y0 - b.y12)) / 1.8;
}
export const gMin = (cP, s) => 19.5 * (cP * s * SIG ** 3) ** 0.2 * LB / 3600 / FT, gT = (cP, s) => 2.4 * (cP * s * SIG ** 3) ** 0.2 * LB / 3600 / FT;   // kg/(m s); Minton Eqs. 7.41 and 7.42

export function live(p) {                                                                                                          // duty, area, steam: Ex 16.5, with the feed heated and up to three effects as in McCabe pp. 476–483
  const x = p.x / 100, W = p.F * (p.basis ? (1 - x) : 1) * p.frac / 100, P = p.F - W, xp = p.F * x / P, lam = p.lam ? water(p.Tb).lam : EX.lam, dT = p.Ts - p.Tb, each = dT / p.n, T1 = p.Ts - each, cp = water((T1 + p.Tf) / 2).cp;
  // forward feed: the liquid that leaves effect j−1 is hotter by one share of the difference and flashes in effect j: W[j] = W[j−1] + m[j−1]·c, with c = cp·each/λ; W[j] = a[j] + b[j]·W[1]
  const c = cp * each / lam, a = [0], b = [1]; let sa = 0, sb = 1; for (let j = 1; j < p.n; j++) { a.push(a[j - 1] + (p.F - sa) * c); b.push(b[j - 1] - sb * c); sa += a[j]; sb += b[j]; }
  const Wa = (W - sa) / sb, Wj = a.map((v, j) => v + b[j] * Wa), qe = W * lam / 3600, qs = p.F * cp * (T1 - p.Tf) / 3600, q1 = Wa * lam / 3600 + qs, ls = water(p.Ts).lam;
  const Aj = Wj.map((_, j) => (j ? Wj[j - 1] * lam / 3600 : q1) * 1000 / (p.U * each)), S = q1 * 3600 / ls;                                       // the vapour of one effect heats the next
  return { W, P, xp, lam, cp, qe, qs, Q: q1, dT, each, T1, Wj, Aj, A: Aj.reduce((x, y) => x + y, 0), S, eco: W / S, ls, Pb: water(p.Tb).P, Ps: water(p.Ts).P, cost: Aj.reduce((s, v) => s + 330 + 36000 * Math.max(0, v) ** 0.55, 0), ok: Wa > 0, Tj: Array.from({ length: p.n }, (_, i) => p.Ts - each * (i + 1)) };
}
export function wet(p) {                                                                                                           // the drawn bundle at the conditions of the first tab, one effect
  const h = live({ ...p, n: 1 }), g = GEO, di = g.od - 2 * g.tw, per = g.N * Math.PI * di, A = g.N * Math.PI * g.od * g.L, w = water(p.Tb), s = water(p.Ts), mu = w.mu * p.v, Pr = w.Pr * p.v;
  const top = p.F * (1 + p.R), bot = top - h.W, g1 = top / 3600 / per, g2 = bot / 3600 / per, Re1 = 4 * g1 / mu, Re2 = 4 * g2 / mu, xin = (p.F * p.x / 100 + p.R * p.F * h.xp) / top;
  const cP = mu * 1000, sg = w.rl / 1000, gm = gMin(cP, sg), gt = gT(cP, sg), kf = w.k * (w.rl * w.rl * G / (mu * mu)) ** (1 / 3);
  let sum = 0; for (let i = 0; i < 10; i++) sum += film(Re1 + (Re2 - Re1) * (i + 0.5) / 10, Pr); const hi = kf * sum / 10;                       // mean of ten equal lengths
  const Gc = h.Q * 1000 / (s.lam * 1000) / (g.N * Math.PI * g.od), Rec = 4 * Gc / s.mu, hc = cond(Rec, s.Pr) * s.k * (s.rl * (s.rl - s.rv) * G / (s.mu * s.mu)) ** (1 / 3);   // condensate for the duty
  const mol = 100 * (p.air / 28.96) / (p.air / 28.96 + (100 - p.air) / MW), Ra = 6.5e-5 * mol, r = { film: g.od / di / hi, wall: g.od * Math.log(g.od / di) / 2 / KW, steam: 1 / hc, air: Ra, foul: p.Rf * g.od / di };   // inert gas: Perry's p. 11-18
  const Rt = r.film + r.wall + r.steam + r.air + r.foul, U = 1 / Rt, rise = bpr(p.Tb, 100 * h.xp), dT = h.dT - rise, need = h.Q * 1e6 / 1000 / (U * dT), cap = U * A * dT / 1000;
  const mix = bot / 3600, vol = Math.PI / 4 * g.Dsep ** 2 * g.hold, tau = vol * w.rl / (h.P / 60), vL = h.W / 3600 / w.rv, vt = vL / (g.N * Math.PI / 4 * di * di), vm = 0.2 * FT * Math.sqrt((w.rl - w.rv) / w.rv), An = Math.PI / 4 * (g.Dsep ** 2 - g.Dcol ** 2);
  return { ...h, A, di, per, top, bot, g1, g2, Re1, Re2, xin, gm, gt, hi, hc, Rec, Pr, mu, r, U, Rfb: 1 / 1500 - Rt, rise, net: dT, need, cap, Wcap: Math.max(0, (cap - h.qs)) * 3600 / h.lam, mix, dTf: h.Q * 1000 / (g.N * Math.PI * di * g.L) / hi, tau, t97: 3.5066 * tau, vt, vm, va: vL / An, Dmin: Math.sqrt(4 * (vL / vm + Math.PI / 4 * g.Dcol ** 2) / Math.PI), D0: Math.sqrt(4 * vL / vm / Math.PI),
    dry: g2 < gt ? 2 : g1 < gm ? 1 : 0, low: Re2 < 2000, minR: Math.max(0, ((2000 * mu / 4) * per * 3600 + h.W) / p.F - 1) };
}
export const BOOK = { Q: 978, A: 32.6, W: 12000, P: 8000, q: 14456000, S: 15400, Skg: 6990, eco: 0.78, A1: 930, A1m: 86.4, kW: 4115.7, A2: 906, A2m: 84.2, d: [11.8, 14.7, 29.5], T: [96.2, 81.5], G: [0.191, 0.227], Re: [3638, 4324], y: [0.165, 0.172], h: [6554, 6832], cacl: 9.7 };
export const EXPLAIN = {
  E1: ['The book takes 40 % of the whole feed, although the text says 40 % of the water in it, and about 2,200 kJ/kg for boiling at 100 °C (steam table: 2,256). Both can be switched in the first tab.', 'หนังสือใช้ 40 % ของน้ำผลไม้ทั้งหมด แม้โจทย์เขียนว่า 40 % ของน้ำในนั้น และใช้ความร้อนแฝงประมาณ 2,200 kJ/kg ที่ 100 °C (ตารางไอน้ำให้ 2,256) สลับทั้งสองค่าได้ในแท็บแรก'],
  N2: ['The enthalpies and the boiling point of the solution are the book’s own chart readings and are used as inputs.', 'ค่าเอนทัลปีและจุดเดือดของสารละลายเป็นค่าที่หนังสืออ่านจากกราฟเอง ที่นี่ใช้เป็นข้อมูลเข้า'],
  N9: ['The book prints 4,115.7 kW; the conversion of its own Btu/h gives 4,113.6 kW.', 'หนังสือพิมพ์ 4,115.7 kW แต่แปลงหน่วยจาก Btu/h ของหนังสือเองได้ 4,113.6 kW'],
  C3: ['Read from the digitized Fig. 19.39 at a Prandtl number of 1.27, between the lines for 1 and 5.', 'อ่านจาก Fig. 19.39 ที่แปลงเป็นตัวเลข ที่ค่า Prandtl 1.27 ระหว่างเส้น 1 กับ 5'],
};
export function testPoints() {
  const B = BOOK, t = (id, what, whatTh, value, book, unit, grp, tol = 0.005) => { const dev = value / book - 1; return { id, what, whatTh, value, book, unit, tol, dev, pass: Math.abs(dev) <= tol, grp }; }, out = [];
  const L = live(DEF); out.push(t('E1', 'Heat duty', 'ภาระความร้อน', L.Q, B.Q, 'kW', 'a'), t('E2', 'Heat exchange area', 'พื้นที่ถ่ายเทความร้อน', L.A, B.A, 'm²', 'a'));
  const n = NA, P = n.F * n.x / n.xp, W = n.F - P, q = W * n.Hv + P * n.Hp - n.F * n.Hf, S = q / n.lam, A = q / (n.U * (n.Ts - n.Tb)), a2 = n.qs / (n.U * (n.Ts - n.Tb)), m2 = FT * FT;
  out.push(t('N1', 'Water removed', 'น้ำที่ระเหย', W, B.W, 'lb/h', 'n'), t('N2', 'Heat duty', 'ภาระความร้อน', q, B.q, 'Btu/h', 'n'), t('N3', 'Steam used', 'ไอน้ำที่ใช้', S, B.S, 'lb/h', 'n'), t('N4', 'Steam used', 'ไอน้ำที่ใช้', S * LB, B.Skg, 'kg/h', 'n'), t('N5', 'Economy', 'Economy', W / S, B.eco, 'kg/kg', 'n'), t('N6', 'Area', 'พื้นที่', A, B.A1, 'ft²', 'n'), t('N7', 'Area', 'พื้นที่', A * m2, B.A1m, 'm²', 'n'), t('N8', 'Area with saturated vapour', 'พื้นที่เมื่อคิดเป็นไออิ่มตัว', a2, B.A2, 'ft²', 'n'), t('N9', 'Heat duty with saturated vapour', 'ภาระความร้อนเมื่อคิดเป็นไออิ่มตัว', n.qs * BTU / 3.6e6, B.kW, 'kW', 'n'), t('N10', 'Area with saturated vapour', 'พื้นที่เมื่อคิดเป็นไออิ่มตัว', a2 * m2, B.A2m, 'm²', 'n'));
  const s = TR.U.reduce((a, u) => a + 1 / u, 0), d = TR.U.map(u => (TR.Ts - TR.T3) / u / s); d.forEach((v, i) => out.push(t('M' + (i + 1), `Temperature difference, effect ${i + 1}`, `ผลต่างอุณหภูมิ effect ที่ ${i + 1}`, v, B.d[i], '°C', 'm')));
  out.push(t('M4', 'Boiling point, effect 1', 'จุดเดือด effect ที่ 1', TR.Ts - d[0], B.T[0], '°C', 'm'), t('M5', 'Boiling point, effect 2', 'จุดเดือด effect ที่ 2', TR.Ts - d[0] - d[1], B.T[1], '°C', 'm'));
  const c = C5, kf = c.k * (c.rl * (c.rl - c.rv) * G / (c.mu * c.mu)) ** (1 / 3); [c.od, c.id].forEach((D, i) => { const g = c.W / Math.PI / D, Re = 4 * g / c.mu, y = cond(Re, c.Pr), o = i ? 'inside' : 'outside', o2 = i ? 'ในท่อ' : 'นอกท่อ', k = 4 * i; out.push(t('C' + (k + 1), `Condensate per width, ${o}`, `คอนเดนเสทต่อความกว้าง ${o2}`, g, B.G[i], 'kg/(m s)', 'c'), t('C' + (k + 2), `Reynolds number, ${o}`, `เลขเรย์โนลด์ ${o2}`, Re, B.Re[i], '–', 'c'), t('C' + (k + 3), `Reading of Fig. 19.39, ${o}`, `ค่าที่อ่านจาก Fig. 19.39 ${o2}`, y, B.y[i], '–', 'c', 0.02), t('C' + (k + 4), `Condensing coefficient, ${o}`, `สัมประสิทธิ์การควบแน่น ${o2}`, y * kf, B.h[i], 'W/(m² K)', 'c', 0.02)); });
  out.push(t('B1', 'Boiling-point rise, 22 % CaCl₂ at 270 °F', 'จุดเดือดที่เพิ่ม CaCl₂ 22 % ที่ 270 °F', bpr((270 - 32) / 1.8, 22, 'CaCl2') * 1.8, B.cacl, '°F', 'c', 0.02));
  return out;
}
