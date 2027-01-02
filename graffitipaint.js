// Paints a word as graffiti on a see-through canvas: the letters' shapes come from graffitiletters.js, and everything that makes them look sprayed is here.
// Each letter is drawn flat, then measured: how far every pixel is from its edge. The outline, the fuzz, the shine and the rest all follow from that.
import { ROUND, THROW, HORN, SLAB, STICK, HAND, LOOPS, SMALL } from './graffitiletters.js';

// Sizes are in tenths of a letter's height.
// set: the letters' shapes, with `spare` for what that set hasn't got. thick: how fat the lines are painted. outside: the set draws letters' outsides, not their middles. line: the outline's width. slit: the width of the lines inside
// fuzz: how far the outline's spray drifts. fill: solid, fade or streaks. gap: between letters (less than 0 overlaps). tilt, bounce: how unevenly they stand. lean: to the right. wide: stretched sideways
// No two letters come out the same: sizes, stretch, bend, warp and fat are how far each one strays in size, in width and height, in curving over, in getting lopsided and in thickness; sloppy is how far its points miss by, and spread how unevenly they're spaced.
// top: wider at the top (or, less than 0, at the bottom). high: stretched upwards. rule: what this font does with a whole word, letter i of n: { size, wide, lift (down), turn }. pile: 'mixed' puts some letters over the next one and some under, 'first' each over the next
// swell: fatter at the ends of each limb. bumps: a lumpy edge, like a cloud. deep: [x, y] the block shadow behind. halo: a second outline round the whole word. drips: how many run from each letter
export const FONTS = {
  puffy: { name: 'Puffy', kind: 'bubble', set: ROUND, thick: 1.7, line: .42, slit: .2, fuzz: .2, fill: 'solid', mist: true, gap: -1.5, spread: 1.1, tilt: .24, bounce: .5, sizes: .2, stretch: .2, bend: .5, warp: .16, fat: .12, sloppy: .3, high: .86, wide: 1.2, pile: 'mixed', rule: (i, n, r) => ({ lift: (i % 2 ? 1 : -1) * (.7 + r() * 1.2), size: i % 2 ? .92 : 1.12 }), drips: .7, deep: [.75, .8] },
  throwup: { name: 'Throw-Up', kind: 'bubble', set: THROW, spare: ROUND, thick: 1.72, line: .24, slit: .13, fuzz: .05, fill: 'streaks', gap: -1.2, spread: .7, tilt: .13, bounce: .7, sizes: .1, stretch: .15, bend: .5, warp: .14, fat: .1, sloppy: .25, pile: 'first', rule: (i, n) => ({ size: 1.5 - .8 * Math.min(1, i / Math.max(2, n - 1)) ** .6, lift: -1.6 * Math.min(1, i / Math.max(2, n - 1)) }), drips: .8, deep: [-1, .9] },
  horns: { name: 'Horns', kind: 'bubble', set: HORN, spare: ROUND, outside: true, thick: 1.7, line: .3, slit: .15, fuzz: .07, fill: 'fade', gap: -.35, spread: .9, tilt: .1, bounce: 1.6, sizes: .1, stretch: .2, bend: .7, warp: .12, high: 1.4, wide: .84, top: .2, rule: (i, n, r) => ({ tall: .8 + r() * .5 }), drips: .25, deep: [.85, .65] },
  balloon: { name: 'Balloon', kind: 'bubble', set: { ...ROUND, S: '6.9,1.6,.9 4.8,.6,1.1 2.1,1.5,1.14 2.1,3.7,1.1 4.5,5,1.06 6.9,6.4,1.12 6.8,8.6,1.16 4,9.5,1.14 1.5,8.5,.9' },   // (its own S: fat all along, but with room left for its two openings)
    thick: 1.45, swell: .42, line: .28, slit: .16, fuzz: .03, fill: 'solid', shine: true, gap: -1.1, spread: 1, tilt: .36, bounce: .8, sizes: .12, stretch: .14, bend: .4, warp: .1, fat: .16, sloppy: .3, pile: 'mixed', rule: (i, n, r) => (i % 2 ? { size: .68 + r() * .14, lift: r() < .5 ? -1.9 : 1.7 } : { size: i && i < n - 1 ? .94 + r() * .12 : 1.2 + r() * .15 }), drips: 0, deep: [1, .8], halo: 0 },
  lazy: { name: 'Lazy', kind: 'bubble', set: ROUND, thick: 1.22, swell: .22, lean: .2, wide: 1.1, line: .26, slit: .14, fuzz: .12, fill: 'streaks', gap: -.8, spread: 1, tilt: .08, bounce: .9, sizes: .14, stretch: .24, bend: .9, warp: .16, fat: .14, sloppy: .35, high: .8, rule: (i, n, r) => ({ size: .72 + .62 * i / Math.max(2, n - 1), turn: .05 + r() * .2, wide: .9 + r() * .5 }), drips: .5, deep: [.85, .7] },
  cloud: { name: 'Cloud', kind: 'bubble', set: ROUND, thick: 1.16, bumps: .62, wide: 1.16, line: .25, slit: .2, fuzz: .08, fill: 'fade', gap: -1, spread: .6, tilt: .1, bounce: .4, sizes: .1, stretch: .15, bend: .3, warp: .1, fat: .12, sloppy: .25, top: -.2, rule: (i, n) => { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; return { size: .92 + .28 * t * t, lift: 2.2 * t * t, turn: .3 * t }; }, drips: .2, deep: [.8, .75], halo: .5 },

  slab: { name: 'Slab', kind: 'block', set: SLAB, outside: true, wonky: .3, line: .3, fuzz: .04, fill: 'solid', gap: -.15, spread: .5, tilt: .1, bounce: 1.1, sizes: .2, stretch: .26, warp: .22, rule: (i, n, r) => ({ tall: .8 + r() * .55 }), drips: .25, deep: [1, 1] },
  chisel: { name: 'Chisel', kind: 'block', set: STICK, thick: 1.2, flare: .32, lean: .12, line: .26, fuzz: .09, fill: 'streaks', gap: -.5, spread: .8, tilt: .15, bounce: .8, sizes: .12, stretch: .2, warp: .18, fat: .12, sloppy: .35, rule: (i, n) => { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; return { size: .84 + .5 * t * t }; }, drips: .5, deep: [.9, .8], halo: .45 },
  chunky: { name: 'Chunky', kind: 'block', set: STICK, thick: 1.28, serif: .9, wide: 1.2, line: .26, fuzz: .06, fill: 'fade', gap: -.7, spread: .8, tilt: .13, bounce: .6, sizes: .16, stretch: .2, warp: .16, fat: .08, sloppy: .3, pile: 'mixed', rule: (i, n) => ({ lift: 1.5 - 3 * i / Math.max(2, n - 1) }), drips: .15, deep: [-1.1, 1] },

  // Single lines, done fast and carelessly. sloppy: how far the hand misses by. shake: how much it wobbles. knots: how often a sharp turn is looped through instead. round: its corners are all curves. joined: how often the line runs on into the next letter. scratch: every stroke by itself, shooting past its corners. swoosh: how often the word's underlined
  loops: { name: 'Loops', kind: 'line', set: LOOPS, spare: HAND, sloppy: .28, shake: .4, knots: .2, joined: .6, lean: .16, gap: -.3, spread: 1, stretch: .22, bend: .8, warp: .18, fat: .2, reach: .3, tilt: .14, bounce: 1.5, sizes: .26, swoosh: .6, rule: (i) => ({ size: i ? 1 : 1.4 }) },
  tag: { name: 'Quick Tag', kind: 'line', set: HAND, sloppy: .42, shake: .35, knots: .3, joined: .3, lean: .3, gap: -.3, spread: 1.1, stretch: .28, bend: .9, warp: .22, fat: .22, reach: .45, tilt: .18, bounce: 1.8, sizes: .3, swoosh: .6, rule: (i, n) => ({ size: i === 0 ? 1.5 : i === n - 1 ? 1.25 : .92 }) },
  scratch: { name: 'Jagged', kind: 'line', set: STICK, sloppy: .5, shake: .3, scratch: true, lean: .2, wide: .9, gap: -.2, spread: 1, stretch: .28, warp: .22, fat: .22, tilt: .16, bounce: 1.6, sizes: .28, swoosh: .4, rule: (i, n, r) => ({ tall: .75 + r() * .75 }) },
  wobbly: { name: 'Shaky', kind: 'line', set: ROUND, round: true, sloppy: .38, shake: .85, knots: 0, gap: .1, spread: 1, stretch: .25, bend: .8, warp: .2, fat: .22, reach: .15, tilt: .18, bounce: 1.5, sizes: .28, swoosh: .3 },
  stubby: { name: 'Stubby', kind: 'line', set: ROUND, round: true, sloppy: .32, shake: .5, knots: 0, high: .7, wide: 1.1, gap: .15, spread: .7, stretch: .2, bend: .5, warp: .18, fat: .2, reach: .08, tilt: .16, bounce: .8, sizes: .16, swoosh: .3, rule: (i) => ({ lift: i % 2 ? 1.3 : -1.1 }) },
  lanky: { name: 'Lanky', kind: 'line', set: HAND, sloppy: .35, shake: .5, knots: .2, joined: .2, high: 1.5, wide: .72, lean: .1, gap: -.2, spread: 1, stretch: .25, bend: 1.1, warp: .15, fat: .2, reach: .4, tilt: .1, bounce: 2.6, sizes: .18, swoosh: .4, rule: (i, n, r) => ({ tall: .7 + r() * .6 }) },
  rounded: { name: 'Round Print', kind: 'line', set: ROUND, round: true, sloppy: .25, shake: .4, wide: 1.05, gap: .35, spread: .5, stretch: .16, bend: .4, warp: .14, fat: .18, tilt: .12, bounce: 1, sizes: .2, swoosh: .15 },
  small: { name: 'Lowercase', kind: 'line', set: SMALL, spare: ROUND, round: true, sloppy: .25, shake: .4, wide: 1.1, gap: .2, spread: .6, stretch: .18, bend: .4, warp: .14, fat: .2, reach: .12, tilt: .14, bounce: .9, sizes: .2, swoosh: .3 },
  squarish: { name: 'Squarish', kind: 'line', set: STICK, round: true, sloppy: .3, shake: .35, wide: .95, gap: .2, spread: .6, stretch: .26, warp: .2, fat: .2, reach: .12, tilt: .1, bounce: 1.1, sizes: .2, swoosh: .2, rule: (i, n, r) => ({ tall: .8 + r() * .45 }) },
};
// The caps a can takes, for letters made of one line. wide: of the line. soft: how gradually it fades at the edge. fuzz: how far specks drift. nib: [length, thickness, slant] in place of a round one. spit: loose drops
export const NOZZLES = {
  skinny: { name: 'Skinny', wide: .86, soft: .4, fuzz: .16, drips: .6, spit: 5 },
  medium: { name: 'Medium', wide: 1.35, soft: .58, fuzz: .24, drips: .8, spit: 7 },
  fat: { name: 'Fat', wide: 1.85, soft: .75, fuzz: .28, drips: 1.2, spit: 7 },
  soft: { name: 'Soft', wide: 1.3, soft: 2, fuzz: .7, drips: 0, spit: 0 },
  slanted: { name: 'Slanted', wide: 1.7, nib: [1.7, .55, -.75], soft: .46, fuzz: .2, drips: .8, spit: 6 },
  splatter: { name: 'Splatter', wide: 1.2, soft: .48, fuzz: .62, drips: 1.7, spit: 45 },
};
export const LONGEST = 16;
// What can be painted, and nothing else
export const spelled = (text) => [...text.toUpperCase().replace(/[\u2018\u2019]/g, "'")].filter((c) => c === ' ' || Object.hasOwn(ROUND, c)).slice(0, LONGEST).join('');

const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const clamp = (v) => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const chance = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sheet = (w, h) => Object.assign(globalThis.document ? document.createElement('canvas') : new OffscreenCanvas(1, 1), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });

// Grain, a fresh number for each pixel, and clouds, which change slowly from one place to the next
const GRAIN = new Float32Array(65536); { const r = chance(7); for (let i = 0; i < 65536; i++) GRAIN[i] = r(); }
const grain = (x, y) => GRAIN[(y & 255) << 8 | x & 255];
function cloud(x, y) {
  const a = Math.floor(x), b = Math.floor(y); let s = x - a, t = y - b; s *= s * (3 - 2 * s); t *= t * (3 - 2 * t);
  const p = grain(a, b), q = grain(a + 1, b), r = grain(a, b + 1), u = grain(a + 1, b + 1);
  return p + (q - p) * s + (r - p + (p - q - r + u) * s) * t;
}

// ---------- the letters' shapes ----------
const read = new Map();
function letter(set, ch) {   // { strokes: [{ points: [[x, y, thickness, corner]], closed }], slits }
  const source = set[ch]; if (read.has(source)) return read.get(source);
  const part = (s) => s.split('/').map((one) => {
    const words = one.trim().split(/\s+/), closed = words[words.length - 1] === 'z'; if (closed) words.pop();
    return { closed, points: words.map((w) => { const [x, y, r = 1] = w.replace('!', '').split(',').map(Number); return [x, y, r, w.endsWith('!')]; }) };
  });
  const [body, slits] = source.split('|'), out = { strokes: part(body), slits: slits ? part(slits) : [] };
  read.set(source, out); return out;
}
function curve({ points, closed }, fine = .07) {   // through all its points, smoothly but for the corners
  const n = points.length, out = [], at = (i) => closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const b = at(i), c = at(i + 1), a = b[3] ? b : at(i - 1), d = c[3] ? c : at(i + 2), k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / fine));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t, one = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3);
      out.push([one(0), one(1), b[2] + (c[2] - b[2]) * t]);
    }
  }
  if (!closed) out.push(points[n - 1].slice(0, 3));
  return out;
}

// How far each pixel is from the edge of what's drawn, in pixels: less than 0 inside. (Felzenszwalb and Huttenlocher's way, with the edge's softness counted in)
const FAR = 1e10;
function distances(alpha, w, h) {
  const out = new Float32Array(w * h), inn = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = alpha[i * 4 + 3] / 255; if (a >= 1) { out[i] = 0; inn[i] = FAR; } else if (a <= 0) { out[i] = FAR; inn[i] = 0; } else { const d = .5 - a; out[i] = d > 0 ? d * d : 0; inn[i] = d < 0 ? d * d : 0; } }
  const n = Math.max(w, h), f = new Float32Array(n), v = new Uint16Array(n), z = new Float32Array(n + 1);
  const line = (g, from, by, size) => {
    let k = 0, s; v[0] = 0; z[0] = -FAR; z[1] = FAR; f[0] = g[from];
    for (let q = 1; q < size; q++) { f[q] = g[from + q * by]; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = FAR; }
    for (let q = 0, j = 0; q < size; q++) { while (z[j + 1] < q) j++; const r = v[j]; g[from + q * by] = f[r] + (q - r) * (q - r); }
  };
  for (const g of [out, inn]) { for (let x = 0; x < w; x++) line(g, x, w, h); for (let y = 0; y < h; y++) line(g, y * w, 1, w); }
  for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]);
  return out;
}

// A letter as a careless hand would do it, never the same way twice: its strokes, knocked about
function scribble(font, strokes, r, nozzle) {
  const off = (n) => (r() - .5) * 2 * n, much = font.sloppy, out = [], list = strokes;
  for (const { points, closed } of list) {
    let p = points.map(([x, y, , sharp]) => [x + off(much), y + off(much), 1, sharp]);
    if (closed) p.push([p[0][0] - .5, p[0][1] - .5, 1]);   // round to where it began, and off over the top
    if (font.scratch) {   // where it turns sharply, it stops, and starts again across the end of the last one
      let run = [p[0]]; const stop = (b, x, y) => { const a = run[0], c = run[1] || b, d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, k = .2 + r() * .6, m = .2 + r() * 1; out.push({ points: [[a[0] - (c[0] - a[0]) / d * k, a[1] - (c[1] - a[1]) / d * k, 1], ...run.slice(1).map((q) => [q[0], q[1], 1]), [b[0] + x * m, b[1] + y * m, .9]] }); };
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], c = p[i + 1], way = Math.atan2(b[1] - a[1], b[0] - a[0]), turn = c ? Math.abs(Math.atan2(Math.sin(Math.atan2(c[1] - b[1], c[0] - b[0]) - way), Math.cos(Math.atan2(c[1] - b[1], c[0] - b[0]) - way))) : 9;
        if (turn > 1.15) { stop(b, Math.cos(way), Math.sin(way)); run = [b]; } else run.push(b);
      }
      continue;
    }
    const q = [];
    p.forEach((c, i) => {
      if (!c[3] || !i || i === p.length - 1) { q.push([c[0], c[1], 1]); return; }
      const a = p[i - 1], b = p[i + 1], m = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, u = [(c[0] - a[0]) / m, (c[1] - a[1]) / m], v = [(b[0] - c[0]) / n, (b[1] - c[1]) / n], s = .6 + r() * .7 + nozzle.wide * .55;
      if (r() < font.knots) q.push([c[0], c[1], 1], [c[0] + u[0] * s, c[1] + u[1] * s, .9], [c[0] + (u[0] - v[0]) * s * .8, c[1] + (u[1] - v[1]) * s * .8, .9], [c[0] - v[0] * s, c[1] - v[1] * s, .95], [c[0] + v[0] * .25, c[1] + v[1] * .25, 1]);   // on past the corner, and back round through it
      else q.push([c[0], c[1], 1, !font.round && r() < .5]);
    });
    const n = q.length, e = q[n - 1], f = q[n - 2], d = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, x = (e[0] - f[0]) / d, y = (e[1] - f[1]) / d, long = .5 + r() * 1.3, turn = off(.9);
    const reach = n > 1 && Math.abs(x) > .55 && r() < font.reach; if (reach) { const far = 2.2 + r() * 2.4, dip = off(1.4); q.push([e[0] + x * far * .55, e[1] + y * far * .3 + dip, 1], [e[0] + x * far, e[1] + y * far * .4 - dip * .3, .88]); }   // right across the letter beside it
    else if (n > 1 && d > .2) q.push([e[0] + (x - y * turn) * long, e[1] + (y + x * turn) * long, .9]);   // and off with a flick
    out.push({ points: q, tail: n > 1 && d > .2 && !reach });
    if (reach) out[out.length - 1].tail = 2;
  }
  return out;
}

// ---------- one letter ----------
// Where its lines go, bent and tilted for this font: a list of things to draw, and the box they fill
// Bubble and block letters are all nearly the same size (see `even`), and differ in their shapes and in how they stand.
// i, n: which letter it is, of how many. first, last: where its own word starts and ends. In a spray line, the letters between those never stand out as the big ones
function shape(font, ch, nozzle, r, i = 0, n = 1, first = 0, last = n - 1) {
  const own = Object.hasOwn(font.set, ch), set = own ? font.set : font.spare, { strokes, slits } = letter(set, ch), outside = font.outside && own, wonky = font.wonky || 0, rule = font.rule?.(i, n, r) || {}, any = (k) => (r() - .5) * 2 * (font[k] || 0);
  const tilt = any('tilt') + (rule.turn || 0), lift = any('bounce') / 2 + (rule.lift || 0), c = Math.cos(tilt), s = Math.sin(tilt), lean = font.lean || 0, even = (k, by) => nozzle ? k : 1 + (k - 1) * by, across = even((rule.wide || 1) * (1 + any('stretch')), .5), up = even((rule.tall || 1) * (1 + any('stretch') * .6), .35), sized = even((rule.size || 1) * (1 + any('sizes')), .25), bend = any('bend'), warp = any('warp'), taper = any('warp') - (font.top || 0), fat = 1 + any('fat');
  const usual = (k) => { const { size = 1, tall = 1 } = font.rule?.(k, n, () => .5) || {}; return size * tall; }, inside = i > first && i < last, most = inside ? Math.min((usual(first) + (usual(last) - usual(first)) * (i - first) / (last - first)) * 1.02, usual(i) * 1.08) : 9;
  const big = !nozzle ? Math.max(.92, Math.min(1.1, sized * up)) / up : sized * up > most ? most / up : !inside && last > first ? Math.max(sized, usual(i) * .95 / up) : sized, wide = (font.wide || 1) * (nozzle && inside ? Math.min(across, most * 1.12 / big) : across), tall = (font.high || 1) * up;
  const put = ([x, y, t = 1]) => { const d = (y - 5) / 5, a = (((x - 3.5) * (1 + taper * d) + bend * (1 - d * d)) * wide - lean * 5 * d) * big, b = d * 5 * tall * (1 + warp * (x - 3.5) / 3.5) * big; return [a * c - b * s, a * s + b * c + 5 + lift, t * fat * (1 + taper * .5 * d) * (nozzle ? big ** .4 : big)]; };
  const thick = nozzle ? nozzle.wide / 2 : font.thick, parts = [], box = [99, 99, -99, -99], room = [99, 99, -99, -99];   // box: what it takes up in the word. room: with whatever sticks out of that too
  const grow = ([x, y, t = 1], more, on = box) => { const q = more * t; for (const o of on === box ? [box, room] : [on]) { o[0] = Math.min(o[0], x - q); o[1] = Math.min(o[1], y - q); o[2] = Math.max(o[2], x + q); o[3] = Math.max(o[3], y + q); } };
  const straight = !nozzle && (set === STICK || set === SLAB);
  if (outside) {
    parts.push({ fill: strokes.map((k) => {
      const p = (straight ? k.points.map(([x, y]) => [x + (r() - .5) * wonky * 2, y + (r() - .5) * wonky * 2]) : curve({ ...k, closed: true })).map((q) => put([q[0], q[1]]));
      for (const q of p) grow(q, 0); return p;
    }) });
  } else for (const k of nozzle ? scribble(font, strokes, r, nozzle) : font.sloppy ? strokes.map((k) => ({ ...k, points: k.points.map(([x, y, t, sharp]) => [x + any('sloppy'), y + any('sloppy'), t, sharp]) })) : strokes) {
    if (straight) {
      const p = k.points.map(put), thick = font.thick * fat * big; for (const q of p) grow(q, thick / (q[2] || 1)); parts.push({ bar: p, closed: k.closed, thick });
      if (!k.closed && (font.flare || font.serif)) for (const [end, next] of [[p[0], p[1]], [p[p.length - 1], p[p.length - 2]]]) {   // it widens at the ends, or has feet
        const d = Math.hypot(next[0] - end[0], next[1] - end[1]) || 1, x = (next[0] - end[0]) / d, y = (next[1] - end[1]) / d, a = (r() - .5) * .5, out = font.serif ? thick * .95 : thick * .35;
        if (k.points.length === 2 && d < 1.3 || font.serif && k.points.length > 4 && Math.abs(y) < .75) continue;   // (feet there would close up an S)
        const spot = (along, side) => [end[0] + x * along - y * side, end[1] + y * along + x * side], big = thick + (font.flare || (Math.abs(y) < .75 && k.points.length > 4 ? .15 : Math.abs(y) < .75 ? .5 : font.serif)), foot = font.serif ? [spot(-out + a, big), spot(-out * .55, 0), spot(-out - a, -big), spot(thick * .55, -big * .92), spot(thick * 1.25, -thick), spot(thick * 1.25, thick), spot(thick * .55, big * .92)] : [spot(-out + a, big), spot(-out - a, -big), spot(2.4, -thick), spot(2.4, thick)];
        parts.push({ fill: [foot] }); for (const q of foot) grow(q, 0);
      }
    } else {
      const p = curve(k).map(put), n = p.length, drift = r() * 50;
      if (font.swell && !k.closed && n > 20) p.forEach((q, i) => { const e = Math.min(i, n - 1 - i) * .07; q[2] *= 1 + font.swell * (Math.exp(-e / 1.3) - .35); });
      if (nozzle) p.forEach((q, i) => { q[2] *= (.62 + .82 * step(.18, .82, cloud(i * .017 + drift, drift))) * (1 + .3 * Math.exp(-i / 5) + .16 * Math.exp(-(n - 1 - i) / 5)); q[0] += (cloud(i * .045 + drift, drift + 9) - .5) * font.shake * 1.6; q[1] += (cloud(i * .045 + drift, drift + 40) - .5) * font.shake * 1.6; });   // nobody's hand is that steady, or moves at one speed, and more comes out where it starts and stops
      for (const q of p) grow(q, thick, room); for (const q of k.tail ? curve({ points: k.points.slice(0, -(+k.tail)) }, .3).map(put) : p) grow(q, thick); parts.push({ dots: p, thick });
    }
  }
  return { parts, slits: nozzle ? [] : slits.map((k) => curve(k).map(put)), box, room };
}
function draw(g, parts, nib) {
  for (const { fill, bar, closed, dots, thick } of parts) {
    g.beginPath();
    if (fill) { for (const p of fill) { p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); } g.fill('evenodd'); }
    else if (nib) {
      const [, thin, way] = nib, path = bar ? curve({ points: bar.map((p) => [...p.slice(0, 2), 1, true]), closed }, .05) : dots; g.lineWidth = thin; g.lineCap = 'round';
            for (let i = 0; i < path.length; i++) {
        const [a, b, t = 1] = path[i], x = Math.cos(way) * nib[0] / 2 * t, y = Math.sin(way) * nib[0] / 2 * t, [c, d] = path[Math.min(i + 1, path.length - 1)];
        g.beginPath(); g.moveTo(a - x, b - y); g.lineTo(a + x, b + y); g.lineTo(c + x, d + y); g.lineTo(c - x, d - y); g.closePath(); g.fill(); g.stroke();
      }
    } else if (bar) { bar.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (closed) g.closePath(); g.lineWidth = thick * 2; g.lineJoin = 'miter'; g.miterLimit = 2.2; g.lineCap = 'butt'; g.stroke(); }
    else { for (const [x, y, t] of dots) { g.moveTo(x + t * thick, y); g.arc(x, y, t * thick, 0, 7); } g.fill(); }
  }
}

// How well a letter is covered, as a picture: somebody filling it in by hand, back and forth, with the can never quite at the same slant, distance or speed, and then going over parts of it another way
function scribbled(w, h, size, r, loose) {
  const out = sheet(w, h), g = out.getContext('2d', { willReadFrequently: true }), turn = (k) => (r() - .5) * 2 * k; g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  const rub = (x, y, reach, along, slant, apart) => {   // one go at it, round this place: reach and along: how far to either side, across the strokes and with them
    let way = slant, q = -reach, side = r() < .5 ? 1 : -1, last = null; const bow = turn(.35);
    while (q < reach) {
      const a = Math.cos(way), b = Math.sin(way), long = along * (.55 + r() * .6), slip = turn(along * .2), at = (p, o) => [x + Math.cos(slant) * p - Math.sin(slant) * o, y + Math.sin(slant) * p + Math.cos(slant) * o], drop = (b * Math.cos(slant) - a * Math.sin(slant)) * long;
      const from = at(slip - side * long, q - side * drop), to = at(slip + side * long, q + side * drop + apart * .4), mid = at(slip + turn(long * .3), q + bow * long + turn(apart * .5)), thick = apart * (.75 + r() * 1.1);
      for (const [k, see] of [[1.5, .2], [1.1, .4], [.65, .6]]) { g.globalAlpha = see * (.75 + r() * .25); g.lineWidth = thick * k; g.beginPath(); if (last) { g.moveTo(...last); g.lineTo(...from); } else g.moveTo(...from); g.quadraticCurveTo(...mid, ...to); g.stroke(); }
      last = r() < .8 ? to : null; side = -side; way = slant + turn(.16); q += apart * (r() < .2 ? 1.5 + r() * .5 : .55 + r() * .75);
    }
  };
  const R = Math.hypot(w, h) / 2, slant = r() < .7 ? -.25 - r() * .85 : r() * 3.1, apart = size * (.7 + r() * .9) * loose;
  rub(w / 2, h / 2, R, R, slant, apart);
  for (let i = 1 + Math.floor(r() * 3); i--;) rub(w * (.15 + r() * .7), h * (.15 + r() * .7), size * (1 + r() * 2), size * (1.2 + r() * 2.2), slant + (r() < .5 ? -1 : 1) * (.5 + r() * .9), size * (.5 + r() * .5));
  return g.getImageData(0, 0, w, h).data;
}
function spray(made, font, nozzle, colors, size, seed) {   // the letter, painted: { image, solid (its whole shape, for what goes behind), x, y, edge (where drips can start) }
  const pad = (nozzle ? nozzle.soft * .6 + nozzle.fuzz * 5 : font.line + font.fuzz * 3 + (font.bumps || 0) * .6) + .25, [x0, y0, x1, y1] = made.room;
  const ox = Math.floor((x0 - pad) * size), oy = Math.floor((y0 - pad) * size), w = Math.ceil((x1 + pad) * size) - ox, h = Math.ceil((y1 + pad) * size) - oy;
  const image = sheet(w, h), g = image.getContext('2d', { willReadFrequently: true }), place = () => g.setTransform(size, 0, 0, size, -ox, -oy), plain = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); };
  place(); draw(g, made.parts, nozzle?.nib);
  let far = distances(g.getImageData(0, 0, w, h).data, w, h);
  const r = chance(seed + 99);
  if (font.bumps && !nozzle) {   // puffs all round its edge
    const spots = [], apart = font.bumps * 1.55 * size;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (Math.abs(far[y * w + x]) < .8 && spots.every(([a, b]) => Math.hypot(a - x, b - y) > apart)) spots.push([x, y]);
    g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); for (const [x, y] of spots) { const q = font.bumps * size * (.82 + r() * .3); g.moveTo(x + q, y); g.arc(x, y, q, 0, 7); } g.fill();
    far = distances(g.getImageData(0, 0, w, h).data, w, h);
  }
  let cuts = null;
  if (made.slits.length) {
    plain(); place(); g.beginPath(); for (const p of made.slits) p.forEach(([x, y, t], i) => { const q = font.slit * t * (.75 + .5 * Math.sin(Math.PI * i / p.length)); g.moveTo(x + q, y); g.arc(x, y, q, 0, 7); }); g.fill();
    cuts = distances(g.getImageData(0, 0, w, h).data, w, h);
  }
  // where the light catches it, and where it's in shade: a few strokes along its edges, each one pass of the can. way: 1 for the top left, -1 for the bottom right. Gives how far every spot is from them
  const passes = (way, deep, turned, thick, most) => {
    const on = new Uint8Array(w * h), found = [];
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const i = y * w + x; if (Math.abs(far[i] + deep * size) > .75 || cuts && cuts[i] < (thick + .16) * size) continue;
      const nx = far[i + 2] - far[i - 2], ny = far[i + w * 2] - far[i - w * 2], n = Math.hypot(nx, ny); if (n > 2 && (-nx * .5 - ny * .87) * way / n > turned) on[i] = 1;
    }
    for (let i = 0; i < w * h; i++) if (on[i] === 1) {
      const run = [i]; on[i] = 2; for (let k = 0; k < run.length; k++) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const j = run[k] + b * w + a; if (on[j] === 1) { on[j] = 2; run.push(j); } }
      const xs = run.map((j) => j % w), ys = run.map((j) => j / w | 0), long = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); if (long > size * .7) found.push([long, run]);
    }
    plain(); g.beginPath(); for (const [, run] of found.sort((a, b) => b[0] - a[0]).slice(0, most)) for (const j of run) { const x = j % w, y = j / w | 0; g.moveTo(x + thick * size, y); g.arc(x, y, thick * size, 0, 7); } g.fill();
    return found.length ? distances(g.getImageData(0, 0, w, h).data, w, h) : null;
  };
  const lights = font.shine && !nozzle ? passes(1, .58, .8, .11, 3) : null, shades = font.shine && !nozzle ? passes(-1, .5, .62, .17, 3) : null;
  plain();
  const px = g.createImageData(w, h), d = px.data, solid = sheet(w, h), sg = solid.getContext('2d'), back = sg.createImageData(w, h), edge = new Int16Array(w).fill(-1);
  const fill = rgb(colors.fill), fade = rgb(colors.fade), ink = rgb(nozzle ? colors.fill : colors.line), shine = rgb(colors.shine), sx = (seed % 200) + 300, sy = (seed >> 8) % 200 + 300;
  const line = nozzle ? 0 : font.line * size, mid = line * .22, fuzz = (nozzle || font).fuzz * size, soft = Math.max(1.3, nozzle ? nozzle.soft * size : fuzz * .8), wob = nozzle?.nib ? .03 : nozzle ? .06 : .07, rubbed = nozzle ? null : scribbled(w, h, size, chance(seed + 41), font.fill === 'streaks' ? .8 + r() * .5 : .8), starts = (r() - .5) * .45, leans = (r() - .5) * .8;   // starts, leans: where its two colours meet, and how crooked that is
  const faded = font.fill === 'fade', streaky = font.fill === 'streaks';
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const u = (x + ox) / size + sx, v = (y + oy) / size + sy, k = i * 4, away = far[i] + (cloud(u * 1.1, v * 1.1) - .5) * wob * 2 * size;
    let b = nozzle ? away : Math.abs(away - mid) - line / 2;   // from the painted line
    if (cuts && away < 0) b = Math.min(b, cuts[i]);
    const speck = grain(x, y), coarse = grain((x >> 1) + 77, (y >> 1) + 31);
    let paint = nozzle && soft > size * .8 ? 1 - step(-soft * .14, soft * .5, b) : 1 - step(-soft * .5, soft * .5, b);   // the line itself
    if (b > -soft * .5 && fuzz > 1) { const over = Math.max(0, b), p = nozzle ? Math.exp(-over / fuzz) * .55 + Math.exp(-over / fuzz / 2.6) * .1 : Math.exp(-over / fuzz) * .62; if (coarse < p * (.45 + .55 * speck)) paint = Math.max(paint, .55 + .4 * speck); }   // and the specks that drift off it
    if (nozzle && b < 0 && soft < size * .8) paint = Math.max(paint, step(0, .45, paint));   // (solid right up to its edge)
    if (paint > .5 && b < soft * .3) edge[x] = y;
    let a = 0, cr = 0, cg = 0, cb = 0;
    if (!nozzle && away < 1.5) {   // what fills it
      a = 1 - step(-1, 1.5, away);
      const t = faded ? step(.15, .85, (y - h * .08) / (h * .84) + starts + leans * (x / w - .5) + (rubbed[k + 3] / 255 - .7) * .3 + (cloud(u * .5, v * .5) - .5) * .5 + (coarse - .5) * .34) : 0;
      let tone = 1 + (cloud(u * .7 + 9, v * .7) - .5) * .12 + (speck - .5) * .07; cr = fill[0] + (fade[0] - fill[0]) * t; cg = fill[1] + (fade[1] - fill[1]) * t; cb = fill[2] + (fade[2] - fill[2]) * t;
      const cover = rubbed[k + 3] / 255; tone *= .95 + .07 * cover;
      if (streaky) tone *= .86 + .15 * step(.1, .75, cover + (speck - .5) * .42 + (coarse - .5) * .16 + (cloud(u * .8, v * .8) - .42) * .45);   // filled in a hurry: solid all over, but darker where the can hardly reached
      if (font.mist) { const m = Math.exp((away - mid + line / 2) / (size * .34)) * .8; if (coarse * .8 + speck * .2 < m) { cr = ink[0]; cg = ink[1]; cb = ink[2]; } }   // the outline's overspray
      if (font.shine) {
        if (shades) { const b = shades[i] / size, mist = Math.exp(-Math.max(0, b) / .1) * .6, s = b < 0 ? 1 : Math.max(1 - step(0, .05, b), coarse * .7 + speck * .3 < mist ? .85 : 0); tone *= 1 - .36 * s; }   // (sprayed: solid down the middle, with specks drifting off it)
        if (lights) { const l = 1 - step(-.7, .9, lights[i]); cr += (shine[0] - cr) * l; cg += (shine[1] - cg) * l; cb += (shine[2] - cb) * l; tone += (1 - tone) * l; }
      }
      cr *= tone; cg *= tone; cb *= tone;
    }
    const all = paint + a * (1 - paint);
    if (all > 0) { const m = paint / all, t = .96 + speck * .08; d[k] = cr + (ink[0] * t - cr) * m; d[k + 1] = cg + (ink[1] * t - cg) * m; d[k + 2] = cb + (ink[2] * t - cb) * m; d[k + 3] = all * 255; }
    back.data[k + 3] = 255 * (nozzle ? paint : 1 - step(-1, 1, away - mid - line / 2));
  }
  g.putImageData(px, 0, 0); sg.putImageData(back, 0, 0);
  return { image, solid, x: ox, y: oy, edge };
}

// How far out a letter's paint comes on its left and right, in each row of a fine grid (rows with none: undefined)
const ROWS = 6, mask = sheet(1, 1), TALL = 30 * ROWS, WIDE = 40 * ROWS;
function sides(made) {
  if (mask.width !== WIDE) { mask.width = WIDE; mask.height = TALL; }
  const g = mask.getContext('2d', { willReadFrequently: true }), left = [], right = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, WIDE, TALL); g.setTransform(ROWS, 0, 0, ROWS, WIDE / 2, TALL / 3); draw(g, made.parts);
  const d = g.getImageData(0, 0, WIDE, TALL).data;
  for (let y = 0; y < TALL; y++) for (let x = 0; x < WIDE; x++) if (d[(y * WIDE + x) * 4 + 3] > 127) { const at = (x - WIDE / 2) / ROWS; left[y] ??= at; right[y] = at + 1 / ROWS; }
  return { left, right };
}
// What makes each letter the one it is, on its right and on its left: from where to where, from its top (0) to its bottom (1). Another letter never covers any of that. The rest (stems, feet, the ends of arms) can go under a little
const KEYS = { right: {}, left: {} };
for (const [side, list] of Object.entries({
  right: { 'BCDEGKOQSXZ02356890&?': [0, 1], 'PRF': [0, .66], 'I1!.-\'': [0, 1], 'T7': [0, .34], 'Y': [0, .5], '4': [.35, .85], 'L': [.7, 1], 'J': [.5, 1], 'A': [.1, .75], 'VW': [0, .8], 'UNMHK': [0, .3] },
  left: { 'CGOQSXZ02356890&?': [0, 1], 'I1!.-\'': [0, 1], 'T7': [0, .34], 'Y': [0, .5], '4': [.3, .85], 'J': [.45, 1], 'A': [.1, .75], 'VW': [0, .8], 'UNMHK': [0, .3], 'L': [0, .35] } })) for (const [set, at] of Object.entries(list)) for (const c of set) KEYS[side][c] = at;
// How far another letter may cover this one in each row: outlines just meeting, where it matters
function covers(outline, side, ch, line, deep) {
  const at = KEYS[side][ch], rows = outline[side], from = rows.findIndex((v) => v !== undefined), tall = rows.length - from;
  return Array.from({ length: TALL }, (_, y) => { const f = (y - from) / tall; return at && f >= at[0] - .04 && f <= at[1] + .04 ? -.6 * line : deep; });
}
// How far to the right of one letter the next has to stand, for their paint to overlap by `over` where they come closest, or by up to `deep` if there's still a lot of wall between the rest of them, but never by more than `least` allows in any row
const held = (a, b, least) => { let x = -99; for (let y = 0; y < TALL; y++) for (let k = -2; k <= 2; k++) if (a.right[y] !== undefined && b.left[y + k] !== undefined) x = Math.max(x, a.right[y] - b.left[y + k] - Math.min(least[y], least[y + k] ?? 99)); return x; };
function joined(a, b, over, deep, least) {
  const rows = [], apart = held(a, b, Array(TALL).fill(0)), stop = Math.max(apart - deep, held(a, b, least)); for (let y = 0; y < TALL; y++) if (a.right[y] !== undefined && b.left[y] !== undefined) rows.push(b.left[y] - a.right[y]);
  let x = Math.max(apart - over, stop); const open = () => rows.reduce((n, q) => n + Math.max(0, q + x), 0) / rows.length;
  while (rows.length && x - .1 > stop && open() > .5) x -= .1;
  return x;
}
// What's still open between two letters is filled by bending them towards each other there, each by not more than `most`. gap: how far apart they stand
function bent(a, b, one, two, gap, most, least) {
  const need = Array.from({ length: TALL }, (_, y) => one.right[y] !== undefined && two.left[y] !== undefined ? Math.min(most, Math.max(0, (two.left[y] + gap - one.right[y] + Math.min(.2, least[y])) * .5)) : 0);
  const even = (list, by) => list.map((_, y) => { let n = 0, sum = 0; for (let k = -by; k <= by; k++) if (list[y + k] !== undefined) { sum += list[y + k]; n++; } return n ? sum / n : undefined; }), pull = even(need, 5);
  for (const [made, { left, right }, s] of [[a, one, 1], [b, two, -1]]) {
    const L = even(left, 4), R = even(right, 4), seen = new Set(), move = (q) => {
      if (seen.has(q)) return; seen.add(q); const y = Math.max(0, Math.min(TALL - 1, Math.round(q[1] * ROWS + TALL / 3))); if (!pull[y] || L[y] === undefined) return;
      const far = (q[0] - L[y]) / Math.max(1, R[y] - L[y]); q[0] += s * pull[y] * clamp((s > 0 ? far : 1 - far) * 1.35);   // (its near side moves, and its far side stays)
    };
    for (const p of made.parts) { p.fill?.forEach((k) => k.forEach(move)); p.bar?.forEach(move); p.dots?.forEach(move); } made.slits.forEach((k) => k.forEach(move));
  }
}
const resized = (made) => { const s = sides(made), low = Math.min(...s.left.filter((v) => v !== undefined)), high = Math.max(...s.right.filter((v) => v !== undefined)); made.box[0] = low; made.box[2] = high; made.room[0] = Math.min(made.room[0], low); made.room[2] = Math.max(made.room[2], high); return s; };

// ---------- the whole word ----------
// design: { font, nozzle, colors: { fill, fade, line, shadow, shine, halo }, seed, plain: without the line under it }. Paints it in the middle of a canvas `w` by `h`, as large as fits, and gives that canvas
export function paint(text, design, w, h, most = 42) {
  const out = sheet(w, h), g = out.getContext('2d'), font = FONTS[design.font], nozzle = font.kind === 'line' ? NOZZLES[design.nozzle] : null, colors = design.colors, word = spelled(text);
  if (!word.trim()) return out;
  // where each letter stands
  const row = [], many = word.replace(/ /g, '').length; let pen = 0, top = 99, low = -99, end = 0, place = 0;
  [...word].forEach((ch, i) => {
    if (ch === ' ') { pen += 3.4 * (font.wide || 1); return; }
    const seed = design.seed + i * 7919 + ch.charCodeAt(0) * 131, from = word.lastIndexOf(' ', i) + 1, to = word.indexOf(' ', i), first = place - (i - from), made = shape(font, ch, nozzle, chance(seed), place, many, first, first + (to < 0 ? word.length : to) - from - 1), before = row[row.length - 1], roll = chance(seed + 3), block = font.kind === 'block'; let outline = nozzle ? null : resized(made); place++;
    let x = pen - made.box[0];
    if (outline && before && word[i - 1] !== ' ') {   // joined up, so that the word's one solid shape with one shadow
      const edge = font.line + (font.bumps || 0) * 1.3, old = before.outline, tight = block || font.outside, over = tight ? .1 + roll() * .2 : .25 + roll() * .35, deep = tight ? .7 : font.bumps ? .6 : 1, usual = font.pile === 'first' || !!font.pile && roll() < .45;
      const ways = [usual, !usual].map((above) => { const least = above ? covers(outline, 'left', ch, edge, deep) : covers(old, 'right', word[i - 1], edge, deep); return { above, least, near: joined(old, outline, over, deep, least) }; });   // above: the earlier letter's on top of this one. Whichever way round lets them stand closer, without covering anything that matters
      const { above, least, near } = ways[1].near < ways[0].near - .25 ? ways[1] : ways[0]; before.above = above;
      bent(before.made, made, old, outline, near, block ? .8 : font.outside ? .6 : 1, least); before.outline = resized(before.made); outline = resized(made);
      const again = above ? covers(outline, 'left', ch, edge, deep) : covers(before.outline, 'right', word[i - 1], edge, deep), two = row[row.length - 2];
      x = before.x + Math.max(near, held(before.outline, outline, again)); if (two?.outline && word[i - 2] !== ' ') x = Math.max(x, two.x + held(two.outline, outline, Array(TALL).fill(-.3)));
    }
    if (nozzle && before && word[i - 1] !== ' ' && roll() < font.joined) {   // the line runs on from the last letter into this one
      const a = before.made.parts.at(-1).dots.at(-1), b = made.parts[0].dots[0], from = [a[0] + before.x - x, a[1]], sag = .6 + roll() * 1.4, p = curve({ points: [[...from, 1], [(from[0] + b[0]) / 2, (from[1] + b[1]) / 2 + sag, 1], [b[0], b[1], 1]] });
      if (b[0] > from[0] + .8 && Math.abs(b[1] - from[1]) < 4) made.parts.unshift({ dots: p, thick: nozzle.wide / 2 }); const o = made.room; if (made.parts.length > 1 && made.parts[0].dots === p) for (const [u, v] of p) { o[0] = Math.min(o[0], u - 1); o[1] = Math.min(o[1], v - 1); o[2] = Math.max(o[2], u + 1); o[3] = Math.max(o[3], v + 1); }
    }
    row.push({ made, x, seed, outline }); end = x + made.box[2]; pen = end + (font.gap + (roll() - .5) * 2 * font.spread) * Math.min(1.2, (made.box[3] - made.box[1]) / 9); top = Math.min(top, made.room[1]); low = Math.max(low, made.room[3]);
  });
  const luck = chance(design.seed + word.length * 17);
  if (nozzle && !design.plain && luck() < font.swoosh) {   // and a line under the lot, a loose one or a zigzag
    const y = low + .2, o = (n) => (luck() - .5) * n, zig = luck() < .35, n = 5 + Math.floor(luck() * 4), marks = zig ? Array.from({ length: n }, (_, i) => [end * (1 - (i / (n - 1)) ** .8) + o(end * .06), y + (i % 2 ? 2 : 0) * (1 - i / n * .5) + o(1), 1, luck() < .7]) : [[-.5, y + 1.2 + o(1.4), .8], [end * .3, y + .4 + o(.8), 1], [end * .66, y + .9 + o(.8), 1], [end * .9, y + 1.4 + o(.6), 1], [end * 1.05, y + .2 + o(1.4), .9]];
    const p = curve({ points: marks }); p.forEach((q, i) => { q[1] += (cloud(i * .03, 5) - .5) * .5; });
    row.push({ made: { parts: [{ dots: p, thick: nozzle.wide / 2 }], slits: [], room: [Math.min(...p.map((q) => q[0])) - 1, Math.min(...p.map((q) => q[1])) - 1, Math.max(...p.map((q) => q[0])) + 1, Math.max(...p.map((q) => q[1])) + 1] }, x: 0, seed: design.seed + 77 }); low = y + 2.6;
  }
  const [dx, dy] = font.deep || [0, 0], start = Math.min(0, ...row.map((l) => l.x + l.made.room[0])), stop = Math.max(...row.map((l) => l.x + l.made.room[2])), rim = (nozzle ? nozzle.soft * .4 + nozzle.fuzz * 2.2 : 0) + (font.line || 0) + (font.halo || 0) + (font.bumps || 0) * .5 + .4, runs = (nozzle || font).drips ? 1 : 0, wide = stop - start + rim * 2 + Math.abs(dx), tall = low - top + rim * 2 + Math.abs(dy) + runs;
  const size = Math.min(w / wide, h / tall, most), left = (w - (start + stop + dx) * size) / 2, high = (h - (low + top + dy + runs * .6) * size) / 2;
  const letters = row.map(({ made, x, seed }) => { const s = spray(made, font, nozzle, colors, size, seed); return { ...s, x: Math.round(s.x + x * size + left), y: Math.round(s.y + high), seed }; });
  if (!nozzle) { const all = letters.splice(0), done = new Set(); while (done.size < all.length) for (let i = 0; i < all.length; i++) if (!done.has(i) && (!row[i].above || i === all.length - 1 || done.has(i + 1)) && (!i || row[i - 1].above || done.has(i - 1))) { done.add(i); letters.push(all[i]); } }   // (each one after whichever of its neighbours it's on top of)
  // behind them all
  if (font.deep || font.halo) {
    const whole = sheet(w, h), b = whole.getContext('2d'), flat = sheet(w, h), f = flat.getContext('2d'); for (const l of letters) f.drawImage(l.solid, l.x, l.y);
    const reach = Math.hypot(dx, dy) * size, steps = Math.max(1, Math.ceil(reach / 1.5)); for (let i = 0; i <= steps; i++) b.drawImage(flat, dx * size * i / steps, dy * size * i / steps);
    if (font.halo) {
      const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), half = sheet(hw, hh), q = half.getContext('2d', { willReadFrequently: true }); q.drawImage(whole, 0, 0, hw, hh);
      const far = distances(q.getImageData(0, 0, hw, hh).data, hw, hh), px = q.createImageData(hw, hh), c = rgb(colors.halo), width = font.halo * size / 2, fz = size * .07;
      for (let i = 0; i < hw * hh; i++) { const b = far[i] - width, p = Math.exp(-Math.max(0, b) / fz) * .55, a = b < 0 ? 1 : Math.max(1 - b, GRAIN[i * 7 & 65535] < p ? .8 : 0); if (a > 0) { px.data[i * 4] = c[0]; px.data[i * 4 + 1] = c[1]; px.data[i * 4 + 2] = c[2]; px.data[i * 4 + 3] = a * 255; } }
      q.putImageData(px, 0, 0); g.drawImage(half, 0, 0, w, h);
    }
    if (font.deep) { b.globalCompositeOperation = 'source-in'; b.fillStyle = colors.shadow; b.fillRect(0, 0, w, h); g.drawImage(whole, 0, 0); }
  }
  for (const l of letters) g.drawImage(l.image, l.x, l.y);
  // and what ran, or spat
  g.fillStyle = nozzle ? colors.fill : colors.line;
  for (const l of letters) {
    const r = chance(l.seed + 5), many = Math.floor((nozzle || font).drips + r()), n = l.edge.length;
    for (let i = 0; i < many; i++) {
      const at = Math.floor(n * (.15 + .7 * r())), y = l.edge[at]; if (y < 0) continue;
      const t = size * (.045 + r() * .05) * (nozzle ? 1.1 + nozzle.wide * .45 : 1), long = size * (.5 + r() * r() * 2.4), x = l.x + at, from = l.y + y - t * 2;
      g.globalAlpha = 1; g.beginPath(); g.moveTo(x - t * 1.9, from); g.quadraticCurveTo(x - t, from + t * 2, x - t * .8, from + long); g.arc(x, from + long, t * 1.25, Math.PI * .85, Math.PI * .15, true); g.quadraticCurveTo(x + t, from + t * 2, x + t * 1.9, from); g.fill();
    }
    for (let i = 0; i < (nozzle ? nozzle.spit : font.fuzz > .08 ? 5 : 0); i++) {
      const a = r() * 7, far = size * (1.5 + r() * 5), x = l.x + n / 2 + Math.cos(a) * far * .8, y = l.y + l.image.height / 2 + Math.sin(a) * far, q = size * (.02 + r() ** 4 * .17);
      r(); g.beginPath(); g.arc(x, y, Math.max(.8, q), 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1;
  return out;
}
