// ---------- Corner walkup ----------
// A four-storey New York corner building in dark red brick: a bodega at street level and three floors of flats over it, under a heavy orange
// cornice. Drawn like the brownstones it stands beside: few, chunky, bold shapes, flat clashing colours and thick dark outlines.
//
// Its front faces +z and is 9 m wide; its other finished side faces +x, for the corner. It comes right out to the pavement, in line with the
// brownstones' fences, so it closes off the end of their row. The fire escape on the front can be climbed: stairs zigzagging from floor
// to floor, and a ladder over the cornice to the roof. The ladder down to the pavement is pulled up, so it can't be got onto from the street.
//
// It's hollow where people go: the front door, left of the shop, opens on a hall with stairs at the back of it, up to the main character's
// flat, which is the whole top floor. All of that is sized to the characters, who are 1.7 m tall. The bodega is a shop to walk
// round, its door cut across the corner to face both streets. The other flats are solid.
import * as THREE from 'three';
import { shapes, lettering, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';

export const WALKUP_WIDTH = 9;
const HALF = WALKUP_WIDTH / 2, FRONT = 8.25, BACK = -5, DEEP = -1;
const FLOORS = [3.7, 7, 10.3], RISE = 3.3, ROOF = 14.5, TOP = 14.8, OVER = .9;   // OVER: how far the cornice stands out
// the fire escape: half its length, how deep each of its two lanes is, and its stairs, in the outer lane and then the inner
const LONG = 2.6, LANE = 1.4, DEPTH = LANE + 1.1, CLEAR = .38, STAIR = 1.3, TREADS = 10, GO = STAIR * 2 / 9, LADDER_X = -2.1;   // CLEAR: the flight nearest the wall keeps this far off it, past the window frames

const C = {
  brick: 0x9e2b42, brickLight: 0xb93e4c, brickDark: 0x6d1c3c, course: 0xd98a5e, base: 0x5d1a44, pier: 0xa8443c, lintel: 0x4a2036, sill: 0xe39a72, roof: 0x43365f,
  cornice: 0xe8703a, corniceLight: 0xff9a55, corniceDark: 0xa8432f, sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff, cream: 0xefdcae,
  yellow: 0xffd021, red: 0xf23a3a, green: 0x18cc5e, greenDark: 0x0a8f56, metal: 0xb9c3dc, metalDark: 0x6f7aa3, wood: 0xb0683c, woodDark: 0x74402f, door: 0x2f6fd0, doorDark: 0x1d4596, ice: 0xeaf6ff,
};

// the bodega's corner: CUT is how much of it is cut off, and SLANT the frame of the slanting wall there. Its windows: [middle, half width], along each wall
const CUT = 1.7, SLANT = { x: HALF - CUT / 2, z: FRONT - CUT / 2, turn: Math.PI / 4 }, LONGWISE = CUT / Math.SQRT2, ENTRY = { w: 1.25, h: 2.25 };
const FACADE = [[-1.1, .85], [1.3, .9]], FLANK = [[-4.9, 1.3]], PANE = [.95, 2.5];
const COLUMNS = [-3.55, -1.2, 1.2, 3.55], OPEN = -1.2;   // the front windows, and the one in the flat that stands open on the fire escape
// Whether anyone can get into the flat at the top. While it's false its door and its window on the fire escape are shut and can't be opened, and its windows are ordinary ones, not to be seen through; everything in it is still there.
const FLAT_OPEN = false;
const SIDE = [[-7.1, 1], [-5.35, 0], [-3.6, 1], [-.7, 1], [1.3, 0], [3.5, 1]];   // the side's, along it towards the back; 0 is bricked up
const DOOR = { x: -3.3, w: 1.2, h: 2.25 }, FLAT = { x: -2.35, w: 1.3, h: 2.15 };   // the front door and the flat's
const SHOP = { left: [-2.07, -1.75, 2.95, 7.6, 1.9], aisle: [.1, .75, 3.7, 6.6, 1.45], counter: [2.65, 3.2, 3.2, 5.5, 1.0], chest: [3.55, 4.27, .1, 1.7, .9], coolers: [-.1, 3.3, -1.17, -.5, 2.3], island: [1, 2.3, .8, 1.4, 1.2] };   // the shop's shelves and so on: [x0, x1, z0, z1, height] (a little off the walls, so that they keep their backs when those are cut away)
// inside: the hall and stairs run up the left. T: the thickness of a wall. WELL: the stairs' right side; from their foot (Z0) to the half landing (Z1) and its back (Z2). MID: the banisters between the flights
const T = .2, IN = HALF - T, HALL = -2.3, WELL = -.4, MID = (WELL - IN) / 2, Z0 = 1, Z1 = -2.6, Z2 = -4.3, LAND = 2.6, CEIL = 13.2, BED_BACK = -1.2, ARCH = [-.1, 1.2];
const FLIGHTS = [[0, 3.7, 8], [3.7, 3.3, 7], [7, 3.3, 7]].flatMap(([y, rise, n]) => [0, 1].map((k) => ({ y: y + k * rise / 2, step: rise / 2 / n, n, second: k, ground: !y, x0: k ? MID + .1 : -IN, x1: k ? WELL : MID - .1 })));
const tread = (f, k) => { const go = (Z0 - Z1) / (f.n - 1), z = f.second ? Z1 + (k - 1) * go : Z0 - k * go; return [f.x0, f.x1, z, z + go, f.y + k * f.step]; };
// the flat's furniture, for both its shape and what's in the way: [x0, x1, z0, z1, height]
const ROOM = { bed: [2.05, 4.1, -1.04, .46, .55], couch: [1.9, 3.9, 6.9, 7.9, .5], couchBack: [1.9, 3.9, 7.55, 7.9, 1.0], table: [2.3, 3.5, 5.15, 5.8, .42], tv: [2.2, 3.6, 2.88, 3.33, .55], counter: [-4.25, -3.6, 3.1, 5.6, .95], fridge: [-4.25, -3.5, 5.65, 6.4, 1.9], crate: [-1.65, -.75, 7.5, 8.0, .33], dresser: [-.14, .36, -1.04, .28, .95], shelf: [-1.42, -.62, 2.86, 3.19, 1.7] };

// Each piece of furniture has a number, so that it can fade out of the way when it comes between him and the camera (see `gone` in models.js).
// DRAWN: how high it's drawn, if that's higher than what he can stand on
export const PIECES = { bed: 1, couch: 2, couchBack: 2, table: 3, tv: 4, counter: 5, fridge: 6, crate: 7, dresser: 8, shelf: 9, leaves: 10, rail: 30, awning: 29 }, STOCK = { left: 11, aisle: 12, counter: 13, chest: 14, coolers: 15, island: 16 }, DRAWN = { 1: 1.1, 4: 1.4, 5: 2.25, 8: 1.25, 13: 1.45 };

// What can be stood on, what's in the way and what can be climbed (see solid.js)
export const walkupSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end, frame) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end), frame]);
  const wall = (...b) => { const i = list.length; add(...b); list[i][8] = true; return list[i]; };   // (one the camera can't see through, however thin)
  const [G2, , G4] = FLOORS, W = .54;
  // the hall, and the shop and the rest of the ground floor beside it
  wall(-HALF, -IN, BACK, F, TOP); wall(-HALF, DOOR.x - DOOR.w / 2, F - T, F, G2 - .3); wall(DOOR.x + DOOR.w / 2, HALL, F - T, F, G2 - .3); wall(-IN, HALL, F - T, F, G2 - .3, DOOR.h);
  add(-HALF, HALF, BACK, F, 0); add(HALL + T, HALF, BED_BACK, F - T, .03);
  add(WELL, HALF, BACK, BED_BACK, G2 - .2); add(-HALF, WELL, BACK, Z2, ROOF);
  // the shop's walls, and what's in it
  const LOW = G2 - .3;
  wall(HALL, HALL + T, LAND, F, LOW); wall(HALL, WELL + T, LAND, LAND + .1, LOW); wall(WELL, WELL + T, Z2, LAND + .1, LOW);
  wall(HALL, HALF - CUT, F - T, F, LOW); wall(HALF - T, HALF, BACK, F - CUT, LOW);
  for (const d of [-1, 1]) wall(d < 0 ? -LONGWISE : ENTRY.w / 2, d < 0 ? -ENTRY.w / 2 : LONGWISE, -T, 0, LOW, undefined, undefined, SLANT);
  wall(-LONGWISE, LONGWISE, -T, 0, LOW, ENTRY.h, undefined, SLANT);
  const piece = (n, x0, x1, z0, z1, h, y = 0) => { const b = wall(x0, x1, z0, z1, y + h, y || undefined); b[9] = n; b[10] = lift(y + (DRAWN[n] || h)); };
  for (const k in SHOP) piece(STOCK[k], ...SHOP[k]);
  // the floors: other people's flats, solid, and the landings outside them
  add(WELL, HALF, BACK, F, G4, G2 - .3); add(-HALF, WELL, LAND, F, G4, G2 - .3); for (const y of FLOORS) add(-IN, WELL, Z0, LAND, y, y - .3);
  for (const f of FLIGHTS) for (let k = 1; k < f.n; k++) { const b = tread(f, k); wall(...b, f.ground ? undefined : b[4] - .35); }
  for (const f of FLIGHTS) if (!f.second) { const y = f.y + f.n * f.step, end = y + f.n * f.step; wall(-IN, WELL, Z2, Z1, y, f.ground ? undefined : y - .3); add(MID - .1, MID + .1, Z1, Z0, y + .9, f.y - .3, f.y + .9); add(MID - .1, MID + .1, Z1, Z0, y + .9, y - .3, end + .9); }
  add(-IN, MID + .1, Z0 - .08, Z0, G4 + .95, G4 - .3);
  // the flat
  wall(-HALF, HALF, F - T, F, G4 + .6, G4); wall(-HALF, HALF, F - T, F, ROOF, G4 + 2.55);
  { let x = -HALF; for (const c of [OPEN]) { wall(x, c - W, F - T, F, ROOF, G4); x = c + W; } wall(x, HALF, F - T, F, ROOF, G4); }
  wall(IN, HALF, BACK, F, ROOF, G4); add(WELL, HALF, BACK, BED_BACK, ROOF, G4);
  wall(WELL - .1, WELL + .1, BED_BACK, LAND, ROOF, G4);
  const across = (x0, x1, ...rest) => wall(x0, x1, LAND - .1, LAND + .1, ...rest);
  across(-HALF, FLAT.x - FLAT.w / 2, ROOF, G4); across(FLAT.x + FLAT.w / 2, ARCH[0], ROOF, G4); across(ARCH[1], HALF, ROOF, G4); across(-HALF, HALF, ROOF, G4 + FLAT.h);
  for (const k in ROOM) piece(PIECES[k], ...ROOM[k], G4);
  piece(PIECES.leaves, OPEN - W, OPEN + W, F - .75, F - T, .01, G4); list[list.length - 1][10] = lift(G4 + 2.55);   // the open window's two halves: nothing to walk into, but they fade as well
  add(-HALF, HALF, BACK, F, ROOF, CEIL);
  add(OPEN - W, OPEN + W, F - T, F, G4 + 2.55, G4 + .6); list[list.length - 1][8] = 'air';   // the camera stays in when he climbs out of the window
  if (!FLAT_OPEN) wall(OPEN - W, OPEN + W, F - T, F, G4 + 2.55, G4 + .6);
  add(-HALF, HALF + OVER, F - .5, F + OVER, TOP, TOP - 1); add(HALF - .5, HALF + OVER, BACK, F, TOP, TOP - 1); add(-HALF, -HALF + .3, BACK, F, TOP, ROOF); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF);
  const [a, b, c] = FLOORS, D = DEPTH, S = STAIR;
  add(-LONG, LONG, F, F + D, a, a - .1);
  add(-LONG, LONG, F, F + LANE, b, b - .1); add(-LONG, -S, F + LANE, F + D, b, b - .1); add(S - .02, LONG, F + LANE, F + D, b, b - .1);
  add(-LONG, LONG, F + LANE, F + D, c, c - .1); add(-LONG, -S + .02, F, F + LANE, c, c - .1); add(S, LONG, F, F + LANE, c, c - .1);
  for (let k = 1; k < TREADS; k++) {
    const x = -S + (k - 1) * GO, y = k * RISE / TREADS;
    add(x, x + GO, F + LANE + .04, F + D, a + y, a + y - .3); add(-x - GO, -x, F, F + LANE - .04, b + y, b + y - .3);
  }
  for (const y of FLOORS) {
    add(-LONG, LONG, F + D - .06, F + D + .02, y + .95, y - .1);
    for (const s of [-1, 1]) add(s * LONG - .04, s * LONG + .04, F, F + D, y + .95, y - .1);
  }
  // the shop: awnings, and what stands outside
  add(HALL + .2, HALF - CUT + .4, F, F + 1.08, 2.78, 2.1, 2.34); add(-LONGWISE - .2, LONGWISE + .2, 0, 1.08, 2.78, 2.1, 2.34, SLANT); add(-F + CUT - .4, -3.4, 0, 1.08, 2.78, 2.1, 2.34, { x: HALF, z: 0, turn: Math.PI / 2 });
  add(HALF, HALF + .5, .45, .95, .72);
  // on the roof: the water tank, and the hut over the stairs (they stop at the roof, or they'd be in the way all the way down inside)
  add(-3.1, -.5, -3.4, -.8, ROOF + 3.5, ROOF + 1.2); for (const x of [-2.7, -.9]) for (const z of [-3, -1.2]) add(x - .1, x + .1, z - .1, z + .1, ROOF + 1.2, ROOF);
  add(1.2, 3.4, -3.6, -.9, ROOF + 2.3, ROOF);
  // ladders: { x, z, turn, bottom, top }, climbed facing away from the way they're turned
  list.ladders = [{ x: LADDER_X, z: F + OVER + .16, turn: 0, bottom: lift(c), top: lift(TOP) }];
  // the hall and the stairs, where the camera has little room: [x0, x1, z0, z1, bottom, top]
  list.tight = [[-IN, HALL, LAND, F - T, lift(0), lift(G2)], [-IN, WELL, Z2, LAND, lift(0), lift(CEIL)]];
  // the main character's flat, where the camera goes through the walls: its rooms, like the above
  // the bodega, the same: two rooms that overlap, for the shape it is, with its corner cut off
  list.shop = Object.assign([[HALL + T, IN, LAND + .1, F - T, lift(.03), lift(LOW)], [WELL + T, IN, BED_BACK, F - T, lift(.03), lift(LOW)]], { joined: true, corner: [SLANT.x - T / Math.SQRT2, SLANT.z - T / Math.SQRT2, SLANT.turn] });
  list.home = [[-IN, IN, LAND + .1, F - T, lift(G4), lift(CEIL)], [WELL + .1, IN, BED_BACK, LAND - .1, lift(G4), lift(CEIL)]];
  // doors, hung on their left side as you go in: where the middle is, the way you go in (turn 0: towards -z), width and height. way: 1 if it only opens inwards. wide: how far it opens, if not as far as most
  // leads: a door that takes him somewhere else instead of opening, [x, z, height, the way he then faces]; says: the word for it. The building's front door and his flat's lead to each other
  list.doors = [{ x: SLANT.x - .07, z: SLANT.z - .07, turn: SLANT.turn, y: lift(0), w: ENTRY.w, h: ENTRY.h, color: C.red, dark: 0x9c1f3a, window: true }, { x: DOOR.x, z: F - T / 2, turn: 0, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.door, dark: C.doorDark, window: true, way: 1, says: 'Enter', locked: !FLAT_OPEN, leads: [FLAT.x, LAND + 1.1, lift(G4), .6] }, { x: FLAT.x, z: LAND, turn: Math.PI, y: lift(G4), w: FLAT.w, h: FLAT.h, color: C.red, dark: 0x9c1f3a, way: 1, says: 'Exit', leads: [DOOR.x, F + 1.5, lift(0), Math.PI / 2] },
    { x: (ARCH[0] + ARCH[1]) / 2, z: LAND, turn: 0, y: lift(G4), w: ARCH[1] - ARCH[0], h: FLAT.h, color: C.cream, dark: 0xc9a06a, way: 1, wide: 1.55 }];
  return list;
})();

export function walkupGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, D = DEPTH;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  // the two finished sides, each a frame with x along the wall and z out from it
  const front = at(0, 0, F), side = at(HALF, 0, 0, Math.PI / 2);   // (along the side, x is how far towards the back)
  // a course round both, standing `e` out
  const course = (hex, e, y0, y1, ink = -.05) => { box(null, hex, HALF - .06, HALF + e, y0, y1, BACK, F + e, ink); box(null, hex, -HALF, HALF + e, y0, y1, F - .06, F + e, ink); };
  // a sheet of wall with openings [x0, x1, y0, y1] in it: flat, or `deep` thick from there out
  function sheet(m, hex, x0, x1, y0, y1, holes = [], deep = 0) {
    const rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].map(([x, y]) => new THREE.Vector2(x, y)), shape = new THREE.Shape(rect(x0, x1, y0, y1));
    for (const h of holes) shape.holes.push(new THREE.Path(rect(...h).reverse()));
    add(deep ? new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }) : new THREE.ShapeGeometry(shape), hex, m, 0);
  }
  const [G2, G3, G4] = FLOORS, W = .54, pane = (x) => [x - W, x + W, G4 + .6, G4 + 2.55], seen = SIDE.filter(([x, open]) => open && x < 2).map(([x]) => x);   // seen: the side windows of the flat, which can be seen through
  const back = at(0, 0, BACK, Math.PI), left = at(-HALF, 0, 0, -Math.PI / 2);

  // ---- the walls ----
  const doorway = [DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, 0, DOOR.h], LOW = G2 - .3;
  const slant = at(SLANT.x, 0, SLANT.z, SLANT.turn), entry = [-ENTRY.w / 2, ENTRY.w / 2, 0, ENTRY.h], shopPane = ([x, w]) => [x - w, x + w, ...PANE];
  sheet(front, C.base, -HALF, HALF - CUT, DEEP, LOW, [doorway, ...FACADE.map(shopPane)]); sheet(side, C.base, CUT - F, -BACK, DEEP, LOW, FLANK.map(shopPane)); sheet(slant, C.base, -LONGWISE, LONGWISE, DEEP, LOW, [entry]);
  kit.storey(C.brickDark, [[HALF - CUT, F], [HALF, F - CUT], [HALF, F]], LOW - .01, LOW + .05);   // the underside of the flats, over the shop's door
  for (const [x, z] of [[HALF - CUT, F], [HALF, F - CUT]]) add(new THREE.CylinderGeometry(.045, .045, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  sheet(back, C.base, -HALF, HALF, DEEP, LOW); sheet(left, C.base, BACK, F, DEEP, LOW);
  sheet(front, C.brick, -HALF, HALF, LOW, TOP - .9, COLUMNS.map(pane)); sheet(side, C.brick, -F, -BACK, LOW, TOP - .9, seen.map(pane)); sheet(back, C.brick, -HALF, HALF, LOW, TOP - .9); sheet(left, C.brick, BACK, F, LOW, TOP - .9);
  for (const [x, z] of [[-HALF, F], [HALF, F], [HALF, BACK], [-HALF, BACK]]) { const y = x > 0 && z > 0 ? LOW : DEEP; add(new THREE.CylinderGeometry(.05, .05, TOP - y, 6, 14).translate(x, (TOP + y) / 2, z), INK); }
  for (const y of FLOORS) { course(C.course, .025, y + .52, y + .6, 0); course(C.course, .025, y + 2.62, y + 2.7, 0); }   // thin lines of pale brick at the sills and lintels
  course(C.brickDark, .13, FLOORS[0] - .32, FLOORS[0] - .06);
  kit.proud = true;
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .62], [.34, 1, .55], [-.18, 2, .5]]) if (rand() < .85) box(m, k % 2 ? C.brickLight : C.brickDark, x + u - w / 2, x + u + w / 2, y + k * .27, y + k * .27 + .21, 0, .035, .022); };
  for (const [x, y] of [[-4, 6.6], [3.55, 9.9], [-3.95, 12.9], [0, 13.0]]) bricks(front, x, y);
  for (const [x, y] of [[-7.6, 6.7], [-4, 9.8], [.5, 6.6], [3.9, 10], [-1.9, 13], [4.2, 4.2]]) bricks(side, x, y);
  for (const [z, y] of [[6.8, 5.2], [6, 8.4], [7.2, 11.4]]) bricks(at(-HALF, 0, 0, -Math.PI / 2), z, y);

  // ---- windows, as on the brownstones, under a flat dark lintel; some with an air conditioner ----
  function windowAt(m, w, h, { cool = false, sill = true, through = false, open = false } = {}) {
    const x = w / 2, f = .12, own = .02 + .96 * rand();
    if (through) { for (const [a, b, c, d] of [[-x - .06, -x + .02, -.02, h + .04], [x - .02, x + .06, -.02, h + .04], [-x, x, h - .02, h + .04], [-x, x, -.02, .02]]) box(m, C.sash, a, b, c, d, -.22, .07, .02); }
    else box(m, C.sash, -x - .06, x + .06, -.02, h + .04, 0, .06, .045);
    if (!through) { kit.light = 1 + own; box(m, C.glass, -x, x, 0, h, 0, .08, 0);
    const g = Math.min(w * .3, .4), y = h * (cool ? .55 : .12);
    kit.light = 2 + own; slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.35, y + h * .26], [-x * .75 + g * .8, y + h * .26]], 0, .088, 0); }
    kit.light = 0; if (open) kit.piece = PIECES.leaves; if (open) for (const d of [-1, 1]) { const leaf = put(m, d * (x - .02), 0, -.2, d < 0 ? Math.PI / 2 + .25 : Math.PI / 2 - .25); for (const [a, b, c, e] of [[0, .07, 0, h], [x - .1, x - .03, 0, h], [0, x - .03, 0, .08], [0, x - .03, h - .08, h], [0, x - .03, h / 2 - .035, h / 2 + .035]]) box(leaf, C.sash, a, b, c, e, -.03, .03, -.015); } kit.piece = 0;
    if (!open) for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, h, .08, .17, .02);
    if (!open) { box(m, C.sash, -x, x, 0, f, .08, .165, .02); box(m, C.sash, -x, x, h - f, h, .08, .165, .02); box(m, C.sash, -x, x, h * .5 - .06, h * .5 + .06, .08, .19, .02); }
    if (sill) box(m, C.sill, -x - .16, x + .16, -.17, 0, 0, .28);
    box(m, C.lintel, -x - .22, x + .22, h + .06, h + .36, 0, .2); box(m, C.brickLight, -x - .28, x + .28, h + .36, h + .46, 0, .28);
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  const blind = (m, w, h) => { box(m, C.brickDark, -w / 2, w / 2, 0, h, 0, .025, .03); box(m, C.sill, -w / 2 - .16, w / 2 + .16, -.17, 0, 0, .2); box(m, C.lintel, -w / 2 - .22, w / 2 + .22, h + .06, h + .36, 0, .16); };   // bricked up long ago
  for (const y of FLOORS) {
    for (const x of COLUMNS) windowAt(put(front, x, y + .6, 0), 1.08, 1.95, { cool: y !== G4 && Math.abs(x) > 2 && rand() < .55, sill: Math.abs(x) > 2, through: FLAT_OPEN && y === G4, open: FLAT_OPEN && y === G4 && x === OPEN });
    for (const [x, open] of SIDE) if (open) windowAt(put(side, x, y + .6, 0), 1.08, 1.95, { cool: y !== G4 && rand() < .4, through: FLAT_OPEN && y === G4 && seen.includes(x) }); else blind(put(side, x, y + .6, 0), 1.0, 1.95);
    for (const x of [-2.7, 0, 2.7]) windowAt(at(x, y + .6, BACK, Math.PI), 1.08, 1.95);
  }

  // ---- the cornice, round both sides ----
  course(C.corniceDark, .1, TOP - 1.62, TOP - .5); course(C.cornice, .22, TOP - 1.72, TOP - 1.54);
  course(C.cornice, .7, TOP - .52, TOP - .26); course(C.corniceLight, OVER, TOP - .26, TOP, -.06);
  const bracket = (m) => slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(.13, 0, 0)), C.corniceLight, [[0, 0], [.2, .03], [.32, .22], [.36, .5], [.6, .72], [.6, .98], [0, .98]], 0, .26, -.035);
  for (const x of [-4.25, -2.15, 0, 2.15, 4.3]) bracket(put(front, x, TOP - 1.52, .08));
  for (let x = -8; x < 5; x += 2.1) bracket(put(side, x, TOP - 1.52, .08));
  for (const x of [-3.2, -1.08, 1.08, 3.2]) box(front, C.cornice, x - .62, x + .62, TOP - 1.36, TOP - .72, .1, .15, .03);
  for (let x = -6.95; x < 4.5; x += 2.1) box(side, C.cornice, x - .6, x + .6, TOP - 1.36, TOP - .72, .1, .15, .03);

  // ---- the roof: a water tank on legs, and the hut at the top of the stairs ----
  box(null, C.roof, -HALF, HALF, TOP - .4, ROOF, BACK, F, 0);
  box(null, C.brickDark, -HALF, -HALF + .3, TOP - 1, TOP, BACK, F, -.04); box(null, C.brickDark, -HALF, HALF, TOP - 1, TOP, BACK, BACK + .3, -.04);
  {
    const m = at(-1.8, ROOF, -2.1);
    for (const x of [-.9, .9]) for (const z of [-.9, .9]) box(m, IRON, x - .08, x + .08, 0, 1.2, z - .08, z + .08, -.035);
    for (const z of [-.9, .9]) box(m, IRON, -.95, .95, .5, .6, z - .05, z + .05, -.03);
    box(m, C.woodDark, -1.2, 1.2, 1.2, 1.36, -1.2, 1.2, -.05);
    add(new THREE.CylinderGeometry(1.12, 1.2, 2.1, 14).translate(0, 2.41, 0), C.wood, m, -.055);
    for (const y of [1.75, 2.45, 3.1]) add(new THREE.CylinderGeometry(1.2, 1.21, .1, 14).translate(0, y, 0), C.woodDark, m, 0);
    add(new THREE.ConeGeometry(1.42, 1.05, 14).translate(0, 3.95, 0), C.corniceDark, m, -.055); ball(m, C.corniceLight, 0, 4.5, 0, .13, -.035);
  }
  box(null, C.brickLight, 1.2, 3.4, ROOF, ROOF + 2.15, -3.6, -.9, -.055); box(null, C.corniceDark, 1.05, 3.55, ROOF + 2.15, ROOF + 2.3, -3.75, -.75, -.05);
  { const m = at(2.3, ROOF, -.9); box(m, C.doorDark, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }

  // ---- the fire escape ----
  {
    const iron = (m, x0, x1, y0, y1, z0, z1, hex = IRON) => box(m, hex, x0, x1, y0, y1, z0, z1, -.014);
    const slats = (x0, x1, z0, z1, y) => { for (let z = z0 + .05; z < z1 - .02; z += .15) iron(front, x0, x1, y - .06, y, z, z + .085, IRON_LIGHT); iron(front, x0, x0 + .06, y - .12, y - .02, z0, z1); iron(front, x1 - .06, x1, y - .12, y - .02, z0, z1); };
    const rail = (m, x0, x1) => { for (const y of [.12, .52, .9]) iron(m, x0, x1, y, y + .055, -.03, .03); const n = Math.max(1, Math.round((x1 - x0) / .27)); for (let i = 0; i <= n; i++) { const x = x0 + .025 + (x1 - x0 - .05) * i / n; iron(m, x - .02, x + .02, -.1, .92, -.02, .02); } };
    const [a, b, c] = FLOORS, S = STAIR;
    slats(-LONG, LONG, .15, D, a);
    slats(-LONG, LONG, .15, LANE, b); slats(-LONG, -S, LANE, D, b); slats(S, LONG, LANE, D, b);
    slats(-LONG, LONG, LANE, D, c); slats(-LONG, -S, .15, LANE, c); slats(S, LONG, .15, LANE, c);
    for (const y of FLOORS) {
      rail(put(front, 0, y, D - .02), -LONG, LONG);
      for (const d of [-1, 1]) {
        rail(put(front, d * LONG, y, 0, -Math.PI / 2), 0, D);
        slab(put(front, d * (LONG - .3) + .04, y - .1, 0, -Math.PI / 2), IRON, [[0, -.85], [.1, -.85], [D - .1, -.06], [D - .1, 0], [0, 0]], 0, .07, -.02);   // a strut under each end
      }
      iron(front, -LONG, LONG, y - .13, y - .02, D - .06, D + .02);
    }
    // the stairs: up to the right in the outer lane, then back to the left in the inner one
    for (const [y0, z, z1, d] of [[a, LANE, D, 1], [b, CLEAR, LANE, -1]]) {
      const up = (x) => (x + S) / (S * 2) * RISE * .97;
      for (const w of [z + .06, z1 - .1]) slab(put(front, 0, y0, w), IRON, (d > 0 ? [[-S, -.06], [-S + .22, -.06], [S, up(S) - .24], [S, up(S)]] : [[S, -.06], [S, 0], [-S, up(S)], [-S, up(S) - .24]]), 0, .05, -.014);
      for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, y = y0 + k * RISE / TREADS; iron(front, d > 0 ? x : -x - GO, d > 0 ? x + GO : -x, y - .05, y, z + .07, z1 - .07, IRON_LIGHT); }
    }
    // the ladders: the one to the pavement, pulled up out of reach, and one up over the cornice
    const ladder = (z, y0, y1, over) => {
      const m = put(front, LADDER_X, 0, z);
      for (const d of [-1, 1]) { box(m, IRON, d * .27 - .03, d * .27 + .03, y0, y1 + .85, -.03, .03, -.018); box(m, IRON, d * .27 - .03, d * .27 + .03, y1 + .8, y1 + .86, -over, .03, -.018); box(m, IRON, d * .27 - .03, d * .27 + .03, y1, y1 + .84, -over - .03, -over + .03, -.018); }
      for (let y = y0 + .25; y < y1; y += .33) box(m, IRON_LIGHT, -.27, .27, y - .025, y + .025, -.025, .025, -.014);
    };
    ladder(D + .1, a - .5, a + 1.9, .06); ladder(OVER + .16, c, TOP, .8);
  }

  // ---- the bodega ----
  const word = (...rest) => lettering(kit, ...rest);
  // striped cloth along the front, across the corner and round to the side
  {
    const k = Math.tan(Math.PI / 8), line = [[HALL + .2, F, 0, 1], [HALF - CUT, F, k, 1], [HALF, F - CUT, 1, k], [HALF, 3.4, 1, 0]], OUT = 1.08;   // along the wall: [x, z, and which way is out]
    const quad = (hex, a, b, c, d) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)), hex);
    for (let i = 0; i < 3; i++) {
      const [p, q] = [line[i], line[i + 1]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .4) | 1, on = (u, o, y, e = 0) => { const v = p.map((s, j) => s + (q[j] - s) * u); return [v[0] + v[2] * (o + e), y, v[1] + v[3] * (o + e)]; };
      for (let j = 0; j < n; j++) {
        const u = j / n, w = (j + 1) / n, hex = j % 2 ? C.yellow : C.red, dark = j % 2 ? C.corniceLight : 0x9c1f3a;
        quad(hex, on(u, 0, 2.78), on(u, OUT, 2.34), on(w, OUT, 2.34), on(w, 0, 2.78)); quad(dark, on(w, 0, 2.75), on(w, OUT, 2.31), on(u, OUT, 2.31), on(u, 0, 2.75));
        quad(hex, on(u, OUT, 2.34), on(u, OUT, 2.1), on(w, OUT, 2.1), on(w, OUT, 2.34)); quad(dark, on(w, OUT - .02, 2.34), on(w, OUT - .02, 2.1), on(u, OUT - .02, 2.1), on(u, OUT - .02, 2.34));
      }
      for (const [y, o] of [[2.1, OUT], [2.34, OUT], [2.79, .02]]) { const a = on(0, o, y), b = on(1, o, y), g = new THREE.CylinderGeometry(.028, .028, Math.hypot(b[0] - a[0], b[2] - a[2]), 5).rotateZ(Math.PI / 2).rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])).translate((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2); add(g, INK); }
    }
    for (const [x, z, a, b] of [line[0], line[3]]) { quad(C.red, [x, 2.75, z], [x + a * OUT, 2.31, z + b * OUT], [x + a * OUT, 2.1, z + b * OUT], [x, 2.6, z]); quad(C.red, [x, 2.6, z], [x + a * OUT, 2.1, z + b * OUT], [x + a * OUT, 2.31, z + b * OUT], [x, 2.75, z]); }
  }
  // brick piers, and the frames of the windows, which are open to the shop behind
  for (const x of [-4.36, -2.24, .07, 2.5]) { const w = x < -4 ? .14 : .2; box(front, C.pier, x - w, x + w, DEEP, 2.72, 0, .14, -.04); box(front, C.brickDark, x - w - .04, x + w + .04, DEEP, .3, 0, .2, -.04); }
  for (const x of [-6.3, -3.4]) { box(side, C.pier, x - .2, x + .2, DEEP, 2.72, 0, .14, -.04); box(side, C.brickDark, x - .24, x + .24, DEEP, .3, 0, .2, -.04); }
  const glaze = (m, [x, w]) => { const [a, b] = PANE; for (const [x0, x1, y0, y1] of [[x - w - .08, x - w + .05, a - .08, b + .08], [x + w - .05, x + w + .08, a - .08, b + .08], [x - w, x + w, a - .08, a + .05], [x - w, x + w, b - .05, b + .08], [x - .03, x + .03, a, b]]) box(m, C.sash, x0, x1, y0, y1, -.1, .1, .02); };
  for (const p of FACADE) glaze(front, p); for (const p of FLANK) glaze(side, p);
  for (const d of [-1, 1]) box(slant, C.sash, d * (ENTRY.w / 2 + .05) - .07, d * (ENTRY.w / 2 + .05) + .07, 0, ENTRY.h + .1, -.12, .08, .02);
  box(slant, C.sash, -ENTRY.w / 2, ENTRY.w / 2, ENTRY.h, ENTRY.h + .1, -.12, .08, .02); box(slant, C.sill, -.8, .8, -.4, .02, -.2, .3);
  // the signs: along the front, over the corner door, and round the side
  kit.light = 4.5; box(front, C.yellow, HALL + .15, HALF - CUT + .02, 2.84, 3.54, 0, .22, -.05); kit.light = 0; word(put(front, .1, 0, 0), 'BODEGA', .5, C.red, 2.94, .22);
  box(slant, C.red, -1.08, 1.08, 2.84, 3.36, 0, .16, -.045); kit.light = 4.5; word(slant, 'OPEN', .3, C.yellow, 2.95, .16);
  box(side, C.yellow, CUT - F - .02, -3.3, 2.84, 3.54, 0, .22, -.05); kit.light = 0; word(put(side, -4.95, 0, 0), 'DELI', .5, C.red, 2.94, .22);
  kit.light = 4.5; word(put(side, .9, 0, 0), 'GROCERY', .5, C.yellow, 2.2, .01); kit.light = 0;

  // round the corner: milk crates
  kit.piece = 31;
  for (const [k, hex] of [[0, C.door], [1, C.red]]) { const m = put(side, -.7 + k * .03, k * .36, .27, k * .18); box(m, hex, -.24, .24, 0, .34, -.2, .2, -.03); for (const x of [-.13, 0, .13]) box(m, INK, x - .035, x + .035, .1, .24, .2, .208, 0); }
  kit.piece = 0;
  // ---- the front door's surround: stone, a lit window over it, and a lamp ----
  {
    const m = put(front, DOOR.x, 0, 0), w = DOOR.w / 2;
    for (const d of [-1, 1]) box(m, C.sill, d * (w + .1) - .1, d * (w + .1) + .1, 0, 2.95, 0, .2);
    box(m, C.lintel, -w, w, DOOR.h, DOOR.h + .1, -.1, .16, .02); kit.light = 4.5; box(m, C.yellow, -w, w, DOOR.h + .1, 2.78, 0, .06, 0); kit.light = 0;
    for (const x of [-.18, .18]) box(m, C.lintel, x - .03, x + .03, DOOR.h + .1, 2.78, .06, .12, 0);
    box(m, C.sill, -w - .32, w + .32, 2.78, 3.04, 0, .42);
  }

  // ---- inside ----
  // What's in here glows a little of its own colour, as lit rooms do (kind 3: see models.js)
  const line = 0x3a2450, wood = 0xd0935a, plank = 0xb0733f, mint = 0x5fbfa6, mintDark = 0x2f8f86, plaster = 0xf3d9a4, lilac = 0x9a86dc, trim = 0xfff0cf, floor = at(0, 0, 0);
  const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0) => { kit.light = tone(kit, 3); box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
  // a wall seen from inside: x along it, z into the room, with a skirting board; `low` is the colour of its lower part
  const panel = (m, hex, x0, x1, y0, y1, { holes = [], deep = 0, low } = {}) => {
    kit.light = 3.5; sheet(m, hex, x0, x1, y0, y1, holes, deep);
    if (low) { box(put(m, 0, 0, deep), low, x0, x1, y0, y0 + 1.05, 0, .012, 0); box(put(m, 0, 0, deep), line, x0, x1, y0 + 1.05, y0 + 1.1, 0, .03, 0); }
    kit.light = 0;
  };
  const skirt = (m, x0, x1, y, hex = trim) => { kit.light = 3.5; box(m, hex, x0, x1, y, y + .14, 0, .03, 0); box(m, line, x0, x1, y + .14, y + .16, 0, .03, 0); kit.light = 0; };
  const facing = { left: at(-IN, 0, 0, Math.PI / 2), right: (x) => at(x, 0, 0, -Math.PI / 2), front: (z) => at(0, 0, z, Math.PI), back: (z) => at(0, 0, z) };   // (along: left -z, right z, front -x, back x)
  const hall = { low: mintDark };
  // the hall and the stairs' well, all the way up
  panel(facing.left, plaster, -(F - T), -LAND, 0, LOW, hall); panel(facing.right(HALL), plaster, LAND, F - T, 0, LOW, hall);
  kit.light = 3.5; sheet(facing.front(F - T), plaster, -HALL, IN, 0, LOW, [[-doorway[1], -doorway[0], 0, DOOR.h]]); kit.light = 0;
  inside(C.woodDark, -IN, HALL, -.2, .004, LAND, F - .01); inside(plaster, -IN, HALL, LOW, LOW + .05, LAND, F - T);
  for (let z = LAND; z < F - .3; z += .7) for (let k = 0; k < 2; k++) if ((Math.round(z / .7) + k) % 2) inside(C.sill, -IN + k * .9, -IN + k * .9 + .9, 0, .008, z, Math.min(F - .05, z + .7));   // chequered tiles
  inside(plaster, HALL, WELL, 0, LOW, LAND, LAND + .02); inside(mintDark, HALL, WELL, 0, 1.05, LAND - .012, LAND);
  for (const [y0, y1] of [[0, G2], [G2, G3], [G3, G4], [G4, CEIL]]) {
    panel(facing.left, plaster, -LAND, -Z2, y0, y1); panel(facing.right(WELL), plaster, Z2, LAND, y0, y1); panel(facing.back(Z2), plaster, -IN, WELL, y0, y1);
    if (y0) { const holes = y0 === G4 ? [[-FLAT.x - FLAT.w / 2, -FLAT.x + FLAT.w / 2, G4, G4 + FLAT.h]] : []; kit.light = 3.5; sheet(facing.front(LAND - .1), plaster, -WELL, IN, y0, y1, holes); kit.light = 0; }
    // the landing, its edge, and a lamp over it
    inside(y0 ? wood : C.woodDark, -IN, WELL, y0 - (y0 ? .3 : .2), y0 + .004, Z0, LAND, 0); inside(line, -IN, WELL, y0 - .05, y0 + .006, Z0 - .012, Z0 + .03);
    if (y0 && y0 !== G4) {   // a neighbour's door
      const m = facing.front(LAND - .1), x = -FLAT.x; kit.light = 3.5;
      box(m, trim, x - .62, x + .62, y0, y0 + 2.28, 0, .05, .025); box(m, y0 === G2 ? C.greenDark : C.door, x - .5, x + .5, y0, y0 + FLAT.h, .05, .1, .02); for (const [a, b] of [[.2, .95], [1.15, 1.95]]) box(m, y0 === G2 ? C.green : 0x5c9bf0, x - .32, x + .32, y0 + a, y0 + b, .1, .12, .02);
      ball(m, C.yellow, x + .4, y0 + 1.05, .16, .06); box(m, C.woodDark, x - .5, x + .5, y0, y0 + .03, .1, .7, .015); kit.light = 0;
    }
  }
  inside(plaster, -IN, WELL, CEIL, CEIL + .05, Z2, LAND);
  // the stairs: wooden treads on dark risers
  for (const f of FLIGHTS) {
    for (let k = 1; k < f.n; k++) { const [x0, x1, z0, z1, y] = tread(f, k); inside(C.brickDark, x0, x1, f.ground ? 0 : y - .35, y - .05, z0, z1); inside(wood, x0, x1, y - .05, y, f.second ? z0 - .04 : z0, f.second ? z1 : z1 + .04, .012); }
    if (!f.second) { const y = f.y + f.n * f.step; inside(C.brickDark, -IN, WELL, f.ground ? 0 : y - .3, y - .05, Z2, Z1); inside(wood, -IN, WELL, y - .05, y, Z2, Z1 + .02, .012); }
    // a banister on the inner side of each flight
    const m = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(f.second ? MID + .09 : MID - .03, 0, 0), h = f.n * f.step, ya = f.second ? f.y : f.y + h, yb = f.second ? f.y + h : f.y;   // (x is z)
    kit.light = 3.5; slab(m, C.brickLight, [[Z1, ya + .82], [Z0, yb + .82], [Z0, yb + .92], [Z1, ya + .92]], 0, .08, -.02);
    for (let i = 0; i <= 12; i++) { const u = i / 12, z = Z1 + (Z0 - Z1) * u, y = ya + (yb - ya) * u; box(at((f.second ? MID + .05 : MID - .07), 0, z), line, -.02, .02, y - .05, y + .84, -.02, .02, 0); }
    kit.light = 0;
  }
  for (const y of [0, ...FLOORS]) { inside(C.brickLight, MID - .13, MID + .13, y, y + 1.05, Z0 - .05, Z0 + .17, -.02); const h = FLIGHTS.find((f) => f.y === y); if (h) inside(C.brickLight, MID - .13, MID + .13, y + h.n * h.step, y + h.n * h.step + 1.05, Z1 - .17, Z1 + .05, -.02); }
  inside(C.brickLight, -IN, MID, G4 + .82, G4 + .92, Z0 - .08, Z0, -.02); for (let x = -4.15; x < MID - .15; x += .22) inside(line, x - .02, x + .02, G4, G4 + .84, Z0 - .06, Z0 - .02);

  // the bodega
  {
    const tile = 0xf2e6c4, tiled = 0x3f8fd0, wall = 0xffd98a, k = T * Math.tan(Math.PI / 8), low = { low: C.greenDark }, flip = ([a, b, c, d]) => [-b, -a, c, d], E = HALL + T, W2 = WELL + T, N = LAND + .1;
    kit.light = 3.5;
    kit.storey(tile, [[E, N], [W2, N], [W2, BED_BACK], [IN, BED_BACK], [IN, F - CUT], [HALF - CUT, F - T], [E, F - T]], -.1, .03);   // (over the slabs of the sidewalk corner, which run in under it)
    for (let x = E; x < IN - .1; x += .66) for (let z = BED_BACK; z < F - T - .1; z += .66) if ((Math.round(x / .66) + Math.round(z / .66)) % 2 && !(x < W2 && z < N) && x + z < 10.1) box(null, tiled, x, Math.min(IN, x + .66), 0, .034, z, Math.min(F - T, z + .66), 0);
    kit.light = 0;
    panel(facing.front(F - .01), wall, CUT - HALF + k, -E, 0, LOW, { holes: FACADE.map((p) => flip(shopPane(p))), deep: T - .01 }); panel(facing.right(HALF - .01), wall, BED_BACK, F - CUT - k, 0, LOW, { holes: FLANK.map((p) => flip(shopPane(p))), deep: T - .01 });
    kit.light = 3.5; sheet(at(SLANT.x - .015, 0, SLANT.z - .015, SLANT.turn + Math.PI), wall, -LONGWISE + k, LONGWISE - k, 0, LOW, [entry], T - .02); kit.light = 0;
    panel(at(E, 0, 0, Math.PI / 2), wall, -(F - T), -N, 0, LOW, low); panel(facing.back(N), wall, E, W2, 0, LOW, low); panel(at(W2, 0, 0, Math.PI / 2), wall, -N, -BED_BACK, 0, LOW, low); panel(facing.back(BED_BACK), wall, W2, IN, 0, LOW);
    inside(trim, E, IN, LOW, LOW + .03, N, F - CUT); inside(trim, E, HALF - CUT, LOW, LOW + .03, F - CUT, F - T); inside(trim, W2, IN, LOW, LOW + .03, BED_BACK, N); kit.light = 3.5; kit.storey(trim, [[HALF - CUT, F - CUT], [IN, F - CUT], [HALF - CUT, F - T]], LOW, LOW + .03); kit.light = 0;
    stock(inside, kit, rand);
  }

  // the flat: one big room at the front, and a bedroom behind it
  const Y = G4, arch = [ARCH[0], ARCH[1], Y, Y + FLAT.h], flat = [FLAT.x - FLAT.w / 2, FLAT.x + FLAT.w / 2, Y, Y + FLAT.h], flip = ([a, b, c, d]) => [-b, -a, c, d];
  panel(facing.front(F - .01), mint, -IN, IN, Y, CEIL, { holes: COLUMNS.map((x) => flip(pane(x))), deep: T - .01 });
  panel(facing.right(HALF - .01), mint, LAND, F - T, Y, CEIL, { holes: seen.filter((x) => x < -LAND).map((x) => flip(pane(x))), deep: T - .01 });
  panel(facing.right(HALF - .01), lilac, BED_BACK, LAND, Y, CEIL, { holes: seen.filter((x) => x > -LAND).map((x) => flip(pane(x))), deep: T - .01 });
  panel(facing.left, mint, -(F - T), -LAND, Y, CEIL); panel(facing.back(LAND + .1), mint, -IN, IN, Y, CEIL, { holes: [flat, arch] }); panel(facing.front(LAND - .1), lilac, -IN, -WELL - .1, Y, CEIL, { holes: [flip(arch)] });
  panel(at(WELL + .1, 0, 0, Math.PI / 2), lilac, -LAND, -BED_BACK, Y, CEIL); panel(facing.back(BED_BACK), lilac, WELL, IN, Y, CEIL);
  inside(wood, -IN, IN, Y - .05, Y + .004, LAND - .1, F - T); inside(wood, WELL, IN, Y - .05, Y + .003, BED_BACK, LAND); inside(trim, -IN, IN, CEIL, CEIL + .05, BED_BACK, F - T);
  for (let z = LAND + .42; z < F - T; z += .42) inside(plank, -IN, IN, Y, Y + .008, z - .012, z + .012); for (let z = BED_BACK + .42; z < LAND; z += .42) inside(plank, WELL + .1, IN, Y, Y + .008, z - .012, z + .012);
  skirt(facing.left, -(F - T), -LAND - .1, Y); skirt(facing.front(F - T), -IN, IN, Y); skirt(facing.right(IN), BED_BACK, F - T, Y); skirt(facing.back(BED_BACK), WELL + .1, IN, Y); skirt(at(WELL + .1, 0, 0, Math.PI / 2), -LAND + .1, -BED_BACK, Y);
  for (const [a, b] of [[-IN, flat[0]], [flat[1], arch[0]], [arch[1], IN]]) skirt(facing.back(LAND + .1), a, b, Y);
  for (const [a, b, , d] of [arch, flat]) { for (const x of [a, b]) inside(trim, x - .07, x + .07, Y, d + .07, LAND - .14, LAND + .14, .02); inside(trim, a - .07, b + .07, d, d + .14, LAND - .14, LAND + .14, .02); }   // round the doorways
  furnish((hex, x0, x1, y0, y1, z0, z1, ink = -.022) => inside(hex, x0, x1, Y + y0, Y + y1, z0, z1, ink), kit, Y);

  const out = kit.finish();
  out.userData.rooms = [[-3.3, 2.9, 5.4], [MID, 3, 1.4], ...[G2, G3, G4].map((y) => [MID, y + 2.3, .8]), [.3, 3, 5.4], [1.4, 3, .3], [.2, Y + 2.35, 5.4], [1.6, Y + 2.35, .8]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the lamps hang, for lamplight.js
  return out;
}

// Everything in the flat. put(colour, x0, x1, y0, y1, z0, z1): a box, y from its floor
// what the next shapes light up as: this kind, and which piece of furniture they're part of
const tone = (kit, kind) => kind + (kit.piece ? .6 + kit.piece * .01 : .5);
function furnish(put, kit, Y) {
  const R = ROOM, { at, ball } = kit, lit = (f) => { kit.light = tone(kit, 3); f(); kit.light = 0; }, m = at(0, Y, 0);
  { const [a, b, c, d] = R.bed; kit.piece = PIECES.bed;   // the bed, its head to the corner wall
    put(C.woodDark, a, b, .08, .3, c, d); put(C.cream, a + .04, b, .3, .5, c + .03, d - .03); put(C.door, a + .02, b - .65, .34, .57, c, d); put(0x5c9bf0, b - .8, b - .62, .36, .6, c, d); put(C.ice, b - .55, b - .1, .5, .68, c + .3, d - .3); put(C.wood, b - .06, b + .02, .08, 1.1, c, d); }
  { const [a, b, c, d, h] = R.dresser; kit.piece = PIECES.dresser; put(C.wood, a, b, .06, h, c, d); for (const y of [.12, .4, .68]) { put(C.woodDark, b, b + .02, y, y + .23, c + .06, d - .06, 0); lit(() => { for (const z of [.33, 1.0]) ball(m, C.yellow, b + .04, y + .12, c + z, .035, -.012); }); } put(C.red, a + .1, a + .4, h, h + .3, c + .2, c + .6); }
  // (its back stands a little off the wall, or it's cut away along with it when the camera is out there)
  { const [a, b, c, wall] = R.couch, d = wall - .06; kit.piece = PIECES.couch; put(C.cornice, a + .02, b - .02, .1, .5, c, d - .03); put(C.cornice, a + .015, b - .015, .4, 1.0, d - .35, d); for (const x of [a, b - .22]) put(C.corniceDark, x, x + .22, .1, .72, c, d - .015); for (const x of [a + .25, (a + b) / 2 + .02]) put(C.corniceLight, x, x + .74, .5, .62, c - .02, d - .34); }
  { const [a, b, c, d, h] = R.table; kit.piece = PIECES.table; put(C.wood, a, b, h - .07, h, c, d); for (const x of [a + .05, b - .13]) for (const z of [c + .05, d - .13]) put(C.woodDark, x, x + .08, 0, h - .07, z, z + .08, 0); put(C.red, a + .2, a + .75, h, h + .05, c + .1, c + .5); put(C.greenDark, b - .3, b - .18, h, h + .16, c + .2, c + .32); }
  { const [a, b, c, d, h] = R.tv; kit.piece = PIECES.tv; put(C.woodDark, a, b, .08, h, c, d); put(C.lintel, a + .22, b - .22, h, h + .8, c + .02, d - .05); kit.light = tone(kit, 4); kit.box(at((a + b) / 2, Y, d - .05), C.shine, -.36, .24, h + .14, h + .66, 0, .02, .015); kit.light = 0; put(C.metalDark, b - .4, b - .28, h + .4, h + .6, d - .05, d - .02, 0); for (const s of [-1, 1]) lit(() => kit.add(new THREE.CylinderGeometry(.014, .014, .5, 5).rotateZ(s * -.5).translate((a + b) / 2 + s * .12, h + 1.0, (c + d) / 2), C.metal, m, -.012)); }
  { const [a, b, c, d, h] = R.counter; kit.piece = PIECES.counter; put(C.greenDark, a, b, .06, h - .07, c, d); put(C.cream, a, b + .04, h - .07, h, c - .02, d); for (let z = c + .06; z < d - .5; z += .82) { put(C.green, b, b + .02, .16, h - .18, z, z + .7, .014); }
    put(C.metal, b - .02, b + .05, .1, h - .1, d - .78, d - .04); put(INK, a + .06, b - .04, h, h + .03, d - .74, d - .08, 0); put(C.red, a + .15, a + .45, h + .03, h + .22, d - .64, d - .34); put(C.metalDark, a + .12, b - .12, h, h + .012, c + .3, c + .85, 0); put(C.metal, a + .06, a + .1, h, h + .3, c + .55, c + .59, -.012);
    put(C.greenDark, a, a + .35, 1.6, 2.25, c, d); for (let z = c + .06; z < d - .5; z += .82) put(C.green, a + .35, a + .37, 1.68, 2.17, z, z + .7, .014); }
  { const [a, b, c, d, h] = R.fridge; kit.piece = PIECES.fridge; put(C.ice, a, b, .06, h, c, d); put(C.metalDark, b, b + .015, 1.25, 1.28, c, d, 0); put(C.metal, b, b + .06, .7, 1.15, c + .08, c + .13, -.012); put(C.yellow, b, b + .015, 1.45, 1.6, c + .4, c + .55, 0); put(C.red, b, b + .015, 1.4, 1.5, c + .25, c + .33, 0); }
  { const [a, b, c, d, h] = R.crate; kit.piece = PIECES.crate; put(C.wood, a, b, 0, h, c, d); for (const y of [.09, .2]) put(C.woodDark, a - .005, b + .005, y, y + .03, c - .008, d, 0); }   // a step up to the open window
  { const [a, b, c, d, h] = R.shelf; kit.piece = PIECES.shelf; put(C.woodDark, a, b, 0, h, c, d); const tones = [C.red, C.yellow, C.door, C.green, C.cornice, 0xff4f9e]; for (let k = 0; k < 4; k++) { put(C.lintel, a + .05, b - .05, .1 + k * .4, .44 + k * .4, d, d + .01, 0); for (let i = 0; i < 7; i++) if ((i * 5 + k * 3) % 8) put(tones[(i * 2 + k * 3) % 6], a + .07 + i * .094, a + .15 + i * .094, .1 + k * .4, .34 + k * .4 + (i * k % 3) * .03, d, d + .05, .008); } }
  kit.piece = 0;
  // a rug, posters, and shades for the lamps
  put(C.brickDark, 1.5, 4.0, 0, .012, 4.2, 6.8, 0); put(C.corniceLight, 1.62, 3.88, 0, .016, 4.32, 6.68, 0); put(C.red, 1.8, 3.7, 0, .02, 4.5, 6.5, 0);
  const wall = 2.7; put(C.door, -3.95, -3.2, 1.2, 2.2, wall, wall + .02, .02); put(C.yellow, -3.75, -3.4, 1.55, 1.9, wall + .02, wall + .03, 0); put(C.yellow, 2.35, 3.05, 1.65, 2.4, wall, wall + .02, .02); put(C.red, 2.5, 2.9, 1.85, 2.2, wall + .02, wall + .03, 0);
  put(0xff4f9e, .6, 1.5, 1.35, 2.15, -1.2, -1.18, .02); put(C.cream, .75, 1.35, 1.5, 2.0, -1.18, -1.17, 0);
  for (const [x, z] of [[.2, 5.4], [1.6, .8]]) { put(INK, x - .012, x + .012, 2.45, 2.9, z - .012, z + .012, 0); lit(() => kit.add(new THREE.CylinderGeometry(.1, .27, .2, 10, 1).translate(x, 2.38, z), C.red, m, -.025)); kit.light = tone(kit, 4); ball(m, C.yellow, x, 2.27, z, .1, 0); kit.light = 0; }
}

// Everything in the bodega. put(colour, x0, x1, y0, y1, z0, z1, ink)
function stock(put, kit, rand) {
  const S = SHOP, { at, ball } = kit, tones = [C.red, C.green, C.yellow, 0xff4f9e, C.door, C.cream, C.cornice, 0x9a4fd0], lit = (f) => { kit.light = tone(kit, 3); f(); kit.light = 0; };
  // a row of tins and packets along x (or z), on a shelf at y, filling a depth
  const row = (along, a, b, y, d0, d1, high = .3) => { for (let u = a + .05; u < b - .14;) { const w = .13 + rand() * .15, h = high * (.6 + rand() * .4), hex = tones[Math.floor(rand() * 8)]; const e = Math.min(b - .03, u + w); if (along === 'x') put(hex, u, e, y, y + h, d0, d1, 0); else put(hex, d0, d1, y, y + h, u, e, 0); u = e + .035; } };
  { kit.piece = STOCK.left; const [a, b, c, d, h] = S.left; put(C.woodDark, a, a + .06, 0, h, c, d, 0); for (let y = .08; y < h; y += .45) { put(C.wood, a, b, y - .06, y, c, d, .012); row('z', c, d, y, a + .08, b - .04, .34); } }
  for (const [a, b, c, d, h] of [S.aisle]) { kit.piece = STOCK.aisle; const m = (a + b) / 2; put(C.metalDark, m - .03, m + .03, 0, h, c, d, 0); for (const y of [.12, .56, 1.0]) { put(C.metal, a, b, y - .06, y, c, d, .012); row('z', c, d, y, a + .04, m - .05, .32); row('z', c, d, y, m + .05, b - .04, .32); } for (const z of [c, d]) put(C.red, a, b, 0, h, z - .03, z + .03, .015); }
  { kit.piece = STOCK.island; const [a, b, c, d, h] = S.island, m = (c + d) / 2; put(C.metalDark, a, b, 0, h, m - .03, m + .03, 0); for (const y of [.12, .6]) { put(C.metal, a, b, y - .06, y, c, d, .012); row('x', a, b, y, c + .04, m - .05, .34); row('x', a, b, y, m + .05, d - .04, .34); } for (const x of [a, b]) put(C.yellow, x - .03, x + .03, 0, h, c, d, .015); }
  { kit.piece = STOCK.coolers; const [a, b, c, d, h] = S.coolers, n = 5, w = (b - a) / n; put(C.lintel, a, b, 0, h, c, d - .12, 0); put(C.door, a, b, h - .28, h, c, d, .02); put(C.lintel, a, b, 0, .16, c, d, .015);
    for (let i = 0; i < n; i++) { const x = a + i * w; kit.light = tone(kit, 4); kit.box(at(x + w / 2, 0, d - .12), C.shine, -w / 2 + .05, w / 2 - .05, .18, h - .3, 0, .01, 0); kit.light = 0; for (const y of [.2, .68, 1.16, 1.62]) { put(C.metal, x + .05, x + w - .05, y - .03, y, d - .11, d - .02, 0); for (let u = x + .09; u < x + w - .14; u += .125) { const hex = tones[(i * 3 + Math.round(y * 5)) % 8]; put(hex, u, u + .085, y, y + .24, d - .1, d - .03, 0); put(hex, u + .025, u + .06, y + .24, y + .32, d - .09, d - .045, 0); } }
      put(C.lintel, x - .035, x + .035, .16, h - .28, d - .1, d, .01); put(C.metal, x + w - .11, x + w - .07, .9, 1.35, d, d + .05, .01); } put(C.lintel, b - .035, b + .035, 0, h, c, d, .01); }
  { kit.piece = STOCK.chest; const [a, b, c, d, h] = S.chest; put(C.ice, a, b, .05, h, c, d, .02); put(0x5c9bf0, a + .06, b - .06, h, h + .012, c + .06, d - .06, 0); put(C.red, a - .012, a, .3, .6, c + .1, d - .1, 0); }
  { kit.piece = STOCK.counter; const [a, b, c, d, h] = S.counter; put(C.door, a, b, 0, h - .07, c, d, .02); put(C.yellow, a - .012, a, .35, .6, c, d, 0); put(C.cream, a - .06, b + .04, h - .07, h, c - .04, d + .04, .02);
    put(C.metalDark, a + .1, b - .02, h, h + .16, c + 1.35, c + 1.85, .02); put(C.lintel, a + .3, b - .06, h + .16, h + .42, c + 1.4, c + 1.8, .018); put(C.green, b - .06, b - .05, h + .22, h + .36, c + 1.47, c + 1.73, 0);   // the till
    for (let i = 0; i < 5; i++) put(tones[i], a + .04, a + .3, h, h + .1 + .02 * (i % 2), c + .12 + i * .17, c + .26 + i * .17, .01);   // sweets
    // and the shop's cat, asleep on the end of it
    lit(() => { const x = (a + b) / 2, z = d - .32, m = null; ball(m, C.cornice, x, h + .1, z, .15, -.018); ball(m, C.cornice, x, h + .1, z - .13, .13, -.018); ball(m, C.corniceLight, x - .06, h + .13, z + .15, .1, -.018); for (const s of [-1, 1]) kit.add(new THREE.ConeGeometry(.035, .08, 4).translate(x - .06 + s * .055, h + .24, z + .15), C.cornice, m, -.012); }); }
  kit.piece = 0;
  for (const [x, z] of [[-.05, 5.2], [2.2, 5.2], [1.3, .2]]) { put(C.metalDark, x - .12, x + .12, 3.32, 3.4, z - .9, z + .9, 0); kit.light = tone(kit, 4); kit.box(null, C.shine, x - .07, x + .07, 3.27, 3.32, z - .85, z + .85, 0); kit.light = 0; }
}
