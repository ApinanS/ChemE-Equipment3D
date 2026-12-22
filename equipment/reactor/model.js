// Jacketed agitated reactor — Towler & Sinnott (2022) Ex 19.15 (jacket side) and Ex 19.16 (vessel side), pp. 938–939.
// Method §19.18: jacket channel as a conduit (Eq 19.11; Eq 19.18 with jf from Fig 19.24); vessel side Eq 19.70(c).
// Added by the author, not part of the example: energy balance for the coolant, fouling on both sides, agitator power P = Np·ρ·N³·D⁵ (Paul et al. 2004, Eq 6-5; Fig 6-14, curve 1).
import CH from '../hx_charts.json' with { type: 'json' };          // Fig 19.24 tube-side jf, digitized for the heat exchanger item (the same figure the example uses)
import NP from '../reactor_charts.json' with { type: 'json' };     // Fig 6-14 curve 1, disc turbine

const lg = Math.log10;
export function iLog([X, Y], x) { if (x <= X[0]) return Y[0]; if (x >= X[X.length - 1]) return Y[Y.length - 1];
  let i = 1; while (X[i] < x) i++; const t = (lg(x) - lg(X[i - 1])) / (lg(X[i]) - lg(X[i - 1])); return 10 ** (lg(Y[i - 1]) + t * (lg(Y[i]) - lg(Y[i - 1]))); }

export const EX = {
  Dv: 1.5, Hj: 1.0, gap: 0.075, pitch: 0.200,          // m, p. 938: vessel diameter, jacket height, jacket spacing, spiral pitch
  mc: 32500, tIn: 10, tOut: 20,                        // kg/h chilled water, °C, p. 938 (statement)
  rhoW: 999, muW: 1.136e-3, PrW: 7.99, kW: 595e-3,     // water at 15 °C, p. 938
  Da: 0.6, rpm: 120, tw: 0.010, kWall: 16,             // agitator m, rpm, wall m, W/m°C, p. 939
  rho: 850, mu: 80e-3, k: 400e-3, cp: 2.65e3,          // reactor contents, p. 939
};
export const CPW = EX.PrW * EX.kW / EX.muW;            // J/kg°C, from the book's own Pr, k and viscosity
export const AREA = Math.PI * EX.Dv * EX.Hj;           // m², jacketed cylinder wall (a flat-wall area, as the example treats U)
export const powerNumber = Re => iLog(NP.disc_np, Re);

function jacket(g) {
  const nSp = g.Hj / g.pitch, L = nSp * Math.PI * g.Dv, A = g.gap * g.pitch, de = 4 * A / (2 * (g.gap + g.pitch));
  const u = g.mc / 3600 / g.rhoW / A, Rej = g.rhoW * u * de / g.muW;
  const hj = 0.023 * Rej ** 0.8 * g.PrW ** 0.33 * g.kW / de;            // Eq 19.11, viscosity correction neglected (as the book)
  const jf = iLog(CH.tube_jf, Rej), dP = 8 * jf * (L / de) * g.rhoW * u * u / 2;   // Eq 19.18 with Fig 19.24
  return { nSp, L, A, de, u, Rej, hj, jf, dP };
}
function inside(g) {
  const N = g.rpm / 60, Rev = g.rho * N * g.Da ** 2 / g.mu, Prv = g.cp * g.mu / g.k;
  return { N, Rev, Prv, hv: 0.74 * Rev ** 0.67 * Prv ** 0.33 * g.k / g.Da };      // Eq 19.70(c), flat-blade disc turbine, baffled, Re > 400
}
export function book(g = EX) {
  const j = jacket(g), v = inside(g), U = 1 / (1 / j.hj + g.tw / g.kWall + 1 / v.hv);
  return { ...j, ...v, U, uStated32000: 32000 / 3600 / g.rhoW / j.A };            // last: what the printed expression gives
}
export function bookChain() {                                                     // the book's printed intermediates
  return { hjB: 0.023 * 57705 ** 0.8 * 7.99 ** 0.33 * 595e-3 / 109e-3, dPB: 8 * 3.2e-3 * (23.6 / 109e-3) * 999 * 0.602 ** 2 / 2, UB: 1 / (1 / 1606 + 10e-3 / 16 + 1 / 1564) };
}
// The author's check of the stated coolant duty: contents temperature needed for 10 → 20 °C (log-mean difference, contents at one temperature)
export function dutyCheck(U = book().U) {
  const m = EX.mc / 3600, Q = m * CPW * (EX.tOut - EX.tIn), dTm = Q / (U * AREA), r = Math.exp((EX.tOut - EX.tIn) / dTm);
  return { Q, dTm, T: (r * EX.tOut - EX.tIn) / (r - 1) };
}
// Live panel. p: mc kg/h, rpm, mu Pa·s, kWall, Rj and Rv (fouling, m²°C/W), pitch m, gap m, T °C (contents)
export function live(p) {
  const g = { ...EX, ...p }, j = jacket(g), v = inside(g);
  const res = { jacket: 1 / j.hj, foulJ: g.Rj || 0, wall: g.tw / g.kWall, foulV: g.Rv || 0, vessel: 1 / v.hv };
  const sum = Object.values(res).reduce((a, b) => a + b, 0), U = 1 / sum, Uclean = 1 / (res.jacket + res.wall + res.vessel);
  const m = g.mc / 3600, NTU = U * AREA / (m * CPW), tOut = g.T - (g.T - g.tIn) * Math.exp(-NTU), Q = m * CPW * (tOut - g.tIn);   // contents at one temperature, coolant in plug flow
  const npOk = v.Rev >= 1000, Np = npOk ? powerNumber(v.Rev) : NaN, P = Np * g.rho * v.N ** 3 * g.Da ** 5;
  const share = Object.fromEntries(Object.entries(res).map(([k, x]) => [k, x / sum])), top = Object.entries(res).sort((a, b) => b[1] - a[1])[0][0];
  return { ...j, ...v, res, share, top, U, Uclean, NTU, tOut, Q, Np, P, Pmotor: P / 0.85, net: Q - P, tip: Math.PI * v.N * g.Da,
    ok: { turb: j.Rej >= 1e4, re: v.Rev > 400, np: npOk, tMean: Math.abs((g.tIn + tOut) / 2 - 15) <= 10 } };
}
export const DEF = { mc: EX.mc, rpm: EX.rpm, mu: EX.mu, kWall: EX.kWall, Rj: 0, Rv: 0, pitch: EX.pitch, gap: EX.gap, T: 60 };

export const EXPLAIN = {
  R5b: ['The printed velocity expression shows 32,000 kg/h, but the printed result 0.602 m/s needs the 32,500 kg/h of the statement. The expression has a misprint; the result does not.', 'นิพจน์ความเร็วที่พิมพ์ใช้ 32,000 kg/h แต่ผล 0.602 m/s ต้องใช้ 32,500 kg/h ตามโจทย์ จึงเป็นการพิมพ์ผิดในนิพจน์ ไม่ใช่ในผลลัพธ์'],
  R8: ['Chart reading. The digitized Fig 19.24 gives 0.00312 at Re 57,796; the book reads 0.0032.', 'ความต่างจากการอ่านกราฟ กราฟ 19.24 ที่ digitize ไว้ให้ 0.00312 ที่ Re 57,796 หนังสืออ่านได้ 0.0032'],
  R9: ['Follows from R8. With the book’s jf of 0.0032 the same equation gives 1003 N/m² (R9b).', 'เป็นผลจาก R8 ถ้าใช้ jf 0.0032 ของหนังสือ สมการเดียวกันให้ 1003 N/m² (R9b)'],
  R10: ['Passes. The book prints the speed as 1200/60 although the agitator runs at 120 rpm; its Reynolds number uses 2 rev/s, which is 120/60. The “1200” is a misprint.', 'ผ่าน หนังสือพิมพ์ความเร็วเป็น 1200/60 ทั้งที่ใบพัดหมุน 120 rpm แต่ Reynolds number ใช้ 2 รอบ/วินาที ซึ่งคือ 120/60 ตัวเลข “1200” จึงพิมพ์ผิด'],
};
export function testPoints() {
  const d = book(), c = bookChain(), t = 0.005, r = 0.02;
  const P = [
    ['R1', 'Ex 19.15 Number of spirals', 'Ex 19.15 จำนวนรอบเกลียว', d.nSp, 5, '–', t],
    ['R2', 'Ex 19.15 Channel length', 'Ex 19.15 ความยาวช่อง', d.L, 23.6, 'm', t],
    ['R3', 'Ex 19.15 Channel area', 'Ex 19.15 พื้นที่หน้าตัดช่อง', d.A, 0.015, 'm²', t],
    ['R4', 'Ex 19.15 Hydraulic mean diameter', 'Ex 19.15 hydraulic mean diameter', d.de * 1000, 109, 'mm', t],
    ['R5', 'Ex 19.15 Velocity in the channel', 'Ex 19.15 ความเร็วในช่อง', d.u, 0.602, 'm/s', t],
    ['R6', 'Ex 19.15 Reynolds number', 'Ex 19.15 Reynolds number', d.Rej, 57705, '–', t],
    ['R7', 'Ex 19.15 Jacket coefficient hj', 'Ex 19.15 hj ด้านแจ็กเก็ต', d.hj, 1606, 'W/m²°C', t],
    ['R8', 'Ex 19.15 Friction factor jf (Fig 19.24)', 'Ex 19.15 jf (กราฟ 19.24)', d.jf, 3.2e-3, '–', r],
    ['R9', 'Ex 19.15 Jacket pressure drop', 'Ex 19.15 ความดันตกในแจ็กเก็ต', d.dP, 1003, 'N/m²', r],
    ['R10', 'Ex 19.16 Agitator Reynolds number', 'Ex 19.16 Reynolds number ของใบพัด', d.Rev, 7650, '–', t],
    ['R11', 'Ex 19.16 Prandtl number', 'Ex 19.16 Prandtl number', d.Prv, 530, '–', t],
    ['R12', 'Ex 19.16 Vessel-side coefficient hv', 'Ex 19.16 hv ด้านถัง', d.hv, 1564, 'W/m²°C', t],
    ['R13', 'Ex 19.16 Overall coefficient U (clean)', 'Ex 19.16 U รวม (ผิวสะอาด)', d.U, 530, 'W/m²°C', t],
    ['R5b', 'Ex 19.15 Velocity from the printed expression (32,000 kg/h)', 'Ex 19.15 ความเร็วจากนิพจน์ที่พิมพ์ (32,000 kg/h)', d.uStated32000, 0.602, 'm/s', t],
    ['R7b', 'Ex 19.15 hj from the printed Re 57,705 and de 109 mm', 'Ex 19.15 hj จาก Re 57,705 และ de 109 mm ที่พิมพ์', c.hjB, 1606, 'W/m²°C', t],
    ['R9b', 'Ex 19.15 ΔP from the printed jf, L, de and u', 'Ex 19.15 ΔP จาก jf, L, de, u ที่พิมพ์', c.dPB, 1003, 'N/m²', t],
    ['R13b', 'Ex 19.16 U from the printed hj 1606 and hv 1564', 'Ex 19.16 U จาก hj 1606 และ hv 1564 ที่พิมพ์', c.UB, 530, 'W/m²°C', t],
  ];
  return P.map(([id, what, whatTh, value, bk, unit, tol]) => { const dev = (value - bk) / bk; return { id, what, whatTh, value, book: bk, unit, tol, dev, pass: Math.abs(dev) <= tol }; });
}
