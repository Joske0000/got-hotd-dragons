import { createKit, createRandom } from '../shared/kit.js';
import { createMeadow, createTrees, hedgeMaterial, TREE } from '../shared/plants.js';
import { createDetail } from './detail.js';
import { createHouses } from './houses.js';
import { createPlan } from './layout.js';

// The city between the landmarks: town houses along the main streets, lanes with cottages, manors and their
// yards, the crowded huts of Flea Bottom, halls, bell towers, parks, and everything green that grows there.
export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'streets-and-houses');
  const random = createRandom(seed);
  const TILE = 750;
  const plan = createPlan({ layout, terrain, random, density: quality === 'low' ? 0.6 : 1 });
  const { bounds, inside, reserved, take, isTaken, inSlums, slums } = plan;
  const { house, records, turned, palette, materials, fine, FINE } = createHouses(THREE, kit, terrain, random, { tile: TILE });
  let houseCount = 0;
  const build = (...spec) => {
    const done = house(...spec);
    if (done) houseCount++;
    return done;
  };

  const trees = [];
  const plant = (x, z, kind, size, color) => trees.push({ x, y: terrain.getHeight(x, z) - 0.25, z, kind, size, ry: random() * 6.28, tint: random.range(0.8, 1.18), color });
  const blossom = () => (random() < 0.22 ? random.pick(['#e8c4ca', '#efe6d6', '#dba5b4']) : undefined);

  // ---------- Plots kept free for halls, bell towers, watch towers and parks ----------
  const plots = [];
  for (const [kind, count, r] of [['hall', 24, 17], ['belfry', 18, 7], ['park', 34, 27], ['tower', 70, 9], ['garden', 90, 11]]) {
    for (let placed = 0, tries = 0; placed < count && tries < 8000; tries++) {
      const x = random.range(bounds[0], bounds[1]);
      const z = random.range(bounds[2], bounds[3]);
      if (!inside(x, z) || reserved(x, z, r) || isTaken(x, z, r + 1)) continue;
      if (inSlums(x, z, r) && kind !== 'hall' && kind !== 'belfry') continue;
      take(x, z, r);
      plots.push({ kind, x, z, r, ry: plan.angleAt(x, z) });
      placed++;
    }
  }

  plan.lineStreets(build, (x, z) => plant(x, z, random() < 0.6 ? TREE.oak : TREE.cypress, random.range(0.62, 0.9)));

  // ---------- Lanes, houses and yards ----------
  const CELL = 24;
  const grid = new Map(); // what lies where: lanes, yards and houses, for the grass
  const mark = (x, z, reach, item) => {
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) {
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
        const key = `${i},${j}`;
        if (grid.has(key)) grid.get(key).push(item);
        else grid.set(key, [item]);
      }
    }
  };
  const hedge = hedgeMaterial(kit);
  const boards = kit.planks({ color: 0xffffff }, { size: 1.6 });
  // Runs along local u (turned by `ry`) at the offset (u, v) of a yard.
  function border(place, angle, u, v, length, across, type) {
    const at = place(u, v);
    const y = terrain.getHeight(at.x, at.z);
    const half = place(u + (across ? 0 : length / 2), v + (across ? length / 2 : 0));
    // Leans with the ground.
    const rise = Math.atan2(terrain.getHeight(half.x, half.z) - y, length / 2);
    const extra = { ...at, y: y - 0.35, sx: length, ry: angle - (across ? Math.PI / 2 : 0), rz: rise, tile: FINE, shadow: type !== 'fence' };
    if (type === 'hedge') kit.add(fine.box, hedge, { ...extra, sy: random.range(1.5, 2.1), sz: 1, color: random.pick(['#6c8b42', '#5e7d3a', '#7a9749']) });
    else if (type === 'wall') kit.add(fine.box, materials.rubble, { ...extra, sy: 2, sz: 0.4, color: random.pick(palette.groundTone) });
    else kit.add(fine.box, boards, { ...extra, sy: 1.45, sz: 0.09, color: random.pick(['#8a6f52', '#7a6350', '#9a8468']) });
  }

  const lanes = [];
  plan.fillDistricts(
    ({ x, z, angle, w, d, gap, yard, kind, poor }) => {
      const place = turned(x, z, angle);
      const middle = place(0, -d / 2 - yard / 2);
      const wide = w + gap * 0.8;
      const free = inside(middle.x, middle.z) && !reserved(middle.x, middle.z, 3) && !isTaken(middle.x, middle.z, 3);
      if (!build(kind, x, z, angle, w, d)) {
        // Too steep to build on: trees take the plot.
        for (let i = 0; i < 3; i++) plant(x + random.range(-6, 6), z + random.range(-6, 6), random.pick([TREE.pine, TREE.oak, TREE.cypress]), random.range(0.6, 1));
        return;
      }
      if (poor || !free) {
        if (random() < 0.12 && free) plant(middle.x, middle.z, TREE.orchard, random.range(0.7, 1));
        return;
      }
      const manor = kind === 'manor';
      const crop = random();
      mark(middle.x, middle.z, Math.max(wide, yard) / 2 + 1, { yard: true, x: middle.x, z: middle.z, c: Math.cos(angle), s: Math.sin(angle), hw: wide / 2 - 0.4, hd: yard / 2 - 0.4, crop: crop < 0.3 ? random() : null });
      const type = manor ? 'wall' : random() < 0.34 ? 'hedge' : random() < 0.4 ? 'wall' : random() < 0.6 ? 'fence' : null;
      if (type) {
        border(place, angle, 0, -d / 2 - yard, wide, false, type);
        border(place, angle, wide / 2, -d / 2 - yard / 2, yard, true, type);
        if (manor) border(place, angle, -wide / 2, -d / 2 - yard / 2, yard, true, type);
      }
      const count = manor ? 5 : crop < 0.3 ? Math.round(random()) : 1 + Math.floor(random() * 3.4);
      for (let i = 0; i < count; i++) {
        const p = place(random.range(-0.42, 0.42) * wide, -d / 2 - yard * random.range(0.4, 0.92));
        const roll = random();
        const tree = manor && roll < 0.5 ? TREE.cypress : roll < 0.5 ? TREE.orchard : roll < 0.72 ? TREE.oak : roll < 0.86 ? TREE.birch : TREE.cypress;
        plant(p.x, p.z, tree, tree === TREE.oak ? random.range(0.6, 1.05) : random.range(0.75, 1.15), tree === TREE.orchard ? blossom() : undefined);
      }
      // A tree or a shrub in the gap beside the house.
      if (gap > 3.4 && random() < 0.6) {
        const p = place(w / 2 + gap / 2, random.range(-0.3, 0.3) * d);
        plant(p.x, p.z, random() < 0.5 ? TREE.cypress : TREE.birch, random.range(0.55, 0.85));
      }
    },
    (piece) => {
      lanes.push(piece);
      mark(piece.x, piece.z, 7, { lane: true, x: piece.x, z: piece.z, c: Math.cos(piece.ry), s: Math.sin(piece.ry), hw: piece.length / 2, hd: piece.width / 2 });
    }
  );

  // ---------- Halls and bell towers ----------
  const masonry = kit.masonry({ color: 0xffffff }, { course: 0.6 });
  const slates = kit.roofing({ color: 0xffffff });
  const glass = kit.glow({ color: '#1b1412' });
  const cupola = kit.own(new THREE.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2));
  const { pane } = kit.lancet();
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
      kit.gable(slates, { x, y: y + height + 1.3, z, w: length + 1.6, d: width + 2, rise: rise + 0.8, ry, thick: 0.4, color: random.pick(palette.terracotta) });
      const bays = Math.round(length / 5);
      for (let i = 0; i <= bays; i++) {
        for (const side of [-1, 1]) {
          put(kit.box, masonry, (i / bays - 0.5) * (length - 1), 0, side * (width / 2 + 0.6), 1.1, height * 0.85, 1.6, { color: wall });
          if (i < bays) window(((i + 0.5) / bays - 0.5) * (length - 1), 5, side * width / 2, side > 0 ? 0 : Math.PI, 1.3, 4);
        }
      }
      for (const side of [-1, 1]) {
        window((side * length) / 2, height, 0, (side * Math.PI) / 2, 2.2, 3.4);
        put(kit.box, materials.plain, side * (length / 2 + 0.1), 1.4, 0, 0.3, 4.2, 3, { color: '#4a3524', shadow: false });
      }
      put(kit.box, materials.plain, length * 0.28, height + rise, width * 0.12, 1.6, 4, 1.6, { color: '#8b7f70' });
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
      put(cupola, materials.plain, 0, tall + 2.6, 0, size * 0.86, size * 0.8, size * 0.86, { color: random.pick(['#c08c4e', '#a97a4c', '#8f8f88']) });
      put(kit.cone, materials.plain, 0, tall + 2.6 + size * 0.38, 0, 0.5, 2.6, 0.5, { color: '#c9a24a', shadow: false });
    } else if (kind === 'tower') {
      const tall = random.range(13, 22);
      const size = random.range(5, 7);
      const color = random.pick(palette.groundTone);
      const round = random() < 0.4;
      const body = round ? kit.cylinder : kit.box;
      put(body, masonry, 0, 0, 0, size, tall, size, { color });
      for (const v of [0.4, 0.94]) put(body, masonry, 0, tall * v, 0, size + 0.7, 0.8, size + 0.7, { color, shadow: false });
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        for (const v of [0.5, 0.74]) window(Math.sin(a) * size * 0.5, tall * v, Math.cos(a) * size * 0.5, a, 1, 2.3);
      }
      put(round ? kit.cone : kit.pyramid, slates, 0, tall + 0.7, 0, size * 1.25, size * 0.95, size * 1.25, { color: random.pick(palette.terracotta) });
    }
  }

  // ---------- Parks and gardens ----------
  const basin = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, true).translate(0, 0.5, 0));
  const pond = kit.material({ color: '#39606a', roughness: 0.12 });
  for (const { kind, x, z, r, ry } of plots) {
    if (kind !== 'park' && kind !== 'garden') continue;
    const place = turned(x, z, ry);
    const size = r * 1.7;
    mark(x, z, r, { yard: true, park: true, x, z, c: Math.cos(ry), s: Math.sin(ry), hw: size / 2, hd: size / 2, crop: null });
    for (const [u, v, across] of [[0, size / 2, false], [0, -size / 2, false], [size / 2, 0, true], [-size / 2, 0, true]]) {
      // Two pieces a side, with an entrance between them.
      for (const o of [-1, 1]) border(place, ry, across ? u : o * size * 0.29, across ? o * size * 0.29 : v, size * 0.42, across, 'hedge');
    }
    const count = kind === 'park' ? 20 : 4;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + random.range(-0.15, 0.15);
      const reach = size * random.range(0.3, 0.44);
      const p = place(Math.cos(a) * reach, Math.sin(a) * reach);
      const tree = random.pick([TREE.oak, TREE.oak, TREE.birch, TREE.pine, TREE.cypress, TREE.orchard]);
      plant(p.x, p.z, tree, random.range(0.8, 1.3), tree === TREE.orchard ? blossom() : undefined);
    }
    if (kind === 'park') {
      const y = terrain.getHeight(x, z);
      kit.add(basin, masonry, { x, y: y - 0.6, z, sx: 9, sy: 1.5, sz: 9, color: '#d8cdb8' });
      kit.add(basin, masonry, { x, y: y - 0.6, z, sx: 8.2, sy: 1.5, sz: 8.2, color: '#a89c88' });
      kit.add(kit.cylinder, pond, { x, y: y - 0.6, z, sx: 8.3, sy: 1.2, sz: 8.3, shadow: false });
      kit.add(kit.cylinder, masonry, { x, y, z, sx: 1.1, sy: 2.6, sz: 1.1, color: '#d8cdb8' });
      kit.add(kit.cylinder, masonry, { x, y: y + 2.4, z, sx: 3, sy: 0.4, sz: 3, color: '#d8cdb8' });
    }
  }

  // Huts and market sheds outside the gates.
  for (const gate of layout.walls.gates) {
    if (gate.id === 'river_gate' || gate.id === 'kings_gate') continue;
    for (let i = 0; i < 110; i++) {
      const x = gate.pos[0] + random.range(-190, 190);
      const z = gate.pos[1] + random.range(-190, 190);
      if (inside(x, z) || terrain.isWater(x, z) || plan.walls.some(([a, b]) => plan.segmentDistance(x, z, a, b) < 18)) continue;
      if (Math.abs(x - gate.pos[0]) < 12 || Math.abs(z - gate.pos[1]) < 8 || isTaken(x, z, 5.5)) continue;
      take(x, z, 5.5);
      build(random() < 0.75 ? 'hut' : 'cottage', x, z, random() * 6.28, random.range(4.5, 7.5), random.range(4.5, 6.2));
      if (random() < 0.5) plant(x + random.range(7, 10), z + random.range(-5, 5), random.pick([TREE.oak, TREE.orchard, TREE.birch]), random.range(0.7, 1.1));
    }
  }

  // ---------- Streets and lanes ----------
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
  const ribbon = { p: [], u: [] };
  const quad = (a, b, c, d) => {
    ribbon.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    ribbon.u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  const surface = (positions, uvs, colors) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    g.computeVertexNormals();
    return kit.own(g);
  };
  for (const street of layout.streets) {
    plan.walk(street.points, 12, ({ x, z, dx, dz, length }) => {
      const corner = (along, side) => {
        const px = x + dx * along - dz * side;
        const pz = z + dz * along + dx * side;
        return [px, terrain.getHeight(px, pz) + 0.35, pz];
      };
      const h = street.width / 2;
      const a = length / 2 + 0.5;
      quad(corner(-a, h), corner(a, h), corner(a, -h), corner(-a, -h));
    });
  }
  kit.mesh(surface(ribbon.p, ribbon.u), paving).castShadow = false;

  // Lanes: trodden earth and gravel that fades into the grass at its edges.
  const gravel = kit.texture(256, 256, (ctx, w, h) => {
    const r = createRandom(23);
    ctx.fillStyle = '#c9c0b2';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const v = Math.floor(r.range(130, 250));
      ctx.fillStyle = `rgba(${v},${v - 6},${v - 16},0.8)`;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, r.range(0.8, 4), r.range(0.8, 3), r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const earth = kit.material({ color: '#a08a68', map: gravel, normalMap: kit.normalMap(gravel, 1.6), vertexColors: true, transparent: true, depthWrite: false });
  const lane = { p: [], u: [], c: [] };
  for (const { x, z, ry, length, width } of lanes) {
    const place = turned(x, z, ry);
    const row = [[-0.62, 0], [-0.4, 1], [0.4, 1], [0.62, 0]].map(([v, alpha]) => [-0.5, 0.5].map((u) => {
      const p = place(u * length, v * width);
      return [p.x, terrain.getHeight(p.x, p.z) + 0.27, p.z, alpha];
    }));
    for (let i = 0; i < 3; i++) {
      const [[a, b], [d, c]] = [row[i], row[i + 1]];
      for (const p of [a, c, b, a, d, c]) {
        lane.p.push(p[0], p[1], p[2]);
        lane.u.push(p[0] / 5, p[2] / 5);
        lane.c.push(1, 1, 1, p[3]);
      }
    }
  }
  const ways = kit.mesh(surface(lane.p, lane.u, lane.c), earth);
  ways.castShadow = false;
  ways.renderOrder = -1;

  // ---------- Plants ----------
  const near = [];
  for (const mesh of kit.flush()) {
    if (mesh.material === hedge) mesh.userData.soft = true;
    if (mesh.geometry === fine.box || mesh.geometry === fine.roof) near.push(mesh);
  }
  const FINE_RANGE = { low: 500, medium: 900, high: 1500 }[quality] ?? 900;
  for (const r of records) mark(r.x, r.z, Math.max(r.width, r.depth) / 2 + 1, { built: true, x: r.x, z: r.z, c: Math.cos(r.angle), s: Math.sin(r.angle), hw: r.width / 2 + 0.25, hd: r.depth / 2 + 0.25 });
  const forest = createTrees(THREE, kit, trees, { terrain, quality });
  const crops = ['#7da044', '#5d8a3c', '#a3a24a', '#6f9a58', '#8a6f8f'];
  const meadow = createMeadow(THREE, kit, {
    terrain,
    trees: forest,
    quality,
    sample(x, z, out) {
      if (!inside(x, z) || reserved(x, z, 0, 0.6)) return false;
      let yard = null;
      for (const item of grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
        const u = (x - item.x) * item.c - (z - item.z) * item.s;
        const v = (x - item.x) * item.s + (z - item.z) * item.c;
        if (Math.abs(u) > item.hw || Math.abs(v) > item.hd) continue;
        if (item.built || item.lane) return false;
        yard = item;
        if (item.crop !== null && ((v + 50) % 1.3 > 0.6)) return false;
        if (item.park && Math.hypot(u, v) < 6.5) return false;
      }
      if (!yard && inSlums(x, z, -20)) return false;
      out.y = terrain.getHeight(x, z);
      const crop = yard && yard.crop !== null;
      out.color.set(crop ? crops[Math.floor(yard.crop * crops.length)] : yard ? '#6c8a3b' : '#76803f');
      out.height = crop ? 1.05 : yard?.park ? 0.7 : yard ? 0.95 : 0.6;
      out.flowers = crop ? 0 : yard?.park ? 0.35 : yard ? 0.16 : 0.03;
      out.bush = crop ? 0 : yard ? 0.02 : 0.004;
      return true;
    },
  });
  const detail = createDetail(THREE, kit, terrain, records, { quality, seed, sprig: forest.sprig, leaves: forest.leaves });

  return kit.finish({
    houseCount,
    treeCount: trees.length,
    update(dt, { camera, time = 0 } = {}) {
      forest.update(camera, time);
      meadow.update(camera);
      if (!camera) return;
      detail.update(camera);
      for (const mesh of near) mesh.visible = mesh.boundingSphere.center.distanceTo(camera.position) - mesh.boundingSphere.radius < FINE_RANGE;
    },
  });
}
