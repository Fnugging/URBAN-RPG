// ---------- Pink corner building ----------
// A six-storey New York apartment building on a corner, of faded pink brick crossed by thin pale lines, with everything carved on it in cream stone: frames with little gables round some of the lowest windows,
// fans of stone over the others, and plain half circles further up. It has a deep red-brown cornice, a fire escape on each street, and a black shop front all round,
// whose door is set back across the corner, behind a round black column that holds the corner up.
//
// Its front faces +z and is 16 m wide; its other finished side faces +x, for the corner, and is 13 m wide. The shop can be walked into: it's one big white room, empty for now.
// The flats are solid, but both fire escapes can be climbed up to the roof.
import * as THREE from 'three';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const HALF = 8, FRONT = 6.5, BACK = -6.5, DEEP = -1;
const RISE = 3, FLOORS = [0, 1, 2, 3, 4].map((i) => 4.3 + i * RISE), LOW = 3.85, ROOF = 19.9, TOP = 20.3, OVER = 1;
const COLUMNS = [6.6, 4.4, 2.2, 0, -2.2, -4.4, -6.6], SIDE = [-5.25, -3.15, -1.05, 1.05, 3.15, 5.25];   // the windows' middles, from the corner: along the front, and along the side, where x is -z
const T = .2, IN = HALF - T, HEAD = 3, CUT = 2.2, LONGWISE = CUT / Math.SQRT2, SLANT = { x: HALF - CUT / 2, z: FRONT - CUT / 2, turn: Math.PI / 4 }, DOOR = { w: 1.25, h: 2.25 };   // HEAD: the top of the shop's windows. CUT: how much of its corner is cut off, and SLANT: the frame of the wall across that
const SHOP = { left: -3.4, back: -4, top: 3.35 }, COLUMN = { x: HALF - .36, z: FRONT - .36, r: .2 };
const FACE = [['pier', 5.2, 5.8], ['bay', 2.7, 5.2, 2], ['slats', .1, 2.7], ['bay', -2.9, .1, 2], ['pier', -3.5, -2.9], ['pier', -5.5, -5.1], ['slats', -7.6, -5.5], ['pier', -8, -7.6]];   // the shop front, piece by piece: [what, from, to, panes]. The flats' door is in the gap
const FLANK = [['pier', -4.3, -3.8], ['bay', -3.8, -.2, 3], ['pier', -.2, .05], ['pier', 1.25, 1.5], ['bay', 1.5, 3.7, 2], ['pier', 3.7, 6.5]];   // and along the side, where the gap is a plain black door
const ESCAPES = [{ middle: -5.1 }, { middle: 3.6 }].map((e) => ({ ...e, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2b2442, 0x4a3f6a] }));   // on the front, and on the side

const C = {
  brick: 0xd27c7a, light: 0xe8a198, dark: 0xac585e, faded: 0xdd938c, line: 0xf0c4ae, stone: 0xecd2a4, stoneLight: 0xfff0cc, stoneDark: 0xb8946c, cornice: 0x8e3c38, corniceLight: 0xb05446, corniceDark: 0x64282e,
  shop: 0x2b2442, shopLight: 0x443a62, shopDark: 0x1f1834, sash: 0x322a48, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a94a6,
};

// What can be stood on and what's in the way (see solid.js)
export const pinkcornerSolid = (() => {
  const list = [], F = FRONT, L = -HALF, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom, frame) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, frame, true]);
  wall(L, HALF, BACK, F, ROOF, SHOP.top); add(L, HALF, BACK, F, .035); wall(HALF - CUT, HALF, F - T, F, LOW, HEAD); wall(IN, HALF, F - CUT, F, LOW, HEAD);
  wall(L, HALF, BACK, SHOP.back); wall(L, SHOP.left, BACK, F); wall(L, HALF - CUT, F - T, F); wall(IN, HALF, BACK, F - CUT);
  for (const d of [-1, 1]) wall(d < 0 ? -LONGWISE : DOOR.w / 2, d < 0 ? -DOOR.w / 2 : LONGWISE, -T, 0, LOW, undefined, SLANT); wall(-LONGWISE, LONGWISE, -T, 0, LOW, DOOR.h, SLANT);
  add(COLUMN.x - COLUMN.r, COLUMN.x + COLUMN.r, COLUMN.z - COLUMN.r, COLUMN.z + COLUMN.r, HEAD);
  add(L, HALF + OVER, F - .5, F + OVER, TOP, TOP - 1); add(HALF - .5, HALF + OVER, BACK, F, TOP, TOP - 1); add(L, L + .3, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-2, .6, -3.6, -1, ROOF + 2.3, ROOF); add(3.4, 4.8, -4, -2.8, ROOF + 1.6, ROOF);
  const [a, b] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPES[0]), [c, d] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(HALF + z0, HALF + z1, -x1, -x0, top, bottom), ESCAPES[1]), ends = { bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) };
  list.ladders = [{ x: a, z: F + b, turn: 0, ...ends }, { x: HALF + d, z: -c, turn: Math.PI / 2, ...ends }];
  list.home = Object.assign([[SHOP.left, IN, SHOP.back, F - T, lift(0), lift(SHOP.top)]], { corner: [SLANT.x - T / Math.SQRT2, SLANT.z - T / Math.SQRT2, SLANT.turn] });   // the camera goes through its walls
  list.doors = [{ x: SLANT.x - .07, z: SLANT.z - .07, turn: SLANT.turn, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.shop, dark: C.shopLight, window: true }];
  return list;
})();

export function pinkcornerGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, storey, ball } = kit, F = FRONT, L = -HALF;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(HALF, 0, 0, Math.PI / 2), party = at(L, 0, 0, -Math.PI / 2), back = at(0, 0, BACK, Math.PI), slant = at(SLANT.x, 0, SLANT.z, SLANT.turn);   // each a frame with x along the wall and z out from it (along the side, x is -z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  // a course round both finished sides, standing `e` out
  const course = (hex, e, y0, y1, ink = -.05) => { box(null, hex, HALF - .06, HALF + e, y0, y1, BACK, F + e, ink); box(null, hex, L, HALF + e, y0, y1, F - .06, F + e, ink); };
  const disc = (m, hex, x, y, r, z0, z1, ink = .02) => slab(m, hex, Array.from({ length: 12 }, (_, i) => [x + r * Math.cos(i / 6 * Math.PI), y + r * Math.sin(i / 6 * Math.PI)]), z0, z1, ink);

  // ---- the walls ----
  box(null, C.brick, L, HALF, LOW, ROOF - .05, BACK, F, -.05);
  box(null, C.brick, L, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.brick, L, SHOP.left - .02, DEEP, LOW, SHOP.back - .02, F - T, 0);
  for (const [x, z] of [[L, BACK], [HALF, BACK], [L, F]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  // where the paint has faded, and the thin pale lines across it all
  const fade = (m, x, y, w, h, hex) => slab(m, hex, Array.from({ length: 11 }, (_, i) => { const a = i / 11 * Math.PI * 2, r = .7 + .3 * rand(); return [x + Math.cos(a) * r * w, y + Math.sin(a) * r * h]; }), 0, .008, 0);
  for (const [x, y, w, h, k] of [[5.5, 6.2, .5, 1, 1], [3.3, 9, .5, 1.3, 0], [1.1, 5.6, .5, .9, 1], [-1.1, 8.6, .5, 1.4, 0], [5.5, 12.2, .5, 1.2, 0], [1.1, 14.9, .5, 1.3, 1], [-1.1, 12, .5, 1, 1], [3.3, 17.3, .5, 1, 0], [-3.3, 15.6, .45, 1.2, 0], [-7.6, 9.6, .35, 1.6, 0]]) fade(front, x, y, w, h, k ? C.faded : C.light);
  for (const [x, y, w, h, k] of [[-4.2, 8.8, .45, 1.3, 0], [-2.1, 5.8, .45, 1, 1], [0, 9.4, .45, 1.1, 0], [-4.2, 15, .45, 1.2, 1], [-2.1, 12.4, .45, 1.2, 0], [0, 16.6, .45, 1.1, 1], [2.1, 12, .45, 1, 0]]) fade(side, x, y, w, h, k ? C.faded : C.light);
  for (let y = LOW + .55; y < TOP - 1.3; y += .62) { box(front, C.line, L, HALF, y, y + .045, 0, .016, 0); box(side, C.line, -F, -BACK, y, y + .045, 0, .016, 0); }
  const patch = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const [x, y] of [[3.3, 5.2], [-1.1, 6.3], [5.5, 9.3], [1.1, 11.6], [3.3, 14.2], [-3.3, 12.6], [-5.5, 17.4], [1.1, 17.6], [-1.1, 16.2]]) patch(front, x, y);
  for (const [x, y] of [[-4.2, 5.4], [0, 6.4], [-2.1, 9], [2.1, 8.2], [0, 12.9], [-4.2, 12], [-2.1, 17.3], [4.2, 14.6]]) patch(side, x, y);
  for (let i = 0; i < 14; i++) { patch(party, -5.4 + rand() * 10.8, 1 + i * 1.3); if (i % 3 === 0) patch(back, i % 2 ? 1.4 : -3.4, 1.6 + i * 1.3); }
  for (const i of [2, 4]) { const y = FLOORS[i]; course(C.stone, .14, y + .04, y + .24, -.035); course(C.stoneLight, .22, y + .24, y + .32, -.025); }   // a ledge round it under the third floor of flats, and the top one

  // ---- windows. over: 'gable' (a stone frame all round, with a little gable), 'fan' (splayed blocks) or 'cap' (a plain half circle) ----
  function windowAt(m, h, { over, cool = false } = {}) {
    const w = .52, f = .1, own = .02 + .96 * rand();
    box(m, C.sash, -w - .06, w + .06, -.04, h + .05, 0, .06, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    box(m, C.stone, -w - .2, w + .2, -.18, -.03, 0, .26, .03);   // the sill
    if (over === 'gable') {
      for (const d of [-1, 1]) { const x = d * (w + .19); box(m, C.stone, x - .12, x + .12, -.03, h + .1, 0, .15, .025); box(m, C.stoneLight, x - .075, x + .075, .25, h - .2, .15, .18, .012); box(m, C.stoneLight, x - .15, x + .15, h - .08, h + .12, 0, .21, .022); box(m, C.stone, x - .12, x + .12, -.44, -.18, 0, .17, .022); }
      box(m, C.stone, -w - .3, w + .3, h + .12, h + .3, 0, .18, .025); box(m, C.stoneLight, -w - .4, w + .4, h + .3, h + .39, 0, .32, .025);
      slab(m, C.stoneLight, [[-w - .36, h + .39], [w + .36, h + .39], [0, h + .78]], 0, .26, .028); slab(m, C.stoneDark, [[-w + .02, h + .43], [w - .02, h + .43], [0, h + .65]], .26, .27, 0); disc(m, C.stoneLight, 0, h + .52, .075, .27, .31, .01);
    } else if (over === 'fan') {
      for (const d of [-1, 1]) for (const [p, q, up] of [[.13, .36, .4], [.36, .58, .32]]) slab(m, p > .3 ? C.stone : C.stoneLight, [[d * p, h + .06], [d * q, h + .06], [d * q * 1.38, h + .06 + up], [d * p * 1.38, h + .06 + up]], 0, .13, .022);
      slab(m, C.stoneLight, [[-.11, h + .03], [.11, h + .03], [.19, h + .58], [-.19, h + .58]], 0, .2, .03);
    } else if (over === 'cap') {
      const half = (r, y) => Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * Math.PI) * r, h + y + Math.sin(i / 12 * Math.PI) * r]);
      slab(m, C.stone, half(w + .18, .05), 0, .13, .028); slab(m, C.stoneLight, [...half(w + .18, .05), ...half(w + .04, .05).reverse()], .13, .2, .014);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const h = i === 4 ? 1.4 : i > 1 ? 1.6 : 1.7, over = (k, grand) => i > 1 ? 'cap' : grand.includes(k) ? 'gable' : 'fan';
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .62, 0), h, { over: over(k, [0, 3]), cool: ['1,0', '2,2', '4,1', '1,3', '3,4'].includes(k + ',' + i) }));
    SIDE.forEach((x, k) => windowAt(put(side, x, y + .62, 0), h, { over: over(k, [0, 2]), cool: ['0,0', '1,1', '1,4', '2,2', '0,3'].includes(k + ',' + i) }));
    for (const x of [-6, -3, 0, 3, 6]) windowAt(put(back, x, y + .62, 0), h);
  });
  for (const x of [-6, -3, 0, 3, 6]) windowAt(put(back, x, 1.1, 0), 1.7);
  for (const [m, x] of [[front, 3.3], [front, -1.1], [side, -2.1]]) { const y = FLOORS[3] + 1.5; disc(m, C.stone, x, y, .3, 0, .09, .025); disc(m, C.stoneLight, x, y, .19, .09, .13, .012); disc(m, C.stoneDark, x, y, .07, .13, .15, 0); }   // round medallions

  // ---- the cornice, round both sides: a band, a row of teeth, and brackets holding up the top ----
  course(C.corniceDark, .1, TOP - 1.16, TOP - .5, -.035); course(C.corniceLight, .2, TOP - 1.24, TOP - 1.1, -.03); course(C.cornice, .74, TOP - .46, TOP - .24); course(C.corniceLight, OVER, TOP - .24, TOP, -.06);
  const along = (m, a, b, n) => { const w = (b - a) / n; for (let i = 0; i <= n; i++) { const x = a + i * w; slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + .09, TOP - 1.06, 0)), C.cornice, [[0, 0], [.2, 0], [.28, .2], [.66, .42], [.66, .6], [0, .6]], 0, .18, -.028); if (i < n) for (const u of [.3, .5, .7]) box(m, C.corniceLight, x + w * u - .06, x + w * u + .06, TOP - .74, TOP - .52, .1, .24, .012); } };
  along(front, L + .15, HALF - .15, 17); along(side, -F + .15, -BACK - .15, 14);

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, L, HALF, ROOF - .05, ROOF, BACK + .02, F, 0);
  box(null, C.dark, L, L + .3, ROOF - .05, TOP, BACK, F, -.04); box(null, C.dark, L + .3, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.brick, -2, .6, ROOF, ROOF + 2.15, -3.6, -1, -.055); box(null, C.cornice, -2.15, .75, ROOF + 2.15, ROOF + 2.3, -3.75, -.85, -.05);
  { const m = at(-.7, ROOF, -1); box(m, C.shopLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.dark, 3.4, 4.8, ROOF, ROOF + 1.45, -4, -2.8, -.05); box(null, C.corniceDark, 3.3, 4.9, ROOF + 1.45, ROOF + 1.6, -4.1, -2.7, -.04);
  for (const x of [3.7, 4.1, 4.5]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, -3.4), C.light, null, -.03);

  escapeShape(kit, front, ESCAPES[0]); escapeShape(kit, side, ESCAPES[1]);

  // ---- the shop front, all in black ----
  const H = HEAD;
  {
    // the board over it, round both sides, with a ledge, and small lamps along it
    box(null, C.shop, L, HALF, H, LOW, F - T, F, 0); box(null, C.shop, IN, HALF, H, LOW, BACK, F - T, 0); course(C.shop, .1, H, LOW, -.04); course(C.shopLight, .2, LOW - .1, LOW + .1, -.035); course(C.shopLight, .15, H, H + .1, -.025);
    for (const [m, xs] of [[front, [6.9, 4, 1.4, -1.4]], [side, [-5.4, -2, 2.6]]]) for (const x of xs) { box(m, C.shopLight, x - .03, x + .03, 3.48, 3.54, .1, .34, -.012); add(new THREE.CylinderGeometry(.05, .11, .16, 8).translate(x, 3.44, .36), C.shopLight, m, -.014); kit.light = 4.5; ball(m, C.yellow, x, 3.35, .36, .065, 0); kit.light = 0; }
    const pieces = {
      pier(m, p, q) { box(m, C.shop, p, q, DEEP, H, -T, .07, .022); for (let k = 0, y = .3; y < H - .1; k++, y += .22) { box(m, C.shopLight, p + .02, q - .02, y, y + .025, .07, .08, 0); for (let x = p + (k % 2 ? .22 : .42); x < q - .05; x += .42) box(m, C.shopLight, x, x + .025, y, Math.min(H, y + .22), .07, .08, 0); } },   // black-painted brick
      bay(m, p, q, n) { box(m, C.shop, p, q, DEEP, .32, -T, .05, .02); box(m, C.shopLight, p, q, .32, .39, -T, .1, .02); box(m, C.shop, p, q, H - .09, H, -T, .05, .015); for (let i = 0; i <= n; i++) { const x = p + .035 + (q - p - .07) * i / n; box(m, C.shop, x - .035, x + .035, .38, H, -.13, .05, .012); } },
      slats(m, p, q) { box(m, C.shopDark, p, q, DEEP, H, -T, .02, 0); for (let y = .06; y < H - .1; y += .27) box(m, C.shop, p + .03, q - .03, y, y + .22, .02, .075, .018); },
    };
    for (const [m, list] of [[front, FACE], [side, FLANK]]) for (const [what, ...rest] of list) pieces[what](m, ...rest);
    // doors that don't open: the flats', with a light over it, and a plain one on the side
    const door = (m, w, glass) => { box(m, C.shopDark, -w - .1, w + .1, DEEP, H, -T, -.06, 0); box(m, C.shopLight, -w, w, .04, 2.3, -.06, .02, .018); box(m, C.shop, -w + .13, w - .13, .2, .95, .02, .045, .012); if (glass) lit(4.5, () => box(m, C.lamp, -w + .16, w - .16, 1.12, 2.1, .02, .045, .015)); else box(m, C.shop, -w + .13, w - .13, 1.12, 2.1, .02, .045, .012); ball(m, C.yellow, w - .1, 1.04, .08, .05); box(m, C.shop, -w - .1, w + .1, 2.3, 2.4, -.06, .05, .015); lit(4.5, () => box(m, C.lamp, -w, w, 2.4, H - .08, -.06, -.02, 0)); box(m, C.step, -w - .1, w + .1, -.4, .04, -.06, .24, .02); };
    door(put(front, -4.3, 0, 0), .7, true); door(put(side, .65, 0, 0), .5, false);

    // the corner: the door across it between two narrow windows, and the column out in front
    storey(C.step, [[HALF - CUT, F], [HALF, F], [HALF, F - CUT]], -.4, .035); storey(C.shopLight, [[HALF - CUT, F - T], [IN, F - CUT], [IN, F - T]], H - .02, H + .04);
    const e = DOOR.w / 2; for (const d of [-1, 1]) { const [p, q] = d < 0 ? [-LONGWISE, -e] : [e, LONGWISE]; box(slant, C.shop, p, q, DEEP, .32, -T, .04, .015); box(slant, C.shopLight, p, q, .32, .39, -T, .08, .015); for (const x of [p + .05, q - .05]) box(slant, C.shop, x - .05, x + .05, .3, H, -T, .05, .012); }
    box(slant, C.shop, -LONGWISE, LONGWISE, H - .09, H + .02, -T, .05, .01); box(slant, C.shop, -e, e, DOOR.h, DOOR.h + .09, -T, .05, .012); lit(4.5, () => box(slant, C.lamp, -e + .02, e - .02, DOOR.h + .09, H - .09, -.12, -.06, 0));
    const { x, z, r } = COLUMN; for (const [r0, r1, y0, y1, hex] of [[r, r, 0, H, C.shop], [r + .1, r + .12, 0, .26, C.shopLight], [r + .03, r + .06, .26, .36, C.shop], [r + .12, r + .05, H - .26, H, C.shopLight]]) add(new THREE.CylinderGeometry(r0, r1, y1 - y0, 14, 2).translate(x, (y0 + y1) / 2, z), hex, null, -.03);
    lit(4.5, () => add(new THREE.CylinderGeometry(.13, .13, .05, 10).translate(SLANT.x + .32, H - .03, SLANT.z + .32), C.lamp));
  }

  // ---- inside: one big empty room, white, with a floor of pale boards ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const X0 = SHOP.left, X1 = IN, Z0 = SHOP.back, Z1 = F - T, Y = SHOP.top, white = 0xf4eee4, skirt = 0xc9c2cc, k = T * Math.tan(Math.PI / 8), A = HALF - CUT - k, B = F - CUT - k;   // A, B: where the slanting wall meets the others, inside
    const plan = [[X0, Z0], [X1, Z0], [X1, B], [A, Z1], [X0, Z1]], end = (z) => Math.min(X1, A + (Z1 - z));   // end: how far the room goes at z
    kit.light = 3.5; storey(0xd8b48a, plan, -.2, .035); storey(white, plan, Y, Y + .03); kit.light = 0;
    for (let i = 1, n = Math.round((Z1 - Z0) / .42); i < n; i++) { const z = Z0 + i * .42, x = X0 + 1 + (i * 3.7) % 7; inside(0xb88c68, X0, end(z), .03, .04, z - .012, z + .012); if (x < end(z + .42)) inside(0xb88c68, x, x + .024, .03, .04, z, Math.min(Z1, z + .42)); }
    inside(white, X0, X1, 0, Y, Z0 - .02, Z0); inside(white, X0 - .02, X0, 0, Y, Z0, Z1); inside(skirt, X0, X1, 0, .14, Z0, Z0 + .03); inside(skirt, X0, X0 + .03, 0, .14, Z0, Z1);
    // the backs of the walls along the street, round their windows
    const near = (p, q, y0, y1) => inside(white, Math.max(X0, p), Math.min(A, q), y0, y1, Z1 - .012, Z1), by = (p, q, y0, y1) => inside(white, X1 - .012, X1, y0, y1, Math.max(Z0, -q), Math.min(B, -p));
    for (const [line, f, last] of [[FACE, near, -X0], [FLANK, by, -Z0]]) { f(-9, 9, H, Y); for (const [what, p, q] of line) if (Math.abs(p) < last + 9 && !(f === near && q < X0)) { if (what === 'bay') f(p, q, 0, .36); else if (Math.min(q, f === near ? A : -Z0) > Math.max(p, f === near ? X0 : -B)) f(p, q, 0, H); } }
    by(.05, 1.25, 0, H);
    kit.light = 3.5; const e = DOOR.w / 2, m = at(SLANT.x, 0, SLANT.z, SLANT.turn); box(m, white, -LONGWISE + k, LONGWISE - k, H, Y, -T - .012, -T, 0); for (const d of [-1, 1]) box(m, white, d < 0 ? -LONGWISE + k : e, d < 0 ? -e : LONGWISE - k, 0, .36, -T - .012, -T, 0); kit.light = 0;
    // rows of small lamps on rails
    for (const z of [-2.2, .8, 3.8]) { inside(C.shop, X0 + .8, 5.4, Y - .1, Y - .04, z - .03, z + .03, -.012); for (let x = X0 + 1.4; x < 5.3; x += 1.5) { kit.light = 3.5; add(new THREE.CylinderGeometry(.06, .13, .24, 9).translate(x, Y - .24, z), C.shop, null, -.016); kit.light = 4.5; ball(null, C.lamp, x, Y - .36, z, .08, 0); kit.light = 0; } }
  }

  const out = kit.finish();
  out.userData.rooms = [[-.6, -1.6], [4.6, -1.6], [-.6, 3.4], [4.4, 3]].map(([x, z]) => [x, 2.5 + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
