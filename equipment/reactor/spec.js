// Jacketed agitated reactor — Equipment3D item 9 (A1)
// Sizes from Towler & Sinnott (2022) Ex 19.15–19.16 (vessel 1.5 m, hemispherical base, flat flanged top; jacket 1 m high, 75 mm gap, spiral at 200 mm pitch;
// flat-blade disc turbine 0.6 m, baffled). Turbine and baffle proportions, seal, coupling, gearbox and mounting after Paul, Atiemo-Obeng & Kresta (2004).
// Piping, valves, frame, support collar and all heights not given by the example are the author's (visual).
import * as M from './model.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const same = s => T(s, s);
const TS = p => same('Towler & Sinnott (2022), ' + p);
const PA = p => same('Paul et al. (2004), ' + p);
const VIS = T('เชิงภาพทั้งหมด', 'All visual');

// ---------- dimensions (m) ----------
const E = M.EX, R = E.Dv / 2, TW = E.tw, RO = R + TW;             // ID 1.5 m, wall 10 mm (Ex 19.15–19.16)
const YT = 1.55, J0 = 1.60, J1 = J0 + E.Hj, YF = 2.95, YL = 2.74;  // tangent line, jacket 1 m high (Ex 19.15), flange face, liquid level (heights visual)
const RJ = RO + E.gap, TJ = 0.008;                                // 75 mm jacket gap (Ex 19.15); jacket wall visual
const YI = 1.62, D = E.Da, RS = 0.03;                             // turbine 0.6 m (Ex 19.16); height and shaft visual
const YB = YT - R;                                                // lowest inside point of the hemispherical base
const YN = YF + 0.06, YG = YN + 0.16;                             // lid top; mixer nozzle face
const YC1 = YG + 0.24, YS = YC1 + 0.10, YU = YS + 0.32, YP = YU + 0.14;   // cartridge top; lower and upper coupling faces; pedestal top
const XE = 1.75, SP = 0.17;                                       // line ends; spacing of the figure-8 blinds
const LN = {                                                      // pipe runs (visual): points, radius
  feed: { p: [[0.46, YN, -0.36], [0.46, 3.50, -0.36], [XE, 3.50, -0.36]], r: 0.032 },
  n2: { p: [[0.46, YN, 0.30], [0.46, 3.28, 0.30], [XE, 3.28, 0.30]], r: 0.022 },
  vent: { p: [[-0.24, YN, -0.56], [-0.24, 3.42, -0.56], [-XE, 3.42, -0.56]], r: 0.032 },
  out: { p: [[0, YB, 0], [0, 0.42, 0], [XE, 0.42, 0]], r: 0.04 },
  jin: { p: [[RJ, J0 + 0.10, 0], [XE, J0 + 0.10, 0]], r: 0.045 },
  jout: { p: [[RJ, J1 - 0.10, 0], [XE, J1 - 0.10, 0]], r: 0.045 },
};
const VALVES = [['feed', 1.42], ['n2', 1.42], ['out', 1.42], ['jin', 1.42], ['jout', 1.42]], BLINDS = [['feed', 0.86], ['n2', 0.86], ['out', 0.60], ['jin', 1.12], ['jout', 1.12]];
const end = k => LN[k].p[LN[k].p.length - 1];
const DEF = M.DEF, LIVE0 = M.live(DEF), BOOK = M.book(), DUTY = M.dutyCheck();

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  MAT = {
    shell: m(0xb8c4cf, 0.55, 0.38), jacket: m(0x5b8db8, 0.35, 0.5), spiral: m(0xd99a2b, 0.45, 0.45), lid: m(0x9fb0bf, 0.55, 0.4), baffle: m(0x7f93a6, 0.55, 0.4), imp: m(0xdadfe4, 0.75, 0.28), shaft: m(0xaab4bd, 0.8, 0.28),
    pipe: m(0x9ca3af, 0.6, 0.45), cool: m(0x3b82c4, 0.35, 0.5), warm: m(0xc2703d, 0.35, 0.5), valve: m(0x2f5d8a, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), blind: m(0xe0a100, 0.5, 0.45), dark: m(0x22262b, 0.1, 0.9), steel: m(0x7b8794, 0.45, 0.55), bolt: m(0x4b5563, 0.7, 0.4),
    gear: m(0x2f6f62, 0.35, 0.5), motor: m(0x35518a, 0.35, 0.5), ped: m(0x64748b, 0.4, 0.55), coup: m(0xc4622d, 0.45, 0.45), house: m(0x8d9aa7, 0.6, 0.4), carbon: m(0x2b2f36, 0.2, 0.6), sic: m(0x3f7d5a, 0.25, 0.45), spring: m(0xd4b106, 0.6, 0.35), ball: m(0xf3f4f6, 0.85, 0.2), tab: m(0x0e7490, 0.3, 0.5),
    pot: m(0x9b6bb3, 0.35, 0.45), duct: m(0xf59e0b, 0.05, 0.85, { side: T3.DoubleSide }), fan: m(0x15803d, 0.3, 0.5), frame: m(0x4b5563, 0.35, 0.6), foul: m(0x7a4a24, 0.05, 0.95, { side: T3.DoubleSide }), crack: m(0xdc2626, 0.1, 0.6),
    liquid: m(0x7cc4d8, 0.0, 0.15, { transparent: true, opacity: 0.34, depthWrite: false }),
  };
  MAT.liquid.userData.noHatch = MAT.duct.userData.noHatch = MAT.foul.userData.noHatch = MAT.crack.userData.noHatch = true;
  Object.entries({ carbon: 0x111827, sic: 0x15803d, house: 0x64748b, spring: 0xb45309, ball: 0x9ca3af }).forEach(([k, c]) => { MAT[k].userData.capColor = c; });   // section colours that tell the seal parts apart
  return MAT;
}

// ---------- geometry helpers (y up) ----------
const revY = (T3, pts, seg = 72) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(Math.max(r, 1e-4), y)), seg);
function tube(T3, pts, r, seg = 16) {                              // straight pipe runs with ball corners, one geometry
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 10); s.translate(...pts[i]); gs.push(s); }
  }
  return mergeGeometries(gs);
}
const discX = (T3, r, t, p, seg = 28) => { const g = new T3.CylinderGeometry(r, r, t, seg); g.rotateZ(Math.PI / 2); g.translate(...p); return g; };
const boxG = (T3, sx, sy, sz, p, ry = 0) => { const g = new T3.BoxGeometry(sx, sy, sz); g.translate(...p); if (ry) g.rotateY(ry); return g; };
function boltsY(T3, r, n, rb, y0, y1, c = [0, 0]) { return mergeGeometries(Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return cylY(T3, rb, y0, y1, 6).translate(c[0] + r * Math.cos(a), 0, c[1] + r * Math.sin(a)); })); }
// spiral baffle: closed strip of rectangular section, wound up the annulus from J0 to J1
function helix(T3, r0, r1, t, turns, seg) {
  const pos = [], idx = [], n = turns * seg;
  for (let i = 0; i <= n; i++) { const a = i / seg * Math.PI * 2, y = J0 + t / 2 + (E.Hj - t) * i / n, c = Math.cos(a), s = -Math.sin(a);
    [[r0, -t / 2], [r1, -t / 2], [r1, t / 2], [r0, t / 2]].forEach(([r, h]) => pos.push(r * c, y + h, r * s)); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  idx.push(0, 2, 1, 0, 3, 2); const e = n * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
// figure-8 blind on a line running along x; the open ring is in the line, the blank above it
function spectacle(T3, p, rr, sp) {
  return mergeGeometries([discX(T3, rr + 0.028, 0.016, p), discX(T3, rr + 0.028, 0.016, [p[0], p[1] + sp, p[2]]), boxG(T3, 0.016, Math.max(0.01, sp - 2 * rr - 0.05), 0.03, [p[0], p[1] + sp / 2, p[2]])]);
}

// ---------- live state ----------
const LIVE = { rot: [], ang: 0, rpm: E.rpm, liquid: null, body: null, foulJ: null, foulV: null, crack: null, potLevel: null, tabs: null, vent: null, bench: null, cap: null, drop: null, fault: null, perf: null, step: -1, level: 1 };

// ---------- parts ----------
const f1 = (v, d = 1) => v.toFixed(d);
const parts = [
  { id: 'shell', tag: '', name: T('ถังและก้นครึ่งทรงกลม (Vessel, hemispherical base)', 'Vessel with hemispherical base'), explode: [0, 0, 0],
    func: T(`บรรจุสารที่ทำปฏิกิริยา ผนังทรงกระบอกช่วงที่มีแจ็กเก็ตหุ้มสูง 1 m เป็นพื้นที่แลกเปลี่ยนความร้อน ${f1(M.AREA, 2)} m² (π × 1.5 × 1) ผนังสเตนเลส 10 mm มีความต้านทานเกือบหนึ่งในสามของทั้งหมดเมื่อผิวสะอาด ก้นโค้งไม่มีมุมให้ของแข็งสะสม`, `Holds the reacting contents. The 1 m of cylinder inside the jacket is the heat transfer surface, ${f1(M.AREA, 2)} m² (π × 1.5 × 1). The 10 mm stainless wall is almost a third of the total resistance when clean. A dished bottom has no corners where solids can collect.`),
    funcRef: same('Towler & Sinnott (2022), Ex 19.15–19.16, pp. 938–939; Paul et al. (2004), p. 351'), dimRef: T('เส้นผ่านศูนย์กลาง 1.5 m ก้นครึ่งทรงกลม และผนัง 10 mm ตาม Ex 19.15–19.16 ความสูงรวมและหน้าแปลนเป็นเชิงภาพ', 'Diameter 1.5 m, hemispherical base and 10 mm wall from Ex 19.15–19.16; total height and flange visual'),
    build(T3) { const M_ = mats(T3), o = [], i = [], n = 20;
      for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + k / n * Math.PI / 2; o.push([RO * Math.cos(a), YT + RO * Math.sin(a)]); i.push([R * Math.cos(a), YT + R * Math.sin(a)]); }
      const body = revY(T3, [...o, [RO, YF - 0.05], [0.88, YF - 0.05], [0.88, YF], [R, YF], ...i.reverse(), o[0]]);
      LIVE.foulJ = at(T3, ringY(T3, RO, RO + 0.012, J0, J1), M_.foul); LIVE.foulV = at(T3, ringY(T3, R - 0.012, R, J0, J1), M_.foul);
      LIVE.crack = at(T3, mergeGeometries(Array.from({ length: 34 }, (_, k) => { const a = k / 34 * Math.PI * 2, w = 0.05 + 0.06 * ((k * 7) % 5) / 5; return boxG(T3, 0.012, 0.010, w, [R - 0.004, J1 - 0.02 + 0.03 * ((k * 3) % 4) / 3, 0], a); })), M_.crack);
      LIVE.foulJ.visible = LIVE.foulV.visible = LIVE.crack.visible = false;
      return group(T3, at(T3, body, M_.shell), LIVE.foulJ, LIVE.foulV, LIVE.crack); } },
  { id: 'lid', tag: '', name: T('ฝาบนแบบแบน (Flat flanged top)', 'Flat flanged top'), explode: [0, 0, 0],
    func: T('ปิดด้านบนของถัง และรับน้ำหนักกับแรงพลวัตของชุดขับผ่านหัวต่อที่เสริมแผ่นยัน หัวต่อที่ออกแบบตามความดันอย่างเดียวอาจไม่แข็งพอสำหรับเครื่องกวน ใบพัดนี้กว้าง 0.6 m ใหญ่กว่า manway จึงต้องเอาออกทางฝาที่ถอดได้', 'Closes the vessel and carries the weight and dynamic loads of the drive through a gusseted nozzle. A nozzle designed for pressure only may be too weak for a mixer. The 0.6 m turbine is wider than the manway, so it has to come out through the removable top.'),
    funcRef: same('Towler & Sinnott (2022), Ex 19.15, p. 938; Paul et al. (2004), pp. 1313–1315; EEUA (1963), p. 46'), dimRef: T('ฝาแบนตาม Ex 19.15 ความหนา สลัก และหัวต่อเป็นเชิงภาพ พัดลม ท่อลม และแผ่นครอบหัวต่อปรากฏเฉพาะในขั้นตอนภาคสนาม', 'Flat top from Ex 19.15; thickness, bolts and nozzle visual. The fan, duct and nozzle cover appear only in the field procedure'),
    build(T3) { const M_ = mats(T3), MW = [-0.50, 0];
      const g = [ringY(T3, 0.13, 0.27, YF, YN), ringY(T3, 0.70, 0.88, YF, YN), ringY(T3, 0.13, 0.145, YN, YG), ringY(T3, 0.13, 0.20, YG - 0.025, YG)];
      const sh = new T3.Shape(); sh.absarc(0, 0, 0.72, 0, Math.PI * 2); const h1 = new T3.Path(); h1.absarc(0, 0, 0.25, 0, Math.PI * 2, true); const h2 = new T3.Path(); h2.absarc(MW[0], 0, 0.20, 0, Math.PI * 2, true); sh.holes.push(h2);
      const h3 = new T3.Path(); h3.absarc(0, 0, 0.26, 0, Math.PI * 2, true); sh.holes.push(h3);
      const pl = new T3.ExtrudeGeometry(sh, { depth: YN - YF, bevelEnabled: false, curveSegments: 40 }); pl.rotateX(Math.PI / 2); pl.translate(0, YN, 0); pl.deleteAttribute('uv'); g.forEach(x => x.deleteAttribute('uv'));
      const mw = ringY(T3, 0.20, 0.215, YN, YN + 0.09).translate(MW[0], 0, 0), mf = ringY(T3, 0.20, 0.235, YN + 0.07, YN + 0.09).translate(MW[0], 0, 0);
      const gus = [45, 135, 225, 315].map(a => boxG(T3, 0.10, 0.09, 0.012, [0.19, YN + 0.045, 0], a * Math.PI / 180));
      const parts_ = [...g.map(x => x.toNonIndexed()), pl, ...[mw, mf, ...gus].map(x => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; })];
      const duct = group(T3, at(T3, tube(T3, [[-1.75, 0.38, 1.25], [-1.75, 3.42, 1.25], [-0.50, 3.42, 0], [-0.50, 1.22, 0]], 0.055), M_.duct), at(T3, mergeGeometries([boxG(T3, 0.30, 0.30, 0.30, [-1.75, 0.23, 1.25])]), M_.fan), at(T3, cylY(T3, 0.11, -0.17, -0.15, 24).rotateZ(Math.PI / 2).translate(-1.75, 0.23, 1.25), M_.dark));
      LIVE.duct = duct; duct.visible = false; LIVE.lidCover = at(T3, ringY(T3, RS + 0.004, 0.158, YG + 0.001, YG + 0.012), M_.blind); LIVE.lidCover.visible = false;
      return group(T3, at(T3, mergeGeometries(parts_), M_.lid), at(T3, boltsY(T3, 0.82, 28, 0.014, YF - 0.075, YN + 0.025), M_.bolt), duct, LIVE.lidCover); } },
  { id: 'jacket', tag: '', name: T('แจ็กเก็ต (Jacket)', 'Jacket'), explode: [-2.15, 0, 0],
    func: T('ทรงกระบอกชั้นนอกที่หุ้มผนังถัง น้ำเย็นไหลในช่องระหว่างผนังสองชั้นและรับความร้อนผ่านผนังถัง แจ็กเก็ตธรรมดาแบบนี้ใช้ได้ถึงราว 10 bar ถ้าไม่มีแผ่นนำทาง การถ่ายเทความร้อนเป็นการพาแบบธรรมชาติเป็นหลัก h เพียง 200–400 W/m²°C', 'An outer cylinder around the vessel wall. Chilled water flows in the annular space and takes heat through the wall. Conventional jackets suit pressures up to about 10 bar. Without baffles the heat transfer is mainly natural convection, only 200–400 W/m²°C.'),
    funcRef: TS('pp. 934–936; Fig. 19.68'), dimRef: T('สูง 1 m และช่องว่าง 75 mm ตาม Ex 19.15 (หนังสือให้ช่วง 50–300 mm, p. 935) ความหนาผนังเป็นเชิงภาพ', 'Height 1 m and gap 75 mm from Ex 19.15 (range 50–300 mm, p. 935); wall thickness visual'),
    build(T3) { return at(T3, mergeGeometries([ringY(T3, RJ, RJ + TJ, J0, J1), ringY(T3, RO, RJ + TJ, J0 - 0.014, J0), ringY(T3, RO, RJ + TJ, J1, J1 + 0.014)]), mats(T3).jacket); } },
  { id: 'spiral', tag: '', name: T('แผ่นเกลียวในแจ็กเก็ต (Spiral baffle)', 'Spiral baffle'), explode: [-4.15, 0, 0],
    func: T(`บังคับน้ำให้วนรอบถังในช่องแคบ แทนที่จะไหลตรงขึ้นไป หน้าตัดช่อง 75 × 200 mm ทำให้น้ำเร็ว ${f1(BOOK.u, 2)} m/s และได้ hj ${f1(BOOK.hj, 0)} W/m²°C แลกกับความดันตกราว 1 kPa`, `Forces the water around the vessel in a narrow channel instead of straight up. The 75 × 200 mm channel gives ${f1(BOOK.u, 2)} m/s and hj ${f1(BOOK.hj, 0)} W/m²°C, at the cost of about 1 kPa pressure drop.`),
    funcRef: TS('pp. 934–935, Fig. 19.69a; Ex 19.15, p. 938'), dimRef: T('ระยะพิทช์ 200 mm ตาม Ex 19.15 หนังสือนับ 5 รอบจากความสูง 1 m ในภาพน้ำวน 4 รอบระหว่างหัวต่อเข้ากับออก เพราะปลายช่องเป็นรูปลิ่ม ความหนาแผ่นเป็นเชิงภาพ', 'Pitch 200 mm from Ex 19.15. The book counts 5 turns over the 1 m height; between the nozzles drawn the water makes 4, because the channel ends are wedges. Plate thickness visual'),
    build(T3) { return at(T3, helix(T3, RO + 0.002, RJ - 0.002, 0.012, E.Hj / E.pitch, 72), mats(T3).spiral); } },
  { id: 'jlines', tag: '', name: T('ท่อน้ำเย็นเข้าและออกแจ็กเก็ต', 'Jacket water lines'), noCut: true, explode: [0, 0, 0],
    func: T('น้ำเย็น 32,500 kg/h เข้าด้านล่าง (น้ำเงิน) ที่ 10 °C และออกด้านบน (ส้ม) ที่ 20 °C ตามโจทย์ การจัดให้เข้าล่างออกบน พร้อมท่อ drain ที่จุดต่ำสุดและ vent ที่จุดสูงสุดของแจ็กเก็ต เป็นของผู้จัดทำ', 'Chilled water, 32,500 kg/h, enters at the bottom (blue) at 10 °C and leaves at the top (orange) at 20 °C, as stated in the example. Bottom inlet, top outlet, and the small drain and vent at the lowest and highest points of the jacket are the author’s arrangement.'),
    funcRef: TS('Ex 19.15, p. 938'), dimRef: T('อัตราไหลและอุณหภูมิตาม Ex 19.15 ตำแหน่งและขนาดท่อเป็นเชิงภาพ', 'Flow and temperatures from Ex 19.15; positions and pipe sizes visual'),
    build(T3) { const M_ = mats(T3), s = (y, d) => tube(T3, [[-RJ, y, 0], [-RJ - 0.16, y, 0], [-RJ - 0.16, y + d, 0]], 0.014, 10), v = (y, d) => boxG(T3, 0.05, 0.06, 0.05, [-RJ - 0.16, y + d * 0.55, 0]);
      const fl = k => { const y = LN[k].p[0][1]; return [discX(T3, 0.085, 0.02, [1.02, y, 0]), discX(T3, 0.085, 0.02, [1.02 + 0.2, y, 0]), discX(T3, 0.085, 0.02, [XE, y, 0])]; };
      return group(T3, at(T3, mergeGeometries([tube(T3, LN.jin.p, LN.jin.r), ...fl('jin')]), M_.cool), at(T3, mergeGeometries([tube(T3, LN.jout.p, LN.jout.r), ...fl('jout')]), M_.warm),
        at(T3, mergeGeometries([s(J0 + 0.03, -0.16), s(J1 - 0.03, 0.16)]), M_.pipe), at(T3, mergeGeometries([v(J0 + 0.03, -0.16), v(J1 - 0.03, 0.16)]), M_.valve)); } },
  { id: 'impeller', tag: '', name: T('ใบพัดจานหกใบ (Disc turbine, Rushton)', 'Disc turbine (Rushton)'), noCut: true, explode: [4.15, 0, 0],
    func: T('ใบตรงหกใบติดบนจาน เหวี่ยงของเหลวออกตามแนวรัศมีไปชนผนัง แล้วแยกเป็นวงไหลบนและล่าง ความเร็วรอบและเส้นผ่านศูนย์กลางของใบพัดกำหนด Reynolds number จึงกำหนด hv ด้านในถังด้วย', 'Six flat blades on a disc throw the liquid outward to the wall, where it splits into an upper and a lower loop. Impeller speed and diameter set the Reynolds number, and so the inside coefficient hv.'),
    funcRef: same('Paul et al. (2004), p. 356; Towler & Sinnott (2022), p. 937; Ex 19.16, p. 939'), dimRef: T('เส้นผ่านศูนย์กลาง 0.6 m ตาม Ex 19.16 ใบยาว D/4 และกว้าง D/5 ตามสัดส่วนมาตรฐานของ Paul et al. p. 356 จานวาดที่ 0.70 D อยู่ระหว่าง 0.66 กับ 0.75 D ที่หนังสือให้ ความสูงจากก้นเป็นเชิงภาพ', 'Diameter 0.6 m from Ex 19.16; blade length D/4 and width D/5 from the standard proportions in Paul et al., p. 356; disc drawn at 0.70 D, between the 0.66 and 0.75 D given there; height above the base visual'),
    build(T3) { const M_ = mats(T3), g = group(T3, at(T3, mergeGeometries([cylY(T3, 0.35 * D, YI - 0.005, YI + 0.005, 60), ...Array.from({ length: 6 }, (_, k) => boxG(T3, D / 4, D / 5, 0.010, [D / 2 - D / 8, YI, 0], k * Math.PI / 3))]), M_.imp), at(T3, ringY(T3, RS + 0.001, 0.058, YI - 0.06, YI + 0.07), M_.shaft), at(T3, boxG(T3, 0.03, 0.022, 0.022, [0.062, YI + 0.045, 0]), M_.bolt));
      LIVE.rot.push(g); return g; } },
  { id: 'shaft', tag: '', name: T('เพลากวนแบบแขวน (Overhung shaft)', 'Overhung agitator shaft'), noCut: true, explode: [4.15, 0, 0],
    func: T('ส่งแรงบิดจากชุดขับไปยังใบพัด ยึดเฉพาะด้านบน ไม่มีแบริ่งที่ก้นถัง จึงต้องรับแรงดัดจากของเหลวด้วย ความเร็วเดินเครื่องต้องห่างจากความถี่ธรรมชาติของเพลากับใบพัด', 'Carries the drive torque to the turbine. It is held only at the top, with no bearing in the vessel, so it also takes bending loads from the liquid. The running speed must stay away from the natural frequency of shaft and impeller.'),
    funcRef: PA('pp. 1287–1288, Fig. 21-32; p. 1296'), dimRef: T('ขนาดและความยาวเป็นเชิงภาพ ไม่ได้คำนวณความเร็ววิกฤต', 'Diameter and length visual; the critical speed is not calculated'),
    build(T3) { const M_ = mats(T3), g = group(T3, at(T3, mergeGeometries([cylY(T3, RS, YI - 0.08, YS, 32), boxG(T3, 0.012, 0.08, 0.012, [RS, YS - 0.06, 0])]), M_.shaft)); LIVE.rot.push(g); return g; } },
  { id: 'support', tag: '', name: T('ปลอกคอและบ่ารับเพลา (Shaft support collar)', 'Shaft support collar and seat'), noCut: true, explode: [0, 0, 0],
    func: T('เมื่อถอดข้อต่อ เพลาจะลดลงราว 12 mm จนปลอกคอวางบนบ่าในหัวต่อ น้ำหนักเพลากับใบพัดจึงลงที่ฝาถังและเปลี่ยนซีลได้โดยไม่ต้องยกเพลาออก ขณะเดินเครื่องปลอกคอลอยเหนือบ่า (การจัดของผู้จัดทำ ไม่มีในตำราที่อ้าง)', 'When the coupling is taken out, the shaft settles about 12 mm until its collar rests on a seat in the nozzle. The lid then carries shaft and turbine, and the seal can be changed without lifting them out. In operation the collar runs clear of the seat (author’s arrangement, not from the cited books).'),
    funcRef: T('การจัดของผู้จัดทำ', 'Author’s arrangement'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), y = YN + 0.05, c = group(T3, at(T3, ringY(T3, RS, 0.085, y + 0.032, y + 0.062), M_.coup)); LIVE.collar = c; LIVE.rot.push(c); return group(T3, at(T3, ringY(T3, 0.05, 0.131, y, y + 0.02), M_.steel), c); } },
  { id: 'baffles', tag: '', name: T('แผ่นกั้นในถัง (Wall baffles)', 'Wall baffles'), explode: [2.75, 0, 0],
    func: T('แผ่นตั้งสี่แผ่นที่ผนัง เปลี่ยนการหมุนวนทั้งก้อนให้เป็นการไหลขึ้นลงทั่วถัง และทำให้ใบพัดใช้กำลังมากขึ้น สมการ hv ของ Ex 19.16 ใช้กับถังที่มีแผ่นกั้น', 'Four vertical plates at the wall. They turn bulk rotation into top-to-bottom flow, and raise the power the impeller draws. The hv equation of Ex 19.16 is for a baffled vessel.'),
    funcRef: same('Paul et al. (2004), p. 350; Towler & Sinnott (2022), Eq. 19.70c, p. 937'), dimRef: T('กว้าง T/10 = 150 mm (ช่วง T/12–T/10) และห่างผนัง 1.5 % ของ T = 22.5 mm ตาม Paul et al. p. 350 ความยาวและขายึดเป็นเชิงภาพ', 'Width T/10 = 150 mm (range T/12–T/10) and wall gap 1.5 % of T = 22.5 mm from Paul et al., p. 350; length and brackets visual'),
    build(T3) { const w = E.Dv / 10, gp = 0.015 * E.Dv, y0 = 1.62, y1 = 2.86, g = [];
      [45, 135, 225, 315].forEach(d => { const a = d * Math.PI / 180; g.push(boxG(T3, w, y1 - y0, 0.012, [R - gp - w / 2, (y0 + y1) / 2, 0], a)); [1.75, 2.75].forEach(y => g.push(boxG(T3, gp + 0.03, 0.04, 0.024, [R - gp / 2 - 0.013, y, 0], a))); });
      return at(T3, mergeGeometries(g), mats(T3).baffle); } },
  { id: 'liquid', tag: '', name: T('สารในถัง (Contents)', 'Contents'), noShadow: true, explode: [0, 0, 0],
    func: T('ของเหลวที่ต้องการระบายความร้อน ความหนาแน่น 850 kg/m³ ความหนืด 80 mPa·s หนังสือไม่บอกว่าเป็นสารอะไร และไม่บอกอุณหภูมิของสาร', 'The liquid to be cooled: density 850 kg/m³, viscosity 80 mPa·s. The book does not say what it is, nor its temperature.'),
    funcRef: TS('Ex 19.16, p. 939'), dimRef: T('ระดับของเหลวเป็นเชิงภาพ', 'Liquid level visual'),
    build(T3) { const n = 20, i = []; for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + k / n * Math.PI / 2; i.push([(R - 0.004) * Math.cos(a), YT + (R - 0.004) * Math.sin(a)]); }
      LIVE.liquid = at(T3, revY(T3, [...i, [R - 0.004, YL], [0, YL]], 56), mats(T3).liquid); LIVE.liquid.renderOrder = 2; return LIVE.liquid; } },
  { id: 'seal', tag: '', name: T('ซีลเชิงกลคู่แบบ cartridge (Double mechanical seal)', 'Double mechanical seal, cartridge'), explode: [0, 0.10, 0.75],
    func: T('กันสารในถังรั่วตามเพลา มีหน้าซีลสองคู่ แต่ละคู่คือวงแหวนที่หมุน (ดำ) กดกับวงแหวนที่อยู่นิ่ง (เขียว) ด้วยสปริง ระหว่างสองคู่มีของไหลกั้นที่ความดันสูงกว่าในถัง ถ้ารั่วจึงเป็นของไหลกั้นที่รั่วออก ไม่ใช่สารในถัง แบริ่งระหว่างซีลช่วยลดการแกว่งของเพลา แบบ cartridge ถอดออกได้ทั้งชุดแล้วซ่อมบนโต๊ะ', 'Stops the contents leaking along the shaft. It has two pairs of faces; in each, a rotating ring (black) is pressed by springs against a stationary ring (green). Between the pairs is a barrier fluid at a higher pressure than the vessel, so what leaks is barrier fluid, not contents. A bearing between the seals reduces shaft deflection. A cartridge comes out as one unit and is repaired on the bench.'),
    funcRef: PA('pp. 1280–1285, Fig. 21-28'), dimRef: T('ขนาดและรูปร่างภายในทั้งหมดเป็นเชิงภาพและวาดใหญ่กว่าจริง', 'All sizes and internal shapes visual, drawn oversize'),
    build(T3) { const M_ = mats(T3), y = YG, r0 = RS + 0.001, r1 = RS + 0.008;
      const house = revY(T3, [[0.062, y], [0.16, y], [0.16, y + 0.022], [0.112, y + 0.022], [0.112, y + 0.196], [0.055, y + 0.196], [0.055, y + 0.180], [0.094, y + 0.180], [0.094, y + 0.018], [0.062, y + 0.018], [0.062, y]].reverse(), 56);
      const st = [ringY(T3, 0.050, 0.093, y + 0.020, y + 0.036), ringY(T3, 0.050, 0.093, y + 0.160, y + 0.176)], ro = [ringY(T3, r1, 0.074, y + 0.037, y + 0.055), ringY(T3, r1, 0.074, y + 0.141, y + 0.159)];
      const sp = [y + 0.056, y + 0.121].flatMap(yy => Array.from({ length: 8 }, (_, k) => cylY(T3, 0.006, yy, yy + 0.020, 8).translate(0.058 * Math.cos(k * Math.PI / 4 + 0.2), 0, 0.058 * Math.sin(k * Math.PI / 4 + 0.2))));
      const hold = ringY(T3, r1, 0.076, y + 0.0765, y + 0.082), hold2 = ringY(T3, r1, 0.076, y + 0.114, y + 0.1205);
      const race = ringY(T3, 0.084, 0.0935, y + 0.086, y + 0.110), race2 = ringY(T3, r1, 0.056, y + 0.086, y + 0.110), balls = Array.from({ length: 14 }, (_, k) => new T3.SphereGeometry(0.0125, 12, 8).translate(0.070 * Math.cos(k * Math.PI / 7), y + 0.098, 0.070 * Math.sin(k * Math.PI / 7)));
      const sleeve = mergeGeometries([ringY(T3, r0, r1, y - 0.004, y + 0.236), ringY(T3, r1, 0.052, y + 0.206, y + 0.234), hold, hold2]);
      return group(T3, at(T3, house, M_.house), at(T3, mergeGeometries(st), M_.sic), at(T3, mergeGeometries(ro), M_.carbon), at(T3, mergeGeometries(sp), M_.spring), at(T3, mergeGeometries([race, race2]), M_.steel), at(T3, mergeGeometries(balls), M_.ball), at(T3, sleeve, M_.shaft), at(T3, boltsY(T3, 0.142, 8, 0.009, y + 0.018, y + 0.034), M_.bolt)); } },
  { id: 'tabs', tag: '', name: T('แผ่นตั้งศูนย์ของซีล (Centring tabs)', 'Seal centring tabs'), noCut: true, explode: [0.50, 0, 0.35],
    func: T('ยึดปลอกของ cartridge ให้อยู่ตรงศูนย์และตำแหน่งที่ตั้งจากโรงงานระหว่างติดตั้งหรือถอด ต้องเอาออกหลังขันซีลเข้าที่และล็อกปลอกคอกับเพลาแล้ว และเก็บไว้ใช้ครั้งหน้า ในภาพวางเก็บบนแขนรับข้างแท่นขับ', 'Hold the cartridge sleeve centred and at its factory setting while the seal is fitted or removed. They come off once the seal is bolted in place and its collar is locked to the shaft, and they are kept for next time. Here they are stored on a bracket beside the drive pedestal.'),
    funcRef: T('Bloch & Geitner (1990), p. 439 (เขียนสำหรับปั๊ม ใช้โดยอนุโลม)', 'Bloch & Geitner (1990), p. 439 (written for pumps, applied by analogy)'), dimRef: T('เชิงภาพ วาดเป็นแผ่นแยกสามชิ้น', 'Visual; drawn as three separate tabs'),
    build(T3) { return at(T3, mergeGeometries([0, 1, 2].flatMap(k => { const a = k * Math.PI * 2 / 3 + 0.5; return [boxG(T3, 0.075, 0.010, 0.026, [0.080, 0, 0], a), cylY(T3, 0.008, 0.005, 0.016, 12).translate(0.105 * Math.cos(a), 0, -0.105 * Math.sin(a))]; })), mats(T3).tab, [0.30, 3.66, 0]); } },
  { id: 'barrier', tag: '', name: T('ถังของไหลกั้น (Barrier fluid pot)', 'Barrier fluid pot'), noCut: true, explode: [-0.55, 0.32, 0],
    func: T('ป้อนของไหลกั้นที่มีความดันเข้าไประหว่างซีลสองคู่ ช่วยหล่อลื่นหน้าซีลและพาความร้อนออก ระดับหรือความดันที่ลดลงเป็นสัญญาณแรกว่าซีลรั่ว', 'Supplies pressurised barrier fluid between the two seals. The fluid also lubricates the faces and can carry heat away. A falling level or pressure is the first sign of a leaking seal.'),
    funcRef: PA('p. 1282'), dimRef: T('รูปร่าง ตำแหน่ง และขีดระดับเป็นเชิงภาพ ไม่ได้วาดท่อจ่ายความดัน', 'Shape, position and level strip visual; its pressure supply line is not drawn'),
    build(T3) { const M_ = mats(T3), x = -0.36, z = -0.16, y = 3.62; LIVE.potLevel = at(T3, new T3.BoxGeometry(0.022, 0.18, 0.012).translate(0, 0.09, 0), M_.spring, [x, y + 0.05, z + 0.062]);
      return group(T3, at(T3, mergeGeometries([cylY(T3, 0.06, y, y + 0.28, 28), cylY(T3, 0.068, y - 0.012, y, 28), cylY(T3, 0.068, y + 0.28, y + 0.292, 28)]).translate(x, 0, z), M_.pot), at(T3, boxG(T3, 0.034, 0.20, 0.010, [x, y + 0.14, z + 0.058]), M_.dark), LIVE.potLevel,
        at(T3, mergeGeometries([tube(T3, [[x, y, z], [x, YG + 0.05, z], [-0.10, YG + 0.05, -0.05]], 0.009, 10), tube(T3, [[x + 0.06, y + 0.22, z], [-0.21, y + 0.22, z], [-0.21, YG + 0.15, z], [-0.10, YG + 0.15, -0.05]], 0.009, 10)]), M_.pipe), at(T3, boxG(T3, 0.18, 0.02, 0.03, [-0.24, y + 0.02, z]), M_.ped)); } },
  { id: 'coupling', tag: '', name: T('ข้อต่อแบบมีท่อนคั่น (Spacer coupling)', 'Spacer coupling'), noCut: true, explode: [0.62, 0.40, 0.55],
    func: T('ต่อเพลากวนกับเพลาออกของเกียร์ เมื่อถอดท่อนคั่นและดุมล่างออก จะมีช่องให้เลื่อนซีลขึ้นพ้นปลายเพลา ข้อต่อที่ถอดได้จำเป็นเมื่อต้องสวมซีลจากปลายเพลา ถ้าสารกัดกร่อน ข้อต่อควรอยู่นอกถัง', 'Joins the agitator shaft to the gearbox output. With the spacer and lower hub out, there is room to slide the seal up over the shaft end. A removable coupling is needed whenever a seal has to pass the end of the shaft. For corrosive service, couplings are better kept outside the vessel.'),
    funcRef: same('Paul et al. (2004), p. 1303, Fig. 21-41; EEUA (1963), p. 53'), dimRef: T('แบบมีท่อนคั่นและขนาดเป็นการเลือกของผู้จัดทำ', 'Spacer type and sizes are the author’s choice'),
    build(T3) { const M_ = mats(T3), g = group(T3, at(T3, mergeGeometries([ringY(T3, RS + 0.001, 0.052, YS - 0.075, YS - 0.018), ringY(T3, RS + 0.001, 0.098, YS - 0.018, YS), cylY(T3, 0.098, YS + 0.001, YS + 0.018, 40), cylY(T3, 0.042, YS + 0.018, YU - 0.018, 32), cylY(T3, 0.098, YU - 0.018, YU - 0.001, 40)]), M_.coup), at(T3, mergeGeometries([boltsY(T3, 0.078, 6, 0.008, YS - 0.030, YS + 0.030), boltsY(T3, 0.078, 6, 0.008, YU - 0.030, YU + 0.030)]), M_.bolt)); LIVE.rot.push(g); return g; } },
  { id: 'pedestal', tag: '', name: T('แท่นรับชุดขับ (Drive pedestal)', 'Drive pedestal'), noCut: true, explode: [0, 0.32, 0],
    func: T('ยกเกียร์เหนือซีลให้มีช่องทำงานกับข้อต่อและซีล และคุมแนวเพลากับซีล ฐานต้องแข็ง เพราะแรงจากเครื่องกวนเปลี่ยนตลอดเวลา ฐานที่ไม่แข็งทำให้ความถี่ธรรมชาติของเพลาลดลง', 'Holds the gearbox above the seal, leaves room to work on coupling and seal, and keeps shaft and seal aligned. It must be stiff, because mixer loads change all the time; a mounting that gives way lowers the natural frequency of the shaft.'),
    funcRef: same('Paul et al. (2004), pp. 1311–1313; EEUA (1963), pp. 52–53'), dimRef: VIS,
    build(T3) { return at(T3, mergeGeometries([ringY(T3, 0.164, 0.20, YG, YG + 0.022), ringY(T3, 0.05, 0.21, YP - 0.025, YP), boxG(T3, 0.022, YP - YG - 0.04, 0.10, [0.182, (YG + YP) / 2, 0]), boxG(T3, 0.022, YP - YG - 0.04, 0.10, [-0.182, (YG + YP) / 2, 0]), boxG(T3, 0.10, YP - YG - 0.04, 0.022, [0, (YG + YP) / 2, -0.182]), boxG(T3, 0.10, 0.010, 0.05, [0.215, 3.648, 0]), cylY(T3, 0.135, 3.643, 3.654, 36).translate(0.30, 0, 0)]), mats(T3).ped); } },
  { id: 'gearbox', tag: '', name: T('ชุดเกียร์ทดรอบ (Gear reducer)', 'Gear reducer'), noCut: true, explode: [0, 0.34, 0],
    func: T('ลดความเร็วมอเตอร์ลงเป็นความเร็วกวนและเพิ่มแรงบิด แบริ่งที่เพลาออกรับทั้งน้ำหนักและแรงดัดของเพลากวน ความเร็วมาตรฐานของเกียร์เฟืองเฉียงที่ใกล้ 120 rpm ในโจทย์ที่สุดคือ 125 rpm ตามรายการของ Paul et al.', 'Reduces the motor speed to the agitator speed and raises the torque. Its output bearings take the weight and bending load of the agitator shaft. Paul et al. list 125 rpm as the nominal speed of helical drives nearest to the example’s 120 rpm.'),
    funcRef: same('Paul et al. (2004), p. 1268; EEUA (1963), pp. 52–53'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), up = group(T3, at(T3, mergeGeometries([ringY(T3, 0.02, 0.098, YU, YU + 0.018), cylY(T3, 0.05, YU + 0.018, YU + 0.07, 32), cylY(T3, 0.034, YU + 0.07, YP + 0.03, 24)]), M_.shaft)); LIVE.rot.push(up);
      return group(T3, at(T3, mergeGeometries([boxG(T3, 0.44, 0.30, 0.34, [0.03, YP + 0.17, 0]), boxG(T3, 0.50, 0.025, 0.40, [0.03, YP + 0.0125, 0]), boxG(T3, 0.50, 0.02, 0.40, [0.03, YP + 0.19, 0]), cylY(T3, 0.14, YP + 0.32, YP + 0.35, 36).translate(0.10, 0, 0)]), M_.gear), at(T3, boltsY(T3, 0.185, 8, 0.010, YP - 0.04, YP + 0.045), M_.bolt), up); } },
  { id: 'motor', tag: '', name: T('มอเตอร์ (Motor)', 'Motor'), noCut: true, explode: [0, 0.36, 0],
    func: T(`ขับใบพัดผ่านเกียร์ ใบพัดในโจทย์ใช้กำลังราว ${f1(LIVE0.P / 1000, 2)} kW (ผู้จัดทำคำนวณจาก power number) กำลังใบพัดไม่ควรเกิน 85–90 % ของกำลังมอเตอร์ จึงต้องใช้มอเตอร์อย่างน้อยราว ${f1(LIVE0.Pmotor / 1000, 1)} kW พลังงานกวนกลายเป็นความร้อนในถังทั้งหมด`, `Drives the turbine through the gearbox. The example’s turbine draws about ${f1(LIVE0.P / 1000, 2)} kW (author’s calculation from the power number). Impeller power should stay below 85–90 % of motor power, so the motor needs at least about ${f1(LIVE0.Pmotor / 1000, 1)} kW. All of the agitation energy ends up as heat in the vessel.`),
    funcRef: PA('Eq. 6-5, p. 360; p. 873; p. 1289'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), y = YP + 0.35, x = 0.10; return group(T3, at(T3, mergeGeometries([cylY(T3, 0.115, y, y + 0.34, 36).translate(x, 0, 0), ...Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2; return boxG(T3, 0.022, 0.28, 0.006, [0.12, y + 0.17, 0], a).translate(x, 0, 0); }), cylY(T3, 0.13, y + 0.34, y + 0.42, 36).translate(x, 0, 0), boxG(T3, 0.10, 0.12, 0.10, [x + 0.16, y + 0.16, 0])]), M_.motor), at(T3, cylY(T3, 0.10, y + 0.42, y + 0.424, 28).translate(x, 0, 0), M_.dark)); } },
  { id: 'manway', tag: '', name: T('ฝา manway', 'Manway cover'), noCut: true, explode: [-0.25, 0.42, 0.3],
    func: T('เปิดให้คนเข้าตรวจภายใน เมื่อเปิดแล้วต้องกั้นและมีผู้เฝ้า (ตำแหน่งบนฝาเป็นการจัดของผู้จัดทำ)', 'Opened for internal inspection. An open manway needs a barrier and an attendant (its place on the lid is the author’s arrangement).'),
    funcRef: same('29 CFR 1910.146(d)(3)(v), (d)(6), p. 472'), dimRef: T('เชิงภาพ ช่องกว้าง 400 mm', 'Visual; 400 mm opening'),
    build(T3) { const M_ = mats(T3), y = YN + 0.09, c = [-0.50, 0]; return group(T3, at(T3, mergeGeometries([cylY(T3, 0.235, y + 0.002, y + 0.024, 44).translate(c[0], 0, 0), boxG(T3, 0.14, 0.014, 0.014, [c[0], y + 0.06, 0]), boxG(T3, 0.014, 0.05, 0.014, [c[0] - 0.063, y + 0.04, 0]), boxG(T3, 0.014, 0.05, 0.014, [c[0] + 0.063, y + 0.04, 0])]), M_.lid), at(T3, boltsY(T3, 0.218, 16, 0.009, y - 0.03, y + 0.040, c), M_.bolt)); } },
  { id: 'nozzles', tag: '', name: T('ท่อป้อน ไนโตรเจน และท่อระบาย', 'Feed, nitrogen and vent lines'), noCut: true, explode: [0, 0, 0],
    func: T('ท่อที่ฝาถัง: สายป้อน (ขวา ใหญ่) ไนโตรเจนสำหรับไล่แก๊ส (ขวา เล็ก) และท่อระบายไปยังระบบกำจัดที่ปลอดภัย (ซ้าย) โจทย์ไม่ได้ให้ท่อเหล่านี้ ผู้จัดทำเพิ่มเพื่อให้ขั้นตอนภาคสนามครบ การไล่ด้วยแก๊สเฉื่อยทำก่อนเปิดถังและก่อนเริ่มเดินเครื่อง', 'Lines on the lid: feed (right, larger), nitrogen for purging (right, smaller) and the vent to a safe disposal system (left). The example gives none of these; the author added them for the field procedure. An inert purge is used before the vessel is opened and again before start-up.'),
    funcRef: T('Kister (1990), pp. 289–291 (เขียนสำหรับหอกลั่น ใช้โดยอนุโลม)', 'Kister (1990), pp. 289–291 (written for distillation columns, applied by analogy)'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), v = LN.vent, X = [-0.62, -1.12]; const fl = (k, xs) => xs.map(x => discX(T3, LN[k].r + 0.034, 0.016, [x, end(k)[1], end(k)[2]]));
      const neck = k => cylY(T3, LN[k].r + 0.034, YN, YN + 0.02, 24).translate(LN[k].p[0][0], 0, LN[k].p[0][2]);
      LIVE.cap = at(T3, discX(T3, 0.066, 0.02, [X[1] - 0.026, 3.42, -0.56]), M_.blind); LIVE.cap.visible = false;
      return group(T3, at(T3, mergeGeometries([tube(T3, LN.feed.p, LN.feed.r), tube(T3, LN.n2.p, LN.n2.r), tube(T3, [v.p[0], v.p[1], [X[0], 3.42, -0.56]], v.r), tube(T3, [[X[1], 3.42, -0.56], v.p[2]], v.r), ...fl('feed', [0.76, 0.96, XE]), ...fl('n2', [0.76, 0.96, XE]), ...fl('vent', [X[0], X[1], -XE]), neck('feed'), neck('n2'), neck('vent')]), M_.pipe), LIVE.cap); } },
  { id: 'spool', tag: '', name: T('ท่อท่อนถอดได้ของสายระบาย (Vent spool)', 'Removable vent spool'), noCut: true, explode: [0, 0.35, 0],
    func: T('ถอดออกเพื่อตัดท่อระบายออกจากถังก่อนคนเข้า ท่อระบายควรถอดออกจริงมากกว่าใส่แผ่นปิด เพราะแผ่นปิดในสายนี้ถูกลืมได้ง่ายตอนเดินเครื่องกลับ', 'Taken out to disconnect the vent line before anyone enters. Vent lines are best physically disconnected rather than blinded, because a blind left in one is easy to overlook when the vessel goes back into service.'),
    funcRef: T('Kister (1990), p. 259 (หอกลั่น ใช้โดยอนุโลม)', 'Kister (1990), p. 259 (columns, by analogy)'), dimRef: VIS,
    build(T3) { const p = x => [x, 3.42, -0.56]; return at(T3, mergeGeometries([tube(T3, [p(-0.64), p(-1.10)], 0.034), discX(T3, 0.066, 0.016, p(-0.637)), discX(T3, 0.066, 0.016, p(-1.103))]), mats(T3).warm); } },
  { id: 'outlet', tag: '', name: T('ท่อออกก้นถัง (Bottom outlet)', 'Bottom outlet'), noCut: true, explode: [0, -0.35, 0],
    func: T('ถ่ายของเหลวออกจากจุดต่ำสุดของก้นถัง (ผู้จัดทำเพิ่ม โจทย์ไม่ได้ให้ไว้)', 'Drains the vessel from the lowest point of the base (added by the author; not in the example).'),
    funcRef: T('คำอธิบายทั่วไปของผู้จัดทำ', 'General description by the author'), dimRef: VIS,
    build(T3) { const L_ = LN.out; return at(T3, mergeGeometries([tube(T3, L_.p, L_.r), cylY(T3, 0.075, 0.68, 0.70, 28), ...[0.50, 0.70, XE].map(x => discX(T3, 0.075, 0.018, [x, 0.42, 0]))]), mats(T3).pipe); } },
  { id: 'valves', tag: '', name: T('วาล์วตัดแยก (Isolation valves)', 'Isolation valves'), noCut: true, explode: [0, 0, 0],
    func: T('ปิด ล็อก และติดป้ายก่อนใส่แผ่น blind ลำพังวาล์วไม่ใช่การตัดแยกที่พอสำหรับให้คนเข้า เพราะอาจรั่วหรือถูกเปิดโดยไม่ตั้งใจ', 'Closed, locked and tagged before the blinds go in. Valves alone are not enough isolation for entry: they may leak or be opened by mistake.'),
    funcRef: same('Kister (1990), p. 259; 29 CFR 1910.147(d)(3)–(4), p. 493'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), b = [], w = []; [...VALVES, ['vent', -1.42]].forEach(([k, x]) => { const [, y, z] = end(k), r = LN[k].r; b.push(discX(T3, r * 1.75, 0.13, [x, y, z]), cylY(T3, r * 0.45, y, y + r * 1.6 + 0.09, 12).translate(x, 0, z)); const t = new T3.TorusGeometry(r * 1.5 + 0.02, 0.009, 8, 24); t.rotateX(Math.PI / 2); t.translate(x, y + r * 1.6 + 0.09, z); w.push(t, boxG(T3, r * 3 + 0.04, 0.010, 0.010, [x, y + r * 1.6 + 0.09, z])); });
      return group(T3, at(T3, mergeGeometries(b), M_.valve), at(T3, mergeGeometries(w), M_.wheel)); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นรูปเลข 8 ในสายป้อน ไนโตรเจน ท่อออก และน้ำเข้าออกแจ็กเก็ต ด้านทึบปิดท่อสนิทก่อนคนเข้า แจ็กเก็ตต้องปิดด้วย เพราะทุกแหล่งความร้อนและความเย็นต้องถูกตัดแยก', 'Figure-8 plates in the feed, nitrogen, outlet and both jacket lines. The blank side closes the line before anyone enters. The jacket lines count too: every heating and cooling source has to be isolated.'),
    funcRef: same('Kister (1990), pp. 259, 291–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุน', 'Visual; drawn sliding down instead of swinging'),
    build(T3) { const f = n2 => at(T3, mergeGeometries(BLINDS.filter(b => (b[0] === 'n2') === n2).map(([k, x]) => spectacle(T3, [x, end(k)[1], end(k)[2]], LN[k].r, SP))), mats(T3).blind); LIVE.n2Blind = f(true); return group(T3, f(false), LIVE.n2Blind); } },
  { id: 'frame', tag: '', name: T('หูรับและโครงรองรับ (Support lugs and frame)', 'Support lugs and frame'), explode: [0, 0, 0],
    func: T('รับน้ำหนักถัง ชุดขับ และของเหลวเหนือแจ็กเก็ต (การจัดของผู้จัดทำ ไม่มีแหล่งอ้างอิงขนาด)', 'Carries the vessel, drive and contents from above the jacket (author’s arrangement; no source for the sizes).'),
    funcRef: T('คำอธิบายทั่วไปของผู้จัดทำ', 'General description by the author'), dimRef: VIS,
    build(T3) { const s = 1.02, h = 0.09, g = [], y = 2.70; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => g.push(boxG(T3, 0.08, y - h / 2, 0.08, [a * s, (y - h / 2) / 2, b * s]), boxG(T3, 0.18, 0.02, 0.18, [a * s, 0.01, b * s])));
      [1, -1].forEach(a => { g.push(boxG(T3, 2 * s + 0.08, h, 0.07, [0, y, a * s]), boxG(T3, 0.07, h, 2 * s - 0.08, [a * s, y, 0]), boxG(T3, s - RO + 0.05, 0.03, 0.16, [a * (s + RO) / 2, y + h / 2 + 0.015, 0]), boxG(T3, 0.16, 0.03, s - RO + 0.05, [0, y + h / 2 + 0.015, a * (s + RO) / 2]), boxG(T3, 0.10, 0.11, 0.02, [a * (RO + 0.05), y + h / 2 + 0.085, 0]), boxG(T3, 0.02, 0.11, 0.10, [0, y + h / 2 + 0.085, a * (RO + 0.05)])); });
      return at(T3, mergeGeometries(g), mats(T3).frame); } },
];

// ---------- flow paths ----------
const polar = (r, y, a) => [r * Math.cos(a), y, -r * Math.sin(a)];
const PATHS = [];
{ const n = 4 * 40, h = [[XE, J0 + 0.10, 0]]; for (let i = 0; i <= n; i++) { const a = i / 40 * Math.PI * 2; h.push(polar((RO + RJ) / 2, J0 + 0.10 + E.pitch * i / 40, a)); } h.push([XE, J1 - 0.10, 0]);
  PATHS.push({ color: 0x1d4ed8, n: 130, pts: h });
  [18, 72, 108, 162, 198, 252, 288, 342].forEach(d => { const a = d * Math.PI / 180, q = l => l.map(([r, y]) => polar(r, y, a));
    PATHS.push({ color: 0xc2410c, n: 9, pts: q([[0.12, YI + 0.10], [0.20, YI + 0.02], [0.32, YI + 0.02], [0.60, YI + 0.05], [0.69, YI + 0.22], [0.69, 2.36], [0.58, 2.62], [0.34, 2.67], [0.14, 2.52], [0.10, 2.10], [0.12, YI + 0.10]]) });
    PATHS.push({ color: 0xc2410c, n: 7, pts: q([[0.12, YI - 0.10], [0.20, YI - 0.02], [0.32, YI - 0.02], [0.58, YI - 0.05], [0.66, YI - 0.20], [0.52, 1.12], [0.30, 0.93], [0.10, 0.95], [0.08, 1.25], [0.12, YI - 0.10]]) }); }); }

// ---------- field procedure: change the shaft seal and inspect the inside ----------
const DROP = -0.012, OUTC = [1.25, 0.12, 0.85], OUTS = [0.85, 0.40, 0.75], UP = YC1 + 0.008 - 3.66;
const fieldSteps = [
  { highlight: ['motor', 'liquid'], title: T('1. หยุดงานและเตรียมถัง', '1. Finish the batch and get the vessel ready'),
    text: T('จบ batch และหยุดปฏิกิริยาตามขั้นตอนของโรงงาน แล้วระบายความร้อนด้วยแจ็กเก็ตขณะยังกวน จนถึงอุณหภูมิที่ปลอดภัยต่อการถ่ายของเหลว ผู้ทำงานต้องรู้ชนิดและขนาดของพลังงานและอันตราย หนังสือไม่ได้ระบุว่าสารในถังคืออะไร โมเดลนี้จึงสมมติว่าไวไฟและเป็นพิษ (สมมติฐานของผู้จัดทำ)', 'Finish the batch and stop the reaction by the site procedure. Then cool through the jacket with the agitator still running, to a temperature that is safe for draining. The people doing the work must know the type and size of the energy and its hazards. The book does not name the contents, so this model assumes they are flammable and toxic (author’s assumption).'),
    ref: same('29 CFR 1910.147(d)(1)–(2), p. 493') },
  { loto: [0], highlight: ['motor'], title: T('2. ล็อกมอเตอร์และลองสตาร์ต', '2. Lock out the motor and try to start it'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก ปลดเมนมอเตอร์ ล็อกและติดป้ายที่จุดตัดไฟ การถอดฟิวส์อย่างเดียวไม่พอ จากนั้นกันคนออก แล้วกดสตาร์ตเพื่อยืนยันว่ามอเตอร์ไม่หมุน และหมุนสวิตช์กลับตำแหน่งปิด ใบพัดที่หมุนได้คืออันตรายหลักของคนที่จะเข้าไปในถัง', 'Tell the affected people before any lock goes on. Open the motor disconnect, then lock and tag it; removing fuses is not enough. With everyone clear, press start to prove that the motor stays still, and return the switch to off. A turbine that can turn is the main danger to anyone who goes inside.'),
    ref: same('29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494; Kister (1990), p. 259') },
  { loto: [0, 1], highlight: ['outlet', 'nozzles'], title: T('3. ปิดสายป้อน ถ่าย ล้าง และไล่ด้วยไนโตรเจน', '3. Shut the feed, drain, flush and purge'),
    text: T('ปิดและล็อกสายป้อน ถ่ายของเหลวออกทางก้นถังไปยังที่ปลอดภัย โดยเติมไนโตรเจนแทนที่เพื่อไม่ให้ถังเป็นสุญญากาศ (ผู้จัดทำเพิ่ม) ล้างถังด้วยของเหลวที่เข้ากันได้กับสารในถัง แล้วไล่ด้วยไนโตรเจนออกทางท่อระบาย จนผลวิเคราะห์ที่ vent และ drain ทุกจุดไม่เกินค่าที่กำหนด ใช้เครื่องวัดแก๊สไวไฟที่ใช้ได้ในแก๊สเฉื่อย เพราะแบบ catalytic ต้องมีออกซิเจนจึงจะอ่านถูก', 'Shut and lock the feed. Drain the liquid from the bottom to a safe place, with nitrogen filling the space so that the vessel is not pulled into vacuum (added by the author). Flush with a liquid that suits the contents. Then purge with nitrogen through the vent until the analyses at every vent and drain do not exceed the set value. Use a flammable-gas detector that works in inert gas: a catalytic one needs oxygen to read correctly.'),
    ref: same('Kister (1990), pp. 289–291; BP (2002), pp. 6, 23') },
  { loto: [0, 1, 2, 3, 4, 5], highlight: ['valves', 'barrier', 'jlines'], title: T('4. ลดความดันและตัดพลังงานทุกแหล่ง', '4. Depressurise and isolate every energy source'),
    text: T('ปิดไนโตรเจน ระบายความดันถังให้เป็นศูนย์ก่อน แล้วจึงปิด ล็อก และติดป้ายแหล่งจ่ายความดันของของไหลกั้น (ผู้จัดทำเพิ่ม) ลดความดันและถ่ายของไหลกั้นออก ถ้าทำกลับกัน หน้าซีลจะเสียแรงปิดขณะถังยังมีความดัน (ผู้จัดทำอนุมาน) ปิดวาล์วน้ำเข้าและออกของแจ็กเก็ต แล้วเปิด vent กับ drain ของแจ็กเก็ตจนน้ำออกหมด ปิด ล็อก และติดป้ายวาล์วทุกตัว ยกเว้นวาล์วท่อระบายของถัง และ vent กับ drain ตัวเล็กของแจ็กเก็ตซึ่งเปิดทิ้งไว้ ยืนยันความดันเป็นศูนย์ในถัง ในแจ็กเก็ต และในชุดซีล ลดความดันในท่อฝั่งโรงงานด้วย (ผู้จัดทำเพิ่ม) ถ้าความดันกลับขึ้นได้ ต้องตรวจซ้ำจนงานเสร็จ', 'Shut the nitrogen. Bring the vessel to zero pressure first. Only then shut, lock and tag the pressure supply of the barrier fluid (added by the author), and release and drain that fluid: the other way round, the seal faces lose their closing force while the vessel is still under pressure (author’s inference). Shut the jacket inlet and outlet valves, then open the jacket vent and drain until the water is out. Close, lock and tag every valve except the vessel vent and the jacket’s own small vent and drain, which stay open. Verify zero pressure in the vessel, the jacket and the seal. Depressurise the plant side of each line as well (added by the author). If pressure can build up again, keep checking until the job is done.'),
    ref: same('29 CFR 1910.147(d)(4)–(6), pp. 493–494; Paul et al. (2004), p. 1282') },
  { loto: [0, 1, 2, 3, 4, 5], moves: [{ parts: ['blinds'], by: [0, -SP, 0] }], highlight: ['blinds'], title: T('5. ใส่ blind ห้าเส้น', '5. Blind five lines'),
    text: T('งานคลายหน้าแปลนต้องมีใบอนุญาตเป็นลายลักษณ์อักษร เปิดท่อระบายไว้ในขั้นนี้เพื่อไม่ให้ความดันสะสมในถัง โดยยืนยันก่อนว่าระบบกำจัดปลายทางไม่มีความดันและแก๊สไหลย้อนกลับไม่ได้ (ผู้จัดทำเพิ่ม) หมุน blind ในสายป้อน ไนโตรเจน ท่อออก และน้ำเข้ากับออกของแจ็กเก็ตให้ด้านทึบปิดท่อ ใกล้ถังที่สุดและอยู่ฝั่งถังของวาล์ว ลงรายการและติดป้ายทุกแผ่น ระวังอย่างยิ่งตอนคลายหน้าแปลน ถังมีไนโตรเจนอยู่และไนโตรเจนที่พุ่งออกทำให้หมดสติได้ ผู้ทำงานจึงสวมเครื่องช่วยหายใจ', 'Cracking flanges needs a written permit. The vent stays open in this step so that no pressure builds up in the vessel; first prove that the disposal system is at zero pressure and that gas cannot flow back from it (added by the author). Turn the blinds in the feed, nitrogen, outlet and both jacket lines to the blank side, as close to the vessel as possible and on its side of the valves. List and tag each one. Take extreme care when cracking flanges: the vessel holds nitrogen, and a burst of it can overcome a person, so breathing apparatus is worn.'),
    ref: same('Kister (1990), pp. 259, 291–295; BP (2002), pp. 17–18') },
  { loto: true, moves: [{ parts: ['manway'], by: [-0.80, 0.05, -0.20] }, { parts: ['spool'], by: [0, -0.45, 0.30] }], highlight: ['manway', 'spool', 'lid'], title: T('6. ถอดท่อระบาย เปิด manway และเป่าอากาศ', '6. Disconnect the vent, open the manway and ventilate'),
    text: T('ยืนยันความดันศูนย์อีกครั้ง แล้วปิด ล็อก และติดป้ายวาล์วท่อระบาย สวมเครื่องช่วยหายใจ ถอดท่อท่อนของสายระบายภายใต้ใบอนุญาตเดียวกัน และปิดปลายท่อฝั่งระบบกำจัดทันที (การปิดเป็นของผู้จัดทำ) จากนั้นเปิด manway กั้นช่องเปิดและติดป้ายเตือนขาดออกซิเจน ใช้พัดลมส่งอากาศผ่านท่อลงถึงก้นถัง ให้ไหลขึ้นและออกที่ manway วางช่องดูดของพัดลมไว้ในอากาศสะอาดห่างจากช่องเปิด ไม่ใช้พัดลมดูดออก เปิดพัดลมตลอดเวลาที่มีคนอยู่ข้างใน ทุกคนที่ฝาถังสวมเครื่องช่วยหายใจต่อจนค่าออกซิเจน แก๊สไวไฟ และแก๊สพิษรอบ manway และในถังอยู่ในเกณฑ์ของขั้นที่ 10 จากนั้นตั้งเครื่องวัดออกซิเจนที่เตือนที่ 19.5 % ไว้ที่ฝาถังจนจบขั้นที่ 12 (จัดโดยผู้จัดทำ)', 'Prove zero pressure once more, then close, lock and tag the vent valve. Wearing breathing apparatus, take out the vent spool under the same permit and blank the disposal side at once (blanking added by the author). Then open the manway, guard the opening and post an asphyxiation warning. Force air with a fan through a duct to the bottom of the vessel, so that it flows up and out at the manway. Place the fan intake in clean air, well away from the opening. Do not use an exhaust fan. Keep the fan running whenever anyone is inside. Everyone at the lid stays on breathing apparatus until the oxygen, flammable and toxic readings around the manway and in the vessel meet the limits of step 10. From then on an oxygen monitor with a 19.5 % alarm stays at the lid to the end of step 12 (arranged by the author).'),
    ref: same('Kister (1990), pp. 259–260, 291–292, 295; BP (2002), pp. 8, 10–15, 18, 20–21; 29 CFR 1910.146(d)(3)(v), p. 472') },
  { loto: true, moves: [{ parts: ['tabs'], by: [-0.30, UP, 0] }], highlight: ['tabs', 'seal'], title: T('7. ใส่แผ่นตั้งศูนย์และปลดซีลจากเพลา', '7. Fit the centring tabs and free the seal from the shaft'),
    text: T('ห้ามมีคนอยู่ในถังระหว่างขั้นที่ 7 ถึง 9 เพราะเพลาและใบพัดอยู่เหนือศีรษะ ใส่แผ่นตั้งศูนย์ที่เก็บไว้กลับเข้าบน cartridge เพื่อยึดปลอกกับตัวเรือน แล้วคลายสกรูล็อกปลอกคอกับเพลา ต้องทำก่อนขยับเพลา ไม่เช่นนั้นเพลาจะดึงปลอกและหน้าซีลลงไปด้วย (ผู้จัดทำอนุมาน) ตรวจว่าไม่มีความดันค้างในซีล แล้วปลดท่อของไหลกั้นและปิดปลายท่อกับรูต่อ (การปิดเป็นของผู้จัดทำ) แหล่งอ้างอิงเขียนสำหรับซีลปั๊ม ใช้ที่นี่โดยอนุโลม', 'Nobody is in the vessel during steps 7 to 9, because the shaft and turbine hang overhead. Put the stored centring tabs back on the cartridge to hold its sleeve to the housing, then loosen the setscrews that lock the collar to the shaft. This comes before the shaft is moved; otherwise the shaft drags the sleeve and the seal faces down with it (author’s inference). Check that no pressure is trapped in the seal, then disconnect the barrier fluid tubes and cap tubes and ports (capping added by the author). The source is written for pump seals and applied here by analogy.'),
    ref: same('Bloch & Geitner (1990), p. 439') },
  { loto: true, moves: [{ parts: ['shaft', 'impeller'], by: [0, DROP, 0] }, { parts: ['coupling'], by: OUTC }], highlight: ['coupling', 'support', 'shaft'], title: T('8. วางเพลาบนบ่ารับ แล้วถอดข้อต่อ', '8. Land the shaft on its support, then remove the coupling'),
    text: T('ทำเครื่องหมายตำแหน่งข้อต่อ รับน้ำหนักเพลาด้วยรอกหรือสลักยกก่อนคลายสลักข้อต่อ แล้วค่อย ๆ หย่อนให้ปลอกคอวางบนบ่า ยึดเพลาไม่ให้หมุนหรือยกตัว จากนั้นถอดท่อนคั่นและดุมล่าง (ลำดับและบ่ารับเป็นการจัดของผู้จัดทำ) เมื่อถอดข้อต่อแล้ว ชุดขับหมุนใบพัดไม่ได้อีก แต่ยังคงล็อกมอเตอร์ไว้', 'Mark the coupling position. Take the weight of the shaft on a hoist or jacking bolts before the coupling bolts are loosened, then lower it slowly until the collar rests on its seat. Secure the shaft against turning and lifting. Then take out the spacer and the lower hub (order and support are the author’s arrangement). With the coupling out the drive can no longer turn the turbine, but the motor lock stays on.'),
    ref: same('Paul et al. (2004), p. 1303; 29 CFR 1910.147(d)(5)(i), p. 493') },
  { loto: true, moves: [{ parts: ['seal', 'tabs'], by: OUTS }], highlight: ['seal', 'tabs'], title: T('9. ยกซีลออกทั้งชุด', '9. Lift the cartridge out as one unit'),
    text: T('วัดอากาศที่หัวต่อก่อน เพราะช่องเปิดลงถังอยู่ตรงจุดทำงาน คลายสลักหน้าแปลนแล้วยก cartridge ขึ้นพ้นปลายเพลาแล้วเลื่อนออกทางช่องของแท่นขับ ใช้ฝาครอบปิดหัวต่อที่เปิดอยู่เพื่อไม่ให้ของตกลงถัง (ผู้จัดทำเพิ่ม) เปลี่ยนหน้าซีล สปริง และ O-ring บนโต๊ะในโรงซ่อม ซีลคู่ที่ประกอบแล้วอัดความดันด้วยของไหลเพื่อหารอยรั่วได้ก่อนนำกลับมาติดตั้ง อย่าใช้น้ำมันหรือซิลิโคนที่หน้าซีล และตรวจว่าไม่มีรอยขีดหรือบิ่น', 'First test the air at the nozzle, because the vessel opens right under the working position. Undo the flange bolts and raise the cartridge clear of the shaft end and bring it out through the pedestal window. Cover the open nozzle so that nothing falls into the vessel (added by the author). Renew the faces, springs and O-rings on a bench in the workshop. A reassembled double seal can be pressurised with fluid and checked for leaks before it goes back. Keep oil and silicone off the faces, and check them for nicks and scratches.'),
    ref: same('Paul et al. (2004), pp. 1284–1285; Bloch & Geitner (1990), pp. 435–436; BP (2002), pp. 8, 12') },

  { loto: true, cut: true, highlight: ['shell', 'liquid', 'lid'], title: T('10. ตรวจบรรยากาศก่อนเข้า', '10. Test the atmosphere before entry'),
    text: T('วัดตามลำดับ: ออกซิเจนก่อน แล้วแก๊สไวไฟ แล้วแก๊สพิษ ต้องได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LFL และสารพิษต่ำกว่าค่าที่อนุญาต การวัดครั้งแรกสอดท่อเก็บตัวอย่างลงไปถึงก้นถังจากภายนอก ไม่วัดแค่ที่ปากช่อง ผู้วัดสวมเครื่องช่วยหายใจและมีเพื่อนร่วมงานอยู่ด้วย วัดซ้ำเป็นระยะ คราบที่ค้างอาจคายแก๊สได้ ก่อนเข้าให้ยืนยันว่ายึดเพลาแล้ว และไม่มีใครทำงานกับชุดขับหรือซีลเหนือถัง (ผู้จัดทำเพิ่ม)', 'Test in this order: oxygen, then combustible gases, then toxic gases. The limits are oxygen 19.5–23.5 %, flammables below 10 % of the LFL, and toxics below their permissible limits. For the first test lower a sampling tube to the bottom from outside; a reading at the manway is not enough. The tester wears breathing apparatus and has a second person alongside. Retest at regular intervals. Deposits can release gas. Before entry, confirm that the shaft is secured and that nobody is working on the drive or seal above (added by the author).'),
    ref: same('29 CFR 1910.146(b), p. 468; (d)(5)(iii), p. 472; Kister (1990), p. 260; BP (2002), p. 10') },

  { loto: true, cut: true, highlight: ['baffles', 'impeller', 'shell'], title: T('11. เข้าตรวจภายในภายใต้ใบอนุญาต', '11. Enter under a permit and inspect'),
    text: T('ต้องมีใบอนุญาตเข้าเป็นลายลักษณ์อักษร มีผู้เฝ้าที่ช่องตลอดเวลา และมีแผนกับอุปกรณ์ช่วยเหลือ ตรวจสลักใบพัด รอยเชื่อมแผ่นกั้น คราบบนผนัง และตรวจหารอยแตกด้วยวิธีไม่ทำลายที่แถบผนังตรงกับแหวนปิดปลายแจ็กเก็ต (รายการตรวจจัดโดยผู้จัดทำ) ในกรณีศึกษาของ ABB ถังที่ถูกทำให้ร้อนและเย็นราวปีละพันรอบแตกที่แนวนี้ และรอยแตกเปิดตอนทดสอบความดันแจ็กเก็ต', 'A written entry permit is needed, with an attendant at the opening at all times and a rescue plan and equipment ready. Check the turbine bolts, baffle welds and wall deposits, and test for cracks by a non-destructive method in the band of wall opposite the jacket closing rings (checklist arranged by the author). In the ABB case, a vessel heated and cooled about a thousand times a year cracked along this band, and the cracks opened during a pressure test of the jacket.'),
    ref: same('29 CFR 1910.146(d)(4)(viii), (d)(6), p. 472; Kister (1990), pp. 259–261; ABB Consulting, Cracking of a mixing vessel, slides 3, 8') },

  { loto: true, resetParts: ['seal', 'coupling', 'shaft', 'impeller', 'tabs'], highlight: ['seal', 'coupling', 'tabs'], title: T('12. ใส่ซีลและข้อต่อกลับ', '12. Refit the seal and the coupling'),
    text: T('ให้ทุกคนออกจากถังก่อน และเปิดเครื่องเตือนออกซิเจนที่ฝาถังไว้ ลบคมที่เพลา ทำความสะอาดหน้าตัวเรือน และทาสารหล่อลื่นบาง ๆ ที่เพลา ห้ามโดนหน้าซีล สวม cartridge แล้วขันเข้าที่ ใส่ข้อต่อ ยกเพลาขึ้นตำแหน่งเดินเครื่อง และคลายตัวยึดเพลา หมุนเพลาด้วยมือเพื่อวัดการแกว่งที่ซีล ซีลเครื่องกวนต้องรับการแกว่งได้ 0.38 mm ใช้ค่าของผู้ผลิตเป็นเกณฑ์ จากนั้นล็อกปลอกคอกับเพลา แล้วเอาแผ่นตั้งศูนย์ออกและเก็บไว้ และต่อท่อของไหลกั้นกลับ ถ้าลืมถอดแผ่นตั้งศูนย์ เพลาจะหมุนไม่ได้หรือซีลเสียหาย (ผู้จัดทำอนุมาน)', 'Everyone leaves the vessel first. Keep the oxygen monitor running at the lid. Remove burrs from the shaft, clean the housing face and lubricate the shaft lightly, keeping it off the seal faces. Slide the cartridge on and bolt it down. Refit the coupling, raise the shaft to its running position and release its restraint. Turn the shaft by hand and measure the runout at the seal. Mixer seals must tolerate 0.38 mm; the maker’s limit is the one to use. Then lock the collar to the shaft, take the centring tabs off and keep them, and reconnect the barrier fluid tubes. If the tabs are left on, the shaft cannot turn or the seal is damaged (author’s inference).'),
    ref: same('Bloch & Geitner (1990), pp. 436, 439; Paul et al. (2004), p. 1282; EEUA (1963), p. 52') },

  { loto: [0, 1, 3, 4, 5], resetParts: ['manway', 'spool'], highlight: ['manway', 'spool', 'barrier', 'nozzles'], title: T('13. ปิดถังและไล่อากาศออก', '13. Close up and purge the air out'),
    text: T('นับคนและเครื่องมือ เอาท่อลมออกและปิด manway ปลดล็อกแหล่งจ่ายความดัน เติมของไหลกั้น และรักษาความดันให้สูงกว่าความดันถังเสมอ ตรวจว่าท่อไนโตรเจนฝั่งโรงงานและระบบกำจัดไม่มีความดัน แล้วถอดแผ่นปิดปลายท่อฝั่งระบบกำจัด ใส่ท่อระบายกลับ และหมุน blind ของไนโตรเจนกลับ ภายใต้ใบอนุญาตและสวมเครื่องช่วยหายใจ เมื่อคนและเครื่องมือพ้นพื้นที่แล้ว จึงปลดล็อกวาล์วไนโตรเจนกับวาล์วท่อระบายชั่วคราว ไล่อากาศด้วยการอัดไนโตรเจนแล้วระบายออกสลับกัน วิธีนี้เข้าถึงมุมที่แก๊สไหลผ่านไปไม่ถึง และในถังนี้ท่อทั้งสองอยู่บนฝา ทำซ้ำจนผลวิเคราะห์ออกซิเจนที่ท่อระบายถึงค่าที่กำหนด อีกสี่สายยังปิดด้วย blind ระหว่างที่ถังมีอากาศ (ลำดับจัดโดยผู้จัดทำ)', 'Count people and tools, take out the duct and close the manway. Take the lock off the pressure supply, refill the barrier fluid and keep its pressure above that of the vessel at all times. Check that the plant side of the nitrogen line and the disposal system are at zero pressure. Then, under a permit and wearing breathing apparatus, take the blank off the disposal line, refit the vent spool and turn the nitrogen blind back. Only when people and tools are clear, take the locks off the nitrogen and vent valves temporarily. Purge the air by pressuring with nitrogen and venting, again and again: this reaches pockets that a through-flow bypasses, and here both lines are on the lid. Go on until the oxygen analysis at the vent reaches the set value. The other four lines stay blinded while there is air in the vessel (order arranged by the author).'),
    ref: same('Kister (1990), pp. 289–291; BP (2002), pp. 17–18; Paul et al. (2004), p. 1282; 29 CFR 1910.147(f)(1), p. 494') },
  { loto: true, resetParts: ['blinds'], highlight: ['blinds', 'valves', 'seal'], title: T('14. ถอด blind และทดสอบรอยรั่ว', '14. Turn the blinds back and leak-test'),
    text: T('ระบายความดันถังให้เป็นศูนย์ แล้วปิด ล็อก และติดป้ายทั้งวาล์วไนโตรเจนและวาล์วท่อระบายอีกครั้ง ก่อนเปิดหน้าแปลนใด ๆ ตรวจว่าท่อฝั่งโรงงานของทุกสายยังว่างและไม่มีความดัน แล้วหมุน blind ที่เหลือกลับตามรายการภายใต้ใบอนุญาต ถังมีไนโตรเจนแล้ว ผู้ทำงานจึงสวมเครื่องช่วยหายใจ เมื่อคนพ้นพื้นที่แล้ว ปลดล็อกวาล์วสองตัวนี้ชั่วคราวเพื่อทดสอบ ไล่ซ้ำแล้ววิเคราะห์ที่ vent และ drain ทุกจุดของถัง และที่จุดเก็บตัวอย่างก่อนถึงวาล์วท่อออกก้นถังซึ่งยังล็อกอยู่ (จุดเก็บตัวอย่างไม่ได้วาด ผู้จัดทำเพิ่ม) จากนั้นปิด vent กับ drain อัดไนโตรเจนถึงความดันทดสอบในขั้นตอนที่อนุมัติ ซึ่งต่ำกว่าค่าตั้งของวาล์วนิรภัย ตรวจซีลและทุกหน้าแปลนที่เปิด เสร็จแล้วระบายความดัน ปิดและล็อกวาล์วทั้งสองอีกครั้ง (ลำดับจัดโดยผู้จัดทำ)', 'Vent the vessel to zero pressure, then close, lock and tag both the nitrogen valve and the vent valve again before any flange is opened. Check that the plant side of every line is still empty and at zero pressure. Turn the remaining blinds back against the list, under a permit. The vessel now holds nitrogen, so breathing apparatus is worn. When people are clear, take these two locks off temporarily for the test. Purge once more and analyse at every vent and drain of the vessel, and at a sampling point ahead of the bottom outlet valve, which stays locked (sampling point not drawn; added by the author). Then close the vents and drains and raise the nitrogen to the test pressure in the approved procedure, below the safety valve setting. Check the seal and every flange that was opened. Afterwards release the pressure, and close and relock both valves (order arranged by the author).'),
    ref: same('Kister (1990), pp. 290–295; BP (2002), pp. 17–18; 29 CFR 1910.147(f)(1), p. 494') },
  { lotoOff: true, reset: true, highlight: ['jlines', 'barrier', 'motor', 'liquid'], title: T('15. ปลด LOTO และเดินเครื่อง', '15. Release LOTO and restart'),
    text: T('ตรวจว่าแผ่นตั้งศูนย์ถูกถอดแล้ว ใส่การ์ดข้อต่อครบ และทุกคนออกจากพื้นที่ (รายการตรวจจัดโดยผู้จัดทำ) ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง แล้วแจ้งผู้เกี่ยวข้องก่อนเดินเครื่อง ปิด drain ของแจ็กเก็ต เติมน้ำเข้าแจ็กเก็ตช้า ๆ โดยเปิด vent ไล่อากาศ ปิด vent เมื่อน้ำออกเต็มท่อ แล้วตรวจรอยรั่ว เติมของเหลวให้ท่วมใบพัดก่อนสตาร์ต (สองข้อนี้ผู้จัดทำเพิ่ม) เฝ้าระดับกับความดันของของไหลกั้น ซึ่งบอกการรั่วของซีลได้', 'Check that the centring tabs are off, the coupling guard is on and everyone is clear (checklist arranged by the author). Each person removes their own lock; then tell the affected people before start-up. Close the jacket drain, fill the jacket slowly with its vent open, close the vent when water runs full, and look for leaks. Cover the turbine with liquid before starting (both added by the author). Watch the barrier fluid level and pressure, which show whether the seal leaks.'),
    ref: same('29 CFR 1910.147(e)(1)–(3), p. 494; Paul et al. (2004), p. 1282') },
];

// ---------- faults ----------
const GEN = T(' (คำอธิบายทั่วไปของผู้จัดทำ)', ' (general description by the author)');
const show = k => () => { LIVE.fault = k; };
const FD = M.live({ ...DEF, Rj: 0.0003, Rv: 0.0002 }), FL = M.live({ ...DEF, mc: 10000 }), FS = M.live({ ...DEF, rpm: 60 }), FM = M.live({ ...DEF, mu: 0.4 });
const faults = [
  { id: 'foul', parts: ['shell', 'spiral'], onShow: show('foul'), title: T('คราบสะสมที่ผนัง (Fouling)', 'Fouling of the wall'),
    symptom: T('ถังเย็นช้าลงเรื่อย ๆ ที่อัตราไหลน้ำเท่าเดิม และน้ำออกเย็นกว่าเดิม' + GEN.th, 'The vessel cools more and more slowly at the same water flow, and the water leaves cooler than before' + GEN.en + '.'),
    cause: T(`คราบในแจ็กเก็ตหรือบนผนังด้านในเพิ่มความต้านทาน ค่าทั่วไปของน้ำหล่อเย็นถึง 0.0003 และของเหลวอินทรีย์ 0.0002 m²°C/W ถ้าใช้ทั้งสองค่า U ลดจาก ${f1(LIVE0.U, 0)} เหลือ ${f1(FD.U, 0)} W/m²°C (ผู้จัดทำคำนวณ)`, `Deposits in the jacket or on the inner wall add resistance. Typical values are up to 0.0003 m²°C/W for cooling water and 0.0002 for organic liquids. With both, U falls from ${f1(LIVE0.U, 0)} to ${f1(FD.U, 0)} W/m²°C (author’s calculation).`),
    remedy: T('ล้างด้านที่มีคราบ และรักษาความเร็วน้ำในช่องเกลียว (คำแนะนำของผู้จัดทำ) ลองปรับ fouling ในแท็บ Live เพื่อดูสัดส่วนความต้านทาน', 'Clean the side that is fouled, and keep up the water velocity in the spiral channel (author’s advice). Move the fouling sliders in the Live tab to see the shares of the resistances.'),
    ref: same('Towler & Sinnott (2022), Table 19.2, p. 829; Paul et al. (2004), p. 870') },
  { id: 'flow', parts: ['jlines', 'spiral', 'jacket'], onShow: show('flow'), title: T('น้ำเย็นเข้าแจ็กเก็ตน้อย', 'Low coolant flow'),
    symptom: T('น้ำออกร้อนขึ้น แต่ความร้อนที่ดึงได้ลดลง และความดันตกในแจ็กเก็ตต่ำ' + GEN.th, 'The water leaves warmer, yet less heat is removed, and the jacket pressure drop is low' + GEN.en + '.'),
    cause: T(`hj แปรตามความเร็วยกกำลัง 0.8 ถ้าน้ำเหลือ 10,000 kg/h hj ลดจาก ${f1(LIVE0.hj, 0)} เหลือ ${f1(FL.hj, 0)} W/m²°C และด้านแจ็กเก็ตกลายเป็นความต้านทานหลัก ${f1(FL.share.jacket * 100, 0)} % (ผู้จัดทำคำนวณ)`, `hj varies with velocity to the power 0.8. At 10,000 kg/h it falls from ${f1(LIVE0.hj, 0)} to ${f1(FL.hj, 0)} W/m²°C, and the jacket side becomes the main resistance, ${f1(FL.share.jacket * 100, 0)} % (author’s calculation).`),
    remedy: T('ตรวจวาล์ว ตัวกรอง และปั๊มน้ำเย็น' + GEN.th + ' เพิ่มความเร็วในแจ็กเก็ตได้ด้วยการหมุนเวียนน้ำกลับมาใช้ซ้ำ', 'Check valves, strainer and chilled water pump' + GEN.en + '. The jacket velocity can be raised by recirculating the coolant.'),
    ref: TS('Eq. 19.11, p. 848; p. 936') },
  { id: 'slow', parts: ['impeller', 'liquid'], onShow: show('slow'), title: T('กวนช้าหรือสารข้นขึ้น', 'Agitator too slow or contents too thick'),
    symptom: T('ถังเย็นช้า ใกล้ผนังเย็นกว่ากลางถัง และกำลังของมอเตอร์เปลี่ยนจากปกติ' + GEN.th, 'Slow cooling, the wall region colder than the middle, and motor power different from normal' + GEN.en + '.'),
    cause: T(`Reynolds number ของใบพัดลดลง hv จึงลดลง ที่ 60 rpm hv ลดจาก ${f1(LIVE0.hv, 0)} เหลือ ${f1(FS.hv, 0)} W/m²°C ถ้าสารข้นขึ้นเป็น 400 mPa·s ที่ 120 rpm hv เหลือ ${f1(FM.hv, 0)} (ผู้จัดทำคำนวณ)`, `The impeller Reynolds number falls and hv with it. At 60 rpm hv drops from ${f1(LIVE0.hv, 0)} to ${f1(FS.hv, 0)} W/m²°C. If the contents thicken to 400 mPa·s at 120 rpm, hv is ${f1(FM.hv, 0)} (author’s calculation).`),
    remedy: T('เพิ่มความเร็วได้เท่าที่มอเตอร์และเพลารับไหว กำลังแปรตามความเร็วยกกำลังสาม แต่ hv แปรตามยกกำลัง 0.67 เท่านั้น จึงมีความเร็วที่ดึงความร้อนสุทธิได้มากที่สุด เกินจากนั้นความร้อนจากการกวนเพิ่มเร็วกว่า', 'Speed up only as far as motor and shaft allow. Power rises with speed cubed but hv only to the power 0.67, so there is a speed at which the net heat removed is greatest. Beyond it the heat from stirring grows faster.'),
    ref: same('Towler & Sinnott (2022), Eq. 19.70c, p. 937; Paul et al. (2004), Eq. 6-5, p. 360; p. 873') },
  { id: 'seal', parts: ['seal', 'barrier'], onShow: show('seal'), title: T('ซีลสึกและเสียของไหลกั้น', 'Seal wear and loss of barrier fluid'),
    symptom: T('ระดับหรือความดันของไหลกั้นลดลง หรือเห็นของไหลซึมที่ด้านบนของซีล', 'The barrier fluid level or pressure falls, or fluid is seen at the top of the seal.'),
    cause: T('หน้าซีลสึก ซีลตัวบนมักสึกก่อนเพราะรับความดันต่างมากกว่า จึงเห็นการรั่วนอกถังก่อน เพลาที่แกว่งมากทำให้ซีลสึกเร็วขึ้น', 'Worn faces. The upper seal usually wears first, because it carries the larger pressure difference, so the first leak shows outside the vessel. The larger the shaft runout, the faster the wear.'),
    remedy: T('อย่าเดินต่อโดยไม่มีของไหลกั้น เพราะกันสารในถังและหล่อลื่นหน้าซีล (ผู้จัดทำสรุปจากแหล่งอ้างอิง) วางแผนเปลี่ยน cartridge ตามขั้นตอนภาคสนาม และตรวจการแกว่งของเพลา', 'Do not run without barrier fluid: it keeps the contents in and lubricates the faces (author’s conclusion from the source). Plan a cartridge change as in the field procedure, and check the shaft runout.'),
    ref: PA('pp. 1282, 1284–1285') },
  { id: 'critical', parts: ['shaft', 'impeller', 'pedestal'], onShow: show('critical'), title: T('เพลาหมุนใกล้ความถี่ธรรมชาติ', 'Shaft running near its natural frequency'),
    symptom: T('เพลาแกว่งและสั่นแรงที่บางความเร็ว ซีลและเกียร์สึกเร็ว' + GEN.th + ' ในภาพขยายการแกว่งให้เห็นชัด', 'The shaft whirls and vibrates strongly at certain speeds; seal and gears wear fast' + GEN.en + '. The movement is exaggerated in the picture.'),
    cause: T('ความเร็วใช้งานเข้าใกล้ความเร็ววิกฤตของเพลากับใบพัด ถ้าการสั่นโตพอ เพลาอาจงอหรือหัก ฐานรับที่ไม่แข็งหรือน้ำหนักที่เพิ่มบนเพลาทำให้ความเร็ววิกฤตลดลง', 'The running speed is close to the critical speed of shaft and impeller. If the vibration grows large enough the shaft can bend or break. A mounting that is not rigid, or extra weight on the shaft, lowers the critical speed.'),
    remedy: T('อยู่ห่างจากความเร็ววิกฤตอย่างน้อย 20 % (Paul et al.) EEUA แนะนำให้หมุนช้ากว่าความเร็ววิกฤตแรกอย่างน้อย 30 % ยกเว้นหน่วยเล็ก ลดความเร็ว เสริมฐาน หรือเปลี่ยนเพลาที่ใหญ่ขึ้น โมเดลนี้ไม่ได้คำนวณความเร็ววิกฤต', 'Stay at least 20 % away from a critical speed (Paul et al.); EEUA advises running at least 30 % below the first one, except for small units. Change the speed, stiffen the mounting or fit a larger shaft. This model does not calculate the critical speed.'),
    ref: same('Paul et al. (2004), pp. 1287, 1296, 1303, 1311; EEUA (1963), p. 48') },
  { id: 'crack', parts: ['shell', 'jacket'], onShow: show('crack'), title: T('รอยแตกที่ผนังตรงแหวนปิดแจ็กเก็ต', 'Cracks at the jacket closing ring'),
    symptom: T('รั่วระหว่างแจ็กเก็ตกับในถัง หรือพบรอยแตกเป็นแถบรอบถังใกล้แหวนปิดแจ็กเก็ต ในกรณีของ ABB แจ็กเก็ตรั่วตอนทดสอบความดัน แต่รายงานตรวจครั้งก่อนบันทึกรอยแตกไว้แล้ว', 'Leakage between jacket and vessel, or cracks in a band around the vessel near the jacket closing ring. In the ABB case the jacket leaked in a pressure test, but the last inspection report had already recorded cracks.'),
    cause: T('แจ็กเก็ตกับผนังถังขยายตัวไม่เท่ากันและสลับร้อนเย็นหลายรอบ จึงเกิดความล้าที่รอยเชื่อมแหวน กรณีของ ABB เป็นแจ็กเก็ตไอน้ำ ราว 1000 รอบต่อปี แจ็กเก็ตน้ำเย็นในโจทย์มีความต่างอุณหภูมิไปทางตรงข้าม (ผู้จัดทำอนุมาน)', 'Jacket and shell expand differently, and many hot–cold cycles fatigue the ring welds. The ABB vessel had a steam jacket and about 1000 cycles a year. With the chilled water jacket of this example the temperature difference is the other way round (author’s inference).'),
    remedy: T('ตรวจแถบผนังนี้ในการตรวจภายในทุกครั้ง (คำแนะนำของผู้จัดทำ) เนื้อโลหะที่เสียต้องเอาออกทั้งหมด การเชื่อมปะจะแตกซ้ำ กรณีของ ABB ถอดแจ็กเก็ตแล้วเปลี่ยนผนังช่วงที่เสีย', 'Check this band at every internal inspection (author’s advice). All damaged metal must be removed, and patch welds would crack again. In the ABB case the jacket was taken off and the damaged section of shell replaced.'),
    ref: same('ABB Consulting, Cracking of a mixing vessel, training slides 2–4, 8, 10') },
];

// ---------- quiz ----------
const quiz = [
  { part: 'impeller', distractors: ['baffles', 'spiral', 'coupling'], why: T('ใบตรงหกใบบนจาน เหวี่ยงของเหลวออกตามแนวรัศมี', 'Six flat blades on a disc that throw the liquid outward.') },
  { part: 'baffles', distractors: ['spiral', 'impeller', 'frame'], why: T('แผ่นตั้งในถัง กันไม่ให้ของเหลวหมุนไปทั้งก้อน', 'Vertical plates inside the vessel that stop the liquid turning as one body.') },
  { part: 'spiral', distractors: ['baffles', 'jacket', 'jlines'], why: T('บังคับน้ำให้วนรอบถังในช่องแคบ จึงเร็วและได้ hj สูง', 'Forces the water around the vessel in a narrow channel, so it is fast and hj is high.') },
  { part: 'jacket', distractors: ['shell', 'spiral', 'frame'], why: T('ทรงกระบอกชั้นนอกที่น้ำเย็นไหลอยู่ข้างใน', 'The outer cylinder that holds the chilled water.') },
  { part: 'seal', distractors: ['coupling', 'gearbox', 'support'], why: T('ซีลคู่กันสารรั่วตามเพลา มีของไหลกั้นอยู่ระหว่างสองคู่', 'A double seal stops leakage along the shaft, with barrier fluid between its two pairs of faces.') },
  { part: 'coupling', distractors: ['seal', 'gearbox', 'pedestal'], why: T('ถอดท่อนคั่นออกแล้วจึงเลื่อนซีลพ้นปลายเพลาได้', 'With its spacer out, the seal can slide off the shaft end.') },
  { part: 'gearbox', distractors: ['motor', 'pedestal', 'barrier'], why: T('ลดรอบและเพิ่มแรงบิด แบริ่งของมันรับน้ำหนักเพลา', 'Lowers the speed and raises the torque; its bearings carry the shaft.') },
  { part: 'barrier', distractors: ['motor', 'nozzles', 'manway'], why: T('ดูระดับหรือความดันที่นี่ก็รู้ว่าซีลรั่วหรือไม่', 'Its level or pressure shows whether the seal is leaking.') },
  { part: 'support', distractors: ['coupling', 'seal', 'pedestal'], why: T('รับน้ำหนักเพลากับใบพัดเมื่อถอดข้อต่อ', 'Carries shaft and turbine when the coupling is out.') },
  { part: 'blinds', distractors: ['valves', 'jlines', 'spool'], why: T('แผ่นรูปเลข 8 สำหรับ positive isolation', 'Figure-8 plates for positive isolation.') },
];

// ---------- performance panel ----------
const P = { tab: 'live', ...DEF };
const TR = T(' · ช่วงเชิงสอน', ' · teaching range'), TX = s => T(s + TR.th, s + TR.en);
const INPUTS = [
  { sym: T('อัตราไหลน้ำเย็น', 'Chilled water flow'), unit: 'kg/h', def: '32,500', range: '5,000–60,000', src: TX('Ex 19.15, p. 938') },
  { sym: T('ความเร็วใบพัด', 'Agitator speed'), unit: 'rpm', def: '120', range: '40–200', src: TX('Ex 19.16, p. 939') },
  { sym: T('ความหนืดของสารในถัง', 'Viscosity of the contents'), unit: 'mPa·s', def: '80', range: '10–500', src: TX('Ex 19.16, p. 939') },
  { sym: T('ค่าการนำความร้อนของผนัง', 'Wall conductivity'), unit: 'W/m°C', def: '16', range: T('16 หรือ 52', '16 or 52'), src: T('สเตนเลส 16: Ex 19.16, p. 939 · เหล็กกล้าคาร์บอน 52: Paul et al. (2004), Table 14-1, p. 871 (ตารางนั้นให้สเตนเลส 17)', 'Stainless 16: Ex 19.16, p. 939 · carbon steel 52: Paul et al. (2004), Table 14-1, p. 871 (that table gives 17 for stainless)') },
  { sym: T('fouling ด้านแจ็กเก็ต', 'Jacket-side fouling'), unit: 'm²°C/W', def: '0', range: '0–0.001', src: T('Ex 19.16 คิดผิวสะอาด · Table 19.2, p. 829: น้ำหล่อเย็น 0.00017–0.0003' + TR.th, 'Ex 19.16 is for clean surfaces · Table 19.2, p. 829: cooling water 0.00017–0.0003' + TR.en) },
  { sym: T('fouling ด้านในถัง', 'Vessel-side fouling'), unit: 'm²°C/W', def: '0', range: '0–0.001', src: T('Ex 19.16 คิดผิวสะอาด · Table 19.2, p. 829: ของเหลวอินทรีย์ 0.0002' + TR.th, 'Ex 19.16 is for clean surfaces · Table 19.2, p. 829: organic liquids 0.0002' + TR.en) },
  { sym: T('ระยะพิทช์ของเกลียว', 'Spiral pitch'), unit: 'mm', def: '200', range: '100–500', src: TX('Ex 19.15, p. 938') },
  { sym: T('ช่องว่างแจ็กเก็ต', 'Jacket gap'), unit: 'mm', def: '75', range: '50–300', src: T('Ex 19.15, p. 938; p. 935: 50 mm สำหรับถังเล็ก ถึง 300 mm สำหรับถังใหญ่', 'Ex 19.15, p. 938; p. 935: 50 mm for small vessels to 300 mm for large ones') },
  { sym: T('อุณหภูมิสารในถัง', 'Contents temperature'), unit: '°C', def: '60', range: '30–180', src: T('ผู้จัดทำเลือก หนังสือไม่ได้ให้ค่า' + TR.th, 'Author’s choice; the book gives none' + TR.en) },
  { sym: T('คงที่: ถัง · แจ็กเก็ต · ผนัง · ใบพัด', 'Fixed: vessel · jacket · wall · turbine'), unit: 'm', def: '1.5 · 1.0 · 0.010 · 0.6', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.15–19.16, pp. 938–939') },
  { sym: T('คงที่: น้ำที่ 15 °C (ρ · μ · Pr · k)', 'Fixed: water at 15 °C (ρ · μ · Pr · k)'), unit: T('kg/m³ · mPa·s · – · W/m°C', 'kg/m³ · mPa·s · – · W/m°C'), def: '999 · 1.136 · 7.99 · 0.595', range: T('เข้าที่ 10 °C', 'enters at 10 °C'), src: same('Ex 19.15, p. 938') },
  { sym: T('คงที่: Cp ของน้ำ', 'Fixed: water Cp'), unit: 'J/kg°C', def: f1(M.CPW, 0), range: T('ไม่ปรับ', 'not adjustable'), src: T('ผู้จัดทำคำนวณจาก Pr·k/μ ของหนังสือ', 'Author’s calculation from the book’s Pr·k/μ') },
  { sym: T('คงที่: สารในถัง (ρ · k · Cp)', 'Fixed: contents (ρ · k · Cp)'), unit: 'kg/m³ · W/m°C · J/kg°C', def: '850 · 0.400 · 2650', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.16, p. 939') },
  { sym: T('power number ของใบพัดจาน', 'Power number of the disc turbine'), unit: '–', def: f1(LIVE0.Np, 2), range: T('Re 1,000–100,000', 'Re 1,000–100,000'), src: T('Paul et al. (2004), Fig. 6-14 เส้นที่ 1, p. 361 อ่านกราฟโดยผู้จัดทำ · หนังสือเล่มเดียวกันให้ 5.2 ที่ p. 1341 และ 5.0 ที่ p. 58 สำหรับใบพัดแบบนี้', 'Paul et al. (2004), Fig. 6-14 curve 1, p. 361, digitised by the author · the same book quotes 5.2 on p. 1341 and 5.0 on p. 58 for this type') },
];
const fmt = v => Math.abs(v) >= 1000 ? v.toFixed(0) : v.toPrecision(4);
const num = (v, d = 0) => isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
function ctl(box_, label, v, min, max, step, show_, on) {
  const l = document.createElement('label'); l.textContent = label; const o = document.createElement('output'); o.textContent = show_(v);
  const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.oninput = () => { o.textContent = show_(+i.value); on(+i.value); };
  box_.append(l, o, i, document.createElement('span'));
}
function perfRender(panel, api) {
  const th = api.lang === 'th';
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'การถ่ายเทความร้อน (คำนวณสด)' : 'Heat transfer (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
let cutLive = null;                                                // the spiral and turbine are inside: open the cutaway for the Live tab, restore on leaving
const RES = { jacket: [T('ฟิล์มน้ำในแจ็กเก็ต', 'Jacket film'), '#1d4ed8'], foulJ: [T('คราบด้านแจ็กเก็ต', 'Jacket fouling'), '#7a4a24'], wall: [T('ผนังโลหะ', 'Metal wall'), '#6b7280'], foulV: [T('คราบด้านในถัง', 'Vessel fouling'), '#a16207'], vessel: [T('ฟิล์มในถัง', 'Vessel film'), '#c2410c'] };
function liveTab(panel, api) {
  const th = api.lang === 'th';
  if (cutLive === null) { cutLive = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตามโจทย์' : 'Example values', DEF], [th ? 'มีคราบสองด้าน' : 'Fouled on both sides', { ...DEF, Rj: 0.0003, Rv: 0.0002 }], [th ? 'ให้น้ำออก 20 °C' : 'Water out at 20 °C', { ...DEF, T: Math.round(DUTY.T * 10) / 10 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (a, b, k, lo, hi, s, f, u = 1) => ctl(c, th ? a : b, P[k] * u, lo, hi, s, f, v => { P[k] = v / u; upd(); });
  add('อัตราไหลน้ำเย็น', 'Chilled water flow', 'mc', 5000, 60000, 500, v => num(v) + ' kg/h');
  add('ความเร็วใบพัด', 'Agitator speed', 'rpm', 40, 200, 1, v => v.toFixed(0) + ' rpm');
  add('ความหนืดของสาร', 'Viscosity of the contents', 'mu', 10, 500, 5, v => v.toFixed(0) + ' mPa·s', 1000);
  add('fouling ด้านแจ็กเก็ต', 'Jacket-side fouling', 'Rj', 0, 0.001, 0.00005, v => v.toFixed(5) + ' m²°C/W');
  add('fouling ด้านในถัง', 'Vessel-side fouling', 'Rv', 0, 0.001, 0.00005, v => v.toFixed(5) + ' m²°C/W');
  add('ระยะพิทช์ของเกลียว', 'Spiral pitch', 'pitch', 100, 500, 5, v => v.toFixed(0) + ' mm', 1000);
  add('ช่องว่างแจ็กเก็ต', 'Jacket gap', 'gap', 50, 300, 5, v => v.toFixed(0) + ' mm', 1000);
  const wl = document.createElement('div'); wl.className = 'eq-tabs'; [[16, th ? 'ผนังสเตนเลส (k 16)' : 'Stainless wall (k 16)'], [52, th ? 'ผนังเหล็กคาร์บอน (k 52)' : 'Carbon steel wall (k 52)']].forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'eq-tab' + (P.kWall === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.kWall = k; api.rerenderPanel(); }; wl.appendChild(b); }); panel.appendChild(wl);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<h3>${th ? 'ส่วนที่ผู้จัดทำเพิ่ม: ความร้อนและกำลังกวน' : 'Added by the author: heat and power'}</h3>`);
  const c2 = document.createElement('div'); c2.className = 'eq-ctl'; panel.appendChild(c2);
  ctl(c2, th ? 'อุณหภูมิสารในถัง' : 'Contents temperature', P.T, 30, 180, 0.1, v => v.toFixed(1) + ' °C', v => { P.T = v; upd(); });
  const out2 = document.createElement('div'); panel.appendChild(out2);
  const cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart'; panel.append(cv, cv2);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §19.18, pp. 936–939: สมการ 19.11, 19.18 (jf จากกราฟ 19.24) และ 19.70c ไม่คิดตัวแก้ความหนืดที่ผนัง · ส่วนที่เพิ่ม: สารในถังอุณหภูมิเดียวทั้งถัง น้ำไหลแบบ plug flow จึงได้ T<sub>ออก</sub> = T − (T − 10)·exp(−UA/ṁCp) · กำลัง P = Np·ρ·N³·D⁵ (Paul et al. 2004, สมการ 6-5, p. 360; Fig. 6-14, p. 361) · ไม่คิดความร้อนของปฏิกิริยาและ runaway'
    : 'Method of Towler & Sinnott (2022) §19.18, pp. 936–939: Eqs. 19.11, 19.18 (jf from Fig. 19.24) and 19.70c, wall viscosity corrections neglected · Added part: contents at one temperature, water in plug flow, so T<sub>out</sub> = T − (T − 10)·exp(−UA/ṁCp) · power P = Np·ρ·N³·D⁵ (Paul et al. 2004, Eq. 6-5, p. 360; Fig. 6-14, p. 361) · heat of reaction and runaway are not modelled'}</div>`);
  function upd() {
    const h = M.live(P), bd = (c_, t) => `<span class="eq-badge ${c_}">${t}</span>`, w = t => `<div class="eq-warnline">${t}</div>`;
    const bars = Object.entries(h.share).map(([k, s]) => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px"><span style="flex:0 0 118px">${api.L(RES[k][0])}</span><span style="flex:1;background:rgba(127,127,127,.18);border-radius:4px;height:12px"><span style="display:block;height:12px;border-radius:4px;width:${(s * 100).toFixed(1)}%;background:${RES[k][1]}"></span></span><span style="flex:0 0 40px;text-align:right">${(s * 100).toFixed(0)} %</span></div>`).join('');
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ความเร็วน้ำในช่อง · Re' : 'Water velocity in the channel · Re'}</td><td>${h.u.toFixed(3)} m/s · ${num(h.Rej)}</td></tr>
      <tr><td>${th ? 'hj ด้านแจ็กเก็ต' : 'Jacket coefficient hj'}</td><td>${num(h.hj)} W/m²°C</td></tr>
      <tr><td>${th ? 'ความดันตกในแจ็กเก็ต' : 'Jacket pressure drop'}</td><td>${h.dP < 100 ? h.dP.toPrecision(3) : num(h.dP)} N/m²</td></tr>
      <tr><td>${th ? 'Re ของใบพัด · Pr' : 'Impeller Re · Pr'}</td><td>${num(h.Rev)} · ${num(h.Prv)}</td></tr>
      <tr><td>${th ? 'hv ด้านในถัง' : 'Vessel coefficient hv'}</td><td>${num(h.hv)} W/m²°C</td></tr>
      <tr><td><b>U</b> (${th ? 'ที่ตั้งไว้ / ผิวสะอาด' : 'as set / clean'})</td><td><b>${num(h.U)}</b> / ${num(h.Uclean)} W/m²°C</td></tr></table>
      <h3>${th ? 'สัดส่วนความต้านทานความร้อน' : 'Share of the thermal resistance'}</h3>${bars}
      <p>${th ? 'ความต้านทานมากที่สุดคือ' : 'Largest resistance:'} <b>${api.L(RES[h.top][0])}</b></p>
      ${!h.ok.turb ? w(th ? `Re ในช่องแจ็กเก็ต ${num(h.Rej)} ต่ำกว่า 10,000 สมการ 19.11 ใช้กับการไหลปั่นป่วน ค่า hj จึงเป็นเพียงแนวโน้ม (เกณฑ์ 10,000 จากหมายเหตุของสมการ 19.12, p. 848)` : `The channel Re of ${num(h.Rej)} is below 10,000. Eq. 19.11 is for turbulent flow, so hj is only a trend (the 10,000 limit is the one given with Eq. 19.12, p. 848).`) : ''}
      <div class="eq-src">${th ? 'Towler & Sinnott ให้ U ทั่วไปของถังมีแจ็กเก็ต น้ำกับสารอินทรีย์เบา 200–300 W/m²°C (Table 19.1, p. 827) ค่า 530 ของโจทย์สูงกว่าเพราะผิวสะอาดและน้ำเร็ว (ผู้จัดทำตีความ) · โมเดล 3D วาดระยะพิทช์และช่องว่างตามโจทย์เสมอ ความเร็วเพลาในภาพช้ากว่าจริง 4 เท่า' : 'Towler & Sinnott give 200–300 W/m²°C as typical for jacketed vessels with water and light organics (Table 19.1, p. 827). The example’s 530 is higher because its surfaces are clean and the water is fast (author’s reading) · The 3D model always shows the example’s pitch and gap; the shaft turns four times slower than in reality'}</div>`;
    out2.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ความร้อนที่ดึงออกได้ Q' : 'Heat removed, Q'}</td><td>${num(h.Q / 1000, 1)} kW</td></tr>
      <tr><td>${th ? 'น้ำออก' : 'Water outlet temperature'}</td><td>${h.tOut.toFixed(1)} °C</td></tr>
      <tr><td>Np · ${th ? 'กำลังที่ใบพัด' : 'impeller power'}</td><td>${h.ok.np ? h.Np.toFixed(2) + ' · ' + num(h.P / 1000, 2) + ' kW' : '–'}</td></tr>
      <tr><td>${th ? 'มอเตอร์อย่างน้อย (ใบพัดไม่เกิน 85 %)' : 'Smallest motor (impeller at most 85 %)'}</td><td>${num(h.Pmotor / 1000, 2)} kW</td></tr>
      <tr><td>${th ? 'ความร้อนสุทธิที่ดึงได้ Q − P' : 'Net heat removed, Q − P'}</td><td>${num(h.net / 1000, 1)} kW</td></tr></table>
      ${!h.ok.np ? w(th ? 'Re ของใบพัดต่ำกว่า 1,000 ซึ่งหนังสือไม่ให้ใช้กราฟ power number (Paul et al., p. 361) จึงไม่แสดงกำลัง' : 'The impeller Re is below 1,000, where the book says the power number chart should not be used (Paul et al., p. 361), so no power is shown.') : ''}
      ${!h.ok.tMean ? w(th ? 'อุณหภูมิเฉลี่ยของน้ำห่างจาก 15 °C เกิน 10 °C แต่สมบัติของน้ำคงไว้ที่ 15 °C ค่า hj และ Q จึงเป็นค่าประมาณ (เกณฑ์ของผู้จัดทำ)' : 'The mean water temperature is more than 10 °C from 15 °C, but the water properties are held at 15 °C, so hj and Q are approximate (author’s limit).') : ''}
      <div class="eq-src">${th ? `ข้อสังเกตของผู้จัดทำ: ให้น้ำ 32,500 kg/h ร้อนขึ้นจาก 10 เป็น 20 °C ต้องรับความร้อน ${num(DUTY.Q / 1000)} kW ที่ U ${num(LIVE0.U)} และพื้นที่ ${M.AREA.toFixed(2)} m² ต้องมีผลต่างอุณหภูมิเฉลี่ย ${num(DUTY.dTm)} °C คือสารในถังราว ${num(DUTY.T)} °C หนังสือไม่ได้ตรวจข้อนี้` : `Author’s note: heating 32,500 kg/h of water from 10 to 20 °C takes ${num(DUTY.Q / 1000)} kW. With U ${num(LIVE0.U)} and ${M.AREA.toFixed(2)} m² that needs a mean temperature difference of ${num(DUTY.dTm)} °C, so contents at about ${num(DUTY.T)} °C. The book does not check this.`}</div>`;
    const N = Array.from({ length: 41 }, (_, i) => 40 + 4 * i), S = N.map(n => [n, M.live({ ...P, rpm: n })]), top = Math.max(...S.map(([, s]) => s.U)), pw = S.filter(([, s]) => s.ok.np);
    api.drawChart(cv, { x: [40, 200], y: [0, Math.ceil(top / 200) * 200], xLabel: th ? 'ความเร็วใบพัด, rpm' : 'Agitator speed, rpm', yLabel: 'W/m²°C',
      series: [{ pts: S.map(([n, s]) => [n, s.U]), color: '#1d4ed8', label: 'U' }], points: [{ x: P.rpm, y: h.U, color: '#111827', label: num(h.U) }] });
    const q = S.map(([n, s]) => [n, s.Q / 1000]), ym = Math.max(...q.map(a => a[1]), 1), stepY = ym > 200 ? 100 : ym > 80 ? 40 : ym > 20 ? 20 : 5;
    api.drawChart(cv2, { x: [40, 200], y: [0, Math.ceil(ym / stepY) * stepY], xLabel: th ? 'ความเร็วใบพัด, rpm' : 'Agitator speed, rpm', yLabel: 'kW',
      series: [{ pts: q, color: '#1d4ed8', label: th ? 'ดึงออก Q' : 'removed Q' }, { pts: pw.map(([n, s]) => [n, s.net / 1000]), color: '#047857', label: th ? 'สุทธิ Q − P' : 'net Q − P', dash: [5, 4] }, { pts: pw.map(([n, s]) => [n, s.P / 1000]), color: '#c2410c', label: th ? 'กำลังใบพัด P' : 'impeller power P' }] });
    LIVE.perf = { rpm: P.rpm, Rj: P.Rj, Rv: P.Rv }; api.setFlowRate(Math.min(2, Math.max(0.2, P.mc / E.mc)));
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 19.15–19.16 (Towler & Sinnott 2022, pp. 938–939) เกณฑ์ 0.5 % สำหรับสูตร และ 2 % สำหรับค่าที่มาจากกราฟ 19.24 (R8, R9) ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่มี b คิดซ้ำจากค่าที่หนังสือพิมพ์ ส่วนความร้อนและกำลังไม่มีคำตอบในหนังสือให้เทียบ' : 'Values computed here against the answers of Ex 19.15–19.16 (Towler & Sinnott 2022, pp. 938–939). Tolerance 0.5 % for formulas and 2 % for values that come from Fig. 19.24 (R8, R9); nothing was tuned to pass. The “b” rows recompute from what the book prints. The book has no answers for the heat and power part.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', L = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${L(r.unit)}<br><span class="eq-src">${L(r.src)}</span></td><td>${r.def} [${L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
let cutBefore = null, faultCut = null;
// camera close-ups: [target, distance, optional view direction]; null = whole model
const SEALV = [[0, 3.52, 0], 1.9, [0.45, 0.22, 1]];
const FOCUS = [null, [[0.05, 4.2, 0], 2.6], [[0.7, 1.2, 0], 4.6], null, [[0.8, 2.2, 0], 4.4], [[-0.5, 3.2, 0], 3.6], SEALV, [[0.25, 3.5, 0.1], 2.6, [0.45, 0.22, 1]], [[0.55, 3.5, 0.3], 2.8, [0.45, 0.25, 1]], [[-0.2, 2.2, 0], 4.6], [[0, 2.0, 0], 3.6, [0.35, 0.25, 1]], SEALV, null, null, null];
const FFOCUS = { foul: [[0, 2.1, 0], 2.9, [0.25, 0.12, 1]], flow: null, slow: [[0, 1.9, 0], 3.6], seal: [[-0.12, 3.5, 0], 1.7, [0.1, 0.14, 1]], critical: null, crack: [[0.1, 2.5, 0], 2.3, [0.25, -0.05, 1]] };
let home = null, fly = null;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i, st) {
  focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i;
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
let shown = null, flows = null;
function faultView(api, key) {                                     // faults open the cutaway and a close-up; both are undone on leaving
  if (key === shown) return; shown = key;
  if (key) { if (faultCut === null) faultCut = api.S.cut; if (!api.S.cut) api.ui.setCut(true); focusOn(api, FFOCUS[key], false); }
  else { if (faultCut !== null && api.S.cut !== faultCut) api.ui.setCut(faultCut); faultCut = null; if (api.S.mode !== 'field') focusOn(api, null, true); }
}
function onFrame(api, dt) {
  const S = api.S, field = S.mode === 'field', perf = S.mode === 'perf' && LIVE.perf, fault = S.mode === 'faults' ? LIVE.fault : null, s = LIVE.step;
  faultView(api, fault);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  // rotation: 1/4 of the real speed; stopped in the field procedure
  const rpm = perf ? perf.rpm : fault === 'slow' ? 60 : E.rpm;
  if (S.playing && !field) LIVE.ang = (LIVE.ang + dt * S.speed * rpm / 60 * Math.PI * 2 / 4 * (S.explode < 0.05 ? 1 : 0.15)) % (Math.PI * 2);
  if (field) LIVE.ang = 0;
  LIVE.rot.forEach(o => { o.rotation.y = -LIVE.ang; });
  const sway = fault === 'critical' ? 0.045 : 0;                    // exaggerated whirl about the gearbox
  ['shaft', 'impeller'].forEach(id => { const o = api.parts.get(id).obj.children[0]?.parent; if (!o) return; if (sway) { const a = LIVE.ang * 1.0, L = YP; o.rotation.set(sway * Math.cos(a), 0, sway * Math.sin(a)); o.position.set(L * Math.sin(o.rotation.z), L * (1 - Math.cos(sway)), -L * Math.sin(o.rotation.x)); } else { o.rotation.x = o.rotation.z = 0; } });
  LIVE.collar.position.y = field && s >= 7 && s <= 10 ? DROP : 0;
  LIVE.n2Blind.position.y = field && s === 12 ? SP : 0;           // the nitrogen blind goes back first, for the air purge
  LIVE.liquid.visible = !(field && s >= 2 && s < 14) && S.explode < 0.03;
  LIVE.duct.visible = field && s >= 5 && s <= 11;
  LIVE.lidCover.visible = field && s >= 8 && s <= 10;
  LIVE.cap.visible = field && s >= 5 && s <= 11;
  LIVE.foulJ.visible = fault === 'foul' || !!(perf && perf.Rj > 0); LIVE.foulV.visible = fault === 'foul' || !!(perf && perf.Rv > 0);
  LIVE.crack.visible = fault === 'crack';
  LIVE.potLevel.scale.y = fault === 'seal' ? 0.18 : field && s >= 3 && s <= 11 ? 0.01 : 1;
  if (S.mode === 'faults') api.setFlowRate(fault === 'flow' ? 0.31 : 1), flowOn = true; else if (flowOn) { flowOn = false; if (!perf) api.setFlowRate(1); }
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  const fl = !field && S.explode < 0.03; flows.forEach(o => { o.visible = fl; });
}
let flowOn = false;
function onClose(api) {
  LIVE.perf = null;
  if (cutLive !== null && api) { const c = cutLive; cutLive = null; if (api.S.cut !== c) api.ui.setCut(c); }
  if (api && api.setFlowRate) api.setFlowRate(1);
}

const tagAt = (k, x) => [x, end(k)[1] + LN[k].r * 1.6 + 0.24, end(k)[2], 'valves'];
export default {
  id: 'jacketed-reactor', kicker: T('Equipment3D · ถังกวนมีแจ็กเก็ต', 'Equipment3D · Jacketed agitated reactor'),
  title: T('Jacketed Agitated Reactor', 'Jacketed Agitated Reactor'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 19.15–19.16 (ถัง 1.5 m แจ็กเก็ตมีแผ่นเกลียวสูง 1 m น้ำเย็น 32,500 kg/h ใบพัดจาน 0.6 m ที่ 120 rpm) · ชุดขับและซีลตาม Paul et al. (2004)', 'Teaching composite: sizes from Towler & Sinnott Ex 19.15–19.16 (1.5 m vessel, 1 m spirally baffled jacket, 32,500 kg/h chilled water, 0.6 m disc turbine at 120 rpm) · drive and seal after Paul et al. (2004)'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจาก 29 CFR 1910.146/.147, Kister (1990), BP (2002), Paul et al. (2004) และ Bloch & Geitner (1990) Kister เขียนสำหรับหอกลั่น และ Bloch & Geitner เขียนสำหรับปั๊ม ใช้ที่นี่โดยอนุโลม ให้ทำตามขั้นตอนของโรงงานและคู่มือซีลเสมอ', 'Step order arranged by the author from 29 CFR 1910.146/.147, Kister (1990), BP (2002), Paul et al. (2004) and Bloch & Geitner (1990). Kister writes for distillation columns and Bloch & Geitner for pumps; both are applied here by analogy. Always follow the site’s own procedure and the seal maker’s manual.'),
  parts, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.016, onStep, onFrame, init(api) { api.controls.addEventListener('start', () => { fly = null; }); },
  lotoAt: [[0.45, YP + 0.62, 0.05, 'motor'], ...VALVES.map(([k, x]) => tagAt(k, x)), tagAt('vent', -1.42)], lotoScale: 1.5,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.42, 0.22, 1.0], viewDist: 1.0,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: vessel diameter, hemispherical base, flat top, wall, jacket height, gap, spiral pitch, coolant flow and turbine diameter from Towler &amp; Sinnott Ex 19.15–19.16; turbine and baffle proportions from Paul et al. (2004). The example gives no drive, seal, piping or supports: these follow the descriptions in Paul et al. and EEUA, with visual sizes. The shaft support collar, the spacer coupling, all lines and valves, the blinds, the frame and the heights are the author’s arrangement. Heat removed, water outlet temperature, fouling and agitator power were added by the author and have no answer in the example. Not modelled: heat of reaction and runaway, relief devices, instruments, critical speed, a jacket on the base, and heat lost to the room.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. Tables 19.1–19.2, pp. 827, 829; Eqs 19.10–19.12, p. 848; Fig. 19.24; §19.18, pp. 934–937; Ex 19.15–19.16, pp. 938–939.',
    'Paul, E. L., Atiemo-Obeng, V. A., &amp; Kresta, S. M. (Eds.). (2004). <i>Handbook of industrial mixing: Science and practice</i>. Wiley. pp. 58, 350–351, 356, 360–361, 870–873, 1268, 1278–1289, 1296, 1303, 1311–1315, 1341.',
    'Engineering Equipment Users Association. (1963). <i>Agitator selection and design</i> (EEUA Handbook No. 9). Constable. pp. 46, 48, 52–53.',
    'Bloch, H. P., &amp; Geitner, F. K. (1990). <i>Machinery component maintenance and repair</i> (2nd ed.). Gulf. pp. 435–436, 439.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 10.3, pp. 259–261; Sec. 11.3–11.5, pp. 289–295.',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i> (1st ed., Booklet Ten). pp. 6, 8, 10–15, 17–18, 20–21, 23.',
    'ABB Consulting. (n.d.). <i>Cracking of a mixing vessel</i> [Training slides]. Slides 2–4, 8, 10.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(3)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3) and (f)(1), p. 494.',
  ],
};
