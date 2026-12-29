// ---------- Doors ----------
// The doors of whatever's on the map (`solid.doors`: see walkup.js). F, or a click on the prompt, opens and closes the one in reach.
// A closed door is in the way; an open one swings away from whoever opened it (or always inwards, if it only goes that way), and stands beside the doorway.
import * as THREE from 'three';
import { shapes, INK } from './shapes.js';
import { objMat } from './models.js';
import { SWING } from './solid.js';

const REACH = 1.7;

export function createDoors(scene, solids, { h, btn }) {
  let doors = [], near = null, side = 1;
  const prompt = btn('', () => use()); prompt.className = 'door-prompt'; prompt.hidden = true; document.body.append(prompt);

  function leaf({ w, h: high, color, dark, window }) {   // hung on x = 0, reaching along +x
    const kit = shapes(), { box, ball } = kit, m = kit.at(0, 0, 0), W = w - .04;
    box(m, color, .02, W, .01, high - .02, -.045, .045, -.02);
    for (const s of [-1, 1]) {
      const f = kit.at(w / 2, 0, 0, s < 0 ? Math.PI : 0), x = w / 2 - .17;
      box(f, dark, -x, x, .2, high * .4, .045, .06, .018);
      if (window) { kit.light = 4.5; box(f, 0xffd98a, -x, x, high * .47, high - .22, .045, .06, .018); kit.light = 0; box(f, INK, -.02, .02, high * .47, high - .22, .06, .07, 0); }
      else box(f, dark, -x, x, high * .47, high - .22, .045, .06, .018);
      ball(f, 0xffd021, s * (w / 2 - .12), high * .43, .1, .05, -.016);
    }
    const mesh = new THREE.Mesh(kit.finish(), objMat); mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  function use() { if (near) solids.swing(near, near.open ? 0 : side); }
  return {
    set() {
      for (const d of doors) { scene.remove(d.hinge); d.hinge.children[0].geometry.dispose(); }
      doors = solids.doors;
      for (const d of doors) {
        const c = Math.cos(d.turn), s = Math.sin(d.turn);
        d.hinge = new THREE.Group(); d.hinge.position.set(d.x - c * d.w / 2, d.y, d.z + s * d.w / 2); d.hinge.rotation.y = d.turn; d.hinge.add(leaf(d)); d.swing = 0; scene.add(d.hinge);
      }
      near = null;
    },
    use,
    frame(dt, at, y, on) {   // on: someone is walking about, at `at` and height y
      near = null; let best = REACH;
      for (const d of doors) {
        d.swing += (d.open - d.swing) * (1 - Math.exp(-9 * dt)); d.hinge.rotation.y = d.turn + (d.wide || SWING) * d.swing;
        const far = Math.hypot(at.x - d.x, at.z - d.z); if (on && far < best && Math.abs(y - d.y) < 1) { best = far; near = d; side = (at.x - d.x) * Math.sin(d.turn) + (at.z - d.z) * Math.cos(d.turn) > 0 ? 1 : -1; }
      }
      // nobody gets shut in the doorway: it stays open till they're out of it
      prompt.hidden = !near || near.open && best < .75; if (prompt.hidden) near = null; else { const text = near.open ? 'F  Close door' : 'F  Open door'; if (prompt.textContent !== text) prompt.textContent = text; }
    },
  };
}
