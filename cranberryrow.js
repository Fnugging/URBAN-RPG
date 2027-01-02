// ---------- The row at Cranberry and Pike ----------
// Three New York buildings that stand side by side, drawn by one file because they're put together the same way.
// The red lofts: five storeys and very wide, red brick round two tall bays of pale metal windows, arched ones at the top, a black cornice and two black fire escapes. Downstairs there's a black shop, a white one, and a door under a blue awning.
// The gray flats: six narrow storeys of pale gray stone with curved balconies up the middle, joined by ladders, over a black front with a round gold awning.
// The green crown: brown stone with a carved cap over every window and a big green cornice, over a brick floor with one wide window and a black shop front. It's made for a corner: its right side is finished too.
//
// And one that stands by itself, next to the Uptown station: the plain brick one, three storeys, wide and low, with five windows on each floor and a flat top, over a blue shop, a red door and a black and silver shop. Its sides are plain.
//
// Each faces +z. Their sides are flat, to join a row. Every shop can be walked into, and is empty for now; nothing is written on them. What's upstairs is solid, but the fire escapes can be climbed to the roof.
import * as THREE from './vendor/three.module.js';
import { INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';
import { tools, chimney, inside } from './cranberrypair.js';

const FRONT = 6, BACK = -6, DEEP = -1, T = .2, REAR = -2;   // REAR: the back wall of every shop
const C = {
  black: 0x2b2442, blackLight: 0x443a62, blackDark: 0x1f1834, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0, white: 0xf0ece4, whiteDark: 0xc4bcc4,
  red: 0xb83c34, redLight: 0xd05844, redDark: 0x8c2e36, pale: 0xe0ccaa, paleLight: 0xf0e0c0, paleDark: 0xac9480, blue: 0x34509c, blueDark: 0x26386c,
  gray: 0xbcb2a4, grayLight: 0xd6ccba, grayDark: 0x94887e, iron: 0xd8d2c8, ironDark: 0xa8a2ac, gold: 0xe0a840, goldDark: 0xa87430,
  brown: 0xb4864c, brownLight: 0xd0a464, brownDark: 0x86603e, green: 0x4c9c80, greenLight: 0x74bc9c, greenDark: 0x2e6c60,
};
// half: half its width. low: where the ground floor ends, ceil: the shops' ceiling. roof, top, over: the roof, the top of its cornice and how far that stands out. hall: the middle of the door to what's upstairs.
// shops: each one's room from x0 to x1, where its front is open (bay), and its door
const RED = { half: 6.5, low: 4.3, ceil: 3.5, roof: 18.2, top: 19.4, over: .95, hall: 5.2, floors: [0, 1, 2, 3].map((i) => 4.6 + i * 3.4), rise: 3.4,
  shops: [{ x0: -6.3, x1: -1.1, bay: [-6.05, -1.3], door: { x: -2.15, w: 1.25, h: 2.35 } }, { x0: -.7, x1: 4.05, bay: [-.45, 3.8], door: { x: 2.95, w: 1.25, h: 2.35 } }] };
const GRAY = { half: 4.2, low: 3.95, ceil: 3.4, roof: 18.2, top: 18.8, over: .65, hall: -3.05, floors: [0, 1, 2, 3, 4].map((i) => 4.1 + i * 2.8), rise: 2.8,
  shops: [{ x0: -2.15, x1: 4, bay: [-1.95, 3.75], door: { x: .3, w: 1.3, h: 2.35 } }] };
const CROWN = { half: 3.8, low: 4.2, ceil: 3.45, roof: 18.6, top: 20.1, over: .95, hall: -2.85, floors: [7.9, 11.4, 14.9], rise: 3.5,
  shops: [{ x0: -1.95, x1: 3.55, bay: [-1.75, 3.3], door: { x: -.9, w: 1.25, h: 2.35 } }] };
const PLAIN = { half: 5.9, low: 4, ceil: 3.4, roof: 11.3, top: 11.95, over: .1, hall: -.15, floors: [4.25, 7.4], rise: 3.15,
  shops: [{ x0: -5.7, x1: -1.1, bay: [-5.5, -1.3], door: { x: -3.3, w: 1.3, h: 2.35 } }, { x0: .8, x1: 5.7, bay: [1, 5.5], door: { x: 1.75, w: 1.25, h: 2.35 } }] };
export const REDLOFTS_WIDTH = RED.half * 2, GRAYFLATS_WIDTH = GRAY.half * 2, GREENCROWN_WIDTH = CROWN.half * 2, PLAINBRICK_WIDTH = PLAIN.half * 2;
const ESCAPES = [-3.2, 3.2].map((middle) => ({ middle, long: 2.05, floors: RED.floors, rise: RED.rise, top: RED.top, over: RED.over, colors: [0x2b2442, 0x4a3f6a] }));

// The gray flats' balconies: half how long, how deep, and where the ladders are: LADDER out from the wall and SIDE from the middle, left and right by turns, with a hole above each, HOLE wide
const LONG = 2.55, DEPTH = 2.15, LADDER = .98, SIDE = .62, HOLE = .5;
const edge = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, c = Math.cos(a), s = Math.sin(a); return [-Math.sign(c) * Math.abs(c) ** .75 * LONG, Math.max(0, s) ** .6 * DEPTH]; });   // its curved edge, from the wall round to the wall, as [x, out]
const sideOf = (i) => i % 2 ? SIDE : -SIDE;   // where the ladder up from balcony i is

// What can be stood on and what's in the way (see solid.js)
function solidFor({ half, low, ceil, roof, top, shops, over }, hexes, more) {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, y1, y0, frame) => list.push([x0, x1, z0, z1, lift(y1), lift(y0), undefined, frame]);
  const wall = (x0, x1, z0, z1, y1 = low, y0) => list.push([x0, x1, z0, z1, lift(y1), lift(y0), undefined, undefined, true]);
  wall(-half, half, BACK, F, roof, ceil); add(-half, half, BACK, F, .035); wall(-half, half, BACK, REAR);
  let x = -half, from = -half;
  for (const { x0, x1, door: d } of shops) { const a = d.x - d.w / 2, b = d.x + d.w / 2; wall(x, x0, BACK, F); x = x1; wall(from, a, F - T, F); wall(a, b, F - T, F, low, d.h); from = b; }
  wall(x, half, BACK, F); wall(from, half, F - T, F);
  add(-half, half, F - .3, F + over, top, top - .9); add(-half, half, BACK, BACK + .3, top, roof);
  more(add, list, lift);
  list.home = shops.map((s) => [s.x0, s.x1, REAR, F - T, lift(0), lift(ceil)]);   // the camera goes through their walls
  list.doors = shops.map(({ door: d }, i) => ({ x: d.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: d.w, h: d.h, ...hexes[i], window: true }));
  return list;
}
export const redloftsSolid = solidFor(RED, [{ color: C.blackLight, dark: C.blackDark }, { color: C.white, dark: C.whiteDark }], (add, list, lift) => {
  add(-1.2, 1.2, -4.4, -2, RED.roof + 2.2, RED.roof); add(-4.6, -3.4, -2.6, -1.4, RED.roof + 1.6, RED.roof);
  list.ladders = ESCAPES.map((e) => { const [x, z] = escapeSolid((a, b, z0, z1, top, bottom) => add(a, b, FRONT + z0, FRONT + z1, top, bottom), e); return { x, z: FRONT + z, turn: 0, bottom: lift(RED.floors[3]), top: lift(RED.top) }; });
});
export const grayflatsSolid = solidFor(GRAY, [{ color: C.blackLight, dark: C.blackDark }], (add, list, lift) => {
  add(-2.9, -.7, -4, -1.8, GRAY.roof + 2.2, GRAY.roof); add(1.6, 2.8, -2.6, -1.4, GRAY.roof + 1.6, GRAY.roof); add(-1.35, 1.95, FRONT, FRONT + .8, 3.7, 2.7);
  const line = edge(12), out = (x) => { for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const [a, p] = line[i - 1], [b, q] = line[i]; return p + (q - p) * (x - a) / (b - a || 1); } return 0; };
  list.ladders = [];
  GRAY.floors.forEach((y, i) => {
    const hole = i ? sideOf(i - 1) : null, cuts = [-LONG, -2.3, -1.9, -SIDE - HOLE, -SIDE + HOLE, SIDE - HOLE, SIDE + HOLE, 1.9, 2.3, LONG];
    for (let k = 1; k < cuts.length; k++) { const a = cuts[k - 1], b = cuts[k], mid = (a + b) / 2; add(a, b, FRONT, FRONT + (hole !== null && Math.abs(mid - hole) < .1 ? LADDER : Math.max(.4, out(mid))), y, y - .1); }
    for (let k = 1; k < line.length; k++) { const [a, p] = line[k - 1], [b, q] = line[k], n = Math.hypot(b - a, q - p) / 2; add(-n - .02, n + .02, -.04, .04, y + 1.15, y - .1, { x: (a + b) / 2, z: FRONT + (p + q) / 2, turn: Math.atan2(p - q, b - a) }); }   // the railing
    const last = i === GRAY.floors.length - 1; list.ladders.push({ x: sideOf(i), z: FRONT + LADDER, turn: 0, bottom: lift(y), top: lift(last ? GRAY.top : y + GRAY.rise) });
  });
});
export const greencrownSolid = solidFor(CROWN, [{ color: C.blackLight, dark: C.blackDark }], (add) => {
  add(CROWN.half - .3, CROWN.half + CROWN.over, BACK, FRONT + CROWN.over, CROWN.top, CROWN.top - .9);
  add(-2.4, -.2, -4, -1.8, CROWN.roof + 2.2, CROWN.roof); add(1.2, 2.4, -2.6, -1.4, CROWN.roof + 1.6, CROWN.roof);
});

export const plainbrickSolid = solidFor(PLAIN, [{ color: 0x4c6488, dark: 0x2e405e }, { color: C.metal, dark: C.metalDark }], (add) => { add(-3.9, -1.7, -4, -1.8, PLAIN.roof + 2.2, PLAIN.roof); add(2.4, 3.6, -2.6, -1.4, PLAIN.roof + 1.6, PLAIN.roof); });

// The walls, hollow round the shops, with plain windows at the back
function walls({ box, add, back, sides, bricks, rand, windowAt, put }, { half: H, low, ceil, roof, top, shops }, hex, light, dark, plain) {
  const F = FRONT, B = REAR - .02; box(null, hex, -H, H, low, roof, BACK, F, -.05); box(null, hex, -H, H, DEEP, low, BACK, B, 0);
  let x = -H; for (const s of shops) { const [p, q] = s.bay; box(null, hex, x, s.x0 - .02, DEEP, low, B, F, 0); x = s.x1 + .02; box(null, hex, s.x0 - .02, p, DEEP, low, F - T, F, 0); box(null, hex, q, x, DEEP, low, F - T, F, 0); box(null, hex, p, q, ceil, low, F - T, F, 0); } box(null, hex, x, H, DEEP, low, B, F, 0);
  for (const x of [-H, H]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, roof - DEEP, 6, 10).translate(x, (roof + DEEP) / 2, z), INK);
  sides.forEach((m, i) => { if (i !== plain) for (let y = .8; y < roof - .8; y += 1) bricks(m, -4.6 + rand() * 9.2, y, light, dark); }); for (let y = 1.4; y < roof - 1; y += 1.9) bricks(back, rand() < .5 ? 1.3 : -1.3, y, light, dark);
  for (let y = 1.3; y < roof - 1.6; y += 3.3) for (let x = -H + 1.6; x < H - 1.2; x += 2.6) windowAt(put(back, x, y, 0), .5, 1.5, C.black, [1, [.5]]);
  box(null, C.roof, -H, H, roof, roof + .02, BACK + .3, F - .3, 0); box(null, dark, -H, H, roof - .1, top, BACK, BACK + .3, -.04); box(null, dark, -H, H, roof - .1, top - .02, F - .3, F, 0);
}
const hut = ({ box, ball, at }, x, y, hex, cap) => { box(null, hex, x - 1.1, x + 1.1, y, y + 2.05, -4, -1.8, -.05); box(null, cap, x - 1.22, x + 1.22, y + 2.05, y + 2.2, -4.12, -1.68, -.045); const m = at(x, y, -1.8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); };
// A line over a window: [x, y] from right to left, `up` higher in the middle; round: a half circle, not a shallow curve
const arc = (r, y, up, round, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, y + up * (round ? Math.sqrt(Math.max(0, 1 - u * u)) : 1 - u * u)]; });
// Rounds off the top of a window w (half) wide and h tall with pieces of wall, under a band of stone
function archOver({ slab }, m, w, h, up, wall, stone, round, band = .2) {
  const line = arc(w, h - up, up, round), W = w + .1, n = line.length, mid = (n - 1) / 2;
  slab(m, wall, [[W, h - up], [W, h + .1], [0, h + .1], ...line.slice(0, mid + 1).reverse()], .02, .17, 0); slab(m, wall, [[0, h + .1], [-W, h + .1], [-W, h - up], ...line.slice(mid).reverse()], .02, .17, 0);
  slab(m, stone, [...arc(w + band, h - up, up + band * (round ? 1 : .9), round), ...line.slice().reverse()], .03, .24, .022);
}
// One shop's front: a frame round its panes, over low panels, and its door with open glass over it. bars: where else the panes are divided
function shopfront({ box, front }, { bay: [p, q], door }, Y, M, hex, light, dark, bars = []) {
  const a = door.x - door.w / 2, b = door.x + door.w / 2;
  for (const [x, w] of [[p + .05, .05], [a - .06, .06], [b + .06, .06], [q - .05, .05], ...bars.map((x) => [x, .04])]) box(front, hex, x - w, x + w, bars.includes(x) ? .55 : DEEP, Y, -T, .06, .014);
  for (const [u, v] of [[p, a], [b, q]]) if (v - u > .3) { box(front, hex, u, v, DEEP, .55, -T, .05, .015); box(front, light, u, v, .55, .63, -T, .1, .014); box(front, dark, u + .22, v - .22, .12, .42, .05, .075, .01); }
  box(front, hex, p, q, M, M + .11, -T, .07, .014); box(front, hex, p, q, Y - .07, Y + .02, -T, .05, .01); box(front, hex, a, b, door.h, door.h + .08, -T, .05, .01); box(front, C.step, a, b, -.4, .04, -T, .24, .02);
}
// The door to what's upstairs
function hallDoor({ box, ball, lit }, m, hex, light, Y, pane = true) {
  box(m, C.blackDark, -.66, .66, 0, Y, 0, .04, 0); box(m, hex, -.56, .56, .05, 2.35, .04, .12, .018); if (pane) lit(4.5, () => box(m, C.lamp, -.34, .34, 1.1, 2.12, .12, .16, .014)); else box(m, light, -.38, .38, 1.1, 2.12, .12, .15, .012); box(m, light, -.38, .38, .25, .88, .12, .15, .012); ball(m, C.yellow, .46, 1, .17, .05); box(m, C.step, -.7, .7, -.4, .05, 0, .3, .02);
}
const rooms = (list) => list.flatMap(({ x0, x1 }) => [-1, 1].map((d) => [(x0 + x1) / 2 + d * (x1 - x0) / 4, 2.4 + PAVEMENT, 2]));   // where the shops' light comes from, for lamplight.js

export function redloftsGeometry({ seed = 1 } = {}) {
  const N = RED, t = tools(seed, N.half), { kit, box, slab, ball, put, front, across, lit, bricks, windowAt, cool } = t, { half: H, low: LOW, roof: ROOF, top: TOP, over: OVER } = N;
  walls(t, N, C.red, C.redLight, C.redDark);

  // ---- upstairs: two bays of four windows each, in pale metal on the first two floors, and with round tops on the last ----
  const OFF = [-2.1, -.68, .68, 2.1], W = [.5, .58, .58, .5];
  N.floors.forEach((y, i) => {
    const h = [2.25, 2.25, 2.05, 1.9][i], Y = y + .45;
    for (const d of [-1, 1]) {
      const bay = put(front, d * 3.2, 0, 0);
      if (i < 2) { box(bay, C.pale, -2.78, 2.78, y + .12, Y + h + .24, 0, .05, .02); for (const x of [-2.78, -1.39, 0, 1.39, 2.78]) { box(bay, C.pale, x - .09, x + .09, y + .2, Y + h + .2, .05, .22, .018); ball(bay, C.paleLight, x, Y + h + .1, .22, .08, -.01); } }
      else box(bay, C.pale, -2.75, 2.75, Y - .18, Y - .03, 0, .22, .022);
      OFF.forEach((x, k) => {
        const m = put(bay, x, Y, i < 2 ? .05 : 0); windowAt(m, W[k], h, C.black, [1, [.5]]);
        if (i === 3) { archOver(t, m, W[k], h, W[k], C.red, C.paleLight, true, .17); for (const e of [-1, 1]) box(m, C.pale, e * (W[k] + .09) - .08, e * (W[k] + .09) + .08, -.03, h - W[k], 0, .2, .016); }
        if (i === 2) { box(m, C.pale, -W[k] - .14, W[k] + .14, h + .06, h + .3, 0, .18, .02); }
        if ((i === 0 && d > 0 && k === 0) || (i === 2 && d < 0 && k === 3)) cool(put(m, 0, 0, .05));
      });
      // a carved band over the first bay
      if (i === 0) for (let k = 0; k < 9; k++) ball(bay, C.paleDark, -2.4 + k * .6, Y + h + .42, .06, .1, .01);
    }
    // the brick piers between, each with a block of stone at its top, and a ledge all the way along
    const top = y + N.rise;
    for (const [p, q] of [[-H, -6.02], [-.38, .38], [6.02, H]]) { box(front, C.red, p, q, y, top - .25, 0, .16, .022); box(front, C.pale, p, q, top - .62, top - .25, 0, .24, .02); box(front, C.paleLight, p, q, y + .02, y + .26, 0, .23, .018); if (i < 3) ball(front, C.paleDark, (p + q) / 2, top - .44, .24, .1, .01); }
    if (i < 3) { box(front, C.pale, -H, H, top - .25, top - .06, 0, .2, .02); box(front, C.paleLight, -H, H, top - .06, top + .04, 0, .32, .022); }
  });
  box(front, C.pale, -H, H, LOW + .02, N.floors[0] + .08, 0, .3, .024);
  for (const [x, y] of [[0, 5.5], [.02, 8.9], [0, 12.4], [-.02, 15.8], [6.26, 5.9], [-6.26, 9.4], [6.26, 12.9], [-6.26, 15.7]]) for (const k of [0, 1, 2]) box(front, k % 2 ? C.redLight : C.redDark, x - .15 + k * .04, x + .1 + k * .04, y + k * .2, y + k * .2 + .15, .16, .19, 0);

  // ---- the black cornice, with a block over each pier ----
  box(front, C.black, -H, H, TOP - 1.25, TOP - .3, 0, .16, .03); box(front, C.blackLight, -H, H, TOP - 1.3, TOP - 1.18, 0, .26, .018); box(front, C.black, -H, H, TOP - .36, TOP - .2, 0, .78, .03); box(front, C.blackLight, -H, H, TOP - .2, TOP, 0, OVER, .045);
  for (let i = 0; i < 24; i++) { const x = -H + .2 + i * (H * 2 - .4) / 23; slab(across(x, .16), C.blackLight, [[0, TOP - 1.1], [.22, TOP - 1.1], [.32, TOP - .84], [.68, TOP - .5], [.68, TOP - .34], [0, TOP - .34]], 0, .16, -.018); }
  for (const x of [-H + .3, 0, H - .3]) { box(front, C.black, x - .3, x + .3, TOP - 1.5, TOP + .22, -.25, .9, -.03); box(front, C.blackLight, x - .3, x + .3, TOP + .22, TOP + .34, -.3, OVER, -.03); }

  hut(t, 0, ROOF, C.redLight, C.blackLight); chimney(t, -4, -2, ROOF, C.redDark, C.paleDark);
  for (const e of ESCAPES) escapeShape(kit, front, e);

  // ---- the ground floor ----
  const Y = N.ceil, M = 2.62, [A, B] = N.shops;
  box(front, C.black, -H, -.85, Y, LOW, 0, .14, .022); box(front, C.blackLight, -H, -.85, LOW - .12, LOW + .04, 0, .3, .022); for (const [p, q] of [[-H, A.bay[0]], [A.bay[1], -.85]]) { box(front, C.black, p, q, DEEP, Y, 0, .16, .022); box(front, C.blackLight, p, q, DEEP, .45, 0, .22, .018); }
  shopfront(t, A, Y, M, C.black, C.blackLight, C.blackLight, [-4.45]);
  box(front, C.white, -.85, 4.15, Y, LOW, 0, .18, .024); box(front, C.whiteDark, -.85, 4.15, LOW - .1, LOW + .05, 0, .32, .022); for (const [p, q] of [[-.85, B.bay[0]], [B.bay[1], 4.15]]) { box(front, C.white, p, q, DEEP, Y, 0, .2, .024); box(front, C.whiteDark, p, q, DEEP, .4, 0, .25, .018); }
  shopfront(t, B, Y, M, C.white, C.white, C.whiteDark, [.75]);
  box(front, C.black, 4.15, H, DEEP, LOW, 0, .1, .02); hallDoor(t, put(front, N.hall, 0, .1), C.blackLight, C.black, 2.5);
  { const p = 4.28, w = 1.95, m = across(p + w / 2, w); slab(m, C.blue, [[.1, 2.72], [1, 2.72], [1, 2.84], [.1, 3.9]], 0, w, -.03); box(front, C.blueDark, p, p + w, 2.5, 2.76, .96, 1, -.016); for (let i = 1; i < 5; i++) slab(across(p + w * i / 5, .04), C.blueDark, [[.1, 3.89], [1.005, 2.84], [1.02, 2.86], [.1, 3.92]], 0, .04, 0); }

  const shop = (s, look) => inside(t, { ceil: Y, bay: s.bay, room: { x0: s.x0, x1: s.x1, back: REAR } }, look);
  shop(A, { white: 0xf4e0b0, low: 0xd89838, rail: 0x8c5430, floor: 0xa87450, gap: 0x7c5044, lamp: C.gold, columns: [-5, -2.5] }); shop(B, { white: 0xf4f0ec, low: 0xe4e0e4, rail: 0x8c88a4, floor: 0xb8b0b4, gap: 0x908898, lamp: C.black, columns: [.4, 2.9] });
  const out = kit.finish(); out.userData.rooms = rooms(N.shops); return out;
}

export function grayflatsGeometry({ seed = 1 } = {}) {
  const N = GRAY, t = tools(seed, N.half), { kit, add, box, slab, ball, put, front, across, windowAt, cool, rand } = t, { half: H, low: LOW, roof: ROOF, top: TOP, over: OVER } = N;
  walls(t, N, C.gray, C.grayLight, C.grayDark);

  // ---- upstairs: four windows on each floor, with shallow arches ----
  N.floors.forEach((y, i) => {
    for (const x of [-3.15, -1.15, 1.15, 3.15]) { const m = put(front, x, y + .42, 0), h = i ? 1.72 : 1.85; windowAt(m, .5, h, C.black, [1, [.5]]); archOver(t, m, .5, h, .16, C.gray, C.grayLight, false, .2); box(m, C.grayDark, -.68, .68, -.2, -.04, 0, .2, .022); if (i && rand() < .2) cool(put(m, 0, 0, .04)); }
    // the joints between the blocks of stone
    for (let k = 0; k < 4; k++) for (const x of [-2.15, 0, 2.15]) if (rand() < .6) { const u = x + rand() * .2 - .1; box(front, rand() < .5 ? C.grayLight : C.grayDark, u - .26, u + .26, y + .5 + k * .5, y + .78 + k * .5, 0, .025, 0); }
  });
  box(front, C.grayLight, -H, H, LOW, LOW + .16, 0, .2, .024);

  // ---- the cornice ----
  box(front, C.gray, -H, H, TOP - .95, TOP - .2, 0, .14, .026); box(front, C.grayLight, -H, H, TOP - 1, TOP - .88, 0, .22, .018); box(front, C.grayLight, -H, H, TOP - .2, TOP, 0, OVER, .04);
  for (let i = 0; i < 8; i++) { const x = -H + .35 + i * (H * 2 - .7) / 7; slab(across(x, .26), C.grayDark, [[0, TOP - .86], [.2, TOP - .86], [.28, TOP - .66], [.5, TOP - .36], [.5, TOP - .2], [0, TOP - .2]], 0, .26, -.02); }
  hut(t, -1.8, ROOF, C.grayLight, C.grayDark); chimney(t, 2.2, -2, ROOF, C.grayDark, C.gray);

  // ---- the curved balconies, and the ladders between them ----
  const line = edge(24), iron = (m, hex, ...b) => box(m, hex, ...b, -.014), at = (x, y, z, turn = 0) => put(front, x, y, z, turn);
  const along = (hex, y0, y1, r) => { for (let k = 1; k < line.length; k++) { const [a, p] = line[k - 1], [b, q] = line[k], n = Math.hypot(b - a, q - p) / 2; iron(at((a + b) / 2, 0, (p + q) / 2, Math.atan2(p - q, b - a)), hex, -n - .012, n + .012, y0, y1, -r, r); } };
  const out = (x) => { for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const [a, p] = line[i - 1], [b, q] = line[i]; return p + (q - p) * (x - a) / (b - a || 1); } return 0; };
  const ladder = (x, z, y0, y1, far) => { const m = at(x, 0, z); for (const d of [-.25, .25]) { iron(m, C.iron, d - .03, d + .03, y0, y1 + .85, -.03, .03); iron(m, C.iron, d - .03, d + .03, y1 + .8, y1 + .86, -far, .03); iron(m, C.iron, d - .03, d + .03, y1, y1 + .84, -far - .03, -far + .03); } for (let y = y0 + .25; y < y1; y += .33) iron(m, C.iron, -.25, .25, y - .025, y + .025, -.025, .025); };
  N.floors.forEach((y, i) => {
    const hole = i ? sideOf(i - 1) : 99;
    for (let x = -LONG + .1; x < LONG - .05; x += .15) { const far = Math.abs(x - hole) < HOLE ? LADDER : out(x) - .03; if (far > .1) iron(front, C.ironDark, x - .045, x + .045, y - .06, y, 0, far); }   // the floor, of bars
    for (const z of [.35, LADDER - .05]) iron(front, C.ironDark, -LONG + .15, LONG - .15, y - .12, y - .06, z, z + .07);
    along(C.iron, y - .12, y + .02, .035); along(C.iron, y + .88, y + .95, .035); along(C.iron, y + .12, y + .16, .02);
    const fine = edge(40); for (let k = 1; k < 40; k++) { const [x, z] = fine[k]; iron(at(x, 0, z), C.iron, -.018, .018, y, y + .9, -.018, .018); }
    for (const x of [-1.75, 0, 1.75]) { const d = Math.min(out(x), DEPTH) - .1; slab(put(front, x + .035, y - .1, 0, -Math.PI / 2), C.iron, [[0, -.42], [.1, -.42], [d, -.06], [d, 0], [0, 0]], 0, .07, -.016); }
    const last = i === N.floors.length - 1; ladder(sideOf(i), LADDER, y, last ? TOP : y + N.rise, last ? LADDER - OVER + .1 : .35);
  });

  // ---- the ground floor, in black: an iron gate to the flats, and the shop under its round awning ----
  const Y = N.ceil, [A] = N.shops;
  box(front, C.black, -H, H, Y, LOW, 0, .14, .022); box(front, C.blackLight, -H, H, LOW - .12, LOW + .02, 0, .26, .02);
  for (const [p, q] of [[-H, -3.75], [-2.35, A.bay[0]], [A.bay[1], H]]) { box(front, C.black, p, q, DEEP, Y, 0, .18, .022); box(front, C.blackLight, p, q, DEEP, .5, 0, .24, .018); }
  { const m = put(front, N.hall, 0, 0); hallDoor(t, m, C.blackLight, C.black, Y, false); box(m, C.blackLight, -.7, .7, 2.42, 2.52, 0, .2, .016); for (const x of [-.42, -.21, 0, .21, .42]) box(m, C.metalDark, x - .018, x + .018, 2.52, Y - .1, .1, .14, -.01); for (const d of [-.3, .3]) add(new THREE.TorusGeometry(.17, .025, 5, 14).translate(d, 2.95, .15), C.metalDark, m, -.01); }
  shopfront(t, A, Y, 2.6, C.black, C.blackLight, C.blackLight, [2.35]);
  {   // the awning: a quarter of a ball, squashed, with a straight hem and ribs
    const mid = A.door.x, w = 1.65, y = 2.72, up = 1.08, far = 1, round = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * i / 16; return [Math.cos(a) * w, Math.sin(a) * far]; });
    add(new THREE.SphereGeometry(1, 20, 7, 0, Math.PI, 0, Math.PI / 2).scale(-w, up, far).translate(mid, y, .14), C.gold, front, 0);
    add(new THREE.SphereGeometry(1, 20, 7, 0, Math.PI, 0, Math.PI / 2).scale(w, up, far).translate(mid, y, .14), C.gold, front, -.03);
    for (let i = 1; i < round.length; i++) { const [a, p] = round[i - 1], [b, q] = round[i], n = Math.hypot(b - a, q - p) / 2; box(put(front, mid + (a + b) / 2, 0, .14 + (p + q) / 2, Math.atan2(p - q, b - a)), i % 2 ? C.gold : C.goldDark, -n - .01, n + .01, y - .24, y + .01, -.02, .02, -.014); }
  }
  inside(t, { ceil: Y, bay: A.bay, room: { x0: A.x0, x1: A.x1, back: REAR } }, { white: 0xf2e4d0, low: 0x6c8c78, rail: 0x3c5c54, floor: 0xb08058, gap: 0x805848, lamp: C.black, columns: [-.6, 2.6] });
  const done = kit.finish(); done.userData.rooms = rooms(N.shops); return done;
}

export function greencrownGeometry({ seed = 1 } = {}) {
  const N = CROWN, t = tools(seed, N.half), { kit, box, slab, ball, put, front, sides, across, lit, bricks, windowAt, cool } = t, { half: H, low: LOW, roof: ROOF, top: TOP, over: OVER } = N, side = sides[1];
  const MID = 7.75; walls(t, N, C.brown, C.brownLight, C.brownDark, 1);
  const both = (f) => { f(front, -H, H); kit.proud = true; f(side, -FRONT, -BACK); kit.proud = false; };   // along the front, and along the side on the corner

  // ---- the brick floor, with one wide window ----
  both((m, p, q) => { box(m, C.redDark, p, q, LOW, MID, 0, .04, 0); box(m, C.brownLight, p, q, MID, MID + .16, 0, .24, .024); box(m, C.brown, p, q, LOW, LOW + .14, 0, .18, .02); });
  { const m = put(front, 0, LOW + .75, .04); windowAt(m, 2.9, 2.1, C.black, [5, [.68]]); box(m, C.brownDark, -3.1, 3.1, -.2, -.05, 0, .22, .022); }
  for (const [x, y] of [[-3.4, 5], [3.4, 5.6], [-3.4, 6.5], [3.4, 6.9]]) bricks(put(front, 0, 0, .04), x * .99, y, C.red, C.redLight);

  // ---- three floors of brown stone: peaked caps, then curved, then flat ----
  const capped = (m, i, w, h) => {
    windowAt(m, w, h, C.black, [1, [.5]]); box(m, C.brownLight, -w - .26, w + .26, -.2, -.04, 0, .24, .022); for (const d of [-1, 1]) { box(m, C.brownDark, d * (w + .1) - .035, d * (w + .1) + .035, -.03, h + .06, 0, .15, .014); box(m, C.brown, d * (w + .22) - .09, d * (w + .22) + .09, h - .3, h + .16, 0, .26, .018); }
    box(m, C.brownLight, -w - .22, w + .22, h + .08, h + .26, 0, .17, .02); box(m, C.brownLight, -w - .36, w + .36, h + .26, h + .36, 0, .34, .022); if (i === 2) return;
    const W = w + .34, y = h + .36; slab(m, C.brownLight, i ? arc(W, y, .36) : [[W, y], [0, y + .44], [-W, y]], 0, .3, .026); slab(m, C.brownDark, i ? arc(W - .2, y + .03, .22) : [[W - .24, y + .05], [0, y + .32], [-W + .24, y + .05]], .3, .32, 0);
  };
  N.floors.forEach((y, i) => {
    for (const x of [-2.2, 0, 2.2]) { const m = put(front, x, y + .5, 0); capped(m, i, .5, 1.95); if (i === 1 && x > 0) cool(put(m, 0, 0, .04)); }
    kit.proud = true; for (const x of [-4.1, -1.4, 1.4, 4.1]) capped(put(side, x, y + .5, 0), i, .5, 1.95); kit.proud = false;
    both((m, p, q) => { if (i) box(m, C.brownLight, p, q, y - .08, y + .1, 0, .16, .02); });
  });
  kit.proud = true; for (const x of [-4.1, -1.4, 1.4, 4.1]) { const m = put(side, x, LOW + .75, .04); windowAt(m, .5, 1.9, C.black, [1, [.5]]); box(m, C.brownDark, -.7, .7, -.2, -.05, 0, .2, .022); box(m, C.brownLight, -.7, .7, 1.96, 2.2, 0, .14, .02); } kit.proud = false;
  // blocks of stone up the corners
  for (let y = MID + .3, k = 0; y < TOP - 2.1; y += .44, k++) { const w = k % 2 ? .62 : .42; for (const d of [-1, 1]) box(front, k % 2 ? C.brownLight : C.brown, d > 0 ? H - w : -H, d > 0 ? H : -H + w, y, y + .36, 0, .1, .014); kit.proud = true; for (const d of [-1, 1]) box(side, k % 2 ? C.brown : C.brownLight, d > 0 ? 6 - w : -6, d > 0 ? 6 : -6 + w, y, y + .36, 0, .1, .014); kit.proud = false; }

  // ---- the green cornice, round the corner too ----
  both((m, p, q) => {
    const more = m === side ? OVER : 0;   // (the two meet out over the corner)
    box(m, C.greenDark, p, q, TOP - 1.35, TOP - .3, 0, .16, .03); box(m, C.greenLight, p, q, TOP - 1.45, TOP - 1.28, 0, .3, .02); box(m, C.green, p - more * .8, q, TOP - .4, TOP - .22, 0, .76, .03); box(m, C.greenLight, p - more, q, TOP - .22, TOP, 0, OVER, .045);
    const n = Math.round((q - p) / 1.08), d = (q - p - .5) / n;
    for (let i = 0; i <= n; i++) { const x = p + .25 + i * d; slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + .12, 0, 0)), C.green, [[0, TOP - 1.26], [.26, TOP - 1.26], [.36, TOP - .94], [.66, TOP - .56], [.66, TOP - .4], [0, TOP - .4]], 0, .24, -.02);
      if (i < n) { const u = x + d / 2; for (const k of [-.24, -.12, 0, .12, .24]) ball(m, C.greenLight, u + k, TOP - .72 - .2 * (1 - (k / .24) ** 2), .18, .075, .01); } }   // a garland between each two brackets
  });
  box(null, C.brownDark, H - .3, H, ROOF - .1, TOP - .02, BACK, FRONT, 0);
  hut(t, -1.3, ROOF, C.brownLight, C.greenDark); chimney(t, 1.8, -2, ROOF, C.brownDark, C.greenDark);

  // ---- the ground floor: brick round a black shop front with a plain black sign ----
  const Y = N.ceil, [A] = N.shops;
  both((m, p, q) => { if (m === side) { box(m, C.redDark, p, q, DEEP, LOW, 0, .04, 0); box(m, C.brownDark, p, q, DEEP, .55, 0, .14, .02); } });
  kit.proud = true; for (const [x, y] of [[-4.6, 1.2], [-1.8, 2.6], [.9, 1.5], [3.4, 2.9], [4.7, 1], [-3.3, 3.2], [-2.7, 5.4], [0, 6.3], [2.8, 5.1]]) bricks(put(side, 0, 0, .04), x, y, C.red, C.redLight); kit.proud = false;
  box(front, C.redDark, -H, -3.55, DEEP, LOW, 0, .16, .022); box(front, C.redDark, A.bay[1] + .1, H, DEEP, LOW, 0, .16, .022); for (const [p, q] of [[-H, -3.55], [A.bay[1] + .1, H]]) box(front, C.brownDark, p, q, DEEP, .55, 0, .22, .018);
  box(front, C.black, -3.55, A.bay[1] + .1, Y, LOW, 0, .16, .022); box(front, C.black, -2.1, A.bay[1] + .1, Y - .1, LOW - .1, .16, .42, .03); box(front, C.blackLight, -2, A.bay[1], Y, LOW - .2, .42, .45, .012);
  box(front, C.black, -3.55, A.bay[0], DEEP, Y, 0, .06, .015); hallDoor(t, put(front, N.hall, 0, .04), C.blackLight, C.black, 2.6); box(front, C.black, A.bay[1], A.bay[1] + .1, DEEP, Y, 0, .16, 0);
  shopfront(t, A, Y, 2.6, C.black, C.blackLight, C.blackLight, [1.5]);
  inside(t, { ceil: Y, bay: A.bay, room: { x0: A.x0, x1: A.x1, back: REAR } }, { white: 0xf4ecd8, low: 0x4c9880, rail: 0x2e6c60, floor: 0xc08c60, gap: 0x8c6048, lamp: C.greenLight, columns: [-.6, 2.2] });
  const out = kit.finish(); out.userData.rooms = rooms(N.shops); return out;
}

export function plainbrickGeometry({ seed = 1 } = {}) {
  const N = PLAIN, t = tools(seed, N.half), { kit, box, put, front, sides, bricks, windowAt, cool } = t, { half: H, low: LOW, roof: ROOF, top: TOP } = N, side = sides[1];
  const brick = 0x8c3c38, light = 0xa85046, dark = 0x682c36, sash = 0x6c6474, blue = 0x3c5274, blueLight = 0x5c7898, blueDark = 0x2a3a58, trim = 0xd8b048;
  walls(t, N, brick, light, dark);

  // ---- upstairs: plain windows, a few with a cooler under them ----
  N.floors.forEach((y, i) => {
    const plain = (m) => { windowAt(m, .54, 1.9, sash, [1, [.5]]); box(m, dark, -.72, .72, -.18, -.04, 0, .16, .02); box(m, light, -.66, .66, 1.97, 2.17, 0, .05, .014); };
    [-4.7, -2.35, 0, 2.35, 4.7].forEach((x, k) => { const m = put(front, x, y + .55, 0); plain(m); if (i ? k === 3 : k === 1) cool(put(m, 0, 0, .04)); });
    for (const x of [-3.5, -1.15, 1.2, 3.55]) bricks(front, x, y + .5 + (x * 7 % 1 + 1) * .5, light, dark);
  });
  for (const x of [-5, -2.6, -.4, 1.9, 4.2]) bricks(front, x, 10.15 + (x * 3 % 1) * .2, light, dark);
  // a flat top: a course of stone along the edge, and nothing more
  box(front, brick, -H, H, ROOF - .1, TOP - .14, -.3, 0, -.02); box(front, C.grayDark, -H, H, TOP - .14, TOP, -.36, .1, -.03); kit.proud = true; box(side, dark, -6, 6, ROOF - .05, TOP - .14, -.25, 0, -.02); box(side, C.grayDark, -6, 6, TOP - .14, TOP, -.3, .08, -.02); kit.proud = false;
  hut(t, -2.8, ROOF, light, C.grayDark); chimney(t, 3, -2, ROOF, dark, C.grayDark);

  // ---- the ground floor: the blue shop ----
  const Y = N.ceil, [A, B] = N.shops, P = -1.08, Q = .78;
  box(front, blue, -H, P, Y, LOW, 0, .16, .022); box(front, blueLight, -H, P, LOW - .1, LOW + .05, 0, .32, .024); box(front, blueDark, -H + .2, P - .2, Y + .08, LOW - .17, .16, .19, .012); for (const [p, q] of [[-H, A.bay[0]], [A.bay[1], P]]) { box(front, blue, p, q, DEEP, Y, 0, .18, .022); box(front, blueDark, p, q, DEEP, .45, 0, .24, .018); }
  shopfront(t, A, Y, 2.6, blue, blueLight, blueDark);
  for (const [p, q] of [[-5.4, A.door.x - .77], [A.door.x + .77, -1.4]]) for (const [u, v, y0, y1] of [[p, p + .06, .63, 2.6], [q - .06, q, .63, 2.6], [p, q, .63, .7], [p, q, 2.53, 2.6]]) box(front, trim, u, v, y0, y1, -.08, -.02, .006);   // yellow round its panes
  // the red door to the flats, in its own tall frame
  { const red = 0x9c2c38, redLight = 0xb84048, m = put(front, N.hall, 0, 0); box(m, red, -.93, .93, DEEP, LOW, 0, .14, .022); box(m, redLight, -.93, .93, LOW - .14, LOW + .05, 0, .36, .024); for (const d of [-1, 1]) box(m, redLight, d * .8 - .1, d * .8 + .1, DEEP, LOW - .3, .14, .24, .018); hallDoor(t, put(m, 0, 0, .12), redLight, red, 3.3, false); t.lit(4.5, () => box(m, C.lamp, -.46, .46, 2.6, 3.15, .16, .22, .016)); }
  // the black and silver shop
  box(front, C.black, Q, H, Y, LOW, 0, .16, .022); box(front, C.blackLight, Q, H, LOW - .1, LOW + .03, 0, .28, .02); box(front, 0x5c4048, 2.3, 4.5, Y - .04, LOW - .04, .16, .32, .024); for (const [p, q] of [[Q, B.bay[0]], [B.bay[1], H]]) box(front, C.metal, p, q, DEEP, Y, 0, .18, .022);
  shopfront(t, B, Y, 2.6, C.metal, C.metal, C.metalDark, [3.45, 4.5]);

  const shop = (s, look) => inside(t, { ceil: Y, bay: s.bay, room: { x0: s.x0, x1: s.x1, back: REAR } }, look);
  shop(A, { white: 0xf0e4c8, low: 0x54789c, rail: 0x34486c, floor: 0xb88454, gap: 0x805848, lamp: trim, columns: [-4.5, -2.3] }); shop(B, { white: 0xf0e8e0, low: 0x54424c, rail: 0x2b2442, floor: 0xa8785c, gap: 0x74505c, lamp: 0xd8283a, columns: [2, 4.5] });
  const out = kit.finish(); out.userData.rooms = rooms(N.shops); return out;
}
