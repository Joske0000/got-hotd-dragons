import { createKit, createRandom, insidePolygon } from '../shared/kit.js';

// Sky, sun, haze, chimney smoke, dust and birds. Four draw calls of its own.
// Shadows need renderer.shadowMap.enabled in the host.
export function createModule(THREE, { layout, terrain, scene, seed = 129 } = {}) {
  const kit = createKit(THREE, 'atmosphere');
  const random = createRandom(seed);
  const haze = layout.palette.haze;

  const PRESETS = {
    golden: { zenith: '#6f8fb8', horizon: haze, cloud: '#fff0d6', shade: '#b59a8c', cover: 0.46, sun: '#ffe2b8', power: 2.9, sky: '#dfe8ff', ground: '#5a4a3a', fill: 1.3, fog: haze, density: 0.00018, smoke: '#b9aea2', birds: true },
    day: { zenith: '#6f9cc4', horizon: '#cfd9dc', cloud: '#ffffff', shade: '#b4c0c9', cover: 0.34, sun: '#fff0d8', power: 3.1, sky: '#dcebf7', ground: '#5c5242', fill: 1.35, fog: '#c2ced3', density: 0.00015, smoke: '#c4c2bd', birds: true },
    overcast: { zenith: '#7f8890', horizon: '#aeb0ad', cloud: '#c9cacb', shade: '#777c84', cover: 0.82, sun: '#dfe3e8', power: 0.8, sky: '#d5dbe2', ground: '#4c4740', fill: 1.7, fog: '#a9aba9', density: 0.00024, smoke: '#8f8d8a', birds: true },
    night: { zenith: '#050a18', horizon: '#1b2438', cloud: '#2b3348', shade: '#121828', cover: 0.3, sun: '#9db4ea', power: 1.5, sky: '#6f83bd', ground: '#2a2530', fill: 1.7, fog: '#141b2c', density: 0.00016, smoke: '#3a3f4e', birds: false, stars: true },
  };

  // ---------- Sky ----------
  const skies = {};
  function skyTexture(name) {
    if (typeof document === 'undefined') return null;
    if (skies[name]) return skies[name];
    const p = PRESETS[name];
    // Stars need the finer canvas, otherwise they show as blocks.
    const W = p.stars ? 2048 : 1024;
    const H = W / 2;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(W, H);
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const [zenith, horizon, cloud, shade] = [p.zenith, p.horizon, p.cloud, p.shade].map(rgb);
    const lerp = (a, b, t) => a + (b - a) * t;
    const hash = (x, y) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const noise = (x, y) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = (x - ix) * (x - ix) * (3 - 2 * (x - ix));
      const fy = (y - iy) * (y - iy) * (3 - 2 * (y - iy));
      return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), fx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
    };
    const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.26 + noise(x * 4.3, y * 4.3) * 0.14 + noise(x * 8.7, y * 8.7) * 0.1;
    // The canvas maps to the upper hemisphere and a little below the horizon.
    for (let row = 0; row < H; row++) {
      const elevation = Math.PI / 2 - (row / H) * Math.PI;
      const up = Math.sin(elevation);
      for (let column = 0; column < W; column++) {
        const azimuth = (column / W) * Math.PI * 2;
        const t = Math.max(0, up) ** 0.55;
        const color = [0, 1, 2].map((k) => lerp(horizon[k], zenith[k], t));
        if (up > 0.015) {
          // Cumulus layer seen as a flat ceiling.
          const reach = Math.cos(elevation) / (up + 0.08);
          const x = Math.cos(azimuth) * reach * 1.7;
          const z = Math.sin(azimuth) * reach * 1.7;
          const density = Math.min(1, Math.max(0, (fbm(x + 31, z + 17) - (1 - p.cover) * 0.9) * 3.2));
          const amount = density * Math.min(1, up * 6);
          const light = Math.min(1, Math.max(0, (fbm(x * 1.6 + 5, z * 1.6 + 9) - 0.3) * 2));
          for (let k = 0; k < 3; k++) color[k] = lerp(color[k], lerp(shade[k], cloud[k], light), amount);
          if (p.stars && hash(column, row) > 0.9993) for (let k = 0; k < 3; k++) color[k] = lerp(color[k], 210, 1 - amount);
        }
        image.data.set([...color, 255], (row * W + column) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = kit.own(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    return (skies[name] = texture);
  }

  const skyMaterial = kit.own(new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  const sky = kit.mesh(new THREE.SphereGeometry(20000, 32, 16), skyMaterial);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  sky.castShadow = sky.receiveShadow = false;

  // ---------- Light ----------
  const hemisphere = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  const elevation = THREE.MathUtils.degToRad(28);
  // South-west: -X and +Z.
  const toSun = new THREE.Vector3(-Math.cos(elevation) * Math.SQRT1_2, Math.sin(elevation), Math.cos(elevation) * Math.SQRT1_2);
  const SHADOW = 600;
  const MAP = 2048;
  sun.castShadow = true;
  sun.shadow.mapSize.set(MAP, MAP);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -SHADOW / 2;
  sun.shadow.camera.right = sun.shadow.camera.top = SHADOW / 2;
  sun.shadow.camera.near = 100;
  sun.shadow.camera.far = 2200;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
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
    const near = camera.position.y < 500;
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
  let current = 'golden';
  let enabled = true;

  function apply() {
    if (!scene) return;
    scene.fog = enabled ? fog : original.fog;
    scene.background = enabled ? background : original.background;
  }
  function setTime(name) {
    const p = PRESETS[name];
    if (!p) return;
    current = name;
    sun.color.set(p.sun);
    sun.intensity = p.power;
    hemisphere.color.set(p.sky);
    hemisphere.groundColor.set(p.ground);
    hemisphere.intensity = p.fill;
    fog.color.set(p.fog);
    fog.density = p.density;
    background.set(p.horizon);
    skyMaterial.map = skyTexture(name);
    skyMaterial.color.set(skyMaterial.map ? '#ffffff' : p.horizon);
    skyMaterial.needsUpdate = true;
    smoke.material.color.set(p.smoke);
    dust.visible = name !== 'night';
    flock.visible = p.birds;
  }
  setTime(current);
  animate(0);
  apply();

  const module = kit.finish({
    update(dt, { camera, time = 0 } = {}) {
      if (camera) {
        sky.position.copy(camera.position);
        // Thinner haze from high up, so the whole city still reads from the overview.
        fog.density = PRESETS[current].density / (1 + Math.max(0, camera.position.y - 300) / 1500);
        follow(camera);
      }
      animate(time, camera);
    },
    setTime,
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
    sun.dispose();
    disposeKit();
  };
  return module;
}
