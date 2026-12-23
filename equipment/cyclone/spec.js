// Four gas cyclones in parallel, Stairmand high-efficiency — Equipment3D item 15 (D1)
// Duty, number and main dimensions from Towler & Sinnott (2022) Ex 18.2 and Figs 18.32a, 18.36. Components after Schifftner (2013), Rhodes (2008), Perry's (2008) and CCPS (2005).
// Plate thickness, flanges, valve, drum, fan, ducts, isolation, frame and all positions are the author's (visual).
import * as M from './model.js';
import * as G from './geom.js';
import { fieldSteps, faults as mkFaults, quiz, TW, RH, SV, SC, PE, CC, NF } from './text.js';
import { mat } from '../../engine/geo.js';

const { at, group, X, XC, Y, R, RB, RE, D, YI, ZIN, ZOUT, XR, YF, ZG, ZBL, FAN, SW, LEV, HR } = G;
const T = (th, en) => ({ th, en }), same = s => T(s, s), VIS = T('เชิงภาพทั้งหมด', 'All visual');
const E = M.EX, DEF = M.DEF, LIVE0 = M.live(DEF), num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  MAT = {
    barrel: m(0x9fb3c8, 0.45, 0.42), cone: m(0x86a0ba, 0.45, 0.42), top: m(0x7a8ea3, 0.5, 0.4), inlet: m(0x5b8fb9, 0.35, 0.45), wear: m(0xb45309, 0.4, 0.5), pipe: m(0x6b7f95, 0.5, 0.4), hopper: m(0xa8a29e, 0.35, 0.5), door: m(0xd97706, 0.25, 0.5), gasket: m(0x111827, 0, 0.8), brk: m(0x7c3aed, 0.25, 0.45), probe: m(0x0f766e, 0.25, 0.45), valve: m(0x47698c, 0.4, 0.45), endc: m(0x35506d, 0.4, 0.45), rotor: m(0xc0c7cf, 0.65, 0.3), tips: m(0xdc2626, 0.05, 0.6), drive: m(0x4b5563, 0.35, 0.55), sleeve: m(0x1f2937, 0.05, 0.75), clamp: m(0xd1d5db, 0.8, 0.25), drum: m(0x2f6f8f, 0.3, 0.5), strap: m(0xb87333, 0.8, 0.3), dust: m(0xc9a26b, 0, 0.95), other: m(0xb6c2ce, 0.4, 0.5), other2: m(0x8f9dab, 0.4, 0.5),
    headI: m(0x4f86b3, 0.35, 0.45), headO: m(0x7fae9b, 0.35, 0.45), fan: m(0x3f7f6d, 0.35, 0.45), wheel: m(0xd8dee6, 0.6, 0.3), motor: m(0x374151, 0.35, 0.55), stack: m(0x9aa7b4, 0.45, 0.45), gate: m(0x334155, 0.4, 0.5), hand: m(0xb91c1c, 0.3, 0.5), blind: m(0xf59e0b, 0.35, 0.45), vent: m(0xb91c1c, 0.3, 0.5), port: m(0x4f86b3, 0.35, 0.45), cap: m(0xe0a100, 0.3, 0.5), frame: m(0x64727f, 0.35, 0.6), panel: m(0xd1d5db, 0.1, 0.6), face: m(0xf8fafc, 0, 0.5), sw: m(0xe0a100, 0.2, 0.5), line: m(0x94a3b8, 0.6, 0.35), hr: m(0xa78bba, 0.4, 0.45), sheet: m(0x3b82f6, 0, 0.8, { transparent: true, opacity: 0.30, depthWrite: false }), job: m(0xc98a1b, 0.35, 0.55), hose: m(0x15803d, 0.05, 0.7), pole: m(0xf1f5f9, 0.1, 0.5), red: m(0xdc2626, 0.1, 0.6), cake: m(0x8b5e34, 0, 0.95), glow: m(0xf97316, 0, 0.6, { emissive: 0xf04a00, emissiveIntensity: 0.9 }),
  };
  ['face', 'sheet', 'hose', 'pole', 'red', 'glow', 'tips', 'strap', 'line', 'rotor', 'wheel'].forEach(k => { MAT[k].userData.noHatch = true; }); MAT.dust.userData.capColor = 0xc9a26b; MAT.cake.userData.capColor = 0x8b5e34;
  return MAT;
}
const LIVE = { step: -1, fault: null, perf: null, t: 0, ang: 0, fanA: 0 };
const hide = o => { o.visible = false; return o; };

const parts = [
  { id: 'barrel', tag: '1', name: T('ผนังทรงกระบอก (barrel)', 'Barrel'), explode: [0, 0.42, 0.55],
    func: T('ก๊าซที่มีฝุ่นเข้าตามแนวสัมผัสที่ด้านบนและหมุนวนลงตามผนัง แรงเหวี่ยงผลักอนุภาคออกไปที่ผนัง แล้วกระแสก๊าซพาฝุ่นบนผนังลงสู่ cone ทั้งหมดนี้ไม่มีชิ้นส่วนเคลื่อนที่ เส้นผ่านศูนย์กลางของ barrel เป็นมิติหลัก มิติอื่นทั้งหมดเป็นสัดส่วนของค่านี้', 'Dusty gas enters at a tangent at the top and spirals down along the wall. The centrifugal force pushes the particles out to the wall, and the gas sweeps the dust on the wall down to the cone. Nothing in it moves. The barrel diameter is the main dimension; all others are fixed fractions of it.'), funcRef: same(TW + 'pp. 767–768; ' + SV + 'pp. 33–35'),
    dimRef: T('เส้นผ่านศูนย์กลาง 420 mm สูง 630 mm จาก ' + TW + 'Fig. 18.36, p. 773 ความหนาแผ่นและหน้าแปลนเชิงภาพ', 'Diameter 420 mm, height 630 mm from ' + TW + 'Fig. 18.36, p. 773. Plate thickness and flanges visual.'),
    material: T('มักเป็นเหล็กเกรดต่าง ๆ บางครั้งบุยางหรือวัสดุทนไฟ', 'Usually steel of various grades, sometimes lined with rubber or refractory'), materialRef: same(RH + 'p. 257'),
    build(T3) { const M_ = mats(T3); LIVE.cake = hide(at(T3, G.cakeGeo(T3), M_.cake)); return group(T3, at(T3, G.barrelGeo(T3), M_.barrel), LIVE.cake); } },
  { id: 'cone', tag: '2', name: T('กรวย (cone)', 'Cone'), explode: [0, 0.20, 0.75],
    func: T('ทางลงแคบลงเรื่อย ๆ กระแสวนด้านนอกกลับทิศใกล้ปลายล่างและไหลขึ้นตรงกลาง ฝุ่นที่ผนังไหลออกทางช่องล่าง ผนังด้านในต้องเรียบ รอยบุบหรือรอยเชื่อมที่ยื่นทำให้ฝุ่นกลับเข้ากระแสก๊าซหรืออุดตัน ความลาดของ cone ไม่ควรต่ำกว่า 60° จากแนวราบ', 'The way down gets narrower. Near the lower end the outer vortex turns round and rises in the middle, while the dust on the wall leaves at the bottom. The inside must be smooth: a dent or a proud weld throws dust back into the gas or starts a blockage. The cone should be at least 60° steep, measured from the horizontal.'), funcRef: same(SV + 'p. 35; ' + SC + 'p. 25; ' + PE + 'p. 17-33; ' + RH + 'p. 258'),
    dimRef: T(`ยาว 1,050 mm ปลายล่าง 160 mm จาก ${TW}Fig. 18.36, p. 773 ความลาดที่ได้คือ ${Math.round(Math.atan(1050 / 130) * 180 / Math.PI)}°`, `Length 1,050 mm, lower end 160 mm from ${TW}Fig. 18.36, p. 773. This gives a slope of ${Math.round(Math.atan(1050 / 130) * 180 / Math.PI)}°.`),
    build(T3) { const M_ = mats(T3); LIVE.plug = hide(at(T3, G.plugGeo(T3), M_.dust)); LIVE.worn = hide(at(T3, G.wornGeo(T3), M_.red)); return group(T3, at(T3, G.coneGeo(T3), M_.cone), LIVE.plug, LIVE.worn); } },
  { id: 'outlet', tag: '3', name: T('ท่อก๊าซออก (vortex finder) และฝาบน', 'Gas outlet tube (vortex finder) and cover'), explode: [0, 0.72, 0.4],
    func: T('ก๊าซที่สะอาดขึ้นหมุนวนขึ้นและออกทางท่อนี้ ท่อยื่นลงมาถึงระดับขอบล่างของช่องเข้า จึงกันไม่ให้ฝุ่นลัดตรงจากช่องเข้าไปทางออก แต่ต้องไม่ยาวเกินไปจนใกล้ cone เพราะจะดูดฝุ่นที่ผนังขึ้นมา ท่อตรงเหนือฝายาวอย่างน้อยสองเท่าของเส้นผ่านศูนย์กลางก่อนถึงข้องอ เพื่อไม่ให้รบกวนกระแสวน', 'The cleaned gas spirals up and leaves through this tube. It reaches down to the lower edge of the inlet, so that dust cannot go straight from the inlet to the exit. It must not reach too close to the cone, or it would suck dust off the wall. Above the cover at least two diameters of straight pipe come before the elbow, so that the vortex is not disturbed.'), funcRef: same(SC + 'pp. 22, 25, 30'),
    dimRef: T('เส้นผ่านศูนย์กลาง 210 mm จาก ' + TW + 'Fig. 18.36, p. 773 ระยะยื่น 0.5 D จาก Fig. 18.32a, p. 768', 'Diameter 210 mm from ' + TW + 'Fig. 18.36, p. 773; depth 0.5 D from Fig. 18.32a, p. 768'),
    build(T3) { return at(T3, G.topGeo(T3), mats(T3).top); } },
  { id: 'inlet', tag: '4', name: T('ช่องก๊าซเข้าแนวสัมผัส สี่ช่อง', 'Four tangential gas inlets'), explode: [0, 0.42, -0.45], noCut: true,
    func: T('ท่อสี่เหลี่ยมพาก๊าซเข้าชิดผนัง ก๊าซจึงหมุนทันที ช่องแคบทำให้ฝุ่นเข้าใกล้ผนังตั้งแต่ต้น ความเร็วที่นี่กำหนดทั้งการเก็บฝุ่นและความดันตก ออกแบบไว้ที่ 9–27 m/s โดยราว 15 m/s ดีที่สุด', 'A rectangular duct brings the gas in close to the wall, so it starts to spin at once. A narrow inlet puts the dust near the wall from the beginning. The velocity here sets both the collection and the pressure drop. Designs use 9–27 m/s, with about 15 m/s as the best value.'), funcRef: same(TW + 'p. 770; ' + PE + 'p. 17-34'),
    dimRef: T('กว้าง 80 mm สูง 210 mm จาก ' + TW + 'Fig. 18.36, p. 773 (สัดส่วนมาตรฐาน 0.2 D คือ 84 mm) ความยาวท่อเชิงภาพ', 'Width 80 mm, height 210 mm from ' + TW + 'Fig. 18.36, p. 773 (the standard 0.2 D would be 84 mm). Length of the duct visual.'),
    build(T3) { const m = mats(T3).inlet; LIVE.inl = XC.map(x => at(T3, G.inletGeo(T3, x), m)); return group(T3, ...LIVE.inl); } },
  { id: 'wear', tag: '5', name: T('แผ่นกันสึก', 'Wear plate'), explode: [0.45, 0.42, 1.15],
    func: T('แผ่นเหล็กทนการขัดสีที่ถอดเปลี่ยนได้ ติดบนผนังตรงที่กระแสฝุ่นกระทบแรงที่สุด คือถัดจากช่องเข้า ใช้กับฝุ่นที่ขัดสีสูง', 'A replaceable plate of abrasion-resistant steel on the wall where the dust stream hits hardest, just beyond the inlet. It is used for highly abrasive dust.'), funcRef: same(SC + 'pp. 25, 30; ' + RH + 'p. 257'), dimRef: VIS,
    build(T3) { return at(T3, G.wearGeo(T3), mats(T3).wear); } },
  { id: 'insp', tag: '6', name: T('ช่องตรวจที่ cone', 'Inspection port in the cone'), explode: [-0.30, 0.20, 0.75],
    func: T('ช่องมีฝาปิดสำหรับดูว่ามีฝุ่นเกาะผนังหรือไม่ จำเป็นเมื่อฝุ่นชอบเกาะเป็นชั้นและไวต่อปฏิกิริยาหรือสลายตัวเองได้', 'A capped opening for checking whether dust sticks to the wall. It is needed when the dust tends to cake and is highly reactive or can decompose by itself.'), funcRef: same(CC + 'p. 291'), dimRef: VIS,
    build(T3) { return at(T3, G.inspGeo(T3), mats(T3).cap); } },
  { id: 'dustpipe', tag: '7', name: T('ช่องออกฝุ่น', 'Dust outlet'), explode: [0, 0.08, 0.85],
    func: T('คอแคบระหว่าง cone กับ hopper ฝุ่นลงและต้องไม่มีอากาศสวนขึ้น อากาศที่รั่วเข้าตรงนี้น่าจะเป็นสาเหตุเดี่ยวที่พบบ่อยที่สุดที่ทำให้ cyclone ทำงานแย่ ไม่ควรติดวาล์วตรงนี้ เพราะกระแสวนลงมาลึกถึงที่นี่', 'The neck between the cone and the hopper. Dust goes down, and no air may come up: leakage here is probably the greatest single cause of poor performance. A valve should not be put here, because the vortex reaches this far down.'), funcRef: same(PE + 'p. 17-34; ' + SV + 'p. 35'),
    dimRef: T('เส้นผ่านศูนย์กลาง 160 mm จาก ' + TW + 'Fig. 18.36, p. 773 ความยาวเชิงภาพ', 'Diameter 160 mm from ' + TW + 'Fig. 18.36, p. 773; length visual'),
    build(T3) { return at(T3, G.dustPipe(T3), mats(T3).pipe); } },
  { id: 'hopper', tag: '8', name: T('Hopper รับฝุ่น', 'Collecting hopper'), explode: [0, -0.02, 0.75],
    func: T('ห้องปิดใต้ cyclone ที่ฝุ่นตกลงนอกกระแสก๊าซ กระแสวนยังลงมาถึงด้านบนของห้องนี้ได้ ผิวฝุ่นจึงต้องอยู่ต่ำกว่าช่องออกอย่างน้อยหนึ่งเท่าของเส้นผ่านศูนย์กลาง cyclone และทุกรอยต่อต้องแน่น แต่ละตัวมี hopper ของตัวเอง ก๊าซจึงไหลข้ามระหว่าง cyclone ไม่ได้', 'A closed chamber under the cyclone where the dust settles outside the gas stream. The vortex still reaches the top of it, so the dust must stay at least one cyclone diameter below the outlet, and every joint must be tight. Each cyclone has its own hopper, so no gas can cross from one to another.'), funcRef: same(RH + 'p. 258; ' + SV + 'p. 35; ' + CC + 'p. 618; ' + PE + 'p. 17-33'),
    dimRef: T('เส้นผ่านศูนย์กลางเท่ากับ cyclone จาก ' + TW + 'Fig. 18.32a, p. 768 ความสูงและประตูเลือกโดยผู้จัดทำ', 'Diameter equal to that of the cyclone from ' + TW + 'Fig. 18.32a, p. 768; height and door chosen by the author'),
    build(T3) { const M_ = mats(T3); LIVE.dL = at(T3, G.dustGeo(T3, 1.17), M_.dust); LIVE.dH = hide(at(T3, G.dustGeo(T3, 1.66), M_.dust)); return group(T3, at(T3, G.hopperGeo(T3), M_.hopper), LIVE.dL, LIVE.dH); } },
  { id: 'door', tag: '9', name: T('ประตู hopper และปะเก็น', 'Hopper door with gasket'), explode: [0.45, -0.02, 1.15], noCut: false,
    func: T('ทางเข้าถึงจากภายนอกเพื่อเคลียร์ cone และดูกรวยกันกระแสวน ปะเก็นที่เสียตรงนี้ปล่อยให้อากาศรั่วเข้าใต้ cyclone', 'Access from outside for clearing the cone and looking at the vortex breaker. A bad gasket here lets air in below the cyclone.'), funcRef: T('จัดโดยผู้จัดทำ; ผลของการรั่ว: ' + PE + 'p. 17-34', 'Arranged by the author; effect of a leak: ' + PE + 'p. 17-34'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.doorGeo(T3), M_.door), at(T3, G.gasketGeo(T3), M_.gasket)); } },
  { id: 'breaker', tag: '10', name: T('กรวยกันกระแสวน (vortex breaker)', 'Vortex breaker'), explode: [-0.42, 0.02, 1.05],
    func: T('กรวยใต้ช่องออกฝุ่น หยุดปลายกระแสวนไม่ให้ลงไปถึงกองฝุ่น ฝุ่นตกผ่านวงแหวนรอบกรวย', 'A cone just under the dust outlet. It stops the tip of the vortex before it reaches the heap of dust; the dust falls through the ring around it.'), funcRef: same(RH + 'p. 258; ' + SC + 'p. 30'), dimRef: VIS,
    build(T3) { return at(T3, G.breakerGeo(T3), mats(T3).brk); } },
  { id: 'level', tag: '11', name: T('หัววัดระดับฝุ่น', 'Level probe'), explode: [-0.35, -0.02, 0.75], noCut: true,
    func: T('แจ้งเมื่อฝุ่นสูงถึงขีดจำกัดและสั่งวาล์วโรตารีให้ถ่ายฝุ่นออก ในภาพอยู่ต่ำกว่าช่องออกฝุ่นหนึ่งเท่าของเส้นผ่านศูนย์กลางพอดี', 'Reports when the dust reaches the limit and starts the rotary valve. In the model it sits exactly one cyclone diameter below the dust outlet.'), funcRef: same(SC + 'p. 30; ' + RH + 'p. 258'), dimRef: T('ตำแหน่ง 420 mm ใต้ช่องออกฝุ่น จากเกณฑ์ของ ' + RH + 'p. 258 รูปร่างเชิงภาพ', '420 mm below the dust outlet, from the rule in ' + RH + 'p. 258; shape visual'),
    build(T3) { return at(T3, G.probeGeo(T3), mats(T3).probe); } },
  { id: 'valve', tag: '12', name: T('เรือนวาล์วโรตารี', 'Rotary valve housing'), explode: [0, -0.05, 0.75],
    func: T('ปล่อยฝุ่นออกแต่กันอากาศไม่ให้เข้า ทำงานเหมือนประตูหมุนของโรงแรม แผ่นปิดปลายปรับชิดได้เพื่อลดการรั่ว วาล์วแบบนี้ยังกั้นเปลวไฟระหว่างถังได้ ถ้ามีใบชิดผนังข้างละสองใบ ช่องว่างไม่เกิน 0.2 mm และใบเป็นโลหะ', 'Lets dust out and keeps air from getting in, like the revolving door of a hotel. The end plates can be set closer to reduce leakage. Such a valve can also stop a flame if two vanes are engaged on each side, the gap is 0.2 mm or less and the vanes are of metal.'), funcRef: same(SC + 'pp. 28–30; ' + CC + 'p. 302'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.valveGeo(T3, X), M_.valve), at(T3, G.endGeo(T3, X, -1), M_.endc)); } },
  { id: 'endcover', tag: '13', name: T('ฝาหน้าและ bearing ของวาล์ว', 'Front cover and bearing of the valve'), explode: [0.45, -0.05, 1.05], noCut: false,
    func: T('แบกปลายเพลาและปิดปลายห้องวาล์ว ถอดออกได้เพื่อดึง rotor bearing ที่ฝืดร้อนได้จนจุดฝุ่นติดไฟ จึงต้องตรวจ', 'Carries the shaft end and closes the chamber; it comes off so that the rotor can be drawn out. A bearing that rubs can get hot enough to ignite dust, so it has to be checked.'), funcRef: T(CC + 'p. 302; การถอดจัดโดยผู้จัดทำ', CC + 'p. 302; removal arranged by the author'), dimRef: VIS,
    build(T3) { return at(T3, G.endGeo(T3, X, 1), mats(T3).endc); } },
  { id: 'rotor', tag: '14', name: T('Rotor แปดใบ', 'Rotor with eight vanes'), explode: [-0.42, -0.02, 1.05], noCut: true,
    func: T('หมุนช้า ๆ ช่องระหว่างใบรับฝุ่นด้านบนและเททิ้งด้านล่าง ไม่มีจังหวะใดที่มีทางเปิดตรงจากบนลงล่าง', 'Turns slowly. The pockets between the vanes fill at the top and empty at the bottom. At no moment is there an open path straight through.'), funcRef: same(SC + 'p. 29'), dimRef: T('จำนวนใบและขนาดเลือกโดยผู้จัดทำ', 'Number of vanes and size chosen by the author'),
    build(T3) { const g = group(T3, LIVE.rot = at(T3, G.rotorGeo(T3), mats(T3).rotor)); g.position.set(X, Y.v, 0); return group(T3, g); } },
  { id: 'tips', tag: '15', name: T('ซีลปลายใบ', 'Tip seals'), explode: [-0.42, -0.34, 1.05], noCut: true,
    func: T('แถบที่เปลี่ยนได้ปิดช่องระหว่างใบกับเรือน เมื่อสึกอากาศจะรั่วขึ้นไปที่ hopper ต้องตรวจและปรับเป็นระยะ ซึ่งมักถูกละเลย', 'Replaceable strips that close the gap between vane and housing. When they wear, air leaks up into the hopper. They need regular checks and adjustment, which are often neglected.'), funcRef: same(SC + 'pp. 29–30'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), g = group(T3, LIVE.tip = at(T3, G.tipGeo(T3), M_.tips)); g.position.set(X, Y.v, 0); return group(T3, g); } },
  { id: 'drive', tag: '16', name: T('ชุดขับวาล์ว', 'Valve drive'), explode: [0, -0.05, 0.25], noCut: true,
    func: T('มอเตอร์กับชุดเฟืองทดหมุน rotor ช้า ๆ ด้วยแรงบิดสูง วาล์วจึงตัดนิ้วได้ ต้องล็อกก่อนเข้าใกล้ใบ', 'A motor with reduction gear turns the rotor slowly with a high torque. The valve can therefore cut off a finger and must be locked before anyone reaches the vanes.'), funcRef: T(SC + 'p. 29; คำเตือนเพิ่มโดยผู้จัดทำ', SC + 'p. 29; warning added by the author'), dimRef: VIS,
    build(T3) { return at(T3, G.driveGeo(T3, X), mats(T3).drive); } },
  { id: 'sleeve', tag: '17', name: T('ท่ออ่อนใต้วาล์ว', 'Flexible sleeve'), explode: [0.45, -0.18, 1.05],
    func: T('ต่อวาล์วกับถังฝุ่นแบบกันฝุ่นและถอดถังได้ ท่ออ่อนไม่นับเป็นทางต่อสายดิน ต้องมีสายต่อข้าม', 'Joins the valve and the drum dust-tight and lets the drum be taken away. A flexible sleeve does not count as a ground connection; it needs a strap across.'), funcRef: T(NF + '§8.8.3, p. 77-28; การจัดวางโดยผู้จัดทำ', NF + '§8.8.3, p. 77-28; arrangement by the author'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.sleeveGeo(T3, X), M_.sleeve), at(T3, G.clampGeo(T3, X), M_.clamp)); } },
  { id: 'drums', tag: '18', name: T('ถังรับฝุ่น', 'Dust drum'), explode: [0, 0, 1.05],
    func: T(`รับฝุ่นที่เก็บได้ ที่ภาระของโจทย์และฝุ่นเข้า ${DEF.load} g/m³ (ค่าของผู้จัดทำ) แต่ละถังได้ราว ${f1((LIVE0.feed - LIVE0.lost) / 4)} kg/h ถังต้องรับได้ทัน ไม่เช่นนั้นฝุ่นย้อนขึ้นไปเต็ม cyclone`, `Receives the collected dust. At the load of the example and ${DEF.load} g/m³ of dust in the gas (author’s value) each drum gets about ${f1((LIVE0.feed - LIVE0.lost) / 4)} kg/h. There must be enough capacity, or the dust backs up into the cyclone.`), funcRef: T(SC + 'pp. 28–29; ' + PE + 'p. 17-34; ตัวเลขคำนวณโดยผู้จัดทำ', SC + 'pp. 28–29; ' + PE + 'p. 17-34; figure calculated by the author'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); LIVE.dD = at(T3, G.drumDust(T3), M_.dust); return group(T3, at(T3, G.drumGeo(T3, X), M_.drum), LIVE.dD); } },
  { id: 'bond', tag: '19', name: T('สายต่อฝากและสายดิน', 'Bonding straps and ground'), explode: [0.25, 0, 0.75], noCut: true, noShadow: true,
    func: T('ฝุ่นที่ไหลในท่อทำให้เกิดประจุไฟฟ้าสถิต สายทองแดงต่อทุกชิ้นเข้าด้วยกันและลงดิน ข้ามท่ออ่อนและปะเก็น จึงไม่มีชิ้นใดสะสมประจุจนเกิดประกายไฟ', 'Dust moving through ducts produces static electricity. Copper straps connect every piece with the next and with the ground, across the sleeve and the gaskets, so that no piece can store a charge and give a spark.'), funcRef: same(NF + '§8.6.1–8.6.2, p. 77-27; ' + CC + 'p. 291'), dimRef: VIS,
    build(T3) { return at(T3, G.strapGeo(T3), mats(T3).strap); } },
  { id: 'others', tag: '20', name: T('Cyclone อีกสามตัว', 'The other three cyclones'), explode: [0, 0, -0.5], noCut: true,
    func: T('ขนาดเดียวกันและต่อขนานกัน ถ้าใช้ตัวเดียวขนาด 0.84 m ฝุ่นละเอียดจะหลุดไปมากกว่า โจทย์จึงแบ่งก๊าซเป็นสี่ส่วน ส่วนละ 1,000 m³/h cyclone ที่เล็กกว่าเก็บฝุ่นละเอียดได้ดีกว่าที่ความดันตกเท่ากัน', 'Same size, connected in parallel. A single one of 0.84 m would let more fine dust pass, so the example divides the gas into four streams of 1,000 m³/h. At the same pressure drop, a smaller cyclone collects finer dust.'), funcRef: same(TW + 'pp. 771–772; ' + RH + 'p. 259'), dimRef: T('เหมือนตัวที่แสดงรายละเอียด', 'As the one shown in detail'),
    build(T3) { const M_ = mats(T3); LIVE.oth = [0, 2, 3].map(i => group(T3, at(T3, G.otherGeo(T3, XC[i]), M_.other), at(T3, G.otherLow(T3, XC[i]), M_.other2), at(T3, G.sleeveGeo(T3, XC[i]), M_.sleeve))); return group(T3, ...LIVE.oth); } },
  { id: 'headin', tag: '21', name: T('ท่อรวมก๊าซเข้า', 'Inlet header'), explode: [0, 0.42, -1.0], noCut: true,
    func: T('แบ่งก๊าซและฝุ่นให้ทั้งสี่ตัว ถ้าแบ่งไม่เท่ากัน บางตัวจะอุดตันหรือมีก๊าซไหลย้อน ประโยชน์ของการใช้หลายตัวก็หายไป', 'Shares gas and dust between the four. If the shares are uneven, some cyclones block or let gas flow back, and the advantage of using several is lost.'), funcRef: same(SV + 'p. 36'), dimRef: VIS,
    build(T3) { return at(T3, G.headInGeo(T3), mats(T3).headI); } },
  { id: 'headout', tag: '22', name: T('ท่อรวมก๊าซออก', 'Outlet header'), explode: [0, 0.42, -0.6], noCut: true,
    func: T('รวมก๊าซจากทั้งสี่ตัวส่งไปพัดลม ก๊าซนี้ยังมีฝุ่นละเอียดเหลืออยู่ ถ้าขีดจำกัดของโรงงานต่ำกว่านี้ ต้องมีเครื่องดักฝุ่นขั้นที่สอง ซึ่งไม่ได้วาดไว้', 'Collects the gas of all four and leads it to the fan. It still carries fine dust. Where the limits of the site are stricter, a second collector follows; it is not drawn.'), funcRef: same(SC + 'pp. 19, 23'), dimRef: VIS,
    build(T3) { return at(T3, G.headOutGeo(T3), mats(T3).headO); } },
  { id: 'fan', tag: '23', name: T('พัดลมดูด', 'Induced-draught fan'), explode: [-0.7, 0, 0.2],
    func: T('อยู่หลัง cyclone จึงเจอฝุ่นน้อยและไม่ตีฝุ่นให้ละเอียดลง แต่ทำให้ใน cyclone มีความดันต่ำกว่าบรรยากาศ รอยรั่วทุกจุดจึงดูดอากาศเข้า ต้องใช้วาล์วโรตารีถ่ายฝุ่น', 'Stands after the cyclones, so it meets little dust and does not grind the dust finer. It puts the cyclones below atmospheric pressure, so every leak draws air in, and a rotary valve is needed to take the dust out.'), funcRef: same(SC + 'pp. 20–21'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), g = group(T3, LIVE.fw = at(T3, G.wheelFan(T3), M_.wheel)); g.position.set(FAN.x, FAN.y, 0); return group(T3, at(T3, G.fanGeo(T3), M_.fan), g, at(T3, G.fanFeet(T3), M_.frame)); } },
  { id: 'motor', tag: '24', name: T('มอเตอร์พัดลม', 'Fan motor'), explode: [-1.15, 0, 0.75], noCut: true,
    func: T('ขับใบพัดลม ต้องตัดไฟและล็อกก่อนเปิดส่วนใดของเครื่อง', 'Drives the fan wheel. It has to be isolated and locked before any part of the plant is opened.'), funcRef: same('29 CFR 1910.147(d)(3)–(4), p. 493'), dimRef: VIS,
    build(T3) { return at(T3, G.motorGeo(T3), mats(T3).motor); } },
  { id: 'stack', tag: '25', name: T('ปล่อง', 'Stack'), explode: [-0.7, 0.55, 0], noCut: true,
    func: T('ปล่อยก๊าซที่ผ่านพัดลมแล้ว ก๊าซนี้คือไนโตรเจน จึงต้องปล่อยในที่โล่งและห่างจากคน', 'Releases the gas behind the fan. The gas is nitrogen, so it must go to the open air, away from people.'), funcRef: T(CC + 'p. 542 (อันตรายของไนโตรเจน); ตำแหน่งจัดโดยผู้จัดทำ', CC + 'p. 542 (hazard of nitrogen); position by the author'), dimRef: VIS,
    build(T3) { return at(T3, G.stackGeo(T3), mats(T3).stack); } },
  { id: 'gauge', tag: '26', name: T('เกจวัดความดันตก', 'Pressure-drop gauge'), explode: [0, 0, 1.3], noCut: true,
    func: T(`วัดความต่างความดันระหว่างก๊าซเข้ากับก๊าซออก เป็นเครื่องวัดที่บอกสภาพของ cyclone ได้ดีที่สุด ที่ภาระของโจทย์คำนวณได้ ${f1(LIVE0.A.dp)} mbar ช่วงที่แนะนำทั่วไปคือ 5–15 mbar`, `Measures the difference between inlet and outlet pressure, the best single sign of how a cyclone is doing. At the load of the example it calculates to ${f1(LIVE0.A.dp)} mbar. The usual recommended range is 5–15 mbar.`), funcRef: T(RH + 'pp. 256, 258; ข้อที่ว่าบอกสภาพได้ดีที่สุดเป็นความเห็นของผู้จัดทำ', RH + 'pp. 256, 258; that it is the best single sign is the author’s judgement'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), g = G.gaugeGeo(T3); LIVE.nd = at(T3, G.boxG(T3, 0.006, 0.052, 0.004, [0, 0.022, 0]), M_.red, [0, 1.75, -0.274]); return group(T3, at(T3, g.body, M_.gate), at(T3, g.face, M_.face), at(T3, g.lines, M_.line), LIVE.nd); } },
  { id: 'gate', tag: '27', name: T('Slide gate ของท่อเข้า', 'Inlet slide gate'), explode: [0.5, 0, -0.5], noCut: true,
    func: T('ปิดกั้นก๊าซจากหน่วยผลิต ล็อกได้ แต่ตัวเดียวอาจรั่ว จึงใช้ร่วมกับ blind', 'Shuts off the gas from the process and can be locked. By itself it may leak, so it is used together with the blind.'), funcRef: T('29 CFR 1910.147(d)(3)–(4), p. 493; จัดโดยผู้จัดทำ', '29 CFR 1910.147(d)(3)–(4), p. 493; arranged by the author'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.gateGeo(T3), M_.gate), LIVE.gs = group(T3, at(T3, G.stemGeo(T3), M_.gate), at(T3, G.wheelGeo(T3), M_.hand))); } },
  { id: 'blind', tag: '28', name: T('Blind แบบ figure-8', 'Figure-8 blind'), explode: [0.9, 0, 0], noCut: true,
    func: T('แผ่นสองด้าน ด้านหนึ่งโปร่งและอีกด้านทึบ พลิกให้ด้านทึบขวางท่อเพื่อตัดแยกไนโตรเจนจริง และมองจากภายนอกรู้ได้ทันทีว่าท่อเปิดหรือปิด', 'A plate with an open and a solid half. With the solid half in the duct the nitrogen is truly isolated, and anyone can see from outside whether the duct is open or closed.'), funcRef: T('29 CFR 1910.147(d)(3), p. 493; จัดโดยผู้จัดทำ', '29 CFR 1910.147(d)(3), p. 493; arranged by the author'), dimRef: VIS,
    build(T3) { LIVE.bl = at(T3, G.blindGeo(T3), mats(T3).blind, [XR, YF, ZBL]); return group(T3, LIVE.bl); } },
  { id: 'vent', tag: '29', name: T('จุดระบายระหว่าง gate กับ blind', 'Vent between gate and blind'), explode: [0.6, 0.4, -0.2], noCut: true,
    func: T('ปล่อยก๊าซที่รั่วผ่าน gate ทิ้ง ช่วงท่อนี้จึงไม่มีความดันขณะพลิก blind และตลอดงาน', 'Lets off gas that leaks past the gate, so that this length of duct holds no pressure while the blind is turned and during the whole job.'), funcRef: T('29 CFR 1910.147(d)(5), p. 493; จัดโดยผู้จัดทำ', '29 CFR 1910.147(d)(5), p. 493; arranged by the author'), dimRef: VIS,
    build(T3) { LIVE.vl = at(T3, G.ventLever(T3), mats(T3).hand, [XR, YF + G.RD + 0.135, (ZBL + ZG) / 2 + 0.02]); return group(T3, at(T3, G.ventGeo(T3), mats(T3).gate), LIVE.vl); } },
  { id: 'port', tag: '30', name: T('ช่องลมสำหรับระบายอากาศ', 'Air port for ventilation'), explode: [0.6, 0.42, -0.7], noCut: true,
    func: T('ช่องมีฝาปิดหลัง blind ใช้ต่อเครื่องเป่าลมเพื่อไล่ไนโตรเจนและทำให้เย็นก่อนเปิดเครื่อง', 'A capped opening behind the blind. A blower is connected here to drive out the nitrogen and to cool the metal before the plant is opened.'), funcRef: T(CC + 'pp. 542–543 (ไนโตรเจนค้าง); จัดโดยผู้จัดทำ', CC + 'pp. 542–543 (nitrogen left behind); arranged by the author'), dimRef: VIS,
    build(T3) { return at(T3, G.portGeo(T3), mats(T3).port); } },
  { id: 'portcap', tag: '31', name: T('ฝาช่องลม', 'Cap of the air port'), explode: [1.0, 0.42, -0.7], noCut: true,
    func: T('ปิดช่องลมให้แน่นขณะเดินเครื่อง ถ้ารั่ว อากาศจะเข้าท่อก๊าซ', 'Closes the air port tightly in operation. If it leaks, air gets into the gas duct.'), funcRef: T('จัดโดยผู้จัดทำ', 'Arranged by the author'), dimRef: VIS,
    build(T3) { return at(T3, G.portCap(T3), mats(T3).cap); } },
  { id: 'switch', tag: '32', name: T('สวิตช์ตัดตอนพัดลมและวาล์ว', 'Disconnect switches of fan and valves'), explode: [-0.2, 0, 0.8], noCut: true,
    func: T('ตัดไฟของพัดลม (ซ้าย) และของวาล์วโรตารีทั้งสี่ (ขวา) แต่ละคนที่ทำงานใส่กุญแจและป้ายของตนเอง', 'Cut the power of the fan (left) and of the four rotary valves (right). Each person at work fits their own lock and tag.'), funcRef: same('29 CFR 1910.147(d)(3)–(4), p. 493'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), g = G.switchGeo(T3); LIVE.sw = [-1, 1].map(s => at(T3, G.boxG(T3, 0.018, 0.085, 0.022, [0, 0, 0]), M_.hand, [SW[0] + s * 0.10, SW[1] + 0.03, SW[2] + 0.088])); return group(T3, at(T3, g.box, M_.panel), at(T3, g.face, M_.sw), at(T3, g.plate, M_.face), ...LIVE.sw); } },
  { id: 'frame', tag: '33', name: T('โครงรองรับ', 'Support frame'), explode: [0, 0, -1.0], noCut: true,
    func: T('ตั้งแกน cyclone ให้ดิ่ง กระแสวนที่เอียงดูดฝุ่นขึ้นท่อออกได้', 'Holds the cyclones upright. A vortex that leans to one side can suck dust into the outlet tube.'), funcRef: same(SC + 'p. 30'), dimRef: VIS,
    build(T3) { return at(T3, G.frameGeo(T3), mats(T3).frame); } },
  { id: 'highrate', tag: '34', name: T('เทียบ: cyclone แบบ high-rate', 'For comparison: high-rate cyclone'), explode: [0.5, 0, 0.3],
    func: T(`แบบที่สองของ Stairmand ช่องเข้ากว้างกว่าและโอบรอบ barrel 360° ท่อออกก็กว้างกว่า ตัวนี้วาดตามสเกลเดียวกัน ขนาด ${Math.round(HR.D * 1000)} mm รับก๊าซ 1,000 m³/h ที่ 15 m/s ได้เท่ากับตัวใหญ่ด้านซ้ายหนึ่งตัว แลกกับการเก็บฝุ่นละเอียดได้น้อยกว่า ไม่ได้ต่อกับเครื่องนี้`, `Stairmand’s second design. Its inlet is wider and wraps round the barrel by 360°, and its outlet is wider too. Drawn to the same scale: with ${Math.round(HR.D * 1000)} mm it takes 1,000 m³/h at 15 m/s, about what one of the larger ones on the left takes. In return it collects less fine dust. It is not connected to this plant.`), funcRef: T(TW + 'Fig. 18.32b, p. 768; ' + RH + 'p. 257; ขนาดคำนวณโดยผู้จัดทำ', TW + 'Fig. 18.32b, p. 768; ' + RH + 'p. 257; size calculated by the author'),
    dimRef: T('สัดส่วนจาก ' + TW + 'Fig. 18.32b, p. 768 hopper และขาตั้งเชิงภาพ', 'Proportions from ' + TW + 'Fig. 18.32b, p. 768; hopper and stand visual'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.hrGeo(T3), M_.hr), at(T3, G.hrStand(T3), M_.frame)); } },
  { id: 'job', tag: '', name: T('อุปกรณ์งานภาคสนาม', 'Equipment for the field job'), explode: [0, 0, 0], noCut: true, noShadow: true,
    func: T('ใช้เฉพาะในงานภาคสนาม ผ้าใบกั้นฝุ่น เครื่องดูดฝุ่น ด้ามยาว และเครื่องเป่าลม', 'Used only in the field job: tarpaulins, vacuum cleaner, long pole and blower.'), funcRef: T(CC + 'pp. 541–542; ด้ามยาวและเครื่องเป่าลมเพิ่มโดยผู้จัดทำ', CC + 'pp. 541–542; pole and blower added by the author'), dimRef: VIS,
    build(T3) { const M_ = mats(T3); LIVE.sheet = hide(at(T3, G.sheetGeo(T3), M_.sheet)); LIVE.vac = hide(group(T3, at(T3, G.vacGeo(T3), M_.job), at(T3, G.vacHose(T3), M_.hose))); LIVE.pole = hide(at(T3, G.poleGeo(T3), M_.pole)); LIVE.blow = hide(at(T3, G.blowGeo(T3), M_.job)); return group(T3, LIVE.sheet, LIVE.vac, LIVE.pole, LIVE.blow); } },
];
const faults = mkFaults(LIVE);

// ---------- flow paths ----------
const GAS = 0x0284c7, CLN = 0x16a34a, spir = (x, r0, y0, r1, y1, n, a0 = 0) => { const p = [], m = Math.round(n * 14); for (let i = 0; i <= m; i++) { const u = i / m, a = a0 + u * n * 2 * Math.PI, r = r0 + (r1 - r0) * u; p.push([x + r * Math.cos(a), y0 + (y1 - y0) * u, r * Math.sin(a)]); } return p; };   // a from +x towards +z, the sense given by the inlet
const RW = y => y >= Y.c1 ? R : RB + (R - RB) * (y - Y.c0) / (Y.c1 - Y.c0);
const down = [...spir(X, R - 0.045, YI, R - 0.045, Y.c1, 2.4), ...spir(X, R - 0.050, Y.c1, RB - 0.012, Y.c0 + 0.12, 3.2, 2.4 * 2 * Math.PI).slice(1)], up = spir(X, 0.030, Y.c0 + 0.14, 0.070, Y.el - 0.12, 7);
const IN = x => [[XR, YF, G.ZE], [XR, YF, ZG], [XR, YF, ZBL], [XR, YF, ZIN - 0.05], [XR, YF + 0.5, ZIN], [XR, YI - 0.5, ZIN], [XR - 0.08, YI, ZIN], ...(x < 1 ? [[1.55, YI, ZIN]] : []), [x + 0.35, YI, ZIN], [x + 0.17, YI, ZIN + 0.12], [x + 0.17, YI, -0.5], [x + 0.17, YI, -0.02]];
const OUT = x => [[x, Y.el - 0.10, 0], [x, Y.el, -0.08], [x, Y.el, -0.5], [x - 0.12, Y.el, ZOUT], [-1.9, Y.el, ZOUT], [FAN.x + 0.1, Y.el, ZOUT], [FAN.x, Y.el - 0.2, ZOUT], [FAN.x, 2.4, ZOUT], [FAN.x, FAN.y + 0.1, ZOUT], [FAN.x, FAN.y, ZOUT + 0.12], [FAN.x, FAN.y, -0.12]];
const XS = FAN.x - FAN.r * 1.67 + 0.13;
const PATHS = [
  { color: GAS, n: 90, pts: [...IN(X), ...down] }, { color: CLN, n: 60, pts: up }, { color: CLN, n: 60, pts: OUT(X) },
  ...[0, 2, 3].flatMap(i => [{ color: GAS, n: 40, pts: IN(XC[i]) }, { color: CLN, n: 40, pts: OUT(XC[i]) }]),
  { color: CLN, n: 26, pts: [...spir(FAN.x, 0.14, FAN.y, 0.42, FAN.y, 0.5).map(([x, y, z]) => [x, FAN.y - z, 0]), [XS, FAN.y + 0.6, 0], [XS, FAN.y + 1.4, 0], [XS, FAN.y + 2.72, 0]] },
];

// ---------- performance panel ----------
const P = { ...DEF, tab: 'live' };
const fmt = v => Math.abs(v) >= 1000 ? num(v) : Math.abs(v) >= 100 ? v.toFixed(1) : +v.toPrecision(4) + '';
const FIX = T('คงที่', 'fixed'), AUR = T('ช่วงเป็นของผู้จัดทำ', 'range by the author'), src = s => T(s + ' ' + AUR.th, s + '; ' + AUR.en), INPUTS = [
  { sym: T('แบบของ cyclone', 'Design of the cyclone'), unit: '–', def: 'high-efficiency', range: 'high-efficiency · high-rate', src: same(TW + 'Fig. 18.32, p. 768') },
  { sym: T('อัตราการไหลของก๊าซ (ที่อุณหภูมิใช้งาน)', 'Gas flow (at working temperature)'), unit: 'm³/h', def: '4,000', range: '1,000–12,000', src: src(TW + 'p. 771') },
  { sym: T('จำนวน cyclone', 'Number of cyclones'), unit: '–', def: '4', range: '1–8', src: src(TW + 'p. 772') },
  { sym: T('เส้นผ่านศูนย์กลาง', 'Diameter'), unit: 'm', def: '0.42', range: '0.20–1.00', src: src(TW + 'p. 772') },
  { sym: T('อุณหภูมิก๊าซ', 'Gas temperature'), unit: '°C', def: '150', range: '20–400', src: src(TW + 'p. 771') },
  { sym: T('ความหนาแน่นของฝุ่น', 'Density of the dust'), unit: 'kg/m³', def: '2,500', range: '500–5,000', src: src(TW + 'p. 771') },
  { sym: T('ขนาดฝุ่น: ตัวคูณทุกช่วง', 'Dust size: factor on every class'), unit: '–', def: '1', range: '0.5 · 1 · 2', src: T('1 คือการกระจายของโจทย์ ' + TW + 'p. 771 อีกสองค่าเป็นของผู้จัดทำ', '1 is the distribution of the example, ' + TW + 'p. 771; the other two by the author') },
  { sym: T('ฝุ่นในก๊าซเข้า', 'Dust in the incoming gas'), unit: 'g/m³', def: '5', range: '0.5–50', src: T('ผู้จัดทำ โจทย์ไม่ได้ให้ค่านี้ ใช้คิดปริมาณฝุ่นเท่านั้น ไม่มีผลต่อประสิทธิภาพ', 'Author; the example gives none. Used only for the amounts of dust, not for the efficiency') },
  { sym: T('การไหลไม่เท่ากันระหว่าง cyclone', 'Uneven flow between the cyclones'), unit: '± %', def: '0', range: '0–50', src: T('ผู้จัดทำ กระจายเป็นขั้นเท่ากันจากมากสุดถึงน้อยสุด ฝุ่นแบ่งตามก๊าซ', 'Author; even steps from the highest to the lowest, dust shared like the gas') },
  { sym: T('ความหนาแน่นของก๊าซ', 'Density of the gas'), unit: 'kg/m³', def: f2(LIVE0.rho), range: FIX, src: T(TW + 'p. 772 ไนโตรเจน 1 atm ก๊าซอุดมคติ', TW + 'p. 772, nitrogen at 1 atm, ideal gas') },
  { sym: T('ความหนืดของก๊าซ', 'Viscosity of the gas'), unit: 'mN s/m²', def: '0.023', range: FIX, src: T('0.023 ที่ 150 °C จาก ' + TW + 'p. 772 และ 0.018 ที่ 20 °C (อากาศ) จาก p. 769 อุณหภูมิอื่นใช้กฎกำลังผ่านสองจุดนี้ (ผู้จัดทำ)', '0.023 at 150 °C from ' + TW + 'p. 772 and 0.018 at 20 °C (air) from p. 769; other temperatures by a power law through these two (author)') },
  { sym: T('เส้นประสิทธิภาพมาตรฐาน', 'Standard efficiency curves'), unit: '%', def: 'Fig. 18.33a, b', range: FIX, src: T(TW + 'p. 769 อ่านจากเส้นที่วาดในหนังสือ ที่ cyclone 203 mm ก๊าซ 223 หรือ 669 m³/h ผลต่างความหนาแน่น 2,000 kg/m³', TW + 'p. 769, read from the drawn lines; cyclone of 203 mm, 223 or 669 m³/h, density difference 2,000 kg/m³') },
  { sym: T('ตัวประกอบ φ และ f_c', 'Factor φ and f_c'), unit: '–', def: 'Fig. 18.35 · 0.005', range: FIX, src: same(TW + 'pp. 770–771') },
  { sym: T('วิธีที่สอง: Eu · Stk₅₀ แบบ high-efficiency', 'Second method: Eu · Stk₅₀, high-efficiency'), unit: '–', def: '320 · 1.4 × 10⁻⁴', range: FIX, src: T(RH + 'Fig. 9.5, p. 255 (' + SV + 'Table 3.1, p. 38 ให้ 1.2 × 10⁻⁴)', RH + 'Fig. 9.5, p. 255 (' + SV + 'Table 3.1, p. 38 gives 1.2 × 10⁻⁴)') },
  { sym: T('วิธีที่สอง: Eu · Stk₅₀ แบบ high-rate', 'Second method: Eu · Stk₅₀, high-rate'), unit: '–', def: '46 · 6 × 10⁻³', range: FIX, src: T(RH + 'Fig. 9.5, p. 255 รูปนั้นให้ช่องออกฝุ่น 0.575 D ส่วนโมเดลใช้ 0.375 D จาก ' + TW + 'Fig. 18.32b, p. 768', RH + 'Fig. 9.5, p. 255. That figure has a dust outlet of 0.575 D; the model uses 0.375 D from ' + TW + 'Fig. 18.32b, p. 768') },
];
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span')); return i;
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'การเก็บฝุ่นและความดันตก (คำนวณสด)' : 'Dust collected and pressure drop (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
function row(panel, items) { const d = document.createElement('div'); d.className = 'eq-tabs'; items.forEach(([t, on, f]) => { const b = document.createElement('button'); b.className = 'eq-tab' + (on ? ' on' : ''); b.textContent = t; b.onclick = f; d.appendChild(b); }); panel.appendChild(d); }
function liveTab(panel, api) {
  const th = api.lang === 'th', L = M.LIM; if (api.S.explodeTarget) api.ui.setExplode(0);
  const set = v => () => { Object.assign(P, v); api.rerenderPanel(); };
  row(panel, [[th ? 'ตามโจทย์' : 'The example', {}], [th ? 'ตัวเดียว 0.84 m' : 'One of 0.84 m', { N: 1, D: 0.84 }], [th ? 'ภาระครึ่งเดียว' : 'Half load', { Q: 2000 }], [th ? 'ภาระสองเท่า' : 'Double load', { Q: 8000 }], [th ? 'ฝุ่นละเอียด' : 'Fine dust', { mix: 0.5 }], [th ? 'ไหลไม่เท่ากัน' : 'Uneven flow', { un: 0.3 }]].map(([t, v]) => [t, false, set({ ...DEF, ...v })]));
  row(panel, [['High-efficiency', P.kind === 'HE', set({ kind: 'HE' })], ['High-rate', P.kind === 'HR', set({ kind: 'HR' })]]);
  row(panel, [[th ? 'ฝุ่นละเอียด ½×' : 'Fine dust ½×', P.mix === 0.5, set({ mix: 0.5 })], [th ? 'ฝุ่นของโจทย์' : 'Dust of the example', P.mix === 1, set({ mix: 1 })], [th ? 'ฝุ่นหยาบ 2×' : 'Coarse dust 2×', P.mix === 2, set({ mix: 2 })]]);
  const c = document.createElement('div'), c2 = document.createElement('div'), out = document.createElement('div'), out2 = document.createElement('div'), cv = document.createElement('canvas'); c.className = c2.className = 'eq-ctl'; cv.className = 'eq-chart';
  const add = (box_, a, b, k, lo, hi, s, f, u = 1) => ctl(box_, th ? a : b, Math.round(P[k] * u * 1e6) / 1e6, lo, hi, s, f, v => { P[k] = v / u; upd(); });
  panel.append(c, out, cv); panel.insertAdjacentHTML('beforeend', `<h3>${th ? 'ส่วนที่ผู้จัดทำเพิ่ม: วิธีที่สองและการไหลไม่เท่ากัน' : 'Added by the author: second method and uneven flow'}</h3>`); panel.append(c2, out2);
  add(c, 'ก๊าซทั้งหมด', 'Total gas flow', 'Q', 1000, 12000, 100, v => num(v) + ' m³/h'); add(c, 'จำนวน cyclone', 'Number of cyclones', 'N', 1, 8, 1, v => v + ''); add(c, 'เส้นผ่านศูนย์กลาง', 'Diameter', 'D', 0.20, 1.00, 0.01, v => v.toFixed(2) + ' m');
  add(c, 'อุณหภูมิก๊าซ', 'Gas temperature', 'T', 20, 400, 5, v => v + ' °C'); add(c, 'ความหนาแน่นฝุ่น', 'Density of the dust', 'rhoS', 500, 5000, 50, v => num(v) + ' kg/m³'); add(c, 'ฝุ่นในก๊าซเข้า', 'Dust in the gas', 'load', 0.5, 50, 0.5, v => v.toFixed(1) + ' g/m³');
  add(c2, 'การไหลไม่เท่ากัน', 'Uneven flow', 'un', 0, 50, 1, v => '± ' + v + ' %', 100);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? `ส่วนบนใช้วิธีของ Stairmand ตาม Ex 18.2 ของ Towler & Sinnott (2022, pp. 767–773) โดยไม่ปัดเลขระหว่างทาง ใช้ช่องเข้ากว้าง 0.2 D และอัตราส่วน r_t/r_e = 1.60 ตามนิยามหน้า 770 จึงได้ ${f1(LIVE0.E)} % และ ${f1(LIVE0.A.dp)} mbar แทน 88.7 % และ 6.4 mbar ของหนังสือ เหตุผลทุกข้ออยู่ในแท็บตรวจกับตำรา สำหรับแบบ high-rate ผู้จัดทำอ่านอัตราส่วนนี้จากรูปได้ 1.83 ส่วนล่างใช้ Stokes number และ Euler number จาก Rhodes (2008, pp. 249, 253–255) รูปร่างของเส้นประสิทธิภาพในวิธีนี้ (สมการ 9.22) มาจาก cyclone อีกแบบหนึ่ง ความดันตกทั้งสองวิธีเป็นของก๊าซเปล่า เรื่องผลของฝุ่น แหล่งข้อมูลไม่ตรงกัน Towler (p. 770) ว่าความดันตกสูงขึ้น Svarovsky (p. 39) ว่าต่ำลง ไม่ได้คำนวณ: ฝุ่นที่ถูกพากลับขึ้นไปเมื่อก๊าซเร็วเกิน การจับตัวเป็นก้อน การรั่ว และการอุดตัน ผลจึงเป็นการประมาณสำหรับการเรียน`
    : `The upper part uses Stairmand’s method as in Ex 18.2 of Towler & Sinnott (2022, pp. 767–773), without rounding on the way. The inlet is 0.2 D wide and the ratio r_t/r_e is 1.60, as defined on p. 770. This gives ${f1(LIVE0.E)} % and ${f1(LIVE0.A.dp)} mbar instead of the 88.7 % and 6.4 mbar of the book; every reason is in the Book check. For the high-rate design the author read this ratio from the figure as 1.83. The lower part uses the Stokes and Euler numbers of Rhodes (2008, pp. 249, 253–255). The shape of its efficiency curve (Eq. 9.22) belongs to a cyclone of other proportions. Both pressure drops are for clean gas. On the effect of dust the sources disagree: Towler (p. 770) says the pressure drop rises, Svarovsky (p. 39) that it falls. Not calculated: dust picked up again when the gas is too fast, clumping, leaks and blockage. The result is an estimate for learning.`}</div>`);
  function upd() {
    const h = M.live(P), A = h.A, B = h.B, w = t => `<div class="eq-warnline">${t}</div>`, lo = A.u1 < L.u[0], hi = A.u1 > L.u[1], far = A.u1 > 2 * L.u[1] || A.u1 < L.u[0] / 2, cl = i => i ? `${h.row[i].b}–${h.row[i].a}` : `>${h.row[0].a}`;
    out.innerHTML = `<table class="eq-kv eq-nw">
      <tr><td><b>${th ? 'ฝุ่นที่เก็บได้' : 'Dust collected'}</b></td><td><b>${f1(h.E)} %${h.E >= E.need && !lo && !hi ? '\u00a0✓' : ''}</b></td></tr>
      <tr><td><b>${th ? 'ความดันตก' : 'Pressure drop'}</b></td><td><b>${f1(A.dp)} mbar</b></td></tr>
      <tr><td>${th ? 'ก๊าซต่อตัว' : 'Gas per cyclone'}</td><td>${num(h.q)} m³/h</td></tr>
      <tr><td>${th ? 'ความเร็วช่องเข้า · ท่อออก' : 'Velocity in the inlet · outlet tube'}</td><td>${f1(A.u1)} · ${f1(A.u2)} m/s</td></tr>
      <tr><td>${th ? 'เส้นผ่านศูนย์กลางสำหรับ 15 m/s' : 'Diameter for 15 m/s'}</td><td>${f2(h.D15)} m</td></tr>
      <tr><td>${th ? 'ตัวคูณขนาด (สมการ 18.23)' : 'Scaling factor (Eq. 18.23)'}</td><td>${f2(A.s)}</td></tr>
      <tr><td>${th ? 'ขนาดที่เก็บได้ครึ่งหนึ่ง' : 'Size collected by half'}</td><td>${f1(A.d50)} µm</td></tr>
      <tr><td>${th ? 'ฝุ่นเข้า · หลุดออก' : 'Dust in · lost'}</td><td>${h.feed.toFixed(1)} · ${f2(P.load * P.Q / 1000 * (1 - h.E / 100))} kg/h</td></tr></table>
      ${h.E < E.need ? w(th ? `เก็บได้ต่ำกว่าเป้าหมาย ${E.need} % ของโจทย์` : `Below the ${E.need} % asked for in the example.`) : ''}
      ${far ? w(th ? 'ความเร็วช่องเข้าห่างจากช่วงออกแบบเกินสองเท่า วิธีนี้ใช้ไม่ได้ที่นี่ ตัวเลขข้างบนไม่มีความหมาย ให้เปลี่ยนจำนวนหรือขนาดของ cyclone (เกณฑ์สองเท่าเป็นของผู้จัดทำ)' : 'The inlet velocity is more than a factor of two outside the design range. The method does not hold here and the figures above mean nothing. Change the number or the size of the cyclones. (The factor of two is the author’s limit.)') : ''}
      ${lo && !far ? w(th ? `ความเร็วช่องเข้าต่ำกว่า ${L.u[0]} m/s (Towler p. 770) กระแสวนอาจไม่เสถียร (Rhodes pp. 256–257) ผลคำนวณอาจดีเกินจริง` : `The inlet velocity is below ${L.u[0]} m/s (Towler p. 770). The vortex may be unstable (Rhodes pp. 256–257), and the result may be too good.`) : ''}
      ${hi && !far ? w(th ? `ความเร็วช่องเข้าเกิน ${L.u[1]} m/s (Towler p. 770) ก๊าซพาฝุ่นที่แยกแล้วกลับขึ้นไป (Rhodes p. 256) และผนังสึกเร็ว (Svarovsky p. 40) การคำนวณไม่รวมผลนี้ ค่าที่ได้จึงดีเกินจริง` : `The inlet velocity is above ${L.u[1]} m/s (Towler p. 770). The gas picks separated dust up again (Rhodes p. 256) and the wall wears fast (Svarovsky p. 40). The calculation leaves this out, so the result is too good.`) : ''}
      ${A.dp > L.dp[1] ? w(th ? 'ความดันตกเกิน 15 mbar ซึ่งเป็นขอบบนที่แนะนำสำหรับ cyclone ส่วนใหญ่ที่สภาวะแวดล้อม (Rhodes 2008, p. 256)' : 'The pressure drop is above 15 mbar, the upper end recommended for most cyclones at ambient conditions (Rhodes 2008, p. 256).') : ''}
      ${A.dp < L.dp[0] ? w(th ? 'ความดันตกต่ำกว่า 5 mbar ซึ่งเป็นขอบล่างที่แนะนำสำหรับ cyclone ส่วนใหญ่ที่สภาวะแวดล้อม ถ้าต่ำกว่ามาก cyclone จะเก็บฝุ่นได้แย่เพราะความเร็วต่ำ (Rhodes 2008, pp. 256–257)' + (P.T > 50 ? ' ก๊าซร้อนเบากว่า ความดันตกจึงต่ำลงด้วยเหตุนี้ส่วนหนึ่ง' : '') : 'The pressure drop is below 5 mbar, the lower end recommended for most cyclones at ambient conditions. Far below it a cyclone collects poorly because the velocity is low (Rhodes 2008, pp. 256–257).' + (P.T > 50 ? ' Hot gas is lighter, which explains part of a low value.' : '')) : ''}
      <h3>${th ? 'แต่ละช่วงขนาด' : 'Each size class'}</h3><table class="eq-kv eq-ro"><tr><td><b>µm</b></td><td><b>${th ? '% ในฝุ่น' : '% of dust'}</b></td><td><b>${th ? 'ที่ปรับแล้ว' : 'scaled'}</b></td><td><b>${th ? '% เก็บได้' : '% coll.'}</b></td><td><b>${th ? 'หลุด' : 'lost'}</b></td></tr>${h.row.map((q, i) => `<tr><td>${cl(i)}</td><td>${q.w}</td><td>${q.xs.toFixed(q.xs < 10 ? 2 : 1)}</td><td>${f1(q.e)}</td><td>${f2(q.out)}</td></tr>`).join('')}<tr><td><b>${th ? 'รวม' : 'Total'}</b></td><td><b>100</b></td><td></td><td><b>${f1(h.E)}</b></td><td><b>${f2(100 - h.E)}</b></td></tr></table>
      <div class="eq-src">${th ? 'ที่ปรับแล้ว = ขนาดกลางของช่วงหารด้วยตัวคูณ แล้วอ่าน % จากเส้นมาตรฐาน หลุด = kg ต่อฝุ่นเข้า 100 kg' : 'Scaled = middle of the class divided by the scaling factor; the % is then read from the standard curve. Lost = kg per 100 kg of dust fed.'}</div>`;
    const xm = 20, xs = Array.from({ length: 81 }, (_, i) => i / 80 * xm);
    api.drawChart(cv, { x: [0, xm], y: [0, 100], xLabel: th ? 'ขนาดอนุภาค, µm' : 'Particle size, µm', yLabel: th ? 'เก็บได้, %' : 'Collected, %', series: [{ pts: xs.map(x => [x, A.eta(x)]), color: '#0369a1', label: 'Stairmand' }, { pts: xs.map(x => [x, B.eta(x)]), color: '#c2410c', label: th ? 'วิธีที่สอง' : 'second method', dash: [6, 4] }], points: [{ x: Math.min(xm, A.d50), y: 50, color: '#0369a1', label: '' }, { x: Math.min(xm, B.x50), y: 50, color: '#c2410c', label: '' }] });
    const ev = h.each, xsum = Math.max(...ev.map(q => q.dp)), nsum = Math.min(...ev.map(q => q.dp));
    out2.innerHTML = `<table class="eq-kv eq-ro"><tr><td></td><td><b>Stairmand</b></td><td><b>Stokes, Euler</b></td></tr>
      <tr><td>${th ? 'ขนาดที่เก็บได้ครึ่งหนึ่ง' : 'Size collected by half'}, µm</td><td>${f2(A.d50)}</td><td>${f2(B.x50)}</td></tr><tr><td>${th ? 'เก็บได้ทั้งหมด' : 'Total collected'}, %</td><td>${f1(h.E)}</td><td>${f1(h.E2)}</td></tr><tr><td>${th ? 'ความดันตก' : 'Pressure drop'}, mbar</td><td>${f2(A.dp)}</td><td>${f2(B.dp)}</td></tr></table>
      <div class="eq-src">${th ? 'สองวิธีที่ยอมรับกันให้คำตอบไม่เท่ากัน ความต่างนี้บอกได้ว่าการประมาณแบบนี้ละเอียดแค่ไหน' : 'Two accepted methods give different answers. The gap shows how rough such an estimate is.'}</div>
      ${P.load > L.load ? w(th ? 'ฝุ่นเกิน 5 g/m³ ค่า Stokes และ Euler number อาจไม่คงที่แล้ว (Rhodes 2008, p. 254) ฝุ่นที่เข้มข้นมักเก็บได้ดีขึ้น' : 'Above 5 g/m³ the Stokes and Euler numbers may no longer be constant (Rhodes 2008, p. 254). Dense dust is usually collected better.') : ''}
      <h3>${th ? 'แต่ละ cyclone' : 'Each cyclone'}</h3><table class="eq-kv eq-ro"><tr><td><b>#</b></td><td><b>m³/h</b></td><td><b>m/s</b></td><td><b>mbar</b></td><td><b>${th ? '% เก็บได้' : '% coll.'}</b></td></tr>${ev.map((q, i) => `<tr><td>${i + 1}</td><td>${num(q.f * h.q)}</td><td>${f1(q.u)}</td><td>${f1(q.dp)}</td><td>${f1(q.E)}</td></tr>`).join('')}<tr><td><b>${th ? 'รวม' : 'All'}</b></td><td><b>${num(P.Q)}</b></td><td></td><td></td><td><b>${f1(h.Eu)}</b></td></tr></table>
      ${P.N < 2 && P.un > 0 ? w(th ? 'มีตัวเดียว จึงไม่มีการแบ่งไหล' : 'With one cyclone there is nothing to share.') : ''}
      ${P.N > 1 && P.un > 0 ? `<div class="eq-src">${th ? `ผลรวมเปลี่ยน ${(h.Eu - h.E >= 0 ? '+' : '−') + Math.abs(h.Eu - h.E).toFixed(2)} จุดเท่านั้น เพราะตัวที่ได้ก๊าซมากเก็บได้ดีขึ้นและชดเชยตัวที่ได้น้อย ที่น่าดูคือความดันตกซึ่งต่างกันตั้งแต่ ${f1(nsum)} ถึง ${f1(xsum)} mbar cyclone ที่ต่อขนานกันมีความดันตกรวมเท่ากัน การไหลจะต่างกันขนาดนี้ได้ก็ต่อเมื่อท่อหรือ cyclone บางตัวมีความต้านทานต่างไป เช่น อุดตัน แหล่งข้อมูลจึงเตือนเรื่องการอุดตันและไหลย้อน (Svarovsky 1981, p. 36) ซึ่งไม่ได้คำนวณที่นี่` : `The total changes by only ${(h.Eu - h.E >= 0 ? '+' : '−') + Math.abs(h.Eu - h.E).toFixed(2)} points, because a cyclone with more gas collects better and makes up for one with less. Look at the pressure drops instead: they run from ${f1(nsum)} to ${f1(xsum)} mbar. Cyclones in parallel share the same total pressure drop, so flows can differ this much only if a duct or a cyclone has another resistance, for example a blockage. This is why the sources warn of blocking and backflow (Svarovsky 1981, p. 36), which are not calculated here.`}</div>` : ''}
      ${P.N > 1 && P.un > 0 && (ev[0].u > L.u[1] || ev[ev.length - 1].u < L.u[0]) ? w(th ? 'ตัวที่ได้มากสุดหรือน้อยสุดอยู่นอกช่วง 9–27 m/s แล้ว' : 'The cyclone with the most or the least gas is now outside 9–27 m/s.') : ''}`;
    LIVE.perf = { eta: h.row.map(q => q.e / 100), w: h.row.map(q => q.w), N: P.N, kind: P.kind, dp: A.dp, u: A.u1 }; api.setFlowRate(Math.max(0.4, Math.min(1.8, A.u1 / 16)));
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<p>${th ? `ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 18.2 (Towler & Sinnott 2022, pp. 771–773) ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % สำหรับสูตร และ 2 % สำหรับค่าที่อ่านจากกราฟ แปดข้อที่ไม่ผ่านเป็นเพียงขนาดอนุภาคที่หนังสือปัดเป็นจำนวนเต็ม ข้อที่มี b คำนวณจากค่ากลางที่หนังสือพิมพ์ ไม่ได้ปรับค่าใดให้ผ่าน ข้อสรุปของโจทย์คือ cyclone 0.42 m สี่ตัวเก็บฝุ่นได้เกิน 80 % ยังถูกต้องทุกกรณี` : `Values computed here against the answers of Ex 18.2 (Towler & Sinnott 2022, pp. 771–773): ${ok} of ${tp.length} pass. Tolerance 0.5 % for formulas and 2 % for chart readings. Eight of the failures are only particle sizes that the book rounds to whole numbers. Points with a b use the book’s printed intermediate values. Nothing was tuned to pass. The conclusion of the example, that four cyclones of 0.42 m collect more than 80 %, holds in every case.`}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${fmt(t.book)} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>
    <div class="eq-src">${th ? 'คำบรรยาย Fig. 18.36 ในหนังสืออ้างตัวอย่างหมายเลขอื่น ไม่กระทบผล ช่องเข้าของหนังสือกว้าง 80 mm ขณะที่สัดส่วนมาตรฐานคือ 84 mm ข้อนี้กระทบความดันตก ดูข้อ P9 วิธีที่สองและการไหลไม่เท่ากันไม่มีคำตอบในหนังสือให้เทียบ' : 'The caption of Fig. 18.36 names another example, which has no effect on the result. The inlet of the book is 80 mm wide where the standard proportion gives 84 mm; this does change the pressure drop, see P9. The second method and the uneven flow have no answer in the book.'}</div>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1); const L_ = o => api.lang === 'th' ? o.th : o.en, S_ = o => typeof o === 'string' ? o : L_(o), th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv">${INPUTS.map(i => `<tr><td>${L_(i.sym)}<br><span class="eq-src">${L_(i.src)}</span></td><td>${i.def}${i.unit === '–' ? '' : ' ' + i.unit}<br><span class="eq-src">${th ? 'ช่วง' : 'range'}: ${S_(i.range)}</span></td></tr>`).join('')}</table>`);
}

// ---------- camera ----------
const ALL = [[-0.1, 2.0, 0], 8.6, [-0.10, 0.10, 1]], LOW = [[X, 1.30, 0], 2.6, [-0.12, 0.16, 1], true], UNIT = [[X, 2.50, 0], 5.4, [-0.06, 0.06, 1], true], HOP = [[X, 1.45, 0], 1.9, [-0.10, 0.10, 1], true], CONE = [[X, 2.10, 0], 2.2, [-0.10, 0.08, 1], true], VAL = [[X, 0.92, 0], 1.25, [-0.12, 0.10, 1], true];
const ISO = [[XR, 1.45, -1.45], 2.7, [1, 0.25, 0.10]];
const FOCUS = [ALL, [[-0.1, 1.35, 0], 5.4, [-0.05, 0.12, 1]], [...VAL.slice(0, 1), 1.9, [-0.12, 0.12, 1], true], [[-0.3, 1.9, -0.2], 8.2, [-0.30, 0.16, 1]], [[-2.2, 1.0, 0], 3.2, [0.05, 0.10, 1]], ISO, [[1.95, 1.55, -1.0], 4.2, [0.85, 0.25, 0.75]], [[X, 1.12, 0.4], 4.4, [-0.42, 0.24, 1], false, 0.45], [[X, 1.72, 0.1], 2.5, [-0.10, 0.05, 1], true], [[X + 0.1, 0.98, 0.35], 2.9, [0.55, 0.30, 1]], [[X, 2.65, 0], 2.9, [-0.25, 0.10, 1], true], [[X, 1.15, 0], 2.7, [0.30, 0.14, 1]], [[X + 0.1, 1.25, 0.1], 3.4, [0.20, 0.12, 1]], ALL];
const FFOCUS = { leak: HOP, block: CONE, full: HOP, wear: [[X, 2.75, 0], 3.0, [-0.15, 0.08, 1], true], seal: VAL, uneven: [[0, 2.6, 0], 5.6, [0.05, 0.12, 1], true], speed: UNIT, fire: UNIT };
const S1 = (t, d, v = [-0.2, 0.15, 1], c = true) => [t, d, v, c];
const SEL = { barrel: S1([X, 3.2, 0], 2.4), cone: S1([X, 2.4, 0], 2.8), outlet: S1([X, 3.6, 0], 2.4), inlet: S1([X + 0.35, YI, -0.4], 3.6, [0.55, 0.45, 1], false), wear: S1([X, YI, 0], 1.5), insp: S1([X - 0.15, 2.12, 0], 1.4, [-0.5, 0.15, 1], false), dustpipe: S1([X, 1.83, 0], 1.3), hopper: HOP, door: S1([X, 1.57, 0.15], 1.5, [-0.3, 0.15, 1], false), breaker: S1([X, 1.70, 0], 1.1), level: S1([X - 0.12, LEV, 0], 1.2), valve: VAL, endcover: S1([X, 0.9, 0.1], 1.2, [0.45, 0.2, 1], false), rotor: S1([X, 0.9, 0], 0.95), tips: S1([X, 0.9, 0], 0.80), drive: S1([X, 0.9, -0.35], 1.9, [0.95, 0.35, -0.6], false), sleeve: S1([X, 0.69, 0], 1.1, [-0.2, 0.2, 1], false), drums: S1([X, 0.42, 0], 1.7), bond: S1([X + 0.15, 0.80, 0], 1.7, [0.6, 0.2, 1], false), headin: S1([0.7, 2.7, ZIN], 5.6, [0.55, 0.45, -1], false), headout: S1([-0.8, 3.2, ZOUT], 6.6, [-0.4, 0.5, -1], false), fan: S1([FAN.x - 0.1, 0.95, 0], 2.8), motor: S1([FAN.x, 0.75, 0.4], 2.2, [0.5, 0.25, 1], false), stack: S1([XS, 2.5, 0], 4.0, [-0.3, 0.1, 1], false), gauge: S1([0, 1.75, -0.3], 1.4, [0.05, 0.08, 1], false), gate: S1([XR, 1.6, ZG], 2.4, [1, 0.25, 0.10], false), blind: S1([XR, 1.4, ZBL], 1.9, [1, 0.25, 0.35], false), vent: S1([XR, 1.45, ZBL - 0.1], 1.4, [1, 0.35, 0.10], false), port: S1([XR + 0.1, 1.75, ZIN], 1.6, [0.85, 0.25, 0.7], false), portcap: S1([XR + 0.2, 1.75, ZIN], 1.4, [0.85, 0.25, 0.7], false), switch: S1([SW[0], 1.2, SW[2]], 1.6, [0.05, 0.1, 1], false), highrate: S1([HR.x, 1.9, 0], 2.7, [-0.15, 0.2, 1]), others: S1([0.2, 2.1, 0], 6.4, [0.1, 0.12, 1], false), job: S1([0.4, 1.0, 0.3], 5.6, [0.3, 0.3, 1], false) };
let home = null, fly = null, cutWas = null, shown = null, flows = null;
function focusOn(api, f, leave) {                                        // f = [target, distance, direction, cutaway]
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = fly && fly.ret ? fly.ret : { t: c.target.clone(), p: api.camera.position.clone() };   // still on the way back: keep the place it returns to
  const far = f && api.camera.aspect < 1 && f[1] > 5 ? 1.5 : 1, dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone(); if (f && api.camera.aspect < 1) t.y += (f[4] ?? 0) - f[1] * 0.045;
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1] * far) : home.p.clone(), n: 0 }; if (leave) { fly.ret = home; home = null; }
}
function onStep(api, i) { focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i; LIVE.t0 = LIVE.t; }
function viewState(api, key, f, cam) {                                 // opens the cutaway where the subject is inside and restores it afterwards
  if (key === shown) return; const key0 = shown; shown = key;
  if (key) { if (cutWas === null) cutWas = api.S.cut; const want = !!(f && f[3]); if (api.S.cut !== want) api.ui.setCut(want); if (cam) focusOn(api, f, false); }
  else { if (cutWas !== null && api.S.cut !== cutWas) api.ui.setCut(cutWas); cutWas = null; if (api.S.mode === 'view' && !api.S.selected && !(key0 && key0.startsWith('sel'))) { home = fly = null; if (key0 && key0.startsWith('field')) LIVE.refit = 1.2; } else if (api.S.mode === 'view' && !api.S.selected && api.camera.aspect < 1) { home = fly = null; LIVE.refit = 0.05; } else focusOn(api, null, true); }
}

// ---------- moving dust ----------
const NG = 260, CUM = E.size.reduce((a, c) => [...a, (a[a.length - 1] ?? 0) + c[2] / 100], []), GR = Array.from({ length: NG }, (_, i) => { const q = (i * 0.61803) % 1, k = CUM.findIndex(c => q < c); return { k: k < 0 ? 7 : k, h: (i * 0.7548777) % 1, u: (i * 0.5698403) % 1, a: (i * 0.41) % 1 }; }), SZ = [1.9, 1.7, 1.5, 1.3, 1.05, 0.8, 0.6, 0.45];
const ETA0 = LIVE0.row.map(q => q.e / 100);
function grain(g, t, eta, sp) {                                        // place of one grain: in at the top, along the wall into the hopper, or up through the outlet tube
  const w = 0.16 * sp, u = (g.u + t * w) % 1, got = g.h < eta[g.k], a0 = 2 * Math.PI, y0 = YI + (g.a - 0.5) * 0.16;
  if (u < 0.10) { const v = u / 0.10; return [X + 0.17 + (g.h - 0.5) * 0.05, y0, -0.75 + 0.73 * v]; }
  if (got) { const v = (u - 0.10) / 0.90, reach = 0.10 + 0.05 * g.k; if (v < 0.80) { const s = v / 0.80, y = y0 + (Y.c0 + 0.02 - y0) * s ** 1.15, r1 = RW(y) - 0.012, r0 = Math.min(r1, R - 0.045), r = r1 - (r1 - r0) * Math.max(0, 1 - s / reach), a = a0 * 4.2 * s; return [X + r * Math.cos(a), y, r * Math.sin(a)]; } const s = (v - 0.80) / 0.20, a = a0 * (4.2 + g.a), r = 0.066 + 0.075 * Math.min(1, s * 2.2); return [X + r * Math.cos(a), Y.c0 + 0.02 - 0.66 * s * s - 0.02 * s, r * Math.sin(a)]; }
  const v = (u - 0.10) / 0.90, tn = 0.35 + 0.15 * g.a, yb = 2.2 + 0.8 * g.a; if (v < tn) { const s = v / tn, y = y0 + (yb - y0) * s, r = (R - 0.045) + (0.075 - (R - 0.045)) * s ** 1.5, a = a0 * 2.6 * s; return [X + r * Math.cos(a), y, r * Math.sin(a)]; }
  const s = (v - tn) / (1 - tn), a = a0 * (2.6 + 5 * s), r = 0.070 - 0.015 * s; return [X + r * Math.cos(a), yb + (Y.el - yb) * s, r * Math.sin(a)];
}
function extras(api) {
  const T3 = api.THREE, mk = (r, c, n, o, vc) => { const q = new T3.InstancedMesh(new T3.SphereGeometry(r, 8, 6), new T3.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o }), n); if (vc) for (let i = 0; i < n; i++) q.setColorAt(i, new T3.Color(0xffffff)); q.frustumCulled = false; q.visible = false; api.scene.add(q); return q; };
  LIVE.grain = mk(0.0052, 0xffffff, NG, 1, true); LIVE.air = mk(0.0060, 0x2563eb, 110, 1); LIVE.up = mk(0.0055, 0xb45309, 90, 1); LIVE.smoke = mk(0.013, 0x9ca3af, 40, 0.65); LIVE.fall = mk(0.008, 0xa9793c, 80, 1); LIVE.blowA = mk(0.022, 0x38bdf8, 60, 0.85); LIVE.fl = [0, 2, 3].map(() => mk(0.010, 0x0284c7, 16, 0.9));
  const spr = (w, h, s) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; const o = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); o.scale.set(s, s * h / w, 1); o.userData = { cv, txt: null }; o.renderOrder = 9; o.visible = false; api.scene.add(o); return o; };
  LIVE.lab = XC.map(() => spr(320, 80, 0.7));
}
function setLab(o, txt) { if (o.userData.txt === txt) return; o.userData.txt = txt; const c = o.userData.cv.getContext('2d'); c.clearRect(0, 0, 320, 80); c.font = '600 38px system-ui, "Noto Sans Thai", sans-serif'; const w = Math.min(314, c.measureText(txt).width + 28); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(160 - w / 2, 8, w, 64, 12); c.fill(); c.fillStyle = '#111827'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(txt, 160, 42, 300); o.material.map.needsUpdate = true; }
const between = (s, a, b) => s >= a && s <= b, UNEV = [1.3, 0.7, 1.1, 0.9];
function onFrame(api, dt) {
  if (!LIVE.grain) extras(api);
  const S = api.S, field = S.mode === 'field', perf = S.mode === 'perf' ? LIVE.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, s = field ? LIVE.step : -1, T3 = api.THREE, F = k => fault === k, f = field, inPerf = S.mode === 'perf';
  const fc = f && FOCUS[s] && FOCUS[s][3], sid = S.explodeTarget ? null : S.mode === 'view' ? S.selected : S.mode === 'quiz' ? S.quizOrder?.[S.quizIdx]?.part : null, sv = sid && SEL[sid];
  if (sv) viewState(api, 'sel' + sid, sv, true); else viewState(api, fault ? 'f' + fault : f ? (fc ? 'fieldcut' : 'field') : perf ? 'perf' : null, fault ? FFOCUS[fault] : perf ? UNIT : fc ? [0, 0, 0, true] : null, !!fault || !!perf);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  if (LIVE.refit > 0) { if (S.mode !== 'view' || S.selected || S.explodeTarget) LIVE.refit = 0; else if ((LIVE.refit -= dt) <= 0) api.ui.frame(); }
  if (S.playing || f) LIVE.t += dt * S.speed; const t = LIVE.t, ts = t - (LIVE.t0 || 0), out = S.explode > 0.03;
  // turning parts: in step 4 the fan, the valves and the gate stop one after the other; step 13 runs them on air, step 14 restarts
  const ramp = (a, b) => Math.max(0, Math.min(1, (ts - a) / (b - a))), fanV = !f || s <= 2 || s === 12 ? 1 : s === 3 ? 1 - ramp(6, 9) : s === 13 ? ramp(0, 2) : 0, valV = !f || s <= 2 || s === 12 ? 1 : s === 3 ? 1 - ramp(9, 10) : s === 13 ? ramp(0, 2) : 0, gateY = !f || s <= 2 ? 1 : s === 3 ? 1 - ramp(10, 12) : s === 13 ? ramp(3, 5) : 0;
  if (S.playing || f) { LIVE.ang -= dt * 0.9 * S.speed * valV; LIVE.fanA -= dt * 7 * S.speed * fanV; } LIVE.gs.position.y = 0.16 * gateY; LIVE.rot.rotation.z = LIVE.tip.rotation.z = LIVE.ang; LIVE.fw.rotation.z = LIVE.fanA;
  // state of the plant
  const plug = F('block') || (f && s <= 8), cleared = f && s === 8 ? Math.min(1, (ts % 14) / 9) : 0; LIVE.plug.visible = plug && cleared < 0.98; LIVE.plug.scale.y = 1; LIVE.cake.visible = F('fire'); LIVE.worn.visible = F('wear') || (f && s === 10);
  LIVE.dH.visible = F('full'); LIVE.dL.visible = !F('full') && !F('block') && !(f && (s > 3 || (s === 3 && ts > 5))); { const k = f && s === 3 ? 1 - 0.9 * ramp(1, 5) : 1; LIVE.dL.scale.y = k; LIVE.dL.position.y = Y.h0 * (1 - k); } LIVE.dD.visible = true; LIVE.dD.scale.y = plug || f ? 0.30 : 1; LIVE.dD.position.y = plug || f ? 0.025 : 0;
  if (F('fire')) { LIVE.cake.material.emissive.setHex(0xd43a00); LIVE.cake.material.emissiveIntensity = 0.25 + 0.25 * Math.sin(t * 3); }
  const iso = f && between(s, 5, 12); LIVE.bl.position.y = YF - (iso ? 0.46 : 0); LIVE.vl.rotation.y = iso ? 0 : Math.PI / 2; LIVE.sw.forEach(o => { o.rotation.z = f && between(s, 4, 11) ? Math.PI / 2 : 0; });
  const dpv = f ? (s <= 2 ? 9 : s === 3 ? 9 * fanV : s === 12 ? 2 : s === 13 ? LIVE0.A.dp * gateY : 0) : F('block') ? 12 : F('speed') ? 1.4 : perf ? perf.dp : LIVE0.A.dp; LIVE.nd.rotation.z = (0.75 - 1.5 * Math.min(1, dpv / 15)) * 2.0;
  const sel = S.mode === 'view' && S.selected === 'job', n = perf ? perf.N : 4; LIVE.oth.forEach((o, i) => { o.visible = n > i + 1; LIVE.inl[[0, 2, 3][i]].visible = n > i + 1; });
  LIVE.sheet.visible = (f && between(s, 7, 10)) || sel; LIVE.vac.visible = LIVE.sheet.visible; LIVE.blow.visible = (f && s === 6) || sel; LIVE.pole.visible = (f && s === 8) || sel;
  { const q = 0.5 - 0.5 * Math.cos(t * 1.6), tip = [X - 0.02, 1.68 + 0.12 * q, 0.06], o = LIVE.pole; o.position.set(...tip); o.rotation.set(-0.62, 0, 0); }
  api.parts.get('highrate').obj.visible = !(f || fault); LIVE.pole.visible &&= !out;
  // moving spheres
  const m = LIVE.m ??= new T3.Matrix4(), col = LIVE.c ??= new T3.Color(), put = (o, on, n_, fn) => { o.visible = !!on; if (!on) return; for (let i = 0; i < n_; i++) { const p = fn(i); m.makeScale(p[3] ?? 1, p[3] ?? 1, p[3] ?? 1); m.setPosition(p[0], p[1], p[2]); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; };
  const poor = F('leak') || F('seal') || F('full') || F('block'), eta = perf ? perf.eta : F('speed') ? ETA0.map((e, i) => i > 3 ? e * [0.85, 0.7, 0.45, 0.25][i - 4] : e) : poor ? ETA0.map((e, i) => F('block') ? 0 : e * (i > 3 ? 0.35 : 0.75)) : ETA0, sp = perf ? Math.max(0.5, Math.min(1.7, perf.u / 16)) : F('speed') ? 0.5 : 1;
  const gOn = S.cut && !out && !f && !F('fire') && S.mode !== 'quiz' && !(sid && !['barrel', 'cone', 'outlet', 'wear', 'dustpipe', 'hopper'].includes(sid));
  put(LIVE.grain, gOn, NG, i => { const g = GR[i], p = grain(g, t, eta, sp); return [...p, F('full') && p[1] < 1.72 ? 0 : SZ[g.k]]; });
  if (gOn && LIVE.gk !== eta) { LIVE.gk = eta; for (let i = 0; i < NG; i++) LIVE.grain.setColorAt(i, col.setHex(GR[i].h < eta[GR[i].k] ? 0x7c4a1e : 0xf97316)); LIVE.grain.instanceColor.needsUpdate = true; }
  const lk = F('leak'), sl = F('seal') || (f && s === 2); put(LIVE.air, (lk || sl) && !out, 110, i => { const u = (t * 0.32 + i / 110) % 1, z = -0.02 - 0.05 * ((i * 0.618) % 1), sg = i % 2 ? 1 : -1; if (lk) { const q = Math.min(1, u / 0.35); return u < 0.35 ? [X + sg * (0.36 - 0.17 * q), 1.43 + 0.01 * (i % 5), z] : [X + sg * (0.19 - 0.135 * (u - 0.35) / 0.65 - 0.0), 1.45 + 0.60 * (u - 0.35) / 0.65, z * (1 - u) - 0.01]; } if (u < 0.45) { const a = (-0.95 + 1.9 * u / 0.45); return [X + sg * 0.1045 * Math.cos(a), Y.v + 0.1045 * Math.sin(a), z]; } const q = (u - 0.45) / 0.55; return [X + sg * (0.06 - 0.02 * q), Y.v + 0.09 + 0.95 * q, z]; });
  put(LIVE.up, (lk || F('full') || F('seal')) && !out, 90, i => { const u = (t * 0.30 + i * 0.618) % 1, a = 2 * Math.PI * (4 * u + i * 0.13), y0 = F('full') ? 1.68 : 1.60, r = 0.055 + 0.015 * ((i * 0.37) % 1); return [X + r * Math.cos(a), y0 + (3.9 - y0) * u, -Math.abs(r * Math.sin(a)) * 0.8 - 0.004]; });
  put(LIVE.smoke, f && (s === 2 || s === 12), 40, i => { const u = (t * 0.35 + i / 40) % 1, g_ = s === 2; return g_ ? [X + 0.36 - 0.20 * u, 0.86 + 0.02 * Math.sin(i), 0.14 - 0.10 * u, 0.5 + 0.8 * (1 - u)] : [X + 0.34 + 0.06 * Math.sin(i + t), 1.55 + 0.7 * u, 0.30, 0.6 + u]; });
  put(LIVE.fall, f && s === 8, 80, i => { const u = (t * 0.9 + i * 0.618) % 1, a = i * 2.4; return [X + 0.06 * Math.cos(a), Y.c0 - 0.02 - 0.70 * u * u, 0.05 * Math.sin(a) - 0.02]; });
  put(LIVE.blowA, f && (s === 6 || s === 12), 60, i => { const u = (t * 0.22 + i / 60) % 1; return u < 0.3 ? [XR + 0.3 - 0.3 * u / 0.3, 1.75, ZIN] : u < 0.6 ? [XR, 1.75 + (YI - 1.75) * (u - 0.3) / 0.3, ZIN + 0.17] : [XS, FAN.y + 2.75 + 0.8 * (u - 0.6) / 0.4, 0]; });
  LIVE.fl.forEach((o, j) => put(o, F('uneven') && !out, 16, i => { const k = [0, 2, 3][j], u = (t * 0.35 * UNEV[k] + i / 16) % 1, a = u * 2 * Math.PI * 2; return [XC[k] + (R + 0.03) * Math.cos(a), YI - 0.55 * u, (R + 0.03) * Math.sin(a), UNEV[k]]; }));
  const lab = F('uneven') || (f && s === 1); LIVE.lab.forEach((o, i) => { o.visible = lab && !out; if (!o.visible) return; const k = api.camera.aspect < 1 ? 1.0 : 0.72; o.scale.set(k, k * 0.25, 1); if (f) { setLab(o, api.lang === 'th' ? (i === 1 ? 'แทบว่าง' : 'ปกติ') : i === 1 ? 'nearly empty' : 'normal'); o.position.set(XC[i], 0.32, 0.30); } else { setLab(o, `${Math.round(UNEV[i] * 1000).toLocaleString('en-US')} m³/h`); o.position.set(XC[i], 1.20, 0.30); } });
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); } const fl = !f && !out && !fault; flows.forEach((o, i) => { o.visible = fl && (i < 3 || i > 8 || n > Math.floor((i - 3) / 2) + 1); });
}
function onClose(api) { LIVE.perf = null; if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'cyclone', kicker: T('Equipment3D · cyclone แยกฝุ่นจากก๊าซ', 'Equipment3D · Gas cyclones'),
  title: T('Gas Cyclone', 'Gas Cyclone'),
  subtitle: T('โมเดลเชิงสอน: Towler & Sinnott Ex 18.2 (ไนโตรเจน 4,000 m³/h ที่ 150 °C เก็บฝุ่นอย่างน้อย 80 %) · cyclone แบบ high-efficiency ของ Stairmand สี่ตัว ขนาด 0.42 m · ตัวที่สองจากซ้ายแสดงรายละเอียด', 'Teaching composite: Towler & Sinnott Ex 18.2 (4,000 m³/h of nitrogen at 150 °C, at least 80 % of the dust collected) · four Stairmand high-efficiency cyclones of 0.42 m · the second from the left is shown in detail'),
  fieldNote: T('ไม่พบคู่มือผู้ผลิต cyclone ฉบับสมบูรณ์ ลำดับขั้นจึงจัดโดยผู้จัดทำจาก Schifftner (2013), Rhodes (2008), Perry’s (2008), CCPS (2005) และ NFPA 77 (2000) ส่วนการตัดพลังงานใช้ 29 CFR 1910.147 ให้ทำตามขั้นตอนของโรงงานและของผู้ผลิตก่อนเสมอ ใช้เพื่อการสอนเท่านั้น', 'No complete maker’s manual for a cyclone was found. The author arranged the order of the steps from Schifftner (2013), Rhodes (2008), Perry’s (2008), CCPS (2005) and NFPA 77 (2000); isolation of energy follows 29 CFR 1910.147. The procedures of the plant and of the maker always come first. For teaching only.'),
  parts, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.0085, onStep, onFrame, init(api) { const css = document.createElement('style'); css.textContent = '.eq-head{background:rgba(243,244,246,.80);border-radius:8px;box-shadow:0 0 0 6px rgba(243,244,246,.80)} .eq-badge,table.eq-nw td:last-child{white-space:nowrap} table.eq-nw td,.eq-ctl output{white-space:nowrap} table.eq-nw td:first-child{white-space:normal} table.eq-ro td{text-align:right;white-space:nowrap} table.eq-ro td:first-child{text-align:left;white-space:normal}'; document.head.appendChild(css); api.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.shadow.normalBias = 0.02; }); onFrame(api, 0); api.ui.exitMode(); api.controls.addEventListener('start', () => { fly = null; LIVE.refit = 0; }); },
  lotoAt: [[SW[0] - 0.10, SW[1] - 0.12, SW[2] + 0.13, 'switch'], [SW[0] + 0.10, SW[1] - 0.12, SW[2] + 0.13, 'switch'], [XR + 0.16, YF + 0.72, ZG, 'gate'], [XR + 0.23, YF + 0.02, ZBL, 'blind']], lotoScale: 1.0,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x64748b,
  viewDir: [-0.16, 0.16, 1.0], viewDist: 0.74,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: duty, number, diameter and main dimensions of the cyclones from Towler &amp; Sinnott Ex 18.2 and Figs 18.32 and 18.36; components and maintenance points from the sources below. Plate thickness, flanges, hopper height, door, rotary valve, drum, headers, fan, slide gate, blind, vent, air port, frame and all positions are the author’s arrangement. The grains in the cutaway are far too large; their share by size and the share that escapes follow the calculation. The second method (Stokes and Euler numbers) and the uneven flow were added by the author and have no answer in the example. The example does not name the dust and gives no dust load; the 5 g/m³ is the author’s. Not modelled: pick-up of separated dust, clumping, leaks, blockage, the effect of dust on the pressure drop, a second collector, explosion venting or suppression. Differences from the printed answers are explained in the Book check.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §18.5.3, pp. 767–771; Ex 18.2, pp. 771–773.',
    'Rhodes, M. (2008). <i>Introduction to particle technology</i> (2nd ed.). Wiley. Ch. 9, pp. 247–260.',
    'Svarovsky, L. (1981). <i>Solid–gas separation</i>. Elsevier. §3.3, pp. 33–45.',
    'Schifftner, K. C. (2013). <i>Air pollution control equipment selection guide</i> (2nd ed.). CRC Press. Ch. 4, pp. 19–30.',
    'Green, D. W., &amp; Perry, R. H. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Section 17, pp. 17-33 and 17-34.',
    'Center for Chemical Process Safety. (2005). <i>Guidelines for safe handling of powders and bulk solids</i>. AIChE. pp. 291, 302, 540–543, 618.',
    'National Fire Protection Association. (2000). <i>NFPA 77: Recommended practice on static electricity</i>. §8.6 and §8.8, pp. 77-27 and 77-28.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146(b), pp. 467–468; 29 CFR 1910.147(c)(9), (d)(1)–(6), (e)(1)–(3), pp. 493–494.',
  ],
};
