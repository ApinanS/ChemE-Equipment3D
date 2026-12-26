// Pressure swing adsorption (PSA) vessel — Equipment3D item 8 (C6)
// Sizes from Towler & Sinnott (2022) Ex 16.1 (methane removed from hydrogen on zeolite 5A, four beds; vessel 2.74 m × 11.0 m between tangent lines);
// internals after Fig. 16.5 (inert balls 0.1 L, adsorbent 0.8 L, inert balls 0.1 L, support grid). One vessel is drawn in detail; the other three and the
// switching-valve skid are simplified (author's arrangement).
import * as M from './model.js';
import { about, whatIf, proportions, CASES, DEF as ADEF } from './about.js';
import { mat, cylY, ringY, at, group, mergeGeometries } from '../../engine/geo.js';

const T = (th, en) => ({ th, en });
const nm = (o, name) => { o.name = name; return o; };
const same = s => T(s, s);
const TS = p => same('Towler & Sinnott (2022), ' + p);
const BP = p => same('BP (2002), ' + p);

// ---------- dimensions (m) ----------
const E = M.EX, R = E.DT / 2, RO = R + 0.03, HD = R / 2;          // ID 2.74 m (Ex 16.1); wall and 2:1 heads visual
const TL0 = 3.6, TL1 = TL0 + E.LT;                               // 11.0 m between tangent lines (Ex 16.1); elevation visual
const LB = 0.1 * E.LT, LA = 0.8 * E.LT, A0 = TL0 + LB, A1 = A0 + LA;   // Fig. 16.5: 0.1 L balls, 0.8 L adsorbent, 0.1 L balls
const BEDS = [[0, 0], [-4.6, -4.8], [0, -4.8], [4.6, -4.8]];     // vessel axes (x, z), author's arrangement
const HZ = { feed: -1.95, off: -2.30, prod: -2.65, purge: -3.00 }, HY = 1.1, RP = 0.11;   // valve skid headers (visual)
const YT = TL1 + HD + 0.75, YM = 2.75, YBOT = 2.35, YV = 1.75;
const XMH = 0.72, RMH = 0.30, YMH = TL1 + 1.05;                  // top manhole (visual)
const XD = 2.45, YD = 1.45;                                      // adsorbent discharge line (visual)
const SPEC = 0.52;
const DEF = { F: E.F, y: E.y, rec: E.rec, P1: E.P1, P2: E.P2, ta: E.ta, fL: E.fL, rho: E.rho, beds: E.beds, ld: E.ld };
const LIVE0 = M.live(DEF);

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  MAT = {
    shell: m(0x8fa9bf, 0.35, 0.5), shell2: m(0xaebccb, 0.3, 0.6), skirt: m(0x56606b, 0.35, 0.6), grid: m(0x6b7785, 0.6, 0.4), ball: m(0xf1ede4, 0.0, 0.6), ballBed: m(0xcfc8ba, 0.0, 0.95, { side: T3.DoubleSide }),
    pipe: m(0x9ca3af, 0.6, 0.45), valve: m(0x2f5d8a, 0.4, 0.5), blind: m(0xe0a100, 0.5, 0.45), cover: m(0x6d8aa3, 0.35, 0.5), dark: m(0x22262b, 0.1, 0.9), steel: m(0x7b8794, 0.4, 0.6),
    feed: m(0xd97706, 0.3, 0.5), off: m(0x92400e, 0.3, 0.5), prod: m(0x047857, 0.3, 0.5), purge: m(0x34d399, 0.3, 0.5), n2: m(0x4b5563, 0.2, 0.7), drum: m(0x1d4ed8, 0.3, 0.5), rail: m(0xeab308, 0.3, 0.5),
  };
  MAT.ballBed.userData.noHatch = MAT.ball.userData.noHatch = true;
  return MAT;
}

// ---------- geometry helpers (y up) ----------
function headY(T3, y0, dir, r, t, seg = 64) {
  const o = [], i = [], n = 16, d = HD + t;
  for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; o.push(new T3.Vector2(r * Math.cos(a) + 1e-4, y0 + dir * d * Math.sin(a))); i.push(new T3.Vector2((r - t) * Math.cos(a) + 1e-4, y0 + dir * (d - t) * Math.sin(a))); }
  const pts = [...o, ...i.reverse(), o[0]]; if (dir < 0) pts.reverse(); return new T3.LatheGeometry(pts, seg);
}
function pipeZ(T3, r, z0, z1, x, y, seg = 18) { const g = new T3.CylinderGeometry(r, r, Math.abs(z1 - z0), seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; }
function tube(T3, pts, r, seg = 18) {                              // straight pipe runs with ball corners, one geometry
  const gs = [], up = new T3.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = new T3.Vector3(...pts[i - 1]), b = new T3.Vector3(...pts[i]), d = b.clone().sub(a), g = new T3.CylinderGeometry(r, r, d.length(), seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g);
    if (i < pts.length - 1) { const s = new T3.SphereGeometry(r, seg, 10); s.translate(...pts[i]); gs.push(s); }
  }
  return mergeGeometries(gs);
}
// figure-8 blind on a pipe running along x or z at p; the open ring is in the line, the blank above it
function spectacle(T3, axis, p, rr, mt) {
  const disc = (r, t, y) => { const g = new T3.CylinderGeometry(r, r, t, 32); g.rotateZ(Math.PI / 2); g.translate(0, y, 0); return g; };
  const web = new T3.BoxGeometry(0.03, SPEC - 2 * rr - 0.08, 0.08); web.translate(0, SPEC / 2, 0);
  const body = mergeGeometries([disc(rr + 0.07, 0.03, 0), disc(rr + 0.07, 0.03, SPEC), web]), hole = disc(rr, 0.034, 0);
  [body, hole].forEach(g => { if (axis === 'z') g.rotateY(Math.PI / 2); g.translate(...p); });
  return [at(T3, body, mt), at(T3, hole, mats(T3).dark)];
}
// inert balls: textured body plus one sheet of balls just behind the cutaway plane and one on top (ball size enlarged for visibility)
function ballLayer(T3, y0, y1) {
  const M_ = mats(T3), d = 0.105, list = [], g = new T3.SphereGeometry(d / 2, 7, 5);
  for (let j = 0, y = y0 + d / 2; y < y1 - d / 3; j++, y += d * 0.88) for (let x = -R + d * (j % 2 ? 1 : 0.55); x < R - d / 2; x += d) list.push([x, y, -d * 0.5]);
  for (let j = 0, z = -R; z < R; j++, z += d * 0.88) for (let x = -R + (j % 2) * d / 2; x < R; x += d) if (Math.hypot(x, z) < R - d / 2) list.push([x, y1 - d / 2, z]);
  const im = new T3.InstancedMesh(g, M_.ball, list.length), o = new T3.Object3D();
  list.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  const body = new T3.CylinderGeometry(R - 0.01, R - 0.01, y1 - y0 - d / 2, 48); body.translate(0, (y0 + y1) / 2 - d / 4, 0);
  return group(T3, at(T3, body, M_.ballBed), im);
}

// ---------- live state: loading of the beds, valve positions, fill level ----------
const STEP = 300, TCYC = 4 * STEP, SPEED = 25;                     // each quarter of the cycle is drawn as 300 s; only the adsorption time is from Ex 16.1
const LIVE = { t: 200, paint: [], keys: [], bed: null, topBalls: null, botBalls: null, heap: null, drum: null, ventOut: null, hose: null, act: [], labels: [], perf: null, fault: null, fill: 'full', step: -1 };
const phaseOf = (k, t) => (Math.floor(t / STEP) - k + 8) % 4;       // 0 adsorption, 1 depressurise, 2 purge, 3 repressurise
const OPEN = [[1, 0, 1, 0], [0, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1]];   // [feed, off-gas, product, purge] valve open in each phase
const PHASE = [T('ดูดซับ', 'adsorption'), T('ลดความดัน', 'depressurising'), T('purge ด้วยผลิตภัณฑ์', 'purge with product'), T('เพิ่มความดัน', 'repressurising')];
const START = -4 * M.WIDTH;
function loadAt(k, t) {                                            // z (0 top, 1 bottom) → loading, for bed k at cycle time t
  const ph = phaseOf(k, t), u = (t % STEP) / STEP, { m1, m2, end } = LIVE0;
  if (ph === 0) return z => M.profile(z, START + u * (end - START), m1, m2);
  const s = ph === 1 ? 1 - 0.5 * u : ph === 2 ? 0.5 * (1 - u) : 0;  // illustrative: half released on depressurising, the rest in the purge
  return z => m2 + s * (M.profile(z, end, m1, m2) - m2);
}
const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
const tint = m => { const f = Math.min(1, Math.max(0, m / 1.75)); const c = f < 0.5 ? mix([247, 240, 224], [245, 158, 11], f * 2) : mix([245, 158, 11], [124, 45, 18], f * 2 - 1); return `rgb(${c})`; };
let noise = null;
function painter(T3, w, h) {
  if (typeof document === 'undefined') return { tex: null, draw() {} };
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), tex = new T3.CanvasTexture(c); tex.colorSpace = T3.SRGBColorSpace;
  if (!noise) { noise = document.createElement('canvas'); noise.width = 128; noise.height = 512; const n = noise.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { n.fillStyle = i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.20)'; n.fillRect(r() * 128, r() * 512, 1.6, 2.2); } }
  return { tex, draw(fn, cols = 1) { const rows = h / 2; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = fn((j + 0.5) / rows, (i + 0.5) / cols); g.fillRect(i * w / cols, j * 2, Math.ceil(w / cols), 2); } if (w > 20) g.drawImage(noise, 0, 0, w, h); tex.needsUpdate = true; } };
}
const FAULT = {
  breakthrough: () => { const p = z => M.profile(z, 1.0, LIVE0.m1, LIVE0.m2); return [(z) => tint(p(z)), 1]; },
  finger: () => [(z, x) => tint(M.profile(z, 0.42 + [[0.03, 0.30], [0.10, 0.58], [0.17, 0.20], [0.33, 0.35], [0.52, 0.58], [0.72, 0.30], [0.93, 0.45]].reduce((a, [c, d]) => a + d * Math.exp(-(((x - c) / 0.022) ** 2)), 0), LIVE0.m1, LIVE0.m2)), 64],
  poison: () => [z => z < 0.22 ? '#4b5563' : tint(M.profile(z, 0.92, LIVE0.m1, LIVE0.m2)), 1],
  offgas: () => { const m2 = M.loading(6 * LIVE0.yO); return [z => tint(M.profile(z, 0.95, LIVE0.m1, m2)), 1]; },
  water: () => [z => z < 0.18 ? '#3b82f6' : tint(M.profile(z, 0.75, LIVE0.m1, LIVE0.m2)), 1],
};

// ---------- parts ----------
const vesselPipes = (k) => {                                       // [top line, bottom line] of vessel k down to the four valves
  const [x, z] = BEDS[k], s = k ? 1 : -1, xt = x + s * 1.95, xb = x - s * 0.5, c = TL1 + HD;
  return { xt, xb, top: [[x, c, z], [x, YT, z], [xt, YT, z], [xt, YM, z], [xt, YM, k ? HZ.feed : HZ.off]], bot: [[x, TL0 - HD, z], [x, YBOT, z], [xb, YBOT, z], [xb, YBOT, k ? HZ.prod : HZ.purge]],
    drops: [[xt, YM, HZ.feed], [xt, YM, HZ.off], [xb, YBOT, HZ.prod], [xb, YBOT, HZ.purge]] };
};
const parts = [
  { id: 'shell', tag: '', name: T('ถังความดันและหัวถัง (Shell and heads)', 'Vessel shell and heads'), explode: [0, 0, 0],
    func: T('ถังความดันทรงกระบอกที่บรรจุตัวดูดซับ ตัวอย่างเลือกสัดส่วนความยาวต่อเส้นผ่านศูนย์กลาง 4:1 แล้วปัดขึ้นเป็นขนาดหัวถังมาตรฐาน ช่องว่างในหัวถังมักปล่อยว่าง', 'Cylindrical pressure vessel that holds the adsorbent. The example takes a 4:1 cylinder and rounds up to a standard head size. The head space is usually left empty.'),
    funcRef: TS('p. 594; Ex 16.1, p. 595'), dimRef: T('เส้นผ่านศูนย์กลาง 2.74 m และความยาว tangent 11.0 m ตาม Ex 16.1 หนังสือไม่ได้คำนวณความหนา ความหนา รูปหัวถัง และหัวต่อเป็นเชิงภาพ', 'Diameter 2.74 m and tangent length 11.0 m from Ex 16.1. The example does not calculate the wall; wall, head shape and nozzles are visual'),
    build(T3) { const M_ = mats(T3); return group(T3, nm(at(T3, ringY(T3, R, RO, TL0, TL1, 64), M_.shell), 'bore'), at(T3, headY(T3, TL1, 1, RO, 0.03), M_.shell), at(T3, headY(T3, TL0, -1, RO, 0.03), M_.shell),
      at(T3, ringY(T3, RMH, RMH + 0.025, TL1 + 0.56, YMH, 32), M_.shell, [XMH, 0, 0]), at(T3, ringY(T3, RMH, RMH + 0.10, YMH - 0.05, YMH, 32), M_.shell, [XMH, 0, 0])); } },
  { id: 'skirt', tag: '', name: T('Skirt รองรับถัง', 'Support skirt'), explode: [0, -0.6, 0],
    func: T('รับน้ำหนักถังและตัวดูดซับลงฐานราก (คำอธิบายของผู้จัดทำ) พื้นที่ใน skirt ต้องถือเป็นที่อับอากาศที่ต้องมีใบอนุญาต เคยมีผู้หมดสติเพราะไนโตรเจนรั่วจากถังลงมาใน skirt', 'Carries the vessel and the adsorbent down to the foundation (author’s description). The space inside it must be treated as a permit-required confined space: a technician was overcome when nitrogen leaked from a reactor into the skirt.'),
    funcRef: BP('p. 16'), dimRef: T('เชิงภาพ Ex 16.1 ไม่ได้กล่าวถึงฐานรองรับ', 'Visual; Ex 16.1 does not mention the support'),
    build(T3) { const M_ = mats(T3), a = Math.PI / 4, door = new T3.CylinderGeometry(0.33, 0.33, 0.05, 28); door.rotateX(Math.PI / 2); door.rotateY(a); door.translate(RO * Math.sin(a), 1.0, RO * Math.cos(a));
      return group(T3, at(T3, ringY(T3, RO - 0.03, RO, 0, TL0 - 0.02, 64), M_.skirt), at(T3, ringY(T3, RO - 0.03, RO + 0.16, 0, 0.05, 64), M_.skirt), at(T3, door, M_.dark)); } },
  { id: 'ballsTop', tag: '', name: T('ลูกบอลเซรามิกเฉื่อย ชั้นบน (Inert ceramic balls)', 'Inert ceramic balls, top layer'), explode: [-3.7, 0.9, 0],
    func: T('กระจายก๊าซให้ทั่วหน้าตัดก่อนเข้า bed และช่วยกันไม่ให้สารปนเปื้อนทะลุเป็นทางเฉพาะที่ (fingering) วัสดุเฉื่อยใช้ได้ถึง 20 % ของปริมาตรระหว่าง tangent line แบ่งบนล่างอย่างละ 0.1 L', 'Spreads the gas over the cross-section at the entry to the bed and helps prevent “fingering” of contaminant through it. Up to 20 % of the volume between tangent lines is inert material, 0.1 L at each end.'),
    funcRef: TS('p. 594, Fig. 16.5'), dimRef: T('สูง 1.10 m (0.1 L) ตาม Fig. 16.5 ขนาดลูกบอลวาดใหญ่กว่าจริงเพื่อให้มองเห็น', 'Depth 1.10 m (0.1 L) from Fig. 16.5; the balls are drawn oversize so they can be seen'),
    build(T3) { LIVE.topBalls = ballLayer(T3, A1, TL1); return group(T3, LIVE.topBalls); } },
  { id: 'adsorbent', tag: '', name: T('Bed ตัวดูดซับ zeolite 5A', 'Adsorbent bed, zeolite 5A'), explode: [-3.7, 0, 0],
    func: T('ดูดซับมีเทนไว้ที่ผิวแล้วปล่อยไฮโดรเจนผ่าน โดยตัวดูดซับด้านบนอิ่มก่อน แนวความเข้มข้นจึงเลื่อนลงไปตาม bed และต้องสลับถังก่อนแนวนี้ถึงปลาย bed เมื่อลดความดันมีเทนจะหลุดออก bed จึงใช้ซ้ำได้ ส่วนสีเข้มคือ loading สูง ตัวอย่างใช้ 39,200 kg ต่อถัง ถังที่วาดจุได้ราว 41,300 kg ที่ 795 kg/m³', 'Holds methane on its surface and lets the hydrogen pass. The top saturates first, so the concentration front moves down the bed; the vessel is switched before the front reaches the end. Lowering the pressure releases the methane, and the bed is used again. Darker colour means higher loading. The example needs 39,200 kg per bed; the vessel drawn holds about 41,300 kg at 795 kg/m³.'),
    funcRef: TS('pp. 590, 592; Ex 16.1, pp. 594–595'), dimRef: T('สูง 8.80 m (0.8 L) ตาม Fig. 16.5 ความหนาของแนวความเข้มข้นและการคายระหว่างฟื้นฟูเป็นเชิงภาพ', 'Depth 8.80 m (0.8 L) from Fig. 16.5; the width of the front and the release during regeneration are illustrative'),
    material: T('zeolite 5A ความหนาแน่นรวม 795 kg/m³ (ข้อมูลของ Yang et al., 1997 ตามที่อ้างใน Ex 16.1)', 'Zeolite 5A, bulk density 795 kg/m³ (data of Yang et al., 1997, as given in Ex 16.1)'), materialRef: TS('Ex 16.1, pp. 594–595'),
    build(T3) { const p = painter(T3, 128, 512); LIVE.paint[0] = p; const m = new T3.MeshStandardMaterial({ color: 0xffffff, map: p.tex, roughness: 0.95, metalness: 0, side: T3.DoubleSide }); m.userData.noHatch = true;
      const side = new T3.CylinderGeometry(R - 0.008, R - 0.008, LA, 64, 1, true); side.translate(0, LA / 2, 0);
      const face = new T3.PlaneGeometry(2 * R - 0.02, LA); face.translate(0, LA / 2, -0.01);
      const cap = new T3.CircleGeometry(R - 0.008, 48); cap.rotateX(-Math.PI / 2); cap.translate(0, LA, 0);
      LIVE.bed = group(T3, nm(at(T3, side, m), 'bed'), at(T3, face, m), at(T3, cap, mats(T3).ballBed)); LIVE.bed.position.y = A0;
      LIVE.heap = at(T3, new T3.LatheGeometry([new T3.Vector2(1e-3, A0 + 0.12), new T3.Vector2(R - 0.02, A0 + 0.72), new T3.Vector2(R - 0.02, A0 + 0.01), new T3.Vector2(1e-3, A0 + 0.01)], 48), mats(T3).ballBed); LIVE.heap.visible = false;
      return group(T3, LIVE.bed, LIVE.heap); } },
  { id: 'ballsBot', tag: '', name: T('ลูกบอลเซรามิกเฉื่อย ชั้นล่าง', 'Inert ceramic balls, bottom layer'), explode: [-3.7, -0.9, 0],
    func: T('วางบนตะแกรงรองรับ ทำให้ก๊าซไหลออกจาก bed สม่ำเสมอ และคั่นเม็ดตัวดูดซับออกจากตะแกรง (ข้อหลังเป็นคำอธิบายของผู้จัดทำ)', 'Lies on the support grid and keeps the flow uniform at the exit of the bed; it also separates the adsorbent from the grid (the last point is the author’s).'),
    funcRef: TS('p. 594, Fig. 16.5'), dimRef: T('สูง 1.10 m (0.1 L) ตาม Fig. 16.5 ขนาดลูกบอลวาดใหญ่กว่าจริง', 'Depth 1.10 m (0.1 L) from Fig. 16.5; balls drawn oversize'),
    build(T3) { LIVE.botBalls = ballLayer(T3, TL0 + 0.01, A0); return group(T3, LIVE.botBalls); } },
  { id: 'grid', tag: '', name: T('ตะแกรงรองรับ (Support grid)', 'Support grid'), explode: [-3.7, -1.9, 0],
    func: T('รับน้ำหนักลูกบอลและตัวดูดซับทั้งหมดที่ปลายล่างของถัง และให้ก๊าซผ่านได้ (หน้าที่ผ่านก๊าซเป็นคำอธิบายของผู้จัดทำ)', 'Carries all the balls and adsorbent at the lower end of the vessel and lets the gas through (the gas passage is the author’s description).'),
    funcRef: TS('p. 594, Fig. 16.5'), dimRef: T('ตำแหน่งตาม Fig. 16.5 จำนวนและขนาดคานเป็นเชิงภาพ', 'Position from Fig. 16.5; number and size of bars visual'),
    build(T3) { const gs = []; for (let x = -R + 0.1; x < R - 0.05; x += 0.13) { const l = 2 * Math.sqrt(Math.max(0, (R - 0.02) ** 2 - x * x)); if (l > 0.15) gs.push(new T3.BoxGeometry(0.025, 0.14, l).translate(x, TL0 - 0.09, 0)); }
      for (let z = -1.2; z <= 1.21; z += 0.4) { const l = 2 * Math.sqrt((R - 0.02) ** 2 - z * z); gs.push(new T3.BoxGeometry(l, 0.05, 0.02).translate(0, TL0 - 0.04, z)); }
      return group(T3, at(T3, mergeGeometries(gs), mats(T3).grid), at(T3, ringY(T3, R - 0.07, R - 0.002, TL0 - 0.17, TL0 - 0.01, 64), mats(T3).grid)); } },
  { id: 'mhCover', tag: '', name: T('ฝา manhole ด้านบน', 'Top manhole cover'), explode: [0.3, 0.9, 0],
    func: T('ปิดช่องที่ใช้เติมลูกบอลและตัวดูดซับ (การใช้งานตามการจัดของผู้จัดทำ) เมื่อเปิดขณะถังมีไนโตรเจน บรรยากาศรอบช่องขาดออกซิเจนได้ เพียงชะโงกมองก็หมดสติได้', 'Closes the opening used to load the balls and adsorbent (use as arranged by the author). When it is open with nitrogen in the vessel, the air around the opening can lack oxygen; a person can be overcome just by looking in.'),
    funcRef: BP('pp. 8–9, 11–12'), dimRef: T('ช่อง 0.60 m เชิงภาพ Ex 16.1 ไม่ได้กล่าวถึง manhole', '0.60 m opening, visual; Ex 16.1 does not mention a manhole'),
    build(T3) { return at(T3, cylY(T3, RMH + 0.10, YMH + 0.005, YMH + 0.065, 40), mats(T3).cover, [XMH, 0, 0]); } },
  { id: 'dump', tag: '', name: T('ท่อถ่ายตัวดูดซับและวาล์ว (Discharge line)', 'Adsorbent discharge line and valve'), noCut: true, explode: [0.9, -0.2, 0],
    func: T('ให้ตัวดูดซับไหลออกจากด้านล่างลงถังรับโดยไม่ต้องมีคนเข้าไปข้างใน ปลายท่อมีฝาปิดระหว่างเดินเครื่อง (ฝาปิดเป็นการจัดของผู้จัดทำ)', 'Lets the adsorbent run out from the bottom into a container, with nobody inside the vessel. Its end is blanked in service (the blank is the author’s arrangement).'),
    funcRef: BP('pp. 37, 45'), dimRef: T('เชิงภาพ Fig. 16.5 ไม่ได้แสดงท่อนี้ ช่องออกอยู่เหนือชั้นลูกบอลล่าง ลูกบอลจึงค้างอยู่ในถังเมื่อถ่ายตัวดูดซับ', 'Visual; not shown in Fig. 16.5. The opening is just above the bottom ball layer, so the balls stay behind when the adsorbent is discharged'),
    build(T3) { const M_ = mats(T3), y = A0 + 0.32; const v = new T3.BoxGeometry(0.34, 0.34, 0.34); v.translate(XD, TL0 - 0.98, 0);
      return group(T3, at(T3, tube(T3, [[R - 0.02, y, 0], [XD, y - (XD - R), 0], [XD, YD, 0]], 0.13), M_.pipe), at(T3, v, M_.valve), at(T3, new T3.BoxGeometry(0.06, 0.06, 0.6), M_.blind, [XD, TL0 - 0.98, 0.36]), at(T3, cylY(T3, 0.21, YD - 0.0, YD + 0.05, 28), M_.pipe, [XD, 0, 0])); } },
  { id: 'dumpCover', tag: '', name: T('ฝาปิดปลายท่อถ่าย', 'Discharge-line blank'), noCut: true, explode: [0.9, -0.45, 0],
    func: T('หน้าแปลนทึบที่ปิดปลายท่อถ่ายไว้ระหว่างเดินเครื่อง ถอดเฉพาะตอนถ่ายตัวดูดซับ (คำอธิบายของผู้จัดทำ)', 'Blank flange that closes the discharge line in service; removed only to discharge the adsorbent (author’s description).'),
    funcRef: T('ผู้จัดทำ', 'Author'), dimRef: T('เชิงภาพ', 'Visual'),
    build(T3) { return at(T3, cylY(T3, 0.21, YD - 0.06, YD - 0.005, 28), mats(T3).cover, [XD, 0, 0]); } },
  { id: 'drum', tag: '', name: T('ถังรับตัวดูดซับและท่อดูดฝุ่น', 'Receiving drum and dust extraction'), noCut: true, explode: [1.4, 0, 0],
    func: T('รับตัวดูดซับใช้แล้วใต้ไนโตรเจน พร้อมระบบดูดฝุ่น ผู้ทำงานสวมหน้ากากต่อสายอากาศและพกเครื่องวัดออกซิเจน ตัวดูดซับใช้แล้วอาจปล่อยสารที่ดูดไว้ออกมาในภาชนะ คนงานสามคนเคยเสียชีวิตจาก H2S ในกระบะรถที่บรรจุ molecular sieve ใช้แล้ว', 'Receives the spent adsorbent under a nitrogen blanket, with dust extraction. The operator wears an air-line respirator and an oxygen monitor. Spent adsorbent can release what it holds: three workers died of H2S in a truck of spent molecular sieve.'),
    funcRef: BP('pp. 31, 37'), dimRef: T('เชิงภาพ BP แสดงภาพนี้สำหรับ catalyst ใช้ที่นี่โดยอนุโลม', 'Visual; BP shows this for catalyst, applied here by analogy'),
    build(T3) { const M_ = mats(T3); LIVE.drum = group(T3, at(T3, cylY(T3, 0.32, 0.02, 0.92, 32), M_.drum, [XD, 0, 0]), at(T3, mergeGeometries([0.02, 0.32, 0.62, 0.9].map(y => ringY(T3, 0.31, 0.34, y, y + 0.03, 32))), M_.drum, [XD, 0, 0]),
      at(T3, tube(T3, [[XD + 0.25, 1.02, 0], [XD + 0.75, 1.35, 0], [XD + 1.35, 1.35, 0]], 0.06, 12), M_.n2)); return group(T3, LIVE.drum); } },
  { id: 'vent', tag: '', name: T('ช่องระบายของถังและวาล์วนิรภัย', 'Vessel vent with relief valve'), noCut: true, explode: [0, 0.8, 0],
    func: T('ทางออกของก๊าซเมื่อท่อบนและท่อล่างถูกปิดแล้ว อยู่ฝั่งถังของ blind จึงใช้ได้ทั้งก่อนและหลังใส่ blind ปลายท่อต่อไปยังระบบกำจัดที่ปลอดภัย ก่อนให้คนเข้าถังต้องปิดวาล์วและถอดท่อช่วงปลายออก เพราะเคยมีก๊าซพิษย้อนกลับผ่านวาล์วระบายที่รั่วจนมีผู้เสียชีวิต ถ้าป้อนไนโตรเจนโดยไม่มีทางออก ความดันจะสะสม เคยมีผู้เสียชีวิตเมื่อไนโตรเจนที่ค้างอยู่ใต้ชั้น catalyst พุ่งออกมา BP แสดงชุดลดความดันไนโตรเจนที่มีอุปกรณ์ระบายความดันเกิน (การวางตำแหน่งเป็นของผู้จัดทำ)', 'The way out for gas once the top and bottom lines are closed. It is on the vessel side of the blinds, so it can be used before and after they are fitted; its outlet leads to a safe disposal system. Before anyone enters the vessel, close the valve and take the outlet spool off: toxic gas once came back through a leaking vent valve and killed an operator. Nitrogen fed to a vessel with no outlet builds up pressure: a worker was killed when nitrogen trapped under a crust of catalyst burst out. BP shows a nitrogen pressure-regulating set with a relief device (position here is the author’s arrangement).'),
    funcRef: same('BP (2002), pp. 20–21; Kister (1990), pp. 259, 290–291'), dimRef: T('เชิงภาพ Ex 16.1 และ Fig. 16.5 ไม่ได้แสดงช่องระบายนี้ ท่อที่ไปยังระบบกำจัดวาดไว้เพียงช่วงต้น', 'Visual; not shown in Ex 16.1 or Fig. 16.5. The line to the disposal system is drawn cut short'),
    build(T3) { const M_ = mats(T3), y = TL1 + HD + 0.38, z = -0.62, yt = YT + 1.0, e = -3.3;
      // outlet spool: over the railing and away from the platform; the relief outlet joins it. Taken off while people are inside (steps 8–11).
      LIVE.ventOut = group(T3, at(T3, mergeGeometries([tube(T3, [[0, y + 0.70, z], [0, yt, z], [-2.3, yt, e], [-2.3, yt - 0.7, e]], 0.05, 16), tube(T3, [[0.34, y + 0.72, z], [0.34, yt - 0.22, z], [0.04, yt - 0.22, z]], 0.035, 12)]), M_.pipe), at(T3, cylY(T3, 0.10, y + 0.70, y + 0.74, 16), M_.steel, [0, 0, z]));
      return group(T3, at(T3, mergeGeometries([tube(T3, [[0, y, 0], [0, y, z], [0, y + 0.66, z]], 0.05, 12), tube(T3, [[0, y + 0.22, z], [0.34, y + 0.22, z], [0.34, y + 0.42, z]], 0.035, 12)]), M_.pipe), at(T3, cylY(T3, 0.10, y + 0.66, y + 0.70, 16), M_.steel, [0, 0, z]),
        at(T3, new T3.BoxGeometry(0.17, 0.17, 0.17), M_.valve, [0, y + 0.50, z]), at(T3, new T3.BoxGeometry(0.03, 0.03, 0.30), M_.blind, [0, y + 0.50, z + 0.18]), at(T3, cylY(T3, 0.075, y + 0.40, y + 0.72, 16), M_.rail, [0.34, 0, z]), LIVE.ventOut); } },
  { id: 'n2', tag: '', name: T('จุดต่อไนโตรเจน', 'Nitrogen connection'), noCut: true, explode: [0.6, 0, 0.6],
    func: T('ใช้ไล่ก๊าซไวไฟออกก่อนซ่อม และไล่อากาศออกก่อนเดินเครื่อง ไนโตรเจนไม่มีกลิ่นและทำให้ขาดอากาศหายใจได้ ต่อสายเฉพาะตอนใช้ และต้องปลดออกก่อนให้คนเข้าในถัง ความดันที่ป้อนควรต่ำกว่า 50 mbar (0.7 psig) หรือมีขั้นตอนตรวจที่เข้มงวด', 'Used to sweep out flammable gas before maintenance and air before start-up. Nitrogen has no smell and can asphyxiate. The hose is connected only when needed and must be disconnected before anyone enters. Keep the injection pressure below 0.7 psig (50 mbar), or enforce strict formal checks.'),
    funcRef: same('BP (2002), pp. 4, 6, 21; Kister (1990), p. 259'), dimRef: T('เชิงภาพ สายไนโตรเจนแสดงเฉพาะในขั้นงานที่ใช้', 'Visual; the hose is drawn only in the steps that use it'),
    build(T3) { const M_ = mats(T3), a = 0.75, dx = Math.cos(a), dz = Math.sin(a), y = TL0 + 0.25, p = r => [r * dx, y, r * dz];
      const v = new T3.BoxGeometry(0.16, 0.16, 0.16); v.rotateY(-a); v.translate(...p(R + 0.36));
      LIVE.hose = at(T3, tube(T3, [p(R + 0.5), [2.35 * dx, y - 0.35, 2.35 * dz], [2.5 * dx, 1.4, 2.5 * dz], [2.5 * dx, 1.05, 2.5 * dz]], 0.035, 10), M_.n2); LIVE.hose.visible = false;
      return group(T3, at(T3, tube(T3, [p(R), p(R + 0.5)], 0.045, 14), M_.pipe), at(T3, v, M_.valve), at(T3, cylY(T3, 0.06, 0, 1.05, 14), M_.steel, [2.5 * dx, 0, 2.5 * dz]), LIVE.hose); } },
  { id: 'platform', tag: '', name: T('ชานทำงานด้านบน', 'Top platform'), explode: [0, 1.6, 0],
    func: T('ที่ยืนทำงานที่ manhole ด้านบน พื้นที่นี้ต้องกั้นเขตเมื่อถังมีไนโตรเจนและช่องเปิดอยู่ วัดออกซิเจนนอกถัง และตั้งสัญญาณเตือนที่ 19.5 %', 'Working place at the top manhole. It is cordoned off when the vessel is under nitrogen with the manhole open; the oxygen outside is monitored, with an alarm at 19.5 %.'),
    funcRef: BP('pp. 12, 25'), dimRef: T('เชิงภาพ', 'Visual'),
    build(T3) { const M_ = mats(T3), y = TL1 + 0.12, rr = [], tor = (r, h) => { const g = new T3.TorusGeometry(r, 0.022, 6, 64); g.rotateX(Math.PI / 2); g.translate(0, h, 0); return g; };
      rr.push(tor(2.55, y + 1.1), tor(2.55, y + 0.58)); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; rr.push(new T3.CylinderGeometry(0.022, 0.022, 1.1, 6).translate(2.55 * Math.cos(a), y + 0.55, 2.55 * Math.sin(a))); }
      return group(T3, at(T3, ringY(T3, RO + 0.02, 2.6, y - 0.05, y, 64), M_.steel), at(T3, mergeGeometries(rr), M_.rail)); } },
  { id: 'piping', tag: '', name: T('ท่อบนและท่อล่างของถัง A', 'Top and bottom lines of vessel A'), noCut: true, explode: [0, 0, 0],
    func: T('ท่อบนรับสายป้อนตอนดูดซับและส่ง off-gas ออกตอนฟื้นฟู ท่อล่างส่งไฮโดรเจนผลิตภัณฑ์ออกตอนดูดซับ และรับผลิตภัณฑ์บางส่วนกลับเข้ามา purge ก๊าซไหลลงผ่าน bed ตามตำรา ส่วนทิศไหลขึ้นตอนฟื้นฟูเป็นการจัดของผู้จัดทำ', 'The top line brings feed in during adsorption and takes off-gas out during regeneration. The bottom line takes the hydrogen product out and brings a slip stream of product back for the purge. The gas flows down through the bed, as in the book; upward flow in regeneration is the author’s arrangement.'),
    funcRef: TS('pp. 590, 593'), dimRef: T('เส้นทางและขนาดท่อเป็นเชิงภาพ', 'Route and pipe size visual'),
    build(T3) { const v = vesselPipes(0); return at(T3, mergeGeometries([tube(T3, v.top, RP), tube(T3, v.bot, RP)]), mats(T3).pipe); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [0, 0, 0],
    func: T('แผ่นรูปเลข 8 ที่ท่อบนและท่อล่างใกล้ถัง ด้านทึบปิดท่อสนิทก่อนเปิดถัง เพราะวาล์วอย่างเดียวรั่วหรือถูกเปิดโดยไม่ตั้งใจได้', 'Figure-8 plates in the top and bottom lines close to the vessel. The blank side closes the line before the vessel is opened, because valves alone may leak or be opened by mistake.'),
    funcRef: same('Kister (1990), pp. 259, 291–293; 29 CFR 1910.146(b), p. 467'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุน', 'Visual; drawn sliding down instead of swinging'),
    build(T3) { const b = mats(T3).blind; return group(T3, spectacle(T3, 'x', [-0.95, YT, 0], RP, b), spectacle(T3, 'z', [0.5, YBOT, -1.62], RP, b)); } },
  { id: 'valves', tag: '', name: T('ชุดวาล์วสลับ (Switching valves)', 'Switching valves'), noCut: true, explode: [0, 0, 0],
    func: T('เปิดและปิดเป็นลำดับเพื่อให้มีถังหนึ่งดูดซับอยู่เสมอขณะถังอื่นฟื้นฟู ถังละสี่ตัว: ป้อน off-gas ผลิตภัณฑ์ และ purge ปลายสีเขียวคือเปิด สีเข้มคือปิด ลำดับที่ออกแบบดีช่วยลดการเสียก๊าซผลิตภัณฑ์ระหว่างลดและเพิ่มความดัน', 'Open and close in sequence so that one vessel is always adsorbing while the others regenerate. Four per vessel here: feed, off-gas, product and purge. A green cap is open, a dark cap is closed. A good sequence also saves product gas during depressurising and repressurising.'),
    funcRef: TS('pp. 592–594'), dimRef: T('สี่วาล์วต่อถังเป็นแบบย่อของผู้จัดทำ ขนาดและตำแหน่งเป็นเชิงภาพ', 'Four valves per vessel is the author’s simplification; size and position visual'),
    build(T3) { const M_ = mats(T3), pipes = [], bodies = [], caps = [];
      BEDS.forEach((_, k) => vesselPipes(k).drops.forEach(([x, y, z], j) => { pipes.push(tube(T3, [[x, y, z], [x, HY, z]], RP * 0.85, 14)); bodies.push(new T3.BoxGeometry(0.26, 0.26, 0.24).translate(x, YV, z), new T3.CylinderGeometry(0.03, 0.03, 0.26, 8).rotateZ(Math.PI / 2).translate(x + 0.24, YV, z));
        const m = mat(T3, 0x1f2937, 0.2, 0.6); LIVE.act.push({ k, j, m }); caps.push(at(T3, new T3.CylinderGeometry(0.15, 0.15, 0.12, 20).rotateZ(Math.PI / 2), m, [x + 0.42, YV, z])); }));
      return group(T3, at(T3, mergeGeometries(pipes), M_.pipe), at(T3, mergeGeometries(bodies), M_.valve), caps); } },
  { id: 'headers', tag: '', name: T('ท่อร่วม (Headers)', 'Headers'), noCut: true, explode: [0, -0.5, 0],
    func: T('ท่อร่วมสี่เส้นของชุดถัง: สายป้อน (ส้ม) 1000 kmol/h ที่ 25 atm, off-gas (น้ำตาล) 460 kmol/h ที่ 2 atm, ไฮโดรเจนผลิตภัณฑ์ (เขียวเข้ม) 540 kmol/h และผลิตภัณฑ์ที่แบ่งมา purge และเพิ่มความดัน (เขียวอ่อน) การใช้ท่อเดียวทั้ง purge และเพิ่มความดันเป็นการจัดของผู้จัดทำ', 'Four headers shared by the vessels: feed (orange) 1000 kmol/h at 25 atm, off-gas (brown) 460 kmol/h at 2 atm, hydrogen product (dark green) 540 kmol/h, and product used for purging and repressurising (light green). One header for both duties is the author’s arrangement.'),
    funcRef: TS('p. 593; Ex 16.1, p. 595'), dimRef: T('อัตราไหลและความดันตาม Ex 16.1 ตำแหน่งและขนาดเป็นเชิงภาพ', 'Flows and pressures from Ex 16.1; position and size visual'),
    build(T3) { const M_ = mats(T3); return group(T3, Object.entries(HZ).map(([k, z]) => at(T3, tube(T3, [[-5.4, HY, z], [7.4, HY, z]], 0.13, 20), M_[k])),
      at(T3, mergeGeometries([-4.6, 1.2, 5.6].flatMap(x => [new T3.BoxGeometry(0.12, 0.12, 1.4).translate(x, HY - 0.20, -2.475), new T3.BoxGeometry(0.12, HY - 0.26, 0.12).translate(x, (HY - 0.26) / 2, -1.9), new T3.BoxGeometry(0.12, HY - 0.26, 0.12).translate(x, (HY - 0.26) / 2, -3.05)])), M_.steel)); } },
  { id: 'beds', tag: '', name: T('ถัง B, C และ D (แบบย่อ)', 'Vessels B, C and D (simplified)'), noCut: true, explode: [0, 0, -1.2],
    func: T('ถังเหมือนถัง A อีกสามถัง โดยแต่ละถังอยู่คนละช่วงของวงจร เพื่อให้การผลิตต่อเนื่อง ส่วนแถบด้านหน้าแสดง loading ของ bed ข้างใน โรงงาน PSA ทั่วไปใช้ 4 ถึง 12 ถัง แต่ตัวอย่างนี้ใช้สี่ถัง ตัวดูดซับรวม 156.8 t', 'Three more vessels like vessel A, each at a different stage of the cycle so that production is continuous. The strip on the front shows the loading of the bed inside. Typical PSA flowsheets use 4 to 12 vessels; this example uses four, with 156.8 t of adsorbent in total.'),
    funcRef: TS('p. 593; Ex 16.1, p. 595'), dimRef: T('ขนาดเท่าถัง A ตำแหน่งและแถบแสดง loading เป็นการจัดของผู้จัดทำ', 'Same size as vessel A; position and the loading strip are the author’s arrangement'),
    build(T3) { const M_ = mats(T3), body = [], sk = [], pp = [], strips = [], frame = [];
      BEDS.slice(1).forEach(([x, z], i) => { const t = g => g.translate(x, 0, z);
        body.push(t(ringY(T3, R, RO, TL0, TL1, 40)), t(headY(T3, TL1, 1, RO, 0.03, 40)), t(headY(T3, TL0, -1, RO, 0.03, 40))); sk.push(t(ringY(T3, RO - 0.03, RO, 0, TL0 - 0.02, 40)));
        const v = vesselPipes(i + 1); pp.push(tube(T3, v.top, RP, 14), tube(T3, v.bot, RP, 14));
        const p = painter(T3, 16, 256); LIVE.paint[i + 1] = p; frame.push(new T3.BoxGeometry(0.62, LA + 0.12, 0.04).translate(x, (A0 + A1) / 2, z + RO + 0.01));
        strips.push(at(T3, new T3.PlaneGeometry(0.5, LA), new T3.MeshBasicMaterial({ map: p.tex }), [x, (A0 + A1) / 2, z + RO + 0.036])); });
      return group(T3, at(T3, mergeGeometries(body), M_.shell2), at(T3, mergeGeometries(sk), M_.skirt), at(T3, mergeGeometries(pp), M_.pipe), at(T3, mergeGeometries(frame), M_.dark), strips); } },
];

// ---------- flow paths of vessel A, one set per phase ----------
const CH4 = 0xb45309, H2 = 0x059669;
const smooth = pts => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(d / 0.6)); for (let j = 1; j <= n; j++) out.push(a.map((v, q) => v + (b[q] - v) * j / n)); } return out; };
const V0 = vesselPipes(0), XS = [-0.85, 0, 0.85];
const topIn = (z, x) => [[-4.5, HY, z], [V0.xt, HY, z], [V0.xt, YM, z], [V0.xt, YM, 0], [V0.xt, YT, 0], [0, YT, 0], [0, TL1 + HD - 0.05, 0], [x, TL1 - 0.1, -0.06]];
const botOut = (z, x) => [[x, TL0 + 0.1, -0.06], [0, TL0 - HD + 0.05, 0], [0, YBOT, 0], [V0.xb, YBOT, 0], [V0.xb, YBOT, z], [V0.xb, HY, z], [6.8, HY, z]];
const PATHS = [
  ...XS.map(x => ({ ph: 0, ch4: true, color: CH4, n: 44, pts: smooth([...topIn(HZ.feed, x), [x, A0, -0.06]]) })),
  ...XS.map(x => ({ ph: 0, color: H2, n: 60, pts: smooth([...topIn(HZ.feed, x), ...botOut(HZ.prod, x)]) })),
  ...XS.map(x => ({ ph: 1, color: CH4, n: 44, pts: smooth([[x, A0 + 0.5, -0.06], ...topIn(HZ.off, x).reverse()]) })),
  ...XS.map(x => ({ ph: 2, color: H2, n: 60, pts: smooth([...botOut(HZ.purge, x).reverse(), ...topIn(HZ.off, x).reverse()]) })),
  ...XS.map(x => ({ ph: 2, color: CH4, n: 30, pts: smooth([[x, A0 + 0.5, -0.06], ...topIn(HZ.off, x).reverse()]) })),
  ...XS.map(x => ({ ph: 3, color: H2, n: 40, pts: smooth([...botOut(HZ.purge, x).reverse(), [x, TL1 - 0.1, -0.06]]) })),
];

// ---------- field work: changing spent adsorbent ----------
const fieldSteps = [
  { highlight: ['valves', 'adsorbent'], title: T('1. หยุดหน่วยและให้ถัง A ออกจากวงจร', '1. Stop the unit and take vessel A out of the cycle'),
    text: T('หยุดหน่วยตามขั้นตอนของโรงงานอย่างเป็นระเบียบ ผู้ทำงานต้องรู้ชนิดและขนาดของพลังงานและอันตราย ที่นี่คือไฮโดรเจนและมีเทนความดัน 25 atm โมเดลนี้สมมติว่าหยุดทั้งหน่วย (การจัดของผู้จัดทำ)', 'Stop the unit in an orderly way by the site procedure. The people doing the work must know the type and size of the energy and its hazards: here hydrogen and methane at 25 atm. This model assumes that the whole unit is stopped (author’s arrangement).'),
    ref: same('29 CFR 1910.147(d)(1)–(2), p. 493; Towler & Sinnott (2022), Ex 16.1, p. 595') },
  { loto: true, highlight: ['valves', 'piping'], title: T('2. ลดความดัน ล็อกวาล์ว และยืนยันว่าเป็นศูนย์', '2. Depressurise, lock the valves and verify zero'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก ระบายความดันถังไปยังระบบ off-gas แล้วปิด ล็อก และติดป้ายวาล์วทั้งสี่ตัวของถัง A วาล์วเหล่านี้ทำงานตามลำดับอัตโนมัติ จึงต้องล็อกไฟฟ้าและอากาศที่ขับวาล์วด้วย (ผู้จัดทำเพิ่ม) ระบายความดันที่เหลือ 2 atm ผ่านช่องระบายของถังไปยังที่ปลอดภัย ลดความดันใน header ทุกเส้นด้วย (ผู้จัดทำเพิ่ม) และยืนยันว่าความดันเป็นศูนย์ทั้งในถังและในท่อระหว่างวาล์วกับถังก่อนเริ่มงาน ถ้าความดันกลับขึ้นได้อีก ให้ตรวจซ้ำต่อไปจนงานเสร็จ มีเทนที่ยังคายออกจากตัวดูดซับทำให้ความดันขึ้นได้ (ผู้จัดทำอนุมาน)', 'Tell the affected people before any lock goes on. Vent the vessel to the off-gas system, then close, lock and tag its four valves. They are driven by an automatic sequence, so lock out their power and actuating air as well (added by the author). Release the remaining 2 atm through the vessel vent to a safe place. Depressurise the headers as well (added by the author), and verify zero pressure in the vessel and in the pipes between valves and vessel before work starts. If pressure can build up again, keep verifying until the job is done; methane still leaving the adsorbent can raise it (author’s inference).'),
    ref: same('29 CFR 1910.147(c)(9), p. 493; (d)(3)–(6), pp. 493–494') },
  { loto: true, highlight: ['n2', 'vent', 'adsorbent'], title: T('3. ไล่ก๊าซไวไฟด้วยไนโตรเจน', '3. Purge the flammable gas with nitrogen'),
    text: T('เปิดช่องระบายของถังก่อน แล้วจึงต่อสายไนโตรเจนที่ด้านล่าง ให้ไฮโดรเจนกับมีเทนออกทางช่องระบายไปยังระบบกำจัดที่ปลอดภัย (การจัดทางเข้าออกเป็นของผู้จัดทำ) ไล่ต่อจนผลวิเคราะห์ที่ vent และ drain ทุกจุดไม่เกินค่าที่กำหนด รวมท่อช่วงที่ถูกตัดแยกด้วย ห้ามเชื่อเครื่องวัดก๊าซไวไฟแบบ catalytic ในไนโตรเจน เพราะต้องมีออกซิเจนจึงจะอ่านถูก ใช้เครื่องวัดแบบ infrared หรือแบบที่ใช้ในก๊าซเฉื่อยได้ ตัวดูดซับยังคายมีเทนได้ จึงควรพักแล้ววัดซ้ำ (ผู้จัดทำอนุมาน)', 'Open the vessel vent first, then connect the nitrogen hose at the bottom. The hydrogen and methane leave through the vent to a safe disposal system (inlet and outlet arranged by the author). Purge until the analyses at every vent and drain do not exceed the set value, including the blocked-in pipes. Do not trust a catalytic flammable-gas detector in nitrogen: it needs oxygen to read correctly. Use an infrared or other instrument suited to inert gas. The adsorbent can go on releasing methane, so wait and measure again (author’s inference).'),
    ref: same('BP (2002), pp. 6, 23; Kister (1990), pp. 289–291') },
  { loto: true, moves: [{ parts: ['blinds'], by: [0, -SPEC, 0] }], highlight: ['blinds', 'vent'], title: T('4. ใส่ blind ที่ท่อบนและท่อล่าง', '4. Blind the top and bottom lines'),
    text: T('ปิดไนโตรเจนและระบายความดันให้เป็นศูนย์ก่อน งานคลายหน้าแปลนต้องมีใบอนุญาตเป็นลายลักษณ์อักษร แล้วหมุน blind ที่ท่อบนและท่อล่างให้ด้านทึบปิดท่อ ใกล้ถังที่สุดและอยู่ฝั่งถังของวาล์ว ลงรายการและติดป้ายทุกแผ่น ระวังอย่างยิ่งตอนคลายหน้าแปลน ไนโตรเจนที่พุ่งออกทำให้หมดสติได้ ต้องสวมเครื่องช่วยหายใจ เมื่อใส่ blind แล้ว ทางออกเดียวของถังคือช่องระบาย ต้องเปิดค้างไว้และกั้นเขตรอบปลายท่อ และป้อนไนโตรเจนผ่านชุดลดความดันที่มีอุปกรณ์ระบาย ตั้งไว้ต่ำกว่า 50 mbar (0.7 psig)', 'Shut the nitrogen and vent to zero pressure first. Cracking flanges needs a written permit. Turn the blinds in the top and bottom lines to the blank side, as close to the vessel as possible and on its side of the valves. List and tag each one. Take extreme care when cracking flanges: escaping nitrogen can overcome a person, so breathing apparatus is worn. With the blinds in, the vent is the only way out of the vessel. Keep it open, cordon off its outlet, and feed nitrogen only through a regulator with a relief device, set below 50 mbar (0.7 psig).'),
    ref: same('Kister (1990), pp. 259, 291–294; BP (2002), pp. 17–18, 20–21') },
  { loto: true, moves: [{ parts: ['mhCover'], by: [1.0, 0.0, 0.55] }], highlight: ['mhCover', 'platform'], title: T('5. เปิด manhole และกั้นเขต', '5. Open the manhole and cordon off the area'),
    text: T('ตรวจว่าไม่มีความดันค้างก่อนเปิด ทั้งที่ช่องระบายด้านบนและที่จุดต่อไนโตรเจนด้านล่าง เพราะเบดที่จับตัวเป็นแผ่นอาจกักความดันไว้ข้างใต้ (จุดตรวจล่างเป็นของผู้จัดทำ) เมื่อเปิดแล้วจึงให้ไนโตรเจนไหลเบา ๆ ผ่านถังต่อเนื่อง กั้นเขตรอบช่องเปิด ติดป้ายเตือนขาดออกซิเจน และวัดออกซิเจนนอกถังพร้อมสัญญาณเตือนที่ 19.5 % ห้ามชะโงกหน้าเข้าช่อง และห้ามอยู่ใกล้ช่องโดยไม่มีเครื่องช่วยหายใจ อุปกรณ์ขวางช่องแบบล็อกได้ช่วยป้องกันการเข้าโดยไม่ได้รับอนุญาต ห้ามคลุมผ้าใบรอบช่องเปิด เพราะไนโตรเจนจะสะสมข้างใน', 'Before opening, check that no pressure is trapped, at the top vent and at the bottom nitrogen connection: a crusted bed can hold pressure below it (the lower check is added by the author). Once the manhole is open, keep a gentle nitrogen flow through the vessel. Cordon off the opening, post an asphyxiation warning and monitor the oxygen outside with an alarm at 19.5 %. Nobody puts their head in, or works near the opening without breathing apparatus. A lockable guard across the manhole prevents unauthorised entry. Do not drape a tarpaulin around it: nitrogen collects underneath.'),
    ref: BP('pp. 8, 11–15, 20–21, 25–26') },
  { loto: true, cut: true, moves: [{ parts: ['dumpCover'], by: [0.75, -1.35, 0.6] }], highlight: ['dump', 'drum', 'adsorbent'], title: T('6. ถ่ายตัวดูดซับออกทางด้านล่าง ไม่ให้คนเข้าถัง', '6. Discharge the adsorbent from below, with nobody inside'),
    text: T('ตรวจว่าวาล์วถ่ายปิดอยู่ แล้วถอดฝาปิดปลายท่อ ต่อถังรับ และค่อยเปิดวาล์ว (ลำดับจัดโดยผู้จัดทำ) ให้ตัวดูดซับและลูกบอลชั้นบนไหลลงถังรับใต้ไนโตรเจน พร้อมดูดฝุ่น ลูกบอลชั้นล่างอยู่ต่ำกว่าช่องออกจึงค้างอยู่ ผู้ทำงานสวมหน้ากากต่อสายอากาศและพกเครื่องวัดออกซิเจน ใน skirt ใต้ถังถือเป็นที่อับอากาศ ห้ามเข้าไปในภาชนะที่ใส่ตัวดูดซับใช้แล้ว เพราะอาจคายก๊าซที่ดูดไว้ออกมา ในกรณีของ BP น้ำไล่ H2S ออกจาก molecular sieve และทำให้มีผู้เสียชีวิตสามคน ตัวดูดซับจากงานนี้คาดว่าคายมีเทน (ผู้จัดทำอนุมาน) จึงต้องกันแหล่งประกายไฟ และประเมินก่อนใช้น้ำพรม', 'Check that the discharge valve is shut, remove the blank, attach the drum, then open the valve slowly (order arranged by the author). Let the adsorbent and the top balls run into the drum under nitrogen, with dust extraction. The bottom balls lie below the opening and stay behind. The operator wears an air-line respirator and an oxygen monitor. Treat the inside of the skirt as a confined space. Nobody climbs into a container of spent adsorbent, because it can release adsorbed gas: in the BP case water displaced H2S from molecular sieve and three people died. Adsorbent from this service is expected to release methane (author’s inference), so keep ignition sources away and assess the risk before wetting it.'),
    ref: BP('pp. 16, 31, 37, 45') },
  { loto: true, cut: true, highlight: ['adsorbent', 'dump', 'grid'], title: T('7. เอาตัวดูดซับและลูกบอลที่ค้างออกจากภายนอก', '7. Remove the remaining adsorbent and balls from outside'),
    text: T('ตัวดูดซับที่ไม่ไหลออกเองจะค้างเป็นกองเอียงบนชั้นลูกบอลล่าง ให้ดูดทั้งกองและลูกบอลออกด้วยท่อดูดจากภายนอก (การจัดของผู้จัดทำ) วิธีที่ไม่ต้องเข้าในไนโตรเจนควรได้รับเลือกก่อน ถ้าเลี่ยงไม่ได้ งานนั้นต้องใช้ผู้รับเหมาเฉพาะทางพร้อมระบบ life support เต็มรูปแบบ หน้ากากต่อสายอากาศหรือ SCBA ไม่พอ และห้ามปล่อยผนังตัวดูดซับสูงเกิน 0.8–1.0 m เพราะอาจถล่มทับ', 'Adsorbent that does not run out by itself stays as a sloping heap on the bottom balls. Draw out the heap and the balls with a suction hose from outside (author’s arrangement). Methods without entry into nitrogen are preferred. If entry cannot be avoided, it is a job for specialist contractors with a full life support system; an air-line respirator or SCBA is not enough. Leave no wall of material higher than 0.8–1.0 m, because it can cave in.'),
    ref: BP('pp. 35, 43–45') },
  { loto: true, cut: true, resetParts: ['dumpCover'], highlight: ['n2', 'vent', 'mhCover', 'dumpCover'], title: T('8. ปิดท่อถ่าย ปลดไนโตรเจนและท่อระบาย แล้วเป่าอากาศ', '8. Close the discharge line, disconnect nitrogen and vent, then ventilate'),
    text: T('หยุดไนโตรเจนที่ถังรับ ปิดฝาและย้ายถังรับออกจากพื้นที่ แล้วปิดวาล์วถ่ายและใส่ฝาปิดปลายท่อกลับ เพื่อไม่ให้ไนโตรเจนหรือมีเทนย้อนเข้าถัง (ผู้จัดทำเพิ่ม) ปิด ล็อก และปลดสายไนโตรเจนทุกเส้นออกจากถัง เพราะการปิดวาล์วอย่างเดียวไม่ใช่การตัดแยกที่พอสำหรับให้คนเข้า ปิดช่องระบายและถอดท่อช่วงปลายออกจากระบบกำจัดด้วย เพื่อไม่ให้ก๊าซย้อนกลับ ทำภายใต้ใบอนุญาตคลายหน้าแปลนและสวมเครื่องช่วยหายใจ แล้วปิดปลายท่อฝั่งระบบกำจัดด้วยแผ่นปิด (ผู้จัดทำเพิ่ม) จากนั้นใช้พัดลมส่งอากาศสะอาดผ่านท่อลมลงไปที่ก้นถัง ให้ไหลจากล่างขึ้นบนออกที่ manhole (การเดินท่อลมจัดโดยผู้จัดทำ) ไม่ใช้พัดลมดูดออก และเป่าต่อเนื่องตลอดเวลาที่มีคนอยู่ข้างใน คราบหรือตัวดูดซับที่ค้างอาจคายก๊าซได้ ต้องตรวจให้ละเอียด', 'Stop the nitrogen to the drum, seal it and take it out of the area. Close the discharge valve and refit the blank, so that no nitrogen or methane can come back into the vessel (added by the author). Close and lock the nitrogen supply and disconnect every nitrogen hose from the vessel: a closed valve alone is not enough isolation for entry. Close the vent as well and take its outlet spool off the disposal system, so that no gas can flow back. Do this under the flange permit with breathing apparatus, and blank the open end of the disposal line (added by the author). Then use a fan to force clean air down a duct to the bottom, so that it flows upward and out at the manhole (duct arranged by the author). Do not use an exhaust fan. Keep the supply fan running while anyone is inside. Deposits or leftover adsorbent can release adsorbed gas, so look for them carefully.'),
    ref: same('Kister (1990), pp. 259–260, 291') },
  { loto: true, cut: true, highlight: ['mhCover', 'skirt'], title: T('9. ตรวจบรรยากาศ', '9. Test the atmosphere'),
    text: T('วัดตามลำดับ: ออกซิเจนก่อน แล้วก๊าซไวไฟ แล้วก๊าซพิษ ต้องได้ออกซิเจน 19.5–23.5 % สารไวไฟต่ำกว่า 10 % ของ LFL และสารพิษต่ำกว่าค่าที่อนุญาต การวัดครั้งแรกสอดหัววัดจากภายนอก ผู้วัดสวมเครื่องช่วยหายใจและมีคนที่สองอยู่ด้วย วัดซ้ำเป็นระยะ และวัดใน skirt ก่อนเข้าไปทำงานด้วย', 'Test in this order: oxygen, then combustible gases, then toxic gases. The limits are oxygen 19.5–23.5 %, flammables below 10 % of the LFL, and toxics below their permissible limits. For the first test insert a probe from outside; the tester wears breathing apparatus and has a second person present. Retest periodically, and test the skirt as well before working in it.'),
    ref: same('29 CFR 1910.146(b), p. 468; (d)(5)(iii), p. 472; BP (2002), pp. 10, 16, 23; Kister (1990), p. 260') },
  { loto: true, cut: true, highlight: ['grid', 'shell'], title: T('10. เข้าตรวจตะแกรงภายใต้ใบอนุญาต', '10. Enter under a permit and inspect the grid'),
    text: T('ต้องมีใบอนุญาตเข้าเป็นลายลักษณ์อักษร มีผู้เฝ้าที่ช่องตลอดเวลา และมีแผนกับอุปกรณ์ช่วยเหลือ ตรวจตะแกรงว่าไม่บิด ไม่อุดตัน และยังแข็งแรงก่อนลงน้ำหนัก เพราะโครงภายในที่อ่อนแรงเคยถล่มใต้ผู้ปฏิบัติงาน (รายการตรวจจัดโดยผู้จัดทำ) ใช้บันไดที่มั่นคง ไม่ใช้บันไดเชือก', 'A written entry permit is needed, with an attendant at the opening at all times and a rescue plan and equipment ready. Check that the grid is not bent or blocked, and that it is sound before anyone puts weight on it: weak internals have collapsed under operators (checklist arranged by the author). Use a secured ladder, not a rope ladder.'),
    ref: same('29 CFR 1910.146(d)(4)(viii), (d)(6), p. 472; Kister (1990), pp. 259–261; BP (2002), pp. 25, 36, 49') },
  { loto: true, cut: true, highlight: ['ballsBot', 'adsorbent', 'ballsTop'], title: T('11. เติมลูกบอลและตัวดูดซับใหม่', '11. Load fresh balls and adsorbent'),
    text: T('ตรวจว่าทุกคนและเครื่องมือออกแล้ว และท่อถ่ายปิดอยู่ แล้วเติมจากด้านบนตามลำดับ: ลูกบอล 1.10 m ตัวดูดซับ 8.80 m และลูกบอล 1.10 m ตาม Fig. 16.5 เกลี่ยให้เรียบทุกชั้นจากภายนอก ถ้าต้องให้คนเข้าไปเกลี่ย ต้องทำขั้นที่ 8–10 ใหม่ (ผู้จัดทำเพิ่ม) ตรวจฉลากก่อนเติม ใส่หน้ากากกันฝุ่นตามที่ประเมินไว้ กันน้ำไม่ให้เข้าถัง เพราะน้ำที่เข้ารูพรุนของตัวดูดซับคายความร้อนมาก', 'Check that all people and tools are out and that the discharge line is closed. Load from the top in this order: 1.10 m of balls, 8.80 m of adsorbent, 1.10 m of balls, as in Fig. 16.5. Level each layer from outside; if someone has to go in to do it, steps 8–10 apply again (added by the author). Check the labels before loading, and wear the respiratory protection set by the risk assessment. Keep water out: water entering the pores of an adsorbent gives off much heat.'),
    ref: same('Towler & Sinnott (2022), Fig. 16.5, p. 594; BP (2002), pp. 30–31, 32, 34') },
  { lotoOff: true, reset: true, highlight: ['blinds', 'mhCover', 'n2', 'vent'], title: T('12. ปิดถัง ไล่อากาศ ถอด blind ทดสอบรอยรั่ว และปลด LOTO', '12. Close up, purge the air, remove the blinds, leak-test and release LOTO'),
    text: T('ปิด manhole ถอดแผ่นปิดปลายท่อระบบกำจัด ต่อท่อช่องระบายและสายไนโตรเจนกลับ เปิดช่องระบาย แล้วไล่อากาศจนผลวิเคราะห์ออกซิเจนที่ vent และ drain ทุกจุดถึงค่าที่กำหนด ก่อนรับไฮโดรเจน ลดความดันเป็นศูนย์ แล้วถอด blind ตามรายการภายใต้ใบอนุญาต โดยสวมเครื่องช่วยหายใจเพราะระบบมีไนโตรเจน วัดออกซิเจนอีกครั้งและไล่ซ้ำถ้าจำเป็น จากนั้นทดสอบรอยรั่ว: ปิด vent และ drain ทุกจุด อัดก๊าซเฉื่อยจากแหล่งที่ควบคุมความดันได้จนถึงความดันทดสอบในขั้นตอนที่อนุมัติ ซึ่งต้องต่ำกว่าค่าตั้งของวาล์วนิรภัย แล้วตรวจทุกหน้าแปลนที่เปิด ถ้าซ่อมแล้วอากาศเข้าได้ให้ไล่ใหม่ เมื่อผ่านแล้วระบายความดันออกทางช่องระบาย ปิดไนโตรเจน ปลดสาย และปิดช่องระบาย ให้ทุกคนออกจากพื้นที่ ผู้ที่คล้องกุญแจเป็นผู้ปลดเอง แล้วแจ้งผู้เกี่ยวข้องก่อนเดินเครื่อง (ลำดับจัดโดยผู้จัดทำ)', 'Close the manhole, remove the blank from the disposal line, refit the vent spool and the nitrogen hose, and open the vent. Purge the air until the oxygen analyses at every vent and drain reach the set value, before any hydrogen enters. Bring the pressure to zero and remove the blinds against the list, under a permit and with breathing apparatus, because the system holds nitrogen. Check the oxygen again and repurge if needed. Then leak-test: close all vents and drains, raise the pressure with inert gas from a pressure-controlled supply to the test pressure in the approved procedure, below the relief valve setting, and check every flange that was opened. If a repair lets air in, purge again. When the test is passed, release the pressure through the vent, shut the nitrogen, disconnect the hose and close the vent. Clear everyone out. Each person removes their own lock; then tell the affected people before start-up (order arranged by the author).'),
    ref: same('Kister (1990), pp. 289–295; BP (2002), pp. 6, 17–18; 29 CFR 1910.147(e)(1)–(3), p. 494') },
];

// ---------- faults ----------
const GEN = T(' (คำอธิบายทั่วไปของผู้จัดทำ)', ' (general description by the author)');
const show = k => () => { LIVE.fault = k; };
const faults = [
  { id: 'breakthrough', parts: ['adsorbent'], onShow: show('breakthrough'), title: T('แนวความเข้มข้นถึงปลาย bed ก่อนสลับถัง (Breakthrough)', 'Breakthrough before the switch'),
    symptom: T('มีเทนในไฮโดรเจนผลิตภัณฑ์เพิ่มขึ้นช่วงท้ายของการดูดซับ' + GEN.th, 'Methane in the hydrogen product rises towards the end of the adsorption step' + GEN.en + '.'),
    cause: T('แนวความเข้มข้นเลื่อนถึงก้น bed เพราะเวลาดูดซับนานเกินไป อัตราป้อนหรือมีเทนสูงขึ้น หรือ capacity ลดลง (สาเหตุเรียงจากสมการ 16.2 โดยผู้จัดทำ) ดูผลได้โดยเพิ่มเวลาดูดซับในแท็บ Live', 'The concentration front has reached the bottom of the bed: the adsorption time is too long, the feed rate or its methane has risen, or capacity has been lost (causes read from Eq 16.2 by the author). To see this, lengthen the adsorption time in the Live tab.'),
    remedy: T('สลับถังให้เร็วขึ้นหรือลดอัตราป้อน (คำแนะนำของผู้จัดทำจากสมการ 16.2) ต้องเอา bed ออกจากการผลิตเมื่อถึงหรือใกล้ breakthrough', 'Switch earlier or cut the feed (author’s advice, from Eq 16.2). A bed must be taken out of service when it reaches or nears breakthrough.'),
    ref: TS('pp. 590, 592; Eq. 16.2, p. 593') },
  { id: 'finger', parts: ['adsorbent', 'ballsTop'], onShow: show('finger'), title: T('ก๊าซไหลไม่ทั่วหน้าตัด (Fingering)', 'Uneven flow: fingering'),
    symptom: T('breakthrough เร็วกว่าที่คำนวณ ทั้งที่ตัวดูดซับบางส่วนยังไม่ได้ใช้' + GEN.th, 'Breakthrough earlier than calculated although part of the adsorbent is unused' + GEN.en + '.'),
    cause: T('การกระจายก๊าซที่ทางเข้าหรือทางออกไม่สม่ำเสมอ สารปนเปื้อนจึงทะลุผ่าน bed เป็นทางเฉพาะที่', 'The flow profile at the entry or exit of the bed is not uniform, so contaminant fingers through it.'),
    remedy: T('ใช้ชั้นลูกบอลเฉื่อยที่ปลายทั้งสองของ bed และให้สัดส่วนความสูงต่อเส้นผ่านศูนย์กลางของ bed อย่างน้อย 3:1 ตรวจว่าชั้นลูกบอลเรียบเมื่อเปิดถัง (ข้อหลังผู้จัดทำเพิ่ม)', 'Use the inert ball layers at both ends of the bed and an aspect ratio of at least 3:1. Check that the ball layer is level when the vessel is opened (added by the author).'),
    ref: TS('p. 594') },
  { id: 'poison', parts: ['adsorbent'], onShow: show('poison'), title: T('ตัวดูดซับเสื่อมจากสารที่จับถาวร', 'Adsorbent poisoned'),
    symptom: T('capacity ลดลงและไม่กลับมาหลังฟื้นฟู ต้องสลับถังถี่ขึ้นเรื่อย ๆ' + GEN.th, 'Capacity falls and does not return after regeneration; the beds must be switched more and more often' + GEN.en + '.'),
    cause: T('สารบางตัวในก๊าซจับตัวดูดซับแบบไม่ย้อนกลับ ส่วนสีเทาในภาพคือตัวดูดซับที่ใช้ไม่ได้แล้ว (เชิงภาพ)', 'A component of the gas binds irreversibly to the adsorbent. The grey zone marks adsorbent that no longer works (illustrative).'),
    remedy: T('ตรวจสารในสายป้อน ถ้ามีสารปนเปื้อนหลายชนิด ใส่ตัวดูดซับต่างชนิดเป็นชั้นในถังเดียวกันได้ ถ้าเสื่อมถาวรต้องเปลี่ยนตัวดูดซับ (ข้อหลังผู้จัดทำเพิ่ม)', 'Check what is in the feed. For several contaminants, layers of different adsorbents can be loaded in one vessel. Adsorbent lost for good has to be replaced (added by the author).'),
    ref: TS('p. 593') },
  { id: 'offgas', parts: ['adsorbent', 'headers'], onShow: show('offgas'), title: T('ความดัน off-gas สูงเกินไป', 'Off-gas pressure too high'),
    symptom: T('ฟื้นฟูได้ไม่หมด bed เริ่มรอบใหม่ด้วยมีเทนค้างมากขึ้น และแนวความเข้มข้นถึงปลายเร็วขึ้น' + GEN.th, 'Regeneration is incomplete: the bed starts the next cycle with more methane on it and the front arrives sooner' + GEN.en + '.'),
    cause: T('loading หลังฟื้นฟูขึ้นกับความดันย่อยของมีเทนใน off-gas ถ้า off-gas ขึ้นจาก 2 เป็น 6 atm loading ต่ำสุดเพิ่มจาก 0.47 เป็น 1.09 mmol/g capacity ต่อรอบจึงเหลือราว 40 % (คำนวณจากตาราง Ex 16.1 โดยผู้จัดทำ) ลองปรับในแท็บ Live', 'The loading left after regeneration follows the methane partial pressure in the off-gas. If the off-gas rises from 2 to 6 atm, the lowest loading goes from 0.47 to 1.09 mmol/g, leaving about 40 % of the capacity per cycle (author’s calculation from the Ex 16.1 table). Try it in the Live tab.'),
    remedy: T('ลดความดัน off-gas หรือใช้ vacuum pump (VSA) และใช้ผลิตภัณฑ์บางส่วนเป็น sweep gas ช่วยไล่ แต่จะเสียผลิตภัณฑ์มากขึ้น', 'Lower the off-gas pressure or use a vacuum pump (VSA), and sweep the bed with some product gas, at the cost of product recovery.'),
    ref: TS('pp. 592–593; Ex 16.1, pp. 594–595') },
  { id: 'water', parts: ['adsorbent', 'ballsTop'], onShow: show('water'), title: T('น้ำเข้าตัวดูดซับ', 'Water reaching the adsorbent'),
    symptom: T('อุณหภูมิ bed สูงขึ้นหลังรับน้ำ' + GEN.th, 'The bed heats up after taking on water' + GEN.en + '.'),
    cause: T('น้ำที่ซึมเข้ารูพรุนคายความร้อน รูยิ่งเล็กยิ่งคายมาก โดยเฉพาะวัสดุที่ใช้เป็นตัวดูดความชื้นหรือตัวดูดซับ อาจทำให้น้ำเดือดและพ่นวัสดุออกมาอย่างรุนแรง', 'Water entering the pores gives off heat, more so the smaller the pores, particularly in materials used as desiccants or adsorbents. It may violently expel boiling water and material.'),
    remedy: T('กันน้ำออกจากถังและสายป้อน และเฝ้าอุณหภูมิตอนเริ่มเดินเครื่อง (คำแนะนำของผู้จัดทำ) ใช้ขั้นตอนและการกำกับดูแลที่เพียงพอเมื่อเริ่มเดินถังที่เพิ่งบรรจุใหม่', 'Keep water out of the vessel and the feed and watch the temperature at start-up (author’s advice). Use adequate procedures, control and supervision when commissioning a freshly loaded vessel.'),
    ref: BP('p. 31') },
];

// ---------- quiz ----------
const quiz = [
  { part: 'adsorbent', distractors: ['ballsTop', 'ballsBot', 'grid'], why: T('zeolite 5A ที่จับมีเทนไว้ สูง 0.8 L', 'The zeolite 5A that holds the methane, 0.8 L deep.') },
  { part: 'ballsTop', distractors: ['adsorbent', 'ballsBot', 'platform'], why: T('ลูกบอลเฉื่อยที่ทางเข้า bed กระจายก๊าซให้ทั่ว', 'Inert balls at the entry of the bed spread the gas.') },
  { part: 'ballsBot', distractors: ['adsorbent', 'ballsTop', 'grid'], why: T('ลูกบอลเฉื่อยที่ทางออก วางบนตะแกรง', 'Inert balls at the exit, lying on the grid.') },
  { part: 'grid', distractors: ['ballsBot', 'skirt', 'platform'], why: T('รับน้ำหนักลูกบอลและตัวดูดซับทั้งหมด', 'It carries all the balls and adsorbent.') },
  { part: 'valves', distractors: ['headers', 'blinds', 'dump'], why: T('วาล์วที่สลับแต่ละถังเข้าสู่ช่วงถัดไปของวงจร', 'These move each vessel to the next stage of the cycle.') },
  { part: 'headers', distractors: ['valves', 'piping', 'drum'], why: T('ท่อร่วมของสายป้อน off-gas ผลิตภัณฑ์ และ purge', 'Shared lines for feed, off-gas, product and purge.') },
  { part: 'beds', distractors: ['shell', 'skirt', 'headers'], why: T('อีกสามถังที่อยู่คนละช่วงของวงจร', 'Three more vessels at other stages of the cycle.') },
  { part: 'dump', distractors: ['piping', 'n2', 'drum'], why: T('ใช้ถ่ายตัวดูดซับออกโดยไม่ต้องเข้าถัง', 'Used to discharge the adsorbent without entry.') },
  { part: 'skirt', distractors: ['shell', 'platform', 'drum'], why: T('รองรับถัง และภายในถือเป็นที่อับอากาศ', 'It supports the vessel; the space inside is a confined space.') },
  { part: 'blinds', distractors: ['valves', 'mhCover', 'dumpCover'], why: T('แผ่นรูปเลข 8 สำหรับ positive isolation', 'Figure-8 plates for positive isolation.') },
];

// ---------- performance panel ----------
const P = { tab: 'live', u: 1, ...DEF };
const TR = T(' · ช่วงเชิงสอน', ' · teaching range'), X1 = p => T(`Ex 16.1, ${p}` + TR.th, `Ex 16.1, ${p}` + TR.en);
const INPUTS = [
  { sym: T('อัตราป้อน', 'Feed rate'), unit: 'kmol/h', def: '1000', range: '200–2000', src: X1('p. 595') },
  { sym: T('สัดส่วนโมลมีเทนในสายป้อน', 'Methane mole fraction in the feed'), unit: '–', def: '0.40', range: '0.05–0.70', src: X1('p. 595') },
  { sym: T('H2 ที่ได้คืน (recovery)', 'Hydrogen recovery'), unit: '–', def: '0.90', range: '0.70–0.95', src: T('Ex 16.1, p. 595; p. 593: มักต่ำกว่า 95 % เมื่อใช้ผลิตภัณฑ์เป็น sweep gas', 'Ex 16.1, p. 595; p. 593: typically below 95 % when product is the sweep gas') },
  { sym: T('ความดันสายป้อน', 'Feed pressure'), unit: 'atm', def: '25', range: '5–45', src: X1('p. 595') },
  { sym: T('ความดัน off-gas', 'Off-gas pressure'), unit: 'atm', def: '2', range: '0.2–8', src: T('Ex 16.1, p. 595; ต่ำกว่า 1 atm คือ VSA (p. 592)' + TR.th, 'Ex 16.1, p. 595; below 1 atm is VSA (p. 592)' + TR.en) },
  { sym: T('เวลาดูดซับ', 'Adsorption time'), unit: 's', def: '300', range: '60–3600', src: T('Ex 16.1, p. 595; p. 594: 5–60 นาทีสำหรับ PSA', 'Ex 16.1, p. 595; p. 594: 5 to 60 minutes for PSA') },
  { sym: T('สัดส่วน bed ที่อิ่มเมื่อจบการดูดซับ', 'Fraction of the bed loaded at the end'), unit: '–', def: '0.85', range: '0.50–1.00', src: T('Ex 16.1, p. 595; p. 594: มักต่ำกว่า 0.7 เมื่อมีสองถัง เว้นแต่แนวความเข้มข้นคมมากหรือใช้แบบ lead–lag และเข้าใกล้ 1.0 ได้เมื่อมีสี่ถังขึ้นไป เว้นแต่ต้องแยกหลายสาร', 'Ex 16.1, p. 595; p. 594: usually below 0.7 with two beds, unless the front is very sharp or a lead–lag arrangement is used; close to 1.0 possible with four or more, unless several components are removed') },
  { sym: T('ความหนาแน่นรวมของตัวดูดซับ', 'Adsorbent bulk density'), unit: 'kg/m³', def: '795', range: '500–900', src: X1('p. 595') },
  { sym: T('จำนวนถัง', 'Number of beds'), unit: '–', def: '4', range: '2–12', src: T('Ex 16.1, p. 595; p. 593: ทั่วไป 4–12 ถัง', 'Ex 16.1, p. 595; p. 593: typically 4 to 12') },
  { sym: T('ความยาว/เส้นผ่านศูนย์กลางของถัง', 'Vessel length/diameter'), unit: '–', def: '4', range: '2.5–6', src: X1('p. 595') },
  { sym: T('คงที่: ความบริสุทธิ์ · วัสดุเฉื่อย · ถังที่วาด', 'Fixed: purity · inert packing · vessel drawn'), unit: T('– · – · m', '– · – · m'), def: '0.9999 · 20 % · 2.74 × 11.0', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 16.1, p. 595') },
  { sym: T('ตาราง isotherm: P (atm) → loading (mmol/g)', 'Isotherm table: P (atm) → loading (mmol/g)'), unit: 'mmol/g', def: M.ISO.p.map((p, i) => `${p}→${M.ISO.m[i]}`).join(' · '), range: T('ถึง 19.5 atm', 'up to 19.5 atm'), src: T('Yang et al. (1997) อ้างใน Ex 16.1, p. 594 · เส้นตรงระหว่างจุดเป็นการเลือกของผู้จัดทำ', 'Yang et al. (1997), cited in Ex 16.1, p. 594 · straight lines between the points are the author’s choice') },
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
  panel.insertAdjacentHTML('beforeend', `<h2>${th ? 'ขนาดถัง PSA (คำนวณสด)' : 'PSA vessel sizing (live)'}</h2>`);
  const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
  [['live', 'Live'], ['check', th ? 'ตรวจกับตำรา' : 'Book check'], ['inputs', th ? 'ตัวแปรและขอบเขต' : 'Inputs and limits']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.className = 'eq-tab' + (P.tab === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.tab = k; api.rerenderPanel(); }; tabs.appendChild(b); });
  panel.appendChild(tabs);
  ({ live: liveTab, check: checkTab, inputs: inputsTab })[P.tab](panel, api);
}
let cutLive = null;                                                // the bed is inside the vessel: open the cutaway for the Live tab, restore on leaving
function liveTab(panel, api) {
  const th = api.lang === 'th';
  if (cutLive === null) { cutLive = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตาม Ex 16.1' : 'Ex 16.1 values', { ...DEF, u: 1 }], [th ? 'ดูดซับนาน 420 s' : 'Adsorb for 420 s', { ...DEF, ta: 420, u: 1 }], [th ? 'off-gas 6 atm' : 'Off-gas at 6 atm', { ...DEF, P2: 6, u: 1 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (a, b, k, lo, hi, s, f) => ctl(c, th ? a : b, P[k], lo, hi, s, f, v => { P[k] = v; upd(); });
  add('เวลาในช่วงดูดซับ', 'Time within the adsorption step', 'u', 0, 1, 0.01, v => (v * 100).toFixed(0) + ' %');
  add('เวลาดูดซับ', 'Adsorption time', 'ta', 60, 3600, 10, v => v.toFixed(0) + ' s');
  add('อัตราป้อน', 'Feed rate', 'F', 200, 2000, 20, v => v.toFixed(0) + ' kmol/h');
  add('มีเทนในสายป้อน', 'Methane in the feed', 'y', 0.05, 0.70, 0.01, v => (v * 100).toFixed(0) + ' mol%');
  add('H2 recovery', 'Hydrogen recovery', 'rec', 0.70, 0.95, 0.01, v => (v * 100).toFixed(0) + ' %');
  add('ความดันสายป้อน', 'Feed pressure', 'P1', 5, 45, 0.5, v => v.toFixed(1) + ' atm');
  add('ความดัน off-gas', 'Off-gas pressure', 'P2', 0.2, 8, 0.1, v => v.toFixed(1) + ' atm');
  add('สัดส่วน bed ที่อิ่ม', 'Fraction of the bed loaded', 'fL', 0.50, 1.0, 0.01, v => (v * 100).toFixed(0) + ' %');
  add('ความหนาแน่นรวม', 'Bulk density', 'rho', 500, 900, 5, v => v.toFixed(0) + ' kg/m³');
  add('จำนวนถัง', 'Number of beds', 'beds', 2, 12, 1, v => v.toFixed(0));
  add('L/D ของถัง', 'Vessel L/D', 'ld', 2.5, 6, 0.1, v => v.toFixed(1));
  const cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart'; panel.append(cv, cv2);
  const out = document.createElement('div'); panel.appendChild(out);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §16.2.1, pp. 592–595: สมการ 16.2 · loading ที่ความดันย่อยของมีเทนในสายป้อนและใน off-gas · วัสดุเฉื่อย 20 % ของปริมาตร · เวลารวมของวงจร = เวลาดูดซับ × จำนวนถัง · เป็นวิธีประมาณเบื้องต้น หนังสือแนะนำให้ผู้เชี่ยวชาญเฉพาะทางออกแบบรายละเอียด'
    : 'Method of Towler & Sinnott (2022) §16.2.1, pp. 592–595: Eq. 16.2 · loadings at the methane partial pressure in the feed and in the off-gas · 20 % of the volume inert · total cycle = adsorption time × number of beds · a preliminary estimate; the book leaves detailed design to specialist suppliers'}</div>`);
  function upd() {
    const h = M.live(P), f = h.can ? Math.min(1.2, START + P.u * (h.end - START)) : 1.2, pr = (z, zf) => M.profile(z, zf, h.m1, h.m2);
    const ends = h.can ? Math.min(h.end, 1.2) : 1.2;
    api.drawChart(cv, { x: [0, 20], y: [0, 2], xLabel: th ? 'ความดันย่อยมีเทน, atm' : 'Methane partial pressure, atm', yLabel: 'loading, mmol/g',
      series: [{ pts: M.ISO.p.map((p, i) => [p, M.ISO.m[i]]), color: '#1d4ed8', label: th ? 'isotherm (ตาราง Ex 16.1)' : 'isotherm (Ex 16.1 table)' }],
      points: [...M.ISO.p.map((p, i) => ({ x: p, y: M.ISO.m[i], color: '#93c5fd', r: 3 })), { x: Math.min(h.p1, 20), y: h.m1, color: '#b45309', label: th ? 'ดูดซับ' : 'adsorption' }, { x: Math.min(h.p2, 20), y: h.m2, color: '#047857', label: th ? 'ฟื้นฟู' : 'regeneration' }] });
    const Z = Array.from({ length: 89 }, (_, i) => i / 88);
    api.drawChart(cv2, { x: [0, 8.8], y: [0, 2], xLabel: th ? 'ระยะจากด้านบนของ bed, m' : 'Distance from the top of the bed, m', yLabel: 'loading, mmol/g',
      series: [{ pts: Z.map(z => [z * 8.8, pr(z, f)]), color: '#b45309', label: th ? 'ขณะนี้' : 'now' }, { pts: Z.map(z => [z * 8.8, pr(z, ends)]), color: '#6b7280', label: th ? 'ตอนสลับถัง' : 'at the switch', dash: [5, 4] }] });
    const bd = (c_, t) => `<span class="eq-badge ${c_}">${t}</span>`, ok = (b, a, z) => bd(b ? 'b-ok' : 'b-bad', b ? a : z), w = t => `<div class="eq-warnline">${t}</div>`;
    out.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'ความดันย่อยมีเทน ป้อน / off-gas' : 'Methane partial pressure, feed / off-gas'}</td><td>${h.p1.toFixed(2)} / ${h.p2.toFixed(2)} atm</td></tr>
      <tr><td>${th ? 'loading สูงสุด / ต่ำสุด' : 'Loading, maximum / minimum'}</td><td>${h.m1.toFixed(3)} / ${h.m2.toFixed(3)} mmol/g</td></tr>
      <tr><td>${th ? 'ตัวดูดซับที่ต้องใช้ต่อถัง' : 'Adsorbent needed per bed'}</td><td>${num(h.Ma)} kg</td></tr>
      <tr><td>${th ? 'ปริมาตร bed / ระหว่าง tangent line' : 'Bed volume / between tangent lines'}</td><td>${num(h.V, 1)} / ${num(h.Vtt, 1)} m³</td></tr>
      <tr><td>${th ? 'ขนาดถังที่ต้องการ D × L' : 'Vessel needed, D × L'}</td><td>${num(h.D, 2)} × ${num(h.L, 1)} m</td></tr>
      <tr><td>${th ? 'ถังที่วาด 64.9 m³ พอหรือไม่' : 'Is the 64.9 m³ vessel drawn large enough?'}</td><td>${ok(h.can && h.ok.fits, th ? 'พอ' : 'yes', th ? 'เล็กไป' : 'too small')}</td></tr>
      <tr><td>${th ? 'แนวความเข้มข้นตอนสลับถัง' : 'Front at the switch'}</td><td>${h.can ? (h.end * 100).toFixed(0) + ' %' : '–'} ${ok(h.ok.front, th ? 'ยังไม่ถึงปลาย bed' : 'inside the bed', 'breakthrough')}</td></tr>
      <tr><td>${th ? 'เวลาที่ bed ในถังที่วาดจะอิ่มทั้งหมด' : 'Time to load the whole bed drawn'}</td><td>${num(h.tFull)} s</td></tr>
      <tr><td>${th ? 'เวลารวมของวงจร' : 'Total cycle time'}</td><td>${num(h.cyc)} s (${(h.cyc / 60).toFixed(0)} min)</td></tr>
      <tr><td>${th ? 'ตัวดูดซับรวมทุกถัง' : 'Adsorbent in all beds'}</td><td>${num(h.total, 1)} t</td></tr>
      <tr><td>${th ? 'ไฮโดรเจนผลิตภัณฑ์ / off-gas' : 'Hydrogen product / off-gas'}</td><td>${num(h.hP)} / ${num(h.cO + h.hO)} kmol/h</td></tr></table>
      ${!h.can ? w(th ? 'loading ตอนดูดซับสูงกว่าตอนฟื้นฟูไม่ถึง 0.01 mmol/g หรือต่ำกว่า bed จึงใช้งานไม่ได้ที่ความดันคู่นี้' : 'The loading in adsorption is less than 0.01 mmol/g above that in regeneration, or below it: the bed is of no use between these pressures.') : ''}
      ${!h.ok.time ? w(th ? 'เวลาดูดซับอยู่นอกช่วง 5–60 นาทีที่หนังสือให้สมมติสำหรับ PSA (p. 594)' : 'The adsorption time is outside the 5 to 60 minutes assumed for PSA (p. 594).') : ''}
      ${!h.ok.bedLD ? w((th ? 'สัดส่วนความสูงต่อเส้นผ่านศูนย์กลางของ bed คือ ' : 'The bed aspect ratio is ') + h.bedLD.toFixed(2) + (th ? ' ต่ำกว่า 3:1 ที่แนะนำ (p. 594)' : ', below the usual 3:1 (p. 594).')) : ''}
      ${!h.ok.table ? w(th ? 'ความดันย่อยเกิน 19.5 atm ซึ่งเป็นจุดสุดท้ายของตาราง loading จึงคงไว้ที่ 1.75 mmol/g' : 'The partial pressure is above 19.5 atm, the last point of the table; the loading is held at 1.75 mmol/g.') : ''}
      ${!h.ok.frac ? w(P.beds < 3 ? (th ? 'ระบบสองถังมักทำสัดส่วนนี้ได้ต่ำกว่า 0.7 (p. 594)' : 'A simple two-bed system usually reaches less than 0.7 (p. 594).') : (th ? 'หนังสือให้ค่าใกล้ 1.0 สำหรับสี่ถังขึ้นไป และต่ำกว่า 0.7 สำหรับสองถัง ไม่ได้ให้ค่าสำหรับสามถัง (p. 594)' : 'The book gives values close to 1.0 for four or more beds and below 0.7 for two; it gives none for three (p. 594).')) : ''}
      <div class="eq-src">${th ? `loading อ่านจากเส้นตรงระหว่างจุดในตาราง ที่ค่าตาม Ex 16.1 จึงต้องใช้ 38,399 kg หนังสืออ่านเป็น 1.5 และ 0.5 แล้วได้ 39,200 kg · โมเดล 3D วาดถัง 2.74 × 11.0 m เสมอ เฉพาะสีของ bed ในถัง A ที่ขยับตามแท็บนี้ · ตำแหน่งแนวความเข้มข้นคิดจากสมการ 16.2 โดยถือว่าแนวคมและ bed ในถังที่วาดเต็ม (${num(h.Mdrawn)} kg) ความกว้างของแนวเป็นเชิงภาพ` : `Loadings are read on straight lines between the table points, so the Ex 16.1 values need 38,399 kg; the book reads 1.5 and 0.5 and gets 39,200 kg · The 3D model always draws the 2.74 × 11.0 m vessel; only the bed colour in vessel A follows this tab · The front position comes from Eq. 16.2 for a sharp front in the bed drawn, filled with ${num(h.Mdrawn)} kg; its width is illustrative`}</div>`;
    LIVE.perf = { f, m1: h.m1, m2: h.m2 };
    api.setFlowRate(Math.min(2, Math.max(0.3, P.F / E.F)));
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints();
  panel.insertAdjacentHTML('beforeend', `<p>${th ? 'ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 16.1 (Towler & Sinnott 2022, pp. 594–595) เกณฑ์ 0.5 % สำหรับสูตร และ 2 % สำหรับค่าที่อ่านจากตาราง isotherm (A5, A6) ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่มี b คิดซ้ำจากค่ากลางทางที่หนังสือพิมพ์' : 'Values computed here against the Ex 16.1 answers (Towler & Sinnott 2022, pp. 594–595). Tolerance 0.5 % for formulas and 2 % for readings from the isotherm table (A5, A6); nothing was tuned to pass. The “b” rows recompute from the intermediate values the book prints.'}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', L = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${L(r.unit)}<br><span class="eq-src">${L(r.src)}</span></td><td>${r.def} [${L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
let cutBefore = null, flows = null;
const FILL = ['full', 'full', 'full', 'full', 'full', 'low', 'heap', 'empty', 'empty', 'empty', 'fresh', 'fresh'];
// camera close-ups for the field steps: [target, distance, optional view direction]; null = whole model
const FOCUS = [null, [[-0.4, 2.0, -2.0], 9.5, [1, 0.42, 0.10]], [[1.6, 2.8, 1.0], 9], [[-0.4, 16.2, 0], 10], [[0.7, 15.6, 0], 10], [[0.9, 4.0, 0], 14], [[0.9, 3.4, 0], 11], [[0.6, 4.4, 0], 14], [[0.7, 15.6, 0], 10], [[0, 4.0, 0], 9], null, null];
let home = null, fly = null;
function focus(api, i) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && i < 0) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const f = FOCUS[i], dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (i < 0) home = null;
}
function onStep(api, i, st) {
  focus(api, i);
  LIVE.step = i; LIVE.fill = i < 0 ? 'full' : FILL[i];
  if (st && st.cut) { if (cutBefore === null) cutBefore = api.S.cut; if (!api.S.cut) api.ui.setCut(true); }
  else if (cutBefore !== null) { if (api.S.cut !== cutBefore) api.ui.setCut(cutBefore); cutBefore = null; }
}
function paint(k, key, fn, cols) { if (LIVE.keys[k] === key || !LIVE.paint[k]) return; LIVE.keys[k] = key; LIVE.paint[k].draw(fn, cols); }
function onFrame(api, dt) {
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  const S = api.S, field = S.mode === 'field', perf = S.mode === 'perf' && LIVE.perf, fault = S.mode === 'faults' && LIVE.fault;
  if (S.flow && S.playing && !field && !perf && !fault) LIVE.t = (LIVE.t + dt * SPEED) % TCYC;
  const t = perf ? P.u * STEP * 0.999 : LIVE.t, pA = phaseOf(0, t);   // Live tab: all four vessels follow the time within A's adsorption step
  if (fault) api.parts.get('adsorbent').obj.traverse(o => { if (o.isMesh && o.userData.hlMat) o.userData.hlMat.emissiveIntensity = 0; });   // keep the bed colours true
  if (field) { const m = LIVE.fill === 'fresh' ? 0 : LIVE0.m2; paint(0, 'f' + m, () => tint(m)); }
  else if (perf) paint(0, `p${perf.f.toFixed(3)}|${perf.m1.toFixed(3)}|${perf.m2.toFixed(3)}`, z => tint(M.profile(z, perf.f, perf.m1, perf.m2)));
  else if (fault) { const [fn, cols] = FAULT[fault](); paint(0, 'x' + fault, fn, cols); }
  else { const fn = loadAt(0, t); paint(0, 'c' + Math.round(t / 2), z => tint(fn(z))); }
  for (let k = 1; k < 4; k++) { const fn = field ? () => LIVE0.m2 : loadAt(k, t); paint(k, field ? 'f' : 'c' + Math.round(t / 4), z => tint(fn(z))); }
  LIVE.act.forEach(a => a.m.color.setHex(!field && OPEN[phaseOf(a.k, t)][a.j] ? 0x22c55e : 0x1f2937));
  const fl = field ? LIVE.fill : 'full', on = fl === 'full' || fl === 'fresh';
  LIVE.bed.visible = on || fl === 'low'; LIVE.bed.scale.y = fl === 'low' ? 0.42 : 1; LIVE.topBalls.visible = on; LIVE.botBalls.visible = on || fl === 'low' || fl === 'heap'; LIVE.heap.visible = fl === 'heap';
  LIVE.ventOut.visible = !(field && LIVE.step >= 7 && LIVE.step <= 10);
  LIVE.drum.visible = !(field && LIVE.step >= 7);
  LIVE.hose.visible = field && ((LIVE.step >= 2 && LIVE.step <= 6) || LIVE.step === 11);
  labels(api, t, field || S.mode === 'faults' || S.mode === 'quiz');
  if (!S.flow || field) return;
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  const zf = perf ? perf.f : START + (t % STEP) / STEP * (LIVE0.end - START), yf = A1 - Math.max(0.02, Math.min(1, zf)) * LA, m = new api.THREE.Matrix4();
  flows.forEach((o, i) => { const p = PATHS[i]; o.visible = p.ph === pA && !fault; if (!o.visible || !p.ch4) return;   // methane particles stop at the concentration front
    for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, m); const e = m.elements; if (Math.abs(e[12]) < R && e[13] < yf && e[14] > -0.2) { e[0] = e[5] = e[10] = 0; o.setMatrixAt(j, m); } } o.instanceMatrix.needsUpdate = true; });
}
function labels(api, t, hide) {
  const vis = api.S.flow && !hide && api.S.explode < 0.03;
  if (!LIVE.labels.length) { if (!vis) return;
    BEDS.forEach(([x, z], k) => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const tex = new api.THREE.CanvasTexture(c); tex.colorSpace = api.THREE.SRGBColorSpace;
      const s = new api.THREE.Sprite(new api.THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(3.6, 0.9, 1); s.position.set(x, k ? YT + 0.75 : 0.7, k ? z : RO + 0.5); s.renderOrder = 9; api.scene.add(s); LIVE.labels.push({ s, c, tex, key: '' }); }); }
  LIVE.labels.forEach((l, k) => { l.s.visible = vis; if (!vis) return; const ph = phaseOf(k, t), key = api.lang + ph; if (l.key === key) return; l.key = key;
    const g = l.c.getContext('2d'); g.clearRect(0, 0, 512, 128); g.fillStyle = ['#92400e', '#1f2937', '#047857', '#1d4ed8'][ph]; g.beginPath(); g.roundRect(4, 14, 504, 100, 22); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 50px system-ui, sans-serif'; g.fillText('ABCD'[k] + ' · ' + api.L(PHASE[ph]), 256, 66, 480); l.tex.needsUpdate = true; });
}
function onClose(api) {
  LIVE.perf = null;
  if (cutLive !== null && api) { const c = cutLive; cutLive = null; if (api.S.cut !== c) api.ui.setCut(c); }
  if (api && api.setFlowRate) api.setFlowRate(1);
}

export default {
  id: 'psa-adsorber', kicker: T('Equipment3D · ถังดูดซับ PSA', 'Equipment3D · PSA adsorption vessel'),
  title: T('Pressure Swing Adsorption Vessel', 'Pressure Swing Adsorption Vessel'),
  subtitle: T('โมเดลเชิงสอน: ขนาดตาม Towler & Sinnott Ex 16.1 (แยกมีเทน 40 % ออกจากก๊าซผสมไฮโดรเจน 1000 kmol/h ด้วย zeolite 5A สี่ถัง 2.74 × 11.0 m) · ถัง A ละเอียด อีกสามถังแบบย่อ', 'Teaching composite: sizes from Towler & Sinnott Ex 16.1 (40 % methane removed from 1000 kmol/h of hydrogen-rich gas on zeolite 5A, four vessels 2.74 × 11.0 m) · vessel A in detail, the other three simplified'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำจาก BP (2002) Hazards of Nitrogen and Catalyst Handling, Kister (1990) และ 29 CFR 1910.146/.147 หนังสือของ BP เขียนสำหรับ catalyst เป็นหลักและกล่าวถึงตัวดูดซับที่ p. 31 ส่วน Kister เขียนสำหรับหอกลั่น ใช้ที่นี่โดยอนุโลม ให้ทำตามขั้นตอนของโรงงานเสมอ', 'Step order arranged by the author from BP (2002) Hazards of Nitrogen and Catalyst Handling, Kister (1990) and 29 CFR 1910.146/.147. The BP booklet is mainly about catalysts and discusses adsorbents on p. 31; Kister writes for distillation columns. Both are applied here by analogy. Always follow the site’s own procedure.'),
  parts, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.075, onStep, onFrame, init(api) { api.controls.addEventListener('start', () => { fly = null; }); api.setCycle = t => { LIVE.t = ((t % TCYC) + TCYC) % TCYC; }; },
  lotoAt: V0.drops.map(([x, , z]) => [x + (z === HZ.off || z === HZ.purge ? 0.75 : -0.35), YV + 0.75, z, 'valves']), lotoScale: 4.5,
  about, proportions, whatIf: { ...whatIf, toPerf: id => { Object.assign(P, ADEF, CASES[id], { tab: 'live', u: 1 }); } },
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x2563eb,
  viewDir: [0.55, 0.20, 1.0], viewDist: 1.05,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: vessel diameter and tangent length, adsorbent, flows and pressures from Towler &amp; Sinnott Ex 16.1; ball layers, adsorbent depth and support grid from their Fig. 16.5. Vessel A is drawn in detail; vessels B, C and D, the four headers and four valves per vessel are the author’s simplified arrangement. The book names adsorption, depressurisation, regeneration with a sweep of product gas, and repressurisation, but gives only the 300 s adsorption time: equal quarters of the cycle, upward flow in regeneration and the way methane leaves the bed are illustrative, and the animation runs 25 times faster than real time. The wall, nozzles, skirt, manhole, platform, discharge line, drum, vent, nitrogen connection and blinds are visual. Not modelled: pressure equalisation between beds, heat of adsorption, layered beds, off-gas drum and temperature swing.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. §16.2.1, pp. 590–594; Eqs 16.1–16.2; Figs. 16.1–16.5; Ex 16.1, pp. 594–595 (isotherm and bulk density of Yang et al., 1997, as cited there).',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i> (1st ed., Booklet Ten). pp. 4–8, 10–18, 20–21, 23, 25–26, 30–37, 43–45, 49.',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. Sec. 10.3, pp. 259–261; Sec. 11.3, pp. 289–291; Sec. 11.4, pp. 291–294; Sec. 11.5, pp. 294–295.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), pp. 467–468; (d)(4)–(6), p. 472. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3), p. 494.',
  ],
};
