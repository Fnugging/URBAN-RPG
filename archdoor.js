// ---------- Arched-door flats ----------
// A six-storey New York apartment building: tan brick with everything carved on it in dark brown stone, a different kind of ledge over the windows on each floor. Its ground floor has no shop: it's brick painted red,
// under a wide charcoal band, with a barred window on each side of a green door that stands in a stone arch between two pillars.
//
// Its front faces +z and is 8.5 m wide. Its side at +x has windows from the second floor up, near the front, for where it stands beside something open; the other is flat and plain, to join a row.
// It's solid, but there's a way up its fire escape, from the lowest balcony to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const ARCHDOOR_WIDTH = 8.5;
const HALF = ARCHDOOR_WIDTH / 2, FRONT = 8.25, BACK = -3.75, DEEP = -1;
const LOW = 4.35, RISE = 2.95, FLOORS = [0, 1, 2, 3, 4].map((i) => 4.6 + i * RISE), ROOF = 19.75, TOP = 20.2, OVER = .85, COLUMNS = [-3.14, -1.02, 1.02, 3.14], FLANK = [6.2, 2.9];
const ESCAPE = { middle: 0, long: 2.05, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2b2442, 0x4a3f6a] };
const ARCH = { r: .62, y: 2.5 };   // the door's arch: half as wide, and how high up it starts to curve

const C = {
  brick: 0xd8ae80, light: 0xe8c698, dark: 0xb88a68, paint: 0xc03a3c, paintLight: 0xd65048, paintDark: 0x942a38, stone: 0x7a4a4c, stoneLight: 0x966060, stoneDark: 0x5a343e, band: 0x4c4866, bandLight: 0x646080,
  green: 0x7ca084, greenLight: 0x98ba9c, greenDark: 0x587a68, pillar: 0x8a8ca0, pillarDark: 0x5c5a78, black: 0x2b2442, blackLight: 0x443a62, sash: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3,
  roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0,
};

// What can be stood on and what's in the way (see solid.js)
export const archdoorSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  list.push([-HALF, HALF, BACK, F, lift(ROOF), undefined, undefined, undefined, true]);
  for (const d of [-1, 1]) add(d * .83 - .17, d * .83 + .17, F, F + .3, LOW);   // the pillars
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - .9); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(.6, 2.8, -1.6, .8, ROOF + 2.2, ROOF); add(-2.9, -1.7, 2, 3.2, ROOF + 1.6, ROOF);
  const [along, far] = escapeSolid((a, b, z0, z1, top, bottom) => add(a, b, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + far, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  return list;
})();

export function archdoorGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const across = (x, y, w) => new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, y, 0));   // for an outline seen from the side, [out, y], made w wide
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, DEEP, ROOF - .05, BACK, F - .3, -.05); box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, F - .3, F, 0); box(null, C.paint, -HALF, HALF, DEEP, LOW, F - .3, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .3, 6, 10).translate(x, (TOP + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y, a = C.light, b = C.dark) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? a : b, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-2.08, 0, 2.08]) if (rand() < .5) bricks(front, x, y + .75 + rand() * .7);
  for (let i = 0; i < 18; i++) bricks(sides[0], -2.8 + rand() * 10, .8 + i); for (let i = 0; i < 18; i++) bricks(sides[1], i % 3 ? 3 - rand() * 4.2 : -4.55, .8 + i * 1.02);
  for (let i = 0; i < 9; i++) bricks(back, (i % 2 ? 1 : -1) * .2, 1.4 + i * 1.9);

  // ---- windows, in black. over: 'cap' (a stone with a ledge on it), 'gable', 'round' or 'flat' ----
  function windowAt(m, w, h, { over, cool = false, bars = false } = {}) {
    const f = .09, own = .02 + .96 * rand();
    box(m, C.black, -w - .06, w + .06, -.04, h + .05, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const y = h * (cool ? .54 : .14); lit(2 + own, () => slab(m, C.shine, [[-w * .7, y], [-w * .7 + .18, y], [-w * .7 + .44, y + h * .26], [-w * .7 + .26, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .012);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .175], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .012);
    if (over) {
      box(m, C.stoneLight, -w - .14, w + .14, -.17, -.02, 0, .2, .02);
      if (over === 'flat') box(m, C.stone, -w - .14, w + .14, h + .07, h + .34, 0, .13, .025);
      else { box(m, C.stone, -w - .1, w + .1, h + .07, h + .32, 0, .12, .02); box(m, C.stoneLight, -w - .24, w + .24, h + .32, h + .42, 0, .3, .022); for (const d of [-1, 1]) box(m, C.stoneDark, d * (w + .1) - .07, d * (w + .1) + .07, h - .08, h + .32, 0, .2, .016); }
      if (over === 'gable') slab(m, C.stone, [[-w - .2, h + .42], [w + .2, h + .42], [0, h + .68]], 0, .24, .02);
      if (over === 'round') slab(m, C.stone, [[-w - .12, h + .42], [w + .12, h + .42], ...Array.from({ length: 7 }, (_, i) => { const t = Math.PI * (i + 1) / 8; return [Math.cos(t) * (w + .1), h + .42 + Math.sin(t) * .25]; })], 0, .24, .02);
    }
    if (bars) { for (let k = 1; k < 6; k++) { const x = -w + w * 2 * k / 6; box(m, C.black, x - .018, x + .018, -.02, h + .02, .2, .235, 0); } for (const u of [.04, h * .5, h - .04]) box(m, C.black, -w - .05, w + .05, u - .02, u + .02, .1, .24, 0); }
    if (cool) { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .05, .55, .565, 0); }
  }
  const COOL = ['0,0', '3,2', '0,3'], KINDS = ['cap', 'gable', 'flat', 'round', 'flat'];
  FLOORS.forEach((y, i) => {
    const h = i === 4 ? 1.35 : 1.6;
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .5, 0), .52, h, { over: KINDS[i], cool: COOL.includes(k + ',' + i) }));
    FLANK.forEach((z, k) => windowAt(put(sides[1], -z, y + .5, 0), .5, h, { over: 'flat', cool: k === 1 && (i === 1 || i === 4) }));
    for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, y + .6, 0), .5, 1.4, { cool: rand() < .15 });
    // brown bands of brick between the windows, and a ledge under each floor's sills
    for (const u of i ? [.9] : [.9, 1.45]) for (const [p, q] of [[-HALF, -3.84], [-2.44, -1.72], [1.72, 2.44], [3.84, HALF]]) box(front, C.stone, p, q, y + u, y + u + .12, 0, .035, 0);
    if (i) { box(front, i === 1 ? C.stone : C.stoneLight, -HALF, HALF, y + .1, y + (i === 1 ? .32 : .22), 0, .13, .02); if (i === 1) for (let k = 0; k < 24; k++) { const x = -HALF + .18 + k * (HALF * 2 - .36) / 23; box(front, C.stoneDark, x - .07, x + .07, y + .15, y + .27, .13, .15, 0); } }
  });
  for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, 1.4, 0), .5, 1.6);

  // ---- the cornice, in brown, on a row of brackets ----
  box(front, C.stone, -HALF, HALF, TOP - .98, TOP - .3, 0, .12, .03); box(front, C.stoneDark, -HALF, HALF, TOP - 1.08, TOP - .95, 0, .22, .02); box(front, C.stoneLight, -HALF, HALF, TOP - .3, TOP - .17, 0, .7, .025); box(front, C.stone, -HALF, HALF, TOP - .17, TOP, 0, OVER, .03);
  for (let i = 0; i < 9; i++) slab(across(-HALF + .17 + i * (HALF * 2 - .34) / 8, TOP - .9, .17), C.stoneDark, [[0, 0], [.18, 0], [.28, .16], [.34, .34], [.6, .46], [.6, .6], [0, .6]], 0, .17, -.016);

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, .6, 2.8, ROOF, ROOF + 2.05, -1.6, .8, -.05); box(null, C.stone, .48, 2.92, ROOF + 2.05, ROOF + 2.2, -1.72, .92, -.045);
  { const m = at(1.7, ROOF, .8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, -2.9, -1.7, ROOF, ROOF + 1.45, 2, 3.2, -.05); box(null, C.stone, -3, -1.6, ROOF + 1.45, ROOF + 1.6, 1.9, 3.3, -.04); for (const x of [-2.6, -2]) for (const z of [2.3, 2.9]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), C.light, null, -.03);

  escapeShape(kit, front, ESCAPE);

  // ---- the ground floor: brick painted red, under a charcoal band ----
  box(front, C.band, -HALF, HALF, LOW - .78, LOW + .02, 0, .12, .02); box(front, C.bandLight, -HALF, HALF, LOW + .02, LOW + .12, 0, .2, .018); box(front, C.paintDark, -HALF, HALF, DEEP, .3, 0, .06, .015);
  for (let r = 0; r < 15; r++) for (let k = 0; k < 9; k++) { const x = -HALF + .35 + k * .95 + (r % 2) * .45 + rand() * .1, y = .42 + r * .205; if (x > HALF - .3 || Math.abs(x) < 1.4 || (Math.abs(Math.abs(x) - 2.85) < 1 && y > .95 && y < 3.4) || rand() < .35) continue; box(front, rand() < .5 ? C.paintLight : C.paintDark, x - .2, x + .2, y, y + .15, 0, .022, 0); }
  for (const x of [-2.85, 2.85]) { windowAt(put(front, x, 1.25, 0), .6, 2, { bars: true }); box(front, C.paintLight, x - .78, x + .78, 1.06, 1.22, 0, .18, .02); }
  {
    // the stone arch, its pillars, and the carved block over it that reaches up through the band
    const { r, y } = ARCH, N = 12, arc = (q, a = 0, b = Math.PI) => Array.from({ length: N + 1 }, (_, i) => { const t = a + (b - a) * i / N; return [Math.cos(t) * q, y + Math.sin(t) * q]; }), ring = (q0, q1, a, b) => [...arc(q1, a, b), ...arc(q0, a, b).reverse()];
    for (const d of [-1, 1]) {
      const m = put(front, d * .83, 0, 0);
      box(m, C.stone, -.24, .24, DEEP, y, 0, .1, .02); box(m, C.pillarDark, -.17, .17, -.3, .55, .1, .3, .02); box(m, C.pillar, -.115, .115, .55, y - .2, .1, .26, .018); box(m, C.stoneLight, -.18, .18, y - .2, y, .1, .31, .018);
    }
    box(front, C.stone, -1.07, 1.07, y, LOW + .04, 0, .1, .02); slab(front, C.stoneLight, ring(r + .02, r + .2), .1, .24, .02); slab(front, C.stoneDark, ring(r + .26, r + .33), .1, .17, .01);
    box(front, C.stoneDark, -1.0, 1.0, LOW - .6, LOW - .2, .1, .17, .015); for (const u of [-.72, -.36, .36, .72]) ball(front, C.stoneLight, u, LOW - .4, .18, .09, 0); slab(front, C.stoneLight, [[-.11, y + r - .04], [.11, y + r - .04], [.17, LOW - .16], [-.17, LOW - .16]], .1, .3, .02);
    box(front, C.stoneLight, -1.16, 1.16, LOW - .12, LOW + .14, 0, .36, .025);
    // the green door, with a light over it
    slab(front, C.greenDark, [[-r, DEEP], [r, DEEP], ...arc(r)], 0, .11, 0); lit(4.5, () => slab(front, C.lamp, arc(r - .15), .11, .125, .012)); box(front, C.greenLight, -r, r, y - .1, y + .04, .1, .18, .015);
    box(front, C.green, -.5, .5, .06, y - .12, .11, .16, .018); lit(4.5, () => box(front, C.lamp, -.2, .2, 1.5, 2.06, .16, .175, .016)); box(front, C.green, -.02, .02, 1.5, 2.06, .17, .185, 0);
    for (const [p, q] of [[.22, .68], [.8, 1.3]]) box(front, C.greenLight, -.32, .32, p, q, .16, .18, .012); ball(front, C.yellow, .39, 1.1, .21, .055); box(front, C.step, -.66, .66, -.4, .05, 0, .34, .02);
  }
  return kit.finish();
}
