// "About": what the equipment is, how it works, how it is chosen, sized and priced, what goes wrong — for students.
// The equipment supplies every statement with its source (spec.about); this file only shows it.
//   about: { sections: { <id>: [{ t, ref, own?, go? }] | { none } },      // ids in ORDER below; own: true marks an author's question
//            cost: { x: [lo, hi], xLabel, yLabel, fn(S) → cost, here: { S, label }, basis, ref, formula },
//            alternatives: { head: [..], rows: [[..]], ref } }
import { drawChart } from './chart.js';
const T = (th, en) => ({ th, en });
export const ABOUT_ORDER = ['what', 'principle', 'selection', 'pros', 'cons', 'sizing', 'cost', 'problems', 'range', 'materials', 'control', 'hazards', 'alternatives', 'misconceptions'];
export const ABOUT_TITLES = {
  what: T('คืออะไร ใช้ทำอะไร อยู่ตรงไหนของกระบวนการ', 'What it is, what it does, where it sits in the process'),
  principle: T('หลักการทำงาน', 'How it works'), selection: T('การเลือกใช้', 'When to choose it'),
  pros: T('ข้อดี', 'Advantages'), cons: T('ข้อจำกัด', 'Limitations'),
  sizing: T('ขนาดกำหนดอย่างไร มาตรฐานหรือสั่งทำ', 'How the size is set; standard or made to order'),
  cost: T('ราคาต่อขนาด', 'Cost against size'), problems: T('ปัญหาที่พบบ่อยและแนวทางแก้ไข', 'Common problems and what to do'),
  range: T('ช่วงใช้งานปกติ', 'Usual operating range'), materials: T('วัสดุที่ใช้สร้าง', 'Materials of construction'),
  control: T('การควบคุมและเครื่องมือวัดหลัก', 'Control and main instruments'), hazards: T('อันตรายและข้อควรระวัง', 'Hazards and precautions'),
  alternatives: T('เทียบกับอุปกรณ์ทางเลือก', 'Compared with the alternatives'),
  misconceptions: T('ความเข้าใจผิดที่พบบ่อย และคำถามชวนคิด', 'Common misunderstandings, and questions to think about'),
};
const UI = { title: T('รู้จักอุปกรณ์', 'About this equipment'), none: T('ยังไม่พบแหล่งอ้างอิงสำหรับหัวข้อนี้', 'No source found yet for this topic'),
  own: T('ผู้เขียนตั้งคำถาม', 'Author\'s question'), here: T('เครื่องที่วาด', 'The unit drawn'), all: T('เปิดทั้งหมด', 'Open all'), shut: T('ปิดทั้งหมด', 'Close all'),
  go: { faults: T('ดูแท็บอาการเสีย', 'See Faults'), field: T('ดูขั้นตอนถอดตามงานจริง', 'See Field disassembly'), perf: T('ลองในแท็บสมรรถนะ', 'Try it in Performance'), whatif: T('ลองสถานการณ์', 'Try What if') } };
export function renderAbout(p, { spec, L, srcLine, go, open }) {
  const A = spec.about, add = h => p.insertAdjacentHTML('beforeend', h);
  add(`<h2>${L(UI.title)}</h2>`);
  const tg = document.createElement('button'); tg.className = 'eq-tab'; tg.textContent = L(UI.all); tg.onclick = () => { const all = [...p.querySelectorAll('details')], on = all.some(d => !d.open); all.forEach(d => { d.open = on; }); tg.textContent = L(on ? UI.shut : UI.all); draw(); }; p.appendChild(tg);
  let cv = null; const draw = () => { if (cv && cv.clientWidth) { const c = A.cost, n = 60, pts = []; for (let i = 0; i <= n; i++) { const s = c.x[0] + (c.x[1] - c.x[0]) * i / n; pts.push([s, c.fn(s)]); }
    const k = Math.max(...pts.map(q => q[1])) >= 1e5 ? 1000 : 1; pts.forEach(q => { q[1] /= k; });   // thousands, so that the ticks stay clear of the axis title
    const ys = pts.map(q => q[1]); drawChart(cv, { ml: 62, mr: 20, x: c.x, y: [0, Math.max(...ys) * 1.1], xLabel: L(c.xLabel), yLabel: L(c.yLabel) + (k > 1 ? ' (× 1,000)' : ''), series: [{ pts, color: '#2563eb' }],
      points: c.here ? [{ x: c.here.S, y: c.fn(c.here.S) / k, color: '#b3312a', label: L(c.here.label ?? UI.here), dx: 10, dy: -6 }] : [] }); } };
  ABOUT_ORDER.forEach((id, i) => {
    const sec = A.sections[id], d = document.createElement('details'); d.className = 'eq-ab'; d.dataset.id = id; d.open = open ? open === id : i === 0;
    let h = `<summary>${i + 1}. ${L(ABOUT_TITLES[id])}</summary>`;
    if (!sec || sec.none) h += `<p class="eq-note">${L(UI.none)}${sec?.none ? ' · ' + L(sec.none) : ''}</p>`;
    else {
      h += '<ul>' + sec.map(s => `<li>${s.own ? `<span class="eq-badge b-warn">${L(UI.own)}</span> ` : ''}${L(s.t)}${s.go ? ` <button class="eq-go" data-go="${s.go}">${L(UI.go[s.go])} ▸</button>` : ''}${s.own ? '' : srcLine(s.ref)}</li>`).join('') + '</ul>';
      if (id === 'cost' && A.cost) h += `<p class="eq-fx">${L(A.cost.formula)}</p><canvas class="eq-chart"></canvas><p class="eq-src">${L(A.cost.basis)}</p>${srcLine(A.cost.ref)}`;
      if (id === 'alternatives' && A.alternatives) { const t = A.alternatives; h += `<div class="eq-tw"><table class="eq-alt"><tr>${t.head.map(c => `<th>${L(c)}</th>`).join('')}</tr>${t.rows.map(r => `<tr>${r.map(c => `<td>${L(c)}</td>`).join('')}</tr>`).join('')}</table></div>${srcLine(t.ref)}`; }
    }
    d.innerHTML = h; p.appendChild(d); d.addEventListener('toggle', draw);
    if (id === 'cost') cv = d.querySelector('canvas');
  });
  p.querySelectorAll('.eq-go').forEach(b => { b.onclick = () => go(b.dataset.go); });
  draw();
}
