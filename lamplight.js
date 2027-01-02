// ---------- Lamplight ----------
// What the street lamps shine: a pool of gloomy yellow-orange on the ground, a faint cone of lit air above it and a halo round the lantern.
// Every lamp in the scene has the cone and the halo. Only the nearest few really light what's around them, since each of those costs every
// surface some work; the rest are too far off to tell. The nearest two also throw light back at the
// houses, which casts real shadows on them: of the fences and stair rails, and of anyone walking by. Any mesh whose geometry has userData.lamp (where on it the light is) is a lamp.
import * as THREE from './vendor/three.module.js';
import { PAVEMENT } from './shapes.js';
import { LAMP } from './street.js';

const COLOR = new THREE.Color(0xff8a1a), POOLS = 8, SPILLS = 4, THROWS = 2, MOST = 400, ANGLE = .545, BULB = 5;

export function createLamplight(scene) {
  const pools = [], spills = [], throws = [], flicker = { value: 1 }, tint = { value: COLOR };
  for (let i = 0; i < POOLS; i++) { const l = new THREE.SpotLight(COLOR, 0, 16, ANGLE, .22, 1.2); scene.add(l, l.target); pools.push(l); }
  for (let i = 0; i < SPILLS; i++) { const l = new THREE.PointLight(COLOR, 0, 15, 1.4); scene.add(l); spills.push(l); }

  for (let i = 0; i < THROWS; i++) {
    const l = new THREE.SpotLight(COLOR, 0, 22, .95, .45, 1); l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .03; l.shadow.camera.near = 1.15;   // (from beyond its own post)
    scene.add(l, l.target); throws.push(l);
  }

  const glow = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms: { flicker, tint }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const each = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MOST); m.count = 0; m.frustumCulled = false; m.renderOrder = 5; m.raycast = () => {}; scene.add(m); return m; };
  const HEAD = LAMP.y, FOOT = PAVEMENT + .03, wide = Math.tan(ANGLE) * (HEAD - FOOT);
  const cones = each(new THREE.CylinderGeometry(LAMP.r, wide + .15, HEAD - FOOT, 48, 1, true).translate(0, (HEAD + FOOT) / 2, LAMP.z), glow(
    `varying float up; varying vec3 n, eye;
     void main() { up = uv.y; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); eye = -p.xyz; n = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * p; }`,
    `uniform float flicker; uniform vec3 tint; varying float up; varying vec3 n, eye;
     void main() { float edge = abs(dot(normalize(n), normalize(eye))); gl_FragColor = vec4(tint, smoothstep(0., .85, edge) * mix(.1, .62, up * up * up) * smoothstep(1., .93, up) * flicker);
     #include <colorspace_fragment>
     }`));
  const halos = each(new THREE.PlaneGeometry(1, 1), glow(
    `varying vec2 at;
     void main() { at = position.xy * 2.; vec4 p = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); p.xyz *= 1. - .6 / max(1., length(p.xyz)); p.xy += position.xy * 4.4; gl_Position = projectionMatrix * p; }`,
    `uniform float flicker; uniform vec3 tint; varying vec2 at;
     void main() { float d = 1. - min(1., length(at)); gl_FragColor = vec4(mix(tint, vec3(1., .33, .05), pow(d, 5.)), (pow(d, 7.) * .75 + pow(d, 2.4) * .5) * flicker);
     #include <colorspace_fragment>
     }`));

  // the light indoors, in whichever room of a building he's in (geometry.userData.rooms: where its lamps hang). Two, so that one comes up in the next room as the other goes down
  const bulbs = [0, 1].map(() => new THREE.PointLight(0xffc27a, 0, 9, 1.1)), rooms = []; let lit = 0, on = false; scene.add(...bulbs);
  const lamps = [], p = new THREE.Vector3(), m = new THREE.Matrix4(); let tick = 0;
  function find() {
    lamps.length = rooms.length = 0;
    scene.traverseVisible((o) => { if (o.isMesh) for (const r of o.geometry.userData.rooms || []) rooms.push(new THREE.Vector3(...r).applyMatrix4(o.matrixWorld)); });
    scene.traverseVisible((o) => { const h = o.isMesh && o.geometry.userData.lamp; if (h && lamps.length < MOST) lamps.push({ o, h, d: 0 }); });
    cones.count = halos.count = lamps.length;
  }
  return {
    throws,
    frame(seconds, camera, eye = camera.position) {   // eye: who the light indoors is for
      if (tick++ % 6 === 0) find();
      flicker.value = .93 + .05 * Math.sin(seconds * 2.1) * Math.sin(seconds * 5.3 + 1) + .02 * Math.sin(seconds * 23);
      lamps.forEach((l, i) => {
        cones.setMatrixAt(i, l.o.matrixWorld);
        l.at = (l.at || new THREE.Vector3()).set(0, l.h.y, l.h.z).applyMatrix4(l.o.matrixWorld); l.d = l.at.distanceTo(camera.position);
        halos.setMatrixAt(i, m.makeTranslation(l.at.x, l.at.y, l.at.z));
      });
      cones.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
      const far = (r) => Math.hypot(r.x - eye.x, r.z - eye.z) + 2.5 * Math.max(0, Math.abs(r.y - 1.6 - eye.y) - .9);
      let room = null, best = 5.5;
      for (const r of rooms) { const d = far(r) - (on && r.distanceTo(bulbs[lit].position) < .01 ? .5 : 0); if (d < best) { best = d; room = r; } }   // (the one that's lit stays lit until another is clearly nearer)
      // the list of rooms is made afresh all the time, so they're told apart by where they are
      if (room && !(on && room.distanceTo(bulbs[lit].position) < .01)) {
        const next = bulbs[1 - lit]; if (next.intensity < .2 || room.distanceTo(next.position) < .01) { next.position.copy(room); lit = 1 - lit; on = true; }
      } else on = !!room;
      bulbs.forEach((b, i) => { b.intensity += ((on && i === lit ? BULB : 0) - b.intensity) * .1; });
      const near = [...lamps].sort((a, b) => a.d - b.d);
      // each light fades out as its lamp drops out of the nearest few, so none is seen to jump from lamp to lamp
      const street = THREE.MathUtils.smoothstep(eye.y, -4.6, -2.7);   // (none of it reaches down into the subway)
      const share = (l, n) => l ? street * THREE.MathUtils.clamp(((near[n]?.d ?? Infinity) - l.d) / 10, 0, 1) * flicker.value : 0;
      pools.forEach((s, i) => { const l = near[i]; s.intensity = 88 * share(l, POOLS); if (l) { s.position.copy(l.at); s.target.position.copy(p.set(0, 0, l.h.z).applyMatrix4(l.o.matrixWorld)); } });
      throws.forEach((s, i) => { const l = near[i]; s.intensity = 20 * share(l, THROWS); if (l) { s.position.copy(l.at); s.target.position.copy(p.set(0, 1.2, l.h.z - 7).applyMatrix4(l.o.matrixWorld)); } });
      spills.forEach((s, i) => { const l = near[i]; s.intensity = 1.6 * share(l, SPILLS); if (l) s.position.copy(l.at); });
    },
  };
}
