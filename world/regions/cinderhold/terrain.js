// The ground of Dragonstone: what its layout asks for (builder/ground.js), and on top of that what the volcano has done
// to the island: a crater with a lake of fire and the beds of its lava. Pure maths, used by the page, its workers and
// the tests.
import { createTerrainMath as createGround } from '../../builder/ground.js';
import { createStream } from './stream.js';

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const linear = (hex) =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
const TONE = Object.fromEntries(Object.entries({ basalt: '#4a474b', ash: '#4d4644', crust: '#272428', oxide: '#55301f', sulphur: '#8f7c3c', heath: '#5a583c' }).map(([k, v]) => [k, linear(v)]));

export function createTerrainMath(layout) {
  const { lava } = layout;
  const [cx, cz] = lava.crater;
  const [rx, rz] = lava.reach;
  const ground = createGround(layout);
  const within = (x, z) => Math.hypot((x - cx) / rx, (z - cz) / rz);
  // Near the crater the lava leaves at the height of its lake, whatever wall is in the way.
  const stream = createStream(lava, (x, z) => (within(x, z) < 1.25 ? Math.max(ground.natural(x, z), lava.level) : ground.natural(x, z)));
  const ends = lava.strands.flatMap(({ points }) => points);
  const box = [0, 1].flatMap((i) => [Math.min(...ends.map((p) => p[i])) - 260, Math.max(...ends.map((p) => p[i])) + 260]);
  const nearLava = (x, z) => x > box[0] && x < box[1] && z > box[2] && z < box[3];

  const wave = (x, z) => Math.sin(x * 0.031 + Math.sin(z * 0.017) * 1.7) * 0.5 + Math.sin(z * 0.043 + Math.sin(x * 0.023) * 1.3) * 0.32 + Math.sin((x + z) * 0.11) * 0.18;

  function getHeight(x, z) {
    let h = ground.getHeight(x, z);
    if (within(x, z) < 1.1) h = crater(x, z, h);
    if (nearLava(x, z)) {
      const { d, y } = stream.at(x, z);
      if (d < stream.REACH && h > -3) {
        // Old flows on both sides lie over each other in ropes and folds.
        const field = 1 - smooth(50, 170, d);
        h += field * (1.6 + 1.7 * wave(x * 3.1, z * 3.1) + 0.8 * wave(x * 9 + 7, z * 9)) * smooth(0, 6, h);
        // A gorge where the ground is higher than the lava, banks of its own making where it is not.
        const wall = Math.max(0, d - 3);
        h = Math.min(h, y + 1.6 + wall * (0.78 + 0.2 * wave(x * 1.3, z * 1.3)));
        if (d < 26) h = Math.max(h, y + 2.6 + 0.9 * wave(x * 5, z * 5) - Math.max(0, d - 4) * 0.24);
        h = mix(h, y - 3, 1 - smooth(-2.5, 3, d));
      }
    }
    return h;
  }

  /** Inside the crater the ground has broken off in benches round a lake of lava with small cones in it. */
  function crater(x, z, h) {
    const inner = 1 - smooth(0.9, 1.08, within(x, z));
    if (inner <= 0) return h;
    let g = h;
    if (h > lava.level - 4) {
      const [high, ragged] = [34, 10 * wave(x * 1.3, z * 1.3) + 4 * wave(x * 4.7, z * 4.7)];
      const s = (h - lava.level + ragged) / high;
      const k = Math.floor(s);
      g = lava.level + (k + smooth(0.3, 1, s - k) + 0.12 * (s - k)) * high * 0.95 - ragged * 0.5 + 1.6 * wave(x * 6, z * 6);
      g = Math.max(g, lava.level + 1.2 * wave(x * 5, z * 5));
    } else g = Math.min(h, lava.level - 5);
    for (const [px, pz, r, tall] of lava.cones) {
      const d = Math.hypot(x - px, z - pz) * (1 + 0.12 * wave(x * 4, z * 4));
      if (d > r * 1.3) continue;
      const cone = lava.level + tall - (tall + 6) * Math.max(0, (d - r * 0.2) / (r * 0.8)) ** 0.8;
      g = Math.max(g, d < r * 0.2 ? lava.level + tall - 5 * (1 - d / (r * 0.2)) : cone + 1.5 * wave(x * 11, z * 11));
    }
    return mix(h, g, inner);
  }

  /** Paved or trodden ground, 0..1: above 0.2 no trees, above 0.35 no grass. */
  function bare(x, z) {
    let v = ground.bare(x, z);
    if (nearLava(x, z)) v = Math.max(v, 1 - smooth(35, 120, stream.at(x, z).d + wave(x * 2, z * 2) * 25));
    // Nothing grows on the fresh ash of the summit.
    return Math.max(v, smooth(230, 360, ground.natural(x, z) + 50 * wave(x * 0.7, z * 0.7)));
  }

  const blend = (out, tone, t) => {
    if (t <= 0) return;
    out.r = mix(out.r, tone[0], t);
    out.g = mix(out.g, tone[1], t);
    out.b = mix(out.b, tone[2], t);
  };
  /** Changes what land.js says about a point: colours, forest and fields. */
  function paint(x, z, h, out) {
    const patch = wave(x * 0.4, z * 0.4);
    out.farm = 0;
    // Thin soil on young rock: heather and ash instead of meadows, and few trees.
    blend(out, TONE.heath, 0.8);
    blend(out, TONE.ash, Math.min(0.85, smooth(-0.1, 0.7, patch) * 0.5 + smooth(90, 380, h) * 0.7));
    out.wood *= 0.25 * (1 - smooth(200, 330, h));
    ground.paint(x, z, h, out);
    if (h > 220) {
      // The summit: ash, and in the crater the layers of older eruptions, red and ochre where the gases come out.
      const top = smooth(240, 430, h);
      blend(out, TONE.ash, top);
      out.snow *= 1 - top;
      if (within(x, z) < 1) {
        const layer = Math.sin(h * 0.21 + 2.2 * wave(x * 0.6, z * 0.6));
        blend(out, TONE.oxide, 0.75 * smooth(0.25, 0.8, layer));
        blend(out, TONE.basalt, 0.7 * smooth(-0.2, -0.8, layer));
        blend(out, TONE.sulphur, 0.7 * smooth(0.35, 0.75, wave(x * 1.7 + 90, z * 1.7)) * smooth(lava.level + 90, lava.level + 5, h));
        blend(out, TONE.crust, smooth(lava.level + 14, lava.level + 2, h));
      }
    }
    if (!nearLava(x, z)) return;
    const { d } = stream.at(x, z);
    const near = 1 - smooth(34, 150, d + patch * 30);
    blend(out, TONE.crust, near);
    blend(out, TONE.oxide, 0.5 * near * smooth(0.35, 0.8, wave(x * 1.9 + 30, z * 1.9)));
    out.wood *= 1 - near;
  }

  return { join: ground.join, natural: ground.natural, getHeight, isWater: (x, z) => getHeight(x, z) < 0, paint, bare, stream };
}
