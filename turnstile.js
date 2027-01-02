// ---------- Turnstiles ----------
// The moving parts of the ones on the map (`solid.turnstiles`: where the middle of the gate is, for whoever goes in along x, towards -x; the rest of it belongs to the model: see subway.js).
// Three arms on a tilted hub: one's always across the way, and as he walks through they turn with him till the next one is. On the way in they're locked until he has paid his fare, on the way out they never are.
// He can also jump over it without paying: `dodged` says how many times he has, for when he has a reputation to lose.
import * as THREE from './vendor/three.module.js';
import { shapes } from './shapes.js';
import { objMat } from './models.js';

const AXIS = new THREE.Vector3(0, -1, -1).normalize(), THIRD = Math.PI * 2 / 3, LONG = .93, PUSH = .38;   // LONG: the arms. PUSH: how near the middle he is when he starts to push
const FARE = 200, LANE = .9, PAST = .6, REACH = 1.7, GO = 0x5dff9a, STOP = 0xff4a3d;   // FARE: in cents. LANE: half the width of the hallway. PAST: how far from the middle he's on one side or the other. REACH: how far off he can pay
export const HUB = { y: .92, z: .43 };   // where the hub is, from the middle of the gate
const SIGN = { x: .436, y: .83, z: .645 };   // and the little screens at either end of the cabinet

export function createTurnstiles(scene, solids, { btn }, money) {
  let all = [], near = null, dodged = 0, shape = null;
  const face = new THREE.PlaneGeometry(.12, .12), lit = { true: new THREE.MeshBasicMaterial({ color: GO }), false: new THREE.MeshBasicMaterial({ color: STOP }) };
  const prompt = btn('', () => use()); prompt.className = 'door-prompt'; prompt.hidden = true; document.body.append(prompt);
  function arms() {
    const kit = shapes(), m = kit.at(0, 0, 0); kit.light = 3;
    for (let i = 0; i < 3; i++) {
      const way = new THREE.Vector3(0, 0, -1).applyAxisAngle(AXIS, i * THIRD), end = way.clone().multiplyScalar(LONG);
      kit.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), end), 1, .032, 7), 0xd6d3e6, m, -.014); kit.ball(m, 0xd6d3e6, end.x, end.y, end.z, .034, -.014);
    }
    kit.ball(m, 0x8a86a6, 0, 0, 0, .1, -.016);
    return kit.finish();
  }
  const open = (t, yes) => { t.box.bottom = t.y + (yes ? 50 : .3); t.box.top = t.y + (yes ? 50.1 : .96); t.screen.material = lit[t.paid]; };
  function use() { if (!near || !money.spend(FARE)) return !!near; near.paid = true; open(near, true); return true; }   // whether there was one to use
  return {
    use,
    get dodged() { return dodged; },
    set() {
      for (const t of all) scene.remove(t.stand);
      all = solids.turnstiles; near = null; prompt.hidden = true;
      for (const t of all) {
        t.stand = new THREE.Group(); t.stand.position.set(t.x, t.y, t.z); t.stand.rotation.y = t.turn;
        t.arms = new THREE.Mesh(shape ||= arms(), objMat); t.arms.castShadow = t.arms.receiveShadow = true; t.arms.position.set(0, HUB.y, HUB.z);
        t.screen = new THREE.Mesh(face, lit.false); const out = new THREE.Mesh(face, lit.true);   // red till he's paid, and green on the way out
        for (const [s, e] of [[t.screen, 1], [out, -1]]) { s.position.set(e * SIGN.x, SIGN.y, SIGN.z); s.rotation.y = e * Math.PI / 2; }
        t.stand.add(t.arms, t.screen, out); scene.add(t.stand); t.at = 0; t.side = 1; t.paid = t.over = false; open(t, false);
      }
    },
    frame(dt, at, y, on) {   // on: someone is walking about, at `at` and height y
      near = null;
      for (const t of all) {
        const dx = at.x - t.x, dz = at.z - t.z, c = Math.cos(t.turn), s = Math.sin(t.turn), u = dx * c - dz * s, v = dx * s + dz * c, high = y - t.y;
        if (Math.abs(v) < LANE && high > -1 && high < 2.5) {
          if (Math.abs(u) < PAST) t.over ||= high > .4;
          else {
            const side = Math.sign(u); if (side < 0 && t.side > 0 && Math.abs(u) < PAST + 1) { if (t.paid) t.paid = false; else if (t.over) dodged++; }   // he's just gone in
            t.side = side; t.over = false; open(t, t.paid || side < 0);
          }
          if (on && u > 0 && u < REACH && high < .4 && t.side > 0 && !t.paid) near = t;
        } else if (Math.hypot(dx, dz) > 3 && t.side !== (u > 0 ? 1 : -1) && high < 2.5) { t.side = u > 0 ? 1 : -1; t.over = false; open(t, t.paid || t.side < 0); }
        const to = Math.abs(v) < LANE && Math.abs(high) < .4 && !t.over ? THREE.MathUtils.clamp((u + PUSH) / PUSH / 2, 0, 1) : Math.round(t.at);
        let by = to - t.at; by -= Math.round(by); if (Math.abs(by) < 1e-4) continue;   // (a third of the way round looks the same as where it began)
        t.at += by * (1 - Math.exp(-22 * dt)); t.arms.quaternion.setFromAxisAngle(AXIS, t.at * THIRD);
      }
      prompt.hidden = !near; if (near) { const text = money.cents < FARE ? 'Not enough money for the fare' : 'F  Pay Fare'; if (prompt.textContent !== text) prompt.textContent = text; }
    },
  };
}
