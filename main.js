// ---------- Urban RPG ----------
// For now: the blank world, a camera that flies over it, and the World Builder. The player and the game go here next.
import * as THREE from 'three';
import { BOUNDS, SIZE, buildLand } from './world.js';
import { roadGeometry, roadMat, junctions } from './roads.js';
import { furrowGeometry, furrowMat } from './furrows.js';
import { MODELS, objMat, combine, clock } from './models.js';
import { createEditor } from './editor.js';
import { h, btn, slider } from './ui.js';
import { createLamplight } from './lamplight.js';
import { createDusk, SUN_DIR } from './dusk.js';
import startMap from './map.js';

// ---------- Renderer, sky and sun ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, .3, 2000);
camera.position.set(0, 32, 62); camera.lookAt(0, 0, 0);
const sun = new THREE.DirectionalLight(), REACH = 90;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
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
// The geometry of anything on a map, the same in the World Builder and in play.
function mapModel(item) {
  if (item.type === 'road') return { geometry: roadGeometry(item, land.surfaceY) };
  if (item.type === 'furrow') { const geometry = furrowGeometry(item, land.surfaceY); geometry.computeBoundingSphere(); return { geometry }; }
  return { geometry: MODELS[item.type].build({ seed: item.seed, wear: item.wear }) };
}
const placed = [];   // what the map put in the world, for play: meshes, each with its map item in userData.item
function clearMap() { for (const m of placed.splice(0)) { scene.remove(m); m.geometry.dispose(); } }
function playMap(items) {
  clearMap();
  for (const item of items) {
    const mesh = new THREE.Mesh(mapModel(item).geometry, { road: roadMat, furrow: furrowMat }[item.type] || objMat);
    mesh.receiveShadow = true; mesh.castShadow = !item.points; mesh.userData.item = item;
    if (!item.points) { const r = Math.PI / 180; mesh.position.set(item.x, item.y, item.z); mesh.rotation.set(item.pitch * r, item.yaw * r, item.roll * r, 'YXZ'); }
    scene.add(mesh); placed.push(mesh);
  }
  junctions(placed.filter((m) => m.userData.item.type === 'road'));
}
function resetEnvironment() { clearMap(); hooks.beforeMapReset?.(); hooks.reloadMap?.(); }

// ---------- Keys, and the flying camera ----------
const TUNE = { paused: false, freeCam: true }, hooks = {}, keys = new Set();
const typing = (e) => e.target.closest?.('input:not([type=range]):not([type=checkbox]), select, textarea');
addEventListener('keydown', (e) => { if (!typing(e) && !e.ctrlKey && !e.metaKey) keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
addEventListener('contextmenu', (e) => { if (e.target === renderer.domElement) e.preventDefault(); });
const fly = { yaw: 0, pitch: 0, look: false, x: 0, y: 0 }, focus = new THREE.Vector3();
const freeCam = {
  set(v) {
    TUNE.freeCam = v; if (!v) return;
    const d = camera.getWorldDirection(new THREE.Vector3());
    fly.yaw = Math.atan2(-d.x, -d.z); fly.pitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
  },
};
freeCam.set(true);
addEventListener('pointerdown', (e) => { if (TUNE.freeCam && e.button === 2 && e.target === renderer.domElement) Object.assign(fly, { look: true, x: e.clientX, y: e.clientY }); });
addEventListener('pointermove', (e) => {
  if (!fly.look) return;
  if (!(e.buttons & 2)) { fly.look = false; return; }
  fly.yaw -= (e.clientX - fly.x) * .005; fly.pitch = THREE.MathUtils.clamp(fly.pitch - (e.clientY - fly.y) * .005, -1.5, 1.5);
  fly.x = e.clientX; fly.y = e.clientY;
});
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
function teleport(x, z) {   // stands back across the street from a spot, low down, looking up at it
  const y = land.surfaceY(x, z);
  camera.position.set(x, Math.max(y, land.surfaceY(x, z + 17)) + 3, z + 17); camera.lookAt(x, y + 4.6, z); freeCam.set(TUNE.freeCam);
}

// ---------- World Builder ----------
const none = [];   // nothing in this game is generated yet: every object on the map comes from the World Builder
const G = {
  THREE, camera, renderer, hooks, TUNE, keys, resetEnvironment, teleport,
  D: { structures: none, editorPiece() {} }, models: { bake: combine, objMat },
  map: { scene, land, BOUNDS, things: none, stands: none, crags: none, mapModel, playMap, roadMat, furrowMat, joinRoads: junctions, start() {}, disarm() {}, started: () => true },
};
const editor = createEditor(G, { h, btn, slider, freeCam, setPaused: (v) => { TUNE.paused = v; }, close: () => editor.leave() });
document.body.append(h('div', { class: 'dev-launch dev' }, editor.launch, h('div', { class: 'note' }, 'WASD fly · Q/E down, up · Shift faster · Right-drag look')));
if (startMap) editor.ship(startMap);
editor.open();

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  if (TUNE.freeCam) flyCamera(dt);
  hooks.mapFrame?.();
  sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUN_DIR, 220);
  clock.value = now / 1000; dusk.frame(clock.value, camera); lamplight.frame(clock.value, camera);
  renderer.render(scene, camera);
});
