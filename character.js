// ---------- The character ----------
// A kid in a big t-shirt and baggier pants: large head, hands and shoes, bold flat colours. Hair, face, colours and accessories can all be swapped.
// Built from soft shapes on a skeleton of joints that pose() swings by hand-written rules. The outline is rough on purpose: uneven, and redrawn a few times a second, like inked animation.
import * as THREE from 'three';
import { INK } from './shapes.js';
import { clock } from './models.js';

// What a character looks like: one from each of the lists below, any piercings and accessories, and colours.
export const LOOK = {
  head: 'classic', hair: 'curls', eyes: 'easy', nose: 'round', beard: 'none', face: 'smile', piercings: [], accessories: ['beanie'],
  colors: { skin: 0xc07a45, hair: 0x43265c, eyes: 0x6b3f1d, metal: 0xffd24a, shirt: 0xffd42e, stripe: 0xf2551d, pants: 0x3d5cc9, shoes: 0xf23a3a, extra: 0x3fd65a },   // extra: the accessories
};
const WHITE = 0xfffaf0, SOLE = 0xfff3dc;
const THIGH = .36, SHIN = .36, ANKLE = .085;   // the leg's lengths, in metres

// flat light in three steps, as if painted in
const steps = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
const paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, shadowSide: THREE.FrontSide });
// `tuck` is how far in front of its true place a thing is drawn, in metres: all but the legs, so that a raised knee never comes through the shirt.
const tuck = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tuck;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - tuck / length(mvPosition.xyz)), 1.);'); };
paint.onBeforeCompile = tuck;
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
ink.onBeforeCompile = (s) => {
  tuck(s);
  s.uniforms.clock = clock;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    float draw = floor(clock * 6.) * 2.4;   // each drawing is held for a sixth of a second
    float rough = sin(dot(position, vec3(37., 23., 31.)) + draw) + sin(dot(position, vec3(-29., 47., 19.)) + draw * 1.7);
    transformed += normal * (.017 + .0055 * rough);`);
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
const blob = (x, y, z, rx, ry = rx, rz = rx, tilt = 0) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z);
// shapes with their colours, as one mesh; with its outline, unless it's a mark drawn on something else
function part(list, outlined = true, tuck = .19) {
  const pos = [], nor = [], col = [], back = [], c = new THREE.Color();
  for (const [geo, hex] of list) {
    const g = geo.toNonIndexed(); c.setHex(hex);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) { col.push(c.r, c.g, c.b); back.push(tuck); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  g.setAttribute('tuck', new THREE.Float32BufferAttribute(back, 1));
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
  classic: { name: 'Classic', tall: 1, wide: [1, 1, 1, 1] },
  round: { name: 'Round', tall: .95, wide: [1.38, 1.16, 1.08, 1.04] },
  long: { name: 'Long', tall: 1.24, wide: [1.02, .93, .9, .92] },
  wide: { name: 'Wide', tall: .9, wide: [1.18, 1.3, 1.32, 1.18] },
  square: { name: 'Square', tall: 1.02, wide: [1.62, 1.2, 1.03, 1.08] },
  pear: { name: 'Pear', tall: 1.05, wide: [1.5, 1.27, 1, .86] },
  pointed: { name: 'Pointed chin', tall: 1.1, wide: [.62, .86, 1.04, 1.1] },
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
// A shape in a pair with a number, 0 to 1, is hair cut that close: the lower, the more of the scalp shows through.
const puffs = (rows) => rows.flatMap(([y, r, n, from, to, size]) => Array.from({ length: n }, (_, i) => {
  const a = -(from + (to - from) * (n > 1 ? i / (n - 1) : 0));
  return blob(r * Math.cos(a) * 1.05, y + .012 * Math.sin(i * 5), r * Math.sin(a) - .015, size * (1 + .1 * Math.sin(i * 3.7)));
}));
const scalp = () => blob(0, .29, -.035, .226, .19, .205);
// A bowl of hair, cut level round the back and sides. In front it's parted in the middle and falls to either side like curtains.
function bowl(under) {
  const S = THREE.MathUtils.smoothstep, sides = 44, rows = 9, top = under ? .37 : .52, p = [], at = [];
  const round = (y) => under && y > .3 ? .208 : .262 * Math.sqrt(Math.max(.02, 1 - Math.max(0, (y - .27) / .25) ** 2.4));   // how far out it goes at each height
  for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
    const a = j / sides * Math.PI * 2, off = Math.min(a, Math.PI * 2 - a), low = Math.min(top - .02, .43 - .09 * S(off, 0, .4) - .17 * S(off, .35, 1.15)), k = Math.max(0, i - 1) / (rows - 1);
    const y = low + (top - low) * Math.sin(k * Math.PI / 2), r = round(y) * (i ? 1 : .84) - (j ? 0 : .035);   // the first row turns in, for thickness
    p.push(r * Math.sin(a), y - (j ? 0 : .012), -.018 + r * .97 * Math.cos(a));
    if (i < rows) { const q = i * sides + j, n = i * sides + (j + 1) % sides; at.push(q, n, q + sides, n, n + sides, q + sides); }
  }
  p.push(0, top + .002, -.018); for (let j = 0; j < sides; j++) at.push(rows * sides + j, rows * sides + (j + 1) % sides, (rows + 1) * sides);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(at); g.computeVertexNormals(); return g;
}
export const HAIR = {
  curls: { name: 'Curls', build: (under) => puffs([[.2, .185, 5, .62, 2.52, .085], ...(under ? [[.27, .205, 9, -.12, 3.26, .075]] : [[.32, .185, 9, -.35, 3.49, .09], [.42, .13, 8, 0, 5.5, .095], [.48, .02, 1, 0, 0, .11]])]) },
  flat: { name: 'Flat top', build: (under) => [blob(0, .22, -.06, .222, .15, .17), ...(under ? [] : [loft([[.31, .2, .19, -.012], [.36, .218, .208, -.012], [.56, .232, .218, -.012], [.585, .21, .198, -.012]], 18)])] },
  spikes: { name: 'Spikes', build: (under) => [scalp(), ...(under ? [] : [[0, .47, .0, .1, 0], [-.11, .43, .05, .25, .5], [.11, .43, .05, .25, -.5], [-.17, .35, -.04, -.1, .95], [.17, .35, -.04, -.1, -.95], [0, .42, .11, .75, .1], [-.09, .42, -.1, -.6, .45], [.09, .42, -.1, -.6, -.45], [0, .32, -.18, -1.15, 0]]
    .map(([x, y, z, rx, rz]) => new THREE.ConeGeometry(.085, .24, 9).translate(0, .07, 0).rotateX(rx).rotateZ(rz).translate(x, y, z)))] },
  mohawk: { name: 'Mohawk', build: (under) => [[scalp(), .3], ...(under ? [] : [new THREE.TorusGeometry(.19, .055, 8, 20, 2.9).rotateY(-Math.PI / 2).rotateX(-.55).scale(.8, 1, 1).translate(0, .26, -.02),
    ...[[.8, .19], [.42, .23], [.04, .25], [-.34, .25], [-.72, .24], [-1.1, .22], [-1.48, .19]].map(([a, tall]) => new THREE.ConeGeometry(.09, tall, 10).scale(.55, 1, 1).translate(0, .18 + tall / 2, 0).rotateX(a - .08).translate(0, .26, -.02))])] },
  buzz: { name: 'Buzzcut', build: () => [[scalp(), .72]] },
  gelled: { name: 'Gelled bangs', build: (under) => [scalp(), ...(under ? [] : [blob(0, .4, .085, .165, .06, .075), ...[[-.145, .15, .5], [-.075, .19, .24], [0, .205, 0], [.075, .19, -.24], [.145, .15, -.5]]
    .map(([x, tall, lean]) => new THREE.ConeGeometry(.062, tall, 10).scale(1, 1, .7).translate(0, tall / 2, 0).rotateX(.12).rotateZ(lean).translate(x, .4 - 1.6 * x * x, .12 - 2.6 * x * x))])] },
  bowl: { name: 'Bowl cut', build: (under) => [bowl(under)] },
  shaved: { name: 'Shaved', build: () => [] },
};

// ---- faces ----
const smile = (r, wide, x, y, tilt = 0) => new THREE.TorusGeometry(r, .0115, 6, 14, wide).rotateZ(-(Math.PI + wide) / 2 + tilt).translate(x, y + r, .188);
// brow: how the eyebrows slope. mouth: its shapes, with their colours
export const FACES = {
  smile: { name: 'Smile', brow: .04, mouth: () => [[smile(.075, 1.5, .012, .062, .16), INK]] },
  calm: { name: 'Calm', brow: -.1, mouth: () => [[blob(0, .066, .188, .035, .01, .013), INK]] },
  grin: { name: 'Big grin', brow: -.08, mouth: () => [[blob(0, .07, .176, .08, .042, .024), INK], [blob(0, .086, .186, .064, .016, .02), WHITE]] },
  tough: { name: 'Tough', brow: .38, mouth: () => [[blob(0, .062, .188, .05, .011, .013, -.12), INK]] },
};
// tall, wide: the eyes' size. lid: how much of the eye the eyelid covers, 0 to 1. tilt: how far the outer corners go up
export const EYES = {
  easy: { name: 'Relaxed', tall: .88, wide: 1, lid: .34 },
  round: { name: 'Round', tall: 1, wide: 1, lid: 0 },
  big: { name: 'Big', tall: 1.25, wide: 1.2, lid: 0 },
  sleepy: { name: 'Sleepy', tall: .85, wide: 1, lid: .56 },
  narrow: { name: 'Narrow', tall: .56, wide: 1.15, lid: .2 },
  almond: { name: 'Almond', tall: .68, wide: 1.2, lid: .24, tilt: .32 },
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
  stubble: { name: 'Stubble', faint: true, build: () => [patch(1.5, (a) => jaw(a, -.012, .06), (a) => jaw(a, .032, .19), .001)] },
  moustache: { name: 'Mustache', build: tache },
  handlebar: { name: 'Handlebar', build: () => [...tache(), ...[-1, 1].map((s) => new THREE.TorusGeometry(.026, .011, 6, 12, 3.6).rotateZ(s > 0 ? -2.4 : 1.95).translate(s * .098, .115, .183))] },
  goatee: { name: 'Goatee', build: () => [blob(0, -.012, .166, .05, .046, .036), new THREE.ConeGeometry(.036, .07, 10).rotateX(Math.PI).translate(0, -.055, .168)] },
  sideburns: { name: 'Sideburns', build: () => [-1, 1].map((s) => loft([[-.075, .02, .036], [-.05, .026, .05], [.03, .022, .04], [.09, .02, .034]]).translate(s * .192, .15, .062)) },
  full: { name: 'Full beard', build: () => [patch(1.5, (a) => jaw(a, -.085, .05), (a) => jaw(a, .03, .22), .042), ...tache()] },
};

// ---- piercings ----
// Any number at once. under: where the nose has its ring
export const PIERCINGS = {
  studs: { name: 'Studs', build: () => [-1, 1].map((s) => blob(s * (LOBE[0] + .012), LOBE[1], LOBE[2] + .012, .017)) },
  hoops: { name: 'Hoops', build: () => [-1, 1].map((s) => new THREE.TorusGeometry(.036, .009, 6, 18).rotateY(.5 * s).translate(s * (LOBE[0] + .012), LOBE[1] - .034, LOBE[2])) },
  nose: { name: 'Nose ring', build: (under) => [new THREE.TorusGeometry(.021, .0065, 6, 16).translate(0, under[0] - .006, under[1])] },
  brow: { name: 'Eyebrow', build: () => [blob(.128, .358, .188, .0125), blob(.137, .318, .186, .0125)] },
  lip: { name: 'Lip ring', build: () => [new THREE.TorusGeometry(.017, .0065, 6, 16).rotateY(.5).translate(.036, .05, .19)] },
};

// ---- accessories ----
// on: the joint it goes on. Any number can be worn at once, but only one hat
const ring = (r, tube, x, y, z, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 6, 20, arc).translate(x, y, z);
export const ACCESSORIES = {
  cap: { name: 'Cap', on: 'head', hat: true, build: (C) => [[loft([[.325, .235, .225, -.01], [.36, .238, .228, -.01], [.44, .2, .19, -.015], [.505, .11, .1, -.02], [.525, .03, .03, -.02]], 18), C.extra], [blob(0, .362, .25, .16, .018, .13), C.extra], [blob(0, .53, -.02, .028), WHITE]] },
  beanie: { name: 'Beanie', on: 'head', hat: true, build: (C) => [[loft([[.38, .235, .226, -.015], [.48, .226, .216, -.022], [.58, .196, .188, -.036], [.65, .145, .14, -.052], [.695, .08, .078, -.064], [.708, .025, .025, -.068]], 18), C.extra], [loft([[.325, .235, .226, -.012], [.338, .254, .245, -.012], [.405, .256, .247, -.014], [.42, .236, .227, -.014]], 18), new THREE.Color(C.extra).multiplyScalar(.72).getHex()]] },
  glasses: { name: 'Glasses', on: 'head', plain: true, build: () => [[ring(.078, .013, -.087, .235, .222), INK], [ring(.078, .013, .087, .235, .222), INK], [blob(0, .245, .226, .02, .01, .01), INK], ...[-1, 1].map((s) => [new THREE.CylinderGeometry(.01, .01, .24, 5).rotateX(Math.PI / 2).rotateY(s * -.24).translate(s * .19, .245, .11), INK])] },
  headphones: { name: 'Headphones', on: 'head', build: (C) => [[ring(.262, .02, 0, .22, -.01, Math.PI).scale(1, 1.18, 1), C.extra], ...[-1, 1].map((s) => [blob(s * .25, .2, -.01, .05, .09, .08), C.extra])] },
  backpack: { name: 'Backpack', on: 'chest', build: (C) => [[loft([[-.06, .13, .06, -.22], [-.03, .165, .1, -.225], [.22, .16, .1, -.22], [.33, .13, .08, -.2], [.36, .07, .04, -.19]]), C.extra], [loft([[-.01, .09, .03, -.33], [.01, .115, .045, -.325], [.11, .11, .04, -.325], [.13, .09, .025, -.32]]), C.extra],
    ...[-1, 1].map((s) => [new THREE.TorusGeometry(.17, .022, 6, 14, Math.PI * 1.1).rotateY(-Math.PI / 2).rotateX(.3).scale(1, 1, 1.12).translate(s * .135, .24, .0), C.extra])] },
};

// The body and its joints, dressed as `look` says.
function build(root, look) {
  const C = { ...LOOK.colors, ...look.colors }, of = (list, k) => list[look[k]] || list[LOOK[k]], shape = of(HEADS, 'head'), face = of(FACES, 'face'), eye = of(EYES, 'eyes'), nose = of(NOSES, 'nose'), beard = of(BEARDS, 'beard'), worn = (look.accessories || []).filter((a) => ACCESSORIES[a]);
  const hips = joint(root, 0, THIGH + SHIN + ANKLE, 0);
  hips.rotation.order = 'YXZ';
  hips.add(part([[loft([[-.13, .12, .11], [-.06, .18, .14], [.08, .18, .14]]), C.pants]], true, 0));

  // the t-shirt, a size too big, with a stripe round it
  const shirt = cloth(loft([[-.17, .25, .185], [-.15, .278, .205], [-.1, .269, .198], [-.05, .259, .192], [0, .25, .185], [.06, .243, .178], [.17, .2265, .164], [.2, .222, .16], [.33, .215, .145], [.4, .16, .12], [.44, .09, .085]], 28), C.shirt, C.stripe, .06, .17);
  const chest = joint(hips, 0, 0, 0, shirt.mesh, part([[loft([[.38, .062], [.52, .062]]), C.skin]]));

  const at = new THREE.Vector3(), place = (x, y, z) => { bend(shape, at.set(x, y, z)); return [at.x, at.y, at.z]; };
  const fit = (list, ...more) => {   // a part, bent to the head's shape
    for (const [g] of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...place(p.getX(i), p.getY(i), p.getZ(i))); }
    return part(list, ...more);
  };
  const head = joint(chest, 0, .47, 0,
    fit([[loft(HEAD, 18), C.skin], ...[-1, 1].map((s) => [ear(s), C.skin])]),
    fit(nose.build().map((g) => [g, new THREE.Color(C.skin).multiplyScalar(.8).getHex()])),
    fit(face.mouth(), false));
  const hair = (HAIR[look.hair] || HAIR[LOOK.hair]).build(worn.some((a) => ACCESSORIES[a].hat)); if (hair.length) head.add(fit(hair.map((g) => Array.isArray(g) ? [g[0], new THREE.Color(C.skin).lerp(new THREE.Color(C.hair), g[1]).getHex()] : [g, C.hair])));
  const whiskers = beard.build(); if (whiskers.length) head.add(fit(whiskers.map((g) => [g, beard.faint ? new THREE.Color(C.skin).lerp(new THREE.Color(C.hair), .38).getHex() : C.hair]), !beard.faint));
  const metal = (look.piercings || []).filter((a) => PIERCINGS[a]).flatMap((a) => PIERCINGS[a].build(nose.under)); if (metal.length) head.add(fit(metal.map((g) => [g, C.metal])));
  for (const a of worn) { const { on, plain, build } = ACCESSORIES[a]; ({ head, chest })[on].add((on === 'head' ? fit : part)(build(C), !plain)); }
  const eyes = [-1, 1].map((s) => joint(head, ...place(s * .082, .235, .183),
    part([[blob(0, 0, 0, .056 * eye.wide, .072 * eye.tall, .03, s * (eye.tilt || 0)), WHITE]]),
    part([[blob(-s * .012, -.006, .026, .031, Math.min(.041, .062 * eye.tall), .01), C.eyes], [blob(-s * .012, -.006, .032, .016, Math.min(.024, .042 * eye.tall), .008), INK]], false),
    // the eyelid lies flat over the top of the eye, no bigger than the eye itself
    ...(eye.lid ? [part([[new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.acos(1 - 2 * eye.lid)).scale(.058 * eye.wide, .074 * eye.tall, .044).rotateZ(s * (eye.tilt || 0)), C.skin]])] : [])));
  const brows = [-1, 1].map((s) => joint(head, ...place(s * .085, .335, .198), part([[blob(0, 0, 0, .052, .015, .018, s * face.brow), C.hair]], false)));

  for (const b of brows) b.userData.y = b.position.y;

  const arms = [-1, 1].map((s) => {
    const upper = joint(chest, s * .205, .345, 0, part([[loft([[-.23, .118, .112], [-.21, .128, .12], [-.1, .11, .105], [0, .092, .092], [.05, .05, .05]]), C.shirt]]));
    const lower = joint(upper, 0, -.22, 0, part([[loft([[-.24, .04], [-.1, .05], [.06, .05]]), C.skin], [blob(0, -.285, 0, .068, .078, .062), C.skin], [blob(-s * .02, -.265, .062, .026, .036, .03), C.skin]]));
    return { s, upper, lower };
  });
  const legs = [-1, 1].map((s) => {
    const thigh = joint(hips, s * .108, 0, 0, part([[loft([[-.41, .112, .116], [-.36, .122, .126], [-.2, .121, .124], [-.12, .102, .106], [-.04, .076, .08], [.03, .045, .05]]), C.pants]], true, 0));   // tapered at the top, where the shirt hides it
    // from the knee they flare, and bunch up in folds over the shoes
    const shin = joint(thigh, 0, -THIGH, 0, part([[cuff(loft([[-.385, .15, .16], [-.378, .2, .212, .008], [-.335, .204, .216, .008], [-.305, .172, .182, .004], [-.275, .184, .195, .004], [-.24, .177, .187], [-.215, .15, .158], [-.185, .158, .166], [-.13, .148, .154], [-.02, .124, .128], [.06, .1, .106]], 28)), C.pants]], true, 0));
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
export function createCharacter(look = LOOK) {
  const root = new THREE.Group();
  let rig, hips, chest, head, eyes, brows, arms, legs, shirt;
  function setLook(next) {
    if (rig) { rig.hips.traverse((o) => o.geometry?.dispose()); root.remove(rig.hips); }
    look = next; rig = build(root, look); ({ hips, chest, head, eyes, brows, arms, legs, shirt } = rig);
  }
  setLook(look);
  let phase = 0, time = 0, nextBlink = 2;
  const step = [0, 0, 0];
  const swing = (v, to, k) => v + (to - v) * k;
  let stride = 0, rush = 0, dash = 0, glance = 0, lift = 0, thud = 0, dip = 0, leader = 1;
  // speed: metres a second over the ground. turning: how fast it is turning, radians a second. air: off the ground.
  // rise: how fast it's going up, metres a second. crouch: gathering itself to jump
  // back: walking backwards. gaze: where to look, as an angle to the left of where the body points. still: no looking about
  function pose(dt, speed, turning = 0, air = false, back = false, rise = 0, crouch = false, gaze = 0, still = false) {
    time += dt;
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
      thigh.rotation.set(hip, 0, s * (.06 + .045 * rest)); shin.rotation.x = knee;
      // on the ground the foot stays flat; lifted, the toes point down so that the shoe hangs clear of the pants.
      // In a jump the leading foot is nearly level, and the one he pushed off from points steeply down
      const flat = swing(-(hip + knee) * .75 * (1 - .8 * stride * up) - .25 * stride * Math.max(0, Math.sin(p)), toes + ahead - bend, run);
      foot.rotation.set(swing(flat, (s === leader ? .1 : 1.25) - lean - hip - knee, split), s * .22, 0);
      foot.position.y = -SHIN - (s === leader ? .02 : .05) * split;
      // how high the hips must be for this foot to touch the ground: on its toes when pushing off
      tallest = Math.max(tallest, swing(THIGH * Math.cos(hip) + SHIN * Math.cos(hip + knee) + ANKLE,
        THIGH * Math.cos(ahead) + SHIN * Math.cos(bend - ahead) + ANKLE * Math.cos(toes) + Math.max(.26 * Math.sin(toes), -.09 * Math.sin(toes)), run));
    }
    const flight = Math.max(0, Math.cos(2 * phase - 8.92)) ** 2, bounce = swing(Math.abs(Math.cos(phase)), .5 + .5 * Math.cos(2 * phase - 8.92), run), breath = Math.sin(time * 2.1);
    hips.position.y = tallest + (.05 + .03 * dash) * run * flight - .012 * rest * (1 + breath) * .5;
    hips.position.x = .02 * run * Math.cos(phase);   // over whichever foot is down
    hips.rotation.set(lean, .16 * stride * Math.sin(phase), .05 * stride * Math.cos(phase) + rest * .03 * Math.sin(time * .8) - THREE.MathUtils.clamp(turning * .03, -.16, .16) * stride);
    const squash = 1 + .035 * stride * (bounce - .5) + .012 * rest * breath;   // loose and springy
    chest.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)); chest.rotation.set(0, .32 * glance - (.3 + .1 * run) * stride * Math.sin(phase), 0);
    chest.updateMatrix(); for (const { thigh } of legs) thigh.updateMatrix();
    shirt.drape(chest, legs.map((l) => l.thigh));
    for (const { s, upper, lower } of arms) {
      const p = phase + (s > 0 ? 0 : Math.PI);
      const arm = Math.sin(p - .3 * run);   // the arms trail the legs a little; elbows bent, closing in front and opening behind
      upper.rotation.set((s === leader ? .7 : -.9) * split + .5 * dip + swing(-A * .95 * arm, .24 - (.92 + .2 * dash) * arm, run) + .05 * rest * Math.sin(time * 1.3 + s), -s * .12 * run * Math.max(0, arm), s * (.2 + run * (.44 - .08 * arm) + .03 * rest * breath + .75 * lift));
      lower.rotation.x = -(.22 + stride * .25 + 1.0 * rush + (.25 + .3 * run) * stride * arm);
    }
    // the head stays level, nods with the step, and looks about when standing
    const look = still ? 0 : rest * .45 * THREE.MathUtils.smoothstep(Math.sin(time * .55), .3, .9) - rest * .4 * THREE.MathUtils.smoothstep(Math.sin(time * .37 + 2), .5, .95);
    head.rotation.set(-.1 * rush - .12 * dash + .05 * stride * Math.cos(phase * 2 + .6), .68 * glance + .14 * stride * Math.sin(phase) + look * (1 - Math.min(1, Math.abs(glance))), -hips.rotation.z * .6);
    if (time > nextBlink + .13) nextBlink = time + 1.5 + Math.random() * 3.5;
    const open = time > nextBlink ? .08 : 1;
    for (const e of eyes) e.scale.y = open;
    for (const b of brows) b.position.y = b.userData.y + .012 * rush - (open < 1 ? .012 : 0);
  }
  pose(0, 0);
  return { root, pose, setLook, get look() { return look; } };
}
