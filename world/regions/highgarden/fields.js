// Outside the walls: rose fields and vineyards, windmills, a tourney ground with tents and lists, the long bridge over
// the river and the boats on it.
import { hedgeMaterial } from '../../../kings-landing/shared/plants.js';
import { createFleet } from '../../builder/boats.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { CLOTHS } from './castle.js';
import { blossoms, hedgeRow, rose, ROSES, sails, softly, tent } from './parts.js';
import { onRuin } from '../../../kings-landing/shared/ruin.js';

const STRIPES = [['#f3ead2', '#3f8a45'], ['#f0c043', '#3d7a43'], ['#b5362f', '#f1e6cc'], ['#3f6a9c', '#ece3cd'], ['#6d3f7a', '#e8c55a'], ['#e9dcc0', '#d97a2e']];

// From high up a field is as much blossom as leaf.
const LEAVES = { gold: ['#a3922c', '#8f8a30'], red: ['#8a4433', '#7a4a34'], white: ['#a3ab86', '#93a077'] };

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 47 } = {}) {
  const { palette: P, fields, mills, tourney, bridge } = layout;
  const stage = createStage(THREE, {
    id: 'highgarden-fields', terrain, quality, seed, course: 0.75,
    colours: { stone: '#e6dcc6', dark: '#b7ad98', trim: P.trim, paving: '#bfb296', roof: '#b9764f', timber: '#6b513a', wood: '#9a7d58', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, near } = stage;
  const ground = terrain.getHeight;
  const [row, leafy] = [hedgeRow(THREE, kit), hedgeMaterial(kit)];
  const { spray } = blossoms(THREE, kit);
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });

  // ---------- Fields in rows ----------
  for (const { at: [x, z], size: [w, d], turn_deg, kind } of fields) {
    const a = (turn_deg * Math.PI) / 180;
    const vine = kind === 'vine';
    const [gap, piece] = vine ? [5, 10] : [4.2, 8];
    const n = Math.floor(w / piece);
    for (let r = 0; r * gap < d; r++) for (let k = 0; k < n; k++) {
      const [px, pz] = beside(x, z, a, (k + 0.5 - n / 2) * piece, (r + 0.5) * gap - d / 2);
      const slope = Math.atan2(ground(...beside(px, pz, a, piece / 2, 0)) - ground(...beside(px, pz, a, -piece / 2, 0)), piece);
      const y = ground(px, pz);
      add(row, leafy, px, y - 0.15, pz, piece + 0.2, vine ? 1.9 : 1.1, vine ? 0.9 : 1.5, { ry: a, rz: slope, color: vine ? ['#5f8a3a', '#6a9540', '#547d35'][(r + k) % 3] : LEAVES[kind][(r + k) % 2], shadow: vine });
      for (const o of [-piece / 4, piece / 4]) if (!vine || dice(r, k, o) < 0.4) add(spray, mat.plain, beside(px, pz, a, o, 0)[0], y + (vine ? 0.4 : 0) + Math.tan(slope) * o, beside(px, pz, a, o, 0)[1], piece / 8, 1, vine ? 0.8 : 1.25, { ry: a, rz: slope, color: random.pick(ROSES[kind]), shadow: false });
      if (vine) add(kit.box, mat.timber, ...[beside(px, pz, a, -piece / 2, 0)[0], y - 0.2, beside(px, pz, a, -piece / 2, 0)[1]], 0.16, 2.3, 0.16);
    }
    for (let k = 0; k < 4; k++) {
      const [px, pz] = beside(x, z, a, (dice(k, x) - 0.5) * w, (Math.floor((dice(k, z) * d) / gap) + 1) * gap - d / 2);
      people.standing.push({ x: px, z: pz, y: ground(px, pz), yaw: a + (k % 2 ? 0 : 3.1) });
    }
    people.carts.push({ x: beside(x, z, a, w / 2 + 6, 0)[0], z: beside(x, z, a, w / 2 + 6, 0)[1], ry: a });
  }

  // ---------- Windmills ----------
  const wheel = sails(THREE, kit);
  const turning = mills.map(([x, z, deg], i) => {
    const y = ground(x, z);
    const a = (deg * Math.PI) / 180;
    add(shapes.column(8, 0.7), mat.stone, x, y - 3, z, 10, 19, 10, { ry: a + Math.PI / 8 });
    add(shapes.column(8), mat.dark, x, y - 3, z, 11, 4.4, 11, { ry: a + Math.PI / 8 });
    for (let k = 0; k < 8; k++) if (k % 2 === 0) for (const h of [4, 9.5]) stage.slit(x + Math.sin(a + k * 0.785) * (4.55 - h * 0.075), y + h, z + Math.cos(a + k * 0.785) * (4.55 - h * 0.075), a + k * 0.785, 0.9, 1.8);
    add(shapes.column(8), mat.wood, x, y + 9, z, 12, 0.3, 12, { ry: a + Math.PI / 8 });
    for (let k = 0; k < 16; k++) add(kit.box, mat.timber, x + Math.sin(k * 0.393) * 5.4, y + 9.2, z + Math.cos(k * 0.393) * 5.4, 0.14, 1.1, 0.14);
    add(shapes.roof(8), mat.roof, x, y + 15.8, z, 8.6, 6, 8.6, { ry: a + Math.PI / 8 });
    const [hx, hz] = beside(x, z, a, 0, 5.1);
    add(kit.box, mat.timber, ...[beside(x, z, a, 0, 2.6)[0], y + 17, beside(x, z, a, 0, 2.6)[1]], 0.6, 0.6, 5.4, { ry: a });
    const m = kit.mesh(wheel, painted, hx, y + 17.3, hz);
    m.scale.setScalar(12.5);
    m.rotation.order = 'YXZ';
    m.rotation.set(-0.06, a, i);
    stage.crates(...beside(x, z, a, 7, 4), 6);
    people.standing.push({ x: beside(x, z, a, 3, 8)[0], z: beside(x, z, a, 3, 8)[1], y: ground(...beside(x, z, a, 3, 8)), yaw: a });
    stage.hall(...beside(x, z, a, -17, -3), a, 14, 8, 4.4, { rise: 5, bays: 2, chimneys: 1 });
    return { m, x, z, speed: 0.42 + 0.14 * dice(i, 8) };
  });
  onRuin(THREE, kit, (inside) => turning.forEach((t) => inside(t.x, t.z) && (t.m.visible = false)));

  // ---------- The tourney ground ----------
  {
    const { at: [cx, cz], lists: [p, q] } = tourney;
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const a = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    const Y = 51;
    const at = (u, v) => beside(x, z, a, u, v);
    // The barrier between the riders and the fence round the lists.
    for (let u = -long / 2; u <= long / 2; u += 4) {
      add(kit.box, mat.timber, at(u, 0)[0], Y - 0.5, at(u, 0)[1], 0.2, 1.9, 0.2, { ry: a });
      if (u + 4 <= long / 2) add(shapes.cloth(), dice(u) < 0.5 ? mat.banner : mat.plain, at(u + 2, 0)[0], Y + 1.3, at(u + 2, 0)[1], 4, 0.9, 1, { ry: a, color: dice(u) < 0.5 ? '#ffffff' : '#ecc04a' });
      for (const v of [-12, 12]) add(kit.box, mat.wood, at(u, v)[0], Y - 0.5, at(u, v)[1], 0.18, 1.7, 0.18, { ry: a });
    }
    for (const v of [-12, 12]) for (const h of [0.5, 1.05]) add(kit.box, mat.wood, at(0, v)[0], Y + h, at(0, v)[1], long, 0.14, 0.12, { ry: a });
    // Stands with a striped roof on the side of the castle.
    for (const u of [-34, 0, 34]) {
      const royal = u === 0;
      for (let k = 0; k < 5; k++) {
        const v = -16 - k * 1.7;
        add(kit.box, mat.wood, at(u, v)[0], Y - 0.5, at(u, v)[1], 30, 1.1 + k * 0.85, 1.75, { ry: a });
        for (let i = 0; i < 8; i++) if (dice(i, k, u) < 0.66) people.standing.push({ x: at(u - 13 + i * 3.7, v)[0], z: at(u - 13 + i * 3.7, v)[1], y: Y + 0.6 + k * 0.85, yaw: a });
      }
      for (let i = 0; i <= 5; i++) for (const v of [-15.2, -25]) add(kit.box, mat.timber, at(u - 14.6 + i * 5.84, v)[0], Y - 0.5, at(u - 14.6 + i * 5.84, v)[1], 0.26, v < -20 ? 10.5 : 9, 0.26, { ry: a });
      for (let i = 0; i < 12; i++) add(kit.box, mat.plain, at(u - 13.75 + i * 2.5, -20)[0], Y + 9, at(u - 13.75 + i * 2.5, -20)[1], 2.5, 0.12, 11.4, { ry: a, rx: 0.15, color: i % 2 ? '#f3ead2' : royal ? '#d9a936' : '#4d9450' });
      for (let i = 0; i < 12; i++) add(shapes.cloth(), mat.plain, at(u - 13.75 + i * 2.5, -14.4)[0], Y + 8.3, at(u - 13.75 + i * 2.5, -14.4)[1], 2.5, 1.1, 1, { ry: a, color: i % 2 ? (royal ? '#d9a936' : '#4d9450') : '#f3ead2' });
      if (royal) add(rose(THREE, kit), painted, at(u, -14)[0], Y + 10.4, at(u, -14)[1], 3.6, 3.6, 3, { ry: a });
    }
    // Tents in a wide ring that leaves the south open for whoever comes on wings.
    const kinds = STRIPES.map(([one, two]) => tent(THREE, kit, one, two));
    const land = layout.dragon_anchors.find((d) => d.id === 'tourney_field').pos;
    for (let k = 0; k < 90; k++) {
      const [b, r] = [k * 2.399, 74 + 46 * Math.sqrt(dice(k, 3))];
      const [tx, tz] = [cx + Math.sin(b) * r, cz + Math.cos(b) * r];
      const [du, dv] = [(tx - x) * Math.cos(a) - (tz - z) * Math.sin(a), (tx - x) * Math.sin(a) + (tz - z) * Math.cos(a)];
      if (Math.hypot(tx - land[0], tz - land[2]) < 82 || (Math.abs(du) < 72 && dv > -32 && dv < 20)) continue;
      const size = k % 7 === 0 ? 11 : 5.5 + 2.6 * dice(k, 4);
      const y = ground(tx, tz) - 0.1;
      add(kinds[k % kinds.length], painted, tx, y, tz, size, size * 0.92, size, { ry: b });
      add(kit.cylinder, mat.timber, tx, y + size * 0.86, tz, 0.09, 2.4, 0.09, { shadow: false });
      add(shapes.cloth(), mat.plain, tx + 0.8, y + size * 0.86 + 2.3, tz, 1, 2.2, 1, { rz: 1.571, color: STRIPES[k % 6][1], shadow: false });
      if (k % 3 === 0) people.standing.push({ x: tx + size * 0.7, z: tz + 1, y: y + 0.1, yaw: b }, { x: tx + size * 0.7 + 1.3, z: tz + 1.5, y: y + 0.1, yaw: b + 3 });
      if (k % 6 === 1) stage.barrels(tx - size * 0.7, tz, 4);
      if (k % 9 === 2) stage.brazier(tx + size * 0.8, tz - 2, 0.8);
    }
    for (let k = 0; k < 14; k++) {
      const [px, pz] = at((k % 7) * 22 - 66, k < 7 ? -13.4 : 13.4);
      add(kit.cylinder, mat.timber, px, Y - 0.4, pz, 0.2, 9.4, 0.2);
      add(shapes.cloth(), mat.plain, px, Y + 8.8, pz, 1.7, 5, 1, { ry: a, color: STRIPES[k % 6][1] });
    }
    people.routes.push([at(-60, 22), at(-20, 20), at(30, 24), at(66, 18)], [at(-58, -5), at(58, -5)], [at(58, 5), at(-58, 5)]);
    for (const u of [-50, -30, 38, 58]) people.stalls.push({ x: at(u, 30)[0], z: at(u, 30)[1], ry: a + Math.PI });
  }

  // ---------- The bridge ----------
  {
    const { from, to, arches, wide } = bridge;
    stage.bridge([from[0], from[2], from[1]], [to[0], to[2], to[1]], { arches, wide, thick: 1.4, foot: -9 });
    const ry = -Math.atan2(to[1] - from[1], to[0] - from[0]);
    for (let k = 0; k <= arches; k++) {
      const t = k / arches;
      const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      const y = from[2] + (to[2] - from[2]) * t;
      add(shapes.column(6), mat.dark, x, -10, z, 5.6, 12.6, wide + 9, { ry });
      for (const s of [-1, 1]) {
        const [px, pz] = beside(x, z, ry, 0, s * (wide / 2 + 0.3));
        add(kit.box, mat.stone, px, 2, pz, 2.4, y - 0.6, 2.4, { ry });
        add(shapes.roof(4), mat.trim, px, y + 1.4, pz, 3.4, 1.6, 3.4, { ry: ry + 0.785 });
        if (k % 2) stage.flames.push([px, y + 3.2, pz, 0.32]);
      }
    }
    people.routes.push([[from[0], from[1]], [to[0], to[1]]]);
  }

  // ---------- Boats ----------
  const fleet = createFleet(THREE, kit, { ground, random, swell: 0.25, livery: { war: '#3f8a45', oak: '#9a7d58', trade: '#d9a936', plank: '#a58860' } });
  fleet.float('galley', -230, -640, 0.55, { scale: 0.8 });
  fleet.float('galley_sailing', -860, -350, 0.5, { scale: 0.85 });
  for (const [x, z, yaw] of [[-700, -400, 0.5], [-330, -560, 0.6], [60, -790, 0.4], [300, -900, 0.1], [-1100, -160, 0.3]]) fleet.float('cog', x, z, yaw + (dice(x) < 0.5 ? Math.PI : 0), { scale: 0.8 });
  for (let i = 0; i < 400 && (fleet.lists.poleboat?.length ?? 0) < 22; i++) {
    const x = random.range(-1200, 500);
    fleet.float('poleboat', x, -540 - x * 0.42 + random.range(-190, 190), 0.4 + random.range(-0.4, 0.4) + (random() < 0.5 ? Math.PI : 0), { scale: 1.1 });
  }
  const sailing = fleet.finish();

  return softly([leafy], [spray], stage.finish({
    cloths: CLOTHS,
    perRoute: 10,
    awnings: layout.town.awnings,
    floor: (x, z) => {
      const { from, to } = bridge;
      const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
      const t = ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz);
      const off = Math.abs((x - from[0]) * dz - (z - from[1]) * dx) / Math.hypot(dx, dz);
      return t > -0.01 && t < 1.01 && off < bridge.wide ? from[2] + (to[2] - from[2]) * t + 0.03 : ground(x, z) + 0.04;
    },
    update(dt, camera, time) {
      for (const t of turning) t.m.rotation.z = time * t.speed;
      sailing.update(time, camera);
    },
  }));
}
