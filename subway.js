// ---------- Subway ----------
// An entrance behind a sidewalk, and the station under it. Stairs go down through the ground from the sidewalk's edge at +x: green iron railings round the other three sides, a black sign
// over the far end, and two posts with green and white globes where it opens. After a landing as many again go straight on down
// to a short hallway, with a turnstile in it (its arms are in turnstile.js), and out onto the end of a platform that runs on towards -x, with a single track along its far side, under the street.
// The track can go on from there through any number of lengths of tunnel, each a model of its own.
// The ground is left out wherever `pits` says, and under `deep` what's above is no floor of his (see `dig` in world.js, and solid.js).
import * as THREE from 'three';
import { shapes, lettering, INK, IRON, IRON_LIGHT, PAVEMENT as H } from './shapes.js';

const GREEN = 0x2a9a66, GREEN_LIGHT = 0x46c088, GREEN_DARK = 0x1a6a4c, TILE = 0xe4dcc4, TILE_DARK = 0xb9b09c, STONE = 0x8a86a6, NOSE = 0xffc53d, BLACK = 0x17131f, WHITE = 0xfff3dc, BRASS = 0xd9a441;
const STEPS = 15, RISE = .18, RUN = .29, LOW = H - STEPS * RISE, RAIL = 1.12;   // a flight of stairs, how low the landing is, and how high the railings are
const X1 = 2.7, Z0 = -.825, Z1 = .825, MID = 0, T = .14, XL = X1 - (STEPS - 1) * RUN, X0 = XL - (Z1 - Z0);   // the hole, how thick its walls are, and the landing, X0 to XL, as square as the stairs are wide
const TOP = { y0: 1.42, y1: 2.24 }, GLOBE = 2.78;   // the sign and the globes, over the pavement
// The second flight, from S0 to F0 along x, the hallway from there to NEAR, and the station, from NEAR to END: the platform from P0 to EDGE along z, the track on from there to FAR, just short of the middle of the street, and how far its tunnels go on. HALL: the hallway's ceiling
const S0 = X0 - T, PLAT = LOW - STEPS * RISE, F0 = S0 - (STEPS - 1) * RUN, HALLWAY = 3.2, NEAR = F0 - HALLWAY, END = -47.1, P0 = Z0 - .5, FAR = 8.7, EDGE = FAR - 3.1, BED = PLAT - 1.05, CEIL = PLAT + 3.7, MOUTH = PLAT + 2.45, HALL = PLAT + 3.25, ON = 6, STUB = .7;
const LINTEL = -.04, slope = (x) => LINTEL + (HALL - LINTEL) * (x - X0) / (F0 - X0);   // the ceiling over the second flight
const COLUMNS = Array.from({ length: 6 }, (_, i) => NEAR - 5.85 - i * 5), COLUMN_Z = EDGE - .95, LAMPS = Array.from({ length: 7 }, (_, i) => NEAR - 3.35 - i * 5), LAMP_Z = 1.6;
const GATE = { x: (F0 + NEAR) / 2, half: .45, z: Z1 - .36, side: Z0 + .14, high: 1.06 };   // the turnstile: its cabinet, from z to the wall, and a low barrier along the other side
const PAD = [X1, X1 + 1.9, -1, 1.02];   // paving in front of the stairs, for where there's no sidewalk on that side

const solid = (paved, open) => {   // open: its track goes on into a tunnel
  const list = [], UNDER = -.5, wall = (x0, x1, z0, z1, top, bottom, kind = true) => list.push([x0, x1, z0, z1, top, bottom, top, undefined, kind]);
  // the low ceiling over the second flight. He has more room under it than it looks, or it would stop him as he runs down, but the camera hasn't
  const low = (x0, x1, z0, z1, top, bottom) => { wall(x0, x1, z0, z1, top, Math.min(top - .01, bottom + .7)); wall(x0, x1, z0, z1, top, bottom, 'air'); };
  // the railings, and the sign
  const rail = (z0, z1) => list.push([X0 - T, X1, z0, z1, H + RAIL, H - .1]);
  rail(Z0 - T, Z0); rail(Z1, Z1 + T); list.push([X0 - T, X0, Z0 - T, Z1 + T, H + RAIL, H - .1], [X0 - T, X0, Z0 - T, Z1 + T, H + TOP.y1, H + TOP.y0]);
  for (const z of [Z0 - T / 2, Z1 + T / 2]) list.push([X1 - .1, X1 + .1, z - .1, z + .1, H + GLOBE + .2, H]);
  // the stairs, and the landing between them
  const step = (x0, x1, z0, z1, y) => list.push([x0, x1, z0, z1, y, y - .6]);
  for (let i = 1; i < STEPS; i++) { step(X1 - i * RUN, X1 - (i - 1) * RUN, Z0, Z1, H - i * RISE); step(S0 - i * RUN, S0 - (i - 1) * RUN, Z0, Z1, LOW - i * RISE); }
  step(S0, XL, Z0, Z1, LOW); low(S0, X0, Z0, Z1, -.005, slope(S0));
  // the earth round all that
  wall(X0 - T - .8, X1, Z0 - T - .8, Z0 - .02, -.06, LOW - .1); wall(X0 - T - .8, X1, Z1 + .02, Z1 + .8, -.06, LOW - .1);
  wall(NEAR, X0, Z0 - .9, Z0, -.3, PLAT - .2); wall(NEAR, X0, Z1, Z1 + .9, -.3, PLAT - .2);
  for (let i = 1; i < STEPS; i++) low(S0 - i * RUN, S0 - (i - 1) * RUN, Z0, Z1, -.005, slope(S0 - i * RUN));
  // the station
  list.push([END, NEAR, P0, EDGE, PLAT, PLAT - 3], [END - ON, NEAR + STUB, EDGE, FAR, BED, BED - 1]);
  wall(END - .8, NEAR + .8, P0 - .8, P0, UNDER, PLAT - 1); low(NEAR, F0, Z0, Z1, -.2, HALL); list.push([NEAR - .01, F0 + .01, Z0, Z1, PLAT, PLAT - .6]);
  wall(END - ON - (open ? 0 : .8), NEAR + STUB + .8, FAR, FAR + .8, UNDER, BED - 1);
  wall(NEAR, NEAR + .8, P0, Z0, UNDER, BED - 1); wall(NEAR, NEAR + .8, Z1, EDGE, UNDER, BED - 1); wall(NEAR + STUB, NEAR + STUB + .8, EDGE - .4, FAR, UNDER, BED - 1); wall(NEAR, NEAR + STUB, EDGE, FAR, UNDER, MOUTH);
  wall(END - .8, END, P0, EDGE, UNDER, BED - 1); wall(END - ON, END, EDGE - .8, EDGE, UNDER, BED - 1); if (!open) wall(END - ON - .8, END - ON, EDGE - .8, FAR, UNDER, BED - 1); wall(END - ON, END, EDGE, FAR, UNDER, MOUTH);
  wall(END, NEAR, P0, FAR, UNDER, CEIL);
  for (const x of COLUMNS) list.push([x - .15, x + .15, COLUMN_Z - .15, COLUMN_Z + .15, CEIL, PLAT]);
  if (paved) list.push([...PAD, H]);
  for (const [z0, z1, top] of [[GATE.z, Z1, GATE.high], [Z0, GATE.side, GATE.high - .1]]) list.push([GATE.x - GATE.half, GATE.x + GATE.half, z0, z1, PLAT + top, PLAT]);
  list.turnstiles = [{ x: GATE.x, z: 0, y: PLAT, half: Z1 }];
  list.tight = [[NEAR - .9, XL, Z0, Z1, PLAT, LOW + .1], [XL - .1, XL + 2.4, Z0, Z1, LOW, -.8]];
  list.pits = [[X0 - T, X1, Z0 - T, Z1 + T]];
  list.deep = [[NEAR, X0, Z0 - 1, Z1 + 1], [END - ON - 1, NEAR + 1.6, P0 - .9, FAR + .9]];
  return list;
};
export const subwaySolid = solid(false, true), subwayPavedSolid = solid(true, false);

// ---- A length of tunnel ----
// Along x, LONG from end to end, with the track down the middle of it. end: it stops there, at -x
const LONG = 14, HALF = (FAR - EDGE) / 2, DIM = 0x2a2440, NIGHT = 0x0b0814;
const tunnelSolid = (end) => {
  const list = [[-LONG / 2, LONG / 2, -HALF, HALF, BED, BED - 1]], wall = (x0, x1, z0, z1, bottom) => list.push([x0, x1, z0, z1, -.5, bottom, -.5, undefined, true]);
  wall(-LONG / 2, LONG / 2, -HALF - .8, -HALF, BED - 1); wall(-LONG / 2, LONG / 2, HALF, HALF + .8, BED - 1); wall(-LONG / 2, LONG / 2, -HALF, HALF, MOUTH);
  if (end) wall(-LONG / 2 - .8, -LONG / 2, -HALF, HALF, BED - 1);
  list.deep = [[-LONG / 2 - .5, LONG / 2 + .5, -HALF - .9, HALF + .9]];
  return list;
};
export const subwayTunnelSolid = tunnelSolid(false), subwayTunnelEndSolid = tunnelSolid(true);
// the track: ties on a dark bed, two rails, and the covered third one against the wall. mid: the middle of it
function track({ box }, m, x0, x1, mid, tie = .72) {
  box(m, 0x2b2540, x0, x1, BED - .1, BED, mid - HALF - .1, mid + HALF + .1, 0);
  for (let x = x0 + tie / 2; x < x1; x += tie) box(m, 0x5b4038, x - .13, x + .13, BED - .02, BED + .07, mid - 1.1, mid + 1.1, -.014);
  for (const z of [mid - .72, mid + .72]) { box(m, 0x6c6786, x0, x1, BED + .05, BED + .17, z - .035, z + .035, 0); box(m, 0xc9c6dc, x0, x1, BED + .17, BED + .19, z - .04, z + .04, 0); }
  box(m, 0x8b6a2a, x0, x1, BED + .1, BED + .26, mid + HALF - .32, mid + HALF - .18, 0);
}
export function subwayTunnelGeometry({ end = false } = {}) {
  const kit = shapes(), { box, at } = kit, m = at(0, 0, 0), a = -LONG / 2, b = LONG / 2;
  for (const z of [-HALF - .3, HALF]) box(m, DIM, a, b, BED - .1, MOUTH + .2, z, z + .3, 0);
  box(m, DIM, a, b, MOUTH, MOUTH + .2, -HALF - .3, HALF + .3, 0);
  track(kit, m, a, b, 0, .7);
  // iron ribs round it, two pipes along one side, and a lamp on the other, half way
  for (let x = a + 1.75; x < b; x += 3.5) { for (const s of [-1, 1]) box(m, 0x3d3763, x - .11, x + .11, BED, MOUTH, s > 0 ? HALF - .12 : -HALF, s > 0 ? HALF : -HALF + .12, -.014); box(m, 0x3d3763, x - .11, x + .11, MOUTH - .14, MOUTH, -HALF, HALF, -.014); }
  for (const [y, r] of [[2.5, .07], [2.72, .045]]) box(m, 0x54487a, a, b, BED + y - r, BED + y + r, HALF - .24 - r, HALF - .24 + r, 0);
  box(m, IRON, -.24, .24, BED + 2.36, BED + 2.66, -HALF, -HALF + .08, -.014);
  kit.light = 4.5; box(m, 0xffe2a0, -.17, .17, BED + 2.42, BED + 2.6, -HALF + .06, -HALF + .16, -.014); kit.light = 0;
  if (end) box(m, NIGHT, a - .08, a + .08, BED - .1, MOUTH + .2, -HALF - .3, HALF + .3, 0);
  const out = kit.finish(); out.userData.rooms = [[0, BED + 2.4, -.6]];
  return out;
}

export function subwayGeometry({ paved = false, open = false } = {}) {
  const kit = shapes(), { box, at, add } = kit, m = at(0, 0, 0);
  // tiled walls, lit by the lamps down there: fx, fz: which way they face. A green band runs along them, `band` high, and courses of tile
  const tiled = (x0, x1, z0, z1, y0, y1, band) => {
    const along = x1 - x0 > z1 - z0, e = .012, grow = (hex, a, b) => along ? box(m, hex, x0, x1, a, b, z0 - e, z1 + e, 0) : box(m, hex, x0 - e, x1 + e, a, b, z0, z1, 0);
    box(m, TILE, x0, x1, y0, y1, z0, z1, 0);
    if (band) { grow(GREEN, band, band + .18); for (let y = band - .33; y > y0 + .1; y -= .33) grow(TILE_DARK, y, y + .016); }
  };
  // the walls of the hole, with the curb round the top of them
  tiled(X0 - T, X1, Z0 - T, Z0, LOW - .1, H, H - .42); tiled(X0 - T, X1, Z1, Z1 + T, LOW - .1, H, H - .42);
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
  box(m, 0x6c6786, S0, XL + .02, LOW - .2, LOW, Z0, Z1, 0);
  kit.light = 3;   // from here on, what's lit by the lamps underground
  flight(at(S0, 0, 0), LOW); box(m, NOSE, S0 - .014, S0 + .1, LOW - .03, LOW + .012, Z0, Z1, 0);
  // the walls either side of it, and the ceiling, which slopes down with it
  const down = at(0, 0, 0, Math.PI);   // (a frame where x is how far along it is)
  box(m, TILE, NEAR, S0 + .01, PLAT - .1, -.01, Z0 - .3, Z0, 0); box(m, TILE, NEAR, S0 + .01, PLAT - .1, -.01, Z1, Z1 + .3, 0);
  kit.slab(down, TILE_DARK, [[-X0, LINTEL], [-F0, HALL], [-NEAR, HALL], [-NEAR, HALL + .3], [-F0, HALL + .3], [-X0 + .6, -.01], [-X0, -.01]], Z0 - .01, Z1 + .01, 0);
  for (const s of [1, -1]) kit.slab(down, GREEN, [[-S0, LOW + 1.25], [-F0, PLAT + 1.25 + RISE], [-NEAR, PLAT + 1.25 + RISE], [-NEAR, PLAT + 1.43 + RISE], [-F0, PLAT + 1.43 + RISE], [-S0, LOW + 1.43]], ...(s > 0 ? [Z1 - .012, Z1 + .01] : [Z0 - .01, Z0 + .012]), 0);

  // the hallway at the bottom: its floor, the same slabs as the platform, a dark foot to its walls, courses of tile, and a lamp in its ceiling
  box(m, 0x4f4a6b, NEAR, F0 + .02, PLAT - .2, PLAT - .01, Z0, Z1, 0);
  for (let i = 0; i < 2; i++) box(m, [0x8f8bab, 0x9b96b6][i], NEAR + i * HALLWAY / 2 + .015, NEAR + (i + 1) * HALLWAY / 2 - .015, PLAT - .05, PLAT, Z0 + .015, Z1 - .015, 0);
  for (const e of [1, -1]) {
    const strip = (hex, y0, y1, d) => box(m, hex, NEAR, F0 - .02, y0, y1, e > 0 ? Z0 - .01 : Z1 - d, e > 0 ? Z0 + d : Z1 + .01, 0);
    strip(GREEN_DARK, PLAT, PLAT + .22, .03); for (let y = PLAT + .6; y < HALL - .1; y += .38) if (Math.abs(y - PLAT - 1.34 - RISE) > .12) strip(TILE_DARK, y, y + .018, .012);
  }
  kit.light = 4.5; box(m, 0xffe2a0, F0 - 2.3, F0 - .9, HALL - .08, HALL - .01, -.12, .12, -.018); kit.light = 3;

  // the turnstile: a steel cabinet with a green top, a yellow stripe at either end and a screen on it that says whether he can go, and the barrier across from it
  {
    const { x, half, z, side, high } = GATE, a = x - half, b = x + half, STEEL = 0xaeb0c8, top = PLAT + high;
    box(m, STEEL, a + .03, b - .03, PLAT + .08, top - .06, z + .02, Z1, -.02); box(m, 0x6c6786, a + .06, b - .06, PLAT, PLAT + .1, z + .05, Z1, 0); box(m, GREEN, a, b, top - .07, top, z - .01, Z1, -.02);
    box(m, 0x8a86a6, a + .12, b - .12, PLAT + .2, PLAT + .66, z + .008, z + .03, 0); box(m, 0x6c6786, x - .16, x + .16, PLAT + .76, top - .07, z + .004, z + .03, 0);
    box(m, STEEL, a + .05, b - .05, PLAT + .18, top - .16, Z0, side - .05, -.018); box(m, GREEN, a, b, top - .17, top - .1, Z0, side, -.018);
    for (const [e, s] of [[a + .03, -1], [b - .03, 1]]) {
      const face = (hex, y0, y1, z0, z1, d) => box(m, hex, s < 0 ? e - d : e - .01, s < 0 ? e + .01 : e + d, y0, y1, z0, z1, 0);
      face(NOSE, PLAT + .2, PLAT + .3, z + .02, Z1, .006); face(BLACK, top - .34, top - .12, z + .07, Z1 - .07, .008);
    }
  }

  // ---- The station ----
  const front = (z0, z1, y0 = PLAT - .1) => box(m, TILE, NEAR, NEAR + .3, y0, CEIL + .1, z0, z1, 0);   // the wall he comes in through
  box(m, TILE, END - .3, NEAR + .3, PLAT - .1, CEIL + .1, P0 - .3, P0, 0); front(P0, Z0); front(Z1, EDGE); front(Z0, Z1, HALL);
  box(m, TILE, END - .1, NEAR + .1, BED - .1, CEIL + .1, FAR, FAR + .3, 0);
  box(m, TILE, END - .3, END, PLAT - .1, CEIL + .1, P0, EDGE, 0);
  for (const x of [NEAR, END - .3]) box(m, TILE, x, x + .3, MOUTH, CEIL + .1, EDGE - .01, FAR + .3, 0);
  // green bands round the walls, a dark foot to them, and lines between the courses of tile
  const round = (hex, y0, y1, e, track = true) => {
    box(m, hex, END, NEAR, y0, y1, P0 - .01, P0 + e, 0);
    for (const [z0, z1] of [[P0, Z0 - .1], [Z1 + .1, EDGE]]) box(m, hex, NEAR - e, NEAR + .01, y0, y1, z0, z1, 0);
    box(m, hex, END - .01, END + e, y0, y1, P0, EDGE, 0);
    if (track) box(m, hex, END, NEAR, y0, y1, FAR - e, FAR + .01, 0);
  };
  round(GREEN, PLAT + 2.62, PLAT + 2.86, .03); round(GREEN_LIGHT, PLAT + 2.9, PLAT + 2.94, .03); round(GREEN_DARK, PLAT, PLAT + .22, .03, false);
  for (let y = PLAT + .6; y < PLAT + 2.5; y += .38) round(TILE_DARK, y, y + .018, .012);
  // the doorway's frame
  for (const z of [Z0 - .12, Z1]) box(m, GREEN, NEAR - .05, NEAR + .02, PLAT, HALL + .12, z, z + .12, -.016);
  box(m, GREEN, NEAR - .05, NEAR + .02, HALL, HALL + .12, Z0, Z1, -.016);
  // the platform: big slabs, and a yellow strip along its edge
  box(m, 0x4f4a6b, END, NEAR, BED - .1, PLAT - .01, P0 - .05, EDGE - .06, 0); box(m, STONE, END, NEAR, PLAT - .2, PLAT, EDGE - .2, EDGE, -.018);
  const long = (NEAR - END) / 16, deep = (EDGE - .62 - P0) / 3;
  for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) box(m, [0x8f8bab, 0x9b96b6, 0x86819f][(i * 2 + k * 5 + (i >> 2)) % 3], END + i * long + .015, END + (i + 1) * long - .015, PLAT - .05, PLAT, P0 + k * deep + .015, P0 + (k + 1) * deep - .015, 0);
  box(m, NOSE, END, NEAR, PLAT - .05, PLAT + .012, EDGE - .6, EDGE - .17, 0);
  for (let x = END + .25; x < NEAR; x += .5) for (const z of [EDGE - .49, EDGE - .28]) box(m, 0xd99a2b, x - .07, x + .07, PLAT, PLAT + .024, z - .05, z + .05, 0);
  const b0 = END - ON, b1 = NEAR + STUB; track(kit, m, b0, b1, (EDGE + FAR) / 2);
  // the tunnels at both ends, going off into the dark
  kit.light = 0;
  for (const [x0, x1, end] of [[b0, END - .3, b0], [NEAR + .3, b1, b1]]) {
    const dim = end === b0 ? DIM : NIGHT, edge = open && end === b0 ? 0 : .1;
    box(m, dim, x0 - edge, x1, BED - .1, MOUTH + .2, EDGE - .3, EDGE, 0); box(m, dim, x0 - edge, x1 + .1, BED - .1, MOUTH + .2, FAR, FAR + .3, 0); box(m, dim, x0 - edge, x1 + .1, MOUTH, MOUTH + .2, EDGE - .3, FAR + .3, 0);
    if (edge) box(m, NIGHT, end - .08, end + .08, BED - .1, MOUTH + .2, EDGE - .3, FAR + .3, 0);
  }
  kit.light = 3;
  for (const [x, s] of [[NEAR, -1], [END, 1]]) { const a = Math.min(x, x + s * .05), b = Math.max(x, x + s * .05); box(m, GREEN_DARK, a, b, MOUTH, MOUTH + .16, EDGE, FAR, -.016); box(m, GREEN_DARK, a, b, PLAT, MOUTH + .16, EDGE - .14, EDGE, -.016); box(m, GREEN_DARK, a, b, BED, MOUTH + .16, FAR - .14, FAR, -.016); }
  // the ceiling, with a beam across it at each column
  box(m, 0xa9a2b8, END - .3, NEAR + .3, CEIL, CEIL + .25, P0 - .01, FAR + .3, 0);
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
  for (const x of [NEAR - 8.35, NEAR - 18.35, NEAR - 28.35]) { name(at(x, 0, FAR, Math.PI), .4); name(at(x, 0, P0, 0), .27); }
  // the lamps: long ones along the ceiling, one over each half of the stairs
  kit.light = 4.5; const LAMP = 0xffe2a0;
  for (const x of LAMPS) box(m, LAMP, x - .75, x + .75, CEIL - .1, CEIL - .02, LAMP_Z - .11, LAMP_Z + .11, -.018);
  box(m, LAMP, (X0 + XL) / 2 - .45, (X0 + XL) / 2 + .45, LOW + 1.95, LOW + 2.07, Z1 - .07, Z1 - .01, -.014); box(m, LAMP, NEAR - .07, NEAR - .01, HALL + .2, HALL + .29, -.4, .4, -.014);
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
  for (const z of [A, B]) for (let i = 0; i < BAYS; i++) { panel(C + i * step, z, C + (i + 1) * step, z); if (i) post(C + i * step, z); }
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
  // (where its lamps light him: see lamplight.js)
  out.userData.rooms = [[(X0 + XL) / 2, LOW + 1.9, 0], [(S0 + F0) / 2, (LOW + PLAT) / 2 + 1.9, 0], [(F0 + NEAR) / 2, HALL - .7, 0], ...LAMPS.map((x) => [x, CEIL - .9, LAMP_Z])];
  return out;
}
