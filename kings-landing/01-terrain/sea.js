// Water surface. Long waves really lift the surface round the camera, sharpen towards their crests, and rear up
// and break where they reach the coast; the small ones come from a tile of real wave shapes laid over the sea
// at several sizes. On top of that: clear shallows, lace-like foam, light shining through the crests, reflected
// sky and glitter of the sun.
// The open sea of the world uses it too, so there is no seam at the edge of the region.
import { createRandom } from '../shared/kit.js';

const SIZE = 512;
const RADIUS = 1600; // metres round the camera in which the surface moves
let tile = null; // the same numbers for every water, worked out once

/** A seamless patch of sea: slope (red, green), height (blue) and a web of foam (alpha). */
function seaTile(half) {
  if (tile) return tile;
  const random = createRandom(4711);
  const sine = Float32Array.from({ length: SIZE }, (_, i) => Math.sin((i / SIZE) * Math.PI * 2));
  const waves = [];
  while (waves.length < 80) {
    // Whole numbers of waves across the patch keep it seamless. Most run with the wind, short ones any way.
    const count = 2 + 32 * random() ** 1.6;
    const angle = Math.PI + (random() + random() - 1) * (0.7 + count * 0.05);
    const [kx, kz] = [Math.round(Math.cos(angle) * count), Math.round(Math.sin(angle) * count)];
    const k = Math.hypot(kx, kz);
    if (k > 1) waves.push([kx, kz, k ** -1.55, Math.floor(random() * SIZE)]);
  }
  const fields = [0, 1, 2].map(() => new Float32Array(SIZE * SIZE));
  for (const [kx, kz, a, phase] of waves) {
    for (let j = 0, n = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE; i++, n++) {
        const w = (kx * i + kz * j + phase) & (SIZE - 1);
        const slope = a * sine[(w + SIZE / 4) & (SIZE - 1)];
        fields[0][n] += slope * kx;
        fields[1][n] += slope * kz;
        fields[2][n] += a * sine[w];
      }
    }
  }
  // Bubbles leave a web: bright where two cells meet.
  const web = new Float32Array(SIZE * SIZE);
  for (const [cells, weight] of [[9, 0.6], [23, 0.4]]) {
    const dots = Array.from({ length: cells * cells }, () => [random(), random()]);
    for (let j = 0, n = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE; i++, n++) {
        const [x, z] = [(i / SIZE) * cells, (j / SIZE) * cells];
        let first = 9;
        let second = 9;
        for (let u = Math.floor(x) - 1; u <= Math.floor(x) + 1; u++) {
          for (let v = Math.floor(z) - 1; v <= Math.floor(z) + 1; v++) {
            const dot = dots[((v + cells) % cells) * cells + ((u + cells) % cells)];
            const d = Math.hypot(u + dot[0] - x, v + dot[1] - z);
            if (d < first) [first, second] = [d, first];
            else if (d < second) second = d;
          }
        }
        web[n] += weight * Math.max(0, 1 - (second - first) * 2.1);
      }
    }
  }
  tile = new Uint16Array(SIZE * SIZE * 4);
  const spread = fields.map((f) => 3 * Math.sqrt(f.reduce((sum, v) => sum + v * v, 0) / f.length));
  for (let n = 0; n < SIZE * SIZE; n++) {
    for (let c = 0; c < 3; c++) tile[n * 4 + c] = half(0.5 + (0.5 * fields[c][n]) / spread[c]);
    tile[n * 4 + 3] = half(Math.min(1, web[n]));
  }
  return tile;
}

/**
 * material(params) makes a MeshStandardMaterial.
 *   shore  { map, bounds: [x, z, width, depth], reach }  distance to the nearest land and how open the water is
 *   swell  true for a fine mesh round the camera whose vertices really rise and fall
 */
export function createWater(THREE, material, { shore = null, swell = false } = {}) {
  const clock = { value: 0 };
  const map = new THREE.DataTexture(seaTile(THREE.DataUtils.toHalfFloat), SIZE, SIZE, THREE.RGBAFormat, THREE.HalfFloatType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  const water = material({ color: '#ffffff', roughness: 0.1, metalness: 0 });
  water.addEventListener('dispose', () => map.dispose());
  const defines = `${shore ? '#define SEA_SHORE\n' : ''}${swell ? `#define SEA_SWELL\n#define SEA_RADIUS ${RADIUS.toFixed(1)}\n` : ''}`;
  const common = `
    uniform float seaTime;
    varying vec3 vSea;
    #ifdef SEA_SHORE
      uniform sampler2D seaShore;
      uniform vec4 seaBounds;
      uniform float seaReach;
      vec2 seaLand(vec2 p) { return texture2D(seaShore, (p - seaBounds.xy) / seaBounds.zw).rg * vec2(seaReach, 1.0); }
    #else
      vec2 seaLand(vec2 p) { return vec2(1000.0, 1.0); }
    #endif
    // Height (x) and slope (yz) of a long wave: narrow crests, wide troughs. Waves too short for a mesh whose
    // points lie 'gap' metres apart are left out, or the mesh would jump about.
    vec3 seaWave(vec2 p, vec2 d, float len, float a, float gap) {
      float k = 6.28318 / len;
      float w = dot(p, d) * k - seaTime * sqrt(9.8 * k) * 0.85;
      float crest = exp(sin(w) - 1.0) * 2.0;
      return vec3(a * (crest - 0.93), a * k * crest * cos(w) * d) * smoothstep(2.0, 4.0, len / gap);
    }
    vec3 seaSwell(vec2 p, float gap) {
      vec2 q = p + 13.0 * vec2(sin(p.y * 0.011), cos(p.x * 0.009)) + 5.0 * vec2(sin(p.y * 0.037 + 1.0), cos(p.x * 0.031));
      return seaWave(q, vec2(-0.94, 0.34), 97.0, 1.45, gap) + seaWave(q, vec2(-0.77, -0.64), 59.0, 0.88, gap) + seaWave(q, vec2(-0.99, 0.12), 37.0, 0.56, gap)
        + seaWave(q, vec2(-0.42, 0.91), 25.0, 0.32, gap) + seaWave(q, vec2(-0.6, -0.8), 15.5, 0.19, gap) + seaWave(q, vec2(-0.87, 0.5), 9.5, 0.1, gap);
    }
    // Waves come in groups, and gusts darken whole stretches of water.
    float seaGust(vec2 p) {
      return 0.5 + 0.25 * sin(p.x * 0.0047 + 1.7 * sin(p.y * 0.0031) + seaTime * 0.02) + 0.25 * sin(p.y * 0.0071 - p.x * 0.0023 + 1.3 * sin(p.x * 0.0052));
    }
    // Calm along the banks and in the river, lively out at sea.
    float seaForce(vec2 land, float gust) { return (0.05 + 0.95 * smoothstep(25.0, 260.0, land.x)) * mix(0.1, 1.0, land.y) * (0.6 + 0.6 * gust); }
    // Breakers run towards the land: 0 at the foot of the steep front, then the crest, then the long back.
    float seaBeat(float land, vec2 p) {
      return fract(land / 31.0 + seaTime * 0.16 + 0.4 * sin(p.x * 0.017 + p.y * 0.011) + 0.22 * sin(p.y * 0.031 - p.x * 0.023) + 0.05 * sin(p.x * 0.13 + p.y * 0.09));
    }
    float seaBreaker(vec2 land, vec2 p) {
      float beat = seaBeat(land.x, p);
      float shape = smoothstep(0.0, 0.1, beat) * (1.0 - smoothstep(0.1, 0.62, beat));
      float reach = smoothstep(1.0, 16.0, land.x) * (1.0 - smoothstep(34.0, 95.0, land.x));
      return 2.1 * shape * reach * land.y * (0.62 + 0.24 * sin(p.x * 0.043 + p.y * 0.029 + seaTime * 0.1) + 0.2 * sin(p.y * 0.091 - p.x * 0.063 - seaTime * 0.07));
    }`;

  water.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = clock;
    shader.uniforms.seaTile = { value: map };
    if (shore) Object.assign(shader.uniforms, { seaShore: { value: shore.map }, seaBounds: { value: shore.bounds }, seaReach: { value: shore.reach } });
    shader.vertexShader = defines + shader.vertexShader
      .replace('#include <common>', `#include <common>\n${common}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSea = (modelMatrix * vec4(position, 1.0)).xyz;
        #ifdef SEA_SWELL
          float out2 = length(position.xz);
          float edge = 1.0 - smoothstep(0.7, 0.98, out2 / SEA_RADIUS);
          vec2 land = seaLand(vSea.xz);
          vec3 lift = seaSwell(vSea.xz, 0.3 + out2 * 0.027);
          float force = seaForce(land, seaGust(vSea.xz)) * edge;
          transformed.y += 0.05 + max(0.0, lift.x + 2.3) * force + seaBreaker(land, vSea.xz) * edge;
          // The surface is drawn together under the crests, which makes them steep.
          transformed.xz += lift.yz * -5.0 * force;
        #endif`);
    shader.fragmentShader = defines + shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D seaTile;
        ${common}
        // The tile at one size, turned so that its repeats never line up with those of the other sizes.
        vec4 seaPatch(vec2 p, float size, float turn, vec2 drift, out vec2 slope) {
          float c = cos(turn), s = sin(turn);
          vec4 t = texture2D(seaTile, (mat2(c, s, -s, c) * p + drift * seaTime) / size);
          vec2 g = t.rg * 2.0 - 1.0;
          slope = vec2(c * g.x + s * g.y, c * g.y - s * g.x);
          return t;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float seaRange = length(vViewPosition);
        vec2 coast = seaLand(vSea.xz);
        float land = coast.x;
        float gust = seaGust(vSea.xz);
        float force = seaForce(coast, gust);
        vec3 roll = seaSwell(vSea.xz, 0.1) * force;
        float surge = seaBreaker(coast, vSea.xz);
        vec2 g1, g2, g3, g4;
        vec4 broad = seaPatch(vSea.xz, 211.0, 0.4, vec2(5.0, 1.5), g1);
        vec4 middle = seaPatch(vSea.xz, 57.0, -0.35, vec2(3.4, -1.0), g2);
        vec4 small = seaPatch(vSea.xz, 17.0, 0.15, vec2(2.1, 0.8), g3);
        vec4 tiny = seaPatch(vSea.xz, 5.3, -0.7, vec2(1.2, -0.5), g4);
        float lively = 0.45 + 0.75 * force;
        // Each size fades out before its waves get smaller than a pixel.
        vec3 seen = 1.0 - smoothstep(vec3(50.0, 160.0, 700.0), vec3(240.0, 900.0, 3800.0), vec3(seaRange));
        vec2 ripple = (g1 * 0.08 + g2 * 0.1 * seen.z + g3 * 0.12 * seen.y + g4 * 0.1 * seen.x) * lively;

        // Colour by depth: deep blue, blue-green, turquoise over sand, bare sand at the edge.
        float crest = max(smoothstep(0.4, 3.4, roll.x + (middle.b - 0.5) * 0.9), smoothstep(0.4, 1.8, surge));
        vec3 body = mix(vec3(0.008, 0.052, 0.088), vec3(0.014, 0.092, 0.125), gust * 0.6 + broad.b * 0.4);
        body = mix(vec3(0.02, 0.165, 0.175), body, smoothstep(25.0, 170.0, land + (broad.b - 0.5) * 60.0));
        body = mix(vec3(0.075, 0.29, 0.255), body, smoothstep(4.0, 48.0, land + (middle.b - 0.5) * 14.0));
        body = mix(vec3(0.34, 0.31, 0.2), body, smoothstep(-1.0, 13.0, land));
        // Sunlight gathers in moving lines on a shallow bottom.
        float bright = smoothstep(0.35, 0.8, texture2D(seaTile, vSea.xz / 13.0 + ripple * 0.35 + seaTime * 0.012).a);
        body *= 1.0 + 0.9 * bright * (1.0 - smoothstep(3.0, 34.0, land)) * (1.0 - smoothstep(60.0, 420.0, seaRange));
        diffuseColor.rgb = body;

        // Foam: a web that thins out as the foam gets older.
        float web = mix(small.a, tiny.a, 0.35) * (1.0 - smoothstep(300.0, 1400.0, seaRange)) + (0.2 + middle.a * 0.5) * smoothstep(300.0, 1400.0, seaRange);
        float caps = smoothstep(1.3, 3.6, roll.x + (middle.b - 0.5) * 2.4 + (small.b - 0.5) * 1.2) * (1.0 - smoothstep(1200.0, 4500.0, seaRange));
        // Breakers foam at their crest, tumble down the front and leave lace behind.
        float beat = seaBeat(land, vSea.xz);
        float breaker = smoothstep(0.02, 0.07, beat) * (1.0 - smoothstep(0.1, 0.8, beat)) * smoothstep(0.15, 1.0, coast.y) * (1.0 - smoothstep(18.0, 62.0, land + (middle.b - 0.5) * 30.0));
        breaker = max(breaker * 0.85, smoothstep(0.9, 1.5, surge + (small.b - 0.5) * 0.6));
        float rim = 1.0 - smoothstep(0.0, 4.5 + 2.5 * sin(seaTime * 0.7 + broad.b * 20.0), land);
        float cover = clamp(max(caps * 0.95, max(breaker, rim * 0.62)), 0.0, 1.0);
        float foam = smoothstep(1.0 - cover, 1.0 - cover + 0.32, web) * smoothstep(0.0, 0.12, cover);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.84, 0.83), foam * 0.92);`)
      // Waves too small to see from afar still scatter the light.
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.13, 0.36, smoothstep(150.0, 3000.0, seaRange)), 0.95, foam);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float calm = 1.0 - 0.6 * smoothstep(500.0, 4000.0, seaRange);
        vec2 inland = vec2(seaLand(vSea.xz + vec2(6.0, 0.0)).x, seaLand(vSea.xz + vec2(0.0, 6.0)).x) - land;
        vec2 rear = (seaBreaker(coast + vec2(0.8, 0.0), vSea.xz) - surge) / 0.8 * inland / 6.0;
        vec3 seaNormal = normalize(vec3(-(ripple + roll.yz * calm + rear), 1.0).xzy);
        normal = normalize((viewMatrix * vec4(seaNormal, 0.0)).xyz);`)
      // The sky is mirrored below by hand; its blurred picture would smear over the waves.
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 seaView = normalize(vViewPosition);
        vec3 skyLight = vec3(0.5);
        vec3 horizonLight = vec3(0.6);
        #if NUM_HEMI_LIGHTS > 0
          skyLight = hemisphereLights[0].skyColor;
        #endif
        #ifdef USE_FOG
          horizonLight = fogColor;
        #endif
        // Rough water far away shows its tilted sides, so it mirrors less than a flat sheet would.
        float tilt = dot(seaView, normal);
        float facing = 0.5 * (tilt + sqrt(tilt * tilt + 0.03)) + 0.04 + 0.1 * smoothstep(100.0, 2500.0, seaRange);
        float mirror = 0.02 + 0.85 * pow(1.0 - min(1.0, facing), 5.0);
        float upward = max(0.0, inverseTransformDirection(reflect(-seaView, normal), viewMatrix).y);
        vec3 mirrored = mix(horizonLight * vec3(0.66, 0.72, 0.8), skyLight * vec3(0.2, 0.28, 0.4), smoothstep(0.0, 0.4, upward));
        totalEmissiveRadiance += mirrored * mirror * (1.0 - foam);
        #if NUM_DIR_LIGHTS > 0
          vec3 toLight = directionalLights[0].direction;
          vec3 lightColor = directionalLights[0].color;
          // Low light behind a wave makes its crest glow green.
          float through = pow(max(0.0, dot(seaView, -normalize(toLight + normal * 0.6))), 3.0) + 0.12;
          totalEmissiveRadiance += vec3(0.012, 0.115, 0.095) * lightColor * through * crest * force * (1.0 - foam);
          // Glitter: wavelets that keep about the same size on the screen at any distance.
          float level = log2(max(seaRange, 24.0) / 24.0);
          float whole = floor(level);
          vec2 s1, s2;
          seaPatch(vSea.xz, 3.0 * exp2(whole), 0.9, vec2(1.0, 0.4) * exp2(whole * 0.5), s1);
          seaPatch(vSea.xz, 6.0 * exp2(whole), 0.9, vec2(1.0, 0.4) * exp2(whole * 0.5 + 0.5), s2);
          vec2 sparkle = mix(s1, s2, level - whole) * 0.24;
          vec3 glint = normalize((viewMatrix * vec4(normalize(vec3(seaNormal.x - sparkle.x, seaNormal.y, seaNormal.z - sparkle.y)), 0.0)).xyz);
          float shine = pow(max(0.0, dot(glint, normalize(toLight + seaView))), 700.0);
          totalEmissiveRadiance += lightColor * shine * 1.6 * (1.0 - foam);
        #endif`);
  };
  water.customProgramCacheKey = () => `sea|${defines}`;
  return { water, clock };
}

/** The mesh for `swell`: rings that get wider with distance, to be kept centred on the camera. */
export function createSwell(THREE) {
  const rings = 140;
  const sectors = 240;
  const positions = [0, 0, 0];
  const index = [];
  for (let r = 1; r <= rings; r++) {
    const radius = RADIUS * (r / rings) ** 2.1;
    for (let s = 0; s < sectors; s++) positions.push(Math.cos((s / sectors) * Math.PI * 2) * radius, 0, Math.sin((s / sectors) * Math.PI * 2) * radius);
  }
  for (let s = 0; s < sectors; s++) index.push(0, 1 + ((s + 1) % sectors), 1 + s);
  for (let r = 1; r < rings; r++) {
    for (let s = 0; s < sectors; s++) {
      const [a, b] = [1 + (r - 1) * sectors + s, 1 + (r - 1) * sectors + ((s + 1) % sectors)];
      index.push(a, b, a + sectors, b, b + sectors, a + sectors);
    }
  }
  const disc = new THREE.BufferGeometry();
  disc.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  disc.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  disc.setIndex(index);
  return disc;
}

/** River and sea of the region. */
export function createSea(THREE, kit, layout, terrain, far) {
  // Distance to land on a coarse grid; the shader reads shallows and surf from it.
  const reach = 260;
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;
  const [nx, nz] = [560, 480];
  const shores = [layout.water.north_shore, layout.water.south_shore].flatMap((line) => line.slice(1).map((b, i) => [...line[i], ...b]));
  const data = new Uint16Array(nx * nz * 2);
  // Wide water is open sea, the river between its banks stays calm.
  const zAt = (line, x) => {
    const i = Math.min(line.length - 1, Math.max(1, line.findIndex((p) => p[0] >= x)));
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    return az + ((x - ax) / (bx - ax)) * (bz - az);
  };
  const openness = Array.from({ length: nx }, (_, i) => {
    const x = x0 + ((i + 0.5) / nx) * (x1 - x0);
    return THREE.MathUtils.smoothstep(zAt(layout.water.south_shore, x) - zAt(layout.water.north_shore, x), 480, 1250);
  });
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + ((i + 0.5) / nx) * (x1 - x0);
      const z = z0 + ((j + 0.5) / nz) * (z1 - z0);
      let d = reach;
      for (const [ax, az, bx, bz] of shores) {
        const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
      }
      // Negative on land, so the waterline stays sharp between grid points.
      data[(j * nx + i) * 2] = THREE.DataUtils.toHalfFloat((terrain.isWater(x, z) ? d : -d) / reach);
      data[(j * nx + i) * 2 + 1] = THREE.DataUtils.toHalfFloat(openness[i]);
    }
  }
  const map = kit.own(new THREE.DataTexture(data, nx, nz, THREE.RGFormat, THREE.HalfFloatType));
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const shore = { map, bounds: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0), reach };

  const flat = createWater(THREE, (params) => kit.material(params), { shore });
  kit.mesh(new THREE.PlaneGeometry(far * 2, far * 2).rotateX(-Math.PI / 2), flat.water).castShadow = false;

  const moving = createWater(THREE, (params) => kit.material(params), { shore, swell: true });
  const swell = kit.mesh(createSwell(THREE), moving.water);
  swell.castShadow = false;
  swell.frustumCulled = false;
  swell.userData.soft = true;

  return {
    update(time, camera) {
      flat.clock.value = moving.clock.value = time;
      if (!camera) return;
      // Only worth its triangles low over the water.
      const { x, y, z } = camera.position;
      swell.visible = y < 420;
      swell.position.set(Math.round(x / 2) * 2, 0, Math.round(z / 2) * 2);
    },
  };
}
