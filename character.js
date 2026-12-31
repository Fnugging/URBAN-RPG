// ---------- The character ----------
// Young adults, cartoon style, with large heads, hands and shoes, in bold flat colours: a male one in a big t-shirt and baggier pants, and a female one, slimmer, in a short
// fitted t-shirt with a star on it and bellbottom jeans. They share a skeleton, so they stand as tall and move alike. Hair, face and colours can all be swapped.
// Built from soft shapes on a skeleton of joints that pose() swings by hand-written rules. The outline is rough on purpose: uneven, and redrawn a few times a second, like inked animation.
import * as THREE from 'three';
import { INK } from './shapes.js';
import { clock } from './models.js';

// What a character looks like: one from each of the lists below, any piercings and accessories, and colours.
export const LOOK = {
  body: 'male', brows: 'natural', head: 'classic', hair: 'curls', eyes: 'easy', nose: 'round', beard: 'none', glasses: 'none', face: 'smile', piercings: [], accessories: [],
  colors: { skin: 0xc07a45, hair: 0x43265c, eyes: 0x6b3f1d, metal: 0xffd24a, earrings: 0xffd24a, frames: 0x35304a, shirt: 0xffd42e, stripe: 0xf2551d, pants: 0x3d5cc9, shoes: 0xf23a3a, extra: 0x3fd65a },   // extra: the accessories
};
export const HER_LOOK = {
  body: 'female', brows: 'natural', head: 'oval', hair: 'pigtails', eyes: 'round', nose: 'button', beard: 'none', glasses: 'none', face: 'smile', piercings: ['hoops'], accessories: [],
  colors: { ...LOOK.colors, skin: 0x9c5c36, hair: 0x2a1a1f, shirt: 0x2fa8a0, stripe: 0xffd42e, shoes: 0xfff3dc },   // stripe: the star, and her hair ties
};
// In the lists below, `only` marks what's for one of the two: 'male' or 'female'.
const WHITE = 0xfffaf0, SOLE = 0xfff3dc;
const THIGH = .36, SHIN = .36, ANKLE = .085;   // the leg's lengths, in metres

// flat light in three steps, as if painted in
const steps = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
const paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, shadowSide: THREE.FrontSide });
// `tuck` is how far in front of its true place a thing is drawn, in metres: all but the legs, so that a raised knee never comes through the shirt.
// `gone` is how far he's faded out, from 0 to 1, for when the camera goes right through him: all but what has `stays` set, the hand with the phone.
const gone = { value: 0 };
const tuck = (s) => { s.uniforms.gone = gone; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tuck, stays; varying float vStays;').replace('#include <project_vertex>', '#include <project_vertex>\nvStays = stays; gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - tuck / length(mvPosition.xyz)), 1.);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gone; varying float vStays;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if (gone > .01 && vStays < .5) { vec2 q = mod(floor(gl_FragCoord.xy), 4.), h = floor(q / 2.), l = mod(q, 2.); if (gone > (4. * mod(2. * l.x + 3. * l.y, 4.) + mod(2. * h.x + 3. * h.y, 4.) + .5) / 16.) discard; }`); };
paint.onBeforeCompile = tuck;
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
ink.onBeforeCompile = (s) => {
  tuck(s);
  s.uniforms.clock = clock;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock; attribute float line;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    float draw = floor(clock * 6.) * 2.4;   // each drawing is held for a sixth of a second
    float rough = sin(dot(position, vec3(37., 23., 31.)) + draw) + sin(dot(position, vec3(-29., 47., 19.)) + draw * 1.7);
    float fine = sin(dot(position, vec3(131., 97., 61.)) + draw) + sin(dot(position, vec3(-89., 149., 53.)) + draw * 1.7);
    transformed += normal * (line < 0. ? (.017 + .008 * fine) * -line : (.017 + .0055 * rough * line * (1. - stays)) * line);   // (below 0: for something tiny, a thin line that squiggles more)`);
};

// ---- soft shapes ----
// A tube through rings [height, half width, half depth, forward], lowest first, closed at both ends.
function loft(rings, sides = 14) {
  const p = [], at = [];
  for (const [y, rx, rz = rx, cz = 0] of rings) for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; p.push(rx * Math.cos(a), y, cz + rz * Math.sin(a)); }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; at.push(a, a + sides, b, b, a + sides, b + sides); }
  const last = (rings.length - 1) * sides, n = rings.length * sides;
  for (const r of [rings[0], rings.at(-1)]) p.push(0, r[0], r[3] || 0);
  for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; at.push(n, j, k, n + 1, last + k, last + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals();
  return g;
}
// The bottom of a pant leg, shaped round the shoe: it arches up over the top of the foot in front, and hangs down to the heel behind.
function cuff(g) {
  const p = g.attributes.position, S = THREE.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = 1 - S(y, -.37, -.17);
    p.setY(i, y + low * (.085 * S(z, .02, .2) * (1 - S(Math.abs(x), .05, .19)) - .04 * S(-z, 0, .17)));
  }
  g.computeVertexNormals(); return g;
}
// A lock of hair along a curve through `points`, as thick as `radii` says along the way.
function strand(points, radii) {   // ending in a radius of 0 closes it to a sharp point
  const sharp = !radii[radii.length - 1], curve = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), N = 16, sides = 12, { normals, binormals } = curve.computeFrenetFrames(N), p = [], at = [], c = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(u)), tip = sharp && k === radii.length - 2, r = THREE.MathUtils.lerp(radii[k], radii[k + 1], tip ? (u - k) ** 1.05 : THREE.MathUtils.smoothstep(u - k, 0, 1)); curve.getPointAt(i / N, c);
    if (sharp && i === N) { p.push(c.x, c.y, c.z); break; }
    for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, n = normals[i], b = binormals[i]; p.push(c.x + n.x * x + b.x * y, c.y + n.y * x + b.y * y, c.z + n.z * x + b.z * y); }
    if (i < N) for (let j = 0; j < sides; j++) { const q = i * sides + j, w = i * sides + (j + 1) % sides; if (sharp && i === N - 1) at.push(q, w, N * sides); else at.push(q, w, q + sides, w, w + sides, q + sides); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// Outlines of flat things, as [x, y] points anticlockwise round the middle; and one cut out of a sheet `deep` thick.
const star = (r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .5 : r; return [k * Math.cos(a), k * Math.sin(a)]; });
const heart = (r) => Array.from({ length: 20 }, (_, i) => { const a = -i / 20 * Math.PI * 2; return [r * Math.sin(a) ** 3, r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; });
function cutout(points, deep) {
  const n = points.length, p = [], at = [];
  for (const z of [deep / 2, -deep / 2]) { for (const [x, y] of points) p.push(x, y, z); p.push(0, 0, z); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, b = n + 1; at.push(n, i, j, b + n, b + j, b + i, i, b + i, j, j, b + i, b + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// A print on the front of a loft: an outline laid on its surface at height `high`, standing `off` it.
function print(corners, rings, high, off, bulge = () => 0) {   // bulge: how much further out it is at x and y
  const points = corners.flatMap(([x, y], i) => { const [X, Y] = corners[(i + 1) % corners.length]; return [0, .25, .5, .75].map((k) => [x + (X - x) * k, y + (Y - y) * k]); });   // (closely spaced, or the cloth comes through between them)
  const n = points.length, p = [], nor = [], at = [];
  const lay = (x, y) => {
    let k = 0; while (k < rings.length - 2 && rings[k + 1][0] < y) k++;
    const f = (y - rings[k][0]) / (rings[k + 1][0] - rings[k][0]), rx = rings[k][1] * (1 - f) + rings[k + 1][1] * f, rz = rings[k][2] * (1 - f) + rings[k + 1][2] * f, c = Math.sqrt(1 - (x / rx) ** 2);
    p.push(x, y, rz * c + off + bulge(x, y)); const v = new THREE.Vector3(x / rx / rx, 0, c / rz).normalize(); nor.push(v.x, v.y, v.z);
  };
  const M = 10; lay(0, high); for (let k = 1; k <= M; k++) for (const [x, y] of points) lay(x * k / M, high + y * k / M);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; at.push(0, 1 + i, 1 + j); for (let q = 1; q < M * n - n + 1; q += n) at.push(q + i, q + n + i, q + j, q + j, q + n + i, q + n + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(at); return g;
}
const blob = (x, y, z, rx, ry = rx, rz = rx, tilt = 0) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z);
// shapes with their colours, as one mesh; with its outline, unless it's a mark drawn on something else
function part(list, outlined = true, tuck = .19, line = () => 1) {   // line: how thick the outline is at each height, from 0 to 1 (or below 0: see `fine`)
  const pos = [], nor = [], col = [], back = [], lines = [], c = new THREE.Color();
  for (const [geo, hex] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo; c.setHex(hex);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) { col.push(c.r, c.g, c.b); back.push(tuck); lines.push(line(g.attributes.position.getY(i))); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  g.setAttribute('tuck', new THREE.Float32BufferAttribute(back, 1)); g.setAttribute('stays', new THREE.Float32BufferAttribute(new Float32Array(back.length), 1)); g.setAttribute('line', new THREE.Float32BufferAttribute(lines, 1));
  const mesh = new THREE.Mesh(g, paint); mesh.castShadow = outlined; mesh.receiveShadow = true;
  if (outlined) mesh.add(new THREE.Mesh(g, ink));
  return mesh;
}
// The hem of the shirt is loose cloth: drape() lifts it over whichever thigh is raised, front or back, so that a leg never comes through it.
function cloth(geo, hex, stripe, low, high) {   // with a stripe round it, from low to high
  const mesh = part([[geo, hex]]), P = geo.attributes.position, N = geo.attributes.normal, at = geo.index.array, rest = P.array.slice(), v = new THREE.Vector3();
  const there = new THREE.Matrix4(), back = new THREE.Matrix4(), S = THREE.MathUtils.smoothstep;
  const col = mesh.geometry.attributes.color, dye = new THREE.Color(stripe);
  for (let i = 0; i < at.length; i += 3) { const y = (rest[at[i] * 3 + 1] + rest[at[i + 1] * 3 + 1] + rest[at[i + 2] * 3 + 1]) / 3; if (y > low && y < high) for (let j = 0; j < 3; j++) col.setXYZ(i + j, dye.r, dye.g, dye.b); }
  function drape(chest, thighs) {
    P.array.set(rest);
    for (const thigh of thighs) {
      there.copy(thigh.matrix).invert().multiply(chest.matrix); back.copy(there).invert();
      for (let i = 0; i < P.count; i++) {
        const y = rest[i * 3 + 1], front = rest[i * 3 + 2], side = S(Math.abs(front), .015, .15); if (y > .16 || !side) continue;   // the sides hang as they are
        v.fromBufferAttribute(P, i).applyMatrix4(there);
        const reach = .075 + .08 * S(-v.y, -.02, .2);   // the thigh's thickness there, and a little air
        const skin = Math.sqrt(Math.max(0, reach * reach - v.x * v.x)) * S(-v.y, -.08, .03), short = front > 0 ? skin - v.z : -skin - v.z;
        if (short * front <= 0) continue;
        v.z += short * side * (1 - S(y, .02, .16)); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal;
    at.forEach((from, i) => { p.setXYZ(i, P.getX(from), P.getY(from), P.getZ(from)); n.setXYZ(i, N.getX(from), N.getY(from), N.getZ(from)); });
    p.needsUpdate = n.needsUpdate = true;
  }
  return { mesh, drape };
}
const joint = (parent, x, y, z, ...parts) => { const j = new THREE.Group(); j.position.set(x, y, z); if (parts.length) j.add(...parts); parent.add(j); return j; };

// ---- head shapes ----
// Everything on the head is made to fit the classic one, then bent to the shape chosen, so hair, hats and beards always fit.
// tall: how much taller. wide: how much wider at the chin, the cheeks, the eyes and the crown
export const HEADS = {
  classic: { name: 'Classic', only: 'male', tall: 1, wide: [1, 1, 1, 1] },
  oval: { name: 'Oval', only: 'female', tall: 1.06, wide: [.94, .99, 1, .98] },
  round: { name: 'Round', tall: .95, wide: [1.38, 1.16, 1.08, 1.04] },
  long: { name: 'Long', tall: 1.24, wide: [1.02, .93, .9, .92] },
  wide: { name: 'Wide', only: 'male', tall: .9, wide: [1.18, 1.3, 1.32, 1.18] },
  square: { name: 'Square', only: 'male', tall: 1.02, wide: [1.62, 1.2, 1.03, 1.08] },
  pear: { name: 'Pear', only: 'male', tall: 1.05, wide: [1.5, 1.27, 1, .86] },
  pointed: { name: 'Pointed Chin', only: 'male', tall: 1.1, wide: [.62, .86, 1.04, 1.1] },
  heart: { name: 'Heart', only: 'female', tall: 1.02, wide: [.7, 1.02, 1.12, 1.12] },
  diamond: { name: 'Diamond', only: 'female', tall: 1.1, wide: [.7, 1.1, 1.04, .86] },
  soft: { name: 'Soft Square', only: 'female', tall: 1, wide: [1.34, 1.12, 1.02, 1.03] },
};
const LEVELS = [0, .1, .24, .42];
function bend({ tall, wide }, p) {   // moves p = { x, y, z } from the classic head to this one
  let i = 0; while (i < 2 && p.y > LEVELS[i + 1]) i++;
  const k = wide[i] + (wide[i + 1] - wide[i]) * THREE.MathUtils.smoothstep(p.y, LEVELS[i], LEVELS[i + 1]);
  p.x *= k; p.z *= 1 + (k - 1) * .4; if (p.y > 0) p.y *= tall;
  return p;
}

// ---- hairstyles ----
// Each gives its shapes, on the head's own frame (chin at 0, crown at .45, face to +z). under: there's a hat on, so only what shows below it.
// A shape in a pair with a number, 0 to 1, is hair cut that close: the lower, the more of the scalp shows through; with 'flat' after it, it's stubble lying on the skin, with no outline. One in a pair with 'tie' is a hair tie, with 'line' an inked line, and with 'strand' a lock picked out in a shade of the hair's own colour.
const puffs = (rows) => rows.flatMap(([y, r, n, from, to, size]) => Array.from({ length: n }, (_, i) => {
  const a = -(from + (to - from) * (n > 1 ? i / (n - 1) : 0));
  return blob(r * Math.cos(a) * 1.05, y + .012 * Math.sin(i * 5), r * Math.sin(a) - .015, size * (1 + .1 * Math.sin(i * 3.7)));
}));
const scalp = () => blob(0, .29, -.035, .226, .19, .205);
const parting = () => [blob(-.088, .378, .112, .12, .058, .075, .42), blob(.088, .378, .112, .12, .058, .075, -.42)];   // bangs
// A bowl of hair, cut level round the back and sides. In front it's parted in the middle and falls to either side like curtains.
// Or cut otherwise: edge gives how low it hangs at each angle from the front, 0 to pi (then again with its side: below 0 is her left), and flare how much wider it gets on the way down.
// curl: how far the ends turn in under, 0 to 1. kick: how far they flick out instead, in locks. roll: how big a round the bottom edge is rolled under in.
const LOCKS = (a) => .036 * (1 - Math.abs(Math.sin(6.5 * a + .5 * Math.sin(3 * a)))) ** 1.7 + .01 * Math.sin(5 * a + 1), KICK = (y) => THREE.MathUtils.clamp((.31 - y) / .14, 0, 1) ** 2;   // how far up the gaps between the locks go; how much of the flick there is at each height
function bowl(under, edge, flare = 0, parted = !edge, curl = 0, kick = 0, roll = 0) {
  const S = THREE.MathUtils.smoothstep, sides = kick ? 150 : edge ? 80 : 44, rows = curl || kick ? 28 : edge ? 14 : 9, part = parted ? 1 : 0, top = under ? .37 : .52, p = [], at = [];
  const round = (y) => under && y > .3 ? .208 : .262 * Math.sqrt(Math.max(.02, 1 - Math.max(0, (y - .27) / .25) ** 2.4)) + flare * Math.max(0, .27 - y) - .262 * curl * THREE.MathUtils.clamp((.12 - y) / .22, 0, 1) ** 2 + kick * KICK(y) - (roll && roll * (1 - Math.sqrt(1 - THREE.MathUtils.clamp(1 - y / roll, 0, 1) ** 2)));   // how far out it goes at each height
  for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
    const a = j / sides * Math.PI * 2, off = Math.min(a, Math.PI * 2 - a), low = Math.min(top - .02, edge ? edge(off, a > Math.PI ? off : -off) : .43 - .09 * S(off, 0, .4) - .17 * S(off, .35, 1.15) + (kick && LOCKS(a) * S(off, .55, 1))), k = (Math.max(0, i - 1) / (rows - 1)) ** (roll ? 1.7 : 1);
    const y = low + (top - low) * Math.sin(k * Math.PI / 2), r = round(y) * (i ? 1 : .84) - (j ? 0 : .035 * part);   // the first row turns in, for thickness
    p.push(r * Math.sin(a), y - (j ? 0 : .012 * part), -.018 + r * .97 * Math.cos(a));
    if (i < rows) { const q = i * sides + j, n = i * sides + (j + 1) % sides; at.push(q, n, q + sides, n, n + sides, q + sides); }
  }
  p.push(0, top + .002, -.018); for (let j = 0; j < sides; j++) at.push(rows * sides + j, rows * sides + (j + 1) % sides, (rows + 1) * sides);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// An inked line on a bowl of hair, through [angle from the front, height] points, thinning out at the end.
const crease = (points, radii = [.006, .006, .001]) => [strand(points.map(([a, y]) => { const r = .003 + .262 * Math.sqrt(1 - Math.max(0, (y - .27) / .25) ** 2.4); return [r * Math.sin(a), y, -.018 + r * .97 * Math.cos(a)]; }), radii), 'line'];
// How high a hairline is at angle u, from its [angle, height] points in order.
function along(line, u) { let i = 0; while (i < line.length - 2 && line[i + 1][0] < u) i++; return THREE.MathUtils.mapLinear(u, line[i][0], line[i + 1][0], line[i][1], line[i + 1][1]); }
// Hair lying close on the head: a point `off` the skin at angle a from the front and height y, and a whole cap of it down to a hairline, `thick` all over.
function onHead(a, y, off) {
  let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < y) i++;
  const [A, B] = [HEAD[i], HEAD[i + 1]], k = (y - A[0]) / (B[0] - A[0]), mix = (n) => (A[n] || 0) * (1 - k) + (B[n] || 0) * k, v = new THREE.Vector3(mix(1) * Math.sin(a), y - .25, mix(3) + mix(2) * Math.cos(a));
  v.setLength(v.length() + off); return [v.x, v.y + .25, v.z];
}
// soft: at the back, how far up from the nape it takes to round out to that, instead of ending in a hard edge. brow: the same, over the forehead.
function sleek(hairline, thick, sides = 80, soft = 0, brow = 0) {
  const rows = soft ? 20 : 16, p = [], at = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
    const a = j / sides * Math.PI * 2, low = along(hairline, Math.min(a, Math.PI * 2 - a)), k = (Math.max(0, i - 1) / (rows - 1)) ** (soft ? 1.5 : 1), up = (.449 - low) * Math.sin(k * Math.PI / 2);
    const round = Math.min(a, Math.PI * 2 - a), ease = (far) => 1 - Math.sqrt(1 - Math.max(0, 1 - up / far) ** 2);
    const thin = (soft && THREE.MathUtils.smoothstep(round, 1.75, 2.3) * ease(soft)) + (brow && 1.3 * (1 - THREE.MathUtils.smoothstep(round, .85, 1.25)) * ease(brow));
    p.push(...onHead(a, low + up, i ? thick * (1 - .45 * thin) : -.01));
    if (i < rows) { const q = i * sides + j, n = i * sides + (j + 1) % sides; at.push(q, n, q + sides, n, n + sides, q + sides); }
  }
  p.push(0, .452 + thick, 0); for (let j = 0; j < sides; j++) at.push(rows * sides + j, rows * sides + (j + 1) % sides, (rows + 1) * sides);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// Hair that's tied back: its hairline is high on the forehead, goes over the ears, close behind them and down to the nape; and the lines where it's combed, on both sides.
const PULLED = [[0, .388], [.5, .383], [.8, .352], [1.1, .292], [1.35, .25], [1.6, .232], [1.78, .208], [1.92, .155], [2.1, .115], [2.5, .085], [Math.PI, .072]];
// The same, but coming down at the temple to a soft corner in front of the ear, then up over the top of it. And in a round arch over the forehead.
const TEMPLE = [[0, .4], [.12, .399], [.25, .395], [.38, .388], [.5, .379], [.62, .368], [.74, .354], [.86, .336], [.98, .309], [1.09, .273], [1.17, .245], [1.26, .227], [1.36, .22], [1.46, .223], [1.56, .23], [1.66, .226], ...PULLED.slice(6)];
const combed = (...at) => [-1, 1].map((s) => [strand(at.map(([a, y]) => onHead(s * a, y, .029)), [.0005, .005, .0005]), 'strand']);
// A bunch on side s: the hair draws together off the head, through a round tie, and out into the tail.
function pigtail(s) {
  const at = (off) => new THREE.Vector3(...onHead(s * 1.95, .355, off)), root = at(-.01), tie = at(.062), way = tie.clone().sub(root).normalize(), out = (d) => tie.clone().addScaledVector(way, d).toArray();
  return [strand([root.toArray(), at(.03).toArray(), out(.01)], [.088, .06, .036]),
    [new THREE.TorusGeometry(.036, .025, 8, 18).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way)).translate(...tie.toArray()), 'tie'],
    strand([out(-.005), out(.075), [s * .385, .3, -.15], [s * .385, .13, -.145], [s * .325, -.075, -.115]], [.034, .084, .1, .074, 0])];
}
export const HAIR = {
  curls: { name: 'Curls', only: 'male', build: (under) => puffs([[.2, .185, 5, .62, 2.52, .085], ...(under ? [[.27, .205, 9, -.12, 3.26, .075]] : [[.32, .185, 9, -.35, 3.49, .09], [.42, .13, 8, 0, 5.5, .095], [.48, .02, 1, 0, 0, .11]])]) },
  flat: { name: 'Flat Top', only: 'male', build: (under) => under ? [] : [loft([[.31, .2, .19, -.012], [.36, .218, .208, -.012], [.56, .232, .218, -.012], [.585, .21, .198, -.012]], 18)] },
  spikes: { name: 'Spikes', only: 'male', build: (under) => [scalp(), ...(under ? [] : [[0, .47, .0, .1, 0], [-.11, .43, .05, .25, .5], [.11, .43, .05, .25, -.5], [-.17, .35, -.04, -.1, .95], [.17, .35, -.04, -.1, -.95], [0, .42, .11, .75, .1], [-.09, .42, -.1, -.6, .45], [.09, .42, -.1, -.6, -.45], [0, .32, -.18, -1.15, 0], [-.13, .3, -.125, -.95, 1.02], [.13, .3, -.125, -.95, -1.02]]
    .map(([x, y, z, rx, rz]) => new THREE.ConeGeometry(.085, .24, 9).translate(0, .07, 0).rotateX(rx).rotateZ(rz).translate(x, y, z)))] },
  mohawk: { name: 'Mohawk', only: 'male', build: (under) => [[scalp(), .3], ...(under ? [] : [new THREE.TorusGeometry(.19, .055, 8, 20, 2.9).rotateY(-Math.PI / 2).rotateX(-.55).scale(.8, 1, 1).translate(0, .26, -.02),
    ...[[.8, .19], [.42, .23], [.04, .25], [-.34, .25], [-.72, .24], [-1.1, .22], [-1.48, .19]].map(([a, tall]) => new THREE.ConeGeometry(.09, tall, 10).scale(.55, 1, 1).translate(0, .18 + tall / 2, 0).rotateX(a - .08).translate(0, .26, -.02))])] },
  buzz: { name: 'Buzzcut', build: () => [[scalp(), .72]] },
  gelled: { name: 'Gelled', only: 'male', build: (under) => [scalp(), ...(under ? [] : [blob(0, .4, .085, .165, .06, .075), ...[[-.145, .15, .5], [-.075, .19, .24], [0, .205, 0], [.075, .19, -.24], [.145, .15, -.5]]
    .map(([x, tall, lean]) => new THREE.ConeGeometry(.062, tall, 10).scale(1, 1, .7).translate(0, tall / 2, 0).rotateX(.12).rotateZ(lean).translate(x, .4 - 1.6 * x * x, .12 - 2.6 * x * x))])] },
  bowl: { name: 'Bowl Cut', only: 'male', build: (under) => [bowl(under, null, 0, true, 0, .034), ...(under ? [] : [[-2.75, .4], [-2.2, .34], [-1.6, .41], [-1.12, .35], [1.12, .35], [1.6, .41], [2.15, .35], [2.7, .4], [3.18, .34]].map(([a, high]) => [strand([0, .35, .7, 1].map((k) => {   // a few soft strands down to the gaps
    const y = high + (.225 - high) * k, r = .0015 + .262 * Math.sqrt(1 - Math.max(0, (y - .27) / .25) ** 2.4) + .034 * KICK(y), q = a + .05 * Math.sign(a) * k; return [r * Math.sin(q), y, -.018 + r * .97 * Math.cos(q)]; }), [.0005, .005, .0005]), 'strand']))] },
  shaved: { name: 'Shaved', only: 'male', build: () => [] },
  pigtails: { name: 'Pigtails', only: 'female', straight: true, build: () => [sleek(PULLED, .027), ...parting(), ...pigtail(-1), ...pigtail(1), [strand([.425, .4, .36, .32, .26, .2, .14, .09].map((y) => onHead(Math.PI, y, .03)), [.0005, .0055, .0005]), 'strand'],   // parted down the back
    ...combed([2.85, .2], [2.6, .29], [2.35, .335]), ...combed([2.4, .13], [2.25, .21], [2.1, .28])] },
  ponytail: { name: 'Ponytail', only: 'female', straight: true, build: () => {   // pulled back tight, with lines where it's combed, into a high tail
    return [sleek(TEMPLE, .027, 140, .11, .045), ...combed([.95, .36], [1.7, .35], [2.6, .385]), ...combed([.6, .41], [1.5, .415], [2.5, .412]), ...combed([2.1, .16], [2.35, .26], [2.8, .355]), ...combed([2.75, .12], [2.85, .22], [2.98, .33]),
      [blob(0, .412, -.178, .054, .054, .034), 'tie'],
      // full in the middle, then both edges sweep in to meet at one clean point
      strand([[0, .412, -.175], [0, .475, -.275], [0, .41, -.385], [0, .24, -.418], [0, .09, -.402], [0, -.005, -.35]], [.036, .046, .062, .079, .092, .101, .107, .11, .11, .107, .101, .092, .08, .065, .046, .024, 0])];
  } },
  // parted to one side, tied at the nape, the tail fanning out to a wide, rounded end
  lowtail: { name: 'Low Ponytail', only: 'female', straight: true, build: () => {
    // one smooth shape. The hairline, as [angle from the front, height]: from the part it sweeps down to the top of each ear, then hooks close behind it to the tie
    const part = -.38, fits = (g) => g.scale(.89, .97, .89), behind = [[1.49, .233], [1.7, .226], [1.855, .208], [1.98, .165], [2.1, .122], [2.4, .092], [Math.PI, .075]];
    const LEFT = [[.38, .455], [.55, .405], [.75, .352], [.95, .303], [1.15, .265], [1.32, .244], ...behind], RIGHT = [[-.38, .455], [0, .425], [.45, .372], [.8, .317], [1.1, .27], [1.3, .245], ...behind];
    const edge = (a, side) => { const [line, u] = side < part ? [LEFT, -side] : [RIGHT, side]; return along(line, u); };
    const [line] = crease([[-part, .452], [-part * 1.05, .475], [-part * 1.4, .497], [-part * 2.6, .514]]);
    return [fits(bowl(false, edge, -.25)), [fits(line), 'line'], [blob(0, .098, -.205, .05, .048, .034), 'tie'],
      loft([[-.32, .074, .016, -.27], [-.314, .109, .032, -.27], [-.299, .138, .046, -.271], [-.274, .154, .055, -.272], [-.235, .157, .062, -.274], [-.195, .15, .064, -.275], [-.13, .118, .063, -.277], [-.06, .084, .058, -.275], [.005, .058, .052, -.263], [.06, .046, .046, -.238], [.1, .03, .03, -.2]], 24),
      ...[-1, 0, 1].map((k) => [strand([[k * .024, -.03, -.329], [k * .05, -.12, -.336], [k * .084, -.225, -.327]].map(([x, y, z]) => [x, y - (k ? 0 : .025), z - (k ? 0 : .008)]), [.0005, .005, .0005]), 'strand'])];
  } },
  // one big ball, set back so the face and ears stay clear, with small puffs all over it
  afro: { name: 'Afro', build: (under) => under ? [scalp()] : [scalp(), blob(0, .45, -.1, .355, .3, .3), blob(0, .27, -.13, .25, .2, .18), ...Array.from({ length: 70 }, (_, i) => {
    const y = 1 - (i + .5) / 35, a = i * 2.39996, k = Math.sqrt(1 - y * y); return [.315 * k * Math.cos(a), .44 + .265 * y, -.1 + .26 * k * Math.sin(a), .072 + .008 * Math.sin(i * 4.1)];
  }).filter(([x, y, z]) => z < .02 || y > .47 || Math.abs(x) > .2 && y > .33).map((q) => blob(...q))] },
  // long: over the ears, so earrings are tucked in under it. This one's all one length, the ends curling in under, with straight bangs
  bob: { name: 'Bob', only: 'female', long: true, build: () => {
    const S = THREE.MathUtils.smoothstep, sides = [-1, 1].map((s) => crease([[s * .83, .312], [s * .81, .37], [s * .74, .425], [s * .58, .472]]));   // a line up each side of the bangs
    return [bowl(false, (a) => .316 - .314 * S(a, .8, 1), .42, false, .45, 0, .11), ...sides, blob(0, .13, -.1, .2, .15, .13)];
  } },
  // long, to the shoulders, falling to either side of the face
  middle: { name: 'Middle Part', only: 'female', long: true, straight: true, build: () => {
    const S = THREE.MathUtils.smoothstep, g = bowl(false, (a) => .455 - .13 * S(a, 0, .55) - .43 * S(a, .5, 1.05), .06, true, .3), p = g.attributes.position;
    // from the side, the front edge scoops back beside the cheek, then flicks forward to a point; the back corner is rounded: [height, how far forward]
    const FRONT = [[-.12, .135], [-.09, .112], [-.06, .062], [-.03, .02], [0, -.008], [.04, -.025], [.1, -.034], [.17, -.029], [.25, -.014], [.34, 0], [.6, 0]];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), a = Math.abs(Math.atan2(p.getX(i), p.getZ(i))), front = 1 - S(a, 1.1, 2.1);
      p.setZ(i, p.getZ(i) + front * along(FRONT, y) + S(a, 1.9, 2.9) * .055 * THREE.MathUtils.clamp((.06 - y) / .15, 0, 1) ** 2);
    }
    g.computeVertexNormals(); return [g, blob(0, .1, -.1, .21, .18, .13)];
  } },
  // parted in the middle, tucked behind the ears, and down the back past the shoulders. straight: hangs as wide as the cheeks, whatever the chin (as pigtails do)
  long: { name: 'Long', only: 'female', straight: true, build: () => {
    const edge = [[0, .455], [.3, .425], [.6, .366], [.9, .303], [1.15, .264], [1.4, .24], [1.6, .23], [1.72, .205], [1.82, .1], [1.92, -.27], [2.3, -.315], [Math.PI, -.34]], fits = (g) => g.scale(.89, .97, .89);
    return [fits(bowl(false, (a) => along(edge, a), 0, true)),   // and a few soft strands sweeping down and out from the crown, like the combed lines of tied hair: [angle, height] points
      ...[[[2.98, .33], [2.9, .16], [2.78, -.06]], [[2.66, .24], [2.52, .06], [2.4, -.15]], [[3.28, .2], [3.36, .02], [3.44, -.2]], [[3.62, .32], [3.76, .13], [3.88, -.08]]].map((at) => [fits(crease(at, [.0005, .005, .0005])[0]), 'strand'])];
  } },
  // cropped sides, and the middle swept up into a ridge of locks that lean back, highest in front
  faux: { name: 'Mohawk', only: 'female', build: (under) => [
    // the sides are stubble. Their hairline: back at the temple, down to a short sideburn, up round the ear, then down behind it to the nape
    [sleek([[0, .425], [.45, .4], [.68, .352], [.84, .322], [.98, .3], [1.06, .262], [1.12, .185], [1.18, .158], [1.27, .156], [1.33, .19], [1.4, .226], [1.5, .243], [1.62, .246], [1.74, .236], [1.84, .206], [1.91, .155], [2, .112], [2.2, .088], [2.6, .076], [Math.PI, .07]], .0065, 200), .5, 'flat'], ...(under ? [] : [blob(0, .385, .015, .118, .09, .165),
    strand([[0, .4, .02], [0, .41, -.07], onHead(Math.PI, .37, .008), onHead(Math.PI, .29, .008), onHead(Math.PI, .2, .01), onHead(Math.PI, .12, .01)], [.085, .085, .07, .05, .032, 0]),   // short down the back, to a point
    // sharp locks falling forward over the forehead, as [root x, tip x, y, z]
    ...[[-.1, -.155, .325, .185], [-.055, -.09, .29, .232], [0, -.028, .325, .255], [.05, .035, .288, .25], [.1, .125, .318, .205]].map(([x, X, y, z]) => strand([[x * .8, .4, .06], [x, .425, .14], [(x + X) / 2, .39, z - .02], [X, y, z]], [.05, .05, .036, 0])),
    // and rows of spikes from there to the back: [angle from the top, how far they stand up, how far they sweep forward, how many across, how far apart]
    ...[[.58, .19, .115, 4, .062], [.28, .2, .1, 3, .07], [-.02, .205, .08, 4, .05], [-.36, .19, .03, 3, .058], [-.72, .165, -.01, 2, .062], [-1.06, .14, -.03, 3, .036], [-1.4, .11, -.03, 1, 0]].flatMap(([a, up, on, many, gap], row) => Array.from({ length: many }, (_, i) => {
      const x = (i - (many - 1) / 2) * gap, k = 1 + .2 * Math.sin(row * 2.3 + i * 4.1), root = [x, .265 + .15 * Math.cos(a), -.015 + .16 * Math.sin(a)];
      const at = (u, f) => [x * (1 + .55 * u) + .012 * u * Math.sin(row + i * 2.6), root[1] + up * k * u * Math.cos(a * .55) - .22 * Math.max(0, on) * f, root[2] + up * k * u * Math.sin(a * .55) + on * k * f];
      return strand([root, at(.62, .3), at(1, 1)], [.046, .038, 0]);
    }))])] },
  pixie: { name: 'Pixie', only: 'female', build: () => [scalp(), blob(0, .37, -.03, .218, .13, .2),
    // pointed bangs, swept across from one side
    ...[[[-.01, .445, .11], [-.11, .405, .135], [-.198, .268, .112]], [[.025, .43, .14], [-.045, .4, .175], [-.128, .292, .188]], [[.06, .42, .15], [.025, .392, .186], [-.03, .3, .218]], [[.1, .415, .135], [.105, .385, .165], [.082, .312, .205]], [[.12, .41, .105], [.152, .37, .125], [.178, .255, .13]]]
      .map((at) => strand([[.085, .435, .05], ...at], [.05, .05, .046, .034, .018, .001])),
    ...[-1, 1].map((s) => strand([[s * .145, .37, .02], [s * .162, .28, .045], [s * .186, .19, .07], [s * .186, .095, .1]], [.065, .056, .034, 0])),   // a wisp in front of each ear
    // the back hugs the head, narrowing toward the middle of the nape
    bowl(false, (a) => a < 1.8 ? .4 - .13 * THREE.MathUtils.smoothstep(a, 1, 1.8) : .27 - .13 * THREE.MathUtils.smoothstep(a, 1.7, 2.95), -.38).scale(.9, .97, .9),
    // and is layered, everything sweeping down and forward to a flicked tip: [angle from the middle of the back, height] of the root and the tip, how far the tip stands off the head, how thick, and how much of that is left two thirds of the way down. The outermost sweep back and lie close, in fine points
    ...[[0, .2, .1, .0, .05, .046], [-.36, .2, -.44, .012, .045, .044], [.4, .2, .52, .015, .045, .044], [-.78, .22, -.8, .045, .03, .045, .62], [.8, .22, .82, .045, .03, .045, .62],   // long at the nape, close to the neck
      [-1.12, .33, -1.17, .1, .026, .062, .62], [1.12, .33, 1.17, .1, .026, .062, .62],                                                                                                   // round behind each ear
      [-.42, .38, -.8, .135, .036, .07], [.12, .39, -.12, .12, .036, .07], [.55, .38, .86, .14, .036, .068]]                                                                      // and full over the crown
      .map(([a, y, b, low, off, r, slim = .72]) => strand([0, .35, .7, 1].map((k) => onHead(Math.PI + a + (b - a) * k * k, y + (low - y) * k, -.02 + (off + .02) * k * k)), [r * .8, r, r * slim, 0])),
  ] },
};

// ---- faces ----
const smile = (r, wide, x, y, tilt = 0) => new THREE.TorusGeometry(r, .0115, 6, 14, wide).rotateZ(-(Math.PI + wide) / 2 + tilt).translate(x, y + r, .188);
// brow: how the eyebrows slope. mouth: its shapes, with their colours
export const FACES = {
  smile: { name: 'Smile', brow: .04, mouth: () => [[smile(.075, 1.5, .012, .062, .16), INK]] },
  calm: { name: 'Calm', brow: -.1, mouth: () => [[blob(0, .066, .188, .035, .01, .013), INK]] },
  grin: { name: 'Big Grin', brow: -.08, mouth: () => [[blob(0, .07, .176, .08, .042, .024), INK], [blob(0, .086, .186, .064, .016, .02), WHITE]] },
  tough: { name: 'Tough', brow: .38, mouth: () => [[blob(0, .062, .188, .05, .011, .013, -.12), INK]] },
};
// tall, wide: the eyes' size. lid: how much of the eye the eyelid covers, 0 to 1.
export const EYES = {
  easy: { name: 'Relaxed', tall: .88, wide: 1, lid: .34 },
  round: { name: 'Round', tall: 1, wide: 1, lid: 0 },
  sleepy: { name: 'Sleepy', tall: .85, wide: 1, lid: .56 },
  narrow: { name: 'Narrow', tall: .56, wide: 1.15, lid: .2 },
};
// under: where a ring through the nose hangs from, as height and forward
export const NOSES = {
  round: { name: 'Round', under: [.118, .25], build: () => [blob(0, .15, .225, .043, .038, .045)] },
  button: { name: 'Button', under: [.13, .222], build: () => [blob(0, .152, .212, .028, .025, .028)] },
  big: { name: 'Big', under: [.1, .262], build: () => [blob(0, .15, .232, .064, .054, .066)] },
  wide: { name: 'Wide', under: [.116, .235], build: () => [blob(0, .15, .216, .042, .036, .042), blob(-.044, .14, .206, .034, .026, .03), blob(.044, .14, .206, .034, .026, .03)] },
  long: { name: 'Long', under: [.112, .29], build: () => [loft([[-.03, .034, .03], [.0, .038, .034], [.09, .024, .022], [.12, .012, .012]]).rotateX(-.55).translate(0, .148, .262), blob(0, .142, .268, .042, .034, .042)] },
  pointy: { name: 'Pointy', under: [.13, .235], build: () => [new THREE.ConeGeometry(.04, .14, 12).rotateX(Math.PI / 2 + .12).translate(0, .15, .252)] },
};
const ear = (s) => blob(s * .215, .17, -.01, .035, .055, .045), LOBE = [.226, .122, .012];   // LOBE: where an earring goes, as sideways, height and forward

// ---- facial hair ----
// A patch of hair lying on the head, as far round as `half` either side of the nose; low and high give its edges at each angle.
const HEAD = [[-.03, .07, .07, .035], [0, .13, .13, .03], [.08, .19, .18, .015], [.2, .215, .205], [.32, .2, .2], [.42, .13, .13], [.45, .05, .05]];
function patch(half, low, high, thick) {
  const N = 28, M = 8, p = [], at = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = (i / N * 2 - 1) * half, y = low(Math.abs(a)) + (high(Math.abs(a)) - low(Math.abs(a))) * j / M, Y = Math.max(.012, y);
    let k = 0; while (HEAD[k + 1][0] < Y) k++;
    const f = (Y - HEAD[k][0]) / (HEAD[k + 1][0] - HEAD[k][0]), [rx, rz, cz] = [1, 2, 3].map((n) => (HEAD[k][n] || 0) * (1 - f) + (HEAD[k + 1][n] || 0) * f);
    const out = thick * Math.min(1, 2.2 * Math.sqrt(j / M * (1 - j / M))) * Math.min(1, 6 * (1 - Math.abs(i / N * 2 - 1))) + (thick > .01 ? -.006 : .004);
    p.push((rx + out) * Math.sin(a), y, cz + (rz + out) * Math.cos(a));
    if (i < N && j < M) { const q = i * (M + 1) + j; at.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
const jaw = (a, front, side) => front + (side - front) * THREE.MathUtils.smoothstep(a, .3, 1.35);
const tache = () => [-1, 1].map((s) => blob(s * .04, .106, .197, .052, .019, .022, s * -.28));
export const BEARDS = {
  none: { name: 'None', build: () => [] },
  stubble: { name: 'Stubble', only: 'male', faint: true, build: () => [patch(1.5, (a) => jaw(a, -.012, .06), (a) => jaw(a, .032, .19), .001)] },
  moustache: { name: 'Mustache', only: 'male', build: tache },
  handlebar: { name: 'Handlebar', only: 'male', build: () => [...tache(), ...[-1, 1].map((s) => new THREE.TorusGeometry(.026, .011, 6, 12, 3.6).rotateZ(s > 0 ? -2.4 : 1.95).translate(s * .098, .115, .183))] },
  goatee: { name: 'Goatee', only: 'male', build: () => [blob(0, -.012, .166, .05, .046, .036), new THREE.ConeGeometry(.036, .07, 10).rotateX(Math.PI).translate(0, -.055, .168)] },
  sideburns: { name: 'Sideburns', only: 'male', build: () => [-1, 1].map((s) => loft([[-.075, .02, .036], [-.05, .026, .05], [.03, .022, .04], [.09, .02, .034]]).translate(s * .192, .15, .062)) },
  full: { name: 'Full Beard', only: 'male', build: () => [patch(1.5, (a) => jaw(a, -.085, .05), (a) => jaw(a, .03, .22), .042), ...tache()] },
};

// ---- eyebrows ----
// Hers only. Each gives the shapes of one, round its own middle, for the side s (-1 or 1); the outer end is towards s
const arch = (s, ys, radii, half = .05) => strand(ys.map((y, i) => { const x = half * (2 * i / (ys.length - 1) - 1); return [s * x, y, .004 - 3.2 * Math.max(0, x) ** 2]; }), radii);
export const BROWS = {
  natural: { name: 'Natural', build: () => [blob(0, 0, 0, .048, .0105, .018)] },
  thin: { name: 'Thin', build: (s) => [arch(s, [-.006, .006, .008, -.006], [.0055, .006, .0055, .002])] },
  thick: { name: 'Thick', build: () => [blob(0, .002, 0, .054, .0195, .02)] },
  arched: { name: 'Arched', build: (s) => [arch(s, [-.003, .008, .017, -.008], [.0105, .0115, .0095, .002], .054)] },
  rounded: { name: 'Rounded', build: (s) => [arch(s, [-.014, .008, .014, .008, -.014], [.007, .0095, .0095, .0095, .006])] },
  straight: { name: 'Straight', build: (s) => [arch(s, [0, 0, 0, 0], [.0115, .0125, .012, .01], .052)] },
  slit: { name: 'Slit', build: (s) => [arch(s, [-.004, .002, .004], [.012, .0125, .0115], .031).translate(-s * .022, 0, 0), arch(s, [.004, -.007], [.011, .003], .012).translate(s * .042, 0, -.006)] },
};

// ---- piercings ----
// Any number at once; she has one kind of earring at a time, in a colour of its own. under: where the nose has its ring
const lobes = (shapes) => [-1, 1].flatMap((s) => shapes(s).map((g) => g.translate(s * (LOBE[0] + .012), LOBE[1], LOBE[2])));
export const PIERCINGS = {
  studs: { name: 'Studs', ear: true, build: () => [-1, 1].map((s) => blob(s * (LOBE[0] + .012), LOBE[1], LOBE[2] + .012, .017)) },
  hoops: { name: 'Hoops', ear: true, build: () => [-1, 1].map((s) => new THREE.TorusGeometry(.036, .009, 6, 18).rotateY(.5 * s).translate(s * (LOBE[0] + .012), LOBE[1] - .034, LOBE[2])) },
  bighoops: { name: 'Big Hoops', only: 'female', ear: true, build: () => lobes((s) => [new THREE.TorusGeometry(.064, .0095, 6, 24).rotateY(.5 * s).translate(0, -.062, 0)]) },
  drops: { name: 'Drops', only: 'female', ear: true, build: () => lobes(() => [blob(0, 0, .012, .013), loft([[-.112, .006], [-.104, .02], [-.085, .027], [-.06, .018], [-.02, .005]], 10)]) },
  stars: { name: 'Stars', only: 'female', ear: true, build: () => lobes((s) => [cutout(star(.044), .014).rotateY(.45 * s).translate(0, -.036, .012)]) },
  hearts: { name: 'Hearts', only: 'female', ear: true, build: () => lobes((s) => [cutout(heart(.036), .014).rotateY(.45 * s).translate(0, -.036, .012)]) },
  nose: { name: 'Nose Ring', build: (under) => [new THREE.TorusGeometry(.021, .0065, 6, 16).translate(0, under[0] - .006, under[1])] },
  brow: { name: 'Eyebrow', build: () => [blob(.128, .358, .188, .0125), blob(.137, .318, .186, .0125)] },
};

// ---- glasses ----
// Made round the eyes and never bent to the head, so round ones stay round on a long face. Each gives half a lens's width and height, how square it is (2: an oval, more: squarer),
// and how thick the frame is at u and v, which go from -1 to 1 outwards and upwards. Also, if need be:
// shape: moves a point of the lens. drawn: instead of all that, the outline by hand, as points anticlockwise from the outer side: x and y of the lens, then of the frame's outer edge. metal: the frame below the brow is thin metal. hinge: how high up the arms are fixed
export const GLASSES = {
  none: { name: 'None' },
  round: { name: 'Round', w: .067, h: .067, n: 2, thick: () => .0085 },
  square: { name: 'Square', w: .064, h: .062, n: 7, thick: () => .0115 },
  oversized: { name: 'Oversized', w: .086, h: .081, n: 2.7, thick: () => .0115 },
  cateye: { name: 'Cat-Eye', only: 'female', w: .069, hinge: .05, drawn: [   // swept up and out to a point, heavy along the top and round below
    [.071, .01, .081, .014], [.08, .046, .108, .074], [.052, .047, .062, .069], [.012, .041, .012, .055], [-.03, .034, -.031, .046], [-.058, .024, -.064, .034],
    [-.067, .002, -.077, .004], [-.058, -.026, -.066, -.031], [-.033, -.046, -.037, -.055], [.002, -.052, .003, -.062], [.036, -.043, .041, -.053], [.059, -.021, .068, -.027]] },
  browline: { name: 'Browline', w: .067, h: .056, n: 2.8, metal: true, thick: (u, v) => v > .3 ? .021 : .006, shape: (x, y, u, v) => [x * (1 + .05 * v), y], hinge: .045, arm: .01 },
};
// The frame round one lens, on side s, through the points given as [x, y, u, v]; or only the stretch of it from one point to another.
function rim(points, thick, deep, s, open = false) {
  const n = points.length, p = [], at = [];
  points.forEach(([x, y, u, v], i) => {
    const a = points[open ? Math.max(0, i - 1) : (i + n - 1) % n], b = points[open ? Math.min(n - 1, i + 1) : (i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = points[i][4] ? 0 : thick(u, v), [X, Y] = points[i][4] || [x + (b[1] - a[1]) / l * t, y - (b[0] - a[0]) / l * t];
    p.push(s * x, y, deep, s * X, Y, deep, s * X, Y, -deep, s * x, y, -deep);
    if (open && i === n - 1) return;
    for (let k = 0; k < 4; k++) { const q = i * 4 + k, w = i * 4 + (k + 1) % 4, e = (i + 1) % n * 4 + k, r = (i + 1) % n * 4 + (k + 1) % 4; at.push(...(s > 0 ? [q, w, e, w, r, e] : [q, e, w, w, e, r])); }
  });
  if (open) { const e = (n - 1) * 4, ends = [0, 2, 1, 0, 3, 2, e, e + 1, e + 2, e, e + 2, e + 3]; for (let i = 0; i < 12; i += 3) at.push(ends[i], ...(s > 0 ? [ends[i + 1], ends[i + 2]] : [ends[i + 2], ends[i + 1]])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// A whole pair, in these colours. eye: where the left eye is. ear: where the arms end, on the side of the head by the top of the ear (or, under long hair, sooner and further in)
function spectacles({ w, h, n, thick, shape = (x, y) => [x, y], drawn, metal, hinge = .016, arm = .0085 }, colour, eye, ear) {
  const N = 56, bow = (c) => Math.sign(c) * Math.abs(c) ** (2 / n), through = (k) => new THREE.CatmullRomCurve3(drawn.map((p) => new THREE.Vector3(p[k], p[k + 1], 0)), true, 'catmullrom', .5), curves = drawn && [through(0), through(2)];
  const points = drawn ? Array.from({ length: 72 }, (_, i) => { const [p, q] = curves.map((c) => c.getPoint(i / 72)); return [p.x, p.y, 0, 0, [q.x, q.y]]; }) : Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, u = bow(Math.cos(a)), v = bow(Math.sin(a)); return [...shape(w * u, h * v, u, v), u, v]; });
  const x = Math.max(eye[0] + .003, w * 1.05 + .017), [, y] = eye, z = eye[2] + .053, SILVER = 0xc9cfe2, list = [], put = (g, hex = colour) => list.push([g, hex]);
  const outer = Math.max(...points.map((p) => p[0])), inner = Math.min(...points.map((p) => Math.abs(p[1] - .016) < .02 ? p[0] : 0));
  for (const s of [-1, 1]) {
    const move = (g) => g.translate(s * x, y, z);
    if (metal) { put(move(rim(points, () => .006, .005, s)), SILVER); put(move(rim(points.filter((p) => p[3] > .3), thick, .0105, s, true))); }
    else put(move(rim(points, thick, .0085, s)));
    put(strand([[s * (x + outer), y + hinge, z - .002], [s * (x + outer + .012), y + hinge, z - .024], [s * (ear[0] * .55 + (x + outer) * .45 + .012), y + hinge * .6, z * .5], [s * ear[0], ear[1], ear[2]]], [arm, arm, arm * .9, arm * .8]));
  }
  const gap = x + inner; put(strand([[-gap - .003, y + .012, z], [0, y + .023, z + .004], [gap + .003, y + .012, z]], [.0075, .0065, .0075]), metal ? SILVER : colour);
  return list;
}

// ---- accessories ----
// Not in the character creator: only for characters dressed in code.
// on: the joint it goes on. Any number can be worn at once, but only one hat
const ring = (r, tube, x, y, z, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 6, 20, arc).translate(x, y, z);
export const ACCESSORIES = {
  cap: { name: 'Cap', on: 'head', hat: true, build: (C) => [[loft([[.325, .235, .225, -.01], [.36, .238, .228, -.01], [.44, .2, .19, -.015], [.505, .11, .1, -.02], [.525, .03, .03, -.02]], 18), C.extra], [blob(0, .362, .25, .16, .018, .13), C.extra], [blob(0, .53, -.02, .028), WHITE]] },
  beanie: { name: 'Beanie', on: 'head', hat: true, build: (C) => [[loft([[.38, .235, .226, -.015], [.48, .226, .216, -.022], [.58, .196, .188, -.036], [.65, .145, .14, -.052], [.695, .08, .078, -.064], [.708, .025, .025, -.068]], 18), C.extra], [loft([[.325, .235, .226, -.012], [.338, .254, .245, -.012], [.405, .256, .247, -.014], [.42, .236, .227, -.014]], 18), new THREE.Color(C.extra).multiplyScalar(.72).getHex()]] },
  headphones: { name: 'Headphones', on: 'head', build: (C) => [[ring(.262, .02, 0, .22, -.01, Math.PI).scale(1, 1.18, 1), C.extra], ...[-1, 1].map((s) => [blob(s * .25, .2, -.01, .05, .09, .08), C.extra])] },
  backpack: { name: 'Backpack', on: 'chest', build: (C) => [[loft([[-.06, .13, .06, -.22], [-.03, .165, .1, -.225], [.22, .16, .1, -.22], [.33, .13, .08, -.2], [.36, .07, .04, -.19]]), C.extra], [loft([[-.01, .09, .03, -.33], [.01, .115, .045, -.325], [.11, .11, .04, -.325], [.13, .09, .025, -.32]]), C.extra],
    ...[-1, 1].map((s) => [new THREE.TorusGeometry(.17, .022, 6, 14, Math.PI * 1.1).rotateY(-Math.PI / 2).rotateX(.3).scale(1, 1, 1.12).translate(s * .135, .24, .0), C.extra])] },
};

// The body and its joints, dressed as `look` says.
function build(root, look) {
  const her = look.body === 'female', BASE = her ? HER_LOOK : LOOK, C = { ...BASE.colors, ...look.colors }, of = (list, k) => list[look[k]] || list[BASE[k]], shape = { ...of(HEADS, 'head') }, face = of(FACES, 'face'), eye = of(EYES, 'eyes'), nose = of(NOSES, 'nose'), beard = of(BEARDS, 'beard'), worn = (look.accessories || []).filter((a) => ACCESSORIES[a]);
  const hips = joint(root, 0, THIGH + SHIN + ANKLE, 0);
  hips.rotation.order = 'YXZ';
  const finer = (rings) => rings.flatMap((a, i) => i ? [.25, .5, .75, 1].map((k) => a.map((v, n) => rings[i - 1][n] * (1 - k) + v * k)) : [a]);
  hips.add(part([[loft(her ? [[-.13, .1, .095], [-.06, .155, .124], [.05, .15, .122], [.07, .14, .114]] : [[-.13, .12, .11], [-.06, .18, .14], [.08, .18, .14]]), C.pants]], true, 0));
  // the seat of her jeans: one soft shape, rounded behind with a shallow fold down the middle. It's all at the back, and nowhere wider than her hips
  const seat = () => {
    const S = THREE.MathUtils.smoothstep, g = loft(finer([[-.185, .12, .05], [-.172, .146, .09], [-.145, .161, .121], [-.11, .165, .139], [-.07, .161, .144], [-.02, .154, .135], [.05, .147, .119]]), 64), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z >= 0) { p.setZ(i, 0); continue; }
      const off = Math.min(1.3, Math.abs(Math.abs(x) - .082) / .082), fold = Math.exp(-((x / .032) ** 2)) * S(-y, -.01, .09), under = .062 * S(-y, .06, .18) * off * off;   // each side curves in underneath
      p.setXYZ(i, x, y + under, z * (1 - .16 * fold) * (1 + .1 * Math.min(1, (x / .11) ** 2)));   // (fuller towards the sides than a plain oval, so it's one broad curve)
    }
    g.computeVertexNormals(); return g;
  };
  if (her) hips.add(part([[seat(), C.pants]], true, 0, (y) => THREE.MathUtils.smoothstep(-y, -.04, .02) * (1 - .7 * THREE.MathUtils.smoothstep(-y, .1, .15))));

  // his t-shirt, a size too big, with a stripe round it; hers, fitted and only down to the waist, with a star on the front
  const TEE = [[.018, .15, .123], [.03, .162, .134], [.09, .147, .122], [.16, .145, .12], [.26, .166, .13], [.33, .172, .126], [.39, .13, .1], [.43, .072, .07]];
  // her chest: a soft shape under the shirt, which hangs across it
  const bust = (x, y) => .048 * Math.exp(-(((Math.abs(x) - .062) / .062) ** 2) - ((y - .262) / (y > .262 ? .078 : .055)) ** 2);
  const fitted = () => {
    const g = loft(finer(TEE), 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) + bust(p.getX(i), p.getY(i)) * Math.min(1, p.getZ(i) / .06));
    g.computeVertexNormals(); return g;
  };
  const shirt = her ? { mesh: part([[fitted(), C.shirt]]), drape() {} } : cloth(loft([[-.17, .25, .185], [-.15, .278, .205], [-.1, .269, .198], [-.05, .259, .192], [0, .25, .185], [.06, .243, .178], [.17, .2265, .164], [.2, .222, .16], [.33, .215, .145], [.4, .16, .12], [.44, .09, .085]], 28), C.shirt, C.stripe, .06, .17);
  const chest = joint(hips, 0, 0, 0, shirt.mesh, part([[loft([[.38, her ? .054 : .062], [.52, her ? .054 : .062]]), C.skin]]),
    ...(her ? [part([[print(star(.088), TEE, .225, .009, bust), C.stripe]], false, .225)] : []));

  const at = new THREE.Vector3(), place = (x, y, z) => { bend(shape, at.set(x, y, z)); return [at.x, at.y, at.z]; };
  const fit = (list, ...more) => {   // a part, bent to the head's shape
    for (const [g] of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...place(p.getX(i), p.getY(i), p.getZ(i))); }
    return part(list, ...more);
  };
  const head = joint(chest, 0, .47, 0,
    fit([[loft(HEAD, 18), C.skin], ...[-1, 1].map((s) => [ear(s), C.skin])]),
    fit(nose.build().map((g) => [g, new THREE.Color(C.skin).multiplyScalar(.8).getHex()])),
    fit(face.mouth(), false));
  const style = of(HAIR, 'hair'), whole = shape.wide; if (style.long || style.straight) shape.wide = [style.straight ? whole[1] : Math.max(whole[0], whole[1]), ...whole.slice(1)];   // long hair doesn't draw in to a narrow chin
  const hair = style.build(worn.some((a) => ACCESSORIES[a].hat));
  const own = new THREE.Color(C.hair), shade = own.getHSL({}).l < .06 ? own.clone().lerp(new THREE.Color(0xffffff), .035) : own.clone().multiplyScalar(.66);   // (very dark hair: a shade lighter, or it wouldn't show)
  const cropped = (k) => new THREE.Color(C.skin).lerp(new THREE.Color(C.hair), k).getHex(), drawn = (g) => g[1] === 'line' || g[1] === 'strand' || g[2] === 'flat', lines = hair.filter(drawn); if (lines.length) head.add(fit(lines.map(([g, kind]) => [g, kind === 'line' ? 0x07040f : kind === 'strand' ? shade.getHex() : cropped(kind)]), false));
  if (hair.length) head.add(fit(hair.filter((g) => !drawn(g)).map((g) => Array.isArray(g) ? [g[0], g[1] === 'tie' ? C.stripe : cropped(g[1])] : [g, C.hair])));
  shape.wide = whole;
  const whiskers = beard.build(); if (whiskers.length) head.add(fit(whiskers.map((g) => [g, beard.faint ? new THREE.Color(C.skin).lerp(new THREE.Color(C.hair), .38).getHex() : C.hair]), !beard.faint));
  const wears = (ear) => (look.piercings || []).filter((a) => PIERCINGS[a] && !PIERCINGS[a].ear === !ear).flatMap((a) => PIERCINGS[a].build(nose.under)), metal = wears(false).map((g) => [g, C.metal]); if (metal.length) head.add(fit(metal, true, .19, (y) => y < .2 ? -.52 : 1));   // (a fine line round the nose ring, or it's all outline)
  const [lx, ly, lz] = place(...LOBE), earrings = wears(true).map((g) => { g.computeBoundingBox(); const s = Math.sign(g.boundingBox.min.x + g.boundingBox.max.x); return [g.translate(s * (lx - LOBE[0] - (style.long ? .038 : 0)), ly - LOBE[1], lz - LOBE[2]), her ? C.earrings : C.metal]; });
  if (earrings.length) head.add(part(earrings));   // moved to where the ears are, but not bent
  for (const a of worn) { const { on, plain, build } = ACCESSORIES[a]; ({ head, chest })[on].add((on === 'head' ? fit : part)(build(C), !plain)); }
  const frames = of(GLASSES, 'glasses'); if (frames.w) head.add(part(spectacles(frames, C.frames, place(.082, .235, .183), place(...(style.long ? [.15, .235, .06] : [.226, .235, -.02]))), true, .19, () => .36));
  const eyes = [-1, 1].map((s) => joint(head, ...place(s * .082, .235, .183),
    part([[blob(0, 0, 0, .056 * eye.wide, .072 * eye.tall, .03), WHITE]]),
    part([[blob(-s * .012, -.006, .026, .031, Math.min(.041, .062 * eye.tall), .01), C.eyes], [blob(-s * .012, -.006, .032, .016, Math.min(.024, .042 * eye.tall), .008), INK]], false),
    ...(her ? [part([[.03, .5], [.054, .95]].map(([y, a]) => [blob(s * (y < .04 ? .062 : .047) * eye.wide, y * eye.tall, .012, .021, .0065, .008, s * a), INK]), false)] : []),   // lashes
    // the eyelid lies flat over the top of the eye, no bigger than the eye itself
    ...(eye.lid ? [part([[new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.acos(1 - 2 * eye.lid)).scale(.058 * eye.wide, .074 * eye.tall, .044), C.skin]])] : [])));
  const brows = [-1, 1].map((s) => joint(head, ...place(s * .085, .335, .198), part(her ? of(BROWS, 'brows').build(s).map((g) => [g.rotateZ(s * face.brow), C.hair]) : [[blob(0, 0, 0, .052, .015, .018, s * face.brow), C.hair]], false)));

  for (const b of brows) b.userData.y = b.position.y;

  const arms = [-1, 1].map((s) => {
    if (her) {   // slimmer, with sleeves a quarter of the way down
      const upper = joint(chest, s * .163, .345, 0, part([[loft([[-.24, .038], [-.205, .0393], [-.1, .043], [.0, .044]]), C.skin], [loft([[-.098, .066, .064], [-.084, .077, .074], [-.02, .071, .068], [.04, .044, .044]]), C.shirt]], true, .19, (y) => THREE.MathUtils.smoothstep(y, -.24, -.205)));   // (no line across the elbow, as with the knees)
      const lower = joint(upper, 0, -.22, 0, part([[loft([[-.24, .033], [-.1, .041], [0, .0397], [.05, .039]]), C.skin], [blob(0, -.28, 0, .059, .072, .055), C.skin], [blob(-s * .018, -.262, .055, .023, .033, .027), C.skin]], true, .19, (y) => 1 - THREE.MathUtils.smoothstep(y, 0, .05)));
      return { s, upper, lower };
    }
    const upper = joint(chest, s * .205, .345, 0, part([[loft([[-.23, .118, .112], [-.21, .128, .12], [-.1, .11, .105], [0, .092, .092], [.05, .05, .05]]), C.shirt]]));
    const lower = joint(upper, 0, -.22, 0, part([[loft([[-.24, .04], [-.1, .05], [.06, .05]]), C.skin], [blob(0, -.285, 0, .068, .078, .062), C.skin], [blob(-s * .02, -.265, .062, .026, .036, .03), C.skin]]));
    return { s, upper, lower };
  });
  // the two halves of a leg have no outline where they meet, or it would draw a line across the knee
  const aboveKnee = (y) => THREE.MathUtils.smoothstep(y, -.41, -.35), belowKnee = (y) => 1 - THREE.MathUtils.smoothstep(y, -.03, .05);
  const legs = [-1, 1].map((s) => {
    if (her) {   // bellbottoms: close to the knee, then opening out all the way down
      const thigh = joint(hips, s * .086, 0, 0, part([[loft([[-.41, .08, .084], [-.36, .085, .09], [-.2, .097, .103], [-.12, .093, .097], [-.04, .073, .077], [.03, .043, .048]]), C.pants]], true, 0, aboveKnee));
      const shin = joint(thigh, 0, -THIGH, 0, part([[cuff(loft([[-.385, .15, .165, .008], [-.375, .176, .2, .012], [-.33, .163, .184, .01], [-.25, .13, .144, .005], [-.17, .102, .11], [-.09, .085, .09], [-.02, .081, .086], [.05, .076, .08]], 28)), C.pants]], true, 0, belowKnee));
      const foot = joint(shin, 0, -SHIN, 0, part([[loft([[-ANKLE + .035, .096, .175, .092], [-.02, .096, .166, .088], [.02, .08, .12, .036], [.07, .058, .066, -.01]]), C.shoes], [loft([[-ANKLE, .096, .175, .095], [-ANKLE + .012, .107, .191, .095], [-ANKLE + .04, .105, .187, .095]]), SOLE]], true, 0));
      return { s, thigh, shin, foot };
    }
    const thigh = joint(hips, s * .108, 0, 0, part([[loft([[-.41, .112, .116], [-.36, .122, .126], [-.2, .121, .124], [-.12, .102, .106], [-.04, .076, .08], [.03, .045, .05]]), C.pants]], true, 0, aboveKnee));   // tapered at the top, where the shirt hides it
    // from the knee they flare, and bunch up in folds over the shoes
    const shin = joint(thigh, 0, -THIGH, 0, part([[cuff(loft([[-.385, .15, .16], [-.378, .2, .212, .008], [-.335, .204, .216, .008], [-.305, .172, .182, .004], [-.275, .184, .195, .004], [-.24, .177, .187], [-.215, .15, .158], [-.185, .158, .166], [-.13, .148, .154], [-.02, .124, .128], [.06, .1, .106]], 28)), C.pants]], true, 0, belowKnee));
    const foot = joint(shin, 0, -SHIN, 0, part([[loft([[-ANKLE + .035, .112, .19, .1], [-.02, .112, .18, .095], [.02, .095, .13, .04], [.07, .07, .075, -.01]]), C.shoes], [loft([[-ANKLE, .112, .19, .103], [-ANKLE + .012, .124, .207, .103], [-ANKLE + .04, .122, .203, .103]]), SOLE]], true, 0));
    return { s, thigh, shin, foot };
  });

  return { hips, chest, head, eyes, brows, arms, legs, shirt };
}

// One leg through a full running stride, in degrees: [when (0 to 1), thigh ahead of upright, knee bend, toes down].
const RUN_CYCLE = [
  [.00, 38, 96, 32],    // the knee drives through
  [.12, 47, 68, 6],     // and up, at its highest
  [.22, 40, 30, -8],    // the leg reaches out
  [.30, 28, 18, -4],    // the foot lands
  [.44, 7, 38, 0],      // the weight sinks onto a bent knee
  [.62, -25, 14, 42],   // pushing off from the toes
  [.72, -19, 54, 76],   // off the ground, trailing
  [.86, 9, 100, 74],    // the heel kicks up behind
].map(([u, ...d]) => [u, ...d.map((v) => v * Math.PI / 180)]);
function runLeg(u, out) {   // a smooth curve through those poses
  const K = RUN_CYCLE, n = K.length, at = (i) => { const j = ((i % n) + n) % n; return [K[j][0] + (i - j) / n, K[j]]; };
  u -= Math.floor(u);
  let i = n - 1; while (K[i][0] > u) i--;
  const [t0, a] = at(i - 1), [t1, b] = at(i), [t2, c] = at(i + 1), [t3, d] = at(i + 2), h = t2 - t1, x = (u - t1) / h, y = 1 - x;
  for (let k = 1; k < 4; k++) {
    const m1 = (c[k] - a[k]) / (t2 - t0) * h, m2 = (d[k] - b[k]) / (t3 - t1) * h;
    out[k - 1] = b[k] * y * y * (1 + 2 * x) + m1 * x * y * y + c[k] * x * x * (3 - 2 * x) - m2 * x * x * y;
  }
  return out;
}
// The phone, PHONE metres tall, that appears in the right hand. face: the picture on its screen (see phone.js), which is laid out on a front 395 by 760
export const PHONE = .2, DRAWN = .3;   // DRAWN: how many seconds it takes to get it out and hold it up
const FACE = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .5 }); FACE.onBeforeCompile = tuck;
export const phoneFace = (texture) => { FACE.map = texture; FACE.needsUpdate = true; };
// draws a mesh this far in front of its true place (see `tuck`)
// thin: how much of its outline's thickness is left
function layer(mesh, by, thin = 1) {
  const was = mesh.userData, { tuck: a, line } = mesh.geometry.attributes;
  if (was.by !== by) { was.by = by; a.array.fill(by); a.needsUpdate = true; }
  if (line && (was.thin ?? 1) !== thin) { was.lines ||= line.array.slice(); was.thin = thin; was.lines.forEach((v, i) => { line.array[i] = v * thin; }); line.needsUpdate = true; }
}
export const FRONT = .0102;   // how far its screen is from the middle of it
const EDGE = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); EDGE.onBeforeCompile = tuck;
const mergeDiscs = (list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((d) => [...d.toNonIndexed().attributes.position.array]), 3)); return g; };
// The three fingertips on its left edge: how high each is, and how wide, how tall and how far across they are. They lie a little way over the front, ending round
const TIPS = [.004, -.022, -.048], TIP = [.0079, .0121, -.0567];
const tip = (y) => { const g = new THREE.SphereGeometry(1, 36, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, TIP[2] + p.getX(i) * TIP[0], y + p.getY(i) * TIP[1], FRONT + .0008 + p.getZ(i) * (p.getZ(i) > 0 ? .006 : .024)); g.computeVertexNormals(); return g; };
// The ball of the thumb, beside it: [height, how far out it comes], from where it goes in behind the phone's edge at the bottom
const BALL = new THREE.CatmullRomCurve3([[-.0925, .049], [-.0875, .0548], [-.0765, .0634], [-.0655, .0688], [-.0548, .0722], [-.045, .0733], [-.0365, .0708], [-.029, .0655], [-.0235, .059], [-.021, .052]].map(([y, x]) => new THREE.Vector3(x, y, 0)));
const ball = () => {
  const rings = BALL.getPoints(30), g = loft(rings.map(({ x, y }) => { const wide = Math.max(.0008, (x - .0505) / 2); return [y, wide, .0145 * Math.min(1, Math.sqrt(wide / .009)), -.001]; }), 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); let k = 0; rings.forEach((r, n) => { if (Math.abs(r.y - y) < Math.abs(rings[k].y - y)) k = n; }); p.setX(i, p.getX(i) + (rings[k].x + .0505) / 2); }
  g.computeVertexNormals(); return g;
};
function handset() {
  const u = PHONE / 760, X = (x) => (x - 197.5) * u, Y = (y) => (380 - y) * u;   // u: what a pixel of its front comes to
  const slab = (x0, x1, y0, y1, r, z0, z1, bevel = 0) => {   // a rounded slab, its edges rounded off too
    const s = new THREE.Shape(), a = X(x0) + bevel, b = X(x1) - bevel, c = Y(y1) + bevel, d = Y(y0) - bevel, q = r * u - bevel;
    s.moveTo(a + q, c); s.lineTo(b - q, c); s.absarc(b - q, c + q, q, -Math.PI / 2, 0); s.lineTo(b, d - q); s.absarc(b - q, d - q, q, 0, Math.PI / 2); s.lineTo(a + q, d); s.absarc(a + q, d - q, q, Math.PI / 2, Math.PI); s.lineTo(a, c + q); s.absarc(a + q, c + q, q, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, z0 + bevel); g.deleteAttribute('uv'); return g;
  };
  const g = new THREE.Group(), body = slab(0, 395, 0, 760, 52, -.009, .009, .004), key = (y0, y1) => new THREE.BoxGeometry(.004, (y1 - y0) * u, .006).translate(X(395) + .001, Y((y0 + y1) / 2), 0);
  const disc = (r, down, z, hex) => [new THREE.CircleGeometry(r * u, 28).translate(X(197.5), Y(720 + down), z).deleteAttribute('uv'), hex];
  const front = new THREE.Mesh(new THREE.PlaneGeometry(365 * u, 648 * u).translate(0, Y(357), FRONT), FACE), edge = new THREE.Mesh(body.clone().scale(1 + .0036 / PHONE / .52, 1 + .0036 / PHONE, 1 + .0036 / .018), EDGE);
  // the button is the very colour of the outline
  const button = new THREE.Mesh(mergeDiscs([[26, 0, .0093], [20.5, -1, .01]].map(([r, down, z]) => new THREE.CircleGeometry(r * u, 28).rotateY(Math.PI).translate(X(197.5), Y(720 + down), z)).concat(TIPS.map((y) => new THREE.CircleGeometry(1, 36).scale(TIP[0] + .0011, TIP[1] + .0011, 1).rotateY(Math.PI).translate(TIP[2], y, FRONT + .0004)))), EDGE);   // and so is the thin line round each fingertip
  for (const m of [front, edge, button]) for (const name of ['tuck', 'stays']) m.geometry.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count), 1));
  g.add(part([[body, 0xf2551d], [slab(9, 386, 27, 687, 19, .007, .0098), 0x8c2a16], [slab(164, 231, 11, 21, 5, .007, .0094), INK],
    disc(20.5, 1.4, .0096, 0x5a4470),   // the light at the bottom of the round button, which is a hollow
    [key(170, 235), 0xc83c18], [key(250, 315), 0xc83c18]], true, 0, () => 0), front, edge, button);
  g.children[0].remove(g.children[0].children[0]); g.visible = false; return g;   // (its outline is steadier than a person's)
}
// The fingertips round its left edge and the thumb along its right
const thumb = () => blob(.0525, -.034, .0115, .0115, .0225, .0085, .32);
// What the thumb covers of the phone's front, seen from `from` (going by the phone): the points round it, in pixels of the front
export function covered(from) {
  const p = thumb().attributes.position, n = thumb().attributes.normal, all = [], u = PHONE / 760, turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < p.count; i++) { const [x, y, z] = ['X', 'Y', 'Z'].map((k) => p['get' + k](i) + n['get' + k](i) * -.0002); if (z < FRONT) continue; const k = (FRONT - from.z) / (z - from.z); all.push([(from.x + (x - from.x) * k) / u + 197.5, 380 - (from.y + (y - from.y) * k) / u]); }
  all.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(all), ...half(all.reverse())];
}
const fingers = (skin) => part([...TIPS.map((y) => [tip(y), skin]), [ball(), skin], [thumb(), skin]], true, 0, () => .13);
// Where the right hand goes, from the middle of the hips, and when: up beside the waist, where the phone appears in it, and then up in front of the face,
// always out clear of the clothes. The phone goes along in it. hang: where it is from the hand, in its own directions. tilt: how far back it leans
const DRAW = [{ t: .1, hand: [-.34, .09, .27], hang: [0, .06, .094], tilt: .6 }, { t: .12, hand: [-.34, .09, .27], hang: [0, .06, .094], tilt: .6 }, { t: DRAWN, hand: [-.22, .31, .4], hang: [0, .06, .094], tilt: .6 }];
export function createCharacter(look = LOOK) {
  const root = new THREE.Group();
  let rig, hips, chest, head, eyes, brows, arms, legs, shirt;
  const cell = { t: 0, mesh: handset() }, hand = new THREE.Vector3(), hang = new THREE.Vector3(), bent = new THREE.Vector3(), aim = new THREE.Quaternion();   // t: how many seconds into getting the phone out
  function setLook(next) {
    if (rig) { rig.hips.traverse((o) => o.geometry?.dispose()); root.remove(rig.hips); }
    look = next; rig = build(root, look); ({ hips, chest, head, eyes, brows, arms, legs, shirt } = rig); if (cell.grip) { cell.mesh.remove(cell.grip); cell.grip.geometry.dispose(); }
    chest.add(cell.mesh); cell.mesh.add(cell.grip = fingers(look.colors?.skin ?? (look.body === 'female' ? HER_LOOK : LOOK).colors.skin)); cell.grip.castShadow = false;
    for (const m of [arms[0].lower.children[0], ...cell.mesh.children]) m.geometry.attributes.stays.array.fill(1);
  }
  function drawPhone() {
    const S = THREE.MathUtils.smoothstep, t = cell.t, on = S(t, 0, .1), pop = S(t, .04, .1); cell.mesh.visible = pop > 0; cell.mesh.scale.setScalar(Math.max(.01, pop)); if (!on) return;
    let i = 0; while (i < DRAW.length - 2 && t > DRAW[i + 1].t) i++;
    const a = DRAW[i], b = DRAW[i + 1], k = S(t, a.t, b.t), { upper, lower } = arms[0];
    hand.fromArray(a.hand).lerp(bent.fromArray(b.hand), k); hang.fromArray(a.hang).lerp(bent.fromArray(b.hang), k);
    cell.mesh.rotation.set(-swing(a.tilt, b.tilt, k), Math.PI, 0, 'YXZ'); cell.mesh.position.copy(hang).applyQuaternion(cell.mesh.quaternion).add(hand);
    // the elbow bends as far as it takes for the hand to be that far from the shoulder, and then the whole arm swings round to it
    const U = .22, L = .283, to = hand.sub(upper.position), far = Math.min(U + L - .004, to.length()), bend = -Math.acos(THREE.MathUtils.clamp((far * far - U * U - L * L) / (2 * U * L), -1, 1));
    aim.setFromUnitVectors(bent.set(0, -U - L * Math.cos(bend), -L * Math.sin(bend)).normalize(), to.normalize());
    upper.quaternion.slerp(aim, on); lower.rotation.x = swing(lower.rotation.x, bend, on);
    // once the camera's right up to them, they're drawn where they really are
    const own = .19 * (1 - S(t, .18, .32)); for (const m of cell.mesh.children) layer(m, own);
    // and their outlines get finer, and so stiller, the nearer it comes
    const near = S(t, .2, .4); layer(lower.children[0], own, swing(1, .16, near)); layer(upper.children[0], .19, swing(1, .3, near));
    head.rotation.x += .22 * on; head.rotation.y = swing(head.rotation.y, -.12, on);   // looking down at it
  }
  setLook(look);
  let phase = 0, time = 0, nextBlink = 2;
  const step = [0, 0, 0], sole = new THREE.Vector3();
  const swing = (v, to, k) => v + (to - v) * k;
  let stride = 0, rush = 0, dash = 0, glance = 0, lift = 0, thud = 0, dip = 0, leader = 1, grip = 0, rung = 0;
  // speed: metres a second over the ground. turning: how fast it is turning, radians a second. air: off the ground.
  // rise: how fast it's going up, metres a second. crouch: gathering itself to jump
  // climb: on a ladder, having gone up it by `climbed` since the last frame
  // back: walking backwards. gaze: where to look, as an angle to the left of where the body points. still: no looking about
  function pose(dt, speed, turning = 0, air = false, back = false, rise = 0, crouch = false, gaze = 0, still = false, climb = false, climbed = 0) {
    if (!cell.t) time += dt; const idle = 1 - THREE.MathUtils.smoothstep(cell.t, 0, .2);   // with the phone out he holds quite still
    grip = swing(grip, climb ? 1 : 0, 1 - Math.exp(-14 * dt)); rung += climbed * 4.6; if (climb) speed = 0;
    // A jump: a small crouch, off with whichever leg was in front leading and the other hanging nearly straight below, then feet together to land, knees giving
    if (air && lift < .05) leader = Math.sin(phase) > 0 ? -1 : 1;
    if (air) thud = 1; else thud *= Math.exp(-(rush > .5 ? 9 : 6.5) * dt);
    lift = swing(lift, air ? 1 : 0, 1 - Math.exp(-(air ? 20 : 45) * dt)); dip = swing(dip, crouch ? 1 : 0, 1 - Math.exp(-28 * dt));
    const give = Math.max(air ? 0 : 1.15 * thud * (1 - lift), dip * .75), split = lift * THREE.MathUtils.smoothstep(rise, -3.4, .6), tuck = lift - split;
    stride = swing(stride, Math.min(1, speed / 1.6), 1 - Math.exp(-12 * dt)); rush = swing(rush, THREE.MathUtils.clamp((speed - 2.6) / 2.4, 0, 1) * (back ? .4 : 1), 1 - Math.exp(-8 * dt));
    dash = swing(dash, back ? 0 : THREE.MathUtils.clamp((speed - 5.9) / 2.2, 0, 1), 1 - Math.exp(-7 * dt));   // sprinting: further forward, with longer strides
    if (!air) phase += dt * speed * (back ? -1 : 1) * (3.6 - 1.35 * rush - .38 * dash);   // a longer step when running
    const free = (1 - lift) * Math.max(0, 1 - 1.3 * give), run = rush * stride * free, A = stride * .52 * free, rest = 1 - stride;   // run: how much of the running stride shows
    glance = swing(glance, THREE.MathUtils.clamp(gaze, -1.55, 1.55), 1 - Math.exp(-14 * dt));   // the shoulders go a third of the way round, the head the rest
    const lean = (.05 * stride + .17 * rush + .13 * dash) * (back ? -.6 : 1);
    let tallest = 0;
    for (const { s, thigh, shin, foot } of legs) {
      const p = phase + (s > 0 ? Math.PI : 0), up = Math.max(0, Math.cos(p));
      const [reach, bend, toes] = runLeg(p / (Math.PI * 2), step), ahead = reach * (1 + .2 * dash);
      const hip = swing(-A * Math.sin(p) - .12 * rush, -ahead - lean, run) - split * (s === leader ? 1.15 : lean - .12 * rush - .1) - .3 * tuck - .55 * give, knee = swing(stride * (.12 + .75 * up) * free, bend, run) + split * (s === leader ? 1.2 : .12) + .4 * tuck + 1.05 * give;
      const reachUp = .5 + .5 * Math.sin(rung + (s > 0 ? Math.PI : 0));   // climbing: hand over hand, each foot up with the other hand
      thigh.rotation.set(swing(hip, -.35 - .85 * reachUp, grip), 0, s * (.06 + .045 * rest)); shin.rotation.x = swing(knee, .5 + .95 * reachUp, grip);
      // on the ground the foot stays flat; lifted, the toes point down so that the shoe hangs clear of the pants.
      // In a jump the leading foot is nearly level, and the one he pushed off from points steeply down
      const flat = swing(-(hip + knee) * .75 * (1 - .8 * stride * up) - .25 * stride * Math.max(0, Math.sin(p)), toes + ahead - bend, run);
      foot.rotation.set(swing(flat, (s === leader ? .1 : 1.25) - lean - hip - knee, split), s * .22, 0);
      foot.position.y = -SHIN - (s === leader ? .02 : .05) * split;
      // how high the hips must be for this foot to touch the ground: on its toes when pushing off
      tallest = Math.max(tallest, swing(THIGH * Math.cos(hip) + SHIN * Math.cos(hip + knee) + ANKLE,
        THIGH * Math.cos(ahead) + SHIN * Math.cos(bend - ahead) + ANKLE * Math.cos(toes) + Math.max(.26 * Math.sin(toes), -.09 * Math.sin(toes)), run));
    }
    const flight = Math.max(0, Math.cos(2 * phase - 8.92)) ** 2, bounce = swing(Math.abs(Math.cos(phase)), .5 + .5 * Math.cos(2 * phase - 8.92), run), breath = Math.sin(time * 2.1) * idle;
    hips.position.y = tallest + (.05 + .03 * dash) * run * flight - .012 * rest * (1 + breath) * .5;
    hips.position.x = .02 * run * Math.cos(phase);   // over whichever foot is down
    hips.rotation.set(lean, .16 * stride * Math.sin(phase), .05 * stride * Math.cos(phase) + rest * .03 * Math.sin(time * .8) * idle - THREE.MathUtils.clamp(turning * .03, -.16, .16) * stride);
    // whatever the legs are doing, no part of a sole goes into the ground
    let lowest = Infinity; hips.updateMatrix();
    for (const { thigh, shin, foot } of legs) {
      for (const o of [thigh, shin, foot]) o.updateMatrix();
      for (const x of [-.1, .1]) for (const z of [-.09, .28]) lowest = Math.min(lowest, sole.set(x, -ANKLE, z).applyMatrix4(foot.matrix).applyMatrix4(shin.matrix).applyMatrix4(thigh.matrix).applyMatrix4(hips.matrix).y);
    }
    hips.position.y += Math.max(0, .012 - lowest) * (1 - lift) * (1 - grip);
    const squash = 1 + .035 * stride * (bounce - .5) + .012 * rest * breath;   // loose and springy
    chest.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)); chest.rotation.set(0, .32 * glance - (.3 + .1 * run) * stride * Math.sin(phase), 0);
    chest.updateMatrix(); for (const { thigh } of legs) thigh.updateMatrix();
    shirt.drape(chest, legs.map((l) => l.thigh));
    for (const { s, upper, lower } of arms) {
      const p = phase + (s > 0 ? 0 : Math.PI);
      const arm = Math.sin(p - .3 * run);   // the arms trail the legs a little; elbows bent, closing in front and opening behind
      upper.rotation.set((s === leader ? .7 : -.9) * split + .5 * dip + swing(-A * .95 * arm, .24 - (.92 + .2 * dash) * arm, run) + .05 * rest * Math.sin(time * 1.3 + s), -s * .12 * run * Math.max(0, arm), s * (.2 + run * (.44 - .08 * arm) + .03 * rest * breath + .75 * lift));
      lower.rotation.x = -(.22 + stride * .25 + 1.0 * rush + (.25 + .3 * run) * stride * arm);
      if (grip > .01) { const up = .5 + .5 * Math.sin(rung + (s > 0 ? 0 : Math.PI)); upper.rotation.x = swing(upper.rotation.x, -1.5 - .95 * up, grip); upper.rotation.z = swing(upper.rotation.z, s * .08, grip); lower.rotation.x = swing(lower.rotation.x, -1.0 + .75 * up, grip); }
    }
    // the head stays level, nods with the step, and looks about when standing
    const look = still ? 0 : rest * .45 * THREE.MathUtils.smoothstep(Math.sin(time * .55), .3, .9) - rest * .4 * THREE.MathUtils.smoothstep(Math.sin(time * .37 + 2), .5, .95);
    head.rotation.set(-.1 * rush - .12 * dash + .05 * stride * Math.cos(phase * 2 + .6), .68 * glance + .14 * stride * Math.sin(phase) + look * (1 - Math.min(1, Math.abs(glance))), -hips.rotation.z * .6);
    if (cell.t) drawPhone(); else if (cell.used) { cell.mesh.visible = false; for (const m of [arms[0].lower, arms[0].upper]) layer(m.children[0], .19); } cell.used = !!cell.t;
    if (time > nextBlink + .13) nextBlink = time + 1.5 + Math.random() * 3.5;
    const open = time > nextBlink ? .08 : 1;
    for (const e of eyes) e.scale.y = open;
    for (const b of brows) b.position.y = b.userData.y + .012 * rush - (open < 1 ? .012 : 0);
  }
  pose(0, 0);
  return { root, pose, setLook, cell, fade(v) { gone.value = v; },   // see `gone`
    get look() { return look; } };
}
