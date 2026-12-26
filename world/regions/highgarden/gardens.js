// What grows between the walls: the briar maze in the outer ring with a rose garden at its heart, orchards beside it;
// in the middle ring pools and fountains, flower beds, a walk under roses, the three pale trees and a sept.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { CLOTHS, colonnade } from './castle.js';
import { blossoms, fountain, hedgeRow, ringsOf, ROSES, softly } from './parts.js';

/**
 * Ways of a maze of `rows` x `cols` rooms with an open room in its middle. Returns { open(r, c, dr, dc), path } where
 * `path` leads from the first column into the middle.
 */
export function mazeOf(rows, cols, room, seed = 3) {
  const links = new Set();
  const id = (r, c) => r * cols + c;
  const join = (a, b) => links.add(a < b ? `${a}-${b}` : `${b}-${a}`);
  const joined = (a, b) => links.has(a < b ? `${a}-${b}` : `${b}-${a}`);
  const inside = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols;
  const WAYS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const seen = new Set();
  const inRoom = (r, c) => r >= room.r0 && r <= room.r1 && c >= room.c0 && c <= room.c1;
  for (let r = room.r0; r <= room.r1; r++) for (let c = room.c0; c <= room.c1; c++) {
    seen.add(id(r, c));
    for (const [dr, dc] of WAYS) if (inRoom(r + dr, c + dc)) join(id(r, c), id(r + dr, c + dc));
  }
  const stack = [[0, 0]];
  seen.add(0);
  let step = 0;
  while (stack.length) {
    const [r, c] = stack.at(-1);
    const free = WAYS.filter(([dr, dc]) => inside(r + dr, c + dc) && !seen.has(id(r + dr, c + dc)));
    if (!free.length) {
      stack.pop();
      continue;
    }
    const [dr, dc] = free[Math.floor(dice(step++, seed, r) * free.length)];
    join(id(r, c), id(r + dr, c + dc));
    seen.add(id(r + dr, c + dc));
    stack.push([r + dr, c + dc]);
  }
  // Two gaps lead into the room; a few more make rounds, so nobody starves in there.
  const mid = Math.floor((room.c0 + room.c1) / 2);
  if (room.r0 > 0) join(id(room.r0, mid), id(room.r0 - 1, mid));
  if (room.r1 < rows - 1) join(id(room.r1, mid), id(room.r1 + 1, mid));
  for (let k = 0; k < (rows * cols) / 22; k++) {
    const [r, c] = [Math.floor(dice(k, 1, seed) * rows), Math.floor(dice(k, 2, seed) * (cols - 1))];
    if (!inRoom(r, c) && !inRoom(r, c + 1)) join(id(r, c), id(r, c + 1));
  }
  const from = new Map([[0, null]]);
  const queue = [[0, 0]];
  let goal = null;
  while (queue.length && !goal) {
    const [r, c] = queue.shift();
    if (inRoom(r, c)) goal = [r, c];
    for (const [dr, dc] of WAYS) {
      const next = [r + dr, c + dc];
      if (!inside(...next) || from.has(id(...next)) || !joined(id(r, c), id(...next))) continue;
      from.set(id(...next), [r, c]);
      queue.push(next);
    }
  }
  const path = [];
  for (let at = goal; at; at = from.get(id(...at))) path.unshift(at);
  return { open: (r, c, dr, dc) => joined(id(r, c), id(r + dr, c + dc)), path, inRoom };
}

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 29 } = {}) {
  const { palette: P, castle } = layout;
  const stage = createStage(THREE, {
    id: 'highgarden-gardens', terrain, quality, seed, course: 0.6,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#cbbf9f', roof: P.roof, timber: '#7a5f44', wood: '#a58860', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, near } = stage;
  mat.stone = kit.masonry({ color: P.stone }, { course: 0.6, weather: 0.45 });
  mat.trim = kit.masonry({ color: P.trim }, { course: 0.45, weather: 0.3 });
  const { place, out } = ringsOf(layout);
  const [row, leafy] = [hedgeRow(THREE, kit), hedgeMaterial(kit)];
  const { spray, climber } = blossoms(THREE, kit);
  const water = kit.material({ color: '#4a9298', roughness: 0.05 });
  mat.spray = kit.material({ color: '#e8f5f6', roughness: 0.2 });
  const gold = kit.material({ color: P.gold, metalness: 0.6, roughness: 0.35 });
  const ground = terrain.getHeight;
  /** A hedge from p to q, with blossoms on it now and then. */
  function hedge(p, q, y, high, wide, { color = P.box, roses = null, share = 1 } = {}) {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const ry = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    add(row, leafy, x, y - 0.15, z, long + wide * 0.4, high + 0.15, wide, { ry, color });
    if (roses) for (let k = 0; k < Math.max(1, Math.round(long / 4)); k++) if (random() < share) {
      const [sx, sz] = beside(x, z, ry, (k + 0.5) * 4 - Math.max(1, Math.round(long / 4)) * 2, 0);
      add(spray, mat.plain, sx, y + high - 1.02, sz, 1, 1, wide / 1.24, { ry, color: random.pick(roses), shadow: false });
    }
  }
  const box = (kind, x, z, size) => trees.push({ x, z, kind: TREE[kind], size });

  // ---------- The briar maze ----------
  {
    const m = castle.maze;
    const Y = castle.outer.top;
    const rows = Math.floor((m.outside - m.inside) / m.path);
    const arc = ((m.to_deg - m.from_deg) * Math.PI) / 180;
    const cols = Math.round((arc * (m.inside + m.outside)) / 2 / m.path);
    const half = Math.floor(cols / 2);
    const room = { r0: 4, r1: rows - 5, c0: half - 3, c1: half + 2 };
    const maze = mazeOf(rows, cols, room);
    const corner = (r, c) => place(m.from_deg + ((m.to_deg - m.from_deg) * c) / cols, m.inside + r * m.path);
    const wall = (p, q, n) => hedge(p, q, Y, 3.3 + 0.35 * dice(n, 5), 1.55, { color: ['#3d5a2b', '#456331', '#37522a'][n % 3], roses: ROSES[n % 9 === 0 ? 'white' : 'red'], share: 0.4 });
    let n = 0;
    for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
      if ((r === 0 && c === 0) || (r === rows && c === cols - 1)) continue; // the ways in
      if (r > 0 && r < rows && maze.open(r - 1, c, 1, 0)) continue;
      wall(corner(r, c), corner(r, c + 1), n++);
    }
    for (let c = 0; c <= cols; c++) for (let r = 0; r < rows; r++) {
      if (c > 0 && c < cols && maze.open(r, c - 1, 0, 1)) continue;
      wall(corner(r, c), corner(r + 1, c), n++);
    }
    const centre = (r, c) => corner(r + 0.5, c + 0.5);
    people.routes.push(maze.path.map(([r, c]) => centre(r, c)));
    // In its heart: a small temple of roses.
    const deg = m.from_deg + ((m.to_deg - m.from_deg) * (room.c0 + room.c1 + 1)) / 2 / cols;
    const [x, z] = place(deg, m.inside + ((room.r0 + room.r1 + 1) / 2) * m.path);
    rotunda(x, z, Y, 5);
    for (const s of [-1, 1]) for (const v of [-1, 1]) {
      const [bx, bz] = beside(x, z, out(deg), s * 14, v * 5.5);
      hedge(beside(bx, bz, out(deg), -3, 0), beside(bx, bz, out(deg), 3, 0), Y, 1.1, 1.5, { roses: ROSES.gold });
    }
    for (let k = 0; k < 5; k++) people.standing.push({ x: x + Math.sin(k * 1.3) * 9, z: z + Math.cos(k * 1.3) * 9, y: Y, yaw: k * 1.3 + 3 });
  }

  /** An open round temple with a green dome. */
  function rotunda(x, z, y, r) {
    for (let k = 0; k < 3; k++) add(shapes.column(0), k % 2 ? mat.dark : mat.trim, x, y - 0.4, z, r * 2 + 2.6 - k * 0.8, 0.6 + k * 0.2, r * 2 + 2.6 - k * 0.8);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283 + 0.39;
      const [px, pz] = [x + Math.sin(a) * (r - 0.5), z + Math.cos(a) * (r - 0.5)];
      add(shapes.column(0, 0.86), mat.trim, px, y + 0.5, pz, 0.75, 4.6, 0.75);
      add(climber, mat.plain, ...[beside(px, pz, a, 0, 0.2)[0], y + 0.6, beside(px, pz, a, 0, 0.2)[1]], 0.5, 1, 0.8, { ry: a, color: random.pick(ROSES.gold), shadow: false });
    }
    add(shapes.column(0), mat.trim, x, y + 5, z, r * 2 + 0.8, 0.8, r * 2 + 0.8);
    add(shapes.dome('round'), mat.roof, x, y + 5.8, z, r * 2, r * 0.95, r * 2);
    add(shapes.dome('onion'), gold, x, y + 5.7 + r * 0.95, z, 0.9, 1.7, 0.9);
    add(shapes.figure('nothing'), mat.trim, x, y + 1, z, 1.2, 1.2, 1.2);
  }

  // ---------- Orchards and lawns in the rest of the outer ring ----------
  {
    const Y = castle.outer.top;
    for (let d = 128; d <= 224; d += 3.1) for (const r of [256, 272, 312, 328]) if (Math.abs(d - 176) > 6) box(dice(d, r) < 0.7 ? 'orchard' : 'maple', ...place(d + 0.5 * dice(r, d), r), 0.75 + 0.3 * dice(d, r, 2));
    const [x, z] = place(176, 292);
    rotunda(x, z, Y, 6);
    for (const s of [-1, 1]) {
      const [px, pz] = place(176 + s * 5.4, 292);
      pool(px, pz, out(176 + s * 5.4) + Math.PI / 2, 9, 26, Y);
    }
    for (let d = -112; d < -26; d += 7) box(dice(d) < 0.5 ? 'oak' : 'beech', ...place(d, 318 + 8 * dice(d, 2)), 0.8 + 0.3 * dice(d, 3));
    for (let k = 0; k < 22; k++) people.flock.push(place(-100 + 60 * random(), 286 + 20 * random()));
    people.routes.push(Array.from({ length: 13 }, (_, k) => place(128 + k * 8, 292)));
  }

  /** A pool with a stone rim, `long` towards a. */
  function pool(x, z, a, wide, long, y) {
    add(kit.box, mat.trim, x, y - 0.6, z, wide + 1.4, 0.95, long + 1.4, { ry: a });
    add(kit.box, water, x, y - 0.5, z, wide, 0.88, long, { ry: a, shadow: false });
    near.add(x, y, z, (put, r) => {
      for (let k = 0; k < 16; k++) {
        const [px, pz] = beside(x, z, a, r.range(-0.42, 0.42) * wide, r.range(-0.45, 0.45) * long);
        const size = r.range(0.4, 0.9);
        put('tun', { x: px, y: y + 0.375, z: pz, sx: size, sy: 0.02, sz: size, color: r.pick(['#5f8a45', '#6f9a4e', '#4e7a3c']) });
        if (r() < 0.4) put('cone', { x: px, y: y + 0.6, z: pz, sx: 0.3, sy: -0.2, sz: 0.3, color: r.pick(['#fff1f4', '#f3b9c9', '#fbe6a8']) });
      }
    });
  }

  // ---------- The middle ring ----------
  const M = castle.middle.top;
  // Water garden.
  for (const [k, d] of [76, 93, 110].entries()) {
    const [x, z] = place(d, 166);
    const a = out(d);
    pool(x, z, a, 10, 25, M);
    fountain(stage, water, x, z, M + 0.2, 7, shapes.figure(['staff', 'nothing', 'book'][k]));
    for (const s of [-1, 1]) {
      hedge(beside(x, z, a, s * 8, -13), beside(x, z, a, s * 8, 13), M, 1, 1.3, { roses: ROSES[['gold', 'white', 'red'][k]], share: 0.8 });
      for (const v of [-10, 0, 10]) box('cypress', ...beside(x, z, a, s * 11.5, v), 0.5 + 0.06 * dice(v, d));
    }
    people.standing.push({ x: beside(x, z, a, 6.4, 6)[0], z: beside(x, z, a, 6.4, 6)[1], y: M, yaw: a - 1.57 }, { x: beside(x, z, a, -6.6, -3)[0], z: beside(x, z, a, -6.6, -3)[1], y: M, yaw: a + 1.57 });
  }
  // Flower beds in rings.
  for (const [k, d] of [127, 143, 159].entries()) {
    const [x, z] = place(d, 165);
    for (const [r, n, high, roses] of [[13.5, 16, 0.9, null], [9.5, 12, 0.8, ROSES[['red', 'gold', 'white'][k]]], [5.8, 8, 0.9, ROSES[['gold', 'red', 'gold'][k]]]]) for (let i = 0; i < n; i++) {
      if (i % (n / 4) === 0) continue;
      const p = (j) => [x + Math.sin((j / n) * 6.283) * r, z + Math.cos((j / n) * 6.283) * r];
      hedge(p(i - 0.5), p(i + 0.5), M, high, 1.3, { roses });
    }
    stage.statue(shapes.figure(['sword', 'staff', 'nothing'][k]), mat.trim, x, z, out(d), 1.9, { y: M, plinth: 1.4 });
    for (let i = 0; i < 4; i++) people.standing.push({ x: x + Math.sin(i * 1.571) * 11.5, z: z + Math.cos(i * 1.571) * 11.5, y: M, yaw: i * 1.571 + 3.1 });
  }
  // The walk under roses.
  for (let d = 121; d <= 167; d += 1.45) {
    const [x, z] = place(d, 184);
    const a = out(d);
    for (const s of [-1, 1]) {
      const [px, pz] = beside(x, z, a, 0, s * 2.7);
      add(kit.box, mat.timber, px, M, pz, 0.26, 3.6, 0.26, { ry: a });
      add(row, leafy, px, M - 0.1, pz, 0.75, 3.2, 0.7, { ry: a, color: '#55803a' });
      if (Math.round(d * 20) % 3) add(climber, mat.plain, px, M + 0.2, pz, 0.5, 0.95, 1, { ry: a + (s < 0 ? Math.PI : 0), color: random.pick(ROSES[d < 144 ? 'gold' : 'red']), shadow: false });
    }
    add(kit.box, mat.timber, x, M + 3.6, z, 0.24, 0.24, 6.6, { ry: a });
    hedge(place(d - 0.75, 181.3), place(d + 0.75, 181.3), M + 3.5, 0.9, 1.6, { color: '#55803a', roses: ROSES.gold, share: 0.6 });
    hedge(place(d - 0.75, 186.7), place(d + 0.75, 186.7), M + 3.5, 0.9, 1.6, { color: '#55803a', roses: ROSES.red, share: 0.6 });
    if (Math.round(d * 20) % 2) hedge(place(d - 0.75, 184), place(d + 0.75, 184), M + 3.9, 0.7, 3.4, { color: '#5d8a40', roses: ROSES.white, share: 0.5 });
  }
  // The three pale trees that sing together over a dark pool.
  const crowns = [];
  {
    const { at_deg: d, radius } = castle.singers;
    const [x, z] = place(d, radius);
    add(shapes.column(0), water, x, M - 0.55, z, 9, 0.62, 9, { shadow: false });
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * 6.283;
      add(shapes.rock(k), mat.dark, x + Math.sin(a) * 4.8, M + 0.1, z + Math.cos(a) * 4.8, 1.5 + dice(k), 0.9, 1.3, { ry: k });
    }
    for (let k = 0; k < 3; k++) {
      const a = out(d) + 0.5 + k * 2.094;
      crowns.push(plantWeirwood(THREE, stage, { x: x + Math.sin(a) * 9.6, z: z + Math.cos(a) * 9.6, yaw: a + Math.PI, size: 1.35 - k * 0.1, mood: 'sad', seed: 5 + k * 7, count: 260 }));
    }
    for (let k = 0; k < 15; k++) {
      const [px, pz] = place(d - 17 + 34 * dice(k, 4), [153, 206][k % 2] + 5 * dice(k, 5));
      box(k % 3 ? 'beech' : 'oak', px, pz, 0.62 + 0.25 * dice(k, 6));
    }
    people.standing.push({ x: x - 5.8, z: z + 2, y: M, yaw: 2 }, { x: x + 1, z: z + 6.6, y: M, yaw: 3 });
  }
  // Stables and guards' houses.
  for (const [k, d] of [218, 232, 246].entries()) stage.hall(...place(d, 165), out(d), 32, 11, 7, { y: M, rise: 8, bays: 5, foot: 5 });
  for (const d of [225, 239]) stage.barrels(...place(d, 172), 6);
  for (const d of [220, 236, 250]) people.carts.push({ x: place(d, 178)[0], z: place(d, 178)[1], ry: out(d) + 1.4 });
  stage.well(...place(228, 192), M);
  // The sept, with seven sides, seven towers and a green dome.
  {
    const [x, z] = place(288, 171);
    const a = out(288);
    stage.tower(x, z, 13, M, 19, { n: 7, a, top: 'flat', bands: 9 });
    for (let k = 0; k < 7; k++) {
      const b = a + (k / 7) * 6.283;
      stage.slit(x + Math.sin(b) * 11.8, M + 5, z + Math.cos(b) * 11.8, b, 2.2, 10);
      const c = b + Math.PI / 7;
      const [tx, tz] = [x + Math.sin(c) * 13.2, z + Math.cos(c) * 13.2];
      stage.tower(tx, tz, 1.9, M, 25, { top: 'cone', pitch: 5, bands: 8, lit: false, foot: 5 });
      add(kit.cone, gold, tx, M + 34, tz, 0.7, 2, 0.7, { shadow: false });
    }
    add(shapes.column(7), mat.trim, x, M + 18.8, z, 26, 1, 26, { ry: a + Math.PI / 7 });
    add(shapes.dome('pointed'), mat.roof, x, M + 19.8, z, 21, 16, 21);
    add(shapes.ribs('pointed', 7), gold, x, M + 19.8, z, 21.2, 16.1, 21.2);
    add(shapes.dome('onion'), gold, x, M + 35.4, z, 2, 3.6, 2);
    for (const s of [-1, 1]) people.standing.push({ x: beside(x, z, a, s * 4, 15)[0], z: beside(x, z, a, s * 4, 15)[1], y: M, yaw: a + s });
  }
  colonnade(stage, place(262, 172), place(272, 172), { y: M, high: 6, deep: 4, step: 4.4 });
  colonnade(stage, place(303, 172), place(314, 172), { y: M, high: 6, deep: 4, step: 4.4 });
  // An outer row of trees along the wall, and people on the way round.
  for (let d = 70; d < 316; d += 4.6) if (Math.abs(d - castle.singers.at_deg) > 17) box(Math.round(d) % 4 === 0 ? 'orchard' : 'cypress', ...place(d, 200), Math.round(d) % 4 === 0 ? 0.75 : 0.62);
  people.routes.push(Array.from({ length: 16 }, (_, k) => place(68 + k * 7, 184)), Array.from({ length: 18 }, (_, k) => place(176 + k * 8, 188)));
  for (const d of [84, 101, 118, 171, 210, 260, 276, 300]) {
    const [x, z] = place(d, 189);
    add(shapes.column(0), mat.trim, x, M, z, 0.8, 2.6, 0.8);
    stage.flames.push([x, M + 2.8, z, 0.32]);
  }

  return softly([leafy], [spray, climber], stage.finish({ cloths: CLOTHS, perRoute: 9, grow: (forest) => crowns.forEach((crown) => crown(forest)) }));
}
