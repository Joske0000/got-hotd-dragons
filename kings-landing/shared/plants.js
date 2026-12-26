// Everything that grows, for any module: trees (trees.js, species.js), grass and flowers (grass.js) and the
// undergrowth between them. All of it is "soft": nothing lands on a plant (see WORLD_MODULE_CONTRACT.md).
import { createGrass } from './grass.js';
import { createPools } from './pools.js';
import { growShrub } from './species.js';
import { withSnow } from './trees.js';
import { windOf } from './wind.js';

export { TREE } from './species.js';
export { createTrees } from './trees.js';

/** Leafy material for hedges and the like: patches of light and shade and a ragged outline on any smooth shape. */
export function hedgeMaterial(kit) {
  const material = kit.material({ color: 0xffffff, roughness: 0.95 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLeaf;
        varying float vUp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUp = normal.y;
        #ifdef USE_INSTANCING
          vLeaf = (instanceMatrix * vec4(position, 1.0)).xyz;
        #else
          vLeaf = position;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLeaf;
        varying float vUp;
        float plantHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float plantNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(plantHash(i), plantHash(i + vec3(1, 0, 0)), f.x), mix(plantHash(i + vec3(0, 1, 0)), plantHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(plantHash(i + vec3(0, 0, 1)), plantHash(i + vec3(1, 0, 1)), f.x), mix(plantHash(i + vec3(0, 1, 1)), plantHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float leafRange = length(vViewPosition);
        float leafNear = 1.0 - smoothstep(60.0, 400.0, leafRange);
        float clump = plantNoise(vLeaf * 1.3);
        float leaves = leafNear > 0.0 ? mix(0.5, plantNoise(vLeaf * 9.0) * 0.6 + plantNoise(vLeaf * 21.0) * 0.4, leafNear) : 0.5;
        if (abs(dot(normalize(vViewPosition), normal)) < (0.12 + 0.6 * leaves * clump) * leafNear) discard;
        normal = normalize(normal + (vec3(leaves, plantNoise(vLeaf * 11.0 + 5.0), clump) - 0.5) * 1.3 * leafNear);
        diffuseColor.rgb *= (0.42 + 0.6 * clump + 0.95 * (leaves - 0.5)) * mix(0.55, 1.2, smoothstep(-0.9, 0.7, vUp));`);
  };
  material.customProgramCacheKey = () => 'hedge';
  return material;
}

/**
 * Grass, flowers and undergrowth round the camera.
 * sample(x, z, out) puts { y, color, height, dense?, plume?, flowers, bush, fern?, scrub?, snow? } of the ground
 * there into `out`, or returns false. `bush`, `fern` and `scrub` are chances per spot of a few square metres.
 * `fetch` can supply the maps of the grass from elsewhere (see grass.js); `texel` is how fine they are.
 */
export function createMeadow(THREE, kit, { terrain, trees, sample, fetch, quality = 'medium', radius, texel }) {
  const grass = createGrass(THREE, kit, { terrain, sample, fetch, quality, radius, texel });
  // Beyond it the meadow goes on in tufts, so it has no visible end.
  const wide = { high: 420, extreme: 640 }[quality];
  const field = wide && createGrass(THREE, kit, { terrain, sample, fetch, quality, radius: wide, texel: 4, inner: grass.radius });
  const RADIUS = { low: 50, medium: 85, high: 120, extreme: 150 }[quality] ?? 85;
  const SPACING = 2.6;
  const FLOOR = { low: 0, medium: 30, high: 45, extreme: 62 }[quality] ?? 30;
  const FINE = 1.45;
  const { pool, ...pools } = createPools(THREE, kit);
  const kinds = {
    bush: { pool: pool(kit.own(growShrub(THREE, 'bush')), trees.leaves, 2600, true), tones: ['#58763a', '#678240', '#4d6b34'], size: [0.9, 2.3] },
    fern: { pool: pool(kit.own(growShrub(THREE, 'fern')), trees.leaves, 3200, false), tones: ['#5f8438', '#72943f', '#527632'], size: [0.7, 1.5] },
    sapling: { pool: pool(kit.own(growShrub(THREE, 'sapling')), trees.leaves, 700, true), tones: ['#5f8038', '#6f8f40', '#52743a'], size: [1.3, 3.4] },
    herb: { pool: pool(kit.own(growShrub(THREE, 'herb')), trees.leaves, 2200, false), tones: ['#4f7634', '#628a3e', '#456a30'], size: [0.7, 1.4] },
    litter: { pool: pool(kit.own(growShrub(THREE, 'litter')), trees.leaves, 2400, false), tones: ['#7a5f3e', '#87704a', '#66533c', '#77704a'], size: [0.7, 1.3] },
    scrub: { pool: pool(kit.own(growShrub(THREE, 'scrub')), trees.leaves, 900, true), tones: ['#a39a5c', '#8f8d58', '#b3a066'], size: [0.5, 1.3] },
  };
  for (const kind of Object.values(kinds)) kind.tones = kind.tones.map((c) => new THREE.Color(c));

  const hash = (a, b, k) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const spot = { y: 0, color: new THREE.Color(), height: 1 };
  const { burn } = windOf(THREE);
  function put({ pool: to, tones, size: [least, most] }, x, y, z, a, b, c, snow, fade) {
    if (to.count >= to.capacity) return;
    const n = to.count++;
    const size = (least + (most - least) * b * b) * fade;
    const [cos, sin] = [Math.cos(a * 6.28) * size, Math.sin(a * 6.28) * size];
    to.matrix.set([cos, 0, -sin, 0, 0, size * (0.8 + 0.4 * c), 0, 0, sin, 0, cos, 0, x, y - 0.06, z, 1], n * 16);
    const t = tones[Math.floor(c * tones.length)];
    const shade = 1.05 + 0.55 * a;
    const [i, j] = [x + kit.group.matrixWorld.elements[12], z + kit.group.matrixWorld.elements[14]].map((v) => Math.floor(v / burn.CELL));
    const char = burn.inside(i, j) ? Math.round(burn.burnt(i, j) * 100) * 1000 : 0;
    to.color.set([withSnow(t.r * shade, snow) + char, t.g * shade, t.b * shade], n * 3);
  }
  function* sow(cx, cz, fx, fz) {
    const n = Math.ceil(RADIUS / SPACING);
    const [ix, iz] = [Math.round(cx / SPACING), Math.round(cz / SPACING)];
    for (let i = ix - n; i <= ix + n; i++) {
      for (let j = iz - n; j <= iz + n; j++) {
        // Positions are fixed in the world, so nothing jumps when the camera moves.
        const x = (i + hash(i, j, 1)) * SPACING;
        const z = (j + hash(i, j, 2)) * SPACING;
        const distance = Math.hypot(x - cx, z - cz);
        const roll = hash(i, j, 3);
        if (distance > RADIUS || roll > 0.75) continue;
        Object.assign(spot, { bush: 0, fern: 0, scrub: 0, snow: 0, wood: 0 });
        if (!sample(x, z, spot)) continue;
        // Thickets thin out with distance, so that they are full where one looks at them.
        const thin = 1 - 0.7 * (distance / RADIUS);
        spot.bush *= thin;
        spot.fern *= thin;
        const kind = roll < spot.bush ? kinds.bush : roll < spot.bush + spot.fern ? kinds.fern : roll < spot.bush + spot.fern + spot.scrub ? kinds.scrub : roll > 0.75 - 0.07 * spot.wood * thin ? kinds.sapling : null;
        if (kind) put(kind, x, spot.y, z, hash(i, j, 4), hash(i, j, 5), hash(i, j, 6), spot.snow, Math.min(1, (RADIUS - distance) / (RADIUS * 0.15)));
      }
      yield;
    }
    // Small things on the floor of a wood, close by only.
    const m = Math.ceil(FLOOR / FINE);
    const [jx, jz] = [Math.round(fx / FINE), Math.round(fz / FINE)];
    for (let i = jx - m; i <= jx + m; i++) {
      for (let j = jz - m; j <= jz + m; j++) {
        const roll = hash(i, j, 7);
        const x = (i + hash(i, j, 8)) * FINE;
        const z = (j + hash(i, j, 9)) * FINE;
        const distance = Math.hypot(x - fx, z - fz);
        if (distance > FLOOR || roll > 0.8) continue;
        Object.assign(spot, { wood: 0, snow: 0 });
        if (!sample(x, z, spot) || spot.wood < 0.2 || spot.snow > 0.4) continue;
        const patch = 0.5 + 0.25 * Math.sin(x / 5.3 + Math.sin(z / 7.1) * 2) + 0.25 * Math.sin(z / 4.7 + Math.sin(x / 8.3) * 2);
        const green = (0.08 + 0.5 * patch) * spot.wood;
        const kind = roll < green ? kinds.herb : roll < green + 0.42 * spot.wood ? kinds.litter : null;
        if (kind) put(kind, x, spot.y + (kind === kinds.litter ? 0.05 : 0), z, hash(i, j, 10), hash(i, j, 11), hash(i, j, 12), spot.snow, Math.min(1, (FLOOR - distance) / (FLOOR * 0.25)));
      }
      yield;
    }
  }

  const last = { x: Infinity, z: Infinity, on: false, marks: 0, wait: 0 };
  const forward = new THREE.Vector3();
  return {
    update(camera) {
      if (!camera) return;
      grass.update(camera);
      field?.update(camera);
      const { x, y, z } = camera.position;
      const on = y - Math.max(0, terrain.getHeight(x, z)) < (last.on ? 125 : 90); // apart, or it would blink
      if (!on) {
        if (last.on) pools.clear();
        last.on = false;
        return;
      }
      camera.getWorldDirection(forward).setY(0).normalize();
      const cx = x + forward.x * RADIUS * 0.6;
      const cz = z + forward.z * RADIUS * 0.6;
      const moved = Math.hypot(cx - last.x, cz - last.z);
      if (pools.busy() && moved < RADIUS) return pools.step(1);
      // Where it burns the bushes have to be looked at again now and then.
      const burning = burn.marks !== last.marks && ++last.wait > 45;
      if (last.on && moved < 13 && !burning) return;
      Object.assign(last, { marks: burn.marks, wait: 0 });
      const now = moved > RADIUS;
      Object.assign(last, { x: cx, z: cz, on });
      pools.start(sow(cx, cz, x + forward.x * FLOOR * 0.55, z + forward.z * FLOOR * 0.55), { now });
    },
  };
}
