// Behind the lion: the mines that made its lords rich, with adits, a winding wheel, smelters and heaps of rubble, and
// the farms along the road to the city.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { CLOTHS, LIVERY } from '../lannisport/parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 229 } = {}) {
  const { palette: P, mine } = layout;
  const stage = createStage(THREE, {
    id: 'casterlyrock-works', terrain, quality, seed, course: 0.8, moss: 0.2,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8906b', roof: P.roof, timber: P.timber, wood: '#80633f', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, hall, people, trees } = stage;
  const gold = kit.material({ color: P.gold, metalness: 0.7, roughness: 0.4 });
  const [X, Z] = mine.at;
  const Y = mine.top;
  const west = -Math.PI / 2;

  // Adits where the yard meets the rock: frames of oak, rails, carts full of ore.
  for (let k = 0; k < 3; k++) {
    const z = Z - 26 + k * 26;
    let x = X - 30;
    while (x > X - 150 && ground(x, z) < Y + 7) x -= 0.5;
    add(kit.box, mat.plain, x - 1.2, Y - 0.5, z, 5, 6.4, 5.6, { color: '#0b0907' });
    for (const s of [-1, 1]) add(kit.box, mat.timber, x + 1.8, Y - 1, z + s * 3.2, 0.9, 8, 0.9);
    add(kit.box, mat.timber, x + 1.8, Y + 6.4, z, 1.1, 1, 8.4);
    for (let d = 3; d < X + 26 - x; d += 3) add(kit.box, mat.timber, x + d, ground(x + d, z) + 0.02, z, 0.4, 0.2, 2.4);
    for (const s of [-1, 1]) add(kit.box, mat.metal, (x + X + 26) / 2, Y + 0.18, z + s * 0.75, X + 26 - x, 0.16, 0.14);
    for (const d of [9, 16, 30 + k * 6]) {
      add(kit.box, mat.wood, x + d, Y + 0.7, z, 2.6, 1.5, 1.7);
      for (const [u, v] of [[-0.8, -0.75], [0.8, -0.75], [-0.8, 0.75], [0.8, 0.75]]) add(kit.cylinder, mat.metal, x + d + u, Y + 0.55, z + v - 0.1, 0.7, 0.2, 0.7, { rx: Math.PI / 2 });
      for (let i = 0; i < 5; i++) add(shapes.rock(i), i % 3 ? mat.dark : gold, x + d + (dice(i, d) - 0.5) * 2, Y + 2.2, z + (dice(d, i) - 0.5) * 1.2, 0.8, 0.7, 0.8, { ry: i });
      people.standing.push({ x: x + d + 2, z: z + 2.4, y: Y, yaw: west });
    }
  }
  // The winding tower over the shaft.
  {
    const [x, z] = [X + 8, Z - 30];
    add(shapes.hoop(8), mat.stone, x, Y - 0.6, z, 9, 1.8, 9);
    add(kit.cylinder, mat.plain, x, Y - 0.5, z, 8, 0.8, 8, { color: '#0b0907', shadow: false });
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(kit.box, mat.timber, x + u * 3.4, Y - 1, z + v * 3.4, 0.8, 17, 0.8, { rz: u * 0.13, rx: -v * 0.13 });
    for (const h of [6, 12]) for (let k = 0; k < 4; k++) add(kit.box, mat.timber, x + Math.sin(k * 1.571) * (3.6 - h * 0.13), Y + h, z + Math.cos(k * 1.571) * (3.6 - h * 0.13), 6.4 - h * 0.2, 0.5, 0.5, { ry: k * 1.571 });
    add(shapes.hoop(0), mat.timber, x, Y + 15, z - 0.4, 6, 0.8, 6, { rx: Math.PI / 2 });
    add(kit.box, mat.timber, x, Y + 11.8, z, 5.6, 0.4, 0.4);
    kit.gable(mat.wood, { x, y: Y + 18, z, w: 6, d: 6, rise: 2.6, thick: 0.3 });
  }
  // Smelters with chimneys.
  for (let k = 0; k < 4; k++) {
    const [x, z] = [X + 32, Z - 22 + k * 17];
    hall(x, z, west, 13, 9, 5, { y: Y, rise: 5, bays: 2, chimneys: 0 });
    add(shapes.column(8, 0.72), mat.dark, x + 6.5, Y - 4, z, 4.4, 22, 4.4);
    stage.smoke(x + 6.5, Y + 18.5, z, { count: 14, shade: 0.4, size: [2.4, 22], rise: 46 });
    stage.brazier(x - 8, z + 5, 1.3, Y);
    stage.crates(x - 9, z - 4, 6);
  }
  hall(X + 2, Z + 30, 0, 30, 10, 6, { y: Y, rise: 7, bays: 5 });
  stage.tower(X - 18, Z + 34, 5, Y, 20, { n: 8, top: 'both', foot: 10, pitch: 2 });
  for (let k = 0; k < 40; k++) {
    // Rubble tipped down the bank.
    const a = 0.2 + 1.9 * dice(k, 1);
    const r = 52 + 40 * dice(k, 2);
    const [x, z] = [X + Math.sin(a) * r, Z + Math.cos(a) * r * 0.9 - 6];
    const s = 1.5 + 4 * dice(k, 3) ** 2;
    add(shapes.rock(k % 3), mat.dark, x, ground(x, z) - s * 0.2, z, s, s * 0.7, s, { ry: k });
  }
  people.carts.push({ x: X + 4, z: Z + 14, ry: 0.4 }, { x: X + 14, z: Z - 8, ry: 2 });
  people.routes.push([[X - 24, Z - 24], [X + 18, Z - 20], [X + 18, Z + 20], [X - 20, Z + 22]], [[X + 10, Z + 44], [292, -180], [330, 20]]);

  // ---------- Farms ----------
  for (const [x, z, a] of [[420, 420, 0.4], [520, 120, 2], [430, -120, 1.2], [600, 520, -0.5], [560, 800, 0.9], [330, 880, 2.4], [180, 900, 0.2], [660, -260, 1.9]]) {
    hall(x, z, a, 18, 8.6, 4.6, { rise: 4.4, bays: 3 });
    const [bx, bz] = beside(x, z, a, 18, -12);
    hall(bx, bz, a + 1.571, 18, 9, 4.8, { rise: 4.6, bays: 3, chimneys: 0 });
    for (let k = 0; k < 4; k++) {
      const [hx, hz] = beside(x, z, a, -16 - (k % 2) * 5, -9 + Math.floor(k / 2) * 6);
      add(shapes.dome('pointed'), mat.plain, hx, ground(hx, hz) - 0.2, hz, 4, 4, 4, { color: k % 2 ? '#b89a52' : '#a5883f' });
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const [tx, tz] = beside(x, z, a, -14 + i * 9, 18 + j * 9);
      trees.push({ x: tx, z: tz, kind: TREE.orchard, size: random.range(0.6, 0.8) });
    }
    for (let k = 0; k < 3; k++) trees.push({ x: beside(x, z, a, 14, 12 + k * 7)[0], z: beside(x, z, a, 14, 12 + k * 7)[1], kind: TREE.cypress, size: 0.7 });
    stage.woodpile(...beside(x, z, a, 6, -6), a, 5);
    people.standing.push({ x: beside(x, z, a, 3, 8)[0], z: beside(x, z, a, 3, 8)[1], yaw: a });
    people.carts.push({ x: beside(x, z, a, 11, 8)[0], z: beside(x, z, a, 11, 8)[1], ry: a });
  }
  people.routes.push([[-26, 760], [20, 860], [52, 960], [60, 1040]], [[60, 1040], [48, 958], [16, 862], [-30, 764]]);
  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 14 });
}
