// What the snow does not hide of Mole's Town: an inn, a smithy and a mill, houses of turf in the banks of the old pit,
// sheds no bigger than a privy over stairs that lead down, and steam that rises from the hill.
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { burrowSpace } from '../../builder/caves.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { beam, lodge, rad } from '../castleblack/parts.js';
import { sails } from '../highgarden/parts.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, fence, gableEnd, lantern, LIVERY, mound, shack, sledge } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 503 } = {}) {
  const { palette: P, burrow, caves, fields, fold, inn, mill, shacks, smithy, turf_houses: turfHouses, vents } = layout;
  const stage = createStage(THREE, {
    id: 'molestown-village', terrain, quality, seed, snow: 0.78, course: 0.5,
    colours: { stone: P.stone, dark: P.stone_dark, trim: '#7d7972', paving: '#6a6660', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, add, beside, ground, flames, smokes, people, near, trees } = stage;
  const painted = kit.shade(kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.85 }), { snow: 0.4 });
  const turf = kit.clay({ color: P.turf, roughness: 1, side: THREE.DoubleSide }, { size: 3, weather: 1 });
  // What burns below burns by day too.
  const red = kit.material({ color: '#200504', emissive: P.red, emissiveIntensity: 1.15 });
  const pane = kit.material({ color: '#1d1206', emissive: '#ff9238', emissiveIntensity: 0.9 });
  const space = burrowSpace(burrow);
  /** Warm, damp air from below: thick at first, gone a little higher up. */
  const steam = (x, y, z, much = 1) => smokes.push({ at: [x, y, z], spread: 0.35 * much, rise: 15 * much, drift: [9, 5], size: [1 * much, 8 * much], life: 9, count: 8, shade: 0.9, glow: 0, thick: 0.34 });

  // ---------- Houses of turf ----------
  const mounds = [0, 1, 2].map((k) => mound(THREE, kit, k * 7));
  const end = gableEnd(THREE, kit);
  const planks = kit.planks({ color: '#8a7355' }, { size: 3.4, weather: 1 });
  turfHouses.forEach(([x, z, deg, w], k) => {
    const a = rad(deg);
    const h = w * 0.46 + 0.5;
    const y = Math.min(ground(...beside(x, z, a, -w * 0.3, 0.6)), ground(...beside(x, z, a, w * 0.3, 0.6)), ground(x, z)) - 0.05;
    const at = (u, v, up = 0) => [beside(x, z, a, u, v)[0], y + up, beside(x, z, a, u, v)[1]];
    add(mounds[k % 3], turf, ...at(0, 0.5, -0.5), w + 1.7, h + 1.3, w * 1.25, { ry: a });
    add(end, planks, ...at(0, 0.12), w * 0.94, h, 0.3, { ry: a });
    // A door as low as the wind makes it, two small windows, a lintel cut from one trunk.
    add(kit.box, mat.timber, ...at(0, 0.32, -0.3), 1.75, 2.55, 0.22, { ry: a });
    add(kit.box, mat.plain, ...at(0, 0.42, -0.2), 1.25, 2.15, 0.2, { ry: a, color: ['#4a3a2c', '#5a3328', '#3c4644', '#5f4d2e'][k % 4] });
    for (const up of [0.4, 1.4]) add(kit.box, mat.metal, ...at(0, 0.52, up), 1.2, 0.09, 0.14, { ry: a, shadow: false });
    for (const s of [-1, 1]) {
      add(kit.box, mat.timber, ...at(s * w * 0.27, 0.28, h * 0.26), 0.95, 0.95, 0.2, { ry: a });
      add(kit.box, pane, ...at(s * w * 0.27, 0.33, h * 0.26 + 0.12), 0.68, 0.7, 0.2, { ry: a, shadow: false });
      add(kit.cylinder, mat.timber, ...at(s * w * 0.43, 0.7, -0.5), 0.3, h * 0.52 + 0.5, 0.3);
      // Dry stones hold the turf back on both sides.
      near.add(...at(s * (w * 0.5 + 0.4), 0.7), (put, r) => {
        for (let i = 0; i < 22; i++) {
          const row = Math.floor(i / 5);
          const p = at(s * (w * 0.47 + (i % 5) * 0.45 * (1 - row * 0.12) + r.range(0, 0.15)), 0.5 + r.range(-0.1, 0.25), row * 0.36 - 0.15);
          put('stone', { x: p[0], y: p[1], z: p[2], sx: 0.62, sy: 0.46, sz: 0.5, ry: r() * 6 });
        }
      });
    }
    add(kit.cylinder, mat.timber, ...at(-w * 0.47, 0.6, h * 0.62), 0.32, w * 0.94, 0.32, { ry: a, rz: -Math.PI / 2 });
    add(kit.box, mat.roof, ...at(0, 0.8, h * 0.7), 2.7, 0.12, 1.2, { ry: a, rx: 0.35 });
    const c = at(w * (k % 2 ? 0.2 : -0.2), -w * 0.42, h * 0.7);
    add(kit.cylinder, mat.stone, ...c, 1, h * 0.55 + 1.1, 1);
    add(kit.cylinder, mat.dark, c[0], c[1] + h * 0.55 + 1.1, c[2], 1.2, 0.2, 1.2);
    stage.smoke(c[0], c[1] + h * 0.55 + 1.3, c[2], { count: 6, rise: 22, size: [0.9, 9] });
    if (k % 3 === 0) stage.woodpile(...beside(x, z, a, w * 0.72, 1.2), a, 2.4);
    if (k % 3 === 1) stage.barrels(...beside(x, z, a, -w * 0.62, 1.6), 3);
    if (k % 2) people.standing.push({ x: at(1.6, 2.4)[0], z: at(1.6, 2.4)[2], yaw: a + (k % 4 ? 0.6 : 2.6) });
    if (k % 4 === 2) add(sledge(THREE, kit, true), painted, ...((p) => [p[0], ground(p[0], p[1]), p[1]])(beside(x, z, a, -w * 0.7, 3.4)), 2.8, 2.8, 2.8, { ry: a + 0.5 });
  });

  // ---------- Sheds over the stairs ----------
  shacks.forEach(([x, z, deg], k) => {
    const { at } = shack(stage, x, z, rad(deg), { light: pane, k });
    steam(...at(0, 1, 2.2), 0.8);
    if (k % 3 === 0) people.standing.push({ x: at(0.4, 2.6)[0], z: at(0.4, 2.6)[2], yaw: rad(deg) + 3.1 });
  });
  {
    // The one that every brother of the Watch can find in the dark.
    const [x, z, deg] = layout.red_shack;
    const a = rad(deg);
    const { at } = shack(stage, x, z, a, { light: red, k: 40 });
    beam(stage, at(-1, 1.1, 2.7), at(-1, 2.3, 2.9), 0.12);
    lantern(stage, ...at(-1, 2.15, 2.75), red, 0.62);
    stage.banner(...at(1.5, 0.75, 2.5), a, 0.7, 1.7, kit.material({ color: '#7d1c18', side: THREE.DoubleSide, roughness: 0.9 }));
    steam(...at(0, 1, 2.2), 0.9);
    for (const u of [-2.2, 0.6]) people.standing.push({ x: at(u, 3)[0], z: at(u, 3)[2], yaw: a + Math.PI, guard: true });
  }

  // ---------- Air for those below ----------
  // Hoods of planks over shafts, in two rows that show from above where the street runs.
  vents.forEach((s, k) => {
    const [x, z] = space.place(s, (k % 2 ? 1 : -1) * space.at(s).half * 0.45);
    const y = ground(x, z);
    add(shapes.hoop(8), mat.stone, x, y - 1.2, z, 2.7, 2.1, 2.7);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(kit.box, mat.timber, x + u * 0.85, y, z + v * 0.85, 0.2, 2.5, 0.2);
    add(shapes.roof(4), mat.roof, x, y + 2.3, z, 4, 1.7, 4, { ry: Math.PI / 4 });
    steam(x, y + 1.3, z, 1.25);
    if (k % 3 === 0) people.standing.push({ x: x + 2.6, z: z + 1.4, yaw: -1.8 });
  });

  // ---------- The two mouths ----------
  for (const [k, { at: [x, z], facing_deg: deg, floor, wide }] of caves.entries()) {
    const a = rad(deg);
    const at = (u, v, h) => [beside(x, z, a, u, v)[0], floor + h, beside(x, z, a, u, v)[1]];
    // Trunks on both sides and laths that hold the bank; nothing across, so that a dragon finds its way in.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) add(kit.cylinder, mat.timber, ...at(s * (wide / 2 + 0.2 + i * 1.05), 5.4 + 0.25 * dice(i, k), -1.2), 0.95, 7.4 - i * 0.55 + 0.9 * dice(i, s + 2), 0.95, { rz: s * 0.02 });
      for (const h of [1.6, 3.9]) add(kit.box, mat.timber, ...at(s * (wide / 2 + 4.2), 6, h), 9.4, 0.4, 0.3, { ry: a });
      stage.brazier(...beside(x, z, a, s * (wide / 2 - 1.6), 10), 1.1, floor);
      people.standing.push({ x: at(s * (wide / 2 - 3.6), 9, 0)[0], z: at(s * (wide / 2 - 3.6), 9, 0)[2], yaw: a });
      steam(...at(s * wide * 0.2, 3, 9.5), 1.7);
    }
  }

  // ---------- The pit ----------
  // Trunks for the props below, barns, hides on frames, pens, barrows of earth: all that has no room under the hill.
  for (const [x, z, deg, n] of [[-176, 540, 20, 7], [-196, 512, 75, 6], [-52, 556, -30, 6], [-160, 404, 90, 4], [-78, 404, 90, 4]]) {
    const a = rad(deg);
    const y = ground(x, z);
    for (let row = 0, i = 0; row < n; row++) for (let c = 0; c < n - row; c++, i++) {
      const [px, pz] = beside(x, z, a, -4.6 + 0.7 * dice(i, n), (c - (n - row) / 2) * 0.82);
      add(kit.cylinder, mat.timber, px, y + 0.36 + row * 0.68, pz, 0.78, 8.6 + 1.2 * dice(n, i), 0.78, { ry: a, rz: -Math.PI / 2, color: ['#ffffff', '#d9cdbd', '#c2b4a2'][i % 3] });
    }
    people.standing.push({ x: beside(x, z, a, 1, n * 0.5 + 1.4)[0], z: beside(x, z, a, 1, n * 0.5 + 1.4)[1], yaw: a + 3 });
  }
  lodge(stage, -207, 566, rad(108), 15, 8.4, 5.6, { y: ground(-204, 566), chimneys: 0, lit: 0.1 });
  lodge(stage, -30, 566, rad(-104), 13, 8, 5.2, { y: ground(-34, 566), chimneys: 1, lit: 0.3 });
  lodge(stage, -34, 408, rad(-24), 12, 7.6, 5, { y: ground(-36, 412), chimneys: 1, lit: 0.5 });
  lodge(stage, -203, 412, rad(26), 12, 7.6, 5, { y: ground(-201, 416), chimneys: 1, lit: 0.5 });
  const hides = kit.clay({ color: 0xffffff, side: THREE.DoubleSide, roughness: 1 }, { size: 2, weather: 0.6 });
  for (let k = 0; k < 9; k++) {
    const [x, z] = [-46 + 3.4 * Math.sin(k * 2.1), 446 + k * 6.4];
    const a = rad(-80 + 26 * Math.sin(k));
    const at = (u, h, v = 0) => [beside(x, z, a, u, v)[0], ground(x, z) + h, beside(x, z, a, u, v)[1]];
    for (const u of [-1.2, 1.2]) beam(stage, at(u, -0.3), at(u * 0.94, 2.7), 0.13);
    for (const h of [0.45, 2.5]) beam(stage, at(-1.3, h), at(1.3, h), 0.11);
    add(shapes.cloth(), hides, ...at(0, 2.4, 0.08), 1.9, 1.8, 0.4, { ry: a, color: ['#b48a62', '#8d6a4c', '#cbb08c', '#6f5440'][k % 4] });
    if (k % 3 === 0) people.standing.push({ x: at(0, 0, 1.8)[0], z: at(0, 0, 1.8)[2], yaw: a + Math.PI });
  }
  for (const [x, z, w, d] of [[-190, 456, 17, 13], [-198, 480, 12, 10]]) {
    fence(stage, [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]]);
    for (let i = 0; i < w * 0.7; i++) people.flock.push([x + (dice(i, w) - 0.5) * (w - 2), z + (dice(w, i) - 0.5) * (d - 2)]);
    add(shapes.dome('pointed'), mat.plain, x - w * 0.3, ground(x, z) - 0.1, z - d * 0.2, 3, 3.2, 3, { color: '#a8935c' });
  }
  // Open fires, where those who wait for the wagons warm their hands.
  for (const [x, z] of [[-98, 456], [-142, 452], [-70, 502], [-168, 496]]) {
    for (let i = 0; i < 9; i++) add(shapes.rock(i), mat.dark, x + Math.sin(i * 0.7) * 1.3, ground(x, z) - 0.1, z + Math.cos(i * 0.7) * 1.3, 0.7, 0.55, 0.7);
    flames.push([x, ground(x, z) + 0.15, z, 1.1]);
    stage.smoke(x, ground(x, z) + 1.8, z, { count: 6, rise: 20, size: [0.8, 8] });
    for (let i = 0; i < 5; i++) if (dice(x, i) < 0.75) people.standing.push({ x: x + Math.sin(i * 1.3) * 2.6, z: z + Math.cos(i * 1.3) * 2.6, yaw: i * 1.3 + Math.PI, guard: i === 1 });
  }
  for (const [x, z, ry] of [[-150, 430, 2.8], [-86, 424, 3.4], [-128, 470, 0.4], [-60, 470, 1.9], [-196, 540, 0.9]]) people.carts.push({ x, z, ry });

  // ---------- The mill ----------
  // It stands on the highest spot; its shaft goes down to a millstone in the hall below.
  let turning;
  {
    const [x, z] = mill.at;
    const a = rad(mill.facing_deg);
    const y = ground(x, z);
    const at = (u, v, h) => [beside(x, z, a, u, v)[0], y + h, beside(x, z, a, u, v)[1]];
    add(shapes.column(0, 0.9), mat.stone, x, y - 3, z, 11, 7.4, 11);
    add(shapes.column(8, 0.7), mat.wood, x, y + 4.2, z, 10.2, 12, 10.2, { ry: a + Math.PI / 8 });
    for (const h of [4.2, 8.4, 12.4, 16]) add(shapes.column(8), mat.timber, x, y + h, z, 10.6 - (h - 4.2) * 0.265, 0.35, 10.6 - (h - 4.2) * 0.265, { ry: a + Math.PI / 8 });
    add(shapes.roof(8), mat.roof, x, y + 16.2, z, 9, 5.4, 9, { ry: a + Math.PI / 8 });
    for (const h of [6, 10.4]) for (const b of [0.9, -0.9, 2.4]) {
      const r = 4.9 - (h - 4.2) * 0.13;
      add(kit.box, mat.glass, x + Math.sin(a + b) * r * 0.97, y + h, z + Math.cos(a + b) * r * 0.97, 0.8, 1.1, 0.4, { ry: a + b, shadow: false });
      add(kit.box, mat.timber, x + Math.sin(a + b) * r * 0.955, y + h - 0.12, z + Math.cos(a + b) * r * 0.955, 1.1, 1.4, 0.3, { ry: a + b });
    }
    add(kit.box, mat.timber, ...at(0, 5.42, -0.2), 2, 3, 0.4, { ry: a });
    add(kit.box, mat.timber, ...at(0, 3.4, 15), 0.7, 0.7, 5.6, { ry: a });
    turning = kit.mesh(sails(THREE, kit), painted, ...at(0, 6.3, 15.35));
    turning.scale.setScalar(12);
    turning.rotation.order = 'YXZ';
    turning.rotation.set(-0.05, a, 0.4);
    onRuin(THREE, kit, (inside) => inside(x, z) && (turning.visible = false));
    lodge(stage, ...beside(x, z, a, -15, -2), a, 11, 7.5, 4.4, { y: ground(...beside(x, z, a, -15, -2)) });
    stage.crates(...beside(x, z, a, 7, 4), 5);
    people.standing.push({ x: at(2, 8, 0)[0], z: at(2, 8, 0)[2], yaw: a });
    add(sledge(THREE, kit, true), painted, ...((p) => [p[0], ground(p[0], p[1]), p[1]])(beside(x, z, a, -5, 9)), 3.2, 3.2, 3.2, { ry: a + 1.9 });
  }

  // ---------- The inn at the crossroads ----------
  {
    const { at: [x, z], facing_deg: deg } = inn;
    const a = rad(deg);
    const y = Math.max(ground(x, z), ground(...beside(x, z, a, 0, 6)));
    const at = (u, v, h = 0) => [beside(x, z, a, u, v)[0], y + h, beside(x, z, a, u, v)[1]];
    lodge(stage, x, z, a, 23, 10.5, 7.8, { y, chimneys: 2, lit: 0.7 });
    lodge(stage, ...beside(x, z, a, 7.5, -10.4), a + Math.PI / 2, 12, 8.4, 5, { y, door: false });
    // A porch along the front, its posts not one upright.
    for (let k = 0; k <= 6; k++) add(kit.box, mat.timber, ...at(-10.6 + k * 3.53, 8, -0.8), 0.3, 4.1, 0.3, { ry: a, rz: 0.06 * (dice(k, 3) - 0.5) });
    add(kit.box, mat.roof, ...at(0, 6.8, 3.4), 23.4, 0.22, 3.6, { ry: a, rx: 0.32 });
    add(kit.box, mat.wood, ...at(0, 6.8, -0.4), 22.4, 0.5, 2.7, { ry: a });
    // The sign: a mole, or what the painter took for one.
    beam(stage, at(9.6, 8, 3.6), at(9.6, 10.4, 3.8), 0.2);
    add(kit.box, mat.wood, ...at(9.6, 9.6, 1.7), 0.14, 1.7, 1.9, { ry: a });
    for (const s of [-1, 1]) {
      add(shapes.dome('round'), mat.metal, ...at(9.6 + s * 0.08, 9.5, 2.1), 0.1, 0.75, 1.3, { ry: a, shadow: false });
      add(kit.box, mat.plain, ...at(9.6 + s * 0.09, 10.2, 2.12), 0.08, 0.16, 0.42, { ry: a, shadow: false, color: '#c98f86' });
    }
    for (const u of [-7, 6.4]) flames.push([...at(u, 8.1, 2.7), 0.3]);
    // Stable: open to the yard, with hay in the loft.
    const [sx, sz] = beside(x, z, a, -9, -13);
    const sy = ground(sx, sz);
    const st = (u, v, h) => [beside(sx, sz, a, u, v)[0], sy + h, beside(sx, sz, a, u, v)[1]];
    for (let k = 0; k <= 4; k++) for (const v of [-3.4, 3.4]) add(kit.box, mat.timber, ...st(-7 + k * 3.5, v, -1), 0.34, v < 0 ? 4.2 : 5.3, 0.34, { ry: a });
    add(kit.box, mat.wood, ...st(0, -3.5, -0.6), 14.2, 3.6, 0.2, { ry: a });
    for (const u of [-7.1, 7.1]) add(kit.box, mat.wood, ...st(u, 0, -0.6), 0.2, 3.6, 7, { ry: a });
    add(kit.box, mat.roof, ...st(0, 0, 3.8), 15.4, 0.26, 8.8, { ry: a, rx: -0.16 });
    near.add(sx, sy, sz, (put, r) => {
      for (let i = 0; i < 26; i++) put('box', { x: st(r.range(-6.6, 6.6), r.range(-3, 0), 0)[0], y: sy + r.range(0, 0.5), z: st(r.range(-6.6, 6.6), r.range(-3, 0), 0)[2], sx: 1.1, sy: 0.5, sz: 0.7, ry: r() * 6, color: r.pick(['#b59a58', '#a48a4c', '#c2a866']) });
    });
    people.carts.push({ x: at(-15, 8)[0], z: at(-15, 8)[2], ry: a + 0.3 }, { x: at(16, 5)[0], z: at(16, 5)[2], ry: a + 1.4 });
    for (const [u, v, yaw] of [[-3, 9.4, 1.6], [-1.6, 9.6, -1.6], [5, 10, 2.8], [5.4, 11.8, 0]]) people.standing.push({ x: at(u, v)[0], z: at(u, v)[2], yaw: a + yaw, guard: u > 0 });
    stage.barrels(...beside(x, z, a, -9.6, 9), 6);
    stage.woodpile(...beside(x, z, a, 12.6, -2), a + 1.57, 5);
  }

  // ---------- The smithy ----------
  {
    const { at: [x, z], facing_deg: deg } = smithy;
    const a = rad(deg);
    const y = ground(x, z);
    const at = (u, v, h = 0) => [beside(x, z, a, u, v)[0], y + h, beside(x, z, a, u, v)[1]];
    for (const u of [-4.6, 0, 4.6]) for (const v of [-3.6, 3.6]) add(kit.box, mat.timber, ...at(u, v, -1), 0.42, 4.6, 0.42, { ry: a });
    add(kit.box, mat.stone, ...at(0, -3.6, -1), 9.6, 4.2, 0.7, { ry: a });
    add(kit.box, mat.wood, ...at(-4.7, -0.6, -1), 0.25, 4.2, 6.2, { ry: a });
    add(kit.box, mat.timber, ...at(0, 3.6, 3.4), 9.8, 0.4, 0.4, { ry: a });
    kit.gable(mat.roof, { x: at(0, 0)[0], y: y + 3.6, z: at(0, 0)[2], w: 10.6, d: 9.2, rise: 3.4, ry: a, thick: 0.3 });
    add(kit.box, mat.dark, ...at(2.4, -2.2, -0.4), 3, 1.5, 2.2, { ry: a });
    add(kit.box, mat.embers, ...at(2.4, -2, 1.08), 1.9, 0.1, 1.3, { ry: a, shadow: false });
    flames.push([...at(2.4, -2.1, 1.2), 0.9]);
    add(shapes.column(4, 0.4), mat.dark, ...at(2.4, -2.5, 2.7), 4, 2.4, 3.2, { ry: a + Math.PI / 4 });
    add(kit.box, mat.dark, ...at(2.4, -2.6, 4.4), 1.3, 5.4, 1.3, { ry: a });
    stage.smoke(...at(2.4, -2.6, 10), { shade: 0.4 });
    add(kit.cylinder, mat.timber, ...at(0.4, 0.4, -0.2), 0.8, 0.9, 0.8);
    add(kit.box, mat.metal, ...at(0.4, 0.4, 0.7), 0.42, 0.34, 1, { ry: a });
    for (const [u, v, yaw] of [[0.3, 1.7, 3.1], [2.2, 0.2, 3.2], [-3, 5.4, 0.4]]) people.standing.push({ x: at(u, v)[0], z: at(u, v)[2], yaw: a + yaw });
    stage.crates(...beside(x, z, a, -3, 1), 4);
  }

  // ---------- Crossroads, fold and fields ----------
  {
    const [x, z] = [34, 676];
    const y = ground(x, z);
    add(kit.cylinder, mat.timber, x, y - 0.8, z, 0.34, 5.2, 0.34, { rz: 0.03 });
    for (const [h, a, long] of [[3.6, 1.35, 2.3], [3, -0.5, 1.9], [2.4, 4.4, 1.7]]) add(kit.box, mat.wood, x + Math.sin(a) * long * 0.45, y + h, z + Math.cos(a) * long * 0.45, 0.1, 0.44, long, { ry: a });
  }
  {
    const { at: [x, z], radius: r } = fold;
    const n = 30;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283;
      if (Math.abs(a - 4.7) < 0.22) continue;
      const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      add(kit.box, mat.stone, px, ground(px, pz) - 0.6, pz, (6.4 * r) / n, 1.75 + 0.2 * dice(k, 1), 0.75, { ry: a, rz: 0.03 * (dice(k, 2) - 0.5) });
    }
    for (const [u, v] of [[-6, -5], [5, 4]]) add(shapes.dome('pointed'), mat.plain, x + u, ground(x + u, z + v) - 0.1, z + v, 4.2, 4.4, 4.2, { color: '#a8935c' });
    people.standing.push({ x: x - r - 2, z, yaw: 1.6 });
  }
  const soil = kit.shade(kit.material({ color: '#6b5b48', roughness: 1 }), { snow: 0.72 });
  for (const [cx, cz, w, d, deg] of fields) {
    const a = rad(deg);
    // Frozen clods in rows: the wind has blown the snow off their ridges.
    const [rows, long] = [Math.round(w / 3.4), Math.round(d / 2.9)];
    for (let i = 0; i < rows; i++) for (let k = 0; k < long; k++) {
      const chance = dice(cx + i, cz + k);
      if (chance < 0.1) continue;
      const [x, z] = beside(cx, cz, a, ((i + 0.5) / rows - 0.5) * w + (chance - 0.5) * 0.6, ((k + 0.5) / long - 0.5) * d);
      const thick = 0.6 + 0.55 * dice(cx + k, i);
      add(kit.box, soil, x, ground(x, z) - thick * 0.45, z, thick, thick, (d / long) * (0.75 + 0.5 * chance), { ry: a + (chance - 0.5) * 0.3, rz: 0.5 + 0.6 * chance, shadow: false });
    }
    const corner = (u, v) => beside(cx, cz, a, (u * w) / 2 + u * 2.5, (v * d) / 2 + v * 2.5);
    fence(stage, [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([u, v]) => corner(u, v)), { gap: beside(cx, cz, a, (cx > 40 ? -1 : 1) * (w / 2 + 2.5), 4) });
    for (let k = 0; k < 4; k++) {
      const [x, z] = beside(cx, cz, a, (dice(cx, k) - 0.5) * w * 0.8, (k / 3 - 0.5) * d * 0.8);
      add(shapes.dome('pointed'), mat.plain, x, ground(x, z) - 0.1, z, 3, 3.6, 3, { color: '#9c8752' });
      if (k < 2) people.standing.push({ x: x + 2.6, z: z + 1, yaw: k * 2 });
    }
  }
  fence(stage, [[58, 836], [52, 800], [40, 770]]);
  fence(stage, [[84, 830], [78, 806], [82, 776], [76, 740]]);
  for (const [x, z, ry] of [[-96, 566, 0.6], [-146, 548, 2.2], [-20, 652, 1.7], [52, 860, 3.3], [28, 668, 0.3]]) add(sledge(THREE, kit, dice(x, z) > 0.3), painted, x, ground(x, z), z, 3, 3, 3, { ry });
  // Food on its way to the Watch.
  for (const [x, z, ry] of [[182, -60, 1.45], [176, -120, 1.5], [160, -250, 1.8], [118, -700, 1.7], [36, 1070, 1.2]]) people.carts.push({ x, z, ry });
  people.routes.push([[104, 490], [148, 396], [180, 290], [200, 150]], [[44, 670], [62, 810], [70, 880], [64, 970]], [[-118, 520], [-150, 470], [-172, 430], [-172, 398]], [[-118, 520], [-86, 470], [-64, 430], [-64, 398]], [[24, 702], [40, 676], [54, 652]]);
  for (let k = 0; k < 16; k++) {
    const [a, r] = [dice(k, 31) * 6.283, 8 + 38 * dice(k, 32)];
    people.standing.push({ x: -118 + Math.sin(a) * r, z: 545 + Math.cos(a) * r, yaw: dice(k, 33) * 6.283 });
  }

  // ---------- Trees ----------
  const [, bowl] = [0, layout.ground.forms[0].outline];
  bowl.forEach(([x, z], k) => {
    if (z > 600) return;
    for (let i = 0; i < 4; i++) {
      const [px, pz] = [x + (x < -118 ? -1 : 1) * (18 + 22 * dice(k, i)), z - 26 * dice(i, k) - (z < 410 ? 14 : 0)];
      if (Math.hypot(px - mill.at[0], pz - mill.at[1]) > 24 && vents.every((s) => Math.hypot(...space.place(s, 0).map((v, n) => v - [px, pz][n])) > 12)) trees.push({ x: px, z: pz, kind: dice(px, i) < 0.6 ? TREE.fir : dice(px, i) < 0.8 ? TREE.birch : TREE.snag, size: 0.6 + 0.7 * dice(pz, i) });
    }
  });
  for (const [x, z] of [[108, 580], [104, 666], [28, 640], [30, 772], [90, 812], [-14, 700], [-90, 690]]) for (let k = 0; k < 3; k++) trees.push({ x: x + 9 * (dice(x, k) - 0.5), z: z + 9 * (dice(z, k) - 0.5), kind: k === 1 ? TREE.birch : TREE.fir, size: 0.55 + 0.5 * dice(x + k, z) });

  const flock = ravens(THREE, kit, [mill.at[0], ground(...mill.at) + 24, mill.at[1]], 16, 34);
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 8,
    update: (dt, camera, time) => {
      flock(time);
      turning.rotation.z = time * 0.5;
    },
  });
}
