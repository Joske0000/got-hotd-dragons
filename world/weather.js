// Weather that belongs to a place: a storm that gathers as one comes near. It darkens the sky (see setWeather() of
// 09-atmosphere), raises the sea (seaStorm in water.js), wets the ground, and brings rain and lightning.
//
// `storms` of map.json  [{ at: [x, z], full, none, mast: [x, y, z] }] in metres: within `full` it rages, beyond `none`
//                       there is nothing of it. Lightning likes to strike the `mast`.
import { createRandom } from '../kings-landing/shared/kit.js';

const DROPS = 11000;
const BOX = [80, 50, 80]; // metres round the eye in which it rains; the haze stands for the rest
const FALL = [15, -34, -6]; // metres a second
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 0..1, how hard it storms at a point of the world. Pure maths. */
export function stormAt(storms, x, z) {
  return storms.reduce((most, { at, full, none }) => Math.max(most, 1 - smooth(full, none, Math.hypot(x - at[0], z - at[1]))), 0);
}

export function createWeather(THREE, scene, { storms = [], calm = false } = {}) {
  const random = createRandom(4242);
  const wet = { value: 0 };

  // ---------- Rain: short lines that are folded into a box round the eye ----------
  const seeds = new Float32Array(DROPS * 6);
  const ends = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) {
    const seed = [random(), random(), random()];
    seeds.set([...seed, ...seed], i * 6);
    ends.set([0, 1], i * 2);
  }
  const drops = new THREE.BufferGeometry();
  drops.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  drops.setAttribute('end', new THREE.BufferAttribute(ends, 1));
  const uniforms = { rainTime: { value: 0 }, rainMuch: { value: 0 }, rainTone: { value: new THREE.Color() } };
  const rain = new THREE.LineSegments(drops, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: `
      attribute float end;
      uniform float rainTime;
      varying float vFade;
      void main() {
        const vec3 box = vec3(${BOX.map((v) => v.toFixed(1)).join(', ')}), fall = vec3(${FALL.map((v) => v.toFixed(1)).join(', ')});
        // Some drops are heavier and fall faster.
        vec3 way = fall * (0.85 + 0.3 * fract(position.x * 57.0));
        vec3 at = mod(position * box + way * rainTime - cameraPosition, box) - box * 0.5;
        float away = length(at);
        vFade = smoothstep(1.0, 4.0, away) * (1.0 - smoothstep(20.0, 38.0, away)) * (1.0 - 0.75 * end);
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + at - way * 0.034 * end, 1.0);
      }`,
    fragmentShader: `
      uniform float rainMuch;
      uniform vec3 rainTone;
      varying float vFade;
      void main() {
        gl_FragColor = vec4(rainTone, vFade * rainMuch);
        #include <colorspace_fragment>
      }`,
  }));
  rain.frustumCulled = false;
  rain.renderOrder = 7;
  rain.visible = false;
  scene.add(rain);

  // ---------- Lightning ----------
  const MOST = 150; // pieces of a bolt
  const line = new Float32Array(MOST * 18);
  const bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#e6ecff', transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  bolt.geometry.setAttribute('position', new THREE.BufferAttribute(line, 3));
  bolt.frustumCulled = false;
  bolt.renderOrder = 8;
  bolt.visible = false;
  scene.add(bolt);

  /** A crooked way down from the clouds with side branches that end in the air. */
  function draw(camera, [x, y, z], top) {
    let n = 0;
    const side = new THREE.Vector3(z - camera.position.z, 0, camera.position.x - x).normalize();
    const away = Math.hypot(x - camera.position.x, z - camera.position.z);
    const branch = (from, to, wide, depth) => {
      const steps = depth ? 9 : 26;
      const swing = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / steps;
      let last = from;
      for (let k = 1; k <= steps && n < MOST; k++) {
        const t = k / steps;
        const loose = k === steps ? 0 : swing * 0.75;
        const next = from.map((v, i) => v + (to[i] - v) * t + (random() - 0.5) * loose * (i === 1 ? 0.6 : 2));
        const [a, b] = [wide * (1 - 0.6 * (t - 1 / steps)), wide * (1 - 0.6 * t)];
        const corner = (p, w) => [p[0] + side.x * w, p[1], p[2] + side.z * w];
        const [p, q, r, s] = [corner(last, -a), corner(last, a), corner(next, b), corner(next, -b)];
        line.set([...p, ...q, ...r, ...p, ...r, ...s], n++ * 18);
        if (!depth && k > 4 && k < steps - 3 && random() < 0.24) {
          const l = (top - y) * (0.12 + 0.2 * random());
          branch(next, [next[0] + side.x * (random() - 0.5) * 2.4 * l, next[1] - l, next[2] + side.z * (random() - 0.5) * 2.4 * l], b * 0.45, 1);
        }
        last = next;
      }
    };
    branch([x + (random() - 0.5) * 500, top, z + (random() - 0.5) * 500], [x, y, z], Math.max(0.9, away * 0.0011), 0);
    bolt.geometry.setDrawRange(0, n * 6);
    bolt.geometry.attributes.position.needsUpdate = true;
  }

  const strike = { age: 99, wait: 3, from: new THREE.Vector3(0, 1, 0), power: 1 };
  /** Two or three strokes follow each other down the same way. */
  const glow = (t) => (t > 1.6 ? 0 : Math.exp(-t * 9) + 0.7 * (t > 0.16 ? Math.exp(-(t - 0.16) * 11) : 0) + 0.4 * (t > 0.42 ? Math.exp(-(t - 0.42) * 6) : 0));

  return {
    uniforms: { landWet: wet },
    /** For water.js: where the sea is rough (x, z, full, none). */
    sea: { value: storms.length ? new THREE.Vector4(...storms[0].at, storms[0].full, storms[0].none) : new THREE.Vector4(0, 0, -2, -1) },
    /** `roofed`: the eye is in a cave or below a gate. */
    update(dt, { camera, time, atmosphere, light = 1, roofed = false }) {
      const { x, y, z } = camera.position;
      const storm = stormAt(storms, x, z);
      wet.value = smooth(0.1, 0.7, storm);
      rain.visible = storm > 0.12 && y < 1400 && !roofed;
      uniforms.rainTime.value = time % 4096;
      uniforms.rainMuch.value = 0.5 * smooth(0.12, 0.9, storm);
      strike.age += dt;
      if (storm > 0.35 && (strike.wait -= dt * storm) < 0) {
        strike.wait = 5 + 9 * random();
        strike.age = 0;
        strike.power = 0.6 + 0.4 * random();
        const { mast } = storms.reduce((a, b) => (Math.hypot(x - a.at[0], z - a.at[1]) < Math.hypot(x - b.at[0], z - b.at[1]) ? a : b));
        const a = random() * 6.283;
        const far = 1500 + 3200 * random();
        const to = mast && random() < 0.22 && Math.hypot(x - mast[0], z - mast[2]) > 160 ? mast : [x + Math.sin(a) * far, 0, z + Math.cos(a) * far];
        draw(camera, to, Math.max(900, y + 500));
        strike.from.set(to[0] - x, 700 - Math.min(600, y), to[2] - z).normalize();
      }
      const flash = glow(strike.age) * strike.power;
      bolt.visible = flash > 0.03;
      bolt.material.opacity = Math.min(1, flash * 1.5);
      // For eyes that do not bear flashes the land stays dark and only the bolt is seen.
      atmosphere.setWeather?.(storm, calm ? 0 : flash, strike.from);
      uniforms.rainTone.value.setRGB(0.62, 0.68, 0.73).multiplyScalar(light * (1 + (calm ? 0 : flash)));
      return storm;
    },
  };
}
