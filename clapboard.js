// ---------- Clapboard house ----------
// A small, worn two-storey row house in blue wooden siding: three windows across, crooked blinds, an air conditioner dripping rust down the
// boards, a red door under a pale blue canvas awning at the top of a stone stoop, a painted basement and a red iron fence. The cheapest place on a street of brownstones.
//
// It stands on y = 0 with its front facing +z, as wide as a brownstone and with its fence in line with theirs, so it can take the place of one in a row.
// It's the main character's home. The front door opens on one big worn room with a kitchen at the back of it, and stairs along the left go up to another. The camera goes through its walls (see `home` in solid.js).
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { WIDTH } from './brownstone.js';
import { PIECES } from './walkup.js';

const HALF = WIDTH / 2, FRONT = 5, BACK = -5, DEEP = -1, FLOOR = 1.6, EAVES = 8.05, TOP = 8.95, SKIN = .07;   // SKIN: how thick the boards are
const DOOR_X = -2.05, COLUMNS = [DOOR_X, .3, 2.4], ROWS = [[2.35, 1.95], [5.5, 1.8]], WIDE = 1;   // each floor's windowsill, and how tall its windows are
const STEPS = 6, RISE = FLOOR / STEPS, RUN = .37, LAND = 1.1, INNER = 1.02, FOOT = LAND + (STEPS - 1) * RUN, END = 3.16;   // the stoop: INNER is half its width, FOOT how far it comes out, END where its posts and the fence are
// inside: how far the rooms reach to each side and to the back, their ceilings, the upper floor, and how thick the front wall is. DOOR: how wide and high the doorway is
const IN = 3.3, REAR = -4.8, CEIL = 4.7, UP = 5, CEIL2 = 7.9, T = .2, DOOR = { w: 1.2, h: 2.17 };
const HOLES = [[DOOR_X - DOOR.w / 2, DOOR_X + DOOR.w / 2, FLOOR, FLOOR + DOOR.h], ...ROWS.flatMap(([y, h], i) => COLUMNS.slice(i ? 0 : 1).map((x) => [x - WIDE / 2, x + WIDE / 2, y, y + h]))];   // the openings in the front wall: [x0, x1, y0, y1]
// the stairs, along the left wall and up towards the back: their right side, and the opening's, which is a little wider so that the two banisters clear each other; their foot and top, and how far the opening over them reaches
const STAIR = { x: -2.05, well: -1.83, z0: 3, z1: -3.2, n: 14, open: FRONT - T - 1.2 }, treadAt = (k) => { const go = (STAIR.z0 - STAIR.z1) / (STAIR.n - 1); return [-IN, STAIR.x, STAIR.z0 - k * go, STAIR.z0 - (k - 1) * go, FLOOR + k * (UP - FLOOR) / STAIR.n]; };
const LANDING = [[STAIR.well, IN, REAR, FRONT - T], [-IN, STAIR.well, REAR, STAIR.z1], [-IN, STAIR.well, STAIR.open, FRONT - T]];   // the upper floor, round the opening over the stairs, which stops short of the front wall, so that there's room to stand at the window: [x0, x1, z0, z1]
const HOME = { counter: [2.6, 3.24, -4.4, -1.6, 0, .95, 2.3], couch: [-.2, .8, 4.36, 4.6, 0, .68, .68], bed: [1.05, 3.1, -4.6, -3.3, UP - FLOOR, .52, .95], dresser: [2.52, 3.12, -3.16, -2.6, UP - FLOOR, .64, .64] };   // what's in the rooms, by the numbers in walkup.js (couch: here it's the radiator): [x0, x1, z0, z1, what it stands on, height, and how high it's drawn]
const LAMPS = [[.6, FLOOR + 2.24, 2.2], [.6, FLOOR + 2.24, -2.4], [.6, UP + 2.1, 2.2], [.6, UP + 2.1, -2.4]];   // where the bulbs hang
const RAIL = .92, slope = (z) => FLOOR - Math.max(0, z - LAND + .1) * RISE / RUN;
const FENCE = [DOOR_X + INNER, 3.84], GATE = [1.05, 2.15], CHEEK = 1.02;   // from these steps to the next house's; the gate in it, and the low wall on the steps' other side

const C = {
  board: 0x4a9ae0, boardLight: 0x68b0ec, boardDark: 0x3c86cc, boardFaded: 0x80b0d4, bare: 0x6c5468, white: 0xefe2cc, whiteDark: 0xc3b3b4, base: 0x7c2338, baseLight: 0x9c3448, red: 0xc42a30, redDark: 0x841c30, redLight: 0xe85048, redFaded: 0xac646c, redFadedDark: 0x84465a,
  step: 0xa8a0b4, riser: 0x5e5674, brick: 0xb8553c, brickDark: 0x86362f, glass: 0x35b8f0, shine: 0xd6f6ff, curtain: 0xd8c6d8, gold: 0xffd021, canvas: 0x68c6ff, canvasDark: 0x3684cc, canvasSide: 0x58b2f2, metal: 0xb9c3dc, metalDark: 0x6f7aa3, rust: 0x9a5a3c, roof: 0x43365f,
};

// What can be stood on and what's in the way (see solid.js)
export const clapboardSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (...b) => { add(...b); const it = list[list.length - 1]; it[8] = true; return it; };   // (one the camera can't see through, however thin)
  wall(-HALF, HALF, BACK, F, EAVES + .4, CEIL2); add(-HALF, HALF, BACK, F, FLOOR); add(-HALF, HALF, F, F + .14, FLOOR);
  wall(-HALF, HALF, BACK, REAR, CEIL2); wall(-HALF, -IN, BACK, F, CEIL2); wall(IN, HALF, BACK, F, CEIL2);
  wall(-HALF, HOLES[0][0], F - T, F, CEIL2); wall(HOLES[0][1], HALF, F - T, F, CEIL2); wall(HOLES[0][0], HOLES[0][1], F - T, F, CEIL2, HOLES[0][3]);
  const piece = (n, x0, x1, z0, z1, top, bottom, drawn) => { const it = wall(x0, x1, z0, z1, top, bottom); it[9] = n; it[10] = lift(drawn); };
  for (const k in HOME) { const [x0, x1, z0, z1, y, h, drawn] = HOME[k]; piece(PIECES[k], x0, x1, z0, z1, FLOOR + y + h, FLOOR + y, FLOOR + y + drawn); }
  // the upper floor, the stairs and their banisters
  for (const p of LANDING) add(...p, UP, CEIL);
  for (let k = 1; k < STAIR.n; k++) { const b = treadAt(k); piece(PIECES.crate, ...b, FLOOR, b[4]); }
  piece(PIECES.crate, -IN, STAIR.x, STAIR.z1 - .6, STAIR.z1, UP, FLOOR, UP); // (a cupboard behind the top of them)
  add(STAIR.x - .02, STAIR.x + .06, STAIR.z1, STAIR.z0, UP + .9, undefined, FLOOR + 1.16); add(STAIR.well - .02, STAIR.well + .06, STAIR.z1, STAIR.open + .06, UP + .95, CEIL); add(STAIR.x - .02, STAIR.well + .06, STAIR.z1 - .02, STAIR.z1 + .06, UP + .95, CEIL); add(-IN, STAIR.well + .06, STAIR.open - .02, STAIR.open + .06, UP + .95, CEIL);
  ROWS.forEach(([y, h], i) => { for (const x of COLUMNS.slice(i ? 0 : 1)) { add(x - .68, x + .68, F, F + .28, y, y - .16); add(x - .72, x + .72, F, F + .24, y + h + .24, y + h + .04); } });
  add(COLUMNS[2] - .36, COLUMNS[2] + .36, F, F + .56, ROWS[1][0] + .54, ROWS[1][0]);
  add(DOOR_X - 1.2, DOOR_X + 1.2, F, F + 1.24, FLOOR + 3.37, FLOOR + 2.27, FLOOR + 2.6);
  for (let k = 0; k < STEPS; k++) add(DOOR_X - INNER, DOOR_X + INNER, F, F + LAND + .06 + k * RUN, FLOOR - k * RISE);
  for (const d of [-1, 1]) {
    const x = DOOR_X + d * (INNER - .07);
    add(x - .05, x + .05, F, F + LAND - .1, FLOOR + RAIL); add(x - .05, x + .05, F + LAND - .1, F + FOOT + .1, FLOOR + RAIL, undefined, slope(FOOT + .1) + RAIL); add(x - .08, x + .08, F + END - .08, F + END + .08, 1.2);
  }
  add(-HALF, DOOR_X - INNER, F, F + END - .25, CHEEK);
  add(FENCE[0], FENCE[1], F + END - .05, F + END + .05, 1.3);
  add(-HALF, HALF, F - .4, F + .72, TOP, EAVES + .1); add(-HALF, HALF, BACK, BACK + .3, EAVES + .75);
  add(1.3, 2.3, -2.8, -1.9, EAVES + 1.9, EAVES);   // (the chimney: only on the roof, not down through the rooms)
  list.home = [[-IN, IN, REAR, F - T, lift(FLOOR), lift(CEIL)], [-IN, IN, REAR, F - T, lift(UP), lift(CEIL2)]];
  list.well = [-IN, STAIR.well, STAIR.z1, STAIR.open, lift(FLOOR), lift(CEIL2)];   // (open from the one floor to the other)
  list.doors = [{ x: DOOR_X, z: F - .06, turn: 0, way: 1, y: lift(FLOOR), w: DOOR.w, h: DOOR.h, color: C.redFaded, dark: C.redFadedDark, fan: true }];   // (it only opens inwards)
  return list;
})();

// what's left of the rectangle x0 to x1, y0 to y1 round some openings in it, as rectangles. (None of them may be over another)
function around(x0, x1, y0, y1, holes) {
  const out = []; let x = x0;
  for (const [a, b, c, d] of [...holes].sort((p, q) => p[0] - q[0])) {
    const l = Math.max(a, x0), r = Math.min(b, x1), u = Math.max(c, y0), v = Math.min(d, y1); if (l >= r || u >= v) continue;
    out.push([x, l, y0, y1], [l, r, y0, u], [l, r, v, y1]); x = r;
  }
  out.push([x, x1, y0, y1]); return out.filter(([a, b, c, d]) => b - a > .002 && d - c > .002);
}

export function clapboardGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, wall = at(0, 0, F);
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  const across = (x, y = 0, z = F) => new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, y, z);   // to draw something side-on: then x is how far out it is, and it's as thick as it's wide, towards -x

  // ---- the walls: overlapping boards, in paint that has faded unevenly ----
  box(null, C.boardDark, -HALF + SKIN, HALF, CEIL2 + .04, EAVES + .3, BACK, F - SKIN, 0); box(null, C.boardDark, -HALF + SKIN, HALF, FLOOR - .1, CEIL2 + .04, BACK, REAR - .03, 0);
  for (const d of [-1, 1]) box(null, C.boardDark, d < 0 ? SKIN - HALF : IN + .03, d < 0 ? -IN - .03 : HALF, FLOOR - .1, CEIL2 + .04, REAR - .03, F - SKIN, 0);
  for (const [from, to] of [[FLOOR - .1, CEIL + .1], [CEIL + .1, CEIL2 + .04]]) for (const [x0, x1, y0, y1] of around(-IN - .03, IN + .03, from, to, HOLES)) box(null, C.boardDark, x0, x1, y0, y1, F - T + .03, F - SKIN, 0);
  box(null, C.base, -HALF, HALF, DEEP, FLOOR - .1, BACK, F + .04, 0); for (const [x0, x1] of [[-HALF, DOOR_X - INNER], [DOOR_X + INNER, HALF]]) box(wall, C.baseLight, x0, x1, FLOOR - .16, FLOOR, 0, .14, .025);
  for (const y of [.3, .62, .94, 1.26]) box(wall, C.redDark, -HALF, HALF, y, y + .025, 0, .046, 0);
  const BOARD = .285, N = Math.ceil((EAVES + .1 - FLOOR) / BOARD), side = at(-HALF + SKIN, 0, 0, -Math.PI / 2);
  const boards = (m, x0, x1, y, hex, out = 0) => slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x1, 0, 0)), hex, [[-.01, y], [SKIN + out, y], [.022 + out, y + BOARD], [-.01, y + BOARD]], 0, x1 - x0, 0);
  for (let i = 0; i < N; i++) {
    const y = FLOOR + i * BOARD, tone = () => { const k = rand(); return k < .2 ? C.boardLight : k > .9 ? C.boardFaded : k > .72 ? C.boardDark : C.board; };
    const cut = -1.5 + rand() * 3.4, other = -3 + rand() * 6; let a = tone(), b = rand() < .3 ? tone() : a;
    const m = at(0, 0, F - SKIN), full = HOLES.filter((h) => h[2] < y + BOARD - .02 && h[3] > y + .02).map((h) => [h[0], h[1], -9, 99]);   // (the frames of the door and windows cover what's missing over and under them)
    for (const [x0, x1] of around(-HALF, HALF, y, y + BOARD, full)) { if (x0 < cut) boards(m, x0, Math.min(x1, cut), y, a); if (x1 > cut) boards(m, Math.max(x0, cut), x1, y, b); box(m, INK, x0, x1, y - .012, y + .014, 0, SKIN + .004, 0); }
    a = tone(); b = rand() < .3 ? tone() : a; boards(side, BACK, other, y, a); boards(side, other, F - SKIN + .02, y, b); box(side, INK, BACK, F - SKIN, y - .012, y + .014, 0, SKIN + .004, 0);
  }
  { const y = FLOOR + 21 * BOARD - .02; box(wall, C.boardLight, 1.0, 1.7, y - .27, y, 0, .035, .018); for (const x of [1.08, 1.62]) ball(wall, INK, x, y - .13, .035, .02, 0); }   // and one patched
  box(wall, INK, HALF - .025, HALF, DEEP, EAVES, 0, .03, 0); box(wall, C.white, -HALF, -HALF + .13, FLOOR, EAVES, -.1, .035, .02);

  // ---- windows: white frames, one pane over another, half-drawn blinds ----
  function windowAt(m, h, { w = WIDE, blind = 0, sag = 0, bars = false, plain = false, cool = false, open = false } = {}) {   // open: to be seen through
    const x = w / 2, f = .085;
    if (open) { for (const [a, b, c, d] of around(-x - .11, x + .11, -.04, h + .1, [[-x, x, 0, h]])) box(m, C.white, a, b, c, d, 0, .08, .03); for (const [a, b, c, d] of [[-x, .02 - x, 0, h], [x - .02, x, 0, h], [-x, x, 0, .02], [-x, x, h - .02, h]]) box(m, C.whiteDark, a, b, c, d, -T, .02, 0); }
    else { box(m, C.white, -x - .11, x + .11, -.04, h + .1, 0, .06, .03); lit(4.55, () => box(m, C.glass, -x, x, 0, h, 0, .08, 0)); }
    const y = h * .1; if (!open) lit(3.5, () => slab(m, C.shine, [[-x * .75, y], [-x * .42, y], [-x * .05, y + h * .26], [-x * .38, y + h * .26]], 0, .086, 0));
    if (blind) { const cloth = [[-x, h * (1 - blind) + sag], [x, h * (1 - blind) - sag], [x, h], [-x, h]]; lit(4.55, () => slab(m, C.curtain, cloth, .08, .092, 0)); lit(3.5, () => slab(m, C.curtain, cloth, .066, .079, 0)); }   // (lit up from the street, and plain from inside)
    for (const d of [-1, 1]) box(m, C.white, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, h, .08, .15, .014);
    for (const [a, b, e] of [[0, f, .145], [h - f, h, .145], [h * .5 - .045, h * .5 + .045, .17]]) box(m, C.white, -x, x, a, b, .08, e, .014);
    if (bars) { for (let i = -2; i <= 2; i++) box(m, C.white, i * w / 5 - .02, i * w / 5 + .02, -.04, h + .04, .2, .24, .008); for (const b of [.12, h / 2, h - .12]) box(m, C.white, -x - .06, x + .06, b - .025, b + .025, .19, .25, .008); return; }
    box(m, C.whiteDark, -x - .18, x + .18, -.16, -.02, 0, .26); if (plain) return; box(m, C.white, -x - .2, x + .2, h + .08, h + .24, 0, .2);
    if (cool) {   // an air conditioner, propped in it a little crooked, and the rust it's dripped down the boards
      const n = at(0, 0, 0).makeRotationZ(sag > 0 ? -.05 : .04).premultiply(m); box(n, C.metal, -.35, .35, .02, .52, .1, .55, -.03); for (const k of [.13, .25, .37]) box(n, C.metalDark, -.27, .27, k, k + .055, .55, .565, 0);
      for (const [u, v, l] of [[-.2, .07, .62], [.05, .05, .38], [.22, .08, .85]]) slab(m, C.rust, [[u - v / 2, -.16], [u + v / 2, -.16], [u, -.16 - l]], .004, .014, 0);
    }
  }
  const [low, high] = ROWS;
  windowAt(at(COLUMNS[0], high[0], F), high[1], { blind: .35, sag: .04, open: true }); windowAt(at(COLUMNS[1], high[0], F), high[1], { blind: .62, sag: -.07, open: true }); windowAt(at(COLUMNS[2], high[0], F), high[1], { blind: .3, sag: -.03, cool: true, open: true });
  windowAt(at(COLUMNS[1], low[0], F), low[1], { blind: .4, sag: .03, open: true }); windowAt(at(COLUMNS[2], low[0], F), low[1], { blind: .45, sag: -.02, open: true });
  for (const [y, h] of ROWS) for (const x of [-1.7, 1.7]) windowAt(at(x, y, BACK, Math.PI), h, { plain: true });
  for (const x of COLUMNS.slice(1)) windowAt(at(x, .34, F + .04), .92, { bars: true });

  // ---- the doorway: a thin red frame ----
  {
    const m = at(DOOR_X, FLOOR, F), w = DOOR.w / 2, h = DOOR.h;   // (the door itself is drawn in doors.js)
    for (const [a, b, c, d] of around(-w - .15, w + .15, 0, h + .16, [[.03 - w, w - .03, 0, h - .01]])) box(m, C.redFaded, a, b, c, d, 0, .08, .02);
    for (const d of [-1, 1]) box(m, C.redFadedDark, d * (w - .01) - .015, d * (w - .01) + .015, 0, h, -T, 0, 0); box(m, C.redFadedDark, -w, w, h - .02, h + .01, -T, 0, 0); box(m, C.bare, -w, w, -.1, .012, -T, .02, 0);
    // the awning: a wedge of ribbed pale blue canvas that rounds over at the front, with flat closed sides, a pale stripe near each of them,
    // white piping along the edges and a little wavy trim round the bottom
    const a = 1.2, LOW = 2.36, OUT = 1.2, line = [[0, 3.32], [.26, 3.18], [.52, 3.04], [.76, 2.91], [.93, 2.79], [1.06, 2.65], [1.15, 2.5], [OUT, LOW]];
    const over = (d) => line.map(([x, y], i) => { const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [x - (q[1] - p[1]) / l * d, y + (q[0] - p[0]) / l * d]; });
    const sheet = (x0, x1, hex, d0, d1, ink) => slab(across(DOOR_X + x1, FLOOR), hex, [...over(d0), ...over(d1).reverse()], 0, x1 - x0, ink);
    kit.piece = PIECES.awning;   // (it's gone while he's inside)
    sheet(-a, a, C.canvas, 0, .05, -.024);
    { const p = over(.05), q = over(.058); for (let i = 0; i < line.length - 1; i++) for (const k of i < 3 ? [.5, 1] : [1]) { const u = [0, 1].map((e) => p[i][e] + (p[i + 1][e] - p[i][e]) * k), v = [0, 1].map((e) => q[i][e] + (q[i + 1][e] - q[i][e]) * k), l = Math.hypot(...[0, 1].map((e) => p[i + 1][e] - p[i][e])), t = [0, 1].map((e) => (p[i + 1][e] - p[i][e]) / l * .016); slab(across(DOOR_X + a, FLOOR), C.canvasDark, [[u[0] - t[0], u[1] - t[1]], u, v, [v[0] - t[0], v[1] - t[1]]], 0, a * 2, 0); } }   // the ribs
    for (const d of [-1, 1]) {
      const x = d * (a - .27); sheet(x - .06, x + .06, C.white, .05, .064, 0); sheet(d * a - .03, d * a + .03, C.white, .02, .075, -.014);
      slab(across(DOOR_X + d * (a - .03) + .02, FLOOR), C.canvasSide, [[0, LOW], [OUT, LOW], ...line.slice(0, -1).reverse()], 0, .04, -.016);
    }
    const wave = (x0, x1) => { const n = Math.round((x1 - x0) / .15), w = (x1 - x0) / n, p = [[x1, LOW + .035], [x0, LOW + .035]]; for (let k = 0; k < n; k++) for (let i = k ? 1 : 0; i <= 4; i++) p.push([x0 + (k + i / 4) * w, LOW - .035 - Math.sin(i / 4 * Math.PI) * .055]); return p; };
    slab(m, C.white, wave(-a - .03, a + .03), OUT - .01, OUT + .035, -.016); for (const d of [-1, 1]) slab(across(DOOR_X + d * a + .02, FLOOR), C.white, wave(0, OUT), 0, .04, -.016);
    kit.piece = 0;
  }

  // ---- the stoop: slabs of grey stone, no two quite alike, with plain red railings ----
  {
    const m = at(DOOR_X, 0, F), W = INNER;
    for (let k = 0; k < STEPS; k++) {   // k = 0 is the landing
      const y = FLOOR - k * RISE, z = LAND + k * RUN, j = -.5 + rand(); box(m, C.riser, -W + .02, W - .02, DEEP, y - .09, 0, z, 0); box(m, INK, -W, W, y - .125, y - .09, 0, z + .045, 0); box(m, C.step, -W, W, y - .09, y, 0, z + .06, 0); box(m, C.riser, j - .012, j + .012, y - .09, y + .003, 0, z + .063, 0);
    }
    const bar = (x, z, y0, y1, r = .02, hex = C.red) => box(m, hex, x - r, x + r, y0, y1, z - r, z + r, -.01);
    for (const d of [-1, 1]) {
      const x = d * (W - .07), run = (y, thick, w, hex) => slab(across(DOOR_X + x + w / 2), hex, [[0, FLOOR + y], [LAND - .1, FLOOR + y], [END, slope(END) + y], [END, slope(END) + y + thick], [LAND - .1, FLOOR + y + thick], [0, FLOOR + y + thick]], 0, w, -.014);
      run(RAIL - .05, .06, .08, C.redLight); run(.14, .04, .04, C.red); for (let z = .1; z < END - .1; z += .2) bar(x, z, slope(z) - .02, slope(z) + RAIL - .04, .017);
      box(m, C.redDark, x - .06, x + .06, DEEP, 1.12, END - .06, END + .06, -.022); ball(m, C.redLight, x, 1.18, END, .085, -.02);
    }
    // the low wall on the far side of the steps
    const x1 = DOOR_X - W; box(wall, C.base, -HALF, x1, DEEP, CHEEK - .1, 0, END - .25, 0); box(wall, C.step, -HALF, x1, CHEEK - .1, CHEEK, 0, END - .25, .02);
  }

  // ---- the red iron fence, from these steps to the next house's ----
  {
    const m = at(0, 0, F + END), gate = GATE;
    const run = (x0, x1, high, step) => {
      for (const y of [.16, high * .62, high - .16]) box(m, C.red, x0, x1, y, y + .055, -.03, .03, -.014);
      const n = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(m, C.red, x - .02, x + .02, .04, high, -.02, .02, -.012); slab(m, C.redLight, [[x - .045, high], [x + .045, high], [x, high + .13]], -.02, .02, -.01); }
    };
    kit.proud = true; run(FENCE[0] + .08, gate[0] - .1, 1.16, .21); run(gate[1] + .1, FENCE[1], 1.16, .21); run(gate[0] + .06, gate[1] - .06, 1.32, .19);
    for (const x of gate) { box(m, C.redDark, x - .055, x + .055, DEEP, 1.5, -.055, .055, -.02); ball(m, C.redLight, x, 1.56, 0, .08, -.018); }
    box(m, C.gold, gate[0] + .1, gate[0] + .2, .76, .88, .03, .06, .01);
  }

  // ---- the eaves: a plain white board that slopes out over the street ----
  kit.proud = false;
  slab(across(HALF, 0), C.white, [[-.4, EAVES - .02], [0, EAVES - .02], [.6, EAVES + .22], [.72, EAVES + .26], [.72, EAVES + .72], [0, TOP], [-.4, TOP]], 0, WIDTH, -.045);
  for (let x = -HALF + .35; x < HALF; x += .35) slab(across(x + .01, 0), C.whiteDark, [[.02, EAVES - .035], [.6, EAVES + .2], [.6, EAVES + .23], [.02, EAVES]], 0, .02, 0);
  box(wall, C.whiteDark, -HALF, HALF, EAVES + .3, EAVES + .34, .72, .732, 0); for (const [x, w] of [[-2.4, .5], [.9, .34], [2.7, .42]]) box(wall, C.bare, x - w / 2, x + w / 2, EAVES + .42, EAVES + .54, .72, .728, 0);   // where the paint's gone
  // ---- the roof ----
  box(null, C.roof, -HALF, HALF, EAVES + .3, EAVES + .4, BACK, F - .3, 0); box(null, C.boardDark, -HALF, HALF, EAVES + .3, EAVES + .75, BACK, BACK + .3, -.04);
  box(null, C.brick, 1.3, 2.3, EAVES + .4, EAVES + 1.75, -2.8, -1.9, -.045); box(null, C.brickDark, 1.22, 2.38, EAVES + 1.75, EAVES + 1.92, -2.88, -1.82, -.035); add(new THREE.CylinderGeometry(.16, .2, .4, 9).translate(1.8, EAVES + 2.1, -2.35), C.brick, null, -.035);
  room();
  const out = kit.finish(); out.userData.rooms = LAMPS.map(([x, y, z]) => [x, y + PAVEMENT, z]); return out;   // (for lamplight.js)

  // ---- inside: two plain rooms, a little worn, and the stairs ----
  // What's in here glows a little of its own colour, as lit rooms do (kind 3: see models.js)
  function room() {
    const Y = FLOOR, Z = F - T, S = STAIR, tone = (k) => k + (kit.piece ? .6 + kit.piece * .01 : .5), low = 0x5f8c86, lowDark = 0x3f6468, mint = 0x7fa89c, trim = 0xd9c3a4, wood = 0xa86c46, gap = 0x5c3438, enamel = 0xe6dccb;
    const put = (hex, x0, x1, y0, y1, z0, z1, ink = 0, k = 3, m = null) => { kit.light = tone(k); box(m, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    // the floors: wide old boards
    const W = .4, rows = Math.round((Z - REAR) / W);
    const floor = (y) => { for (let i = 0; i < rows; i++) {
      const z = REAR + i * W, x0 = y === UP && z + W > S.z1 + .01 && z < S.open - .01 ? S.well : -IN, cut = -1.6 + rand() * 4.2;
      for (const [a, b] of [[x0, cut], [cut, IN]]) { const k = rand(); put(k < .25 ? 0xb27650 : k < .45 ? 0x9e6440 : wood, a + .008, b - .008, y - .03, y + .004, z + .009, z + W - .009); }
    } };
    put(gap, -IN, IN, Y - .1, Y - .004, REAR, F - SKIN); floor(Y); floor(UP);
    for (const [x0, x1, z0, z1] of LANDING) { put(gap, x0, x1, CEIL + .03, UP - .004, z0, z1); put(trim, x0, x1, CEIL, CEIL + .03, z0, z1); }
    put(trim, -IN, IN, CEIL2, CEIL2 + .03, REAR, Z);
    // a wall, in a frame with x along it and z into the room: striped paper over painted boards
    const LOOK = { [Y]: [0xe2bf7e, 0xd0a766, low, lowDark, CEIL], [UP]: [0xd99a84, 0xc78672, 0x7c6c98, 0x584a74, CEIL2] };
    const face = (y, m, x0, x1, holes = []) => {
      const [paper, stripe, dado, dark, top] = LOOK[y], p = (hex, a, b, c, d, z0, z1) => { for (const [e, f, g, h] of around(a, b, c, d, holes)) put(hex, e, f, g, h, z0, z1, 0, 3, m); };
      p(paper, x0, x1, y, top, -.03, 0); for (let x = x0 + .2; x < x1 - .1; x += .55) p(stripe, x, Math.min(x1, x + .24), y + 1, top, 0, .005);
      p(dado, x0, x1, y, y + 1, 0, .012); for (let x = x0 + .3; x < x1; x += .3) p(dark, x - .01, x + .01, y + .16, y + 1, .012, .016); p(trim, x0, x1, y + 1, y + 1.07, 0, .035); p(trim, x0, x1, y, y + .16, 0, .035); p(trim, x0, x1, top - .1, top, 0, .04);
      for (const [a, b, c, d] of holes) if (c < top && d > y) for (const [e, f, g, h] of around(a - .09, b + .09, c > y ? c - .09 : c, d + .09, [[a, b, c, d]])) put(trim, e, f, g, h, 0, .045, .014, 3, m);
    };
    const back = at(0, 0, REAR), left = at(-IN, 0, 0, Math.PI / 2), right = at(IN, 0, 0, -Math.PI / 2), front = at(0, 0, Z, Math.PI), flip = HOLES.map(([a, b, c, d]) => [-b, -a, c, d]);
    for (const y of [Y, UP]) { face(y, back, -IN, IN); face(y, left, -Z, -REAR); face(y, right, REAR, Z); face(y, front, -IN, IN, flip); }
    put(LOOK[Y][0], -IN - .03, -IN - .006, CEIL, UP, S.z1, S.open); put(LOOK[Y][0], -IN, S.x, CEIL, UP, Z + .006, Z + .03);   // (the walls round the stairs, between one floor and the next, a hair behind the floor's own edge)
    for (const [a, b, c, d] of [[-IN - .03, -IN - .006, REAR, S.z1], [-IN - .03, -IN - .006, S.open, Z], [IN + .006, IN + .03, REAR, Z], [-IN, IN, REAR - .03, REAR - .006], [S.x, IN, Z + .006, Z + .03]]) put(LOOK[Y][0], a, b, CEIL, UP, c, d);   // (and everywhere else, for when the floor's cut away: see `peek` in models.js)
    // the back windows, with their blinds down
    for (const [y, h] of ROWS) for (const x of [-1.7, 1.7]) { const w = WIDE / 2; put(trim, x - w - .09, x + w + .09, y - .09, y + h + .09, 0, .045, .014, 3, back); put(C.curtain, x - w, x + w, y, y + h, .045, .055, 0, 3, back); for (let v = y + .22; v < y + h - .05; v += .22) put(C.whiteDark, x - w, x + w, v - .012, v + .012, .055, .062, 0, 3, back); }
    // the lamps, each under a plain shade
    for (const [x, y, z] of LAMPS) { put(INK, x - .012, x + .012, y + .14, y < CEIL ? CEIL : CEIL2, z - .012, z + .012); kit.light = 3.5; add(new THREE.CylinderGeometry(.1, .27, .2, 10, 1).translate(x, y + .13, z), y < CEIL ? 0x5f8c86 : 0x7c6c98, null, -.02); kit.light = 4.55; ball(null, C.gold, x, y + .02, z, .1, 0); kit.light = 0; }

    // the stairs: worn treads on painted risers
    kit.piece = PIECES.crate;
    for (let k = 1; k < S.n; k++) { const [x0, x1, z0, z1, y] = treadAt(k); put(low, x0, x1 - .02, Y, y - .05, z0, z1); if (k === 1) put(low, x0, x1 - .02, Y, CEIL + .02, S.z1 - .6, S.z1); put(wood, x0, x1, y - .05, y, z0, z1 + .04, .012); }
    kit.piece = PIECES.rail;
    const slope = new THREE.Matrix4().makeRotationY(-Math.PI / 2), run = (hex, x, list, w, ink) => { kit.light = tone(3); slab(slope.clone().setPosition(x + w / 2, 0, 0), hex, list, 0, w, ink); kit.light = 0; }, M = (UP - Y) / (S.z0 - S.z1), lineAt = (z) => UP - (z - S.z1) * M;   // (x is z)
    run(trim, S.x + .02, [[S.z1, lineAt(S.z1) + .86], [S.z0, Y + .86 + .1], [S.z0, Y + 1.05], [S.z1, lineAt(S.z1) + .95]], .08, -.016);
    for (let k = 1; k < S.n; k++) { const [, , z0, z1, y] = treadAt(k), z = (z0 + z1) / 2; put(lowDark, S.x, S.x + .04, y - .05, lineAt(z) + .9, z - .02, z + .02); }
    put(lowDark, S.x - .05, S.x + .09, Y, Y + 1.15, S.z0 - .02, S.z0 + .12, -.018); put(trim, S.x - .08, S.x + .12, Y + 1.15, Y + 1.21, S.z0 - .05, S.z0 + .15, -.014);
    kit.piece = 0;
    // and the banister round the opening upstairs, which turns in to the wall before it gets to the window. The one on the stairs comes up beside it, and joins its first post
    const EDGE = S.well; put(trim, EDGE - .02, EDGE + .06, UP + .88, UP + .96, S.z1, S.open + .06, -.016); put(trim, S.x - .02, EDGE, UP + .87, UP + .96, S.z1 - .03, S.z1 + .05, -.016); put(trim, -IN, EDGE, UP + .88, UP + .96, S.open - .02, S.open + .06, -.016); put(gap, -IN, EDGE + .01, CEIL, UP + .012, S.open - .01, S.open + .015); put(gap, EDGE - .015, EDGE + .01, CEIL, UP + .02, S.z1, S.open); put(gap, -IN, EDGE, CEIL, UP + .012, S.z1 - .015, S.z1 + .01);
    for (let z = S.z1 + .3; z < S.open - .1; z += .24) put(lowDark, EDGE, EDGE + .04, UP, UP + .88, z - .02, z + .02);
    for (let x = EDGE - .24; x > -IN + .06; x -= .24) put(lowDark, x - .02, x + .02, UP, UP + .88, S.open, S.open + .04);
    for (const z of [S.z1 + .03, S.open + .02]) { put(lowDark, EDGE - .05, EDGE + .09, UP, UP + 1.06, z - .07, z + .07, -.018); put(trim, EDGE - .08, EDGE + .12, UP + 1.06, UP + 1.12, z - .1, z + .1, -.014); }

    // upstairs, a plain wooden bed
    { const [a, b, c, d, y, h] = HOME.bed; kit.piece = PIECES.bed; const p = (hex, x0, x1, y0, y1, z0, z1) => put(hex, x0, x1, Y + y + y0, Y + y + y1, z0, z1, -.02); p(0x8a5440, a, b, .14, .32, c, d); for (const x of [a + .02, b - .12]) for (const z of [c + .02, d - .12]) p(0x8a5440, x, x + .1, 0, .14, z, z + .1); p(0x8a5440, b - .06, b + .02, .14, .95, c, d); p(enamel, a + .04, b - .06, .32, h, c + .04, d - .04); p(C.boardDark, a + .02, b - .75, .34, h + .05, c + .01, d - .01); p(C.boardLight, b - .86, b - .66, .36, h + .075, c + .005, d - .005); p(0xf4ead8, b - .56, b - .14, h, h + .14, c + .22, d - .22); }
    // and a small bedside table by its head, with a drawer
    { const [a, b, c, d, y, h] = HOME.dresser; kit.piece = PIECES.dresser; const p = (hex, x0, x1, y0, y1, z0, z1, ink = -.018) => put(hex, x0, x1, Y + y + y0, Y + y + y1, z0, z1, ink), wood = 0x8a5440; for (const x of [a + .03, b - .09]) for (const z of [c + .03, d - .09]) p(wood, x, x + .06, 0, h - .05, z, z + .06, -.012); p(wood, a + .03, b - .03, h - .25, h - .05, c + .03, d - .03); p(0xa86c46, a, b, h - .05, h, c, d); p(0xa86c46, a + .015, a + .03, h - .22, h - .08, c + .08, d - .08, .01); kit.light = tone(3); ball(null, C.gold, a, Y + y + h - .15, (c + d) / 2, .03, -.01); kit.light = 0; }
    // the kitchen: a counter with a sink, an old stove, and a cupboard over them
    { const [a, b, c, d, , h] = HOME.counter, s = d - .72, e = (s - c - .1) / 2; kit.piece = PIECES.counter; const p = (hex, x0, x1, y0, y1, z0, z1, ink = -.018) => put(hex, x0, x1, Y + y0, Y + y1, z0, z1, ink);
      p(low, a, b, .06, h - .07, c, s); p(trim, a - .04, b, h - .07, h, c - .02, s); for (const z of [c + .04, c + .06 + e]) { p(mint, a - .02, a, .16, h - .18, z, z + e - .02, .012); p(C.gold, a - .05, a - .02, .6, .66, z + e / 2 - .05, z + e / 2 + .05, 0); }
      p(C.metalDark, a + .1, b - .14, h, h + .012, c + .7, c + 1.4, 0); p(C.metal, b - .1, b - .06, h, h + .3, c + 1.03, c + 1.07, -.01); p(C.metal, b - .28, b - .06, h + .26, h + .3, c + 1.03, c + 1.07, -.01);
      p(enamel, a, b, .06, h, s + .02, d); p(INK, a - .012, a, .2, .62, s + .1, d - .08, 0); p(C.metal, a - .05, a - .012, .68, .72, s + .12, d - .1, -.01); p(enamel, b - .08, b, h, h + .22, s + .02, d); for (const z of [.17, .33, .49]) p(C.redDark, a - .03, a, h - .13, h - .07, s + z, s + z + .06, 0);
      for (const x of [a + .17, a + .42]) for (const z of [s + .2, s + .52]) { kit.light = tone(3); add(new THREE.CylinderGeometry(.11, .11, .02, 10).translate(x, Y + h + .01, z), INK); kit.light = 0; }
      p(low, b - .34, b, 1.62, 2.3, c, s); p(mint, b - .36, b - .34, 1.67, 2.25, c + .06, c + e, .012); p(mint, b - .36, b - .34, 1.67, 2.25, c + e + .06, s - .06, .012); }
    // the radiator under the window
    { const [a, b, c, d, , h] = HOME.couch, n = 7, w = (b - a) / n; kit.piece = PIECES.couch; for (let i = 0; i < n; i++) put(trim, a + i * w + .015, a + (i + 1) * w - .015, Y + .1, Y + h, c, d, -.014); put(C.metalDark, a - .06, b + .02, Y + .16, Y + .22, c + .08, d - .08, -.01); put(C.metalDark, a - .1, a - .05, Y, Y + .3, c + .09, c + .14, -.01); }
    kit.piece = 0;
  }
}
