// The port of the island: a short quay, longships drawn up on the shingle before their sheds, racks of fish, the lord's
// tower, a ruined sept, a shrine to the god below the waves, furnaces, and dry stone walls over the hills.
import { edgeOf, dice } from '../../builder/maths.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { skeleton } from '../driftmark/parts.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, fishRack, kraken, LIVERY, shipShed } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 71 } = {}) {
  const { palette: P, harbour, shore } = layout;
  const stage = createStage(THREE, {
    id: 'pyke-harbour', terrain, quality, seed, course: 0.55, moss: 2.2,
    colours: { stone: '#87867e', dark: '#5f5e58', trim: '#a3a29a', paving: '#7f7d75', roof: '#565b5a', timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, people, near } = stage;
  const turf = kit.roofing({ color: '#6c7048', side: THREE.DoubleSide }, { size: 9 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const plaster = ['#8c8a82', '#7a7972', '#99968c', '#a19d90'].map((color) => kit.masonry({ color }, { course: 0.42, weather: 1.1, moss: 2 }));
  const caps = ['#565b5a', '#6b6a55', '#4d5354', '#666352'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 6 }));

  const { fleet, far } = createPort(THREE, stage, {
    ...harbour, plaster, caps, livery: layout.fleet,
    shed: ({ x, z, a, y, w, deep, i }) => {
      stage.hall(x, z, a + (i % 3 ? Math.PI / 2 : 0), i % 3 ? deep * 0.8 : w, i % 3 ? w * 0.8 : 9, i % 4 === 2 ? 7.4 : 4, { y, rise: 5.4, material: plaster[i % 4], cap: caps[(i * 3) % 4], bays: 2, chimneys: i % 2, foot: 3 });
      fishRack(stage, ...beside(x, z, a, 0, deep / 2 + 2.6), a, w * 0.6);
    },
  });

  // ---------- Ships on the shingle ----------
  const lengths = shore.slice(1).map((p, i) => Math.hypot(p[0] - shore[i][0], p[1] - shore[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  /** A place `d` metres along the shore, `v` metres towards the sea; `a` looks out to sea. */
  const along = (d, v) => {
    let i = 0;
    while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
    const [dx, dz] = [(shore[i + 1][0] - shore[i][0]) / lengths[i], (shore[i + 1][1] - shore[i][1]) / lengths[i]];
    return { x: shore[i][0] + dx * d + dz * v, z: shore[i][1] + dz * d - dx * v, a: Math.atan2(dz, -dx) };
  };
  for (let d = 6, k = 0; d < total - 4; d += 11.5, k++) {
    const { x, z, a } = along(d, 4 + 5 * dice(k, 2));
    fleet.beach('longship', x, z, a - Math.PI / 2 + 0.12 * (dice(k) - 0.5) + (dice(k, 5) < 0.3 ? Math.PI : 0), 0.92 + 0.14 * dice(k, 3));
  }
  for (let d = 12, k = 0; d < total; d += 17, k++) {
    const { x, z, a } = along(d, -46);
    if (k % 4 === 3) {
      // One is being built.
      const y = Math.max(ground(x, z), ground(...beside(x, z, a, 0, 14)));
      if (k === 3) add(skeleton(THREE, kit, 0.55), painted, x, y + 0.5, z, 0.8, 0.8, 0.8, { ry: a - Math.PI / 2 });
      stage.woodpile(...beside(x, z, a, 7, 2), a, 6);
      stage.crates(...beside(x, z, a, -7, 6), 6);
      for (const u of [-5, 5]) people.standing.push({ x: beside(x, z, a, u, 0)[0], z: beside(x, z, a, u, 0)[1], yaw: a + (u > 0 ? -1.5 : 1.5) });
      continue;
    }
    shipShed(stage, turf, x, z, a);
    if (k % 2 === 0) fleet.beach('longship', ...beside(x, z, a, 0, 3), a - Math.PI / 2, 0.95);
  }
  for (let k = 0; k < 14; k++) {
    const { x, z, a } = along(random() * total, -24 + 5 * random());
    fishRack(stage, x, z, a + 1.571, 8);
    if (k % 3 === 0) people.standing.push({ x: x + 2, z: z + 3, yaw: a }, { x: x + 3.2, z: z + 3.6, yaw: a + 2.4 });
    if (k % 4 === 0) stage.barrels(x - 5, z + 2, 4);
  }

  // ---------- On the water ----------
  const wind = -0.6;
  for (const [type, x, z, yaw, scale] of [['longship', 20, 1010, wind, 1.2], ['longship', -20, 1075, wind, 1], ['longship', -95, 1125, wind, 1.05], ['longship', -180, 1190, wind, 1], ['longship', -270, 1250, wind, 1.1], ['longship', -340, 1330, wind, 1], ['cog', -110, 1210, wind, 0.9], ['galley', 180, 1180, wind, 0.9], ['longship', 560, 640, 0.5, 1.2], ['longship', 640, 700, 0.5, 1.1], ['longship', 700, 590, 0.55, 1.1], ['cog_sailing', 980, 1130, 0.6, 1], ['longship', 330, 170, 1.1, 0.9]]) if (far(x, z, 10)) fleet.float(type, x, z, yaw, { scale });
  for (let i = 0; i < 400 && (fleet.lists.boat?.length ?? 0) < 34; i++) {
    const [x, z] = [random.range(-460, 120), random.range(930, 1400)];
    if (far(x, z, 8)) fleet.float('boat', x, z, random() * 6.283, { deep: -2 });
  }
  const afloat = fleet.finish();

  // ---------- The lord's tower ----------
  {
    const { at: [x, z], top: y } = layout.lords_keep;
    stage.curtain(Array.from({ length: 12 }, (_, k) => [x + Math.sin(k * 0.5236) * 32, z + Math.cos(k * 0.5236) * 32]), { base: y, high: 6, thick: 2.4, foot: 12, guard: 50, gaps: [{ at: [x + 2, z + 32], r: 8 }] });
    stage.tower(x - 5, z - 6, 9, y, 25, { n: 4, a: 0, top: 'both', foot: 8 });
    stage.hall(x + 16, z - 4, -1.571, 24, 10, 6.4, { y, rise: 7, bays: 4 });
    stage.hall(x - 16, z + 16, 0.6, 14, 8, 4.6, { y, rise: 5.6, bays: 2 });
    stage.banner(x - 5, y + 20, z + 3.2, 0, 4, 10);
    add(kraken(THREE, kit), painted, x - 5, y + 16, z + 4, 3.4, 3.6, 0.9);
    for (const s of [-1, 1]) stage.tower(x + 2 + s * 9, z + 31, 3.4, y, 10, { foot: 10 });
    stage.brazier(x + 4, z + 14, 1.2, y);
  }

  // ---------- The sept that nobody built up again ----------
  {
    const [x, z] = layout.sept;
    const y = ground(x, z);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283;
      const h = [9, 4, 7.5, 2.4, 10.5, 5, 3][k];
      const [px, pz] = [x + Math.sin(a) * 9, z + Math.cos(a) * 9];
      add(kit.box, mat.trim, px, y - 1.5, pz, 7.4, h + 1.5, 1, { ry: a });
      if (h > 7) add(shapes.arch(0.26, 0.4, 0.8, true), mat.trim, px, y + 1.5, pz, 6, h, 1.3, { ry: a });
      add(shapes.column(8, 0.9), mat.stone, x + Math.sin(a + 0.449) * 10, y - 1.5, z + Math.cos(a + 0.449) * 10, 1.8, h * 0.9 + 2, 1.8);
    }
    for (let k = 0; k < 16; k++) {
      const [px, pz] = [x + (dice(k, 1) - 0.5) * 22, z + (dice(k, 2) - 0.5) * 22];
      const size = 0.8 + 1.4 * dice(k, 3);
      add(shapes.rock(k), mat.stone, px, ground(px, pz) + 0.1, pz, size, size * 0.7, size, { ry: k });
    }
  }

  // ---------- The shrine of the drowned ----------
  {
    // Ribs of a whale and driftwood stand in the surf, so that every tide covers their feet.
    const { x, z, a } = along(total - 2, 34);
    const s = sculpt(THREE);
    for (let k = 0; k < 7; k++) for (const d of [-1, 1]) {
      const h = 8.5 - Math.abs(k - 2.6) * 0.9;
      s.add(pipe(THREE, [[d * 3.2, -2, k * 2.6 - 8, 0.34], [d * 4.1, h * 0.35, k * 2.6 - 8, 0.33], [d * 3.4, h * 0.78, k * 2.6 - 7.7, 0.26], [d * 1.1, h, k * 2.6 - 7.4, 0.12]], 7), k % 2 ? '#d8d3c4' : '#c9c3b0');
    }
    add(kit.own(s.build()), painted, x, Math.max(-0.6, ground(x, z)), z, 1, 1, 1, { ry: a });
    const [sx, sz] = beside(x, z, a, 0, -17);
    add(shapes.column(5, 0.8), mat.dark, sx, ground(sx, sz) - 0.6, sz, 4, 1.8, 4);
    add(kraken(THREE, kit, '#7b6f5c', '#5f5546'), painted, sx, ground(sx, sz) + 3.2, sz, 4.4, 4.6, 7, { ry: a + Math.PI });
    for (let k = 0; k < 6; k++) people.standing.push({ x: beside(sx, sz, a, (k - 2.5) * 1.5, -5 - (k % 2))[0], z: beside(sx, sz, a, (k - 2.5) * 1.5, -5 - (k % 2))[1], yaw: a });
    for (const u of [-5, 5]) stage.brazier(...beside(sx, sz, a, u, -2), 1.1);
  }

  // ---------- Furnaces ----------
  {
    const [x, z] = layout.smelters;
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + 0.3;
      const [px, pz] = [x + Math.sin(a) * 20, z + Math.cos(a) * 20];
      const y = ground(px, pz);
      add(shapes.column(8, 0.55), mat.dark, px, y - 1, pz, 7, 9, 7);
      add(shapes.arch(0.3, 0.3, 0.7), mat.stone, ...[beside(px, pz, a + Math.PI, 0, 3)[0], y - 0.4, beside(px, pz, a + Math.PI, 0, 3)[1]], 3.6, 3.4, 1.6, { ry: a });
      add(kit.box, mat.embers, ...[beside(px, pz, a + Math.PI, 0, 2.9)[0], y, beside(px, pz, a + Math.PI, 0, 2.9)[1]], 2.2, 1.7, 1.2, { ry: a, shadow: false });
      add(kit.cylinder, mat.embers, px, y + 7.7, pz, 3, 0.4, 3, { shadow: false });
      stage.flames.push([px, y + 7.9, pz, 0.7]);
      stage.smoke(px, y + 10, pz, { shade: 0.32, count: 12, rise: 46 });
      people.standing.push({ x: beside(px, pz, a + Math.PI, 1, 6)[0], z: beside(px, pz, a + Math.PI, 1, 6)[1], yaw: a });
    }
    stage.hall(x - 34, z + 6, 1.4, 20, 9, 4.4, { rise: 5.6, bays: 3 });
    stage.hall(x + 30, z - 20, -1, 16, 8, 4, { rise: 5, bays: 2 });
    for (let k = 0; k < 26; k++) {
      // Heaps of slag and ore.
      const [px, pz] = [x + (dice(k, 11) - 0.5) * 74, z + (dice(k, 12) - 0.5) * 74];
      if (Math.hypot(px - x, pz - z) < 27 && Math.hypot(px - x, pz - z) > 12) continue;
      const size = 2 + 4 * dice(k, 13);
      add(kit.cone, mat.plain, px, ground(px, pz) - 0.4, pz, size * 1.6, size * 0.7, size * 1.6, { color: k % 3 ? '#3b3632' : '#6b4634' });
    }
  }

  // ---------- Dry stone walls ----------
  for (const { outline, angle_deg } of layout.crofts) {
    const { edge, box } = edgeOf({ outline });
    const a = (angle_deg * Math.PI) / 180;
    const [mx, mz] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const reach = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2;
    for (const turn of [0, 1]) for (let v = -reach, row = 0; v < reach; v += (turn ? 74 : 52) * (0.8 + 0.4 * dice(row, turn, mx)), row++) for (let u = -reach; u < reach; u += 5) {
      const off = v + 5 * Math.sin(u * 0.03 + row * 2);
      const [x, z] = beside(mx, mz, a, turn ? off : u, turn ? u : off);
      if (edge(x, z) < 2 || dice(Math.round(u / 5), row, turn) < 0.07 || (turn && dice(Math.floor((u + reach) / 60), row, 3) < 0.35)) continue;
      const b = a + (turn ? Math.PI / 2 : 0);
      const [p, q] = [beside(x, z, b, -2.5, 0), beside(x, z, b, 2.5, 0)];
      const [h0, h1] = [ground(...p), ground(...q)];
      add(kit.box, plaster[row % 3], x, (h0 + h1) / 2 - 0.5, z, 5.3, 1.75, 0.75, { ry: b - 0.06 * Math.cos(u * 0.03 + row * 2), rz: Math.atan2(h1 - h0, 5), shadow: false });
      if ((u + row) % 2 < 1) near.add(x, h0, z, (put, r) => {
        for (let k = 0; k < 9; k++) {
          const [px, pz] = beside(x, z, b, r.range(-2.5, 2.5), r.range(-0.3, 0.3));
          const size = r.range(0.35, 0.75);
          put('stone', { x: px, y: h0 + ((h1 - h0) * 0.5) + 1.2 + r.range(-0.1, 0.12), z: pz, sx: size, sy: size * 0.6, sz: size, ry: r() * 6 });
        }
      });
    }
  }
  // Old stones round the moor.
  const { at: [cx, cz], radius: r } = layout.moor;
  for (let k = 0; k < 15; k++) {
    const b = k * 0.4189;
    const [x, z] = [cx + Math.sin(b) * (r + 6), cz + Math.cos(b) * (r + 6)];
    add(shapes.column(4, 0.7), mat.dark, x, ground(x, z) - 1.5, z, 3, 6 + 4 * dice(k, 9), 1.9, { ry: b, rx: 0.12 * (dice(k, 8) - 0.5), rz: 0.2 * (dice(k, 6) - 0.5) });
  }

  const gulls = [ravens(THREE, kit, [-250, 24, 1080], 44, 130, '#e4e6e4'), ravens(THREE, kit, [-520, 18, 1290], 30, 80, '#e4e6e4')];
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 14,
    update(dt, camera, time) {
      afloat.update(time, camera);
      for (const fly of gulls) fly(time);
    },
  });
}
