import { createKit, createRandom } from '../shared/kit.js';
import { soften } from '../shared/surface.js';
import { createMeadow, createTrees, hedgeMaterial, TREE } from '../shared/plants.js';
import { createDetail } from './detail.js';
import { createHouses } from './houses.js';
import { createPlan } from './layout.js';

// The city between the landmarks: districts with a character of their own (tall narrow houses in the old core,
// manors and courts below the castle, farms and orchards by the walls, the crowded huts of Flea Bottom), halls,
// chapels, bell towers, windmills, squares with wells, parks, and everything green that grows there.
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
  for (const [kind, count, r] of [['hall', 24, 17], ['belfry', 18, 7], ['park', 34, 27], ['tower', 34, 9], ['garden', 60, 11], ['chapel', 16, 12], ['well', 26, 13], ['mill', 9, 11]]) {
    for (let placed = 0, tries = 0; placed < count && tries < 8000; tries++) {
      const x = random.range(bounds[0], bounds[1]);
      const z = random.range(bounds[2], bounds[3]);
      if (!inside(x, z) || reserved(x, z, r) || isTaken(x, z, r + 1)) continue;
      if (inSlums(x, z, r) && !['hall', 'belfry', 'well', 'chapel'].includes(kind)) continue;
      // Mills want wind: high ground, or the open land by the walls.
      if (kind === 'mill' && terrain.getHeight(x, z) < 30 && !plan.walls.some(([a, b]) => plan.segmentDistance(x, z, a, b) < 170)) continue;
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
  // A clipped hedge: rounded on top, bumpy, and never quite straight.
  const bush = (() => {
    const g = new THREE.BoxGeometry(1, 1, 1, 9, 3, 2).translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const bump = Math.sin(x * 23 + y * 5) * 0.06 + Math.sin(x * 41 + z * 7 + y * 11) * 0.05;
      const round = Math.abs(z) > 0.4 ? 1 - 0.45 * y ** 3 : 1;
      p.setXYZ(i, x, y * (1 + bump * 1.4) - (Math.abs(z) > 0.4 && y > 0.9 ? 0.12 : 0), z * round * (1 + bump * 2));
    }
    g.computeVertexNormals();
    return kit.own(g);
  })();
  const boards = kit.planks({ color: 0xffffff }, { size: 1.6 });
  // Runs along local u (turned by `ry`) at the offset (u, v) of a yard.
  function border(place, angle, u, v, length, across, type) {
    const at = place(u, v);
    const y = terrain.getHeight(at.x, at.z);
    const half = place(u + (across ? 0 : length / 2), v + (across ? length / 2 : 0));
    // Leans with the ground.
    const rise = Math.atan2(terrain.getHeight(half.x, half.z) - y, length / 2);
    const extra = { ...at, y: y - 0.35, sx: length, ry: angle - (across ? Math.PI / 2 : 0), rz: rise, tile: FINE, shadow: type !== 'fence' };
    if (type === 'hedge') kit.add(bush, hedge, { ...extra, sy: random.range(1.4, 2.1), sz: 1.15, color: random.pick(['#4f6b30', '#455f2c', '#5a7538', '#53692f']) });
    else if (type === 'wall') kit.add(fine.box, materials.rubble, { ...extra, sy: 2, sz: 0.4, color: random.pick(palette.groundTone) });
    else kit.add(fine.box, boards, { ...extra, sy: 1.45, sz: 0.09, color: random.pick(['#8a6f52', '#7a6350', '#9a8468']) });
  }

  const lanes = [];
  plan.fillDistricts(
    ({ x, z, angle, w, d, gap, yard, kind, name, style }) => {
      const poor = name === 'slum';
      const place = turned(x, z, angle);
      const middle = place(0, -d / 2 - yard / 2);
      const wide = w + gap * 0.8;
      const free = inside(middle.x, middle.z) && !reserved(middle.x, middle.z, 3) && !isTaken(middle.x, middle.z, 3);
      if (!kind) {
        // An empty plot: orchard, vegetable field or a bit of wild green.
        const roll = random();
        const deep = d + (free ? yard : 0);
        const heart = place(0, (d - deep) / 2);
        mark(heart.x, heart.z, Math.max(w, deep) / 2 + 1, { yard: true, x: heart.x, z: heart.z, c: Math.cos(angle), s: Math.sin(angle), hw: w / 2, hd: deep / 2, crop: roll > 0.45 && roll < 0.75 && !poor ? random() : null });
        if (roll < 0.45 && !poor) {
          for (let u = -w / 2 + 2.5; u < w / 2 - 1; u += 5.2) {
            for (let v = -deep / 2 + 2.5; v < deep / 2 - 1; v += 5.2) {
              const p = turned(heart.x, heart.z, angle)(u + random.range(-0.5, 0.5), v + random.range(-0.5, 0.5));
              if (random() < 0.88) plant(p.x, p.z, TREE.orchard, random.range(0.7, 1), blossom());
            }
          }
        } else if (roll >= 0.75 || poor) {
          for (let i = poor ? 1 : 3; i > 0; i--) {
            const p = place(random.range(-0.4, 0.4) * w, random.range(-0.4, 0.3) * d);
            plant(p.x, p.z, random.pick([TREE.oak, TREE.birch, TREE.pine, TREE.oak]), random.range(0.7, 1.25));
          }
        }
        if (!poor && random() < 0.6) {
          const type = random.pick(['hedge', 'fence', 'wall']);
          border(place, angle, 0, d / 2, w * 0.96, false, type);
          for (const side of [-1, 1]) border(turned(heart.x, heart.z, angle), angle, (side * w) / 2, 0, deep, true, type);
        }
        return true;
      }
      if (!build(kind, x, z, angle, w, d, style)) {
        if (w > 9) return false; // something smaller may still fit
        // Too steep to build on: trees take the plot.
        for (let i = 0; i < 3; i++) plant(x + random.range(-6, 6), z + random.range(-6, 6), random.pick([TREE.pine, TREE.oak, TREE.cypress]), random.range(0.6, 1));
        return true;
      }
      if (poor || !free || kind === 'ell') {
        if (random() < 0.16 && free && kind !== 'ell') plant(middle.x, middle.z, TREE.orchard, random.range(0.7, 1));
        return true;
      }
      const manor = kind === 'manor' || kind === 'court';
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
      return true;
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
  const pond = kit.material({ color: '#39606a', roughness: 0.12 });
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

  // ---------- Chapels, wells and windmills ----------
  const mills = [];
  const boardsOf = (at, y, sx, sy, sz, color, extra = {}) => kit.add(kit.box, materials.plain, { ...at, y, sx, sy, sz, color, ...extra });
  for (const { kind, x, z, ry } of plots) {
    const place = turned(x, z, ry);
    const y = terrain.getHeight(x, z);
    if (kind === 'chapel') {
      const wall = random.pick(['#e4d9c2', '#d5c7ab', '#cfc5b2']);
      const cover = random.pick(palette.roofs[random.pick(['slate', 'old', 'red'])]);
      const at = { ...place(0, 0), ry };
      kit.add(kit.box, masonry, { ...at, y: y - 1.5, sx: 13, sy: 7.5, sz: 7.5, color: wall });
      kit.add(kit.prism, masonry, { ...at, y: y + 6, sx: 13, sy: 5.2, sz: 7.5, color: wall, shadow: false });
      kit.gable(slates, { ...at, y: y + 5.9, w: 13.8, d: 8.6, rise: 5.9, thick: 0.35, color: cover });
      for (const side of [-1, 1]) {
        for (const u of [-4.2, 0, 4.2]) {
          kit.add(pane, glass, { ...place(u, side * 3.75), y: y + 1.6, sx: 1, sy: 3.2, sz: 0.15, ry: ry + (side > 0 ? 0 : Math.PI), shadow: false });
          kit.add(kit.box, masonry, { ...place(u + 2.1, side * 4.1), y: y - 1, sx: 0.8, sy: 5.4, sz: 1.1, ry, color: wall });
        }
      }
      // Tower at the end with a tall pointed roof.
      const front = place(-7.6, 0);
      const tall = random.range(12, 17);
      kit.add(kit.box, masonry, { ...front, y: y - 1.5, sx: 4.4, sy: tall + 1.5, sz: 4.4, ry, color: wall });
      kit.add(kit.box, masonry, { ...front, y: y + tall * 0.72, sx: 4.8, sy: 0.4, sz: 4.8, ry, color: '#efe6d2', shadow: false });
      for (let f = 0; f < 4; f++) {
        const a = ry + (f * Math.PI) / 2;
        kit.add(pane, glass, { x: front.x + Math.sin(a) * 2.2, z: front.z + Math.cos(a) * 2.2, y: y + tall * 0.77, sx: 1.2, sy: tall * 0.17, sz: 0.15, ry: a, shadow: false });
      }
      kit.add(kit.pyramid, slates, { ...front, y: y + tall, sx: 5, sy: random.range(6, 9), sz: 5, ry, color: cover });
      boardsOf(place(-9.85, 0), y - 0.2, 0.2, 3, 1.8, '#4a3524', { ry, shadow: false });
      for (let i = 0; i < 5; i++) {
        const p = place(random.range(-6, 9), random.pick([-1, 1]) * random.range(7, 9.5));
        plant(p.x, p.z, random() < 0.7 ? TREE.cypress : TREE.oak, random.range(0.7, 1.05));
      }
    } else if (kind === 'well') {
      mark(x, z, 8, { lane: true, x, z, c: 1, s: 0, hw: 7, hd: 7 });
      kit.add(kit.cylinder, masonry, { x, y: y - 1.6, z, sx: 15, sy: 1.95, sz: 15, color: '#b9ad97' });
      kit.add(kit.cylinder, masonry, { x, y: y + 0.3, z, sx: 2.6, sy: 1, sz: 2.6, color: '#d8cdb8' });
      kit.add(kit.cylinder, pond, { x, y: y + 0.4, z, sx: 2, sy: 0.95, sz: 2, shadow: false });
      for (const u of [-1.2, 1.2]) boardsOf(place(u, 0), y + 0.3, 0.2, 3, 0.2, '#5b4230', { ry });
      boardsOf(place(0, 0), y + 2.5, 2.4, 0.22, 0.22, '#6b4c30', { ry });
      kit.gable(slates, { ...place(0, 0), y: y + 3.2, w: 3.4, d: 2.8, rise: 1.3, ry, thick: 0.15, color: random.pick(palette.terracotta) });
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.785;
        const p = { x: x + Math.cos(a) * 5.4, z: z + Math.sin(a) * 5.4 };
        kit.add(kit.box, masonry, { ...p, y: y + 0.3, sx: 2.2, sy: 0.5, sz: 0.6, ry: Math.PI / 2 - a, color: '#cfc4ac' });
        if (random() < 0.8) plant(x + Math.cos(a) * 9.5, z + Math.sin(a) * 9.5, random() < 0.7 ? TREE.oak : TREE.birch, random.range(0.7, 1));
      }
    } else if (kind === 'mill') {
      const tall = random.range(11, 14);
      const color = random.pick(['#e6dcc6', '#d8ccb4', '#c9bda4']);
      // Four drums, each a little narrower.
      for (let i = 0; i < 4; i++) kit.add(kit.cylinder, masonry, { x, y: y - 1.5 + (i * (tall + 1.5)) / 4, z, sx: 7.6 - i * 0.6, sy: (tall + 1.5) / 4 + 0.05, sz: 7.6 - i * 0.6, color });
      kit.add(kit.cylinder, materials.plain, { x, y: y + tall * 0.42, z, sx: 9.6, sy: 0.25, sz: 9.6, color: '#7a5d42' });
      kit.add(kit.cone, slates, { x, y: y + tall, z, sx: 7, sy: 4.4, sz: 7, color: random.pick(palette.roofs.old) });
      for (let k = 0; k < 6; k++) {
        const a = ry + k * 1.047 + 0.5;
        boardsOf({ x: x + Math.sin(a) * 3.2, z: z + Math.cos(a) * 3.2 }, y + (k % 2 ? 6.8 : 2), 0.9, 1.4, 0.5, '#2b241e', { ry: a, shadow: false });
      }
      boardsOf(place(0, 3.75), y, 1.6, 2.6, 0.3, '#4a3524', { ry, shadow: false });
      mills.push({ ...place(0, 4.6), y: y + tall + 0.6, ry, phase: random() * 6 });
      boardsOf(place(0, 3.4), y + tall + 0.45, 0.35, 0.35, 2.6, '#5b4230', { ry });
    }
  }
  // Four sails of lattice and cloth, one mesh for all mills so that they can turn.
  const sailParts = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const bar = (u, v, sx, sy, sz, w, shade) => sailParts.push({ geometry: new THREE.BoxGeometry(sx, sy, sz).translate(u, v, w).rotateZ(a), shade });
    bar(0, 4.3, 0.26, 8.6, 0.26, 0, '#5b4230');
    bar(1.75, 5.2, 0.1, 6.2, 0.1, 0.05, '#6b4c30');
    for (let k = 0; k < 7; k++) bar(0.9, 2.2 + k, 1.8, 0.1, 0.1, 0.05, '#6b4c30');
    bar(0.92, 5.2, 1.6, 6.1, 0.05, 0.13, '#e2d8c0');
  }
  const sailShape = (() => {
    const [p, n, c] = [[], [], []];
    for (const { geometry, shade } of sailParts) {
      const flat = geometry.toNonIndexed();
      const tone = new THREE.Color(shade);
      p.push(...flat.attributes.position.array);
      n.push(...flat.attributes.normal.array);
      for (let i = 0; i < flat.attributes.position.count; i++) c.push(tone.r, tone.g, tone.b);
      geometry.dispose();
      flat.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return kit.own(g);
  })();
  const sailMaterial = kit.material({ color: 0xffffff, vertexColors: true });
  const sails = mills.map((mill) => {
    const mesh = kit.mesh(sailShape, sailMaterial, mill.x, mill.y, mill.z);
    mesh.userData.soft = true;
    mesh.rotation.order = 'YXZ';
    mesh.rotation.set(0, mill.ry, mill.phase);
    return { mesh, phase: mill.phase };
  });

  // ---------- Parks and gardens ----------
  const basin = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, true).translate(0, 0.5, 0));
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
  // Uneven setts with worn, domed tops and dirt in the joints.
  const cobbles = kit.texture(1024, 1024, (ctx, w, h) => {
    const r = createRandom(11);
    ctx.fillStyle = '#857a69';
    ctx.fillRect(0, 0, w, h);
    const rows = 30;
    const size = h / rows;
    for (let row = 0; row < rows; row++) {
      const from = r() * w;
      for (let x = 0; x < w - 1; ) {
        let wide = r.range(0.75, 1.5) * size;
        if (w - x - wide < size * 0.7) wide = w - x;
        const v = Math.floor(r.range(168, 240));
        const warm = r.range(4, 22);
        const corner = () => r.range(0.6, 2.8);
        const inset = [corner(), corner(), corner(), corner()];
        const [turn, radius] = [r.range(-0.05, 0.05), r.range(6, 13)];
        for (const left of [from + x, from + x - w]) {
          ctx.save();
          ctx.translate(left + wide / 2, (row + 0.5) * size);
          ctx.rotate(turn);
          for (const [shrink, dark] of [[0, 46], [2, 24], [4.5, 9], [8, 0]]) {
            ctx.fillStyle = `rgb(${v - dark},${v - dark - warm * 0.5},${v - dark - warm})`;
            ctx.beginPath();
            ctx.roundRect(-wide / 2 + inset[0] + shrink, -size / 2 + inset[1] + shrink, wide - inset[0] - inset[2] - shrink * 2, size - inset[1] - inset[3] - shrink * 2, Math.max(2, radius - shrink * 0.5));
            ctx.fill();
          }
          ctx.restore();
        }
        x += wide;
      }
    }
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = r() < 0.6 ? `rgba(60,48,36,${r.range(0.04, 0.24)})` : `rgba(255,248,232,${r.range(0.03, 0.16)})`;
      ctx.fillRect(r() * w, r() * h, r.range(1, 5), r.range(1, 4));
    }
  });
  const paving = kit.shade(kit.material({ color: '#e0cba6', roughness: 0.86, map: cobbles, normalMap: kit.normalMap(cobbles, 2.6) }), { weather: 0.7, scorch: true });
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
  const earth = kit.shade(kit.material({ color: '#a08a68', map: gravel, normalMap: kit.normalMap(gravel, 1.6), vertexColors: true, transparent: true, depthWrite: false }), { grain: 0, scorch: true });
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
    if (mesh.geometry === bush || Object.values(fine).includes(mesh.geometry)) near.push(mesh);
  }
  const FINE_RANGE = { low: 500, medium: 900, high: 1000, extreme: 1000 }[quality] ?? 900;
  for (const r of records) mark(r.x, r.z, Math.max(r.width, r.depth) / 2 + 1, { built: true, x: r.x, z: r.z, c: Math.cos(r.angle), s: Math.sin(r.angle), hw: r.width / 2 + 0.25, hd: r.depth / 2 + 0.25 });
  const forest = createTrees(THREE, kit, trees, { terrain, quality });
  const crops = ['#7da044', '#5d8a3c', '#a3a24a', '#6f9a58', '#8a6f8f'];
  const meadow = createMeadow(THREE, kit, {
    terrain,
    trees: forest,
    quality,
    radius: { low: 45, medium: 70, high: 95, extreme: 120 }[quality] ?? 70,
    texel: 0.5,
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
      out.dense = crop ? 1 : yard ? 0.9 : 0.55;
      out.flowers = crop ? 0 : yard?.park ? 0.4 : yard ? 0.22 : 0.05;
      out.bush = crop ? 0 : yard ? 0.03 : 0.006;
      out.fern = yard?.park ? 0.04 : 0;
      return true;
    },
  });
  const detail = createDetail(THREE, kit, terrain, records, { quality, seed, sprig: forest.sprig, leaves: forest.leaves });

  // Walls and roofs a little out of true. Everything that stands on or leans against a house bends with it.
  // The ground itself stays where it is.
  for (const material of [pond, paving, earth]) material.userData.straight = true;
  kit.flush();
  kit.group.traverse((o) => o.isMesh && !Array.isArray(o.material) && soften(o.material));

  return kit.finish({
    houseCount,
    treeCount: trees.length,
    update(dt, { camera, time = 0 } = {}) {
      forest.update(camera, time);
      for (const { mesh, phase } of sails) mesh.rotation.z = phase - time * 0.55;
      meadow.update(camera);
      if (!camera) return;
      detail.update(camera);
      for (const mesh of near) mesh.visible = mesh.boundingSphere.center.distanceTo(camera.position) - mesh.boundingSphere.radius < FINE_RANGE;
    },
  });
}
