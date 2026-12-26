// The wind: one field of gusts for grass, leaves and ground, so a wave that rolls over a meadow goes on through
// the trees behind it. Hosts may also set `presence`, the body of a dragon, which presses the grass down.
import { createRandom } from './kit.js';
import { createBurnMap } from './plantlife.js';

const fields = new WeakMap();

/** Uniforms to assign to a shader that uses WIND: { windTime, windMap, windBody, burnMap, windView }. */
export function windOf(THREE) {
  if (fields.has(THREE)) return fields.get(THREE);
  // Seamless noise from whole waves; red is broad, green fine.
  const SIZE = 128;
  const random = createRandom(41);
  const sums = [new Float32Array(SIZE * SIZE), new Float32Array(SIZE * SIZE)];
  for (let w = 0; w < 64; w++) {
    const layer = w % 2;
    const [kx, kz] = [Math.round(random.range(-1, 1) * (layer ? 13 : 4)), Math.round(random.range(-1, 1) * (layer ? 13 : 4))];
    const k = Math.hypot(kx, kz);
    if (!k) continue;
    const phase = random() * 6.28;
    for (let j = 0, n = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, n++) sums[layer][n] += Math.sin(((kx * i + kz * j) / SIZE) * Math.PI * 2 + phase) / k;
  }
  const data = new Uint8Array(SIZE * SIZE * 4);
  sums.forEach((sum, c) => {
    const spread = Math.sqrt(sum.reduce((s, v) => s + v * v, 0) / sum.length) * 2.3;
    sum.forEach((v, n) => (data[n * 4 + c] = Math.max(0, Math.min(255, 127.5 + (127.5 * v) / spread))));
  });
  const map = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const field = {
    windTime: { value: 0 },
    windMap: { value: map },
    // x, z, reach in metres and strength (0..1) of a big body close to the ground.
    windBody: { value: new THREE.Vector4(0, 0, 1, 0) },
    burnMap: { value: null },
    // What the camera looks at, seen from the camera (x, y, z) and how wide the view on it is kept free; 0 = off.
    windView: { value: new THREE.Vector4(0, 0, -1, 0) },
  };
  // Not a uniform: assigning the field to a shader leaves it out.
  Object.defineProperty(field, 'burn', { value: createBurnMap(THREE) });
  field.burnMap.value = field.burn.map;
  fields.set(THREE, field);
  return field;
}

export const WIND = `
  uniform float windTime;
  uniform sampler2D windMap;
  uniform vec4 windBody;
  uniform sampler2D burnMap;
  // Burnt ground in x, glowing ground in y; see plantlife.js.
  vec2 burnAt(vec2 p) { return textureLod(burnMap, p / 1536.0, 0.0).rg; }
  // The same from far away and without glow: how much of the land there has burnt or thawed.
  float burnFar(vec2 p) { return textureLod(burnMap, p / 6144.0, 0.0).a; }
  // Snow that a fire has melted; the map only knows the land round the dragon.
  float meltAt(vec2 p) { return textureLod(burnMap, p / 1536.0, 0.0).b * smoothstep(740.0, 660.0, distance(p, cameraPosition.xz)); }
  const vec2 windWay = vec2(0.93, -0.37);
  // Strength of the wind at a point of the world, 0..1: long fronts that run with the wind, with ripples in them.
  float windAt(vec2 p) {
    float run = dot(p, windWay), wide = dot(p, vec2(0.37, 0.93));
    float front = textureLod(windMap, vec2(run / 150.0 - windTime * 0.075, wide / 330.0), 0.0).r;
    float ripple = textureLod(windMap, vec2(run / 46.0 - windTime * 0.19, wide / 70.0 + windTime * 0.013), 0.0).g;
    return clamp(front * 0.85 + ripple * 0.4 - 0.12, 0.0, 1.0);
  }`;

/** Light that shines through leaves and blades when one looks towards the sun; goes after lights_fragment_end. */
export const THROUGH = (amount, always = 0.05) => `
  #if NUM_DIR_LIGHTS > 0
    float through = pow(max(0.0, dot(-geometryViewDir, directionalLights[0].direction)), 5.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.1, 0.55) * directionalLights[0].color * (${always.toFixed(2)} + ${amount.toFixed(2)} * through) * RECIPROCAL_PI;
  #endif`;
