// Small things that lie and grow in the open: boulders, stumps and logs, cacti and bones in the desert, ice in the
// north; and what is in the air there: snow, blowing sand, pollen and falling leaves. Everything stays round the
// camera, at places that are fixed in the world. Where it grows comes from growth() in land.js.
import { createRandom } from '../kings-landing/shared/kit.js';
import { createPools } from '../kings-landing/shared/pools.js';
import { pipe, sculpt } from '../kings-landing/shared/sculpt.js';
import { withSnow } from '../kings-landing/shared/trees.js';
import { WIND, windOf } from '../kings-landing/shared/wind.js';

const hash = (a, b, k) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

// ---------- Shapes ----------
function shapes(THREE) {
  const r = createRandom(77);
  const bump = (v, size, seed) => Math.sin(v.x * size + seed) * Math.cos(v.y * size * 1.3 + seed * 2) * Math.sin(v.z * size * 0.9 - seed);
  const rock = (seed, flat, edges, fine = 9) => {
    const s = sculpt(THREE);
    const r = createRandom(seed * 31);
    // Planes cut a ball down to a boulder, frost and wind rough it up.
    const cuts = Array.from({ length: edges }, () => new THREE.Vector4(...new THREE.Vector3(r.range(-1, 1), r.range(-0.7, 1), r.range(-1, 1)).normalize().toArray(), r.range(0.6, 0.86)));
    const ball = new THREE.IcosahedronGeometry(1, fine);
    s.add(ball, '#ffffff', {
      scale: [1, flat, 0.85],
      shape: (v) => {
        for (const c of cuts) {
          const over = v.x * c.x + v.y * c.y + v.z * c.z - c.w;
          if (over > 0) v.addScaledVector(new THREE.Vector3(c.x, c.y, c.z), -over * 0.93);
        }
        return v.multiplyScalar(1 + 0.05 * bump(v, 4, seed) + 0.028 * bump(v, 11, seed + 3) + 0.014 * bump(v, 27, seed + 5));
      },
    });
    return s.build();
  };
  const pebble = () => {
    const s = sculpt(THREE);
    s.add(new THREE.IcosahedronGeometry(1, 2), '#ffffff', { scale: [1, 0.62, 0.8], shape: (v) => v.multiplyScalar(1 + 0.12 * bump(v, 2.3, 2)) });
    return s.build();
  };
  const cactus = () => {
    const s = sculpt(THREE);
    const green = (v) => (v.y < 0.4 ? '#85805c' : '#75805a');
    s.add(pipe(THREE, [[0, -0.3, 0, 0.27], [0.02, 1, 0, 0.32], [0, 2.6, 0.03, 0.33], [0, 4, 0, 0.27], [0, 4.45, 0, 0.13], [0, 4.52, 0, 0.01]], 36, 12), green);
    s.add(pipe(THREE, [[0.2, 1.7, 0, 0.16], [0.75, 1.75, 0.05, 0.2], [0.98, 2.1, 0.06, 0.21], [1, 3, 0.04, 0.2], [1, 3.35, 0.04, 0.1], [1, 3.4, 0.04, 0.01]], 30, 10), green);
    s.add(pipe(THREE, [[-0.2, 2.2, 0, 0.14], [-0.62, 2.25, -0.1, 0.17], [-0.8, 2.6, -0.12, 0.18], [-0.8, 3.4, -0.1, 0.16], [-0.8, 3.6, -0.1, 0.01]], 30, 10), green);
    for (const [x, y, z] of [[0, 4.52, 0], [1, 3.4, 0.04], [-0.8, 3.6, -0.1]]) for (let i = 0; i < 6; i++) s.add(new THREE.IcosahedronGeometry(0.06, 1), i % 2 ? '#e9e2d0' : '#c94f5a', { at: [x + Math.cos(i) * 0.09, y - 0.01, z + Math.sin(i) * 0.09] });
    return s.build();
  };
  const barrel = () => {
    const s = sculpt(THREE);
    for (const [x, z, size] of [[0, 0, 0.42], [0.62, 0.2, 0.3], [-0.2, 0.6, 0.25]]) {
      s.add(pipe(THREE, [[x, -0.1, z, size * 0.7], [x, size * 0.6, z, size], [x, size * 1.35, z, size * 0.86], [x, size * 1.7, z, size * 0.3], [x, size * 1.66, z, 0.01]], 40, 14, 0.22), '#7b8458');
      for (let i = 0; i < 5; i++) s.add(new THREE.ConeGeometry(0.045, 0.1, 5), '#e0b53a', { at: [x + Math.cos(i * 1.26) * size * 0.2, size * 1.72, z + Math.sin(i * 1.26) * size * 0.2] });
    }
    return s.build();
  };
  const pear = () => {
    const s = sculpt(THREE);
    const pad = (x, y, z, turn, tilt, size, depth) => {
      s.add(new THREE.SphereGeometry(1, 12, 9), '#7f8a5c', { at: [x, y + size * 0.85, z], turn: [tilt, turn, tilt * 0.7], scale: [size * 0.72, size, size * 0.16] });
      if (!depth) {
        for (let i = 0; i < 4; i++) s.add(new THREE.SphereGeometry(0.045, 6, 5), '#a83a4c', { at: [x + Math.cos(turn) * (i - 1.5) * size * 0.3, y + size * 1.8, z - Math.sin(turn) * (i - 1.5) * size * 0.3] });
        return;
      }
      for (const d of [-1, 1]) pad(x + Math.cos(turn) * d * size * 0.5, y + size * 1.5, z - Math.sin(turn) * d * size * 0.5, turn + r.range(0.4, 1.3) * d, r.range(-0.35, 0.35), size * 0.78, depth - 1);
    };
    pad(0, -0.05, 0, 0.3, 0.1, 0.34, 2);
    pad(0.4, -0.05, 0.35, 1.7, -0.15, 0.28, 1);
    return s.build();
  };
  const agave = () => {
    const s = sculpt(THREE);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996;
      const rise = 0.35 + 0.95 * (i / 26);
      const l = 1.05 - 0.3 * (i / 26);
      const leaf = new THREE.PlaneGeometry(1, 1, 2, 5).translate(0, 0.5, 0);
      s.add(leaf, (v) => (Math.hypot(v.x, v.z) > l * 0.92 * Math.cos(rise) || v.y > l * 0.94 ? '#6b4a2e' : '#8a9a78'), {
        turn: [0, a, 0],
        shape: (v) => {
          const w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.22 + v.y * 0.78)) ** 0.8;
          const out = v.y * l;
          return new THREE.Vector3(v.x * 2 * w, out * Math.sin(rise) - 0.12 * v.y * v.y + Math.abs(v.x) * 0.09, out * Math.cos(rise));
        },
      });
    }
    return s.build();
  };
  const bones = () => {
    const s = sculpt(THREE);
    const bone = '#e2d8c2';
    const spine = Array.from({ length: 9 }, (_, i) => [0, 0.42 + 0.5 * Math.sin((i / 8) * 2.4), i * 0.42 - 1.6, 0.075 - i * 0.004]);
    s.add(pipe(THREE, spine, 8), bone);
    for (const [, y, z] of spine) s.add(new THREE.BoxGeometry(0.05, 0.24, 0.1), bone, { at: [0, y + 0.13, z], turn: [-0.3, 0, 0] });
    for (let i = 1; i < 7; i++) {
      const [, y, z] = spine[i];
      const size = 0.85 * Math.sin(0.5 + i * 0.36);
      for (const d of [-1, 1]) if (i !== 5 || d > 0) s.add(pipe(THREE, [[0, y, z, 0.04], [d * size * 0.75, y + 0.1, z - 0.05, 0.045], [d * size, y - 0.35 * size, z + 0.03, 0.038], [d * size * 0.7, y - size - 0.2, z + 0.1, 0.018]], 6), bone);
    }
    s.add(new THREE.SphereGeometry(0.26, 12, 9), bone, { at: [0.25, 0.14, -2.35], scale: [0.8, 0.75, 1.25] });
    s.add(new THREE.SphereGeometry(0.17, 10, 7), bone, { at: [0.33, 0.06, -2.75], scale: [0.7, 0.6, 1.5] });
    for (const d of [-1, 1]) {
      s.add(new THREE.SphereGeometry(0.07, 8, 6), '#2c231c', { at: [0.25 + d * 0.15, 0.2, -2.56] });
      s.add(pipe(THREE, [[0.25 + d * 0.12, 0.28, -2.2, 0.06], [0.25 + d * 0.55, 0.42, -2.1, 0.05], [0.25 + d * 0.8, 0.72, -2.35, 0.012]], 7), '#8d7c62');
    }
    return s.build();
  };
  const log = () => {
    const s = sculpt(THREE);
    const bark = (v) => (Math.abs(v.x) > 1.98 ? '#b08a5c' : v.y > 0.22 ? '#6d7443' : '#5f4d3c');
    s.add(new THREE.CylinderGeometry(0.3, 0.36, 4, 16, 14), bark, { at: [0, 0.22, 0], turn: [0, 0, Math.PI / 2], shape: (v) => new THREE.Vector3(v.x * (1 + 0.07 * Math.sin(v.y * 4 + v.x * 9)), v.y, v.z * (1 + 0.07 * Math.cos(v.y * 5 + v.z * 8))) });
    s.add(pipe(THREE, [[0.7, 0.4, 0, 0.1], [0.9, 0.9, 0.15, 0.07], [1.25, 1.25, 0.2, 0.02]], 7), '#5f4d3c');
    s.add(pipe(THREE, [[-0.6, 0.3, 0.2, 0.09], [-0.8, 0.5, 0.65, 0.06], [-1.2, 0.55, 0.95, 0.02]], 7), '#5f4d3c');
    // Bracket fungus.
    for (let i = 0; i < 9; i++) s.add(new THREE.SphereGeometry(r.range(0.07, 0.14), 9, 4, 0, 6.3, 0, 1.6), i % 3 ? '#c8a26a' : '#d9c7a0', { at: [r.range(-1.6, 1.6), r.range(0.15, 0.4), (i % 2 ? 1 : -1) * 0.31], scale: [1, 0.4, 1] });
    return s.build();
  };
  const stump = () => {
    const s = sculpt(THREE);
    s.add(new THREE.CylinderGeometry(0.42, 0.62, 0.75, 22, 5), (v) => (v.y > 0.72 ? '#b9945f' : v.y < 0.2 ? '#59603a' : '#5f4d3c'), { at: [0, 0.36, 0], shape: (v) => new THREE.Vector3(v.x, v.y + (v.y > 0.3 ? 0.05 * Math.sin(v.x * 9) : 0), v.z).multiply(new THREE.Vector3(1 + 0.12 * Math.sin(Math.atan2(v.z, v.x) * 5), 1, 1 + 0.12 * Math.sin(Math.atan2(v.z, v.x) * 5))) });
    for (let i = 0; i < 6; i++) s.add(pipe(THREE, [[Math.cos(i * 1.05) * 0.4, 0.28, Math.sin(i * 1.05) * 0.4, 0.17], [Math.cos(i * 1.05) * 0.85, 0.06, Math.sin(i * 1.05) * 0.85, 0.1], [Math.cos(i * 1.05) * 1.35, -0.1, Math.sin(i * 1.05) * 1.35, 0.04]], 7), '#5a4939');
    for (let i = 0; i < 7; i++) {
      const [x, z] = [Math.cos(i * 2.4) * (0.75 + i * 0.05), Math.sin(i * 2.4) * (0.75 + i * 0.05)];
      s.add(new THREE.CylinderGeometry(0.018, 0.026, 0.16, 6), '#e6dcc8', { at: [x, 0.07, z] });
      s.add(new THREE.SphereGeometry(0.075, 10, 5, 0, 6.3, 0, 1.6), i % 3 ? '#a4452f' : '#b98450', { at: [x, 0.14, z], scale: [1, 0.7, 1] });
    }
    return s.build();
  };
  const ice = () => {
    const s = sculpt(THREE);
    for (let i = 0; i < 9; i++) {
      const tall = i ? r.range(0.5, 1.5) : 2.3;
      const d = i ? r.range(0.35, 0.95) : 0;
      const a = i * 2.39996;
      s.add(new THREE.ConeGeometry(0.26 * Math.sqrt(tall), tall, 6, 3), (v) => (v.y < 0.25 ? '#eef4f8' : '#a9cfe2'), { at: [Math.cos(a) * d, tall * 0.42, Math.sin(a) * d], turn: [Math.sin(a) * d * 0.5, a, -Math.cos(a) * d * 0.5], shape: (v) => new THREE.Vector3(v.x * (1 + 0.15 * Math.sin(v.y * 7 + i)), v.y, v.z * (1 + 0.15 * Math.cos(v.y * 6))) });
    }
    return s.build();
  };
  return { rockA: rock(1, 0.72, 9), rockB: rock(4, 0.5, 7), rockC: rock(8, 1.15, 12), pebble: pebble(), rockAfar: rock(1, 0.72, 9, 3), rockBfar: rock(4, 0.5, 7, 3), rockCfar: rock(8, 1.15, 12, 3), cactus: cactus(), barrel: barrel(), pear: pear(), agave: agave(), bones: bones(), log: log(), stump: stump(), ice: ice() };
}

/** Stone, wood and hide: fine relief worked out on the spot, snow on top and sand or moss at the foot. */
function wildMaterial(THREE, kit, { stone = null, roughness = 0.92, relief = 1 } = {}) {
  const material = kit.material({ color: 0xffffff, vertexColors: true, roughness, side: stone ? THREE.FrontSide : THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    if (stone) shader.uniforms.wildStone = { value: stone };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWild;\nvarying vec2 vCover;\nvarying vec3 vFacing;\nvarying mat3 vTurn;\nvarying float vAbove;')
      .replace('#include <color_vertex>', `
        float load = floor(instanceColor.r / 10.0);
        vColor = color * vec3(instanceColor.r - load * 10.0, instanceColor.gb);
        vCover.x = load * 0.1;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWild = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + fract(instanceMatrix[3].xyz * 0.13) * 9.0;
        vCover.y = normalize(mat3(instanceMatrix) * normal).y;
        vFacing = normal;
        vTurn = mat3(viewMatrix) * mat3(normalize(instanceMatrix[0].xyz), normalize(instanceMatrix[1].xyz), normalize(instanceMatrix[2].xyz));
        vAbove = (instanceMatrix * vec4(position, 1.0)).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWild;
        varying vec2 vCover;
        varying vec3 vFacing;
        varying mat3 vTurn;
        varying float vAbove;
        uniform sampler2D wildStone;
        float wildHash(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float wildNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(wildHash(i), wildHash(i + vec3(1, 0, 0)), f.x), mix(wildHash(i + vec3(0, 1, 0)), wildHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(wildHash(i + vec3(0, 0, 1)), wildHash(i + vec3(1, 0, 1)), f.x), mix(wildHash(i + vec3(0, 1, 1)), wildHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wildRange = length(vViewPosition);
        float wildNear = 1.0 - smoothstep(30.0, 110.0, wildRange);
        float broad = wildNoise(vWild * 1.7), fineGrain = wildNoise(vWild * 8.0), dustGrain = wildNear > 0.0 ? wildNoise(vWild * 31.0) : 0.5;
        float relief = broad * 0.55 + fineGrain * 0.3 + dustGrain * 0.15;
        ${stone ? `
          // The broken rock of the cliffs, laid over each stone from three sides and at two sizes.
          vec3 sides = pow(abs(normalize(vFacing)), vec3(5.0));
          sides /= sides.x + sides.y + sides.z;
          vec4 ax = texture2D(wildStone, vWild.zy / 5.1), ay = texture2D(wildStone, vWild.xz / 5.1), az = texture2D(wildStone, vWild.xy / 5.1);
          vec4 bx = texture2D(wildStone, vWild.zy / 1.3 + 0.4), by = texture2D(wildStone, vWild.xz / 1.3 + 0.4), bz = texture2D(wildStone, vWild.xy / 1.3 + 0.4);
          float closer = 1.0 - smoothstep(12.0, 50.0, wildRange);
          vec4 wide = ax * sides.x + ay * sides.y + az * sides.z;
          vec4 small = bx * sides.x + by * sides.y + bz * sides.z;
          vec3 broken = vec3(ay.r - 0.5, 0.0, ay.g - 0.5) * sides.y + vec3(0.0, ax.g - 0.5, ax.r - 0.5) * sides.x + vec3(az.rg - 0.5, 0.0) * sides.z;
          broken += (vec3(by.r - 0.5, 0.0, by.g - 0.5) * sides.y + vec3(0.0, bx.g - 0.5, bx.r - 0.5) * sides.x + vec3(bz.rg - 0.5, 0.0) * sides.z) * 0.6 * closer;
          diffuseColor.rgb *= (0.62 + 0.5 * relief) * (0.62 + 0.76 * wide.b) * mix(1.0, 0.8 + 0.4 * small.b, closer) * min(1.15, wide.a * 1.4) * mix(1.0, min(1.1, small.a * 1.4), closer * 0.7);
          float lichen = smoothstep(0.62, 0.7, wildNoise(vWild * 3.3) * 0.7 + fineGrain * 0.3) * 0.4 * smoothstep(2.0, 4.0, vAbove);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.5, 1.55, 1.2), lichen);
          // By the water: dark and slippery with weed, a pale band of barnacles above it.
          float soaked = smoothstep(1.7, 0.7, vAbove + (broad - 0.5) * 1.1);
          float barnacle = smoothstep(0.55, 0.7, fineGrain) * smoothstep(0.6, 0.0, abs(vAbove - 1.5 - (broad - 0.5))) * closer;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.48, 0.38) + vec3(0.002, 0.008, 0.0), soaked);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.4, 0.35), barnacle * 0.6);` : 'diffuseColor.rgb *= 0.72 + 0.56 * relief;'}
        float covered = vCover.x * smoothstep(0.25, 0.6, vCover.y + (relief - 0.5) * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.85, 0.92), covered);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${stone ? '\nroughnessFactor = mix(roughnessFactor, 0.3, soaked * 0.8);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${stone ? 'normal = normalize(normal - vTurn * broken * 1.5 * (1.0 - covered));' : ''}
        {
          // Relief from the way the grain changes across the picture.
          vec3 across = dFdx(-vViewPosition), down = dFdy(-vViewPosition);
          float height = relief * ${((stone ? 0.07 : 0.16) * relief).toFixed(3)} * wildNear * (1.0 - covered);
          vec3 r1 = cross(down, normal), r2 = cross(normal, across);
          float area = dot(across, r1);
          normal = normalize(abs(area) * normal - sign(area) * (dFdx(height) * r1 + dFdy(height) * r2));
        }`);
  };
  material.customProgramCacheKey = () => `wild|${Boolean(stone)}|${relief}`;
  return material;
}

// ---------- In the air ----------
function createAir(THREE, kit, count) {
  const BOX = 46;
  const random = createRandom(9);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = random();
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  // Amounts of snow, sand, pollen and leaves; the brightness of the day.
  const amount = { value: new THREE.Vector4() };
  const light = { value: 1 };
  const middle = { value: new THREE.Vector3() };
  const material = kit.own(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...windOf(THREE), amount, light, middle },
    vertexShader: `
      attribute vec4 seed;
      uniform vec4 amount;
      uniform vec3 middle;
      varying vec2 vAt;
      varying vec4 vLook;
      varying float vKind;
      ${WIND}
      void main() {
        // Shares of the particles, one after the other.
        float total = amount.x + amount.y + amount.z + amount.w;
        float n = seed.w;
        vKind = n < amount.x ? 0.0 : n < amount.x + amount.y ? 1.0 : n < amount.x + amount.y + amount.z ? 2.0 : 3.0;
        vec3 way = vKind == 0.0 ? vec3(windWay.x * 5.0, -1.9, windWay.y * 5.0) : vKind == 1.0 ? vec3(windWay.x * 15.0, -0.2, windWay.y * 15.0) : vKind == 2.0 ? vec3(windWay.x * 1.6, 0.05, windWay.y * 1.6) : vec3(windWay.x * 3.0, -1.1, windWay.y * 3.0);
        vec3 at = seed.xyz * ${(BOX * 2).toFixed(1)} + way * (0.8 + 0.4 * fract(seed.w * 91.0)) * windTime;
        at += vec3(sin(windTime * 1.1 + seed.x * 40.0), 0.6 * sin(windTime * 1.7 + seed.y * 40.0), cos(windTime * 0.9 + seed.z * 40.0)) * (vKind == 1.0 ? 0.3 : 0.9);
        // The cloud of them wraps round the camera.
        at = mod(at - middle, ${(BOX * 2).toFixed(1)}) - ${BOX.toFixed(1)};
        float far = length(at);
        vec4 mv = viewMatrix * vec4(at + middle, 1.0);
        float size = vKind == 0.0 ? 0.035 + 0.03 * seed.x : vKind == 1.0 ? 0.02 : vKind == 2.0 ? 0.022 : 0.085;
        size *= step(n, total) * smoothstep(2.0, 7.0, far);
        vec2 corner = position.xy;
        vAt = corner;
        if (vKind == 1.0) {
          vec3 stream = (viewMatrix * vec4(windWay.x, 0.0, windWay.y, 0.0)).xyz;
          vec2 flat2 = normalize(stream.xy + 0.0001);
          corner = flat2 * corner.x * (6.0 + 9.0 * seed.y) + vec2(-flat2.y, flat2.x) * corner.y * 0.6;
        } else if (vKind == 3.0) {
          float spin = windTime * (1.5 + 2.0 * seed.x) + seed.y * 20.0;
          corner = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * (corner * vec2(1.0, 0.25 + 0.75 * abs(sin(spin * 1.3))));
        }
        mv.xy += corner * size;
        float fade = smoothstep(${BOX.toFixed(1)}, ${(BOX * 0.55).toFixed(1)}, far);
        vLook = vKind == 0.0 ? vec4(0.92, 0.95, 1.0, 0.85) : vKind == 1.0 ? vec4(0.86, 0.68, 0.44, 0.3) : vKind == 2.0 ? vec4(1.0, 0.96, 0.8, 0.75) : seed.z < 0.4 ? vec4(0.72, 0.5, 0.12, 1.0) : seed.z < 0.7 ? vec4(0.6, 0.22, 0.09, 1.0) : vec4(0.42, 0.48, 0.13, 1.0);
        vLook.a *= fade;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float light;
      varying vec2 vAt;
      varying vec4 vLook;
      varying float vKind;
      void main() {
        float d = vKind > 2.5 ? abs(vAt.y) + vAt.x * vAt.x * 0.75 : length(vAt);
        float a = vKind > 2.5 ? step(d, 0.75) : smoothstep(1.0, 0.25, d);
        if (a * vLook.a < 0.01) discard;
        gl_FragColor = vec4(vLook.rgb * light, a * vLook.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  g.instanceCount = count;
  const mesh = new THREE.Mesh(kit.own(g), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.userData.soft = true;
  kit.group.add(mesh);
  const wanted = new THREE.Vector4();
  return {
    update(camera, dt, { snow, sand, wood, green, low, bright, roofed }) {
      wanted.set(snow * 0.95, sand * (1 - snow) * 0.8 * low, green * 0.12 * low, wood * 0.1 * low);
      amount.value.lerp(wanted, Math.min(1, dt * 0.8));
      middle.value.copy(camera.position);
      light.value = bright;
      const { x, y, z, w } = amount.value;
      mesh.visible = !roofed && x + y + z + w > 0.004;
    },
  };
}

export function createWilds(THREE, kit, { land, quality = 'medium', rock }) {
  const REACH = { low: 90, medium: 170, high: 240, extreme: 300 }[quality] ?? 170;
  const SPACING = 6.5;
  const made = shapes(THREE);
  const { pool, ...pools } = createPools(THREE, kit);
  const stone = wildMaterial(THREE, kit, { stone: rock });
  const growing = wildMaterial(THREE, kit, { relief: 0.4 });
  const frozen = wildMaterial(THREE, kit, { roughness: 0.14, relief: 0.35 });
  const cap = { low: 0.4, medium: 0.8, high: 1, extreme: 1.3 }[quality] ?? 0.8;
  const things = Object.fromEntries(Object.entries(made).map(([name, geometry]) => [name, pool(kit.own(geometry), name.startsWith('rock') || name === 'pebble' ? stone : name === 'ice' ? frozen : growing, Math.round((name === 'pebble' ? 2600 : name.endsWith('far') ? 1100 : name.startsWith('rock') ? 420 : 160) * cap), true)]));
  const STONES = ['rockA', 'rockB', 'rockC'];
  const tones = { drift: new THREE.Color(2.6, 2.7, 2.8), ...Object.fromEntries(Object.entries({ grey: '#8c877d', red: '#a5714a', rust: '#8a786b', burnt: '#57525a', pale: '#c0a37c', cold: '#76797d', plain: '#ffffff' }).map(([k, v]) => [k, new THREE.Color(v)])) };

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const turn = new THREE.Euler();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  function put(name, x, y, z, s, a, b, tone, snow, lean = 0) {
    // Small and distant stones make do with a rough shape.
    const to = things[name.startsWith('rock') && Math.hypot(x - viewer.x, z - viewer.z) > 25 + 30 * s ? `${name}far` : name];
    if (to.count >= to.capacity) return;
    const n = to.count++;
    m.compose(at.set(x, y, z), q.setFromEuler(turn.set((b - 0.5) * lean, a * 6.28, (a - 0.5) * lean)), size.set(s * (0.85 + 0.3 * b), s * (0.8 + 0.4 * a), s));
    m.toArray(to.matrix, n * 16);
    const shade = 0.8 + 0.4 * b;
    to.color.set([withSnow(tone.r * shade, snow), tone.g * shade, tone.b * shade], n * 3);
  }

  const viewer = { x: 0, z: 0 };
  const SHORE = 7.5;
  /** Boulders at the foot of cliffs and in the surf, driftwood on the beaches. */
  function* strand(cx, cz) {
    const n = Math.ceil(REACH / SHORE);
    const [ix, iz] = [Math.round(cx / SHORE), Math.round(cz / SHORE)];
    for (let i = ix - n; i <= ix + n; i++) {
      yield;
      for (let j = iz - n; j <= iz + n; j++) {
        const dice = hash(i, j, 31);
        if (dice > 0.62) continue;
        const x = (i + hash(i, j, 32)) * SHORE;
        const z = (j + hash(i, j, 33)) * SHORE;
        if (Math.hypot(x - cx, z - cz) > REACH) continue;
        const y = land.getHeight(x, z);
        if (y < -5 || y > 75 || land.trodden(x, z) > 0.5) continue;
        const [s, a, b, pick] = [hash(i, j, 34), hash(i, j, 35), hash(i, j, 36), hash(i, j, 37)];
        const crag = land.rocky(x, z);
        const kind = STONES[Math.floor(pick * 3)];
        const snow = Math.min(1, Math.max(0, (0.2 - land.warmth(x, z, Math.max(0, y))) / 0.07)) * (y > 1.5 ? 1 : 0);
        if (crag > 0.25) {
          const slope = Math.hypot(land.getHeight(x + 2, z) - y, land.getHeight(x, z + 2) - y) / 2;
          const tone = land.ashen(x, z) > 0.5 ? tones.burnt : tones.grey;
          // They lie in heaps, not evenly.
          const heap = 0.35 + 0.65 * Math.max(0, Math.sin(x / 23 + Math.sin(z / 31) * 2) * Math.cos(z / 27 + Math.sin(x / 19) * 2));
          if (y < 5 && slope < 1) {
            if (dice < 0.6 * crag * heap) put(kind, x, y + 0.1, z, 0.5 + 3.4 * s ** 3, a, b, tone, snow, 0.7);
          }
        } else if (y > 0.5 && y < 3.6) {
          if (dice < 0.012) put('log', x, y - 0.12, z, 0.5 + 0.7 * s, a, b, tones.drift, snow, 0.12);
          else if (dice < 0.045) put(kind, x, y, z, 0.2 + 0.9 * s ** 3, a, b, land.ashen(x, z) > 0.5 ? tones.burnt : tones.grey, snow, 0.5);
        }
      }
    }
  }
  /** Stones as large as a fist or a head, close to the camera only. */
  function* shingle(cx, cz) {
    const STEP = 1.5;
    const n = 36;
    const [ix, iz] = [Math.round(cx / STEP), Math.round(cz / STEP)];
    for (let i = ix - n; i <= ix + n; i++) {
      if (i % 6 === 0) yield;
      for (let j = iz - n; j <= iz + n; j++) {
        const dice = hash(i, j, 41);
        const [x, z] = [(i + hash(i, j, 42)) * STEP, (j + hash(i, j, 43)) * STEP];
        if (Math.hypot(x - cx, z - cz) > n * STEP || dice > 0.8) continue;
        const y = land.getHeight(x, z);
        if (y < -1.5 || y > 6 || dice > 0.8 * land.rocky(x, z) || land.trodden(x, z) > 0.85) continue;
        const s = hash(i, j, 44);
        put('pebble', x, y + 0.02, z, 0.09 + 0.42 * s ** 3, hash(i, j, 45), hash(i, j, 46), land.ashen(x, z) > 0.5 ? tones.burnt : (s * 7) % 1 < 0.3 ? tones.rust : tones.grey, 0, 0.5);
      }
    }
  }
  const spot = {};
  function* sow(cx, cz) {
    yield* shingle(viewer.x, viewer.z);
    yield* strand(cx, cz);
    const n = Math.ceil(REACH / SPACING);
    const [ix, iz] = [Math.round(cx / SPACING), Math.round(cz / SPACING)];
    for (let i = ix - n; i <= ix + n; i++) {
      yield;
      for (let j = iz - n; j <= iz + n; j++) {
        const roll = hash(i, j, 21);
        if (roll > 0.3) continue;
        const x = (i + hash(i, j, 22)) * SPACING;
        const z = (j + hash(i, j, 23)) * SPACING;
        const d = Math.hypot(x - cx, z - cz);
        // Small things far away are left out.
        const s = hash(i, j, 24);
        if (d > REACH || (d > REACH * 0.5 && s < 0.35)) continue;
        if (!land.growth(x, z, spot)) continue;
        const [a, b, pick] = [hash(i, j, 25), hash(i, j, 26), hash(i, j, 27)];
        const { snow, sand, wood, slope, warm, farm = 0 } = spot;
        const y = spot.y;
        // Fields of rubble lie together.
        const rubble = Math.max(0, Math.sin(x / 61 + Math.sin(z / 83) * 2) * Math.cos(z / 57 + Math.sin(x / 97) * 2));
        const rocky = 0.012 + 0.09 * rubble * rubble + 0.12 * Math.min(1, slope * 2);
        if (roll < rocky * (1 - 0.95 * farm)) {
          const big = 0.35 + 2.3 * s ** 4 + (sand > 0.5 ? 0.5 * s : 0);
          put(STONES[Math.floor(pick * 3)], x, y + big * 0.12, z, big, a, b, sand > 0.4 ? (pick < 0.5 ? tones.red : tones.pale) : snow > 0.3 ? tones.cold : land.ashen(x, z) > 0.5 ? tones.burnt : tones.grey, snow > 0.25 ? Math.min(1, snow * 1.4) : 0, 0.5);
          continue;
        }
        const rest = (roll - rocky) / 0.3;
        if (sand > 0.45 && slope < 0.32) {
          if (rest < 0.07) put('cactus', x, y, z, 0.7 + 0.75 * s, a, b, tones.plain, 0, 0.08);
          else if (rest < 0.13) put('pear', x, y, z, 0.8 + 0.9 * s, a, b, tones.plain, 0);
          else if (rest < 0.2) put('agave', x, y, z, 0.7 + 0.7 * s, a, b, tones.plain, 0, 0.1);
          else if (rest < 0.25) put('barrel', x, y, z, 0.7 + 0.8 * s, a, b, tones.plain, 0);
          else if (rest < 0.256) put('bones', x, y - 0.1, z, 0.9 + 1.8 * s * s, a, b, tones.plain, 0, 0.2);
        } else if (warm > 0.7 && rest < 0.05) put(pick < 0.5 ? 'agave' : 'pear', x, y, z, 0.7 + 0.6 * s, a, b, tones.plain, 0);
        else if (snow > 0.6) {
          if (rest < 0.035 && rubble > 0.2) put('ice', x, y - 0.1, z, 0.6 + 2.2 * s * s, a, b, tones.plain, 0, 0.2);
        } else if (wood > 0.4) {
          if (rest < 0.09) put('log', x, y - 0.06, z, 0.7 + 0.8 * s, a, b, tones.plain, snow, 0.06);
          else if (rest < 0.2) put('stump', x, y - 0.03, z, 0.7 + 0.7 * s, a, b, tones.plain, snow);
        }
      }
    }
  }

  const air = createAir(THREE, kit, { low: 1200, medium: 3000, high: 5000, extreme: 8000 }[quality] ?? 3000);
  const climate = { snow: 0, sand: 0, wood: 0, green: 0, low: 0, bright: 1 };
  const last = { x: Infinity, z: Infinity, on: false };
  const forward = new THREE.Vector3();
  let tick = 0;
  return {
    /** `bright` is how light the day is, 0..1. */
    update(camera, dt, bright = 1, roofed = false) {
      const { x, y, z } = camera.position;
      const h = land.getHeight(x, z);
      const above = y - Math.max(0, h);
      if ((tick -= dt) <= 0) {
        tick = 0.3;
        const found = land.growth(x, z, spot);
        const warm = land.warmth(x, z, Math.max(0, h));
        climate.snow = Math.min(1, Math.max(0, (0.2 - warm) / 0.07)) * (above < 900 ? 1 : 0);
        climate.sand = found ? spot.sand : 0;
        climate.wood = found ? Math.max(0, spot.wood * 1.4 - 0.4) * (1 - spot.snow) : 0;
        climate.green = found ? (1 - spot.sand) * (1 - spot.snow) : 0;
      }
      climate.low = Math.min(1, Math.max(0, (90 - above) / 50));
      climate.bright = bright;
      climate.roofed = roofed;
      air.update(camera, dt, climate);

      const on = above < 170;
      if (!on) {
        if (last.on) pools.clear();
        last.on = false;
        return;
      }
      camera.getWorldDirection(forward).setY(0).normalize();
      const cx = x + forward.x * REACH * 0.65;
      const cz = z + forward.z * REACH * 0.65;
      const moved = Math.hypot(cx - last.x, cz - last.z);
      if (pools.busy() && moved < REACH) return pools.step(1);
      if (last.on && moved < REACH * 0.09) return;
      const now = moved > REACH;
      Object.assign(viewer, { x, z });
      Object.assign(last, { x: cx, z: cz, on });
      pools.start(sow(cx, cz), { now });
    },
  };
}
