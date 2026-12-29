// ---------- What's solid ----------
// The placed map as boxes: [x0, x1, z0, z1, top], given for each model in models.js (`solid`) in its own frame. A box no higher than a step is
// ground to stand on; anything taller is a wall. So steps, curbs and walls all work the same way.
export const STEP = .36;

export function createSolids(surfaceY, bounds) {
  let boxes = [];
  const toLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const near = (x, z, r) => boxes.filter((b) => Math.abs(b.x - x) < b.r + r && Math.abs(b.z - z) < b.r + r);
  return {
    set(items, models) {
      boxes = [];
      for (const o of items) for (const [x0, x1, z0, z1, top] of (o.points ? [] : models[o.type].solid || [])) {
        const a = o.yaw * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
        boxes.push({ x: o.x + mx * c + mz * s, z: o.z - mx * s + mz * c, c, s, hx, hz, r: Math.hypot(hx, hz), top: o.y + top });
      }
    },
    // the ground under (x, z) for someone whose feet are at y
    floor(x, z, y, step = STEP) {
      let h = surfaceY(x, z);
      for (const b of near(x, z, 0)) { const [u, v] = toLocal(b, x, z); if (Math.abs(u) <= b.hx && Math.abs(v) <= b.hz && b.top <= y + step) h = Math.max(h, b.top); }
      return h;
    },
    // moves p = { x, z } out of any wall it is within r of
    push(p, y, r, step = STEP) {
      for (let pass = 0; pass < 3; pass++) for (const b of near(p.x, p.z, r)) {
        if (b.top <= y + step) continue;
        let [u, v] = toLocal(b, p.x, p.z);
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
        for (const o of near(x, z, r)) { if (Math.min(o.hx, o.hz) < .35 || o.top < y - r) continue; const [u, v] = toLocal(o, x, z); if (Math.abs(u) < o.hx + r && Math.abs(v) < o.hz + r) return (i - 1) / N; }
      }
      return 1;
    },
  };
}
