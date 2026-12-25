// Pressure vessel (tall column on a skirt) — model. Towler & Sinnott (2022) ch. 14.
// Part 1: Ex 14.2 (shell under pressure, dead weight and wind). Part 2: Ex 14.3 (skirt support).
// Part 3: Ex 14.1 (cylinder and heads under pressure) and, added by the author, the hydraulic test pressure of Eq 14.50 with the head of water.
export const G0 = 9.81;                                                   // m/s², as used in Ex 14.2 and 14.3
export const KSI = 6.8948;                                                // N/mm² per ksi, note 2 of Table 14.2
export const BAR = 0.1;                                                   // N/mm² per bar
// Ex 14.2: operating pressure (bar abs), inside diameter (m), height between tangent lines (m), allowable stress (N/mm²), joint efficiency,
// number of plates, insulation thickness (mm) and density (kg/m³), wind speed (km/h), course thicknesses from the top (mm), weight factor of Eq 14.33
export const EX2 = { Pop: 10, Pd: 10, Di: 2, Hv: 50, S: 135, E: 1, N: 100, tins: 75, rhoIns: 130, uw: 160, courses: [10, 12, 14, 16, 18], Cw: 1.15, wPlate: 1.2, rhoW: 1000 };
// Ex 14.3: skirt height (m), allowable stress and Young's modulus (N/mm²), joint efficiency, trial thickness (mm), base angle (degrees), corrosion allowance (mm)
export const EX3 = { Hs: 3, Ss: 89, EY: 200000, Es: 0.85, tsk: 18, theta: 90, ca: 2 };
// Ex 14.1: operating pressure (bar abs), inside diameter (m), allowable stress used in the calculation (N/mm²), corrosion allowance (mm), flat head factor and bolt circle (m)
export const EX1 = { Pop: 14, Pd: 14.3, Di: 1.5, S: 89, Sksi: 12.9, E: 1, c: 2, C: 0.25, De: 1.7 };
export const SA_KSI = 20.0, SY_KSI = 30;                                  // Table 14.2: maximum allowable stress at 100 °F and minimum yield strength of every 18Cr stainless steel row with nickel (304, 347, 321, 316)
export const NC = 5;

// ---------- equations (N, mm, N/mm² unless noted) ----------
export const tCyl = (P, Di, S, E = 1) => P * Di / (2 * S * E - 1.2 * P);             // Eq 14.13
export const tHemi = (P, Di, S, E = 1) => P * Di / (4 * S * E - 0.4 * P);            // Eq 14.17
export const tEllip = (P, Di, S, E = 1) => P * Di / (2 * S * E - 0.2 * P);           // Eq 14.18
export const tTori = (P, Rc, S, E = 1) => 0.885 * P * Rc / (S * E - 0.1 * P);        // Eq 14.19
export const tFlat = (P, De, S, C, E = 1) => De * Math.sqrt(C * P / (S * E));        // Eq 14.16
export const wShell = (Cw, Dm, Hv, t) => 240 * Cw * Dm * (Hv + 0.8 * Dm) * t;        // Eq 14.33: N, with Dm and Hv in m and t in mm
export const windP = uw => 0.05 * uw * uw;                                           // Eq 14.37: N/m², wind speed in km/h
export const Iv = (Do, Di) => Math.PI / 64 * (Do ** 4 - Di ** 4);                    // Eq 14.24
export const sigC = (t, Do) => 2e4 * t / Do;                                         // Eq 14.31
// stresses at a plane x metres below the top tangent line, in a course of thickness t (mm); Wz is the weight carried at that plane (N), W the wind load (N/m)
export function plane(P, Dmm, t, Wz, W, x) {
  const sL = P * Dmm / (4 * t), sh = P * Dmm / (2 * t), sw = Wz / (Math.PI * (Dmm + t) * t), Do = Dmm + 2 * t, I = Iv(Do, Dmm), M = W * x * x / 2;   // Eqs 14.7, 14.10, 14.22, 14.34
  const sb = M * 1000 / I * (Dmm / 2 + t), up = sL - sw + sb, dn = sL - sw - sb, s3 = -0.5 * P;                                                   // Eqs 14.23, 14.28
  const dif = z => Math.max(Math.abs(sh - z), Math.abs(sh - s3), Math.abs(z - s3));
  return { t, x, sL, sh, sw, Do, I, M, sb, up, dn, s3, difUp: dif(up), difDn: dif(dn), dif: Math.max(dif(up), dif(dn)), sc: sigC(t, Do), comp: sw + sb };
}

export const DEF = { Pd: EX2.Pd, Di: EX2.Di, Hv: EX2.Hv, S: EX2.S, N: EX2.N, tins: EX2.tins, uw: EX2.uw, tb: 18, dt: 2,     // part 1
  Hs: EX3.Hs, tsk: EX3.tsk, Ss: EX3.Ss, Es: EX3.Es, theta: EX3.theta,                                                       // part 2
  P1: EX1.Pd, D1: EX1.Di, S1: EX1.S, c1: EX1.c, Sa: SA_KSI * KSI };                                                           // part 3

export function live(p = DEF) {
  const X = EX2, P = p.Pd * BAR, Dmm = p.Di * 1000;
  // part 1 (Ex 14.2)
  const courses = Array.from({ length: NC }, (_, i) => p.tb - p.dt * (NC - 1 - i)), tavg = courses.reduce((a, b) => a + b, 0) / NC, tmin = tCyl(P, Dmm, p.S, X.E);
  const Dm = p.Di + tavg / 1000, Wv = wShell(X.Cw, Dm, p.Hv, tavg), Apl = Math.PI / 4 * p.Di ** 2, Wpl = p.N * X.wPlate * Apl * 1000;
  const Vins = Math.PI * p.Di * p.Hv * p.tins / 1000, Wins = 2 * Vins * X.rhoIns * G0, Wtot = Wv + Wpl + Wins;
  const Pw = windP(p.uw), Deff = p.Di + 2 * (tavg + p.tins) / 1000, W = Pw * Deff, Mx = W * p.Hv ** 2 / 2;
  // each course is checked at its lower edge; the weight above an intermediate plane is taken in proportion to the height above it (author's)
  const rows = courses.map((t, i) => { const x = p.Hv * (i + 1) / NC; return plane(P, Dmm, t, Wtot * x / p.Hv, W, x); }), bot = rows[NC - 1];
  const Wwater = Math.PI / 12 * X.rhoW * G0 * (3 * p.Di ** 2 * p.Hv + 2 * p.Di ** 3);
  // part 2 (Ex 14.3)
  const Wcyl = Math.PI / 4 * p.Di ** 2 * p.Hv * X.rhoW * G0, Wtest = Wcyl + Wtot, Ms = W * (p.Hv + p.Hs) ** 2 / 2, sn = Math.sin(p.theta * Math.PI / 180);
  const sbs = 4 * Ms * 1000 / (Math.PI * (Dmm + p.tsk) * p.tsk * Dmm), swsT = Wtest / (Math.PI * (Dmm + p.tsk) * p.tsk), swsO = Wtot / (Math.PI * (Dmm + p.tsk) * p.tsk);   // Eqs 14.43, 14.44
  const sComp = sbs + swsT, sTens = sbs - swsO, limT = p.Ss * p.Es * sn, limC = 0.125 * EX3.EY * (p.tsk / Dmm) * sn;                                                       // Eqs 14.41, 14.42, 14.45, 14.46
  // part 3a (Ex 14.1): thickness for pressure alone, before the corrosion allowance
  const P1 = p.P1 * BAR, D1 = p.D1 * 1000, De = D1 + 200, h = { cyl: tCyl(P1, D1, p.S1), hemi: tHemi(P1, D1, p.S1), ellip: tEllip(P1, D1, p.S1), tori: tTori(P1, D1, p.S1), flat: tFlat(P1, De, p.S1, EX1.C) };
  // part 3b (author's): hydraulic test of the column of parts 1 and 2. Eq 14.50 with no corrosion allowance; the test pressure is taken at the top and the head of water is added below it
  const Ptest = 1.30 * P * (p.Sa / p.S), Htot = p.Hv + p.Di, Phead = X.rhoW * G0 * Htot / 1e6;
  const test = courses.map((t, i) => { const d = p.Di / 2 + p.Hv * (i + 1) / NC, Pb = Ptest + X.rhoW * G0 * d / 1e6; return { t, d, Pb, sh: Pb * Dmm / (2 * t), fy: Pb * Dmm / (2 * t) / (SY_KSI * KSI) }; });
  const flags = { thin: courses.some(t => t < tmin), neg: courses[0] <= 0, over: rows.some(r => r.dif > p.S), buckle: rows.some(r => r.comp > Math.min(r.sc, p.S)), skT: sTens >= limT, skC: sComp >= limC, skMin: p.tsk < 6, testOver: test.some(r => r.sh > SY_KSI * KSI) };
  return { P, courses, tavg, tmin, Dm, Wv, Apl, Wpl, Vins, Wins, Wtot, Pw, Deff, W, Mx, rows, bot, Wwater, wRatio: (Wtot + Wwater) / Wtot,
    Wcyl, Wtest, Ms, sbs, swsT, swsO, sComp, sTens, limT, limC, tskD: p.tsk + EX3.ca, P1, De, h, Ptest, Htot, Phead, test, flags };
}
export function book() { return live(DEF); }

export const EXPLAIN = {
  A2: ['Rounding in the book. 1 × 2000 / (2 × 135 × 1 − 1.2 × 1) = 2000 / 268.8 = 7.44 mm; the book prints 7.4, which is 0.55 % lower. No later value uses this number: the trial thicknesses are 10 to 18 mm.', 'หนังสือปัดเลข 1 × 2000 / (2 × 135 × 1 − 1.2 × 1) = 2000 / 268.8 = 7.44 mm หนังสือพิมพ์ 7.4 ซึ่งต่ำกว่า 0.55 % ค่านี้ไม่ได้ถูกใช้ต่อ เพราะความหนาที่ลองคือ 10 ถึง 18 mm'],
  A5: ['Rounding in the book. 1.2 × π/4 × 2² = 3.770 kN; the book first rounds the area to 3.14 m² and then the product to 3.8 kN, which is 0.8 % higher.', 'หนังสือปัดเลข 1.2 × π/4 × 2² = 3.770 kN หนังสือปัดพื้นที่เป็น 3.14 m² ก่อน แล้วปัดผลคูณเป็น 3.8 kN ซึ่งสูงกว่า 0.8 %'],
  A6: ['Rounding carried forward in the book. 100 plates at 3.770 kN are 377.0 kN; the book multiplies its rounded 3.8 kN and prints 380 (point A6b). The total weight still agrees within 0.4 % (point A9).', 'หนังสือใช้ค่าที่ปัดแล้วคำนวณต่อ plate 100 ชั้น ชั้นละ 3.770 kN รวม 377.0 kN หนังสือคูณจาก 3.8 kN ที่ปัดแล้วและพิมพ์ 380 (ข้อ A6b) น้ำหนักรวมยังตรงกันภายใน 0.4 % (ข้อ A9)'],
  A8: ['Passes. The book prints the volume as 23.6 m³ but 30,049 N comes from the unrounded 23.56 m³; 23.6 × 130 × 9.81 would be 30,097 N.', 'ผ่าน หนังสือพิมพ์ปริมาตร 23.6 m³ แต่ค่า 30,049 N มาจาก 23.56 m³ ที่ยังไม่ปัด ถ้าใช้ 23.6 × 130 × 9.81 จะได้ 30,097 N'],
  A15: ['Rounding carried forward in the book. With the unrounded weight of 838.7 kN the stress is 7.35 N/mm². The book uses its rounded total of 842 kN, which gives 7.38, printed as 7.4 (point A15b).', 'หนังสือใช้ค่าที่ปัดแล้วคำนวณต่อ เมื่อใช้น้ำหนักที่ไม่ปัด 838.7 kN จะได้ความเค้น 7.35 N/mm² หนังสือใช้น้ำหนักรวมที่ปัดแล้ว 842 kN ซึ่งให้ 7.38 และพิมพ์เป็น 7.4 (ข้อ A15b)'],
  A15c: ['Misprint in the book. The printed denominator is π(200 + 18)18; with 200 the result would be 68.3 N/mm². The diameter is 2000 mm, and 842 × 10³ / (π × 2018 × 18) = 7.4 as printed (point A15b).', 'หนังสือพิมพ์ผิด ตัวหารที่พิมพ์คือ π(200 + 18)18 ถ้าใช้ 200 จะได้ 68.3 N/mm² เส้นผ่านศูนย์กลางคือ 2000 mm และ 842 × 10³ / (π × 2018 × 18) = 7.4 ตามที่พิมพ์ (ข้อ A15b)'],
  A20: ['Arithmetic slip in the book. 55.56 − (−40.64) = 96.2 N/mm². The book’s own rounded values give 55.6 + 40.7 = 96.3 (point A20b), but it prints 95.5. The conclusion does not change: both are well below the allowable stress of 135 N/mm².', 'หนังสือบวกเลขพลาด 55.56 − (−40.64) = 96.2 N/mm² ค่าที่หนังสือปัดแล้วเองให้ 55.6 + 40.7 = 96.3 (ข้อ A20b) แต่หนังสือพิมพ์ 95.5 ข้อสรุปไม่เปลี่ยน เพราะทั้งสองค่าต่ำกว่าความเค้นที่ยอมให้ 135 N/mm² มาก'],
  A20b: ['Arithmetic slip in the book. The printed line is (55.6 − (−40.7)) = 95.5, but 55.6 + 40.7 = 96.3.', 'หนังสือบวกเลขพลาด บรรทัดที่พิมพ์คือ (55.6 − (−40.7)) = 95.5 แต่ 55.6 + 40.7 = 96.3'],
  B6: ['Rounding carried forward in the book, as in point A15: 838.7 kN gives 7.35 N/mm², the book’s 842 kN gives 7.38, printed as 7.4.', 'หนังสือใช้ค่าที่ปัดแล้วคำนวณต่อ เช่นเดียวกับข้อ A15: 838.7 kN ให้ 7.35 N/mm² ส่วน 842 kN ของหนังสือให้ 7.38 ซึ่งพิมพ์เป็น 7.4'],
  B5: ['Passes. The book labels this line Eq 14.43, but the dead weight stress in the skirt is Eq 14.44, as on the next line.', 'ผ่าน หนังสือกำกับบรรทัดนี้ว่าสมการ 14.43 แต่ความเค้นจากน้ำหนักใน skirt คือสมการ 14.44 เหมือนบรรทัดถัดไป'],
  B2: ['Passes. The book notes that the liquid on the plates is counted twice in this total and leaves it, because the error is small and on the safe side.', 'ผ่าน หนังสือหมายเหตุว่าของเหลวบน plate ถูกนับสองครั้งในผลรวมนี้ และปล่อยไว้ เพราะคลาดเคลื่อนน้อยและอยู่ด้านปลอดภัย'],
  C2: ['Passes. 12.9 ksi × 6.8948 = 88.94 N/mm²; the book prints 88.9 and then uses 89 in every formula of the example.', 'ผ่าน 12.9 ksi × 6.8948 = 88.94 N/mm² หนังสือพิมพ์ 88.9 แล้วใช้ 89 ในทุกสูตรของตัวอย่าง'],
  C4: ['Passes. The book then says “15 mm plate or 9/16 inch plate”; 9/16 in is 14.3 mm, so the two are not the same plate, but both are at least 14.2 mm.', 'ผ่าน หนังสือเขียนต่อว่า “15 mm plate or 9/16 inch plate” ซึ่ง 9/16 นิ้วเท่ากับ 14.3 mm จึงไม่ใช่แผ่นเดียวกัน แต่ทั้งสองหนาไม่น้อยกว่า 14.2 mm'],
  C8: ['Passes. 107.7 + 2 = 109.7 mm; the book rounds up to a plate of 4⅜ in, which is 111.1 mm.', 'ผ่าน 107.7 + 2 = 109.7 mm หนังสือปัดขึ้นเป็นแผ่น 4⅜ นิ้ว ซึ่งเท่ากับ 111.1 mm'],
};
export function testPoints() {
  const d = book(), b = d.bot, t = 0.005, X = EX2, e1 = EX1, P1 = e1.Pd * BAR, D1 = e1.Di * 1000;
  const P = [
    ['A1', 'Towler Ex 14.2: design pressure, 10 % above the operating gauge pressure', 'Towler Ex 14.2: ความดันออกแบบ สูงกว่าความดันเกจใช้งาน 10 %', (X.Pop - 1) * 1.1, 9.9, 'bar'],
    ['A2', 'Minimum thickness for pressure (Eq 14.13)', 'ความหนาขั้นต่ำสำหรับความดัน (สมการ 14.13)', d.tmin, 7.4, 'mm'],
    ['A3', 'Weight of the shell (Eq 14.33, average thickness 14 mm)', 'น้ำหนักเปลือกถัง (สมการ 14.33 ความหนาเฉลี่ย 14 mm)', d.Wv, 401643, 'N'],
    ['A4', 'Plate area', 'พื้นที่ plate', d.Apl, 3.14, 'm²'],
    ['A5', 'Weight of one plate with its liquid', 'น้ำหนัก plate หนึ่งชั้นรวมของเหลว', X.wPlate * d.Apl, 3.8, 'kN'],
    ['A6', 'Weight of 100 plates', 'น้ำหนัก plate 100 ชั้น', d.Wpl / 1000, 380, 'kN'],
    ['A6b', 'The same from the book’s printed 3.8 kN', 'ค่าเดียวกันจาก 3.8 kN ที่หนังสือพิมพ์', 100 * 3.8, 380, 'kN'],
    ['A7', 'Volume of insulation', 'ปริมาตรฉนวน', d.Vins, 23.6, 'm³'],
    ['A8', 'Weight of insulation before doubling', 'น้ำหนักฉนวนก่อนคูณสอง', d.Wins / 2, 30049, 'N'],
    ['A9', 'Total weight', 'น้ำหนักรวม', d.Wtot / 1000, 842, 'kN'],
    ['A9b', 'Total weight from the book’s printed parts 402 + 380 + 60', 'น้ำหนักรวมจากค่าที่หนังสือพิมพ์ 402 + 380 + 60', 402 + 380 + 60, 842, 'kN'],
    ['A10', 'Wind pressure at 160 km/h (Eq 14.37)', 'ความดันลมที่ 160 km/h (สมการ 14.37)', d.Pw, 1280, 'N/m²'],
    ['A11', 'Mean diameter with insulation', 'เส้นผ่านศูนย์กลางเฉลี่ยรวมฉนวน', d.Deff, 2.18, 'm'],
    ['A12', 'Wind load per metre (Eq 14.38)', 'แรงลมต่อเมตร (สมการ 14.38)', d.W, 2790, 'N/m'],
    ['A13', 'Bending moment at the bottom tangent line (Eq 14.34)', 'โมเมนต์ดัดที่ bottom tangent line (สมการ 14.34)', d.Mx, 3487500, 'N m'],
    ['A14', 'Longitudinal pressure stress (Eq 14.7) · hoop stress is point A14h', 'ความเค้นตามยาวจากความดัน (สมการ 14.7) · ความเค้นตามเส้นรอบวงอยู่ข้อ A14h', b.sL, 27.8, 'N/mm²'],
    ['A14h', 'Hoop stress (Eq 14.10)', 'ความเค้นตามเส้นรอบวง (สมการ 14.10)', b.sh, 55.6, 'N/mm²'],
    ['A15', 'Dead weight stress (Eq 14.22)', 'ความเค้นจากน้ำหนัก (สมการ 14.22)', b.sw, 7.4, 'N/mm²'],
    ['A15b', 'The same from the book’s printed 842 kN', 'ค่าเดียวกันจาก 842 kN ที่หนังสือพิมพ์', 842e3 / (Math.PI * 2018 * 18), 7.4, 'N/mm²'],
    ['A15c', 'The same from the printed denominator “π(200 + 18)18”', 'ค่าเดียวกันจากตัวหารที่พิมพ์ว่า “π(200 + 18)18”', 842e3 / (Math.PI * 218 * 18), 7.4, 'N/mm²'],
    ['A16', 'Second moment of area (Eq 14.24)', 'โมเมนต์ความเฉื่อยของพื้นที่ (สมการ 14.24)', b.I, 5.81e10, 'mm⁴'],
    ['A17', 'Bending stress (Eq 14.23)', 'ความเค้นดัด (สมการ 14.23)', b.sb, 61.11, 'N/mm²'],
    ['A18', 'Longitudinal stress, upwind side', 'ความเค้นตามยาวรวม ด้านรับลม', b.up, 81.5, 'N/mm²'],
    ['A19', 'Longitudinal stress, downwind side', 'ความเค้นตามยาวรวม ด้านใต้ลม', b.dn, -40.7, 'N/mm²'],
    ['A20', 'Greatest difference between the principal stresses', 'ผลต่างสูงสุดระหว่างความเค้นหลัก', b.difDn, 95.5, 'N/mm²'],
    ['A20b', 'The same from the book’s printed 55.6 and −40.7', 'ค่าเดียวกันจาก 55.6 และ −40.7 ที่หนังสือพิมพ์', 55.6 + 40.7, 95.5, 'N/mm²'],
    ['A21', 'Radial stress, taken as half the pressure', 'ความเค้นตามรัศมี คิดเป็นครึ่งหนึ่งของความดัน', -b.s3, 0.5, 'N/mm²'],
    ['A22', 'Weight of water that fills the vessel', 'น้ำหนักน้ำเมื่อเติมเต็มถัง', d.Wwater / 1000, 1582, 'kN'],
    ['A23', 'Critical buckling stress (Eq 14.31)', 'ความเค้นวิกฤตของการโก่งเดาะ (สมการ 14.31)', b.sc, 176.8, 'N/mm²'],
    ['A24', 'Greatest compressive stress, vessel not under pressure', 'ความเค้นอัดสูงสุด เมื่อถังไม่มีความดัน', b.comp, 68.5, 'N/mm²'],
    ['B1', 'Towler Ex 14.3: weight of water in the cylinder', 'Towler Ex 14.3: น้ำหนักน้ำในส่วนทรงกระบอก', d.Wcyl, 1540951, 'N'],
    ['B2', 'Total weight in the test condition', 'น้ำหนักรวมในสภาวะทดสอบ', d.Wtest / 1000, 2383, 'kN'],
    ['B3', 'Bending moment at the base of the skirt (Eq 14.34)', 'โมเมนต์ดัดที่ฐาน skirt (สมการ 14.34)', d.Ms / 1000, 3919, 'kN m'],
    ['B4', 'Bending stress in the skirt (Eq 14.43)', 'ความเค้นดัดใน skirt (สมการ 14.43)', d.sbs, 68.7, 'N/mm²'],
    ['B5', 'Dead weight stress in the skirt, test condition (Eq 14.44)', 'ความเค้นจากน้ำหนักใน skirt สภาวะทดสอบ (สมการ 14.44)', d.swsT, 20.9, 'N/mm²'],
    ['B6', 'Dead weight stress in the skirt, operating (Eq 14.44)', 'ความเค้นจากน้ำหนักใน skirt สภาวะใช้งาน (สมการ 14.44)', d.swsO, 7.4, 'N/mm²'],
    ['B7', 'Greatest compressive stress in the skirt (Eq 14.42)', 'ความเค้นอัดสูงสุดใน skirt (สมการ 14.42)', d.sComp, 89.6, 'N/mm²'],
    ['B8', 'Greatest tensile stress in the skirt (Eq 14.41)', 'ความเค้นดึงสูงสุดใน skirt (สมการ 14.41)', d.sTens, 61.3, 'N/mm²'],
    ['B9', 'Tensile limit S E sin θ (Eq 14.45)', 'ขีดจำกัดความเค้นดึง S E sin θ (สมการ 14.45)', d.limT, 75.6, 'N/mm²'],
    ['B10', 'Compressive limit 0.125 E_Y (t/D) sin θ (Eq 14.46)', 'ขีดจำกัดความเค้นอัด 0.125 E_Y (t/D) sin θ (สมการ 14.46)', d.limC, 225, 'N/mm²'],
    ['B11', 'Skirt design thickness with 2 mm for corrosion', 'ความหนาออกแบบของ skirt เมื่อบวก 2 mm สำหรับการกัดกร่อน', d.tskD, 20, 'mm'],
    ['C1', 'Towler Ex 14.1: design pressure', 'Towler Ex 14.1: ความดันออกแบบ', (e1.Pop - 1) * 1.1, 14.3, 'bar'],
    ['C2', 'Allowable stress, 12.9 ksi from Table 14.2', 'ความเค้นที่ยอมให้ 12.9 ksi จากตาราง 14.2', e1.Sksi * KSI, 88.9, 'N/mm²'],
    ['C3', 'Cylindrical section (Eq 14.13)', 'ส่วนทรงกระบอก (สมการ 14.13)', tCyl(P1, D1, e1.S), 12.2, 'mm'],
    ['C4', 'Cylindrical section with the corrosion allowance', 'ส่วนทรงกระบอกรวมค่าเผื่อการกัดกร่อน', tCyl(P1, D1, e1.S) + e1.c, 14.2, 'mm'],
    ['C5', 'Torispherical head (Eq 14.19)', 'หัวถัง torispherical (สมการ 14.19)', tTori(P1, D1, e1.S), 21.4, 'mm'],
    ['C6', 'Ellipsoidal head 2:1 (Eq 14.18)', 'หัวถัง ellipsoidal 2:1 (สมการ 14.18)', tEllip(P1, D1, e1.S), 12.1, 'mm'],
    ['C7', 'Flat head (Eq 14.16)', 'หัวถังแบน (สมการ 14.16)', tFlat(P1, e1.De * 1000, e1.S, e1.C), 107.7, 'mm'],
    ['C8', 'Flat head plate, 4⅜ in', 'แผ่นหัวถังแบน 4⅜ นิ้ว', 4.375 * 25.4, 111, 'mm'],
  ];
  return P.map(([id, what, whatTh, value, bk, unit]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol: t, dev, pass: Math.abs(dev) <= t }; });
}
