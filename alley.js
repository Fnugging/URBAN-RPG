// ---------- The alley: the brick wall along it and the wooden fences across it ----------
// The wall comes in 7 m lengths that join end to end along x. The ground beside it is a sidewalk end (see street.js).
import { shapes, INK } from './shapes.js';

const HALF = 3.5, TOP = .07;   // TOP: how high the asphalt is there
const random = (seed) => { let s = seed * 7919 % 2147483647; const next = () => (s = s * 16807 % 2147483647) / 2147483647; next(); return next; };

// ---- Brick wall ----
// Twice as tall as the characters, topped with sloping capstones that overhang the brick. Its front faces +z.
const BRICK = 0xb2453b, DARK = 0x8a2f3c, PALE = 0xcf6a4e, CAPSTONE = [0xf0b688, 0xe39a72, 0xeaa87c];
const THICK = .2, HEAD = TOP + 3.3, CAP = HEAD + .32, OVER = .15;   // OVER: how far the capstones stand out
export const alleyWallSolid = [[-HALF, HALF, -THICK, THICK, HEAD], [-HALF, HALF, -THICK - OVER, THICK + OVER, CAP, HEAD]];
export function alleyWallGeometry({ seed = 1 } = {}) {
  const rand = random(seed), kit = shapes({ half: HALF }), { box, slab, at } = kit, m = at(0, 0, 0), between = (a, b) => a + (b - a) * rand();
  box(m, BRICK, -HALF, HALF, -1, HEAD, -THICK, THICK, 0);
  for (const face of [0, 1]) {
    const f = at(0, 0, face ? -THICK : THICK, face * Math.PI);
    box(f, DARK, -HALF, HALF, TOP - .2, TOP + .24, 0, .05, .025);
    // courses of brick showing here and there, at three heights by turns
    for (let i = 0; i < 11; i++) {
      const x = -3 + i * .6 + between(-.12, .12), y = TOP + .38 + (i * 2 + seed) % 3 * .8 + Math.floor(rand() * 4) * .2;
      for (const [u, k, w] of [[0, 0, .4], [.21, 1, .36], [-.2, 1, .34], [.05, 2, .4]]) if (rand() < .72 && Math.abs(x + u) < HALF - w / 2) box(f, k % 2 ? PALE : DARK, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .025, .014);
    }
  }
  const W = THICK + OVER, shape = [[-W, HEAD], [W, HEAD], [W, HEAD + .15], [.1, CAP], [-.1, CAP], [-W, HEAD + .15]], n = 6;   // seen from the end
  for (let i = 0; i < n; i++) slab(at(0, 0, 0, Math.PI / 2), CAPSTONE[Math.floor(rand() * 3)], shape, -HALF + i * 7 / n + .02, -HALF + (i + 1) * 7 / n - .02, -.04);
  return kit.finish();
}

// ---- Wooden fence ----
// High enough to close off the end of an alley, and just as wide as one: upright slats, weathered, with rails and posts behind them. Its front faces +z. The tall one is for the gaps between buildings.
const WOOD = [0xa8683f, 0x935636, 0xb97a4b, 0x82492f], BEAM = 0x6d3c2f, FENCE = TOP + 3, TALL_FENCE = TOP + 4.5;
export const [alleyFenceSolid, tallFenceSolid] = [FENCE, TALL_FENCE].map((high) => [[-3, 3, -.2, .06, high, undefined, undefined, undefined, true]]);
export function alleyFenceGeometry({ seed = 1, tall = false } = {}) {
  const HIGH = tall ? TALL_FENCE : FENCE;
  const rand = random(seed), kit = shapes({ half: 3 }), { box, slab, at } = kit, m = at(0, 0, 0), N = 21, pitch = 6 / N, W = .108, rails = (tall ? [.45, 1.65, 2.85, 4.05] : [.45, 1.5, 2.55]).map((y) => TOP + y);
  for (const x of [-2.92, 0, 2.92]) box(m, BEAM, x - .075, x + .075, -1, HIGH - .16, -.2, -.075, -.022);
  for (const y of rails) box(m, BEAM, -3, 3, y - .07, y + .07, -.085, -.01, -.02);
  let was = -1;
  for (let i = 0; i < N; i++) {
    let c = Math.floor(rand() * WOOD.length); if (c === was) c = (c + 1) % WOOD.length; was = c;
    const x = -3 + (i + .5) * pitch, top = HIGH - rand() * .09, low = TOP + .04 + rand() * .05, lean = (rand() - .5) * .022, clip = .055;
    slab(m, WOOD[c], [[x - W, low], [x + W, low], [x + W + lean, top - clip], [x + W - clip + lean, top], [x - W + clip + lean, top], [x - W + lean, top - clip]], 0, .045, -.018);
    for (const y of rails) box(m, INK, x - .018, x + .018, y - .018, y + .018, .045, .054, 0);   // a nail in each rail
  }
  return kit.finish();
}
