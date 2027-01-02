// ---------- The player ----------
// Moves the character about the way World of Warcraft does. W runs ahead and S backs up slowly; A and D turn him, or strafe while the right button is
// held; Q and E strafe, his body turning to run that way. Right-drag turns him with the camera behind; left-drag swings the camera round him, and it
// stays where it was put, however he runs, until the right button (or both) turns him on the spot to go the way it looks. Both buttons run ahead, Num Lock keeps him running, Shift sprints until he's out of breath, / switches walking on and off, Space jumps and the wheel zooms, all the way in to look out of his eyes.
import * as THREE from './vendor/three.module.js';
import { createCharacter, covered, PHONE, FRONT, DRAWN } from './character.js';
import { gone, peek, dark, darkWell } from './models.js';
import { TALL } from './solid.js';
import { PIECES } from './walkup.js';
import { LOW_PIECES } from './shopflats.js';

const WALK = 2.3, RUN = 5.6, SPRINT = 8.6, BREATH = 5, REST = 4,   // seconds of sprinting, and to get his breath back
  BACKING = .65, TURN = Math.PI, RADIUS = .45,   // BACKING: how much slower he goes backwards
  JUMP = 5.454, GRAVITY = 15, CROUCH = .1, GRACE = .15, CLIMB = 2.1;   // (a jump is 1 m high, after a tenth of a second's crouch, and he scrambles up the last step's height. GRACE: how long after running off an edge he can still jump, and how long before landing it can be asked for)

const NEAREST = 1.4, EYES = 1.5;   // how near the camera comes before it goes in, and how high his eyes are
const FEEL = [.07, .14, .22, .31, .41, .52, .64, .78, .92];   // how far round to either side of the camera, as angles

const GHOST = .3;   // how much is left of the furniture at home when it's in the way of the camera, 0 to 1
const SOLID = { [PIECES.couch]: 1.2, [PIECES.tv]: 1.5, [PIECES.shelf]: 1.2, [PIECES.bed]: 1.2, [PIECES.dresser]: 1.35, ...Object.fromEntries(LOW_PIECES.map((n) => [n, 1.2])) };   // the furniture at home, and in the small shops, that stays solid while the camera is higher than this above the floor
const KITCHEN = [PIECES.counter, PIECES.fridge];   // only fades when it's right behind him, and not whenever his back is to its wall
const GROUND = 3;   // a room with its floor lower than this is on the ground floor
const LOWEST = -1.5, HIGHEST = 1.2, SKY = .6;   // how far the camera tilts, looking up and down. SKY: how far up it looks before he vanishes, out of the way
export function createPlayer(scene, camera, solids, keys) {
  const hide = new Float32Array(gone.value.length);
  const body = createCharacter(), { root, pose, setLook, cell } = body, at = { x: 0, z: 0 }, eye = new THREE.Vector3(), to = new THREE.Vector3(), eyeA = new THREE.Vector3(), eyeB = new THREE.Vector3(), slide = new THREE.Vector3(), jolt = new THREE.Vector3(), rel = new THREE.Vector3(), aside = { x: 0, z: 0 }, pivot = { x: 0, z: 0 };
  let foot = 0, y = 0, rise = 0, air = false, held = false, back = false, off = 0, flung = false, left = false, right = false, auto = false, lock = false, stroll = false, slash = false, breath = BREATH, spent = false, sprint = false, facing = 0, was = 0, wind = 0, heading = 0, speed = 0, late = 0, asked = 0, vx = 0, vz = 0, landed = false, side0 = 0, climbing = false, high0 = 1;
  const view = { yaw: 0, pitch: .16, far: 5, now: 5, first: false, into: 0, follow: true, snug: 0, goal: 5, wait: 0, open: 0 };   // snug: how far it's changed to suit tight places, 0 to 1. goal: how far back it's heading. wait: how long there's been room to go further
      // follow: keeping behind him. first: looking out of his eyes. into: how far the camera has got to there, 0 to 1
    // yaw: which side of the player the camera is on
  root.visible = false; scene.add(root, dark, darkWell);
  const unpeek = () => { peek.on.value.fill(0); peek.alone.value = peek.above.value = peek.walls.value = 0; dark.visible = darkWell.visible = false; };
  // facing: which way is ahead for him. off: how far his body is turned from that, to strafe. heading: where his body points, catching up with both
  // Which walls show at home, the same in every building:
  //   1. whatever is between the camera and the room he's in is cut away, always   2. the room's other walls stay, always
  //   3. from downstairs, the upper floor's far walls show while the camera faces the stairs, wherever he is, and otherwise nothing up there does
  //   4. on the stairs, from the first step, and upstairs, the upper floor always shows
  // The stairs themselves never fade. facesStairs: whether the camera faces them, going by the nearest part of them to him
  const facesStairs = (well, low, over) => {
    if (!well.steps) {   // where the steps are: the opening over them goes on past the first one
      const along = well.x1 - well.x0 < well.z1 - well.z0 ? 'z' : 'x', across = along === 'z' ? 'x' : 'z', mid = (well[across + '0'] + well[across + '1']) / 2, steps = { ...well };
      const flat = (v) => (along === 'z' ? solids.floor(mid, v, over.bottom) : solids.floor(v, mid, over.bottom)) < low.bottom + .1;
      let a = (well[along + '0'] + well[along + '1']) / 2, b = a;   // from the middle of the steps out to both ends
      while (a > well[along + '0'] && !flat(a - .1)) a -= .1;
      while (b < well[along + '1'] && !flat(b + .1)) b += .1;
      well.steps = Object.assign(steps, { [along + '0']: a, [along + '1']: b });
    }
    const s = well.steps, dx = THREE.MathUtils.clamp(at.x, s.x0, s.x1) - at.x, dz = THREE.MathUtils.clamp(at.z, s.z0, s.z1) - at.z;
    return -(dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw)) > Math.hypot(dx, dz) * (view.walls ? .6 : .7);   // (a little further round before it changes back, so that it can't waver)
  };
  // Getting the phone out: while he lifts it, the camera goes from wherever it is straight to the phone, in one move, until it's face on
  // and nearly fills the screen. What's on it is laid over its own screen there (see phone.js). He's in the way, so he fades out as it goes through him, all but the hand. Putting it away is the same move backwards.
  const CLOSE = .55, call = { on: false }, screen = new THREE.Vector3(), flat = new THREE.Quaternion();   // CLOSE: how many seconds it takes, there or back
  const hangUp = () => { call.on = false; cell.t = 0; body.fade(0); };
  const size = () => PHONE / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * innerHeight / tall();   // and how far from it the camera is for that
  const tall = () => Math.min(760, innerHeight - 64, (innerWidth - 60) * 760 / 395);   // how tall it ends up, in pixels
  // One steady speed all the way, but for the first and last moment. Steady to look at, that is: the phone gets bigger at an even rate, so the nearer it is, the less ground is covered
  const pace = (x, a = .1) => x < a ? x * x / (2 * a * (1 - a)) : x > 1 - a ? 1 - (1 - x) ** 2 / (2 * a * (1 - a)) : (x - a / 2) / (1 - a);
  const watch = () => {
    const c = camera.position, dx = c.x - at.x, dz = c.z - at.z, away = Math.hypot(dx, dz);
    const round = away > .4 ? turnTo(Math.atan2(dx, dz), heading + Math.PI) * THREE.MathUtils.smoothstep(cell.t, 0, CLOSE * .7) : 0;   // (from in front of him, it comes round behind on the way)
    c.set(at.x + dx * Math.cos(round) + dz * Math.sin(round), c.y, at.z + dz * Math.cos(round) - dx * Math.sin(round));
    root.updateMatrixWorld(true); cell.mesh.getWorldPosition(screen); cell.mesh.getWorldQuaternion(flat);
    to.set(0, 0, size() + FRONT).applyQuaternion(flat).add(screen);
    const near = size(), far = near + c.distanceTo(to); c.lerp(to, 1 - (far * (near / far) ** pace(cell.t / CLOSE) - near) / Math.max(.001, far - near));
    body.fade(1 - THREE.MathUtils.smoothstep(Math.hypot(c.x - at.x, c.z - at.z), .75, 1.7));
  };
  const aimAtPhone = () => {   // (it turns from what it was looking at, which is still in `to`, to the phone, and never loses sight of it)
    const e = THREE.MathUtils.smoothstep(cell.t, 0, CLOSE * .8);
    camera.up.lerp(eyeB.set(0, 1, 0).applyQuaternion(flat), e).normalize(); camera.lookAt(to.lerp(screen, e)); camera.up.set(0, 1, 0);
  };
  const turnBy = (a) => { facing += a; heading += a; view.yaw += a; };
  const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  return {
    root, setLook,
    get phoning() { return call.on; }, get reading() { return call.on && cell.t >= CLOSE; },   // reading: the camera has got to the phone
    front() {   // where the phone's front is on the screen: its corners from the top left clockwise, how tall it is there, and what his thumb hides of it
      camera.updateMatrixWorld(); const w = PHONE * .5 * 395 / 760, h = PHONE / 2;
      return { tall: tall(), thumb: () => covered(to.set(0, 0, size() + FRONT)), corners: [[-w, h], [w, h], [w, -h], [-w, -h]].map(([x, y]) => { to.set(x, y, FRONT).applyMatrix4(cell.mesh.matrixWorld).project(camera); return [(to.x + 1) / 2 * innerWidth, (1 - to.y) / 2 * innerHeight]; }) };
    },
    phone(v) {   // gets it out, if he has his feet on the ground and his hands free, or puts it away
      if (!v || call.on) return call.on = v;
      if (air || climbing) return false;
      call.on = true; auto = false; vx = vz = 0;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) cell.t = CLOSE; return true;
    },
    show(v) { root.visible = v; unpeek(); },
    get y() { return y; },
    place(x, z, height = 0, way = Math.PI) {   // way: which way he faces
      hangUp(); view.follow = true; gone.value.fill(0); Object.assign(at, { x, z }); high0 = height + 1; climbing = false; vx = vz = speed = rise = wind = late = asked = 0; facing = heading = was = way; off = 0; back = auto = air = stroll = spent = false; breath = BREATH; Object.assign(view, { yaw: way - Math.PI, pitch: .16, now: view.far }); landed = false; },
    mouse(l, r) {   // which buttons are down. The right one turns him to face the way the camera looks
      if (r && !right) {
        const by = turnTo(facing, view.yaw + Math.PI), c = Math.cos(by), s = Math.sin(by);
        facing += by; view.follow = true;
        if (!air) [vx, vz] = [vx * c + vz * s, vz * c - vx * s];   // on the spot: no skidding on the way he was going
      }
      if (left && !l && Math.abs(turnTo(view.yaw, facing + Math.PI)) < .12) view.follow = true;   // (a click that hardly moved it doesn't count)
      if (l && r) auto = false;
      left = l; right = r;
    },
    look(dx, dy) { if (call.on) return; if (right || view.first) turnBy(-dx * .005); else { view.yaw -= dx * .005; view.follow = false; } view.pitch = view.first ? THREE.MathUtils.clamp(view.pitch + dy * .004, -1.35, 1.35) : THREE.MathUtils.clamp(view.pitch + dy * .004, LOWEST, HIGHEST); },
    zoom(by) {
      if (call.on) return;
      if (view.first) { if (by > 0) { view.first = false; view.pitch = THREE.MathUtils.clamp(view.pitch, LOWEST, HIGHEST); } return; }
      view.far = Math.min(12, view.far * (1 + by * .001));
      if (view.far < NEAREST) { view.far = NEAREST; view.first = view.follow = true; facing = view.yaw + Math.PI; }   // he turns to face the way it was looking
    },
    // stands still to be looked at in the character creator, and goes back to how he was after
    sit(v) {
      hangUp(); root.visible = true; unpeek();
      vx = vz = speed = rise = wind = off = late = asked = 0; gone.value.fill(0); air = auto = false; y = solids.floor(at.x, at.z, y);
      if (!v) { camera.clearViewOffset(); heading = was = facing; view.yaw = facing + Math.PI; view.follow = true; view.now = Math.min(view.far, 2.4); return; }
      // the camera goes on whichever side of him is clear, from the street if it can
      side0 = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI].find((a) => solids.clear(eye.set(at.x, y + 1.3, at.z), to.set(at.x + Math.sin(a) * 3.4, y + 1.3, at.z + Math.cos(a) * 3.4)) === 1) ?? 0;
      view.near = 3; view.high = 1;
    },
    portrait(dt, spin, close, right, below) {   // spin: how far he's turned from facing the camera. right, below: how far to move him over on the screen, in pixels
      const ease = 1 - Math.exp(-6 * dt);
      view.near += ((close ? 1.4 : 3) - view.near) * ease; view.high += ((close ? 1.53 : 1) - view.high) * ease;
      root.position.set(at.x, y, at.z); root.rotation.y = side0 + spin; pose(dt, 0, 0, false, false, 0, false, 0, true);
      camera.position.set(at.x + Math.sin(side0) * view.near, y + view.high + .08, at.z + Math.cos(side0) * view.near); camera.lookAt(at.x, y + view.high, at.z);
      camera.setViewOffset(innerWidth, innerHeight, right, below, innerWidth, innerHeight);
      return at;
    },
    frame(dt) {
      const k = (...codes) => !call.on && codes.some((c) => keys.has(c)) ? 1 : 0;   // (he stands still with the phone out)
      cell.t = call.on ? Math.min(CLOSE, cell.t + dt) : Math.max(0, cell.t - dt);
      const w = k('KeyW', 'ArrowUp'), s = k('KeyS', 'ArrowDown'), turn = k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight');
      if (k('NumLock') && !lock) auto = !auto; else if (w || s) auto = false;
      lock = !!k('NumLock');
      const ahead = (w || auto || left && right && !call.on ? 1 : 0) - s, side = THREE.MathUtils.clamp(k('KeyE') - k('KeyQ') - (right ? turn : 0), -1, 1), any = Math.hypot(ahead, side);
      if (!right) turnBy(turn * TURN * dt);
      const slow = k('Slash', 'NumpadDivide'), shift = k('ShiftLeft', 'ShiftRight');
      if (slow && !slash) stroll = !stroll;
      slash = !!slow;
      // out of breath, he has to rest, and Shift has to be pressed again
      sprint = !!shift && !spent && any > 0 && ahead >= 0;
      breath = sprint ? breath - dt : Math.min(BREATH, breath + dt * BREATH / REST);
      if (breath <= 0) spent = true; else if (spent && breath === BREATH && !shift) spent = false;
      const top = any ? (air || stroll && !sprint ? WALK : sprint ? SPRINT : RUN) * (ahead < 0 ? BACKING : 1) / any : 0, sin = Math.sin(facing), cos = Math.cos(facing);
      const grip = air && flung ? 0 : 1 - Math.exp(-(any ? 9 : 12) * dt);   // a running jump carries on the way it was going
      vx += ((sin * ahead - cos * side) * top - vx) * grip; vz += ((cos * ahead + sin * side) * top - vz) * grip;
      if (!landed) { y = high0; solids.push(at, y, RADIUS, undefined, .6); y = solids.floor(at.x, at.z, y); }
      const x0 = at.x, z0 = at.z, y0 = y;
      // a ladder: walking into it goes up it, backing away goes down, and jumping lets go
      const rungs = solids.ladder(at.x, at.z, y), jumped = keys.has('Space') && !held, into = rungs ? ((sin * ahead - cos * side) * rungs.inX + (cos * ahead + sin * side) * rungs.inZ) / Math.max(1, any) : 0;
      if (climbing && jumped && rungs) { climbing = false; air = flung = true; rise = 2.5; vx = -rungs.inX * 2; vz = -rungs.inZ * 2; }
      else climbing = !!rungs && (climbing || (!air || rise < 1) && (y < rungs.top - .05 ? into > .85 : into < -.85));   // (from the top, stepping off backwards or forwards goes down it)
      if (climbing) {
        const { l, u, v, inX, inZ, top: end } = rungs, foot = solids.floor(at.x, at.z, y), up = into > .3 ? 1 : into < -.3 ? -1 : 0, ease = 1 - Math.exp(-12 * dt);
        y = Math.min(end, y + up * CLIMB * dt); vx = vz = rise = wind = 0; air = false;
        if (up < 0 && y <= foot) { y = foot; climbing = false; }
        at.x -= u * l.c * ease; at.z += u * l.s * ease;   // to the middle of it
        if (up >= 0 && y >= end - .01) { at.x += inX * 1.7 * dt; at.z += inZ * 1.7 * dt; } else { at.x += inX * (v - .32) * ease; at.z += inZ * (v - .32) * ease; }   // over the top, or in reach of the rungs
      }
      // what his feet are on: he's drawn a little behind it as he runs upstairs, and the next step mustn't stop him for that
      const on = air || climbing ? y : Math.max(y, Math.min(foot, y + .6));
      at.x += vx * dt; at.z += vz * dt; solids.push(at, air || climbing ? y : Math.max(on, solids.floor(at.x, at.z, on)), RADIUS);
      // nothing can squeeze him through a wall
      if (!climbing && solids.clear(eyeA.set(x0, y + 1, z0), eyeB.set(at.x, y + 1, at.z), .02, true) < 1) { at.x = x0; at.z = z0; vx = vz = 0; }
      const went = dt > 0 ? Math.hypot(at.x - x0, at.z - z0) / dt : 0;   // against a wall, the legs only go as fast as the body
      speed += (went - speed) * (1 - Math.exp(-14 * dt));
      const jump = keys.has('Space') && !call.on, ground = climbing ? y : solids.floor(at.x, at.z, air ? y : on);
      foot = ground;
      asked = climbing ? 0 : jump && !held ? GRACE : Math.max(0, asked - dt); late = climbing ? 0 : Math.max(0, late - dt);
      if (!air && y > ground + .4) { air = true; flung = true; rise = wind ? JUMP : 0; late = wind ? 0 : GRACE; wind = 0; }   // off an edge: if he was crouching to jump, he jumps now
      if (!air && !climbing && asked && !wind) { wind = CROUCH; asked = 0; }
      else if (air && late && asked) { rise = JUMP; late = asked = 0; }
      else if (wind && (wind = Math.max(0, wind - dt)) === 0) { air = true; rise = JUMP; flung = Math.hypot(vx, vz) > 1; }
      held = jump;
      if (air) { const above = y >= ground; rise -= GRAVITY * dt; y += rise * dt;
        const over = solids.ceiling(at.x, at.z, y) - TALL; if (y > over) { y = over; rise = Math.min(0, rise); }
        if (rise < 0 && y <= ground) { air = false; if (above) y = ground; } }   // (or he caught an edge, and goes up onto it like a step)
      else y += (ground - y) * (1 - Math.exp(-16 * dt));   // up and down steps

      if (!air) { back = ahead < 0; off = any ? (back ? Math.PI : 0) - Math.atan2(side, ahead) : 0; }
      if (climbing) off = turnTo(facing, Math.atan2(rungs.inX, rungs.inZ));
      heading += turnTo(heading, facing + off) * (1 - Math.exp(-12 * dt));
      if (view.follow) view.yaw += turnTo(view.yaw, facing + Math.PI) * (1 - Math.exp(-7 * dt));
      const turning = dt > 0 ? turnTo(was, heading) / dt : 0;
      was = heading;
      root.position.set(at.x, y, at.z); root.rotation.y = heading;
      pose(dt, Math.max(speed, Math.min(1, Math.abs(turning) * .3)), turning, air, back, rise, wind > 0, climbing ? 0 : turnTo(heading, facing), false, climbing, y - y0);

      const ease = (rate) => landed ? 1 - Math.exp(-rate * dt) : 1;
      const under = foot < -.9 && y < .5 && solids.tight(at.x, at.z, foot);   // on the stairs of the subway, or over them in the middle of a jump
      view.snug += ((under || solids.tight(at.x, at.z, y) ? 1 : 0) - view.snug) * ease(4);
      const snug = view.snug, high = 1.25 + .3 * snug;
      // How far back the camera can go, at this pitch, before something's in the way. It swings under him just as it does over him, but no lower
      // than the ground: the further down it's turned, the nearer it slides to his feet, looking up from there. len: how far away `to` is
      let len = view.far;
      const home = solids.home(at.x, at.z, y);   // at home the camera goes through every wall, and they're cut away for it (see `peek` in models.js)
      const well = home && home.rooms.well, low = home && home.rooms[0], over = home && home.rooms[1];
      const stairs = well && y < low.bottom + 1.2 && !(at.x > well.x0 && at.x < well.x1 && at.z > well.z0 && at.z < well.z1);   // the stairs never fade, so from downstairs it looks over them
      const reach = (pitch, yaw = view.yaw) => {
        const cp = Math.cos(pitch), sp = Math.sin(pitch); len = sp < 0 ? Math.min(view.far, Math.max(.3, eye.y - y - .3) / -sp) : view.far;
        to.set(eye.x + Math.sin(yaw) * cp * len, eye.y + sp * len, eye.z + Math.cos(yaw) * cp * len);
        const free = home ? 1 : solids.clear(eye, to); return free < 1 ? free * len : view.far;
      };
      // What it looks at and turns round: over his shoulders, and in a tight place higher up and out from the walls, towards the middle.
      // It goes up and down smoothly, so that stairs don't shake it
      Object.assign(aside, { x: at.x, z: at.z });
      if (snug > .01) solids.push(aside, air && under ? Math.min(y, foot + .4) : y, .85, undefined, undefined, true);
      const ax = aside.x - at.x, az = aside.z - at.z, most = Math.min(1, .35 / Math.max(.001, Math.hypot(ax, az))) * snug;
      pivot.x += (ax * most - pivot.x) * ease(5); pivot.z += (az * most - pivot.z) * ease(5);
      eye.x += (at.x + pivot.x - eye.x) * ease(14); eye.z += (at.z + pivot.z - eye.z) * ease(14);
      view.from = air && under ? Math.min(view.from, y, foot + .4) : y;   // (under a low ceiling it doesn't go up with him when he jumps, but down along the stairs)
      eye.y += (view.from + high - eye.y) * ease(air ? 14 : 14 - 7 * snug);
      // with his back to a wall, it looks over him from higher up instead
      const enough = 1.5 + .3 * snug;
      let tilt = 0, best = reach(view.pitch);
      if (best < enough && !view.first && view.pitch > -.2) for (const more of [.35, .7, 1.05]) { const p = Math.min(1.35, view.pitch + more), far = reach(p); if (far > best + .1) { best = far; tilt = p - view.pitch; } if (best >= enough) break; }
      // on the stairs of the subway it follows their slope: it looks down on him from higher up on the way down, and up at him from lower down on the way up, where the ceiling slopes down behind him
      const below = under && !view.first, step = (far) => solids.floor(at.x - Math.sin(view.yaw) * far, at.z - Math.cos(view.yaw) * far, foot, 1) - foot;   // how much higher the ground is that far ahead of him
      const stair = (d) => Math.abs(d) > .3 && Math.abs(d) < .85;   // (anything more than stairs get in .9 m is a turnstile)
      const rises = step(.9), climb = below && (rises > 0 && stair(rises) || (!air || view.climb) && step(-1.3) < -.3), down = below && !climb && (rises < 0 && stair(rises) || !air && step(1.5) < -.3);
      view.climb = climb;
      if (climb) tilt = Math.min(0, -.42 - view.pitch); else if (down && view.pitch > -.2 && view.pitch < .38) tilt = Math.max(tilt, .38 - view.pitch);
      if (stairs && !view.first && view.pitch > -.2) for (let p = view.pitch; p < 1.45; p += .07) { reach(p); if (solids.clear(eyeA.copy(eye).setY(eye.y - .45), to, .1, false, PIECES.crate) === 1) break; tilt = Math.min(1.45, p + .07) - view.pitch; }
      { const by = (tilt - (view.tilt || 0)) * ease(climb ? 9 : below ? 4 : 7 - 5.7 * snug), most = landed && well ? 2.4 * dt : 9; view.tilt = (view.tilt || 0) + THREE.MathUtils.clamp(by, -most, most); }   // (in a house it never swings up in a hurry)
      // It comes in quickly and goes out slowly, once there's been room for a moment. It feels for walls on both sides too, to come in little by
      // little as it gets round to them, and takes no notice of small differences. It only ever moves at once to stay out of a wall
      let want = view.far;
      for (const a of FEEL) for (const side of [-a, a]) want = Math.min(want, reach(view.pitch + view.tilt, view.yaw + side) + a * 4.5);
      const room = reach(view.pitch + view.tilt); want = Math.min(want, room);
      view.wait = want > view.now + .15 ? view.wait + dt : 0;
      if (!landed || Math.abs(want - view.goal) > .05 + .2 * snug || want >= view.far) view.goal = want;
      const go = view.goal - view.now;
      if (!landed) view.now = want;
      else if (go < 0) view.now += go * ease(20);
      else if (view.wait >= .3 * snug) view.now += Math.min(go * ease(3.5 - 1.5 * snug), (5 - 3 * snug) * dt);
      view.now = Math.min(room, view.now);
      reach(view.pitch + view.tilt);
      camera.position.lerpVectors(eye, to, Math.min(1, view.now / len));
      // From the ground floor nothing upstairs is there at all, and the camera can go up as far as it likes. A house with its stairs in it is all one room:
      // as soon as he steps onto them the upper floor comes into view, from the bottom up. opened: how far, 0 to 1
      // (or stands at the foot of them, facing up)
      const middle = well && (low.top + over.bottom) / 2, climbs = well && (eye.y >= middle || y > low.bottom + .1 && !air && at.x > well.x0 && at.x < well.x1 && at.z > well.z0 && at.z < well.z1 || air && view.open > 0 && !stairs) ? 1 : 0;
      view.open = !well ? 0 : !landed ? climbs : climbs ? Math.min(1, view.open + dt / .7) : Math.max(0, view.open - dt / .7);
      const part = (a, b) => THREE.MathUtils.smoothstep(view.open, a, b), opened = part(0, 1);
      const inside = !home ? home : well ? { ...low, top: opened ? over.bottom + .02 + (over.top - over.bottom - .02) * opened : low.top } : home.rooms[home.room];
      if (home) {   // only the floors and the ceilings keep it in
        let least = inside.bottom + .25, top = well ? Math.max(over.top - .3, eye.y + (eye.y < middle ? 12 : 12 * (1 - THREE.MathUtils.smoothstep(eye.y, middle, middle + .8)))) : inside.bottom < GROUND ? Infinity : inside.top - .3;
        if (well) {
          const across = well.x1 - well.x0 < well.z1 - well.z0, px = (well.x0 + well.x1) / 2, pz = (well.z0 + well.z1) / 2, c = camera.position;
          // on the stairs, and at the foot and the top of them, it comes in closer, inside the walls if it can
          const beside = across ? Math.max(well.x0 - eye.x, eye.x - well.x1) : Math.max(well.z0 - eye.z, eye.z - well.z1);
          const behind = stairs ? 1 - THREE.MathUtils.smoothstep(across ? Math.max(well.z0 - eye.z, eye.z - well.z1) : Math.max(well.x0 - eye.x, eye.x - well.x1), .3, 1) : 1;   // (but not downstairs, round the back of them)
          const on = behind * Math.max(THREE.MathUtils.smoothstep(Math.min(y - low.bottom, over.bottom - y), .1, 1), 1 - THREE.MathUtils.smoothstep(beside, -.4, .6)), ox = c.x - eye.x, oz = c.z - eye.z, flat = Math.hypot(ox, oz);
          if (on && flat > 2.4) { const fits = Math.min(ox > 0 ? (inside.x1 - .2 - eye.x) / ox : ox < 0 ? (inside.x0 + .2 - eye.x) / ox : 1, oz > 0 ? (inside.z1 - .2 - eye.z) / oz : oz < 0 ? (inside.z0 + .2 - eye.z) / oz : 1); c.lerp(eye, on * (1 - Math.min(1, Math.max(2.4 / flat, fits)))); }
          if (!stairs && (across ? c.x > well.x0 && c.x < well.x1 : c.z > well.z0 && c.z < well.z1)) {   // up and down the stairs it follows him through the open space over them, always looking at him over the steps
            for (let i = 2; i <= 10; i++) { const s = i / 10, ground = solids.floor(across ? px : eye.x + (c.x - eye.x) * s, across ? eye.z + (c.z - eye.z) * s : pz, over.bottom, .1); if (ground > y + .1 && (across ? eye.z + (c.z - eye.z) * s > inside.z0 && eye.z + (c.z - eye.z) * s < inside.z1 - .3 : eye.x + (c.x - eye.x) * s > inside.x0 && eye.x + (c.x - eye.x) * s < inside.x1 - .3)) least = Math.max(least, eye.y + (ground + .4 - eye.y) / s); }
          } else if (eye.y >= middle) least = over.bottom + .25;
        }
        const want = THREE.MathUtils.clamp(camera.position.y, least, Math.max(least, top)) - camera.position.y;
        view.lift = !landed || !well ? want : (view.lift || 0) + (want - (view.lift || 0)) * ease(9); camera.position.y += view.lift;
      } else view.lift = 0;
      eyeA.copy(camera.position);
      if (!home) solids.push(camera.position, camera.position.y - .35, .4, 0, .7, true);   // slides round fences and up over steps, gently
      if (!home) camera.position.y = Math.max(camera.position.y, solids.floor(camera.position.x, camera.position.z, camera.position.y, undefined, true) + .25);
      camera.position.sub(eyeA); if (view.pitch < 0) camera.position.multiplyScalar(Math.min(1, Math.hypot(eyeA.x - eye.x, eyeA.z - eye.z) / 1.5));   // (at his feet there's always room)
      slide.lerp(camera.position, landed ? 1 - Math.exp(-8 * dt) : 1); camera.position.copy(eyeA).add(slide);
      const free = home ? 1 : solids.clear(eye, camera.position, .2); if (free < 1) camera.position.lerpVectors(eye, to.copy(camera.position), free);
      // Climbing out of the window at home, the walls count again all of a sudden: for a moment, any jump that makes is taken up and let go gently
      rel.copy(camera.position).sub(eye);
      if (!landed) { jolt.set(0, 0, 0); view.leaving = 0; } else view.leaving = !home && view.home || !!home && view.home === false ? 1.5 : Math.max(0, (view.leaving || 0) - dt);
      if (view.leaving && eyeB.subVectors(rel, view.rel).length() > .1) jolt.sub(eyeB);
      (view.rel ||= new THREE.Vector3()).copy(rel); view.home = !!home;
      jolt.multiplyScalar(Math.exp(-4 * dt)); camera.position.add(jolt);
      view.into = view.first && view.into > .99 ? 1 : view.into + ((view.first ? 1 : 0) - view.into) * (1 - Math.exp(-12 * dt));
      if (view.into > .001) camera.position.lerp(to.set(at.x, eye.y + EYES - high, at.z), view.into);
      if (cell.t) watch(); else body.fade(0);
      view.sky = !view.first && -view.pitch > (view.sky ? SKY - .06 : SKY);
      root.visible = cell.t > 0 || camera.position.distanceTo(eye) > .7 && !view.sky;   // (or it'd be inside his head)
      if (home) (well ? [inside] : home.rooms).forEach((b, i) => { peek.lo.value[i].set(b.x0, b.bottom - .02, b.z0); peek.hi.value[i].set(b.x1, b.top + .04, b.z1); });
      if (home) { const cut = home.rooms.corner; peek.joined.value = home.rooms.joined ? 1 : 0; if (cut) peek.corner.value.set(cut.x, cut.z, cut.far); else peek.corner.value.set(0, 0, 1e6); }
      for (let i = 0; i < 2; i++) { const v = home && (home.rooms.joined || (well ? 0 : home.room) === i) ? 1 : 0, was = peek.on.value[i]; peek.on.value[i] = !home ? 0 : Math.abs(v - was) < .02 ? v : was + (v - was) * ease(14); }
      // the upper floor itself is only there while it isn't between the two of them: not with him still under it and the camera over it, out in the room
      if (well) { const c = camera.position, beside = Math.max(well.x0 - c.x, c.x - well.x1, well.z0 - c.z, c.z - well.z1) > 0, there = opened > 0 && !(eye.y < middle && beside && c.y > low.top - .5) ? 1 : 0; view.slab = !landed ? there : THREE.MathUtils.clamp((view.slab || 0) + (there ? 1 : -1) * dt / .3, 0, 1); }
      peek.above.value = well ? peek.on.value[0] : 0; if (well) { peek.wellLo.value.set(Math.max(low.x0, well.x0 - .5), inside.top + .04, Math.max(low.z0, well.z0 - .5)); peek.wellHi.value.set(Math.min(low.x1, well.x1 + .5), Math.max(inside.top + .05, over.bottom + 1.6), Math.min(low.z1, well.z1 + .5)); peek.slab.value.set(low.top + .005, over.bottom + .03, view.slab); }
      if (well) { const there = (view.open > 0 || facesStairs(well, low, over)) && camera.position.y > low.top ? 1 : 0; peek.top.value = over.top; view.walls = !landed ? there : THREE.MathUtils.clamp((view.walls || 0) + (there ? 1 : -1) * dt / .3, 0, 1); }
      peek.walls.value = well ? view.walls * peek.above.value : 0;
      darkWell.visible = peek.above.value > .01;
      const { x: cx, y: cy, z: cz } = camera.position, cut = home && home.rooms.corner, shut = home && (cut && cx * cut.x + cz * cut.z > cut.far || (home.rooms.joined ? home.rooms : [inside]).every((b) => cy > b.top || cx < b.x0 || cx > b.x1 || cz < b.z0 || cz > b.z1)) ? 1 : 0; peek.alone.value = !home ? 0 : Math.abs(shut - peek.alone.value) < .01 ? shut : peek.alone.value + (shut - peek.alone.value) * ease(12); dark.visible = peek.alone.value > 0;
      // furniture between the two of them fades away, but at home only to a ghost of itself
      // (most of it is too low to be in the way, unless the camera is right down there with it)
      const storey = home && home.rooms[home.room], up = home ? camera.position.y - storey.bottom : 0, fades = (n) => { hide[n] = n === PIECES.leaves || !home ? 1 : up > SOLID[n] ? 0 : 1 - GHOST; };
      hide.fill(0); solids.between(eye, camera.position, .2, fades); if (home) for (const b of home.rooms.joined ? home.rooms : [storey]) solids.against(b, camera.position, (n) => { if (!KITCHEN.includes(n)) fades(n); });
      if (well) { hide[PIECES.crate] = 0; hide[PIECES.awning] = 1; }   // (the stairs in a house never do, and the awning over its door always does)
      for (let n = 0; n < hide.length; n++) gone.value[n] += (hide[n] - gone.value[n]) * (1 - Math.exp(-16 * dt));
      const own = Math.max(view.into, THREE.MathUtils.smoothstep(-view.pitch, .1, SKY)), p = view.pitch + view.tilt * (1 - own);   // where to look: at him, or from his eyes or his feet, just the way it's pointed
      camera.lookAt(to.set(-Math.sin(view.yaw) * Math.cos(p), -Math.sin(p), -Math.cos(view.yaw) * Math.cos(p)).multiplyScalar(3).add(camera.position).lerp(eye, 1 - own)); landed = true;
      if (cell.t) aimAtPhone();
      return at;
    },
  };
}
