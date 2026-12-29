// ---------- What's solid ----------
// The placed map as boxes, given for each model in models.js (`solid`) in its own frame: [x0, x1, z0, z1, top] and then, if it needs them,
// bottom (what's under it is open), end (its top slopes from `top` at z0 to this at z1), frame ({ x, z, turn }: the box is given in a frame of its own)
// and wall (true: the camera can't go through it, however thin). A list can also have doors and ladders: see walkup.js.
// Whatever is no higher than a step above the feet is ground to stand on, and anything else is a wall. So steps, ledges, railings and roofs all work the same way.
export const STEP = .36, TALL = 1.7, FOOT = .15;   // FOOT: how far past an edge he can still stand

export function createSolids(surfaceY, bounds) {
  let boxes = [], ladders = [], doors = [];
  const toLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const near = (x, z, r) => boxes.filter((b) => !b.open && Math.abs(b.x - x) < b.r + r && Math.abs(b.z - z) < b.r + r);
  const topAt = (b, v) => b.top + b.slope * (Math.max(-b.hz, Math.min(b.hz, v)) + b.hz);
  const off = (b, u, v) => Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(v) - b.hz));   // how far outside it
  const place = (x, z, turn, from) => { const c = Math.cos(from.turn), s = Math.sin(from.turn); return { x: from.x + x * c + z * s, z: from.z - x * s + z * c, turn: from.turn + turn }; };
  return {
    get doors() { return doors; },
    set(items, models) {
      boxes = []; ladders = []; doors = [];
      for (const o of items) {
       const list = o.points ? [] : models[o.type].solid || [], whole = { x: o.x, z: o.z, turn: o.yaw * Math.PI / 180 };
       for (const l of list.ladders || []) { const p = place(l.x, l.z, l.turn, whole); ladders.push({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn), bottom: o.y + l.bottom, top: o.y + l.top }); }
       for (const d of list.doors || []) { const p = place(d.x, d.z, d.turn, whole), box = { x: p.x, z: p.z, c: Math.cos(p.turn), s: Math.sin(p.turn), hx: d.w / 2, hz: .06, r: d.w, top: o.y + d.y + d.h, bottom: o.y + d.y, slope: 0, wall: true, open: false }; boxes.push(box); doors.push({ ...d, ...p, y: o.y + d.y, box }); }
       for (const [x0, x1, z0, z1, top, bottom = -Infinity, end = top, frame, wall] of list) {
        let at = whole;
        if (frame) at = place(frame.x, frame.z, frame.turn, at);
        const { x, z, turn } = place((x0 + x1) / 2, (z0 + z1) / 2, 0, at), hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
        boxes.push({ x, z, c: Math.cos(turn), s: Math.sin(turn), hx, hz, r: Math.hypot(hx, hz), top: o.y + top, bottom: o.y + bottom, slope: (end - top) / (z1 - z0), wall });
       }
      }
    },
    // the ground under (x, z) for someone whose feet are at y
    floor(x, z, y, step = STEP) {
      let h = surfaceY(x, z);
      for (const b of near(x, z, FOOT)) { const [u, v] = toLocal(b, x, z), top = topAt(b, v); if (top <= y + step && top > h && off(b, u, v) <= FOOT) h = top; }
      return h;
    },
    // the ladder in reach of (x, z) at height y: how far it is, along and out from it
    ladder(x, z, y) {
      for (const l of ladders) { const [u, v] = toLocal(l, x, z); if (Math.abs(u) < .4 && v > -.35 && v < .95 && y > l.bottom - .3 && y <= l.top + .02) return { l, u, v, inX: -l.s, inZ: -l.c, top: l.top }; }
      return null;
    },
    // the lowest thing over the head of someone whose feet are at y
    ceiling(x, z, y) {
      let h = Infinity;
      for (const b of near(x, z, .2)) { const [u, v] = toLocal(b, x, z); if (b.bottom < h && b.bottom >= y + 1 && off(b, u, v) < .2) h = b.bottom; }
      return h;
    },
    // moves p = { x, z } out of any wall it is within r of
    push(p, y, r, step = STEP, tall = TALL) {
      for (let pass = 0; pass < 3; pass++) for (const b of near(p.x, p.z, r)) {
        if (b.bottom >= y + tall - .02) continue;
        let [u, v] = toLocal(b, p.x, p.z);
        if (topAt(b, v) <= y + step) continue;
        const qu = Math.max(-b.hx, Math.min(b.hx, u)), qv = Math.max(-b.hz, Math.min(b.hz, v)), d = Math.hypot(u - qu, v - qv);
        if (d >= r) continue;
        if (d > 1e-6) { u = qu + (u - qu) / d * r; v = qv + (v - qv) / d * r; }
        else if (b.hx - Math.abs(u) < b.hz - Math.abs(v)) u = (u < 0 ? -1 : 1) * (b.hx + r); else v = (v < 0 ? -1 : 1) * (b.hz + r);
        p.x = b.x + u * b.c + v * b.s; p.z = b.z - u * b.s + v * b.c;
      }
      p.x = Math.max(bounds.x0 + 1, Math.min(bounds.x1 - 1, p.x)); p.z = Math.max(bounds.z0 + 1, Math.min(bounds.z1 - 1, p.z));
    },
    // how much of the way from a to b (vectors) is clear, 0 to 1. Thin things like fences, posts and lamps don't count
    clear(a, b, r = .25) {
      const N = 24;
      for (let i = 1; i <= N; i++) {
        const k = i / N, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
        for (const o of near(x, z, r)) { if (!o.wall && Math.min(o.hx, o.hz) < .35 || o.top < y - r || o.bottom > y + r) continue; const [u, v] = toLocal(o, x, z); if (Math.abs(u) < o.hx + r && Math.abs(v) < o.hz + r) return (i - 1) / N; }
      }
      return 1;
    },
  };
}
