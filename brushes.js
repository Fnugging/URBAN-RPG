// ---------- Brushes ----------
// What the Graffiti Maker's Draw page paints with. A drawing is a list of strokes, { b: brush, c: color, s: how wide, r: a number its chance marks come from, p: [x, y, x, y...] }, on paper of PAPER units.
// It's painted the same every time from those, and always at the same size, so it's the same on a wall as it was on the paper.
export const PAPER = [1600, 1000];
export const BRUSHES = { spray: 'Spray Can', mist: 'Mist', pen: 'Paint Pen', marker: 'Chisel Marker', bristle: 'Wide Brush', drip: 'Dripper', fill: 'Paint Bucket', eraser: 'Eraser' };
export const MOST = { strokes: 800, numbers: 120000, size: 200 };

const sheet = (w, h) => Object.assign(globalThis.document ? document.createElement('canvas') : new OffscreenCanvas(1, 1), { width: w, height: h });
const dice = (a) => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dot = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
const MARKS = {
  spray: { every: .09, mark(g, s, r, x, y) {   // solid in the middle, with specks drifting off it
    const R = s.s / 2; g.beginPath(); dot(g, x, y, R * (.78 + r() * .07));
    for (let i = 2 + R * .1; i > 0; i--) { const a = r() * 6.283, far = R * (.74 + r() ** 2.2 * .75); dot(g, x + Math.cos(a) * far, y + Math.sin(a) * far, .5 + r() ** 3 * Math.max(1.2, R * .05)); }
    g.fill();
  } },
  mist: { every: .08, mark(g, s, r, x, y) { const R = s.s / 2; g.beginPath(); for (let i = 4 + R * .9; i > 0; i--) { const a = r() * 6.283, far = R * (r() + r()) * .6; dot(g, x + Math.cos(a) * far, y + Math.sin(a) * far, .6 + r() * 1.1); } g.fill(); } },
  pen: { every: .1, mark(g, s, r, x, y, u, v) { g.lineWidth = s.s; g.beginPath(); g.moveTo(u, v); g.lineTo(x + .01, y); g.stroke(); } },
  marker: { every: .05, mark(g, s, r, x, y, u, v) { const a = s.s * .38 * Math.cos(-.75), b = s.s * .38 * Math.sin(-.75); g.lineWidth = s.s * .22; g.beginPath(); g.moveTo(u - a, v - b); g.lineTo(u + a, v + b); g.lineTo(x + a, y + b); g.lineTo(x - a, y - b); g.closePath(); g.fill(); g.stroke(); } },
  bristle: { every: .08, start: (s, r) => Array.from({ length: Math.round(Math.max(10, Math.min(90, s.s * .8))) }, () => { const a = r() * 6.283, far = Math.sqrt(r()) * s.s / 2; return [Math.cos(a) * far, Math.sin(a) * far, Math.max(1, s.s * (.03 + r() * .07)), s.s * (2 + r() * 14), 0]; }), mark(g, s, r, x, y, u, v, hairs) {   // each hair runs dry now and then, and picks up paint again
    for (const q of hairs) { q[4] += Math.hypot(x - u, y - v); if (q[4] > q[3]) { if (q[4] > q[3] * 1.25) q[4] = 0; continue; } g.lineWidth = q[2]; g.beginPath(); g.moveTo(u + q[0], v + q[1]); g.lineTo(x + q[0] + .01, y + q[1]); g.stroke(); }
  } },
  drip: { every: .1, start: (s, r) => ({ next: s.s * r() }), mark(g, s, r, x, y, u, v, run) {
    g.lineWidth = s.s; g.beginPath(); g.moveTo(u, v); g.lineTo(x + .01, y); g.stroke(); run.next -= Math.hypot(x - u, y - v);
    if (run.next < 0) { const t = Math.max(1.5, s.s * (.07 + r() * .08)), long = s.s * (.9 + r() * r() * 3.6), at = x + (r() - .5) * s.s * .5; run.next = s.s * (.7 + r() * 2.2); g.beginPath(); g.moveTo(at - t * 2.2, y); g.quadraticCurveTo(at - t, y + s.s * .55, at - t * .85, y + s.s * .4 + long); g.arc(at, y + s.s * .4 + long, t * 1.3, Math.PI * .85, Math.PI * .15, true); g.quadraticCurveTo(at + t, y + s.s * .55, at + t * 2.2, y); g.fill(); }
  } },
};
MARKS.eraser = { ...MARKS.pen, out: true };

// Paints a stroke a bit at a time, while it's still being drawn: call it whenever it has more points, and with `done` at the end
export function stroke(g, s) {
  const r = dice(s.r), kind = MARKS[s.b], own = kind?.start?.(s, r), gap = Math.max(1, s.s * (kind?.every || 1)); let n = 0, x = 0, y = 0, left = 0, u = 0, v = 0;
  const line = (a, b) => {   // goes straight to there, leaving marks all the way at even steps
    let long = Math.hypot(a - x, b - y); while (long > 0 && long + left >= gap) { const t = (gap - left) / long; x += (a - x) * t; y += (b - y) * t; left = 0; kind.mark(g, s, r, x, y, u, v, own); u = x; v = y; long = Math.hypot(a - x, b - y); } left += long; x = a; y = b;
  };
  return (done) => {
    if (s.b === 'fill') { if (done) flood(g, s); return; }
    g.save(); g.fillStyle = g.strokeStyle = s.c; g.lineCap = g.lineJoin = 'round'; if (kind.out) g.globalCompositeOperation = 'destination-out';
    const p = s.p, many = p.length / 2;
    if (!n && many) { u = x = p[0]; v = y = p[1]; n = 1; kind.mark(g, s, r, x, y, x, y, own); }
    for (; n < many - 1; n++) {   // rounding each corner, from halfway before it to halfway after
      const a = x, b = y, cx = p[n * 2], cy = p[n * 2 + 1], ex = (cx + p[n * 2 + 2]) / 2, ey = (cy + p[n * 2 + 3]) / 2, steps = Math.max(1, Math.ceil((Math.hypot(cx - a, cy - b) + Math.hypot(ex - cx, ey - cy)) / 5));
      for (let i = 1; i <= steps; i++) { const t = i / steps, q = 1 - t; line(q * q * a + 2 * q * t * cx + t * t * ex, q * q * b + 2 * q * t * cy + t * t * ey); }
    }
    if (done && many > 1) { line(p[many * 2 - 2], p[many * 2 - 1]); kind.mark(g, s, r, x, y, u, v, own); }
    g.restore();
  };
}
// Takes the shake out of a line drawn by hand. much: how far along the line the wobbles are evened out over. Real corners stay, and a loop that's nearly closed is closed, so that the paint bucket doesn't leak out of it
export function steadied(p, much) {
  if (!much || p.length < 8) return p; const STEP = 6, line = [[p[0], p[1]]]; let left = 0;
  for (let i = 2; i < p.length; i += 2) { let [x, y] = [p[i - 2], p[i - 1]]; const long = Math.hypot(p[i] - x, p[i + 1] - y); for (let t = STEP - left; t <= long; t += STEP) line.push([x + (p[i] - x) * t / long, y + (p[i + 1] - y) * t / long]); left = (left + long) % STEP; }
  line.push(p.slice(-2)); let n = line.length; const [a, z] = [line[0], line[n - 1]], closes = n > 40 && Math.hypot(a[0] - z[0], a[1] - z[1]) < Math.min(80, n * STEP * .14);
  if (closes) { const many = Math.min(14, n >> 2), dx = a[0] - z[0], dy = a[1] - z[1]; for (let i = 1; i <= many; i++) { const q = line[n - 1 - many + i]; q[0] += dx * i / many; q[1] += dy * i / many; } line.pop(); n--; }
  // each spot goes where a straight line through those round it, the nearest counting most, would have it: so nothing shrinks, and the ends don't curl
  const fit = (from, to, i, wide, of) => { let w = 0, s = 0, ss = 0, x = 0, y = 0, sx = 0, sy = 0; for (let j = Math.max(from, Math.floor(i - wide * 2.6)), end = Math.min(to, Math.ceil(i + wide * 2.6)); j <= end; j++) { const d = j - i, k = Math.exp(-((d / wide) ** 2) / 2), q = of(j); w += k; s += k * d; ss += k * d * d; x += k * q[0]; y += k * q[1]; sx += k * d * q[0]; sy += k * d * q[1]; } const m = w * ss - s * s; return m < 1e-6 ? of(i) : [(ss * x - s * sx) / m, (ss * y - s * sy) / m]; };
  const round = (j) => line[(j % n + n) % n], from = closes ? -1e6 : 0, to = closes ? 1e6 : n - 1, calm = line.map((q, i) => fit(from, to, i, 3.5, round)), W = 11;
  const way = (i, j) => { const b = calm[(i % n + n) % n], c = calm[(j % n + n) % n]; return Math.atan2(c[1] - b[1], c[0] - b[0]); };
  const turn = calm.map((q, i) => { if (!closes && (i < 6 || i > n - 7)) return 0; const k = closes ? W : Math.min(W, i, n - 1 - i), d = way(i, i + k) - way(i - k, i); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); });
  const corners = []; turn.forEach((v, i) => { if (v < 1.05) return; for (let j = -W; j <= W; j++) { const o = closes ? turn[(i + j + n) % n] : turn[i + j] ?? 0; if (o > v || o === v && j < 0) return; } corners.push(i); });
  const wide = much / STEP, out = [], put = (q) => out.push(Math.round(q[0]), Math.round(q[1]));
  if (closes && !corners.length) { for (let i = 0; i <= n; i++) put(fit(-1e6, 1e6, i % n, wide, round)); return out; }
  const ends = closes ? [...corners, corners[0] + n] : [0, ...corners, n - 1]; let was = null; const first = closes ? fit(ends[0], ends[1], ends[0], Math.min(wide, (ends[1] - ends[0]) / 3), round) : null;
  for (let k = 1; k < ends.length; k++) {
    const u = ends[k - 1], v = ends[k], open = Math.max(.8, Math.min(wide, (v - u) / 3)), start = fit(u, v, u, open, round); put(was ? [(was[0] + start[0]) / 2, (was[1] + start[1]) / 2] : start);
    for (let i = u + 1; i < v; i++) put(fit(u, v, i, open, round)); was = fit(u, v, v, open, round);
  }
  put(first ? [(was[0] + first[0]) / 2, (was[1] + first[1]) / 2] : was); if (first) { out[0] = out[out.length - 2]; out[1] = out[out.length - 1]; }
  return out;
}
// Fills everything that's the same as what's under the point, up to the lines round it
function flood(g, s) {
  const [w, h] = PAPER, x0 = Math.round(s.p[0]), y0 = Math.round(s.p[1]); if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return;
  const d = g.getImageData(0, 0, w, h).data, at = (y0 * w + x0) * 4, [cr, cg, cb, ca] = d.slice(at, at + 4), bare = ca < 60, seen = new Uint8Array(w * h), todo = [y0 * w + x0];
  const like = (i) => { const k = i * 4, a = d[k + 3]; return bare ? a < 128 : a > 128 && Math.abs(d[k] - cr) + Math.abs(d[k + 1] - cg) + Math.abs(d[k + 2] - cb) < 90; };
  seen[todo[0]] = 1; while (todo.length) { const i = todo.pop(), x = i % w; if (x > 0 && !seen[i - 1] && like(i - 1)) { seen[i - 1] = 1; todo.push(i - 1); } if (x < w - 1 && !seen[i + 1] && like(i + 1)) { seen[i + 1] = 1; todo.push(i + 1); } if (i >= w && !seen[i - w] && like(i - w)) { seen[i - w] = 1; todo.push(i - w); } if (i < w * (h - 1) && !seen[i + w] && like(i + w)) { seen[i + w] = 1; todo.push(i + w); } }
  const wide = sheet(w, h), q = wide.getContext('2d'), out = q.createImageData(w, h), c = [1, 3, 5].map((i) => parseInt(s.c.slice(i, i + 2), 16)), set = (i) => { const k = i * 4; out.data[k] = c[0]; out.data[k + 1] = c[1]; out.data[k + 2] = c[2]; out.data[k + 3] = 255; };
  const reach = bare ? 2 : 1; for (let i = 0; i < w * h; i++) if (seen[i]) { const x = i % w; for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) { const j = i + b * w + a; if (x + a >= 0 && x + a < w && j >= 0 && j < w * h) set(j); } }   // (and a little way in under those lines, or over their blurred edge)
  q.putImageData(out, 0, 0); g.save(); g.globalCompositeOperation = bare ? 'destination-over' : 'source-over'; g.drawImage(wide, 0, 0); g.restore();
}
export function drawing(strokes) { const out = sheet(...PAPER), g = out.getContext('2d', { willReadFrequently: true }); for (const s of strokes) stroke(g, s)(true); return out; }
export function tidyDrawing(list) {   // the strokes of a saved drawing, or null if there's anything wrong with it
  if (!Array.isArray(list) || !list.length || list.length > MOST.strokes) return null; let n = 0;
  for (const s of list) if (!s || !Object.hasOwn(BRUSHES, String(s.b)) || !/^#[0-9a-f]{6}$/.test(s.c) || !(s.s >= 1 && s.s <= MOST.size) || !Number.isInteger(s.r) || !Array.isArray(s.p) || s.p.length < 2 || s.p.length % 2 || (n += s.p.length) > MOST.numbers || !s.p.every((v) => Number.isFinite(v) && v > -3000 && v < 5000)) return null;
  return list;
}
