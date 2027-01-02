// ---------- Black-capped flats ----------
// A narrow five-storey New York apartment building: dark red brick, with a heavy black cap like a raised eyebrow over every window, and a plain brick top with no cornice.
// Its ground floor is one wide shop front, glass from side to side between two pale pillars, under a big ribbed metal sign.
//
// Its front faces +z and is 8 m wide. Its side at -x has windows from the second floor up, for where it stands beside something open; the other is flat and plain, to join a row.
// The shop can be walked into, and is empty for now; its sign is blank. The flats are solid.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';

export const BLACKCAP_WIDTH = 8;
const HALF = BLACKCAP_WIDTH / 2, FRONT = 6, BACK = -6, DEEP = -1;
const LOW = 5.3, RISE = 2.85, FLOORS = [0, 1, 2, 3].map((i) => 5.4 + i * RISE), ROOF = 16.95, TOP = 17.6, COLUMNS = [-2.85, -.95, .95, 2.85], FLANK = [3.7, .3];
const T = .2, CEIL = 3.95, BAY = 3.45, DOOR = { x: 2.55, w: 1.25, h: 2.4 }, ROOM = { x0: -3.7, x1: 3.7, back: -1.6 };   // the shop: BAY is half its front's width.

const C = {
  brick: 0xb4383a, light: 0xcc5248, dark: 0x8c2a38, top: 0xa04a3e, cap: 0x2f3450, capLight: 0x4a5274, capDark: 0x1e2238, steel: 0xc4c6d4, steelLight: 0xe2e2ea, steelDark: 0x8c8ea8, pillar: 0xb4b2c0, pillarDark: 0x8a88a0,
  black: 0x2b2442, blackLight: 0x443a62, sash: 0x2b2442, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0,
};

// What can be stood on and what's in the way (see solid.js)
export const blackcapSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-HALF, HALF, BACK, F, ROOF, CEIL); add(-HALF, HALF, BACK, F, .035);
  wall(-HALF, HALF, BACK, ROOM.back); wall(-HALF, ROOM.x0, BACK, F); wall(ROOM.x1, HALF, BACK, F); wall(-HALF, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  for (const [z0, z1] of [[F - .3, F], [BACK, BACK + .3]]) add(-HALF, HALF, z0, z1, TOP, ROOF);
  add(-HALF, HALF, F, F + .5, LOW, CEIL + .05); add(-2.8, -.6, -4, -1.8, ROOF + 2.2, ROOF); add(1.4, 2.6, -.6, .6, ROOF + 1.6, ROOF);
  list.home = [[ROOM.x0, ROOM.x1, ROOM.back, F - T, lift(0), lift(CEIL)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.metalDark, dark: C.blackLight, window: true }];
  return list;
})();

export function blackcapGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  // ---- the walls: hollow round the shop ----
  box(null, C.brick, -HALF, HALF, LOW, ROOF, BACK, F, -.05); box(null, C.brick, -HALF, HALF, DEEP, LOW, BACK, ROOM.back - .02, 0);
  box(null, C.brick, -HALF, ROOM.x0 - .02, DEEP, LOW, ROOM.back - .02, F, 0); box(null, C.brick, ROOM.x1 + .02, HALF, DEEP, LOW, ROOM.back - .02, F, 0); for (const [p, q] of [[ROOM.x0 - .02, -BAY], [BAY, ROOM.x1 + .02]]) box(null, C.brick, p, q, DEEP, LOW, F - T, F, 0); box(null, C.brick, -BAY, BAY, CEIL, LOW, F - T, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .1, 6, 10).translate(x, (TOP + DEEP) / 2 - .05, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-1.9, 0, 1.9]) if (rand() < .55) bricks(front, x, y + .75 + rand() * .5);
  for (let i = 0; i < 16; i++) { bricks(sides[1], -4.6 + rand() * 9.2, .8 + i); bricks(sides[0], i % 3 ? -4.8 + rand() * 3.2 : 2, i < 3 ? 3.2 + i * .7 : .8 + i); }
  for (let i = 0; i < 8; i++) bricks(back, (i % 2 ? 1 : -1) * 1.2, 1.4 + i * 1.9);

  // ---- windows, in black. capped: with the heavy cap and a sill on blocks; the others have a plain stone over them ----
  function windowAt(m, w, h, { capped = false, cool = false } = {}) {
    const f = .09, own = .02 + .96 * rand();
    box(m, C.black, -w - .07, w + .07, -.04, h + .05, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const y = h * (cool ? .54 : .14); lit(2 + own, () => slab(m, C.shine, [[-w * .7, y], [-w * .7 + .18, y], [-w * .7 + .44, y + h * .26], [-w * .7 + .26, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .012);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .175], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .012);
    if (cool) { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .05, .55, .565, 0); }
    if (!capped) { box(m, C.dark, -w - .14, w + .14, -.17, -.02, 0, .18, .02); box(m, C.dark, -w - .14, w + .14, h + .07, h + .3, 0, .1, .02); return; }
    box(m, C.cap, -w - .2, w + .2, -.18, -.03, 0, .26, .025); for (const d of [-1, 1]) box(m, C.capDark, d * (w + .06) - .08, d * (w + .06) + .08, -.32, -.18, 0, .18, .018);
    // the cap: low shoulders that come down beside the window, and a curve between them
    const W = w + .28, n = 10, curve = (r, low, up) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, low + up * (1 - u * u)]; });
    const shape = (o, z0, z1, hex, ink) => slab(m, hex, [[W - .2 + o, h - .2 - o], [W + o, h - .2 - o], [W + o, h + .26 + o], ...curve(W - .14 + o, h + .3 + o, .2), [-W - o, h + .26 + o], [-W - o, h - .2 - o], [-W + .2 - o, h - .2 - o], ...curve(W - .2 + o, h + .04 - o, .06).reverse()], z0, z1, ink);
    shape(0, 0, .2, C.cap, .028);
    const rim = curve(W - .12, h + .32, .2), under = curve(W - .12, h + .23, .2); slab(m, C.capLight, [...rim, ...under.reverse()], .2, .3, .016);
    for (const d of [-1, 1]) { box(m, C.capLight, d * (W - .08) - .13, d * (W - .08) + .13, h + .2, h + .31, .1, .3, .016); box(m, C.capDark, d * (W - .1) - .07, d * (W - .1) + .07, h - .3, h - .18, 0, .16, .014); }
    slab(m, C.capLight, [[-.09, h + .1], [.09, h + .1], [.16, h + .64], [-.16, h + .64]], .1, .36, .02);
  }
  const COOL = ['0,1', '2,3'];
  FLOORS.forEach((y, i) => {
    const h = [1.72, 1.6, 1.5, 1.35][i];
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .52, 0), .48, h, { capped: true, cool: COOL.includes(k + ',' + i) }));
    FLANK.forEach((z, k) => windowAt(put(sides[0], z, y + .52, 0), .5, 1.5, { cool: k === 1 && i === 2 }));
    for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, y + .6, 0), .5, 1.4, { cool: rand() < .15 });
  });
  for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, 1.4, 0), .5, 1.6);

  // ---- the plain top, and the roof: the hut over the stairs, and a chimney ----
  box(null, C.top, -HALF, HALF, ROOF - .1, TOP - .1, F - .3, F + .03, -.03); box(null, C.capDark, -HALF, HALF, TOP - .1, TOP, F - .36, F + .09, -.025); box(front, C.dark, -HALF, HALF, ROOF - .2, ROOF - .08, 0, .08, .018);
  box(null, C.top, -HALF, HALF, ROOF - .1, TOP, BACK, BACK + .3, -.04); box(null, C.roof, -HALF, HALF, ROOF, ROOF + .02, BACK + .3, F - .3, 0);
  box(null, C.light, -2.8, -.6, ROOF, ROOF + 2.05, -4, -1.8, -.05); box(null, C.capDark, -2.92, -.48, ROOF + 2.05, ROOF + 2.2, -4.12, -1.68, -.045);
  { const m = at(-1.7, ROOF, -1.8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, 1.4, 2.6, ROOF, ROOF + 1.45, -.6, .6, -.05); box(null, C.capDark, 1.3, 2.7, ROOF + 1.45, ROOF + 1.6, -.7, .7, -.04); for (const x of [1.7, 2.3]) for (const z of [-.3, .3]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), C.light, null, -.03);

  // ---- the sign: a big metal box, ribbed along its edges, with nothing on it yet ----
  box(front, C.steel, -HALF, HALF, CEIL + .08, LOW - .04, 0, .42, .03); box(front, C.steelLight, -HALF, HALF, LOW - .04, LOW + .1, 0, .5, .028);
  for (let i = 0; i < 3; i++) for (const y of [CEIL + .13 + i * .09, LOW - .13 - i * .09]) box(front, i % 2 ? C.steelDark : C.steelLight, -HALF, HALF, y - .025, y + .025, .42, .46, 0);

  // ---- the shop front: a pale pillar at each end, and glass between ----
  for (const d of [-1, 1]) { const p = d < 0 ? -HALF : BAY, q = d < 0 ? -BAY : HALF; box(front, C.pillar, p, q, DEEP, CEIL + .08, 0, .18, .025); box(front, C.pillarDark, p, q, DEEP, .45, 0, .24, .022); box(front, C.pillarDark, p + .15, q - .15, .7, CEIL - .25, .18, .195, 0); }
  {
    const a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2, B = BAY, M = 2.85, posts = [-1.75, .08];
    for (const [p, q] of [[-B, -B + .1], [B - .1, B]]) box(front, C.metalDark, p, q, DEEP, CEIL, -T, .05, .015);
    for (const x of [a - .05, b + .05]) box(front, C.metalDark, x - .05, x + .05, DEEP, M, -T, .04, .01);
    for (const [p, q] of [[-B, a], [b, B]]) { box(front, C.steelDark, p, q, DEEP, .5, -T, .04, .012); box(front, C.steel, p, q, .5, .58, -T, .09, .012); }
    for (const x of posts) { box(front, C.metalDark, x - .035, x + .035, .5, M, -.13, .02, .008); box(front, C.steelDark, x - .03, x + .03, DEEP, .5, .04, .06, 0); }
    box(front, C.metalDark, a, b, DOOR.h, DOOR.h + .08, -T, .04, .01); lit(4.5, () => box(front, C.lamp, a, b, DOOR.h + .08, M, -.12, -.06, 0)); box(front, C.step, a, b, -.4, .04, -T, .24, .02);
    box(front, C.metalDark, -B, B, M, M + .12, -T, .06, .015); for (const x of [...posts, a - .05]) box(front, C.metalDark, x - .035, x + .035, M + .12, CEIL - .1, -.13, .02, .008); box(front, C.metalDark, -B, B, CEIL - .1, CEIL + .08, -T, .05, .012);
  }

  // ---- inside: one wide empty room ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const { x0, x1, back: Z0 } = ROOM, Z1 = F - T, Y = CEIL, white = 0xf0dcc0, wood = 0x9a5a48, rail = 0x5a343e;
    inside(0xb87a54, x0, x1, -.2, .035, Z0, F - .02); for (let x = x0 + .74; x < x1 - .1; x += .74) inside(0x8e5a48, x - .012, x + .012, .03, .04, Z0, Z1);   // floorboards
    inside(0xd8c8c0, x0 - .02, x1 + .02, Y, Y + .03, Z0, Z1 + .02);
    for (const [u, v, z0, z1, dx, dz] of [[x0, x1, Z0 - .02, Z0, 0, 1], [x1, x1 + .02, Z0, Z1, -1, 0], [x0 - .02, x0, Z0, Z1, 1, 0]]) { const e = (hex, y0, y1, o) => inside(hex, u + Math.min(0, dx * o), v + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(white, 0, Y, 0); e(wood, 0, 1.1, .015); e(rail, 1.1, 1.2, .035); e(rail, 0, .14, .035); }
    for (const [p, q] of [[x0, -BAY], [BAY, x1]]) { inside(white, p, q, 0, Y, Z1 - .012, Z1); inside(wood, p, q, 0, 1.1, Z1 - .024, Z1); inside(rail, p, q, 1.1, 1.2, Z1 - .04, Z1); }
    for (const z of [0, 2.2, 4.4]) { inside(C.black, x0, x1, Y - .16, Y, z - .08, z + .08, -.016); for (const x of [-2.3, 0, 2.3]) { inside(C.black, x - .012, x + .012, Y - .7, Y - .16, z - .012, z + .012); kit.light = 3.5; add(new THREE.CylinderGeometry(.06, .22, .2, 10).translate(x, Y - .77, z), C.cap, null, -.016); kit.light = 4.5; ball(null, C.lamp, x, Y - .87, z, .1, 0); kit.light = 0; } }   // beams, with hanging lamps
  }

  const out = kit.finish();
  out.userData.rooms = [[-1.8, 2.5, 2.2], [1.8, 2.5, 2.2]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
