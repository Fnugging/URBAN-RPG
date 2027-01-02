// ---------- Corner tenement ----------
// A five-storey New York corner building in dusty pink brick, across the street from the corner walkup: the same size on the ground, and one
// floor taller. Sandstone corners, sills and arches, a dark red cornice, and red fire escapes on both sides. At street level there's a
// coffee shop under a black awning, which can be walked into: a bar with room to stand behind it, tables by the windows, and a couch along the wall.
//
// Its front faces +z and is 9 m wide; its other finished side faces -x, for the corner. The flats are solid, but both fire escapes can be
// stood on and climbed from floor to floor, up to a ladder over the cornice to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, lettering, INK, PAVEMENT } from './shapes.js';

export const TENEMENT_WIDTH = 9;
const HALF = TENEMENT_WIDTH / 2, FRONT = 8.25, BACK = -5, DEEP = -1;   // the same as the walkup's
const FLOORS = [3.7, 7, 10.3, 13.6], RISE = 3.3, LOW = 3.4, ROOF = 17.8, TOP = 18.1, OVER = .9;
// the fire escapes (see walkup.js): half their length, their two lanes, their stairs. Each is drawn in a frame with x along the wall and z out from it
const LONG = 2.2, LANE = 1.4, DEPTH = LANE + 1.1, CLEAR = .38, STAIR = 1.3, TREADS = 10, GO = STAIR * 2 / 9, LADDER_X = -1.85;
const ESCAPES = [{ x: 1.95, z: FRONT, turn: 0 }, { x: -HALF, z: -2.45, turn: -Math.PI / 2 }];
const flight = (i) => ({ y: FLOORS[i], way: i % 2 ? -1 : 1, z0: i % 2 ? CLEAR : LANE, z1: i % 2 ? LANE : DEPTH });   // from floor i to the next: to the right in the outer lane, then back in the inner one

const C = {
  brick: 0xb04a64, brickLight: 0xcb6478, brickDark: 0x84304f, roof: 0x43365f, stone: 0xf7c67e, stoneLight: 0xffe0a4, stoneDark: 0xc98d58,
  cornice: 0x8f1230, corniceLight: 0xb51c38, corniceDark: 0x5c0a26, iron: 0xf5202e, ironLight: 0xff6a55, sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff,
  shop: 0x2b1d47, shopLight: 0x4a3670, cloth: 0x130c22, clothLight: 0x2a2140, cream: 0xffe9bd, yellow: 0xffd021, red: 0xf23a3a, green: 0x18cc5e, greenDark: 0x0a8f56, metal: 0xb9c3dc, metalDark: 0x6f7aa3, wood: 0xb0683c, woodDark: 0x74402f, blue: 0x2f6fd0,
};
const COLUMNS = [-2.98, -1.2, 1.2, 3.3], SIDE = [6.75, 4.8, 2.85, .9, -1.69, -3.8];   // the windows' middles along the front, and along the side. A window's trim reaches .84 either way, which has to clear the corner stones and the fire escapes
const SHOP = { x: 1.35, z: 1.2, right: 2.1, back: -1, top: 3.1 }, DOOR = { x: 3.1, w: 1.2, h: 2.25 }, ENTRY = { x: -3.42, w: 1.3, h: 2.25 }, T = .2, OUT = 1.08;   // the shop: how far its windows run from the corner along each wall, and its room. OUT: how far its awning stands out
// what's in it, for both its shape and what's in the way: [piece, x0, x1, z0, z1, height, how high it's drawn, and how high up it starts], as in shopflats.js
const SEAT = .56, SETS = { a: [22, -3.65, -2.95, 1.8, 2.5], b: [23, -3.65, -2.95, 4.45, 5.15], c: [24, -.95, -.25, 6.3, 7, true] };   // the tables, each between two chairs. true: they're to its left and right
const chairs = ([, x0, x1, z0, z1, wide]) => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = SEAT / 2, o = .82; return [-1, 1].map((d) => wide ? [x + d * o - h, x + d * o + h, z - h, z + h, d, 0] : [x - h, x + h, z + d * o - h, z + d * o + h, 0, d]); };
const LAID = { counter: [20, .2, .8, .4, 4.4, 1.0, 1.5], bar: [21, 1.5, 1.96, .4, 4.2, .95, 1.55], mugs: [29, 1.78, 2.1, .6, 4, 2, 2, 1.62], couch: [25, -4.25, -1.65, -.86, .16, .54, 1.22], low: [26, -3.6, -2.3, .62, 1.3, .48, .66], plant: [28, 1.15, 1.75, 6.97, 7.57, 1.7] };
// Those are given, and drawn, as if the bar were along the wall on +x and the couch along the back one. TURNS: how each is then turned a quarter and moved: [way, x, z].
// The bar runs along the back wall, facing the door, with room to stand behind the counter and to get in round its end. The couch faces into the shop from the wall on +x
const TURNS = { counter: [1, -2.35, 1.35], bar: [1, -2.35, 1.1], mugs: [1, -2.35, 1.1], couch: [-1, 1.17, 7.35], low: [-1, 1.17, 7.35] };
const turned = (t, x0, x1, z0, z1) => !t ? [x0, x1, z0, z1] : t[0] > 0 ? [t[1] + z0, t[1] + z1, t[2] - x1, t[2] - x0] : [t[1] - z1, t[1] - z0, t[2] + x0, t[2] + x1];

export const tenementSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end, frame, wall) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end), frame, wall]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => { add(x0, x1, z0, z1, top, bottom, undefined, undefined, true); return list[list.length - 1]; }, a = ENTRY.x - ENTRY.w / 2, b = ENTRY.x + ENTRY.w / 2;
  wall(-HALF, HALF, BACK, F, ROOF, SHOP.top); add(-HALF, HALF, BACK, F, .035);
  // the ground floor, round the shop, and what's in it
  wall(-HALF, HALF, BACK, SHOP.back); wall(SHOP.right, HALF, BACK, F); wall(-HALF, T - HALF, BACK, F); wall(-HALF, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, ENTRY.h);
  const piece = (n, x0, x1, z0, z1, h, drawn = h, low) => { const p = wall(x0, x1, z0, z1, h, low); p[9] = n; p[10] = lift(drawn); };
  for (const [k, it] of Object.entries(LAID)) piece(it[0], ...turned(TURNS[k], ...it.slice(1, 5)), ...it.slice(5)); for (const it of Object.values(SETS)) { piece(...it.slice(0, 5), .76, 1); for (const c of chairs(it)) piece(it[0], ...c.slice(0, 4), .52, 1.14); }
  list.home = [[T - HALF, SHOP.right, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  add(-HALF - OUT, SHOP.x + .1, F, F + OUT, 2.78, 2.1, 2.34); add(SHOP.z - .1, F, 0, OUT, 2.78, 2.1, 2.34, { x: -HALF, z: 0, turn: -Math.PI / 2 });   // the awning
  add(-HALF - OVER, HALF, F - .5, F + OVER, TOP, TOP - 1); add(-HALF - OVER, -HALF + .5, BACK, F, TOP, TOP - 1); add(HALF - .3, HALF, BACK, F, TOP, ROOF); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1, 1.4, -3.4, -.9, ROOF + 2.3, ROOF); add(2.6, 3.8, 2.2, 3.4, ROOF + 1.6, ROOF); add(-1.6, .8, 2.6, 4.8, ROOF + .75, ROOF);
  const D = DEPTH, S = STAIR, last = FLOORS.length - 1;
  for (const at of ESCAPES) {
    const put = (x0, x1, z0, z1, top, bottom) => add(x0, x1, z0, z1, top, bottom, undefined, at);
    FLOORS.forEach((y, i) => {
      if (!i) put(-LONG, LONG, 0, D, y, y - .1);
      else { const { way, z0 } = flight(i - 1), inner = z0 < LANE, a = inner ? 0 : LANE, b = inner ? LANE : D;   // (a hole over the flight that comes up to it)
        put(-LONG, LONG, inner ? LANE : 0, inner ? D : LANE, y, y - .1); put(-LONG, -S + (way < 0 ? .02 : 0), a, b, y, y - .1); put(S - (way > 0 ? .02 : 0), LONG, a, b, y, y - .1); }
      if (i < last) { const { way, z0, z1 } = flight(i); for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * RISE / TREADS; put(way > 0 ? x : -x - GO, way > 0 ? x + GO : -x, z0 < LANE ? 0 : z0 + .04, z0 < LANE ? z1 - .04 : z1, h, h - .3); } }
      put(-LONG, LONG, D - .06, D + .02, y + .95, y - .1);
      for (const s of [-1, 1]) put(s * LONG - .04, s * LONG + .04, 0, D, y + .95, y - .1);
    });
  }
  list.ladders = ESCAPES.map(({ x, z, turn }) => { const u = LADDER_X, v = OVER + .16, c = Math.cos(turn), s = Math.sin(turn); return { x: x + u * c + v * s, z: z - u * s + v * c, turn, bottom: lift(FLOORS[last]), top: lift(TOP) }; });
  list.doors = [{ x: ENTRY.x, z: F - T / 2, turn: 0, y: lift(0), w: ENTRY.w, h: ENTRY.h, color: C.shopLight, dark: C.shop, window: true }];
  return list;
})();

export function tenementGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, L = -HALF;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(L, 0, 0, -Math.PI / 2);   // the two finished sides, each a frame with x along the wall and z out from it (along the side, x is z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  // a course round both, standing `e` out
  const course = (hex, e, y0, y1, ink = -.05) => { box(null, hex, L - e, L + .06, y0, y1, BACK, F + e, ink); box(null, hex, L - e, HALF, y0, y1, F - .06, F + e, ink); };

  // ---- the walls ----
  box(null, C.brick, L, HALF, LOW, TOP - .9, BACK, F, -.05);
  box(null, C.brickDark, L, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.brickDark, SHOP.right + .02, HALF, DEEP, LOW, SHOP.back - .02, F, 0);
  box(null, C.brickDark, L, L + T - .02, DEEP, LOW, SHOP.back - .02, SHOP.z, 0); box(null, C.brickDark, SHOP.x, SHOP.right + .02, DEEP, LOW, F - T + .02, F, 0);
  for (const [x, z] of [[L, BACK], [HALF, F], [HALF, BACK]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  kit.proud = true;
  for (const y of FLOORS) { course(C.stone, .05, y + .42, y + .56, -.02); course(C.stoneDark, .03, y + 2.72, y + 2.8, 0); }
  // sandstone blocks up the corner, long and short by turns, and up the far end of each side
  for (let k = 0; k < 27; k++) {   // (from the top of the shop's sign to the foot of the cornice)
    const a = k % 2 ? .56 : .36, b = k % 2 ? .36 : .56, far = k % 2 ? .3 : .2, hex = k % 3 ? C.stone : C.stoneLight, step = (TOP - 1.78 - 3.68) / 27, y = 3.68 + k * step, g = step - .04;
    box(null, hex, L - .1, L + a, y, y + g, F - b, F + .1, -.03);
    box(front, hex, HALF - far, HALF, y, y + g, 0, .08, .025); box(side, hex, BACK, BACK + far, y, y + g, 0, .08, .025);
  }
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .62], [.34, 1, .55], [-.18, 2, .5]]) if (rand() < .85) box(m, k % 2 ? C.brickLight : C.brickDark, x + u - w / 2, x + u + w / 2, y + k * .27, y + k * .27 + .21, 0, .035, .022); };
  for (const [x, y] of [[0, 5.1], [0, 8.6], [0, 11.8], [0, 15.0], [2.25, 5.2]]) bricks(front, x, y);
  for (const [x, y] of [[-.35, 5.1], [-.35, 8.4], [-.35, 11.7], [-.35, 14.9], [-2.75, 12]]) bricks(side, x, y);
  for (const [z, y] of [[-5.5, 14.6], [-2, 15.4], [2, 14.8]]) bricks(at(HALF, 0, 0, Math.PI / 2), z, y);

  // ---- windows: square ones under a stone lintel, or arched ones ----
  const arc = (x, up, rise) => Array.from({ length: 11 }, (_, i) => [x * Math.cos(i / 10 * Math.PI), up + rise * Math.sin(i / 10 * Math.PI)]);
  function windowAt(m, h, { arched = false, cool = false } = {}) {
    const x = .54, f = .12, own = .02 + .96 * rand(), up = arched ? h - .42 : h, rise = h - up;
    const pane = (hex, e, z, ink) => arched ? slab(m, hex, [[-x - e, -e], [x + e, -e], ...arc(x + e, up, rise + e)], 0, z, ink) : box(m, hex, -x - e, x + e, -e, h + e, 0, z, ink);
    const band = (hex, a, b, y, z0, z1, ink) => slab(m, hex, [...arc(b, y, rise + b - x), ...arc(a, y, rise + a - x).reverse()], z0, z1, ink);
    pane(C.sash, .05, .06, .045); lit(1 + own, () => pane(C.glass, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.35, y + h * .26], [-x * .75 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, up, .08, .17, .02);
    box(m, C.sash, -x, x, 0, f, .08, .165, .02); box(m, C.sash, -x, x, h * .5 - .06, h * .5 + .06, .08, .19, .02);
    if (arched) band(C.sash, x - f, x, up, .08, .17, .015); else box(m, C.sash, -x, x, h - f, h, .08, .165, .02);
    box(m, C.stoneLight, -x - .2, x + .2, -.19, 0, 0, .28);   // the sill
    if (arched) {
      band(C.stone, x + .04, x + .3, up, 0, .2, .035);
      for (const d of [-1, 1]) box(m, C.stoneLight, d * (x + .17) - .13, d * (x + .17) + .13, up - .24, up, 0, .23, .03);
      slab(m, C.stoneLight, [[-.1, h + .02], [.1, h + .02], [.17, h + .42], [-.17, h + .42]], 0, .27, .03);
    } else {
      box(m, C.stone, -x - .24, x + .24, h + .05, h + .36, 0, .2); slab(m, C.stoneLight, [[-.11, h + .02], [.11, h + .02], [.18, h + .44], [-.18, h + .44]], 0, .26, .03);
      for (const d of [-1, 1]) for (const [a, w] of [[.3, .24], [1.25, .24]]) box(m, C.stone, d < 0 ? -x - .06 - w : x + .06, d < 0 ? -x - .06 : x + .06 + w, a, a + .34, 0, .1, .025);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const arched = i === 1 || i === 2, high = i === 3 ? 1.68 : 1.95;   // (the top ones are shorter, to stay under the cornice)
    for (const x of COLUMNS) windowAt(put(front, x, y + .6, 0), high, { arched, cool: x < 0 && rand() < .35 });
    for (const x of SIDE) windowAt(put(side, x, y + .6, 0), high, { arched, cool: x > 0 && rand() < .3 });
    for (const x of [-2.7, 0, 2.7]) windowAt(at(x, y + .6, BACK, Math.PI), 1.95);
  });

  // ---- the cornice, round both sides ----
  course(C.corniceDark, .1, TOP - 1.62, TOP - .5); course(C.cornice, .22, TOP - 1.76, TOP - 1.56);
  course(C.cornice, .7, TOP - .52, TOP - .26); course(C.corniceLight, OVER, TOP - .26, TOP, -.06);
  const bracket = (m) => slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(.12, 0, 0)), C.corniceLight, [[0, 0], [.2, .03], [.32, .22], [.36, .5], [.6, .72], [.6, .98], [0, .98]], 0, .24, -.035);
  const along = (m, a, b, n) => { const w = (b - a) / n; for (let i = 0; i <= n; i++) bracket(put(m, a + i * w, TOP - 1.52, .08)); for (let i = 0; i < n; i++) box(m, C.cornice, a + i * w + .3, a + (i + 1) * w - .3, TOP - 1.36, TOP - .74, .1, .16, .025); };
  along(front, L + .15, HALF - .2, 6); along(side, BACK + .2, F - .15, 9);

  // ---- the roof: the hut over the stairs, a skylight and a chimney ----
  box(null, C.roof, L, HALF, TOP - .95, ROOF, BACK, F, 0);
  box(null, C.brickDark, HALF - .3, HALF, TOP - 1, TOP, BACK, F, -.04); box(null, C.brickDark, L, HALF, TOP - 1, TOP, BACK, BACK + .3, -.04);
  box(null, C.brickLight, -1, 1.4, ROOF, ROOF + 2.15, -3.4, -.9, -.055); box(null, C.cornice, -1.15, 1.55, ROOF + 2.15, ROOF + 2.3, -3.55, -.75, -.05);
  { const m = at(.2, ROOF, -.9); box(m, C.greenDark, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.brickDark, 2.6, 3.8, ROOF, ROOF + 1.45, 2.2, 3.4, -.05); box(null, C.stone, 2.5, 3.9, ROOF + 1.45, ROOF + 1.6, 2.1, 3.5, -.04);
  for (const [x, z] of [[2.95, 2.55], [3.45, 2.55], [2.95, 3.05], [3.45, 3.05]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, z), C.brickLight, null, -.03);
  { box(null, C.metalDark, -1.6, .8, ROOF, ROOF + .3, 2.6, 4.8, -.04); const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-1.6, ROOF + .3, 3.7); lit(1.3, () => slab(m, C.glass, [[-1.05, 0], [1.05, 0], [0, .5]], 0, 2.4, -.04)); }

  // ---- the fire escapes ----
  for (const place of ESCAPES) {
    const wall = at(place.x, 0, place.z, place.turn), D = DEPTH, S = STAIR;
    const iron = (m, x0, x1, y0, y1, z0, z1, hex = C.iron) => box(m, hex, x0, x1, y0, y1, z0, z1, -.014);
    const slats = (x0, x1, z0, z1, y) => { for (let z = z0 + .05; z < z1 - .02; z += .15) iron(wall, x0, x1, y - .06, y, z, z + .085, C.ironLight); for (const x of [x0, x1 - .06]) iron(wall, x, x + .06, y - .12, y - .02, z0, z1); };
    const rail = (m, x0, x1) => { for (const y of [.12, .52, .9]) iron(m, x0, x1, y, y + .055, -.03, .03); const n = Math.max(1, Math.round((x1 - x0) / .27)); for (let i = 0; i <= n; i++) { const x = x0 + .025 + (x1 - x0 - .05) * i / n; iron(m, x - .02, x + .02, -.1, .92, -.02, .02); } };
    FLOORS.forEach((y, i) => {
      if (!i) slats(-LONG, LONG, .15, D, y);
      else { const inner = flight(i - 1).z0 < LANE, a = inner ? .15 : LANE, b = inner ? LANE : D; slats(-LONG, LONG, inner ? LANE : .15, inner ? D : LANE, y); slats(-LONG, -S, a, b, y); slats(S, LONG, a, b, y); }
      rail(put(wall, 0, y, D - .02), -LONG, LONG); iron(wall, -LONG, LONG, y - .13, y - .02, D - .06, D + .02);
      for (const d of [-1, 1]) { rail(put(wall, d * LONG, y, 0, -Math.PI / 2), 0, D); slab(put(wall, d * (LONG - .3) + .04, y - .1, 0, -Math.PI / 2), C.iron, [[0, -.85], [.1, -.85], [D - .1, -.06], [D - .1, 0], [0, 0]], 0, .07, -.02); }
      if (i === FLOORS.length - 1) return;
      const { way, z0, z1 } = flight(i), up = (x) => (x + S) / (S * 2) * RISE * .97;
      for (const w of [z0 + .06, z1 - .1]) slab(put(wall, 0, y, w), C.iron, way > 0 ? [[-S, -.06], [-S + .22, -.06], [S, up(S) - .24], [S, up(S)]] : [[S, -.06], [S, 0], [-S, up(S)], [-S, up(S) - .24]], 0, .05, -.014);
      for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * RISE / TREADS; iron(wall, way > 0 ? x : -x - GO, way > 0 ? x + GO : -x, h - .05, h, z0 + .07, z1 - .07, C.ironLight); }
    });
    // the ladders: one pulled up out of reach of the pavement, and one over the cornice
    const ladder = (z, y0, y1, over) => {
      const m = put(wall, LADDER_X, 0, z);
      for (const d of [-.27, .27]) { box(m, C.iron, d - .03, d + .03, y0, y1 + .85, -.03, .03, -.018); box(m, C.iron, d - .03, d + .03, y1 + .8, y1 + .86, -over, .03, -.018); box(m, C.iron, d - .03, d + .03, y1, y1 + .84, -over - .03, -over + .03, -.018); }
      for (let y = y0 + .25; y < y1; y += .33) box(m, C.ironLight, -.27, .27, y - .025, y + .025, -.025, .025, -.014);
    };
    ladder(D + .1, FLOORS[0] - .5, FLOORS[0] + 1.9, .06); ladder(OVER + .16, FLOORS[FLOORS.length - 1], TOP, .8);
  }

  // ---- the shop: black woodwork and big open windows round the corner, a stone post between them, and its door beside that ----
  {
    const W = SHOP.x, H = 2.8;
    const post = (m, x, w = .11) => { box(m, C.shop, x - w, x + w, DEEP, H, -T, .1, -.03); box(m, C.stoneDark, x - w - .04, x + w + .04, DEEP, .28, -.1, .16, -.03); };
    // a window from a to b along the wall, n panes wide, over a panel
    const bay = (m, a, b, n) => { box(m, C.shop, a, b, DEEP, .5, -T, .05, .02); box(m, C.shopLight, a + .15, b - .15, .12, .4, .05, .075, .015); box(m, C.sash, a, b, .5, .58, -T, .1, .02); box(m, C.sash, a, b, 2.2, 2.27, -.1, .06, 0); for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; box(m, C.sash, x - .035, x + .035, .5, H, -.1, .07, 0); } };
    const edge = ENTRY.x + ENTRY.w / 2;
    box(null, C.shop, L, SHOP.right, H, LOW, F - T, F, 0); box(null, C.shop, L, L + T, H, LOW, SHOP.z, F, 0);   // over them
    box(null, C.stone, L - .06, L + .36, DEEP, H, F - .36, F + .06, -.045); box(null, C.stoneDark, L - .12, L + .4, DEEP, .4, F - .4, F + .12, -.04);
    bay(front, edge + .22, W, 3); for (const x of [edge + .13, W]) post(front, x);
    bay(side, SHOP.z, 4.45, 3); bay(side, 4.67, F - .36, 3); for (const x of [SHOP.z, 4.56]) post(side, x);
    for (const [p, q, y0, y1] of [[L + .36, edge + .02, ENTRY.h, ENTRY.h + .12], [L + .36, edge + .02, H - .08, H], [L + .36, ENTRY.x - .52, ENTRY.h + .12, H - .08], [ENTRY.x + .52, edge + .02, ENTRY.h + .12, H - .08]]) box(front, C.shop, p, q, y0, y1, -T, .06, .01); box(front, C.stoneDark, L + .36, edge + .02, -.4, .04, -T, .3, .02);
    // the sign: a black board in a stone frame along both sides
    for (const [m, a, b] of [[front, L - .12, W + .14], [side, SHOP.z - .14, F + .12]]) { box(m, C.stone, a, b, 2.82, 3.62, 0, .2, -.05); box(m, C.shop, a + .1, b - .1, 2.92, 3.52, .2, .235, .012); lettering(kit, put(m, (a + b) / 2 - (m === front ? .55 : 0), 0, 0), 'COFFEE', .38, C.cream, 3.03, .235); }

    // the awning: black cloth down one side, round the corner and along the front. line: [x, z, and which way is out]
    const line = [[L, SHOP.z - .1, -1, 0], [L, F, -1, 1], [W + .1, F, 0, 1]];
    const quad = (hex, a, b, c, d) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)), hex);
    for (let i = 0; i < 2; i++) {
      const [p, q] = [line[i], line[i + 1]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .6), on = (u, o, y) => { const v = p.map((k, j) => k + (q[j] - k) * u); return [v[0] + v[2] * o, y, v[1] + v[3] * o]; };
      for (let j = 0; j < n; j++) {
        const u = j / n, w = (j + 1) / n, hex = j % 2 ? C.cloth : C.clothLight;
        quad(hex, on(u, 0, 2.78), on(u, OUT, 2.34), on(w, OUT, 2.34), on(w, 0, 2.78)); quad(C.cloth, on(w, 0, 2.75), on(w, OUT, 2.31), on(u, OUT, 2.31), on(u, 0, 2.75));
        quad(hex, on(u, OUT, 2.34), on(u, OUT, 2.1), on(w, OUT, 2.1), on(w, OUT, 2.34)); quad(C.cloth, on(w, OUT - .02, 2.34), on(w, OUT - .02, 2.1), on(u, OUT - .02, 2.1), on(u, OUT - .02, 2.34));
      }
      quad(C.stone, on(0, OUT + .006, 2.19), on(0, OUT + .006, 2.145), on(1, OUT + .006, 2.145), on(1, OUT + .006, 2.19));   // a stone-coloured stripe along the hem
      for (const [y, o] of [[2.1, OUT], [2.34, OUT], [2.79, .02]]) { const a = on(0, o, y), b = on(1, o, y), g = new THREE.CylinderGeometry(.028, .028, Math.hypot(b[0] - a[0], b[2] - a[2]), 5).rotateZ(Math.PI / 2).rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])).translate((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2); add(g, INK); }
    }
    for (const [x, z, a, b] of [line[0], line[2]]) { const p = [[x, 2.75, z], [x + a * OUT, 2.31, z + b * OUT], [x + a * OUT, 2.1, z + b * OUT], [x, 2.6, z]]; quad(C.clothLight, ...p); quad(C.clothLight, ...p.reverse()); }

    // ---- inside ----
    let turn = null;   // what's being drawn is turned like this (see TURNS)
    const tone = (kind) => kind + (kit.piece ? .6 + kit.piece * .01 : .5), inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0) => { const [a, b, c, d] = turned(turn, x0, x1, z0, z1); kit.light = tone(3); box(null, hex, a, b, y0, y1, c, d, ink); kit.light = 0; };
    const plaster = 0xf3d9a4, low = 0x2f7f78, dark = 0x3a2450, wood = 0xd0935a, X0 = L + T, X1 = SHOP.right, Z0 = SHOP.back, Z1 = F - T, Y = SHOP.top;
    inside(wood, L + .02, X1, -.2, .035, Z0, F - .02); for (let x = X0 + .42; x < X1; x += .42) inside(0xb0733f, x - .012, x + .012, 0, .04, Z0, Z1);   // (just over the slabs of the sidewalk corner, which run in under it)
    inside(plaster, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    // its walls, each with a painted lower part: [x0, x1, z0, z1] and which way it faces
    for (const [x0, x1, z0, z1, dx, dz] of [[X0 - .02, X1, Z0 - .02, Z0, 0, 1], [X1, X1 + .02, Z0, Z1, -1, 0], [X0 - .02, X0, Z0, SHOP.z - .11, 1, 0], [W + .11, X1, Z1, Z1 + .02, 0, -1]]) {
      const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(plaster, 0, Y, 0); e(low, 0, 1.05, .012); e(dark, 1.05, 1.1, .03); e(0xfff0cf, 0, .14, .03);
    }
    inside(plaster, X0, X1, H, Y, Z1 - .012, Z1); inside(plaster, X0, X0 + .012, H, Y, SHOP.z - .11, Z1);
    const cup = (hex, x, y, z, r0, r1, h, ink = -.014, kind = 3) => { [x, , z] = turned(turn, x, x, z, z); kit.light = tone(kind); add(new THREE.CylinderGeometry(r1, r0, h, 10).translate(x, y + h / 2, z), hex, null, ink); kit.light = 0; }, orb = (hex, x, y, z, r, ink = -.014) => { [x, , z] = turned(turn, x, x, z, z); kit.light = tone(3); ball(null, hex, x, y, z, r, ink); kit.light = 0; };
    const mug = (hex, x, y, z) => { cup(hex, x, y, z, .05, .06, .1, -.01); cup(C.woodDark, x, y + .1, z, .048, .048, .006, 0); inside(hex, x - .014, x + .014, y + .025, y + .075, z + .055, z + .09, -.008); };
    const croissant = (x, y, z) => { for (const [u, v, r] of [[-.1, .03, .04], [-.05, -.01, .055], [0, -.02, .065], [.05, -.01, .055], [.1, .03, .04]]) orb(0xe09a3c, x + v, y + r * .8, z + u, r, -.01); };
    const use = (it, f) => { kit.piece = it[0]; f(...it.slice(1)); kit.piece = 0; }, lay = (k, f) => { turn = TURNS[k]; use(LAID[k], f); turn = null; };
    lay('counter', (a, b, c, d, h) => {   // the counter, with pastries under a lid and the till
      inside(C.shopLight, a, b, 0, h - .07, c, d, -.02); inside(wood, a - .06, b + .04, h - .07, h, c - .04, d + .04, -.02); for (let i = 0; i < 5; i++) inside(low, a - .015, a, .16, h - .2, c + .06 + i * .79, c + .75 + i * .79, -.012);
      inside(C.metal, a + .04, b - .06, h, h + .04, 1.9, 3.3, -.012); inside(C.metal, a + .04, b - .06, h + .4, h + .44, 1.9, 3.3, -.012); for (const x of [a + .04, b - .1]) for (const z of [1.9, 3.26]) inside(C.metal, x, x + .04, h, h + .42, z, z + .04, -.008);
      for (const z of [2.12, 2.45]) croissant(a + .27, h + .04, z); for (const [z, hex] of [[2.75, 0x5b3322], [2.95, C.red], [3.13, 0xff6fae]]) { cup(0xe8b468, a + .27, h + .04, z, .06, .08, .09, -.01); orb(hex, a + .27, h + .15, z, .08, -.01); }
      inside(C.metalDark, a + .14, b - .14, h, h + .2, .85, 1.2, -.02); inside(C.sash, a + .28, a + .38, h + .2, h + .42, .85, 1.2, -.02); inside(C.green, a + .38, a + .39, h + .25, h + .37, .9, 1.15);
      mug(C.cream, a + .25, h, 3.7); mug(C.blue, a + .4, h, 4.05);
    });
    lay('bar', (a, b, c, d, h) => {   // behind it: the espresso machine, two grinders and a drip pot
      inside(C.shopLight, a, b, 0, h - .06, c, d, -.02); inside(wood, a - .04, b, h - .06, h, c - .04, d + .04, -.02); for (let i = 0; i < 4; i++) inside(low, a - .015, a, .16, h - .18, c + .06 + i * .94, c + .9 + i * .94, -.012);
      inside(C.red, a + .06, b, h + .08, h + .5, 1.6, 2.7, -.02); inside(C.metal, a + .02, b, h + .5, h + .55, 1.56, 2.74, -.016); inside(C.metalDark, a, b, h, h + .08, 1.62, 2.68, -.014);
      for (const z of [1.88, 2.42]) { cup(C.metal, a + .04, h + .3, z, .05, .06, .08); inside(C.woodDark, a - .1, a + .04, h + .31, h + .35, z - .02, z + .02, -.01); mug(C.cream, a + .06, h + .08, z); } orb(C.cream, a + .06, h + .43, 2.15, .045);
      for (const z of [1.05, 1.32]) { inside(C.metalDark, a + .12, a + .34, h, h + .26, z - .1, z + .1, -.016); cup(0x5b3322, a + .23, h + .26, z, .05, .11, .2); }
      cup(C.metalDark, a + .22, h, 3.3, .15, .15, .05); cup(0x5b3322, a + .22, h + .05, 3.3, .13, .1, .2); inside(C.metalDark, a + .16, a + .28, h + .25, h + .3, 3.24, 3.36, -.012); for (let i = 0; i < 4; i++) cup(C.cream, a + .22, h + i * .07, 3.75, .06, .075, .1, -.01);
    });
    lay('mugs', (a, b, c, d, h, drawn, y) => { inside(wood, a, b, y, y + .06, c, d, -.015); for (let i = 0; i < 9; i++) if (i % 4 === 3) { inside(C.woodDark, a + .06, b - .04, y + .06, y + .36, c + .08 + i * .37, c + .32 + i * .37, -.012); inside(C.yellow, a + .05, a + .06, y + .14, y + .26, c + .12 + i * .37, c + .28 + i * .37); } else mug([C.red, C.cream, C.blue, C.yellow, C.green][i % 5], a + .16, y + .06, c + .2 + i * .37); });
    lay('couch', (a, b, c, d, h) => { const m = (a + b) / 2, hex = 0xd8622e; for (const x of [a + .08, b - .16]) for (const z of [c + .06, d - .14]) inside(C.woodDark, x, x + .1, 0, .15, z, z + .1); inside(hex, a, b, .13, .34, c, d, -.02); inside(hex, a, b, .34, 1.22, c, c + .3, -.02); for (const x of [a, b - .26]) inside(hex, x, x + .26, .34, .82, c, d + .02, -.02); for (const [x0, x1] of [[a + .26, m], [m, b - .26]]) inside(0xf0843a, x0 + .01, x1 - .01, .34, h, c + .3, d + .03, -.018); });
    lay('low', (a, b, c, d, h) => { inside(wood, a, b, h - .07, h, c, d, -.018); for (const x of [a + .05, b - .12]) for (const z of [c + .05, d - .12]) inside(C.woodDark, x, x + .09, 0, h - .07, z, z + .09, -.01); mug(C.yellow, a + .35, h, (c + d) / 2); inside(C.blue, b - .4, b - .12, h, h + .05, c + .12, c + .38, -.01); });
    lay('plant', (a, b, c, d) => { const x = (a + b) / 2, z = (c + d) / 2; cup(C.red, x, 0, z, .17, .25, .4); cup(C.woodDark, x, .4, z, .04, .03, .6); for (const [u, y, w, r] of [[0, 1.4, 0, .3], [-.13, 1.08, .08, .21], [.13, 1.12, -.06, .21]]) orb(C.greenDark, x + u, y, z + w, r, -.02); });
    for (const it of Object.values(SETS)) use(it, (a, b, c, d) => {
      const x = (a + b) / 2, z = (c + d) / 2; cup(C.shop, x, 0, z, .2, .05, .7); cup(wood, x, .7, z, .42, .42, .06, -.018); mug(it[0] % 2 ? C.red : C.cream, x - .1, .76, z + .06);
      for (const [x0, x1, z0, z1, dx, dz] of chairs(it)) { for (const u of [x0 + .02, x1 - .1]) for (const v of [z0 + .02, z1 - .1]) inside(C.woodDark, u, u + .08, 0, .44, v, v + .08); inside(C.wood, x0, x1, .44, .52, z0, z1, -.018); inside(C.wood, dx > 0 ? x1 - .08 : x0, dx < 0 ? x0 + .08 : x1, .52, 1.14, dz > 0 ? z1 - .08 : z0, dz < 0 ? z0 + .08 : z1, -.018); }
    });
    // the menu, in chalk above the mugs
    turn = TURNS.mugs; inside(C.woodDark, X1 - .05, X1, 2.2, 2.96, .6, 4, -.02); inside(0x1d3a34, X1 - .06, X1 - .05, 2.25, 2.91, .66, 3.94); for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const z = .85 + k * 1.6, y = 2.74 - i * .19; inside(C.cream, X1 - .07, X1 - .06, y, y + .05, z, z + .75 - (i + k) % 2 * .15); inside(C.yellow, X1 - .07, X1 - .06, y, y + .05, z + .95, z + 1.15); }
    turn = null;
    for (const [x, z] of [[-1.1, 5.8], [-1.1, 1.25]]) { kit.light = 0; box(null, INK, x - .012, x + .012, 2.72, Y, z - .012, z + .012, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.08, .3, .2, 10).translate(x, 2.64, z), C.shopLight, null, -.02); kit.light = 4.5; ball(null, C.yellow, x, 2.54, z, .11, 0); kit.light = 0; }
  }

  // ---- the front door of the flats, under the fire escape ----
  {
    const m = put(front, DOOR.x, 0, 0), w = DOOR.w / 2;
    box(m, C.greenDark, -w, w, 0, DOOR.h, 0, .05, 0); lit(4.5, () => box(m, C.yellow, -w + .2, w - .2, 1.15, 2.0, .05, .07, .025)); box(m, C.sash, -.03, .03, 1.15, 2.0, .07, .09, 0); box(m, C.green, -w + .2, w - .2, .22, .85, .05, .08, .02); ball(m, C.yellow, w - .1, 1.02, .11, .06);
    for (const d of [-1, 1]) { box(m, C.stone, d * (w + .14) - .14, d * (w + .14) + .14, 0, 2.7, 0, .2); box(m, C.stoneDark, d * (w + .14) - .18, d * (w + .14) + .18, 0, .3, 0, .25); }
    lit(4.5, () => box(m, C.yellow, -w, w, DOOR.h + .1, 2.66, 0, .06, 0)); box(m, C.sash, -w, w, DOOR.h, DOOR.h + .1, 0, .14, .02); for (const x of [-.18, .18]) box(m, C.sash, x - .03, x + .03, DOOR.h + .1, 2.66, .06, .12, 0);
    box(m, C.stoneLight, -w - .36, w + .36, 2.68, 2.94, 0, .4); box(m, C.stoneDark, -w - .3, w + .3, -.4, .025, 0, .4, .02);
  }
  // the side past the shop: a stone base and two barred windows
  box(side, C.stoneDark, BACK, SHOP.z - .15, DEEP, .55, 0, .12, .035);
  for (const x of [-.9, -3.4]) { const m = put(side, x, 1.15, 0); lit(1.35, () => box(m, C.glass, -.75, .75, 0, 1.2, 0, .05, .05)); for (const u of [-.5, -.25, 0, .25, .5]) box(m, C.sash, u - .025, u + .025, 0, 1.2, .08, .13, 0); box(m, C.stoneLight, -.95, .95, -.18, 0, 0, .24); box(m, C.stone, -.95, .95, 1.22, 1.5, 0, .18); }

  const out = kit.finish();
  out.userData.rooms = [[-1.1, 2.4, 5.8], [-1.1, 2.4, 1.25]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's lamps hang, for lamplight.js
  return out;
}
