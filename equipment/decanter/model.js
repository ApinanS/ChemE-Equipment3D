// Vertical liquid–liquid decanter — Towler & Sinnott (2022) Example 16.4 (oil 1000 kg/h dispersed in water 5000 kg/h), pp. 607–608; method §16.4.1, pp. 605–607.
export const EX = { oil: 1000, water: 5000, rhoO: 900, rhoW: 1000, muO: 3, muW: 1, dd: 150, D: 1.2, H: 2.4, bandFrac: 0.10, offFrac: 0.90, intFrac: 0.5, z2calc: 2.06, z2say: 2.0,
  vIn: 1, dPipe: 0.05, udMax: 4e-3, ddMax: 150, udBook: 0.0012, LcBook: 1.39e-3, AiBook: 1.16, uoBook: 2.7e-4, QBook: 1.7e-3 };
const g = 9.81;

// Eq 16.10 (p. 606), magnitude; mu in mN s/m2, d in µm
export const stokes = (d, dRho, mu) => (d * 1e-6) ** 2 * g * dRho / (18 * mu * 1e-3);
// Eq 16.10 solved for the droplet diameter (p. 608), µm
export const dropFor = (u, dRho, mu) => Math.sqrt(u * 18 * mu * 1e-3 / (g * dRho)) * 1e6;
// Eq 16.8 (p. 605): take-off height for a given interface, and the interface for a given take-off height
export const takeoff = (z1, z3, rO, rW) => (z1 - z3) * rO / rW + z3;
export const interfaceAt = (z1, z2, rO, rW) => (z2 * rW - z1 * rO) / (rW - rO);
export const flow = (m, rho) => m / (rho * 3600);

export function book(e = EX) {
  const dR = e.rhoW - e.rhoO, ud = stokes(e.dd, dR, e.muW), Lc = flow(e.water, e.rhoW), Ai = Lc / ud, r = Math.sqrt(Ai / Math.PI), D = 2 * r;
  const H = 2 * e.D, band = e.bandFrac * H, tBand = band / ud;
  const uo = flow(e.oil, e.rhoO) / e.AiBook, dW = dropFor(uo, dR, e.muO);           // the book divides by its printed Ai
  const Q = flow(e.oil, e.rhoO) + Lc, Ap = Q / e.vIn, dp = Math.sqrt(4 * Ap / Math.PI);
  const z1 = e.offFrac * H, z3 = e.intFrac * H, z2 = takeoff(z1, z3, e.rhoO, e.rhoW);
  return { ud, Lc, Ai, r, D, H, band, tBand, uo, dW, Q, Ap, dp, z1, z3, z2 };
}
// "b" rows: recomputed from the intermediate values printed in the book
export function bookChain(e = EX) {
  return { Ai: e.LcBook / e.udBook, r: Math.sqrt(e.AiBook / Math.PI), tBand: e.bandFrac * e.H / e.udBook, dW: dropFor(e.uoBook, e.rhoW - e.rhoO, e.muO), dp: Math.sqrt(4 * e.QBook / e.vIn / Math.PI) };
}

// Live panel: the drawn vessel (D 1.2 m, height 2.4 m, light-liquid take-off at 2.16 m) with the slider values
export function live(p) {
  const dR = p.rhoW - p.rhoO, A = Math.PI / 4 * EX.D ** 2, z1 = EX.offFrac * EX.H, band = EX.bandFrac * EX.H;
  const uSt = stokes(p.dd, dR, p.muW), ud = Math.min(uSt, EX.udMax), Lc = flow(p.water, p.rhoW), Lo = flow(p.oil, p.rhoO);
  const uc = Lc / A, Dneed = Math.sqrt(4 * Lc / ud / Math.PI), uo = Lo / A, dW = dropFor(uo, dR, p.muO);
  const vIn = (Lc + Lo) / (Math.PI / 4 * EX.dPipe ** 2), z3 = interfaceAt(z1, p.z2, p.rhoO, p.rhoW), lo = z3 - band / 2, hi = z3 + band / 2;
  const ratio = uc / ud, tBand = band / ud;
  const state = z3 <= 0 ? 'oilout' : z3 >= z1 - 1e-9 ? 'waterover' : lo < 0 ? 'low' : hi > z1 ? 'high' : 'ok';
  return { dR, A, z1, band, uSt, ud, capped: uSt > EX.udMax, Lc, Lo, uc, ratio, Dneed, uo, dW, vIn, z3, lo, hi, tBand, state,
    z2half: takeoff(z1, EX.intFrac * EX.H, p.rhoO, p.rhoW), sens: p.rhoW / dR,
    ok: { settle: ratio <= 1, edge: ratio > 1 && ratio <= 1.005, drop: dW < EX.ddMax, inlet: vIn < EX.vIn, tBand: tBand >= 120 && tBand <= 300 } };
}

export const EXPLAIN = {
  D1: ['Rounding: Eq 16.10 gives 1.226 mm/s; the book prints 1.2.', 'การปัด: สมการ 16.10 ได้ 1.226 mm/s หนังสือพิมพ์ 1.2'],
  D3: ['Carried from D1: the book divides 1.39×10⁻³ by the rounded 0.0012 m/s. D3b repeats that division and passes.', 'ต่อเนื่องจาก D1: หนังสือหาร 1.39×10⁻³ ด้วย 0.0012 m/s ที่ปัดแล้ว D3b หารซ้ำแบบเดียวกันและผ่าน'],
  D4: ['Carried from D3: from the printed 1.16 m² the radius is 0.608 m (D4b, passes).', 'ต่อเนื่องจาก D3: ถ้าใช้ 1.16 m² ที่พิมพ์ รัศมีคือ 0.608 m (D4b ผ่าน)'],
  D5: ['Passes. The book’s own rounded radius, 0.61 m, would give 1.22 m; it states 1.2 m.', 'ผ่าน ถ้าใช้รัศมี 0.61 m ที่หนังสือปัดไว้จะได้ 1.22 m หนังสือระบุ 1.2 m'],
  D8: ['Carried from D1: 0.24/0.0012 = 200 s in the book; with the unrounded velocity it is 196 s. D8b passes.', 'ต่อเนื่องจาก D1: หนังสือคิด 0.24/0.0012 = 200 s ถ้าไม่ปัดความเร็วจะได้ 196 s D8b ผ่าน'],
  D9: ['Rounding: 1000/(900 × 3600 × 1.16) = 0.266 mm/s; the book prints 0.27.', 'การปัด: 1000/(900 × 3600 × 1.16) = 0.266 mm/s หนังสือพิมพ์ 0.27'],
  D10: ['Rounding to two figures: 121 µm printed as 120 µm. The printed formula shows (ρd − 2ρc); the numbers under it use the density difference, 1000 − 900, as Eq 16.10 requires.', 'ปัดเหลือเลขสองตัว: 121 µm พิมพ์เป็น 120 µm สูตรที่พิมพ์แสดง (ρd − 2ρc) แต่ตัวเลขบรรทัดถัดไปใช้ผลต่างความหนาแน่น 1000 − 900 ตามสมการ 16.10'],
  D13: ['Rounding: 0.0465 m printed as 0.047 m; the pipe chosen is 50 mm either way.', 'การปัด: 0.0465 m พิมพ์เป็น 0.047 m ขนาดท่อที่เลือกยังเป็น 50 mm'],
  D16: ['Passes. The book then says “say 2.0 m”. By Eq 16.8, which neglects pipe friction, a 2.0 m take-off puts the interface at 0.56 m, not at the 1.2 m taken for the design. Perry’s form of the equation (Eq 15-184) also has the head losses of both pipes; taking the light-liquid loss as zero, a heavy-liquid loss of 0.064 m would make 2.0 m agree with 1.2 m. The book does not give this as its reason.', 'ผ่าน จากนั้นหนังสือเขียน “say 2.0 m” ตามสมการ 16.8 ซึ่งไม่คิดแรงเสียดทานในท่อ ทางออกที่ 2.0 m ทำให้ผิวแบ่งชั้นอยู่ที่ 0.56 m ไม่ใช่ 1.2 m ที่ใช้ออกแบบ สมการของ Perry (15-184) มีพจน์ head loss ของท่อทั้งสองด้วย ถ้าให้ฝั่งของเหลวเบาเป็นศูนย์ และฝั่งของเหลวหนักเท่ากับ 0.064 m ค่า 2.0 m จะสอดคล้องกับ 1.2 m หนังสือไม่ได้ให้เหตุผลนี้ไว้'],
  D10b: ['From the printed 2.7×10⁻⁴ m/s the result is 122 µm; the book prints 120 µm.', 'จากค่า 2.7×10⁻⁴ m/s ที่พิมพ์ได้ 122 µm หนังสือพิมพ์ 120 µm'],
  D13b: ['From the printed 1.7×10⁻³ m² the result is still 0.0465 m; the book prints 0.047 m.', 'จากค่า 1.7×10⁻³ m² ที่พิมพ์ยังได้ 0.0465 m หนังสือพิมพ์ 0.047 m'],
};

export function testPoints() {
  const d = book(), b = bookChain(), t = 0.005;
  const P = [
    ['D1', 'Settling velocity of the oil droplets ud (Eq 16.10)', 'ความเร็วลอยตัวของหยดน้ำมัน ud (สมการ 16.10)', d.ud * 1e3, 1.2, 'mm/s'],
    ['D2', 'Water (continuous-phase) flow Lc', 'อัตราไหลของน้ำ (เฟสต่อเนื่อง) Lc', d.Lc * 1e3, 1.39, '×10⁻³ m³/s'],
    ['D3', 'Interface area Ai', 'พื้นที่ผิวแบ่งชั้น Ai', d.Ai, 1.16, 'm²'],
    ['D4', 'Radius', 'รัศมี', d.r, 0.61, 'm'],
    ['D5', 'Diameter', 'เส้นผ่านศูนย์กลาง', d.D, 1.2, 'm'],
    ['D6', 'Height = 2 × diameter', 'ความสูง = 2 × เส้นผ่านศูนย์กลาง', d.H, 2.4, 'm'],
    ['D7', 'Dispersion band = 10 % of the height', 'ชั้นหยดรอรวมตัว = 10 % ของความสูง', d.band, 0.24, 'm'],
    ['D8', 'Residence time of the droplets in the band', 'เวลาที่หยดอยู่ในชั้นหยดรอรวมตัว', d.tBand, 200, 's'],
    ['D9', 'Velocity of the oil phase (Ai 1.16 m² as printed)', 'ความเร็วของเฟสน้ำมัน (ใช้ Ai 1.16 m² ที่พิมพ์)', d.uo * 1e3, 0.27, 'mm/s'],
    ['D10', 'Water droplet that could be entrained with the oil', 'ขนาดหยดน้ำที่อาจติดไปกับน้ำมัน', d.dW, 120, 'µm'],
    ['D11', 'Total feed flow', 'อัตราไหลรวมของสายป้อน', d.Q * 1e3, 1.7, '×10⁻³ m³/s'],
    ['D12', 'Inlet pipe area at 1 m/s', 'พื้นที่หน้าตัดท่อเข้าที่ 1 m/s', d.Ap * 1e3, 1.7, '×10⁻³ m²'],
    ['D13', 'Inlet pipe diameter', 'เส้นผ่านศูนย์กลางท่อเข้า', d.dp, 0.047, 'm'],
    ['D14', 'Light-liquid take-off z1 = 0.9 × height', 'ทางออกของเหลวเบา z1 = 0.9 × ความสูง', d.z1, 2.16, 'm'],
    ['D15', 'Interface z3 = half the height', 'ผิวแบ่งชั้น z3 = ครึ่งความสูง', d.z3, 1.2, 'm'],
    ['D16', 'Heavy-liquid take-off z2 (Eq 16.8)', 'ทางออกของเหลวหนัก z2 (สมการ 16.8)', d.z2, 2.06, 'm'],
    ['D3b', 'Ai from the printed 1.39×10⁻³ and 0.0012', 'Ai จากค่าที่พิมพ์ 1.39×10⁻³ และ 0.0012', b.Ai, 1.16, 'm²'],
    ['D4b', 'Radius from the printed 1.16 m²', 'รัศมีจากค่าที่พิมพ์ 1.16 m²', b.r, 0.61, 'm'],
    ['D8b', 'Residence time from the printed 0.0012 m/s', 'เวลาในชั้นหยดรอรวมตัวจากค่าที่พิมพ์ 0.0012 m/s', b.tBand, 200, 's'],
    ['D10b', 'Water droplet from the printed 2.7×10⁻⁴ m/s', 'ขนาดหยดน้ำจากค่าที่พิมพ์ 2.7×10⁻⁴ m/s', b.dW, 120, 'µm'],
    ['D13b', 'Pipe diameter from the printed 1.7×10⁻³ m²', 'เส้นผ่านศูนย์กลางท่อจากค่าที่พิมพ์ 1.7×10⁻³ m²', b.dp, 0.047, 'm'],
  ];
  return P.map(([id, what, whatTh, value, bk, unit]) => { const dev = (value - bk) / bk; return { id, what: 'Ex 16.4 ' + what, whatTh: 'Ex 16.4 ' + whatTh, value, book: bk, unit, tol: t, dev, pass: Math.abs(dev) <= t }; });
}

// ---------- What if, vessels, prices and start-up (author's additions, built on the equations above) ----------
export const G0 = g;
export const HEADF = 0.2;                                         // depth of a head / diameter, as drawn: 0.24 m puts the top seam at the 2.16 m of the sketch on p. 608
export const tMin = D => D <= 1 ? 5 : 7;                          // least practical wall, mm, Towler p. 450 (corrosion allowance of 2 mm included)
export const mass = (D, L) => 240 * (D + tMin(D) / 1000) * L * tMin(D) / g;   // cylinder only, steel as in Eq 14.33 with Cw = 1, kg
export const costV = S => 11600 + 34 * S ** 0.85, costH = S => 10200 + 31 * S ** 0.85;   // Table 7.2, p. 254: pressure vessels, carbon steel, US$ January 2010, 160 kg and more
export const costSS = S => 17400 + 79 * S ** 0.85;                // vertical, 304 stainless, from 120 kg
// upright vessel of diameter D, height 2D, oil out at 0.9 of the height
export function upright(D, p = EX) {
  const H = 2 * D, hd = HEADF * D, Ls = H - 2 * hd, A = Math.PI / 4 * D * D, z1 = EX.offFrac * H, ud = Math.min(stokes(p.dd, p.rhoW - p.rhoO, p.muW), EX.udMax), Lc = flow(p.water, p.rhoW), Lo = flow(p.oil, p.rhoO), band = EX.bandFrac * H;
  const V = A * (z1 - hd / 3), m = mass(D, Ls);                   // a bottom head of depth hd holds 2/3 A hd
  return { kind: 'v', D, H, Ls, hd, z1, A, V, uc: Lc / A, ratio: Lc / A / ud, hold: V / (Lc + Lo), band, tBand: band / ud, uo: Lo / A, dW: dropFor(Lo / A, p.rhoW - p.rhoO, p.muO), mass: m, price: costV(m), t: tMin(D), gap: z1 - EX.intFrac * H - band / 2 };
}
// vessel on its side, interface half-way up: Ai = w l with w = 2(2rz − z²)^½ (pp. 606–607); heads left out
export function lying(D, L, p = EX) {
  const r = D / 2, z = r, w = 2 * Math.sqrt(2 * r * z - z * z), A = w * L, ud = Math.min(stokes(p.dd, p.rhoW - p.rhoO, p.muW), EX.udMax), Lc = flow(p.water, p.rhoW), Lo = flow(p.oil, p.rhoO), band = EX.bandFrac * D, Aw = Math.PI * D * D / 8;
  const V = 2 * Aw * L, m = mass(D, L), uh = Lc / Aw, Dh = 4 * Aw / (Math.PI * r + w);
  return { kind: 'h', D, L, w, A, V, uc: Lc / A, ratio: Lc / A / ud, hold: V / (Lc + Lo), band, tBand: band / ud, uo: Lo / A, dW: dropFor(Lo / A, p.rhoW - p.rhoO, p.muO), mass: m, price: costH(m), t: tMin(D), gap: r - band / 2, uh, uho: Lo / Aw, Re: uh * Dh * p.rhoW / (p.muW * 1e-3) };
}
export const V12 = upright(EX.D), V135 = upright(1.35), VH = lying(0.6, 2.4);   // the example; one with uc = 0.8 ud, rounded up to 1.35 m; one on its side, 24 % more interface than the example needs
export const DMARGIN = book().D / Math.sqrt(0.8);                 // diameter at which uc is 0.8 of ud
// a pressure difference between the two gas spaces moves the interface (Pa in the vessel above that at the leg → m down)
export const pShift = (dP, rO = EX.rhoO, rW = EX.rhoW) => dP / g / (rW - rO);
// start-up: water alone up to z0, then the feed of the example; the leg runs once hw + ho·ρo/ρw reaches z2, the oil overflows at z1 (cylinder only)
export function startUp(z0 = EX.H / 2, z2 = takeoff(EX.offFrac * EX.H, EX.H / 2, EX.rhoO, EX.rhoW)) {
  const A = Math.PI / 4 * EX.D ** 2, vw = flow(EX.water, EX.rhoW) / A, vo = flow(EX.oil, EX.rhoO) / A, q = EX.rhoO / EX.rhoW, z1 = EX.offFrac * EX.H;
  const tFill = z0 / vw, tLeg = (z2 - z0) / (vw + vo * q), hoEnd = (z1 - z2) / (1 - q), tOil = hoEnd / vo;
  return { tFill, tLeg, tOil, at: t => t < tLeg ? { hw: z0 + vw * t, ho: vo * t } : t < tOil ? { hw: z2 - q * vo * t, ho: vo * t } : { hw: z2 - q * hoEnd, ho: hoEnd } };
}
export const treybal1072 = (Q = flow(EX.water, EX.rhoW) + flow(EX.oil, EX.rhoO)) => 8.4 * Math.sqrt(Q);   // Treybal (1980) Eq 10.72, p. 528, settler diameter in m for L/D = 4
