// Equipment3D engine — one viewer for every unit operation (Three.js 0.187, bundled offline)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { drawChart } from './chart.js';
import CSS from './style.css';
import { createLabels } from './labels.js';
import { createWhatIf } from './whatif.js';
import { renderAbout } from './about.js';

const UI = {
  stop: { th: 'หยุด', en: 'Pause' }, play: { th: 'เล่น', en: 'Play' },
  assemble: { th: 'ประกอบ', en: 'Assemble' }, explode: { th: 'แยกชิ้น', en: 'Explode' },
  field: { th: 'ถอดตามงานจริง', en: 'Field disassembly' }, cut: { th: 'ตัดภาพ', en: 'Cutaway' },
  flow: { th: 'การไหล', en: 'Flow' }, parts: { th: 'ชิ้นส่วน', en: 'Parts' }, faults: { th: 'อาการเสีย', en: 'Faults' },
  quiz: { th: 'Quiz', en: 'Quiz' }, perf: { th: 'สมรรถนะ', en: 'Performance' }, refs: { th: 'อ้างอิง', en: 'References' },
  tools: { th: 'เครื่องมือ', en: 'Tools' }, fps: { th: 'แสดง fps', en: 'Show fps' }, reset: { th: 'มุมมองเริ่มต้น', en: 'Reset view' },
  next: { th: 'ถัดไป', en: 'Next' }, prev: { th: 'ก่อนหน้า', en: 'Back' }, step: { th: 'ขั้น', en: 'Step' },
  close: { th: 'ปิด', en: 'Close' }, material: { th: 'วัสดุ', en: 'Material' }, func: { th: 'หน้าที่', en: 'Function' },
  ref: { th: 'อ้างอิง', en: 'Source' }, visual: { th: 'สัดส่วนเชิงภาพ (ไม่ใช่ค่าออกแบบ)', en: 'Visual proportion (not a design value)' },
  quizQ: { th: 'ชิ้นที่ไฮไลต์อยู่คืออะไร?', en: 'What is the highlighted part?' },
  correct: { th: 'ถูกต้อง', en: 'Correct' }, wrong: { th: 'ยังไม่ใช่ คำตอบคือ', en: 'Not quite — it is' },
  done: { th: 'จบชุดคำถาม', en: 'End of quiz' }, clickHint: { th: 'คลิกชิ้นส่วนเพื่อดูรายละเอียด', en: 'Click a part for details' },
  labels: { th: 'ป้ายชื่อ', en: 'Labels' }, about: { th: 'รู้จักอุปกรณ์', en: 'About' }, whatif: { th: 'ลองสถานการณ์', en: 'What if' },
  prop: { th: 'สัดส่วนเทียบของจริง', en: 'Proportions against the real thing' }, propNote: { th: 'วัดจากโมเดลที่แสดงอยู่ ไม่ใช่ค่าที่พิมพ์ไว้', en: 'Measured on the model shown, not typed in' },
  flowNote: { th: 'อนุภาคแสดงเส้นทางการไหล ความเร็วเป็นเชิงภาพ', en: 'Particles show the flow path; speed is illustrative' },
};

export function createViewer(spec) {
  const params = new URLSearchParams(location.search);
  const embed = params.get('embed') === '1';
  const staticMode = params.get('static') === '1';
  const savedLang = (() => { try { return localStorage.getItem('eq3d.lang'); } catch (e) { return null; } })();
  let lang = ['th', 'en'].includes(params.get('lang')) ? params.get('lang') : (savedLang === 'en' ? 'en' : 'th');   // ?lang= > last choice > Thai
  function setLang(l) { lang = l; try { localStorage.setItem('eq3d.lang', l); } catch (e) {} refreshUI(); rerenderPanel(); }
  const L = o => (o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.en ?? o.th ?? ''));

  // ---------- DOM ----------
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  document.body.className = embed ? 'eq embed' : 'eq';
  const root = el('div', 'eq-root'); document.body.appendChild(root);
  const stage = el('div', 'eq-stage'); root.appendChild(stage);
  const head = el('div', 'eq-head'); stage.appendChild(head);
  const bar = el('div', 'eq-bar'); stage.appendChild(bar);
  const panel = el('div', 'eq-panel hidden'); root.appendChild(panel);
  const tagLayer = el('div', 'eq-tags'); stage.appendChild(tagLayer);
  const foot = el('div', 'eq-foot'); stage.appendChild(foot);
  const fpsBox = el('div', 'eq-fps hidden'); stage.appendChild(fpsBox);

  // ---------- three ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: staticMode });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  stage.insertBefore(renderer.domElement, head);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(spec.background ?? 0xf3f4f6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 12 });
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a8f99, 0.5));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = spec.floorY ?? 0; floor.receiveShadow = true; scene.add(floor);

  // ---------- cutaway ----------
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const capColor = new THREE.Color(spec.capColor ?? 0xb3312a);
  const cutOn = { value: 0 };   // hatch back faces only while the cutaway is on
  function prepMaterial(m) {
    m.side = THREE.DoubleSide; m.clippingPlanes = []; m.clipShadows = true;
    m.onBeforeCompile = sh => {
      sh.uniforms.capColor = { value: m.userData.capColor ? new THREE.Color(m.userData.capColor) : capColor };   // a material may set its own section colour
      sh.uniforms.cutOn = m.userData.noHatch ? { value: 0 } : cutOn;   // parts the plane does not cut get no hatch
      sh.fragmentShader = 'uniform vec3 capColor;\nuniform float cutOn;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
        `#include <dithering_fragment>
         if(!gl_FrontFacing && cutOn > 0.5){ float s = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 9.0));
           gl_FragColor = vec4(mix(capColor, vec3(0.97,0.93,0.9), s*0.55), 1.0); }`);
    };
    return m;
  }
  const mats = new Set();

  // ---------- parts ----------
  const model = new THREE.Group(); scene.add(model);
  const noHatchCache = new Map();    // one hatch-free copy per material, for parts the cut plane leaves whole
  function noHatchCopy(mt) {
    if (Array.isArray(mt)) return mt.map(noHatchCopy);
    if (!noHatchCache.has(mt)) { const c = mt.clone(); c.userData = { ...mt.userData, noHatch: true, prepped: false }; noHatchCache.set(mt, c); }
    return noHatchCache.get(mt);
  }
  const parts = new Map();          // id -> {def, obj, base, cur, target}
  for (const def of spec.parts) {
    let obj = def.build(THREE), spinner = null;
    if (def.spin) {                 // turn about the machine's shaft axis, not about the world origin
      const [ay, az] = spec.spinAxis ?? [0, 0];
      const inner = new THREE.Group(); inner.position.set(0, -ay, -az); inner.add(obj);
      spinner = new THREE.Group(); spinner.position.set(0, ay, az); spinner.add(inner);
      obj = new THREE.Group(); obj.add(spinner);
    }
    obj.userData.partId = def.id;
    obj.traverse(o => {
      if (o.isMesh) {
        if (def.noCut) o.material = noHatchCopy(o.material);
        o.castShadow = !def.noShadow && !o.userData.noShadow; o.receiveShadow = true; o.userData.partId = def.id;
        const arr = Array.isArray(o.material) ? o.material : [o.material];
        arr.forEach(m => { if (!m.userData.prepped) { prepMaterial(m); m.userData.prepped = true; mats.add(m); } });
      }
    });
    model.add(obj);
    parts.set(def.id, { def, obj, spinner, base: obj.position.clone(), off: new THREE.Vector3(), target: new THREE.Vector3() });
  }
  {                                  // fit sun, shadow area and floor to the model size (pump ~1.6 m, HX ~6.5 m)
    const bb = new THREE.Box3().setFromObject(model), c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()).length();
    const k = Math.max(1, size / 2.5), e = Math.max(2, size * 0.75);
    sun.position.set(c.x + 2 * k, c.y + 4 * k, c.z + 3 * k); sun.target.position.copy(c); scene.add(sun.target);
    Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 0.1, far: 12 * k }); sun.shadow.camera.updateProjectionMatrix();
    floor.scale.setScalar(Math.max(1, size / 4));
  }

  // ---------- state ----------
  const S = { playing: !staticMode, explode: 0, explodeTarget: 0, mode: 'view', cut: false, flow: false,
    selected: null, step: 0, quizIdx: 0, quizOrder: [], speed: 1, t: 0, showFps: false };

  const labels = createLabels({ THREE, spec, S, parts, model, camera, renderer, stage, cutPlane, params, embed, staticMode,
    L: o => L(o), select: id => select(id), changed: () => { frame({ keepDir: true, smooth: true }); refreshUI(); } });
  const whatif = createWhatIf({ spec, S, stage, api: () => api, L: o => L(o), lang: () => lang });
  // ---------- camera and layout ----------
  // The model is fitted into the free area: the stage minus the title, the toolbar, the footer and the label margins.
  let userMoved = false, tween = null;
  controls.addEventListener('start', () => { userMoved = true; tween = null; });
  function freeArea() {              // px from the top-left corner of the stage
    const W = stage.clientWidth, H = stage.clientHeight, st = stage.getBoundingClientRect(); let top = 8, bottom = H - 8;
    for (const e of [head, bar, foot]) {
      const r = e.getBoundingClientRect(); if (!r.height || !r.width) continue;
      if (r.top - st.top < H / 2) top = Math.max(top, r.bottom - st.top + 6); else bottom = Math.min(bottom, r.top - st.top - 6);
    }
    if (bottom - top < H * 0.3) { top = H * 0.1; bottom = H * 0.9; }   // very small embeds: let the bars overlap the model
    return { x0: 8, x1: W - 8, y0: top, y1: bottom };
  }
  function views() {                 // one viewport, or two while comparing
    const W = stage.clientWidth, H = stage.clientHeight, f = freeArea();
    if (!whatif.comparing()) { const m = labels.margins(W, H); return [{ x: 0, y: 0, w: W, h: H, free: { x0: f.x0 + m.x, x1: f.x1 - m.x, y0: f.y0 + m.y, y1: f.y1 - m.y } }]; }
    const pad = W < 700 ? 74 : 46, wide = !spec.whatIf.stack && (f.x1 - f.x0) > (f.y1 - f.y0) * (spec.whatIf.tall ? 0.7 : 1.25);      // side by side only when each half stays wide enough; a tall machine fits a narrow half, a long one (stack) needs the full width
    const cells = wide ? [[f.x0, f.y0, (f.x0 + f.x1) / 2, f.y1], [(f.x0 + f.x1) / 2, f.y0, f.x1, f.y1]] : [[f.x0, f.y0, f.x1, (f.y0 + f.y1) / 2], [f.x0, (f.y0 + f.y1) / 2, f.x1, f.y1]];
    return cells.map(([x0, y0, x1, y1]) => ({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, free: { x0: 4, x1: x1 - x0 - 4, y0: Math.min(pad, (y1 - y0) * 0.3), y1: y1 - y0 - 4 } }));
  }
  function setProjection(v) {        // shift the principal point to the middle of the free area
    camera.aspect = v.w / v.h;
    camera.setViewOffset(v.w, v.h, v.w / 2 - (v.free.x0 + v.free.x1) / 2, v.h / 2 - (v.free.y0 + v.free.y1) / 2, v.w, v.h);
  }
  function frame({ keepDir = false, smooth = false } = {}) {
    if (!stage.clientWidth || !stage.clientHeight) return;
    const focus = S.mode === 'whatif' ? spec.whatIf.focus : null;   // what-if zooms in on the parts where the effect shows
    if (focus && spec.whatIf.onFit) spec.whatIf.onFit(api);   // a spec that scales its parts per scenario shows the largest one while the view is fitted
    const pts = [], all = new THREE.Box3(), dEx = S.explodeTarget - S.explode;
    const fb = S.mode === 'field' ? spec.fieldSteps[S.step]?.frame : null;   // a field step may frame a box [[x0, y0, z0], [x1, y1, z1]] so that small moves on a tall item can be seen
    if (fb) { all.set(new THREE.Vector3(...fb[0]), new THREE.Vector3(...fb[1])); for (const x of [all.min.x, all.max.x]) for (const y of [all.min.y, all.max.y]) for (const z of [all.min.z, all.max.z]) pts.push(new THREE.Vector3(x, y, z)); }
    else for (const p of parts.values()) {
      const b = new THREE.Box3().setFromObject(p.obj); if (b.isEmpty()) continue;
      if (p.obj.visible === false || (focus && !focus.includes(p.def.id))) continue;
      b.translate(new THREE.Vector3(...(p.def.explode ?? [0, 0, 0])).multiplyScalar(dEx)); all.union(b);
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z));
    }
    const c = all.getCenter(new THREE.Vector3()), r = all.getSize(new THREE.Vector3()).length() * 0.5;
    const dir = keepDir ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(...(spec.viewDir ?? [0.9, 0.55, 1.2])).normalize();
    const v = views()[0], tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tx = tan * Math.max(60, v.free.x1 - v.free.x0) / v.h, ty = tan * Math.max(60, v.free.y1 - v.free.y0) / v.h;
    const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right);
    let a1 = -Infinity, a2 = Infinity, b1 = -Infinity, b2 = Infinity;
    for (const q of pts) { q.sub(c); const x = q.dot(right), y = q.dot(up), z = q.dot(dir);
      a1 = Math.max(a1, x + tx * z); a2 = Math.min(a2, x - tx * z); b1 = Math.max(b1, y + ty * z); b2 = Math.min(b2, y - ty * z); }
    const dist = Math.max((a1 - a2) / (2 * tx), (b1 - b2) / (2 * ty)) * 1.04;
    const tgt = c.clone().addScaledVector(right, (a1 + a2) / 2).addScaledVector(up, (b1 + b2) / 2), pos = tgt.clone().addScaledVector(dir, dist);
    camera.near = r / 50; camera.far = r * 40; setProjection(v);
    if (smooth && !staticMode) tween = { t: 0, p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: tgt };
    else { tween = null; camera.position.copy(pos); controls.target.copy(tgt); }
    controls.update(); if (!focus && !fb && S.explode < 1e-3 && S.explodeTarget < 1e-3) floor.position.y = all.min.y - 0.001;
    userMoved = false;
  }
  let sizeKey = '';
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    stage.classList.toggle('narrow', !embed && w < 900); stage.classList.toggle('short', !embed && h < 520);
    renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    setProjection(views()[0]); const k = w + 'x' + h;
    if (sizeKey && k !== sizeKey && !userMoved) frame({ keepDir: true });
    sizeKey = k; labels.touch();
  }
  new ResizeObserver(resize).observe(stage);

  // ---------- picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let downAt = null;
  renderer.domElement.addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const id = pick(e); if (S.mode === 'quiz') return quizAnswer(id, true); if (S.mode === 'whatif') return;
    if (id) select(id); else select(null);
  });
  renderer.domElement.addEventListener('pointermove', e => {
    const id = pick(e); hoverTag.textContent = id ? L(parts.get(id).def.name) : '';
    hoverTag.style.display = id && S.mode !== 'quiz' ? 'block' : 'none';
    const r = stage.getBoundingClientRect(); hoverTag.style.left = (e.clientX - r.left + 14) + 'px'; hoverTag.style.top = (e.clientY - r.top + 10) + 'px';
  });
  const hoverTag = el('div', 'eq-hover'); stage.appendChild(hoverTag);
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top, v = views().find(q => px >= q.x && px <= q.x + q.w && py >= q.y && py <= q.y + q.h); if (!v) return null;
    ndc.set((px - v.x) / v.w * 2 - 1, -((py - v.y) / v.h) * 2 + 1); setProjection(v);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(model, true).filter(h => h.object.visible && h.object.userData.partId &&
      (!S.cut || cutPlane.distanceToPoint(h.point) >= -1e-4 || parts.get(h.object.userData.partId).def.noCut));
    return hits.length ? hits[0].object.userData.partId : null;
  }
  const hl = new THREE.Color(0xf59e0b);
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.18, depthWrite: false });
  function setGhost(ids) {
    for (const [id, p] of parts) p.obj.traverse(o => {
      if (!o.isMesh) return; const ghost = ids && ids.length && !ids.includes(id);
      if (ghost && !o.userData.ghosted) { o.userData.preGhost = o.material; o.material = ghostMat; o.userData.ghosted = true; o.castShadow = false; }
      if (!ghost && o.userData.ghosted) { o.material = o.userData.preGhost; o.userData.ghosted = false; o.castShadow = !parts.get(o.userData.partId)?.def.noShadow && !o.userData.noShadow; }
    });
  }
  function setHighlight(ids) {
    setGhost(null);
    for (const [id, p] of parts) p.obj.traverse(o => {
      if (!o.isMesh) return; const on = ids.includes(id);
      if (on && !o.userData.hlMat && o.material.emissive) { o.userData.baseMat = o.material; o.material = o.material.clone(); o.material.emissive = hl; o.material.emissiveIntensity = 0.45; o.material.onBeforeCompile = o.userData.baseMat.onBeforeCompile; o.material.clippingPlanes = o.userData.baseMat.clippingPlanes; o.userData.hlMat = o.material; }
      if (!on && o.userData.hlMat) { o.material = o.userData.baseMat; o.userData.hlMat = null; }
    });
  }

  // ---------- UI ----------
  const btns = {};
  function button(key, fn, cls = '') { const b = el('button', 'eq-btn ' + cls); b.onclick = fn; bar.appendChild(b); btns[key] = b; return b; }
  if (spec.about) button('about', () => S.mode === 'about' ? exitMode() : enterAbout());
  button('play', () => { S.playing = !S.playing; refreshUI(); }, 'primary');
  button('explode', () => { if (S.mode === 'field' || S.mode === 'whatif') exitMode(); S.explodeTarget = S.explodeTarget > 0.5 ? 0 : 1; if (!userMoved) frame({ keepDir: true, smooth: true }); refreshUI(); });
  button('field', () => S.mode === 'field' ? exitMode() : enterField());
  button('cut', () => { S.cut = !S.cut; applyCut(); refreshUI(); });
  if (spec.flowPaths) button('flow', () => { S.flow = !S.flow; flowGroup.visible = S.flow; refreshUI(); });
  if (spec.whatIf) button('whatif', () => S.mode === 'whatif' ? exitMode() : whatif.enter());
  if (spec.perf) button('perf', () => S.mode === 'perf' ? exitMode() : enterPerf());
  if (spec.faults) button('faults', () => S.mode === 'faults' ? exitMode() : enterFaults());
  if (spec.quiz) button('quiz', () => S.mode === 'quiz' ? exitMode() : enterQuiz());
  if (!embed) button('labels', () => labels.toggle());
  button('tools', () => toolsMenu.classList.toggle('hidden'));
  const langSeg = el('div', 'eq-seg'); langSeg.setAttribute('role', 'group'); langSeg.title = 'Language / ภาษา';
  const langBtns = { th: el('button', 'eq-seg-b'), en: el('button', 'eq-seg-b') };
  langBtns.th.textContent = 'TH'; langBtns.en.textContent = 'EN';
  for (const k of ['th', 'en']) { langBtns[k].onclick = () => setLang(k); langSeg.appendChild(langBtns[k]); }
  bar.appendChild(langSeg);
  const toolsMenu = el('div', 'eq-menu hidden'); stage.appendChild(toolsMenu);
  menuItem('parts', () => enterParts()); menuItem('refs', () => enterRefs());
  if (embed) menuItem('labels', () => labels.toggle());
  menuItem('reset', () => frame()); menuItem('fps', () => { S.showFps = !S.showFps; fpsBox.classList.toggle('hidden', !S.showFps); });
  function menuItem(k, fn) { const b = el('button', 'eq-mi'); b.dataset.k = k; b.onclick = () => { toolsMenu.classList.add('hidden'); fn(); }; toolsMenu.appendChild(b); }
  const slider = el('input', 'eq-slider'); Object.assign(slider, { type: 'range', min: 0, max: 1, step: 0.01, value: 0 });
  slider.oninput = () => { if (S.mode === 'field' || S.mode === 'whatif') exitMode(); S.explodeTarget = S.explode = +slider.value; };
  foot.appendChild(slider);
  const hint = el('div', 'eq-hint'); foot.appendChild(hint);

  function refreshUI() {
    head.innerHTML = `<div class="eq-kicker">${L(spec.kicker)}</div><h1>${L(spec.title)}</h1><div class="eq-sub">${L(spec.subtitle)}</div>`;
    btns.play.textContent = S.playing ? '■ ' + L(UI.stop) : '▶ ' + L(UI.play);
    btns.explode.textContent = '⇆ ' + (S.explodeTarget > 0.5 ? L(UI.assemble) : L(UI.explode));
    btns.field.textContent = L(UI.field); btns.cut.textContent = L(UI.cut);
    if (btns.flow) btns.flow.textContent = L(UI.flow); if (btns.perf) btns.perf.textContent = L(UI.perf);
    if (btns.faults) btns.faults.textContent = L(UI.faults); if (btns.quiz) btns.quiz.textContent = L(UI.quiz);
    if (btns.about) btns.about.textContent = 'ⓘ ' + L(UI.about);
    if (btns.whatif) btns.whatif.textContent = L(UI.whatif); if (btns.labels) btns.labels.textContent = L(UI.labels);
    btns.tools.textContent = '☰ ' + L(UI.tools); for (const k of ['th', 'en']) { langBtns[k].classList.toggle('on', lang === k); langBtns[k].setAttribute('aria-pressed', lang === k); }
    for (const [k, b] of Object.entries(btns)) b.classList.toggle('on',
      (k === 'field' && S.mode === 'field') || (k === 'cut' && S.cut) || (k === 'flow' && S.flow) ||
      (k === 'labels' && labels.on()) || (k === 'whatif' && S.mode === 'whatif') || (k === 'about' && S.mode === 'about') || (k === 'perf' && S.mode === 'perf') || (k === 'faults' && S.mode === 'faults') || (k === 'quiz' && S.mode === 'quiz'));
    toolsMenu.querySelectorAll('.eq-mi').forEach(b => b.textContent = L(UI[b.dataset.k]));
    const locked = S.mode === 'field'; btns.play.disabled = locked; if (btns.flow) btns.flow.disabled = locked;   // locked out: nothing runs
    hint.textContent = S.flow && !locked ? L(UI.flowNote) : L(UI.clickHint);
    document.documentElement.lang = lang; labels.touch();
  }

  // ---------- panel modes ----------
  let panelRender = null;
  function openPanel(fn) { const was = panel.classList.contains('hidden'); panelRender = fn; panel.classList.remove('hidden'); rerenderPanel(); resize(); if (was) frame(); }
  function rerenderPanel() { if (panelRender) { panel.innerHTML = ''; const x = el('button', 'eq-x'); x.textContent = '×'; x.title = L(UI.close); x.onclick = () => exitMode(); panel.appendChild(x); panelRender(panel); } }
  function leavePerf() { whatif.leave(); if (S.mode === 'perf') { if (spec.perf.onClose) spec.perf.onClose(api); S.mode = 'view'; } }   // any way out of Performance resets its live state
  function leaveField() { if (stepFrameKey !== 'null') setTimeout(() => { if (S.mode !== 'field') frame({ smooth: true }); }, 0); stepFrameKey = 'null'; for (const id of stepHidden) parts.get(id).obj.visible = true; stepHidden = []; leavePerf(); if (S.mode === 'field') { S.step = 0; for (const p of parts.values()) p.target.set(0, 0, 0); lotoTag.visible = false; S.mode = 'view'; if (spec.onStep) spec.onStep(api, -1, null); } }
  function exitMode() {
    leaveField();
    S.mode = 'view'; S.selected = null; setHighlight([]); setGhost(null); S.faultCav = false; panelRender = null; panel.classList.add('hidden'); resize(); frame(); refreshUI();
  }
  function select(id) {
    if (id) leaveField();
    if (S.mode !== 'view' && S.mode !== 'parts') { if (!id) return; S.mode = 'view'; }
    S.selected = id; setHighlight(id ? [id] : []);
    if (!id) { if (S.mode === 'view') { panelRender = null; panel.classList.add('hidden'); resize(); } return; }
    S.mode = 'view'; openPanel(p => partCard(p, id)); refreshUI();
  }
  function srcLine(r) { return r ? `<div class="eq-src">${L(UI.ref)}: ${r === 'visual' ? L(UI.visual) : L(r)}</div>` : ''; }
  function partCard(p, id) {
    const d = parts.get(id).def;
    p.insertAdjacentHTML('beforeend', `<h2>${L(d.name)}</h2>${d.tag ? `<div class="eq-tagno">${d.tag}</div>` : ''}
      <h3>${L(UI.func)}</h3><p>${L(d.func)}</p>${srcLine(d.funcRef)}
      ${d.material ? `<h3>${L(UI.material)}</h3><p>${L(d.material)}</p>${srcLine(d.materialRef)}` : ''}
      ${d.note ? `<p class="eq-note">${L(d.note)}</p>` : ''}${srcLine(d.dimRef ?? 'visual')}`);
  }
  function enterParts() {
    leaveField(); setHighlight([]); setGhost(null); S.mode = 'parts'; openPanel(p => {
      p.insertAdjacentHTML('beforeend', `<h2>${L(UI.parts)}</h2>`); const ul = el('div', 'eq-list');
      for (const [id, x] of parts) { const b = el('button', 'eq-li'); b.textContent = (x.def.tag ? x.def.tag + ' · ' : '') + L(x.def.name); b.onclick = () => select(id); ul.appendChild(b); }
      p.appendChild(ul);
    }); refreshUI();
  }
  // proportions: every ratio or length is measured on the drawn meshes and set against a cited real value
  function measureProportions() {
    const size = key => { const [id, sub] = key.split('/'); const p = parts.get(id); if (!p) throw new Error('proportions: no part ' + id);   // 'part' or 'part/meshName'
      const keep = p.obj.position.clone(); p.obj.position.copy(p.base); p.obj.updateMatrixWorld(true);
      const tgt = sub ? p.obj.getObjectByName(sub) : p.obj; if (!tgt) throw new Error('proportions: no mesh ' + key); const b = new THREE.Box3().setFromObject(tgt, true); p.obj.position.copy(keep); p.obj.updateMatrixWorld(true);
      const s = b.getSize(new THREE.Vector3()); return { x: s.x, y: s.y, z: s.z, min: b.min, max: b.max }; };
    return (spec.proportions ?? []).map(q => { const v = q.measure(size); const [lo, hi] = q.min != null ? [q.min, Infinity] : q.range ?? [q.real * (1 - (q.tol ?? 0.03)), q.real * (1 + (q.tol ?? 0.03))];
      return { id: q.id, name: q.name, unit: q.unit ?? '', value: v, lo, hi, real: q.real, ref: q.ref, pass: v >= lo - 1e-9 && v <= hi + 1e-9 }; });
  }
  function propTable() {
    const f = (v, u) => u === 'mm' ? (v * 1000).toFixed(0) + ' mm' : v.toFixed(2);
    return `<h3>${L(UI.prop)}</h3><p class="eq-src">${L(UI.propNote)}</p><table class="eq-kv">${measureProportions().map(q => `<tr><td>${L(q.name)}<div class="eq-src">${L(q.ref)}</div></td>
      <td>${f(q.value, q.unit)}<br><small>${q.real != null ? f(q.real, q.unit) : isFinite(q.hi) ? f(q.lo, q.unit) + '–' + f(q.hi, q.unit) : '≥ ' + f(q.lo, q.unit)}</small><br><span class="eq-badge ${q.pass ? 'b-ok' : 'b-bad'}">${q.pass ? 'PASS' : 'FAIL'}</span></td></tr>`).join('')}</table>`;
  }
  function enterAbout(open) {
    leaveField(); setHighlight([]); setGhost(null); S.selected = null; S.mode = 'about';
    openPanel(p => renderAbout(p, { spec, L, srcLine, open, go: k => ({ faults: enterFaults, field: enterField, perf: enterPerf, whatif: () => whatif.enter() }[k])() })); refreshUI();
  }
  function enterRefs() {
    leaveField(); setHighlight([]); setGhost(null); S.mode = 'refs'; openPanel(p => {
      p.insertAdjacentHTML('beforeend', `<h2>${L(UI.refs)}</h2><ol class="eq-refs">${spec.refs.map(r => `<li>${r}</li>`).join('')}</ol>`);
      if (spec.proportions) p.insertAdjacentHTML('beforeend', propTable());
    }); refreshUI();
  }

  // field disassembly (real work order, with isolation / LOTO first)
  const lotoSpots = spec.lotoAt ? (Array.isArray(spec.lotoAt[0]) ? spec.lotoAt : [spec.lotoAt]) : [];
  const lotoTags = lotoSpots.map(p => { const t = makeLotoTag(); t.position.set(p[0], p[1], p[2]); t.userData = { base: new THREE.Vector3(p[0], p[1], p[2]), part: p[3] }; t.visible = false; scene.add(t); return t; });   // optional 4th entry: part id the tag hangs on
  const lotoTag = { set visible(v) { lotoTags.forEach((t, i) => { t.visible = Array.isArray(v) ? v.includes(i) : v; }); }, get visible() { return lotoTags.some(t => t.visible); }, position: { set() {} } };   // one tag per isolation point; a step may give loto: [indexes] when only some are locked yet
  function enterField() {
    leavePerf(); S.explodeTarget = 0; S.mode = 'field'; S.step = 0; applyStep(); openPanel(fieldPanel); refreshUI();
  }
  let stepFrameKey = 'null', stepHidden = [];   // a field step may frame a box (frame) and hide parts that stand in the way (hide)
  function applyStep() {
    for (const p of parts.values()) p.target.set(0, 0, 0);
    let loto = false; const hlIds = [];
    for (let i = 0; i <= S.step; i++) {
      const st = spec.fieldSteps[i];
      if (st.reset) for (const p of parts.values()) p.target.set(0, 0, 0);   // e.g. 'reassembled'
      for (const id of st.resetParts ?? []) parts.get(id).target.set(0, 0, 0);   // put back only these parts
      if (st.loto) loto = st.loto; if (st.lotoOff) loto = false;
      for (const m of st.moves ?? []) for (const id of m.parts) parts.get(id).target.add(new THREE.Vector3(...m.by));
      if (i === S.step) hlIds.push(...(st.highlight ?? []), ...(st.moves ?? []).flatMap(m => m.parts));
    }
    setHighlight(hlIds); lotoTag.visible = loto;
    if (spec.onStep) spec.onStep(api, S.step, spec.fieldSteps[S.step]);   // equipment hook, e.g. drain the liquid
    for (const id of stepHidden) parts.get(id).obj.visible = true; stepHidden = (spec.fieldSteps[S.step].hide ?? []).filter(id => parts.has(id)); for (const id of stepHidden) parts.get(id).obj.visible = false;
    const fk = JSON.stringify(spec.fieldSteps[S.step].frame ?? null); if (fk !== stepFrameKey) { stepFrameKey = fk; frame({ smooth: true }); }
    // tags are placed once at their isolation points
  }
  function fieldPanel(p) {
    const st = spec.fieldSteps[S.step], n = spec.fieldSteps.length;
    p.insertAdjacentHTML('beforeend', `<h2>${L(UI.field)}</h2><div class="eq-steps">${L(UI.step)} ${S.step + 1} / ${n}</div>${spec.fieldNote ? `<div class="eq-src">${L(spec.fieldNote)}</div>` : ''}
      <h3>${L(st.title)}</h3><p>${L(st.text)}</p>${srcLine(st.ref)}`);
    const nav = el('div', 'eq-nav'); const b1 = el('button', 'eq-btn'), b2 = el('button', 'eq-btn primary');
    b1.textContent = '◀ ' + L(UI.prev); b2.textContent = L(UI.next) + ' ▶'; b1.disabled = S.step === 0; b2.disabled = S.step === n - 1;
    b1.onclick = () => { S.step--; applyStep(); rerenderPanel(); }; b2.onclick = () => { S.step++; applyStep(); rerenderPanel(); };
    nav.append(b1, b2); p.appendChild(nav);
  }

  // performance panel (equipment-specific, live calculation)
  function enterPerf() { leaveField(); setHighlight([]); setGhost(null); S.mode = 'perf'; openPanel(p => spec.perf.render(p, api)); refreshUI(); }
  function enterFaults() {
    leaveField(); S.mode = 'faults'; let cur = 0;
    openPanel(function fp(p) {
      const f = spec.faults[cur];
      p.insertAdjacentHTML('beforeend', `<h2>${L(UI.faults)}</h2>`);
      const tabs = el('div', 'eq-tabs'); spec.faults.forEach((x, i) => { const b = el('button', 'eq-tab' + (i === cur ? ' on' : '')); b.textContent = L(x.title); b.onclick = () => { cur = i; rerenderPanel(); }; tabs.appendChild(b); });
      p.appendChild(tabs);
      p.insertAdjacentHTML('beforeend', `<h3>${L(f.title)}</h3><p><b>${lang === 'th' ? 'อาการ' : 'Symptom'}:</b> ${L(f.symptom)}</p>
        <p><b>${lang === 'th' ? 'สาเหตุ' : 'Cause'}:</b> ${L(f.cause)}</p><p><b>${lang === 'th' ? 'แก้ไข' : 'Remedy'}:</b> ${L(f.remedy)}</p>${srcLine(f.ref)}`);
      setHighlight(f.parts ?? []); setGhost(f.parts ?? []); if (f.onShow) f.onShow(api);
    }); refreshUI();
  }
  // quiz: identify the highlighted part
  function enterQuiz() {
    leaveField(); setHighlight([]); setGhost(null); S.mode = 'quiz'; S.quizIdx = 0; S.quizScore = 0; S.quizOrder = shuffle(spec.quiz.slice()); S.quizAnswered = false; openPanel(quizPanel); refreshUI();
  }
  function quizPanel(p) {
    p.insertAdjacentHTML('beforeend', `<h2>${L(UI.quiz)}</h2>`);
    if (S.quizIdx >= S.quizOrder.length) { setHighlight([]); p.insertAdjacentHTML('beforeend', `<p>${L(UI.done)}</p>`); return; }
    const q = S.quizOrder[S.quizIdx]; setHighlight([q.part]); setGhost([q.part]);
    p.insertAdjacentHTML('beforeend', `<div class="eq-steps">${S.quizIdx + 1} / ${S.quizOrder.length}</div><h3>${L(UI.quizQ)}</h3>`);
    if (!q.opts) q.opts = shuffle([q.part, ...q.distractors]);
    const box = el('div', 'eq-list');
    for (const id of q.opts) { const b = el('button', 'eq-li'); b.dataset.id = id; b.textContent = L(parts.get(id).def.name); b.onclick = () => quizAnswer(id); box.appendChild(b); }
    p.appendChild(box); const fb = el('div', 'eq-fb'); p.appendChild(fb);
  }
  function quizAnswer(id) {
    if (S.mode !== 'quiz' || S.quizAnswered || !id || S.quizIdx >= S.quizOrder.length) return;
    const q = S.quizOrder[S.quizIdx]; S.quizAnswered = true; const ok = id === q.part; if (ok) S.quizScore++;
    panel.querySelectorAll('.eq-li').forEach(b => { b.disabled = true; if (b.dataset.id === q.part) b.classList.add('ok'); else if (b.dataset.id === id) b.classList.add('bad'); });
    const fb = panel.querySelector('.eq-fb');
    fb.innerHTML = `<p><b>${ok ? L(UI.correct) : L(UI.wrong) + ' ' + L(parts.get(q.part).def.name)}</b></p><p>${L(q.why)}</p>`;
    const nb = el('button', 'eq-btn primary'); nb.textContent = L(UI.next) + ' ▶';
    nb.onclick = () => { S.quizIdx++; S.quizAnswered = false; rerenderPanel(); }; fb.appendChild(nb);
  }

  function applyCut() {
    cutOn.value = S.cut ? 1 : 0;
    for (const m of mats) m.clippingPlanes = S.cut ? [cutPlane] : [];
    for (const p of parts.values()) if (p.def.noCut) p.obj.traverse(o => { if (o.isMesh) { const m = o.material; m.clippingPlanes = []; if (o.userData.hlMat) o.userData.baseMat.clippingPlanes = []; if (o.userData.ghosted) o.userData.preGhost.clippingPlanes = []; } });   // also the material under a highlight or a ghost
    for (const p of parts.values()) p.obj.traverse(o => { if (o.isMesh && o.userData.hlMat) o.material.clippingPlanes = S.cut && !p.def.noCut ? [cutPlane] : []; });
  }

  // ---------- flow particles ----------
  const flowGroup = new THREE.Group(); flowGroup.visible = false; scene.add(flowGroup);
  const flowCurves = (spec.flowPaths ?? []).map(fp => ({ curve: new THREE.CatmullRomCurve3(fp.pts.map(v => new THREE.Vector3(...v))), color: fp.color, n: fp.n ?? 60, wi: fp.wi }));   // wi(point): where the path is drawn in What if
  const flowMeshes = flowCurves.map(fc => {
    const g = new THREE.SphereGeometry(spec.particleR ?? 0.006, 8, 6);
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: fc.color, transparent: true, opacity: 0.85, depthTest: false }), fc.n);
    m.renderOrder = 5; flowGroup.add(m); return m;
  });
  const dummy = new THREE.Object3D();
  function placeFlow(phase) {
    flowCurves.forEach((fc, k) => {
      const m = flowMeshes[k];
      for (let i = 0; i < fc.n; i++) { const u = ((i / fc.n) + phase) % 1; dummy.position.copy(fc.curve.getPointAt(u)); if (fc.wi && S.mode === 'whatif' && !fc.wi(dummy.position)) dummy.position.y = -99; dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
      m.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- loop ----------
  let last = performance.now(), fpsAcc = 0, fpsN = 0;
  function tick(now) {
    if (!staticMode) requestAnimationFrame(tick);   // first, so that one failed frame cannot stop the loop
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;   // the first frame can carry a time stamp from before the page was built
    update(dt); draw();
    fpsAcc += dt; fpsN++; if (fpsAcc > 0.5 && S.showFps) { const i = renderer.info.render; fpsBox.textContent = `${(fpsN / fpsAcc).toFixed(0)} fps · ${i.triangles.toLocaleString()} tris · ${i.calls} calls`; fpsAcc = 0; fpsN = 0; }
  }
  function draw() {
    const vs = views();
    if (S.mode !== 'whatif') { setProjection(vs[0]); renderer.render(scene, camera); labels.update(vs[0]); return; }
    const W = stage.clientWidth, H = stage.clientHeight, two = vs.length > 1;
    if (two) { renderer.setViewport(0, 0, W, H); renderer.setScissorTest(false); renderer.setClearColor(scene.background, 1); renderer.clear(); renderer.setScissorTest(true); }
    vs.forEach((v, i) => {
      setProjection(v); whatif.show(i); setProjection(v);   // the shape of this view first, so that a spec can place its own labels to fit
      if (two) { renderer.setViewport(v.x, H - v.y - v.h, v.w, v.h); renderer.setScissor(v.x, H - v.y - v.h, v.w, v.h); renderer.shadowMap.autoUpdate = i === 0 || !!spec.whatIf.onFit; }
      renderer.render(scene, camera);
    });
    renderer.shadowMap.autoUpdate = true;
    if (two) { renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); }
    whatif.place(vs); setProjection(vs[0]); labels.update(two ? null : vs[0]);
  }
  function update(dt) {
    if (tween) { tween.t = Math.min(1, tween.t + dt / 0.55); const k = 1 - (1 - tween.t) ** 3; camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.q0, tween.q1, k); if (tween.t >= 1) tween = null; }
    if (S.playing) S.t += dt;
    S.explode += (S.explodeTarget - S.explode) * Math.min(1, dt * 6); if (Math.abs(S.explode - S.explodeTarget) < 1e-3) S.explode = S.explodeTarget;
    if (document.activeElement !== slider) slider.value = S.explode;
    for (const p of parts.values()) {
      const ex = new THREE.Vector3(...(p.def.explode ?? [0, 0, 0])).multiplyScalar(S.explode);
      p.off.lerp(p.target, Math.min(1, dt * 5));
      p.obj.position.copy(p.base).add(ex).add(p.off);
      if (p.def.spin && S.playing && S.mode !== 'field' && S.mode !== 'whatif') p.spinner.rotation.x += dt * 6 * S.speed * (S.explode < 0.05 ? 1 : 0.15); // locked out in field mode: nothing turns
    }
    for (const t of lotoTags) if (t.visible && t.userData.part && parts.has(t.userData.part)) t.position.copy(t.userData.base).add(parts.get(t.userData.part).off);
    flowGroup.visible = S.flow && S.mode !== 'field';   // no flow while locked out
    if (S.mode === 'whatif') whatif.advance(dt);
    else { if (flowGroup.visible) placeFlow(S.t * 0.12 * (S.flowRate ?? 1)); if (spec.onFrame) spec.onFrame(api, dt); }
    controls.update();
  }

  const api = { THREE, scene, model, parts, camera, controls, renderer, S, L, get lang() { return lang; }, drawChart, rerenderPanel, setHighlight,
    setSpeed: s => { S.speed = s; }, setFlowRate: r => { S.flowRate = r; },
    renderOnce: (n = 1) => { for (let i = 0; i < n; i++) { update(1 / 30); draw(); } },
    info: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, parts: parts.size, lang }),
    measureProportions, placeFlow, el, whatif, labels, stage, panel, openPanel, refreshUI, frame, resize, views, leaveField, srcLine, setGhost,
    ui: { enterWhatIf: (a, b) => whatif.enter(a, b), setLabels: v => labels.toggle(v), enterField, enterPerf, enterFaults, enterQuiz, enterParts, enterRefs, enterAbout, exitMode, select, setStep: i => { S.step = i; applyStep(); rerenderPanel(); },
      setExplode: v => { S.explode = S.explodeTarget = v; refreshUI(); if (!userMoved) { update(0); frame({ keepDir: true }); } }, setCut: v => { S.cut = v; applyCut(); refreshUI(); }, setFlow: v => { S.flow = v; flowGroup.visible = v; refreshUI(); },
      setLang, quizAnswer, frame },
    testPoints: spec.testPoints, specId: spec.id };
  window.__eq = api;
  refreshUI(); resize(); frame(); if (spec.init) spec.init(api);
  {                                  // deep link for decks: ?start=cut|flow|explode|field|whatif|perf|faults|quiz|parts (whatif takes &case=ID and &vs=ID; + optional &step=N for field)
    const st = params.get('start'), ui = api.ui;
    const go = { cut: () => ui.setCut(true), flow: () => { ui.setCut(true); ui.setFlow(true); }, explode: () => ui.setExplode(1),
      field: () => { ui.enterField(); const n = parseInt(params.get('step') || '1', 10); if (n > 1) ui.setStep(Math.min(n, spec.fieldSteps.length) - 1); },
      perf: () => spec.perf && ui.enterPerf(), faults: () => spec.faults && ui.enterFaults(), quiz: () => spec.quiz && ui.enterQuiz(), whatif: () => spec.whatIf && whatif.enter(params.get('case'), params.get('vs')), parts: () => ui.enterParts(), about: () => spec.about && ui.enterAbout(params.get('sec')) }[st];
    if (go) go();
  }
  if (!staticMode) requestAnimationFrame(tick); else api.renderOnce(2);
  return api;

  function makeLotoTag() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#dc2626'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
    g.fillText('DANGER', 128, 52); g.font = 'bold 28px sans-serif'; g.fillText('LOCKED OUT', 128, 96);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(0.16 * (spec.lotoScale ?? 1), 0.08 * (spec.lotoScale ?? 1), 1); s.renderOrder = 9; return s;
  }
}

function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
