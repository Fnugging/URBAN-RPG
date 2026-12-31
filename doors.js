// ---------- Doors ----------
// Some lead somewhere else: the screen fades, and he's there. A locked one stays shut, and offers nothing.
// The doors of whatever's on the map (`solid.doors`: see walkup.js). F, or a click on the prompt, opens and closes the one in reach.
// A closed door is in the way; an open one swings away from whoever opened it (or always inwards, if it only goes that way), and stands beside the doorway.
import * as THREE from 'three';
import { shapes, INK } from './shapes.js';
import { objMat } from './models.js';
import { SWING } from './solid.js';

const REACH = 1.9, ASIDE = .2, SLANT = .35, BESIDE = .75, DARK = .22, HOLD = .12, CLEAR = .35;   // REACH: how far in front of a door he can be to open and close it, on either side, and ASIDE: how far past the edges of the doorway, with SLANT more for every metre back, so he can stand a bit diagonally from it. BESIDE: how near one that's open he can be to close it, wherever he is, even behind it. DARK, HOLD, CLEAR: seconds to fade out, stay dark and fade back in

export function createDoors(scene, solids, { h, btn }, go) {   // go: puts him at a place: { x, z, y, turn }
  let doors = [], near = null, side = 1, trip = null;   // trip: on his way through a door that leads somewhere
  const dark = h('div', { class: 'door-dark', 'aria-hidden': 'true' }); document.body.append(dark);
  const prompt = btn('', () => use()); prompt.className = 'door-prompt'; prompt.hidden = true; document.body.append(prompt);

  function leaf({ w, h: high, color, dark, window, fan }) {   // hung on x = 0, reaching along +x
    const kit = shapes(), { box, ball } = kit, m = kit.at(0, 0, 0), W = w - .04;
    box(m, color, .02, W, .01, high - .02, -.045, .045, -.02);
    for (const s of [-1, 1]) {
      const f = kit.at(w / 2, 0, 0, s < 0 ? Math.PI : 0), x = w / 2 - .17;
      if (fan) {   // four panels under a half-round window, a letterbox and a second lock
        const x_ = w / 2 - .02, arc = (r, y) => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r * .84]; });
        for (const d of [-1, 1]) for (const [a, b] of [[.16, .74], [.92, 1.5]]) box(f, dark, d * .27 - .19, d * .27 + .19, a, b, .045, .06, .012);
        kit.light = 4.55; kit.slab(f, 0xd6f6ff, arc(.4, 1.66), .045, .065, .02); kit.light = 0;
        // the paint has faded, most of all lower down, where the sun and the rain get at it
        for (const d of [-1, 1]) box(f, 0x945464, d * .27 - .18, d * .27 + .18, .17, .4, .045, .063, 0);
        box(f, 0xba7c80, -x_, x_, .02, .11, .045, .058, 0);
        for (const a of [-.8, 0, .8]) kit.slab(f, dark, [[-.015, 0], [.015, 0], [.015, .33], [-.015, .33]].map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a) * 1.12, 1.66 + u * Math.sin(a) + v * Math.cos(a)]), .065, .075, 0);
        box(f, 0xc8963c, -.14, .14, .8, .86, .045, .07, .01); box(f, 0xc8963c, s * (w / 2 - .12) - .03, s * (w / 2 - .12) + .03, 1.14, 1.22, .045, .07, .008); ball(f, 0xffd021, s * (w / 2 - .12), high * .43, .1, .055, -.016); continue;
      }
      box(f, dark, -x, x, .2, high * .4, .045, .06, .018);
      if (window) { kit.light = 4.5; box(f, 0xffd98a, -x, x, high * .47, high - .22, .045, .06, .018); kit.light = 0; box(f, INK, -.02, .02, high * .47, high - .22, .06, .07, 0); }
      else box(f, dark, -x, x, high * .47, high - .22, .045, .06, .018);
      ball(f, 0xffd021, s * (w / 2 - .12), high * .43, .1, .05, -.016);
    }
    const mesh = new THREE.Mesh(kit.finish(), objMat); mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  // how far he is from a door's leaf, if he's beside it
  const past = (b, at) => { const dx = at.x - b.x, dz = at.z - b.z, far = Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.hx), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.hz)); return far < BESIDE ? far : Infinity; };
  const behind = ({ box: b, open }, at) => ((at.x - b.x) * b.s + (at.z - b.z) * b.c) * open < 0;   // whether an open one stands between him and the doorway
  function use() { if (!near || trip) return; if (near.leads) trip = { to: near.leads, t: 0, there: false }; else solids.swing(near, near.open ? 0 : side); }
  return {
    set() {
      for (const d of doors) { scene.remove(d.hinge); d.hinge.children[0].geometry.dispose(); }
      doors = solids.doors;
      for (const d of doors) {
        const c = Math.cos(d.turn), s = Math.sin(d.turn);
        d.hinge = new THREE.Group(); d.hinge.position.set(d.x - c * d.w / 2, d.y, d.z + s * d.w / 2); d.hinge.rotation.y = d.turn; d.hinge.add(leaf(d)); d.swing = 0; scene.add(d.hinge);
      }
      near = trip = null; dark.style.opacity = 0;
    },
    use,
    frame(dt, at, y, on) {   // on: someone is walking about, at `at` and height y
      if (trip) {
        trip.t += Math.min(dt, .05); if (!on) trip = null; else if (!trip.there && trip.t >= DARK) { trip.there = true; go(trip.to); at = trip.to; y = trip.to.y; }
        dark.style.opacity = !trip ? 0 : trip.t < DARK ? trip.t / DARK : Math.min(1, 1 - (trip.t - DARK - HOLD) / CLEAR); if (trip?.t >= DARK + HOLD + CLEAR) trip = null;
      }
      near = null; let best = REACH + .1, within = false;
      for (const d of doors) {
        d.swing += (d.open - d.swing) * (1 - Math.exp(-9 * dt)); d.hinge.rotation.y = d.turn + (d.wide || SWING) * d.swing;
        const dx = at.x - d.x, dz = at.z - d.z, c = Math.cos(d.turn), s = Math.sin(d.turn), along = dx * c - dz * s, u = Math.abs(along), v = dx * s + dz * c, aside = ASIDE + SLANT * Math.abs(v), hinge = d.leads || d.open || (d.way || (v > 0 ? 1 : -1)) * v > 0 || Math.abs(v) > d.w + .15 ? -aside : .1;   // (a door that opens towards him needs him clear of its hinge, or out of its reach, or he'd end up shut in behind it)
        let far = u < d.w / 2 + aside && along > hinge - d.w / 2 && Math.abs(v) < REACH ? Math.hypot(Math.max(0, u - d.w / 2) * .5, v) : Infinity; if (d.open) far = Math.min(far, past(d.box, at));
        if (on && !d.locked && far < best && Math.abs(y - d.y) < 1) { best = far; near = d; side = v > 0 ? 1 : -1; within = u < d.w / 2 + .2 && Math.abs(v) < .45 && !behind(d, at); }
      }
      // nobody gets shut in the doorway: it stays open till they're out of it
      prompt.hidden = !near || !!trip || near.open && within; if (prompt.hidden) near = null; else { const text = near.leads ? 'F  ' + near.says : near.open ? 'F  Close door' : 'F  Open door'; if (prompt.textContent !== text) prompt.textContent = text; }
    },
  };
}
