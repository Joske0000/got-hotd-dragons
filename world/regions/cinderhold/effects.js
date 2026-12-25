// Fire, lava and smoke of Cinderhold. Everything moves in the shaders; nothing is worked out per frame here.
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
  mesh.renderOrder = 3;
  return { update: (time) => (material.uniforms.time.value = time) };
}

/** Molten rock: `flow` is a geometry with uv in metres, u across and v along the stream. */
export function createLava(THREE, kit, flow, width) {
  const material = shader(THREE, kit, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { width: { value: width } },
    `varying vec2 vAt;
    void main() {
      vAt = uv;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      // The ground gets coarser with distance, so the stream floats a little higher there.
      mvPosition.xyz += (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * clamp((-mvPosition.z - 250.0) * 0.004, 0.0, 9.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    `uniform float width;
    varying vec2 vAt;
    void main() {
      float side = abs(vAt.x) / (width * 0.5);
      float speed = 1.0 - 0.75 * side * side;
      vec2 p = vec2(vAt.x, vAt.y - time * 2.2 * speed);
      p += (vec2(noise(p * 0.07), noise(p * 0.07 + 5.0)) - 0.5) * 14.0;
      // Plates of dark crust with bright seams between them, thicker towards the banks and the sea.
      float plates = cloud(p * vec2(0.13, 0.055));
      float seam = 1.0 - smoothstep(0.0, 0.11, abs(plates - 0.5));
      float hot = clamp(seam * 0.9 + smoothstep(0.47, 0.3, plates) * 0.9 - smoothstep(0.55, 1.0, side) * 0.8, 0.0, 1.0);
      hot *= 0.86 + 0.14 * sin(time * 0.7 + vAt.y * 0.02);
      vec3 crust = vec3(0.022, 0.018, 0.019) + 0.03 * noise(p * 0.7);
      vec3 color = crust + mix(vec3(0.7, 0.035, 0.002), vec3(2.1, 0.42, 0.035), hot) * hot * 1.6;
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
    varying vec4 vLook; // age, turn, seed, view height
    varying vec3 vTone;
    void main() {
      float age = fract(time / path.w + origin.w);
      vAt = vec2(position.x, position.y - 0.5) * 2.0;
      vTone = tone;
      vLook = vec4(age, look.z + age * 1.6, origin.w * 31.0, 0.0);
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
      alpha *= smoothstep(15.0, 160.0, vFogDepth);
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
  mesh.renderOrder = 2;
  return { update: (time) => (material.uniforms.time.value = time) };
}
