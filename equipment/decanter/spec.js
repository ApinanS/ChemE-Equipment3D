// Vertical liquid–liquid decanter — Equipment3D item 7 (C5)
// Sizes from Towler & Sinnott (2022) Ex 16.4 (D 1.2 m, height 2.4 m, feed 50 mm at 1.2 m, light-liquid take-off at 2.16 m, heavy-liquid take-off 2.06 m, adjustable);
// layout from Fig 16.13 (p. 605) and the sketch on p. 608; feed baffle, vent and interface drains from Perry's Handbook, Figs 15-65 and 15-66 (p. 15-99).
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const TS = (p) => T('Towler & Sinnott (2022), ' + p, 'Towler & Sinnott (2022), ' + p);
const KI = (p) => T('Kister (1990), ' + p, 'Kister (1990), ' + p);
const PE = (p) => T('Perry & Green (2008), ' + p, 'Perry & Green (2008), ' + p);

// ---------- dimensions (m); heights in the example are measured from the lowest point of the vessel ----------
const E = M.EX, D = E.D, R = D / 2, RO = R + 0.008, H = E.H;
const Y0 = 0.90;                                      // lowest point of the vessel above the floor (visual)
const HD = 0.24;                                      // head depth: puts the top tangent line at 2.16 m, as the p. 608 sketch shows (author's reading)
const Z1 = E.offFrac * H, ZF = E.intFrac * H;         // light-liquid take-off 2.16 m; feed at 1.2 m
const TL0 = Y0 + HD, TL1 = Y0 + H - HD;               // tangent lines
const YB = Y0 - 0.35, XR = 1.35, RP = 0.03;           // heavy-liquid line: low run, riser position, pipe radius (visual; 50 mm bore on the feed)
const YVENT = Y0 + 2.75;                              // open top of the riser (visual)
const ZMH = 0.68, RMH = 0.22;                         // manhole (visual)
const ZDR = [1.0, 1.2, 1.4], AZD = 0, AZL = -0.95;    // three interface drains (Fig 15-65 shows three; heights visual); instrument azimuth
const ZLG = [0.45, 1.95];                             // interface instrument nozzles (visual)
const DEF = { oil: E.oil, water: E.water, dd: E.dd, rhoO: E.rhoO, rhoW: E.rhoW, muO: E.muO, muW: E.muW, z2: E.z2calc };
const LIVE0 = M.live(DEF);

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const liq = (c, o) => { const m = mat(T3, c, 0, 0.2, { transparent: true, opacity: o, depthWrite: false }); m.userData.noHatch = true; return m; };
  MAT = {
    shell: mat(T3, 0x8fa9bf, 0.35, 0.5), skirt: mat(T3, 0x56606b, 0.35, 0.6), defl: mat(T3, 0x9aa6b3, 0.7, 0.38),
    inst: mat(T3, 0x2f5d8a, 0.4, 0.5), glass: liq(0xa5d8ff, 0.35), pipe: mat(T3, 0x9ca3af, 0.6, 0.45), sleeve: mat(T3, 0x0f766e, 0.4, 0.45),
    valve: mat(T3, 0x2f5d8a, 0.4, 0.5), wheel: mat(T3, 0xb91c1c, 0.3, 0.5), blind: mat(T3, 0xe0a100, 0.5, 0.45), cover: mat(T3, 0x6d8aa3, 0.35, 0.5), dark: mat(T3, 0x22262b, 0.1, 0.9),
    water: liq(0x1d4ed8, 0.45), oil: liq(0xf59e0b, 0.42), band: liq(0x92400e, 0.75),
  };
  return MAT;
}

// ---------- geometry helpers (y up) ----------
function headY(T3, y0, dir, r, t) {
  const o = [], i = [], n = 18;
  for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; o.push(new T3.Vector2(r * Math.cos(a) + 1e-4, y0 + dir * HD * Math.sin(a))); i.push(new T3.Vector2((r - t) * Math.cos(a) + 1e-4, y0 + dir * (HD - t) * Math.sin(a))); }
  const pts = [...o, ...i.reverse(), o[0]]; if (dir < 0) pts.reverse(); return new T3.LatheGeometry(pts, 64);
}
function radial(T3, g, az, y) { g.rotateY(-az); g.translate(0, y, 0); return g; }
function pipeX(T3, r, x0, x1, seg = 32) { const g = new T3.CylinderGeometry(r, r, x1 - x0, seg, 1, false); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return g; }
function nozzle(T3, az, y, r, out, mt) { return [at(T3, radial(T3, pipeX(T3, r, R - 0.02, R + out), az, y), mt), at(T3, radial(T3, pipeX(T3, r + 0.05, R + out - 0.03, R + out, 40), az, y), mt)]; }
const SPEC = 0.26;
function spectacle(T3, az, y, rr, xr, mt) {
  const ring = pipeX(T3, rr + 0.04, xr, xr + 0.012, 40), hole = pipeX(T3, rr, xr - 0.001, xr + 0.013, 32);
  const blank = pipeX(T3, rr + 0.04, xr, xr + 0.012, 40); blank.translate(0, SPEC, 0);
  const web = new T3.BoxGeometry(0.012, SPEC - 2 * rr - 0.05, 0.05); web.translate(xr + 0.006, SPEC / 2, 0);
  return [at(T3, radial(T3, mergeGeometries([ring, blank, web]), az, y), mt), at(T3, radial(T3, hole, az, y), mats(T3).dark)];
}
function valveX(T3, az, y, r, x, M_) {
  const body = new T3.BoxGeometry(0.16, r * 2.4, r * 2.2); body.translate(x, 0, 0);
  const stem = new T3.CylinderGeometry(0.012, 0.012, 0.22, 10); stem.translate(x, r * 1.2 + 0.11, 0);
  const w = new T3.TorusGeometry(0.07, 0.008, 8, 28); w.rotateX(Math.PI / 2); w.translate(x, r * 1.2 + 0.22, 0);
  return [at(T3, radial(T3, mergeGeometries([body, stem]), az, y), M_.valve), at(T3, radial(T3, w, az, y), M_.wheel)];
}

// liquid layer between heights a and b above the vessel bottom, following the bottom head
function layer(T3, a, b) {
  const hi = HD - 0.012, r = z => (R - 0.004) * (z >= HD ? 1 : Math.sqrt(Math.max(0, 1 - ((HD - z) / hi) ** 2))), pts = [new T3.Vector2(1e-4, Y0 + a)];
  const zs = [a, b]; for (let k = 1; k < 16; k++) { const z = HD - hi * Math.cos(k / 16 * Math.PI / 2); if (z > a && z < b) zs.push(z); } if (HD > a && HD < b) zs.push(HD);   // close steps where the head curves
  zs.sort((p, q) => p - q).forEach(z => pts.push(new T3.Vector2(r(z) + 1e-4, Y0 + z)));
  pts.push(new T3.Vector2(1e-4, Y0 + b)); return new T3.LatheGeometry(pts, 48);
}

// ---------- live state ----------
const LIVE = { T3: null, water: null, band: null, oil: null, leg: null, branch: null, drained: false, z2: E.z2calc, groups: [] };
function setLive(h, z2) {
  LIVE.z2 = z2; if (!LIVE.T3) return;
  const top = Z1 - 0.004, c = v => Math.min(Math.max(v, 0.012), top), lo = c(h.lo), hi = c(h.hi);
  const put = (m, a, b) => { if (!m) return; m.visible = b - a > 0.003; if (m.visible) { m.geometry.dispose(); m.geometry = layer(LIVE.T3, a, b); } };
  put(LIVE.water, 0.012, lo); put(LIVE.band, lo, hi); put(LIVE.oil, hi, top);
  if (LIVE.leg) { LIVE.leg.geometry.dispose(); LIVE.leg.geometry = cylY(LIVE.T3, RP - 0.006, YB, Y0 + z2, 20); }
  if (LIVE.branch) LIVE.branch.position.y = Y0 + z2;
}

// ---------- parts ----------
const parts = [
  { id: 'shell', tag: '', name: T('เปลือกภาชนะ หัวบนล่าง และหัวต่อ (Shell, heads and nozzles)', 'Shell, heads and nozzles'), explode: [0, 0, 0],
    func: T('ถังตั้งทรงกระบอกที่ให้เวลาแก่หยดน้ำมันลอยขึ้นไปถึงผิวแบ่งชั้นและรวมตัว น้ำมันกับน้ำแยกเป็นสองชั้น ขนาดถังกำหนดจากเงื่อนไขว่าความเร็วของน้ำ (เฟสต่อเนื่อง) ต้องน้อยกว่าความเร็วลอยตัวของหยด หนังสือเลือกถังตั้งเพราะอัตราไหลน้อย', 'Vertical cylindrical tank that gives the oil droplets time to rise to the interface and coalesce, so oil and water separate into two layers. It is sized so that the velocity of the water (continuous phase) is below the settling velocity of the droplets. The book chooses a vertical vessel because the flow rate is small.'),
    funcRef: TS('pp. 605–607; Ex 16.4, p. 607'),
    dimRef: T('D 1.2 m สูง 2.4 m ตาม Ex 16.4 วัดความสูงจากจุดต่ำสุดของถัง และหัวบนล่างรวมอยู่ใน 2.4 m ตามที่ผู้จัดทำอ่านจากภาพร่างใน p. 608 · ความลึกหัว 0.24 m ผนัง และขนาดหัวต่อเป็นเชิงภาพ', 'D 1.2 m and height 2.4 m from Ex 16.4; heights are measured from the lowest point and the heads lie inside the 2.4 m, the author’s reading of the p. 608 sketch · head depth 0.24 m, wall and nozzle sizes are visual'),
    build(T3) { const M_ = mats(T3); return group(T3,
      at(T3, ringY(T3, R, RO, TL0, TL1, 64), M_.shell), at(T3, headY(T3, TL0, -1, RO, 0.008), M_.shell), at(T3, headY(T3, TL1, +1, RO, 0.008), M_.shell),
      nozzle(T3, Math.PI, Y0 + ZF, RP, 0.22, M_.shell), nozzle(T3, Math.PI, Y0 + Z1, RP, 0.22, M_.shell),
      at(T3, ringY(T3, RP - 0.005, RP, Y0 - 0.12, Y0 + 0.02, 20), M_.shell),
      ZLG.map(z => nozzle(T3, AZL, Y0 + z, 0.02, 0.14, M_.shell)).flat(),
      nozzle(T3, Math.PI / 2, Y0 + ZMH, RMH, 0.16, M_.shell), at(T3, radial(T3, pipeX(T3, RMH, R + 0.155, R + 0.163, 40), Math.PI / 2, Y0 + ZMH), M_.dark)); } },   // dark disc: the opening, hidden by the closed cover
  { id: 'legs', tag: '', name: T('ขาตั้งถัง (Support legs)', 'Support legs'), explode: [0, -0.3, 0],
    func: T('รับน้ำหนักถังและของเหลวลงฐานราก และยกถังให้สูงพอสำหรับท่อของเหลวหนักที่ออกจากก้นถัง', 'Carry the vessel and its liquid onto the foundation and leave room for the heavy-liquid line under the bottom.'),
    funcRef: T('ชื่อชิ้นส่วนทั่วไป (ไม่มีหน้าอ้างอิงในแหล่งของโครงการ)', 'Generic part name (no page in the project sources)'), dimRef: T('เชิงภาพทั้งหมด', 'All visual'),
    build(T3) { const g = []; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = (RO + 0.037) * Math.cos(a), z = (RO + 0.037) * Math.sin(a);
      const l = new T3.BoxGeometry(0.07, TL0 + 0.25, 0.07); l.rotateY(-a); l.translate(x, (TL0 + 0.25) / 2, z); const f = new T3.BoxGeometry(0.16, 0.02, 0.16); f.rotateY(-a); f.translate(x, 0.01, z); g.push(l, f); }
      return at(T3, mergeGeometries(g), mats(T3).skirt); } },
  { id: 'baffle', tag: '', name: T('แผ่นกั้นหน้าท่อป้อน (Feed baffle)', 'Feed baffle'), explode: [0.1, 0, 0.95],
    func: T('แผ่นหน้าท่อป้อนที่หยุดลำของเหลวเข้า สร้างบริเวณป้อนที่นิ่ง ไม่ให้ลำของเหลวรบกวนชั้นของเหลว ควรป้อนใกล้ผิวแบ่งชั้น และความเร็วเข้าควรต่ำกว่า 1 m/s', 'Plate in front of the feed pipe that breaks the entering jet and gives a quiet feed zone, so the jet does not disturb the layers. The feed should enter close to the interface, at a velocity below about 1 m/s.'),
    funcRef: T('Perry & Green (2008), pp. 15-97 ถึง 15-98; Fig. 15-66, p. 15-99; Towler & Sinnott (2022), p. 608', 'Perry & Green (2008), pp. 15-97 to 15-98; Fig. 15-66, p. 15-99; Towler & Sinnott (2022), p. 608'),
    dimRef: T('Ex 16.4 ไม่มีแผ่นนี้ เพิ่มตาม Perry ขนาดและระยะเป็นเชิงภาพ', 'Not in Ex 16.4; added from Perry. Size and distance are visual'),
    build(T3) { const M_ = mats(T3), y = Y0 + ZF, x = -R + 0.17, g = [new T3.BoxGeometry(0.01, 0.36, 0.42).translate(x, y, 0)];
      [-0.15, 0.15].forEach(z => g.push(new T3.BoxGeometry(0.19, 0.012, 0.012).translate(x - 0.09, y + 0.12, z), new T3.BoxGeometry(0.19, 0.012, 0.012).translate(x - 0.09, y - 0.12, z)));
      return at(T3, mergeGeometries(g), M_.defl); } },
  { id: 'oil', tag: '', name: T('ชั้นน้ำมัน (ของเหลวเบา)', 'Oil layer (light liquid)'), noShadow: true, explode: [0, 0, 0],
    func: T('ชั้นบนที่ใสแล้ว ไหลล้นออกที่ 2.16 m น้ำมันไหลขึ้นด้วยความเร็วราว 0.27 mm/s หยดน้ำขนาดเล็กกว่าราว 120 µm จึงอาจติดไปกับน้ำมัน หนังสือถือว่ายอมรับได้เพราะเล็กกว่า 150 µm', 'The clear upper layer, which overflows at 2.16 m. The oil rises at about 0.27 mm/s, so water droplets smaller than about 120 µm could be carried out with it; the book accepts this because it is below 150 µm.'),
    funcRef: TS('p. 605; Ex 16.4, p. 608'), dimRef: T('ผิวบนที่ 2.16 m (90 % ของความสูง) ตาม Ex 16.4', 'Top surface at 2.16 m (90 % of the height) from Ex 16.4'),
    build(T3) { LIVE.T3 = T3; LIVE.oil = at(T3, layer(T3, LIVE0.hi, Z1 - 0.004), mats(T3).oil); const g = group(T3, LIVE.oil); LIVE.groups.push(g); return g; } },
  { id: 'band', tag: '', name: T('ชั้นหยดรอรวมตัว (Dispersion band)', 'Dispersion band'), noShadow: true, explode: [0, 0, 0],
    func: T('ชั้นหยดน้ำมันที่สะสมที่ผิวแบ่งชั้น รอรวมตัวแล้วข้ามผิวไป ความหนาขึ้นกับอัตราไหลและพื้นที่ผิวแบ่งชั้น ใช้ 10 % ของความสูงถังเพื่อออกแบบ ชั้นนี้ต้องไม่ลงไปถึงก้นหรือขึ้นไปถึงด้านบนของถัง', 'Droplets that collect at the interface, waiting to coalesce and cross it. Its depth depends on the liquid flow rate and the interfacial area; 10 % of the decanter height is usually taken for design. It must not extend to the bottom or top of the vessel.'),
    funcRef: TS('p. 607'), dimRef: T('หนา 0.24 m ตาม Ex 16.4 ตำแหน่งคำนวณจากสมการ 16.8 โดยผู้จัดทำวาดให้ผิวแบ่งชั้นอยู่กลางชั้น', '0.24 m deep from Ex 16.4; position from Eq 16.8, drawn by the author with the interface at mid-band'),
    build(T3) { LIVE.T3 = T3; LIVE.band = at(T3, layer(T3, LIVE0.lo, LIVE0.hi), mats(T3).band); const g = group(T3, LIVE.band); LIVE.groups.push(g); return g; } },
  { id: 'water', tag: '', name: T('ชั้นน้ำ (ของเหลวหนัก)', 'Water layer (heavy liquid)'), noShadow: true, explode: [0, 0, 0],
    func: T('ชั้นล่าง เป็นเฟสต่อเนื่องที่หยดน้ำมันลอยผ่าน น้ำไหลลงและออกที่ก้นถัง ถ้าน้ำไหลลงเร็วกว่าที่หยดลอยขึ้น หยดน้ำมันจะติดออกไปกับน้ำ', 'The lower layer and the continuous phase through which the oil droplets rise. The water flows down and out at the bottom; if it moves down faster than the droplets rise, they are carried out with it.'),
    funcRef: TS('pp. 605–607'), dimRef: T('ความสูงผิวแบ่งชั้นคำนวณจากสมการ 16.8 ตามความสูงทางออกที่ตั้งไว้', 'Interface height from Eq 16.8 for the take-off height set'),
    build(T3) { LIVE.T3 = T3; LIVE.water = at(T3, layer(T3, 0.012, LIVE0.lo), mats(T3).water); const g = group(T3, LIVE.water); LIVE.groups.push(g); return g; } },
  { id: 'riser', tag: '', name: T('ท่อยกของเหลวหนักและช่องระบาย (Heavy-liquid leg and vent)', 'Heavy-liquid leg and vent'), noCut: true, noShadow: true, explode: [0.35, 0, 0],
    func: T('ท่อที่นำน้ำจากก้นถังขึ้นไปถึงระดับทางออก น้ำหนักของน้ำในท่อนี้สมดุลกับน้ำหนักของสองชั้นในถัง จึงคุมผิวแบ่งชั้นได้โดยไม่ต้องใช้เครื่องวัด ปลายบนเปิดเป็นช่องระบาย ช่องระบายที่จุดสูงช่วยตัดกาลักน้ำ (Kister เขียนสำหรับท่อ reflux ของหอกลั่น ใช้ที่นี่โดยอนุโลม)', 'Takes the water from the bottom up to the take-off level. The water in this leg balances the two layers in the vessel, so the interface is controlled without instruments. The top is open as a vent; a high-point vent breaks a siphon (Kister, written for column reflux lines; applied here by analogy).'),
    funcRef: T('Towler & Sinnott (2022), p. 605, Fig. 16.13; Kister (1990), p. 120', 'Towler & Sinnott (2022), p. 605, Fig. 16.13; Kister (1990), p. 120'),
    dimRef: T('ตำแหน่ง ขนาดท่อ และความสูงช่องระบายเป็นเชิงภาพ วาดเป็นท่อใสเพื่อให้เห็นระดับน้ำ', 'Position, pipe size and vent height are visual; drawn as a clear pipe to show the water level'),
    build(T3) { const M_ = mats(T3); LIVE.T3 = T3; LIVE.leg = at(T3, cylY(T3, RP - 0.006, YB, Y0 + E.z2calc, 20), M_.water, [XR, 0, 0]);
      const g = group(T3, LIVE.leg); LIVE.groups.push(g);
      return group(T3, at(T3, cylY(T3, RP, YB, YVENT, 24, true), M_.glass, [XR, 0, 0]), at(T3, ringY(T3, RP, RP + 0.012, YVENT - 0.03, YVENT, 24), M_.pipe, [XR, 0, 0]), at(T3, new T3.SphereGeometry(RP + 0.004, 16, 12), M_.pipe, [XR, YB, 0]), g); } },
  { id: 'takeoff', tag: '', name: T('ทางออกของเหลวหนักแบบปรับความสูงได้ (Adjustable take-off)', 'Adjustable heavy-liquid take-off'), noCut: true, explode: [0.75, 0, 0],
    func: T('จุดที่น้ำล้นออกจากท่อยก ความสูงของจุดนี้ (z2) กำหนดความสูงผิวแบ่งชั้น (z3) ใน Ex 16.4 ความหนาแน่นต่างกันเพียง 10 % ขยับทางออก 1 cm ผิวแบ่งชั้นจึงเลื่อน 10 cm ลองเลื่อนในแท็บ Live', 'Where the water overflows from the leg. Its height (z2) sets the interface height (z3). In Ex 16.4 the densities differ by only 10 %, so moving the take-off 1 cm moves the interface 10 cm. Try the slider in the Live tab.'),
    funcRef: TS('Eq. 16.8, p. 605; Ex 16.4, p. 608'),
    dimRef: T('เริ่มที่ 2.06 m ตามที่ Ex 16.4 คำนวณ หนังสือปัดเป็น 2.0 m ในภาพร่าง ปลอกเลื่อนเป็นการวาดของผู้จัดทำเพื่อให้ปรับได้', 'Starts at the 2.06 m calculated in Ex 16.4; the book rounds to 2.0 m in its sketch. The sliding sleeve is the author’s drawing, to make it adjustable'),
    build(T3) { const M_ = mats(T3), run = pipeX(T3, RP, XR + 0.03, XR + 0.75); 
      LIVE.branch = group(T3, at(T3, ringY(T3, RP + 0.001, RP + 0.018, -0.09, 0.09, 28), M_.sleeve, [XR, 0, 0]), at(T3, run, M_.pipe), at(T3, pipeX(T3, RP + 0.03, XR + 0.72, XR + 0.75), M_.pipe));
      LIVE.branch.position.y = Y0 + E.z2calc; return group(T3, LIVE.branch); } },
  { id: 'drains', tag: '', name: T('วาล์วระบายที่ผิวแบ่งชั้น (Interface drains)', 'Interface drain valves'), noCut: true, explode: [0.22, 0, 0],
    func: T('วาล์วเล็กรอบระดับผิวแบ่งชั้น ใช้ตรวจว่ามีอิมัลชันเกิดขึ้นหรือไม่ และระบายอิมัลชันที่สะสมออกเป็นระยะ', 'Small valves around the interface level, used to check for any tendency to form an emulsion and to drain off the emulsion that builds up there from time to time.'),
    funcRef: T('Towler & Sinnott (2022), Ex 16.4, p. 608; Perry & Green (2008), p. 15-97, Fig. 15-65', 'Towler & Sinnott (2022), Ex 16.4, p. 608; Perry & Green (2008), p. 15-97, Fig. 15-65'),
    dimRef: T('สามตัวตาม Fig. 15-65 ของ Perry ความสูง 1.0, 1.2 และ 1.4 m เป็นเชิงภาพ', 'Three, as in Perry Fig. 15-65; heights 1.0, 1.2 and 1.4 m are visual'),
    build(T3) { const M_ = mats(T3), g = [], w = [];
      ZDR.forEach(z => { g.push(radial(T3, pipeX(T3, 0.014, R - 0.02, R + 0.26, 14), AZD, Y0 + z), radial(T3, new T3.BoxGeometry(0.07, 0.05, 0.05).translate(R + 0.15, 0, 0), AZD, Y0 + z)); w.push(radial(T3, new T3.BoxGeometry(0.10, 0.01, 0.02).translate(R + 0.18, 0.04, 0), AZD, Y0 + z)); });
      return group(T3, at(T3, mergeGeometries(g), M_.valve), at(T3, mergeGeometries(w), M_.wheel)); } },
  { id: 'level', tag: '', name: T('เครื่องวัดผิวแบ่งชั้น (Interface level instrument)', 'Interface level instrument'), noCut: true, explode: [0.12, 0, -0.35],
    func: T('วัดตำแหน่งผิวแบ่งชั้น ใช้คุมวาล์วของเหลวหนักแทนท่อยกได้ เครื่องวัดที่ใช้กันมีแบบผลต่างความดัน แบบวัดการนำไฟฟ้า และแบบวัดความหนาแน่น เครื่องวัดเหล่านี้อุดตันได้ และชั้นหยดหรือชั้นอิมัลชันทำให้ใช้งานได้ไม่ดี', 'Senses the interface position; it can control a valve on the heavy liquid in place of the leg. Differential-pressure cells, conductance probes and density meters are commonly used. They can foul, and a dispersion band or rag layer can compromise them.'),
    funcRef: T('Towler & Sinnott (2022), pp. 605–606, Fig. 16.15; Perry & Green (2008), p. 15-97', 'Towler & Sinnott (2022), pp. 605–606, Fig. 16.15; Perry & Green (2008), p. 15-97'),
    dimRef: T('Ex 16.4 คุมผิวแบ่งชั้นด้วยท่อยก เครื่องวัดนี้วาดไว้เพื่อดูระดับเท่านั้น ขนาดและตำแหน่งเป็นเชิงภาพ', 'Ex 16.4 controls the interface with the leg; this instrument is drawn for indication only. Size and position are visual'),
    build(T3) { const M_ = mats(T3), x = R + 0.17, g = [cylY(T3, 0.03, Y0 + ZLG[0] - 0.05, Y0 + ZLG[1] + 0.05, 20).translate(x, 0, 0), new T3.BoxGeometry(0.12, 0.14, 0.11).translate(x, Y0 + ZLG[1] + 0.12, 0)];
      return at(T3, mergeGeometries(g.map(q => q.index ? q.toNonIndexed() : q)).rotateY(-AZL), M_.inst); } },
  { id: 'vent', tag: '', name: T('ท่อระบายด้านบนถัง (Vessel vent)', 'Vessel vent'), explode: [0, 0.12, 0],
    func: T('ระบายก๊าซที่สะสมเหนือชั้นน้ำมัน และทำให้ความดันเหนือของเหลวในถังเท่ากับที่ท่อยก สมดุลความดันในสมการ 16.8 คิดเฉพาะน้ำหนักของเหลว จึงใช้ได้เมื่อความดันสองด้านเท่ากัน (คำอธิบายของผู้จัดทำ)', 'Releases gas that collects above the oil and keeps the pressure above the liquid equal to that at the leg. The balance of Eq 16.8 counts only the liquid heads, so it holds when the two pressures are equal (author’s explanation).'),
    funcRef: T('Perry & Green (2008), pp. 15-98 ถึง 15-99, Figs. 15-65 และ 15-66', 'Perry & Green (2008), pp. 15-98 to 15-99, Figs. 15-65 and 15-66'), dimRef: T('เชิงภาพ ภาพร่างใน Ex 16.4 ไม่ได้แสดงท่อนี้', 'Visual; not shown in the Ex 16.4 sketch'),
    build(T3) { const M_ = mats(T3), y = Y0 + H; return group(T3, at(T3, ringY(T3, 0.02, 0.026, y - 0.02, y + 0.42, 20), M_.pipe), at(T3, ringY(T3, 0.02, 0.06, y + 0.10, y + 0.125, 28), M_.pipe)); } },
  { id: 'mhCover', tag: '', name: T('ฝา manhole', 'Manhole cover'), explode: [0, 0, 0.5],
    func: T('ฝาหน้าแปลนทึบปิดช่องที่ใช้เข้าไปตรวจและทำความสะอาดภายใน ห้ามใครยื่นหัวเข้าไปจนกว่าจะอนุญาตให้เข้า ระหว่างนั้นกั้นช่องที่เปิดไว้ (Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม)', 'Blind flange closing the opening used for inspection and cleaning inside. Nobody puts a head in until entry is permitted; until then the open manhole is barricaded (Kister writes for distillation columns; applied here by analogy).'),
    funcRef: KI('pp. 260, 262'), dimRef: T('ID 440 mm เชิงภาพ Ex 16.4 ไม่ได้กล่าวถึง manhole', '440 mm ID, visual; Ex 16.4 does not mention a manhole'),
    build(T3) { return at(T3, radial(T3, pipeX(T3, RMH + 0.05, R + 0.16, R + 0.19, 40), Math.PI / 2, Y0 + ZMH), mats(T3).cover); } },
  { id: 'piping', tag: '', name: T('ท่อต่อและวาล์วตัดแยก', 'Connected lines and isolation valves'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('ท่อป้อน ท่อน้ำมันออก และท่อน้ำออกใต้ถัง พร้อมวาล์วตัดแยกและวาล์วระบายจุดต่ำสองตัว (ใต้ถังและที่โคนท่อยก) ท่อป้อน 50 mm ทำให้ความเร็วเข้าราว 0.86 m/s ต่ำกว่า 1 m/s วาล์วอย่างเดียวไม่พอสำหรับการเข้าในถัง ต้องใส่ blind', 'Feed, oil outlet and water outlet under the vessel, with isolation valves and two low-point drains, under the vessel and at the foot of the leg. The 50 mm feed pipe gives an inlet velocity of about 0.86 m/s, below 1 m/s. Valves alone are not enough for vessel entry: the lines are blinded.'),
    funcRef: T('Towler & Sinnott (2022), Ex 16.4, p. 608; Kister (1990), p. 259', 'Towler & Sinnott (2022), Ex 16.4, p. 608; Kister (1990), p. 259'), dimRef: T('ท่อป้อน 50 mm ตาม Ex 16.4 ส่วนอื่นเป็นเชิงภาพ', 'Feed pipe 50 mm from Ex 16.4; the rest is visual'),
    build(T3) { const M_ = mats(T3), out = [];
      [ZF, Z1].forEach(z => out.push(at(T3, radial(T3, pipeX(T3, RP, R + 0.22, R + 1.05), Math.PI, Y0 + z), M_.pipe), ...valveX(T3, Math.PI, Y0 + z, 0.045, R + 0.62, M_)));
      out.push(at(T3, cylY(T3, RP, YB, Y0 - 0.12, 20), M_.pipe), at(T3, new T3.SphereGeometry(RP, 16, 10), M_.pipe, [0, YB, 0]), at(T3, radial(T3, pipeX(T3, RP, 0, XR), 0, YB), M_.pipe), ...valveX(T3, 0, YB, 0.045, 0.85, M_));
      [0.12, 1.2].forEach(x => out.push(at(T3, cylY(T3, 0.014, YB - 0.30, YB, 14), M_.pipe, [x, 0, 0]), at(T3, new T3.BoxGeometry(0.05, 0.07, 0.05), M_.valve, [x, YB - 0.16, 0]), at(T3, new T3.BoxGeometry(0.02, 0.01, 0.10), M_.wheel, [x, YB - 0.16, 0.05])));
      return group(T3, out); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นรูปเลข 8 ระหว่างหน้าแปลนฝั่งถังของวาล์ว ด้านแผ่นทึบปิดท่อสนิทเวลาเข้าในถัง (positive isolation) ต้องติดป้ายและลงในรายการ blind', 'Figure-8 plate between flanges on the vessel side of each valve; the blank side closes the line for vessel entry (positive isolation). Tagged and entered on the blind list.'),
    funcRef: T('Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), pp. 259, 292–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุน', 'Visual; drawn sliding down instead of swinging'),
    build(T3) { const M_ = mats(T3); return group(T3, spectacle(T3, Math.PI, Y0 + ZF, RP, R + 0.32, M_.blind), spectacle(T3, Math.PI, Y0 + Z1, RP, R + 0.32, M_.blind), spectacle(T3, 0, YB, RP, 0.45, M_.blind)); } },
];

// ---------- flow paths ----------
const BLUE = 0x1d4ed8, AMBER = 0xf59e0b;
function flowPaths() {
  const out = [], xb = -R + 0.09, f = Y0 + ZF, top = Y0 + Z1 - 0.05;
  [-0.22, 0, 0.22].forEach((z, j) => out.push({ color: AMBER, n: 34, pts: [[-(R + 1.0), f, 0], [-R, f, 0], [xb, f + 0.05, z * 0.4], [xb + 0.04, f + 0.24, z], [-0.15 + 0.15 * j, f + 0.45, z], [-0.15 + 0.12 * j, top - 0.15, z], [-R + 0.12, top + 0.03, 0], [-R - 0.05, Y0 + Z1, 0], [-(R + 1.0), Y0 + Z1, 0]] }));
  [-0.22, 0.22].forEach(z => out.push({ color: BLUE, n: 60, pts: [[-(R + 1.0), f - 0.01, 0], [-R, f - 0.01, 0], [xb, f - 0.05, z * 0.4], [xb + 0.04, f - 0.24, z], [-0.1, f - 0.5, z], [-0.02, Y0 + 0.25, z * 0.5], [0, Y0 + 0.02, 0], [0, YB + 0.05, 0], [0.05, YB, 0], [XR - 0.05, YB, 0], [XR, YB + 0.05, 0], [XR, Y0 + 1.2, 0], [XR, Y0 + 2.30, 0], [XR + 0.04, Y0 + 2.34, 0], [XR + 0.75, Y0 + 2.34, 0]] }));
  return out;
}

// ---------- field work: vessel entry for inspection (Kister 1990 + OSHA 29 CFR 1910.146 / .147) ----------
const fieldSteps = [
  { highlight: ['piping', 'oil', 'water'], title: T('1. หยุดป้อน', '1. Stop the feed'),
    text: T('หยุดสายป้อนตามขั้นตอนของโรงงานอย่างเป็นระเบียบ เพื่อไม่ให้การหยุดเพิ่มอันตราย เมื่อหยุดป้อนแล้วถังยังเต็มไปด้วยน้ำมันและน้ำ', 'Stop the feed in an orderly way by the site procedure, so the stoppage adds no hazard. With the feed stopped the vessel is still full of oil and water.'),
    ref: T('29 CFR 1910.147(d)(1)–(2), p. 493', '29 CFR 1910.147(d)(1)–(2), p. 493') },
  { loto: true, highlight: ['piping'], title: T('2. ล็อกวาล์ว ระบายของเหลว และยืนยันว่าเป็นศูนย์', '2. Lock the valves, drain and verify zero'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก แล้วปิด ล็อก และติดป้ายวาล์วตัดแยกทุกเส้น เปิดช่องระบายด้านบนไว้ให้อากาศหรือแก๊สเฉื่อยเข้าแทนที่ เพื่อไม่ให้เกิดสุญญากาศขณะระบาย แล้วระบายน้ำ ชั้นหยด และน้ำมันออกทางวาล์วระบายจุดต่ำไปยังที่รับที่เหมาะสม ถ้าของเหลวไวไฟให้ใช้แก๊สเฉื่อย (การจัดขั้นตอนระบายเป็นของผู้จัดทำ) ระบายของเหลวที่ค้างในท่อยกออกทางวาล์วระบายที่โคนท่อ และระบายท่อช่วงที่ถูกตัดแยกด้วย แล้วยืนยันว่าความดันเป็นศูนย์ก่อนเริ่มงาน', 'Tell the affected people before any lock goes on. Then close, lock and tag the isolation valve on every line. Keep the top vent open so that air or inert gas replaces the liquid and no vacuum forms, then drain the water, the band and the oil through the low-point drain to a suitable receiver; use inert gas if the liquid is flammable (the draining arrangement is the author’s). Drain the liquid trapped in the leg, through the drain at its foot, and in the blocked-in pipes too, and verify zero pressure before work starts.'),
    ref: T('29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494', '29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494') },
  { loto: true, highlight: ['vent', 'shell'], title: T('3. ไล่ของไหลค้างด้วยแก๊สเฉื่อย (purge)', '3. Purge the residual process fluid'),
    text: T('Ex 16.4 บอกเพียงว่าเป็นน้ำมันเบา ไม่ได้บอกชนิดหรือจุดวาบไฟ ถ้าน้ำมันไวไฟหรือเป็นอันตราย ให้ไล่ด้วยแก๊สเฉื่อยตอนหยุดเดินเครื่อง ไนโตรเจนใช้บ่อยที่สุด ถ้าจะ steam-out เพื่อไล่สารที่ค้างก่อนให้คนเข้า ให้ purge ด้วยไนโตรเจนก่อนอบไอน้ำ ตรวจความบริสุทธิ์ของแก๊ส purge ก่อนใช้ เปิดวาล์ว vent และ drain เป็นระยะไม่ให้มีมุมอับ purge ต่อจนผลวิเคราะห์ที่ vent และ drain ทุกจุดไม่เกินค่าที่กำหนด แล้วระบายแก๊ส purge จนความดันเป็นศูนย์ก่อนคลายหน้าแปลนในขั้นที่ 4 (Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม) การทำ inerting ทำให้บรรยากาศขาดออกซิเจนถึงระดับอันตรายต่อชีวิต (IDLH) ไนโตรเจนทำให้ขาดอากาศหายใจได้เร็ว เข้าได้หลังระบายอากาศและตรวจบรรยากาศผ่านเท่านั้น', 'Ex 16.4 says only “a light oil”; it gives neither its identity nor its flash point. If the oil is combustible or hazardous, purge with an inert gas at shutdown; nitrogen is the most common. If the vessel is to be steamed out to drive out residues before entry, purge with nitrogen before steaming. Test the purge gas purity before use. Open vents and drains intermittently so no dead pockets are left, and purge until the analyses at every vent and drain do not exceed the set value; then vent the purge gas to zero pressure before flanges are cracked in step 4 (Kister, written for columns; applied here by analogy). Inerting produces an IDLH oxygen-deficient atmosphere, and nitrogen can quickly cause asphyxiation: entry only after ventilation and a passing atmosphere test.'),
    ref: T('Kister (1990), Sec. 11.3, pp. 289–291; p. 295; Sec. 11.8, p. 302; 29 CFR 1910.146(b), p. 468', 'Kister (1990), Sec. 11.3, pp. 289–291; p. 295; Sec. 11.8, p. 302; 29 CFR 1910.146(b), p. 468') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, -SPEC, 0] }], highlight: ['blinds'], title: T('4. ใส่ blind (positive isolation)', '4. Fit the blinds (positive isolation)'),
    text: T('ใส่ blind (หรือปลดท่อ) ทุกเส้นที่ต่อกับถัง ติดใกล้ถังที่สุดและอยู่ฝั่งถังของวาล์ว การปิดวาล์วอย่างเดียวใช้ไม่ได้ ท่อ vent ควรปลดออก และท่อระบายที่ผิวแบ่งชั้นต้องปลดหรือ blind ด้วยถ้าต่อกับระบบอื่น ท่อระบายใต้ถังต้องปลดออกจากที่รับหรือ blind ด้วย เพราะต่ออยู่ฝั่งถังของ blind ที่ท่อน้ำ blind ตัวนั้นจึงไม่ได้ตัดแยกท่อนี้ และให้ปลดท่อระบายที่โคนท่อยกด้วย (ในภาพไม่ได้วาดการปลดท่อ vent และท่อระบาย) ตัดไฟที่จ่ายให้เครื่องวัดผิวแบ่งชั้นและล็อกไว้ ถ้าเครื่องวัดมีแหล่งกำเนิดรังสีให้ถอดออกหรือกำบัง ระวังอย่างยิ่งตอนคลายหน้าแปลน และบันทึกรายการ blind และท่อที่ปลดไว้', 'Blind (or disconnect) every line to the vessel, as close to it as possible and on its side of the valve; closing valves is not enough. The vent line is best fully disconnected, and the interface drains are disconnected or blinded too if they connect to another system. Disconnect the drain under the vessel from its receiver, or blind it: it joins on the vessel side of the water-line blind, so that blind does not isolate it. Disconnect the leg drain as well (disconnecting the vent and drains is not drawn). Lock out the electrical supply to the interface instrument, and remove or shield any radiation source it has. Take extreme care when cracking flanges, and keep a list of the blinds and the disconnected lines.'),
    ref: T('Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467', 'Kister (1990), Sec. 10.3, p. 259; Sec. 11.4, pp. 292–293; 29 CFR 1910.146(b), p. 467') },
  { loto: true, moves: [{ parts: ['mhCover'], by: [0.55, 0, 0.3] }], title: T('5. เปิด manhole และระบายอากาศ', '5. Open the manhole and ventilate'),
    text: T('เปิด manhole แล้วกั้นไว้ ใช้พัดลมเป่าอากาศเข้าจากด้านล่างขึ้นบน ไม่ใช้พัดลมดูดออก เพราะแก๊สผสมที่ติดไฟได้อาจผ่านใบพัด ช่องลมเข้าอยู่ในอากาศสะอาด และเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ข้างใน Ex 16.4 ไม่ระบุอุณหภูมิ ถ้าถังร้อนให้ทำให้เย็นก่อน (ผู้จัดทำเพิ่ม)', 'Open the manhole and barricade it. Use a fan to force air in, from the bottom up, not an exhaust fan, because a combustible mixture could pass through its impeller. Keep the intake in clean air and the fan running while anyone is inside. Ex 16.4 gives no temperature; if the vessel is hot, cool it first (author’s note).'),
    ref: KI('Sec. 10.3, pp. 260, 262') },
  { loto: true, highlight: ['mhCover'], title: T('6. ตรวจบรรยากาศภายใน', '6. Test the atmosphere inside'),
    text: T('ก่อนเข้าต้องวัดได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LFL และสารพิษต่ำกว่าค่าที่อนุญาต วัดตามลำดับ: ออกซิเจนก่อน แล้วแก๊สไวไฟ แล้วจึงแก๊สพิษ เก็บตัวอย่างจากข้างใน ไม่ใช่ใกล้ manhole และวัดซ้ำเป็นระยะ', 'Before entry: oxygen 19.5–23.5 %, flammables below 10 % of the LFL, toxics below their permissible limits. Test in this order: oxygen first, then combustible gases, then toxic gases. Sample from inside, not near the manhole, and retest periodically.'),
    ref: T('29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; Kister (1990), Sec. 10.3, p. 260', '29 CFR 1910.146(b), p. 468; (d)(5)(i), (iii), p. 472; Kister (1990), Sec. 10.3, p. 260') },
  { loto: true, highlight: ['mhCover'], title: T('7. ใบอนุญาตเข้า ผู้เฝ้า และแผนช่วยเหลือ', '7. Entry permit, attendant and rescue plan'),
    text: T('ผู้รับผิดชอบออกใบอนุญาตเข้าเป็นลายลักษณ์อักษร ระบุงาน เวลา และข้อกำหนด มีผู้เฝ้าที่ manhole ตลอดเวลาที่มีคนอยู่ข้างใน พร้อมอุปกรณ์และแผนช่วยเหลือ ผู้เข้าสวมชุดป้องกันที่เหมาะกับอันตรายตลอดเวลา', 'A written entry permit names the work, the time and the conditions. An attendant stays at the manhole while anyone is inside, with rescue equipment and a plan. Protective clothing suited to the hazards is worn inside at all times.'),
    ref: T('Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472', 'Kister (1990), Sec. 10.3, pp. 258–261; 29 CFR 1910.146(d)(6), p. 472') },
  { loto: true, cut: true, highlight: ['baffle', 'drains', 'level', 'riser'], title: T('8. ตรวจภายใน', '8. Inspect the internals'),
    text: T('ตรวจว่าแผ่นกั้นหน้าท่อป้อนแน่นและไม่เสียรูป หัวต่อของวาล์วระบายที่ผิวแบ่งชั้นและหัวต่อเครื่องวัดไม่อุดตัน ก้นถังและทางออกไม่มีตะกอนหรือคราบ และช่องระบายที่ท่อยกเปิดโล่ง (รายการตรวจจัดโดยผู้จัดทำ) Perry ระบุว่าเครื่องวัดผิวแบ่งชั้นอาจอุดตันได้', 'Check that the feed baffle is tight and undamaged, the interface-drain and instrument nozzles are clear, the bottom and outlet are free of sediment and deposits, and the vent on the leg is open (checklist arranged by the author). Perry notes that interface instruments can be prone to fouling.'),
    ref: PE('p. 15-97') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCover'], title: T('9. ปิดถัง ถอด blind และปลด LOTO', '9. Box up, remove the blinds and release LOTO'),
    text: T('ตรวจว่าเครื่องมือและของทุกชิ้นออกและทุกคนออกแล้ว ปิด manhole ถอด blind ตามรายการ ต่อท่อ vent และท่อระบายที่ปลดไว้ในขั้นที่ 4 กลับ และตรวจว่าวาล์วระบายปิดแล้ว ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง จากนั้นแจ้งผู้เกี่ยวข้องว่าปลดกุญแจแล้วก่อนเดินเครื่อง ถ้าน้ำมันไวไฟหรือเป็นอันตราย ให้ไล่อากาศออกด้วยแก๊สเฉื่อยก่อนเติมของเหลว (Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม)', 'Check that all tools and materials are out and everyone is out; close the manhole, and remove the blinds against the list. Reconnect the vent and drain lines disconnected in step 4 and check that the drain valves are closed. Each person removes their own lock; then tell the affected people that the locks are off, before anything is started. If the oil is combustible or hazardous, purge the air out with an inert gas before refilling (Kister, written for columns; applied here by analogy).'),
    ref: T('Kister (1990), Sec. 11.3, p. 289; Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494', 'Kister (1990), Sec. 11.3, p. 289; Sec. 11.4, p. 292; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const faults = [
  { id: 'interface', parts: ['takeoff', 'band', 'riser'], title: T('ผิวแบ่งชั้นเลื่อนจากตำแหน่งออกแบบ', 'Interface away from its design height'),
    symptom: T('น้ำมันออกไปกับน้ำเมื่อผิวต่ำเกินไป หรือน้ำออกไปกับน้ำมันเมื่อผิวสูงเกินไป (คำอธิบายทั่วไปของผู้จัดทำ)', 'Oil leaves with the water when the interface is too low, or water with the oil when it is too high (general description by the author).'),
    cause: T('ความสูงทางออกหรือความหนาแน่นเปลี่ยน ท่อยกใช้ได้ดีเมื่อความหนาแน่นของสองเฟสและความหนาชั้นหยดไม่เปลี่ยนมาก เมื่อความหนาแน่นใกล้กัน ต้องวัดตำแหน่งผิวแบ่งชั้นให้แม่นยำ ลองตั้งทางออกเป็น 2.0 m หรือเปลี่ยนความหนาแน่นในแท็บ Live', 'The take-off height or a density has changed. A leg works well only while the two densities and the band height do not change much. When the densities are close, the interface position has to be measured accurately. Set the take-off to 2.0 m, or change a density, in the Live tab.'),
    remedy: T('คำนวณความสูงทางออกใหม่ด้วยสมการ 16.8 แล้วปรับทางออก หรือใช้เครื่องวัดผิวแบ่งชั้นคุมวาล์ว', 'Recalculate the take-off height with Eq 16.8 and adjust it, or control a valve from an interface instrument.'),
    ref: T('Towler & Sinnott (2022), pp. 605–606; Perry & Green (2008), p. 15-97', 'Towler & Sinnott (2022), pp. 605–606; Perry & Green (2008), p. 15-97') },
  { id: 'emulsion', parts: ['band', 'drains'], title: T('อิมัลชันสะสมที่ผิวแบ่งชั้น (Rag layer)', 'Emulsion building up at the interface (rag layer)'),
    symptom: T('มีชั้นขุ่นระหว่างน้ำมันกับน้ำ ตัวอย่างจากวาล์วระบายที่ผิวแบ่งชั้นไม่แยกชั้น (คำอธิบายทั่วไปของผู้จัดทำ)', 'A cloudy layer between the oil and the water; samples from the interface drains do not separate (general description by the author).'),
    cause: T('อิมัลชันหรือชั้น rag สะสมที่ผิวแบ่งชั้น สารลดแรงตึงผิวหรือของแข็งละเอียดทำให้การกระจายตัวเสถียร', 'An emulsion or rag layer collects at the interface; surface-active components or fine solids can stabilise the dispersion.'),
    remedy: T('ระบายชั้นนี้ออกทางวาล์วที่ผิวแบ่งชั้นเป็นระยะตามจำเป็น', 'Drain it off through the interface valves from time to time, as necessary.'),
    ref: T('Towler & Sinnott (2022), p. 608; Perry & Green (2008), p. 15-97 และ Table 15-24', 'Towler & Sinnott (2022), p. 608; Perry & Green (2008), p. 15-97 and Table 15-24') },
  { id: 'jet', parts: ['baffle', 'piping'], title: T('ลำของเหลวเข้าเร็วเกินไป', 'Feed jet too fast'),
    symptom: T('ชั้นของเหลวถูกกวน ทั้งสองเฟสที่ออกขุ่นขึ้น (คำอธิบายทั่วไปของผู้จัดทำ)', 'The layers are stirred up and both outlets turn cloudier (general description by the author).'),
    cause: T('ความเร็วเข้าสูงเกินราว 1 m/s ทำให้เกิดลำของเหลวที่รบกวนชั้น ลองเพิ่มอัตราไหลในแท็บ Live', 'An inlet velocity above about 1 m/s forms a jet that disturbs the layers. Raise the flow rates in the Live tab.'),
    remedy: T('ขยายท่อป้อนช่วง 1–2 m สุดท้ายก่อนถึงถัง หรือใส่แผ่นกั้นหน้าท่อป้อน', 'Enlarge the last 1 to 2 m of the feed line, or fit a baffle plate in front of the feed pipe.'),
    ref: T('Towler & Sinnott (2022), p. 608; Perry & Green (2008), pp. 15-97 ถึง 15-98', 'Towler & Sinnott (2022), p. 608; Perry & Green (2008), pp. 15-97 to 15-98') },
  { id: 'overload', parts: ['water', 'shell'], title: T('น้ำไหลเร็วกว่าหยดน้ำมันลอย', 'Water moving faster than the droplets rise'),
    symptom: T('มีน้ำมันในน้ำที่ออกจากก้นถัง (คำอธิบายทั่วไปของผู้จัดทำ)', 'Oil in the water leaving the bottom (general description by the author).'),
    cause: T('อัตราน้ำสูงขึ้น น้ำหนืดขึ้น หรือหยดเล็กลง จน uc มากกว่า ud ถังที่วาดไว้พอดีกับเงื่อนไขนี้อยู่แล้ว จึงไม่มีส่วนเผื่อ', 'More water, more viscous water or smaller droplets make uc larger than ud. The vessel drawn already sits at this limit, so it has no margin.'),
    remedy: T('เพิ่มพื้นที่ผิวแบ่งชั้น เช่นถังใหญ่ขึ้นหรือใช้ถังนอน Perry ระบุว่ามักเผื่อ 20 %', 'Increase the interface area: a larger vessel or a horizontal one. Perry notes that a safety factor of 20 percent is often applied.'),
    ref: T('Towler & Sinnott (2022), Eq. 16.9, p. 606; Perry & Green (2008), pp. 15-97, 15-99', 'Towler & Sinnott (2022), Eq. 16.9, p. 606; Perry & Green (2008), pp. 15-97, 15-99') },
  { id: 'siphon', parts: ['riser', 'takeoff'], title: T('ช่องระบายของท่อยกอุดตัน เกิดกาลักน้ำ', 'Blocked vent on the leg: siphoning'),
    symptom: T('น้ำไหลออกไม่สม่ำเสมอและผิวแบ่งชั้นลดลง (คำอธิบายทั่วไปของผู้จัดทำ)', 'The water flow surges and the interface falls (general description by the author).'),
    cause: T('ถ้าช่องระบายที่จุดสูงปิด ท่อที่ไหลลงต่อจากทางออกอาจเต็มและเกิดกาลักน้ำ ดูดน้ำออกจากถัง (ใช้คำอธิบายของ Kister เรื่องท่อ reflux โดยอนุโลม)', 'With the high-point vent closed, the line running down from the take-off can fill and siphon, pulling water out of the vessel (Kister’s account of reflux lines, applied by analogy).'),
    remedy: T('ตรวจให้ช่องระบายที่จุดสูงเปิดโล่ง ช่องนี้ทำหน้าที่ตัดกาลักน้ำ', 'Keep the high-point vent open; it serves as the siphon breaker.'),
    ref: T('Kister (1990), p. 120; Towler & Sinnott (2022), Fig. 16.13, p. 605', 'Kister (1990), p. 120; Towler & Sinnott (2022), Fig. 16.13, p. 605') },
  { id: 'levelfoul', parts: ['level'], title: T('เครื่องวัดผิวแบ่งชั้นอ่านค่าผิด', 'False interface reading'),
    symptom: T('ค่าที่อ่านได้ไม่ตรงกับตัวอย่างจากวาล์วระบายที่ผิวแบ่งชั้น (คำอธิบายทั่วไปของผู้จัดทำ)', 'The reading disagrees with samples from the interface drains (general description by the author).'),
    cause: T('เครื่องวัดอุดตัน หรือมีชั้นหยดหรือชั้น rag ที่ทำให้เครื่องวัดทำงานได้ไม่ดี', 'The instrument has fouled, or a dispersion band or rag layer compromises it.'),
    remedy: T('ทำความสะอาดเครื่องวัด (คำแนะนำของผู้จัดทำ) หรือใช้ท่อยก (overflow leg) คุมผิวแบ่งชั้นแทน', 'Clean the instrument (author’s advice), or control the interface with an overflow leg instead.'),
    ref: PE('p. 15-97') },
];

// ---------- quiz ----------
const quiz = [
  { part: 'takeoff', distractors: ['drains', 'vent', 'baffle'], why: T('ความสูงของทางออกนี้กำหนดความสูงผิวแบ่งชั้น (สมการ 16.8)', 'The height of this take-off sets the interface height (Eq 16.8).') },
  { part: 'band', distractors: ['oil', 'water', 'baffle'], why: T('หยดที่รอรวมตัวที่ผิวแบ่งชั้น ราว 10 % ของความสูงถัง', 'Droplets waiting to coalesce at the interface, about 10 % of the height.') },
  { part: 'riser', distractors: ['level', 'piping', 'vent'], why: T('น้ำในท่อนี้สมดุลกับสองชั้นในถัง', 'The water in this leg balances the two layers in the vessel.') },
  { part: 'baffle', distractors: ['blinds', 'mhCover', 'legs'], why: T('แผ่นที่หยุดลำของเหลวจากท่อป้อน', 'The plate that breaks the feed jet.') },
  { part: 'drains', distractors: ['level', 'takeoff', 'blinds'], why: T('ใช้ตรวจและระบายอิมัลชันที่ผิวแบ่งชั้น', 'Used to check for emulsion at the interface and drain it.') },
  { part: 'oil', distractors: ['water', 'band', 'shell'], why: T('ของเหลวเบาอยู่ชั้นบน ออกที่ 2.16 m', 'The light liquid is on top and leaves at 2.16 m.') },
  { part: 'water', distractors: ['oil', 'band', 'shell'], why: T('ของเหลวหนักอยู่ชั้นล่าง ออกที่ก้นถัง', 'The heavy liquid is at the bottom and leaves there.') },
  { part: 'level', distractors: ['riser', 'drains', 'piping'], why: T('เครื่องวัดตำแหน่งผิวแบ่งชั้น', 'It senses the position of the interface.') },
  { part: 'vent', distractors: ['takeoff', 'riser', 'drains'], why: T('ระบายก๊าซเหนือชั้นน้ำมัน', 'It releases gas from above the oil.') },
  { part: 'blinds', distractors: ['piping', 'mhCover', 'drains'], why: T('แผ่นรูปเลข 8 สำหรับ positive isolation', 'Figure-8 plate for positive isolation.') },
];

// ---------- performance panel ----------
const P = { tab: 'live', ...DEF };
const INPUTS = [
  { sym: T('อัตราน้ำมัน', 'Oil rate'), unit: 'kg/h', def: '1000', range: '200–3000', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('อัตราน้ำ', 'Water rate'), unit: 'kg/h', def: '5000', range: '1000–12000', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ขนาดหยดน้ำมัน', 'Oil droplet size'), unit: 'µm', def: '150', range: '50–400', src: T('p. 606: สมมติ 150 µm ซึ่งเล็กกว่าขนาดที่พบทั่วไปมาก · ช่วงเชิงสอน', 'p. 606: 150 µm assumed, well below the sizes normally found · teaching range') },
  { sym: T('ความหนาแน่นน้ำมัน', 'Oil density'), unit: 'kg/m³', def: '900', range: '750–960', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความหนาแน่นน้ำ', 'Water density'), unit: 'kg/m³', def: '1000', range: '980–1100', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความหนืดน้ำมัน', 'Oil viscosity'), unit: 'mN·s/m²', def: '3', range: '0.5–20', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความหนืดน้ำ', 'Water viscosity'), unit: 'mN·s/m²', def: '1', range: '0.3–2', src: T('Ex 16.4, p. 607 · ช่วงเชิงสอน', 'Ex 16.4, p. 607 · teaching range') },
  { sym: T('ความสูงทางออกน้ำ z2', 'Water take-off height z2'), unit: 'm', def: '2.06', range: '1.80–2.16', src: T('Ex 16.4, p. 608: คำนวณได้ 2.06 แล้วปัดเป็น 2.0 · ช่วงเชิงสอน', 'Ex 16.4, p. 608: 2.06 calculated, then “say 2.0” · teaching range') },
  { sym: T('คงที่: D · ความสูง · ทางออกน้ำมัน · ชั้นหยด · ท่อป้อน', 'Fixed: D · height · oil take-off · band · feed pipe'), unit: 'm', def: '1.2 · 2.4 · 2.16 · 0.24 · 0.050', range: T('ไม่ปรับ', 'not adjustable'), src: T('Ex 16.4, pp. 607–608', 'Ex 16.4, pp. 607–608') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
function ctl(box_, label, v, min, max, step, show, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาด decanter และผิวแบ่งชั้น (คำนวณสด)' : 'Decanter sizing and interface (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
const STATE = {
  ok: T('ชั้นหยดอยู่ในช่วงใช้งาน', 'band inside the vessel'), low: T('ชั้นหยดลงถึงก้นถัง', 'band reaches the bottom'), high: T('ชั้นหยดถึงทางออกน้ำมัน', 'band reaches the oil take-off'),
  oilout: T('ผิวแบ่งชั้นหลุดลงก้นถัง น้ำมันออกทางท่อน้ำ', 'interface lost at the bottom: oil leaves by the water line'), waterover: T('ผิวแบ่งชั้นถึงทางออกน้ำมัน น้ำออกทางท่อน้ำมัน', 'interface at the oil take-off: water leaves by the oil line'),
};
let cutLive = null;                                      // the layers are inside the vessel: open the cutaway for the Live tab, restore on leaving
function liveTab(panel, api) {
  const th = api.lang === 'th', L = api.L;
  if (cutLive === null) { cutLive = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  if (api.S.explodeTarget) api.ui.setExplode(0);         // the layers are hidden while exploded
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตาม Ex 16.4 (z2 2.06 m)' : 'Ex 16.4 values (z2 2.06 m)', DEF], [th ? 'หนังสือปัดเป็น 2.0 m' : 'Book’s rounded 2.0 m', { ...DEF, z2: E.z2say }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (label, k, a, b, s, show) => ctl(c, label, P[k], a, b, s, show, v => { P[k] = v; upd(); });
  add(th ? 'ความสูงทางออกน้ำ z2' : 'Water take-off z2', 'z2', 1.80, 2.16, 0.005, v => v.toFixed(3) + ' m');
  add(th ? 'อัตราน้ำมัน' : 'Oil rate', 'oil', 200, 3000, 50, v => v.toFixed(0) + ' kg/h');
  add(th ? 'อัตราน้ำ' : 'Water rate', 'water', 1000, 12000, 100, v => v.toFixed(0) + ' kg/h');
  add(th ? 'ขนาดหยดน้ำมัน' : 'Oil droplet size', 'dd', 50, 400, 5, v => v.toFixed(0) + ' µm');
  add(th ? 'ความหนาแน่นน้ำมัน' : 'Oil density', 'rhoO', 750, 960, 5, v => v.toFixed(0) + ' kg/m³');
  add(th ? 'ความหนาแน่นน้ำ' : 'Water density', 'rhoW', 980, 1100, 5, v => v.toFixed(0) + ' kg/m³');
  add(th ? 'ความหนืดน้ำมัน' : 'Oil viscosity', 'muO', 0.5, 20, 0.5, v => v.toFixed(1) + ' mN·s/m²');
  add(th ? 'ความหนืดน้ำ' : 'Water viscosity', 'muW', 0.3, 2, 0.1, v => v.toFixed(1) + ' mN·s/m²');
  const cv = document.createElement('canvas'); cv.className = 'eq-chart'; panel.appendChild(cv);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.4.1, pp. 605–608: ud สมการ 16.10 ไม่เกิน 4×10⁻³ m/s · uc < ud สมการ 16.9 · ผิวแบ่งชั้นจากสมการ 16.8 จัดรูปหา z3 โดยผู้จัดทำ ไม่คิดแรงเสียดทานในท่อ · ชั้นหยด 10 % ของความสูง · เวลาในชั้นหยดที่แนะนำ 2–5 นาที · ใช้กับกรณีน้ำมันกระจายตัวในน้ำเท่านั้น'
    : 'Method of Towler & Sinnott (2022) §16.4.1, pp. 605–608: ud Eq. 16.10, capped at 4×10⁻³ m/s · uc < ud Eq. 16.9 · interface from Eq. 16.8, rearranged by the author for z3, pipe friction neglected · band 10 % of the height · 2–5 minutes recommended in the band · valid only for oil dispersed in water'}</div>`);
  function upd() {
    const h = M.live(P), ln = [];
    for (let z = 1.80; z <= 2.1601; z += 0.005) { const y = M.interfaceAt(Z1, z, P.rhoO, P.rhoW); if (y >= 0 && y <= Z1) ln.push([z, y]); }
    const onLine = h.z3 >= 0 && h.z3 <= Z1, hw = h.band / 2;       // no point on the chart once the interface has left the vessel
    api.drawChart(cv, { x: [1.78, 2.18], y: [0, 2.4], xLabel: th ? 'ความสูงทางออกน้ำ z2, m' : 'Water take-off height z2, m', yLabel: th ? 'ความสูงผิวแบ่งชั้น z3, m' : 'Interface height z3, m',
      series: [{ pts: ln, color: '#1d4ed8', label: th ? 'สมการ 16.8' : 'Eq. 16.8' }, { pts: [[1.78, hw], [2.18, hw]], color: '#b91c1c', label: th ? 'ชั้นหยดถึงก้นถัง' : 'band at the bottom', dash: [5, 4] },
        { pts: [[1.78, Z1 - hw], [2.18, Z1 - hw]], color: '#b45309', label: th ? 'ชั้นหยดถึงทางออกน้ำมัน' : 'band at the oil take-off', dash: [5, 4] }],
      points: onLine ? [{ x: P.z2, y: h.z3, color: '#111827', label: th ? 'จุดนี้' : 'this case' }] : [] });
    const bd = (c_, t) => `<span class="eq-badge ${c_}">${t}</span>`, ok = (b, t) => bd(b ? 'b-ok' : 'b-bad', t);
    const settle = h.ok.settle ? bd('b-ok', 'OK') : h.ok.edge ? bd('b-warn', th ? 'อยู่ที่ขีดจำกัดพอดี' : 'at the limit') : bd('b-bad', th ? 'น้ำมันติดไปกับน้ำ' : 'oil carried out');
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ผิวแบ่งชั้น z3 · ชั้นหยด' : 'Interface z3 · band'}</td><td>${h.state === 'oilout' ? '≤ 0' : h.state === 'waterover' ? '≥ ' + Z1.toFixed(2) : h.z3.toFixed(2)} m · ${h.band.toFixed(2)} m ${ok(h.state === 'ok', L(STATE[h.state]))}</td></tr>
      <tr><td>${th ? 'ขยับทางออก 1 cm ผิวเลื่อน' : 'Interface shift per 1 cm of take-off'}</td><td>${h.sens.toFixed(1)} cm</td></tr>
      <tr><td>${th ? 'z2 ที่ทำให้ผิวอยู่ที่ 1.2 m' : 'z2 that puts the interface at 1.2 m'}</td><td>${h.z2half.toFixed(3)} m</td></tr>
      <tr><td>${th ? 'ความเร็วลอยตัวของหยด ud' : 'Droplet settling velocity ud'}</td><td>${(h.ud * 1e3).toFixed(3)} mm/s</td></tr>
      <tr><td>${th ? 'ความเร็วน้ำ uc / ud' : 'Water velocity uc / ud'}</td><td>${(h.uc * 1e3).toFixed(3)} mm/s · ${h.ratio.toFixed(3)} ${settle}</td></tr>
      <tr><td>${th ? 'D ที่ต้องการ / D ที่วาด' : 'D needed / D drawn'}</td><td>${h.Dneed.toFixed(3)} / ${D.toFixed(3)} m</td></tr>
      <tr><td>${th ? 'เวลาในชั้นหยด' : 'Time in the band'}</td><td>${h.tBand.toFixed(0)} s ${bd(h.ok.tBand ? 'b-ok' : 'b-warn', h.ok.tBand ? '2–5 min' : (th ? 'นอกช่วง 2–5 นาที' : 'outside 2–5 min'))}</td></tr>
      <tr><td>${th ? 'หยดน้ำที่อาจติดไปกับน้ำมัน' : 'Water droplet that could leave with the oil'}</td><td>${h.dW.toFixed(0)} µm ${ok(h.ok.drop, h.ok.drop ? '< 150 µm' : '≥ 150 µm')}</td></tr>
      <tr><td>${th ? 'ความเร็วในท่อป้อน 50 mm' : 'Velocity in the 50 mm feed pipe'}</td><td>${h.vIn.toFixed(2)} m/s ${ok(h.ok.inlet, h.ok.inlet ? '< 1 m/s' : '≥ 1 m/s')}</td></tr></table>
      ${h.ok.edge ? `<div class="eq-warnline">${th ? 'D ที่คำนวณได้คือ 1.201 m แต่หนังสือใช้ 1.2 m ถังจึงอยู่ที่ขีดจำกัดพอดี ไม่มีส่วนเผื่อ Perry & Green (2008), p. 15-99 ระบุว่ามักเผื่อ 20 %' : 'The calculated D is 1.201 m and the book uses 1.2 m, so the vessel sits at the limit with no margin. Perry & Green (2008), p. 15-99, note that a safety factor of 20 percent is often applied.'}</div>` : ''}
      ${h.capped ? `<div class="eq-warnline">${th ? 'สมการ 16.10 ให้ค่าเกิน 4 mm/s จึงใช้ 4 mm/s ตาม p. 606' : 'Eq. 16.10 gives more than 4 mm/s, so 4 mm/s is used (p. 606)'}</div>` : ''}
      ${Math.abs(P.z2 - E.z2say) < 1e-6 && P.rhoO === E.rhoO && P.rhoW === E.rhoW ? `<div class="eq-warnline">${th ? 'หนังสือปัด 2.06 เป็น 2.0 m แต่สมการ 16.8 ให้ผิวแบ่งชั้นที่ 0.56 m ไม่ใช่ 1.2 m ที่ใช้ออกแบบ สมการนี้ไม่คิด head loss ในท่อ' : 'The book rounds 2.06 to 2.0 m, but Eq. 16.8 then puts the interface at 0.56 m, not at the 1.2 m taken for the design. The equation neglects the head loss in the pipe.'}</div>` : ''}
      ${h.Lo > h.Lc ? `<div class="eq-warnline">${th ? 'อัตราไหลเชิงปริมาตรของน้ำมันมากกว่าน้ำ ตรวจก่อนว่าเฟสใดกระจายตัว วิธีนี้ใช้เมื่อน้ำมันกระจายในน้ำเท่านั้น (หมายเหตุของผู้จัดทำ)' : 'The oil volume flow exceeds the water flow. Check which phase is dispersed: this method holds only for oil dispersed in water (author’s note).'}</div>` : ''}
      <div class="eq-src">${th ? `head loss 1 cm ในท่อยกจะยกผิวแบ่งชั้นขึ้น ${h.sens.toFixed(1)} cm (ผู้จัดทำคิดจากสมการ 15-184 ของ Perry & Green (2008), p. 15-97) · uc คิดจากหน้าตัดเต็ม 1.2 m แม้ผิวแบ่งชั้นจะอยู่ในหัวล่าง` : `1 cm of head loss in the leg raises the interface ${h.sens.toFixed(1)} cm (author’s calculation from Eq 15-184 of Perry & Green (2008), p. 15-97) · uc uses the full 1.2 m circle even when the interface lies in the bottom head`}</div>
      <div class="eq-src">${th ? 'โมเดล 3D วาดถังตาม Ex 16.4 เสมอ เฉพาะทางออกน้ำ ชั้นน้ำมัน ชั้นหยด และชั้นน้ำที่ขยับตามค่าในแท็บนี้ ที่ z2 2.06 m ผิวอยู่ที่ 1.16 m เพราะ 2.06 ปัดมาจาก 2.064' : 'The 3D model always draws the Ex 16.4 vessel; only the water take-off and the oil, band and water layers move with this tab. At z2 = 2.06 m the interface is at 1.16 m, because 2.06 is rounded from 2.064.'}</div>`;
    setLive(h, P.z2);
    api.setFlowRate(Math.min(2.5, Math.max(0.3, (h.Lc + h.Lo) / (LIVE0.Lc + LIVE0.Lo))));
  }
  upd();
}
function checkTab(panel, api) {
  setLive(LIVE0, DEF.z2); api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 16.4 (Towler & Sinnott 2022, pp. 607–608) เกณฑ์ 0.5 % เพราะทุกค่ามาจากสูตร ไม่ได้ปรับค่าใดให้ผ่าน หนังสือพิมพ์คำตอบเพียงสองถึงสามตัวเลข ข้อที่ไม่ผ่านทุกข้อมาจากการปัดนี้ ข้อที่มี b คิดซ้ำจากค่ากลางทางที่หนังสือพิมพ์' : 'Values computed here against the Ex 16.4 answers (Towler & Sinnott 2022, pp. 607–608). Tolerance 0.5 %, since every value comes from a formula; nothing was tuned to pass. The book prints two or three figures, and every FAIL comes from that rounding. The “b” rows recompute from the intermediate values the book prints.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  setLive(LIVE0, DEF.z2); api.setFlowRate(1);
  const th = api.lang === 'th', L = api.L;
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${r.unit}<br><span class="eq-src">${L(r.src)}</span></td><td>${r.def} [${typeof r.range === 'string' ? r.range : L(r.range)}]</td></tr>`).join('')}</table>`);
}

let cutBefore = null, blue = null;
function onStep(api, i, st) {
  LIVE.drained = i >= 1;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
function onFrame(api) {
  const vis = !LIVE.drained && api.S.explode < 0.03; LIVE.groups.forEach(g => { g.visible = vis; });
  if (!api.S.flow || api.S.mode === 'field') return;         // water particles turn off at the take-off, wherever it is set
  if (!blue) { blue = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.material.color && o.material.color.getHex() === BLUE) blue.push(o); }); }
  const m = new api.THREE.Matrix4(), y = Y0 + LIVE.z2;
  blue.forEach(b => { for (let i = 0; i < b.count; i++) { b.getMatrixAt(i, m); if (m.elements[12] > XR - 0.03 && m.elements[13] > y) { m.elements[13] = y; b.setMatrixAt(i, m); } } b.instanceMatrix.needsUpdate = true; });
}
function onClose(api) {
  if (cutLive !== null && api) { const c = cutLive; cutLive = null; if (api.S.cut !== c) api.ui.setCut(c); }
  setLive(LIVE0, DEF.z2); if (api && api.setFlowRate) api.setFlowRate(1);
}

export default {
  id: 'decanter', kicker: T('Equipment3D · ถังแยกของเหลว–ของเหลว', 'Equipment3D · Liquid–liquid decanter'),
  title: T('Vertical Liquid–Liquid Decanter', 'Vertical Liquid–Liquid Decanter'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.4 (น้ำมัน 1000 kg/h กระจายในน้ำ 5000 kg/h, D 1.2 m, สูง 2.4 m) · ทางออกน้ำปรับความสูงได้', 'Teaching composite: sizes from Towler & Sinnott Ex 16.4 (oil 1000 kg/h dispersed in water 5000 kg/h, D 1.2 m, height 2.4 m) · adjustable water take-off'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจากแนวปฏิบัติใน Kister (1990) Sec. 10–11 (เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม) และ 29 CFR 1910.146/.147 แหล่งเหล่านี้ไม่ได้ให้ลำดับงานเป็นขั้น ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from the guidelines in Kister (1990) Sec. 10–11 (written for distillation columns; applied here by analogy) and 29 CFR 1910.146/.147, which do not give a numbered sequence; always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: flowPaths(), particleR: 0.014, onStep, onFrame,
  lotoAt: [[-(R + 0.62), Y0 + ZF + 0.42, 0.1, 'piping'], [-(R + 0.62), Y0 + Z1 + 0.42, 0.1, 'piping'], [0.85, YB + 0.42, 0.1, 'piping']], lotoScale: 2.2,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.45, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: diameter, height, feed size and height, both take-off heights and the interface drains from Towler &amp; Sinnott Ex 16.4; the heavy-liquid leg with its vent from Fig. 16.13. Heights are measured from the lowest point of the vessel and the heads lie inside the 2.4 m, the author’s reading of the p. 608 sketch. The feed baffle, the vessel vent and the number of drains follow Perry’s Figs. 15-65 and 15-66. The sliding take-off sleeve, clear leg, interface instrument, legs, manhole, valves and blinds are visual. Kister’s guidance is written for distillation columns and is applied here by analogy. Not modelled: coalescers, plate packs and the horizontal decanter of Fig. 16.14.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.4.1, pp. 605–607; Ex 16.4, pp. 607–608; Eqs 16.8–16.10; Figs. 16.13 and 16.15.',
    'Perry, R. H., &amp; Green, D. W. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Section 15, Gravity decanters, pp. 15-97 to 15-99; Eq. 15-184; Table 15-24; Figs. 15-65 and 15-66.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. p. 120; Sec. 10.3, pp. 258–262; Sec. 11.3, pp. 289–291; Sec. 11.4, pp. 292–293; p. 295; Sec. 11.8, p. 302.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(5)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
  ],
};
