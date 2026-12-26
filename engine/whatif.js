// "What if": one-tap scenarios, an optional second scenario side by side, and a short "what is happening" text.
// The equipment supplies the numbers and the sourced text (spec.whatIf); this file only shows them.
//   whatIf: { groups: [{ title, cases: [{ id, name, vs }] }],
//             solve(id) → { flow, speed, kpis: [{ name, value, digits, unit }], badge: { cls, text }, …anything the spec's own onFrame reads from S.view },
//             explain(id) → { text, ref },  explainPair(a, b) → { text, ref } | null,
//             chart(canvas, api, ids, colors),  note,  toPerf(id) }
const T = (th, en) => ({ th, en }), COL = ['#b3312a', '#2563eb'];
const UI = { title: T('ลองสถานการณ์', 'What if'), pick: T('เลือกสถานการณ์', 'Pick a scenario'), cmp: T('เปรียบเทียบกับ', 'Compare with'), none: T('ไม่เทียบ', 'No comparison'),
  what: T('เกิดอะไรขึ้น', 'What is happening'), own: T('ปรับค่าเองในแท็บสมรรถนะ', 'Set your own values in Performance'), read: T('ค่าที่คำนวณได้', 'Computed values') };
export function createWhatIf({ spec, S, stage, api, L, lang }) {
  const W = spec.whatIf; let A = null, B = null, saved = null; const ang = [0, 0], ph = [0, 0.5 / 34];
  const mk = c => { const e = document.createElement('div'); e.className = c; e.style.display = 'none'; stage.appendChild(e); return e; };
  const tag = [mk('eq-view'), mk('eq-view')], divi = mk('eq-divider');
  const groupOf = id => W.groups.find(g => g.cases.some(c => c.id === id)), caseOf = id => groupOf(id).cases.find(c => c.id === id);
  const fmt = k => k.value == null ? '—' : k.value.toLocaleString('en-US', { minimumFractionDigits: k.digits ?? 1, maximumFractionDigits: k.digits ?? 1 }) + (k.unit ? ' ' + k.unit : '');   // thousands separated, as the prose writes them
  const state = i => W.solve(i ? B : A), comparing = () => S.mode === 'whatif' && !!B;
  function refit() { const a = api(); a.resize(); a.frame({ keepDir: true }); }
  function set(a, b) { const was = comparing(); A = a; B = b && b !== a && groupOf(b) === groupOf(a) ? b : null; api().rerenderPanel(); if (was !== comparing()) refit(); tags(); }
  function tags() {
    [A, B].forEach((id, i) => { const on = S.mode === 'whatif' && id; tag[i].style.display = on ? '' : 'none'; if (!on) return; const r = W.solve(id);
      tag[i].innerHTML = `<b style="background:${COL[i]}">${L(caseOf(id).name)}</b>` + r.kpis.filter(k => k.main).map(k => `<span>${L(k.name)} ${fmt(k)}</span>`).join(''); });
    divi.style.display = comparing() ? '' : 'none';
  }
  function render(p) {
    const ids = B ? [A, B] : [A]; const add = h => p.insertAdjacentHTML('beforeend', h);
    add(`<h2>${L(UI.title)}</h2>`);
    for (const g of W.groups) {
      add(`<h3>${L(g.title)}</h3>`); const box = document.createElement('div'); box.className = 'eq-cases';
      for (const c of g.cases) { const b = document.createElement('button'); b.className = 'eq-case' + (c.id === A ? ' a' : c.id === B ? ' b' : ''); b.dataset.id = c.id; b.textContent = L(c.name); b.setAttribute('aria-pressed', c.id === A); b.onclick = () => set(c.id, B ? (c.id === B ? A : B) : null); box.appendChild(b); }
      p.appendChild(box);
    }
    const cm = document.createElement('div'); cm.className = 'eq-tabs'; cm.innerHTML = `<b style="font-size:12.5px;align-self:center;margin-right:4px">${L(UI.cmp)}</b>`;
    for (const c of [null, ...groupOf(A).cases.filter(c => c.id !== A)]) { const b = document.createElement('button'); b.className = 'eq-tab' + ((c?.id ?? null) === B ? ' on' : ''); b.dataset.vs = c?.id ?? ''; b.textContent = L(c ? c.name : UI.none); b.onclick = () => set(A, c?.id ?? null); cm.appendChild(b); }
    p.appendChild(cm);
    const ex = (B && W.explainPair(A, B)) || W.explain(A);
    add(`<div class="eq-wh"><h3>${L(UI.what)}</h3><p>${L(ex.text)}</p>${api().srcLine(ex.ref)}</div>`);
    const rs = ids.map(W.solve);
    add(`<table class="eq-kv cmp">${B ? `<tr><th></th><th class="a">${L(caseOf(A).name)}</th><th class="b">${L(caseOf(B).name)}</th></tr>` : ''}${rs[0].kpis.map((k, i) => `<tr><td>${L(k.name)}</td>${rs.map(r => `<td>${fmt(r.kpis[i])}</td>`).join('')}</tr>`).join('')}
      <tr><td></td>${rs.map(r => `<td><span class="eq-badge ${r.badge.cls}">${L(r.badge.text)}</span></td>`).join('')}</tr></table>`);
    const cv = document.createElement('canvas'); cv.className = 'eq-chart'; p.appendChild(cv); W.chart(cv, api(), ids, COL);
    if (W.note) add(`<div class="eq-src">${L(W.note(A))}</div>`);
    if (W.toPerf && spec.perf) { const b = document.createElement('button'); b.className = 'eq-btn'; b.textContent = L(UI.own); b.onclick = () => { W.toPerf(A); api().ui.enterPerf(); }; p.appendChild(b); }
    tags();
  }
  return {
    comparing, current: () => [A, B], cases: () => W ? W.groups.flatMap(g => g.cases.map(c => c.id)) : [],
    enter(a, b) {
      if (!W) return; const a0 = api(); a0.leaveField(); a0.setHighlight([]); a0.setGhost(null); S.selected = null;
      if (S.mode !== 'whatif') { S.mode = 'view'; S.view = null; if (spec.onFrame) spec.onFrame(a0, 0); }   // a spec that opened the cutaway for the mode before puts it back first, so that the state saved below is the reader's own
      const all = W.groups.flatMap(g => g.cases.map(c => c.id)); A = all.includes(a) ? a : A ?? all[0]; B = all.includes(b) && b !== A && groupOf(b) === groupOf(A) ? b : null;
      if (S.mode !== 'whatif') saved = { cut: S.cut, flow: S.flow }; S.mode = 'whatif'; S.explodeTarget = S.explode = 0; a0.ui.setCut(true); a0.ui.setFlow(true);
      a0.openPanel(render); refit(); a0.refreshUI();
    },
    leave() {
      if (S.mode !== 'whatif') return; S.mode = 'view'; S.view = null; tags(); const a0 = api(); if (spec.onFrame) spec.onFrame(a0, 0);   // the spec restores its own state before the engine does
      a0.ui.setCut(saved.cut); a0.ui.setFlow(saved.flow); a0.resize(); a0.frame({ keepDir: true });
    },
    advance(dt) { if (!S.playing) return; (B ? [0, 1] : [0]).forEach(i => { const r = state(i); ang[i] += dt * 6 * r.speed; ph[i] += dt * 0.12 * r.flow; }); },
    show(i) {
      const a0 = api(), r = state(i); S.view = r; S.viewAng = ang[i];   // turning angle of this view, for a spec that turns its own parts
      for (const p of a0.parts.values()) if (p.spinner) p.spinner.rotation.x = ang[i];
      a0.placeFlow(ph[i]); if (spec.onFrame) spec.onFrame(a0, 0);
    },
    place(vs) {
      vs.forEach((v, i) => Object.assign(tag[i].style, { left: v.x + (vs.length > 1 ? 0 : v.free.x0) + 'px', top: v.y + (vs.length > 1 ? 0 : v.free.y0) + 'px', maxWidth: (v.w - 8) + 'px' }));
      if (vs.length > 1) { const side = vs[1].y === vs[0].y; Object.assign(divi.style, side ? { left: vs[1].x + 'px', top: vs[0].y + 'px', width: '1px', height: vs[0].h + 'px' } : { left: vs[0].x + 'px', top: vs[1].y + 'px', width: vs[0].w + 'px', height: '1px' }); }
    },
  };
}
