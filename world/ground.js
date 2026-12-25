// Draws the shared land round the camera: ground in squares that get finer the closer they are, trees, grass, and
// a ring of standing stones at every place that is still to be built. All numbers come from land.js by way of
// two workers, so nothing here holds up a frame.
import { createKit, createRandom } from '../kings-landing/shared/kit.js';
import { createTrees, createMeadow } from '../kings-landing/shared/plants.js';

const RES = 48; // cells along the side of a square
const ROOT = 28800; // metres, the largest squares
const LEAF = 450; // the smallest
const SPLIT = 1.6; // a square is divided when it is nearer than this many times its size
const FINE_LEAF = 112.5; // the same two for regions that are built on the shared ground
const FINE_SPLIT = 2.8;
const BLOCK = 1440; // squares of trees
const REACH = 260; // metres from the shore up to which the sea knows its distance

function createWorkers(url, start) {
  let next = 0;
  // The first worker keeps the ground coming, the second does the long jobs.
  const slots = [0, 1].map(() => {
    const slot = { worker: null, open: new Map(), tries: 0, timer: 0 };
    const run = () => {
      const worker = (slot.worker = new Worker(url, { type: 'module' }));
      let ready = false;
      // Without its land the world is empty, so a worker that could not be loaded is started again, with all its jobs.
      const fail = (reason) => {
        if (slot.worker !== worker) return;
        if (ready || slot.tries >= 6) {
          console.error('land worker:', reason ?? 'could not be loaded');
          return;
        }
        worker.terminate();
        slot.worker = null;
        slot.timer = setTimeout(run, 300 * 2 ** slot.tries++);
      };
      worker.onerror = (e) => fail(e.message);
      worker.onmessage = ({ data: { id, result, state, reason } }) => {
        if (state === 'failed') fail(reason);
        else if (state === 'ready') ready = true;
        else {
          slot.open.get(id).resolve(result);
          slot.open.delete(id);
        }
      };
      worker.postMessage({ job: 'start', options: start });
      for (const [id, { job, options }] of slot.open) worker.postMessage({ id, job, options });
    };
    run();
    return slot;
  });
  return {
    ask: (job, options, which = 0) =>
      new Promise((resolve) => {
        const { open, worker } = slots[which];
        open.set(++next, { resolve, job, options });
        worker?.postMessage({ id: next, job, options });
      }),
    dispose() {
      for (const slot of slots) {
        clearTimeout(slot.timer);
        slot.worker?.terminate();
        slot.worker = null;
      }
    },
  };
}

/** Soft, seamless clouds of grey: slope in red and green, value in blue. */
function detailMap(THREE, size = 256) {
  const random = createRandom(97);
  const data = new Uint8Array(size * size * 4);
  const fields = [0, 1, 2].map(() => new Float32Array(size * size));
  for (let w = 0; w < 110; w++) {
    const count = 3 + 26 * random() ** 1.5;
    const angle = random() * Math.PI * 2;
    const [kx, kz] = [Math.round(Math.cos(angle) * count), Math.round(Math.sin(angle) * count)];
    const k = Math.hypot(kx, kz);
    if (!k) continue;
    const a = k ** -1.25;
    const phase = random() * 6.28;
    for (let j = 0, n = 0; j < size; j++) {
      for (let i = 0; i < size; i++, n++) {
        const t = ((kx * i + kz * j) / size) * Math.PI * 2 + phase;
        const c = Math.cos(t) * a;
        fields[0][n] += c * kx;
        fields[1][n] += c * kz;
        fields[2][n] += Math.sin(t) * a;
      }
    }
  }
  fields.forEach((f, c) => {
    const spread = 2.6 * Math.sqrt(f.reduce((sum, v) => sum + v * v, 0) / f.length);
    for (let n = 0; n < f.length; n++) data[n * 4 + c] = Math.max(0, Math.min(255, 127.5 + (127.5 * f[n]) / spread));
  });
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

function groundMaterial(THREE, kit, { eye, holes }) {
  const detail = kit.own(detailMap(THREE));
  const material = kit.material({ vertexColors: true, roughness: 1 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { landEye: eye, landHoles: holes, landDetail: { value: detail } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float low;
        attribute vec4 grow;
        uniform vec3 landEye;
        uniform float landSize;
        varying vec3 vLand;
        varying vec3 vUp;
        varying vec3 vGrow;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // Far squares take over from near ones without a jump: heights slide to the coarser grid first.
        vec3 landAt = (modelMatrix * vec4(position, 1.0)).xyz;
        transformed.y = mix(position.y, low, smoothstep(1.45, 1.95, distance(landAt, landEye) / (float(${SPLIT}) * landSize)));
        vLand = vec3(landAt.x, transformed.y, landAt.z);
        vUp = normal;
        vGrow = grow.rgb;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D landDetail;
        uniform vec4 landHoles[4];
        varying vec3 vLand;
        varying vec3 vUp;
        varying vec3 vGrow;
        vec4 landMix(vec2 p, float size, float which) {
          vec4 a = texture2D(landDetail, mat2(0.8, 0.6, -0.6, 0.8) * p / size);
          vec4 b = texture2D(landDetail, mat2(0.29, -0.957, 0.957, 0.29) * p / (size * 1.37));
          return mix(a, b, smoothstep(0.35, 0.65, which));
        }
        vec2 landHash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `
        // Regions that are loaded bring their own ground.
        for (int i = 0; i < 4; i++) {
          vec4 hole = landHoles[i];
          if (vLand.x > hole.x && vLand.z > hole.y && vLand.x < hole.z && vLand.z < hole.w) discard;
        }
        #include <color_fragment>
        float landRange = length(vViewPosition);
        vec2 p = vLand.xz;
        // Every size is two copies turned apart and mixed by a third, and it fades out before its repeats could
        // line up into a pattern in the distance.
        vec4 d4 = texture2D(landDetail, p / 5300.0);
        vec4 d3 = landMix(p, 730.0, d4.b);
        vec4 d2 = mix(vec4(0.5), landMix(p + 40.0, 97.0, d3.b), 1.0 - smoothstep(700.0, 2600.0, landRange));
        vec4 d1 = mix(vec4(0.5), landMix(p, 13.0, d3.r), 1.0 - smoothstep(90.0, 420.0, landRange));
        float mottle = d1.b * 0.22 + d2.b * 0.3 + d3.b * 0.28 + d4.b * 0.2;
        float steep = 1.0 - normalize(vUp).y;

        // Fields: patches with straight edges, each with its own crop.
        float near = 1.0 - smoothstep(4000.0, 9000.0, landRange);
        if (vGrow.b > 0.03 && near > 0.0) {
          vec2 q = p / 150.0 + (d4.rg - 0.5) * 1.5;
          vec2 base = floor(q);
          vec2 owner = base;
          float first = 9.0, second = 9.0;
          for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
            vec2 c = base + vec2(float(a), float(b));
            vec2 o = c + 0.15 + 0.7 * landHash(c) - q;
            float far = max(abs(o.x * 0.9 + o.y * 0.25), abs(o.y * 0.9 - o.x * 0.25));
            if (far < first) { second = first; first = far; owner = c; } else second = min(second, far);
          }
          float crop = landHash(owner + 17.0).x;
          vec3 tone = crop < 0.25 ? vec3(0.17, 0.21, 0.045) : crop < 0.45 ? vec3(0.25, 0.23, 0.07) : crop < 0.6 ? vec3(0.32, 0.27, 0.09) : crop < 0.72 ? vec3(0.17, 0.12, 0.065) : crop < 0.88 ? vec3(0.12, 0.19, 0.045) : vec3(0.2, 0.24, 0.08);
          tone *= mix(0.55, 1.0, smoothstep(0.02, 0.075, second - first));
          diffuseColor.rgb = mix(diffuseColor.rgb, tone, vGrow.b * near * 0.8 * (1.0 - smoothstep(0.03, 0.1, steep)));
        }
        diffuseColor.rgb *= mix(vec3(0.62, 0.66, 0.6), vec3(1.4, 1.34, 1.28), mottle);
        // Tree tops from afar: light and shade.
        diffuseColor.rgb *= mix(1.0, 0.45 + 1.1 * d2.b, vGrow.g * 0.8);

        // Rock where it is too steep for soil, in tilted layers.
        float bare = smoothstep(0.13, 0.27, steep + (d2.b - 0.5) * 0.14 + (d3.b - 0.5) * 0.08);
        float fold = (d3.b - 0.5) * 60.0;
        vec4 strata = mix(vec4(0.5), texture2D(landDetail, vec2((p.x - p.y) / 1900.0, (vLand.y + 0.16 * p.x + fold) / 310.0)), 1.0 - 0.6 * smoothstep(3000.0, 9000.0, landRange));
        vec3 stone = mix(vec3(0.085, 0.076, 0.066), vec3(0.25, 0.225, 0.195), strata.b * 0.6 + d1.b * 0.15 + d2.b * 0.25);
        diffuseColor.rgb = mix(diffuseColor.rgb, stone, bare);
        // Snow lies on everything that is not a cliff.
        float snow = smoothstep(0.32, 0.6, vGrow.r + (d2.b - 0.5) * 0.35 + (d3.b - 0.5) * 0.3) * (1.0 - smoothstep(0.17, 0.33, steep + (d2.b - 0.5) * 0.12)) * (1.0 - 0.35 * vGrow.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.7, 0.745, 0.8) * (0.86 + 0.2 * mottle), snow);
        // Wet sand at the water's edge.
        diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.1, 1.7, vLand.y + d1.b));`)
      .replace('#include <normal_fragment_maps>', `
        float rough = mix(0.16, 0.6, bare) * (1.0 - 0.6 * snow);
        vec2 bumps = (d1.rg - 0.5) * 0.55 * (1.0 - smoothstep(60.0, 500.0, landRange)) + (d2.rg - 0.5) * 0.7 + (d3.rg - 0.5) * 0.45 * bare;
        normal = normalize((viewMatrix * vec4(normalize(normalize(vUp) - vec3(bumps.x, 0.0, bumps.y) * rough), 0.0)).xyz);`);
    material.userData.shader = shader;
  };
  return material;
}

/**
 * @param options.map parsed map.json, options.land from createLand(map, regions)
 * @param options.regions the regions of the world; those with modules_ loaded cover the ground with their own
 */
export function createGround(THREE, { scene, map, land, regions, quality = 'medium' }) {
  const kit = createKit(THREE, 'land');
  scene.add(kit.group);
  const workers = createWorkers(new URL('./land-worker.js', import.meta.url), {
    map,
    regions: regions.map(({ origin, half_size, place, layout, base, terrain_path }) => ({ origin, half_size, place, layout, terrain: base + terrain_path })),
  });

  // ---------- Ground ----------
  const eye = { value: new THREE.Vector3() };
  const holes = { value: Array.from({ length: 4 }, () => new THREE.Vector4(1, 1, 0, 0)) };
  const template = groundMaterial(THREE, kit, { eye, holes });
  // One material per size of square: the shader needs to know the size.
  const materials = new Map();
  const guests = regions.filter((r) => r.ground === 'shared');
  const careful = (x, z, size) => guests.some(({ origin: [ox, oz], half_size: [w, d] }) => x < ox + w && x + size > ox - w && z < oz + d && z + size > oz - d);
  const materialFor = (size) => {
    if (!materials.has(size)) {
      const material = kit.own(template.clone());
      material.onBeforeCompile = (shader, renderer) => {
        template.onBeforeCompile(shader, renderer);
        shader.uniforms.landSize = { value: size };
      };
      material.customProgramCacheKey = () => 'shared-land';
      materials.set(size, material);
    }
    return materials.get(size);
  };
  const side = RES + 1;
  const faces = [];
  for (let j = 0; j < RES; j++) {
    for (let i = 0; i < RES; i++) {
      const a = j * side + i;
      faces.push(a, a + side, a + 1, a + side, a + side + 1, a + 1);
    }
  }
  for (let e = 0; e < 4; e++) {
    for (let i = 0; i < RES; i++) {
      const [a, b] = [i, i + 1].map((k) => [k, side * RES + k, k * side, k * side + RES][e]);
      const c = side * side + e * side + i;
      if (e === 0 || e === 3) faces.push(a, b, c, b, c + 1, c);
      else faces.push(a, c, b, b, c, c + 1);
    }
  }
  const index = new THREE.BufferAttribute(new Uint16Array(faces), 1);

  const tiles = new Map();
  let asked = 0;
  let turn = 0;
  function tile(x, z, size) {
    const key = `${size},${x},${z}`;
    let entry = tiles.get(key);
    if (!entry) tiles.set(key, (entry = { x, z, size, fine: careful(x, z, size), state: 'new', mesh: null, used: 0 }));
    entry.used = turn;
    return entry;
  }
  async function build(entry) {
    entry.state = 'asked';
    asked++;
    const data = await workers.ask('tile', { x: entry.x, z: entry.z, size: entry.size, res: RES });
    asked--;
    entry.state = 'ready';
    if (data.empty) return;
    const g = new THREE.BufferGeometry();
    for (const [name, width] of [['position', 3], ['normal', 3], ['color', 3], ['low', 1]]) g.setAttribute(name, new THREE.BufferAttribute(data[name], width));
    g.setAttribute('grow', new THREE.BufferAttribute(data.grow, 4, true));
    g.setIndex(index);
    g.computeBoundingSphere();
    // The shader slides between grids at a distance that follows from the size and from how early squares divide.
    const mesh = new THREE.Mesh(g, materialFor(entry.fine ? (entry.size * FINE_SPLIT) / SPLIT : entry.size));
    mesh.position.set(entry.x, 0, entry.z);
    mesh.updateMatrixWorld();
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.visible = false;
    kit.group.add(mesh);
    entry.mesh = mesh;
  }

  let missing = [];
  function visit(x, z, size) {
    const entry = tile(x, z, size);
    const { x: ex, y: ey, z: ez } = eye.value;
    const d = Math.hypot(Math.max(x - ex, 0, ex - x - size), Math.max(z - ez, 0, ez - z - size), Math.max(0, ey - 1200));
    if (entry.state !== 'ready') {
      if (entry.state === 'new') missing.push([entry, d / size]);
      return false;
    }
    if (size > (entry.fine ? FINE_LEAF : LEAF) && d < (entry.fine ? FINE_SPLIT : SPLIT) * size && (entry.mesh || size > 3600)) {
      const half = size / 2;
      const parts = [[x, z], [x + half, z], [x, z + half], [x + half, z + half]];
      const before = shown.length;
      let whole = true;
      for (const [px, pz] of parts) whole = visit(px, pz, half) && whole;
      if (whole) return true;
      shown.length = before; // not all quarters are here yet: keep the whole square for now
    }
    shown.push(entry);
    return true;
  }
  let shown = [];
  function layGround() {
    turn++;
    for (const entry of shown) if (entry.mesh) entry.mesh.visible = false;
    shown = [];
    missing = [];
    for (let x = -land.half; x < land.half; x += ROOT) for (let z = -land.half; z < land.half; z += ROOT) visit(x, z, ROOT);
    for (const entry of shown) if (entry.mesh) entry.mesh.visible = true;
    missing.sort((a, b) => a[1] - b[1]);
    for (const [entry] of missing) {
      if (asked >= 6) break;
      build(entry);
    }
    if (tiles.size > 700) {
      for (const [key, entry] of tiles) {
        if (entry.state !== 'ready' || turn - entry.used < 600) continue;
        if (entry.mesh) {
          kit.group.remove(entry.mesh);
          entry.mesh.geometry.dispose();
        }
        tiles.delete(key);
      }
    }
  }

  // ---------- Distance to the coast, for shallows and surf ----------
  const FINE = { count: 512, size: 6144 };
  const texture = (count) => {
    const map = kit.own(new THREE.DataTexture(new Uint16Array(count * count * 2).fill(THREE.DataUtils.toHalfFloat(1)), count, count, THREE.RGFormat, THREE.HalfFloatType));
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  };
  const fine = texture(FINE.count);
  const coarse = texture(1024);
  const shore = {
    map: { value: fine },
    bounds: { value: new THREE.Vector4(1e7, 1e7, 1, 1) },
    reach: { value: REACH },
    wide: { value: coarse },
    wideBounds: { value: new THREE.Vector4(-land.half, -land.half, land.half * 2, land.half * 2) },
  };
  const fill = (map, data) => {
    const { data: to } = map.image;
    for (let i = 0; i < data.length; i++) to[i] = THREE.DataUtils.toHalfFloat(data[i]);
    map.needsUpdate = true;
  };
  workers.ask('shore', { x: -land.half, z: -land.half, size: land.half * 2, count: 1024, reach: REACH, open: 700 }, 1).then(({ data }) => fill(coarse, data));
  const coast = { x: Infinity, z: Infinity, busy: false };
  async function layShore() {
    const { x, z } = eye.value;
    if (coast.busy || Math.hypot(x - coast.x, z - coast.z) < 700) return;
    coast.busy = true;
    const step = FINE.size / FINE.count;
    const [cx, cz] = [Math.round(x / step) * step, Math.round(z / step) * step];
    const { data } = await workers.ask('shore', { x: cx - FINE.size / 2, z: cz - FINE.size / 2, size: FINE.size, count: FINE.count, reach: REACH }, 1);
    fill(fine, data);
    shore.bounds.value.set(cx - FINE.size / 2, cz - FINE.size / 2, FINE.size, FINE.size);
    Object.assign(coast, { x: cx, z: cz, busy: false });
  }

  // ---------- Trees and grass ----------
  const forest = createTrees(THREE, kit, [], { terrain: land, quality, streaming: true });
  const VIEW = { low: 2200, medium: 3600, high: 4600 }[quality] ?? 3600;
  const blocks = new Map();
  let planting = 0;
  async function plant(key, x, z) {
    const block = { x, z, trees: null, gone: false };
    blocks.set(key, block);
    planting++;
    const { list } = await workers.ask('trees', { x, z, size: BLOCK });
    planting--;
    if (block.gone || !list.length) return;
    const trees = [];
    for (let i = 0; i < list.length; i += 7) trees.push({ x: list[i], y: list[i + 1], z: list[i + 2], kind: list[i + 3], size: list[i + 4], ry: list[i + 5], tint: list[i + 6] });
    // In any order, so that a part of the list is an even thinning of the whole.
    const random = createRandom(trees.length);
    for (let i = trees.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [trees[i], trees[j]] = [trees[j], trees[i]];
    }
    block.count = trees.length;
    block.trees = forest.add(trees);
  }
  function layForest() {
    const { x, y, z } = eye.value;
    const view = y > 2300 ? 0 : VIEW;
    const away = (b) => Math.hypot(b.x + BLOCK / 2 - x, b.z + BLOCK / 2 - z);
    for (const [key, block] of blocks) {
      if (away(block) > VIEW + BLOCK * 1.3) {
        block.gone = true;
        block.trees?.remove();
        blocks.delete(key);
      } else if (block.trees) {
        const d = away(block);
        block.trees.mesh.visible = d < view + BLOCK * 0.8;
        block.trees.mesh.count = Math.ceil(block.count * (d < 2100 ? 1 : d < 3100 ? 0.7 : 0.45));
      }
    }
    if (!view) return;
    const wanted = [];
    for (let i = Math.floor((x - view) / BLOCK); i * BLOCK < x + view; i++) {
      for (let j = Math.floor((z - view) / BLOCK); j * BLOCK < z + view; j++) {
        const spot = { x: i * BLOCK, z: j * BLOCK };
        if (!blocks.has(`${i},${j}`) && away(spot) < view + BLOCK * 0.5) wanted.push([away(spot), `${i},${j}`, spot]);
      }
    }
    wanted.sort((a, b) => a[0] - b[0]);
    for (const [, key, spot] of wanted.slice(0, 2 - planting)) plant(key, spot.x, spot.z);
  }

  const soil = {};
  const covered = (x, z, margin = 0) => regions.some((r) => r.covers && Math.abs(x - r.origin[0]) < r.half_size[0] + margin && Math.abs(z - r.origin[1]) < r.half_size[1] + margin);
  const meadow = createMeadow(THREE, kit, {
    terrain: land,
    trees: forest,
    quality,
    sample(x, z, out) {
      if (covered(x, z)) return false;
      if (guests.some((r) => r.terrain.bare?.(x - r.origin[0], z - r.origin[1]) > 0.35)) return false;
      const h = land.getHeight(x, z);
      if (h < 2.2 || h > 900) return false;
      const slope = Math.hypot(land.getHeight(x + 2, z) - h, land.getHeight(x, z + 2) - h) / 2;
      if (slope > 0.5) return false;
      land.describe(x, z, h, soil);
      const warm = land.warmth(x, z, h);
      // Tufts grow thin in snow and sand.
      const thin = Math.max(soil.snow * 1.4, soil.r > 0.3 ? (soil.r - 0.3) * 4 : 0);
      if (thin > 0.95 || Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1 < thin) return false;
      out.y = h;
      out.color.setRGB(soil.r, soil.g, soil.b);
      out.height = h < 5 ? 1.7 : soil.wood > 0.4 ? 0.75 : warm < 0.3 ? 0.7 : 1.05;
      out.flowers = soil.wood > 0.3 || warm < 0.28 || warm > 0.75 ? 0.01 : 0.14;
      out.bush = soil.wood > 0.4 ? 0.035 : 0.008;
      return true;
    },
  });

  // ---------- Standing stones at places still to be built ----------
  const random = createRandom(5);
  const stone = kit.own(new THREE.IcosahedronGeometry(1, 2));
  {
    // A weathered pillar: drawn out, flattened and dented.
    const p = stone.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const dent = 1 + 0.09 * Math.sin(v.x * 5 + v.y * 3) + 0.07 * Math.sin(v.z * 7 - v.y * 4);
      p.setXYZ(i, Math.sign(v.x) * Math.abs(v.x) ** 0.65 * dent, Math.sign(v.y) * Math.abs(v.y) ** 0.8, Math.sign(v.z) * Math.abs(v.z) ** 0.65 * dent);
    }
    stone.computeVertexNormals();
  }
  const open = land.sites;
  const granite = kit.material({ color: '#8b8880', roughness: 0.95 });
  const glow = kit.material({ color: '#000000', emissive: '#ffb35c', emissiveIntensity: 2.4 });
  for (const site of open) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const [x, z] = [site.x + Math.cos(a) * 62, site.z + Math.sin(a) * 62];
      const tall = random.range(7, 11);
      const y = land.getHeight(x, z);
      kit.add(stone, granite, { x, y: y + tall * 0.72, z, sx: 3.2, sy: tall, sz: 1.9, ry: Math.PI / 2 - a + random.range(-0.15, 0.15), rz: random.range(-0.06, 0.06) });
      // A small fire bowl at the foot of every stone.
      kit.add(stone, glow, { x: x - Math.cos(a) * 5, y: y + 1.2, z: z - Math.sin(a) * 5, sx: 0.7, sy: 1.1, sz: 0.7 });
    }
  }
  const { update: _, dispose } = kit.finish();

  let wait = 0;
  return {
    shore,
    workers,
    /** Call every frame. */
    update(dt, { camera, time }) {
      eye.value.copy(camera.position);
      let n = 0;
      for (const region of regions) {
        if (n === 4 || !region.covers) continue;
        const [x, z] = region.origin;
        const [w, d] = region.half_size;
        holes.value[n++].set(x - w + 3, z - d + 3, x + w - 3, z + d - 3);
      }
      for (; n < 4; n++) holes.value[n].set(1, 1, 0, 0);
      if ((wait -= dt) <= 0) {
        wait = 0.12;
        layGround();
        layForest();
        layShore();
      }
      forest.update(camera, time);
      meadow.update(camera);
    },
    /** Resolves when the ground, coast and trees round a point are there, or after `limit` milliseconds. */
    async settle(position, limit = 9000) {
      const end = performance.now() + limit;
      eye.value.copy(position);
      do {
        layGround();
        layForest();
        layShore();
        await new Promise((resolve) => setTimeout(resolve, 30));
      } while (performance.now() < end && (missing.length || asked || planting || coast.busy || Math.hypot(position.x - coast.x, position.z - coast.z) > 700));
    },
    dispose() {
      workers.dispose();
      scene.remove(kit.group);
      dispose();
    },
  };
}
