// ---------- Doors ----------
// Some lead somewhere else: the screen fades, and he's there. A locked one stays shut, and offers nothing.
// The doors of whatever's on the map (`solid.doors`: see walkup.js). F, or a click on the prompt, opens and closes the one in reach.
// One with `roll` goes up instead: a garage door of wooden panels, in four rows that follow one another up and back along under the ceiling.
// A closed door is in the way; an open one swings away from whoever opened it (or always inwards, if it only goes that way), and stands beside the doorway.
import * as THREE from './vendor/three.module.js';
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
    const clear = window === true, x0 = .17, x1 = w - .17, y0 = high * .47, y1 = high - .22;   // clear: a shop's, with nothing in its window, like the shop's own windows. ('lit' is for doors that only lead somewhere else)
    if (!clear) box(m, color, .02, W, .01, high - .02, -.045, .045, -.02);
    else {
      const shape = new THREE.Shape([[.02, .01], [W, .01], [W, high - .02], [.02, high - .02]].map(([x, y]) => new THREE.Vector2(x, y))); shape.holes.push(new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(([x, y]) => new THREE.Vector2(x, y))));
      kit.add(new THREE.ExtrudeGeometry(shape, { depth: .09, bevelEnabled: false }).translate(0, 0, -.045), color, m, -.02); box(m, color, w / 2 - .022, w / 2 + .022, y0 - .01, y1 + .01, -.03, .03, -.01);
    }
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
      box(f, dark, -x, x, .2, high * .4, .04, .07, .018);
      if (window === 'lit') { kit.light = 4.5; box(f, 0xffd98a, -x, x, y0, y1, .04, .075, .018); kit.light = 0; box(f, INK, -.02, .02, y0, y1, .07, .1, 0); }
      else if (!clear) box(f, dark, -x, x, high * .47, high - .22, .045, .06, .018);
      ball(f, 0xffd021, s * (w / 2 - .12), high * .43, .1, .05, -.016);
    }
    const mesh = new THREE.Mesh(kit.finish(), objMat); mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  // A garage door's four rows, each on its own, from the bottom up: panels of planks in heavy frames, and NO PARKING painted on by hand across the upper two
  const STROKES = { N: [[[-.5, 0], [-.36, 1], [.34, 0], [.5, 1]]], O: [Array.from({ length: 15 }, (_, i) => [Math.cos(i / 7 * Math.PI) * .5, .5 + Math.sin(i / 7 * Math.PI) * .5])], P: [[[-.42, 0], [-.4, 1]], [[-.4, .98], [.2, .96], [.46, .74], [.2, .5], [-.4, .44]]], A: [[[-.5, 0], [0, 1], [.5, 0]], [[-.3, .34], [.3, .34]]], I: [[[0, 0], [.03, 1]]],
    R: [[[-.42, 0], [-.4, 1]], [[-.4, .98], [.2, .96], [.46, .74], [.2, .5], [-.4, .46]], [[-.1, .48], [.5, 0]]], K: [[[-.42, 0], [-.4, 1]], [[.44, 1], [-.4, .42]], [[-.14, .6], [.5, 0]]], G: [[[.46, .84], [.1, 1], [-.34, .86], [-.5, .5], [-.36, .14], [.08, 0], [.44, .16], [.46, .46], [.08, .46]]] };
  const ROWS = [[], [], [['P', -1.14], ['A', -.77], ['R', -.39], ['K', -.01], ['I', .29], ['N', .59], ['G', .98]], [['N', -.27], ['O', .36]]], PAINT = 0xffd021, TAG = 0x86d060;
  function rows({ w, h: high, color, dark }) {
    return ROWS.map((letters, n) => {
      const kit = shapes(), { box, slab } = kit, H = high / 4, W = w / 4, m = kit.at(0, 0, 0);
      const stroke = (hex, points, r, z) => points.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = points[i], l = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / l * r, v = (y1 - y0) / l * r, e = .5; slab(m, hex, [[x0 - u * e - v, y0 - v * e + u], [x0 - u * e + v, y0 - v * e - u], [x1 + u * e + v, y1 + v * e - u], [x1 + u * e - v, y1 + v * e + u]], z, z + .006, 0); });
      for (const s of [1, -1]) {   // the outside, and the inside
        const f = kit.at(0, 0, 0, s < 0 ? Math.PI : 0); kit.light = s < 0 ? 3.5 : 0;
        box(f, color, -w / 2, w / 2, .006, H - .006, 0, .012, 0);
        for (let i = 0; i < 4; i++) {
          const a = -w / 2 + i * W + .065, b = a + W - .13, y0 = .075, y1 = H - .075;
          box(f, dark, a, b, y0, y1, .012, .014, 0);   // a panel, set back in its frame, of four planks
          for (let k = 1; k < 4; k++) box(f, INK, a + (b - a) * k / 4 - .005, a + (b - a) * k / 4 + .005, y0, y1, .014, .016, 0);
          for (let k = 0; k < 3; k++) { const x = a + .05 + (i * 37 + k * 53 + n * 29) % 50 / 50 * (b - a - .1), y = y0 + .04 + (i * 17 + k * 31 + n * 43) % 30 / 100; box(f, color, x - .004, x + .004, y, Math.min(y1 - .02, y + .14), .014, .0165, 0); }   // and their grain
        }
        for (let i = 0; i < 5; i++) { const x = Math.max(-w / 2 + .035, Math.min(w / 2 - .035, -w / 2 + i * W)), r = i % 4 ? .06 : .035; box(f, color, x - r, x + r, .006, H - .006, .012, .045, .012); }
        for (const [a, b] of [[.006, .07], [H - .07, H - .006]]) box(f, color, -w / 2, w / 2, a, b, .012, .04, .012);
      }
      kit.light = 3.5; for (const [k, x] of letters) for (const line of STROKES[k]) stroke(PAINT, line.map(([u, v]) => [x + u * .27, H / 2 - .225 + v * .45]), .034, .046);
      kit.light = 0; if (n === 3) stroke(TAG, [[.92, .42], [1.06, .44], [.93, .24], [1.1, .27], [1.16, .36], [1.12, .24], [1.2, .27], [1.24, .46], [1.23, .24], [1.34, .36], [1.25, .33], [1.37, .22]], .009, .046);
      if (!n) { box(m, 0xb9c3dc, -.16, .16, .03, .06, .045, .09, .01); box(m, INK, -w / 2, w / 2, -.02, .012, -.03, .03, 0); }   // the handle, and the rubber along the bottom
      const mesh = new THREE.Mesh(kit.finish(), objMat); mesh.castShadow = mesh.receiveShadow = true; return mesh;
    });
  }
  function roll(d) {   // puts each row where it's got to along its track: straight up, round a bend, and back
    const R = .36, up = d.h + .1, bend = R * Math.PI / 2, on = (p) => { if (p < up) return [p, 0]; const a = Math.min(1, (p - up) / bend) * Math.PI / 2; return [up + Math.sin(a) * R, -R + Math.cos(a) * R - Math.max(0, p - up - bend)]; };
    d.hinge.children.forEach((row, i) => { const p = i * d.h / 4 + d.swing * d.h, [y0, z0] = on(p), [y1, z1] = on(p + d.h / 4); row.position.set(0, y0, z0); row.rotation.x = Math.atan2(z1 - z0, y1 - y0); });
  }
  // how far he is from a door's leaf, if he's beside it
  const past = (b, at) => { const dx = at.x - b.x, dz = at.z - b.z, far = Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.hx), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.hz)); return far < BESIDE ? far : Infinity; };
  const behind = ({ box: b, open, roll }, at) => !roll && ((at.x - b.x) * b.s + (at.z - b.z) * b.c) * open < 0;   // whether an open one stands between him and the doorway
  function use() { if (!near || trip) return; if (near.leads) trip = { to: near.leads, t: 0, there: false }; else solids.swing(near, near.open ? 0 : side); }
  return {
    set() {
      for (const d of doors) { scene.remove(d.hinge); for (const part of d.hinge.children) part.geometry.dispose(); }
      doors = solids.doors;
      for (const d of doors) {
        const c = Math.cos(d.turn), s = Math.sin(d.turn);
        if (d.roll) { d.hinge = new THREE.Group(); d.hinge.position.set(d.x, d.y, d.z); d.hinge.rotation.y = d.turn; d.hinge.add(...rows(d)); d.swing = 0; roll(d); scene.add(d.hinge); continue; }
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
        if (d.roll) { if (d.swing !== d.open) { d.swing += THREE.MathUtils.clamp((d.open - d.swing) * 5, -.75, .75) * dt; if (Math.abs(d.open - d.swing) < .002) d.swing = d.open; roll(d); } }
        else { d.swing += (d.open - d.swing) * (1 - Math.exp(-9 * dt)); d.hinge.rotation.y = d.turn + (d.wide || SWING) * d.swing; }
        const dx = at.x - d.x, dz = at.z - d.z, c = Math.cos(d.turn), s = Math.sin(d.turn), along = dx * c - dz * s, u = Math.abs(along), v = dx * s + dz * c, aside = ASIDE + SLANT * Math.abs(v), hinge = d.leads || d.open || (d.way || (v > 0 ? 1 : -1)) * v > 0 || Math.abs(v) > d.w + .15 ? -aside : .1;   // (a door that opens towards him needs him clear of its hinge, or out of its reach, or he'd end up shut in behind it)
        let far = u < d.w / 2 + aside && along > hinge - d.w / 2 && Math.abs(v) < REACH ? Math.hypot(Math.max(0, u - d.w / 2) * .5, v) : Infinity; if (d.open) far = Math.min(far, past(d.box, at));
        if (on && !d.locked && far < best && Math.abs(y - d.y) < 1) { best = far; near = d; side = v > 0 ? 1 : -1; within = u < d.w / 2 + .2 && Math.abs(v) < .45 && !behind(d, at); }
      }
      // nobody gets shut in the doorway: it stays open till they're out of it
      prompt.hidden = !near || !!trip || near.open && within; if (prompt.hidden) near = null; else { const text = near.leads ? 'F  ' + near.says : near.open ? 'F  Close door' : 'F  Open door'; if (prompt.textContent !== text) prompt.textContent = text; }
    },
  };
}
