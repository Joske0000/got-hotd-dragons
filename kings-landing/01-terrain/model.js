import { createKit, createRandom, insidePolygon } from '../shared/kit.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'terrain');
  const random = createRandom(seed);
  const cell = { low: 40, medium: 20, high: 12 }[quality] ?? 20;
  const ring = layout.walls.segments[0];
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;

  const palette = Object.fromEntries(Object.entries(layout.palette).map(([k, v]) => [k, new THREE.Color(v)]));
  const fields = ['#7E7A48', '#8C8450', '#6E7340', '#97854F', '#77653F', '#858B50'].map((c) => new THREE.Color(c));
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
  const ground = kit.material({ vertexColors: true, map: detail, roughness: 1 });

  function colorAt(x, z, h, slope, out) {
    if (slope > 0.42 || h < 0) out.copy(palette.rock);
    else if (h < 3.2) out.set('#8d7c5c');
    else if (insidePolygon(ring, x, z)) out.copy(palette.dirt_street);
    else {
      const wx = x + Math.sin(z * 0.006) * 40;
      const wz = z + Math.sin(x * 0.005) * 40;
      out.copy(fields[Math.floor(hash(Math.floor(wx / 170), Math.floor(wz / 130)) * fields.length)]);
    }
    if (slope > 0.22 && slope <= 0.42 && h > 3.2) out.lerp(palette.rock, (slope - 0.22) * 4);
    return out.offsetHSL(0, 0, (hash(Math.round(x / 9), Math.round(z / 9)) - 0.5) * 0.035);
  }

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
  patch(-far, -far, far * 2, far + z0, 150);
  patch(-far, z1, far * 2, far - z1, 150);
  patch(-far, z0, far + x0, z1 - z0, 100);
  patch(x1, z0, far - x1, z1 - z0, 100);

  // Water: tiling ripple normal map, scrolled in update().
  let ripples = null;
  if (typeof document !== 'undefined') {
    ripples = kit.texture(256, 256, (ctx, w, h) => {
      const image = ctx.createImageData(w, h);
      const height = (u, v) => Math.sin((u * 3 + v) * Math.PI * 2) + 0.6 * Math.sin((u * 2 - v * 5) * Math.PI * 2) + 0.35 * Math.sin((u * 9 + v * 7) * Math.PI * 2);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = height((x + 1) / w, y / h) - height(x / w, y / h);
          const dy = height(x / w, (y + 1) / h) - height(x / w, y / h);
          image.data.set([128 - dx * 320, 128 - dy * 320, 255, 255], (y * w + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
    }, [220, 220]);
    ripples.colorSpace = THREE.NoColorSpace;
  }
  const water = kit.material({ color: '#4a6470', roughness: 0.22, metalness: 0.15, normalMap: ripples });
  if (ripples) water.normalScale.set(0.55, 0.55);
  kit.mesh(new THREE.PlaneGeometry(far * 2, far * 2).rotateX(-Math.PI / 2), water).castShadow = false;

  // Rocks along the north shore, larger below the Red Keep.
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
    for (let k = 0; k < (cliff ? 5 : 1); k++) {
      const inland = random.range(-6, cliff ? 55 : 8);
      const size = cliff ? random.range(4, 13) : random.range(1.5, 4);
      const px = x + random.range(-6, 6);
      const pz = shore - inland;
      kit.add(rock, rockMaterial, { x: px, y: terrain.getHeight(px, pz - 3) * (inland > 0 ? 0.8 : 0) + 1, z: pz, sx: size, sy: size * random.range(0.7, 1.7), sz: size, ry: random() * 6, rx: random(), tile: 1600 });
    }
  }

  // Trees outside the walls, grouped in groves.
  const crown = kit.own(new THREE.IcosahedronGeometry(1, 0).translate(0, 0.8, 0));
  const leaves = kit.material({ color: 0xffffff, flatShading: true });
  const tourney = layout.landmarks.tourney_grounds;
  for (let grove = 0; grove < 750; grove++) {
    const gx = random.range(x0 - 800, x1 + 800);
    const gz = random.range(z0 - 800, z1 + 800);
    for (let t = random.range(4, 22); t > 0; t--) {
      const x = gx + random.range(-45, 45);
      const z = gz + random.range(-45, 45);
      if (insidePolygon(ring, x, z) || terrain.isWater(x, z) || terrain.getHeight(x, z) < 5) continue;
      if (Math.abs(x - tourney.center[0]) < 200 && Math.abs(z - tourney.center[1]) < 140) continue;
      if (Math.abs(x - 1350) < 260 && Math.abs(z - 800) < 210) continue;
      const nearGate = layout.walls.gates.some((g) => Math.hypot(x - g.pos[0], z - g.pos[1]) < 150);
      const nearWall = ring.some((p) => Math.hypot(x - p[0], z - p[1]) < 60);
      if (nearGate || nearWall) continue;
      const s = random.range(2.2, 4.5);
      kit.add(crown, leaves, { x, y: terrain.getHeight(x, z) - 0.5, z, sx: s, sy: s * random.range(1, 1.8), sz: s, ry: random() * 6, color: random.pick(['#4c5730', '#5a6236', '#43502c', '#65693a']), tile: 6000, shadow: false });
    }
  }

  // Mountain ring on the horizon, open towards the sea in the east.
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
  kit.mesh(mountains, kit.material({ color: '#6d6f5c', side: THREE.DoubleSide, flatShading: true })).castShadow = false;

  return kit.finish({
    update(dt) {
      if (!ripples) return;
      ripples.offset.x = (ripples.offset.x + dt * 0.012) % 1;
      ripples.offset.y = (ripples.offset.y + dt * 0.007) % 1;
    },
  });
}
