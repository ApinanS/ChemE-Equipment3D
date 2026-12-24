// Parts of the shell-side condenser: geometry builders and the part cards. Names and numbers after TEMA (2019), Table N-2.
import * as G from './geom.js';
import { T, same, TW, TE, KI, BH, TS_, VIS, OWN, E, BOOK, f1, num, mm, mats, LIVE, hide, BRASS } from './shared.js';

const { at, group, plain, cylX, tube, YS, RS, L, TS, XR, XB, XV, XC, XT, LN, YLANE, TUBES, JOB, VALVES, BLINDS } = G;
const DB = BOOK.p2.Db, DS = BOOK.d.Ds, PASS = [1, 2, 3, 4].map(k => TUBES.filter(t => G.passOf(t[0]) === k).length);

// hoses: from a small valve to the ground; colour by service
const HO = {
  nShell: ['shellTop', 'hoseN', p => [p, [p[0], p[1] + 0.20, 0.05], [p[0] - 0.1, 2.75, 0.75], [p[0], 0.03, 1.05], [p[0] + 0.9, 0.03, 1.5]]],
  dCond: ['condLow', 'hoseD', p => [p, [p[0], 0.05, p[2]], [p[0] + 0.25, 0.03, 0.3], [p[0] + 0.5, 0.03, 1.4]]], wCond: ['condLow', 'hoseW', p => [p, [p[0], 0.05, p[2]], [p[0] + 0.25, 0.03, 0.3], [p[0] + 0.5, 0.03, 1.4]]],
  dTop: ['chTop', 'hoseN', p => [p, [p[0], p[1] + 0.18, 0.05], [p[0] - 0.05, 2.7, 0.78], [p[0] - 0.1, 0.03, 1.0], [-1.4, 0.03, 1.5]]], dBot: ['chBot', 'hoseD', p => [p, [p[0], 0.70, 0.03], [p[0] - 0.05, 0.03, 0.45], [-0.9, 0.03, 1.5]]], wBot: ['chBot', 'hoseW', p => [p, [p[0], 0.70, 0.03], [p[0] - 0.05, 0.03, 0.45], [-0.9, 0.03, 1.5]]],
};
function tapGroup(T3, ids) {
  LIVE.hoseOf = Object.fromEntries(Object.entries(HO).map(([k, h]) => [k, h[0]]));
  const M_ = mats(T3), g = G.TAPS.filter(t => ids.includes(t[0])).map(t => [t[0], G.tapGeo(T3, t)]); g.forEach(([k, q]) => { LIVE.caps[k] = at(T3, q.cap, M_.steel); });
  const hs = Object.entries(HO).filter(([, h]) => ids.includes(h[0])).map(([k, [t, m, f]]) => (LIVE.hose[k] = hide(at(T3, tube(T3, f(g.find(q => q[0] === t)[1].end), 0.020, 10), M_[m]))));
  g.filter(([k]) => k.startsWith('b_')).forEach(([k, q]) => hs.push(LIVE.bleed[k] = hide(at(T3, tube(T3, [q.end, [q.end[0], 0.03, q.end[2]], [q.end[0] + 0.10, 0.03, q.end[2] - 0.5]], 0.012, 8), M_.hoseD))));
  return group(T3, at(T3, plain(g.map(q => q[1].pipe)), M_.steel), at(T3, plain(g.map(q => q[1].valve)), M_.valve), ...g.map(([k]) => LIVE.caps[k]), ...hs);
}
const line = (k, m) => T3 => group(T3, at(T3, G.lineGeo(T3, k), mats(T3)[m]));

export const parts = [
  { id: 'shell', tag: '8', name: T('Shell', 'Shell'), explode: [0, 0, 0],
    func: T('ถังความดันที่ไอไฮโดรคาร์บอนควบแน่นบนผิวนอกของท่อ ไอเข้าทางบน คอนเดนเสทออกทางล่าง หน้าแปลนสองปลาย (หมายเลข 10 และ 11) ต่อกับ tubesheet ด้านหน้าและฝา shell ด้านหลัง', 'The pressure vessel in which the hydrocarbon vapour condenses on the outside of the tubes. Vapour enters at the top and condensate leaves at the bottom. Its two flanges (items 10 and 11) join the stationary tubesheet at the front and the shell cover at the rear.'),
    funcRef: T(TW + 'pp. 874, 887; ' + TE + 'Table N-2, p. 1-3', TW + 'pp. 874, 887; ' + TE + 'Table N-2, p. 1-3'),
    dimRef: T(`เส้นผ่านศูนย์กลางใน ${mm(DS)} mm ตาม p. 889 (bundle ${mm(DB)} mm บวกระยะห่าง ${mm(BOOK.d.cl)} mm ของหัวลอยแบบ pull-through) ยาวตามท่อ 4.88 m ความหนา หน้าแปลน และหัวต่อเป็นเชิงภาพ`, `Inside diameter ${mm(DS)} mm from p. 889 (bundle ${mm(DB)} mm plus ${mm(BOOK.d.cl)} mm clearance for a pull-through floating head). Length follows the 4.88 m tubes. Wall, flanges and nozzles are visual.`),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.shellGeo(T3), M_.shell), at(T3, G.shellNozzles(T3), M_.noz), at(T3, G.gaugeGeo(T3), M_.gauge)); } },
  { id: 'shellCover', tag: '9', name: T('ฝา shell', 'Shell cover'), explode: [1.9, 0, 0],
    func: T('ปิดปลายด้านหลังของ shell และครอบหัวลอยไว้ข้างใน ต้องถอดฝานี้ก่อนจึงจะถึงฝาหัวลอย หน้าแปลนของฝาคือหมายเลข 13', 'Closes the rear end of the shell around the floating head. It has to come off before the floating head cover can be reached. Its flange is item 13.'),
    funcRef: same(TE + 'Table N-2, p. 1-3; E-4.1.2, p. 4-5'), dimRef: VIS,
    build(T3) { return group(T3, at(T3, G.shellCoverGeo(T3), mats(T3).scover)); } },
  { id: 'channel', tag: '1', name: T('Channel (หัวด้านหน้า)', 'Stationary head, channel'), explode: [-1.5, 0, 0],
    func: T('รับน้ำหล่อเย็นเข้าและออก และกระจายน้ำเข้าท่อทีละ pass หัวแบบ A มีฝาถอดได้ จึงเปิดดูปลายท่อได้โดยไม่ต้องถอดท่อน้ำ หน้าแปลนคือหมายเลข 3 หัวต่อน้ำคือหมายเลข 5', 'Takes the cooling water in and out and sends it through the tubes pass by pass. A type A head has a removable cover, so the tube ends can be reached without taking the water piping off. Its flange is item 3 and the water nozzles are item 5.'),
    funcRef: same(TE + 'Figure N-1.2, p. 1-2; Table N-2, p. 1-3; E-4.1.2, p. 4-5'), dimRef: T('น้ำเข้าล่าง ออกบน จัดโดยผู้จัดทำ ขนาดเป็นเชิงภาพ', 'Water in at the bottom and out at the top, arranged by the author. Sizes visual.'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.channelGeo(T3), M_.chan), at(T3, G.chanNozzles(T3), M_.noz)); } },
  { id: 'cover', tag: '4', name: T('ฝา channel', 'Channel cover'), explode: [-2.3, 0, 0],
    func: T('แผ่นปิดหน้า channel ถอดออกเพื่อตรวจ ล้าง หรืออุดท่อจากด้านหน้า', 'The flat plate that closes the channel. It is taken off to inspect, clean or plug the tubes from the front.'),
    funcRef: same(TE + 'Table N-2, p. 1-3; E-4.1.2 and E-4.1.3, p. 4-5'), dimRef: VIS,
    build(T3) { return group(T3, at(T3, G.coverGeo(T3), mats(T3).cover)); } },
  { id: 'partition', tag: '31', name: T('แผ่นกั้น pass', 'Pass partitions'), explode: [-1.5, 0, 0],
    func: T('แบ่ง channel เป็นสามห้อง น้ำจึงไหลผ่านท่อสี่เที่ยว คือ pass ที่ 1 ล่างสุด แล้วย้อนขึ้นทีละชั้นจนออกทาง pass ที่ 4 บนสุด แผ่นกั้นอีกแผ่นอยู่ในฝาหัวลอยที่แนวกลาง', 'Divide the channel into three chambers, so the water makes four passes through the tubes: pass 1 at the bottom, then up one level at a time to pass 4 at the top. One more partition sits in the floating head cover on the centre line.'),
    funcRef: T(TW + 'p. 887 (สี่ pass); ' + TE + 'Table N-2, p. 1-3; ตำแหน่งแผ่นกั้นเป็นของผู้จัดทำ', TW + 'p. 887 (four passes); ' + TE + 'Table N-2, p. 1-3; position of the partitions by the author'),
    dimRef: T(`แผ่นกั้นด้านหน้าอยู่สูงและต่ำกว่าแกน ${mm(YLANE)} mm เชิงภาพ`, `The front partitions sit ${mm(YLANE)} mm above and below the axis. Visual.`),
    build(T3) { return group(T3, at(T3, G.partitionGeo(T3).front, mats(T3).part)); } },
  { id: 'sheet', tag: '6', name: T('Tubesheet ด้านหน้า', 'Stationary tubesheet'), explode: [-0.75, 0, 0],
    func: T('แผ่นหนาที่ยึดปลายท่อด้านหน้า และกั้นน้ำใน channel ออกจากไฮโดรคาร์บอนใน shell แผ่นนี้ถูกหนีบระหว่างหน้าแปลนของ shell กับของ channel', 'The thick plate that holds the front ends of the tubes and keeps the water in the channel apart from the hydrocarbon in the shell. It is clamped between the shell flange and the channel flange.'),
    funcRef: T(TE + 'Table N-2, p. 1-3; หน้าที่เป็นคำอธิบายทั่วไปของผู้จัดทำ', TE + 'Table N-2, p. 1-3; function described by the author'), dimRef: T('หนา 60 mm เชิงภาพ หนังสือให้ละความหนานี้ในการคิดพื้นที่ (p. 887)', '60 mm thick, visual. The book ignores this thickness in the area (p. 887).'),
    build(T3) { const M_ = mats(T3), d = at(T3, G.endGeo(T3, -1), M_.bore); LIVE.endF = new T3.InstancedMesh(d.geometry, M_.bore, TUBES.length); const q = new T3.Matrix4(); TUBES.forEach(([y, z], i) => LIVE.endF.setMatrixAt(i, q.makeTranslation(-TS - 0.0008, YS + y, z))); LIVE.endF.instanceMatrix.needsUpdate = true; LIVE.endF.computeBoundingSphere();
      LIVE.markF = hide(at(T3, G.ringX(T3, 0.012, 0.019, -TS - 0.004, -TS - 0.001, 16), M_.red, [0, YS + JOB[0], JOB[1]])); LIVE.plugF = hide(at(T3, cylX(T3, 0.0095, -TS - 0.022, -TS + 0.02, 12), M_.plug, [0, YS + JOB[0], JOB[1]]));
      return group(T3, at(T3, G.sheetGeo(T3), M_.sheet), LIVE.endF, LIVE.markF, LIVE.plugF); } },
  { id: 'tubes', tag: '7', name: T('ท่อ', 'Tubes'), explode: [0, 0, 1.75],
    func: T('น้ำหล่อเย็นไหลในท่อ ไอควบแน่นเป็นฟิล์มบนผิวนอก แล้วหยดจากท่อบนลงท่อล่าง ฟิล์มบนท่อแถวล่างจึงหนากว่า หนังสือคิดผลนี้ด้วยจำนวนท่อเฉลี่ยในแนวดิ่ง N<sub>r</sub>', 'Cooling water flows inside. The vapour condenses as a film on the outside and drips from tube to tube, so the film on the lower rows is thicker. The book allows for this with the average number of tubes in a vertical row, N<sub>r</sub>.'),
    funcRef: TS_('pp. 876–877, 887–888'),
    dimRef: T(`${num(E.N2)} ท่อ ขนาด 20/16.8 mm ยาว 4.88 m ระยะ 25 mm แบบสี่เหลี่ยมจัตุรัส สี่ pass ตาม pp. 887–889 ตำแหน่งท่อ ช่องระหว่าง pass และจำนวนต่อ pass (${PASS.join(', ')} จากล่างขึ้นบน) จัดโดยผู้จัดทำ หนังสือคิดเท่ากันทุก pass คือ ${f1(E.N2 / 4)} ท่อ`, `${num(E.N2)} tubes, 20/16.8 mm, 4.88 m long, 25 mm square pitch, four passes, from pp. 887–889. Tube positions, pass lanes and the number per pass (${PASS.join(', ')} from the bottom up) are the author’s. The book takes every pass as equal, ${f1(E.N2 / 4)} tubes.`),
    material: T('Admiralty brass k 50 W/m°C', 'Admiralty brass, k 50 W/m°C'), materialRef: TS_('pp. 887, 889'),
    build(T3) { const M_ = mats(T3), q = new T3.Matrix4(), c = new T3.Color(BRASS), mk = (g, m) => { const o = new T3.InstancedMesh(g, m, TUBES.length); TUBES.forEach(([y, z], i) => { o.setMatrixAt(i, q.makeTranslation(0, YS + y, z)); }); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); return o; };
      LIVE.tubes = mk(G.tubeGeo(T3), M_.tube); TUBES.forEach((_, i) => LIVE.tubes.setColorAt(i, c)); LIVE.tubes.instanceColor.needsUpdate = true;
      LIVE.dirt = hide(mk(G.tubeGeo(T3, 0.0075, 0.02, L - 0.02, 6), M_.dirt));                                                       // deposit inside the tubes; seen at the tube ends and in the cutaway
      return group(T3, LIVE.tubes, LIVE.dirt); } },
  { id: 'baffles', tag: '28', name: T('แผ่น baffle', 'Transverse baffles'), explode: [0, 1.05, 1.75],
    func: T('พยุงท่อและบังคับให้ไอไหลขวางท่อไปมา ช่องตัดอยู่ในแนวดิ่งสลับซ้ายขวา คอนเดนเสทจึงไหลไปตามก้น shell ได้ และ condenser ใช้ระยะ baffle กว้างกว่าเครื่องแลกเปลี่ยนทั่วไป คือราวเท่าเส้นผ่านศูนย์กลาง shell', 'Support the tubes and send the vapour back and forth across them. The cuts are vertical and alternate from side to side, so condensate can run along the bottom of the shell. A condenser uses a wider baffle spacing than other exchangers, about one shell diameter.'),
    funcRef: T(TW + 'pp. 874, 889; ' + KI + 'p. 471; ' + TE + 'Table N-2, p. 1-3; เรื่องน้ำไหลตามก้นเป็นคำอธิบายของผู้จัดทำ', TW + 'pp. 874, 889; ' + KI + 'p. 471; ' + TE + 'Table N-2, p. 1-3; the remark on condensate running along the bottom is the author’s'),
    dimRef: T(`ระยะ ${mm(DS)} mm เท่าเส้นผ่านศูนย์กลาง shell และตัด 45 % ตาม p. 889 จำนวน 4 แผ่น ตำแหน่งแผ่นแรก ความหนา และร่องล่างเป็นเชิงภาพ ไม่ได้เจาะรูท่อในภาพ`, `Spacing ${mm(DS)} mm, equal to the shell diameter, and a 45 % cut, from p. 889. Four plates; the position of the first one, the thickness and the bottom notch are visual. Tube holes are not drilled in the picture.`),
    build(T3) { return group(T3, at(T3, G.bafflesGeo(T3), mats(T3).baffle)); } },
  { id: 'ties', tag: '27', name: T('Tie rod และ spacer', 'Tie rods and spacers'), explode: [0, 1.05, 1.75], noCut: true,
    func: T('แท่งเกลียวขันเข้ากับ tubesheet ด้านหน้า มีปลอกคั่นกำหนดระยะของแผ่น baffle', 'Rods screwed into the stationary tubesheet, with spacer sleeves that set the distance between the baffles.'),
    funcRef: T(TE + 'Table N-2, p. 1-3; หน้าที่เป็นคำอธิบายทั่วไปของผู้จัดทำ', TE + 'Table N-2, p. 1-3; function described by the author'), dimRef: T('หกแท่ง ตำแหน่งและขนาดเป็นเชิงภาพ', 'Six rods; positions and sizes visual.'),
    build(T3) { return group(T3, at(T3, G.tieGeo(T3), mats(T3).tie)); } },
  { id: 'imp', tag: '29', name: T('แผ่นกันกระแทก', 'Impingement plate'), explode: [0, 0.75, 1.75],
    func: T('อยู่ใต้หัวต่อไอเข้า กันไม่ให้ไอพุ่งชนท่อแถวบนโดยตรง TEMA กำหนดให้มีการป้องกันนี้สำหรับไออิ่มตัวทุกกรณี', 'Sits under the vapour inlet and keeps the stream from hitting the top tubes directly. TEMA requires this protection for all nominally saturated vapours.'),
    funcRef: same(TE + 'RCB-4.6.1, p. 5.4-6; Table N-2, p. 1-3'), dimRef: VIS,
    build(T3) { return group(T3, at(T3, G.impGeo(T3), mats(T3).imp)); } },
  { id: 'fsheet', tag: '15', name: T('Tubesheet หัวลอย', 'Floating tubesheet'), explode: [0.45, 0, 1.75],
    func: T('ยึดปลายท่อด้านหลัง ไม่ได้ยึดกับ shell ท่อจึงยืดหดได้อิสระ หัวลอยแบบ T (pull-through) เล็กพอที่จะดึงทั้ง bundle ออกทางด้านหน้าได้ แลกกับช่องว่างรอบ bundle ที่กว้างขึ้น ซึ่งของไหลบางส่วนไหลอ้อมท่อไปได้', 'Holds the rear ends of the tubes and is not fixed to the shell, so the tubes can expand freely. A type T (pull-through) floating head is small enough for the whole bundle to be drawn out at the front. The price is a wider gap around the bundle, through which some fluid can bypass the tubes.'),
    funcRef: same(TW + 'p. 832; ' + TE + 'Figure N-1.2, p. 1-2; Table N-2, p. 1-3'), dimRef: T(`ระยะห่างจาก shell มาจาก Fig. 19.12 (p. 836) ความหนาและขอบเป็นเชิงภาพ`, `Clearance to the shell from Fig. 19.12 (p. 836). Thickness and rim visual.`),
    build(T3) { const M_ = mats(T3); LIVE.endR = new T3.InstancedMesh(G.endGeo(T3, 1), M_.bore, TUBES.length); const q = new T3.Matrix4(); TUBES.forEach(([y, z], i) => LIVE.endR.setMatrixAt(i, q.makeTranslation(L + TS + 0.0008, YS + y, z))); LIVE.endR.instanceMatrix.needsUpdate = true; LIVE.endR.computeBoundingSphere();
      LIVE.markR = hide(at(T3, G.ringX(T3, 0.012, 0.019, L + TS + 0.001, L + TS + 0.004, 16), M_.red, [0, YS + JOB[0], JOB[1]])); LIVE.plugR = hide(at(T3, cylX(T3, 0.0095, L + TS - 0.02, L + TS + 0.022, 12), M_.plug, [0, YS + JOB[0], JOB[1]]));
      return group(T3, at(T3, G.floatSheetGeo(T3), M_.fsheet), LIVE.endR, LIVE.markR, LIVE.plugR); } },
  { id: 'fcover', tag: '16', name: T('ฝาหัวลอย', 'Floating head cover'), explode: [1.0, 0, 0],
    func: T('ขันติดกับ tubesheet หัวลอยโดยตรง รับน้ำจาก pass หนึ่งแล้วส่งกลับเข้า pass ถัดไป แผ่นกั้นที่แนวกลางแยกการกลับตัวของ pass 1–2 ออกจาก pass 3–4 หน้าแปลนของฝาคือหมายเลข 17 รอยต่อนี้อยู่ใน shell ถ้ารั่วจะมองไม่เห็นจากข้างนอก', 'Bolted straight onto the floating tubesheet. It takes the water from one pass and turns it into the next; the partition on the centre line keeps the turn of passes 1–2 apart from that of passes 3–4. Its flange is item 17. This joint is inside the shell, so a leak there cannot be seen from outside.'),
    funcRef: T(TW + 'p. 832; ' + TE + 'Table N-2, p. 1-3; การกลับตัวของน้ำเป็นคำอธิบายของผู้จัดทำ', TW + 'p. 832; ' + TE + 'Table N-2, p. 1-3; the turning of the water is described by the author'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.floatCoverGeo(T3), M_.fcover), at(T3, G.partitionGeo(T3).rear, M_.part)); } },
  { id: 'gaskets', tag: '', name: T('ปะเก็น', 'Gaskets'), explode: [0, -0.95, 0],
    func: T('กันรั่วที่รอยต่อหน้าแปลนทุกจุด เมื่อถอดเครื่องด้วยเหตุใดก็ตาม ให้ประกอบกลับด้วยปะเก็นใหม่', 'Seal every flanged joint. Whenever the exchanger is dismantled for any reason, it should go back together with new gaskets.'),
    funcRef: same(TE + 'E-4.5, p. 4-7'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), g = G.gasketGeo(T3); LIVE.gC = at(T3, g.cover, M_.gasket); LIVE.gR = at(T3, g.rear, M_.gasket); LIVE.gF = at(T3, g.float, M_.gasket); return group(T3, LIVE.gC, at(T3, g.sheet, M_.gasket), LIVE.gR, LIVE.gF); } },
  { id: 'bolts', tag: '', name: T('สลักเกลียว', 'Bolting'), explode: [0, 0, 0],
    func: T('ยึดรอยต่อหน้าแปลน ขันแบบไขว้อย่างน้อยสามรอบเพิ่มแรงเท่า ๆ กัน แล้วไล่เป็นวงกลมจนไม่มีนอตตัวใดหมุน', 'Hold the flanged joints. They are tightened in at least three equal increments in a cross pattern, then round in a circle until no nut turns.'),
    funcRef: same(TE + 'E-3.2.5, p. 4-3'), dimRef: T('จำนวนและขนาดเป็นเชิงภาพ', 'Number and size visual.'),
    build(T3) { const M_ = mats(T3), g = G.boltGeo(T3); LIVE.bC = at(T3, g.cover, M_.bolt); LIVE.bR = at(T3, g.rear, M_.bolt); LIVE.bF = at(T3, g.float, M_.bolt); return group(T3, LIVE.bC, at(T3, g.sheet, M_.bolt), LIVE.bR, LIVE.bF); } },
  { id: 'liquid', tag: '', name: T('คอนเดนเสทในก้น shell', 'Condensate in the bottom of the shell'), explode: [0, 0, 0],
    func: T('ในงานตามโจทย์ คอนเดนเสทไหลออกทันทีและไม่ต้อง subcool ถ้าระดับสูงขึ้นจนท่วมท่อแถวล่าง ท่อที่จมจะถ่ายเทได้เพียงความร้อนสัมผัส และพื้นที่ควบแน่นลดลง', 'In the duty of the example the condensate leaves at once and no subcooling is asked for. If the level rises over the bottom rows, the covered tubes transfer sensible heat only and condensing area is lost.'),
    funcRef: same(TW + 'pp. 882–883, 887; ' + KI + 'pp. 465, 471'), dimRef: T('ในงานปกติวาดเป็นชั้นบาง 30 mm เชิงภาพ ระดับในแผง Performance และในอาการเสียมาจากตัวเลื่อน', 'In normal duty it is drawn as a thin 30 mm layer, visual. In the Performance panel and the faults the level follows the slider.'),
    build(T3) { const M_ = mats(T3); LIVE.liq = at(T3, G.liquidGeo(T3, 0.03), M_.liquid); LIVE.liq.renderOrder = 2; LIVE.setLevel = z => { LIVE.liq.geometry.dispose(); LIVE.liq.geometry = G.liquidGeo(T3, z); };
      LIVE.gas = hide(at(T3, G.gasGeo(T3), M_.gas)); LIVE.gas.renderOrder = 3; return group(T3, LIVE.liq, LIVE.gas); } },
  { id: 'vapL', tag: '12', name: T('ท่อไอเข้า', 'Vapour inlet line'), explode: [0, 0.55, 0], noCut: true,
    func: T('นำไอไฮโดรคาร์บอนอิ่มตัว 45,000 kg/h ที่ 10 bar และ 60 °C เข้าทางหัวต่อบนของ shell (หมายเลข 12)', 'Brings 45,000 kg/h of saturated hydrocarbon vapour at 10 bar and 60 °C to the top nozzle of the shell (item 12).'),
    funcRef: same(TW + 'p. 887; ' + TE + 'Table N-2, p. 1-3'), dimRef: T('ขนาดและแนวท่อเป็นเชิงภาพ', 'Size and routing visual.'), build: line('vap', 'vap') },
  { id: 'condL', tag: '12', name: T('ท่อคอนเดนเสทออก', 'Condensate outlet line'), explode: [0, -0.35, 0], noCut: true,
    func: T('นำไฮโดรคาร์บอนเหลวที่ 45 °C ออกจากจุดต่ำสุดของ shell ถ้าไม่ตั้งใจเก็บระดับไว้ในเครื่อง ท่อออกต้องออกจากก้นและลาดลงสู่ถังรับโดยไม่มีจุดสูง', 'Takes the liquid hydrocarbon at 45 °C from the lowest point of the shell. Unless a level is to be held in the condenser, the outlet piping should leave at the bottom and slope to the drum with no high points.'),
    funcRef: same(TW + 'p. 887; ' + KI + 'p. 476'), dimRef: T('ขนาดและแนวท่อเป็นเชิงภาพ ถังรับไม่ได้วาด', 'Size and routing visual. The drum is not drawn.'), build: line('cond', 'condL') },
  { id: 'ventL', tag: '32', name: T('ท่อระบายแก๊สไม่ควบแน่น', 'Vent line for noncondensables'), explode: [0, 0.55, 0], noCut: true,
    func: T('ปล่อยแก๊สที่ไม่ควบแน่นออกจากปลายทางของไอ ถ้าไม่ระบาย แก๊สจะสะสมและบังผิวท่อ จุดระบายต้องอยู่ที่ปลายเส้นทางการไหลของไอ และสำคัญที่สุดตอนเริ่มเดินเครื่องซึ่งยังมีอากาศหรือไนโตรเจนค้างอยู่', 'Lets noncondensable gas out at the end of the vapour path. Without venting, the gas collects and blankets the tubes. The vent has to be at the end of the vapour flow path, and it matters most at start-up, when air or nitrogen is still present.'),
    funcRef: same(KI + 'pp. 463, 465, 474; ' + TE + 'E-2.3.3, p. 4-2; Table N-2, p. 1-3'), dimRef: T('ตำแหน่งที่ห้องสุดท้ายด้านบน ปลายทางและขนาดเป็นของผู้จัดทำ', 'Placed at the top of the last compartment. Destination and size are the author’s.'), build: line('vent', 'vent') },
  { id: 'relief', tag: '', name: T('วาล์วนิรภัยและท่อไป flare', 'Relief valve and line to flare'), explode: [0, 0.55, 0], noCut: true,
    func: T('ป้องกัน shell จากความดันเกิน ผู้ซื้อเป็นผู้จัดหาและติดตั้งอุปกรณ์นิรภัย ทางออกควรไปยังที่ห่างไกลและปลอดภัย ควรเป็น flare', 'Protects the shell against overpressure. The purchaser provides and installs the relief devices. The discharge should go to a remote and safe place, preferably a flare.'),
    funcRef: same(TE + 'E-2.3.6, p. 4-2; ' + BH + 'p. 58'), dimRef: T('ไม่ได้คำนวณขนาด เชิงภาพทั้งหมด วาล์วบนท่อออกล็อกเปิดไว้ในงานปกติ (ของผู้จัดทำ)', 'Not sized; all visual. The valve on its outlet is locked open in normal duty (author’s arrangement).'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.reliefGeo(T3), M_.relief), at(T3, G.lineGeo(T3, 'rel'), M_.relL)); } },
  { id: 'waterL', tag: '5', name: T('ท่อน้ำหล่อเย็น', 'Cooling water lines'), explode: [-1.5, 0, 0], noCut: true,
    func: T(`น้ำหล่อเย็น ${f1(BOOK.mw)} kg/s เข้าที่ 30 °C ทางหัวต่อล่างของ channel และออกที่ 40 °C ทางหัวต่อบน ความเร็วในท่อ ${f1(BOOK.p2.ut, 2)} m/s อยู่ในช่วงที่หนังสือแนะนำสำหรับน้ำ คือ 1.5 ถึง 2.5 m/s`, `${f1(BOOK.mw)} kg/s of cooling water enters at 30 °C through the bottom nozzle of the channel and leaves at 40 °C through the top one. The velocity in the tubes, ${f1(BOOK.p2.ut, 2)} m/s, is inside the range the book gives for water, 1.5 to 2.5 m/s.`),
    funcRef: TS_('pp. 845, 887, 889'), dimRef: T('ขนาดและแนวท่อเป็นเชิงภาพ', 'Size and routing visual.'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.lineGeo(T3, 'win'), M_.water), at(T3, G.lineGeo(T3, 'wout'), M_.waterO)); } },
  { id: 'valves', tag: '', name: T('วาล์วตัดแยก', 'Isolation valves'), explode: [0, 0, -0.6], noCut: true,
    func: T('ปิดเพื่อแยกเครื่องออกจากระบบ วาล์วอย่างเดียวไม่ถือว่าตัดแยกได้พอสำหรับงานเปิดเครื่อง ท่อไฮโดรคาร์บอนจึงมีวาล์วสองตัวกับจุดถ่ายตรงกลาง และมี blind อีกชั้น', 'Closed to take the unit out of the system. Valves alone are not a satisfactory isolation for opening equipment, so the hydrocarbon lines have two valves with a bleed between them, and a blind as well.'),
    funcRef: T(KI + 'p. 259; การจัดวาล์วเป็นของผู้จัดทำ', KI + 'p. 259; valve arrangement by the author'), dimRef: T('แปดตัว เชิงภาพ', 'Eight valves, visual.'),
    build(T3) { const M_ = mats(T3), g = G.valvesGeo(T3); return group(T3, at(T3, g.body, M_.valve), at(T3, g.wheel, M_.wheel)); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind', 'Spectacle blinds'), explode: [0, 0, -0.3], noCut: true,
    func: T('แผ่นเหล็กรูปแว่นระหว่างหน้าแปลน ด้านหนึ่งเป็นรู อีกด้านตัน หมุนด้านตันเข้าแนวท่อเพื่อตัดแยกเครื่องอย่างแน่นอนก่อนเปิด มีที่ท่อไฮโดรคาร์บอนทั้งสี่สาย รวมสายไป flare ซึ่งอาจไหลย้อนเข้าเครื่องได้', 'A steel plate shaped like a pair of spectacles between two flanges, one side open and one solid. The solid side is turned into the line to isolate the unit positively before it is opened. All four hydrocarbon lines have one, including the line to flare, from which gas could flow back into the unit.'),
    funcRef: same(KI + 'pp. 259, 291–292'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); return group(T3, ...BLINDS.map(k => (LIVE.blinds[k] = at(T3, G.oneBlind(T3, k), M_.blind)))); } },
  { id: 'vents', tag: '32/33', name: T('จุดระบายและจุดถ่าย', 'Vent and drain connections'), explode: [0, 0, 0], noCut: true,
    func: T('วาล์วเล็กที่จุดสูงและจุดต่ำ ใช้ไล่อากาศออกจากฝั่งน้ำตอนเริ่มเดินเครื่อง ถ่ายของเหลวก่อนเปิดเครื่อง และต่อไนโตรเจนหรือน้ำทดสอบ ต้องคิดเป็นพิเศษว่าของอันตรายที่ปล่อยออกจะไปที่ใด', 'Small valves at the high and low points. They let air out of the water side at start-up, drain the unit before it is opened, and take the nitrogen or the test water. Where a hazardous fluid is discharged to needs special thought.'),
    funcRef: same(TE + 'E-2.3.3 and E-2.3.4, p. 4-2; E-3.2.1, p. 4-2; Table N-2, p. 1-3'), dimRef: T('หกจุด ตำแหน่งเป็นของผู้จัดทำ ท่ออ่อนแสดงเฉพาะในขั้นตอนภาคสนาม', 'Six points, placed by the author. Hoses appear only in the field procedure.'),
    build(T3) { return tapGroup(T3, G.TAPS.map(t => t[0])); } },
  { id: 'saddles', tag: '35', name: T('ขารองและฐาน', 'Saddles and piers'), explode: [0, -0.3, 0], noCut: true,
    func: T('รับน้ำหนักเครื่อง สลักฐานที่ปลายข้างหนึ่งคลายไว้ เพื่อให้ shell ยืดได้อิสระ', 'Carry the unit. The foundation bolts at one end are left loose, so that the shell can expand freely.'),
    funcRef: same(TE + 'E-2.1.3, p. 4-1; Table N-2, p. 1-3'), dimRef: T('รูยาวไม่ได้วาด ขนาดเป็นเชิงภาพ', 'Slots not drawn; sizes visual.'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.saddleGeo(T3), M_.saddle), at(T3, G.pierGeo(T3), M_.pier)); } },
  { id: 'ring', tag: '', name: T('Test ring และหัวฉีดล้างท่อ', 'Test ring and tube lance'), explode: [0, 0, 0], noCut: true,
    func: T('ใช้เฉพาะตอนซ่อม test ring ขันกับหน้าแปลนด้านหลังของ shell พร้อมปะเก็น และมี packing อัดรอบ tubesheet หัวลอย จึงอัดน้ำใน shell ได้ขณะที่ปลายท่อทั้งสองด้านเปิดให้ดู หัวฉีดน้ำแรงดันสูงใช้ล้างในท่อ', 'Used for repair work only. The test ring is bolted to the rear shell flange with a gasket, and packing is pressed around the floating tubesheet, so the shell can be filled with water under pressure while both ends of the tubes stay open to view. The high-pressure water lance cleans the inside of the tubes.'),
    funcRef: same(TE + 'E-4.1.3 and Figure E-4.1.3-2, pp. 4-5–4-6; E-4.3.1, p. 4-6'), dimRef: T('แบบง่าย เชิงภาพ แสดงในขั้นตอนภาคสนาม', 'Simplified, visual; shown in the field procedure.'),
    build(T3) { const M_ = mats(T3), g = G.testRingGeo(T3); LIVE.ring = group(T3, at(T3, g.ring, M_.ring), at(T3, g.gland, M_.ring), at(T3, g.packing, M_.pack)); LIVE.lance = at(T3, G.lanceGeo(T3), M_.steel, [0, YS + JOB[0], JOB[1]]); LIVE.ring.visible = LIVE.lance.visible = false; return group(T3, LIVE.ring, LIVE.lance); } },
];
export { HO, PASS, DB, DS };
void [OWN, XR, XB, XV, XC, XT, LN, VALVES];
