import { createKit, createRandom, insidePolygon, walk } from '../shared/kit.js';
import { createDetail } from './detail.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'streets-and-houses');
  const random = createRandom(seed);
  const ring = layout.walls.segments[0];
  const marks = layout.landmarks;
  const TILE = 1500;

  function segmentDistance(x, z, [ax, az], [bx, bz]) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  }
  const lines = (points) => points.slice(1).map((p, i) => [points[i], p]);
  const streets = layout.streets.flatMap((s) => lines(s.points).map(([a, b]) => ({ a, b, width: s.width })));
  const walls = lines([...ring, ring[0]]);

  const inRect = (x, z, m, margin) => Math.abs(x - m.center[0]) < m.footprint[0] / 2 + margin && Math.abs(z - m.center[1]) < m.footprint[1] / 2 + margin;
  function reserved(x, z, r) {
    if (terrain.isWater(x, z) || terrain.getHeight(x, z) < 4.5) return true;
    if (inRect(x, z, marks.dragonpit, 26) || inRect(x, z, marks.red_keep, 24)) return true;
    const f = marks.dragonpit.forecourt;
    if (x > f.x[0] - 30 && x < f.x[1] + 10 && z > f.z[0] - 30 && z < f.z[1] + 30) return true;
    if (Math.hypot(x - marks.grand_sept.center[0], z - marks.grand_sept.center[1]) < marks.grand_sept.plaza_radius + r + 3) return true;
    if (layout.squares.some((s) => Math.hypot(x - s.center[0], z - s.center[1]) < s.radius + r + 2)) return true;
    if (streets.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2 + r)) return true;
    return walls.some(([a, b]) => segmentDistance(x, z, a, b) < 9 + r);
  }

  // ---------- Geometry ----------
  const facade = (storeys) =>
    kit.texture(256, 256, (ctx, w, h) => {
      const r = createRandom(storeys * 17);
      ctx.fillStyle = '#efe9de';
      ctx.fillRect(0, 0, w, h);
      // Uneven plaster: soft stains, then fine grain.
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(120,95,70,${r.range(0.02, 0.07)})`;
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * h, r.range(8, 34), r.range(6, 20), r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = `rgba(90,70,50,${r.range(0.04, 0.16)})`;
        ctx.fillRect(r() * w, r() * h, r.range(1, 4), r.range(1, 3));
      }
      const floor = h / storeys;
      const opening = (x, y, width, height) => {
        ctx.fillStyle = '#7a6450';
        ctx.fillRect(x - 3, y - 3, width + 6, height + 6);
        const glass = ctx.createLinearGradient(0, y, 0, y + height);
        glass.addColorStop(0, '#17110d');
        glass.addColorStop(1, '#3d3026');
        ctx.fillStyle = glass;
        ctx.fillRect(x, y, width, height);
      };
      for (let s = 0; s < storeys; s++) {
        ctx.fillStyle = 'rgba(70,45,30,0.55)';
        ctx.fillRect(0, s * floor, w, 5);
        for (const u of [36, 112, 188]) {
          if (s === storeys - 1 && u === 112) opening(u - 4, s * floor + floor * 0.34, 40, floor * 0.66);
          else opening(u, s * floor + floor * 0.28, 30, floor * 0.42);
          // Rain streak under the sill.
          ctx.fillStyle = 'rgba(80,60,40,0.12)';
          ctx.fillRect(u + 6, s * floor + floor * 0.72, 16, floor * 0.2);
        }
      }
      ctx.fillStyle = 'rgba(70,55,40,0.35)';
      ctx.fillRect(0, h - 12, w, 12);
    });
  // Rows of rounded clay tiles.
  const tiles = kit.texture(256, 256, (ctx, w, h) => {
    const r = createRandom(3);
    const rows = 14;
    const columns = 20;
    const tw = w / columns;
    const th = h / rows;
    ctx.fillStyle = '#8d8178';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < rows; row++) {
      for (let col = -1; col < columns; col++) {
        const v = Math.floor(r.range(170, 255));
        const x = (col + (row % 2) / 2) * tw;
        const y = row * th;
        ctx.fillStyle = `rgb(${v},${v - 8},${v - 14})`;
        ctx.beginPath();
        ctx.moveTo(x + 0.6, y);
        ctx.lineTo(x + tw - 0.6, y);
        ctx.lineTo(x + tw - 0.6, y + th * 0.6);
        ctx.quadraticCurveTo(x + tw / 2, y + th * 1.25, x + 0.6, y + th * 0.6);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x + tw * 0.3, y, tw * 0.2, th * 0.8);
      }
    }
  });

  function geometry(positions, uvs) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return kit.own(g);
  }
  const quad = (p, u, a, b, c, d) => {
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
    u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  // Unit walls: four sides only.
  const sides = (() => {
    const p = [];
    const u = [];
    quad(p, u, [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]);
    quad(p, u, [0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5]);
    quad(p, u, [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]);
    quad(p, u, [-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5]);
    return geometry(p, u);
  })();
  const gableRoof = (() => {
    const p = [];
    const u = [];
    quad(p, u, [-0.54, -0.04, 0.58], [0.54, -0.04, 0.58], [0.54, 1, 0], [-0.54, 1, 0]);
    quad(p, u, [0.54, -0.04, -0.58], [-0.54, -0.04, -0.58], [-0.54, 1, 0], [0.54, 1, 0]);
    return geometry(p, u);
  })();
  const gableEnds = geometry(
    [0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0.96, 0, -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0.96, 0],
    [0, 0, 0.3, 0, 0.15, 0.3, 0, 0, 0.3, 0, 0.15, 0.3]
  );
  const hipRoof = (() => {
    const p = [];
    const u = [];
    const c = [[-0.56, -0.02, 0.56], [0.56, -0.02, 0.56], [0.56, -0.02, -0.56], [-0.56, -0.02, -0.56]];
    for (let i = 0; i < 4; i++) {
      p.push(...c[i], ...c[(i + 1) % 4], 0, 1, 0);
      u.push(0, 0, 1, 0, 0.5, 1);
    }
    return geometry(p, u);
  })();

  const surfaced = (map, strength, extra) => kit.material({ color: 0xffffff, map, normalMap: kit.normalMap(map, strength), ...extra });
  const walls2 = surfaced(facade(2), 2.5);
  const walls3 = surfaced(facade(3), 2.5);
  const plain = kit.material({ color: 0xffffff });
  const roofs = surfaced(tiles, 3.5, { side: THREE.DoubleSide, roughness: 0.82 });

  const plaster = ['#d6c4a2', '#c9b591', '#e2d5b8', '#b9a484', '#cfae8a', '#a9977b', '#d8c9ad', '#bfa98c'];
  const terracotta = ['#b05a3c', '#9c4a33', '#c06a45', '#8a4432', '#a9603f', '#7c3d2e', '#b87450', '#93503a'];
  const slumWall = ['#8d7b62', '#7d6c57', '#998468', '#6f604e'];
  const slumRoof = ['#6e4330', '#5d4434', '#7a5136', '#57402f', '#806040'];

  const records = [];
  function house(x, z, width, depth, angle, { storeys, slum = false, hip = false } = {}) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    let low = Infinity;
    let high = -Infinity;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const h = terrain.getHeight(x + (i * width * c) / 2 + (j * depth * s) / 2, z - (i * width * s) / 2 + (j * depth * c) / 2);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    const storey = slum ? 2.6 : 3.1;
    const h = storeys * storey + (high - low);
    const y = low - 0.4;
    const rise = depth * random.range(0.24, 0.4);
    const wallColor = random.pick(slum ? slumWall : plaster);
    let roofColor;
    const at = { x, z, ry: angle, tile: TILE };
    kit.add(sides, storeys > 2 ? walls3 : walls2, { ...at, y, sx: width, sy: h + 0.4, sz: depth, color: wallColor });
    if (hip) {
      kit.add(hipRoof, roofs, { ...at, y: y + h + 0.4, sx: width, sy: rise * 1.2, sz: depth, color: (roofColor = random.pick(terracotta)) });
    } else {
      kit.add(gableRoof, roofs, { ...at, y: y + h + 0.4, sx: width, sy: rise, sz: depth, color: (roofColor = random.pick(slum ? slumRoof : terracotta)) });
      kit.add(gableEnds, plain, { ...at, y: y + h + 0.4, sx: width, sy: rise, sz: depth, color: wallColor, shadow: false });
    }
    const chimney = random() < 0.16;
    if (chimney) {
      kit.add(kit.box, plain, { ...at, x: x + c * width * 0.3, z: z - s * width * 0.3, y: y + h, sx: 0.9, sy: rise + 1.2, sz: 0.9, color: '#8b7560', shadow: false });
    }
    records.push({ x, z, width, depth, angle, y, h, rise, storeys, slum, hip, wallColor, roofColor, chimney: chimney && !hip });
  }

  // ---------- Districts: each has its own street direction ----------
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  const bounds = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const seeds = [];
  for (let x = bounds[0]; x < bounds[1] + 200; x += 330) {
    for (let z = bounds[2]; z < bounds[3] + 200; z += 300) {
      const px = x + random.range(-110, 110);
      const pz = z + random.range(-100, 100);
      let angle = random.range(-0.5, 0.5);
      let best = 260;
      for (const s of streets) {
        const d = segmentDistance(px, pz, s.a, s.b);
        if (d < best) {
          best = d;
          angle = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
        }
      }
      seeds.push({ x: px, z: pz, angle });
    }
  }
  const slumArea = layout.districts.find((d) => d.id === 'flea_bottom');
  const density = quality === 'low' ? 0.6 : 1;

  seeds.forEach((district, index) => {
    const c = Math.cos(district.angle);
    const s = Math.sin(district.angle);
    const owns = (x, z) => {
      const mine = Math.hypot(x - district.x, z - district.z);
      return seeds.every((other, i) => i === index || Math.hypot(x - other.x, z - other.z) - mine > 7);
    };
    // Rows come in back-to-back pairs separated by lanes.
    let row = 0;
    for (let v = -290; v < 290; row++) {
      const slum = Math.hypot(district.x - slumArea.center[0], district.z - slumArea.center[1]) < slumArea.radius + 80;
      const depth = slum ? random.range(6, 8.5) : random.range(8.5, 11.5);
      v += depth + (row % 2 ? (slum ? 1.6 : 3.2) : 0.3);
      const bend = random.range(0, 6);
      for (let u = -300; u < 300; ) {
        const isSlum = Math.hypot(district.x + c * u + s * v - slumArea.center[0], district.z - s * u + c * v - slumArea.center[1]) < slumArea.radius;
        const width = isSlum ? random.range(3.5, 7) : random.range(6, 13);
        u += width / 2;
        const lv = v - depth / 2 + Math.sin(u * 0.025 + bend) * 2.2;
        const x = district.x + c * u + s * lv;
        const z = district.z - s * u + c * lv;
        u += width / 2 + (random() < 0.07 ? random.range(2.5, 6) : 0.25);
        if (random() > 0.95 * density) continue;
        if (!insidePolygon(ring, x, z) || !owns(x, z) || reserved(x, z, Math.max(width, depth) / 2)) continue;
        const tall = !isSlum && random() < 0.34;
        house(x, z, width, depth - (random() < 0.3 ? 1.2 : 0), district.angle + random.range(-0.05, 0.05), { storeys: isSlum ? (random() < 0.6 ? 1 : 2) : tall ? 3 : 2, slum: isSlum, hip: !isSlum && random() < 0.12 });
      }
    }
  });

  // Manses, small septs and watch towers break up the roofline.
  for (let i = 0; i < 420; i++) {
    const x = random.range(bounds[0], bounds[1]);
    const z = random.range(bounds[2], bounds[3]);
    if (!insidePolygon(ring, x, z) || reserved(x, z, 14) || Math.hypot(x - slumArea.center[0], z - slumArea.center[1]) < slumArea.radius) continue;
    const y = terrain.getHeight(x, z) - 1;
    const tall = random.range(13, 24);
    const size = random.range(5, 8);
    const color = random.pick(plaster);
    const round = random() < 0.4;
    kit.add(round ? kit.cylinder : kit.box, plain, { x, y, z, sx: size, sy: tall, sz: size, color, tile: TILE });
    kit.add(round ? kit.cone : kit.pyramid, roofs, { x, y: y + tall, z, sx: size * 1.2, sy: size * 0.9, sz: size * 1.2, color: random.pick(terracotta), tile: TILE });
    house(x + size / 2 + 6, z, 12, 10, 0, { storeys: 2, hip: true });
  }

  // Shanties and market huts outside the gates.
  for (const gate of layout.walls.gates) {
    if (gate.id === 'river_gate' || gate.id === 'kings_gate') continue;
    for (let i = 0; i < 160; i++) {
      const x = gate.pos[0] + random.range(-190, 190);
      const z = gate.pos[1] + random.range(-190, 190);
      if (insidePolygon(ring, x, z) || terrain.isWater(x, z) || walls.some(([a, b]) => segmentDistance(x, z, a, b) < 16)) continue;
      if (Math.abs(x - gate.pos[0]) < 12 || Math.abs(z - gate.pos[1]) < 8) continue;
      house(x, z, random.range(3, 7), random.range(3, 6), random.range(-0.4, 0.4), { storeys: 1, slum: true });
    }
  }

  // ---------- Main streets ----------
  const cobbles = kit.texture(512, 512, (ctx, w, h) => {
    const r = createRandom(11);
    ctx.fillStyle = '#b4aa9a';
    ctx.fillRect(0, 0, w, h);
    const cells = 32;
    const size = w / cells;
    for (let row = 0; row < cells; row++) {
      for (let col = -1; col < cells; col++) {
        const v = Math.floor(r.range(195, 245));
        ctx.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
        ctx.beginPath();
        ctx.ellipse((col + 0.5 + (row % 2) / 2) * size + r.range(-2, 2), (row + 0.5) * size + r.range(-2, 2), size * r.range(0.46, 0.58), size * r.range(0.42, 0.52), r.range(-0.4, 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const paving = kit.material({ color: '#b39b78', map: cobbles, normalMap: kit.normalMap(cobbles, 1.5) });
  const p = [];
  const u = [];
  for (const street of layout.streets) {
    walk(street.points, 12, ({ x, z, dx, dz, length }) => {
      const corner = (along, side) => {
        const px = x + dx * along - dz * side;
        const pz = z + dz * along + dx * side;
        return [px, terrain.getHeight(px, pz) + 0.35, pz];
      };
      const h = street.width / 2;
      const a = length / 2 + 0.5;
      quad(p, u, corner(-a, h), corner(a, h), corner(a, -h), corner(-a, -h));
    });
  }
  kit.mesh(geometry(p, u), paving).castShadow = false;

  const detail = createDetail(THREE, kit, terrain, records, { quality, seed });

  return kit.finish({
    houseCount: records.length,
    update(dt, { camera } = {}) {
      if (camera) detail.update(camera);
    },
  });
}
