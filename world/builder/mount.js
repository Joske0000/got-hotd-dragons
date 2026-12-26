// Ground with a rock raised in it that carries a castle: a pinnacle in the mountains, a mount in the sea. Ridges carry
// roads up to it, gorges are cut down. Pure maths, used by the page, its workers and the tests. Everything flat (yards,
// roads, moats) comes from layout.ground.forms, see ground.js, and is applied afterwards.
//
// layout.mountain.peak     { outline, top, fall: [[metres from the edge, height], ...], sheer: { to_deg, much }, rough }
//                          `rough`: how high its crests stand out, 1 for a mountain of some hundred metres
// layout.mountain.ridges   [{ line: [[x, z, height], ...], width, steep }] ground is raised to at least this
// layout.mountain.gorges   the same, ground is cut down to at most this
import { createTerrainMath as createGround } from './ground.js';
import { edgeOf, mix, smooth, toLine } from './maths.js';
import { createNoise } from '../land.js';

export function createTerrainMath(layout) {
  const { peak, ridges, gorges } = layout.mountain;
  const noise = createNoise(417);
  /** Sharp crests with round gullies between them, about -0.45..0.55. */
  const crest = (x, z) => (1 - Math.min(1, Math.abs(noise(x, z)))) ** 2 - 0.45;
  const { edge, box } = edgeOf({ outline: peak.outline });
  const middle = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  const last = peak.fall.at(-1);
  const sheer = (peak.sheer.to_deg * Math.PI) / 180;

  const fall = (q) => {
    const list = peak.fall;
    let i = 1;
    while (i < list.length - 1 && list[i][0] < q) i++;
    const [[a, from], [b, to]] = [list[i - 1], list[i]];
    return mix(from, to, Math.min(1, Math.max(0, (q - a) / (b - a))));
  };
  const railsOf = (list) => list.map((r) => ({ ...r, flat: r.line.map(([x, z]) => [x, z]) }));
  const rails = { up: railsOf(ridges), down: railsOf(gorges) };
  /** Height of a rail beside a point and the distance to its edge. */
  function beside({ flat, line, width }, x, z) {
    const [distance, along] = toLine(flat, x, z);
    const i = Math.min(line.length - 2, Math.floor(along));
    return [mix(line[i][2], line[i + 1][2], along - i), Math.max(0, distance - width / 2)];
  }

  function mountain(x, z, natural) {
    let h = natural;
    const [dx, dz] = [x - middle[0], z - middle[1]];
    const far = Math.hypot(dx, dz);
    const reach = last[0] + 200;
    if (far < reach + 100) {
      const q = Math.max(0, -edge(x, z));
      // Ribs run down the mountain, deeper the further down they come.
      const rough = smooth(4, 60, q);
      const fine = 1 - 0.75 * smooth(50, 170, q);
      const side = Math.cos(Math.atan2(dx, dz) - sheer);
      const steeper = 1 + peak.sheer.much * smooth(0.6, 0.97, side);
      const ribs = 1 - rough * (0.55 * crest(x / 165 + 4, z / 165) + fine * (0.26 * crest(x / 58, z / 58 + 9) + 0.12 * crest(x / 21 + 2, z / 21)));
      const top = fall(q * ribs * steeper) + rough * (peak.rough ?? 1) * (22 * crest(x / 110, z / 110 + 2) + 5 * crest(x / 37 + 6, z / 37));
      // The mountain stands free: round its foot the basin is hollowed out.
      const hollow = Math.min(h, last[1] + 60 + 0.18 * (h - last[1]));
      const apart = 1 - smooth(last[0] * 0.72, reach, q);
      h = Math.max(mix(h, hollow, apart), mix(h, top, 1 - smooth(last[0], reach, q)) * (q < reach ? 1 : 0));
    }
    for (const rail of rails.up) {
      const [level, off] = beside(rail, x, z);
      if (off > 420) continue;
      const slope = rail.steep * (1.1 + 0.4 * crest(x / 90 + 11, z / 90) + 0.06 * crest(x / 27, z / 27 + 5));
      h = Math.max(h, level - off * slope);
    }
    for (const rail of rails.down) {
      const [level, off] = beside(rail, x, z);
      if (off > 420) continue;
      const slope = rail.steep * (1 + 0.5 * crest(x / 70 + 21, z / 70) + 0.3 * crest(x / 26, z / 26 + 8));
      h = Math.min(h, level + off * slope);
    }
    return h;
  }

  const ground = createGround(layout);
  return {
    ...ground,
    join(shape) {
      ground.join((x, z) => mountain(x, z, shape(x, z)));
    },
    paint(x, z, h, out) {
      // Broken rock shows its texture here as it does on the cliffs of the coast.
      const q = -edge(x, z);
      out.crag = Math.max(out.crag ?? 0, 1 - smooth(last[0] * 0.8, last[0] * 1.2, q));
      ground.paint(x, z, h, out);
    },
  };
}
