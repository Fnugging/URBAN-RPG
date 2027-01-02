// ---------- Three Cranberry Street shops ----------
// Three New York buildings that stand side by side, drawn by one file because they're put together the same way.
// The navy loft: four storeys of yellow brick with wide pale windows, bands of carved clay between its floors, a green cornice and a gray fire escape to climb, over a navy shop front with a row of gold rosettes.
// The little red shop: only two storeys, red brick with cream caps over its three windows and a stepped top, over a white shop front with orange panels.
// The striped awning shop: two storeys too, dark red brick with two tall windows under heavy black caps and a black cornice, over a front that's all black-framed glass, under a black and white awning.
//
// Each faces +z, and its sides are flat and plain, to join a row. Every shop can be walked into, and are empty for now; nothing is written on them. What's upstairs is solid.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const FRONT = 6, BACK = -6, DEEP = -1, T = .2;
const C = {
  black: 0x2b2442, blackLight: 0x443a62, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0,
  navy: 0x2c3a66, navyLight: 0x435488, navyDark: 0x1e2848, gold: 0xf0b030, goldDark: 0xa86a28, ochre: 0xd89a48, ochreLight: 0xecb868, ochreDark: 0xb47838, clay: 0xa85c38, clayDark: 0x7c4034, pale: 0xb4c4c0, paleDark: 0x8498a0, green: 0x2f8a68, greenLight: 0x4cac84, greenDark: 0x1f5c50,
  red: 0xb03a38, redLight: 0xc85446, redDark: 0x882c38, cream: 0xe8d4a4, creamDark: 0xb89c78, white: 0xf0ece4, whiteDark: 0xc4bcc4, orange: 0xf0502c, orangeDark: 0xb83a2c,
};
// half: half its width. low: where the ground floor ends, ceil: the shop's ceiling. roof, top: the roof, and the top of the wall round it. bay: from where to where its shop front is open. hall: the middle of the door to what's upstairs
const NAVY = { half: 4, low: 4.5, ceil: 3.55, roof: 15, top: 15.8, bay: [-1.6, 3.5], room: { x0: -1.75, x1: 3.7, back: -2 }, door: { x: -.78, w: 1.3, h: 2.4 }, hall: -2.75, over: .85, floors: [4.9, 8.2, 11.5], rise: 3.3 };
const RED = { half: 3.75, low: 4.2, ceil: 3.4, roof: 7.9, top: 8.55, bay: [-3.2, 3.2], room: { x0: -3.45, x1: 3.45, back: -1.6 }, door: { x: -.8, w: 1.25, h: 2.35 }, over: 0 };
const STRIPED = { half: 3.2, low: 4.25, ceil: 3.4, roof: 8.35, top: 9, bay: [-2.8, 2.8], room: { x0: -2.95, x1: 2.95, back: -2 }, door: { x: .7, w: 1.25, h: 2.4 }, over: .85 };
const ESCAPE = { middle: .3, long: 2.7, floors: NAVY.floors, rise: NAVY.rise, top: NAVY.top, over: NAVY.over, colors: [0x46506e, 0x667294] };
export const NAVYLOFT_WIDTH = NAVY.half * 2, LITTLERED_WIDTH = RED.half * 2, STRIPEDSHOP_WIDTH = STRIPED.half * 2;

// What can be stood on and what's in the way (see solid.js)
function solidFor({ half, low, ceil, roof, top, room, door, over }, hex, more) {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, a = door.x - door.w / 2, b = door.x + door.w / 2;
  const add = (x0, x1, z0, z1, y1, y0) => list.push([x0, x1, z0, z1, lift(y1), lift(y0)]);
  const wall = (x0, x1, z0, z1, y1 = low, y0) => list.push([x0, x1, z0, z1, lift(y1), lift(y0), undefined, undefined, true]);
  wall(-half, half, BACK, F, roof, ceil); add(-half, half, BACK, F, .035);
  wall(-half, half, BACK, room.back); wall(-half, room.x0, BACK, F); wall(room.x1, half, BACK, F); wall(-half, a, F - T, F); wall(b, half, F - T, F); wall(a, b, F - T, F, low, door.h);
  add(-half, half, F - .3, F + over, top, over ? top - .9 : roof); add(-half, half, BACK, BACK + .3, top, roof);
  more(add, list, lift);
  list.home = [[room.x0, room.x1, room.back, F - T, lift(0), lift(ceil)]];   // the camera goes through its walls
  list.doors = [{ x: door.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: door.w, h: door.h, ...hex, window: true }];
  return list;
}
export const navyloftSolid = solidFor(NAVY, { color: C.navyLight, dark: C.navyDark }, (add, list, lift) => {
  add(-2.8, -.6, -4, -1.8, NAVY.roof + 2.2, NAVY.roof); add(1.4, 2.6, -2.6, -1.4, NAVY.roof + 1.6, NAVY.roof);
  const [x, z] = escapeSolid((a, b, z0, z1, top, bottom) => add(a, b, FRONT + z0, FRONT + z1, top, bottom), ESCAPE);
  list.ladders = [{ x, z: FRONT + z, turn: 0, bottom: lift(NAVY.floors[NAVY.floors.length - 1]), top: lift(NAVY.top) }];
});
export const littleredSolid = solidFor(RED, { color: C.white, dark: C.orange }, (add) => { add(-2.6, -.2, -2.6, -.2, RED.roof + .75, RED.roof); add(1.6, 2.8, -3.6, -2.4, RED.roof + 1.6, RED.roof); });
export const stripedshopSolid = solidFor(STRIPED, { color: C.blackLight, dark: C.black }, (add) => { add(-3.15, 3.15, FRONT, FRONT + 1.15, 3.5, 2.6); add(-2.4, -.2, -4, -1.8, STRIPED.roof + 2.2, STRIPED.roof); add(1, 2.2, -2.6, -1.4, STRIPED.roof + 1.6, STRIPED.roof); });

// What they are all made with: the drawing tools, and frames with x along a wall and z out from it
export function tools(seed, half) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647; rand();
  const kit = shapes({ half, bend(v) { v.y += PAVEMENT; } }), { at, box, slab } = kit;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn)), front = at(0, 0, FRONT), back = at(0, 0, BACK, Math.PI), sides = [at(-half, 0, 0, -Math.PI / 2), at(half, 0, 0, Math.PI / 2)];
  const across = (x, w) => new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, 0, 0));   // for an outline seen from the side, [out, y], made w wide
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  const bricks = (m, x, y, a, b) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? a : b, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  // a window with its middle at the frame's. panes: [across, where the bars that cross it are]
  function windowAt(m, w, h, hex, [n, bars], own = .02 + .96 * rand()) {
    const f = .09; box(m, hex, -w - .07, w + .07, -.05, h + .06, 0, .06, .022); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    lit(2 + own, () => slab(m, C.shine, [[-w * .8, h * .14], [-w * .8 + .18, h * .14], [-w * .8 + .44, h * .4], [-w * .8 + .26, h * .4]], 0, .088, 0));
    for (let i = 0; i <= n; i++) { const x = -w + f / 2 + (w * 2 - f) * i / n; box(m, hex, x - f / 2, x + f / 2, 0, h, .08, .16, .012); } for (const y of [0, ...bars.map((b) => b * h - f / 2), h - f]) box(m, hex, -w, w, y, y + f, .08, .155, .01);
  }
  const cool = (m) => { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .05, .55, .565, 0); };
  return { ...kit, kit, rand, put, front, back, sides, across, lit, bricks, windowAt, cool };
}
// The walls, hollow round the shop
function walls({ box, add, back, sides, bricks, rand, windowAt, put }, { half, low, ceil, roof, top, bay: [p, q], room }, hex, light, dark, frame) {
  const F = FRONT, B = room.back - .02;
  box(null, hex, -half, half, low, roof, BACK, F, -.05); box(null, hex, -half, half, DEEP, low, BACK, B, 0); box(null, hex, -half, room.x0 - .02, DEEP, low, B, F, 0); box(null, hex, room.x1 + .02, half, DEEP, low, B, F, 0);
  box(null, hex, room.x0 - .02, p, DEEP, low, F - T, F, 0); box(null, hex, q, room.x1 + .02, DEEP, low, F - T, F, 0); box(null, hex, p, q, ceil, low, F - T, F, 0);
  for (const x of [-half, half]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, top - DEEP - .2, 6, 10).translate(x, (top + DEEP) / 2 - .1, z), INK);
  for (const m of sides) for (let y = .8; y < roof - .8; y += 1) bricks(m, -4.6 + rand() * 9.2, y, light, dark); for (let y = 1.4; y < roof - 1; y += 1.9) bricks(back, rand() < .5 ? 1.2 : -1.2, y, light, dark);
  for (let y = 1.3; y < roof - 1.6; y += 3.3) for (const x of [-2.3, 0, 2.3]) windowAt(put(back, x, y, 0), .5, 1.5, frame, [1, [.5]]);
  box(null, C.roof, -half, half, roof, roof + .02, BACK + .3, F - .3, 0); box(null, dark, -half, half, roof - .1, top, BACK, BACK + .3, -.04);
}
export const chimney = ({ box, add }, x, z, y, hex, cap) => { box(null, hex, x - .6, x + .6, y, y + 1.45, z - .6, z + .6, -.05); box(null, cap, x - .7, x + .7, y + 1.45, y + 1.6, z - .7, z + .7, -.04); for (const u of [-.3, .3]) for (const v of [-.3, .3]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x + u, y + 1.82, z + v), hex, null, -.03); };
// The empty shop inside: floorboards, walls painted in two colors, and hanging lamps
export function inside({ kit, box, add, ball }, { ceil: Y, bay: [p, q], room: { x0, x1, back: Z0 } }, { white, low, rail, floor, gap, lamp, columns }) {
  const on = (hex, a, b, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, a, b, y0, y1, z0, z1, ink); kit.light = 0; }, Z1 = FRONT - T;
  on(floor, x0, x1, -.2, .035, Z0, FRONT - .02); for (let x = x0 + .7; x < x1 - .1; x += .7) on(gap, x - .012, x + .012, .03, .04, Z0, Z1); on(white, x0 - .02, x1 + .02, Y, Y + .03, Z0, Z1 + .02);
  for (const [u, v, z0, z1, dx, dz] of [[x0, x1, Z0 - .02, Z0, 0, 1], [x1, x1 + .02, Z0, Z1, -1, 0], [x0 - .02, x0, Z0, Z1, 1, 0]]) { const e = (hex, y0, y1, o) => on(hex, u + Math.min(0, dx * o), v + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(white, 0, Y, 0); e(low, 0, 1.1, .015); e(rail, 1.1, 1.2, .035); e(rail, 0, .14, .035); }
  for (const [a, b] of [[x0, p], [q, x1]]) { on(white, a, b, 0, Y, Z1 - .012, Z1); on(low, a, b, 0, 1.1, Z1 - .024, Z1); on(rail, a, b, 1.1, 1.2, Z1 - .04, Z1); }
  for (const z of [0, 2.2, 4.4]) { on(C.black, x0, x1, Y - .14, Y, z - .08, z + .08, -.016); for (const x of columns) { on(C.black, x - .012, x + .012, Y - .6, Y - .14, z - .012, z + .012); kit.light = 3.5; add(new THREE.CylinderGeometry(.06, .22, .2, 10).translate(x, Y - .66, z), lamp, null, -.016); kit.light = 4.5; ball(null, C.lamp, x, Y - .76, z, .1, 0); kit.light = 0; } }
}
const done = (kit, { room: { x0, x1 } }) => { const out = kit.finish(), mid = (x0 + x1) / 2, far = (x1 - x0) / 4; out.userData.rooms = [[mid - far, 2.4, 2], [mid + far, 2.4, 2]].map(([x, y, z]) => [x, y + PAVEMENT, z]); return out; };   // rooms: where the shop's light comes from, for lamplight.js

export function navyloftGeometry({ seed = 1 } = {}) {
  const N = NAVY, t = tools(seed, N.half), { kit, box, slab, ball, at, put, front, across, lit, bricks, windowAt, cool, rand } = t, { half: H, low: LOW, roof: ROOF, top: TOP, over: OVER } = N;
  walls(t, N, C.ochre, C.ochreLight, C.ochreDark, C.black);

  // ---- upstairs: two wide windows on each floor between brick piers, and a carved band over them ----
  N.floors.forEach((y, i) => {
    for (const d of [-1, 1]) {
      const m = put(front, d * 1.72, y + .35, 0), own = .02 + .96 * rand(); box(m, C.pale, -1.6, 1.6, -.16, -.02, 0, .24, .025);
      windowAt(m, 1.48, 2.05, C.pale, [3, [.42, .74]], own); for (const x of [-.47, .47]) box(m, C.paleDark, x - .035, x + .035, .1, 1.95, .16, .2, 0);
      if ((i === 1 && d > 0) || (i === 2 && d < 0)) cool(put(m, d * -.95, 0, .05));
    }
    for (const [p, q] of [[-H, -3.42], [-.14, .14], [3.42, H]]) { box(front, C.ochre, p, q, y + .1, y + 2.5, 0, .14, .022); box(front, C.clay, p, q, y + 2.32, y + 2.5, 0, .2, .018); box(front, C.ochreLight, p, q, y + .1, y + .3, 0, .2, .018); }
    const Y = y + 2.5; if (i < 2) { box(front, C.clay, -H, H, Y, Y + .5, 0, .12, .022); box(front, C.ochreLight, -H, H, Y + .5, Y + .6, 0, .24, .02); box(front, C.ochreLight, -H, H, Y - .03, Y + .05, 0, .18, .015); for (let k = 0; k < 15; k++) { const x = -H + .32 + k * (H * 2 - .64) / 14; if (k % 2) ball(front, C.ochre, x, Y + .28, .12, .11, .012); else slab(front, C.clayDark, [[x, Y + .1], [x + .17, Y + .28], [x, Y + .46], [x - .17, Y + .28]], .12, .15, 0); } }
  });
  for (const d of [-1, 1]) for (const [y, u, hex] of [[5.9, 3.62, C.ochreLight], [6.2, 3.7, C.ochreDark], [9.3, 3.7, C.ochreDark], [9.55, 3.6, C.ochreLight], [12.7, 3.64, C.ochreLight]]) box(front, hex, d * u - .14, d * u + .14, y, y + .15, .14, .165, 0);

  // ---- the green cornice ----
  box(front, C.clay, -H, H, TOP - 1.42, TOP - 1.05, 0, .12, .02); box(front, C.greenDark, -H, H, TOP - 1.05, TOP - .3, 0, .14, .03); box(front, C.green, -H, H, TOP - .34, TOP - .2, 0, .7, .03); box(front, C.greenLight, -H, H, TOP - .2, TOP, 0, OVER, .045); box(null, C.ochreDark, -H, H, ROOF - .1, TOP - .02, FRONT - .3, FRONT, 0);
  for (let i = 0; i < 16; i++) { const x = -H + .2 + i * (H * 2 - .4) / 15; slab(across(x, .15), C.greenLight, [[0, TOP - .98], [.2, TOP - .98], [.3, TOP - .76], [.6, TOP - .46], [.6, TOP - .32], [0, TOP - .32]], 0, .15, -.018); }

  // ---- the roof ----
  box(null, C.ochreLight, -2.8, -.6, ROOF, ROOF + 2.05, -4, -1.8, -.05); box(null, C.greenDark, -2.92, -.48, ROOF + 2.05, ROOF + 2.2, -4.12, -1.68, -.045); { const m = at(-1.7, ROOF, -1.8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  chimney(t, 2, -2, ROOF, C.ochreDark, C.greenDark);
  escapeShape(kit, front, ESCAPE);

  // ---- the ground floor, in navy: pillars, a band of gold rosettes, the way upstairs at the left, and the shop ----
  const { ceil: Y, bay: [P, Q], door } = N, a = door.x - door.w / 2, b = door.x + door.w / 2, M = 2.62;
  box(front, C.navy, -H, H, Y, LOW, 0, .14, .022); box(front, C.navyLight, -H, H, LOW - .1, LOW + .08, 0, .34, .026); box(front, C.navyLight, -H, H, Y, Y + .1, 0, .22, .018);
  for (let i = 0; i < 10; i++) { const x = -H + .42 + i * (H * 2 - .84) / 9; ball(front, C.gold, x, LOW - .47, .14, .13, .016); ball(front, C.goldDark, x, LOW - .47, .25, .05, 0); }
  for (const [p, q] of [[-H, -3.6], [-1.95, P], [Q, H]]) { box(front, C.navy, p, q, DEEP, Y, 0, .18, .024); box(front, C.navyDark, p, q, DEEP, .5, 0, .24, .02); box(front, C.navyLight, p, q, Y - .3, Y - .16, 0, .25, .016); }
  { const m = put(front, N.hall, 0, 0), w = .8; box(m, C.navyDark, -w, w, 0, Y, 0, .04, 0); box(m, C.navyLight, -.56, .56, .05, 2.35, .04, .12, .018); lit(4.5, () => box(m, C.lamp, -.36, .36, 1.05, 2.15, .12, .14, .014)); box(m, C.navyDark, -.36, .36, .25, .85, .12, .135, .01); ball(m, C.yellow, .46, 1, .17, .05); lit(4.5, () => box(m, C.lamp, -.56, .56, 2.55, 3.2, .04, .07, .016)); box(m, C.step, -w, w, -.4, .05, 0, .3, .02); }
  for (const x of [P + .05, a - .03, b + .05, Q - .05]) box(front, C.navy, x - .05, x + .05, DEEP, Y, -T, .06, .014);
  box(front, C.navy, b, Q, DEEP, .55, -T, .05, .015); box(front, C.navyLight, b, Q, .55, .63, -T, .1, .014); for (const [p, q] of [[b + .2, 1.6], [1.8, Q - .2]]) box(front, C.navyLight, p, q, .12, .42, .05, .065, .008);
  box(front, C.navy, P, Q, M, M + .12, -T, .06, .014); box(front, C.navy, P, Q, Y - .08, Y + .02, -T, .05, .01); box(front, C.navy, 1.68, 1.75, M, Y, -.13, .03, .008);
  box(front, C.navy, a, b, door.h, door.h + .08, -T, .05, .01); box(front, C.step, a, b, -.4, .04, -T, .24, .02);

  inside(t, N, { white: 0xf0e2cc, low: 0x54689c, rail: 0x2c3a66, floor: 0xb88458, gap: 0x8a5c48, lamp: C.gold, columns: [-.4, 2.4] });
  return done(kit, N);
}

export function littleredGeometry({ seed = 1 } = {}) {
  const N = RED, t = tools(seed, N.half), { box, slab, ball, put, front, lit, bricks, windowAt, kit } = t, { half: H, low: LOW, roof: ROOF, top: TOP } = N;
  walls(t, N, C.red, C.redLight, C.redDark, C.black);

  // ---- upstairs: three windows in white, with cream caps joined by a band ----
  const y = 4.85, h = 1.85; box(front, C.cream, -H, H, y + h - .06, y + h + .14, 0, .07, .016);
  for (const x of [-2.45, 0, 2.45]) {
    const m = put(front, x, y, 0), w = .5, n = 8, arc = (r, low, up) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, low + up * (1 - u * u)]; });
    windowAt(m, w, h, C.white, [2, [.5]]); box(m, C.redDark, -w - .2, w + .2, -.2, -.05, 0, .2, .022);
    slab(m, C.cream, [[-w - .32, h + .08], [w + .32, h + .08], ...arc(w + .32, h + .3, .2)], 0, .2, .026); slab(m, C.creamDark, [[-w - .1, h + .14], [w + .1, h + .14], ...arc(w + .1, h + .22, .12)], .2, .215, 0);
  }
  for (const [x, v] of [[-1.25, 5.2], [1.2, 6], [-1.2, 7.35], [1.25, 7.5], [3.3, 5.3]]) bricks(front, x, v, C.redLight, C.redDark);

  // ---- the stepped top, a little gable in its middle ----
  const Z = -.3; box(front, C.red, -H, H, ROOF - .05, TOP - .12, Z, 0, -.02); box(front, C.redLight, -H, H, ROOF - .28, ROOF - .14, 0, .1, .018); box(front, C.redDark, -H, H, TOP - .14, TOP, Z - .05, .1, -.025);
  slab(front, C.red, [[-1.3, TOP - .05], [1.3, TOP - .05], [1.3, TOP + .1], [0, TOP + .46], [-1.3, TOP + .1]], Z, 0, -.022); for (const d of [-1, 1]) { slab(front, C.redDark, d > 0 ? [[0, TOP + .44], [1.4, TOP + .06], [1.4, TOP + .2], [0, TOP + .6]] : [[0, TOP + .6], [-1.4, TOP + .2], [-1.4, TOP + .06], [0, TOP + .44]], Z - .05, .1, -.022); const x = d * (H - .28); box(front, C.red, x - .28, x + .28, TOP - .05, TOP + .22, Z, .06, -.022); box(front, C.redDark, x - .28, x + .28, TOP + .22, TOP + .34, Z - .05, .12, -.022); }
  slab(front, C.redDark, [[0, TOP - .42], [.24, TOP - .18], [0, TOP + .06], [-.24, TOP - .18]], 0, .05, .014);

  // ---- the roof: a skylight, and a chimney ----
  box(null, C.whiteDark, -2.6, -.2, ROOF, ROOF + .55, -2.6, -.2, -.04); lit(4.5, () => box(null, C.lamp, -2.45, -.35, ROOF + .55, ROOF + .68, -2.45, -.35, -.02)); for (const x of [-1.75, -1.05]) box(null, C.whiteDark, x - .03, x + .03, ROOF + .66, ROOF + .72, -2.5, -.3, 0);
  chimney(t, 2.2, -3, ROOF, C.redDark, C.creamDark);

  // ---- the shop front, in white: pillars, a deep ledge, orange panels over everything ----
  const { ceil: Y, bay: [P, Q], door } = N, a = door.x - door.w / 2, b = door.x + door.w / 2, M = 2.55;
  box(front, C.white, -H, H, Y, LOW - .1, 0, .14, .022); box(front, C.white, -H, H, LOW - .14, LOW + .02, 0, .4, .028); box(front, C.whiteDark, -H, H, LOW - .24, LOW - .14, 0, .26, .018); box(front, C.whiteDark, -H, H, Y, Y + .08, 0, .2, .014);
  for (const [p, q] of [[-H, P], [Q, H]]) { box(front, C.white, p, q, DEEP, Y, 0, .18, .024); box(front, C.whiteDark, p, q, DEEP, .45, 0, .24, .02); box(front, C.whiteDark, p + .13, q - .13, .65, 2.9, .18, .195, 0); box(front, C.white, p, q, Y - .34, Y - .02, 0, .27, .018); ball(front, C.whiteDark, (p + q) / 2, Y - .18, .27, .08, .01); }
  for (const x of [P + .05, a - .08, b + .08, Q - .05]) box(front, C.white, x - .08, x + .08, DEEP, Y, -T, .07, .016);
  for (const [p, q] of [[P, a], [b, Q]]) { box(front, C.white, p, q, DEEP, .55, -T, .05, .015); box(front, C.whiteDark, p, q, .55, .63, -T, .1, .014); }
  box(front, C.white, P, Q, M, M + .12, -T, .08, .015); box(front, C.white, P, Q, Y - .07, Y + .02, -T, .06, .01);
  for (const [p, q] of [[P + .13, a - .16], [a, b], [b + .16, 1.46], [1.6, Q - .13]]) { box(front, C.orange, p, q, M + .12, Y - .07, -.14, -.02, .012); } box(front, C.white, 1.46, 1.6, M, Y, -T, .05, .012);
  box(front, C.white, a, b, door.h, door.h + .07, -T, .05, .01); box(front, C.orangeDark, a, b, door.h + .07, M, -.13, -.03, 0); box(front, C.step, a, b, -.4, .04, -T, .24, .02);

  inside(t, N, { white: 0xf6efe2, low: 0xe8e0d8, rail: 0xd84c30, floor: 0xc89468, gap: 0x986850, lamp: C.orange, columns: [-1.9, 1.9] });
  return done(kit, N);
}

export function stripedshopGeometry({ seed = 1 } = {}) {
  const N = STRIPED, t = tools(seed, N.half), { kit, at, box, slab, ball, put, front, across, bricks, windowAt } = t, { half: H, low: LOW, roof: ROOF, top: TOP, over: OVER } = N, brick = 0x9c4440, light = 0xb45c4c, dark = 0x743440;
  walls(t, N, brick, light, dark, C.black);

  // ---- upstairs: two tall windows with heavy black caps ----
  for (const x of [-1.45, 1.45]) {
    const m = put(front, x, 4.75, 0); windowAt(m, .56, 2.25, C.black, [1, [.52]]); box(m, C.black, -.8, .8, -.22, -.05, 0, .24, .022);
    box(m, C.black, -.78, .78, 2.3, 2.56, 0, .18, .022); box(m, C.blackLight, -.92, .92, 2.56, 2.68, 0, .32, .024);
  }
  for (const [x, v] of [[-2.75, 5], [0, 5.3], [.1, 6.4], [2.75, 5.9], [-2.75, 6.7], [2.7, 7.2], [-.1, 7.3]]) bricks(front, x, v, light, dark);

  // ---- the black cornice, with two big brackets at each end ----
  box(front, C.black, -H, H, TOP - 1.05, TOP - .3, 0, .14, .028); box(front, C.blackLight, -H, H, TOP - 1.12, TOP - .98, 0, .24, .02); box(front, C.black, -H, H, TOP - .34, TOP - .18, 0, .7, .03); box(front, C.blackLight, -H, H, TOP - .18, TOP, 0, OVER, .045); box(null, dark, -H, H, ROOF - .1, TOP - .02, FRONT - .3, FRONT, 0);
  for (const x of [-2.85, -2.2, 2.2, 2.85]) slab(across(x, .26), C.blackLight, [[0, TOP - 1.3], [.18, TOP - 1.3], [.34, TOP - .95], [.64, TOP - .5], [.64, TOP - .32], [0, TOP - .32]], 0, .26, -.024);
  for (let i = 0; i < 7; i++) box(front, C.blackLight, -1.62 + i * .54 - .17, -1.62 + i * .54 + .17, TOP - .84, TOP - .5, .14, .2, .012);

  // ---- the roof ----
  box(null, light, -2.4, -.2, ROOF, ROOF + 2.05, -4, -1.8, -.05); box(null, C.black, -2.52, -.08, ROOF + 2.05, ROOF + 2.2, -4.12, -1.68, -.045); { const m = at(-1.3, ROOF, -1.8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  chimney(t, 1.6, -2, ROOF, dark, C.blackLight);

  // ---- the shop front: tall black frames of glass from side to side, one of them the door ----
  const { ceil: Y, bay: [P, Q], door } = N, a = door.x - door.w / 2, b = door.x + door.w / 2, M = 2.62;
  for (const [p, q] of [[-H, P], [Q, H]]) { box(front, C.black, p, q, DEEP, LOW, 0, .18, .022); box(front, C.blackLight, p, q, DEEP, .5, 0, .24, .018); }
  for (const x of [P + .06, -1.37, a - .07, b + .07, Q - .06]) box(front, C.black, x - .07, x + .07, DEEP, Y, -T, .06, .014);
  for (const [p, q] of [[P, a], [b, Q]]) { box(front, C.black, p, q, DEEP, .34, -T, .04, .014); box(front, C.blackLight, p, q, .34, .41, -T, .08, .012); } for (const y of [1.15, 1.9]) for (const [p, q] of [[P, a], [b, Q]]) box(front, C.black, p, q, y - .02, y + .02, -.12, -.05, 0);
  for (const x of [-2.05, -.68, 2.08]) box(front, C.black, x - .02, x + .02, .4, M, -.12, -.05, 0);
  box(front, C.black, P, Q, M, M + .12, -T, .06, .014); box(front, C.black, P, Q, Y - .08, Y + .02, -T, .05, .01); box(front, C.black, a, b, door.h, door.h + .08, -T, .05, .01); box(front, C.step, P, Q, -.4, .04, -T, .28, .02);
  // the sign, with nothing on it yet, and the awning under it
  box(front, C.black, -H, H, Y, LOW - .1, 0, .16, .022); box(front, C.blackLight, -H + .1, H - .1, 3.6, LOW - .16, .16, .2, .014); box(front, C.black, -H, H, LOW - .12, LOW + .05, 0, .34, .026);
  const n = 21, w = 6.3 / n; slab(across(0, 6.3), C.white, [[.16, 2.72], [1.1, 2.72], [1.1, 2.8], [.16, 3.56]], 0, 6.3, -.032);
  for (let i = 0; i < n; i += 2) { const x = -3.15 + w * (i + .5); slab(across(x, w), C.black, [[.16, 3.55], [1.1, 2.79], [1.118, 2.81], [.16, 3.585]], 0, w, 0); }
  box(front, C.black, -3.15, 3.15, 2.46, 2.76, 1.07, 1.11, -.016);

  inside(t, N, { white: 0xf0dcb8, low: 0x8c3c3c, rail: 0x54283a, floor: 0x9c6848, gap: 0x6c4440, lamp: C.gold, columns: [-1.5, 1.5] });
  return done(kit, N);
}
