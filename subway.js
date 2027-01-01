// ---------- Subway ----------
// An entrance behind a sidewalk, and the station under it. Stairs go down through the ground from the sidewalk's edge at +x: green iron railings round the other three sides, a black sign
// over the far end, and two posts with green and white globes where it opens. At the landing they turn left, and as many again go down under the sidewalk
// to a platform that runs off towards -x, with a single track along its far side.
// The ground is left out wherever `pits` says, and under `deep` what's above is no floor of his (see `dig` in world.js, and solid.js).
import * as THREE from 'three';
import { shapes, lettering, INK, IRON, IRON_LIGHT, PAVEMENT as H } from './shapes.js';

const GREEN = 0x2a9a66, GREEN_LIGHT = 0x46c088, GREEN_DARK = 0x1a6a4c, TILE = 0xe4dcc4, TILE_DARK = 0xb9b09c, STONE = 0x8a86a6, NOSE = 0xffc53d, BLACK = 0x17131f, WHITE = 0xfff3dc, BRASS = 0xd9a441;
const STEPS = 15, RISE = .18, RUN = .29, LOW = H - STEPS * RISE, RAIL = 1.12;   // a flight of stairs, how low the landing is, and how high the railings are
const X1 = 2.7, Z0 = -.825, Z1 = .825, MID = 0, T = .14, XL = X1 - (STEPS - 1) * RUN, X0 = XL - (Z1 - Z0);   // the hole, how thick its walls are, and the landing, X0 to XL, as square as the stairs are wide
const TOP = { y0: 1.42, y1: 2.24 }, GLOBE = 2.78;   // the sign and the globes, over the pavement
// The second flight, from S0 on, and the station: the platform from P0 to EDGE, the track on from there to FAR, from END to NEAR along x, and how far its tunnels go on
const S0 = Z1 + T, PLAT = LOW - STEPS * RISE, P0 = S0 + (STEPS - 1) * RUN, EDGE = P0 + 3.5, FAR = EDGE + 3.1, NEAR = -1.1, END = -33.1, BED = PLAT - 1.05, CEIL = PLAT + 3.7, MOUTH = PLAT + 2.45, ON = 6, STUB = .7;
const LINTEL = LOW + 2.08, slope = (z) => LINTEL + (MOUTH - LINTEL) * (z - S0) / (P0 - S0);   // the ceiling over the second flight
const COLUMNS = Array.from({ length: 6 }, (_, i) => NEAR - 4.4 - i * 5), COLUMN_Z = EDGE - .95, LAMPS = Array.from({ length: 7 }, (_, i) => NEAR - 1.9 - i * 5);
const SIDES = [17, 18];   // the railings along the two sides, as pieces of furniture (see solid.js), so that they fade when they're in the way
const PAD = [X1, X1 + 1.9, -1, 1.02];   // paving in front of the stairs, for where there's no sidewalk on that side

const solid = (paved) => {
  const list = [], UNDER = -.5, wall = (x0, x1, z0, z1, top, bottom, kind = true) => list.push([x0, x1, z0, z1, top, bottom, top, undefined, kind]);
  // a low ceiling over stairs: he has more room under it than it looks, or it would stop him as he runs down, but the camera hasn't
  const low = (x0, x1, z0, z1, top, bottom) => { wall(x0, x1, z0, z1, top, Math.min(top - .01, bottom + .7)); wall(x0, x1, z0, z1, top, bottom, 'air'); };
  // the railings, and the sign
  const rail = (z0, z1, piece) => list.push([X0 - T, X1, z0, z1, H + RAIL, H - .1, H + RAIL, undefined, false, piece, H + RAIL]);
  rail(Z0 - T, Z0, SIDES[0]); rail(Z1, Z1 + T, SIDES[1]); list.push([X0 - T, X0, Z0 - T, Z1 + T, H + RAIL, LOW - .1], [X0 - T, X0, Z0 - T, Z1 + T, H + TOP.y1, H + TOP.y0]);
  for (const z of [Z0 - T / 2, Z1 + T / 2]) list.push([X1 - .1, X1 + .1, z - .1, z + .1, H + GLOBE + .2, H]);
  // the stairs, and the landing between them
  const step = (x0, x1, z0, z1, y) => list.push([x0, x1, z0, z1, y, y - .6]);
  for (let i = 1; i < STEPS; i++) { step(X1 - i * RUN, X1 - (i - 1) * RUN, Z0, Z1, H - i * RISE); step(X0, XL, S0 + (i - 1) * RUN, S0 + i * RUN, LOW - i * RISE); }
  step(X0, XL, Z0, S0, LOW); low(X0, XL, Z1, S0, -.06, LINTEL);
  // the earth round all that
  wall(X0 - T - .8, X1, Z0 - T - .8, Z0 - .02, -.06, LOW - .1); wall(X0 - .9, X0 - .02, Z0 - T, Z1, -.06, LOW - .1); wall(XL, X1, Z1 + .02, Z1 + .8, -.06, LOW - .1);
  wall(X0 - .9, X0, S0 - T, P0, -.3, PLAT - .2); wall(XL, XL + .9, S0 - T + .02, P0, -.3, PLAT - .2);
  for (let i = 1; i < STEPS; i++) low(X0, XL, S0 + (i - 1) * RUN, S0 + i * RUN, -.2, slope(S0 + i * RUN));
  // the station
  list.push([END, NEAR, P0, EDGE, PLAT, PLAT - 3], [END - ON, NEAR + STUB, EDGE, FAR, BED, BED - 1]);
  wall(END - .8, X0, P0 - .8, P0, UNDER, PLAT - 1); wall(XL, NEAR + .8, P0 - .8, P0, UNDER, PLAT - 1); low(X0, XL, P0 - .3, P0, UNDER, MOUTH);
  wall(END - ON - .8, NEAR + STUB + .8, FAR, FAR + .8, UNDER, BED - 1);
  wall(NEAR, NEAR + .8, P0, EDGE, UNDER, BED - 1); wall(NEAR + STUB, NEAR + STUB + .8, EDGE - .4, FAR, UNDER, BED - 1); wall(NEAR, NEAR + STUB, EDGE, FAR, UNDER, MOUTH);
  wall(END - .8, END, P0, EDGE, UNDER, BED - 1); wall(END - ON, END, EDGE - .8, EDGE, UNDER, BED - 1); wall(END - ON - .8, END - ON, EDGE - .8, FAR, UNDER, BED - 1); wall(END - ON, END, EDGE, FAR, UNDER, MOUTH);
  wall(END, NEAR, P0, FAR, UNDER, CEIL);
  for (const x of COLUMNS) list.push([x - .15, x + .15, COLUMN_Z - .15, COLUMN_Z + .15, CEIL, PLAT]);
  if (paved) list.push([...PAD, H]);
  list.tight = [[X0, XL, S0, P0 + .9, PLAT, LOW]];
  list.pits = [[X0 - T, X1, Z0 - T, Z1 + T]];
  list.deep = [[X0 - 1, XL + 1, Z1, P0], [END - ON - 1, NEAR + 1.6, P0 - .9, FAR + .9]];
  return list;
};
export const subwaySolid = solid(false), subwayPavedSolid = solid(true);

export function subwayGeometry({ paved = false } = {}) {
  const kit = shapes(), { box, at, add } = kit, m = at(0, 0, 0);
  // tiled walls, lit by the lamps down there: fx, fz: which way they face. A green band runs along them, `band` high, and courses of tile
  const tiled = (x0, x1, z0, z1, y0, y1, band) => {
    const along = x1 - x0 > z1 - z0, e = .012, grow = (hex, a, b) => along ? box(m, hex, x0, x1, a, b, z0 - e, z1 + e, 0) : box(m, hex, x0 - e, x1 + e, a, b, z0, z1, 0);
    box(m, TILE, x0, x1, y0, y1, z0, z1, 0);
    if (band) { grow(GREEN, band, band + .18); for (let y = band - .33; y > y0 + .1; y -= .33) grow(TILE_DARK, y, y + .016); }
  };
  // the walls of the hole, with the curb round the top of them
  tiled(X0 - T, X1, Z0 - T, Z0, LOW - .1, H, H - .42); tiled(XL, X1, Z1, Z1 + T, LOW - .1, H, H - .42); tiled(X0 - T, X0, Z0, Z1 + T, LOW - .1, H, H - .42);
  box(m, TILE, X0, XL, LINTEL, H, Z1, Z1 + T, 0); box(m, GREEN, X0, XL, LINTEL, LINTEL + .1, Z1 - .02, Z1 + .02, 0);
  for (const [x0, x1, z0, z1] of [[X0 - T, X1, Z0 - T, Z0], [X0 - T, X1, Z1, Z1 + T], [X0 - T, X0, Z0, Z1]]) box(m, STONE, x0 - .03, x1 + (x1 === X1 ? 0 : .03), -.03, H + .15, z0 - .03, z1 + .03, -.02);
  // a flight of stairs, in the frame f: down from its top edge at x = 0, towards -x
  const flight = (f, from) => {
    for (let i = 1; i < STEPS; i++) {
      const x = -(i - 1) * RUN, y = from - i * RISE;
      box(f, i % 2 ? 0x9893b4 : 0x7a7598, x - RUN, 0, y - RISE - .02, y, -Z1, Z1, 0);
      box(f, INK, x - RUN - .004, x - RUN + .008, y - .05, y - .035, -Z1, Z1, 0); box(f, IRON_LIGHT, x - RUN, x - RUN + .05, y - .035, y + .006, -Z1, Z1, 0);
    }
    // a handrail down either side
    for (const s of [1, -1]) {
      const z = -s * Z1, line = new THREE.LineCurve3(new THREE.Vector3(.02, from + .86, z + s * .09), new THREE.Vector3(-STEPS * RUN + .1, from - STEPS * RISE + .88, z + s * .09));
      add(new THREE.TubeGeometry(line, 1, .026, 6), BRASS, f, -.012);
      for (const k of [.3, .6, .92]) { const p = line.getPoint(k); box(f, IRON, p.x - .015, p.x + .015, p.y - .05, p.y - .01, Math.min(z, p.z), Math.max(z, p.z), 0); }
    }
  };
  flight(at(X1, 0, 0), H);
  box(m, STONE, X1 - .012, X1, H - RISE - .02, H - .02, Z0, Z1, 0); box(m, NOSE, X1 - .014, X1 + .13, H - .05, H + .034, Z0, Z1, 0);   // (a yellow edge to the first step)
  box(m, 0x6c6786, X0, XL + .02, LOW - .2, LOW, Z0, S0, 0);
  kit.light = 3;   // from here on, what's lit by the lamps underground
  flight(at((X0 + XL) / 2, 0, S0, Math.PI / 2), LOW); box(m, NOSE, X0, XL, LOW - .03, LOW + .012, S0 - .1, S0 + .014, 0);
  // the walls either side of it, and the ceiling, which slopes down with it
  box(m, TILE, X0 - .3, X0, PLAT - .1, -.13, S0 - .01, P0, 0); box(m, TILE, XL, XL + .3, PLAT - .1, -.13, S0 - .01, P0, 0);
  kit.slab(at(0, 0, 0, -Math.PI / 2), TILE_DARK, [[S0 - .01, LINTEL], [P0, MOUTH], [P0, MOUTH + .3], [S0 + 1, -.13], [S0 - .01, -.13]], -XL - .01, -X0 + .01, 0);
  for (const [x, s] of [[X0, 1], [XL, -1]]) kit.slab(at(0, 0, 0, -Math.PI / 2), GREEN, [[S0, LOW + 1.25], [P0, PLAT + 1.25 + RISE], [P0, PLAT + 1.43 + RISE], [S0, LOW + 1.43]], ...(s > 0 ? [-x - .012, -x + .01] : [-x - .01, -x + .012]), 0);

  // ---- The station ----
  const back = (x0, x1, y0 = PLAT - .1) => box(m, TILE, x0, x1, y0, CEIL + .1, P0 - .3, P0, 0);
  back(END - .3, X0); back(XL, NEAR + .3); back(X0, XL, MOUTH);
  box(m, TILE, END - .1, NEAR + .1, BED - .1, CEIL + .1, FAR, FAR + .3, 0);
  box(m, TILE, NEAR, NEAR + .3, PLAT - .1, CEIL + .1, P0, EDGE, 0); box(m, TILE, END - .3, END, PLAT - .1, CEIL + .1, P0, EDGE, 0);
  for (const x of [NEAR, END - .3]) box(m, TILE, x, x + .3, MOUTH, CEIL + .1, EDGE - .01, FAR + .3, 0);
  // green bands round the walls, a dark foot to them, and lines between the courses of tile
  const round = (hex, y0, y1, e, track = true) => {
    for (const [x0, x1] of [[END, X0 - .1], [XL + .1, NEAR]]) box(m, hex, x0, x1, y0, y1, P0 - .01, P0 + e, 0);
    box(m, hex, NEAR - e, NEAR + .01, y0, y1, P0, EDGE, 0); box(m, hex, END - .01, END + e, y0, y1, P0, EDGE, 0);
    if (track) box(m, hex, END, NEAR, y0, y1, FAR - e, FAR + .01, 0);
  };
  round(GREEN, PLAT + 2.62, PLAT + 2.86, .03); round(GREEN_LIGHT, PLAT + 2.9, PLAT + 2.94, .03); round(GREEN_DARK, PLAT, PLAT + .22, .03, false);
  for (let y = PLAT + .6; y < PLAT + 2.5; y += .38) round(TILE_DARK, y, y + .018, .012);
  // the doorway's frame
  box(m, GREEN, X0 - .12, X0, PLAT, MOUTH + .12, P0 - .02, P0 + .05, -.016); box(m, GREEN, XL, XL + .12, PLAT, MOUTH + .12, P0 - .02, P0 + .05, -.016); box(m, GREEN, X0, XL, MOUTH, MOUTH + .12, P0 - .02, P0 + .05, -.016);
  // the platform: big slabs, and a yellow strip along its edge
  box(m, 0x4f4a6b, END, NEAR, BED - .1, PLAT - .01, P0 - .05, EDGE - .06, 0); box(m, STONE, END, NEAR, PLAT - .2, PLAT, EDGE - .2, EDGE, -.018);
  const long = (NEAR - END) / 16, deep = (EDGE - .62 - P0) / 2;
  for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) box(m, [0x8f8bab, 0x9b96b6, 0x86819f][(i * 2 + k * 5 + (i >> 2)) % 3], END + i * long + .015, END + (i + 1) * long - .015, PLAT - .05, PLAT, P0 + k * deep + .015, P0 + (k + 1) * deep - .015, 0);
  box(m, NOSE, END, NEAR, PLAT - .05, PLAT + .012, EDGE - .6, EDGE - .17, 0);
  for (let x = END + .25; x < NEAR; x += .5) for (const z of [EDGE - .49, EDGE - .28]) box(m, 0xd99a2b, x - .07, x + .07, PLAT, PLAT + .024, z - .05, z + .05, 0);
  // the track: ties on a dark bed, two rails, and the covered third one against the wall
  const b0 = END - ON, b1 = NEAR + STUB, mid = (EDGE + FAR) / 2;
  box(m, 0x2b2540, b0, b1, BED - .1, BED, EDGE - .1, FAR + .1, 0);
  for (let x = b0 + .4; x < b1; x += .72) box(m, 0x5b4038, x - .13, x + .13, BED - .02, BED + .07, mid - 1.1, mid + 1.1, -.014);
  for (const z of [mid - .72, mid + .72]) { box(m, 0x6c6786, b0, b1, BED + .05, BED + .17, z - .035, z + .035, -.012); box(m, 0xc9c6dc, b0, b1, BED + .17, BED + .19, z - .04, z + .04, 0); }
  box(m, 0x8b6a2a, b0, b1, BED + .1, BED + .26, FAR - .32, FAR - .18, -.014);
  // the tunnels at both ends, going off into the dark
  kit.light = 0; const NIGHT = 0x0b0814;
  for (const [x0, x1, end] of [[b0, END - .3, b0], [NEAR + .3, b1, b1]]) {
    const dim = end === b0 ? 0x2a2440 : NIGHT;
    box(m, dim, x0 - .1, x1, BED - .1, MOUTH + .2, EDGE - .3, EDGE, 0); box(m, dim, x0 - .1, x1 + .1, BED - .1, MOUTH + .2, FAR, FAR + .3, 0); box(m, dim, x0 - .1, x1 + .1, MOUTH, MOUTH + .2, EDGE - .3, FAR + .3, 0);
    kit.light = 0; box(m, NIGHT, end - .08, end + .08, BED - .1, MOUTH + .2, EDGE - .3, FAR + .3, 0);
  }
  kit.light = 3;
  for (const [x, s] of [[NEAR, -1], [END, 1]]) { const a = Math.min(x, x + s * .05), b = Math.max(x, x + s * .05); box(m, GREEN_DARK, a, b, MOUTH, MOUTH + .16, EDGE, FAR, -.016); box(m, GREEN_DARK, a, b, PLAT, MOUTH + .16, EDGE - .14, EDGE, -.016); box(m, GREEN_DARK, a, b, BED, MOUTH + .16, FAR - .14, FAR, -.016); }
  // the ceiling, with a beam across it at each column
  box(m, 0xa9a2b8, END - .3, NEAR + .3, CEIL, CEIL + .25, P0 - .3, FAR + .3, 0);
  for (const x of COLUMNS) box(m, GREEN_DARK, x - .14, x + .14, CEIL - .24, CEIL + .01, P0, FAR, -.018);
  box(m, GREEN_DARK, END, NEAR, CEIL - .34, CEIL + .01, COLUMN_Z - .1, COLUMN_Z + .1, -.018);
  // the columns: riveted iron, painted green
  for (const x of COLUMNS) {
    for (const d of [-.125, .125]) box(m, GREEN, x - .15, x + .15, PLAT, CEIL - .3, COLUMN_Z + d - .03, COLUMN_Z + d + .03, -.018);
    box(m, GREEN, x - .035, x + .035, PLAT, CEIL - .3, COLUMN_Z - .1, COLUMN_Z + .1, 0);
    box(m, GREEN_DARK, x - .21, x + .21, PLAT, PLAT + .14, COLUMN_Z - .21, COLUMN_Z + .21, -.018); box(m, GREEN_LIGHT, x - .2, x + .2, CEIL - .5, CEIL - .34, COLUMN_Z - .2, COLUMN_Z + .2, -.018);
  }
  // the station's name, in tile, on both walls
  const name = (f, size) => {
    const w = size * 13.2, h = size * 1.05;
    box(f, GREEN_DARK, -w / 2 - .12, w / 2 + .12, PLAT + 1.5 - h, PLAT + 1.5 + h, 0, .03, .014); box(f, GREEN_LIGHT, -w / 2 - .05, w / 2 + .05, PLAT + 1.57 - h, PLAT + 1.43 + h, .02, .036, 0); box(f, BLACK, -w / 2, w / 2, PLAT + 1.61 - h, PLAT + 1.39 + h, .03, .044, 0);
    lettering(kit, f.clone().scale(new THREE.Vector3(1, 1, .15)), 'CARP STREET', size, WHITE, PLAT + 1.5 - size / 2, .04 / .15, null);
  };
  for (const x of [NEAR - 6.9, NEAR - 16.9, NEAR - 26.9]) { name(at(x, 0, FAR, Math.PI), .4); name(at(x, 0, P0, 0), .27); }
  // the lamps: long ones along the ceiling, one over each half of the stairs
  kit.light = 4.5; const LAMP = 0xffe2a0;
  for (const x of LAMPS) box(m, LAMP, x - .75, x + .75, CEIL - .1, CEIL - .02, P0 + 1.1, P0 + 1.32, -.018);
  box(m, LAMP, X0 + .01, X0 + .07, LOW + 1.95, LOW + 2.07, -.45, .45, -.014); box(m, LAMP, (X0 + XL) / 2 - .4, (X0 + XL) / 2 + .4, MOUTH + .2, MOUTH + .3, P0 + .01, P0 + .07, -.014);
  kit.light = 0;

  if (paved) {
    box(m, 0x2a3860, PAD[0], PAD[1], -.1, H - .02, PAD[2], PAD[3], 0);
    for (let i = 0; i < 2; i++) { const d = (PAD[3] - PAD[2]) / 2; for (let k = 0; k < 2; k++) { const w = (PAD[1] - PAD[0]) / 2; box(m, [0x5b7da8, 0x53749e, 0x6486b1][(i + k * 2) % 3], PAD[0] + i * w + .02, PAD[0] + (i + 1) * w - .02, H - .05, H + .012, PAD[2] + k * d + .02, PAD[2] + (k + 1) * d - .02, 0); } }
  }
  // the railings: stout posts, two rails and bars between them
  kit.piece = 31;
  const A = Z0 - T / 2, B = Z1 + T / 2, C = X0 - T / 2, foot = H + .15, top = H + RAIL;
  const post = (x, z, y = top + .05, r = .075) => { box(m, GREEN, x - r, x + r, -.1, y, z - r, z + r, -.022); box(m, GREEN_LIGHT, x - r - .025, x + r + .025, y, y + .05, z - r - .025, z + r + .025, -.018); box(m, GREEN_DARK, x - r - .025, x + r + .025, H + .1, H + .27, z - r - .025, z + r + .025, -.018); };
  const panel = (x0, z0, x1, z1) => {
    const long = Math.hypot(x1 - x0, z1 - z0), f = at((x0 + x1) / 2, 0, (z0 + z1) / 2, x0 === x1 ? Math.PI / 2 : 0), n = Math.round(long / .17);
    box(f, GREEN_LIGHT, -long / 2, long / 2, top - .08, top, -.05, .05, -.02); box(f, GREEN, -long / 2, long / 2, top - .26, top - .21, -.028, .028, -.014); box(f, GREEN, -long / 2, long / 2, foot + .06, foot + .13, -.035, .035, -.014);
    for (let i = 1; i < n; i++) { const x = (i / n - .5) * long; box(f, GREEN, x - .02, x + .02, foot + .12, top - .24, -.02, .02, -.012); }
  };
  const BAYS = 3, step = (X1 - C) / BAYS;
  for (const [n, z] of [A, B].entries()) { kit.piece = SIDES[n]; for (let i = 0; i < BAYS; i++) { panel(C + i * step, z, C + (i + 1) * step, z); if (i) post(C + i * step, z); } }
  kit.piece = 31;
  panel(C, A, C, B);
  // the sign, held up by the two posts at the far end, with the same on either side
  for (const z of [A, B]) post(C, z, H + TOP.y1 + .06, .065);
  const wide = (B - A) / 2 - .06, sign = at(C, 0, MID, Math.PI / 2);
  box(sign, BLACK, -wide, wide, H + TOP.y0, H + TOP.y1, -.05, .05, -.022);
  for (const face of [Math.PI / 2, -Math.PI / 2]) {
    const f = at(C, 0, MID, face); kit.piece = 0; box(f, WHITE, -wide + .05, wide - .05, H + TOP.y1 - .1, H + TOP.y1 - .07, .04, .056, 0);
    kit.light = 3.5; for (const [text, size, y] of [['SUBWAY', .205, H + TOP.y0 + .37], ['CARP STREET', .12, H + TOP.y0 + .135]]) lettering(kit, f.clone().scale(new THREE.Vector3(1, 1, .2)), text, size, WHITE, y, .052 / .2, null);
    kit.light = 0; kit.piece = 31;
  }
  // the globes: green above, white below, both lit
  for (const z of [A, B]) {
    post(X1, z, top + .1, .085);
    add(new THREE.CylinderGeometry(.042, .055, GLOBE - RAIL - .2, 9).translate(X1, H + (GLOBE + RAIL - .1) / 2, z), GREEN, m, -.018);
    for (const [y, r] of [[RAIL + .18, .09], [GLOBE - .24, .1]]) add(new THREE.CylinderGeometry(r, r, .07, 9).translate(X1, H + y, z), GREEN_LIGHT, m, -.016);
    add(new THREE.SphereGeometry(.212, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(X1, H + GLOBE, z), GREEN_LIGHT, m, -.022);
    kit.piece = 0; kit.light = 4.5; add(new THREE.SphereGeometry(.205, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(X1, H + GLOBE, z), 0xfff0c8, m, -.022); kit.light = 0; kit.piece = 31;
    add(new THREE.CylinderGeometry(.218, .218, .04, 14).translate(X1, H + GLOBE, z), GREEN_DARK, m, 0);
    add(new THREE.SphereGeometry(.05, 8, 6).translate(X1, H + GLOBE + .23, z), GREEN, m, -.014);
  }
  kit.piece = 0;
  const out = kit.finish();
  const mid_ = (X0 + XL) / 2;   // (where its lamps light him: see lamplight.js)
  out.userData.rooms = [[mid_, LOW + 1.9, 0], [mid_, (LOW + PLAT) / 2 + 1.9, (S0 + P0) / 2], ...LAMPS.map((x) => [x, CEIL - .9, P0 + 1.3])];
  return out;
}
