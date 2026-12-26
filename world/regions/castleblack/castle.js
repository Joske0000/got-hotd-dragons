// The castle that has no walls: its back is the Wall, towards the south it lies open. Stone towers of many ages, some
// of them crumbling, timber halls round a muddy yard, stables, forge and bath house, and the graves to the east.
import { createStage } from '../../builder/stage.js';
import { dice } from '../../builder/maths.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, LIVERY, beam, gallery, lodge, rad, stageOf } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 31 } = {}) {
  const Y = layout.wall.foot;
  const stage = createStage(THREE, stageOf(layout.palette, 'castleblack-castle', terrain, quality, seed));
  const { kit, mat, shapes, random, add, beside, ground, near, people, passages, trees, tower, hall, bridge } = stage;

  // ---------- Round the yard ----------
  // Common hall in the west, armoury and forge in the east, galleries before both; the south side has the old gate.
  lodge(stage, -62, -104, rad(90), 40, 15, 10.5, { y: Y, chimneys: 2, rise: 9 });
  gallery(stage, -54.3, -104, rad(90), 40, { y: Y, stair: 1 });
  lodge(stage, 66, -100, rad(-90), 34, 13, 9.5, { y: Y, chimneys: 2 });
  gallery(stage, 59.3, -106, rad(-90), 22, { y: Y, stair: -1 });
  lodge(stage, -34, -42, rad(180), 32, 11, 8.6, { y: Y });
  gallery(stage, -34, -47.7, rad(180), 32, { y: Y });
  lodge(stage, 38, -40, rad(180), 26, 11, 8, { y: Y });
  gallery(stage, 38, -45.7, rad(180), 26, { y: Y });
  // A gate of tree trunks where the kingsroad enters the yard; it keeps nobody out, only the wind.
  for (const s of [-1, 1]) {
    add(kit.cylinder, mat.timber, 3 + s * 7.6, Y - 1, -40, 1.1, 14.4, 1.1);
    beam(stage, [3 + s * 7.6, Y + 9, -40], [3 + s * 4.4, Y + 12.2, -40], 0.5);
    for (let k = 0; k < 7; k++) add(kit.cylinder, mat.timber, 3 + s * (9 + k * 0.95), Y - 1, -40 + 0.2 * dice(k, s), 0.95, 6.4 + 1.6 * dice(k, s + 3), 0.95);
    add(kit.box, mat.timber, 3 + s * 7.1, Y, -36.6, 0.35, 5.4, 6.2);
    stage.brazier(3 + s * 9, -33, 1.2, Y);
    for (const v of [-31, -44]) people.standing.push({ x: 3 + s * 5.8, z: v, yaw: 0, guard: true });
  }
  add(kit.box, mat.timber, 3, Y + 12.2, -40, 18.6, 0.8, 0.9);
  passages.push({ x: 3, z: -40, a: 0, w: 6.4, d: 5.4, floor: Y, ceiling: Y + 11.6 });
  kit.gable(mat.roof, { x: 3, y: Y + 13, z: -40, w: 19, d: 4, rise: 1.8, thick: 0.3 });

  // The forge: open to the yard, with its fire and an anvil.
  {
    const [x, z] = [58, -76];
    add(kit.box, mat.dark, x + 5, Y - 1, z, 1, 5, 11);
    for (const v of [-5, 0, 5]) add(kit.box, mat.timber, x - 3.6, Y - 1, z + v, 0.4, 5, 0.4);
    kit.gable(mat.roof, { x: x + 0.6, y: Y + 4, z, w: 12, d: 11, rise: 3, ry: Math.PI / 2, thick: 0.3 });
    add(kit.box, mat.stone, x + 3, Y - 0.5, z - 2, 2.6, 1.7, 3);
    add(kit.box, mat.embers, x + 3, Y + 1.15, z - 2, 1.8, 0.2, 2.2, { shadow: false });
    add(kit.box, mat.stone, x + 3.6, Y + 2.8, z - 2, 2.2, 7, 2.2);
    stage.flames.push([x + 2.8, Y + 1.4, z - 2, 0.7]);
    stage.smoke(x + 3.6, Y + 10.4, z - 2, { thick: 0.6 });
    add(kit.cylinder, mat.timber, x - 0.4, Y - 0.2, z + 1.4, 0.9, 0.9, 0.9);
    add(kit.box, mat.metal, x - 0.4, Y + 0.7, z + 1.4, 1.1, 0.35, 0.36);
    people.standing.push({ x: x - 0.4, z: z + 2.6, yaw: Math.PI }, { x: x + 0.9, z: z - 1.2, yaw: 1.2 });
  }

  // ---------- Towers ----------
  // King's Tower for guests who never come, with the maester's keep and the ravens behind it.
  tower(104, -74, 9, Y, 31, { top: 'crown', foot: 6 });
  lodge(stage, 128, -112, rad(-60), 20, 12, 8, { y: Y });
  tower(140, -92, 5, Y, 21, { n: 6, top: 'cone', pitch: 1.6, foot: 5 });
  for (let k = 0; k < 6; k++) add(kit.box, mat.glass, 140 + Math.sin(k * 1.047) * 4.6, Y + 15.5, -92 + Math.cos(k * 1.047) * 4.6, 1.2, 1.4, 0.4, { ry: k * 1.047, shadow: false });
  // The Lord Commander's Tower stands square at the end of the yard's east side.
  tower(98, -24, 8.4, Y, 30, { n: 4, a: 0, top: 'both', pitch: 1.5, foot: 6 });
  bridge([51, Y + 7.6, -38], [90, Y + 9, -26], { roofed: true, wide: 3, material: mat.timber, thick: 0.4 });
  // The Tower of Guards watches the foot of the stair.
  tower(-134, -128, 8, Y, 27, { n: 4, a: rad(8), top: 'crown', foot: 6 });
  lodge(stage, -128, -96, rad(82), 26, 10, 7.4, { y: Y });
  // The Silent Tower, half forgotten.
  tower(-122, -30, 6.4, Y, 30, { top: 'cone', pitch: 1.7, foot: 6 });

  // The Lance: the tallest and the thinnest, and it crumbles.
  const LANCE = [-52, 38];
  {
    const [x, z] = LANCE;
    add(shapes.column(8, 0.62), mat.dark, x, Y - 5, z, 17, 17, 17);
    const top = tower(x, z, 5, Y, 73, { n: 8, top: 'broken', foot: 5, bands: 14 });
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7;
      const h = 1 + 6.5 * Math.max(0, Math.sin(a * 0.5 + 0.4)) * (0.6 + 0.5 * dice(k, 3));
      add(kit.box, mat.stone, x + Math.sin(a) * 4.2, top - 0.6, z + Math.cos(a) * 4.2, 3, h, 1.3, { ry: a });
    }
    add(shapes.column(8, 0.9), mat.dark, x, top - 0.3, z, 7, 0.5, 7);
    for (let k = 0; k < 16; k++) {
      const [a, d] = [dice(k, 8) * 6.28, 9 + 9 * dice(k, 9)];
      const s = 0.8 + 2 * dice(k, 10);
      add(shapes.rock(k), mat.stone, x + Math.sin(a) * d, Y - 0.4 * s, z + Math.cos(a) * d, s, s * 0.8, s, { ry: k });
    }
  }
  // Hardin's Tower leans, and its battlements have fallen on one side.
  {
    const [x, z, lean, high, r] = [66, 34, 0.085, 33, 7];
    const at = (h, a, d) => [x + Math.sin(a) * d - Math.sin(lean) * h, Y + Math.cos(lean) * h + Math.sin(a) * Math.sin(lean) * d, z + Math.cos(a) * d];
    add(shapes.column(0, 0.72), mat.dark, x, Y - 5, z, r * 3, 12, r * 3);
    add(shapes.column(0), mat.stone, ...at(-4, 0, 0), r * 2, high + 4, r * 2, { rz: lean });
    for (const h of [9, 18, 27]) add(shapes.column(0), mat.trim, ...at(h, 0, 0), r * 2.06, 0.5, r * 2.06, { rz: lean });
    for (let k = 0; k < 20; k++) for (const h of [6, 13, 21]) if (k % 5 === (h % 3) && dice(k, h) < 0.75) stage.slit(...at(h, (k / 20) * 6.283, r * 0.99), (k / 20) * 6.283, 0.9, 2.6);
    add(shapes.column(0), mat.dark, ...at(high, 0, 0), r * 2.24, 1.4, r * 2.24, { rz: lean });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283;
      if (k > 9 && k < 14) continue;
      add(kit.box, mat.stone, ...at(high + 1.2, a, r * 1.04), 2.4, k % 2 ? 1.2 : 2.6 - (k === 9 || k === 14 ? 1 : 0), 0.9, { ry: a, rz: lean });
    }
    for (let k = 0; k < 12; k++) add(shapes.rock(k), mat.stone, x - 12 - 5 * dice(k, 1), Y - 0.4, z - 6 + 12 * dice(k, 2), 1 + 1.7 * dice(k, 3), 1.3, 1.2 + dice(k, 4), { ry: k });
    // Props that were meant to help.
    for (const v of [-4, 0, 4]) beam(stage, [x - 17, Y - 0.6, z + v], [x - 9.2, Y + 13, z + v * 0.6], 0.7);
  }

  // ---------- Halls and sheds further out ----------
  hall(-104, 6, rad(70), 46, 15, 11, { y: Y, rise: 11, bays: 7, tall: true, chimneys: 2, foot: 5 }); // Shieldhall
  // Shields of those who came with a name, faded.
  for (let k = 0; k < 7; k++) {
    if (k === 3) continue;
    const [sx, sz] = beside(-104, 6, rad(70), (k - 3) * 6.57 + 3.28, 8.6);
    add(shapes.column(6), kit.clay({ color: ['#6d3a34', '#3e4e66', '#6d6440', '#3f5a48', '#5b5b60', '#5a4460', '#75573c'][k] }), sx, Y + 6.4, sz, 1.8, 0.24, 1.5, { ry: rad(70), rx: Math.PI / 2 });
  }
  lodge(stage, -140, 46, rad(35), 44, 12, 7.6, { y: Y, chimneys: 2 }); // Flint Barracks
  lodge(stage, 24, 74, rad(-84), 40, 10, 6, { y: Y, chimneys: 0, lit: 0.1 }); // stables
  for (let k = 0; k < 9; k++) near.add(17, Y, 56 + k * 4.2, (put) => {
    put('box', { x: 18.6 - k * 0.4, y: Y, z: 57 + k * 4.2, sx: 0.12, sy: 1.5, sz: 3.2, ry: 0.1, color: '#5d4a38' });
  });
  lodge(stage, 122, 22, rad(-30), 22, 11, 7, { y: Y }); // store
  lodge(stage, 150, -8, rad(-80), 18, 10, 8, { y: Y, chimneys: 0, lit: 0.05 }); // granary
  lodge(stage, 168, -62, rad(-70), 24, 11, 6.4, { y: Y, chimneys: 2 }); // bath house
  for (const v of [-6, 0, 6]) stage.smoke(...[beside(168, -62, rad(-70), v, 0)[0], Y + 12.5, beside(168, -62, rad(-70), v, 0)[1]], { shade: 0.95, thick: 0.5, rise: 18, size: [2.4, 12] });
  // Smaller houses crowd between them: storehouses, workshops, quarters of builders and stewards.
  for (const [x, z, deg, w, d, h, smoking] of [
    [-92, -66, 100, 17, 9, 6.2, 1], [-20, -8, 95, 25, 10, 7.6, 1], [36, -4, -86, 24, 10, 7, 1], [-70, -16, 172, 17, 8.5, 5.6, 1], [-17, 34, 92, 26, 9, 6, 1], [52, 72, -80, 24, 9, 5.6, 0],
    [-92, 66, 15, 22, 10, 6.6, 1], [-162, -52, 78, 21, 9, 5.8, 1], [-168, -14, 100, 18, 8, 5, 0], [-14, 84, 100, 22, 9, 5.6, 1], [84, 92, -40, 20, 9, 5.6, 1], [152, 40, -110, 18, 9, 5.4, 1], [80, -4, -100, 13, 8, 5.4, 0],
    [176, -100, -30, 17, 9, 5.6, 1], [128, -44, -90, 15, 8, 5.2, 0], [-170, -100, 60, 17, 8.5, 5.4, 0], [-128, 84, 40, 18, 8, 5, 0], [-46, 74, 80, 16, 8, 5.2, 1],
  ]) lodge(stage, x, z, rad(deg), w, d, h, { y: Y, chimneys: smoking, lit: smoking ? 0.5 : 0.1 });
  // Covered ways on trestles, for the months when the snow lies as high as the doors.
  const way = (from, to) => {
    bridge(from, to, { roofed: true, wide: 2.8, material: mat.timber, thick: 0.35 });
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const n = Math.max(1, Math.round(long / 9));
    const a = Math.atan2(to[0] - from[0], to[2] - from[2]);
    for (let k = 1; k < n; k++) {
      const q = from.map((v, i) => v + ((to[i] - v) * k) / n);
      for (const s of [-1, 1]) beam(stage, [...[beside(q[0], q[2], a, s * 2.2, 0)[0], Y - 0.5, beside(q[0], q[2], a, s * 2.2, 0)[1]]], [beside(q[0], q[2], a, s * 1.1, 0)[0], q[1] - 0.3, beside(q[0], q[2], a, s * 1.1, 0)[1]], 0.36);
      beam(stage, [beside(q[0], q[2], a, -1.8, 0)[0], Y + (q[1] - Y) * 0.5, beside(q[0], q[2], a, -1.8, 0)[1]], [beside(q[0], q[2], a, 1.8, 0)[0], Y + (q[1] - Y) * 0.5, beside(q[0], q[2], a, 1.8, 0)[1]], 0.26);
    }
  };
  way([-69, Y + 6.4, -118], [-127, Y + 8, -126]);
  way([-46, Y + 5.4, -36], [-51, Y + 9, 33]);
  way([105, Y + 9.4, -33], [104, Y + 10, -65]);
  way([72, Y + 6, -92], [96, Y + 8, -78]);
  way([112, Y + 9, -78], [136, Y + 9.6, -89]);
  // Fences, sledges and lean-tos.
  for (const [x, z, a, long] of [[-60, 128, 0.3, 40], [44, 108, -0.2, 34], [-176, 20, 1.4, 44], [190, -30, 1.7, 40]]) {
    for (let k = 0; k <= long / 3; k++) {
      const [px, pz] = beside(x, z, a, k * 3 - long / 2, 0);
      add(kit.box, mat.timber, px, ground(px, pz) - 0.4, pz, 0.24, 2 + 0.3 * dice(k, x), 0.24, { ry: a, rz: 0.08 * (dice(k, z) - 0.5) });
      if (k) for (const h of [0.6, 1.2]) {
        const [qx, qz] = beside(x, z, a, k * 3 - long / 2 - 3, 0);
        beam(stage, [qx, ground(qx, qz) + h, qz], [px, ground(px, pz) + h, pz], 0.12);
      }
    }
  }

  // A sept with seven sides, for the few who keep the Seven.
  add(shapes.column(7), mat.dark, 104, Y - 2, 60, 14.6, 3, 14.6);
  add(shapes.column(7), mat.wood, 104, Y + 1, 60, 13.4, 7, 13.4);
  add(shapes.roof(7), mat.roof, 104, Y + 7.6, 60, 18, 8, 18);
  add(kit.cylinder, mat.metal, 104, Y + 15.2, 60, 0.18, 2.6, 0.18);
  for (let k = 0; k < 7; k++) stage.slit(104 + Math.sin((k + 0.5) * 0.8976) * 6.1, Y + 3, 60 + Math.cos((k + 0.5) * 0.8976) * 6.1, (k + 0.5) * 0.8976, 0.9, 3);
  // What fell down and was never put up again.
  for (const [x, z, a, w, d] of [[-196, -70, 0.3, 22, 12], [196, 40, -0.5, 18, 12], [-60, 104, 0.8, 16, 11]]) {
    for (const [u, v, l, t] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) {
      const n = Math.round(l / 2.2);
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) / n - 0.5) * l;
        const [px, pz] = beside(x, z, a, t ? u : s, t ? s : v);
        add(kit.box, mat.dark, px, ground(px, pz) - 1, pz, t ? 1.1 : 2.3, 1.4 + 4.5 * dice(px, pz) ** 2, t ? 2.3 : 1.1, { ry: a });
      }
    }
    for (let k = 0; k < 4; k++) beam(stage, [...[beside(x, z, a, (k - 1.5) * 4, -d / 2)[0], ground(x, z) - 0.3, beside(x, z, a, (k - 1.5) * 4, -d / 2)[1]]], [beside(x, z, a, (k - 1.5) * 4 + 1, 0)[0], ground(x, z) + 3.5 * dice(k, x) + 0.4, beside(x, z, a, (k - 1.5) * 4 + 1, 0)[1]], 0.36);
  }

  // ---------- The yard and its work ----------
  stage.well(-30, -78, Y);
  near.add(24, Y, -84, (put, r) => {
    // Straw men and targets for the recruits.
    for (let k = 0; k < 6; k++) {
      const [x, z] = [16 + (k % 3) * 5.4, -90 + Math.floor(k / 3) * 7];
      put('bar', { x, y: Y - 0.3, z, sx: 0.14, sy: 2.1, sz: 0.14 });
      put('bar', { x: x - 0.7, y: Y + 1.35, z, sx: 0.1, sy: 1.4, sz: 0.1, rz: -Math.PI / 2 });
      put('tun', { x, y: Y + 0.8, z, sx: 0.5, sy: 0.85, sz: 0.42, color: '#a08a5c' });
      put('tun', { x, y: Y + 1.7, z, sx: 0.3, sy: 0.34, sz: 0.3, color: '#94805a' });
    }
    for (let k = 0; k < 3; k++) {
      const z = -118 + k * 5;
      put('tun', { x: 44, y: Y + 1.5, z, sx: 1.7, sy: 0.4, sz: 1.7, rz: Math.PI / 2, color: '#b39d6c' });
      put('tun', { x: 43.55, y: Y + 1.5, z, sx: 0.55, sy: 0.1, sz: 0.55, rz: Math.PI / 2, color: '#7a2a22' });
      for (const s of [-0.7, 0.7]) put('bar', { x: 44.4, y: Y - 0.3, z: z + s, sx: 0.12, sy: 2.6, sz: 0.12, rz: 0.2 });
    }
    // Racks with spears and swords along the armoury.
    for (let k = 0; k < 22; k++) put('bar', { x: 54.4 + r.range(-0.1, 0.1), y: Y, z: -114 + k * 0.42, sx: 0.05, sy: 2.4, sz: 0.05, rz: 0.12 });
  });
  for (const [x, z, n] of [[-46, -88, 6], [48, -62, 5], [-48, -126, 4], [20, 26, 5], [-8, -148, 6], [136, 8, 6], [-8, 16, 6], [52, -14, 5], [-100, -44, 6], [-70, 60, 4], [72, 78, 5], [120, -70, 4], [-150, -76, 5]]) stage.barrels(x, z, n);
  for (const [x, z, n] of [[-44, -122, 6], [50, -124, 5], [30, 32, 6], [12, -146, 5], [142, 14, 6], [-32, 14, 6], [-80, -44, 5], [60, 6, 6], [-108, 50, 5], [92, 40, 4], [118, -20, 5]]) stage.crates(x, z, n);
  for (const [x, z, a, l] of [[-48, -76, Math.PI / 2, 5], [54, -56, Math.PI / 2, 4], [-112, -84, 0.3, 6], [-20, -34, 0, 7], [150, -48, 0.4, 7], [-150, 62, 0.6, 5]]) stage.woodpile(x, z, a, l);
  for (const [x, z] of [[-38, -138], [44, -138], [-14, -56], [20, -56], [14, 12], [-90, -60], [110, -46], [6, 24], [-4, 58], [-84, -34], [84, 12], [134, -66], [-114, -66], [36, 26]]) stage.brazier(x, z, 1.25, Y);
  for (let k = 0; k < 12; k++) people.standing.push({ x: 15 + (k % 4) * 4.4 + random(), z: -92.5 + Math.floor(k / 4) * 6.2, yaw: k % 2 ? Math.PI : 0.4 });
  for (let k = 0; k < 14; k++) people.standing.push({ x: random.range(-44, 44), z: random.range(-140, -60) });
  for (let k = 0; k < 26; k++) people.standing.push({ x: random.range(-110, 130), z: random.range(-30, 60) });
  people.routes.push([[8, 12], [0, 60], [8, 120], [2, 200]], [[4, 0], [50, 20], [90, 14], [118, -10], [130, -60]], [[4, 10], [-34, 22], [-74, 44], [-120, 30]], [[-40, -140], [-20, -100], [2, -60], [6, 10], [14, 80]], [[50, -130], [20, -110], [-30, -90], [-46, -70]], [[4, 0], [80, -6], [140, -18]], [[4, 0], [-60, -10], [-120, -44], [-116, -108], [-104, -146]]);
  people.carts.push({ x: 24, z: 10, ry: 0.4 }, { x: -24, z: -132, ry: 1.8 }, { x: 12, z: 118, ry: 0.1 });

  // ---------- Graves, and beyond the Wall the white trees ----------
  near.add(252, Y, -14, (put, r) => {
    for (let k = 0; k < 46; k++) {
      const [x, z] = [226 + (k % 8) * 7 + r.range(-1, 1), -40 + Math.floor(k / 8) * 9.5 + r.range(-1.4, 1.4)];
      const y = ground(x, z);
      put('stone', { x, y: y - 0.1, z, sx: 1.5, sy: 0.8, sz: 2.7, ry: r.range(-0.15, 0.15) });
      put('stone', { x, y: y + 0.6, z: z - 1.5, sx: 0.8, sy: 1.6 + r.range(0, 0.7), sz: 0.34, ry: r.range(-0.2, 0.2) });
    }
  });
  const grows = [[-228, -548, 0.3], [-246, -560, 1], [-212, -566, -0.6]].map(([x, z, yaw], k) =>
    plantWeirwood(THREE, stage, { x, z, yaw, size: 1 - k * 0.12, mood: 'sad', seed: 5 + k * 3, snow: 0.6, fallen: 160 })
  );
  for (let k = 0; k < 90; k++) {
    const [a, d] = [dice(k, 21) * 6.283, 26 + 62 * dice(k, 22)];
    const [x, z] = [-228 + Math.sin(a) * d, -556 + Math.cos(a) * d * 0.7];
    if (Math.abs(z) < 612 && z < -505) trees.push({ x, z, kind: dice(k, 23) < 0.85 ? TREE.fir : TREE.snag, size: 0.9 + 0.8 * dice(k, 24) });
  }
  for (const [x, z] of [[-172, 100], [-190, 20], [-216, -20], [170, 90], [206, 4], [186, -110], [214, -86], [-206, -112], [70, 130], [-24, 150], [120, 120], [-110, 140]]) {
    for (let k = 0; k < 4; k++) trees.push({ x: x + 16 * (dice(x, k) - 0.5), z: z + 16 * (dice(z, k) - 0.5), kind: dice(k, x) < 0.8 ? TREE.fir : TREE.birch, size: 0.7 + 0.7 * dice(x + k, z) });
  }

  const flock = ravens(THREE, kit, [140, Y + 34, -92], 26, 40);
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 9, treeSnow: 0.8,
    grow: (forest) => grows.forEach((grow) => grow(forest)),
    update: (dt, camera, time) => flock(time),
  });
}
