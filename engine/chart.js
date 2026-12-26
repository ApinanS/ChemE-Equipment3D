// Minimal canvas chart for live performance curves (no dependencies)
export function drawChart(canvas, o) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth || 320, H = canvas.clientHeight || 220;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const m = { l: o.ml ?? (ticks(o.y).some(v => fmt(v).length > 5) ? 64 : ticks(o.y).some(v => fmt(v).length > 3) ? 52 : 44), r: o.y2 ? (ticks(o.y2).some(v => fmt(v).length > 5) ? 66 : ticks(o.y2).some(v => fmt(v).length > 3) ? 54 : 44) : o.mr ?? 12, t: 24, b: 34 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const X = x => m.l + (x - o.x[0]) / (o.x[1] - o.x[0]) * pw;
  const Y = (y, ax = o.y) => m.t + ph - (y - ax[0]) / (ax[1] - ax[0]) * ph;
  g.font = '11px system-ui, sans-serif'; g.fillStyle = '#4b5563'; g.strokeStyle = '#e5e7eb'; g.lineWidth = 1;
  for (const b of o.bands ?? []) { g.fillStyle = b.color; g.fillRect(X(b.x0), m.t, X(b.x1) - X(b.x0), ph); if (b.label) { g.fillStyle = '#047857'; g.fillText(b.label, X(b.x0) + 3, m.t + 11); } }
  g.fillStyle = '#4b5563';
  for (const v of ticks(o.x)) { g.beginPath(); g.moveTo(X(v), m.t); g.lineTo(X(v), m.t + ph); g.stroke(); g.textAlign = 'center'; g.fillText(fmt(v), X(v), m.t + ph + 14); }
  for (const v of ticks(o.y)) { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + pw, Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(fmt(v), m.l - 5, Y(v) + 4); }
  if (o.y2) for (const v of ticks(o.y2)) { g.textAlign = 'left'; g.fillText(fmt(v), m.l + pw + 5, Y(v, o.y2) + 4); }
  g.strokeStyle = '#9ca3af'; g.strokeRect(m.l, m.t, pw, ph);
  g.textAlign = 'center'; g.fillStyle = '#111827'; g.fillText(o.xLabel ?? '', m.l + pw / 2, H - 4);
  g.save(); g.translate(11, m.t + ph / 2); g.rotate(-Math.PI / 2); g.fillText(o.yLabel ?? '', 0, 0); g.restore();
  if (o.y2Label) { g.save(); g.translate(W - 12, m.t + ph / 2); g.rotate(Math.PI / 2); g.fillText(o.y2Label, 0, 0); g.restore(); }
  g.save(); g.beginPath(); g.rect(m.l, m.t, pw, ph); g.clip();
  for (const s of o.series ?? []) {
    const ax = s.axis === 2 ? o.y2 : o.y; g.strokeStyle = s.color; g.lineWidth = s.width ?? 2; g.setLineDash(s.dash ?? []);
    g.beginPath(); let pen = false;
    for (const [x, y] of s.pts) { if (y == null || !isFinite(y)) { pen = false; continue; } pen ? g.lineTo(X(x), Y(y, ax)) : g.moveTo(X(x), Y(y, ax)); pen = true; }
    g.stroke(); g.setLineDash([]);
  }
  for (const p of o.points ?? []) { g.fillStyle = p.color; g.beginPath(); g.arc(X(p.x), Y(p.y, p.axis === 2 ? o.y2 : o.y), p.r ?? 5, 0, 7); g.fill(); if (p.label) { g.fillStyle = '#111827'; g.textAlign = 'left'; const lw = g.measureText(p.label).width, lx = X(p.x) + (p.dx ?? 7), lx0 = Math.max(m.l + 3, Math.min(lx, m.l + pw - lw - 3)), yv = Y(p.y, p.axis === 2 ? o.y2 : o.y);   // kept inside the plot, so a long marker label is not clipped; a label moved left of its dot goes above it
    g.fillText(p.label, lx0, yv - (lx0 < lx ? Math.abs(p.dy ?? 6) + 6 : (p.dy ?? 6))); } }
  g.restore();
  let lx = m.l; const ly = 12;   // legend in the top margin, outside the plot
  for (const s of (o.series ?? []).filter(s => s.label)) { g.strokeStyle = s.color; g.lineWidth = 2; g.setLineDash(s.dash ?? []); g.beginPath(); g.moveTo(lx, ly - 4); g.lineTo(lx + 18, ly - 4); g.stroke(); g.setLineDash([]); g.fillStyle = '#111827'; g.textAlign = 'left'; g.fillText(s.label, lx + 22, ly); lx += 30 + g.measureText(s.label).width; }
}
function ticks([a, b]) { const span = b - a, step = Math.pow(10, Math.floor(Math.log10(span / 5))); const k = [1, 2, 5, 10].find(k => span / (k * step) <= 7) * step; const out = []; for (let v = Math.ceil(a / k) * k; v <= b + 1e-9; v += k) out.push(+v.toFixed(6)); return out; }
function fmt(v) { return Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : Math.abs(v) >= 100 ? v.toFixed(0) : +v.toFixed(2) + ''; }   // thousands separated, like the point labels
