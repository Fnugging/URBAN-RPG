// ---------- Flats over shops ----------
// A five-storey New York apartment building in the middle of a row: four windows a floor under heavy hoods, a black fire escape down the middle,
// a big bracketed cornice, and at street level the front door of the flats between two small storefronts that can be walked into.
//
// It stands on y = 0 with its front facing +z. Its sides are flat, so that they join into a row. Most are SHOPFLATS_WIDTH wide; a look can have a width of its own (`wide`), or be a corner building (`corner`),
// whose windows, cornice and shopfront go on round its -x side.
// They're all built alike: `seed` picks the brick, the trim and the two shops, round and round through LOOKS.
// In a shop the camera goes through the walls, as it does at home (see `home` in solid.js). The flats are solid, but the fire escape can be stood on and climbed from floor to floor, up to a ladder over the cornice to the roof.
import * as THREE from 'three';
import { shapes, lettering, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';

export const SHOPFLATS_WIDTH = 9.05;
const FRONT = 8.2, BACK = -5, DEEP = -1;
const FLOORS = [3.7, 6.8, 9.9, 13], RISE = 3.1, LOW = 3.62, ROOF = 17.2, TOP = 17.5, OVER = .85;
// the fire escape: half its length, how wide the lane along the wall and the whole of it are, and its stairs, which all go up the same way in the outer lane
const LONG = 2.2, LANE = 1.4, DEPTH = LANE + 1.1, STAIR = 1.3, TREADS = 10, GO = STAIR * 2 / 9, LADDER_X = -1.85;
const HEAD = 2.6, ROOM = .2, OUT = 1.05;   // the shops: the top of their windows, how deep their fronts are, and how far an awning stands out

// Inside: each shop reaches from the wall between the two (IN) to the wall at the end (END), and from BACKWALL to its window. The front door of the flats is boxed in, in one corner
const IN = .08, BACKWALL = .9, CEIL = 3.3, BOXED = 7.5;
const SIDE = [6.75, 4.6, 2.45, .3, -1.85, -4], PANE = [6.25, 7.75];   // on a corner building: the middles of the windows along its side, and where the shop's window there starts and stops
// What depends on how wide a building is. COLUMNS: the middles of its windows. SHOP, WIDE: how far a shop's middle is from the front door, and half its width.
// SPLIT, ENTRY: from there, where its window starts and its door is. LEDGE: the piece in the window, given as in FURNITURE
function measure({ wide = SHOPFLATS_WIDTH }) {
  const e = (wide - SHOPFLATS_WIDTH) / 2, END = 4.4 + e;
  return { HALF: wide / 2, COLUMNS: [-3.42 - e * .6, -1.05, 1.05, 3.42 + e * .6], SHOP: 2.52 + e / 2, WIDE: 1.72 + e / 2, END, SPLIT: -.32 - e / 2, ENTRY: { u: -1 - e / 2, w: 1.2, h: 2.2 }, LEDGE: [24, 2.2, END, 7.32, 8, .57, 1.1] };
}
// What's in each, for both its shape and what's in the way: [piece, x0, x1, z0, z1, height, how high it's drawn, and how high up it starts], x being how far it is from the middle of the building.
// The pieces are numbered as in walkup.js: 26, 29 and 30 are tall, and fade when they're between him and the camera
export const LOW_PIECES = [24, 25, 27, 28];
const FURNITURE = (END) => ({   // (low things stand a little off the walls, which are cut away with whatever hangs on them)
  pizza: { oven: [26, 2.5, END - .16, 1, 1.8, 1.72, 2.2], counter: [25, 2.75, 3.4, 2.6, 6.3, 1, 1.75], table: [27, .4, 1.1, 1.9, 2.6, .76, 1.05], table2: [28, .4, 1.1, 4.5, 5.2, .76, 1.05], chairs: [27, .57, .93, 1.35, 3.15, .48], chairs2: [28, .57, .93, 3.95, 5.75, .48] },   // (room to stand between the counter and the wall, and before the oven)
  flowers: { stand: [30, 3.27, 4.22, 2.2, 6.4, 1.05, 1.6], counter: [27, 1.7, 3.1, 1.45, 2, 1, 1.3], plant: [26, .2, .85, 1, 1.65, 1.9], shelf: [29, IN, .45, 3, 5.6, 1.95] },
  pictures: { chair: [25, 2.75, 3.4, 2.2, 3.9, .8, 1.3], cabinet: [27, 3.79, 4.24, 2.2, 3.7, 1, 1.35], bench: [28, .27, .84, 3.9, 6.1, .5, 1], desk: [24, .4, 1, 1.4, 2.8, 1, 1.4] },
  bowls: { ledge: [24, 2.3, 4.2, 7.34, 7.9, .95, 1.2], seats: [24, 2.3, 4.2, 6.77, 7.13, .66], counter: [25, 2.4, 3, 1.7, 4.96, 1.05, 1.4], foot: [25, 3, END - .14, 4.36, 4.96, 1.05, 1.4], kitchen: [26, 3.95, END, 1.05, 3.45, .95, 1.35], shelf: [29, 4.05, END, 1.05, 4.3, 2.4, 2.4, 2.08], stools: [27, 1.82, 2.18, 2.1, 4.54, .66] },   // (the counter's an L: its foot goes to the wall, across the shop. A table in the window, in place of the ledge)
  records: { bins: [30, END - 1.05, END - .16, 2.2, 6.2, .95, 1.35], bins2: [26, .27, 1.09, 3.4, 6.2, .95, 1.35], counter: [27, 1.7, 3.3, 1.45, 2, 1, 1.3], speakers: [29, .27, .87, 1, 1.55, 1.9] },
  barber: { station: [25, END - .5, END - .14, 1.7, 5.9, .95, 1.3], desk: [25, 1.75, 2.95, 1.95, 2.45, 1, 1.4], ...Object.fromEntries([3.8, 5.25].map((z, i) => ['chair' + i, [27, 2.8, 3.6, z - .36, z + .36, .62, 1.5]])), bench: [28, .27, .84, 2.7, 5.7, .5, 1] },
});
// How a piece that's more than one thing is split up, as boxes: a row of stools, or the two seats at a table
const parts = (name, [, x0, x1, z0, z1]) => name === 'stools' ? STOOLS.map((z) => [x0, x1, z - .18, z + .18]) : name === 'seats' ? SEATS.map((x) => [x - .18, x + .18, z0, z1]) : name.startsWith('chairs') ? [[x0, x1, z0, z0 + .36], [x0, x1, z1 - .36, z1]] : [[x0, x1, z0, z1]];
const STOOLS = [2.28, 3.32, 4.36], SEATS = [2.8, 3.7];   // the noodle bar's: along the counter, and at the table in the window

const C = {
  roof: 0x43365f, sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, cream: 0xffe9bd, gold: 0xffd021, stone: 0xb99aa0, stoneDark: 0x7d6274,
  red: 0xf23a3a, green: 0x18cc5e, greenDark: 0x0a8f56, pink: 0xff6fae, wood: 0xb0683c, woodDark: 0x74402f, blue: 0x2f6fd0,
};
// Each shop: its sign, its woodwork (and a lighter one), the board, the letters, the wall behind its window, what's in it, and its awning if it has one
const LOOKS = [
  { brick: 0xb8323c, light: 0xd44c4c, dark: 0x841f38, trim: 0xe0a050, trimLight: 0xf7c67e, trimDark: 0xa86c3c, cornice: [0x6e1230, 0x9c1f38, 0xbf3044], door: 0x2f6fd0,
    shops: [{ sign: 'TATTOO', size: .4, wood: 0x2b1d47, woodLight: 0x4a3670, board: 0x130c22, ink: 0xffd021, wall: 0xe88a4a, goods: 'pictures' }, { sign: 'NOODLES', size: .36, wood: 0x8a1230, woodLight: 0xc4283c, board: 0xe0263c, ink: 0xffe9bd, wall: 0xf0b860, goods: 'bowls' }] },
  { brick: 0x9a4638, light: 0xb8604a, dark: 0x6e2c34, trim: 0x57303e, trimLight: 0x7c4a50, trimDark: 0x3a1f30, cornice: [0x3a1f30, 0x57303e, 0x7c4a50], door: 0x0a8f56,
    shops: [{ sign: 'PIZZA', size: .42, wood: 0x1f6a4a, woodLight: 0x2f9a68, board: 0xd8283c, ink: 0xffe9bd, wall: 0xffe0a0, goods: 'pizza' }, { sign: 'LOTUS', size: .33, wood: 0x2a2f78, woodLight: 0x4452b0, board: 0x2a2f78, ink: 0xffe9bd, wall: 0xf0a0b0, goods: 'flowers', awning: [0x27307e, 0x35429c] }] },
  { wide: 9.9, corner: true, brick: 0x6e3c3a, light: 0x8c544c, dark: 0x4c2830, trim: 0x1f6a4a, trimLight: 0x2f8a60, trimDark: 0x144834, cornice: [0x123f30, 0x1c5e44, 0x2a7c58], door: 0x0a8f56,
    shops: [{ sign: 'BARBER', size: .42, wood: 0x1d4a7c, woodLight: 0x3474ac, board: 0x14223e, ink: 0xffe9bd, wall: 0x86cdbf, goods: 'barber' }, { sign: 'RECORDS', size: .33, wood: 0x7a2448, woodLight: 0xa83a5c, board: 0x7a2448, ink: 0xffe9bd, wall: 0xf0c890, goods: 'records', awning: [0xa83420, 0xd0502a] }] },
];

// What can be stood on and what's in the way (see solid.js)
const solids = LOOKS.map((look) => {
  const { HALF, COLUMNS, SHOP, WIDE, END, SPLIT, ENTRY, LEDGE } = measure(look);
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => { list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]); return list[list.length - 1]; };
  wall(-HALF, HALF, BACK, F, ROOF, CEIL); add(-HALF, HALF, BACK, F, .035); add(-HALF, HALF, F, F + .2, LOW, HEAD); add(-.55, .55, F, F + .42, .12);
  // the ground floor, round the two shops, and what's in them
  wall(-HALF, HALF, BACK, BACKWALL); wall(-IN, IN, BACKWALL, F); wall(IN - .9, .9 - IN, BOXED, F);
  look.shops.forEach((shop, n) => {
    const d = n ? 1 : -1, side = (x0, x1, ...rest) => wall(Math.min(d * x0, d * x1), Math.max(d * x0, d * x1), ...rest);
    side(END, HALF, BACK, F); side(SHOP + SPLIT - .08, END, F - ROOM, F); side(SHOP - WIDE, SHOP + SPLIT, F - ROOM, F, LOW, ENTRY.h);
    for (const [name, it] of Object.entries({ ledge: LEDGE, ...FURNITURE(END)[shop.goods] }))
      for (const [u, v, a, b] of parts(name, it)) { const [piece, , , , , h, drawn = h, low] = it, p = side(u, v, a, b, h, low); p[9] = piece; p[10] = lift(drawn); }
  });
  add(look.corner ? -HALF - OVER : -HALF, HALF, F - .5, F + OVER, TOP, TOP - 1); if (look.corner) add(-HALF - OVER, -HALF + .5, BACK, F, TOP, TOP - 1); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1, 1.4, -3.4, -.9, ROOF + 2.3, ROOF); add(2.6, 3.8, 2.2, 3.4, ROOF + 1.6, ROOF);
  FLOORS.forEach((y, i) => { const h = i === 3 ? 1.6 : 1.85; for (const x of COLUMNS) add(x - .78, x + .78, F, F + .3, y + .6, y + .4); for (const x of [COLUMNS[0], COLUMNS[3]]) add(x - .84, x + .84, F, F + .3, y + h + 1, y + h + .64); });
  const D = DEPTH, S = STAIR, put = (x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom);
  FLOORS.forEach((y, i) => {
    if (!i) put(-LONG, LONG, 0, D, y, y - .1);
    else { put(-LONG, LONG, 0, LANE, y, y - .1); put(-LONG, -S, LANE, D, y, y - .1); put(S - .02, LONG, LANE, D, y, y - .1); }   // (a hole over the flight that comes up to it)
    if (i < FLOORS.length - 1) for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * RISE / TREADS; put(x, x + GO, LANE + .04, D, h, h - .3); }
    put(-LONG, LONG, D - .06, D + .02, y + .95, y - .1);
    for (const s of [-1, 1]) put(s * LONG - .04, s * LONG + .04, 0, D, y + .95, y - .1);
  });
  list.ladders = [{ x: LADDER_X, z: F + OVER + .16, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = [-1, 1].map((d) => [Math.min(d * IN, d * END), Math.max(d * IN, d * END), BACKWALL, F - ROOM, lift(0), lift(CEIL)]);   // the camera goes through their walls
  list.doors = look.shops.map((shop, n) => { const d = n ? 1 : -1; return { x: d * (SHOP + ENTRY.u), z: F - ROOM / 2, turn: d < 0 ? Math.PI : 0, way: d, y: lift(0), w: ENTRY.w, h: ENTRY.h, color: shop.woodLight, dark: shop.wood, window: true }; });   // (they only open inwards)
  return list;
});
export const shopflatsSolid = (seed = 1) => solids[(seed - 1) % LOOKS.length];

export function shopflatsGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const L = LOOKS[(seed - 1) % LOOKS.length], { HALF, COLUMNS, SHOP, WIDE, END, SPLIT, LEDGE } = measure(L), F = FRONT, kit = shapes({ half: L.corner ? Infinity : HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn)), front = at(0, 0, F), side = at(-HALF, 0, 0, -Math.PI / 2);   // (along the side, x is z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, L.brick, -HALF, HALF, LOW - .1, TOP - .9, BACK, F, -.05);
  box(null, L.dark, -HALF, HALF, DEEP, LOW - .1, BACK, BACKWALL - .03, 0); for (const d of [-1, 1]) for (const [y0, y1, z0, z1] of L.corner && d < 0 ? [[DEEP, LOW - .1, BACKWALL - .03, PANE[0]], [DEEP, .5, ...PANE], [HEAD, LOW - .1, ...PANE], [DEEP, LOW - .1, PANE[1], F - ROOM]] : [[DEEP, LOW - .1, BACKWALL - .03, F - ROOM]]) box(null, L.dark, d < 0 ? -HALF : END + .03, d < 0 ? -END - .03 : HALF, y0, y1, z0, z1, 0);
  for (const d of L.corner ? [1] : [-1, 1]) box(front, INK, d < 0 ? -HALF : HALF - .025, d < 0 ? .025 - HALF : HALF, LOW, TOP - 1.7, 0, .05, 0);   // where one building stops and the next starts
  kit.proud = true;
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .62], [.34, 1, .55], [-.18, 2, .5]]) if (rand() < .85) box(m, k % 2 ? L.light : L.dark, x + u - w / 2, x + u + w / 2, y + k * .27, y + k * .27 + .21, 0, .035, .022); };
  for (const [x, y] of [[-2.25, 5.3], [2.25, 8.5], [-2.25, 11.7], [2.2, 14.4], [0, 7.6], [0, 13.9]]) bricks(front, x, y);
  if (L.corner) for (const [x, y] of [[5.68, 5], [3.52, 8.4], [-.78, 5.6], [1.38, 11.4], [-2.92, 9], [5.68, 14.2], [-2.92, 14.6]]) box(side, y > 9 ? L.light : L.dark, x - .17, x + .17, y, y + .2, 0, .035, .02);   // (single ones, between the windows)
  for (const d of L.corner ? [1] : [-1, 1]) for (let i = 0; i < 8; i++) bricks(at(d * HALF, 0, 0, d * Math.PI / 2), -5.5 + rand() * 9, 2 + i * 1.7 + rand());

  // ---- windows, each under a heavy hood with a low arch to it ----
  function windowAt(m, h, { hood = true, cool = false } = {}) {
    const x = .54, f = .12, own = .02 + .96 * rand();
    box(m, C.sash, -x - .05, x + .05, -.05, h + .05, 0, .06, .045); lit(1 + own, () => box(m, C.glass, -x, x, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.35, y + h * .26], [-x * .75 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, h, .08, .17, .02);
    for (const [a, b, e] of [[0, f, .165], [h - f, h, .165], [h * .5 - .06, h * .5 + .06, .19]]) box(m, C.sash, -x, x, a, b, .08, e, .02);
    box(m, L.trim, -x - .2, x + .2, -.19, 0, 0, .28);
    if (hood) {
      for (const d of [-1, 1]) { box(m, L.trimDark, d * .42 - .09, d * .42 + .09, -.32, -.19, 0, .2, .02); box(m, L.trim, d * (x + .15) - .1, d * (x + .15) + .1, h - .2, h + .08, 0, .22, .03); }
      const low = Array.from({ length: 9 }, (_, i) => { const u = 1 - i / 4; return [u * (x + .3), h + .24 + .2 * Math.sqrt(1 - u * u * .96)]; });
      slab(m, L.trim, [[-x - .25, h + .05], [x + .25, h + .05], ...low], 0, .24, .035);
      slab(m, L.trimLight, [[-x - .3, h + .2], ...low.map(([a, b]) => [a, b - .07]).reverse().slice(1, -1), [x + .3, h + .2], ...low], 0, .32, .02);
    } else box(m, L.trim, -x - .2, x + .2, h + .05, h + .3, 0, .16);
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .6, 0), i === 3 ? 1.6 : 1.85, { cool: k % 3 === 0 && rand() < .4 }));
    if (L.corner) SIDE.forEach((x) => windowAt(put(side, x, y + .6, 0), i === 3 ? 1.6 : 1.85, { cool: rand() < .15 }));
    for (const x of [-2.7, 0, 2.7]) windowAt(at(x, y + .6, BACK, Math.PI), 1.85, { hood: false });
  });

  // ---- the cornice: panels between brackets, with a big bracket at each end and in the middle ----
  {
    const [dark, mid, light] = L.cornice, W = HALF;
    const wrap = L.corner ? 1 : 0;
    box(front, mid, -W, W, TOP - 1.72, TOP - 1.54, 0, .22, .03); box(front, dark, -W, W, TOP - 1.54, TOP - .5, 0, .1, .02);
    const bracket = (x, k, w, m = front) => slab(new THREE.Matrix4().multiplyMatrices(put(m, x, TOP - .52, .06), new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(w / 2, 0, 0)), light, [[0, -k], [.18, .03 - k], [.28, -.72 * k], [.34, -.45 * k], [.6, -.24 * k], [.62, 0], [0, 0]], 0, w, -.03);
    for (const x of [-W + .2, 0, W - .2]) bracket(x, 1.3, .32);
    for (const d of [-1, 1]) for (let i = 1; i < 5; i++) { const x = d * i * (W - .2) / 5; bracket(x, .8, .2); }
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const x = d * (i + .5) * (W - .2) / 5; box(front, mid, x - .24, x + .24, TOP - 1.36, TOP - .82, .1, .16, .025); }
    box(null, mid, -W - .68 * wrap, W, TOP - .54, TOP - .26, F - .5, F + .68, -.05); box(null, light, -W - OVER * wrap, W, TOP - .26, TOP, F - .5, F + OVER, -.05);
    if (wrap) {   // and round the side
      box(side, mid, BACK, F + .22, TOP - 1.72, TOP - 1.54, 0, .22, .03); box(side, dark, BACK, F + .1, TOP - 1.54, TOP - .5, 0, .1, .02);
      const n = 14, w = (F - BACK - .4) / n; for (let i = 0; i <= n; i++) { const x = BACK + .2 + i * w; bracket(x, i % 7 ? .8 : 1.3, i % 7 ? .2 : .32, side); if (i < n) box(side, mid, x + w / 2 - .24, x + w / 2 + .24, TOP - 1.36, TOP - .82, .1, .16, .025); }
      box(null, mid, -W - .68, -W + .5, TOP - .54, TOP - .26, BACK, F + .68, -.05); box(null, light, -W - OVER, -W + .5, TOP - .26, TOP, BACK, F + OVER, -.05);
    }
  }

  // ---- the roof ----
  box(null, C.roof, -HALF, HALF, TOP - .95, ROOF, BACK, F, 0); box(null, L.dark, -HALF, HALF, TOP - 1, TOP, BACK, BACK + .3, -.04);
  box(null, L.light, -1, 1.4, ROOF, ROOF + 2.15, -3.4, -.9, -.055); box(null, L.cornice[1], -1.15, 1.55, ROOF + 2.15, ROOF + 2.3, -3.55, -.75, -.05);   // the hut over the stairs
  { const m = at(.2, ROOF, -.9); box(m, L.door, -.5, .5, 0, 1.85, 0, .06); ball(m, C.gold, .32, .9, .1, .07); }
  box(null, L.dark, 2.6, 3.8, ROOF, ROOF + 1.45, 2.2, 3.4, -.05); box(null, L.trim, 2.5, 3.9, ROOF + 1.45, ROOF + 1.6, 2.1, 3.5, -.04);
  for (const [x, z] of [[2.95, 2.55], [3.45, 2.55], [2.95, 3.05], [3.45, 3.05]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, z), L.light, null, -.03);

  // ---- the fire escape ----
  {
    const D = DEPTH, S = STAIR, iron = (m, x0, x1, y0, y1, z0, z1, hex = IRON) => box(m, hex, x0, x1, y0, y1, z0, z1, -.014);
    const slats = (x0, x1, z0, z1, y) => { for (let z = z0 + .05; z < z1 - .02; z += .15) iron(front, x0, x1, y - .06, y, z, z + .085, IRON_LIGHT); for (const x of [x0, x1 - .06]) iron(front, x, x + .06, y - .12, y - .02, z0, z1); };
    const rail = (m, x0, x1) => { for (const y of [.12, .52, .9]) iron(m, x0, x1, y, y + .055, -.03, .03); const n = Math.max(1, Math.round((x1 - x0) / .27)); for (let i = 0; i <= n; i++) { const x = x0 + .025 + (x1 - x0 - .05) * i / n; iron(m, x - .02, x + .02, -.1, .92, -.02, .02); } };
    FLOORS.forEach((y, i) => {
      if (!i) slats(-LONG, LONG, .15, D, y); else { slats(-LONG, LONG, .15, LANE, y); slats(-LONG, -S, LANE, D, y); slats(S, LONG, LANE, D, y); }
      rail(put(front, 0, y, D - .02), -LONG, LONG); iron(front, -LONG, LONG, y - .13, y - .02, D - .06, D + .02);
      const drop = i ? .85 : .32;   // (the lowest brackets are shallow, to clear the signs)
      for (const d of [-1, 1]) { rail(put(front, d * LONG, y, 0, -Math.PI / 2), 0, D); slab(put(front, d * (LONG - .3) + .04, y - .1, 0, -Math.PI / 2), IRON, [[i ? 0 : .24, -drop], [i ? .1 : .34, -drop], [D - .1, -.06], [D - .1, 0], [0, 0]], 0, .07, -.02); }
      if (i === FLOORS.length - 1) return;
      const up = (x) => (x + S) / (S * 2) * RISE * .97;
      for (const w of [LANE + .06, D - .1]) { slab(put(front, 0, y, w), IRON, [[-S, -.06], [-S + .22, -.06], [S, up(S) - .24], [S, up(S)]], 0, .05, -.014); slab(put(front, 0, y, w), IRON, [[-S + .3, up(-S + .3) + .72], [S - .3, up(S - .3) + .72], [S - .3, up(S - .3) + .78], [-S + .3, up(-S + .3) + .78]], 0, .04, -.014); }
      for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * RISE / TREADS; iron(front, x, x + GO, h - .05, h, LANE + .07, D - .07, IRON_LIGHT); }
    });
    // the ladders: one pulled up out of reach of the pavement, and one over the cornice
    const ladder = (z, y0, y1, over) => {
      const m = put(front, LADDER_X, 0, z);
      for (const d of [-.27, .27]) { box(m, IRON, d - .03, d + .03, y0, y1 + .85, -.03, .03, -.018); box(m, IRON, d - .03, d + .03, y1 + .8, y1 + .86, -over, .03, -.018); box(m, IRON, d - .03, d + .03, y1, y1 + .84, -over - .03, -over + .03, -.018); }
      for (let y = y0 + .25; y < y1; y += .33) box(m, IRON_LIGHT, -.27, .27, y - .025, y + .025, -.025, .025, -.014);
    };
    ladder(D + .1, FLOORS[0] - .5, FLOORS[0] + 1.9, .06); ladder(OVER + .16, FLOORS[FLOORS.length - 1], TOP, .8);
  }

  // ---- inside a shop: d is which side it's on, and x how far from the middle of the building ----
  function interior(shop, d) {
    const F = FRONT - ROOM, floor = { pizza: [0xf6e6c8, 0xc8303c], flowers: [0xd0a878, 0xb98a5c], pictures: [0x6a5a86, 0x57486f], bowls: [0xf0dcb8, 0x9c2a3a], records: [0xc88a58, 0xa86c42], barber: [0xf0e4cc, 0x2f3f63] }[shop.goods], kind = (k) => kit.light = k + (kit.piece ? .6 + kit.piece * .01 : .5);
    const b = (hex, x0, x1, y0, y1, z0, z1, ink = 0, k = 3) => { kind(k); box(null, hex, Math.min(d * x0, d * x1), Math.max(d * x0, d * x1), y0, y1, z0, z1, ink); kit.light = 0; };
    const orb = (hex, x, y, z, r, k = 3) => { kind(k); ball(null, hex, d * x, y, z, r, -.018); kit.light = 0; };
    const cup = (hex, x, y, z, r0, r1, h, ink = -.018) => { kind(3); add(new THREE.CylinderGeometry(r1, r0, h, 9).translate(d * x, y + h / 2, z), hex, null, ink); kit.light = 0; };
    const hang = (hex, x, z, y, r, k = 3) => { b(INK, x - .01, x + .01, y, CEIL, z - .01, z + .01); orb(hex, x, y, z, r, k); };
    const stool = (x, z, hex) => { cup(C.metalDark, x, 0, z, .15, .05, .56, -.012); cup(hex, x, .56, z, .18, .18, .1); };
    const lamp = (x, z) => { b(INK, x - .012, x + .012, 2.62, CEIL, z - .012, z + .012); cup(shop.woodLight, x, 2.55, z, .3, .08, .2); orb(C.gold, x, 2.55, z, .11, 4); };

    // the room itself: its floor, its ceiling, and its walls with a painted lower part
    b(floor[0], IN, END, -.2, .035, BACKWALL, FRONT - .02);
    if (['pizza', 'bowls', 'barber'].includes(shop.goods)) { const n = 7, m = 12, w = (END - IN) / n, l = (F - BACKWALL) / m; for (let i = 0; i < n; i++) for (let j = i % 2; j < m; j += 2) b(floor[1], IN + i * w, IN + (i + 1) * w, .03, .04, BACKWALL + j * l, BACKWALL + (j + 1) * l); }
    else for (let x = IN + .43; x < END - .1; x += .43) b(floor[1], x - .014, x + .014, 0, .04, BACKWALL, F);
    b(C.cream, IN - .02, END + .02, CEIL, CEIL + .03, BACKWALL, FRONT - .02);
    for (const [x0, x1, z0, z1, dx, dz] of [[IN - .02, END + .02, BACKWALL - .02, BACKWALL, 0, 1], [END, END + .02, BACKWALL, L.corner && d < 0 ? PANE[0] : F, -1, 0], [IN - .02, IN, BACKWALL, BOXED, 1, 0], [IN, .9 - IN, BOXED, BOXED + .02, 0, -1], [.8 - IN, .9 - IN, BOXED, F, 1, 0]]) {
      const e = (hex, y0, y1, o) => b(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(shop.wall, 0, CEIL, 0); e(shop.woodLight, 0, 1, .012); e(shop.wood, 1, 1.06, .03); e(shop.wood, 0, .14, .03);
    }
    b(shop.wood, IN, .85 - IN, 0, CEIL, F - .3, F - .28); b(shop.wood, IN - .02, IN, 0, CEIL, BOXED, F);   // (behind the boxed-in corner, seen when its front is cut away)
    if (L.corner && d < 0) { b(shop.wall, END, END + .02, HEAD, CEIL, ...PANE); b(shop.woodLight, END, END + .02, 0, .57, ...PANE); b(shop.wall, END, END + .02, 0, CEIL, PANE[1], F); }
    b(shop.wall, IN, END, HEAD, CEIL, F - .012, F); b(shop.wall, SHOP + WIDE - .02, END, 0, CEIL, F - .012, F);
    if (['bowls', 'pictures'].includes(shop.goods)) for (const z of [1.7, 4.9]) { b(C.metal, 1.62, 1.98, CEIL - .09, CEIL, z, z + 1.9, -.016); for (const x of [1.71, 1.89]) { b(0xf2fbff, x - .035, x + .035, CEIL - .16, CEIL - .09, z + .08, z + 1.82, -.01, 4); for (const e of [z + .04, z + 1.8]) b(C.metalDark, x - .045, x + .045, CEIL - .17, CEIL - .08, e, e + .06); } }   // fluorescent tubes, two to a fitting
    else { lamp(2.1, 2.6); lamp(2.1, 5.9); }

    const at_ = FURNITURE(END)[shop.goods], use = (p, f) => { kit.piece = p[0]; f(...p.slice(1)); kit.piece = 0; }, mid = (a, c) => (a + c) / 2, INKED = -.02;
    const table = (x0, x1, z0, z1, h) => { const x = mid(x0, x1), z = mid(z0, z1); cup(C.woodDark, x, 0, z, .2, .06, h - .06); cup(C.wood, x, h - .06, z, .38, .38, .06); };
    const counter = (x0, x1, z0, z1, h, along = true) => { b(shop.wood, x0, x1, 0, h - .07, z0, z1, INKED); b(C.wood, x0 - .05, x1 + .05, h - .07, h, z0 - .05, z1 + .05, INKED); const n = Math.round((along ? z1 - z0 : x1 - x0) / .75), w = (along ? z1 - z0 : x1 - x0) / n; for (let i = 0; i < n; i++) along ? b(shop.woodLight, x0 - .02, x0, .16, h - .2, z0 + i * w + .07, z0 + (i + 1) * w - .07, -.012) : b(shop.woodLight, x0 + i * w + .07, x0 + (i + 1) * w - .07, .16, h - .2, z1, z1 + .02, -.012); };
    const till = (x, y, z, dx, dz) => {   // its screen faces whoever's serving: that way, dx or dz
      const t = (hex, u0, u1, y0, y1, v, line) => { const s = [u0 * (dx + dz), u1 * (dx + dz)].sort((p, q) => p - q); dx ? b(hex, x + s[0], x + s[1], y + y0, y + y1, z - v, z + v, line) : b(hex, x - v, x + v, y + y0, y + y1, z + s[0], z + s[1], line); };
      t(C.metalDark, -.17, .17, 0, .2, .18, INKED); t(C.sash, -.05, .05, .2, .4, .15, INKED); t(C.green, .05, .06, .25, .35, .1);
    };
    const flower = (x, y, z, pot, hex, big = 1) => { cup(pot, x, y, z, .1 * big, .15 * big, .22 * big); orb(C.greenDark, x, y + .32 * big, z, .16 * big); for (const [u, v, w] of [[-.1, .4, .06], [.1, .43, -.05], [0, .52, .03]]) orb(hex, x + u * big, y + v * big, z + w * big, .075 * big); };
    // a framed picture on a wall, facing along x (dx) or along z
    const heart = [[0, -.2], [.2, .02], [.17, .15], [.07, .17], [0, .08], [-.07, .17], [-.17, .15], [-.2, .02]], bolt = [[-.02, .2], [.12, .2], [.04, .05], [.14, .05], [-.06, -.22], [0, -.03], [-.12, -.03]];
    const star = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .09 : .21; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const frame = (x, y, z, dx, shape, hex, paper, k = 1) => { const m = at(d * x, y, z, dx * d * Math.PI / 2).scale(new THREE.Vector3(k, k, 1)); kind(3); box(m, INK, -.29, .29, -.31, .31, 0, .03, 0); box(m, paper, -.25, .25, -.27, .27, 0, .045, 0); slab(m, hex, shape, .045, .06, .012); kit.light = 0; };

    const SLEEVES = [C.red, C.gold, C.blue, C.pink, C.greenDark, C.cream, 0xf0843a, 0x8a4ad0], disc = Array.from({ length: 14 }, (_, i) => [Math.cos(i / 7 * Math.PI) * .2, Math.sin(i / 7 * Math.PI) * .2]);
    // a record in its sleeve, standing up and facing the street; and a bin of them, facing into the shop (way: which way that is)
    const sleeve = (x, y, z, i, k = 1) => { const w = .19 * k; b(INK, x - w - .02, x + w + .02, y, y + w * 2 + .04, z - .02, z + .01); b(SLEEVES[i % 8], x - w, x + w, y + .02, y + w * 2 + .02, z + .01, z + .025); orb(i % 3 ? C.cream : INK, x, y + w + .02, z + .01, w * .45); };
    const bins = (x0, x1, z0, z1, h, way) => { b(C.wood, x0, x1, .35, h - .1, z0, z1, INKED); for (const x of [x0 + .06, x1 - .06]) for (const z of [z0 + .06, z1 - .06]) b(C.woodDark, x - .05, x + .05, 0, .35, z - .05, z + .05, 0); const n = Math.round((z1 - z0) / .55), w = (z1 - z0) / n; for (let i = 0; i <= n; i++) b(C.woodDark, x0, x1, h - .1, h + .04, z0 + i * w - .02, z0 + i * w + .02); for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const x = (way < 0 ? x0 : x1) - way * (.1 + k * (x1 - x0 - .2) / 5); b(SLEEVES[(i * 3 + k * 5) % 8], x - .02, x + .02, h - .1, h + .2 + .035 * k, z0 + i * w + .06, z0 + (i + 1) * w - .06, -.01); } };
    // a barber's chair, facing the mirrors
    const barberChair = (x0, x1, z0, z1, h) => {
      const x = mid(x0, x1), z = mid(z0, z1); cup(C.metalDark, x, 0, z, .3, .24, .08); cup(C.metal, x, .08, z, .09, .09, .34);
      b(C.metal, x0 + .04, x1 - .04, .42, .5, z0 + .06, z1 - .06, INKED); b(C.red, x0 + .06, x1 - .02, .5, h, z0 + .06, z1 - .06, INKED); b(C.red, x0, x0 + .15, h, 1.22, z0 + .06, z1 - .06, INKED); b(C.cream, x0 + .01, x0 + .14, 1.27, 1.47, z - .16, z + .16, INKED); b(C.metal, x0 + .05, x0 + .1, 1.2, 1.3, z - .06, z + .06);
      for (const u of [z0, z1 - .09]) { b(C.metal, x0 + .1, x0 + .16, h - .1, .82, u + .02, u + .07); b(C.metal, x1 - .16, x1 - .1, h - .1, .82, u + .02, u + .07); b(C.cream, x0 + .06, x1 - .06, .8, .88, u, u + .09, INKED); }
      b(C.metal, x1 - .02, x1 + .2, .2, .25, z - .2, z + .2, INKED); b(C.metal, x1 - .06, x1, .22, .46, z - .04, z + .04);
    };

    // a pizza lying flat, r across from its middle: crust, cheese and pepperoni
    const pizza = (x, y, z, r) => { cup(0xd98a3c, x, y, z, r, r, .035); cup(C.gold, x, y + .035, z, r * .86, r * .86, .012, 0); for (let i = 0; i < 6; i++) { const a = i * 2.4 + x * 7, q = r * (i ? .55 : 0); cup(C.red, x + Math.cos(a) * q, y + .045, z + Math.sin(a) * q, r * .15, r * .15, .012, 0); } };
    // the ledge in the window, dressed for the street
    if (shop.goods !== 'bowls') use(LEDGE, (x0, x1, z0, z1, h) => {
      b(shop.wood, x0, x1, 0, h - .06, z0, z1, 0); b(C.wood, x0 - .03, x1, h - .06, h, z0 - .04, z1 + .02, -.015);
      const spots = [x0 + .4, mid(x0, x1), x1 - .45], z = z0 + .25;
      spots.forEach((x, i) => {
        if (shop.goods === 'pizza') { cup(C.metalDark, x, h, z, .12, .04, .1 + .12 * (i % 2)); cup(C.metal, x, h + .1 + .12 * (i % 2), z, .3, .3, .025); pizza(x, h + .125 + .12 * (i % 2), z, .27); }
        else if (shop.goods === 'flowers') flower(x, h, z, [C.blue, C.gold, C.red][i], [C.pink, C.cream, C.gold][i], 1.15);
        else if (shop.goods === 'records') sleeve(x, h, z, i * 2 + 1, 1.35);
        else if (shop.goods === 'barber') { if (i === 1) { cup(C.glass, x, h, z, .1, .1, .32); cup(C.metal, x, h + .32, z, .11, .08, .05); } else for (const [u, hex, tall] of [[-.17, C.greenDark, .3], [.02, C.gold, .36], [.2, C.red, .28]]) { cup(hex, x + u, h, z, .075, .075, tall); cup(C.cream, x + u, h + tall, z, .035, .035, .09); } }   // tonics
        else frame(x, h + .36, z, 0, [heart, star, bolt][i], [C.red, C.blue, C.greenDark][i], C.cream);
      });
    });

    if (shop.goods === 'pizza') {   // a pizza place: the oven at the back, whole pies in a case on the counter, and two tables
      use(at_.oven, (x0, x1, z0, z1, h) => {   // two decks of it, one on the other, both lit
        for (const x of [x0 + .06, x1 - .14]) for (const z of [z0 + .06, z1 - .14]) b(C.metalDark, x, x + .08, 0, .3, z, z + .08);
        for (const [y0, y1] of [[.3, .98], [1.02, h]]) {
          b(C.metal, x0, x1, y0, y1, z0, z1, INKED); b(C.metalDark, x0 + .1, x1 - .42, y0 + .14, y1 - .12, z1, z1 + .03, -.014); b(0xff8a2a, x0 + .22, x1 - .54, y0 + .27, y1 - .24, z1 + .03, z1 + .04, 0, 4); b(C.metal, x0 + .2, x1 - .52, y1 - .2, y1 - .16, z1 + .05, z1 + .09, -.01);
          for (const y of [.2, .42]) orb(C.red, x1 - .2, y0 + y, z1 + .02, .05);
        }
        for (let i = 0; i < 4; i++) b(i % 2 ? 0xf3dcb4 : C.cream, x0 + .15 + i * .02, x0 + .75 + i * .02, h + i * .09, h + .08 + i * .09, z0 + .08, z0 + .68, -.012);   // boxes to take away
        cup(C.metalDark, x1 - .35, h, mid(z0, z1), .13, .13, CEIL - h);   // its flue
      });
      use(at_.counter, (x0, x1, z0, z1, h) => {
        counter(x0, x1, z0, z1, h); till(mid(x0, x1), h, z1 - .4, 1, 0);
        const a = z0 + .08, e = z1 - .95; for (const y of [h + .3, h + .6]) b(C.metal, x0 + .02, x1 - .02, y, y + .035, a, e, -.012); for (const x of [x0 + .02, x1 - .07]) for (const z of [a, mid(a, e) - .025, e - .05]) b(C.metal, x, x + .05, h, h + .6, z, z + .05, -.01);   // the case
        for (let i = 0; i < 3; i++) { const z = a + .47 + i * (e - a - .94) / 2; pizza(mid(x0, x1), h + .01, z, .25); pizza(mid(x0, x1), h + .335, z, .22); }
      });
      for (const k of ['', 2]) { use(at_['table' + k], (x0, x1, z0, z1, h) => { table(x0, x1, z0, z1, h); pizza(mid(x0, x1), h, mid(z0, z1), .24); }); use(at_['chairs' + k], (...p) => { for (const [x0, x1, z0, z1] of parts('chairs', [0, ...p])) { cup(C.metalDark, mid(x0, x1), 0, mid(z0, z1), .14, .05, .4, -.012); cup(C.red, mid(x0, x1), .4, mid(z0, z1), .18, .18, .08); } }); }
      b(C.sash, END - .05, END, 1.4, 2.5, 3, 5.6, -.03); for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const z = 3.2 + k * 1.25, y = 2.27 - i * .23; b(C.cream, END - .06, END - .05, y, y + .06, z, z + .6); b(C.gold, END - .06, END - .05, y, y + .06, z + .75, z + .95); }   // the menu
      frame(IN, 1.9, 3.55, 1, [[-.2, .17], [0, -.23], [.2, .17], [0, .21]], C.gold, C.red, 1.5); frame(1.3, 2, BACKWALL, 0, [[-.2, .17], [0, -.23], [.2, .17], [0, .21]], C.red, C.cream, 1.5);
    } else if
 (shop.goods === 'flowers') {   // a florist: a stepped stand of flowers, a wall of pots, and plants hung from the ceiling
      use(at_.stand, (x0, x1, z0, z1) => { for (const [x, h] of [[x0, .4], [x0 + .32, .72], [x0 + .64, 1.05]]) b(C.wood, x, x1, 0, h, z0, z1, -.015); for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) flower(x0 + .16 + k * .32, [.4, .72, 1.05][k], z0 + .32 + i * .6, [C.blue, C.cream, C.red, C.gold][(i + k) % 4], [C.pink, C.gold, C.red, C.cream, 0xa060f0][(i * 2 + k) % 5], .95); });
      use(at_.counter, (x0, x1, z0, z1, h) => { counter(x0, x1, z0, z1, h, false); till(x1 - .35, h, mid(z0, z1), 0, -1); flower(x0 + .3, h, mid(z0, z1), C.cream, C.pink, .9); });
      use(at_.plant, (x0, x1, z0, z1) => { const x = mid(x0, x1), z = mid(z0, z1); cup(C.red, x, 0, z, .2, .3, .45); cup(C.woodDark, x, .45, z, .05, .04, .6); for (const [u, y, w, r] of [[0, 1.55, 0, .34], [-.12, 1.2, .1, .24], [.16, 1.25, -.05, .24]]) orb(C.greenDark, x + u, y, z + w, r); });
      use(at_.shelf, (x0, x1, z0, z1, h) => { for (const z of [z0, mid(z0, z1), z1]) b(C.wood, x0, x1, 0, h, z - .03, z + .03, -.015); for (const y of [.1, .72, 1.34, h]) b(C.wood, x0, x1, y - .05, y, z0, z1, -.015); for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const z = z0 + .35 + i * (z1 - z0 - .7) / 3; cup([C.pink, C.cream, C.blue, C.gold][(i + k) % 4], mid(x0, x1), .1 + k * .62, z, .09, .12, .18); orb(C.green, mid(x0, x1), .38 + k * .62, z, .13); } });
      for (const [x, z] of [[1.1, 6.6], [3, 4.2], [1.2, 2.2]]) { hang(C.greenDark, x, z, 2.6, .22); cup(C.cream, x, 2.32, z, .1, .19, .2); }
      frame(2.4, 1.95, BACKWALL, 0, star, C.pink, C.cream, 1.5);
    } else if (shop.goods === 'pictures') {   // a tattoo shop: the chair, the inks, and drawings all over the walls
      use(at_.chair, (x0, x1, z0, z1, h) => { const m = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(mid(d * x0, d * x1) + .29, 0, 0); cup(C.metalDark, mid(x0, x1), 0, mid(z0, z1), .3, .12, .42); kind(3); slab(m, C.red, [[z0 + .5, .42], [z1, .42], [z1, .58], [z0 + .62, .6], [z0 + .12, 1.28], [z0 - .04, 1.2]], 0, .58, -.022); kit.light = 0; for (const x of [x0 - .06, x1 - .04]) b(C.sash, x, x + .1, .66, .75, z0 + .55, z0 + 1.15, INKED); });
      use(at_.cabinet, (x0, x1, z0, z1, h) => { b(C.sash, x0, x1, 0, h, z0, z1, INKED); for (let i = 0; i < 2; i++) for (const y of [.12, .42, .72]) { b(shop.woodLight, x0 - .02, x0, y, y + .24, z0 + .06 + i * .74, z0 + .7 + i * .74, -.01); orb(C.gold, x0 - .04, y + .12, z0 + .38 + i * .74, .03); } for (let i = 0; i < 6; i++) cup([C.red, C.blue, C.gold, C.green, C.pink, C.cream][i], mid(x0, x1), h, z0 + .2 + i * .22, .06, .05, .18); });
      use(at_.bench, (x0, x1, z0, z1, h) => { b(C.sash, x0, x1, .1, h - .12, z0, z1, INKED); b(C.red, x0, x1 + .02, h - .12, h, z0, z1, INKED); b(C.red, x0, x0 + .14, h, .98, z0, z1, INKED); });
      use(at_.desk, (x0, x1, z0, z1, h) => { b(shop.woodLight, x0, x1, 0, h - .07, z0, z1, INKED); b(C.wood, x0 - .05, x1 + .05, h - .07, h, z0 - .05, z1 + .05, INKED); till(mid(x0, x1), h, z0 + .35, -1, 0); b(C.cream, x0 + .12, x1 - .12, h, h + .03, z1 - .75, z1 - .25, -.012); });
      const art = [[heart, C.red], [star, C.blue], [bolt, C.gold], [star, C.red], [bolt, C.greenDark], [heart, C.pink]], hung = (i, x, y, z, dx, k) => { const [s, hex] = art[i % 6]; frame(x, y, z, dx, s, hex, hex === C.gold ? C.blue : C.cream, k); };
      for (let i = 0; i < 7; i++) for (let k = 0; k < 2; k++) hung(i * 5 + k * 2, END, 1.65 + k * .75, 1.7 + i * .8, -1, 1.05);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) hung(i + k * 4 + 1, IN, 1.65 + k * .75, 1.9 + i * .85, 1, 1.05);
      hung(0, 2.25, 2.05, BACKWALL, 0, 2.1); hung(1, 1.15, 2.05, BACKWALL, 0, 1.2); hung(2, 3.35, 2.05, BACKWALL, 0, 1.2);
    } else if (shop.goods === 'records') {   // a record shop: bins to flick through, a turntable on the counter, and sleeves up the walls
      use(at_.bins, (x0, x1, z0, z1, h) => bins(x0, x1, z0, z1, h, -1)); use(at_.bins2, (x0, x1, z0, z1, h) => bins(x0, x1, z0, z1, h, 1));
      use(at_.counter, (x0, x1, z0, z1, h) => { counter(x0, x1, z0, z1, h, false); till(x1 - .3, h, mid(z0, z1), 0, -1); const x = x0 + .42, z = mid(z0, z1); b(C.woodDark, x - .3, x + .3, h, h + .1, z - .22, z + .22, INKED); cup(INK, x - .04, h + .1, z, .19, .19, .025, 0); cup(C.red, x - .04, h + .125, z, .06, .06, .01, 0); b(C.metal, x + .19, x + .23, h + .1, h + .16, z - .16, z + .12); });
      use(at_.speakers, (x0, x1, z0, z1, h) => { b(C.sash, x0, x1, 0, h, z0, z1, INKED); for (const [y, r] of [[.45, .22], [1.05, .22], [1.6, .13]]) { kind(3); add(new THREE.CylinderGeometry(r, r, .03, 12).rotateX(Math.PI / 2).translate(d * mid(x0, x1), y, z1 + .015), C.metalDark, null, 0); kit.light = 0; orb(C.metal, mid(x0, x1), y, z1 + .02, r * .4); } });
      const cover = (i, x, y, z, dx, k) => frame(x, y, z, dx, [disc, star, disc, heart, disc, bolt][i % 6], i % 2 ? SLEEVES[(i * 3 + 2) % 8] : INK, SLEEVES[(i * 3 + 5) % 8], k);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { cover(i + k * 5, END, 1.7 + k * .72, 2.1 + i * .8, -1, 1); if (i < 5) cover(i * 2 + k * 3 + 1, IN, 1.7 + k * .72, 2.4 + i * .8, 1, 1); }
      frame(2.5, 2.1, BACKWALL, 0, disc, INK, C.red, 2); cover(3, 1.4, 2.1, BACKWALL, 0, 1.15); cover(5, 3.6, 2.1, BACKWALL, 0, 1.15);
    } else if (shop.goods === 'barber') {   // a barber shop: two chairs before a wall of mirrors, a bench to wait on, and a counter at the back with room to stand behind it
      use(at_.station, (x0, x1, z0, z1, h) => { counter(x0, x1, z0, z1, h); for (const z of [3.08, 4.52]) for (const [u, hex] of [[-.13, C.gold], [0, C.glass], [.13, C.greenDark]]) { cup(hex, mid(x0, x1), h, z + u, .05, .05, .2); cup(C.cream, mid(x0, x1), h + .2, z + u, .025, .025, .06); } });
      for (const i of [0, 1]) use(at_['chair' + i], barberChair);
      use(at_.bench, (x0, x1, z0, z1, h) => { b(C.woodDark, x0, x1, .1, h - .12, z0, z1, INKED); b(C.red, x0, x1 + .02, h - .12, h, z0, z1, INKED); b(C.red, x0, x0 + .14, h, .98, z0, z1, INKED); });
      use(at_.desk, (x0, x1, z0, z1, h) => { counter(x0, x1, z0, z1, h, false); till(x1 - .35, h, mid(z0, z1), 0, -1); });
      for (const z of [2.35, 3.8, 5.25]) {   // the mirrors, each with a shine across it
        const m = at(d * END, 1.76, z, -d * Math.PI / 2); kind(3); box(m, INK, -.56, .56, -.62, .62, 0, .03, 0); box(m, C.gold, -.53, .53, -.59, .59, 0, .05, 0); box(m, 0x9fd2dc, -.45, .45, -.51, .51, 0, .06, 0);
        for (const [u, w] of [[-.3, .13], [-.08, .06]]) slab(m, C.shine, [[u, -.4], [u + w, -.4], [u + w + .3, .4], [u + .3, .4]], .06, .066, 0); kit.light = 0;
      }
      frame(IN, 1.85, 3.3, 1, star, C.red, C.cream, 1.25); frame(IN, 1.85, 4.3, 1, bolt, C.gold, C.blue, 1.25); frame(IN, 1.85, 5.3, 1, heart, C.red, C.cream, 1.25); frame(2.35, 2.05, BACKWALL, 0, star, C.blue, C.gold, 1.6);
      for (const [hex, y] of [[C.red, 2.66], [C.cream, 2.74], [C.blue, 2.82]]) for (const x of [IN, END]) b(hex, x === IN ? x : x - .03, x === IN ? x + .03 : x, y, y + .08, BACKWALL, x === IN ? BOXED : F, 0, 3);   // stripes round the walls
    } else {   // a noodle bar: stools at a long counter, the kitchen behind it, a table in the window, and three red lanterns
      use(at_.counter, (x0, x1, z0, z1, h) => { const [, , e, f] = at_.foot, o = .05, plan = (k) => [[x0 - k, z0 - k], [x1 + k, z0 - k], [x1 + k, f - k], [e, f - k], [e, z1 + k], [x0 - k, z1 + k]].map(([x, z]) => [d * x, z]); kind(3); kit.storey(shop.wood, plan(0), 0, h - .07, INKED); kit.storey(C.wood, plan(o), h - .07, h, INKED); kit.light = 0;
        const n = 4, w = (z1 - z0) / n; for (let i = 0; i < n; i++) b(shop.woodLight, x0 - .02, x0, .16, h - .2, z0 + i * w + .07, z0 + (i + 1) * w - .07, -.012); for (const i of [0, 1]) { const k = (e - x0) / 2; b(shop.woodLight, x0 + i * k + .07, x0 + (i + 1) * k - .07, .16, h - .2, z1, z1 + .02, -.012); }
        STOOLS.forEach((z, i) => { if (i === 2) return; cup([C.blue, C.red][i], mid(x0, x1) - .08, h, z, .08, .18, .14); orb(C.gold, mid(x0, x1) - .08, h + .12, z, .12); });
        till(e - .28, h, mid(f, z1), 0, -1); });
      use(at_.kitchen, (x0, x1, z0, z1, h) => { b(C.metal, x0, x1, 0, .95, z0, z1, INKED); for (let i = 0; i < 3; i++) b(C.metalDark, x0 - .015, x0, .2, .75, z0 + .08 + i * .76, z0 + .72 + i * .76, 0); for (const [i, z] of [1.45, 2.25, 3.05].entries()) { cup(C.metalDark, mid(x0, x1), .95, z, .19, .19, .3); cup(i === 1 ? C.gold : C.cream, mid(x0, x1), 1.2, z, .16, .16, .07, 0); } });
      use(at_.shelf, (x0, x1, z0, z1, h, drawn, y) => { b(C.wood, x0, x1, y, y + .06, z0, z1, -.015); for (let i = 0; i < 8; i++) cup([C.cream, C.blue, C.red][i % 3], mid(x0, x1), y + .06, z0 + .28 + i * .38, .07, .14, .1 + .05 * (i % 3)); });
      use(at_.stools, (x0, x1) => STOOLS.forEach((z) => stool(mid(x0, x1), z, C.red)));
      use(at_.seats, (x0, x1, z0, z1) => SEATS.forEach((x) => stool(x, mid(z0, z1), C.red)));
      use(at_.ledge, (x0, x1, z0, z1, h) => {   // the table in the window, a bowl at each place
        for (const x of [x0 + .1, x1 - .18]) { b(C.woodDark, x, x + .08, 0, h - .07, mid(z0, z1) - .05, mid(z0, z1) + .05, -.012); b(C.woodDark, x - .02, x + .1, 0, .06, z0 + .06, z1 - .06, -.012); } b(C.wood, x0, x1, h - .07, h, z0, z1, INKED);
        SEATS.forEach((x, i) => { const z = mid(z0, z1) - .04; cup([C.blue, C.red][i], x, h, z, .09, .19, .15); orb(C.gold, x, h + .13, z, .13); for (const u of [.03, .1]) b(INK, x + u, x + u + .022, h + .16, h + .42, z - .01, z + .01); });
      });
      for (const z of [1.9, 3.86, 5.82]) { hang(C.red, 2.7, z, 2.5, .2); b(C.gold, 2.62, 2.78, 2.27, 2.32, z - .08, z + .08); }
      frame(IN, 1.85, 3.5, 1, star, C.gold, C.red, 1.6); frame(IN, 1.85, 5, 1, heart, C.red, C.cream, 1.6); frame(2.2, 1.95, BACKWALL, 0, bolt, C.gold, C.blue, 1.8);
    }
  }

  // ---- the two storefronts. Each is drawn with u going outwards from the front door: its own door first, then its window ----
  L.shops.forEach((shop, n) => {
    const d = n ? 1 : -1, m = put(front, d * SHOP, 0, 0), W = WIDE;
    const b = (hex, u0, u1, y0, y1, z0, z1, ink) => box(m, hex, Math.min(d * u0, d * u1), Math.max(d * u0, d * u1), y0, y1, z0, z1, ink);
    const I0 = SPLIT + .1, I1 = W - .1, R = -ROOM;
    b(shop.wood, -W, W, HEAD, LOW, R, 0, 0);
    // the window: a panel under it, a frame round it
    b(shop.wood, SPLIT, W, DEEP, .55, R, .04, 0); b(shop.woodLight, SPLIT + .2, W - .22, .12, .42, .04, .07, .015);
    for (const u of [SPLIT, W - .1]) b(shop.wood, u - .08, u + .1, DEEP, HEAD, -.14, .1, .025);
    b(shop.woodLight, SPLIT - .08, W, .52, .62, -.1, .16, .025); b(shop.wood, SPLIT, W, 2.12, 2.2, -.06, .06, 0); b(shop.wood, (I0 + I1) / 2 - .03, (I0 + I1) / 2 + .03, 2.2, HEAD, -.06, .05, 0);
    interior(shop, d);
    // its door
    b(shop.wood, -W, SPLIT, DEEP, .03, R, .12, .015); b(shop.wood, -W, SPLIT, 2.2, HEAD, R, .05, .02); b(shop.wood, -W, -W + .12, DEEP, HEAD, R, .1, .025); lit(4.5, () => b(C.gold, -W + .2, SPLIT - .14, 2.28, HEAD - .06, .05, .065, .015));
    // its sign, on a board or on its awning
    if (shop.awning) {
      const [dark, light] = shop.awning, y0 = 3.3, y1 = 2.86, y2 = 2.38, O = OUT;
      slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(W, 0, 0)), light, [[0, y0 - .1], [O - .04, y1 - .1], [O - .04, y2], [O, y2], [O, y1], [0, y0]], 0, W * 2, -.03);
      box(m, dark, -W + .02, W - .02, y2 + .03, y1 - .05, O, O + .012, 0); box(m, C.cream, -W + .02, W - .02, y2 + .03, y2 + .07, O, O + .02, 0);
      lettering(kit, m, shop.sign, shop.size, shop.ink, y2 + .09, O + .01);
      for (const u of [-W + .02, W - .06]) slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(u + .04, 0, 0)), dark, [[0, HEAD], [O - .04, y2 + .06], [O - .04, y1 - .1], [0, y0 - .1]], 0, .03, 0);
      box(m, shop.wood, -W, W, HEAD, LOW - .15, 0, .06, .02);
    } else {
      box(m, shop.woodLight, -W, W, 2.64, 3.4, 0, .14, .03); box(m, shop.board, -W + .09, W - .09, 2.72, 3.32, .14, .17, .012);
      lettering(kit, m, shop.sign, shop.size, shop.ink, 3.02 - shop.size / 2, .165);
    }
  });
  // a ledge over both, and a post at each end and on either side of the front door
  box(front, L.trim, -HALF, HALF, LOW - .18, LOW, 0, .24, .03);
  for (const d of [-1, 1]) for (const [x0, x1] of [[SHOP + WIDE, HALF], [.62, SHOP - WIDE]]) { const a = Math.min(d * x0, d * x1), b = Math.max(d * x0, d * x1); box(null, L.trim, a, b, DEEP, LOW - .18, F - ROOM, F + .16, 0); box(front, L.trimDark, a - (x0 < 1 ? .03 : 0), b + (x0 < 1 ? .03 : 0), DEEP, .34, 0, .22, .025); box(front, L.trimLight, a - (x0 < 1 ? .03 : 0), b + (x0 < 1 ? .03 : 0), LOW - .42, LOW - .18, 0, .22, .025); }

  // ---- the shopfront goes on round the corner, and past it there are high windows, and barred ones at the back ----
  if (L.corner) {
    const shop = L.shops[0], [a, b] = PANE, T = HALF - END;
    box(side, L.trim, BACK, F + .24, LOW - .18, LOW, 0, .24, .03); box(side, L.trim, b + .1, F + .16, DEEP, LOW - .18, 0, .16, 0); box(side, L.trimDark, b + .1, F + .22, DEEP, .34, 0, .22, .025); box(side, L.trimLight, b + .1, F + .22, LOW - .42, LOW - .18, 0, .22, .025);
    box(side, L.trimDark, BACK, a - 1.05, DEEP, .55, 0, .12, .03);
    box(side, shop.wood, a - 1.05, b + .1, DEEP, .55, 0, .06, .02); box(side, shop.woodLight, a + .1, b - .1, .12, .42, .06, .09, .015); box(side, shop.wood, a - 1.05, a, .55, HEAD, 0, .06, .02); box(side, shop.woodLight, a - .85, a - .2, .8, 2.3, .06, .09, .015);
    for (const x of [a, b]) box(side, shop.wood, x - .09, x + .09, DEEP, HEAD, -T - .03, .1, .025);
    box(side, shop.woodLight, a - .1, b + .1, .52, .62, -T - .05, .16, .025); box(side, shop.wood, a, b, 2.12, 2.2, -.06, .06, 0); box(side, shop.wood, (a + b) / 2 - .03, (a + b) / 2 + .03, 2.2, HEAD, -.06, .05, 0);
    box(side, shop.wood, a - 1.05, b + .1, HEAD, LOW - .18, 0, .06, .02); box(side, shop.woodLight, a - 1.05, b + .1, 2.64, 3.4, 0, .14, .03); box(side, shop.board, a - .96, b + .01, 2.72, 3.32, .14, .17, .012); lettering(kit, put(side, (a + b - .95) / 2, 0, 0), shop.sign, .36, shop.ink, 2.84, .165);
    for (const x of [4, 2.1]) { const m = put(side, x, 1.75, 0); lit(1.35, () => box(m, C.glass, -.7, .7, 0, .85, 0, .06, .05)); for (const u of [-.72, -.24, .24, .72]) box(m, C.sash, u - .04, u + .04, 0, .85, .06, .14, .015); for (const y of [0, .85]) box(m, C.sash, -.76, .76, y - .05, y + .05, .06, .14, .015); box(m, L.trim, -.9, .9, -.22, -.05, 0, .24); box(m, L.trim, -.9, .9, .92, 1.14, 0, .2); }
    for (const x of [-.9, -3.3]) { const m = put(side, x, 1.15, 0); lit(1.6, () => box(m, C.glass, -.6, .6, 0, 1.3, 0, .05, .05)); for (const u of [-.45, -.22, 0, .22, .45]) box(m, IRON, u - .025, u + .025, 0, 1.3, .08, .13, 0); box(m, L.trim, -.8, .8, -.18, 0, 0, .24); box(m, L.trim, -.8, .8, 1.32, 1.58, 0, .2); }
  }

  // ---- a barber's pole, hung out from the outer corner of the shop so that it's seen from both streets ----
  L.shops.forEach((shop, n) => {
    if (shop.goods !== 'barber') return;
    const d = n ? 1 : -1, R = .13, Y = 2.02, H = .82, out = .3, m = at(d * (HALF + out), Y, F + out), rod = (hex, r0, r1, y0, y1, ink = -.022) => add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 12).translate(0, (y0 + y1) / 2, 0), hex, m, ink);
    for (const y of [-.1, H + .06]) box(at(d * (HALF + out / 2 - .06), Y + y, F + out / 2 - .06, d * Math.PI / 4), IRON, -.035, .035, 0, .05, -.26, .24, -.015);   // its brackets
    lit(3.5, () => {
      rod(C.cream, R, R, 0, H, -.024);
      for (const [hex, off] of [[0xe0263c, 0], [0x2f6fd0, Math.PI]]) {   // the stripes, winding up it
        const p = [], N = 40, turns = 1.6, w = .14, spot = (a, y) => [Math.cos(a) * (R + .006), THREE.MathUtils.clamp(y, 0, H), Math.sin(a) * (R + .006)];
        for (let i = -8; i < N; i++) { const a0 = i / N * turns * Math.PI * 2 + off, a1 = (i + 1) / N * turns * Math.PI * 2 + off, y0 = i / N * H, y1 = (i + 1) / N * H, q = [spot(a0, y0), spot(a0, y0 + w), spot(a1, y1 + w), spot(a1, y1)]; if (y1 + w > 0) p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
        add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), hex, m, 0);
      }
    });
    rod(IRON_LIGHT, .12, .17, -.12, 0); rod(IRON_LIGHT, .17, .12, H, H + .12); ball(m, C.gold, 0, H + .19, 0, .09); ball(m, C.gold, 0, -.15, 0, .06);
  });

  // ---- the front door of the flats, between them ----
  {
    const w = .62, h = 2.2, deep = new THREE.Color(L.door).multiplyScalar(.6).getHex();
    box(front, L.trimDark, -w, w, DEEP, LOW - .18, -ROOM, -.1, 0);
    box(front, L.door, -w + .08, w - .08, .12, h, -.1, -.04, .02); lit(4.5, () => box(front, C.gold, -.36, .36, 1.12, 2.02, -.04, -.02, .025)); box(front, deep, -.03, .03, 1.12, 2.02, -.02, .01, 0); box(front, deep, -.36, .36, .3, .92, -.04, -.015, .02); ball(front, C.gold, w - .17, 1.02, .02, .055);
    lit(4.5, () => box(front, C.gold, -w + .08, w - .08, h + .12, 2.72, -.1, -.05, .02)); for (const x of [-.18, .18]) box(front, L.trimDark, x - .025, x + .025, h + .12, 2.72, -.05, -.01, 0);
    box(front, L.trimLight, -w - .12, w + .12, 2.82, 3.08, -.1, .34, .03); box(front, C.stone, -.55, .55, -.5, .12, -.1, .42, .02);
  }
  const out = kit.finish();
  out.userData.rooms = [-1, 1].map((d) => [d * 2.1, 2.45 + PAVEMENT, 4.4]);   // where each shop's light comes from, for lamplight.js
  return out;
}
