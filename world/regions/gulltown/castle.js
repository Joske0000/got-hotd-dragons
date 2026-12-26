// The castle of the lords of the port: tall white walls on a crag of white rock, slender towers under blue slate, and
// the great tower on whose top a fire burns day and night.
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { ravens } from '../oldtown/parts.js';
import { gridOf } from '../whiteharbor/parts.js';
import { burningTower, CLOTHS, LIVERY } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 311 } = {}) {
  const { palette: P, castle } = layout;
  const [cx, cz] = castle.at;
  const Y = castle.top;
  const stage = createStage(THREE, {
    id: 'gulltown-castle', terrain, quality, seed, course: 0.95, moss: 0.3,
    colours: { stone: '#e6e0d2', dark: P.stone_shade, trim: P.trim, paving: '#aaa394', roof: P.slate, timber: P.timber, wood: P.wood, banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, add, beside, tower, hall, people, flames, smokes, trees, slit, pane } = stage;
  const { sea, up, east, west } = gridOf(layout);
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.75 });
  const blazon = burningTower(THREE, kit);
  /** Where one gets from the middle of the yard: u metres to the east, v towards the sea. */
  const at = (u, v) => beside(cx, cz, sea, u, v);
  const flag = (x, y, z, a, w, h) => {
    stage.banner(x, y, z, a, w, h);
    const [bx, bz] = beside(x, z, a, 0, 0.62);
    add(blazon, painted, bx, y - h * 0.72, bz, w * 0.8, w * 0.8, 0.8, { ry: a, shadow: false });
  };

  // ---------- The ring ----------
  const R = castle.radius - 6;
  const GATE = Math.PI / 2 - 0.06; // counted from the sea towards the east
  const corners = Array.from({ length: 11 }, (_, k) => GATE + Math.PI / 11 + (k / 11) * Math.PI * 2);
  const corner = (b, r = R) => at(Math.sin(b) * r, Math.cos(b) * r);
  const gate = corner(GATE, R * Math.cos(Math.PI / 11));
  stage.curtain(corners.map((b) => corner(b)), { base: Y, high: 14, thick: 4.6, foot: 26, guard: 26, gaps: [{ at: gate, r: 13 }] });
  corners.forEach((b, k) => {
    const [x, z] = corner(b, R + 0.6);
    const beyond = k === 0 || k === 10;
    const tall = beyond ? 23 : 21 + 11 * dice(k, 3);
    tower(x, z, 4.7 + 0.9 * dice(k, 4), Y, tall, { a: sea + b, n: k % 3 === 1 ? 8 : 0, top: k % 2 ? 'both' : 'cone', foot: 30, pitch: 3.1, batter: 1.22 });
    if (k % 2 === 0) flag(...[beside(x, z, sea + b, 0, 5.2)[0], Y + tall - 4, beside(x, z, sea + b, 0, 5.2)[1]], sea + b, 3, 10);
  });
  const out = sea + GATE;
  stage.gatehouse(...gate, out, { y: Y, high: 22, wide: 9, deep: 13, r: 5.6, towers: 32, top: 'both', n: 8 });
  add(blazon, painted, beside(...gate, out, 0, 7.2)[0], Y + 14.6, beside(...gate, out, 0, 7.2)[1], 6, 6, 3, { ry: out });

  // ---------- The burning tower ----------
  {
    const [x, z] = at(-6, 24);
    const r = 11.5;
    const high = 82;
    add(shapes.column(8), mat.dark, x, Y - 2, z, r * 2 + 12, 3.4, r * 2 + 12, { ry: sea + Math.PI / 8 });
    add(shapes.column(8), mat.trim, x, Y + 1.2, z, r * 2 + 9, 1, r * 2 + 9, { ry: sea + Math.PI / 8 });
    tower(x, z, r, Y + 2, high, { n: 8, a: sea, top: 'crown', foot: 6, bands: 13.5, batter: 1.24 });
    // Buttresses climb its corners and end in spires.
    for (let k = 0; k < 8; k++) {
      const b = sea + ((k + 0.5) / 8) * Math.PI * 2;
      const [bx, bz] = beside(x, z, b, 0, r / Math.cos(Math.PI / 8) + 0.5);
      add(kit.box, mat.stone, bx, Y - 2, bz, 2.6, 58, 4.2, { ry: b });
      add(kit.box, mat.trim, bx, Y + 55.4, bz, 3, 0.9, 4.6, { ry: b });
      add(shapes.roof(4), mat.roof, bx, Y + 56.2, bz, 4.4, 9, 4.4, { ry: b + Math.PI / 4 });
      if (k % 2) flag(...[beside(x, z, sea + (k / 8) * Math.PI * 2 + Math.PI / 8, 0, r + 0.2)[0], Y + 72, beside(x, z, sea + (k / 8) * Math.PI * 2 + Math.PI / 8, 0, r + 0.2)[1]], sea + (k / 8) * Math.PI * 2 + Math.PI / 8, 5, 17);
    }
    // A lantern of eight pillars; the fire in its bowl can be seen from ships two days away.
    const T = Y + 2 + high;
    add(shapes.column(8), mat.stone, x, T, z, r * 1.5, 4, r * 1.5, { ry: sea + Math.PI / 8 });
    add(shapes.column(8), mat.trim, x, T + 4, z, r * 1.62, 0.7, r * 1.62, { ry: sea + Math.PI / 8 });
    add(shapes.column(8, 1.45), mat.metal, x, T + 4.6, z, r * 0.86, 3.4, r * 0.86);
    add(kit.cylinder, mat.embers, x, T + 7.7, z, r * 1.12, 0.5, r * 1.12, { shadow: false });
    for (let k = 0; k < 8; k++) {
      const b = sea + (k / 8) * Math.PI * 2 + Math.PI / 8;
      const [px, pz] = beside(x, z, b, 0, r * 0.88);
      add(shapes.column(8), mat.stone, px, T, pz, 1.5, 11, 1.5);
      add(shapes.roof(4), mat.roof, px, T + 11, pz, 2.5, 5.5, 2.5, { ry: b + Math.PI / 4 });
    }
    flames.push([x, T + 8.2, z, 4.6]);
    for (let k = 0; k < 5; k++) flames.push([x + Math.sin(k * 1.257) * 2.7, T + 8, z + Math.cos(k * 1.257) * 2.7, 2.9]);
    smokes.push({ at: [x, T + 17, z], spread: 2.4, rise: 62, drift: [70, 28], size: [5, 34], life: 17, count: 14, shade: 0.3, glow: 0.45, thick: 0.5 });
    const door = beside(x, z, up, 0, r);
    add(pane, mat.trim, door[0], Y + 2, door[1], 6, 8.4, 0.8, { ry: up });
    add(pane, mat.timber, door[0], Y + 2, door[1], 4.6, 7, 1.1, { ry: up });
    for (let k = 0; k < 5; k++) add(kit.box, mat.trim, beside(x, z, up, 0, r + 1.6 + k * 1.1)[0], Y - 0.7, beside(x, z, up, 0, r + 1.6 + k * 1.1)[1], 9, 2.7 - k * 0.5, 1.2, { ry: up });
    stage.brazier(...beside(x, z, up, -7, r + 8), 1.4, Y);
    stage.brazier(...beside(x, z, up, 7, r + 8), 1.4, Y);
  }

  // ---------- Halls round the yard ----------
  {
    // The great hall lies along the western wall with a lantern on its roof.
    const [hx, hz] = at(-37, -2);
    hall(hx, hz, east, 42, 15, 14, { y: Y, rise: 12, tall: true, bays: 6, foot: 6, chimneys: 2 });
    add(shapes.column(8), mat.stone, hx, Y + 24, hz, 4.4, 6, 4.4);
    add(shapes.roof(8), mat.roof, hx, Y + 30, hz, 6, 9, 6);
    const g = beside(hx, hz, east, 0, 7.6);
    add(blazon, painted, g[0], Y + 9.6, g[1], 3.6, 3.6, 1.6, { ry: east });
    // Chambers of the family by the northern wall, a gallery in front.
    const [lx, lz] = at(-6, -40);
    hall(lx, lz, sea, 36, 12, 15, { y: Y, rise: 10, bays: 6, foot: 6 });
    for (let k = 0; k < 9; k++) {
      const [px, pz] = beside(lx, lz, sea, -16 + k * 4, 9);
      add(shapes.column(0, 0.86), mat.trim, px, Y, pz, 0.8, 5, 0.8);
      if (k < 8) add(shapes.arch(0.42, 0.1, 0.8, true), mat.stone, beside(lx, lz, sea, -14 + k * 4, 9)[0], Y + 4.4, beside(lx, lz, sea, -14 + k * 4, 9)[1], 4, 2.4, 0.6, { ry: sea });
    }
    add(kit.box, mat.roof, beside(lx, lz, sea, 0, 7.5)[0], Y + 7.2, beside(lx, lz, sea, 0, 7.5)[1], 35, 0.35, 5, { ry: sea, rx: 0.26 });
    tower(...beside(lx, lz, sea, -21, -1), 5, Y, 31, { a: sea, n: 8, top: 'both', foot: 10, pitch: 3.2 });
    // Seven-sided sept.
    const [sx, sz] = at(28, 29);
    add(shapes.column(7), mat.stone, sx, Y - 4, sz, 15, 16, 15, { ry: up });
    add(shapes.column(7), mat.trim, sx, Y + 11.6, sz, 16, 0.8, 16, { ry: up });
    add(shapes.roof(7), mat.roof, sx, Y + 12.2, sz, 17, 15, 17, { ry: up });
    add(kit.cone, mat.metal, sx, Y + 26.6, sz, 0.6, 3.4, 0.6);
    for (let k = 0; k < 7; k++) if (k) slit(...[beside(sx, sz, up + (k / 7) * Math.PI * 2, 0, 6.6)[0], Y + 2.5, beside(sx, sz, up + (k / 7) * Math.PI * 2, 0, 6.6)[1]], up + (k / 7) * Math.PI * 2, 1.7, 7);
    add(pane, mat.timber, beside(sx, sz, up, 0, 6.6)[0], Y, beside(sx, sz, up, 0, 6.6)[1], 3, 5.4, 0.8, { ry: up });
    // Stables and the smith by the gate.
    hall(...at(32, -30), sea + 0.55 + Math.PI / 2 - 1.2, 22, 9, 5.4, { y: Y, rise: 6, bays: 3, cap: mat.wood, chimneys: 1 });
    stage.woodpile(...at(20, -24), sea, 5);
  }
  stage.well(...at(10, -10), Y);
  for (const [u, v, kind, size] of [[-14, -20, TREE.maple, 0.6], [4, 4, TREE.birch, 0.65], [16, 14, TREE.birch, 0.6], [44, 8, TREE.pine, 0.5]]) trees.push({ x: at(u, v)[0], z: at(u, v)[1], kind, size });
  stage.barrels(...at(24, -20), 6);
  stage.crates(...at(-22, 22), 6);
  people.carts.push({ x: at(22, -4)[0], z: at(22, -4)[1], ry: out });
  people.routes.push([at(52, 3), at(30, 0), at(10, 0), at(-22, -4)], [at(-20, -8), at(-6, -26), at(10, -24), at(26, -14)], [at(-8, 6), at(8, -4), at(24, 16)]);
  for (let k = 0; k < 8; k++) people.standing.push({ x: at(-22 + (k % 4) * 2.6, 8 - Math.floor(k / 4) * 2.4)[0], z: at(-22 + (k % 4) * 2.6, 8 - Math.floor(k / 4) * 2.4)[1], y: Y, yaw: west, guard: true });

  // Torches and banners along the winding road.
  const road = castle.winding;
  for (let k = 0; k < road.length - 1; k++) for (const t of [0.2, 0.7]) {
    const [x, h, z] = [0, 2, 1].map((i) => road[k][i] + (road[k + 1][i] - road[k][i]) * t);
    const a = Math.atan2(road[k + 1][0] - road[k][0], road[k + 1][1] - road[k][1]) + Math.PI / 2;
    const [px, pz] = beside(x, z, a, 0, 6.4);
    add(kit.box, mat.dark, px, h - 4, pz, 1.4, 5.4, 1.4, { ry: a });
    stage.brazier(px, pz, 1, h + 1.2);
  }
  people.routes.push(road.map(([x, z]) => [x, z]));

  const gulls = ravens(THREE, kit, [at(0, 20)[0], Y + 104, at(0, 20)[1]], 46, 90, '#f1f0ec');
  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 12, floor: (x, z) => Math.max(terrain.getHeight(x, z), Math.hypot(x - cx, z - cz) < R ? Y : -100), update: (dt, camera, time) => gulls(time) });
}
