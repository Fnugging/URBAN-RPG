// ---------- Brownstone ----------
// A three-storey New York row house in red stone: a high stoop with green balustrades, a rounded bay window running up all three floors, triangular
// lintels and a heavy cornice. The look: PaRappa and Tomodachi Life's few, chunky, bold shapes; Mission Hill's flat clashing colours and thick dark
// outlines; Downtown's street grit. The top leans out over the street, but the windows and walls hang straight.
//
// An iron fence runs from its steps to the next house's. It stands on y = 0 with its front facing +z, and is exactly WIDTH wide. Its sides are flat and its bands and cornice run right to
// them at the same heights, so houses set WIDTH apart join into one continuous row.
// There are two more kinds, to the same measurements (`look`): `brown`, brown brick with sandstone trim and balustrades of dark iron, and `yellow`, in yellow brick, which is a sandy colour, with balustrades painted a rusty red.
// They've seen better days: odd bricks and patches of mending, faded doors with the paint flaking off, chips out of the stone, streaks under the sills and a little rust, different on each.
// The red and the yellow ones are the shabbier (`hard`): more of all that, and some balusters and fence bars gone, a basement window boarded up here and there, and the odd cracked pane taped over.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';

export const WIDTH = 7;
const HALF = WIDTH / 2, FRONT = 5, BACK = -5, DEEP = -1;   // DEEP: how far it goes into the ground, for uneven streets
const FLOOR = 1.6, EAVES = 11.7, TOP = 13.35;
const DOOR_X = -1.85;                                       // the stoop, the door and the windows over it
const BAY = { x: 1.45, back: 1.8, out: 1.1 };   // the bay's middle, half its width at the wall, how far it stands out
const ARC = (BAY.back ** 2 + BAY.out ** 2) / 2 / BAY.out, ARC_Z = BAY.out - ARC;   // it's part of a circle this big, with its middle this far out from the wall
const ARC_END = Math.asin(BAY.back / ARC), SIDE = 1.585;   // how far round it goes to each side (an angle), and how far round its side windows are (in metres)
const LEAN = .035;                                          // metres the front leans out for each metre up


const RED = {
  stone: 0xcb3b30, light: 0xe0654a, dark: 0x82203f, party: 0xa0303a, roof: 0x43365f, step: 0xe39a72, stepIn: 0xcf8763, riser: 0xa84638,
  green: 0x18cc5e, greenLight: 0x52f283, greenDark: 0x0a8f56, cream: 0xefdcae, sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff, gold: 0xffd021, door: 0xff4f9e, iron: IRON, ironLight: IRON_LIGHT, brick: [0xe0705a, 0x8e2a3a, 0xb8483a],
};

const BROWN = {
  ...RED, stone: 0x8e6040, light: 0xc89a68, dark: 0x5c3a2c, party: 0x6e4832, step: 0xe2bd8c, stepIn: 0xc49a6c, riser: 0x80563c,
  green: 0x38334e, greenLight: 0x504a6c, greenDark: 0x2a2640, door: 0xc23a34, brick: [0xa87650, 0x74492f, 0x9c5a3a],
};

const YELLOW = {
  ...RED, stone: 0xf8d668, light: 0xffeaa0, dark: 0xa8823c, party: 0xdcb85c, step: 0xfff2c8, stepIn: 0xe8d49c, riser: 0xc4a050,
  green: 0xa2432a, greenLight: 0xc4603a, greenDark: 0x682a22, brick: [0xffee9c, 0xc8a04c, 0xb4a878],   // (sandy, like London stock brick, and pale, as the dusk darkens it a good deal)
};
const LOOKS = { red: RED, brown: BROWN, yellow: YELLOW };

const ROWS = [[2.35, 2.05], [6.05, 1.75], [9.4, 1.4]];   // each floor's windowsill, and how tall its windows are

// What can be stood on and what's in the way (see solid.js), following the shapes below: walls, ledges, sills, lintels, steps, railings, posts, fence, roof.
const solid = () => {
  const list = [], out = (y) => LEAN * Math.max(0, y);   // how far the front leans out at a height
  const add = (x0, x1, z0, z1, top, bottom, end, frame) => list.push([x0, x1, z0, z1, top + PAVEMENT, bottom === undefined ? undefined : bottom + PAVEMENT, end === undefined ? undefined : end + PAVEMENT, frame]);
  const on = (a, r = ARC) => ({ x: BAY.x + r * Math.sin(a), z: FRONT + ARC_Z + r * Math.cos(a), turn: a }), n = 7, step = ARC_END / n;
  const faces = [{ ...on(0), w: 1.5 }, { ...on(-SIDE / ARC), w: .72 }, { ...on(SIDE / ARC), w: .72 }];
  const walls = Array.from({ length: n }, (_, i) => ({ ...on((i * 2 + 1 - n) * step, ARC * Math.cos(step)), wide: ARC * Math.sin(step), inner: i > 0 && i < n - 1 }));
  add(-HALF, HALF, BACK, FRONT, EAVES + 1);   // the house, up to its roof
  add(-HALF, HALF, FRONT, FRONT + .2, FLOOR);   // the ledge along the top of the basement
  const left = (f) => !f.inner && f.x < BAY.x && f.turn < 0 ? .4 : 0, right = (f) => !f.inner && f.turn > 0 && f.turn < 3 ? .4 : 0;   // the bay's side ledges run on into the wall, so that nobody is caught behind their ends
  for (const f of walls) { add(-f.wide, f.wide, -.8, 0, EAVES + 1, undefined, undefined, f); add(-f.wide - .08 - left(f), f.wide + .08 + right(f), -.2, .2, FLOOR, undefined, undefined, f); }
  const opening = (f, y, h, hood) => {
    const z = f.turn === Math.PI ? 0 : out(y), W = f.w / 2 + .2;
    add(-W - left(f), W + right(f), 0, z + .34, y, y - .2, undefined, f);
    if (hood) { const v = y + h + .14; add(-W - left(f), W + right(f), 0, z + .4, v + .12, v - .02, undefined, f); add(-W * .5 - left(f) * 2, W * .5 + right(f) * 2, 0, z + .4, v + .36, v, undefined, f); }
  };
  for (const [i, [y, h]] of ROWS.entries()) {
    for (const f of faces) opening(f, y, h, true);
    if (i) opening({ x: DOOR_X, z: FRONT, turn: 0, w: 1.3 }, y, h, true);
    for (const x of [-1.7, 1.7]) opening({ x, z: BACK, turn: Math.PI, w: 1.3 }, y, h);
  }
  for (const d of [-1, 1]) add(DOOR_X + d * .87 - .15, DOOR_X + d * .87 + .15, FRONT, FRONT + .27, FLOOR + 2.7);   // beside the door, and the lintel over it
  add(DOOR_X - 1.05, DOOR_X + 1.05, FRONT, FRONT + .48, FLOOR + 2.84, FLOOR + 2.7); add(DOOR_X - .5, DOOR_X + .5, FRONT, FRONT + .48, FLOOR + 3.08, FLOOR + 2.72);
  add(DOOR_X + 1.05, BAY.x - 1.3, FRONT, FRONT + .48, FLOOR + 2.84, FLOOR + 2.7);   // the gap from there to the bay, too narrow to fall into
  for (let k = 0; k < 6; k++) add(DOOR_X - .84, DOOR_X + .84, FRONT, FRONT + .91 + k * .37, FLOOR * (1 - k / 6));
  for (const d of [-1, 1]) {   // the handrails, level beside the landing and then sloping, and the ball-topped posts at their feet
    const x = DOOR_X + d * 1.04, z = FRONT + 3.16, high = FLOOR + 1.19;
    add(x - .2, x + .2, FRONT, FRONT + .75, high); add(x - .2, x + .2, FRONT + .75, FRONT + 3, high, undefined, high - 2.25 * FLOOR / 6 / .37);
    add(x - .29, x + .29, z - .29, z + .29, 1.58); add(x - .18, x + .18, z - .18, z + .18, 2.08);
  }
  const fence = FRONT + 3.16, gate = (DOOR_X * 2 + WIDTH) / 2;
  add(DOOR_X + 1.36, DOOR_X + WIDTH - 1.36, fence - .05, fence + .05, .97);
  for (const d of [-1, 1]) add(gate + d * .5 - .07, gate + d * .5 + .07, fence - .07, fence + .07, 1.24);
  // the cornice, and what stands on the roof
  const lip = FRONT + out(TOP);
  add(-HALF, HALF, lip - .4, lip + .8, TOP, EAVES + .85);
  for (const k of [0, 1, 2, 3]) { const w = 2.15 - k * .2; add(BAY.x - w, Math.min(HALF, BAY.x + w), lip, lip + 1 + k * .3, TOP, EAVES + .85); }   // (narrower the further out, round the bay)
  for (const x of [-3.12, 3.12]) { const z = FRONT + .42 + out(EAVES); add(x - .35, x + .35, z - .35, z + .35, EAVES + 1.96, EAVES + 1.3); add(x - .2, x + .2, z - .2, z + .2, EAVES + 2.56, EAVES + 1.9); }
  add(-HALF, HALF, BACK, BACK + .35, EAVES + 1.3);
  add(1.5, 2.9, -3.2, -2.3, EAVES + 2.7); add(1.35, 3.05, -3.35, -2.15, EAVES + 2.95, EAVES + 2.7);
  for (const x of [1.85, 2.55]) add(x - .2, x + .2, -2.95, -2.55, EAVES + 3.47, EAVES + 2.9);
  return list;
};
export const brownstoneSolid = solid();

export function brownstoneGeometry({ seed = 1, look = 'red', side: across = 0 } = {}) {   // side: 1 for one across the street, so that it's worn differently from its twin
  const C = { ...LOOKS[look] }, hard = look !== 'brown', yellow = look === 'yellow';
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  // How it has worn. It has its own chance, so that what lights up when doesn't depend on it
  let q = (seed * 104729 + 7 + across * 7717) % 2147483647; const luck = () => (q = q * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * luck(); luck();
  const fade = (hex, to, by) => new THREE.Color(hex).lerp(new THREE.Color(to), by).getHex();
  const ODD = yellow ? [0xfff0cc, 0x8e7c66, 0xd89c64, 0xa49a88] : hard ? [0xd8907a, 0x6e3048, 0xb0746c, 0x8c7080] : [0xc99474, 0x5c4450, 0xb4583e, 0x9c8c80], CHIP = yellow ? 0xa8875c : hard ? 0x8c5244 : 0x86624a, STREAK = yellow ? [0xc0a066, 0xccac72] : hard ? [0x7c2c36, 0x8c343a] : [0x6f4a38, 0x7a5442], FLAKE = 0xd2b8a0, RUST = yellow ? 0x54343a : hard ? 0xa85c34 : 0x96502f;
  if (hard) {
    const by = yellow ? between(.05, .28) : between(.3, .58), old = between(.35, .6), paint = between(.45, .7); for (const k of ['stone', 'light', 'dark']) C[k] = fade(C[k], yellow ? 0xc0ac74 : 0x7c5862, by); for (const k of ['step', 'stepIn']) C[k] = fade(C[k], yellow ? 0xc8b698 : 0x94786e, old);
    for (const k of ['green', 'greenLight', 'greenDark']) C[k] = fade(C[k], yellow ? 0x7c4c40 : 0x54705e, yellow ? paint * .3 : paint); C.cream = fade(C.cream, 0xa08c78, between(.35, .65)); C.door = fade(C.door, 0xa87c84, between(.35, .65));
  } else {
    const by = between(0, .3), old = between(.12, .34); for (const k of ['stone', 'light']) C[k] = fade(C[k], 0x7c6a68, by); for (const k of ['step', 'stepIn']) C[k] = fade(C[k], 0xa8937f, old);
    C.cream = fade(C.cream, 0xb09c86, between(.15, .45)); C.door = fade(C.door, 0xb8988c, between(.25, .55));
  }
  const some = (p, q) => luck() < (hard ? q : p);   // a chance, and the chance on a red one
  // Everything is drawn a pavement's height up, on its foundations, so that the steps start at the top of the pavement in front.
  // The front leans out, which fades to nothing at the back.
  let curved = false;   // true while drawing on the bay: x is then how far round it from its middle, and z how far out from its wall
  const kit = shapes({ half: HALF, bend(v) {
    if (curved) { const a = v.x / ARC, out = ARC + v.z; v.x = BAY.x + out * Math.sin(a); v.z = FRONT + ARC_Z + out * Math.cos(a); }
    v.z += LEAN * Math.max(0, v.y) * THREE.MathUtils.clamp((v.z - BACK) / (FRONT - BACK), 0, 1); v.y += PAVEMENT;
  } });
  const { add, at, cuts, box, slab, storey, ball } = kit;
  const onBay = (draw) => { curved = kit.proud = true; kit.fine = .5; draw(); curved = kit.proud = false; kit.fine = 0; };

  // a bite out of the edge of a stone: a is half as wide as it is, b how deep; up from a lower edge at y, or down from an upper one (way -1)
  const chip = (m, x, y, z, a, b, way = 1, hex = CHIP) => { const p = [[-a, 0], [a, 0], [a * between(.45, .8), b * between(.5, .8)], [a * between(-.1, .25), b], [-a * between(.3, .6), b * between(.4, .7)]].map(([u, v]) => [x + u, y + v * way]); slab(m, hex, way > 0 ? p : p.reverse(), z - .02, z + .007, 0); };
  const crack = (m, x, y, z, n, dx, dy) => { for (let i = 0; i < n; i++) { const u = x + dx * between(.4, 1.5) * (i % 2 ? -.55 : 1), v = y - dy * between(.7, 1.3), w = .016; slab(m, INK, [[u - w, v], [u + w, v], [x + w, y], [x - w, y]], z - .02, z + .006, 0); x = u; y = v; } };

  // The outline of the front, bay and all, standing `e` further out: what the bands and the cornice follow.
  function arc(e) {   // the bay's part of it, from right to left
    const R = ARC + e, end = Math.acos((e - ARC_Z) / R), right = Math.min(end, Math.asin(Math.min(1, (HALF - BAY.x) / R))), n = 18;
    return Array.from({ length: n + 1 }, (_, i) => { const a = right - (right + end) * i / n; return [BAY.x + R * Math.sin(a), FRONT + ARC_Z + R * Math.cos(a)]; });
  }
  function plan(e, inner = .4) {
    return [[-HALF, FRONT - inner], [HALF, FRONT - inner], [HALF, FRONT + e], ...arc(e), [-HALF, FRONT + e]].filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-3);
  }
  // a course of stone right round the front, with a line above and below it
  const shy = (list) => list.map(([x, z]) => [THREE.MathUtils.clamp(x, .006 - HALF, HALF - .006), z]);   // just short of the sides
  function band(hex, e, y0, y1, ink = 0) { storey(INK, shy(plan(e - .05)), y0 - .05, y1 + .05); storey(hex, plan(e), y0, y1, ink); }
  // The bay's three windows, each in a frame with its own middle at x = 0 and z pointing out.
  const bayFaces = [[0, 1.5], [-SIDE, .72], [SIDE, .72]].map(([x, w]) => ({ m: (y) => at(x, y, 0), w }));

  // ---- the walls ----
  box(null, C.party, -HALF, HALF, DEEP, EAVES + .9, BACK, FRONT - .4);
  storey(C.dark, plan(.1), DEEP, FLOOR - .25, -.06);         // the basement, in darker stone
  storey(C.stone, plan(0), FLOOR - .25, EAVES + .5, -.06);
  for (const [e, y0, y1] of [[.1, DEEP, FLOOR - .25], [0, FLOOR, EAVES]]) for (const [x, z] of [arc(e)[0], arc(e)[18]])   // the bay's corners
    if (x < HALF - .01) add(new THREE.CylinderGeometry(.035, .035, y1 - y0, 5, cuts(y1 - y0)).translate(x, (y0 + y1) / 2, z), INK);
  band(C.step, .2, FLOOR - .25, FLOOR);   // along the top of the basement; the wall above it is one plain sheet
  // a plain strip of lighter stone up each edge
  for (const [x, w] of [[-HALF + .13, .26], [HALF - .07, .14]]) box(at(x, 0, FRONT), C.light, -w / 2, w / 2, FLOOR, EAVES, 0, .07, .03);
  kit.proud = true;
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {   // patches of bare brick on the side walls
    const y = 1.2 + rand() * 9.6, z = -4 + rand() * 7.4;
    for (const [u, k, w] of [[0, 0, .62], [.34, 1, .55], [-.18, 2, .5], [.5, 2, .4]]) if (rand() < .8) box(at(side * HALF, y + k * .3, z + u, side * Math.PI / 2), k % 2 ? C.stone : C.dark, -w / 2, w / 2, 0, .24, 0, .04, .025);
  }
  kit.proud = false;

  {   // bricks showing here and there on the front, in courses, wherever there's no window or door
    const holes = (x, w, list) => (u, y) => list.some(([a, h]) => Math.abs(u - x) < w && y > a - .4 && y < a + h + .68), course = .21, long = .46;
    const patch = (x0, x1) => ({ x: between(x0, x1), y: between(2.4, 10.6), w: between(.55, hard ? 1.3 : 1), h: between(.45, hard ? 1.2 : .95), hex: ODD[Math.floor(luck() * 4)] });
    const lay = (x0, x1, blocked, m, mends) => { for (let k = 1; FLOOR + k * course < EAVES - .3; k++) for (let x = x0 + (k % 2) * long / 2; x + long <= x1; x += long) { const y = FLOOR + k * course, u = x + long / 2, pick = rand(), odd = luck(), mend = mends.find((p) => ((u - p.x) / p.w) ** 2 + ((y - p.y) / p.h) ** 2 < 1); if ((pick < .3 || mend && odd < .85) && !blocked.some((f) => f(u, y))) box(m, mend && odd < .85 ? fade(mend.hex, C.stone, (odd * 7 % 1) * .35) : odd > .8 ? ODD[Math.floor(odd * 1000) % 4] : C.brick[Math.floor(pick * 10)], x + .02, x + long - .02, y, y + course - .035, 0, .022, 0); } };
    lay(-3.2, -.45, [holes(DOOR_X, 1.12, ROWS.slice(1)), holes(DOOR_X, 1.3, [[FLOOR, 2.7]])], at(0, 0, FRONT), Array.from({ length: hard ? 4 : 2 }, () => patch(-3, -.6)));
    onBay(() => lay(-2.1, 2.1, [holes(0, 1.1, ROWS), holes(-SIDE, .7, ROWS), holes(SIDE, .7, ROWS)], at(0, 0, 0), Array.from({ length: hard ? 5 : 2 }, () => patch(-2, 2))));
    crack(at(0, 0, FRONT), between(-.75, -.6), between(6, 11), .012, 5, .12, .24);
    if (hard) crack(at(0, 0, FRONT), between(-3, -2.85), between(4.5, 11), .012, 6, .11, .22);
  }

  // ---- lintels: a broad, low triangle with a sunken panel, on a bar, both as wide as the sill below ----
  function lintel(m, w) {
    const W = w / 2 + .2, LOW = .12, HIGH = .5, RIM = .055, s = (HIGH - LOW) / W, q = Math.hypot(1, s) * RIM, inner = W - (RIM + q) / s;
    const rim = new THREE.Shape([[-W, LOW], [W, LOW], [0, HIGH]].map(([x, y]) => new THREE.Vector2(x, y)));
    rim.holes.push(new THREE.Path([[-inner, LOW + RIM], [0, HIGH - q], [inner, LOW + RIM]].map(([x, y]) => new THREE.Vector2(x, y))));
    add(new THREE.ExtrudeGeometry(rim, { depth: .3, bevelEnabled: false }), C.step, m, .025);
    slab(m, C.stepIn, [[-W * .9, LOW], [W * .9, LOW], [0, HIGH - .04]], 0, .24, 0);
    box(m, C.dark, -W, W, -.02, .12, 0, .34);
    if (some(.4, .65)) { const d = luck() < .5 ? -1 : 1, a = W * between(.25, .5), b = a + between(.12, .24), up = (x) => HIGH - s * x + .012, p = [[d * a, up(a)], [d * (a * .4 + b * .6), up(b) - .075], [d * b, up(b)]]; slab(m, CHIP, d > 0 ? p.reverse() : p, .28, .308, 0); }
  }

  // ---- windows: chunky dark sashes in a cream surround, flat blue glass with a cartoon shine ----
  function windowAt(m, w, h, { hood = true, sill = true, bars = w > 1, share = null } = {}) {
    const x = w / 2, f = Math.min(.13, w * .14);
    box(m, C.cream, -x - .13, x + .13, -.02, h + .12, 0, .06, .05);
    let own = .02 + .96 * rand();   // which window this is: it lights up in its own time,
    if (share) own = share.own ??= own;   // or along with the others that share its room
    kit.light = 1 + own; box(m, C.glass, -x, x, 0, h, 0, .08, 0);
    const g = Math.min(w * .3, .4), y = h * .12;   // the shine: one slanting stroke
    kit.light = 2 + own; slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.35, y + h * .26], [-x * .75 + g * .8, y + h * .26]], 0, .088, 0);
    kit.light = 0; box(m, C.sash, -x, -x + f, 0, h, .1, .17, .03); box(m, C.sash, x - f, x, 0, h, .1, .17, .03);
    box(m, C.sash, -x + f, x - f, 0, f, .1, .165, .03); box(m, C.sash, -x + f, x - f, h - f, h, .1, .165, .03);
    box(m, C.sash, -x + f, x - f, h * .5 - f / 2, h * .5 + f / 2, .1, .19, .03);
    if (bars) box(m, C.sash, -f * .35, f * .35, f, h - f, .1, .14, .02);
    if (sill) {
      box(m, C.step, -x - .2, x + .2, -.2, 0, 0, .34);
      {
        if (some(.65, .9)) chip(m, between(-x, x), -.2, .34, between(.07, .15), between(.07, .13)); if (some(.4, .7)) chip(m, between(-x, x), 0, .34, between(.06, .12), between(.05, .1), -1);
        for (const d of [-1, 1]) if (some(.6, .9)) { const u = d * (x + between(-.05, .1)), long = between(.35, hard ? 1.25 : .95), w = between(.045, .09); slab(m, STREAK[luck() < .5 ? 0 : 1], [[u - w * .3, -.2 - long], [u + w * .3, -.2 - long * .94], [u + w, -.22], [u - w, -.22]], 0, .028, 0); }   // where the rain runs off it
      }
    }
    if (hard && sill && luck() < .1) {   // a cracked pane, taped over
      const d = luck() < .5 ? -1 : 1, a = bars ? f * .35 : -x + f, b = x - f, y0 = f, y1 = h * .5 - f / 2, w = .035;
      for (const e of [-1, 1]) slab(m, 0xcdbf9a, [[a, y0 - w], [b, y1 - w], [b, y1 + w], [a, y0 + w]].map(([u, v]) => [(bars ? d : 1) * u, e > 0 ? v : y0 + y1 - v])[e * (bars ? d : 1) > 0 ? 'slice' : 'reverse'](), .08, .1, 0);
    }
    if (hood) lintel(new THREE.Matrix4().multiplyMatrices(m, at(0, h + .14, 0)), w);
  }
  for (const [i, [y, h]] of ROWS.entries()) {
    const room = {}; onBay(() => { for (const f of bayFaces) windowAt(f.m(y), f.w, h, { share: room }); });   // a bay is one room, so its panes light up together
    if (i) windowAt(at(DOOR_X, y, FRONT), 1.3, h);
  }
  onBay(() => {   // the basement's
    windowAt(at(0, .35, .1), 1.3, .72, { hood: false, sill: false });
    if (hard && luck() < .45) for (const [y, a] of [[.1, .05], [.36, -.07], [.61, .03]]) box(at(0, .35 + y, .1).multiply(new THREE.Matrix4().makeRotationZ(a * between(.5, 1.3))), [0xa88060, 0x94704f, 0x86624a][Math.floor(luck() * 3)], -.8, .8, -.1, .1, .19, .23, .02);   // boarded up
  });
  for (const [y, h] of ROWS) for (const x of [-1.7, 1.7]) windowAt(at(x, y, BACK, Math.PI), 1.3, h, { hood: false });   // plain ones at the back

  // ---- the front door ----
  {
    const m = at(DOOR_X, FLOOR, FRONT), paint = C.door, w = .66, h = 2.05;
    box(m, C.dark, -.98, .98, 0, 2.72, 0, .08);
    for (const side of [-1, 1]) {   // pilasters
      box(m, C.light, side * .87 - .13, side * .87 + .13, 0, 2.7, 0, .24);
      box(m, C.step, side * .87 - .18, side * .87 + .18, 0, .3, 0, .3);
    }
    box(m, paint, -w, w, 0, h, .08, .14);
    const deep = new THREE.Color(paint).multiplyScalar(.6).getHex();
    for (const side of [-1, 1]) { box(m, deep, side * .31 - .22, side * .31 + .22, .22, .85, .14, .17, .025); box(m, C.glass, side * .31 - .22, side * .31 + .22, 1.05, 1.85, .14, .17, .025); }
    box(m, INK, -.025, .025, 0, h, .08, .18, 0);
    for (const side of [-1, 1]) ball(m, C.gold, side * .12, .98, .2, .08);
    box(m, C.cream, -w - .06, w + .06, h, h + .12, .08, .2);
    kit.light = 4.5; box(m, C.shine, -w, w, h + .12, 2.6, 0, .1, 0); kit.light = 0;   // the hall light over the door, always on
    for (const x of [-.24, .24]) box(m, C.cream, x - .04, x + .04, h + .12, 2.6, .1, .15, .025);
    lintel(at(DOOR_X, FLOOR + 2.72, FRONT), 1.7);
    {   // paint flaking off the door, most of it low down, and chipped pilasters
      for (let i = 0; i < (hard ? 9 : 5); i++) { const d = luck() < .5 ? -1 : 1, low = i < (hard ? 6 : 3); chip(m, d * (low ? between(.12, .55) : between(.56, .6)), low ? .015 : between(.9, 1.8), .14, low ? between(.06, .13) : .035, low ? between(.07, .17) : between(.1, .2), 1, FLAKE); }
      for (const side of [-1, 1]) { if (luck() < .8) chip(m, side * .87 + between(-.06, .06), .3, .3, .07, between(.06, .12), -1); if (luck() < .5) chip(m, side * .87, between(.9, 2.2), .24, .05, .09); }
    }
  }

  // ---- the stoop, and its balustrades: green, or dark iron ----
  {
    const N = 6, RISE = FLOOR / N, RUN = .37, LAND = .85, INNER = .84, CHEEK = .4, m = at(DOOR_X, 0, FRONT), foot = LAND + (N - 1) * RUN;
    for (let k = 0; k < N; k++) {   // k = 0 is the landing
      const y = FLOOR - k * RISE, z = LAND + k * RUN;
      box(m, C.riser, -INNER, INNER, DEEP, y - .09, 0, z, 0);
      box(m, INK, -INNER, INNER, y - .13, y - .09, 0, z + .045, 0);
      box(m, C.step, -INNER, INNER, y - .09, y, 0, z + .06, 0);
      if (some(.75, .95)) { const x = between(-.7, .7), a = between(.06, .16); chip(m, x, y + .003, z + .06, a, .085, -1); box(m, CHIP, x - a * .8, x + a * .7, y - .02, y + .004, z - .02, z + .062, 0); }   // worn along its edge
    }
    const slope = (z) => FLOOR + .14 - Math.max(0, z - LAND + .1) * RISE / RUN;   // the top of the side walls
    const side = new THREE.Matrix4(), end = foot + .3;
    for (const d of [-1, 1]) {
      const x = d * (INNER + CHEEK / 2);
      // the wall beside the steps: its outline is drawn looking along x
      side.makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + CHEEK / 2, 0, FRONT);
      slab(side, C.stone, [[0, DEEP], [end, DEEP], [end, slope(end)], [LAND - .1, slope(0)], [0, slope(0)]], 0, CHEEK, -.05);
      side.makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + .216, 0, FRONT);
      slab(side, C.greenDark, [[0, slope(0)], [LAND - .1, slope(0)], [end, slope(end)], [end, slope(end) + .12], [LAND - .1, slope(0) + .12], [0, slope(0) + .12]], 0, .432, -.04);
      const H = .86;   // from the wall's top to the handrail
      side.makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + .153, 0, FRONT);
      slab(side, C.green, [[0, slope(0) + H], [LAND - .1, slope(0) + H], [end, slope(end) + H], [end, slope(end) + H + .19], [LAND - .1, slope(0) + H + .19], [0, slope(0) + H + .19]], 0, .306, -.045);
      const fat = [[.07, 0], [.13, .04], [.07, .12], [.155, .3], [.13, .42], [.06, .56], [.06, .62], [.12, .7], [.12, .8]].map(([r, y]) => new THREE.Vector2(r * .9, y));
      for (let z = .2; z < end - .15; z += .335) if (!hard || luck() > .16) add(new THREE.LatheGeometry(fat, 8).translate(x, slope(z) + .08, z), C.greenLight, m, -.03);
      // the big post at the foot of the stairs
      const p = end + .16;
      box(m, C.greenDark, x - .288, x + .288, DEEP, .3, p - .288, p + .288, -.045);
      box(m, C.green, x - .216, x + .216, .3, 1.42, p - .216, p + .216, -.045);
      box(m, C.greenLight, x - .126, x + .126, .52, 1.2, p + .216, p + .246, .03);
      box(m, C.greenDark, x - .297, x + .297, 1.42, 1.58, p - .297, p + .297, -.045);
      ball(m, C.greenLight, x, 1.82, p, .288, -.05);
      { chip(m, x + between(-.08, .08), .3, p + .216, between(.07, .12), between(.1, .2), 1, RUST); if (luck() < .6) chip(m, x + between(-.12, .12), 1.42, p + .216, .05, between(.08, .16), -1, RUST); }
    }
  }

  // ---- the cornice ----
  storey(C.dark, plan(.14), EAVES, EAVES + .85, -.05);
  band(C.light, .24, EAVES - .02, EAVES + .16);
  const bracket = (m) => {
    slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(.13, 0, 0)), C.step, [[0, 0], [.24, .02], [.36, .2], [.4, .42], [.62, .55], [.62, .72], [0, .72]], 0, .26, -.035);
  };
  for (const x of [-2.9, -1.0]) bracket(at(x, EAVES + .14, FRONT));
  onBay(() => { for (const x of [-.92, .92]) bracket(at(x, EAVES + .14, 0)); });
  band(C.light, .62, EAVES + .85, EAVES + 1.12);
  band(C.stone, .8, EAVES + 1.12, EAVES + 1.42, -.06);
  storey(C.dark, plan(.66), EAVES + 1.42, TOP, -.06);

  for (const [y, z] of [[EAVES + .85, .62], [EAVES + 1.12, .8]]) for (let i = 0; i < (hard ? 3 : 2); i++) if (some(.75, .9)) chip(at(0, 0, FRONT), between(-3.2, -.9), y, z, between(.08, .17), between(.08, .15));
  for (const x of [-3.12, 3.12]) {   // ball-topped posts at the ends of it
    box(at(x, EAVES + 1.3, FRONT + .42), C.cream, -.27, .27, 0, .5, -.27, .27, -.05);
    box(at(x, EAVES + 1.8, FRONT + .42), C.step, -.35, .35, 0, .16, -.35, .35, -.05);
    ball(at(x, EAVES + 2.24, FRONT + .42), C.greenLight, 0, 0, 0, .34, -.05);
  }

  // ---- the roof ----
  box(null, C.roof, -HALF, HALF, EAVES + .9, EAVES + 1, BACK, FRONT - .4, 0);
  box(null, C.dark, -HALF, HALF, EAVES + 1, EAVES + 1.3, BACK, BACK + .35);
  box(null, C.stone, 1.5, 2.9, EAVES + 1, EAVES + 2.7, -3.2, -2.3);   // chimney
  box(null, C.light, 1.35, 3.05, EAVES + 2.7, EAVES + 2.95, -3.35, -2.15);
  for (const x of [1.85, 2.55]) add(new THREE.CylinderGeometry(.2, .26, .55, 10).translate(x, EAVES + 3.2, -2.75), C.step, null, -.05);

  // ---- the iron fence, from these steps to the next house's (a little past this one's side), with a gate half way ----
  {
    kit.proud = true;
    const z = FRONT + 3.16, from = DOOR_X + 1.36, to = WIDTH + DOOR_X - 1.36, gate = (from + to) / 2, G = .5;   // (gate: the middle of it; G: half its width)
    const m = at(0, 0, z), rail = (x0, x1, y) => box(m, C.iron, x0, x1, y, y + .055, -.03, .03, -.012);
    const bar = (x, top) => {
      add(new THREE.CylinderGeometry(.021, .021, top + .1, 5).translate(x, top / 2 - .05, 0), C.iron, m);
      add(new THREE.ConeGeometry(.05, .15, 4).translate(x, top + .07, 0), C.ironLight, m);   // a spear point
    };
    for (const [x0, x1] of [[from - .1, gate - G], [gate + G, to + .1]]) { rail(x0, x1, .1); rail(x0, x1, .72); }
    for (let x = from + .1; x < to; x += .2) if (Math.abs(x - gate) > G + .06 && (!hard || luck() > .12)) bar(x, .82);
    for (const side of [-1, 1]) {   // gateposts
      const x = gate + side * G;
      box(m, C.iron, x - .05, x + .05, -.2, 1.06, -.05, .05, -.02);
      box(m, C.ironLight, x - .075, x + .075, 1.06, 1.11, -.075, .075, -.015);
      ball(m, C.ironLight, x, 1.19, 0, .085, -.02);
    }
    // the gate: bars under an arch
    const g = G - .08, arch = (x) => .74 + .24 * Math.cos(x / g * Math.PI / 2);
    rail(gate - g, gate + g, .1); rail(gate - g, gate + g, .5);
    for (const side of [-1, 1]) box(m, C.iron, gate + side * g - .025, gate + side * g + .025, .1, .8, -.03, .03, -.012);
    for (let i = 0; i < 8; i++) {
      const x0 = -g + i * g / 4, x1 = x0 + g / 4, y0 = arch(x0), y1 = arch(x1);
      slab(m, C.iron, [[gate + x0, y0], [gate + x1, y1], [gate + x1, y1 + .055], [gate + x0, y0 + .055]], -.03, .03, 0);
    }
    for (const x of [-.26, -.13, 0, .13, .26]) add(new THREE.CylinderGeometry(.018, .018, arch(x) - .1, 5).translate(gate + x, (arch(x) + .1) / 2, 0), C.iron, m);
    box(m, C.ironLight, gate + g - .12, gate + g + .02, .58, .66, -.05, .05, -.012);   // the latch
    kit.proud = false;
  }

  return kit.finish();
}

// ---- A short wall of the same brown brick, capped with sandstone and with a pier at each end: along x, to close off the end of a row ----
const SPAN = 2, LOW_WALL = 1.05;   // half its length, and how high its brick is
export const yardWallSolid = [[-SPAN, SPAN, -.2, .2, LOW_WALL + .14 + PAVEMENT], ...[-1, 1].map((d) => [d * SPAN - .27, d * SPAN + .27, -.27, .27, LOW_WALL + .4 + PAVEMENT])];
export function yardWallGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647; rand();
  const C = BROWN, kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { at, box } = kit, m = at(0, 0, 0);
  box(m, C.stone, -SPAN, SPAN, DEEP, LOW_WALL, -.14, .14, -.03);
  for (const face of [0, 1]) for (let k = 0; k < 4; k++) for (let x = -1.7 + k % 2 * .23; x + .46 < 1.75; x += .46) {   // bricks showing here and there
    const pick = rand(), y = .16 + k * .21; if (pick < .4) box(at(0, 0, 0, face * Math.PI), C.brick[Math.floor(pick * 7.4)], x + .02, x + .44, y, y + .175, .14, .162, 0);
  }
  box(m, C.step, -SPAN, SPAN, LOW_WALL, LOW_WALL + .14, -.2, .2, -.035);
  for (const x of [-SPAN, SPAN]) {
    box(m, C.dark, x - .24, x + .24, DEEP, .2, -.24, .24, -.035); box(m, C.stone, x - .2, x + .2, .2, LOW_WALL + .22, -.2, .2, -.035);
    box(m, C.step, x - .27, x + .27, LOW_WALL + .22, LOW_WALL + .4, -.27, .27, -.035);
  }
  return kit.finish();
}
