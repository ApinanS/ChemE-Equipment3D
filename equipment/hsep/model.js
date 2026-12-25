// Horizontal gas–liquid separator — Towler & Sinnott (2022) Example 16.3, pp. 603–604; method §16.3.1, §16.3.3, pp. 601, 603.

import { fall, cut, G0 } from '../vsep/model.js';                                  // falling speed of a drop: Stewart & Arnold (2008) Eqs 3.6–3.7, pp. 110–112, checked there against Ex 3.1
export { fall, cut, G0 };

export const EX = { L: 10000, V: 12500, rhoL: 962.0, rhoV: 23.6, P: 21, hvFrac: 0.5, LD: 4, hold: 10, Dstd1: 0.92, Dnew: 1.1, factor: 0.15 };
export const ut = (rhoL, rhoV) => 0.07 * Math.sqrt((rhoL - rhoV) / rhoV);          // Eq 16.6

// Circular segment: fraction of the circle's area below a chord at height h (0..D) from the bottom
export function segFrac(hOverD) {
  const x = Math.min(Math.max(hOverD, 0), 1), th = 2 * Math.acos(1 - 2 * x);         // central angle
  return (th - Math.sin(th)) / (2 * Math.PI);
}

// The book's method for a given vapour fraction fv and liquid-height rule: vapour height hv = fv-consistent height above the level.
// Book: hv = 0.5 Dv and fv = 0.5. Generalised (author): hv/Dv = 1 − hL/Dv, vapour area fraction fv = segFrac(hv/Dv) (segment above the level).
export function design(i) {
  const u_t = ut(i.rhoL, i.rhoV), us = i.demister ? u_t : i.factor * u_t;
  const Vv = i.V / (3600 * i.rhoV), QL = i.L / (3600 * i.rhoL);
  const hvD = i.hvD ?? 0.5, fv = i.fv ?? segFrac(hvD), fl = 1 - fv;
  const cA = Math.PI / 4 * fv;                         // vapour area = cA·Dv²
  const cU = Vv / cA;                                  // uv = cU·Dv⁻²
  const cReq = hvD / us;                               // required time = cReq·Dv
  const cAct = i.LD / cU;                              // actual time = Lv/uv = LD·Dv / (cU·Dv⁻²) = cAct·Dv³
  const Dmin = Math.sqrt(cReq / cAct);                 // cReq·D = cAct·D³
  const D = i.D ?? Dmin, AL = Math.PI / 4 * D * D * fl, Lv = i.LD * D, Vhold = AL * Lv, t = Vhold / QL;
  return { u_t, us, Vv, QL, fv, cA, cU, cReq, cAct, Dmin, D, AL, Lv, Vhold, t, tmin: t / 60 };
}

export function book(g = EX) {
  const base = { ...g, demister: false, hvD: g.hvFrac, fv: 0.5 };
  const d0 = design(base), d1 = design({ ...base, D: g.Dstd1 });
  const fac = Math.sqrt(g.hold / 7), Dn = g.Dstd1 * fac;
  const d2 = design({ ...base, D: g.Dnew });
  return { d0, d1, fac, Dn, d2,
    // the book's own arithmetic from its printed intermediates
    b_t1: 1.23 / 0.00289, b_V2: Math.PI * 1.1 ** 2 / 4 * 0.5 * (4 * 1.1), b_t2: 2.09 / 0.00289, b_Vh1: 0.332 * 3.7 };
}

// Falling drops. Ex 16.3 gives no viscosity; the author takes 0.013 cP, the gas viscosity of Stewart & Arnold (2008) Ex 3.1, p. 126
export const MU = 0.013e-3;
export const dropCut = u => cut(u, EX.rhoL, EX.rhoV, MU), dropFall = d => fall(d, EX.rhoL, EX.rhoV, MU).v;

// Wall: Towler Eq 14.13 with killed carbon steel A515 Gr 60 (17.1 ksi from 100 to 500 °F, Table 14.2, p. 448), fully radiographed welds (Table 14.3, p. 449: E = 1),
// design pressure 10 % above the operating gauge pressure (p. 447), 2 mm for corrosion (p. 450). The author reads 21 bar as absolute and rounds up to whole millimetres.
export const WL = { Pd: (EX.P - 1) * 1.1 * 0.1, S: 17.1 * 6.8948, E: 1, ca: 2 };   // N/mm²
export const tCalc = D => WL.Pd * D * 1000 / (2 * WL.S * WL.E - 1.2 * WL.Pd) + WL.ca, tWall = D => Math.ceil(tCalc(D));
export const mass = (D, L) => 240 * (D + tWall(D) / 1000) * L * tWall(D) / G0;     // Eq 14.33 with Cw = 1, cylinder only, kg
export const costH = S => 10200 + 31 * S ** 0.85, costV = S => 11600 + 34 * S ** 0.85;   // Table 7.2, p. 254: carbon steel, US$ January 2010

// Live panel. D is the diameter of the vessel looked at (1.1 m unless the caller changes it), its length is 4 D
export function live(p) {
  const hvD = 1 - p.hL, fv = segFrac(hvD), g = { ...EX, V: p.V, L: p.L, LD: p.LD, hold: p.hold, demister: p.demister, hvD, fv };
  const need = design(g);
  let Dfit = Math.max(Math.ceil(need.Dmin * 100) / 100, 0.1); while (design({ ...g, D: Dfit }).t < p.hold * 60 && Dfit < 6) Dfit = Math.round((Dfit + 0.01) * 100) / 100;
  const D = p.D ?? EX.Dnew, Lv = EX.LD * D, A = Math.PI / 4 * D * D;              // vessel drawn
  const uv = need.Vv / (fv * A), treq = hvD * D / need.us, tact = Lv / uv, thold = A * (1 - fv) * Lv / need.QL, vneed = hvD * D / tact;
  return { g, need, Dfit, D, Lv, drawn: { uv, treq, tact, thold, use: treq / tact, vneed, dcut: dropCut(vneed) }, ok: { settle: tact >= treq, hold: thold >= p.hold * 60 } };
}

// Upright vessel for the same duty, sized as in §16.3.2 (Eq 16.7) without a pad; diameter rounded up to the next 0.05 m, heights from Fig 16.11
export function upright(i = EX) {
  const u_t = ut(i.rhoL, i.rhoV), us = i.factor * u_t, Vv = i.V / 3600 / i.rhoV, Dv = Math.sqrt(4 * Vv / (Math.PI * us)), D = Math.ceil(Dv * 20 - 1e-9) / 20, A = Math.PI / 4 * D * D;
  const hL = i.L / 3600 / i.rhoL * i.hold * 60 / A, below = Math.max(D / 2, 0.6), above = Math.max(D, 1), H = hL + below + above, u = Vv / A;
  return { us, Dv, D, hL, below, above, H, u, use: u / us, dcut: dropCut(u), mass: mass(D, H) };
}

// Liquid volumes in the drawn vessel (m³), level h above its bottom. 2:1 ellipsoidal heads: half an ellipsoid of revolution on its side
export const LW = 0.75;                                                            // weir to the tangent line, m (visual)
export const headVol = (D, h) => { const x = Math.min(Math.max(h / D, 0), 1); return Math.PI * D ** 3 / 24 * (3 * x * x - 2 * x ** 3); };
export const cylVol = (D, L, h) => Math.PI / 4 * D * D * segFrac(h / D) * L;
export const endVol = h => cylVol(EX.Dnew, LW, h) + headVol(EX.Dnew, h), allVol = h => cylVol(EX.Dnew, EX.LD * EX.Dnew, h) + 2 * headVol(EX.Dnew, h), mainVol = h => allVol(h) - endVol(h);
export const QL0 = EX.L / 3600 / EX.rhoL, HEND = 0.30, HCREST = EX.Dnew / 2;       // feed; normal level beyond the weir (author's); crest of the weir
export const levelOf = (f, V) => { let a = 0, b = EX.Dnew; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(m) < V) a = m; else b = m; } return (a + b) / 2; };
// Level control valve stuck open and passing k times the feed: seconds until the liquid at the outlet has gone, with and without a weir (the weir still sends the feed over)
export const emptyWeir = (k = 2) => endVol(HEND) / (QL0 * (k - 1)), emptyOpen = (k = 2) => allVol(HCREST) / (QL0 * (k - 1));
// Stuck shut for t seconds, starting from the normal levels with a weir
export const fillWeir = t => { const V = endVol(HEND) + QL0 * t; if (V < endVol(HCREST)) return { main: HCREST, end: levelOf(endVol, V) }; const h = levelOf(allVol, mainVol(HCREST) + V); return { main: h, end: h }; };
export const timeToEnd = h => (h <= HCREST ? endVol(h) - endVol(HEND) : allVol(h) - mainVol(HCREST) - endVol(HEND)) / QL0;

export const EXPLAIN = {
  H11: ['Rounding: 4 × 0.92 = 3.68 m, printed 3.7 m.', 'การปัด: 4 × 0.92 = 3.68 m หนังสือพิมพ์ 3.7 m'],
  H12: ['Carries H11: the book multiplies by its rounded 3.7 m (0.332 × 3.7 = 1.228 m³, H12b); with 3.68 m the volume is 1.223 m³.', 'ผลจาก H11: หนังสือคูณด้วย 3.7 m ที่ปัดแล้ว (0.332 × 3.7 = 1.228 m³, H12b) ถ้าใช้ 3.68 m ได้ 1.223 m³'],
  H13: ['Carries H11–H12: 1.223/0.002888 = 424 s; the book’s own 1.23/0.00289 gives 426 s (H13b). Both are about 7 minutes, below the 10 minutes required.', 'ผลจาก H11–H12: 1.223/0.002888 = 424 s ถ้าใช้ 1.23/0.00289 ของหนังสือได้ 426 s (H13b) ทั้งสองค่าประมาณ 7 นาที ต่ำกว่า 10 นาทีที่ต้องการ'],
};

export function testPoints() {
  const b = book(), d0 = b.d0, d1 = b.d1, d2 = b.d2;
  const P = [
    ['H1', 'Ex 16.3 settling velocity ut (Eq 16.6)', 'Ex 16.3 ความเร็วตกตะกอน ut (สมการ 16.6)', d0.u_t, 0.44, 'm/s', 0.005],
    ['H2', 'Ex 16.3 allowable velocity us = 0.15 ut', 'Ex 16.3 ความเร็วที่ยอมให้ us = 0.15 ut', d0.us, 0.066, 'm/s', 0.005],
    ['H3', 'Ex 16.3 vapour volumetric flow', 'Ex 16.3 อัตราไหลเชิงปริมาตรของไอ', d0.Vv, 0.147, 'm³/s', 0.005],
    ['H4', 'Ex 16.3 vapour-area coefficient (×Dv²)', 'Ex 16.3 สัมประสิทธิ์พื้นที่ไอ (×Dv²)', d0.cA, 0.393, '–', 0.005],
    ['H5', 'Ex 16.3 vapour-velocity coefficient (×Dv⁻²)', 'Ex 16.3 สัมประสิทธิ์ความเร็วไอ (×Dv⁻²)', d0.cU, 0.374, '–', 0.005],
    ['H6', 'Ex 16.3 required residence coefficient (×Dv)', 'Ex 16.3 สัมประสิทธิ์เวลาที่ต้องการ (×Dv)', d0.cReq, 7.58, 's/m', 0.005],
    ['H7', 'Ex 16.3 actual residence coefficient (×Dv³)', 'Ex 16.3 สัมประสิทธิ์เวลาจริง (×Dv³)', d0.cAct, 10.70, 's/m³', 0.005],
    ['H8', 'Ex 16.3 minimum diameter Dv', 'Ex 16.3 เส้นผ่านศูนย์กลางต่ำสุด Dv', d0.Dmin, 0.84, 'm', 0.005],
    ['H9', 'Ex 16.3 liquid volumetric flow', 'Ex 16.3 อัตราไหลเชิงปริมาตรของเหลว', d0.QL, 0.00289, 'm³/s', 0.005],
    ['H10', 'Ex 16.3 liquid area at Dv 0.92 m', 'Ex 16.3 พื้นที่ของเหลวที่ Dv 0.92 m', d1.AL, 0.332, 'm²', 0.005],
    ['H11', 'Ex 16.3 length Lv = 4 × 0.92', 'Ex 16.3 ความยาว Lv = 4 × 0.92', d1.Lv, 3.7, 'm', 0.005],
    ['H12', 'Ex 16.3 hold-up volume at 0.92 m', 'Ex 16.3 ปริมาตรกักที่ 0.92 m', d1.Vhold, 1.23, 'm³', 0.005],
    ['H13', 'Ex 16.3 hold-up time at 0.92 m', 'Ex 16.3 เวลากักที่ 0.92 m', d1.t, 426, 's', 0.005],
    ['H14', 'Ex 16.3 diameter factor (10/7)^0.5', 'Ex 16.3 ตัวคูณเส้นผ่านศูนย์กลาง (10/7)^0.5', b.fac, 1.2, '–', 0.005],
    ['H15', 'Ex 16.3 new diameter 0.92 × 1.2', 'Ex 16.3 เส้นผ่านศูนย์กลางใหม่ 0.92 × 1.2', b.Dn, 1.1, 'm', 0.005],
    ['H16', 'Ex 16.3 liquid volume at Dv 1.1 m', 'Ex 16.3 ปริมาตรของเหลวที่ Dv 1.1 m', d2.Vhold, 2.09, 'm³', 0.005],
    ['H17', 'Ex 16.3 hold-up time at 1.1 m', 'Ex 16.3 เวลากักที่ 1.1 m', d2.t, 723, 's', 0.005],
  ];
  P.push(
    ['H12b', 'Ex 16.3 hold-up volume from the book’s 0.332 × 3.7', 'Ex 16.3 ปริมาตรกักจาก 0.332 × 3.7 ของหนังสือ', b.b_Vh1, 1.23, 'm³', 0.005],
    ['H13b', 'Ex 16.3 time from the book’s 1.23/0.00289', 'Ex 16.3 เวลาจาก 1.23/0.00289 ของหนังสือ', b.b_t1, 426, 's', 0.005],
    ['H17b', 'Ex 16.3 time from the book’s 2.09/0.00289', 'Ex 16.3 เวลาจาก 2.09/0.00289 ของหนังสือ', b.b_t2, 723, 's', 0.005],
  );
  return P.map(([id, what, whatTh, value, bookV, unit, tol]) => ({ id, what, whatTh, value, book: bookV, unit, tol, dev: (value - bookV) / bookV, pass: Math.abs((value - bookV) / bookV) <= tol }));
}
