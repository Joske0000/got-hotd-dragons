// Round the castle: the sluices of the moat, water mills, the ferry, boats on both rivers, an orchard, hay meadows,
// willows along the water and the camp of the river lords' host.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { createFleet } from '../../builder/boats.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createPlan } from '../../builder/plan.js';
import { createStage } from '../../builder/stage.js';
import { tent } from '../highgarden/parts.js';
import { fishRack } from '../pyke/parts.js';
import { CLOTHS, LIVERY, trout, waterWheel, waves } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 157 } = {}) {
  const { palette: P, moat, mills, camp, ferry, rivers } = layout;
  const stage = createStage(THREE, {
    id: 'riverrun-banks', terrain, quality, seed, course: 0.6, moss: 1.6,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#94826d', roof: '#6d6047', timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, people, trees } = stage;
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.8 });
  const wheelShape = waterWheel(THREE, kit);
  const wheels = [];
  const wheel = (x, z, a, r, speed) => {
    const m = kit.mesh(wheelShape, painted, x, r * 0.62, z);
    m.scale.set(r, r, r * 0.9);
    m.rotation.order = 'YXZ';
    m.rotation.y = a;
    m.userData.soft = true;
    wheels.push({ m, x, z, speed });
  };
  const plan = createPlan(layout);
  const free = (x, z, more = 2) => !plan.kept(x, z, more) && !plan.streets.some((s) => edgeOf({ line: s.line, width: s.width }).edge(x, z) > -more);

  // ---------- Sluices ----------
  for (const [[ax, az], [bx, bz], t] of [[moat[0], moat[1], 0.6], [moat[3], moat[2], 0.5]]) {
    const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t];
    const a = Math.atan2(ax - bx, az - bz); // looks to the river
    const at = (u, v) => beside(x, z, a, u, v);
    const put = (geometry, m, u, y, v, sx, sy, sz, extra = {}) => add(geometry, m, at(u, v)[0], y, at(u, v)[1], sx, sy, sz, { ry: a, ...extra });
    for (const u of [-18, -6, 6, 18]) {
      put(kit.box, mat.stone, u, -6, 0, 2.8, 15.5, 7);
      put(kit.box, mat.trim, u, 9.4, 0, 3.4, 0.5, 7.6);
    }
    put(kit.box, mat.stone, 0, 9.8, 0, 40, 1, 6);
    for (const v of [-2.7, 2.7]) put(kit.box, mat.trim, 0, 10.8, v, 40, 1.05, 0.5);
    for (const u of [-12, 0, 12]) {
      // Leaves of oak, each on two chains; the middle one is drawn up.
      const y = u ? -4.6 : 1.8;
      put(kit.box, mat.timber, u, y, 2.6, 9, 6.6, 0.5);
      for (const h of [1, 3.2, 5.4]) put(kit.box, mat.metal, u, y + h, 2.9, 9, 0.3, 0.2);
      for (const s of [-3, 3]) put(kit.box, mat.metal, u + s, y + 6.4, 2.6, 0.16, 4.4 - y, 0.16);
      put(kit.cylinder, mat.timber, u, 12, 0, 0.9, 0.5, 0.9);
      put(kit.box, mat.timber, u, 11.4, 0, 6.6, 0.5, 0.5);
    }
    stage.tower(...at(21.5, 0), 4.6, 8, 8, { n: 4, a, top: 'cone', foot: 14, pitch: 1.3 });
    people.standing.push({ x: at(4, -1)[0], z: at(4, -1)[1], y: 10.85, yaw: a, guard: true });
  }

  // ---------- Mills ----------
  for (const [i, [mx, mz]] of mills.entries()) {
    // At the edge of the water, wherever that is.
    let z = mz + 70;
    while (z > mz - 60 && ground(mx, z) > 3) z -= 1;
    const a = Math.PI; // to the river
    const y = Math.max(5, ground(mx, z + 6));
    stage.hall(mx, z + 7, a, 13, 10, 8.4, { y, rise: 7, bays: 3, chimneys: 1, foot: 12, door: false });
    stage.hall(mx + 15, z + 13, a + 1.571, 11, 8, 4, { y: ground(mx + 15, z + 13), rise: 5, bays: 2, chimneys: 0, material: mat.wood });
    wheel(mx, z - 2.6, a, 5, 0.6 + 0.1 * i);
    add(kit.box, mat.dark, mx, -8, z - 5.6, 4, 12.4, 1.4);
    // A trough of boards brings the water.
    for (let k = 0; k < 6; k++) {
      add(kit.box, mat.wood, mx - 6 - k * 5, 0.4, z - 2.6, 5.1, 1.1, 0.25);
      add(kit.box, mat.wood, mx - 6 - k * 5, 0.4, z - 5, 5.1, 1.1, 0.25);
      for (const v of [-2.4, -5.2]) add(kit.cylinder, mat.timber, mx - 4 - k * 5, -7, z + v, 0.34, 9, 0.34);
    }
    stage.crates(mx + 8, z + 14, 6);
    stage.barrels(mx - 9, z + 15, 4);
    people.carts.push({ x: mx - 2, z: z + 19, ry: 1.4 + i });
    for (const u of [-3, 4]) people.standing.push({ x: mx + u, z: z + 17, yaw: u });
  }

  // ---------- Boats and the ferry ----------
  const fleet = createFleet(THREE, kit, { ground, random, swell: 0.3 });
  /** A landing stage from (x, z) towards `a`. */
  const jetty = (x, z, a, long, deck = 1.6) => {
    for (let d = 0; d < long; d += 3) {
      const [px, pz] = beside(x, z, a, 0, d);
      add(kit.box, mat.wood, px, deck - 0.25, pz, 3.6, 0.25, 3.06, { ry: a });
      if (d % 6 === 0) for (const s of [-1.7, 1.7]) add(kit.cylinder, mat.timber, ...((p) => [p[0], -8, p[1]])(beside(x, z, a, s, 0 + d)), 0.36, 8 + deck + (d % 12 ? 0 : 1), 0.36);
    }
  };
  /** From (x, z) towards `a` to where the water begins. */
  const shoreOf = (x, z, a) => {
    for (let d = 0; d < 140; d++) {
      const p = beside(x, z, a, 0, d);
      if (ground(...p) < 1.7) return p;
    }
    return [x, z];
  };
  {
    const [fx, fz] = ferry.from;
    const [tx, tz] = ferry.to;
    const a = Math.atan2(tx - fx, tz - fz);
    const near = shoreOf(fx - 40, fz, a);
    const far = shoreOf(tx + 60, tz, a + Math.PI);
    jetty(...near, a, 15);
    jetty(...far, a + Math.PI, 15);
    const reach = Math.hypot(far[0] - near[0], far[1] - near[1]);
    for (const [p, s] of [[near, -1], [far, 1]]) {
      const [x, z] = beside(...p, a, 5, s * 3);
      add(kit.cylinder, mat.timber, x, ground(x, z) - 1, z, 0.7, 5.5, 0.7);
      stage.torch(x, ground(x, z) + 3.4, z, a, 0.8);
      stage.hall(...beside(...p, a, -13, s * 12), a, 10, 7, 3.6, { rise: 4.6, bays: 2, chimneys: 1, material: mat.wood });
      people.standing.push({ x: beside(...p, a, 3, s * 5)[0], z: beside(...p, a, 3, s * 5)[1], yaw: a });
    }
    const [mx, mz] = beside(...near, a, 5, reach / 2);
    add(kit.box, mat.timber, mx, 2.7, mz, 0.12, 0.12, reach + 4, { ry: a }); // the rope
    fleet.float('barge', ...beside(...near, a, 3.6, reach * 0.42), a + Math.PI / 2, { tight: 0.6 });
    for (let d = 5; d < 15; d += 7) fleet.float('boat', ...beside(...near, a, -4, d), a + 1.571, { tight: 0.6 });
  }
  {
    // Landing stage of the village's fishermen on the Tumblestone.
    const p = shoreOf(-470, -130, Math.PI);
    jetty(...p, Math.PI, 26);
    for (let d = 8; d < 26; d += 8) for (const s of [-1, 1]) fleet.float('boat', ...beside(...p, Math.PI, s * 4, d), 0.1 * s, { tight: 0.6 });
    for (let k = 0; k < 4; k++) fishRack(stage, p[0] + 14 + k * 11, p[1] + 13 + (k % 2) * 4, 0.1, 8);
  }
  for (const [name, count] of [['tumblestone', 11], ['red_fork', 13]]) {
    const line = rivers[name];
    for (let k = 0; k < count; k++) {
      const i = Math.floor(random() * (line.length - 1));
      const t = random();
      const [x, z] = [0, 1].map((n) => line[i][n] + (line[i + 1][n] - line[i][n]) * t + random.range(-26, 26));
      const a = Math.atan2(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) + Math.PI / 2;
      if (Math.max(Math.abs(x), Math.abs(z)) < 860) fleet.float(k % 4 === 0 ? 'poleboat' : k % 7 === 1 ? 'barge' : 'boat', x, z, a + random.range(-0.3, 0.3), { deep: -3 });
    }
  }
  const afloat = fleet.finish();

  // ---------- Willows, orchard and hay ----------
  for (const line of [rivers.tumblestone, rivers.red_fork]) for (let i = 1; i < line.length; i++) for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
    const t = dice(i * 10 + k, s + 2, line.length);
    const [dx, dz] = [line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]];
    const l = Math.hypot(dx, dz);
    const out = 62 + 34 * dice(k, i, 5);
    const [x, z] = [line[i - 1][0] + dx * t - (dz / l) * out * s, line[i - 1][1] + dz * t + (dx / l) * out * s];
    if (Math.max(Math.abs(x), Math.abs(z)) > 850 || !free(x, z, 6)) continue;
    const h = ground(x, z);
    if (h > 1.4 && h < 11) trees.push({ x, z, kind: dice(k, i) < 0.72 ? TREE.willow : TREE.birch, size: 0.75 + 0.45 * dice(k, i, 9) });
  }
  {
    const area = edgeOf({ outline: layout.orchard });
    const a = -0.2;
    for (let u = -90; u < 90; u += 11) for (let v = -90; v < 90; v += 10) {
      const [x, z] = beside(-482, -2, a, u, v);
      if (area.edge(x, z) > 5) trees.push({ x: x + dice(u, v) * 2, z: z + dice(v, u) * 2, kind: TREE.orchard, size: 0.62 + 0.2 * dice(u, v, 3) });
    }
    for (let k = 0; k < 7; k++) people.standing.push({ x: -482 + 60 * (dice(k, 1) - 0.5), z: 60 * (dice(k, 2) - 0.5), yaw: k });
    stage.crates(-474, 42, 6);
    people.carts.push({ x: -466, z: 46, ry: 0.6 });
  }
  const straw = kit.clay({ color: '#c2a256', roughness: 1 }, { size: 3, weather: 0.5 });
  for (const [cx, cz, n] of [[-330, 540, 14], [-620, 520, 12], [230 - 420, 640, 12]]) {
    for (let k = 0; k < n; k++) {
      const [x, z] = [cx + (k % 4) * 24 + 7 * dice(k, 1), cz + Math.floor(k / 4) * 26 + 7 * dice(k, 2)];
      if (!free(x, z, 4)) continue;
      const s = 3.4 + 1.6 * dice(k, 4);
      const y = ground(x, z);
      add(shapes.dome('pointed'), straw, x, y - 0.2, z, s, s * 1.15, s, { ry: k });
      add(kit.cylinder, mat.timber, x, y + s, z, 0.14, 1.2, 0.14);
    }
    for (let k = 0; k < 4; k++) people.standing.push({ x: cx + 15 + k * 14, z: cz + 14 + (k % 2) * 25, yaw: k * 2 });
    people.carts.push({ x: cx + 34, z: cz + 38, ry: 1 });
  }

  // ---------- The camp of the river lords ----------
  {
    const { at: [cx, cz], radius: R } = camp;
    const colours = [['#2c4f86', '#c9ced2'], ['#9c2b2b', '#e0d6c2'], ['#5b3f73', '#d9d2bd'], ['#3a6a4a', '#d8d2b0'], ['#8a6a2a', '#2a2a2c'], ['#a45a2a', '#e6ddc8']];
    const kinds = colours.map(([one, two]) => tent(THREE, kit, one, two));
    const cloth = waves(THREE, kit, P.banner, P.red);
    const fish = trout(THREE, kit);
    const pole = (x, z, high, a, w, h, color) => {
      const y = ground(x, z);
      add(kit.cylinder, mat.timber, x, y - 0.6, z, 0.22, high + 0.8, 0.22);
      stage.banner(x, y + high, z, a, w, h, color ? mat.plain : cloth);
      if (!color) add(fish, painted, ...((p) => [p[0], y + high - h * 0.46, p[1]])(beside(x, z, a, 0, 0.6)), w * 0.95, w * 0.95, 0.6, { ry: a });
    };
    // The commander's tent in the middle, those of the lords round it, then rows of small ones.
    const y0 = ground(cx, cz);
    add(kinds[0], painted, cx, y0 - 0.1, cz, 17, 13, 17);
    for (const s of [-1, 1]) add(kinds[0], painted, cx + s * 11, y0 - 0.1, cz + 2, 9, 7.4, 9);
    for (const s of [-1, 1]) pole(cx + s * 6, cz - 12, 11, Math.PI, 2.8, 7.5);
    for (let k = 0; k < 6; k++) stage.brazier(cx + Math.sin(k * 1.047) * 17, cz + Math.cos(k * 1.047) * 17, 0.9);
    const lanes = (a) => Math.abs(((a / (Math.PI / 2)) % 1) - 0.5) > 0.42; // four ways lead to the middle
    let n = 0;
    for (let r = 27; r < R; r += 9.5) for (let k = 0, c = Math.floor((r * 6.283) / 9.6); k < c; k++) {
      const a = ((k + 0.5) / c) * 6.283;
      if (lanes(a) || dice(k, r) < 0.12) continue;
      const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
      if (plan.streets.some((s) => edgeOf({ line: s.line, width: s.width }).edge(x, z) > -5)) continue;
      const lord = r < 30;
      const size = lord ? 8.5 : 4.6 + 1.4 * dice(k, r, 2);
      add(kinds[lord ? k % 6 : Math.floor((a / 6.283) * 6)], painted, x, ground(x, z) - 0.1, z, size, size * 0.86, size, { ry: a });
      n++;
      if (lord && k % 2) add(shapes.cloth(), mat.plain, x + 0.9, ground(x, z) + size * 0.86 + 2, z, 1, 2.4, 1, { rz: 1.571, color: colours[k % 6][0], shadow: false });
      if (n % 3 === 0) people.standing.push({ x: x + Math.sin(a) * 4.4, z: z + Math.cos(a) * 4.4, yaw: a + 2, guard: n % 2 === 0 }, { x: x + Math.sin(a) * 4.4 + 1.2, z: z + Math.cos(a) * 4.4 + 1, yaw: a - 1 });
      if (n % 7 === 0) stage.barrels(x + Math.sin(a) * 4, z + Math.cos(a) * 4, 3);
      if (n % 9 === 0) {
        const [fx, fz] = [x + Math.sin(a + 0.09) * 4.6, z + Math.cos(a + 0.09) * 4.6];
        for (let i = 0; i < 6; i++) add(shapes.rock(i), mat.dark, fx + Math.sin(i * 1.05) * 0.9, ground(fx, fz), fz + Math.cos(i * 1.05) * 0.9, 0.5, 0.4, 0.5);
        stage.flames.push([fx, ground(fx, fz) + 0.1, fz, 0.7]);
        stage.smoke(fx, ground(fx, fz) + 1.2, fz, { rise: 20, size: [0.8, 8], count: 6, thick: 0.3 });
      }
    }
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      people.routes.push([[cx + Math.sin(a) * 14, cz + Math.cos(a) * 14], [cx + Math.sin(a) * (R - 4), cz + Math.cos(a) * (R - 4)]]);
      // Sharpened stakes between the ways in.
      for (let i = 4; i < 30; i++) {
        const b = a + (i / 34) * (Math.PI / 2) + 0.02;
        const [x, z] = [cx + Math.sin(b) * (R + 5), cz + Math.cos(b) * (R + 5)];
        if (plan.streets.some((s) => edgeOf({ line: s.line, width: s.width }).edge(x, z) > -3)) continue;
        add(kit.cone, mat.timber, x, ground(x, z) - 0.7, z, 0.44, 4, 0.44, { ry: b, rx: 0.5 });
      }
      const p = [cx + Math.sin(a + 0.1) * (R + 4), cz + Math.cos(a + 0.1) * (R + 4)];
      pole(...p, 10, a, 2.4, 6.5);
    }
  }

  onRuin(THREE, kit, (inside) => wheels.forEach((w) => inside(w.x, w.z) && (w.m.visible = false)));
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 9,
    update(dt, camera, time) {
      afloat.update(time, camera);
      for (const w of wheels) w.m.rotation.z -= dt * w.speed;
    },
  });
}
