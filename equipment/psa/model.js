// Pressure swing adsorption vessel — Towler & Sinnott (2022) Example 16.1 (methane removed from hydrogen on zeolite 5A), pp. 594–595; method §16.2.1, pp. 590–594.
export const EX = { F: 1000, y: 0.40, rec: 0.90, pur: 0.9999, P1: 25, P2: 2, ta: 300, fL: 0.85, rho: 795, beds: 4, inert: 0.20, ld: 4,
  m1Book: 1.5, m2Book: 0.5, MaBook: 39200, VttBook: 61.7, DT: 2.74, LT: 11.0 };
// Isotherm data of Yang et al. (1997) as tabulated in Ex 16.1: methane on zeolite 5A in the presence of hydrogen
export const ISO = { p: [0, 1.5, 2.5, 4.5, 6.5, 9, 12.5, 16.5, 19.5], m: [0, 0.4, 0.7, 1.0, 1.25, 1.45, 1.6, 1.7, 1.75] };

// Straight lines between the tabulated points (the author's choice; the book allows fitting, plotting or interpolating). Held at the last point above the table.
export function loading(p) {
  const { p: X, m: Y } = ISO; if (p <= X[0]) return Y[0];
  for (let i = 1; i < X.length; i++) if (p <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (p - X[i - 1]) / (X[i] - X[i - 1]);
  return Y[Y.length - 1];
}
// Product and off-gas flows, kmol/h
export function balance(e) {
  const hF = e.F * (1 - e.y), cF = e.F * e.y, hP = hF * e.rec, cP = hP * (1 - e.pur) / e.pur;
  return { hF, cF, hP, cP, hO: hF - hP, cO: cF - cP, net: cF - cP };
}
// Eq 16.2 with loadings in mmol/g (= mol/kg) and flows in kmol/h: adsorbent per bed, kg
export const bedMass = (net, ta, m1, m2, fL) => net * ta / (3.6 * (m1 - m2) * fL);

export function book(e = EX) {
  const b = balance(e), yO = b.cF / (b.cF + b.hO);                                  // the book takes all of the feed methane as off-gas methane here
  const p1 = e.P1 * e.y, p2 = e.P2 * yO, m1 = loading(p1), m2 = loading(p2);
  const Ma = bedMass(b.net, e.ta, e.m1Book, e.m2Book, e.fL);                         // the book's loadings, 1.5 and 0.5
  const V = Ma / e.rho, Vtt = V / (1 - e.inert), D = Math.cbrt(Vtt / Math.PI), total = Ma * e.beds / 1000;
  return { ...b, yO, p1, p2, m1, m2, Ma, MaInt: bedMass(b.net, e.ta, m1, m2, e.fL), V, Vtt, D, total };
}
export function bookChain(e = EX) {
  return { V: e.MaBook / e.rho, D: Math.cbrt(e.VttBook / Math.PI) };                 // "b" rows: from the values printed in the book
}

// The vessel drawn: 2.74 m × 11.0 m between tangent lines, 80 % of that volume filled with adsorbent
export const DRAWN = { Vtt: Math.PI / 4 * EX.DT ** 2 * EX.LT, Vbed: Math.PI / 4 * EX.DT ** 2 * EX.LT * (1 - EX.inert) };
// Live panel: loadings interpolated from the table, slider values otherwise
export function live(p) {
  const b = balance({ ...p, pur: EX.pur }), yO = b.cO / (b.cO + b.hO), p1 = p.P1 * p.y, p2 = p.P2 * yO, m1 = loading(p1), m2 = loading(p2), dm = m1 - m2;
  const can = dm > 0.01, cyc = p.ta * p.beds;
  const Ma = can ? bedMass(b.net, p.ta, m1, m2, p.fL) : Infinity, V = Ma / p.rho, Vtt = V / (1 - EX.inert), D = Math.cbrt(4 * Vtt / (Math.PI * p.ld)), L = p.ld * D;
  const Mdrawn = DRAWN.Vbed * p.rho, rate = b.net / 3.6;                             // rate: mol/s of methane left on the bed
  const tFull = can ? Mdrawn * dm / rate : NaN, end = can ? p.ta / tFull : Infinity;   // sharp front: time to load the whole drawn bed; depth of the front at the switch
  return { ...b, yO, p1, p2, m1, m2, dm, can, cyc, Ma, V, Vtt, D, L, total: Ma * p.beds / 1000, bedLD: p.ld * (1 - EX.inert), Mdrawn, tFull, end,
    ok: { fits: Vtt <= DRAWN.Vtt, front: end < 1, time: p.ta >= 300 && p.ta <= 3600, bedLD: p.ld * (1 - EX.inert) >= 3 - 1e-9, table: p1 <= 19.5, beds: p.beds >= 4, frac: !(p.beds < 4 && p.fL >= 0.7) } };
}
// Loading along the bed for a front at depth zf (fractions of the bed depth). The width of the front is illustrative.
export const WIDTH = 0.02;
export const profile = (z, zf, m1, m2) => m2 + (m1 - m2) / (1 + Math.exp((z - zf) / WIDTH));

export const EXPLAIN = {
  A5: ['Passes. A straight line between the table points at 9 and 12.5 atm gives 1.493; the book reads 1.5.', 'ผ่าน เส้นตรงระหว่างจุดในตารางที่ 9 และ 12.5 atm ให้ 1.493 หนังสืออ่านได้ 1.5'],
  A6: ['The table gives 0.4 at 1.5 atm and 0.7 at 2.5 atm; a straight line between them gives 0.472 at 1.74 atm. The book reads 0.5 and leaves the method open (“fitting an isotherm, plotting or interpolating”). With 1.493 and 0.472 one bed needs 38,399 kg instead of 39,200 kg, about 2 % less.', 'ตารางให้ 0.4 ที่ 1.5 atm และ 0.7 ที่ 2.5 atm เส้นตรงระหว่างสองจุดให้ 0.472 ที่ 1.74 atm หนังสืออ่านได้ 0.5 และเปิดให้เลือกวิธีเอง (ฟิต isotherm วาดกราฟ หรือ interpolate) ถ้าใช้ 1.493 และ 0.472 หนึ่ง bed ต้องใช้ 38,399 kg แทน 39,200 kg น้อยลงราว 2 %'],
  A7: ['Passes, with the book’s own loadings of 1.5 and 0.5 mmol/g. The Live tab uses the interpolated loadings, so its result is about 2 % lower.', 'ผ่าน โดยใช้ loading 1.5 และ 0.5 mmol/g ตามหนังสือ แท็บ Live ใช้ค่าที่ interpolate จึงได้ต่ำกว่าราว 2 %'],
  A8: ['Rounding: 39,210/795 = 49.3 m³; the book prints 49.', 'การปัด: 39,210/795 = 49.3 m³ หนังสือพิมพ์ 49'],
  A8b: ['The printed 39,200 kg also gives 49.3 m³, not 49. The printed 61.7 m³ follows from the unrounded chain (39,210 kg, 49.32 m³, 61.65 m³); the printed 49/0.8 would give 61.25.', 'ใช้ 39,200 kg ที่พิมพ์ก็ได้ 49.3 m³ ไม่ใช่ 49 ส่วน 61.7 m³ ที่พิมพ์มาจากการคิดต่อโดยไม่ปัด (39,210 kg, 49.32 m³, 61.65 m³) ถ้าใช้ 49/0.8 ตามที่พิมพ์จะได้ 61.25'],
  A10: ['Passes. The book then rounds up to a standard head size, 2.74 m (9 ft), and to a tangent length of 11.0 m (36 ft). That vessel holds 64.9 m³, about 5 % more than needed.', 'ผ่าน จากนั้นหนังสือปัดขึ้นเป็นขนาดหัวถังมาตรฐาน 2.74 m (9 ft) และความยาว tangent 11.0 m (36 ft) ถังนี้จุ 64.9 m³ มากกว่าที่ต้องการราว 5 %'],
};

export function testPoints() {
  const d = book(), b = bookChain(), t = 0.005, c = 0.02;
  const P = [
    ['A1', 'Methane in the product gas', 'มีเทนในแก๊สผลิตภัณฑ์', d.cP, 0.054, 'kmol/h', t],
    ['A2', 'Methane mole fraction in the off-gas', 'สัดส่วนโมลมีเทนใน off-gas', d.yO, 0.870, '–', t],
    ['A3', 'Methane partial pressure in the feed', 'ความดันย่อยมีเทนในสายป้อน', d.p1, 10, 'atm', t],
    ['A4', 'Methane partial pressure in the off-gas', 'ความดันย่อยมีเทนใน off-gas', d.p2, 1.74, 'atm', t],
    ['A5', 'Loading at 10 atm (read from the isotherm table)', 'loading ที่ 10 atm (อ่านจากตาราง isotherm)', d.m1, 1.5, 'mmol/g', c],
    ['A6', 'Loading at 1.74 atm (read from the isotherm table)', 'loading ที่ 1.74 atm (อ่านจากตาราง isotherm)', d.m2, 0.5, 'mmol/g', c],
    ['A7', 'Adsorbent per bed (Eq 16.2)', 'ตัวดูดซับต่อ bed (สมการ 16.2)', d.Ma, 39200, 'kg', t],
    ['A8', 'Volume of the adsorbent bed', 'ปริมาตร bed ตัวดูดซับ', d.V, 49, 'm³', t],
    ['A9', 'Volume between tangent lines (20 % inert packing)', 'ปริมาตรระหว่าง tangent line (วัสดุเฉื่อย 20 %)', d.Vtt, 61.7, 'm³', t],
    ['A10', 'Vessel diameter for a 4:1 cylinder', 'เส้นผ่านศูนย์กลางถังที่สัดส่วน 4:1', d.D, 2.70, 'm', t],
    ['A11', 'Adsorbent in four vessels', 'ตัวดูดซับรวมสี่ถัง', d.total, 156.8, 't', t],
    ['A8b', 'Bed volume from the printed 39,200 kg', 'ปริมาตร bed จาก 39,200 kg ที่พิมพ์', b.V, 49, 'm³', t],
    ['A10b', 'Diameter from the printed 61.7 m³', 'เส้นผ่านศูนย์กลางจาก 61.7 m³ ที่พิมพ์', b.D, 2.70, 'm', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what: 'Ex 16.1 ' + what, whatTh: 'Ex 16.1 ' + whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
