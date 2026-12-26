// Fire, lava and smoke of Cinderhold. Everything moves in the shaders; nothing is worked out per frame here.
import { onRuin } from '../../../kings-landing/shared/ruin.js';
const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  float cloud(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.0) * 0.27 + noise(p * 4.1 + 3.0) * 0.15 + noise(p * 8.3) * 0.08; }`;

function shader(THREE, kit, options, uniforms, vertexShader, fragmentShader) {
  return kit.own(
    new THREE.ShaderMaterial({
      ...options,
      fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: { value: 0 }, ...uniforms },
      vertexShader: `uniform float time;\n#include <fog_pars_vertex>\n${NOISE}\n${vertexShader}`,
      fragmentShader: `uniform float time;\n#include <common>\n#include <fog_pars_fragment>\n${NOISE}\n${fragmentShader}`,
    })
  );
}

function billboards(THREE, kit, count, attributes, material) {
  const g = kit.own(new THREE.InstancedBufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = count;
  for (const [name, [values, size]] of Object.entries(attributes)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size));
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.userData.soft = true;
  kit.group.add(mesh);
  return mesh;
}

/** Flames at [x, y, z, size]; a size of 1 is about 3 m high. */
export function createFlames(THREE, kit, fires) {
  const material = shader(THREE, kit, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide }, {},
    `attribute vec4 fire;
    varying vec2 vAt;
    varying float vSeed;
    void main() {
      vAt = vec2(position.x * 2.0, position.y);
      vSeed = hash(fire.xz);
      vec4 mvPosition = modelViewMatrix * vec4(fire.xyz, 1.0);
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      // From far off a flame is still a spark of light.
      float size = fire.w * (1.0 + smoothstep(300.0, 2500.0, -mvPosition.z) * 1.5);
      mvPosition.xyz += vec3(position.x * size * 3.0, 0.0, 0.0) + up * position.y * size * 4.2;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    `varying vec2 vAt;
    varying float vSeed;
    void main() {
      float t = time * 1.7 + vSeed * 40.0;
      float sway = (noise(vec2(vAt.y * 2.2 - t * 1.3, vSeed * 9.0)) - 0.5) * vAt.y * 1.1;
      float lick = noise(vec2(vAt.x * 2.6 + vSeed * 20.0, vAt.y * 2.4 - t * 2.1));
      float body = 1.0 - abs(vAt.x + sway) / (0.72 * pow(max(0.0, 1.0 - vAt.y), 0.75) + 0.02);
      float heat = clamp(body * 1.5 - vAt.y * 0.5 - (1.0 - lick) * (0.35 + vAt.y), 0.0, 1.0);
      if (heat <= 0.004) discard;
      vec3 color = mix(vec3(1.0, 0.13, 0.01), vec3(1.0, 0.5, 0.1), heat) * (0.25 + heat) * 1.7;
      float cover = smoothstep(0.0, 0.3, heat);
      #ifdef USE_FOG
        color *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * 0.5);
      #endif
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * cover, cover * 0.85);
    }`);
  const mesh = billboards(THREE, kit, fires.length, { fire: [fires.flat(), 4] }, material);
  const { fire } = mesh.geometry.attributes;
  onRuin(THREE, kit, (inside) => {
    for (let i = 0; i < fire.count; i++) if (inside(fire.getX(i), fire.getZ(i))) fire.setW(i, 0);
    fire.needsUpdate = true;
  });
  mesh.renderOrder = 3;
  return { update: (time) => (material.uniforms.time.value = time) };
}

const PLATES = `
  // Plates of crust: x = distance to the nearest seam (0 on it), y = a number for each plate.
  vec2 plates(vec2 p) {
    vec2 i = floor(p), f = p - i;
    float a = 9.0, b = 9.0, id = 0.0;
    for (int v = -1; v <= 1; v++) for (int u = -1; u <= 1; u++) {
      vec2 g = vec2(float(u), float(v));
      vec2 o = g + 0.5 + 0.42 * sin(vec2(hash(i + g), hash(i + g + 17.0)) * 6.283) - f;
      float d = dot(o, o);
      if (d < a) { b = a; a = d; id = hash(i + g + 5.0); } else b = min(b, d);
    }
    return vec2(sqrt(b) - sqrt(a), id);
  }
  vec3 molten(float hot) {
    return mix(vec3(0.75, 0.025, 0.001), vec3(1.9, 0.27, 0.012), hot) * hot * 1.5 + vec3(0.8, 0.5, 0.09) * smoothstep(0.8, 1.0, hot);
  }`;

/**
 * Molten rock. `flow` is a geometry with uv in metres, u across and v along the stream, and an attribute `drop`:
 * how steeply it falls there. With `lake` uv are places on a lake that turns slowly round its middle.
 */
export function createLava(THREE, kit, flow, width, { lake = false } = {}) {
  const material = shader(THREE, kit, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }, { width: { value: width } },
    `attribute float drop;
    varying vec2 vAt;
    varying float vDrop;
    void main() {
      vAt = uv;
      vDrop = drop;
      vec3 p = position;
      ${lake ? 'p.y += 0.5 * sin(p.x * 0.05 + time * 0.5) * cos(p.z * 0.04 - time * 0.4);' : ''}
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      // The ground gets coarser with distance, so the stream floats a little higher there.
      mvPosition.xyz += (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * clamp((-mvPosition.z - 250.0) * 0.004, 0.0, ${lake ? '2.0' : '9.0'});
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    `uniform float width;
    varying vec2 vAt;
    varying float vDrop;
    ${PLATES}
    void main() {
      float far = smoothstep(500.0, 2600.0, vFogDepth);
      ${lake ? `
      // Cells of rising lava push the crust apart; the seams between them stay bright.
      vec2 p = vAt + 9.0 * vec2(sin(vAt.y * 0.021 + time * 0.05), cos(vAt.x * 0.024 - time * 0.04)) + time * vec2(0.55, -0.35);
      vec2 big = plates(p / 46.0 + 0.35 * (noise(p * 0.05) - 0.5));
      vec2 small = plates(p / 11.0 + 0.5 * (noise(p * 0.21 + 9.0) - 0.5));
      float seam = 1.0 - smoothstep(0.0, 0.13 + 0.1 * far, big.x + (noise(p * 0.3) - 0.5) * 0.1);
      float crack = 1.0 - smoothstep(0.0, 0.14, small.x);
      float fresh = smoothstep(0.62, 0.95, noise(p * 0.012 + time * 0.012) + 0.25 * big.y);
      float hot = max(seam * (0.75 + 0.25 * noise(p * 0.5 - time)), crack * (0.28 + 0.5 * fresh));
      hot = max(hot, fresh * (0.45 + 0.5 * noise(p * 0.16 + time * 0.2)));
      float side = 0.0;
      vec2 q = p;` : `
      float side = abs(vAt.x) / (width * 0.5);
      float speed = (1.0 - 0.7 * side * side) * 3.0;
      vec2 q = vec2(vAt.x, vAt.y - time * speed);
      q += (vec2(noise(q * 0.07), noise(q * 0.07 + 5.0)) - 0.5) * 12.0;
      // The open middle glows, plates of crust drift on it and grow together towards the banks and the sea.
      vec2 big = plates(q * vec2(0.16, 0.075));
      vec2 small = plates(q * vec2(0.42, 0.24) + 3.0);
      float closed = clamp(0.35 + 0.75 * smoothstep(0.35, 1.0, side) + 0.5 * (big.y - 0.5) + 0.35 * (noise(vec2(vAt.y * 0.011, 2.0)) - 0.5) - 1.6 * vDrop, 0.0, 1.0);
      float seam = 1.0 - smoothstep(0.03, 0.05 + 0.42 * (1.0 - closed), big.x);
      float crack = (1.0 - smoothstep(0.0, 0.16, small.x)) * 0.55;
      float hot = max(max(seam, crack * (1.0 - 0.6 * closed)), (1.0 - closed) * (0.55 + 0.5 * noise(q * 0.35)));
      // Over a fall it tears open into bright threads.
      hot = mix(hot, 0.62 + 0.5 * noise(vec2(vAt.x * 0.9, vAt.y * 0.11 - time * 1.6)), smoothstep(0.12, 0.6, vDrop));
      hot *= 1.0 - smoothstep(0.82, 1.0, side + 0.25 * (noise(q * 0.4) - 0.5));`}
      hot = clamp(hot * (0.9 + 0.1 * sin(time * 0.7 + vAt.y * 0.02)), 0.0, 1.0);
      float rope = noise(vec2(q.x * 0.9, q.y * 2.4)) * 0.5 + noise(q * 3.1) * 0.5;
      vec3 crust = vec3(0.02, 0.017, 0.018) * (0.5 + 1.6 * rope) + vec3(0.09, 0.008, 0.0) * smoothstep(0.2, 0.75, hot + 0.35 * rope);
      vec3 color = crust + molten(hot);
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef USE_FOG
        float haze = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze * (1.0 - hot * 0.45));
      #endif
    }`);
  const mesh = new THREE.Mesh(kit.own(flow), material);
  mesh.userData.soft = true;
  kit.group.add(mesh);
  return { mesh, update: (time) => (material.uniforms.time.value = time) };
}

/** Lava thrown into the air: { at: [x, y, z], up: metres per second, spread, count, size, pulse: seconds }. */
export function createFountains(THREE, kit, fountains) {
  const [origin, throwing] = [[], []];
  let n = 0;
  for (const { at, up, spread, count, size, pulse } of fountains) {
    for (let i = 0; i < count; i++, n++) {
      origin.push(at[0], at[1], at[2], i / count);
      throwing.push(up, spread, size, pulse);
    }
  }
  const material = shader(THREE, kit, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, {},
    `attribute vec4 origin;
    attribute vec4 throwing;
    varying vec2 vAt;
    varying float vAge;
    void main() {
      float dice = hash(origin.xz + origin.w * 91.0), other = hash(origin.zx + origin.w * 37.0);
      float lasts = throwing.x * 0.23;
      float turn = time / lasts + origin.w;
      vAge = fract(turn);
      float round = floor(turn);
      dice = fract(dice + round * 0.618);
      other = fract(other + round * 0.382);
      // It comes in bursts.
      float burst = 0.55 + 0.45 * sin((time - vAge * lasts) * 6.283 / throwing.w + origin.x);
      float up = throwing.x * (0.45 + 0.55 * other) * burst;
      float t = vAge * lasts;
      float a = dice * 6.283;
      vec3 v = vec3(cos(a) * throwing.y * other, up, sin(a) * throwing.y * other);
      vec3 p = origin.xyz + v * t - vec3(0.0, 4.9 * t * t, 0.0);
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      vec3 way = mat3(modelViewMatrix) * (v - vec3(0.0, 9.8 * t, 0.0));
      vec2 along = normalize(way.xy + 0.0001);
      float size = throwing.z * (0.35 + 0.9 * dice) * step(origin.y - 2.0, p.y) * (1.0 + smoothstep(400.0, 2600.0, -mvPosition.z));
      vAt = vec2(position.x, position.y - 0.5) * 2.0;
      // Drawn out along its path.
      mvPosition.xy += (vec2(along.y, -along.x) * vAt.x + along * vAt.y * (1.0 + 0.05 * length(way))) * size;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    `varying vec2 vAt;
    varying float vAge;
    void main() {
      float r = length(vAt);
      float a = smoothstep(1.0, 0.35, r);
      if (a < 0.01) discard;
      vec3 color = mix(vec3(2.4, 0.75, 0.08), vec3(1.0, 0.1, 0.005), smoothstep(0.1, 0.95, vAge + r * 0.3));
      #ifdef USE_FOG
        a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * 0.5);
      #endif
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.7);
    }`);
  const mesh = billboards(THREE, kit, n, { origin: [origin, 4], throwing: [throwing, 4] }, material);
  mesh.renderOrder = 4;
  return { update: (time) => (material.uniforms.time.value = time) };
}

/**
 * Rising clouds. Each column: { at: [x, y, z], spread, rise, drift: [x, z], size: [from, to], life, count, shade, glow, thick }.
 * `shade` is how bright the cloud is beside the haze round it, `glow` the red light on it at the bottom.
 */
export function createSmoke(THREE, kit, columns) {
  const [origin, path, look, tone] = [[], [], [], []];
  for (const c of columns) {
    for (let i = 0; i < c.count; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt((i * 0.618) % 1) * c.spread;
      origin.push(c.at[0] + Math.cos(a) * r, c.at[1], c.at[2] + Math.sin(a) * r, i / c.count);
      path.push(c.drift[0], c.rise * (0.85 + 0.3 * ((i * 0.37) % 1)), c.drift[1], c.life);
      look.push(c.size[0], c.size[1], a);
      tone.push(c.shade, c.glow, c.thick);
    }
  }
  const material = shader(THREE, kit, { transparent: true, depthWrite: false }, {},
    `attribute vec4 origin;
    attribute vec4 path;
    attribute vec3 look;
    attribute vec3 tone;
    varying vec2 vAt;
    varying vec4 vLook; // age, turn, seed, how big it gets
    varying vec3 vTone;
    void main() {
      float age = fract(time / path.w + origin.w);
      vAt = vec2(position.x, position.y - 0.5) * 2.0;
      vTone = tone;
      vLook = vec4(age, look.z + age * 1.6, origin.w * 31.0, min(1.0, look.y / 40.0));
      float up = 1.0 - pow(1.0 - age, 1.7);
      vec3 at = origin.xyz + vec3(path.x * age * age, path.y * up, path.z * age * age);
      at.xz += vec2(sin(look.z * 3.0 + age * 4.0), cos(look.z * 5.0 + age * 3.0)) * look.y * 0.14 * age;
      vec4 mvPosition = modelViewMatrix * vec4(at, 1.0);
      mvPosition.xy += vAt * 0.5 * mix(look.x, look.y, pow(age, 0.7));
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    `varying vec2 vAt;
    varying vec4 vLook;
    varying vec3 vTone;
    void main() {
      float r = length(vAt);
      if (r > 1.0) discard;
      float s = sin(vLook.y), c = cos(vLook.y);
      vec2 p = mat2(c, s, -s, c) * vAt;
      float puff = cloud(p * 1.7 + vLook.z);
      float alpha = smoothstep(1.0, 0.25, r + (0.5 - puff) * 0.9) * smoothstep(0.0, 0.07, vLook.x) * pow(1.0 - vLook.x, 1.3) * vTone.z;
      // Close to the eye a cloud thins out instead of filling the screen.
      alpha *= smoothstep(15.0 * vLook.w, 160.0 * vLook.w, vFogDepth);
      if (alpha < 0.004) discard;
      vec3 haze = vec3(0.7);
      #ifdef USE_FOG
        haze = fogColor;
      #endif
      float lit = 0.72 + 0.5 * (puff - 0.5) + 0.22 * vAt.y;
      vec3 color = haze * vTone.x * lit + vec3(1.0, 0.2, 0.03) * vTone.y * pow(1.0 - vLook.x, 9.0) * (0.6 + 0.4 * puff);
      gl_FragColor = vec4(color, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, 0.75 * (1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth)));
      #endif
    }`);
  const mesh = billboards(THREE, kit, origin.length / 4, { origin: [origin, 4], path: [path, 4], look: [look, 3], tone: [tone, 3] }, material);
  const { origin: from, tone: thick } = mesh.geometry.attributes;
  onRuin(THREE, kit, (inside) => {
    for (let i = 0; i < from.count; i++) if (inside(from.getX(i), from.getZ(i))) thick.setZ(i, 0);
    thick.needsUpdate = true;
  });
  mesh.renderOrder = 2;
  return { update: (time) => (material.uniforms.time.value = time) };
}
