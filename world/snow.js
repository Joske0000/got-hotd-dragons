// Snow one can sink into. Round the dragon a fine sheet lies over the frozen ground, here a hand deep and there in
// drifts; feet press it down to the ground (traces.js) and push up a rim. Its shading is that of the ground itself.
import { windOf } from '../kings-landing/shared/wind.js';

const CELLS = 360;
const POINTS = 144; // heights it asks the land for, along a side
export const SPAN = 21; // lengths of the leg that the traces cover

export function createSnow(THREE, { scene, workers, material, traces }) {
  const g = new THREE.BufferGeometry();
  const side = CELLS + 1;
  const position = new Float32Array(side * side * 3);
  for (let j = 0, n = 0; j < side; j++) for (let i = 0; i < side; i++, n += 3) position.set([i / CELLS - 0.5, 0, j / CELLS - 0.5], n);
  const index = new Uint32Array(CELLS * CELLS * 6);
  for (let j = 0, n = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++, n += 6) {
      const a = j * side + i;
      index.set([a, a + side, a + 1, a + side, a + side + 1, a + 1], n);
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  const data = new Float32Array(POINTS * POINTS * 4);
  const land = new THREE.DataTexture(data, POINTS, POINTS, THREE.RGBAFormat, THREE.FloatType);
  // Float maps are not filtered everywhere, so the shader mixes the four points itself.
  land.minFilter = land.magFilter = THREE.NearestFilter;
  const uniforms = {
    snowLand: { value: land },
    snowPlace: { value: new THREE.Vector3(1e7, 1e7, 1) }, // corner and size of that map
    snowSheet: { value: new THREE.Vector3(0, 0, 1) }, // middle and size of the sheet
    snowDeep: { value: 1 }, // metres, the deepest drifts
    ...traces.uniforms,
    snowMelt: windOf(THREE).burnMap,
  };
  const mesh = new THREE.Mesh(g, material(uniforms, `
    uniform sampler2D snowLand, traceMap, snowMelt;
    uniform vec3 snowPlace, snowSheet, tracePlace;
    uniform float snowDeep;
    varying vec4 vSnow; // slope of the open snow, its depth, how much of it there is
    float snowDice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float snowNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(snowDice(i), snowDice(i + vec2(1, 0)), f.x), mix(snowDice(i + vec2(0, 1)), snowDice(i + vec2(1, 1)), f.x), f.y);
    }
    vec4 snowGround(vec2 p) {
      vec2 at = clamp((p - snowPlace.xy) / snowPlace.z, 0.0, 1.0) * ${POINTS - 1}.0;
      ivec2 i = ivec2(min(at, vec2(${POINTS - 2}.0)));
      vec2 f = at - vec2(i);
      return mix(mix(texelFetch(snowLand, i, 0), texelFetch(snowLand, i + ivec2(1, 0), 0), f.x), mix(texelFetch(snowLand, i + ivec2(0, 1), 0), texelFetch(snowLand, i + ivec2(1, 1), 0), f.x), f.y);
    }
    // How deep it lies: drifts drawn out by the wind, thin places between them.
    float snowDepth(vec2 p, float there) {
      vec2 q = mat2(0.86, 0.5, -0.5, 0.86) * p;
      float big = snowNoise(q / vec2(46.0, 19.0)), small = snowNoise(q / vec2(13.0, 5.0) + 7.0), fine = snowNoise(q / vec2(3.1, 1.3));
      float drift = smoothstep(0.22, 0.85, big * 0.7 + small * 0.3);
      return snowDeep * there * (0.3 + 0.7 * drift + 0.1 * (small - 0.5) + 0.035 * (fine - 0.5));
    }`, `
    vec2 snowAt = snowSheet.xy + position.xz * snowSheet.z;
    vec4 ground0 = snowGround(snowAt);
    float edge = 1.0 - smoothstep(0.36, 0.49, max(abs(position.x), abs(position.z)));
    float melt = textureLod(snowMelt, snowAt / 1536.0, 0.0).b;
    float there = ground0.g * edge * (1.0 - smoothstep(0.12, 0.6, melt + (snowNoise(snowAt * 0.9) - 0.5) * 0.3 * step(0.01, melt)));
    float deep = snowDepth(snowAt, there);
    vec2 traceUv = (snowAt - tracePlace.xy) / tracePlace.z;
    vec4 trodden = textureLod(traceMap, traceUv, 0.0);
    float e = max(0.4, snowSheet.z / ${CELLS}.0);
    vec2 lean = vec2(snowDepth(snowAt + vec2(e, 0.0), there) - deep, snowDepth(snowAt + vec2(0.0, e), there) - deep) / e;
    vSnow = vec4(lean, deep, there);
    float top = deep * (1.0 - 0.9 * trodden.r) + min(deep * 0.4, snowDeep * 0.2) * trodden.g * (1.0 - trodden.r);
    // Where there is hardly any it hides below the ground.
    transformed = vec3(snowAt.x, ground0.r + top - 0.35 * (1.0 - smoothstep(0.02, 0.3, there)), snowAt.y);
    vLand = transformed;
    vUp = normalize(vec3(ground0.b, 1.0, ground0.a));
    vGrow = vec4(1.0, 0.0, 0.0, 0.0);
    vCrag = vec2(0.0);
    vColor.rgb = vec3(0.7, 0.745, 0.8);`));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.visible = false;
  scene.add(mesh);

  const { burn } = windOf(THREE);
  const have = { x: Infinity, z: Infinity, span: 0, busy: false, most: 0 };
  async function fetch(x, z, span) {
    have.busy = true;
    const step = span / (POINTS - 1);
    const corner = [x - span / 2, z - span / 2];
    const { snow, most } = await workers.ask('snow', { x: corner[0], z: corner[1], count: POINTS, step }, 2);
    data.set(snow);
    land.needsUpdate = true;
    uniforms.snowPlace.value.set(...corner, span);
    Object.assign(have, { x, z, span, most, busy: false });
  }

  return {
    mesh,
    uniforms,
    /** How much snow lies at a point, 0..1; only known near the dragon. */
    amount(x, z) {
      if (!have.most) return 0;
      const i = Math.round(((x - have.x) / have.span + 0.5) * (POINTS - 1));
      const j = Math.round(((z - have.z) / have.span + 0.5) * (POINTS - 1));
      return i < 0 || j < 0 || i >= POINTS || j >= POINTS ? 0 : data[(j * POINTS + i) * 4 + 1] * (1 - burn.melted(x, z));
    },
    /** `low`: whether the dragon is near enough to the ground for snow to matter. */
    update({ x, z }, stand, low) {
      const size = stand * SPAN * 0.94;
      const span = size * 1.4;
      if (low && !have.busy && (have.span !== span || Math.max(Math.abs(x - have.x), Math.abs(z - have.z)) > span * 0.12)) fetch(x, z, span);
      // As long as the map of the ground covers the sheet.
      mesh.visible = low && have.most > 0.05 && have.span === span && Math.max(Math.abs(x - have.x), Math.abs(z - have.z)) < span * 0.2;
      const cell = size / CELLS;
      uniforms.snowSheet.value.set(Math.round(x / cell) * cell, Math.round(z / cell) * cell, size);
      uniforms.snowDeep.value = Math.min(3.6, Math.max(0.16, stand * 0.34));
    },
  };
}
