// ---------- Round corner building ----------
// A six-storey New York apartment building of gray-brown brick, whose corner is a round tower from the first floor of flats up to the cornice. Cream stone is carved over its windows, grandest on the lowest two floors,
// ledges run all round it, and it has a deep dark green cornice and a black fire escape on each street. The ground floor is painted gray, with a shop on the corner under a big ribbed black awning
// that goes round it, and more of the shop's windows under a low green one.
//
// Its front faces +z and is 14 m wide; its other finished side faces -x, for the corner, and is 16 m wide. The shop can be walked into: it's one big room, empty for now.
// The flats are solid, but both fire escapes can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

const HALF = 7, L = -HALF, FRONT = 8, BACK = -8, DEEP = -1;
const RISE = 3, FLOORS = [0, 1, 2, 3, 4].map((i) => 4.6 + i * RISE), LOW = 3.9, BAND = 5, ROOF = 20.1, TOP = 20.6, OVER = 1;
const TOWER = { in: 1.6, r: 1.9 }, CX = L + TOWER.in, CZ = FRONT - TOWER.in;   // the tower: how far in from both walls its middle is, and its radius
const COLUMNS = [-3.1, -.9, 1.3, 3.5, 5.7], SIDE = [4.1, 1.9, -.3, -2.5, -4.7, -6.9], ROUND = [-1, -45, -89].map((a) => a * Math.PI / 180);   // the windows' middles: along the front, along the side (as z), and which way the tower's face
const T = .2, HEAD = 2.95, DOOR = { x: -2.9, w: 1.3, h: 2.25 }, SHOP = { x0: L + T, x1: 4.6, back: .8, top: 3.35 };
const AWNING = { to: 1.4, side: 3.9, out: 1.05 };   // how far it goes along the front and along the side
const FACE = [['pier', -7, -6.6], ['bay', -6.6, -3.9, 2], ['pier', -3.9, -3.55], ['pier', -2.25, -1.9], ['bay', -1.9, .9, 2], ['pier', .9, 1.4], ['bay', 1.4, 4.4, 3], ['wall', 4.4, 4.95], ['wall', 6.45, 7]];   // the ground floor: [what, from, to, panes]. The flats' door is in the gap at 5.7
const FLANK = [['pier', 7.6, 8], ['bay', 4.6, 7.6, 2], ['pier', 4.1, 4.6], ['wall', .5, 4.1], ['shutter', -2.5, .5], ['wall', -5, -2.5], ['wall', -8, -6.2]];   // and along the side: the shutter is past the back wall of the shop, and there's a plain door in the gap at -5.6
const ESCAPES = [{ middle: 4.6 }, { middle: -3.6 }].map((e) => ({ ...e, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2b2442, 0x4a3f6a] }));   // on the front, and on the side

const C = {
  brick: 0xa08c7c, light: 0xb8a28c, dark: 0x7c6a66, stone: 0xe0cfa8, stoneLight: 0xf4e6c0, stoneDark: 0xa8926e, cornice: 0x3a6a5c, corniceLight: 0x54907a, corniceDark: 0x254a46,
  paint: 0xb4b2be, paintLight: 0xcccad4, paintDark: 0x8c8a9c, cloth: 0x302a44, clothLight: 0x4a4264, green: 0x5cb84c, greenLight: 0x8cd86c, greenDark: 0x3a8a3c, shop: 0x38324c, shopLight: 0x565070,
  sash: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a94a6,
};

// What can be stood on and what's in the way (see solid.js)
export const roundcornerSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(L, HALF, BACK, F, ROOF, SHOP.top); add(L, HALF, BACK, F, .035);
  wall(L, HALF, BACK, SHOP.back); wall(SHOP.x1, HALF, BACK, F); wall(L, L + T, BACK, F); wall(L, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  add(L - AWNING.out, AWNING.to, F, F + AWNING.out, 3.8, 2.72); add(L - AWNING.out, L, AWNING.side, F + AWNING.out, 3.8, 2.72); add(AWNING.to, HALF, F, F + .75, 3.35, 2.8);
  add(L - OVER, HALF, F - .5, F + OVER, TOP, TOP - 1); add(L - OVER, L + .5, BACK, F, TOP, TOP - 1); add(HALF - .3, HALF, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-.6, 2, -4.6, -2, ROOF + 2.3, ROOF); add(4, 5.4, -5.6, -4.4, ROOF + 1.6, ROOF);
  const [p, q] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPES[0]), [u, v] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(L - z1, L - z0, x0, x1, top, bottom), ESCAPES[1]), ends = { bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) };
  list.ladders = [{ x: p, z: F + q, turn: 0, ...ends }, { x: L - v, z: u, turn: -Math.PI / 2, ...ends }];
  list.home = [[SHOP.x0, SHOP.x1, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.shop, dark: C.shopLight, window: true }];
  return list;
})();

// The way round both finished sides and the tower between them, `e` out from the walls: from the far end of the front to the far end of the side
const ARC = 16, outline = (e) => { const r = TOWER.r + e, a = Math.acos((TOWER.in + e) / r); return [[HALF, FRONT + e], ...Array.from({ length: ARC + 1 }, (_, i) => { const t = a - (Math.PI / 2 + a * 2) * i / ARC; return [CX + Math.sin(t) * r, CZ + Math.cos(t) * r]; }), [L - e, BACK]]; };

export function roundcornerGeometry({ seed = 1 } = {}) {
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
  storey(C.brick, [[HALF, BACK], ...outline(0)], LOW, ROOF - .05, -.05);
  storey(C.paint, [[L, BACK], [HALF, BACK], [HALF, F], [L, F]], LOW - .06, LOW, 0);
  box(null, C.paint, L + T, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.paint, SHOP.x1 + .02, HALF, DEEP, LOW, SHOP.back - .02, F - T, 0);
  for (const [x, z] of [[L, BACK], [HALF, BACK], [HALF, F]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  for (let y = BAND + .5; y < FLOORS[2] - .2; y += .5) course(C.dark, .012, y, y + .04, 0);   // grooves round the lowest two floors
  const patch = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .9) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  FLOORS.forEach((y, i) => { if (i > 1) { for (const x of [-2, .2, 2.4]) if (rand() < .75) patch(front, x, y + .5 + rand() * 1.5); for (const z of [3, .8, -5.8]) if (rand() < .75) patch(side, z, y + .5 + rand() * 1.5); } });
  for (let i = 0; i < 15; i++) { patch(party, -6.4 + rand() * 12.8, 1 + i * 1.25); if (i % 3 === 0) patch(back, i % 2 ? 1.15 : -3.45, 1.6 + i * 1.25); }
  // the painted band at the bottom, and the ledges
  strip(C.paint, [[0, LOW], [.16, LOW], [.2, LOW + .2], [.1, LOW + .42], [.1, BAND - .1], [0, BAND - .1]], outline, -.035); course(C.paintLight, .2, BAND - .12, BAND + .04);
  for (const [i, big] of [[1, 0], [2, 1], [4, 0]]) { const y = FLOORS[i]; course(C.stone, .12, y + .02, y + .22); course(C.stoneLight, big ? .28 : .2, y + .22, y + .32, -.025); }

  // ---- windows. over: 'curve' or 'gable' (a stone frame, with that over it), 'key' (a flat piece with a keystone) ----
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
      ball(m, C.stoneLight, 0, h + .48, .29, .075, -.01); for (const d of [-1, 1]) ball(m, C.stone, d * .22, h + .43, .29, .05, -.008);
    } else if (over === 'key') {
      for (const d of [-1, 1]) slab(m, C.stone, [[d * .13, h + .07], [d * (w + .12), h + .07], [d * (w + .28), h + .36], [d * .2, h + .36]], Z, .13, .024);
      slab(m, C.stoneLight, [[-.12, h + .03], [.12, h + .03], [.2, h + .5], [-.2, h + .5]], Z, .22, .028);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const h = i === 4 ? 1.4 : 1.65, over = (k) => i > 1 ? i === 4 ? null : 'key' : (k + i) % 2 ? 'gable' : 'curve', Y = y + .62;
    COLUMNS.forEach((x, k) => windowAt(put(front, x, Y, 0), h, { over: over(k), cool: ['2,0', '2,1', '0,3', '2,2'].includes(k + ',' + i) }));
    SIDE.forEach((x, k) => windowAt(put(side, x, Y, 0), h, { over: over(k), cool: ['1,1', '0,2', '2,3', '5,0'].includes(k + ',' + i) }));
    ROUND.forEach((a, k) => windowAt(put(tower(a, -.02), 0, Y, 0), h, { over: i > 1 ? over(k) : 'curve', w: .46, round: true, cool: k === 0 && (i === 0 || i === 3) }));
    for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) windowAt(put(back, x, Y, 0), h);
  });
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) windowAt(put(back, x, 1.1, 0), 1.7);

  // ---- the cornice: a stone band, then the green part, with brackets all the way round ----
  course(C.stone, .1, TOP - 1.62, TOP - 1.42, -.025); course(C.corniceDark, .1, TOP - 1.3, TOP - .5); course(C.corniceLight, .22, TOP - 1.4, TOP - 1.26, -.025);
  strip(C.cornice, [[0, TOP - .66], [.3, TOP - .6], [.62, TOP - .48], [.78, TOP - .24], [0, TOP - .24]], outline, -.03); course(C.corniceLight, OVER, TOP - .24, TOP, -.05);
  const bracket = (m, x) => slab(across(m, x, .2), C.cornice, [[-.1, TOP - 1.24], [.2, TOP - 1.24], [.3, TOP - 1], [.72, TOP - .5], [.72, TOP - .28], [-.1, TOP - .28]], 0, .2, -.026), tooth = (m, x) => box(m, C.corniceLight, x - .07, x + .07, TOP - .94, TOP - .72, -.1, .2, .012);
  for (let i = 0; i < 12; i++) { const x = HALF - .2 - i * .98; if (x > CX + 1.15) { bracket(front, x - .1); if (x - .98 > CX + 1.15) for (const u of [.32, .5, .68]) tooth(front, x - .98 * u); } }
  for (let i = 0; i < 14; i++) { const z = BACK + .2 + i * .98; if (z < CZ - 1.15) { bracket(side, z - .1); if (z + .98 < CZ - 1.15) for (const u of [.32, .5, .68]) tooth(side, z + .98 * u); } }
  for (let i = 0; i < 6; i++) { const a = .36 - (Math.PI / 2 + .72) * i / 5; bracket(tower(a), -.1); if (i < 5) for (const u of [.33, .5, .67]) tooth(tower(a - (Math.PI / 2 + .72) / 5 * u), 0); }

  // ---- the roof: the hut over the stairs, and a chimney ----
  storey(C.roof, [[HALF, BACK + .02], ...outline(0)], ROOF - .05, ROOF);
  box(null, C.dark, HALF - .3, HALF, ROOF - .05, TOP, BACK, F, -.04); box(null, C.dark, L, HALF - .3, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.brick, -.6, 2, ROOF, ROOF + 2.15, -4.6, -2, -.055); box(null, C.corniceDark, -.75, 2.15, ROOF + 2.15, ROOF + 2.3, -4.75, -1.85, -.05);
  { const m = at(.7, ROOF, -2); box(m, C.shopLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.dark, 4, 5.4, ROOF, ROOF + 1.45, -5.6, -4.4, -.05); box(null, C.stoneDark, 3.9, 5.5, ROOF + 1.45, ROOF + 1.6, -5.7, -4.3, -.04);
  for (const x of [4.3, 4.7, 5.1]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, -5), 0xc8705c, null, -.03);

  escapeShape(kit, front, ESCAPES[0]); escapeShape(kit, side, ESCAPES[1]);

  // ---- the ground floor ----
  const H = HEAD;
  {
    box(null, C.paint, L, HALF, H, LOW, F - T, F, 0); box(null, C.paint, L, L + T, H, LOW, BACK, F - T, 0);
    const pieces = {
      pier(m, p, q) { box(m, C.shop, p, q, DEEP, H, -T, .06, .022); box(m, C.shopLight, p, q, DEEP, .36, .06, .1, .015); },
      wall(m, p, q) { box(m, C.paint, p, q, DEEP, H, -T, 0, 0); box(m, C.paintDark, p, q, DEEP, .4, 0, .06, .018); },
      bay(m, p, q, n) { box(m, C.shop, p, q, DEEP, .46, -T, .05, .02); box(m, C.shopLight, p, q, .46, .53, -T, .1, .02); box(m, C.shop, p, q, H - .09, H, -T, .05, .015); for (let i = 0; i <= n; i++) { const x = p + .035 + (q - p - .07) * i / n; box(m, C.shop, x - .035, x + .035, .5, H, -.13, .05, .012); } },
      shutter(m, p, q) { box(m, C.metalDark, p, q, DEEP, H, -T, 0, 0); for (let y = .02; y < 2.55; y += .17) box(m, C.metal, p + .08, q - .08, y, y + .135, 0, .035, .008); for (const x of [p + .05, q - .05]) box(m, C.metalDark, x - .05, x + .05, -.1, 2.6, 0, .09, .014); box(m, C.paintDark, p, q, 2.55, 2.95, 0, .26, .025); },
    };
    for (const [m, list] of [[front, FACE], [side, FLANK]]) for (const [what, ...rest] of list) pieces[what](m, ...rest);
    for (const m of [put(front, HALF - .7, 0, 0), put(side, -7.1, 0, 0)]) patch(m, 0, 1.3);
    const door = (m, w, glass, hex) => { box(m, C.paintDark, -w - .08, w + .08, DEEP, H, -T, -.06, 0); box(m, hex, -w, w, .04, 2.3, -.06, .02, .018); box(m, C.shop, -w + .13, w - .13, .2, .95, .02, .045, .012); if (glass) lit(4.5, () => box(m, C.lamp, -w + .16, w - .16, 1.12, 2.1, .02, .045, .015)); else box(m, C.shop, -w + .13, w - .13, 1.12, 2.1, .02, .045, .012); ball(m, C.yellow, w - .1, 1.04, .08, .05); box(m, C.stone, -w - .08, w + .08, 2.3, 2.42, -.06, .08, .015); if (glass) lit(4.5, () => box(m, C.lamp, -w, w, 2.42, H - .08, -.06, -.02, 0)); box(m, C.step, -w - .08, w + .08, -.4, .04, -.06, .24, .02); };
    door(put(front, 5.7, 0, 0), .67, true, C.corniceDark); door(put(side, -5.6, 0, 0), .52, false, C.shopLight); box(side, C.paint, -6.2, -5, 2.4, H, -T, 0, 0);
    // the shop's door
    const a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2; box(front, C.shop, a, b, DOOR.h, DOOR.h + .09, -T, .05, .012); lit(4.5, () => box(front, C.lamp, a, b, DOOR.h + .09, H - .06, -.12, -.06, 0)); box(front, C.step, a, b, -.4, .04, -T, .22, .02);

    // the big awning, ribbed, with a green hem, round the corner
    const { to, side: end, out } = AWNING, way = (e) => [[to, F + e], [L - e, F + e], [L - e, end]], belly = [[out, 3], [out - .05, 3.35], [out - .28, 3.66], [.4, 3.82], [0, 3.86]];
    strip(C.cloth, [[0, 2.76], [out, 2.76], ...belly], way, -.04); strip(C.green, [[out - .04, 2.72], [out + .025, 2.72], [out + .025, 2.84], [out - .04, 2.84]], way, -.014);
    const rib = [[out, 2.86], [out + .03, 2.86], ...belly.map(([e, y]) => [e + .025, y + .02]), ...belly.slice().reverse()];
    for (let x = to - .03; x > L - .01; x -= .46) slab(across(front, x - .025, .05), C.clothLight, rib, 0, .05, 0);
    for (let z = end + .03; z < F + .01; z += .46) slab(across(side, z - .025, .05), C.clothLight, rib, 0, .05, 0);
    // and the low green one
    const w = HALF - to - .06; slab(across(front, to + .06, w), C.green, [[0, 2.9], [.75, 2.9], [.75, 3.02], [0, 3.4]], 0, w, -.03); box(front, C.greenLight, to + .06, HALF, 2.82, 2.96, .73, .77, -.014);
  }

  // ---- inside: one big empty room, with a checked floor ----
  {
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const { x0: X0, x1: X1, back: Z0, top: Y } = SHOP, Z1 = F - T, white = 0xf2ecdc, low = 0x7cae84, rail = 0x3f6a5c, n = 12, k = 8, w = (X1 - X0) / n, d = (Z1 - Z0) / k;
    inside(0xd4cdbc, X0, X1, -.2, .035, Z0, F - .02); for (let i = 0; i < n; i++) for (let j = i % 2; j < k; j += 2) inside(0x9c9aa4, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * d, Z0 + (j + 1) * d);
    inside(white, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    const dado = (x0, x1, z0, z1, dx, dz) => { const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o)); e(white, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03); };
    dado(X0, X1, Z0 - .02, Z0, 0, 1); dado(X1, X1 + .02, Z0, Z1, -1, 0);
    // the backs of the walls along the street, round their windows
    const near = (p, q, y0, y1) => inside(white, Math.max(X0, p), Math.min(X1, q), y0, y1, Z1 - .012, Z1), by = (p, q, y0, y1) => inside(white, X0, X0 + .012, y0, y1, Math.max(Z0, p), Math.min(Z1, q));
    near(-9, 9, H, Y); by(-9, 9, H, Y); by(-9, 4.1, 0, H);
    for (const [list, f] of [[FACE.slice(0, 8), near], [FLANK.slice(0, 3), by]]) for (const [what, p, q] of list) f(p, q, 0, what === 'bay' ? .5 : H);
    for (const x of [-4.4, -1.1, 2.2]) for (const z of [1.5, 4.8]) { inside(C.metal, x - .17, x + .17, Y - .09, Y, z, z + 2, -.016); for (const u of [-.09, .09]) inside(0xf2fbff, x + u - .035, x + u + .035, Y - .16, Y - .09, z + .08, z + 1.92, -.01, 4.5); }   // fluorescent tubes
  }

  const out = kit.finish();
  out.userData.rooms = [[-4, 2.2], [1.6, 2.2], [-4, 5], [1.6, 5]].map(([x, z]) => [x, 2.5 + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
