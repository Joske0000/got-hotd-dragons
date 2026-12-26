// What guards the way up: a gate in the gorge, a stout castle with a moat at the foot of the mountain, the stair along
// the ridge and its three waycastles, the last with a winch for baskets.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';

const LIVERY = { coat: '#3f5f86', cape: '#6d8fb4', helm: '#8d9296' };

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 37 } = {}) {
  const { palette: P, way, keep_below: K, pass, mountain, tarn } = layout;
  const stage = createStage(THREE, {
    id: 'eyrie-below', terrain, quality, seed, snow: 0.3, course: 0.9, moss: 0,
    colours: { stone: P.grey, dark: P.grey_dark, trim: '#a9a8a3', paving: '#7d7a73', roof: P.roof, timber: P.timber, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, near, tower, hall, sheet, ring } = stage;
  const height = terrain.getHeight;
  const rad = (deg) => (deg * Math.PI) / 180;
  const water = kit.material({ color: '#1d2f36', roughness: 0.05 });
  const widen = (points, by) => {
    const c = [0, 1].map((i) => points.reduce((sum, p) => sum + p[i] / points.length, 0));
    return points.map(([x, z]) => {
      const d = Math.hypot(x - c[0], z - c[1]);
      return [x + ((x - c[0]) * by) / d, z + ((z - c[1]) * by) / d];
    });
  };

  // ---------- The stair ----------
  const pads = Object.values(way).map(({ at, level }) => ({ at, level, r: 19 }));
  const [ridge, chimney] = mountain.ridges.map((r) => r.line);
  function climb(line, wide, rail) {
    let count = 0;
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const a = Math.atan2(q[0] - p[0], q[1] - p[1]);
      const n = Math.round(long / 0.8);
      for (let k = 0; k < n; k++, count++) {
        const t = (k + 0.5) / n;
        const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        if (pads.some((d) => Math.hypot(x - d.at[0], z - d.at[1]) < d.r)) continue;
        // The ground gets coarser with distance, so the steps stand a little proud of it.
        const y = Math.max(height(x, z), p[2] + (q[2] - p[2]) * t - 0.6) + 0.35;
        const off = 0.25 * Math.sin(count * 0.4) + 0.1 * Math.sin(count * 1.7);
        const rise = ((q[2] - p[2]) / long) * 0.8;
        add(kit.box, count % 7 === 3 ? mat.trim : mat.paving, ...[beside(x, z, a, off, 0)[0], y - rise - 0.9, beside(x, z, a, off, 0)[1]], wide * (0.92 + 0.16 * dice(count, 1)), rise + 1.1, 0.94, { ry: a });
        // A low wall on the side of the drop, broken in places.
        if (count % 3 === 0 && dice(Math.floor(count / 9), i) > 0.22) for (const s of rail) {
          const e = beside(x, z, a, s * (wide / 2 + 0.55), 0);
          add(kit.box, mat.stone, e[0], y - 1.6, e[1], 0.7, 2.5 + 0.4 * dice(count, s), 2.5, { ry: a, rx: -Math.atan2(q[2] - p[2], long) * 0.9 });
        }
        if (count % 46 === 20) {
          const e = beside(x, z, a, -wide / 2 - 0.5, 0);
          add(kit.cylinder, mat.timber, e[0], y - 0.5, e[1], 0.22, 4, 0.22);
          stage.torch(e[0], y + 3.2, e[1], a + 1.571, 0.9);
        }
      }
    }
  }
  climb(ridge, 3.6, [-1, 1]);
  climb(chimney, 2.4, [-1]);
  people.routes.push(ridge.slice(0, 4).map(([x, z]) => [x, z]), ridge.slice(5, 8).map(([x, z]) => [x, z]));

  // ---------- Three waycastles ----------
  const waycastle = (place, { a, r, sides, high, keep, spikes }) => {
    const { at: [x, z], level: y } = place;
    const outline = Array.from({ length: sides }, (_, k) => beside(x, z, a, Math.sin(((k + 0.5) / sides) * 6.283) * r, Math.cos(((k + 0.5) / sides) * 6.283) * r));
    const doors = [0, Math.PI].map((b) => beside(x, z, a + b, 0, r * Math.cos(Math.PI / sides)));
    stage.curtain(outline, { base: y, high, thick: 2.6, foot: 16, guard: 24, gaps: doors.map((d) => ({ at: d, r: 5 })) });
    doors.forEach(([dx, dz], i) => stage.gatehouse(dx, dz, a + i * Math.PI, { y, high: high + 3.5, wide: 4, deep: 5.4, r: 2.9, towers: high + 6, flags: i === 0 }));
    const k = beside(x, z, a, r * 0.42, -r * 0.1);
    tower(k[0], k[1], keep.r, y, keep.high, { n: 4, a, top: 'both', pitch: 2.1, foot: 12 });
    const h = beside(x, z, a, -r * 0.45, 0);
    hall(h[0], h[1], a + Math.PI / 2, r * 0.85, r * 0.42, 5, { y, rise: 5, bays: 2, chimneys: 1 });
    stage.brazier(...beside(x, z, a, 0, r * 0.3), 0.9, y);
    stage.barrels(...beside(x, z, a, -2, r * 0.45), 4);
    stage.woodpile(...beside(x, z, a, 2, -r * 0.5), a, 3);
    if (spikes) for (let s = 0; s < 40; s++) {
      const b = (s / 40) * 6.283;
      const e = [x + Math.sin(b) * r * 0.97, z + Math.cos(b) * r * 0.97];
      if (doors.every((d) => Math.hypot(d[0] - e[0], d[1] - e[1]) > 6)) add(kit.cone, mat.metal, e[0], y + high + 1.2, e[1], 0.3, 2.2, 0.3);
    }
    for (const s of [-1, 1]) people.standing.push({ x: beside(x, z, a, s * 2, 4)[0], z: beside(x, z, a, s * 2, 4)[1], y, yaw: a, guard: true });
  };
  const towards = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
  waycastle(way.stone, { a: towards(way.stone.at, ridge[2]), r: 18, sides: 6, high: 9, keep: { r: 4.4, high: 22 }, spikes: true });
  waycastle(way.snow, { a: towards(way.snow.at, way.stone.at), r: 16, sides: 5, high: 7, keep: { r: 4, high: 25 } });
  {
    // The highest has only a wall in the shape of a crescent; beyond it are the baskets and the last ladder.
    const { at: [x, z], level: y } = way.sky;
    const open = towards([x, z], chimney[1]);
    const back = towards([x, z], ridge.at(-2));
    for (let k = 0; k <= 15; k++) {
      const b = open + 0.75 + (k / 15) * 4.8;
      const e = [x + Math.sin(b) * 17.5, z + Math.cos(b) * 17.5];
      if (Math.abs(Math.sin((b - back) / 2)) < 0.13) continue;
      const thick = 1.4 + 1.6 * Math.sin((k / 15) * Math.PI);
      add(kit.box, mat.dark, e[0], y - 12, e[1], 5.9, 12 + 3.4 + thick, thick + 1, { ry: b });
      for (const u of [-1.6, 0, 1.6]) add(shapes.rock(k), mat.stone, beside(...e, b, u, 0)[0], y + 3.2 + thick, beside(...e, b, u, 0)[1], 1.9, 1.3, thick + 1, { ry: b });
    }
    const s = beside(x, z, open, -9, -5);
    hall(s[0], s[1], open + Math.PI / 2, 14, 6.5, 4, { y, rise: 3.6, bays: 2, chimneys: 1 });
    stage.crates(...beside(x, z, open, 6, 4), 8);
    stage.barrels(...beside(x, z, open, 8, -2), 6);
    // Winch above, rope and baskets on the way.
    const top = [...chimney.at(-1)];
    const arm = beside(top[0], top[1], open, 7, -5);
    add(kit.box, mat.timber, arm[0], top[2] - 2, arm[1], 0.5, 8, 0.5);
    add(kit.box, mat.timber, ...[beside(...arm, open, 0, -4)[0], top[2] + 5.6, beside(...arm, open, 0, -4)[1]], 0.45, 0.45, 9, { ry: open });
    const hook = beside(...arm, open, 0, -8);
    add(kit.box, mat.timber, hook[0], top[2] + 5, hook[1], 1, 1, 1, { ry: open });
    for (const [u, h] of [[-0.8, 60], [0.8, 104]]) {
      const e = beside(...hook, open, u, 0);
      const ground = height(...e);
      const l = Math.min(h, top[2] - ground - 4);
      add(kit.cylinder, mat.timber, e[0], top[2] + 5 - l, e[1], 0.09, l, 0.09, { shadow: false });
      add(shapes.column(8, 1.2), mat.wood, e[0], top[2] + 3.4 - l, e[1], 1.7, 1.6, 1.7);
    }
  }

  // ---------- The castle at the foot of the mountain ----------
  const Y = K.top;
  const HIGH = 17;
  stage.curtain(K.wall, { base: Y, high: HIGH, thick: 6, foot: 12, gaps: K.gates.map((g) => ({ at: g.at, r: 15 })), hoard: 11, guard: 32 });
  K.wall.forEach(([x, z], i) => tower(x, z, i % 3 === 1 ? 8.4 : 7.2, Y, HIGH + 8 + (i % 3) * 3, { n: i % 2 ? 4 : 0, a: Math.atan2(x - K.at[0], z - K.at[1]), foot: 13, top: i % 2 ? 'both' : 'crown', pitch: 1.7 }));
  for (const g of K.gates) {
    const a = rad(g.facing_deg);
    const main = g.id === 'south';
    stage.gatehouse(...g.at, a, { y: Y, high: main ? 21 : 17, wide: main ? 9 : 6, deep: 13, r: main ? 8 : 5.8, towers: main ? 33 : 25, top: main ? 'both' : 'crown' });
    for (const s of [-1, 1]) add(kit.box, mat.stone, ...[beside(...g.at, a, s * (main ? 6 : 5), 20)[0], Y - 6, beside(...g.at, a, s * (main ? 6 : 5), 20)[1]], 0.8, 7.1, 22, { ry: a });
    if (main) for (const s of [-1, 1]) stage.brazier(...beside(...g.at, a, s * 8.5, 33), 1.4);
  }
  sheet(widen(K.moat, 10), [widen(K.moat, -10)], K.water, water);
  const [kx, kz] = K.at;
  hall(kx - 16, kz - 18, 0, 42, 24, 27, { y: Y, rise: 14, bays: 6, chimneys: 4 });
  for (const [u, v, h] of [[-21, -12, 38], [21, -12, 44], [-21, 12, 36], [21, 12, 40]]) tower(kx - 16 + u, kz - 18 + v, 5.6, Y, h, { n: 4, top: 'both', pitch: 2 });
  for (const s of [-1, 1]) stage.banner(kx - 16 + s * 9, Y + 23, kz - 5.4, 0, 3.2, 13);
  hall(kx + 42, kz + 2, -Math.PI / 2, 40, 14, 11, { y: Y, rise: 10, bays: 6, tall: true, chimneys: 2 });
  hall(kx - 38, kz + 30, 1.1, 26, 11, 8, { y: Y, rise: 7, bays: 4 });
  hall(kx + 34, kz + 38, -2.3, 20, 10, 8, { y: Y, rise: 7, bays: 3 });
  tower(kx + 40, kz - 34, 5, Y, 34, { n: 8, top: 'cone', pitch: 2.8 });
  stage.well(kx + 12, kz + 18);
  for (const [x, z, a] of [[-6, 30, 2.6], [22, 26, -1.8], [26, 12, -1.5], [-20, 22, 1.4]]) {
    people.stalls.push({ x: kx + x, z: kz + z, ry: a });
    people.standing.push({ x: beside(kx + x, kz + z, a, 0.6, -1.6)[0], z: beside(kx + x, kz + z, a, 0.6, -1.6)[1], yaw: a }, { x: beside(kx + x, kz + z, a, -0.7, 2.4)[0], z: beside(kx + x, kz + z, a, -0.7, 2.4)[1], yaw: a + Math.PI });
  }
  for (const [x, z] of [[-30, 14], [30, 30], [-4, 44], [24, -8]]) stage.barrels(kx + x, kz + z, 6);
  for (const [x, z] of [[-26, 40], [30, -24], [14, 38]]) stage.crates(kx + x, kz + z, 7);
  stage.woodpile(kx - 44, kz + 8, 1.5, 6);
  people.carts.push({ x: kx + 6, z: kz + 34, ry: 0.4 }, { x: kx - 14, z: kz + 12, ry: 2.2 });
  people.routes.push([[kx + 2, kz + 60], [kx + 4, kz + 34], [kx + 14, kz + 6], [kx + 10, kz - 40], [kx + 8, kz - 62]]);

  // ---------- The gate in the gorge ----------
  {
    const [x, z] = pass.at;
    const a = rad(pass.facing_deg);
    const y = height(x, z);
    stage.gatehouse(x, z, a, { y, high: 26, wide: 8, deep: 16, r: 9.5, towers: 52, top: 'crown' });
    const left = beside(x, z, a, -15.2, 1.9);
    const right = beside(x, z, a, 15.2, 1.9);
    // A roofed bridge between its towers, for bowmen; and walls that climb the cliffs in steps.
    stage.bridge([left[0], y + 39, left[1]], [right[0], y + 39, right[1]], { wide: 5, thick: 1.6, roofed: true, foot: y + 32, arches: 1 });
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const e = beside(x, z, a, s * (24 + k * 9), 0);
      const foot = Math.min(height(...e), height(...beside(...e, a, -s * 4.5, 0)));
      const top = Math.max(y + 30, height(...e) + 9);
      add(kit.box, mat.stone, e[0], foot - 8, e[1], 9.3, top - foot + 8, 6, { ry: a });
      add(kit.box, mat.trim, e[0], top - 0.4, e[1], 9.5, 0.7, 7, { ry: a });
      for (const u of [-3.4, -1.1, 1.1, 3.4]) add(kit.box, mat.stone, beside(...e, a, u, 2.8)[0], top, beside(...e, a, u, 2.8)[1], 1.4, 2, 0.8, { ry: a });
      if (k % 2 === 0) people.standing.push({ x: e[0], z: e[1], y: top + 0.3, yaw: a, guard: true });
      if (k === 5) tower(e[0], e[1], 5.4, top - 6, 21, { n: 4, a, top: 'both', foot: 20 });
    }
    // Barracks behind the gate, spikes before it.
    hall(...beside(x, z, a, -9.5, -26), a + Math.PI / 2, 22, 8, 6, { y: y - 0.5, rise: 5, bays: 4 });
    for (let k = 0; k < 14; k++) {
      const u = (k % 2 ? 1 : -1) * (6 + (k % 7) * 1.3);
      const e = beside(x, z, a, u, 27 + (k % 3) * 2.4);
      add(kit.cylinder, mat.timber, e[0], height(...e) - 0.4, e[1], 0.32, 4.4, 0.32, { ry: a, rx: 0.8 });
    }
    for (const s of [-1, 1]) for (const v of [14, 40, 70]) stage.brazier(...beside(x, z, a, s * 9, v), 1.3);
    stage.crates(...beside(x, z, a, 9, -18), 8);
    stage.barrels(...beside(x, z, a, 10, -24), 6);
  }

  // ---------- The tarn under the falls, boulders and trees ----------
  sheet(ring(tarn.at, tarn.radius), [], height(...tarn.at) + 4.2, water);
  for (let k = 0; k < 90; k++) {
    const [b, d] = [random() * 6.283, tarn.radius * random.range(0.8, 1.5)];
    const [x, z] = [tarn.at[0] + Math.sin(b) * d, tarn.at[1] + Math.cos(b) * d];
    const size = random.range(0.6, 4.2);
    add(shapes.rock(k), k % 3 ? mat.stone : mat.dark, x, height(x, z) - size * 0.1, z, size * 1.3, size, size, { ry: k, rx: random() });
  }
  // Small firs and bare trunks hold on along the ridge.
  const trail = edgeOf({ line: ridge.map(([x, z]) => [x, z]), width: 6 });
  for (let i = 0, n = 0; i < 2600 && n < 150; i++) {
    const [t, off] = [random() * (ridge.length - 3), random.range(-60, 60)];
    const k = Math.floor(t);
    const [p, q] = [ridge[k], ridge[k + 1]];
    const x = p[0] + (q[0] - p[0]) * (t - k) + off;
    const z = p[1] + (q[1] - p[1]) * (t - k) + random.range(-60, 60);
    if (trail.edge(x, z) > -1.5 || pads.some((d) => Math.hypot(x - d.at[0], z - d.at[1]) < 27)) continue;
    const y = height(x, z);
    if (Math.hypot(height(x + 1, z) - y, height(x, z + 1) - y) > 1.7 || random() > 1.25 - (y - 1050) / 380) continue;
    trees.push({ x, z, kind: random() < 0.86 ? TREE.fir : TREE.snag, size: random.range(0.35, 0.85) * (1.1 - (y - 1050) / 700) });
    n++;
  }

  return stage.finish({ livery: LIVERY, perRoute: 9 });
}
