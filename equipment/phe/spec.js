// Gasketed plate heat exchanger — Equipment3D item 10 (A2)
// Duty and plate sizes from Towler & Sinnott (2022) Ex 19.13; components and names after API 662 (1995) and the Alfa Laval manuals (2019, 2026).
// Frame, bolts, lines, valves, plate outline and corrugation pattern are the author's (visual).
import * as M from './model.js';
import * as G from './geom.js';
import { mat } from '../../engine/geo.js';
import { whatIf as WI, proportions, about, CASES } from './about.js';

const { at, group, boxG, tube, YC, ZC, PZ, PY, A0, CT, CH, CW, BAR, NMAX, YT, YB, ZM, ZW, XTEE, XBL, XV, XE, SP, LINES, TBY, LBY } = G;
const T = (th, en) => ({ th, en });
const same = s => T(s, s);
const TS = p => same('Towler & Sinnott (2022), ' + p), API = p => same('API Std 662 (1995), ' + p), A19 = 'Alfa Laval 200000423-1-EN-GB (2019), ', A26 = 'Alfa Laval 200019583-2-EN-GB (2026), ';
const VIS = T('เชิงภาพทั้งหมด', 'All visual'), OWN = T('คำอธิบายทั่วไปของผู้จัดทำ', 'General description by the author');
const E = M.EX, DEF = M.DEF, LIVE0 = M.live(DEF), BOOK = M.book(), CHK = M.areaCheck(), f1 = (v, d = 1) => v.toFixed(d);
const Amm = A0 * 1000, KEYS = Object.keys(LINES);

// ---------- materials ----------
let MAT;
function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x);
  const plate = (c, dir) => m(c, 0.65, 0.36, { normalMap: G.chevron(T3, dir), normalScale: new T3.Vector2(1, 1) });
  MAT = {
    cover: m(0x3f6f9f, 0.35, 0.5), press: m(0x4f86b8, 0.35, 0.5), lining: m(0xd6dbe0, 0.75, 0.3), bar: m(0xb7c0c8, 0.7, 0.32), column: m(0x51606e, 0.4, 0.55), foot: m(0x3b4753, 0.35, 0.6),
    plateA: plate(0xd3d9de, 1), plateB: plate(0xb4bec7, -1), endI: plate(0xe2c48d, 1), endII: plate(0xe2c48d, -1), edge: m(0xaab4bd, 0.65, 0.4), gasW: m(0x1b1f24, 0.05, 0.85), gasM: m(0x4a2f57, 0.05, 0.8),
    bolt: m(0x6b7280, 0.75, 0.35), lbolt: m(0x8b6f3d, 0.7, 0.4), sleeve: m(0xe7e3d4, 0.05, 0.6), shroud: m(0x9fc3d9, 0.2, 0.25, { transparent: true, opacity: 0.24, depthWrite: false }), tray: m(0x7b8794, 0.55, 0.45),
    fluidM: m(0xffffff, 0, 0.5, { vertexColors: true }), fluidW: m(0xffffff, 0, 0.5, { vertexColors: true }), mIn: m(0xc2410c, 0.3, 0.5), mOut: m(0xe08a3c, 0.3, 0.5), wIn: m(0x1d4ed8, 0.3, 0.5), wOut: m(0x3aa0c4, 0.3, 0.5),
    valve: m(0x2f5d50, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), blind: m(0xe0a100, 0.5, 0.45), steel: m(0x7b8794, 0.45, 0.55), copper: m(0xb0713a, 0.7, 0.4), foul: m(0x7a4a24, 0.05, 0.95), red: m(0xdc2626, 0.1, 0.6),
    hoseN: m(0x15803d, 0.05, 0.7), hoseW: m(0x2563eb, 0.05, 0.7), hoseD: m(0x374151, 0.05, 0.8), dropM: m(0xc2410c, 0, 0.3), dropW: m(0x1d4ed8, 0, 0.3), rag: m(0xf3f4f6, 0, 0.9),
  };
  ['shroud', 'fluidM', 'fluidW', 'foul', 'red', 'hoseN', 'hoseW', 'hoseD', 'dropM', 'dropW', 'edge'].forEach(k => { MAT[k].userData.noHatch = true; });
  Object.entries({ plateA: 0x64748b, plateB: 0x64748b, endI: 0xb08a3e, endII: 0xb08a3e, gasW: 0x111827, gasM: 0x4a2f57, press: 0x6f9fd0, cover: 0x5b8cc0 }).forEach(([k, c]) => { MAT[k].userData.capColor = c; });
  return MAT;
}

// ---------- the plate pack: one layout drives every plate, gasket and channel ----------
const LIVE = { step: -1, fault: null, perf: null, key: '', mesh: {}, split: {}, hose: {}, cap: {}, t: 0 };
function inst(T3, g, m, n) { const o = new T3.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(T3.DynamicDrawUsage); o.frustumCulled = false; return o; }
// N plates between x = 0 and the pressure plate at xp; mode 'pack' (tight or evenly slack), 'open' (two stacks) or 'explode' (six plates pulled apart)
function layout(N, gap, xp, ex) {
  const tw = E.tw, p = tw + gap, x = [], A = N * tw + (N - 1) * gap, even = (xp - tw) / (N - 1);
  if (ex > 0.001) { const d = 0.17 * ex; for (let i = 0; i < N; i++) x.push(i <= 6 ? i * (p + d) : i === N - 1 ? xp - tw - 0.10 * ex : xp - tw - 0.20 * ex - (N - 2 - i) * p); return { x, tight: ex < 0.03 }; }
  const o = Math.min(1, Math.max(0, (xp - 1.3 * A) / 0.5)), h = Math.floor(N / 2), q = Math.max(p, 0.0052);
  for (let i = 0; i < N; i++) x.push((1 - o) * i * even + o * (i < h ? i * q : xp - tw - (N - 1 - i) * q));
  return { x, tight: xp < 1.02 * A };
}
function applyPack(api, st) {                                      // st: N, gap, xp, ex, wrong, skew, drained, foul
  const key = JSON.stringify([st.N, st.gap.toFixed(5), st.xp.toFixed(4), st.ex.toFixed(3), st.wrong, st.skew, st.drained, st.foul, st.win, st.lod]); if (key === LIVE.key) return; LIVE.key = key;
  const T3 = api.THREE, m = new T3.Matrix4(), { x, tight } = layout(st.N, st.gap, st.xp, st.ex), N = st.N, K = LIVE.mesh, n = { pA: 0, pB: 0, eA: 0, eB: 0, gW: 0, gM: 0, fW: 0, fM: 0, foul: 0 };
  const red = new T3.Color(0xff3b30), white = new T3.Color(0xffffff);
  const put = (k, px, sx, i, col) => { const o = K[k], sh = st.skew * i / (N - 1); m.set(sx, 0, sh, px, 0, 1, 0, YC, 0, 0, 1, ZC, 0, 0, 0, 1); o.setMatrixAt(n[k], m); if (col) o.setColorAt(n[k], col); n[k]++; };
  if (st.lod && tight) {                                           // seen from afar the 3.75 mm pitch is finer than a pixel: one stripe stands for five channels
    for (let j = 0, i = 0; i < N - 1; i += 5, j++) { const e = Math.min(N - 1, i + 5), x0 = x[i] + E.tw, w = x[e] - x0, wat = j % 2 === 0; if (i > 0) put(j % 2 ? 'pB' : 'pA', x[i], E.tw, i);
      put(wat ? 'gW' : 'gM', x0, w, i); if (!st.drained) put(wat ? 'fW' : 'fM', x0 + w * 0.03, w * 0.94, i); }
    for (let i = 0; i < N; i++) put(i % 2 ? 'eB' : 'eA', x[i] + E.tw / 2, (st.gap + E.tw) * 0.96, i, white);
  } else for (let i = 0; i < N; i++) {
    if (st.win && (i < st.win[0] || i > st.win[1])) continue;        // a close-up of the section draws only the plates in view
    const turned = (i + (st.wrong && i > 60 ? 1 : 0)) % 2, bad = st.wrong && (i === 60 || i === 61);
    if (i > 0 && i < N - 1) put(turned ? 'pB' : 'pA', x[i], E.tw, i);
    const pitch = tight ? st.gap + E.tw : 0.0036; put(turned ? 'eB' : 'eA', x[i] + E.tw / 2, pitch * 0.96, i, bad ? red : white);
    if (i === N - 1) break;
    const wat = i % 2 === 0, slack = x[i + 1] - x[i] - E.tw, gx = st.ex > 0.001 && slack > 0.02 ? slack / 2 : 0;    // channel i lies between plates i and i+1; the first one carries water
    put(wat ? 'gW' : 'gM', x[i] + E.tw + gx, Math.min(slack, st.gap * 1.1), i);
    if (tight && !st.drained) put(wat ? 'fW' : 'fM', x[i] + E.tw + st.gap * 0.02, st.gap * 0.96, i);
    if (st.foul && wat && st.ex < 0.001 && !(st.foul === 'half' && i < N / 2)) { put('foul', x[i] + E.tw, st.gap * 0.22, i); put('foul', x[i + 1] - st.gap * 0.22, st.gap * 0.22, i); }
  }
  for (const k in n) { K[k].count = n[k]; K[k].instanceMatrix.needsUpdate = true; if (K[k].instanceColor) K[k].instanceColor.needsUpdate = true; K[k].boundingSphere = null; K[k].boundingBox = null; }
  K.endII.position.x = x[0]; K.endI.position.x = x[N - 1]; K.endI.matrixAutoUpdate = K.endII.matrixAutoUpdate = true;
  LIVE.x = x; LIVE.ports.visible = tight && !st.drained && !st.win; LIVE.ports.scale.x = Math.max(0.01, st.xp - E.tw);
}

// ---------- enlarged section for What if ----------
const BX = 1.52, ZX = 40, TC = [[25, 0x1d4ed8], [42, 0x7fd3e6], [58, 0xf5d9a8], [95, 0xd9400c]];   // place, magnification, colour of a temperature
function drawBig(api, v, pos, on) {
  const T3 = api.THREE, B = LIVE.bc;
  if (!LIVE.gr) {
    const mk = () => { const q = new T3.InstancedMesh(new T3.SphereGeometry(0.0095, 8, 6), new T3.MeshBasicMaterial({ color: 0xffffff }), 22); q.frustumCulled = false; api.scene.add(q); return q; }; LIVE.gr = { M: mk(), W: mk() };
    LIVE.lab = [0, 1, 2, 3].map(() => { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 128; const tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; const q = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); q.renderOrder = 9; q.userData = { cv, txt: '' }; api.scene.add(q); return q; });
  }
  const lab = on && !!v && api.stage.clientWidth >= 520; LIVE.gr.M.visible = LIVE.gr.W.visible = on; LIVE.lab.forEach(q => { q.visible = lab; }); if (!on) return;
  const st = v ?? { gap: E.gap, rf: 1, uM: LIVE0.M.u, uW: LIVE0.W.u, T2: LIVE0.T2, t2: LIVE0.t2 }, g = ZX * st.gap, t = ZX * E.tw / 2, d = 0.007 * st.rf, xM = BX - t - g / 2, xW = BX + t + g / 2;
  B.M.scale.x = B.W.scale.x = g; B.M.position.x = xM; B.W.position.x = xW; B.pl.position.x = xM - g / 2 - t; B.pr.position.x = xW + g / 2 + t; [B.dM, B.dW].forEach(o => { o.visible = d > 0; o.scale.x = Math.max(d, 1e-4); }); B.dM.position.x = BX - t - d / 2; B.dW.position.x = BX + t + d / 2;
  const key = st.T2.toFixed(1) + '|' + st.t2.toFixed(1);
  if (LIVE.tk !== key) { LIVE.tk = key; const a = E.T1 - st.t2, b = st.T2 - E.t1, ca = new T3.Color(), cb = new T3.Color();      // counter-current profile: the temperature difference changes exponentially along the plate
    const col = x => { let i = 1; while (i < TC.length - 1 && TC[i][0] < x) i++; const [p, q] = [TC[i - 1], TC[i]]; return ca.setHex(p[1]).lerp(cb.setHex(q[1]), Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0])))); };
    for (const [o, f] of [[B.M, q => st.T2 + (E.T1 - st.T2) * q], [B.W, q => E.t1 + (st.t2 - E.t1) * q]]) { const y = o.geometry.attributes.position, c = o.geometry.attributes.color; for (let i = 0; i < y.count; i++) { const z = y.getY(i) / E.L + 0.5, q = Math.abs(a - b) < 0.02 ? z : (b * (a / b) ** z - b) / (a - b); const k = col(f(q)); c.setXYZ(i, k.r, k.g, k.b); } c.needsUpdate = true; } }
  const m = LIVE.m4 ??= new T3.Matrix4();
  for (const [o, x, u, dir] of [[LIVE.gr.M, xM - d / 2, st.uM, -1], [LIVE.gr.W, xW + d / 2, st.uW, 1]]) { for (let i = 0; i < 22; i++) { const s = (((pos * u * 0.45 + i / 22) % 1) + 1) % 1, y = (dir > 0 ? s : 1 - s) - 0.5; m.makeTranslation(x + (g - d) * 0.30 * Math.sin(y * 55 + i * 2.4), YC + y * (E.L - 0.03), 0.052); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; }
  if (lab) { const th = api.lang === 'th', W = [[th ? 'เมทานอลเข้า' : 'Methanol in', E.T1, -1, 1], [th ? 'เมทานอลออก' : 'Methanol out', st.T2, -1, -1], [th ? 'น้ำออก' : 'Water out', st.t2, 1, 1], [th ? 'น้ำเข้า' : 'Water in', E.t1, 1, -1]];
    LIVE.lab.forEach((q, i) => { const [n, x, sx, sy] = W[i], tx = n + '|' + f1(x) + ' °C'; q.scale.set(0.48, 0.16, 1); q.position.set(sx < 0 ? xM - g / 2 - 0.29 : xW + g / 2 + 0.29, YC + sy * 0.66, 0.06);
      if (q.userData.txt === tx + sx) return; q.userData.txt = tx + sx; const c = q.userData.cv.getContext('2d'); c.clearRect(0, 0, 384, 128); c.font = '600 42px system-ui, "Noto Sans Thai", sans-serif'; c.textAlign = sx < 0 ? 'right' : 'left'; c.textBaseline = 'middle'; const X = sx < 0 ? 372 : 12; const L = tx.split('|'), w = Math.max(...L.map(k => c.measureText(k).width)) + 20; c.fillStyle = 'rgba(255,255,255,.86)'; c.beginPath(); c.roundRect(sx < 0 ? 382 - w : 2, 6, w, 116, 12); c.fill(); c.fillStyle = sx < 0 ? '#9a3412' : '#1e3a8a'; c.fillText(L[0], X, 38); c.fillText(L[1], X, 90); q.material.map.needsUpdate = true; }); }
}

// ---------- parts ----------
const nm = (name, o) => { o.name = name; return o; };
const LR = (T3, id, f) => { const R = f(1), L = f(-1); LIVE.split[id] = L; return group(T3, R, L); };   // the two sides move apart: the engine moves the part, onFrame mirrors the far side
const parts = [
  { id: 'frame', tag: '', name: T('แผ่นหน้ายึดอยู่กับที่ (Fixed cover, frame plate)', 'Fixed cover (frame plate)'), explode: [0, 0, 0],
    func: T('แผ่นหนาที่ไม่เคลื่อนที่ รับแรงอัดของ pack และเป็นที่ต่อท่อทั้งสี่ ในเครื่องแบบไหลผ่านรอบเดียว API 662 ให้หัวต่อทุกตัวอยู่ที่แผ่นนี้ จึงเปิด pack ได้โดยไม่ต้องถอดท่อ', 'The thick plate that never moves. It takes the clamping force of the pack and carries all four pipe connections. For single-pass exchangers API 662 puts every connection here, so the pack can be opened without disconnecting pipes.'),
    funcRef: same('API Std 662 (1995), 8.5.2a, p. 3; Fig. 1, p. 2; ' + A19 + 'p. 11'), dimRef: T('รูพอร์ต 100 mm ตาม Ex 19.13 ขนาดแผ่นและความหนา 50 mm เป็นเชิงภาพ รูพอร์ตบุด้วยแหวนโลหะ', '100 mm ports from Ex 19.13; plate size and 50 mm thickness visual. The ports are drawn with a metal lining'),
    build(T3) { const M_ = mats(T3), ring = KEYS.map(k => G.ringX(T3, 0.050, 0.053, -CT, 0.0002, 28).translate(0, ...LINES[k]));
      return group(T3, at(T3, G.coverGeo(T3, true), M_.cover), nm('ring', at(T3, G.plain(ring), M_.lining)), at(T3, G.plain([boxG(T3, 0.05, 0.03, 0.012, [-0.025, 0.42, ZC + CW + 0.006]), G.cylY(T3, 0.008, 0.43, 0.46, 10).translate(-0.025, 0, ZC + CW + 0.006)]), M_.copper)); } },
  { id: 'press', tag: '', name: T('แผ่นหน้าเลื่อนได้ (Movable cover, pressure plate)', 'Movable cover (pressure plate)'), explode: [1.30, 0, 0],
    func: T('กด pack เข้ากับแผ่นหน้าอยู่กับที่ แขวนบนคานบนด้วยลูกล้อ เมื่อถอดสลักแล้วจึงเลื่อนออกไปได้ ทำให้เข้าถึงทุกแผ่น และเพิ่มหรือลดจำนวนแผ่นได้', 'Presses the pack against the fixed cover. It hangs on the carrying bar by rollers, so with the bolts out it slides away and gives access to every plate. Plates can also be added or taken out.'),
    funcRef: same(A26 + 'p. 18; GIR 077 (2000), p. 21; API Std 662 (1995), 8.1.1, p. 3'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), r = [-0.022, 0.022].map(z => { const g = new T3.CylinderGeometry(0.022, 0.022, 0.018, 20); g.rotateX(Math.PI / 2); g.translate(CT / 2, YC + 1.130, ZC + z); return g; });
      LIVE.press = group(T3, at(T3, G.coverGeo(T3, false), M_.press), at(T3, G.plain([...r, boxG(T3, 0.03, 0.05, 0.11, [CT / 2, YC + CH + 0.022, ZC])]), M_.steel)); LIVE.press.position.x = A0; return group(T3, LIVE.press); } },
  { id: 'plates', tag: '', name: T('แผ่นแลกเปลี่ยนความร้อน (Channel plates)', 'Channel plates'), explode: [0, 0, 0],
    func: T(`แผ่นไทเทเนียมบาง ${E.tw * 1000} mm จำนวน 119 แผ่น ด้านหนึ่งเป็นเมทานอล อีกด้านเป็นน้ำ รอยพับทำให้การไหลปั่นป่วนและให้แผ่นค้ำกันรับความดันต่าง แผ่นถัดกันแขวนกลับหัวสลับกัน รอยพับจึงไขว้กัน Ex 19.13 เลือกไทเทเนียมเพราะน้ำหล่อเย็นเป็นน้ำกร่อย`, `119 titanium plates, ${E.tw * 1000} mm thick, with methanol on one side and water on the other. The corrugation makes the flow turbulent and lets the plates support each other against pressure differences. Every second plate hangs the other way up, so the corrugations cross. Ex 19.13 uses titanium because the coolant is brackish water.`),
    funcRef: same('Towler & Sinnott (2022), Ex 19.13, pp. 916–917; ' + A26 + 'pp. 18, 36; ' + A19 + 'p. 40'), dimRef: T('พื้นที่ใช้งาน 1.5 × 0.5 m หนา 0.75 mm และพอร์ต 100 mm ตาม Ex 19.13 ขอบแผ่น 1.96 × 0.66 m และลายก้างปลาเป็นเชิงภาพ ลายวาดด้วยแสงเงา ภาพตัดจึงเห็นแผ่นเรียบ', 'Effective area 1.5 × 0.5 m, 0.75 mm thickness and 100 mm ports from Ex 19.13. Plate outline 1.96 × 0.66 m and the chevron pattern visual; the pattern is shading only, so plates look flat in section'),
    build(T3) { const M_ = mats(T3), K = LIVE.mesh, g = G.plateGeo(T3); K.pA = inst(T3, g, M_.plateA, NMAX); K.pB = inst(T3, g, M_.plateB, NMAX); K.eA = inst(T3, G.edgeGeo(T3, false), M_.edge, NMAX); K.eB = inst(T3, G.edgeGeo(T3, true), M_.edge, NMAX); K.foul = inst(T3, boxG(T3, 1, 1.44, 0.49, [0.5, 0, 0]), M_.foul, 2 * NMAX);
      const holeG = new T3.SphereGeometry(0.0035, 12, 8); LIVE.pit = at(T3, holeG, M_.red, [0, YC + 0.12, -0.002]); LIVE.pit.visible = false;
      LIVE.one = group(T3, at(T3, G.plateGeo(T3), M_.plateA), at(T3, G.gasketGeo(T3, true), M_.gasW)); LIVE.one.children[0].scale.x = E.tw * 2; LIVE.one.children[1].scale.x = 0.004; LIVE.one.children[1].position.x = E.tw * 2; LIVE.one.position.set(0.62, YC - 0.12, ZC + 1.0); LIVE.one.visible = false;
      return group(T3, K.pA, K.pB, K.eA, K.eB, K.foul, LIVE.pit, LIVE.one); } },
  { id: 'gaskets', tag: '', name: T('ปะเก็น (Plate gaskets)', 'Plate gaskets'), explode: [0, 0, 0],
    func: T('ปะเก็นยางในร่องของทุกแผ่น กันรั่วออกข้างนอก และเลือกว่าช่องไหนเปิดรับของไหลใด ช่องน้ำ (ดำ) และช่องเมทานอล (ม่วง) สลับกัน รูพอร์ตที่ไม่ใช้ในช่องนั้นมีวงแหวนแยกและมีช่องระบายออกอากาศคั่น ถ้ารั่วตรงนี้จะเห็นข้างนอกก่อน ไม่ใช่ปนกันข้างใน', 'Rubber gaskets in a groove of every plate. They seal the pack from the outside and decide which channel each fluid can enter: water (black) and methanol (purple) alternate. The ports a channel does not use have their own ring, with a vented space in between. A leak there shows outside before the fluids can mix.'),
    funcRef: same('API Std 662 (1995), 8.7.1–8.7.4, p. 4; ' + A26 + 'p. 36; GIR 077 (2000), p. 22'), dimRef: T(`ช่องห่าง 3 mm ตาม Ex 19.13 รูปร่างปะเก็นเป็นเชิงภาพ หนังสือไม่ระบุชนิดยาง เมทานอลเข้า 95 °C ซึ่งเกินขีดจำกัดของ SBR (85 °C, Table 19.7) ปะเก็นของแผ่นปลายไม่ได้วาด`, `3 mm gap from Ex 19.13, gasket shape visual. The book names no rubber; methanol enters at 95 °C, above the limit for SBR (85 °C, Table 19.7). The special gaskets of the end plates are not drawn`),
    build(T3) { const M_ = mats(T3), K = LIVE.mesh; K.gW = inst(T3, G.gasketGeo(T3, true), M_.gasW, NMAX); K.gM = inst(T3, G.gasketGeo(T3, false), M_.gasM, NMAX); return group(T3, K.gW, K.gM); } },
  { id: 'fluids', tag: '', name: T('ของไหลในช่อง (Channels)', 'The two fluids in their channels'), noShadow: true, explode: [0, 0, 0],
    func: T('เมทานอลร้อน 100,000 kg/h (ส้ม) ไหลลง 60 ช่อง น้ำกร่อย 68.9 kg/s (น้ำเงิน) ไหลขึ้นอีก 60 ช่อง สวนทางกันเกือบสมบูรณ์ ช่องกว้างเพียง 3 mm จึงปั่นป่วนที่ความเร็วต่ำ สีไล่จากร้อนไปเย็น เมื่อมองจากไกล ภาพตัดวาดหนึ่งแถบแทนห้าช่อง ซูมเข้าไปจะเห็นครบ 120 ช่อง', 'Hot methanol, 100,000 kg/h (orange), runs down 60 channels; brackish water, 68.9 kg/s (blue), runs up the other 60. The flow is almost fully counter-current. The channels are only 3 mm wide, so the flow is turbulent at low velocity. The colours run from hot to cold. From a distance the cutaway draws one stripe for every five channels; zoom in to see all 120.'),
    funcRef: TS('Ex 19.13, pp. 916–917; p. 912'), dimRef: T('จำนวนช่องและช่องห่างตาม Ex 19.13 การให้เมทานอลลงและน้ำขึ้นเป็นการจัดของผู้จัดทำ', 'Number of channels and gap from Ex 19.13. Methanol down and water up is the author’s arrangement'),
    build(T3) { const M_ = mats(T3), K = LIVE.mesh; K.fW = inst(T3, G.fluidGeo(T3, true, 0x7fd3e6, 0x1d4ed8), M_.fluidW, NMAX); K.fM = inst(T3, G.fluidGeo(T3, false, 0xd9400c, 0xf5b971), M_.fluidM, NMAX);
      const rod = (k, c) => { const g = G.cylX(T3, 0.0485, 0, 1, 20).translate(0, ...LINES[k]), n = g.attributes.position.count, C = new T3.Color(c); g.setAttribute('color', new T3.Float32BufferAttribute(Array.from({ length: n }, () => [C.r, C.g, C.b]).flat(), 3)); return g; };
      LIVE.ports = group(T3, nm('ports', at(T3, G.plain([rod('mIn', 0xd9400c), rod('mOut', 0xf5b971)]), M_.fluidM)), at(T3, G.plain([rod('wIn', 0x1d4ed8), rod('wOut', 0x7fd3e6)]), M_.fluidW));
      return group(T3, K.fW, K.fM, LIVE.ports); } },
  { id: 'endII', tag: '', name: T('แผ่นปลาย II ด้านแผ่นหน้าอยู่กับที่ (End plate II)', 'End plate II, next to the fixed cover'), explode: [0, 0, 0],
    func: T('กันของไหลไม่ให้สัมผัสแผ่นหน้า ของไหลอยู่ด้านเดียว จึงไม่นับเป็นพื้นที่ถ่ายเทความร้อน จำนวนแผ่นที่ใช้งานจึงเท่ากับทั้งหมดลบสอง', 'Keeps the fluids off the cover. It has fluid on one side only, so it does not count as heat transfer area: the effective number of plates is the total less two.'),
    funcRef: same('API Std 662 (1995), 4.8, p. 1; ' + A26 + 'p. 18; Towler & Sinnott (2022), p. 915'), dimRef: T('มีรูพอร์ตสี่รู สีทองใช้แยกให้เห็น', 'Has the four port holes; the gold colour is only to tell it apart'),
    build(T3) { const o = nm('plate', at(T3, G.plateGeo(T3), mats(T3).endII, [0, YC, ZC])); o.scale.x = E.tw; LIVE.mesh.endII = o; return group(T3, o); } },
  { id: 'endI', tag: '', name: T('แผ่นปลาย I ด้านแผ่นหน้าเลื่อนได้ (End plate I)', 'End plate I, next to the movable cover'), explode: [0, 0, 0],
    func: T('แผ่นสุดท้ายของ pack กันของไหลไม่ให้ถึงแผ่นหน้าเลื่อนได้ ในเครื่องแบบไหลผ่านรอบเดียวนี้วาดให้ไม่มีรูพอร์ต ของไหลจึงต้องกลับออกทางแผ่นหน้าอยู่กับที่', 'The last plate of the pack; it keeps the fluids off the movable cover. In this single-pass unit it is drawn without port holes, so both streams have to leave through the fixed cover.'),
    funcRef: same('API Std 662 (1995), 4.8, p. 1; ' + A26 + 'p. 18'), dimRef: T('แบบไม่มีรูเป็นการจัดของผู้จัดทำให้ตรงกับหัวต่อที่อยู่ด้านเดียว', 'Drawn without holes by the author, to match connections on one side only'),
    build(T3) { const o = at(T3, G.plateGeo(T3, false), mats(T3).endI, [0, YC, ZC]); o.scale.x = E.tw; LIVE.mesh.endI = o; return group(T3, o); } },
  { id: 'carry', tag: '', name: T('คานบนรับน้ำหนัก (Carrying bar)', 'Carrying bar'), noCut: true, explode: [0, 0.22, 0],
    func: T('รับน้ำหนักแผ่นทั้งหมดและแผ่นหน้าเลื่อนได้ แผ่นแขวนและเลื่อนไปตามคานนี้ API 662 ให้ออกแบบรับได้อย่างน้อย 1.5 เท่าของน้ำหนัก pack ที่เต็มด้วยน้ำรวมกับแผ่นหน้าเลื่อนได้', 'Carries all the plates and the movable cover, which slide along it. API 662 asks for at least 1.5 times the weight of the movable cover and the largest pack filled with water.'),
    funcRef: API('8.5.1b, 8.5.4, p. 3'), dimRef: T('รูปตัว I และความยาว 2.05 m เป็นเชิงภาพ ยาวพอให้เปิด pack และเพิ่มแผ่นได้อย่างน้อย 20 % (API 662, 8.1.1)', 'I-section and 2.05 m length visual; long enough to open the pack and to add at least 20 % more plates (API 662, 8.1.1)'),
    build(T3) { const y = YC, L = BAR, b = (h, w, yy) => boxG(T3, L, h, w, [L / 2, yy, ZC]); return at(T3, G.plain([b(0.013, 0.062, y + 1.0265), b(0.062, 0.012, y + 1.064), b(0.013, 0.062, y + 1.1015)]), mats(T3).bar); } },
  { id: 'guide', tag: '', name: T('คานล่างนำแนว (Guide bar)', 'Guide bar'), noCut: true, explode: [0, -0.16, 0],
    func: T('คุมปลายล่างของแผ่นให้อยู่ในแนว แต่ไม่รับน้ำหนักแผ่น', 'Keeps the lower ends of the plates in line. It does not carry them.'),
    funcRef: same('API Std 662 (1995), 8.5.1b, p. 3; ' + A19 + 'p. 11'), dimRef: VIS,
    build(T3) { return at(T3, boxG(T3, BAR, 0.05, 0.046, [BAR / 2, YC - 0.994, ZC]), mats(T3).bar); } },
  { id: 'column', tag: '', name: T('เสารับปลายคาน (Support column)', 'Support column'), noCut: true, explode: [0.30, 0, 0],
    func: T('รับปลายคานบนและคานล่าง ช่องว่างระหว่างเสากับแผ่นหน้าเลื่อนได้คือที่สำหรับเปิด pack', 'Holds the far ends of both bars. The space between it and the movable cover is the room needed to open the pack.'),
    funcRef: same('API Std 662 (1995), 8.5.5, p. 4; ' + A26 + 'p. 18'), dimRef: VIS,
    build(T3) { return at(T3, G.plain([boxG(T3, 0.09, YC + 1.15, 0.12, [BAR + 0.045, (YC + 1.15) / 2, ZC]), boxG(T3, 0.24, 0.02, 0.34, [BAR + 0.045, 0.01, ZC])]), mats(T3).column); } },
  { id: 'feet', tag: '', name: T('ขาตั้ง (Mounting feet)', 'Mounting feet'), noCut: true, explode: [0, 0, 0],
    func: T('ยึดแผ่นหน้าอยู่กับที่กับฐาน API 662 ให้มีอย่างน้อยสองขาที่แผ่นนี้', 'Fix the fixed cover to the foundation. API 662 asks for at least two feet here.'),
    funcRef: same('API Std 662 (1995), 8.5.5, p. 4; ' + A26 + 'p. 18'), dimRef: VIS,
    build(T3) { return at(T3, G.plain([1, -1].flatMap(s => [boxG(T3, 0.012, 0.34, 0.16, [-CT - 0.006, 0.17, ZC + s * 0.32]), boxG(T3, 0.20, 0.014, 0.16, [-CT - 0.10, 0.007, ZC + s * 0.32]), boxG(T3, CT, 0.24, 0.10, [-CT / 2, 0.12, ZC + s * 0.32])])), mats(T3).foot); } },
  { id: 'tbolts', tag: '', name: T('สลักขัน pack สี่ตัว (Tightening bolts)', 'Tightening bolts (four)'), explode: [0, 0, 0.26],
    func: T(`อัด pack ให้ถึงระยะ A และรับแรงหลัก ใช้สี่ตัวนี้เปิดและปิดเครื่อง โดยไล่ขันแนวทแยง ระยะ A คือค่าที่ต้องได้ แรงบิดเป็นเพียงขีดจำกัดบน ของเครื่องนี้ A ประมาณ ${f1(Amm, 0)} mm (ผู้จัดทำคำนวณจากจำนวนแผ่น ความหนา และช่องห่าง)`, `Compress the pack to the A dimension and take most of the force. The unit is opened and closed with these four, turned in diagonal order. The A dimension is what counts; torque is only an upper limit. Here A is about ${f1(Amm, 0)} mm (author’s calculation from plate number, thickness and gap).`),
    funcRef: same(A19 + 'pp. 11, 34–36, 41; ' + A26 + 'p. 49'), dimRef: T('วาดเป็น M30 (API 662 ให้อย่างน้อย 16 mm) ความยาวเป็นเชิงภาพ จำนวนสลักขันกับสลักล็อกต่างกันตามรุ่น', 'Drawn as M30 (API 662 asks for at least 16 mm); length visual. The number of tightening and locking bolts varies between models'),
    build(T3) { const M_ = mats(T3); LIVE.nutT = {}; return LR(T3, 'tbolts', s => { const n = at(T3, G.nutSet(T3, TBY, s, 0.0145), M_.bolt); LIVE.nutT[s] = n; return group(T3, nm('bolt', at(T3, G.boltSet(T3, TBY, s, 1.12, 0.0145), M_.bolt)), n); }); } },
  { id: 'lbolts', tag: '', name: T('สลักล็อกหกตัว (Locking bolts)', 'Locking bolts (six)'), explode: [0, 0, 0.44],
    func: T('กระจายแรงอัดให้สม่ำเสมอทั่วแผ่นหน้า สั้นกว่าสลักขัน ถอดออกก่อนตอนเปิด และใส่กลับทีหลังตอนปิด', 'Spread the clamping force evenly over the covers. They can be shorter than the tightening bolts. They come off first when opening and go back later when closing.'),
    funcRef: same(A19 + 'pp. 34–36; ' + A26 + 'pp. 18, 35, 51'), dimRef: T('จำนวนและขนาดเป็นเชิงภาพ สีทองแดงใช้แยกให้เห็น', 'Number and size visual; the bronze colour is only to tell them apart'),
    build(T3) { const M_ = mats(T3); LIVE.nutL = {}; return LR(T3, 'lbolts', s => { const n = at(T3, G.nutSet(T3, LBY, s, 0.012), M_.lbolt); LIVE.nutL[s] = n; return group(T3, at(T3, G.boltSet(T3, LBY, s, 0.93, 0.012), M_.lbolt), n); }); } },
  { id: 'sleeves', tag: '', name: T('ปลอกกันเกลียว (Bolt protection)', 'Bolt protection sleeves'), explode: [0.30, 0, 0.26],
    func: T('ปลอกพลาสติกหุ้มเกลียวส่วนที่โผล่ของสลักขัน ไม่ให้เป็นสนิมหรือเปื้อน ถ้าเกลียวฝืด การขันจะไม่สม่ำเสมอ (ข้อหลังผู้จัดทำอนุมาน)', 'Plastic tubes over the free threads of the tightening bolts, against rust and dirt. Threads that bind make the tightening uneven (the last point is the author’s inference).'),
    funcRef: same('API Std 662 (1995), 8.5.3e, p. 3; ' + A19 + 'p. 12'), dimRef: VIS,
    build(T3) { LIVE.slv = {}; return LR(T3, 'sleeves', s => { const o = at(T3, G.sleeveSet(T3, TBY, s), mats(T3).sleeve); LIVE.slv[s] = o; return group(T3, o); }); } },
  { id: 'shroud', tag: '', name: T('แผ่นกันกระเซ็น (Shroud, protection sheet)', 'Shroud (protection sheet)'), noShadow: true, explode: [0, 0, 0.72],
    func: T('แผ่นโลหะปิดด้านข้าง pack ป้องกันคนจากของไหลร้อนหรืออันตรายที่พุ่งออกเมื่อปะเก็นรั่ว ในภาพวาดให้โปร่งใสเพื่อให้เห็น pack', 'Metal sheets beside the pack. They protect people from hot or hazardous liquid if a gasket suddenly leaks. Drawn transparent here so that the pack can be seen.'),
    funcRef: same('API Std 662 (1995), 4.10, p. 1, and 8.5.6, p. 4; ' + A26 + 'p. 19'), dimRef: T('เชิงภาพ API 662 ให้คลุมด้านบนด้วย แต่ในภาพวาดเฉพาะสองข้าง', 'Visual. API 662 has it cover the top as well; only the two sides are drawn'),
    build(T3) { LIVE.shr = {}; return LR(T3, 'shroud', s => { const o = at(T3, boxG(T3, 1, 2.02, 0.004, [0.5, YC, ZC + s * 0.352]), mats(T3).shroud); o.scale.x = A0; o.renderOrder = 3; LIVE.shr[s] = o; return group(T3, o); }); } },
  { id: 'tray', tag: '', name: T('ถาดรองหยด (Drip tray)', 'Drip tray'), noCut: true, explode: [0, 0, 0.55],
    func: T('รองหยดที่รั่ว และของเหลวที่ค้างในช่องตอนเปิด pack', 'Catches drips, and the liquid left in the channels when the pack is opened.'),
    funcRef: same(A26 + 'p. 20; ' + A19 + 'p. 37'), dimRef: VIS,
    build(T3) { const x0 = 0.01, x1 = 1.30, z0 = ZC - 0.31, z1 = ZC + 0.31, y = 0.17, c = (x0 + x1) / 2; return at(T3, G.plain([boxG(T3, x1 - x0, 0.006, z1 - z0, [c, y, ZC]), boxG(T3, x1 - x0, 0.09, 0.006, [c, y + 0.045, z0]), boxG(T3, x1 - x0, 0.09, 0.006, [c, y + 0.045, z1]), boxG(T3, 0.006, 0.09, z1 - z0, [x0, y + 0.045, ZC]), boxG(T3, 0.006, 0.09, z1 - z0, [x1, y + 0.045, ZC]), ...[[x0 + 0.05, z0 + 0.05], [x0 + 0.05, z1 - 0.05], [x1 - 0.05, z0 + 0.05], [x1 - 0.05, z1 - 0.05]].map(([x, z]) => boxG(T3, 0.03, y, 0.03, [x, y / 2, z]))]), mats(T3).tray); } },
  { id: 'mlines', tag: '', name: T('ท่อเมทานอล เข้าบน ออกล่าง', 'Methanol lines, in at the top, out at the bottom'), noCut: true, explode: [-0.55, 0, 0],
    func: T('เมทานอลเข้า 95 °C ด้านบน ออก 40 °C ด้านล่าง ทั้งสองท่อต่อที่แผ่นหน้าอยู่กับที่ พอร์ต 100 mm ทำให้เมทานอลวิ่ง 4.7 m/s ในรูพอร์ต ความดันลดสองในสามจึงเกิดที่พอร์ต', 'Methanol enters at 95 °C at the top and leaves at 40 °C at the bottom, both through the fixed cover. In the 100 mm ports it runs at 4.7 m/s, and two thirds of its pressure drop is lost there.'),
    funcRef: TS('Ex 19.13, pp. 916–918'), dimRef: T('อุณหภูมิ อัตราไหล และขนาดพอร์ตตาม Ex 19.13 การวางบนล่างและแนวท่อเป็นของผู้จัดทำ', 'Temperatures, flow and port size from Ex 19.13; top and bottom positions and pipe runs are the author’s'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.lineGeo(T3, 'mIn'), M_.mIn), at(T3, G.lineGeo(T3, 'mOut'), M_.mOut)); } },
  { id: 'wlines', tag: '', name: T('ท่อน้ำหล่อเย็น เข้าล่าง ออกบน', 'Cooling water lines, in at the bottom, out at the top'), noCut: true, explode: [-0.55, 0, 0],
    func: T('น้ำกร่อย 68.9 kg/s เข้า 25 °C ด้านล่าง ออก 40 °C ด้านบน ความเร็วในรูพอร์ต 8.8 m/s ซึ่งหนังสือเองบอกว่าค่อนข้างสูง ถ้าต้องการให้ความดันลดน้อยลง หนังสือแนะให้ขยายพอร์ต', 'Brackish water, 68.9 kg/s, enters at 25 °C at the bottom and leaves at 40 °C at the top. Its velocity in the ports is 8.8 m/s, which the book itself calls rather high; it suggests a larger port to lower the pressure drop.'),
    funcRef: TS('Ex 19.13, pp. 916, 918'), dimRef: T('อุณหภูมิ อัตราไหล และขนาดพอร์ตตาม Ex 19.13 การวางบนล่างและแนวท่อเป็นของผู้จัดทำ', 'Temperatures, flow and port size from Ex 19.13; top and bottom positions and pipe runs are the author’s'),
    build(T3) { const M_ = mats(T3); return group(T3, at(T3, G.lineGeo(T3, 'wIn'), M_.wIn), at(T3, G.lineGeo(T3, 'wOut'), M_.wOut)); } },
  { id: 'tees', tag: '', name: T('Vent และ drain สี่จุด', 'Vents and drains (four)'), noCut: true, explode: [-0.55, 0, 0],
    func: T('ท่อเล็กมีวาล์วและฝาปิด อยู่ฝั่งเครื่องของ blind ด้านบนไล่อากาศและกันสุญญากาศตอนถ่าย ด้านล่างถ่ายของเหลวออก ใช้เติมน้ำทดสอบได้แม้ใส่ blind อยู่ API 662 ให้เครื่องถ่ายและไล่อากาศได้หมดผ่านหัวต่อ', 'Small lines with a valve and a cap, on the exchanger side of the blinds. The top ones let air out and prevent a vacuum while draining; the bottom ones drain. They also let the unit be filled for testing with the blinds in. API 662 wants the unit to drain and vent fully through its connections.'),
    funcRef: same('API Std 662 (1995), 8.6.5, p. 4; ' + A19 + 'pp. 26–27, 35'), dimRef: T('ตำแหน่งและขนาดเป็นการจัดของผู้จัดทำ ท่ออ่อนปรากฏเฉพาะในขั้นตอนภาคสนาม', 'Position and size arranged by the author; hoses appear only in the field procedure'),
    build(T3) { const M_ = mats(T3), g = KEYS.map(k => G.teeGeo(T3, k)); KEYS.forEach((k, i) => { LIVE.cap[k] = at(T3, g[i].cap, M_.steel); });
      const [, yv, zv] = G.teeEnd('mIn'), [, yd, zd] = G.teeEnd('mOut'), [, ye, ze] = G.teeEnd('wIn'), X = XTEE;
      LIVE.hose = { n2: at(T3, tube(T3, [[X, yv, zv], [X, yv + 0.16, zv], [X, yv + 0.16, 0.55], [X, 0.02, 0.55], [X, 0.02, 1.25]], 0.014), M_.hoseN), dM: at(T3, tube(T3, [[X, yd, zd], [X, 0.10, zd], [X, 0.10, 0.75], [X - 0.5, 0.02, 0.95]], 0.016), M_.hoseD), wM: at(T3, tube(T3, [[X, yd, zd], [X, 0.10, zd], [X, 0.10, 0.75], [X + 0.6, 0.02, 0.95]], 0.016), M_.hoseW), vM: at(T3, tube(T3, [[X, yv, zv], [X, yv + 0.16, zv], [X - 0.55, yv + 0.16, 0.45], [X - 0.55, 0.02, 0.45], [X - 0.55, 0.02, 1.15]], 0.014), M_.hoseD),
        dW: at(T3, tube(T3, [[X, ye, ze], [X, 0.10, ze], [X, 0.10, ze - 0.60], [X - 0.5, 0.02, ze - 0.75]], 0.016), M_.hoseD) };
      Object.values(LIVE.hose).forEach(h => { h.visible = false; });
      return group(T3, at(T3, G.plain(g.map(x => x.body)), M_.valve), at(T3, G.plain(g.map(x => x.lever)), M_.wheel), ...KEYS.map(k => LIVE.cap[k]), ...Object.values(LIVE.hose)); } },
  { id: 'valves', tag: '', name: T('วาล์วตัดแยกสี่ตัว (Isolation valves)', 'Isolation valves (four)'), noCut: true, explode: [-0.55, 0, 0],
    func: T('ปิด ล็อก และติดป้ายก่อนใส่ blind วาล์วอย่างเดียวไม่พอสำหรับงานเปิดเครื่องที่มีสารอันตราย เพราะอาจรั่วหรือถูกเปิดโดยไม่ตั้งใจ', 'Closed, locked and tagged before the blinds go in. Valves alone are not enough when a unit with a hazardous fluid is opened: they may leak or be opened by mistake.'),
    funcRef: same('Kister (1990), p. 259; 29 CFR 1910.147(d)(3)–(4), p. 493'), dimRef: VIS,
    build(T3) { const M_ = mats(T3), g = KEYS.map(k => G.valveGeo(T3, k)); return group(T3, at(T3, G.plain(g.map(x => x.body)), M_.valve), at(T3, G.plain(g.map(x => x.wheel)), M_.wheel)); } },
  { id: 'blinds', tag: '', name: T('Spectacle blind (แผ่นปิดท่อแบบแว่นตา)', 'Spectacle blinds'), noCut: true, noShadow: true, explode: [-0.55, 0, 0],
    func: T('แผ่นรูปเลข 8 ในทั้งสี่สาย ด้านทึบปิดท่อสนิทก่อนเปิด pack และอยู่จนทดสอบรั่วเสร็จ', 'Figure-8 plates in all four lines. The blank side closes the line before the pack is opened and stays there until the leak test is done.'),
    funcRef: same('Kister (1990), pp. 259, 291–293'), dimRef: T('เชิงภาพ แผ่นเลื่อนลงแทนการหมุน', 'Visual; drawn sliding down instead of swinging'),
    build(T3) { return at(T3, G.plain(KEYS.map(k => G.blindGeo(T3, k))), mats(T3).blind); } },
  { id: 'bigch', tag: '', name: T('ภาพขยาย: ช่องเมทานอล แผ่น และช่องน้ำ', 'Enlarged section: methanol channel, plate and water channel'), noCut: true, explode: [0, 0, 0],
    func: T('ใช้ในหน้า What if เพื่อให้เห็นช่องห่าง คราบ ความเร็ว และอุณหภูมิของแต่ละกรณี เมทานอลไหลลงทางซ้าย น้ำไหลขึ้นทางขวา', 'Used on the What if page to show gap, deposit, velocity and temperature of each case. Methanol runs down on the left, water up on the right.'),
    funcRef: TS('Ex 19.13, pp. 916–917'), dimRef: T('ช่องห่างและความหนาแผ่นขยาย 40 เท่า ความสูง 1.5 m เท่าความยาวใช้งานจริง รอยพับไม่ได้วาด ความหนาของคราบเกินจริง', 'Gap and plate thickness enlarged 40 times; the height of 1.5 m is the real effective length. Corrugations are not drawn, and the deposit is thicker than in reality'),
    build(T3) { const M_ = mats(T3), box = (w, h, d, m) => at(T3, new T3.BoxGeometry(w, h, d), m, [BX, YC, 0]), fl = () => { const g = new T3.BoxGeometry(1, E.L, 0.10, 1, 30, 1); g.setAttribute('color', new T3.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const o = at(T3, g, M_.fluidM.clone(), [BX, YC, 0]); o.material.userData.noHatch = true; return o; };
      LIVE.bc = { M: fl(), W: fl(), p: box(ZX * E.tw, 1.56, 0.11, M_.lining), pl: box(ZX * E.tw, 1.56, 0.11, M_.lining), pr: box(ZX * E.tw, 1.56, 0.11, M_.lining), dM: box(1, E.L, 0.104, M_.foul), dW: box(1, E.L, 0.104, M_.foul) };
      const dot = x => at(T3, new T3.SphereGeometry(0.0005, 4, 3), M_.steel, [BX + x, YC, 0]);                // two tiny spheres make the view leave room for the labels
      return group(T3, ...Object.values(LIVE.bc), at(T3, boxG(T3, 0.52, 0.03, 0.20, [BX, YC - 0.80, 0]), M_.steel), at(T3, G.plain([boxG(T3, 0.05, YC - 0.815, 0.05, [BX, (YC - 0.815) / 2, 0]), boxG(T3, 0.40, 0.02, 0.24, [BX, 0.01, 0])]), M_.foot), dot(-0.62), dot(0.62)); } },
];
// ---------- flow paths ----------
const PATHS = [];
{ const p = E.tw + E.gap, xc = i => i * p + E.tw + E.gap / 2;         // channel i: even = water, odd = methanol
  [1, 25, 49, 73, 97, 119].forEach(i => { const x = xc(i), q = (y, z) => [x, YC + y, ZC + z];
    PATHS.push({ color: 0xc2410c, n: 34, wi: p => p.x > 0, pts: [[XE, YT, ZM], [-0.05, YT, ZM], q(PY, PZ), q(0.72, 0.13), q(0.45, 0.02), q(0, 0.0), q(-0.45, 0.02), q(-0.72, 0.13), q(-PY, PZ), [-0.05, YB, ZM], [XE, YB, ZM]] }); });
  [0, 24, 48, 72, 96, 118].forEach(i => { const x = xc(i), q = (y, z) => [x, YC + y, ZC + z];
    PATHS.push({ color: 0x1d4ed8, n: 34, wi: p => p.x > 0, pts: [[XE, YB, ZW], [-0.05, YB, ZW], q(-PY, -PZ), q(-0.72, -0.13), q(-0.45, -0.04), q(0, -0.03), q(0.45, -0.04), q(0.72, -0.13), q(PY, -PZ), [-0.05, YT, ZW], [XE, YT, ZW]] }); }); }

// ---------- field procedure: open the pack, clean it, renew the gaskets ----------
const OP = 0.92, D105 = 0.05 * A0, D120 = 0.20 * A0, ALLT = [0, 1, 2, 3];
const NIO = 'NIOSH Pocket Guide, Methyl alcohol';
const fieldSteps = [
  { highlight: ['fluids', 'gaskets'], title: T('1. รู้จักอันตรายและเตรียมงาน', '1. Know the hazards and prepare'),
    text: T('งานนี้คือเปิด pack เพื่อล้างแผ่นและเปลี่ยนปะเก็น เมทานอลเป็นพิษทั้งทางหายใจและทางผิวหนัง ทำลายการมองเห็น จุดวาบไฟ 11 °C จุดเดือด 64 °C ค่าจำกัดการสัมผัส 200 ppm (TWA) ที่ทางเข้า 95 °C จึงเป็นของเหลวได้เพราะมีความดันเท่านั้น ถ้าลดความดันก่อนเย็นจะเดือดเป็นไอทันที (ข้อหลังผู้จัดทำอนุมาน) เตรียมแบบเครื่องที่มีระยะ A และรายการแขวนแผ่น ปะเก็นใหม่ รองเท้าหัวแข็ง หมวก แว่น ถุงมือ ฝักบัวฉุกเฉิน จุดยกเหนือเครื่องสำหรับรอก และกันแหล่งจุดติดไฟออกจากพื้นที่', 'The job is to open the pack, clean the plates and renew the gaskets. Methanol is toxic by breathing and through the skin, and it damages vision. Its flash point is 11 °C, its boiling point 64 °C, and the exposure limit 200 ppm (TWA). At the 95 °C inlet it is liquid only because it is under pressure; let the pressure down before it has cooled and it flashes to vapour (the last point is the author’s inference). Have ready the drawing with the A dimension and the plate hanging list, new gaskets, safety shoes, helmet, goggles and gloves, an emergency shower, and a lifting point for a chain hoist above the unit. Keep ignition sources out of the area.'),
    ref: same(NIO + '; ' + A26 + 'pp. 12, 41, 45, 55; 29 CFR 1910.147(d)(1), p. 493') },
  { highlight: ['mlines', 'wlines'], title: T('2. หยุดเมทานอลก่อน ให้น้ำไหลต่อจนเย็น', '2. Stop the methanol first and let the water cool the unit'),
    text: T('ค่อย ๆ ปิดวาล์วคุมการไหลของเมทานอล แล้วหยุดปั๊มเมทานอล ถ้าปิดเร็วจะเกิด water hammer เปิดวาล์วขาออกไว้ก่อน เพื่อให้ด้านเมทานอลยังต่อกับระบบและไม่ถูกขังขณะเย็นลง ให้น้ำไหลต่อจนเครื่องเย็นถึงประมาณ 40 °C หรือต่ำกว่า แล้วปิดวาล์วน้ำช้า ๆ และหยุดปั๊มน้ำ คู่มือให้หยุดทีละสายและให้รู้ว่าปั๊มตัวไหนหยุดก่อน การหยุดสายร้อนก่อนและการเปิดขาออกไว้เป็นการเลือกของผู้จัดทำ', 'Slowly close the valve that controls the methanol flow, then stop the methanol pump; closing fast causes water hammer. Leave the outlet valve open for now, so that the methanol side stays connected to its system and is not trapped while it cools. Keep the water running until the unit is at about 40 °C or below, then close the water valve slowly and stop its pump. The manual stops one stream at a time and asks you to know which pump goes first. Stopping the hot stream first and leaving its outlet open are the author’s choice.'),
    ref: same(A19 + 'pp. 25, 27, 34') },
  { loto: ALLT, highlight: ['valves'], title: T('3. แจ้ง ปิด ล็อก ติดป้าย และตรวจยืนยัน', '3. Notify, close, lock, tag and verify'),
    text: T('แจ้งผู้เกี่ยวข้องก่อนล็อก ปลดเมนมอเตอร์ปั๊มทั้งสองตัว ล็อก ติดป้าย แล้วกดสตาร์ตเพื่อยืนยันว่าไม่หมุน และหมุนสวิตช์กลับตำแหน่งปิด (ปั๊มไม่ได้วาด) ปิดวาล์วทั้งสี่ตัว แต่ละคนคล้องกุญแจและป้ายของตนเอง', 'Tell the affected people before any lock goes on. Open the disconnects of both pump motors, lock and tag them, press start to prove that nothing turns, and return the switches to off (the pumps are not drawn). Close all four valves. Each person puts on their own lock and tag.'),
    ref: same('29 CFR 1910.147(c)(9), p. 493; (d)(2)–(6), pp. 493–494; ' + A26 + 'p. 44') },
  { loto: ALLT, highlight: ['tees'], title: T('4. ลดความดันและถ่ายของเหลวออก', '4. Depressurise and drain'),
    text: T('ต่อสายดินที่หูดิน ยืนยันก่อนว่าระบบรับปลายทางไม่มีความดันและไหลย้อนกลับไม่ได้ แล้วจึงต่อท่ออ่อนที่ vent และ drain ของเมทานอล โดยวาล์วเล็กยังปิดอยู่และผู้ทำงานสวมเครื่องช่วยหายใจ เปิด drain ไปถังรับแบบปิด ความดันจะลดลง แล้วป้อนไนโตรเจนความดันต่ำที่ vent ให้แทนที่ของเหลว เครื่องจึงไม่เป็นสุญญากาศและไม่มีอากาศเข้าไปผสมกับไอเมทานอล ด้านน้ำเปิด vent แล้วจึงเปิด drain ยืนยันว่าความดันเป็นศูนย์ทั้งสองด้าน (การใช้ไนโตรเจน สายดิน และลำดับนี้จัดโดยผู้จัดทำ)', 'Connect a bonding cable to the earthing lug. First prove that the receiving system is at zero pressure and cannot flow back. Then connect hoses to the methanol vent and drain, with the small valves still shut and breathing apparatus on. Open the drain to a closed collecting tank, which lets the pressure down, then feed low-pressure nitrogen at the vent to replace the liquid. That way there is no vacuum, and no air mixes with methanol vapour. On the water side open the vent, then the drain. Verify zero pressure on both sides (nitrogen, bonding and this order are arranged by the author).'),
    ref: same(A19 + 'pp. 27, 35; ' + A26 + 'pp. 19, 44; Kister (1990), p. 291; 29 CFR 1910.147(d)(5)–(6), pp. 493–494') },
  { loto: ALLT, highlight: ['tees', 'mlines'], title: T('5. ล้างเมทานอลออกด้วยน้ำ แล้วไล่ด้วยไนโตรเจน', '5. Flush the methanol out with water, then purge'),
    text: T('ปิดวาล์วเล็กและไนโตรเจน แล้วสลับท่ออ่อนโดยสวมเครื่องช่วยหายใจ คือต่อแหล่งน้ำที่ tee ล่าง และต่อถังรับแบบปิดที่ tee บน จากนั้นเติมน้ำจากด้านล่างให้เต็มด้านเมทานอลจนล้นออกที่ vent ลงถังรับแบบปิด ทำซ้ำจนเมทานอลในน้ำล้างถึงค่าที่กำหนด ใช้น้ำคลอไรด์ต่ำ เสร็จแล้วปิดวาล์วเล็กและน้ำ ต่อท่ออ่อนกลับแบบขั้นที่ 4 แล้วถ่ายน้ำออกโดยให้ไนโตรเจนแทนที่ ไล่ต่อจนผลวิเคราะห์ที่ vent และ drain ไม่เกินค่าที่กำหนด ใช้เครื่องวัดก๊าซไวไฟที่ใช้ได้ในก๊าซเฉื่อย จากนั้นปิดไนโตรเจนและน้ำล้าง ระบายความดันเป็นศูนย์ ปลดท่ออ่อนและปิดปลายท่อกับ tee ทันที ปิดวาล์วเล็กและปิดฝา tee ด้านน้ำด้วย ตัดแยกแหล่งไนโตรเจนและน้ำ ล็อกและติดป้าย (การสลับท่อและลำดับจัดโดยผู้จัดทำ)', 'Shut the small valves and the nitrogen. Then, with breathing apparatus on, move the hoses: water supply to the bottom tee, closed tank to the top tee. Fill the methanol side with water from the bottom until it overflows at the vent into the closed tank. Repeat until the methanol in the flush water is down to the set value, using low-chloride water. Shut the small valves and the water, put the hoses back as in step 4, drain the water with nitrogen taking its place, and purge until the analyses at vent and drain do not exceed the set value. Use a flammable-gas detector that works in inert gas. Then shut the nitrogen and the flush water, vent to zero, take the hoses off and cap hoses and tees at once. Shut and cap the water tees too. Isolate, lock and tag the nitrogen and water supplies (hose changes and order arranged by the author).'),
    ref: same('Kister (1990), pp. 289–291; BP (2002), pp. 6, 23; ' + A19 + 'p. 33') },
  { loto: ALLT, moves: [{ parts: ['blinds'], by: [0, -SP, 0] }], highlight: ['blinds'], title: T('6. ใส่ blind ทั้งสี่สาย', '6. Blind all four lines'),
    text: T('ก่อนอื่นให้ลดความดันและถ่ายท่อฝั่งโรงงานทั้งสี่สายให้ว่าง และวางถาดรองใต้หน้าแปลน (สองข้อนี้ผู้จัดทำเพิ่ม) ต้องมีใบอนุญาตคลายหน้าแปลนเป็นลายลักษณ์อักษร ตรวจอีกครั้งว่าความดันเป็นศูนย์ทั้งสองฝั่งของ blind แล้วหมุน blind ให้ด้านทึบปิดท่อ ลงรายการและติดป้ายทุกแผ่น ผู้ทำงานสวมเครื่องช่วยหายใจ เพราะข้างในมีไนโตรเจน และท่อช่วงวาล์วอาจมีเมทานอลค้าง ท่อยังต่ออยู่กับเครื่องได้ เพราะหัวต่อทุกตัวอยู่ที่แผ่นหน้าอยู่กับที่', 'First have the plant side of the four lines depressurised and drained, and put a tray under each flange (both added by the author). Cracking flanges needs a written permit. Check once more for zero pressure on both sides of each blind, then turn the blinds to the blank side. List and tag each one. Breathing apparatus is worn, because there is nitrogen inside and some methanol may be left near the valves. The pipes can stay on the unit, because every connection is on the fixed cover.'),
    ref: same('Kister (1990), pp. 259, 291–295; BP (2002), pp. 8, 17–18; API Std 662 (1995), 8.5.2a, p. 3') },
  { loto: ALLT, moves: [{ parts: ['shroud'], by: [0, 0, 0.95] }, { parts: ['sleeves'], by: [0.45, 0.16, 0.45] }], highlight: ['shroud', 'sleeves', 'plates'], title: T('7. ถอดแผ่นกันกระเซ็น ทำเครื่องหมาย และวัด A', '7. Take the shroud off, mark the pack and measure A'),
    text: T(`เครื่องต้องเย็นประมาณ 40 °C หรือต่ำกว่า ถอดแผ่นกันกระเซ็นโดยสวมถุงมือ แล้วถอดปลอกกันเกลียว ขีดเส้นทแยงบนด้านข้าง pack เพื่อใช้ตรวจลำดับแผ่นตอนประกอบกลับ วัดและจดระยะ A คือระยะจากด้านในของแผ่นหน้าหนึ่งถึงอีกแผ่นหนึ่ง เครื่องนี้ควรได้ประมาณ ${f1(Amm, 0)} mm (ผู้จัดทำคำนวณ ของจริงใช้ค่าในแบบ) เช็ดคานบนและทาจาระบี`, `The unit must be at about 40 °C or below. Wearing gloves, take the shroud off, then the bolt sleeves. Draw a diagonal line across the side of the pack, to check the plate order when it goes back together. Measure and note the A dimension, from the inside of one cover to the inside of the other. Here it should be about ${f1(Amm, 0)} mm (author’s calculation; on a real unit use the drawing). Wipe the carrying bar clean and grease it.`),
    ref: same(A19 + 'pp. 34–37; ' + A26 + 'pp. 25, 45–46') },
  { loto: ALLT, moves: [{ parts: ['lbolts'], by: [0, 0, 0.42] }, { parts: ['press'], by: [D105, 0, 0] }], highlight: ['lbolts', 'tbolts'], title: T('8. ถอดสลักล็อก แล้วคลายสลักขันแนวทแยง', '8. Locking bolts off, then loosen the tightening bolts diagonally'),
    text: T(`สวมเครื่องช่วยหายใจ วางภาชนะรองใต้ tee ล่าง แล้วทำทีละตัวทั้งสี่ตัว คือถอดฝาช้า ๆ แล้วเปิดวาล์วเล็กช้า ๆ ยืนยันว่าความดันเป็นศูนย์อีกครั้งและเปิดวาล์วทิ้งไว้ ความดันจะได้ไม่สะสมใน pack (ผู้จัดทำเพิ่ม) จากนั้นถอดสลักล็อกหกตัวก่อน แปรงเกลียวสลักขันด้วยแปรงลวดและทาจาระบี แล้วคลายสลักขันสี่ตัวสลับแนวทแยงทีละน้อย ให้แผ่นหน้าทั้งสองขนานกันตลอด ความเอียงต้องไม่เกิน 10 mm ตามแนวกว้าง (2 รอบต่อสลัก) และ 25 mm ตามแนวตั้ง (5 รอบต่อสลัก) คลายจน pack ยาว 1.05 เท่าของ A คือประมาณ ${f1(Amm * 1.05, 0)} mm แล้วสลับต่อจนไม่มีแรงดันกลับ คงเครื่องช่วยหายใจไว้และวัดก๊าซข้าง pack ตั้งแต่ขั้นนี้ เพราะไนโตรเจนกับของเหลวที่ค้างเริ่มออกมาได้ (ผู้จัดทำเพิ่ม)`, `With breathing apparatus on, put a container under each bottom tee. At each of the four tees in turn, take the cap off slowly, then open the small valve slowly. Prove zero pressure again and leave the valves open, so that no pressure can build up in the pack (added by the author). Then take the six locking bolts off first. Clean the threads of the tightening bolts with a wire brush and grease them. Then loosen the four in diagonal order, a little at a time, keeping the two covers parallel. Skew must not exceed 10 mm across the width (2 turns per bolt) and 25 mm vertically (5 turns per bolt). Go on until the pack measures 1.05 times A, about ${f1(Amm * 1.05, 0)} mm, and keep alternating until the pack no longer pushes back. Keep the breathing apparatus on and test the air beside the pack, because nitrogen and leftover liquid can start to come out (added by the author).`),
    ref: same(A19 + 'p. 36; ' + A26 + 'p. 47') },
  { loto: ALLT, moves: [{ parts: ['tbolts'], by: [0, 0, 0.30] }, { parts: ['press'], by: [OP - D105, 0, 0] }], highlight: ['press', 'tray'], title: T('9. ถอดสลักขันและเลื่อนแผ่นหน้าออก', '9. Tightening bolts out, slide the movable cover back'),
    text: T('ถอดสลักขัน แล้วเลื่อนแผ่นหน้าเลื่อนได้ไปตามคานช้า ๆ ใช้รอกกับจุดยกเหนือเครื่องช่วยกับชิ้นส่วนหนัก ห้ามมีคนอยู่ใต้ของที่ยกอยู่ หรืออยู่ระหว่างแผ่นหน้ากับเสา และยึดแผ่นหน้าไม่ให้เลื่อนกลับ (สองข้อหลังผู้จัดทำเพิ่ม) ช่องยังมีของเหลวค้างเล็กน้อย จึงมีถาดรองข้างใต้ วัดออกซิเจน ก๊าซไวไฟ และเมทานอลที่ pack ที่เปิดแล้ว ถอดเครื่องช่วยหายใจได้เมื่อออกซิเจน 19.5–23.5 % ก๊าซไวไฟต่ำกว่า 10 % ของ LFL และเมทานอลต่ำกว่าค่าจำกัด (ใช้เกณฑ์ของพื้นที่อับอากาศโดยอนุโลม) ขอบแผ่นคม สวมถุงมือเสมอ', 'Take the tightening bolts out and slide the movable cover slowly along the bar. Use a chain hoist from the lifting point above for heavy parts. Nobody stands under a load or between the cover and the column, and the cover is secured so that it cannot roll back (both added by the author). A little liquid is still in the channels, so the tray stays underneath. Test oxygen, flammable gas and methanol at the open pack. Breathing apparatus may come off when oxygen is 19.5–23.5 %, flammables are below 10 % of the LFL and methanol is below its limit (confined-space criteria, applied here by analogy). Plate edges are sharp: always wear gloves.'),
    ref: same(A19 + 'p. 37; ' + A26 + 'pp. 45, 47–48; 29 CFR 1910.146(b), p. 468; ' + NIO) },
  { loto: ALLT, highlight: ['tray'], title: T('10. ล้างและตรวจแผ่น', '10. Clean and inspect the plates'),
    text: T('เริ่มล้างตอนผิวยังเปียกและแผ่นยังแขวนอยู่ ใช้แปรงนุ่มกับน้ำไหล แล้วฉีดล้างด้วยน้ำแรงดันสูง ระวังปะเก็น ถ้าคราบไม่ออกจึงถอดแผ่นมาแปรงด้วยน้ำยา แล้วล้างน้ำทันที น้ำที่ใช้ผสมน้ำยามีคลอไรด์ได้ไม่เกิน 330 ppm และห้ามใช้กรดไฮโดรคลอริกกับแผ่นสเตนเลส (เครื่องนี้เป็นไทเทเนียม) สวมแว่น ถุงมือ และรองเท้านิรภัย น้ำล้างมาจากสายแยกที่ไม่ได้ต่อกับเครื่อง ส่วนแหล่งน้ำที่ล็อกไว้ยังคงล็อกอยู่ (ผู้จัดทำจัด) เก็บน้ำล้างไปบำบัดตามกฎท้องถิ่น ตรวจแผ่นหาแผลกัดกร่อน รอยแตก และรอยบุบ (รายการตรวจของผู้จัดทำ) และตรวจผิวกับวัสดุบุของแผ่นหน้าทั้งสอง', 'Start while the surface is still wet and the plates hang in the frame. Use a soft brush and running water, then rinse with a high-pressure hose, taking care of the gaskets. Only if the deposit stays, take plates out, brush them with a cleaning agent and rinse at once with water. Water for cleaning solutions may hold at most 330 ppm chloride, and hydrochloric acid must never touch stainless steel plates (these are titanium). The wash water comes from a separate hose that is not connected to the unit; the locked flush-water supply stays locked (author’s arrangement). Wear goggles, gloves and safety shoes, and dispose of the wash water by local rules. Look for pits, cracks and dents in the plates (author’s checklist), and check the paint and lining of both covers.'),
    ref: same(A19 + 'pp. 33, 37–39; ' + A26 + 'p. 48') },
  { loto: ALLT, highlight: ['gaskets', 'plates'], title: T('11. เปลี่ยนปะเก็นและแขวนแผ่นกลับ', '11. Renew the gaskets and hang the plates back'),
    text: T('ถอดแผ่นทีละแผ่น อย่าจับยกที่ขอบรูพอร์ต และงดยกแผ่นเมื่อลมแรง API 662 ให้เปลี่ยนแผ่นใดก็ได้โดยไม่ต้องถอดแผ่นอื่น ดูวิธียึดปะเก็นเดิมก่อนแกะ ใส่ปะเก็นใหม่ให้อยู่ในร่องตลอดเส้น ปะเก็นที่โผล่พ้นร่องแสดงว่าวางผิด ตรวจหูแขวนว่าไม่เสียหาย แล้วแขวนแผ่นกลับหัวสลับกันตามรายการแขวนแผ่น ปะเก็นหันด้านเดียวกันตามที่รายการกำหนด ลำดับถูกเมื่อเส้นทแยงต่อกันและขอบแผ่นเรียงเป็นลายรังผึ้ง', 'Take plates out one at a time. Do not lift by the edges of the port holes, and do not handle plates in windy conditions. API 662 requires that any plate can be replaced without taking out another. See how the old gaskets are attached before removing them. Seat the new ones in the groove all the way round; a gasket that rises out of its groove is in the wrong place. Check that the hangers are undamaged. Then hang the plates in alternate directions by the plate hanging list, with the gaskets facing the way the list gives. The order is right when the diagonal line joins up and the edges form a honeycomb.'),
    ref: same(A19 + 'pp. 39–40, 42; ' + A26 + 'pp. 34, 55; API Std 662 (1995), 8.1.2, p. 3') },
  { loto: ALLT, resetParts: ['press', 'tbolts', 'lbolts', 'shroud', 'sleeves'], highlight: ['tbolts', 'lbolts', 'press', 'shroud'], title: T('12. ขันปิดจนได้ระยะ A แล้วใส่แผ่นกันกระเซ็น', '12. Close the pack to the A dimension, then refit the shroud'),
    text: T(`ตรวจผิวซีลและเกลียวให้สะอาด ทาจาระบีเกลียวบาง ๆ ดันแผ่นเข้าหาแผ่นหน้าอยู่กับที่ เปิดวาล์วเล็กของ tee ทั้งสี่ไว้ตลอดการขัน เพื่อไม่ให้มีความดันค้าง ขันสลักขันสี่ตัวไขว้กันช้า ๆ 3–4 รอบต่อนาที จนได้ 1.2 เท่าของ A (ประมาณ ${f1(Amm * 1.2, 0)} mm) ถ้าทำได้ให้พักอย่างน้อย 1 ชั่วโมงให้ปะเก็นเข้าที่ ใส่สลักล็อก แล้วขันไขว้ทุกตัวจนได้ A (ประมาณ ${f1(Amm, 0)} mm) แผ่นหน้าขนานกันตลอด วัดทั้งสองข้าง บนและล่าง ค่าที่ต้องได้คือ A ไม่ใช่แรงบิด และหยุดขันเมื่อถึง A ถ้าขันไม่ถึง A ให้นับจำนวนแผ่นและดูว่านอตฝืดหรือไม่ ปะเก็นชนิดแข็งใช้ขั้นตอนที่ช้ากว่านี้ (คู่มือปี 2019 ใช้ 1.10 เท่าในขั้นแรก ให้ยึดคู่มือของเครื่องนั้น) สุดท้ายใส่ปลอกกันเกลียวและแผ่นกันกระเซ็นกลับให้ครบก่อนอัดความดันใด ๆ`, `Check that sealing surfaces and threads are clean, and grease the threads lightly. Push the plates towards the fixed cover. Keep the small valves of all four tees open while tightening, so that nothing is trapped. Tighten the four tightening bolts crosswise and slowly, 3–4 rpm, to 1.2 times A (about ${f1(Amm * 1.2, 0)} mm). If possible, let the pack rest for at least an hour so that the gaskets settle. Put the locking bolts in, then tighten all bolts crosswise until A is reached (about ${f1(Amm, 0)} mm). Keep the covers parallel, and measure on both sides, top and bottom. The target is A, not a torque, and tightening stops when A is reached. If A cannot be reached, count the plates and check for nuts that bind. Hard gaskets need a slower procedure than this. (The 2019 manual uses 1.10 times A for the first stage; follow the manual of the unit itself.) Last, refit the bolt sleeves and the shroud before any pressure goes on.`),
    ref: same(A26 + 'pp. 49–54; ' + A19 + 'pp. 39–41; API Std 662 (1995), 4.10, p. 1') },
  { loto: ALLT, highlight: ['tees', 'tray'], title: T('13. ทดสอบรั่วด้วยน้ำ ทีละด้าน', '13. Leak-test with water, one side at a time'),
    text: T('ผู้ทดสอบต้องเป็นผู้ที่กฎหมายท้องถิ่นอนุญาต คง blind ไว้ ต่อท่อน้ำที่ tee ล่างของด้านที่จะทดสอบ เก็บเครื่องมือและให้คนออกห่างจากเครื่อง แล้วเจ้าของกุญแจปลดล็อกเฉพาะแหล่งน้ำ ล็อกและป้ายอื่นคงเดิม เปิด tee บนไล่อากาศจนน้ำเต็ม แล้วปิด อีกด้านเปิดสู่บรรยากาศ อัดน้ำถึงความดันใช้งาน +10 % แต่ไม่เกินค่าบนป้ายเครื่อง ค้างไว้ 10 นาทีต่อด้าน ระหว่างเพิ่มความดันห้ามยืนข้าง pack น้ำในถาดหรือใต้แผ่นกันกระเซ็นคือรั่วออกนอก น้ำไหลจาก tee ของอีกด้านคือรั่วข้ามแผ่น ไม่ใช้ก๊าซอัดทดสอบ pack เพราะอันตรายจากการขยายตัว เสร็จแล้วปิดน้ำ ลดความดันเป็นศูนย์ ล็อกและติดป้ายแหล่งน้ำใหม่ เปิด vent ปลดท่ออ่อน แล้วถ่ายน้ำออก จากนั้นต่อท่อที่อีกด้านและทำซ้ำ โดยปลดล็อกและล็อกใหม่ด้วยวิธีเดิม', 'The tester must be authorised under local law. The blinds stay in. Connect the water hose to the bottom tee of the side under test. Clear tools and people away from the unit; then the owner of the lock releases the water supply only, and all other locks and tags stay. Let the air out at the top tee until the side is full, and shut it. The other side is open to the atmosphere. Raise the water to operating pressure plus 10 %, but never above the name plate, and hold it for 10 minutes per side. Nobody stands beside the pack while the pressure rises. Water in the tray or below the shroud is an external leak; water from the tee of the other side means a leak through a plate. Do not test the pack with compressed gas, because of the energy it stores. Afterwards shut the water, let the pressure down to zero, lock and tag the supply again, open the vent, take the hose off and drain. Then connect the hose to the other side and repeat, with the same release and relock.'),
    ref: same(A19 + 'pp. 41–42; ' + A26 + 'p. 56; 29 CFR 1910.147(f)(1), p. 494') },
  { loto: ALLT, resetParts: ['blinds'], highlight: ['blinds', 'tees'], title: T('14. ไล่อากาศและหมุน blind กลับ', '14. Purge the air and turn the blinds back'),
    text: T('เมื่อน้ำออกหมดแล้ว ปิดวาล์วเล็กและฝา tee ด้านน้ำ ต่อท่อไนโตรเจนที่ tee บนของด้านเมทานอล และต่อท่ออ่อนจาก tee ล่างไปปล่อยในที่ปลอดภัยนอกอาคารซึ่งไม่มีคนอยู่ เก็บเครื่องมือและให้คนออกห่าง แล้วเจ้าของกุญแจปลดล็อกเฉพาะแหล่งไนโตรเจนชั่วคราว ไล่อากาศออกจากด้านเมทานอลที่ความดันต่ำตามขั้นตอนที่อนุมัติ จนออกซิเจนที่ทางออก คือ tee ล่าง ถึงค่าที่กำหนด ถ้าเครื่องจริงมี vent หรือ drain จุดอื่นให้เปิดวัดด้วยทุกจุด แล้วปิดไนโตรเจน ระบายความดันเป็นศูนย์ ล็อกและติดป้ายแหล่งไนโตรเจนใหม่ ตรวจว่าท่อฝั่งโรงงานทั้งสี่สายยังว่างและไม่มีความดัน แล้วหมุน blind กลับตามรายการ ภายใต้ใบอนุญาตและสวมเครื่องช่วยหายใจ จากนั้นปลดล็อกไนโตรเจนครั้งที่สองด้วยวิธีเดิม ไล่ด้านเมทานอลซ้ำโดยใช้ทางออกและการวัดออกซิเจนแบบเดิม แล้วปิดทางออก และตรวจหน้าแปลนที่เพิ่งประกอบด้วยไนโตรเจนความดันต่ำกับน้ำสบู่ ต่ำกว่าความดันที่อนุญาตของเครื่อง หน้าแปลนด้านน้ำตรวจตอนเติมน้ำ เสร็จแล้วปิดไนโตรเจน ระบายความดันเป็นศูนย์ ล็อกและติดป้ายใหม่ ปิดวาล์วเล็ก ปลดท่ออ่อน แล้วปิดฝา tee (ลำดับจัดโดยผู้จัดทำ)', 'When the water is out, shut and cap the water tees. Connect the nitrogen hose to the top tee of the methanol side, and lead a hose from the bottom tee to a safe place outdoors, away from people. Clear tools and people. Then the owner of the lock releases the nitrogen supply only, for this purge. Purge the air from the methanol side, at the low pressure given in the approved procedure, until the oxygen measured at the outlet, the bottom tee, reaches the set value. If the real unit has other vents or drains on this side, test at each of them too. Shut the nitrogen, vent to zero, and lock and tag it again. Check that the plant side of all four lines is still empty and at zero pressure. Then turn the blinds back against the list, under a permit and wearing breathing apparatus. Release the nitrogen a second time in the same way, purge the methanol side once more with the same outlet and the same oxygen test, then shut the outlet and check its remade flanges with low-pressure nitrogen and soap solution, below the allowed pressure of the unit. The water flanges are checked when the water goes in. Shut the nitrogen, vent to zero, lock and tag it again, shut the small valves, take the hoses off and cap the tees (order arranged by the author).'),
    ref: same('Kister (1990), pp. 289–295; BP (2002), pp. 17–18; 29 CFR 1910.147(f)(1), p. 494') },
  { lotoOff: true, reset: true, highlight: ['wlines', 'mlines', 'tees'], title: T('15. ปลดล็อก แล้วเปิดน้ำก่อน อุ่นช้า ๆ', '15. Release the locks, water first, warm up slowly'),
    text: T('ตรวจว่าเครื่องมือและคนออกหมด ระยะ A ถูกต้อง แต่ละคนปลดกุญแจของตนเอง แล้วแจ้งผู้เกี่ยวข้อง ถอดฝา vent ด้านน้ำแล้วต่อลงทางระบาย ต่อท่ออ่อนจาก vent ด้านเมทานอลเข้าระบบปิด โดยวาล์วเล็กยังปิดอยู่ เริ่มที่น้ำก่อน เพื่อให้มีตัวรับความร้อนเมื่อเมทานอลร้อนเข้ามา (ผู้จัดทำเลือก) เปิดวาล์วขาออกของน้ำก่อน สตาร์ตปั๊มโดยวาล์วขาเข้าปิดอยู่และ vent เปิด แล้วเปิดวาล์วขาเข้าช้า ๆ เมื่ออากาศออกหมดจึงปิด vent ตรวจว่าน้ำไหลออกจริง จากนั้นทำแบบเดียวกันกับเมทานอล คือเปิดวาล์วขาออกก่อน และ vent ต่อเข้าระบบปิดเท่านั้น เมื่อปิด vent ทั้งสองแล้วจึงปลดท่ออ่อนและปิดฝา โดยสวมเครื่องช่วยหายใจที่ด้านเมทานอล (การต่อ vent และลำดับวาล์วผู้จัดทำเพิ่ม) เพิ่มอุณหภูมิไม่เกินประมาณ 10 °C ทุก 6 นาที ถ้าเครื่องเย็นกว่าอุณหภูมิต่ำสุดของปะเก็นให้อุ่นก่อน ไม่เช่นนั้นจะรั่วแบบ cold leakage เดินดูรอยรั่วที่ pack วาล์ว และท่อ', 'Check that tools and people are clear and that the A dimension is right. Each person removes their own lock; then tell the affected people. Take the cap off the water vent and lead it to a drain; connect the methanol vent by hose to a closed system, with its small valve still shut. Start with the water, so that something can take the heat when the hot methanol arrives (author’s choice). Open the water outlet valve first. Start the pump with the inlet valve closed and the vent open, then open the inlet valve slowly and close the vent when the air is out. Check that water is really flowing out. Then do the same with the methanol: outlet valve first, and its vent only to the closed system. When both vents are shut, take the hoses off and cap the vents, with breathing apparatus on at the methanol side (vent routing and valve order added by the author). Raise the temperature by about 10 °C every 6 minutes at most. If the unit is colder than the gaskets’ minimum temperature, warm it first, or it may leak from cold. Walk round and look for leaks at the pack, valves and pipes.'),
    ref: same('29 CFR 1910.147(e)(1)–(3), p. 494; ' + A19 + 'pp. 25–26; ' + A26 + 'pp. 41–43') },
];

// ---------- faults ----------
const show = (k, hl = []) => api => { LIVE.fault = k; api.setHighlight(hl); };   // no ghosting: the close-ups need the true colours
const FD = M.live({ ...DEF, RM: 3 * DEF.RM, RW: 3 * DEF.RW }), FL = M.live({ ...DEF, mW: E.mW / 2 });
const faults = [
  { id: 'foul', parts: ['plates'], onShow: show('foul'), title: T('คราบสะสมบนแผ่น (Fouling)', 'Fouling of the plates'),
    symptom: T('เมทานอลออกร้อนขึ้นเรื่อย ๆ ที่อัตราไหลเท่าเดิม และความดันลดเพิ่มเมื่อคราบทำให้ช่องแคบลง (คำอธิบายทั่วไปของผู้จัดทำ)', 'The methanol leaves hotter and hotter at the same flows, and the pressure drop rises as the deposit narrows the channels (general description by the author).'),
    cause: T(`โจทย์เผื่อคราบไว้แล้วตาม Table 19.8 คือ 0.0001 ด้านเมทานอล และ 0.00017 m²°C/W ด้านน้ำ ถ้าคราบหนาเป็นสามเท่าของค่านี้ U ลดจาก ${f1(LIVE0.U, 0)} เหลือ ${f1(FD.U, 0)} W/m²°C และเมทานอลออกที่ ${f1(FD.T2)} °C แทน ${f1(LIVE0.T2)} °C (ผู้จัดทำคำนวณ เป็นค่าประมาณ)`, `The example already allows for the fouling in Table 19.8: 0.0001 m²°C/W on the methanol side and 0.00017 on the water side. With three times that, U falls from ${f1(LIVE0.U, 0)} to ${f1(FD.U, 0)} W/m²°C and the methanol leaves at ${f1(FD.T2)} °C instead of ${f1(LIVE0.T2)} °C (author’s calculation, approximate).`),
    remedy: T('หยุดเมทานอล รอให้เย็น ถ่ายและไล่ออกก่อน (การเตรียมนี้ผู้จัดทำเพิ่ม) แล้วล้างแบบไม่เปิดเครื่อง (CIP) ถ้าคราบไม่ละลายจึงทำงานภาคสนามแล้วเปิดล้างด้วยมือ ป้องกันด้วยตะแกรงกรอง คุณภาพน้ำ และให้การไหลปั่นป่วนดี เครื่องแบบแผ่นมักสกปรกน้อยกว่าแบบ shell and tube', 'Stop the methanol, let the unit cool, drain and flush it (preparation added by the author), then clean in place (CIP). Open the unit for manual cleaning, by the field steps, only if the deposit does not dissolve. Prevent it with strainers, good water quality and well-turbulent flow. Plate exchangers usually foul less than shell and tube units.'),
    ref: same('Towler & Sinnott (2022), Table 19.8, p. 913; p. 912; ' + A26 + 'p. 57') },
  { id: 'extleak', parts: ['gaskets', 'tray'], onShow: show('extleak'), title: T('รั่วออกข้าง pack', 'Leak from the side of the pack'),
    symptom: T('มีหยดที่ขอบแผ่นหรือในถาดรอง มักเห็นตอนเริ่มเดินเครื่องขณะยังเย็น (จังหวะที่เห็นเป็นการอนุมานของผู้จัดทำ)', 'Drips at the plate edges or in the tray, often seen at start-up while the unit is still cold (the timing is the author’s inference).'),
    cause: T('ปะเก็นเย็นกว่าอุณหภูมิต่ำสุดจึงซีลไม่อยู่ (cold leakage) ปะเก็นวางผิดร่องหรือเสื่อม ระยะ A มากกว่าค่าในแบบ หรือยางไม่ทนอุณหภูมิ เช่น SBR ใช้ได้ประมาณ 85 °C แต่เมทานอลเข้า 95 °C การที่ปะเก็นซีลไม่สนิทคือข้อด้อยหลักของเครื่องแบบนี้', 'Gaskets below their minimum temperature do not seal (cold leakage). Other causes: a gasket out of its groove or aged, an A dimension larger than the drawing, or a rubber that cannot take the temperature. SBR is good to about 85 °C, while the methanol enters at 95 °C. Imperfect sealing is the main weakness of this type of exchanger.'),
    remedy: T('ถ้าเมทานอลร้อนรั่ว ให้หยุด รอให้เย็น ตัดแยก ล็อก และลดความดันก่อน แล้ววัด A เทียบแบบ ถ้ารั่วเพราะเครื่องเย็น ให้อุ่นเครื่องเหนืออุณหภูมิต่ำสุดของปะเก็นก่อนเดินเครื่องใหม่ คู่มือปี 2019 ให้ขันเพิ่มได้ถึง A ลบ 1.0 % แต่คู่มือปี 2026 ห้ามขันต่อเมื่อถึง A แล้ว จึงต้องยึดคู่มือของเครื่องนั้น ถ้ายังรั่ว ให้ทำงานภาคสนามขั้นที่ 2–6 แล้วเปลี่ยนปะเก็น ห้ามถอดแผ่นกันกระเซ็นขณะมีความดัน (ข้อสุดท้ายผู้จัดทำเพิ่ม)', 'If hot methanol leaks: stop, let the unit cool, isolate, lock and depressurise first, then compare A with the drawing. If the cause was a cold unit, warm it above the gaskets’ minimum temperature before starting again. The 2019 manual lets you tighten to A minus 1.0 %, while the 2026 manual forbids tightening once A is reached, so follow the manual of the unit itself. If it still leaks, renew the gaskets after field steps 2–6. Never take the shroud off under pressure (last point added by the author).'),
    ref: same(A19 + 'pp. 25, 41; ' + A26 + 'pp. 41, 49; Towler & Sinnott (2022), Table 19.7, p. 913; GIR 077 (2000), p. 22') },
  { id: 'intleak', parts: ['plates'], onShow: show('intleak'), title: T('รั่วข้ามแผ่น (Internal leak)', 'Leak through a plate'),
    symptom: T('พบเมทานอลในน้ำหล่อเย็นหรือพบน้ำในเมทานอล แล้วแต่ด้านไหนความดันสูงกว่า โดยไม่มีหยดข้างนอก (คำอธิบายทั่วไปของผู้จัดทำ)', 'Methanol turns up in the cooling water, or water in the methanol, depending on which side has the higher pressure, with nothing dripping outside (general description by the author).'),
    cause: T('แผ่นทะลุหรือแตก จุดแดงในภาพคือรูที่ขยายให้เห็น ถ้ารั่วที่ปะเก็นรอบพอร์ต ของไหลจะออกทางช่องระบายระหว่างปะเก็นสองชั้นและเห็นข้างนอก การปนกันโดยไม่เห็นข้างนอกจึงชี้ไปที่ตัวแผ่น (ข้อสรุปของผู้จัดทำจาก API 662) คลอรีนในน้ำหล่อเย็นลดความทนการกัดกร่อนของสเตนเลส แต่ไม่มีผลต่อไทเทเนียม', 'A plate is pierced or cracked; the red spot is a hole drawn oversize. A leak past a port gasket would escape through the vented space of the double gasket and show outside. Mixing with nothing outside therefore points to a plate (author’s conclusion from API 662). Chlorine in cooling water lowers the corrosion resistance of stainless steel, but titanium is not affected.'),
    remedy: T('หยุด รอให้เย็น ตัดแยก ล็อก ลดความดัน ไล่สาร และใส่ blind (งานภาคสนามขั้นที่ 2–6) แล้วทดสอบด้วยน้ำทีละด้านโดยเปิดอีกด้าน แล้วเปิด pack หาแผ่นที่เสียและเปลี่ยน ตรวจระบบน้ำหล่อเย็นด้วย เพราะเมทานอลไวไฟและเป็นพิษ (ข้อหลังผู้จัดทำเพิ่ม)', 'Stop, let it cool, isolate, lock, depressurise, purge and blind (field steps 2–6). Then test with water, one side at a time with the other open, then open the pack, find the bad plate and replace it. Check the cooling water system too, because methanol is flammable and toxic (last point added by the author).'),
    ref: same('API Std 662 (1995), 8.7.4, p. 4; ' + A19 + 'pp. 33–34, 42; ' + NIO) },
  { id: 'order', parts: ['plates'], onShow: show('order'), title: T('แขวนแผ่นผิดลำดับ', 'Plates hung in the wrong order'),
    symptom: T('มองจากด้านข้าง ลายรังผึ้งสะดุด (แถบแดงในภาพ) เส้นทแยงที่ขีดไว้ไม่ต่อกัน', 'Seen from the side, the honeycomb is broken (red in the picture), and the diagonal line does not join up.'),
    cause: T('แผ่นสองแผ่นติดกันหันทางเดียวกัน รอยพับจึงซ้อนกันแทนที่จะไขว้และค้ำกัน และปะเก็นเปิดพอร์ตเดียวกันสองช่องติดกัน การซีลและการแบ่งช่องจึงผิด (ผลที่ตามมาเป็นการอนุมานของผู้จัดทำ)', 'Two neighbouring plates hang the same way up. Their corrugations nest instead of crossing and supporting each other, and two channels in a row open to the same ports, so sealing and channel order are wrong (the consequences are the author’s inference).'),
    remedy: T('อย่าอัดความดัน เปิด pack แล้วแขวนใหม่ให้หันสลับกันตามรายการแขวนแผ่น ตรวจลายรังผึ้งก่อนขันทุกครั้ง', 'Do not pressurise. Open the pack and hang the plates in alternate directions by the hanging list. Check the honeycomb every time before tightening.'),
    ref: same(A26 + 'p. 34; ' + A19 + 'p. 40') },
  { id: 'skew', parts: ['press', 'tbolts'], onShow: show('skew'), title: T('ขันไม่ขนานหรือเร็วเกินไป', 'Tightened unevenly or too fast'),
    symptom: T('ระยะ A แต่ละมุมไม่เท่ากัน ด้านหนึ่งจึงรั่วทั้งที่อีกด้านแน่นแล้ว (คำอธิบายทั่วไปของผู้จัดทำ ภาพเอียงเกินจริง)', 'The A dimension differs from corner to corner, and one side leaks while the other is already tight (general description by the author; the tilt is exaggerated).'),
    cause: T('ขันทีละตัวจนสุดแทนการสลับแนวทแยง หรือเกลียวฝืด กับปะเก็นชนิดแข็ง การขันเร็วเกินไปทำให้แผ่นเสียรูปจนไม่ซีล หรือปะเก็นแตก', 'Each bolt was run home in turn instead of in diagonal order, or a thread binds. With hard gaskets, tightening too fast can deform the plates so that they no longer seal, or fracture the gaskets.'),
    remedy: T('ถ้ารั่วขณะใช้งาน ให้หยุด รอให้เย็น ตัดแยก ล็อก และลดความดันก่อน (งานภาคสนามขั้นที่ 2–4 ผู้จัดทำเพิ่ม) ความเอียงต้องไม่เกิน 10 mm ตามกว้างและ 25 mm ตามสูง ทำความสะอาดและหล่อลื่นเกลียว ขันไขว้ 3–4 รอบต่อนาทีจนได้ 1.2A ถ้าทำได้ให้พักอย่างน้อย 1 ชั่วโมง (ปะเก็นชนิดแข็งต้องพักเสมอ) แล้วขันต่อจนได้ A', 'If it leaks in service: stop, cool, isolate, lock and depressurise first (field steps 2–4; added by the author). Keep the skew within 10 mm across and 25 mm vertically. Clean and lubricate the threads. Tighten crosswise at 3–4 rpm to 1.2A, rest for at least an hour if possible (always with hard gaskets), then go on to A.'),
    ref: same(A26 + 'pp. 47, 51, 53–54') },
  { id: 'lowflow', parts: ['fluids', 'wlines'], onShow: show('lowflow', ['wlines']), title: T('น้ำหล่อเย็นไหลน้อย', 'Too little cooling water'),
    symptom: T(`น้ำออกร้อนขึ้นมากและเมทานอลเย็นไม่พอ ถ้าน้ำเหลือครึ่งเดียว น้ำออก ${f1(FL.t2)} °C และเมทานอลออก ${f1(FL.T2)} °C (ผู้จัดทำคำนวณ เป็นค่าประมาณ)`, `The water leaves much hotter and the methanol is not cooled enough. At half the water flow, the water leaves at ${f1(FL.t2)} °C and the methanol at ${f1(FL.T2)} °C (author’s calculation, approximate).`),
    cause: T(`ตะแกรงหรือช่องอุดตัน หรือวาล์วเปิดไม่สุด (คำอธิบายทั่วไปของผู้จัดทำ) สัมประสิทธิ์ฟิล์มน้ำลดจาก ${f1(LIVE0.W.h, 0)} เหลือ ${f1(FL.W.h, 0)} W/m²°C แต่ U ลดเพียงจาก ${f1(LIVE0.U, 0)} เป็น ${f1(FL.U, 0)} ผลหลักจึงมาจากน้ำรับความร้อนได้น้อยลง`, `A blocked strainer or channel, or a valve not fully open (general description by the author). The water film coefficient falls from ${f1(LIVE0.W.h, 0)} to ${f1(FL.W.h, 0)} W/m²°C, but U only from ${f1(LIVE0.U, 0)} to ${f1(FL.U, 0)}. The main effect is that less water is there to take up the heat.`),
    remedy: T('ตรวจความดันลดด้านน้ำ ล้างตะแกรง ใช้ backflush เมื่อน้ำมีเศษหรือเส้นใย และเปิดวาล์วช้า ๆ ถ้าปล่อยให้น้ำร้อนและไหลช้านาน ตะกรันจะเกิดเร็วขึ้น (ข้อหลังผู้จัดทำอนุมาน)', 'Check the water-side pressure drop, clean the strainer, backflush if the water carries particles or fibres, and open valves slowly. Hot, slow water for long periods speeds up scaling (last point is the author’s inference).'),
    ref: same(A26 + 'pp. 41, 57; Towler & Sinnott (2022), Eq. 19.56, p. 915') },
];

// ---------- quiz ----------
const quiz = [
  { part: 'frame', distractors: ['press', 'endI', 'column'], why: T('แผ่นที่ไม่เคลื่อนที่และมีท่อทั้งสี่ต่ออยู่', 'The plate that never moves and carries all four pipes.') },
  { part: 'press', distractors: ['frame', 'column', 'endII'], why: T('เลื่อนไปตามคานบนเมื่อถอดสลัก', 'Slides along the carrying bar when the bolts are out.') },
  { part: 'plates', distractors: ['gaskets', 'shroud', 'endI'], why: T('แผ่นพับลายก้างปลา ด้านหนึ่งเมทานอล อีกด้านน้ำ', 'Corrugated plates with methanol on one side and water on the other.') },
  { part: 'gaskets', distractors: ['plates', 'sleeves', 'blinds'], why: T('ซีลขอบและเลือกว่าช่องไหนเปิดรับของไหลใด', 'They seal the edges and decide which fluid each channel takes.') },
  { part: 'carry', distractors: ['guide', 'column', 'tbolts'], why: T('รับน้ำหนักแผ่นทั้งหมด', 'Carries the weight of all the plates.') },
  { part: 'guide', distractors: ['carry', 'tray', 'lbolts'], why: T('คุมแนวปลายล่าง แต่ไม่รับน้ำหนัก', 'Keeps the lower ends in line and carries no weight.') },
  { part: 'tbolts', distractors: ['lbolts', 'carry', 'guide'], why: T('สลักยาวสี่ตัวที่ใช้เปิดและปิด pack', 'The four long bolts that open and close the pack.') },
  { part: 'lbolts', distractors: ['tbolts', 'sleeves', 'feet'], why: T('ถอดก่อนตอนเปิด ใส่ทีหลังตอนปิด', 'Off first when opening, back last when closing.') },
  { part: 'endI', distractors: ['plates', 'frame', 'shroud'], why: T('ไม่มีรูพอร์ตและไม่นับเป็นพื้นที่ถ่ายเทความร้อน', 'Has no port holes and does not count as heat transfer area.') },
  { part: 'shroud', distractors: ['tray', 'press', 'plates'], why: T('กันคนจากของไหลที่พุ่งออกเมื่อปะเก็นรั่ว', 'Protects people if a gasket sprays.') },
];

// ---------- performance panel ----------
const P = { tab: 'live', ...DEF };
const TX = s => T(s + ' · ช่วงเชิงสอน', s + ' · teaching range');
const INPUTS = [
  { sym: T('จำนวนช่องต่อสาย n (แผ่นทั้งหมด 2n + 1)', 'Channels per stream n (total plates 2n + 1)'), unit: '–', def: '60 (121)', range: '30–72 (61–145)', src: T('Ex 19.13, p. 917 · ขอบบนคือเพิ่มแผ่น 20 % ตาม API Std 662 (1995), 8.1.1, p. 3', 'Ex 19.13, p. 917 · upper end is 20 % more plates, API Std 662 (1995), 8.1.1, p. 3') },
  { sym: T('ช่องห่างระหว่างแผ่น', 'Gap between plates'), unit: 'mm', def: '3', range: '1.5–5', src: T('Ex 19.13, p. 916 · ช่วงจาก p. 912', 'Ex 19.13, p. 916 · range from p. 912') },
  { sym: T('อัตราไหลเมทานอล', 'Methanol flow'), unit: 'kg/h', def: '100,000', range: '20,000–150,000', src: TX('Ex 19.13, p. 916') },
  { sym: T('อัตราไหลน้ำ', 'Water flow'), unit: 'kg/s', def: '68.9', range: '15–100', src: TX('Ex 19.13, p. 916') },
  { sym: T('fouling ด้านเมทานอล', 'Fouling, methanol side'), unit: 'm²°C/W', def: '0.0001', range: '0–0.0006', src: TX('Table 19.8, p. 913') },
  { sym: T('fouling ด้านน้ำ', 'Fouling, water side'), unit: 'm²°C/W', def: '0.00017', range: '0–0.0006', src: TX('Table 19.8, p. 913') },
  { sym: T('เส้นผ่านศูนย์กลางพอร์ต', 'Port diameter'), unit: 'mm', def: '100', range: '80–200', src: TX('Ex 19.13, p. 918') },
  { sym: T('ค่าการนำความร้อนของแผ่น', 'Plate conductivity'), unit: 'W/m°C', def: '21', range: T('21 หรือ 16', '21 or 16'), src: T('ไทเทเนียม 21: Ex 19.13, p. 917 · สเตนเลส 16: Ex 19.16, p. 939', 'Titanium 21: Ex 19.13, p. 917 · stainless 16: Ex 19.16, p. 939') },
  { sym: T('คงที่: พื้นที่ · ยาว · กว้าง · หนา ต่อแผ่น', 'Fixed: area · length · width · thickness of a plate'), unit: 'm² · m · m · mm', def: '0.75 · 1.5 · 0.5 · 0.75', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.13, pp. 916–917') },
  { sym: T('คงที่: อุณหภูมิเข้า เมทานอล · น้ำ', 'Fixed: inlet temperatures, methanol · water'), unit: '°C', def: '95 · 25', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.13, p. 916') },
  { sym: T('คงที่: เมทานอล (ρ · μ · Pr · k · Cp)', 'Fixed: methanol (ρ · μ · Pr · k · Cp)'), unit: 'kg/m³ · mPa·s · – · W/m°C · kJ/kg°C', def: '750 · 0.34 · 5.1 · 0.19 · 2.84', range: T('ไม่ปรับ', 'not adjustable'), src: T('Ex 19.13, pp. 916–917; Cp จาก Ex 19.1, p. 858 · ตารางหน้า 916 พิมพ์ความหนืด 3.4 แต่การคำนวณหน้า 917 ใช้ 0.34', 'Ex 19.13, pp. 916–917; Cp from Ex 19.1, p. 858 · the table on p. 916 prints a viscosity of 3.4, but the calculation on p. 917 uses 0.34') },
  { sym: T('คงที่: น้ำ (ρ · μ · Pr · k · Cp)', 'Fixed: water (ρ · μ · Pr · k · Cp)'), unit: 'kg/m³ · mPa·s · – · W/m°C · kJ/kg°C', def: '995 · 0.8 · 5.7 · 0.59 · 4.2', range: T('ไม่ปรับ', 'not adjustable'), src: same('Ex 19.13, pp. 916–917; Ex 19.1, p. 858') },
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
const RES = { filmM: [T('ฟิล์มเมทานอล', 'Methanol film'), '#c2410c'], foulM: [T('คราบด้านเมทานอล', 'Methanol fouling'), '#a16207'], plate: [T('แผ่นโลหะ', 'Plate metal'), '#6b7280'], foulW: [T('คราบด้านน้ำ', 'Water fouling'), '#7a4a24'], filmW: [T('ฟิล์มน้ำ', 'Water film'), '#1d4ed8'] };
function liveTab(panel, api) {
  const th = api.lang === 'th';
  if (api.S.explodeTarget) api.ui.setExplode(0);
  const pre = document.createElement('div'); pre.className = 'eq-tabs';
  [[th ? 'ค่าตามโจทย์ (121 แผ่น)' : 'Example (121 plates)', DEF], [th ? 'รอบแรก 97 แผ่น' : 'First trial, 97 plates', { ...DEF, n: E.n1 }], [th ? 'คราบ 3 เท่า' : 'Three times the fouling', { ...DEF, RM: 3 * DEF.RM, RW: 3 * DEF.RW }], [th ? 'พอร์ต 150 mm' : '150 mm ports', { ...DEF, dp: 0.15 }]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.className = 'eq-tab'; b.textContent = t; b.onclick = () => { Object.assign(P, v); api.rerenderPanel(); }; pre.appendChild(b); });
  panel.appendChild(pre);
  const c = document.createElement('div'); c.className = 'eq-ctl'; panel.appendChild(c);
  const add = (a, b, k, lo, hi, s, f, u = 1) => ctl(c, th ? a : b, P[k] * u, lo, hi, s, f, v => { P[k] = v / u; upd(); });
  add('จำนวนช่องต่อสาย', 'Channels per stream', 'n', 30, 72, 1, v => `${v} (${2 * v + 1} ${th ? 'แผ่น' : 'plates'})`);
  add('ช่องห่างระหว่างแผ่น', 'Gap between plates', 'gap', 1.5, 5, 0.1, v => v.toFixed(1) + ' mm', 1000);
  add('อัตราไหลเมทานอล', 'Methanol flow', 'mM', 20000, 150000, 1000, v => num(v) + ' kg/h');
  add('อัตราไหลน้ำ', 'Water flow', 'mW', 15, 100, 0.1, v => v.toFixed(1) + ' kg/s');
  const rf = v => v === 0 ? '0' : v.toFixed(6).replace(/0+$/, '') + ' m²°C/W';
  ctl(c, th ? 'fouling ด้านเมทานอล' : 'Fouling, methanol side', P.RM * 1e6, 0, 600, 5, v => rf(v / 1e6), v => { P.RM = v / 1e6; upd(); });
  ctl(c, th ? 'fouling ด้านน้ำ' : 'Fouling, water side', P.RW * 6e6, 0, 3600, 20, v => rf(v / 6e6), v => { P.RW = v / 6e6; upd(); });   // steps of 1/300,000, so that the book’s 1/6000 is on the slider
  add('เส้นผ่านศูนย์กลางพอร์ต', 'Port diameter', 'dp', 80, 200, 5, v => v.toFixed(0) + ' mm', 1000);
  const wl = document.createElement('div'); wl.className = 'eq-tabs'; [[21, th ? 'แผ่นไทเทเนียม (k 21)' : 'Titanium plates (k 21)'], [16, th ? 'แผ่นสเตนเลส (k 16)' : 'Stainless plates (k 16)']].forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'eq-tab' + (P.kPl === k ? ' on' : ''); b.textContent = t; b.onclick = () => { P.kPl = k; api.rerenderPanel(); }; wl.appendChild(b); }); panel.appendChild(wl);
  const out2 = document.createElement('div'), out = document.createElement('div'), cv = document.createElement('canvas'), cv2 = document.createElement('canvas'); cv.className = cv2.className = 'eq-chart';
  panel.append(out); panel.insertAdjacentHTML('beforeend', `<h3>${th ? 'ส่วนที่ผู้จัดทำเพิ่ม: อุณหภูมิขาออก' : 'Added by the author: outlet temperatures'}</h3>`); panel.append(out2, cv, cv2);
  panel.insertAdjacentHTML('beforeend', `<div class="eq-src">${th
    ? 'วิธีของ Towler & Sinnott (2022) §19.12.1, pp. 913–916: สมการ 19.56 (ฟิล์ม) 19.57 กับ jf = 0.6Re⁻⁰·³ (ความดันลดในช่อง) และ 19.58 (พอร์ต) ไม่คิดตัวแก้ความหนืดที่ผนัง · ส่วนที่เพิ่ม: สมดุลพลังงานแบบไหลสวนทางกับ U·A·F<sub>t</sub> โดย F<sub>t</sub> อ่านจาก Fig. 19.58 เส้น 1.1 และนับแผ่นที่ถ่ายเทความร้อนเท่ากับทั้งหมดลบสอง (p. 915) สมบัติของไหลคงที่'
    : 'Method of Towler & Sinnott (2022) §19.12.1, pp. 913–916: Eq. 19.56 (film), Eq. 19.57 with jf = 0.6Re⁻⁰·³ (channel pressure drop) and Eq. 19.58 (ports), wall viscosity correction neglected · Added part: counter-flow energy balance with U·A·F<sub>t</sub>, F<sub>t</sub> read from Fig. 19.58, curve 1.1; heat transfer plates are the total less two (p. 915); constant fluid properties'}</div>`);
  function upd() {
    const h = M.live(P), w = t => `<div class="eq-warnline">${t}</div>`, bar_ = x => (x / 1e5).toFixed(3);
    const bars = Object.entries(h.share).map(([k, s]) => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px"><span style="flex:0 0 118px">${api.L(RES[k][0])}</span><span style="flex:1;background:rgba(127,127,127,.18);border-radius:4px;height:12px"><span style="display:block;height:12px;border-radius:4px;width:${(s * 100).toFixed(1)}%;background:${RES[k][1]}"></span></span><span style="flex:0 0 40px;text-align:right">${(s * 100).toFixed(0)} %</span></div>`).join('');
    const two = (a, b) => `<td>${a} · ${b}</td>`;
    out.innerHTML = `<table class="eq-kv">
      <tr><td></td><td><b>${th ? 'เมทานอล · น้ำ' : 'Methanol · water'}</b></td></tr>
      <tr><td>${th ? 'ความเร็วในช่อง, m/s' : 'Channel velocity, m/s'}</td>${two(h.M.u.toFixed(3), h.W.u.toFixed(3))}</tr>
      <tr><td>Re</td>${two(num(h.M.Re), num(h.W.Re))}</tr>
      <tr><td>${th ? 'สัมประสิทธิ์ฟิล์ม, W/m²°C' : 'Film coefficient, W/m²°C'}</td>${two(num(h.M.h), num(h.W.h))}</tr>
      <tr><td>${th ? 'ความเร็วในพอร์ต, m/s' : 'Port velocity, m/s'}</td>${two(h.M.up.toFixed(2), h.W.up.toFixed(2))}</tr>
      <tr><td>${th ? 'ความดันลด, bar (ช่อง + พอร์ต)' : 'Pressure drop, bar (channel + port)'}</td><td>${bar_(h.M.dP)} (${bar_(h.M.dPp)} + ${bar_(h.M.dPt)})<br>${bar_(h.W.dP)} (${bar_(h.W.dPp)} + ${bar_(h.W.dPt)})</td></tr>
      <tr><td><b>U</b> (${th ? 'ที่ตั้งไว้ / ผิวสะอาด' : 'as set / clean'})</td><td><b>${num(h.U)}</b> / ${num(h.Uclean)} W/m²°C</td></tr>
      <tr><td>${th ? 'ระยะ A ของ pack' : 'A dimension of the pack'}</td><td>${num(h.pack * 1000)} mm</td></tr></table>
      <h3>${th ? 'สัดส่วนความต้านทานความร้อน' : 'Share of the thermal resistance'}</h3>${bars}
      <p>${th ? 'ความต้านทานมากที่สุดคือ' : 'Largest resistance:'} <b>${api.L(RES[h.top][0])}</b></p>
${!h.ok.port ? w(th ? 'ความเร็วในพอร์ตสูงกว่า 8.8 m/s ซึ่งหนังสือเองบอกว่าค่อนข้างสูงแล้ว (p. 918) ควรใช้พอร์ตใหญ่ขึ้น' : 'A port velocity is above 8.8 m/s, which the book already calls rather high (p. 918). Use a larger port.') : ''}
      ${!h.ok.dp ? w(th ? 'ความดันลดเกิน 3 bar (เกณฑ์ของผู้จัดทำ คือหนึ่งในสิบของ 30 bar) เครื่องแบบแผ่นไม่เหมาะกับความดันเกินประมาณ 30 bar (p. 913)' : 'A pressure drop is above 3 bar (author’s limit, a tenth of 30 bar). Plate heat exchangers do not suit pressures above about 30 bar (p. 913).') : ''}
      <div class="eq-src">${th ? 'fouling ในที่นี้เพิ่มเฉพาะความต้านทานความร้อน ไม่ได้ทำให้ช่องแคบลง ความดันลดจึงไม่เปลี่ยน · เมทานอลเข้า 95 °C เกินขีดของปะเก็น SBR ประมาณ 85 °C จึงต้องใช้ยางชนิดอื่น (Table 19.7, p. 913)' : 'Fouling here adds thermal resistance only; it does not narrow the channels, so the pressure drop stays the same · Methanol enters at 95 °C, above the limit of about 85 °C for SBR gaskets, so another rubber is needed (Table 19.7, p. 913)'}</div>`;
    out2.innerHTML = `<table class="eq-kv">
      <tr><td>${th ? 'แผ่นที่ถ่ายเทความร้อน · พื้นที่' : 'Heat transfer plates · area'}</td><td>${h.plates - 2} · ${num(h.A, 2)} m²</td></tr>
      <tr><td>NTU · F<sub>t</sub></td><td>${h.NTU.toFixed(2)} · ${h.Ft.toFixed(3)}</td></tr>
      <tr><td><b>${th ? 'เมทานอลออก' : 'Methanol outlet'}</b></td><td><b>${h.T2.toFixed(1)} °C</b> (${th ? 'เป้า' : 'target'} 40)</td></tr>
      <tr><td>${th ? 'น้ำออก' : 'Water outlet'}</td><td>${h.t2.toFixed(1)} °C</td></tr>
      <tr><td>${th ? 'ความร้อนที่ถ่ายเท' : 'Heat transferred'}</td><td>${num(h.Q / 1000)} kW</td></tr></table>
      ${!h.ok.ntu ? w(th ? 'NTU เกิน 4 ซึ่งเป็นปลายเส้น 1.1 ใน Fig. 19.58 จึงใช้ Ft ที่ปลายเส้น ค่าจริงต่ำกว่านี้' : 'NTU is above 4, where curve 1.1 of Fig. 19.58 is read last, so Ft is held at that point; the real value is lower.') : ''}
      ${!h.ok.tm ? w(th ? 'อุณหภูมิขาออกห่างจากโจทย์เกิน 10 °C แต่สมบัติของไหลคงไว้ตามโจทย์ ผลจึงเป็นค่าประมาณ (เกณฑ์ของผู้จัดทำ)' : 'An outlet temperature is more than 10 °C from the example, but the fluid properties are held at its values, so the results are approximate (author’s limit).') : ''}
      <div class="eq-src">${th ? `ข้อสังเกตของผู้จัดทำ: แผ่นที่ใช้งาน 119 แผ่นให้พื้นที่ ${CHK.A} m² ภาระตามโจทย์จึงต้องใช้ U ${num(CHK.need)} W/m²°C ส่วนที่คำนวณได้คือ ${num(CHK.have)} แทบเท่ากันและไม่มีส่วนเผื่อ หนังสือตรวจด้วยสัดส่วนจำนวนช่องและได้ 1600` : `Author’s note: the 119 working plates give ${CHK.A} m², so the example’s duty needs U ${num(CHK.need)} W/m²°C against ${num(CHK.have)} calculated. The two are practically equal, with nothing to spare. The book checks by the ratio of channels and gets 1600.`}</div>`;
    const N = Array.from({ length: 43 }, (_, i) => 30 + i), S = N.map(n => [2 * n + 1, M.live({ ...P, n })]), hi = Math.ceil(Math.max(...S.map(([, s]) => s.T2), 45) / 10) * 10;
    api.drawChart(cv, { x: [61, 145], y: [20, hi], xLabel: th ? 'จำนวนแผ่นทั้งหมด' : 'Total plates', yLabel: '°C',
      series: [{ pts: S.map(([x, s]) => [x, s.T2]), color: '#c2410c', label: th ? 'เมทานอลออก' : 'methanol out' }, { pts: S.map(([x, s]) => [x, s.t2]), color: '#1d4ed8', label: th ? 'น้ำออก' : 'water out' }, { pts: [[61, 40], [145, 40]], color: '#6b7280', label: th ? 'เป้า 40 °C' : 'target 40 °C', dash: [5, 4] }], points: [{ x: h.plates, y: h.T2, color: '#111827', label: h.T2.toFixed(1) }] });
    const mx = Math.max(...S.map(([, s]) => s.W.dP)) / 1e5, st = mx > 4 ? 2 : mx > 1.6 ? 1 : mx > 0.6 ? 0.5 : mx > 0.2 ? 0.2 : 0.05;
    api.drawChart(cv2, { x: [61, 145], y: [0, Math.ceil(mx / st) * st], xLabel: th ? 'จำนวนแผ่นทั้งหมด' : 'Total plates', yLabel: 'bar',
      series: [{ pts: S.map(([x, s]) => [x, s.W.dP / 1e5]), color: '#1d4ed8', label: th ? 'น้ำ รวม' : 'water, total' }, { pts: S.map(([x, s]) => [x, s.W.dPt / 1e5]), color: '#0e7490', label: th ? 'น้ำ เฉพาะพอร์ต' : 'water, ports only', dash: [5, 4] }, { pts: S.map(([x, s]) => [x, s.M.dP / 1e5]), color: '#c2410c', label: th ? 'เมทานอล รวม' : 'methanol, total' }], points: [{ x: h.plates, y: h.W.dP / 1e5, color: '#111827', label: (h.W.dP / 1e5).toFixed(2) }] });
    LIVE.perf = { N: h.plates, gap: P.gap, foul: P.RM + P.RW > 1.05 * (DEF.RM + DEF.RW) }; api.setFlowRate(Math.min(2, Math.max(0.2, P.mW / E.mW)));
  }
  upd();
}
function checkTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', tp = M.testPoints(), ok = tp.filter(t => t.pass).length;
  panel.insertAdjacentHTML('beforeend', `<p>${th ? `ค่าที่โปรแกรมคำนวณเทียบกับคำตอบ Ex 19.13 (Towler & Sinnott 2022, pp. 916–918) ผ่าน ${ok} จาก ${tp.length} ข้อ เกณฑ์ 0.5 % สำหรับสูตร และ 2 % สำหรับค่าที่อ่านจากกราฟ 19.58 (P3) ไม่ได้ปรับค่าใดให้ผ่าน ข้อที่มี b คิดซ้ำจากค่าที่หนังสือพิมพ์ อุณหภูมิขาออกไม่มีคำตอบในหนังสือให้เทียบ` : `Values computed here against the answers of Ex 19.13 (Towler & Sinnott 2022, pp. 916–918): ${ok} of ${tp.length} pass. Tolerance 0.5 % for formulas and 2 % for the value read from Fig. 19.58 (P3); nothing was tuned to pass. The “b” rows recompute from what the book prints. The book has no answers for the outlet temperature part.`}</p>
    <table class="eq-kv">${tp.map(t => `<tr><td>${t.id} ${th ? t.whatTh : t.what}${M.EXPLAIN[t.id] ? `<br><span class="eq-src">${M.EXPLAIN[t.id][th ? 1 : 0]}</span>` : ''}</td><td>${fmt(t.value)} / ${t.book} ${t.unit}<br><span class="eq-badge ${t.pass ? 'b-ok' : 'b-warn'}">${t.pass ? 'PASS' : 'FAIL'} ${(t.dev * 100).toFixed(2)} %</span></td></tr>`).join('')}</table>`);
}
function inputsTab(panel, api) {
  LIVE.perf = null; api.setFlowRate(1);
  const th = api.lang === 'th', L = v => typeof v === 'string' ? v : api.L(v);
  panel.insertAdjacentHTML('beforeend', `<table class="eq-kv"><tr><td><b>${th ? 'ตัวแปร · หน่วย' : 'Input · unit'}</b></td><td><b>${th ? 'ค่าเริ่มต้น [ช่วง]' : 'Default [range]'}</b></td></tr>
    ${INPUTS.map(r => `<tr><td>${L(r.sym)} · ${L(r.unit)}<br><span class="eq-src">${L(r.src)}</span></td><td>${r.def} [${L(r.range)}]</td></tr>`).join('')}</table>`);
}

// ---------- hooks ----------
// camera close-ups: [target, distance, view direction]; null = whole model
const LV = [[-0.35, 1.68, -0.1], 5.6, [-0.35, 0.18, 1]], PV = [[0.35, 1.5, -0.1], 4.1, [0.55, 0.16, 1]], OV = [[0.75, 1.5, -0.1], 4.6, [0.75, 0.20, 1]];
const FOCUS = [null, null, LV, LV, LV, LV, PV, LV, OV, OV, OV, PV, LV, LV, LV];
const FFOCUS = { foul: [[0.10, YC, 0], 0.17, [0.10, 0.05, 1], true], extleak: [[0.25, 0.75, -0.1], 2.2, [0.5, 0.10, 1]], intleak: [[0.2255, YC + 0.12, 0], 0.19, [0.10, 0.05, 1], true], order: [[0.227, YC + 0.10, 0.14], 0.36, [0.08, 0.02, 1]], skew: [[0.35, YC + 0.5, -0.19], 3.2, [0.25, 1.0, 0.75]], lowflow: null };
const WIHIDE = ['carry', 'guide', 'column', 'feet', 'tbolts', 'lbolts', 'sleeves', 'shroud', 'tray', 'mlines', 'wlines', 'tees', 'valves', 'blinds'];
let home = null, fly = null, faultCut = null, shown = null, flows = null, flowOn = false;
function focusOn(api, f, leave) {
  const V = api.THREE.Vector3, c = api.controls; if (!home && leave) return;
  if (!home) home = { t: c.target.clone(), p: api.camera.position.clone() };
  const dir = f && f[2] ? new V(...f[2]).normalize() : home.p.clone().sub(home.t).normalize(), t = f ? new V(...f[0]) : home.t.clone();
  fly = { t, p: f ? t.clone().addScaledVector(dir, f[1]) : home.p.clone(), n: 0 }; if (leave) home = null;
}
function onStep(api, i) { focusOn(api, i < 0 ? null : FOCUS[i], i < 0); LIVE.step = i; }
function faultView(api, key) {                                     // two faults are inside the pack and open the cutaway, the others close it; restored on leaving
  if (key === shown) return; shown = key; const f = key ? FFOCUS[key] : null, cut = !!(f && f[3]);
  if (key) { if (faultCut === null) faultCut = api.S.cut; const want = f ? cut : faultCut; if (api.S.cut !== want) api.ui.setCut(want); focusOn(api, f, false); }
  else { if (faultCut !== null && api.S.cut !== faultCut) api.ui.setCut(faultCut); faultCut = null; if (api.S.mode === 'view' && !api.S.selected) home = fly = null; else if (api.S.mode !== 'field') focusOn(api, null, true); }   // on exit the engine has framed the model already
}
function onFrame(api, dt) {
  const S = api.S, field = S.mode === 'field', wi = S.mode === 'whatif' && S.view, perf = S.mode === 'perf' ? LIVE.perf : wi ? S.view.perf : null, fault = S.mode === 'faults' ? LIVE.fault : null, s = LIVE.step, get = k => api.parts.get(k);
  if (!!wi !== !!LIVE.wi) { LIVE.wi = !!wi; if (wi) LIVE.cw = S.cut; const want = wi ? true : LIVE.cw; if (S.cut !== want) api.ui.setCut(want); }   // What if shows the opened pack and the enlarged section
  faultView(api, fault);
  if (LIVE.sel !== S.selected) { LIVE.sel = S.selected; if (S.mode === 'view' && S.selected === 'bigch' && S.explodeTarget) api.ui.setExplode(0); }   // the enlarged section is drawn on the closed pack only
  LIVE.head ??= document.querySelector('.eq-head'); if (LIVE.head) { const close = !!(fault && FFOCUS[fault]); if (LIVE.close !== close) { LIVE.close = close; Object.assign(LIVE.head.style, close ? { background: '#f3f4f6e0', padding: '4px 8px', borderRadius: '8px' } : { background: '', padding: '', borderRadius: '' }); } }   // the title stays readable over the striped close-ups
  const big = !!wi || (S.mode === 'view' && S.selected === 'bigch' && S.explode < 0.03); LIVE.clk = (LIVE.clk ?? 0) + (S.playing ? dt * S.speed : 0); drawBig(api, wi ? perf : null, wi ? (S.viewAng ?? 0) / 6 : LIVE.clk, big);
  if (fly) { const k = Math.min(1, dt * 7); api.controls.target.lerp(fly.t, k); api.camera.position.lerp(fly.p, k); if ((fly.n += dt) > 1) { api.controls.target.copy(fly.t); api.camera.position.copy(fly.p); fly = null; } }
  const N = perf ? perf.N : 2 * E.n2 + 1, gap = perf ? perf.gap : E.gap, A = M.packA((N - 1) / 2, gap), skew = fault === 'skew' ? 0.075 : 0;
  // pressure plate, nuts, sleeves and shroud follow the pack
  const xp = A + get('press').obj.position.x; LIVE.press.position.set(A, 0, 0); LIVE.press.rotation.y = 0;
  if (skew) { LIVE.press.rotation.y = -skew; LIVE.press.position.x = A - ZC * skew; }
  for (const k in LIVE.split) { const o = get(k).obj; LIVE.split[k].position.z = -2 * o.position.z; }   // the far-side bolts and sheets move the other way
  [1, -1].forEach(q => { const nx = (field ? xp - get('tbolts').obj.position.x : A) + skew * q * G.ZB; LIVE.nutT[q].position.x = field && s >= 8 && s <= 10 ? A : nx; LIVE.nutL[q].position.x = field && s >= 7 && s <= 10 ? A : nx; LIVE.slv[q].position.x = A + CT + 0.036; LIVE.slv[q].scale.x = 1.135 - A - CT - 0.036; LIVE.shr[q].scale.x = A; });
  LIVE.shr[1].parent.visible = LIVE.shr[-1].parent.visible = !(fault === 'order' || fault === 'extleak' || fault === 'skew');
  const dry = field && s >= 3 && s < 14, px = 0.00375 / api.camera.position.distanceTo(LIVE.mid ??= new api.THREE.Vector3(0.22, YC, 0)) * api.renderer.domElement.clientHeight / 0.63;
  LIVE.lod = S.cut && !(fault && FFOCUS[fault]) && px < (LIVE.lod ? 3.2 : 2.6);
  applyPack(api, { N, gap, xp, ex: S.explode, wrong: fault === 'order', skew, drained: dry, foul: field && s === 9 ? 'half' : fault === 'foul' || !!(perf && perf.foul) || (field && s >= 7 && s <= 8), lod: LIVE.lod, win: fault === 'foul' ? [8, 46] : fault === 'intleak' ? [40, 80] : null });
  LIVE.pit.visible = fault === 'intleak'; if (LIVE.pit.visible) LIVE.pit.position.x = LIVE.x[60] + E.tw / 2;
  LIVE.one.visible = field && s === 10;
  get('shroud').obj.traverse(o => { if (o.userData.hlMat) { o.material.opacity = 0.6; o.material.color.setHex(0xc97a1e); } });   // a sheet this clear shows no highlight otherwise
  // hoses, caps
  const on = { n2: field && (s === 3 || s === 13), dM: field && (s === 3 || s === 13), wM: field && (s === 4 || s === 12), vM: field && (s === 4 || s === 14), dW: field && s === 3 };
  for (const k in on) LIVE.hose[k].visible = on[k];
  const open = field && s >= 7 && s <= 11;                          // tees stay open while the pack is opened and closed
  LIVE.cap.mIn.visible = !(open || on.n2 || on.vM || (field && s === 12)); LIVE.cap.mOut.visible = !(open || on.dM || on.wM || (field && s === 13)); LIVE.cap.wIn.visible = !(open || on.dW || (field && s === 12)); LIVE.cap.wOut.visible = !(open || field && (s === 3 || s === 12 || s === 14));
  // drips from the pack edge into the tray
  if (!LIVE.drops) { const T3 = api.THREE; LIVE.drops = new T3.InstancedMesh(new T3.SphereGeometry(0.007, 8, 6), new T3.MeshBasicMaterial({ color: 0xc2410c }), 18); LIVE.drops.frustumCulled = false; api.scene.add(LIVE.drops); }
  LIVE.drops.visible = fault === 'extleak';
  if (LIVE.drops.visible) { if (S.playing) LIVE.t += dt * 0.35 * S.speed; const m = new api.THREE.Matrix4(); for (let i = 0; i < 18; i++) { const u = (LIVE.t + i / 18) % 1, col = i % 3; m.makeTranslation(0.13 + col * 0.09, u < 0.55 ? YC - 0.30 - u / 0.55 * 0.66 : YC - 0.96 - ((u - 0.55) / 0.45) ** 2 * 0.24, ZC + G.HW + 0.006); LIVE.drops.setMatrixAt(i, m); } LIVE.drops.instanceMatrix.needsUpdate = true; }
  if (S.mode === 'faults') { api.setFlowRate(fault === 'lowflow' ? 0.4 : 1); flowOn = true; } else if (flowOn) { flowOn = false; if (!perf) api.setFlowRate(1); }
  if (!flows) { flows = []; api.scene.traverse(o => { if (o.isInstancedMesh && o.renderOrder === 5) flows.push(o); }); }
  const fl = !field && S.explode < 0.03 && (wi || Math.abs(A - A0) < 0.002); flows.forEach(o => { o.visible = fl; const dt_ = !!wi || S.cut; if (o.material.depthTest !== dt_) { o.material.depthTest = dt_; o.material.needsUpdate = true; } o.scale.x = wi ? A / A0 : 1; });   // in What if the grains follow the length of the pack
}
const whatIf = { ...WI, toPerf: id => { Object.assign(P, DEF, CASES[id]); P.tab = 'live'; } };
// visibility that follows the mode at once, so that the engine frames the right parts on the way in and out of What if
function gate(o, on) { let own = o.visible; Object.defineProperty(o, 'visible', { get: () => own && on(), set: v => { own = v; }, configurable: true }); }
function setGates(api) { const Q = api.S, inWi = () => Q.mode === 'whatif'; WIHIDE.forEach(k => gate(api.parts.get(k).obj, () => !inWi())); api.parts.get('bigch').obj.traverse(o => gate(o, () => inWi() || (Q.mode === 'view' && Q.selected === 'bigch' && Q.explode < 0.03))); api.frame(); }
function onClose(api) { LIVE.perf = null; if (api && api.setFlowRate) api.setFlowRate(1); }

export default {
  id: 'plate-hx', kicker: T('Equipment3D · เครื่องแลกเปลี่ยนความร้อนแบบแผ่น', 'Equipment3D · Plate heat exchanger'),
  title: T('Gasketed Plate Heat Exchanger', 'Gasketed Plate Heat Exchanger'),
  subtitle: T('โมเดลเชิงสอน: งานและขนาดแผ่นตาม Towler & Sinnott Ex 19.13 (เมทานอล 100,000 kg/h จาก 95 เป็น 40 °C ด้วยน้ำกร่อย แผ่นไทเทเนียม 121 แผ่น แผ่นละ 0.75 m²) · ชิ้นส่วนตาม API 662 และคู่มือ Alfa Laval', 'Teaching composite: duty and plate size from Towler & Sinnott Ex 19.13 (100,000 kg/h methanol from 95 to 40 °C with brackish water, 121 titanium plates of 0.75 m²) · parts after API 662 and the Alfa Laval manuals'),
  fieldNote: T('ลำดับขั้นจัดโดยผู้จัดทำ งานเปิด ล้าง และปิด pack ตามคู่มือ Alfa Laval (2019, 2026) การตัดพลังงานตาม 29 CFR 1910.147 งาน blind และไล่ก๊าซตาม Kister (1990) ซึ่งเขียนสำหรับหอกลั่น และ BP (2002) ใช้ที่นี่โดยอนุโลม ให้ทำตามขั้นตอนของโรงงานและคู่มือของเครื่องเสมอ', 'Step order arranged by the author. Opening, cleaning and closing follow the Alfa Laval manuals (2019, 2026); energy isolation follows 29 CFR 1910.147; blinding and purging follow Kister (1990), who writes for distillation columns, and BP (2002), both applied here by analogy. Always follow the site’s own procedure and the manual of the unit.'),
  parts, whatIf, proportions, about, fieldSteps, faults, quiz, flowPaths: PATHS, particleR: 0.012, onStep, onFrame, init(api) { setGates(api); onFrame(api, 0); api.ui.exitMode(); api.controls.addEventListener('start', () => { fly = null; }); },
  lotoAt: KEYS.map(k => [XV, LINES[k][0] + 0.32, LINES[k][1], 'valves']), lotoScale: 1.1,
  perf: { render: perfRender, onClose }, testPoints: M.testPoints, capColor: 0x64748b,
  viewDir: [0.80, 0.26, 1.0], viewDist: 0.80,
  refs: [
    '<b>โมเดลนี้เป็นโมเดลเชิงสอน / This is a teaching composite</b>: duty, flows, temperatures, number of plates, effective plate size, plate thickness, gap and port diameter from Towler &amp; Sinnott Ex 19.13; components and names from API 662 (first edition, 1995; later editions exist) and the Alfa Laval manuals. The example gives no frame, bolts, plate outline, corrugation or piping: these are visual. Methanol downwards and water upwards, the vents, drains, blinds and valves are the author’s arrangement. The A dimension is the author’s sum of plate thicknesses and gaps. Outlet temperatures were added by the author and have no answer in the example. Not modelled: narrowing of the channels by fouling (it adds thermal resistance only), flow maldistribution between channels, heat transfer in the port areas, pressure limits, pumps, relief devices, instruments and heat lost to the room.',
    'Towler, G., &amp; Sinnott, R. (2022). <i>Chemical engineering design</i> (3rd ed.). Butterworth-Heinemann. P. 252 and Table 7.2, p. 254 (purchase cost); Ex 19.1, p. 858; §19.12.1, Tables 19.7–19.8, Fig. 19.58 and Eqs 19.55–19.58, pp. 912–916; Ex 19.13, pp. 916–918; Ex 19.16, p. 939.',
    'American Petroleum Institute. (1995). <i>Plate heat exchangers for general refinery services</i> (API Standard 662, 1st ed.). pp. 1–5.',
    'Alfa Laval. (2019). <i>Instruction manual: Gasketed plate-and-frame heat exchangers, BaseLine, M line</i> (200000423-1-EN-GB). pp. 11–12, 25–27, 33–42.',
    'Alfa Laval. (2026). <i>Maintenance manual: Plate heat exchangers</i> (200019583-2-EN-GB). pp. 12, 18–20, 25, 34–36, 39, 41–62.',
    '<i>Guide to compact heat exchangers, Module 2.1: Plate heat exchanger types</i> (GIR 077). (2000, September). pp. 19–25.',
    'Perry, R. H., &amp; Green, D. W. (Eds.). (2008). <i>Perry’s chemical engineers’ handbook</i> (8th ed.). McGraw-Hill. Sec. 11, pp. 11-54 to 11-57; Tables 11-19 and 11-20, p. 11-56.',
    'Woods, D. R. (2007). <i>Rules of thumb in engineering practice</i>. Wiley-VCH. Appendix D, § 3.3, as recorded in Economics Studio (record W061); the book itself was not read.',
    'National Institute for Occupational Safety and Health. <i>NIOSH pocket guide to chemical hazards: Methyl alcohol</i>. cdc.gov/niosh/npg/npgd0397.html',
    'Kister, H. Z. (1990). <i>Distillation operation</i>. McGraw-Hill. p. 259; Sec. 11.3–11.5, pp. 289–295.',
    'BP. (2002). <i>Hazards of nitrogen and catalyst handling</i> (1st ed., Booklet Ten). pp. 4, 6, 8, 17–18, 23.',
    'Occupational Safety and Health Administration. (2002). 29 CFR 1910.146 Permit-required confined spaces, (b), p. 468. 29 CFR 1910.147 The control of hazardous energy (lockout/tagout), (c)(9), p. 493; (d)(1)–(6), pp. 493–494; (e)(1)–(3) and (f)(1), p. 494.',
  ],
};
