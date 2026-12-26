// The castle the sea is eating: a crescent wall with a gate across the headland, a ward, and beyond the edge the keeps on
// their pillars of rock, joined by a bridge of stone, a covered way and bridges of rope.
import { createStage } from '../../builder/stage.js';
import { dice } from '../../builder/maths.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, kraken, LIVERY, ropeBridge } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 61 } = {}) {
  const { palette: P, castle } = layout;
  const stage = createStage(THREE, {
    id: 'pyke-castle', terrain, quality, seed, course: 0.8, moss: 2.6,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#807e76', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, add, beside, ground, tower, hall, slit, people, near } = stage;
  const salt = kit.masonry({ color: P.salt }, { course: 0.8, weather: 0.6 });
  const pale = kit.masonry({ color: '#b3b4ac' }, { course: 0.8, weather: 0.5 });
  const crag = kit.masonry({ color: '#7a766b' }, { course: 3.4, weather: 1.4 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.55 });
  const gold = kraken(THREE, kit);
  const S = castle.stacks;
  const swings = [];

  /** Black cloth with the golden kraken. */
  const flag = (x, y, z, a, w = 4, h = 11) => {
    stage.banner(x, y, z, a, w, h);
    const [kx, kz] = beside(x, z, a, 0, 0.75);
    add(gold, painted, kx, y - h * 0.42, kz, w * 0.86, w * 0.9, 0.9, { ry: a });
  };
  const parapet = (x, y, z, a, w, d, material = mat.stone) => {
    for (const f of [0, 1, 2, 3]) {
      const b = a + f * 1.571;
      const [long, out] = f % 2 ? [d, w] : [w, d];
      add(kit.box, material, ...[beside(x, z, b, 0, out / 2 - 0.3)[0], y, beside(x, z, b, 0, out / 2 - 0.3)[1]], long, 1.1, 0.8, { ry: b });
      const n = Math.max(2, Math.round(long / 2.7));
      for (let k = 0; k < n; k++) add(kit.box, material, ...[beside(x, z, b, ((k + 0.5) / n - 0.5) * long, out / 2 - 0.3)[0], y + 1.1, beside(x, z, b, ((k + 0.5) / n - 0.5) * long, out / 2 - 0.3)[1]], 1.5, 1.3, 0.8, { ry: b });
    }
  };
  /** Block of a keep: walls that lean in, a foot that runs down the rock, rows of narrow windows, battlements. */
  const block = (x, z, a, w, d, h, y, { foot = 10, rows = Math.floor(h / 7), roof = null, material = mat.stone } = {}) => {
    add(kit.box, material, x, y - foot, z, w, h + foot, d, { ry: a });
    add(kit.box, mat.dark, x, y - foot, z, w + 2, foot + 2.4, d + 2, { ry: a });
    for (let k = 1; k <= rows; k++) add(kit.box, mat.trim, x, y + (k * h) / (rows + 0.4), z, w + 0.5, 0.45, d + 0.5, { ry: a });
    add(kit.box, mat.trim, x, y + h - 0.4, z, w + 1.6, 0.8, d + 1.6, { ry: a });
    for (const f of [0, 1, 2, 3]) {
      const b = a + f * 1.571;
      const [long, out] = f % 2 ? [d, w] : [w, d];
      const n = Math.max(1, Math.round(long / 6.4));
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * long;
        for (let r = 0; r < rows; r++) if (dice(k + f * 7, r, x) > 0.2) slit(...[beside(x, z, b, u, out / 2)[0], y + 3.4 + (r * (h - 3)) / rows, beside(x, z, b, u, out / 2)[1]], b, 1.1, 3.2);
        if (k) {
          const [px, pz] = beside(x, z, b, u - long / n / 2, out / 2 + 0.5);
          add(kit.box, material, px, y - foot, pz, 1.8, foot + h * 0.72, 2.2, { ry: b });
          add(kit.box, mat.trim, px, y + h * 0.72, pz, 2, 0.4, 2.4, { ry: b });
        }
      }
    }
    parapet(x, y + h + 0.4, z, a, w + 1.6, d + 1.6, material);
    if (roof) {
      add(kit.prism, material, x, y + h, z, w * 0.84, roof, d * 0.8, { ry: a });
      kit.gable(mat.roof, { x, y: y + h + 0.3, z, w: w * 0.88, d: d * 0.86, rise: roof + 0.6, ry: a, thick: 0.45 });
    }
  };

  // ---------- The crescent wall and its gate ----------
  const Y = castle.ward;
  const W = (castle.gate.facing_deg * Math.PI) / 180;
  const base = (x, z) => Math.round(Math.min(Y, ground(x, z)) / 1.5) * 1.5;
  stage.curtain(castle.wall, { base, high: castle.high, thick: 7, foot: 16, closed: false, gaps: [{ at: castle.gate.at, r: 15.5 }], guard: 26, hoard: 9 });
  stage.gatehouse(...castle.gate.at, W, { y: Y, high: 23, wide: 12, deep: 15, r: 7.6, towers: 32 });
  add(gold, painted, ...[beside(...castle.gate.at, W, 0, 8.1)[0], Y + 18.4, beside(...castle.gate.at, W, 0, 8.1)[1]], 7.5, 7.5, 5, { ry: W });
  castle.wall.forEach(([x, z], i) => {
    if (i === 3 || i === 4) return;
    // The southern tower was thrown down once and built again of paler stone.
    const fresh = i === 6;
    tower(x, z, i === 0 || i === 7 ? 7.4 : 6.4, base(x, z), castle.high + (i % 2 ? 7 : 10), { top: fresh ? 'both' : 'crown', foot: 22, material: fresh ? pale : mat.stone });
  });
  // Fires by the road.
  for (const s of [-1, 1]) stage.brazier(...beside(...castle.gate.at, W, s * 11, 15), 2);

  // ---------- The ward on the headland ----------
  hall(196, -62, 0.24, 46, 13, 9, { y: Y, rise: 9, bays: 6 });
  hall(262, -54, 0.3, 40, 12, 8, { y: Y, rise: 8.5, bays: 5 });
  hall(196, 64, Math.PI - 0.2, 44, 12, 7.5, { y: Y, rise: 8, bays: 6 });
  hall(262, 50, Math.PI - 0.3, 36, 11, 8, { y: Y, rise: 8, bays: 5 });
  for (const [x, z, a] of [[168, -32, 1.3], [168, 36, 1.8]]) {
    stage.woodpile(x, z, a, 5);
    stage.barrels(x + 5, z, 6);
  }
  stage.well(176, 14, Y);
  // Sheds against the wall: a smithy with its fire, stalls.
  for (const [x, z, a] of [[150, -44, 1.2], [152, 52, 1.95]]) {
    add(kit.box, mat.wood, x, Y + 4.4, z, 15, 0.3, 6.4, { ry: a, rx: 0.24 });
    for (const u of [-6.8, 0, 6.8]) add(kit.box, mat.timber, ...[beside(x, z, a, u, 2.8)[0], Y, beside(x, z, a, u, 2.8)[1]], 0.34, 4, 0.34);
    stage.brazier(...beside(x, z, a, 3, 0), 1.2, Y);
    people.standing.push({ x: beside(x, z, a, 1, 1.4)[0], z: beside(x, z, a, 1, 1.4)[1], y: Y, yaw: a });
  }
  // The yard where they learn to fight: posts with shields, butts of straw, racks of axes, and hay for the horses.
  for (let k = 0; k < 5; k++) {
    const [x, z] = [206 + k * 9, -26 - (k % 2) * 4];
    add(kit.cylinder, mat.timber, x, Y - 0.4, z, 0.34, 2.5, 0.34);
    add(kit.box, mat.timber, x, Y + 1.45, z, 1.7, 0.16, 0.16, { ry: k });
    add(kit.cylinder, mat.wood, x, Y + 1.1, z + 0.3, 0.95, 0.12, 0.95, { rx: 1.571 });
    people.standing.push({ x: x + 1.7, z, y: Y, yaw: -1.571, guard: k % 2 === 0 });
  }
  for (let k = 0; k < 4; k++) {
    const [x, z] = [218 + k * 7, 37];
    add(shapes.column(16), mat.plain, x, Y + 1.5, z, 2, 0.8, 2, { rx: -1.35, color: '#b09a62' });
    add(shapes.column(16), mat.plain, x, Y + 1.52, z - 0.06, 0.7, 0.82, 0.7, { rx: -1.35, color: '#7a2c22' });
    for (const s of [-0.8, 0.8]) add(kit.box, mat.timber, x + s, Y, z + 0.9, 0.16, 2.6, 0.16, { rx: 0.2 });
    people.standing.push({ x, z: z - 19, y: Y, yaw: 0 });
  }
  for (const [x, z, a] of [[190, -44, 0.2], [240, -40, 0.3], [202, 46, -0.2]]) near.add(x, Y, z, (put, r) => {
    for (const h of [0.5, 1.5]) put('bar', { x: beside(x, z, a, -2.5, 0)[0], y: Y + h, z: beside(x, z, a, -2.5, 0)[1], sx: 0.1, sy: 5, sz: 0.1, ry: a, rz: -Math.PI / 2 });
    for (let u = -2.5; u <= 2.5; u += 0.5) {
      const [px, pz] = beside(x, z, a, u, 0.2);
      put('bar', { x: px, y: Y, z: pz, sx: 0.06, sy: 1.9 + r.range(0, 0.4), sz: 0.06, ry: a, rx: -0.1 });
      put('box', { x: px + 0.12, y: Y + 1.7, z: pz, sx: 0.34, sy: 0.4, sz: 0.05, ry: a, color: '#8b9094' });
    }
  });
  for (let k = 0; k < 9; k++) {
    const [x, z] = [286 + (k % 3) * 3.4, -40 + Math.floor(k / 3) * 3 - (k % 2)];
    add(shapes.rock(k), mat.plain, x, Y + 0.6, z, 2.6, 2, 2.6, { ry: k, color: k % 2 ? '#a8935c' : '#96824f' });
  }
  for (const [x, z, a] of [[184, -40, 0.4], [282, 38, 2.6], [160, 22, 1.6], [238, 44, 3]]) {
    stage.crates(x, z, 6);
    stage.barrels(x + 4 * Math.cos(a), z + 4 * Math.sin(a), 5);
  }
  people.carts.push({ x: 176, z: -24, ry: 0.5 }, { x: 270, z: 34, ry: 2.2 });
  // The kraken of black stone at the head of the bridge.
  const black = kit.material({ color: '#ffffff', vertexColors: true, roughness: 0.38, metalness: 0.1 });
  const idol = kraken(THREE, kit, '#1b2023', '#101416');
  for (const s of [-1, 1]) {
    add(shapes.column(8, 0.85), mat.dark, 316, Y - 1, s * 17, 9, 3.4, 9);
    add(idol, black, 316, Y + 6.6, s * 17, 9.5, 9.5, 16, { ry: -Math.PI / 2 });
    stage.brazier(306, s * 11, 1.8, Y);
  }

  // ---------- The great bridge ----------
  {
    const { from, to, wide } = castle.bridge;
    stage.bridge([from[0], from[2], from[1]], [to[0], to[2], to[1]], { wide, arches: 1, thick: 2.2, foot: 15 });
    const ry = -Math.atan2(to[1] - from[1], to[0] - from[0]);
    for (const t of [0.04, 0.35, 0.65, 0.96]) for (const s of [-1, 1]) {
      const [x, z] = beside(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, ry, 0, s * (wide / 2 + 0.2));
      const y = from[2] + (to[2] - from[2]) * t;
      add(kit.box, mat.stone, x, y - 3, z, 2.2, 6, 2, { ry });
      stage.brazier(x, z, 0.8, y + 3);
    }
    people.routes.push([[150, 0], [220, 4], [from[0], from[1]], [to[0], to[1]]]);
    for (const s of [-1, 1]) people.standing.push({ x: from[0] - 3, z: s * 5.6, y: Y, yaw: -1.571, guard: true }, { x: to[0] + 2, z: s * 5.6, y: 42, yaw: -1.571, guard: true });
  }

  /** The rim of a pillar: a low wall, and boulders wedged below it down to the water. */
  const rim = ({ at: [x, z], radius: r, top }, gaps = [], high = 4) => {
    const n = Math.round(r * 0.5) + 5;
    stage.curtain(Array.from({ length: n }, (_, k) => [x + Math.sin((k / n) * 6.283) * (r - 2.4), z + Math.cos((k / n) * 6.283) * (r - 2.4)]), { base: top, high, thick: 1.8, foot: 9, guard: 60, gaps });
  };
  const talus = (x, z, r, top) => {
    const n = Math.round(r * 1.1) + 10;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + 0.4 * dice(k, x);
      const out = r + 12 + 8 * dice(k, z);
      const [px, pz] = [x + Math.sin(a) * out, z + Math.cos(a) * out];
      const size = 3.5 + 6 * dice(k, r) ** 1.6;
      add(shapes.rock(k), crag, px, Math.max(-2.6, Math.min(ground(px, pz), top * 0.12)) + size * 0.05, pz, size, size * 0.8, size, { ry: k * 1.7, color: '#ffffff' });
    }
  };
  for (const { at, radius, top } of Object.values(S)) talus(...at, radius, top);
  for (const [x, z, r, top] of castle.rocks) talus(x, z, r, top);

  // ---------- The Great Keep ----------
  {
    const { at: [x, z], top: y } = S.great;
    rim(S.great, [{ at: [412, 2], r: 12 }, { at: [490, -22], r: 8 }, { at: [488, 32], r: 6 }, { at: [497, 5], r: 5 }]);
    block(x + 7, z, W, 46, 40, 31, y, { foot: 14, rows: 4 });
    block(x + 12, z - 2, W, 30, 26, 15, y + 31, { foot: 0, rows: 2, roof: 13 });
    for (const [u, v, r, h] of [[-24, 18, 6.4, 41], [24, 18, 6.4, 38], [-23, -19, 5.6, 47], [23, -19, 5.6, 36]]) tower(...beside(x + 7, z, W, u, v), r, y, h, { n: 4, a: W, top: h > 45 ? 'both' : 'crown', foot: 15, batter: 1.1 });
    // Turrets that hang over the drop.
    for (const [u, v] of [[0, -21], [-24, 0], [24, 0]]) {
      const [tx, tz] = beside(x + 7, z, W, u, v);
      add(shapes.roof(8), mat.dark, tx, y + 24, tz, 6.4, -8, 6.4);
      tower(tx, tz, 3, y + 24, 14, { n: 8, top: 'cone', foot: 0.4, bands: 20 });
    }
    // Door at the head of the bridge.
    const [dx, dz] = beside(x + 7, z, W, 0, 20.4);
    add(shapes.arch(0.3, 0.4, 0.72, true), mat.trim, dx, y, dz, 13, 13, 2.2, { ry: W });
    add(kit.box, mat.timber, dx, y, dz, 7.6, 9, 0.8, { ry: W });
    for (let k = 0; k < 4; k++) add(kit.box, mat.metal, dx - 0.5, y + 1.5 + k * 2, dz, 7.6, 0.35, 0.3, { ry: W });
    for (const s of [-1, 1]) {
      flag(...[beside(x + 7, z, W, s * 11, 21)[0], y + 26, beside(x + 7, z, W, s * 11, 21)[1]], W, 5, 15);
      stage.torch(...[beside(dx, dz, W, s * 7.4, 0.4)[0], y + 5, beside(dx, dz, W, s * 7.4, 0.4)[1]], W, 1.3);
    }
    add(gold, painted, ...[beside(x + 7, z, W, 0, 20.9)[0], y + 21, beside(x + 7, z, W, 0, 20.9)[1]], 9, 9, 5, { ry: W });
    for (const [u, v] of [[-9, -6], [10, 5]]) stage.smoke(...[beside(x + 12, z, W, u, v)[0], y + 60, beside(x + 12, z, W, u, v)[1]]);
  }

  // ---------- The Bloody Keep and its covered way ----------
  {
    const { at: [x, z], top: y } = S.bloody;
    const a = -2.1;
    rim(S.bloody, [{ at: [562, -58], r: 9 }]);
    block(x + 3, z - 2, a, 36, 28, 24, y, { foot: 13, rows: 3, roof: 14 });
    tower(...beside(x + 3, z - 2, a, -19, -10), 6.6, y, 36, { top: 'both', foot: 16 });
    tower(...beside(x + 3, z - 2, a, 19, 12), 5.6, y, 30, { top: 'crown', foot: 16 });
    hall(...beside(x + 3, z - 2, a, 6, 20), a + Math.PI / 2, 17, 11, 11, { y, rise: 8, bays: 2, foot: 12 });
    flag(...[beside(x + 3, z - 2, a, -8, 14.6)[0], y + 20, beside(x + 3, z - 2, a, -8, 14.6)[1]], a, 4, 12);
    stage.bridge([486, 43, -23], [563, 43.4, -58], { wide: 5.4, arches: 2, roofed: true, foot: 19, thick: 1.6 });
    // Pier in the sea that carries the middle of it.
    add(shapes.column(8, 0.7), mat.dark, 524.5, -20, -40.5, 13, 44, 13);
    talus(524.5, -40.5, 3, 12);
  }

  // ---------- The Kitchen Keep ----------
  {
    const { at: [x, z], top: y } = S.kitchen;
    const a = -2.5;
    rim(S.kitchen, [{ at: [538, 79], r: 6 }], 3);
    hall(x + 2, z + 2, a, 34, 15, 13, { y, rise: 10, bays: 5, chimneys: 6, foot: 12 });
    hall(...beside(x + 2, z + 2, a, 10, 13), a, 15, 9, 6, { y, rise: 6, bays: 2, chimneys: 2, foot: 10 });
    tower(...beside(x + 2, z + 2, a, -17, -7), 4.6, y, 22, { top: 'cone', foot: 14 });
    // A crane over the edge lifts baskets out of the boats.
    const [cx, cz] = [x + 22, z + 14];
    add(kit.box, mat.timber, cx, y, cz, 0.6, 7, 0.6);
    add(kit.box, mat.timber, cx + 4, y + 6.7, cz + 2.4, 11, 0.5, 0.5, { ry: -0.54 });
    add(kit.cylinder, mat.timber, cx + 8.6, 6, cz + 5.2, 0.09, y + 1, 0.09, { shadow: false });
    add(kit.cylinder, mat.wood, cx + 8.6, 4.4, cz + 5.2, 1.7, 1.6, 1.7);
    stage.barrels(x - 10, z - 14, 8);
    stage.crates(x - 4, z - 18, 8);
    for (let k = 0; k < 5; k++) people.standing.push({ x: x - 14 + k * 4, z: z - 15 + (k % 2) * 3, y, yaw: k });
  }

  // ---------- The steps in between ----------
  {
    const { at: [x, z], top: y } = S.step;
    stage.bridge([493, 42, 5], [545, 42, 6], { wide: 4.4, arches: 1, foot: 24, thick: 1.5 });
    tower(x + 1, z, 5.4, y, 17, { n: 4, a: W, top: 'crown', foot: 12 });
    const { at: [gx, gz], top: gy } = S.gate;
    tower(gx, gz + 2, 5, gy, 21, { n: 8, top: 'both', foot: 14 });
    flag(gx, gy + 17, gz - 3.4, Math.PI, 3, 8);
  }

  // ---------- The Sea Tower ----------
  {
    const { at: [x, z], top: y } = S.sea;
    // The oldest: its foot is white with salt and does not stand quite straight.
    add(shapes.column(0, 0.86), salt, x + 1.1, y - 12, z + 0.7, 31, 15, 31);
    add(shapes.column(0, 0.9), salt, x + 0.5, y + 3, z + 0.2, 26, 11, 26);
    add(shapes.column(0, 0.93), mat.stone, x, y + 13.6, z, 23, 26, 23);
    add(shapes.column(0), mat.trim, x + 0.3, y + 13.2, z + 0.1, 24, 0.9, 24);
    const T = tower(x - 0.5, z - 0.4, 10.4, y + 39, 11, { top: 'crown', foot: 1, batter: 1 });
    tower(x + 3, z + 2, 4.4, T, 11, { top: 'cone', foot: 1, batter: 1, pitch: 2.4 });
    for (let h = 5; h < 38; h += 7) for (let k = 0; k < 7; k++) if (dice(k, h) > 0.42) {
      const b = k * 0.898 + h;
      const r = h < 13 ? 12.4 : 11.1;
      slit(x + Math.sin(b) * r, y + h, z + Math.cos(b) * r, b, 1, 3);
    }
    // A fire for those at sea.
    add(shapes.column(8, 1.25), mat.metal, x - 5, T + 0.4, z - 3, 3.4, 1.6, 3.4);
    stage.flames.push([x - 5, T + 1.8, z - 3, 1.5]);
    flag(x - 10.8, y + 34, z, W, 5, 15);
    add(shapes.arch(0.28, 0.4, 0.7, true), mat.trim, x - 13.2, y, z + 5, 7, 8, 3, { ry: W + 0.35 });
    add(kit.box, mat.timber, x - 13.6, y, z + 5, 3.6, 5, 2.6, { ry: W + 0.35 });
  }

  // ---------- Bridges of rope ----------
  const span = (from, to, sag, n, wide) => {
    swings.push(ropeBridge(THREE, kit, painted, from, to, { sag, seed: n, wide }));
    const ry = -Math.atan2(to[2] - from[2], to[0] - from[0]);
    for (const [x, y, z] of [from, to]) for (const s of [-1, 1]) {
      const [px, pz] = beside(x, z, ry, 0, s * wide * 0.56);
      add(kit.cylinder, mat.timber, px, y - 1.4, pz, 0.5, 3.6, 0.5);
      add(kit.box, mat.dark, px, y - 1.2, pz, 1.1, 1.5, 1.1, { ry });
    }
  };
  span([484, 42.1, 33], [539, 41.1, 77], 5, 1, 3);
  span([567, 42.1, 8], [630, 40.1, 21], 5.5, 2, 2.8);
  span([654, 40.1, 21], [720, 39.2, 5], 6.5, 3, 2.8);
  span([617, 43, -100], [684, 35.2, -150], 7, 4, 2.2);

  // ---------- What has fallen already ----------
  {
    const { at: [x, z], top: y } = S.ruin;
    tower(x, z, 7, y, 19, { top: 'broken', foot: 12, lit: false });
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7;
      add(kit.box, mat.stone, x + Math.sin(a) * 6.6, y + 19, z + Math.cos(a) * 6.6, 3.6, 1 + 6 * dice(k, 4), 1.4, { ry: a });
    }
    // Two stumps of an arch that led from here to a rock that is gone.
    for (const [px, pz, a] of [[706, -168, 2.3], [406, -98, 0.4]]) {
      const h = ground(px, pz);
      add(kit.box, mat.stone, px, h - 6, pz, 6, 11, 9, { ry: a, rx: 0.08 });
      add(kit.box, mat.trim, ...[beside(px, pz, a, 0, 6)[0], h + 3.4, beside(px, pz, a, 0, 6)[1]], 6, 1.4, 7, { ry: a, rx: 0.16 });
    }
  }

  const gulls = [
    ravens(THREE, kit, [560, 34, 10], 60, 170, '#e4e6e4'),
    ravens(THREE, kit, [736, 78, 0], 22, 46, '#e4e6e4'),
    ravens(THREE, kit, [300, 26, 150], 26, 90, '#d9dcdb'),
  ];
  people.routes.push([[170, -30], [220, -34], [280, -30], [300, 0], [280, 28], [215, 38], [170, 30], [160, 0], [170, -30]]);
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 12,
    floor: (x, z) => {
      const { from, to, wide } = castle.bridge;
      return x > from[0] - 1 && x < to[0] + 1 && Math.abs(z) < wide / 2 + 2 ? from[2] + ((to[2] - from[2]) * (x - from[0])) / (to[0] - from[0]) + 0.05 : ground(x, z) + 0.04;
    },
    update(dt, camera, time) {
      for (const swing of swings) swing(time);
      for (const fly of gulls) fly(time);
    },
  });
}
