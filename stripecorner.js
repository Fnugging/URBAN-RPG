// ---------- Striped corner building ----------
// A six-storey New York apartment building of red brick whose corner is cut off at a slant. Stripes of cream stone run round its first floor of flats, and round the corner all the way up; every window has a carved cream piece over it,
// and there's a big cream cornice and a dark red fire escape on each street. Along the ground there are pale stone pillars with glass between them, and two shops: a big one on the corner and a little one at the far end
// of the front. Their signs are white, with nothing on them yet. Round the side there's a black awning over a roller shutter.
//
// Its front faces +z and is 16 m wide; its other finished side faces -x, for the corner, and is 16 m wide too. Both shops can be walked into, and are empty for now.
// The flats are solid, but both fire escapes can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const HALF = 8, L = -HALF, FRONT = 8, BACK = -8, DEEP = -1;
const RISE = 3, FLOORS = [0, 1, 2, 3, 4].map((i) => 4.6 + i * RISE), LOW = 3.9, BAND = 5, ROOF = 20.1, TOP = 20.6, OVER = 1;
const CUT = 1.9, SLANT = Math.tan(Math.PI / 8), NEAR = -3.85, FLANK_NEAR = 3.95;   // the corner: how much of each wall is cut off, and how far along each the stripes go above the first floor
const COLUMNS = [-5, -2.6, 0, 1.9, 4.3, 6.6], SIDE = [5.1, 2.8, .7, -1.3, -3.7, -6.2];   // the windows' middles: along the front, and along the side (as z)
const T = .2, HEAD = 2.95, Y_IN = 3.35;
const SHOPS = [{ x0: L + T, x1: 2.25, back: .6, door: { x: -6.3, w: 1.3, h: 2.25 } }, { x0: 2.65, x1: 6, back: 1.4, door: { x: 5.1, w: 1.25, h: 2.25 } }];
const FACE = [['pier', -8, -7.1], ['bay', -5.5, -4.9, 1], ['pier', -4.9, -4.3], ['bay', -4.3, -1.8, 1], ['pier', -1.8, -1.2], ['bay', -1.2, 1.9, 2], ['pier', 1.9, 2.75], ['bay', 2.75, 4.35, 1], ['pier', 5.85, 6.25], ['wall', 6.25, 8]];   // the ground floor: [what, from, to, panes]. The shops' doors are in the gaps
const FLANK = [['pier', 7.4, 8], ['bay', 4.2, 7.4, 2], ['pier', 3.6, 4.2], ['wall', -1.6, 3.6], ['dark', -8, -1.6]];
const SIGN = { y0: 3, y1: 4.4, out: .28, to: -4.6, side: 3.9, second: 2.4 };   // to, side: how far the corner one goes along the front and along the side; second: where the other starts
const ESCAPES = [{ middle: .95 }, { middle: -.3 }].map((e) => ({ ...e, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x7a2436, 0x9c3c48] }));   // on the front, and on the side

const C = {
  brick: 0xa83a34, light: 0xc05444, dark: 0x842c34, stone: 0xe0d0a0, stoneLight: 0xf2e6bc, stoneDark: 0xb09c74, cornice: 0xe6dcc0, corniceLight: 0xf8f0d8, corniceDark: 0xb4a68c,
  paint: 0xdcc8a8, paintLight: 0xeedcbc, paintDark: 0xb49c84, steel: 0xa8acbc, steelLight: 0xc8ccd8, steelDark: 0x74788c, board: 0xf2f0f0, trim: 0xd0384a, tile: 0x38324c, tileLight: 0x4e4868, cloth: 0x2c2640, clothLight: 0x463e60,
  sash: 0xe8e4dc, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, black: 0x2b2442, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a94a6,
};

// What can be stood on and what's in the way (see solid.js)
export const stripecornerSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, [A, B] = SHOPS;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(L, HALF, BACK, F, ROOF, Y_IN); add(L, HALF, BACK, F, .035);
  wall(L, HALF, BACK, A.back); wall(A.x1, HALF, BACK, B.back); wall(L, L + T, BACK, F); wall(A.x1, B.x0, BACK, F); wall(B.x1, HALF, BACK, F);
  let from = L; for (const { door: d } of SHOPS) { const a = d.x - d.w / 2, b = d.x + d.w / 2; wall(from, a, F - T, F); wall(a, b, F - T, F, LOW, d.h); from = b; } wall(from, HALF, F - T, F);
  add(L - SIGN.out, HALF, F, F + SIGN.out, SIGN.y1, SIGN.y0); add(L - SIGN.out, L, SIGN.side, F + SIGN.out, SIGN.y1, SIGN.y0); add(L - 1, L, -7.9, -1.7, 3.7, 2.7);
  add(L - OVER, HALF, F - .5, F + OVER, TOP, TOP - 1); add(L - OVER, L + .5, BACK, F, TOP, TOP - 1); add(HALF - .3, HALF, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-.6, 2, -4.6, -2, ROOF + 2.3, ROOF); add(4, 5.4, -5.6, -4.4, ROOF + 1.6, ROOF);
  const [p, q] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPES[0]), [u, v] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(L - z1, L - z0, x0, x1, top, bottom), ESCAPES[1]), ends = { bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) };
  list.ladders = [{ x: p, z: F + q, turn: 0, ...ends }, { x: L - v, z: u, turn: -Math.PI / 2, ...ends }];
  list.home = SHOPS.map((s) => [s.x0, s.x1, s.back, F - T, lift(0), lift(Y_IN)]);   // the camera goes through their walls
  list.doors = SHOPS.map(({ door: d }) => ({ x: d.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: d.w, h: d.h, color: C.steelLight, dark: C.steelDark, window: true }));
  return list;
})();

// The way round both finished sides and the slant between them, `e` out from the walls: from the far end of the front to the far end of the side
const outline = (e) => [[HALF, FRONT + e], [L + CUT - SLANT * e, FRONT + e], [L - e, FRONT - CUT + SLANT * e], [L - e, BACK]], corner = (e) => { const w = outline(e); return [[NEAR, FRONT + e], w[1], w[2], [L - e, FLANK_NEAR]]; };   // corner: only as far as the stripes go

export function stripecornerGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, storey, ball } = kit, F = FRONT;
  const into = (m, n) => new THREE.Matrix4().multiplyMatrices(m, n), put = (m, x, y, z, turn = 0) => into(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(L, 0, 0, -Math.PI / 2), party = at(HALF, 0, 0, Math.PI / 2), back = at(0, 0, BACK, Math.PI), slant = at(L + CUT / 2, 0, F - CUT / 2, -Math.PI / 4);   // each a frame with x along the wall and z out from it (along the side, x is z)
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
  storey(C.brick, [[HALF, BACK], ...outline(0)], SIGN.y1 - .02, ROOF - .05, -.05);
  storey(C.paint, [[L, BACK], [HALF, BACK], [HALF, F], [L, F]], LOW - .06, SIGN.y1, 0);
  box(null, C.paint, L + T, HALF, DEEP, LOW, BACK, SHOPS[0].back - .02, 0); box(null, C.paint, SHOPS[0].x1 + .02, HALF, DEEP, LOW, SHOPS[0].back - .02, SHOPS[1].back - .02, 0); box(null, C.paint, SHOPS[0].x1 + .02, SHOPS[1].x0 - .02, DEEP, LOW, SHOPS[1].back - .02, F - T, 0); box(null, C.paint, SHOPS[1].x1 + .02, HALF, DEEP, LOW, SHOPS[1].back - .02, F - T, 0);
  for (const [x, z] of [[L, BACK], [HALF, BACK], [HALF, F]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  // the stripes: all round the first floor, and only round the corner above it
  for (let y = BAND + .3; y < FLOORS[1] - .2; y += .46) course(C.stone, .035, y, y + .13, 0);
  for (let i = 1; i < 5; i++) for (let k = 0; k < 6; k++) { const y = FLOORS[i] + .5 + k * .44; if (y < TOP - 1.9) strip(C.stone, [[-.04, y], [.035, y], [.035, y + .13], [-.04, y + .13]], corner, 0); }
  const patch = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .9) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  FLOORS.forEach((y, i) => { if (i > 0) { for (const x of [-1.3, .95, 3.1, 5.45]) if (rand() < .75) patch(front, x, y + .5 + rand() * 1.5); for (const z of [1.75, -.3, -2.5, -4.95]) if (rand() < .75) patch(side, z, y + .5 + rand() * 1.5); } });
  for (let i = 0; i < 15; i++) { patch(party, -6.4 + rand() * 12.8, 1 + i * 1.25); if (i % 3 === 0) patch(back, i % 2 ? 1.15 : -3.45, 1.6 + i * 1.25); }
  // the painted band at the bottom, and the ledges
  strip(C.stone, [[0, SIGN.y1], [.1, SIGN.y1], [.1, BAND - .1], [0, BAND - .1]], outline, -.03); course(C.stoneLight, .2, BAND - .12, BAND + .04);
  for (const [i, big] of [[1, 1], [4, 0]]) { const y = FLOORS[i]; course(C.stone, .12, y + .02, y + .22); course(C.stoneLight, big ? .28 : .2, y + .22, y + .32, -.025); }

  // ---- windows. over: 'curve' (a stone frame, with that over it), 'key' (a flat piece with a keystone) ----
  function windowAt(m, h, { over, cool = false, w = .52 } = {}) {
    const f = .1, own = .02 + .96 * rand(), Z = 0;
    box(m, C.sash, -w - .06, w + .06, -.04, h + .05, Z, .06, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    box(m, C.stone, -w - .2, w + .2, -.18, -.03, Z, .26, .03);
    if (over === 'curve') {
      const W = w + .36, n = 10, arc = (r, up, y0) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, y0 + up * (1 - u * u)]; }), top = arc;
      for (const d of [-1, 1]) { const x = d * (w + .16); box(m, C.stone, x - .09, x + .09, -.03, h + .06, Z, .14, .022); box(m, C.stoneLight, x - .13, x + .13, h - .1, h + .12, Z, .24, .02); }
      box(m, C.stone, -w - .26, w + .26, h + .08, h + .26, Z, .17, .022); box(m, C.stoneLight, -W, W, h + .26, h + .34, Z, .32, .024);
      slab(m, C.stoneLight, top(W - .02, .42, h + .34), Z, .28, .028); slab(m, C.stoneDark, top(W - .22, .27, h + .38), .28, .29, 0);
      ball(m, C.stoneLight, 0, h + .48, .29, .075, -.01); for (const d of [-1, 1]) ball(m, C.stone, d * .22, h + .43, .29, .05, -.008);
    } else if (over === 'key') {
      for (const d of [-1, 1]) slab(m, C.stone, [[d * .13, h + .07], [d * (w + .12), h + .07], [d * (w + .28), h + .36], [d * .2, h + .36]], Z, .13, .024);
      slab(m, C.stoneLight, [[-.12, h + .03], [.12, h + .03], [.2, h + .5], [-.2, h + .5]], Z, .22, .028);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const h = i === 4 ? 1.4 : 1.65, Y = y + .62;
    COLUMNS.forEach((x, k) => windowAt(put(front, x, Y, 0), h, { over: i ? 'key' : 'curve', cool: ['1,0', '1,3', '1,4', '5,2'].includes(k + ',' + i) }));
    SIDE.forEach((x, k) => windowAt(put(side, x, Y, 0), h, { over: i ? 'key' : 'curve', w: k === 1 ? .68 : .52, cool: ['0,2', '1,1', '5,3'].includes(k + ',' + i) }));
    windowAt(put(slant, 0, Y, 0), h, { over: i ? 'key' : 'curve' });
    for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) windowAt(put(back, x, Y, 0), h);
  });
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) windowAt(put(back, x, 1.1, 0), 1.7);

  // ---- the cornice: a stone band, then the green part, with brackets all the way round ----
  course(C.stone, .1, TOP - 1.62, TOP - 1.42, -.025); course(C.corniceDark, .1, TOP - 1.3, TOP - .5); course(C.corniceLight, .22, TOP - 1.4, TOP - 1.26, -.025);
  strip(C.cornice, [[0, TOP - .66], [.3, TOP - .6], [.62, TOP - .48], [.78, TOP - .24], [0, TOP - .24]], outline, -.03); course(C.corniceLight, OVER, TOP - .24, TOP, -.05);
  const bracket = (m, x) => slab(across(m, x, .2), C.cornice, [[-.1, TOP - 1.24], [.2, TOP - 1.24], [.3, TOP - 1], [.72, TOP - .5], [.72, TOP - .28], [-.1, TOP - .28]], 0, .2, -.026), tooth = (m, x) => box(m, C.corniceLight, x - .07, x + .07, TOP - .94, TOP - .72, -.1, .2, .012);
  for (const [m, from, to] of [[front, L + CUT + .2, HALF - .2], [side, BACK + .2, F - CUT - .2], [slant, -1.1, 1.1]]) { const n = Math.round((to - from) / .75), d = (to - from) / n; for (let i = 0; i <= n; i++) { bracket(m, from + d * i - .1); if (i < n) for (const u of [.37, .63]) tooth(m, from + d * (i + u)); } }

  // ---- the roof: the hut over the stairs, and a chimney ----
  storey(C.roof, [[HALF, BACK + .02], ...outline(0)], ROOF - .05, ROOF);
  box(null, C.dark, HALF - .3, HALF, ROOF - .05, TOP, BACK, F, -.04); box(null, C.dark, L, HALF - .3, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.light, -.6, 2, ROOF, ROOF + 2.15, -4.6, -2, -.055); box(null, C.corniceDark, -.75, 2.15, ROOF + 2.15, ROOF + 2.3, -4.75, -1.85, -.05);
  { const m = at(.7, ROOF, -2); box(m, C.tileLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.dark, 4, 5.4, ROOF, ROOF + 1.45, -5.6, -4.4, -.05); box(null, C.stoneDark, 3.9, 5.5, ROOF + 1.45, ROOF + 1.6, -5.7, -4.3, -.04);
  for (const x of [4.3, 4.7, 5.1]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, -5), 0xc8705c, null, -.03);

  escapeShape(kit, front, ESCAPES[0]); escapeShape(kit, side, ESCAPES[1]);

  // ---- the ground floor ----
  const H = HEAD;
  {
    box(null, C.paint, L, HALF, H, LOW, F - T, F, 0); box(null, C.paint, L, L + T, H, LOW, BACK, F - T, 0);
    const pieces = {
      pier(m, p, q) { box(m, C.paint, p, q, DEEP, H, -T, .1, .022); box(m, C.paintDark, p, q, DEEP, .3, .1, .14, .015); },
      wall(m, p, q) { box(m, C.paint, p, q, DEEP, H, -T, 0, 0); box(m, C.paintDark, p, q, DEEP, .4, 0, .06, .018); },
      bay(m, p, q, n) { box(m, C.steelDark, p, q, DEEP, .24, -T, .05, .02); box(m, C.steelLight, p, q, .24, .31, -T, .08, .014); box(m, C.steelLight, p, q, H - .1, H, -T, .04, .012); box(m, C.steelLight, p, q, 2.25, 2.33, -.13, .03, .01); for (let i = 0; i <= n; i++) { const x = p + .035 + (q - p - .07) * i / n; box(m, C.steelLight, x - .035, x + .035, .28, H, -.13, .04, .01); } },
      dark(m, p, q) { box(m, C.tile, p, q, DEEP, H, -T, 0, 0); box(m, C.tileLight, p, q, DEEP, .4, 0, .06, .018); },
    };
    for (const [m, list] of [[front, FACE], [side, FLANK]]) for (const [what, ...rest] of list) pieces[what](m, ...rest);
    const door = (m, w, glass, hex) => { box(m, C.tile, -w - .1, w + .1, 0, 2.44, 0, .07, .02); box(m, hex, -w, w, .05, 2.3, .07, .12, .016); if (glass) lit(4.5, () => box(m, C.lamp, -w + .16, w - .16, 1.05, 2.1, .12, .14, .015)); else for (const [p, q] of [[.25, 1], [1.2, 2.1]]) box(m, C.tileLight, -w + .14, w - .14, p, q, .12, .14, .012); ball(m, C.yellow, w - .09, 1, .17, .05); box(m, C.step, -w - .1, w + .1, -.4, .05, 0, .3, .02); };
    door(put(front, 7.12, 0, 0), .55, true, 0x7a4038); door(put(side, -.65, 0, 0), .52, false, C.tile);
    // the shops' doors, with glass over them
    for (const { door: d } of SHOPS) { const a = d.x - d.w / 2, b = d.x + d.w / 2; for (const x of [a - .07, b + .07]) box(front, C.steelLight, x - .07, x + .07, DEEP, H, -T, .06, .014); box(front, C.steelLight, a, b, d.h, d.h + .09, -T, .05, .012); box(front, C.step, a, b, -.4, .04, -T, .22, .02); }
    box(front, C.steelLight, 4.35, 4.42, DEEP, H, -T, .05, 0);

    // the corner shop's sign, the slats beside it, and the little shop's sign
    const { y0, y1, out, to, side: end, second } = SIGN, way = (e) => [[to, F + e], [L - e, F + e], [L - e, end]];
    strip(C.board, [[0, y0], [out, y0], [out, y1], [0, y1]], way, -.035); for (const y of [y0 + .12, y1 - .2]) strip(C.trim, [[0, y], [out + .02, y], [out + .02, y + .07], [0, y + .07]], way, 0);
    box(front, C.steel, to, second, y0, y1, 0, .12, .02); for (const [p, q] of [[to + .15, -2.3], [-2.1, .1], [.3, second - .15]]) { box(front, C.steelDark, p, q, y0 + .15, y1 - .15, .12, .14, .012); for (let y = y0 + .22; y < y1 - .22; y += .15) box(front, C.steelLight, p + .05, q - .05, y, y + .07, .14, .19, .006); }
    box(front, C.board, second, HALF, y0, y1, 0, out, .035); box(front, C.trim, second + .15, HALF - .15, y0 + .12, y0 + .19, out, out + .02, 0); box(side, C.paint, BACK, end, y0 - .05, y1, 0, .05, 0); box(side, C.paintLight, BACK, end, y1 - .12, y1, 0, .14, .016);
    // the shutter round the side, and its awning
    { const [p, q] = [-7.3, -2.3]; box(side, C.metalDark, p, q, -.1, 2.7, 0, .03, .018); for (let y = .02; y < 2.6; y += .17) box(side, C.metal, p + .1, q - .1, y, y + .135, .03, .065, .006); for (const x of [p, -4.8, q]) box(side, C.tileLight, x - .09, x + .09, -.1, 2.75, 0, .13, .016);
      const a = -7.9, w = 6.2; slab(across(side, a + w / 2, w), C.cloth, [[0, 2.85], [1, 2.85], [1, 2.95], [0, 3.72]], 0, w, -.035); box(side, C.cloth, a, a + w, 2.66, 2.9, .96, 1, -.016); for (let x = a + .5; x < a + w - .2; x += .87) slab(across(side, x, .05), C.clothLight, [[1, 2.95], [1.02, 2.97], [0, 3.75], [0, 3.72]], 0, .05, 0); }
  }

  // ---- inside: two empty rooms, with checked floors ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; }, Y = Y_IN, Z1 = F - T;
    const looks = [{ white: 0xf2eee6, low: 0x6c88b8, rail: 0x3c5488, tile: 0xd8d6d4, other: 0xa4a6b8, lights: [-5.6, -2.7, .2] }, { white: 0xfbe8c8, low: 0xc8443c, rail: 0x8a2c34, tile: 0xf0dcc0, other: 0xc87858, lights: [4.3] }];
    SHOPS.forEach(({ x0: X0, x1: X1, back: Z0, door }, which) => {
      const { white, low, rail, tile, other, lights } = looks[which], n = Math.round((X1 - X0) / .8), k = Math.round((Z1 - Z0) / .8), w = (X1 - X0) / n, d = (Z1 - Z0) / k;
      inside(tile, X0, X1, -.2, .035, Z0, F - .02); for (let i = 0; i < n; i++) for (let j = i % 2; j < k; j += 2) inside(other, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * d, Z0 + (j + 1) * d);
      inside(white, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
      const dado = (x0, x1, z0, z1, dx, dz) => { const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(white, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03); };
      dado(X0, X1, Z0 - .02, Z0, 0, 1); dado(X1, X1 + .02, Z0, Z1, -1, 0); if (which) dado(X0 - .02, X0, Z0, Z1, 1, 0);
      // the backs of the walls along the street, round their windows
      const near = (p, q, y0, y1) => { const a = Math.max(X0, p), b = Math.min(X1, q); if (b > a) inside(white, a, b, y0, y1, Z1 - .012, Z1); }, by = (p, q, y0, y1) => { const a = Math.max(Z0, p), b = Math.min(Z1, q); if (b > a) inside(white, X0, X0 + .012, y0, y1, a, b); };
      near(-9, 9, H, Y); for (const [what, p, q] of FACE) near(p, q, 0, what === 'bay' ? .28 : H);
      if (!which) { by(-9, 9, H, Y); for (const [what, p, q] of FLANK) by(p, q, 0, what === 'bay' ? .28 : H); }
      for (const x of lights) for (const z of [1.6, 4.9]) { inside(C.metal, x - .17, x + .17, Y - .09, Y, z, z + 2, -.016); for (const u of [-.09, .09]) inside(0xf2fbff, x + u - .035, x + u + .035, Y - .16, Y - .09, z + .08, z + 1.92, -.01, 4.5); }   // fluorescent tubes
    });
  }

  const out = kit.finish();
  out.userData.rooms = [[-5.2, 2.6], [-.6, 2.6], [-5.2, 5.4], [-.6, 5.4], [4.3, 4.4]].map(([x, z]) => [x, 2.5 + PAVEMENT, z]);   // where the shops' light comes from, for lamplight.js
  return out;
}
