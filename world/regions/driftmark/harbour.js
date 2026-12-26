// The spice port: a quay a kilometre long with gabled warehouses, landing stages and cranes, two moles with lights, and
// the greatest fleet of the realm at anchor behind and before them.
import { dice, edgeOf } from '../../builder/maths.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 97 } = {}) {
  const { palette: P, harbour } = layout;
  const stage = createStage(THREE, {
    id: 'driftmark-harbour', terrain, quality, seed, course: 0.7, moss: 1.6,
    colours: { stone: P.grey, dark: P.grey_dark, trim: '#d2cbbb', paving: '#948d80', roof: P.roof, timber: '#7d644b', wood: '#8f7352', banner: P.banner },
  });
  const { kit, random, beside } = stage;
  const plaster = ['#e2d8c3', '#d2c4a6', '#c9d2cc', '#dfc9a8'].map((color) => kit.masonry({ color }, { course: 0.5, weather: 1 }));
  const caps = ['#6d7f8a', '#8a959a', '#a5694a', '#7a5a4a'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  const { fleet, along, far } = createPort(THREE, stage, { ...harbour, plaster, caps, livery: layout.fleet });

  // ---------- The fleet ----------
  const roads = edgeOf({ outline: harbour.anchorage });
  const wind = 0.5; // ships at anchor all lie with their bows to it
  fleet.float('galley_sailing', 250, -930, 2.7, { scale: 1.7 }); // the flagship puts to sea
  let ships = 0;
  for (let row = 0; row < 14; row++) for (let k = 0; k < 16; k++) {
    const [u, v] = [(k - 8) * 74 + (row % 2) * 34 + 9 * (dice(k, row) - 0.5), (row - 7) * 52 + 9 * (dice(row, k) - 0.5)];
    const [x, z] = beside(170, -790, wind + 1.571, u, v);
    if (roads.edge(x, z) < 12 || !far(x, z, 34)) continue;
    const war = dice(k, row, 2) < 0.76;
    if (fleet.float(war ? 'galley' : 'cog', x, z, wind + 0.16 * (dice(k, row, 3) - 0.5), { scale: war ? 1 + 0.25 * dice(k, row, 4) : 1.15, deep: -7 })) ships++;
  }
  for (const [type, x, z, yaw] of [['galley_sailing', 820, -760, 0.3], ['galley_sailing', 900, -640, 0.35], ['cog_sailing', -560, -1240, 2.2], ['cog_sailing', 1350, -300, -0.9], ['galley_sailing', 1330, 640, -1.7], ['cog_sailing', 980, 1050, -2], ['galley_sailing', -240, -1420, 1.1]]) fleet.float(type, x, z, yaw, { scale: 1.15 });
  // Ferries and fishing boats go between them.
  for (let i = 0; i < 600 && (fleet.lists.boat?.length ?? 0) < 90; i++) {
    const { x, z } = along(random(), 30 + random() ** 1.6 * 520);
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3) });
  }
  const sailing = fleet.finish();

  return stage.finish({
    perRoute: 26,
    awnings: layout.town.awnings,
    shipCount: ships,
    update: (dt, camera, time) => sailing.update(time, camera),
  });
}
