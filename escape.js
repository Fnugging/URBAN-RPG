// ---------- Fire escapes ----------
// A New York fire escape for the front of a building: a balcony at every floor, stairs that all go up to the left in an outer lane, a ladder pulled up out of reach
// of the pavement, and one over the cornice to the roof. Used by lofts.js and cornerflats.js. In its frame the wall is at z = 0, facing +z.
import * as THREE from './vendor/three.module.js';

// half its length, how wide the lane along the wall and the whole of it are, its stairs, and where its ladders are (all before it's turned round, left for right)
const LONGEST = 2.2, LANE = 1.4, DEPTH = LANE + 1.1, STAIR = 1.3, TREADS = 10, GO = STAIR * 2 / 9;

// middle: where along the wall it is. long: half its length, if that isn't the usual. floors: the heights of its balconies, `rise` apart. top, over: the height of the cornice, and how far it stands out
// What can be stood on: add(x0, x1, z0, z1, top, bottom) is given each box. Gives where its ladder to the roof is, [x, z]
export function escapeSolid(add, { middle, floors, rise, over, long: LONG = LONGEST }) {
  const D = DEPTH, S = STAIR, put = (x0, x1, ...rest) => add(middle - x1, middle - x0, ...rest);
  floors.forEach((y, i) => {
    if (!i) put(-LONG, LONG, 0, D, y, y - .1);
    else { put(-LONG, LONG, 0, LANE, y, y - .1); put(-LONG, -S, LANE, D, y, y - .1); put(S - .02, LONG, LANE, D, y, y - .1); }   // (a hole over the flight that comes up to it)
    if (i < floors.length - 1) for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * rise / TREADS; put(x, x + GO, LANE + .04, D, h, h - .1); }   // (thin, or he bumps his head on the next flight on the way down)
    put(-LONG, LONG, D - .06, D + .02, y + .95, y - .1);
    for (const s of [-1, 1]) put(s * LONG - .04, s * LONG + .04, 0, D, y + 1.25, y - .1);   // (a bit higher than they look, so that nobody runs down the stairs and straight over them)
  });
  return [middle + LONG - .35, over + .16];
}

// frame: where the wall is. colors: the iron, and the lighter slats and steps. bowed: railings with a belly to them
export function escapeShape(kit, frame, { middle, floors, rise, top, over, colors: [hex, pale], bowed = false, long: LONG = LONGEST }) {
  const LADDER_X = .35 - LONG, bars = Math.round(LONG / LONGEST * 16);
  const { box, slab, at } = kit, D = DEPTH, S = STAIR, X = (x) => middle - x, put = (x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(frame, at(x, y, z, turn));
  const iron = (x0, x1, y0, y1, z0, z1, c = hex) => box(frame, c, X(x1), X(x0), y0, y1, z0, z1, -.014);
  const flat = (points, z0, z1, c = hex) => slab(frame, c, points.map(([x, y]) => [X(x), y]).reverse(), z0, z1, -.014);
  const slats = (x0, x1, z0, z1, y) => { for (let z = z0 + .05; z < z1 - .02; z += .15) iron(x0, x1, y - .06, y, z, z + .085, pale); for (const x of [x0, x1 - .06]) iron(x, x + .06, y - .12, y - .02, z0, z1); };
  floors.forEach((y, i) => {
    if (!i) slats(-LONG, LONG, .15, D, y); else { slats(-LONG, LONG, .15, LANE, y); slats(-LONG, -S, LANE, D, y); slats(S, LONG, LANE, D, y); }
    for (const k of bowed ? [.12, .9] : [.12, .52, .9]) { iron(-LONG, LONG, y + k, y + k + .055, D - .05, D + .01); for (const d of [-1, 1]) iron(d * LONG - .03, d * LONG + .03, y + k, y + k + .055, 0, D); }
    for (let k = 0; k <= bars; k++) {
      const x = -LONG + .025 + (LONG * 2 - .05) * k / bars;
      if (bowed && k % bars) slab(put(X(x) + .02, y, D - .02, -Math.PI / 2), hex, [[0, .14], [.13, .22], [.19, .36], [.12, .56], [0, .9], [.045, .9], [.165, .57], [.235, .36], [.165, .19], [0, .1]].reverse(), 0, .04, -.012);
      else iron(x - .02, x + .02, y - .1, y + .92, D - .04, D);
    }
    for (const d of [-1, 1]) for (let k = 0; k <= 9; k++) { const z = .025 + (D - .05) * k / 9; iron(d * LONG - .02, d * LONG + .02, y - .1, y + .92, z - .02, z + .02); }
    iron(-LONG, LONG, y - .13, y - .02, D - .06, D + .02);
    const drop = i ? .85 : .3, a = i ? 0 : .3;   // its brackets
    for (const d of [-1, 1]) slab(put(X(d * (LONG - .3)) + .035, y - .1, 0, -Math.PI / 2), hex, [[a, -drop], [a + .1, -drop], [D - .1, -.06], [D - .1, 0], [0, 0]], 0, .07, -.02);
    if (i === floors.length - 1) return;
    const up = (x) => (x + S) / (S * 2) * rise * .97;
    for (const w of [LANE + .06, D - .1]) { flat([[-S, y - .06], [-S + .22, y - .06], [S, y + up(S) - .24], [S, y + up(S)]], w, w + .05); flat([[-S + .3, y + up(-S + .3) + .72], [S - .3, y + up(S - .3) + .72], [S - .3, y + up(S - .3) + .78], [-S + .3, y + up(-S + .3) + .78]], w, w + .04); }
    for (let k = 1; k < TREADS; k++) { const x = -S + (k - 1) * GO, h = y + k * rise / TREADS; iron(x, x + GO, h - .05, h, LANE + .07, D - .07, pale); }
  });
  const ladder = (z, y0, y1, back) => {
    const m = put(X(LADDER_X), 0, z);
    for (const d of [-.27, .27]) { box(m, hex, d - .03, d + .03, y0, y1 + .85, -.03, .03, -.018); box(m, hex, d - .03, d + .03, y1 + .8, y1 + .86, -back, .03, -.018); box(m, hex, d - .03, d + .03, y1, y1 + .84, -back - .03, -back + .03, -.018); }
    for (let y = y0 + .25; y < y1; y += .33) box(m, pale, -.27, .27, y - .025, y + .025, -.025, .025, -.014);
  };
  ladder(D + .1, floors[0] - .5, floors[0] + 1.9, .06); ladder(over + .16, floors[floors.length - 1], top, over - .05);
}
