// ---------- Shutters ----------
// The steel roller shutters over some shop windows: down at night and up by day (`hour` in dusk.js), by themselves. Nobody can work them.
// Each has a curtain of its own, apart from its building, that slides up its tracks. Whatever of it has gone past the drum in the housing is rolled up, and isn't seen.
import { Mesh } from './vendor/three.module.js';
import { MODELS, objMat } from './models.js';
import { hour } from './dusk.js';

const TIME = 7;   // seconds to go all the way up or down

export function createShutters(scene) {
  let all = [];
  const put = (s) => {
    const p = s.mesh.geometry.attributes.position, lift = s.up * s.open;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.min(s.top, s.rest[i] + lift));
    p.needsUpdate = true;
  };
  return {
    get all() { return all; },
    clear() { for (const s of all) { scene.remove(s.mesh); s.mesh.geometry.dispose(); } all = []; },
    add(building, { type }) {   // building: the mesh it's on
      const shutter = MODELS[type].shutter; if (!shutter) return;
      const mesh = new Mesh(shutter.build(), objMat), p = mesh.geometry.attributes.position; mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.copy(building.position); mesh.rotation.copy(building.rotation); scene.add(mesh);
      const s = { mesh, building, up: shutter.up, top: shutter.top, rest: Float32Array.from({ length: p.count }, (_, i) => p.getY(i)), open: hour.night ? 0 : 1 }; all.push(s); put(s);
    },
    frame(dt) {
      for (const s of all) {
        s.mesh.visible = s.building.visible; const to = hour.night ? 0 : 1; if (s.open === to) continue;
        s.open = to > s.open ? Math.min(to, s.open + dt / TIME) : Math.max(to, s.open - dt / TIME); put(s);
      }
    },
  };
}
