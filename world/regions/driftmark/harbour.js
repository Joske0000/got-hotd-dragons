// The spice port: a quay a kilometre long with gabled warehouses, landing stages and cranes, two moles with lights, and
// the greatest fleet of the realm at anchor behind and before them.
import { walk } from '../../../kings-landing/shared/kit.js';
import { createFleet } from '../../builder/boats.js';
import { dice, edgeOf, toLine } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { crane, mole } from './parts.js';

const GOODS = ['#c8542c', '#d99a2b', '#8a5a2e', '#b83a2a', '#6f7f3a', '#caa566'];

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 97 } = {}) {
  const { palette: P, harbour } = layout;
  const stage = createStage(THREE, {
    id: 'driftmark-harbour', terrain, quality, seed, course: 0.7, moss: 1.6,
    colours: { stone: P.grey, dark: P.grey_dark, trim: '#d2cbbb', paving: '#948d80', roof: P.roof, timber: '#7d644b', wood: '#8f7352', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, near } = stage;
  const { quay, deck: D } = harbour;
  const plaster = ['#e2d8c3', '#d2c4a6', '#c9d2cc', '#dfc9a8'].map((color) => kit.masonry({ color }, { course: 0.5, weather: 1 }));
  const caps = ['#6d7f8a', '#8a959a', '#a5694a', '#7a5a4a'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  /** A point `t` (0..1) along the quay, `v` metres towards the sea; and the way the sea lies. */
  const lengths = quay.slice(1).map((p, i) => Math.hypot(p[0] - quay[i][0], p[1] - quay[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  function along(t, v = 0) {
    let d = t * total;
    let i = 0;
    while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
    const [dx, dz] = [(quay[i + 1][0] - quay[i][0]) / lengths[i], (quay[i + 1][1] - quay[i][1]) / lengths[i]];
    return { x: quay[i][0] + dx * d + dz * v, z: quay[i][1] + dz * d - dx * v, a: Math.atan2(dz, -dx) };
  }

  // ---------- Quay wall ----------
  walk(quay, 8, ({ x, z, dx, dz, length, ry }) => {
    const [ex, ez] = [x + dz * 14, z - dx * 14];
    add(kit.box, mat.dark, ex, -9, ez, length + 1.6, 9 + D - 0.2, 4, { ry });
    add(kit.box, mat.stone, ex + dz * 1.3, D - 1.4, ez - dx * 1.3, length + 1.6, 1.8, 1.8, { ry });
    add(kit.cylinder, mat.timber, ex + dz * 0.4, D + 0.2, ez - dx * 0.4, 0.62, 1.1, 0.62);
    // Fenders of oak against the stone.
    for (const o of [-2.6, 1.2]) add(kit.box, mat.timber, ex + dz * 2.3 + dx * o, -3, ez - dx * 2.3 + dz * o, 0.5, D + 2.6, 0.4, { ry });
  });

  // ---------- Warehouses, gables to the water ----------
  const fronts = [];
  for (let d = 18, i = 0; d < total - 16; i++) {
    const w = 10.5 + 4 * dice(i, 1);
    const spot = along((d + w / 2) / total, -26);
    d += w + (i % 5 === 4 ? 9 : 1.1);
    const { x, z, a } = spot;
    const ground = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => terrain.getHeight(...beside(x, z, a, (u * w) / 2, v * 7))));
    if (ground < 1.5) continue;
    const y = Math.max(D, ground);
    const h = 8 + Math.floor(dice(i, 2) * 3) * 3.1;
    const deep = 14 + 2 * dice(i, 3);
    const wall = plaster[Math.floor(dice(i, 4) * 4)];
    stage.hall(x, z, a + Math.PI / 2, deep, w, h, { y, rise: w * 0.72, material: wall, cap: caps[Math.floor(dice(i, 5) * 4)], door: false, chimneys: i % 3 === 0 ? 1 : 0, bays: 2 });
    const face = (u, v = 0) => beside(x, z, a, u, deep / 2 + v);
    // A wide gate, hatches above it one over the other, and the beam that hauls the bales up.
    add(stage.pane, mat.trim, face(0)[0], y, face(0)[1], 4.6, 4.9, 0.4, { ry: a });
    add(stage.pane, mat.timber, face(0)[0], y, face(0)[1], 3.8, 4.3, 0.6, { ry: a });
    for (let k = 5.4; k < h + w * 0.3; k += 3.2) {
      add(kit.box, mat.timber, face(0)[0], y + k, face(0)[1], 1.9, 2.2, 0.5, { ry: a });
      add(kit.box, mat.trim, face(0)[0], y + k - 0.2, face(0)[1], 2.5, 0.25, 0.9, { ry: a });
      if (k < h - 1) for (const u of [-w * 0.32, w * 0.32]) stage.slit(face(u)[0], y + k, face(u)[1], a, 1, 2.1);
    }
    const beam = y + h + w * 0.5;
    add(kit.box, mat.timber, face(0, 0.9)[0], beam, face(0, 0.9)[1], 0.3, 0.34, 3.4, { ry: a });
    if (i % 2) {
      const drop = 3 + 6 * dice(i, 6);
      add(kit.cylinder, mat.timber, face(0, 2.3)[0], beam - drop, face(0, 2.3)[1], 0.07, drop, 0.07, { shadow: false });
      add(kit.box, mat.wood, face(0, 2.3)[0], beam - drop - 1.1, face(0, 2.3)[1], 1.2, 1.1, 1.2, { ry: a + 0.5 });
    }
    fronts.push({ x: face(0, 3)[0], z: face(0, 3)[1], a, y });
    // Sacks and open baskets of spice in front.
    near.add(face(w * 0.3, 1.6)[0], y, face(w * 0.3, 1.6)[1], (put, r) => {
      for (let k = 0; k < 7; k++) {
        const [px, pz] = face(r.range(-w * 0.45, w * 0.45), r.range(1, 2.6));
        if (Math.abs((px - face(0)[0]) * Math.cos(a) - (pz - face(0)[1]) * Math.sin(a)) < 1.9) continue;
        put('tun', { x: px, y, z: pz, sx: 0.95, sy: 0.62, sz: 0.95, color: '#b89c6c' });
        put('cone', { x: px, y: y + 0.56, z: pz, sx: 0.86, sy: 0.42, sz: 0.86, color: r.pick(GOODS) });
      }
    });
    if (i % 4 === 1) stage.barrels(...face(-w * 0.34, 2), 5);
  }

  // ---------- Landing stages, cranes and the ships beside them ----------
  const fleet = createFleet(THREE, kit, { livery: layout.fleet, ground: terrain.getHeight, random, swell: 0.55 });
  const yawOf = (a) => a - Math.PI / 2;
  const jetties = [];
  harbour.piers.forEach(({ at: t, length }, i) => {
    const { x, z, a } = along(t, 14);
    jetties.push({ x, z, a, length });
    for (let d = 0; d < length; d += 3) {
      const [px, pz] = beside(x, z, a, 0, d + 1.5);
      add(kit.box, mat.wood, px, D - 0.35, pz, 6, 0.35, 3.08, { ry: a });
      if (d % 6 === 0) for (const s of [-2.8, 0, 2.8]) add(kit.cylinder, mat.timber, beside(px, pz, a, s, 0)[0], -14, beside(px, pz, a, s, 0)[1], 0.55, 14 + D + (s && d % 12 === 0 ? 1.1 : -0.3), 0.55);
      if (d % 18 === 6) stage.crates(...beside(px, pz, a, -1.6, 0), 5);
      if (d % 18 === 12) people.standing.push({ x: beside(px, pz, a, 1.2, 0)[0], z: beside(px, pz, a, 1.2, 0)[1], y: D, yaw: a + d });
    }
    stage.torch(...[beside(x, z, a, 2.7, length - 1)[0], D + 2.8, beside(x, z, a, 2.7, length - 1)[1]], a, 0.9);
    add(kit.cylinder, mat.timber, beside(x, z, a, 2.7, length - 1)[0], D, beside(x, z, a, 2.7, length - 1)[1], 0.24, 3.4, 0.24);
    for (const s of [-1, 1]) {
      const big = (i + (s > 0 ? 1 : 0)) % 2 === 0;
      const type = big ? 'galley' : 'cog';
      const scale = big ? 1.1 : 1.2;
      for (let d = big ? 30 : 20; d < length - 6; d += big ? 48 : 30) fleet.float(type, ...beside(x, z, a, s * (big ? 7.6 : 8.4), d), yawOf(a) + (s > 0 ? 0 : Math.PI), { scale, tight: 0.42 });
    }
    crane(stage, ...beside(x, z, a, 11, -4), a, D, 1);
  });
  for (const t of [0.07, 0.19, 0.31, 0.44, 0.56, 0.68, 0.81, 0.94]) {
    const { x, z, a } = along(t, 9);
    if (dice(t * 100) > 0.4) crane(stage, x, z, a, D, 0.85);
    else stage.crates(x, z, 8);
    for (let k = -1; k <= 1; k++) fleet.float('boat', ...beside(x, z, a, k * 9, 11), yawOf(a) + 1.57, { scale: 1.1 });
  }

  // ---------- Moles with their lights ----------
  harbour.moles.forEach(({ line, light }, i) => {
    const [x, z] = mole(stage, line, { out: i ? -1 : 1 });
    add(shapes.column(8), mat.dark, x, -18, z, 25, 21.8, 25);
    add(shapes.column(8), mat.paving, x, 3.6, z, 24, 0.5, 24);
    const Y = stage.tower(x, z, 4.6, 4, light, { n: 8, top: 'crown', foot: 2, material: plaster[0], batter: 1.35 });
    add(shapes.column(8, 1.25), mat.metal, x, Y + 0.4, z, 3, 1.2, 3);
    add(kit.cylinder, mat.embers, x, Y + 1.5, z, 3.3, 0.2, 3.3, { shadow: false });
    for (let k = 0; k < 6; k++) add(kit.cylinder, mat.trim, x + Math.sin(k * 1.047) * 3.2, Y, z + Math.cos(k * 1.047) * 3.2, 0.4, 5, 0.4);
    add(shapes.roof(8), caps[0], x, Y + 5, z, 9, 5, 9);
    stage.flames.push([x, Y + 1.8, z, 1.5]);
    people.standing.push({ x: x + 7, z, y: 4.1, yaw: 1.5, guard: true }, { x: x - 7, z: z + 2, y: 4.1, yaw: -1.5 });
  });

  // ---------- The fleet ----------
  const roads = edgeOf({ outline: harbour.anchorage });
  const far = (x, z, r) => harbour.moles.every((m) => toLine(m.line, x, z)[0] > r) && jetties.every((j) => {
    const a = beside(j.x, j.z, j.a, 0, 0);
    return toLine([a, beside(j.x, j.z, j.a, 0, j.length)], x, z)[0] > r;
  });
  const wind = 0.5; // ships at anchor all lie with their bows to it
  fleet.float('galley_sailing', 250, -930, 2.7, { scale: 1.7 }); // the flagship puts to sea
  let ships = 0;
  for (let row = 0; row < 14; row++) for (let k = 0; k < 16; k++) {
    const [u, v] = [(k - 8) * 74 + (row % 2) * 34 + 9 * (dice(k, row) - 0.5), (row - 7) * 52 + 9 * (dice(row, k) - 0.5)];
    const [x, z] = beside(170, -790, wind + 1.571, u, v);
    if (roads.edge(x, z) < 12 || !far(x, z, 34)) continue;
    const war = dice(k, row, 2) < 0.76;
    if (fleet.float(war ? 'galley' : 'cog', x, z, wind + 0.16 * (dice(k, row, 3) - 0.5), { scale: war ? 1 + 0.25 * dice(k, row, 4) : 1.15, deep: -7 })) ships++;
  }
  for (const [type, x, z, yaw] of [['galley_sailing', 820, -760, 0.3], ['galley_sailing', 900, -640, 0.35], ['cog_sailing', -560, -1240, 2.2], ['cog_sailing', 1350, -300, -0.9], ['galley_sailing', 1330, 640, -1.7], ['cog_sailing', 980, 1050, -2], ['galley_sailing', -240, -1420, 1.1]]) fleet.float(type, x, z, yaw, { scale: 1.15 });
  // Ferries and fishing boats go between them.
  for (let i = 0; i < 600 && (fleet.lists.boat?.length ?? 0) < 90; i++) {
    const { x, z } = along(random(), 30 + random() ** 1.6 * 520);
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3) });
  }
  const sailing = fleet.finish();

  // ---------- People ----------
  for (const v of [-9, 2, 7]) people.routes.push(Array.from({ length: 24 }, (_, k) => along(0.03 + (k / 23) * 0.94, v)).map(({ x, z }) => [x, z]));
  fronts.forEach(({ x, z, a, y }, i) => {
    if (i % 2) people.standing.push({ x, z, y, yaw: a + 2 }, { x: x + 1.4, z: z + 0.6, y, yaw: a - 1 });
    if (i % 5 === 2) people.carts.push({ x: beside(x, z, a, 3, 4)[0], z: beside(x, z, a, 3, 4)[1], ry: a + 1.571 });
    if (i % 7 === 3) people.stalls.push({ x: beside(x, z, a, 0, 14)[0], z: beside(x, z, a, 0, 14)[1], ry: a + Math.PI });
  });

  return stage.finish({
    perRoute: 26,
    awnings: layout.town.awnings,
    shipCount: ships,
    update: (dt, camera, time) => sailing.update(time, camera),
  });
}
