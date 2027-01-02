// ---------- Stock ----------
// The shapes of everything on the map. They're made in the background (builder.js), whatever is nearest first, so that the game can start before the far side of town is there.
// Things that are just the same share a shape. Far off, each is drawn from a plainer copy, and the full one is let go until somebody comes back that way.
import * as THREE from './vendor/three.module.js';
import { MODELS } from './models.js';

const FULL = 75, SLACK = 8;         // metres from the camera to the near side of a thing: past this it's drawn plainer. (Slack: so that it doesn't flick to and fro)
const FETCH = 140, DROP = 260;      // and its full shape is made again within the first of these, and let go past the second
const START = 40;                   // how far round him has to be there before the game is shown
const WORKERS = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));

const same = (type) => MODELS[type].same;   // (its shape is the same whatever its seed)

export function createStock() {
  let kinds = new Map(), ids = 0, tick = 0, ready = null, wanted = [], rest = false;   // rest: everything can be seen, so what's left to make can take its time
  const jobs = new Map(), idle = [];
  const keep = (kind, { near, far, extra, sphere }) => {
    const shape = (lists) => {
      const g = new THREE.BufferGeometry(); for (const name in lists) g.setAttribute(name, new THREE.BufferAttribute(...lists[name]));
      g.userData = extra; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...sphere), sphere[3]); return g;
    };
    kind.near = shape(near); kind.far ||= shape(far); kind.radius = sphere[3]; kind.asked = false;
  };
  const failed = (worker) => {   // no workers here: everything is made on the spot instead, one thing a frame
    worker.broken = true; for (const [id, job] of jobs) if (job.worker === worker) { jobs.delete(id); job.kind.asked = false; }
    const at = idle.indexOf(worker); if (at >= 0) idle.splice(at, 1);
  };
  const workers = Array.from({ length: WORKERS }, () => {
    const w = new Worker(new URL('./builder.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { const job = jobs.get(data.id); jobs.delete(data.id); idle.push(w); if (job && kinds.get(job.kind.key) === job.kind) keep(job.kind, data); send(); };
    w.onerror = (e) => { console.error('builder.js:', e.message); failed(w); };
    idle.push(w); return w;
  });
  function send() {   // gives whoever is free the nearest thing that's still wanted
    while (idle.length && wanted.length && (!rest || !jobs.size)) {   // (one at a time then, or they'd slow the game down)
      const kind = wanted.shift(), worker = idle.pop(); if (kinds.get(kind.key) !== kind || kind.asked) { idle.push(worker); continue; }
      kind.asked = true; jobs.set(++ids, { kind, worker }); worker.postMessage({ id: ids, type: kind.type, seed: kind.seed, wear: kind.wear });
    }
  }
  const clear = (kind) => { for (const g of [kind.near, kind.far]) g?.dispose(); };
  return {
    clear() { kinds.forEach(clear); kinds = new Map(); },
    add(mesh, { type, seed, wear }) {   // its shape comes when it's ready; till then it isn't seen
      const key = [type, same(type) ? 1 : seed, wear].join(); let kind = kinds.get(key);
      if (!kind) kinds.set(key, kind = { key, type, seed, wear, meshes: [], radius: 8, away: 0, asked: false, near: null, far: null });
      kind.meshes.push(mesh); mesh.userData.kind = kind; mesh.visible = false;
    },
    get left() { let n = 0; for (const k of kinds.values()) if (!k.far) n++; return n; },
    // calls done once everything near the camera is there
    whenReady(done) { ready = done; },
    frame(eye) {
      if (tick++ % 4 && !ready) return;
      wanted = []; let close = 0, fresh = 1;   // fresh: how many full shapes may be drawn for the first time at once, if they aren't right by: each takes the graphics card a moment
      for (const kind of kinds.values()) {
        kind.away = Infinity;
        for (const m of kind.meshes) {
          const away = m.position.distanceTo(eye) - kind.radius; if (away < kind.away) kind.away = away;
          if (!kind.far) continue;
          let plain = !kind.near || away > FULL + (m.geometry === kind.far ? -SLACK : 0);
          if (!plain && !kind.near.seen) { if (away < 35 || fresh-- > 0) kind.near.seen = true; else plain = true; }
          m.geometry = plain ? kind.far : kind.near; m.visible = true;
        }
        if (kind.near && kind.away > DROP) { kind.near.dispose(); kind.near = null; }
        if (!kind.near && !kind.asked && (!kind.far || kind.away < FETCH)) wanted.push(kind);
        if (!kind.far && kind.away < START) close++;
      }
      wanted.sort((a, b) => a.away - b.away);
      rest = ![...kinds.values()].some((k) => !k.far); send();
      if (wanted.length && workers.every((w) => w.broken)) {
        const kind = wanted[0], g = MODELS[kind.type].build(kind), { center, radius } = g.boundingSphere;
        const lists = Object.fromEntries(Object.entries(g.attributes).map(([name, a]) => [name, [a.array, a.itemSize]])); keep(kind, { near: lists, far: lists, extra: g.userData, sphere: [center.x, center.y, center.z, radius] });
      }
      if (ready && kinds.size && !close) { const done = ready; ready = null; done(); }
    },
  };
}
