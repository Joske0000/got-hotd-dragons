// The sheltered harbour: quay and landing stages, the small light on the western arm, the round tower of the gulls on
// the eastern one, a septry on the cliff, sisters on their island, pillars of rock, whalers and ships from everywhere.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { ravens } from '../oldtown/parts.js';
import { gridOf } from '../whiteharbor/parts.js';
import { chalkRock, CLOTHS, LIVERY, seaStack, stoneGull, whaleGate } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 331 } = {}) {
  const { palette: P, harbour, gull_tower: gulls, light, septry, motherhouse: isle } = layout;
  const stage = createStage(THREE, {
    id: 'gulltown-harbour', terrain, quality, seed, course: 0.95, moss: 0.6,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8a192', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, tower, hall, trees, flames, people, near, slit } = stage;
  const { sea, up, east, west, place } = gridOf(layout);
  const plaster = ['#efe8da', '#e4cda6', '#cddadd', '#e5c3ae'].map((color) => kit.clay({ color }, { weather: 0.6 }));
  const caps = ['#6f7f89', '#8f5f4a', '#7f8d94', '#8b7a6b'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  const carved = kit.material({ color: '#efeae0', vertexColors: true, roughness: 0.55 });
  const bone = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const bird = stoneGull(THREE, kit);

  const { fleet, far, along } = createPort(THREE, stage, { ...harbour, plaster, caps, livery: layout.fleet, berths: ['cog', 'cog'], cranes: [0.05, 0.18, 0.36, 0.7, 0.86] });

  // ---------- Pillars of white rock ----------
  const chalk = chalkRock(THREE, kit, '#efeee8');
  const stacks = [0, 1, 2, 3].map((n) => seaStack(THREE, kit, n));
  [[392, -462, 13, 34], [452, -428, 10, 25], [350, -486, 7, 13], [482, -372, 9, 18], [-404, -424, 13, 29], [-452, -396, 9, 20], [-372, -462, 6, 11], [78, -520, 9, 15], [-120, -520, 7, 12], [500, -150, 11, 21], [508, -236, 8, 15]].forEach(([u, n, r, high], k) => {
    const [x, z] = place(u, n);
    const m = kit.mesh(stacks[k % 4], chalk, x, -high, z);
    m.scale.set(r * 2.1, high * 2, r * 2.1);
    m.rotation.y = k * 1.7;
  });

  // ---------- The tower of the gulls ----------
  {
    const { at: [x, z], top: Y } = gulls;
    tower(x, z, 10, Y, 34, { top: 'both', foot: 12, pitch: 1.5, batter: 1.2 });
    add(shapes.column(8), mat.paving, x, Y - 2, z, 31, 2.4, 31);
    for (let k = 0; k < 9; k++) {
      // Nine white gulls round its head, for the arms of the family.
      const a = (k / 9) * 6.283;
      add(bird, carved, x + Math.sin(a) * 11.4, Y + 36.6, z + Math.cos(a) * 11.4, 2.1, 2.1, 2.1, { ry: a });
    }
    hall(...beside(x, z, up + 0.35, 0, 21), up + 0.35 + 1.571, 17, 8, 6, { rise: 5.6, bays: 3 });
    const blue = kit.material({ color: '#5d86a8', roughness: 0.85, side: THREE.DoubleSide });
    for (let k = 0; k < 4; k++) stage.banner(...[x + Math.sin(sea + k * 1.571) * 10.7, Y + 30, z + Math.cos(sea + k * 1.571) * 10.7], sea + k * 1.571, 3.4, 12, blue);
    stage.brazier(...beside(x, z, up, 5, 13), 1.1, Y);
  }

  // ---------- The small light ----------
  {
    const { at: [x, z], top: Y } = light;
    const white = kit.clay({ color: '#f5f0e5' }, { weather: 0.5 });
    add(shapes.column(0, 0.66), white, x, Y - 6, z, 9.4, 28, 9.4);
    for (const h of [2, 10, 18]) add(shapes.column(0), caps[3], x, Y + h, z, 9.4 * (1 - 0.34 * ((h + 6) / 28)) + 0.16, 3.2, 9.4 * (1 - 0.34 * ((h + 6) / 28)) + 0.16);
    add(shapes.column(8), mat.trim, x, Y + 22, z, 8.6, 0.6, 8.6);
    add(shapes.column(8, 1.3), mat.metal, x, Y + 22.5, z, 2.8, 1.5, 2.8);
    add(kit.cylinder, mat.embers, x, Y + 23.8, z, 3.4, 0.2, 3.4, { shadow: false });
    flames.push([x, Y + 24.1, z, 1.6]);
    for (let k = 0; k < 8; k++) add(kit.box, mat.metal, x + Math.sin(k * 0.785) * 3.2, Y + 22.5, z + Math.cos(k * 0.785) * 3.2, 0.24, 4.6, 0.24, { ry: k * 0.785 });
    add(shapes.roof(8), caps[0], x, Y + 27, z, 8, 3.6, 8);
    hall(...beside(x, z, up, 9, 6), sea, 9, 6, 3.4, { rise: 4, bays: 2, material: white, chimneys: 1 });
  }

  // ---------- The septry on the cliff ----------
  {
    const { at: [x, z], top: Y } = septry;
    hall(x, z, west + 1.571, 22, 9, 8, { y: Y, rise: 8, tall: true, bays: 5, chimneys: 0 });
    tower(...beside(x, z, sea, 14, 0), 3.4, Y, 20, { n: 4, a: sea, top: 'both', foot: 8, pitch: 2.6 });
    hall(...beside(x, z, sea, -5, -13), sea, 14, 7, 5, { rise: 5, bays: 3 });
    for (let k = 0; k < 5; k++) people.standing.push({ x: beside(x, z, sea, -8 + k * 3, 7)[0], z: beside(x, z, sea, -8 + k * 3, 7)[1], yaw: sea + 0.3 * k });
  }

  // ---------- The sisters on the island ----------
  {
    const { at: [x, z], top: Y } = isle;
    const at = (u, v) => beside(x, z, sea, u, v);
    // A cloister round a garden, a church with a slim tower on its eastern side.
    hall(...at(0, -17), sea, 34, 8, 6.5, { y: Y, rise: 6, bays: 7 });
    hall(...at(-17, 0), east, 26, 8, 6.5, { y: Y, rise: 6, bays: 5, chimneys: 1 });
    hall(...at(18, 0), west, 30, 10, 10, { y: Y, rise: 10, tall: true, bays: 5, chimneys: 0 });
    tower(...at(18, 18), 3.8, Y, 27, { n: 8, a: sea, top: 'both', foot: 10, pitch: 3 });
    stage.curtain([at(-20, 17), at(13, 17)], { base: Y, high: 3.2, thick: 1.4, foot: 6, closed: false, guard: 0 });
    stage.well(...at(0, 0), Y);
    for (const [u, v, kind] of [[-7, -7, TREE.orchard], [7, 7, TREE.orchard], [-7, 7, TREE.cypress], [7, -7, TREE.cypress], [-30, 8, TREE.pine], [-26, -24, TREE.pine]]) trees.push({ x: at(u, v)[0], z: at(u, v)[1], kind, size: 0.5 });
    for (let k = 0; k < 6; k++) people.standing.push({ x: at(-5 + k * 2, 4 + (k % 2) * 3)[0], z: at(-5 + k * 2, 4 + (k % 2) * 3)[1], y: Y, yaw: k });
    // A stair in the rock and a small landing stage on the side of the city.
    for (let k = 0; k < 24; k++) {
      const [sx, sz] = beside(x, z, up, 0, 41 + k * 0.95);
      add(kit.box, mat.paving, sx, 14.4 - k * 0.55 - 4, sz, 3.4, 4, 1.1, { ry: up });
    }
    for (let d = 0; d < 24; d += 3) {
      const [px, pz] = beside(x, z, up, 0, 64 + d);
      add(kit.box, mat.wood, px, 1.2, pz, 4, 0.3, 3.08, { ry: up });
      for (const s of [-1.8, 1.8]) add(kit.cylinder, mat.timber, beside(px, pz, up, s, 0)[0], -20, beside(px, pz, up, s, 0)[1], 0.4, 22.4, 0.4);
    }
    for (const s of [-1, 1]) fleet.float('boat', ...beside(x, z, up, s * 4.2, 78), up + 1.571, { scale: 1.1 });
  }

  // ---------- The whalers' corner ----------
  {
    const spot = along(0.945, -6);
    const gate = kit.own(whaleGate(THREE, kit));
    add(gate, bone, spot.x, harbour.deck, spot.z, 9, 8.4, 9, { ry: spot.a });
    for (let k = 0; k < 7; k++) {
      const { x, z, a } = along(0.905 + k * 0.012, 4);
      // Ribs stacked on the stones, tubs of oil, a kettle over a fire.
      near.add(x, harbour.deck, z, (put, r) => {
        for (let i = 0; i < 5; i++) put('tun', { x: x + r.range(-1.5, 1.5), y: harbour.deck, z: z + r.range(-1.5, 1.5), sx: 0.9, sy: 1.1, sz: 0.9, color: r.pick(['#5a4836', '#6d5842', '#463a30']) });
      });
      if (k % 3 === 0) add(gate, bone, ...[beside(x, z, a, 0, 2)[0], harbour.deck - 0.2, beside(x, z, a, 0, 2)[1]], 5, 0.9, 7, { ry: a + 0.4 * k });
    }
    const kettle = along(0.965, 3);
    add(shapes.column(8, 1.2), mat.metal, kettle.x, harbour.deck, kettle.z, 3, 1.9, 3);
    flames.push([kettle.x, harbour.deck + 1.7, kettle.z, 0.8]);
    stage.smoke(kettle.x, harbour.deck + 3, kettle.z);
  }

  // ---------- Fish on racks along the quay, and what the gulls come for ----------
  for (let k = 0; k < 8; k++) {
    const t = 0.03 + k * 0.047 + (k > 3 ? 0.36 : 0);
    const { x, z, a } = along(t, -1);
    if (harbour.clear.some((c) => Math.hypot(c.at[0] - x, c.at[1] - z) < 24)) continue;
    for (const u of [-2.6, 2.6]) add(kit.box, mat.timber, beside(x, z, a, u, 0)[0], harbour.deck, beside(x, z, a, u, 0)[1], 0.16, 2.5, 0.16, { ry: a });
    for (const h of [1.5, 2.3]) add(kit.box, mat.timber, x, harbour.deck + h, z, 5.6, 0.1, 0.1, { ry: a, shadow: false });
    near.add(x, harbour.deck, z, (put, r) => {
      for (let i = 0; i < 26; i++) {
        const [px, pz] = beside(x, z, a, r.range(-2.4, 2.4), 0.06);
        put('box', { x: px, y: harbour.deck + (i % 2 ? 0.95 : 1.75), z: pz, sx: 0.16, sy: 0.52, sz: 0.06, ry: a, color: r.pick(['#b7c0c2', '#8f9ca2', '#d0cdbf']) });
      }
    });
  }

  // ---------- Ships ----------
  for (let row = 0; row < 3; row++) for (let k = 0; k < 8; k++) {
    const [u, n] = [-270 + k * 78 + 28 * (row % 2) + 14 * dice(k, row), -148 - row * 62 - 12 * dice(row, k)];
    const [x, z] = place(u, n);
    if (dice(k, row, 5) < 0.3 || !far(x, z, 30)) continue;
    fleet.float(dice(k, row, 2) < 0.22 ? 'galley' : 'cog', x, z, sea + 1 + 0.5 * dice(k, row, 3), { scale: 1 + 0.24 * dice(k, row, 4), deep: -7 });
  }
  for (const [type, u, n, yaw] of [['cog', 160, -470, 0.7], ['cog', -190, -520, 0.8], ['cog', 230, -580, 0.9], ['galley', -60, -640, 0.7], ['cog_sailing', 60, -820, 1.8], ['galley_sailing', -240, -940, 2], ['cog_sailing', 340, -1050, 1.7], ['cog_sailing', -420, -760, 2.1]]) {
    fleet.float(type, ...place(u, n), sea + yaw, { scale: 1.15 });
  }
  for (let i = 0; i < 900 && (fleet.lists.boat?.length ?? 0) < 84; i++) {
    const [x, z] = place(random.range(-340, 350), random.range(-300, -26));
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3), deep: -2 });
  }
  const afloat = fleet.finish();

  // Pines bent by the wind along both arms.
  layout.arms.forEach((line, i) => line.forEach(([x, z], k) => {
    for (let j = 0; j < 7; j++) {
      const [px, pz] = [x + (dice(k, j, i) - 0.5) * 70, z + (dice(j, k, i + 3) - 0.5) * 70];
      const clear = [gulls, light, septry].every((b) => Math.hypot(b.at[0] - px, b.at[1] - pz) > 34);
      if (clear && ground(px, pz) > 15) trees.push({ x: px, z: pz, kind: TREE.pine, size: 0.45 + 0.35 * dice(j, k) });
    }
  }));

  const flocks = [
    ravens(THREE, kit, [gulls.at[0], gulls.top + 40, gulls.at[1]], 70, 70, '#f3f2ee'),
    ravens(THREE, kit, [...place(0, -40)].flatMap((v, i) => (i ? [24, v] : [v])), 80, 190, '#f3f2ee'),
    ravens(THREE, kit, [isle.at[0], 38, isle.at[1]], 34, 80, '#e8e9e7'),
    ravens(THREE, kit, [light.at[0], 34, light.at[1]], 30, 60, '#f3f2ee'),
  ];
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 26,
    update(dt, camera, time) {
      afloat.update(time, camera);
      for (const fly of flocks) fly(time);
    },
  });
}
