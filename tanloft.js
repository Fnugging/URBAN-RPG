// ---------- Tan loft building ----------
// A narrow old New York workshop building of tan brick: wide black windows of many small panes under splayed stone, a row of five little arched ones at the top,
// a plain black cornice, and a tall black iron shop front between brick piers: a glass door with a big window on either side.
//
// Its front faces +z and is 7.6 m wide. Its sides are flat, to join a row, and plain. The shop can be walked into, and is one long room, empty for now. The floors above are solid.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';

export const TANLOFT_WIDTH = 7.6;
const HALF = TANLOFT_WIDTH / 2, FRONT = 4.5, BACK = -4.5, DEEP = -1, LOW = 4.35, ROOF = 15.9, TOP = 16.2, OVER = .7;
const COLUMNS = [-2.35, 0, 2.35], ROWS = [[5.1, 2.1], [8.2, 1.75], [10.9, 1.6]], ARCHES = [-2.6, -1.3, 0, 1.3, 2.6];   // the windows' middles, each floor's sill and how tall its windows are, and the little ones at the top
const T = .2, EDGE = 3.34, SHOP = { x0: -3.45, x1: 3.45, back: -3.6, top: 3.75 }, DOOR = { x: 0, w: 1.25, h: 2.3 }, HEAD = 3.55, BAR = 2.5, POSTS = [-1.12, 1.12];   // the shop: where the iron stops, its room, its door, the top of its glass, the bar across that, and the iron columns

const C = {
  brick: 0xb8a274, light: 0xd2be90, dark: 0x8c7854, pale: 0xe2d2a8, stone: 0xccb698, stoneLight: 0xe6d8bc, stoneDark: 0x94806c, black: 0x2b2442, blackLight: 0x443a62, blackDark: 0x1f1834,
  glass: 0x35b8f0, shine: 0xd6f6ff, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, red: 0xd8283a,
};

// What can be stood on and what's in the way (see solid.js)
export const tanloftSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-HALF, HALF, BACK, F, ROOF, SHOP.top); add(-HALF, HALF, BACK, F, .035);
  wall(-HALF, HALF, BACK, SHOP.back); wall(-HALF, SHOP.x0, BACK, F); wall(SHOP.x1, HALF, BACK, F); wall(-HALF, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - .8); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(-1.1, 1, -3, -1, ROOF + 2.2, ROOF); add(1.9, 2.9, -.6, .6, ROOF + 1.5, ROOF);
  list.home = [[SHOP.x0, SHOP.x1, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.black, dark: C.blackLight, window: true }];
  return list;
})();

export function tanloftGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, BACK, F, -.05); box(null, C.brick, -HALF, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0);
  for (const d of [-1, 1]) { const [p, q] = d < 0 ? [-HALF, SHOP.x0 - .02] : [SHOP.x1 + .02, HALF]; box(null, C.brick, p, q, DEEP, LOW, SHOP.back - .02, F, 0); }
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .4, 6, 10).translate(x, (TOP + DEEP) / 2 - .2, z), INK);
  const bricks = (m, x, y, n = 3) => { for (let k = 0; k < n; k++) { const u = [0, .27, -.15, .2, -.1][k], w = [.5, .44, .4, .5, .42][k]; if (rand() < .85) box(m, [C.dark, C.light, C.pale][Math.floor(rand() * 3)], x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); } };
  for (const [x, y, n] of [[-1.2, 5.3, 5], [1.18, 6.4, 4], [-3.35, 6.1, 3], [3.35, 5.2, 4], [-1.18, 8.3, 4], [1.2, 9.1, 3], [3.35, 8.5, 3], [-3.35, 9.4, 4], [1.18, 11.2, 4], [-1.2, 11.9, 3], [3.35, 11.8, 3], [-3.35, 11.1, 3], [-.2, 4.5, 2], [2.2, 4.5, 2], [-2.6, 4.5, 2]]) bricks(front, x, y, n);
  for (const m of sides) for (let i = 0; i < 13; i++) bricks(m, -3.4 + rand() * 6.8, 1 + i * 1.12);
  for (let i = 0; i < 6; i++) bricks(back, i % 2 ? 1.2 : -1.2, 1.6 + i * 2.2);
  // courses that stand out: under the top row of windows, over it, and along the lowest sills
  for (const [y, h, e] of [[13.2, .14, .1], [13.34, .08, .16], [15, .12, .1]]) box(front, C.light, -HALF, HALF, y, y + h, 0, e, .025);
  for (let x = -HALF + .08; x < HALF - .1; x += .2) box(front, C.dark, x, x + .1, 13.08, 13.2, 0, .07, .012);   // brick ends under them

  // ---- windows: black, with many small panes, under a fan of stone with a keystone ----
  function windowAt(m, w, h, across, dress) {
    const own = .02 + .96 * rand(), f = .08;
    box(m, C.black, -w - .06, w + .06, -.05, h + .06, 0, .07, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .085, 0));
    lit(2 + own, () => slab(m, C.shine, [[-w * .72, h * .12], [-w * .4, h * .12], [w * .05, h * .4], [-w * .27, h * .4]], 0, .093, 0));
    for (const d of [-1, 1]) box(m, C.black, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .012);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .185], [h - f, h, .155]]) box(m, C.black, -w, w, p, q, .08, z, .012);
    for (let i = 1; i < across; i++) { const x = -w + i * w * 2 / across; box(m, C.black, x - .016, x + .016, 0, h, .09, .125, 0); } for (const y of [h * .25, h * .75]) box(m, C.black, -w, w, y - .016, y + .016, .09, .125, 0);
    box(m, C.stoneLight, -w - .17, w + .17, -.2, -.05, 0, .22, .03);
    if (dress) {
      for (const d of [-1, 1]) for (const [p, q] of [[.15, .46], [.46, w + .06]]) slab(m, p > .3 ? C.stone : C.stoneLight, [[d * p, h + .07], [d * q, h + .07], [d * q * 1.16, h + .43], [d * p * 1.16, h + .43]], 0, .09, .018);
      slab(m, C.stoneLight, [[-.14, h + .05], [.14, h + .05], [.2, h + .58], [-.2, h + .58]], 0, .16, .025);
    }
  }
  for (const [y, h] of ROWS) { for (const x of COLUMNS) windowAt(put(front, x, y, 0), .76, h, 4, true); for (const x of COLUMNS) windowAt(put(back, x, y, 0), .6, Math.min(h, 1.8), 3); }
  for (const x of COLUMNS) windowAt(put(back, x, 13.6, 0), .5, 1.1, 2);
  // the little arched ones, each in an arch of brick
  for (const x of ARCHES) {
    const m = put(front, x, 13.62, 0), w = .4, up = .62, own = .02 + .96 * rand(), arc = (r, z = 0) => Array.from({ length: 11 }, (_, i) => [r * Math.cos(i / 10 * Math.PI), up + r * Math.sin(i / 10 * Math.PI) + z]);
    slab(m, C.light, [...arc(w + .24), ...arc(w + .06).reverse()], 0, .1, .02); for (const d of [-1, 1]) box(m, C.stoneLight, d * (w + .15) - .11, d * (w + .15) + .11, up - .12, up, 0, .13, .015);
    slab(m, C.black, [[-w - .05, -.04], [w + .05, -.04], ...arc(w + .05)], 0, .06, .02); lit(1 + own, () => slab(m, C.glass, [[-w + .05, .06], [w - .05, .06], ...arc(w - .05)], 0, .085, 0));
    lit(2 + own, () => slab(m, C.shine, [[-.24, .16], [-.12, .16], [.08, .48], [-.04, .48]], 0, .093, 0));
    box(m, C.black, -.02, .02, 0, up + w - .03, .08, .13, 0); box(m, C.black, -w, w, up - .1, up - .05, .08, .13, 0); box(m, C.stoneLight, -w - .14, w + .14, -.15, -.03, 0, .2, .025);
  }

  // ---- the cornice: a plain black one, over a row of blocks ----
  box(front, C.blackDark, -HALF, HALF, TOP - .8, TOP - .38, 0, .16); box(front, C.black, -HALF, HALF, TOP - .4, TOP - .2, 0, .52); box(front, C.blackLight, -HALF, HALF, TOP - .2, TOP, 0, OVER, .05);
  for (let i = 0; i < 15; i++) { const x = -HALF + .22 + i * (HALF * 2 - .44) / 14; box(front, C.blackLight, x - .08, x + .08, TOP - .6, TOP - .4, .16, .4, .018); }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, -1.1, 1, ROOF, ROOF + 2.05, -3, -1, -.05); box(null, C.black, -1.22, 1.12, ROOF + 2.05, ROOF + 2.2, -3.12, -.88, -.045);
  { const m = at(-.05, ROOF, -1); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, 1.9, 2.9, ROOF, ROOF + 1.35, -.6, .6, -.05); box(null, C.stoneDark, 1.8, 3, ROOF + 1.35, ROOF + 1.5, -.7, .7, -.04); for (const z of [-.28, .28]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(2.4, ROOF + 1.75, z), C.light, null, -.03);

  // ---- the shop front ----
  {
    const H = HEAD, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2, [P0, P1] = POSTS;
    // the brick piers, with stripes of pale stone near the ground
    for (const d of [-1, 1]) { const p = d < 0 ? -HALF : EDGE + .02, q = d < 0 ? -EDGE - .02 : HALF; box(front, C.brick, p, q, DEEP, LOW, -T, .06, .02); for (const [y, h, hex] of [[-.2, .7, C.stone], [.78, .16, C.stoneLight], [1.3, .16, C.stoneLight], [1.82, .16, C.stoneLight]]) box(front, hex, p, q, y, y + h, .06, .1, .014); for (const y of [2.5, 3.2]) bricks(put(front, 0, 0, .06), (p + q) / 2, y, 1); }
    // the beam over it all, with rivets along it, and a ledge
    box(null, C.black, -EDGE - .02, EDGE + .02, H, LOW, F - T, F, 0); box(front, C.black, -EDGE - .1, EDGE + .1, H + .1, LOW - .12, 0, .16, .03); box(front, C.blackLight, -EDGE - .16, EDGE + .16, LOW - .14, LOW, 0, .28, .03); box(front, C.blackLight, -EDGE - .1, EDGE + .1, H + .02, H + .12, 0, .2, .02);
    for (let i = 0; i < 16; i++) { const x = -EDGE + .12 + i * (EDGE * 2 - .24) / 15; box(front, C.blackLight, x - .03, x + .03, H + .32, H + .38, .16, .185, 0); }
    // iron columns, on feet, with rivets up them
    for (const x of [-EDGE + .08, P0, P1, EDGE - .08]) { box(front, C.black, x - .09, x + .09, DEEP, H + .04, -T, .13, .025); box(front, C.blackLight, x - .13, x + .13, DEEP, .3, -.1, .19, .025); box(front, C.blackLight, x - .13, x + .13, H - .16, H + .02, -.05, .18, .02); for (let y = .55; y < H - .3; y += .42) box(front, C.blackLight, x - .025, x + .025, y, y + .05, .13, .15, 0); }
    // the bar across, and the small windows over it, each in two
    for (const [p, q, open] of [[-EDGE + .17, P0 - .09, true], [P0 + .09, P1 - .09], [P1 + .09, EDGE - .17, true]]) {
      box(front, C.black, p, q, BAR, BAR + .16, -T, .1, .02); if (!open) { box(front, C.black, p, q, BAR + .16, H, -T, -.12, 0); lit(4.5, () => box(front, C.lamp, p + .08, q - .08, BAR + .24, H - .08, -.12, -.08, 0)); }
      box(front, C.black, (p + q) / 2 - .035, (p + q) / 2 + .035, BAR + .14, H, -.12, .05, .01);
    }
    // the glass door, between two narrow panels
    for (const [u, v] of [[P0 + .09, a], [b, P1 - .09]]) { box(front, C.black, u, v, DEEP, BAR, -T, .04, .015); box(front, C.blackLight, u + .08, v - .08, .3, 1.1, .04, .06, .01); box(front, C.blackLight, u + .08, v - .08, 1.25, BAR - .15, .04, .06, .01); }
    box(front, C.black, a, b, DOOR.h, BAR, -T, .05, .015); box(front, C.stoneDark, P0, P1, -.4, .04, -T, .28, .02); ball(front, C.red, P0, 2.2, .2, .1, -.02);   // (the red thing is its bell)
    // the big windows either side of it, each over an iron panel
    for (const [p, q] of [[-EDGE + .17, P0 - .09], [P1 + .09, EDGE - .17]]) { box(front, C.black, p, q, DEEP, .72, -T, .05, .02); box(front, C.blackLight, p + .1, q - .1, .14, .6, .05, .075, .012); box(front, C.blackLight, p, q, .72, .8, -T, .13, .02); }

    // ---- inside: one long empty room, with bare brick down its sides and a floor of wide boards ----
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const { x0: X0, x1: X1, back: Z0, top: Y } = SHOP, Z1 = F - T, plaster = 0xf0dcc0;
    inside(0xa8703f, X0, X1, -.2, .035, Z0, F - .02); for (let i = 1; i < 16; i++) { const x = X0 + i * (X1 - X0) / 16, z = Z0 + .8 + (i * 2.9) % 6; inside(0x7c4c30, x, x + .025, .03, .04, Z0, Z1); inside(0x7c4c30, x, x + (X1 - X0) / 16, .03, .04, z, z + .025); }
    inside(plaster, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02); inside(plaster, X0, X1, 0, Y, Z0 - .02, Z0); inside(0x54304a, X0, X1, 0, .16, Z0, Z0 + .03);
    for (const d of [-1, 1]) {
      const wall = (hex, y0, y1, z0, z1, o) => inside(hex, d < 0 ? X0 - .02 : X1 - o, d < 0 ? X0 + o : X1 + .02, y0, y1, z0, z1);
      wall(0xb8724a, 0, Y, Z0, Z1, 0); wall(0x54304a, 0, .16, Z0, Z1, .03); for (let i = 0; i < 46; i++) { const y = .3 + Math.floor(rand() * 16) * .21, z = Z0 + .2 + rand() * (Z1 - Z0 - .9); wall([0xd08a5a, 0x9a5a3e, 0xdca070][i % 3], y, y + .165, z, z + .44, .012); }
    }
    inside(C.black, X0, X1, H, Y, Z1 - .012, Z1); for (const [p, q, y] of [[X0, P0, .72], [P0, a, BAR + .1], [b, P1, BAR + .1], [P1, X1, .72]]) inside(C.black, p, q, 0, y, Z1 - .012, Z1); inside(C.black, P0, P1, BAR + .02, H, Z1 - .012, Z1);
    for (const z of [-1.6, 1.4]) { inside(C.black, X0, X1, Y - .24, Y, z - .09, z + .09, -.02); }   // iron beams
    for (const x of [-1.7, 1.7]) for (const z of [-2.4, .1, 2.7]) { box(null, INK, x - .012, x + .012, 2.96, Y, z - .012, z + .012, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.08, .32, .22, 10).translate(x, 2.88, z), C.black, null, -.02); kit.light = 4.5; ball(null, C.yellow, x, 2.77, z, .115, 0); kit.light = 0; }
  }

  const out = kit.finish();
  out.userData.rooms = [[0, 2.6 + PAVEMENT, .6]];   // where the shop's light comes from, for lamplight.js
  return out;
}
