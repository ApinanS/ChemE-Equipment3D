// Sieve-tray column — Towler & Sinnott (2022) Example 17.6 (bottom plate), pp. 686–690; method §17.13, pp. 676–685.
// Chart values K1, psi, K2, C0 from Figs 17.34, 17.36, 17.37, 17.42 digitized from the vector paths of the book figures (digitizing script not published).
import CH from '../tray_charts.json';

const lg = Math.log10;
function iLog(c, x) {          // log–log interpolation on [[x],[y]], clamped; returns {v, out}
  const [X, Y] = c; if (x <= X[0]) return { v: Y[0], out: x < X[0] * 0.999 }; if (x >= X[X.length - 1]) return { v: Y[Y.length - 1], out: x > X[X.length - 1] * 1.001 };
  let i = 1; while (X[i] < x) i++; const t = (lg(x) - lg(X[i - 1])) / (lg(X[i]) - lg(X[i - 1]));
  return { v: 10 ** (lg(Y[i - 1]) + t * (lg(Y[i]) - lg(Y[i - 1]))), out: false };
}
function iLin(X, Y, x) { if (x <= X[0]) return Y[0]; if (x >= X[X.length - 1]) return Y[Y.length - 1]; let i = 1; while (X[i] < x) i++; return Y[i - 1] + (x - X[i - 1]) / (X[i] - X[i - 1]) * (Y[i] - Y[i - 1]); }

// Fig 17.34: K1(FLV, plate spacing); linear interpolation in spacing between the printed curves (author's choice)
const SP = [0.15, 0.25, 0.30, 0.45, 0.60, 0.90], SPK = ['0.15', '0.25', '0.30', '0.45', '0.60', '0.90'];
export function K1chart(FLV, lt) {
  const s = Math.min(Math.max(lt, 0.15), 0.90); let k = 0; while (k < SP.length - 2 && SP[k + 1] < s) k++;
  const a = iLog(CH.K1[SPK[k]], FLV), b = iLog(CH.K1[SPK[k + 1]], FLV);
  return { v: a.v + (s - SP[k]) / (SP[k + 1] - SP[k]) * (b.v - a.v), out: a.out || b.out || lt < 0.15 || lt > 0.90 };
}
// §17.13.3 restriction 4: hole/active-area correction to K1 (0.10 → 1.0, 0.08 → 0.9, 0.06 → 0.8)
export function holeAreaFactor(r) { return { v: r >= 0.10 ? 1 : iLin([0.06, 0.08, 0.10], [0.8, 0.9, 1.0], r), out: r < 0.06 }; }
// Fig 17.36: fractional entrainment psi(FLV, % flood); log interpolation between the printed % curves
const PCT = [30, 35, 40, 45, 50, 60, 70, 80, 90, 95];
export function psiChart(FLV, pct) {
  const p = Math.min(Math.max(pct, 30), 95); let k = 0; while (k < PCT.length - 2 && PCT[k + 1] < p) k++;
  const a = iLog(CH.psi[String(PCT[k])], FLV), b = iLog(CH.psi[String(PCT[k + 1])], FLV), w = (p - PCT[k]) / (PCT[k + 1] - PCT[k]);
  return { v: a.v ** (1 - w) * b.v ** w, out: a.out || b.out || pct < 30 || pct > 95 };
}
export const K2chart = hc => ({ v: iLin(CH.K2[0], CH.K2[1], hc), out: hc < CH.K2[0][0] || hc > CH.K2[0][CH.K2[0].length - 1] });   // Fig 17.37
const TD = [0.2, 0.6, 0.8, 1.0, 1.2];
export function C0chart(pctArea, td) {      // Fig 17.42: straight lines in % perforated area, interpolate in thickness/diameter
  const t = Math.min(Math.max(td, 0.2), 1.2); let k = 0; while (k < TD.length - 2 && TD[k + 1] < t) k++;
  const line = key => { const [X, Y] = CH.C0[key]; return Y[0] + (pctArea - X[0]) / (X[1] - X[0]) * (Y[1] - Y[0]); };
  const a = line(TD[k].toFixed(1)), b = line(TD[k + 1].toFixed(1));
  return { v: a + (t - TD[k]) / (TD[k + 1] - TD[k]) * (b - a), out: pctArea < 5 || pctArea > 20 || td < 0.2 || td > 1.2 };
}
// circle-segment geometry (what Figs 17.39 and 17.40 plot): downcomer area fraction <-> weir length, subtended angle
export function segment(adFrac) {
  let lo = 0.01, hi = Math.PI; for (let i = 0; i < 60; i++) { const th = (lo + hi) / 2; ((th - Math.sin(th)) / (2 * Math.PI) < adFrac) ? lo = th : hi = th; }
  const th = (lo + hi) / 2; return { theta: th, lwDc: Math.sin(th / 2), hFrac: (1 - Math.cos(th / 2)) / 2 };
}

// ---------- Example 17.6 data ----------
export const EX = {
  Fmass: 10000, xF: 0.10, xD: 0.95, xB: 0.01, R: 1.24, Mace: 58, Mw: 18, turndown: 0.7, stages: 10, effAssumed: 0.6, dPplate_mm: 100,
  base: { rhoV: 0.693, rhoL: 944, M: 18.4, sigma: 58.9e-3 }, top: { rhoV: 2.07, rhoL: 748, M: 56.1, sigma: 22.7e-3 },
  lt: 0.5, Dc: 0.914, AcBook: 0.556, adFrac: 0.12, ahFracTrial: 0.10, ahFrac: 0.07, hw: 50, dh: 5, tp: 5, hapBelow: 10, lwDcBook: 0.76,
  edge: 0.050, calm: 0.050, floodDesign: 0.85,
};

export function flows(g = EX, load = 1) {
  const MF = g.xF * g.Mace + (1 - g.xF) * g.Mw, F = g.Fmass / MF * load;
  const D = F * (g.xF - g.xB) / (g.xD - g.xB), B = F - D, V = D * (1 + g.R), Ltop = g.R * D, Lbot = g.R * D + F;
  return { MF, F, D, B, V, Ltop, Lbot };
}

// Book path (Ex 17.6 as printed): the column area Ac is the book's 0.556 m2 throughout
export function book(g = EX) {
  const fl = flows(g), b = g.base, t = g.top;
  const nReal = Math.ceil(g.stages / g.effAssumed - 1e-9), dPcol = g.dPplate_mm * 1e-3 * 1000 * 9.81 * nReal, Pbot = 101.4e3 + dPcol;
  const FLVb = fl.Lbot / fl.V * Math.sqrt(b.rhoV / b.rhoL), FLVt = fl.Ltop / fl.V * Math.sqrt(t.rhoV / t.rhoL);
  const K1b0 = K1chart(FLVb, g.lt).v, K1t0 = K1chart(FLVt, g.lt).v;
  const K1b = K1b0 * (b.sigma / 0.02) ** 0.2, K1t = K1t0 * (t.sigma / 0.02) ** 0.2;
  const ufb = K1b * Math.sqrt((b.rhoL - b.rhoV) / b.rhoV), uft = K1t * Math.sqrt((t.rhoL - t.rhoV) / t.rhoV);
  const Qb = fl.V * b.M / (b.rhoV * 3600), Qt = fl.V * t.M / (t.rhoV * 3600);
  const Anb = Qb / (g.floodDesign * ufb), Ant = Qt / (g.floodDesign * uft), Acb = Anb / (1 - g.adFrac), Act = Ant / (1 - g.adFrac);
  const Dcb = Math.sqrt(4 * Acb / Math.PI), Dct = Math.sqrt(4 * Act / Math.PI);
  const Ac = g.AcBook, Ad = g.adFrac * Ac, An = Ac - Ad, Aa = Ac - 2 * Ad, lw = g.lwDcBook * g.Dc;
  const Lw = fl.Lbot * b.M / 3600, Lwmin = g.turndown * Lw;
  const howMax = 750 * (Lw / (b.rhoL * lw)) ** (2 / 3), howMin = 750 * (Lwmin / (b.rhoL * lw)) ** (2 / 3);
  const K2 = K2chart(g.hw + howMin).v, uhWeep = (K2 - 0.90 * (25.4 - g.dh)) / Math.sqrt(b.rhoV);
  const AhTrial = g.ahFracTrial * Aa, uhMinTrial = g.turndown * Qb / AhTrial;
  const Ah = g.ahFrac * Aa, uhMin = g.turndown * Qb / Ah, uhMax = Qb / Ah;
  const C0 = C0chart(g.ahFrac * 100, g.tp / g.dh).v;                       // book: Ah/Ap ≈ Ah/Aa = 0.07, thickness/hole = 1
  const hd = 51 * (uhMax / C0) ** 2 * b.rhoV / b.rhoL, hr = 12.5e3 / b.rhoL, ht = hd + (g.hw + howMax) + hr;
  const hap = g.hw - g.hapBelow, Aap = lw * hap * 1e-3, Am = Math.min(Ad, Aap), hdc = 166 * (Lw / (b.rhoL * Am)) ** 2;
  const hb = (g.hw + howMax) + ht + hdc, hbLimit = 0.5 * (g.lt * 1000 + g.hw), tr = Ad * hb * 1e-3 * b.rhoL / Lw;
  const uv = Qb / An, pctFlood = uv / ufb * 100, psi = psiChart(FLVb, pctFlood).v;
  const thetaC = 2 * Math.asin(g.lwDcBook) * 180 / Math.PI, edgeAngle = 180 - thetaC;
  const edgeLen = Math.PI * (g.Dc - g.edge) * edgeAngle / 180, Aedge = g.edge * edgeLen;
  const Acalm = 2 * (lw + g.edge) * g.calm, Ap = Aa - Aedge - Acalm, AhAp = Ah / Ap, lpdh = Math.sqrt(0.9 / AhAp);
  const nHoles = Ah / (Math.PI * (g.dh * 1e-3) ** 2 / 4), AcFromDc = Math.PI / 4 * g.Dc ** 2;
  return { ...fl, nReal, dPcol, Pbot, FLVb, FLVt, K1b0, K1t0, K1b, K1t, ufb, uft, Qb, Qt, Anb, Ant, Acb, Act, Dcb, Dct, Ac, Ad, An, Aa, lw, Lw, Lwmin,
    howMax, howMin, K2, uhWeep, AhTrial, uhMinTrial, Ah, uhMin, uhMax, C0, hd, hr, ht, hap, Aap, Am, hdc, hb, hbLimit, tr, uv, pctFlood, psi,
    thetaC, edgeLen, Aedge, Acalm, Ap, AhAp, lpdh, nHoles, AcFromDc };
}

// Live hydraulics with geometry consistent with Dc (bottom plate). p: { load, Dc, lt, adFrac, ahFrac, hw, dh, tp, foam }
export function hydraulics(p) {
  const g = { ...EX, ...p }, b = EX.base, fl = flows(EX, p.load ?? 1);
  const Ac = Math.PI / 4 * g.Dc ** 2, Ad = g.adFrac * Ac, An = Ac - Ad, Aa = Ac - 2 * Ad, seg = segment(g.adFrac), lw = seg.lwDc * g.Dc;
  const Ah = g.ahFrac * Aa, Vmass = p.Vmass ?? fl.V * b.M / 3600, Lw = p.Lmass ?? fl.Lbot * b.M / 3600, Qv = Vmass / b.rhoV, td = p.turndown ?? EX.turndown;
  const FLV = Lw / Vmass * Math.sqrt(b.rhoV / b.rhoL);
  const k1 = K1chart(FLV, g.lt), haf = holeAreaFactor(g.ahFrac);
  const K1 = k1.v * (b.sigma / 0.02) ** 0.2 * haf.v, uf = K1 * Math.sqrt((b.rhoL - b.rhoV) / b.rhoV);
  const uv = Qv / An, pctFlood = uv / uf * 100, psi = psiChart(FLV, pctFlood);
  const how = 750 * (Lw / (b.rhoL * lw)) ** (2 / 3), howMin = 750 * (td * Lw / (b.rhoL * lw)) ** (2 / 3);
  const K2 = K2chart(g.hw + howMin), uhWeep = (K2.v - 0.90 * (25.4 - g.dh)) / Math.sqrt(b.rhoV), uhMin = td * Qv / Ah, uh = Qv / Ah;
  const thetaC = seg.theta * 180 / Math.PI, edgeLen = Math.PI * (g.Dc - EX.edge) * (180 - thetaC) / 180;
  const Ap = Aa - EX.edge * edgeLen - 2 * (lw + EX.edge) * EX.calm, AhAp = Ah / Ap;
  const C0 = C0chart(AhAp * 100, g.tp / g.dh);
  const hd = 51 * (uh / C0.v) ** 2 * b.rhoV / b.rhoL, hr = 12.5e3 / b.rhoL, ht = hd + g.hw + how + hr;
  const Aap = lw * (g.hw - EX.hapBelow) * 1e-3, Am = Math.min(Ad, Aap), hdc = 166 * (Lw / (b.rhoL * Am)) ** 2;
  const hb = g.hw + how + ht + hdc, hbLimit = 0.5 * (g.lt * 1000 + g.hw), tr = Ad * hb * 1e-3 * b.rhoL / Lw;
  const lpdh = Math.sqrt(0.9 / AhAp), nHoles = Ah / (Math.PI * (g.dh * 1e-3) ** 2 / 4);
  const warn = {
    hole: g.dh >= 6.5, weirHigh: g.hw > 0.15 * g.lt * 1000, holeArea: g.ahFrac < 0.06, chart: k1.out || psi.out || K2.out || C0.out,
    crestLow: howMin < 10, pitch: lpdh < 2.0, pitchRange: lpdh < 2.5 || lpdh > 4.0,
  };
  return { hw: g.hw, k1Out: k1.out, psiOut: psi.out, k2Out: K2.out, FLV, K1, haf: haf.v, uf, uv, pctFlood, psi: psi.v, how, howMin, K2: K2.v, uhWeep, uhMin, uh, weeps: uhMin < uhWeep, C0: C0.v, hd, hr, ht,
    Aap, Am, hdc, hb, hbLimit, tr, Ac, Ad, An, Aa, Ah, Ap, AhAp, lw, lwDc: seg.lwDc, thetaC, lpdh, nHoles, Lw, Vmass, Qv, warn,
    ok: { flood: pctFlood <= 85, weep: uhMin >= uhWeep, backup: hb <= hbLimit, residence: tr >= 3, entrain: psi.v <= 0.1 } };
}

// Why each FAIL fails (shown in the Book check tab and the self-check)
export const EXPLAIN = {
  T7: ['Fig 17.34 read at FLV 0.029 between the 0.45 and 0.60 m curves gives 0.0925; the book reads 0.090. Chart-reading difference, partly from the author\'s linear interpolation in plate spacing between the printed curves (log interpolation would give 0.0916); the top diameter T10 still passes.', 'อ่านกราฟ 17.34 ที่ FLV 0.029 ระหว่างเส้น 0.45 กับ 0.60 m ได้ 0.0925 หนังสืออ่านได้ 0.090 เป็นความต่างจากการอ่านกราฟ ส่วนหนึ่งมาจากที่ผู้จัดทำประมาณค่าเชิงเส้นตามระยะถาดระหว่างสองเส้น (ถ้าประมาณแบบ log จะได้ 0.0916) เส้นผ่านศูนย์กลางด้านบน T10 ยังผ่าน'],
  T11: ['The book drops the constant 750 of Eq 17.53: (2.60/(944×0.695))^(2/3) = 0.0250 m, printed as 25.0 mm. Eq 17.53 as printed on p. 679 gives 18.8 mm. T11b reproduces the book\'s arithmetic.', 'หนังสือตกค่าคงที่ 750 ของสมการ 17.53: (2.60/(944×0.695))^(2/3) = 0.0250 m แล้วพิมพ์เป็น 25.0 mm สมการ 17.53 ตามหน้า 679 ให้ 18.8 mm ข้อ T11b คิดซ้ำตามวิธีของหนังสือ'],
  T12: ['Same cause as T11 (minimum rate 1.82 kg/s).', 'สาเหตุเดียวกับ T11 (อัตราต่ำสุด 1.82 kg/s)'],
  T18: ['Carries the lower how of T11. The book\'s own terms 33 + (50 + 25) + 13 sum to 121, not 118 (T18b); the page prints "= 18" and the text then uses 118.', 'ผลจาก how ที่ต่ำกว่าใน T11 พจน์ของหนังสือเอง 33 + (50 + 25) + 13 รวมได้ 121 ไม่ใช่ 118 (T18b) หน้ากระดาษพิมพ์ "= 18" แล้วข้อความใช้ 118'],
  T18b: ['Arithmetic in the book: 33 + 75 + 13 = 121.', 'เลขคณิตในหนังสือ: 33 + 75 + 13 = 121'],
  T19: ['The book rounds the apron area 0.695 × 0.040 = 0.0278 m² to 0.028 m² (T19b passes with 0.028).', 'หนังสือปัดพื้นที่ใต้ apron 0.695 × 0.040 = 0.0278 m² เป็น 0.028 m² (T19b ผ่านเมื่อใช้ 0.028)'],
  T20: ['Carries the how and ht of T11 and T18; with the book\'s 25, 118 and 2 mm the sum is 195 (T20b).', 'ผลจาก how และ ht ใน T11, T18 ถ้าใช้ 25, 118, 2 mm ของหนังสือ ผลรวมคือ 195 (T20b)'],
  T21: ['Carries hb of T20; with hb 0.195 m the formula gives 4.74 s (T21b).', 'ผลจาก hb ใน T20 ถ้าใช้ hb 0.195 m สมการให้ 4.74 s (T21b)'],
  T23: ['Fig 17.36 at FLV 0.141 and 42.2 % flood reads 0.0035; even at the book\'s 42.8 % it reads 0.0036 (T23b). The curve is on a log scale; the book\'s 0.0038 is 5 % above the digitized curve. Both are far below the 0.1 limit.', 'กราฟ 17.36 ที่ FLV 0.141 และ 42.2 % flood อ่านได้ 0.0035 ที่ 42.8 % ของหนังสือก็ได้ 0.0036 (T23b) แกนเป็น log ค่า 0.0038 ของหนังสือสูงกว่าเส้นที่ digitize 5 % ทั้งสองค่าต่ำกว่าเกณฑ์ 0.1 มาก'],
  T23b: ['See T23.', 'ดู T23'],
  T25: ['Passes. Note: the plate specification in Fig. 17.44 (p. 690) prints a hole pitch of 12.5 mm (2.5 dh), not 2.9 × 5 = 14.5 mm, and a plate pressure drop of 120 mm against the 118 mm in the text.', 'ผ่าน หมายเหตุ: ตารางสเปกถาดใน Fig. 17.44 (หน้า 690) พิมพ์ hole pitch 12.5 mm (2.5 dh) ไม่ใช่ 2.9 × 5 = 14.5 mm และความดันลด 120 mm ขณะที่ข้อความใช้ 118 mm'],
  T27: ['Book inconsistency: after choosing Dc = 0.914 m (p. 688) the book keeps Ac = 0.556 m², the top-section area for Dc 0.84 m; π/4 × 0.914² = 0.656 m². The Book check uses the printed 0.556; the 3D model and the Live tab use the consistent 0.656.', 'ความไม่สอดคล้องในหนังสือ: หลังเลือก Dc = 0.914 m (หน้า 688) หนังสือยังใช้ Ac = 0.556 m² ซึ่งเป็นพื้นที่ของส่วนบนที่ Dc 0.84 m ขณะที่ π/4 × 0.914² = 0.656 m² แท็บ Book check ใช้ 0.556 ตามที่พิมพ์ ส่วนโมเดล 3D และแท็บ Live ใช้ 0.656 ที่สอดคล้องกัน'],
};

export function bookChain(d = book()) {
  const b = EX.base;
  const howBook = 1000 * (d.Lw / (b.rhoL * d.lw)) ** (2 / 3);                     // book arithmetic, p. 688
  const htSum = 33 + (50 + 25) + 13;                                               // p. 689 prints "= 18", then uses 118
  const hdcRound = 166 * (2.60 / (b.rhoL * 0.028)) ** 2;
  const hbBook = (50 + 25) + 118 + 2, trBook = 0.067 * 0.195 * b.rhoL / 2.60;
  const psiBook = psiChart(0.14, 42.8).v, K2Book = K2chart(50 + 19.7).v;
  return { K2Book, howBook, htSum, hdcRound, hbBook, trBook, psiBook };
}

// Book anchors (Ex 17.6). tol 0.005 formula, 0.02 chart reading (plan §7)
export function testPoints() {
  const d = book();
  const P = [
    ['T1', 'Ex 17.6 distillate D', 'Ex 17.6 ผลิตภัณฑ์ยอด D', d.D, 43.5, 'kmol/h', 0.005],
    ['T2', 'Ex 17.6 vapour rate V', 'Ex 17.6 อัตราไอ V', d.V, 97.5, 'kmol/h', 0.005],
    ['T3', 'Ex 17.6 liquid below feed', 'Ex 17.6 อัตราของเหลวใต้ feed', d.Lbot, 508.5, 'kmol/h', 0.005],
    ['T4', 'Ex 17.6 base pressure', 'Ex 17.6 ความดันก้นหอ', d.Pbot / 1e5, 1.18, 'bar', 0.005],
    ['T5', 'Ex 17.6 FLV bottom', 'Ex 17.6 FLV ด้านล่าง', d.FLVb, 0.141, '–', 0.005],
    ['T6', 'Ex 17.6 K1 base (Fig 17.34)', 'Ex 17.6 K1 ด้านล่าง (กราฟ 17.34)', d.K1b0, 0.075, '–', 0.02],
    ['T7', 'Ex 17.6 K1 top (Fig 17.34)', 'Ex 17.6 K1 ด้านบน (กราฟ 17.34)', d.K1t0, 0.090, '–', 0.02],
    ['T8', 'Ex 17.6 flooding velocity base', 'Ex 17.6 ความเร็ว flooding ด้านล่าง', d.ufb, 3.43, 'm/s', 0.02],
    ['T9', 'Ex 17.6 vapour volume flow base', 'Ex 17.6 อัตราไอเชิงปริมาตร ด้านล่าง', d.Qb, 0.719, 'm³/s', 0.005],
    ['T10', 'Ex 17.6 column diameter top', 'Ex 17.6 เส้นผ่านศูนย์กลางหอด้านบน', d.Dct, 0.84, 'm', 0.02],
    ['T11', 'Ex 17.6 max weir crest how', 'Ex 17.6 how สูงสุด', d.howMax, 25.0, 'mm', 0.005],
    ['T12', 'Ex 17.6 min weir crest how', 'Ex 17.6 how ต่ำสุด', d.howMin, 19.7, 'mm', 0.005],
    ['T13', 'Ex 17.6 K2 (Fig 17.37) at hw + how(min) from Eq 17.53', 'Ex 17.6 K2 (กราฟ 17.37) ที่ hw + how(ต่ำสุด) จากสมการ 17.53', d.K2, 30.6, '–', 0.02],
    ['T14', 'Ex 17.6 weep-point hole velocity', 'Ex 17.6 ความเร็วในรูที่จุด weep', d.uhWeep, 14.7, 'm/s', 0.02],
    ['T15', 'Ex 17.6 min hole velocity, 7 % holes', 'Ex 17.6 ความเร็วในรูต่ำสุด รู 7 %', d.uhMin, 17.1, 'm/s', 0.005],
    ['T16', 'Ex 17.6 C0 (Fig 17.42)', 'Ex 17.6 C0 (กราฟ 17.42)', d.C0, 0.82, '–', 0.02],
    ['T17', 'Ex 17.6 dry-plate drop hd', 'Ex 17.6 hd', d.hd, 33.1, 'mm', 0.02],
    ['T18', 'Ex 17.6 total plate drop ht', 'Ex 17.6 ht รวม', d.ht, 118, 'mm', 0.02],
    ['T19', 'Ex 17.6 downcomer loss hdc', 'Ex 17.6 hdc', d.hdc, 1.61, 'mm', 0.005],
    ['T20', 'Ex 17.6 downcomer backup hb', 'Ex 17.6 hb', d.hb, 195, 'mm', 0.02],
    ['T21', 'Ex 17.6 residence time', 'Ex 17.6 เวลาอยู่ใน downcomer', d.tr, 4.7, 's', 0.02],
    ['T22', 'Ex 17.6 percent flooding', 'Ex 17.6 % flooding', d.pctFlood, 42.8, '%', 0.02],
    ['T23', 'Ex 17.6 entrainment psi (Fig 17.36)', 'Ex 17.6 ψ (กราฟ 17.36)', d.psi, 0.0038, '–', 0.02],
    ['T24', 'Ex 17.6 perforated area Ap', 'Ex 17.6 พื้นที่เจาะรู Ap', d.Ap, 0.286, 'm²', 0.005],
    ['T25', 'Ex 17.6 hole pitch lp/dh (Eq 17.54; book reads Fig 17.41)', 'Ex 17.6 lp/dh (สมการ 17.54; หนังสืออ่านกราฟ 17.41)', d.lpdh, 2.9, '–', 0.02],
    ['T26', 'Ex 17.6 number of holes', 'Ex 17.6 จำนวนรู', d.nHoles, 1502, '–', 0.005],
    ['T27', 'Ex 17.6 column area for Dc 0.914 m vs the Ac the book uses', 'Ex 17.6 พื้นที่หอที่ Dc 0.914 m เทียบ Ac ที่หนังสือใช้', d.AcFromDc, 0.556, 'm²', 0.005],
  ];
  // "b" points: the book's own chain from its printed intermediates (shows where each FAIL comes from)
  const c = bookChain(d);
  P.push(
    ['T11b', 'Ex 17.6 how as the book computes it (Eq 17.53 without the 750, result in m ×1000)', 'Ex 17.6 how ตามที่หนังสือคิด (สมการ 17.53 ไม่มี 750 ผลเป็น m ×1000)', c.howBook, 25.0, 'mm', 0.005],
    ['T13b', 'Ex 17.6 K2 at the book\'s hw + how = 69.7 mm (Fig 17.37)', 'Ex 17.6 K2 ที่ hw + how = 69.7 mm ของหนังสือ (กราฟ 17.37)', c.K2Book, 30.6, '–', 0.02],
    ['T18b', 'Ex 17.6 ht summed from the book\'s own terms 33 + (50 + 25) + 13', 'Ex 17.6 ht จากพจน์ของหนังสือเอง 33 + (50 + 25) + 13', c.htSum, 118, 'mm', 0.02],
    ['T19b', 'Ex 17.6 hdc with the book\'s rounded Aap = 0.028 m²', 'Ex 17.6 hdc ด้วย Aap ปัด 0.028 m² ของหนังสือ', c.hdcRound, 1.61, 'mm', 0.005],
    ['T20b', 'Ex 17.6 hb from the book\'s how 25, ht 118, hdc 2', 'Ex 17.6 hb จาก how 25, ht 118, hdc 2 ของหนังสือ', c.hbBook, 195, 'mm', 0.005],
    ['T21b', 'Ex 17.6 residence time with Ad 0.067, hb 0.195', 'Ex 17.6 เวลาอยู่ใน downcomer ด้วย Ad 0.067, hb 0.195', c.trBook, 4.7, 's', 0.02],
    ['T23b', 'Ex 17.6 psi at the book\'s FLV 0.14, 42.8 % flood (Fig 17.36)', 'Ex 17.6 ψ ที่ FLV 0.14, 42.8 % flood ของหนังสือ (กราฟ 17.36)', c.psiBook, 0.0038, '–', 0.02],
  );
  return P.map(([id, what, whatTh, value, bookV, unit, tol]) => ({ id, what, whatTh, value, book: bookV, unit, tol, dev: (value - bookV) / bookV, pass: Math.abs((value - bookV) / bookV) <= tol }));
}
