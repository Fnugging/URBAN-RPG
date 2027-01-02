// ---------- The character ----------
// Young adults, cartoon style, with large heads, hands and shoes, in bold flat colours: a male one in a big t-shirt and baggier pants, and a female one, slimmer, in a short
// fitted t-shirt with a star on it and bellbottom jeans. They share a skeleton, so they stand as tall and move alike. Hair, face and colours can all be swapped.
// Built from soft shapes on a skeleton of joints that pose() swings by hand-written rules. The outline is rough on purpose: uneven, and redrawn a few times a second, like inked animation.
import * as THREE from './vendor/three.module.js';
import { INK } from './shapes.js';
import { clock } from './models.js';

// What a character looks like: one from each of the lists below, any piercings and accessories, and colours.
export const LOOK = {
  body: 'male', brows: 'natural', head: 'classic', hair: 'curls', eyes: 'easy', nose: 'round', beard: 'none', glasses: 'none', face: 'smile', piercings: [], accessories: [], top: 'tee', logo: 'stripe', bottom: 'pants', footwear: 'sneakers', hat: 'none',
  colors: { skin: 0xc07a45, hair: 0x43265c, eyes: 0x6b3f1d, metal: 0xffd24a, earrings: 0xffd24a, frames: 0x35304a, lens: 0x241d33, shirt: 0xffd42e, stripe: 0xf2551d, pants: 0x3d5cc9, shoes: 0xf23a3a, extra: 0x3fd65a, brim: 0x3fd65a, letter: 0xfff3dc, letterEdge: INK, initialEdge: INK, tie: 0xf23a3a, spikes: 0x35304a, band: 0xf23a3a, under: 0xfff3dc, print: 0xf2551d, dress: 0x2fa8a0, side: 0xfff3dc, checks: 0xffd42e, socks: 0xfffaf0, lines: 0xfff3dc, hatband: 0xf23a3a, buttons: 0xfff3dc, laces: 0xfff3dc },   // stripe: a top's details. extra: hats and bags. letter: the one on a hat, and letterEdge, initialEdge: the outlines of that one and of a sweater's. band: hair ties. lens: tinted glasses. under: the shirt under an open top, and print: the design on it. side: a stripe down the legs
};
export const HER_LOOK = {
  body: 'female', brows: 'natural', head: 'oval', hair: 'pigtails', eyes: 'round', nose: 'button', beard: 'none', glasses: 'none', face: 'smile', piercings: ['hoops'], accessories: [], top: 'tee', logo: 'star', bottom: 'pants', footwear: 'sneakers', hat: 'none',
  colors: { ...LOOK.colors, skin: 0x9c5c36, hair: 0x2a1a1f, shirt: 0x2fa8a0, stripe: 0xffd42e, shoes: 0xfff3dc, laces: 0x35304a, band: 0xffd42e },   // stripe: the star
};
// In the lists below, `only` marks what's for one of the two: 'male' or 'female'.
const WHITE = 0xfffaf0, SOLE = 0xfff3dc;
const THIGH = .36, SHIN = .36, ANKLE = .085;   // the leg's lengths, in metres
const TOES = .22;   // how far the feet point outwards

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
    float draw = floor(clock * (line > 3.5 ? 5. : 6.)) * 2.4;   // each drawing is held for a sixth of a second, and the shoes' for a fifth
    float rough = sin(dot(position, vec3(37., 23., 31.)) + draw) + sin(dot(position, vec3(-29., 47., 19.)) + draw * 1.7);
    float fine = sin(dot(position, vec3(131., 97., 61.)) + draw) + sin(dot(position, vec3(-89., 149., 53.)) + draw * 1.7);
    bool sole = line > 3.5 && position.y < -.05;   // the ink round a sole spreads along the ground, and never sinks into it
    if (sole) rough = sin(dot(position.xz, vec2(9., 7.)) + draw) + sin(dot(position.xz, vec2(-8., 11.)) + draw * 1.7);   // (in long, soft waves, the same for every layer of it, or bits stick out)
    vec3 way = sole && normal.y < 0. && length(normal.xz) > .15 ? 1.2 * vec3(normalize(normal.xz), 0.).xzy : normal;   // (wider there, as it is seen at a slant)
    transformed += way * (line > 3.5 ? .017 * (line - 4.) + .0032 * rough * (line - 4.) : line > 1.5 ? .017 * (line - 2.) + .0004 * rough : line < 0. ? (.017 + .008 * fine) * -line : (.017 + .0055 * rough * line * (1. - stays)) * line);   // (below 0: for something tiny, a thin line that squiggles more. 2 to 3: a line 0 to 1 thick that hardly squiggles. 4 to 5: the same for shoes, with a bit over half the usual squiggle)
    if (sole) transformed.y = max(transformed.y, -.0868);`);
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
const heart = (r, n = 20) => Array.from({ length: n }, (_, i) => { const a = -i / n * Math.PI * 2; return [r * Math.sin(a) ** 3, r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; });
const pad = (x, y, z) => { const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position, q = (v) => Math.sign(v) * Math.abs(v) ** .45; for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i)) * x, q(p.getY(i)) * y, q(p.getZ(i)) * z); return g; };   // a stuffed box, this far to each side
function cutout(points, deep) {
  const n = points.length, p = [], at = [];
  for (const z of [deep / 2, -deep / 2]) { for (const [x, y] of points) p.push(x, y, z); p.push(0, 0, z); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, b = n + 1; at.push(n, i, j, b + n, b + j, b + i, i, b + i, j, j, b + i, b + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// A print on the front of a loft: an outline laid on its surface at height `high`, standing `off` it.
function print(corners, rings, high, off, bulge = () => 0, mid = 0) {   // bulge: how much further out it is at x and y. mid: how far to the side its corners are measured from
  const points = corners.flatMap(([x, y], i) => { const [X, Y] = corners[(i + 1) % corners.length]; return [0, .25, .5, .75].map((k) => [x + (X - x) * k, y + (Y - y) * k]); });   // (closely spaced, or the cloth comes through between them)
  const n = points.length, p = [], nor = [], at = [];
  const lay = (x, y) => {
    let k = 0; while (k < rings.length - 2 && rings[k + 1][0] < y) k++;
    const f = (y - rings[k][0]) / (rings[k + 1][0] - rings[k][0]), rx = rings[k][1] * (1 - f) + rings[k + 1][1] * f, rz = rings[k][2] * (1 - f) + rings[k + 1][2] * f, c = Math.sqrt(1 - (x / rx) ** 2);
    p.push(x, y, rz * c + off + bulge(x, y)); const v = new THREE.Vector3(x / rx / rx, 0, c / rz).normalize(); nor.push(v.x, v.y, v.z);
  };
  const M = 10; lay(mid, high); for (let k = 1; k <= M; k++) for (const [x, y] of points) lay(mid + x * k / M, high + y * k / M);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; at.push(0, 1 + i, 1 + j); for (let q = 1; q < M * n - n + 1; q += n) at.push(q + i, q + n + i, q + j, q + j, q + n + i, q + n + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(at); return g;
}
const blob = (x, y, z, rx, ry = rx, rz = rx, tilt = 0) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z);
// a cap's bill, arched from side to side
const bill = () => { const g = new THREE.SphereGeometry(1, 28, 12).scale(.2, .0125, .155), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 1.75 * p.getX(i) ** 2); g.translate(0, .378, .25).computeVertexNormals(); return g; };
// the rest of the cap, its front edge raised to follow the bill's arch, so that there's only skin below
const aboveBill = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .02 && Math.hypot(p.getX(i), p.getZ(i)) > .1) p.setY(i, Math.max(p.getY(i), .358 - 1.75 * p.getX(i) ** 2)); g.computeVertexNormals(); return g; };
// shapes with their colours, as one mesh; with its outline, unless it's a mark drawn on something else
function part(list, outlined = true, tuck = .19, line = () => 1) {   // line: how thick the outline is at each height, from 0 to 1 (or below 0: see `fine`)
  const pos = [], nor = [], col = [], back = [], lines = [], c = new THREE.Color();
  for (const [geo, hex, own] of list) {   // own: how thick this shape's outline is, if it isn't as `line` says. Or a function: how thick at each place
    const g = geo.index ? geo.toNonIndexed() : geo, at = g.attributes.position, by = typeof hex === 'function'; if (!by) c.setHex(hex);   // (a function: the colour of a triangle, from its middle and its number)
    for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) { if (by && i % 3 === 0) c.setHex(hex((at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3, (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3, i / 3)); col.push(c.r, c.g, c.b); back.push(tuck); lines.push(typeof own === 'function' ? own(at.getX(i), at.getY(i), at.getZ(i), i) : own ?? line(at.getY(i))); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  g.setAttribute('tuck', new THREE.Float32BufferAttribute(back, 1)); g.setAttribute('stays', new THREE.Float32BufferAttribute(new Float32Array(back.length), 1)); g.setAttribute('line', new THREE.Float32BufferAttribute(lines, 1));
  const mesh = new THREE.Mesh(g, paint); mesh.castShadow = outlined; mesh.receiveShadow = true;
  if (outlined) mesh.add(new THREE.Mesh(g, ink));
  return mesh;
}
// Shapes for a part, with a thin and quiet outline round the small ones: strings, buttons, bows and so on.
const neat = (list) => list.map(([g, hex, own]) => { g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), across = s.toArray().sort((a, b) => a - b)[1]; return [g, hex, own ?? (across < .1 ? .36 : undefined)]; });
// The same for what's on the chest, with a line that hardly squiggles: with so many edges close together, it would be too busy.
const calm = (list) => neat(list).map(([g, hex, own]) => [g, hex, typeof own === 'function' || own <= 0 || own > 1 ? own : 2 + (own ?? 1)]);
// A button on the front of something: round, with four dots in the middle for the thread, in a lighter shade of its own colour (or a darker one, if it's nearly white).
function button(x, y, z, r, hex) {
  const c = new THREE.Color(hex), tint = c.getHSL({}).l > .8 ? c.multiplyScalar(.62).getHex() : c.lerp(new THREE.Color(WHITE), .42).getHex(), d = r * .27, at = (g, lift) => g.translate(x, y, z + lift);
  return [[at(blob(0, 0, 0, r * 1.2, r * 1.2, .004), 0), INK, 0], [at(blob(0, 0, 0, r, r, .0085), 0), hex, 0],   // (its outline is a disc behind it: the usual kind would be lost in the cloth)
    ...[[-d, -d], [d, -d], [-d, d], [d, d]].map(([a, b]) => [at(blob(a, b, 0, r * .125, r * .125, r * .1), .0085 * .925), tint, 0])];
}
// Sews a row of buttons on a shirt: each lies flat on the cloth, whichever way that slopes, at the cloth's own corner at its height, down the middle of the front (or the strip's, where the shirt laps over). Gives back what puts them there again once the cloth has moved.
function sew(geo, buttons) {
  const P = geo.attributes.position, N = geo.attributes.normal, p = buttons.geometry.attributes.position, n = buttons.geometry.attributes.normal, flat = p.array.slice(), facing = n.array.slice(), heights = buttons.userData.heights, each = p.count / heights.length;
  const v = new THREE.Vector3(), up = new THREE.Vector3(), here = new THREE.Vector3(), above = new THREE.Vector3(), below = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, 1), turn = new THREE.Quaternion();
  const under = heights.map((y) => { for (let i = P.count - 1; i >= 0; i--) if (Math.abs(P.getX(i)) < 1e-4 && P.getZ(i) > 0 && Math.abs(P.getY(i) - y) < 1e-4) return [i, P.getX(i), P.getY(i), P.getZ(i)]; });
  const middle = Array.from({ length: P.count }, (_, i) => i).filter((i) => Math.abs(P.getX(i)) < 1e-4 && P.getZ(i) > 0).map((i) => [i, P.getY(i), P.getZ(i)]);
  const next = under.map((spot) => spot && [1, -1].map((s) => middle.filter(([i, y]) => (y - spot[2]) * s > 1e-3 && geo.userData.lift?.[i] === geo.userData.lift?.[spot[0]]).sort((a, b) => Math.abs(a[1] - spot[2] - s * .0175) - Math.abs(b[1] - spot[2] - s * .0175) || b[2] - a[2])[0]?.[0] ?? spot[0]));   // the cloth's corners by its top and bottom edge
  const near = under.map((spot) => spot && middle.filter(([i, y]) => i !== spot[0] && Math.abs(y - spot[2]) < .019 && geo.userData.lift?.[i] === geo.userData.lift?.[spot[0]]).map(([i]) => i));   // and all those behind it
  const place = () => {
    under.forEach((spot, k) => {
      if (!spot) return; const [o, x, y, z] = spot; here.fromBufferAttribute(P, o); above.fromBufferAttribute(P, next[k][0]); below.fromBufferAttribute(P, next[k][1]);
      v.subVectors(above, below).normalize(); up.fromBufferAttribute(N, o); up.addScaledVector(v, -up.dot(v)).normalize(); turn.setFromUnitVectors(ahead, up);
      const out = Math.max(0, ...[above, below].map((e) => { const far = e.distanceTo(here); return far ? e.sub(here).dot(up) * Math.min(1, .0186 / far) : 0; }), ...near[k].map((i) => v.fromBufferAttribute(P, i).sub(here).dot(up)));   // (in a dip it rests on its edges, and never goes in where the cloth bulges)
      here.addScaledVector(up, out);
      for (let i = k * each; i < (k + 1) * each; i++) {
        v.set(flat[i * 3] - x, flat[i * 3 + 1] - y, flat[i * 3 + 2] - z).applyQuaternion(turn); p.setXYZ(i, v.x + here.x, v.y + here.y, v.z + here.z);
        v.fromArray(facing, i * 3).applyQuaternion(turn); n.setXYZ(i, v.x, v.y, v.z);
      }
    });
    p.needsUpdate = n.needsUpdate = true;
  };
  place(); return place;
}
// The hem of the shirt is loose cloth: drape() lifts it over whichever thigh is raised, front or back, so that a leg never comes through it.
// buttons: a row of them down the front, which goes along with it.
function cloth(geo, hex, tuck, buttons) {
  const { sewnFrom } = geo.userData, mesh = part([[geo, hex, sewnFrom && ((x, y, z, i) => i < sewnFrom ? 1 : 0)]], true, tuck),   // (what's laid on it has no outline of its own)
    P = geo.attributes.position, N = geo.attributes.normal, at = geo.index.array, rest = P.array.slice(), v = new THREE.Vector3(), { lift } = geo.userData;   // lift: how far each place is off the cloth, on what's laid on it
  const there = new THREE.Matrix4(), back = new THREE.Matrix4(), S = THREE.MathUtils.smoothstep;
  const place = buttons && sew(geo, buttons);
  function drape(chest, thighs) {
    P.array.set(rest);
    for (const thigh of thighs) {
      there.copy(thigh.matrix).invert().multiply(chest.matrix); back.copy(there).invert();
      for (let i = 0; i < P.count; i++) {
        const y = rest[i * 3 + 1], front = rest[i * 3 + 2], side = S(Math.abs(front), .015, .15); if (y > .16 || !side) continue;   // the sides hang as they are
        v.fromBufferAttribute(P, i).applyMatrix4(there);
        const reach = .075 + .08 * S(-v.y, -.02, .2);   // the thigh's thickness there, and a little air
        const skin = Math.sqrt(Math.max(0, reach * reach - v.x * v.x)) * S(-v.y, -.08, .03), off = lift?.[i] || 0, short = front > 0 ? skin + off - v.z : -skin - off - v.z;
        if (short * front <= 0) continue;
        v.z += short * side * (1 - S(y, .02, .16)); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal;
    at.forEach((from, i) => { p.setXYZ(i, P.getX(from), P.getY(from), P.getZ(from)); n.setXYZ(i, N.getX(from), N.getY(from), N.getZ(from)); });
    p.needsUpdate = n.needsUpdate = true;
    if (place) place();
  }
  return { mesh, drape };
}
// A long skirt, from the waist to the ankles. It opens out into soft folds towards the hem. drape() hangs it round both legs, all the way down: it's stretched over whatever
// sticks out furthest, and hangs from there. Cloth that's pushed out reaches less far down, so the hem rises there, and shows more of the shoes.
const LONG = [[-.65, .229, .219], [-.64, .243, .233], [-.58, .238, .228], [-.52, .23, .22], [-.44, .222, .212], [-.36, .214, .203], [-.28, .205, .193], [-.2, .195, .182], [-.12, .182, .169], [-.05, .167, .154], [.02, .154, .138], [.07, .143, .118]].flatMap((r, i, all) => all[i + 1] && i ? [r, r.map((n, k) => (n + all[i + 1][k]) / 2)] : [r]);
// The same with a ring at every edge of its stripes and halfway between: the hem's own, then STRIPES even bands, the lowest and every other one in the skirt's colour
const STRIPES = 11, STRIPED = [LONG[0], ...Array.from({ length: STRIPES * 2 + 1 }, (_, n) => { const y = THREE.MathUtils.lerp(LONG[1][0], LONG.at(-1)[0], n / STRIPES / 2); let i = 1; while (i < LONG.length - 2 && LONG[i + 1][0] < y) i++; return LONG[i].map((v, k) => THREE.MathUtils.mapLinear(y, LONG[i][0], LONG[i + 1][0], v, LONG[i + 1][k])); })];
function gown(hex, tuck, stripe) {   // stripe: the colour of stripes round it, if it has them
  const RINGS = stripe === undefined ? LONG : STRIPED, SIDES = 45, FOLDS = 9, geo = loft(RINGS, SIDES), S = THREE.MathUtils.smoothstep, P = geo.attributes.position, N = geo.attributes.normal, at = geo.index.array, rows = RINGS.length, TOP = RINGS[rows - 1], v = new THREE.Vector3();
  for (let i = 0; i < rows * SIDES; i++) { const y = P.getY(i), k = 1 + .08 * S(-y, .1, .68) * Math.cos((i % SIDES) / SIDES * FOLDS * Math.PI * 2 + 1.2); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  geo.computeVertexNormals();
  const dyed = (n) => stripe !== undefined && Math.floor(Math.max(0, Math.floor(n / 2 / SIDES) - 1) / 2) % 2 ? stripe : hex, mesh = part([[geo, (x, y, z, n) => y < -.16 && Math.cos((Math.floor(n / 2) % SIDES + .5) / SIDES * FOLDS * Math.PI * 2 + 1.2) < -.75 ? darker(dyed(n), .86) : dyed(n)]], true, tuck), rest = P.array.slice(), out = [];   // out: for each leg, how far it pushes the cloth forward (way: 1) or back (-1) at height y
  function drape(legs) {
    legs.forEach(({ s, thigh, shin, foot }, n) => {
      const spots = [], put = (r, ...on) => { for (const o of on) v.applyMatrix4(o.matrix); spots.push([v.y, v.z, r], [v.y + r * .75, v.z, r * .72]); };   // down the leg: [height, forward, how thick it is, with a little air], in the middle and nearer the top
      for (const k of [.3, .55, .8, 1]) { v.set(0, -THIGH * k, 0); put(.12, thigh); }
      for (const k of [.35, .7, 1]) { v.set(0, -SHIN * k, 0); put(.112, shin, thigh); }
      for (const z of [-.05, .06]) { v.set(0, 0, z); put(.078, foot, shin, thigh); }
      // the line of cloth pulled tight from the waist over all of those, as [height, how far out], from the top down
      const [ahead, behind] = [1, -1].map((way) => {
        const line = [[TOP[0], TOP[2]]];
        for (const [h, z, r] of spots) { const p = [Math.min(h, TOP[0] - .05), z * way + r]; line.push(p); }
        line.sort((a, b) => b[0] - a[0]); const tight = [];
        for (const p of line) { while (tight.length > 1) { const [a, b] = tight.slice(-2); if ((b[1] - a[1]) * (a[0] - p[0]) <= (p[1] - a[1]) * (a[0] - b[0])) tight.pop(); else break; } tight.push(p); }
        return tight;
      });
      out[n] = { s, push(way, y, rz) {
        const line = way > 0 ? ahead : behind; let far = rz;
        for (let i = 0; i < line.length; i++) { const [h, d] = line[i], next = line[i + 1]; if (y <= h) { far = Math.max(far, d - .22 * (h - y)); if (next && y >= next[0]) far = Math.max(far, d + (next[1] - d) * (h - y) / Math.max(1e-6, h - next[0])); } }
        return far - rz;
      } };
    });
    let low = 0;
    for (let j = 0; j < SIDES; j++) {
      let y = TOP[0], z0 = rest[((rows - 1) * SIDES + j) * 3 + 2];
      for (let i = rows - 1; i >= 0; i--) {
        const q = (i * SIDES + j) * 3, x = rest[q], z = rest[q + 2], a = Math.sin(j / SIDES * Math.PI * 2), way = a > 0 ? 1 : -1, was = q + SIDES * 3, first = i === rows - 1, down = first ? 0 : rest[was + 1] - rest[q + 1], flat = first ? 0 : rest[was + 2] - z; let to = z, at_ = y - down;
        for (let tries = first ? 0 : 4; tries; tries--) {   // (how far out it is depends on how low it hangs, and the other way round)
          let more = 0; for (const { s, push } of out) more = Math.max(more, push(way, at_, RINGS[i][2]) * (1 - .45 * S(-x * s, .02, .2)));
          to = z + way * more * Math.min(1, Math.abs(a) * 1.5) ** .7; at_ = (at_ + y - Math.sqrt(Math.max(.2 * down * down, down * down + flat * flat - (to - z0) ** 2))) / 2;
        }
        y = at_;
        P.setXYZ(q / 3, x, y, to); z0 = to; if (!i) low += y / SIDES;
      }
    }
    P.setY(rows * SIDES, low + .02);
    geo.computeVertexNormals();
    const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal;
    at.forEach((from, i) => { p.setXYZ(i, P.getX(from), P.getY(from), P.getZ(from)); n.setXYZ(i, N.getX(from), N.getY(from), N.getZ(from)); });
    p.needsUpdate = n.needsUpdate = true;
  }
  return { mesh, drape: (_, thighs, legs) => drape(legs) };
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
// A shape in a pair with a number, 0 to 1, is hair cut that close: the lower, the more of the scalp shows through; with 'flat' after it, it's stubble lying on the skin, with no outline, and with a function, that's how thick its outline is at each place. One in a pair with 'tie' is a hair tie, with 'line' an inked line, and with 'strand' a lock picked out in a shade of the hair's own colour.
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
    if (under && y > .315) p.push(...onHead(a, y, .012)); else p.push(r * Math.sin(a), y - (j ? 0 : .012 * part), -.018 + r * .97 * Math.cos(a));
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
// The afro's ball. Its edge follows a hairline on the head (as for `sleek`): level over the forehead, and down round the temples. From there it swells out to its full size.
const AFRO = [[0, .408], [.4, .404], [.62, .394], [.78, .38], [.9, .358], [1, .328], [1.1, .296], [1.22, .272], [1.4, .256], [1.7, .245], [2.1, .22], [Math.PI, .19]];
function globe(y0, z0, rx, ry, rz) {
  const sides = 96, rows = 26, p = [], at = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
    const a = j / sides * Math.PI * 2, low = along(AFRO, Math.min(a, Math.PI * 2 - a)), [hx, hy, hz] = onHead(a, low, i ? .012 : -.012);
    if (i < 2) { p.push(hx, hy, hz); } else {
      const t = (i - 1) / (rows - 1), flat = Math.hypot(hx, hz - z0), from = Math.atan2(hy - y0, flat), up = from + (Math.PI / 2 - from) * t ** 1.4, c = Math.cos(up), s = Math.sin(up), u = hx / flat, v = (hz - z0) / flat;
      const full = 1 / Math.hypot(u * c / rx, s / ry, v * c / rz), k = Math.min(1, t / .5), r = THREE.MathUtils.lerp(Math.hypot(flat, hy - y0), full, Math.sqrt(1 - (1 - k) ** 2)); p.push(u * c * r, y0 + s * r, z0 + v * c * r);
    }
    if (i < rows) { const q = i * sides + j, n = i * sides + (j + 1) % sides; at.push(q, n, q + sides, n, n + sides, q + sides); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
const combed = (...at) => [-1, 1].map((s) => [strand(at.map(([a, y]) => onHead(s * a, y, .029)), [.0005, .005, .0005]), 'strand']);
// A bunch on side s: the hair draws together off the head, through a round tie, and out into the tail.
function pigtail(s) {
  const at = (off) => new THREE.Vector3(...onHead(s * 1.95, .355, off)), root = at(-.01), tie = at(.062), way = tie.clone().sub(root).normalize(), out = (d) => tie.clone().addScaledVector(way, d).toArray();
  return [strand([root.toArray(), at(.03).toArray(), out(.01)], [.088, .06, .036]),
    [new THREE.TorusGeometry(.036, .025, 8, 18).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way)).translate(...tie.toArray()), 'tie'],
    strand([out(-.005), out(.075), [s * .385, .3, -.15], [s * .385, .13, -.145], [s * .325, -.075, -.115]], [.034, .084, .1, .074, 0])];
}
const CROPPED = [[0, .385], [.5, .38], [.8, .35], [1.0, .3], [1.12, .22], [1.25, .2], [1.36, .235], [1.6, .232], [1.78, .2], [1.92, .15], [2.1, .11], [2.5, .085], [Math.PI, .072]];   // a short back and sides
// A crew cut: the sides are stubble, a lighter shade lying flat on the skin, and the top is thicker: round at the back, level on top, and brushed forward to a short, choppy front that flicks up a little. NAP: where the sides become the top.
const NAP = [[0, .394], [.55, .388], [.8, .37], [1, .352], [1.4, .345], [2, .335], [2.6, .318], [Math.PI, .31]];
function crewcut(under) {
  const S = THREE.MathUtils.smoothstep, near = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), nap = (a) => along(NAP, near(a)), sides = 160, list = [];
  const sheet = (rows, place, close) => {
    const p = [], at = []; for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) { p.push(...place(i / rows, (j / sides * 2 - 1) * Math.PI)); if (i < rows) { const q = i * sides + j, n = i * sides + (j + 1) % sides; at.push(q, n, q + sides, n, n + sides, q + sides); } }
    if (close) { p.push(...close); for (let j = 0; j < sides; j++) at.push(rows * sides + j, rows * sides + (j + 1) % sides, (rows + 1) * sides); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
  };
  list.push([sheet(16, (v, a) => { const high = under ? .43 : nap(a) + .012, low = Math.min(along(CROPPED, near(a)), high - .001); return onHead(a, low + (high - low) * v, .0065); }), .5, 'flat']);
  if (under) return list;
  const fringe = (a) => .008 * (1 - S(near(a), .5, .8)) * (1 - Math.abs(Math.sin(3.4 * a + .5)));   // a few broad, blunt locks
  // from the hairline, out and up over the edge, then in to the middle, as [how far from the middle, how high]: at the back and sides, and in front
  const shape = (a) => {
    const f = 1 - S(near(a), .5, 1.25), low = nap(a) - fringe(a), at = (off) => { const q = onHead(a, low, off); return [Math.hypot(q[0], q[2]), q[1]]; }, chop = .006 * Math.sin(9 * a + 1), mix = (b, c) => [b[0] + (c[0] - b[0]) * f + chop, b[1] + (c[1] - b[1]) * f];
    return new THREE.CatmullRomCurve3([at(.008), mix([.192, .368], [.172, .434]), mix([.154, .436], [.18, .462]), mix([.08, .474], [.11, .473]), [0, .483]].map(([d, y]) => new THREE.Vector3(d, y, 0)), false, 'centripetal');
  };
  const round = new Map(), curve = (a) => { if (!round.has(a)) round.set(a, shape(a)); return round.get(a); };
  const top = sheet(20, (v, a) => { if (!v) return onHead(a, nap(a) - fringe(a), 0); const q = curve(a).getPoint((v * 20 - 1) / 20); return [q.x * Math.sin(a), q.y, q.x * Math.cos(a)]; }, [0, .483, 0]);
  // its outline fades out down the sides, where it runs into the shorter hair
  list.push([top, 1, (x, y, z) => Math.max(S(y, .37, .43), .6 * S(z, .08, .13))]);
  // and a swoosh across the front: three smooth locks, one tucked behind the next, from a part on one side to a flick on the other, all of it up off the forehead
  for (const at of [[[-.135, .42, .09], [-.075, .446, .138], [.02, .45, .161], [.105, .428, .143], [.17, .43, .095]], [[-.12, .432, .06], [-.05, .454, .115], [.045, .454, .138], [.13, .43, .11], [.186, .434, .064]], [[-.08, .446, -.02], [-.01, .462, .035], [.065, .46, .06], [.135, .434, .045], [.186, .442, .002]]]) list.push(strand(at, [.018, .032, .036, .028, 0]));
  const over = (x, z) => { const a = Math.atan2(x, z), c = shape(a), r = Math.hypot(x, z); let lo = .5, hi = 1; for (let i = 0; i < 16; i++) { const k = (lo + hi) / 2; if (c.getPoint(k).x > r) lo = k; else hi = k; } return [x, c.getPoint(lo).y + .003, z]; };
  for (const [x0, z0, x1, z1] of [[-.1, -.09, -.105, .01], [.0, -.12, -.01, -.02], [.09, -.12, .105, -.03]]) list.push([strand([0, .33, .67, 1].map((k) => over(x0 + (x1 - x0) * k + .006 * Math.sin(k * 3), z0 + (z1 - z0) * k)), [.0005, .005, .005, .0005]), 'strand']);
  return list;
}
export const HAIR = {
  curls: { name: 'Curls', only: 'male', build: (under) => puffs([[.2, .185, 5, .62, 2.52, .085], ...(under ? [[.27, .205, 9, -.12, 3.26, .075]] : [[.32, .185, 9, -.35, 3.49, .09], [.42, .13, 8, 0, 5.5, .095], [.48, .02, 1, 0, 0, .11]])]) },
  flat: { name: 'Flat Top', only: 'male', build: (under) => under ? [[scalp(), .72]] : [loft([[.295, .186, .186], [.322, .2022, .2022], [.56, .236, .223, -.01], [.585, .214, .2, -.012]], 18)] },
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
  // Short on top, and shorter still at the sides
  crew: { name: 'Crew Cut', build: crewcut },
  // bald on top, with a thick band from ear to ear round the back
  horseshoe: { name: 'Horseshoe', only: 'male', build: (under) => {
    const N = 48, M = 10, from = 1.12, p = [], at = [], S = THREE.MathUtils.smoothstep;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const a = from + (Math.PI * 2 - 2 * from) * i / N, u = Math.min(a, Math.PI * 2 - a), low = u < 1.3 ? .2 : along(CROPPED, u), high = .29 + .05 * S(u, from, 1.7) + (under ? .05 : -.035 * S(u, 2.1, Math.PI)), ends = Math.sqrt(S(u, from - .001, from + .22));
      p.push(...onHead(a, low + (high - low) * j / M, -.012 + (under ? .045 : .06) * ends * Math.sqrt(Math.sin(Math.PI * j / M)) * (1 + .1 * Math.sin(a * 11))));
      if (i < N && j < M) { const q = i * (M + 1) + j, n = q + M + 1; at.push(q, n, q + 1, n, n + 1, q + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return [g];
  } },
  pigtails: { name: 'Pigtails', band: true, only: 'female', straight: true, build: () => [sleek(PULLED, .027), ...parting(), ...pigtail(-1), ...pigtail(1), [strand([.425, .4, .36, .32, .26, .2, .14, .09].map((y) => onHead(Math.PI, y, .03)), [.0005, .0055, .0005]), 'strand'],   // parted down the back
    ...combed([2.85, .2], [2.6, .29], [2.35, .335]), ...combed([2.4, .13], [2.25, .21], [2.1, .28])] },
  ponytail: { name: 'Ponytail', band: true, only: 'female', straight: true, build: () => {   // pulled back tight, with lines where it's combed, into a tail on the back of the head
    return [sleek(TEMPLE, .027, 140, .11, .045), ...combed([.95, .36], [1.7, .35], [2.6, .385]), ...combed([.6, .41], [1.5, .415], [2.5, .412]), ...combed([2.1, .16], [2.35, .26], [2.8, .355]), ...combed([2.75, .12], [2.85, .22], [2.98, .33]),
      [blob(0, .368, -.196, .054, .054, .034), 'tie'],
      // full in the middle, then both edges sweep in to meet at one clean point
      strand([[0, .368, -.19], [0, .384, -.275], [0, .318, -.36], [0, .175, -.392], [0, .045, -.378], [0, -.045, -.332]], [.036, .046, .062, .079, .092, .101, .107, .11, .11, .107, .101, .092, .08, .065, .046, .024, 0])];
  } },
  // parted to one side, tied at the nape, the tail fanning out to a wide, rounded end
  lowtail: { name: 'Low Ponytail', band: true, only: 'female', straight: true, build: () => {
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
  afro: { name: 'Afro', build: (under) => under ? [scalp()] : [globe(.45, -.1, .355, .3, .3), blob(.066, .487, .146, .058), blob(0, .27, -.13, .25, .2, .18), ...Array.from({ length: 70 }, (_, i) => {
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
  // big loose curls, falling to either side of a middle part, down to the shoulders and clear of the face
  ringlets: { name: 'Curls', only: 'female', long: true, straight: true, build: () => [sleek(PULLED, .03, 140, .11, .045), blob(0, .12, -.13, .2, .2, .1),
    ...[-1, 1].flatMap((s) => [blob(s * .084, .466, .03, .088, .08, .092, s * -.3), blob(s * .08, .468, -.075, .088, .08, .09, s * -.3), blob(s * .062, .428, .134, .068, .044, .05, s * -.5)]),
    ...puffs([[.445, .15, 9, -.95, 4.09, .088], [.36, .215, 9, -.55, 3.69, .088], [.26, .245, 8, -.22, 3.36, .092], [.155, .255, 8, -.12, 3.26, .094], [.05, .26, 8, -.1, 3.24, .094], [-.05, .25, 7, -.02, 3.16, .092], [-.125, .215, 6, .15, 2.99, .078]])] },
  // an old lady's: full and soft, rolled back off the forehead, with a round bun on top at the back. band: it has a hair tie
  bun: { name: 'Bun', band: true, only: 'female', straight: true, build: () => [sleek(TEMPLE, .044, 140, .11, .045), ...[-1, 0, 1].map((s) => blob(s * .105, .425 - .022 * Math.abs(s), .1 - .035 * Math.abs(s), .085, .05, .06, s * -.35)),
    blob(0, .455, -.125, .075, .05, .07), blob(0, .535, -.145, .118, .098, .112), [new THREE.TorusGeometry(.088, .03, 8, 24).rotateX(Math.PI / 2 - .3).translate(0, .474, -.132), 'tie'],
    [strand([[-.085, .545, -.055], [-.02, .6, -.055], [.06, .585, -.06]], [.0005, .006, .0005]), 'strand'], [strand([[-.05, .5, -.035], [.03, .535, -.03], [.092, .53, -.065]], [.0005, .006, .0005]), 'strand'], [strand([[-.09, .54, -.21], [0, .6, -.23], [.08, .555, -.22]], [.0005, .006, .0005]), 'strand'],
    ...combed([.95, .36], [1.7, .35], [2.6, .385]).map(([g, k]) => [g.scale(1.06, 1, 1.06), k])] },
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
const frown = (r, wide, x, y) => new THREE.TorusGeometry(r, .0115, 6, 14, wide).rotateZ((Math.PI - wide) / 2).translate(x, y - r, .188);
// an open mouth lying on the face, a half circle, nearly flat along the top: half as wide as `wide`, with the heights of its upper and lower edges. soft: how much its corners are rounded. (It curves up a little towards its ends.)
// out: how far it stands off the skin. deep: how far down from the upper edge it goes at most, and round: how far its middle bulges out, both for the teeth, whose lower corners are rounded right up to the upper ones
const halfMoon = (wide, upper, lower, soft, out, deep = 1, round = 0) => {
  const g = new THREE.PlaneGeometry(2, 1, 28, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.sin(p.getX(i) * Math.PI / 2), v = Math.sin(p.getY(i) * Math.PI), k = (v + 1) / 2, turn = Math.max(0, Math.abs(u) * wide - wide + soft) / soft, side = upper - soft, level = .008 * u * u, top = level + side + soft * Math.sqrt(1 - Math.min(1, turn * turn)), under = deep - soft, curl = Math.min(1, Math.max(0, Math.abs(u) * wide - wide + under * 1.2) / under / 1.2), low = Math.min(top, Math.max(level + upper - deep + under * (1 - Math.sqrt(1 - curl * curl)), level * .5 + side - (side - lower) * Math.sqrt(1 - u * u))), y = low + (top - low) * k, x = u * wide;
    const n = HEAD.findIndex((r) => r[0] > y), [a, b] = [HEAD[n - 1], HEAD[n]], s = (y - a[0]) / (b[0] - a[0]), at = (j) => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * s;
    p.setXYZ(i, x, y, at(3) + at(2) * Math.sqrt(1 - (x / at(1)) ** 2) + out + round * Math.sqrt(Math.max(0, (1 - v * v) * (1 - u ** 6))));
  }
  g.computeVertexNormals(); return g;
};
// brow: how the eyebrows slope. lift: how much higher they are than usual, his or her right one first. mouth: its shapes, with their colours
export const FACES = {
  smile: { name: 'Smile', brow: .04, mouth: () => [[smile(.075, 1.5, .012, .062, .16), INK]] },
  calm: { name: 'Calm', brow: -.1, mouth: () => [[blob(0, .066, .188, .035, .01, .013), INK]] },
  grin: { name: 'Big Grin', brow: -.08, mouth: () => [[halfMoon(.082, .082, .016, .012, .006), INK], [halfMoon(.078, .084, .02, .008, .008, .028, .009), WHITE]] },
  what: { name: 'What', brow: -.08, mouth: () => [[blob(0, .07, .176, .08, .042, .024), INK], [blob(0, .086, .186, .064, .016, .02), WHITE]] },
  tough: { name: 'Tough', brow: .38, mouth: () => [[blob(0, .062, .188, .05, .011, .013, -.12), INK]] },
  smirk: { name: 'Smirk', brow: .1, lift: [-.004, .032], mouth: () => [[smile(.068, 1.35, .034, .058, .42), INK]] },
  surprised: { name: 'Surprised', brow: -.1, lift: [.036, .036], mouth: () => [[blob(0, .058, .182, .032, .042, .02), INK], [blob(0, .036, .194, .018, .012, .01), 0xf2607a]] },
  worried: { name: 'Worried', brow: -.42, lift: [.008, .008], mouth: () => [[strand([[-.062, .054, .184], [-.034, .07, .192], [-.008, .054, .196], [.022, .07, .194], [.054, .056, .186]], [.009, .0115, .0115, .0115, .009]), INK]] },
  sad: { name: 'Sad', brow: -.46, mouth: () => [[frown(.06, 1.7, 0, .078), INK]] },
  angry: { name: 'Angry', brow: .52, lift: [-.018, -.018], mouth: () => [[frown(.085, 1.3, 0, .076), INK]] },
  bored: { name: 'Bored', brow: .02, lift: [-.014, -.014], mouth: () => [[strand([[-.056, .058, .186], [0, .06, .196], [.056, .058, .186]], [.009, .011, .009]), INK]] },
};
// tall, wide: the eyes' size. lid: how much of the eye the eyelid covers, 0 to 1. tilt: how far the outer corners are turned up, or down if it's below 0. point: how pointed the corners are, 0 to 1. iris: the size of the coloured part
export const EYES = {
  easy: { name: 'Relaxed', tall: .88, wide: 1, lid: .34 },
  round: { name: 'Round', tall: 1, wide: 1, lid: 0 },
  sleepy: { name: 'Sleepy', tall: .85, wide: 1, lid: .56 },
  narrow: { name: 'Narrow', tall: .56, wide: 1.15, lid: .2 },
  almond: { name: 'Almond', tall: .8, wide: 1.24, lid: .2, tilt: .24, point: .62 },
  droopy: { name: 'Droopy', tall: .86, wide: 1.16, lid: .36, tilt: -.34, point: .25 },
  big: { name: 'Big', tall: 1.24, wide: 1.24, lid: 0, iris: .8 },
};
// A nose in one piece with its bridge, smoothly through these rings, from the bottom up. drop: how much lower its tip is than where it meets the face
function bridged(rings, drop) {
  const a = new THREE.CatmullRomCurve3(rings.map(([y, x, z]) => new THREE.Vector3(y, x, z))), b = new THREE.CatmullRomCurve3(rings.map(([y, , , c]) => new THREE.Vector3(y, c, 0))), N = 18;
  const g = loft(Array.from({ length: N + 1 }, (_, i) => { const p = a.getPoint(i / N); return [p.x, Math.max(.004, p.y), Math.max(.004, p.z), b.getPoint(i / N).y]; }), 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - drop * THREE.MathUtils.clamp((p.getZ(i) - .2) / .07, 0, 1) * THREE.MathUtils.smoothstep(-p.getY(i), -.23, -.15));
  g.computeVertexNormals(); return g;
}
// under: where a ring through the nose hangs from, as height and forward
export const NOSES = {
  round: { name: 'Round', under: [.118, .25], build: () => [blob(0, .15, .225, .043, .038, .045)] },
  button: { name: 'Button', under: [.13, .222], build: () => [blob(0, .152, .212, .028, .025, .028)] },
  big: { name: 'Big', under: [.1, .262], build: () => [blob(0, .15, .232, .064, .054, .066)] },
  wide: { name: 'Wide', under: [.116, .235], build: () => [blob(0, .15, .216, .042, .036, .042), blob(-.044, .14, .206, .034, .026, .03), blob(.044, .14, .206, .034, .026, .03)] },
  long: { name: 'Long', under: [.112, .29], build: () => [loft([[-.03, .034, .03], [.0, .038, .034], [.09, .024, .022], [.12, .012, .012]]).rotateX(-.55).translate(0, .148, .262), blob(0, .142, .268, .042, .034, .042)] },
  pointy: { name: 'Pointy', under: [.13, .235], build: () => [new THREE.ConeGeometry(.04, .14, 12).rotateX(Math.PI / 2 + .12).translate(0, .15, .252)] },
  hooked: { name: 'Hooked', under: [.108, .25], build: () => [bridged([[.12, .01, .014, .236], [.127, .029, .038, .226], [.144, .041, .055, .213], [.168, .033, .063, .213], [.198, .027, .066, .21], [.226, .022, .048, .202], [.262, .012, .016, .19]], .022)] },
  upturned: { name: 'Upturned', under: [.126, .238], build: () => [bridged([[.122, .01, .014, .212], [.128, .03, .036, .208], [.146, .038, .056, .206], [.168, .031, .056, .206], [.19, .02, .032, .2], [.235, .011, .015, .19]], -.016)] },
  straight: { name: 'Straight', under: [.106, .244], build: () => [bridged([[.108, .012, .016, .224], [.114, .038, .04, .216], [.134, .049, .054, .21], [.158, .036, .05, .209], [.2, .025, .036, .202], [.24, .021, .024, .196], [.27, .012, .012, .188]], .004)] },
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
  chevron: { name: 'Chevron', only: 'male', build: () => [-1, 1].map((s) => blob(s * .034, .1, .2, .054, .028, .026, s * -.42)) },
  walrus: { name: 'Walrus', only: 'male', build: () => [blob(0, .1, .205, .04, .03, .03), ...[-1, 1].flatMap((s) => [blob(s * .04, .096, .202, .046, .036, .034, s * -.35), blob(s * .078, .078, .188, .036, .036, .03, s * -.75), blob(s * .1, .052, .17, .02, .034, .022, s * .2)])] },
  pencil: { name: 'Pencil', only: 'male', build: () => [-1, 1].map((s) => strand([[s * .008, .1, .208], [s * .04, .1, .203], [s * .085, .084, .186]], [.0075, .009, 0])) },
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
// shape: moves a point of the lens. drawn: instead of all that, the outline by hand, as points anticlockwise from the outer side: x and y of the lens, then of the frame's outer edge. metal: the frame below the brow is thin metal. hinge: how high up the arms are fixed. wire: all of thin metal, with a second bar over the nose (and `drawn` is then only the lens). nearer: how much closer together the two lenses are than usual, each
export const GLASSES = {
  none: { name: 'None' },
  round: { name: 'Round', w: .067, h: .067, n: 2, thick: () => .0085 },
  oval: { name: 'Oval', w: .07, h: .046, n: 2, thick: () => .0085 },
  rectangle: { name: 'Rectangle', w: .071, h: .042, n: 8, thick: () => .01 },
  square: { name: 'Square', w: .064, h: .062, n: 7, thick: () => .0115 },
  oversized: { name: 'Oversized', w: .086, h: .081, n: 2.7, thick: () => .0115 },
  cateye: { name: 'Cat-Eye', only: 'female', w: .069, hinge: .05, drawn: [   // swept up and out to a point, heavy along the top and round below
    [.071, .01, .081, .014], [.08, .046, .108, .074], [.052, .047, .062, .069], [.012, .041, .012, .055], [-.03, .034, -.031, .046], [-.058, .024, -.064, .034],
    [-.067, .002, -.077, .004], [-.058, -.026, -.066, -.031], [-.033, -.046, -.037, -.055], [.002, -.052, .003, -.062], [.036, -.043, .041, -.053], [.059, -.021, .068, -.027]] },
  browline: { name: 'Browline', w: .067, h: .056, n: 2.8, metal: true, thick: (u, v) => v > .3 ? .021 : .006, shape: (x, y, u, v) => [x * (1 + .05 * v), y], hinge: .045, arm: .01 },
  wayfarer: { name: 'Trapezoidal', w: .073, hinge: .042, arm: .0125, drawn: [   // heavy along the top, out to a corner at each side, and narrower below
    [.068, .01, .082, .015], [.071, .036, .096, .054], [.03, .041, .034, .062], [-.03, .037, -.032, .055], [-.062, .029, -.075, .042],
    [-.062, .002, -.074, .002], [-.05, -.036, -.058, -.045], [-.012, -.049, -.013, -.06], [.034, -.046, .038, -.057], [.059, -.022, .07, -.028]] },
  aviator: { name: 'Aviators', w: .076, hinge: .03, arm: .0062, wire: true, nearer: .01, thick: () => .0062, drawn: [   // thin metal round a teardrop, with a bar across the top
    [.076, .006], [.068, .038], [.032, .05], [-.02, .049], [-.056, .036], [-.064, .01], [-.05, -.026], [-.016, -.056], [.03, -.064], [.062, -.038]] },
};
// Whether a look's glasses have tinted lenses: they're clear unless its `tinted` says so.
export const shaded = (look) => !!look.tinted;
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
// A flat piece within these points, on side s: a lens, which bulges by this much in the middle, or a glint on one.
function pane(points, s, z, bulge = 0) {
  const n = points.length, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, z + bulge, ...points.flatMap(([x, y]) => [s * x, y, z])], 3));
  if (!bulge) { g.attributes.position.setXYZ(0, (points[0][0] + points[2][0]) / 2, (points[0][1] + points[2][1]) / 2, z); }
  g.setIndex(points.flatMap((_, i) => { const a = i + 1, b = (i + 1) % n + 1; return s > 0 ? [0, a, b] : [0, b, a]; })); g.computeVertexNormals(); return g;
}
// A whole pair, in this colour. lens: the colour of tinted lenses, if they are. eye: where the left eye is. ear: where the arms end, on the side of the head by the top of the ear (or, under long hair, sooner and further in)
function spectacles({ w, h, n, thick, shape = (x, y) => [x, y], drawn, metal, hinge = .016, arm = .0085, wire, nearer = 0 }, colour, eye, ear, lens) {
  const N = 56, bow = (c) => Math.sign(c) * Math.abs(c) ** (2 / n), through = (k) => new THREE.CatmullRomCurve3(drawn.map((p) => new THREE.Vector3(p[k], p[k + 1], 0)), true, 'catmullrom', .5), curves = drawn && (wire ? [through(0)] : [through(0), through(2)]);
  const points = drawn ? Array.from({ length: 72 }, (_, i) => { const [p, q] = curves.map((c) => c.getPoint(i / 72)); return q ? [p.x, p.y, 0, 0, [q.x, q.y]] : [p.x, p.y, 0, 0]; }) : Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, u = bow(Math.cos(a)), v = bow(Math.sin(a)); return [...shape(w * u, h * v, u, v), u, v]; });
  const x = Math.max(eye[0] + .003, w * 1.05 + .017) - nearer, [, y] = eye, z = eye[2] + .053, SILVER = 0xc9cfe2, list = [], put = (g, hex = colour) => list.push([g, hex]);
  const outer = Math.max(...points.map((p) => p[0])), inner = Math.min(...points.map((p) => Math.abs(p[1] - .016) < .02 ? p[0] : 0));
  for (const s of [-1, 1]) {
    const move = (g) => g.translate(s * x, y, z);
    if (metal) { put(move(rim(points, () => .006, .005, s)), SILVER); put(move(rim(points.filter((p) => p[3] > .3), thick, .0105, s, true))); }
    else put(move(rim(points, thick, wire ? .005 : .0085, s)));
    if (lens !== undefined) { const shine = new THREE.Color(lens).lerp(new THREE.Color(0xe8dcff), .36).getHex(), k = w / .08, l = h ? Math.min(1, h / .06) : .85; list.push([move(pane(points, s, .001, .008)), lens, 0]); for (const [at, wide] of [[-.026, .011], [-.004, .005]]) list.push([move(pane([[at - wide - .016, -.026], [at + wide - .016, -.026], [at + wide + .016, .026], [at - wide + .016, .026]].map(([a, b]) => [a * k, b * l]), 1, .0105)), shine, 0]); }
    put(strand([[s * (x + outer), y + hinge, z - .002], [s * (x + outer + .012), y + hinge, z - .024], [s * (ear[0] * .55 + (x + outer) * .45 + .012), y + hinge * .6, z * .5], [s * ear[0], ear[1], ear[2]]], [arm, arm, arm * .9, arm * .8]));
  }
  const gap = x + inner; put(strand([[-gap - .003, y + .012, z], [0, y + .023, z + .004], [gap + .003, y + .012, z]], wire ? [.005, .005, .005] : [.0075, .0065, .0075]), metal ? SILVER : colour);
  if (wire) put(strand([[-x + .03, y + .051, z], [0, y + .055, z + .004], [x - .03, y + .051, z]], [.005, .005, .005]));
  return list;
}

// ---- accessories ----
// For NPCs, for now. In the NPC Designer: those in HATS and EXTRAS, below.
// on: the joint it goes on. Any number can be worn at once, but only one hat
// Hats cover any hair: whatever's above a hat's edge is pressed in under it, and from there down it widens out again to its own shape. edge(x, z): how low the hat comes there; room: the rings of its inside.
function hatHair(g, { edge, room }) {
  let p = [...g.attributes.position.array], n = [...g.attributes.normal.array], at = g.index ? [...g.index.array] : Array.from({ length: p.length / 3 }, (_, i) => i);
  for (let pass = 0; pass < 3; pass++) {   // long triangles are cut up first, or they'd reach straight through the hat
    const mids = new Map(), next = [];
    const mid = (a, b) => { const key = a < b ? a + '_' + b : b + '_' + a; if (!mids.has(key)) { const far = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); if (far < .035 || Math.max(p[a * 3 + 1], p[b * 3 + 1]) < .2) mids.set(key, -1); else { mids.set(key, p.length / 3); for (let k = 0; k < 3; k++) { p.push((p[a * 3 + k] + p[b * 3 + k]) / 2); n.push((n[a * 3 + k] + n[b * 3 + k]) / 2); } } } return mids.get(key); };
    for (let i = 0; i < at.length; i += 3) {
      let [a, b, c] = at.slice(i, i + 3), ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); const cuts = (ab >= 0) + (bc >= 0) + (ca >= 0);
      if (!cuts) next.push(a, b, c); else if (cuts === 3) next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else { while (cuts === 1 ? ab < 0 : ca >= 0) [a, b, c, ab, bc, ca] = [b, c, a, bc, ca, ab]; if (cuts === 1) next.push(a, ab, c, ab, b, c); else next.push(a, ab, c, ab, bc, c, ab, b, bc); }
    }
    at = next;
  }
  const top = room.at(-1)[0] - .025, inked = [];   // inked: no outline inside the hat, or it'd poke through
  for (let i = 0; i < p.length; i += 3) {
    const low = edge(p[i], p[i + 2]), y = Math.min(p[i + 1], top), h = Math.max(y, room[0][0]); let j = 0; while (j < room.length - 2 && room[j + 1][0] < h) j++;
    const [rx, rz, cz] = [1, 2, 3].map((k) => THREE.MathUtils.mapLinear(h, room[j][0], room[j + 1][0], room[j][k], room[j + 1][k])), out = Math.hypot(p[i] / rx, (p[i + 2] - cz) / rz), skin = y < .43 ? onHead(Math.atan2(p[i], p[i + 2]), y, .0075) : [0, 0, 0], least = Math.min(.975, Math.hypot(skin[0] / rx, (skin[2] - cz) / rz)), most = Math.max(least, .89 + 9 * Math.max(0, low - .012 - y));   // (never in under the skin)
    inked.push(1 - THREE.MathUtils.smoothstep(y, low - .022, low - .004)); p[i + 1] = y; if (out > most) { p[i] *= most / out; p[i + 2] = cz + (p[i + 2] - cz) * most / out; }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); g.setIndex(at); g.userData.inked = (x, y, z, i) => inked[at[i]];
}
const knot = (at, hex, under, low = 0) => [under ? loft([[.35, .011, .008, .026], [.356, .017, .014, .023], [.385, .025, .015, .016], [.412, .031, .012, .008], [.436, .032, .009, .003], [.442, .026, .006, 0]].map(([y, w, d, z]) => [y - low, w, d, at(y - low) + z]), 16) : loft([[.35, .012, .01], [.355, .019, .015], [.398, .034, .019], [.408, .034, .018], [.412, .026, .012]], 16).translate(0, 0, at(.38) + .013), hex, .7];   // a tie's: narrow below, wide above. under: up under a collar, whose two sides cover its top corners. low: how much lower that collar is than most
// Something knitted in thick ribs, through rings as a loft is: each stands up to `high` out from them, with a darker groove on either side, and they close up towards the top
const RIBS = 26, ribbed = (rings, hex, high) => {
  const EACH = 6, sides = RIBS * EACH, g = loft(rings, sides), p = g.attributes.position, groove = darker(hex, .62), widest = Math.max(...rings.map((r) => r[1]));
  rings.forEach(([, rx, rz, cz], i) => { for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, out = high * Math.min(1, rx / widest * 1.15) ** 1.5 * Math.abs(Math.sin(j / EACH * Math.PI)) ** .6, k = i * sides + j; p.setX(k, p.getX(k) + Math.cos(a) * out); p.setZ(k, p.getZ(k) + Math.sin(a) * out); } });
  g.computeVertexNormals();
  return [g, (x, y, z, n) => { const j = Math.floor(n / 2) % EACH; return n < (rings.length - 1) * sides * 2 && (j === 0 || j === EACH - 1) ? groove : hex; }];
};
// ---- varsity letters ----
// Chunky block capitals with slabs on their ends and cut-off corners, each 6 high: as shapes with no dents in them, lying edge to edge or over one another
const T = 1.3, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], post = (x, y0 = 0, y1 = 6) => box(x, y0, x + T, y1), slab = (x, y, more = .5) => box(x - more, y, x + T + more, y + .85), HIGH = 5.15;
// some sides (t, r, b, l) of a box with cut-off corners. ends: where a side stops short, as [from, to]
const bend8 = (x0, y0, x1, y1, sides, ends = {}) => {
  const K = T + .4, c = 1.05, has = (s) => sides.includes(s), [l0, l1] = ends.l || [y0, y1], [r0, r1] = ends.r || [y0, y1], out = [], X = (s, d) => s ? x1 - d : x0 + d, Y = (s, d) => s ? y1 - d : y0 + d;
  const joined = { '00': has('b') && has('l') && l0 <= y0, '10': has('b') && has('r') && r0 <= y0, '01': has('t') && has('l') && l1 >= y1, '11': has('t') && has('r') && r1 >= y1 };
  for (const [k, on] of Object.entries(joined)) if (on) { const a = +k[0], b = +k[1]; out.push([[X(a, 0), Y(b, c)], [X(a, c), Y(b, 0)], [X(a, K), Y(b, 0)], [X(a, K), Y(b, T)], [X(a, T), Y(b, K)], [X(a, 0), Y(b, K)]]); }
  if (has('l')) out.push(box(x0, joined['00'] ? y0 + K : l0, x0 + T, joined['01'] ? y1 - K : l1)); if (has('r')) out.push(box(x1 - T, joined['10'] ? y0 + K : r0, x1, joined['11'] ? y1 - K : r1));
  if (has('b')) out.push(box(joined['00'] ? x0 + K : x0, y0, joined['10'] ? x1 - K : x1, y0 + T)); if (has('t')) out.push(box(joined['01'] ? x0 + K : x0, y1 - T, joined['11'] ? x1 - K : x1, y1));
  return out;
};
const flip = (w, list) => list.map((q) => q.map(([x, y]) => [w - x, y])), twice = (w, list) => [...list, ...flip(w, list)];
export const LETTERS = {   // each: how wide it is, and its shapes
  A: [5.2, [...bend8(.5, 0, 4.7, 6, 'ltr'), box(1, 1.75, 4.2, 2.95), slab(.5, 0, .45), slab(3.4, 0, .45)]],
  B: [5, [...bend8(.6, 2.35, 4.75, 6, 'trb'), ...bend8(.6, 0, 5, 3.65, 'trb'), post(.6), box(0, 0, 1, T), box(0, 6 - T, 1, 6)]],
  C: [5, [...bend8(0, 0, 5, 6, 'tlb'), ...bend8(0, 0, 5, 6, 'tr', { r: [3.9, 6] }), ...bend8(0, 0, 5, 6, 'br', { r: [0, 2.1] })]],
  D: [5, [...bend8(0, 0, 5, 6, 'trb'), post(.6)]],
  E: [4.9, [post(.6), box(0, 0, 4.9, T), box(0, 6 - T, 4.8, 6), box(1, 2.4, 3.3, 3.6), box(2.9, 1.95, 3.7, 4.05), box(4, 0, 4.9, 2.1), box(3.9, 4, 4.8, 6)]],
  F: [4.8, [post(.6), slab(.6, 0, .6), box(0, 6 - T, 4.8, 6), box(1, 2.3, 3.3, 3.5), box(2.9, 1.85, 3.7, 3.95), box(3.9, 3.9, 4.8, 6)]],
  G: [5.2, [...bend8(0, 0, 5, 6, 'tlb'), ...bend8(0, 0, 5, 6, 'tr', { r: [4.1, 6] }), ...bend8(0, 0, 5, 6, 'br', { r: [0, 2.9] }), box(2.7, 1.9, 5.2, 3.05)]],
  H: [5.2, [...twice(5.2, [post(.45), slab(.45, 0, .45), slab(.45, HIGH, .45)]), box(1, 2.4, 4.2, 3.6)]],
  I: [2.9, [post(.8), slab(.8, 0, .8), slab(.8, HIGH, .8)]],
  J: [4.7, [...bend8(0, 0, 4, 6, 'lbr', { l: [0, 2.4] }), slab(2.7, HIGH, .7)]],
  K: [5.3, [post(.5), slab(.5, 0, .5), slab(.5, HIGH, .5), [[1.6, 2], [3, 3.3], [4.9, 5.6], [3.2, 5.6], [1.6, 3.7]], [[2, 3.1], [3.5, .4], [5.1, .4], [3.1, 3.9]], box(2.9, HIGH, 5.2, 6), box(3, 0, 5.3, .85)]],
  L: [4.8, [post(.6), slab(.6, HIGH, .6), box(0, 0, 4.8, T), box(3.9, 0, 4.8, 2.3)]],
  M: [6.4, twice(6.4, [post(.45), slab(.45, 0, .45), box(0, HIGH, 1.75, 6), [[.5, 6], [1.9, 6], [3.85, 2.3], [3.2, 1.5], [2.55, 2.3]]])],
  N: [5.5, [post(.45), post(3.75), slab(.45, 0, .45), slab(3.75, HIGH, .45), box(0, HIGH, 1.75, 6), [[.45, 6], [1.9, 6], [5.05, 0], [3.6, 0]]]],
  O: [5, bend8(0, 0, 5, 6, 'trbl')],
  P: [4.9, [...bend8(.6, 2, 4.9, 6, 'trb'), box(0, 6 - T, 1, 6), post(.6), slab(.6, 0, .6)]],
  Q: [5.2, [...bend8(0, 0, 5, 6, 'trbl'), [[2.3, 2.2], [4.3, 0], [5.3, .5], [3.3, 2.8]]]],
  R: [5.3, [...bend8(.6, 2.3, 4.9, 6, 'trb'), box(0, 6 - T, 1, 6), post(.6), slab(.6, 0, .6), [[2.3, 2.8], [3.5, .3], [5, .3], [3.8, 2.8]], box(3.1, 0, 5.3, .85)]],
  S: [5, [...bend8(0, 2.35, 5, 6, 'tlb'), ...bend8(0, 2.35, 5, 6, 'tr', { r: [4.2, 6] }), ...bend8(0, 0, 5, 3.65, 'trb'), ...bend8(0, 0, 5, 3.65, 'bl', { l: [0, 1.8] })]],
  T: [5, [box(0, 6 - T, 5, 6), post(1.85), slab(1.85, 0, .6), ...twice(5, [box(0, 3.9, .9, 6)])]],
  U: [5.2, [...bend8(.45, 0, 4.75, 6, 'lbr'), ...twice(5.2, [slab(.45, HIGH, .45)])]],
  V: [5.4, twice(5.4, [[[.4, 6], [1.85, 6], [3.3, 0], [2.1, 0]], box(0, HIGH, 2.3, 6)])],
  W: [7.2, twice(7.2, [[[.4, 6], [1.8, 6], [2.9, 0], [1.6, 0]], [[1.6, 0], [2.9, 0], [4.15, 4.8], [3.05, 4.8]], box(0, HIGH, 2.25, 6)])],
  X: [5.4, twice(5.4, [[[.4, 6], [2, 6], [5, 0], [3.4, 0]], box(0, HIGH, 2.3, 6), box(0, 0, 2.3, .85)])],
  Y: [5.4, [...twice(5.4, [[[.4, 6], [1.9, 6], [3.35, 2.4], [2.05, 2.4]], box(0, HIGH, 2.25, 6)]), post(2.05, 0, 3), slab(2.05, 0, .6)]],
  Z: [5, [box(.1, 6 - T, 5, 6), box(0, 0, 5, T), [[0, 1], [1.8, 1], [5, 5], [3.2, 5]], box(.1, 3.9, 1, 6), box(4.1, 0, 5, 2.1)]],
};
// A shape with straight sides, this much bigger all round
const grown = (q, by) => { const turn = q.reduce((sum, [x, y], i) => { const [X, Y] = q[(i + 1) % q.length]; return sum + x * Y - X * y; }, 0) < 0, list = turn ? q.toReversed() : q, n = list.length;
  const side = (i) => { const [x, y] = list[i % n], [X, Y] = list[(i + 1) % n], d = Math.hypot(X - x, Y - y); return [(Y - y) / d, (x - X) / d]; };
  return list.map(([x, y], i) => { const a = side(i + n - 1), b = side(i), k = by / Math.max(.35, 1 + a[0] * b[0] + a[1] * b[1]); return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k]; }); };
// The same, for a picture of one in the menu
export const letterPath = (id, by = 0) => LETTERS[id][1].map((q) => 'M' + grown(q, by).map(([x, y]) => `${x.toFixed(2)} ${(6 - y).toFixed(2)}`).join('L') + 'z').join('');
// A baseball hat: six panels that puff out between their seams, each with an eyelet, a button on top, a brim of its own colour with rows of stitching, and a letter on the front if there is one
const CROWN = [[.301, .22, .214, -.008], [.336, .223, .217, -.009], [.376, .219, .2125, -.01], [.416, .208, .201, -.012], [.45, .19, .183, -.0145], [.481, .163, .156, -.017], [.505, .125, .119, -.019], [.522, .082, .078, -.02], [.533, .02, .02, -.02]];
const onCrown = (a, y, off = 0) => { let i = 0; while (i < CROWN.length - 2 && CROWN[i + 1][0] < y) i++; const [A, B] = [CROWN[i], CROWN[i + 1]], f = (y - A[0]) / (B[0] - A[0]), [rx, rz, z] = [1, 2, 3].map((n) => A[n] + (B[n] - A[n]) * f), puff = 1 + .03 * Math.abs(Math.cos(a * 3)) ** .6 * Math.min(1, Math.max(0, (y - .31) / .07)); return [(rx * puff + off) * Math.cos(a), y, z + (rz * puff + off) * Math.sin(a)]; };
function baseballHat(C, letter) {
  const crown = loft(CROWN, 72), p = crown.attributes.position, seam = darker(C.extra, .5), rise = (x) => .334 - 1.75 * x * x; for (let i = 0; i < (CROWN.length - 1) * 72; i++) p.setXYZ(i, ...onCrown(i % 72 / 72 * Math.PI * 2, CROWN[Math.floor(i / 72)][0]));
  aboveBill(crown.translate(0, .024, 0)).translate(0, -.024, 0);
  const sew = (points, r, hex) => [strand(points, Array(points.length).fill(r)), hex, 0], out = [[crown, C.extra], [bill().translate(0, -.024, 0), C.brim, .55], [blob(0, .533, -.02, .024, .014), darker(C.extra)]];
  for (let n = 0; n < 6; n++) { const a = Math.PI / 6 + n * Math.PI / 3, low = n === 1 ? .345 : .306, e = a + Math.PI / 6; out.push(sew(Array.from({ length: 12 }, (_, i) => onCrown(a, low + (.528 - low) * i / 11, .0006)), .0026, seam), [blob(...onCrown(e, .462, .0005), .0075, .0075, .0075), seam, 0]); }
  for (const t of [.58, .74, .9]) out.push(sew(Array.from({ length: 17 }, (_, i) => { const b = .25 + (Math.PI - .5) * i / 16, x = .2 * t * Math.cos(b); return [x, .354 + .0125 * Math.sqrt(1 - t * t) - 1.75 * x * x, .25 + .155 * t * Math.sin(b)]; }), .0019, darker(C.brim, .62)));
  if (LETTERS[letter]) {
    const [wide, shapes] = LETTERS[letter], size = .0143, mid = .435;
    const stitched = (by, off, hex) => { const p = [], at = [];
      const put = (x, y) => { const Y = mid + (y - 3) * size, X = (x - wide / 2) * size; let a = Math.PI / 2; for (let n = 0; n < 6; n++) { const [px] = onCrown(a, Y, off); a += (px - X) / .2; } p.push(...onCrown(a, Y, off)); return p.length / 3 - 1; };
      const fill = (a, b, c, deep) => { if (!deep) { at.push(put(...a), put(...b), put(...c)); return; } const [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([m, n]) => [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2]); fill(a, ab, ca, deep - 1); fill(ab, b, bc, deep - 1); fill(ca, bc, c, deep - 1); fill(ab, bc, ca, deep - 1); };
      for (const q of shapes) { const g = grown(q, by); for (let i = 1; i < g.length - 1; i++) fill(g[0], g[i], g[i + 1], 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return [g, hex, 0]; };
    out.push(stitched(.42, .0035, C.letterEdge), stitched(0, .0075, C.letter));
  }
  return out;
}
export const ACCESSORIES = {
  cap: { name: 'Cap', on: 'head', hat: true, edge: (x, z) => z > .02 ? Math.max(.301, .334 - 1.75 * x * x) : .301, room: [[.301, .22, .214, -.008], [.336, .223, .217, -.009], [.416, .211, .204, -.012], [.481, .166, .158, -.017], [.521, .092, .087, -.02]], brim: true, build: (C, fits, look) => baseballHat(C, look.letter) },
  fedora: { name: 'Fedora', on: 'head', hat: true, edge: () => .35, room: [[.37, .238, .23, -.008], [.43, .23, .222, -.008], [.52, .206, .206, -.01], [.572, .182, .19, -.012], [.585, .12, .13, -.014]], build: (C) => [[loft([[.35, .325, .335, 0], [.357, .356, .366, 0], [.372, .354, .364, 0], [.38, .32, .33, 0], [.384, .235, .23, -.005]], 28), C.extra], [loft([[.37, .238, .23, -.008], [.43, .23, .222, -.008], [.52, .206, .206, -.01], [.572, .182, .19, -.012], [.588, .15, .165, -.014], [.574, .06, .12, -.014]], 24), C.extra], [loft([[.382, .238, .23, -.008], [.386, .247, .239, -.008], [.43, .24, .232, -.008], [.434, .23, .222, -.008]], 24), C.hatband]] },
  beanie: { name: 'Beanie', on: 'head', hat: true, edge: () => .325, room: [[.325, .235, .226, -.012], [.405, .236, .227, -.014], [.48, .226, .216, -.022], [.58, .196, .188, -.036], [.65, .145, .14, -.052], [.695, .08, .078, -.064]], build: (C) => { const fold = darker(C.extra, .8); return [
    ribbed([[.38, .235, .226, -.015], [.43, .235, .225, -.018], [.48, .226, .216, -.022], [.53, .213, .204, -.028], [.58, .196, .188, -.036], [.62, .172, .165, -.045], [.65, .145, .14, -.052], [.675, .114, .111, -.059], [.695, .08, .078, -.064], [.708, .025, .025, -.068]], C.extra, .009),
    ribbed([[.322, .236, .227, -.012], [.33, .25, .241, -.012], [.345, .257, .248, -.012], [.37, .259, .25, -.013], [.398, .258, .249, -.014], [.414, .251, .242, -.014], [.422, .236, .227, -.014]], fold, .013)]; } },
  // neck: only one of these is worn at a time. They lie on whatever top it is. at(y): how far forward its front is there; collar: whether it has a collar to go under; lay: a flat shape laid on it
  tie: { name: 'Tie', only: 'male', on: 'chest', neck: true, build: (C, { at, lay, collar, her, tucks, low: down }) => {
    const [tip, low, wide] = tucks || (her ? [.032, .088, .058] : [-.02, .048, .07]), top = her ? .015 : .017, w = (y) => top + (wide - top) * (.372 - y) / (.372 - low), m = low + .085;   // tucks: where it goes in at a jacket's opening
    return [[lay([[0, tip - .272], [wide, low - .272], [top, .1], [-top, .1], [-wide, low - .272]], .272, .018), C.tie], ...(tucks ? [] : [[lay([[w(m + .01) - .001, .01], [w(m + .046) - .001, .046], [.001 - w(m - .018), -.018], [.001 - w(m - .054), -.054]], m, .021), darker(C.tie)]]), knot(at, darker(C.tie, .8), collar, down)];
  } },
  bowtie: { name: 'Bow Tie', on: 'chest', neck: true, build: (C, { at, low, her }) => { const y = her ? .426 - low * .25 : .41 - low * .25, z = at(Math.min(y, .4)) + (low ? .012 : 0); return [...[-1, 1].map((s) => [new THREE.ConeGeometry(.044, .078, 10).rotateZ(s * Math.PI / 2).scale(1, 1, .42).translate(s * .044, y, z + .02), C.tie]), [blob(0, y, z + .026, .017, .02, .015), darker(C.tie)]]; } },
  // on both wrists, over a long sleeve. r: how thick the wrist is
  bracelets: { name: 'Spiked Bracelets', on: 'wrists', build: (C, { r }) => [[loft([[-.226, r - .006], [-.222, r + .008], [-.186, r + .008], [-.182, r - .006]], 18), C.spikes], ...Array.from({ length: 8 }, (_, i) => [new THREE.ConeGeometry(.013, .036, 8).translate(0, .016, 0).rotateZ(-Math.PI / 2).translate(r + .006, -.204, 0).rotateY((i + .5) * Math.PI / 4), 0xdfe4f2])] },
  backpack: { name: 'Backpack', on: 'chest', build: (C) => [[loft([[-.06, .13, .06, -.22], [-.03, .165, .1, -.225], [.22, .16, .1, -.22], [.33, .13, .08, -.2], [.36, .07, .04, -.19]]), C.extra], [loft([[-.01, .09, .03, -.33], [.01, .115, .045, -.325], [.11, .11, .04, -.325], [.13, .09, .025, -.32]]), C.extra],
    ...[-1, 1].map((s) => [new THREE.TorusGeometry(.17, .022, 6, 14, Math.PI * 1.1).rotateY(-Math.PI / 2).rotateX(.3).scale(1, 1, 1.12).translate(s * .135, .24, .0), C.extra])] },
};

export const HATS = { none: { name: 'None' }, cap: { ...ACCESSORIES.cap, name: 'Baseball Hat' }, beanie: ACCESSORIES.beanie, fedora: { ...ACCESSORIES.fedora, trim: 'Hat Band' } };   // which of those can be picked

export const EXTRAS = { tie: ACCESSORIES.tie, bowtie: ACCESSORIES.bowtie, bracelets: ACCESSORIES.bracelets };   // and which can be put on besides

// ---- clothes ----
// The player starts in a t-shirt, pants and sneakers. The rest is for NPCs, and for the shops to sell.
const cut = (rings, heights) => { const out = [...rings]; for (const y of heights) { const i = out.findIndex((r) => r[0] >= y - 1e-6); if (i < 1 || Math.abs(out[i][0] - y) < 1e-6) continue; const a = out[i - 1], b = out[i], f = (y - a[0]) / (b[0] - a[0]), v = (r, n) => r[n] ?? (n === 2 ? r[1] : 0); out.splice(i, 0, [y, ...[1, 2, 3].map((n) => v(a, n) + (v(b, n) - v(a, n)) * f)]); } return out; };   // rings, with more of them at these heights, so that a colour can change there
const darker = (hex, k = .72) => new THREE.Color(hex).multiplyScalar(k).getHex();
// trim: what its details are called, whose colour is `stripe`. under: a shirt shows under it, in its own colour. tie: comes with a tie
// sleeves: 'short', 'long', 'close' (short ones that fit), 'loose' (wide ones to below the elbow, with ribbed ends) or 'none'. rings: his shirt's shape, if it isn't the loose one. at: the heights where its colours change, for him and for her. dye: its colour at each place, from how far round it is and how high.
// cuffs: 'dark', 'under' (the shirt's beneath it) or 'turned' (stiff ones, standing out from the sleeve), and cuffButtons: how many are on each. buttons: the heights of the ones down its front, for him and for her, which have a colour of their own. more: what else is on the chest. wide: how far round, in degrees, one of the strips is that the shirt is made of (his and hers differ, so edges must fall on them)
const BUST = (x, y) => .048 * Math.exp(-(((Math.abs(x) - .062) / .062) ** 2) - ((y - .262) / (y > .262 ? .078 : .055)) ** 2);   // how far her chest pushes a top out
const CARDIGAN = { rings: [[-.07, .18, .166], [-.055, .188, .174], [-.01, .19, .174], [.015, .206, .186], [.06, .214, .19], [.14, .215, .188], [.2, .213, .184], [.28, .208, .172], [.34, .19, .148], [.39, .15, .118], [.425, .104, .092]],
  // open: how far from the middle its edges are at each height: they meet down the front, and part in a V to the neck. rib: how high the ribbed edge at the bottom goes
  open: (y) => .088 * Math.max(0, (y - .2) / .225), rib: -.01, buttons: [-.035, .065, .165] };
// Such a layer: a sheet round the body, with an inside, an outside and a rim. Its first triangles are the outside, two to a square, `sides` squares to a row.
function wrap(rings, gap, bulge, sides = 40) {
  const p = [], at = [], w = sides + 1, R = rings.length, one = w * R;
  for (const out of [.006, -.008]) for (const [y, rx, rz] of rings) for (let i = 0; i < w; i++) { const g = gap(y), a = g + (Math.PI * 2 - 2 * g) * i / sides, x = (rx + out) * Math.sin(a), z = (rz + out) * Math.cos(a); p.push(x, y, z + (z > 0 ? bulge(x, y) * Math.min(1, z / .06) : 0)); }
  const quad = (a, b, c, d) => at.push(a, b, c, a, c, d);
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < sides; i++) { const q = j * w + i; quad(q, q + 1, q + 1 + w, q + w); }
  for (let j = 0; j < R - 1; j++) { for (let i = 0; i < sides; i++) { const q = one + j * w + i; quad(q, q + w, q + 1 + w, q + 1); } const l = j * w, r = l + sides; quad(l, l + w, l + w + one, l + one); quad(r, r + one, r + w + one, r + w); }
  for (let i = 0; i < sides; i++) { const u = (R - 1) * w + i; quad(i, i + one, i + 1 + one, i + 1); quad(u, u + 1, u + 1 + one, u + one); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
// The heights where the striped shirt's stripes start and stop, his and hers, on down past the hem for the sleeves; and whether one is at height y.
const BANDS = [Array.from({ length: 11 }, (_, i) => -.18 + i * .06), Array.from({ length: 11 }, (_, i) => -.07 + i * .05)], banded = (her, y) => Math.floor(her ? (y - .03) / .05 : (y + .18) / .06) % 2 !== 0;
// A folded shirt collar, lying on a shirt made of these rings: up round the back of the neck, and down to a point either side of the front.
// gap: how far apart its two sides are in front, at the top. x, y: where its points are. side: how low it hangs beside them
function collar(hex, rings, her, { gap = her ? .009 : .012, x: tipX = her ? .052 : .064, y: tipY = her ? .35 : .342, side = her ? .408 : .418, top: rise = .45, inside = darker(hex, .86), stand = [.024, .007] } = {}) {   // inside: the colour of its band. stand: how far off the shirt its outside and inside are
  const S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, sheet = [...rings, [.48, rings.at(-1)[1] * .97, rings.at(-1)[2] * .97]], R = 8, N = 22, W = N + 1, one = (R + 1) * W;
  const neck = her ? .063 : .073, band = [loft([[.405, neck + .004], [.41, neck + .009], [.462, neck + .004], [.466, neck - .004]], 24), inside, .4];   // it stands on a band round the neck, which shows between its two sides
  return [band, ...[-1, 1].map((s) => {
    const p = [], at = [], quad = (a, b, c, d) => s > 0 ? at.push(a, b, c, a, c, d) : at.push(a, c, b, a, d, c);
    for (const out of stand) for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) {
      const v = j / R, u = i / N, y = L(L(rise, .468, S(u, .1, .6)), L(tipY, side, Math.min(1, u / .34)), v);
      let k = 0; while (k < sheet.length - 2 && sheet[k + 1][0] < y) k++; const [A, B] = [sheet[k], sheet[k + 1]], f = (y - A[0]) / (B[0] - A[0]), rx = L(A[1], B[1], f), rz = L(A[2], B[2], f);
      const a = L(Math.asin(Math.min(.95, L(gap, tipX, v) / rx)), Math.PI, u), x = (rx + out) * Math.sin(a), z = (rz + out) * Math.cos(a); p.push(s * x, y, z + (her && z > 0 ? BUST(x, y) * Math.min(1, z / .06) : 0));
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * W + i, w = one + q; quad(q, q + W, q + W + 1, q + 1); quad(w, w + 1, w + W + 1, w + W); }
    for (let i = 0; i < N; i++) { const q = R * W + i; quad(i, i + 1, i + 1 + one, i + one); quad(q, q + one, q + 1 + one, q + 1); }
    for (let j = 0; j < R; j++) { const q = j * W; quad(q, q + one, q + W + one, q + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return [g, hex, .7];
  })];
}
// A small button lying on this shape, at its corner number i.
function pin(g, i, hex) {
  const at = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i));
  return button(0, 0, .001, .0085, hex).map(([shape, ...more]) => [shape.applyQuaternion(turn).translate(at.x, at.y, at.z), ...more]);
}
// A line of ink along the edge of a collar: a hair-thin thread whose outline is what shows, so it's the same ink as every other. Thin, and a little uneven, as if by hand.
const penned = (points) => [strand(points, Array(points.length).fill(.0004)), INK, (x, y, z) => .18 + .05 * Math.sin(52 * y + 31 * x + 17 * z)];
// The collar of a shirt that sits low enough to show some neck: each side has a straight front edge from the neck to a crisp point, and from there a straight lower edge up to the shoulder.
// gap: how far from the middle each side starts, and x, y: where its point is. open: unbuttoned at the neck, so without the band across the front
function pointed(hex, rings, her, { gap, x: tipX, y: tipY, open, studs, fold, tuck = 0 }, stripe) {   // tuck: how far in it goes towards the shoulder, to lie under a jacket's collar. fold: how high it is where it folds, in front and behind, and its lower edge at the side and behind. stripe: a colour for thin stripes down it, or a plaid's (see `plaidHues`). upright: what each of its columns is part of then, from the front round to the middle of the back (they're wider in front, so one's enough for a line there). studs: it's an Oxford collar, which stands up round the neck before it folds over, with buttons of this colour holding down its points
  const { lerp: L, smoothstep: S } = THREE.MathUtils, sheet = [...rings, [.46, rings.at(-1)[1], rings.at(-1)[2]]], [front, back, side, behind] = fold || (studs !== undefined ? [.415, .444, .38, .388] : her ? [.4, .428, .374, .374] : [.402, .432, .374, .374]), R = 6, N = stripe === undefined ? 20 : 40, upright = Array.from({ length: N }, (_, i) => i % 10 < 4 ? 'mix' : i === N - 1 || i < N - 10 && (i % 10 === 6 || i === 17 || i === 27) ? 'line' : 0), W = N + 1, one = (R + 1) * W, most = 1.4;   // most: the angle where the shoulder is
  const wide = (y) => { let k = 0; while (k < sheet.length - 2 && sheet[k + 1][0] < y) k++; const [A, B] = [sheet[k], sheet[k + 1]], f = (y - A[0]) / (B[0] - A[0]); return [L(A[1], B[1], f), L(A[2], B[2], f)]; };
  const neck = her ? .06 : .07, mid = studs === undefined ? 0 : (front + back) / 2 - .417, band = loft([[.37, neck + .004], [.41 + mid, neck + .006], [.417 + mid, neck + .003], [.42 + mid, neck - .004]], 24), q = band.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) - (q.getZ(i) / neck) * (back - front) / 2); band.computeVertexNormals();
  return [...(open ? [] : [[band, darker(hex, .86), .4]]), ...[-1, 1].map((s) => {
    const p = [], at = [], quad = (a, b, c, d) => s > 0 ? at.push(a, b, c, a, c, d) : at.push(a, c, b, a, d, c), first = Math.asin(gap / wide(front)[0]);
    for (const face of [.021, .006]) for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) {   // (thin at its edges, so that they're one inked line)
      const v = j / R, u = i / N, out = (j === R || i === 0 ? Math.max(face, .0185) : face) - tuck * S(u, .03, .17), t = Math.min(1, u / .3), high = L(front, back, S(u, .05, .7)), y = L(high, L(L(tipY, side, t), behind, S(u, .3, .7)), v), [rx, rz] = wide(y), roll = studs === undefined ? 0 : .007 * Math.sin(Math.PI * Math.min(1, v * 1.15)) - .007 * (1 - v) ** 3;   // (it rolls over, rather than lying flat)
      const a = t < 1 ? Math.asin(Math.min(Math.sin(most), L(wide(high)[0] * Math.sin(L(first, most, t)), L(tipX, wide(side)[0] * Math.sin(most), t), v) / rx)) : L(most, Math.PI, (u - .3) / .7);
      const x = (rx + out + roll) * Math.sin(a), z = (rz + out + roll) * Math.cos(a); p.push(s * x, y + (v === 0 ? .004 : 0), z + (her && z > 0 ? BUST(x, y) * Math.min(1, z / .06) : 0));
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * W + i, w = one + q; quad(q, q + W, q + W + 1, q + 1); quad(w, w + 1, w + W + 1, w + W); }
    for (let i = 0; i < N; i++) { const q = R * W + i; quad(i, i + 1, i + 1 + one, i + one); quad(q, q + one, q + 1 + one, q + 1); }
    for (let j = 0; j < R; j++) { const q = j * W; quad(q, q + one, q + W + one, q + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals();
    const spot = (q) => p.slice(q * 3, q * 3 + 3), lines = [Array.from({ length: R + 1 }, (_, j) => spot(j * W)), Array.from({ length: N + 1 }, (_, i) => spot(R * W + i))].map((edge) => penned(edge.map(([x, y, z]) => { const k = 1 + .0062 / Math.hypot(x, z); return [x * k, y, z * k]; })));   // (two lines, or they'd cut the corner)
    return [[g, (x, y, z, n) => n >= R * N * 4 ? 0x0f0a1c : typeof stripe === 'object' ? stripe[meeting(upright[Math.floor(n / 4) % N], [1, 2, 3].includes(Math.floor(n / 4 / N)) && 'mix')] ?? hex : stripe !== undefined && Math.floor(n / 4) % N % 6 === 3 ? stripe : hex, 0], ...lines, ...(studs === undefined ? [] : pin(g, (R - 1) * W + N / 20, studs))];
  }).flat()];
}
const NARROW = [.4, .428, .4005, .394], SLIM = [[.402, .432, .3945, .392], [.4, .428, .3935, .39]];   // the `fold` of a woman's, and of a bowling shirt's, his and hers: its lower edge goes up beside the neck, clear of the shoulder
// A jacket's two lapels: the outline of the one on the wearer's left, as places on a front made of these rings, and a place in the middle of it that can see all its corners.
function lapels(corners, [mx, my], rings, off, hex, bulge) {
  const left = corners.map(([x, y]) => [x - mx, y - my]);
  return [-1, 1].map((s) => [print(s > 0 ? left : left.map(([x, y]) => [-x, y]).reverse(), rings, my, off, bulge, s * mx), hex, .5]);
}
// How a jacket's two front sides meet above its button strip: the one on top runs from the collar across to the strip's outer edge (on side s), over the other. The shirt shows in the V above them.
// low: how high the strip goes, and half: half its width. seam: where the opening meets the collar. under: how the shirt runs on beneath the collar, so that nothing else shows inside that. tip: a place under the collar's corner, where the lower side's fold comes from
function lapped(C, rings, her, { low, seam: [x, y], under, half, s, tip }) {
  const { lerp, mapLinear } = THREE.MathUtils, bulge = her ? BUST : () => 0, mid = .345, meet = [s * x / 3, low + (y - low) / 3], side = [[x, y], ...under];
  const on = (a, b, off) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < b) i++; const [rx, rz] = [1, 2].map((n) => mapLinear(b, rings[i][0], rings[i + 1][0], rings[i][n], rings[i + 1][n])); return [a, b, rz * Math.sqrt(1 - (a / rx) ** 2) + bulge(a, b) + off]; };
  const line = ([a, b], [c, d], [e, f], thick, hex) => (hex === undefined ? penned : (list) => [strand(list, Array(13).fill(thick)), hex, 0])(Array.from({ length: 13 }, (_, i) => { const t = i / 12, k = (p, q, r) => lerp(lerp(p, q, t), lerp(q, r, t), t); return on(k(a, c, e), k(b, d, f), hex === undefined ? .013 : .0095); }));   // (curved towards the middle place; in ink, if it has no colour)
  return [[print([meet, ...side, ...side.map(([a, b]) => [-a, b]).reverse()].map(([a, b]) => [a, b - mid]), rings, mid, .008, bulge), C.under],
    line([-s * x, y], [s * half * .5, low + (y - low) * .36], [s * (half + .003), low - .004]),
    line([-s * (x + .012), y - .004], [-s * half, low + (y - low) * .45], [-s * half, low - .004], .0013, darker(C.shirt, .6)),
    line([s * tip[0], tip[1]], [s * half * 1.15, low + (tip[1] - low) * .95], [s * (half + .003), low - .01], .0013, darker(C.shirt, .6))];
}
// A suit's collar and lapels, all one colour: the collar (see `folded`) goes round the back of the neck and down each side of the opening, to the seam where the lapel folds out below it, with a notch between the two.
// corners, mid: the lapel (see `lapels`). seam: where that meets the edge of the opening. tip: the collar's own corner, at the notch. high: where the opening's edge reaches the neck. off: how far off the jacket the lapels lie
function notched(hex, rings, her, { corners, mid, seam, tip, high, off = .009 }) {
  const wide = (y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; return [1, 2].map((n) => Math.max(her ? .06 : .07, THREE.MathUtils.mapLinear(y, rings[i][0], rings[i + 1][0], rings[i][n], rings[i + 1][n]))); };
  const edge = corners.slice(0, 3).flatMap(([x, y], i, all) => i < 2 ? Array.from({ length: 10 }, (_, k) => [x + (all[i + 1][0] - x) * k / 10, y + (all[i + 1][1] - y) * k / 10]) : [[x, y]]).map(([x, y]) => { const [rx, rz] = wide(y); return [x, y, rz * Math.sqrt(1 - (x / rx) ** 2) + off + .001 + (her ? BUST(x, y) : 0)]; });   // the lapel's outer edge, up to the seam
  return [...lapels(corners, mid, rings, off, hex, her ? BUST : undefined), ...folded(hex, rings, her, { seam, tip, high, off, rise: .015, flat: true }), ...[-1, 1].map((s) => penned(edge.map(([x, y, z]) => [s * x, y, z + .0055])))];
}
// A jacket's collar: it stands up round the neck, rolls over and comes down clear of the shoulders, to a corner in front on each side of the opening.
function folded(hex, rings, her, { seam, tip, high, off = .009, rise = .032, flat }) {   // flat: it lies as flat as the lapels in front, and only stands up towards the back
  const wide = (y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; return [1, 2].map((n) => Math.max(her ? .06 : .07, THREE.MathUtils.mapLinear(y, rings[i][0], rings[i + 1][0], rings[i][n], rings[i + 1][n]))); };
  const round = ([x, y]) => new THREE.Vector3(Math.asin(Math.min(.98, x / wide(y)[0])), y, 0), way = (list) => new THREE.CatmullRomCurve3(list), at = (a, y) => new THREE.Vector3(a, y, 0);   // (as an angle and a height)
  const beside = (t) => { const [x, y] = [0, 1].map((n) => seam[n] + (high[n] - seam[n]) * t); return at(Math.asin((x + .012) / (wide(y)[0] + off + .0185)), y); };   // (a suit's inner edge, straight up beside the shirt: this far along it)
  const inside = way([flat ? beside(0) : round(seam), flat ? beside(1) : round(high), at(1.3, .413), at(2.1, .425), at(Math.PI, .428)]), outside = way([round(tip), at(.95, .381), at(1.45, .39), at(2.2, .391), at(Math.PI, .386)]), R = 6, N = 32, W = N + 1, one = (R + 1) * W;
  // a suit's collar has an outer edge that goes straight up from its corner, over the bend where the chest becomes the shoulder, and on round the back
  const run = flat && way([round(tip), ...[.36, .37, .38, .387, .392].map((y, i) => round([tip[0] + .001 * (i + 1), y])), at(1.45, .3955), at(2.2, .393), at(Math.PI, .389)]).getPoints(160);
  const outer = (u) => { const q = outside.getPoint(u); if (run) { let i = 1; while (i < run.length - 1 && run[i].x < q.x) i++; q.y = THREE.MathUtils.mapLinear(q.x, run[i - 1].x, run[i].x, run[i - 1].y, run[i].y); } return q; };
  return [-1, 1].map((s) => {
    const p = [], index = [], quad = (a, b, c, d) => s > 0 ? index.push(a, b, c, a, c, d) : index.push(a, c, b, a, d, c);
    for (const face of [.011, 0]) for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) {
      const thick = j === R || i === 0 || flat && j === 0 ? Math.max(face, .0095) : face, v = j / R, u = i / N, { x: a, y } = (flat && u < .25 ? beside(u * 4) : inside.getPoint(u)).lerp(outer(u), v), [rx, rz] = wide(y), full = flat ? .12 + .88 * THREE.MathUtils.smoothstep(u, .12, .75) : .3 + .7 * THREE.MathUtils.smoothstep(u, 0, .3), out = off + (flat ? .008 : .006) + thick + (flat ? .009 + .005 * Math.sin(Math.PI * v) : .012 + .014 * Math.sin(Math.PI * v)) * full, x = (rx + out) * Math.sin(a), z = (rz + out) * Math.cos(a);   // (it stands up round the neck, rolls over and comes down clear of the shoulder)
      p.push(s * x, y + rise * full * Math.sin(Math.PI * v ** .6), z + (her && z > 0 ? BUST(x, y) * Math.min(1, z / .06) : 0));
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * W + i, w = one + q; quad(q, q + W, q + W + 1, q + 1); quad(w, w + 1, w + W + 1, w + W); }
    for (let i = 0; i < N; i++) { const q = R * W + i; quad(i, i + 1, i + 1 + one, i + one); quad(q, q + one, q + 1 + one, q + 1); }
    for (let j = 0; j < R; j++) { const q = j * W; quad(q, q + one, q + W + one, q + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals();
    return [g, hex, .45];
  });
}
// Flat shapes laid on a shirt (`geo`, made from these rings) as part of the same cloth, so that they move with it. patch: adds one, as rows and columns of places [angle round from her or his left, height], in a colour with a name.
function inlay(geo, rings, bulge = () => 0) {
  const p = [...geo.attributes.position.array], at = [...geo.index.array], lift = Array(p.length / 3).fill(0), shirt = at.length / 3, named = [];
  const radii = (y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; const [A, B] = [rings[i], rings[i + 1]], f = (y - A[0]) / (B[0] - A[0]); return [A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; };
  const patch = (rows, cols, spot, by, name, least = 0) => {   // by: how far off the cloth it is, or a function: how far at each height. least: it lies flat across the middle, this far to each side
   
    const n = p.length / 3, W = cols + 1;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const [a, y] = spot(j / rows * 2 - 1, i / cols * 2 - 1), off = typeof by === 'function' ? by(j / rows * 2 - 1) : by, [rx, rz] = radii(y), x = (rx + off) * Math.cos(a), z = (rz + off) * Math.sin(a); p.push(x, y, z + (z > 0 ? bulge(Math.max(least, Math.abs(x)), y) * Math.min(1, z / .06) : 0)); lift.push(off); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = n + j * W + i; const as = typeof name === 'function' ? name(j, i) : name; if (!as) continue; at.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); named.push(as, as); }
  };
  const box = (x0, x1, y0, y1, off, name) => patch(6, 6, (v, u) => { const y = y0 + (y1 - y0) * (v + 1) / 2; return [Math.acos((x1 + (x0 - x1) * (u + 1) / 2) / radii(y)[0]), y]; }, off, name);   // between these places across the front
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); g.userData.lift = lift; g.userData.sewnFrom = shirt * 3; return { geo: g, dye: (plain, colors) => (x, y, z, n) => n < shirt ? plain(x, y, z, n) : colors[named[n - shirt]] }; };
  return { patch, box, done, radius: (y) => radii(y)[0] };
}
// A t-shirt's neck: a plain, slim band round an opening that dips in front, with skin inside it. front, behind: how high its lower edge is there (it comes up in a round curve to the sides), and tall: how high the band is
function crewneck({ patch }, { front, behind, tall }, top) {
  const N = 72, low = (a) => front + (behind - front) * (1 - Math.max(0, Math.sin(a))) ** .85, round = (u) => Math.PI / 2 + u * Math.PI;
  patch(5, N, (v, u) => { const a = round(u), from = low(a) + tall * .6; return [a, from + (Math.max(top, from) - from) * (v + 1) / 2]; }, .0045, 'bare');
  patch(8, N, (v, u) => { const a = round(u); return [a, Math.min(top, low(a) + tall * (v + 1) / 2)]; }, (v) => .003 + .0065 * Math.sqrt(Math.max(0, 1 - v ** 4)), (j) => j ? 'band' : 'bandEdge');
}
// Thin stripes from top to bottom, all the way round but for the strip with the buttons.
function pinstripes({ patch }, [low, high, w], from = 1) { for (let i = from; i <= 18 - from; i++) patch(24, 1, (v, u) => [Math.PI / 2 + i * Math.PI / 9 + u * w, (low + high) / 2 + v * (high - low) / 2], .007, 'stripe'); }
// Plaid: wide bands up and down and round about, in a mix of the shirt's colour and the plaid's, which is at its strongest where they cross; and a thin line midway between them.
// One sheet of squares lies over the whole shirt, so that nothing is ever on top of anything else. tall: how far it is from one band to the next, going up. edge: how far round from the front it starts, at each height
const CHECK = [[0, 'line'], [.035, 0], [.17, 0], [.3, 'mix'], [.4, 'mix'], [.5, 'mix'], [.6, 'mix'], [.7, 0], [.83, 0], [.965, 'line']];   // one repeat of it: where each square starts, and what it's part of
const checks = (low, high, tall) => { const at = []; for (let n = 0; low + n * tall < high - 1e-6; n++) for (const [f, kind] of CHECK) { if (kind === 'mix' && (f === .4 || f === .6)) continue; const y = low + (n + f) * tall; if (y < high - 1e-6) at.push([y, kind]); } return at; };   // (its rows)
const meeting = (a, b) => a === 'line' || b === 'line' ? 'line' : a && b ? 'stripe' : a || b;
function plaid({ patch }, [low, high, tall], edge = () => 0) {
  const rows = checks(low, high, tall), cols = Array.from({ length: 9 }, (_, n) => CHECK.map(([f, kind]) => [(n + f) * Math.PI * 2 / 9, kind])).flat(), R = rows.length, N = cols.length;
  patch(R, N, (v, u) => { const y = rows[Math.round((v + 1) / 2 * R)]?.[0] ?? high, t = cols[Math.round((u + 1) / 2 * N)]?.[0] ?? Math.PI * 2, e = edge(y); return [Math.PI / 2 + Math.max(e, Math.min(Math.PI * 2 - e, t)), y]; }, .007, (j, i) => meeting(rows[j][1], cols[i][1]));
}
// A sleeve in the same plaid. down: how high its joint is on the chest
function plaidSleeve(C, rings, down, [low, , tall]) {
  const AROUND = 4, K = CHECK.length, sides = AROUND * K, from = low - Math.ceil((low + .5) / tall) * tall, rows = checks(from, .5, tall), all = cut(rings, rows.map(([y]) => y - down)), g = loft(all, sides), p = g.attributes.position;
  all.forEach(([, rx, rz = rx, cz = 0], i) => { for (let j = 0; j < sides; j++) { const a = (Math.floor(j / K) + CHECK[j % K][0]) / AROUND * Math.PI * 2; p.setX(i * sides + j, rx * Math.cos(a)); p.setZ(i * sides + j, (cz || 0) + (rz || rx) * Math.sin(a)); } });
  g.computeVertexNormals(); const hues = plaidHues(C);
  return [g, (x, y, z, n) => { const row = Math.floor(n / 2 / sides); if (row >= all.length - 1) return C.shirt; const h = (all[row][0] + all[row + 1][0]) / 2 + down; let k = 0; while (k < rows.length - 1 && rows[k + 1][0] <= h) k++; return hues[meeting(rows[k][1], CHECK[Math.floor(n / 2) % K][1])] ?? C.shirt; }];
}
const plaidHues = (C) => ({ stripe: C.stripe, line: C.lines, mix: new THREE.Color(C.shirt).lerp(new THREE.Color(C.stripe), .5).getHex() });
// A patch pocket on the left of the chest, drawn by the seam round it: straight sides, a soft point below, and a folded edge across the top. What's printed on the shirt runs on over it
function breastPocket({ patch, radius }, [x0, x1, y0, y1]) {
  const line = (list, w, name) => patch(1, list.length - 1, (v, u) => { const i = Math.round((u + 1) / 2 * (list.length - 1)), [x, y] = list[i], [a, b] = [list[Math.max(0, i - 1)], list[Math.min(list.length - 1, i + 1)]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), px = x + v * w * (b[1] - a[1]) / d, py = y - v * w * (b[0] - a[0]) / d; return [Math.acos(px / radius(py)), py]; }, .0115, name);
  const way = (corners) => corners.flatMap(([x, y], i) => i === corners.length - 1 ? [[x, y]] : Array.from({ length: 8 }, (_, k) => [x + (corners[i + 1][0] - x) * k / 8, y + (corners[i + 1][1] - y) * k / 8])), m = (x0 + x1) / 2, d = (y1 - y0) * .16, h = (y1 - y0) * .2;
  line(way([[x1, y1], [x1, y0 + d], [m, y0], [x0, y0 + d], [x0, y1], [x1, y1]]), .0032, 'rim'); line(way([[x1, y1 - h], [x0, y1 - h]]), .0018, 'rim');
}
// Where a shirt closes: one side laps over the other, in a raised strip this wide to each side of the middle. Its free edge is on side s, with a shadow beside it and the hem of the side underneath, and it's stitched down both edges.
// neck: how high the V of an open collar starts, and how fast it widens
function placket({ patch, radius }, { half, low, high, s, neck, plaid }, studs) {
  const strip = (x0, x1, y0, off, name) => patch(30, x0 * x1 < 0 ? 2 : 1, (v, u) => { const x = x0 + (x1 - x0) * (u + 1) / 2, top = neck ? Math.min(high, neck[0] + Math.abs(x) * neck[1]) : high, at = y0 + (top - y0) * (v + 1) / 2, y = studs.find((h) => Math.abs(h - at) <= (top - y0) / 60) ?? at; return [Math.acos(s * x / radius(y)), y]; }, off, name, half);   // (with a corner behind each button, for it to go with)
  const lay = (x0, x1, ...more) => s > 0 ? strip(x1, x0, ...more) : strip(x0, x1, ...more);
  if (!plaid) lay(half - .002, half + .017, low + .004, .006, 'shade'); lay(half - .002, half + .0055, low, .009, 'edge'); lay(-half, half, low, .013, 'strip');
  lay(half - .0095, half - .007, low + .006, .0145, 'stitch'); lay(-half, -half + .0035, low + .002, .0145, 'stitch');
  const rows = plaid ? checks(...plaid) : []; rows.forEach(([y, kind], i) => { const to = rows[i + 1]?.[0] ?? plaid[1], from = Math.max(y, low); if (kind && to > from && to < (neck ? neck[0] : high)) patch(1, 2, (v, u) => [Math.acos(-u * half / radius(y)), v < 0 ? from : to], .0138, kind, half); });   // (the bands run on across it)
}
// A hood that's down, in one piece with the collar: a soft roll round the front of the neck, which opens wide behind the head into an empty hood that sags down the back. k: how big it is, his being 1
function hood(hex, k) {
  // the cloth from inside the neck, over its edge and down the outside, as [how far out, height]: in front (from the middle of the roll) and behind. The first few are its lining, which slopes gently from the back of the neck to the edge, level all round the neck: if it goes up that it looks like a hump, and flat it looks too deep
  const FRONT = [[.045, .012], [.07, .012], [.088, .014], [.097, .024], [.109, .031], [.122, .033], [.138, .03], [.154, .02], [.165, .005], [.166, -.012], [.158, -.036], [.145, -.058], [.112, -.066]];
  const BEHIND = [[.035, .423], [.08, .42], [.12, .405], [.152, .391], [.174, .388], [.186, .391], [.198, .384], [.213, .35], [.217, .298], [.207, .243], [.186, .198], [.145, .168], [.1, .2]];
  const LINED = 4, R = 48, N = 72, S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, [front, behind] = [FRONT, BEHIND].map((list) => new THREE.CatmullRomCurve3(list.map(([r, y]) => new THREE.Vector3(r, y, 0))));
  const fronts = Array.from({ length: R + 1 }, (_, j) => front.getPoint(j / R)), behinds = Array.from({ length: R + 1 }, (_, j) => behind.getPoint(j / R));
  const spot = (j, a) => {   // a: how far round from the front, either way
    const off = Math.abs(a) > Math.PI ? Math.PI * 2 - Math.abs(a) : Math.abs(a), c = Math.cos(a), g = S(off, 1.15, 2.95), A = fronts[j], B = behinds[j], v = j / R, low = S(v, .5, .85);
    const r = L(A.x, B.x, g ** (1 - .35 * (1 - low))) + .005 * Math.sin(off * 7 + 1) * g * low, y = L(.415 + .035 * Math.min(c, .1) + A.y, B.y - .018 * Math.exp(-(((Math.PI - off) / .3) ** 2)) * low, g);   // (it opens out before it hangs down, with soft folds, and comes to a blunt point)
    return [Math.sin(a) * r * 1.05 * k, .415 + (y - .415) * k, c * r * .92 * k - .012]; };
  const p = [], at = []; for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) { p.push(...spot(j, i / N * Math.PI * 2)); if (j < R) { const q = j * N + i, w = j * N + (i + 1) % N; at.push(q, q + N, w, w, q + N, w + N); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); dip(g, .064 * k, .075 * k);   // (in front it comes down to a little V)
  const line = (points) => { const out = new THREE.Vector3(); return [strand(points.map(([x, y, z]) => { out.set(x, 0, z + .012).normalize().multiplyScalar(.001); return [x + out.x, y, z + out.z]; }), Array(points.length).fill(.0028)), darker(hex, .6), 0]; }, edge = Math.round(R * 6.9 / 12);
  const meet = Array.from({ length: 19 }, (_, i) => { const [x, y, z] = spot(Math.round(R * (3.6 + i * .36) / 12), 0); return [x, y - .064 * k, z]; });   // (where its two sides come together in front)
  return [line(meet), [g, (x, y, z, n) => { const v = Math.floor(n / 2 / N) / R * 12; return v < LINED ? darker(hex, .1) : hex; }, (x, y, z, i) => 2 + L(0, 1, Math.max(S(z, -.03, .05), S([0, 1, 0, 0, 1, 1][i % 6] + Math.floor(i / 6 / N), R * .5, R * .68)))],   // (its lining is one dark shade all over, or it looks like a hump instead of a hollow; and there's no ink where its edge crosses that)
    line(Array.from({ length: 15 }, (_, i) => spot(Math.round(R * (5.4 + i * .37) / 12), Math.PI))), line(Array.from({ length: 25 }, (_, i) => spot(edge, Math.PI + (i / 12 - 1) * 1.35)))];   // (a seam down the middle, and the hem along its edge)
}
// A hoodie's front pocket: wide below, with a slanted opening for each hand.
function pouch({ patch }, [low, high, wide, narrow], radius) {
  const mid = (low + high) / 2, h = (high - low) / 2, half = (v, more) => (v < -.35 ? wide : wide + (narrow - wide) * (v + .35) / 1.35) + more, sew = (more, off, name) => patch(20, 12, (v, u) => { const y = mid + v * (h + more); return [Math.acos(-u * half(v, more) / radius(y)), y]; }, off, name);
  sew(.0095, .007, 'edge'); sew(0, .011, 'pocket');
  for (const s of [-1, 1]) patch(10, 1, (v, u) => { const t = -.35 + (v + 1) * .675, y = mid + t * h; return [Math.acos(s * (half(t, 0) - .012 + u * .0055) / radius(y)), y]; }, .014, 'edge');
}
// What can be on the front of a t-shirt, all in the colour `stripe`. lay: adds it to the shirt (see `inlay`); the plain stripe is only dyed.
const mirrored = (half) => [...half, ...half.filter(([x]) => x > 0).map(([x, y]) => [-x, y]).reverse()], oval = (x, y, rx, ry, from = 0, to = 360, n = 20) => Array.from({ length: n + (to - from < 360 ? 1 : 0) }, (_, i) => { const a = THREE.MathUtils.degToRad(from + (to - from) * i / n); return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
// a shape on the front, from its outline (as `star`), this big and this high; and what's cut out of it, where the shirt shows
function emblem({ patch, radius }, size, high, outline, gaps = []) {
  for (const [i, points] of [outline, ...gaps].entries()) {
    const n = points.length, [mx, my] = i ? [0, 1].map((k) => points.reduce((sum, q) => sum + q[k], 0) / n) : [0, 0];
    patch(n * 3, i ? 2 : 6, (v, u) => { const t = (1 - v) / 2 * n, j = Math.floor(t + 1e-6), f = t - j, a = points[j % n], b = points[(j + 1) % n], k = (u + 1) / 2, y = high + size * (my + (a[1] + (b[1] - a[1]) * f - my) * k); return [Math.acos(size * (mx + (a[0] + (b[0] - a[0]) * f - mx) * k) / radius(y)), y]; }, i ? .0125 : .009, i ? 'gap' : 'logo');
  }
}
const both = (points) => [points, points.map(([x, y]) => [-x, y]).reverse()], rod = (x0, y0, x1, y1, w) => [[x0, y0 - w], [x1, y1 - w], [x1, y1 + w], [x0, y0 + w]];
const SKULL = mirrored([[0, -.98], [.4, -.95], [.48, -.55], ...oval(0, .12, 1, .9, -28, 90, 12)]), CAT = mirrored([[0, -.8], ...oval(0, 0, 1, .8, -75, 15, 8), [.93, 1.06], [.42, .74], [0, .8]]);
const ACROSS = [.2, .27];   // the plain stripe on her t-shirt, across the chest: from how high to how high
export const LOGOS = {
  stripe: { name: 'Stripe' },
  star: { name: 'Star', lay: (on, her) => emblem(on, her ? .088 : .112, her ? .225 : .2, star(1)) },
  heart: { name: 'Heart', lay: (on, her) => emblem(on, her ? .074 : .096, her ? .225 : .205, heart(1, 44)) },
  skull: { name: 'Skull', lay: (on, her) => emblem(on, her ? .066 : .086, her ? .225 : .2, SKULL, [...both(oval(.41, .02, .27, .3)), [[-.13, -.48], [.13, -.48], [0, -.2]], ...both(rod(.12, -.82, .2, -.82, .14))]) },
  cat: { name: 'Cat', lay: (on, her) => emblem(on, her ? .068 : .088, her ? .215 : .19, CAT, [...both(oval(.4, .12, .13, .21)), [[0, -.3], [.13, -.14], [-.13, -.14]], ...both(rod(.36, -.3, .84, -.2, .03)), ...both(rod(.36, -.42, .8, -.46, .03))]) },
  zigzag: { name: 'Zigzag', lay: ({ patch }, her) => { const n = her ? 10 : 12, [high, tall, half] = her ? [.235, .025, .024] : [.2, .038, .035]; patch(n * 8, 2, (v, u) => { const a = Math.PI / 2 - v * Math.PI, t = Math.abs((v * n / 2 % 1 + 1) % 1 * 2 - 1); return [a, high + (t * 2 - 1) * tall + u * half]; }, .009, 'logo'); } },   // (all the way round)
};
// Opens the front of a jacket whose hem is at `low`: below `from` its two sides pull away from each other, to this wide on each side at the hem, with rounded corners.
function parted(g, low, { from, wide }) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), y = p.getY(i); if (p.getZ(i) < .02 || x > wide || y > from) continue; const u = 1 - x / wide, open = 1 - (1 - u ** 1.6) ** (1 / 1.6); p.setY(i, from + (y - from) * (1 - open)); }
  g.computeVertexNormals();
}
// Raises the hem of a shirt that ends at `low` by this much at the sides, in a curve.
function hemmed(g, low, high) {
  const p = g.attributes.position, S = THREE.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i) * 1.33, r = x * x + z * z; p.setY(i, y + high * (r < 1e-6 ? 1 : S(x * x / r, .12, .95)) * (1 - S(y, low, low + .3))); }
  g.computeVertexNormals();
}
// Argyle: a row of diamonds right round, with thin lines crossing over them.
function argyle({ patch }, [low, high, count]) {
  const w = Math.PI / count, mid = (low + high) / 2, h = (high - low) / 2, middles = Array.from({ length: count }, (_, k) => Math.PI / 2 + k * 2 * w);   // w, h: half a diamond's width, as an angle, and half its height
  for (const m of middles) patch(12, 6, (v, u) => [m + u * w * (1 - Math.abs(v)), mid + v * h], .009, 'diamond');
  for (const m of middles) for (const s of [-1, 1]) patch(14, 1, (v, u) => [m + s * v * w + u * w * .075, mid + v * h], .013, 'line');
}
// A jacket's front. pockets: ones on both sides, whose flaps come down to a soft point. welt: a plain slit of a pocket on the left of the chest
function tailored({ box, patch, radius }, { pockets = [], welt }) {
  if (welt) { const [a, b, y] = welt; box(a - .003, b + .003, y - .004, y + .0175, .007, 'seam'); box(a, b, y, y + .0145, .011, 'flap'); }
  for (const [x0, x1, y0, y1] of pockets) for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [x0, x1] : [-x1, -x0], e = .005, h = y1 - y0, soft = (w) => (Math.sqrt(w * w + .03) - Math.sqrt(.03)) / (Math.sqrt(1.03) - Math.sqrt(.03));
    box(a - e, b + e, y0 - e, y1 + e, .007, 'seam'); box(a, b, y0, y1, .011, 'pocket'); 
    for (const [more, off, name] of [[e, .0135, 'seam'], [0, .016, 'flap']]) patch(6, 16, (v, u) => { const low = y1 - h * (.14 + .4 * (1 - soft(Math.abs(u)))) - more * 1.3, y = low + (y1 - low) * (v + 1) / 2; return [Math.acos((b + more - (b - a + more * 2) * (u + 1) / 2) / radius(y)), y]; }, off, name);
  }
}
// What else an army jacket has: a button on each pocket's flap, and a thin strap lying along the top of each shoulder. rings: its shape, and off: how far the pockets stand off that
function army(C, rings, her, pockets, off = .017) {
  const L = THREE.MathUtils.mapLinear, on = (x, y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; const [rx, rz] = [1, 2].map((n) => L(y, rings[i][0], rings[i + 1][0], rings[i][n], rings[i + 1][n])), z = rz * Math.sqrt(1 - (x / rx) ** 2); return { z: z + (her ? BUST(x, y) : 0), turn: Math.atan2(x / rx ** 2, z / rz ** 2) }; };
  const [from, to] = her ? [.098, .2] : [.125, .246];
  return [-1, 1].flatMap((s) => {
    const g = new THREE.BoxGeometry(1, .018, her ? .036 : .046, 10, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) + .5; p.setXYZ(i, s * (from + (to - from) * t), p.getY(i) + .406 - .007 * t - .008 * Math.max(0, t - .8) / .2, p.getZ(i) * (t < .05 ? .55 : 1)); } if (s < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; } g.computeVertexNormals();
    return [[g, darker(C.shirt, .8), 2.35], ...pockets.flatMap(([x0, x1, y0, y1]) => { const x = (x0 + x1) / 2, y = y1 - (y1 - y0) * .32, { z, turn } = on(x, y); return button(0, 0, 0, her ? .0085 : .0105, C.buttons).map(([shape, ...more]) => [shape.rotateY(s * turn).translate(s * (x + off * Math.sin(turn)), y, z + off * Math.cos(turn)), ...more]); })];
  });
}
// a collar's front, pulled down by this much into a V this wide to each side
const dip = (g, deep, wide) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setY(i, p.getY(i) - deep * Math.max(0, 1 - Math.abs(p.getX(i)) / wide)); g.computeVertexNormals(); return g; };
const TEE = [[.018, .15, .123], [.03, .162, .134], [.09, .147, .122], [.16, .145, .12], [.26, .166, .13], [.33, .172, .126], [.39, .13, .1], [.43, .072, .07]];
const DRESS = [[-.345, .245, .235], [-.332, .258, .246], [-.3, .249, .237], [-.2, .218, .204], [-.12, .191, .177], [-.05, .168, .154], [.02, .15, .134], [.08, .143, .122]];   // the dress, down from her waist
const LOOSE = [[-.17, .25, .185], [-.15, .278, .205], [-.1, .269, .198], [-.05, .259, .192], [0, .25, .185], [.06, .243, .178], [.17, .2265, .164], [.2, .222, .16], [.33, .215, .145], [.4, .16, .12], [.44, .09, .085]];   // a big t-shirt
const SUIT = [[-.19, .222, .172], [-.175, .24, .186], [-.05, .213, .164], [.06, .206, .156], [.2, .222, .158], [.33, .222, .15], [.375, .168, .124], [.398, .108, .09], [.412, .069, .066]];
// A loose end of the blouse's bow on side s: a flat ribbon that hangs from the knot, widens on the way down and is cut off at a slant, standing a little out from the blouse.
function ribbon(s) {
  const R = 14, N = 4, p = [], index = [], all = (R + 1) * (N + 1), front = (x, y) => { let i = 0; while (i < TEE.length - 2 && TEE[i + 1][0] < y) i++; const [rx, rz] = [1, 2].map((n) => THREE.MathUtils.mapLinear(y, TEE[i][0], TEE[i + 1][0], TEE[i][n], TEE[i + 1][n])); return rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + BUST(x, y); };
  for (const back of [0, .008]) for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
    const v = i / R, u = j / N * 2 - 1, x = .006 + .036 * v + .008 * Math.sin(v * 5) + u * (.009 + .013 * v), y = .368 - (.128 + s * .012 + .012 * u) * v; p.push(s * x, y, Math.max(front(x, y), front(.02, y) - .004) + .02 + .004 * Math.sin(v * 6) - back);
  }
  const quad = (a, b, c, d) => s > 0 ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d), w = N + 1;
  for (let i = 0; i < R; i++) { for (let j = 0; j < N; j++) { const q = i * w + j; quad(q, q + 1, q + w + 1, q + w); quad(all + q, all + q + w, all + q + w + 1, all + q + 1); } const a = i * w, b = a + N; quad(a, a + w, a + w + all, a + all); quad(b, b + all, b + w + all, b + w); }
  for (let j = 0; j < N; j++) { const q = R * w + j; quad(q, q + 1, q + 1 + all, q + all); quad(j, j + all, j + 1 + all, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
// A roomy sweater that puffs out over a snug ribbed band at the waist and wrists, as the cardigan does, with a ribbed crew neck. ribs: how dark the two shades of its ribbing are. baggy: how much wider its sleeves are
const crew = (...ribs) => ({ sleeves: 'long', cuffs: 'dark', ribs, baggy: 1.17, at: [[-.122], [-.008]], dye: (C, her) => (a, y, n) => y < (her ? -.008 : -.122) ? darker(C.shirt, ribs[n % 2]) : C.shirt,
    rings: [[-.19, .222, .17], [-.178, .236, .181], [-.13, .238, .182], [-.105, .262, .199], [-.05, .277, .21], [.04, .272, .204], [.14, .257, .19], [.24, .239, .17], [.33, .217, .15], [.385, .165, .128], [.415, .112, .1], [.425, .09, .085]],
    herRings: [[-.075, .172, .156], [-.063, .182, .166], [-.015, .184, .167], [.01, .202, .179], [.06, .211, .183], [.14, .211, .174], [.2, .208, .166], [.28, .2, .152], [.34, .178, .134], [.385, .135, .11], [.41, .092, .084], [.42, .072, .068]],
    more: (C, her) => { const w = her ? .072 : .088, lean = (g) => g.translate(0, -.42, 0).rotateX(.16).translate(0, .42, .004); return [[lean(loft([[.382, w + .018], [.389, w + .034], [.408, w + .033], [.43, w + .019], [.44, w + .005], [.434, w - .008]], 36)), (x, y, z, n) => darker(C.shirt, ribs[Math.floor(n / 2) % 2])], [lean(loft([[.42, w - .012], [.4385, w - .006], [.446, .05]], 24)), C.skin, 0]]; } }), CREW = crew(.84, .66);
// A big varsity letter on the front, with an edge round it. mid: how high up its middle is, and size: a sixth of its height
function crested({ patch, radius }, letter, { mid, size }) {
  const [wide, shapes] = LETTERS[letter], spot = ([x, y]) => { const Y = mid + (y - 3) * size; return [Math.acos((x - wide / 2) * size / radius(Y)), Y]; };
  for (const [by, off, name] of [[.36, .009, 'crestRim'], [0, .0135, 'crest']]) for (const q of shapes) { const g = grown(q, by);
    for (let i = 1; i < g.length - 1; i += 2) { const [a, b, c, d] = [g[0], g[i], g[i + 1], g[i + 2] ?? g[i + 1]]; patch(3, 3, (v, u) => { const V = (v + 1) / 2, U = (u + 1) / 2; return spot([0, 1].map((n) => (a[n] * (1 - V) + b[n] * V) * (1 - U) + (d[n] * (1 - V) + c[n] * V) * U)); }, off, name); } }
}
// Cables up a knitted sweater: two thick strands twisting round each other, the one going to the right always on top. at: how far round from the front each cable is. tall: how high one twist is, and wide: how far each strand goes to either side, as an angle
function cables({ patch }, { at, low, tall, twists, wide }) {
  for (const m of at) for (let k = 0; k < twists; k++) for (const s of [1, -1]) {
    const over = s * (k % 2 ? -1 : 1) > 0, along = (w) => (v, u) => { const f = (v + 1) / 2; return [Math.PI / 2 + m + s * wide * Math.cos(Math.PI * (k + f)) + u * w, low + (k + f) * tall]; };
    patch(6, 1, along(wide * .82), over ? .0105 : .0065, 'groove'); patch(6, 1, along(wide * .56), over ? .013 : .009, 'cable');
  }
}
const TEE_NECK = [{ front: .399, behind: .426, tall: .012 }, { front: .393, behind: .417, tall: .0105 }];   // how the neck of a t-shirt sits (see `crewneck`), on him and on her
export const TOPS = {
  tee: { name: 'T-Shirt', trim: 'Stripe', logos: true, crew: TEE_NECK, sleeves: 'short', at: [[], ACROSS], dye: (C, her, wide, logo) => (a, y) => logo === 'stripe' && y > (her ? ACROSS[0] : .06) && y < (her ? ACROSS[1] : .17) ? C.stripe : C.shirt },
  stripes: { name: 'Striped Shirt', trim: 'Stripes', sleeves: 'long', banded: true, crew: TEE_NECK, at: [BANDS[0], BANDS[1]], dye: (C, her) => (a, y) => banded(her, y) ? C.stripe : C.shirt },
  // (its hem and cuffs are the athletic sweater's, and so is its baggy body, up to the hood)
  hoodie: { name: 'Hoodie', hooded: true, trim: 'Strings', sleeves: 'long', cuffs: 'dark', ribs: [.7, .7], baggy: CREW.baggy, pouch: [[-.105, .07, .135, .075], [.03, .135, .1, .056]], at: CREW.at,
    rings: [...CREW.rings.slice(0, 9), ...LOOSE.slice(9)], herRings: [...CREW.herRings.slice(0, 9), ...TEE.slice(6)],
    dye: (C, her) => (a, y) => y < (her ? -.008 : -.122) ? darker(C.shirt, .7) : y > .365 && a > 90 ? darker(C.shirt, .1) : C.shirt,
    more: (C, her) => { const k = her ? .84 : 1; return [[print([[0, -.075 * k], [.043 * k, 0], [-.043 * k, 0]], her ? TOPS.hoodie.herRings : TOPS.hoodie.rings, .378, .012, her ? BUST : undefined), darker(C.shirt, .5)], ...hood(C.shirt, k), [loft([[.35, .07 * k, .066 * k, -.006], [.38, .098 * k, .088 * k, -.006]], 24), C.skin, 0], ...[-1, 1].flatMap((s) => [[strand([[s * .045, .4, .105 * k], [s * .052, .34, her ? .142 : .16], [s * .054, .25, her ? .208 : .182]], [.009, .009, .009]), C.stripe], [blob(s * .054, .245, her ? .208 : .182, .013, .018, .013), C.stripe]])]; } },
  // buttoned at the waist and open above, over a shirt. herRings: her shirt's shape, if it isn't the fitted one
  jacket: { name: 'Army Jacket', opens: { Closed: false, Open: true }, under: true, tucks: [[.256, .33, .024], [.286, .34, .02]], buttons: [[], []], placket: [{ half: .029, low: -.2, high: .25, s: -1 }, { half: .024, low: -.068, high: .28, s: 1 }], sleeves: 'long', cuffs: 'turned', low: .034, at: [[.394, .398], [.391, .395]],
    rings: [[-.225, .25, .19], [-.207, .28, .212], [-.15, .272, .203], [-.1, .264, .196], [-.05, .256, .19], [0, .248, .184], [.06, .24, .177], [.17, .2265, .164], [.2, .222, .16], [.33, .215, .145], [.375, .165, .122], [.398, .106, .09], [.412, .069, .066]],
    herRings: [[-.088, .182, .16], [-.074, .195, .171], [-.03, .185, .162], [.03, .171, .146], [.09, .157, .133], [.16, .153, .129], [.26, .173, .138], [.33, .179, .133], [.372, .143, .11], [.395, .092, .081], [.41, .059, .058]],
    front: [{ pockets: [[.07, .168, -.15, -.045], [.062, .148, .085, .182]] }, { pockets: [[.052, .122, -.045, .035], [.046, .112, .122, .198]] }], dye: (C, her) => (a, y) => y > (her ? .395 : .398) ? C.skin : y > (her ? .391 : .394) ? C.under : C.shirt,
    more: (C, her) => { const rings = TOPS.jacket[her ? 'herRings' : 'rings']; 
      return [...lapped(C, rings, her, her ? { low: .28, seam: [.024, .336], under: [[.046, .356], [.078, .394]], half: .024, s: 1, tip: [.062, .312] } : { low: .25, seam: [.03, .326], under: [[.056, .35], [.094, .397]], half: .029, s: -1, tip: [.08, .298] }),
        ...folded(darker(C.shirt, .87), rings, her, her ? { seam: [.026, .34], tip: [.072, .305], high: [.049, .393], rise: .036 } : { seam: [.032, .33], tip: [.092, .29], high: [.061, .397], rise: .038 }), ...army(C, rings, her, TOPS.jacket.front[her ? 1 : 0].pockets)]; } },
  button: { name: 'Bowling Shirt', crisp: true, opens: { Closed: false, Open: 'all' }, trim: 'Stripes', placket: [{ half: .031, low: -.176, high: .398, s: -1, neck: [.316, 2.11] }, { half: .025, low: .012, high: .395, s: 1, neck: [.322, 2.6] }], buttons: [[-.12, -.016, .088, .192, .296, .368], [.07, .147, .225, .302, .366]], sleeves: 'short', at: [[], []],
    rings: [...LOOSE.slice(0, 8), [.33, .215, .145], [.375, .165, .122], [.398, .105, .09], [.412, .067, .066]], herRings: [...TEE.slice(0, 5), [.33, .178, .131], [.37, .145, .11], [.395, .09, .08], [.41, .058, .057]],
    dye: (C, her, wide) => (a) => a > wide * (her ? 2 : 1) && a < wide * (her ? 4 : 3) ? C.stripe : C.shirt,
    more: (C, her) => pointed(C.shirt, TOPS.button[her ? 'herRings' : 'rings'], her, her ? { gap: .01, x: .067, y: .318, fold: SLIM[1] } : { gap: .012, x: .086, y: .31, fold: SLIM[0] }) },
  fitted: { name: 'Fitted T-Shirt', only: 'male', sleeves: 'close', at: [[], []], rings: [[-.11, .186, .146], [-.095, .199, .158], [0, .191, .149], [.12, .186, .143], [.24, .199, .145], [.33, .198, .137], [.39, .154, .118], [.414, .108, .098], [.436, .08, .076]], crew: [{ front: .395, behind: .421, tall: .0115 }], dye: (C) => () => C.shirt },
  // placket: how its front laps over (see there), for him and for her. crisp: with the low, pointed collar. tail: its hem is a curve, this much higher at the sides than in front and behind. opens: the ways its front can be worn, and what `unbuttoned` is in the look for each. With this one's top button undone, that's out of sight, showing a V of skin between a wider collar
  shirt: { name: 'Button-Up', crisp: true, oxford: [true, false], opens: { Closed: false, 'Top Button': true, Open: 'all' }, tail: [.1, .075], placket: [{ half: .031, low: -.222, high: .398, s: -1, neck: [.316, 1.83] }, { half: .025, low: -.121, high: .395, s: 1, neck: [.322, 2.02] }], buttons: [[-.12, -.02, .08, .18, .28, .38], [-.002, .074, .15, .226, .302, .366]], pocket: [[.078, .172, .112, .225], [.056, .122, .134, .212]],
    rings: [[-.215, .252, .19], [-.198, .278, .208], [-.15, .272, .203], [-.1, .264, .196], [-.05, .256, .19], [0, .248, .184], [.06, .243, .178], [.17, .2265, .164], [.2, .222, .16], [.33, .215, .145], [.37, .16, .12], [.388, .1, .088], [.41, .073, .07]],
    herRings: [[-.115, .19, .168], [-.1, .202, .178], [-.03, .186, .163], [.03, .17, .145], [.09, .155, .131], [.16, .151, .127], [.26, .172, .136], [.33, .178, .131], [.37, .145, .11], [.395, .09, .08], [.41, .058, .057]], sleeves: 'long', cuffs: 'turned', cuffButtons: 1, at: [[], []], dye: (C) => () => C.shirt,
    more: (C, her, worn, open, stripe) => { const rings = TOPS.shirt[her ? 'herRings' : 'rings'], ox = her ? undefined : C.buttons;   // (only his collar is an Oxford one)
      return open ? [[print(her ? [[0, -.048], [.044, .041], [-.044, .041]] : [[0, -.054], [.052, .041], [-.052, .041]], rings, .37, typeof stripe === 'object' ? .0115 : .0085, her ? BUST : undefined), C.skin], ...pointed(C.shirt, rings, her, her ? { gap: .034, x: .074, y: .312, open, fold: NARROW } : { gap: .042, x: .094, y: .302, open, studs: C.buttons }, stripe)] : pointed(C.shirt, rings, her, her ? { gap: .01, x: .06, y: .315, fold: NARROW } : { gap: .012, x: .074, y: .305, studs: C.buttons }, stripe); } },
  // a jacket, with a shirt in its opening, and a notched lapel down each side of that. The shirt's collar goes in under the jacket's.
  suit: { name: 'Suit', buttons: [[-.06, .022]], parted: { from: -.08, wide: .115 }, tucks: [[.056, .182, .042]], under: true, front: [{ welt: [.088, .148, .185] }], only: 'male', sleeves: 'long', cuffs: 'under', low: .034, at: [[.398], []], rings: SUIT, dye: (C) => (a, y) => y > .398 ? C.skin : C.shirt,
    more: (C, her, worn) => [[print([[0, -.25], [.044, -.12], [.068, .1], [-.068, .1], [-.044, -.12]], SUIT, .3, .005), C.under], ...[.335, .27, .205, .14].flatMap((y) => { const i = SUIT.findIndex((r) => r[0] >= y); return button(0, y, THREE.MathUtils.mapLinear(y, SUIT[i - 1][0], SUIT[i][0], SUIT[i - 1][2], SUIT[i][2]) + .007, .0105, C.buttons); }), ...notched(darker(C.shirt, .87), SUIT, false, { corners: [[0, .05], [.148, .323], [.104, .336], [.063, .362], [.044, .18]], mid: [.08, .27], seam: [.063, .362], tip: [.108, .341], high: [.068, .397] }),
      ...pointed(C.under, SUIT, false, { gap: .012, x: .05, y: .325, fold: [.402, .43, .4, .41], tuck: .0155 })] },
  // argyle: diamonds in a row right round the middle, with thin lines crossing over them: where it is, for him and for her, and in how many
  knit: { name: 'Argyle', trim: 'Diamonds', argyle: [[.105, .285, 10], [.085, .225, 10]], ...CREW },
  // the same, in a chunky knit: fine ribs all over, and cables up the front and back
  cable: { name: 'Knitted', ...CREW, cables: [[0, .55, -.55, Math.PI, Math.PI - .55, Math.PI + .55], [0, .6, -.6, Math.PI, Math.PI - .6, Math.PI + .6]].map((at, i) => ({ at, wide: .075, tall: .058, ...[{ low: -.115, twists: 8 }, { low: -.003, twists: 6 }][i] })), dye: (C, her) => { const plain = CREW.dye(C, her); return (a, y, n) => y > (her ? -.008 : -.122) && n % 4 > 1 ? darker(C.shirt, .88) : plain(a, y, n); } },
  // and in plain cotton, with smooth cuffs, neck and hem in one darker shade, and a letter on the front if there is one
  crewneck: { name: 'Athletic', trim: 'Letter', lettered: [{ mid: .175, size: .031 }, { mid: .165, size: .0255 }], ...crew(.7, .7) },
  blouse: { name: 'Blouse', only: 'female', sleeves: 'long', billow: true, at: [[], [.05]], dye: (C, her, wide) => (a, y) => y < .05 || a < wide ? darker(C.shirt, .86) : C.shirt,
    more: (C) => [...collar(C.shirt, TEE, true), ...[-1, 1].map((s) => [blob(s * .043, .372, .136, .042, .024, .016, s * .25), C.shirt]), ...[-1, 1].map((s) => [ribbon(s), C.shirt, .85]), [blob(0, .37, .146, .015, .017, .013), C.shirt]] },
  // a loose sweater that buttons down the front, with a V-neck and roomy sleeves to below the elbow. A layer of its own, over a shirt
  cardigan: { name: 'Cardigan', buttons: [[], []], only: 'female', under: true, sleeves: 'loose', layer: CARDIGAN, at: [[], []], dye: (C) => () => C.under },
  sweater: { name: 'Turtleneck', sleeves: 'long', cuffs: 'dark', at: [[-.13], [.055]], dye: (C, her) => (a, y) => y < (her ? .055 : -.13) ? darker(C.shirt) : C.shirt,
    more: (C, her) => { const w = her ? .068 : .082; return [[loft([[.39, w + .024], [.4, w + .038], [.425, w + .038], [.452, w + .032], [.468, w + .02], [.47, w - .01]], 24), darker(C.shirt, .86), .9]]; } },
};
// How his and her legs are dressed. thigh and shin: what's on each, as [shape, colour], for the leg on side s. Bare skin shows under the short ones
const calf = (her) => her ? [[-.35, .04], [-.24, .05, .054], [-.13, .06, .066], [-.02, .056, .06], [.05, .052]] : [[-.35, .046], [-.24, .06, .064], [-.13, .071, .078], [-.02, .066, .07], [.05, .06]];
const bare = (her) => her ? [[-.4, .055], [-.36, .057, .06], [-.2, .074, .078], [-.05, .072, .076], [.03, .043, .048]] : [[-.4, .062], [-.36, .066, .07], [-.2, .082, .088], [-.05, .076, .08], [.03, .045, .05]];
// a sock up to this height: the leg's own shape and a little thicker, with a straight edge. (Barefoot, it's out of sight inside the leg)
const sock = (C, her, top) => { const leg = calf(her), at = (y, more) => { let i = 0; while (i < leg.length - 2 && leg[i + 1][0] < y) i++; const [a, b] = [leg[i], leg[i + 1]], f = Math.max(0, (y - a[0]) / (b[0] - a[0])), v = (n) => (a[n] ?? a[1]) + ((b[n] ?? b[1]) - (a[n] ?? a[1])) * f; if (C.barefoot) more = -.02; return [y, v(1) + more, v(2) + more]; }; return [loft([at(-.37, .007), ...[-.31, -.24, -.18].filter((y) => y < top - .02).map((y) => at(y, .009)), at(top, .011), at(top + .01, .011), at(top + .013, -.006)]), C.socks]; };
// What's under a jacket or a shirt that's worn open: a t-shirt that fits, plain or with one of the LOGOS on it (`inside` in the look)
const INSIDE = { under: true, logos: true, crisp: undefined, oxford: undefined, front: undefined, placket: undefined, tucks: undefined, pin: undefined, plaid: undefined, pocket: undefined, tail: undefined, low: .034, buttons: [[], []], at: [[.06, .17, .398], [...ACROSS, .395]], dye: (C, her, wide, logo) => (a, y) => y > (her ? .395 : .398) ? C.skin : logo === 'stripe' && y > (her ? ACROSS[0] : .06) && y < (her ? ACROSS[1] : .17) ? C.print : C.under, rings: [[-.06, .176, .137], [-.045, .19, .149], ...TOPS.fitted.rings.slice(2).filter(([y]) => y < .33), [.33, .19, .132], [.375, .15, .112], [.398, .098, .084], [.412, .066, .063]], herRings: [...TEE.filter(([y]) => y < .3), [.33, .16, .12], [.372, .124, .098], [.395, .082, .073], [.41, .055, .054]] };
// The jacket undone: a layer hanging open over that. open: as the cardigan's, for him and for her
TOPS.jacket.undone = { ...TOPS.jacket, ...INSIDE,
  layer: [[TOPS.jacket.rings, .088, .125, .085], [TOPS.jacket.herRings, .06, .085, .066]].map(([rings, chest, hem, neck], i) => ({ rings, pockets: [[[.132, .212, -.15, -.045], [.128, .196, .085, .182]], [[.09, .146, -.045, .035], [.088, .14, .122, .198]]][i], side: TOPS.jacket.buttons[i], open: (y) => y > .3 ? THREE.MathUtils.mapLinear(y, .3, .412, chest, neck) : THREE.MathUtils.mapLinear(y, .3, rings[0][0], chest, hem) })),
  more: (C, her) => { const rings = TOPS.jacket[her ? 'herRings' : 'rings']; return [
    ...folded(darker(C.shirt, .87), rings, her, { off: .016, ...(her ? { seam: [.054, .35], tip: [.1, .31], high: [.047, .393], rise: .036 } : { seam: [.078, .345], tip: [.142, .3], high: [.062, .397], rise: .038 }) }), ...army(C, rings, her, TOPS.jacket.undone.layer[her ? 1 : 0].pockets, .023)]; } };
TOPS.pinstripe = { ...TOPS.shirt, name: 'Striped Button-Up', trim: 'Stripes', more: (C, her, worn, open) => TOPS.shirt.more(C, her, worn, open, C.stripe), pin: [[-.196, .392, .02], [-.096, .39, .026]] };   // pin: thin stripes from this height up to this one, and half how wide each is, as an angle
TOPS.plaid = { ...TOPS.shirt, name: 'Plaid Button-Up', trim: 'Plaid', more: (C, her, worn, open) => TOPS.shirt.more(C, her, worn, open, plaidHues(C)), plaid: [[-.196, .392, .118], [-.096, .39, .098]] };   // plaid: from this height up to this one, and how far apart its bands are
// The shirts undone all the way, in the same way. side: its buttons, down one edge. tail, pin: as on the shirt itself. band: a stripe down each front, from this square of the sheet to that one
for (const id of ['shirt', 'pinstripe', 'plaid', 'button']) {
  const top = TOPS[id], bowling = id === 'button', slim = (y) => .014 * THREE.MathUtils.smoothstep(y, .03, .09), roomy = bowling ? top.herRings.map(([y, a, b]) => [y, ...[a, b].map((v) => v + .011 * (1 - THREE.MathUtils.smoothstep(y, .3, .38)))]) : top.herRings;   // (hers are close enough that the t-shirt has to be a closer fit too)
  top.undone = { ...top, ...INSIDE, herRings: INSIDE.herRings.map(([y, a, b]) => [y, a - slim(y) * (y < .37 ? 1 : 0), b - slim(y) * (y < .37 ? 1 : 0)]),
    layer: [[top.rings, .08, .118, .066], [roomy, .058, .084, .05]].map(([rings, chest, hem, neck], i) => ({ rings, side: top.buttons[i].filter((y) => y < .29 && y > rings[0][0] + .1), tail: top.tail?.[i], pin: top.pin?.[i], plaid: top.plaid?.[i], pocket: top.pocket && [[.114, .19, .11, .212], [.08, .13, .135, .205]][i], band: bowling && [4, 10], open: (y) => y > .3 ? THREE.MathUtils.mapLinear(y, .3, .412, chest, neck) : THREE.MathUtils.mapLinear(y, .3, rings[0][0], chest, hem) })),
    more: (C, her) => pointed(C.shirt, her ? roomy : top.rings, her, { open: true, ...(her ? { gap: .046, x: .084, y: .31 } : { gap: .06, x: .112, y: .3 }), ...(bowling ? { fold: SLIM[her ? 1 : 0] } : her ? { fold: NARROW } : { studs: C.buttons }) }, id === 'pinstripe' ? C.stripe : id === 'plaid' ? plaidHues(C) : undefined) };
}
// How a top's front is worn, given `unbuttoned` in the look: one of the values in its `opens`. And whether that's all the way open
export const fastened = (top, how) => { const ways = Object.values(top.opens || { Closed: false }); return ways.includes(how) ? how : how === 'all' && ways.length > 1; }, undone = (top, how) => !!top.undone && fastened(top, how) === Object.values(top.opens).at(-1);
// A skirt down to her ankles (its cloth is `gown`), plain or with stripes round it
const ANKLE_LONG = { only: 'female', short: true, skirt: true, long: true, thigh: (C) => [[loft(bare(true)), C.skin]], shin: (C) => [[loft(calf(true)), C.skin], sock(C, true, -.13)] };
// Cloth for dress pants: a loft in the pants' colour, or in plaid, which runs on from one piece of them to the next. down: how high the loft's joint is over the hips. around: how often the plaid goes round it.
// crease: pressed in, in front and behind, as a ridge with a thin line down it
function trouser(C, rings, { down = 0, around = 5, crease = true, plaid }) {
  const TALL = .125, TURN = Math.PI * 2, thin = .035, rows = plaid ? checks(-TALL * 7, TALL * 2, TALL) : [], all = plaid ? cut(rings, rows.map(([y]) => y - down)) : rings;
  let cols = plaid ? Array.from({ length: around }, (_, n) => CHECK.map(([f, kind]) => [(n + f) / around * TURN, kind])).flat() : Array.from({ length: 24 }, (_, i) => [i / 24 * TURN, 0]);
  if (crease) for (const m of [TURN / 4, TURN * 3 / 4]) { const kind = cols.filter(([a]) => a <= m).at(-1)[1], after = cols.filter(([a]) => a <= m + thin).at(-1)[1]; cols = [...cols.filter(([a]) => Math.abs(a - m) > thin + .012), [m - thin, kind, true], [m + thin, after]].sort((a, b) => a[0] - b[0]); }
  const N = cols.length, g = loft(all, N), p = g.attributes.position, hues = plaid && { stripe: C.side, line: C.checks, mix: new THREE.Color(C.pants).lerp(new THREE.Color(C.side), .5).getHex() };
  all.forEach(([y, rx, rz = rx, cz = 0], i) => cols.forEach(([a], j) => { const near = crease ? Math.min(Math.abs(a - TURN / 4), Math.abs(a - TURN * 3 / 4)) : 1, out = near < thin + .01 ? 1 + .07 * THREE.MathUtils.smoothstep(-y - down, .05, .16) : 1; p.setX(i * N + j, rx * Math.cos(a)); p.setZ(i * N + j, cz + rz * Math.sin(a) * out); }));
  g.computeVertexNormals();
  return [g, (x, y, z, n) => { const row = Math.floor(n / 2 / N), [, kind, line] = cols[Math.floor(n / 2) % N]; if (row >= all.length - 1) return C.pants; let hex = C.pants; if (plaid) { const h = (all[row][0] + all[row + 1][0]) / 2 + down; let k = 0; while (k < rows.length - 1 && rows[k + 1][0] <= h) k++; hex = hues[meeting(rows[k][1], kind)] ?? C.pants; } return line ? darker(hex, .7) : hex; }];
}
// Dress pants: trim and straight, pressed, and with a hem that just rests on the shoes
const dressy = (plaid) => ({ pressed: { plaid },
  thigh: (C, her) => [trouser(C, her ? [[-.41, .08, .084], [-.36, .085, .09], [-.2, .097, .103], [-.12, .093, .097], [-.04, .073, .077], [.03, .043, .048]] : [[-.41, .099, .104], [-.36, .105, .11], [-.2, .115, .119], [-.12, .102, .106], [-.04, .076, .08], [.03, .045, .05]], { plaid })],
  shin: (C, her) => { const k = her ? .8 : 1, [g, dye] = trouser(C, [[-.379, .1, .11], [-.372, .118, .13, .004], [-.34, .117, .128, .003], [-.25, .109, .117], [-.15, .104, .11], [-.02, .104, .109], [.05, .096, .1]].map(([y, x, z, c = 0]) => [y, x * k, z * (her && y < -.2 ? .88 : k), c + (her && y < -.2 ? .006 : 0)]), { down: -THIGH, plaid }); return [[cuff(g), dye]]; } });
export const BOTTOMS = {

  pants: { name: 'Baggy Pants', hers: 'Bellbottoms' },
  straight: { name: 'Straight-Leg Pants',
    thigh: (C, her) => { const k = her ? .83 : 1; return [[loft([[-.41, .111 * k, .116 * k], [-.36, .117 * k, .122 * k], [-.2, .121 * k, .125 * k], [-.12, .103 * k, .107 * k], [-.04, .075, .079], [.03, .044, .049]], 20), C.pants]]; },
    shin: (C, her) => { const k = her ? .83 : 1; return [[cuff(loft([[-.378, .108 * k, .118 * k], [-.37, .13 * k, .142 * k, .006], [-.342, .134 * k, .146 * k, .006], [-.32, .116 * k, .125 * k, .003], [-.297, .127 * k, .137 * k, .003], [-.272, .125 * k, .134 * k], [-.25, .114 * k, .121 * k], [-.15, .116 * k, .122 * k], [-.02, .117 * k, .122 * k], [.05, .105 * k, .11 * k]], 28)), C.pants]]; } },
  // wider than those all the way down, and a little more so towards the hem, which only just meets the shoe: it hangs clean, with no folds
  wide: { name: 'Wide-Leg Pants',
    thigh: (C, her) => { const k = her ? .84 : 1; return [[loft([[-.41, .126 * k, .131 * k], [-.36, .13 * k, .135 * k], [-.2, .124 * k, .128 * k], [-.12, .104 * k, .108 * k], [-.04, .075, .079], [.03, .044, .049]], 28), C.pants]]; },
    shin: (C, her) => { const k = her ? .84 : 1; return [[loft([[-.344, .144, .152], [-.339, .16, .168], [-.2, .148, .155], [-.02, .131, .136], [.05, .116, .121]].map(([y, x, z]) => [y, x * k, z * k]), 28), C.pants]]; } },
  jeans: { name: 'Rolled Jeans', rolled: true,
    thigh: (C, her) => [[loft(her ? [[-.41, .074, .078], [-.36, .078, .083], [-.2, .092, .098], [-.12, .091, .095], [-.04, .073, .077], [.03, .043, .048]] : [[-.41, .095, .1], [-.36, .1, .106], [-.2, .11, .114], [-.12, .1, .104], [-.04, .076, .08], [.03, .045, .05]]), C.pants]],
    shin: (C, her) => { const k = her ? .8 : 1; return [[loft([[-.27, .088 * k, .092 * k], [-.15, .092 * k, .097 * k], [-.02, .097 * k, .102 * k], [.05, .088 * k, .094 * k]]), C.pants], [loft([[-.309, .096 * k, .1 * k], [-.306, .1055 * k, .1095 * k], [-.232, .1035 * k, .1075 * k], [-.229, .094 * k, .098 * k]], 24), new THREE.Color(C.pants).lerp(new THREE.Color(WHITE), .45).getHex()], sock(C, her, -.29)]; } },
  // the straight-leg pants in denim, as wide as those, falling straight to a deep turn-up that ends just above the shoe
  cuffed: { name: 'Cuffed Jeans', rolled: true,
    thigh: (C, her) => BOTTOMS.straight.thigh(C, her),
    shin: (C, her) => { const k = her ? .83 : 1, size = (rings) => rings.map(([y, x, z]) => [y, x * k, z * k]); return [[loft(size([[-.27, .095, .1], [-.247, .101, .106], [-.236, .116, .121], [-.15, .1165, .1215], [-.02, .117, .122], [.05, .105, .11]]), 28), C.pants],
      [loft(size([[-.318, .116, .121], [-.314, .1285, .1335], [-.239, .1275, .1325], [-.234, .115, .12]]), 28), new THREE.Color(C.pants).lerp(new THREE.Color(WHITE), .45).getHex()], sock(C, her, -.28)]; } },
  dress: { name: 'Dress Pants', ...dressy(false) },
  dressPlaid: { name: 'Plaid Dress Pants', side: 'Plaid', ...dressy(true) },
  // as baggy as his own, with a big pocket on the outside of each leg
  cargo: { name: 'Cargo Pants',
    thigh: (C, her, s) => { const k = her ? .84 : 1; return [[loft([[-.41, .124 * k, .128 * k], [-.36, .13 * k, .134 * k], [-.2, .126 * k, .13 * k], [-.12, .104 * k, .108 * k], [-.04, .076, .08], [.03, .044, .049]], 20), C.pants], [pad(.036, .076, .076).translate(s * .134 * k, -.288, .004), darker(C.pants, .92), .9], [pad(.042, .024, .083).translate(s * .136 * k, -.222, .004), darker(C.pants, .78), .9], [blob(s * (.136 * k + .041), -.23, .004, .007, .011, .011), darker(C.pants, .4), .2]]; },
    shin: (C, her) => { const k = her ? .84 : 1; return [[cuff(loft([[-.385, .15, .16], [-.378, .192, .204, .008], [-.335, .196, .208, .008], [-.305, .168, .178, .004], [-.275, .18, .191, .004], [-.24, .174, .184], [-.215, .15, .158], [-.185, .158, .166], [-.13, .15, .156], [-.02, .13, .134], [.06, .11, .116]].map(([y, x, z, c = 0]) => [y, x * k, z * k, c]), 28)), C.pants]]; } },
  shorts: { name: 'Shorts', short: true,
    thigh: (C, her) => [[loft(bare(her)), C.skin], [loft(her ? [[-.215, .1, .104], [-.205, .114, .118], [-.12, .102, .106], [-.04, .075, .079], [.03, .043, .048]] : [[-.325, .135, .14], [-.312, .152, .158], [-.2, .132, .137], [-.12, .108, .112], [-.04, .076, .08], [.03, .045, .05]]), C.pants]],
    shin: (C, her) => [[loft(calf(her)), C.skin], sock(C, her, -.22)] },
  // down to the knee, roomier than those, and with the cargo pants' pockets
  cargoShorts: { name: 'Cargo Shorts', short: true,
    thigh: (C, her, s) => { const k = her ? .84 : 1, up = her ? .066 : -.008, out = her ? .114 : .145, at = (g, x, y) => g.translate(s * (out + x), y + up, .004), meet = (g) => { const p = g.attributes.position, K = her ? .84 : .85; for (let i = 0; i < p.count; i++) if (s * p.getX(i) < 0) p.setX(i, p.getX(i) * (1 + (K - 1) * THREE.MathUtils.smoothstep(-p.getY(i), .06, .2))); g.computeVertexNormals(); return g; };   // (the legs are less wide on the inside, so that there's a line where they meet)
      return [[loft(bare(her)), C.skin],
      [meet(loft(her ? [[-.292, .108, .112], [-.28, .123, .128], [-.17, .111, .116], [-.1, .098, .102], [-.04, .075, .079], [.03, .043, .048]] : [[-.394, .147, .152], [-.38, .164, .17], [-.24, .143, .148], [-.12, .11, .114], [-.04, .076, .08], [.03, .045, .05]], 20)), C.pants, 1],
      [at(pad(.036, .072 * k, .076 * k), 0, -.285), darker(C.pants, .92), .9], [at(pad(.042, .024 * k, .083 * k), .002, -.285 + .063 * k), darker(C.pants, .78), .9], [blob(s * (out + .043), -.285 + .055 * k + up, .004, .007, .011, .011), darker(C.pants, .4), .2]]; },
    shin: (C, her) => [[loft(calf(her)), C.skin], sock(C, her, -.22)] },
  track: { name: 'Track Pants', side: true, elastic: true,
    thigh: (C, her) => { const k = her ? .82 : 1; return [[loft([[-.41, .108 * k, .112 * k], [-.36, .114 * k, .118 * k], [-.2, .118 * k, .122 * k], [-.12, .102 * k, .106 * k], [-.04, .076, .08], [.03, .045, .05]], 28), 'side']]; },
    shin: (C, her) => { const k = her ? .82 : 1, h = her ? .92 : 1; return [[loft([[-.318, .1 * h, .104 * h], [-.3, .112 * h, .1165 * h], [-.265, .118 * k, .122 * k], [-.15, .108 * k, .112 * k], [-.02, .11 * k, .114 * k], [.05, .1 * k, .104 * k]], 28), 'side'], [loft([[-.285, .05 * h, .056 * h], [-.3, .064 * h, .074 * h, .002], [-.338, .086 * h, .108 * h, .013], [-.343, .092 * h, .115 * h, .013], [-.337, .097 * h, .12 * h, .013], [-.315, .096 * h, .115 * h, .011], [-.308, .088 * h, .106 * h, .01]], 28), darker(C.pants)]]; } },   // its elastic goes over the top of the shoe, and is hollow underneath
  pleated: { name: 'Pleated Skirt', only: 'female', short: true, skirt: true, pleats: true, thigh: (C) => [[loft(bare(true)), C.skin]], shin: (C) => [[loft(calf(true)), C.skin], sock(C, true, -.13)] },
  long: { name: 'Long Skirt', ...ANKLE_LONG },
  striped: { name: 'Striped Long Skirt', side: 'Stripes', ...ANKLE_LONG },
  skirt: { name: 'Skirt', only: 'female', short: true, skirt: true, thigh: (C) => [[loft(bare(true)), C.skin]], shin: (C) => [[loft(calf(true)), C.skin], sock(C, true, -.13)] },
};
// how far forward the front of a shoe's loft is, this far to the side and this high
const onto = (rings, x, y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; const [rx, rz, z] = [1, 2, 3].map((n) => THREE.MathUtils.mapLinear(y, rings[i][0], rings[i + 1][0], rings[i][n], rings[i + 1][n])); return z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); };
// A shoe's tongue: it shows between the two sides, from this low to this high and wider towards the top, and stands up out of the shoe (its last shape: left out under a turn-up, which it would poke through)
function tongue(rings, [low, high], [narrow, wide], k, hex) {
  const R = 12, N = 6, p = [], index = [], side = [];
  for (let j = 0; j <= R; j++) { const y = low + (high - low) * j / R, w = (narrow + (wide - narrow) * j / R) * k; for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * w; p.push(x, y, onto(rings, x, y) + .0022); } side.push([w, y, onto(rings, w, y) + .002]); }
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i, w = q + N + 1; index.push(q, q + 1, w, q + 1, w + 1, w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals();
  return [[g, hex, 0], [strand([...side.toReversed(), ...side.map(([x, y, z]) => [-x, y, z])], Array(2 * R + 2).fill(.0026)), INK, 0], [blob(0, 0, 0, .043 * k, .042, .011).rotateX(-.2).translate(0, .066, .003 + .091 * k), hex, .6]];
}
// Laces across the front of a shoe's loft, `wide` to each side, at these heights. bow: tied at the top with its ends hanging down, 2 being a big one. shade: with a shadow under each, for where they lie flat to the view and their outline is hidden
const laces = (C, rings, heights, wide, bow, shade) => {
  const hex = C.laces;
  const out = (y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; return THREE.MathUtils.mapLinear(y, rings[i][0], rings[i + 1][0], rings[i][2] + rings[i][3], rings[i + 1][2] + rings[i + 1][3]); };
  const list = heights.map((y) => [strand([[-wide, y - .004, out(y) - wide * .28], [0, y + .002, out(y) + .003], [wide, y - .004, out(y) - wide * .28]], [.0062, .0068, .0062]), hex]);
  if (shade) list.unshift(...heights.map((y) => [strand([[-wide - .003, y - .0085, out(y) - wide * .28 - .001], [0, y - .003, out(y) - .0015], [wide + .003, y - .0085, out(y) - wide * .28 - .001]], [.0088, .0092, .0088]), INK, 0]));
  const ends = (s, y, down, aside) => [strand([[.003, 0], [.3, .22], [.68, .6], [1, 1]].map(([a, d]) => { const x = s * a * aside, h = y - d * down; return [x, h, onto(rings, x, h) + (bow === 2 ? .0155 : .0115)]; }), [.0052, .0052, .0055, .0068]), hex, .36];   // a loose end, lying down the front from the knot
  if (bow === 2) {
    const y = heights.at(-1) + .004, z = out(y) + .006;
    for (const s of [-1, 1]) list.push([strand([[.003, 0], [.015, .01], [.033, .008], [.05, -.009], [.058, -.032], [.051, -.041], [.036, -.03], [.016, -.009], [.003, 0]].map(([a, b]) => [s * a, y + b, onto(rings, a, y + b) + .009]), Array(9).fill(.0053)), hex, .3], ends(s, y, .078, .03));
    list.push([blob(0, y + .003, z + .008, .01, .01, .009), hex, .36]);
  } else if (bow) { const y = heights.at(-1) + .004, z = out(y); for (const s of [-1, 1]) list.push([strand([[.003, 0], [.018, .006], [.036, -.001], [.051, -.016], [.055, -.027], [.046, -.029], [.031, -.021], [.014, -.008], [.003, 0]].map(([a, b]) => [s * a, y + .004 + b, onto(rings, a, y + b) + .007]), Array(9).fill(.005)), hex, .3], ends(s, y, Math.min(.04, y + .006), .034)); list.push([blob(0, y + .003, z + .01, .0095, .009, .009), hex, .3]); }   // two open loops, long and drooping
  return list;
};
// Laces that cross over each other all the way up, from one height to another: so many crossings, evenly spaced along the shoe, wide and flat.
const evenly = (rings, low, high, times) => { const at = Array.from({ length: 41 }, (_, i) => low + (high - low) * i / 40), far = [0]; for (let i = 1; i < 41; i++) far.push(far[i - 1] + Math.hypot(at[i] - at[i - 1], onto(rings, 0, at[i]) - onto(rings, 0, at[i - 1]))); return Array.from({ length: times + 1 }, (_, n) => { const d = far[40] * n / times; let i = 0; while (i < 39 && far[i + 1] < d) i++; return THREE.MathUtils.mapLinear(d, far[i], far[i + 1], at[i], at[i + 1]); }); };
const crossed = (C, rings, low, high, times, wide, thick = .0052) => evenly(rings, low, high, times).slice(1).flatMap((to, i, all) => [-1, 1].map((s) => [strand([-1, -.5, 0, .5, 1].map((u) => { const from = i ? all[i - 1] : low, x = s * u * wide, y = from + (to - from) * (u + 1) / 2; return [x, y, onto(rings, x, y) + .003 + (s > 0 ? .005 * (1 - u * u) : 0)]; }), Array(5).fill(thick)), C.laces, .3]));
// The height that's this far down the front of a shoe's loft from another, along its slope
const down = (rings, y, far) => { while (far > 0) { far -= Math.hypot(.0005, onto(rings, 0, y - .0005) - onto(rings, 0, y)); y -= .0005; } return y; };
// A simple bow of two soft loops and two loose ends, drooping down the front of a shoe's loft
const loops = (C, rings, y, k) => [...[-1, 1].map((s) => [strand([[.004, 0], [.028, .008], [.056, .004], [.076, -.01], [.083, -.027], [.075, -.035], [.062, -.026], [.038, -.005], [.004, 0]].map(([a, b]) => [s * a * k, y + b * k, onto(rings, a * k, y + b * k) + .009]), Array(9).fill(.0064)), C.laces, .36]), ...[-1, 1].map((s) => [strand([[.004, 0], [.034, -.006], [.047, -.02], [.053, -.039], [.054, -.052]].map(([a, b]) => [s * a * k, y + b * k, onto(rings, a * k, y + b * k) + .0065]), [.0046, .0046, .0046, .005, .0056]), C.laces, .36]), [blob(0, y, onto(rings, 0, y) + .011, .0125, .011, .011), C.laces, .36]];
// A toecap on a shoe's loft: a layer this far off it, over everything in front of `from`, and the line along its edge.
function toecap(rings, from, off, hex) {
  const at = (y) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < y) i++; const [a, b] = [rings[i], rings[i + 1]], f = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * f); };
  let low = rings[0][0], high = rings.at(-1)[0]; for (let n = 0; n < 30; n++) { const y = (low + high) / 2, [, rz, z] = at(y); if (z + rz > from) low = y; else high = y; }   // how far up the shoe it goes
  const R = 10, N = 20, p = [], index = [], edge = [];
  for (let j = 0; j <= R; j++) { const y = rings[0][0] + (low - rings[0][0]) * Math.sin(j / R * Math.PI / 2), [rx, rz, z] = at(y), a = Math.acos(Math.min(1, (from - z) / rz)); for (let i = 0; i <= N; i++) { const b = (i / N * 2 - 1) * a; p.push((rx + off) * Math.sin(b), y + off * .6 * j / R, z + (rz + off) * Math.cos(b)); } if (j < R) edge.push(p.slice(-3)); }
  const line = [...edge, p.slice(-3), ...edge.toReversed().map(([x, y, z]) => [-x, y, z])];
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i, w = q + N + 1; index.push(q, q + 1, w, q + 1, w + 1, w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); return [[g, hex, 0], [strand(line, Array(line.length).fill(.0032)), INK, 0]];
}
// k: how big the shoe is, his being 1. bottom: what's worn with it. bare: worn without socks. leg: the part that's round the shin, when no pants cover it
// A ring of a boot, reaching this far forward, with its back in one upright line (or this much further out)
const upright = (y, rx, front, k, out = 0) => { const back = -.087 * k - out; return [y, rx, (front - back) / 2, (front + back) / 2]; };
// The colour of the laces in a look that doesn't say: pale, or dark in pale shoes
export const lacesFor = (look, base) => { const shoes = look.colors?.shoes ?? base.colors.shoes; return new THREE.Color(shoes).getHSL({}).l > .55 ? 0x35304a : 0xfff3dc; };
// The strap a boot is pulled on by: a flat loop that stands up behind it, from the outside over to the inside, so that it's open to the sides. y: the top of the boot, and back: how far behind the leg that is
const pull = (y, back, hex) => [strand([[-.046, .004], [-.014, -.006], [.012, -.018], [.03, -.017], [.039, -.003], [.03, .011], [.01, .014], [-.012, .014]].map(([h, z]) => [0, y + h, z - back]), Array(8).fill(.005)).scale(2.5, 1, 1), hex, .4];
// And the colour of the outline round a letter of this colour: dark round a pale one, or pale round a dark one
export const edgeFor = (hex) => new THREE.Color(hex).getHSL({}).l > .42 ? INK : 0xfff3dc;
export const SHOES = {
  // the plainest of them, which everyone starts in (its shape is with the legs): one lace straight across, two slim crossings above it, and a bow of two big loops with its ends hanging down
  sneakers: { name: 'Sneakers', laces: true },
  cartoon: { name: 'Cartoon' },   // the same shoe without any laces
  // canvas, with a flat-sided rubber sole and toecap, a straight heel, and laces all the way down
  hightops: { name: 'High-Tops', laces: true, leg: (C, k) => { const shaft = [[-.36, .056 * k, .062 * k, -.005 * k], [-.31, .074 * k, .082 * k, -.001 * k], [-.235, .072 * k, .079 * k, -.004 * k], [-.225, .06 * k, .066 * k, -.004 * k]];
      return [[loft(shaft, 24), C.shoes], ...[-1, 1].map((s) => [new THREE.CylinderGeometry(.023, .023, .006, 20).rotateZ(Math.PI / 2).translate(s * (.0735 * k + .001), -.285, 0), WHITE, .4]), ...laces(C, shaft, [-.322, -.298, -.274, -.25], .03 * k)]; },
    build: (C, k, bottom) => { const top = [[-ANKLE + .03, .112 * k, .19 * k, .103 * k], [-.02, .11 * k, .178 * k, .092 * k], [.02, .092 * k, .1275 * k, .0425 * k], [.06, .072 * k, .08 * k, -.004 * k]];
      return [[loft(top, 28), C.shoes], ...toecap(top, .183 * k, .007, WHITE), ...laces(C, top, bottom.elastic ? [.018] : [.018, .032, .046], .032 * k),
        [loft([[-ANKLE, .119 * k, .202 * k, .103 * k], [-ANKLE + .003, .1225 * k, .2055 * k, .103 * k], [-ANKLE + .035, .1225 * k, .2055 * k, .103 * k], [-ANKLE + .037, .11 * k, .19 * k, .103 * k]], 32), SOLE]]; } },
  dress: { name: 'Leather Shoes', laces: true, build: (C, k, bottom) => { const top = [[-ANKLE + .022, .097 * k, .207 * k, .114], [-.034, .099 * k, .203 * k, .111], [-.01, .09 * k, .177 * k, .087], [.022, .074 * k, .122 * k, .036], [.05, .064 * k, .078 * k, 0], [.066, .058 * k, .064 * k, -.008]], upper = loft(top, 32), p = upper.attributes.position, S = THREE.MathUtils.smoothstep;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setY(i, y - .034 * S(y, -.005, .06) * S(Math.abs(x) / Math.hypot(x, z || 1e-6), .55, 1)); } upper.computeVertexNormals();   // the opening dips at the sides
    return [[upper, C.shoes], ...toecap(top, .03 + .226 * k, .007, C.shoes), ...tongue(top, [-.012, .05], [.014, .03], k, darker(C.shoes, .72)).slice(0, bottom.rolled ? -1 : 3), ...laces(C, top, [-.006, .004, .014, .024, .034], .031 * k, true),
      [loft([[-ANKLE + .008, .1 * k, .21 * k, .115], [-ANKLE + .013, .106 * k, .218 * k, .115], [-ANKLE + .027, .105 * k, .216 * k, .115]], 24), 0x35283f], [loft([[-ANKLE, .064 * k, .06 * k, -.03], [-ANKLE + .03, .068 * k, .062 * k, -.03]], 20), 0x35283f]]; } },
  // slip-ons: a low opening, a raised seam round the toe, and a strap across the top with a slot in it
  loafers: { name: 'Loafers', build: (C, k) => {
    const top = [[-ANKLE + .022, .097 * k, .203 * k, .112], [-.036, .099 * k, .2 * k, .11], [-.014, .091 * k, .178 * k, .089], [.008, .08 * k, .142 * k, .056], [.024, .073 * k, .11 * k, .026]], rim = top.at(-1);
    const on = (x, z) => { let a = top[0][0], b = rim[0]; for (let n = 0; n < 24; n++) { const y = (a + b) / 2, i = Math.max(0, top.findIndex((r) => r[0] >= y) - 1); if (Math.abs(x) < THREE.MathUtils.mapLinear(y, top[i][0], top[i + 1][0], top[i][1], top[i + 1][1]) && onto(top, x, y) > z) a = y; else b = y; } return a; };   // how high the shoe is there
    const seam = Array.from({ length: 25 }, (_, i) => { const a = (i / 24 * 2 - 1) * Math.PI * .5, x = .067 * k * Math.sin(a), z = .165 * k + .11 * k * Math.cos(a) ** .8; return [x, on(x, z) + .004, z]; });
    const N = 18, M = 4, p = [], index = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const x = (i / N * 2 - 1) * .09 * k, z = (.135 + .046 * j / M) * k, y = on(x, z), out = new THREE.Vector2(x, (y + .05) * 1.3).normalize().multiplyScalar(j % M ? .012 : .009); p.push(x + out.x, y + out.y, z); if (i < N && j < M) { const q = i * (M + 1) + j; index.push(q, q + 1, q + M + 2, q, q + M + 2, q + M + 1); } }
    const strap = new THREE.BufferGeometry(); strap.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); strap.setIndex(index); strap.computeVertexNormals();
    const edge = Array.from({ length: 29 }, (_, i) => { const a = i / 28 * Math.PI * 2; return [rim[1] * Math.sin(a), rim[0] + .001, rim[3] + rim[2] * Math.cos(a)]; }), slot = .158 * k;
    return [[loft(top, 32), C.shoes], [strand(edge, Array(29).fill(.0052)), darker(C.shoes, .78), .3], [strand(seam, Array(25).fill(.0062)), darker(C.shoes, .66), .5], [strap, darker(C.shoes, .66), .7], [blob(0, on(0, slot) + .012, slot, .025 * k, .0035, .0085), INK, 0],
      [loft([[-.02, .07 * k, .118 * k, .036], [.012, .069 * k, .104 * k, .024], [.036, .062 * k, .078 * k, .006], [.07, .052 * k, .056 * k, -.006]], 24), C.socks, .35],
      [loft([[-ANKLE + .008, .1 * k, .206 * k, .113], [-ANKLE + .013, .106 * k, .214 * k, .113], [-ANKLE + .027, .105 * k, .212 * k, .113]], 28), 0x35283f], [loft([[-ANKLE, .064 * k, .06 * k, -.03], [-ANKLE + .03, .068 * k, .062 * k, -.03]], 20), 0x35283f]]; } },
  // leather lace-ups: a slim foot with a toecap, an even sole, a straight back, and a close shaft with a cuff round the top
  boots: { name: 'Combat Boots', laces: true, leg: (C, k) => { const shaft = [upright(-.36, .062 * k, .07 * k, k), upright(-.325, .064 * k, .074 * k, k), upright(-.26, .0725 * k, .0785 * k, k), upright(-.19, .0825 * k, .0865 * k, k)];
      return [[loft(shaft, 24), C.shoes], [loft([[-.212, .077 * k, .084 * k, -.003], [-.208, .086 * k, .093 * k, -.003], [-.186, .087 * k, .094 * k, -.003], [-.182, .07 * k, .077 * k, -.003]], 24), darker(C.shoes, .7)], pull(-.182, .097 * k, darker(C.shoes, .55)), ...laces(C, [...shaft.slice(0, 3), upright(-.216, .08 * k, .0835 * k, k), [-.208, .086 * k, .093 * k, -.003], [-.18, .087 * k, .094 * k, -.003]], [-.198], .024 * k, 2), ...crossed(C, [...shaft.slice(0, 3), upright(-.216, .08 * k, .0835 * k, k), [-.208, .086 * k, .093 * k, -.003], [-.18, .087 * k, .094 * k, -.003]], -.326, -.204, 3, .035 * k)]; },   // right up to the top, where they're tied
    build: (C, k) => { const top = [upright(-ANKLE + .028, .095 * k, .11 + .2 * k, k), upright(-.034, .096 * k, .106 + .194 * k, k), upright(-.008, .087 * k, .074 + .162 * k, k), upright(.02, .075 * k, .034 + .118 * k, k), upright(.048, .067 * k, .006 + .086 * k, k), upright(.075, .062 * k, .072 * k - .002, k)];
      return [[loft(top, 24), C.shoes], [blob(0, -.043, .1 + .142 * k, .083 * k, .034, .074 * k), darker(C.shoes, .78)], ...crossed(C, top, .006, .052, 3, .035 * k),
        [loft([upright(-ANKLE + .034, .1 * k, .111 + .206 * k, k, .006), upright(-ANKLE + .037, .105 * k, .111 + .212 * k, k, .01), upright(-ANKLE + .046, .104 * k, .111 + .21 * k, k, .009)], 28), darker(C.shoes, .5)], [loft([upright(-ANKLE, .101 * k, .112 + .208 * k, k, .009), upright(-ANKLE + .003, .104 * k, .112 + .212 * k, k, .012), upright(-ANKLE + .036, .104 * k, .112 + .212 * k, k, .012)], 28), 0x35283f]]; } },
  // Chelsea boots: a slim foot that runs out to a point, a stretchy panel up each side of the ankle, a tab behind to pull them on by, and a low heel
  chelsea: { name: 'Chelsea Boots', leg: (C, k) => {
    const shaft = [upright(-.365, .062 * k, .07 * k, k), upright(-.335, .067 * k, .086 * k, k), upright(-.29, .074 * k, .087 * k, k), upright(-.235, .079 * k, .088 * k, k)], S = THREE.MathUtils.smoothstep, M = 12, N = 14;
    const at = (a, y, off) => { let i = 0; while (i < shaft.length - 2 && shaft[i + 1][0] < y) i++; const f = (y - shaft[i][0]) / (shaft[i + 1][0] - shaft[i][0]), [rx, rz, z] = [1, 2, 3].map((n) => shaft[i][n] + (shaft[i + 1][n] - shaft[i][n]) * f); return [(rx + off) * Math.cos(a), y, z + (rz + off) * Math.sin(a)]; };
    const panels = [0, Math.PI].flatMap((side) => {
      const half = (v) => (.4 + .24 * v) * Math.sqrt(1 - (1 - Math.min(1, v / .3)) ** 2), y = (v) => -.334 + .094 * v, p = [], index = [];   // wide at the top, and round at the bottom
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = (j / M) ** 1.4; p.push(...at(side + (i / N * 2 - 1) * half(v), y(v), .0045)); if (i < N && j < M) { const q = j * (N + 1) + i; index.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals();
      const edge = [...Array.from({ length: 11 }, (_, i) => [-1, 1 - i / 10]), ...Array.from({ length: 10 }, (_, i) => [1, (i + 1) / 10])].map(([s, t]) => at(side + s * half(t * t), y(t * t), .0045));
      return [[g, (x, y, z, n) => Math.floor(n / 2) % 2 ? darker(C.shoes, .34) : darker(C.shoes, .56), 0], [strand(edge, Array(21).fill(.0034)), darker(C.shoes, .3), 0]];
    });
    return [[loft(shaft, 24), C.shoes], ...panels, [loft([upright(-.243, .0785 * k, .087 * k, k), upright(-.24, .084 * k, .093 * k, k, .004), upright(-.231, .085 * k, .094 * k, k, .004), upright(-.228, .074 * k, .08 * k, k, -.004)], 24), darker(C.shoes, .72), 0],
      pull(-.228, .093 * k, darker(C.shoes, .5))]; },
    build: (C, k, bottom) => {
      const tip = .125 + .225 * k, point = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.max(0, (p.getZ(i) - .07 * k) / (tip - .07 * k)); p.setX(i, p.getX(i) * (1 - .5 * Math.min(1, t) ** 1.5)); const y = p.getY(i); p.setY(i, y + .024 * (1 - S(p.getZ(i), .01 * k, .15 * k)) * (1 - S(y, -.062, .01))); } g.computeVertexNormals(); return g; }, S = THREE.MathUtils.smoothstep;   // narrower and narrower towards the toe, and up off the ground from there back to the heel
      const top = [upright(-ANKLE + .022, .094 * k, tip - .012, k), upright(-.045, .096 * k, tip - .02, k), upright(-.026, .091 * k, tip - .07, k), upright(-.002, .078 * k, .05 + .15 * k, k), upright(.022, .067 * k, .018 + .108 * k, k), ...(bottom.short ? [upright(.034, .05 * k, .05 * k, k, -.02)] : [upright(.045, .062 * k, .002 + .08 * k, k), upright(.07, .055 * k, .066 * k, k)])];
      return [[point(loft(top, 32)), C.shoes], [point(loft([upright(-ANKLE + .002, .095 * k, tip - .006, k, .004), upright(-ANKLE + .006, .101 * k, tip, k, .008), upright(-ANKLE + .025, .1 * k, tip - .001, k, .008)], 32)), 0x35283f],
        [loft([upright(-ANKLE, .063 * k, .004 * k, k, .001), upright(-ANKLE + .004, .066 * k, .008 * k, k, .004), upright(-ANKLE + .036, .075 * k, .016 * k, k, .007)], 20), 0x35283f]]; } },
};

// The body and its joints, dressed as `look` says.
function build(root, look) {
  const her = look.body === 'female', BASE = her ? HER_LOOK : LOOK, C = { ...BASE.colors, laces: lacesFor(look, BASE), brim: look.colors?.extra ?? BASE.colors.extra, letterEdge: edgeFor(look.colors?.letter ?? BASE.colors.letter), initialEdge: edgeFor(look.colors?.stripe ?? BASE.colors.stripe), ...look.colors }, of = (list, k) => list[look[k]] || list[BASE[k]], shape = { ...of(HEADS, 'head') }, face = of(FACES, 'face'), looks = of(EYES, 'eyes'), eye = shaded(look) ? { ...looks, wide: Math.min(looks.wide, .85), tall: Math.min(looks.tall, .6) } : looks, nose = of(NOSES, 'nose'), beard = of(BEARDS, 'beard'), worn = [...(look.accessories || []), look.hat].filter((a) => ACCESSORIES[a]), chosen = of(TOPS, 'top'), top = undone(chosen, look.unbuttoned) ? chosen.undone : chosen, bottom = top.dress ? BOTTOMS.skirt : of(BOTTOMS, 'bottom'), shoe = of(SHOES, 'footwear');
  // (behind tinted lenses the eyes are smaller, or they'd show round the edges)
  if (top.dress) C.pants = C.shirt = C.dress; if (shoe.bare) { C.socks = C.skin; C.barefoot = true; }
  const hips = joint(root, 0, THIGH + SHIN + ANKLE, 0);
  hips.rotation.order = 'YXZ';
  const finer = (rings) => rings.flatMap((a, i) => i ? [.25, .5, .75, 1].map((k) => a.map((v, n) => rings[i - 1][n] * (1 - k) + v * k)) : [a]);
  const plaidded = bottom.pressed?.plaid && { plaid: true, around: 8, crease: false }, waist = her ? [[-.13, .1, .095], [-.06, .155, .124], [.05, .15, .122], [.07, .14, .114]] : [[-.13, .12, .11], [-.06, .18, .14], [.08, .18, .14]];
  hips.add(part([plaidded ? trouser(C, waist, plaidded) : [loft(waist), C.pants]], true, 0));
  // the seat of her jeans: one soft shape, rounded behind with a shallow fold down the middle. It's all at the back, and nowhere wider than her hips
  const seat = () => {
    const S = THREE.MathUtils.smoothstep, shape = finer([[-.185, .12, .05], [-.172, .146, .09], [-.145, .161, .121], [-.11, .165, .139], [-.07, .161, .144], [-.02, .154, .135], [.05, .147, .119]]), [g, dye] = plaidded ? trouser(C, shape, plaidded) : [loft(shape, 64), C.pants], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z >= 0) { p.setZ(i, 0); continue; }
      const off = Math.min(1.3, Math.abs(Math.abs(x) - .082) / .082), fold = Math.exp(-((x / .032) ** 2)) * S(-y, -.01, .09), under = .062 * S(-y, .06, .18) * off * off;   // each side curves in underneath
      p.setXYZ(i, x, y + under, z * (1 - .16 * fold) * (1 + .1 * Math.min(1, (x / .11) ** 2)));   // (fuller towards the sides than a plain oval, so it's one broad curve)
    }
    g.computeVertexNormals(); return [g, dye];
  };
  const skirt = bottom.skirt && !top.dress && (bottom.long ? gown(C.pants, .02, bottom.side && C.side) : cloth(loft([[-.275, .225, .215], [-.262, .238, .226], [-.2, .214, .2], [-.12, .187, .174], [-.05, .168, .155], [.02, .154, .138], [.07, .143, .118]], 28), (x, y, z, n) => bottom.pleats && Math.floor(n / 2) % 2 ? darker(C.pants, .8) : C.pants, .02));
  if (skirt) hips.add(skirt.mesh);
  if (her && !bottom.skirt) hips.add(part([seat()], true, 0, (y) => THREE.MathUtils.smoothstep(-y, -.04, .02) * (1 - .7 * THREE.MathUtils.smoothstep(-y, .1, .15))));

  // his t-shirt, a size too big, and hers, fitted and only down to the waist, each with one of the LOGOS on it
  const RIM = .01;   // how far down from its top an open shirt is skin in front, or the edge of its cloth shows as a line across the neck
  const wide = 360 / (her ? 40 : 28), logo = top.layer ? look.inside : LOGOS[look.logo] ? look.logo : BASE.logo, printed = LOGOS[logo]?.lay, dye = top.dye(C, her, wide, logo), hue = (x, y, z, n) => { const a = Math.abs((Math.floor(n / 2) + .5) * wide % 360 - 90); return top.crew && y > outline.at(-1)[0] - .004 || top.crisp && (open || !top.oxford?.[her ? 1 : 0]) && y > (open ? outline.at(-1)[0] - (Math.min(a, 360 - a) < 40 ? RIM + .0005 : .001) : outline.at(-2)[0]) ? C.skin : dye(Math.min(a, 360 - a), y, Math.floor(n / 2)); };   // (a: how far round the front of the shirt a triangle's strip is, in degrees)
  // her chest: a soft shape under the shirt, which hangs across it
  const bust = BUST;
  const fitted = () => {
    const g = loft(cut([...(top.dress ? DRESS : []), ...finer(top.herRings || TEE).filter(([y]) => !top.dress || y > .1)], [...top.at[1], ...studs, ...rim()]), 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) + bust(p.getX(i), p.getY(i)) * Math.min(1, p.getZ(i) / .06));
    g.computeVertexNormals(); return g;
  };
  const open = !!fastened(chosen, look.unbuttoned), studs = (top.buttons?.[her ? 1 : 0] || []).slice(0, open || top.crisp && worn.some((a) => ACCESSORIES[a].neck) ? -1 : undefined), outline = her ? top.herRings || TEE : top.rings || LOOSE;   // how high its buttons are (but for a top one that's undone, or behind a tie), and its shape
  const rim = () => top.crisp && open ? [outline.at(-1)[0] - RIM] : top.crew ? [outline.at(-1)[0] - .004] : [];
  const crest = top.lettered && Object.hasOwn(LETTERS, look.initial ?? '');
  const plain = her ? fitted() : loft(cut(top.rings || LOOSE, [...top.at[0], ...studs, ...rim(), ...(top.parted ? [0, .2, .4, .6, .8].map((k) => top.parted.from + (top.rings[0][0] - top.parted.from) * k) : [])]), top.parted ? 84 : top.cables ? 56 : 28);
  if (top.hooded) { const p = plain.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(p.getZ(i), -.02, .06), -.02, .06, .356, .374))); plain.computeVertexNormals(); }   // (its neck stays down under the lining of the hood, and in front under its edge)
  const laid = (top.argyle || top.cables || crest || top.front || top.pin || top.plaid || top.pocket || top.pouch || top.placket || (top.logos && printed || top.crew) && !her) && inlay(plain, outline, her ? bust : undefined), k = her ? 1 : 0;
  if (top.logos && laid && printed) printed(laid, her); if (top.crew && laid) crewneck(laid, top.crew[k], outline.at(-1)[0]); if (top.argyle) argyle(laid, top.argyle[k]); if (top.cables) cables(laid, top.cables[k]); if (crest) crested(laid, look.initial, top.lettered[k]); if (top.front) tailored(laid, top.front[k]); if (top.pin) pinstripes(laid, top.pin[k]); if (top.plaid) plaid(laid, top.plaid[k]); if (top.pocket) breastPocket(laid, top.pocket[k]); if (top.pouch) pouch(laid, top.pouch[k], laid.radius); if (top.placket) placket(laid, { ...top.placket[k], neck: open && top.placket[k].neck, plaid: top.plaid?.[k] }, studs);
  const knitted = laid && laid.done(), tag = her && (top.logos && printed || top.crew) && inlay(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)).setIndex([]), outline, bust); if (tag && top.logos && printed) printed(tag, her); if (tag && top.crew) crewneck(tag, top.crew[k], outline.at(-1)[0]);   // (hers is on its own, as her shirt fits too closely for an outline round it)
  const tagged = tag && tag.done(), necked = { bare: C.skin, band: darker(C.shirt, .92), bandEdge: darker(C.shirt, .5) };
  const row = studs.length > 0 && part(calm(studs.flatMap((y) => { let i = 0; while (i < outline.length - 2 && outline[i + 1][0] < y) i++; return [...(top.placket ? [[blob(0, y, THREE.MathUtils.mapLinear(y, outline[i][0], outline[i + 1][0], outline[i][2], outline[i + 1][2]) + (her ? bust(top.placket[1].half, y) : 0) + .0135, .0022, .0235, .003), darker(C.shirt, .4), 0]] : []), ...button(0, y, THREE.MathUtils.mapLinear(y, outline[i][0], outline[i + 1][0], outline[i][2], outline[i + 1][2]) + (her ? bust(top.placket ? top.placket[1].half : 0, y) : 0) + (top.placket ? .015 : .004), .0155, C.buttons)]; })));
  if (row) row.userData.heights = studs;
  const [weave, tint] = knitted ? [knitted.geo, knitted.dye(hue, { ...necked, logo: top.layer ? C.print : C.stripe, gap: top.layer ? C.under : C.shirt, diamond: C.stripe, crest: C.stripe, crestRim: C.initialEdge, cable: C.shirt, groove: darker(C.shirt, .62), stripe: C.stripe, mix: plaidHues(C).mix, rim: darker(C.shirt, .1), edge: darker(C.shirt, .3), line: C.lines, seam: darker(C.shirt, .45), pocket: darker(C.shirt, .9), flap: C.shirt, strip: C.shirt, shade: darker(C.shirt, .78), stitch: darker(C.shirt, .68) })] : [plain, hue];
  if (top.parted) parted(weave, outline[0][0], top.parted);
  if (top.tail) hemmed(weave, outline[0][0], top.tail[her ? 1 : 0]);
  const shirt = top.layer || her && !top.dress && !top.herRings ? { mesh: part([[weave, tint, top.layer && 2.6]]), drape() {} } : cloth(weave, top.parted ? (x, y, z, n) => y < 0 && n >= plain.index.count / 3 - 168 && n < plain.index.count / 3 ? darker(C.shirt, .32) : tint(x, y, z, n) : tint, top.dress ? .02 : undefined, studs.length ? row : null);
  if (row && (top.layer || her && !top.dress && !top.herRings)) sew(weave, row);
  const chest = joint(hips, 0, 0, 0, shirt.mesh, ...(row ? [row] : []), part([[loft([[.38, her ? .054 : .062], [.52, her ? .054 : .062]]), C.skin]]),
    ...(top.more ? [part(calm(top.more(C, her, worn, open)), true, top.dress ? .03 : .19)] : []),
    ...(tagged ? [part([[tagged.geo, tagged.dye(null, { ...necked, logo: top.layer ? C.print : C.stripe, gap: top.layer ? C.under : C.shirt })]], false, top.layer ? .19 : worn.includes('tie') ? .193 : .225)] : []));

  const coat = Array.isArray(top.layer) ? top.layer[k] : top.layer, sheet = coat && finer(coat.rings), squares = 80, sag = (x, y) => her ? bust(x, y) * (coat.rib === undefined ? 1 : .55) : 0, wideAt = (y, n) => { const R = coat.rings; let i = 0; while (i < R.length - 2 && R[i + 1][0] < y) i++; return THREE.MathUtils.mapLinear(y, R[i][0], R[i + 1][0], R[i][n], R[i + 1][n]); }, gap = (y) => Math.asin(Math.min(.95, coat.open(y) / wideAt(y, 1)));
  const smart = coat && coat.rib === undefined && inlay(wrap(sheet, gap, sag, squares), coat.rings.map(([y, a, b]) => [y, a + .006, b + .006]), sag); if (smart) tailored(smart, coat); if (coat?.pin) pinstripes(smart, coat.pin, 2); if (coat?.plaid) plaid(smart, coat.plaid, (y) => { const g = gap(y); return g + (Math.PI * 2 - 2 * g) / squares; }); if (coat?.pocket) breastPocket(smart, coat.pocket);   // an open jacket or shirt
  const suited = smart && smart.done(); if (coat?.tail) hemmed(suited.geo, coat.rings[0][0], coat.tail);
  const inner = (x, y, z) => z > 0 && Math.abs(x) < coat.open(y) + .035 ? 2.7 : 1;   // the layer's front edges have a calm line too
  const over = coat && part([[...(suited ? [suited.geo, suited.dye((x, y, z, n) => { const i = Math.floor(n / 2) % squares; return n >= (sheet.length - 1) * squares * 2 || i < 1 || i >= squares - 1 ? darker(C.shirt, .8) : coat.band && Math.min(i, squares - 1 - i) >= coat.band[0] && Math.min(i, squares - 1 - i) < coat.band[1] ? C.stripe : C.shirt; }, { ...plaidHues(C), rim: darker(C.shirt, .1), seam: darker(C.shirt, .45), pocket: darker(C.shirt, .9), flap: C.shirt })] : [wrap(sheet, gap, sag, squares), (x, y, z, n) => { const i = Math.floor(n / 2) % squares, edge = n >= (sheet.length - 1) * squares * 2 || i < 2 || i >= squares - 2; return edge ? darker(C.shirt, .8) : y < coat.rib ? i % 2 ? darker(C.shirt, .66) : darker(C.shirt, .84) : i % 4 < 2 ? C.shirt : darker(C.shirt, .93); }]), inner]]);   // (it hangs as it is, in front of the legs)
  if (over) {
    chest.add(over);
    if (coat.side) { if (coat.side.length) chest.add(part(calm(coat.side.flatMap((y) => { const a = gap(y) + (her ? .014 : .018) / wideAt(y, 1), x = wideAt(y, 1) * Math.sin(a); return button(x, y, wideAt(y, 2) * Math.cos(a) + sag(x, y) + .013, .0145, C.buttons); })))); }
    else chest.add(part(calm(coat.buttons.flatMap((y) => button(0, y, wideAt(y, 2) + sag(0, y) + .009, .0185, C.buttons)))));
  }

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
  const hat = worn.map((a) => ACCESSORIES[a]).find((a) => a.hat), hair = style.build(!!hat); if (hat) for (const g of hair) if (g[2] !== 'flat') hatHair(Array.isArray(g) ? g[0] : g, hat);
  const own = new THREE.Color(C.hair), shade = own.getHSL({}).l < .06 ? own.clone().lerp(new THREE.Color(0xffffff), .035) : own.clone().multiplyScalar(.66);   // (very dark hair: a shade lighter, or it wouldn't show)
  const cropped = (k) => new THREE.Color(C.skin).lerp(new THREE.Color(C.hair), k).getHex(), drawn = (g) => g[1] === 'line' || g[1] === 'strand' || g[2] === 'flat', lines = hair.filter(drawn); if (lines.length) head.add(fit(lines.map(([g, kind]) => [g, kind === 'line' ? 0x07040f : kind === 'strand' ? shade.getHex() : cropped(kind)]), false));
  if (hair.length) head.add(fit(hair.filter((g) => !drawn(g)).map((g) => Array.isArray(g) ? [g[0], g[1] === 'tie' ? C.band : cropped(g[1]), g[0].userData.inked ?? (typeof g[2] === 'function' ? g[2] : undefined)] : [g, C.hair, g.userData.inked])));
  shape.wide = whole;
  const whiskers = beard.build(); if (whiskers.length) head.add(fit(whiskers.map((g) => [g, beard.faint ? new THREE.Color(C.skin).lerp(new THREE.Color(C.hair), .38).getHex() : C.hair]), !beard.faint));
  const wears = (ear) => (look.piercings || []).filter((a) => PIERCINGS[a] && !PIERCINGS[a].ear === !ear).flatMap((a) => PIERCINGS[a].build(nose.under)), metal = wears(false).map((g) => [g, C.metal]); if (metal.length) head.add(fit(metal, true, .19, (y) => y < .2 ? -.52 : 1));   // (a fine line round the nose ring, or it's all outline)
  const [lx, ly, lz] = place(...LOBE), earrings = wears(true).map((g) => { g.computeBoundingBox(); const s = Math.sign(g.boundingBox.min.x + g.boundingBox.max.x); return [g.translate(s * (lx - LOBE[0] - (style.long ? .038 : 0)), ly - LOBE[1], lz - LOBE[2]), her ? C.earrings : C.metal]; });
  if (earrings.length) head.add(part(earrings));   // moved to where the ears are, but not bent
  const frames = of(GLASSES, 'glasses'); if (frames.w) head.add(part(spectacles(frames, C.frames, place(.082, .235, .183), place(...(style.long ? [.15, .235, .06] : [.226, .235, -.02])), shaded(look) ? C.lens : undefined), true, .19, () => .36));
  // an eye's shape: drawn in towards its corners, and turned
  const pinch = (x, y) => y * (1 - (eye.point || 0) * Math.min(1, (x / (.056 * eye.wide)) ** 2)), shaped = (g, s) => { if (eye.point) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, pinch(p.getX(i), p.getY(i))); } return eye.tilt ? g.rotateZ(s * eye.tilt) : g; }, iris = eye.iris || 1;
  const eyes = [-1, 1].map((s) => joint(head, ...place(s * .082, .235, .183),
    part([[shaped(blob(0, 0, 0, .056 * eye.wide, .072 * eye.tall, .03), s), WHITE]]),
    part([[blob(-s * .012, -.006, .026, .031 * iris, Math.min(.041, .062 * eye.tall) * iris, .01), C.eyes], [blob(-s * .012, -.006, .032, .016 * iris, Math.min(.024, .042 * eye.tall) * iris, .008), INK]], false),
    ...(her ? [part([[.03, .5], [.054, .95]].map(([y, a]) => { const x = (y < .04 ? .062 : .047) * eye.wide, g = blob(s * x, pinch(x, y * eye.tall), .012, .021, .0065, .008, s * a); return [eye.tilt ? g.rotateZ(s * eye.tilt) : g, INK]; }), false)] : []),   // lashes
    // the eyelid lies flat over the top of the eye, no bigger than the eye itself
    ...(eye.lid ? [part([[shaped(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.acos(1 - 2 * eye.lid)).scale(.058 * eye.wide, .074 * eye.tall, .044), s), C.skin]])] : [])));
  const brows = [-1, 1].map((s) => joint(head, ...place(s * .085, worn.includes('cap') ? .313 : .335, .198), part(her ? of(BROWS, 'brows').build(s).map((g) => [g.rotateZ(s * face.brow), C.hair]) : [[blob(0, 0, 0, .052, .015, .018, s * face.brow), C.hair]], false)));

  brows.forEach((b, i) => { b.userData.y = b.position.y + (face.lift ? face.lift[i] * (worn.includes('cap') ? .3 : 1) : 0); });   // (kept below a cap's bill)

  const arms = [-1, 1].map((s) => {
    if (top.sleeves !== 'short') {   // long sleeves, or none
      const long = top.sleeves === 'long', close = top.sleeves === 'close', roomy = top.sleeves === 'loose', S = THREE.MathUtils.smoothstep, ends = !top.cuffs || top.cuffs === 'turned' ? C.shirt : top.cuffs === 'under' ? C.under : darker(C.shirt), hand = her ? [[blob(0, -.28, 0, .059, .072, .055), C.skin], [blob(-s * .018, -.262, .055, .023, .033, .027), C.skin]] : [[blob(0, -.285, 0, .068, .078, .062), C.skin], [blob(-s * .02, -.265, .062, .026, .036, .03), C.skin]], k = her ? .72 : 1, bag = top.baggy || 1, K = k * bag;
      const sleeve = (rings, down) => chosen.plaid ? plaidSleeve(C, rings, down, chosen.plaid[her ? 1 : 0]) : [loft(top.banded ? cut(rings, BANDS[her ? 1 : 0].map((y) => y - down)) : rings, top.banded ? 18 : chosen.pin || chosen.cables ? 28 : 14), chosen.cables ? (x, y, z, n) => Math.floor(n / 2) % 4 > 1 ? darker(C.shirt, .88) : C.shirt : chosen.pin ? (x, y, z, n) => Math.floor(n / 2) % 4 ? C.shirt : C.stripe : top.banded ? (x, y) => banded(her, y + down) ? C.stripe : C.shirt : C.shirt];   // down: how high its joint is on the chest, so that its stripes meet the body's
      const upper = joint(chest, s * (her ? .163 : long ? .195 : close ? .182 : .178), .345, 0, part([long ? sleeve([[-.25, .076 * K], [-.2, .084 * K], [-.1, .09 * K], [0, .088 * k * (1 + bag) / 2], [.045, .056 * k]], .345) : [loft(her ? [[-.24, .038], [-.205, .0393], [-.1, .043], [0, .047], [.035, .034]] : [[-.24, .049], [-.1, .055], [0, .062], [.045, .045]]), C.skin], ...(roomy ? [[loft([[-.25, .07], [-.21, .084], [-.12, .087], [-.02, .08], [.03, .066], [.055, .04]], 20), C.shirt]] : close ? [[loft([[-.142, .07], [-.128, .084, .081], [-.03, .08, .078], [.03, .062], [.055, .04]]), C.shirt]] : [])], true, .19, (y) => S(y, -.25, -.2)));
      const lower = joint(upper, 0, -.22, 0, part([...(top.billow ? [[loft([[-.202, .044], [-.19, .078], [-.165, .097], [-.13, .098], [-.08, .083], [-.03, .067], [.01, .06], [.05, .055]], 20), C.shirt], [loft([[-.234, .042], [-.226, .05], [-.2, .049], [-.19, .042]], 20), darker(C.shirt, .86)]] : long ? [sleeve([[-.2, .064 * k], [-.185, .082 * K], [-.1, .083 * K], [0, .08 * K], [.05, .076 * K]], .125), [loft(top.cuffs === 'turned' ? [[-.24, .058 * k], [-.234, .073 * k], [-.18, .078 * k], [-.174, .068 * k]] : [[-.232, .054 * k], [-.224, .066 * k], [-.19, .068 * k], [-.18, .06 * k]], 20), top.ribs ? (x, y, z, n) => darker(C.shirt, top.ribs[Math.floor(n / 2) % 2]) : ends, 2.9], ...(top.cuffButtons ? (top.cuffButtons > 1 ? [.25, .75] : [.5]).map((a) => [blob(s * .076 * k * Math.cos(a), -.207, .076 * k * Math.sin(a), .0095, .0095, .0095), C.buttons, .3]) : [])] : [[loft(her ? [[-.24, .033], [-.1, .041], [0, .0397], [.05, .039]] : [[-.24, .04], [-.1, .05], [.06, .05]]), C.skin]]), ...(roomy ? [[loft([[-.098, .064], [-.07, .08], [-.03, .085], [.01, .083], [.05, .07]], 20), C.shirt], [loft([[-.15, .052], [-.146, .062], [-.1, .058], [-.092, .05]], 24), (x, y, z, n) => Math.floor(n / 2) % 2 ? darker(C.shirt, .66) : darker(C.shirt, .84)]] : []), ...hand], true, .19, (y) => 1 - S(y, 0, .05)));
      return { s, upper, lower };
    }
    if (her) {   // slimmer, with sleeves a quarter of the way down
      const upper = joint(chest, s * .163, .345, 0, part([[loft([[-.24, .038], [-.205, .0393], [-.1, .043], [.0, .044]]), C.skin], [loft([[-.098, .066, .064], [-.084, .077, .074], [-.02, .071, .068], [.04, .044, .044]]), C.shirt]], true, .19, (y) => THREE.MathUtils.smoothstep(y, -.24, -.205)));   // (no line across the elbow, as with the knees)
      const lower = joint(upper, 0, -.22, 0, part([[loft([[-.24, .033], [-.1, .041], [0, .0397], [.05, .039]]), C.skin], [blob(0, -.28, 0, .059, .072, .055), C.skin], [blob(-s * .018, -.262, .055, .023, .033, .027), C.skin]], true, .19, (y) => 1 - THREE.MathUtils.smoothstep(y, 0, .05)));
      return { s, upper, lower };
    }
    const upper = joint(chest, s * .205, .345, 0, part([[loft([[-.23, .118, .112], [-.21, .128, .12], [-.1, .11, .105], [0, .092, .092], [.05, .05, .05]]), C.shirt]]));
    const lower = joint(upper, 0, -.22, 0, part([[loft([[-.24, .04], [-.1, .05], [.06, .05]]), C.skin], [blob(0, -.285, 0, .068, .078, .062), C.skin], [blob(-s * .02, -.265, .062, .026, .036, .03), C.skin]]));
    return { s, upper, lower };
  });
  const front = outline, bulge = her ? bust : () => 0, depth = (y) => { let i = 0; while (i < front.length - 2 && front[i + 1][0] < y) i++; return THREE.MathUtils.mapLinear(y, front[i][0], front[i + 1][0], front[i][2], front[i + 1][2]); };
  const fits = { low: top.low ?? (top.oxford?.[k] ? .03 : top.crisp ? .034 : 0), collar: ['shirt', 'pinstripe', 'plaid', 'button', 'suit', 'jacket'].some((id) => chosen === TOPS[id]), her, tucks: top.tucks && top.tucks[k], at: (y) => depth(y) + bulge(top.placket ? top.placket[k].half : 0, y) + (top.placket || top.crew ? .013 : 0), lay: (points, high, off) => print(points, front, high, off + (top.placket ? .013 : 0), bulge), r: top.sleeves === 'long' ? (her ? .051 : .07) : her ? .036 : .044 };
  for (const a of worn) { const { on, build: make } = ACCESSORIES[a]; for (const place of on === 'wrists' ? arms.map((l) => l.lower) : [{ head, chest }[on]]) place.add((on === 'head' ? fit : part)((on === 'chest' ? calm : neat)(make(C, fits, look)))); }

  // the two halves of a leg have no outline where they meet, or it would draw a line across the knee
  const aboveKnee = (y) => THREE.MathUtils.smoothstep(y, -.41, -.35), belowKnee = (y) => 1 - THREE.MathUtils.smoothstep(y, -.03, .05);
  const canvas = her ? [[-ANKLE + .035, .096, .175, .092], [-.02, .096, .166, .088], [.02, .08, .12, .036], [.07, .058, .066, -.01]] : [[-ANKLE + .035, .112, .19, .1], [-.02, .112, .18, .095], [.02, .095, .13, .04], [.07, .07, .075, -.01]], covered = !bottom.short && !bottom.elastic && !bottom.rolled, knot = covered ? .05 : bottom.elastic ? .028 : bottom.rolled ? .038 : .061, span = her ? .032 : .036, tall = span * 1.1, high = down(canvas, knot, .012), mid = down(canvas, high, tall), next = down(canvas, mid, .013), foot = down(canvas, next, tall), last = down(canvas, foot, .013), tied = () => [[strand([-1, -.5, 0, .5, 1].map((u) => [u * (span + .005), last, onto(canvas, u * (span + .005), last) + .003]), Array(5).fill(.0044)), C.laces, .3], ...crossed(C, canvas, mid, high, 1, span, .0044), ...crossed(C, canvas, foot, next, 1, span, .0044), ...(covered ? [] : loops(C, canvas, knot, her ? .9 : 1))];   // tied at the top, or just below what comes down over that. The crossings are two wide, low crosses like St Andrew's, apart from each other. Under long pants only those and the straight one show
  const sneaker = () => [...(shoe.laces ? tied() : []), ...(her ? [[loft(canvas, 28), C.shoes], [loft([[-ANKLE, .096, .175, .095], [-ANKLE + .012, .107, .191, .095], [-ANKLE + .04, .105, .187, .095]], 28), SOLE]] : [[loft(canvas, 28), C.shoes], [loft([[-ANKLE, .112, .19, .103], [-ANKLE + .012, .124, .207, .103], [-ANKLE + .04, .122, .203, .103]], 28), SOLE]])];
  const shod = (shin, usual) => joint(shin, 0, -SHIN, 0, part((shoe.build ? neat(shoe.build(C, her ? .9 : 1, bottom)) : usual).map(([g, hex, own]) => [g, hex, own && 4 + own]), true, 0, () => 5));   // (as thick an outline as everywhere else, all the way down, but a calmer one, or it ripples at the ground like a puddle)
  const legs = [-1, 1].map((s) => {
    if (bottom.thigh) {
      const side = (x, y, z) => x * s > 0 && Math.abs(Math.atan2(z, x * s)) < 25.6 * Math.PI / 180 ? C.side : C.pants, dyed = (list) => list.map(([g, hex]) => [g, hex === 'side' ? side : hex]);
      const thigh = joint(hips, s * (her ? .086 : .108), 0, 0, part(dyed(bottom.thigh(C, her, s)), true, 0, aboveKnee)), shin = joint(thigh, 0, -THIGH, 0, part([...dyed(bottom.shin(C, her)), ...(shoe.leg && bottom.short ? neat(shoe.leg(C, her ? .9 : 1)).map(([g, ...more]) => [g.rotateY(s * TOES), ...more]) : [])], true, 0, belowKnee));   // (a tall shoe faces the way its foot does)
      return { s, thigh, shin, foot: shod(shin, sneaker()) };
    }
    if (her) {   // bellbottoms: close to the knee, then opening out all the way down
      const thigh = joint(hips, s * .086, 0, 0, part([[loft([[-.41, .08, .084], [-.36, .085, .09], [-.2, .097, .103], [-.12, .093, .097], [-.04, .073, .077], [.03, .043, .048]]), C.pants]], true, 0, aboveKnee));
      const shin = joint(thigh, 0, -THIGH, 0, part([[cuff(loft([[-.385, .15, .165, .008], [-.375, .176, .2, .012], [-.33, .163, .184, .01], [-.25, .13, .144, .005], [-.17, .102, .11], [-.09, .085, .09], [-.02, .081, .086], [.05, .076, .08]], 28)), C.pants]], true, 0, belowKnee));
      const foot = shod(shin, sneaker());
      return { s, thigh, shin, foot };
    }
    const thigh = joint(hips, s * .108, 0, 0, part([[loft([[-.41, .112, .116], [-.36, .122, .126], [-.2, .121, .124], [-.12, .102, .106], [-.04, .076, .08], [.03, .045, .05]]), C.pants]], true, 0, aboveKnee));   // tapered at the top, where the shirt hides it
    // from the knee they flare, and bunch up in folds over the shoes
    const shin = joint(thigh, 0, -THIGH, 0, part([[cuff(loft([[-.385, .15, .16], [-.378, .2, .212, .008], [-.335, .204, .216, .008], [-.305, .172, .182, .004], [-.275, .184, .195, .004], [-.24, .177, .187], [-.215, .15, .158], [-.185, .158, .166], [-.13, .148, .154], [-.02, .124, .128], [.06, .1, .106]], 28)), C.pants]], true, 0, belowKnee));
    const foot = shod(shin, sneaker());
    return { s, thigh, shin, foot };
  });

  return { hips, chest, head, eyes, brows, arms, legs, shirt, skirts: [skirt].filter(Boolean) };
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
  let rig, hips, chest, head, eyes, brows, arms, legs, shirt, skirts; const plain = { matrix: new THREE.Matrix4() };
  const cell = { t: 0, mesh: handset() }, hand = new THREE.Vector3(), hang = new THREE.Vector3(), bent = new THREE.Vector3(), aim = new THREE.Quaternion();   // t: how many seconds into getting the phone out
  function setLook(next) {
    if (rig) { rig.hips.traverse((o) => o.geometry?.dispose()); root.remove(rig.hips); }
    look = next; rig = build(root, look); ({ hips, chest, head, eyes, brows, arms, legs, shirt, skirts } = rig); if (cell.grip) { cell.mesh.remove(cell.grip); cell.grip.geometry.dispose(); }
    chest.add(cell.mesh); cell.mesh.add(cell.grip = fingers(look.colors?.skin ?? (look.body === 'female' ? HER_LOOK : LOOK).colors.skin)); cell.grip.castShadow = false;
    for (const m of [...arms[0].lower.children, ...cell.mesh.children]) m.geometry.attributes.stays.array.fill(1);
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
    const near = S(t, .2, .4); layer(lower.children[0], own, swing(1, .16, near)); for (const m of lower.children.slice(1)) { layer(m, own); m.visible = t < .2; }   // (a bracelet would be in the way of the screen) layer(upper.children[0], .19, swing(1, .3, near));
    head.rotation.x += .22 * on; head.rotation.y = swing(head.rotation.y, -.12, on);   // looking down at it
  }
  let hail = 0;   // how far up his hand is to wave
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
    const sway = rest * .03 * Math.sin(time * .8) * idle, planted = rest * free * (1 - grip);   // standing, the body sways over feet that stay put, flat on the ground
    let tallest = 0;
    for (const { s, thigh, shin, foot } of legs) {
      const p = phase + (s > 0 ? Math.PI : 0), up = Math.max(0, Math.cos(p));
      const [reach, bend, toes] = runLeg(p / (Math.PI * 2), step), ahead = reach * (1 + .2 * dash);
      const hip = swing(-A * Math.sin(p) - .12 * rush, -ahead - lean, run) - split * (s === leader ? 1.15 : lean - .12 * rush - .1) - .3 * tuck - .55 * give, knee = swing(stride * (.12 + .75 * up) * free, bend, run) + split * (s === leader ? 1.2 : .12) + .4 * tuck + 1.05 * give;
      const reachUp = .5 + .5 * Math.sin(rung + (s > 0 ? Math.PI : 0));   // climbing: hand over hand, each foot up with the other hand
      thigh.rotation.set(swing(hip, -.35 - .85 * reachUp, grip), 0, s * (.06 + .045 * rest) - sway * planted); shin.rotation.x = swing(knee, .5 + .95 * reachUp, grip);
      // on the ground the foot stays flat; lifted, the toes point down so that the shoe hangs clear of the pants.
      // In a jump the leading foot is nearly level, and the one he pushed off from points steeply down
      const flat = swing(-(hip + knee) * .75 * (1 - .8 * stride * up) - .25 * stride * Math.max(0, Math.sin(p)), toes + ahead - bend, run);
      foot.rotation.set(swing(flat, (s === leader ? .1 : 1.25) - lean - hip - knee, split), s * TOES, -s * (.06 + .045 * rest) * planted);
      foot.position.y = -SHIN - (s === leader ? .02 : .05) * split - thigh.position.x * sway * planted;
      // how high the hips must be for this foot to touch the ground: on its toes when pushing off
      tallest = Math.max(tallest, swing(THIGH * Math.cos(hip) + SHIN * Math.cos(hip + knee) + ANKLE,
        THIGH * Math.cos(ahead) + SHIN * Math.cos(bend - ahead) + ANKLE * Math.cos(toes) + Math.max(.26 * Math.sin(toes), -.09 * Math.sin(toes)), run));
    }
    const flight = Math.max(0, Math.cos(2 * phase - 8.92)) ** 2, bounce = swing(Math.abs(Math.cos(phase)), .5 + .5 * Math.cos(2 * phase - 8.92), run), breath = Math.sin(time * 2.1) * idle;
    hips.position.y = tallest + (.05 + .03 * dash) * run * flight - .012 * rest;
    hips.position.x = .02 * run * Math.cos(phase);   // over whichever foot is down
    hips.rotation.set(lean, .16 * stride * Math.sin(phase), .05 * stride * Math.cos(phase) + sway - THREE.MathUtils.clamp(turning * .03, -.16, .16) * stride);
    // whatever the legs are doing, no part of a sole goes into the ground
    let lowest = Infinity; hips.updateMatrix();
    for (const { thigh, shin, foot } of legs) {
      for (const o of [thigh, shin, foot]) o.updateMatrix();
      for (const x of [-.1, .1]) for (const z of [-.09, .28]) lowest = Math.min(lowest, sole.set(x, -ANKLE, z).applyMatrix4(foot.matrix).applyMatrix4(shin.matrix).applyMatrix4(thigh.matrix).applyMatrix4(hips.matrix).y);
    }
    hips.position.y += Math.max(0, .012 - .008 * planted - lowest) * (1 - lift) * (1 - grip);
    const squash = 1 + .035 * stride * (bounce - .5) + .012 * rest * breath;   // loose and springy
    chest.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)); chest.rotation.set(0, .32 * glance - (.3 + .1 * run) * stride * Math.sin(phase), 0);
    chest.updateMatrix(); for (const { thigh } of legs) thigh.updateMatrix();
    shirt.drape(chest, legs.map((l) => l.thigh)); for (const s of skirts) s.drape(plain, legs.map((l) => l.thigh), legs);
    for (const { s, upper, lower } of arms) {
      const p = phase + (s > 0 ? 0 : Math.PI);
      const arm = Math.sin(p - .3 * run);   // the arms trail the legs a little; elbows bent, closing in front and opening behind
      upper.rotation.set((s === leader ? .7 : -.9) * split + .5 * dip + swing(-A * .95 * arm, .24 - (.92 + .2 * dash) * arm, run) + .05 * rest * Math.sin(time * 1.3 + s), -s * .12 * run * Math.max(0, arm), s * (.2 + run * (.44 - .08 * arm) + .03 * rest * breath + .75 * lift));
      lower.rotation.x = -(.22 + stride * .25 + 1.0 * rush + (.25 + .3 * run) * stride * arm);
      if (grip > .01) { const up = .5 + .5 * Math.sin(rung + (s > 0 ? 0 : Math.PI)); upper.rotation.x = swing(upper.rotation.x, -1.5 - .95 * up, grip); upper.rotation.z = swing(upper.rotation.z, s * .08, grip); lower.rotation.x = swing(lower.rotation.x, -1.0 + .75 * up, grip); }
    }
    if (hail) { const { upper, lower } = arms[0], k = THREE.MathUtils.smoothstep(hail, 0, 1); upper.rotation.set(swing(upper.rotation.x, -.35, k), 0, swing(upper.rotation.z, -2.05, k)); lower.rotation.set(swing(lower.rotation.x, -.25, k), 0, k * (-.55 + .38 * Math.sin(time * 13))); } else arms[0].lower.rotation.z = 0;   // waving hello
    // the head stays level, nods with the step, and looks about when standing
    const look = still ? 0 : rest * .45 * THREE.MathUtils.smoothstep(Math.sin(time * .55), .3, .9) - rest * .4 * THREE.MathUtils.smoothstep(Math.sin(time * .37 + 2), .5, .95);
    head.rotation.set(-.1 * rush - .12 * dash + .05 * stride * Math.cos(phase * 2 + .6), .68 * glance + .14 * stride * Math.sin(phase) + look * (1 - Math.min(1, Math.abs(glance))), -hips.rotation.z * .6);
    if (cell.t) drawPhone(); else if (cell.used) { cell.mesh.visible = false; for (const m of [...arms[0].lower.children, arms[0].upper.children[0]]) { layer(m, .19); m.visible = true; } } cell.used = !!cell.t;
    if (time > nextBlink + .13) nextBlink = time + 1.5 + Math.random() * 3.5;
    const open = time > nextBlink ? .08 : 1;
    for (const e of eyes) e.scale.y = open;
    for (const b of brows) b.position.y = b.userData.y + .012 * rush - (open < 1 ? .012 : 0);
  }
  pose(0, 0);
  return { root, pose, setLook, cell, fade(v) { gone.value = v; },   // see `gone`
    keep() { root.traverse((o) => o.geometry?.attributes.stays?.array.fill(1)); },   // doesn't fade out with the player
    wave(v) { hail = v; },
    get look() { return look; } };
}
