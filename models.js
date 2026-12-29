// ---------- Everything the World Builder can place ----------
// Each model is one entry in MODELS:
//
//   crate: {
//     name: 'Crate', category: 'Street props',   // the heading it's listed under in the World Builder
//     build: ({ seed, wear }) => combine([       // its shape, in metres, standing on y = 0
//       { geo: new THREE.BoxGeometry(1, 1, 1), color: 0x9a6b3f, pos: [0, .5, 0] },
//     ]),
//   }
//
// Optional: search: 'box wooden' (other words that find it), rooted: true (stands on y = 0 even when tilted, for buildings
// and trees), row: 7 (a row house exactly 7 m wide, front to +z: it snaps to the side of others), wear: true (gets the Weathering slider), scatter: 3 (can be painted on in handfuls, 3 m apart).
// build must give a new geometry each time. seed (1 to 99999) is what the ‹ › buttons change: use it to vary the model.
import * as THREE from 'three';
import { brownstoneGeometry, WIDTH as BROWNSTONE } from './brownstone.js';

export const MODELS = {
  brownstone: { name: 'Brownstone', category: 'Buildings', search: 'house row townhouse stoop new york', rooted: true, row: BROWNSTONE, build: brownstoneGeometry },
};

// category -> its models' keys, as the World Builder lists them
export const catalog = {};
for (const [key, m] of Object.entries(MODELS)) catalog[m.category] = (catalog[m.category] ? catalog[m.category] + ' ' : '') + key;

export const objMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, shadowSide: THREE.FrontSide });   // (FrontSide: or a model's outline would shade the whole of it)

// Things that light up at dusk. A model's optional `glow` attribute says which of its corners do: 0 doesn't, otherwise a kind plus a
// number from 0 to 1 that is the window's own, so that each keeps its own hours:
//   1 glass, 2 the shine on it, 3 a blind (all three go on and off together, by that number), 4 a lamp, always on
export const clock = { value: 0 };   // seconds
objMat.onBeforeCompile = (s) => {
  s.uniforms.clock = clock;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute float glow; uniform float clock; varying vec4 vLit;
    float dice(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vLit = vec4(0.);
    if (glow > .5) {
      float kind = floor(glow), id = fract(glow), me = dice(id, floor(modelMatrix[3].x * 2.) + floor(modelMatrix[3].z * 2.) * .37);
      float hours = clock / (25. + 70. * me) + me * 50., turn = floor(hours), since = fract(hours) * (25. + 70. * me);
      float on = step(dice(me, turn), .5), was = step(dice(me, turn - 1.), .5);
      if (since < .5 && on > was) on = step(.45, dice(floor(clock * 16.), me));   // stutters as it comes on
      vec3 lamp = mix(vec3(1., .36, .05), vec3(1., .62, .13), me);
      if (me > .86) lamp = vec3(.16, .42, 1.) * (.55 + .45 * dice(floor(clock * 5.), me));   // someone's television
      if (kind > 3.5) { on = 1.; lamp = vec3(1., .6, .16); }
      lamp *= .94 + .06 * sin(clock * 7. + me * 40.) * sin(clock * 2.3 + me * 9.);
      if (kind > 1.5 && kind < 2.5) lamp *= 1.25;
      #ifdef USE_COLOR
        if (kind > 2.5 && kind < 3.5) lamp = color * .85 + lamp * .12;
      #endif
      vLit = vec4(lamp, on);
    }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLit;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb *= 1. - vLit.a * .85; totalEmissiveRadiance += vLit.rgb * vLit.a;');
};

// Coloured shapes joined into one: [{ geo, color, pos, rot, scale }], the last three optional.
export function combine(parts) {
  const at = [], col = [], v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (const { geo, color = 0xffffff, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
    m.compose(new THREE.Vector3(...pos), q.setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)); c.set(color);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); at.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3), 1));
  out.computeVertexNormals(); out.computeBoundingSphere();
  return out;
}
