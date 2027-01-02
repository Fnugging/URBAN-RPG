// ---------- Shutter flats: the white and the brick ----------
// Two five-storey New York walk-ups that go side by side, each with a green fire escape, and a shop under a big bright signboard with two windows, the bigger of which has a steel roller shutter, down at night and up by day (shutters.js moves it).
// The white one is 8.5 m wide: plaster, with brown caps over its windows, a column of tiny ones, a bright red cornice and a red signboard.
// The brick one is 9.5 m wide and taller: dark red, with plain windows, a pale yellow cornice with a scroll at each end, and a white signboard over a long red awning.
//
// Their fronts face +z. Their sides are flat, to join a row, and plain, but for the white one's left, which has some windows, and some that are bricked up. Both shops can be walked into, and are empty for now, with nothing on their signs. The flats are solid,
// but there's a way up their fire escapes, from the lowest balcony to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const FRONT = 6, BACK = -6, DEEP = -1, LOW = 4.45, RISE = 3, FLOORS = [0, 1, 2, 3].map((i) => 4.65 + i * RISE), OVER = .9;
const T = .2, CEIL = 3.3, HEAD = 2.95, BACKWALL = -2.5, W = 1.25, H = 2.25;   // the shops: their ceiling, the top of their windows, their back wall, and the size of their doors
export const WHITEFLATS_WIDTH = 8.5, BRICKFLATS_WIDTH = 9.5;
// flats: the middle of their door. glass: the shop's window and door, from, to, and the middle of the door. shut: the window with the shutter, from, to, and its top. room: the inside, from and to, and its colours: walls, their lower part, the rail, the floor's two
const KINDS = {
  white: { half: WHITEFLATS_WIDTH / 2, roof: 16.9, top: 17.3, middle: 1.85, columns: [-3.05, .8, 2.95], small: -1.6, flats: -3.3, glass: [-2.5, 1.25, .45], shut: [1.55, 3.95, 2.6], room: [-2.65, 4, [0xf4ecdc, 0xc83a48, 0x7c2238, 0xe8dcc8, 0xc4b0a4]],
    wall: 0xf0e4d0, light: 0xfff6e2, dark: 0xcbb8ac, trim: 0xa85a3c, trimLight: 0xc87850, trimDark: 0x7a3c34, cornice: [0xa81c30, 0xd82c3c, 0xf04a4c], post: 0x8c2a38, sign: [0xd8283a, 0xfff4e0], door: 0x9c2c38, sash: 0x8c4a3c },
  brick: { half: BRICKFLATS_WIDTH / 2, roof: 17.5, top: 17.9, middle: .1, columns: [-3.5, -1.15, 1.25, 3.55], flats: -3.85, glass: [-2.9, -.3, -1.05], shut: [.05, 4.4, 2.34], room: [-3.05, 4.5, [0xf6e8c8, 0x3f8a7c, 0x28504a, 0xb87848, 0x945a3c]],
    wall: 0xa83c3c, light: 0xc4564a, dark: 0x7c2c38, trim: 0x8a4440, trimLight: 0xa65a50, trimDark: 0x64303a, cornice: [0xc8a860, 0xecd48c, 0xfff0b4], post: 0x5c4038, sign: [0xfff4e0, 0xd8283a], door: 0x7c3434, sash: 0x3a3154 },
};
const SILL = .58, BOX = .34;   // the bottom of the shop windows, and how big the housing is that a shutter rolls up into
const C = { glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, black: 0x2b2442, blackLight: 0x443a62, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0, steel: 0xa4acc0, steelDark: 0x7c84a0, red: 0xd8283a, redDark: 0x9c1c34, tags: [0x2fc0b0, 0xf0784c, 0xe85a9c, 0x8a6ae0] };
const escapeOf = (k) => ({ middle: k.middle, long: 2.1, floors: FLOORS, rise: RISE, top: k.top, over: OVER, colors: [0x1f6a5c, 0x3f9a84] });

// What can be stood on and what's in the way (see solid.js)
const solid = (k) => {
  const list = [], F = FRONT, S = k.half, lift = (y) => y === undefined ? undefined : y + PAVEMENT, [x0, x1] = k.room, a = k.glass[2] - W / 2, b = k.glass[2] + W / 2;
  const add = (p, q, z0, z1, top, bottom, end) => list.push([p, q, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (p, q, z0, z1, top = LOW, bottom) => list.push([p, q, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-S, S, BACK, F, k.roof, CEIL); add(-S, S, BACK, F, .035); wall(-S, S, BACK, BACKWALL); wall(-S, x0, BACK, F); wall(x1, S, BACK, F); wall(-S, a, F - T, F); wall(b, S, F - T, F); wall(a, b, F - T, F, LOW, H);
  if (k === KINDS.brick) add(k.glass[0] - .2, S, F, F + 1, 3.25, 2.6, 2.75);   // the awning
  add(-S, S, F - .4, F + OVER, k.top, k.top - 1); add(-S, S, BACK, BACK + .3, k.top, k.roof); add(-2.9, -.7, -3.6, -1.4, k.roof + 2.2, k.roof); add(1.5, 2.7, -.4, .8, k.roof + 1.6, k.roof);
  const [along, out] = escapeSolid((p, q, z0, z1, top, bottom) => add(p, q, F + z0, F + z1, top, bottom), escapeOf(k));
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(k.top) }];
  list.home = [[x0, x1, BACKWALL, F - T, lift(0), lift(CEIL)]];   // the camera goes through its walls
  list.doors = [{ x: k.glass[2], z: F - T / 2, turn: 0, way: 1, y: lift(0), w: W, h: H, color: k.post, dark: C.black, window: true }];
  return list;
};
export const whiteflatsSolid = solid(KINDS.white), brickflatsSolid = solid(KINDS.brick);

function geometry(seed, k) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const S = k.half, kit = shapes({ half: S, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, { roof: ROOF, top: TOP } = k, [X0, X1, colors] = k.room, white = k === KINDS.white;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-S, 0, 0, -Math.PI / 2), at(S, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  const across = (x, w) => new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, 0, 0));   // for an outline seen from the side, [out, y], made w wide

  // ---- the walls: hollow round the shop ----
  box(null, k.wall, -S, S, LOW, ROOF - .05, BACK, F, -.05); box(null, k.wall, -S, S, DEEP, LOW, BACK, BACKWALL - .02, 0); box(null, k.wall, -S, X0 - .02, DEEP, LOW, BACKWALL - .02, F - T, 0); box(null, k.wall, -S, X0 - .02, HEAD + .3, LOW, F - T, F, 0); box(null, k.wall, X1 + .02, S, DEEP, LOW, BACKWALL - .02, F, 0);
  for (const x of [-S, S]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .3, 6, 10).translate(x, (TOP + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y) => { for (const [u, j, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, j % 2 ? k.light : k.dark, x + u - w / 2, x + u + w / 2, y + j * .2, y + j * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of white ? [-.6, 1.9] : [-2.35, .05, 2.4]) if (rand() < (white ? .4 : .8)) bricks(front, x, y + .6 + rand());
  for (const m of sides) for (let i = 0; i < 15; i++) { const x = -4.6 + rand() * 9.2; bricks(m, white && m === sides[0] ? [-3.45, -1.15, 1.15, 3.45][i * 3 % 4] : x, .8 + i * 1.05); }   // (between the windows, where it has some)
  for (let i = 0; i < 8; i++) bricks(back, (i % 2 ? 1 : -1) * 1.2, 1.4 + i * 1.9);

  // ---- windows. cap: 'bow' (a brown cap with a curved top), 'flat' (a plain one) or none ----
  function windowAt(m, w, h, { cap, cool = false } = {}) {
    const f = Math.min(.09, w * .25), own = .02 + .96 * rand();
    box(m, C.black, -w - .05, w + .05, -.04, h + .05, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    if (w > .3) { const y = h * (cool ? .54 : .14); lit(2 + own, () => slab(m, C.shine, [[-w * .7, y], [-w * .7 + .18, y], [-w * .7 + .44, y + h * .26], [-w * .7 + .26, y + h * .26]], 0, .088, 0)); }
    for (const d of [-1, 1]) box(m, k.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .012);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .04, h * .5 + .04, .175], [h - f, h, .155]]) box(m, k.sash, -w, w, p, q, .08, z, .012);
    box(m, k.trim, -w - .16, w + .16, -.19, -.04, 0, .22, .028);
    if (cap === 'flat') box(m, k.trim, -w - .14, w + .14, h + .07, h + .25, 0, .16, .025);
    if (cap === 'bow') {
      for (const d of [-1, 1]) box(m, k.trim, d * (w + .11) - .06, d * (w + .11) + .06, -.04, h + .1, 0, .09, .02);
      const n = 8, arc = (r, y, up) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, h + y + up * (1 - u * u)]; });
      slab(m, k.trim, [[-w - .2, h + .08], [w + .2, h + .08], ...arc(w + .2, .26, .14)], 0, .17, .025); slab(m, k.trimLight, [...arc(w + .32, .36, .16), ...arc(w + .32, .25, .15).reverse()], 0, .3, .022); for (const d of [-1, 1]) box(m, k.trimLight, d * (w + .13) - .08, d * (w + .13) + .08, h - .06, h + .1, 0, .2, .018);
    }
    if (cool) { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const j of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, j, j + .05, .55, .565, 0); }
  }
  const COOL = white ? ['2,3', '0,1'] : ['0,1', '0,3', '3,3', '2,2'];
  FLOORS.forEach((y, i) => {
    const h = i === 3 ? 1.4 : white ? 1.6 : 1.75;
    k.columns.forEach((x, j) => windowAt(put(front, x, y + .55, 0), .5, h, { cap: white ? 'bow' : 'flat', cool: COOL.includes(j + ',' + i) }));
    if (white) windowAt(put(front, k.small, y + .95, 0), .21, .85, { cap: 'flat' });
    for (const x of [-2.6, 0, 2.6]) windowAt(put(back, x, y + .6, 0), .5, 1.5, { cool: rand() < .15 });
  });
  for (const x of [-2.6, 0, 2.6]) windowAt(put(back, x, 1.3, 0), .5, 1.6);

  // ---- the white one's open side: two columns of windows towards the back, a column of small ones for the stairs, and the rest bricked up long ago, a few of them mended since in another brick ----
  if (white) FLOORS.map((y) => y + .55).forEach((y, i) => [-4.6, -2.3, 0, 2.3, 4.6].forEach((x, j) => {
    const m = put(sides[0], x, y, 0), w = .52, h = i === 3 ? 1.4 : 1.6, pick = ((i + 1) * 7 + j * 3) % 11, hues = pick === 4 ? [0x9a8fa8, 0x8a7f9a, 0xa89cb4] : pick === 9 ? [0xb87850, 0xa86a48, 0xc88a5c] : [0xa84844, 0x963e40, 0xbc5a4c], n = Math.round(h / .2), d = h / n;
    if (j < 2) return windowAt(m, .5, h, { cap: 'flat', cool: j === 1 && i === 1 || j === 0 && i === 2 }); if (j === 2) return windowAt(put(sides[0], x, y + .4, 0), .24, .85, { cap: 'flat' });
    box(m, 0x5c3040, -w, w, 0, h, 0, .025, .03);
    for (let c = 0; c < n; c++) { const cuts = c % 2 ? [-w, -w + .17, .01, w - .17, w] : [-w, -.175, .175, w]; for (let q = 1; q < cuts.length; q++) box(m, hues[Math.floor(rand() * 3)], cuts[q - 1] + .014, cuts[q] - .014, c * d + .014, (c + 1) * d - .014, .025, .05, 0); }
    box(m, k.trim, -w - .16, w + .16, -.19, -.03, 0, .22, .028); box(m, k.trim, -w - .14, w + .14, h + .04, h + .24, 0, .16, .025);
  }));

  // ---- the cornice ----
  {
    const [dark, mid, pale] = k.cornice, big = (x, w) => { slab(across(x, w), mid, [[0, TOP - 1.3], [.12, TOP - 1.3], [.26, TOP - 1.1], [.3, TOP - .8], [.62, TOP - .55], [.66, TOP - .3], [0, TOP - .3]], 0, w, -.025); };
    box(front, dark, -S, S, TOP - 1.02, TOP - .3, 0, .12, .03); box(front, pale, -S, S, TOP - 1.1, TOP - .98, 0, .22, .022); box(front, mid, -S, S, TOP - .3, TOP - .18, 0, .74, .03); box(front, pale, -S, S, TOP - .18, TOP, 0, OVER, .045);
    const n = white ? 4 : 3, gap = (S * 2 - .5) / n;
    for (let i = 0; i <= n; i++) { const x = -S + .25 + i * gap; big(x, .26); if (i < n) { for (let j = 1; j < 5; j++) { const u = x + gap * j / 5; box(front, mid, u - .07, u + .07, TOP - .56, TOP - .3, .1, .5, .015); } box(front, mid, x + .28, x + gap - .28, TOP - .86, TOP - .66, .12, .16, .012); } }
    if (!white) for (const d of [-1, 1]) { const m = put(front, d * (S - .3), TOP, 0); slab(m, mid, [[-.28, 0], [.28, 0], [.24, .42], [0, .62], [-.24, .42]], .3, .84, -.03); ball(m, pale, 0, .3, .86, .16, -.02); }   // a scroll standing up at each end
  }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -S, S, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, k.dark, -S, S, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, k.dark, -S, S, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, k.light, -2.9, -.7, ROOF, ROOF + 2.05, -3.6, -1.4, -.05); box(null, k.trimDark, -3.02, -.58, ROOF + 2.05, ROOF + 2.2, -3.72, -1.28, -.045);
  { const m = at(-1.8, ROOF, -1.4); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, k.dark, 1.5, 2.7, ROOF, ROOF + 1.45, -.4, .8, -.05); box(null, k.trim, 1.4, 2.8, ROOF + 1.45, ROOF + 1.6, -.5, .9, -.04); for (const x of [1.8, 2.4]) for (const z of [-.1, .5]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), 0xc8705c, null, -.03);

  escapeShape(kit, front, escapeOf(k));

  // ---- the ground floor ----
  const [p, q, door] = k.glass, [u, v, top] = k.shut, a = door - W / 2, b = door + W / 2;
  box(null, k.post, X0 - .02, X1 + .02, HEAD, LOW, F - T, F, 0); box(front, k.trimDark, -S, S, LOW - .08, LOW + .08, 0, .2, .025);
  const posts = [[-S, k.flats - .68], [k.flats + .68, p], [q, u], [v, S]];
  for (const [x0, x1] of posts) { box(front, k.post, x0, x1, DEEP, HEAD + .3, -T, .06, .02); box(front, k.trimDark, x0, x1, DEEP, .4, 0, .11, .018); }
  {   // the signboard, blank, with a border
    const [hex, edge] = k.sign, x0 = white ? -S : p - .2, y0 = white ? 3.05 : 3.3; if (!white) { box(front, k.post, -S, p - .2, 2.9, LOW - .08, 0, .07, .02); box(front, k.trimLight, -S + .15, p - .35, 3.3, 4.1, .07, .1, .015); }
    box(front, hex, x0, S, y0, LOW - .1, 0, .24, .035); for (const [c, d, y, e] of [[x0 + .1, S - .1, y0 + .09, y0 + .15], [x0 + .1, S - .1, LOW - .25, LOW - .19], [x0 + .1, x0 + .16, y0 + .09, LOW - .19], [S - .16, S - .1, y0 + .09, LOW - .19]]) box(front, edge, c, d, y, e, .24, .255, 0);
  }
  if (!white) {   // the awning, with a yellow hem
    const x0 = p - .2, w = S - x0, mid = (x0 + S) / 2; slab(across(mid, w), C.red, [[0, 2.72], [1, 2.72], [1, 2.78], [0, 3.3]], 0, w, -.03); box(front, C.yellow, x0, S, 2.5, 2.74, .97, 1.01, -.018);
    for (let i = 1; i < 7; i++) slab(across(x0 + w * i / 7, .04), C.redDark, [[0, 3.29], [1.005, 2.78], [1.005, 2.8], [0, 3.315]], 0, .04, 0);
  }
  {   // the flats' door
    const m = put(front, k.flats, 0, 0); box(m, C.black, -.68, .68, DEEP, HEAD + .3, -T, -.08, 0); box(m, k.door, -.52, .52, .05, 2.3, -.08, 0, .018); lit(4.5, () => box(m, C.lamp, -.34, .34, 1.15, 2.1, 0, .025, .015)); for (const x of [-.11, .11]) box(m, k.door, x - .02, x + .02, 1.15, 2.1, .025, .035, 0); box(m, k.door, -.34, .34, 1.6, 1.64, .025, .035, 0);
    box(m, k.trimDark, -.34, .34, .25, .95, 0, .025, .012); ball(m, C.yellow, .43, 1.05, .05, .05); box(m, k.trimDark, -.68, .68, 2.3, 2.42, -.08, .04, .015); lit(4.5, () => box(m, C.lamp, -.56, .56, 2.46, 2.82, -.08, -.04, 0)); box(m, C.step, -.68, .68, -.4, .05, -.1, .2, .02);
  }
  {   // the shop's window and door
    for (const [c, d] of [[p, a], [b, q]]) if (d - c > .1) { box(front, k.post, c, d, DEEP, .5, -T, .03, .015); box(front, k.trimLight, c, d, .5, .58, -T, .09, .015); box(front, C.black, c, d, HEAD - .08, HEAD, -.14, .04, .01); for (const x of [c + .035, d - .035, ...(d - c > 1.3 ? [(c + d) / 2] : [])]) box(front, C.black, x - .035, x + .035, .58, HEAD, -.13, .04, .008); }
    box(front, C.black, a, b, H, H + .09, -T, .05, .012); lit(4.5, () => box(front, C.lamp, a, b, H + .09, HEAD, -.12, -.06, 0)); box(front, C.step, a, b, -.4, .04, -T, .22, .02);
    // the big window: a panel under it, panes in a steel frame with a shine on each, and a board over it
    box(front, k.post, u, v, DEEP, SILL - .08, -T, .03, .015); box(front, k.trimLight, u, v, SILL - .08, SILL, -T, .09, .015); box(front, k.post, u, v, top, HEAD + .1, -T, .02, 0);
    const n = Math.round((v - u) / 1.35), w = (v - u - .07) / n;
    for (let i = 0; i <= n; i++) { const x = u + .035 + i * w; box(front, C.black, x - .035, x + .035, SILL, top, -.13, .04, .008); }
    for (const y of [SILL + .03, top - .55, top - .03]) box(front, C.black, u, v, y - .03, y + .03, -.13, .035, .008);
    for (let i = 0; i < n; i++) { const x = u + .2 + i * w; slab(front, C.shine, [[x, SILL + .3], [x + .05, SILL + .3], [x + .42, SILL + 1.1], [x + .37, SILL + 1.1]], -.07, -.06, 0); }
    // the shutter's tracks down either side, and its housing: a steel box, open underneath, with the drum it rolls up on inside, and a bolted plate at each end
    for (const x of [u + .01, v - .01]) { box(front, C.metalDark, x - .05, x + .05, -.1, top + .06, .03, .1, .012); box(front, C.metal, x - .05, x + .05, -.1, top + .06, .16, .19, .01); box(front, C.metalDark, x + (x < (u + v) / 2 ? -.05 : .03), x + (x < (u + v) / 2 ? -.03 : .05), -.1, top + .06, .1, .16, 0); }
    const housing = [[.03, 0], [.05, 0], [.05, BOX - .03], [.2, BOX - .03], [BOX - .03, BOX - .13], [BOX - .03, 0], [BOX, 0], [BOX, BOX - .12], [.22, BOX], [.03, BOX]].map(([z, y]) => [z, top + y]);
    slab(across((u + v) / 2, v - u + .1), C.steel, housing, 0, v - u + .1, -.018);
    for (const x of [u - .06, v + .06]) { slab(across(x, .04), C.metalDark, [[.02, top - .03], [BOX + .03, top - .03], [BOX + .03, top + BOX - .1], [.24, top + BOX + .03], [.02, top + BOX + .03]], 0, .04, -.015); }
    for (let x = u + .5; x < v - .2; x += .85) box(front, C.steelDark, x - .012, x + .012, top + .02, top + BOX - .14, BOX, BOX + .008, 0);   // (the joins in it)
    add(new THREE.CylinderGeometry(.09, .09, v - u, 12).rotateZ(Math.PI / 2).translate((u + v) / 2, top + .17, .17), C.steelDark, front, -.012);
  }

  // ---- inside: one empty room ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const Z0 = BACKWALL, Z1 = F - T, Y = CEIL, [plaster, low, rail, tile, tileDark] = colors;
    inside(tile, X0, X1, -.2, .035, Z0, F - .02);
    if (white) { const n = 10, m = 12, w = (X1 - X0) / n, l = (Z1 - Z0) / m; for (let i = 0; i < n; i++) for (let j = i % 2; j < m; j += 2) inside(tileDark, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * l, Z0 + (j + 1) * l); }
    else for (let i = 1, n = Math.round((X1 - X0) / .4); i < n; i++) { const w = (X1 - X0) / n, x = X0 + i * w, z = Z0 + .5 + (i * 2.9) % 7; inside(tileDark, x, x + .025, .03, .04, Z0, Z1); inside(tileDark, x, x + w, .03, .04, z, z + .025); }
    inside(plaster, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    for (const [x0, x1, z0, z1, dx, dz] of [[X0, X1, Z0 - .02, Z0, 0, 1], [X1, X1 + .02, Z0, Z1, -1, 0], [X0 - .02, X0, Z0, Z1, 1, 0]]) { const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(plaster, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03); }
    inside(plaster, X0, X1, HEAD, Y, Z1 - .012, Z1); for (const [c, d] of [[X0, p], [q, u], [v, X1]]) if (d > c) inside(plaster, c, d, 0, HEAD, Z1 - .012, Z1);
    inside(low, u, v, 0, SILL - .04, Z1 - .012, Z1); inside(rail, u, v, SILL - .04, SILL, Z1 - .03, Z1); inside(plaster, u, v, top, HEAD, Z1 - .012, Z1);   // round the window with the shutter
    for (const x of [X0 + 1.6, X1 - 1.6]) for (const z of [-1, 2.6]) { inside(C.metal, x - .16, x + .16, Y - .09, Y, z, z + 2, -.016); for (const d of [-.09, .09]) inside(0xf2fbff, x + d - .035, x + d + .035, Y - .16, Y - .09, z + .08, z + 1.92, -.01, 4.5); }   // fluorescent tubes
  }

  const out = kit.finish(), c = (X0 + X1) / 2;
  out.userData.rooms = [[c, 2.4, 0], [c, 2.4, 3.8]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
// The curtain of the shutter, on its own because it moves: slats with a bar along the bottom, and what's been painted on them. `up` is how far it goes to be open, and whatever is then over `top` is rolled up.
export const shutterOf = (key) => {
  const k = KINDS[key], [u, v, head] = k.shut;
  return { up: head - .14, top: head + .17 + PAVEMENT, build() {
    const kit = shapes({ bend(p) { p.y += PAVEMENT; } }), { at, box, slab } = kit, front = at(0, 0, FRONT + .1), white = key === 'white', high = head + .1;
    box(front, C.steelDark, u + .03, v - .03, .04, high, .012, .03, 0); for (let y = .1; y < high; y += .17) box(front, C.steel, u + .05, v - .05, y, y + .135, .03, .055, .008);
    box(front, C.metalDark, u + .03, v - .03, 0, .1, .005, .06, .012); kit.light = 3.5; for (let y = .1; y < high; y += .17) box(front, C.steel, u + .05, v - .05, y, y + .13, 0, .012, 0); kit.light = 0;   // (the back of it is seen from in the shop)
    const stroke = (hex, pts, w, z) => pts.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = pts[i], n = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / n * w, dy = (y1 - y0) / n * w; slab(front, hex, [[x0 - dx - dy, y0 - dy + dx], [x0 - dx + dy, y0 - dy - dx], [x1 + dx + dy, y1 + dy - dx], [x1 + dx - dy, y1 + dy + dx]], .054, z, 0); });
    const tag = (x, y, size, hex, edge) => { const pts = [[0, .1], [.15, .9], [.45, .2], [.7, .95], [.85, .15], [1.2, .2], [1.1, .6], [.95, .5], [1.35, .9], [1.7, .75], [1.45, .5], [1.75, .25], [1.4, .05]].map(([c, d]) => [x + c * size, y + d * size]); stroke(edge, pts, .1 * size, .063); stroke(hex, pts, .055 * size, .071); };
    if (white) tag(u + .5, 1.5, .75, C.tags[2], 0xf4b8d0); else { tag(u + .25, .6, 1.1, C.tags[0], C.black); tag(u + 2.4, .75, 1, C.tags[1], C.redDark); }
    return kit.finish();
  } };
};

export const whiteflatsGeometry = ({ seed = 1 } = {}) => geometry(seed, KINDS.white), brickflatsGeometry = ({ seed = 1 } = {}) => geometry(seed, KINDS.brick);
