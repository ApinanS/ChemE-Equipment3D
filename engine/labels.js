// Part labels with leader lines. The visible parts are found with a small ID render (one flat colour per part),
// so a label never points at a part that is hidden behind another one or cut away.
export function createLabels({ THREE, spec, S, parts, model, camera, renderer, stage, cutPlane, params, embed, staticMode, L, select, changed }) {
  const q = params.get('labels'); let on = q ? q === '1' : !embed && !staticMode;      // decks and thumbnails keep their old look
  const layer = document.createElement('div'); layer.className = 'eq-labels'; stage.appendChild(layer);
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); layer.appendChild(svg);
  let items = [], key = '', still = 0, dirty = true;
  const W0 = 240, target = new THREE.WebGLRenderTarget(W0, W0), ids = [...parts.keys()], ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3();
  const flat = new Map();
  function flatMat(i, cut) { const k = i + (cut ? 'c' : ''); if (!flat.has(k)) { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }); m.color.setRGB((i + 1) / 255, 0, 0, THREE.LinearSRGBColorSpace); if (cut) m.clippingPlanes = [cutPlane]; flat.set(k, m); } return flat.get(k); }
  const short = id => L(parts.get(id).def.label ?? parts.get(id).def.name).split(/\s*[(;]/)[0];
  const allowed = () => on && !['quiz', 'whatif', 'field', 'faults'].includes(S.mode);
  const small = () => stage.clientWidth < 700;

  function visibleParts(v) {         // id → { area, x, y } in stage px; x, y lies on the part
    const w = W0, h = Math.max(40, Math.min(480, Math.round(W0 * v.h / v.w))); target.setSize(w, h);
    const saved = [], hidden = [];
    ids.forEach((id, i) => { const def = parts.get(id).def; parts.get(id).obj.traverse(o => {
      if (o.isSprite || o.isLine || o.isPoints) { if (o.visible) { hidden.push(o); o.visible = false; } return; }
      if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.transparent && m.opacity < 0.7 && !o.userData.ghosted) { if (o.visible) { hidden.push(o); o.visible = false; } return; }
      saved.push([o, o.material]); o.material = flatMat(i, S.cut && !def.noCut); }); });
    const buf = new Uint8Array(w * h * 4), old = renderer.getRenderTarget(), cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc);
    renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(model, camera);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, buf); renderer.setRenderTarget(old); renderer.setClearColor(cc, ca);
    for (const [o, m] of saved) o.material = m; for (const o of hidden) o.visible = true;
    const acc = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = buf[(y * w + x) * 4]; if (!c) continue; const a = acc.get(c) ?? { n: 0, x: 0, y: 0, px: [] }; a.n++; a.x += x; a.y += y; a.px.push(x, y); acc.set(c, a); }
    const out = new Map();
    for (const [c, a] of acc) { if (a.n < 6 || c > ids.length) continue; const cx = a.x / a.n, cy = a.y / a.n; let best = 1e9, bx = 0, by = 0;
      const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && buf[(y * w + x) * 4] === c;
      for (let k = 0; k < a.px.length; k += 2) { const x = a.px[k], y = a.px[k + 1], edge = at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1) ? 0 : 200, d = (x - cx) ** 2 + (y - cy) ** 2 + edge; if (d < best) { best = d; bx = x; by = y; } }
      out.set(ids[c - 1], { area: a.n / (w * h), nx: (bx + 0.5) / w * 2 - 1, ny: (by + 0.5) / h * 2 - 1 }); }
    return out;
  }
  function rebuild(v) {
    for (const it of items) { it.el.remove(); it.line.remove(); it.dot.remove(); } items = [];
    const vis = visibleParts(v), sm = small(), H = v.free.y1 - v.free.y0, max = sm ? 6 : Math.min(12, 2 * Math.floor(H / 44));
    const want = (spec.labels ?? []).filter(id => vis.has(id)), rest = (spec.labels ? [] : [...vis.keys()]).sort((a, b) => vis.get(b).area - vis.get(a).area);
    const pick = [...want, ...rest].slice(0, max);
    for (const id of pick) {
      const p = parts.get(id), a = vis.get(id); ndc.set(a.nx, a.ny); ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(p.obj, true).find(h => !S.cut || p.def.noCut || cutPlane.distanceToPoint(h.point) >= -1e-4); if (!hit) continue;
      const el = document.createElement('button'); el.className = 'eq-label'; el.textContent = short(id); el.onclick = () => select(id); layer.appendChild(el);
      const line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 4); svg.append(line, dot);
      items.push({ id, el, line, dot, local: p.obj.worldToLocal(hit.point.clone()) });
    }
    layout(v);
  }
  function project(it, v) { const p = parts.get(it.id).obj; v3.copy(it.local); p.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * v.w, (1 - v3.y) / 2 * v.h]; }
  function layout(v) {               // desktop: left and right columns; phone: a row above and a row below
    if (!items.length) return; const sm = small(), P = items.map(it => ({ it, p: project(it, v) }));
    if (!sm) {
      const s = [...P].sort((a, b) => a.p[0] - b.p[0]), n = Math.ceil(s.length / 2), colW = 128;
      [[s.slice(0, n), 0], [s.slice(n), 1]].forEach(([g, side]) => {
        g.sort((a, b) => a.p[1] - b.p[1]); g.forEach(o => { o.it.el.style.maxWidth = colW + 'px'; o.it.w = o.it.el.offsetWidth; o.it.h = o.it.el.offsetHeight; });
        const y0 = v.free.y0, y1 = v.free.y1, gap = 8; let y = y0; const ys = g.map(o => { const t = Math.max(y, Math.min(o.p[1] - o.it.h / 2, y1 - o.it.h)); y = t + o.it.h + gap; return t; });
        let lim = y1; for (let i = g.length - 1; i >= 0; i--) { ys[i] = Math.min(ys[i], lim - g[i].it.h); lim = ys[i] - gap; }
        g.forEach((o, i) => { const x = side ? v.w - 12 - o.it.w : 12; Object.assign(o.it, { x, y: ys[i], ex: side ? x : x + o.it.w, ey: ys[i] + o.it.h / 2 }); });
      });
    } else {
      const s = [...P].sort((a, b) => a.p[1] - b.p[1]), n = Math.ceil(s.length / 2), W = v.w - 16;
      [[s.slice(0, n), 0], [s.slice(n), 1]].forEach(([g, low]) => {
        g.sort((a, b) => a.p[0] - b.p[0]); const cw = W / Math.max(1, g.length);
        g.forEach((o, i) => { const e = o.it.el; e.style.maxWidth = (cw - 6) + 'px'; o.it.w = e.offsetWidth; o.it.h = e.offsetHeight; const x = 8 + cw * i + (cw - o.it.w) / 2, y = low ? v.free.y1 + 34 - o.it.h : v.free.y0 - 34; Object.assign(o.it, { x, y, ex: x + o.it.w / 2, ey: low ? y : y + o.it.h }); });
      });
    }
    for (const it of items) { it.el.style.left = it.x + 'px'; it.el.style.top = it.y + 'px'; }
  }
  return {
    on: () => on, touch: () => { dirty = true; still = 0; },
    toggle: v => { on = v ?? !on; dirty = true; still = 0; if (S.mode !== 'whatif') changed(); },
    margins: (W) => !allowed() ? { x: 0, y: 0 } : W < 700 ? { x: 0, y: 36 } : { x: 138, y: 0 },
    list: () => items.map(it => ({ id: it.id, text: it.el.textContent, box: [it.x, it.y, it.w, it.h] })),
    update(v) {
      const show = !!v && allowed(); layer.style.display = show ? '' : 'none'; if (!show) { key = ''; return; }
      const k = [...camera.position.toArray(), ...camera.quaternion.toArray(), S.explode, S.cut, S.mode, S.selected, v.w, v.h, v.free.x0, v.free.y0].map(x => typeof x === 'number' ? x.toFixed(4) : x).join();
      if (k !== key) { key = k; still = 0; dirty = true; } else still++;
      if (dirty && (still >= (staticMode ? 1 : 6) || !items.length)) { rebuild(v); dirty = false; }
      for (const it of items) { const [x, y] = project(it, v); it.line.setAttribute('x1', it.ex); it.line.setAttribute('y1', it.ey); it.line.setAttribute('x2', x); it.line.setAttribute('y2', y); it.dot.setAttribute('cx', x); it.dot.setAttribute('cy', y); }
    },
  };
}
