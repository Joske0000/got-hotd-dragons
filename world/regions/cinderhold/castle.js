// The castle on the crag: a ring of horned bastions, the keep that widens towards its crown, a hall that lies in the
// yard like a sleeping dragon with its door between the jaws, and the walled stair down to the beach.
import { walk } from '../../../kings-landing/shared/kit.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { softly } from '../highgarden/parts.js';
import { ravens } from '../oldtown/parts.js';
import { gargoyle, sittingDragon } from './life.js';
import { CLOTHS, createHorned, fin, LIVERY, mouth, scaled, vaultBay, vaultWall } from './parts.js';
import { createShapes } from './shapes.js';

const rad = (d) => (d * Math.PI) / 180;

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 41 } = {}) {
  const { palette: P, yard: Y, citadel, court, vault, wall, gate, stair, beach } = layout;
  const stage = createStage(THREE, {
    id: 'cinderhold-castle', terrain, quality, seed, course: 0.9, moss: 0.5,
    colours: { stone: P.stone, dark: P.stone_dark, trim: P.trim, paving: '#5e5c60', roof: P.slate, timber: P.timber, wood: P.wood, banner: P.banner, glow: '#ff9a4c' },
  });
  const { kit, mat, shapes, add, beside, people, trees, ground } = stage;
  const { fang } = createShapes(THREE, kit);
  const { horned, soft } = createHorned(THREE, stage, fang);
  const carved = scaled(kit, P.carved);
  const red = kit.material({ color: P.red, side: THREE.DoubleSide, roughness: 0.9 });
  const beast = kit.own(sittingDragon(THREE));
  const head = kit.own(gargoyle(THREE));
  const put = (geometry, m, [x, z], y, sx, sy, sz, extra) => add(geometry, m, x, y, z, sx, sy, sz, extra);

  // ---------- Walls and bastions ----------
  const middle = [-290, 562];
  stage.curtain(wall, { base: Y, high: 15, thick: 6.5, foot: 16, gaps: [{ at: gate.at, r: 23 }], guard: 40 });
  wall.forEach(([x, z], k) => {
    const a = Math.atan2(x - middle[0], z - middle[1]);
    const side = 15 + 6 * dice(k, 2);
    const top = horned(x, z, a, { side, high: 27 + 15 * dice(k, 5), y: Y, foot: 26 });
    if (k % 2 === 0) stage.brazier(x, z, 1.7, top);
    people.standing.push({ x: x + 3, z: z + 2, y: top, yaw: a, guard: true });
    // Heads that spout the rain off the walk.
    for (const s of [-1, 1]) put(head, carved, beside(x, z, a, s * side * 0.36, side * 0.5), Y + 17, 4, 4, 6, { ry: a });
  });
  // Bastions that stand lower on the seaward rock, tied to the wall by flying piers.
  for (const [k, l, out] of [[8, 0, 30], [0, 1, 26], [7, 8, 28]]) {
    const [p, q] = [wall[k], wall[l]];
    const [mx, mz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const a = Math.atan2(mx - middle[0], mz - middle[1]);
    const [x, z] = beside(mx, mz, a, 0, out);
    const y = Math.min(Y - 14, ground(x, z) + 4);
    const top = horned(x, z, a, { side: 17, high: Y - y + 13, y, foot: 40 });
    const [bx, bz] = beside(mx, mz, a, 0, 2);
    stage.bridge([bx, Y + 13, bz], [x, top, z], { wide: 4.5, thick: 2 });
  }

  // ---------- The keep and its smaller towers ----------
  {
    const [x, z] = citadel.center;
    const a = rad(62);
    const top = horned(x, z, a, { side: 43, high: citadel.height - 2, y: Y, foot: 14, keep: true, lit: 0.62 });
    // Fire pots in the corners of the crown: ships steer by them.
    for (let k = 0; k < 4; k++) {
      const [bx, bz] = beside(x, z, a + (k * Math.PI) / 2, 17, 17);
      stage.brazier(bx, bz, 2.4, top);
      const b = a + (k * Math.PI) / 2;
      stage.banner(...((p) => [p[0], Y + 56, p[1]])(beside(x, z, b, 0, 19.9)), b, 7, 25, k % 2 ? red : mat.banner);
      for (const u of [-9, 9]) put(head, carved, beside(x, z, b, u, 21.5), Y + 73, 8, 8, 12, { ry: b });
    }
    // Its door: a stair, a deep arch, two dragons of stone on guard.
    const b = a;
    for (let k = 0; k < 14; k++) put(kit.box, mat.paving, beside(x, z, b, 0, 36 - k * 0.9), Y - 1, 15, 1.35 + k * 0.38, 1, { ry: b });
    put(kit.box, mat.paving, beside(x, z, b, 0, 21.5), Y - 1, 15, 6.4, 6, { ry: b });
    put(shapes.arch(0.26, 0.44, 0.74, true), mat.dark, beside(x, z, b, 0, 21), Y + 5.3, 13, 16, 5, { ry: b });
    put(kit.box, mat.timber, beside(x, z, b, 0, 22.2), Y + 5.3, 7, 10.8, 0.6, { ry: b });
    for (const s of [-1, 1]) {
      stage.statue(beast, carved, ...beside(x, z, b, s * 14, 33), b, 1.15, { y: Y, wide: 6 });
      stage.torch(...((p) => [p[0], Y + 11, p[1]])(beside(x, z, b, s * 5, 23.4)), b, 1.5);
      people.standing.push({ x: beside(x, z, b, s * 4.6, 25)[0], z: beside(x, z, b, s * 4.6, 25)[1], y: Y + 5.4, yaw: b, guard: true });
    }
    // Lower towers and steep roofs crowd round its foot.
    for (const [tx, tz, side, high, t] of [[-388, 552, 21, 76, 1.2], [-358, 510, 17, 55, 0.7], [-322, 512, 14, 41, 0.4], [-402, 586, 14, 48, 1.6], [-350, 604, 16, 36, 2.6]]) horned(tx, tz, t, { side, high, y: Y, foot: 16, lit: 0.6 });
    stage.hall(-374, 532, 0.9, 24, 14, 24, { y: Y, bays: 3, door: false, chimneys: 1, rise: 13 });
    stage.hall(-339, 511, 0.3, 26, 11, 19, { y: Y, bays: 3, door: false, chimneys: 1, rise: 11 });
    stage.hall(-396, 570, 1.5, 24, 12, 17, { y: Y, bays: 3, door: false, chimneys: 2, rise: 11 });
    for (const t of layout.towers) {
      const y = horned(...t.at, rad(t.facing_deg), { side: t.side, high: t.high, y: Y, foot: 18, lit: 0.6 });
      if (t.side > 20) {
        const f = Math.atan2(x - t.at[0], z - t.at[1]);
        const [p, q] = [beside(...t.at, f, 0, t.side * 0.35), beside(x, z, f, 0, -17)];
        stage.bridge([p[0], Y + 44, p[1]], [q[0], Y + 47, q[1]], { wide: 5, thick: 1.6, roofed: true });
      } else stage.brazier(...t.at, 1.2, y);
    }
  }

  // ---------- The great hall ----------
  const A = rad(vault.yaw_deg);
  {
    const [x, z] = vault.center;
    const { length: L, width: W, height: H } = vault;
    const at = (u, v) => beside(x, z, A, u, v);
    const size = { wide: W, high: H, thick: 2.4 };
    const [bay, rib, end, spike] = [vaultBay(THREE, kit, size), vaultBay(THREE, kit, { ...size, proud: 1.1 }), vaultWall(THREE, kit, size), fin(THREE, kit)];
    const N = 12;
    const step = L / N;
    put(kit.box, mat.paving, at(0, 1), Y - 2, W + 5, 2.08, L + 8, { ry: A });
    for (let k = 0; k < N; k++) {
      const v = (k + 0.5) * step - L / 2;
      put(bay, mat.roof, at(0, v), Y, 1, 1, step + 0.02, { ry: A });
      put(rib, mat.dark, at(0, v + step / 2 - 0.6), Y, 1, 1, 1.5, { ry: A });
      const tall = 3.2 + 3.6 * Math.sin((Math.PI * (k + 1)) / (N + 1));
      put(spike, mat.stone, at(0, v), Y + H + 0.3, tall * 0.8, tall, tall, { ry: A });
      for (const s of [-1, 1]) {
        // Ribs come down as claws; between them glow the windows.
        put(shapes.column(4, 0.45), mat.dark, at(s * (W / 2 + 1.6), v + step / 2 - 0.6), Y - 3, 5, 17, 3, { ry: A + Math.PI / 4 });
        put(kit.box, mat.embers, at(s * (W / 2 - 2.35), v - 0.4), Y + 3.4, 0.5, 4.6, 0.8, { ry: A, shadow: false });
        if (k % 2) {
          put(shapes.column(8, 0.8), mat.dark, at(s * (W / 2 - 4), v), Y, 2, 10, 2);
          put(shapes.column(8, 1.7), mat.trim, at(s * (W / 2 - 4), v), Y + 10, 1.7, 1.6, 1.7);
        } else stage.brazier(...at(s * (W / 2 - 4.4), v), 1.3, Y + 0.08);
      }
    }
    put(end, mat.stone, at(0, -L / 2 + 0.6), Y, 1, 1, 1.6, { ry: A });
    // The seat of its lords, cut from the rock, and a long table of dark wood before it.
    for (let k = 0; k < 4; k++) put(kit.box, mat.trim, at(0, -L / 2 + 6 - k * 0.8), Y, 14 - k * 1.6, 0.4 + k * 0.4, 8 - k * 1.2, { ry: A });
    put(shapes.column(4, 0.5), mat.dark, at(0, -L / 2 + 3), Y + 1.6, 6, 8, 3.4, { ry: A + Math.PI / 4 });
    put(kit.box, mat.dark, at(0, -L / 2 + 4.6), Y + 1.6, 3, 1.3, 2, { ry: A });
    for (const s of [-1, 1]) {
      put(head, carved, at(s * 2.6, -L / 2 + 4), Y + 4, 3, 3, 4, { ry: A });
      stage.banner(...((p) => [p[0], Y + 18, p[1]])(at(s * 7, -L / 2 + 1.2)), A, 4, 13, red);
      people.standing.push({ x: at(s * 5.6, -L / 2 + 5)[0], z: at(s * 5.6, -L / 2 + 5)[1], y: Y + 0.1, yaw: A, guard: true });
    }
    put(kit.box, mat.timber, at(7.4, -L / 2 + 17), Y + 1, 3.4, 0.3, 13, { ry: A });
    for (const v of [-5, 0, 5]) put(kit.box, mat.wood, at(7.4, -L / 2 + 17 + v), Y, 2.4, 1, 0.7, { ry: A });
    // The head round the door.
    put(mouth(THREE, kit, { wide: W - 6, high: H - 7 }), carved, at(0, L / 2 - 1), Y, 1, 1, 1, { ry: A });
    for (const s of [-1, 1]) {
      put(shapes.dome('round'), mat.embers, at(s * 6.4, L / 2 + 5.8), Y + H - 6.4, 1.7, 1.3, 1.7, { ry: A, shadow: false });
      stage.brazier(...at(s * 21, L / 2 + 6), 2, Y);
      people.standing.push({ x: at(s * 13, L / 2 + 13)[0], z: at(s * 13, L / 2 + 13)[1], y: Y, yaw: A, guard: true });
    }
    // The tail winds away along the wall.
    let [tx, tz] = at(0, -L / 2);
    let way = A + Math.PI;
    for (let k = 0; k < 15; k++) {
      const w = 0.72 * (1 - k / 15.5) ** 1.15;
      way += 0.075;
      tx += Math.sin(way) * 4;
      tz += Math.cos(way) * 4;
      add(end, mat.roof, tx, Y, tz, w, w, 4.5, { ry: way });
      if (k % 2 === 0) add(rib, mat.dark, tx, Y, tz, w, w, 1.1, { ry: way });
      add(spike, mat.stone, tx, Y + H * w, tz, 3.4 * w + 0.6, 3.8 * w + 0.7, 4 * w + 0.6, { ry: way + Math.PI });
    }
    // One walks in: the space between the walls, and out to the front of the jaws.
    stage.passages.push({ x: at(0, 11)[0], z: at(0, 11)[1], a: A, w: W / 2 - 3, d: L / 2 + 10, floor: Y + 0.08, ceiling: Y + H - 5 });
  }

  // ---------- The gate ----------
  {
    const [x, z] = gate.at;
    const a = rad(gate.facing_deg);
    stage.gatehouse(x, z, a, { y: Y, high: 24, wide: 11, deep: 15, r: 7.5, n: 4, towers: 22 });
    for (const s of [-1, 1]) {
      horned(...beside(x, z, a, s * 14.8, 1.8), a, { side: 17, high: 37, y: Y, foot: 22 });
      put(head, carved, beside(x, z, a, s * 14.8, 10), Y + 22, 9, 9, 13, { ry: a });
      stage.brazier(...beside(x, z, a, s * 9, 15), 1.6, Y);
    }
    put(head, carved, beside(x, z, a, 0, 7), Y + 18, 9, 9, 12, { ry: a });
    // The head above the arch reaches far out over the road.
    stage.passages.push({ x: x + 15, z, a, w: 5, d: 9, floor: Y, ceiling: Y + 15 });
    people.routes.push([[-70, 540], [-108, 546], [-150, 544], [-206, 540]]);
  }

  // ---------- The yard ----------
  {
    const [x, z] = court.center;
    for (let k = 0; k < 6; k++) {
      const a = rad(gate.facing_deg) + 0.52 + (k * Math.PI) / 3;
      const p = beside(x, z, a, 0, court.radius + 12);
      if (Math.hypot(p[0] - vault.center[0], p[1] - vault.center[1]) > 52) stage.brazier(...p, 1.8, Y);
    }
    // Houses stand with their backs to the wall, small roofs close together.
    stage.hall(-248, 428, 0, 46, 12, 10, { y: Y, bays: 7 });
    stage.hall(-302, 424, 0.12, 26, 11, 13, { y: Y, bays: 4, chimneys: 1 });
    stage.hall(-196, 446, -0.55, 28, 10, 7, { y: Y, bays: 4 });
    stage.hall(-368, 452, 0.6, 30, 12, 9, { y: Y, bays: 5 });
    stage.hall(-164, 476, -1, 18, 9, 6, { y: Y, bays: 3 });
    stage.hall(-196, 648, A + Math.PI / 2 + Math.PI, 32, 12, 9, { y: Y, bays: 5, chimneys: 4 });
    stage.hall(-166, 612, -1.5, 22, 10, 7, { y: Y, bays: 3 });
    stage.hall(-226, 690, Math.PI + 0.25, 24, 10, 8, { y: Y, bays: 4 });
    stage.hall(-338, 648, 2.4, 22, 10, 11, { y: Y, bays: 3 });
    stage.hall(-428, 566, 1.6, 26, 11, 8, { y: Y, bays: 4 });
    // A second, higher row behind the first, round the open court.
    stage.hall(-276, 456, 0.1, 30, 13, 15, { y: Y, bays: 4, rise: 12 });
    stage.hall(-160, 508, -1.3, 20, 11, 12, { y: Y, bays: 3, rise: 10 });
    stage.hall(-196, 602, A + Math.PI / 2 + Math.PI, 26, 12, 14, { y: Y, bays: 4, rise: 11 });
    stage.hall(-214, 672, A + Math.PI / 2 + Math.PI, 24, 12, 13, { y: Y, bays: 3, rise: 11 });
    stage.hall(-330, 672, 2.7, 26, 12, 15, { y: Y, bays: 4, rise: 12 });
    for (const [tx, tz, side, high, t] of [[-300, 442, 12, 34, 0.1], [-176, 582, 12, 31, -1.4], [-180, 666, 13, 37, -2], [-316, 700, 14, 44, 2.9]]) horned(tx, tz, t, { side, high, y: Y, foot: 10, lit: 0.6 });
    for (const [px, pz, r, h] of [[-276, 432, 5, 22], [-214, 434, 4.4, 17], [-404, 640, 6, 24], [-150, 640, 5, 19], [-346, 436, 4.6, 20]]) stage.tower(px, pz, r, Y, h, { n: 6, top: 'cone', foot: 3, pitch: 2.4 });
    // The sept, seven sided, its windows lit.
    const [sx, sz] = layout.sept;
    stage.tower(sx, sz, 9, Y, 14, { n: 7, a: 1.9, top: 'cone', foot: 3, material: mat.trim, pitch: 1.8, lit: false });
    for (let k = 0; k < 7; k++) {
      const a = 1.9 + (k / 7) * Math.PI * 2;
      const [wx, wz] = [sx + Math.sin(a) * 8.2, sz + Math.cos(a) * 8.2];
      if (k) stage.slit(wx, Y + 3.4, wz, a, 2, 8);
      else add(kit.box, mat.timber, wx, Y, wz, 3, 5, 0.6, { ry: a });
    }
    // The garden behind low walls: dark pines out of the wind.
    const [gx, gz] = layout.garden;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      if (k !== 2) add(kit.box, mat.dark, gx + Math.sin(a) * 17, Y - 1, gz + Math.cos(a) * 17, 6.8, 3, 0.9, { ry: a });
    }
    for (let k = 0; k < 14; k++) {
      const [a, r] = [k * 2.4, 3.6 * Math.sqrt(k + 0.5)];
      trees.push({ x: gx + Math.sin(a) * r, z: gz + Math.cos(a) * r, size: 0.42 + 0.22 * dice(k, 7), kind: k % 4 ? TREE.pine : TREE.cypress });
    }
    stage.well(-182, 566, Y);
    for (const [px, pz, n] of [[-234, 442, 6], [-190, 462, 5], [-176, 628, 6], [-352, 468, 5], [-184, 662, 6]]) stage.crates(px, pz, n);
    for (const [px, pz, n] of [[-262, 442, 6], [-180, 636, 6], [-404, 548, 4]]) stage.barrels(px, pz, n);
    stage.woodpile(-214, 640, 1.2, 4);
    people.routes.push([[-160, 545], [-196, 574], [-218, 590], [-226, 640]], [[-170, 530], [-186, 484], [-236, 474], [-292, 470]], [[-262, 460], [-280, 520], [-300, 545]], [[-380, 470], [-404, 530], [-406, 590]], [[-240, 540], [-270, 500], [-340, 466]]);
    people.carts.push({ x: -168, z: 562, ry: 0.7 }, { x: -206, z: 456, ry: 2 });
    for (let k = 0; k < 8; k++) people.standing.push({ x: -256 + (k % 4) * 5, z: 476 + (k >> 2) * 5, yaw: (k >> 2) * Math.PI, guard: true });
  }

  // ---------- The stair ----------
  {
    for (let s = 1; s < stair.length; s++) {
      const [p, q] = [stair[s - 1], stair[s]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const a = Math.atan2(q[0] - p[0], q[1] - p[1]);
      const steps = Math.max(1, Math.round(Math.abs(q[2] - p[2]) / 0.34));
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        add(kit.box, mat.paving, p[0] + (q[0] - p[0]) * t, p[2] + ((q[2] - p[2]) * (k + 0.4)) / steps - 2.4, p[1] + (q[1] - p[1]) * t, 6.6, 2.5, long / steps + 0.25, { ry: a });
      }
      walk([[p[0], p[1]], [q[0], q[1]]], 5.4, ({ x, z, length }) => {
        const t = Math.hypot(x - p[0], z - p[1]) / long;
        const y = p[2] + (q[2] - p[2]) * t;
        for (const side of [-1, 1]) {
          const [wx, wz] = beside(x, z, a, side * 3.9, 0);
          add(kit.box, mat.stone, wx, y - 7, wz, 1.3, 8.7, length + 0.3, { ry: a });
          add(kit.box, mat.trim, wx, y + 1.7, wz, 1.6, 0.3, length + 0.3, { ry: a });
          add(fang, mat.stone, wx, y + 2, wz, 1.6, 1.5, 1.1, { ry: a + (side * Math.PI) / 2 });
        }
      });
    }
    stair.slice(1, -1).forEach(([x, z, y], i) => {
      const [p, q] = [stair[i], stair[i + 2]];
      const a = Math.atan2(q[0] - p[0], q[1] - p[1]);
      // Landings at the bends; every second one with an arch over the way.
      add(shapes.column(8), mat.stone, x, y - 9, z, 12, 9.05, 12);
      if (i % 2) {
        for (const s of [-1, 1]) {
          const [tx, tz] = beside(x, z, a, s * 7.4, 0);
          horned(tx, tz, a, { side: 5.4, high: 12, y, foot: 12, lit: 0 });
          stage.torch(...((v) => [v[0], y + 5, v[1]])(beside(x, z, a, s * 5, 2.8)), a, 1);
        }
        add(shapes.arch(0.36, 0.44, 0.76, true), mat.stone, x, y, z, 11, 11.5, 3.6, { ry: a });
        add(head, carved, ...((v) => [v[0], y + 9, v[1]])(beside(x, z, a, 0, 1.6)), 4, 4, 6, { ry: a });
        stage.passages.push({ x, z, a, w: 3.4, d: 9, floor: y + 0.05, ceiling: y + 8.4 });
      } else stage.brazier(...beside(x, z, a, 4.4, 0), 1.1, y);
    });
    people.routes.push(stair.map(([x, z]) => [x, z]));
  }

  // ---------- The gate on the beach ----------
  {
    const [x, z] = beach.gate;
    const a = rad(beach.facing_deg);
    const y = stair.at(-1)[2] - 0.2;
    // Terraces of rough blocks lie against the cliff on both sides.
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      put(kit.box, k % 2 ? mat.stone : mat.dark, beside(x, z, a, s * (34 - k * 1.5), -4 - k * 6), y - 8, 40 - k * 5, 15 + k * 7, 9, { ry: a });
      for (let i = 0; i < 6 - k; i++) put(fang, mat.stone, beside(x, z, a, s * (18 + i * 6.2 + k), -0.6 - k * 6), y + 7 + k * 7, 2.2, 2.2, 1.4, { ry: a });
    }
    for (const s of [-1, 1]) {
      horned(...beside(x, z, a, s * 11.4, 1), a, { side: 14, high: 25, y, foot: 12 });
      put(head, carved, beside(x, z, a, s * 11.4, 7.4), y + 13, 9, 9, 13, { ry: a });
      stage.banner(...((p) => [p[0], y + 19, p[1]])(beside(x, z, a, s * 6.4, 5.4)), a, 2.2, 9, red);
      stage.brazier(...beside(x, z, a, s * 6, 13), 1.6);
      stage.statue(beast, carved, ...beside(x, z, a, s * 15, 19), a, 0.8, { wide: 5 });
      people.standing.push({ x: beside(x, z, a, s * 4, 10)[0], z: beside(x, z, a, s * 4, 10)[1], yaw: a, guard: true });
    }
    put(shapes.arch(0.3, 0.42, 0.72, true), mat.stone, [x, z], y, 13, 17, 9, { ry: a });
    for (let i = 0; i < 4; i++) put(fang, mat.stone, beside(x, z, a, -4.5 + i * 3, 4), y + 17, 2, 2.4, 1.3, { ry: a });
    stage.passages.push({ x, z, a, w: 3.6, d: 7.5, floor: y + 0.1, ceiling: y + 11 });
    for (let k = 0; k < 9; k++) put(kit.box, mat.paving, beside(x, z, a, 0, 6 + k * 1.1), y - 3 - k * 0.36, 9 + k * 0.5, 3, 1.3, { ry: a });
    people.routes.push([[148, 900], [170, 930], [230, 940], [276, 920]], [[146, 902], [110, 936], [60, 950]]);
  }

  const birds = [ravens(THREE, kit, [layout.towers[1].at[0], Y + 62, layout.towers[1].at[1]], 30, 40), ravens(THREE, kit, [-520, 60, 700], 60, 170, '#e4e6e4')];
  const module = stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 11,
    anchors: Object.fromEntries(['crown', 'dragon_court', 'throne_hall'].map((id) => [id, kit.anchor(layout, id)])),
    update(dt, camera, time) {
      for (const fly of birds) fly(time);
    },
  });
  softly([], soft, module);
  return module;
}
