// ---------- Oval-window corner building ----------
// A six-storey New York apartment building in cream plaster, whose corner is a round tower from the first floor of flats up to the cornice. White stone is carved round every window: shells over the grand ones, blocks up the
// sides of the others, and wreaths round the small oval ones on its front. It has a deep red-brown cornice, and a rusty fire escape on the front.
// The ground floor is a smooth gray shop front with windows shaped like eyes and an orange door by the corner, under a big gray sign that goes round it, with nothing on it yet.
//
// Its front faces +z and is 16 m wide; its other finished side faces -x, for the corner, and is 16 m wide too. The shop can be walked into: it's one big room, empty for now.
// The flats are solid, but the fire escape can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const HALF = 8, L = -HALF, FRONT = 8, BACK = -8, DEEP = -1;
const RISE = 3, FLOORS = [0, 1, 2, 3, 4].map((i) => 4.6 + i * RISE), LOW = 3.9, BAND = 5, ROOF = 20.1, TOP = 20.6, OVER = 1;
const TOWER = { in: 1.6, r: 1.9 }, CX = L + TOWER.in, CZ = FRONT - TOWER.in;   // the tower: how far in from both walls its middle is, and its radius
const COLUMNS = [-3.9, -.9, 2.6, 4.4, 6.75], GRAND = [1, 4], OVALS = [-2.38, .56], SIDE = [4.1, 1.9, -.3, -2.5, -4.7, -6.9], ROUND = [-1, -45, -89].map((a) => a * Math.PI / 180);   // the windows' middles: along the front (GRAND: which of those have shells), along the side (as z), and which way the tower's face
const T = .2, HEAD = 2.95, DOOR = { x: -6.35, w: 1.3, h: 2.25 }, SHOP = { x0: L + T, x1: 5.5, back: .8, top: 3.35 };
const EYES = [[-5.4, -1.95], [-1.65, 1.8], [2.1, 5.3]], SIDE_EYE = [1.3, 4.7], SIDE_GLASS = [5, 7.4];   // the shop's windows: the eyes along the front, and the eye and the plain glass along the side
const SIGN = { y0: 3, y1: 4.4, out: .28, end: .5 };   // end: how far it goes along the side
const ESCAPE = { middle: 3.5, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x6a2c38, 0x8e4a4a] };

const C = {
  brick: 0xe6c390, light: 0xf2d8a8, dark: 0xc49c78, stone: 0xece2d4, stoneLight: 0xfffaf0, stoneDark: 0xb8a8a0, cornice: 0x8a4438, corniceLight: 0xa85c48, corniceDark: 0x5c2c34,
  paint: 0xb0b0bc, paintLight: 0xc8c8d2, paintDark: 0x84849a, tile: 0x38324c, tileLight: 0x4e4868, shop: 0x5a5870, shopLight: 0x7a7890, orange: 0xf0702c, orangeLight: 0xff9440, board: 0xe4e4ea,
  sash: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a94a6,
};

// What can be stood on and what's in the way (see solid.js)
export const ovalcornerSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(L, HALF, BACK, F, ROOF, SHOP.top); add(L, HALF, BACK, F, .035);
  wall(L, HALF, BACK, SHOP.back); wall(SHOP.x1, HALF, BACK, F); wall(L, L + T, BACK, F); wall(L, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  add(L - SIGN.out, HALF, F, F + SIGN.out, SIGN.y1, SIGN.y0); add(L - SIGN.out, L, SIGN.end, F + SIGN.out, SIGN.y1, SIGN.y0);
  add(L - OVER, HALF, F - .5, F + OVER, TOP, TOP - 1); add(L - OVER, L + .5, BACK, F, TOP, TOP - 1); add(HALF - .3, HALF, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-.6, 2, -4.6, -2, ROOF + 2.3, ROOF); add(4, 5.4, -5.6, -4.4, ROOF + 1.6, ROOF);
  const [p, q] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: p, z: F + q, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = [[SHOP.x0, SHOP.x1, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.orange, dark: C.shop, window: true }];
  return list;
})();

// The way round both finished sides and the tower between them, `e` out from the walls: from the far end of the front to the far end of the side
const ARC = 16, outline = (e) => { const r = TOWER.r + e, a = Math.acos((TOWER.in + e) / r); return [[HALF, FRONT + e], ...Array.from({ length: ARC + 1 }, (_, i) => { const t = a - (Math.PI / 2 + a * 2) * i / ARC; return [CX + Math.sin(t) * r, CZ + Math.cos(t) * r]; }), [L - e, BACK]]; };

export function ovalcornerGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, storey, ball } = kit, F = FRONT;
  const into = (m, n) => new THREE.Matrix4().multiplyMatrices(m, n), put = (m, x, y, z, turn = 0) => into(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(L, 0, 0, -Math.PI / 2), party = at(HALF, 0, 0, Math.PI / 2), back = at(0, 0, BACK, Math.PI), tower = (turn, out = 0) => at(CX + Math.sin(turn) * (TOWER.r + out), 0, CZ + Math.cos(turn) * (TOWER.r + out), turn);   // each a frame with x along the wall and z out from it (along the side, x is z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  const across = (m, x, w) => into(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, 0, 0));   // for an outline seen from the side, [out, y], made w wide
  // an outline [[out, y], ...], from the wall at the bottom round to the wall at the top, drawn all along a way like `outline`
  function strip(hex, profile, way, ink = -.03) {
    const lines = profile.map(([e, y]) => way(e).map(([x, z]) => [x, y, z])), p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d), last = lines[0].length - 1;
    for (let j = 1; j < lines.length; j++) for (let i = 0; i < last; i++) quad(lines[j - 1][i], lines[j][i], lines[j][i + 1], lines[j - 1][i + 1]);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(profile.map(([e, y]) => new THREE.Vector2(e, y)), [])) { p.push(...lines[a][last], ...lines[b][last], ...lines[c][last]); p.push(...lines[a][0], ...lines[c][0], ...lines[b][0]); }
    add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), hex, null, ink);
  }
  const course = (hex, e, y0, y1, ink) => strip(hex, [[-.04, y0], [e, y0], [e, y1], [-.04, y1]], outline, ink);

  // ---- the walls ----
  storey(C.brick, [[HALF, BACK], ...outline(0)], SIGN.y1 - .02, ROOF - .05, -.05); storey(C.paint, [[L, BACK], [HALF, BACK], [HALF, F], [L, F]], LOW, SIGN.y1, 0);
  storey(C.paint, [[L, BACK], [HALF, BACK], [HALF, F], [L, F]], LOW - .06, LOW, 0);
  box(null, C.paint, L + T, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.paint, SHOP.x1 + .02, HALF, DEEP, LOW, SHOP.back - .02, F - T, 0);
  for (const [x, z] of [[L, BACK], [HALF, BACK], [HALF, F]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  const patch = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .9) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  FLOORS.forEach((y, i) => { if (i > 1) { for (const z of [3, .8, -5.8]) if (rand() < .75) patch(side, z, y + .5 + rand() * 1.5); } });
  for (let i = 0; i < 15; i++) { patch(party, -6.4 + rand() * 12.8, 1 + i * 1.25); if (i % 3 === 0) patch(back, i % 2 ? 1.15 : -3.45, 1.6 + i * 1.25); }
  // the painted band at the bottom, and the ledges
  strip(C.paint, [[0, SIGN.y1], [.1, SIGN.y1], [.1, BAND - .1], [0, BAND - .1]], outline, -.035); course(C.paintLight, .2, BAND - .12, BAND + .04);
  for (const [i, big] of [[1, 1], [4, 0]]) { const y = FLOORS[i]; course(C.stone, .12, y + .02, y + .22); course(C.stoneLight, big ? .28 : .2, y + .22, y + .32, -.025); }

  for (const i of [2, 3]) strip(C.stone, [[-.04, FLOORS[i] + .1], [.14, FLOORS[i] + .1], [.2, FLOORS[i] + .28], [-.04, FLOORS[i] + .28]], (e) => outline(e).slice(1, -1), -.025);   // (these only round the tower)

  // ---- windows. over: 'curve' (a stone frame, with a shell over it), 'key' (blocks up its sides, and a flat piece with a keystone), 'blocks' (only those) ----
  function windowAt(m, h, { over, cool = false, w = .52, round = false } = {}) {
    const f = .1, own = .02 + .96 * rand(), Z = round ? -.16 : 0;   // (on the tower, everything starts from inside its curve)
    box(m, C.sash, -w - .06, w + .06, -.04, h + .05, Z, .06, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    box(m, C.stone, -w - .2, w + .2, -.18, -.03, Z, .26, .03);
    if (over === 'curve' || over === 'gable') {
      const W = w + .36, n = 10, arc = (r, up, y0) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, y0 + up * (1 - u * u)]; }), peak = (r, up, y0) => [[r, y0], [0, y0 + up], [-r, y0]], top = over === 'curve' ? arc : peak;
      for (const d of [-1, 1]) { const x = d * (w + .16); box(m, C.stone, x - .09, x + .09, -.03, h + .06, Z, .14, .022); box(m, C.stoneLight, x - .13, x + .13, h - .1, h + .12, Z, .24, .02); }
      box(m, C.stone, -w - .26, w + .26, h + .08, h + .26, Z, .17, .022); box(m, C.stoneLight, -W, W, h + .26, h + .34, Z, .32, .024);
      slab(m, C.stoneLight, top(W - .02, .42, h + .34), Z, .28, .028); slab(m, C.stoneDark, top(W - .22, .27, h + .38), .28, .29, 0);
      for (const d of [-2, -1, 0, 1, 2]) slab(m, C.stoneLight, [[d * .05 - .02, h + .4], [d * .05 + .02, h + .4], [d * .13 + .045, h + .8 - d * d * .04], [d * .13 - .045, h + .8 - d * d * .04]], .29, .35, .012);
    } else if (over) {
      for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { const w1 = k % 2 ? .16 : .3, y0 = h * k / 4 + .01; box(m, k % 2 ? C.stone : C.stoneLight, d < 0 ? -w - .08 - w1 : w + .08, d < 0 ? -w - .08 : w + .08 + w1, y0, y0 + h / 4 - .04, Z, k % 2 ? .09 : .13, .014); }
      if (over === 'key') {
      for (const d of [-1, 1]) slab(m, C.stone, [[d * .13, h + .07], [d * (w + .12), h + .07], [d * (w + .28), h + .36], [d * .2, h + .36]], Z, .13, .024);
      slab(m, C.stoneLight, [[-.12, h + .03], [.12, h + .03], [.2, h + .5], [-.2, h + .5]], Z, .22, .028);
      }
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  // a small oval one in a wreath. Its middle is at the frame's; blind: filled in long ago
  function ovalAt(m, blind) {
    const egg = (a, b) => Array.from({ length: 20 }, (_, i) => [Math.cos(i * Math.PI / 10) * a, Math.sin(i * Math.PI / 10) * b]), own = .02 + .96 * rand();
    slab(m, C.stone, egg(.48, .84), 0, .1, .025); for (let i = 0; i < 14; i++) { const t = (i + .5) * Math.PI / 7; ball(m, i % 2 ? C.stoneLight : C.stone, Math.cos(t) * .41, Math.sin(t) * .76, .1, .1, .014); }
    for (const d of [-1, 1]) slab(m, C.stoneLight, [[-.15, d * .8 - .1], [.15, d * .8 - .1], [.2, d * .8 + .1], [-.2, d * .8 + .1]], .08, .24, .018);
    slab(m, blind ? C.stoneDark : C.sash, egg(.32, .66), .1, .14, .012);
    if (blind) { slab(m, C.dark, egg(.27, .6), .14, .15, 0); return; }
    lit(1 + own, () => slab(m, C.glass, egg(.26, .59), .14, .155, 0)); lit(2 + own, () => slab(m, C.shine, [[-.15, -.34], [-.05, -.34], [.1, -.06], [0, -.06]], .155, .16, 0)); box(m, C.sash, -.27, .27, -.03, .03, .14, .19, .008);
  }
  FLOORS.forEach((y, i) => {
    const h = i === 4 ? 1.4 : 1.65, over = (grand) => i === 4 ? 'blocks' : grand ? 'curve' : 'key', Y = y + .62;
    COLUMNS.forEach((x, k) => windowAt(put(front, x, Y, 0), h, { over: over(GRAND.includes(k)), cool: ['0,1', '4,2', '3,3'].includes(k + ',' + i) }));
    OVALS.forEach((x, k) => { if (i < 4) ovalAt(put(front, x, Y + .8, 0), k === 1); else windowAt(put(front, x, Y + .3, 0), .8, { w: .27 }); });
    SIDE.forEach((x, k) => windowAt(put(side, x, Y, 0), h, { over: over(k % 3 === 2), cool: ['1,1', '0,2', '3,3', '4,0'].includes(k + ',' + i) }));
    ROUND.forEach((a, k) => windowAt(put(tower(a, -.02), 0, Y, 0), h, { over: i === 4 ? null : 'curve', w: .46, round: true, cool: k === 2 && i === 0 }));
    for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) windowAt(put(back, x, Y, 0), h);
  });
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) windowAt(put(back, x, 1.1, 0), 1.7);

  // ---- the cornice: a stone band, then the green part, with brackets all the way round ----
  course(C.stone, .1, TOP - 1.62, TOP - 1.42, -.025); course(C.corniceDark, .1, TOP - 1.3, TOP - .5); course(C.corniceLight, .22, TOP - 1.4, TOP - 1.26, -.025);
  strip(C.cornice, [[0, TOP - .66], [.3, TOP - .6], [.62, TOP - .48], [.78, TOP - .24], [0, TOP - .24]], outline, -.03); course(C.corniceLight, OVER, TOP - .24, TOP, -.05);
  const bracket = (m, x) => slab(across(m, x, .2), C.cornice, [[-.1, TOP - 1.24], [.2, TOP - 1.24], [.3, TOP - 1], [.72, TOP - .5], [.72, TOP - .28], [-.1, TOP - .28]], 0, .2, -.026), tooth = (m, x) => box(m, C.corniceLight, x - .07, x + .07, TOP - .94, TOP - .72, -.1, .2, .012);
  for (let i = 0; i < 14; i++) { const x = HALF - .2 - i * .98; if (x > CX + 1.15) { bracket(front, x - .1); if (x - .98 > CX + 1.15) for (const u of [.32, .5, .68]) tooth(front, x - .98 * u); } }
  for (let i = 0; i < 14; i++) { const z = BACK + .2 + i * .98; if (z < CZ - 1.15) { bracket(side, z - .1); if (z + .98 < CZ - 1.15) for (const u of [.32, .5, .68]) tooth(side, z + .98 * u); } }
  for (let i = 0; i < 6; i++) { const a = .36 - (Math.PI / 2 + .72) * i / 5; bracket(tower(a), -.1); if (i < 5) for (const u of [.33, .5, .67]) tooth(tower(a - (Math.PI / 2 + .72) / 5 * u), 0); }

  // ---- the roof: the hut over the stairs, and a chimney ----
  storey(C.roof, [[HALF, BACK + .02], ...outline(0)], ROOF - .05, ROOF);
  box(null, C.dark, HALF - .3, HALF, ROOF - .05, TOP, BACK, F, -.04); box(null, C.dark, L, HALF - .3, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.brick, -.6, 2, ROOF, ROOF + 2.15, -4.6, -2, -.055); box(null, C.corniceDark, -.75, 2.15, ROOF + 2.15, ROOF + 2.3, -4.75, -1.85, -.05);
  { const m = at(.7, ROOF, -2); box(m, C.shopLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.dark, 4, 5.4, ROOF, ROOF + 1.45, -5.6, -4.4, -.05); box(null, C.stoneDark, 3.9, 5.5, ROOF + 1.45, ROOF + 1.6, -5.7, -4.3, -.04);
  for (const x of [4.3, 4.7, 5.1]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, -5), 0xc8705c, null, -.03);

  escapeShape(kit, front, ESCAPE);

  // ---- the ground floor ----
  const H = HEAD;
  // the two halves of a wall from p to q, below and above an opening shaped like an eye
  const eye = (p, q, e = 0) => { const a = p + .12 - e, b = q - .12 + e, n = 14, y = 1.95, side = (up) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1; return [(a + b) / 2 + u * (b - a) / 2, y + up * Math.pow(1 - u * u, .62)]; }); return { low: side(-.95 - e), high: side(.82 + e) }; };
  const round = (m, hex, p, q, z0, z1, ink, e = 0) => { const { low, high } = eye(p, q, e), y = low[0][1]; slab(m, hex, [[p, DEEP], [q, DEEP], [q, y], ...low.slice().reverse(), [p, y]], z0, z1, ink); slab(m, hex, [[p, y], ...high, [q, y], [q, H], [p, H]], z0, z1, ink); };
  {
    box(null, C.paint, L, HALF, H, LOW, F - T, F, 0); box(null, C.paint, L, L + T, H, LOW, BACK, F - T, 0);
    const wall = (m, hex, p, q) => box(m, hex, p, q, DEEP, H, -T, 0, 0), foot = (m, p, q) => box(m, C.paintDark, p, q, DEEP, .22, 0, .05, .016), post = (m, p, q) => { box(m, C.shopLight, p, q, DEEP, H, -T, .1, .02); };
    const window = (m, p, q) => {   // an eye, with a rim of its own and two thin bars
      round(m, C.paint, p, q, -T, 0, 0); foot(m, p, q); const a = eye(p, q), b = eye(p, q, .09); for (const k of ['low', 'high']) slab(m, C.paintLight, k === 'low' ? [...b.low, ...a.low.slice().reverse()] : [...a.high, ...b.high.slice().reverse()], -.02, .05, .014);
      for (const u of [1 / 3, 2 / 3]) { const x = p + (q - p) * u; box(m, C.shop, x - .025, x + .025, 1.12, 2.66, -.13, -.07, .006); }
      box(m, C.paintDark, p + .3, q - .3, .36, .8, 0, .012, 0);
    };
    for (const [p, q] of EYES) window(front, p, q); window(side, ...SIDE_EYE);
    // the corner post, and what's between the windows
    const a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
    post(front, L, a - .1); post(side, SIDE_GLASS[1], F); wall(front, C.paint, b + .1, EYES[0][0]); for (const [p, q] of [[EYES[0][1], EYES[1][0]], [EYES[1][1], EYES[2][0]], [EYES[2][1], 5.6]]) post(front, p, q); post(side, SIDE_EYE[1], SIDE_GLASS[0]); post(side, .8, SIDE_EYE[0]);
    { const [p, q] = SIDE_GLASS; box(side, C.shop, p, q, DEEP, .4, -T, .03, .018); box(side, C.orange, p, q, .4, .48, -T, .07, .016); box(side, C.shop, p, q, H - .1, H, -T, .03, .014); for (const x of [p + .035, (p + q) / 2, q - .035]) box(side, C.shop, x - .035, x + .035, .46, H, -.13, .02, .01); }
    // the door, in orange
    for (const x of [a - .05, b + .05]) box(front, C.orange, x - .05, x + .05, DEEP, H, -T, .12, .018); box(front, C.orange, a, b, DOOR.h, DOOR.h + .1, -T, .08, .014); box(front, C.step, a, b, -.4, .04, -T, .22, .02);
    // the rest of the front, with the flats' door
    const x = 6.75, m = put(front, x, 0, 0); wall(front, C.paint, 5.6, HALF); foot(front, 5.6, x - .68); foot(front, x + .68, HALF);
    const door = (m, w, glass, hex) => { box(m, C.shop, -w - .1, w + .1, 0, 2.44, 0, .07, .02); box(m, hex, -w, w, .05, 2.3, .07, .12, .016); if (glass) lit(4.5, () => box(m, C.lamp, -w + .16, w - .16, 1.05, 2.1, .12, .14, .015)); else for (const [p, q] of [[.25, 1], [1.2, 2.1]]) box(m, C.tileLight, -w + .14, w - .14, p, q, .12, .14, .012); ball(m, C.yellow, w - .09, 1, .17, .05); box(m, C.step, -w - .1, w + .1, -.4, .05, 0, .3, .02); };
    door(m, .55, true, C.corniceDark);
    // the far part of the side, in dark tiles, with a back door and a high window
    wall(side, C.tile, BACK, .8); for (let r = 0; r < 9; r++) for (let k = 0; k < 11; k++) if (rand() < .3) { const u = BACK + .1 + k * .78 + (r % 2) * .3; if (u + .6 < .75) box(side, C.tileLight, u, u + .6, .1 + r * .32, .36 + r * .32, 0, .014, 0); }
    door(put(side, -5.6, 0, 0), .5, false, C.shop); windowAt(put(side, -2, 1.3, 0), 1.2, { w: .8 });

    // the sign, round the corner, with a blank board on each side
    const { y0, y1, out, end } = SIGN, way = (e) => [[HALF, F + e], [L - e, F + e], [L - e, end]];
    strip(C.paint, [[0, y0], [out, y0], [out, y1], [0, y1]], way, -.035); for (const [p, q] of [[y0 - .03, y0 + .09], [y1 - .09, y1 + .03]]) strip(C.paintDark, [[0, p], [out + .05, p], [out + .05, q], [0, q]], way, -.016);
    for (const [m, p, q] of [[front, -7.4, -2.2], [front, -1.7, 4.4], [side, 1.6, 7.2]]) box(m, C.board, p, q, y0 + .24, y1 - .24, out, out + .05, .016);
  }

  // ---- inside: one big empty room, with a checked floor ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const { x0: X0, x1: X1, back: Z0, top: Y } = SHOP, Z1 = F - T, white = 0xf6efe0, low = 0xf08a48, rail = 0xb84c30, n = 14, k = 7, w = (X1 - X0) / n, d = (Z1 - Z0) / k;
    inside(0xe0dace, X0, X1, -.2, .035, Z0, F - .02); for (let i = 0; i < n; i++) for (let j = i % 2; j < k; j += 2) inside(0xb0aebc, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * d, Z0 + (j + 1) * d);
    inside(white, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    const dado = (x0, x1, z0, z1, dx, dz) => { const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(white, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03); };
    dado(X0, X1, Z0 - .02, Z0, 0, 1); dado(X1, X1 + .02, Z0, Z1, -1, 0);
    // the backs of the walls along the street, round their windows
    const near = (p, q, y0, y1) => inside(white, Math.max(X0, p), Math.min(X1, q), y0, y1, Z1 - .012, Z1), by = (p, q, y0, y1) => inside(white, X0, X0 + .012, y0, y1, Math.max(Z0, p), Math.min(Z1, q));
    near(-9, 9, H, Y); by(-9, 9, H, Y); near(-9, DOOR.x - DOOR.w / 2, 0, H); near(DOOR.x + DOOR.w / 2, EYES[0][0], 0, H); near(EYES[0][1], EYES[1][0], 0, H); near(EYES[1][1], EYES[2][0], 0, H); near(EYES[2][1], 9, 0, H);
    by(-9, SIDE_EYE[0], 0, H); by(SIDE_EYE[1], SIDE_GLASS[0], 0, H); by(...SIDE_GLASS, 0, .46); by(SIDE_GLASS[1], 9, 0, H);
    kit.light = 3.5; for (const [p, q] of EYES) round(front, white, p, q, -T - .012, -T, 0); round(side, white, ...SIDE_EYE, -T - .012, -T, 0); kit.light = 0;
    for (const x of [-5.4, -1.6, 2.2]) for (const z of [1.5, 4.8]) { inside(C.metal, x - .17, x + .17, Y - .09, Y, z, z + 2, -.016); for (const u of [-.09, .09]) inside(0xf2fbff, x + u - .035, x + u + .035, Y - .16, Y - .09, z + .08, z + 1.92, -.01, 4.5); }   // fluorescent tubes
  }

  const out = kit.finish();
  out.userData.rooms = [[-5, 2.2], [1.8, 2.2], [-5, 5], [1.8, 5]].map(([x, z]) => [x, 2.5 + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
