// Globe control valve — Towler & Sinnott (2022) Ex 20.13, p. 996 (Eq 20.32, §20.11, pp. 995–996) and
// Emerson, Control Valve Handbook (5th ed.), §5.8 liquid sizing with its sample problem §5.8.4 (pp. 99–103), §5.11 actuator sizing (pp. 111–114).
// Added by the author, not part of either example: travel from the relative flow coefficient (linear, or equal-percentage written as R^(x − 1)),
// and the stem force balance A + B + C of §5.11.1 set against the spring of an air-to-open actuator in the way of the §5.11.2 example.
export const EX = { Q: 0.2, SG: 1.03, dP: 1.25, N: 0.865, T: 40 };                                    // Towler Ex 20.13, p. 996
export const RULE = [{ f: 2, open: 50 }, { f: 1.3 / 0.7, open: 54, fBook: 1.85 }];                    // §20.11, pp. 995–996
export const EM = { q: 800, P1: 314.7, P2: 289.7, dP: 25, SG: 0.50, Pv: 124.3, Pc: 616.3, D: 7.98, N1: 1.0, N2: 890 };   // Emerson §5.8.4, p. 102; constants p. 99
// valve sizes offered in the live panel: NPS 3 and 4 as used in the sample problem (pp. 102–103); NPS 2 and 6 from the table of §5.10.1 (p. 109), equal-percentage cage
export const VALVES = [
  { nps: 2, d: 2, Cv: 59.7, FL: 0.85, port: 2.3125, travel: 1.125, src: 't' },
  { nps: 3, d: 3, Cv: 121, FL: 0.89, port: 3.4375, travel: 1.5, src: 's' },
  { nps: 4, d: 4, Cv: 203, FL: 0.91, port: 4.375, travel: 2, src: 's' },
  { nps: 6, d: 6, Cv: 394, FL: 0.85, port: 7, travel: 2, src: 't' },
];
export const TABLE4 = { Cv: 224, FL: 0.82 };                                                          // NPS 4 equal-percentage in the table of §5.10.1, p. 109
export const UNB = { 2.3125: [4.20, 0.27], 3.4375: [9.28, 0.118], 4.375: [15.03, 0.154], 7: [38.48, 0.81] };   // in², unbalanced / balanced, Fig 5.2, p. 111
export const SEATLOAD = [20, 40, 40, 300];                                                            // lb per lineal inch, Class II, III, IV (port up to 4-3/8 in), VI; Fig 5.4, p. 112
export const SEATCLASS = ['II', 'III', 'IV', 'VI'];
export const PACK = [75, 112.5, 440];                                                                 // lbf, 3/4 in stem, Class 300: PTFE single, PTFE double, graphite; Fig 5.5, p. 113
export const ACT = { need: 275, area: 100, bsLo: 6, bsHi: 15, opLo: 3, opHi: 15 };                    // §5.11.2, p. 114
export const PSI = 6.894757, GPM = 0.2271247, LBF = 4.448222, IN = 25.4;                               // kPa per psi, m³/h per US gpm, N per lbf, mm per inch

export const cvBasic = (Q, SG, dP, N = EX.N) => Q / N * Math.sqrt(SG / dP);                           // Towler Eq 20.32
export const k1 = (d, D) => 0.5 * (1 - d * d / (D * D)) ** 2;                                         // inlet reducer, Emerson p. 101
export const k2 = (d, D) => 1.0 * (1 - d * d / (D * D)) ** 2;                                         // outlet reducer
export const kB = (d, D) => 1 - (d / D) ** 4;                                                         // Bernoulli coefficient
export const fP = (sumK, Cv, d, N2 = EM.N2) => (1 + sumK / N2 * (Cv / (d * d)) ** 2) ** -0.5;         // piping geometry factor
export const fLP = (kIn, Cv, d, FL, N2 = EM.N2) => (kIn / N2 * (Cv / (d * d)) ** 2 + 1 / (FL * FL)) ** -0.5;   // kIn = K1 + KB1
export const fF = (Pv, Pc) => 0.96 - 0.28 * Math.sqrt(Pv / Pc);                                       // liquid critical pressure ratio factor
export const dPchoked = (FLP, FP, P1, FF, Pv) => (FLP / FP) ** 2 * (P1 - FF * Pv);
export const cvReq = (q, FP, dP, SG, N1 = EM.N1) => q / (N1 * FP * Math.sqrt(dP / SG));               // Emerson §5.8.3
// travel as a fraction of rated travel for a relative flow coefficient c = Cv/Cv(rated)
export const travel = (c, kind, R = 50) => c <= 0 ? 0 : kind ? Math.max(0, 1 + Math.log(c) / Math.log(R)) : c;   // kind 1: equal-percentage, 0: linear

// one pass of the Emerson procedure for a valve of nominal size d (in), rated Cv and FL, in a line of inside diameter D (in); D = d means no reducers
export function size(q, P1, dP, SG, Pv, Pc, v, D) {
  const red = D > v.d, K1 = red ? k1(v.d, D) : 0, K2 = red ? k2(v.d, D) : 0, KB1 = red ? kB(v.d, D) : 0, sumK = K1 + K2;
  const FP = fP(sumK, v.Cv, v.d), FLP = red ? fLP(K1 + KB1, v.Cv, v.d, v.FL) : v.FL, FF = fF(Pv, Pc), dPch = dPchoked(FLP, FP, P1, FF, Pv), dPs = Math.min(dP, dPch), Cv = cvReq(q, FP, dPs, SG);
  return { K1, K2, KB1, sumK, FP, FLP, FF, dPch, dPs, Cv };
}
export function book() {
  const E = EX, cv = cvBasic(E.Q, E.SG, E.dP), M = EM, a = size(M.q, M.P1, M.dP, M.SG, M.Pv, M.Pc, VALVES[1], M.D), b = size(M.q, M.P1, M.dP, M.SG, M.Pv, M.Pc, VALVES[2], M.D);
  return { cv, sel: cv * RULE[0].f, f2: RULE[1].f, open1: 100 / RULE[0].f, open2: 100 / RULE[1].f, a, b, act: (ACT.bsLo - ACT.opLo) * ACT.area, area438: Math.PI / 4 * 4.375 ** 2, area7: Math.PI / 4 * 49 };
}

export const DEF = { Q: 0.2, SG1: 1.03, dP1: 1.25, rule: 0, dPsys: 2.5,                                // Towler part (dPsys: author's value for the rest of the system)
  q: 800, dP: 25, SG: 0.50, Pv: 124.3, vi: 2, red: 1,                                                 // Emerson part
  kind: 1, R: 50, bal: 1, cls: 2, pack: 0, area: 150, bsLo: 6, bsHi: 15, pMin: 0, supply: 20 };      // author's part
export function live(p = DEF) {
  // Towler Ex 20.13
  const cv1 = cvBasic(p.Q, p.SG1, p.dP1), f = RULE[p.rule].f, sel1 = cv1 * f, share = p.dP1 / (p.dP1 + p.dPsys);
  // Emerson §5.8
  const M = EM, v = VALVES[p.vi], D = p.red ? M.D : v.d, s = size(p.q, M.P1, p.dP, p.SG, p.Pv, M.Pc, v, D), P2 = M.P1 - p.dP, choked = p.dP >= s.dPch, rel = s.Cv / v.Cv;
  // author: travel
  const x = travel(Math.min(rel, 1), p.kind, p.R), xLin = travel(Math.min(rel, 1), 0), xEq = travel(Math.min(rel, 1), 1, p.R), x1Lin = 1 / f, x1Eq = travel(1 / f, 1, p.R);
  // author: stem forces at shutoff, Emerson §5.11.1 (lbf)
  const au = UNB[v.port][p.bal ? 1 : 0], dPshut = M.P1 - 14.7, A = dPshut * au, load = p.cls === 2 && v.port > 4.375 ? 80 : SEATLOAD[p.cls], B = load * Math.PI * v.port, C = PACK[p.pack], need = A + B + C;
  const avail = (p.bsLo - p.pMin) * p.area, pOpen = p.bsHi + C / p.area, pOff = p.bsLo + (A + C) / p.area, cvd2 = v.Cv / (v.d * v.d);
  return { cv1, f, sel1, share, x1Lin, x1Eq, v, D, ...s, P2, rel, x, xLin, xEq, lift: x * v.travel, au, dPshut, A, B, C, load, need, avail, pOpen, pOff, cvd2,
    qSI: p.q * GPM, dPSI: p.dP * PSI, dPchSI: s.dPch * PSI, needN: need * LBF, availN: avail * LBF,
    flags: { lowDP: p.dP1 < 1.0, lowShare: share < 0.30, choked, cavit: choked && P2 > p.Pv, flash: P2 <= p.Pv, over: rel > 1, lowTravel: rel <= 1 && x < 0.10, cvd2: cvd2 >= 30, weak: avail < need, lowSupply: p.supply < Math.max(pOpen, pOff) } };
}

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th];
export const EXPLAIN = {
  T3: ['Passes. 1.3/0.7 = 1.857; the book writes 1.85.', 'ผ่าน 1.3/0.7 = 1.857 หนังสือเขียน 1.85'],
  T4: ['Passes. The ratio of the required to the selected flow coefficient is 50 %. That is the same as 50 % travel only for a valve with a linear characteristic; the book says “about 50 % open”.', 'ผ่าน อัตราส่วน Cv ที่ต้องการต่อ Cv ที่เลือกคือ 50 % ซึ่งเท่ากับระยะเปิด 50 % เฉพาะวาล์วที่มีคุณลักษณะแบบ linear หนังสือเขียนว่า “about 50 % open”'],
  E6: RND('0.96 − 0.28 × √(124.3/616.3) = 0.8343, printed as 0.83. The deviation is 0.51 %, just over the 0.5 % limit.', '0.96 − 0.28 × √(124.3/616.3) = 0.8343 พิมพ์เป็น 0.83 ต่างกัน 0.51 % เกินเกณฑ์ 0.5 % เล็กน้อย'),
  E7: ['The book puts its rounded 0.81, 0.90 and 0.83 into the equation and gets 171 psi (point E7b). With the unrounded factors the result is 168.2 psi. It does not change the answer: the actual pressure drop of 25 psi is far below either value.', 'หนังสือแทนค่าที่ปัดแล้ว 0.81, 0.90 และ 0.83 ลงในสมการ ได้ 171 psi (ข้อ E7b) เมื่อใช้ค่าที่ไม่ปัดจะได้ 168.2 psi คำตอบไม่เปลี่ยน เพราะความดันลดจริง 25 psi ต่ำกว่าทั้งสองค่ามาก'],
  E8: ['Passes. The book uses F<sub>P</sub> = 0.9 (point E8b); with 0.9036 the result is 125.2. Both are above the rated 121 of the NPS 3 valve.', 'ผ่าน หนังสือใช้ F<sub>P</sub> = 0.9 (ข้อ E8b) เมื่อใช้ 0.9036 ได้ 125.2 ทั้งสองค่าสูงกว่า Cv 121 ของวาล์ว NPS 3'],
  A2: ['Passes. The table gives 15.03 in² for the 4-3/8 inch port: the area of the port circle.', 'ผ่าน ตารางให้ 15.03 in² สำหรับ port 4-3/8 นิ้ว ซึ่งคือพื้นที่วงกลมของ port'],
};
export function testPoints() {
  const d = book(), t = 0.005, b = ' (from the book’s printed values)', bt = ' (จากค่าที่หนังสือพิมพ์)', n3 = ', NPS 3 valve', n4 = ', NPS 4 valve', t3 = ' วาล์ว NPS 3', t4 = ' วาล์ว NPS 4';
  const P = [
    ['T1', 'Towler Ex 20.13: flow coefficient at normal flow (Eq 20.32)', 'Towler Ex 20.13: Cv ที่อัตราไหลปกติ (สมการ 20.32)', d.cv, 0.210, '–', t],
    ['T2', 'Towler Ex 20.13: flow coefficient of the valve to select', 'Towler Ex 20.13: Cv ของวาล์วที่เลือก', d.sel, 0.42, '–', t],
    ['T3', 'Towler §20.11: factor of the 1.3 / 0.7 rule', 'Towler §20.11: ตัวคูณของกฎ 1.3 / 0.7', d.f2, 1.85, '–', t],
    ['T4', 'Towler: required / selected Cv with the factor 2', 'Towler: Cv ที่ต้องการ / Cv ที่เลือก เมื่อใช้ตัวคูณ 2', d.open1, 50, '%', t],
    ['T5', 'Towler: required / selected Cv with the 1.3 / 0.7 rule', 'Towler: Cv ที่ต้องการ / Cv ที่เลือก เมื่อใช้กฎ 1.3 / 0.7', d.open2, 54, '%', t],
    ['E1', 'Emerson §5.8.4: inlet reducer coefficient K1' + n3, 'Emerson §5.8.4: สัมประสิทธิ์ข้อลดขาเข้า K1' + t3, d.a.K1, 0.37, '–', t],
    ['E2', 'Bernoulli coefficient KB1' + n3, 'สัมประสิทธิ์ Bernoulli KB1' + t3, d.a.KB1, 0.98, '–', t],
    ['E3', 'Sum of the reducer coefficients ΣK' + n3, 'ผลรวมสัมประสิทธิ์ข้อลด ΣK' + t3, d.a.sumK, 1.11, '–', t],
    ['E4', 'Piping geometry factor FP' + n3, 'ตัวประกอบรูปทรงท่อ FP' + t3, d.a.FP, 0.90, '–', t],
    ['E5', 'Combined factor FLP' + n3, 'ตัวประกอบรวม FLP' + t3, d.a.FLP, 0.81, '–', t],
    ['E6', 'Liquid critical pressure ratio factor FF', 'ตัวประกอบอัตราส่วนความดันวิกฤตของของเหลว FF', d.a.FF, 0.83, '–', t],
    ['E7', 'Choked pressure drop' + n3, 'ความดันลดที่การไหลเริ่ม choke' + t3, d.a.dPch, 171, 'psi', t],
    ['E7b', 'Choked pressure drop' + b, 'ความดันลดที่การไหลเริ่ม choke' + bt, (0.81 / 0.90) ** 2 * (314.7 - 0.83 * 124.3), 171, 'psi', t],
    ['E8', 'Required flow coefficient' + n3, 'Cv ที่ต้องการ' + t3, d.a.Cv, 125.7, '–', t],
    ['E8b', 'Required flow coefficient' + n3 + b, 'Cv ที่ต้องการ' + t3 + bt, 800 / (1.0 * 0.9 * Math.sqrt(25 / 0.5)), 125.7, '–', t],
    ['E9', 'Sum of the reducer coefficients ΣK' + n4, 'ผลรวมสัมประสิทธิ์ข้อลด ΣK' + t4, d.b.sumK, 0.84, '–', t],
    ['E10', 'Piping geometry factor FP' + n4, 'ตัวประกอบรูปทรงท่อ FP' + t4, d.b.FP, 0.93, '–', t],
    ['E11', 'Required flow coefficient' + n4, 'Cv ที่ต้องการ' + t4, d.b.Cv, 121.7, '–', t],
    ['E11b', 'Required flow coefficient' + n4 + b, 'Cv ที่ต้องการ' + t4 + bt, 800 / (1.0 * 0.93 * Math.sqrt(25 / 0.5)), 121.7, '–', t],
    ['A1', 'Emerson §5.11.2: spring force available to close', 'Emerson §5.11.2: แรงสปริงที่ใช้ปิดวาล์ว', d.act, 300, 'lbf', t],
    ['A2', 'Emerson Fig 5.2: unbalance area, 4-3/8 inch port', 'Emerson Fig 5.2: พื้นที่ไม่สมดุล port 4-3/8 นิ้ว', d.area438, 15.03, 'in²', t],
    ['A3', 'Emerson Fig 5.2: unbalance area, 7 inch port', 'Emerson Fig 5.2: พื้นที่ไม่สมดุล port 7 นิ้ว', d.area7, 38.48, 'in²', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
