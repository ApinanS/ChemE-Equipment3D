// Shared by the condenser spec files: text helpers, source prefixes, materials and the live state of the 3D scene.
import * as M from './model.js';
import { mat } from '../../engine/geo.js';

export const T = (th, en) => ({ th, en });
export const same = s => T(s, s);
export const TW = 'Towler & Sinnott (2022), ', TE = 'TEMA (2019), ', KI = 'Kister (1990), ', EP = 'EPRI (2002), ', BH = 'BP Hazardous Substances (2005), ', BN = 'BP Hazards of Nitrogen (2002), ', OS = '29 CFR 1910.147';
export const thr = s => s.replace(/ & /g, ' และ ').replace(/ and /g, ' และ '), S2 = (...a) => T(thr(a.join('; ')), a.join('; '));
export const TS_ = p => same(TW + p), VIS = T('เชิงภาพทั้งหมด', 'All visual'), OWN = T('คำอธิบายทั่วไปของผู้จัดทำ', 'General description by the author');
export const E = M.EX, DEF = M.DEF, BOOK = M.book(), LIVE0 = M.live(DEF);
export const f1 = (v, d = 1) => v.toFixed(d), num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const mm = v => num(v * 1000);

let MAT;
export function mats(T3) {
  if (MAT) return MAT;
  const m = (c, a, b, x) => mat(T3, c, a, b, x), clear = o => ({ transparent: true, opacity: o, depthWrite: false });
  MAT = {
    shell: m(0x5f7f95, 0.35, 0.5), shellIn: m(0x5f7f95, 0.35, 0.5), scover: m(0x4f6f86, 0.35, 0.5), noz: m(0x587488, 0.35, 0.5), tube: m(0xffffff, 0.55, 0.4), tube1: m(0xc9a24a, 0.55, 0.4), sheet: m(0x8a6d4f, 0.5, 0.45), fsheet: m(0x9a7a52, 0.5, 0.45), baffle: m(0x6f8f7a, 0.4, 0.5), tie: m(0x9aa4ad, 0.7, 0.3), imp: m(0xd6a53c, 0.4, 0.5),
    chan: m(0x8c4a3a, 0.35, 0.5), cover: m(0xa1573f, 0.35, 0.5), fcover: m(0xb0683c, 0.35, 0.5), part: m(0xe07b39, 0.3, 0.5), bolt: m(0x4b5563, 0.7, 0.35), gasket: m(0x15803d, 0.2, 0.7), saddle: m(0x64727f, 0.35, 0.6), pier: m(0xa8a29e, 0, 0.95),
    bore: m(0x1f2937, 0.1, 0.9), gauge: m(0x475569, 0.4, 0.5), liquid: m(0x16a34a, 0.05, 0.12, { ...clear(0.40), side: T3.DoubleSide }),
    vap: m(0xd9a520, 0.3, 0.5), condL: m(0x2f8f4e, 0.3, 0.5), vent: m(0x6b7280, 0.3, 0.5), relief: m(0xb91c1c, 0.3, 0.5), relL: m(0x7f1d1d, 0.3, 0.5), water: m(0x1d6fa5, 0.3, 0.5), waterO: m(0x2f86b8, 0.3, 0.5), valve: m(0x2f5d50, 0.4, 0.5), wheel: m(0xb91c1c, 0.3, 0.5), blind: m(0xe0a100, 0.5, 0.45), steel: m(0x7b8794, 0.45, 0.55),
    ring: m(0xc98a1b, 0.35, 0.55), pack: m(0x111827, 0.2, 0.8), red: m(0xdc2626, 0.1, 0.6), dirt: m(0x5b3a1e, 0, 1), gas: m(0x94a3b8, 0, 0.6, { ...clear(0.55), side: T3.DoubleSide }), plug: m(0x7c3aed, 0.4, 0.4), hoseN: m(0x15803d, 0.05, 0.7), hoseW: m(0x2563eb, 0.05, 0.7), hoseD: m(0x374151, 0.05, 0.8),
  };
  ['liquid', 'red', 'dirt', 'gas', 'hoseN', 'hoseW', 'hoseD', 'bore', 'pack', 'shellIn'].forEach(k => { MAT[k].userData.noHatch = true; });
  return MAT;
}
export const LIVE = { step: -1, fault: null, perf: null, t: 0, blinds: {}, caps: {}, hose: {}, bleed: {} };
export const hide = o => { o.visible = false; return o; };
export const BRASS = 0xc9a24a, FLOOD = 0x2563eb, IDLE = 0x94a3b8;
