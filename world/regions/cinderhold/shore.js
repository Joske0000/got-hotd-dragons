// The edge of Dragonstone: plates of rock that stand tilted out of cliff, beach and surf, the ruined watch tower on
// its stack, and the ships that lie in the roads before the fishing village.
import { createFleet } from '../../builder/boats.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { softly } from '../highgarden/parts.js';
import { beds, LIVERY, plate } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 73 } = {}) {
  const { palette: P } = layout;
  const stage = createStage(THREE, {
    id: 'cinderhold-shore', terrain, quality, seed, course: 0.8, moss: 1.4,
    colours: { stone: P.stone, dark: P.stone_dark, trim: P.trim, roof: P.slate, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, add, beside, ground, random } = stage;

  // ---------- Tilted rock ----------
  const rock = beds(kit, '#ffffff')(THREE);
  const plates = [0, 1, 2, 3].map((n) => plate(THREE, kit, n));
  const tones = ['#877c71', '#776d65', '#93877a', '#6c645e', '#7f746a'];
  const STRIKE = 0.62; // all beds of the island run the same way and lean the same way
  const lay = (x, z, wide, high, thick, y = Math.max(ground(x, z), -9), lean = 0.5, k = Math.round(x * 3 + z)) =>
    add(plates[Math.floor(dice(k, 1) * 4)], rock, x, y - high * 0.45, z, wide, high * 1.45, thick, { ry: STRIKE + 0.16 * (dice(k, 2) - 0.5), rx: lean + 0.14 * (dice(k, 3) - 0.5), color: tones[Math.floor(dice(k, 4) * tones.length)] });
  const step = { low: 26, medium: 17, high: 14, extreme: 12 }[quality] ?? 17;
  const crag = edgeOf({ outline: layout.ground.forms[1].outline });
  const stack = layout.stack.center;
  const nearStair = (x, z) => layout.stair.some(([sx, sz], i) => {
    const [tx, tz] = layout.stair[i + 1] ?? [sx, sz];
    const t = Math.min(1, Math.max(0, ((x - sx) * (tx - sx) + (z - sz) * (tz - sz)) / ((tx - sx) ** 2 + (tz - sz) ** 2 || 1)));
    return Math.hypot(x - sx - (tx - sx) * t, z - sz - (tz - sz) * t) < 26;
  });
  for (let x = -640; x < 40; x += step) for (let z = 250; z < 880; z += step) {
    const [px, pz] = [x + (dice(x, z) - 0.5) * step, z + (dice(z, x) - 0.5) * step];
    const out = -crag.edge(px, pz);
    if (out < 2 || out > 120 || nearStair(px, pz) || Math.hypot(px - stack[0], pz - stack[1]) < 60) continue;
    const here = ground(px, pz);
    // Big ones against the wall of rock, low ones far out in the water.
    const close = Math.max(0, 1 - out / 70);
    if (here < -11 || dice(px, pz, 4) > 0.3 + 0.42 * close || (here > 24 && close < 0.4) || (here > 12 && px < -150)) continue;
    const high = Math.min(8 + 34 * close * (0.4 + dice(px, pz, 5)), 82 - here);
    if (high > 3) lay(px, pz, 26 + 34 * dice(px, 6) * (0.5 + close), high, 9 + 9 * dice(pz, 7));
  }
  // Ribs of rock run down the beach into the sea at both of its ends.
  for (const [bx, bz, n] of [[10, 930, 17], [330, 940, 15]]) for (let k = 0; k < n; k++) {
    const [px, pz] = beside(bx, bz, STRIKE, (dice(k, 8) - 0.5) * 34, (k - n * 0.3) * 6);
    lay(px, pz, 26 + 22 * dice(k, 9), 3 + 6 * dice(k, 10), 1.8 + 1.6 * dice(k, 11), Math.max(ground(px, pz), -5), 0.62);
  }
  // Skerries off the headland.
  for (let k = 0; k < 34; k++) {
    const a = 3.5 + 3.1 * dice(k, 12);
    const r = 262 + 130 * dice(k, 13);
    const [px, pz] = [-290 + Math.sin(a) * r, 565 + Math.cos(a) * r * 0.9];
    if (ground(px, pz) < 2) for (let i = 0; i < 3; i++) lay(px + i * 6, pz + i * 5, 12 + 12 * dice(k, i, 14), 9 + 11 * dice(k, i, 15), 4 + 3 * dice(k, i, 16), -8);
  }

  // ---------- The ruin on the stack ----------
  {
    const [x, z] = stack;
    const y = ground(x, z);
    stage.tower(x, z, 7.5, y, 17, { n: 6, top: 'broken', foot: 8, lit: false });
    // What still stands of its upper floors.
    for (let k = 0; k < 6; k++) {
      const a = (k + 0.5) * (Math.PI / 3);
      const high = [9, 14, 6, 2, 1, 4][k];
      for (let i = 0; i < 3; i++) add(kit.box, mat.stone, ...((p) => [p[0], y + 16.5, p[1]])(beside(x, z, a, (i - 1) * 2.5, 6)), 2.7, high * (0.65 + 0.5 * dice(k, i)), 1.7, { ry: a });
    }
    for (let k = 0; k < 15; k++) {
      const [a, r, s] = [k * 2.2, 9 + 8 * dice(k, 17), 1 + 2.4 * dice(k, 18)];
      const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      add(shapes.rock(k), mat.stone, px, ground(px, pz) - s * 0.2, pz, s * 1.4, s, s, { ry: a });
    }
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4;
      const r = 24 + 26 * dice(k, 19);
      lay(x + Math.sin(a) * r, z + Math.cos(a) * r, 18 + 12 * dice(k, 20), 10 + 20 * (1 - (r - 24) / 26), 8 + 5 * dice(k, 21), -9);
    }
  }

  // ---------- Ships in the roads ----------
  const fleet = createFleet(THREE, kit, { ground, random, swell: 0.6, livery: { ...LIVERY, sail: '#1b1a1f', stripe: P.red } });
  layout.roads.forEach(([x, z], i) => fleet.float(i % 3 === 2 ? 'cog' : 'galley', x, z, 2.5 + 0.2 * dice(i, 22), { scale: 1.1, deep: -6 }));
  for (const [type, x, z, yaw] of [['galley_sailing', -620, -120, 2.2], ['cog_sailing', -260, -420, 2.6], ['galley_sailing', -780, 980, 0.8]]) fleet.float(type, x, z, yaw, { scale: 1.2 });
  for (let i = 0, n = 0; i < 200 && n < 16; i++) if (fleet.float('boat', 60 + random() * 150, -300 + random() * 260, random() * 6.283, { deep: -2 })) n++;
  const afloat = fleet.finish();
  const module = stage.finish({ update: (dt, camera, time) => afloat.update(time, camera) });
  return softly([], [], module);
}
