// Behind the city: the quarry its white stone comes from, windmills, farms and the fair field.
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { crane } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { sails, tent } from '../highgarden/parts.js';
import { gridOf } from '../whiteharbor/parts.js';
import { CLOTHS, LIVERY } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 317 } = {}) {
  const { palette: P, quarry, mills, farms } = layout;
  const stage = createStage(THREE, {
    id: 'gulltown-fields', terrain, quality, seed, course: 0.8, moss: 0.5,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8a192', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, hall, slit, people, trees } = stage;
  const { sea, up, place } = gridOf(layout);
  const block = kit.masonry({ color: '#eceae2', roughness: 0.8 }, { course: 3, weather: 0.25 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });

  // ---------- The quarry ----------
  {
    const [X, Z] = quarry.at;
    const F = quarry.floor;
    crane(stage, ...beside(X, Z, sea, -24, 4), up, F, 1.25);
    crane(stage, ...beside(X, Z, sea, 16, -14), up + 0.9, F, 1.1);
    // Cranes on the steps above lift what is cut there.
    quarry.steps.slice(0, 3).forEach(([[x, z], r, top], k) => {
      const a = up + [0.35, -0.5, 0.8][k];
      const [cx, cz] = beside(x, z, a, 0, r - 7);
      if (Math.abs(ground(cx, cz) - top) < 2) crane(stage, cx, cz, a + Math.PI, ground(cx, cz), 0.9);
    });
    // Blocks in stacks on the floor, rough ones along the walls.
    for (let i = 0; i < 90; i++) {
      const [a, r] = [dice(i, 1) * 6.283, 46 * Math.sqrt(dice(i, 2))];
      const [x, z] = [X + Math.sin(a) * r, Z + Math.cos(a) * r];
      const y = ground(x, z);
      if (Math.abs(y - F) > 0.8 || Math.abs((x - X) * Math.cos(sea) - (z - Z) * Math.sin(sea) - 12) < 6) continue;
      const [w, h, d] = [1.8 + dice(i, 3) * 2, 1.2 + dice(i, 4), 1.4 + dice(i, 5)];
      const ry = sea + 0.5 * dice(i, 6);
      const high = dice(i, 7) < 0.3 ? 3 : dice(i, 7) < 0.6 ? 2 : 1;
      for (let k = 0; k < high; k++) add(kit.box, block, x, y + k * h - 0.1, z, w, h - 0.04, d, { ry: ry + 0.06 * k });
    }
    // Ladders and scaffolds against the white walls.
    for (let k = 0; k < 9; k++) {
      const a = up - 1.5 + k * 0.38;
      const [x, z] = beside(X, Z, a, 0, 54);
      const [y, y2] = [F, ground(...beside(X, Z, a, 0, 60))];
      if (y2 - y < 3) continue;
      const high = y2 - y + 1.4;
      for (const u of [-0.42, 0.42]) add(kit.box, mat.timber, ...[beside(x, z, a, u, -1.4)[0], y - 0.2, beside(x, z, a, u, -1.4)[1]], 0.14, high * 1.04, 0.14, { ry: a, rx: 0.24 });
      for (let h = 0.5; h < high; h += 0.5) add(kit.box, mat.timber, ...[beside(x, z, a, 0, -1.4 + h * 0.245)[0], y + h, beside(x, z, a, 0, -1.4 + h * 0.245)[1]], 0.9, 0.08, 0.1, { ry: a, shadow: false });
      people.standing.push({ x: beside(x, z, a, 2, -4)[0], z: beside(x, z, a, 2, -4)[1], y: F, yaw: a });
    }
    hall(...beside(X, Z, sea, 34, 12), sea - 1.571, 13, 7, 4, { y: F, rise: 4.6, bays: 2, cap: mat.wood });
    for (let k = 0; k < 4; k++) people.carts.push({ x: beside(X, Z, sea, 9 + k * 4, 18 - k * 9)[0], z: beside(X, Z, sea, 9 + k * 4, 18 - k * 9)[1], ry: sea + 0.4 * k });
    people.routes.push([place(-566, 376), place(-560, 384), place(-500, 350), place(-452, 308), place(-410, 300)]);
  }

  // ---------- Windmills ----------
  const wheel = sails(THREE, kit);
  const turning = mills.map(([x, z, deg], i) => {
    const y = ground(x, z);
    const a = (deg * Math.PI) / 180;
    add(shapes.column(0, 0.72), mat.stone, x, y - 3, z, 9.6, 18, 9.6);
    add(shapes.column(0), mat.dark, x, y - 3, z, 10.4, 4.2, 10.4);
    for (let k = 0; k < 4; k++) for (const h of [4, 9.5]) slit(x + Math.sin(a + k * 1.571) * (4.4 - h * 0.075), y + h, z + Math.cos(a + k * 1.571) * (4.4 - h * 0.075), a + k * 1.571, 0.9, 1.8);
    add(shapes.roof(0), mat.roof, x, y + 14.8, z, 8.4, 6, 8.4);
    add(kit.box, mat.timber, ...[beside(x, z, a, 0, 2.6)[0], y + 16, beside(x, z, a, 0, 2.6)[1]], 0.6, 0.6, 5.4, { ry: a });
    const m = kit.mesh(wheel, painted, beside(x, z, a, 0, 5.1)[0], y + 16.3, beside(x, z, a, 0, 5.1)[1]);
    m.scale.setScalar(11.5);
    m.rotation.order = 'YXZ';
    m.rotation.set(-0.06, a, i);
    hall(...beside(x, z, a, -16, -3), a, 13, 8, 4.2, { rise: 5.4, bays: 2, chimneys: 1 });
    stage.crates(...beside(x, z, a, 7, 4), 6);
    return { m, x, z, speed: 0.44 + 0.12 * dice(i, 8) };
  });
  onRuin(THREE, kit, (inside) => turning.forEach((t) => inside(t.x, t.z) && (t.m.visible = false)));

  // ---------- Farms ----------
  farms.forEach(([x, z, deg], i) => {
    const a = (deg * Math.PI) / 180;
    if (ground(x, z) < 4) return;
    hall(x, z, a, 16 + 4 * dice(i, 1), 8, 4.4, { rise: 6, bays: 3 });
    hall(...beside(x, z, a, 17, -12), a + 1.571, 18, 9, 4.8, { rise: 6.6, bays: 3, chimneys: 0, cap: mat.wood });
    for (let k = 0; k < 4; k++) {
      const [hx, hz] = beside(x, z, a, -15 - (k % 2) * 5, -10 + Math.floor(k / 2) * 6);
      add(shapes.dome('pointed'), mat.plain, hx, ground(hx, hz) - 0.2, hz, 4, 4.2, 4, { color: k % 2 ? '#a8935c' : '#97834f' });
    }
    stage.woodpile(...beside(x, z, a, 5, -6), a, 5);
    for (let k = 0; k < 4; k++) trees.push({ x: beside(x, z, a, -14 + k * 11, 15 + 4 * random())[0], z: beside(x, z, a, -14 + k * 11, 15 + 4 * random())[1], kind: k % 2 ? TREE.orchard : TREE.maple, size: 0.75 });
    people.standing.push({ x: beside(x, z, a, 3, 8)[0], z: beside(x, z, a, 3, 8)[1], yaw: a });
    people.carts.push({ x: beside(x, z, a, 12, 9)[0], z: beside(x, z, a, 12, 9)[1], ry: a });
  });

  // ---------- Tents of traders by the road to the north ----------
  const tents = [['#4f86b4', '#efe9da'], ['#c4622a', '#f2e6cc'], ['#7f8a91', '#efe9da']].map(([a, b]) => tent(THREE, kit, a, b));
  for (let k = 0; k < 9; k++) {
    const [x, z] = place(-120 - (k % 3) * 15 - 4 * dice(k, 1), 770 + Math.floor(k / 3) * 17 + 4 * dice(k, 2));
    const size = 7 + 3 * dice(k, 3);
    add(tents[k % 3], painted, x, ground(x, z) - 0.1, z, size, size * 0.95, size, { ry: k });
    people.standing.push({ x: x + size * 0.7, z: z + 2, yaw: k });
    if (k % 3 === 0) stage.barrels(x - size * 0.6, z + 3, 5);
    if (k % 4 === 1) stage.brazier(...place(-112, 775 + k * 5), 0.9);
  }
  people.routes.push([place(40, 720), place(50, 780), place(-20, 900), place(20, 1030)]);
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 14,
    update(dt) {
      for (const t of turning) t.m.rotation.z += dt * t.speed;
    },
  });
}
