// A waterfall so high that it turns to mist on the way down: sheets of falling water and the spray around them.
import { createSmoke } from '../cinderhold/effects.js';

/** `from` [x, y, z] is the lip, `out` the direction it leaps, `drop` how far it falls, `wide` its width up there. */
export function createFalls(THREE, kit, { from, out, drop, wide = 5, throwing = 9, ground = 0 }) {
  const [position, uv, index] = [[], [], []];
  const ROWS = 48;
  const across = [out[1], -out[0]];
  for (let sheet = 0; sheet < 4; sheet++) {
    const turn = sheet * 0.75 - 1.1;
    const start = position.length / 3;
    for (let i = 0; i <= ROWS; i++) {
      const t = i / ROWS;
      const reach = throwing * Math.sqrt(t) * (0.85 + sheet * 0.1);
      const half = wide * (0.5 + 1.5 * t ** 1.3);
      for (const s of [-1, 1]) {
        const [u, v] = [s * half * Math.cos(turn), s * half * Math.sin(turn)];
        position.push(from[0] + out[0] * (reach + v * Math.min(1, t * 5)) + across[0] * u, from[1] - drop * t, from[2] + out[1] * (reach + v * Math.min(1, t * 5)) + across[1] * u);
        uv.push(s, t);
      }
      if (i) index.push(start + i * 2 - 2, start + i * 2 - 1, start + i * 2, start + i * 2 - 1, start + i * 2 + 1, start + i * 2);
    }
  }
  const geometry = kit.own(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const material = kit.own(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: { value: 0 } },
    vertexShader: `varying vec2 vAt;
      #include <fog_pars_vertex>
      void main() {
        vAt = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time;
      varying vec2 vAt;
      #include <common>
      #include <fog_pars_fragment>
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
      }
      void main() {
        // Water falls faster and faster, so its pattern stretches on the way down.
        float fall = sqrt(vAt.y + 0.002) * 26.0 - time * 1.9;
        float strands = noise(vec2(vAt.x * 5.0, fall * 0.8)) * 0.55 + noise(vec2(vAt.x * 13.0 + 7.0, fall * 1.9)) * 0.45;
        float edge = 1.0 - smoothstep(0.35, 1.0, abs(vAt.x) + (noise(vec2(vAt.x * 2.0, fall * 0.5)) - 0.5) * 0.7);
        float thin = mix(0.85, 0.0, smoothstep(0.25, 1.0, vAt.y));
        float alpha = edge * smoothstep(0.62 * smoothstep(0.0, 0.8, vAt.y), 0.95, strands + 0.32) * thin;
        if (alpha < 0.004) discard;
        vec3 haze = vec3(0.75);
        #ifdef USE_FOG
          haze = fogColor;
        #endif
        gl_FragColor = vec4(mix(haze * 1.35, haze * 1.7, strands), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.soft = true;
  mesh.renderOrder = 2;
  kit.group.add(mesh);

  const mist = [];
  for (const [t, spread, size, count] of [[0.35, 6, [7, 26], 8], [0.6, 11, [12, 44], 10], [0.85, 16, [18, 64], 11]]) {
    const y = from[1] - drop * t;
    mist.push({ at: [from[0] + out[0] * throwing * t, y, from[2] + out[1] * throwing * t], spread, rise: -Math.min(drop * 0.3, Math.max(8, y - ground)), drift: [16, 22], size, life: 13, count, shade: 1.45, glow: 0, thick: 0.34 });
  }
  const spray = createSmoke(THREE, kit, mist);
  return {
    update(time) {
      material.uniforms.time.value = time;
      spray.update(time);
    },
  };
}
