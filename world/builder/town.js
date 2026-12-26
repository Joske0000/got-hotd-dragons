// A town of small houses, all from `layout.town`: rows along the streets of the plan, named houses, market squares,
// trees between the yards, people on the main streets and sheep outside. See regions/winterfell/layout.json.
import { createFleet } from './boats.js';
import { TREE } from '../../kings-landing/shared/plants.js';
import { createHomes } from './homes.js';
import { edgeOf } from './maths.js';
import { createPlan } from './plan.js';
import { createStage } from './stage.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 23 } = {}) {
  const { town } = layout;
  const stage = createStage(THREE, { id: `${layout.id}-town`, terrain, quality, seed, snow: town.snow ?? 0, colours: town.colours, moss: town.moss ?? null });
  const { random, beside, ground, people, trees } = stage;
  const plan = createPlan(layout);
  const homes = createHomes(THREE, stage, town.homes);
  const rad = (deg = 0) => (deg * Math.PI) / 180;

  for (const h of town.houses ?? []) homes.home(...h.at, rad(h.facing_deg), ...h.size, { floors: h.floors ?? 1, sign: h.sign, always: true, smoke: 1 });
  homes.rows(plan, { density: town.density ?? 0.9, tall: town.tall ?? 0.2, ...(town.gap && { gap: town.gap }) });

  for (const { at: [x, z], radius, stalls = 6, well = false } of town.squares ?? []) {
    if (well) stage.well(x, z);
    for (let i = 0; i < stalls; i++) {
      const a = (i / stalls) * Math.PI * 2 + 0.2;
      const [sx, sz] = [x + Math.sin(a) * radius * 0.56, z + Math.cos(a) * radius * 0.56];
      people.stalls.push({ x: sx, z: sz, ry: a });
      for (let k = 0; k < 3; k++) {
        const [px, pz] = beside(sx, sz, a, random.range(-1.8, 1.8), k ? random.range(1.8, 3.2) : -1.5);
        people.standing.push({ x: px, z: pz, yaw: k ? a + Math.PI : a });
      }
      if (i % 3 === 0) stage.barrels(...beside(sx, sz, a, 2.6, -1), 4);
      if (i % 3 === 1) stage.crates(...beside(sx, sz, a, 2.4, -1), 6);
    }
    for (let k = 0; k < 3; k++) people.carts.push({ x: x + Math.sin(k * 2.1 + 1) * radius * 0.85, z: z + Math.cos(k * 2.1 + 1) * radius * 0.85, ry: k * 1.7 });
    for (const k of [0, 1, 2, 3]) stage.brazier(x + Math.sin(k * 1.571 + 0.5) * radius * 0.3, z + Math.cos(k * 1.571 + 0.5) * radius * 0.3, 0.9);
  }

  // Trees stand where nothing was built, in the quarters and a little beyond.
  const roads = plan.streets.map((s) => edgeOf({ line: s.line, width: s.width }));
  const quarters = (layout.districts ?? []).filter((d) => d.outline).map((d) => edgeOf({ outline: d.outline }));
  const kinds = (town.trees ?? ['oak']).map((name) => TREE[name]);
  for (let i = 0, n = 0; quarters.length && i < Math.max(9000, (town.tree_count ?? 80) * 40) && n < (town.tree_count ?? 80); i++) {
    const q = quarters[i % quarters.length];
    const [x, z] = [random.range(q.box[0] - 30, q.box[2] + 30), random.range(q.box[1] - 30, q.box[3] + 30)];
    if (q.edge(x, z) < -28 || plan.kept(x, z, 5) || homes.taken(x, z, 3.4) || roads.some((r) => r.edge(x, z) > -2.6)) continue;
    trees.push({ x, z, kind: random.pick(kinds), size: random.range(0.5, 0.95) });
    n++;
  }
  // Lamps and carts along the main streets.
  for (const s of plan.streets) {
    if (s.kind !== 'main') continue;
    people.routes.push(s.line);
    for (let i = 1; i < s.line.length; i++) {
      const [[ax, az], [bx, bz]] = [s.line[i - 1], s.line[i]];
      const a = Math.atan2(bx - ax, bz - az);
      const [x, z] = beside((ax + bx) / 2, (az + bz) / 2, a, (i % 2 ? 1 : -1) * (s.width / 2 + 0.8), 0);
      if (plan.kept(x, z, 2)) continue;
      const y = ground(x, z);
      stage.add(stage.kit.cylinder, stage.mat.timber, x, y - 0.3, z, 0.2, 3.4, 0.2);
      stage.torch(x, y + 2.8, z, a + (i % 2 ? -1 : 1) * 1.571, 0.8);
    }
  }
  // Landing stages: { from: [x, z], heading_deg, length } out into the water, with boats on both sides.
  let fleet = null;
  if (town.piers) {
    fleet = createFleet(THREE, stage.kit, { ground, random, swell: town.swell ?? 0.4 });
    const deck = town.deck ?? 1.5;
    for (const { from, heading_deg, length } of town.piers) {
      const a = rad(heading_deg);
      for (let d = 0; d < length; d += 3) {
        const [x, z] = beside(...from, a, 0, d);
        stage.add(stage.kit.box, stage.mat.wood, x, deck - 0.25, z, 3.6, 0.25, 3.06, { ry: a });
        if (d % 6 === 0) for (const s of [-1.7, 1.7]) stage.add(stage.kit.cylinder, stage.mat.timber, beside(x, z, a, s, 0)[0], -8, beside(x, z, a, s, 0)[1], 0.36, 8 + deck + (d % 12 ? 0 : 1), 0.36);
        if (d % 12 === 0) stage.crates(...beside(x, z, a, -0.9, 0), 1);
      }
      for (let d = 10; d < length; d += 8.5) for (const s of [-1, 1]) if (random() < 0.7) fleet.float('boat', ...beside(...from, a, s * 3.6, d), a + Math.PI / 2 + (random() < 0.5 ? Math.PI : 0), { scale: random.range(0.9, 1.25) });
      for (const s of [-1, 1]) fleet.float(town.big_boats ?? 'barge', ...beside(...from, a, s * 6, length - 6), a + Math.PI / 2, { tight: 0.7 });
    }
    const [bx, bz] = town.piers[0].from;
    for (let i = 0; i < 500 && (fleet.lists.boat?.length ?? 0) < 34; i++) {
      const [x, z] = [bx + random.range(-420, 420), bz + random.range(-120, 420)];
      const y = ground(x, z);
      if (y < -1.4) fleet.float('boat', x, z, random() * 6.28);
      else if (y > 0.4 && y < 1.8) fleet.beach('boat', x, z, random() * 6.28);
    }
    fleet = fleet.finish();
  }
  if (town.flock) for (let i = 0; i < town.flock.count; i++) {
    const [a, r] = [random() * 6.283, Math.sqrt(random()) * town.flock.radius];
    people.flock.push([town.flock.at[0] + Math.sin(a) * r, town.flock.at[1] + Math.cos(a) * r]);
  }
  return stage.finish({ perRoute: town.per_route ?? 16, cloths: town.cloths, livery: town.livery, awnings: town.awnings, ...(fleet && { update: (dt, camera, time) => fleet.update(time, camera) }) });
}
