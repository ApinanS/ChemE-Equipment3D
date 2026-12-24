// Decanter (scroll) centrifuge — model. Part 1: Towler & Sinnott (2022) Ex 18.3 with Eqs 18.25, 18.26 and Table 18.11.
// Part 2 (author's): sigma of the drawn 14 inch bowl from Perry's (8th ed.) Eqs 18-116 and 18-117, beside Table 18-13.
export const G0 = 9.81;                                                  // m/s², as printed with Eq 18.26
// Perry's Table 18-12, scroll conveyor row for 14 in at 4000 r/min: × gravity, liquid (gal/min, upper), solids (tons/h, range); the table's own note gives the conversion factors
export const T12 = { G: 3180, gpm: 75, tph: [0.5, 1.5], GPM: 0.063, TPH: 0.253 };   // gal/min × 0.063 = L/s; tons/h × 0.253 = kg/s
export const EX = { Qf: 5.5, xs: 5, rhoL: 1050, mu: 4, rhoS: 2300, d: 10 };   // m³/h, %, kg/m³, cP (mN·s/m²), kg/m³, µm
// Table 18.11: type, approximate efficiency (%), normal operating range "Q (m³/h) at Q/Σ (m/s)" from → to
export const TYPES = [
  { k: 'tubular', eff: 90, a: [0.4, 5e-8], b: [4, 3.5e-7] },
  { k: 'disc', eff: 45, a: [0.1, 7e-8], b: [110, 4.5e-7] },
  { k: 'scroll', eff: 60, a: [0.7, 1.5e-6], b: [15, 1.5e-5] },
  { k: 'basket', eff: 75, a: [0.4, 5e-6], b: [4, 1.5e-4] },
];
// Perry's Table 18-13, scroll conveyor rows: inside diameter (in), speed (r/min), Σ (units of 10⁴ ft²)
export const FT2 = 0.09290304;
export const SCROLLS = [[6, 6000, 0.27, 0], [14, 4000, 1.34, 0], [14, 4000, 3.0, 1], [18, 3450, 3.7, 0], [20, 3350, 4.0, 0], [25, 3000, 6.1, 0], [25, 2700, 8.6, 0]].map(([dia, N, S4, long]) => ({ dia, N, S4, long, S: S4 * 1e4 * FT2 }));
// the bowl drawn (author's, visual, except the inside diameter and the speed, which are the 14 inch row of Table 18-13)
export const BOWL = { rb: 14 * 0.0254 / 2, L: 0.40, N: 4000, beach: 10, rs: 0.120, depth: 0.040 };   // m, m, r/min, degrees, m (solids discharge radius), m

export const ugStokes = (dRho, d, mu, g = G0) => dRho * d * d * g / (18 * mu);                          // Eq 18.26 (SI)
export const sigma117 = (W, L, rb, rp, g = G0) => Math.PI * W * W * L * (3 * rb * rb + rp * rp) / (2 * g);   // Perry Eq 18-117
export const sigma116 = (W, L, rb, rp, g = G0) => Math.PI * W * W * L / g * (rb * rb - rp * rp) / Math.log(2 * rb * rb / (rb * rb + rp * rp));   // Perry Eq 18-116
// author's reading of a Table 18.11 row: the point lies in the row when Q/Σ is between the two printed ends; Q is then compared with the largest printed Q
export const inRow = (t, qs) => qs >= t.a[1] && qs <= t.b[1];

export function book() {
  const E = EX, Q = (1 - E.xs / 100) * E.Qf, Qs = Q / 3600, dRho = E.rhoS - E.rhoL, ug = ugStokes(dRho, E.d * 1e-6, E.mu * 1e-3), qs = 2 * ug;
  return { Q, Qs, dRho, ug, qs, sig: Qs / (TYPES[3].eff / 100 * qs) };
}

export const DEF = { ...EX, type: 3,                                    // part 1 (type 3 = basket, the book's choice)
  N: BOWL.N, depth: 40, Np: 0, ratio: 100 };                            // part 2: r/min, mm, r/min (pinion), gear ratio (author's value)
export function live(p = DEF) {
  const Q = (1 - p.xs / 100) * p.Qf, Qs = Q / 3600, Vs = p.xs / 100 * p.Qf, dRho = p.rhoS - p.rhoL, ug = ugStokes(dRho, p.d * 1e-6, p.mu * 1e-3), qs = 2 * ug;
  const t = TYPES[p.type], eff = t.eff / 100, sigTh = Qs / qs, sig = sigTh / eff, fits = TYPES.map(y => inRow(y, qs)), sigAll = TYPES.map(y => sigTh / (y.eff / 100));
  // part 2: the bowl drawn
  const B = BOWL, W = p.N * 2 * Math.PI / 60, rp = B.rb - p.depth / 1000, s117 = sigma117(W, B.L, B.rb, rp), s116 = sigma116(W, B.L, B.rb, rp), Gw = W * W * B.rb / G0, Gp = W * W * rp / G0;
  const effS = TYPES[2].eff / 100, qsM = Qs / (effS * s117), dCut = Math.sqrt(18 * p.mu * 1e-3 * (qsM / 2) / (dRho * G0)) * 1e6, Qmax = effS * qs * s117 * 3600, Rew = p.rhoL * ug * Gw * (p.d * 1e-6) / (p.mu * 1e-3);   // particle Reynolds number of the cut-off size at the bowl wall (author's check on Stokes' law)
  const dn = (p.N - p.Np) / p.ratio, beachLen = (B.rb - B.rs) / Math.tan(B.beach * Math.PI / 180), beachWet = Math.min(beachLen, (B.rb - rp) / Math.tan(B.beach * Math.PI / 180)), beachDry = Math.max(0, beachLen - beachWet);
  return { Q, Qs, Vs, dRho, ug, qs, eff, sigTh, sig, fits, sigAll, W, rp, s117, s116, Gw, Gp, effS, qsM, dCut, Qmax, Rew, Q12: T12.gpm * T12.GPM * 3.6, ms: Vs * p.rhoS, ms12: T12.tph[1] * T12.TPH * 3600, dn, beachWet, beachLen, beachDry, tab14: SCROLLS[1].S, ratio14: s117 / SCROLLS[1].S,
    flags: { noType: !fits.some(Boolean), notFit: !fits[p.type], bigQ: Q > t.b[0], smallQ: Q < Math.min(t.a[0], t.b[0]), coarse: dCut > p.d, negLevel: rp < B.rs, noDiff: dn <= 0, stokes: Rew > 1, over12: Q > T12.gpm * T12.GPM * 3.6 || Vs * p.rhoS > T12.tph[1] * T12.TPH * 3600, overRow: Qmax > TYPES[2].b[0] || qs > TYPES[2].b[1] || qs < TYPES[2].a[1] } };
}

export const EXPLAIN = {
  T1: ['Passes. 0.95 × 5.5 = 5.225; the book writes 5.23.', 'ผ่าน 0.95 × 5.5 = 5.225 หนังสือเขียน 5.23'],
  T2: ['Passes. 5.225/3600 = 1.451 × 10⁻³. The line in the book reads “5.13/3600”, a misprint for 5.23 (point T2b).', 'ผ่าน 5.225/3600 = 1.451 × 10⁻³ บรรทัดในหนังสือพิมพ์ว่า “5.13/3600” ซึ่งพิมพ์ผิดจาก 5.23 (ข้อ T2b)'],
  T2b: ['Misprint in the book. The printed line is 5.13/3600 = 1.45 × 10⁻³, but 5.13/3600 = 1.425 × 10⁻³. With 5.23 from the line above the result is 1.45 × 10⁻³, and the book carries 1.45 × 10⁻³ forward, so no later value is affected.', 'หนังสือพิมพ์ผิด บรรทัดที่พิมพ์คือ 5.13/3600 = 1.45 × 10⁻³ แต่ 5.13/3600 = 1.425 × 10⁻³ เมื่อใช้ 5.23 จากบรรทัดก่อนหน้าจะได้ 1.45 × 10⁻³ และหนังสือใช้ 1.45 × 10⁻³ ต่อ ค่าถัดไปจึงไม่ได้รับผล'],
  T4: ['Passes. 2 × 1250 × (10 × 10⁻⁶)² × 9.81 / (18 × 4 × 10⁻³) = 3.406 × 10⁻⁵; the book writes 3.4 × 10⁻⁵.', 'ผ่าน 2 × 1250 × (10 × 10⁻⁶)² × 9.81 / (18 × 4 × 10⁻³) = 3.406 × 10⁻⁵ หนังสือเขียน 3.4 × 10⁻⁵'],
  G1: ['Passes. This is the one printed value for the machine drawn: the scroll conveyor row for a 14 in bowl at 4000 r/min in Perry’s Table 18-12 gives 3,180 × gravity, and G = Ω²r/g at the 177.8 mm bowl wall gives 3,180.1.', 'ผ่าน นี่เป็นค่าที่พิมพ์ไว้ค่าเดียวของเครื่องที่วาด: แถว scroll conveyor ของโบว์ล 14 นิ้ว ที่ 4000 r/min ในตาราง 18-12 ของ Perry’s ให้ 3,180 เท่าของแรงโน้มถ่วง และ G = Ω²r/g ที่ผนังโบว์ลรัศมี 177.8 mm ให้ 3,180.1'],
  T5: ['Passes. Without rounding the result is 56.81 m²; the book’s rounded 1.45 × 10⁻³ and 3.4 × 10⁻⁵ give 56.86 (point T5b), printed as 56.9. Author’s remark on the choice of type: in Table 18.11 the basket row has a printed upper flow of 4 m³/h against 5.23 here, but in Fig 18.51 on the page of the example the duty appears to fall inside the area marked basket type and to the right of the area marked scroll type (the author’s reading of the figure), so the flow alone does not rule the basket out. The open point is that the task says “continuously”, while a basket bowl is emptied in batches. The Live tab shows each row of the table.', 'ผ่าน เมื่อไม่ปัดเลขได้ 56.81 m² ค่าที่หนังสือปัดแล้ว 1.45 × 10⁻³ กับ 3.4 × 10⁻⁵ ให้ 56.86 (ข้อ T5b) ซึ่งพิมพ์เป็น 56.9 ข้อสังเกตของผู้จัดทำเรื่องการเลือกชนิด: ในตาราง 18.11 แถว basket มีอัตราไหลค่าบนที่พิมพ์ไว้ 4 m³/h ขณะที่ค่าของโจทย์คือ 5.23 แต่ในรูป 18.51 ซึ่งอยู่หน้าเดียวกับตัวอย่าง จุดทำงานนี้ดูจะอยู่ในพื้นที่ที่เขียนว่า basket type และอยู่ทางขวาของพื้นที่ scroll type (เป็นการอ่านรูปของผู้จัดทำ) อัตราไหลเพียงอย่างเดียวจึงไม่ได้ตัดชนิด basket ออก ประเด็นที่ยังเปิดอยู่คือโจทย์ระบุว่าแยก “อย่างต่อเนื่อง” ขณะที่โบว์ลแบบ basket ต้องเอากากออกเป็นรอบ แท็บ Live แสดงผลของทุกแถวในตาราง'],
};
export function testPoints() {
  const d = book(), t = 0.005;
  const P = [
    ['T1', 'Towler Ex 18.3: liquid overflow Q', 'Towler Ex 18.3: อัตราไหลของเหลวล้น Q', d.Q, 5.23, 'm³/h', t],
    ['T2', 'Liquid overflow in SI units', 'อัตราไหลของเหลวล้นในหน่วย SI', d.Qs, 1.45e-3, 'm³/s', t],
    ['T2b', 'The same from the printed line “5.13/3600”', 'ค่าเดียวกันจากบรรทัดที่พิมพ์ว่า “5.13/3600”', 5.13 / 3600, 1.45e-3, 'm³/s', t],
    ['T3', 'Density difference', 'ผลต่างความหนาแน่น', d.dRho, 1250, 'kg/m³', t],
    ['T4', 'Q/Σ = 2 u_g (Eqs 18.25 and 18.26)', 'Q/Σ = 2 u_g (สมการ 18.25 และ 18.26)', d.qs, 3.4e-5, 'm/s', t],
    ['T5', 'Sigma value with the 75 % efficiency of Table 18.11', 'ค่า Σ เมื่อใช้ประสิทธิภาพ 75 % จากตาราง 18.11', d.sig, 56.9, 'm²', t],
    ['G1', 'Perry’s Table 18-12: centrifugal force of the 14 in scroll machine at 4000 r/min (G = Ω²r/g at the bowl wall)', 'ตาราง 18-12 ของ Perry’s: แรงเหวี่ยงของเครื่อง scroll 14 นิ้ว ที่ 4000 r/min (G = Ω²r/g ที่ผนังโบว์ล)', (BOWL.N * 2 * Math.PI / 60) ** 2 * BOWL.rb / G0, T12.G, '× g', t],
    ['T5b', 'Sigma value from the book’s printed values', 'ค่า Σ จากค่าที่หนังสือพิมพ์', 1.45e-3 / (0.75 * 3.4e-5), 56.9, 'm²', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
