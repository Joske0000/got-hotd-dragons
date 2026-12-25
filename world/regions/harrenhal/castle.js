// Harrenhal: a castle built for giants and melted by dragonfire. Walls, five towers, the hall of hearths, the yard
// where the paving ran like water, ruins, a bear pit and a wild wood with an angry tree.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { meltedTower, meltedWall } from './melted.js';

const LIVERY = { coat: '#33383d', cape: '#46525c', helm: '#5a5c60' };
const CLOTHS = ['#4c443c', '#5d5145', '#3d4044', '#66594a', '#45504a', '#57443a', '#6b6456', '#3f4650'];

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 83 } = {}) {
  const { palette: P, castle } = layout;
  const stage = createStage(THREE, {
    id: 'harrenhal-castle', terrain, quality, seed, course: 1.1, moss: -3.2,
    colours: { stone: P.stone, dark: P.stone_dark, trim: '#5c595d', paving: '#454247', roof: P.roof, timber: P.timber, wood: '#4d4033', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, near, sheet, ring } = stage;
  const G = castle.top;
  const old = kit.masonry({ color: P.stone, side: THREE.DoubleSide }, { course: 1.1, weather: 1, moss: 7 });
  const bare = kit.masonry({ color: P.stone, side: THREE.DoubleSide }, { course: 1.1, weather: 1 });
  const slag = kit.shade(kit.material({ color: P.slag, vertexColors: true, roughness: 0.78 }), { weather: 1 });
  const char = kit.planks({ color: '#1f1b19' });
  const dark = kit.material({ color: '#0b0a0c', roughness: 1 });

  // ---------- The great wall ----------
  const [gx, gz] = castle.gate;
  const depth = castle.breaches.map((b) => ({ ...edgeOf({ at: b.at, radius: b.radius }), left: b.left }));
  const height = (x, z) => {
    let h = castle.wall_height - 7 * Math.max(0, Math.sin(x * 0.019 + 1.3) * Math.cos(z * 0.023)) - 1.6 * Math.sin(x * 0.09 + z * 0.07);
    castle.breaches.forEach(({ radius, left }, i) => {
      const e = depth[i].edge(x, z) / radius;
      if (e > 0) h = Math.min(h, left + (castle.wall_height - left) * (1 - Math.min(1, e * 1.5)) ** 1.5 + 11 * (dice(Math.round(x / 3), Math.round(z / 3)) - 0.35) * Math.min(1, e * 5));
    });
    return h;
  };
  const wall = meltedWall(THREE, castle.wall, { height, thick: 12, foot: 14, gaps: [{ at: castle.gate, r: 27 }] });
  for (const g of wall.shells) kit.mesh(g, old, 0, G, 0);
  for (const g of wall.slag) kit.mesh(g, slag, 0, G, 0);
  wall.walk.forEach(({ x, z, y, a, h }, i) => {
    // Here and there a stretch of the battlements still stands.
    if (Math.sin(i * 0.11) > -0.1 && h > 35) for (const o of [-1.1, 1.1]) if (dice(i, o) > 0.22) add(kit.box, mat.stone, ...[beside(x, z, a, o, 5.9)[0], G + h - 0.4, beside(x, z, a, o, 5.9)[1]], 1.5, 1.4 + 1.6 * dice(o, i), 1.3, { ry: a });
    if (i % 26 === 9) people.standing.push({ x: beside(x, z, a, 0, 2)[0], z: beside(x, z, a, 0, 2)[1], y: G + y, yaw: a, guard: true });
  });
  // Stumps of the wall towers.
  castle.wall.forEach(([x, z], i) => {
    if (castle.breaches.some((b) => Math.hypot(b.at[0] - x, b.at[1] - z) < b.radius)) return;
    const t = meltedTower(THREE, { R: 13 + 3 * dice(i, 1), H: 50 + 16 * dice(i, 2), bend: [6 * dice(i, 3) - 3, 6 * dice(i, 4) - 3], slump: 0.12 + 0.3 * dice(i, 5), low: i * 2.1, drips: 13, columns: 44, rows: 26, seed: 40 + i });
    kit.mesh(t.shell, old, x, G, z);
    kit.mesh(t.slag, slag, x, G, z);
    openings(t, x, z, { step: 12, count: 5, w: 1, h: 3.6 });
  });
  for (const { at: [x, z], radius } of castle.breaches) {
    for (let k = 0; k < 260; k++) {
      const [a, d] = [random() * 6.283, random() ** 0.8 * (radius + 10)];
      const [px, pz] = [x + Math.sin(a) * d, z + Math.cos(a) * d];
      const size = random.range(1, 7.5) * (1 - (0.6 * d) / (radius + 10));
      add(shapes.rock(k), k % 5 ? mat.stone : mat.dark, px, terrain.getHeight(px, pz) + size * 0.1, pz, size * 1.3, size, size, { ry: k * 1.7, rx: random() });
    }
  }

  function openings(t, x, z, { step, count, w, h }) {
    for (let y = 9; y < t.floor - h; y += step) for (let k = 0; k < count; k++) {
      const a = ((k + 0.5 * ((y / step) % 2)) / count) * 6.283 + 0.4;
      const roll = dice(Math.round(x + k * 7), Math.round(z + y));
      if (roll < 0.35 || y + h * 1.5 > t.rim(a)) continue;
      const p = t.at(a, y, -0.1);
      const lean = Math.atan2(t.at(a, y + h)[1] - y, 1) - Math.PI / 2;
      if (roll > 0.86) stage.slit(x + p[0], G + y, z + p[2], a, w, h);
      else add(stage.pane, dark, x + p[0], G + y, z + p[2], w * 1.1, h * 1.05, 0.5, { ry: a, rx: lean * 0.1, shadow: false });
    }
  }

  // ---------- The gate, as large as other lords' keeps ----------
  stage.gatehouse(gx, gz, 0, { y: G, high: 52, wide: 19, deep: 32, r: 16.5, towers: 64 });
  for (const s of [-1, 1]) {
    // What is left of its heads has run down over the towers.
    const [tx, tz] = [gx + s * (12 + 15.7), gz + 32 * 0.12];
    const cap = meltedTower(THREE, { R: 16.6, H: 26, slump: 0.5, low: s * 1.4, bend: [s * 2, 0], foot: 6, drips: 20, columns: 48, rows: 12, seed: 70 + s });
    kit.mesh(cap.shell, bare, tx, G + 60, tz);
    kit.mesh(cap.slag, slag, tx, G + 60, tz);
  }

  // ---------- Five towers ----------
  const towers = {};
  castle.towers.forEach((spec, i) => {
    const [x, z] = spec.at;
    const t = meltedTower(THREE, { R: spec.radius, H: spec.height, bend: spec.bend, slump: spec.slump, low: (spec.low_deg * Math.PI) / 180, drips: 34, seed: 11 + i * 3 });
    kit.mesh(t.shell, old, x, G, z);
    kit.mesh(t.slag, slag, x, G, z);
    openings(t, x, z, { step: 11.5, count: 9, w: 2, h: 6.4 });
    // Slag has pooled round the foot.
    for (let k = 0; k < 46; k++) {
      const a = k * 0.1366 + random.range(-0.05, 0.05);
      const size = spec.radius * random.range(0.08, 0.3);
      add(shapes.rock(k), k % 3 ? mat.stone : slagPlain(), x + Math.sin(a) * spec.radius * random.range(1.08, 1.24), G - 0.8, z + Math.cos(a) * spec.radius * random.range(1.08, 1.24), size * 1.5, size * random.range(0.35, 0.8), size, { ry: a });
    }
    // A door for giants, on the side of the yard.
    const a = Math.atan2(castle.yard.at[0] - x, castle.yard.at[1] - z);
    const p = t.at(a, 0, 0.2);
    add(stage.pane, mat.trim, x + p[0], G, z + p[2], 11, 15, 1.6, { ry: a });
    add(stage.pane, dark, x + p[0] + Math.sin(a) * 0.3, G, z + p[2] + Math.cos(a) * 0.3, 8.4, 13, 1.6, { ry: a, shadow: false });
    for (const s of [-1, 1]) stage.brazier(...beside(x + p[0], z + p[2], a, s * 7.5, 5), 1.7, G);
    towers[spec.id] = { ...t, x, z, spec };
  });
  function slagPlain() {
    return (slagPlain.made ??= kit.shade(kit.material({ color: P.slag, roughness: 0.8 }), { weather: 1 }));
  }

  // The stone bridge that hangs between the two tallest.
  {
    const [k, w] = [towers.kingspyre, towers.widow];
    const h = 84;
    const a = Math.atan2(w.x - k.x, w.z - k.z);
    const [p, q] = [k.at(a, h, -2), w.at(a + Math.PI, h - 7, -2)];
    const from = [k.x + p[0], G + h, k.z + p[2]];
    const to = [w.x + q[0], G + h - 7, w.z + q[2]];
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const n = Math.round(long / 3.2);
    const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
    const deck = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + 4 * Math.sin(Math.PI * t), from[2] + (to[2] - from[2]) * t];
    const bow = (t) => { const d = deck(t); return [d[0], d[1] - 3 - 26 * Math.abs(2 * t - 1) ** 2.1, d[2]]; };
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [x, y, z] = deck(t);
      const gone = t > 0.56 && t < 0.62;
      if (!gone) add(kit.box, mat.stone, x, y - 1.8, z, 9, 1.9, long / n + 0.25, { ry: yaw });
      for (const s of [-1, 1]) if (dice(i, s) > 0.16 && !gone) {
        const [ex, ez] = beside(x, z, yaw, s * 4.2, 0);
        add(kit.box, mat.dark, ex, y, ez, 0.9, 1 + 0.9 * dice(s, i), long / n + 0.2, { ry: yaw });
      }
      const [b0, b1] = [bow(i / n), bow((i + 1) / n)];
      const l = Math.hypot(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]);
      add(kit.box, mat.dark, ...b0, 6.4, l + 0.7, 3.2, { rx: Math.acos((b1[1] - b0[1]) / l), ry: yaw });
      if (i % 2 === 0 && y - 1.8 - b0[1] > 2) add(kit.box, mat.stone, x, b0[1], z, 5.4, y - 1.8 - b0[1], 1.6, { ry: yaw });
      if (i % 3 === 0) add(kit.cone, slagPlain(), x, y - 1.7, z, 1.2, -random.range(3, 9), 1.2, {});
    }
  }

  // ---------- The hall of hearths: half of it still has a roof, the other half lies open to the sky ----------
  {
    const { at: [x, z], size: [L, W], height: H } = castle.hall;
    const bays = 16;
    const bay = L / bays;
    const window = shapes.arch(0.24, 0.62, 0.86, true);
    const way = shapes.arch(0.43, 0.42, 0.66, true);
    const covered = 9; // bays from the west
    const flags = add(kit.box, mat.paving, x, G - 1, z, L, 1.25, W, { shadow: false });
    void flags;
    for (const s of [-1, 1]) for (let i = 0; i < bays; i++) {
      const u = (i + 0.5) * bay - L / 2;
      // Two doors in the south wall: one under the roof, one in the open half.
      const door = s > 0 && (i === 3 || i === 12);
      if (s > 0 && (i === 4 || i === 13)) continue;
      const broken = i > covered ? 0.45 + 0.5 * dice(i, s + 4) : 1;
      if (door) add(way, mat.stone, x + u + bay / 2, G, z + (s * W) / 2, bay * 2, H * Math.max(0.94, broken), 4);
      else {
        add(broken < 0.9 ? kit.box : window, mat.stone, x + u, G - 2, z + (s * W) / 2, bay + 0.05, H * broken + 2, 3.4);
        if (broken < 0.9) add(shapes.rock(i), mat.stone, x + u, G + H * broken - 1.5, z + (s * W) / 2, bay * 0.9, 5, 3.6, { ry: i });
      }
      add(kit.box, mat.dark, x + u - bay / 2, G - 2, z + s * (W / 2 + 2.6), 2.4, H * Math.min(0.92, broken) + 2, 4.4);
      add(kit.box, mat.trim, x + u - bay / 2, G + H * Math.min(0.92, broken), z + s * (W / 2 + 2.6), 2.8, 0.7, 4.8);
      // A hearth under every window, tall enough to roast an ox.
      if (!door && i % 2 === 0) {
        const v = z + s * (W / 2 - 3.4);
        for (const o of [-2.6, 2.6]) add(kit.box, mat.trim, x + u + o, G, v, 1.1, 5, 3.4);
        add(kit.box, mat.trim, x + u, G + 5, v, 7, 1.1, 3.8);
        add(kit.pyramid, mat.stone, x + u, G + 6.1, v, 6.2, 7, 3.6);
        add(kit.box, dark, x + u, G, v + s * 1.3, 4.2, 5, 0.6, { shadow: false });
        if (i < covered && dice(i, s) > 0.3) {
          add(kit.box, mat.embers, x + u, G + 0.3, v, 3.2, 0.25, 1.8, { shadow: false });
          for (const o of [-0.8, 0, 0.8]) add(kit.cylinder, char, x + u - 1.5, G + 0.45, v + o * 0.6, 0.4, 3, 0.4, { rz: -Math.PI / 2 });
          stage.flames.push([x + u - 0.7, G + 0.6, v, 0.9], [x + u + 0.8, G + 0.6, v, 0.75]);
        }
      }
    }
    for (const s of [-1, 1]) {
      const end = s < 0 ? 1 : 0.62;
      add(kit.box, mat.stone, x + (s * L) / 2, G - 2, z, 3.6, H * end + 2, W + 3.4);
      if (s < 0) for (const o of [-10, 0, 10]) stage.slit(x - L / 2 - 1.8, G + 9, z + o, -Math.PI / 2, 3, 15);
      if (s < 0) add(kit.prism, mat.stone, x - L / 2, G + H, z, 3.4, 21, W);
    }
    // Two rows of pillars and the roof trusses they carry.
    for (let i = 1; i < bays; i += 2) for (const s of [-1, 1]) {
      const u = i * bay - L / 2;
      const tall = i <= covered ? 25 : 6 + 17 * dice(i, s + 9);
      const [px, pz] = [x + u, z + s * 12.5];
      add(shapes.column(8), mat.stone, px, G, pz, 3.1, tall, 3.1);
      add(shapes.column(8), mat.trim, px, G, pz, 4.3, 1.5, 4.3);
      if (i <= covered) {
        add(shapes.column(8, 1.4), mat.trim, px, G + tall - 1.6, pz, 3.2, 1.8, 3.2);
        add(kit.box, char, px, G + tall, z, 1.1, 1.3, W * 0.98);
        stage.torch(px, G + 6, pz + s * -1.5, s > 0 ? Math.PI : 0, 1.3);
      }
    }
    const roofed = covered * bay;
    const mid = x - L / 2 + roofed / 2;
    kit.gable(mat.roof, { x: mid, y: G + H - 0.4, z, w: roofed + 2, d: W + 5, rise: 22, thick: 0.7 });
    for (let i = 0; i <= covered + 1; i++) {
      // Rafters; beyond the roof they stick out into the air, burnt.
      const u = x - L / 2 + i * bay;
      for (const s of [-1, 1]) {
        const t = i <= covered ? 1 : 0.3 + 0.35 * dice(i, s);
        const slope = Math.atan2(21, W / 2);
        const l = Math.hypot(21, W / 2) * t;
        add(kit.box, char, u, G + H - 0.9, z + (s * W) / 2, 0.8, l, 0.9, { rx: -s * (Math.PI / 2 - slope) });
      }
    }
    for (let k = 0; k < 26; k++) {
      const u = L / 2 - random() * (L - roofed - 8) - 4;
      const v = random.range(-W / 2 + 4, W / 2 - 4);
      if (Math.abs(v) < 8 || Math.abs(u - 44) < 18) continue;
      add(k % 3 ? shapes.rock(k) : kit.box, k % 3 ? mat.stone : char, x + u, G + 0.1, z + v, k % 3 ? random.range(1, 3) : 0.7, k % 3 ? 1.4 : 9, k % 3 ? 2 : 0.7, { ry: k, rx: k % 3 ? 0 : 1.45 });
    }
    // Long tables stand in the warm end.
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      if (i === 2 && s > 0) continue;
      const u = -L / 2 + 14 + i * 11;
      add(kit.box, mat.wood, x + u, G + 1, z + s * 5.6, 8, 0.16, 1.3);
      for (const o of [-3.4, 3.4]) add(kit.box, mat.timber, x + u + o, G + 0.2, z + s * 5.6, 0.3, 0.9, 1);
      for (const o of [-1.2, 1.2]) add(kit.box, mat.timber, x + u, G + 0.7, z + s * 5.6 + o, 8, 0.12, 0.45);
      if (i % 2) people.standing.push({ x: x + u, z: z + s * 7.6, y: G + 0.25, yaw: s > 0 ? Math.PI : 0 });
    }
    stage.passages.push(
      { x: mid, z, a: 0, w: roofed / 2 - 0.4, d: W / 2 - 1.9, floor: G + 0.25, ceiling: G + H + 4 },
      { x: x - L / 2 + 4 * bay, z: z + W / 2, a: 0, w: bay * 0.86 - 0.6, d: 4.6, floor: G + 0.25, ceiling: G + H * 0.64 },
      { x: x - L / 2 + 13 * bay, z: z + W / 2, a: 0, w: bay * 0.86 - 0.6, d: 4.6, floor: G + 0.25, ceiling: G + H * 0.62 },
    );
    stage.smoke(mid - 20, G + H + 22, z, { spread: 14, rise: 60, size: [6, 34], count: 16, life: 22, thick: 0.4 });
  }

  // ---------- The yard whose paving ran like water ----------
  {
    const { at: [x, z], radius: R } = castle.yard;
    const [rows, columns] = [26, 90];
    const [position, uv, index] = [[], [], []];
    for (let i = 0; i <= rows; i++) for (let k = 0; k <= columns; k++) {
      const a = (k / columns) * Math.PI * 2;
      const edge = R * (1 + 0.07 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11 + 1));
      const r = (i / rows) * edge;
      const [px, pz] = [Math.sin(a) * r, Math.cos(a) * r];
      const lap = 0.13 * Math.sin(r * 0.55 + 2 * Math.sin(a * 3) + px * 0.05) + 0.1 * Math.sin(px * 0.21 + pz * 0.13);
      position.push(px, i === rows ? -0.9 : 0.36 + lap * Math.min(1, (rows - i) / 4), pz);
      uv.push(px / 9, pz / 9);
    }
    for (let i = 0; i < rows; i++) for (let k = 0; k < columns; k++) {
      const [a, b, c, d] = [i * (columns + 1) + k, i * (columns + 1) + k + 1, (i + 1) * (columns + 1) + k + 1, (i + 1) * (columns + 1) + k];
      index.push(a, c, b, a, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(position.length / 3).fill(0), 1));
    g.setIndex(index);
    g.computeVertexNormals();
    kit.mesh(g, kit.masonry({ color: '#524e50', roughness: 0.68 }, { course: 1.5, weather: 1 }), x, G, z);
    for (let k = 0; k < 10; k++) {
      const a = k * 0.628 + 0.2;
      stage.brazier(x + Math.sin(a) * (R + 3), z + Math.cos(a) * (R + 3), 1.9, G);
    }
    for (let k = 0; k < 14; k++) people.standing.push({ x: x + Math.sin(k * 1.9) * (R + 5 + (k % 3)), z: z + Math.cos(k * 1.9) * (R + 5 + (k % 4)) });
  }

  // ---------- Bear pit, sept, ruins and the few houses that are lived in ----------
  {
    const { at: [x, z], radius } = castle.bear_pit;
    for (let k = 0; k < 4; k++) add(shapes.hoop(0), k % 2 ? mat.trim : mat.stone, x, G - 5.2, z, (radius + 1.4 + k * 1.5) * 2, 5.6 + k * 0.75, (radius + 1.4 + k * 1.5) * 2);
    add(kit.box, mat.timber, x + radius - 0.6, G - 5, z, 0.6, 3.6, 3);
    for (let k = 0; k < 9; k++) people.standing.push({ x: x + Math.sin(k * 0.5 + 2) * (radius + 6.4), z: z + Math.cos(k * 0.5 + 2) * (radius + 6.4), yaw: k * 0.5 + 2 + Math.PI });
  }
  {
    const [x, z] = castle.sept;
    // Seven walls, most of the dome fallen in.
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283;
      const h = k === 2 || k === 3 ? 5 + 4 * dice(k, 3) : 17;
      add(k === 0 ? shapes.arch(0.22, 0.3, 0.5, true) : shapes.arch(0.16, 0.5, 0.8, true), mat.stone, x + Math.sin(a) * 13, G - 1, z + Math.cos(a) * 13, 13, h, 2, { ry: a });
      add(shapes.column(7), mat.trim, x + Math.sin(a + 0.449) * 14.4, G - 1, z + Math.cos(a + 0.449) * 14.4, 2.6, h + 3, 2.6);
    }
    for (let k = 0; k < 40; k++) {
      const [a, d] = [random() * 6.283, random() * 12];
      const size = random.range(0.8, 3);
      add(shapes.rock(k), mat.stone, x + Math.sin(a) * d, G - 0.2, z + Math.cos(a) * d, size, size * 0.8, size, { ry: k });
    }
    stage.statue(shapes.figure('book'), mat.trim, x, z - 6, 0, 2.6, { y: G });
  }
  /** Four walls without a roof, their tops eaten away. */
  function ruin(x, z, a, w, d, h) {
    for (const [cu, cv, long, turn] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, Math.PI / 2], [-w / 2, 0, d, Math.PI / 2]]) {
      const n = Math.max(2, Math.round(long / 4));
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n - 0.5) * long;
        const top = h * (0.3 + 0.7 * dice(Math.round(x + cu + i * 3), Math.round(z + cv)));
        const [px, pz] = beside(x, z, a, cu + (turn ? 0 : o), cv + (turn ? o : 0));
        add(i % 3 === 1 && top > h * 0.6 ? shapes.arch(0.2, 0.4, 0.66, true) : kit.box, mat.stone, px, G - 2, pz, long / n + 0.05, top + 2, 1.7, { ry: a + turn });
      }
    }
    for (let k = 0; k < 12; k++) {
      const [px, pz] = beside(x, z, a, random.range(-w / 2, w / 2), random.range(-d / 2, d / 2));
      const size = random.range(0.8, 2.6);
      add(shapes.rock(k), mat.stone, px, G - 0.2, pz, size, size * 0.7, size, { ry: k });
    }
  }
  for (const spec of [[-300, 20, 1.5, 44, 17, 15], [-120, 216, 3.1, 40, 15, 12], [118, 214, 3.3, 34, 15, 13], [-6, -78, 0.1, 50, 18, 16], [286, 118, -1.9, 30, 14, 12], [-216, -190, 0.8, 38, 16, 14], [130, 70, 0.3, 26, 13, 10], [-318, -30, 1.7, 26, 14, 9], [-262, -120, 0.9, 30, 14, 11], [-120, -130, 2.4, 24, 13, 8], [-10, -214, 0.2, 34, 14, 10], [-196, 30, 0.5, 22, 12, 7], [180, 236, 2.9, 22, 12, 9], [300, 96, -1.2, 20, 12, 8], [-54, 36, 0.1, 24, 11, 6]]) ruin(...spec);
  const slate = kit.roofing({ color: '#5a4f44', side: THREE.DoubleSide }, { size: 5 });
  for (const [x, z, a, w, d, h] of [[-302, 66, 1.35, 34, 13, 9], [-90, 6, 1.3, 30, 13, 11], [-190, 204, 2.9, 32, 12, 9], [120, 120, -1.2, 28, 12, 10], [70, 220, 3.2, 24, 11, 8], [-60, -110, 0.3, 30, 13, 12], [268, 160, -2.4, 26, 12, 9], [150, 26, -1.5, 22, 11, 8]]) stage.hall(x, z, a, w, d, h, { y: G, rise: d * 0.7, bays: Math.round(w / 7), cap: slate, chimneys: 2 });
  stage.well(-70, 118, G);
  for (let k = 0; k < 11; k++) {
    const [x, z] = [[-280, 88], [-262, 60], [-104, 34], [-170, 190], [104, 134], [92, 206], [-40, 90], [60, 60], [-74, 96], [96, 90], [250, 146]][k];
    (k % 3 === 0 ? stage.barrels : k % 3 === 1 ? stage.crates : (px, pz) => stage.woodpile(px, pz, k, 4))(x, z, 6);
    if (k % 2) people.carts.push({ x: x + 5, z: z + 3, ry: k });
  }
  people.routes.push(
    [[35, 330], [35, 262], [32, 226], [70, 176], [60, 80], [34, 44]],
    [[-90, 130], [-150, 40], [-104, -20], [-70, -90], [0, -50]],
    [[80, 150], [150, 100], [190, 90], [250, 90], [262, 60]],
    [[-262, 40], [-190, 40], [-140, 92], [-90, 150]],
  );

  // ---------- The wood inside the walls, with its stream and its hateful tree ----------
  const [hx, hz] = castle.heart_tree;
  const pond = castle.pond;
  const water = kit.material({ color: '#12191a', roughness: 0.05 });
  sheet(ring(pond.at, pond.radius + 2.6), [], G - 0.8, water);
  {
    const sides = [[], []];
    castle.stream.forEach(([x, z], i, all) => {
      const [p, q] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (const s of [0, 1]) sides[s].push([x + ((q[1] - p[1]) / l) * (s ? 3 : -3), z - ((q[0] - p[0]) / l) * (s ? 3 : -3)]);
    });
    sheet([...sides[0], ...sides[1].reverse()], [], G - 0.82, water);
  }
  for (let k = 0; k < 26; k++) {
    const a = k * 0.2417;
    const size = random.range(0.7, 2.4);
    add(shapes.rock(k), mat.dark, pond.at[0] + Math.sin(a) * (pond.radius + 2.8), G - 0.9, pond.at[1] + Math.cos(a) * (pond.radius + 2.8), size, size * 0.8, size, { ry: k });
  }
  const wet = edgeOf({ line: castle.stream, width: 8 });
  const wood = edgeOf({ outline: castle.godswood });
  for (let i = 0, n = 0; i < 12000 && n < 330; i++) {
    const [x, z] = [random.range(wood.box[0], wood.box[2]), random.range(wood.box[1], wood.box[3])];
    if (wood.edge(x, z) < 6 || wet.edge(x, z) > -2 || Math.hypot(x - hx, z - hz) < 16 || Math.hypot(x - pond.at[0], z - pond.at[1]) < pond.radius + 6 || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 6.6)) continue;
    const kind = wet.edge(x, z) > -9 ? TREE.willow : random.pick([TREE.oak, TREE.oak, TREE.oak, TREE.beech, TREE.pine, TREE.birch, TREE.snag, TREE.maple]);
    trees.push({ x, z, kind, size: random.range(0.9, 1.6) });
    n++;
  }
  // Seedlings have taken root in the empty wards; dead trees stand by the breach.
  for (let i = 0, n = 0; i < 900 && n < 34; i++) {
    const [x, z] = [random.range(-340, 340), random.range(-260, 240)];
    if (terrain.bare(x, z) > 0.5 || wood.edge(x, z) > -8 || castle.towers.some((t) => Math.hypot(t.at[0] - x, t.at[1] - z) < t.radius + 10) || Math.abs(edgeOf({ outline: castle.wall }).edge(x, z)) < 16) continue;
    trees.push({ x, z, kind: random.pick([TREE.birch, TREE.snag, TREE.snag, TREE.oak]), size: random.range(0.5, 1) });
    n++;
  }
  const grow = plantWeirwood(THREE, stage, { x: hx, z: hz, yaw: -0.9, size: 1.5, mood: 'angry', foot: G, seed: 9, rest: (x, z) => (Math.hypot(x - pond.at[0], z - pond.at[1]) < pond.radius + 2 ? G - 0.8 : terrain.getHeight(x, z)) });

  // Fallen stone lies about in all the wards.
  const enclosed = edgeOf({ outline: castle.wall });
  for (let i = 0, n = 0; i < 3000 && n < 420; i++) {
    const [x, z] = [random.range(-360, 380), random.range(-290, 255)];
    if (enclosed.edge(x, z) < 12 || Math.hypot(x - castle.yard.at[0], z - castle.yard.at[1]) < castle.yard.radius + 8 || (Math.abs(x - castle.hall.at[0]) < 82 && Math.abs(z - castle.hall.at[1]) < 32) || wood.edge(x, z) > 4) continue;
    // It gathers under the walls.
    if (random() > 0.25 + Math.exp(-enclosed.edge(x, z) / 26)) continue;
    const size = random.range(0.5, 1) ** 2 * 3.4;
    add(shapes.rock(i), i % 4 ? mat.stone : slagPlain(), x, terrain.getHeight(x, z) - size * 0.15, z, size * 1.3, size * 0.8, size, { ry: i });
    n++;
  }

  // Damp hangs in the wards.
  for (const [x, z, spread] of [[-250, -90, 60], [120, -30, 60], [-150, 170, 50], [230, 110, 50], [190, -180, 70]]) stage.smoke(x, G + 1, z, { spread, rise: 7, drift: [26, 12], size: [26, 62], count: 13, life: 38, shade: 0.98, thick: 0.17 });

  return stage.finish({
    livery: LIVERY,
    cloths: CLOTHS,
    perRoute: 12,
    floor: (x, z) => (Math.hypot(x - castle.yard.at[0], z - castle.yard.at[1]) < castle.yard.radius ? G + 0.38 : terrain.getHeight(x, z) + 0.04),
    grow(forest) {
      grow(forest);
      // Ivy climbs the outside of the wall and the feet of the towers.
      const ivy = ['#3c5a2a', '#4a6a30', '#35502a', '#5a6e34'];
      const climb = (x, y, z, a) => {
        const size = random.range(0.8, 1.7);
        add(forest.sprig, forest.leaves, x, y, z, size, size, size * 0.6, { ry: a, rz: random.range(-0.6, 0.6), color: random.pick(ivy) });
      };
      wall.walk.forEach(({ x, z, a }, i) => {
        const much = Math.sin(i * 0.07 + 2) + 0.4 * Math.sin(i * 0.31);
        if (much < 0.5) return;
        for (let k = 0; k < 16; k++) climb(...(([px, pz]) => [px, G + random() ** 1.5 * 20 * much - 1, pz])(beside(x, z, a, random.range(-2, 2), 7 + random() * 0.4)), a);
      });
      for (const t of Object.values(towers)) for (let k = 0; k < 260; k++) {
        const a = Math.sin(k * 0.35) * 1.1 + t.spec.low_deg;
        const y = random() ** 1.6 * 34;
        const p = t.at(a, y, 0.2);
        climb(t.x + p[0], G + y - 1, t.z + p[2], a);
      }
    },
  });
}
