// The three winding walls with their gates in one line, cloths over the lanes between them, little courts, and the port.
import { dice } from '../../builder/maths.js';
import { mudBlock } from '../../builder/mudhouse.js';
import { createPlan } from '../../builder/plan.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { fountain } from '../highgarden/parts.js';
import { CLOTHS, createSouth, LIVERY, pond, sunspear } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 29 } = {}) {
  const { palette: P, harbour, walls, courts } = layout;
  const stage = createStage(THREE, {
    id: 'sunspear-walls', terrain, quality, seed, course: 0.8,
    colours: { stone: '#dcb67e', dark: '#ab8350', trim: P.trim, paving: '#cdb082', roof: P.roof, timber: P.timber, wood: '#94714a', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, tower, near } = stage;
  mat.gilt = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.28 });
  mat.open = kit.material({ color: '#3a2618' });
  mat.spray = kit.material({ color: '#e6f4f5', roughness: 0.2 });
  const clay = kit.clay({ color: 0xffffff });
  const cloth = kit.material({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.9 });
  const tile = kit.material({ color: P.tile, roughness: 0.3 });
  const water = pond(kit);
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  const [emblem, block] = [sunspear(THREE, kit), mudBlock(THREE, kit)];
  const { hole } = createSouth(THREE, stage, { tile, dome: clay });
  const low = (x, z) => Math.min(...[[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([u, v]) => ground(x + u, z + v)));

  // ---------- Walls and the threefold gate ----------
  const W = -Math.PI / 2;
  walls.forEach(({ line, high, thick, gate }, i) => {
    stage.curtain(line, { base: (x, z) => Math.max(1.5, Math.round(low(x, z) / 1.2) * 1.2), high, thick, foot: 9, closed: false, guard: 42, gaps: [{ at: gate, r: 15 }] });
    const y = ground(...gate);
    stage.gatehouse(...gate, W, { y, high: 23 + i * 1.5, wide: 12, deep: 13, r: 7, towers: 31 + i * 3 });
    for (const f of [0, Math.PI]) {
      const [x, z] = beside(...gate, W + f, 0, 7);
      add(emblem, painted, x, y + 19 + i, z, 7, 7, 6, { ry: W + f });
      add(kit.box, tile, ...[beside(...gate, W + f, 0, 6.6)[0], y + 14.6, beside(...gate, W + f, 0, 6.6)[1]], 13, 0.9, 0.4, { ry: W + f });
    }
    for (const s of [-1, 1]) {
      const [x, z] = beside(...gate, W, s * 14.7, 1.6);
      add(shapes.dome('pointed'), i === 2 ? mat.gilt : clay, x, y + 31.4 + i * 3, z, 11.4, 8.6, 11.4, { color: i === 2 ? undefined : '#f3dfb6' });
    }
    let left = 30;
    line.slice(1).forEach((q, k) => {
      const p = line[k];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < long; left += 74) {
        const [x, z] = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long];
        if (Math.hypot(x - gate[0], z - gate[1]) < 40) continue;
        const roll = dice(Math.round(x), Math.round(z));
        const y0 = Math.max(1.5, low(x, z));
        const top = high + 5 + roll * 4;
        tower(x, z, 5.2, y0, top, { n: roll < 0.4 ? 4 : 0, a: Math.atan2(x - 450, z), foot: 9 });
        if (roll > 0.62) add(shapes.dome('round'), clay, x, y0 + top + 0.2, z, 8.4, 5, 8.4, { color: '#ecd2a2' });
      }
      left -= long;
    });
    for (const [x, z] of [line[0], line.at(-1)]) {
      tower(x, z, 7.5, Math.max(1, low(x, z)), high + 11, { foot: 14 });
      add(shapes.dome('round'), clay, x, Math.max(1, low(x, z)) + high + 11.2, z, 12, 7, 12, { color: '#ecd2a2' });
    }
  });

  // ---------- Cloths over the lanes ----------
  const { streets, kept } = createPlan(layout);
  for (const s of streets) {
    if (s.kind !== 'lane' || s.district > 2) continue;
    let left = 8 + 12 * dice(s.line[0][0], s.line[0][1]);
    for (let i = 1; i < s.line.length; i++) {
      const [[ax, az], [bx, bz]] = [s.line[i - 1], s.line[i]];
      const long = Math.hypot(bx - ax, bz - az);
      for (; left < long; left += s.district === 2 ? 26 : 11) {
        const [x, z] = [ax + ((bx - ax) * left) / long, az + ((bz - az) * left) / long];
        if (dice(x, z) > 0.55 || kept(x, z, 6)) continue;
        const a = Math.atan2(bx - ax, bz - az);
        const y = ground(x, z) + 4 + 0.8 * dice(z, x);
        const color = CLOTHS[Math.floor(dice(x, z, 3) * CLOTHS.length)];
        add(kit.box, cloth, ...[beside(x, z, a, -1.45, 0)[0], y - 0.12, beside(x, z, a, -1.45, 0)[1]], 3.1, 0.05, 4.6, { ry: a, rz: -0.16, color });
        add(kit.box, cloth, ...[beside(x, z, a, 1.45, 0)[0], y - 0.12, beside(x, z, a, 1.45, 0)[1]], 3.1, 0.05, 4.6, { ry: a, rz: 0.16, color });
        near.add(x, y, z, (put, r) => {
          for (const v of [-2.3, 2.3]) {
            const [px, pz] = beside(x, z, a, -2.9, v);
            put('bar', { x: px, y: y + 0.26, z: pz, sx: 0.07, sy: 5.8, sz: 0.07, ry: a, rz: -Math.PI / 2 });
          }
          for (let k = 0; k < 3; k++) {
            const [px, pz] = beside(x, z, a, r.range(-1.6, 1.6), r.range(-1.8, 1.8));
            put('cone', { x: px, y: y - 0.75, z: pz, sx: 0.3, sy: 0.5, sz: 0.3, color: r.pick(['#d9a93e', '#b8402a', '#2f8f94']) });
          }
        });
      }
      left -= long;
    }
  }

  // ---------- Little courts with water ----------
  for (const [x, z, r] of courts) {
    const y = ground(x, z);
    fountain(stage, water, x, z, y, r * 0.5);
    for (let k = 0; k < 5; k++) stage.trees.push({ x: x + Math.sin(k * 1.257 + 0.6) * r * 0.62, z: z + Math.cos(k * 1.257 + 0.6) * r * 0.62, kind: k % 2 ? 4 : 8, size: 0.7 });
  }

  // ---------- The port ----------
  const tones = ['#d9b27c', '#e6c998', '#cfa36c', '#e9d9b6'];
  const shed = ({ x, z, a, y, w, deep, h, i }) => {
    const high = 6 + (h - 8) * 0.5;
    const color = tones[i % 4];
    add(block, clay, x, y - 4, z, w, high + 4.6, deep, { ry: a, color });
    const at = (u, v) => beside(x, z, a, u, v);
    add(hole, clay, at(0, deep / 2 - 0.1)[0], y, at(0, deep / 2 - 0.1)[1], 5.4, 5.6, 0.5, { ry: a, color: '#f3e4c2' });
    add(hole, mat.timber, at(0, deep / 2 - 0.1)[0], y, at(0, deep / 2 - 0.1)[1], 4.2, 4.9, 0.8, { ry: a });
    for (const u of [-w * 0.33, w * 0.33]) add(hole, mat.glass, at(u, deep / 2 - 0.2)[0], y + high * 0.62, at(u, deep / 2 - 0.2)[1], 0.9, 1.5, 0.6, { ry: a, shadow: false });
    if (i % 3 === 0) add(shapes.dome('round'), clay, x, y + high + 0.1, z, w * 0.7, w * 0.42, w * 0.7, { color });
    else if (i % 3 === 1) add(block, clay, at(w * 0.16, -deep * 0.16)[0], y + high - 0.4, at(w * 0.16, -deep * 0.16)[1], w * 0.6, 4.2, deep * 0.55, { ry: a, color: tones[(i + 1) % 4] });
    add(kit.box, cloth, at(0, deep / 2 + 1.7)[0], y + 5.7, at(0, deep / 2 + 1.7)[1], w * 0.9, 0.07, 4, { ry: a, rx: 0.2, color: CLOTHS[i % CLOTHS.length] });
    for (const u of [-1, 1]) add(kit.cylinder, mat.timber, at(u * w * 0.42, deep / 2 + 3.5)[0], y, at(u * w * 0.42, deep / 2 + 3.5)[1], 0.16, 5.4, 0.16);
  };
  const { fleet, far } = createPort(THREE, stage, { ...harbour, shed, plaster: tones.map((color) => kit.masonry({ color }, { course: 0.5, weather: 0.8 })), caps: [mat.roof, mat.roof, mat.roof, mat.roof], livery: layout.fleet });
  const wind = -0.5;
  for (const [type, x, z, yaw] of [['cog', 1010, -585, wind], ['cog', 930, -520, wind], ['galley', 960, -440, wind], ['cog', 880, -410, wind], ['galley', 1060, -400, wind], ['cog_sailing', 1240, -520, 1.9], ['galley_sailing', 1150, -160, 0.4], ['cog_sailing', 980, 420, -0.3], ['galley_sailing', 1320, 200, 2.4], ['cog_sailing', 860, 900, 0.2]]) if (far(x, z, 12)) fleet.float(type, x, z, yaw, { scale: 1.1 });
  for (let i = 0; i < 500 && (fleet.lists.poleboat?.length ?? 0) < 26; i++) {
    const [x, z] = [random.range(700, 1060), random.range(-700, -330)];
    if (far(x, z, 12)) fleet.float('poleboat', x, z, random() * 6.283, { deep: -3 });
  }
  for (let i = 0; i < 500 && (fleet.lists.boat?.length ?? 0) < 60; i++) {
    const [x, z] = i % 2 ? [random.range(690, 1060), random.range(-700, -330)] : [random.range(520, 760), random.range(260, 1200)];
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3), deep: -2.5 });
  }
  const afloat = fleet.finish();

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 20, update: (dt, camera, time) => afloat.update(time, camera) });
}
