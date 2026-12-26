// What grows outside the walls: the Kingswood south of the river, copses, hedgerows between the fields,
// orchards, reeds on the banks and meadows full of flowers. How plants look is in shared/plants.js.
import { createRandom, insidePolygon } from '../shared/kit.js';
import { createMeadow, createTrees, TREE } from '../shared/plants.js';

const fract = (v) => v - Math.floor(v);
const hash = (a, b, k = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453);
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function noise(x, z) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [smooth(0, 1, x - i), smooth(0, 1, z - j)];
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

/** Where things grow. Shared by the ground colours and the plants, so forest floors are dark under the trees. */
export function createWilds(layout, terrain) {
  const ring = layout.walls.segments[0];
  const { tourney_grounds: tourney, red_keep: keep, harbour } = layout.landmarks;
  const south = layout.water.south_shore;
  const north = layout.water.north_shore;
  const shoreAt = (line, x) => {
    const i = Math.max(1, Math.min(line.length - 1, line.findIndex((p) => p[0] >= x)));
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    return az + ((x - ax) / (bx - ax)) * (bz - az);
  };

  function open(x, z) {
    if (terrain.isWater(x, z) || insidePolygon(ring, x, z)) return false;
    if (Math.abs(x - tourney.center[0]) < 165 && Math.abs(z - tourney.center[1]) < 115) return false;
    if (Math.abs(x - keep.center[0]) < 235 && Math.abs(z - keep.center[1]) < 185) return false;
    return terrain.getHeight(x, z) > 2.4;
  }
  // The strip between the walls and the river belongs to the harbour.
  const quay = (x, z) => x > harbour.quay_x[0] - 120 && x < harbour.quay_x[1] + 120 && z > 1000 && z < shoreAt(north, x) + 5;
  const beyond = (x, z) => z > shoreAt(south, x);

  // Fields are warped cells, 170 x 130 m.
  function field(x, z) {
    const wx = x + Math.sin(z * 0.006) * 40;
    const wz = z + Math.sin(x * 0.005) * 40;
    const [i, j] = [Math.floor(wx / 170), Math.floor(wz / 130)];
    const edge = Math.min(fract(wx / 170) * 170, (1 - fract(wx / 170)) * 170, fract(wz / 130) * 130, (1 - fract(wz / 130)) * 130);
    return { id: hash(i, j), orchard: hash(i, j, 5) < 0.13, edge, wx, wz };
  }

  /** 0 = open land, 1 = thick forest. */
  function wood(x, z) {
    const patches = noise(x * 0.0024 + 7, z * 0.0024 + 3) * 0.65 + noise(x * 0.009, z * 0.009) * 0.35;
    if (beyond(x, z)) return smooth(0.3, 0.46, patches + 0.08 * smooth(60, 400, z - shoreAt(south, x)));
    return smooth(0.53, 0.62, patches);
  }
  return { ring, open, quay, beyond, field, wood, noise };
}

export function createVegetation(THREE, kit, { layout, terrain, quality, seed, colorAt, wilds, margin = 700 }) {
  const random = createRandom(seed + 5);
  const { ring, open, quay, beyond, field, wood } = wilds;
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;
  const gates = layout.walls.gates.map((g) => g.pos);

  const trees = [];
  const plant = (x, z, kind, size, color) => trees.push({ x, y: terrain.getHeight(x, z) - 0.25, z, kind, size, ry: random() * 6.28, tint: random.range(0.78, 1.18), color });
  const nearWall = (x, z) => {
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i];
      const [bx, bz] = ring[(i + 1) % ring.length];
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < 42) return true;
    }
    return false;
  };

  const STEP = { low: 22, medium: 13, high: 11, extreme: 10 }[quality] ?? 13;
  for (let gx = x0 - margin; gx < x1 + margin; gx += STEP) {
    for (let gz = z0 - margin; gz < z1 + margin; gz += STEP) {
      const x = gx + random.range(-0.45, 0.45) * STEP;
      const z = gz + random.range(-0.45, 0.45) * STEP;
      const roll = random();
      const thick = wood(x, z);
      const plot = field(x, z);
      const hedge = !beyond(x, z) && plot.edge < 7.5;
      if (roll > Math.max(thick * 0.92, hedge ? 0.72 : 0.035)) continue;
      if (!open(x, z) || quay(x, z) || nearWall(x, z) || gates.some((g) => Math.hypot(x - g[0], z - g[1]) < 210)) continue;
      // Each part of the forest has its own mixture.
      const zone = wilds.noise(x * 0.005 + 40, z * 0.005);
      const pick = random();
      const kind = thick > 0.2 ? (zone > 0.6 ? (pick < 0.75 ? TREE.fir : TREE.birch) : zone > 0.36 ? (pick < 0.6 ? TREE.oak : pick < 0.8 ? TREE.beech : pick < 0.93 ? TREE.birch : TREE.maple) : pick < 0.6 ? TREE.pine : pick < 0.9 ? TREE.oak : TREE.snag) : pick < 0.36 ? TREE.oak : pick < 0.6 ? TREE.cypress : pick < 0.78 ? TREE.birch : pick < 0.86 ? TREE.maple : pick < 0.93 ? TREE.beech : TREE.pine;
      const bank = terrain.getHeight(x, z) < 7;
      plant(x, z, bank && pick < 0.8 ? TREE.willow : kind, random.range(0.8, 1.35) * (thick > 0.5 ? 1.42 : 1));
    }
  }
  // Orchards: straight rows, some of them in blossom.
  for (let gx = x0; gx < x1; gx += 9) {
    for (let gz = z0; gz < z1; gz += 9) {
      const plot = field(gx, gz);
      if (!plot.orchard || plot.edge < 11 || wood(gx, gz) > 0.1 || beyond(gx, gz)) continue;
      if (!open(gx, gz) || quay(gx, gz) || nearWall(gx, gz) || gates.some((g) => Math.hypot(gx - g[0], gz - g[1]) < 210)) continue;
      plant(gx + random.range(-0.6, 0.6), gz + random.range(-0.6, 0.6), TREE.orchard, random.range(0.85, 1.25), plot.id < 0.35 ? '#e6c3c8' : plot.id < 0.5 ? '#e9e2cf' : undefined);
    }
  }
  // Pines and cypresses hold on to the slopes under the Red Keep.
  const hill = layout.hills[0];
  for (let i = 0; i < 900; i++) {
    const a = random() * 6.28;
    const r = random.range(230, hill.outer_radius);
    const x = hill.center[0] + Math.cos(a) * r;
    const z = hill.center[1] + Math.sin(a) * r;
    if (!open(x, z) || quay(x, z) || nearWall(x, z) || terrain.getHeight(x, z) < 9) continue;
    plant(x, z, random() < 0.55 ? TREE.pine : random() < 0.6 ? TREE.cypress : TREE.oak, random.range(0.5, 0.95));
  }

  const forest = createTrees(THREE, kit, trees, { terrain, quality });
  const meadow = createMeadow(THREE, kit, {
    terrain,
    trees: forest,
    quality,
    sample(x, z, out) {
      if (!open(x, z)) return false;
      const h = terrain.getHeight(x, z);
      const slope = Math.hypot(terrain.getHeight(x + 2, z) - h, terrain.getHeight(x, z + 2) - h) / 2;
      if (slope > 0.5) return false;
      const thick = wood(x, z);
      const patch = wilds.noise(x * 0.03 + 11, z * 0.03);
      out.y = h;
      colorAt(x, z, h, slope, out.color);
      const bank = h < 5.5;
      if (bank) out.color.set('#8a8f4c');
      const tall = bank ? 0 : smooth(0.55, 0.8, wilds.noise(x * 0.004 + 60, z * 0.004)) * (1 - thick);
      out.height = bank ? 2.3 - 1.5 * terrain.bay(x) : thick > 0.4 ? 0.55 : 0.7 + patch * 0.55 + tall * 0.7;
      out.dense = thick > 0.4 ? 0.5 : 1;
      out.plume = bank ? 0.3 : tall * 0.4;
      out.flowers = bank ? 0 : thick > 0.4 ? 0.03 : smooth(0.42, 0.75, patch) * 0.55;
      out.bush = thick > 0.4 ? 0.05 : field(x, z).edge < 6 ? 0.09 : 0.006;
      out.fern = thick > 0.4 ? 0.12 + 0.25 * patch : 0;
      return true;
    },
  });

  return {
    count: trees.length,
    update(camera, time = 0) {
      forest.update(camera, time);
      meadow.update(camera);
    },
  };
}
