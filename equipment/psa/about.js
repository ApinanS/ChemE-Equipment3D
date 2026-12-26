// PSA adsorption vessel — "What if" scenarios, real proportions and the "About" tab.
// Every statement of the About tab carries the page it was read on; the items marked own are the author's questions.
import * as M from './model.js';

const T = (th, en) => ({ th, en }), TW = 'Towler & Sinnott (2022), ', PE = 'Perry’s (2008), ', BP = 'BP (2002), ', KI = 'Kister (1990), ', ES = 'Economics Studio, ', OS = '29 CFR 1910.147', CS = '29 CFR 1910.146';
const thr = s => typeof s === 'string' ? s.replace(/ & /g, ' และ ').replace(/ and /g, ' และ ') : s;
const mk = p => (s, th, en) => T(thr(p + s) + (th ? ' ' + th : ''), p + s + (en ? '; ' + en : ''));
const tw = mk(TW), pe = mk(PE), bp = mk(BP), S2 = (...a) => T(thr(a.join('; ')), a.join('; ')), by = (s, th, en) => T(thr(s) + ' (' + th + ')', s + ' (' + en + ')');
const rd = v => Math.round(v * 1e9) / 1e9;
const n0 = v => rd(v).toLocaleString('en-US', { maximumFractionDigits: 0 }), n1 = v => rd(v).toFixed(1), n2 = v => rd(v).toFixed(2), n3 = v => rd(v).toFixed(3), pc = (v, d = 0) => rd(v * 100).toFixed(d);
const E = M.EX, X = 'Ex 16.1, ';
export const DEF = { F: E.F, y: E.y, rec: E.rec, P1: E.P1, P2: E.P2, ta: E.ta, fL: E.fL, rho: E.rho, beds: E.beds, ld: E.ld };
const W0 = M.live(DEF);

// ---------- what if ----------
// t: how long one bed adsorbs, b: how many beds, y: methane in the feed, p: feed pressure
export const CASES = {
  t150: { ta: 150 }, t300: {}, t600: { ta: 600 },
  b2: { beds: 2, fL: 0.65 }, b4: {}, b8: { beds: 8, fL: 0.95 },
  y25: { y: 0.25 }, y40: {}, y55: { y: 0.55 },
  p15: { P1: 15 }, p25: {}, p40: { P1: 40 },
};
const RANK = { t150: 0, t300: 1, t600: 2, b2: 0, b4: 1, b8: 2, y25: 0, y40: 1, y55: 2, p15: 0, p25: 1, p40: 2 }, memo = {};
const VD = M.DRAWN.Vtt;

export function solve(id) {
  if (memo[id]) return memo[id];
  const p = { ...DEF, ...CASES[id] }, h = M.live(p), g = id[0], K = {
    Ma: { name: T('ตัวดูดซับ​ต่อถัง', 'Adsorbent per bed'), value: h.Ma, digits: 0, unit: 'kg' },
    V: { name: T('ปริมาตร​ของ​ตัวดูดซับ​ต่อถัง', 'Adsorbent volume per bed'), value: h.V, digits: 1, unit: 'm³' },
    tot: { name: T('ตัวดูดซับ​ทั้ง​โรงงาน', 'Adsorbent in the whole plant'), value: h.total, digits: 1, unit: 't' },
    cyc: { name: T('เวลา​ครบ​หนึ่ง​รอบ', 'Time for one full cycle'), value: h.cyc, digits: 0, unit: 's' },
    dm: { name: T('loading ที่​ใช้งาน​ได้​ต่อ​รอบ', 'Working loading per cycle'), value: h.dm, digits: 3, unit: 'mmol/g' },
    m1: { name: T('loading สูงสุด​ที่​ความดัน​ป้อน', 'Highest loading at the feed pressure'), value: h.m1, digits: 3, unit: 'mmol/g' },
    net: { name: T('มีเทน​ที่​ต้อง​จับ​ไว้', 'Methane the beds must hold'), value: h.net, digits: 0, unit: 'kmol/h' },
    fLk: { name: T('สัดส่วน bed ที่​อิ่ม​เมื่อ​สลับ', 'Fraction of the bed loaded at the switch'), value: p.fL * 100, digits: 0, unit: '%' },
    vd: { name: T('ปริมาตร​ถัง​ที่​ต้องใช้ (ถัง​ที่​วาด 64.9 m³)', 'Vessel volume needed (64.9 m³ drawn)'), value: h.Vtt, digits: 1, unit: 'm³' },
  }, kpis = ({
    t: ['Ma', 'V', 'cyc', 'vd', 'tot'], b: ['Ma', 'V', 'fLk', 'tot', 'cyc'],
    y: ['Ma', 'V', 'net', 'dm', 'vd'], p: ['Ma', 'V', 'm1', 'dm', 'vd'],
  })[g].map((k, i) => ({ ...K[k], main: i < 2 }));
  let badge;
  if (!h.can) badge = { cls: 'b-bad', text: T('loading ที่​ใช้งาน​ได้​เกือบ​เป็น​ศูนย์ รอบ​นี้​แยก​อะไร​ไม่ได้', 'The working loading is almost zero: this cycle separates nothing') };
  else if (!h.ok.fits) badge = { cls: 'b-bad', text: T(`ต้องใช้​ถัง ${n1(h.Vtt)} m³ มากกว่า​ถัง​ที่​วาด​ไว้ 64.9 m³ จึง​ต้อง​ขยาย​ถัง ลด​เวลา​ดูดซับ หรือ​เพิ่ม​จำนวน​ถัง​ให้​สัดส่วน​ที่​อิ่ม​สูงขึ้น ส่วน​ที่​สัดส่วน​อิ่ม​เท่าเดิม จำนวน​ถัง​ไม่​เปลี่ยน​ตัวดูดซับ​ต่อ​ถัง`, `Needs a ${n1(h.Vtt)} m³ vessel against the 64.9 m³ drawn, so the vessel grows, the adsorption step is shortened, or more beds raise the loaded fraction; at the same loaded fraction the number of beds does not change the adsorbent a bed`) };
  else if (!h.ok.time) badge = { cls: 'b-warn', text: T(`เวลา​ดูดซับ ${n0(p.ta)} s อยู่​นอก​ช่วง 5 ถึง 60 นาที​ที่​หนังสือ​ให้​สมมติ​สำหรับ PSA`, `An adsorption time of ${n0(p.ta)} s falls outside the 5 to 60 minutes the book assumes for PSA`) };
  else if (!h.ok.frac) badge = { cls: 'b-warn', text: T(`สอง​ถัง​ที่ ${pc(p.fL)} % หนังสือ​บอก​ว่า​ระบบ​สอง​ถัง​มัก​ต่ำกว่า 70 %`, `Two beds at ${pc(p.fL)} %: the book puts a two-bed system below 70 % unless the front is very sharp`) };
  else if (h.V > 0.9 * M.DRAWN.Vbed) badge = { cls: 'b-warn', text: T(`ตัวดูดซับ ${n1(h.V)} m³ เกือบ​เต็ม​ส่วน​ที่​วาด​ไว้ ${n1(M.DRAWN.Vbed)} m³`, `${n1(h.V)} m³ of adsorbent nearly fills the ${n1(M.DRAWN.Vbed)} m³ drawn`) };
  else badge = { cls: 'b-ok', text: T(`${n0(h.Ma)} kg ต่อ​ถัง ใช้ ${n1(h.V)} m³ ใน​ส่วน​ที่​วาด​ไว้ ${n1(M.DRAWN.Vbed)} m³`, `${n0(h.Ma)} kg a bed, ${n1(h.V)} m³ inside the ${n1(M.DRAWN.Vbed)} m³ drawn`) };
  return memo[id] = { p, h, kpis, badge, flow: 1, speed: 1, perf: { h } };
}

const cal = [' คำนวณด้วยโมเดลนี้', ' computed with this model'];
const wr = Object.fromEntries(Object.entries({
  t: TW + X + 'pp. 594–595, method pp. 592–594; ' + PE + 'p. 16-51;',
  b: TW + X + 'pp. 594–595; ' + TW + 'p. 593;',
  y: TW + X + 'pp. 594–595; ' + PE + 'p. 16-51;',
  p: TW + X + 'pp. 594–595; ' + PE + 'pp. 16-51, 16-52;',
}).map(([k, s]) => [k, T(thr(s) + cal[0], s + cal[1])]));

export function explain(id) {
  const q = solve(id), h = q.h, p = q.p;
  return { ref: wr[id[0]], text: ({
    t150: () => T(`ดูดซับเพียง 150 s ต่อถัง ตัวดูดซับต่อถังลดเหลือ ${n0(h.Ma)} kg เพราะมวลที่ต้องจับไว้แปรตามเวลาโดยตรง ถังเล็กลงมาก แต่รอบครบใน ${n0(h.cyc)} s วาล์วสลับจึงทำงานถี่ขึ้นสองเท่า และก๊าซที่เสียไปกับการลดและเพิ่มความดันต่อชั่วโมงก็มากขึ้นตาม`,
      `Adsorbing for only 150 s cuts the adsorbent to ${n0(h.Ma)} kg a bed, because the mass to be held follows the time directly. The vessel shrinks, but the full cycle closes in ${n0(h.cyc)} s, so the switching valves work twice as often and more gas is lost in depressurising and repressurising each hour.`),
    t300: () => T(`โจทย์ให้ดูดซับ 300 s ต่อถัง ได้ตัวดูดซับ ${n0(h.Ma)} kg ต่อถัง หรือ ${n1(h.V)} m³ ที่ความหนาแน่นรวม 795 kg/m³ สี่ถังหมุนเวียนกันจึงครบรอบใน ${n0(h.cyc)} s และตัวดูดซับทั้งโรงงานราว ${n1(h.total)} t`,
      `The example adsorbs for 300 s a bed, giving ${n0(h.Ma)} kg of adsorbent per bed, or ${n1(h.V)} m³ at a bulk density of 795 kg/m³. Four beds in rotation close the cycle in ${n0(h.cyc)} s, and the plant holds about ${n1(h.total)} t of adsorbent.`),
    t600: () => T(`ดูดซับนาน 600 s ต่อถัง ต้องใช้ตัวดูดซับ ${n0(h.Ma)} kg และปริมาตรถัง ${n1(h.Vtt)} m³ ซึ่งเกินถังที่วาดไว้ 64.9 m³ รอบที่ยาวขึ้นช่วยลดการสูญเสียก๊าซตอนสลับถัง แต่แลกด้วยถังและตัวดูดซับที่ใหญ่ขึ้นเป็นสองเท่า`,
      `Adsorbing for 600 s a bed calls for ${n0(h.Ma)} kg of adsorbent and a ${n1(h.Vtt)} m³ vessel, beyond the 64.9 m³ drawn. The longer cycle loses less gas at each switch, but the vessel and its adsorbent double.`),
    b2: () => T(`ระบบสองถังทำให้แนวความเข้มข้นต้องหยุดก่อนถึงปลาย bed หนังสือจึงให้สัดส่วนที่อิ่มต่ำกว่า 0.7 ที่นี่ใช้ ${pc(p.fL)} % ตัวดูดซับต่อถังจึงขึ้นเป็น ${n0(h.Ma)} kg และปริมาตรถัง ${n1(h.Vtt)} m³ เกินถังที่วาดไว้ ระบบสองถังจึงประหยัดวาล์วแต่เปลืองตัวดูดซับ`,
      `With two beds the front has to stop well short of the end, so the book puts the loaded fraction below 0.7; ${pc(p.fL)} % is used here. The adsorbent rises to ${n0(h.Ma)} kg a bed and the vessel to ${n1(h.Vtt)} m³, beyond the one drawn. Two beds save valves and waste adsorbent.`),
    b4: () => T(`โจทย์ใช้สี่ถังและสัดส่วนที่อิ่ม ${pc(p.fL)} % ซึ่งอยู่ในช่วงที่หนังสือบอกว่าระบบสี่ถังขึ้นไปทำได้ใกล้ 1.0 ตัวดูดซับต่อถัง ${n0(h.Ma)} kg และทั้งโรงงาน ${n1(h.total)} t`,
      `The example uses four beds and a loaded fraction of ${pc(p.fL)} %, inside the range the book gives for four beds or more, where the cycle can come close to 1.0. Each bed holds ${n0(h.Ma)} kg, and the plant ${n1(h.total)} t.`),
    b8: () => T(`แปดถังที่สัดส่วนอิ่ม ${pc(p.fL)} % ลดตัวดูดซับต่อถังเหลือ ${n0(h.Ma)} kg แต่ตัวดูดซับรวมทั้งโรงงานขึ้นเป็น ${n1(h.total)} t และต้องมีถัง ท่อ และวาล์วเพิ่มอีกเท่าตัว โรงงานจริงใช้ 4 ถึง 12 ถัง`,
      `Eight beds at a loaded fraction of ${pc(p.fL)} % cut each bed to ${n0(h.Ma)} kg, but the plant inventory rises to ${n1(h.total)} t and the vessels, piping and valves double. Industrial flowsheets use 4 to 12 vessels.`),
    y25: () => T(`สายป้อนเจือจางที่มีเทน 25 % ต้องจับมีเทนเพียง ${n0(h.net)} kmol/h แต่ความดันย่อยของมีเทนลดลงด้วย loading สูงสุดจึงเหลือ ${n3(h.m1)} mmol/g และ loading ที่ใช้งานได้ ${n3(h.dm)} mmol/g ตัวดูดซับต่อถังจึงเหลือ ${n0(h.Ma)} kg ไม่ได้ลดลงตามสัดส่วนมีเทนตรง ๆ`,
      `A dilute feed with 25 % methane leaves only ${n0(h.net)} kmol/h to be held, but the methane partial pressure falls too, so the highest loading drops to ${n3(h.m1)} mmol/g and the working loading to ${n3(h.dm)} mmol/g. The bed comes to ${n0(h.Ma)} kg, not down in proportion to the methane.`),
    y40: () => T(`สายป้อนของโจทย์มีมีเทน 40 % ความดันย่อย ${n1(h.p1)} atm ให้ loading ${n3(h.m1)} mmol/g จากตารางไอโซเทอร์ม และ off-gas ที่ 2 atm เหลือ ${n3(h.m2)} mmol/g ต่างกัน ${n3(h.dm)} mmol/g คือส่วนที่ใช้งานได้จริง`,
      `The example feeds 40 % methane. A partial pressure of ${n1(h.p1)} atm reads ${n3(h.m1)} mmol/g off the isotherm table, and the off-gas at 2 atm leaves ${n3(h.m2)} mmol/g behind; the difference of ${n3(h.dm)} mmol/g is all that works.`),
    y55: () => T(`สายป้อนเข้มข้นที่มีเทน 55 % ต้องจับ ${n0(h.net)} kmol/h loading สูงสุดขึ้นเป็น ${n3(h.m1)} mmol/g แต่ไม่พอชดเชยปริมาณที่เพิ่ม ตัวดูดซับต่อถังขึ้นเป็น ${n0(h.Ma)} kg และถังต้องใหญ่ถึง ${n1(h.Vtt)} m³ งานที่เข้มข้นมากจึงมักใช้วิธีอื่นร่วมด้วย`,
      `A strong feed with 55 % methane leaves ${n0(h.net)} kmol/h to be held. The highest loading rises to ${n3(h.m1)} mmol/g, not enough to pay for the extra load: the bed grows to ${n0(h.Ma)} kg and the vessel to ${n1(h.Vtt)} m³. Bulk duties this strong usually take another step as well.`),
    p15: () => T(`ความดันป้อน 15 atm ให้ความดันย่อยของมีเทน ${n1(h.p1)} atm และ loading ${n3(h.m1)} mmol/g ส่วนต่างที่ใช้งานได้เหลือเพียง ${n3(h.dm)} mmol/g ตัวดูดซับต่อถังจึงขึ้นเป็น ${n0(h.Ma)} kg การสวิงความดันแคบลงจึงต้องแลกด้วยถังที่ใหญ่ขึ้น`,
      `A feed at 15 atm puts the methane partial pressure at ${n1(h.p1)} atm and the highest loading at ${n3(h.m1)} mmol/g, leaving only ${n3(h.dm)} mmol/g to work with. The bed rises to ${n0(h.Ma)} kg: a narrower pressure swing is paid for in vessel size.`),
    p25: () => T(`โจทย์ป้อนที่ 25 atm และปล่อย off-gas ที่ 2 atm อัตราส่วนความดัน 12.5 เท่า ให้ loading ${n3(h.m1)} และ ${n3(h.m2)} mmol/g ส่วนต่าง ${n3(h.dm)} mmol/g`,
      `The example feeds at 25 atm and lets the off-gas down to 2 atm, a pressure ratio of 12.5. The loadings are ${n3(h.m1)} and ${n3(h.m2)} mmol/g, a working difference of ${n3(h.dm)} mmol/g.`),
    p40: () => T(`ความดันป้อน 40 atm ให้ความดันย่อย ${n1(h.p1)} atm ซึ่งอยู่ในส่วนที่ไอโซเทอร์มเริ่มแบน loading ขึ้นเป็น ${n3(h.m1)} mmol/g และตัวดูดซับเหลือ ${n0(h.Ma)} kg ต่อถัง การอัดก๊าซให้สูงขึ้นช่วยลดขนาดถัง แต่ค่าพลังงานของเครื่องอัดเพิ่มขึ้น`,
      `A feed at 40 atm puts the partial pressure at ${n1(h.p1)} atm, where the isotherm is already flattening. The loading reaches ${n3(h.m1)} mmol/g and the bed falls to ${n0(h.Ma)} kg. Compressing further shrinks the vessel but costs compressor power.`),
  })[id]() };
}

export function explainPair(a, b) {
  const g = a[0]; if (g !== b[0]) return null;
  const [i, j] = RANK[a] < RANK[b] ? [a, b] : [b, a], v = solve(i).h, w = solve(j).h, P = solve(i).p, Q = solve(j).p, k = i + j;
  if (g === 't') return { ref: wr.t, text: T(`เมื่อยืดเวลาดูดซับจาก ${n0(P.ta)} เป็น ${n0(Q.ta)} s ตัวดูดซับต่อถังเพิ่มจาก ${n0(v.Ma)} เป็น ${n0(w.Ma)} kg และรอบเต็มยาวจาก ${n0(v.cyc)} เป็น ${n0(w.cyc)} s ` + ({
    t150t300: `มวลที่ต้องจับไว้แปรตามเวลาโดยตรง ขนาดถังจึงเพิ่มเป็นสองเท่าพอดี ส่วน loading ที่ใช้งานได้ไม่เปลี่ยน เพราะขึ้นกับความดันเท่านั้น`,
    t300t600: `ปริมาตรถังที่ต้องใช้เพิ่มจาก ${n1(v.Vtt)} เป็น ${n1(w.Vtt)} m³ จึงเกินถังที่วาดไว้ 64.9 m³`,
    t150t600: `เวลาสี่เท่าให้ถังสี่เท่า การเลือกเวลาดูดซับจึงเป็นการแลกระหว่างขนาดถังกับความถี่ของการสลับวาล์วโดยตรง`,
  })[k], `Stretching the adsorption step from ${n0(P.ta)} to ${n0(Q.ta)} s takes the adsorbent from ${n0(v.Ma)} to ${n0(w.Ma)} kg a bed and the full cycle from ${n0(v.cyc)} to ${n0(w.cyc)} s. ` + ({
    t150t300: `The mass to be held follows the time directly, so the bed doubles exactly, while the working loading does not move, because it depends on pressure alone.`,
    t300t600: `The vessel volume needed goes from ${n1(v.Vtt)} to ${n1(w.Vtt)} m³, beyond the 64.9 m³ drawn.`,
    t150t600: `Four times the time is four times the vessel, so choosing the adsorption step is a direct trade between vessel size and how often the valves switch.`,
  })[k]) };
  if (g === 'b') return { ref: wr.b, text: T(`เมื่อเปลี่ยนจาก ${P.beds} เป็น ${Q.beds} ถัง สัดส่วนที่อิ่มเมื่อสลับเปลี่ยนจาก ${pc(P.fL)} เป็น ${pc(Q.fL)} % ตัวดูดซับต่อถังจึงเปลี่ยนจาก ${n0(v.Ma)} เป็น ${n0(w.Ma)} kg ` + ({
    b2b4: `ระบบสองถังต้องเผื่อแนวความเข้มข้นไว้มาก ปริมาตรถังที่ต้องใช้จึงลดจาก ${n1(v.Vtt)} เหลือ ${n1(w.Vtt)} m³ เมื่อใช้สี่ถัง`,
    b4b8: `ตัวดูดซับต่อถังลดลง แต่ของทั้งโรงงานเพิ่มจาก ${n1(v.total)} เป็น ${n1(w.total)} t เพราะจำนวนถังเพิ่มเร็วกว่าขนาดที่ลดลง`,
    b2b8: `ตัวดูดซับรวมเพิ่มจาก ${n1(v.total)} เป็น ${n1(w.total)} t จำนวนถังจึงไม่ได้เลือกเพื่อประหยัดตัวดูดซับ แต่เพื่อให้ลำดับการสลับและการแลกความดันลงตัว`,
  })[k], `Going from ${P.beds} to ${Q.beds} beds moves the fraction loaded at the switch from ${pc(P.fL)} to ${pc(Q.fL)} %, so each bed changes from ${n0(v.Ma)} to ${n0(w.Ma)} kg. ` + ({
    b2b4: `A two-bed system has to keep the front well clear of the end, so the vessel needed falls from ${n1(v.Vtt)} to ${n1(w.Vtt)} m³ with four beds.`,
    b4b8: `Each bed is smaller, but the plant inventory rises from ${n1(v.total)} to ${n1(w.total)} t, because the count grows faster than the size falls.`,
    b2b8: `The inventory goes from ${n1(v.total)} to ${n1(w.total)} t, so the number of beds is not chosen to save adsorbent but to make the switching and the pressure equalisations work out.`,
  })[k]) };
  if (g === 'y') return { ref: wr.y, text: T(`เมื่อมีเทนในสายป้อนเพิ่มจาก ${pc(P.y)} เป็น ${pc(Q.y)} % มีเทนที่ต้องจับไว้เพิ่มจาก ${n0(v.net)} เป็น ${n0(w.net)} kmol/h และ loading ที่ใช้งานได้จาก ${n3(v.dm)} เป็น ${n3(w.dm)} mmol/g ` + ({
    y25y40: `ตัวดูดซับต่อถังเพิ่มจาก ${n0(v.Ma)} เป็น ${n0(w.Ma)} kg น้อยกว่าที่สัดส่วนมีเทนเพิ่ม เพราะความดันย่อยที่สูงขึ้นช่วยเพิ่ม loading ไปด้วย`,
    y40y55: `ไอโซเทอร์มเริ่มแบนที่ความดันย่อยสูง loading จึงเพิ่มช้ากว่าปริมาณมีเทน ถังจึงต้องโตขึ้นเป็น ${n1(w.Vtt)} m³`,
    y25y55: `ปริมาณมีเทนเพิ่มกว่าสองเท่า แต่ตัวดูดซับเพิ่มเพียง ${n1(w.Ma / v.Ma)} เท่า เพราะรูปของไอโซเทอร์มช่วยไว้ส่วนหนึ่ง`,
  })[k], `Raising the methane in the feed from ${pc(P.y)} to ${pc(Q.y)} % takes the methane to be held from ${n0(v.net)} to ${n0(w.net)} kmol/h and the working loading from ${n3(v.dm)} to ${n3(w.dm)} mmol/g. ` + ({
    y25y40: `The bed grows from ${n0(v.Ma)} to ${n0(w.Ma)} kg, less than the methane does, because the higher partial pressure also lifts the loading.`,
    y40y55: `The isotherm flattens at high partial pressure, so the loading grows more slowly than the methane and the vessel has to reach ${n1(w.Vtt)} m³.`,
    y25y55: `The methane more than doubles while the adsorbent rises only ${n1(w.Ma / v.Ma)} times, the shape of the isotherm paying part of the bill.`,
  })[k]) };
  return { ref: wr.p, text: T(`เมื่อความดันป้อนเพิ่มจาก ${n0(P.P1)} เป็น ${n0(Q.P1)} atm โดย off-gas คงที่ที่ 2 atm loading สูงสุดเพิ่มจาก ${n3(v.m1)} เป็น ${n3(w.m1)} mmol/g และส่วนที่ใช้งานได้จาก ${n3(v.dm)} เป็น ${n3(w.dm)} mmol/g ` + ({
    p15p25: `ตัวดูดซับต่อถังลดจาก ${n0(v.Ma)} เหลือ ${n0(w.Ma)} kg ปริมาตรถังที่ต้องใช้จึงกลับมาอยู่ในถังที่วาดไว้`,
    p25p40: `ถังเล็กลงอีกเหลือ ${n1(w.V)} m³ แต่ไอโซเทอร์มเริ่มแบน ผลที่ได้ต่อ atm จึงน้อยลงเรื่อย ๆ`,
    p15p40: `ตัวดูดซับลดลงราว ${pc(1 - w.Ma / v.Ma)} % เมื่อความดันเพิ่มเกือบสามเท่า ส่วนที่เหลือเป็นค่าพลังงานของเครื่องอัดซึ่งโมเดลนี้ไม่ได้คิด`,
  })[k], `Raising the feed pressure from ${n0(P.P1)} to ${n0(Q.P1)} atm with the off-gas held at 2 atm lifts the highest loading from ${n3(v.m1)} to ${n3(w.m1)} mmol/g and the working part from ${n3(v.dm)} to ${n3(w.dm)} mmol/g. ` + ({
    p15p25: `The bed falls from ${n0(v.Ma)} to ${n0(w.Ma)} kg, which brings the volume back inside the vessel drawn.`,
    p25p40: `The bed shrinks again to ${n1(w.V)} m³, but the isotherm is flattening, so each further atm buys less.`,
    p15p40: `The adsorbent falls by about ${pc(1 - w.Ma / v.Ma)} % for nearly three times the pressure; the rest of the bill is compressor power, which this model does not count.`,
  })[k]) };
}

// ---------- charts ----------
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
export function chart(cv, api, ids, col) {
  const th = api.lang === 'th', LB = (a, b) => th ? a : b;
  const g = ids[0][0], rs = ids.map(solve), live = o => M.live({ ...DEF, ...o });
  const kg = LB('ตัวดูดซับต่อถัง, kg', 'Adsorbent per bed, kg');
  const marks = (fx, fy, dg, right, top) => rs.map((r, i) => ({ x: fx(r), y: fy(r.h), color: col[i], label: fy(r.h).toLocaleString('en-US', { minimumFractionDigits: dg, maximumFractionDigits: dg }), dx: fx(r) > right ? -46 : 6, dy: fy(r.h) > 0.86 * top ? -16 : 14 }));   // a label near the top of the plot goes under its dot
  if (g === 't') {
    const pts = span(60, 900, 60).map(v => [v, live({ ta: v })]);
    return api.drawChart(cv, { x: [60, 900], y: [0, 120000], y2: [0, 150], y2Label: LB('ปริมาตรถังที่ต้องใช้, m³ (เส้นประส้ม)', 'Vessel volume needed, m³ (orange, dashed)'), xLabel: LB('เวลาดูดซับต่อถัง, s', 'Adsorption time per bed, s'), yLabel: kg,
      bands: [{ x0: 300, x1: 900, color: 'rgba(5,150,105,.08)', label: LB('ช่วงที่หนังสือให้สมมติ', 'range the book assumes') }],
      series: [{ pts: pts.map(([v, h]) => [v, h.Ma]), color: '#0d9488', label: '' }, { pts: pts.map(([v, h]) => [v, h.Vtt]), color: '#c2410c', label: '', dash: [5, 4], axis: 2 }],
      points: marks(r => r.p.ta, h => h.Ma, 0, 650, 120000) });
  }
  if (g === 'b') {
    const pts = [2, 3, 4, 5, 6, 8, 10, 12].map(v => [v, live({ beds: v, fL: v < 4 ? 0.65 : v < 6 ? 0.85 : 0.95 })]);
    return api.drawChart(cv, { x: [2, 12], y: [0, 60000], y2: [0, 450], y2Label: LB('ตัวดูดซับทั้งชุด, t (เส้นประส้ม)', 'Adsorbent in the whole set, t (orange, dashed)'), xLabel: LB('จำนวนถัง', 'Number of beds'), yLabel: kg,
      series: [{ pts: pts.map(([v, h]) => [v, h.Ma]), color: '#0d9488', label: '' }, { pts: pts.map(([v, h]) => [v, h.total]), color: '#c2410c', label: '', dash: [5, 4], axis: 2 }],
      points: marks(r => r.p.beds, h => h.Ma, 0, 9, 60000) });
  }
  if (g === 'y') {
    const pts = span(0.05, 0.70, 65).map(v => [v, live({ y: v })]);
    return api.drawChart(cv, { x: [5, 70], y: [0, 80000], y2: [0, 2], y2Label: LB('loading ที่ใช้งานได้, mmol/g (เส้นประส้ม)', 'Working loading, mmol/g (orange, dashed)'), xLabel: LB('มีเทนในสายป้อน, mol%', 'Methane in the feed, mol%'), yLabel: kg,
      series: [{ pts: pts.map(([v, h]) => [100 * v, h.Ma]), color: '#0d9488', label: '' }, { pts: pts.map(([v, h]) => [100 * v, h.dm]), color: '#c2410c', label: '', dash: [5, 4], axis: 2 }],
      points: marks(r => 100 * r.p.y, h => h.Ma, 0, 50, 80000) });
  }
  const pts = span(8, 45, 37).map(v => [v, live({ P1: v })]);
  return api.drawChart(cv, { x: [8, 45], y: [0, 120000], y2: [0, 2], y2Label: LB('loading ที่ใช้งานได้, mmol/g (เส้นประส้ม)', 'Working loading, mmol/g (orange, dashed)'), xLabel: LB('ความดันสายป้อน, atm', 'Feed pressure, atm'), yLabel: kg,
    series: [{ pts: pts.map(([v, h]) => [v, h.Ma]), color: '#0d9488', label: '' }, { pts: pts.map(([v, h]) => [v, h.dm]), color: '#c2410c', label: '', dash: [5, 4], axis: 2 }],
    points: marks(r => r.p.P1, h => h.Ma, 0, 33, 120000) });
}

const COM = [' ทุกกรณีคิดบนสายป้อน 1,000 kmol/h ที่เป็นมีเทน 40 % ในไฮโดรเจน และเก็บไฮโดรเจนคืน 90 % ที่ความบริสุทธิ์ 99.99 % ตามโจทย์ ภาพสามมิติคงถังของโจทย์ไว้เสมอ คือ 2.74 m × 11.0 m สี่ถัง ตัวเลขในแท็บนี้จึงบอกว่าถังที่วาดไว้ยังพอหรือไม่',
  ' Every case keeps the example: 1,000 kmol/h of 40 % methane in hydrogen, 90 % hydrogen recovery at 99.99 % purity. The 3D picture always keeps the vessels of the example, 2.74 m by 11.0 m, four of them, so the figures here say whether the vessel drawn is still large enough.'];

export const whatIf = {
  focus: ['adsorbent', 'shell', 'ballsTop', 'ballsBot', 'grid', 'valves'],
  groups: [
    { title: T('เวลาดูดซับต่อถัง', 'How long one bed adsorbs'), cases: [{ id: 't300', name: T('300 s (โจทย์)', '300 s (example)') }, { id: 't150', name: T('150 s', '150 s') }, { id: 't600', name: T('600 s', '600 s') }] },
    { title: T('จำนวนถัง', 'How many beds'), cases: [{ id: 'b4', name: T('4 ถัง (โจทย์)', 'Four beds (example)') }, { id: 'b2', name: T('2 ถัง', 'Two beds') }, { id: 'b8', name: T('8 ถัง', 'Eight beds') }] },
    { title: T('มีเทนในสายป้อน', 'Methane in the feed'), cases: [{ id: 'y40', name: T('40 % (โจทย์)', '40 % (example)') }, { id: 'y25', name: T('25 %', '25 %') }, { id: 'y55', name: T('55 %', '55 %') }] },
    { title: T('ความดันสายป้อน', 'Feed pressure'), cases: [{ id: 'p25', name: T('25 atm (โจทย์)', '25 atm (example)') }, { id: 'p15', name: T('15 atm', '15 atm') }, { id: 'p40', name: T('40 atm', '40 atm') }] },
  ],
  solve, explain, explainPair, chart,
  note: id => T(({ t: 'ความยาวของรอบในภาพสามมิติยังเดินตามโจทย์ ไม่ได้เปลี่ยนตามกรณีที่เลือก', b: 'ภาพแสดงสี่ถังเสมอ จำนวนถังที่เลือกมีผลกับตัวเลขเท่านั้น', y: 'สีของ bed ตามความเข้มข้นที่คำนวณไว้ของโจทย์', p: 'ความดันไม่ได้เปลี่ยนรูปของถังในภาพ' })[id[0]] + COM[0],
    ({ t: 'The cycle in the 3D picture still runs at the example’s timing and does not follow the case chosen.', b: 'The picture always shows four vessels; the number of beds changes the figures only.', y: 'The colour of the bed follows the concentrations calculated for the example.', p: 'Pressure does not change the shape of the vessel in the picture.' })[id[0]] + COM[1]),
};

// ---------- real proportions ----------
const TW_ = 0.03;                                                 // drawn wall thickness, visual
export const proportions = [
  { id: 'D', name: T('เส้นผ่านศูนย์กลางในของถัง', 'Inside diameter of the vessel'), unit: 'm', real: E.DT, tol: 0.005, measure: d => d('shell/bore').x - 2 * TW_, ref: tw(X + 'p. 595', 'หักความหนาผนังที่วาดไว้', 'the drawn wall thickness taken off') },
  { id: 'L', name: T('ความยาวระหว่างแนว tangent', 'Length between the tangent lines'), unit: 'm', real: E.LT, tol: 0.005, measure: d => d('shell/bore').y, ref: tw(X + 'p. 595') },
  { id: 'LD', name: T('ความยาวต่อเส้นผ่านศูนย์กลาง (โจทย์ตั้งไว้ 4:1)', 'Length to diameter (the example takes 4:1)'), real: E.LT / E.DT, tol: 0.01, measure: d => d('shell/bore').y / (d('shell/bore').x - 2 * TW_), ref: tw('p. 594; ' + X + 'p. 595') },
  { id: 'Lb', name: T('ความลึกของชั้นตัวดูดซับ', 'Depth of the adsorbent layer'), unit: 'm', real: 0.8 * E.LT, tol: 0.01, measure: d => d('adsorbent/bed').y, ref: tw('Fig. 16.5, p. 594', 'สัดส่วน 0.1 / 0.8 / 0.1 ของความยาว', 'the 0.1 / 0.8 / 0.1 split of the length') },
  { id: 'fb', name: T('สัดส่วนความยาวที่เป็นตัวดูดซับ', 'Share of the length filled with adsorbent'), real: 0.8, tol: 0.01, measure: d => d('adsorbent/bed').y / d('shell/bore').y, ref: tw('Fig. 16.5, p. 594') },
  { id: 'Vt', name: T('ปริมาตรถังระหว่างแนว tangent', 'Vessel volume between the tangent lines'), unit: 'm³', real: Math.PI / 4 * E.DT ** 2 * E.LT, tol: 0.01, measure: d => Math.PI / 4 * (d('shell/bore').x - 2 * TW_) ** 2 * d('shell/bore').y, ref: tw(X + 'p. 595', 'คำนวณจากขนาดที่วัดได้', 'computed from the measured sizes') },
  { id: 'Vb', name: T('ปริมาตรตัวดูดซับ ต้องไม่น้อยกว่า 49.3 m³ ที่โจทย์ต้องการ', 'Adsorbent volume, at least the 49.3 m³ the example needs'), unit: 'm³', min: E.MaBook / E.rho, measure: d => Math.PI / 4 * (d('shell/bore').x - 2 * TW_) ** 2 * d('adsorbent/bed').y, ref: tw(X + 'p. 595') },
];

// ---------- cost ----------
// EPA Air Pollution Control Cost Manual via the Economics Studio: fixed-bed carbon adsorber vessel, 304 stainless steel,
// C = 271 S^0.778 US$ (Fall 1999) with S the vessel surface area in ft²; brought to CEPCI 532.9 by the author.
const FT2 = 0.09290304, CEP = 532.9 / 390.6;
export const CW = S => 271 * (S / FT2) ** 0.778 * CEP;
const SD = Math.PI * E.DT * (E.LT + E.DT / 2);

export const about = {
  sections: {
    what: [
      { t: T('ถัง PSA คือถังความดันที่บรรจุตัวดูดซับไว้เป็นชั้น ก๊าซผสมไหลผ่านแล้วองค์ประกอบที่ถูกดูดซับแรงกว่าจะเกาะอยู่บนผิวของแข็ง ก๊าซที่ออกไปจึงสะอาดขึ้น เมื่อลดความดันลง สิ่งที่เกาะอยู่จะหลุดออกมา ถังเดิมจึงใช้ซ้ำได้',
        'A PSA vessel is a pressure vessel holding a layered bed of adsorbent. A gas mixture passes through it, the component held more strongly stays on the solid surface, and the gas that leaves is cleaner. Dropping the pressure releases what was held, so the same bed is used again.'), ref: S2(TW + 'pp. 590–591', PE + 'p. 16-51') },
      { t: T('การดูดซับน่าจะเป็นวิธีที่ใช้มากที่สุดในงานแยกก๊าซ เพราะให้ความบริสุทธิ์สูงมากหรือเก็บสิ่งเจือปนคืนได้เกือบหมด แต่จะแพงเมื่อต้องแยกก๊าซปริมาณมาก',
        'Adsorption is probably the most widely used method in gas separation, because it reaches very high purities or very high recovery of a contaminant, though it is expensive for bulk separation of large quantities.'), ref: tw('p. 590') },
      { t: T('ในกระบวนการ ถังชุดนี้อยู่ก่อนหน่วยที่ต้องการก๊าซสะอาด และรับสายป้อนที่มีความดันอยู่แล้ว เพราะรอบนี้ใช้ความดันเป็นแรงขับ งานที่พบบ่อยคือทำไฮโดรเจนให้บริสุทธิ์ แยกอากาศ ทำก๊าซธรรมชาติให้ได้คุณภาพท่อส่ง และทำลมแห้ง',
        'In the flowsheet this set of vessels sits ahead of whatever needs the clean gas, and takes a feed that already carries pressure, because the cycle spends that pressure. The usual duties are purifying hydrogen, separating air, bringing natural gas to pipeline quality and drying instrument air.'), ref: S2(TW + 'p. 593', PE + 'pp. 16-51, 16-52') },
      { t: T(`เครื่องที่วาดไว้มาจากโจทย์ที่แยกมีเทน 40 % ออกจากไฮโดรเจน 1,000 kmol/h เก็บไฮโดรเจนคืน 90 % ที่ความบริสุทธิ์ 99.99 % ใช้สี่ถัง ถังละ ${n0(E.MaBook)} kg ของ zeolite 5A`,
        `The unit drawn comes from an example that removes 40 % methane from 1,000 kmol/h of hydrogen, recovering 90 % of the hydrogen at 99.99 % purity in four beds of ${n0(E.MaBook)} kg of zeolite 5A each.`), ref: tw(X + 'pp. 594–595') },
      { t: T('ไฮโดรเจนความบริสุทธิ์สูงสำหรับการเติมไฮโดรเจน การแตกตัวด้วยไฮโดรเจน และการผลิตแอมโมเนียกับเมทานอล ผลิตด้วยรอบ PSA ที่ใช้ถ่านกัมมันต์ zeolite และ carbon molecular sieve ผสมกันในถังเดียว',
        'The high-purity hydrogen used in hydrogenation, hydrocracking and ammonia and methanol production is produced by PSA cycles with beds compounded of activated carbon, zeolites and carbon molecular sieves.'), ref: pe('p. 16-52') },
    ],
    principle: [
      { t: T('ปริมาณที่เกาะบนตัวดูดซับขึ้นกับความดันย่อยของสารนั้นที่อุณหภูมิคงที่ เส้นความสัมพันธ์นี้เรียกไอโซเทอร์ม ถ้าลดความดันย่อยลง จุดสมดุลจะเลื่อนลงมาตามเส้น ตัวดูดซับจึงคายสิ่งที่จับไว้ออกมา',
        'How much sits on the adsorbent follows the partial pressure of that component at constant temperature, a relation called an isotherm. Lower the partial pressure and the equilibrium moves down the curve, so the solid gives back what it held.'), ref: tw('p. 592, Eq. 16.1, Fig. 16.4') },
      { t: T('ด้านบนของ bed อิ่มก่อน แนวความเข้มข้นจึงค่อย ๆ เลื่อนลงไปตาม bed และเมื่อแนวนี้ถึงปลาย bed สิ่งที่ควรถูกจับไว้จะเริ่มหลุดออกไปกับก๊าซผลิตภัณฑ์ เรียกว่า breakthrough เราจึงต้องสลับถังก่อนถึงจุดนั้น',
        'The top of the bed saturates first, so a concentration front creeps down through it. When the front reaches the end, the component that should be held starts to leave with the product: breakthrough. The vessel is switched before that point.'), ref: tw('pp. 590–591, Fig. 16.1') },
      { t: T('รอบ PSA เดินที่อุณหภูมิเดียว ไม่ต้องให้ความร้อนหรือระบายความร้อน แต่ใช้ความร้อนที่คายออกตอนดูดซับเป็นความร้อนที่ต้องใช้ตอนคาย จึงสลับได้เร็วกว่ารอบที่ใช้อุณหภูมิ',
        'A PSA cycle runs at one temperature and needs no heating or cooling step: it uses the exothermic heat left from adsorption to supply the endothermic heat of desorption. That is why it can cycle faster than a temperature swing.'), ref: pe('p. 16-51') },
      { t: T('ความดันต่ำไม่ได้ย้อนการดูดซับได้หมดเหมือนการเพิ่มอุณหภูมิ นอกจากจะใช้อัตราส่วนความดันสูงมาก รอบ PSA จึงมี loading ค้างอยู่สูงและ loading ที่ใช้งานได้ต่ำ ต้องชดเชยด้วยรอบที่สั้นระดับวินาทีถึงนาที',
        'Low pressure does not reverse adsorption as completely as raising the temperature, unless very high pressure ratios are used, so PSA cycles are characterised by high residual loadings and low operating loadings, made up for by cycle times of seconds to minutes.'), ref: pe('p. 16-51') },
      { t: T('รอบจริงมีขั้นมากกว่าดูดซับ ลดความดัน และอัดกลับ คือลดความดันตามทิศเดิม ล้างด้วยผลิตภัณฑ์สวนทาง แล้วแลกความดันระหว่างถัง เพื่อเก็บก๊าซและพลังงานอัดไว้',
        'A real cycle has more than adsorption, blowdown and repressurisation: a cocurrent depressurisation, a countercurrent purge with product gas, and pressure equalisation between vessels, which conserve gas and compression energy.'), ref: pe('p. 16-51') },
    ],
    selection: [
      { t: T('เลือก PSA เมื่อสายป้อนเป็นก๊าซอยู่แล้ว เมื่อสิ่งที่ต้องแยกมีความเข้มข้นสูง และเมื่อมีความดันเหลือให้ใช้ ตารางเลือกกระบวนการของ Perry ตอบ ใช่ ให้ PSA ในข้อ 1, 2, 5 และ 6 ตอบ ไม่ ในข้อ 3 กับ 8 ตอบ ไม่น่าจะใช่ ในข้อ 4 และตอบ อาจจะ ในข้อ 7',
        'PSA is chosen when the feed is already a gas, when the component to be separated is at high concentration, and when there is pressure to spend. Perry’s selection matrix answers Yes for PSA on statements 1, 2, 5 and 6, No on 3 and 8, "not likely" on 4 and "maybe" on 7.'), ref: pe('Tables 16-17 and 16-18, p. 16-60') },
      { t: T('ถ้าต้องการสิ่งที่ถูกดูดซับคืนด้วยความบริสุทธิ์สูง ตารางเดียวกันตอบว่า อาจจะ สำหรับ PSA และระบุว่าต้องใช้อัตราส่วนความดันป้อนต่อความดันคายเกิน 10 ต่อ 1 ซึ่งมักต้องดูดสุญญากาศ',
        'If the adsorbed component itself must be recovered at high purity, the same table answers "maybe" for pressure swing, and notes that a feed to desorption pressure ratio above 10:1 is required, which probably means vacuum desorption.'), ref: pe('Table 16-18, p. 16-60') },
      { t: T('ถ้าสิ่งที่จับไว้คายด้วยความร้อนได้ดีกว่า ตารางให้เลือกรอบที่ใช้อุณหภูมิแทน เพราะความร้อนย้อนการดูดซับได้สมบูรณ์กว่าการลดความดัน',
        'If the adsorbate desorbs well with heat, the table sends the designer to a temperature swing instead, because heat reverses adsorption more completely than a pressure drop.'), ref: S2(PE + 'Table 16-18, p. 16-60', PE + 'p. 16-51') },
      { t: T('จำนวนถังเลือกจากลำดับการสลับที่ต้องการ โรงงาน PSA ทั่วไปใช้ 4 ถึง 12 ถัง เพื่อชดเชยผลของความร้อนที่คายและดูดกลับ และลดก๊าซที่เสียไปตอนลดความดันและอัดกลับ',
        'The number of vessels follows the switching sequence wanted: typical industrial PSA flowsheets use 4 to 12 adsorbent vessels, to compensate the heating and cooling of adsorption and to economise on gas lost in depressurisation and repressurisation.'), ref: tw('p. 593') },
      { t: T('ถ้าต้องการความบริสุทธิ์สูงมากถึง 99.9999 % ระบบเชิงพาณิชย์จะใช้ถึงหกถึงสิบถังพร้อมรอบที่ซับซ้อน',
        'Where purities as high as 99.9999 percent are wanted, commercial systems use six to ten adsorbers with complex cycles.'), ref: pe('p. 16-52') },
    ],
    pros: [
      { t: T('ให้ความบริสุทธิ์สูงมากในขั้นเดียว และเดินที่อุณหภูมิคงที่ ไม่ต้องให้ความร้อนหรือความเย็นเป็นขั้นหนึ่งของรอบ',
        'Reaches very high purity in one step and runs at a constant temperature, with no heating or cooling step in the cycle.'), ref: S2(TW + 'p. 590', PE + 'p. 16-51') },
      { t: T('สลับถังได้เร็วระดับวินาทีถึงนาที เพราะเม็ดตัวดูดซับตอบสนองต่อการเปลี่ยนความดันได้ทันที ถังจึงเล็กกว่ารอบที่ใช้อุณหภูมิที่ทำงานเดียวกัน',
        'Switches in seconds to minutes, because particles of adsorbent respond quickly to changes in pressure, so the vessels are smaller than a temperature swing doing the same duty.'), ref: pe('p. 16-51') },
      { t: T('ไม่มีชิ้นส่วนหมุนในถัง ของที่เคลื่อนไหวมีแต่วาล์วสลับ การบำรุงรักษาจึงอยู่ที่วาล์วและตัวควบคุมเป็นหลัก',
        'Nothing rotates inside the vessel; the only moving parts are the switching valves, so maintenance is mostly valves and controls.'), ref: by(TS_REF(), 'สรุปจากรูปและคำอธิบายอุปกรณ์โดยผู้จัดทำ', 'the author’s summary of the equipment described') },
      { t: T('ถังหลายใบที่มีวาล์วตัดแยกและสลับตามลำดับ ทำให้ถังที่ฟื้นฟูแล้วเข้ามารับงานต่อได้ทันที การผลิตจึงไม่หยุด',
        'Several beds with isolation valves, sequenced so that a freshly regenerated bed takes over at once, keep the production running without a stop.'), ref: tw('p. 592') },
    ],
    cons: [
      { t: T('loading ที่ใช้งานได้ต่ำ เพราะความดันต่ำไม่ได้ล้างตัวดูดซับจนหมด ตัวดูดซับที่ต้องใช้จึงมากกว่ารอบที่ใช้อุณหภูมิ ในเครื่องที่วาดไว้มีตัวดูดซับรวมกว่า 150 ตัน',
        'The operating loading is low, because low pressure does not clean the adsorbent completely, so more adsorbent is needed than in a temperature swing. The unit drawn holds over 150 tonnes in all.'), ref: S2(PE + 'p. 16-51', TW + X + 'p. 595') },
      { t: T('เสียก๊าซผลิตภัณฑ์ไปกับการล้างและการลดความดัน เมื่อใช้ผลิตภัณฑ์ล้าง จะได้ความบริสุทธิ์สูงมาก แต่หนังสือระบุว่าการเก็บคืนมักต่ำกว่า 95 %',
        'Product gas is lost in purging and depressurising. When the product gas is used as sweep gas, very high purity is obtained, but the recovery is typically less than 95 %.'), ref: tw('p. 593') },
      { t: T('ค่าเครื่องอัดเป็นส่วนสำคัญ เพราะการอัดก๊าซมีราคา หนังสือจึงจำกัดความดันลดคร่อม bed ไว้ที่ 5 ถึง 100 kPa สำหรับก๊าซที่อัดแล้ว',
        'Compression is a real cost: because the cost of compressing gases is significant, compressed gas adsorption pressure drops are kept to 5 to 100 kPa depending on the pressure level.'), ref: pe('p. 16-61') },
      { t: T('ไม่เหมาะกับสายป้อนที่เป็นของเหลว ไม่มีรอบ PSA แบบของเหลว เพราะการลดความดันไม่เปลี่ยนสมดุลของของเหลว',
        'It does not suit liquid feeds: there is no analog for a liquid-phase PSA process cycle, because dropping the pressure does not move the equilibrium of a liquid.'), ref: pe('p. 16-51') },
      { t: T('วาล์วสลับเปิดปิดทุกรอบตามเวลาที่ตั้งไว้ เครื่องนี้ครบรอบทุก 1,200 s ถังหนึ่งจึงวนรอบ 72 ครั้งต่อวัน และวาล์วของถังนั้นเปิดปิดทุกครั้งที่เปลี่ยนขั้น วาล์วจึงเป็นจุดที่สึกหรอและรั่วได้ง่ายที่สุด',
        'The switching valves open and close on every cycle, the cycle here closes every 1,200 s, so a vessel runs 72 cycles a day and its valves move at every change of step, which makes them the part most likely to wear and leak.'), ref: by(PE + 'p. 16-64', 'ข้อสรุปของผู้จัดทำจากคำอธิบายการควบคุมวาล์ว', 'the author’s inference from the description of valve control') },
    ],
    sizing: [
      { t: T('ขนาดของ bed มาจากสมดุลมวล คือมีเทนที่ต้องจับไว้ในหนึ่งรอบ หารด้วยผลต่างของ loading สูงสุดกับ loading ที่เหลือ แล้วหารด้วยสัดส่วนของ bed ที่อิ่มจริง',
        'The bed size comes from a mass balance: the methane to be held in one adsorption step, divided by the difference between the highest and the residual loading, and divided again by the fraction of the bed that is actually loaded.'), ref: tw('Eq. 16.2, pp. 593–594') },
      { t: T('loading ทั้งสองค่าอ่านจากไอโซเทอร์มที่ความดันย่อยของมีเทนในสายป้อนและใน off-gas โจทย์อ่านได้ 1.5 และ 0.5 mmol/g ส่วนการลากเส้นตรงระหว่างจุดในตารางให้ 1.493 และ 0.472',
        'Both loadings are read off the isotherm at the methane partial pressure in the feed and in the off-gas. The example reads 1.5 and 0.5 mmol/g; straight lines between the tabulated points give 1.493 and 0.472.'), ref: tw(X + 'p. 595', 'เส้นตรงระหว่างจุดเป็นวิธีของผู้จัดทำ หนังสือเปิดให้เลือกวิธีเอง', 'the straight line between points is the author’s choice; the book leaves the method open') },
      { t: T('สัดส่วนของ bed ที่อิ่มขึ้นกับจำนวนถัง ระบบสองถังมักต่ำกว่า 0.7 ส่วนระบบสี่ถังขึ้นไปออกแบบให้ใกล้ 1.0 ได้ ถ้าไม่ได้จับหลายองค์ประกอบพร้อมกัน',
        'The loaded fraction depends on the number of beds: for a simple two-bed system it will usually be less than 0.7, while with four or more beds the cycle can usually be designed close to 1.0 unless several components are being removed.'), ref: tw('p. 594') },
      { t: T(`ปริมาตรตัวดูดซับได้จากมวลหารความหนาแน่นรวม 795 kg/m³ แล้วเผื่ออีกราว 20 % ของปริมาตรระหว่างแนว tangent ไว้ให้ชั้นลูกบอลเฉื่อย ส่วนช่องว่างในหัวถังปล่อยว่าง โจทย์จึงได้ ${n1(E.VttBook)} m³ และเลือกสัดส่วนความยาวต่อเส้นผ่านศูนย์กลาง 4:1`,
        `The adsorbent volume is the mass over a bulk density of 795 kg/m³, with up to 20 % of the volume between the tangent lines left for the inert ball layers, while the head space itself stays empty, giving ${n1(E.VttBook)} m³, and the example then takes a length to diameter ratio of 4:1.`), ref: tw(X + 'p. 595') },
      { t: T('ขนาดสุดท้ายปัดขึ้นเป็นขนาดหัวถังมาตรฐาน 2.74 m และความยาว tangent 11.0 m ถังจึงจุ 64.9 m³ มากกว่าที่ต้องการราว 5 % การปัดขึ้นเป็นเรื่องปกติของถังความดัน',
        'The final size is rounded up to a standard head size of 2.74 m and a tangent length of 11.0 m, so the vessel holds 64.9 m³, about 5 % more than needed. Rounding up to standard sizes is normal for pressure vessels.'), ref: tw(X + 'p. 595', 'ปริมาตรของถังที่ปัดแล้วคำนวณโดยผู้จัดทำ', 'the volume of the rounded vessel computed by the author') },
    ],
    cost: [
      { t: T(`คู่มือราคาของ EPA ให้ราคาถังดูดซับคาร์บอนแบบ fixed bed เป็นฟังก์ชันของพื้นที่ผิวถัง ถังที่วาดไว้มีพื้นที่ผิว ${n0(SD)} m² ราคาประมาณ ${n0(CW(SD))} US$ ต่อถัง หรือราว ${n0(4 * CW(SD))} US$ สำหรับสี่ถัง`,
        `The EPA cost manual prices a fixed-bed carbon adsorber vessel on its surface area. The vessel drawn has ${n0(SD)} m² of surface, about ${n0(CW(SD))} US$ each, or some ${n0(4 * CW(SD))} US$ for the four.`), ref: S2(ES + 'record epa-adsorber-vessel (EPA Control Cost Manual, Sec. 3.1 Ch. 1, Eq. 1.25, p. 1-23)') },
      { t: T('เลขชี้กำลังของสมการนี้คือ 0.778 ถังที่ใหญ่ขึ้นสองเท่าจึงแพงขึ้นเพียงราว 1.7 เท่า การรวมงานไว้ในถังใหญ่น้อยใบจึงถูกกว่าถังเล็กหลายใบ ถ้าลำดับการสลับยอมให้ทำได้',
        'The exponent of that equation is 0.778, so a vessel twice as large costs about 1.7 times as much. Fewer, larger vessels are cheaper than many small ones, where the switching sequence allows it.'), ref: by(ES + 'record epa-adsorber-vessel (Eq. 1.25, p. 1-23)', 'เลขยกกำลังของการเพิ่มขนาดคำนวณโดยผู้จัดทำ', 'the size exponent worked out by the author') },
      { t: T('ระเบียนนี้ระบุขอบเขตว่าเป็นราคาตัวถังเหล็กกล้าไร้สนิม 304 ที่ผู้ขาย เราจึงไม่นับตัวดูดซับ วาล์วสลับ ท่อร่วม และระบบควบคุมไว้ในราคานี้ และต้องหาราคาส่วนเหล่านั้นแยกต่างหาก',
        'The record gives its scope as the vessel in 304 stainless steel, F.O.B. vendor. The adsorbent, the switching valves, the headers and the control system are therefore not counted in this price and have to be priced separately.'), ref: by(ES + 'record epa-adsorber-vessel (Sec. 3.1 Ch. 1, p. 1-23)', 'รายการที่ไม่นับเป็นการตีความขอบเขตของระเบียนโดยผู้จัดทำ', 'the list of what is not counted is the author’s reading of that scope') },
      { t: T('ถ้าเปลี่ยนวัสดุ ราคาคูณด้วยตัวคูณของคู่มือเดียวกัน คือ 316 คูณ 1.3 Carpenter 20 คูณ 1.9 Monel 400 คูณ 2.3 และไทเทเนียมคูณ 4.5',
        'For another material the price is multiplied by the manual’s own factors: 1.3 for 316 stainless, 1.9 for Carpenter 20, 2.3 for Monel-400 and 4.5 for titanium.'), ref: S2(ES + 'record epa-adsorber-vessel, Table 1.3') },
      { t: T('ฐานข้อมูลเดียวกันมีรายการ PSA สำหรับก๊าซระบายจากถังหมักของโครงการหนึ่ง ราคา 975,000 US$ ในปี 2013 แต่ระเบียนไม่ได้บอกกำลังการผลิตหรือสิ่งที่รวมอยู่ในราคา จึงนำมาเทียบกับถังสี่ใบนี้โดยตรงไม่ได้',
        'The same database lists one project’s PSA item for a fermentation vent at 975,000 US$ in 2013. The record gives neither its capacity nor what the price includes, so it cannot be compared directly with the four vessels here.'), ref: S2(ES + 'record nrel2018 A5-14 (NREL 2018, App. A, p. 116)') },
    ],
    problems: [
      { t: T('แนวความเข้มข้นถึงปลาย bed ก่อนสลับถัง ก๊าซผลิตภัณฑ์จึงมีสิ่งเจือปนขึ้นทันที แก้โดยลดเวลาดูดซับ เพิ่มตัวดูดซับ หรือใช้การจัดแบบ lead และ trim ที่ให้แนวความเข้มข้นวิ่งผ่านถังแรกได้เต็มที่',
        'The front reaches the end of the bed before the switch, so the product picks up the impurity at once. Shorten the adsorption step, add adsorbent, or use a lead and trim arrangement, where the front is allowed to run right through the lead bed.'), ref: S2(TW + 'pp. 590–591', PE + 'p. 16-60') },
      { t: T('ก๊าซไหลไม่ทั่วหน้าตัดของ bed ทำให้ตัวดูดซับบางส่วนไม่ได้ทำงาน หนังสือให้เผื่อช่องว่างเหนือและใต้ bed หรือใส่แผ่นกระจายแรงที่ทางเข้าซึ่งถูกกว่า',
        'Flow that is not even across the bed leaves part of the adsorbent idle. The book asks for ample plenum space above and below the bed, or, more cost-effectively, baffle plates that break the momentum of the incoming fluid.'), ref: pe('p. 16-61') },
      { t: T('ตัวดูดซับเสื่อมเมื่อมีสารที่เกาะแน่นเข้ามา เช่น น้ำ สารกำมะถัน หรือไฮโดรคาร์บอนหนัก งานทำก๊าซให้สะอาดจึงมักใช้ TSA ด้วยถ่านกัมมันต์ดักสิ่งเหล่านี้ก่อนแล้วจึงเข้ารอบ PSA',
        'The adsorbent loses capacity when something that binds tightly arrives, such as water, sulfur compounds or heavy hydrocarbons. Gas cleaning duties therefore often remove those by TSA on activated carbon first, and then run the PSA cycle.'), ref: pe('p. 16-52') },
      { t: T('ความดัน off-gas สูงขึ้นทำให้ loading ที่เหลือหลังคายสูงตาม ส่วนที่ใช้งานได้จึงลดลงทันที ลองเปลี่ยนความดัน off-gas ในแท็บสมรรถนะแล้วดูตัวดูดซับที่ต้องใช้',
        'A higher off-gas pressure leaves more on the bed after regeneration, so the working part of the loading drops at once. Change the off-gas pressure in the Performance tab and watch the adsorbent needed.'), ref: tw(X + 'p. 595', 'ผลของความดัน off-gas คำนวณจากตารางไอโซเทอร์มโดยผู้จัดทำ', 'the effect of off-gas pressure computed from the isotherm table by the author'), go: 'perf' },
      { t: T('เม็ดตัวดูดซับแตกและสึกจากการเปลี่ยนความดันซ้ำ ๆ ฝุ่นที่เกิดขึ้นทำให้ความดันลดคร่อม bed สูงขึ้นและอาจอุดตะแกรง ตะแกรงรองรับจึงต้องกันเม็ดที่แตกแล้วไว้ด้วย',
        'Particles break and wear from the repeated pressure changes. The dust raises the pressure drop and can block the screen, so the support must retain the original particles and some reasonable size of broken particles.'), ref: pe('p. 16-61') },
    ],
    range: [
      { t: T('ขนาดเม็ดตัวดูดซับในงานอุตสาหกรรมส่วนใหญ่อยู่ระหว่าง 0.06 ถึง 6 mm และในถังหนึ่งใบจะคัดขนาดให้อยู่ในช่วงแคบ ๆ',
        'For most large-scale processes the adsorbent particle size runs from 0.06 to 6 mm, and the charge packed into one bed keeps a fairly narrow size range.'), ref: pe('p. 16-61') },
      { t: T('ความดันลดคร่อม bed ที่ยอมให้ได้ขึ้นกับความดันที่ใช้ งานความดันบรรยากาศออกแบบที่ 1 ถึง 4 kPa ส่วนก๊าซที่อัดแล้วยอมได้ 5 ถึง 100 kPa',
        'The pressure drop allowed across the bed follows the operating pressure: atmospheric gas applications are designed for 1 to 4 kPa, while compressed gas adsorption drops are 5 to 100 kPa.'), ref: pe('p. 16-61') },
      { t: T('ไอโซเทอร์มของโจทย์มีข้อมูลถึงความดันย่อย 19.5 atm และ loading 1.75 mmol/g การคำนวณนอกช่วงนี้ต้องอาศัยการต่อเส้น ซึ่งเครื่องนี้จะเตือนเมื่อเกิน',
        'The isotherm of the example is tabulated up to a partial pressure of 19.5 atm and a loading of 1.75 mmol/g. Beyond that the curve has to be extended, and this viewer says so when a case goes past it.'), ref: tw(X + 'p. 595') },
      { t: T('ความหนาแน่นรวมของ zeolite 5A ในตารางของ Perry อยู่ที่ 0.60 ถึง 0.66 kg/L ส่วนโจทย์ใช้ 795 kg/m³ ซึ่งสูงกว่าช่วงนั้น ตัวเลขของผู้ผลิตแต่ละรายจึงต้องถามก่อนออกแบบจริง',
        'Perry’s table puts the bulk density of type 5A at 0.60 to 0.66 kg/L, while the example uses 795 kg/m³, above that range. The maker’s own figure has to be asked for before a real design.'), ref: S2(PE + 'Table 16-5, p. 16-10', TW + X + 'p. 595') },
      { t: T('ความจุดูดซับของ zeolite 5A ในตารางเดียวกันอยู่ที่ 0.23 ถึง 0.28 kg ต่อ kg ของแห้ง และรูมีขนาดราว 0.5 nm ซึ่งเป็นที่มาของการคัดโมเลกุลตามขนาด',
        'The same table gives type 5A a sorptive capacity of 0.23 to 0.28 kg per kg dry and an average pore diameter of about 0.5 nm, which is where its sieving by molecular size comes from.'), ref: pe('Table 16-5, p. 16-10') },
    ],
    materials: [
      { t: T('ถังเป็นถังความดันธรรมดา ออกแบบตามมาตรฐานถังความดันเมื่อดูดซับหรือฟื้นฟูที่ความดันสูงกว่าบรรยากาศ',
        'The vessel is an ordinary pressure vessel: when adsorption or regeneration is above atmospheric, the adsorber vessels are designed like process pressure vessels.'), ref: pe('p. 16-61') },
      { t: T('ราคาฐานของคู่มือ EPA เป็นเหล็กกล้าไร้สนิม 304 และมีตัวคูณสำหรับ 316 Carpenter 20 Monel 400 นิกเกิล 200 และไทเทเนียม เลือกตามสิ่งที่ปนมาในสายป้อน',
        'The EPA base price is 304 stainless steel, with factors for 316, Carpenter 20, Monel-400, Nickel-200 and titanium, chosen for whatever comes with the feed.'), ref: S2(ES + 'record epa-adsorber-vessel, Table 1.3') },
      { t: T('ตัวดูดซับในเครื่องนี้เป็น zeolite 5A ซึ่งเป็นผลึกที่ชอบน้ำและคัดโมเลกุลตามขนาดรู ตารางของ Perry จัด zeolite ไว้กลุ่มเดียวกับ 3A 4A และ 13X',
        'The adsorbent here is zeolite 5A, a structured hydrophilic material that sieves by pore size; Perry’s table groups it with 3A, 4A and 13X.'), ref: S2(PE + 'Table 16-3, p. 16-8', TW + X + 'p. 595') },
      { t: T('ชั้นรองรับใช้ลูกบอลเซรามิกเรียงจากหยาบลงมาหาละเอียด ตัวอย่างในหนังสือใช้ชั้นขนาด 50 mm หนา 100 mm แล้วตามด้วย 25 12 และ 6 mm สำหรับตัวดูดซับขนาด 3 mm',
        'The support is graded ceramic balls from coarse to fine: a typical system is 100 mm of 50 mm material, then layers of 25, 12 and 6 mm for a 3 mm adsorbent.'), ref: pe('p. 16-61') },
    ],
    control: [
      { t: T('ตัวควบคุมสั่งเปิดปิดวาล์วตามเวลา และคุมอัตราการไหลกับความดัน พร้อมเงื่อนไขว่าจะไปขั้นต่อไปได้เมื่อขั้นก่อนหน้าเสร็จจริง',
        'A controller opens and closes the valves on automatic timers, maintains flows and pressure, and holds the logic for proceeding only on completion of events.'), ref: pe('p. 16-64') },
      { t: T('ในบางหน่วยมีเครื่องวิเคราะห์ต่อเข้ากับตัวควบคุม เพื่อสั่งสลับถังเมื่อเริ่มตรวจพบสิ่งที่ถูกดูดซับหลุดออกมากับก๊าซผลิตภัณฑ์',
        'In some units an analyser reads the product stream and tells the controller to switch beds as soon as the adsorbed species shows up in it.'), ref: pe('p. 16-64') },
      { t: T('ตัวควบคุมเดียวกันยังทำหน้าที่ตัดระบบเมื่อผิดปกติ และเปิดเส้นทางคู่ขนานช่วงสั้น ๆ ระหว่างสลับ เพื่อไม่ให้การไหลสะดุด',
        'The same controller is responsible for safety bypass or shutdown, and can provide a period of parallel flow paths to assure transitions.'), ref: pe('p. 16-64') },
      { t: T('เวลาของแต่ละขั้นเป็นตัวแปรที่ปรับได้ในสนาม ลองเปลี่ยนเวลาดูดซับในแท็บลองสถานการณ์แล้วดูว่าถังที่วาดไว้ยังพอหรือไม่',
        'The time of each step is the variable the operator can change. Try another adsorption time in the What-if tab and see whether the vessel drawn is still large enough.'), ref: tw(X + 'p. 595', 'การเชื่อมกับแท็บลองสถานการณ์เป็นของผู้จัดทำ', 'the link to the What-if tab is the author’s'), go: 'whatif' },
    ],
    hazards: [
      { t: T('ถังนี้เก็บไฮโดรเจนกับมีเทนไว้ที่ 25 atm ก่อนเปิดงานใด ๆ ต้องลดความดัน ตัดแยกด้วยการปิดกั้นทางกายภาพ และล้างด้วยไนโตรเจนจนวัดได้ตามเกณฑ์',
        'The vessel holds hydrogen and methane at 25 atm. Before any work it is depressurised, positively isolated and purged with nitrogen until the readings meet the limits.'), ref: S2(BP + 'pp. 10–18', KI + 'pp. 289–294') },
      { t: T('ไนโตรเจนที่ใช้ล้างทำให้ออกซิเจนหายไปจนคนหมดสติได้ในไม่กี่วินาที หนังสือของ BP เตือนว่าการขาดออกซิเจนไม่มีสัญญาณเตือนล่วงหน้า',
        'The nitrogen used for purging displaces oxygen and can bring a person down in seconds; the BP booklet warns that oxygen deficiency gives no warning.'), ref: bp('pp. 4–8') },
      { t: T('ก่อนให้คนเข้าถัง ต้องวัดก๊าซตามลำดับ คือออกซิเจน 19.5 ถึง 23.5 % แล้วก๊าซติดไฟต่ำกว่า 10 % ของขีดล่าง แล้วจึงวัดสารพิษ และต้องมีใบอนุญาตเข้าที่อับอากาศ',
        'Before anyone enters, the atmosphere is tested in order: oxygen 19.5 to 23.5 %, flammable gas below 10 percent of its lower flammable limit, then toxics, under a confined-space entry permit.'), ref: S2(CS + ' (b), p. 468; (d)(5)(iii), p. 472') },
      { t: T('ทุกแหล่งพลังงานต้องถูกล็อกและติดป้าย รวมถึงวาล์วสลับที่ทำงานอัตโนมัติ เพราะวาล์วที่สั่งเปิดเองระหว่างทำงานจะปล่อยก๊าซความดันสูงเข้ามาได้',
        'Every energy source is locked and tagged, the automatic switching valves included, because a valve that opens on its own during the work would let high-pressure gas back in.'), ref: S2(OS + ' (c)(4), (d)(3)–(6)') },
      { t: T('ตัวดูดซับที่ใช้แล้วอาจร้อนขึ้นเองเมื่อสัมผัสอากาศ เพราะสิ่งที่เกาะอยู่เริ่มทำปฏิกิริยา จึงถ่ายลงภาชนะเก็บที่ถูกต้องและเฝ้าดูอุณหภูมิ ข้อนี้เทียบเคียงจากการถ่ายตัวเร่งปฏิกิริยาในหนังสือของ BP',
        'Spent adsorbent can heat up on contact with air as what is held on it begins to react, so it is discharged into the correct storage container and its temperature is watched. This follows the catalyst handling of the BP booklet by analogy.'), ref: bp('pp. 28–29, 47') },
    ],
    alternatives: [
      { t: T('รอบที่ใช้อุณหภูมิฟื้นฟูตัวดูดซับได้สมบูรณ์กว่า จึงเหมาะกับสิ่งเจือปนที่เกาะแน่นและมีปริมาณน้อย แต่รอบยาวเป็นชั่วโมงและต้องมีเครื่องทำความร้อนกับเครื่องควบแน่น',
        'A temperature swing regenerates more completely, which suits tightly held contaminants at low concentration, but its cycle lasts hours and it needs a heater and a condenser.'), ref: S2(PE + 'pp. 16-51, 16-63', PE + 'Table 16-18, p. 16-60') },
      { t: T('เมมเบรนแยกก๊าซด้วยอัตราการซึมผ่านที่ต่างกัน ใช้พื้นที่น้อยและไม่ต้องสลับถัง แต่ความบริสุทธิ์ที่ได้ขึ้นกับค่าการเลือกผ่านของวัสดุ และการใช้พอลิเมอร์ทำให้มักเดินต่ำกว่า 100 °C',
        'Membranes separate on different permeation rates, take little space and switch nothing, but the purity depends on the selectivity of the material and the use of polymers usually restricts them to below 100 °C.'), ref: tw('pp. 595–597, Eqs. 16.3–16.5, Table 16.1') },
      { t: T('ระบบดูดซับแบบสวนทางต่อเนื่องตัดความสูญเปล่าของแนวความเข้มข้นออกได้ และใช้พื้นที่พื้นน้อยกว่า แต่เครื่องซับซ้อนและตัวดูดซับสึกจากการเคลื่อนที่',
        'A continuous countercurrent system removes the waste of the mass-transfer zone and needs much less footprint, but the equipment is mechanically complex and the sorbent attrits.'), ref: pe('p. 16-64') },
      { t: T('การลดอุณหภูมิและควบแน่นแยกไอที่ควบแน่นได้ออกเป็นก้อนใหญ่ได้ แต่หนังสือระบุว่าแม้ใช้เครื่องทำความเย็นก็มักยังไม่พอตามข้อกำหนด ต้องมีขั้นแยกเพิ่ม',
        'Cooling and condensation take out the bulk of a condensable vapour, but even refrigerated condensers seldom give adequate recovery, so another separation step is usually still needed.'), ref: tw('p. 590') },
    ],
    misconceptions: [
      { t: T(`การเพิ่มเวลาดูดซับไม่ได้ช่วยให้แยกได้ดีขึ้น มีแต่ทำให้ bed ใหญ่ขึ้นตามเวลาโดยตรง ที่ 600 s ต้องใช้ตัวดูดซับ ${n0(solve('t600').h.Ma)} kg ต่อถัง ซึ่งเกินถังที่วาดไว้ ส่วน loading ที่ใช้งานได้เท่าเดิมทุกกรณี เพราะขึ้นกับความดันเท่านั้น`,
        `A longer adsorption step does not separate better; it only makes the bed larger in direct proportion. At 600 s the bed needs ${n0(solve('t600').h.Ma)} kg, beyond the vessel drawn, while the working loading does not move, because it follows pressure alone.`), ref: S2(TW + 'Eq. 16.2, pp. 593–594'), go: 'whatif' },
      { t: T('เม็ดตัวดูดซับไม่ได้ทำงานพร้อมกันทั้ง bed ส่วนบนอิ่มแล้วขณะที่ส่วนล่างยังสะอาด ตัวเลขสัดส่วนที่อิ่มในการคำนวณจึงเป็นค่าเฉลี่ยของทั้ง bed ไม่ใช่ความอิ่มของเม็ดใดเม็ดหนึ่ง',
        'The bed does not work all at once: the top is already saturated while the bottom is still clean. The loaded fraction in the calculation is an average over the bed, not the state of any one particle.'), ref: S2(TW + 'pp. 590–591, 594') },
      { t: T('ถังเปล่าไม่ใช่ราคาของหน่วย PSA ราคาถังสี่ใบในแท็บนี้ยังไม่รวมตัวดูดซับกว่า 150 ตัน วาล์วสลับ ท่อร่วม และระบบควบคุม ซึ่งเป็นสิ่งที่ทำให้หน่วยนี้ทำงานได้',
        'The bare vessels are not the price of a PSA unit. The four vessels priced here exclude more than 150 tonnes of adsorbent, the switching valves, the headers and the control system, which are what make the unit work.'), ref: S2(ES + 'record epa-adsorber-vessel', ES + 'record nrel2018 A5-14') },
      { t: T('ตัวเลขของโจทย์ยังมีจุดที่ต้องตรวจเอง เช่น ความหนาแน่นรวม 795 kg/m³ สูงกว่าช่วง 600 ถึง 660 kg/m³ ในตารางของ Perry และการอ่านไอโซเทอร์มที่ 1.5 กับ 0.5 mmol/g ต่างจากการลากเส้นตรงราว 2 % คำถามของผู้จัดทำคือตัวเลขเหล่านี้มาจากไหน',
        'The example still has figures to check: its bulk density of 795 kg/m³ sits above Perry’s 600 to 660 kg/m³ for type 5A, and reading the isotherm as 1.5 and 0.5 mmol/g differs from straight-line interpolation by about 2 %. The author asks where each of those came from.'), own: true },
      { t: T('ตัวเลขในแท็บตรวจกับตำราที่ไม่ผ่านไม่ได้แปลว่าโมเดลผิดเสมอไป บางข้อมาจากการปัดเลขของหนังสือเอง เช่น 39,210 หารด้วย 795 ได้ 49.3 m³ ไม่ใช่ 49 คำถามของผู้จัดทำคือควรเชื่อเลขสุดท้ายหรือควรไล่ทุกขั้นเอง',
        'A point that fails in the Book check tab does not always mean the model is wrong: some come from the book’s own rounding, as 39,210 over 795 is 49.3 m³, not 49. The author asks whether to trust a printed final number or to work every step again.'), own: true },
    ],
  },
  cost: { x: [10, 196], xLabel: T('พื้นที่ผิวของถัง (m²)', 'Vessel surface area (m²)'), yLabel: T('ราคา, US$ ที่ CEPCI 532.9 (ปี 2010)', 'Price, US$ at CEPCI 532.9 (2010)'), fn: CW,
    formula: T('FOB = 271 · (S/0.0929)^0.778 แล้วคูณด้วย 532.9/390.6 (US$ ต่อถัง โดย S เป็นพื้นที่ผิว π·D·(L + D/2))', 'FOB = 271 · (S/0.0929)^0.778, then · 532.9/390.6 (US$ a vessel, with S the surface area π·D·(L + D/2))'),
    basis: T('ราคาถังดูดซับคาร์บอนแบบ fixed bed เปล่า เหล็กกล้าไร้สนิม 304 ของคู่มือ EPA ระเบียนไม่ได้ระบุความดันออกแบบ ส่วนเครื่องนี้เดินที่ 25 atm ซึ่งต้องใช้ผนังหนา ราคาจริงจึงอาจสูงกว่านี้มาก ถ้าต้องการราคาถังความดันให้ใช้สมการตามน้ำหนักของ Towler และ Sinnott (2022) Table 7.2, p. 254 ซึ่งเป็นราคาปี 2010 ที่ CEPCI 532.9 ส่วนราคาของคู่มือ EPA นี้เป็นราคาผู้ขายของปี 1999 โดยช่วงที่ใช้ได้คือ 97 ถึง 2,110 ft² หรือประมาณ 9 ถึง 196 m² และไม่รวมตัวดูดซับ ตะแกรง วาล์วสลับ ท่อร่วม ระบบควบคุม กับค่าติดตั้ง ในกราฟนี้คูณด้วย 532.9 ต่อ 390.6 เพื่อให้อยู่บนดัชนี CEPCI เดียวกับเครื่องอื่นในชุดนี้ ซึ่งเป็นการเทียบของผู้จัดทำ ใช้เป็นค่าประมาณเบื้องต้นเท่านั้น',
      'Bare fixed-bed carbon adsorber vessel in 304 stainless steel from the EPA manual. The record states no design pressure, while the vessel drawn here runs at 25 atm and needs a thick wall, so the real price may be much higher; for a pressure vessel use the correlation on shell mass in Towler & Sinnott (2022), Table 7.2, p. 254. The EPA figure is at Fall 1999 vendor prices, valid from 97 to 2,110 ft², about 9 to 196 m². The adsorbent, the support, the switching valves, the headers, the controls and the installation are not included. The curve is multiplied by 532.9 over 390.6 so that it sits on the same CEPCI basis as the other units of this library, which is the author’s conversion. A preliminary estimate only.'),
    ref: S2(ES + 'record epa-adsorber-vessel (EPA Control Cost Manual, Sec. 3.1 Ch. 1, Eq. 1.25, p. 1-23)'), here: { S: SD, label: T(`ถังที่วาด ${n0(SD)} m²`, `Drawn here, ${n0(SD)} m²`) }, check: [10, SD, 100, 196].map(a => [a, CW(a)]) },
  alternatives: { head: [T('แบบ', 'Type'), T('ฟื้นฟูด้วย', 'Regenerated by'), T('ข้อดี', 'Strong points'), T('ข้อจำกัด', 'Limits'), T('งานที่เหมาะ', 'Best for')],
    rows: [
      [['การสวิงความดัน PSA (เครื่องนี้)', 'Pressure swing, PSA (this unit)'], ['ลดความดันแล้วล้างด้วยผลิตภัณฑ์', 'Dropping the pressure and purging with product'], ['รอบสั้นระดับวินาทีถึงนาที ไม่ต้องใช้ความร้อน และให้ความบริสุทธิ์สูงมาก', 'Cycles in seconds to minutes, needs no heat and reaches very high purity'], ['loading ที่ใช้งานได้ต่ำ เสียก๊าซผลิตภัณฑ์ไปกับการล้าง และใช้กับของเหลวไม่ได้', 'Low operating loading, product gas lost in the purge, and no liquid-phase version'], ['ทำไฮโดรเจนให้บริสุทธิ์ แยกอากาศ และสิ่งที่ปนมาในความเข้มข้นสูง', 'Hydrogen purification, air separation and contaminants at high concentration']],
      [['การสวิงอุณหภูมิ TSA', 'Temperature swing, TSA'], ['ให้ความร้อนด้วยก๊าซร้อนแล้วปล่อยให้เย็น', 'Heating with a hot gas, then cooling'], ['ฟื้นฟูได้เกือบหมด จึงรับสิ่งที่เกาะแน่นและใช้ตัวดูดซับน้อยกว่า', 'Regenerates almost completely, so it takes tightly held species and uses less adsorbent'], ['รอบยาวเป็นชั่วโมง และต้องมีเครื่องทำความร้อนกับเครื่องควบแน่น', 'Cycles last hours, and a heater and a condenser are needed'], ['ทำก๊าซแห้ง และสิ่งเจือปนที่มีน้อยแต่เกาะแน่น', 'Drying, and tightly held contaminants at low concentration']],
      [['การล้างด้วยก๊าซเฉื่อย', 'Inert purge'], ['เจือความดันย่อยด้วยก๊าซที่ไม่ถูกดูดซับ', 'Diluting the partial pressure with a gas that does not adsorb'], ['เดินที่อุณหภูมิและความดันเดียวกับการดูดซับ จึงไม่ต้องอัดหรือให้ความร้อน', 'Runs at the same temperature and pressure as adsorption, with no compression or heating'], ['ไม่ได้ทำให้สิ่งที่คายออกมาเข้มข้นขึ้น และต้องมีก๊าซเฉื่อยพอใช้', 'Does not concentrate what comes off, and needs a supply of inert gas'], ['สิ่งเจือปนที่แยกยากที่ความเข้มข้นสูง และสารที่ถูกดูดซับไม่แรง', 'Contaminants not easily separable at high concentration, and weakly adsorbed species']],
      [['การล้างด้วยสารที่แทนที่', 'Displacement purge'], ['ไล่ด้วยสารอีกชนิดที่ถูกดูดซับได้', 'Driving the adsorbate off with another adsorbable fluid'], ['คายได้โดยไม่ต้องพึ่งความร้อนที่เหลือใน bed และเหมาะกับคู่ที่ตัวดูดซับเลือกไม่แรง', 'Desorbs without relying on the heat left in the bed, and suits less selective pairs'], ['สารที่ใช้ไล่ปนทั้งผลิตภัณฑ์และสิ่งที่เก็บคืน ต้องแยกออกอีกครั้ง', 'The purge contaminates both the product and the recovered adsorbate and has to be separated again'], ['แยกพาราฟินสายตรงออกจากสายกิ่ง และระบบ Sorbex แบบสวนทางจำลอง', 'Separating normal from branched paraffins, and simulated countercurrent Sorbex systems']],
      [['เมมเบรนแยกก๊าซ', 'Gas separation membrane'], ['ไม่ต้องฟื้นฟู ใช้ความดันต่างเป็นแรงขับตลอดเวลา', 'Nothing to regenerate: a pressure difference drives it all the time'], ['ไม่มีวาล์วสลับ ใช้พื้นที่น้อย และขยายขนาดด้วยการเพิ่มโมดูล', 'No switching valves, little space, and scaled up by adding modules'], ['ความบริสุทธิ์ขึ้นกับค่าการเลือกผ่านของวัสดุ และการใช้พอลิเมอร์ทำให้มักจำกัดที่ต่ำกว่า 100 °C', 'The purity follows the selectivity of the material, and the use of polymers usually restricts the temperature to below 100 °C'], ['งานที่ยอมรับความบริสุทธิ์ปานกลาง และต้องการเครื่องที่เล็กและง่าย', 'Duties that accept a moderate purity and want a small, simple unit']],
    ].map(r => r.map(c => T(...c))), ref: by(PE + 'pp. 16-51 to 16-53, 16-64; Table 16-18, p. 16-60; ' + TW + 'pp. 590, 595–597', 'เรียบเรียงเป็นตารางโดยผู้จัดทำ บางช่องเป็นการสรุปของผู้จัดทำจากหัวข้อเดียวกัน', 'put together as a table by the author, and a few cells are the author’s own summary of the same sections') },
};

function TS_REF() { return PE + 'pp. 16-61, 16-63'; }
