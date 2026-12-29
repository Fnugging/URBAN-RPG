// ---------- Drawing tools for models ----------
// Chunky coloured shapes with thick dark outlines, joined into one geometry: what gives everything in the city the same look.
import * as THREE from 'three';

export const INK = 0x1c1030;                                // the outlines
export const IRON = 0x40396e, IRON_LIGHT = 0x675fa3;        // wrought iron: fences, lamps, drains
export const PAVEMENT = .26;                                // how high the pavement stands over the road

// half: nothing's outline goes past x = -half or half, so that pieces can join there. bend(v): moves every corner, after all else.
export function shapes({ half = Infinity, bend } = {}) {
  const pos = [], col = [], glow = [], v = new THREE.Vector3(), c = new THREE.Color();

  // Everything goes through here: moved into place by m, then bent.
  // ink: how thick its outline is, in metres. The outline is the same shape a size larger and inside out, so only what shows round the edges
  // is seen. Over 0: the shape is fixed to something behind it, so its outline lies just in front of that. Under 0: it stands free. 0: none.
  function put(p, hex, m, clamp) {
    c.setHex(hex);
    for (let i = 0; i < p.length; i += 3) {
      v.fromArray(p, i); if (m) v.applyMatrix4(m);
      if (clamp && !kit.proud) v.x = THREE.MathUtils.clamp(v.x, -half, half);   // (no outline between two joined pieces)
      bend?.(v);
      pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); glow.push(hex === INK || !kit.light ? kit.piece * -.01 : kit.light);
    }
  }
  function add(geo, hex, m, ink = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array;
    put(p, hex, m);
    if (!ink) return;
    const size = Math.abs(ink), big = new Float32Array(p.length), sides = new Map(), keys = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), tri = new THREE.Triangle();
    let behind = Infinity;
    for (let i = 0; i < p.length; i += 9) {
      tri.set(a.fromArray(p, i), b.fromArray(p, i + 3), d.fromArray(p, i + 6));
      const flat = tri.getArea() < 1e-8, n = tri.getNormal(new THREE.Vector3());
      for (let k = i; k < i + 9; k += 3) {
        const key = Math.round(p[k] * 1e3) + ',' + Math.round(p[k + 1] * 1e3) + ',' + Math.round(p[k + 2] * 1e3); keys.push(key);
        if (!sides.has(key)) sides.set(key, []);
        const list = sides.get(key); if (!flat && !list.some((q) => q.dot(n) > .999)) list.push(n);
        behind = Math.min(behind, p[k + 2]);
      }
    }
    const out = new Map();
    for (const [key, list] of sides) {
      const n = list.reduce((sum, q) => sum.add(q), new THREE.Vector3()).normalize();
      out.set(key, n.multiplyScalar(size / Math.max(.5, Math.min(1, ...list.map((q) => q.dot(n))))));
    }
    for (let i = 0; i < p.length; i += 3) {
      const o = out.get(keys[i / 3]), to = i % 9 === 0 ? i : i % 9 === 3 ? i + 3 : i - 3;   // (each triangle turned round)
      big[to] = p[i] + o.x; big[to + 1] = p[i + 1] + o.y;
      big[to + 2] = ink > 0 && p[i + 2] < behind + 1e-3 ? behind + .014 : p[i + 2] + o.z;
    }
    put(big, INK, m, true);
  }
  const at = (x, y, z, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
  const cuts = (n) => Math.max(1, Math.ceil(Math.abs(n) / 1.1));
  // a box from one corner to the other, in the frame m
  function box(m, hex, x0, x1, y0, y1, z0, z1, ink = m ? .035 : -.06) {
    add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, cuts(x1 - x0), cuts(y1 - y0), 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, m, ink);
  }
  // a flat outline [[x, y], ...] made z0 to z1 thick
  function slab(m, hex, points, z0, z1, ink = .035) {
    add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), hex, m, ink);
  }
  // a floor plan [[x, z], ...] made y0 to y1 tall
  function storey(hex, plan, y0, y1, ink = 0) {
    add(new THREE.ExtrudeGeometry(new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false, steps: cuts(y1 - y0) }).rotateX(-Math.PI / 2).translate(0, y0, 0), hex, null, ink);
  }
  const ball = (m, hex, x, y, z, r, ink = -.025) => add(new THREE.SphereGeometry(r, 10, 7).translate(x, y, z), hex, m, ink);

  function finish() {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1));
    out.computeVertexNormals(); out.computeBoundingSphere();
    return out;
  }
  const kit = {
    light: 0,       // what the next shapes light up as (see objMat in models.js)
    piece: 0,       // the number of the piece of furniture they're part of, if any (see `gone` in models.js). 31: a small prop outdoors, which fades when the camera's right up against it
    proud: false,   // true for what may stand out past the sides
    add, at, cuts, box, slab, storey, ball, finish,
  };
  return kit;
}
