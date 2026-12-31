// ---------- Inked shapes for the screen ----------
// Outlines like the characters' own: dark, uneven, and never quite still. Each is drawn a few times over, a little differently, and `boil` in shop.css
// shows them by turns.
export const FRAMES = 3, SVG = 'http://www.w3.org/2000/svg';
export const shaky = (seed) => { let s = seed * 7919 + 1; return (n = 1) => { s = s * 16807 % 2147483647; return (s / 2147483647 * 2 - 1) * n; }; };   // from -n to n, the same every time
export const svg = (tag, props = {}, ...kids) => { const e = document.createElementNS(SVG, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; };
export const path = (points, shut = false) => 'M' + points.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + (shut ? 'Z' : '');

// Puts a panel on paper, with a coloured border between two lines of ink. It's redrawn whenever the panel changes size.
export function inked(panel, { paper = '#fff3dc', border = '#2f6fd0', ink = '#1c1030' } = {}) {
  const sheet = svg('svg', { class: 'inked boil', 'aria-hidden': 'true' }); panel.prepend(sheet);
  function edge(w, h, inset, r, wild, shake) {   // a rounded box this far in from the panel's edge, as points, each a little off
    const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, out = [], put = (x, y) => out.push([x + shake(wild), y + shake(wild)]);
    const side = (ax, ay, bx, by) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 34)); for (let i = 0; i < n; i++) put(ax + (bx - ax) * i / n, ay + (by - ay) * i / n); };
    const turn = (cx, cy, a) => { for (let i = 0; i < 3; i++) put(cx + Math.cos(a + i * Math.PI / 6) * r, cy + Math.sin(a + i * Math.PI / 6) * r); };
    side(x0 + r, y0, x1 - r, y0); turn(x1 - r, y0 + r, -Math.PI / 2); side(x1, y0 + r, x1, y1 - r); turn(x1 - r, y1 - r, 0); side(x1 - r, y1, x0 + r, y1); turn(x0 + r, y1 - r, Math.PI / 2); side(x0, y1 - r, x0, y0 + r); turn(x0 + r, y0 + r, Math.PI);
    return path(out, true);
  }
  let size = '';
  new ResizeObserver(() => {
    const w = panel.offsetWidth, h = panel.offsetHeight; if (!w || !h || size === w + ',' + h) return; size = w + ',' + h;
    sheet.setAttribute('viewBox', `0 0 ${w} ${h}`);
    sheet.replaceChildren(...Array.from({ length: FRAMES }, (_, i) => { const shake = shaky(i + 3); return svg('g', {}, ...[[3, 18, 2.2, ink], [9, 14, 1, border], [16, 9, 1, ink], [19, 7, .9, paper]].map(([inset, r, wild, fill]) => svg('path', { d: edge(w, h, inset, r, wild, shake), fill, ...(inset === 3 && { stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }) }))); }));
  }).observe(panel);
}
