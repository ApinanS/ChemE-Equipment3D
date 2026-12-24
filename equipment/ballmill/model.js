// Ball mill for limestone — Towler & Sinnott (2022) Ex 18.5, printed p. 811 (equation 18.33, p. 806; work index of limestone, Table 18.2, p. 740; sieve size of 20 mesh, Table 18.1, p. 738).
// The same Bond law in consistent units, with McCabe, Smith & Harriott (1993) Eqs 29.8–29.10 and Ex 29.1, pp. 963–965, and the three energy laws of Rhodes (2008) pp. 314–317 with Worked Example 12.1, pp. 329–330.
// Speed, charge and the energy bound of the charge: McCabe pp. 979–982 (Eq. 29.18 for the critical speed). Density of steel from Perry's (2008) Table 2-120, p. 2-124.
export const EX = { F: 15, d1: 15, d2: 0.85, Ei: 11.6, ratio: 17.6, Eb: 30.3e3, Em: 33.3, mill: { D: 2.1, L: 3.6, P: 155, cap: [14, 35], d1: 25, d2: [0.147, 0.83], E: 37.2 } };   // t/h, mm, mm, kWh per 2,000 lb; the printed answers; ESONG MBS2130 rod mill of the example
export const MCX = { m: 100, Wi: 12.74, Da: 50.8, Db: 3.175, P: 169.6, hp: 227 };                     // McCabe Ex 29.1: 100 ton/h of limestone, 2 in to 1/8 in, printed answer
export const RHX = { E1: 20, x1: 25, xm: 7, x2: 3.5, CR: 194.4, ER: 47.8, CK: 15.7, EK: 30.9, CB: 112.4, EB: 37.6 };   // Rhodes WE 12.1: 20 kJ/kg from 25 to 7 mm; printed constants and answers for 3.5 mm
export const MC = { D: 3, L: 4.25, ball: [25, 125], fill: 0.5, void: 0.40, speed: [65, 80], kWht: 16, cap: [1, 50], rodkWht: 4 };   // the large ball mill of McCabe p. 980 and the figures of p. 982
export const WI = { TW: 11.6, MC: 12.74 };                                                            // work index of limestone in the two books, kWh per short ton
export const RHO = { steel: 7800, lime: 2660, bulk: 1570 };                                           // Perry's Table 2-120; McCabe Table 29.1 (sp. gr. 2.66); Towler Table 18.2 (bulk, coarse limestone)
export const G = 9.80665, LB = { st: 2000, mt: 2204.62, book: 2200 };                                 // the example converts with 2,200 lb to the metric ton

// ---------- the energy laws ----------
export const bondBook = (Ei, d1m, d2m) => 100 * Ei * (1 / Math.sqrt(d2m) - 1 / Math.sqrt(d1m));        // Eq. 18.33 exactly as printed, with the sizes in metres
export const bondMM = (Wi, d1mm, d2mm) => 0.3162 * Wi * (1 / Math.sqrt(d2mm) - 1 / Math.sqrt(d1mm));   // Eqs 29.9 and 29.10, sizes in mm, result in kWh per short ton
export const rittinger = (C, x1, x2) => C * (1 / x2 - 1 / x1);                                         // Rhodes Eq. 12.4
export const kick = (C, x1, x2) => C * Math.log(x1 / x2);                                              // Eq. 12.7
export const bondR = (C, x1, x2) => C * (1 / Math.sqrt(x2) - 1 / Math.sqrt(x1));                       // Eq. 12.8a
export const dryFactor = 4 / 3;                                                                        // dry grinding, McCabe p. 964; Towler p. 806 puts the wet index at about 75 % of the dry one

// ---------- speed and charge ----------
export const nCrit = (D, dball) => Math.sqrt(G / (D / 2 - dball / 2)) / (2 * Math.PI) * 60;             // Eq. 29.18, rev/min, with R and r the radii of mill and ball
export function charge(D, L, dball, fill) {
  const V = Math.PI / 4 * D * D * L, Vc = fill * V, Vs = Vc * (1 - MC.void), m = Vs * RHO.steel, nb = Vs / (Math.PI / 6 * dball ** 3);
  return { V, Vc, Vs, m, nb, Vvoid: Vc * MC.void };
}
export const liftPower = (m, D, dball, rpm) => m * G * (D - dball) * rpm / 60 / 1000;                   // kW; author's bound from McCabe p. 982: the charge is lifted nearly to the top and falls to the bottom once a revolution

export const COST = { a: 23000, b: 242000, n: 0.4, lo: 0.7, hi: 60 };   // Table 7.2, p. 253: purchased cost of a ball mill in US$, size in t/h, basis January 2010, US Gulf Coast
export const cost = F => COST.a + COST.b * Math.max(0, F) ** COST.n;

export const DEF = { F: EX.F, d1: EX.d1, d2: EX.d2, wi: 'TW', dry: 0, D: MC.D, L: MC.L, ball: 125, fill: 50, speed: 70 };
export function live(p = DEF) {
  const Wi = WI[p.wi] * (p.dry ? dryFactor : 1), E = bondMM(Wi, p.d1, p.d2), Et = E * LB.mt / LB.st, P = Et * p.F;
  const nc = nCrit(p.D, p.ball / 1000), n = nc * p.speed / 100, ch = charge(p.D, p.L, p.ball / 1000, p.fill / 100);
  const Pl = liftPower(ch.m, p.D, p.ball / 1000, n), hold = ch.Vvoid * RHO.bulk / 1000;
  const flags = [];
  if (p.speed >= 100) flags.push('centrifuge'); else if (p.speed < MC.speed[0] || p.speed > MC.speed[1]) flags.push('speed');
  if (p.d2 < 0.1) flags.push('fine');
  if (p.F < MC.cap[0] || p.F > MC.cap[1]) flags.push('cap');
  if (P > Pl) flags.push('small');
  if (p.F < COST.lo || p.F > COST.hi) flags.push('cost');
  return { Wi, E, Et, P, cost: cost(p.F), ratio: p.d1 / p.d2, nc, n, tip: Math.PI * p.D * n / 60, ch, Pl, hold, capLift: Pl / MC.kWht, kWht: P / p.F, book: bondBook(Wi, p.d1 / 1000, p.d2 / 1000), flags };
}

// ---------- book check ----------
const TWR = 'Towler & Sinnott p. 811', MCR = 'McCabe et al. p. 965';
export const EXPLAIN = {
  B2: ['The printed answer follows from Eq. 18.33 as the book writes it, with the sizes in metres. It is reproduced here to show where the figure comes from; the next row shows what the work index actually means.', 'คำตอบที่พิมพ์ไว้ได้จากสมการ 18.33 ตามที่หนังสือเขียน คือแทนขนาดเป็นเมตร แถวนี้ทำซ้ำเพื่อให้เห็นที่มาของตัวเลข ส่วนแถวถัดไปแสดงความหมายจริงของ work index'],
  B3: ['The work index is the work in kWh per short ton needed to go from a very large size to 80 % passing 100 µm, so the sizes belong in micrometres and the coefficient is 10, not 100 with metres. Written that way the same data give 3.03 kWh per short ton, which is 10⁴ times smaller than the printed answer. The method itself is right: with it, McCabe Ex 29.1 comes out on its printed value (rows M1 and M2).', 'work index คือพลังงานหน่วย kWh ต่อ short ton ที่ใช้ลดขนาดจากขนาดใหญ่มากจนผ่านตะแกรง 100 µm ได้ 80 % ขนาดจึงต้องเป็นไมโครเมตร และสัมประสิทธิ์คือ 10 ไม่ใช่ 100 คู่กับเมตร เมื่อเขียนให้ถูกหน่วย ข้อมูลเดิมให้ 3.03 kWh ต่อ short ton ซึ่งเล็กกว่าคำตอบที่พิมพ์ไว้ 10⁴ เท่า วิธีการไม่ผิด เพราะใช้วิธีเดียวกันนี้กับโจทย์ 29.1 ของ McCabe แล้วได้ค่าตามที่พิมพ์ไว้ (แถว M1 และ M2)'],
  B4: ['The conversion itself is sound: a short ton is 2,000 lb and a metric ton 2,200 lb, so the factor is 1.1, and 1.1 × 30.3 × 10³ kWh per short ton is indeed 33.3 MWh per metric ton. The step only carries the unit error of the row above it. Done with the consistent value it reads 1.1 × 3.03 = 3.33 kWh per metric ton, which is 50 kW for the 15 t/h of the example.', 'การแปลงหน่วยขั้นนี้ถูกต้องในตัวเอง short ton เท่ากับ 2,000 lb และตันเท่ากับ 2,200 lb ตัวคูณจึงเป็น 1.1 และ 1.1 × 30.3 × 10³ kWh ต่อ short ton ได้ 33.3 MWh ต่อตันจริง ขั้นนี้เพียงรับความผิดพลาดเรื่องหน่วยจากแถวบนมาเท่านั้น ถ้าคิดด้วยค่าที่หน่วยสอดคล้องกันจะได้ 1.1 × 3.03 = 3.33 kWh ต่อตัน หรือ 50 kW ที่อัตรา 15 t/h ของโจทย์'],
  B5: ['155 kW × 3600 s ÷ 15 t gives 37,200 kJ per metric ton, which is 37.2 MJ or 10.3 kWh per metric ton, not 37.2 MWh. The mill chosen in the example therefore needs about three times the work of the consistent Bond estimate, which is the point of p. 806: what a mill draws is far more than the work of making new surface.', '155 kW × 3600 s ÷ 15 t ได้ 37,200 kJ ต่อตัน คือ 37.2 MJ หรือ 10.3 kWh ต่อตัน ไม่ใช่ 37.2 MWh เครื่องที่โจทย์เลือกจึงใช้งานราวสามเท่าของค่าที่ประมาณด้วย Bond ที่หน่วยถูกต้อง ซึ่งตรงกับที่หน้า 806 บอกไว้ว่ากำลังที่หม้อบดกินนั้นมากกว่างานที่ใช้สร้างผิวใหม่มาก'],
  B1: ['The example divides 15 mm by 0.85 mm and writes 15/0.85, with the feed given as 1.5 cm.', 'โจทย์หาร 15 mm ด้วย 0.85 mm โดยเขียนว่า 15/0.85 ส่วนขนาดป้อนในโจทย์คือ 1.5 cm'],
};
export function testPoints() {
  const t = 0.005, E = EX, R = RHX, M = MCX;
  const Ebook = bondBook(E.Ei, E.d1 / 1000, E.d2 / 1000), Econ = bondMM(E.Ei, E.d1, E.d2);
  const P = [
    ['B1', 'Size reduction ratio, 15 mm to 0.85 mm', 'อัตราส่วนการลดขนาด จาก 15 mm เป็น 0.85 mm', E.d1 / E.d2, E.ratio, '–', t, TWR],
    ['B2', 'Bond’s law as printed, sizes in metres', 'สมการ Bond ตามที่พิมพ์ไว้ ขนาดเป็นเมตร', Ebook, E.Eb, 'kWh/ton', t, TWR],
    ['B3', 'Bond’s law in consistent units, sizes in µm', 'สมการ Bond ที่หน่วยสอดคล้องกัน ขนาดเป็นไมโครเมตร', Econ, E.Eb, 'kWh/short ton', t, TWR],
    ['B4', 'Per metric ton, 1.1 × 30.3', 'คิดต่อตัน 1.1 × 30.3', 1.1 * E.Eb / 1e3, E.Em, 'MWh/t', t, TWR],
    ['B5', 'The rod mill of the example, 155 kW on 15 t/h', 'หม้อบดแท่งของโจทย์ 155 kW ที่ 15 t/h', E.mill.P / E.F / 1e3, E.mill.E, 'MWh/t', t, TWR],
    ['M1', 'Work per short ton, McCabe Ex 29.1', 'งานต่อ short ton โจทย์ 29.1 ของ McCabe', bondMM(M.Wi, M.Da, M.Db), M.P / M.m, 'kWh/ton', t, MCR],
    ['M2', 'Power for 100 ton/h', 'กำลังที่ 100 ton/h', bondMM(M.Wi, M.Da, M.Db) * M.m, M.P, 'kW', t, MCR],
    ['M3', 'The same in horsepower', 'คิดเป็นแรงม้า', M.P / 0.7457, M.hp, 'hp', t, MCR],
    ['R1', 'Rittinger constant from 25 → 7 mm', 'ค่าคงที่ของ Rittinger จาก 25 → 7 mm', R.E1 / (1 / R.xm - 1 / R.x1), R.CR, 'kJ mm/kg', t, 'Rhodes p. 330'],
    ['R2', 'Rittinger, 25 → 3.5 mm', 'Rittinger จาก 25 → 3.5 mm', rittinger(R.CR, R.x1, R.x2), R.ER, 'kJ/kg', t, 'Rhodes p. 330'],
    ['R3', 'Kick constant', 'ค่าคงที่ของ Kick', R.E1 / Math.log(R.x1 / R.xm), R.CK, 'kJ/kg', t, 'Rhodes p. 330'],
    ['R4', 'Kick, 25 → 3.5 mm', 'Kick จาก 25 → 3.5 mm', kick(R.CK, R.x1, R.x2), R.EK, 'kJ/kg', t, 'Rhodes p. 330'],
    ['R5', 'Bond constant', 'ค่าคงที่ของ Bond', R.E1 / (1 / Math.sqrt(R.xm) - 1 / Math.sqrt(R.x1)), R.CB, 'kJ √mm/kg', t, 'Rhodes p. 331'],
    ['R6', 'Bond, 25 → 3.5 mm', 'Bond จาก 25 → 3.5 mm', bondR(R.CB, R.x1, R.x2), R.EB, 'kJ/kg', t, 'Rhodes p. 331'],
  ];
  return P.map(([id, what, whatTh, value, book, unit, tol, ref]) => { const dev = (value - book) / book; return { id, what, whatTh, value, book, unit, tol, dev, ref, pass: Math.abs(dev) <= tol }; });
}
