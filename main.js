// ---------- Urban RPG ----------
// The world, the player walking about in it, and the World Builder with its flying camera.
import * as THREE from './vendor/three.module.js';
import { BOUNDS, SIZE, buildLand } from './world.js';
import { roadGeometry, roadMat, junctions } from './roads.js';
import { furrowGeometry, furrowMat } from './furrows.js';
import { MODELS, objMat, combine, clock } from './models.js';
import { createEditor } from './editor.js';
import { h, btn, slider } from './ui.js';
import { createLamplight } from './lamplight.js';
import { createDusk, cloudShadows, SUN_DIR } from './dusk.js';
import { createSolids } from './solid.js';
import { createPlayer } from './player.js';
import { createPeople } from './npcs.js';
import { createStock } from './stock.js';
import { createShutters } from './shutters.js';
import { createDoors } from './doors.js';
import { createTurnstiles } from './turnstile.js';
import { createCreator } from './creator.js';
import { createPhone } from './phone.js';
import { createMoney } from './money.js';
import { createWallPaint } from './wallpaint.js';
import { createBarber } from './barber.js';
import './cursor.js';
import startMap from './map.js';

// ---------- Renderer, sky and sun ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, .15, 2000);
camera.position.set(0, 32, 62); camera.lookAt(0, 0, 0);
const sun = new THREE.DirectionalLight(), REACH = 60;
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 500 });
scene.add(sun, sun.target);
const dusk = createDusk(scene, sun), lamplight = createLamplight(scene);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- The world ----------
const land = buildLand(scene);
{ // plain ground carrying on past the edge of the map, so it doesn't end in mid-air
  const far = 2400, mat = new THREE.MeshLambertMaterial({ color: 0x646a53 });
  for (const [w, d, x, z] of [[far, far, 0, -(SIZE + far) / 2], [far, far, 0, (SIZE + far) / 2], [far, SIZE, -(SIZE + far) / 2, 0], [far, SIZE, (SIZE + far) / 2, 0]])
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0, z), mat));
}
{ // cloud shadows on the ground and on everything that can be placed
  const mats = new Set([objMat, roadMat, furrowMat]); scene.traverse((o) => { if (o.material?.isMeshLambertMaterial) mats.add(o.material); });
  mats.forEach(cloudShadows);
}
// The geometry of anything on a map, the same in the World Builder and in play.
function mapModel(item) {
  if (item.type === 'road') return { geometry: roadGeometry(item, land.surfaceY) };
  if (item.type === 'furrow') { const geometry = furrowGeometry(item, land.surfaceY); geometry.computeBoundingSphere(); return { geometry }; }
  return { geometry: MODELS[item.type].build({ seed: item.seed, wear: item.wear }) };
}
const placed = [];   // what the map put in the world, for play: meshes, each with its map item in userData.item
const solids = createSolids(land.surfaceY, BOUNDS), doors = createDoors(scene, solids, { h, btn }, (to) => player.place(to.x, to.z, to.y, to.turn)), money = createMoney({ h }), turnstiles = createTurnstiles(scene, solids, { btn }, money);
const people = createPeople(scene, solids), stock = createStock(), shutters = createShutters(scene);
const wallPaint = createWallPaint(scene, camera, renderer.domElement, { h, btn }, { placed, shutters, again: () => graffiti.open() });
function clearMap() { people.set([]); wallPaint.stop(); wallPaint.reset(); for (const m of placed.splice(0)) { scene.remove(m); m.geometry.dispose(); } stock.clear(); shutters.clear(); }
function playMap(items) {
  clearMap();
  for (const item of items) {
    const mesh = new THREE.Mesh(item.points ? mapModel(item).geometry : undefined, { road: roadMat, furrow: furrowMat }[item.type] || objMat);
    mesh.receiveShadow = true; mesh.castShadow = !item.points; mesh.userData.item = item;
    if (!item.points) { const r = Math.PI / 180; mesh.position.set(item.x, item.y, item.z); mesh.rotation.set(item.pitch * r, item.yaw * r, item.roll * r, 'YXZ'); }
    if (!item.points) { stock.add(mesh, item); shutters.add(mesh, item); }
    scene.add(mesh); placed.push(mesh);
  }
  junctions(placed.filter((m) => m.userData.item.type === 'road')); solids.set(items, MODELS); land.dig(solids.pits); doors.set(); turnstiles.set(); people.set(items);
}
function resetEnvironment() { clearMap(); hooks.beforeMapReset?.(); hooks.reloadMap?.(); }

// ---------- Keys, and the flying camera ----------
const TUNE = { paused: false, freeCam: false }, hooks = {}, keys = new Set();
const typing = (e) => e.target.closest?.('input:not([type=range]):not([type=checkbox]), select, textarea');
addEventListener('keydown', (e) => { if (!typing(e) && !e.ctrlKey && !e.metaKey) keys.add(e.code); if (e.code === 'KeyC' && !e.repeat && !typing(e) && !e.ctrlKey && !e.metaKey && !TUNE.freeCam && !graffiti.on) creator.open(); if (e.code === 'KeyG' && !e.repeat && playing() && !phone.on && !typing(e) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); graffiti.open(); } if (e.code === 'KeyN' && !e.repeat && playing() && !phone.on && !typing(e) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); creator.open(true); } if (phone.on && !e.repeat && /^(Key[WASDQE]|Arrow\w+)$/.test(e.code)) phone.set(false); if (e.code === 'KeyF' && !e.repeat && playing() && !phone.on && !typing(e) && !e.ctrlKey && !e.metaKey && !barber.use() && !turnstiles.use()) doors.use(); if (e.code === 'KeyP' && !e.repeat && playing() && !typing(e) && !e.ctrlKey && !e.metaKey) phone.set(!phone.on); if (e.code === 'Escape' && !e.repeat) { phone.back(); barber.leave(); } if ((e.code === 'Space' || e.code === 'Slash') && playing() && !typing(e)) e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); player.mouse(false, false); });
addEventListener('contextmenu', (e) => { if (e.target === renderer.domElement) e.preventDefault(); });
const fly = { yaw: 0, pitch: 0, look: false, x: 0, y: 0 }, focus = new THREE.Vector3();
const player = createPlayer(scene, camera, solids, keys), creator = createCreator(player, renderer.domElement, keys, { h, btn });
const phone = createPhone({ h, btn }, { items: () => placed.map((m) => m.userData.item), player });
const barber = createBarber({ h, btn }, { creator, money });
const playing = () => !TUNE.freeCam && !creator.on && !graffiti.on;
// The Graffiti Maker is only fetched once it's wanted, and the game stands still behind it
const graffiti = { maker: null, get on() { return !!this.maker?.on; }, async open() { if (!playing()) return; this.maker ||= (await import('./graffiti.js')).createGraffiti(() => keys.clear(), wallPaint.begin); if (!playing()) return; wallPaint.stop(); phone.set(false); keys.clear(); player.mouse(false, false); this.maker.open(); } };
const freeCam = {
  set(v) {
    TUNE.freeCam = v; player.show(!v);
    if (!v) { player.place(focus.x, focus.z); return; }   // (where the view was; a map with a start point then moves them there)
    const d = camera.getWorldDirection(new THREE.Vector3());
    fly.yaw = Math.atan2(-d.x, -d.z); fly.pitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
  },
};
addEventListener('pointerdown', (e) => { if (e.button === 2 && e.target === renderer.domElement) Object.assign(fly, { look: true, x: e.clientX, y: e.clientY }); });
addEventListener('pointermove', (e) => {
  if (!fly.look || !TUNE.freeCam) return;
  if (!(e.buttons & 2)) { fly.look = false; return; }
  fly.yaw -= (e.clientX - fly.x) * .005; fly.pitch = THREE.MathUtils.clamp(fly.pitch - (e.clientY - fly.y) * .005, -1.5, 1.5);
  fly.x = e.clientX; fly.y = e.clientY;
});
// In play, both mouse buttons matter and may be down together, which mouse events report and pointer events don't.
const grab = { on: false, x: 0, y: 0 };
function buttons(e) { const b = grab.on && playing() ? e.buttons : 0; if (!b) grab.on = false; player.mouse(!!(b & 1), !!(b & 2)); }
addEventListener('mousedown', (e) => { if (e.target === renderer.domElement && playing() && !grab.on) Object.assign(grab, { on: true, x: e.clientX, y: e.clientY }); buttons(e); });
addEventListener('mouseup', buttons);
addEventListener('mousemove', (e) => {
  if (!grab.on) return;
  buttons(e); if (grab.on) player.look(e.clientX - grab.x, e.clientY - grab.y);
  grab.x = e.clientX; grab.y = e.clientY;
});
addEventListener('wheel', (e) => { if (playing() && !wallPaint.on && e.target === renderer.domElement) player.zoom(e.deltaY); }, { passive: true });
function flyCamera(dt) {   // WASD or arrows, Q/E down and up, Shift faster, right-drag to look
  const k = (...codes) => codes.some((c) => keys.has(c)) ? 1 : 0, go = (k('ShiftLeft', 'ShiftRight') ? 80 : 22) * dt;
  const ahead = (k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown')) * go, side = (k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft')) * go;
  const cy = Math.cos(fly.yaw), sy = Math.sin(fly.yaw), cp = Math.cos(fly.pitch), sp = Math.sin(fly.pitch), p = camera.position;
  p.x += -sy * cp * ahead + cy * side; p.z += -cy * cp * ahead - sy * side;
  p.y = Math.max(land.surfaceY(p.x, p.z) + .8, p.y + sp * ahead + (k('KeyE') - k('KeyQ')) * go);
  camera.rotation.set(fly.pitch, fly.yaw, 0, 'YXZ');
  const d = Math.min(120, p.y / Math.max(.15, -sp) * cp);   // where the view meets the ground, for the shadows
  focus.set(p.x - sy * d, 0, p.z - cy * d); focus.y = land.surfaceY(focus.x, focus.z);
}
function teleport(x, z, height, way) {   // stands back across the street from a spot, low down, looking up at it
  const y = land.surfaceY(x, z);
  camera.position.set(x, Math.max(y, land.surfaceY(x, z + 17)) + 3, z + 17); camera.lookAt(x, y + 4.6, z); freeCam.set(TUNE.freeCam); player.place(x, z, height, way === undefined ? undefined : THREE.MathUtils.degToRad(way));
}

// ---------- World Builder ----------
const none = [];   // nothing in this game is generated yet: every object on the map comes from the World Builder
const G = {
  THREE, camera, renderer, hooks, TUNE, keys, resetEnvironment, teleport,
  D: { structures: none, editorPiece() {} }, models: { bake: combine, objMat },
  map: { scene, land, BOUNDS, things: none, stands: none, crags: none, mapModel, playMap, roadMat, furrowMat, joinRoads: junctions, start() {}, disarm() {}, started: () => true },
};
const editor = createEditor(G, { h, btn, slider, freeCam, setPaused: (v) => { TUNE.paused = v; }, close: () => editor.leave() });
document.body.append(h('div', { class: 'dev-launch dev' }, editor.launch, btn('Change character (C)', () => creator.open()), btn('Design NPCs (N)', () => { if (playing()) { phone.set(false); creator.open(true); } }), btn('Graffiti Maker (G)', () => graffiti.open()), btn('Phone (P)', () => { if (playing()) phone.set(!phone.on); }), h('div', { class: 'note' }, 'W S move · A D turn · Q E strafe · Space jump · F door, talk · P phone · Shift sprint · / walk · Right-drag turn · Left-drag look · Both buttons run · Wheel zoom, all the way in for his eyes')));
const cover = h('div', { class: 'cover' }, 'Loading...');   // till what's round him is there
if (startMap) { document.body.append(cover); stock.whenReady(() => { cover.classList.add('gone'); setTimeout(() => cover.remove(), 700); }); editor.ship(startMap); }   // straight into play; with no map to start on, the World Builder opens instead
else editor.open();

// Drawing the shadows is a good part of the work, so the sun's and the street lamps' are drawn afresh by turns, each every other frame
const shadows = [[sun], lamplight.throws]; let turn = 0; for (const l of shadows.flat()) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  if (graffiti.on) return;
  if (TUNE.freeCam) flyCamera(dt);
  else { if (creator.fresh) creator.open(); const p = creator.on ? creator.frame(dt) : player.frame(dt); focus.set(p.x, land.surfaceY(p.x, p.z), p.z); }
  people.frame(dt, player.root.position, player.y, camera, playing());
  doors.frame(dt, player.root.position, player.y, playing()); turnstiles.frame(dt, player.root.position, player.y, playing() && !phone.on);
  money.show(!TUNE.freeCam); barber.frame(playing() && !phone.on, people.near('barber', player.root.position));
  if (playing()) phone.frame(); else phone.set(false);
  hooks.mapFrame?.();
  sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUN_DIR, 220);
  clock.value = now / 1000; dusk.frame(clock.value, camera); lamplight.frame(clock.value, camera, TUNE.freeCam ? camera.position : player.root.position);
  stock.frame(camera.position); shutters.frame(dt); if (wallPaint.on && (!playing() || phone.on)) wallPaint.stop(); wallPaint.frame(camera.position);
  for (const l of shadows[turn++ % 2]) l.shadow.needsUpdate = true;
  renderer.render(scene, camera);
});
