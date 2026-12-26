// A field of single blades of grass. The graphics card places every blade itself: it knows the ground from two
// small maps that travel with the camera (height, length, density, plumes, flowers and colour), and it bends each
// blade by the wind of wind.js. The processor only fills in the maps and says which squares are in view.
import { plantlifeOf } from './plantlife.js';
import { THROUGH, WIND, windOf } from './wind.js';

const SPAN = 4; // tiles along the side of a chunk, the pieces in which the maps are filled
const THICKNESS = 1900 / 16; // blades per square metre where it is densest

// Blades of a square that are drawn from this distance on, and how many pieces each has.
const STEPS = [
  { from: 0, share: 1, rows: 5 },
  { from: 24, share: 0.46, rows: 3 },
  { from: 44, share: 0.2, rows: 2 },
  { from: 84, share: 0.075, rows: 2 },
];
// The same for the wide ring further out, where one blade stands for a tuft.
const FAR_STEPS = [
  { from: 0, share: 0.018, rows: 1 },
  { from: 290, share: 0.0076, rows: 1 },
  { from: 450, share: 0.004, rows: 1 },
];

const SOIL = (texel, count) => `
  uniform sampler2D soilMap;
  uniform sampler2D soilTone;
  attribute vec2 tile;
  uvec3 scramble(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  vec3 dice(vec2 cell, float n) { return vec3(scramble(uvec3(ivec3(ivec2(cell) + 100000, int(n))))) / 4294967295.0; }
  vec4 soilAt(ivec2 c) { return texelFetch(soilMap, ivec2(mod(vec2(c), ${count}.0)), 0); }
  // Height of the ground in x, its slope in yz.
  vec3 groundAt(vec2 p) {
    vec2 q = p / ${texel.toFixed(4)};
    ivec2 c = ivec2(floor(q));
    vec2 f = q - floor(q);
    float a = soilAt(c).x, b = soilAt(c + ivec2(1, 0)).x, d = soilAt(c + ivec2(0, 1)).x, e = soilAt(c + ivec2(1, 1)).x;
    return vec3(mix(mix(a, b, f.x), mix(d, e, f.x), f.y), vec2(mix(b - a, e - d, f.y), mix(d - a, e - b, f.x)) / ${texel.toFixed(4)});
  }
  vec4 toneAt(vec2 p) { return textureLod(soilTone, p / ${(texel * count).toFixed(4)}, 0.0); }`;

/**
 * @param options.sample (x, z, out) puts { y, color, height, dense?, plume?, flowers } of the ground into `out`,
 *   or returns false where nothing grows; or
 * @param options.inner with it, the grass begins at that distance: the wide ring outside another field
 * @param options.fetch (x, z, count, step) => Promise<{ soil, tone }> does the same for a whole square elsewhere
 */
export function createGrass(THREE, kit, { terrain, sample, fetch, quality = 'medium', radius, texel = 1, inner = 0 }) {
  const TILE = inner ? 16 : 4; // metres, the squares that are drawn
  const BLADES = THICKNESS * TILE * TILE;
  const LEVELS = inner ? FAR_STEPS : STEPS;
  const RADIUS = radius ?? { low: 60, medium: 110, high: 150, extreme: 190 }[quality] ?? 110;
  const THICK = { low: 0.4, medium: 0.7, high: 0.9, extreme: 1 }[quality] ?? 0.7;
  const CHUNK = TILE * SPAN;
  const POINTS = Math.round(CHUNK / texel);
  const WIDE = Math.ceil((RADIUS + CHUNK) / CHUNK) * 2 + 1; // chunks along the side of the maps
  const COUNT = WIDE * POINTS;

  const map = (data, type) => {
    const texture = kit.own(new THREE.DataTexture(data, COUNT, COUNT, THREE.RGBAFormat, type));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = texture.minFilter = type === THREE.FloatType ? THREE.NearestFilter : THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  };
  const soilMap = map(new Float32Array(COUNT * COUNT * 4), THREE.FloatType);
  const soilTone = map(new Uint8Array(COUNT * COUNT * 4), THREE.UnsignedByteType);
  if (sample && !inner) {
    const life = plantlifeOf(THREE);
    const meadow = { group: kit.group, sample };
    life.meadows.add(meadow);
    kit.own({ dispose: () => life.meadows.delete(meadow) });
  }
  const uniforms = { soilMap: { value: soilMap }, soilTone: { value: soilTone }, ...windOf(THREE) };

  // ---------- Blades ----------
  const MOST = (2 * Math.ceil(RADIUS / TILE) + 2) ** 2;
  function layer(build, material, most = MOST) {
    const g = new THREE.InstancedBufferGeometry();
    build(g);
    const tiles = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2);
    tiles.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('tile', tiles);
    g.instanceCount = 0;
    const mesh = new THREE.Mesh(kit.own(g), material);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.soft = true;
    mesh.visible = false;
    kit.group.add(mesh);
    return { mesh, tiles, count: 0, most };
  }
  const blades = (rows, count) => (g) => {
    const position = [];
    const index = [];
    for (let i = 0; i < count; i++) {
      const o = position.length / 3;
      for (let r = 0; r < rows; r++) position.push(-1, r / rows, i, 1, r / rows, i);
      position.push(0, 1, i);
      for (let r = 0; r < rows - 1; r++) index.push(o + r * 2, o + r * 2 + 1, o + r * 2 + 2, o + r * 2 + 2, o + r * 2 + 1, o + r * 2 + 3);
      index.push(o + rows * 2 - 2, o + rows * 2 - 1, o + rows * 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(position.length), 3));
    g.setIndex(index);
  };

  const plant = (material, key, common, normals, positions, fragment = '') => {
    material.userData.straight = true;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${WIND}\n${SOIL(texel, COUNT)}\n${common}`)
        .replace('#include <color_vertex>', '')
        .replace('#include <beginnormal_vertex>', normals)
        .replace('#include <begin_vertex>', positions);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
        .replace('#include <color_fragment>', `#include <color_fragment>\n${fragment}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${THROUGH(1.5)}`);
    };
    material.customProgramCacheKey = () => `${key}|${texel}|${COUNT}|${RADIUS}|${inner}`;
    return material;
  };

  const blade = plant(
    kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 }),
    'grass-blades',
    '',
    `
    float blade = position.z;
    vec3 h = dice(tile, blade);
    vec3 h2 = dice(tile + 7919.0, blade);
    vec2 root = (tile + h.xy) * ${TILE}.0;
    vec3 origin = modelMatrix[3].xyz;
    vec3 eye = cameraPosition - origin;
    vec4 soil = soilAt(ivec2(floor(root / ${texel.toFixed(4)})));
    vec3 ground = groundAt(root);
    vec4 tone = toneAt(root);
    float range = distance(eye, vec3(root.x, ground.x, root.y));

    // Fewer but wider blades with distance. A blade that is no longer wanted shrinks away.
    float want = min(1.0, pow(17.0 / max(range, 17.0), 1.55));
    float rank = blade / ${BLADES.toFixed(1)};
    float keep = smoothstep(want, want * 0.72, rank) * step(h.z, soil.z) * smoothstep(${RADIUS.toFixed(1)}, ${(RADIUS * 0.72).toFixed(1)}, range)${inner ? ` * smoothstep(${(inner * 0.72).toFixed(1)}, ${inner.toFixed(1)}, range)` : ''};

    vec2 burn = burnAt(root + origin.xz);
    keep *= 1.0 - smoothstep(0.35 + 0.5 * h2.z, 0.6 + 0.5 * h2.z, burn.x);

    // Blades grow in clumps that share a direction, a length and a tint.
    vec2 clump = floor(root / 1.7 + (textureLod(windMap, root / 23.0, 0.0).rg - 0.5) * 2.6 + h2.xy * 0.45);
    vec3 c = dice(clump, 3.0);
    float plume = step(h2.x, soil.w - floor(soil.w)) * step(0.04, fract(soil.w));
    float len = soil.y * (0.3 + 0.36 * h2.y + 0.24 * c.x) * (1.0 + plume * 0.75) * keep${inner ? ' * (1.0 + range / 700.0)' : ''};
    float angle = 6.2831853 * mix(h2.z, c.y + 0.12 * h2.y, 0.55);
    vec2 facing = vec2(cos(angle), sin(angle));

    float w = windAt(root + origin.xz);
    float flutter = sin(windTime * (3.0 + 3.0 * h2.x) + h2.z * 40.0) * (0.03 + 0.1 * w);
    vec2 lean = facing * (0.22 + 0.4 * h2.x * h2.x + 0.12 * c.z) * (1.0 - plume * 0.45) + windWay * (0.1 + 1.05 * w * w) + vec2(-windWay.y, windWay.x) * flutter;
    // A big body near the ground presses the grass down and outwards.
    vec2 away = root + origin.xz - windBody.xy;
    float reach = length(away) / max(windBody.z, 0.1);
    float press = windBody.w * smoothstep(1.0, 0.25, reach);
    lean += away / max(length(away), 0.1) * press * (1.6 + 0.5 * sin(windTime * 11.0 - reach * 9.0));
    float bend = min(length(lean), 0.94);
    lean *= bend / max(length(lean), 0.001);
    vec3 tip = vec3(lean.x, sqrt(1.0 - bend * bend), lean.y) * len;
    vec3 middle = vec3(lean.x * 0.22, 0.62 * mix(1.0, tip.y / max(len, 0.001), 0.35), lean.y * 0.22) * len;
    float t = position.y;
    vec3 stalk = 2.0 * t * (1.0 - t) * middle + t * t * tip;
    vec3 along = normalize(2.0 * (1.0 - t) * middle + 2.0 * t * (tip - middle) + vec3(0.0, 0.0001, 0.0));
    vec3 side = normalize(vec3(-facing.y, 0.0, facing.x));
    // Seen edge-on a blade would vanish: turn it a little towards the eye.
    vec3 look = normalize(eye - vec3(root.x, ground.x, root.y));
    vec3 broad = normalize(cross(along, look));
    side = normalize(mix(side, broad * sign(dot(broad, side) + 0.0001), 0.35 + 0.5 * smoothstep(15.0, 60.0, range)));
    float shape = mix(1.0 - t * t * 0.95, 0.24 + 0.95 * exp(-pow((t - 0.74) / 0.17, 2.0)) * (1.0 - t * 0.35), plume);
    float wide = 0.0112 * (0.75 + 0.6 * h.z) * (0.6 + 0.4 * soil.y) * pow(want, -0.62) * min(keep * 2.0, 1.0) * shape;

    vec3 objectNormal = normalize(cross(side, along));
    objectNormal *= objectNormal.y < 0.0 ? -1.0 : 1.0;
    objectNormal = normalize(objectNormal + side * position.x * 0.55);
    objectNormal = normalize(mix(objectNormal, normalize(vec3(-ground.y, 1.0, -ground.z)), 0.35 + 0.45 * smoothstep(12.0, 70.0, range)));`,
    `
    vec3 transformed = vec3(root.x, ground.x - 0.04, root.y) + stalk + side * position.x * wide;
    // Dark at the foot, light and a little yellow at the tip, silver where a gust lays it over.
    vec3 fresh = tone.rgb * tone.rgb;
    fresh *= mix(vec3(0.86, 0.94, 0.8), vec3(1.2, 1.1, 0.95), c.z) * (0.82 + 0.4 * h2.y);
    vec3 straw = vec3(0.42, 0.34, 0.16) * (0.7 + 0.5 * h2.z);
    fresh = mix(fresh, straw, step(0.9, h2.z) * 0.6);
    vColor = fresh * mix(0.34 + 0.4 * smoothstep(20.0, 90.0, range), 1.4, t);
    vColor += fresh * vec3(0.75, 0.8, 0.7) * w * w * t * 0.9;
    vColor = mix(vColor, mix(vec3(0.36, 0.28, 0.13), fresh * vec3(1.45, 1.22, 0.95), smoothstep(0.015, 0.06, tone.r * tone.r - tone.g * tone.g)) * (0.7 + 0.5 * c.x + 0.4 * w * w), plume * smoothstep(0.4, 0.62, t));
    vColor = mix(vColor, vec3(0.02, 0.015, 0.01), smoothstep(0.05, 0.4, burn.x));
    vColor += vec3(4.5, 0.95, 0.1) * burn.y * t * t * (0.6 + 0.4 * sin(windTime * 17.0 + h.x * 40.0));`
  );
  const layers = LEVELS.map(({ share, rows }) => layer(blades(rows, Math.round(BLADES * THICK * share)), blade));

  // ---------- Flowers ----------
  // Each has a stem, eight petals and a heart; a patch of meadow decides which of six flowers they become.
  const FLOWERS = 26;
  const flower = plant(
    kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }),
    'grass-flowers',
    'attribute vec3 petal; // number of the petal (-1 stem, -2 heart), across, along',
    `
    vec3 h = dice(tile, position.z + 4000.0);
    vec3 h2 = dice(tile + 7919.0, position.z + 4000.0);
    vec2 root = (tile + h.xy) * ${TILE}.0;
    vec3 origin = modelMatrix[3].xyz;
    vec4 soil = soilAt(ivec2(floor(root / ${texel.toFixed(4)})));
    vec3 ground = groundAt(root);
    float range = distance(cameraPosition - origin, vec3(root.x, ground.x, root.y));
    vec3 patchDice = dice(floor(root / 7.0 + (textureLod(windMap, root / 40.0, 0.0).rg - 0.5) * 3.0), 9.0);
    float sort = floor(mix(patchDice.x, h2.x, step(0.75, h2.y)) * 6.0);
    float share = floor(soil.w) / 100.0;
    float keep = step(h.z, share * (0.6 + 2.2 * patchDice.y)) * step(0.01, soil.z) * smoothstep(62.0, 40.0, range) * step(burnAt(root + origin.xz).x, 0.12);
    float tall = soil.y * (0.42 + 0.3 * h2.z) * (sort == 4.0 ? 1.45 : 1.0);
    float w = windAt(root + origin.xz);
    vec2 lean = windWay * (0.05 + 0.4 * w * w) + (h2.xy - 0.5) * 0.25 + vec2(-windWay.y, windWay.x) * sin(windTime * 3.0 + h.x * 30.0) * 0.05;
    vec2 away = root + origin.xz - windBody.xy;
    lean += away / max(length(away), 0.1) * windBody.w * smoothstep(1.0, 0.25, length(away) / max(windBody.z, 0.1)) * 0.8;
    float size = (sort == 0.0 ? 0.045 : sort == 1.0 ? 0.055 : sort == 2.0 ? 0.034 : sort == 3.0 ? 0.03 : sort == 4.0 ? 0.03 : 0.04) * (0.8 + 0.5 * h2.y) * (1.0 + range / 26.0);
    vec3 head = vec3(lean.x, 1.0, lean.y) * tall;
    vec3 at;
    vec3 objectNormal = vec3(0.0, 1.0, 0.0);
    if (petal.x < -1.5) at = head + vec3(petal.y, 0.12, petal.z) * size * 0.34;
    else if (petal.x < -0.5) {
      at = head * vec3(petal.z * petal.z, petal.z, petal.z * petal.z) + vec3(petal.y * 0.005 * (1.0 + range / 12.0), 0.0, 0.0);
    } else {
      float a = petal.x * 0.7853982 + h2.z * 6.28;
      vec2 out2 = vec2(cos(a), sin(a));
      float cup = sort == 1.0 ? 0.95 : sort == 3.0 ? 0.7 : 0.22;
      float width = (sort == 0.0 ? 0.24 : sort == 1.0 ? 0.62 : 0.42) * sin(1.9 * petal.z + 0.5);
      at = head + (vec3(out2.x, cup * petal.z, out2.y) * petal.z + vec3(-out2.y, 0.0, out2.x) * petal.y * width) * size;
      // Lupins carry their petals up the stem.
      if (sort == 4.0) at -= head * 0.055 * petal.x;
      objectNormal = normalize(vec3(-out2.x * cup, 1.0, -out2.y * cup));
    }`,
    `
    vec3 transformed = vec3(root.x, ground.x - 0.02, root.y) + at * keep;
    vec3 leaf = toneAt(root).rgb;
    vec3 hue = sort == 0.0 ? vec3(0.86, 0.84, 0.76) : sort == 1.0 ? vec3(0.72, 0.05, 0.025) : sort == 2.0 ? vec3(0.09, 0.14, 0.62) : sort == 3.0 ? vec3(0.85, 0.6, 0.03) : sort == 4.0 ? vec3(0.32, 0.12, 0.55) : vec3(0.75, 0.3, 0.45);
    vColor = petal.x < -1.5 ? (sort == 1.0 ? vec3(0.03) : vec3(0.75, 0.5, 0.05)) : petal.x < -0.5 ? leaf * leaf * 0.8 : hue * (0.6 + 0.5 * petal.z) * (0.85 + 0.3 * h2.x);`
  );
  const bloom = layer((g) => {
    const position = [];
    const petal = [];
    const add = (i, points) => points.forEach((p) => (position.push(0, 0, i), petal.push(...p)));
    for (let i = 0; i < FLOWERS; i++) {
      add(i, [[-1, -1, 0], [-1, 1, 0], [-1, 0, 1]]);
      for (let k = 0; k < 8; k++) add(i, [[k, -0.4, 0.05], [k, 0.4, 0.05], [k, 1, 0.65], [k, -0.4, 0.05], [k, 1, 0.65], [k, -1, 0.65], [k, -1, 0.65], [k, 1, 0.65], [k, 0, 1]]);
      add(i, [[-2, -1, -0.6], [-2, 1, -0.6], [-2, 0, 1.1], [-2, -1, 0.6], [-2, 0, -1.1], [-2, 1, 0.6]]);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(position.length), 3));
    g.setAttribute('petal', new THREE.Float32BufferAttribute(petal, 3));
  }, flower, 1400);

  // ---------- The maps ----------
  const wrap = (v) => ((v % WIDE) + WIDE) % WIDE;
  const slots = Array.from({ length: WIDE * WIDE }, () => ({ i: NaN, j: NaN, ready: false, empty: true, low: 0, high: 0 }));
  const slotAt = (i, j) => slots[wrap(j) * WIDE + wrap(i)];
  const has = (i, j) => {
    const s = slotAt(i, j);
    return s.i === i && s.j === j && s.ready ? s : null;
  };
  let changed = false;
  function store(slot, soil, tone) {
    const [x0, z0] = [wrap(slot.i) * POINTS, wrap(slot.j) * POINTS];
    slot.empty = true;
    slot.low = Infinity;
    slot.high = -Infinity;
    for (let b = 0; b < POINTS; b++) {
      const from = b * POINTS * 4;
      const to = ((z0 + b) * COUNT + x0) * 4;
      soilMap.image.data.set(soil.subarray(from, from + POINTS * 4), to);
      soilTone.image.data.set(tone.subarray(from, from + POINTS * 4), to);
    }
    for (let n = 0; n < soil.length; n += 4) {
      slot.low = Math.min(slot.low, soil[n]);
      slot.high = Math.max(slot.high, soil[n]);
      if (soil[n + 2] > 0) slot.empty = false;
    }
    slot.ready = true;
    changed = true;
  }

  const spot = { y: 0, color: new THREE.Color(), height: 1, dense: 1, plume: 0, flowers: 0, bush: 0 };
  const soil = new Float32Array(POINTS * POINTS * 4);
  const tone = new Uint8Array(POINTS * POINTS * 4);
  function* fill(slot) {
    for (let b = 0, n = 0; b < POINTS; b++) {
      for (let a = 0; a < POINTS; a++, n += 4) {
        const x = slot.i * CHUNK + (a + 0.5) * texel;
        const z = slot.j * CHUNK + (b + 0.5) * texel;
        Object.assign(spot, { height: 1, dense: 1, plume: 0, flowers: 0 });
        const grows = sample(x, z, spot);
        packSoil(soil, tone, n, grows ? spot : null, terrain.getHeight(slot.i * CHUNK + a * texel, slot.j * CHUNK + b * texel));
      }
      yield;
    }
    store(slot, soil, tone);
  }

  const queue = [];
  let job = null;
  let waiting = 0;
  let ci = NaN;
  let cj = NaN;
  const around = [];
  const REACH = Math.floor((WIDE - 1) / 2);
  for (let j = -REACH; j <= REACH; j++) for (let i = -REACH; i <= REACH; i++) if (Math.hypot(i, j) * CHUNK < RADIUS + CHUNK * 1.5) around.push([i, j]);
  around.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  function follow(x, z) {
    const [i, j] = [Math.floor(x / CHUNK), Math.floor(z / CHUNK)];
    if (i === ci && j === cj) return;
    [ci, cj] = [i, j];
    queue.length = 0;
    for (const [a, b] of around) {
      const slot = slotAt(i + a, j + b);
      if (slot.i === i + a && slot.j === j + b) {
        if (!slot.ready && !slot.asked) queue.push([i + a, j + b]);
      } else queue.push([i + a, j + b]);
    }
  }
  const claim = ([i, j]) => Object.assign(slotAt(i, j), { i, j, ready: false, asked: true });
  function work(budget) {
    if (fetch) {
      while (queue.length && waiting < 24) {
        const slot = claim(queue.shift());
        const { i, j } = slot;
        waiting++;
        fetch(i * CHUNK, j * CHUNK, POINTS, texel).then((result) => {
          waiting--;
          if (slot.i === i && slot.j === j) store(slot, result.soil, result.tone);
        });
      }
      return;
    }
    const end = performance.now() + budget;
    while (performance.now() < end) {
      if (!job) {
        if (!queue.length) return;
        job = fill(claim(queue.shift()));
      }
      if (job.next().done) job = null;
    }
  }

  // ---------- What is in view ----------
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const box = new THREE.Box3();
  let on = false;
  let frame = 0;
  return {
    radius: RADIUS,
    /** Call every frame with the camera in the space of the group. */
    update(camera) {
      if (!camera) return;
      const { x, y, z } = camera.position;
      const high = y - Math.max(0, terrain.getHeight(x, z)) > RADIUS * (on ? 1.05 : 0.8); // apart, or it would blink
      if (high) {
        if (on) for (const l of [...layers, bloom]) l.mesh.visible = false;
        on = false;
        return;
      }
      follow(x, z);
      // On arrival the nearest ground is wanted at once, afterwards a little per frame will do.
      work(on ? 1.6 : 40);
      on = true;
      if (changed && (frame % 3 === 0 || frame < 3)) {
        soilMap.needsUpdate = soilTone.needsUpdate = true;
        changed = false;
      }
      frame++;
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const l of layers) l.count = 0;
      bloom.count = 0;
      for (const [a, b] of around) {
        const [i, j] = [ci + a, cj + b];
        const slot = has(i, j);
        if (!slot || slot.empty || !has(i + 1, j) || !has(i, j + 1) || !has(i + 1, j + 1)) continue;
        box.min.set(i * CHUNK, slot.low - 0.5, j * CHUNK);
        box.max.set((i + 1) * CHUNK, slot.high + 2.5, (j + 1) * CHUNK);
        if (!frustum.intersectsBox(box)) continue;
        const inside = Math.hypot(a, b) < 3.5;
        for (let v = 0; v < SPAN; v++) {
          for (let u = 0; u < SPAN; u++) {
            const [ti, tj] = [i * SPAN + u, j * SPAN + v];
            const [px, pz] = [ti * TILE, tj * TILE];
            const range = Math.hypot(Math.max(px - x, 0, x - px - TILE), Math.max(slot.low - y, 0, y - slot.high), Math.max(pz - z, 0, z - pz - TILE));
            if (range > RADIUS || range + TILE * 1.5 < inner * 0.72) continue;
            if (inside) {
              box.min.set(px, slot.low - 0.5, pz);
              box.max.set(px + TILE, slot.high + 2.5, pz + TILE);
              if (!frustum.intersectsBox(box)) continue;
            }
            let k = LEVELS.length - 1;
            while (range < LEVELS[k].from) k--;
            for (const l of range < 60 && !inner ? [layers[k], bloom] : [layers[k]]) {
              if (l.count >= l.most) continue;
              l.tiles.array[l.count * 2] = ti;
              l.tiles.array[l.count++ * 2 + 1] = tj;
            }
          }
        }
      }
      for (const l of [...layers, bloom]) {
        l.mesh.visible = l.count > 0;
        l.mesh.geometry.instanceCount = l.count;
        l.tiles.clearUpdateRanges();
        l.tiles.addUpdateRange(0, l.count * 2);
        l.tiles.needsUpdate = l.count > 0;
      }
    },
  };
}

/** Writes one point of the maps. Whole hundredths of flowers and the share of plumes go into one number. */
export function packSoil(soil, tone, n, spot, y) {
  soil[n] = y;
  if (!spot) {
    soil[n + 1] = soil[n + 2] = soil[n + 3] = 0;
    // Colour next to bare ground is still read by its neighbours.
    tone[n] = tone[n + 1] = 95;
    tone[n + 2] = 55;
    return;
  }
  soil[n + 1] = spot.height;
  soil[n + 2] = spot.dense ?? 1;
  soil[n + 3] = Math.round(Math.min(0.99, spot.flowers) * 100) + Math.min(0.98, spot.plume ?? 0);
  // Square roots keep the dark colours apart in eight bits.
  tone[n] = 255 * Math.sqrt(Math.min(1, spot.color.r));
  tone[n + 1] = 255 * Math.sqrt(Math.min(1, spot.color.g));
  tone[n + 2] = 255 * Math.sqrt(Math.min(1, spot.color.b));
}
