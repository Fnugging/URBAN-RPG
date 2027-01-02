// ---------- Graffiti on the walls ----------
// "Put on a Wall" in the Graffiti Maker: the word follows the mouse over the buildings, and a click paints it there, for good.
// It's sprayed straight at the wall: the building's own surfaces that are in the way of it are copied, and the copies get the paint. So it goes over ledges and round corners, and is lit like the wall.
// walls.js has what comes with the game. What's painted or removed here is kept in this browser.
import * as THREE from './vendor/three.module.js';
import { MODELS, objMat } from './models.js';
import { spelled, FONTS, NOZZLES } from './graffitipaint.js';
import { tidyDrawing } from './brushes.js';
import start from './walls.js';

const KEY = 'urban.walls.v1', MOST = 200;
const REACH = 45, SMALL = .3, BIG = 9;            // how far off a wall can be, and how tall the paint, in metres
const OUT = .45, IN = .3, FACING = .2;            // how far in front of the wall and behind its face the paint gets, and how squarely a surface has to face it
const SEEN = 95, DROP = 200;                      // it's painted when he comes within the first of these, and let go past the second
const BRIGHT = 1.7;                               // fresh paint stands out from an old wall, in the shade too

const has = (list, id) => typeof id === 'string' && Object.hasOwn(list, id), num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
function tidy(o) {
  const d = o?.design; if (!o || typeof o.id !== 'string' || !num(o.x, -5e3, 5e3) || !num(o.y, -50, 500) || !num(o.z, -5e3, 5e3) || !num(o.yaw, -7, 7) || !num(o.tilt, -7, 7) || !num(o.tall, SMALL, BIG)) return null;
  if (d?.draw) return tidyDrawing(d.draw) ? o : null;   // (something drawn by hand)
  if (!d || typeof d.text !== 'string' || !spelled(d.text).trim() || !has(FONTS, d.font) || !has(NOZZLES, d.nozzle) || !Number.isInteger(d.seed) || !d.colors || !Object.values(d.colors).every((c) => /^#[0-9a-f]{6}$/.test(c))) return null;
  return o;
}
// A building's surfaces sorted into boxes of space, so that the few round one spot can be found at once
const CELL = 2, boxed = new WeakMap(), spotOf = (x, y, z) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;
function boxes(g) {
  let map = boxed.get(g); if (map) return map; boxed.set(g, map = new Map()); const p = g.attributes.position.array, low = (k) => Math.floor(Math.min(p[k], p[k + 3], p[k + 6]) / CELL), high = (k) => Math.floor(Math.max(p[k], p[k + 3], p[k + 6]) / CELL);
  for (let i = 0; i < p.length; i += 9) for (let x = low(i), x1 = high(i); x <= x1; x++) for (let y = low(i + 1), y1 = high(i + 1); y <= y1; y++) for (let z = low(i + 2), z1 = high(i + 2); z <= z1; z++) { const key = (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, list = map.get(key); if (list) list.push(i); else map.set(key, [i]); }
  return map;
}
const paintable = (type) => MODELS[type]?.category === 'Buildings' || /^(alley|yard)/.test(type);

export function createWallPaint(scene, camera, canvas, { h, btn }, { placed, shutters, again }) {   // again: opens the Graffiti Maker
  let mine = { add: [], gone: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY)); mine = { add: (s?.add || []).map(tidy).filter(Boolean), gone: (s?.gone || []).filter((v) => typeof v === 'string') }; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { say("This browser is out of room, so that won't be here next time."); } };
  const list = () => [...start.map(tidy).filter((o) => o && !mine.gone.includes(o.id)), ...mine.add.filter((o) => !start.some((s) => s.id === o.id))];
  let all = [];   // { o, pic, mesh, asked }
  const sync = () => { const now = list(); for (const p of all) if (!now.includes(p.o)) drop(p); all = now.map((o) => all.find((p) => p.o === o) || { o }); };

  // ---- the paint ----
  let worker = null, ids = 0; const jobs = new Map();
  function picture(design) {
    return new Promise((done, fail) => {
      if (!worker) { worker = new Worker(new URL('./graffitiworker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { jobs.get(data.id)?.[0](data); jobs.delete(data.id); }; worker.onerror = (e) => { console.error('graffitiworker.js:', e.message); for (const [, no] of jobs.values()) no(e); jobs.clear(); worker = null; }; }
      jobs.set(++ids, [done, fail]); worker.postMessage({ id: ids, design });
    }).then(({ w, h: high, data }) => {
      if (!w) return null;
      const map = new THREE.DataTexture(data, w, high); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.anisotropy = 8; map.needsUpdate = true;
      const mat = new THREE.MeshLambertMaterial({ map, vertexColors: true, flatShading: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
      mat.color.setScalar(BRIGHT);
      mat.onBeforeCompile = (s, r) => objMat.onBeforeCompile(s, r); mat.customProgramCacheKey = () => 'graffiti';   // (lit like everything else, and cut away with the walls it's on)
      return { mat, wide: w / high };
    });
  }
  const toss = (pic) => { pic?.mat.map.dispose(); pic?.mat.dispose(); };
  function drop(p) { if (p.mesh) { scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh = null; } toss(p.pic); p.pic = null; }
  function shape(at, normal, uv) {
    const g = new THREE.BufferGeometry(), n = at.length / 3, set = (name, a, size) => g.setAttribute(name, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), size));
    set('position', at, 3); set('normal', normal, 3); set('uv', uv, 2); set('color', new Float32Array(n * 3).fill(1), 3); set('glow', new Float32Array(n), 1); g.computeBoundingSphere(); return g;
  }
  const frameOf = ({ x, y, z, yaw, tilt }) => new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(tilt)).setPosition(x, y, z);   // +z comes out of the wall at you
  // Every surface of the buildings there that the paint lands on, or null if those aren't made yet. part: how much of it found a wall
  function spray(o, wide) {
    const frame = frameOf(o), back = frame.clone().invert(), hw = o.tall * wide / 2, hh = o.tall / 2, far = Math.hypot(hw, hh) + 1, here = new THREE.Vector3(o.x, o.y, o.z), at = [], normal = [], uv = []; let part = 0;
    const sides = [[0, 1, hw], [0, -1, hw], [1, 1, hh], [1, -1, hh], [2, 1, OUT], [2, -1, IN]], m = new THREE.Matrix4(), mid = new THREE.Vector3(), N = new THREE.Vector3();
    for (const mesh of placed) {
      if (!paintable(mesh.userData.item.type)) continue;
      const kind = mesh.userData.kind, g = kind?.near; if (!g) { if (mesh.position.distanceTo(here) < far + 30) return null; continue; }
      mesh.updateMatrixWorld(); if (mid.copy(g.boundingSphere.center).applyMatrix4(mesh.matrixWorld).distanceTo(here) > g.boundingSphere.radius + far) continue;
      const e = m.multiplyMatrices(back, mesh.matrixWorld).elements, p = g.attributes.position.array, glow = g.attributes.glow.array;
      const box = new THREE.Box3().setFromPoints([-hw, hw].flatMap((x) => [-hh, hh].flatMap((y) => [-IN, OUT].map((z) => new THREE.Vector3(x, y, z)))).map((v) => v.applyMatrix4(frame).applyMatrix4(mesh.matrixWorld.clone().invert()))), near = new Set(), map = boxes(g);
      for (let x = Math.floor(box.min.x / CELL); x * CELL <= box.max.x; x++) for (let y = Math.floor(box.min.y / CELL); y * CELL <= box.max.y; y++) for (let z = Math.floor(box.min.z / CELL); z * CELL <= box.max.z; z++) for (const i of map.get(spotOf(x * CELL + .1, y * CELL + .1, z * CELL + .1)) || []) near.add(i);
      for (const i of near) {
        if (glow[i / 3] > 2.99) continue;   // (nothing inside)
        let out = false; for (let axis = 0; axis < 3 && !out; axis++) {   // (nearly all of them are somewhere else)
          const ex = e[axis], ey = e[axis + 4], ez = e[axis + 8], far = e[axis + 12], q = ex * p[i] + ey * p[i + 1] + ez * p[i + 2] + far, r = ex * p[i + 3] + ey * p[i + 4] + ez * p[i + 5] + far, s = ex * p[i + 6] + ey * p[i + 7] + ez * p[i + 8] + far, most = axis === 0 ? hw : axis === 1 ? hh : OUT, least = axis === 2 ? -IN : -most;
          out = q > most && r > most && s > most || q < least && r < least && s < least;
        }
        if (out) continue;
        let tri = []; for (let k = i; k < i + 9; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; tri.push([e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]); }
        const [a, b, c] = tri;
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; N.set(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx).normalize(); if (!(N.z > FACING)) continue;
        for (const [axis, s, most] of sides) {
          const cut = []; for (let k = 0; k < tri.length; k++) { const q = tri[k], r = tri[(k + 1) % tri.length], dq = most - q[axis] * s, dr = most - r[axis] * s; if (dq >= 0) cut.push(q); if (dq >= 0 !== dr >= 0) { const t = dq / (dq - dr); cut.push([0, 1, 2].map((j) => q[j] + (r[j] - q[j]) * t)); } }
          tri = cut; if (tri.length < 3) break;
        }
        for (let k = 1; k + 1 < tri.length; k++) {
          const q = [tri[0], tri[k], tri[k + 1]]; part += Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])) / 2;
          for (const v of q) { at.push(...v); normal.push(N.x, N.y, N.z); uv.push(v[0] / hw / 2 + .5, .5 - v[1] / hh / 2); }
        }
      }
    }
    return { geometry: at.length ? shape(at, normal, uv) : null, frame, part: part / (4 * hw * hh) };
  }
  function put(p, made) {
    if (!made?.geometry) return; const mesh = new THREE.Mesh(made.geometry, p.pic.mat); mesh.matrixAutoUpdate = false; mesh.matrix.copy(made.frame); mesh.receiveShadow = true; mesh.renderOrder = 1; scene.add(mesh); p.mesh = mesh;
  }

  // ---- putting it up ----
  let on = false, design = null, pic = null, ghost = null, tall = 1.8, tilt = 0, spot = null, mode = 'paint', over = null, mouse = null, moved = false, press = null, past = [], turn = 0;
  const note = h('div', { class: 'gw-note', 'aria-live': 'polite' }), say = (t) => { note.textContent = t; };
  const size = (by) => { tall = THREE.MathUtils.clamp(tall * by, SMALL, BIG); moved = true; }, lean = (by) => { tilt = THREE.MathUtils.clamp(tilt + by, -Math.PI, Math.PI); moved = true; };
  const tools = h('div', { class: 'gw-tools' }, btn('Smaller', () => size(1 / 1.15)), btn('Bigger', () => size(1.15)), btn('Tilt Left', () => lean(.07)), btn('Tilt Right', () => lean(-.07)));
  const undo = btn('Undo', () => { const was = past.pop(); if (was) { mine = was; keep(); sync(); moved = true; } mark(); }), remove = btn('Remove', () => { mode = mode === 'paint' ? 'remove' : 'paint'; mark(); });
  const bar = h('div', { class: 'gw-bar', hidden: true, role: 'group', 'aria-label': 'Put graffiti on a wall' }, note, h('div', { class: 'gw-row' }, tools, remove, undo, btn('Graffiti Maker', () => { stop(); again(); }), btn('Done', () => stop(), { class: 'gw-done' })));
  document.body.append(bar);
  function mark() {
    remove.setAttribute('aria-pressed', mode === 'remove'); tools.hidden = mode === 'remove'; undo.disabled = !past.length; light(null); if (ghost) ghost.visible = false; spot = null; moved = true;
    say(mode === 'remove' ? 'Click any graffiti to remove it.' : 'Click a wall to paint it there. Scroll to change the size, and walk around as usual.');
  }
  function light(p) { if (over === p) return; over?.pic?.mat.color.setScalar(BRIGHT); over = p; p?.pic?.mat.color.setRGB(BRIGHT * 1.3, .3, .3); }
  const ray = new THREE.Raycaster(), point = new THREE.Vector2(), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), ball = new THREE.Sphere(), own = new THREE.Ray(), back = new THREE.Matrix4();
  function aim() { const r = canvas.getBoundingClientRect(); point.set((mouse.x - r.left) / r.width * 2 - 1, 1 - (mouse.y - r.top) / r.height * 2); camera.updateMatrixWorld(); ray.setFromCamera(point, camera); ray.near = 0; ray.far = REACH; }
  function look() {   // what the mouse is on
    aim(); const was = spot; spot = null; let hit = null;
    for (const mesh of placed) {
      const g = mesh.userData.kind?.near; if (!g || !mesh.visible || !paintable(mesh.userData.item.type)) continue;
      mesh.updateMatrixWorld(); ball.copy(g.boundingSphere).applyMatrix4(mesh.matrixWorld); const o = ray.ray.origin, inside = ball.containsPoint(o); if (!inside && !ray.ray.intersectSphere(ball, D)) continue;
      const from = inside ? 0 : D.distanceTo(o), stop = Math.min(REACH, from + ball.radius * 2); if (from > (hit?.far ?? REACH)) continue;
      own.copy(ray.ray).applyMatrix4(back.copy(mesh.matrixWorld).invert()); const map = boxes(g), p = g.attributes.position.array, tried = new Set();
      for (let t = from; t < stop && t < (hit?.far ?? REACH) + CELL; t += .4) {
        const key = spotOf(own.origin.x + own.direction.x * t, own.origin.y + own.direction.y * t, own.origin.z + own.direction.z * t); if (tried.has(key)) continue; tried.add(key);
        for (const i of map.get(key) || []) { A.fromArray(p, i); B.fromArray(p, i + 3); C.fromArray(p, i + 6); if (!own.intersectTriangle(A, B, C, true, D)) continue; const far = D.distanceTo(own.origin); if (far < (hit?.far ?? REACH)) hit = { far, i, object: mesh, point: D.clone().applyMatrix4(mesh.matrixWorld) }; }
      }
    }
    if (!hit || ray.intersectObjects(shutters.all.map((s) => s.mesh), false)[0]?.distance < hit.far) return;
    const g = hit.object.userData.kind.near, p = g.attributes.position.array; if (g.attributes.glow.array[hit.i / 3] > 2.99) return;   // (indoors)
    A.fromArray(p, hit.i); B.fromArray(p, hit.i + 3); C.fromArray(p, hit.i + 6);
    N.copy(B.sub(A).cross(C.sub(A))); const area = N.length() / 2; N.normalize().transformDirection(hit.object.matrixWorld); let yaw = Math.atan2(N.x, N.z);
    if ((area < .08 || Math.abs(N.y) > .5) && was?.on === hit.object) yaw = was.yaw;   // (a brick's edge or a ledge: it goes on facing the way the wall does)
    else if (Math.abs(N.y) > .5) return;
    spot = { on: hit.object, x: hit.point.x, y: hit.point.y, z: hit.point.z, yaw };
  }
  function paintHere() {
    if (!pic) return; if (!spot) { say('Point at the wall of a building, and click there.'); return; } if (list().length >= MOST) { say(`That's ${MOST} on the walls already. Remove one first.`); return; }
    const r = (v) => Math.round(v * 1000) / 1000, o = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), x: r(spot.x), y: r(spot.y), z: r(spot.z), yaw: r(spot.yaw), tilt: r(tilt), tall: r(tall), design }, made = spray(o, pic.wide);
    if (!made) { say('That building is still loading. Try again in a moment.'); return; }
    if (made.part < .35) { made.geometry?.dispose(); say("There isn't enough wall there. Try another spot, or make it smaller."); return; }
    past.push(mine); mine = { ...mine, add: [...mine.add, o] }; keep(); sync();
    const p = all.find((q) => q.o === o), mat = pic.mat.clone(); mat.opacity = 1; mat.onBeforeCompile = pic.mat.onBeforeCompile; mat.customProgramCacheKey = pic.mat.customProgramCacheKey; mat.map = pic.mat.map.clone(); mat.map.needsUpdate = true;
    p.pic = { mat, wide: pic.wide }; put(p, made); undo.disabled = false; ghost.visible = false; spot = null; moved = false; say('Painted! Move the mouse to paint it again, or press Done.');
  }
  function wipe() { if (!over) return; const { o } = over; over = null; past.push(mine); mine = { add: mine.add.filter((v) => v.id !== o.id), gone: start.some((v) => v.id === o.id) ? [...mine.gone, o.id] : mine.gone }; keep(); sync(); undo.disabled = false; say('Removed. Undo brings it back.'); }
  function stop() { if (!on) return; on = false; bar.hidden = true; document.body.classList.remove('spraying'); light(null); if (ghost) { scene.remove(ghost); ghost.geometry.dispose(); ghost = null; } toss(pic); pic = null; spot = null; past = []; document.activeElement?.blur(); }
  async function begin(wanted) {
    stop(); on = true; design = structuredClone(wanted); mode = 'paint'; tilt = 0; mouse = null; bar.hidden = false; document.body.classList.add('spraying'); mark();
    let made = null; try { made = await picture(design); } catch { say("The paint wouldn't come out. Try again."); }
    if (!on || !made) { toss(made); return; }
    toss(pic); pic = made; pic.mat.opacity = .8; if (ghost) scene.remove(ghost); ghost = new THREE.Mesh(new THREE.BufferGeometry(), pic.mat); ghost.matrixAutoUpdate = false; ghost.receiveShadow = true; ghost.visible = false; ghost.renderOrder = 2; scene.add(ghost); moved = true;
  }
  canvas.addEventListener('mousemove', (e) => { if (!on) return; mouse = { x: e.clientX, y: e.clientY }; moved = true; });
  canvas.addEventListener('mouseleave', () => { mouse = null; spot = null; if (ghost) ghost.visible = false; light(null); });
  canvas.addEventListener('mousedown', (e) => { press = on && e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
  canvas.addEventListener('mouseup', (e) => {   // a click, and not a drag to look round
    if (!on || !press || e.button !== 0 || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) return;
    press = null; mouse = { x: e.clientX, y: e.clientY }; find(); if (mode === 'remove') wipe(); else paintHere();
  });
  canvas.addEventListener('wheel', (e) => { if (on && mode === 'paint') size(Math.exp(-e.deltaY * .0012)); }, { passive: true });
  addEventListener('keydown', (e) => { if (on && e.code === 'Escape') { e.preventDefault(); stop(); } });
  function find() {
    if (!mouse) return;
    if (mode === 'remove') { aim(); const hit = ray.intersectObjects(all.filter((p) => p.mesh).map((p) => p.mesh), false)[0]; light(hit ? all.find((p) => p.mesh === hit.object) : null); return; }
    look(); if (!ghost) return; const made = spot && spray({ ...spot, tilt, tall }, pic.wide); ghost.visible = !!made?.geometry; if (!ghost.visible) return;   // (just what a click would paint)
    ghost.geometry.dispose(); ghost.geometry = made.geometry; ghost.matrix.copy(made.frame); ghost.matrixWorldNeedsUpdate = true;
  }

  sync();
  return {
    begin, stop, get on() { return on; }, get all() { return all; },
    clear() { for (const p of all) drop(p); },
    frame(eye) {
      if (on && mouse && (moved || turn % 6 === 0) && turn % 2 === 0) { moved = false; find(); }
      if (turn++ % 12) return;
      for (const p of all) p.away = Math.hypot(p.o.x - eye.x, p.o.y - eye.y, p.o.z - eye.z);
      for (const p of all) if (p.pic && p.away > DROP) drop(p);
      const next = all.filter((p) => p.away < SEEN && !p.mesh && !p.asked && !p.empty).sort((a, b) => a.away - b.away);
      for (const p of next) {
        if (!p.pic) { p.asked = true; picture(p.o.design).then((made) => { if (all.includes(p)) p.pic = made; else toss(made); p.empty = !made; }, () => { p.empty = true; }).finally(() => { p.asked = false; }); break; }
        const made = spray(p.o, p.pic.wide); if (!made) continue; if (made.geometry) put(p, made); else p.empty = true; break;   // (one at a time. Nothing there: that building's gone from the map)
      }
    },
    reset() { for (const p of all) { drop(p); p.empty = false; } },
  };
}
