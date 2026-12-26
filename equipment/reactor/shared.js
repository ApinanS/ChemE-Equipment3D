// Constants, live state and text helpers shared by the files of the jacketed reactor.
import * as M from './model.js';

export const T = (th, en) => ({ th, en });
const thr = s => s.replace(/ & /g, ' และ ').replace(/ and /g, ' และ ');
export const same = s => T(thr(s), s), S2 = (...a) => same(a.join('; ')), by = (s, th, en) => T(`${thr(s)} (${th})`, `${s} (${en})`);
export const TW = 'Towler & Sinnott (2022), ', PM = 'Paul et al. (2004), ', EU = 'EEUA (1963), ', KI = 'Kister (1990), ', BN = 'BP (2002), ', BG = 'Bloch & Geitner (1990), ', LO = '29 CFR 1910.147', CS = '29 CFR 1910.146', NF = 'NFPA 77 (2000), ', AB = 'ABB Consulting, Cracking of a mixing vessel, ';
export const TS = p => same(TW + p), PA = p => same(PM + p), VIS = T('เชิงภาพทั้งหมด', 'All visual');
export const f1 = (v, d = 1) => v.toFixed(d), n0 = v => v.toLocaleString('en-US', { maximumFractionDigits: 0 });
export const E = M.EX, DEF = M.DEF, LIVE0 = M.live(DEF), BOOK = M.book(), DUTY = M.dutyCheck();
export const SP = 0.17, DROP = -0.012;                            // travel of the figure-8 blinds; drop of the shaft onto its seat
export const LIVE = { rot: [], ang: 0, rpm: E.rpm, liquid: null, foulJ: null, foulV: null, crack: null, potLevel: null, cap: null, fault: null, perf: null, step: -1 };
