// Outside the gates of King's Landing: orchards in blossom, vines in rows, windmills, avenues along the great roads with
// milestones and wagons, camps of those who wait for the gates to open, a small sept by the Roseroad, hay and sheep.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { hedgeRow, sails, tent } from '../highgarden/parts.js';
import { surroundings } from './plan.js';

const rad = (deg) => (deg * Math.PI) / 180;

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 223 } = {}) {
  const { streets, orchards, vineyards, town } = surroundings(layout);
  const stage = createStage(THREE, { id: 'kings-landing-country', terrain, quality, seed, course: 0.6, moss: 1.2, colours: town.colours });
  const { kit, mat, shapes, random, add, beside, ground, people, trees } = stage;
  const roads = streets.map((s) => ({ ...s, edge: edgeOf({ line: s.line, width: s.width }).edge }));
  const clear = (x, z, by) => roads.every((r) => r.edge(x, z) < -by);
  const main = roads.filter((r) => r.kind === 'main');

  // ---------- Orchards and vines ----------
  orchards.forEach(([x, z, w, d, deg, blossom], n) => {
    const a = rad(deg);
    const [across, along] = [Math.floor(w / 9), Math.floor(d / 9)];
    for (let i = 0; i < across; i++) for (let k = 0; k < along; k++) {
      const [px, pz] = beside(x, z, a, (i + 0.5 - across / 2) * 9 + random.range(-0.5, 0.5), (k + 0.5 - along / 2) * 9 + random.range(-0.5, 0.5));
      if (!clear(px, pz, 4) || dice(i, k, n) < 0.05) continue;
      trees.push({ x: px, z: pz, kind: TREE.orchard, size: random.range(0.9, 1.3), ...(blossom && dice(i, k) < 0.9 && { color: blossom }) });
    }
    for (let k = 0; k < 3; k++) {
      const [px, pz] = beside(x, z, a, (dice(n, k) - 0.5) * w * 0.8, (Math.floor(dice(k, n) * along) - along / 2) * 9);
      people.standing.push({ x: px, z: pz, yaw: k * 2 });
      if (k) stage.barrels(px + 1.5, pz + 1, 3);
    }
    people.carts.push({ x: beside(x, z, a, w / 2 + 4, 0)[0], z: beside(x, z, a, w / 2 + 4, 0)[1], ry: a });
  });
  const [row, leafy] = [hedgeRow(THREE, kit), hedgeMaterial(kit)];
  vineyards.forEach(([x, z, w, d, deg], v) => {
    const a = rad(deg);
    const [gap, piece] = [4.6, 9];
    const n = Math.floor(w / piece);
    for (let r = 0; r * gap < d; r++) for (let k = 0; k < n; k++) {
      if (dice(r, k, v) < 0.04) continue;
      const [px, pz] = beside(x, z, a, (k + 0.5 - n / 2) * piece, (r + 0.5) * gap - d / 2);
      const slope = Math.atan2(ground(...beside(px, pz, a, piece / 2, 0)) - ground(...beside(px, pz, a, -piece / 2, 0)), piece);
      add(row, leafy, px, ground(px, pz) - 0.15, pz, piece + 0.2, 1.9, 0.9, { ry: a, rz: slope, color: ['#5f8a3a', '#6a9540', '#547d35'][(r + k) % 3] });
      const [qx, qz] = beside(px, pz, a, -piece / 2, 0);
      add(kit.box, mat.timber, qx, ground(qx, qz) - 0.2, qz, 0.16, 2.2, 0.16);
    }
    for (let k = 0; k < 5; k++) {
      const [px, pz] = beside(x, z, a, (dice(k, v) - 0.5) * w, (Math.floor((dice(v, k) * d) / gap) + 1) * gap - d / 2);
      people.standing.push({ x: px, z: pz, yaw: a + (k % 2 ? 0 : 3.1) });
    }
  });

  // ---------- Windmills on the higher fields ----------
  const wheel = sails(THREE, kit);
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const turning = [[-1230, -1500, 200], [-1770, -2010, 160], [2720, -1920, 215], [120, -1620, 190], [-2560, -190, 245], [3060, -80, 150], [560, -1890, 170]].map(([x, z, deg], i) => {
    const a = rad(deg);
    const y = ground(x, z);
    add(shapes.column(8, 0.7), mat.plain, x, y - 3, z, 10, 19, 10, { ry: a + Math.PI / 8, color: i % 2 ? '#d8cbb0' : '#cbbd9f' });
    add(shapes.column(8), mat.stone, x, y - 3, z, 11, 4.4, 11, { ry: a + Math.PI / 8 });
    for (let k = 0; k < 8; k += 2) for (const h of [4, 9.5]) stage.slit(x + Math.sin(a + k * 0.785) * (4.55 - h * 0.075), y + h, z + Math.cos(a + k * 0.785) * (4.55 - h * 0.075), a + k * 0.785, 0.9, 1.5);
    add(shapes.roof(8), mat.roof, x, y + 15.8, z, 8.6, 6, 8.6, { ry: a + Math.PI / 8 });
    const [bx, bz] = beside(x, z, a, 0, 2.6);
    add(kit.box, mat.timber, bx, y + 17, bz, 0.6, 0.6, 5.4, { ry: a });
    const [hx, hz] = beside(x, z, a, 0, 5.1);
    const m = kit.mesh(wheel, painted, hx, y + 17.3, hz);
    m.scale.setScalar(12.5);
    m.rotation.order = 'YXZ';
    m.rotation.set(-0.06, a, i);
    stage.crates(...beside(x, z, a, 7, 4), 6);
    stage.hall(...beside(x, z, a, -17, -3), a, 14, 8, 4.4, { rise: 5, bays: 2, chimneys: 1 });
    return { m, x, z, speed: 0.4 + 0.14 * dice(i, 8) };
  });
  onRuin(THREE, kit, (inside) => turning.forEach((t) => inside(t.x, t.z) && (t.m.visible = false)));

  // ---------- Along the great roads ----------
  const gates = layout.walls.gates.map((g) => g.pos);
  const farFromGate = (x, z, r) => gates.every(([gx, gz]) => Math.hypot(x - gx, z - gz) > r);
  for (const { id, line, width } of main) {
    let since = 0;
    let count = 0;
    for (let i = 1; i < line.length; i++) {
      const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
      const long = Math.hypot(bx - ax, bz - az);
      const a = Math.atan2(bx - ax, bz - az);
      for (let d = 0; d < long; d += 15, since += 15) {
        const [x, z] = [ax + ((bx - ax) * d) / long, az + ((bz - az) * d) / long];
        if (Math.abs(x) > 3440 || Math.abs(z) > 2940) continue;
        // Avenues for the first kilometre: who comes to the king rides in shade.
        const grand = { kingsroad: TREE.oak, roseroad: TREE.cypress, goldroad: TREE.beech, rosby_road: TREE.cypress }[id];
        if (grand !== undefined && since < 1050 && farFromGate(x, z, 95)) for (const s of [-1, 1]) {
          const [px, pz] = beside(x, z, a, s * (width / 2 + 5.5), 0);
          if (dice(px, pz) > 0.08 && clear(px, pz, 2)) trees.push({ x: px, z: pz, kind: grand, size: grand === TREE.cypress ? 1.05 : 0.95 + 0.2 * dice(pz, px) });
        }
        if (since % 390 === 0 && since > 0) {
          const [px, pz] = beside(x, z, a, width / 2 + 1.6, 0);
          add(kit.box, mat.trim, px, ground(px, pz) - 0.4, pz, 0.6, 1.7, 0.45, { ry: a + 1.57 });
          add(kit.cylinder, mat.trim, px, ground(px, pz) + 1.02, pz, 0.6, 0.45, 0.6, { ry: a + 1.57 });
        }
        if (since % 165 === 90) people.carts.push({ x: beside(x, z, a, (count++ % 2 ? 1 : -1) * width * 0.24, 0)[0], z: beside(x, z, a, (count % 2 ? -1 : 1) * width * 0.24, 0)[1], ry: a + (count % 2 ? Math.PI : 0) });
      }
    }
  }

  // ---------- Camps before the gates: wagons, tents and fires of those who came too late in the evening ----------
  const kinds = [['#d9cba8', '#b9a67e'], ['#c9b48a', '#8f3a2c'], ['#d6c9ab', '#4a6a7c'], ['#cdbd98', '#6d7a44']].map(([one, two]) => tent(THREE, kit, one, two));
  for (const [cx, cz, reach] of [[-1650, -1330, 52], [-2380, 940, 46], [2130, -1190, 44], [-2130, -540, 40], [540, -1290, 38]]) {
    for (let k = 0; k < 15; k++) {
      const [b, r] = [k * 2.399, reach * Math.sqrt((k + 0.6) / 15)];
      const [x, z] = [cx + Math.sin(b) * r, cz + Math.cos(b) * r];
      if (!clear(x, z, 6)) continue;
      if (k % 5 === 4) people.carts.push({ x, z, ry: b });
      else {
        const size = 4.2 + 2.4 * dice(k, cx);
        add(kinds[k % 4], painted, x, ground(x, z) - 0.1, z, size, size, size, { ry: b * 1.7 });
      }
      if (k % 3 === 0) people.standing.push({ x: x + 3.4, z: z + 1.5, yaw: b });
    }
    for (const [u, v] of [[0, 0], [reach * 0.55, reach * 0.3], [-reach * 0.5, reach * 0.35]]) {
      const [x, z] = [cx + u, cz + v];
      for (let k = 0; k < 7; k++) add(shapes.rock(k % 2), mat.stone, x + Math.sin(k * 0.9) * 1.3, ground(x, z), z + Math.cos(k * 0.9) * 1.3, 0.5, 0.4, 0.5);
      stage.flames.push([x, ground(x, z) + 0.2, z, 1.3]);
      stage.smoke(x, ground(x, z) + 1.6, z, { count: 6, rise: 26, size: [0.7, 8] });
      for (let k = 0; k < 4; k++) people.standing.push({ x: x + Math.sin(k * 1.6) * 2.6, z: z + Math.cos(k * 1.6) * 2.6, yaw: k * 1.6 + Math.PI });
    }
  }

  // ---------- A small sept with seven sides by the Roseroad ----------
  {
    const [x, z] = [-2760, 800];
    const y = ground(x, z);
    add(shapes.column(7), mat.dark, x, y - 2, z, 17, 2.7, 17);
    add(shapes.column(7), mat.trim, x, y + 0.4, z, 13, 8.4, 13);
    for (let k = 0; k < 7; k++) {
      const a = (k * Math.PI * 2) / 7;
      stage.tower(x + Math.sin(a) * 6.6, z + Math.cos(a) * 6.6, 0.8, y + 0.4, 10.4, { n: 7, top: 'cone', foot: 1, pitch: 2.6, lit: false });
    }
    add(shapes.roof(7), mat.roof, x, y + 8.8, z, 14.6, 9.5, 14.6);
    add(shapes.dome('pointed'), mat.metal, x, y + 17.8, z, 1.5, 2.6, 1.5, { color: '#d8b04a' });
    for (const k of [0, 1, 2, 3, 4]) trees.push({ x: x + Math.sin(k * 1.26 + 0.4) * 21, z: z + Math.cos(k * 1.26 + 0.4) * 21, kind: TREE.cypress, size: 0.95 });
    for (const k of [0, 1, 2]) people.standing.push({ x: x + k * 2 - 2, z: z + 11, yaw: Math.PI });
  }

  // ---------- Hay in the fields, sheep on the commons ----------
  const hay = [];
  for (let k = 0; k < 900 && hay.length < 130; k++) {
    const near = town.houses[k % town.houses.length].at;
    const [a, r] = [random() * 6.283, random.range(110, 420)];
    const [x, z] = [near[0] + Math.sin(a) * r, near[1] + Math.cos(a) * r];
    if (terrain.bare(x, z) > 0.2 || ground(x, z) < 5 || Math.abs(x) > 3400 || !clear(x, z, 14)) continue;
    const spot = {};
    terrain.paint(x, z, ground(x, z), Object.assign(spot, { r: 0, g: 0, b: 0, wood: 0, farm: 1, sand: 0, snow: 0, crag: 0 }));
    if (spot.wood > 0.2) continue;
    hay.push([x, z]);
    const size = random.range(2.4, 3.6);
    add(shapes.dome('pointed'), mat.plain, x, ground(x, z) - 0.15, z, size, size * 1.2, size, { color: random.pick(['#c2a55a', '#b3974e', '#cbb067']) });
  }
  for (const [cx, cz, r, n] of [[-1960, -1000, 55, 40], [2360, -640, 50, 36], [880, -1640, 48, 34], [-3080, 690, 50, 38], [3150, -760, 44, 26]]) for (let k = 0; k < n; k++) {
    const [a, d] = [dice(k, cx) * 6.283, r * Math.sqrt(dice(cz, k))];
    people.flock.push([cx + Math.sin(a) * d, cz + Math.cos(a) * d]);
  }

  // The great braziers before the doors of the sept burn day and night.
  const [sx, sz] = layout.landmarks.grand_sept.center;
  for (const side of [-1, 1]) stage.flames.push([sx + 73.5, ground(sx, sz) + 6, sz + side * 23.4, 2.3]);

  return stage.finish({
    perRoute: 0,
    update(dt, camera, time) {
      for (const { m, speed } of turning) m.rotation.z = -time * speed;
    },
  });
}
