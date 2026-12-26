// The Rock: a lion of stone lying along the coast, 300 m high at the head, its face to the south. Pure maths, used by
// the page, its workers and the tests. Ledges for houses, roads and yards come from layout.ground.forms, see
// builder/ground.js, and are applied afterwards.
//
// layout.rock.spine  [[x, z, height, half its width], ...] from the head to the tail
import { createTerrainMath as createGround } from '../../builder/ground.js';
import { mix, smooth } from '../../builder/maths.js';
import { caveSpace } from '../../builder/caves.js';
import { createNoise } from '../../land.js';

// How high the rock stands, as a share of its crest, from its foot (0) in to the crest (1): walls and ledges in turn.
const PROFILE = [[0, 0], [0.045, 0.3], [0.15, 0.36], [0.2, 0.55], [0.31, 0.61], [0.37, 0.8], [0.5, 0.86], [0.56, 0.95], [1, 1]];

export function createTerrainMath(layout) {
  const { spine } = layout.rock;
  const noise = createNoise(733);
  /** Sharp ribs with clefts between them, about -0.45..0.55. */
  const rib = (x, z) => (1 - Math.min(1, Math.abs(noise(x, z)))) ** 2 - 0.45;
  const share = (t) => {
    let i = 1;
    while (i < PROFILE.length - 1 && PROFILE[i][0] < t) i++;
    const [[a, h], [b, k]] = [PROFILE[i - 1], PROFILE[i]];
    return mix(h, k, Math.min(1, Math.max(0, (t - a) / (b - a))));
  };
  /** [how far inside the rock, 0 at its foot and 1 on its crest; height of the crest there] */
  function within(x, z) {
    let best = [-9, 0];
    for (let i = 1; i < spine.length; i++) {
      const [[ax, az, ah, aw], [bx, bz, bh, bw]] = [spine[i - 1], spine[i]];
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      const e = t * t * (3 - 2 * t);
      const q = 1 - Math.hypot(x - mix(ax, bx, t), z - mix(az, bz, t)) / mix(aw, bw, e);
      if (q > best[0]) best = [q, mix(ah, bh, e)];
    }
    return best;
  }
  // Around the mouths of caves the face is smooth, so that it closes on what is built behind it.
  const calm = (x, z) => layout.caves.reduce((v, { at, wide }) => Math.min(v, smooth(wide * 0.55, wide * 1.3, Math.hypot(x - at[0], z - at[1]))), 1);

  function rock(x, z, natural) {
    const [q, top] = within(x, z);
    if (q < -0.35) return natural;
    const wild = calm(x, z);
    const near = 1 - 0.6 * smooth(0.4, 0.8, q);
    const t = q + wild * near * (0.1 * rib(x / 120 + 5, z / 120) + 0.055 * rib(x / 44, z / 44 + 8) + 0.02 * rib(x / 17 + 3, z / 17));
    if (t < 0) return natural;
    const crest = top * (1 + 0.05 * noise(x / 90 + 40, z / 90)) + 6 * rib(x / 60 + 7, z / 60);
    return Math.max(natural, crest * share(t) + (t > 0.06 ? 2.5 * noise(x / 21, z / 21 + 70) : 0));
  }

  const ground = createGround(layout);
  const spaces = layout.caves.map((cave) => ({ cave, space: caveSpace(cave) }));
  return {
    ...ground,
    within,
    bare(x, z) {
      for (const { cave, space } of spaces) {
        const { u, v } = space.find(x, z);
        if (v > -34 && v < 26 && Math.abs(u) < cave.wide * 0.6) return 1;
      }
      return ground.bare(x, z);
    },
    join(shape) {
      ground.join((x, z) => rock(x, z, shape(x, z)));
    },
    paint(x, z, h, out) {
      const [q] = within(x, z);
      out.crag = Math.max(out.crag ?? 0, smooth(-0.1, 0, q));
      if (q > 0) {
        out.farm = 0;
        out.wood *= 0.3;
      }
      ground.paint(x, z, h, out);
      // Nothing grows where the face stands open.
      for (const { cave, space } of spaces) {
        const { u, v } = space.find(x, z);
        if (v < -34 || v > cave.deep || Math.abs(u) > cave.wide * 0.6 || h > cave.floor + cave.high + 3) continue;
        out.bare = 1;
        out.wood = 0;
      }
    },
  };
}
