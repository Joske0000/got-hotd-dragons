// What lies between the quay and the city wall besides the plain warehouses of model.js: the paving, granaries with
// stepped gables and a hoist, open market halls, the customs house with its tower, a rope walk, timber yards, and
// lime trees along the wharf.
import { createTrees, TREE } from '../shared/plants.js';
import { setts } from '../shared/setts.js';

const TIMBER = ['#6b4f35', '#5c432e', '#765a3d'];
const PLASTER = ['#d9c9a6', '#cfae7c', '#c29f82', '#b9b39c', '#d8c08c', '#a8b0a4'];
const ROOFS = ['#a8694a', '#8f5f45', '#b57a52', '#7d6350', '#6d737c'];

export function createQuayside(THREE, kit, { terrain, random, shore, fromX, toX, inCorridor, free, taken, outside, gate, quality, DECK, stone, wood, tiles, solid }) {
  const { pane, frame } = kit.lancet();
  const glass = kit.glow({ color: '#2a2a30', emissive: '#ffc070' });
  const add = (geometry, mat, x, y, z, sx, sy, sz, color, extra = {}) => kit.add(geometry, mat, { x, y, z, sx, sy, sz, color, ...extra });
  const level = (x, z, w, d) => {
    const all = [-1, 1].flatMap((i) => [-1, 1].map((j) => terrain.getHeight(x + (i * w) / 2, z + (j * d) / 2)));
    return [Math.min(...all) - 0.5, Math.max(...all) + 0.35];
  };
  const window = (x, y, z, w, h, a = 0) => {
    add(pane, glass, x, y, z, w, h, 0.12, undefined, { ry: a, shadow: false });
    add(frame, solid, x, y, z, w, h, 0.3, '#5c432e', { ry: a, shadow: false });
  };

  // ---------- Paving from the quay wall to the houses, with a ragged edge where the setts give out ----------
  const paving = kit.shade(kit.material({ color: '#cdbb9c', roughness: 0.88, ...setts(kit) }), { weather: 0.8, scorch: true });
  paving.userData.straight = true;
  const [P, U] = [[], []];
  const STEP = 6;
  const edge = (x) => 33 + 7 * Math.sin(x * 0.021) + 4 * Math.sin(x * 0.083 + 2) + 2 * Math.sin(x * 0.31);
  const corner = (x, t) => {
    const back = inCorridor(x, 6) ? 110 : edge(x);
    const z = shore(x) - 5.8 - (back - 5.8) * t ** 1.5;
    return [x, Math.max(terrain.getHeight(x, z) + 0.22, DECK + 0.04 - 0.5 * t), z];
  };
  for (let x = fromX; x < toX - 0.1; x += STEP) {
    const rows = inCorridor(x + STEP / 2, 6) ? 22 : 9;
    for (let k = 0; k < rows; k++) {
      const [a, b, c, d] = [corner(x, k / rows), corner(x + STEP, k / rows), corner(x + STEP, (k + 1) / rows), corner(x, (k + 1) / rows)];
      for (const p of [a, b, c, a, c, d]) {
        P.push(...p);
        U.push(p[0] / 11, p[2] / 11);
      }
    }
  }
  const ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  ground.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  ground.computeVertexNormals();
  kit.mesh(ground, paving).castShadow = false;

  const place = (width, depth, near, far) => {
    const r = Math.hypot(width, depth) / 2;
    for (let i = 0; i < 160; i++) {
      const x = random.range(fromX + 20, toX - 20);
      const z = shore(x) - random.range(near, far) - depth / 2;
      if (!free(x, z, r) || !outside(x, z)) continue;
      taken.push({ x, z, r });
      return [x, z];
    }
    return null;
  };

  // ---------- Granaries: four floors, the stepped gable with its hoist to the water ----------
  let granaries = 0;
  for (let i = 0; i < 20; i++) {
    const [w, d] = [random.range(9, 12.5), random.range(15, 21)];
    const at = place(w, d, 22, 40);
    if (!at) continue;
    granaries++;
    const [x, z] = at;
    const [low, y] = level(x, z, w, d);
    const front = z + d / 2;
    const floors = 3 + (random() < 0.5 ? 1 : 0);
    const h = floors * 3.3 + 0.6;
    const [wall, roof] = [random.pick(PLASTER), random.pick(ROOFS)];
    add(kit.box, stone, x, low, z, w + 0.5, y - low + 2.4, d + 0.5, '#a99c86');
    add(kit.box, solid, x, y + 2.4, z, w, h - 2.4, d, wall);
    // Ridge along the depth of the house.
    const rise = w * 0.62;
    kit.add(kit.prism, solid, { x, y: y + h, z, sx: d, sy: rise, sz: w, ry: Math.PI / 2, color: wall });
    kit.gable(tiles, { x, y: y + h - 0.2, z, w: d + 0.2, d: w + 1, rise: rise + 0.3, ry: Math.PI / 2, color: roof });
    const steps = 6;
    for (const end of [-1, 1]) for (let k = 0; k < steps; k++) {
      const wide = w * (1 - k / steps) + 0.5;
      add(kit.box, solid, x, y + h - 0.2 + (rise * k) / steps, z + (end * (d / 2 + 0.05)), wide, rise / steps + 0.5, 0.7, wall);
      add(kit.box, solid, x, y + h + 0.3 + (rise * k) / steps + rise / steps - 0.05, z + (end * (d / 2 + 0.05)), wide + 0.2, 0.16, 0.95, '#e6dcc6', { shadow: false });
    }
    for (let f = 0; f < floors; f++) {
      const v = y + 0.5 + f * 3.3;
      add(kit.box, solid, x, v + 2.95, front, w + 0.3, 0.2, 0.35, '#e6dcc6', { shadow: false });
      // The middle has a hatch on every floor, windows to both sides and along the walls.
      add(kit.box, wood, x, v, front, 2.2, 2.5, 0.35, random.pick(TIMBER), { shadow: false });
      for (const s of [-1, 1]) {
        add(kit.box, wood, x + s * 1.55, v, front + 0.14, 0.8, 2.5, 0.1, '#7a3b2c', { shadow: false });
        window(x + s * w * 0.35, v + 0.5, front - 0.05, 0.9, 1.7);
        for (let k = 0; k < 4; k++) window(x + s * w * 0.5 - s * 0.05, v + 0.5, z + ((k + 0.5) / 4 - 0.5) * (d - 2), 0.9, 1.6, (s * Math.PI) / 2);
      }
    }
    const beam = y + h + rise * 0.7;
    add(kit.box, wood, x, beam, front + 1, 0.35, 0.35, 3.4, TIMBER[1]);
    add(kit.cylinder, solid, x, y + 3.4, front + 2.4, 0.06, beam - y - 3.4, 0.06, '#a8936a', { shadow: false });
    add(kit.cylinder, solid, x, y + 2.5, front + 2.4, 1, 1, 1, '#c9b48a');
  }

  // ---------- Open halls for fish and cloth ----------
  let halls = 0;
  for (let i = 0; i < 9; i++) {
    const [w, d] = [random.range(20, 32), 9.5];
    const at = place(w, d, 12, 26);
    if (!at) continue;
    halls++;
    const [x, z] = at;
    const [low, y] = level(x, z, w, d);
    const roof = random.pick(ROOFS);
    add(kit.box, stone, x, low, z, w + 1, y - low + 0.1, d + 1, '#b3a78f');
    const bays = Math.round(w / 4);
    for (let k = 0; k <= bays; k++) {
      const u = (k / bays - 0.5) * (w - 1);
      for (const s of [-1, 1]) {
        add(kit.box, wood, x + u, y, z + s * (d / 2 - 0.6), 0.4, 4.2, 0.4, TIMBER[0]);
        for (const e of [-1, 1]) add(kit.box, wood, x + u + e * 0.55, y + 3.15, z + s * (d / 2 - 0.6), 0.2, 1.4, 0.2, TIMBER[1], { rz: -e * 0.78, shadow: false });
      }
      add(kit.box, wood, x + u, y + 4.2, z, 0.3, 0.35, d - 0.4, TIMBER[1]);
      if (k < bays) for (const s of [-1, 1]) {
        add(kit.box, wood, x + u + 2, y, z + s * 1.7, 3, 0.95, 1.4, random.pick(TIMBER));
        for (let n = 0; n < 5; n++) add(kit.box, solid, x + u + 0.9 + n * 0.55, y + 0.95, z + s * 1.7 + random.range(-0.3, 0.3), 0.42, 0.2, 0.8, random.pick(['#9fb0b8', '#8f9aa0', '#c8542c', '#d99a2b', '#6f7f3a', '#b83a2a']), { ry: random.range(-0.5, 0.5), shadow: false });
      }
    }
    for (const s of [-1, 1]) add(kit.box, wood, x, y + 4.2, z + s * (d / 2 - 0.6), w, 0.4, 0.4, TIMBER[2]);
    kit.gable(tiles, { x, y: y + 4.5, z, w: w + 1.6, d: d + 1.6, rise: 4.1, color: roof });
    for (const e of [-1, 1]) kit.add(kit.prism, wood, { x: x + e * (w / 2 - 0.2), y: y + 4.5, z, sx: 0.25, sy: 3.7, sz: d, color: TIMBER[2] });
  }

  // ---------- Customs house beside the way to the River Gate ----------
  {
    const [w, d] = [21, 13];
    let x = gate.pos[0] + 46;
    let z = shore(x) - 42;
    for (let k = 0; k < 40 && !(free(x, z, 13) && outside(x, z)); k++) {
      x = gate.pos[0] + (k % 2 ? 1 : -1) * (40 + 4 * k);
      z = shore(x) - 40;
    }
    taken.push({ x, z, r: 14 });
    const [low, y] = level(x, z, w, d);
    const front = z + d / 2;
    add(kit.box, stone, x, low, z, w + 0.8, y - low + 1, d + 0.8, '#8f8471');
    add(kit.box, stone, x, y + 1, z, w, 9.4, d, '#d2c4a6');
    for (const v of [5.4, 10.1]) add(kit.box, solid, x, y + v, z, w + 0.7, 0.35, d + 0.7, '#e9dfc8');
    for (let k = 0; k < 6; k++) for (const v of [1.6, 6.3]) {
      if (v < 2 && (k === 2 || k === 3)) continue;
      window(x + (k - 2.5) * 3.3, y + v, front, 1.5, 3.1);
      window(x + (k - 2.5) * 3.3, y + v, z - d / 2, 1.5, 3.1, Math.PI);
    }
    add(kit.box, wood, x, y + 0.6, front, 3.2, 4, 0.5, '#5d4430');
    kit.gable(tiles, { x, y: y + 10.3, z, w: w + 1.4, d: d + 1.6, rise: 6.4, color: '#6d737c' });
    for (const e of [-1, 1]) kit.add(kit.prism, stone, { x: x + e * (w / 2 - 0.3), y: y + 10.4, z, sx: 0.6, sy: 6.1, sz: d, color: '#d2c4a6' });
    const tower = x - w / 2 - 2.4;
    add(kit.box, stone, tower, low, z, 6.4, y - low + 19, 6.4, '#c6b897');
    for (const v of [6, 12, 18.6]) add(kit.box, solid, tower, y + v, z, 7, 0.4, 7, '#e9dfc8');
    for (const a of [0, 1, 2, 3]) {
      const t = (a * Math.PI) / 2;
      for (const v of [7.6, 13.6]) window(tower + Math.sin(t) * 3.2, y + v, z + Math.cos(t) * 3.2, 1.7, 3.6, t);
      add(kit.box, stone, tower + (a % 2 ? 1 : -1) * 2.7, y + 19, z + (a > 1 ? 1 : -1) * 2.7, 0.8, 3.2, 0.8, '#c6b897');
    }
    add(kit.box, solid, tower, y + 22.2, z, 7.2, 0.4, 7.2, '#e9dfc8');
    add(kit.pyramid, tiles, tower, y + 22.6, z, 7.4, 7.5, 7.4, '#6d737c');
    add(kit.cylinder, solid, tower, y + 30, z, 0.14, 5, 0.14, '#4a3626');
    add(kit.box, solid, tower + 1.5, y + 32.6, z, 2.9, 1.9, 0.06, '#9c1f1c', { ry: 0.2 });
    add(kit.cylinder, solid, tower, y + 19.6, z, 1.7, 1.7, 1.7, '#b08a3c');
  }

  // ---------- Timber yards and the rope walk ----------
  for (let i = 0; i < 10; i++) {
    const at = place(9, 6, 14, 60);
    if (!at) continue;
    const [x, z] = at;
    const y = level(x, z, 9, 5)[0] + 0.45;
    for (let row = 0; row < 4; row++) for (let k = 0; k < 5 - row; k++) {
      add(kit.cylinder, solid, x - 4.2, y + 0.45 + row * 0.78, z + (k - (4 - row) / 2) * 0.92, 0.9, 8.4, 0.9, random.pick(['#8a6a48', '#765a3c', '#9b7a54']), { rz: -Math.PI / 2 });
    }
  }
  for (let i = 0; i < 2; i++) {
    const at = place(58, 5, 30, 60);
    if (!at) continue;
    const [x, z] = at;
    const roof = random.pick(ROOFS);
    for (let k = 0; k < 9; k++) {
      const u = x + (k - 4) * 6.4;
      const [low, y] = level(u, z, 6.4, 4);
      for (const s of [-1, 1]) add(kit.box, wood, u - 3.2, low, z + s * 1.9, 0.3, y - low + 3.2, 0.3, TIMBER[0]);
      add(kit.box, wood, u, low, z - 1.9, 6.4, y - low + 1.3, 0.2, TIMBER[2]);
      kit.gable(tiles, { x: u, y: y + 3.1, z, w: 6.6, d: 5.2, rise: 1.7, color: roof });
      for (const v of [0.9, 1.15]) add(kit.box, solid, u, y + v, z + (v - 1) * 2, 6.4, 0.07, 0.07, '#b59d6e', { shadow: false });
    }
  }

  // ---------- Trees along the wharf, each in a ring of stones ----------
  const trees = [];
  for (let x = fromX + 34; x < toX - 20; x += random.range(26, 46)) {
    const z = shore(x) - random.range(15, 18);
    if (!free(x, z, 1.6) || !outside(x, z)) continue;
    taken.push({ x, z, r: 1.6 });
    const y = terrain.getHeight(x, z);
    add(kit.cylinder, stone, x, y - 0.3, z, 2.7, 0.75, 2.7, '#b3a78f');
    trees.push({ x, y: y + 0.2, z, kind: random() < 0.7 ? TREE.beech : TREE.birch, size: random.range(0.5, 0.68), ry: random() * 6, tint: random.range(0.9, 1.1), snow: 0 });
  }
  const forest = createTrees(THREE, kit, trees, { terrain, quality });
  return { granaries, halls, update: (camera, time) => camera && forest.update(camera, time) };
}
