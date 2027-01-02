// ---------- What's solid ----------
// The placed map as boxes, given for each model in models.js (`solid`) in its own frame: [x0, x1, z0, z1, top] and then, if it needs them,
// bottom (what's under it is open), end (its top slopes from `top` at z0 to this at z1), frame ({ x, z, turn }: the box is given in a frame of its own)
// and wall (true: the camera can't go through it, however thin; 'air': only the camera can't; 'lid': nor can his head, but he's never stopped by it from the side),
// A list can have pits too: [x0, x1, z0, z1], where there's no ground but what's in the list, and deep: the same, but only for whoever is down under it.
// piece (a piece of furniture, by number: the camera goes through it, and it fades away) and how high that's drawn. A list can also have doors and ladders: see walkup.js, and turnstiles: see subway.js.
// Whatever is no higher than a step above the feet is ground to stand on, and anything else is a wall. So steps, ledges, railings and roofs all work the same way.
import { roadSurface } from './roads.js';

export const STEP = .36, TALL = 1.85, SWING = 1.72, FOOT = .15;   // FOOT: how far past an edge he can still stand. SWING: how far doors open

export const solidOf = ({ solid = [] }, seed) => typeof solid === 'function' ? solid(seed) : solid;   // (some models are built differently inside, by seed)

export function createSolids(surfaceY, bounds) {
  let pits = [], deep = [], homes = [], boxes = [], ladders = [], doors = [], turnstiles = [], tight = [], asphalt = () => 0;
  const toLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  // eye: for the camera, which goes through furniture, small props, and thin things like banisters, fences and doors that stand open
  const around = (x, z, r, eye = false) => boxes.filter((b) => (eye ? !b.small && (b.wall || Math.min(b.hx, b.hz) > .12) : b.wall !== 'air') && Math.abs(b.x - x) < b.r + r && Math.abs(b.z - z) < b.r + r);
  const topAt = (b, v) => b.top + b.slope * (Math.max(-b.hz, Math.min(b.hz, v)) + b.hz);
  const off = (b, u, v) => Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(v) - b.hz));   // how far outside it
  const place = (x, z, turn, from) => { const c = Math.cos(from.turn), s = Math.sin(from.turn); return { x: from.x + x * c + z * s, z: from.z - x * s + z * c, turn: from.turn + turn }; };
  return {
    get doors() { return doors; },
    get turnstiles() { return turnstiles; },
    get pits() { return pits; },   // (in the world's own directions: for a model turned by quarters)
    // opens a door inwards (1) or outwards (-1), or closes it (0)
    swing(d, to) {
      if (to && d.way) to = d.way;
      if (d.roll) { d.open = to; Object.assign(d.box, { bottom: d.y + (to ? d.h : 0), wall: !to }); return; }   // (up over his head)
      const c = Math.cos(d.turn), s = Math.sin(d.turn), a = d.turn + (d.wide || SWING) * to, w = d.w / 2; d.open = to;
      Object.assign(d.box, { x: d.x - c * w + Math.cos(a) * w, z: d.z + s * w - Math.sin(a) * w, c: Math.cos(a), s: Math.sin(a), wall: !to });
    },
    set(items, models) {
      pits = []; deep = []; homes = []; boxes = []; ladders = []; doors = []; turnstiles = []; tight = []; asphalt = roadSurface(items.filter((o) => o.type === 'road'));
      for (const o of items) {
       const list = o.points ? [] : solidOf(models[o.type], o.seed), whole = { x: o.x, z: o.z, turn: o.yaw * Math.PI / 180 };
       for (const [to, all] of [[pits, list.pits], [deep, list.deep]]) for (const [x0, x1, z0, z1] of all || []) { const a = place(x0, z0, 0, whole), b = place(x1, z1, 0, whole); to.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }); }
       for (const l of list.ladders || []) { const p = place(l.x, l.z, l.turn, whole); ladders.push({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn), bottom: o.y + l.bottom, top: o.y + l.top }); }
       for (const [x0, x1, z0, z1, bottom, top] of list.tight || []) { const p = place((x0 + x1) / 2, (z0 + z1) / 2, 0, whole); tight.push({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn), hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, bottom: o.y + bottom, top: o.y + top }); }
       for (const set of [list.home, list.shop]) if (set) {   // (in the world's own directions: for a building turned by quarters)
        const world = ([x0, x1, z0, z1, bottom = 0, top = 0]) => { const p = place((x0 + x1) / 2, (z0 + z1) / 2, 0, whole), c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)), hx = ((x1 - x0) * c + (z1 - z0) * s) / 2, hz = ((x1 - x0) * s + (z1 - z0) * c) / 2; return { x0: p.x - hx, x1: p.x + hx, z0: p.z - hz, z1: p.z + hz, bottom: o.y + bottom, top: o.y + top }; };
        // joined: its two rooms are one, open to each other. corner: a wall across the corner of it, [x, z, the way it faces]; everything past that is outside
        const cut = set.corner && place(...set.corner, whole), nx = cut && Math.sin(cut.turn), nz = cut && Math.cos(cut.turn);
        homes.push(Object.assign(set.map(world), { well: set === list.home && list.well && world(list.well), joined: !!set.joined, corner: cut && { x: nx, z: nz, far: nx * cut.x + nz * cut.z } }));
       }
       for (const t of list.turnstiles || []) { const p = place(t.x, t.z, 0, whole), box = { x: p.x, z: p.z, c: Math.cos(p.turn), s: Math.sin(p.turn), hx: .04, hz: t.half, r: t.half + .04, top: 0, bottom: 0, slope: 0, small: true }; boxes.push(box); turnstiles.push({ ...p, y: o.y + t.y, box }); }   // (turnstile.js says when its arm is in the way)
       for (const d of list.doors || []) { const p = place(d.x, d.z, d.turn, whole), box = { x: p.x, z: p.z, c: Math.cos(p.turn), s: Math.sin(p.turn), hx: d.w / 2, hz: .06, r: d.w, top: o.y + d.y + d.h, bottom: o.y + d.y, slope: 0, wall: true }; boxes.push(box); doors.push({ ...d, ...p, y: o.y + d.y, box, open: 0, leads: d.leads && { ...place(d.leads[0], d.leads[1], d.leads[3], whole), y: o.y + d.leads[2] } }); }
       for (const [x0, x1, z0, z1, top, bottom = -Infinity, end = top, frame, wall, piece, drawn] of list) {
        let at = whole;
        if (frame) at = place(frame.x, frame.z, frame.turn, at);
        const { x, z, turn } = place((x0 + x1) / 2, (z0 + z1) / 2, 0, at), hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
        boxes.push({ x, z, c: Math.cos(turn), s: Math.sin(turn), hx, hz, r: Math.hypot(hx, hz), top: o.y + top, bottom: o.y + bottom, slope: (end - top) / (z1 - z0), wall, piece, small: !!piece || !wall && Math.max(hx, hz) < .5, drawn: o.y + drawn });
       }
      }
      // what stands on the ground over a station doesn't go on down into it
      for (const b of boxes) if (b.bottom === -Infinity && deep.some((p) => b.x + b.r > p.x0 && b.x - b.r < p.x1 && b.z + b.r > p.z0 && b.z - b.r < p.z1)) b.bottom = surfaceY(b.x, b.z) - .2;
    },
    // someone standing at (x, z), in the way of everyone but the camera
    block(x, z, r, bottom, top) { boxes.push({ x, z, c: 1, s: 0, hx: r, hz: r, r: r * 1.42, top, bottom, slope: 0, small: true, drawn: top }); },
    // the ground under (x, z) for someone whose feet are at y
    floor(x, z, y, step = STEP, eye = false) {
      const over = (p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1;
      let h = pits.some(over) ? -50 : surfaceY(x, z) + asphalt(x, z); if (y < h - .3 && deep.some(over)) h = -50;
      for (const b of around(x, z, FOOT, eye)) { const [u, v] = toLocal(b, x, z), top = topAt(b, v); if (top <= y + step && top > h && off(b, u, v) <= FOOT) h = top; }
      return h;
    },
    // whether (x, z) at height y is somewhere with little room for the camera
    tight(x, z, y) { return tight.some((b) => { const [u, v] = toLocal(b, x, z); return off(b, u, v) <= 0 && y > b.bottom - .3 && y < b.top; }); },
    // the home (x, z) at height y is in, if it is: { rooms, room }, with the number of the one it's in
    home(x, z, y) {
      for (const rooms of homes) { const cut = rooms.corner; if (cut && x * cut.x + z * cut.z > cut.far + .15) continue; const room = rooms.findIndex((b) => x > b.x0 - .15 && x < b.x1 + .15 && z > b.z0 - .15 && z < b.z1 + .15 && y > b.bottom - .5 && y < b.top); if (room >= 0) return { rooms, room }; }
      return null;
    },
    // the ladder in reach of (x, z) at height y: how far it is, along and out from it
    ladder(x, z, y) {
      for (const l of ladders) { const [u, v] = toLocal(l, x, z); if (Math.abs(u) < .4 && v > -.35 && v < .95 && y > l.bottom - .3 && y <= l.top + .02) return { l, u, v, inX: -l.s, inZ: -l.c, top: l.top }; }
      return null;
    },
    // the lowest thing over the head of someone whose feet are at y
    ceiling(x, z, y) {
      let h = Infinity;
      for (const b of around(x, z, .2)) { const [u, v] = toLocal(b, x, z); if (b.bottom < h && b.bottom >= y + 1 && off(b, u, v) < .2) h = b.bottom; }
      return h;
    },
    // moves p = { x, z } out of any wall it is within r of
    push(p, y, r, step = STEP, tall = TALL, eye = false) {
      for (let pass = 0; pass < 3; pass++) for (const b of around(p.x, p.z, r, eye)) {
        if (b.bottom >= y + tall - .02 || b.wall === 'lid' && !eye) continue;
        let [u, v] = toLocal(b, p.x, p.z);
        const top = topAt(b, v); if (top <= y + step) continue;
        const qu = Math.max(-b.hx, Math.min(b.hx, u)), qv = Math.max(-b.hz, Math.min(b.hz, v)), d = Math.hypot(u - qu, v - qv);
        const near = Math.min(r, FOOT + (top - y - step) / 2);   // how near it he can come: nearer if it's low, or the next stair but one would be in the way
        if (d >= near - 1e-9) continue;
        if (d < 1e-6 && b.bottom >= y + 1) continue;   // a ceiling: it stops his head, not his sides
        if (d > 1e-6) { u = qu + (u - qu) / d * near; v = qv + (v - qv) / d * near; }
        else if (b.hx - Math.abs(u) < b.hz - Math.abs(v)) u = (u < 0 ? -1 : 1) * (b.hx + near); else v = (v < 0 ? -1 : 1) * (b.hz + near);
        p.x = b.x + u * b.c + v * b.s; p.z = b.z - u * b.s + v * b.c;
      }
      p.x = Math.max(bounds.x0 + 1, Math.min(bounds.x1 - 1, p.x)); p.z = Math.max(bounds.z0 + 1, Math.min(bounds.z1 - 1, p.z));
    },
    // calls f with the number of every piece of furniture between a and b (vectors), or within r of that
    between(a, b, r, f) {
      for (const o of boxes) {
        if (!o.piece) continue;
        const [u0, v0] = toLocal(o, a.x, a.z), [u1, v1] = toLocal(o, b.x, b.z); let from = 0, to = 1;
        for (const [p, q, lo, hi] of [[u0, u1, -o.hx - r, o.hx + r], [v0, v1, -o.hz - r, o.hz + r], [a.y, b.y, o.bottom - r, o.drawn + r]]) {
          const d = Math.abs(q - p) < 1e-9 ? 1e-9 : q - p, s = (lo - p) / d, e = (hi - p) / d; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e));
        }
        if (from < to) f(o.piece);
      }
    },
    // calls f with the number of every piece of furniture that stands against a wall of the room which `eye` is on the other side of
    against(b, eye, f) {
      for (const o of boxes) {
        if (!o.piece || o.x < b.x0 || o.x > b.x1 || o.z < b.z0 || o.z > b.z1 || o.bottom < b.bottom - .1 || o.bottom > b.top) continue;
        const c = Math.abs(o.c), s = Math.abs(o.s), hx = o.hx * c + o.hz * s, hz = o.hx * s + o.hz * c, near = .3;
        if (eye.x < b.x0 && o.x - hx < b.x0 + near) f(o.piece, -1, 0); if (eye.x > b.x1 && o.x + hx > b.x1 - near) f(o.piece, 1, 0);   // (and which way that wall is)
        if (eye.z < b.z0 && o.z - hz < b.z0 + near) f(o.piece, 0, -1); if (eye.z > b.z1 && o.z + hz > b.z1 - near) f(o.piece, 0, 1);
      }
    },
    // how much of the way from a to b (vectors) is clear, 0 to 1, keeping r away. Thin things like fences, posts and lamps don't count
    clear(a, b, r = .25, body = false, only = 0) {   // body: for him, not the camera. only: the one kind of furniture that counts, by number
      let far = 1;
      for (const o of around((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(b.x - a.x, b.z - a.z) / 2 + r, !body && !only)) {
        if (only ? o.piece !== only : !o.wall && Math.min(o.hx, o.hz) < .35) continue;
        const [u0, v0] = toLocal(o, a.x, a.z), [u1, v1] = toLocal(o, b.x, b.z); let from = 0, to = 1;
        for (const [p, q, lo, hi] of [[u0, u1, -o.hx - r, o.hx + r], [v0, v1, -o.hz - r, o.hz + r], [a.y, b.y, o.bottom - r, Math.max(o.top, topAt(o, o.hz)) + r]]) {
          const d = q - p; if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) from = 2; continue; }
          const s = (lo - p) / d, e = (hi - p) / d; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e));
        }
        if (from > 0 && from < to) far = Math.min(far, from);   // (from 0: a is already against it)
      }
      return far;
    },
  };
}
