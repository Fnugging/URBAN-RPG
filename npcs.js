// ---------- The people of the city ----------
// Everyone but the player. They're made from what the character creation menu offers (see LOOK in character.js), without piercings unless one was designed with them, and each with a hairstyle of their own.
// To add someone, add them to PEOPLE. at: which model on the map they're in, by type and seed, where they stand in it, and which way they face there, in degrees.
// shop: for a place that isn't one of the homes in solid.js, the floor of the room they're in, as rectangles [x0, x1, z0, z1] in the model: whoever comes in there gets a wave.
import * as THREE from './vendor/three.module.js';
import { createCharacter } from './character.js';

export const PEOPLE = {
  barber: {
    at: { type: 'shopflats', seed: 3, x: -2.2, z: 1.43, turn: 0 },   // behind his counter
    look: {
      body: 'male', brows: 'thick', head: 'square', hair: 'flat', eyes: 'easy', nose: 'round', beard: 'handlebar', glasses: 'none', face: 'smile', piercings: [], accessories: [], top: 'button', bottom: 'pants', footwear: 'sneakers',
      colors: { skin: 0xecb383, hair: 0xa8431f, eyes: 0x3f8f4a, metal: 0xffd24a, earrings: 0xffd24a, frames: 0x35304a, shirt: 0xfff3dc, stripe: 0xf23a3a, pants: 0x3d5cc9, shoes: 0x35304a, extra: 0xf23a3a, buttons: 0x35304a },   // the colours of a barber's pole
    },
  },
  bodega: {   // the Bodega Owner
    at: { type: 'walkup', seed: 7, x: 3.68, z: 4.4, turn: -90, shop: [[-2.1, 4.3, 2.8, 7.1], [-.2, 4.3, -1.2, 2.8]] },   // behind the counter, by the till
    look: {
      body: 'male', head: 'long', hair: 'curls', nose: 'round', eyes: 'easy', brows: 'natural', glasses: 'none', piercings: [], beard: 'full', face: 'tough', hat: 'none', top: 'pinstripe', bottom: 'straight', footwear: 'loafers', accessories: [], logo: 'stripe', unbuttoned: true,
      colors: { skin: 0xc07a45, hair: 0x2a1a1f, eyes: 0xb8792a, metal: 0x3fd65a, earrings: 0xdfe4f2, frames: 0xff6fae, shirt: 0x35304a, stripe: 0x3fd65a, pants: 0xfff3dc, shoes: 0x7a2c1f, extra: 0xf23a3a, tie: 0x3d5cc9, band: 0xf2551d, under: 0x2fa8a0, dress: 0xffd42e, side: 0x35304a, socks: 0x7d4bc4, lines: 0x3fd65a, hatband: 0xf23a3a, buttons: 0x3fd65a, laces: 0xfff3dc },
    },
  },
  street1: {   // Street Guy 1
    at: { type: 'walkup', seed: 7, x: .35, z: 9.3, turn: 12 },   // out on the sidewalk by the Bodega, his back to its wall
    look: {
      body: 'male', head: 'round', hair: 'shaved', nose: 'hooked', eyes: 'narrow', brows: 'thick', glasses: 'none', piercings: [], beard: 'none', face: 'surprised', hat: 'beanie', top: 'plaid', bottom: 'pants', footwear: 'sneakers', accessories: [], logo: 'star', inside: 'plain',
      colors: { skin: 0x9c5c36, hair: 0xff6fae, eyes: 0x7d4bc4, metal: 0xf2551d, earrings: 0xdfe4f2, frames: 0x2fa8a0, lens: 0x2fa8a0, shirt: 0xf23a3a, stripe: 0xfff3dc, pants: 0xfff3dc, shoes: 0xfff3dc, extra: 0xf23a3a, brim: 0xf2551d, letter: 0x2fa8a0, letterEdge: 0xf2551d, initialEdge: 0x1c1030, tie: 0xffd42e, spikes: 0xff6fae, band: 0x2fa8a0, under: 0x3d5cc9, print: 0xff6fae, dress: 0xf2551d, side: 0x7d4bc4, checks: 0x3fd65a, socks: 0xffd42e, lines: 0x7d4bc4, hatband: 0xfff3dc, buttons: 0x7d4bc4, laces: 0xf23a3a },
    },
  },
};
// People who have been designed but aren't anywhere in the city just now: give one an `at` and move them up to PEOPLE to bring them back.
export const SAVED = {
  tattoo: {   // the Tattoo Shop Owner, from before her shop was emptied
    look: {
      body: 'female', head: 'oval', hair: 'pixie', nose: 'pointy', eyes: 'sleepy', brows: 'arched', glasses: 'none', piercings: [], beard: 'none', face: 'tough', hat: 'none', top: 'tee', bottom: 'cargo', footwear: 'boots', accessories: [], logo: 'cat',
      colors: { skin: 0xf7e8d9, hair: 0xff6fae, eyes: 0x3f7fd6, metal: 0x35304a, earrings: 0xf23a3a, frames: 0x1f49e0, shirt: 0x35304a, stripe: 0xfff3dc, pants: 0x35304a, shoes: 0x35304a, extra: 0xf23a3a, tie: 0x7d4bc4, band: 0x3d5cc9, under: 0x35304a, dress: 0x3d5cc9, side: 0xf23a3a, socks: 0x35304a, lines: 0xf23a3a, hatband: 0x2fa8a0, buttons: 0xfff3dc, laces: 0x3fd65a },
    },
  },
};
const FAR
 = 45, NOTICE = 7, WAVE = 1.7, AGAIN = 12;   // metres to where they're drawn at all, and to where they look at the player; how many seconds a wave takes, and how long the player must be gone for another

export function createPeople(scene, solids) {
  const crowd = [], turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), eye = new THREE.Vector3();
  const people = {
    crowd,
    near: (id, at) => Math.min(Infinity, ...crowd.filter((p) => p.id === id && p.here).map((p) => Math.hypot(at.x - p.x, at.z - p.z))),   // how far the player is from someone in the same room, by their name in PEOPLE. (Infinity: they aren't)
    set(items) {   // puts everyone in their places on a map (after solids.set), if it has them
      for (const p of crowd.splice(0)) { scene.remove(p.body.root); p.body.root.traverse((o) => o.geometry?.dispose()); }
      for (const [id, { at, look }] of Object.entries(PEOPLE)) for (const o of items.filter((i) => i.type === at.type && i.seed === at.seed)) {
        const yaw = THREE.MathUtils.degToRad(o.yaw), x = o.x + at.x * Math.cos(yaw) + at.z * Math.sin(yaw), z = o.z - at.x * Math.sin(yaw) + at.z * Math.cos(yaw), y = solids.floor(x, z, o.y + .5), way = yaw + THREE.MathUtils.degToRad(at.turn);
        const body = createCharacter(look); body.keep(); body.root.position.set(x, y, z); body.root.rotation.y = way; scene.add(body.root);
        const within = at.shop && ((X, Z) => { const dx = X - o.x, dz = Z - o.z, u = dx * Math.cos(yaw) - dz * Math.sin(yaw), v = dx * Math.sin(yaw) + dz * Math.cos(yaw); return at.shop.some(([x0, x1, z0, z1]) => u > x0 && u < x1 && v > z0 && v < z1); });
        crowd.push({ id, body, within, x, y, z, way, home: solids.home(x, z, y + .5), waving: Infinity, gone: Infinity }); solids.block(x, z, .24, y, y + 1.75);
      }
    },
    frame(dt, at, y, camera, playing) {   // at, y: where the player is
      for (const p of crowd) {
        const far = Math.hypot(at.x - p.x, at.z - p.z), { root } = p.body;
        root.visible = far < FAR && camera.position.distanceTo(eye.set(p.x, p.y + 1.45, p.z)) > .5;   // (the camera goes through people)
        if (far >= FAR) continue;
        const here = playing && solids.home(at.x, at.z, y + .5), inside = p.within ? playing && Math.abs(y - p.y) < 1.5 && p.within(at.x, at.z) : !!here && !!p.home && here.rooms === p.home.rooms && here.room === p.home.room;
        // whoever comes in gets a wave
        if (inside && p.gone > AGAIN) p.waving = -.35;
        p.here = inside; p.gone = inside ? 0 : p.gone + dt; p.waving += dt;
        p.body.wave(Math.max(0, Math.min(1, p.waving / .3, (WAVE - p.waving) / .35)));
        const to = turnTo(p.way, Math.atan2(at.x - p.x, at.z - p.z)), sees = playing && far < NOTICE && Math.abs(y - p.y) < 2 && Math.abs(to) < 2;
        p.body.pose(dt, 0, 0, false, false, 0, false, sees ? to : 0, sees);
      }
    },
  };
  return people;
}
