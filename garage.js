// ---------- The red garage ----------
// A low, wide old New York garage where Carp Street turns uptown: two storeys of brick, painted over in three different reds, with an arch between two brick piers over a garage door of wooden panels
// that says NO PARKING, tall windows upstairs, two little ones down, and a plain red door at one end.
//
// Its front faces +z and is 15.8 m wide. The garage door rolls up (see doors.js), and inside is one big warehouse, as high as the building, with concrete pillars evenly spaced down it. It's going to be
// a recycling depot, and is empty for now. The red door is shut, and the roof can be stood on.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';

const HALF = 7.9, FRONT = 4.5, BACK = -16.35, DEEP = -1, ROOF = 7.1, TOP = 7.6;
const UPPER = [-5.75, -3.6, .05, 3.7, 5.9], SILL = 4.35, TALL = 1.95, LOWER = [-3.7, 3.85], PIERS = [-7.6, -2.3, 2.4, 7.6];   // the middles of the windows upstairs and down, and of the piers
const GATE = { x: .05, w: 1.5, h: 2.5, rise: .72, post: .36 }, DOOR = 6.3, LOW = 3.2, MID = 4.95;   // the garage door, half as wide as w, under an arch; the red door; and how high each coat of paint goes
const T = .35, HALL = { x0: -7.55, x1: 7.55, z0: -15.98, z1: FRONT - T, top: 6.45 }, BAY = (HALL.x1 - HALL.x0) / 3;   // the warehouse: how thick the front wall is, its room, and how far apart its pillars are, both ways
const PILLARS = [1, 2, 3].flatMap((k) => [1, 2].map((i) => [HALL.x0 + i * BAY, HALL.z1 - k * BAY])), THICK = .3, FIRST = 17;   // their middles, and half how thick they are. Each fades when it's between him and the camera, numbered from FIRST like the furniture in the shops
const SIDE = [.5, 1.5, 2.5, 3.5].map((k) => HALL.z1 - k * BAY);   // the middles of its bays, from the front to the back

const C = {
  low: 0xe04048, mid: 0xa83a46, high: 0xc8484a, light: 0xee625a, dark: 0x6e2234, blotch: 0xb82a3c, trim: 0xa83844, cap: 0xb9c3dc, black: 0x2b2442, blackLight: 0x443a62, frame: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff,
  yellow: 0xffd021, lime: 0xd9dc3a, wood: 0x4f7c80, woodDark: 0x2f4f5e, concrete: 0xb4b0b6, concreteLight: 0xcac6ca, concreteDark: 0x85808e, floor: 0x9c98a2, paint: 0xd8cdbc, green: 0x3f8f72, greenDark: 0x2c6858, red: 0xb81e30, redDark: 0x8c1230, shutter: 0xd8342f, brick: 0xa85a48, grey: 0x8f8a9c, greyDark: 0x6d687e, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, tag: 0x6fd0f0, tagDark: 0x2b2442,
};
const CHIMNEY = [-4.4, -3.5, -3.2, -2.3], HUT = [-2.9, .9, -5, -2];

// What can be stood on and what's in the way (see solid.js)
export const garageSolid = (() => {
  const list = [], add = (x0, x1, z0, z1, top, low) => list.push([x0, x1, z0, z1, top + PAVEMENT, low === undefined ? undefined : low + PAVEMENT]);
  const lift = (y) => y === undefined ? undefined : y + PAVEMENT, wall = (x0, x1, z0, z1, high = ROOF, low) => { const b = [x0, x1, z0, z1, lift(high), lift(low), undefined, undefined, true]; list.push(b); return b; }, { x0, x1, z0, z1, top } = HALL, a = GATE.x - GATE.w, b = GATE.x + GATE.w;
  wall(-HALF, HALF, BACK, FRONT, ROOF, top); add(x0, x1, z0, FRONT, .035);
  wall(-HALF, HALF, BACK, z0); wall(-HALF, x0, BACK, FRONT); wall(x1, HALF, BACK, FRONT); wall(-HALF, a, z1, FRONT); wall(b, HALF, z1, FRONT); wall(a, b, z1, FRONT, ROOF, GATE.h);
  add(-HALF, HALF, FRONT, FRONT + .5, -.005);   // (the strip of paving along its front)
  PILLARS.forEach(([x, z], i) => { const p = wall(x - THICK, x + THICK, z - THICK, z + THICK, top); p[9] = FIRST + i; p[10] = lift(top); });
  list.home = [[x0, x1, z0, z1, lift(0), lift(top)]];   // the camera goes through its walls
  list.doors = [{ x: GATE.x, z: z1 - .07, turn: 0, way: 1, roll: true, y: lift(.035), w: GATE.w * 2 + .08, h: GATE.h, color: C.wood, dark: C.woodDark }];
  add(-HALF, HALF, FRONT - .35, FRONT + .2, TOP, ROOF - .1); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF - .1);
  add(...CHIMNEY, ROOF + 1.7, ROOF - .1); add(...HUT, ROOF + 1.5, ROOF - .1);   // (only up on the roof: nothing of them comes down into the warehouse)
  return list;
})();

export function garageGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab } = kit;
  const put = (m, x, y, z) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z));
  const front = at(0, 0, FRONT), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls, in their three coats of paint ----
  {
    const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = HALL, a = GATE.x - GATE.w, b = GATE.x + GATE.w;
    for (const [hex, y0, y1] of [[C.low, DEEP, LOW], [C.mid, LOW, MID], [C.high, MID, ROOF - .05]]) {
      box(null, hex, -HALF, HALF, y0, y1, BACK, Z0 - .03, 0); box(null, hex, -HALF, X0 - .03, y0, y1, Z0 - .03, FRONT, 0); box(null, hex, X1 + .03, HALF, y0, y1, Z0 - .03, FRONT, 0);
      if (y0 === DEEP) { box(null, hex, X0 - .03, a, y0, y1, Z1 + .03, FRONT, 0); box(null, hex, b, X1 + .03, y0, y1, Z1 + .03, FRONT, 0); box(null, C.dark, a, b, GATE.h, y1, Z1 + .03, FRONT - .16, 0); }   // (set back under the arch)
      else box(null, hex, X0 - .03, X1 + .03, y0, y1, Z1 + .03, FRONT, 0);
    }
    box(null, C.mid, a, b, LOW - .02, LOW, FRONT - .16, FRONT, 0);
  }
  for (const x of [-HALF, HALF]) for (const z of [BACK, FRONT]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP, 6, 6).translate(x, (TOP + DEEP) / 2, z), INK);
  for (const [p, q] of [[-HALF, GATE.x - GATE.w - .1], [GATE.x + GATE.w + .1, HALF]]) box(front, C.trim, p, q, -.3, .3, 0, .08, .025);   // the foot of the wall
  { const n = 9, w = HALF * 2 / n; box(front, 0x2a3860, -HALF, HALF, -.4, -.02, 0, .5, 0); for (let i = 0; i < n; i++) box(front, [0x5b7da8, 0x53749e, 0x6486b1][i % 3], -HALF + i * w + .025, -HALF + (i + 1) * w - .025, -.1, -.005, 0, .43, 0); }   // a strip of paving along its front, out to the sidewalk's own
  for (const x of PIERS) for (const [hex, a, b] of [[C.low, -.3, LOW], [C.mid, LOW, MID], [C.high, MID, ROOF - .1]]) box(front, hex, x - .3, x + .3, a, b, 0, .13, a < 0 ? .025 : .02);
  // where the paint has been touched up, in blotches, and bricks showing here and there
  for (const [x, y, k] of [[-6.1, 1.5, 1], [-4.6, 1.15, .8], [5, 1.9, .55]]) { const n = 11, p = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = k * (.62 + .38 * rand()); return [x + Math.cos(a) * r, y + Math.sin(a) * r * .95]; }); slab(front, C.blotch, p, 0, .012, 0); }
  const bricks = (m, x, y, a, b) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? a : b, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const [x, y] of [[-6.5, 2.6], [-4.3, 2.45], [4.7, .55], [-2.7, .55]]) bricks(front, x, y, C.light, C.blotch);
  for (const [x, y] of [[-6.6, 3.5], [-4.1, 4.1], [4.4, 3.6], [1.3, 3.9], [6.9, 4.2]]) bricks(front, x, y, C.trim, C.dark);
  for (const [x, y] of [[-6.5, 5.5], [-4.1, 6], [-1.2, 5.3], [1.3, 6.2], [4.5, 5.6]]) bricks(front, x, y, C.light, C.mid);
  for (const m of [...sides, back]) for (let i = 0; i < 18; i++) { const y = .6 + i % 9 * .68, out = m === back ? rand() * 14 - 7 : (m === sides[0] ? 1 : -1) * (rand() * 19 - 15.5); bricks(m, out, y, y > LOW ? C.trim : C.light, y > LOW ? C.dark : C.blotch); }

  // ---- along the top: a row of brick ends, a ledge, and a strip of tin ----
  box(front, C.high, -HALF, HALF, ROOF - .1, TOP - .12, 0, .16, .025);
  for (let x = -HALF + .12; x < HALF - .1; x += .32) box(front, C.trim, x, x + .17, ROOF - .3, ROOF - .1, 0, .13, .014);
  box(front, C.trim, -HALF, HALF, TOP - .24, TOP - .1, 0, .24, .025); box(front, C.cap, -HALF, HALF, TOP - .1, TOP, -.35, .28, .025);

  // ---- windows: dark old frames, with a brick ledge above and below ----
  function windowAt(m, h, w, { shut = false } = {}) {   // shut: boarded over, and painted. (They all look into the one big room, so they're all lit, like a lamp)
    const f = .09;
    box(m, C.black, -w - .08, w + .08, -.05, h + .08, 0, .06, .025);
    if (shut) { box(m, C.shutter, -w, w, 0, h, .06, .09, 0); box(m, C.redDark, -.03, .03, 0, h, .09, .105, 0); }
    else {
      lit(4.5, () => box(m, C.glass, -w, w, 0, h, 0, .075, 0));
      for (const d of [-1, 1]) box(m, C.frame, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .07, .15, .015);
      for (const [p, q, z] of h > 1.5 ? [[0, f, .145], [h * .5 - .05, h * .5 + .05, .17], [h - f, h, .145]] : [[0, f, .145], [h - f, h, .145]]) box(m, C.frame, -w, w, p, q, .07, z, .015);
      box(m, C.frame, -.025, .025, 0, h, .07, .12, 0);
    }
    box(m, C.trim, -w - .2, w + .2, -.2, -.05, 0, .2, .03); box(m, C.trim, -w - .2, w + .2, h + .1, h + .26, 0, .2, .03);
  }
  for (const x of UPPER) windowAt(put(front, x, SILL, 0), TALL, .5);
  LOWER.forEach((x, i) => windowAt(put(front, x, 1.65, 0), .95, .52, { shut: !i }));
  for (const x of [-5, 0, 5]) windowAt(put(back, x, SILL, 0), TALL, .5);

  // ---- the garage door's arch: two rings of bricks standing on end, over yellow posts. (The door itself is drawn in doors.js) ----
  {
    const { w, h, rise, post } = GATE, m = put(front, GATE.x, 0, 0), FOOT = h - .34, B = w + post + .08;   // FOOT: how low the arch comes down
    const on = (t, k) => [Math.cos(t) * (w + (B - w) * k), h + Math.sin(t) * (rise + (B - w) * k)], arc = (k) => Array.from({ length: 17 }, (_, i) => on(i / 16 * Math.PI, k));
    slab(m, C.dark, [[B, FOOT], ...arc(1), [-B, FOOT], [-w, FOOT], ...arc(0).reverse(), [w, FOOT]], -.16, .1, .03);   // the mortar
    const tones = [C.trim, C.light, C.low, C.blotch, C.low], N = 23;
    for (const ring of [0, 1]) {
      const k0 = ring * .5 + .03, k1 = ring * .5 + .47, turn = ring * .5;
      for (let i = 0; i < N + ring; i++) { const t0 = Math.max(0, (i - turn) / N) * Math.PI + .012, t1 = Math.min(1, (i + 1 - turn) / N) * Math.PI - .012; slab(m, tones[Math.floor(rand() * 5)], [on(t0, k0), on(t0, k1), on(t1, k1), on(t1, k0)], .08, .135 + rand() * .02, 0); }
      for (const d of [-1, 1]) for (const y of [FOOT + .015, FOOT + .18]) { const p = d * (w + (B - w) * k0), q = d * (w + (B - w) * k1); box(m, tones[Math.floor(rand() * 5)], Math.min(p, q), Math.max(p, q), y, y + .145, .08, .14, 0); }
    }
    for (const d of [-1, 1]) {   // the posts, on a foot, and the sides of the opening behind them
      const p = (k) => d < 0 ? [-w - post, -w].map((x) => x - k) : [w, w + post].map((x) => x + k), [u, v] = d < 0 ? [-w - post, -w + .02] : [w - .02, w + post];
      box(m, C.lime, u, v, -.3, FOOT, -T + .03, .1, .025); box(m, C.lime, u - .03, v + .03, -.3, .34, 0, .15, .025);
      box(m, C.trim, d < 0 ? -w - .012 : w - .012, d < 0 ? -w + .012 : w + .012, FOOT, h, -T, 0, 0);
    }
    box(m, C.concreteDark, -w, w, -.4, .035, -T, .06, .02);
  }

  // ---- inside: the warehouse, one big empty room with concrete pillars, its walls painted green as high as his shoulder ----
  {
    const { x0: X0, x1: X1, z0: Z0, z1: Z1, top: Y } = HALL, DADO = 1.35, a = GATE.x - GATE.w, b = GATE.x + GATE.w;
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0) => { kit.light = 3 + (kit.piece ? .6 + kit.piece * .01 : .5); box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    // the floor, poured in big squares between the pillars, with a few stains and cracks
    inside(C.floor, X0, X1, -.2, .035, Z0, Z1 + .03);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const x = X0 + i * BAY, z = Z1 - (k + 1) * BAY; if ((i + k) % 2) inside(0xa5a1aa, x, x + BAY, .03, .038, z, z + BAY); }
    for (const i of [1, 2]) inside(C.concreteDark, X0 + i * BAY - .025, X0 + i * BAY + .025, .03, .042, Z0, Z1); for (const k of [1, 2, 3]) inside(C.concreteDark, X0, X1, .03, .042, Z1 - k * BAY - .025, Z1 - k * BAY + .025);
    const stain = (x, z, r) => { kit.light = 3.5; kit.storey(0x827e8c, Array.from({ length: 12 }, (_, i) => { const t = i / 12 * Math.PI * 2, q = r * (.65 + .35 * rand()); return [x + Math.cos(t) * q, z + Math.sin(t) * q]; }), .03, .0435); kit.light = 0; }; for (const [x, z, r] of [[.9, 1.6, .7], [-5.6, -4.2, .9], [5.3, -8.6, .8], [-.6, -12.8, 1]]) stain(x, z, r);
    // the walls: green below, pale above, bare brick showing through, and a pier of concrete at the end of every row of pillars
    const wall = (along, at_, way, from, to, y0, y1, hex, out = 0) => along ? inside(hex, from, to, y0, y1, way > 0 ? at_ - .03 : at_ - out, way > 0 ? at_ + out : at_ + .03) : inside(hex, way > 0 ? at_ - .03 : at_ - out, way > 0 ? at_ + out : at_ + .03, y0, y1, from, to);   // along: it runs along x. way: which way it faces
    for (const [along, at_, way, from, to] of [[true, Z0, 1, X0, X1], [false, X0, 1, Z0, Z1], [false, X1, -1, Z0, Z1], [true, Z1, -1, X0, a], [true, Z1, -1, b, X1]]) {
      wall(along, at_, way, from, to, 0, DADO, C.green); wall(along, at_, way, from, to, DADO, Y, C.paint); wall(along, at_, way, from, to, DADO, DADO + .07, C.greenDark, .012); wall(along, at_, way, from, to, 0, .14, C.greenDark, .03);
      for (let i = 0; i < (to - from) * 1.1; i++) { const u = from + .2 + rand() * (to - from - 1), y = .3 + Math.floor(rand() * 28) * .21; wall(along, at_, way, u, u + .44, y, y + .165, y > DADO ? [0xc06a50, 0xe6dccb, 0xc4b6a4][i % 3] : [0x4fa384, 0x357c64][i % 2], .012); }
    }
    wall(true, Z1, -1, a, b, GATE.h, Y, C.paint); wall(true, Z1, -1, a - .16, b + .16, GATE.h, GATE.h + .2, C.concrete, .05);
    inside(C.concrete, X0, X1, Y, Y + .04, Z0, Z1 + .03);
    const COLUMNS = [1, 2].map((i) => X0 + i * BAY), ROWS = [1, 2, 3].map((k) => Z1 - k * BAY);
    for (const x of COLUMNS) { inside(C.concrete, x - .2, x + .2, Y - .42, Y, Z0, Z1, -.025); wall(true, Z0, 1, x - .22, x + .22, 0, Y - .42, C.concrete, .12); }
    for (const z of ROWS) { inside(C.concrete, X0, X1, Y - .34, Y, z - .17, z + .17, -.025); for (const [at_, way] of [[X0, 1], [X1, -1]]) wall(false, at_, way, z - .22, z + .22, 0, Y - .34, C.concrete, .12); }
    // the pillars: square, on a foot, spreading out at the top to hold up the beams, with the marks of the boards they were cast in
    PILLARS.forEach(([x, z], i) => {
      kit.piece = FIRST + i; const R = THICK - .02, sq = (hex, r, y0, y1, ink = -.03) => inside(hex, x - r, x + r, y0, y1, z - r, z + r, ink);
      sq(C.concreteDark, R + .1, 0, .22); sq(C.concrete, R, .2, Y - .9); sq(C.concreteLight, R + .07, Y - .92, Y - .74); sq(C.concrete, R + .16, Y - .76, Y - .56); sq(C.concreteLight, R + .25, Y - .58, Y - .4);
      for (const y of [1.45, 2.7, 3.95]) sq(C.concreteDark, R + .006, y, y + .025, 0);
      kit.piece = 0;
    });
    // the windows, seen from in here: dark glass, with the dusk outside
    const pane = (m, h, w, shut) => { kit.light = 3.5; box(m, C.black, -w - .1, w + .1, -.1, h + .1, -.03, .05, 0); if (shut) box(m, C.shutter, -w, w, 0, h, .05, .06, 0); else for (const d of [-1, 1]) for (const k of h > 1.5 ? [0, 1] : [0]) { const H = h > 1.5 ? h / 2 : h; box(m, 0x39458f, d < 0 ? -w : .03, d < 0 ? -.03 : w, k * H + .04, (k + 1) * H - .04, .05, .058, 0); } box(m, C.concreteLight, -w - .16, w + .16, -.18, -.08, -.03, .14, 0); kit.light = 0; };
    for (const x of UPPER) pane(at(x, SILL, Z1, Math.PI), TALL, .5); LOWER.forEach((x, i) => pane(at(x, 1.65, Z1, Math.PI), .95, .52, !i)); for (const x of [-5, 0, 5]) pane(at(x, SILL, Z0), TALL, .5);
    kit.light = 3.5; { const m = at(DOOR, 0, Z1, Math.PI); box(m, C.dark, -.62, .62, 0, 2.36, -.03, .04, 0); box(m, C.red, -.5, .5, .04, 2.25, .04, .07, 0); for (const y of [.3, 1.25]) box(m, C.redDark, -.32, .32, y, y + .75, .07, .08, 0); box(m, C.metal, -.44, -.32, 1, 1.18, .07, .12, 0); }   // the red door
    for (const d of [-1, 1]) inside(C.metalDark, GATE.x + d * (GATE.w + .09) - .03, GATE.x + d * (GATE.w + .09) + .03, .03, GATE.h + .2, Z1 - .1, Z1 - .03); for (const d of [-1, 1]) inside(C.metalDark, GATE.x + d * (GATE.w + .09) - .03, GATE.x + d * (GATE.w + .09) + .03, GATE.h + .42, GATE.h + .48, Z1 - 3, Z1 - .35);   // the tracks the garage door runs in
    // a big tin lamp over the middle of every square
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const x = X0 + (i + .5) * BAY, z = Z1 - (k + .5) * BAY; box(null, INK, x - .014, x + .014, 4.95, Y, z - .014, z + .014, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.1, .46, .3, 12).translate(x, 4.82, z), C.greenDark, null, -.025); kit.light = 4.5; kit.ball(null, C.yellow, x, 4.67, z, .17, 0); kit.light = 0; }
  }

  // ---- the red door, down at the end ----
  {
    const m = put(front, DOOR, 0, 0), w = .5, h = 2.25;
    box(m, C.dark, -w - .14, w + .14, -.02, h + .14, 0, .05, .03); box(m, C.red, -w, w, .1, h, .05, .09, .015);
    for (const y of [.3, 1.25]) box(m, C.redDark, -.32, .32, y, y + .75, .09, .105, 0);
    box(m, C.metal, w - .2, w - .09, 1, 1.18, .09, .14, .01); box(m, C.grey, -w - .2, w + .2, -.4, .1, 0, .34, .03);
  }
  // somebody's been by with a spray can
  const spray = (hex, points, r = .028) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, .012))), points.length * 4, r, 4), hex, front);
  spray(C.tag, [[2.9, 1.95], [3.15, 2.05], [3.02, 1.7], [3.2, 1.8], [3.05, 1.4], [3.2, 1.5], [3, .95], [2.92, .7], [3.25, .75]]);
  spray(C.tag, [[4.6, 1.1], [4.7, 1.5], [4.85, 1.15], [5, 1.5], [5.1, 1.1], [5.3, 1.35], [5.2, 1.1], [5.45, 1.15]]);
  spray(C.tagDark, [[7.05, 1.9], [7.2, 1.65], [7.05, 1.45], [7.25, 1.3], [7.15, 1.05]].map(([x, y]) => [x - .12, y]));

  // ---- the roof: an old brick chimney, and a shed with a flue ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, FRONT, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .12, FRONT - .35, FRONT, 0);
  { const [a, b, c, d] = CHIMNEY; box(null, C.brick, a, b, ROOF, ROOF + 1.5, c, d, -.05); box(null, C.dark, a - .08, b + .08, ROOF + 1.5, ROOF + 1.7, c - .08, d + .08, -.04); }
  { const [a, b, c, d] = HUT; box(null, C.grey, a, b, ROOF, ROOF + 1.38, c, d, -.05); box(null, C.greyDark, a - .1, b + .1, ROOF + 1.38, ROOF + 1.5, c - .1, d + .1, -.04); }
  const pipe = (r, y0, y1, hex) => add(new THREE.CylinderGeometry(r, r, y1 - y0, 9).translate(.1, (y0 + y1) / 2, -1.6), hex, null, -.03);
  pipe(.16, ROOF, ROOF + 2.3, C.metalDark); pipe(.27, ROOF + 2.3, ROOF + 2.55, C.metal);
  const out = kit.finish();
  out.userData.rooms = SIDE.flatMap((z) => [-BAY, 0, BAY].map((x) => [x, 2.9 + PAVEMENT, z]));   // where the warehouse's light comes from, for lamplight.js
  return out;
}
