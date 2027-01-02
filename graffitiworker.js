// ---------- Painting in the background ----------
// Paints a word for a wall, apart from the game, so that it never stutters (see wallpaint.js). Gives back just the paint, cut close.
import { paint } from './graffitipaint.js';
import { drawing, PAPER } from './brushes.js';


onmessage = ({ data: { id, design } }) => {
  const [W, H] = design.draw ? PAPER.map((n) => n * .8) : [1100, 560]; let art;
  if (design.draw) { art = new OffscreenCanvas(W, H); const g = art.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(drawing(design.draw), 0, 0, W, H); } else art = paint(design.text, design, W, H, 64);
  const { data } = art.getContext('2d').getImageData(0, 0, W, H); let a = W, b = H, c = -1, d = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 8) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
  if (c < 0) { postMessage({ id, w: 0, h: 0 }); return; }
  a = Math.max(0, a - 2); b = Math.max(0, b - 2); c = Math.min(W - 1, c + 2); d = Math.min(H - 1, d + 2);
  const w = c - a + 1, h = d - b + 1, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) out.set(data.subarray(((y + b) * W + a) * 4, ((y + b) * W + a + w) * 4), y * w * 4);
  // clear spots take the color of the paint beside them, or far off the edges would go dark
  const clear = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) clear[i] = out[i * 4 + 3] < 9 ? 1 : 0;
  const pass = (from, to, by) => { for (let i = from; i !== to; i += by) { const x = i % w; if (!clear[i]) continue; for (const n of [x - Math.sign(by) >= 0 && x - Math.sign(by) < w ? i - by : -1, i - by * w]) if (n >= 0 && n < w * h && !clear[n]) { for (let k = 0; k < 3; k++) out[i * 4 + k] = out[n * 4 + k]; clear[i] = 0; break; } } };
  pass(0, w * h, 1); pass(w * h - 1, -1, -1);
  postMessage({ id, w, h, data: out }, [out.buffer]);
};
