// ---------- Cream corner building ----------
// A five-storey New York corner building of cream-painted brick, with everything carved on it in brown stone: hoods over the windows, fans of stone over the lowest ones,
// bands round the walls and a deep cornice. It has a fire escape at the far end of its long side. At street level there's a grocery under a red awning, and round the corner
// a black awning over rolled-down shutters.
//
// Its front faces +z and is 9 m wide; its other finished side faces +x, for the corner. The shop can be walked into, and is one big room, empty for now.
// The flats are solid, but the fire escape can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, lettering, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const HALF = 4.5, FRONT = 8.25, BACK = -5, DEEP = -1;
const FLOORS = [4.3, 7.35, 10.4, 13.45], RISE = 3.05, LOW = 3.85, ROOF = 17.3, TOP = 17.6, OVER = .95;
const COLUMNS = [-3, 0, 3], SIDE = [6.75, 4.65, 2.55, .45, -1.65, -3.75];   // the windows' middles along the front, and along the side (as z). On the ground floor, the last one along the side is the flats' front door
const T = .2, SHOP = { left: -4.3, right: 4.3, back: -1, top: 3.15 }, DOOR = { x: -1, w: 1.3, h: 2.25 }, HEAD = 2.75, SPLIT = 1.9;   // the shop: its room, its door, the top of its windows, and where along the front the shutters start
const OUT = 1.05, RED = [-HALF + .1, SPLIT - .05], BLACK = [SPLIT + .1, 1.3];   // the awnings: the red one, and where the black one starts along the front and stops along the side
const ESCAPE = { middle: 2.7, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2c2450, 0x4b4278] };   // (along the side, x is -z)

const C = {
  wall: 0xecdcc0, wallLight: 0xfbeed6, wallDark: 0xcbb49e, stone: 0xa4683e, stoneLight: 0xc4874f, stoneDark: 0x74442f, sash: 0xf4ecdf, frame: 0x54304a, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f,
  shop: 0x5a2638, shopLight: 0x7c3a4a, red: 0xd8283a, redDark: 0xa81a38, cream: 0xffe9bd, cloth: 0x1b1430, clothLight: 0x30274a, shutter: 0x7a7494, shutterDark: 0x5a5478, yellow: 0xffd021, brick: 0xa1463c,
};

// What can be stood on and what's in the way (see solid.js)
export const creamcornerSolid = (() => {
  const list = [], F = FRONT, L = -HALF, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]), a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  wall(L, HALF, BACK, F, ROOF, SHOP.top); add(L, HALF, BACK, F, .035);
  wall(L, HALF, BACK, SHOP.back); wall(L, SHOP.left, BACK, F); wall(SHOP.right, HALF, BACK, F); wall(L, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  add(...RED, F, F + OUT, 2.8, 2.1, 2.34); add(BLACK[0], HALF + OUT, F, F + OUT, 2.6, 2.1); add(HALF, HALF + OUT, BLACK[1], F, 2.6, 2.1);
  add(L, HALF + OVER, F - .5, F + OVER, TOP, TOP - 1); add(HALF - .5, HALF + OVER, BACK, F, TOP, TOP - 1); add(L, L + .3, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1.4, 1, -3.4, -.9, ROOF + 2.3, ROOF); add(-3.7, -2.5, 1.6, 2.8, ROOF + 1.6, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(HALF + z0, HALF + z1, -x1, -x0, top, bottom), ESCAPE);
  list.ladders = [{ x: HALF + out, z: -along, turn: Math.PI / 2, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = [[SHOP.left, SHOP.right, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.red, dark: C.redDark, window: true }];
  return list;
})();

export function creamcornerGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, L = -HALF;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(HALF, 0, 0, Math.PI / 2), party = at(L, 0, 0, -Math.PI / 2), back = at(0, 0, BACK, Math.PI);   // each a frame with x along the wall and z out from it (along the side, x is -z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  // a course round both finished sides, standing `e` out
  const course = (hex, e, y0, y1, ink = -.05) => { box(null, hex, HALF - .06, HALF + e, y0, y1, BACK, F + e, ink); box(null, hex, L, HALF + e, y0, y1, F - .06, F + e, ink); };

  // ---- the walls ----
  box(null, C.wall, L, HALF, LOW, ROOF - .05, BACK, F, -.05);
  box(null, C.wall, L, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.wall, L, SHOP.left - .02, DEEP, LOW, SHOP.back - .02, F, 0); box(null, C.wall, SHOP.right + .02, HALF, DEEP, LOW, SHOP.back - .02, BLACK[1], 0);
  for (const [x, z] of [[L, BACK], [HALF, BACK], [L, F]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  // grooves between long courses of stone, round the lowest floor of flats, and big blocks up the corner
  for (let y = LOW + .5; y < FLOORS[1] - .4; y += .44) { box(front, C.wallDark, L, HALF, y, y + .045, 0, .014, 0); box(side, C.wallDark, -F, -BACK, y, y + .045, 0, .014, 0); }
  course(C.stone, .16, FLOORS[1] - .16, FLOORS[1] + .12, -.035); course(C.stoneLight, .24, FLOORS[1] + .12, FLOORS[1] + .2, -.025);
  for (const y of [FLOORS[2], FLOORS[3]]) course(C.wallLight, .07, y - .04, y + .1, -.025);
  const patch = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.wallLight : C.wallDark, x + u - w / 2, x + u + w / 2, y + k * .22, y + k * .22 + .17, 0, .03, 0); };
  for (const [x, y] of [[-1.5, 8.2], [1.5, 9.3], [-1.5, 12], [1.5, 11.2], [1.5, 14.6], [-4.1, 10.9], [4.1, 8.3], [-1.5, 15]]) patch(front, x, y);
  for (const [z, y] of [[5.7, 9.1], [3.6, 8.2], [1.5, 11.6], [7.7, 12.2], [5.7, 14.8], [-.6, 8.6], [3.6, 14.2], [-4.6, 9.4], [1.5, 1.2], [-.6, 2.4], [-2.7, 1.1]]) patch(side, -z, y);
  for (let i = 0; i < 12; i++) { patch(party, -4 + rand() * 11.4, 1 + i * 1.3); if (i % 3 === 0) patch(back, i % 2 ? 1.4 : -1.4, 1.6 + i * 1.2); }

  // ---- windows, each kind with its own brown stone over it: 'fan' (splayed blocks), 'hood' (a cap with a raised middle), 'cap' (a straight one) or none ----
  function windowAt(m, h, { over, cool = false, blind = false } = {}) {
    const w = .54, f = .1, own = .02 + .96 * rand();
    if (blind) { box(m, C.wallDark, -w, w, 0, h, 0, .02, .02); box(m, C.wall, -w + .1, w - .1, .1, h - .1, .02, .035, .012); }   // one that's been bricked up
    else {
      box(m, C.frame, -w - .06, w + .06, -.04, h + .05, 0, .06, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
      const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .088, 0));
      for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
      for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    }
    box(m, C.stoneLight, -w - .18, w + .18, -.18, -.03, 0, .24, .03);   // the sill
    if (over === 'fan') {
      for (const d of [-1, 1]) for (const [p, q, up] of [[.13, .36, .42], [.36, .6, .34]]) slab(m, p > .3 ? C.stone : C.stoneLight, [[d * p, h + .06], [d * q, h + .06], [d * q * 1.38, h + .06 + up], [d * p * 1.38, h + .06 + up]], 0, .13, .022);
      slab(m, C.stone, [[-.12, h + .03], [.12, h + .03], [.18, h + .6], [-.18, h + .6]], 0, .19, .03);
    } else if (over) {
      const e = w + .26, y = h + .1; for (const d of [-1, 1]) box(m, C.stone, d * (w + .1) - .09, d * (w + .1) + .09, h - .12, y + .04, 0, .17, .022);
      box(m, C.stone, -w - .16, w + .16, y, y + .16, 0, .19, .025);
      slab(m, C.stoneLight, over === 'cap' ? [[-e, y + .16], [e, y + .16], [e, y + .3], [-e, y + .3]] : [[-e, y + .16], [e, y + .16], [e, y + .3], [.34, y + .32], [.2, y + .46], [-.2, y + .46], [-.34, y + .32], [-e, y + .3]], 0, .3, .03);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const h = [1.85, 1.75, 1.75, 1.6][i], over = ['fan', 'hood', 'hood', 'cap'][i];
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .62, 0), h, { over, cool: k === 2 && i === 3 || k === 0 && i === 2 }));
    SIDE.forEach((z, k) => windowAt(put(side, -z, y + .62, 0), h, { over, blind: k === 1 && i > 0, cool: k === 0 && i < 3 && i !== 1 || k === 2 && i === 1 || k === 3 && i === 2 }));
    for (const x of [-2.7, 0, 2.7]) windowAt(put(back, x, y + .62, 0), h);
  });
  for (const z of SIDE.slice(3, 5)) windowAt(put(side, -z, 1.02, 0), 1.7, { over: 'cap' });
  for (const x of [-2.7, 0, 2.7]) windowAt(put(back, x, 1.02, 0), 1.75);
  box(side, C.stoneDark, -BLACK[1] + .1, -BACK, DEEP, .5, 0, .1, .03);   // the foot of the wall, along the side

  // ---- the flats' front door, at the far end of the side ----
  {
    const m = put(side, -SIDE[5], 0, 0), w = .56, h = 2.2;
    box(m, C.stoneDark, -w, w, 0, h, 0, .13, 0); lit(4.5, () => box(m, C.cream, -w + .17, w - .17, 1.12, h - .2, .13, .16, .02)); box(m, C.stoneDark, -.03, .03, 1.12, h - .2, .16, .175, 0); box(m, C.stone, -w + .17, w - .17, .24, .86, .13, .16, .02); ball(m, C.yellow, w - .1, 1, .18, .055);
    for (const d of [-1, 1]) box(m, C.stoneLight, d * (w + .11) - .11, d * (w + .11) + .11, 0, h + .1, 0, .2); box(m, C.stone, -w - .22, w + .22, h + .06, h + .36, 0, .24, .03); box(m, C.stoneLight, -w - .32, w + .32, h + .36, h + .48, 0, .38, .03);
    box(m, C.stoneLight, -w - .25, w + .25, -.4, .03, 0, .38, .02);
  }

  // ---- the cornice, round both sides: a band of carving, a row of small blocks, and brackets holding up the top ----
  course(C.wallLight, .06, TOP - 1.34, TOP - .84, -.025); course(C.stone, .16, TOP - .86, TOP - .56, -.035); course(C.stone, .7, TOP - .42, TOP - .22); course(C.stoneLight, OVER, TOP - .22, TOP, -.06);
  const along = (m, a, b, n) => { const w = (b - a) / n; for (let i = 0; i <= n; i++) { const x = a + i * w; slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + .09, TOP - .86, 0)), C.stoneLight, [[0, 0], [.22, 0], [.3, .16], [.62, .3], [.62, .46], [0, .46]], 0, .18, -.028); if (i < n) box(m, C.wallDark, x + w * .5 - .12, x + w * .5 + .12, TOP - 1.22, TOP - .98, .06, .09, .012); } };
  along(front, L + .15, HALF - .15, 12); along(side, -F + .15, -BACK - .15, 18);

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, L, HALF, ROOF - .05, ROOF, BACK + .02, F, 0);
  box(null, C.wallDark, L, L + .3, ROOF - .05, TOP, BACK, F, -.04); box(null, C.wallDark, L + .3, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.wall, -1.4, 1, ROOF, ROOF + 2.15, -3.4, -.9, -.055); box(null, C.stone, -1.55, 1.15, ROOF + 2.15, ROOF + 2.3, -3.55, -.75, -.05);
  { const m = at(-.2, ROOF, -.9); box(m, C.stoneDark, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.brick, -3.7, -2.5, ROOF, ROOF + 1.45, 1.6, 2.8, -.05); box(null, C.stoneDark, -3.8, -2.4, ROOF + 1.45, ROOF + 1.6, 1.5, 2.9, -.04);
  for (const [x, z] of [[-3.35, 1.95], [-2.85, 1.95], [-3.35, 2.45], [-2.85, 2.45]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, z), C.brick, null, -.03);

  escapeShape(kit, side, ESCAPE);

  // ---- the shop: big windows on either side of its door, then shutters round the corner ----
  {
    const H = HEAD, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
    const post = (m, x, w = .11) => { box(m, C.shop, x - w, x + w, DEEP, H, -T, .1, -.03); box(m, C.shopLight, x - w - .04, x + w + .04, DEEP, .28, -.1, .16, -.03); };
    const bay = (m, p, q, n) => { box(m, C.shop, p, q, DEEP, .5, -T, .05, .02); for (let i = 0; i < n; i++) { const w = (q - p) / n; box(m, C.shopLight, p + i * w + .1, p + (i + 1) * w - .1, .12, .4, .05, .08, .012); } box(m, C.metal, p, q, .5, .57, -T, .1, .02); box(m, C.metal, p, q, 2.2, 2.26, -.1, .06, 0); for (let i = 1; i < n; i++) { const x = p + (q - p) * i / n; box(m, C.metal, x - .03, x + .03, .5, H, -.1, .07, 0); } };
    box(null, C.shop, L, HALF, H, LOW, F - T, F, 0); box(null, C.shop, SHOP.right + .02, HALF, H, LOW, BLACK[1], F, 0);   // over them
    post(front, L + .13); bay(front, L + .24, a - .22, 3); post(front, a - .11); post(front, b + .11); bay(front, b + .22, SPLIT - .11, 2); post(front, SPLIT);
    box(front, C.shop, a - .02, b + .02, DOOR.h, DOOR.h + .1, -T, .06, .015); lit(4.5, () => box(front, C.cream, a, b, DOOR.h + .1, H, -.12, -.06, 0)); box(front, C.shopLight, a, b, -.4, .04, -T, .25, .02);
    // a rolled-down shutter from p to q along the wall
    const shutter = (m, p, q) => {
      box(m, C.shutter, p, q, DEEP, H, -T + .02, .04, .02); for (let y = .1; y < H - .35; y += .17) box(m, C.shutterDark, p, q, y, y + .035, .04, .052, 0);
      box(m, C.shutterDark, p, q, H - .34, H, 0, .22, .03); for (const x of [p, q]) box(m, C.shop, x - .09, x + .09, DEEP, H, -.02, .12, .025); box(m, C.metalDark, p, q, 0, .1, .04, .1, .015);
    };
    shutter(front, SPLIT + .2, HALF - .12); for (const [z0, z1] of [[F - .2, 5.95], [5.75, 3.7], [3.5, BLACK[1] + .12]]) shutter(side, -z0, -z1);
    box(null, C.shop, HALF - .17, HALF + .08, DEEP, H, F - .17, F + .08, -.045);

    // the signs: red boards with cream letters, one on each side
    const sign = (m, p, q, size) => { box(m, C.redDark, p, q, 2.92, 3.7, 0, .2, -.045); box(m, C.red, p + .09, q - .09, 3.01, 3.61, .2, .235, .012); lettering(kit, put(m, (p + q) / 2, 0, 0), 'GROCERY', size, C.cream, 3.12, .235); };
    sign(front, L + .1, HALF - .1, .4); sign(side, -7.6, -3, .36);

    // the awnings: red over the shop, and black from there round the corner. line: [x, z, and which way is out]
    const quad = (hex, a, b, c, d) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)), hex);
    for (const [line, dark, light, hem] of [[[[RED[0], F, 0, 1], [RED[1], F, 0, 1]], C.redDark, C.red, C.cream], [[[BLACK[0], F, 0, 1], [HALF, F, 1, 1], [HALF, BLACK[1], 1, 0]], C.cloth, C.clothLight, C.metalDark]]) {
      for (let i = 0; i < line.length - 1; i++) {
        const [p, q] = [line[i], line[i + 1]], n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .6)), on = (u, o, y) => { const v = p.map((k, j) => k + (q[j] - k) * u); return [v[0] + v[2] * o, y, v[1] + v[3] * o]; };
        for (let j = 0; j < n; j++) {
          const u = j / n, w = (j + 1) / n, hex = j % 2 ? dark : light;
          quad(hex, on(u, .1, 2.82), on(u, OUT, 2.34), on(w, OUT, 2.34), on(w, .1, 2.82)); quad(dark, on(w, .1, 2.79), on(w, OUT, 2.31), on(u, OUT, 2.31), on(u, .1, 2.79));
          quad(hex, on(u, OUT, 2.34), on(u, OUT, 2.1), on(w, OUT, 2.1), on(w, OUT, 2.34)); quad(dark, on(w, OUT - .02, 2.34), on(w, OUT - .02, 2.1), on(u, OUT - .02, 2.1), on(u, OUT - .02, 2.34));
        }
        quad(hem, on(0, OUT + .006, 2.19), on(0, OUT + .006, 2.15), on(1, OUT + .006, 2.15), on(1, OUT + .006, 2.19));
        for (const [y, o] of [[2.1, OUT], [2.34, OUT], [2.83, .1]]) { const a = on(0, o, y), b = on(1, o, y); add(new THREE.CylinderGeometry(.028, .028, Math.hypot(b[0] - a[0], b[2] - a[2]), 5).rotateZ(Math.PI / 2).rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])).translate((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2), INK); }
      }
      for (const [x, z, a, b] of [line[0], line[line.length - 1]]) { const p = [[x + a * .1, 2.79, z + b * .1], [x + a * OUT, 2.31, z + b * OUT], [x + a * OUT, 2.1, z + b * OUT], [x + a * .1, 2.62, z + b * .1]]; quad(light, ...p); quad(light, ...p.reverse()); }
    }

    // ---- inside: one big empty room ----
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const X0 = SHOP.left, X1 = SHOP.right, Z0 = SHOP.back, Z1 = F - T, Y = SHOP.top, plaster = 0xf2e2bc, low = 0x3f7a62, rail = 0x2a4a4a;
    inside(0xe8dcc4, X0, X1, -.2, .035, Z0, F - .02); { const n = 12, m = 13, w = (X1 - X0) / n, l = (Z1 - Z0) / m; for (let i = 0; i < n; i++) for (let j = i % 2; j < m; j += 2) inside(0xb8604a, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * l, Z0 + (j + 1) * l); }
    inside(plaster, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    // its walls, each with a painted lower part: [x0, x1, z0, z1] and which way it faces
    for (const [x0, x1, z0, z1, dx, dz] of [[X0, X1, Z0 - .02, Z0, 0, 1], [X1, X1 + .02, Z0, Z1, -1, 0], [X0 - .02, X0, Z0, Z1, 1, 0], [SPLIT + .11, X1, Z1, Z1 + .01, 0, -1]]) {
      const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(plaster, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(0xfff0cf, 0, .14, .03);
    }
    inside(plaster, X0, X1, H, Y, Z1 - .012, Z1);
    for (const x of [-2, 2]) for (const z of [1.2, 5.2]) { inside(C.metal, x - .16, x + .16, Y - .1, Y, z - .85, z + .85, -.02); inside(C.cream, x - .07, x + .07, Y - .19, Y - .1, z - .75, z + .75, -.018, 4.5); }   // fluorescent tubes
  }

  const out = kit.finish();
  out.userData.rooms = [[0, 2.4, 1.3], [0, 2.4, 5.2]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
