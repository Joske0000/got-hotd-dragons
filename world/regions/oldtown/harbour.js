// The port below the white tower with its traders and a few war galleys, boats on the river, and the walls of the city.
import { dice, edgeOf } from '../../builder/maths.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { arms, CLOTHS, LIVERY } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 41 } = {}) {
  const { palette: P, harbour, walls } = layout;
  const stage = createStage(THREE, {
    id: 'oldtown-harbour', terrain, quality, seed, course: 0.72, moss: 0.8,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#9c9382', roof: P.roof, timber: '#7d644b', wood: '#8f7352', banner: P.banner },
  });
  const { kit, random, beside, ground, tower } = stage;
  const plaster = ['#ddd2b8', '#cfc2a4', '#e6dcc8', '#c4b79c'].map((color) => kit.masonry({ color }, { course: 0.5, weather: 1 }));
  const caps = ['#5f6b73', '#6f7a78', '#7a6a58', '#56646e'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  const { fleet, far } = createPort(THREE, stage, { ...harbour, plaster, caps, livery: layout.fleet });

  // ---------- Ships in the basin, on the way in and out ----------
  const basin = edgeOf({ outline: harbour.anchorage });
  for (let row = 0; row < 9; row++) for (let k = 0; k < 7; k++) {
    const [x, z] = [-335 + k * 58 + (row % 2) * 26 + 14 * dice(k, row), 850 + row * 50 + 12 * dice(row, k)];
    if (basin.edge(x, z) < 8 || !far(x, z, 34) || dice(k, row, 9) < 0.28) continue;
    fleet.float(dice(k, row, 2) < 0.24 ? 'galley' : 'cog', x, z, 0.25 + 0.2 * (dice(k, row, 3) - 0.5), { scale: 1 + 0.25 * dice(k, row, 4), deep: -6 });
  }
  for (const [type, x, z, yaw] of [['cog_sailing', -250, 1460, 1.4], ['galley_sailing', -120, 1540, 1.75], ['cog_sailing', -420, 1500, -1.7], ['cog_sailing', -640, 1420, 0.3], ['galley_sailing', -60, 1450, -1.2]]) fleet.float(type, x, z, yaw, { scale: 1.15 });
  for (let i = 0; i < 700 && (fleet.lists.boat?.length ?? 0) < 110; i++) {
    // Skiffs and ferries: most in the port, others up the river.
    const [x, z] = i % 3 ? [random.range(-380, 0), random.range(760, 1290)] : [random.range(-330, -80), random.range(-560, 480)];
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3), deep: -3 });
  }
  const afloat = fleet.finish();

  // ---------- Walls and gates ----------
  const low = (x, z) => Math.min(...[[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([u, v]) => ground(x + u, z + v)));
  const rad = (deg) => (deg * Math.PI) / 180;
  for (const { line, gates } of walls.lines) {
    // Steps instead of slopes: the walk on top goes up and down by whole courses.
    const base = (x, z) => Math.round(low(x, z) / 1.4) * 1.4;
    stage.curtain(line, { base, high: walls.high, thick: walls.thick, foot: 9, guard: 48, closed: false, gaps: gates.map((g) => ({ at: g.at, r: 15 })) });
    for (const g of gates) stage.gatehouse(...g.at, rad(g.facing_deg), { y: ground(...g.at), high: 22, wide: 11, deep: 12, r: 6.5, towers: 29, top: 'both', n: 8 });
    // Their banners carry the tower of the city.
    for (const g of gates) for (const s of [-1, 1]) {
      const [x, z] = beside(...g.at, rad(g.facing_deg), s * 13.7, 12 * 0.12 + 7.2);
      arms(stage, x, ground(...g.at) + 17, z, rad(g.facing_deg), 2.7);
    }
    let left = 40;
    line.slice(1).forEach((q, i) => {
      const p = line[i];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < long; left += 88) {
        const [x, z] = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long];
        if (gates.some((g) => Math.hypot(g.at[0] - x, g.at[1] - z) < 34)) continue;
        const k = Math.round(x + z);
        tower(x, z, 5.2, low(x, z), walls.high + 7 + 3 * dice(k), { top: ['crown', 'both', 'cone'][Math.abs(k) % 3], foot: 8, n: Math.abs(k) % 2 ? 0 : 8, pitch: 2 });
      }
      left -= long;
    });
    // Strong round towers where the wall meets the water.
    for (const [x, z] of [line[0], line.at(-1)]) tower(x, z, 8.5, Math.max(1, low(x, z)), 27, { top: 'both', foot: 12, pitch: 1.6 });
  }

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 26, update: (dt, camera, time) => afloat.update(time, camera) });
}
