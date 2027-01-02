// ---------- Old firehouse ----------
// A narrow New York firehouse, long since turned into flats over a shop: painted red, with dark green ledges over its windows, the middle ones under little gables, a big green cornice,
// and a slate attic on top with small round-headed windows. Where the fire engine came out there's a tall shop front in black, and the flats' door is at the right under a curved green awning.
//
// Its front faces +z and is 7.6 m wide. Its sides are flat, to join a row, and plain. The shop can be walked into, and is empty for now; its signboard is blank. The flats are solid.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';

export const FIREHOUSE_WIDTH = 7.6;
const HALF = FIREHOUSE_WIDTH / 2, FRONT = 6, BACK = -6, DEEP = -1;
const LOW = 5, FLOORS = [5.3, 8.2, 10.85], LEDGE = 14.1, ROOF = 15.65, SET = .9, OVER = .85, COLUMNS = [-2.4, 0, 2.4];   // LEDGE: the top of the cornice. SET: how far back the attic leans
const T = .2, CEIL = 4.2, BAY = 1.6, DOOR = { x: .55, w: 1.25, h: 2.4 }, ROOM = { x0: -3.45, x1: 1.75, back: -2.5 }, HALL = 2.78;   // the shop: BAY is half its front's width. HALL: the middle of the flats' door

const C = {
  brick: 0xd2444a, light: 0xe4605c, dark: 0xa02c40, line: 0xba3644, green: 0x2f6450, greenLight: 0x4c8a6c, greenDark: 0x1e4440, cloth: 0x1f7a52, clothLight: 0x2f9a68, clothDark: 0x145a40,
  black: 0x2b2442, blackLight: 0x443a62, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, slate: 0x5a5078, slateLight: 0x746a94, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0, sash: 0xe8dcc8,
};

// What can be stood on and what's in the way (see solid.js)
export const firehouseSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-HALF, HALF, BACK, F, LEDGE - .1, CEIL); wall(-HALF, HALF, BACK, F - SET, ROOF, LEDGE - .2); add(-HALF, HALF, BACK, F, .035);
  wall(-HALF, HALF, BACK, ROOM.back); wall(-HALF, ROOM.x0, BACK, F); wall(ROOM.x1, HALF, BACK, F); wall(-HALF, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  add(-HALF, HALF, F - .4, F + OVER, LEDGE, LEDGE - .9); add(HALL - .92, HALL + .92, F, F + 1.15, 3.1, 2.45);
  add(-2.6, -.4, -4, -1.8, ROOF + 2.2, ROOF); add(1.4, 2.6, -.6, .6, ROOF + 1.6, ROOF);
  list.home = [[ROOM.x0, ROOM.x1, ROOM.back, F - T, lift(0), lift(CEIL)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.black, dark: C.blackLight, window: true }];
  return list;
})();

export function firehouseGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  const across = (x, w) => new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, 0, 0));   // for an outline seen from the side, [out, y], made w wide

  // ---- the walls: hollow round the shop ----
  box(null, C.brick, -HALF, HALF, LOW, LEDGE - .1, BACK, F, -.05); box(null, C.brick, -HALF, HALF, DEEP, LOW, BACK, ROOM.back - .02, 0);
  box(null, C.brick, -HALF, ROOM.x0 - .02, DEEP, LOW, ROOM.back - .02, F, 0); box(null, C.brick, ROOM.x1 + .02, HALF, DEEP, LOW, ROOM.back - .02, F, 0); box(null, C.brick, ROOM.x0 - .02, -BAY, DEEP, LOW, F - T, F, 0); box(null, C.brick, BAY, ROOM.x1 + .02, DEEP, LOW, F - T, F, 0); box(null, C.brick, -BAY, BAY, CEIL, LOW, F - T, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, LEDGE - DEEP - .3, 6, 10).translate(x, (LEDGE + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const [x, y] of [[1.25, 6.2], [-1.3, 9.9], [1.2, 9], [1.25, 11.9], [-1.2, 12.4]]) bricks(front, x, y);
  for (const m of sides) for (let i = 0; i < 13; i++) bricks(m, -4.6 + rand() * 9.2, .8 + i);
  for (let i = 0; i < 7; i++) bricks(back, (i % 2 ? 1 : -1) * 1.2, 1.4 + i * 1.8);

  // ---- windows, in green. top: 'flat' (a ledge), 'gable' or 'curve' (one of those over it) or none ----
  function windowAt(m, w, h, { top, frame = C.green } = {}) {
    const f = .1, own = .02 + .96 * rand();
    box(m, C.greenDark, -w - .1, w + .1, -.04, h + .06, 0, .07, .022); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    lit(2 + own, () => slab(m, C.shine, [[-w * .7, h * .14], [-w * .7 + .18, h * .14], [-w * .7 + .44, h * .4], [-w * .7 + .26, h * .4]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, frame, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .175], [h - f, h, .155]]) box(m, frame, -w, w, p, q, .08, z, .015);
    box(m, C.green, -w - .24, w + .24, -.2, -.04, 0, .28, .028); for (const d of [-1, 1]) box(m, C.greenDark, d * (w + .1) - .07, d * (w + .1) + .07, -.34, -.2, 0, .16, .018);
    if (!top) return;
    box(m, C.green, -w - .16, w + .16, h + .08, h + .28, 0, .14, .022); box(m, C.greenLight, -w - .32, w + .32, h + .28, h + .4, 0, .34, .025);
    const n = 8, W = w + .34; if (top === 'gable') { slab(m, C.green, [[-W, h + .4], [W, h + .4], [0, h + .74]], 0, .3, .025); slab(m, C.greenDark, [[-W + .3, h + .44], [W - .3, h + .44], [0, h + .62]], .3, .31, 0); }
    if (top === 'curve') { const arc = (r, up) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, h + .4 + up * (1 - u * u)]; }); slab(m, C.green, arc(W, .34), 0, .3, .025); slab(m, C.greenDark, arc(W - .28, .2), .3, .31, 0); }
  }
  const HIGH = [1.95, 1.62, 1.2];
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .6, 0), .55, HIGH[i], { top: k === 1 && i < 2 ? ['gable', 'curve'][i] : 'flat' }));
    for (const x of [-2.3, 0, 2.3]) windowAt(put(back, x, y + .6, 0), .5, 1.4);
    const m = put(front, -1.2, y + [.5, 1.5, 1.5][i], 0); box(m, C.metal, -.33, .33, 0, .46, 0, .42, -.03); for (const k of [.11, .23, .35]) box(m, C.metalDark, -.26, .26, k, k + .05, .42, .435, 0);   // an air conditioner through the wall
  });
  box(front, C.dark, -HALF, HALF, FLOORS[0] + .2, FLOORS[0] + .32, 0, .1, .018);

  // ---- the cornice, and the attic over it ----
  box(front, C.greenDark, -HALF, HALF, LEDGE - .98, LEDGE - .32, 0, .12, .03); box(front, C.greenLight, -HALF, HALF, LEDGE - 1.06, LEDGE - .94, 0, .22, .022); box(front, C.green, -HALF, HALF, LEDGE - .32, LEDGE - .2, 0, .7, .03); box(front, C.greenLight, -HALF, HALF, LEDGE - .2, LEDGE, 0, OVER, .045);
  for (let i = 0, n = 11; i <= n; i++) { const x = -HALF + .2 + i * (HALF * 2 - .4) / n; slab(across(x, .17), C.greenLight, [[0, LEDGE - .88], [.2, LEDGE - .88], [.3, LEDGE - .7], [.34, LEDGE - .5], [.6, LEDGE - .42], [.6, LEDGE - .3], [0, LEDGE - .3]], 0, .17, -.02); }
  const y0 = LEDGE - .1, lean = (y) => -SET * (y - y0) / (ROOF - y0);   // how far back the slates are at a height
  slab(across(0, HALF * 2), C.slate, [[-SET - .4, y0], [0, y0], [-SET, ROOF], [-SET - .4, ROOF]], 0, HALF * 2, -.05); box(null, C.brick, -HALF, HALF, y0, ROOF, BACK, F - SET - .3, -.05);
  for (let k = 0, y = y0 + .22; y < ROOF - .12; k++, y += .24) { slab(across(0, HALF * 2), C.slateLight, [[lean(y) - .02, y], [lean(y) + .025, y], [lean(y) + .02, y + .04], [lean(y) - .02, y + .04]], 0, HALF * 2, 0); }
  box(front, C.green, -HALF, HALF, ROOF - .08, ROOF + .1, -SET - .15, -SET + .14, .03);
  for (const x of [-1.75, 1.75]) {   // two dormers, each with a pair of round-headed windows
    const m = put(front, x, y0 + .12, -.16), arch = (c, r, h, e = 0) => [[c - r - e, -e], [c + r + e, -e], ...Array.from({ length: 9 }, (_, i) => [c + Math.cos(i / 8 * Math.PI) * (r + e), h + Math.sin(i / 8 * Math.PI) * (r + e)])], own = .02 + .96 * rand();
    box(m, C.green, -.86, .86, 0, 1.08, -1, 0, .03); box(m, C.greenLight, -.96, .96, 1.08, 1.22, -1, .14, .025);
    for (const c of [-.41, .41]) { slab(m, C.greenLight, arch(c, .24, .58, .08), 0, .05, .015); lit(1 + own, () => slab(m, C.glass, arch(c, .24, .58), .05, .07, 0)); box(m, C.green, c - .025, c + .025, .02, .8, .07, .1, 0); box(m, C.green, c - .24, c + .24, .42, .47, .07, .1, 0); }
  }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF, ROOF + .02, BACK + .02, F - SET, 0);
  box(null, C.light, -2.6, -.4, ROOF, ROOF + 2.05, -4, -1.8, -.05); box(null, C.greenDark, -2.72, -.28, ROOF + 2.05, ROOF + 2.2, -4.12, -1.68, -.045);
  { const m = at(-1.5, ROOF, -1.8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, 1.4, 2.6, ROOF, ROOF + 1.45, -.6, .6, -.05); box(null, C.greenDark, 1.3, 2.7, ROOF + 1.45, ROOF + 1.6, -.7, .7, -.04); for (const x of [1.7, 2.3]) for (const z of [-.3, .3]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), C.light, null, -.03);

  // ---- the ground floor: a black ledge of little teeth over it, four flat pillars, and what's between them ----
  box(front, C.black, -HALF, HALF, LOW - .12, LOW + .04, 0, .14, .02); box(front, C.blackLight, -HALF, HALF, LOW + .04, LOW + .16, 0, .34, .028); for (let i = 0; i < 30; i++) { const x = -HALF + .12 + i * (HALF * 2 - .24) / 29; box(front, C.black, x - .05, x + .05, LOW - .1, LOW + .04, .14, .25, .008); }
  for (const [p, q] of [[-HALF, -3.42], [-2, -BAY], [BAY, 2], [3.5, HALF]]) { box(front, C.brick, p, q, DEEP, LOW - .12, 0, .16, .022); box(front, C.light, p, q, LOW - .5, LOW - .38, 0, .22, .018); box(front, C.dark, p, q, DEEP, .5, 0, .22, .022); }
  {
    const x = -2.71, m = put(front, x, 1, 0), w = .46; box(front, C.dark, -3.42, -2, DEEP, .5, 0, .08, .018); box(front, C.line, -3.42, -2, 3.14, 3.24, 0, .08, .015);
    windowAt(m, w, 1.9); windowAt(put(front, x, 3.55, 0), w, .95); for (let k = 0; k <= 5; k++) { const u = -w + w * 2 * k / 5; box(m, C.black, u - .016, u + .016, -.02, 1.92, .25, .28, -.012); } for (const y of [.1, .65, 1.2, 1.76]) box(m, C.black, -w - .04, w + .04, y, y + .04, .24, .29, -.012);
  }
  {
    // the shop front: glass and a glass door, a beam, the end of a roller shutter over more glass, and a blank board
    const a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2, B = BAY, M = 2.7;
    for (const [p, q] of [[-B, -B + .12], [B - .12, B]]) box(front, C.black, p, q, DEEP, CEIL, -T, .08, .015);
    for (const x of [a - .05, b + .05]) box(front, C.black, x - .05, x + .05, DEEP, M, -T, .04, .01); for (const [p, q] of [[-B, a], [b, B]]) { box(front, C.black, p, q, DEEP, .3, -T, .04, .012); box(front, C.blackLight, p, q, .3, .37, -T, .08, .012); } box(front, C.black, -.84, -.78, .3, M, -.13, .02, .006);
    box(front, C.black, a, b, DOOR.h, DOOR.h + .08, -T, .04, .01); lit(4.5, () => box(front, C.lamp, a, b, DOOR.h + .08, M, -.12, -.06, 0)); box(front, C.step, a, b, -.4, .04, -T, .24, .02);
    box(front, C.black, -B, B, M, M + .18, -T, .1, .018); for (const x of [-.55, .55]) box(front, C.black, x - .03, x + .03, M + .18, 3.7, -.13, .02, .006); box(front, C.black, -B, B, 3.7, CEIL, -T, .05, .012); for (let y = 3.74; y < CEIL - .06; y += .12) box(front, C.blackLight, -B + .14, B - .14, y, y + .08, .05, .09, .008);
    box(front, C.black, -B - .14, B + .14, CEIL + .1, LOW - .2, 0, .26, .028); box(front, C.blackLight, -B, B, CEIL + .18, LOW - .28, .26, .275, 0);
    for (const x of [-.9, .9]) { box(front, C.blackLight, x - .025, x + .025, LOW - .18, LOW - .13, .2, .62, -.01); add(new THREE.CylinderGeometry(.05, .11, .16, 8).translate(x, LOW - .22, .62), C.blackLight, front, -.014); lit(4.5, () => ball(front, C.yellow, x, LOW - .31, .62, .065, 0)); }   // two lamps over the board
  }
  {
    // the flats' door, a small window over it, and the awning
    const m = put(front, HALL, 0, 0), w = .5; box(front, C.dark, 2, 3.5, DEEP, .1, 0, .1, .015); box(m, C.black, -w - .12, w + .12, 0, 2.5, 0, .08, .02); box(m, 0x8a4a34, -w, w, .05, 2.3, .08, .14, .015); lit(4.5, () => box(m, C.lamp, -w + .14, w - .14, .5, 2.1, .14, .165, .015)); ball(m, C.yellow, -w + .08, 1.05, .2, .05); box(m, C.step, -w - .12, w + .12, -.4, .05, 0, .34, .02);
    windowAt(put(front, HALL, 3.62, 0), .5, .85);
    const R = 1.15, H = .78, Y = 2.38, n = 8, W = 1.84, arc = (r, h) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI / 2; return [Math.cos(t) * r, Y + .2 + Math.sin(t) * h]; });
    slab(across(HALL, W), C.cloth, [[0, Y + .2], ...arc(R, H)], 0, W, -.035); box(m, C.clothDark, -W / 2, W / 2, Y, Y + .2, R - .04, R + .01, -.02); for (const d of [-1, 1]) box(m, C.clothDark, d * (W / 2 - .02) - .02, d * (W / 2 - .02) + .02, Y, Y + .2, 0, R, -.015);
    for (const x of [-.46, 0, .46]) slab(across(HALL + x, .05), C.clothLight, [...arc(R + .012, H + .012), ...arc(R - .03, H - .03).reverse()], 0, .05, 0);
  }

  // ---- inside: one tall empty room ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const { x0, x1, back: Z0 } = ROOM, Z1 = F - T, Y = CEIL, white = 0xf2e4d0, tile = 0xfff6e4, low = 0xb84048, rail = 0x2b2442;
    inside(0xb4a8ac, x0, x1, -.2, .035, Z0, F - .02); for (let z = Z0 + 1.6; z < Z1; z += 1.6) inside(0x8c8090, x0, x1, .03, .04, z - .015, z + .015); inside(0x8c8090, (x0 + x1) / 2 - .015, (x0 + x1) / 2 + .015, .03, .04, Z0, Z1);   // a poured floor
    inside(0xd8c8c0, x0 - .02, x1 + .02, Y, Y + .03, Z0, Z1 + .02);
    for (const [u, v, z0, z1, dx, dz] of [[x0, x1, Z0 - .02, Z0, 0, 1], [x1, x1 + .02, Z0, Z1, -1, 0], [x0 - .02, x0, Z0, Z1, 1, 0]]) { const e = (hex, y0, y1, o) => inside(hex, u + Math.min(0, dx * o), v + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(white, 0, Y, 0); e(tile, 0, 1.5, .012); e(low, 1.5, 1.6, .03); e(rail, 0, .14, .03); }
    for (const [p, q] of [[x0, -BAY], [BAY, x1]]) { inside(white, p, q, 0, Y, Z1 - .012, Z1); inside(tile, p, q, 0, 1.5, Z1 - .024, Z1); inside(low, p, q, 1.5, 1.6, Z1 - .04, Z1); }
    for (const z of [-.6, 2.4, 4.8]) { inside(C.black, x0, x1, Y - .16, Y, z - .08, z + .08, -.016); for (const x of [-2.2, -.85, .5]) { inside(C.black, x - .012, x + .012, Y - .75, Y - .16, z - .012, z + .012); kit.light = 3.5; add(new THREE.CylinderGeometry(.06, .22, .2, 10).translate(x, Y - .82, z), C.green, null, -.016); kit.light = 4.5; ball(null, C.lamp, x, Y - .92, z, .1, 0); kit.light = 0; } }   // beams, with hanging lamps
  }

  const out = kit.finish();
  out.userData.rooms = [[-.85, 2.6, -.4], [-.85, 2.6, 3.6]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
