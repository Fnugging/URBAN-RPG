// ---------- Corner flats ----------
// A six-storey New York apartment building on a corner: red brick with thin pale stripes, a tower on the corner that stands out from the rest, with pairs of windows
// under carved stone, a green cornice on brackets, a black fire escape down the side street, and a butcher's under a maroon awning that goes round the corner. It isn't as deep as its neighbours.
//
// It stands on y = 0 with its front facing +z. Its -x side is flat, to join a row; the side street is along its +x side.
// The butcher's can be walked into: a long case of meat with room to stand behind it, and hams and sausages hung along the back. The fire escape can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, lettering, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const HALF = 4.95, FRONT = 8.2, BACK = -3.4, DEEP = -1;
const FLOORS = [3.95, 6.85, 9.75, 12.65, 15.55], RISE = 2.9, LOW = 3.85, TOP = 19.2, OVER = .7;
const IN = .4, TX = 1.05, TZ = 4.3;                 // the tower: how far it stands out from the walls, and where it starts along the front and along the side
const FROM = -2.95, END = 4.75, BACKWALL = .9, G = .04, CEIL = 3.4, HEAD = 2.75, ROOM = .2;   // the shop: its walls, floor, ceiling and the top of its windows
const PANE = [4.5, 7.7], DOOR = { x: -.1, w: 1.3, h: 2.2 }, OUT = .95, DROP = 2.62;           // its window on the side street, its door, and how far its awning stands out and hangs down
const ESCAPE = { middle: -1.3, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2c2450, 0x4b4278], bowed: true };

// what's in the shop, as in shopflats.js: [piece, x0, x1, z0, z1, height, how high it's drawn, and how high up it starts]
const STOCK = { case: [25, -1.7, 4.6, 3, 3.75, 1.3, 1.7], bench: [27, -.6, 4.55, 1.06, 1.66, .92, 1.35], rail: [29, -.6, 4.55, .95, 1.4, 2.75, 2.75, 1.7] };

const C = {
  meat: 0xd8343a, pink: 0xf08a80, fat: 0xffe9d0, sausage: 0xa8452e, tray: 0xf2f4ff, wood: 0xb0683c, woodDark: 0x74402f, sprig: 0x18a85a,
  brick: 0xb8403a, light: 0xd25c4c, dark: 0x8c2e36, stripe: 0xd99c86, stone: 0xdc9f84, stoneDark: 0xa86a60, sash: 0x3a2a48, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3,
  green: 0x6cc060, greenLight: 0xa4e07c, greenDark: 0x35804a, roof: 0x43365f, frame: 0xa4a9c4, frameDark: 0x6d7196, maroon: 0xa82044, maroonDark: 0x641030, cream: 0xffe9bd, gold: 0xffd021, wall: 0xe6cf9c, low: 0x9c3a48, floor: [0xe8dcc4, 0x7c8ca8], door: 0x4a2438,
};

// The outline of the building above the shop, [[x, z], ...], o further out all round
const plan = (o) => { const e = o * .41; return [[-HALF, BACK], [-HALF, FRONT - IN + o], [TX - IN - e, FRONT - IN + o], [TX - e, FRONT + o], [HALF + o, FRONT + o], [HALF + o, TZ - e], [HALF - IN + o, TZ - IN - e], [HALF - IN + o, BACK]]; };

// What can be stood on and what's in the way (see solid.js)
export const cornerflatsSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-HALF, HALF - IN, BACK, F - IN, TOP, CEIL); wall(TX - .2, HALF, TZ - .2, F, TOP, CEIL); wall(-HALF, HALF, BACK, F, LOW, CEIL); add(-HALF, HALF, BACK, F, G);
  wall(-HALF, HALF, BACK, BACKWALL); wall(-HALF, FROM, BACK, F); wall(END, HALF, BACK, F);
  wall(FROM, DOOR.x - DOOR.w / 2, F - ROOM, F); wall(DOOR.x + DOOR.w / 2, END, F - ROOM, F); wall(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, F - ROOM, F, LOW, G + DOOR.h);
  for (const [piece, x0, x1, z0, z1, h, drawn, low] of Object.values(STOCK)) { wall(x0, x1, z0, z1, h, low); const p = list[list.length - 1]; p[9] = piece; p[10] = lift(drawn); }
  add(-4.65, -3.35, F, F + .4, .12);   // the step of the flats' front door
  add(FROM, HALF + OUT, F, F + OUT, 3.6, DROP); add(HALF, HALF + OUT, 4, F, 3.6, DROP);   // the awning
  add(-HALF, TX, F - IN, F - IN + OVER, TOP, TOP - .8); add(TX - IN, HALF + OVER, F, F + OVER, TOP, TOP - .8); add(HALF, HALF + OVER, TZ - IN, F, TOP, TOP - .8); add(HALF - IN, HALF - IN + OVER, BACK, TZ, TOP, TOP - .8);
  add(-3.6, -1.2, -2.6, -.1, TOP + 2.3, TOP); add(-3.4, -2.2, 3.2, 4.4, TOP + 1.6, TOP);
  const X = HALF - IN, [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(X + z0, X + z1, -x1, -x0, top, bottom), ESCAPE);   // (on the side, x is -z)
  list.ladders = [{ x: X + out, z: -along, turn: Math.PI / 2, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = [[FROM, END, BACKWALL, F - ROOM, lift(G), lift(CEIL)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - ROOM / 2, turn: 0, way: -1, y: lift(G), w: DOOR.w, h: DOOR.h, color: C.maroon, dark: C.maroonDark, window: true }];
  return list;
})();

export function cornerflatsGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const F = FRONT, kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, storey, ball } = kit;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  // the four walls that are seen, as frames, and where each starts and stops. (Along the side, x is -z)
  const front = at(0, 0, F - IN), towerFront = at(0, 0, F), towerSide = at(HALF, 0, 0, Math.PI / 2), side = at(HALF - IN, 0, 0, Math.PI / 2);
  const WALLS = [[front, -HALF, TX - IN], [towerFront, TX, HALF], [towerSide, -F, -TZ], [side, IN - TZ, -BACK]];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls, and the pale stripes round them ----
  storey(C.brick, plan(0), LOW, TOP - .5, -.05);
  for (let y = LOW + .45, i = 0; y < TOP - 1.3; y += .58, i++) storey(C.stripe, plan(.03), y, y + .07);
  for (const [y, h, o] of [[FLOORS[2] - .1, .2, .13], [FLOORS[4] - .06, .14, .1]]) storey(C.stone, plan(o), y, y + h, -.025);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.26, 1, .42], [-.14, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .15, 0, .045, .014); };
  for (const [m, x, y] of [[front, -2.4, 4.9], [front, -.98, 8.9], [front, -2.45, 11.7], [front, -.98, 14.6], [towerFront, 1.45, 8.4], [towerFront, 4.55, 13.4], [towerFront, 4.55, 5.2], [towerSide, -4.7, 7.6], [towerSide, -7.8, 11.2], [side, 1.24, 5.4], [side, 3.1, 11.4], [side, 3.1, 7.9], [side, 1.24, 14.4]]) bricks(m, x, y);
  for (let i = 0; i < 9; i++) bricks(at(-HALF, 0, 0, -Math.PI / 2), -4 + rand() * 9, 4.4 + i * 1.5);

  // ---- windows ----
  const cooler = (m, x) => { box(m, C.metal, x - .32, x + .32, .02, .48, .1, .52, -.03); for (const k of [.12, .24, .36]) box(m, C.metalDark, x - .25, x + .25, k, k + .05, .52, .535, 0); };
  // one sash window, x0 to x1 wide; own: which light it goes on with
  function sash(m, x0, x1, h, own) {
    const f = .09, w = x1 - x0;
    lit(1 + own, () => box(m, C.glass, x0, x1, 0, h, 0, .08, 0));
    lit(2 + own, () => slab(m, C.shine, [[x0 + w * .16, h * .12], [x0 + w * .34, h * .12], [x0 + w * .6, h * .4], [x0 + w * .42, h * .4]], 0, .088, 0));
    for (const [a, b] of [[x0, x0 + f], [x1 - f, x1]]) box(m, C.sash, a, b, 0, h, .08, .15, .015);
    for (const [a, b, e] of [[0, f, .15], [h - f, h, .15], [h * .5 - .05, h * .5 + .05, .17]]) box(m, C.sash, x0, x1, a, b, .08, e, .015);
  }
  function single(m, h, cool) {   // under a fan of stone with a carved keystone
    const x = .47; box(m, C.sash, -x - .05, x + .05, -.05, h + .05, 0, .06, .035); sash(m, -x, x, h, .02 + .96 * rand());
    box(m, C.stone, -x - .14, x + .14, -.17, 0, 0, .2, .025);
    slab(m, C.stone, [[-x - .04, h + .03], [x + .04, h + .03], [x + .22, h + .4], [-x - .22, h + .4]], 0, .13, .025);
    for (const d of [-1, 1]) slab(m, C.stoneDark, [[d * .27 - .012, h + .05], [d * .27 + .012, h + .05], [d * .37 + .012, h + .39], [d * .37 - .012, h + .39]], .13, .14, 0);
    slab(m, C.stripe, [[-.1, h], [.1, h], [.15, h + .47], [-.15, h + .47]], 0, .2, .025);
    if (cool) cooler(m, 0);
  }
  // a pair of them in a stone surround. i: which floor it's on
  function pair(m, h, i, cool) {
    const x = .92, own = .02 + .96 * rand();
    box(m, C.sash, -x - .05, x + .05, -.05, h + .05, 0, .06, .035); sash(m, -x, -.05, h, own); sash(m, .05, x, h, own); box(m, C.sash, -.07, .07, 0, h, .08, .19, .02);
    for (const d of [-1, 1]) for (let k = 0, y = -.1; y < h + .05; k++, y += .33) { const w = k % 2 ? .16 : .3, a = d * (x + .05), b = d * (x + .05 + w); box(m, C.stone, Math.min(a, b), Math.max(a, b), y, y + .3, 0, .1, .016); }   // blocks down both sides, long and short by turns
    box(m, C.stone, -x - .3, x + .3, -.2, 0, 0, .22, .025); box(m, C.stone, -x - .2, x + .2, h + .04, h + .22, 0, .16, .022);
    if (i === 1 || i === 3) {   // a carved hood: a low arch, or a gable
      const w = x + .42, y = h + .24, hood = (e) => i === 1 ? Array.from({ length: 11 }, (_, k) => { const u = 1 - k / 5; return [u * (w - e), y + .04 + e * .4 + (.42 - e) * (1 - u * u)]; }) : [[w - e, y + .06 + e * .3], [0, y + .44 - e], [e - w, y + .06 + e * .3]];
      slab(m, C.stone, [[-w, y - .02], [w, y - .02], ...hood(0)], 0, .26, .03); slab(m, C.stoneDark, hood(.12), .26, .275, 0);
      for (const u of i === 1 ? [-.62, -.3, 0, .3, .62] : [-.3, 0, .3]) ball(m, C.stripe, u, y + .15 + (i === 1 ? .1 * (1 - u * u) : .03), .27, i === 1 && !u ? .1 : .065, -.012);
      for (const d of [-1, 1]) box(m, C.stripe, d * (x + .22) - .09, d * (x + .22) + .09, h - .12, h + .24, 0, .22, .02);
    }
    if (i === 1 || i === 3) {   // a panel of pierced brick under the sill
      box(m, C.stone, -x, x, -.88, -.32, 0, .09, .02); box(m, C.dark, -x + .09, x - .09, -.79, -.41, .09, .1, 0);
      for (let k = 0; k < 8; k++) for (const d of [-1, 1]) { const u = -x + .22 + k * (x * 2 - .44) / 7; slab(m, C.stripe, [[u - d * .14 - .02, -.78], [u - d * .14 + .025, -.78], [u + d * .14 + .025, -.42], [u + d * .14 - .02, -.42]], .1, .125, 0); }
    }
    if (cool) cooler(m, .5);
  }
  FLOORS.forEach((y, i) => {
    const w = y + .55, h = i === 4 ? 1.5 : 1.75;
    pair(put(towerFront, 3, w, 0), h, i, i === 2 && rand() < .9); pair(put(towerSide, -6.25, w, 0), h, i, i < 2);
    pair(put(front, -3.6, w, 0), h, i === 1 || i === 3 ? 0 : i, i === 0 || i === 3);
    for (const x of [-1.72, -.18]) single(put(front, x, w, 0), h, i > 0 && rand() < .25);
    for (const x of [-2.92, -1.3, .32, 2.15]) single(put(side, x, w, 0), h, x > 2 && rand() < .5);
    for (const x of [-2.7, 0, 2.7]) if (i || x < 2) { const m = at(x, w, BACK, Math.PI); box(m, C.sash, -.55, .55, -.05, h + .05, 0, .06, .035); sash(m, -.5, .5, h, .02 + .96 * rand()); box(m, C.stone, -.66, .66, -.17, 0, 0, .2, .025); }   // none on the first floor up at the street end: the little red house's front window is right beside it
  });

  // ---- the cornice, in green, on brackets ----
  storey(C.greenDark, plan(.08), TOP - .95, TOP - .3); storey(C.green, plan(.16), TOP - 1.06, TOP - .9, -.025); storey(C.green, plan(.5), TOP - .34, TOP - .18, -.04); storey(C.greenLight, plan(OVER), TOP - .18, TOP, -.045);
  for (const [m, a, b] of WALLS) {
    const n = Math.round((b - a - .2) / .6);
    for (let k = 0; k <= n; k++) { const x = a + .14 + (b - a - .28) * k / n; slab(put(m, x + .09, TOP - .34, .06, -Math.PI / 2), C.greenLight, [[0, -.56], [.12, -.52], [.2, -.3], [.4, -.18], [.42, 0], [0, 0]], 0, .18, -.02); }
  }
  // the roof
  storey(C.roof, plan(-.25), TOP - .1, TOP + .012);
  box(null, C.light, -3.6, -1.2, TOP, TOP + 2.15, -2.6, -.1, -.055); box(null, C.greenDark, -3.75, -1.05, TOP + 2.15, TOP + 2.3, -2.75, .05, -.05);   // the hut over the stairs
  { const m = at(-2.4, TOP, -.1); box(m, C.door, -.5, .5, 0, 1.85, 0, .06); ball(m, C.gold, .32, .9, .1, .07); }
  box(null, C.dark, -3.4, -2.2, TOP, TOP + 1.45, 3.2, 4.4, -.05); box(null, C.stoneDark, -3.5, -2.1, TOP + 1.45, TOP + 1.6, 3.1, 4.5, -.04);

  escapeShape(kit, side, ESCAPE);

  // ---- the ground floor ----
  const street = at(0, 0, F), corner = at(HALF, 0, 0, Math.PI / 2), R = -ROOM;   // (the deli's two fronts)
  box(null, C.dark, -HALF, HALF, DEEP, LOW - .1, BACK, BACKWALL - .03, 0); box(null, C.dark, -HALF, FROM - .03, DEEP, LOW - .1, BACKWALL - .03, F + R, 0);
  for (const [y0, y1, z0, z1] of [[DEEP, LOW - .1, BACKWALL - .03, PANE[0]], [DEEP, .5, ...PANE], [HEAD, LOW - .1, ...PANE], [DEEP, LOW - .1, PANE[1], F]]) box(null, C.dark, END + .03, HALF, y0, y1, z0, z1, 0);
  box(null, C.stoneDark, -HALF, HALF + .06, LOW - .14, LOW + .05, BACK, F + .06, -.03);   // the ledge the upper floors stand back from
  {   // the front door of the flats
    const m = put(street, -4, 0, 0);
    box(street, C.dark, -HALF, FROM, DEEP, LOW - .14, R, 0, 0); box(m, C.stone, -.86, .86, DEEP, 2.95, 0, .12, .03); box(m, C.sash, -.62, .62, .1, 2.72, .12, .13, 0);
    box(m, C.door, -.56, .56, .12, 2.2, .13, .17, .015); lit(4.5, () => { box(m, C.gold, -.36, .36, .95, 2, .17, .185, .02); box(m, C.gold, -.52, .52, 2.32, 2.64, .13, .16, .015); });
    box(m, C.sash, -.025, .025, .95, 2, .185, .2, 0); box(m, C.sash, -.36, .36, .3, .75, .17, .18, .012); ball(m, C.gold, .44, 1.05, .2, .05);
    slab(m, C.stone, [[-1, 2.95], [1, 2.95], [1, 3.08], [0, 3.42], [-1, 3.08]], 0, .3, .03); ball(m, C.stripe, 0, 3.12, .3, .1, -.015); box(m, C.stoneDark, -.65, .65, -.5, .12, 0, .4, .02);
  }
  // a front of the shop: a metal frame round glass, from u0 to u1, over a maroon panel
  const glazed = (m, u0, u1, n) => {
    box(m, C.maroonDark, u0, u1, DEEP, .55, R, .04, 0); box(m, C.maroon, u0 + .12, u1 - .12, .14, .44, .04, .065, .012); box(m, C.frame, u0, u1, .5, .6, R, .1, .02);
    box(m, C.frame, u0, u1, 2.12, 2.2, -.1, .05, .015); for (let i = 1; i < n; i++) { const x = u0 + (u1 - u0) * i / n; box(m, C.frame, x - .035, x + .035, .6, HEAD, -.1, .05, .015); }
  };
  const post = (m, x) => box(m, C.frame, x - .09, x + .09, DEEP, HEAD, R, .1, .022), d0 = DOOR.x - DOOR.w / 2, d1 = DOOR.x + DOOR.w / 2;
  glazed(street, FROM, d0, 2); glazed(street, d1, HALF - .1, 3); glazed(corner, -F + .1, -PANE[0], 2); for (const x of [FROM + .09, d0 - .09, d1 + .09]) post(street, x); post(corner, -PANE[0] + .05);
  box(null, C.frame, HALF - .2, HALF + .08, DEEP, HEAD, F - .2, F + .08, -.022);   // the post on the corner
  box(street, C.frame, d0, d1, G + DOOR.h, G + DOOR.h + .1, R, .06, .015); box(street, C.frameDark, FROM, HALF, HEAD, LOW - .14, R, .02, 0); box(street, C.stoneDark, d0, d1, DEEP, G, R, .1, 0);
  // down the side street: plain brick, and a barred window at the back
  {
    for (const x of [1.4]) { const m = put(corner, x, 1.5, 0); lit(1.4, () => box(m, C.glass, -.55, .55, 0, 1.1, 0, .05, .045)); for (const u of [-.42, -.14, .14, .42]) box(m, C.sash, u - .025, u + .025, 0, 1.1, .08, .13, 0); box(m, C.stone, -.75, .75, -.18, 0, 0, .22, .025); box(m, C.stone, -.75, .75, 1.12, 1.36, 0, .18, .025); }
  }

  // ---- the awning, rounded over, all round the corner ----
  {
    // its shape from the side, [how far out, how high]: up the wall, over the top and down the front
    const side_ = [[0, DROP], [0, 3.72], [.36, 3.69], [.68, 3.55], [.88, 3.32], [OUT, 3.1], [OUT, DROP]], N = 6;
    const spots = (o) => [[FROM, F + o], [1, F + o], ...Array.from({ length: N + 1 }, (_, i) => { const a = i / N * Math.PI / 2; return [HALF + o * Math.sin(a), F + o * Math.cos(a)]; }), [HALF + o, 4]];
    const mesh = (list) => { const p = []; for (const [a, b, c, d] of list) p.push(...a, ...b, ...c, ...a, ...c, ...d); return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); };
    // the strip between two heights of it, all the way along
    const strip = ([o0, y0], [o1, y1], more = 0) => { const a = spots(o0 + more), b = spots(o1 + more); return a.slice(1).map((_, i) => [[a[i][0], y0, a[i][1]], [b[i][0], y1, b[i][1]], [b[i + 1][0], y1, b[i + 1][1]], [a[i + 1][0], y0, a[i + 1][1]]]); };
    const quads = side_.flatMap((q, i) => i ? strip(side_[i], side_[(i + 1) % side_.length]) : []), first = side_.map(([o, y]) => [FROM, y, F + o]), last = side_.map(([o, y]) => [HALF + o, y, 4]);
    for (let i = 1; i < side_.length - 1; i++) { quads.push([first[0], first[i + 1], first[i], first[0]]); quads.push([last[0], last[i], last[i + 1], last[0]]); }
    add(mesh(quads), C.maroon, null, -.035);
    add(mesh([...strip([OUT, DROP + .1], [OUT, DROP + .04], .012), ...strip([OUT, 3.13], [OUT, 3.09], .012)]), C.cream, null, 0);
    const size = .33; lettering(kit, at(1, 0, F + OUT), 'CORNER BUTCHER', size, C.cream, DROP + .15, .004, null); lettering(kit, at(HALF + OUT, 0, 6.05, Math.PI / 2), 'BUTCHER', size, C.cream, DROP + .15, .004, null);
  }

  // ---- inside the shop: one big room ----
  {
    const tone = () => 3 + (kit.piece ? .6 + kit.piece * .01 : .5), Z = F - ROOM, b = (hex, x0, x1, y0, y1, z0, z1, ink = 0) => lit(tone(), () => box(null, hex, x0, x1, y0, y1, z0, z1, ink)), n = 10, k = 9, w = (END - FROM) / n, l = (Z - BACKWALL) / k;
    b(C.floor[0], FROM, END, -.2, G, BACKWALL, F - .02); for (let i = 0; i < n; i++) for (let j = i % 2; j < k; j += 2) b(C.floor[1], FROM + i * w, FROM + (i + 1) * w, G - .01, G + .006, BACKWALL + j * l, BACKWALL + (j + 1) * l);
    b(C.cream, FROM - .02, END + .02, CEIL, CEIL + .03, BACKWALL, F - .02);
    for (const [x0, x1, z0, z1, dx, dz] of [[FROM - .02, END + .02, BACKWALL - .02, BACKWALL, 0, 1], [END, END + .02, BACKWALL, PANE[0], -1, 0], [FROM - .02, FROM, BACKWALL, Z, 1, 0]]) {
      const e = (hex, y0, y1, o) => b(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(C.wall, G, CEIL, 0); e(C.low, G, 1, .012); e(C.maroonDark, 1, 1.06, .03); e(C.maroonDark, G, .16, .03);
    }
    b(C.wall, END, END + .02, HEAD, CEIL, ...PANE); b(C.low, END, END + .02, G, .52, ...PANE); b(C.wall, END, END + .02, G, CEIL, PANE[1], F); b(C.wall, FROM, END, HEAD, CEIL, Z - .012, Z);
    for (const [u0, u1] of [[FROM, d0 - .1], [d1 + .1, END]]) b(C.low, u0, u1, G, .52, Z - .012, Z);
    // the meat. Each lies on y, about s across
    const lump = (hex, x, y, z, rx, ry, rz, ink = -.014) => lit(tone(), () => add(new THREE.SphereGeometry(1, 9, 6).scale(rx, ry, rz).translate(x, y, z), hex, null, ink));
    const cup = (hex, x, y, z, r0, r1, h, ink = -.014) => lit(tone(), () => add(new THREE.CylinderGeometry(r1, r0, h, 10).translate(x, y + h / 2, z), hex, null, ink));
    const steak = (x, y, z, s) => { const plan_ = (k) => [[-.5, -.1], [-.3, .36], [.1, .4], [.5, .16], [.46, -.2], [.1, -.4], [-.3, -.36]].map(([u, v]) => [x + u * s * k, z + v * s * k]); lit(tone(), () => { storey(C.fat, plan_(1), y, y + .05, -.012); storey(C.meat, plan_(.8), y + .05, y + .06); storey(C.fat, plan_(.18), y + .06, y + .066); }); };
    const links = (x, y, z, n, dx, dy) => { for (let i = 0; i < n; i++) lump(C.sausage, x + dx * i, y + dy * i, z, dx ? .075 : .045, dx ? .045 : .075, .045, -.012); };
    const ham = (x, y, z) => { b(INK, x - .01, x + .01, y + .3, 2.72, z - .01, z + .01); cup(C.fat, x, y + .2, z, .045, .035, .16); lump(C.pink, x, y, z, .15, .24, .13); lump(C.fat, x, y - .16, z + .02, .1, .09, .1, 0); };
    const chicken = (x, y, z) => { lump(C.fat, x, y + .08, z, .15, .1, .12); for (const d of [-1, 1]) lump(C.fat, x + .1, y + .09, z + d * .08, .1, .04, .04, -.01); };
    const use = (k, f) => { kit.piece = STOCK[k][0]; f(...STOCK[k].slice(1)); kit.piece = 0; };
    use('case', (x0, x1, z0, z1, h) => {   // open at the front, on two levels, with a price by everything
      b(C.maroon, x0, x1, 0, .5, z0, z1, -.02); b(C.tray, x0, x1, .5, h, z0, z0 + .04); b(C.tray, x0, x1, .5, .55, z0, z1 + .02, -.014); b(C.tray, x0, x1, .88, .92, z0, z0 + .38, -.012); b(C.frame, x0 - .03, x1 + .03, h - .05, h, z0 - .03, z1 + .05, -.02);
      const bays = 6, w = (x1 - x0) / bays; for (let i = 0; i <= bays; i++) { const x = x0 + i * w; b(C.frame, x - .02, x + .02, .5, h - .05, z1 - .03, z1 + .01, -.01); if (i < bays) b(C.maroonDark, x + .1, x + w - .1, .1, .4, z1, z1 + .02, -.012); }
      for (let i = 0; i < bays; i++) {
        const x = x0 + (i + .5) * w, y = .55, z = z1 - .22;
        if (i % 3 === 0) for (const u of [-.3, 0, .3]) steak(x + u, y, z, .27); else if (i % 3 === 1) for (const v of [-.1, .06]) links(x - .32, y + .05, z + v, 5, .16, 0); else for (const u of [-.25, .2]) chicken(x + u, y, z);
        for (const u of [-.42, .42]) lump(C.sprig, x + u, y + .03, z, .05, .05, .07, 0);
        if (i % 2) for (const u of [-.28, 0, .28]) lump(C.pink, x + u, .98, z0 + .2, .13, .08, .12); else for (const u of [-.27, .02, .3]) steak(x + u, .92, z0 + .22, .25);
        b(C.cream, x - .1, x + .1, .56, .68, z1 - .02, z1 + .005, -.008); b(C.maroon, x - .06, x + .06, .6, .63, z1 + .005, z1 + .012);
      }
      cup(C.frameDark, .6, h, z0 + .34, .2, .16, .12); cup(C.frame, .6, h + .12, z0 + .34, .22, .24, .03); lit(tone(), () => add(new THREE.CylinderGeometry(.16, .16, .06, 14).rotateX(Math.PI / 2).translate(.6, h + .36, z0 + .22), C.cream, null, -.018)); b(C.meat, .59, .61, h + .34, h + .47, z0 + .25, z0 + .262);   // the scales
      b(C.frameDark, 3.7, 4.06, h, h + .2, z0 + .14, z0 + .5, -.02); b(C.sash, 3.7, 4.06, h + .2, h + .42, z0 + .3, z0 + .4, -.02); b(C.green, 3.75, 4.01, h + .25, h + .37, z0 + .29, z0 + .3);   // the till
    });
    use('bench', (x0, x1, z0, z1, h) => {
      b(C.frame, x0, x1, 0, h - .14, z0, z1, -.02); b(C.wood, x0 - .04, x1 + .04, h - .14, h, z0 - .04, z1 + .04, -.02); for (let i = 0; i < 5; i++) b(C.frameDark, x0 + .08 + i * 1.02, x0 + .98 + i * 1.02, .14, h - .24, z1, z1 + .015, -.01);
      steak(.35, h, 1.36, .4); b(C.frame, .75, 1.05, h, h + .2, 1.34, 1.36, -.012); b(C.woodDark, 1.05, 1.3, h + .11, h + .17, 1.33, 1.37, -.012);   // a cleaver, stuck in the wood
      links(2, h + .05, 1.36, 5, .16, 0); b(C.cream, 3.4, 4.1, h, h + .24, 1.24, 1.48, -.014);   // and a roll of paper
    });
    use('rail', (x0, x1, z0) => {
      b(C.frame, x0, x1, 2.72, 2.77, 1.17, 1.22, -.014); for (const x of [x0 + .1, x1 - .14]) b(C.frame, x, x + .05, 2.72, 2.77, BACKWALL, 1.2, -.01);
      for (const x of [-.2, 1.4, 3, 4.3]) ham(x, 2.15, 1.2); for (const x of [.3, .8, 1.95, 2.5, 3.5, 3.85]) { b(INK, x - .008, x + .008, 2.6, 2.74, 1.19, 1.2); links(x, 2.56, 1.2, 5, 0, -.15); }
    });
    // the cold room's door, and a chart of a pig on the wall
    { const x = -1.75, z = BACKWALL; b(C.frameDark, x - .62, x + .62, G, 2.3, z, z + .05, -.02); b(C.frame, x - .53, x + .53, .1, 2.2, z + .05, z + .1, -.014); b(C.frameDark, x + .3, x + .44, .95, 1.25, z + .1, z + .17, -.014); for (const y of [.4, 1.8]) b(C.frameDark, x - .55, x - .3, y, y + .1, z + .1, z + .13, -.01); }
    { const m = at(FROM, 1.95, 5.2, Math.PI / 2), oval = (rx, ry, u, v) => Array.from({ length: 16 }, (_, i) => [u + Math.cos(i / 8 * Math.PI) * rx, v + Math.sin(i / 8 * Math.PI) * ry]);
      lit(3.5, () => { box(m, INK, -.86, .86, -.5, .5, 0, .03, 0); box(m, C.cream, -.8, .8, -.44, .44, 0, .045, 0);
        for (const [x, w] of [[-.34, .07], [-.18, .07], [.16, .07], [.3, .07]]) box(m, C.pink, x, x + w, -.32, -.1, .045, .055, .012); slab(m, C.pink, oval(.46, .25, 0, 0), .045, .06, .014); slab(m, C.pink, oval(.19, .18, .47, .04), .06, .075, .014); slab(m, C.pink, [[.38, .18], [.5, .18], [.42, .33]], .06, .075, .012); slab(m, C.meat, oval(.05, .07, .63, 0), .075, .085, .01); box(m, INK, .5, .53, .07, .11, .075, .085, 0);
        for (const u of [-.2, .02, .22]) box(m, C.maroon, u - .008, u + .008, -.23, .23, .06, .068, 0); }); }
    for (const [x, z] of [[-1, 2.7], [2.8, 2.7], [-1, 6], [2.8, 6]]) {
      b(INK, x - .012, x + .012, 2.76, CEIL, z - .012, z + .012); lit(3.5, () => add(new THREE.CylinderGeometry(.08, .3, .2, 10).translate(x, 2.79, z), C.maroon, null, -.018)); lit(4.55, () => ball(null, C.gold, x, 2.69, z, .11, -.018));
    }
  }
  const out = kit.finish();
  out.userData.rooms = [[.9, 2.5 + PAVEMENT, 4.4]];   // where the deli's light comes from, for lamplight.js
  return out;
}
