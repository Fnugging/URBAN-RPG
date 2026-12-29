// ---------- The street: sidewalk and lamp ----------
import * as THREE from 'three';
import { shapes, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';

const SLATE = [0x5b7da8, 0x53749e, 0x6486b1, 0x4c6c95], JOINT = 0x2a3860, CURB = 0x7b9bc4, CURB_FACE = 0x4f6f9b;

// ---- Sidewalk ----
// A 7 m stretch of slate-blue slabs, z -3.65 (under the houses) to 3.65, where its curb drops to the road. A storm drain opens in the
// curb's upright face.
export const sidewalkSolid = [[-3.5, 3.5, -3.65, 3.65, PAVEMENT]], lampSolid = [   // the lamp's stepped base, its column, the ring half way, and the arm and bell over the street
  [-.3, .3, -.3, .3, .46], [-.19, .19, -.19, .19, 1.08], [-.1, .1, -.1, .1, 6.32], [-.2, .2, -.2, .2, 5.41, 5.15], [-.07, .07, -.06, .14, 6.6, 6.1], [-.07, .07, .14, .7, 6.8, 6.1], [-.07, .07, .7, .9, 6.6, 5.9],
  [-.22, .22, .62, 1.06, 5.76, 5.42], [-.13, .13, .71, .97, 6, 5.42],
];
export function sidewalkGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: 3.5 }), { box, at } = kit, m = at(0, 0, 0), H = PAVEMENT, BACK = -3.65, EDGE = 3.3, FACE = 3.65, COLS = 4, ROWS = 4;
  box(m, JOINT, -3.5, 3.5, -1, H - .02, BACK, EDGE, 0);
  const w = 7 / COLS, d = (EDGE - BACK) / ROWS, gap = .025;
  for (let i = 0; i < COLS; i++) for (let k = 0; k < ROWS; k++) {
    const x = -3.5 + i * w, z = BACK + k * d;
    box(m, SLATE[Math.floor(rand() * SLATE.length)], x + gap, x + w - gap, H - .1, H - rand() * .008, z + gap, z + d - gap, 0);
  }
  // the curb, in two long stones, with the drain let into one of them
  const X = 1.75, W = .62;   // the drain's middle, and half its width
  for (const [x0, x1] of [[-3.5, -gap], [0, X - W], [X + W, 3.5]]) {
    box(m, CURB_FACE, x0, x1, -1, H - .05, EDGE + gap, FACE, 0);
    box(m, CURB, x0, x1, H - .05, H + .015, EDGE + gap, FACE + .02, 0);
  }
  box(m, INK, -3.5, 3.5, -.02, .012, FACE - .1, FACE + .03, 0);   // the line where it meets the road
  const front = at(X, 0, FACE);
  box(front, INK, -W, W, -1, H - .05, -.3, -.12, 0);                                      // the dark inside
  box(front, IRON, -W, W, H - .05, H + .035, -.35 + gap, .045, .02);                      // an iron lintel over it
  box(front, IRON, -W, W, -.6, .035, -.15, .035, 0);                                      // and a sill
  for (const side of [-1, 1]) box(front, IRON, side * (W - .035) - .035, side * (W - .035) + .035, 0, H, -.12, .04, 0);
  for (let i = -2; i <= 2; i++) box(front, IRON_LIGHT, i * .19 - .022, i * .19 + .022, .03, H - .05, -.03, .015, 0);
  for (let i = -3; i <= 3; i++) box(front, IRON_LIGHT, i * .16 - .03, i * .16 + .03, H + .035, H + .05, -.26, -.04, 0);   // treads on top
  return kit.finish();
}

// ---- Sidewalk corner ----
// Where two sidewalks meet: 6 m along x and as deep as a sidewalk, with its curb along +z, round the corner and along +x.
export const cornerSolid = [[-3, 1.9, -3.65, 3.65], [1.9, 3, -3.65, 2.55], [1.9, 2.35, 2.55, 3.5], [2.35, 2.7, 2.55, 3.3], [2.7, 2.9, 2.55, 2.95]].map((b) => [...b, PAVEMENT + .022]);   // (the last three fill in the rounded corner)
export function cornerGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes(), { box } = kit, H = PAVEMENT, X = 3, Z = 3.65, W = .35, R = 1.1;
  const round = (e, r) => [[-X, -Z], [X - e, -Z], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [X - e - r + r * Math.cos(a), Z - e - r + r * Math.sin(a)]; }), [-X, Z - e]];
  kit.storey(CURB_FACE, round(0, R), -1, H - .05); kit.storey(CURB, round(-.02, R), H - .05, H + .015); kit.storey(INK, round(-.03, R), -.02, .012);
  kit.storey(JOINT, round(W, R - W), H - .05, H + .017);
  const w = (X * 2 - W) / 3, d = (Z * 2 - W) / 4, gap = .025;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
    const x = -X + i * w, z = -Z + k * d, hex = SLATE[Math.floor(rand() * SLATE.length)], y = H + .021 + rand() * .004;
    if (i < 2 || k < 3) box(null, hex, x + gap, x + w - gap, H - .05, y, z + gap, z + d - gap, 0);
    else kit.storey(hex, [[x + gap, z + gap], [x + w - gap, z + gap], ...round(W + gap, R - W).slice(2, 11), [x + gap, z + d - gap]], H - .05, y);
  }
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
