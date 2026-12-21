/* Equipment3D deck loader (MIT). Paste once into a deck, after the slides.
   Each placeholder:  <div class="eq3d-embed" data-eq="pump" data-start="cut" data-lang="th"><img class="eq3d-still" src="data:..."></div>
   The deck must sit in the same folder as the "equipment3d/" folder (override with window.EQ3D_BASE before this script).
   - Loads equipment3d/manifest.js with a <script> tag: its onerror fires for a missing file both from file:// and http(s).
   - If the folder or the item is missing, the still image stays and a short note says why.
   - The iframe is created only while its slide is active (class "active" on the closest .slide) and removed when the slide is left,
     so a deck with several viewers never holds more than one WebGL context. Without a .slide parent it mounts when scrolled into view. */
(function () {
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', arguments.callee); return; }   // works wherever the script is pasted
  var BASE = window.EQ3D_BASE || 'equipment3d/';
  if (window.__eq3dLoaderRan) return; window.__eq3dLoaderRan = true;
  var TXT = {
    th: { missing: 'ไม่พบโฟลเดอร์ equipment3d ข้างไฟล์เด็คนี้ จึงแสดงภาพนิ่งแทน วางโฟลเดอร์ equipment3d ไว้ในโฟลเดอร์เดียวกับเด็คเพื่อใช้โมเดล 3 มิติ',
          noitem: 'โฟลเดอร์ equipment3d ไม่มีโมเดลนี้ ตรวจชื่อใน data-eq หรือคัดลอกโฟลเดอร์ equipment3d รุ่นใหม่มาวาง (', open: 'เปิดเต็มจอ ↗', loading: 'กำลังโหลดโมเดล 3 มิติ…' },
    en: { missing: 'The equipment3d folder is not next to this deck, so a still image is shown. Put the equipment3d folder in the same folder as the deck to use the 3D model.',
          noitem: 'The equipment3d folder does not contain this model: check data-eq, or copy a newer equipment3d folder (key: ', open: 'Open full screen ↗', loading: 'Loading the 3D model…' }
  };
  var CSS = '.eq3d-embed{position:relative;background:#f3f4f6;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden}' +
    '.eq3d-embed>img.eq3d-still{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}' +
    '.eq3d-embed>iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
    '.eq3d-note{position:absolute;left:0;right:0;bottom:0;padding:8px 12px;background:rgba(17,24,39,.78);color:#fff;font-size:14px;line-height:1.4}' +
    '.eq3d-open{position:absolute;left:8px;top:8px;z-index:2;background:#fff;border:1px solid #e5e7eb;border-radius:6px;padding:3px 8px;font-size:13px;color:#111827;text-decoration:none}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  var boxes = [].slice.call(document.querySelectorAll('.eq3d-embed'));
  if (!boxes.length) return;
  function L(b) { return TXT[b.getAttribute('data-lang') === 'en' ? 'en' : 'th']; }
  function note(b, msg) { var n = b.querySelector('.eq3d-note'); if (!n) { n = document.createElement('div'); n.className = 'eq3d-note'; b.appendChild(n); } n.textContent = msg; }
  function url(b, item) {
    var q = ['embed=1', 'lang=' + (b.getAttribute('data-lang') === 'en' ? 'en' : 'th')];
    if (b.getAttribute('data-start')) q.push('start=' + encodeURIComponent(b.getAttribute('data-start')));
    if (b.getAttribute('data-step')) q.push('step=' + encodeURIComponent(b.getAttribute('data-step')));
    return BASE + item.file + '?' + q.join('&');
  }
  function mount(b, item) {
    if (b.querySelector('iframe')) return;
    var f = document.createElement('iframe'); f.src = url(b, item); f.title = item.title ? item.title.en : item.key;
    f.setAttribute('allow', 'fullscreen'); f.setAttribute('loading', 'eager'); b.appendChild(f);
    var n = b.querySelector('.eq3d-note'); if (n) n.remove();
  }
  function unmount(b) { var f = b.querySelector('iframe'); if (f) { f.src = 'about:blank'; f.remove(); } }
  function wire(b, item) {
    var n0 = b.querySelector('.eq3d-note'); if (n0) n0.remove();
    var a = document.createElement('a'); a.className = 'eq3d-open'; a.href = url(b, item).replace('embed=1&', '');   // same lang/start/step, full toolbar
    a.target = '_blank'; a.rel = 'noopener'; a.textContent = L(b).open; b.appendChild(a);
    var slide = b.closest('.slide');
    if (slide) {
      var sync = function () { slide.classList.contains('active') ? mount(b, item) : unmount(b); };
      new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class'] }); sync();
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? mount(b, item) : unmount(b); }); }, { threshold: 0.2 }).observe(b);
    } else mount(b, item);
  }
  function ready() {
    var M = window.EQ3D_MANIFEST, items = {};
    (M && M.items || []).forEach(function (it) { items[it.key] = it; });
    boxes.forEach(function (b) {
      var key = b.getAttribute('data-eq'), it = items[key];
      if (it) wire(b, it); else note(b, L(b).noitem + key + ')');
    });
  }
  boxes.forEach(function (b) { note(b, L(b).loading); });
  var s = document.createElement('script'); s.src = BASE + 'manifest.js';
  s.onload = ready; s.onerror = function () { boxes.forEach(function (b) { note(b, L(b).missing); }); };
  document.head.appendChild(s);
})();
