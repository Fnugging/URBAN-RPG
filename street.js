// ---------- The street: sidewalk, manhole cover and lamp ----------
import * as THREE from './vendor/three.module.js';
import { shapes, lettering, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';

const SLATE = [0x5b7da8, 0x53749e, 0x6486b1, 0x4c6c95], JOINT = 0x2a3860, CURB = 0x7b9bc4, CURB_FACE = 0x4f6f9b;

// ---- Sidewalk ----
// A 7 m stretch of slate-blue slabs, z -3.65 (under the houses) to 3.65, where its curb drops to the road. With an odd seed, a
// storm drain opens in the curb's upright face: give neighbours odd and even ones by turns, or there are too many.
// NARROW: where the back of a narrow one is, two slabs deep instead of four: for blocks with nothing built on them yet, where no stoops or steps cover the other two.
const NARROW = -.175;
export const sidewalkNarrowSolid = [[-3.5, 3.5, NARROW, 3.65, PAVEMENT]];
export const sidewalkSolid = [[-3.5, 3.5, -3.65, 3.65, PAVEMENT]], lampSolid = [   // the lamp's stepped base, its column, the ring half way, and the arm and bell over the street
  [-.3, .3, -.3, .3, .46], [-.19, .19, -.19, .19, 1.08], [-.1, .1, -.1, .1, 6.32], [-.2, .2, -.2, .2, 5.41, 5.15], [-.07, .07, -.06, .14, 6.6, 6.1], [-.07, .07, .14, .7, 6.8, 6.1], [-.07, .07, .7, .9, 6.6, 5.9],
  [-.22, .22, .62, 1.06, 5.76, 5.42], [-.13, .13, .71, .97, 6, 5.42],
];
// With a curb cut, its -x end has a curb too, and a ramp down through it with flared sides. CUT: where that starts along x, how far it and its flares reach along z, and how low it goes.
const CUT = { x: -1.9, z0: .4, z1: 2.2, out0: -.15, out1: 2.75, low: .1 };
export const sidewalkCutSolid = [[CUT.x, 3.5, -3.65, 3.65, PAVEMENT], [-3.5, CUT.x, -3.65, .12, PAVEMENT], [-3.5, CUT.x, 2.48, 3.65, PAVEMENT], [-1.18, 1.18, 0, 3.5 + CUT.x, CUT.low, undefined, PAVEMENT, { x: -3.5, z: 1.3, turn: Math.PI / 2 }]];
export function sidewalkGeometry({ seed = 1, cut = false, wear = .3, narrow = false } = {}) {   // wear: over .5, its slabs are cracked and mended
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: 3.5 }), { box, at, add } = kit, m = at(0, 0, 0), H = PAVEMENT, BACK = -3.65, EDGE = 3.3, FACE = 3.65, COLS = 4, ROWS = 4;
  const lay = (hex, x0, x1, y0, y1, z0, z1) => {   // a box, less whatever of it is where the cut goes
    if (!cut || x0 >= CUT.x || z1 <= CUT.out0 || z0 >= CUT.out1) return box(m, hex, x0, x1, y0, y1, z0, z1, 0);
    const end = Math.min(x1, CUT.x);
    if (x1 > CUT.x + .05) box(m, hex, CUT.x, x1, y0, y1, z0, z1, 0);
    if (z0 < CUT.out0 - .05) box(m, hex, x0, end, y0, y1, z0, CUT.out0, 0);
    if (z1 > CUT.out1 + .05) box(m, hex, x0, end, y0, y1, CUT.out1, z1, 0);
  };
  const FIRST = narrow ? 2 : 0;   // (its first row of slabs)
  const LOWEST = narrow ? -.12 : -1;   // (there may be stairs going down right under a narrow one: see subway.js)
  lay(JOINT, -3.5, 3.5, LOWEST, H - .02, narrow ? NARROW : BACK, EDGE);
  const w = 7 / COLS, d = (EDGE - BACK) / ROWS, gap = .025;
  for (let i = 0; i < COLS; i++) for (let k = FIRST; k < ROWS; k++) {
    const x = -3.5 + i * w, z = BACK + k * d;
    lay(SLATE[Math.floor(rand() * SLATE.length)], x + gap, x + w - gap, H - .1, H - rand() * .008, z + gap, z + d - gap);
  }
  if (wear > .5 && !cut) {
    let q = (seed * 104729 + 7) % 2147483647; const luck = () => (q = q * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * luck(); luck();
    const flat = (hex, p, y) => { const at = []; for (let i = 1; i < p.length - 1; i++) for (const [x, z] of [p[0], p[i + 1], p[i]]) at.push(x, y, z); add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), hex, m, 0); };   // (its corners go round by way of +x, then +z)
    const much = (wear - .5) * 2, TAR = 0x3a4468;
    for (let i = 0; i < COLS; i++) for (let k = FIRST; k < ROWS; k++) {
      const x0 = -3.5 + i * w + gap, z0 = BACK + k * d + gap, x1 = x0 + w - gap * 2, z1 = z0 + d - gap * 2, pick = luck() / much;
      if (pick < .14) flat(TAR, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H + .003);   // one filled in with tar
      else if (pick < .26) flat(0x8a93a8, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H + .003);   // or relaid in plain cement
      else if (pick < .8) {   // cracked right across, with a smaller crack off that
        const n = 5, u = between(.25, .75), v = between(.25, .75), pts = Array.from({ length: n + 1 }, (_, j) => [x0 + (x1 - x0) * (u + (v - u) * j / n) + (j % n ? between(-.14, .14) : 0), z0 + (z1 - z0) * j / n]);
        const line = (list, a) => list.slice(1).forEach(([x, z], j) => { const [px, pz] = list[j], b = a * (j % 2 ? .6 : 1); flat(JOINT, [[px - b, pz], [px + b, pz], [x + b, z], [x - b, z]], H + .004); });
        line(pts, .022); const [bx, bz] = pts[2], way = luck() < .5 ? -1 : 1; line([[bx, bz], [bx + way * .22, bz + .16], [bx + way * .34, bz + .4]], .014);
      }
      if (luck() < .45 * much) { const a = between(.16, .42), b = between(.14, .36), l = luck() < .5; flat(JOINT, l ? [[x0, z0], [x0 + a, z0], [x0 + a * .45, z0 + b * .6], [x0, z0 + b]] : [[x1 - a, z0], [x1, z0], [x1, z0 + b], [x1 - a * .4, z0 + b * .55]], H + .004); }   // a corner gone
    }
  }
  // the curb, in two long stones, with the drain (if any) let into one of them
  const X = 1.75, W = .62;   // the drain's middle, and half its width
  const drain = seed % 2 === 1;
  for (const [x0, x1] of drain ? [[-3.5, -gap], [0, X - W], [X + W, 3.5]] : [[-3.5, -gap], [0, 3.5]]) {
    box(m, CURB_FACE, x0, x1, LOWEST, H - .05, EDGE + gap, FACE, 0);
    box(m, CURB, x0, x1, H - .05, H + .015, EDGE + gap, FACE + .02, 0);
  }
  box(m, INK, -3.5, 3.5, -.02, .012, FACE - .1, FACE + .03, 0);   // the line where it meets the road
  if (wear > .5 && !cut) for (const x of [-2.6, -1.1, .55, 2.9]) if ((seed * 13 + Math.round(x * 10)) % 3) { const a = .1 + (seed * 7 + Math.round(x * 10) + 40) % 5 * .03; box(m, JOINT, x - a, x + a, H - .06, H + .019, FACE - .07, FACE + .024, 0); }   // chips out of the curb
  if (drain) {
    const front = at(X, 0, FACE);
    box(front, INK, -W, W, -1, H - .05, -.3, -.12, 0);                                      // the dark inside
    box(front, IRON, -W, W, H - .05, H + .035, -.35 + gap, .045, .02);                      // an iron lintel over it
    box(front, IRON, -W, W, -.6, .035, -.15, .035, 0);                                      // and a sill
    for (const side of [-1, 1]) box(front, IRON, side * (W - .035) - .035, side * (W - .035) + .035, 0, H, -.12, .04, 0);
    for (let i = -2; i <= 2; i++) box(front, IRON_LIGHT, i * .19 - .022, i * .19 + .022, .03, H - .05, -.03, .015, 0);
    for (let i = -3; i <= 3; i++) box(front, IRON_LIGHT, i * .16 - .03, i * .16 + .03, H + .035, H + .05, -.26, -.04, 0);   // treads on top
  }
  if (cut) {
    const { x: T, z0, z1, out0, out1, low } = CUT, E = -3.5, flat = (hex, ...p) => {   // a flat shape through these corners, facing up (or out along -x)
      const at = []; for (let i = 1; i < p.length - 1; i++) at.push(...p[0], ...p[i], ...p[i + 1]);
      add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), hex, m, 0);
    };
    for (const [a, b] of [[BACK, out0], [out1, FACE + .02]]) { box(m, CURB_FACE, E - .012, E + .35, -1, H - .05, a, b, 0); box(m, CURB, E - .02, E + .35, H - .05, H + .015, a, b, 0); }
    box(m, INK, E - .03, E + .1, -.02, low - .015, BACK, FACE + .03, 0);
    flat(CURB, [E, low, z0], [E, low, z1], [T, H, z1], [T, H, z0]);
    flat(SLATE[3], [E, H, out0], [E, low, z0], [T, H, z0]); flat(SLATE[3], [E, low, z1], [E, H, out1], [T, H, z1]);
    flat(SLATE[0], [E, H, out0], [T, H, z0], [T, H, out0]); flat(SLATE[0], [E, H, out1], [T, H, out1], [T, H, z1]);
    flat(CURB_FACE, [E, -1, out0], [E, -1, out1], [E, H, out1], [E, low, z1], [E, low, z0], [E, H, out0]);
    // the joints round the ramp
    const run = T - E, tilt = Math.atan2(H - low, run), slope = new THREE.Matrix4().makeRotationZ(tilt).setPosition(E, low, 0), long = Math.hypot(run, H - low);
    for (const z of [z0, z1]) box(slope, JOINT, 0, long, -.02, .008, z - .022, z + .022, 0);
    box(m, JOINT, T - .022, T + .022, H - .05, H + .004, out0, out1, 0);
  }
  return kit.finish();
}

// ---- Sidewalk end ----
// Fills in between the end of a sidewalk and a wall across the street: a narrow piece, with the same curb, that also goes back all along the side of the last house.
const END = 1.225, END_BACK = -13.2;
// The short one is no deeper than a sidewalk, and just long enough to bring the dead end of Carp Street to the length of the block before it.
const SHORT = 1.675;
export const sidewalkEndSolid = [[-END, END, END_BACK, 3.65, PAVEMENT]], sidewalkShortSolid = [[-SHORT, SHORT, -3.65, 3.65, PAVEMENT]];
export const sidewalkShortGeometry = ({ seed = 1 } = {}) => sidewalkEndGeometry({ seed, half: SHORT, back: -3.65 });
export function sidewalkEndGeometry({ seed = 1, half: END = 1.225, back: END_BACK = -13.2 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647; rand();
  const kit = shapes(), { box, at } = kit, m = at(0, 0, 0), H = PAVEMENT, EDGE = 3.3, FACE = 3.65, d = 6.95 / 4, gap = .025;
  box(m, JOINT, -END, END, -1, H - .02, END_BACK, EDGE, 0);
  for (let z = EDGE; z > END_BACK + .1; z -= d) for (const x of [-END, 0]) box(m, SLATE[Math.floor(rand() * SLATE.length)], x + gap, x + END - gap, H - .1, H - rand() * .008, Math.max(END_BACK, z - d) + gap, z - gap, 0);
  box(m, CURB_FACE, -END, END, -1, H - .05, EDGE + gap, FACE, 0); box(m, CURB, -END, END, H - .05, H + .015, EDGE + gap, FACE + .02, 0);
  box(m, INK, -END, END, -.02, .012, FACE - .1, FACE + .03, 0);
  return kit.finish();
}

// ---- Paving round a subway entrance ----
// Fills an empty lot beside the stairs on a corner, from the back of the narrow sidewalk (at -x) to the back of the house next door, and on round behind the railings, with slabs in line with the sidewalk's.
// LOT: its sides, and the corner at -x, -z that's left out for the stairs. The lines between its slabs along z are the sidewalk's.
// The one for the station across the street is the same the other way round along z, its stairs reach a little further (OPP), and it goes on 3 m more, to leave room for a stand beside the house next door (FAR).
const LOT = { x: 6.0125, z0: -4.955, z1: 2.97, out: [-.1625, -2.965] }, LOT_ROWS = [LOT.z0, -3.23, -1.48, .27, 2.02, LOT.z1];
const OPP = -.1375, FAR = LOT.z1 + 3, FAR_ROWS = [...LOT_ROWS.slice(0, -1), 3.77, 5.52, FAR], across = ([x0, x1, z0, z1, top]) => [x0, x1, -z1, -z0, top], lot = (edge, far = LOT.z1) => [[-LOT.x, LOT.x, LOT.out[1], far, PAVEMENT], [edge, LOT.x, LOT.z0, LOT.out[1], PAVEMENT]];
export const subwayLotSolid = lot(LOT.out[0]), subwayLotOppositeSolid = lot(OPP, FAR).map(across);
export function subwayLotGeometry({ seed = 1, opposite = false } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647; rand();
  const kit = shapes({ half: LOT.x }), { box, at } = kit, m = at(0, 0, 0), H = PAVEMENT, gap = .025, d = 6.95 / 4, edge = opposite ? OPP : LOT.out[0];
  for (const [x0, x1, z0, z1] of opposite ? subwayLotOppositeSolid : subwayLotSolid) box(m, JOINT, x0, x1, -.12, H - .02, z0, z1, 0);
  const rows = opposite ? FAR_ROWS : LOT_ROWS;
  rows.slice(1).forEach((z1, k) => { const z0 = rows[k]; for (let x = -LOT.x; x < LOT.x - .2; x += d) {
    const x1 = Math.min(x + d, LOT.x), hex = SLATE[Math.floor(rand() * SLATE.length)], y = H - rand() * .008, slab = (a, b, c, e) => { if (opposite) [c, e] = [-e, -c]; if (b - a > .1 && e - c > .1) box(m, hex, a + gap, b - gap, H - .1, y, c + gap, e - gap, 0); };
    if (x < edge && z0 < LOT.out[1]) { slab(x, x1, LOT.out[1], z1); slab(Math.max(x, edge), x1, z0, Math.min(z1, LOT.out[1])); } else slab(x, x1, z0, z1);
  } });
  return kit.finish();
}

// ---- Sidewalk corner ----
// Where two sidewalks meet: 6 m along x and as deep as a sidewalk, with its curb along +z, round the corner and along +x.
export const cornerSolid = [[-3, 1.9, -3.65, 3.65], [1.9, 3, -3.65, 2.55], [1.9, 2.35, 2.55, 3.5], [2.35, 2.7, 2.55, 3.3], [2.7, 2.9, 2.55, 2.95]].map((b) => [...b, PAVEMENT + .022]);   // (the last three fill in the rounded corner)
// A narrow one goes round the corner two slabs deep, as an L
const INNER = -.825;
export const cornerNarrowSolid = [[-3, 1.9, NARROW, 3.65, PAVEMENT + .022], [INNER, 1.9, -3.65, NARROW, PAVEMENT + .022], ...cornerSolid.slice(1)];
export function cornerGeometry({ seed = 1, narrow = false } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes(), { box } = kit, H = PAVEMENT, X = 3, Z = 3.65, W = .35, R = 1.1;
  const back = narrow ? [[-X, NARROW], [INNER, NARROW], [INNER, -Z]] : [[-X, -Z]], round = (e, r) => [...back, [X - e, -Z], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [X - e - r + r * Math.cos(a), Z - e - r + r * Math.sin(a)]; }), [-X, Z - e]];
  kit.storey(CURB_FACE, round(0, R), narrow ? -.12 : -1, H - .05); kit.storey(CURB, round(-.02, R), H - .05, H + .015); kit.storey(INK, round(-.03, R), -.02, .012);
  kit.storey(JOINT, round(W, R - W), H - .05, H + .017);
  const w = (X * 2 - W) / 3, d = (Z * 2 - W) / 4, gap = .025;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
    if (narrow && !i && k < 2) continue;
    const at = (n) => narrow && n ? INNER + (n - 1) * (X - W - INNER) / 2 : -X + n * w, x = at(i), w_ = at(i + 1) - x, z = -Z + k * d, hex = SLATE[Math.floor(rand() * SLATE.length)], y = H + .021 + rand() * .004;
    if (i < 2 || k < 3) box(null, hex, x + gap, x + w_ - gap, H - .05, y, z + gap, z + d - gap, 0);
    else kit.storey(hex, [[x + gap, z + gap], [x + w_ - gap, z + gap], ...round(W + gap, R - W).slice(back.length + 1, back.length + 10), [x + gap, z + d - gap]], H - .05, y);
  }
  return kit.finish();
}

// ---- Sidewalk round a bend ----
// The outside of a bend in the street: two slabs deep, back from a curb that comes along from -z and goes off along +x, curving between them. Its middle is where the two would meet if they didn't.
const BEND = { x: 7, z: 11.95, deep: 4.1, round: 2.6 };
export const bendSolid = [[-BEND.deep, 0, -BEND.z, BEND.deep], [0, BEND.x, 0, BEND.deep], ...Array.from({ length: 6 }, (_, i) => { const R = BEND.round, w = R / 6, x = (i + .5) * w; return [i * w, (i + 1) * w, -R + Math.sqrt(R * R - (R - x) ** 2), 0]; })].map((b) => [...b, PAVEMENT + .022]);
export function bendGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647; rand();
  const kit = shapes(), { box } = kit, { x: A, z: B, deep: D, round: R } = BEND, H = PAVEMENT, W = .35, d = 1.7375, gap = .025;
  const arc = (e) => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI / 2; return [R - (R + e) * Math.cos(a), -R + (R + e) * Math.sin(a)]; }), plan = (e) => [[-e, -B], ...arc(e), [A, e], [A, D], [-D, D], [-D, -B]];
  kit.storey(CURB_FACE, plan(0), -1, H - .05); kit.storey(CURB, plan(-.02), H - .05, H + .015); kit.storey(INK, plan(-.03), -.02, .012); kit.storey(JOINT, plan(W), H - .05, H + .017);
  const tone = () => SLATE[Math.floor(rand() * SLATE.length)], slab = (x0, x1, z0, z1) => box(null, tone(), x0 + gap, x1 - gap, H - .05, H + .021 + rand() * .004, z0 + gap, z1 - gap, 0);
  for (const k of [0, 1]) {
    for (let i = 0; i < 7; i++) slab(-W - (k + 1) * d, -W - k * d, -B + i * (B + W) / 7, -B + (i + 1) * (B + W) / 7);
    for (let i = 0; i < 4; i++) slab(-W + i * (A + W) / 4, -W + (i + 1) * (A + W) / 4, W + k * d, W + (k + 1) * d);
    for (const j of [0, 1]) slab(-W - (k + 1) * d, -W - k * d, W + j * d, W + (j + 1) * d);
  }
  kit.storey(tone(), [...arc(W + gap).slice(1, -1), [-W + gap, W - gap]], H - .05, H + .023);   // the odd one, filling in behind the curve
  return kit.finish();
}

// ---- Manhole cover ----
// A round iron lid in its frame, with rings of raised blocks for grip. It stands just proud of a road's asphalt, which is highest in the middle. seed turns it.
const LID = .125;
export const manholeSolid = [[-.42, .42, -.42, .42, LID]];
export function manholeGeometry({ seed = 1 } = {}) {
  const kit = shapes(), turn = seed * 2.4, spot = (r, a) => [r * Math.cos(a + turn), r * Math.sin(a + turn)];
  const disc = (hex, r, y0, y1) => kit.storey(hex, Array.from({ length: 28 }, (_, i) => spot(r, i / 28 * Math.PI * 2)), y0, y1);
  const blocks = (n, r0, r1, fill, shift = 0) => {   // a ring of them, each this much of its share
    for (let i = 0; i < n; i++) { const a = (i + shift) / n * Math.PI * 2, b = fill * Math.PI / n; kit.storey(IRON_LIGHT, [spot(r0, a - b), spot(r1, a - b), spot(r1, a), spot(r1, a + b), spot(r0, a + b)], LID - .03, LID); }
  };
  disc(INK, .56, -.04, LID - .022); disc(IRON_LIGHT, .53, -.04, LID - .012); disc(INK, .455, -.04, LID - .009); disc(IRON, .43, -.04, LID - .004);
  blocks(16, .33, .405, .62); blocks(10, .2, .29, .62, .5); blocks(5, .075, .16, .6);
  for (const a of [0, Math.PI]) { const [x, z] = spot(.31, a + .1); kit.box(null, INK, x - .028, x + .028, LID - .03, LID + .002, z - .028, z + .028, 0); }   // where it's lifted from
  return kit.finish();
}

// ---- Street lamp ----
// A New York "bishop's crook": a thin column on a stepped base, fluted for a third of its height and smooth above, arching over at the top to a bell with a glowing globe hung under it.
// It arches out over the street (towards +z, the way the curb faces). LAMP is the middle of the globe, where it shines from; lamplight.js finds lamps by it.
export const LAMP = { z: .84, y: 5.38 + PAVEMENT, r: .195 };

export function lampGeometry() {
  const OUT = -LAMP.z;   // drawn side-on, arching towards -x, and turned to face the street at the end
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, ball, at } = kit, m = at(0, 0, 0); kit.piece = 31;
  const lathe = (hex, y, points, n = 8, ink = -.03, x = 0) => add(new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), n).rotateY(Math.PI / n).translate(x, y, 0), hex, m, ink);
  // the base
  lathe(IRON, 0, [[0, -1], [.33, -1], [.33, .14], [.27, .2], [0, .2]]);
  lathe(IRON, .2, [[.25, 0], [.21, .42], [.14, .56], [0, .56]]);
  lathe(IRON_LIGHT, .72, [[0, 0], [.17, 0], [.2, .05], [.17, .1], [0, .1]]);
  // the column: ten flutes for the bottom third, narrowing as it climbs
  {
    const N = 40, ring = [], low = .8, high = 2.38;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = .118 - .034 * Math.abs(Math.cos(a * 5)) ** 3; ring.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring), { depth: high - low, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 - .16 * (p.getY(i) - low) / (high - low); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    add(g, IRON, m, -.022);
  }
  // a collar, and then one smooth tube
  lathe(IRON_LIGHT, 2.34, [[0, 0], [.13, 0], [.155, .045], [.13, .09], [0, .09]]);
  lathe(IRON, 2.43, [[0, 0], [.12, 0], [.1, .1], [.066, .2], [0, .2]]);
  add(new THREE.CylinderGeometry(.056, .062, 2.4, 9).translate(0, 3.75, 0), IRON, m, -.022);
  // an urn and a sleeve, which the arch grows out of
  lathe(IRON, 4.82, [[0, 0], [.1, 0], [.13, .06], [.2, .24], [.21, .3], [.12, .38], [.1, .62], [0, .62]]);
  lathe(IRON_LIGHT, 5.08, [[0, 0], [.22, 0], [.24, .035], [.22, .07], [0, .07]]);
  lathe(IRON_LIGHT, 5.4, [[0, 0], [.12, 0], [.14, .04], [.12, .08], [0, .08]]);
  // the arch: straight up, over in a half circle, and down to the lamp
  const R = -OUT / 2, SPRING = 6.06, tube = (hex, points, r, sides, ink) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0))), points.length * 2, r, sides), hex, m, ink);
  const over = [[0, 5.4], [0, 5.75]];
  for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; over.push([-R + R * Math.cos(a), SPRING + R * Math.sin(a)]); }
  tube(IRON, [...over, [OUT, 5.82]], .062, 7, -.025);
  lathe(IRON_LIGHT, SPRING + R + .04, [[0, 0], [.09, 0], [.09, .05], [0, .05]], 8, -.02, -R);
  ball(m, IRON_LIGHT, -R, SPRING + R + .14, 0, .07, -.02);
  // one scroll inside it, from the column round to a curl in the middle
  const curl = [];
  for (let i = 0; i <= 22; i++) { const k = i / 22, a = -.3 - k * Math.PI * 2.9, r = R * ((1 - k) ** .8 * .92 + .15); curl.push([-R + r * Math.cos(a) * .96, SPRING + .02 + r * Math.sin(a) * .9]); }
  tube(IRON, curl, .026, 5, -.016);
  // the bell, and the globe under it
  const S = .7, B = LAMP.y - PAVEMENT + .03, bell = (hex, y, points, n, ink) => lathe(hex, B + y * S, points.map(([r, h]) => [r * S, h * S]), n, ink, OUT);
  kit.light = 5.5; add(new THREE.SphereGeometry(LAMP.r, 12, 9).scale(1, 1.12, 1).translate(OUT, LAMP.y - PAVEMENT, 0), 0x6a3208, m, -.02); kit.light = 0;
  bell(IRON, 0, [[0, 0], [.35, 0], [.36, .05], [.29, .12], [.26, .34], [.18, .48], [.1, .53], [.1, .7], [0, .7]], 10, -.025);
  bell(IRON_LIGHT, .08, [[0, 0], [.33, 0], [.34, .03], [.31, .06], [0, .06]], 10, -.015);
  bell(IRON_LIGHT, .6, [[0, 0], [.125, 0], [.145, .035], [.125, .07], [0, .07]], 8, -.015);

  const out = kit.finish();
  out.rotateY(Math.PI / 2);
  out.userData.lamp = LAMP;
  return out;
}

// ---- Street signs ----
// Two thin green name plates, held out from a lamppost just over head height: `along` points to -x, beside the street that goes that way, and `across` to -z. Each has its name on both faces.
// Put them exactly where the lamppost is. They start clear of its column, and brackets reach across to it.
const PLATE = 0x006446, PLATE_SIDE = 0x004a34, PLATE_EDGE = 0xffe9bd;
export function signGeometry({ along, across }) {
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { box, at, add } = kit, SIZE = .2, THICK = .016, GAP = .13;
  for (const [name, y, turn] of [[along, 3.02, 0], [across, 3.46, Math.PI / 2]]) {
    const half = name.length * .115 + .06, out = GAP + half, x = turn ? 0 : -out, z = turn ? -out : 0;
    kit.piece = 31; box(at(x, 0, z, turn), PLATE_SIDE, -half, half, y, y + .36, -THICK, THICK, -.014);
    for (const h of [y + .05, y + .27]) {   // a ring round the post, and an arm to the plate
      add(new THREE.CylinderGeometry(.085, .085, .05, 10).translate(0, h + .02, 0), IRON_LIGHT, at(0, 0, 0), -.012);
      box(at(turn ? 0 : -GAP, 0, turn ? -GAP : 0, turn ? -Math.PI / 2 : 0), IRON_LIGHT, -.05, .08, h, h + .04, -.03, .03, -.01);
    }
    kit.piece = 0;
    for (const face of [0, Math.PI]) {
      const m = at(x, 0, z, turn + face); box(m, PLATE_EDGE, -half + .022, half - .022, y + .022, y + .338, 0, THICK + .004, 0);
      kit.light = 3.5; box(m, PLATE, -half + .042, half - .042, y + .042, y + .318, 0, THICK + .008, 0);   // (they catch the light, to be read at dusk)
      lettering(kit, m.clone().scale(new THREE.Vector3(1, 1, .2)), name, SIZE, PLATE_EDGE, y + .08, (THICK + .002) / .2, null); kit.light = 0;
    }
  }
  return kit.finish();
}
