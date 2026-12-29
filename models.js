// ---------- Everything the World Builder can place ----------
// Empty for now. Each model is one entry in MODELS:
//
//   crate: {
//     name: 'Crate', category: 'Street props',   // the heading it's listed under in the World Builder
//     build: ({ seed, wear }) => combine([       // its shape, in metres, standing on y = 0
//       { geo: new THREE.BoxGeometry(1, 1, 1), color: 0x9a6b3f, pos: [0, .5, 0] },
//     ]),
//   }
//
// Optional: search: 'box wooden' (other words that find it), rooted: true (stands on y = 0 even when tilted, for buildings
// and trees), wear: true (gets the Weathering slider), scatter: 3 (can be painted on in handfuls, 3 m apart).
// build must give a new geometry each time. seed (1 to 99999) is what the ‹ › buttons change: use it to vary the model.
import * as THREE from 'three';

export const MODELS = {};

// category -> its models' keys, as the World Builder lists them
export const catalog = {};
for (const [key, m] of Object.entries(MODELS)) catalog[m.category] = (catalog[m.category] ? catalog[m.category] + ' ' : '') + key;

export const objMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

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
  out.computeVertexNormals(); out.computeBoundingSphere();
  return out;
}
