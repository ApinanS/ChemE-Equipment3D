// Stirred fed-batch fermenter — Towler & Sinnott (2022) Ex 15.6, pp. 570–574.
// Method: batch sizing and cleaning cycle (§15.9.3, p. 564), Eq 15.32 (heat-up with a steam jacket, p. 572), Eq 15.16 (agitator Reynolds and power numbers),
// Eqs 19.70c and 19.70f (agitated vessel, wall and coil, pp. 937–938), Eqs 15.33–15.34 (cool-down with a coil, p. 574).
// Added by the author, not part of the example: the cool-down solved from Eqs 15.33–15.34, and aeration during production
// (gassed power: Paul et al. 2004, Eqs 18-22/18-23; flooding: Eq 11-4 (= Eq 18-36 printed without its exponent); kLa: Towler Eq 15.14; oxygen solubility: Perry 8th ed., Table 2-123).
export const EX = {
  prod: 40, titre: 21, tb: 200, hours: 8000, util0: 0.5, fill: 0.75, Vv: 25,                         // pp. 570–571
  dPipe: 6 * 0.0254, dPipe8: 8 * 0.0254, vDrain: 1, nozzle: 272.5, nNoz: 6, fillClean: 0.8,           // p. 571
  spray: 12, agit: 8, drain: 20, nWash: 6,                                                            // CIP cycle, p. 571
  od140: 225, od200: 210, Vadd: 2,                                                                    // p. 572
  cp: 4.2, aspect: 2, rho: 1000, mu: 0.4e-3, Pr: 1.5, kf: 0.66, daRatio: 0.6, PV: 0.05, Np: 4,        // pp. 572–573
  hSteam: 4000, Ujac: 1.0, T0: 20, Ts: 180, Tster: 120, hold: 30,                                     // p. 573
  Tferm: 30, Dcoil: 1.83, dTube: 0.0254, pitchN: 3, hTube: 1000, Tcw: 10, vcw: 4, cpw: 4.2,           // pp. 573–574
  tFill: 30, tHeat: 45, tCool: 11, tDrain: 30, tCIP: 4, sterHold: 48,                                 // batch sequence, p. 574
  Ucoil: 730, Acoil: 6.42, tCoolBook: 660,                                                            // p. 574
};
export const SIZES = [0.5, 1.0, 1.5, 3, 5, 7.5, 15, 25, 30];                                          // Table 15.15, p. 567
const PI = Math.PI;
export const diam = (V, ar = EX.aspect) => (4 * V / (PI * ar)) ** (1 / 3);                            // V = π/4 D² (ar D); the book writes (25 × 2/π)^(1/3) for ar = 2
export const drainTime = (V, d, v = EX.vDrain) => V / (v * PI * d * d / 4);                           // s
export const speed = (Pa, da, Np = EX.Np, rho = EX.rho) => (Pa / (Np * rho * da ** 5)) ** (1 / 3);    // from the power number, Eq 15.16
export const reyn = (N, da) => da * da * N * EX.rho / EX.mu;                                          // Eq 15.16
export const nuWall = Re => 0.74 * Re ** 0.67 * EX.Pr ** 0.33;                                        // Eq 19.70c, viscosity correction neglected
export const nuCoil = Re => 0.87 * Re ** 0.62 * EX.Pr ** 0.33;                                        // Eq 19.70f
export const heatTime = (mL, U, A, Tw, T0, T) => mL * EX.cp / (U * A) * Math.log((Tw - T0) / (Tw - T));   // Eq 15.32 solved for t; U in kW/m²°C, s
// Eqs 15.33 and 15.34 with constant U: the water leaves at T2 = T − (T − T1) exp(−UA/(mw Cpw)), so the vessel cools as a first-order lag. U in kW/m²°C; s.
export function coolTime(mL, U, A, mw, T1, Ta, Tb) { const eff = 1 - Math.exp(-U * A / (mw * EX.cpw)); return { eff, t: mL * EX.cp / (mw * EX.cpw * eff) * Math.log((Ta - T1) / (Tb - T1)) }; }
export const waterFlow = (v = EX.vcw, d = EX.dTube) => v * PI * d * d / 4 * EX.rho;                    // kg/s; the bore is taken as the nominal 1 inch (author’s assumption: the book gives no bore)

export function book() {
  const E = EX, rate = E.titre / E.tb, perYear = rate * E.hours, V100 = E.prod * 1e3 / perYear, V50 = V100 / E.util0, Vtot = V50 / E.fill;
  const VL = E.fill * E.Vv, tDr = drainTime(VL, E.dPipe), tDr8 = drainTime(VL, E.dPipe8) / 60, Vcl = E.fillClean * E.Vv, tSpray = Vcl * 1e3 / (E.nNoz * E.nozzle), tDrCl = tDr * E.fillClean / E.fill;
  const tCIP = 2 * E.nWash * (E.spray + E.agit), y = VL * (1 - E.od200 / E.od140), V0 = VL - E.Vadd, mL = V0 * 1e3;
  const D = diam(E.Vv), depth = D * E.aspect * V0 / E.Vv, Aj = PI * D * depth, da = E.daRatio * D, Pa = E.PV * 1e3 * V0, N = speed(Pa, da), Re = reyn(N, da);
  const NuW = nuWall(Re), hi = NuW * E.kf / da, Uw = 1 / (1 / hi + 1 / E.hSteam), tHeat = heatTime(mL, E.Ujac, Aj, E.Ts, E.T0, E.Tster);
  const turns = Math.floor(depth / (E.pitchN * E.dTube)), aTurn = PI * E.Dcoil * PI * E.dTube, aTurnBook = PI * E.Dcoil * E.dTube, Ac = turns * aTurn;
  const NuC = nuCoil(Re), ho = NuC * E.kf / da, Uc = 1 / (1 / E.hTube + 1 / ho), mw = waterFlow(), cool = coolTime(mL, E.Ucoil / 1e3, E.Acoil, mw, E.Tcw, E.Tster, E.Tferm);
  const non = (E.tFill + E.tHeat + E.hold + E.tDrain) / 60 + E.tCool + E.tCIP, non2 = non + E.sterHold, util = E.tb / (E.tb + non2), Vnew = V100 / (E.fill * util), nR = Math.ceil(Vnew / E.Vv) + 1;
  return { rate, perYear, V100, V50, Vtot, VL, tDr, tDr8, Vcl, tSpray, tDrCl, tCIP, y, V0, mL, D, depth, Aj, da, Pa, N, Re, NuW, hi, Uw, tHeat, turns, aTurn, aTurnBook, Ac, NuC, ho, Uc, mw, cool, non, non2, util, Vnew, nR };
}

// oxygen in water: Perry 8th ed., Table 2-123 (ln x = A + B/T + C ln T at 1 atm of oxygen; 273–333 K) and 55,342 mol/m³ for water (p. 2-130)
export const xO2 = Tc => Math.exp(-171.2542 + 8391.24 / (Tc + 273.15) + 23.24323 * Math.log(Tc + 273.15));
export const cSat = (Tc, yO2 = 0.21, P = 1) => xO2(Tc) * yO2 * P * 55342;                              // mol/m³
export const gassed = Fl => Fl < 0.035 ? 1 - 12.6 * Fl : 0.62 - 1.85 * Fl;                             // Calderbank, Paul et al. Eqs 18-22 and 18-23
export const floodFl = (da, D, N) => 30 * (da / D) ** 3.5 * (N * N * da / 9.81);                       // Nienow et al., Paul et al. Eq 11-4 = Eq 18-36 (exponent 3.5: see EXPLAIN.note36)
export const kLa = (Pg, V, Q) => 0.002 * (Pg / V) ** 0.7 * Q ** 0.2;                                   // Towler Eq 15.14, air–water–electrolyte, as printed (Q in m³/s)

export const DEF = { prod: 40, titre: 21, tb: 200, Vv: 25, Ts: 180, U: 1000, sterHold: 48, coil: 0, vcw: 4, Tcw: 10, vvm: 0.5, rpm: 60, DO: 40 };
export function live(p = DEF) {
  const E = EX, rate = p.titre / p.tb, perYear = rate * E.hours, V100 = p.prod * 1e3 / perYear;
  const VL = E.fill * p.Vv, V0 = VL * (1 - E.Vadd / (E.fill * E.Vv)), mL = V0 * 1e3, D = diam(p.Vv), depth = D * E.aspect * V0 / p.Vv, Aj = PI * D * depth, da = E.daRatio * D;
  const tDr = drainTime(VL, E.dPipe) / 60, Vcl = E.fillClean * p.Vv, tSpray = Vcl * 1e3 / (E.nNoz * E.nozzle), tDrCl = tDr * E.fillClean / E.fill, tCIP = 2 * E.nWash * (E.spray + E.agit) / 60;
  const Pa = E.PV * 1e3 * V0, N = speed(Pa, da), Re = reyn(N, da), tHeat = p.Ts > E.Tster ? heatTime(mL, p.U / 1e3, Aj, p.Ts, E.T0, E.Tster) / 60 : Infinity;
  // author: cool-down
  const Dc = E.Dcoil / diam(E.Vv) * D, turns = Math.floor(depth / (E.pitchN * E.dTube)), aTurn = PI * Dc * (p.coil ? PI : 1) * E.dTube, Ac = turns * aTurn;
  const ho = nuCoil(Re) * E.kf / da, Uc = 1 / (1 / E.hTube + 1 / ho), mw = waterFlow(p.vcw), c = p.Tcw < E.Tferm ? coolTime(mL, Uc / 1e3, Ac, mw, p.Tcw, E.Tster, E.Tferm) : { eff: NaN, t: Infinity }, tCool = c.t / 3600;
  const non = (E.tFill + E.hold + E.tDrain) / 60 + tHeat / 60 + tCool + tCIP + p.sterHold, cycle = p.tb + non, util = p.tb / cycle, Vneed = V100 / (E.fill * util), nWork = Math.ceil(Vneed / p.Vv - 1e-9), nR = nWork + 1;
  const perBatch = p.titre * VL, batches = E.hours / cycle, cap = nWork * perBatch * batches / 1e3;
  // author: aeration at the end of the batch, liquid volume VL
  const Na = p.rpm / 60, Pu = E.Np * E.rho * Na ** 3 * da ** 5, Q = p.vvm * VL / 60, Fl = Q / (Na * da ** 3), ratio = Math.max(gassed(Fl), 0), Pg = Pu * ratio, FlF = floodFl(da, D, Na);
  const kla = Pg > 0 ? kLa(Pg, VL, Q) : 0, cs = cSat(E.Tferm), cL = p.DO / 100 * cs, otr = kla * (cs - cL), vs = Q / (PI * D * D / 4), tip = PI * da * Na;
  return { rate, perYear, V100, VL, V0, mL, D, depth, Aj, da, tDr, tSpray, tDrCl, tCIP, Pa, N, Re, tHeat, Dc, turns, Ac, ho, Uc, mw, eff: c.eff, tCool, non, cycle, util, Vneed, nWork, nR, perBatch, batches, cap,
    Na, Pu, Q, Fl, ratio, Pg, FlF, kla, cs, cL, otr, otrKg: otr * 32e-3 * 3600, PgV: Pg / VL / 1e3, PuV: Pu / VL / 1e3, vs, tip,
    flags: { spray: tSpray > E.spray + 0.5, drain: tDrCl > E.drain, steam: !(p.Ts > E.Tster), cw: !(p.Tcw < E.Tferm), flood: Fl > FlF, lowFr: Na * Na * da / 9.81 < 0.04, noGas: ratio <= 0, lowP: Pg / VL / 1e3 < 1.5, highP: Pg / VL / 1e3 > 2.0 } };
}

const RND = (en, th) => ['Rounding in the book. ' + en, 'หนังสือปัดเลข ' + th];
export const EXPLAIN = {
  B5: ['Passes. 127/25 = 5.08: the book takes five working fermenters, about 2 % short, and adds one spare to give six.', 'ผ่าน 127/25 = 5.08 หนังสือใช้ถังทำงานห้าถัง ซึ่งขาดประมาณ 2 % และเพิ่มถังสำรองหนึ่งถังเป็นหกถัง'],
  B12: ['Passes. The text beside it says “60 minutes” and “140 minutes”; the data are in hours (200 − 60 = 140 h).', 'ผ่าน ข้อความข้าง ๆ เขียน “60 minutes” และ “140 minutes” แต่ข้อมูลเป็นชั่วโมง (200 − 60 = 140 h)'],
  B20: ['Arithmetic slip in the book: 1.51² × 0.299 × 1000/(0.4 × 10⁻³) = 1.70 × 10⁶, printed as 1.30 × 10⁶. The Nusselt numbers that follow use the printed value (see the “b” points).', 'หนังสือคิดเลขคลาด 1.51² × 0.299 × 1000/(0.4 × 10⁻³) = 1.70 × 10⁶ แต่พิมพ์ 1.30 × 10⁶ ค่า Nusselt ที่ตามมาใช้ค่าที่พิมพ์ (ดูจุด “b”)'],
  B21: ['Follows from B20. With Re = 1.70 × 10⁶ the equation gives about 12,650; with the printed 1.3 × 10⁶ it gives the printed value (B21b).', 'เป็นผลจาก B20 เมื่อใช้ Re = 1.70 × 10⁶ สมการให้ประมาณ 12,650 เมื่อใช้ 1.3 × 10⁶ ตามที่พิมพ์จะได้ค่าที่พิมพ์ (B21b)'],
  B22: ['Follows from B20: about 5,530 W/m²K instead of 4,611. The book already calls 4,611 “a bit high”.', 'เป็นผลจาก B20 ได้ประมาณ 5,530 W/m²K แทน 4,611 หนังสือเองบอกว่า 4,611 “สูงไปหน่อย”'],
  B23: ['Follows from B20: about 2,320 instead of 2,140. It does not change the design, because the book then adopts a compromise of 1,000 W/m²K.', 'เป็นผลจาก B20 ได้ประมาณ 2,320 แทน 2,140 ไม่กระทบการออกแบบ เพราะหนังสือเลือกใช้ค่ากลาง 1,000 W/m²K'],
  B26: ['Passes. The book writes “2-inch pitch” and divides by 3 × 0.0254 m; 3.37/0.0762 = 44.2, taken as 44 whole turns. (The numbering has no point B25.)', 'ผ่าน หนังสือเขียน “2-inch pitch” แต่หารด้วย 3 × 0.0254 m ซึ่ง 3.37/0.0762 = 44.2 จึงใช้ 44 รอบ (ลำดับเลขไม่มีข้อ B25)'],
  B27: ['The book writes π × 1.83 × 0.0254 = 0.146 m² for one turn. That is the length of the turn times the tube diameter. The outside surface of a tube is its length times π × diameter: π × 1.83 × π × 0.0254 = 0.459 m².', 'หนังสือเขียน π × 1.83 × 0.0254 = 0.146 m² ต่อหนึ่งรอบ ซึ่งคือความยาวของรอบคูณเส้นผ่านศูนย์กลางท่อ ผิวนอกของท่อคือความยาวคูณ π × เส้นผ่านศูนย์กลาง ได้ π × 1.83 × π × 0.0254 = 0.459 m²'],
  B28: ['Follows from B27: 44 turns give about 20.2 m², not 6.42 m². The book’s figure is reproduced from its own line (B28b).', 'เป็นผลจาก B27 ขด 44 รอบมีพื้นที่ประมาณ 20.2 m² ไม่ใช่ 6.42 m² ค่าของหนังสือได้จากบรรทัดของหนังสือเอง (B28b)'],
  B29: ['Follows from B20 (Re). With the printed 1.3 × 10⁶ the equation gives the printed value (B29b). Note that the book lists Eq 19.70f for a flat-blade paddle; its equation for a turbine and a coil is 19.70e (1.10 Re^0.62, for Re from 2,000 to 700,000, p. 937), and Re here is above that range. The example’s choice is kept.', 'เป็นผลจาก B20 (Re) เมื่อใช้ 1.3 × 10⁶ ตามที่พิมพ์ สมการให้ค่าที่พิมพ์ (B29b) ข้อสังเกต: หนังสือระบุสมการ 19.70f สำหรับใบพายแบน ส่วนสมการสำหรับใบ turbine กับขดท่อคือ 19.70e (1.10 Re^0.62 ช่วง Re 2,000 ถึง 700,000, p. 937) และ Re ที่นี่สูงกว่าช่วงนั้น ที่นี่คงตามที่โจทย์เลือก'],
  B30: ['Follows from B20: about 3,170 W/m²K instead of 2,684.', 'เป็นผลจาก B20 ได้ประมาณ 3,170 W/m²K แทน 2,684'],
  B31: ['Follows from B20: about 760 instead of 730. From the printed 2,684 the result is 729 (B31b).', 'เป็นผลจาก B20 ได้ประมาณ 760 แทน 730 จากค่า 2,684 ที่พิมพ์ได้ 729 (B31b)'],
  B32: ['The book states 660 min from a numerical solution it does not show. Its Eqs 15.33–15.34 with its own 730 W/m²K, 6.42 m², 16.75 t and water at 10 °C and 4 m/s in a tube of 1-inch bore have the exact solution used here, which gives about 555 min. The book does not give the tube bore or the water flow, so the difference cannot be traced. The bore matters: taking the nominal 1 inch (25.4 mm) as the bore is the author’s assumption and gives 2.03 kg/s; a bore of 22.1 mm (a 1-inch tube with a 1.65 mm wall, the author’s example) gives 1.53 kg/s and 600 min, and 660 min would need about 19.4 mm. Either way the cool-down fits in the time allowed.', 'หนังสือระบุ 660 นาทีจากการแก้เชิงตัวเลขที่ไม่ได้แสดง สมการ 15.33–15.34 ของหนังสือกับค่าของหนังสือเอง คือ 730 W/m²K 6.42 m² 16.75 t น้ำ 10 °C ความเร็ว 4 m/s ในท่อรูใน 1 นิ้ว มีคำตอบแม่นตรงซึ่งใช้ที่นี่ และให้ประมาณ 555 นาที หนังสือไม่ได้ให้ขนาดรูในท่อหรืออัตราไหลน้ำ จึงสืบหาที่มาของส่วนต่างไม่ได้ ขนาดรูมีผลมาก: การใช้ 1 นิ้ว (25.4 mm) เป็นรูในเป็นสมมติฐานของผู้จัดทำ ได้ 2.03 kg/s ถ้ารูใน 22.1 mm (ท่อ 1 นิ้วผนัง 1.65 mm ตัวอย่างของผู้จัดทำ) ได้ 1.53 kg/s และ 600 นาที ส่วน 660 นาทีต้องใช้รูในประมาณ 19.4 mm ไม่ว่าค่าใด เวลาทำให้เย็นก็อยู่ในเวลาที่เผื่อไว้'],
  B34: RND('17.25 + 48 = 65.25 h, written as 66 h.', '17.25 + 48 = 65.25 h เขียนเป็น 66 h'),
  note36: ['The flooding equation is used as Paul et al. give it in Eq 11-4 (p. 601), with the exponent 3.5 on D/T. Their Eq 18-36 (p. 1085) is the same equation printed without the exponent.', 'สมการเริ่มท่วมใช้ตามสมการ 11-4 ของ Paul et al. (p. 601) ซึ่งมีเลขชี้กำลัง 3.5 ที่ D/T ส่วนสมการ 18-36 (p. 1085) เป็นสมการเดียวกันที่พิมพ์ตกเลขชี้กำลัง'],
};
export function testPoints() {
  const d = book(), E = EX, t = 0.005, W2 = 'W/m²K', b = ' (from the book’s printed values)', bt = ' (จากค่าที่หนังสือพิมพ์)';
  const P = [
    ['B1', 'Riboflavin productivity', 'อัตราการผลิต riboflavin', d.rate, 0.105, 'kg/m³·h', t],
    ['B2', 'Productivity per year at 8000 h', 'อัตราการผลิตต่อปีที่ 8000 h', d.perYear, 840, 'kg/m³·y', t],
    ['B3', 'Volume at 100 % utilisation', 'ปริมาตรเมื่อใช้ถังเต็มเวลา 100 %', d.V100, 47.6, 'm³', t],
    ['B4', 'Volume at 50 % utilisation', 'ปริมาตรเมื่อใช้ถัง 50 % ของเวลา', d.V50, 95.2, 'm³', t],
    ['B5', 'Total vessel volume, 75 % full', 'ปริมาตรถังรวมเมื่อเต็ม 75 %', d.Vtot, 127, 'm³', t],
    ['B6', 'Liquid in a 25 m³ fermenter, 75 % full', 'ของเหลวในถัง 25 m³ ที่เต็ม 75 %', d.VL, 18.75, 'm³', t],
    ['B7', 'Drain time, 6-inch pipe at 1 m/s', 'เวลาถ่ายออก ท่อ 6 นิ้ว ที่ 1 m/s', d.tDr, 1028, 's', t],
    ['B8', 'Drain time, 8-inch pipe', 'เวลาถ่ายออก ท่อ 8 นิ้ว', d.tDr8, 9.6, 'min', t],
    ['B9', 'Time to fill to 80 % with six nozzles', 'เวลาเติมถึง 80 % ด้วยหัวฉีดหกหัว', d.tSpray, 12.2, 'min', t],
    ['B10', 'Drain time from 80 % full', 'เวลาถ่ายออกจากระดับ 80 %', d.tDrCl, 1097, 's', t],
    ['B11', 'Cleaning-in-place cycle', 'เวลาล้างในที่ (CIP) ทั้งรอบ', d.tCIP, 240, 'min', t],
    ['B12', 'Liquid added in the last 60 h', 'ของเหลวที่เติมใน 60 h สุดท้าย', d.y, 1.25, 'm³', t],
    ['B13', 'Initial volume of growth medium', 'ปริมาตรอาหารเลี้ยงเชื้อเริ่มต้น', d.V0, 16.75, 'm³', t],
    ['B14', 'Vessel diameter, 2:1', 'เส้นผ่านศูนย์กลางถัง สัดส่วน 2:1', d.D, 2.515, 'm', t],
    ['B15', 'Depth of 16.75 m³', 'ความลึกของของเหลว 16.75 m³', d.depth, 3.37, 'm', t],
    ['B16', 'Jacket area in contact', 'พื้นที่แจ็กเก็ตที่สัมผัสของเหลว', d.Aj, 26.6, 'm²', t],
    ['B17', 'Agitator diameter', 'เส้นผ่านศูนย์กลางใบกวน', d.da, 1.51, 'm', t],
    ['B18', 'Agitator power, mild agitation', 'กำลังใบกวน การกวนเบา', d.Pa, 837.5, 'W', t],
    ['B19', 'Agitator speed', 'ความเร็วรอบใบกวน', d.N, 0.299, 'rev/s', t],
    ['B20', 'Agitator Reynolds number', 'เลข Reynolds ของใบกวน', d.Re / 1e6, 1.30, '×10⁶', t],
    ['B21', 'Nusselt number, vessel wall (Eq 19.70c)', 'เลข Nusselt ที่ผนังถัง (สมการ 19.70c)', d.NuW, 10550, '–', t],
    ['B21b', 'Nusselt number, vessel wall' + b, 'เลข Nusselt ที่ผนังถัง' + bt, nuWall(1.3e6), 10550, '–', t],
    ['B22', 'Inside coefficient at the wall', 'สัมประสิทธิ์ฝั่งในที่ผนัง', d.hi, 4611, W2, t],
    ['B22b', 'Inside coefficient at the wall' + b, 'สัมประสิทธิ์ฝั่งในที่ผนัง' + bt, 10550 * 0.66 / 1.51, 4611, W2, t],
    ['B23', 'Overall coefficient with condensing steam', 'สัมประสิทธิ์รวมเมื่อไอน้ำควบแน่น', d.Uw, 2140, W2, t],
    ['B23b', 'Overall coefficient with condensing steam' + b, 'สัมประสิทธิ์รวมเมื่อไอน้ำควบแน่น' + bt, 1 / (1 / 4611 + 1 / 4000), 2140, W2, t],
    ['B24', 'Heat-up time to 120 °C (Eq 15.32)', 'เวลาอุ่นถึง 120 °C (สมการ 15.32)', d.tHeat, 2594, 's', t],
    ['B24b', 'Heat-up time' + b, 'เวลาอุ่น' + bt, 16.75e3 * 4.2 / (1 * 26.6) * Math.log(160 / 60), 2594, 's', t],
    ['B26', 'Number of coil turns', 'จำนวนรอบของขดท่อ', d.turns, 44, '–', t],
    ['B27', 'Outside area of one coil turn', 'พื้นที่ผิวนอกของขดท่อหนึ่งรอบ', d.aTurn, 0.146, 'm²', t],
    ['B27b', 'One coil turn, the book’s own line π × 1.83 × 0.0254', 'ขดท่อหนึ่งรอบ ตามบรรทัดของหนังสือ π × 1.83 × 0.0254', d.aTurnBook, 0.146, 'm²', t],
    ['B28', 'Total coil area', 'พื้นที่ขดท่อรวม', d.Ac, 6.42, 'm²', t],
    ['B28b', 'Total coil area' + b, 'พื้นที่ขดท่อรวม' + bt, 44 * 0.146, 6.42, 'm²', t],
    ['B29', 'Nusselt number, coil (Eq 19.70f)', 'เลข Nusselt ที่ขดท่อ (สมการ 19.70f)', d.NuC, 6142, '–', t],
    ['B29b', 'Nusselt number, coil' + b, 'เลข Nusselt ที่ขดท่อ' + bt, nuCoil(1.3e6), 6142, '–', t],
    ['B30', 'Outside coefficient at the coil', 'สัมประสิทธิ์ฝั่งนอกที่ขดท่อ', d.ho, 2684, W2, t],
    ['B30b', 'Outside coefficient at the coil' + b, 'สัมประสิทธิ์ฝั่งนอกที่ขดท่อ' + bt, 6142 * 0.66 / 1.51, 2684, W2, t],
    ['B31', 'Overall coefficient of the coil', 'สัมประสิทธิ์รวมของขดท่อ', d.Uc, 730, W2, t],
    ['B31b', 'Overall coefficient of the coil' + b, 'สัมประสิทธิ์รวมของขดท่อ' + bt, 1 / (1 / 1000 + 1 / 2684), 730, W2, t],
    ['B32', 'Cool-down time, Eqs 15.33–15.34 with the book’s 730 W/m²K and 6.42 m²', 'เวลาทำให้เย็น สมการ 15.33–15.34 กับค่า 730 W/m²K และ 6.42 m² ของหนังสือ', d.cool.t / 60, 660, 'min', t],
    ['B33', 'Non-production time', 'เวลาที่ไม่ได้ผลิต', d.non, 17.25, 'h', t],
    ['B34', 'Non-production time with a 48 h sterility hold', 'เวลาที่ไม่ได้ผลิตเมื่อรอตรวจปลอดเชื้อ 48 h', d.non2, 66, 'h', t],
    ['B35', 'Utilisation', 'สัดส่วนเวลาที่ใช้ผลิต', d.util * 100, 75.2, '%', t],
    ['B35b', 'Utilisation' + b, 'สัดส่วนเวลาที่ใช้ผลิต' + bt, 200 / 266 * 100, 75.2, '%', t],
    ['B36', 'Reactor volume needed at that utilisation', 'ปริมาตรถังที่ต้องใช้ที่สัดส่วนเวลานั้น', d.Vnew, 84.6, 'm³', t],
    ['B36b', 'Reactor volume needed' + b, 'ปริมาตรถังที่ต้องใช้' + bt, 47.6 / (0.75 * 0.75), 84.6, 'm³', t],
    ['B37', 'Number of 25 m³ fermenters, one spare included', 'จำนวนถัง 25 m³ รวมถังสำรองหนึ่งถัง', d.nR, 5, '–', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
