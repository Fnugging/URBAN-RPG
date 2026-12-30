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
// and trees), row: 7 (a row house exactly 7 m wide, front to +z: it snaps to the side of others of its kind),
// join: { sidewalk: [[0, 5]] } (snaps to a sidewalk, 5 m in front of its middle; any number of such places), reach: 2 (how near it has to be to snap, in metres), wear: true (gets the Weathering slider), scatter: 3 (can be painted on in handfuls, 3 m apart),
// solid: [[x0, x1, z0, z1, top, ...]] (boxes to stand on, or that are in the way: see solid.js), with solid.doors and solid.ladders if it has any.
// build must give a new geometry each time. seed (1 to 99999) is what the ‹ › buttons change: use it to vary the model.
import * as THREE from 'three';
import { brownstoneGeometry, brownstoneSolid, WIDTH } from './brownstone.js';
import { townhouseGeometry, townhouseSolid } from './townhouse.js';
import { walkupGeometry, walkupSolid, WALKUP_WIDTH } from './walkup.js';
import { tenementGeometry, tenementSolid, TENEMENT_WIDTH } from './tenement.js';
import { cornerGeometry, cornerSolid, sidewalkGeometry, lampGeometry, sidewalkSolid, lampSolid } from './street.js';

// A model the other way round, left for right: for the far side of a street, where its doors then face the ones across from them.
function mirrored(build) {
  return (options) => {
    const g = build(options);
    for (const { array: a, itemSize: n } of [g.attributes.position, g.attributes.color, g.attributes.glow])
      for (let i = 0; i < a.length; i += n * 3) for (let k = 0; k < n; k++) { const was = a[i + n + k]; a[i + n + k] = a[i + n * 2 + k]; a[i + n * 2 + k] = was; }   // (each triangle turned round, to face outwards still)
    const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i] = -p[i];
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  };
}
const mirroredSolid = (list) => list.map(([x0, x1, z0, z1, top, bottom, end, f]) => [-x1, -x0, z0, z1, top, bottom, end, f && { x: -f.x, z: f.z, turn: -f.turn }]);

export const MODELS = {
  brownstone: { name: 'Brownstone', category: 'Buildings', search: 'house row townhouse stoop new york fence gate', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: brownstoneSolid, build: brownstoneGeometry },
  brownstoneMirrored: { name: 'Brownstone, mirrored', category: 'Buildings', search: 'house row townhouse stoop new york fence gate opposite flipped', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: mirroredSolid(brownstoneSolid), build: mirrored(brownstoneGeometry) },
  townhouse: { name: 'Townhouse', category: 'Buildings', search: 'house row brick flat stoop iron railing new york greek', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: townhouseSolid, build: townhouseGeometry },
  walkup: { name: 'Corner walkup', category: 'Buildings', search: 'apartment tenement bodega deli shop fire escape home brick', rooted: true, join: { brownstone: [[(WIDTH + WALKUP_WIDTH) / 2, 0]] }, solid: walkupSolid, build: walkupGeometry },
  tenement: { name: 'Corner tenement', category: 'Buildings', search: 'apartment corner shop store awning fire escape brick sandstone arched', rooted: true, join: { brownstoneMirrored: [[-(WIDTH + TENEMENT_WIDTH) / 2, 0]] }, solid: tenementSolid, build: tenementGeometry },
  sidewalk: { name: 'Sidewalk', category: 'Street', search: 'pavement curb kerb drain slate path', rooted: true, row: WIDTH, join: { brownstone: [[0, 8.55]], brownstoneMirrored: [[0, 8.55]], townhouse: [[0, 8.55]] }, solid: sidewalkSolid, build: sidewalkGeometry },
  sidewalkCorner: { name: 'Sidewalk corner', category: 'Street', search: 'pavement curb kerb slate path', rooted: true, join: { sidewalk: [[6.5, 0]] }, solid: cornerSolid, build: cornerGeometry },
  sidewalkCornerMirrored: { name: 'Sidewalk corner, mirrored', category: 'Street', search: 'pavement curb kerb slate path opposite flipped', rooted: true, join: { sidewalk: [[-6.5, 0]] }, solid: mirroredSolid(cornerSolid), build: mirrored(cornerGeometry) },
  lamp: { name: 'Street lamp', category: 'Street', search: 'light lamppost lantern', rooted: true, join: { sidewalk: [[-3.5, 2.8], [3.5, 2.8]] }, reach: 1.8, solid: lampSolid, build: lampGeometry },
};

// category -> its models' keys, as the World Builder lists them
export const catalog = {};
for (const [key, m] of Object.entries(MODELS)) catalog[m.category] = (catalog[m.category] ? catalog[m.category] + ' ' : '') + key;

export const objMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, shadowSide: THREE.FrontSide });   // (FrontSide: or a model's outline would shade the whole of it)

// Things that light up at dusk. A model's optional `glow` attribute says which of its corners do: 0 doesn't, otherwise a kind plus a
// number from 0 to 1 that is the window's own, so that each keeps its own hours:
//   1 glass, 2 the shine on it (they go on and off together, by that number), 3 a lit room's walls and furniture, 4 an indoor lamp, always on; 5 a street lamp
//   (3.61 to 3.9 and 4.61 to 4.9: the same as 3 and 4, on furniture. The last two digits are the number of the piece, and its outlines are that below 0)
export const clock = { value: 0 };   // seconds
export const gone = { value: new Float32Array(32) };   // how far each piece of furniture has faded, 0 to 1, to see him past it
objMat.onBeforeCompile = (s) => {
  s.uniforms.clock = clock; s.uniforms.gone = gone;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute float glow; uniform float clock, gone[32]; varying vec4 vLit; varying float vRoom, vGone, vProp;
    float dice(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vLit = vec4(0.); vRoom = glow > 2.99 && glow < 4. ? 1. : 0.;
    int piece = int(floor((fract(glow) - .6) * 100. + .5)); if (glow < 0.) piece = int(floor(glow * -100. + .5)); vGone = (glow < 0. || glow > 3.605 && glow < 4.95) && piece > 0 && piece < 31 ? gone[piece] : 0.; vProp = glow < 0. && piece == 31 ? 1. : 0.;
    if (glow > .5 && vRoom < .5) {
      float kind = floor(glow), id = fract(glow), me = dice(id, floor(modelMatrix[3].x * 2.) + floor(modelMatrix[3].z * 2.) * .37);
      float hours = clock / (25. + 70. * me) + me * 50., turn = floor(hours), since = fract(hours) * (25. + 70. * me);
      float on = step(dice(me, turn), .5), was = step(dice(me, turn - 1.), .5);
      if (since < .5 && on > was) on = step(.45, dice(floor(clock * 16.), me));   // stutters as it comes on
      vec3 lamp = vec3(1., .52, .1);   // every lit window is the same warm yellow
      if (kind > 3.5) on = 1.;
      if (kind > 4.5) lamp = vec3(1., .19, .01);
      lamp *= .94 + .06 * sin(clock * 7. + me * 40.) * sin(clock * 2.3 + me * 9.);
      if (kind > 1.5 && kind < 2.5) lamp *= 1.25;
      vLit = vec4(lamp, on);
    }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLit; varying float vRoom, vGone, vProp;')
    // fades out as a finer and finer grid of dots
    .replace('#include <color_fragment>', `#include <color_fragment>
    float faded = max(vGone, vProp * (1. - smoothstep(.45, 1.1, length(vViewPosition))));
    if (faded > .01) { vec2 q = mod(floor(gl_FragCoord.xy), 4.), h = floor(q / 2.), l = mod(q, 2.); if (faded > (4. * mod(2. * l.x + 3. * l.y, 4.) + mod(2. * h.x + 3. * h.y, 4.) + .5) / 16.) discard; }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb *= 1. - vLit.a * .85; totalEmissiveRadiance += vLit.rgb * vLit.a + diffuseColor.rgb * vRoom * vec3(.5, .36, .27);')
    // a pool of lamplight stays orange even on blue stone, which by itself would only turn it grey
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_SPOT_LIGHTS > 0
      float lampLit = 0.;
      for (int k = NUM_SPOT_LIGHT_SHADOWS; k < NUM_SPOT_LIGHTS; k++) {
        IncidentLight lamp; getSpotLightInfo(spotLights[k], geometryPosition, lamp);
        float facing = max(dot(normal, lamp.direction), 0.);
        reflectedLight.directDiffuse += lamp.color * facing * .06; lampLit += lamp.color.r * facing;
      }
      vec3 warm = mix(vec3(1.), vec3(1., .66, .26), min(1., lampLit * .22));
      reflectedLight.directDiffuse *= warm; reflectedLight.indirectDiffuse *= warm;
    #endif`);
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
