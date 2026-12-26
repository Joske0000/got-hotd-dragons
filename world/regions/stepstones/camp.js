// The camp of the sea-lord and the prince in the cove behind the black stairs: rings of tents behind a palisade, the
// pavilion with its map table, a landing stage, galleys on the sand and the fleet at anchor, and a field for dragons.
import { createFleet } from '../../builder/boats.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createPlan } from '../../builder/plan.js';
import { createStage } from '../../builder/stage.js';
import { beam } from '../castleblack/parts.js';
import { seahorse } from '../driftmark/parts.js';
import { tent } from '../highgarden/parts.js';
import { ravens } from '../oldtown/parts.js';
import { fishRack } from '../pyke/parts.js';
import { hedgehog, pale, SEAFARER_CLOTHS, SEAFARERS } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 433 } = {}) {
  const { palette: P, camp, dragon_anchors: anchors } = layout;
  const stage = createStage(THREE, {
    id: 'stepstones-camp', terrain, quality, seed, course: 0.7, moss: 0.2,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#9a8767', roof: P.roof, timber: P.timber, wood: '#8a7455', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, flames, people, near } = stage;
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.8 });
  const log = kit.material({ color: '#8c7452', vertexColors: true, roughness: 0.95 });
  const trunk = pale(THREE, kit);
  const spikes = hedgehog(THREE, kit);
  const horse = seahorse(THREE, kit);
  const silver = kit.material({ color: P.silver, vertexColors: true, roughness: 0.45 });
  const red = kit.material({ color: P.red, side: THREE.DoubleSide, roughness: 0.9 });
  const black = kit.material({ color: P.black, side: THREE.DoubleSide, roughness: 0.9 });
  const { at: [cx, cz], radius: R, pier } = camp;
  const plan = createPlan(layout);
  const onWay = (x, z, more) => plan.streets.some((s) => edgeOf({ line: s.line, width: s.width }).edge(x, z) > -more);

  /** A pole with the sea-lord's silver sea-horse on sea-green, or with the prince's red and black. */
  const pole = (x, z, a, high, w, h, prince = false) => {
    const y = ground(x, z);
    add(kit.cylinder, mat.timber, x, y - 0.6, z, 0.22, high + 0.8, 0.22);
    add(kit.box, mat.timber, x, y + high - 0.1, z, w + 0.4, 0.14, 0.14, { ry: a });
    if (prince) {
      stage.banner(x, y + high, z, a, w, h, black);
      stage.banner(...((p) => [p[0], y + high, p[1]])(beside(x, z, a, 0, 0.06)), a, w * 0.42, h * 0.98, red);
    } else {
      stage.banner(x, y + high, z, a, w, h);
      add(horse, silver, ...((p) => [p[0], y + high - h * 0.78, p[1]])(beside(x, z, a, 0, 0.45)), w * 1.1, h * 0.3, 0.7, { ry: a + 1.571, shadow: false });
    }
  };

  // ---------- Tents ----------
  const colours = [['#2a5f66', '#c2cbc8'], ['#b9c1bd', '#54787c'], ['#2a2426', '#74201f'], ['#b7a888', '#8f7f62'], ['#4c6464', '#b5aa8d'], ['#c6bda6', '#9a8a68']];
  const kinds = colours.map(([one, two]) => tent(THREE, kit, one, two));
  const y0 = ground(cx, cz);
  {
    // The pavilion: one big tent with two wings, and an awning with the table of maps in front of it.
    add(kinds[0], painted, cx - 9, y0 - 0.1, cz, 19, 14.5, 19);
    for (const s of [-1, 1]) add(kinds[1], painted, cx - 9, y0 - 0.1, cz + s * 13, 10.5, 8.6, 10.5);
    for (const u of [2.4, 9.6]) for (const s of [-3.6, 3.6]) add(kit.cylinder, mat.timber, cx + u, y0 - 0.4, cz + s, 0.2, u > 5 ? 4 : 5.2, 0.2);
    add(kit.box, kit.material({ color: P.banner, side: THREE.DoubleSide, roughness: 0.9 }), cx + 6, y0 + 4, cz, 7.9, 0.08, 8.2, { rz: -0.16 });
    add(kit.box, mat.wood, cx + 6, y0 + 0.9, cz, 2.2, 0.16, 4.6);
    for (const u of [-0.8, 0.8]) for (const s of [-2, 2]) add(kit.box, mat.timber, cx + 6 + u, y0, cz + s, 0.18, 0.95, 0.18);
    near.add(cx + 6, y0, cz, (put, r) => {
      put('box', { x: cx + 6, y: y0 + 1.06, z: cz, sx: 1.9, sy: 0.03, sz: 4, color: '#d9c79a' });
      for (let i = 0; i < 16; i++) put(i % 3 ? 'cone' : 'box', { x: cx + 6 + r.range(-0.8, 0.8), y: y0 + 1.09, z: cz + r.range(-1.8, 1.8), sx: 0.12, sy: 0.24, sz: 0.12, color: r.pick(['#2f7f86', '#8f1f1f', '#dfe6e4', '#1c1b1d']) });
    });
    for (const [u, v] of [[4, -1.4], [4, 1.2], [8, 0], [6, 3.4], [6, -3.5]]) people.standing.push({ x: cx + u, z: cz + v, yaw: Math.atan2(6 - u, -v), guard: Math.abs(v) > 2 });
    for (const s of [-1, 1]) {
      pole(cx + 11, cz + s * 8, 1.571, 13, 3, 8.5, s > 0);
      stage.brazier(cx + 12, cz + s * 5, 1.1);
    }
  }
  let n = 0;
  for (let r = 30; r < R - 4; r += 10) for (let k = 0, c = Math.floor((r * 6.283) / 10.4); k < c; k++) {
    const a = ((k + 0.5) / c) * 6.283;
    const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
    // Nothing stands between the pavilion and the water.
    if (dice(k, r) < 0.14 || onWay(x, z, 5) || (z > cz - 13 && z < cz + 13 && x > cx) || ground(x, z) < 6 || x > 74) continue;
    const lord = r < 32;
    const size = lord ? 8.8 : 4.8 + 1.5 * dice(k, r, 2);
    add(kinds[lord ? k % 3 : [3, 5, 3, 1, 5, 4, 3, 2, 5, 1][Math.floor(dice(k, r, 6) * 10)]], painted, x, ground(x, z) - 0.1, z, size, size * 0.86, size, { ry: a });
    n++;
    const [fx, fz] = [x + Math.sin(a + 0.09) * 4.8, z + Math.cos(a + 0.09) * 4.8];
    if (n % 3 === 0) people.standing.push({ x: fx, z: fz, yaw: a + 2, guard: n % 2 === 0 }, { x: fx + 1.2, z: fz + 1, yaw: a - 1 });
    if (n % 7 === 0) stage.barrels(fx, fz, 3);
    if (n % 11 === 0) {
      // Spears that lean on a frame, shields along its foot.
      add(kit.box, mat.timber, fx, ground(fx, fz) + 1.2, fz, 3, 0.12, 0.12, { ry: a });
      for (let i = 0; i < 8; i++) add(kit.cylinder, mat.wood, ...((p) => [p[0], ground(fx, fz), p[1]])(beside(fx, fz, a, -1.3 + i * 0.37, 0.5)), 0.05, 2.9, 0.05, { ry: a, rx: -0.2 });
      for (let i = 0; i < 4; i++) add(kit.cylinder, i % 2 ? mat.banner : mat.metal, ...((p) => [p[0], ground(fx, fz) + 0.5, p[1]])(beside(fx, fz, a, -1.1 + i * 0.75, 0.8)), 0.8, 0.08, 0.8, { ry: a, rx: 1.3 });
    }
    if (n % 9 === 0) {
      for (let i = 0; i < 6; i++) add(shapes.rock(i), mat.dark, fx + Math.sin(i * 1.05) * 0.9, ground(fx, fz), fz + Math.cos(i * 1.05) * 0.9, 0.5, 0.4, 0.5);
      flames.push([fx, ground(fx, fz) + 0.1, fz, 0.8]);
      stage.smoke(fx, ground(fx, fz) + 1.2, fz, { rise: 24, size: [0.8, 9], count: 6, thick: 0.32 });
    }
  }

  // ---------- Palisade and wooden towers ----------
  for (let k = 0, c = Math.round((R + 7) * 6.283 / 1.08); k < c; k++) {
    const a = (k / c) * 6.283;
    const [x, z] = [cx + Math.sin(a) * (R + 7), cz + Math.cos(a) * (R + 7)];
    if (x > 66 || onWay(x, z, 2.5)) continue;
    add(trunk, log, x, ground(x, z) - 1.2, z, 1.08, 5 + 0.7 * dice(k), 1.08, { ry: k, color: new THREE.Color().setScalar(0.82 + 0.36 * dice(k, 4)) });
    if (k % 9 === 0 && !onWay(x + Math.sin(a) * 7, z + Math.cos(a) * 7, 4)) add(spikes, painted, ...((p) => [p[0], ground(...p), p[1]])([x + Math.sin(a) * 7, z + Math.cos(a) * 7]), 1, 1, 1, { ry: a });
  }
  const lookout = (x, z, a) => {
    const y = ground(x, z);
    const corner = (s, t, v) => beside(x, z, a, s * v, t * v);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const [p, q] = [corner(s, t, 2.9), corner(s, t, 1.9)];
      beam(stage, [p[0], y - 1, p[1]], [q[0], y + 13.4, q[1]], 0.34);
    }
    for (const h of [1, 5, 9]) for (const [s, t, u, v] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
      const w = (at) => 2.9 - at / 14;
      const [p, q] = [corner(s, t, w(h)), corner(u, v, w(h + 4))];
      beam(stage, [p[0], y + h, p[1]], [q[0], y + h + 4, q[1]], 0.16);
    }
    add(kit.box, mat.wood, x, y + 9.4, z, 5.2, 0.25, 5.2, { ry: a });
    for (const [u, v, w, d] of [[0, 2.5, 5.2, 0.14], [0, -2.5, 5.2, 0.14], [2.5, 0, 0.14, 5.2], [-2.5, 0, 0.14, 5.2]]) add(kit.box, mat.wood, ...((p) => [p[0], y + 9.6, p[1]])(beside(x, z, a, u, v)), w, 1.1, d, { ry: a });
    add(shapes.roof(4), mat.roof, x, y + 13.2, z, 7.6, 2.6, 7.6, { ry: a });
    for (let k = 0; k < 14; k++) add(kit.box, mat.timber, ...((p) => [p[0], y + 0.4 + k * 0.66, p[1]])(beside(x, z, a, 0, -3)), 0.9, 0.1, 0.12, { ry: a });
    people.standing.push({ x: x + Math.sin(a), z: z + Math.cos(a), y: y + 9.66, yaw: a, guard: true });
    flames.push([...beside(x, z, a, 2.6, 2.6).flatMap((v, i) => (i ? [y + 11, v] : [v])), 0.5]);
  };
  for (const a of [Math.PI + 0.55, Math.PI + 1.75, -0.65]) lookout(cx + Math.sin(a) * (R - 1), cz + Math.cos(a) * (R - 1), a);

  // ---------- Landing stage ----------
  const { from: [px, pz], length } = pier;
  const deck = 2.6;
  for (let d = -12; d < length; d += 4) {
    const x = px + d;
    add(kit.box, mat.wood, x + 2, deck - 0.3, pz, 4.06, 0.32, 7);
    for (const s of [-3.2, 3.2]) add(kit.cylinder, mat.timber, x + 2, -16, pz + s, 0.5, 16 + deck + (d % 12 === 0 ? 1.2 : -0.2), 0.5);
  }
  add(kit.box, mat.wood, px + length + 4, deck - 0.3, pz, 9, 0.34, 24);
  for (const s of [-11, -4, 4, 11]) for (const u of [1, 7.6]) add(kit.cylinder, mat.timber, px + length + u, -16, pz + s, 0.6, 19.6, 0.6);
  for (let k = 0; k < 9; k++) {
    const [x, z] = [px + 6 + k * 11, pz + (k % 2 ? 2 : -2)];
    near.add(x, deck, z, (put, r) => {
      for (let i = 0; i < 5; i++) put(i % 2 ? 'tun' : 'box', { x: x + r.range(-1.6, 1.6), y: deck, z: z + r.range(-0.6, 0.6), sx: 0.8, sy: 0.9, sz: 0.8, ry: r() * 3, color: r.pick(['#6a4f36', '#8a6c4a', '#a08a62', '#5f4a36']) });
    });
    if (k % 3 === 1) people.standing.push({ x, z: pz - 1, y: deck + 0.05, yaw: k });
  }
  for (const s of [-1, 1]) {
    flames.push([px + length + 8, deck + 3.4, pz + s * 11, 0.7]);
    add(kit.box, mat.metal, px + length + 8, deck + 3, pz + s * 11, 0.6, 0.3, 0.6);
  }

  // ---------- Ships ----------
  const fleet = createFleet(THREE, kit, { random, livery: { hull: '#5b4a38', stripe: P.banner, sail: '#cfdcda' }, ground, swell: 1 });
  fleet.float('galley', px + 60, pz + 11, 0, { tight: 0.4 });
  fleet.float('cog', px + 66, pz - 10.5, 3.14, { tight: 0.4 });
  for (const [z, a] of [[650, 0.12], [676, -0.08], [786, 0.06], [812, -0.1], [838, 0.1]]) fleet.beach(z % 4 ? 'longship' : 'boat', 136, z, a, 1.1);
  for (let k = 0; k < 9; k++) fleet.beach('boat', 120 + 26 * dice(k, 1), [640, 664, 692, 704, 760, 772, 800, 826, 848][k], 0.4 * (dice(k, 2) - 0.5), 1.1);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) {
    const [x, z] = [370 + row * 96 + 26 * dice(k, row), 700 + k * 74 + 24 * dice(row, k)];
    fleet.float(dice(k, row, 2) < 0.6 ? 'galley' : 'cog', x, z, 1.2 + 0.5 * dice(k, row, 3), { scale: 1.05 + 0.25 * dice(k, row, 4), deep: -6 });
  }
  for (const [type, x, z, a] of [['galley_sailing', 760, 380, 2.4], ['galley_sailing', 860, 460, 2.5], ['galley_sailing', 820, 260, 2.3], ['cog_sailing', 940, 700, 2.8], ['galley_sailing', 700, -420, 2.9], ['cog_sailing', 980, -80, 2.2]]) fleet.float(type, x, z, a, { scale: 1.2, deep: -8 });
  for (let k = 0; k < 16; k++) fleet.float('boat', random.range(230, 420), random.range(640, 1000), random() * 6.28, { deep: -3, scale: 1.1 });
  const afloat = fleet.finish();

  // ---------- The field where dragons lie ----------
  {
    const [x, , z] = anchors.find((a) => a.id === 'camp_field').pos;
    // Burnt sand, blackened stones round it and a pen of sheep that do not know what for.
    for (let k = 0; k < 34; k++) {
      const a = (k / 34) * 6.283;
      const r = 70 + 5 * dice(k, 1);
      const [sx, sz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      if (onWay(sx, sz, 4)) continue;
      const w = 1.4 + 1.8 * dice(k, 2);
      add(shapes.rock(k), mat.dark, sx, ground(sx, sz) + 0.2, sz, w * 1.4, w, w, { ry: k });
    }
    const [sx, sz] = [x + 96, z + 26];
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * 6.283;
      const [fx, fz] = [sx + Math.sin(a) * 14, sz + Math.cos(a) * 14];
      add(kit.cylinder, mat.timber, fx, ground(fx, fz) - 0.4, fz, 0.18, 1.9, 0.18);
      for (const h of [0.5, 1.05]) add(kit.box, mat.wood, ...((p) => [p[0], ground(fx, fz) + h, p[1]])([sx + Math.sin(a + 0.12) * 13.9, sz + Math.cos(a + 0.12) * 13.9]), 3.5, 0.12, 0.08, { ry: a + 0.12, shadow: false });
    }
    for (let k = 0; k < 26; k++) people.flock.push([sx + (dice(k, 1) - 0.5) * 17, sz + (dice(k, 2) - 0.5) * 17]);
    for (const s of [-1, 1]) pole(x + 60, z - 40 + s * 8, 2.4, 12, 3, 8, true);
    for (let k = 0; k < 5; k++) people.standing.push({ x: x + 66 + k * 1.6, z: z - 26 + (k % 2) * 2, yaw: -1.9, guard: k % 2 === 0 });
  }

  // ---------- Work ----------
  for (const [x, z, a] of [[86, 668, 1.4], [84, 806, 1.7], [92, 690, 1.2]]) fishRack(stage, x, z, a, 8);
  for (const [x, z] of [[78, 758], [70, 700], [-70, 812]]) stage.crates(x, z, 7);
  for (const [x, z] of [[80, 718], [-96, 700]]) stage.barrels(x, z, 7);
  for (const [x, z, a] of [[-46, 668, 0.3], [30, 812, 1.2]]) stage.woodpile(x, z, a, 4);
  {
    // Smith under a sail, and tents for the wounded near the water.
    const [x, z] = [48, 690];
    const y = ground(x, z);
    for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) add(kit.cylinder, mat.timber, x + u, y - 0.3, z + v, 0.2, 3.6 + (v > 0 ? 0 : 0.9), 0.2);
    add(kit.box, kit.material({ color: '#b7a888', side: THREE.DoubleSide, roughness: 0.95 }), x, y + 3.8, z, 7.4, 0.08, 7.4, { rx: 0.14 });
    add(shapes.column(8, 1.2), mat.dark, x - 1.4, y, z - 1, 1.9, 1, 1.9);
    flames.push([x - 1.4, y + 0.9, z - 1, 0.8]);
    add(kit.box, mat.metal, x + 1.2, y + 0.6, z, 1, 0.34, 0.4);
    add(kit.cylinder, mat.timber, x + 1.2, y, z, 0.6, 0.62, 0.6);
    people.standing.push({ x: x + 1.2, z: z + 1, yaw: 3.1 }, { x: x - 1, z: z + 1.2, yaw: 3 });
  }
  for (const s of [-1, 1]) pole(px - 14, pz + s * 9, 1.571, 12, 3, 8.5, s > 0);
  people.routes.push([[cx + 16, cz], [px - 10, pz], [px + length - 4, pz]], [[cx, cz + 22], [-84, 846], [-140, 925]], [[-60, 706], [-100, 650], [-60, 590], [-30, 500]], [[cx - 30, cz - 20], [cx - 50, cz + 34], [cx + 10, cz + 60], [cx + 60, cz + 30]]);

  const gulls = ravens(THREE, kit, [px + 60, 30, pz], 44, 110, '#ecebe6');
  return stage.finish({
    livery: SEAFARERS, cloths: SEAFARER_CLOTHS, perRoute: 12,
    floor: (x, z) => (Math.abs(z - pz) < 3.4 && x > px - 12 && x < px + length + 8 ? deck + 0.02 : ground(x, z)),
    update(dt, camera, time) {
      afloat.update(time, camera);
      gulls(time);
    },
  });
}
