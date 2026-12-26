// The Old Palace on its headland: the tower of the sun under gold and glass, the tower that is a spear, the keep that
// is a ship of stone, halls with arcades, and a court with oranges and water.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { createStage } from '../../builder/stage.js';
import { fountain, softly } from '../highgarden/parts.js';
import { CLOTHS, createSouth, gores, hull, LIVERY, pond, sunspear } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 19 } = {}) {
  const { palette: P, palace } = layout;
  const stage = createStage(THREE, {
    id: 'sunspear-palace', terrain, quality, seed, course: 0.55,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#d9bf92', roof: P.roof, timber: P.timber, wood: '#94714a', banner: P.banner },
  });
  const { kit, mat, shapes, add, beside, people, trees, flames, tower } = stage;
  mat.stone = kit.masonry({ color: P.stone }, { course: 0.55, weather: 0.25 });
  mat.gilt = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.28 });
  mat.open = kit.material({ color: '#3a2618' });
  const lead = kit.material({ color: '#4a3a2c', roughness: 0.5 });
  const dun = kit.masonry({ color: P.dun }, { course: 0.95, weather: 1.2 });
  const tile = kit.material({ color: P.tile, roughness: 0.3 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  const water = pond(kit);
  const lawn = kit.material({ color: '#5d7a34' });
  mat.spray = kit.material({ color: '#e6f4f5', roughness: 0.2 });
  const leaded = kit.glow({ color: P.glass, emissive: '#ff9a30', emissiveIntensity: 1.6, roughness: 0.12, metalness: 0.35 });
  const steel = kit.material({ color: '#d5dade', metalness: 0.85, roughness: 0.22 });
  const emblem = sunspear(THREE, kit);
  const { arcade, hall, hole } = createSouth(THREE, stage, { tile, dome: kit.clay({ color: '#f3dfb6' }, { size: 9 }) });
  const [X, Z] = palace.center;
  const Y = palace.top;

  // ---------- The wall round the headland ----------
  const [rx, rz] = palace.size;
  const edge = (deg, by = 0) => {
    const t = (deg * Math.PI) / 180;
    return [X + Math.sin(t) * (rx + by), Z + Math.cos(t) * (rz + by)];
  };
  const gate = palace.gate;
  const out = (gate.facing_deg * Math.PI) / 180;
  stage.curtain(Array.from({ length: 40 }, (_, k) => edge(k * 9)), { base: Y, high: palace.high, thick: 4.4, foot: 22, gaps: [{ at: gate.at, r: 14 }], guard: 40 });
  stage.gatehouse(...gate.at, out, { y: Y, high: 23, wide: 11.5, deep: 12, r: 6.4, towers: 30 });
  for (const s of [-1, 1]) {
    const [x, z] = beside(...gate.at, out, s * 14.6, 1.4);
    add(shapes.dome('pointed'), mat.gilt, x, Y + 30.4, z, 10.4, 8, 10.4);
  }
  add(emblem, painted, ...[beside(...gate.at, out, 0, 6.4)[0], Y + 18.6, beside(...gate.at, out, 0, 6.4)[1]], 6.6, 6.6, 6, { ry: out });
  for (let k = 0; k < 11; k++) {
    const deg = 270 + ((k + 1) / 12) * 360;
    const [x, z] = edge(deg);
    const high = palace.high + 6 + ((k * 5) % 4) * 3;
    tower(x, z, 5.2, Y, high, { foot: 24, top: 'crown' });
    if (k % 2) add(shapes.dome('round'), kit.clay({ color: '#f3dfb6' }), x, Y + high + 0.2, z, 8.6, 4.6, 8.6);
  }

  // ---------- The Tower of the Sun ----------
  {
    const { at: [x, z], radius: r, high } = palace.sun;
    for (let k = 0; k < 4; k++) add(shapes.column(16), k % 2 ? mat.trim : mat.paving, x, Y - 3, z, (r + 9 - k * 1.6) * 2, 3.4 + k * 0.5, (r + 9 - k * 1.6) * 2);
    const F = Y + 1.9;
    const parts = [[1, 0, 17], [0.86, 17, 16], [0.73, 33, high - 33]];
    for (const [share, from, tall] of parts) {
      const R = r * share;
      add(shapes.column(16), mat.stone, x, F + from - 1, z, R * 2, tall + 1, R * 2);
      add(shapes.column(16), tile, x, F + from + tall - 2.6, z, R * 2.02, 1.1, R * 2.02);
      add(shapes.column(16), mat.trim, x, F + from + tall - 1.1, z, R * 2.12, 1.2, R * 2.12);
      add(shapes.hoop(16), mat.stone, x, F + from + tall, z, R * 2.1, 1.2, R * 2.1);
      for (let k = 0; k < 16; k++) {
        const a = ((k + 0.5) / 16) * Math.PI * 2;
        const [px, pz] = beside(x, z, a, 0, R * 0.985);
        const w = R * 0.27;
        add(hole, mat.trim, px, F + from + 1, pz, w * 1.3, tall * 0.72, 0.7, { ry: a });
        add(hole, leaded, px, F + from + 1.2, pz, w, tall * 0.66, 1.1, { ry: a, shadow: false, color: ['#ffffff', '#ffd9a0', '#ffbe94'][(k * 5 + from) % 3] });
        // Lead between the panes.
        const [lx, lz] = beside(px, pz, a, 0, 0.56);
        for (const u of [-0.24, 0, 0.24]) add(kit.box, lead, ...[beside(lx, lz, a, u * w, 0)[0], F + from + 1.2, beside(lx, lz, a, u * w, 0)[1]], 0.13, tall * (u ? 0.58 : 0.64), 0.1, { ry: a, shadow: false });
        for (let j = 1; j < 7; j++) add(kit.box, lead, lx, F + from + 1.2 + j * tall * 0.088, lz, w * 0.8, 0.13, 0.1, { ry: a, shadow: false });
        const [bx, bz] = beside(x, z, a + Math.PI / 16, 0, R + 0.2);
        add(shapes.column(8, 0.8), mat.trim, bx, F + from, bz, 1.5, tall - 1, 1.5);
        if (share === 1) add(shapes.dome('pointed'), mat.gilt, bx, F + from + tall - 0.4, bz, 2, 3.6, 2);
      }
    }
    // Gold and leaded glass by turns; at night the hall below shines through.
    const D = r * 0.73 * 2 * 1.06;
    const T = F + high + 1;
    const [gold, glass] = gores(THREE, kit, 12);
    add(shapes.column(16), mat.gilt, x, T - 0.6, z, D * 1.03, 1, D * 1.03);
    add(gold, mat.gilt, x, T, z, D, D * 1.05, D);
    add(glass, leaded, x, T, z, D * 0.985, D * 1.035, D * 0.985);
    const L = T + D * 0.535;
    add(shapes.column(8), mat.gilt, x, L, z, 3.4, 2.6, 3.4);
    add(shapes.dome('onion'), mat.gilt, x, L + 2.5, z, 3.8, 5, 3.8);
    add(emblem, painted, x, L + 10.6, z, 7, 7, 7, { ry: -Math.PI / 2 });
    add(emblem, painted, x, L + 10.6, z, 7, 7, 7, { ry: Math.PI / 2 });
    // Porch to the court.
    const a = -Math.PI / 2;
    const [px, pz] = beside(x, z, a, 0, r + 4);
    hall(px, pz, a, 20, 9, 13, { y: F - 0.6, domes: 0 });
    add(hole, mat.timber, ...[beside(px, pz, a, 0, 4.8)[0], F - 0.5, beside(px, pz, a, 0, 4.8)[1]], 5.4, 9, 0.9, { ry: a });
    for (const s of [-1, 1]) stage.brazier(...beside(px, pz, a, s * 7.4, 8), 2, Y);
  }

  // ---------- The Spear Tower ----------
  {
    const { at: [x, z], radius: r, high } = palace.spear;
    add(shapes.column(8, 0.86), mat.dark, x, Y - 4, z, r * 3.2, 9, r * 3.2);
    add(shapes.column(8, 0.72), mat.stone, x, Y + 3, z, r * 2, high, r * 2);
    for (let h = 10; h < high; h += 12) {
      const w = r * 2 * (1 - 0.28 * (h / high));
      add(shapes.column(8), h % 24 > 12 ? tile : mat.trim, x, Y + 3 + h, z, w * 1.05, 0.8, w * 1.05);
      for (let k = 0; k < 4; k++) {
        const a = k * 1.571 + (h % 24 > 12 ? 0.785 : 0) + 0.393;
        const [px, pz] = beside(x, z, a, 0, (w / 2) * 0.93);
        add(hole, mat.glass, px, Y + 5 + h, pz, 1, 3, 0.8, { ry: a, shadow: false });
      }
    }
    const T = Y + 3 + high;
    add(shapes.column(8, 1.5), mat.trim, x, T - 2.4, z, r * 1.5, 2.6, r * 1.5);
    add(shapes.hoop(8), mat.stone, x, T + 0.2, z, r * 2.25, 1.3, r * 2.25);
    add(shapes.column(8, 0.55), mat.stone, x, T, z, r * 1.3, 6, r * 1.3);
    add(shapes.column(8), mat.gilt, x, T + 5.8, z, r * 0.86, 1.2, r * 0.86);
    // Thirty feet of steel.
    add(shapes.column(4, 0.75), steel, x, T + 7, z, 1.3, 5, 1.3);
    add(kit.cone, steel, x, T + 11.4, z, 3, 11, 1.1, { ry: 0.785 });
    add(kit.cone, steel, x, T + 11.7, z, 3, -2.4, 1.1, { ry: 0.785 });
    people.standing.push({ x: x + 3.6, z, y: T + 0.2, yaw: 1.5, guard: true }, { x: x - 3.6, z, y: T + 0.2, yaw: -1.5, guard: true });
  }

  // ---------- The Sandship ----------
  {
    const { at: [x, z], length, width, high, facing_deg: f } = palace.ship;
    const a = (f * Math.PI) / 180;
    const ship = hull(THREE, kit, { length, width, high });
    const base = Y - 2;
    add(ship.geometry, dun, x, base, z, 1, 1, 1, { ry: a });
    const on = (u, v) => beside(x, z, a, u, v);
    const deck = base + ship.deck;
    for (const s of [-1, 1]) {
      for (let k = 0; k <= 26; k++) {
        const t = -0.98 + (k / 26) * 1.9;
        // Ribs like the frames of a galley, a row of ports between them, battlements along the rail.
        const foot = ship.at(t, 0.3, s);
        const head = ship.at(t, 0.94, s);
        const [px, pz] = on((foot.x + head.x) / 2 + Math.sin(foot.a) * 0.3, (foot.z + head.z) / 2);
        if (k % 2 === 0) add(kit.box, dun, px, base - 1, pz, 1.5, ship.rail(t) * 0.92, 2.6, { ry: a + foot.a });
        else for (const [h, w, tall] of [[0.34, 1.3, 2.4], [0.62, 1.6, 3.4]]) {
          const p = ship.at(t, h, s);
          const [wx, wz] = on(p.x, p.z);
          add(hole, mat.trim, wx, base + p.y - 0.2, wz, w * 1.5, tall * 1.18, 0.7, { ry: a + p.a });
          add(hole, mat.glass, wx, base + p.y, wz, w, tall, 1.3, { ry: a + p.a, shadow: false });
        }
      }
      for (let k = 0; k < 50; k++) {
        const t = -0.98 + (k / 50) * 1.94;
        for (const [h, w, tall, deep] of k % 1 ? [] : [[1, 1.5, 1.3, 0.9], [0.8, 2.6, 0.6, 1]]) {
          const p = ship.at(t, h, s);
          add(kit.box, h < 1 ? mat.trim : dun, ...[on(p.x, p.z)[0], base + p.y - 0.2, on(p.x, p.z)[1]], w, tall, deep, { ry: a + p.a });
        }
      }
    }
    // Castles fore and aft, towers for masts with yards and banners for sails.
    const L = length / 2;
    const block = (v, w, d, h, y, windows = 4) => {
      add(kit.box, dun, ...[on(0, v)[0], y - 1, on(0, v)[1]], w, h + 1, d, { ry: a });
      add(kit.box, mat.trim, ...[on(0, v)[0], y + h - 0.5, on(0, v)[1]], w + 0.8, 0.7, d + 0.8, { ry: a });
      for (const s of [0, 1]) arcade(...[on(0, v + (s ? -1 : 1) * (d / 2))[0], y + 1.2, on(0, v + (s ? -1 : 1) * (d / 2))[1]], a + s * Math.PI, windows, (w / windows) * 0.9, h * 0.56);
      for (let k = 0; k < Math.round(w / 2); k++) for (const s of [-1, 1]) add(kit.box, dun, ...[on((k + 0.5) * 2 - w / 2, v + s * (d / 2))[0], y + h, on((k + 0.5) * 2 - w / 2, v + s * (d / 2))[1]], 1.1, 1.2, 0.7, { ry: a });
    };
    block(-L * 0.72, width * 0.68, L * 0.42, 14, deck, 5);
    block(-L * 0.79, width * 0.5, L * 0.24, 9, deck + 14, 4);
    block(L * 0.52, width * 0.44, L * 0.2, 9, deck, 3);
    for (const [v, r, tall] of [[-L * 0.28, 5.2, 34], [L * 0.2, 4.6, 27]]) {
      const [tx, tz] = on(0, v);
      tower(tx, tz, r, deck, tall, { n: 8, a, top: 'crown', foot: 3, material: dun, batter: 1.06 });
      add(kit.cylinder, mat.timber, tx, deck + tall, tz, 0.8, 16, 0.8);
      for (const [h, w] of [[13.4, 17], [6.6, 21]]) {
        const [yx, yz] = beside(tx, tz, a, -w / 2, 0.6);
        add(kit.cylinder, mat.timber, yx, deck + tall + h, yz, 0.45, w, 0.45, { ry: a, rz: -Math.PI / 2 });
      }
      add(shapes.cloth(), mat.banner, ...[beside(tx, tz, a, 0, 0.8)[0], deck + tall + 13.2, beside(tx, tz, a, 0, 0.8)[1]], 15.5, 6.8, 1.4, { ry: a });
      for (const s of [0, 1]) add(emblem, painted, ...[beside(tx, tz, a, 0, s ? 0.3 : 1.7)[0], deck + tall + 10, beside(tx, tz, a, 0, s ? 0.3 : 1.7)[1]], 4.6, 4.6, 2, { ry: a + s * Math.PI });
    }
    // The ram.
    add(shapes.column(4, 0.2), dun, ...[on(0, L + 1)[0], base + 6, on(0, L + 1)[1]], 7, 15, 7, { ry: a + 0.785, rx: 1.25 });
    // A stair from the court up to the gate in her side.
    const p = ship.at(-0.3, 0.5, 1);
    const [gx, gz] = on(p.x, p.z);
    add(hole, mat.timber, gx, base + 2, gz, 5, 8, 1.6, { ry: a + p.a });
    for (let k = 0; k < 6; k++) people.standing.push({ x: on((k - 2.5) * 3.6, -L * 0.2 + (k % 2) * 30)[0], z: on((k - 2.5) * 3.6, -L * 0.2 + (k % 2) * 30)[1], y: deck, yaw: a + (k % 2 ? 1.57 : -1.57), guard: k % 3 === 0 });
  }

  // ---------- Halls, court and gardens ----------
  hall(478, -104, 0.12, 62, 19, 14, { y: Y, domes: 3, floors: 2 });
  hall(556, -68, -0.75, 34, 15, 11, { y: Y, domes: 1, floors: 1 });
  hall(352, -78, 0.72, 40, 15, 12, { y: Y, domes: 1, floors: 2 });
  hall(352, 78, Math.PI - 0.72, 44, 16, 13, { y: Y, domes: 3, floors: 2 });
  hall(424, -118, 0.05, 30, 13, 10, { y: Y, domes: 1, floors: 1 });
  hall(556, 92, -2.3, 34, 14, 12, { y: Y, domes: 3, floors: 2 });
  hall(320, -46, 1.2, 22, 12, 9, { y: Y, domes: 1 });
  hall(320, 46, 1.94, 22, 12, 9, { y: Y, domes: 1 });
  hall(568, 26, -Math.PI / 2, 38, 14, 10, { y: Y, domes: 1, open: true });
  {
    const [x, z] = palace.court.at;
    add(shapes.column(0), mat.trim, x, Y - 0.6, z, 48, 0.72, 48, { shadow: false });
    add(shapes.column(0), tile, x, Y - 0.6, z, 45, 0.78, 45, { shadow: false });
    add(shapes.column(0), mat.paving, x, Y - 0.6, z, 41, 0.84, 41, { shadow: false });
    add(emblem, painted, x, Y + 0.26, z, 38, 38, 1.6, { rx: -Math.PI / 2, rz: Math.PI / 2, shadow: false });
    for (const s of [-1, 1]) {
      // Long pools with orange trees in tiled tubs.
      const pz = z + s * 33;
      add(kit.box, tile, x + 14, Y - 0.6, pz, 52, 1.15, 7.6);
      add(kit.box, water, x + 14, Y - 0.6, pz, 50.6, 1.2, 6.2, { shadow: false });
      for (let k = 0; k < 6; k++) {
        const tx = x - 9 + k * 9;
        trees.push({ x: tx, z: pz + s * 6.4, y: Y + 0.6, kind: k % 3 === 2 ? TREE.cypress : TREE.orchard, size: 0.62 });
        add(kit.box, tile, tx, Y - 0.2, pz + s * 6.4, 2.2, 1.1, 2.2);
        if (k % 2) add(kit.cylinder, mat.spray, tx + 4, Y + 0.5, pz, 0.12, 1.5, 0.12, { shadow: false });
      }
      stage.brazier(x - 26, z + s * 18, 1.6, Y);
      people.standing.push({ x: x + 8, z: z + s * 27, y: Y, yaw: s > 0 ? Math.PI : 0 }, { x: x + 10, z: z + s * 26.4, y: Y, yaw: 1.5 });
    }
    // Gardens in the lee of the halls: beds with palms and oranges between hedges, a pergola, a yard for the spearmen.
    for (const [gx, gz, w, d, a] of [[424, -52, 46, 20, 0.1], [532, -84, 26, 22, -0.4], [404, 62, 30, 24, 0.35], [548, 62, 24, 26, 0.6]]) {
      add(kit.box, mat.trim, gx, Y - 0.5, gz, w + 1.2, 0.95, d + 1.2, { ry: a });
      add(kit.box, lawn, gx, Y - 0.5, gz, w, 1.05, d, { ry: a, shadow: false });
      for (let u = -w / 2 + 4; u < w / 2 - 2; u += 7) for (const s of [-1, 1]) {
        const [tx, tz] = beside(gx, gz, a, u, s * d * 0.3);
        trees.push({ x: tx, z: tz, y: Y + 0.5, kind: (Math.round(u) + s) % 3 ? TREE.orchard : TREE.palm, size: 0.85 });
      }
      add(kit.box, tile, gx, Y - 0.5, gz, w - 5, 1.3, 2.4, { ry: a });
      add(kit.box, water, gx, Y - 0.5, gz, w - 5.8, 1.36, 1.6, { ry: a, shadow: false });
    }
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) {
      const [px, pz] = [456 + k * 5.5, 34 + s * 3];
      add(kit.cylinder, mat.trim, px, Y, pz, 0.5, 4.2, 0.5);
      if (s > 0) add(kit.box, mat.timber, px, Y + 4.1, 34, 0.3, 0.3, 7.6);
      add(kit.box, lawn, px, Y + 4.4, 34 + s * 1.9, 5.4, 0.22, 2.6, { color: '#8aa05a' });
    }
    for (let k = 0; k < 12; k++) people.standing.push({ x: 408 + (k % 4) * 3, z: 26 + Math.floor(k / 4) * 3, y: Y, yaw: -1.6, guard: true });
    fountain(stage, water, 536, 12, Y, 11);
    for (let k = 0; k < 7; k++) trees.push({ x: 536 + Math.sin(k * 0.9) * 13, z: 14 + Math.cos(k * 0.9) * 12, kind: k % 2 ? TREE.palm : TREE.orchard, size: 0.75 });
    people.routes.push([[306, 0], [340, 6], [420, 10], [462, -10]], [[330, -40], [400, -56], [450, -76]], [[330, 40], [400, 54], [512, 48], [548, 20]], Array.from({ length: 13 }, (_, k) => [x + Math.sin(k * 0.5236) * 25, z + Math.cos(k * 0.5236) * 24]));
  }

  return softly([], [], stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 10 }));
}
