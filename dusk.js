// ---------- Dusk ----------
// The city's only time of day. A low orange sun under a violet sky, never moving, but never still either: clouds drift over, and as they
// cross the sun its light sinks and swells. The windows that come on and go off are in models.js (objMat).
import * as THREE from 'three';

const FOG = 0x4a3478;
export const SUN_DIR = new THREE.Vector3(-.62, .5, .72).normalize();   // low in the south-west, so shadows run long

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
      time.value = seconds; sky.position.copy(camera.position);
      // a cloud crossing the sun: slow and uneven, because the three waves never line up twice the same way
      const wave = Math.sin(seconds * .19) + Math.sin(seconds * .083 + 1.7) + .5 * Math.sin(seconds * .41 + .6), open = THREE.MathUtils.smoothstep(wave, -1.5, 1.1);
      sun.intensity = 0.9 + 2.0 * open; sun.color.lerpColors(dim, clear, open); fill.intensity = 2.15 - .3 * open;
    },
  };
}
