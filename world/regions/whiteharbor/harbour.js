// The harbour of the white city: the quay, the sea wall with its towers and chain, and the ships.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, gridOf, LIVERY, merman } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 97 } = {}) {
  const { palette: P, harbour, seal_rock: rock } = layout;
  const stage = createStage(THREE, {
    id: 'whiteharbor-harbour', terrain, quality, seed, course: 1.15, moss: 0.8,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#9f9d95', roof: P.roof, timber: P.timber, wood: '#8a7560', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, tower, trees } = stage;
  const { sea, place } = gridOf(layout);
  const plaster = ['#efeee7', '#e4e3dc', '#f4f3ee', '#dcdcd6'].map((color) => kit.clay({ color }, { weather: 0.5 }));
  const caps = ['#4a525a', '#3f474e', '#555d63', '#48504f'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  const emblem = merman(THREE, kit);

  const { fleet, far } = createPort(THREE, stage, { ...harbour, plaster, caps, livery: layout.fleet });

  // ---------- The sea wall ----------
  harbour.moles.forEach(({ line }, i) => {
    stage.curtain(line, { base: 3.6, high: 6.4, thick: 3, foot: 4, closed: false, guard: 40, gaps: [{ at: line.at(-1), r: 12 }, { at: line[0], r: 6 }] });
    let left = 46;
    line.slice(1).forEach((q, k) => {
      const p = line[k];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < long; left += 52) {
        const [x, z] = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long];
        if (Math.hypot(x - line.at(-1)[0], z - line.at(-1)[1]) < 26) continue;
        const n = Math.round(left + k * 7 + i * 3);
        add(shapes.column(8), mat.dark, x, -16, z, 15, 19.8, 15);
        tower(x, z, 4.4, 3.6, 15 + 3 * dice(n), { n: 8, top: 'both', foot: 3, pitch: 2, batter: 1.2 });
      }
      left -= long;
    });
    // Great banners at the mouth.
    const [ex, ez] = line.at(-1);
    stage.banner(...[beside(ex, ez, sea, 0, 5)[0], 21, beside(ex, ez, sea, 0, 5)[1]], sea, 4, 12);
    add(emblem, painted, ...[beside(ex, ez, sea, 0, 5.6)[0], 16, beside(ex, ez, sea, 0, 5.6)[1]], 3.8, 3.8, 1.2, { ry: sea });
  });
  {
    // The chain that closes it at night hangs low between the towers.
    const [p, q] = harbour.moles.map((m) => m.line.at(-1));
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const ry = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    const n = Math.round(long / 1.6);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const y = 7.5 - 4 * 9 * t * (1 - t);
      if (y < -1.2) continue;
      add(kit.box, mat.metal, p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t, 1.8, 0.5, k % 2 ? 0.9 : 0.3, { ry, rz: Math.atan((-36 * (1 - 2 * t)) / long), shadow: false });
    }
  }

  // ---------- Ships ----------
  for (let row = 0; row < 4; row++) for (let k = 0; k < 7; k++) {
    const [u, n] = [-190 + k * 66 + 22 * (row % 2) + 12 * dice(k, row), -128 - row * 58 - 10 * dice(row, k)];
    const [x, z] = place(u, n);
    if (dice(k, row, 5) < 0.32 || !far(x, z, 26)) continue;
    fleet.float(dice(k, row, 2) < 0.3 ? 'galley' : 'cog', x, z, sea + 1.2 + 0.3 * dice(k, row, 3), { scale: 1 + 0.2 * dice(k, row, 4), deep: -6 });
  }
  for (const [type, u, n, yaw] of [['cog', -60, -520, 0.7], ['cog', 60, -570, 0.8], ['cog', 180, -500, 0.7], ['galley', 250, -610, 0.8], ['cog', -200, -560, 0.6], ['cog_sailing', -40, -980, 1.9], ['galley_sailing', 170, -1080, -1.1], ['cog_sailing', -190, -870, -1.2], ['cog_sailing', 300, -900, 1.8]]) fleet.float(type, ...place(u, n), yaw, { scale: 1.1, deep: -6 });
  for (let i = 0; i < 900 && (fleet.lists.boat?.length ?? 0) < 90; i++) {
    const [x, z] = i % 4 ? place(random.range(-220, 260), random.range(-330, -30)) : place(random.range(-470, -290), random.range(-420, 0));
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3), deep: -2 });
  }
  const afloat = fleet.finish();
  for (let k = 0; k < 9; k++) {
    const [x, z] = place(300 + 14 * dice(k, 1), -30 - k * 13);
    if (ground(x, z) > 16) trees.push({ x, z, kind: TREE.pine, size: 0.7 + 0.3 * dice(k, 2) });
  }
  const gulls = [ravens(THREE, kit, [rock.at[0], 40, rock.at[1]], 60, 90, '#e8eae9'), ravens(THREE, kit, [...place(60, -60)].flatMap((v, i) => (i ? [30, v] : [v])), 44, 150, '#e8eae9')];

  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 26,
    update(dt, camera, time) {
      afloat.update(time, camera);
      for (const fly of gulls) fly(time);
    },
  });
}
