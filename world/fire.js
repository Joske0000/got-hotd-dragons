// Dragon fire and what it leaves behind: a jet that reaches far beyond the plume of the dragon model, grass that
// catches fire and passes it on with the wind, trees that burn down, sparks, smoke, and black ground that glows for a
// while. In the snow the heat first melts what lies on the ground and on the trees: steam, mud and puddles.
// Buildings on fire are in blaze.js.
// Which plants there are comes from plantlife.js; how the ground, grass and leaves look when burnt is in their shaders.
import { createBlaze } from './blaze.js';
import { shipsOf, wreck } from '../kings-landing/shared/afloat.js';
import { plantlifeOf } from '../kings-landing/shared/plantlife.js';
import { ruinsOf } from '../kings-landing/shared/ruin.js';
import { windOf } from '../kings-landing/shared/wind.js';

const JET = 900; // puffs of the jet
const FLAMES = 4400;
const PUFFS = 900; // of smoke and steam
const SPARKS = 900;
const TICK = 0.1; // seconds between two steps of the fire
const CELLS = 850; // squares of grass on fire at once
const TREES = 170; // trees on fire at once
const WIND = [0.93, -0.37];

const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }`;

function sprites(THREE, count, attributes, low, material) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, low, 0, 0.5, low, 0, 0.5, low + 1, 0, -0.5, low + 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const data = {};
  for (const name of attributes) {
    data[name] = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, data[name]);
  }
  g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, data, g };
}

/**
 * `onSunk(x, z, length)`: a ship is gone, and with it what one could stand on. `buildings()` returns what ruins.js has
 * made, or nothing.
 */
export function createFire(THREE, scene, { woodland = null, onSunk = null, buildings = () => null, ice = () => null } = {}) {
  const life = plantlifeOf(THREE);
  const { burn } = windOf(THREE);
  const group = new THREE.Group();
  group.name = 'fire';
  scene.add(group);
  const time = { value: 0 };
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const glowing = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

  // ---------- The jet ----------
  const jet = sprites(THREE, JET, ['at', 'look'], -0.5, new THREE.ShaderMaterial({
    ...glowing,
    uniforms: { time },
    vertexShader: `
      attribute vec4 at; // place, size
      attribute vec4 look; // age 0..1, seed, spread on the ground, soot
      varying vec2 vAt;
      varying vec4 vLook;
      varying float vNear;
      void main() {
        vAt = position.xy * 2.0;
        vLook = look;
        vec4 mv = viewMatrix * vec4(at.xyz, 1.0);
        vNear = smoothstep(at.w * 0.4, at.w * 1.6, -mv.z);
        float a = look.y * 6.2831 + look.x * (look.y - 0.5) * 3.5;
        mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * at.w;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 vAt;
      varying vec4 vLook;
      varying float vNear;
      ${NOISE}
      void main() {
        float age = vLook.x;
        float r = length(vAt);
        if (r > 1.0) discard;
        vec2 q = vAt * 1.6 + vLook.y * 41.0;
        q += (vec2(noise(q * 1.4 + time * 0.9), noise(q * 1.4 + 9.0 - time * 0.8)) - 0.5) * 0.9;
        float n = 0.46 * noise(q + time * 1.2) + 0.3 * noise(q * 2.6 - time * 1.8) + 0.24 * noise(q * 6.3 + time * 2.5);
        float body = 1.0 - r - (n - 0.42) * 1.25;
        float mask = smoothstep(0.02, mix(0.4, 0.95, 1.0 - smoothstep(0.08, 0.34, age)), body) * smoothstep(1.0, 0.6, r);
        float fade = smoothstep(-0.004, 0.004, age) * (1.0 - smoothstep(0.6, 1.0, age)) * vNear;
        float soot = vLook.w * smoothstep(0.35, 0.7, age);
        float heat = clamp((1.02 - age * 0.92) * (0.3 + 0.95 * body) + (n - 0.5) * 1.15, 0.0, 1.0) * (1.0 - 0.92 * soot);
        // Near the mouth it is one stream and not a row of balls: streaks that run through all puffs alike.
        float young = 1.0 - smoothstep(0.08, 0.34, age);
        heat = mix(heat, clamp(0.02 + 1.35 * n * n + 0.32 * (1.0 - r), 0.0, 1.0) * (1.0 - 0.9 * soot), young);
        vec3 color = vec3(0.05, 0.012, 0.004) + vec3(0.8, 0.085, 0.005) * smoothstep(0.05, 0.42, heat);
        color += vec3(0.42, 0.27, 0.02) * smoothstep(0.32, 0.66, heat);
        color += vec3(0.3, 0.42, 0.16) * smoothstep(0.62, 0.95, heat);
        color += vec3(0.02, 0.012, 0.01) * soot;
        float a = mask * fade;
        if (a < 0.004) discard;
        gl_FragColor = vec4(color * a, a * mix(0.86, 0.72, soot));
        #include <colorspace_fragment>
      }`,
  }));
  jet.mesh.renderOrder = 7;
  const puffs = Array.from({ length: JET }, () => ({ age: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, grow: 1, seed: 0, soot: 0, hit: false, under: false }));

  // ---------- Flames that stand on the ground and in trees ----------
  const flames = sprites(THREE, FLAMES, ['at', 'look'], 0, new THREE.ShaderMaterial({
    ...glowing,
    uniforms: { time },
    vertexShader: `
      attribute vec4 at; // foot, height
      attribute vec4 look; // seed, strength, width, how far it shines through what it stands on
      uniform float time;
      varying vec2 vAt;
      varying vec3 vLook;
      void main() {
        vec3 foot = at.xyz;
        vec3 toEye = cameraPosition - foot;
        vec3 side = normalize(vec3(toEye.z, 0.0, -toEye.x) + 0.0001);
        // Seen from above a flame leans back, so it never becomes a line.
        vec3 up = normalize(vec3(0.0, 1.0, 0.0) + vec3(${WIND[0]}, 0.0, ${WIND[1]}) * 0.32 - normalize(toEye) * 0.35 * smoothstep(0.4, 1.0, normalize(toEye).y));
        float flick = 0.85 + 0.15 * sin(time * 9.0 + look.x * 60.0) + 0.1 * sin(time * 17.0 + look.x * 90.0);
        vAt = vec2(position.x * 2.0, position.y);
        vLook = vec3(look.x, look.y, at.w);
        foot += side * position.x * look.z + up * (position.y - 0.08) * at.w * (0.45 + 0.55 * look.y) * flick;
        gl_Position = projectionMatrix * viewMatrix * vec4(foot + normalize(toEye) * look.z * 0.3, 1.0);
        // On a roof the slope would cut it off in a straight line: only its depth comes nearer.
        vec4 nearer = projectionMatrix * viewMatrix * vec4(foot + normalize(toEye) * min(look.z * 0.3 + look.w, length(toEye) * 0.6), 1.0);
        if (look.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 vAt;
      varying vec3 vLook;
      ${NOISE}
      void main() {
        float speed = 1.5 + 1.4 / (1.0 + vLook.z * 0.3);
        vec2 q = vec2(vAt.x * 1.5, vAt.y * 2.1 - time * speed) + vLook.x * 57.0;
        q.x += (noise(q * 0.8 + 3.0) - 0.5) * 1.1 * vAt.y;
        float n = 0.55 * noise(q * 1.3) + 0.3 * noise(q * 2.9) + 0.15 * noise(q * 6.1);
        // Round at the foot, widest a little above it, drawn out to a point.
        float wide = mix(0.98, 0.2, pow(vAt.y, 0.9)) * (0.45 + 0.55 * smoothstep(-0.02, 0.2, vAt.y));
        float body = 1.0 - abs(vAt.x) / wide;
        float lick = body * 0.85 + (n - 0.56) * 2.3 * (0.4 + vAt.y) - vAt.y * 0.3;
        float mask = smoothstep(0.0, 0.28, lick) * smoothstep(0.0, 0.16, vAt.y + (n - 0.5) * 0.16) * smoothstep(1.0, 0.8, vAt.y) * smoothstep(1.0, 0.75, abs(vAt.x));
        float a = mask * vLook.y;
        if (a < 0.006) discard;
        float heat = clamp(lick * 1.05 + 0.12 - vAt.y * 0.4 + (n - 0.5) * 0.5, 0.0, 1.0);
        vec3 color = mix(vec3(0.55, 0.045, 0.004), vec3(1.0, 0.3, 0.022), smoothstep(0.05, 0.6, heat)) + vec3(0.25, 0.42, 0.12) * smoothstep(0.55, 1.0, heat);
        gl_FragColor = vec4(color * a, a * 0.78);
        #include <colorspace_fragment>
      }`,
  }));
  flames.mesh.renderOrder = 5;

  // ---------- Smoke ----------
  const bright = { value: 1 };
  const smoke = sprites(THREE, PUFFS, ['at', 'look'], -0.5, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, bright },
    vertexShader: `
      attribute vec4 at; // where it rose, when
      attribute vec4 look; // life, size, seed, thickness
      uniform float time;
      varying vec2 vAt;
      varying vec4 vLook;
      varying float vSteam;
      varying float vSoot;
      void main() {
        float age = (time - at.w) / look.x;
        float steam = step(1.0, look.z) * step(look.z, 2.0);
        vSoot = step(2.0, look.z);
        vAt = position.xy * 2.0;
        vLook = vec4(age, look.z, look.w, 0.0);
        vec3 p = at.xyz;
        float rise = 1.0 - pow(1.0 - clamp(age, 0.0, 1.0), 1.6);
        p.y += rise * look.y * (5.5 + 3.5 * vSoot);
        p.xz += vec2(${WIND[0]}, ${WIND[1]}) * age * (0.6 + age) * look.y * 4.5 + vec2(sin(look.z * 40.0 + age * 5.0), cos(look.z * 70.0 + age * 4.0)) * look.y * 0.5 * age;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        vLook.w = smoothstep(4.0, 40.0, -mv.z);
        vSteam = steam;
        float size = age < 0.0 || age > 1.0 ? 0.0 : look.y * (0.6 + 2.6 * pow(age, 0.7));
        mv.xy += position.xy * size;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float bright;
      varying vec2 vAt;
      varying vec4 vLook;
      varying float vSteam;
      varying float vSoot;
      ${NOISE}
      void main() {
        float r = length(vAt);
        if (r > 1.0) discard;
        float a = vLook.y * 6.28 + vLook.x * 1.4;
        vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * vAt * 1.6 + vLook.y * 23.0;
        float n = 0.5 * noise(p) + 0.3 * noise(p * 2.1) + 0.2 * noise(p * 4.7);
        float alpha = smoothstep(1.0, 0.2, r + (0.5 - n) * 1.1) * smoothstep(0.0, 0.08, vLook.x) * pow(1.0 - vLook.x, 1.4) * vLook.z * vLook.w;
        if (alpha < 0.004) discard;
        vec3 color = mix(vec3(0.055, 0.05, 0.048), vec3(0.36, 0.35, 0.34), smoothstep(0.05, 0.75, vLook.x)) * (0.7 + 0.6 * n) * bright;
        // Timber and thatch burn with black smoke that stays black for long.
        color = mix(color, mix(vec3(0.02, 0.018, 0.017), vec3(0.17, 0.165, 0.16), smoothstep(0.2, 1.0, vLook.x)) * (0.6 + 0.8 * n) * bright, vSoot);
        color += vec3(0.9, 0.22, 0.03) * pow(1.0 - vLook.x, 12.0) * 0.6;
        color = mix(color, vec3(0.78, 0.82, 0.86) * (0.75 + 0.35 * n) * bright, vSteam);
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  smoke.mesh.renderOrder = 4;
  group.add(smoke.mesh, flames.mesh, jet.mesh);
  let nextSmoke = 0;
  let smokeUntil = 0;
  /** `steam`: 0 smoke of grass and wood, 1 steam, 2 the black smoke of a burning house. */
  function puffSmoke(x, y, z, size, thick, lasts, steam = 0) {
    const n = nextSmoke++ % PUFFS;
    smoke.data.at.setXYZW(n, x, y, z, time.value);
    smoke.data.look.setXYZW(n, lasts, size, random() * 0.99 + steam, thick);
    smoke.data.at.needsUpdate = smoke.data.look.needsUpdate = true;
    smoke.g.instanceCount = Math.min(PUFFS, nextSmoke);
    smokeUntil = Math.max(smokeUntil, time.value + lasts);
  }

  // ---------- Sparks ----------
  const sparks = sprites(THREE, SPARKS, ['at', 'look'], -0.5, new THREE.ShaderMaterial({
    ...glowing,
    uniforms: { time },
    vertexShader: `
      attribute vec4 at; // where it flew up, when
      attribute vec4 look; // life, size, seed, how fast
      uniform float time;
      varying vec2 vAt;
      varying float vAge;
      void main() {
        float age = (time - at.w) / look.x;
        vAge = age;
        vAt = position.xy * 2.0;
        float t = age * look.x, a = look.z * 6.2831;
        vec3 p = at.xyz;
        p.y += look.w * t * (1.0 - 0.32 * age);
        p.xz += vec2(${WIND[0]}, ${WIND[1]}) * t * (2.5 + 3.0 * age) + vec2(cos(a), sin(a)) * t * look.w * 0.35;
        p += vec3(sin(t * 3.1 + a * 3.0), 0.5 * sin(t * 4.3 + a * 5.0), cos(t * 2.7 + a * 7.0)) * 0.7 * age * look.w * 0.25;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        // Never thinner than a point of the picture.
        float size = age < 0.0 || age > 1.0 ? 0.0 : max(look.y * (1.0 - 0.6 * age), -mv.z * 0.0016);
        mv.xy += position.xy * size;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 vAt;
      varying float vAge;
      void main() {
        float a = smoothstep(1.0, 0.3, length(vAt)) * (1.0 - vAge) * smoothstep(0.0, 0.05, vAge);
        gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.16), vec3(0.9, 0.12, 0.01), vAge) * a * 1.4, a * 0.3);
        #include <colorspace_fragment>
      }`,
  }));
  sparks.mesh.renderOrder = 8;
  group.add(sparks.mesh);
  let nextSpark = 0;
  let sparkUntil = 0;
  function spark(x, y, z, size, speed) {
    const n = nextSpark++ % SPARKS;
    const lasts = 1.4 + 2.6 * random();
    sparks.data.at.setXYZW(n, x, y, z, time.value);
    sparks.data.look.setXYZW(n, lasts, size * (0.6 + 0.8 * random()), random(), speed * (0.5 + random()));
    sparks.data.at.needsUpdate = sparks.data.look.needsUpdate = true;
    sparks.g.instanceCount = Math.min(SPARKS, nextSpark);
    sparkUntil = Math.max(sparkUntil, time.value + lasts);
  }

  // ---------- Melting snow ----------
  /** Heat on the ground round a point. Where there was snow it rises as steam. */
  function warm(x, z, radius, amount) {
    const gone = burn.melt(x, z, radius, amount);
    if (gone > 0.15 && random() < Math.min(0.75, gone * 0.2)) {
      const [px, pz] = [x + (random() - 0.5) * radius, z + (random() - 0.5) * radius];
      const [i, j] = [Math.floor(px / 8), Math.floor(pz / 8)];
      if (!snowy.has(keyOf(i, j))) {
        if (snowy.size > 4000) snowy.clear();
        const found = growthAt(px, pz, true);
        snowy.set(keyOf(i, j), found > 0.3);
      }
      if (snowy.get(keyOf(i, j)) && ground) puffSmoke(px, ground(px, pz) + 1, pz, 3 + radius * 0.4 * (0.6 + random()), 0.5, 4 + 5 * random(), 1);
    }
  }
  const snowy = new Map(); // squares of 8 m: whether there is snow
  let ground = null; // floor() of the last update

  // Shown for the first frames with nothing in them, so that their shaders are ready before the first fire.
  let warming = 5;
  // Two lamps that are always there: adding one later would rebuild every material and stop the game for a moment.
  const breathLight = new THREE.PointLight('#ff8a30', 0, 1, 1.6);
  const fieldLight = new THREE.PointLight('#ff6a1c', 0, 1, 1.6);
  group.add(breathLight, fieldLight);

  // ---------- Grass on fire ----------
  const cells = new Map();
  const keyOf = (i, j) => (i + 60000) * 120000 + j + 60000;
  const spot = { color: new THREE.Color() };
  let fresh = 0;
  /** What there is to burn on a square: { fuel, height, y } or null. */
  function growthAt(x, z, snowOnly = false) {
    for (const { group: space, sample } of life.meadows) {
      const { elements } = space.matrixWorld;
      Object.assign(spot, { y: 0, height: 1, dense: 1, snow: 0, sand: 0, wood: 0 });
      if (!sample(x - elements[12], z - elements[14], spot)) continue;
      if (snowOnly) return spot.snow ?? 0;
      const fuel = Math.min(1, (spot.dense ?? 1) * (0.55 + 0.45 * spot.height)) * (1 - 0.92 * (spot.snow ?? 0) * (1 - burn.melted(x, z))) * (1 - 0.6 * (spot.sand ?? 0));
      return fuel > 0.12 ? { fuel, height: spot.height, y: spot.y } : null;
    }
    return snowOnly ? 0 : null;
  }
  /** Sets the square at a point alight; `vigour` is how many squares further it may run. */
  function ignite(x, z, vigour) {
    const [i, j] = [Math.floor(x / burn.CELL), Math.floor(z / burn.CELL)];
    const key = keyOf(i, j);
    const burning = cells.get(key);
    if (burning) {
      burning.vigour = Math.max(burning.vigour, vigour);
      return;
    }
    if (cells.size >= CELLS || fresh > 60 || !burn.inside(i, j) || burn.burnt(i, j) > 0.05) return;
    fresh++;
    const [cx, cz] = [(i + 0.5) * burn.CELL, (j + 0.5) * burn.CELL];
    const found = growthAt(cx, cz);
    if (!found) return;
    cells.set(key, { i, j, x: cx + (random() - 0.5) * 2, z: cz + (random() - 0.5) * 2, y: found.y, t: 0, fuel: found.fuel, lasts: 3.5 + 5 * found.fuel * (0.6 + 0.8 * random()), height: found.height, vigour, seed: random() });
  }

  // ---------- Trees on fire ----------
  const torches = new Map(); // block -> Map(i -> torch)
  let alight = 0;
  function igniteTree(forest, block, i, vigour) {
    if (alight >= TREES || torches.get(block)?.has(i)) return;
    const about = forest.about(block, i);
    if (about.char > 0.9) return;
    const { elements } = forest.group.matrixWorld;
    if (!torches.has(block)) torches.set(block, new Map());
    const crown = Array.from({ length: about.lies ? 3 : 7 }, () => [random() * 6.28, Math.sqrt(random()), random(), random()]);
    torches.get(block).set(i, { forest, block, i, about, x: about.x + elements[12], y: about.y, z: about.z + elements[14], t: about.char * 18, lasts: 15 + 9 * random(), char: about.char, vigour, crown });
    alight++;
  }
  function treesNear(x, z, reach, visit) {
    for (const forest of life.forests) {
      const { elements } = forest.group.matrixWorld;
      forest.find(x - elements[12], z - elements[14], reach, (block, i, d) => visit(forest, block, i, d));
    }
  }

  // ---------- Ships on fire ----------
  const fleets = shipsOf(THREE);
  const pyres = new Map(); // ship -> { fleet, ship, x, z, from, spots }
  const lost = new Set(); // where ships burnt, in whole metres: they are not there again when their harbour is loaded anew
  let sinking = false; // since memory.js last asked
  const berth = (x, z) => `${Math.round(x)},${Math.round(z)}`;
  function shipsNear(x, z, reach, visit) {
    for (const fleet of fleets) {
      const e = fleet.at();
      for (const ship of fleet.list) {
        if (ship.burnt) continue;
        const [dx, dz] = [x - ship.x - e[12], z - ship.z - e[14]];
        const half = (fleet.long * ship.scale) / 2;
        if (dx * dx + dz * dz > (half + reach) ** 2) continue;
        // Along and across the hull; its bow points to +x at yaw 0.
        const [u, v] = [dx * Math.cos(ship.yaw) - dz * Math.sin(ship.yaw), dx * Math.sin(ship.yaw) + dz * Math.cos(ship.yaw)];
        if (Math.abs(u) < half + reach && Math.abs(v) < (fleet.wide * ship.scale) / 2 + reach) visit(fleet, ship, u / half);
      }
    }
  }
  /** `from` -1..1: where along the hull it catches fire first. */
  function igniteShip(fleet, ship, from = 0) {
    const e = fleet.at();
    ship.burnt = 0.01;
    sinking = true;
    const size = fleet.long * ship.scale;
    const spots = Array.from({ length: Math.round(5 + size * 0.75) }, (_, k) => {
      const u = random() * 1.8 - 0.9;
      // Some of it climbs the rigging.
      return { u, v: (random() - 0.5) * 0.7 * (1 - u * u * 0.6), up: k % 4 === 3 ? random() * 0.75 : 0, s: random() };
    });
    pyres.set(ship, { fleet, ship, x: ship.x + e[12], z: ship.z + e[14], from: Math.max(-1, Math.min(1, from)), spots, hissed: false });
  }
  /** Every frame, so that they go down smoothly. */
  function burnShips(dt) {
    for (const [ship, pyre] of pyres) {
      const { fleet, x, z } = pyre;
      ship.burnt += dt;
      const lies = wreck(ship, fleet);
      const size = fleet.long * ship.scale;
      if (!pyre.hissed && lies.down > 0.3) {
        // Ropes, planks and crew that hang on it go with it.
        pyre.hissed = true;
        for (const hear of ruinsOf(THREE)) hear({ inside: (px, pz) => Math.hypot(px - x, pz - z) < 2 + fleet.wide * ship.scale * 0.5, top: fleet.mast });
      }
      if (lies.down > 0.6 && !lies.gone && random() < dt * 5) puffSmoke(x + (random() - 0.5) * size * 0.8, 0.8, z + (random() - 0.5) * size * 0.5, 2 + size * 0.09, 0.5, 4 + 3 * random(), 1);
      const done = ship.beached !== undefined ? ship.burnt > 60 : lies.gone;
      if (done || !fleets.has(fleet)) {
        pyres.delete(ship);
        lost.add(berth(x, z));
        if (lies.gone) onSunk?.(x, z, size);
      }
    }
  }
  /** Calls `put(x, y, z, power, seed)` for every flame that is still above the water. */
  function flamesOf({ fleet, ship, x, z, from, spots }, put) {
    const lies = wreck(ship, fleet);
    const [c, s, half] = [Math.cos(ship.yaw), Math.sin(ship.yaw), (fleet.long * ship.scale) / 2];
    const base = ship.beached ?? 0;
    const ends = ship.beached === undefined ? 1 : Math.min(1, Math.max(0, (46 - ship.burnt) / 16));
    for (const spot of spots) {
      const across = spot.v * fleet.wide * ship.scale;
      const y = base + (fleet.deck + spot.up * fleet.mast) * ship.scale - lies.down + spot.u * half * Math.sin(lies.trim);
      const lit = Math.min(1, (ship.burnt - Math.abs(spot.u - from) * half * 0.22 - spot.up * 4) * 0.7) * ends * Math.min(1, (y - base + 0.4) * 1.2);
      const u = spot.up ? spot.u * 0.25 * half : spot.u * half;
      if (lit > 0) put(x + u * c + across * s, y - 0.3, z - u * s + across * c, lit, spot);
    }
  }

  const blaze = createBlaze({ buildings, burn, ignite, spark, puffSmoke, warm, random, wind: WIND });

  // Fire that clings for a moment to where the jet hits stone, water or sand.
  const licks = [];

  function step() {
    fresh = 0;
    for (const [key, cell] of cells) {
      const before = cell.t;
      cell.t += TICK;
      const { t, lasts, i, j, fuel } = cell;
      if (!burn.inside(i, j) || t > lasts + 9) {
        if (burn.inside(i, j)) burn.set(i, j, 1, 0);
        cells.delete(key);
        continue;
      }
      const glow = t < lasts ? Math.min(1, t * 1.2) : 0.42 * (1 - (t - lasts) / 9) * (0.7 + 0.3 * random());
      burn.set(i, j, Math.min(1, t / (lasts * 0.55)), glow);
      if (t >= lasts) continue;
      if (before < 0.7 && t >= 0.7) treesNear(cell.x, cell.z, 4, (forest, block, n) => random() < 0.75 && igniteTree(forest, block, n, cell.vigour));
      // Burning grass reaches the wall of a house now and then.
      if (before < 1.2 && t >= 1.2 && random() < 0.3) blaze.touch(cell.x, cell.y + 1, cell.z, 7, 0.5, 2);
      if (t < 0.5 || cell.vigour < 1) continue;
      for (let k = 0; k < 8; k++) {
        const [a, b] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]][k];
        const down = (a * WIND[0] + b * WIND[1]) / (k % 2 ? 1.414 : 1);
        if (random() < TICK * 0.62 * fuel * (1 + 1.1 * down) * (k % 2 ? 0.65 : 1)) ignite((i + a + 0.5) * burn.CELL, (j + b + 0.5) * burn.CELL, cell.vigour - 1.25 + 0.6 * down);
      }
    }
    for (const [block, list] of torches) {
      for (const [i, torch] of list) {
        torch.t += TICK;
        const share = torch.t / torch.lasts;
        if (block.gone || share >= 1) {
          if (!block.gone) {
            torch.forest.char(block, i, 1);
            // Some burnt trunks cannot stand any longer.
            if (!torch.about.lies && random() < 0.35) woodland?.fell(torch.forest, block, i, WIND[0] + random() - 0.5, WIND[1] + random() - 0.5);
          }
          list.delete(i);
          alight--;
          continue;
        }
        const char = Math.min(0.99, share ** 1.25);
        if (char - torch.char > 0.02) torch.forest.char(block, i, (torch.char = char));
        if (share < 0.9 && random() < 0.35) warm(torch.x, torch.z, 7 + torch.about.height * 0.28, 0.16);
        if (random() < 0.5) spark(torch.x + (random() - 0.5) * 3, torch.y + torch.about.height * (0.3 + 0.7 * random()), torch.z + (random() - 0.5) * 3, 0.22, 7);
        if (share < 0.12 || share > 0.8) continue;
        if (random() < 0.12) ignite(torch.x + (random() - 0.5) * 7, torch.z + (random() - 0.5) * 7, Math.max(5, torch.vigour - 1));
        if (torch.vigour > 1 && random() < 0.09) treesNear(torch.x + WIND[0] * 4, torch.z + WIND[1] * 4, 15, (forest, other, n, d) => d > 0.5 && random() < 0.22 && igniteTree(forest, other, n, torch.vigour - 1.3));
      }
      if (!list.size) torches.delete(block);
    }
    for (const pyre of pyres.values()) {
      const { fleet, ship } = pyre;
      flamesOf(pyre, (x, y, z, power, { s }) => {
        if (random() < 0.05 * power) spark(x, y + 1, z, 0.2, 7);
        if (random() < 0.035 * power) puffSmoke(x, y + 2, z, 2.5 + fleet.long * ship.scale * 0.12 * (0.6 + s), 0.6, 9 + 6 * random());
      });
      // It passes to ships that lie close by.
      if (ship.burnt > 4 && random() < 0.06) shipsNear(pyre.x, pyre.z, fleet.long * ship.scale * 0.3 + 3, (other, next, u) => random() < 0.5 && igniteShip(other, next, u));
    }
    blaze.step(TICK);
    for (let n = licks.length - 1; n >= 0; n--) if ((licks[n].t += TICK) > licks[n].lasts) licks.splice(n, 1);
    layFlames();
    // Smoke rises from a few places at a time, chosen by chance.
    const sources = cells.size + alight * 6;
    let budget = Math.min(3.2, 0.25 + sources * 0.03);
    if (sources) {
      for (const cell of cells.values()) if (cell.t < cell.lasts + 3 && random() < (budget * cell.fuel) / sources) puffSmoke(cell.x, cell.y + 1.5, cell.z, 4 + 3 * random(), 0.4, 9 + 4 * random());
      for (const list of torches.values()) for (const torch of list.values()) if (random() < (budget * 6) / sources) puffSmoke(torch.x, torch.y + torch.about.height * 0.8, torch.z, 6 + 5 * random(), 0.62, 12 + 6 * random());
    }
  }

  const centre = new THREE.Vector4();
  function layFlames() {
    const { at, look } = flames.data;
    let n = 0;
    const put = (x, y, z, tall, wide, strength, s, through = 0) => {
      if (n >= FLAMES || strength < 0.02) return;
      at.setXYZW(n, x, y, z, tall);
      look.setXYZW(n++, s, Math.min(1, strength), wide, through);
    };
    centre.set(0, 0, 0, 0);
    for (const list of torches.values()) {
      for (const { x, y, z, about, t, lasts, crown } of list.values()) {
        const share = t / lasts;
        const power = Math.min(1, share * 7) * Math.min(1, (1 - share) * 2.6);
        const { height, size } = about;
        crown.forEach(([a, r, h, s], k) => {
          const up = about.lies ? 0.5 : height * (0.16 + 0.6 * h);
          const out = r * size * (about.lies ? 3 : 2.4) * (1 - 0.5 * h);
          put(x + Math.cos(a) * out, y + up, z + Math.sin(a) * out, height * (0.36 + 0.3 * s) * (k % 2 ? 1 : 0.75), height * 0.32, power, s);
        });
        centre.x += x * 6 * power;
        centre.y += (y + height * 0.5) * 6 * power;
        centre.z += z * 6 * power;
        centre.w += 6 * power;
      }
    }
    for (const { x, y, z, t, lasts, height, seed: s, fuel } of cells.values()) {
      const power = Math.min(1, t * 1.6) * Math.min(1, Math.max(0, (lasts - t) * 0.8));
      put(x, y - 0.1, z, (1.3 + 1.7 * height * fuel) * (0.8 + 0.5 * s), 2.6 + s, power, s);
      centre.x += x * power;
      centre.y += (y + 1.5) * power;
      centre.z += z * power;
      centre.w += power;
    }
    for (const pyre of pyres.values()) {
      const big = 1.6 + pyre.fleet.wide * pyre.ship.scale * 0.42;
      flamesOf(pyre, (x, y, z, power, { s, up }) => {
        put(x, y, z, big * (1.5 + 1.1 * s) * (up ? 0.8 : 1), big * (0.95 + 0.4 * s), power, s);
        centre.x += x * 3 * power;
        centre.y += (y + 2) * 3 * power;
        centre.z += z * 3 * power;
        centre.w += 3 * power;
      });
    }
    blaze.flames((x, y, z, tall, wide, power, s, weight) => {
      put(x, y, z, tall, wide, power, s, wide * 0.9);
      centre.x += x * 3 * weight * power;
      centre.y += (y + tall * 0.5) * 3 * weight * power;
      centre.z += z * 3 * weight * power;
      centre.w += 3 * weight * power;
    });
    for (const { x, y, z, t, lasts, size, seed: s } of licks) put(x, y - 0.1, z, size * 1.1, size, Math.min(1, t * 6) * Math.min(1, (lasts - t) * 1.4), s);
    flames.g.instanceCount = n;
    flames.mesh.visible = n > 0 || warming > 0;
    for (const data of [at, look]) {
      data.clearUpdateRanges();
      data.addUpdateRange(0, n * 4);
      data.needsUpdate = n > 0;
    }
    if (centre.w > 0) fieldLight.position.set(centre.x / centre.w, centre.y / centre.w + 5, centre.z / centre.w);
  }

  let owed = 0;
  let next = 0;
  let wait = 0;
  let turn = 0;
  let blowing = 0;
  return {
    /** How far the fire of a dragon reaches, in metres. */
    range: (wingspan) => Math.min(330, 80 + wingspan * 1.6),
    get burning() {
      return { cells: cells.size, trees: alight, ships: pyres.size, houses: blaze.burning, puffs: jet.g.instanceCount };
    },
    ignite,
    /** A cloud of steam or snow: place, size, thickness, seconds. */
    steam: (x, y, z, size, thick, lasts) => puffSmoke(x, y, z, size, thick, lasts, 1),
    /** The houses on fire, see blaze.js. */
    houses: () => blaze.fires(),
    /** For memory.js: the ground, and the ships. One that still burns will have sunk by the next visit. */
    land: burn.past,
    ships: {
      take() {
        if (!sinking) return new Map();
        sinking = false;
        return new Map([['lost', [...lost, ...[...pyres.values()].map(({ x, z }) => berth(x, z))]]]);
      },
      give(_, list) {
        for (const at of list) lost.add(at);
      },
    },
    /** Call when a region has been loaded: ships that burnt there lie on the bottom, or black on the beach. */
    welcome(region) {
      if (!lost.size) return;
      region.root.updateMatrixWorld(true);
      for (const fleet of fleets) {
        const e = fleet.at();
        for (const ship of fleet.list) {
          const [x, z] = [ship.x + e[12], ship.z + e[14]];
          if (ship.burnt || !lost.has(berth(x, z))) continue;
          ship.burnt = 1000;
          for (const hear of ruinsOf(THREE)) hear({ inside: (px, pz) => Math.hypot(px - x, pz - z) < 2 + fleet.wide * ship.scale * 0.5, top: fleet.mast });
          if (ship.beached === undefined) onSunk?.(x, z, fleet.long * ship.scale);
        }
      }
    },
    /**
     * Call every frame. `breath` is null or { x, y, z, dx, dy, dz, vx, vy, vz, range, stand }: the mouth, the way it
     * points and the speed of the dragon. `floor` as in world.js, `land` is ground()
     * of world.js.
     */
    update(dt, { breath, floor, land, focus, light = 1 }) {
      time.value += dt;
      bright.value = light;
      ground = floor;
      turn++;
      burn.follow(focus.x, focus.z);
      blowing += ((breath ? 1 : 0) - blowing) * Math.min(1, dt * 7);
      if (breath) {
        const { range, stand } = breath;
        const lasts = 1.15 + range / 210;
        const DRAG = 1.15;
        const speed = (range * DRAG) / (1 - Math.exp(-DRAG * lasts));
        owed = Math.min(30, owed + dt * (JET * 0.92) / lasts);
        const under = floor(focus.x, focus.z, focus.y) < land(focus.x, focus.z) - 3; // the dragon is in a cave
        for (; owed >= 1; owed--) {
          const p = puffs[next++ % JET];
          const back = (random() - 1) * dt; // the first step still follows and brings it to the lips
          const v = speed * (0.86 + 0.24 * random());
          const [a, r] = [random() * 6.28, Math.sqrt(random()) * 0.12];
          // Any two directions across the jet.
          const flat = Math.hypot(breath.dx, breath.dz) || 1;
          const [sx, sz] = [breath.dz / flat, -breath.dx / flat];
          const [ux, uy, uz] = [-sz * breath.dy, flat, sx * breath.dy];
          const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
          const [wx, wy, wz] = [breath.dx + sx * c + ux * s, breath.dy + uy * s, breath.dz + sz * c + uz * s];
          Object.assign(p, {
            age: 0, life: lasts * (0.85 + 0.3 * random()), hit: false, under, seed: random(), soot: random() < 0.13 ? 1 : 0,
            x: breath.x + wx * v * back, y: breath.y + wy * v * back, z: breath.z + wz * v * back,
            vx: wx * v + breath.vx * 0.85, vy: wy * v + breath.vy * 0.85, vz: wz * v + breath.vz * 0.85,
            size: stand * 0.3, grow: range * (0.135 + 0.085 * random()),
          });
          if (random() < 0.12) spark(breath.x + breath.dx * range * 0.5 * random(), breath.y + breath.dy * range * 0.5 * random(), breath.z + breath.dz * range * 0.5 * random(), 0.12 + stand * 0.02, 6 + stand * 0.6);
        }
      }
      burnShips(dt);
      let count = 0;
      const drag = Math.exp(-1.15 * dt);
      const { at, look } = jet.data;
      const wall = ice();
      for (let n = 0; n < JET; n++) {
        const p = puffs[n];
        if (p.age >= 1) continue;
        p.age += dt / p.life;
        if (p.age >= 1) continue;
        p.vx *= drag;
        p.vz *= drag;
        p.vy = p.vy * drag + 7 * p.age * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const size = p.size + p.grow * p.age ** 0.68 * (p.hit ? 1.15 : 1);
        const told = (n + turn) % 7 === 0 && p.age > 0.03;
        // The Wall is too high to be a floor: there the fire runs along the ice, see breach.js.
        const icy = wall?.meet(p, size, dt * 7, told) ?? 0;
        if (icy === 2) p.hit = true;
        if (told) {
          let ground = icy ? wall.lies(p.x, p.z) : floor(p.x, p.z, p.y);
          // In a cave it reaches nothing that grows or lies on the hill above.
          const hill = icy ? 0 : land(p.x, p.z) - 3;
          p.under = !icy && (ground < hill || (p.under && p.y < hill));
          const deep = p.under;
          // Cliffs and the walls of a cave throw it back.
          if ((deep && ground > p.y + 3) || (!icy && !deep && hill > p.y + 4)) {
            p.x -= p.vx * dt * 7;
            p.z -= p.vz * dt * 7;
            p.vx *= -0.12;
            p.vz *= -0.12;
            p.hit = true;
            ground = Math.min(floor(p.x, p.z, p.y), p.y - size * 0.4);
          }
          // Snow melts under the jet even where it only passes over it.
          const over = p.y - size * 0.4 - ground;
          if (ground > 0 && !deep && over < size * 0.7) warm(p.x, p.z, size * 0.85 + 3, 0.34 * Math.min(1, 1.15 - over / (size * 0.7)));
          if (over < size * -0.1) {
            // It splashes and runs on along the ground.
            p.y = ground + size * 0.32;
            p.vx *= 0.72;
            p.vz *= 0.72;
            p.vy = Math.abs(p.vy) * 0.08;
            if (!p.hit || random() < 0.3) {
              if (ground > 0 && !deep && p.age < 0.8) for (let k = 0; k < 3; k++) ignite(p.x + (random() - 0.5) * size * 0.8, p.z + (random() - 0.5) * size * 0.8, 13);
              if (licks.length < 300 && random() < 0.6) licks.push({ x: p.x + (random() - 0.5) * size * 0.6, y: ground, z: p.z + (random() - 0.5) * size * 0.6, t: 0, lasts: ground > 0 ? 1.6 + 2.6 * random() : 0.5, size: Math.min(13, size * (0.28 + 0.4 * random())), seed: random() });
            }
            p.hit = true;
          }
          if (p.age < 0.85 && p.y < 60) shipsNear(p.x, p.z, size * 0.4, (fleet, ship, u) => {
            if (p.y - size * 0.5 < fleet.mast * 0.7 * ship.scale && random() < 0.6) igniteShip(fleet, ship, u);
          });
          if (p.age < 0.85) blaze.touch(p.x, p.y, p.z, size, 0.35);
          if (p.age < 0.85 && !deep) treesNear(p.x, p.z, size * 0.5 + 4, (forest, block, i) => {
            if (random() < 0.5 && p.y - size * 0.6 < forest.about(block, i).y + forest.about(block, i).height) igniteTree(forest, block, i, 8);
          });
        }
        at.setXYZW(count, p.x, p.y, p.z, size);
        look.setXYZW(count++, p.age, p.seed, p.hit ? 1 : 0, p.soot);
      }
      jet.g.instanceCount = count;
      if (warming > 0) flames.mesh.visible = --warming > 0;
      jet.mesh.visible = count > 0 || warming > 0;
      if (count) {
        for (const data of [at, look]) {
          data.clearUpdateRanges();
          data.addUpdateRange(0, count * 4);
          data.needsUpdate = true;
        }
      }
      if ((wait += dt) >= TICK) {
        wait = Math.min(TICK, wait - TICK);
        if (cells.size || alight || pyres.size || blaze.busy || licks.length || flames.mesh.visible) step();
        burn.upload();
      }
      smoke.mesh.visible = time.value < smokeUntil || warming > 0;
      sparks.mesh.visible = time.value < sparkUntil || warming > 0;

      // Fire lights up what is round it, most of all at night.
      const flicker = 0.85 + 0.1 * Math.sin(time.value * 23) + 0.05 * Math.sin(time.value * 41);
      const dark = 1.4 - light;
      if (breath) {
        breathLight.position.set(breath.x + breath.dx * breath.range * 0.35, breath.y + breath.dy * breath.range * 0.35 + 3, breath.z + breath.dz * breath.range * 0.35);
        breathLight.distance = breath.range * 1.5;
        breathLight.userData.power = breath.range ** 1.6 * 4.5;
      }
      breathLight.intensity = blowing > 0.01 ? blowing * flicker * dark * (breathLight.userData.power ?? 0) : 0;
      fieldLight.distance = 60 + Math.min(200, centre.w * 2.2);
      fieldLight.intensity = cells.size || alight || pyres.size || blaze.busy ? Math.min(1, centre.w / 60) * flicker * dark * 5200 : 0;
    },
  };
}
