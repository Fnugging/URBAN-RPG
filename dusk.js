// ---------- Dusk ----------
// The city's only time of day. A low orange sun under a violet sky, always setting, but never still: it sways a little from side to side,
// so that long shadows creep across the fronts of the houses, and clouds drift over, dimming it and trailing their own shadows down the street. The windows that come on and go off are in models.js (objMat).
import * as THREE from './vendor/three.module.js';

const FOG = 0x4a3478;
export const hour = { night: true };   // whether the shops have shut. Dusk counts as night: for when there's a day as well (shutters.js goes by it)
export const SUN_DIR = new THREE.Vector3();   // towards the sun: low in the south-west, raking along the fronts of houses that face south
function moveSun(seconds) {
  const round = -1.0 + .2 * Math.sin(seconds * .052), up = .47 + .05 * Math.sin(seconds * .037 + 1);   // radians
  SUN_DIR.set(Math.sin(round) * Math.cos(up), Math.sin(up), Math.cos(round) * Math.cos(up));
}
moveSun(0);

// Makes a material catch the shadows of drifting clouds: hard-edged patches where the sun, and only the sun, is dimmed.
const drift = { value: 0 }, toSun = { value: SUN_DIR };
export function cloudShadows(material) {
  const before = material.onBeforeCompile, sunlight = 'getDirectionalLightInfo( directionalLight, directLight );';
  material.onBeforeCompile = (s, r) => {
    before.call(material, s, r); Object.assign(s.uniforms, { drift, toSun });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float drift; uniform vec3 toSun;
      float cloudHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float cloudNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(cloudHash(i), cloudHash(i + vec2(1, 0)), f.x), mix(cloudHash(i + vec2(0, 1)), cloudHash(i + vec2(1, 1)), f.x), f.y); }
      float cloudLight(vec3 at) {
        vec3 side = normalize(cross(toSun, vec3(0., 1., 0.))), top = cross(side, toSun);
        vec2 p = vec2(dot(at, side), dot(at, top)) * vec2(.11, .17) + vec2(drift * .06, drift * .012);
        return mix(.22, 1., smoothstep(.34, .38, cloudNoise(p) * .7 + cloudNoise(p * 2.3 + 5.) * .3));
      }`).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(sunlight,
      sunlight + '\n directLight.color *= cloudLight((vec4(-vViewPosition, 0.) * viewMatrix).xyz + cameraPosition);'));
  };
  material.customProgramCacheKey = () => 'clouds' + material.id;
}

export function createDusk(scene, sun) {
  const fill = new THREE.HemisphereLight(0x8478f0, 0x6a3c70, 1.5);
  scene.fog = new THREE.Fog(FOG, 160, 800); scene.background = null; scene.add(fill);
  const time = { value: 0 }, sunset = { value: new THREE.Vector2(SUN_DIR.x, SUN_DIR.z).normalize() };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { time, sunset },
    vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform float time; uniform vec2 sunset; varying vec3 dir;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float puffs(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 3.) * .17; }
      vec3 rgb(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }
      void main() {
        vec3 d = normalize(dir); float up = max(d.y, 0.), near = dot(normalize(d.xz + 1e-5), sunset) * .5 + .5;
        vec3 low = mix(rgb(176., 74., 132.), rgb(250., 134., 74.), near * near);
        vec3 c = mix(low, rgb(118., 54., 142.), smoothstep(0., .14 + near * .08, up));
        c = mix(c, rgb(58., 42., 128.), smoothstep(.1, .36, up)); c = mix(c, rgb(20., 24., 78.), smoothstep(.3, .85, up));
        vec2 grid = d.xz / (up + .4) * 34.; vec2 cell = floor(grid); float star = hash(cell);   // a few stars, twinkling
        c += step(.965, star) * smoothstep(.16, .04, length(fract(grid) - .5)) * smoothstep(.2, .45, up) * (.55 + .35 * sin(time * (1. + star * 3.) + star * 900.));
        // flat, hard-edged clouds, lit from below
        vec2 at = d.xz / (up + .16) * vec2(.9, 1.5) + vec2(time * .012, time * .004);
        float n = puffs(at), under = puffs(at + sunset * .12), here = smoothstep(.02, .1, up);
        vec3 body = mix(rgb(92., 46., 124.), rgb(38., 32., 100.), smoothstep(.1, .6, up)), rim = mix(rgb(240., 116., 104.), rgb(140., 70., 158.), smoothstep(.08, .55, up));
        float cloud = smoothstep(.535, .55, n) * here;
        c = mix(c, mix(rim, body, smoothstep(.0, .012, under - .56)), cloud * .9);
        c = mix(rgb(74., 52., 120.), c, smoothstep(0., .035, d.y));   // down into the haze
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const clear = new THREE.Color(0xff9a4d), dim = new THREE.Color(0xe0607e);
  return {
    time,
    frame(seconds, camera) {
      moveSun(seconds); sunset.value.set(SUN_DIR.x, SUN_DIR.z).normalize();
      time.value = drift.value = seconds; sky.position.copy(camera.position);
      // a cloud crossing the sun: slow and uneven, because the three waves never line up twice the same way
      const wave = Math.sin(seconds * .19) + Math.sin(seconds * .083 + 1.7) + .5 * Math.sin(seconds * .41 + .6), open = THREE.MathUtils.smoothstep(wave, -1.5, 1.1);
      sun.intensity = 4.2 + 1.8 * open; sun.color.lerpColors(dim, clear, open); fill.intensity = 1.5 - .2 * open;
    },
  };
}
