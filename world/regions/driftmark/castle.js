// The castle on the tidal rock: pale stone, slim towers under roofs of beaten silver, a keep whose dome is a shell, a
// beacon for ships, and a long way in: a causeway through the shallows, a lower ward and a ramp round the rock.
import { walk } from '../../../kings-landing/shared/kit.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { seahorse } from './parts.js';

const LIVERY = { coat: '#1d6f69', cape: '#8fd0c6', helm: '#cfd6da' };
const CLOTHS = ['#2c7f78', '#dcd3bd', '#6f8b8f', '#a88a5c', '#40596b', '#b9654a', '#8b7f6a'];

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 83 } = {}) {
  const { palette: P, castle, mountain, causeway } = layout;
  const stage = createStage(THREE, {
    id: 'driftmark-castle', terrain, quality, seed, course: 0.62,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#b3ac9d', roof: P.silver, timber: P.timber, wood: '#8a715a', banner: P.banner },
  });
  const { kit, mat, shapes, add, beside, people, trees, tower, hall } = stage;
  mat.roof = kit.roofing({ color: P.silver, side: THREE.DoubleSide, metalness: 0.12, roughness: 0.42 }, { size: 4 });
  const silver = mat.roof;
  const bright = kit.material({ color: '#d5dde2', metalness: 0.75, roughness: 0.28 });
  const horse = seahorse(THREE, kit);
  const G = castle.top;
  const [cx, cz] = castle.center;
  const at = ([x, z]) => [cx + x, cz + z];
  const rad = (deg) => (deg * Math.PI) / 180;
  const slim = (x, z, r, high, options = {}) => tower(x, z, r, G, high, { top: 'cone', pitch: 4.6, bands: 12, batter: 1.2, cap: silver, foot: 34, ...options });

  // ---------- Causeway: a paved bank with a low kerb, posts that show the way at high water ----------
  walk(causeway, 5, ({ x, z, dx, dz, length, ry }) => {
    const y = Math.max(2.4, terrain.getHeight(x, z));
    for (const s of [-1, 1]) {
      const [px, pz] = [x - dz * s * 5.6, z + dx * s * 5.6];
      add(kit.box, mat.dark, px, y - 6, pz, length + 0.4, 6.4, 2.2, { ry });
      add(kit.box, mat.stone, px, y + 0.3, pz, length + 0.4, 0.5, 1.3, { ry });
      if (dice(Math.round(x), s) > 0.45) for (let k = 0; k < 2; k++) {
        const size = 1.4 + 1.8 * dice(x, k, s);
        add(shapes.rock(k), mat.dark, px - dz * s * (1.6 + k), -0.9, pz + dx * s * (1.6 + k), size * 1.3, size, size, { ry: dice(z, k) * 6 });
      }
    }
  });
  for (let i = 1; i < causeway.length; i++) for (const t of [0.25, 0.75]) {
    const [p, q] = [causeway[i - 1], causeway[i]];
    const a = Math.atan2(q[0] - p[0], q[1] - p[1]);
    const [x, z] = beside(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, a, (i % 2 ? 1 : -1) * 5.6, 0);
    const y = Math.max(2.4, terrain.getHeight(x, z));
    add(kit.cylinder, mat.timber, x, y, z, 0.36, 6, 0.36);
    stage.torch(x, y + 4.8, z, a + (i % 2 ? -1 : 1) * 1.571, 1.1);
  }
  people.routes.push(causeway);

  // ---------- Lower ward ----------
  {
    const { low } = castle;
    const [x, z] = low.at;
    const y = low.top;
    const a = rad(low.facing_deg);
    const outline = Array.from({ length: 11 }, (_, k) => [x + Math.sin((k / 11) * 6.283 + 0.3) * 36, z + Math.cos((k / 11) * 6.283 + 0.3) * 36]);
    stage.curtain(outline, { base: y, high: 8, thick: 3.4, foot: 12, guard: 40, gaps: [{ at: low.gate, r: 13 }, { at: [856, 361], r: 11 }, { at: [881, 322], r: 13 }] });
    stage.gatehouse(...low.gate, a, { y, high: 21, wide: 10, deep: 9, r: 5.6, towers: 27, top: 'cone' });
    for (const s of [-1, 1]) stage.statue(horse, mat.trim, ...beside(...low.gate, a, s * 14, 13), a, 3.1, { y: 3, plinth: 3.2, wide: 0.8 });
    hall(x + 14, z - 20, Math.PI / 2 + 1.2, 22, 9, 6, { y, rise: 6, bays: 4, foot: 9 });
    hall(x - 14, z - 14, 0.5, 14, 8, 5, { y, rise: 5, bays: 2, foot: 9 });
    stage.well(x - 2, z + 4, y);
    stage.barrels(x - 10, z + 14, 6);
    stage.crates(x + 8, z + 14, 8);
    stage.woodpile(x + 2, z - 24, 0.4, 5);
    for (const [u, v] of [[-8, 4], [5, 8], [10, -6], [-3, -9]]) people.standing.push({ x: x + u, z: z + v, y });
  }

  // ---------- The ramp ----------
  const ramp = mountain.ridges[0].line;
  walk(ramp.slice(1, -2).map(([x, z]) => [x, z]), 4, ({ x, z, dx, dz, length, ry }) => {
    // A parapet on the side of the sea.
    const side = (x - cx) * -dz + (z - cz) * dx > 0 ? 1 : -1;
    const [px, pz] = [x - dz * side * 5.9, z + dx * side * 5.9];
    const y = terrain.getHeight(x, z);
    add(kit.box, mat.dark, px, y - 7, pz, length + 0.7, 7.4, 1.6, { ry });
    add(kit.box, mat.stone, px, y + 0.4, pz, length + 0.7, 0.9, 0.9, { ry });
    if (Math.round((x + z) / 4) % 2) add(kit.box, mat.stone, px, y + 1.2, pz, length * 0.55, 0.9, 0.9, { ry });
  });
  people.routes.push(ramp.map(([x, z]) => [x, z]));

  // ---------- The wall round the top ----------
  const gate = at(castle.gate.at);
  const facing = rad(castle.gate.facing_deg);
  const wall = castle.wall.map(at);
  stage.curtain(wall, { base: G, high: 10, thick: 4.4, foot: 30, gaps: [{ at: gate, r: 14 }], guard: 42 });
  stage.gatehouse(...gate, facing, { y: G, high: 22, wide: 10.5, deep: 11, r: 5.6, towers: 31, top: 'cone' });
  castle.towers.forEach(({ at: place, radius: r, height }, i) => {
    const [x, z] = at(place);
    const a = Math.atan2(...place);
    const lower = height * 0.68;
    slim(x, z, r, lower, { top: 'crown', a });
    tower(x, z, r * 0.7, G + lower, height - lower, { top: 'cone', pitch: 6.4, cap: silver, bands: 9, foot: 0, batter: 1.02, a });
    // Every other one carries a turret on its shoulder.
    if (i % 2 === 0) {
      const [tx, tz] = beside(x, z, a, r * 0.95, 0);
      add(shapes.column(0, 2.2), mat.trim, tx, G + lower - 9, tz, r * 0.3, 3, r * 0.3);
      add(shapes.column(0), mat.stone, tx, G + lower - 6, tz, r * 0.64, 10, r * 0.64);
      add(shapes.roof(0), silver, tx, G + lower + 4, tz, r * 0.82, r * 2.3, r * 0.82);
    }
    const peak = G + height + r * 0.7 * 6.4;
    add(kit.cylinder, mat.metal, x, peak, z, 0.13, 6, 0.13, { shadow: false });
    add(shapes.cloth(), mat.banner, x + 1.9, peak + 5.7, z, 3, 5, 1, { rz: 1.571, shadow: false });
  });

  // ---------- The keep under a shell of silver ----------
  {
    const { at: place, radius: R, height: H } = castle.keep;
    const [x, z] = at(place);
    tower(x, z, R, G, H, { top: 'flat', foot: 8, bands: 11, batter: 1.1 });
    // Tall blind arches all round, a gallery, and eight slim turrets that hold the dome like fingers.
    for (let k = 0; k < 16; k++) {
      const a = ((k + 0.5) / 16) * 6.283;
      add(kit.box, mat.trim, x + Math.sin(a) * R, G + 3, z + Math.cos(a) * R, 1, H - 8, 1.2, { ry: a });
      const b = (k / 16) * 6.283;
      if (k % 2) stage.slit(x + Math.sin(b) * R * 0.99, G + H - 16, z + Math.cos(b) * R * 0.99, b, 2.6, 10);
      add(shapes.arch(0.36, 0.42, 0.8, false), mat.trim, x + Math.sin(b) * (R + 0.9), G + H - 4.6, z + Math.cos(b) * (R + 0.9), 7.2, 5, 1.4, { ry: b });
    }
    add(shapes.column(0), mat.trim, x, G + H, z, R * 2.24, 1.1, R * 2.24);
    add(shapes.column(0), mat.stone, x, G + H + 1, z, R * 1.86, 6, R * 1.86);
    add(shapes.dome('shell'), silver, x, G + H + 6.8, z, R * 1.98, 27, R * 1.98);
    add(shapes.ribs('shell', 16), bright, x, G + H + 6.8, z, R * 1.99, 27.1, R * 1.99);
    add(horse, bright, x, G + H + 33, z, 3.4, 3.4, 3.4, { ry: facing });
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * 6.283;
      const [tx, tz] = [x + Math.sin(a) * (R + 1.2), z + Math.cos(a) * (R + 1.2)];
      add(shapes.column(0, 2.4), mat.trim, tx, G + H - 13, tz, 1.4, 5, 1.4);
      add(shapes.column(0), mat.stone, tx, G + H - 8, tz, 3.3, 21, 3.3);
      add(shapes.column(0), mat.trim, tx, G + H + 12.6, tz, 4, 0.6, 4);
      add(shapes.roof(0), silver, tx, G + H + 13.2, tz, 4.2, 12, 4.2);
    }
  }

  // ---------- The hall of the driftwood throne, with a round end over the sea ----------
  {
    const [x, z] = at([-22, 57]);
    hall(x, z, 0, 60, 21, 19, { y: G, rise: 17, bays: 9, tall: true, chimneys: 0, cap: silver });
    for (const s of [-1, 1]) for (const v of [-1, 1]) tower(x + s * 30, z + v * 10.5, 2.2, G, 25, { top: 'cone', pitch: 6, bands: 8, lit: false, cap: silver });
    for (const s of [-1, 1]) {
      const e = x + s * 30;
      tower(e, z, 9.4, G, 15, { top: 'flat', lit: false, bands: 7 });
      for (let k = -2; k <= 2; k++) stage.slit(e + Math.cos(k * 0.55) * s * 9.3, G + 3.5, z + Math.sin(k * 0.55) * 9.3, s * 1.571 - k * 0.55 * s, 1.8, 9);
      add(shapes.dome('shell'), silver, e, G + 15.4, z, 19.6, 12, 19.6);
    }
    stage.banner(x - 7, G + 16, z - 11.4, Math.PI, 2.6, 11);
    stage.banner(x + 7, G + 16, z - 11.4, Math.PI, 2.6, 11);
  }

  // ---------- The beacon: the tallest tower, its fire seen from far out at sea ----------
  {
    const { at: place, radius: r, height: h } = castle.beacon;
    const [x, z] = at(place);
    slim(x, z, r, h * 0.62, { top: 'crown' });
    tower(x, z, r * 0.72, G + h * 0.62, h * 0.38, { top: 'crown', foot: 0, bands: 10, batter: 1.02 });
    const Y = G + h;
    add(shapes.column(8, 1.3), mat.metal, x, Y + 0.2, z, 4.4, 1.4, 4.4);
    add(kit.cylinder, mat.embers, x, Y + 1.5, z, 5, 0.2, 5, { shadow: false });
    for (let k = 0; k < 8; k++) add(shapes.column(0), mat.trim, x + Math.sin(k * 0.785) * r * 0.62, Y, z + Math.cos(k * 0.785) * r * 0.62, 0.7, 8, 0.7);
    add(shapes.column(0), mat.trim, x, Y + 8, z, r * 1.5, 0.7, r * 1.5);
    add(shapes.dome('onion'), silver, x, Y + 8.6, z, r * 1.42, 13, r * 1.42);
    stage.flames.push([x, Y + 2, z, 2.4]);
  }

  // ---------- Bridges in the air between keep, hall and wall ----------
  const [kx, kz] = at(castle.keep.at);
  const span = (from, r0, to, r1, up, options = {}) => {
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const u = [(to[0] - from[0]) / d, (to[1] - from[1]) / d];
    const long = d - r0 - r1;
    stage.bridge([from[0] + u[0] * (r0 - 0.7), G + up, from[1] + u[1] * (r0 - 0.7)], [to[0] - u[0] * (r1 - 0.7), G + up, to[1] - u[1] * (r1 - 0.7)], { wide: 3.4, thick: 1, foot: G + up - 1 - long * 0.26, arches: 1, ...options });
  };
  const T = castle.towers.map((t) => ({ p: at(t.at), r: t.radius }));
  span([kx, kz], 18, T[6].p, T[6].r, 31);
  span([kx, kz], 18, T[1].p, T[1].r, 24);
  span([kx, kz], 18, T[2].p, T[2].r, 36);
  span(T[4].p, T[4].r, T[5].p, T[5].r, 26, { roofed: true });

  // ---------- Houses inside the wall ----------
  hall(cx - 78, cz + 14, Math.PI / 2, 30, 12, 13, { y: G, rise: 10, bays: 5, cap: silver });
  hall(cx + 26, cz - 80, 0, 34, 12, 11, { y: G, rise: 9, bays: 5, cap: silver });
  hall(cx - 74, cz - 54, 0.9, 24, 11, 10, { y: G, rise: 8, bays: 4, cap: silver });
  hall(cx + 74, cz + 62, Math.PI + 0.56, 26, 10, 9, { y: G, rise: 8, bays: 4, cap: silver });
  // Loggia towards the open sea.
  for (let k = 0; k < 9; k++) {
    const x = cx - 14 + k * 6;
    add(shapes.arch(0.36, 0.45, 0.82, false), mat.trim, x, G, cz - 96 - k * 0.7, 6.1, 7.4, 1.4);
  }

  // ---------- The court ----------
  const [yx, yz] = at(castle.court.at);
  const R = castle.court.radius;
  add(shapes.column(0), mat.paving, yx, G - 0.6, yz, R * 2, 0.75, R * 2, { shadow: false });
  add(shapes.hoop(0), mat.trim, yx, G - 0.5, yz, R * 2 + 0.6, 0.72, R * 2 + 0.6);
  // Waves run round it in dark stone.
  for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 40 - ring * 10; k++) {
    const n = 40 - ring * 10;
    const a = (k / n) * 6.283;
    const r = R * (0.86 - ring * 0.24) + Math.sin(a * 10) * 1.3;
    add(kit.box, mat.dark, yx + Math.sin(a) * r, G - 0.3, yz + Math.cos(a) * r, (r * 6.6) / n, 0.5, 0.8, { ry: a + Math.cos(a * 10) * 0.42, shadow: false });
  }
  for (const s of [-1, 1]) stage.statue(horse, mat.trim, ...beside(yx, yz, -1.9, s * 13, 31), Math.PI - 1.9, 2.8, { y: G, plinth: 2, wide: 0.8 });
  for (let k = 0; k < 7; k++) stage.brazier(yx + Math.sin(k * 0.898 + 0.3) * (R + 2.4), yz + Math.cos(k * 0.898 + 0.3) * (R + 2.4), 1.1, G);
  stage.well(cx + 20, cz + 82, G);
  stage.barrels(cx - 50, cz - 40, 6);
  stage.crates(cx + 52, cz - 66, 8);
  for (const [x, z, size] of [[-70, 38, 0.5], [-88, 20, 0.42], [14, 88, 0.46], [66, -46, 0.4], [4, -64, 0.42], [100, 34, 0.36]]) trees.push({ x: cx + x, z: cz + z, kind: TREE.pine, size });
  for (const [x, z, yaw] of [[-22, 38, 3.1], [-14, 36, 2.8], [34, 34, 1], [80, 28, 1.2], [52, -36, 0], [-60, 20, 1.6], [8, -6, 1.6], [40, 66, 2.6], [90, 6, -1]]) people.standing.push({ x: cx + x, z: cz + z, y: G, yaw });
  people.routes.push([[104, 24], [70, 30], [26, 36], [-22, 40], [-58, 36], [-62, 4]].map(at), [[20, -20], [50, -30], [76, -40], [60, -64], [10, -64], [-40, -62]].map(at));

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 10 });
}
