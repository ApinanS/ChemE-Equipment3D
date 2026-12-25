// Vertical gas–liquid separator — Towler & Sinnott (2022) Example 16.2 (steam–water at 4 bar), p. 602; method §16.3.1–16.3.2, pp. 601–602.
// Saturated-steam properties at other pressures: Menon (2005) Table 4.1(b), pp. 210–211 (USCS, converted to SI here).

// Menon (2005) Table 4.1(b): saturated steam by pressure — psia, °F, v_f ft3/lb, v_g ft3/lb (rows 15–300 psia)
export const STEAM = [
  [15, 213.03, 0.01672, 26.290], [16, 216.32, 0.01674, 24.750], [18, 222.41, 0.01679, 22.170], [20, 227.96, 0.01683, 20.089], [25, 240.07, 0.01692, 16.303],
  [30, 250.33, 0.01701, 13.746], [35, 259.28, 0.01708, 11.898], [40, 267.25, 0.01715, 10.498], [45, 274.44, 0.01721, 9.401], [50, 281.01, 0.01727, 8.515],
  [55, 287.07, 0.01732, 7.787], [60, 292.71, 0.01738, 7.175], [65, 297.97, 0.01743, 6.655], [70, 302.92, 0.01748, 6.206], [75, 307.6, 0.01753, 5.816],
  [80, 312.03, 0.01757, 5.472], [85, 316.25, 0.01761, 5.168], [90, 320.27, 0.01766, 4.896], [100, 327.81, 0.01774, 4.432], [110, 334.77, 0.01782, 4.049],
  [120, 341.25, 0.01789, 3.728], [130, 347.32, 0.01796, 3.455], [140, 353.02, 0.01802, 3.220], [150, 358.42, 0.01809, 3.015], [160, 363.53, 0.01815, 2.834],
  [170, 368.41, 0.01822, 2.675], [180, 373.06, 0.01827, 2.532], [190, 377.51, 0.01833, 2.404], [200, 381.79, 0.01839, 2.288], [250, 400.95, 0.01865, 1.844],
  [300, 417.33, 0.0189, 1.543],
];
export const PSI_PER_BAR = 14.5038, KGM3_PER_LBFT3 = 16.0185;
// Saturated properties at P bar (absolute). Between table rows: T and v_f linear in ln p, v_g log-linear in ln p (author's interpolation).
export function satSteam(Pbar) {
  const p = Pbar * PSI_PER_BAR, S = STEAM, out = p < S[0][0] || p > S[S.length - 1][0];
  const q = Math.min(Math.max(p, S[0][0]), S[S.length - 1][0]);
  let i = 1; while (i < S.length - 1 && S[i][0] < q) i++;
  const a = S[i - 1], b = S[i], t = (Math.log(q) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
  const TF = a[1] + t * (b[1] - a[1]), vf = a[2] + t * (b[2] - a[2]), vg = Math.exp(Math.log(a[3]) + t * (Math.log(b[3]) - Math.log(a[3])));
  return { psia: p, TC: (TF - 32) / 1.8, rhoL: KGM3_PER_LBFT3 / vf, rhoV: KGM3_PER_LBFT3 / vg, out };
}

export const EX = { steam: 2000, water: 1000, P: 4, rhoL: 926.4, rhoV: 2.16, Tsat: 143.6, hold: 10, factor: 0.15, Dstd: 1.25, hLbook: 0.3, rhoLtypo: 926.14 };

// Eq 16.6 and 16.7 (p. 601–602)
export const ut = (rhoL, rhoV) => 0.07 * Math.sqrt((rhoL - rhoV) / rhoV);
export function size(i) {
  const u_t = ut(i.rhoL, i.rhoV), us = i.demister ? u_t : i.factor * u_t;
  const Vv = i.steam / (3600 * i.rhoV), Dv = Math.sqrt(4 * Vv / (Math.PI * us));
  const QL = i.water / (3600 * i.rhoL), Vhold = QL * i.hold * 60;
  const D = i.D ?? Dv, A = Math.PI / 4 * D * D, hL = Vhold / A;
  return { u_t, us, Vv, Dv, QL, Vhold, A, hL };
}
export function book(g = EX) {
  const s = size({ ...g, demister: false, D: g.Dstd });
  const QLtypo = g.water / (3600 * g.rhoLtypo);
  return { ...s, QLtypo, VholdTypo: QLtypo * g.hold * 60 };
}

// Viscosity of saturated steam, µPa·s, by temperature in K: Perry's Handbook 8th ed., Table 2-305, pp. 2-413 to 2-414 (linear between rows)
export const VISC = [[370, 12.162], [380, 12.504], [390, 12.848], [400, 13.192], [410, 13.538], [420, 13.883], [430, 14.228], [450, 14.917], [460, 15.261], [470, 15.606], [480, 15.952], [490, 16.300]];
export function steamVisc(TC) { const T = Math.min(Math.max(TC + 273.15, VISC[0][0]), VISC[VISC.length - 1][0]); let i = 1; while (i < VISC.length - 1 && VISC[i][0] < T) i++; const [a, b] = [VISC[i - 1], VISC[i]]; return (a[1] + (T - a[0]) / (b[0] - a[0]) * (b[1] - a[1])) * 1e-6; }
// Terminal velocity of one drop (diameter dm in m), Stewart & Arnold (2008) Eqs 3.6–3.7, pp. 110–112, solved by their iteration; the constant is written as sqrt(4g/3)
export const G0 = 9.81;
export function fall(dm, rhoL, rhoV, mu) {
  let CD = 0.34, v = 0;
  for (let i = 0; i < 300; i++) { v = Math.sqrt(4 * G0 * dm * (rhoL - rhoV) / (3 * rhoV * CD)); const Re = rhoV * dm * v / mu, c = 24 / Re + 3 / Math.sqrt(Re) + 0.34; if (Math.abs(c - CD) < 1e-10) break; CD = c; }
  return { v, CD, Re: rhoV * dm * v / mu };
}
// Smallest drop (m) that still falls when the vapour rises at u: fall(d) = u
export function cut(u, rhoL, rhoV, mu) { let a = 1e-6, b = 1e-2; for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (fall(m, rhoL, rhoV, mu).v < u) a = m; else b = m; } return Math.sqrt(a * b); }

// Fig 16.11 proportions (p. 601): inlet ≥ max(Dv/2, 0.6 m) above the liquid level; outlet ≥ max(Dv, 1.0 m) above the inlet; with a pad, 0.4 m min above it
export function heights(D, demister) {
  const below = Math.max(D / 2, 0.6), above = Math.max(D, 1.0), pad = demister ? 0.4 : 0;
  return { below, above, pad };
}

// Dimensions between tangent lines and shell mass (no heads, nozzles or internals); density of steel as in Towler Eq 14.33 (240 N/m² per mm of wall)
export const TMIN = D => D <= 1 ? 5 : 7;                          // least practical wall, mm, Towler p. 450 (up to 1 m: 5; 1 to 2 m: 7; corrosion allowance of 2 mm included)
export function vessel(D, hL, demister) { const h = heights(D, demister), t = TMIN(D), H = hL + h.below + h.above + (demister ? 0.1 + h.pad : 0); return { ...h, H, t, mass: 240 * (D + t / 1000) * H * t / G0 }; }

// Live panel. D is the diameter of the vessel looked at (1.25 m unless the caller changes it)
export function live(p) {
  const st = satSteam(p.P), g = { steam: p.steam, water: p.water, rhoL: st.rhoL, rhoV: st.rhoV, factor: EX.factor, hold: p.hold, demister: p.demister }, D = p.D ?? EX.Dstd;
  const s0 = size(g), Dneed = s0.Dv, s = size({ ...g, D });
  const usDrawn = s.Vv / s.A, mu = steamVisc(st.TC), dcut = cut(usDrawn, st.rhoL, st.rhoV, mu);           // vapour velocity in the vessel; smallest drop that falls against it
  return { st, s, D, Dneed, usDrawn, mu, dcut, v140: fall(140e-6, st.rhoL, st.rhoV, mu).v, hL: s.hL, use: usDrawn / s.us, ok: { D: Dneed <= D, hL: s.hL <= EX.hLbook, vel: usDrawn <= s.us, padMin: !p.demister || usDrawn >= 0.3 * s.us } };
}
// Level with the liquid outlet stuck shut, or open with an outflow of out times the feed
export const HEADV = D => Math.PI * D ** 3 / 24;                  // 2:1 ellipsoidal bottom head
export const riseRate = (g = EX) => g.water / 3600 / g.rhoL / (Math.PI / 4 * g.Dstd ** 2);                 // m/s with the outlet shut
export const emptyMin = (out, g = EX) => (Math.PI / 4 * g.Dstd ** 2 * g.hLbook + HEADV(g.Dstd)) / (g.water / 3600 / g.rhoL * (out - 1)) / 60;

// Stewart & Arnold (2008) Example 3.1, p. 126 (US units): 51.5 and 3.71 lb/ft³, 0.013 cP, 140 µm drop
export const EX31 = () => { const f = fall(140e-6, 51.5 * KGM3_PER_LBFT3, 3.71 * KGM3_PER_LBFT3, 0.013e-3); return { ...f, fts: f.v / 0.3048 }; };
export const EXPLAIN = {
  D3: ['The book carries the Reynolds number to whole figures while it iterates, and prints 108; its own velocity of 0.545 ft/s with the rounded constant 0.0049 gives 107. The solution here is 106.2 (−1.7 %). The velocity itself agrees (D1).', 'หนังสือปัด Reynolds number เป็นจำนวนเต็มระหว่างทำซ้ำ และพิมพ์ 108 ส่วนความเร็ว 0.545 ft/s ของหนังสือเองกับค่าคงที่ที่ปัดแล้ว 0.0049 ให้ 107 คำตอบที่นี่คือ 106.2 (−1.7 %) ส่วนความเร็วตรงกัน (ข้อ D1)'],
  S2: ['Passes. The book writes “So, ut = 0.15 × 1.45 = 0.218 m/s”: the symbol should be us (Eq 16.7).', 'ผ่าน หนังสือเขียน “So, ut = 0.15 × 1.45 = 0.218 m/s” สัญลักษณ์ที่ถูกคือ us (สมการ 16.7)'],
  S5: ['Printed typo: the liquid volumetric flow divides by 926.14 instead of the 926.4 kg/m³ given two lines earlier. The result 3.0×10⁻⁴ m³/s is the same to two figures (S5b); passes.', 'พิมพ์ผิด: บรรทัดอัตราไหลเชิงปริมาตรของของเหลวหารด้วย 926.14 แทน 926.4 kg/m³ ที่ให้ไว้สองบรรทัดก่อนหน้า ผล 3.0×10⁻⁴ m³/s เท่ากันที่เลขสองตัว (S5b) ผ่าน'],
  S7: ['Rounding: 0.180/(π × 1.25²/4) = 0.147 m, which the book prints as 0.15 m (−2.3 % at the 0.5 % tolerance). The design depth is then raised to 0.3 m for the level controller.', 'การปัด: 0.180/(π × 1.25²/4) = 0.147 m หนังสือพิมพ์เป็น 0.15 m (−2.3 % ที่เกณฑ์ 0.5 %) จากนั้นเพิ่มความลึกออกแบบเป็น 0.3 m เพื่อวางตัวควบคุมระดับ'],
  S8: ['Compares Menon (2005) Table 4.1(b) at 58.0 psia (4 bar), interpolated by the author, with the book’s steam-table density 926.4 kg/m³. The two sources differ by −0.38 %; the Book check uses the book’s values and the Live tab uses Menon’s.', 'เปรียบเทียบตาราง 4.1(b) ของ Menon (2005) ที่ 58.0 psia (4 bar) ซึ่งผู้จัดทำประมาณค่าระหว่างแถว กับความหนาแน่น 926.4 kg/m³ จากตารางไอน้ำของหนังสือ สองแหล่งต่างกัน −0.38 % แท็บ ตรวจกับตำรา ใช้ค่าของหนังสือ แท็บ Live ใช้ค่าของ Menon'],
};

export function testPoints() {
  const d = book(), st = satSteam(EX.P);
  const P = [
    ['S1', 'Ex 16.2 settling velocity ut (Eq 16.6)', 'Ex 16.2 ความเร็วตกตะกอน ut (สมการ 16.6)', d.u_t, 1.45, 'm/s', 0.005],
    ['S2', 'Ex 16.2 allowable velocity us = 0.15 ut (no demister)', 'Ex 16.2 ความเร็วที่ยอมให้ us = 0.15 ut (ไม่มี demister)', d.us, 0.218, 'm/s', 0.005],
    ['S3', 'Ex 16.2 vapour volumetric flow', 'Ex 16.2 อัตราไหลเชิงปริมาตรของไอ', d.Vv, 0.257, 'm³/s', 0.005],
    ['S4', 'Ex 16.2 minimum diameter Dv (Eq 16.7)', 'Ex 16.2 เส้นผ่านศูนย์กลางต่ำสุด Dv (สมการ 16.7)', d.Dv, 1.23, 'm', 0.005],
    ['S5', 'Ex 16.2 liquid volumetric flow (ρL 926.4)', 'Ex 16.2 อัตราไหลเชิงปริมาตรของของเหลว (ρL 926.4)', d.QL * 1e4, 3.0, '×10⁻⁴ m³/s', 0.005],
    ['S6', 'Ex 16.2 volume held in 10 min', 'Ex 16.2 ปริมาตรของเหลวที่กักไว้ใน 10 นาที', d.Vhold, 0.18, 'm³', 0.005],
    ['S7', 'Ex 16.2 liquid depth for the hold-up', 'Ex 16.2 ความลึกของเหลวสำหรับการกัก', d.hL, 0.15, 'm', 0.005],
    ['S8', 'Menon Table 4.1(b) liquid density at 4 bar vs the book’s 926.4', 'ความหนาแน่นของเหลวจากตาราง 4.1(b) ของ Menon ที่ 4 bar เทียบ 926.4 ของหนังสือ', st.rhoL, 926.4, 'kg/m³', 0.005],
    ['S9', 'Menon Table 4.1(b) vapour density at 4 bar vs the book’s 2.16', 'ความหนาแน่นไอจากตาราง 4.1(b) ของ Menon ที่ 4 bar เทียบ 2.16 ของหนังสือ', st.rhoV, 2.16, 'kg/m³', 0.005],
    ['S10', 'Menon Table 4.1(b) saturation temperature at 4 bar vs the book’s 143.6 °C', 'อุณหภูมิอิ่มตัวจากตาราง 4.1(b) ของ Menon ที่ 4 bar เทียบ 143.6 °C ของหนังสือ', st.TC, 143.6, '°C', 0.005],
  ];
  P.push(
    ['S5b', 'Ex 16.2 liquid flow as printed (÷ 926.14)', 'Ex 16.2 อัตราไหลของเหลวตามที่พิมพ์ (÷ 926.14)', d.QLtypo * 1e4, 3.0, '×10⁻⁴ m³/s', 0.005],
  );
  const e = EX31();
  P.push(
    ['D1', 'Stewart Ex 3.1 settling velocity of a 140 µm drop', 'Stewart Ex 3.1 ความเร็วตกของหยด 140 µm', e.fts, 0.545, 'ft/s', 0.005],
    ['D2', 'Stewart Ex 3.1 drag coefficient', 'Stewart Ex 3.1 สัมประสิทธิ์แรงต้าน', e.CD, 0.854, '–', 0.005],
    ['D3', 'Stewart Ex 3.1 Reynolds number of the drop', 'Stewart Ex 3.1 Reynolds number ของหยด', e.Re, 108, '–', 0.005],
  );
  return P.map(([id, what, whatTh, value, bookV, unit, tol]) => ({ id, what, whatTh, value, book: bookV, unit, tol, dev: (value - bookV) / bookV, pass: Math.abs((value - bookV) / bookV) <= tol }));
}
