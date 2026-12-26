// The pirates: their lair between the two hills with its seat of wreckage, dens in the cliff, stairs of driftwood that
// climb it, huts under upturned boats, an old broken tower, a catapult and a look-out on a pillar of rock.
import { createHollow } from '../../builder/hollow.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { beam, trebuchet } from '../castleblack/parts.js';
import { seahorse } from '../driftmark/parts.js';
import { whaleGate } from '../gulltown/parts.js';
import { ravens } from '../oldtown/parts.js';
import { fishRack, ropeBridge } from '../pyke/parts.js';
import { boatHut, crab, hedgehog, pale, PIRATE_CLOTHS, PIRATES } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 421 } = {}) {
  const { palette: P, caves, horns, lair, watch, barricades } = layout;
  const stage = createStage(THREE, {
    id: 'stepstones-lair', terrain, quality, seed, course: 0.9, moss: 0.5,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#8d7a62', roof: P.roof, timber: '#75603f', wood: P.wood, banner: P.pirate, glow: P.glow },
  });
  const { kit, mat, shapes, add, beside, ground, flames, people, near } = stage;
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.85 });
  const log = kit.material({ color: '#7d684c', vertexColors: true, roughness: 0.95 });
  const trunk = pale(THREE, kit);
  const spikes = hedgehog(THREE, kit);
  const sign = kit.own(crab(THREE, kit).clone().rotateX(-Math.PI / 2).rotateY(Math.PI)); // seen from above, claws up
  const cloth = kit.material({ color: '#c2a878', side: THREE.DoubleSide, roughness: 0.95 });
  const blood = kit.material({ color: P.crab, vertexColors: true, roughness: 0.7 });
  /** Their banner: sailcloth with a red crab. */
  const colours = (x, y, z, a, w, h) => {
    stage.banner(x, y, z, a, w, h, cloth);
    const [px, pz] = beside(x, z, a, 0, 0.36);
    add(sign, blood, px, y - h * 0.48, pz, w * 0.86, w * 0.86, 0.6, { ry: a, shadow: false });
  };
  const pole = (x, z, a, high = 11, w = 2.6) => {
    const y = ground(x, z);
    add(kit.cylinder, mat.timber, x, y - 0.8, z, 0.24, high + 1.2, 0.24);
    add(kit.box, mat.timber, x, y + high - 0.1, z, w + 0.4, 0.16, 0.16, { ry: a });
    colours(x, y + high, z, a, w, w * 2.5);
  };

  // ---------- Caves ----------
  const hollow = createHollow(THREE, stage, terrain, { stone: '#a98d7c', glow: '#d08a5a' });
  const spaces = caves.map((c) => hollow(c, c.water ? '#8f958a' : '#a88372', '#8a7264'));
  const [den, northDen, southDen, seaCave] = spaces;
  const inside = (space, u, v) => {
    const [x, z] = space.place(u, v);
    return [x, space.floorAt(v), z];
  };
  // Bare trodden floors; in the sea cave there is water.
  const sand = kit.clay({ color: '#a68a66', roughness: 1, emissive: '#6b3a18', emissiveIntensity: 0.22 }, { size: 5, weather: 0.6 });
  // Rock hangs over that water, so it mirrors next to nothing of the sky.
  const pool = kit.material({ color: '#124a4e', roughness: 0.3, envMapIntensity: 0.05 });
  const slab = kit.own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  spaces.forEach((space, k) => {
    const cave = caves[k];
    for (let v = 1; v < cave.deep; v += 4) {
      const [x, z] = space.place(0, v + 2);
      const y = cave.water ? 0.16 : space.floorAt(v + 2) + 0.03;
      add(slab, cave.water ? pool : sand, x, y, z, space.half(v + 2) * 2 + 3, 1, 4.05, { ry: space.a, shadow: false, rx: cave.water ? 0 : Math.atan((space.floorAt(v + 3) - space.floorAt(v + 1)) / 2) });
    }
  });

  // ---------- The lair ----------
  {
    const a = den.a;
    const cave = caves[0];
    // Jaws of a whale stand before the mouth. Nothing holds on to them: dragons go in and out here.
    const jaws = kit.mesh(whaleGate(THREE, kit), kit.material({ color: '#efe7d2', vertexColors: true, roughness: 0.7 }), ...((p) => [p[0], lair.floor - 0.6, p[1]])(beside(...cave.at, a, 0, 13)));
    jaws.scale.set(70, 47, 48);
    jaws.rotation.y = a;
    jaws.userData.soft = true;
    // Ramparts of trunks on both sides of the way in, with a walk behind the points.
    for (const s of [-1, 1]) {
      for (let k = 0; k < 15; k++) {
        const [x, z] = beside(...cave.at, a, s * (29 + k * 1.05), 34 - k * 0.5);
        add(trunk, log, x, ground(x, z) - 1, z, 1.08, 6.4 + 0.9 * dice(k, s), 1.08, { ry: k, rz: s * 0.03, color: new THREE.Color().setScalar(0.8 + 0.4 * dice(k, 4)) });
      }
      const from = beside(...cave.at, a, s * 29, 32);
      const to = beside(...cave.at, a, s * 43, 25.4);
      beam(stage, [from[0], lair.floor + 3.6, from[1]], [to[0], lair.floor + 3.6, to[1]], 0.24, mat.wood, 1.9);
      for (const t of [0.15, 0.5, 0.85]) {
        const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
        add(kit.cylinder, mat.timber, x, lair.floor - 1, z, 0.3, 4.7, 0.3);
        if (t !== 0.5) people.standing.push({ x, z, y: lair.floor + 3.75, yaw: a, guard: true });
      }
      pole(...beside(...cave.at, a, s * 29, 38), a, 13, 3.6);
      stage.brazier(...beside(...cave.at, a, s * 26, 30), 1.4);
      for (let k = 0; k < 4; k++) add(spikes, painted, ...((p) => [p[0], ground(...p), p[1]])(beside(...cave.at, a, s * (30 + k * 5), 42 + k)), 1.1, 1.1, 1.1, { ry: a + 0.2 * k * s });
    }
    // The seat: ribs of ships, a prow behind it, and the sea-horse that was once on another prow.
    const [tx, ty, tz] = inside(den, 0, cave.deep - 24);
    const at = (u, v, h) => [...((p) => [p[0], ty + h, p[1]])(beside(tx, tz, a, u, v))];
    for (let k = 0; k < 3; k++) add(kit.box, mat.wood, ...at(0, -k * 0.9, k * 0.45 - 0.3), 11 - k * 1.8, 0.75, 7 - k * 1.6, { ry: a });
    add(kit.box, mat.timber, ...at(0, -1.8, 1.3), 2.3, 0.9, 1.8, { ry: a });
    for (let k = -4; k <= 4; k++) add(kit.box, mat.timber, ...at(k * 0.42, -2.9, 1), 0.34, 6.2 - Math.abs(k) * 0.62, 0.3, { ry: a, rz: -k * 0.13, rx: -0.1 });
    for (const s of [-1, 1]) {
      add(kit.box, mat.wood, ...at(s * 1.25, -1.7, 2.2), 0.4, 0.3, 2, { ry: a });
      beam(stage, at(s * 3.4, -2, 0), at(s * 4.8, -3, 9), 0.42);
      beam(stage, at(s * 4.8, -3, 9), at(s * 0.6, -3.6, 13), 0.36);
      flames.push([...at(s * 4.2, 0.4, 1.7), 0.8].flat());
      add(shapes.column(8, 1.4), mat.metal, ...at(s * 4.2, 0.4, 0), 1.1, 1.7, 1.1);
    }
    colours(...at(0, -3.2, 12), a, 4.6, 6);
    add(seahorse(THREE, kit), kit.material({ color: '#c9d2ce', vertexColors: true, roughness: 0.5 }), ...at(7.6, 1.6, -0.2), 3.2, 3.2, 3.2, { ry: a - 0.6, rz: 0.42 });
    people.standing.push({ x: at(0, 3, 0)[0], z: at(0, 3, 0)[2], y: ty + 0.02, yaw: a });
    // Plunder along the walls, fires, hammocks between posts.
    for (let v = 22; v < cave.deep - 20; v += 7) for (const s of [-1, 1]) {
      const w = den.half(v) - 4.4;
      const [x, y, z] = inside(den, s * w, v);
      if (v % 21 === 1) {
        flames.push([x, y + 0.2, z, 1]);
        for (let i = 0; i < 7; i++) add(shapes.rock(i), mat.dark, x + Math.sin(i * 0.9) * 1.2, y, z + Math.cos(i * 0.9) * 1.2, 0.7, 0.5, 0.7);
        for (const k of [0, 1, 2]) people.standing.push({ x: x + Math.sin(k * 2 + v) * 2.4, z: z + Math.cos(k * 2 + v) * 2.4, y, yaw: k * 2 + v + 3.14 });
        continue;
      }
      if (v % 14 === 8) {
        const [p, q] = [inside(den, s * w, v - 2), inside(den, s * w, v + 2)];
        for (const c of [p, q]) add(kit.cylinder, mat.timber, c[0], c[1] - 0.3, c[2], 0.24, 3, 0.24);
        for (let i = 0; i < 5; i++) add(kit.box, cloth, p[0] + ((q[0] - p[0]) * (i + 0.5)) / 5, y + 1 + 0.16 * (i - 2) ** 2, p[2] + ((q[2] - p[2]) * (i + 0.5)) / 5, 1, 0.08, 0.95, { ry: a, rx: (i - 2) * 0.3 });
        continue;
      }
      near.add(x, y, z, (put, r) => {
        for (let i = 0; i < 16; i++) {
          const [px, pz] = [x + r.range(-2, 2), z + r.range(-2.6, 2.6)];
          const size = r.range(0.6, 1.2);
          if (i % 3 === 0) put('tun', { x: px, y, z: pz, sx: 0.85, sy: 1.15, sz: 0.85, color: r.pick(['#6a4f36', '#7a5c3c', '#59432f']) });
          else if (i % 3 === 1) put('box', { x: px, y, z: pz, sx: size * 1.3, sy: size * 0.8, sz: size, ry: r() * 3, color: r.pick(['#7a5f42', '#8a6c4a', '#5f4a36', '#a5462f', '#2f7f86']) });
          else put('cone', { x: px, y, z: pz, sx: size, sy: 0.35, sz: size, color: r.pick(['#d9a83c', '#e0b94f', '#c9ccca']) });
        }
      });
    }
    for (let k = 0; k < 5; k++) {
      const [x, z] = den.place((k % 2 ? 1 : -1) * 9, 24 + k * 20);
      const top = caves[0].floor + den.height(24 + k * 20) * 0.86;
      add(kit.cylinder, mat.metal, x, top - 11, z, 0.06, 11, 0.06, { shadow: false });
      add(shapes.hoop(12), mat.metal, x, top - 11.2, z, 2.4, 0.3, 2.4);
      for (let i = 0; i < 4; i++) flames.push([x + Math.sin(i * 1.571) * 1.1, top - 10.9, z + Math.cos(i * 1.571) * 1.1, 0.34]);
    }
    people.routes.push([den.place(0, 20), den.place(-3, 95)], [den.place(5, 14), beside(...cave.at, a, 6, 46)]);
  }
  // The smaller dens: a fire, stores and those who sleep there.
  for (const [k, space] of [[1, northDen], [2, southDen]]) {
    const cave = caves[k];
    const [x, y, z] = inside(space, 0, cave.deep * 0.62);
    flames.push([x, y + 0.2, z, 1.3]);
    for (let i = 0; i < 8; i++) add(shapes.rock(i), mat.dark, x + Math.sin(i * 0.785) * 1.4, y, z + Math.cos(i * 0.785) * 1.4, 0.8, 0.5, 0.8);
    for (let i = 0; i < 5; i++) people.standing.push({ x: x + Math.sin(i * 1.2) * 3, z: z + Math.cos(i * 1.2) * 3, y, yaw: i * 1.2 + 3.14, guard: i === 2 });
    for (const s of [-1, 1]) {
      stage.brazier(...space.place(s * (cave.wide / 2 + 1.5), -5), 0.8);
      const [bx, by, bz] = inside(space, s * (space.half(cave.deep * 0.4) - 3), cave.deep * 0.4);
      near.add(bx, by, bz, (put, r) => {
        for (let i = 0; i < 12; i++) put(i % 2 ? 'tun' : 'box', { x: bx + r.range(-1.6, 1.6), y: by, z: bz + r.range(-1.6, 1.6), sx: 0.9, sy: 1, sz: 0.9, ry: r() * 3, color: r.pick(['#6a4f36', '#7a5c3c', '#8a6c4a']) });
      });
    }
    pole(...space.place(cave.wide / 2 + 4, -8), space.a, 9, 2.2);
  }
  // Lamps along the walls of the sea cave, and a landing at its end.
  for (let v = 16; v < 80; v += 16) for (const s of [-1, 1]) {
    const [x, z] = seaCave.place(s * (seaCave.half(v) - 2), v);
    flames.push([x, 4.4, z, 0.5]);
    add(kit.cylinder, mat.timber, x, -4, z, 0.24, 8.3, 0.24);
  }
  for (let v = 66; v < 86; v += 4) add(kit.box, mat.wood, ...((p) => [p[0], 1.3, p[1]])(seaCave.place(0, v)), 16, 0.3, 4.1, { ry: seaCave.a });
  for (let k = 0; k < 6; k++) {
    const [x, z] = seaCave.place(-6 + k * 2.4, 74 + (k % 2) * 5);
    add(k % 2 ? kit.cylinder : kit.box, k % 2 ? mat.timber : mat.wood, x, 1.6, z, 1.2, 1.3, 1.2, { ry: k });
    if (k % 3 === 0) people.standing.push({ x: x + 1.6, z, y: 1.62, yaw: seaCave.a + k });
  }

  // ---------- Stairs of driftwood up the cliff ----------
  /** Where the face is `y` high on the line z; it rises towards the west. */
  const face = (y, z) => {
    let x = -60;
    while (x > -320 && ground(x, z) < y) x -= 0.5;
    return x + 2.4;
  };
  const climb = (z0, z1, from, to, flights) => {
    let last = null;
    for (let k = 0; k <= flights; k++) {
      const y = from + ((to - from) * k) / flights;
      const z = k % 2 ? z1 : z0;
      const p = [face(y + 0.5, z), y, z];
      add(kit.box, mat.wood, p[0], y - 0.2, z, 4.4, 0.24, 4.4);
      for (const [u, v] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8]]) add(kit.cylinder, mat.timber, p[0] + u, ground(p[0] + u, z + v) - 1, z + v, 0.3, Math.max(1, y - ground(p[0] + u, z + v) + (u > 0 ? 2.2 : 0.8)), 0.3);
      if (last) {
        beam(stage, last, p, 0.2, mat.wood, 1.9);
        for (const u of [-0.95, 0.95]) beam(stage, [last[0] + u, last[1] + 1.05, last[2]], [p[0] + u, p[1] + 1.05, p[2]], 0.12);
        const steps = Math.round(Math.hypot(p[1] - last[1], p[2] - last[2]) / 0.8);
        for (let i = 1; i < steps; i++) {
          const q = last.map((v, n) => v + ((p[n] - v) * i) / steps);
          add(kit.box, mat.timber, q[0], q[1] + 0.08, q[2], 1.9, 0.16, 0.34);
          if (i % 5 === 0) add(kit.cylinder, mat.timber, q[0] + 0.95, ground(q[0] + 0.95, q[2]) - 1, q[2], 0.24, Math.max(1.2, q[1] - ground(q[0] + 0.95, q[2]) + 2), 0.24);
        }
      }
      if (k % 2 === 1) people.standing.push({ x: p[0], z, y: y + 0.05, yaw: 1.571, guard: k % 4 === 1 });
      last = p;
    }
    return last;
  };
  climb(-104, -80, 6, 57, 6);
  climb(58, 84, 6, 57, 6);
  climb(322, 346, 6, 57, 6);

  // ---------- Huts on the heights ----------
  const huts = [0, 1, 2].map((n) => boatHut(THREE, kit, n));
  [[-300, 60, 0.4], [-322, 100, 1.7], [-352, 44, 2.6], [-296, -96, -0.5], [-336, -126, 0.9], [-370, -60, 1.9], [-262, 40, 0.1], [-352, 160, 2.2], [-440, 40, 1.2], [-452, 100, 0.3]].forEach(([x, z, a], k) => {
    add(huts[k % 3], painted, x, ground(x, z) - 0.25, z, 1.15, 1.15, 1.15, { ry: a });
    stage.smoke(...((p) => [p[0], ground(x, z) + 7.4, p[1]])(beside(x, z, a, 3.6, 0.7)), { rise: 26, size: [1, 10], count: 7 });
    const [fx, fz] = beside(x, z, a, -1, 7);
    people.standing.push({ x: fx, z: fz, yaw: a + 2.6 }, { x: fx + 1.4, z: fz + 0.6, yaw: a - 1.8, guard: k % 2 === 0 });
    if (k % 3 === 0) fishRack(stage, ...beside(x, z, a, 9, 6), a, 7);
    if (k % 3 === 1) stage.barrels(...beside(x, z, a, -8, 4), 5);
    if (k % 3 === 2) stage.crates(...beside(x, z, a, -8, 4), 5);
  });
  const [cx, cz] = [-322, 12];
  flames.push([cx, ground(cx, cz) + 0.3, cz, 2.2]);
  for (let i = 0; i < 12; i++) add(shapes.rock(i), mat.dark, cx + Math.sin(i * 0.524) * 2.6, ground(cx, cz), cz + Math.cos(i * 0.524) * 2.6, 1, 0.7, 1);
  stage.smoke(cx, ground(cx, cz) + 2, cz, { rise: 60, size: [2, 20] });
  for (let i = 0; i < 8; i++) people.standing.push({ x: cx + Math.sin(i * 0.8) * 5, z: cz + Math.cos(i * 0.8) * 5, yaw: i * 0.8 + 3.14 });
  people.routes.push([[-330, 30], [-400, 100], [-406, 210], [-300, 206]], [[-330, 0], [-430, -70], [-428, -186], [-300, -216]], [[-90, -30], [-60, -90], [-32, -240], [-60, -380]], [[-90, -10], [-16, 60], [8, 200], [-70, 306]]);

  // ---------- The old tower on the northern hill ----------
  {
    const { at: [x, z], top: Y } = horns.north;
    // Nobody knows who built it. Its head has fallen and lies beside it.
    stage.tower(x, z, 8.6, Y, 22, { top: 'broken', foot: 6, batter: 1.1, n: 8 });
    for (let k = 0; k < 26; k++) {
      const a = 1.1 + 1.5 * dice(k, 1);
      const r = 11 + 13 * dice(k, 2);
      const w = 1 + 1.9 * dice(k, 3);
      const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      add(k % 3 ? kit.box : shapes.rock(k), mat.stone, px, ground(px, pz) - 0.3, pz, w * 1.4, w, w, { ry: k, rx: 0.3 * dice(k, 4), rz: 0.4 * dice(k, 5) });
    }
    for (let k = 0; k < 7; k++) {
      const a = 3.4 + k * 0.42;
      const [px, pz] = [x + Math.sin(a) * 22, z + Math.cos(a) * 22];
      add(kit.box, mat.dark, px, ground(px, pz) - 2, pz, 8.6, 3.2 + 2.6 * dice(k, 7), 1.7, { ry: a });
    }
    colours(...((p) => [p[0], Y + 17, p[1]])(beside(x, z, 1.571, 0, 9.4)), 1.571, 4, 11);
    stage.brazier(...beside(x, z, 1.571, 6, 16), 1.6, Y);
    for (let k = 0; k < 4; k++) people.standing.push({ x: beside(x, z, 1.571, -8 + k * 5, 19)[0], z: beside(x, z, 1.571, -8 + k * 5, 19)[1], yaw: 1.4 + 0.1 * k, guard: k % 2 === 0 });
  }

  // ---------- The catapult on the southern hill ----------
  {
    const { at: [x, z], top: Y } = horns.south;
    trebuchet(stage, x + 9, Y, z - 8, 1.571, 1.5);
    for (let k = 0; k < 15; k++) add(shapes.rock(k), mat.stone, x + 2 + (k % 5) * 1.1, Y + (k > 9 ? 0.9 : 0.1), z - 18 + Math.floor((k % 10) / 5) * 1.1, 1.1, 1, 1.1);
    for (let k = 0; k < 17; k++) {
      const a = 0.35 + k * 0.15;
      const [px, pz] = [x + Math.sin(a) * 23, z + Math.cos(a) * 23];
      add(trunk, log, px, ground(px, pz) - 1.4, pz, 1.1, 4.1 + dice(k), 1.1, { ry: k, color: new THREE.Color().setScalar(0.8 + 0.4 * dice(k, 4)) });
    }
    stage.brazier(x + 14, z + 9, 2, Y);
    stage.smoke(x + 14, Y + 3, z + 9, { rise: 70, size: [2, 22], thick: 0.5, shade: 0.4 });
    pole(x + 4, z + 15, 1.571, 12, 3.4);
    for (let k = 0; k < 4; k++) people.standing.push({ x: x + 3 + k * 2, z: z - 4 + (k % 2) * 3, yaw: 1.2 + k * 0.3, guard: k > 1 });
  }

  // ---------- The look-out on its pillar ----------
  const { at: [wx, wz], top: W, bridge } = watch;
  add(shapes.column(8), mat.wood, wx, W + 0.1, wz, 14, 0.4, 14);
  for (let k = 0; k < 4; k++) {
    const a = 0.785 + k * 1.571;
    add(kit.cylinder, mat.timber, wx + Math.sin(a) * 4.6, W - 1, wz + Math.cos(a) * 4.6, 0.4, 7.4, 0.4);
  }
  add(shapes.roof(4), mat.roof, wx, W + 6.2, wz, 12.4, 4, 12.4);
  stage.brazier(wx + 4, wz - 5, 0.9, W + 0.5);
  for (const [u, v] of [[3, 2], [-2, -3]]) people.standing.push({ x: wx + u, z: wz + v, y: W + 0.52, yaw: 1.571 - v * 0.2, guard: true });
  colours(wx + 6.4, W + 5.4, wz, 1.571, 2.6, 6);
  const ends = bridge.map(([x, z], k) => [x, k ? W + 0.4 : ground(x, z) + 0.4, z]);
  const swing = ropeBridge(THREE, kit, painted, ...ends, { sag: 7, seed: 4, wide: 2.8 });
  ends.forEach(([x, y, z], k) => { for (const s of [-1.6, 1.6]) add(kit.cylinder, mat.timber, x + (k ? 0.6 : -0.6), y - 2, z + s, 0.42, 4.4, 0.42); });

  // ---------- Across the beach ----------
  barricades.forEach(([[x0, z0], [x1, z1]], n) => {
    const long = Math.hypot(x1 - x0, z1 - z0);
    const a = Math.atan2(z1 - z0, -(x1 - x0)); // towards the sea
    for (let d = 0; d < long; d += 5.2) {
      if (dice(d, n) < 0.14) continue;
      const [x, z] = [x0 + ((x1 - x0) * d) / long + 2 * dice(n, d), z0 + ((z1 - z0) * d) / long];
      add(spikes, painted, x, ground(x, z), z, 1.05, 1.05, 1.05, { ry: a + (dice(d, n, 3) - 0.5) * 0.7 });
    }
    // A wall of trunks and sand behind each, where archers can kneel.
    if (n > 1) return;
    for (let d = 6; d < long - 6; d += 1.1) {
      if (d % 22 < 5) continue;
      const [x, z] = [x0 - 9 + ((x1 - x0) * d) / long, z0 + ((z1 - z0) * d) / long];
      add(trunk, log, x, ground(x, z) - 1, z, 1.1, 2.9 + 0.5 * dice(d), 1.1, { ry: d, rz: -0.12, color: new THREE.Color().setScalar(0.8 + 0.4 * dice(d, 4)) });
      if (Math.floor(d) % 9 === 0) people.standing.push({ x: x - 2.4, z, yaw: a, guard: true });
    }
    pole(x0 - 14, (z0 + z1) / 2, a, 10, 2.4);
  });

  const crows = ravens(THREE, kit, [-250, 158, -210], 30, 60);
  const ways = stage.passages;
  return stage.finish({
    livery: PIRATES, cloths: PIRATE_CLOTHS, perRoute: 9,
    floor: (x, z) => {
      for (const s of spaces) {
        const p = s.inside(x, z);
        if (p) return p.floor;
      }
      return ground(x, z);
    },
    update(dt, camera, time) {
      swing(time);
      crows(time);
    },
    interior(x, z) {
      for (const s of spaces) {
        const p = s.inside(x, z);
        if (p) return p;
      }
      return ways.find((p) => Math.hypot(x - p.x, z - p.z) < p.d) ?? null;
    },
  });
}
