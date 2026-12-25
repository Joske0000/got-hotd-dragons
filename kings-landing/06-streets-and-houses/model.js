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
  // Plots kept free for halls, bell towers and small gardens.
  const plots = [];
  const taken = (x, z, r) => plots.some((p) => Math.abs(p.x - x) < p.r + r && Math.hypot(p.x - x, p.z - z) < p.r + r);
  function reserved(x, z, r) {
    if (taken(x, z, r)) return true;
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
  // Four facades side by side (see `variants` in shared/surface.js): plain plaster, timber framing, a stone
  // ground floor, crumbling plaster over brick. Windows and doors sit at the same places in all of them,
  // because the close-up layer puts its frames there.
  const VARIANTS = 4;
  const SIZE = 256;
  const openings = (storeys, visit) => {
    const floor = SIZE / storeys;
    for (let s = 0; s < storeys; s++) {
      for (const u of [36, 112, 188]) {
        if (s === storeys - 1 && u === 112) visit(u - 4, s * floor + floor * 0.34, 40, floor * 0.66, true);
        else visit(u, s * floor + floor * 0.28, 30, floor * 0.42, false);
      }
    }
  };
  const facade = (storeys) =>
    kit.texture(SIZE * VARIANTS, SIZE, (ctx, W, h) => {
      const r = createRandom(storeys * 17);
      const w = SIZE;
      const floor = h / storeys;
      ctx.fillStyle = '#efe9de';
      ctx.fillRect(0, 0, W, h);
      // Uneven plaster: soft stains, then fine grain.
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = `rgba(120,95,70,${r.range(0.03, 0.09)})`;
        ctx.beginPath();
        ctx.ellipse(r() * W, r() * h, r.range(8, 34), r.range(6, 20), r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      const stones = (x0, y0, width, height, row, colour) => {
        for (let y = y0; y < y0 + height; y += row) {
          for (let x = x0 - r() * row; x < x0 + width; ) {
            const bw = r.range(1, 2.2) * row;
            const v = r.range(0.72, 1);
            const left = Math.max(x0, x);
            ctx.fillStyle = `rgb(${colour.map((c) => Math.floor(c * v)).join()})`;
            ctx.fillRect(left + 0.7, y + 0.7, Math.min(x + bw, x0 + width) - left - 1.4, Math.min(row, y0 + height - y) - 1.4);
            x += bw;
          }
        }
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(w, 0, w, h);
      ctx.clip();
      ctx.strokeStyle = '#6a4d36';
      for (let s = 0; s < storeys; s++) {
        const y = s * floor;
        ctx.lineWidth = 7;
        for (const x of [4, 88, 166, 252]) ctx.strokeRect(w + x, y, 0.1, floor);
        ctx.strokeRect(w, y + 4, w, 0.1);
        ctx.lineWidth = 5;
        for (const [a, b] of [[4, 34], [252, 222]]) {
          ctx.beginPath();
          ctx.moveTo(w + a, y + floor);
          ctx.lineTo(w + b, y);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.fillStyle = '#7d7466';
      ctx.fillRect(w * 2, h - floor, w, floor);
      stones(w * 2, h - floor, w, floor, 11, [214, 203, 182]);
      for (let i = 0; i < 9; i++) {
        const [px, py, pw, ph] = [w * 3 + r() * (w - 60), r() * (h - 40), r.range(26, 60), r.range(16, 44)];
        ctx.fillStyle = '#85705c';
        ctx.fillRect(px, py, pw, ph);
        stones(px, py, pw, ph, 5, [196, 150, 118]);
      }
      for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = `rgba(90,70,50,${r.range(0.04, 0.16)})`;
        ctx.fillRect(r() * W, r() * h, r.range(1, 4), r.range(1, 3));
      }
      for (let v = 0; v < VARIANTS; v++) {
        const x0 = v * w;
        for (let s = 0; s < storeys; s++) {
          ctx.fillStyle = 'rgba(70,45,30,0.55)';
          ctx.fillRect(x0, s * floor, w, 5);
        }
        openings(storeys, (u, y, width, height, door) => {
          const x = x0 + u;
          ctx.fillStyle = v === 2 ? '#c9bca2' : '#7a6450';
          ctx.fillRect(x - 4, y - 5, width + 8, height + 9);
          const glassy = ctx.createLinearGradient(0, y, 0, y + height);
          glassy.addColorStop(0, '#17110d');
          glassy.addColorStop(1, '#3d3026');
          ctx.fillStyle = door ? '#4a3524' : glassy;
          ctx.fillRect(x, y, width, height);
          ctx.fillStyle = 'rgba(20,14,10,0.7)';
          if (door) for (let k = 8; k < width; k += 8) ctx.fillRect(x + k, y, 1.5, height);
          else {
            ctx.fillStyle = '#6a5442';
            ctx.fillRect(x + width / 2 - 1, y, 2, height);
            ctx.fillRect(x, y + height * 0.4, width, 2);
            // Shutters, open against the wall.
            ctx.fillStyle = ['#8a745c', '#6f4a34', '#7f8770', '#8a6a4a'][v];
            for (const side of [-15, width + 4]) ctx.fillRect(x + side, y - 1, 11, height + 2);
            ctx.fillStyle = 'rgba(80,60,40,0.12)';
            ctx.fillRect(x + 6, y + height + 4, 16, floor * 0.2);
          }
        });
      }
      ctx.fillStyle = 'rgba(70,55,40,0.35)';
      ctx.fillRect(0, h - 12, W, 12);
    });
  // Window panes only; lit at night, a different handful in every house.
  const panes = (storeys) =>
    kit.texture(SIZE * VARIANTS, SIZE, (ctx, W, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, h);
      ctx.fillStyle = '#ffffff';
      for (let v = 0; v < VARIANTS; v++) {
        openings(storeys, (u, y, width, height, door) => {
          if (door) return;
          for (const [a, b] of [[0, 0.44], [0.54, 0.46]]) for (const [c, d] of [[0, 0.38], [0.46, 0.54]]) ctx.fillRect(v * SIZE + u + a * width, y + c * height, b * width, d * height);
        });
      }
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
    [0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1]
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

  const surfaced = (map, strength, extra, effects) => kit.shade(kit.material({ color: 0xffffff, map, normalMap: kit.normalMap(map, strength), ...extra }), { weather: 0.7, ...effects });
  const lived = (storeys) => {
    const emissiveMap = panes(storeys);
    return surfaced(facade(storeys), 2.5, emissiveMap && { emissive: '#ffb060', emissiveIntensity: 5, emissiveMap }, { variants: VARIANTS, ...(emissiveMap && { night: true, windows: [3 * VARIANTS, storeys] }) });
  };
  const walls2 = lived(2);
  const walls3 = lived(3);
  const plain = kit.material({ color: 0xffffff });
  const attic = kit.texture(256, 128, (ctx, w, h) => {
    const r = createRandom(41);
    ctx.fillStyle = '#d9d0c0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = `rgba(90,70,50,${r.range(0.05, 0.2)})`;
      ctx.fillRect(r() * w, r() * h, r.range(1, 5), r.range(1, 4));
    }
    ctx.strokeStyle = '#6a4d36';
    ctx.lineWidth = 6;
    for (const [a, b, c, d] of [[0, h - 4, w, h - 4], [50, h * 0.52, 206, h * 0.52], [128, 0, 128, h * 0.52], [70, h, 70, h * 0.52], [186, h, 186, h * 0.52], [0, h, 128, 0], [w, h, 128, 0]]) {
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.stroke();
    }
    ctx.fillStyle = '#6a4d36';
    ctx.fillRect(108, h * 0.56, 40, 44);
    ctx.fillStyle = '#1d1611';
    ctx.fillRect(113, h * 0.6, 30, 34);
  });
  const attics = surfaced(attic, 2);
  const roofs = surfaced(tiles, 3.5, { side: THREE.DoubleSide, roughness: 0.82 });

  const plaster = ['#d6c4a2', '#c9b591', '#e2d5b8', '#b9a484', '#cfae8a', '#a9977b', '#d8c9ad', '#bfa98c'];
  // Sun-bleached clay: ochre and brown, with a redder roof here and there.
  const terracotta = ['#c29468', '#ad7f56', '#cda577', '#97704f', '#b88459', '#8b6a50', '#c59a68', '#a87552', '#b06a48'];
  const slumWall = ['#8d7b62', '#7d6c57', '#998468', '#6f604e'];
  const slumRoof = ['#80604a', '#6d5644', '#8c6b4c', '#665140', '#917352'];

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
      kit.add(gableEnds, attics, { ...at, y: y + h + 0.4, sx: width, sy: rise, sz: depth, color: wallColor, shadow: false });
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

  for (const [kind, count, r] of [['hall', 24, 17], ['belfry', 18, 7], ['garden', 130, 6]]) {
    for (let placed = 0, tries = 0; placed < count && tries < 6000; tries++) {
      const x = random.range(bounds[0], bounds[1]);
      const z = random.range(bounds[2], bounds[3]);
      if (!insidePolygon(ring, x, z) || reserved(x, z, r)) continue;
      const home = seeds.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
      plots.push({ kind, x, z, r, ry: home.angle });
      placed++;
    }
  }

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

  // ---------- Halls, bell towers and gardens ----------
  const masonry = kit.masonry({ color: 0xffffff }, { course: 0.6 });
  const slates = kit.roofing({ color: 0xffffff });
  const glass = kit.glow({ color: '#1b1412' });
  const cupola = kit.own(new THREE.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2));
  const { pane } = kit.lancet();
  const crownShape = kit.own(new THREE.IcosahedronGeometry(1, 1));
  const foliage = kit.material({ color: 0xffffff, flatShading: true });
  for (const { kind, x, z, ry } of plots) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const y = terrain.getHeight(x, z) - 1.5;
    // u along the ridge, v across it.
    const put = (geometry, mat, u, up, v, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x: x + u * c + v * s, y: y + up, z: z - u * s + v * c, sx, sy, sz, ...extra, ry: ry + (extra.ry ?? 0) });
    const window = (u, up, v, face, width, height) => {
      put(pane, glass, u, up, v, width, height, 0.2, { ry: face, shadow: false });
      for (const [o, w, h] of [[-width * 0.62, 0.3, height], [width * 0.62, 0.3, height]]) put(kit.box, masonry, u + Math.cos(face) * o, up, v - Math.sin(face) * o, w, h * 0.85, 0.5, { ry: face, color: '#e6dcc6', shadow: false });
    };
    if (kind === 'hall') {
      const wall = random.pick(['#d8ccb4', '#c4b79e', '#b9ad97', '#e0d6c0']);
      const [length, width, height, rise] = [random.range(25, 31), random.range(12, 15), random.range(9, 12), random.range(5, 7)];
      put(kit.box, masonry, 0, 0, 0, length, height + 1.5, width, { color: wall });
      put(kit.prism, masonry, 0, height + 1.5, 0, length, rise, width, { color: wall, shadow: false });
      kit.gable(slates, { x, y: y + height + 1.3, z, w: length + 1.6, d: width + 2, rise: rise + 0.8, ry, thick: 0.4, color: random.pick(terracotta) });
      const bays = Math.round(length / 5);
      for (let i = 0; i <= bays; i++) {
        for (const side of [-1, 1]) {
          put(kit.box, masonry, (i / bays - 0.5) * (length - 1), 0, side * (width / 2 + 0.6), 1.1, height * 0.85, 1.6, { color: wall });
          if (i < bays) window(((i + 0.5) / bays - 0.5) * (length - 1), 5, side * width / 2, side > 0 ? 0 : Math.PI, 1.3, 4);
        }
      }
      for (const side of [-1, 1]) {
        window((side * length) / 2, height, 0, (side * Math.PI) / 2, 2.2, 3.4);
        put(kit.box, plain, side * (length / 2 + 0.1), 1.4, 0, 0.3, 4.2, 3, { color: '#4a3524', shadow: false });
      }
      put(kit.box, plain, length * 0.28, height + rise, width * 0.12, 1.6, 4, 1.6, { color: '#8b7f70' });
    } else if (kind === 'belfry') {
      const wall = random.pick(['#e4d9c2', '#d5c7ab', '#cbbd9f']);
      const [size, tall] = [random.range(5.5, 7.5), random.range(20, 29)];
      put(kit.box, masonry, 0, 0, 0, size, tall, size, { color: wall });
      for (const v of [0.36, 0.68, 0.98]) put(kit.box, masonry, 0, tall * v, 0, size + 0.8, 0.6, size + 0.8, { color: '#efe6d2', shadow: false });
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        const out = size / 2;
        window(Math.sin(a) * out, tall * 0.74, Math.cos(a) * out, a, 1.9, tall * 0.2);
        window(Math.sin(a) * out, tall * 0.45, Math.cos(a) * out, a, 0.9, 2.6);
      }
      put(kit.cylinder, masonry, 0, tall, 0, size * 0.74, 2.6, size * 0.74, { color: '#e9dfca' });
      put(cupola, plain, 0, tall + 2.6, 0, size * 0.86, size * 0.8, size * 0.86, { color: random.pick(['#c08c4e', '#a97a4c', '#8f8f88']) });
      put(kit.cone, plain, 0, tall + 2.6 + size * 0.38, 0, 0.5, 2.6, 0.5, { color: '#c9a24a', shadow: false });
    } else {
      for (let i = 0; i < 3; i++) {
        const [u, v] = [random.range(-4, 4), random.range(-4, 4)];
        const size = random.range(1.7, 3.2);
        put(kit.box, plain, u, 0, v, 0.35, 3.5 + size, 0.35, { color: '#5a4430', shadow: false });
        for (let k = 0; k < 3; k++) put(crownShape, foliage, u + random.range(-1, 1), 4.6 + size * (0.5 + k * 0.4), v + random.range(-1, 1), size * (1 - k * 0.15), size * 0.8, size * (1 - k * 0.15), { ry: random() * 6, color: random.pick(['#3f4d26', '#4a562c', '#35431f', '#525a31']) });
      }
    }
  }

  // Manses, small septs and watch towers break up the roofline.
  for (let i = 0; i < 300; i++) {
    const x = random.range(bounds[0], bounds[1]);
    const z = random.range(bounds[2], bounds[3]);
    if (!insidePolygon(ring, x, z) || reserved(x, z, 14) || Math.hypot(x - slumArea.center[0], z - slumArea.center[1]) < slumArea.radius) continue;
    const y = terrain.getHeight(x, z) - 1;
    const tall = random.range(13, 24);
    const size = random.range(5, 8);
    const color = random.pick(plaster);
    const round = random() < 0.4;
    kit.add(round ? kit.cylinder : kit.box, masonry, { x, y, z, sx: size, sy: tall, sz: size, color });
    kit.add(round ? kit.cylinder : kit.box, masonry, { x, y: y + tall - 1.2, z, sx: size + 0.7, sy: 1.2, sz: size + 0.7, color, shadow: false });
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2;
      for (const v of [0.5, 0.78]) kit.add(pane, glass, { x: x + (Math.sin(a) * size) / 2, y: y + tall * v, z: z + (Math.cos(a) * size) / 2, sx: 1, sy: 2.3, sz: 0.15, ry: a, shadow: false });
    }
    kit.add(round ? kit.cone : kit.pyramid, roofs, { x, y: y + tall, z, sx: size * 1.2, sy: size * 0.9, sz: size * 1.2, color: random.pick(terracotta) });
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
