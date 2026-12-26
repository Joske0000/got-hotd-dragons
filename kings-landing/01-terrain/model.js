import { createKit, createRandom, insidePolygon } from '../shared/kit.js';
import { createCliff } from './cliff.js';
import { createVegetation, createWilds } from './vegetation.js';
import { createSea } from './sea.js';
import { windOf } from '../shared/wind.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129, shared = false } = {}) {
  const kit = createKit(THREE, 'terrain');
  const random = createRandom(seed);
  const cell = { low: 40, medium: 20, high: 12, extreme: 10 }[quality] ?? 20;
  const ring = layout.walls.segments[0];
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;

  const palette = Object.fromEntries(Object.entries(layout.palette).map(([k, v]) => [k, new THREE.Color(v)]));
  const fields = ['#6f7f3a', '#808b45', '#5d7434', '#8f8b4b', '#66753a', '#9a9350', '#74603f'].map((c) => new THREE.Color(c));
  const hash = (a, b) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;

  const detail = kit.texture(256, 256, (ctx, w, h) => {
    const r = createRandom(7);
    ctx.fillStyle = '#e4e4e4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(r.range(175, 255));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(r() * w, r() * h, r.range(1, 4), r.range(1, 4));
    }
  });
  const ground = kit.material({ vertexColors: true, map: detail, normalMap: kit.normalMap(detail, 1.4), roughness: 1 });
  // Patches of lusher and drier growth at several scales, so the ground never looks like flat colour.
  // Where a fire has been it is black, and glows for a while; see burnAt() in wind.js.
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.burnMap = windOf(THREE).burnMap;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nvarying vec2 vGroundAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;\nvGroundAt = (modelMatrix * vec4(position, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        varying vec2 vGroundAt;
        uniform sampler2D burnMap;
        float groundHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float groundNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(groundHash(i), groundHash(i + vec2(1, 0)), f.x), mix(groundHash(i + vec2(0, 1)), groundHash(i + 1.0), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float growth = groundNoise(vGround * 0.035) * 0.5 + groundNoise(vGround * 0.14 + 5.0) * 0.3 + groundNoise(vGround * 0.6) * 0.2;
        diffuseColor.rgb *= mix(vec3(0.72, 0.8, 0.66), vec3(1.25, 1.18, 1.1), growth);
        float groundRange = distance(vGroundAt, cameraPosition.xz);
        vec2 groundBurn = groundRange < 760.0 ? textureLod(burnMap, vGroundAt / 1536.0, 0.0).rg * smoothstep(750.0, 680.0, groundRange) : vec2(0.0);
        if (groundRange > 640.0) groundBurn.x += textureLod(burnMap, vGroundAt / 6144.0, 0.0).a * smoothstep(640.0, 730.0, groundRange) * smoothstep(2700.0, 2300.0, groundRange);
        float groundAsh = groundNoise(vGround * 0.9) * 0.6 + groundNoise(vGround * 3.1) * 0.4;
        groundBurn.x = smoothstep(0.15, 0.7, groundBurn.x + (groundAsh - 0.5) * 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.016, 0.014, 0.012), vec3(0.09, 0.085, 0.08), smoothstep(0.55, 0.85, groundAsh)), groundBurn.x * 0.93);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(2.6, 0.48, 0.05) * groundBurn.y * smoothstep(0.45, 0.75, groundAsh);');
  };
  const wilds = createWilds(layout, terrain);
  const forestFloor = new THREE.Color('#34431f');
  const orchardGrass = new THREE.Color('#6d8440');
  const cityGrass = new THREE.Color('#66763a');
  const [mud, sand] = ['#7c6d50', '#c9b58a'].map((c) => new THREE.Color(c));
  const slums = layout.districts[0];

  function colorAt(x, z, h, slope, out) {
    if (slope > 0.42) out.copy(palette.rock);
    else if (h < 1.7) out.copy(mud).lerp(sand, terrain.bay(x));
    else if (insidePolygon(ring, x, z)) {
      // Yards and gardens are green, trodden ground shows through; hardly any grass in Flea Bottom.
      const poor = Math.max(0, 1 - Math.hypot(x - slums.center[0], z - slums.center[1]) / (slums.radius * 1.25));
      out.copy(palette.dirt_street).lerp(cityGrass, Math.max(0.12, 0.35 + 0.65 * wilds.noise(x * 0.02, z * 0.02) - poor * 1.4));
    } else {
      const plot = wilds.field(x, z);
      if (wilds.beyond(x, z)) out.copy(fields[2]);
      else if (plot.orchard) out.copy(orchardGrass);
      else out.copy(fields[Math.floor(plot.id * fields.length)]);
      out.lerp(forestFloor, 0.85 * wilds.wood(x, z));
    }
    if (slope > 0.22 && slope <= 0.42 && h > 3.2) out.lerp(palette.rock, (slope - 0.22) * 4);
    // Mud on the banks of the river, sand on the bay; grass comes in between by and by.
    if (h >= 1.7 && h < 4.4 && slope <= 0.42) out.lerp(shoreTone.copy(mud).lerp(sand, terrain.bay(x)), Math.min(1, Math.max(0, (4.4 - h - 1.4 * wilds.noise(x * 0.06, z * 0.06)) / 2)));
    return out.offsetHSL(0, 0, (hash(Math.round(x / 9), Math.round(z / 9)) - 0.5) * 0.035);
  }

  const shoreTone = new THREE.Color();
  const color = new THREE.Color();
  const normal = new THREE.Vector3();
  function patch(px, pz, width, depth, size) {
    const nx = Math.max(1, Math.round(width / size));
    const nz = Math.max(1, Math.round(depth / size));
    const positions = [];
    const normals = [];
    const colors = [];
    const uvs = [];
    const index = [];
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = px + (width * i) / nx;
        const z = pz + (depth * j) / nz;
        const h = terrain.getHeight(x, z);
        const gx = (terrain.getHeight(x + 4, z) - terrain.getHeight(x - 4, z)) / 8;
        const gz = (terrain.getHeight(x, z + 4) - terrain.getHeight(x, z - 4)) / 8;
        normal.set(-gx, 1, -gz).normalize();
        colorAt(x, z, h, Math.hypot(gx, gz), color);
        positions.push(x, h, z);
        normals.push(normal.x, normal.y, normal.z);
        colors.push(color.r, color.g, color.b);
        uvs.push(x / 45, z / 45);
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        const b = a + nx + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(index);
    kit.mesh(g, ground).castShadow = false;
  }

  for (let x = x0; x < x1; x += 2000) for (let z = z0; z < z1; z += 2000) patch(x, z, Math.min(2000, x1 - x), Math.min(2000, z1 - z), cell);
  const far = 9000;
  // In the free-flight world the shared land, its mountains and its sea go on beyond the borders.
  if (!shared) {
    patch(-far, -far, far * 2, far + z0, 150);
    patch(-far, z1, far * 2, far - z1, 150);
    patch(-far, z0, far + x0, z1 - z0, 100);
    patch(x1, z0, far - x1, z1 - z0, 100);
  }

  const sea = shared ? null : createSea(THREE, kit, layout, terrain, far);

  const { scrub } = createCliff(THREE, kit, { layout, terrain, quality, seed });

  // Loose rocks along the north shore, most of them at the foot of the cliff.
  const rock = kit.own(new THREE.DodecahedronGeometry(1, 0));
  const rockMaterial = kit.material({ color: layout.palette.rock, flatShading: true });
  for (let x = -1800; x < 3300; x += 7) {
    const line = layout.water.north_shore;
    const i = line.findIndex((p) => p[0] >= x);
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const shore = az + ((x - ax) / (bx - ax)) * (bz - az);
    const cliff = x > 850 && x < 2000;
    if (!cliff && (random() > 0.22 || (x > -1650 && x < 350))) continue;
    for (let k = 0; k < (cliff ? 2 : 1); k++) {
      const inland = cliff ? random.range(-75, -14) : random.range(-6, 8);
      const size = cliff ? random.range(1, 5) : random.range(1.5, 4);
      const px = x + random.range(-6, 6);
      const pz = shore - inland;
      kit.add(rock, rockMaterial, { x: px, y: cliff ? terrain.getHeight(px, pz - 3) * 0.8 - 0.4 : terrain.getHeight(px, pz) + 0.2, z: pz, sx: size, sy: size * random.range(0.7, 1.7), sz: size, ry: random() * 6, rx: random(), tile: 1600 });
    }
  }

  const vegetation = createVegetation(THREE, kit, { layout, terrain, quality, seed, colorAt, wilds, margin: shared ? 0 : 700 });

  // Mountain ring on the horizon, open towards the sea in the east.
  if (!shared) {
    const peaks = [];
    const faces = [];
    const segments = 160;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const east = Math.max(0, Math.cos(a)) ** 3;
      const h = (260 + 320 * hash(i % segments, 3) + 130 * Math.sin(a * 9)) * (1 - east);
      for (const [radius, height] of [[7200, 0], [8100, h], [9000, 0]]) peaks.push(Math.cos(a) * radius, height, Math.sin(a) * radius);
      if (i < segments) {
        const n = i * 3;
        faces.push(n, n + 1, n + 3, n + 1, n + 4, n + 3, n + 1, n + 2, n + 4, n + 2, n + 5, n + 4);
      }
    }
    const mountains = new THREE.BufferGeometry();
    mountains.setAttribute('position', new THREE.Float32BufferAttribute(peaks, 3));
    mountains.setIndex(faces);
    mountains.computeVertexNormals();
    kit.mesh(mountains, kit.material({ color: '#6d6f5c', side: THREE.DoubleSide })).castShadow = false;
  }

  const module = kit.finish({
    update(dt, { camera, time = 0 } = {}) {
      sea?.update(time, camera);
      vegetation.update(camera, time);
    },
  });
  // Dragons climb through the scrub of the cliff.
  module.group.traverse((o) => {
    if (o.isMesh && o.material === scrub) o.userData.soft = true;
  });
  return module;
}
