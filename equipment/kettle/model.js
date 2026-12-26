// Kettle reboiler used as a vaporizer — Towler & Sinnott (2022) Ex 19.12, pp. 909–911.
// Method §19.11.6, pp. 907–908: Eq 19.42 (Mostinski), Eq 19.2 (overall coefficient), Eq 19.52 (critical flux of a bundle), Eq 19.53 (vapour velocity).
// Added by the author, not part of the example: actual boiling rate at a given steam temperature, steam temperature needed for the duty, effect of the liquid level.
export const EX = {
  m: 5000, P: 5.84, Tb: 56.1, lat: 326, cp: 2.51, Pc: 38, tf: 0, Ts: 115.2, loss: 1.05,              // kg/h, bar, °C, kJ/kg, kJ/kg°C; pp. 909–910
  Ua: 1000, do: 30e-3, di: 25e-3, Lt: 4.8, Ls: 2.4, pt: 45e-3, rb: 45e-3, N: 26, Nc: 25, Db: 0.42, kw: 55, hs: 8000, hds: 5000, hdb: 10000,  // pp. 909–910
  sig: 9.7e-3, rL: 550, Mw: 58, g: 9.81, Kb: 0.44, sf: 0.7, Ds: 0.84, zl: 0.5, wb: 0.8, fbMin: 0.25,                                         // pp. 908, 911
};
export const ROWS = [[180, 2], [135, 3], [90, 4], [45, 4]];                                             // half of the layout on p. 909: height above the centre line (mm), holes on each side
export const YC = 0.22;                                                                                // bundle centre line above the bottom of the shell (author)
export const aU = Math.PI * EX.do * EX.Lt;                                                             // outside area of one U-tube
export const hnb = q => { const r = EX.P / EX.Pc; return 0.104 * EX.Pc ** 0.69 * q ** 0.7 * (1.8 * r ** 0.17 + 4 * r ** 1.2 + 10 * r ** 10); };   // Eq 19.42, q in W/m²
export function res(hb, Rf = 1 / EX.hdb) { const k = EX.do / EX.di; return { boil: 1 / hb, foulB: Rf, wall: EX.do * Math.log(k) / (2 * EX.kw), foulS: k / EX.hds, steam: k / EX.hs }; }   // Eq 19.2
export const U = r => 1 / Object.values(r).reduce((a, b) => a + b, 0);
export const rhoV = EX.Mw / 22.4 * 273 / (273 + 56) * EX.P;                                            // p. 911
export const qcrit = (rv, Nt) => EX.Kb * (EX.pt / EX.do) * EX.lat * 1e3 / Math.sqrt(Nt) * (EX.sig * EX.g * (EX.rL - rv) * rv * rv) ** 0.25;     // Eq 19.52
export const umax = rv => 0.2 * Math.sqrt((EX.rL - rv) / rv);                                          // Eq 19.53
export const width = z => 2 * Math.sqrt(Math.max(0, (EX.Ds / 2) ** 2 - (z - EX.Ds / 2) ** 2));          // liquid surface across the shell
export const wet = z => { let n = 0; ROWS.forEach(([y, k]) => [1, -1].forEach(s => { if (z >= YC + s * y / 1000 + EX.do / 2 - 1e-9) n += 2 * k; })); return n / 52; };   // share of tube holes below the liquid level

export function book() {
  const E = EX, s = (E.Tb - E.tf) * E.cp, L = (s + E.lat) * E.m / 3600, Q = E.loss * L, dT = E.Ts - E.Tb, A = Q * 1e3 / (E.Ua * dT), n = A / aU, q = Q * 1e3 / A, h = hnb(q), u = U(res(h)), rv = rhoV, qc = qcrit(rv, 2 * E.N);
  const w = width(E.zl), S = w * E.Ls, v = E.m / 3600 / rv / S;
  return { s, L, Q, dT, A, n, q, h, U: u, dTf: u / h * dT, rv, qc, Ds: 2 * E.Db, fb: E.Ds - E.zl, w, S, v, um: umax(rv) };
}

// flux that satisfies q = U(h(q)) · ΔT; the exponent 0.7 makes the repeated substitution converge
export function flux(dT, Rf) { if (dT <= 0) return 0; let q = 5e4; for (let i = 0; i < 400; i++) { const n = U(res(hnb(q), Rf)) * dT; if (Math.abs(n / q - 1) < 1e-14) return n; q = n; } return q; }
export const DEF = { m: EX.m, tf: EX.tf, Ts: EX.Ts, N: EX.N, Rf: 1 / EX.hdb, z: EX.zl };
export function live(p = DEF) {
  const E = EX, kg = p.m / 3600, e = E.cp * (E.Tb - p.tf) + E.lat, Q = E.loss * kg * e, dT = p.Ts - E.Tb, A = p.N * aU, f = wet(p.z), Aw = A * f;
  const Ab = Q * 1e3 / (E.Ua * dT), q = Q * 1e3 / A, h = hnb(q), r = res(h, p.Rf), u = U(r), qc = qcrit(rhoV, 2 * p.N), lim = E.sf * qc;             // the book’s steps with the installed tubes
  const w = width(p.z), S = w * E.Ls, v = kg / rhoV / S, fb = E.Ds - p.z;
  const qa = flux(dT, p.Rf), ha = hnb(qa), Ua = U(res(ha, p.Rf)), Qa = qa * Aw / 1e3, ma = Qa / (E.loss * e) * 3600, va = ma / 3600 / rhoV / S;      // author: what the unit can boil at this steam temperature
  const qn = Aw > 0 ? Q * 1e3 / Aw : NaN, dTn = qn / U(res(hnb(qn), p.Rf)), Tn = E.Tb + dTn;                                                     // author: steam temperature that gives just the duty
  return { e, Q, dT, A, f, Aw, Ab, nb: Ab / aU, q, h, r, share: Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x * u])), U: u, qc, lim, w, S, v, fb, um: umax(rhoV), qa, ha, Ua, Qa, ma, va, over: ma / p.m, qn, dTn, Tn, nn: Q * 1e3 / qa / aU };
}

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th];
export const EXPLAIN = {
  K6: RND('681 kW with U = 1000 gives 11.52 m², that is 25.5 tubes; the book writes 25 and then uses 26.', '681 kW กับ U = 1000 ได้ 11.52 m² คือ 25.5 ท่อ หนังสือเขียน 25 แล้วใช้จริง 26'),
  K6b: RND('Its own 11.5 m² divided by the area of one U-tube is 25.4.', '11.5 m² ของหนังสือหารด้วยพื้นที่ต่อท่อได้ 25.4'),
  K9: ['Passes. The book assumed 1000 and finds 1341, 34 % more, and lets the design stand. The second part of the Live tab shows what this extra coefficient does.', 'ผ่าน หนังสือสมมติ 1000 แล้วได้ 1341 สูงกว่าประมาณ 34 % และยังใช้แบบเดิม ส่วนที่สองของแท็บ Live แสดงผลของ U ที่เกินมานี้'],
  K12: ['Passes. A comparison only: laboratory data for butane, extrapolated by the book, give a coefficient more than three times higher, so 4855 is on the safe side.', 'ผ่าน เป็นค่าเทียบเท่านั้น ข้อมูลทดลองของบิวเทนซึ่งหนังสือต่อเส้นออกไป สูงกว่าสามเท่า ค่า 4855 จึงอยู่ข้างปลอดภัย'],
  K15: RND('It rounds 283 down to 280 before taking 70 %.', 'ปัด 283 ลงเป็น 280 ก่อนคูณ 0.7'),
  K18: ['The book reads 0.8 m from its sketch. The geometry of an 840 mm shell with 500 mm of liquid gives 0.825 m.', 'หนังสืออ่าน 0.8 m จากภาพร่าง เรขาคณิตของ shell 840 mm ที่ระดับ 500 mm ให้ 0.825 m'],
  K19: ['Follows from the width of 0.825 m instead of 0.8 m.', 'เป็นผลจากความกว้าง 0.825 m แทน 0.8 m'],
  K19b: RND('0.8 × 2.4 = 1.92, written as 1.9.', '0.8 × 2.4 = 1.92 เขียนเป็น 1.9'),
  K20: RND('0.056 m/s, and the wider surface lowers it as well.', 'ได้ 0.056 m/s และผิวที่กว้างกว่าทำให้ค่าลดลงด้วย'),
  K20b: RND('5000/3600/12.6/1.9 = 0.058, written as 0.06.', '5000/3600/12.6/1.9 = 0.058 เขียนเป็น 0.06'),
  K21: RND('1.309 m/s, written as 1.3.', 'ได้ 1.309 m/s เขียนเป็น 1.3'),
};
export function testPoints() {
  const d = book(), E = EX, t = 0.005, r = 0.02, W2 = 'W/m²°C', b = ' (from the book’s printed values)', bt = ' (จากค่าที่หนังสือพิมพ์)', Ub = U(res(4855));
  const P = [
    ['K1', 'Heat to bring the feed to its boiling point', 'ความร้อนอุ่น feed ถึงจุดเดือด', d.s, 140.8, 'kJ/kg', t],
    ['K2', 'Total heat load', 'ภาระความร้อนรวม', d.L, 648.3, 'kW', t],
    ['K3', 'Duty with 5 % for losses', 'ภาระออกแบบ เผื่อสูญเสีย 5 %', d.Q, 681, 'kW', t],
    ['K4', 'Mean temperature difference', 'ผลต่างอุณหภูมิเฉลี่ย', d.dT, 59.1, '°C', t],
    ['K5', 'Outside area required with U = 1000', 'พื้นที่ผิวนอกที่ต้องใช้เมื่อ U = 1000', d.A, 11.5, 'm²', t],
    ['K6', 'Number of U-tubes', 'จำนวนท่อ U', d.n, 25, '–', t],
    ['K6b', 'Number of U-tubes' + b, 'จำนวนท่อ U' + bt, 11.5 / aU, 25, '–', t],
    ['K7', 'Heat flux', 'heat flux', d.q / 1e3, 59.2, 'kW/m²', t],
    ['K8', 'Boiling coefficient (Mostinski)', 'สัมประสิทธิ์การเดือด (Mostinski)', d.h, 4855, W2, t],
    ['K8b', 'Boiling coefficient' + b, 'สัมประสิทธิ์การเดือด' + bt, hnb(59.2e3), 4855, W2, t],
    ['K9', 'Overall coefficient', 'สัมประสิทธิ์รวม U', d.U, 1341, W2, t],
    ['K9b', 'Overall coefficient' + b, 'สัมประสิทธิ์รวม U' + bt, Ub, 1341, W2, t],
    ['K10', 'Temperature difference across the boiling film', 'ผลต่างอุณหภูมิคร่อมฟิล์มเดือด', d.dTf, 16.3, '°C', t],
    ['K11', 'The same in °F', 'ค่าเดียวกันเป็น °F', d.dTf * 1.8, 29, '°F', r],
    ['K12', 'Coefficient from the Myers and Katz data', 'สัมประสิทธิ์จากข้อมูล Myers and Katz', 3000 * 5.678263, 17100, W2, t],
    ['K13', 'Butane vapour density', 'ความหนาแน่นไอบิวเทน', d.rv, 12.6, 'kg/m³', t],
    ['K14', 'Critical heat flux of the bundle', 'heat flux วิกฤตของ bundle', d.qc, 283224, 'W/m²', t],
    ['K14b', 'Critical heat flux' + b, 'heat flux วิกฤต' + bt, qcrit(12.6, 52), 283224, 'W/m²', t],
    ['K15', 'Highest flux allowed (factor 0.7)', 'heat flux สูงสุดที่ยอมให้ (คูณ 0.7)', E.sf * d.qc / 1e3, 196, 'kW/m²', t],
    ['K15b', 'Highest flux allowed' + b, 'heat flux สูงสุดที่ยอมให้' + bt, E.sf * 280, 196, 'kW/m²', t],
    ['K16', 'Shell diameter, twice the bundle', 'เส้นผ่านศูนย์กลาง shell สองเท่าของ bundle', d.Ds * 1e3, 840, 'mm', t],
    ['K17', 'Freeboard above the liquid', 'ที่ว่างเหนือของเหลว', d.fb * 1e3, 340, 'mm', t],
    ['K18', 'Width of the liquid surface', 'ความกว้างผิวของเหลว', d.w, 0.8, 'm', r],
    ['K19', 'Area of the liquid surface', 'พื้นที่ผิวของเหลว', d.S, 1.9, 'm²', t],
    ['K19b', 'Area of the liquid surface' + b, 'พื้นที่ผิวของเหลว' + bt, E.wb * E.Ls, 1.9, 'm²', t],
    ['K20', 'Vapour velocity at the surface', 'ความเร็วไอที่ผิวของเหลว', d.v, 0.06, 'm/s', t],
    ['K20b', 'Vapour velocity at the surface' + b, 'ความเร็วไอที่ผิวของเหลว' + bt, E.m / 3600 / 12.6 / 1.9, 0.06, 'm/s', t],
    ['K21', 'Highest vapour velocity allowed', 'ความเร็วไอสูงสุดที่ยอมให้', d.um, 1.3, 'm/s', t],
    ['K21b', 'Highest vapour velocity allowed' + b, 'ความเร็วไอสูงสุดที่ยอมให้' + bt, umax(12.6), 1.3, 'm/s', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
