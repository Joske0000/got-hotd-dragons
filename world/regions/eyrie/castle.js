// The castle on the pinnacle: a white wall along the edge of the rock, seven slim towers joined by bridges in the air,
// the high hall with a door that opens on nothing, a garden round a weeping statue, cells without a fourth wall, and a
// waterfall that never reaches the ground.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { createSmoke } from '../cinderhold/effects.js';
import { createFalls } from './falls.js';

const LIVERY = { coat: '#3f6fa3', cape: '#7fa9d1', helm: '#c3c8cc' };
const CLOTHS = ['#5d6f86', '#8d8f94', '#6f6a62', '#49566a', '#9aa3ab', '#5b5148', '#7e8b9a'];

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 71 } = {}) {
  const { palette: P, castle } = layout;
  const stage = createStage(THREE, {
    id: 'eyrie-castle', terrain, quality, seed, snow: 0.3, course: 0.55,
    colours: { stone: P.marble, dark: P.marble_shade, trim: '#f1f1ee', paving: '#b9b9b5', roof: P.slate, timber: P.timber, wood: '#77685a', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, near, tower, hall } = stage;
  const G = castle.top;
  const [cx, cz] = castle.center;
  const at = ([x, z]) => [cx + x, cz + z];
  const wall = castle.wall.map(at);
  const dark = kit.material({ color: '#0d0f12', roughness: 1 });
  const silver = kit.material({ color: '#c9d2da', metalness: 0.75, roughness: 0.3 });

  // ---------- The wall on the edge, on deep foundations ----------
  const [gx, gz] = at(castle.gate);
  stage.curtain(wall, { base: G, high: 8.5, thick: 4, foot: 40, gaps: [{ at: [gx, gz], r: 9 }], guard: 55 });
  const ring = [...wall, wall[0]];
  for (let s = 1; s < ring.length; s++) {
    const [[ax, az], [bx, bz]] = [ring[s - 1], ring[s]];
    const long = Math.hypot(bx - ax, bz - az);
    let a = Math.atan2(bz - az, -(bx - ax));
    if (Math.sin(a) * ((ax + bx) / 2 - cx) + Math.cos(a) * ((az + bz) / 2 - cz) < 0) a += Math.PI;
    const n = Math.max(2, Math.round(long / 9));
    for (let i = 0; i <= n; i++) {
      // Buttresses that taper up out of the cliff.
      const [x, z] = beside((ax + bx) / 2, (az + bz) / 2, a, (i / n - 0.5) * long, 2.6);
      add(kit.box, mat.dark, x, G - 44, z, 2.2, 38, 4.4, { ry: a, rx: -0.05 });
      add(kit.box, mat.stone, x, G - 7, z, 1.8, 11, 2.2, { ry: a });
    }
    // Two rows of cells look out to the south and west; they have a floor, a roof and three walls.
    if (s >= 8) for (let i = 0; i < n; i++) for (const row of [0, 1]) {
      const [x, z] = beside((ax + bx) / 2, (az + bz) / 2, a, ((i + 0.5) / n - 0.5) * long, 3);
      const y = G - 9.5 - row * 7.2;
      if (terrain.getHeight(...beside(x, z, a, 0, 2.4)) > y - 1) continue;
      add(shapes.arch(0.4, 0.45, 0.86, false), mat.stone, x, y, z, long / n - 1.4, 5.6, 3.6, { ry: a });
      add(kit.box, dark, ...[beside(x, z, a, 0, -0.9)[0], y, beside(x, z, a, 0, -0.9)[1]], long / n - 2.6, 5, 1.6, { ry: a, shadow: false });
      add(kit.box, mat.trim, ...[beside(x, z, a, 0, 0.9)[0], y - 0.4, beside(x, z, a, 0, 0.9)[1]], long / n - 0.8, 0.45, 4.4, { ry: a, rx: 0.06 });
    }
  }
  stage.gatehouse(gx, gz, Math.PI / 2, { y: G, high: 13, wide: 5, deep: 8, r: 3.6, towers: 19, top: 'cone' });

  // ---------- Seven towers and the bridges between them ----------
  const towers = {};
  castle.towers.forEach(({ id, at: place, radius: r, height }, i) => {
    const [x, z] = at(place);
    const a = Math.atan2(place[0], place[1]);
    tower(x, z, r, G, height * 0.74, { foot: 42, a, top: 'crown', bands: 13, batter: 1.18 });
    // A slimmer storey stands on the first, under a steep roof with four small ones round it.
    const Y = G + height * 0.74;
    const upper = r * 0.72;
    tower(x, z, upper, Y, height * 0.26, { foot: 0, a, top: 'cone', pitch: 4.4, bands: 9, batter: 1.02 });
    if (i % 2 === 0) for (let k = 0; k < 4; k++) {
      const b = a + (k + 0.5) * 1.571;
      const [tx, tz] = [x + Math.sin(b) * r * 1.02, z + Math.cos(b) * r * 1.02];
      add(shapes.column(0), mat.stone, tx, Y - 3.5, tz, r * 0.42, 7.5, r * 0.42);
      add(shapes.column(0, 2.4), mat.trim, tx, Y - 6, tz, r * 0.18, 2.6, r * 0.18);
      add(shapes.roof(0), mat.roof, tx, Y + 4, tz, r * 0.56, r * 1.15, r * 0.56);
    }
    // Blind arches run up the shaft and catch the light.
    const ribs = 8;
    for (let k = 0; k < ribs; k++) {
      const b = a + ((k + 0.5) / ribs) * 6.283;
      add(kit.box, mat.trim, x + Math.sin(b) * r, G + 4, z + Math.cos(b) * r, 0.55, height * 0.74 - 7, 0.5, { ry: b });
    }
    const peak = Y + height * 0.26 + upper * 4.4;
    add(kit.cylinder, mat.metal, x, peak, z, 0.14, 6, 0.14, { shadow: false });
    add(shapes.cloth(), mat.banner, x + 1.7, peak + 5.6, z, 5, 3.2, 1, { rz: 1.571, shadow: false });
    towers[id] = { x, z, r };
  });
  for (const [one, two, up] of castle.bridges) {
    const [p, q] = [towers[one], towers[two]];
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    const [ux, uz] = [(q.x - p.x) / d, (q.z - p.z) / d];
    const [from, to] = [[p.x + ux * (p.r - 0.6), p.z + uz * (p.r - 0.6)], [q.x - ux * (q.r - 0.6), q.z - uz * (q.r - 0.6)]];
    const span = d - p.r - q.r;
    stage.bridge([from[0], G + up, from[1]], [to[0], G + up, to[1]], { wide: 3, thick: 1, foot: G + up - 1 - span * 0.24, arches: 1, roofed: one !== 'giant' });
  }

  // ---------- The high hall ----------
  const [hx, hz] = at(castle.hall.at);
  const [W, D] = castle.hall.size;
  hall(hx, hz, 0, W, D, castle.hall.height, { y: G, rise: 16, bays: 9, tall: true, chimneys: 0 });
  for (const s of [-1, 1]) for (const v of [-1, 1]) tower(hx + (s * W) / 2, hz + (v * D) / 2, 2.1, G, 25, { top: 'cone', pitch: 4.6, bands: 8, lit: false });
  for (const u of [-W / 3, -W / 9, W / 9, W / 3]) add(kit.cone, mat.trim, hx + u, G + castle.hall.height + 15.5, hz, 1.1, 5, 1.1);
  for (const s of [-1, 1]) {
    stage.banner(hx + s * 5.6, G + 16, hz + D / 2 + 0.9, 0, 2.6, 11);
    stage.statue(shapes.figure('sword'), mat.trim, hx + s * 8.6, hz + D / 2 + 5, 0, 1.9, { y: G });
  }
  // Behind it a round chamber stands over the abyss. Its white door is open, and there is no step outside.
  {
    const [x, z] = [hx, cz - 80];
    hall(hx, (hz + z) / 2 - 3, Math.PI / 2, 22, 8, 10, { y: G, rise: 6, bays: 3, door: false, chimneys: 0 });
    tower(x, z, 7.6, G, 17, { n: 8, a: Math.PI, foot: 46, top: 'both', pitch: 1.9, lit: false });
    for (const s of [-1, 1]) stage.slit(x + s * 5.2, G + 6, z - 5.2, Math.PI - s * 0.785, 1.6, 6);
    const front = z - 7.1;
    add(stage.pane, mat.trim, x, G + 0.4, front, 5.2, 9.6, 0.9, { ry: Math.PI });
    add(stage.pane, dark, x, G + 0.5, front - 0.25, 3.8, 8.4, 0.9, { ry: Math.PI, shadow: false });
    for (const s of [-1, 1]) add(kit.box, mat.trim, x + s * 2.6, G + 0.5, front - 1.7, 0.3, 6.4, 2.1, { ry: s * -0.25 });
    add(kit.box, mat.trim, x, G - 0.2, front - 0.5, 5.6, 0.5, 1.6);
    // A crescent of silver above it.
    for (let k = 0; k <= 12; k++) {
      const b = (k / 12 - 0.5) * 4;
      const thick = 0.85 * Math.cos((k / 12 - 0.5) * 3) + 0.12;
      add(kit.box, silver, x - Math.cos(b) * 1.7 + 0.5, G + 12.2 + Math.sin(b) * 1.7, front - 0.3, thick, 0.62, 0.4, { rz: -b });
    }
  }

  // ---------- Halls round the court ----------
  hall(cx - 64, cz - 24, Math.PI / 2, 26, 11, 14, { y: G, rise: 10, bays: 4, tall: true });
  hall(cx + 60, cz - 48, -0.62, 24, 11, 11, { y: G, rise: 9, bays: 4 });
  hall(cx + 17, cz + 62, Math.PI, 30, 10, 10, { y: G, rise: 8, bays: 5, chimneys: 3 });
  hall(cx + 76, cz + 6, -Math.PI / 2, 20, 9, 9, { y: G, rise: 7, bays: 3 });
  {
    // A small house of prayer with seven sides.
    const [x, z] = [cx - 54, cz + 50];
    add(shapes.column(7), mat.dark, x, G - 3, z, 18.6, 4, 18.6);
    add(shapes.column(7), mat.stone, x, G, z, 17, 11, 17);
    add(shapes.column(7), mat.trim, x, G + 10.4, z, 18, 0.8, 18);
    add(shapes.flare(7), mat.roof, x, G + 11, z, 15.5, 15, 15.5);
    add(kit.cone, silver, x, G + 25.6, z, 0.5, 4, 0.5);
    for (let k = 0; k < 7; k++) {
      const a = ((k + 0.5) / 7) * 6.283;
      stage.slit(x + Math.sin(a) * 7.7, G + 2.4, z + Math.cos(a) * 7.7, a, 1.7, 6.4);
      const b = (k / 7) * 6.283;
      add(kit.cone, mat.trim, x + Math.sin(b) * 8.4, G + 11, z + Math.cos(b) * 8.4, 1, 4, 1);
    }
  }

  // ---------- The garden: the rock is too bare for old trees, so there are flowers and a statue that weeps ----------
  const [px, pz] = at(castle.garden.at);
  const hedge = hedgeMaterial(kit);
  for (const [r, n] of [[8, 20], [13.5, 34]]) for (let k = 0; k < n; k++) {
    if (k % (n / 2) < 2) continue;
    const a = (k / n) * 6.283;
    add(kit.box, hedge, px + Math.sin(a) * r, G - 0.1, pz + Math.cos(a) * r, (r * 6.283) / n + 0.25, 1 + 0.15 * dice(k, r), 1, { ry: a, color: '#3c5a2c' });
  }
  stage.statue(shapes.figure('nothing'), mat.trim, px, pz, Math.PI / 2, 2.6, { y: G, plinth: 1.3 });
  add(shapes.hoop(0), mat.trim, px, G, pz, 9, 0.8, 9);
  add(kit.cylinder, kit.material({ color: '#38596b', roughness: 0.05 }), px, G + 0.02, pz, 8.4, 0.5, 8.4, { shadow: false });
  for (let k = 0; k < 10; k++) {
    const a = k * 0.6283 + 0.3;
    near.add(px + Math.sin(a) * 10.7, G, pz + Math.cos(a) * 10.7, (put, r) => {
      for (let i = 0; i < 26; i++) {
        const [x, z] = [px + Math.sin(a) * 10.7 + r.range(-2.4, 2.4), pz + Math.cos(a) * 10.7 + r.range(-2.4, 2.4)];
        if (Math.abs(Math.hypot(x - px, z - pz) - 10.7) > 1.9) continue;
        const y = r.range(0.3, 0.6);
        put('box', { x, y: G, z, sx: 0.04, sy: y, sz: 0.04, color: '#4d6b35' });
        put('cone', { x, y: G + y + 0.14, z, sx: 0.24, sy: -0.2, sz: 0.24, color: r.pick(['#5f86d8', '#7ba0ea', '#4a6dc4', '#c9d6f3']) });
      }
    });
  }
  for (const [x, z, size] of [[-15, -6, 0.42], [-14, 8, 0.36], [2, 16, 0.4], [6, -15, 0.34]]) trees.push({ x: px + x, z: pz + z, kind: TREE.birch, size });

  // ---------- The court ----------
  const [yx, yz] = at(castle.court.at);
  add(shapes.column(0), mat.paving, yx, G - 0.6, yz, castle.court.radius * 2, 0.75, castle.court.radius * 2, { shadow: false });
  add(shapes.hoop(0), mat.trim, yx, G - 0.5, yz, castle.court.radius * 2 + 0.6, 0.72, castle.court.radius * 2 + 0.6);
  for (let k = 0; k < 16; k++) {
    // A pale star with a crescent is laid into the paving.
    const a = (k / 16) * 6.283;
    add(kit.box, k % 2 ? mat.dark : mat.trim, yx + Math.sin(a) * 15, G - 0.3, yz + Math.cos(a) * 15, 1.1, 0.5, k % 2 ? 14 : 24, { ry: a, shadow: false });
  }
  for (let k = 0; k < 6; k++) stage.brazier(yx + Math.sin(k * 1.047 + 0.5) * 34, yz + Math.cos(k * 1.047 + 0.5) * 34, 1.1, G);
  stage.well(cx + 44, cz + 40, G);
  stage.barrels(cx + 34, cz + 54, 6);
  stage.crates(cx + 4, cz + 53, 7);
  stage.woodpile(cx + 66, cz + 22, 0.4, 5);
  for (const [x, z, yaw] of [[-4, -30, 0], [4, -30, 0], [40, -34, 2], [-40, 2, 1], [-28, 24, -1.6], [22, 52, 3.1], [26, 51, 2.6], [68, -20, -1.5], [70, 14, -1.2]]) people.standing.push({ x: cx + x, z: cz + z, y: G, yaw, guard: Math.abs(x) < 5 });
  people.routes.push([[84, -24], [58, -22], [30, -26], [0, -28], [-26, -16], [-40, 0]].map(at), [[-24, 40], [4, 48], [34, 46], [54, 26], [62, 0], [62, -22]].map(at));

  // ---------- Water and clouds ----------
  const [sx, sz] = at(castle.spring);
  const level = terrain.getHeight(layout.tarn.at[0], layout.tarn.at[1]);
  add(shapes.arch(0.3, 0.4, 0.74, false), mat.trim, sx, G - 15, sz, 9, 9, 7, { ry: -Math.PI / 2 });
  add(kit.box, dark, sx + 1.2, G - 15, sz, 5.4, 6, 6, { ry: -Math.PI / 2, shadow: false });
  add(kit.box, mat.dark, sx + 1, G - 60, sz, 10, 45, 8, { ry: -Math.PI / 2, rx: -0.03 });
  const falls = createFalls(THREE, kit, { from: [sx - 2.6, G - 13.4, sz], out: [-1, 0], drop: 330, wide: 4.4, throwing: 46, ground: level });
  // Clouds hang on the mountain below the walls.
  const banks = [];
  for (let k = 0; k < 7; k++) {
    const a = k * 0.8976 + 0.5;
    const r = 175 + 60 * dice(k, 3);
    banks.push({ at: [cx + Math.sin(a) * r, G - 235 + 80 * dice(k, 1), cz + Math.cos(a) * r], spread: 60, rise: 26, drift: [70, 30], size: [70, 170], life: 90, count: 5, shade: 1.25, glow: 0, thick: 0.3 });
  }
  const clouds = createSmoke(THREE, kit, banks);

  return stage.finish({
    livery: LIVERY,
    cloths: CLOTHS,
    perRoute: 7,
    floor: (x, z) => Math.max(G, terrain.getHeight(x, z)),
    update(dt, camera, time) {
      falls.update(time);
      clouds.update(time);
    },
  });
}
