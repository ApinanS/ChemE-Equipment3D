// Liquid–liquid extraction in a mixer-settler cascade.
// Stages: Towler & Sinnott (2022), Ex 17.10, pp. 721–722, method pp. 720–721; stage balances and overall efficiency: Treybal (1951), pp. 162–164, and Treybal (1980), p. 521.
// Mixer: Treybal (1980), Illustration 10.7, pp. 525–526, Eqs. (10.56)–(10.71), pp. 522–524. Settler: Eq. (10.72), p. 528. Overflow leg: Perry's (2008), Eq. (15-184), p. 15-97.
// Author's choices: straight lines between the points of the solubility curve, tie lines interpolated in Hand coordinates (Treybal 1951, Fig. 2.28, p. 30), densities read from Fig. 4.7 (Treybal 1951, p. 92).
import CH from '../lle_charts.json';
export const EX = { xf: 0.45, SF: 0.32, rn: 0.10 };                                      // feed, solvent/feed, final raffinate; p. 721
export const EY = { xf: 0.50, SF: 0.30, rn: 0.10 };                                      // Treybal (1951), Illustration 5, p. 162
export const MX = { qC: 3e-3, qD: 3e-4, T: 0.5, Z: 0.5, di: 0.15, N: 13.3, rC: 998, rD: 865, mC: 0.95e-3, mD: 0.59e-3, DC: 2.2e-9, DD: 1.5e-9, sig: 0.022, K: 20.8, Po: 0.72, g: 9.807 };   // Treybal (1980), p. 525
export const DEF = { ...EX, EO: 0.90, F: 6.5, tie: 0, N: MX.N, qC: MX.qC, qD: MX.qD, di: MX.di };   // EO, F (t/h): author
export const GEO = { TS: 8.4 * Math.sqrt(MX.qC + MX.qD) };                               // settler drawn, for the flow of the mixer: 0.4826 m
export const LEG = { Z1: 0.90, Z3: 0.50 };                                               // light overflow and interface above the bottom, in settler diameters (author)
const NK = CH.C.length, TP = [CH.tieT, CH.tieY];
export const XE = CH.C.map((c, i) => [1 - c - CH.xE[i], CH.xE[i], c]), XR = CH.C.map((c, i) => [1 - c - CH.xR[i], CH.xR[i], c]);   // [water, TCE, acetone]
const lin = (a, b, t) => a.map((v, k) => v + t * (b[k] - v));
export function onCurve(X, c) { const i = Math.max(0, Math.min(NK - 2, CH.C.findLastIndex(v => v <= c))); return lin(X[i], X[i + 1], (c - CH.C[i]) / (CH.C[i + 1] - CH.C[i])); }
function cross(X, f) {                                                                    // first change of sign of f(point) along the curve, straight line between points
  const v = X.map(f), s = Math.sign(v[0]); let i = v.findIndex(q => Math.sign(q) !== s); if (i < 1 || !s) return null; return lin(X[i - 1], X[i], v[i - 1] / (v[i - 1] - v[i]));
}
const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
const hand = TP.map(t => t.map(([r, e]) => { const R = onCurve(XR, r), E = onCurve(XE, e); return [Math.log(E[2] / E[1]), Math.log(R[2] / R[0])]; }));   // ln(xC/xB) of the extract, ln(xC/xA) of the raffinate
export function tieR(e, k) {                                                              // raffinate in equilibrium with extract e
  const H = hand[k], y = Math.log(e[2] / e[1]); let i = H.findLastIndex(p => p[0] <= y); i = Math.max(0, Math.min(H.length - 2, i)); const x = Math.exp(H[i][1] + (y - H[i][0]) * (H[i + 1][1] - H[i][1]) / (H[i + 1][0] - H[i][0]));
  return cross(XR, p => p[2] - x * p[0]);
}
const rho = (k, c) => { const D = CH.dens, i = Math.max(0, Math.min(D.C.length - 2, D.C.findLastIndex(v => v <= c))); return 1000 * (D[k][i] + (c - D.C[i]) * (D[k][i + 1] - D[k][i]) / (D.C[i + 1] - D.C[i])); };
export const rhoE = c => rho('E', c), rhoR = c => rho('R', c);
export const NMAX = 12;
export function minSolvent(xf, rn, k) {                                                   // solvent at which the tie line through the feed is an operating line: endless stages
  const f = [1 - xf, 0, xf], rm = onCurve(XR, rn), v = XE.map((e, i) => { if (!i) return null; const r = tieR(e, k); return r ? det(f, r, e) : null; });
  let i = 2; while (i < NK && !(v[i] !== null && v[i - 1] !== null && Math.sign(v[i]) !== Math.sign(v[i - 1]))) i++; if (i >= NK) return null;
  const e = lin(XE[i - 1], XE[i], v[i - 1] / (v[i - 1] - v[i])); return { e, SF: -det(rm, e, f) / det(rm, e, [0, 1, 0]) };
}
export function stages(p, k = p.tie ?? 0) {                                               // basis: 100 kg of feed
  const F = 100, S = 100 * p.SF, f = [1 - p.xf, 0, p.xf], M = [F * f[0], S, F * f[2]].map(v => v / (F + S)), rm = onCurve(XR, p.rn), o = { F, S, f, M, rm, st: [], ok: false };
  if (p.xf <= p.rn + 1e-9) return { ...o, why: 'feed' };
  if (M[2] <= p.rn + 1e-6) return { ...o, why: 'easy' };                                    // the mixture itself is already below the target
  const lim = onCurve(XE, Math.min(M[2], CH.C[NK - 1])), lr = onCurve(XR, Math.min(M[2], CH.C[NK - 1]));
  if (M[2] >= CH.C[NK - 1] || M[1] >= lim[1] || M[1] <= lr[1]) return { ...o, why: 'one' };             // the mixture point lies outside the curve: one liquid only
  const e1 = cross(XE.slice(1), q => det(rm, M, q)); if (!e1 || e1[2] <= p.rn) return { ...o, why: 'one' };
  const E1 = (F + S) * (M[2] - rm[2]) / (e1[2] - rm[2]), Rn = F + S - E1, dA = F * f[0] - E1 * e1[0], D = [dA, -E1 * e1[1], F * f[2] - E1 * e1[2]], d = F - E1;
  Object.assign(o, { e1, E1, Rn, D, d, P: D.map(v => v / d), rec: (F * f[2] - Rn * rm[2]) / (F * f[2]) }); let e = e1, E = E1, r0 = p.xf;
  for (let n = 1; n <= NMAX; n++) {
    const r = tieR(e, k); if (!r) return { ...o, why: 'plait' }; const s = { n, e, r, E }; o.st.push(s);
    const nx = cross(XE, q => det(r, D, q)); if (nx && r[2] > p.rn) { s.R = (dA - d * nx[0]) / (r[0] - nx[0]); s.En = s.R - d; }
    if (r[2] <= p.rn) { o.ok = true; o.N = n - 1 + (r0 - p.rn) / (r0 - r[2]); o.Ni = n; s.R = Rn; break; }
    if (r[2] >= r0 - 1e-6 && n > 1 || !nx) return { ...o, why: 'pinch' };
    r0 = r[2]; e = nx; E = s.En;
  }
  return o.ok ? o : { ...o, why: 'many' };
}
export const CMAX = CH.dens.C[CH.dens.C.length - 1];                                       // highest acetone content of the density chart
export function fixedStages(p, n = 6) {                                                   // a given number of stages and a given solvent: find the raffinate that leaves
  let lo = 1e-6, hi = p.xf - 0.001; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, s = stages({ ...p, rn: m }); if (s.why === 'easy' || (s.ok && s.N <= n)) hi = m; else lo = m; } return stages({ ...p, rn: hi + 1e-7 });
}
export function live(p) {                                                                 // design: stages towards the target (N, triangle). st: what each stage holds when that whole number of ideal stages runs
  const s = stages(p), m = minSolvent(p.xf, p.rn, p.tie), k = p.F * 1000 / 100 / 3600, a = s.ok ? fixedStages(p, s.Ni) : null, run = a && a.ok && a.st.length === s.Ni ? a : s;      // k: kg/s per kg of the 100 kg basis
  const size = x => x.st.forEach(q => { q.dE = rhoE(q.e[2]); q.dR = rhoR(q.r[2]); q.dd = q.dE - q.dR; if (q.R > 0) { q.v = k * (q.E / q.dE + q.R / q.dR); q.TS = 8.4 * Math.sqrt(q.v); q.phi = (q.E / q.dE) / (q.E / q.dE + q.R / q.dR); q.Z2 = (LEG.Z1 - LEG.Z3) * q.dR / q.dE + LEG.Z3; } }); size(s); if (run !== s) size(run);
  return { ...s, std: s.st, st: run.st, out: run.rm, rrec: run.rec, run, min: m, ratio: m ? p.SF / m.SF : null, real: s.ok ? Math.ceil(s.N / p.EO - 1e-9) : null, TS1: run.st[0]?.TS, mx: mixer({ ...MX, N: p.N, qC: p.qC, qD: p.qD, di: p.di }) };
}
const TB = { Sh: [3.20, 10.7, 16.0, 21.3, 26.7, 53.3, 107, 213, 320], l1: [0.262, 0.680, 0.860, 0.982, 1.082, 1.324, 1.484, 1.560, 1.60], B1: [1.49, 1.49, 1.48, 1.47, 1.49, 1.43, 1.39, 1.31, 1.31] };   // Table 10.1, p. 524: rows with both values
const tab = (Y, x) => { const i = Math.max(0, Math.min(TB.Sh.length - 2, TB.Sh.findLastIndex(v => v <= x))); return Y[i] + (Math.max(TB.Sh[0], Math.min(320, x)) - TB.Sh[i]) * (Y[i + 1] - Y[i]) / (TB.Sh[i + 1] - TB.Sh[i]); };
export function dispersion(q, ratio) {                                                    // unbaffled vessel run full: Eqs. (10.56), (10.58), (10.61)
  const V = Math.PI / 4 * q.T ** 2 * q.Z, pF = q.qD / (q.qC + q.qD), ph = ratio * pF, rM = q.rC * (1 - ph) + q.rD * ph, mM = q.mC / (1 - ph) * (1 + 6 * q.mD * ph / (q.mD + q.mC)), Re = q.di ** 2 * q.N * rM / mM, P = q.Po * rM * q.N ** 3 * q.di ** 5;
  const g0 = P * q.qD * q.mC ** 2 / (V * q.sig ** 3), g1 = q.mC ** 3 / (q.qD * q.rC ** 2 * q.sig), g2 = q.rC / (q.rC - q.rD), g3 = q.sig ** 3 * q.rC / (q.mC ** 4 * q.g), g4 = q.mD / q.mC;
  return { V, pF, ph, rM, mM, Re, P, g0, g1, g2, g3, g4, y: 3.39 * g0 ** 0.247 * g1 ** 0.427 * g2 ** 0.430 * g3 ** 0.401 * g4 ** 0.0987 };
}
export const NIT = 15;
export function mixer(q) {
  let y = 0.9; for (let i = 0; i < NIT; i++) y = Math.min(1, dispersion(q, y).y); const o = dispersion(q, y), { V, P, rM } = o, ph = y * o.pF;
  const dp = 10 ** (-2.066 + 0.732 * ph) * (q.mC / q.rC) ** 0.0473 * (P / (V * rM)) ** -0.204 * (q.sig / q.rC) ** 0.274, a = 6 * ph / dp, Sc = q.mC / (q.rC * q.DC), Sh = sherwood(q, P / V, dp), kC = Sh * q.DC / dp, th = V / (q.qC + q.qD);
  const l1 = tab(TB.l1, Sh), B1 = tab(TB.B1, Sh), x = 64 * q.DD * th / dp ** 2, kD = -dp / (6 * th) * (Math.log(3 / 8 * B1 * B1) - l1 * x), KD = 1 / (1 / kD + q.K / kC), VD = q.qD / (Math.PI / 4 * q.T ** 2), Nt = q.Z * KD * a / VD;   // first term of Eq. (10.66)
  return { ...o, raw: dispersion(q, y).y, ratio: y, ph, pV: P / V, eps: P / (V * rM), dp, a, Sc, Sh, kC, th, l1, B1, ex: B1 * B1 * Math.exp(-l1 * x), x, kD, KD, VD, Nt, E: Nt / (Nt + 1), tip: Math.PI * q.di * q.N, TS: 8.4 * Math.sqrt(q.qC + q.qD) };
}
export const sherwood = (q, pV, dp) => 2 + 0.47 * (dp ** (4 / 3) * pV ** (1 / 3) * q.rC ** (2 / 3) / q.mC) ** 0.62 * (q.di / q.T) ** 0.17 * (q.mC / (q.rC * q.DC)) ** 0.36;   // Eq. (10.65)

const EYE = ['In the printed figure the first extract is drawn at 52.0 %, while the book’s own construction lines meet at 52.9 %, and the operating lines are drawn slightly off the construction. The next stage starts from there, so the error is carried on. The tie lines agree (P8b to P10b).', 'ในรูปที่พิมพ์ จุดเฟสสกัดแรกอยู่ที่ 52.0 % แต่เส้นที่หนังสือใช้สร้างจุดนี้ตัดกันที่ 52.9 % และเส้นทำงานก็วาดเยื้องจากแนวที่ควรเป็นเล็กน้อย ขั้นถัดไปเริ่มจากจุดเหล่านี้ ความคลาดเคลื่อนจึงถูกส่งต่อ ส่วนเส้นสมดุลตรงกัน (P8b ถึง P10b)'];
const TRE = ['Treybal steps off the stages by hand on a triangular diagram (Fig. 6.33). The model uses his printed tie-line values, but his solubility curve is not printed as numbers, so the curve of Towler’s figure is used. The two differ on the water side: his first two raffinates hold 3.1 and 1.5 % TCE, against 5.3 and 4.3 % on this curve.', 'Treybal นับขั้นด้วยมือบนแผนภาพสามเหลี่ยม (รูป 6.33) โมเดลใช้ค่าเส้นสมดุลที่เขาพิมพ์ไว้ แต่เส้นการละลายของเขาไม่ได้พิมพ์เป็นตัวเลข จึงใช้เส้นจากรูปของ Towler สองเส้นนี้ต่างกันฝั่งน้ำ ราฟฟิเนตสองขั้นแรกของเขามี TCE 3.1 และ 1.5 % แต่บนเส้นนี้เป็น 5.3 และ 4.3 %'];
const VIS = ['Follows from the viscosity in M8.', 'เป็นผลต่อจากความหนืดในข้อ M8'], SHW = ['Follows from the Sherwood number in M18. The “b” point below starts from the printed values.', 'เป็นผลต่อจากเลขเชอร์วูดในข้อ M18 จุด “b” ด้านล่างเริ่มจากค่าที่พิมพ์'];
export const EXPLAIN = {
  P2: ['The text says 45 % acetone, but the point drawn in the figure lies at 46.0 %.', 'เนื้อความบอกอะซิโตน 45 % แต่จุดที่วาดในรูปอยู่ที่ 46.0 %'],
  ...Object.fromEntries(['P4', 'P5', 'P6', 'P7', 'P9', 'P10', 'P11', 'P12'].map(k => [k, EYE])),
  P13: ['In the drawing towards the target, the raffinate leaves the fifth stage at 10.8 %, just above the limit of 10 %, so the model needs 5.08 stages and counts six. With the feed at 46.0 %, as drawn, it is 10.2 % and 5.02 stages. The answer hangs on the last few tenths of a per cent of a drawing, which is why the book installs six.', 'ในการวาดให้ถึงเป้าหมาย ราฟฟิเนตออกจากขั้นที่ห้าที่ 10.8 % เกินเกณฑ์ 10 % เล็กน้อย โมเดลจึงต้องใช้ 5.08 ขั้นและนับเป็นหก ถ้าวางสารป้อนที่ 46.0 % ตามรูปจะได้ 10.2 % และ 5.02 ขั้น คำตอบขึ้นกับเศษไม่กี่ส่วนสิบของเปอร์เซ็นต์ในการวาด หนังสือจึงให้สร้างหกขั้น'],
  P14: ['The book adds one stage to its five because the drawing is approximate. The model counts six theoretical stages without any addition.', 'หนังสือเพิ่มหนึ่งขั้นจากห้าเพราะการวาดเป็นค่าประมาณ ส่วนโมเดลนับได้หกขั้นทางทฤษฎีโดยไม่ได้เพิ่ม'],
  P11b: ['Tie lines 1 to 3 of the book agree with its own curve within 2 %. This one was judged 9 % too high in acetone, compared with the tie lines printed beside it.', 'เส้นสมดุลที่ 1 ถึง 3 ของหนังสือตรงกับเส้นของรูปเองภายใน 2 % เส้นนี้กะไว้สูงไป 9 % เมื่อเทียบกับเส้นสมดุลที่พิมพ์อยู่ข้างกัน'],
  ...Object.fromEntries(['T4', 'T5', 'T6', 'T8', 'T9', 'T10', 'T11', 'T12'].map(k => [k, TRE])),
  M8: ['The book left out the factor 6 of Eq. (10.58) when the numbers were put in. Without it the result is 1.067 × 10⁻³, as printed. With it, it is 1.229 × 10⁻³.', 'หนังสือตกเลข 6 ของ Eq. (10.58) ตอนแทนค่า ถ้าไม่คูณ 6 จะได้ 1.067 × 10⁻³ ตรงกับที่พิมพ์ ถ้าคูณตามสมการจะได้ 1.229 × 10⁻³'],
  M9: VIS, M10: ['Agrees although the Reynolds number differs, because the power number read by the book (0.72) is used as it stands.', 'ตรงกันแม้เลขเรย์โนลด์ต่าง เพราะใช้ power number 0.72 ที่หนังสืออ่านไว้ตามเดิม'],
  M15: ['The book rounds the drop size to 2.55 × 10⁻⁴ m.', 'หนังสือปัดขนาดหยดเป็น 2.55 × 10⁻⁴ m'], M16: ['Follows from the rounded drop size in M15. M16b starts from the printed value.', 'เป็นผลต่อจากขนาดหยดที่ปัดไว้ในข้อ M15 ข้อ M16b เริ่มจากค่าที่พิมพ์'],
  M18: ['The book left out the exponent 0.62 of Eq. (10.65) when the numbers were put in. Without it the result is about 65, as printed. With it, it is 22.9. The live panel uses the printed equation, so its efficiency is lower than the book’s.', 'หนังสือตกเลขชี้กำลัง 0.62 ของ Eq. (10.65) ตอนแทนค่า ถ้าไม่ยกกำลังจะได้ราว 65 ตรงกับที่พิมพ์ ถ้ายกกำลังตามสมการจะได้ 22.9 แผงคำนวณสดใช้สมการที่พิมพ์ ประสิทธิภาพจึงต่ำกว่าของหนังสือ'],
  M19: SHW, M21: ['The model takes the eigenvalues of Table 10.1 for its own Sherwood number, so this also follows from M18.', 'โมเดลใช้ค่าในตาราง 10.1 ตามเลขเชอร์วูดของตัวเอง จึงเป็นผลต่อจากข้อ M18 เช่นกัน'], M22: SHW, M23: SHW, M24: SHW,
  M19b: ['The printed Sherwood number and drop size give 5.63 × 10⁻⁴. The printed 5.45 × 10⁻⁴ fits when the 2 at the start of Eq. (10.65) is left out as well, so 63.3 instead of 65.3.', 'เลขเชอร์วูดและขนาดหยดที่พิมพ์ให้ 5.63 × 10⁻⁴ ส่วน 5.45 × 10⁻⁴ ที่พิมพ์จะตรงเมื่อตัดเลข 2 ตัวหน้าของ Eq. (10.65) ออกด้วย คือใช้ 63.3 แทน 65.3'],
};
export function testPoints() {
  const t = (id, grp, what, whatTh, value, book, unit, tol = 0.005) => { const dev = value / book - 1; return { id, grp, what, whatTh, value, book, unit, tol, dev, pass: Math.abs(dev) <= tol }; }, G = 0.02, g = CH.fig, s = stages(EX, 0), y = stages(EY, 1), out = [];
  out.push(t('P1', 'A', 'Mixture of feed and solvent (point O), acetone', 'ของผสมสารป้อนกับตัวทำละลาย (จุด O), อะซิโตน', s.M[2], 0.34, 'kg/kg'));
  out.push(t('P2', 'A', 'Feed as plotted in Fig. 17.69', 'สารป้อนตามที่วาดในรูป 17.69', EX.xf, g.f, 'kg/kg', G));
  g.e.forEach((b, i) => out.push(t('P' + (3 + i), 'A', `Extract from stage ${i + 1}, Fig. 17.69`, `เฟสสกัดจากขั้น ${i + 1} จากรูป 17.69`, s.st[i].e[2], b, 'kg/kg', G)));
  [...g.r, 0.10].forEach((b, i) => out.push(t('P' + (8 + i), 'A', i < 4 ? `Raffinate from stage ${i + 1}, Fig. 17.69` : 'Raffinate from stage 5', i < 4 ? `ราฟฟิเนตจากขั้น ${i + 1} จากรูป 17.69` : 'ราฟฟิเนตจากขั้น 5', s.st[i].r[2], b, 'kg/kg', G)));
  out.push(t('P13', 'A', 'Theoretical stages needed', 'จำนวนขั้นทางทฤษฎีที่ต้องใช้', s.Ni, 5, ''), t('P14', 'A', 'Stages to install', 'จำนวนขั้นที่ควรสร้าง', s.Ni, 6, ''));
  g.e.slice(0, 4).forEach((b, i) => out.push(t(`P${8 + i}b`, 'A', `Raffinate ${i + 1} from the tie line at the extract drawn in the book`, `ราฟฟิเนต ${i + 1} จากเส้นสมดุลที่เฟสสกัดซึ่งหนังสือวาดไว้`, tieR(onCurve(XE, b), 0)[2], g.r[i], 'kg/kg', G)));
  const M = 0.384, E1 = 130 * (M - 0.10) / (0.557 - 0.10), R1 = (100 * (0.50 - 0.044) + 80.8 * (0.044 - 0.073)) / (0.531 - 0.044), R2 = (89.0 * (0.531 - 0.027) + 69.8 * (0.027 - 0.044)) / (0.622 - 0.027);
  out.push(t('T1', 'B', 'Mixture point M, acetone', 'จุดผสม M, อะซิโตน', y.M[2], 0.384, 'kg/kg'));
  [0.557, 0.489, 0.403, 0.300, 0.180].forEach((b, i) => out.push(t('T' + (2 + i), 'B', `Extract from stage ${i + 1}`, `เฟสสกัดจากขั้น ${i + 1}`, y.st[i].e[2], b, 'kg/kg', G)));
  [0.438, 0.363, 0.287, 0.206, 0.120].forEach((b, i) => out.push(t('T' + (7 + i), 'B', `Raffinate from stage ${i + 1}`, `ราฟฟิเนตจากขั้น ${i + 1}`, y.st[i].r[2], b, 'kg/kg', G)));
  out.push(t('T12', 'B', 'Theoretical stages', 'จำนวนขั้นทางทฤษฎี', y.N, 5.2, '', G));
  [['T13b', 'Final extract', 'เฟสสกัดสุดท้าย', E1, 80.8, 'lb/h'], ['T14b', 'Final raffinate', 'ราฟฟิเนตสุดท้าย', 130 - 80.8, 49.2, 'lb/h'], ['T15b', 'Acetone not extracted', 'อะซิโตนที่ไม่ถูกสกัด', 49.2 * 0.10, 4.92, 'lb/h'], ['T16b', 'Acetone extracted', 'อะซิโตนที่สกัดได้', 100 * (50 - 4.92) / 50, 90.2, '%'], ['T17b', 'Raffinate from stage 1', 'ราฟฟิเนตจากขั้น 1', R1, 89.0, 'lb/h'], ['T18b', 'Extract from stage 2', 'เฟสสกัดจากขั้น 2', 89.0 - 100 + 80.8, 69.8, 'lb/h'], ['T19b', 'Raffinate from stage 2', 'ราฟฟิเนตจากขั้น 2', R2, 73.5, 'lb/h'], ['T20b', 'Extract from stage 3', 'เฟสสกัดจากขั้น 3', 73.5 - 100 + 80.8, 54.3, 'lb/h']].forEach(q => out.push(t(q[0], 'B', q[1], q[2], ...q.slice(3))));
  const q = MX, a = dispersion(q, 0.9), m = mixer(q), dp = 2.55e-4, kD = -dp / (6 * 29.8) * Math.log(3 / 8 * 2.18e-26), KD = 1 / (1 / 8.57e-5 + 1 / (0.0481 * 5.45e-4)), Nt = 0.5 / (1.528e-3 / (2.01e-5 * 1940));
  [['M1', 'Vessel volume', 'ปริมาตรถัง', a.V, 0.09817, 'm³'], ['M2', 'Toluene in the feed, φDF', 'สัดส่วนโทลูอีนที่เข้า φDF', a.pF, 0.0909, ''], ['M3', 'Group μC³/(qD ρC² σ)', 'กลุ่ม μC³/(qD ρC² σ)', a.g1, 1.304e-10, ''], ['M4', 'Group ρC/Δρ', 'กลุ่ม ρC/Δρ', a.g2, 7.504, ''], ['M5', 'Group σ³ρC/(μC⁴ g)', 'กลุ่ม σ³ρC/(μC⁴ g)', a.g3, 1.330e9, ''], ['M6', 'Group μD/μC', 'กลุ่ม μD/μC', a.g4, 0.621, ''], ['M7', 'Density of the mixture', 'ความหนาแน่นของของผสม', a.rM, 987, 'kg/m³'],
   ['M8', 'Viscosity of the mixture, Eq. (10.58)', 'ความหนืดของของผสม Eq. (10.58)', a.mM, 1.067e-3, 'kg/m·s'], ['M9', 'Impeller Reynolds number', 'เลขเรย์โนลด์ของใบกวน', a.Re, 277000, ''], ['M10', 'Impeller power', 'กำลังของใบกวน', a.P, 127, 'W'], ['M11', 'Group P qD μC²/(V σ³)', 'กลุ่ม P qD μC²/(V σ³)', a.g0, 0.0329, ''], ['M12', 'Holdup ratio φD/φDF, Eq. (10.61)', 'อัตราส่วน φD/φDF Eq. (10.61)', a.y, 0.907, ''], ['M13', 'Toluene in the vessel, φD', 'สัดส่วนโทลูอีนในถัง φD', m.ph, 0.0824, ''], ['M14', 'Power per mass, P/(V ρM)', 'กำลังต่อมวล P/(V ρM)', m.eps, 1.311, 'W/kg'], ['M15', 'Drop size, Eq. (10.64)', 'ขนาดหยด Eq. (10.64)', m.dp, 2.55e-4, 'm'], ['M16', 'Area of the drops', 'พื้นที่ผิวหยด', m.a, 1940, 'm²/m³'], ['M17', 'Schmidt number', 'เลขชมิดท์', m.Sc, 433, ''],
   ['M18', 'Sherwood number, Eq. (10.65)', 'เลขเชอร์วูด Eq. (10.65)', m.Sh, 65.3, ''], ['M19', 'Coefficient of the water side', 'สัมประสิทธิ์ฝั่งน้ำ', m.kC, 5.45e-4, 'm/s'], ['M20', 'Holding time', 'เวลาที่อยู่ในถัง', m.th, 29.8, 's'], ['M21', 'Coefficient inside the drops, Eq. (10.66)', 'สัมประสิทธิ์ในหยด Eq. (10.66)', m.kD, 8.57e-5, 'm/s'], ['M22', 'Overall coefficient, Eq. (10.67)', 'สัมประสิทธิ์รวม Eq. (10.67)', m.KD, 2.01e-5, 'm/s'], ['M23', 'Transfer units, Eq. (10.70)', 'จำนวนหน่วยถ่ายโอน Eq. (10.70)', m.Nt, 12.76, ''], ['M24', 'Stage efficiency, Eq. (10.71)', 'ประสิทธิภาพขั้น Eq. (10.71)', m.E, 0.93, ''],
   ['M9b', 'Reynolds number from the printed viscosity', 'เลขเรย์โนลด์จากความหนืดที่พิมพ์', 0.15 ** 2 * 13.3 * 987 / 1.067e-3, 277000, ''], ['M16b', 'Area from the printed drop size', 'พื้นที่ผิวจากขนาดหยดที่พิมพ์', 6 * 0.0824 / dp, 1940, 'm²/m³'], ['M19b', 'Water side from the printed Sherwood number', 'ฝั่งน้ำจากเลขเชอร์วูดที่พิมพ์', 65.3 * q.DC / dp, 5.45e-4, 'm/s'], ['M21b', 'Inside the drops, from the printed series', 'ในหยด จากอนุกรมที่พิมพ์', kD, 8.57e-5, 'm/s'], ['M22b', 'Overall coefficient from printed values', 'สัมประสิทธิ์รวมจากค่าที่พิมพ์', KD, 2.01e-5, 'm/s'], ['M23b', 'Transfer units from printed values', 'หน่วยถ่ายโอนจากค่าที่พิมพ์', Nt, 12.76, ''], ['M24b', 'Efficiency from printed values', 'ประสิทธิภาพจากค่าที่พิมพ์', 12.76 / 13.76, 0.93, '']].forEach(z => out.push(t(z[0], 'C', ...z.slice(1))));
  return out;
}
