// The castle: three walls that rise out of the water with towers at the corners, the gate and its drawbridge over the
// moat, the water gate, the wheel tower, the three-sided keep with its prow, hall, sept, godswood and yards.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { createFleet } from '../../builder/boats.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, LIVERY, trout, waterWheel, waves } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 151 } = {}) {
  const { palette: P, castle } = layout;
  const { corners: [A, B, C], yard: Y, high: H } = castle;
  const stage = createStage(THREE, {
    id: 'riverrun-castle', terrain, quality, seed, course: 0.7, moss: 1.8,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#94826d', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, trees } = stage;
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const silver = kit.material({ color: 0xffffff, vertexColors: true, metalness: 0.45, roughness: 0.42 });
  const cloth = waves(THREE, kit, P.banner, P.red);
  const fish = trout(THREE, kit);
  const wheelShape = waterWheel(THREE, kit);
  const green = kit.material({ color: 0xffffff, roughness: 0.95 });
  const water = kit.material({ color: '#2c4a48', roughness: 0.16, envMapIntensity: 0.4 });
  const rad = (deg) => (deg * Math.PI) / 180;
  const middle = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];

  /** A banner with blue and red waves and the silver trout. */
  const flag = (x, y, z, a, w, h) => {
    stage.banner(x, y, z, a, w, h, cloth);
    const [sx, sz] = beside(x, z, a, 0, 0.6);
    add(fish, silver, sx, y - h * 0.46, sz, w * 0.95, w * 0.95, 0.7, { ry: a, shadow: false });
  };
  /** A side of the castle from p to q: `at(t, out)` is a place on it, `a` looks away from the castle. */
  const side = (p, q) => {
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const long = Math.hypot(dx, dz);
    let [nx, nz] = [dz / long, -dx / long];
    if (nx * (p[0] - middle[0]) + nz * (p[1] - middle[1]) < 0) [nx, nz] = [-nx, -nz];
    return { long, a: Math.atan2(nx, nz), at: (t, out = 0) => [p[0] + dx * t + nx * out, p[1] + dz * t + nz * out] };
  };
  const [north, moat, east] = [side(A, B), side(B, C), side(C, A)];

  // ---------- Walls and towers ----------
  const [gx, gz] = castle.gate.at;
  const gateWay = rad(castle.gate.facing_deg);
  const [wx, wz] = castle.watergate;
  stage.curtain([A, B, C], { base: Y, high: H, thick: 7, foot: 16, gaps: [{ at: [gx, gz], r: 12 }, { at: [wx, wz], r: 13 }], guard: 26 });
  // The foot of the walls is green and stained as high as the floods have reached.
  for (const s of [north, east, moat]) for (let d = 3; d < s.long; d += 6) {
    const [x, z] = s.at(d / s.long, 4.6);
    if (Math.hypot(x - wx, z - wz) < 16 || Math.hypot(x - gx, z - gz) < 17) continue;
    add(kit.box, mat.dark, x, -8, z, 6.1, 13.4 + 0.6 * dice(d, s.long), 3.4, { ry: s.a, rx: 0.1 });
  }
  const tower = (x, z, r, high, options) => stage.tower(x, z, r, Y, high, { foot: 16, ...options });
  tower(...A, 13, 25, { top: 'crown' });
  tower(...C, 12.5, 27, { top: 'both', pitch: 1.3 });
  for (const [s, t, r, h, top] of [[north, 0.27, 7.5, 25, 'crown'], [north, 0.79, 7, 24, 'crown'], [east, 0.25, 7.5, 24, 'crown'], [east, 0.5, 9, 28, 'both'], [east, 0.76, 7.5, 24, 'crown'], [moat, 0.24, 7.5, 25, 'crown'], [moat, 0.76, 7.5, 25, 'crown']]) {
    const [x, z] = s.at(t, 1.5);
    tower(x, z, r, h, { top, pitch: 1.4 });
  }
  for (const [s, t] of [[north, 0.27], [east, 0.5], [east, 0.76]]) flag(...((p) => [p[0], Y + 20, p[1]])(s.at(t, s === east && t === 0.5 ? 10.9 : 9.4)), s.a, 3.6, 11);
  flag(...((p) => [p[0], Y + 20, p[1]])(beside(...A, 2.17, 0, 13.4)), 2.17, 5.4, 14);

  // ---------- The gate and the drawbridge ----------
  {
    const a = gateWay;
    const at = (u, v) => beside(gx, gz, a, u, v);
    stage.gatehouse(gx, gz, a, { y: Y, high: 21, wide: 8.4, deep: 14, r: 8, towers: 29, flags: false });
    for (const s of [-1, 1]) flag(at(s * 13.9, 9.9)[0], Y + 23, at(s * 13.9, 9.9)[1], a, 4.6, 14);
    add(fish, silver, at(0, 7.5)[0], Y + 17, at(0, 7.5)[1], 4.6, 4.6, 1.4, { ry: a });
    // Stone from the far bank, timber for the last stretch before the gate.
    const [p, m, q] = [at(0, 7), at(0, 22), at(0, 54)];
    stage.bridge([m[0], Y, m[1]], [q[0], Y, q[1]], { wide: 9, arches: 3, foot: -6, thick: 1.4 });
    stage.bridge([p[0], Y, p[1]], [m[0], Y, m[1]], { wide: 7, material: mat.wood, thick: 0.5 });
    for (const s of [-1, 1]) {
      const [cx, cz] = at(s * 3.7, 13);
      add(kit.box, mat.metal, cx, Y + 5.4, cz, 0.18, 0.18, 14.6, { ry: a, rx: 0.68 });
      stage.brazier(...at(s * 7, 58), 1.2);
    }
    stage.gatehouse(...at(0, 55), a, { y: Y, high: 11, wide: 8, deep: 7, r: 4.6, towers: 15, flags: false });
    people.routes.push([at(0, 100), at(1, 56), at(1, 30), at(1, 0), at(0, -26)], [at(-3, 80), at(-2, 40), at(-2, -10), [24, 14], [70, -10]]);
    people.carts.push({ x: at(5.5, -24)[0], z: at(5.5, -24)[1], ry: a + 0.4 }, { x: at(-9, 74)[0], z: at(-9, 74)[1], ry: a });
  }

  // ---------- Water gate ----------
  const fleet = createFleet(THREE, kit, { ground: terrain.getHeight, random, swell: 0.25 });
  {
    const a = north.a;
    const at = (u, v) => beside(wx, wz, a, u, v);
    add(shapes.arch(0.27, 0.42, 0.62, true), mat.stone, wx, -8, wz, 26, 8 + Y + H + 1, 8.5, { ry: a });
    add(kit.box, mat.trim, wx, Y + H + 0.9, wz, 26.6, 0.7, 9.4, { ry: a });
    for (const f of [-1, 1]) for (let u = -12; u <= 12; u += 2.6) add(kit.box, mat.stone, at(u, f * 4.2)[0], Y + H + 1.5, at(u, f * 4.2)[1], 1.5, 1.8, 0.8, { ry: a });
    for (const s of [-1, 1]) tower(...at(s * 14.5, 1.2), 5.4, 25, { top: 'both', pitch: 1.7 });
    // The grate hangs half drawn over the water.
    for (let u = -6; u <= 6; u += 1) add(kit.box, mat.metal, at(u, 1.4)[0], 3.4, at(u, 1.4)[1], 0.24, 10, 0.24, { ry: a });
    for (const h of [4.4, 7, 9.6]) add(kit.box, mat.metal, at(0, 1.4)[0], h, at(0, 1.4)[1], 13, 0.24, 0.3, { ry: a });
    flag(...((p) => [p[0], Y + 16, p[1]])(at(0, 4.8)), a, 3.4, 9);
    // The basin inside with its quays.
    for (const s of [-1, 1]) {
      for (let z = wz + 7; z < -97; z += 6) add(kit.box, mat.dark, wx + s * 9.6, -6, z + 1, 2.4, Y + 6.3, 6.05);
      add(kit.box, mat.paving, wx + s * 14, Y - 5, -112, 8, 5.15, 34);
      for (const z of [-124, -112, -102]) add(kit.cylinder, mat.timber, wx + s * 9.4, Y, z, 0.5, 1.3, 0.5);
      stage.crates(wx + s * 13, -116, 6);
      stage.barrels(wx + s * 13, -106, 5);
      stage.torch(wx + s * 10.8, Y + 3.4, -98, s * 1.571, 0.9);
    }
    add(kit.box, mat.paving, wx, Y - 5, -91.6, 36, 5.15, 7);
    add(kit.box, mat.dark, wx, -6, -95.4, 21.6, Y + 6.3, 2.4);
    for (let k = 0; k < 8; k++) add(kit.box, mat.paving, wx, -6, -97 - k * 0.9, 5, Y + 6 - k * 0.9, 0.95);
    for (const [x, z, y] of [[wx - 3, -112, 1.5], [wx + 3.4, -120, 1.7]]) fleet.float('boat', x, z, y, { tight: 0.5 });
    people.standing.push({ x: wx + 12, z: -110, yaw: -1.6 }, { x: wx - 12, z: -120, yaw: 1.6 }, { x: wx - 11.4, z: -101, yaw: 1.4, guard: true });
  }

  // ---------- The wheel tower ----------
  const wheels = [];
  /** A wheel of radius r at the wall of something that looks towards `a`. */
  const wheel = (x, z, a, r, speed) => {
    const m = kit.mesh(wheelShape, painted, x, r * 0.62, z);
    m.scale.set(r, r, r * 0.8);
    m.rotation.order = 'YXZ';
    m.rotation.y = a;
    m.userData.soft = true;
    wheels.push({ m, speed });
  };
  {
    const a = north.a;
    tower(...B, 12.5, 30, { top: 'crown' });
    tower(B[0] + 1, B[1] + 1, 6.4, 40, { top: 'cone', foot: 0, pitch: 2 });
    const at = (u, v) => beside(...B, a, u, v);
    // Two piers stand in the current and carry the axle.
    wheel(...at(-3, 18.6), a, 9.4, 0.42);
    for (const v of [13.4, 23.6]) {
      add(kit.box, mat.stone, at(-3, v)[0], -8, at(-3, v)[1], 5, 15.6, 2.6, { ry: a });
      add(kit.box, mat.trim, at(-3, v)[0], 7.4, at(-3, v)[1], 5.6, 0.6, 3.2, { ry: a });
    }
    add(kit.box, mat.dark, at(9, 20)[0], -8, at(9, 20)[1], 2, 10, 14, { ry: a });
    stage.hall(...at(-3, 9.8), a, 13, 9, 9, { y: Y, rise: 6, bays: 2, chimneys: 0, foot: 16, door: false });
    flag(...((p) => [p[0], Y + 24, p[1]])(beside(...B, a - 1.1, 0, 12.8)), a - 1.1, 5, 15);
  }

  // ---------- The keep ----------
  {
    const { at: [kx, kz], size: R, high: K } = castle.keep;
    const a = rad(castle.keep.facing_deg);
    /** Three-sided block with a corner towards the point where the rivers meet, moved `f` metres that way. */
    const block = (r, y, h, m = mat.stone, f = 0, top = 1) => {
      const [x, z] = beside(kx, kz, a, 0, f);
      add(shapes.column(3, top), m, x, y, z, r * 2, h, r * 2, { ry: a });
    };
    const faces = [60, 180, 300].map((d) => a + rad(d));
    block(R + 5, Y - 4, 7, mat.dark, 0, 0.9);
    block(R, Y, K);
    for (const h of [11, 21, 31]) block(R + 0.8, Y + h, 0.6, mat.trim);
    // The upper hall juts out towards the water like the bow of a ship.
    const [F, U] = [8, 37];
    for (let k = 0; k < 4; k++) block(R - 2 + k * 1.1, Y + U - 4 + k, 1.05, k % 2 ? mat.trim : mat.dark, 2 + k * 1.5);
    block(R + 1.4, Y + U, K - U + 0.4, mat.stone, F);
    block(R + 2.6, Y + K, 0.9, mat.trim, F);
    const roof = Y + K + 0.9;
    faces.forEach((b, n) => {
      // Windows in rows; those of the lord's hall are tall.
      for (let h = 3.5; h < U - 6; h += 5.4) for (let u = -18; u <= 18; u += 6) {
        const [x, z] = beside(kx, kz, b, u, R / 2 + 0.05);
        if (dice(n * 9 + u, h) > 0.2 && !(n === 1 && h < 10 && Math.abs(u) < 7)) stage.slit(x, Y + h, z, b, 1.2, 3.2);
      }
      const [ox, oz] = beside(kx, kz, a, 0, F);
      const reach = (R + 1.4) / 2;
      for (let u = -21; u <= 21; u += 5.25) stage.slit(...((p) => [p[0], Y + U + 2, p[1]])(beside(ox, oz, b, u, reach + 0.05)), b, 2.2, 8.6);
      for (let u = -25.5; u <= 25.6; u += 2.55) add(kit.box, mat.stone, ...((p) => [p[0], roof + 1.2, p[1]])(beside(ox, oz, b, u, reach + 0.1)), 1.5, 1.6, 0.9, { ry: b });
      add(kit.box, mat.stone, ...((p) => [p[0], roof, p[1]])(beside(ox, oz, b, 0, reach + 0.1)), 53, 1.25, 0.9, { ry: b });
      if (n !== 1) for (const u of [-12, 12]) flag(...((p) => [p[0], Y + 24, p[1]])(beside(kx, kz, b, u, R / 2 + 0.1)), b, 4, 13);
    });
    // Round turrets at the two corners behind; at the bow a balcony.
    for (const d of [120, 240]) {
      const [x, z] = beside(kx, kz, a + rad(d), 0, R - 3);
      stage.tower(x, z, 4.6, Y, K + 7, { top: 'cone', foot: 4, pitch: 2.4 });
    }
    const [bx, bz] = beside(kx, kz, a, 0, R + F - 2);
    add(shapes.column(8, 1.7), mat.dark, bx, Y + U - 6.4, bz, 6, 6, 6, { ry: a });
    add(shapes.column(8), mat.trim, bx, Y + U - 0.4, bz, 10.6, 0.7, 10.6, { ry: a });
    add(shapes.hoop(8), mat.stone, bx, Y + U + 0.3, bz, 10.6, 1.2, 10.6, { ry: a });
    people.standing.push({ x: beside(bx, bz, a, 1, 3)[0], z: beside(bx, bz, a, 1, 3)[1], y: Y + U + 0.3, yaw: a });
    for (let k = 0; k < 5; k++) {
      const [x, z] = beside(kx, kz, a + k * 1.257 + 0.5, 0, 11);
      people.standing.push({ x, z, y: roof, yaw: a + k * 1.257 + 0.5, guard: true });
    }
    // The door is on the side of the yard, up a stair.
    const b = faces[1];
    const d = (u, v) => beside(kx, kz, b, u, R / 2 + v);
    for (let k = 0; k < 9; k++) add(kit.box, mat.paving, d(0, 3 + (9 - k) * 0.8)[0], Y - 1, d(0, 3 + (9 - k) * 0.8)[1], 9, 1 + (k + 1) * 0.36, 0.85, { ry: b });
    add(kit.box, mat.paving, d(0, 1.8)[0], Y - 1, d(0, 1.8)[1], 9, 4.3, 4, { ry: b });
    add(shapes.arch(0.26, 0.42, 0.74, true), mat.trim, d(0, 0.5)[0], Y + 3.3, d(0, 0.5)[1], 8, 9, 2, { ry: b });
    add(kit.box, mat.timber, d(0, 0.3)[0], Y + 3.3, d(0, 0.3)[1], 4.2, 6, 1, { ry: b });
    for (const s of [-1, 1]) {
      flag(d(s * 8, 0.1)[0], Y + 23, d(s * 8, 0.1)[1], b, 4.4, 14);
      stage.brazier(...d(s * 6.5, 11), 1.4, Y);
      people.standing.push({ x: d(s * 3.4, 2.4)[0], z: d(s * 3.4, 2.4)[1], y: Y + 3.3, yaw: b, guard: true });
    }
    // A roof of slate on the middle and the pole with the trout on top.
    const [rx, rz] = beside(kx, kz, a, 0, F - 14);
    stage.tower(rx, rz, 4.2, roof, 6, { n: 8, top: 'cone', foot: 0.5, batter: 1, lit: false });
    add(kit.cylinder, mat.timber, ...((p) => [p[0], roof, p[1]])(beside(kx, kz, a, 0, R + F - 12)), 0.4, 17, 0.4);
    flag(...((p) => [p[0], roof + 16.6, p[1]])(beside(kx, kz, a, 0, R + F - 11.4)), a + 1.571, 5, 10);
  }

  // ---------- Hall, sept and yards ----------
  stage.hall(77, -84, 0, 38, 16, 12, { y: Y, rise: 12, tall: true, bays: 7, chimneys: 2 });
  for (const u of [66, 88]) flag(u, Y + 11, -75.8, 0, 2.6, 8);
  stage.hall(84, -112, 0, 24, 11, 6, { y: Y, rise: 7, bays: 4, chimneys: 4 }); // kitchens
  {
    const [sx, sz] = castle.sept;
    const glass = ['#e85a3a', '#4a8ae0', '#e8b83a', '#58b070', '#b06ad0', '#e07a9a', '#7ac8d8'].map((emissive) => kit.glow({ color: '#1c1a1e', emissive }));
    const { pane, frame } = kit.lancet();
    stage.tower(sx, sz, 10, Y, 14, { n: 7, a: 0.6, top: 'cone', foot: 3, material: mat.trim, pitch: 1.25, lit: false });
    stage.tower(sx, sz, 2.4, Y + 21, 5, { n: 7, a: 0.6, top: 'cone', foot: 2, batter: 1, material: mat.trim, lit: false, pitch: 2.4 });
    for (let k = 0; k < 7; k++) {
      const a = 0.6 + (k / 7) * Math.PI * 2;
      const [x, z] = beside(sx, sz, a, 0, 9.1);
      if (k === 0) {
        add(pane, mat.trim, ...((p) => [p[0], Y, p[1]])(beside(x, z, a, 0, -0.1)), 4.4, 6.4, 0.6, { ry: a });
        add(pane, mat.timber, x, Y, z, 3.2, 5.4, 0.7, { ry: a });
      } else {
        add(pane, glass[k], x, Y + 3, z, 2.6, 8.4, 0.3, { ry: a, shadow: false });
        add(frame, mat.stone, x, Y + 3, z, 2.7, 8.4, 0.5, { ry: a });
      }
      const [px, pz] = beside(sx, sz, a + Math.PI / 7, 0, 10.6);
      add(kit.box, mat.stone, px, Y - 1, pz, 1.4, 12.6, 2, { ry: a + Math.PI / 7 });
      add(kit.cone, mat.trim, px, Y + 11.6, pz, 1.6, 3, 1.6);
    }
  }
  {
    /** A house with its back to a wall. */
    const lean = (s, t, w, d, h, options) => {
      const [x, z] = s.at(t, -(d / 2 + 6));
      stage.hall(x, z, s.a + Math.PI, w, d, h, { y: Y, ...options });
      return { x, z, a: s.a + Math.PI };
    };
    lean(north, 0.7, 26, 10, 8, { bays: 5 }); // barracks
    const stables = lean(moat, 0.27, 30, 9, 4.4, { rise: 5.4, bays: 6, chimneys: 0, material: mat.wood });
    const smithy = lean(moat, 0.63, 15, 9, 4.6, { rise: 5, bays: 3 });
    lean(moat, 0.8, 20, 10, 7, { bays: 4 }); // armoury
    lean(east, 0.33, 17, 9, 6, { bays: 3, chimneys: 1 });
    lean(east, 0.635, 20, 10, 8, { bays: 4 });
    stage.tower(102, 140, 6.2, Y, 13, { top: 'cone', foot: 2, pitch: 1.5 });
    for (let k = 0; k < 5; k++) stage.woodpile(...beside(stables.x, stables.z, stables.a, -11 + k * 5.4, 6.4), stables.a, 2.6);
    const [ax, az] = beside(smithy.x, smithy.z, smithy.a, 2, 7);
    stage.brazier(ax, az, 1.5, Y);
    add(kit.box, mat.metal, ax + 2.4, Y, az, 1.3, 1, 0.6, { ry: smithy.a });
    for (const u of [-1.6, 1.8]) people.standing.push({ x: ax + u, z: az + 1.7, yaw: u });
    stage.well(84, -16, Y);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047;
      stage.brazier(84 + Math.sin(a) * 15, -16 + Math.cos(a) * 15, k % 2 ? 1.1 : 0.9, Y);
    }
    for (const [x, z, n] of [[-40, -88, 6], [44, 66, 6], [70, 96, 5], [110, -44, 5], [-20, -60, 4]]) stage.crates(x, z, n);
    for (const [x, z, n] of [[-34, -84, 6], [50, 72, 5], [112, -118, 6], [100, 120, 5]]) stage.barrels(x, z, n);
    for (const [x, z, a] of [[52, -56, 0.3], [102, 6, 1.2], [96, 24, -1.2]]) people.stalls.push({ x, z, ry: a });
    // Between the yards: a granary on posts, a brewhouse, kitchen gardens and trees to sit under.
    stage.hall(-22, -74, 1.2, 17, 9, 6, { y: Y, rise: 6, bays: 3, chimneys: 1 });
    stage.hall(64, 58, -0.9, 16, 9, 5, { y: Y, rise: 6, bays: 3, chimneys: 1, material: mat.wood });
    stage.hall(168, -18, -1.25, 15, 8, 5, { y: Y, rise: 5, bays: 3, chimneys: 1 });
    for (const [x, z, a] of [[-52, -78, 0.2], [-40, -70, 0.2], [76, 84, 0.9], [70, 72, 0.9]]) for (let k = 0; k < 4; k++) {
      const [bx, bz] = beside(x, z, a, 0, k * 2.4 - 3.6);
      add(kit.box, mat.timber, bx, Y, bz, 8.4, 0.4, 1.5, { ry: a });
      for (let i = 0; i < 11; i++) {
        const [px, pz] = beside(bx, bz, a, i * 0.74 - 3.7, 0);
        add(shapes.rock(i), green, px, Y + 0.36, pz, 0.6, 0.35 + 0.35 * dice(i, k, x), 0.6, { color: ['#5c7a34', '#6d8a3c', '#47682f', '#8a7a3c'][(i + k) % 4], shadow: false });
      }
    }
    for (const [x, z, size] of [[-70, -92, 0.62], [-8, -96, 0.6], [44, 42, 0.55], [88, 40, 0.6], [172, -34, 0.6], [2, -58, 0.5]]) trees.push({ x, z, kind: x > 40 ? TREE.orchard : TREE.oak, size });
    for (const [x, z, a] of [[14, -14, 1], [60, 24, 2.2], [96, -52, 0.2]]) people.carts.push({ x, z, ry: a });
    // Men at arms at practice.
    for (let k = 0; k < 8; k++) {
      const [x, z] = [-62 + (k % 4) * 6, -74 + Math.floor(k / 4) * 8];
      add(kit.cylinder, mat.timber, x, Y, z, 0.24, 2.2, 0.24);
      add(kit.box, mat.wood, x, Y + 1.4, z, 1.3, 0.2, 0.2, { ry: k });
      people.standing.push({ x: x + 1.5, z: z + 0.4, yaw: -1.4, guard: k % 2 === 0 });
    }
    people.routes.push([[-70, -86], [-20, -70], [4, -22], [30, 14]], [[40, 40], [84, 6], [104, -36], [150, -44]], [[84, -36], [56, -66], [46, -88], [48, -118]]);
  }

  // ---------- The godswood ----------
  const [wx0, wz0] = castle.godswood;
  const grow = plantWeirwood(THREE, stage, { x: wx0, z: wz0, yaw: -1.2, size: 0.95, mood: 'sad', foot: Y, seed: 23, count: 200 });
  {
    const spots = [[139, 24, 'beech'], [150, 30, 'willow'], [146, 52, 'beech'], [104, 62, 'maple'], [108, 88, 'beech'], [136, 82, 'birch'], [128, 104, 'willow'], [112, 118, 'beech'], [118, 44, 'birch'], [130, 124, 'maple']];
    for (const [x, z, kind] of spots) trees.push({ x, z, kind: TREE[kind], size: 0.5 + 0.22 * dice(x, z) });
    // Three rills run through it.
    for (const [ax, az, bx, bz] of [[110, 56, 148, 40], [106, 82, 142, 72], [110, 106, 130, 96]]) {
      const n = 9;
      const line = Array.from({ length: n }, (_, i) => [ax + ((bx - ax) * i) / (n - 1), az + ((bz - az) * i) / (n - 1) + Math.sin(i * 1.3 + ax) * 1.5]);
      stage.sheet([...line.map(([x, z]) => [x, z - 0.7]), ...line.map(([x, z]) => [x, z + 0.7]).reverse()], [], Y + 0.06, water);
      line.forEach(([x, z], i) => {
        for (const s of [-1, 1]) {
          const size = 0.5 + 0.5 * dice(i, x, s);
          add(shapes.rock(i), mat.dark, x, Y + 0.05, z + s * 1, size, size * 0.6, size, { ry: i });
        }
      });
    }
  }
  const afloat = fleet.finish();

  const birds = [ravens(THREE, kit, [castle.keep.at[0], Y + 62, castle.keep.at[1]], 24, 40), ravens(THREE, kit, [250, 26, -190], 34, 120, '#e4e6e4')];
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 10, grow,
    floor: (x, z) => {
      const [dx, dz] = [x - gx, z - gz];
      const [u, v] = [dx * Math.cos(gateWay) - dz * Math.sin(gateWay), dx * Math.sin(gateWay) + dz * Math.cos(gateWay)];
      return Math.abs(u) < 5 && v > 4 && v < 57 ? Y + 0.05 : stage.ground(x, z) + 0.04;
    },
    update(dt, camera, time) {
      afloat.update(time, camera);
      for (const w of wheels) w.m.rotation.z -= dt * w.speed;
      for (const fly of birds) fly(time);
    },
  });
}
