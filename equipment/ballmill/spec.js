// Ball mill for limestone — Equipment3D item 20 (D8)
// Duty and the work estimate from Towler & Sinnott (2022) Ex 18.5, p. 811; the same Bond law in consistent units with McCabe, Smith & Harriott (1993) Eqs 29.8–29.10 and Ex 29.1, pp. 963–965; the three energy laws from Rhodes (2008) pp. 314–317.
// Mill size, charge, liners, trunnions, the drive and the critical speed from McCabe pp. 979–982 and Fig. 29.9. The circuit around it follows Towler Fig. 18.71 and Rhodes Fig. 12.18. Every other dimension is the author's (visual).
import * as M from './model.js';
import * as G from './geom.js';
import { fieldSteps, fieldNote, faults, quiz, D as L0, TW, MC, RH, CC, PE, OS, EN } from './text.js';
import { mat } from '../../engine/geo.js';
import { makeCharge } from './charge.js';
import { whatIf as WI, proportions, about, CASES, TURN } from './about.js';

const { at, group, YAX, XI, XH, XT, RO, RG, XG, YP, ZP, PHI, CHX, MAN, PLAT, BIN, CLS, CYC, FAN, PAN, BUT } = G;
const T = (th, en) => ({ th, en }), same = s => T(s, s), VIS = T('เชิงภาพทั้งหมด', 'All visual'), au = (r, th, en) => T(r + '; ' + th, r + '; ' + en), byA = T('จัดโดยผู้จัดทำ', 'Arranged by the author');
const DEF = M.DEF, num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), f1 = v => (Math.round(v * 1e6) / 1e6).toFixed(1), f2 = v => (Math.round(v * 1e9) / 1e9).toFixed(2), f3 = v => (Math.round(v * 1e9) / 1e9).toFixed(3);

let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  MAT = {
    shell: m(0x8d9aa8, 0.45, 0.45), liner: m(0x4b5563, 0.35, 0.6), ball: m(0xb9c0c7, 0.6, 0.35), fines: m(0x57504a, 0.02, 0.95), bar: m(0x323b47, 0.3, 0.6), head: m(0x7d8c9b, 0.45, 0.45), bolt: m(0x3f4854, 0.5, 0.45),
    trun: m(0x9aa7b4, 0.5, 0.4), bear: m(0x374151, 0.4, 0.5), gear: m(0xa8b3bd, 0.7, 0.35), pin: m(0x8b949e, 0.7, 0.35), guard: m(0xf59e0b, 0.2, 0.6),
    motor: m(0x2f6f9f, 0.3, 0.5), red: m(0x475569, 0.35, 0.5), inch: m(0x16a34a, 0.3, 0.5), door: m(0x64748b, 0.45, 0.45),
    chute: m(0x94a3b8, 0.4, 0.5), hood: m(0xcbd5e1, 0.3, 0.6), bin: m(0x8a7f70, 0.3, 0.6), belt: m(0x334155, 0.2, 0.7), box: m(0x7c8b99, 0.4, 0.5),
    cls: m(0x5f8ea6, 0.35, 0.45), cyc: m(0x0f766e, 0.35, 0.45), fan: m(0x475569, 0.4, 0.45), prod: m(0x9a7b3c, 0.3, 0.5), ret: m(0x8b5cf6, 0.3, 0.5),
    base: m(0x9ca3af, 0.1, 0.9), plat: m(0x9aa7b4, 0.35, 0.6), pan: m(0x1f2937, 0.35, 0.5), lock: m(0xdc2626, 0.1, 0.6), but: m(0x16a34a, 0.3, 0.5),
    chock: m(0xf59e0b, 0.1, 0.7), handler: m(0xca8a04, 0.3, 0.55), meter: m(0x111827, 0.4, 0.5), rock: m(0x9a8b78, 0.05, 0.95),
    suit: m(0xf97316, 0, 0.75), skin: m(0xd9a77f, 0, 0.7), hat: m(0xfde047, 0, 0.5),
  };
  MAT.dust = new T3.MeshBasicMaterial({ color: 0xd8d2c6, transparent: true, opacity: 0.34, depthWrite: false });
  Object.values(MAT).forEach(q => { q.userData.noHatch = true; });
  ['shell', 'head', 'liner', 'trun', 'door', 'chute', 'box', 'cls', 'cyc', 'bin'].forEach(k => { MAT[k].userData.noHatch = false; });
  return MAT;
}
const LIVE = { step: -1, t: 0, rot: 0, run: 0, lift: 0 };
const hide = o => { o.visible = false; return o; };
const man = (T3, p, ry = 0) => { const m = mats(T3), g = G.manGeo(T3), o = group(T3, at(T3, g.suit, m.suit), at(T3, g.skin, m.skin), at(T3, g.hat, m.hat)); o.position.set(...p); o.rotation.y = ry; return o; };

const parts = [
  { id: 'shell', tag: '1', name: T('เปลือกทรงกระบอก (shell)', 'Cylindrical shell'), explode: [0, 0, 0], spin: true,
    func: T(`เปลือกเหล็กหมุนช้ารอบแกนนอน ข้างในมีลูกบอลประมาณครึ่งหนึ่งของปริมาตร เมื่อเปลือกหมุน ลูกบอลจะถูกพาขึ้นไปเกือบถึงยอดแล้วตกลงมากระแทกหินที่อยู่ข้างล่าง หม้อบดที่วาดกว้าง ${M.MC.D} m และยาว ${M.MC.L} m จึงมีปริมาตร ${f1(L0.ch.V)} m³`, `A steel shell turning slowly about a horizontal axis, filled to about half its volume with grinding medium. The balls are carried nearly to the top and fall on the particles underneath. Here the shell is ${M.MC.D} m across and ${M.MC.L} m long, which is ${f1(L0.ch.V)} m³.`),
    funcRef: same(MC + 'pp. 979–980'), material: T('เหล็กกล้า บุด้วยแผ่นเหล็กคาร์บอนสูง พอร์ซเลน หินซิลิกา หรือยาง', 'Steel, lined with high-carbon steel plate, porcelain, silica rock or rubber'), materialRef: same(MC + 'p. 979; ' + TW + 'p. 810'),
    dimRef: T(`เส้นผ่านศูนย์กลางและความยาวจาก ${MC}p. 980 (หม้อบดลูกบอลขนาดใหญ่ 3 m × 4.25 m) ความหนาแผ่น หน้าแปลน และสลักเป็นเชิงภาพ`, `Diameter and length from ${MC}p. 980 (a large ball mill of 3 m by 4.25 m). Plate thickness, flanges and bolts visual.`),
    build(T3) { return at(T3, G.shellGeo(T3), mats(T3).shell); } },
  { id: 'liner', tag: '2', name: T('แผ่นบุผนัง (liners)', 'Liner plates'), explode: [0, 0, 0], spin: true,
    func: T('แผ่นที่ถอดเปลี่ยนได้ ซึ่งปูทั่วผนังด้านในเพื่อรับการกระแทกและการขัดสีแทนเปลือก หม้อบดลูกบอลมักบุด้วยยางเพื่อกันเปลือกสึก แผ่นที่วาดมี 12 แถวรอบวง แถวละ 6 แผ่น ระหว่างแถวมีแท่งยก (lifter bar) ซึ่งเกี่ยวกองลูกบอลไว้กับผนังไม่ให้ไถล แท่งนี้จึงควรสูงอย่างน้อยเท่ารัศมีลูกบอล', 'Replaceable plates over the whole inside wall, which take the impact and the abrasion instead of the shell. Ball mills are usually lined with rubber to save the casing from wear. The model shows 12 rows around with 6 plates each. The lifter bars between the rows key the charge to the wall so that it does not slip, and should be at least as high as the radius of the balls.'),
    funcRef: same(TW + 'p. 810; ' + MC + 'p. 979; ' + PE + 'p. 21-63'), dimRef: T('เส้นผ่านศูนย์กลางภายใน 3 m จาก ' + MC + 'p. 980 แท่งยกสูง 65 mm ตามเกณฑ์ใน ' + PE + 'p. 21-63 (ลูกบอลใหญ่สุดมีรัศมี 62.5 mm) ส่วนจำนวนแผ่น ความหนา ความกว้างของแท่งยก และสลักเป็นของผู้จัดทำ เพราะไม่มีคู่มือของผู้ผลิต', 'Inside diameter of 3 m from ' + MC + 'p. 980. The lifter bars are 65 mm high after the rule in ' + PE + 'p. 21-63 (the largest ball has a radius of 62.5 mm). Number of plates, thickness, bar width and bolts are the author’s; no maker’s manual was available.'),
    build(T3) { const m = mats(T3), W = G.WORK, nm = (o, n) => { o.name = n; return o; };
      const set = keep => { const g = G.linerGeo(T3, keep); return group(T3, nm(at(T3, g.face, m.liner), 'face'), at(T3, g.back, m.liner), at(T3, G.barGeo(T3, keep), m.bar), nm(at(T3, G.bar3Geo(T3, keep), m.bar), 'bar')); };
      LIVE.lnFull = set(); LIVE.lnOpen = hide(set((i, j) => !G.DOORPL(i, j))); LIVE.lnGap = hide(set((i, j) => !G.DOORPL(i, j) && !(i === W.i && j === W.j))); return group(T3, LIVE.lnFull, LIVE.lnOpen, LIVE.lnGap); } },
  { id: 'plateout', tag: '2a', name: T('แผ่นบุแผ่นที่กำลังเปลี่ยน', 'The plate being changed'), explode: [0, 0, 1.0], noCut: true,
    func: T('แผ่นบุหนึ่งแผ่นที่ถอดออกมาแล้ว ซึ่งแสดงเฉพาะในขั้นตอนเปลี่ยนแผ่นบุ แผ่นแบบนี้หนักเกินกว่าจะยกด้วยมือในที่แคบ จึงต้องใช้เครื่องเปลี่ยนแผ่นบุรับน้ำหนัก และต้องนับสลักที่ถอดออกให้ครบ เพื่อไม่ให้เศษเหล็กตกค้างในหม้อบด', 'One liner plate after it has come out, shown only during the relining job. A plate like this is too heavy to lift by hand in a tight space, so the liner handler carries it, and the bolts that came out are counted so that no steel is left inside.'),
    funcRef: same(TW + 'p. 810; ' + CC + 'p. 339'), dimRef: T('ขนาดแผ่นเป็นของผู้จัดทำ ไม่มีน้ำหนักจากแหล่งใด', 'The size is the author’s; no source gives a weight'),
    build(T3) { const m = mats(T3); const W = G.WORK, q = G.linerGeo(T3, (i, j) => i === W.i && j === W.j), pl = group(T3, at(T3, q.face, m.liner), at(T3, q.back, m.liner)), piv = new T3.Group(); pl.position.set(0, -YAX, 0); piv.position.set(0, YAX, 0); piv.rotation.x = G.ROT.low; piv.add(pl); LIVE.lnOne = hide(group(T3, piv)); return group(T3, LIVE.lnOne); } },
  { id: 'charge', tag: '3', name: T('กองลูกบอล (ball charge)', 'Ball charge'), explode: [0, 0, 0], noCut: true,
    func: T(`ลูกบอลเหล็กขนาด ${M.MC.ball[0]} ถึง ${M.MC.ball[1]} mm กินประมาณครึ่งหนึ่งของปริมาตรหม้อบด เมื่ออยู่นิ่ง กองลูกบอลมีช่องว่างประมาณ ${f2(M.MC.void)} ซึ่งหินที่กำลังบดเข้าไปเติม ที่ค่าตั้งต้นจึงมีเหล็ก ${f1(L0.ch.Vs)} m³ หรือประมาณ ${num(L0.ch.m / 1000)} ตัน เทียบเท่าลูกบอลขนาด 125 mm ประมาณ ${num(Math.round(L0.ch.nb / 100) * 100)} ลูก ลูกใหญ่ทุบหินก้อนใหญ่ ส่วนลูกเล็กบดหินก้อนเล็ก พลังงานจึงเหมาะกับงานแต่ละช่วง`, `Steel balls of ${M.MC.ball[0]} to ${M.MC.ball[1]} mm fill about half the volume of the mill. At rest their void fraction is about ${f2(M.MC.void)}, and the rock being ground goes into those voids. At the default that is ${f1(L0.ch.Vs)} m³ of steel, about ${num(L0.ch.m / 1000)} tonnes, equal to some ${num(Math.round(L0.ch.nb / 100) * 100)} balls of 125 mm. Large balls break the large particles and small balls grind the small ones, so the energy suits each stage.`),
    funcRef: same(MC + 'pp. 980–981'), material: T('เหล็กกล้า ความหนาแน่น 7,800 kg/m³ (ลูกบอลอาจเป็นยาง ไม้ หินเหล็กไฟ พอร์ซเลน หรือเซอร์คอนก็ได้)', 'Steel at 7,800 kg/m³; the medium may also be rubber, wood, flint, porcelain or zircon'), materialRef: same(PE + 'Table 2-120, p. 2-124; ' + MC + 'p. 979'),
    dimRef: T(`ขนาดลูกบอลและระดับกองที่ครึ่งหม้อบดมาจาก ${MC}p. 980 กองลูกบอลวาดเต็มระดับจริง แต่วาดลูกบอลเฉพาะที่ผิวกอง เนื้อในเป็นสีของหินที่เติมช่องว่าง เมื่อหม้อบดหมุน ขอบบนของกองอยู่ที่มุมซึ่งลูกบอลหลุดจากผนังตามสมการ 29.17 (p. 982) ส่วนสัดส่วนของลูกแต่ละขนาด ผิวกองที่เรียบ จำนวนลูกที่ลอย และความเร็วที่กลิ้งลงเป็นของผู้จัดทำ`, `Ball sizes and the half-full level from ${MC}p. 980. The charge is drawn to its real level, but balls are drawn only on its skin; the inside has the colour of the rock that fills the voids. When the mill turns, the upper edge of the heap stands where the balls leave the wall by Eq. 29.17 (p. 982). The mix of sizes, the straight surface, the number of flying balls and the speed at which they roll down are the author’s.`),
    build(T3) { const m = mats(T3); return LIVE.ch = makeCharge(T3, m.ball, m.fines); } },
  { id: 'head', tag: '4', name: T('ฝาหัวท้าย (heads)', 'End heads'), explode: [0, 0, 0], spin: true,
    func: T('ฝาปิดปลายเปลือกทั้งสองข้างและถ่ายน้ำหนักทั้งหมดลงสู่ทรันเนียน โดยมีสลักรอบขอบยึดฝาไว้กับเปลือก ส่วนฝาด้านป้อนยังต้องรับแรงกระแทกจากหินที่ไหลเข้ามาด้วย', 'They close both ends of the shell and carry the whole weight into the trunnions. Bolts around the rim hold each head to the shell, and the feed-end head takes the impact of the incoming rock.'),
    funcRef: au(MC + 'Fig. 29.9, p. 979', 'จำนวนสลักและรูปทรงเป็นของผู้จัดทำ', 'bolt count and shape by the author'), dimRef: VIS,
    build(T3) { const m = mats(T3); return at(T3, G.headGeo(T3), m.head); } },
  { id: 'ftrun', tag: '5', name: T('ทรันเนียนด้านป้อน', 'Feed trunnion'), explode: [-1.1, 0, 0], spin: true,
    func: T('ทรันเนียน (trunnion) คือเพลากลวงที่ปลายหม้อบด หินไหลเข้าผ่านรูกลางของเพลานี้ ส่วนน้ำหนักของหม้อบดถ่ายผ่านผิวนอกลงสู่แบริ่ง ของแข็งจึงเข้าและออกได้โดยไม่ต้องหยุดหมุน', 'The hollow shaft at the feed end. The solid flows into the mill through its bore, while the weight of the whole mill passes through its outer surface into the bearing. So the solid can enter and leave without stopping the rotation.'),
    funcRef: same(MC + 'p. 979'), dimRef: VIS, build(T3) { return at(T3, G.trunGeo(T3, -1), mats(T3).trun); } },
  { id: 'dtrun', tag: '6', name: T('ทรันเนียนด้านออก', 'Discharge trunnion'), explode: [1.1, 0, 0], spin: true,
    func: T('ทรันเนียนที่ปลายอีกด้านหนึ่ง ซึ่งผลิตภัณฑ์ที่บดแล้วไหลออกผ่านรูกลางอย่างต่อเนื่อง ในหม้อบดแบบต่อเนื่อง ของแข็งไหลผ่านเปลือกที่หมุนอยู่ตลอดเวลา โดยเข้าทางปลายหนึ่งและออกอีกปลายหนึ่ง', 'The other end: the ground product leaves continuously through this bore. In a continuous mill the solid flows steadily through the turning shell: in at one trunnion, out at the other.'),
    funcRef: same(MC + 'p. 979'), dimRef: VIS, build(T3) { return at(T3, G.trunGeo(T3, 1), mats(T3).trun); } },
  { id: 'trom', tag: '6a', name: T('ตะแกรงหมุนกันลูกบอลหลุด', 'Trommel screen at the discharge'), explode: [1.7, 0, 0], spin: true, noCut: true,
    func: T('ตะแกรงทรงกระบอกที่หมุนไปกับทรันเนียนด้านออก ผลิตภัณฑ์ลอดตะแกรงลงกล่องรับ ส่วนลูกบอลที่หลุดออกมาจะค้างอยู่บนตะแกรงและถูกเก็บคืน เพราะเราต้องกั้นลูกบอลไว้ไม่ให้ปนไปกับผลิตภัณฑ์', 'A screen around the end of the discharge trunnion. The product passes through it into the box below, while any ball that escapes is held back and collected. The grinding media are retained inside the drum by a screen.'),
    funcRef: au(TW + 'p. 807', 'รูปทรงและตำแหน่งเป็นของผู้จัดทำ', 'shape and position by the author'), dimRef: VIS, build(T3) { return at(T3, G.tromGeo(T3), mats(T3).trun); } },
  { id: 'bear', tag: '7', name: T('แบริ่งทรันเนียนสองตัว', 'Two trunnion bearings'), explode: [0, -0.6, 0], noCut: true,
    func: T('แบริ่งรองรับน้ำหนักของเปลือก ฝา และลูกบอลทั้งหมด แล้วถ่ายลงฐานคอนกรีต พลังงานส่วนหนึ่งที่ป้อนเข้าหม้อบดใช้ไปกับการหมุนเปลือกบนแบริ่งนี้ จึงไม่ได้ช่วยบดหิน', 'They carry the whole weight of shell, heads and ball charge down into the foundation. Part of the energy fed to the mill goes into turning the shell in its bearing supports rather than into grinding.'),
    funcRef: same(MC + 'pp. 979, 982'), dimRef: VIS, build(T3) { const m = mats(T3); return group(T3, at(T3, G.bearGeo(T3, -1), m.bear), at(T3, G.bearGeo(T3, 1), m.bear)); } },
  { id: 'gear', tag: '8', name: T('เฟืองวงแหวน (girth gear)', 'Girth gear'), explode: [0, 0, 0], spin: true, noCut: true,
    func: T(`เฟืองวงแหวนรอบเปลือกรับกำลังจากเฟืองขับ แล้วทำให้เปลือกหมุนช้า ๆ ยิ่งหมุนเร็ว ลูกบอลยิ่งถูกพาขึ้นสูงและหม้อบดยิ่งใช้กำลังมาก ที่ค่าตั้งต้นเปลือกหมุน ${f1(L0.n)} รอบต่อนาที หรือ ${DEF.speed} % ของความเร็ววิกฤต (${f1(L0.nc)} รอบต่อนาที)`, `The gear ring around the shell takes the drive from the pinion and turns the shell slowly. The faster it turns, the higher the balls are carried and the more power the mill draws. At the default the shell turns at ${f1(L0.n)} rev/min, which is ${DEF.speed} % of the critical speed of ${f1(L0.nc)} rev/min.`),
    funcRef: same(MC + 'Fig. 29.9, p. 979; pp. 980–981'), dimRef: T(`จำนวนฟัน ${G.NT} ซี่ และขนาดเป็นของผู้จัดทำ เครื่องจริงต้องมีฝาครอบเฟืองวงแหวนด้วย แต่โมเดลไม่ได้วาดเพื่อให้เห็นฟันเฟือง ความเร็ววิกฤตคำนวณจากสมการ 29.18 ของ ${MC}p. 982`, `The ${G.NT} teeth and the size are the author’s. A real mill has a guard over the girth gear too; it is left out here so that the teeth can be seen. The critical speed is from Eq. 29.18, ${MC}p. 982.`),
    build(T3) { return at(T3, G.gearGeo(T3), mats(T3).gear); } },
  { id: 'pinion', tag: '9', name: T('เฟืองขับและกรงครอบ', 'Pinion and its guard'), explode: [0, -0.9, 0], noCut: true,
    func: T('เฟืองเล็กที่ขบกับเฟืองวงแหวนและหมุนสวนทางกัน อัตราทดระหว่างสองตัวนี้ช่วยลดความเร็วรอบจากมอเตอร์ลงมาเป็นความเร็วของหม้อบด จุดที่ฟันเฟืองขบกันเป็นจุดหนีบ จึงต้องมีกรงครอบ และต้องล็อกพลังงานก่อนเปิดกรง', 'The small gear that meshes with the girth gear and turns the other way. The ratio between the two helps bring the motor speed down to the speed of the mill. Where the teeth meet is a nip point, so it is guarded, and the lockout comes before the guard is opened.'),
    funcRef: au(MC + 'Fig. 29.9, p. 979; ' + TW + 'p. 811', 'เรื่องกรงครอบมาจากคำแนะนำให้มีที่ครอบกันคนเข้าถึงชิ้นส่วนที่หมุน', 'the guard follows the advice that proper machine guarding should keep workers out of the machinery'), dimRef: T(`เฟืองขับมี ${G.NP} ฟัน พิตช์เท่ากับเฟืองวงแหวน จึงหมุนเร็วกว่าเปลือก ${G.NT}/${G.NP} = ${f2(G.NT / G.NP)} เท่า จำนวนฟันและขนาดเป็นของผู้จัดทำ`, `The pinion has ${G.NP} teeth of the same pitch as the girth gear, so it turns ${G.NT}/${G.NP} = ${f2(G.NT / G.NP)} times as fast as the shell. Tooth number and size are the author’s.`),
    build(T3) { const m = mats(T3); LIVE.wheel = at(T3, G.wheelGeo(T3), m.pin); LIVE.wheel.name = 'wheel'; LIVE.wheel.position.set(XG, YP, ZP); return group(T3, at(T3, G.pinGeo(T3), m.pin), LIVE.wheel, at(T3, G.guardGeo(T3), m.guard)); } },
  { id: 'motor', tag: '10', name: T('มอเตอร์และชุดลดรอบ (M1)', 'Motor and reducer (M1)'), explode: [1.4, 0, 0], noCut: true,
    func: T(`มอเตอร์เป็นต้นกำลังของหม้อบด ในโจทย์ Ex 18.5 หม้อบดแบบแท่ง (rod mill) ที่ยกมาเทียบใช้ ${M.EX.mill.P} kW แต่งานที่คำนวณด้วยสมการ Bond ที่หน่วยสอดคล้องกันต้องการเพียง ${f1(L0.P)} kW ที่ ${M.EX.F} ตันต่อชั่วโมง เพราะพลังงานที่ใช้สร้างผิวใหม่มีน้อยกว่า 1 % ของพลังงานที่หม้อบดจริงใช้`, `The prime mover. The rod mill quoted in the example draws ${M.EX.mill.P} kW, while the work from Bond's law in consistent units is only ${f1(L0.P)} kW at ${M.EX.F} tonnes an hour. The energy that creates new surface is generally less than 1 % of the energy consumed in a real mill.`),
    funcRef: same(TW + 'pp. 806, 811'), dimRef: VIS,
    build(T3) { const m = mats(T3), g = G.motorGeo(T3); return group(T3, at(T3, g.body, m.motor), at(T3, g.red, m.red)); } },
  { id: 'inch', tag: '11', name: T('ชุดขับช้า (inching drive)', 'Inching drive'), explode: [1.4, 0.8, 0], noCut: true,
    func: T('ชุดขับช้า (inching drive) คือมอเตอร์เล็กกับชุดทดรอบสูงที่หมุนเปลือกทีละน้อยตอนซ่อม เพื่อพาช่องเปลี่ยนแผ่นบุมายังตำแหน่งทำงาน ชุดนี้เป็นแหล่งพลังงานที่สองของหม้อบด จึงต้องล็อกแยกอีกจุดหนึ่ง', 'A small motor with a high reduction for turning the shell a little at a time during maintenance, to bring the liner door to the working position. It is the mill’s second source of power, so it needs a lock of its own.'),
    funcRef: au(OS + '(d)(3)–(4)', 'ชุดขับช้าและการล็อกสองจุดจัดโดยผู้จัดทำ', 'the inching drive and the two lockout points are the author’s arrangement'), dimRef: VIS,
    build(T3) { return at(T3, G.inchGeo(T3), mats(T3).inch); } },
  { id: 'door', tag: '12', name: T('ช่องเปลี่ยนแผ่นบุ', 'Liner door'), explode: [0, 0.9, 0], spin: true,
    func: T('ช่องที่ผนังเปลือกพร้อมฝาปิดที่ยึดด้วยสลัก คน แผ่นบุ และลูกบอลเข้าออกได้ทางนี้ทางเดียว หม้อบดแบบทำงานเป็นชุดก็ใส่วัสดุผ่านช่องแบบนี้ และเมื่อเปิดฝาแล้ว ภายในหม้อบดคือที่อับอากาศ', 'An opening in the shell with a bolted cover. It is the only way in for people, plates and balls; in a batch machine the charge is loaded through an opening like this. Once it is open, the inside of the mill is a confined space.'),
    funcRef: same(MC + 'p. 979; ' + EN + '(b)'), dimRef: T('ขนาดและตำแหน่งเป็นของผู้จัดทำ ใหญ่พอให้คนเข้าได้', 'Size and position are the author’s, large enough for a person'),
    build(T3) { const m = mats(T3), d = G.doorGeo(T3); LIVE.cov = at(T3, d.cover, m.door); LIVE.dbolt = at(T3, d.bolts, m.bolt); LIVE.aside = hide(at(T3, d.aside, m.door)); return group(T3, at(T3, d.frame, m.door), LIVE.cov, LIVE.dbolt); } },
  { id: 'chute', tag: '13', name: T('รางป้อนเข้าทรันเนียน', 'Feed chute'), explode: [-1.6, 0.4, 0], noCut: true,
    func: T(`รางป้อนนำหินปูนขนาด ${M.EX.d1} mm จากสายพานเข้าไปในรูทรันเนียน รางต้องเอียงพอให้หินไหลเอง และสั้นพอที่จะไม่อุดตัน จุดนี้ยังเหมาะกับการติดเครื่องแยกแม่เหล็กเพื่อดักเศษโลหะ`, `It leads the ${M.EX.d1} mm limestone from the belt into the bore of the trunnion. The chute is steep enough for the rock to run and short enough not to plug. This is where a magnetic separator belongs, to catch tramp metal.`),
    funcRef: same(TW + 'p. 811; ' + CC + 'p. 339'), dimRef: VIS, build(T3) { return at(T3, G.chuteGeo(T3), mats(T3).chute); } },
  { id: 'hood', tag: '14', name: T('ฮูดดูดฝุ่นที่จุดป้อน', 'Dust hood at the feed'), explode: [-1.6, 1.1, 0], noCut: true,
    func: T('ฮูดครอบจุดป้อนและดูดอากาศที่มีฝุ่นไปยังไซโคลน เพราะตำราระบุว่าถ้าหมุนเวียนก๊าซผ่านเครื่องบด ต้องมีระบบทำความสะอาดก๊าซเพื่อไม่ให้ฝุ่นออกสู่ภายนอก', 'It covers the feed point and draws the dusty air to the cyclone. If gas circulation is used, the book requires gas cleaning so that no particulate matter escapes.'),
    funcRef: same(TW + 'p. 810'), dimRef: VIS,
    build(T3) { const m = mats(T3); LIVE.dust = hide(at(T3, G.dustGeo(T3), m.dust)); return group(T3, at(T3, G.hoodGeo(T3), m.hood), LIVE.dust); } },
  { id: 'bin', tag: '15', name: T('ถังเก็บหินป้อน', 'Feed bin'), explode: [-2.2, 0, 0], noCut: true,
    func: T('ถังนี้เก็บหินปูนที่ย่อยหยาบมาแล้ว เพื่อให้สายพานดึงหินออกไปได้สม่ำเสมอ อัตราป้อนที่คงที่สำคัญมาก เพราะผิวโลหะร้อนขึ้นได้ทั้งเมื่อหม้อบดรับภาระมากไปและน้อยไป', 'It holds the coarsely crushed limestone so the belt can draw it off steadily. A steady feed matters, because hot surfaces can develop whether the mill is overloaded or underloaded.'),
    funcRef: same(CC + 'p. 339; ' + TW + 'Fig. 18.71, p. 811'), dimRef: VIS, build(T3) { return at(T3, G.binGeo(T3), mats(T3).bin); } },
  { id: 'belt', tag: '16', name: T('สายพานป้อน', 'Feed belt'), explode: [-2.0, -0.5, 0], noCut: true,
    func: T('สายพานพาหินจากถังขึ้นมายังรางป้อน เราตั้งอัตราป้อนที่สายพานนี้ และเมื่อซ่อมต้องล็อกสายพานพร้อมกับมอเตอร์หม้อบด มิฉะนั้นหินจะไหลลงมาใส่คนที่ทำงานอยู่ข้างใน', 'It carries the rock from the bin up to the feed chute. The feed rate is set here, and it is locked out together with the mill motor; otherwise rock would run down onto the people inside.'),
    funcRef: au(TW + 'Fig. 18.71, p. 811; ' + OS + '(d)(3)', 'การล็อกสายพานพร้อมกันเป็นของผู้จัดทำ', 'locking the belt at the same time is the author’s'), dimRef: VIS,
    build(T3) { return at(T3, G.beltGeo(T3), mats(T3).belt); } },
  { id: 'box', tag: '17', name: T('กล่องรับผลิตภัณฑ์', 'Discharge box'), explode: [1.7, -0.5, 0], noCut: true,
    func: T('กล่องนี้รับผลิตภัณฑ์ที่ลอดตะแกรงออกมา แล้วส่งต่อไปยังเครื่องคัดขนาด ถ้าทางออกอุดตัน ผงจะสะสมในหม้อบดและร้อนขึ้นเรื่อย ๆ จึงต้องเฝ้าดูจุดนี้เสมอ', 'It takes the product that passes the trommel and sends it on to the classifier. If the outlet blocks, powder accumulates in the mill and keeps heating, so this point is always watched.'),
    funcRef: same(CC + 'p. 340'), dimRef: VIS, build(T3) { return at(T3, G.boxGeoD(T3), mats(T3).box); } },
  { id: 'cls', tag: '18', name: T('เครื่องคัดขนาด (classifier)', 'Air classifier'), explode: [2.4, 0, -0.6], noCut: true,
    func: T(`เครื่องคัดขนาดแยกของที่ยังหยาบกลับไปบดใหม่ แล้วส่งของที่ละเอียดพอไปต่อ หม้อบด เครื่องคัดขนาด และสายกลับรวมกันเรียกว่าวงจรบด (mill circuit) วงจรนี้คุมได้ทั้งขนาดเฉลี่ยและการกระจายขนาด ส่วนการบดผ่านครั้งเดียวปรับได้เพียงอัตราป้อน เป้าหมายของโจทย์คือ 20 mesh หรือ ${M.EX.d2} mm`, `It separates what is still coarse from what is fine enough; the coarse returns to the mill and the fines go on. Mill, classifier and recycle together are called a mill circuit. Such a circuit controls both the mean size and the size distribution, where a single pass can only be tuned by the feed rate. The target of the example is 20 mesh, that is ${M.EX.d2} mm.`),
    funcRef: same(TW + 'Fig. 18.71, p. 811; ' + RH + 'pp. 327–329; ' + TW + 'Table 18.1, p. 738'), dimRef: VIS, build(T3) { return at(T3, G.clsGeo(T3), mats(T3).cls); } },
  { id: 'cyc', tag: '19', name: T('ไซโคลนเก็บฝุ่น', 'Dust cyclone'), explode: [2.8, 0, -0.9], noCut: true,
    func: T('ไซโคลนเก็บฝุ่นละเอียดออกจากอากาศที่ผ่านหม้อบดและฮูด ก่อนที่พัดลมจะปล่อยอากาศออกไป จึงเป็นระบบทำความสะอาดก๊าซของวงจรนี้', 'It collects the fine dust from the air drawn through the mill and the hood before the fan lets the air out. It is the gas-cleaning system of this circuit.'),
    funcRef: same(TW + 'p. 810; ' + RH + 'Fig. 12.18, p. 329'), dimRef: VIS, build(T3) { return at(T3, G.cycGeo(T3), mats(T3).cyc); } },
  { id: 'fan', tag: '20', name: T('พัดลมดูดอากาศ (M2)', 'Exhaust fan (M2)'), explode: [3.0, 0.4, 0], noCut: true,
    func: T('พัดลมดูดอากาศผ่านฮูด หม้อบด และไซโคลน ฝุ่นจึงไม่ฟุ้งออกมาที่จุดป้อน และความร้อนจากการบดส่วนหนึ่งก็ออกไปกับอากาศ เมื่อเริ่มงานซ่อม พัดลมยังเดินต่อเพื่อไล่ฝุ่นก่อน แล้วจึงถูกล็อกพร้อมเครื่องอื่น', 'It draws air through the hood, the mill and the cyclone, so that dust does not escape at the feed point, and it carries away some of the heat of grinding. It is locked out for the job, but kept running first to clear the dust.'),
    funcRef: au(TW + 'pp. 810–811', 'ลำดับการหยุดเป็นของผู้จัดทำ', 'the order of stopping is the author’s'), dimRef: VIS, build(T3) { return at(T3, G.fanGeo(T3), mats(T3).fan); } },
  { id: 'prod', tag: '21', name: T('ถังผลิตภัณฑ์', 'Product bin'), explode: [3.2, -0.4, 0], noCut: true,
    func: T(`ถังนี้รับผลิตภัณฑ์ที่ได้ขนาดแล้วจากก้นไซโคลนผ่านสกรูลำเลียง และส่งต่อให้กระบวนการผลิตก๊าซจากถ่านหิน ซึ่งใช้หินปูน ${M.EX.F} ตันต่อชั่วโมงเพื่อจับกำมะถันออกจากก๊าซ`, `It receives the finished product from the bottom of the cyclone through a screw conveyor, for the coal gasification process, which uses ${M.EX.F} tonnes an hour of limestone to capture sulfur from the coal gas.`),
    funcRef: au(TW + 'p. 811', 'สกรูลำเลียงเป็นของผู้จัดทำ', 'the screw conveyor is the author’s'), dimRef: VIS, build(T3) { return at(T3, G.prodGeo(T3), mats(T3).prod); } },
  { id: 'ret', tag: '22', name: T('สายกลับของหยาบ', 'Oversize return'), explode: [0, 1.4, 0], noCut: true,
    func: T('สายนี้พาของที่ยังหยาบจากก้นเครื่องคัดขนาดขึ้นเครื่องลำเลียงแนวตั้ง แล้วกลับมายังรางป้อน ปริมาณที่หมุนเวียนมากขึ้นช่วยเพิ่มกำลังผลิตและลดผงละเอียดที่ไม่ต้องการ แต่หินใหม่กับของที่กลับมารวมกันต้องไม่เกินที่หม้อบดรับได้ มิฉะนั้นหินจะสะสมในหม้อบด ก่อนเข้าไปทำงานในหม้อบด ต้องเดินสายนี้จนว่างแล้วล็อกด้วย', 'It takes the coarse material from the bottom of the classifier up an elevator and back to the feed chute. A higher circulating load raises the output and cuts unwanted fines, but the new feed and the return together must not exceed what the mill can pass, or rock builds up inside. Before anyone enters the mill, this line too is run empty and locked out.'),
    funcRef: au(RH + 'pp. 328–329; ' + TW + 'p. 810; ' + PE + 'pp. 21-64 to 21-65', 'เครื่องลำเลียงและแนวท่อเป็นของผู้จัดทำ', 'the elevator and the route are the author’s'), dimRef: VIS, build(T3) { return at(T3, G.retGeo(T3), mats(T3).ret); } },
  { id: 'base', tag: '23', name: T('ฐานคอนกรีต', 'Foundation'), explode: [0, -1.2, 0], noCut: true,
    func: T('ฐานใต้แบริ่งและชุดขับรับทั้งน้ำหนักและแรงสั่นจากลูกบอลที่ตกกระแทกตลอดเวลา ถ้าการสั่นเปลี่ยนไปจากเดิม แสดงว่ามีบางอย่างผิดปกติ', 'The foundation under the bearings and the drive. It carries both the weight and the shock of balls falling all the time. A change in the vibration is a sign that something is wrong.'),
    funcRef: au(CC + 'p. 340', 'การเฝ้าดูการสั่นมาจากคำแนะนำให้ติดระบบเฝ้าดูการสั่นกับเครื่องบด', 'vibration monitoring follows the advice to fit it on size-reduction equipment'), dimRef: VIS,
    build(T3) { return at(T3, G.baseGeo(T3), mats(T3).base); } },
  { id: 'plat', tag: '24', name: T('ชานทำงานและบันได', 'Working platform and stair'), explode: [0, 0, 1.4], noCut: true,
    func: T('ชานหน้าช่องเปลี่ยนแผ่นบุใช้วางเครื่องมือและยืนทำงานที่ระดับช่อง ด้านนอกมีราวกันตก ส่วนด้านที่ติดหม้อบดเปิดไว้เพื่อส่งแผ่นบุเข้าออก', 'A platform in front of the liner door for tools and for standing at the level of the opening. The handrail is on the outside; the side towards the mill is left open so plates can be passed in and out.'),
    funcRef: byA, dimRef: VIS, build(T3) { return at(T3, G.platGeo(T3), mats(T3).plat); } },
  { id: 'panel', tag: '25', name: T('สวิตช์ตัดตอนที่ตัวเครื่อง', 'Local isolator'), explode: [0.9, 0, 0.9], noCut: true,
    func: T('สวิตช์นี้ตัดไฟของมอเตอร์หม้อบด และเป็นที่คล้องกุญแจกับป้ายเมื่อซ่อม ข้อกำหนดระบุว่าทุกคนที่เกี่ยวข้องต้องอ่านป้ายออกและเข้าใจได้ และผู้ที่ใส่กุญแจต้องเป็นผู้ถอดเอง', 'Where the power to the mill motor is broken, and where the lock and the tag go during the job. The rule says tags must be legible and understandable by all authorized employees, and that the person who applied the lock is the one who removes it.'),
    funcRef: same(OS + '(c)(5)(ii)(C), (e)(3), (f)(1)'), dimRef: VIS,
    build(T3) { const m = mats(T3), p = G.panelGeo(T3); LIVE.lev = at(T3, p.lever, m.lock); return group(T3, at(T3, p.body, m.pan), LIVE.lev); } },
  { id: 'lock', tag: '26', name: T('กุญแจและป้ายของช่าง', 'Personal lock and tag'), explode: [0.9, 0.5, 0.9], noCut: true,
    func: T('แต่ละคนคล้องกุญแจของตัวเองที่สวิตช์ตัดตอน หนึ่งคนต่อหนึ่งกุญแจ และเจ้าของเท่านั้นที่ถอดได้ ส่วนป้ายบอกว่าใครกำลังทำงานอยู่ ก่อนปลดกุญแจ ต้องตรวจว่าเครื่องมือออกมาครบและทุกคนอยู่ในที่ปลอดภัย', 'Each person’s own lock hangs on the isolator: one person, one lock, and only its owner takes it off. The tag says who is working. Before the locks come off, the tools must be out and everyone must be in the clear.'),
    funcRef: same(OS + '(e)(1)–(3), (f)(1)'), dimRef: VIS, build(T3) { return at(T3, G.lockGeo(T3), mats(T3).lock); } },
  { id: 'button', tag: '27', name: T('ปุ่มเดินเครื่องที่หน้างาน', 'Local start button'), explode: [0, 0, 1.2], noCut: true,
    func: T('ปุ่มนี้ใช้พิสูจน์ว่าหม้อบดหมุนไม่ได้จริงหลังล็อกแล้ว เมื่อกดต้องไม่มีอะไรเคลื่อนไหว จากนั้นคืนปุ่มกลับตำแหน่งหยุด ข้อกำหนดเรียกขั้นนี้ว่าการพิสูจน์การแยกพลังงาน', 'It is used to prove that the mill really cannot turn once it is locked out: press it, nothing moves, then return it to off. This is the verification step the rule requires.'),
    funcRef: same(OS + '(d)(6)'), dimRef: VIS, build(T3) { return at(T3, G.butGeo(T3), mats(T3).but); } },
  { id: 'chock', tag: '28', name: T('ลิ่มหนุนเปลือก', 'Shell chocks'), explode: [0, -0.5, 0.8], noCut: true,
    func: T('ลิ่มหนุนเปลือกไว้ทั้งสองข้างเพื่อกันกลิ้ง ถ้าถ่ายลูกบอลออกไม่เท่ากัน น้ำหนักจะเสียสมดุลและเปลือกหมุนเองได้แม้ตัดไฟแล้ว น้ำหนักที่ไม่สมดุลนี้เป็นพลังงานสะสม ซึ่งข้อกำหนดให้ปล่อยหรือยึดไว้ก่อนเริ่มงาน', 'Wedges set on both sides to keep the shell from rolling. Once the balls come out unevenly the weight is out of balance and the shell can turn by itself even with the power off. This is the stored energy the rule asks to be relieved or restrained.'),
    funcRef: au(OS + '(d)(5)', 'ลิ่มหนุนเป็นของผู้จัดทำ', 'the chocks are the author’s'), dimRef: VIS, build(T3) { return at(T3, G.chockGeo(T3), mats(T3).chock); } },
  { id: 'ballbin', tag: '29', name: T('ถังรับลูกบอล', 'Ball bin'), explode: [0, -0.5, 1.8], noCut: true,
    func: T(`ถังใต้ช่องรับลูกบอลที่ถ่ายออกมา ลูกบอลทั้งหมดหนักประมาณ ${num(L0.ch.m / 1000)} ตัน จึงต้องถ่ายออกทีละชุดตามที่ถังรับได้ ลูกที่สึกจนเล็กคัดทิ้ง ส่วนที่เหลือใส่กลับพร้อมลูกใหม่ที่เติมทดแทน`, `The bin under the opening that takes the balls as they are drawn out. A full charge weighs about ${num(L0.ch.m / 1000)} tonnes, so it comes out in batches into a bin that can take them. Balls worn small are sorted out, the rest go back with new ones to make up the loss.`),
    funcRef: same(TW + 'p. 810'), dimRef: VIS,
    build(T3) { const m = mats(T3); LIVE.bb = at(T3, G.ballBinGeo(T3), m.bin); LIVE.bbBalls = hide(group(T3, at(T3, G.pileGeo(T3), m.ball), ...[M.MC.ball[1], M.MC.ball[0]].map((d, k) => { const o = at(T3, G.sampleGeo(T3, d / 1000, k), m.ball); o.name = k ? 'small' : 'large'; return o; }))); return group(T3, LIVE.bb, LIVE.bbBalls); } },
  { id: 'handler', tag: '30', name: T('เครื่องเปลี่ยนแผ่นบุ', 'Liner handler'), explode: [0, 0, 2.6], noCut: true,
    func: T('เครื่องยกที่มีแขนจับแผ่นบุและรับน้ำหนักแผ่นแทนคน ทั้งตอนถอดแผ่นเก่าและตอนยกแผ่นใหม่เข้าที่ จึงไม่มีใครต้องยกของหนักเหนือศีรษะในที่แคบ', 'A machine with an arm that grips a liner plate and carries its weight instead of a person, both when a plate comes out and when a new one goes in, so that nobody lifts a heavy plate overhead in a tight space.'),
    funcRef: byA, dimRef: VIS, build(T3) { return at(T3, G.handlerGeo(T3), mats(T3).handler); } },
  { id: 'meter', tag: '31', name: T('เครื่องวัดอากาศ', 'Gas test meter'), explode: [0, 0.6, 1.6], noCut: true,
    func: T('เครื่องนี้ใช้วัดอากาศในหม้อบดก่อนคนเข้า โดยวัดจากนอกช่องตามลำดับ คือออกซิเจน ก๊าซไวไฟ แล้วจึงสารพิษ เกณฑ์คือออกซิเจน 19.5–23.5 % ก๊าซไวไฟต่ำกว่า 10 % ของขีดล่างที่ติดไฟได้ และฝุ่นที่ติดไฟได้ต้องไม่หนาจนบังสายตาที่ระยะ 1.52 m', 'For testing the air inside before entry, from outside the opening and in order: oxygen, then flammable gas, then toxics. The limits are oxygen 19.5 to 23.5 %, flammable gas below 10 % of the lower flammable limit, and combustible dust that does not obscure vision at 1.52 m.'),
    funcRef: same(EN + '(b), (d)(5)'), dimRef: VIS, build(T3) { return at(T3, G.meterGeo(T3), mats(T3).meter); } },
  { id: 'crew', tag: '', name: T('ช่างและผู้เฝ้าช่อง', 'A fitter and the attendant'), explode: [0, 0, 2.2], noCut: true, noShadow: true,
    func: T('งานจริงใช้ช่างมากกว่าหนึ่งคน แต่โมเดลวาดไว้สองคน คือช่างที่เข้าไปทำงานข้างใน (เห็นในขั้น 8 ถึง 10 ของการถอดประกอบ) กับผู้เฝ้าที่อยู่นอกช่องตลอดเวลาที่มีคนอยู่ข้างใน ผู้เฝ้าไม่เข้าไปช่วยเอง แต่เรียกทีมช่วยเหลือตามแผน', 'A real job uses more than one fitter; two figures are drawn here, the fitter who works inside (seen in steps 8 to 10 of the field job) and the attendant who stays outside the opening for the whole time anyone is inside. The attendant does not go in to help, but calls the rescue team as the plan says.'),
    funcRef: same(EN + '(d)(6), (i)'), dimRef: VIS,
    build(T3) { LIVE.mA = man(T3, [MAN.x - 0.7, PLAT.y + 0.06, PLAT.z - 0.1], 0.2); LIVE.mB = hide(man(T3, [MAN.x + 0.9, YAX - G.RL + 0.0, 0.1], -0.5)); return group(T3, LIVE.mA, LIVE.mB); } },
];

// ---------- flow paths ----------
function flowPaths() {
  const rock = 0x9a7b3c, air = 0xf59e0b, ret = 0x8b5cf6;
  const feed = [[BIN.x, BIN.y - 2.6, 0], [-XT - 1.0, YAX + 1.0, 0], [-XT - 0.5, YAX + 0.55, 0], [-XT - 0.1, YAX, 0], [-XI, YAX - 0.5, 0]];
  const thru = [[-XI, YAX - 0.9, 0], [0, YAX - 1.1, 0], [XI, YAX - 0.9, 0], [XT + 0.4, YAX - 0.2, 0], [G.DD.x, YAX - 1.0, 0]], c = CLS, y = CYC, h = G.HD, r = G.RT_;
  const out = [[G.DD.x, YAX - 1.0, 0], [G.DD.x, G.DD.y, -0.8], [G.DD.x, G.DD.y, c.z], [c.x - 0.4, G.DD.y, c.z], [c.x, c.y1 - 0.9, c.z]];
  const fines = [[c.x, y.y - 0.35, c.z], [y.x - y.r, y.y - 0.35, y.z], [y.x, y.y - 1.2, y.z], [y.x, 2.05, y.z], [y.x, 2.05, y.z + 2.0], [y.x, 1.2, y.z + 2.0]];
  const back = [[c.x, c.y0 + 0.9, c.z], [c.x, r.y0, c.z], [c.x, r.y0, r.z], [c.x, r.y1, r.z], [r.xe, r.y1, r.z], [r.xe, r.y1, -0.1], [r.xe, YAX + 0.5, -0.1]];
  const vent = [[h.x, YAX + 0.9, 0], [h.x, h.y, -0.65], [h.x, h.y, h.z], [y.x, h.y, h.z], [y.x, h.y1, h.z], [y.x, h.y1, y.z], [y.x, 5.8, y.z], [y.x, 5.8, 0], [FAN.x, 3.0, 0]];
  const seg = q => q.flatMap((a, i) => { if (!i) return [a]; const b = q[i - 1], n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.25)); return Array.from({ length: n }, (_, k) => a.map((v, j) => b[j] + (v - b[j]) * (k + 1) / n)); });   // straight runs, so that the particles stay inside the ducts
  return [{ color: rock, n: 46, pts: feed }, { color: rock, n: 40, pts: thru }, { color: rock, n: 34, pts: seg(out) }, { color: rock, n: 34, pts: seg(fines) }, { color: ret, n: 40, pts: seg(back) }, { color: air, n: 40, pts: seg(vent) }];
}

// ---------- performance panel ----------
const P = { ...DEF, tab: 'live' };
const fmt = v => Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : +v.toPrecision(4) + '';
const FIX = T('คงที่', 'fixed'), AUR = T('ช่วงเป็นของผู้จัดทำ', 'range by the author'), src = s => T(s + ' ' + AUR.th, s + '; ' + AUR.en), INPUTS = [
  { sym: T('อัตราป้อน', 'Feed rate'), unit: 't/h', def: '15', range: '1–50', src: T(TW + 'p. 811 ให้ 15 t/h ช่วงมาจากกำลังผลิตของหม้อบดลูกบอล 1 ถึง 50 ton/h ตาม ' + MC + 'p. 982 ซึ่ง ton ในบทนั้นคือ short ton 2,000 lb จึงใช้เป็นช่วงอย่างหยาบ', TW + 'p. 811 gives 15 t/h; the range comes from the ball-mill capacity of 1 to 50 ton/h in ' + MC + 'p. 982, where a ton is the short ton of 2,000 lb, so it is used here as a rough range') },
  { sym: T('ขนาดป้อน', 'Feed size'), unit: 'mm', def: '15', range: '5–50', src: src(TW + 'p. 811 (1.5 cm)') },
  { sym: T('ขนาดผลิตภัณฑ์', 'Product size'), unit: 'mm', def: '0.85', range: '0.05–5', src: T('20 mesh = 0.85 mm จาก ' + TW + 'Table 18.1, p. 738 ' + AUR.th, '20 mesh = 0.85 mm from ' + TW + 'Table 18.1, p. 738; ' + AUR.en) },
  { sym: T('ดัชนีงานของหินปูน', 'Work index of limestone'), unit: 'kWh/short ton', def: '11.6', range: '11.6 · 12.74', src: T('11.6 จาก ' + TW + 'Table 18.2, p. 740 และ 12.74 จาก ' + MC + 'Table 29.1, p. 964 สองเล่มให้ไม่เท่ากัน', '11.6 from ' + TW + 'Table 18.2, p. 740 and 12.74 from ' + MC + 'Table 29.1, p. 964; the two books differ') },
  { sym: T('บดแห้งหรือบดเปียก', 'Dry or wet grinding'), unit: '–', def: T('ตามตาราง', 'as tabulated'), range: T('× 1 หรือ × 4/3', '× 1 or × 4/3'), src: T('ตาราง 29.1 ของ ' + MC + 'p. 964 มีหัวตารางว่าเป็นค่าสำหรับการบดแห้งแบบหยาบหรือการบดเปียก และเชิงอรรถให้คูณ 4/3 เมื่อบดแห้ง ส่วนตาราง 18.2 ของ ' + TW + 'p. 740 ไม่ได้บอกว่าเป็นค่าของแบบใด และหน้า 806 ของเล่มเดียวกันบอกว่าดัชนีของการบดเปียกราว 75 % ของการบดแห้ง ซึ่งชี้ไปทางตรงข้าม การนำตัวคูณ 4/3 ไปใช้กับดัชนี 11.6 ของ Towler จึงเป็นการเลือกของผู้จัดทำ', 'Table 29.1 of ' + MC + 'p. 964 is headed as values for dry crushing or wet grinding, with the footnote that dry grinding takes 4/3 of them. Table 18.2 of ' + TW + 'p. 740 states no basis, and p. 806 of the same book puts the wet index at about 75 % of the dry one, which points the other way. Applying the 4/3 factor to Towler’s 11.6 is therefore the author’s choice') },
  { sym: T('เส้นผ่านศูนย์กลางหม้อบด', 'Mill diameter'), unit: 'm', def: '3.0', range: '1.5–4.0', src: src(MC + 'p. 980') },
  { sym: T('ความยาวหม้อบด', 'Mill length'), unit: 'm', def: '4.25', range: '2–7', src: src(MC + 'p. 980') },
  { sym: T('ขนาดลูกบอล', 'Ball diameter'), unit: 'mm', def: '125', range: '25–125', src: same(MC + 'p. 980') },
  { sym: T('สัดส่วนปริมาตรที่ลูกบอลกิน', 'Share of the volume filled with balls'), unit: '%', def: '50', range: '30–60', src: T('ประมาณครึ่งหนึ่งของปริมาตร จาก ' + MC + 'p. 980 ' + AUR.th, 'About one half, ' + MC + 'p. 980; ' + AUR.en) },
  { sym: T('ความเร็วเทียบความเร็ววิกฤต', 'Speed as a share of the critical speed'), unit: '%', def: '70', range: '40–110', src: T('ช่วงใช้งาน 65–80 % จาก ' + MC + 'p. 982 ช่วงของแถบเลื่อนกว้างกว่าเพื่อให้เห็นการเหวี่ยงติดผนัง', 'The working band of 65 to 80 % is from ' + MC + 'p. 982; the slider goes wider so that centrifuging can be seen') },
  { sym: T('ช่องว่างในกองลูกบอล', 'Void fraction in the mass of balls'), unit: '–', def: '0.40', range: FIX, src: same(MC + 'p. 980') },
  { sym: T('ความหนาแน่นของเหล็ก', 'Density of steel'), unit: 'kg/m³', def: '7,800', range: FIX, src: same(PE + 'Table 2-120, p. 2-124') },
  { sym: T('ความหนาแน่นรวมของหินปูนหยาบ', 'Bulk density of coarse limestone'), unit: 'kg/m³', def: '1,570', range: FIX, src: same(TW + 'Table 18.2, p. 740') },
  { sym: T('พลังงานต่อตันของหม้อบดลูกบอลทั่วไป', 'Energy per tonne of a typical ball mill'), unit: 'kWh/t', def: '16', range: FIX, src: T(MC + 'p. 982 (rod mill ประมาณ 4 kWh/t)', MC + 'p. 982 (a rod mill about 4 kWh/t)') },
  { sym: T('สมการราคา: 23,000 + 242,000 S^0.4', 'Cost equation: 23,000 + 242,000 S^0.4'), unit: 'US$', def: T('S คืออัตราป้อนเป็น t/h', 'S is the feed in t/h'), range: '0.7–60 t/h', src: T(TW + 'Table 7.2, p. 253 ฐานมกราคม 2010 (US Gulf Coast) ราคาเครื่องเหล็กกล้าคาร์บอน ไม่รวมติดตั้ง', TW + 'Table 7.2, p. 253; basis January 2010 (US Gulf Coast), purchased equipment in carbon steel, without installation') },
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span')); return i;
}
function row(panel, items) { const d = document.createElement('div'); d.className = 'eq-tabs'; items.forEach(([t, on, f]) => { const b = document.createElement('button'); b.className = 'eq-tab' + (on ? ' on' : ''); b.textContent = t; b.onclick = f; d.appendChild(b); }); panel.appendChild(d); }
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'งานบด ความเร็ว และกองลูกบอล (คำนวณสด)' : 'Grinding work, speed and ball charge (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function liveTab(panel, api) {
  const th = api.lang === 'th'; if (api.S.explodeTarget) api.ui.setExplode(0);
  const set = v => () => { Object.assign(P, v); api.rerenderPanel(); };
  row(panel, [[th ? 'ตามโจทย์' : 'The example', {}], [th ? 'rod mill ของโจทย์ 2.1 × 3.6 m' : 'The rod mill of the example, 2.1 × 3.6 m', { D: M.EX.mill.D, L: M.EX.mill.L, ball: 100 }],
    [th ? 'ละเอียด 0.15 mm' : 'Fine, 0.15 mm', { d2: 0.15 }], [th ? 'เร็วถึงวิกฤต' : 'At the critical speed', { speed: 100 }], [th ? 'ลูกบอลเล็ก 25 mm' : 'Small balls, 25 mm', { ball: 25 }]].map(([t, v]) => [t, false, set({ ...DEF, ...v })]));
  row(panel, [[th ? 'ดัชนี 11.6 (Towler)' : 'Index 11.6 (Towler)', P.wi === 'TW', set({ wi: 'TW' })], [th ? 'ดัชนี 12.74 (McCabe)' : 'Index 12.74 (McCabe)', P.wi === 'MC', set({ wi: 'MC' })]]);
  row(panel, [[th ? 'ตามตาราง' : 'As tabulated', !P.dry, set({ dry: 0 })], [th ? 'บดแห้ง × 4/3' : 'Dry grinding × 4/3', !!P.dry, set({ dry: 1 })]]);
  const c = document.createElement('div'), c2 = document.createElement('div'), out = document.createElement('div'), out2 = document.createElement('div'), cv = document.createElement('canvas'), cv2 = document.createElement('canvas');
  c.className = c2.className = 'eq-ctl'; cv.className = cv2.className = 'eq-chart';
  const add = (box_, a, b, k, lo, hi, s, f) => ctl(box_, th ? a : b, P[k], lo, hi, s, f, v => { P[k] = v; upd(); });
  panel.append(c, out, cv);
  panel.insertAdjacentHTML('beforeend', `<h3>${th ? 'ส่วนที่สอง: ความเร็ว กองลูกบอล และกำลัง' : 'Second part: speed, charge and power'}</h3>`);
  panel.append(c2, out2, cv2);
  add(c, 'อัตราป้อน', 'Feed rate', 'F', 1, 50, 0.5, v => f1(v) + ' t/h');
  add(c, 'ขนาดป้อน', 'Feed size', 'd1', 5, 50, 0.5, v => f1(v) + ' mm');
  add(c, 'ขนาดผลิตภัณฑ์', 'Product size', 'd2', 0.05, 5, 0.05, v => f2(v) + ' mm');
  add(c2, 'เส้นผ่านศูนย์กลางหม้อบด', 'Mill diameter', 'D', 1.5, 4, 0.05, v => f2(v) + ' m');
  add(c2, 'ความยาวหม้อบด', 'Mill length', 'L', 2, 7, 0.05, v => f2(v) + ' m');
  add(c2, 'ขนาดลูกบอล', 'Ball diameter', 'ball', 25, 125, 5, v => v + ' mm');
  add(c2, 'ลูกบอลกินปริมาตร', 'Volume filled with balls', 'fill', 30, 60, 1, v => v + ' %');
  add(c2, 'ความเร็วเทียบค่าวิกฤต', 'Speed, share of critical', 'speed', 40, 110, 1, v => v + ' %');
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `ส่วนบนคือสมการของ Bond ที่หน่วยสอดคล้องกัน คือ 0.3162 W_i (1/√d₂ − 1/√d₁) โดยขนาดเป็นมิลลิเมตรและผลเป็น kWh ต่อ short ton ตาม McCabe et al. (1993) สมการ 29.9 และ 29.10 หน้า 964 วิธีนี้ให้คำตอบของโจทย์ 29.1 ตรงตามที่พิมพ์ไว้ ส่วนคำตอบที่พิมพ์ไว้ใน Ex 18.5 ของ Towler & Sinnott ใหญ่เกินไป 10⁴ เท่าเพราะใช้หน่วยของขนาดผิด (ดูรายละเอียดในแท็บตรวจกับตำรา) ส่วนล่างเป็นความเร็ววิกฤตจากสมการ 29.18 หน้า 982 กับมวลลูกบอลที่คำนวณจากปริมาตรหม้อบด สัดส่วนที่ลูกบอลกิน ช่องว่าง 0.40 และความหนาแน่นเหล็ก 7,800 kg/m³ กำลังยกลูกบอลเป็นขอบบนที่ผู้จัดทำคำนวณ เพราะหน้า 982 ระบุว่าพลังงานสูงสุดที่ส่งให้ของแข็งหาได้จากมวลของลูกบอล ความเร็วรอบ และระยะตกสูงสุด ค่านี้จึงไม่ใช่สมการของผู้ผลิต สิ่งที่ไม่ได้คำนวณคือ การกระจายขนาดผลิตภัณฑ์ การสึก ความร้อน และกำลังที่สูญไปกับแบริ่ง`
    : `The upper part is Bond's law in consistent units, 0.3162 W_i (1/√d₂ − 1/√d₁) with the sizes in millimetres and the result in kWh per short ton, after McCabe et al. (1993), Eqs 29.9 and 29.10, p. 964. With it, their own Ex 29.1 comes out on its printed answer, while the printed answer of Towler & Sinnott Ex 18.5 is 10⁴ too large because of the units of the sizes; the Book check explains this. The lower part uses the critical speed of Eq. 29.18, p. 982, and a charge mass from the mill volume, the share filled, the void fraction of 0.40 and steel at 7,800 kg/m³. The lifting power is an upper bound the author computed from the sentence on p. 982 that the maximum energy delivered to the solid follows, in the book’s words, from the mass of the medium, how fast the mill turns and how far the balls fall; it is no maker's equation. Not calculated: the product size distribution, wear, heating and the power lost in the bearings.`}</div>`);
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, fl = h.flags;
    out.innerHTML = `<table class="eq-kv eq-nw">
      <tr><td><b>${th ? 'งานต่อตัน' : 'Work per tonne'}</b></td><td><b>${f2(h.Et)} kWh/t</b></td></tr>
      <tr><td><b>${th ? 'กำลังที่ต้องใช้' : 'Power needed'}</b></td><td><b>${f1(h.P)} kW</b></td></tr>
      <tr><td>${th ? 'อัตราส่วนการลดขนาด' : 'Size reduction ratio'}</td><td>${f1(h.ratio)}</td></tr>
      <tr><td>${th ? 'ดัชนีงานที่ใช้' : 'Work index used'}</td><td>${f2(h.Wi)} kWh/short ton</td></tr>
      <tr><td>${th ? 'งานต่อ short ton' : 'Work per short ton'}</td><td>${f2(h.E)} kWh</td></tr>
      <tr><td>${th ? 'ถ้าคิดแบบที่หนังสือพิมพ์ไว้' : 'As the book writes it'}</td><td>${num(h.book)} “kWh/ton”</td></tr></table>`;
    out2.innerHTML = `<table class="eq-kv eq-nw">
      <tr><td><b>${th ? 'ความเร็ววิกฤต' : 'Critical speed'}</b></td><td><b>${f1(h.nc)} ${th ? 'รอบต่อนาที' : 'rev/min'}</b></td></tr>
      <tr><td><b>${th ? 'ความเร็วที่ตั้งไว้' : 'Speed set'}</b></td><td><b>${f1(h.n)} ${th ? 'รอบต่อนาที' : 'rev/min'} (${P.speed} %)</b></td></tr>
      <tr><td>${th ? 'ความเร็วขอบเปลือก' : 'Peripheral speed'}</td><td>${f2(h.tip)} m/s</td></tr>
      <tr><td>${th ? 'ปริมาตรหม้อบด' : 'Volume of the mill'}</td><td>${f1(h.ch.V)} m³</td></tr>
      <tr><td>${th ? 'ปริมาตรกองลูกบอล · เนื้อเหล็ก' : 'Volume of the charge · of the steel'}</td><td>${f1(h.ch.Vc)} · ${f1(h.ch.Vs)} m³</td></tr>
      <tr><td>${th ? 'มวลลูกบอล · จำนวนลูก' : 'Mass of balls · number'}</td><td>${num(h.ch.m / 1000, 1)} t · ${num(Math.round(h.ch.nb / 10) * 10)}</td></tr>
      <tr><td>${th ? 'หินที่เต็มช่องว่างได้' : 'Solid that fills the voids'}</td><td>${f1(h.hold)} t</td></tr>
      <tr><td>${th ? 'กำลังยกลูกบอล (ขอบบน)' : 'Lifting power (upper bound)'}</td><td>${f1(h.Pl)} kW</td></tr>
      <tr><td>${th ? 'กำลังผลิตคร่าว ๆ ที่ 16 kWh/t (ขอบบนหารด้วยค่าทั้งเครื่อง)' : 'Rough capacity at 16 kWh/t (an upper bound divided by a whole-mill figure)'}</td><td>${f1(h.capLift)} t/h</td></tr>
      <tr><td>${th ? 'เทียบ: rod mill ที่โจทย์เลือก' : 'For comparison: the rod mill chosen in the example'}</td><td>${f1(M.EX.mill.P / M.EX.F)} kWh/t</td></tr>
      <tr><td>${th ? 'ราคาเครื่อง (ฐาน ม.ค. 2010)' : 'Purchased cost (basis January 2010)'}</td><td>US$ ${num(Math.round(h.cost / 100) * 100)}</td></tr></table>
      ${P.dry && P.wi === 'TW' ? w(th ? 'ตัวคูณ 4/3 เป็นเชิงอรรถของตาราง 29.1 ใน McCabe et al. p. 964 ซึ่งบอกว่าค่าในตารางนั้นเป็นของการบดแห้งแบบหยาบหรือการบดเปียก ส่วนตาราง 18.2 ของ Towler & Sinnott p. 740 ไม่ได้บอกว่าเป็นค่าของแบบใด การนำตัวคูณนี้ไปใช้กับดัชนี 11.6 จึงเป็นการเลือกของผู้จัดทำ' : 'The 4/3 factor is the footnote of Table 29.1 in McCabe et al. p. 964, whose values are for dry crushing or wet grinding. Table 18.2 of Towler & Sinnott p. 740 states no basis, so applying the factor to the index of 11.6 is the author’s choice.') : ''}
      ${h.flags.includes('cost') ? w(th ? `สมการราคาของ Table 7.2 ใช้ได้ที่ ${M.COST.lo} ถึง ${M.COST.hi} t/h อัตราป้อนที่ตั้งไว้อยู่นอกช่วงนี้` : `The cost equation of Table 7.2 is valid from ${M.COST.lo} to ${M.COST.hi} t/h; the feed set here is outside that range.`) : ''}
      ${fl.includes('centrifuge') ? w(th ? 'ความเร็วถึงหรือเกินค่าวิกฤต ลูกบอลชั้นนอกจึงถูกเหวี่ยงติดผนังและแทบไม่ช่วยบด ความเร็วใช้งานจึงต้องต่ำกว่าค่าวิกฤต (McCabe et al. p. 981)' : 'At or above the critical speed the balls are carried round against the wall and little or no grinding is done; operating speeds must be less than the critical (McCabe et al. p. 981).') : ''}
      ${fl.includes('speed') ? w(th ? `ความเร็ว ${P.speed} % อยู่นอกช่วงใช้งาน 65–80 % ของค่าวิกฤต ค่าต่ำใช้กับการบดเปียกในสารแขวนลอยที่หนืด (McCabe et al. p. 982)` : `A speed of ${P.speed} % is outside the working band of 65 to 80 % of the critical, the lower values being for wet grinding in viscous suspensions (McCabe et al. p. 982).`) : ''}
      ${fl.includes('fine') ? w(th ? 'ขนาดผลิตภัณฑ์เล็กกว่า 100 µm สมการของ Bond ให้ค่าที่เชื่อถือได้พอสมควรเฉพาะเมื่อขนาดผลิตภัณฑ์ไม่เล็กกว่านี้ (Rhodes p. 317)' : 'The product is finer than 100 µm. Bond’s formula gives a fair first approximation only while the product size is not less than that (Rhodes p. 317).') : ''}
      ${fl.includes('cap') ? w(th ? `อัตราป้อน ${f1(P.F)} t/h อยู่นอกช่วงกำลังผลิตของหม้อบดลูกบอลคือ 1 ถึง 50 ton/h (ton ของ McCabe คือ short ton 2,000 lb) (McCabe et al. p. 982)` : `A feed of ${f1(P.F)} t/h is outside the 1 to 50 ton/h (McCabe’s ton is the short ton of 2,000 lb) that ball mills produce (McCabe et al. p. 982).`) : ''}
      ${fl.includes('small') ? w(th ? 'กำลังที่งานต้องการสูงกว่าขอบบนของกำลังที่กองลูกบอลส่งได้ แสดงว่าหม้อบดขนาดนี้เล็กเกินไปสำหรับงานนี้ จึงต้องเพิ่มขนาดหรือแบ่งเป็นหลายเครื่อง' : 'The work needs more power than the upper bound the charge can deliver, so a mill of this size is too small for the duty: make it bigger or use more than one.') : ''}`;
    const xs = Array.from({ length: 81 }, (_, i) => 0.05 + i / 80 * 2.95), kw = x => M.bondMM(h.Wi, P.d1, x) * M.LB.mt / M.LB.st;
    api.drawChart(cv, { x: [0, 3], y: [0, Math.max(20, kw(0.05) * 1.05)], xLabel: th ? 'ขนาดผลิตภัณฑ์, mm' : 'Product size, mm', yLabel: th ? 'งาน, kWh/t' : 'Work, kWh/t',
      series: [{ pts: xs.map(x => [x, kw(x)]), color: '#0369a1', label: 'Bond' }, { pts: [[0, M.MC.kWht], [3, M.MC.kWht]], color: '#b45309', label: th ? 'หม้อบดลูกบอลทั่วไป 16' : 'typical ball mill 16', dash: [6, 4] }, { pts: [[0, M.EX.mill.P / M.EX.F], [3, M.EX.mill.P / M.EX.F]], color: '#9333ea', label: th ? 'rod mill ของโจทย์' : 'rod mill of the example', dash: [3, 3] }],
      points: [{ x: P.d2, y: h.Et, color: '#0369a1', label: th ? 'ที่ตั้งไว้' : 'set' }] });
    const sp = Array.from({ length: 61 }, (_, i) => 40 + i), pl = s => M.liftPower(h.ch.m, P.D, P.ball / 1000, h.nc * s / 100);
    api.drawChart(cv2, { x: [40, 110], y: [0, Math.max(pl(100) * 1.1, h.P * 1.2)], xLabel: th ? 'ความเร็ว, % ของค่าวิกฤต' : 'Speed, % of critical', yLabel: th ? 'กำลัง, kW' : 'Power, kW',
      bands: [{ x0: M.MC.speed[0], x1: M.MC.speed[1], color: 'rgba(22,163,74,.14)', label: th ? 'ช่วงใช้งาน' : 'working band' }],
      series: [{ pts: sp.map(s => [s, pl(s)]), color: '#0f766e', label: th ? 'กำลังยกลูกบอล' : 'lifting power' }, { pts: [[40, h.P], [110, h.P]], color: '#0369a1', label: th ? 'กำลังที่งานต้องใช้' : 'power needed', dash: [6, 4] }],
      points: [{ x: Math.min(110, P.speed), y: pl(Math.min(110, P.speed)), color: '#0f766e', label: '' }] });
    LIVE.perf = { nr: P.speed / 100, fill: P.fill / 100 };
    api.setSpeed(TURN * P.speed / 70);
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null; const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<p>${th ? `ค่าที่โปรแกรมคำนวณเทียบกับคำตอบที่พิมพ์ไว้ในสามเล่ม ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % สองข้อที่ไม่ผ่านคือข้อที่ Towler & Sinnott ใช้หน่วยผิด ซึ่งแสดงไว้ตามจริงพร้อมคำอธิบายโดยไม่ได้ปรับค่าใดให้ผ่าน ส่วนข้อ M1 ถึง M3 เป็นโจทย์ 29.1 ของ McCabe ซึ่งใช้สมการเดียวกันกับที่แท็บ Live ใช้ และผ่านทุกข้อ จึงยืนยันว่าวิธีคำนวณที่นี่ถูกต้อง ข้อสรุปของ Ex 18.5 ที่ว่าควรเลือกหม้อบดลูกบอลหรือหม้อบดแท่งเพียงขั้นเดียวยังคงถูกต้อง` : `Values computed here against the printed answers of three books: ${ok} of ${tp.length} pass, at a tolerance of 0.5 %. The two that fail are the places where Towler & Sinnott carry the wrong unit; they are shown as they are, with the explanation, and nothing was tuned to pass. Points M1 to M3 are McCabe's own Ex 29.1, worked with the same equation the Live tab uses, and they all pass, which shows the method here is right. The conclusion of Ex 18.5, that a single-stage ball mill or rod mill will do, still holds.`}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}<br><span class="eq-src">${t.ref}</span>${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${fmt(t.book)} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>
    <div class="eq-src">${th ? 'ข้อ B2 ถึง B5 เรียงตามลำดับที่หนังสือคำนวณ คือสมการตามที่พิมพ์ไว้ สมการที่หน่วยสอดคล้องกัน การแปลงเป็นตัน และการเทียบกับ rod mill ที่โจทย์เลือก ข้อ R1 ถึง R6 เป็นกฎพลังงานสามข้อของ Rhodes ซึ่งใช้หน่วย kJ/kg และค่าคงที่ที่หาจากการบดครั้งแรกในโจทย์เดียวกัน' : 'Points B2 to B5 follow the order of the book’s own working: the equation as printed, the equation in consistent units, the conversion to the metric ton, and the comparison with the rod mill the example chose. Points R1 to R6 are the three energy laws of Rhodes, in kJ/kg, with each constant found from the first reduction in the same worked example.'}</div>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null; const L_ = o => api.lang === 'th' ? o.th : o.en, S_ = o => typeof o === 'string' ? o : L_(o), th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv">${INPUTS.map(i => `<tr><td>${L_(i.sym)}<br><span class="eq-src">${L_(i.src)}</span></td><td>${S_(i.def)}${i.unit === '–' ? '' : ' ' + i.unit}<br><span class="eq-src">${th ? 'ช่วง' : 'range'}: ${S_(i.range)}</span></td></tr>`).join('')}</table>`);
}

// ---------- camera ----------
const ALL = [[1.0, 2.4, 0], 15.5, [0.25, 0.3, 1]], MILL = [[0, YAX, 0], 8.4, [0.1, 0.22, 1]], DOOR = [[MAN.x, YAX + 0.1, 1.0], 6.0, [-0.1, 0.25, 1], true], INSIDE = [[MAN.x + 0.3, YAX + 0.1, 0.2], 7.2, [-0.15, 0.30, 1], true], DRIVE = [[XG + 1.4, YP + 0.1, ZP], 5.6, [0.45, 0.3, -1]], FEED = [[-XT - 1.2, YAX + 0.6, 0], 6.2, [-0.5, 0.3, 1]], PANELV = [[PAN.x, 1.5, PAN.z + 0.6], 2.6, [0.3, 0.2, 1]];
const LOWDOOR = [[MAN.x, YAX - 1.5, 1.2], 6.4, [-0.1, 0.20, 1]];
const FOCUS = [MILL, FEED, LOWDOOR, PANELV, [[CHX + 0.3, 1.2, -1.0], 5.6, [-0.45, 0.12, -1]], LOWDOOR, DOOR, INSIDE, INSIDE, INSIDE, [[1.6, 1.9, 0.8], 12.5, [-0.35, 0.22, 1]], [[MAN.x, YAX + 1.1, 0.6], 6.4, [-0.15, 0.75, 1]], MILL];
const FFOCUS = { centrifuge: [[0.2, YAX - 0.2, 0], 9.5, [-0.25, 0.45, 1]], wear: INSIDE, tramp: FEED, feedrate: FEED, overgrind: [[CLS.x, CLS.y0 + 2.2, CLS.z + 1.2], 7.0, [0.5, 0.3, 1]], dust: FEED };
const S1 = (t, d, v = [0.15, 0.25, 1], c = true) => [t, d, v, c];
const SEL = {
  shell: MILL, liner: INSIDE, charge: INSIDE, head: S1([-XI - 0.2, YAX, 0], 5.0, [-0.6, 0.3, 1], false), ftrun: S1([-XT, YAX, 0], 3.6, [-0.7, 0.3, 1], false), dtrun: S1([XT, YAX, 0], 3.6, [0.7, 0.3, 1], false),
  trom: S1([XT + 0.5, YAX, 0], 2.8, [0.8, 0.3, 0.6], false), bear: S1([XH + 0.46, YAX - 0.5, 0], 4.0, [0.5, 0.3, 1], false), gear: S1([XG, YAX - 0.9, 0], 4.6, [0.45, 0.25, 1], false), pinion: S1([XG, YP, ZP], 3.2, [-0.45, 0.30, -1], false),
  motor: DRIVE, inch: S1([XG + 1.7, YP + 0.7, ZP], 3.4, [0.4, 0.3, -1], false), door: DOOR, chute: FEED, hood: S1([-XT - 0.5, YAX + 1.3, 0], 3.8, [-0.5, 0.35, 1], false),
  bin: S1([BIN.x, BIN.y - 1.4, 0], 6.4, [-0.6, 0.3, 1], false), belt: S1([(BIN.x - XT) / 2 - 1, YAX - 0.3, 0], 7.6, [-0.3, 0.3, 1], false), box: S1([XT + 0.55, YAX - 0.8, 0], 4.2, [0.6, 0.3, 1], false),
  cls: S1([CLS.x, CLS.y0 + 2.0, CLS.z], 6.6, [0.5, 0.3, 1], false), cyc: S1([CYC.x, CYC.y - 1.2, CYC.z], 6.2, [0.6, 0.3, 1], false), fan: S1([FAN.x, 2.6, 0], 4.4, [0.6, 0.3, 1], false),
  prod: S1([CYC.x, 1.4, CYC.z + 2.0], 4.6, [0.4, 0.3, 1], false), ret: S1([CLS.x - 2.5, YAX + 1.2, -0.2], 7.0, [0.3, 0.35, 1], false), base: S1([0, 0.5, 0], 8.0, [0.2, 0.25, 1], false),
  plat: S1([MAN.x, PLAT.y + 0.6, PLAT.z], 5.0, [0, 0.3, 1], false), panel: PANELV, lock: S1([PAN.x + 0.18, 1.6, PAN.z + 0.3], 1.1, [0.3, 0.15, 1], false), button: S1([BUT.x, 1.4, BUT.z + 0.3], 1.5, [0.1, 0.15, 1], false),
  chock: S1([CHX, 0.9, -1.2], 3.6, [-0.35, 0.15, -1], false), ballbin: S1([MAN.x, 0.9, 1.55], 3.4, [0, 0.35, 1], false), handler: S1([MAN.x, 1.4, 3.9], 5.0, [0, 0.3, 1], false),
  meter: S1([MAN.x + 0.5, PLAT.y + 0.9, PLAT.z - 0.5], 1.6, [0.1, 0.2, 1], false), crew: S1([MAN.x, PLAT.y + 0.8, PLAT.z], 4.2, [0, 0.25, 1], false),
};
let home = null, fly = null, shown = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = fly && fly.ret ? fly.ret : { t: c.target.clone(), p: api.camera.position.clone() };
  const far = f && api.camera.aspect < 1 && f[1] > 5 ? 1.5 : 1, dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  if (f && api.camera.aspect < 1) t.y += (f[4] ?? 0) - f[1] * 0.045;
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1] * far) : home.p.clone(), n: 0 }; if (leave) { fly.ret = home; home = null; }
}

// ---------- field state ----------
function setField(api, i) {
  const open = i >= 5 && i <= 11, inside = (i >= 7 && i <= 8) || i === 9, low = i >= 5 && i <= 10, lock = i >= 3 && i <= 11, gap = i >= 7 && i <= 8;
  const dp = api.parts.get('door'); if (dp && LIVE.aside.parent !== dp.obj) dp.obj.add(LIVE.aside);   // the cover taken off lies on the platform and does not turn with the shell
  LIVE.cov.visible = !open; LIVE.aside.visible = open; LIVE.dbolt.visible = !open;
  LIVE.bbBalls.visible = i >= 0 && low;
  LIVE.lnFull.visible = !open; LIVE.lnOpen.visible = open && !gap; LIVE.lnGap.visible = gap;
  const po = api.parts.get('plateout'); if (po) po.obj.visible = i >= 7 && i <= 8;
  LIVE.lnOne.visible = i >= 7 && i <= 8; LIVE.lnOne.position.set(0, i === 8 ? -0.30 : 0, i === 8 ? 3.95 : 0);
  LIVE.lev.position.y = lock ? -0.12 : 0; const lk = api.parts.get('lock'); if (lk) lk.obj.visible = lock;
  const ch = api.parts.get('chock'); if (ch) ch.obj.visible = i >= 4 && i <= 11 && i !== 10;   // out while the shell is inched
  const mt = api.parts.get('meter'); if (mt) mt.obj.visible = i >= 6 && i <= 10;
  const hd = api.parts.get('handler'); if (hd) hd.obj.visible = i === 7 || i === 9;
  const bb = api.parts.get('ballbin'); if (bb) bb.obj.visible = i >= 2 && i <= 11;
  LIVE.mA.visible = i >= 3 && i !== 10 && i < 11;   // nobody at the shell in the steps where it turns
  LIVE.mB.visible = inside;
  LIVE.dust.visible = false;
  LIVE.rotT = i < 2 || i > 11 ? 0 : i <= 9 ? G.ROT.low : i === 10 ? G.ROT.next : G.ROT.top;   // inched at step 3 until the door is low on the platform side; moved one row on in step 11 and to the top in step 12, each time with every person and tool out and the locks and chocks off
  if (lock) LIVE.rot = LIVE.rotT;                             // nothing is shown turning while the locks are on: the new position simply appears
  if (i < 0) { LIVE.rotT = 0; LIVE.rot = 0; for (const k of ['shell', 'liner', 'head', 'ftrun', 'dtrun', 'trom', 'gear', 'door']) { const q = api.parts.get(k); if (q && q.spinner) q.spinner.rotation.x = 0; } LIVE.lnOne.visible = false; LIVE.gear = null; IDLE.forEach(k => { const p = api.parts.get(k); if (p) p.obj.visible = false; }); LIVE.mB.visible = false; }
}
function onStep(api, i, st) {
  LIVE.step = i; focusOn(api, i < 0 ? null : FOCUS[i], i < 0); setField(api, i);
  api.ui.setCut(i >= 0 && !!(st && st.cut) ? 1 : (i < 0 ? 0 : 0));
}
const IDLE = ['lock', 'chock', 'meter', 'handler', 'ballbin', 'crew'];                        // belong to the stopped mill
const JOB = ['lock', 'chock', 'meter', 'handler', 'ballbin', 'crew', 'plat', 'button'];
function onFrame(api, dt) {
  const S = api.S, sp = api.parts.get('shell');
  // which part is selected or asked about
  const sid = S.explodeTarget ? null : S.mode === 'view' ? S.selected : S.mode === 'quiz' ? S.quizOrder?.[S.quizIdx]?.part : null, sv = sid && SEL[sid], vk = sv ? 'sel ' + sid : S.mode === 'faults' || S.mode === 'field' ? 'own' : S.mode === 'whatif' ? 'wi' : 'home';
  const gear = IDLE.includes(sid) || (S.mode === 'view' && S.explode > 0.05), shy = sid === 'charge' || sid === 'liner' || (S.mode === 'faults' && LIVE.fcut);
  LIVE.t += dt;
  if (S.mode === 'field') {
    const tgt = LIVE.rotT ?? 0, cur = LIVE.rot;
    LIVE.rot = cur + (tgt - cur) * Math.min(1, dt * 2.2);
    for (const k of ['shell', 'liner', 'head', 'ftrun', 'dtrun', 'trom', 'gear', 'door']) { const p = api.parts.get(k); if (p && p.spinner) p.spinner.rotation.x = LIVE.rot; }
    LIVE.ch.visible = !(LIVE.step >= 7 && LIVE.step <= 10);                          // the last balls are shovelled out before the plates come off
    LIVE.ch.userData.set(LIVE.step >= 5 && LIVE.step <= 10 ? 0.012 : 0.5, 0.7, false, 0);   // at rest; with the door low, what lies below its lip (about 1.2 % of the volume) cannot run out by itself
  } else {                                                                            // the charge follows the shell: level at rest, up to the angle of Eq. 29.17 when it turns
    LIVE.ch.visible = true; const w = S.mode === 'whatif' && S.view, fc = S.mode === 'faults' && LIVE.fault === 'centrifuge', fill = w ? S.view.fill : LIVE.perf ? LIVE.perf.fill : 0.5, sp_ = w ? S.view.nr : LIVE.perf ? LIVE.perf.nr : fc ? 1 : 0.7;
    for (const k of JOB) { const p = api.parts.get(k); if (p) p.obj.visible = !w && !shy && (!IDLE.includes(k) || (gear && (!IDLE.includes(sid) || k === sid))); }
    LIVE.mA.visible = gear;
    if (gear !== LIVE.gear) { LIVE.gear = gear; if (!LIVE.perf) api.setSpeed(gear ? 0 : TURN); }          // chocks, lock and tools are shown with the shell stopped only        // the repair gear stands in front of the mill: out of the way while two cases are compared or the inside is shown
    LIVE.ch.userData.set(fill, sp_, !gear && S.explode < 0.05, sp.spinner.rotation.x);
  }
  LIVE.wheel.rotation.x = PHI + Math.PI / G.NP - sp.spinner.rotation.x * G.NT / G.NP;          // meshes with the girth gear: the other way round, 96/19 times as fast
  if (vk !== LIVE.vk) {                                                                  // the camera goes to the part that is selected or asked about, and back when nothing is
    if (LIVE.fcut && vk !== 'own') { LIVE.fcut = false; api.ui.setCut(0); }
    if (sv) { focusOn(api, sv, false); if (sv[3] && !S.cut) { LIVE.fcut = true; api.ui.setCut(1); } }
    else if (vk === 'wi') { fly = null; home = null; }
    else if (vk === 'home' && LIVE.vk && LIVE.vk !== 'wi') focusOn(api, null, true);
    LIVE.vk = vk;
  }
  if (LIVE.dust) LIVE.dust.visible = S.mode === 'faults' && LIVE.fault === 'dust';
  if (fly) { fly.n += dt * 1.6; const u = Math.min(1, fly.n), e = u * u * (3 - 2 * u); api.controls.target.lerp(fly.t, e * 0.35); api.camera.position.lerp(fly.p, e * 0.35); if (u >= 1 && api.camera.position.distanceTo(fly.p) < 0.05) fly = null; }
}
const faults2 = faults.map(f => ({ ...f, onShow: api => { LIVE.fault = f.id; LIVE.fcut = f.id === 'centrifuge' || f.id === 'wear'; api.ui.setCut(LIVE.fcut ? 1 : 0); focusOn(api, FFOCUS[f.id] || MILL, false); } }));
const whatIf = { ...WI, toPerf: id => { Object.assign(P, DEF, CASES[id]); P.tab = 'live'; } };

export default {
  id: 'ballmill', kicker: T('Equipment3D · หม้อบดลูกบอล', 'Equipment3D · Ball mill'),
  title: T('หม้อบดลูกบอลสำหรับหินปูน', 'Ball mill for limestone'),
  subtitle: T('โมเดลเชิงสอน: งานบดจาก Towler & Sinnott (2022) Ex 18.5 สมการเดียวกันที่หน่วยสอดคล้องกันจาก McCabe et al. (1993) Ex 29.1 ขนาดหม้อบด กองลูกบอล และความเร็ววิกฤตจาก McCabe บทที่ 29 และวงจรบดจาก Towler Fig. 18.71', 'Teaching composite: the grinding work from Towler & Sinnott (2022) Ex 18.5, the same law in consistent units from McCabe et al. (1993) Ex 29.1, the mill size, charge and critical speed from McCabe ch. 29, and the circuit from Towler Fig. 18.71'),
  fieldNote, parts, fieldSteps, faults: faults2, quiz, flowPaths: flowPaths(), particleR: 0.05,
  onStep, onFrame, init: api => { api.setSpeed(TURN); setField(api, -1); },
  lotoAt: [[PAN.x, 1.95, PAN.z, 'panel'], [XG + 2.75, YP + 0.95, ZP, 'motor'], [XG + 1.6, YP + 1.45, ZP, 'inch'], [-XT - 1.0, YAX + 1.5, 0, 'belt'], [FAN.x, 3.4, 0.7, 'fan'], [G.RT_.x, 1.6, G.RT_.z + 0.4, 'ret']], lotoScale: 2.4,
  perf: { render: perfRender, onClose: api => { LIVE.perf = null; api.setSpeed(TURN); } },
  testPoints: M.testPoints, spinAxis: [YAX, 0], capColor: 0x94a3b8, viewDir: [0.3, 0.3, 1], viewDist: 0.78, whatIf, proportions, about,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: the duty (15 t/h of limestone from 1.5 cm to 20 mesh) and the work estimate come from Towler &amp; Sinnott Ex 18.5, p. 811; the same Bond law in consistent units, the work index of limestone and the power of Ex 29.1 from McCabe et al. pp. 963–965; the mill of 3 m by 4.25 m, the balls of 25 to 125 mm, the charge of about half the volume with a void fraction of 0.40, the critical speed (Eq. 29.18) and the working band of 65 to 80 % from McCabe et al. pp. 979–982; the liners and the make-up of the grinding media from Towler &amp; Sinnott p. 810; the mill circuit from Towler Fig. 18.71, p. 811 and Rhodes Fig. 12.18, p. 329. The number of liner plates, the liner and shell thickness, every bolt, the gear and pinion sizes, the bearings, the inching drive, the liner door, the chutes, the hood, the bins, the belt, the classifier, the cyclone, the fan, the platform, the isolator, the chocks, the ball bin, the liner handler and all positions are the author’s arrangement and are drawn to look right, not to be built from. The charge is drawn to its real level, with balls only on its skin and the colour of the rock inside; its upper edge follows Eq. 29.17 of McCabe et al. (p. 982). The lifter bars follow the height rule of Perry’s p. 21-63. Example 18.5 recommends a rod mill or a ball mill; the ball mill was chosen for this item. The relining procedure rests on the OSHA rules and on p. 810, so it carries no torque, no plate weight and no times; the plant’s own procedure comes first. Not modelled: the product size distribution, the breakage of single particles, wear in service, the heat of grinding, the slurry of wet grinding, dust explosion venting or suppression, and any maker’s power equation. Where the printed answers carry the wrong unit, the Book check says so.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §18.9, pp. 806–814; Ex 18.5, p. 811; Tables 18.1 and 18.2, pp. 738, 740.',
    'McCabe, W. L., Smith, J. C., &amp; Harriott, P. (1993). <i>Unit operations of chemical engineering</i> (5th ed.). McGraw-Hill. Ch. 29, pp. 963–965 and 979–982.',
    'Rhodes, M. (2008). <i>Introduction to particle technology</i> (2nd ed.). Wiley. Ch. 12, pp. 314–317, 327–331.',
    'Center for Chemical Process Safety. (2005). <i>Guidelines for safe handling of powders and bulk solids</i>. AIChE. pp. 130, 294, 338–340, 721.',
    'Green, D. W., &amp; Perry, R. H. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Table 2-120, p. 2-124; Sec. 21, pp. 21-46, 21-50, 21-63 to 21-65, 21-69, 21-71.',
    'Couper, J. R., Penney, W. R., Fair, J. R., &amp; Walas, S. M. (2005). <i>Chemical process equipment: Selection and design</i> (2nd ed.). Elsevier. Ch. 12, pp. 368–372, 378.',
    'Economics Studio (the instructor’s teaching workbook), record of Seider, W. D., Lewin, D. R., Seader, J. D., Widagdo, S., Gani, R., &amp; Ng, K. M. (2016), <i>Product and process design principles</i> (4th ed.), ch. 16, taken from the AssessCCUS capital equipment cost database (Townsend &amp; Faber, 2021). The book itself was not read.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146(b), (d)(3)–(6), (i), pp. 467–468, 472, 475; 29 CFR 1910.147(c)(5), (c)(9), (d)(1)–(6), (e)(1)–(3), (f)(1), pp. 493–494.',
  ],
};
