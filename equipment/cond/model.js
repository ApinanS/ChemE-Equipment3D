// Horizontal shell-side condenser — Towler & Sinnott (2022) Ex 19.7, pp. 887–890.
// Method: Eq 19.29 (Kern’s form of the Nusselt equation for a tube bundle, p. 877), Eq 19.17 (water in tubes, p. 850), Eq 19.2 (overall coefficient),
// Eq 19.3b (bundle diameter, p. 837), Fig. 19.12 (shell–bundle clearance, p. 836), Eq 19.8 (Ft), Kern’s shell-side method Eqs 19.21–19.26 (p. 857), Eq 19.20 (tube-side pressure drop, p. 851).
// Added by the author, not part of the example: what the finished condenser can condense at another water temperature or flow, and with condensate covering the bottom rows.
import { Ft, lmtd, tubeJf, shellJf } from '../hx/model.js';
export { Ft, lmtd };

export const EX = {
  m: 45000, P: 10, T1: 60, T2: 45, Mw: 52, Hv: 596.5, Hl: 247.0, t1: 30, dtw: 10, cpw: 4.18,            // p. 887
  do: 20e-3, di: 16.8e-3, L: 4.88, pt: 25e-3, Np: 4, K1: 0.158, n1: 2.263,                              // p. 887; K1, n1 as used on p. 888
  U1: 900, U2: 750, N1: 992, N2: 1194, hca: 1500,                                                       // assumed coefficients and the tube counts the book adopts, pp. 887–889
  muL: 0.16e-3, rL: 551, kL: 0.13, g: 9.81,                                                             // condensate at 47 °C, p. 888
  rw: 993, muw: 0.6e-3, hdo: 6000, hdi: 6000, kw: 50,                                                   // water at 35 °C, fouling coefficients, tube wall, pp. 888–890
  cut: 45, muv: 0.008e-3, half: 0.5,                                                                    // baffle cut, vapour viscosity, 50 % of the inlet-flow pressure drop, pp. 889–890
  hsub: 200,                                                                                            // typical coefficient for a pool of subcooling condensate, p. 883
};
export const a1 = (L = EX.L) => Math.PI * EX.do * L;                                                    // outside area of one tube, tubesheets ignored (p. 887)
export const bundle = N => EX.do * (N / EX.K1) ** (1 / EX.n1);                                          // Eq 19.3b, m
// Fig. 19.12, pull-through floating head: a straight line in the figure, read from its end points (87.7 mm at 0.2 m, 97.1 mm at 1.2 m)
export const clearance = Db => (87.71 + 9.40 * (Db - 0.2)) / 1e3;
export const rhoV = (Tm = (EX.T1 + EX.T2) / 2) => EX.Mw / 22.4 * 273 / (273 + Tm) * EX.P;               // p. 888
export const rows = Db => { const nc = Math.round(Db / EX.pt); return { nc, Nr: Math.round(2 / 3 * nc) }; };   // tubes in the centre row and two-thirds of it, both as whole tubes as the book writes them
export const hcond = (W, L, N, Nr, rv = rhoV()) => { const Gh = W / (L * N); return { Gh, hc: 0.95 * EX.kL * (EX.rL * (EX.rL - rv) * EX.g / (EX.muL * Gh)) ** (1 / 3) * Nr ** (-1 / 6) }; };   // Eq 19.29
export const hwater = (t, ut) => 4200 * (1.35 + 0.02 * t) * ut ** 0.8 / (EX.di * 1e3) ** 0.2;           // Eq 19.17, di in mm
export function res(ho, hi, hdo = EX.hdo, hdi = EX.hdi) { const k = EX.do / EX.di; return { shell: 1 / ho, foulS: 1 / hdo, wall: EX.do * Math.log(k) / (2 * EX.kw), foulT: k / hdi, tube: k / hi }; }   // Eq 19.2
export const U = r => 1 / Object.values(r).reduce((a, b) => a + b, 0);
export const de = () => 1.27 / EX.do * (EX.pt ** 2 - 0.785 * EX.do ** 2);                               // Eq 19.22, square pitch

// one pass of the book’s calculation for N tubes
export function pass(N, W, mw, tm, L = EX.L, hdo = EX.hdo, hdi = EX.hdi) {
  const Db = bundle(N), { nc, Nr } = rows(Db), rv = rhoV(), { Gh, hc } = hcond(W, L, N, Nr, rv);
  const At = Math.PI / 4 * EX.di ** 2 * N / EX.Np, ut = mw / EX.rw / At, hi = hwater(tm, ut), r = res(hc, hi, hdo, hdi);
  return { N, Db, nc, Nr, rv, Gh, hc, At, ut, hi, r, U: U(r) };
}
export function drops(N, W, mw, L = EX.L) {
  const Db = bundle(N), cl = clearance(Db), Ds = Db + cl, lb = Ds, As = (EX.pt - EX.do) / EX.pt * Ds * lb, Gs = W / As, d = de(), rv = rhoV();
  const Res = Gs * d / EX.muv, jfs = shellJf(Res, EX.cut), us = Gs / rv, dPs = EX.half * 8 * jfs.v * (Ds / d) * (L / lb) * rv * us ** 2 / 2;       // Eq 19.26, viscosity correction neglected
  const At = Math.PI / 4 * EX.di ** 2 * N / EX.Np, ut = mw / EX.rw / At, Ret = ut * EX.rw * EX.di / EX.muw, jft = tubeJf(Ret), dPt = EX.Np * (8 * jft.v * L / EX.di + 2.5) * EX.rw * ut ** 2 / 2;   // Eq 19.20
  return { cl, Ds, lb, As, Gs, de: d, Res, jfs: jfs.v, us, dPs, Ret, jft: jft.v, dPt, chartOut: jfs.out || jft.out };
}

export function book() {
  const E = EX, W = E.m / 3600, Q = W * (E.Hv - E.Hl), mw = Q / (E.dtw * E.cpw), t2 = E.t1 + E.dtw, tm = (E.t1 + t2) / 2, Tm = (E.T1 + E.T2) / 2;
  const R = (E.T1 - E.T2) / (t2 - E.t1), S = (t2 - E.t1) / (E.T1 - E.t1), lm = lmtd(E.T1, E.T2, E.t1, t2), F = Ft(R, S), dTm = F * lm;
  const A1 = Q * 1e3 / (E.U1 * dTm), n1 = A1 / a1(), Tw = Tm - (Tm - tm) * E.U1 / E.hca, Tc = (Tm + Tw) / 2;
  const p1 = pass(E.N1, W, mw, tm), A2 = Q * 1e3 / (E.U2 * dTm), n2 = A2 / a1(), p2 = pass(E.N2, W, mw, tm), d = drops(E.N2, W, mw);
  return { W, Q, mw, t2, tm, Tm, R, S, lm, F, dTm, A1, n1, Tw, Tc, p1, A2, n2, p2, d };
}

// ---------- tube layout of the drawn bundle (author): square pitch, three horizontal pass lanes, trimmed to the book’s 1,194 tubes ----------
export const LANE = 0.016, SPLIT = 8;                                                                 // extra gap at a pass partition; rows between the centre line and the second lane (author)
export function layout(N = EX.N2) {
  const Db = bundle(N), R = Db / 2 - EX.do / 2, pt = EX.pt, ys = [];
  for (let k = 0; k < 40; k++) { const y = pt / 2 + LANE / 2 + k * pt + (k >= SPLIT ? LANE : 0); if (y <= R) ys.push(y); }   // upper half: a lane on the centre line and one more above row SPLIT
  const T = [];
  ys.forEach(y => [1, -1].forEach(s => { for (let i = 0; i < 60; i++) { const x = pt / 2 + i * pt; if (x * x + y * y <= R * R + 1e-12) { T.push([x, s * y]); T.push([-x, s * y]); } } }));
  T.sort((a, b) => (b[0] ** 2 + b[1] ** 2) - (a[0] ** 2 + a[1] ** 2) || b[1] - a[1] || b[0] - a[0]);
  const full = T.length; return { Db, R, full, tubes: T.slice(Math.max(0, full - N)), ys };                 // the outermost positions are left empty until N tubes remain
}
let _LAY; export const LAY = () => _LAY || (_LAY = layout());
// share of the tubes whose top is under a condensate level z (m above the bottom of the shell); the bundle is concentric with the shell
export function covered(z, Ds) { const T = LAY().tubes, yb = -Ds / 2; let n = 0; T.forEach(([, y]) => { if (y + EX.do / 2 <= yb + z + 1e-9) n++; }); return n / T.length; }

export const DEF = { m: EX.m, t1: EX.t1, dtw: EX.dtw, L: EX.L, Ua: EX.U2, hd: EX.hdo, mw2: null, z: 0 };
export function live(p = DEF) {
  const E = EX, W = p.m / 3600, Q = W * (E.Hv - E.Hl), mw = Q / (p.dtw * E.cpw), t2 = p.t1 + p.dtw, tm = (p.t1 + t2) / 2;
  const R = (E.T1 - E.T2) / p.dtw, S = p.dtw / (E.T1 - p.t1), lm = lmtd(E.T1, E.T2, p.t1, t2), F = Ft(R, S), dTm = F * lm;
  const A = Q * 1e3 / (p.Ua * dTm), n = A / a1(p.L), N = Math.ceil(n - 1e-9), ps = pass(N, W, mw, tm, p.L, p.hd, p.hd), d = drops(N, W, mw, p.L);                 // the book’s steps for these inputs
  const u = ps.U, ratio = u / p.Ua, share = Object.fromEntries(Object.entries(ps.r).map(([k, x]) => [k, x * u]));
  // author: the finished unit of the book (1,194 tubes, 4.88 m, shell 1,130 mm)
  const N2 = E.N2, L2 = E.L, b = drops(N2, E.m / 3600, 1), Ds = b.Ds, f = covered(p.z, Ds), Nc = Math.round(N2 * (1 - f)), Ac = Nc * a1(L2), Af = (N2 - Nc) * a1(L2);
  const bk = book(), mw2 = p.mw2 == null ? bk.mw : p.mw2, At = Math.PI / 4 * E.di ** 2 * N2 / E.Np, ut2 = mw2 / E.rw / At, Nr = rows(bundle(N2)).Nr;
  const at = w => { const q = w * (E.Hv - E.Hl), to = p.t1 + q / (mw2 * E.cpw); if (!(to < E.T2) || Nc < 1) return null;
    const r = (E.T1 - E.T2) / (to - p.t1), s = (to - p.t1) / (E.T1 - p.t1), ft = Ft(r, s); if (!(ft > 0)) return null;
    const hc = hcond(w, L2, Nc, Nr).hc, hi = hwater((p.t1 + to) / 2, ut2), uu = U(res(hc, hi, p.hd, p.hd)); return { q, to, ft, hc, hi, U: uu, can: uu * Ac * ft * lmtd(E.T1, E.T2, p.t1, to) / 1e3 }; };
  let lo = 1e-3, hi = 60, ok = false;                                                                  // kg/s; capacity is where the unit can just transfer the latent load
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2, s = at(mid); if (s && s.can >= s.q) { lo = mid; ok = true; } else hi = mid; }
  const c = at(lo) || { q: 0, to: p.t1, ft: NaN, hc: NaN, hi: NaN, U: NaN }, Uf = U(res(E.hsub, hwater((p.t1 + c.to) / 2, ut2), p.hd, p.hd));
  const cap = ok ? lo * 3600 : 0;
  return { W, Q, mw, t2, tm, R, S, lm, F, dTm, A, n, N, ...ps, share, ratio, ...d, a1: a1(p.L),
    f, Nc, Nf: N2 - Nc, Ac, Af, mw2, ut2, cap, Qc: c.q, t2c: c.to, Fc: c.ft, hcc: c.hc, hic: c.hi, Uc: c.U, Uf, over: cap / E.m, Ds2: Ds,
    flags: { short: u < p.Ua, slow: ps.ut < 1.5, fast: ps.ut > 2.5, slow2: ut2 < 1.5, fast2: ut2 > 2.5, ft: F < 0.75, under: cap < E.m, tlim: ok && c.can > c.q * 1.0001, chart: d.chartOut } };
}

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th];
export const EXPLAIN = {
  C4: ['Passes. The book reads 0.92 from Fig. 19.19; Eq 19.8, which the figure plots, gives 0.910. The points that follow from it (C5, C6, C8, C19, C20) carry this 1 % and are judged as chart readings; their “b” points use the book’s 16 °C.', 'ผ่าน หนังสืออ่าน 0.92 จาก Fig. 19.19 ส่วนสมการ 19.8 ซึ่งเป็นที่มาของกราฟให้ 0.910 จุดที่ต่อจากค่านี้ (C5, C6, C8, C19, C20) จึงต่างประมาณ 1 % และตัดสินแบบค่าที่อ่านจากกราฟ จุด “b” ใช้ 16 °C ของหนังสือ'],
  C7: ['Arithmetic slip in the book: π × 0.020 × 4.88 = 0.3066 m², printed as 0.305.', 'หนังสือคำนวณคลาดเคลื่อน π × 0.020 × 4.88 = 0.3066 m² แต่พิมพ์ 0.305'],
  C11: RND('(52.5 + 42.0)/2 = 47.25, written as 47.', '(52.5 + 42.0)/2 = 47.25 เขียนเป็น 47'),
  C13: RND('12.5/(4.88 × 992) = 2.58 × 10⁻³, written as 2.6 × 10⁻³.', '12.5/(4.88 × 992) = 2.58 × 10⁻³ เขียนเป็น 2.6 × 10⁻³'),
  C26: ['Slip in the book. Its own Eq 19.2 with its own 1447 and 7097 gives 794, not 773 (see C26b). The first trial, same equation, gives the printed 786 (C18b). A likely cause: the first trial’s 1375 with the new 7097 gives 772. The conclusion still holds: 794 is above the assumed 750.', 'ค่าที่หนังสือพิมพ์คลาดเคลื่อน เพราะสมการ 19.2 ของหนังสือเองกับค่า 1447 และ 7097 ให้ 794 ไม่ใช่ 773 (ดู C26b) รอบแรกซึ่งใช้สมการเดียวกันได้ 786 ตรงกับที่พิมพ์ (C18b) สาเหตุที่น่าจะเป็นคือใช้ 1375 ของรอบแรกกับ 7097 ค่าใหม่ ซึ่งให้ 772 ข้อสรุปยังเหมือนเดิม เพราะ 794 สูงกว่าค่าสมมติ 750'],
  C26b: ['1/U = 1/1447 + 1/6000 + 0.020 ln(20/16.8)/(2 × 50) + (20/16.8)/6000 + (20/16.8)/7097 gives U = 794. The printed 773 does not follow from the line above it.', '1/U = 1/1447 + 1/6000 + 0.020 ln(20/16.8)/(2 × 50) + (20/16.8)/6000 + (20/16.8)/7097 ได้ U = 794 ค่า 773 ที่พิมพ์ไม่ตรงกับบรรทัดก่อนหน้า'],
  C27: ['Passes. The book cites “Fig. 19.10” for the clearance; in this edition the clearance chart is Fig. 19.12 (p. 836). The pull-through line gives 95.6 mm at 1,035 mm.', 'ผ่าน หนังสืออ้าง “Fig. 19.10” สำหรับระยะห่าง แต่ในฉบับนี้กราฟระยะห่างคือ Fig. 19.12 (หน้า 836) เส้น pull-through ให้ 95.6 mm ที่ 1,035 mm'],
  C35: ['Passes as a chart reading. See C35b for the book’s own line.', 'ผ่านในฐานะค่าที่อ่านจากกราฟ ดู C35b สำหรับบรรทัดของหนังสือเอง'],
  C35b: ['Arithmetic in the book: ½ × 8 × 0.022 × (1130/19.8) × (4.88/1.130) × 19.5 × 2.51²/2 = 1332 N/m², printed as 1322. Still 1.3 kPa.', 'หนังสือคำนวณคลาดเคลื่อน ½ × 8 × 0.022 × (1130/19.8) × (4.88/1.130) × 19.5 × 2.51²/2 = 1332 N/m² แต่พิมพ์ 1322 เมื่อปัดแล้วยังได้ 1.3 kPa เท่ากัน'],
  C37: ['The book reads 3.5 × 10⁻³ from Fig. 19.24 at Re = 44,208. The curve of that figure, digitized from the page, gives 3.3 × 10⁻³, about 6 % lower. The same curve reproduces the reading of Ex 19.3 within 2 %.', 'หนังสืออ่าน 3.5 × 10⁻³ จาก Fig. 19.24 ที่ Re = 44,208 เส้นกราฟของรูปนั้นซึ่งถอดค่าจากหน้าหนังสือให้ 3.3 × 10⁻³ ต่ำกว่าประมาณ 6 % เส้นเดียวกันนี้ให้ค่าตรงกับที่ Ex 19.3 อ่านไว้ภายใน 2 %'],
  C38: ['Follows from C37: with 3.3 × 10⁻³ the pressure drop is 51 kPa instead of 53 kPa. With the book’s 3.5 × 10⁻³ the printed value is reproduced (C38b).', 'เป็นผลจาก C37 เมื่อใช้ 3.3 × 10⁻³ ความดันลดเป็น 51 kPa แทน 53 kPa ถ้าใช้ 3.5 × 10⁻³ ของหนังสือจะได้ค่าที่พิมพ์ (C38b)'],
};
export function testPoints() {
  const d = book(), E = EX, t = 0.005, r = 0.02, W2 = 'W/m²°C', b = ' (from the book’s printed values)', bt = ' (จากค่าที่หนังสือพิมพ์)';
  const k = E.do / E.di, Ub = (ho, hi) => 1 / (1 / ho + 1 / 6000 + E.do * Math.log(k) / (2 * 50) + k / 6000 + k / hi);
  const P = [
    ['C1', 'Heat given up by the vapour', 'ความร้อนที่ไอคายออก', d.Q, 4368.8, 'kW', t],
    ['C2', 'Cooling water flow', 'อัตราไหลน้ำหล่อเย็น', d.mw, 104.5, 'kg/s', t],
    ['C3', 'Log mean temperature difference', 'ผลต่างอุณหภูมิเฉลี่ยเชิงล็อก', d.lm, 17.4, '°C', t],
    ['C4', 'Correction factor Ft (Eq 19.8; the book reads Fig. 19.19)', 'ตัวแก้ Ft (สมการ 19.8 หนังสืออ่านจาก Fig. 19.19)', d.F, 0.92, '–', r],
    ['C5', 'Mean temperature difference', 'ผลต่างอุณหภูมิเฉลี่ยที่แก้แล้ว', d.dTm, 16, '°C', r],
    ['C6', 'Trial area with U = 900', 'พื้นที่ลองครั้งแรกเมื่อ U = 900', d.A1, 303, 'm²', r],
    ['C6b', 'Trial area' + b, 'พื้นที่ลองครั้งแรก' + bt, 4368.8e3 / (900 * 16), 303, 'm²', t],
    ['C7', 'Outside area of one tube', 'พื้นที่ผิวนอกต่อท่อ', a1(), 0.305, 'm²', t],
    ['C8', 'Number of tubes, first trial', 'จำนวนท่อ ลองครั้งแรก', d.n1, 992, '–', r],
    ['C8b', 'Number of tubes, first trial' + b, 'จำนวนท่อ ลองครั้งแรก' + bt, 303 / 0.305, 992, '–', t],
    ['C9', 'Bundle diameter for 992 tubes', 'เส้นผ่านศูนย์กลาง bundle ของ 992 ท่อ', d.p1.Db * 1e3, 954, 'mm', t],
    ['C10', 'Tube wall temperature', 'อุณหภูมิผนังท่อ', d.Tw, 42.0, '°C', t],
    ['C11', 'Mean condensate temperature', 'อุณหภูมิเฉลี่ยของฟิล์มของเหลวควบแน่น', d.Tc, 47, '°C', t],
    ['C12', 'Vapour density', 'ความหนาแน่นไอ', d.p1.rv, 19.5, 'kg/m³', t],
    ['C13', 'Tube loading, 992 tubes', 'ภาระของเหลวควบแน่นต่อความยาวท่อ 992 ท่อ', d.p1.Gh * 1e3, 2.6, 'g/s·m', t],
    ['C14', 'Condensing coefficient, 992 tubes', 'สัมประสิทธิ์การควบแน่น 992 ท่อ', d.p1.hc, 1375, W2, t],
    ['C14b', 'Condensing coefficient, 992 tubes' + b, 'สัมประสิทธิ์การควบแน่น 992 ท่อ' + bt, 0.95 * 0.13 * (551 * (551 - 19.5) * 9.81 / (0.16e-3 * 2.6e-3)) ** (1 / 3) * 25 ** (-1 / 6), 1375, W2, t],
    ['C15', 'Tube cross-section per pass, 992 tubes', 'พื้นที่หน้าตัดท่อต่อ pass 992 ท่อ', d.p1.At, 0.055, 'm²', t],
    ['C16', 'Water velocity, 992 tubes', 'ความเร็วน้ำในท่อ 992 ท่อ', d.p1.ut, 1.91, 'm/s', t],
    ['C17', 'Water-side coefficient, 992 tubes', 'สัมประสิทธิ์ฝั่งน้ำ 992 ท่อ', d.p1.hi, 8218, W2, t],
    ['C18', 'Overall coefficient, 992 tubes', 'สัมประสิทธิ์รวม U 992 ท่อ', d.p1.U, 786, W2, t],
    ['C18b', 'Overall coefficient, 992 tubes' + b, 'สัมประสิทธิ์รวม U 992 ท่อ' + bt, Ub(1375, 8218), 786, W2, t],
    ['C19', 'Area with U = 750', 'พื้นที่เมื่อ U = 750', d.A2, 364, 'm²', r],
    ['C19b', 'Area with U = 750' + b, 'พื้นที่เมื่อ U = 750' + bt, 4368e3 / (750 * 16), 364, 'm²', t],
    ['C20', 'Number of tubes, second trial', 'จำนวนท่อ ลองครั้งที่สอง', d.n2, 1194, '–', r],
    ['C20b', 'Number of tubes, second trial' + b, 'จำนวนท่อ ลองครั้งที่สอง' + bt, 364 / 0.305, 1194, '–', t],
    ['C21', 'Bundle diameter for 1,194 tubes', 'เส้นผ่านศูนย์กลาง bundle ของ 1,194 ท่อ', d.p2.Db * 1e3, 1035, 'mm', t],
    ['C22', 'Tube loading, 1,194 tubes', 'ภาระของเหลวควบแน่นต่อความยาวท่อ 1,194 ท่อ', d.p2.Gh * 1e3, 2.15, 'g/s·m', t],
    ['C23', 'Condensing coefficient, 1,194 tubes', 'สัมประสิทธิ์การควบแน่น 1,194 ท่อ', d.p2.hc, 1447, W2, t],
    ['C24', 'Water velocity, 1,194 tubes', 'ความเร็วน้ำในท่อ 1,194 ท่อ', d.p2.ut, 1.59, 'm/s', t],
    ['C25', 'Water-side coefficient, 1,194 tubes', 'สัมประสิทธิ์ฝั่งน้ำ 1,194 ท่อ', d.p2.hi, 7097, W2, t],
    ['C26', 'Overall coefficient, 1,194 tubes', 'สัมประสิทธิ์รวม U 1,194 ท่อ', d.p2.U, 773, W2, t],
    ['C26b', 'Overall coefficient, 1,194 tubes' + b, 'สัมประสิทธิ์รวม U 1,194 ท่อ' + bt, Ub(1447, 7097), 773, W2, t],
    ['C27', 'Shell–bundle clearance (Fig. 19.12)', 'ระยะห่าง shell กับ bundle (Fig. 19.12)', d.d.cl * 1e3, 95, 'mm', r],
    ['C28', 'Shell inside diameter', 'เส้นผ่านศูนย์กลางใน shell', d.d.Ds * 1e3, 1130, 'mm', t],
    ['C29', 'Shell-side cross-flow area', 'พื้นที่การไหลขวางฝั่ง shell', d.d.As, 0.255, 'm²', t],
    ['C30', 'Shell-side mass velocity', 'ความเร็วเชิงมวลฝั่ง shell', d.d.Gs, 49.02, 'kg/s·m²', t],
    ['C31', 'Equivalent diameter', 'เส้นผ่านศูนย์กลางเทียบเท่า', d.d.de * 1e3, 19.8, 'mm', t],
    ['C32', 'Shell-side Reynolds number', 'Reynolds number ฝั่ง shell', d.d.Res, 121325, '–', t],
    ['C33', 'Shell-side friction factor (Fig. 19.30)', 'friction factor ฝั่ง shell (Fig. 19.30)', d.d.jfs, 2.2e-2, '–', r],
    ['C34', 'Vapour velocity in the shell', 'ความเร็วไอใน shell', d.d.us, 2.51, 'm/s', t],
    ['C35', 'Shell-side pressure drop', 'ความดันลดฝั่ง shell', d.d.dPs, 1322, 'N/m²', r],
    ['C35b', 'Shell-side pressure drop' + b, 'ความดันลดฝั่ง shell' + bt, 0.5 * 8 * 2.2e-2 * (1130 / 19.8) * (4.88 / 1.130) * 19.5 * 2.51 ** 2 / 2, 1322, 'N/m²', t],
    ['C36', 'Tube-side Reynolds number', 'Reynolds number ฝั่งท่อ', d.d.Ret, 44208, '–', t],
    ['C37', 'Tube-side friction factor (Fig. 19.24)', 'friction factor ฝั่งท่อ (Fig. 19.24)', d.d.jft, 3.5e-3, '–', r],
    ['C38', 'Tube-side pressure drop', 'ความดันลดฝั่งท่อ', d.d.dPt, 53388, 'N/m²', r],
    ['C38b', 'Tube-side pressure drop' + b, 'ความดันลดฝั่งท่อ' + bt, 4 * (8 * 3.5e-3 * 4.88 / 16.8e-3 + 2.5) * 993 * 1.59 ** 2 / 2, 53388, 'N/m²', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
