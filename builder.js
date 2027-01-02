// ---------- Builder ----------
// Runs in the background, apart from the game (see stock.js), and makes the shapes of things: each one in full, and a plainer copy for far away.
import * as THREE from './vendor/three.module.js';
import { MODELS } from './models.js';
import { INK } from './shapes.js';

const ink = new THREE.Color(INK), LINE = .06, SPECK = .004;   // the biggest triangle that's left out from afar, in square metres: of an outline, and of anything else

function plainer({ position, color, glow, normal }) {
  const p = position.array, c = color.array, keep = [];
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, area = Math.sqrt(x * x + y * y + z * z) / 2, line = Math.abs(c[i] - ink.r) < 1e-4 && Math.abs(c[i + 1] - ink.g) < 1e-4 && Math.abs(c[i + 2] - ink.b) < 1e-4;
    if (area > (line ? LINE : SPECK)) keep.push(i / 3);
  }
  const some = ({ array: a, itemSize: n }) => { const out = new Float32Array(keep.length * 3 * n); let at = 0; for (const k of keep) for (let j = k * n; j < (k + 3) * n; j++) out[at++] = a[j]; return [out, n]; };
  return { position: some(position), color: some(color), glow: some(glow), normal: some(normal) };
}

onmessage = ({ data: { id, type, seed, wear } }) => {
  const g = MODELS[type].build({ seed, wear }), a = g.attributes, far = plainer(a), near = {};
  for (const name of ['position', 'color', 'glow', 'normal']) near[name] = [a[name].array, a[name].itemSize];
  const { center, radius } = g.boundingSphere;
  postMessage({ id, near, far, extra: g.userData, sphere: [center.x, center.y, center.z, radius] }, [...new Set([near, far].flatMap((v) => Object.values(v).map(([list]) => list.buffer)))]);
};
