// A port: quay wall, gabled warehouses, landing stages with ships, cranes and moles with a light at their end. Used by
// every town by the sea; the fleet that lies outside is up to the region.
import { walk } from '../../kings-landing/shared/kit.js';
import { between } from '../../kings-landing/shared/near.js';
import { createFleet } from './boats.js';
import { dice, toLine } from './maths.js';

const GOODS = ['#c8542c', '#d99a2b', '#8a5a2e', '#b83a2a', '#6f7f3a', '#caa566'];

/** Treadwheel crane on a quay; its jib reaches out towards `a`. */
export function crane(stage, x, z, a, y, size = 1) {
  const { kit, mat, add, beside } = stage;
  const at = (u, h, v) => {
    const [px, pz] = beside(x, z, a, u * size, v * size);
    return [px, y + h * size, pz];
  };
  const beam = (from, to, thick) => kit.add(kit.box, mat.timber, between(at(...from), at(...to), thick * size));
  add(kit.box, mat.wood, x, y - 0.2, z, 5 * size, 0.6 * size, 6 * size, { ry: a });
  for (const u of [-1.7, 1.7]) {
    for (const v of [-2.3, 2.3]) beam([u, 0.2, v], [u * 0.5, 8.4, 0], 0.38);
    beam([u * 0.5, 8.2, -0.5], [u * 0.25, 14.5, 9], 0.34);
    beam([u, 4.2, -1.2], [u, 4.2, 1.2], 0.26);
    // The wheels in which men walk to lift the load.
    for (let k = 0; k < 10; k++) {
      const [b, c] = [(k / 10) * 6.283, ((k + 1) / 10) * 6.283];
      beam([u * 1.35, 4.2 + Math.sin(b) * 2.2, Math.cos(b) * 2.2 - 0.4], [u * 1.35, 4.2 + Math.sin(c) * 2.2, Math.cos(c) * 2.2 - 0.4], 0.24);
      if (k < 5) beam([u * 1.35, 4.2 + Math.sin(b) * 2.2, Math.cos(b) * 2.2 - 0.4], [u * 1.35, 4.2 - Math.sin(b) * 2.2, -Math.cos(b) * 2.2 - 0.4], 0.14);
    }
  }
  beam([0, 0, 0], [0, 9.6, 0], 0.62);
  beam([0, 9.4, -0.2], [0, 14.4, 8.8], 0.3);
  beam([0, 14.4, 8.8], [0, 5.4, 8.8], 0.1);
  beam([0, 9.4, -0.2], [0, 4.2, -2.6], 0.1);
  const load = at(0, 4, 8.8);
  add(kit.box, mat.wood, ...load, 1.7 * size, 1.4 * size, 1.7 * size, { ry: a + 0.4 });
}

/** Wall of blocks out into the sea with boulders along its outer side; returns where it ends. */
export function mole(stage, line, { top = 3.6, wide = 10, out = 1 } = {}) {
  const { kit, mat, shapes, add, random } = stage;
  let last = line.at(-1);
  walk(line, 6, ({ x, z, dx, dz, length, ry }) => {
    add(kit.box, mat.dark, x, -17, z, length + 0.4, 17 + top, wide, { ry });
    add(kit.box, mat.paving, x, top - 0.05, z, length + 0.4, 0.25, wide - 0.6, { ry });
    add(kit.box, mat.stone, x + dz * out * (wide / 2 - 0.9), top, z - dx * out * (wide / 2 - 0.9), length + 0.3, 1.6, 1.6, { ry });
    for (let k = 0; k < 4; k++) {
      const o = out * (wide / 2 + 0.6 + 6 * random());
      const size = random.range(3, 5.4);
      const slide = random.range(-3, 3);
      add(shapes.rock(k), mat.dark, x + dz * o + dx * slide, 1.8 - Math.abs(o) * 0.34 + random(), z - dx * o + dz * slide, size, size * 0.8, size, { ry: random() * 6 });
    }
    last = [x + (dx * length) / 2, z + (dz * length) / 2];
  });
  return last;
}

/**
 * quay    line along the middle of a strip 28 m wide; the water lies to the left of whoever walks along it
 * piers   [{ at: 0..1 along the quay, length }], moles [{ line, light }]
 * clear     [{ at, r }] places without a warehouse, for the way to a gate
 * berths    the large and the small kind of ship at the landing stages, see boats.js
 * goods     colours of what stands in baskets before the warehouses
 * shed      builds a warehouse of its own kind: shed({ x, z, a, y, w, deep, h, i })
 * plaster, caps  walls and roofs of the warehouses (materials); cranes: where cranes and goods stand, 0..1
 * Returns { fleet, along(t, v), far(x, z, r), fronts, ships }: float more ships, then call fleet.finish() yourself.
 */
export function createPort(THREE, stage, { quay, deck: D = 3.2, piers = [], moles = [], plaster, caps, livery, swell = 0.55, fleet: given = null, shed = null, clear = [], berths = ['galley', 'cog'], goods = GOODS, cranes = [0.07, 0.19, 0.31, 0.44, 0.56, 0.68, 0.81, 0.94] }) {
  const { kit, mat, shapes, random, add, beside, people, near } = stage;
  const height = stage.ground;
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
    const ground = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => height(...beside(x, z, a, (u * w) / 2, v * 7))));
    if (ground < 1.5 || clear.some((c) => Math.hypot(c.at[0] - x, c.at[1] - z) < c.r + w / 2)) continue;
    const y = Math.max(D, ground);
    const h = 8 + Math.floor(dice(i, 2) * 3) * 3.1;
    const deep = 14 + 2 * dice(i, 3);
    const face = (u, v = 0) => beside(x, z, a, u, deep / 2 + v);
    if (shed) shed({ x, z, a, y, w, deep, h, i });
    else {
      const wall = plaster[Math.floor(dice(i, 4) * 4)];
      stage.hall(x, z, a + Math.PI / 2, deep, w, h, { y, rise: w * 0.72, material: wall, cap: caps[Math.floor(dice(i, 5) * 4)], door: false, chimneys: i % 3 === 0 ? 1 : 0, bays: 2 });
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
    }
    fronts.push({ x: face(0, 3)[0], z: face(0, 3)[1], a, y });
    // Sacks and open baskets of spice in front.
    near.add(face(w * 0.3, 1.6)[0], y, face(w * 0.3, 1.6)[1], (put, r) => {
      for (let k = 0; k < 7; k++) {
        const [px, pz] = face(r.range(-w * 0.45, w * 0.45), r.range(1, 2.6));
        if (Math.abs((px - face(0)[0]) * Math.cos(a) - (pz - face(0)[1]) * Math.sin(a)) < 1.9) continue;
        put('tun', { x: px, y, z: pz, sx: 0.95, sy: 0.62, sz: 0.95, color: '#b89c6c' });
        put('cone', { x: px, y: y + 0.56, z: pz, sx: 0.86, sy: 0.42, sz: 0.86, color: r.pick(goods) });
      }
    });
    if (i % 4 === 1) stage.barrels(...face(-w * 0.34, 2), 5);
  }

  // ---------- Landing stages, cranes and the ships beside them ----------
  const fleet = given ?? createFleet(THREE, kit, { livery, ground: height, random, swell });
  const yawOf = (a) => a - Math.PI / 2;
  const jetties = [];
  piers.forEach(({ at: t, length }, i) => {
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
      const type = berths[big ? 0 : 1];
      const scale = big ? 1.1 : 1.2;
      for (let d = big ? 30 : 20; d < length - 6; d += big ? 48 : 30) fleet.float(type, ...beside(x, z, a, s * (big ? 7.6 : 8.4), d), yawOf(a) + (s > 0 ? 0 : Math.PI), { scale, tight: 0.42 });
    }
    crane(stage, ...beside(x, z, a, 11, -4), a, D, 1);
  });
  for (const t of cranes) {
    const { x, z, a } = along(t, 9);
    if (dice(t * 100) > 0.4) crane(stage, x, z, a, D, 0.85);
    else stage.crates(x, z, 8);
    for (let k = -1; k <= 1; k++) fleet.float('boat', ...beside(x, z, a, k * 9, 11), yawOf(a) + 1.57, { scale: 1.1 });
  }

  // ---------- Moles with their lights ----------
  moles.forEach(({ line, light }, i) => {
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

  /** Is there room of `r` metres between a place and all moles and landing stages? */
  const far = (x, z, r) => moles.every((m) => toLine(m.line, x, z)[0] > r) && jetties.every((j) => toLine([beside(j.x, j.z, j.a, 0, 0), beside(j.x, j.z, j.a, 0, j.length)], x, z)[0] > r);

  for (const v of [-9, 2, 7]) people.routes.push(Array.from({ length: 24 }, (_, k) => along(0.03 + (k / 23) * 0.94, v)).map(({ x, z }) => [x, z]));
  fronts.forEach(({ x, z, a, y }, i) => {
    if (i % 2) people.standing.push({ x, z, y, yaw: a + 2 }, { x: x + 1.4, z: z + 0.6, y, yaw: a - 1 });
    if (i % 5 === 2) people.carts.push({ x: beside(x, z, a, 3, 4)[0], z: beside(x, z, a, 3, 4)[1], ry: a + 1.571 });
    if (i % 7 === 3) people.stalls.push({ x: beside(x, z, a, 0, 14)[0], z: beside(x, z, a, 0, 14)[1], ry: a + Math.PI });
  });
  return { fleet, along, far, fronts, jetties };
}
