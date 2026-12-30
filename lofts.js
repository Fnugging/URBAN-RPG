// ---------- Lofts ----------
// An old five-storey New York warehouse turned into flats: brick with pale stone blocks up both edges, three arched windows a floor with a keystone over each,
// a chequered band of brick under a plain dark cornice, a fire escape, and a dark iron shopfront on a low loading step. In the shopfront, from the left: the shop's window,
// its door, and the front door of the flats.
//
// It stands on y = 0 with its front facing +z. Its sides are flat, so that they join into a row, LOFT_WIDTH apart. `seed` picks the look, round and round through LOOKS.
// The shop can be walked into, and is one big room, empty for now. The fire escape can be climbed from floor to floor, and by a ladder over the cornice to the roof.
import * as THREE from 'three';
import { shapes, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';

export const LOFT_WIDTH = 9.05;
const HALF = LOFT_WIDTH / 2, FRONT = 8.2, BACK = -5, DEEP = -1;
const FLOORS = [3.8, 6.9, 10, 13.1], RISE = 3.1, LOW = 3.7, ROOF = 17.2, TOP = 17.5, OVER = .75, COLUMNS = [-2.75, 0, 2.75], HIGH = 1.95, HIGH_TOP = 1.75;
// the fire escape: as in shopflats.js, but its stairs go up to the left
const LONG = 2.2, LANE = 1.4, DEPTH = LANE + 1.1, STAIR = 1.3, TREADS = 10, GO = STAIR * 2 / 9, LADDER_X = -1.85;
// the shop: the height of its floor and of the loading step outside, how far that stands out, the top of its windows, its ceiling, and its walls
const G = .3, STEP_OUT = 1, HEAD = 2.95, CEIL = 3.35, ROOM = .2, END = 4.3, BACKWALL = .9, BOXED = 7.2, POST = .17;
const DOOR = { w: 1.3, h: 2.15 };

const C = { sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, gold: 0xffd021, cream: 0xffe9bd, roof: 0x43365f, stone: 0x9a8a9c, stoneDark: 0x6a5c78 };
// SPLITS: where the shop's window stops and its door's bay stops. escape: where the middle of the fire escape is, and its two colours
const LOOKS = [
  { brick: 0xbe3f38, light: 0xd9594a, dark: 0x96303a, stone: 0xe6cfb8, stoneDark: 0xb79a94, checks: [0x7c2434, 0xd9594a], cornice: [0x2a2145, 0x3b3060], wood: 0x27405c, woodLight: 0x3b5c80, door: 0x3b5c80, wall: 0xd8b48c, low: 0x5c7288, floor: [0xb07a50, 0x935f40], splits: [-1.45, 1.35], escape: [-.35, 0xb4b0d4, 0xd8d4ee] },
  { brick: 0xffefb8, light: 0xfffbe0, dark: 0xd8b888, stone: 0xe6bc86, stoneDark: 0xb98f6c, checks: [0x8a7c90, 0xf0dcc0], cornice: [0x2a2145, 0x3b3060], wood: 0x2c3148, woodLight: 0x484f70, door: 0x484f70, wall: 0xc8b8a4, low: 0x70607c, floor: [0x9c7458, 0x805a48], splits: [-1.05, 1.6], escape: [.75, IRON, IRON_LIGHT] },
];

// What can be stood on and what's in the way (see solid.js)
const solids = LOOKS.map((L) => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, [A, B] = L.splits, E = L.escape[0];
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  const mid = (A + B) / 2;
  wall(-HALF, HALF, BACK, F, ROOF, CEIL); add(-HALF, HALF, BACK, F, G); add(-HALF, HALF, F, F + STEP_OUT, G); add(-HALF, HALF, F, F + .2, LOW, HEAD);
  wall(-HALF, HALF, BACK, BACKWALL); wall(-HALF, -END, BACK, F); wall(END, HALF, BACK, F); wall(B, END, BOXED, F);
  wall(-END, mid - DOOR.w / 2, F - ROOM, F); wall(mid + DOOR.w / 2, B, F - ROOM, F); wall(mid - DOOR.w / 2, mid + DOOR.w / 2, F - ROOM, F, LOW, G + DOOR.h);
  add(-HALF, HALF, F - .5, F + OVER, TOP, TOP - .8); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(-3.6, -1.2, -3.4, -.9, ROOF + 2.3, ROOF); add(2.4, 3.6, 1.2, 2.4, ROOF + 1.6, ROOF);
  FLOORS.forEach((y) => { for (const x of COLUMNS) add(x - .78, x + .78, F, F + .26, y + .6, y + .42); });
  const D = DEPTH, S = STAIR, put = (x0, x1, z0, z1, top, bottom) => add(E - x1, E - x0, F + z0, F + z1, top, bottom);   // (turned round, left for right)
  FLOORS.forEach((y, i) => {
    if (!i) put(-LONG, LONG, 0, D, y, y - .1);
    else { put(-LONG, LONG, 0, LANE, y, y - .1); put(-LONG, -S, LANE, D, y, y - .1); put(S - .02, LONG, LANE, D, y, y - .1); }
    if (i < FLOORS.length - 1) for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * RISE / TREADS; put(x, x + GO, LANE + .04, D, h, h - .3); }
    put(-LONG, LONG, D - .06, D + .02, y + .95, y - .1);
    for (const s of [-1, 1]) put(s * LONG - .04, s * LONG + .04, 0, D, y + .95, y - .1);
  });
  list.ladders = [{ x: E - LADDER_X, z: F + OVER + .16, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = [[-END, END, BACKWALL, F - ROOM, lift(G), lift(CEIL)]];   // the camera goes through its walls
  list.doors = [{ x: mid, z: F - ROOM / 2, turn: 0, way: -1, y: lift(G), w: DOOR.w, h: DOOR.h, color: L.woodLight, dark: L.wood, window: true }];
  return list;
});
export const loftSolid = (seed = 1) => solids[(seed - 1) % LOOKS.length];

export function loftGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const L = LOOKS[(seed - 1) % LOOKS.length], F = FRONT, [A, B] = L.splits, mid = (A + B) / 2, kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn)), front = at(0, 0, F);
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  const CAP = TOP - 1.75;   // where the brick stops and the chequered band starts
  box(null, L.brick, -HALF, HALF, LOW - .1, TOP - .7, BACK, F, -.05);
  box(null, L.dark, -HALF, HALF, DEEP, LOW - .1, BACK, BACKWALL - .03, 0); for (const d of [-1, 1]) box(null, L.dark, d < 0 ? -HALF : END + .03, d < 0 ? -END - .03 : HALF, DEEP, LOW - .1, BACKWALL - .03, F - ROOM, 0);
  // the stone blocks up both edges, long and short by turns
  for (const d of [-1, 1]) for (let y = LOW + .06, i = 0; y < CAP - .3; y += .47, i++) { const w = i % 2 ? .4 : .62, x0 = d < 0 ? -HALF : HALF - w; box(front, i % 5 === 2 ? L.stoneDark : L.stone, x0, x0 + w, y, Math.min(y + .42, CAP), 0, .07, .022); }
  // odd bricks, or on the painted one patches where the paint has worn
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .6], [.3, 1, .5], [-.16, 2, .48]]) if (rand() < .85) box(m, k % 2 ? L.light : L.dark, x + u - w / 2, x + u + w / 2, y + k * .24, y + k * .24 + .18, 0, .03, .016); };
  for (const [x, y] of [[-1.38, 4.6], [1.38, 5.9], [-1.4, 8.6], [1.4, 7.6], [-1.38, 11.3], [1.36, 11.9], [1.4, 14.4], [-1.38, 14.7]]) bricks(front, x, y);
  kit.proud = true; for (const d of [-1, 1]) for (let i = 0; i < 9; i++) bricks(at(d * HALF, 0, 0, d * Math.PI / 2), -5.5 + rand() * 9, 1.8 + i * 1.6 + rand()); kit.proud = false;

  // ---- windows, each under a low arch, with a stone at either end of it and a keystone ----
  const arc = (r, y, rise) => Array.from({ length: 9 }, (_, i) => { const u = 1 - i / 4; return [u * r, y + rise * (1 - u * u)]; });
  function windowAt(m, h, { plain = false, cool = false } = {}) {
    const x = .62, f = .1, own = .02 + .96 * rand(), rise = .26, up = h - rise;
    const pane = (hex, e, z, ink) => slab(m, hex, [[-x - e, -e], [x + e, -e], ...arc(x + e, up, rise + e)], 0, z, ink);
    pane(C.sash, .05, .06, .045); lit(1 + own, () => pane(C.glass, 0, .08, 0));
    const g = .33, y = h * (cool ? .46 : .1); lit(2 + own, () => slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.35, y + h * .26], [-x * .75 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, up + .04, .08, .16, .02);
    slab(m, C.sash, [...arc(x, up, rise), ...arc(x, up - f * 1.2, rise).reverse()], .08, .16, .015);
    for (const [a, b, e] of [[0, f, .16], [h * .48 - .055, h * .48 + .055, .18]]) box(m, C.sash, -x, x, a, b, .08, e, .02);
    box(m, C.sash, -.03, .03, f, up + rise - .1, .08, .13, 0);
    box(m, L.stone, -x - .2, x + .2, -.18, 0, 0, .25, .03);
    if (plain) return;
    slab(m, L.stoneDark, [...arc(x + .24, up + .04, rise + .22), ...arc(x + .03, up + .02, rise + .03).reverse()], 0, .1, .025);   // the arch
    for (const d of [-1, 1]) box(m, L.stone, d < 0 ? -x - .5 : x + .02, d < 0 ? -x - .02 : x + .5, up - .14, up + .12, 0, .16, .025);
    slab(m, L.stone, [[-.12, h - .02], [.12, h - .02], [.2, h + .42], [-.2, h + .42]], 0, .24, .03);
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .54, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .54, .555, 0); }
  }
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x) => windowAt(put(front, x, y + .6, 0), i === 3 ? HIGH_TOP : HIGH, { cool: Math.abs(x - L.escape[0]) > 2.7 && i > 0 && rand() < .45 }));
    for (const x of [-2.7, 0, 2.7]) windowAt(at(x, y + .6, BACK, Math.PI), HIGH, { plain: true });
  });

  // ---- the chequered band and the cornice ----
  {
    const [dark, light] = L.cornice, n = 18, w = LOFT_WIDTH / n;
    box(front, L.stoneDark, -HALF, HALF, CAP - .06, CAP + .06, 0, .1, .02); box(front, L.checks[0], -HALF, HALF, CAP + .06, TOP - .75, 0, .05, 0);
    for (let k = 0; k < 2; k++) for (let i = k; i < n; i += 2) box(front, L.checks[1], -HALF + i * w + .02, -HALF + (i + 1) * w - .02, CAP + .12 + k * .43, CAP + .5 + k * .43, .05, .15, .018);
    box(null, dark, -HALF, HALF, TOP - .78, TOP - .52, F - .5, F + .28, -.04); box(null, light, -HALF, HALF, TOP - .52, TOP - .28, F - .5, F + .52, -.045); box(null, dark, -HALF, HALF, TOP - .28, TOP, F - .5, F + OVER, -.05);
  }

  // ---- the roof ----
  box(null, C.roof, -HALF, HALF, TOP - .95, ROOF, BACK, F, 0); box(null, L.dark, -HALF, HALF, TOP - 1, TOP, BACK, BACK + .3, -.04);
  box(null, L.light, -3.6, -1.2, ROOF, ROOF + 2.15, -3.4, -.9, -.055); box(null, L.cornice[1], -3.75, -1.05, ROOF + 2.15, ROOF + 2.3, -3.55, -.75, -.05);   // the hut over the stairs
  { const m = at(-2.4, ROOF, -.9); box(m, L.door, -.5, .5, 0, 1.85, 0, .06); ball(m, C.gold, .32, .9, .1, .07); }
  box(null, L.dark, 2.4, 3.6, ROOF, ROOF + 1.45, 1.2, 2.4, -.05); box(null, L.stoneDark, 2.3, 3.7, ROOF + 1.45, ROOF + 1.6, 1.1, 2.5, -.04);

  // ---- the fire escape: drawn with its stairs going up along +x, about its own middle, then turned round left for right ----
  {
    const D = DEPTH, S = STAIR, [E, hex, pale] = L.escape, X = (x) => E - x;
    const iron = (x0, x1, y0, y1, z0, z1, c = hex) => box(front, c, X(x1), X(x0), y0, y1, z0, z1, -.014);
    const flat = (points, z0, z1, c = hex) => slab(front, c, points.map(([x, y]) => [X(x), y]).reverse(), z0, z1, -.014);
    const slats = (x0, x1, z0, z1, y) => { for (let z = z0 + .05; z < z1 - .02; z += .15) iron(x0, x1, y - .06, y, z, z + .085, pale); for (const x of [x0, x1 - .06]) iron(x, x + .06, y - .12, y - .02, z0, z1); };
    FLOORS.forEach((y, i) => {
      if (!i) slats(-LONG, LONG, .15, D, y); else { slats(-LONG, LONG, .15, LANE, y); slats(-LONG, -S, LANE, D, y); slats(S, LONG, LANE, D, y); }
      for (const k of [.12, .52, .9]) { iron(-LONG, LONG, y + k, y + k + .055, D - .05, D + .01); for (const d of [-1, 1]) iron(d * LONG - .03, d * LONG + .03, y + k, y + k + .055, 0, D); }
      for (let k = 0; k <= 16; k++) { const x = -LONG + .025 + (LONG * 2 - .05) * k / 16; iron(x - .02, x + .02, y - .1, y + .92, D - .04, D); }
      for (const d of [-1, 1]) for (let k = 0; k <= 9; k++) { const z = .025 + (D - .05) * k / 9; iron(d * LONG - .02, d * LONG + .02, y - .1, y + .92, z - .02, z + .02); }
      iron(-LONG, LONG, y - .13, y - .02, D - .06, D + .02);
      const drop = i ? .85 : .3, a = i ? 0 : .3;   // its brackets
      for (const d of [-1, 1]) slab(put(front, X(d * (LONG - .3)) + .035, y - .1, 0, -Math.PI / 2), hex, [[a, -drop], [a + .1, -drop], [D - .1, -.06], [D - .1, 0], [0, 0]], 0, .07, -.02);
      if (i === FLOORS.length - 1) return;
      const up = (x) => (x + S) / (S * 2) * RISE * .97;
      for (const w of [LANE + .06, D - .1]) { flat([[-S, y - .06], [-S + .22, y - .06], [S, y + up(S) - .24], [S, y + up(S)]], w, w + .05); flat([[-S + .3, y + up(-S + .3) + .72], [S - .3, y + up(S - .3) + .72], [S - .3, y + up(S - .3) + .78], [-S + .3, y + up(-S + .3) + .78]], w, w + .04); }
      for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * RISE / TREADS; iron(x, x + GO, h - .05, h, LANE + .07, D - .07, pale); }
    });
    // the ladders: one pulled up out of reach of the pavement, and one over the cornice
    const ladder = (z, y0, y1, over) => {
      const m = put(front, X(LADDER_X), 0, z);
      for (const d of [-.27, .27]) { box(m, hex, d - .03, d + .03, y0, y1 + .85, -.03, .03, -.018); box(m, hex, d - .03, d + .03, y1 + .8, y1 + .86, -over, .03, -.018); box(m, hex, d - .03, d + .03, y1, y1 + .84, -over - .03, -over + .03, -.018); }
      for (let y = y0 + .25; y < y1; y += .33) box(m, pale, -.27, .27, y - .025, y + .025, -.025, .025, -.014);
    };
    ladder(DEPTH + .1, FLOORS[0] - .5, FLOORS[0] + 1.9, .06); ladder(OVER + .16, FLOORS[FLOORS.length - 1], TOP, .7);
  }

  // ---- the shopfront: iron posts, and between them a window, the shop's door and the front door of the flats ----
  {
    const R = -ROOM, w = L.wood, l = L.woodLight, trim = new THREE.Color(l).lerp(new THREE.Color(0xffffff), .16).getHex();
    box(null, C.stoneDark, -HALF, HALF, DEEP, G - .07, F - ROOM, F + STEP_OUT - .05, 0); box(null, C.stone, -HALF, HALF, G - .1, G, F - .02, F + STEP_OUT, -.03);   // the loading step
    for (let i = 1; i < 6; i++) { const x = -HALF + i * LOFT_WIDTH / 6; box(null, C.stoneDark, x - .015, x + .015, G - .02, G + .006, F, F + STEP_OUT - .02, 0); }
    // the beam over it all, and its ledge
    box(front, w, -HALF, HALF, HEAD, LOW, R, .1, 0); box(front, trim, -HALF, HALF, LOW - .14, LOW + .02, 0, .3, .03); box(front, l, -HALF, HALF, HEAD - .02, HEAD + .1, 0, .16, .02);
    for (const [a, b] of [[-HALF + .3, A - .1], [A + .1, B - .1], [B + .1, HALF - .3]]) box(front, l, a, b, HEAD + .2, LOW - .24, .1, .13, .015);
    for (const [x, half] of [[-HALF + POST, POST], [A, POST], [B, POST], [HALF - POST, POST]]) {   // the posts
      box(front, w, x - half, x + half, DEEP, LOW - .14, R, .16, .025); box(front, l, x - half + .07, x + half - .07, G + .5, HEAD - .3, .16, .185, .012);
      box(front, trim, x - half - .03, x + half + .03, G, G + .34, 0, .21, .022); box(front, trim, x - half - .03, x + half + .03, HEAD - .2, HEAD - .04, 0, .22, .022);
    }
    // the window
    const a0 = -HALF + POST * 2, a1 = A - POST;
    box(front, w, a0, a1, DEEP, G + .6, R, .05, 0); box(front, l, a0 + .14, a1 - .14, G + .13, G + .47, .05, .08, .015); box(front, trim, a0, a1, G + .58, G + .67, -.1, .13, .02);
    box(front, w, a0, a1, 2.42, 2.52, -.08, .06, .015); for (let i = 1; i < 4; i++) { const x = a0 + (a1 - a0) * i / 4; box(front, w, x - .025, x + .025, 2.52, HEAD, -.07, .05, 0); }
    // the shop's door, glass on either side of it and over it
    const b0 = A + POST, b1 = B - POST, d0 = mid - DOOR.w / 2, d1 = mid + DOOR.w / 2, top = G + DOOR.h;
    for (const x of [d0 - .05, d1 + .05]) box(front, w, x - .05, x + .05, DEEP, HEAD, R, .06, .015);
    box(front, w, b0, b1, top, top + .1, R, .06, .015);
    for (const [p, q] of [[b0, d0 - .1], [d1 + .1, b1]]) if (q - p > .1) { box(front, w, p, q, DEEP, G + .7, R, .03, 0); box(front, l, p + .06, q - .06, G + .14, G + .58, .03, .05, .01); }
    for (const x of [mid]) box(front, w, x - .025, x + .025, top + .1, HEAD, -.07, .05, 0);
    // the front door of the flats: a pair, with lit glass in each and over them
    const c0 = B + POST, c1 = HALF - POST * 2, c = (c0 + c1) / 2, wide = Math.min(.92, (c1 - c0) / 2);
    box(front, w, c0, c1, DEEP, HEAD, R, -.08, 0);
    for (const d of [-1, 1]) {
      const p = d < 0 ? c - wide : c + .02, q = d < 0 ? c - .02 : c + wide;
      box(front, L.door, p, q, G + .02, top, -.08, -.02, .02); box(front, w, p + .14, q - .14, G + .16, G + .72, -.02, .01, .012);
      lit(4.5, () => box(front, C.gold, p + .16, q - .16, G + .92, top - .2, -.02, .005, .018)); box(front, w, (p + q) / 2 - .02, (p + q) / 2 + .02, G + .92, top - .2, .005, .02, 0); ball(front, C.gold, c + d * .11, G + 1, .03, .045);
      lit(4.5, () => box(front, C.gold, p + .06, q - .06, top + .14, HEAD - .1, -.08, -.05, .015));
    }
  }

  // ---- inside the shop: one big empty room ----
  {
    const Z = F - ROOM, b = (hex, x0, x1, y0, y1, z0, z1, ink = 0, k = 3.5) => lit(k, () => box(null, hex, x0, x1, y0, y1, z0, z1, ink));
    b(L.floor[0], -END, END, -.1, G, BACKWALL, F - .02);
    for (let x = -END + .43; x < END - .1; x += .43) b(L.floor[1], x - .014, x + .014, G - .01, G + .005, BACKWALL, Z);
    b(C.cream, -END - .02, END + .02, CEIL, CEIL + .03, BACKWALL, F - .02);
    for (const [x0, x1, z0, z1, dx, dz] of [[-END - .02, END + .02, BACKWALL - .02, BACKWALL, 0, 1], [END, END + .02, BACKWALL, BOXED, -1, 0], [-END - .02, -END, BACKWALL, Z, 1, 0], [B, END, BOXED, BOXED + .02, 0, -1], [B, B + .02, BOXED, Z, -1, 0]]) {
      const e = (hex, y0, y1, o) => b(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(L.wall, G, CEIL, 0); e(L.low, G, G + 1, .012); e(L.wood, G + 1, G + 1.06, .03); e(L.wood, G, G + .15, .03);
    }
    b(L.wall, -END, B, HEAD, CEIL, Z - .012, Z); b(L.low, -END, A - .1, G, G + .6, Z - .012, Z);
    b(L.wood, B + .02, END, G, CEIL, Z + .02, Z + .04); b(L.wood, END, END + .02, G, CEIL, BOXED, F);   // (behind the boxed-in corner, seen when its front is cut away)
    for (const [x, z] of [[-2.3, 2.7], [2.3, 2.7], [-2.3, 6], [1, 6]]) {
      b(INK, x - .012, x + .012, 2.72, CEIL, z - .012, z + .012); lit(3.5, () => add(new THREE.CylinderGeometry(.08, .3, .2, 10).translate(x, 2.75, z), L.woodLight, null, -.018)); lit(4.55, () => ball(null, C.gold, x, 2.65, z, .11, -.018));
    }
  }
  const out = kit.finish();
  out.userData.rooms = [[0, 2.5 + PAVEMENT, 4.4]];   // where the shop's light comes from, for lamplight.js
  return out;
}
