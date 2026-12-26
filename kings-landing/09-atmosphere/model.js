import { createKit, createRandom, insidePolygon } from '../shared/kit.js';
import { lamps } from '../shared/surface.js';

// Sky, sun, haze, chimney smoke, dust and birds. Four draw calls of its own.
// Shadows need renderer.shadowMap.enabled in the host.
export function createModule(THREE, { layout, terrain, scene, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'atmosphere');
  const random = createRandom(seed);
  const haze = layout.palette.haze;

  const PRESETS = {
    golden: { zenith: '#4f6da6', horizon: '#efb488', cloud: '#ffdcb0', shade: '#a8788a', cover: 0.46, sun: '#ffc98a', power: 3, sky: '#dfe8ff', ground: '#5a4a3a', fill: 1.3, fog: '#dcae90', density: 0.00018, smoke: '#b9aea2', birds: true },
    day: { zenith: '#3f78b8', horizon: '#c0d5e2', cloud: '#ffffff', shade: '#9fb0c2', cover: 0.4, sun: '#fff0d8', power: 3.1, sky: '#dcebf7', ground: '#6a6048', fill: 1.68, fog: '#c2ced3', density: 0.00015, smoke: '#c4c2bd', birds: true },
    overcast: { zenith: '#7f8890', horizon: '#aeb0ad', cloud: '#c9cacb', shade: '#777c84', cover: 0.82, sun: '#dfe3e8', power: 0.8, sky: '#d5dbe2', ground: '#4c4740', fill: 1.7, fog: '#a9aba9', density: 0.00024, smoke: '#8f8d8a', birds: true },
    night: { zenith: '#050a18', horizon: '#1b2438', cloud: '#2b3348', shade: '#121828', cover: 0.3, sun: '#9db4ea', power: 1.5, sky: '#6f83bd', ground: '#2a2530', fill: 1.7, fog: '#141b2c', density: 0.00016, smoke: '#3a3f4e', birds: false, stars: true },
  };

  // What a storm makes of any of them, see setWeather(); at night it is as much darker as the night is.
  const STORM = { zenith: '#2a3239', horizon: '#78848b', cloud: '#68737b', shade: '#343c43', cover: 0.97, sun: '#c9d4dc', power: 0.95, sky: '#b9c6cf', ground: '#515250', fill: 2.3, fog: '#75828a', density: 0.00036, smoke: '#6f7579' };
  const weather = { storm: 0, flash: 0, mirrored: 0 };

  // ---------- Sky: drifting clouds lit from the sun's side, sun or moon, stars ----------
  const look = Object.fromEntries(['zenith', 'horizon', 'cloud', 'shade', 'sunColor', 'ground'].map((name) => [name, { value: new THREE.Color() }]));
  Object.assign(look, { toSun: { value: new THREE.Vector3(0, 1, 0) }, cover: { value: 0.4 }, rough: { value: 0 }, night: { value: 0 }, time: { value: 0 }, drift: { value: new THREE.Vector2() }, bolt: { value: new THREE.Vector4(0, 1, 0, 0) } });
  const skyMaterial = kit.own(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: look,
      vertexShader: 'varying vec3 vRay; void main() { vRay = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
      fragmentShader: `
        varying vec3 vRay;
        uniform vec3 zenith, horizon, cloud, shade, sunColor, ground, toSun;
        uniform float cover, night, time;
        uniform float rough;
        uniform vec2 drift; // how far the clouds have come
        uniform vec4 bolt; // where lightning lights them, and how much
        float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
        }
        float fbm(vec2 p) {
          float sum = 0.0, size = 0.5;
          for (int k = 0; k < 6; k++) { sum += noise(p) * size; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; size *= 0.5; }
          return sum;
        }
        // Heaps with round heads and sharp gaps between them.
        float heaps(vec2 p) {
          float sum = 0.0, size = 0.55;
          for (int k = 0; k < 4; k++) { float n = noise(p) * 2.0 - 1.0; sum += (1.0 - abs(n)) * size; p = mat2(1.6, 1.3, -1.3, 1.6) * p + 5.1; size *= 0.48; }
          return sum;
        }
        // Where clouds stand at all, in broad fields.
        float field(vec2 p) { return noise(p * 0.55 + 9.0) * 0.6 + noise(p * 1.3 + 2.0) * 0.4; }
        void main() {
          vec3 ray = normalize(vRay);
          float up = ray.y;
          float facing = max(0.0, dot(ray, toSun));
          vec3 color = mix(horizon, zenith, pow(max(0.0, up), 0.55));
          // Warm air around the sun, strongest near the horizon.
          color += sunColor * (0.30 * pow(facing, 7.0) + 0.45 * pow(facing, 60.0)) * (1.0 - 0.7 * night) * (1.0 - 0.6 * cover) * (0.4 + 0.6 * exp(-3.0 * max(0.0, up)));
          float disc = smoothstep(0.99990, 0.99996, facing);
          if (night > 0.5) {
            vec3 cell = floor(ray * 260.0);
            float star = hash(cell.xy + cell.z * 17.0);
            float spot = 1.0 - smoothstep(0.05, 0.42, length(fract(ray * 260.0) - 0.5));
            color += vec3(0.85, 0.9, 1.0) * step(0.9965, star) * spot * smoothstep(0.02, 0.25, up) * (0.55 + 0.45 * sin(time * 2.0 + star * 9000.0));
            disc = smoothstep(0.99965, 0.99972, facing) * (0.75 + 0.25 * noise(ray.xz * 90.0));
          }
          color += sunColor * disc * mix(6.0, 1.1, night);
          if (up > 0.012) {
            // Cumulus that drifts with the wind: flat dark floors, and heads that rise into the light.
            vec2 way = ray.xz / (up + 0.09);
            float left = 1.0;
            vec3 body = vec3(0.0);
            float least = 1.42 - cover;
            // Higher floors lie further out; near the horizon not so far that they come apart.
            vec2 rise = way * min(0.085, 0.13 / length(way));
            for (int k = 0; k < 5; k++) {
              float h = float(k) * 0.25;
              vec2 p = way * 1.1 + rise * h + drift;
              float stands = field(p);
              if (stands + 0.62 < least) continue;
              // Edges fray into small puffs instead of long threads.
              float heap = heaps(p * 1.7) * 0.86 + fbm(p * 7.0 + 3.0) * 0.16;
              float d = clamp((stands + heap * 0.62 - least - h * h * 0.2) * 4.6, 0.0, 1.0);
              d = d * d * (3.0 - 2.0 * d);
              if (d <= 0.0) continue;
              float behind = clamp((field(p + toSun.xz * 0.12) + heaps((p + toSun.xz * 0.12) * 1.7) * 0.62 - least) * 3.0, 0.0, 1.0);
              float lit = clamp(0.42 + 0.5 * h + 0.7 * (1.0 - behind) - 0.2 * d * (1.0 - h), 0.0, 1.0);
              float part = left * d * 0.85;
              body += part * (mix(shade, cloud, lit) + sunColor * pow(facing, 10.0) * (1.0 - d) * 0.5 * (1.0 - night));
              left -= part;
              if (left < 0.04) break;
            }
            // Under a storm the ceiling hangs in dark folds.
            if (rough > 0.0) body *= mix(1.0, 0.45 + 1.15 * fbm(way * vec2(0.9, 1.5) + drift * 1.6), rough);
            float clear = smoothstep(0.012, 0.13, up);
            color = mix(color, color * left + body, clear);
            if (bolt.w > 0.002) color += vec3(0.62, 0.7, 0.95) * bolt.w * exp(5.0 * (dot(ray, bolt.xyz) - 1.0)) * (0.25 + 1.1 * fbm(way * 2.3 + drift));
          }
          color = mix(color, ground, 1.0 - smoothstep(-0.85, -0.3, up));
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    })
  );
  const sky = kit.mesh(new THREE.SphereGeometry(20000, 32, 16), skyMaterial);
  // Drawn after everything solid, at the far end of the depth range, so only the sky that shows is worked out.
  sky.renderOrder = 100;
  sky.frustumCulled = false;
  sky.castShadow = sky.receiveShadow = false;

  // ---------- Light ----------
  const hemisphere = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  const elevation = THREE.MathUtils.degToRad(28);
  // South-west: -X and +Z.
  const toSun = new THREE.Vector3(-Math.cos(elevation) * Math.SQRT1_2, Math.sin(elevation), Math.cos(elevation) * Math.SQRT1_2);
  look.toSun.value.copy(toSun);
  const SHADOW = 600;
  const MAP = quality === 'extreme' ? 4096 : 2048;
  sun.castShadow = true;
  sun.shadow.mapSize.set(MAP, MAP);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -SHADOW / 2;
  sun.shadow.camera.right = sun.shadow.camera.top = SHADOW / 2;
  sun.shadow.camera.near = 100;
  sun.shadow.camera.far = 2200;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = quality === 'extreme' ? 0.35 : 0.6;
  sun.shadow.needsUpdate = true;
  kit.group.add(hemisphere, sun, sun.target);

  const right = new THREE.Vector3(0, 1, 0).cross(toSun).normalize();
  const upward = new THREE.Vector3().crossVectors(toSun, right);
  const forward = new THREE.Vector3();
  const focus = new THREE.Vector3();
  function follow(camera) {
    camera.getWorldDirection(forward).setY(0).normalize();
    focus.copy(camera.position).addScaledVector(forward, SHADOW * 0.35).setY(10);
    // Snap to whole shadow texels so edges do not crawl while the camera moves.
    const texel = SHADOW / MAP;
    for (const axis of [right, upward]) {
      const along = focus.dot(axis);
      focus.addScaledVector(axis, Math.round(along / texel) * texel - along);
    }
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(toSun, 1100);
    // From high up a 600 m shadow box is invisible, so skip the shadow pass there.
    const near = camera.position.y < 380;
    sun.shadow.autoUpdate = near;
  }

  // ---------- Smoke and dust: soft quads that face the camera ----------
  let soft = null;
  if (typeof document !== 'undefined') {
    soft = kit.texture(64, 64, (ctx) => {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.6, 'rgba(255,255,255,0.55)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    });
  }
  const quad = kit.own(new THREE.PlaneGeometry(1, 1));
  function cloudOfQuads(count, opacity) {
    const material = kit.own(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity, ...(soft && { map: soft }) }));
    const mesh = new THREE.InstancedMesh(quad, material, count);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    kit.group.add(mesh);
    return mesh;
  }

  const ring = layout.walls.segments[0];
  const marks = layout.landmarks;
  const chimneys = [];
  while (chimneys.length < 120) {
    const x = random.range(-2200, 2200);
    const z = random.range(-1200, 1200);
    if (!insidePolygon(ring, x, z) || terrain.isWater(x, z)) continue;
    if ([marks.dragonpit, marks.red_keep].some((m) => Math.abs(x - m.center[0]) < m.footprint[0] / 2 + 40 && Math.abs(z - m.center[1]) < m.footprint[1] / 2 + 40)) continue;
    chimneys.push({ x, y: terrain.getHeight(x, z) + 10, z, phase: random() });
  }
  const PUFFS = 14;
  const smoke = cloudOfQuads(chimneys.length * PUFFS, 0.2);

  const places = [...layout.squares.map((s) => s.center), ...layout.streets.flatMap((s) => s.points)];
  const motes = Array.from({ length: 300 }, () => {
    const [px, pz] = random.pick(places);
    const x = px + random.range(-70, 70);
    const z = pz + random.range(-70, 70);
    return { x, y: terrain.getHeight(x, z) + random.range(0.5, 5), z, size: random.range(3, 9), phase: random() * 6.28 };
  });
  const dust = cloudOfQuads(motes.length, 0.07);
  dust.material.color.set('#c9a878');

  // ---------- Birds ----------
  const wings = (() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -1, 0.5, -0.15, 0, 0, -0.15, 0, 0, 0.35, 0, 0, -0.15, 1, 0.5, -0.15], 3));
    g.computeVertexNormals();
    return kit.own(g);
  })();
  const homes = [marks.red_keep.center, marks.dragonpit.center, marks.grand_sept.center, [-530, 1280], [-1300, 1300], [150, 250], [930, -30], [2100, 700]];
  const heights = [255, 190, 110, 45, 35, 60, 55, 70];
  const birds = Array.from({ length: 200 }, (_, i) => {
    const flock = i % homes.length;
    return { home: homes[flock], y: heights[flock] + random.range(-12, 12), radius: 40 + flock * 7 + random.range(-18, 18), angle: flock + random.range(-0.5, 0.5), speed: (flock % 2 ? 1 : -1) * random.range(0.14, 0.2), phase: random() * 6.28 };
  });
  const flock = new THREE.InstancedMesh(wings, kit.own(new THREE.MeshBasicMaterial({ color: '#2a2623', side: THREE.DoubleSide })), birds.length);
  flock.frustumCulled = false;
  kit.group.add(flock);

  const dummy = new THREE.Object3D();
  function animate(time, camera) {
    if (camera) dummy.quaternion.copy(camera.quaternion);
    chimneys.forEach((c, i) => {
      for (let k = 0; k < PUFFS; k++) {
        const age = (time * 0.035 + c.phase + k / PUFFS) % 1;
        dummy.position.set(c.x + age * age * 45 + Math.sin(age * 9 + i) * 3, c.y + age * 65, c.z - age * age * 18);
        dummy.scale.setScalar((2 + age * 15) * Math.min(1, age * 8) * Math.min(1, (1 - age) * 3));
        dummy.updateMatrix();
        smoke.setMatrixAt(i * PUFFS + k, dummy.matrix);
      }
    });
    motes.forEach((m, i) => {
      dummy.position.set(m.x + Math.sin(time * 0.17 + m.phase) * 9, m.y + Math.sin(time * 0.3 + m.phase * 2), m.z + Math.cos(time * 0.13 + m.phase) * 9);
      dummy.scale.setScalar(m.size);
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    });
    birds.forEach((b, i) => {
      const a = b.angle + time * b.speed;
      dummy.position.set(b.home[0] + Math.cos(a) * b.radius, b.y + Math.sin(time * 0.6 + b.phase) * 3, b.home[1] + Math.sin(a) * b.radius);
      dummy.rotation.set(0, Math.atan2(-Math.sin(a) * b.speed, Math.cos(a) * b.speed), 0);
      dummy.scale.set(1, Math.sin(time * 9 + b.phase), 1);
      dummy.updateMatrix();
      flock.setMatrixAt(i, dummy.matrix);
    });
    smoke.instanceMatrix.needsUpdate = dust.instanceMatrix.needsUpdate = flock.instanceMatrix.needsUpdate = true;
  }

  // ---------- Time of day ----------
  const original = scene && { fog: scene.fog, background: scene.background };
  const fog = new THREE.FogExp2(haze, 0.00018);
  const background = new THREE.Color(haze);
  // Image-based light: metal, water and scales reflect this sky instead of nothing.
  let studio = null;
  let reflection = null;
  function reflect() {
    if (!studio) return;
    const room = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial);
    room.add(dome);
    const next = studio.fromScene(room, 0.02, 1, 100);
    dome.geometry.dispose();
    scene.environment = enabled ? next.texture : null;
    scene.environmentIntensity = 0.45;
    reflection?.dispose();
    reflection = next;
  }
  let current = 'golden';
  let density = 0;
  let enabled = true;

  function apply() {
    if (!scene) return;
    scene.fog = enabled ? fog : original.fog;
    scene.background = enabled ? background : original.background;
  }
  function setTime(name) {
    if (!PRESETS[name]) return;
    current = name;
    grade();
    reflect();
    dust.visible = name !== 'night';
    flock.visible = PRESETS[name].birds;
  }
  /** Colours and light of the hour, as far as the weather leaves them. */
  const other = new THREE.Color();
  function grade() {
    const p = PRESETS[current];
    const { storm, flash } = weather;
    const dark = current === 'night' ? 0.16 : 1;
    const tone = (color, key, much = storm, by = dark) => (much ? color.set(p[key]).lerp(other.set(STORM[key]).multiplyScalar(by), much) : color.set(p[key]));
    // What light there is at night still shows walls and ways.
    const lamp = Math.sqrt(dark);
    const value = (key, by = 1) => p[key] + (STORM[key] * by - p[key]) * storm;
    tone(sun.color, 'sun', storm, lamp);
    sun.intensity = value('power');
    tone(hemisphere.color, 'sky', storm, lamp);
    tone(hemisphere.groundColor, 'ground', storm, lamp);
    hemisphere.intensity = value('fill') * (studio ? 0.72 : 1) + flash * (dark < 1 ? 1.1 : 1.6);
    tone(fog.color, 'fog', storm * 0.94);
    density = value('density');
    tone(background, 'horizon');
    // A strip of the evening stays under the clouds.
    for (const key of ['zenith', 'horizon', 'cloud', 'shade', 'ground']) tone(look[key].value, key, key === 'horizon' && current === 'golden' ? storm * 0.72 : storm);
    tone(look.sunColor.value, 'sun').multiplyScalar(1 - 0.8 * storm);
    look.cover.value = value('cover');
    look.rough.value = storm;
    lamps.value = (dark < 1 ? 0.13 : 0.1) * storm;
    look.night.value = p.stars && storm < 0.6 ? 1 : 0;
    tone(smoke.material.color, 'smoke');
  }
  setTime(current);
  animate(0);
  apply();

  const module = kit.finish({
    update(dt, { camera, time = 0 } = {}) {
      if (camera) {
        sky.position.copy(camera.position);
        // Thinner haze from high up, so the whole city still reads from the overview.
        fog.density = density / (1 + Math.max(0, camera.position.y - 300) / 1500);
        follow(camera);
      }
      look.time.value = time;
      // Seconds of the clock would let the clouds jump when the wind rises.
      look.drift.value.x += dt * 0.0045 * (1 + 3.5 * weather.storm);
      look.drift.value.y += dt * 0.0018 * (1 + 3.5 * weather.storm);
      animate(time, camera);
    },
    setTime,
    /** `storm` 0..1, `flash` the light of a bolt that struck towards `from`; see world/weather.js. */
    setWeather(storm, flash = 0, from = null) {
      if (from) look.bolt.value.set(from.x, from.y, from.z, flash);
      if (Math.abs(storm - weather.storm) < 0.003 && Math.abs(flash - weather.flash) < 0.004) return;
      Object.assign(weather, { storm, flash });
      grade();
      // What metal and water mirror is painted anew only now and then.
      if (Math.abs(storm - weather.mirrored) > 0.16 || (storm === 0) !== (weather.mirrored === 0)) {
        weather.mirrored = storm;
        reflect();
      }
    },
    /** Material of the sky, for water that mirrors it. */
    sky: skyMaterial,
    /** Lights the scene with reflections of the sky; needs the host's renderer. */
    setRenderer(renderer) {
      studio = new THREE.PMREMGenerator(renderer);
      setTime(current);
    },
    /** 0..1, how bright unlit things such as dust should look. */
    light: () => (({ night: 0.22, overcast: 0.75 })[current] ?? 1) * (1 - 0.35 * weather.storm),
    times: Object.keys(PRESETS),
    setEnabled(value) {
      enabled = value;
      kit.group.visible = value;
      apply();
    },
  });
  const disposeKit = module.dispose;
  module.dispose = () => {
    enabled = false;
    apply();
    if (reflection && scene) scene.environment = null;
    reflection?.dispose();
    studio?.dispose();
    sun.dispose();
    disposeKit();
  };
  return module;
}
