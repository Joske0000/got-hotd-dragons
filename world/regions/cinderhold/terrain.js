// The ground of Cinderhold: the natural island with a basalt headland raised on it, a rock stack in the sea, a
// harbour basin and the bed of a lava stream. Pure maths, used by the page, its workers and the tests.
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
const TONE = Object.fromEntries(Object.entries({ basalt: '#4a474b', ash: '#4d4644', crust: '#272428', oxide: '#55301f', sulphur: '#8f7c3c', path: '#6f665b', sand: '#46424a', heath: '#6b6a45', paving: '#5c585c' }).map(([k, v]) => [k, linear(v)]));

export function createTerrainMath(layout) {
  let open = () => 0;
  const { mesa, stack, harbour, road, lava } = layout;
  const { village } = harbour;
  const stream = createStream(lava, (x, z) => (x > 2600 ? Math.max(open(x, z), lava.level) : open(x, z)));
  const front = [0, 1].map((i) => layout.gate.between.reduce((sum, k) => sum + layout.wall[k][i] / 2, 0));

  const wave = (x, z) => Math.sin(x * 0.031 + Math.sin(z * 0.017) * 1.7) * 0.5 + Math.sin(z * 0.043 + Math.sin(x * 0.023) * 1.3) * 0.32 + Math.sin((x + z) * 0.11) * 0.18;
  function toLine(points, x, z) {
    let best = Infinity;
    let along = 0;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1];
      const [dx, dz] = [points[i][0] - ax, points[i][1] - az];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) [best, along] = [d, i - 1 + t];
    }
    return [best, along];
  }

  /** Metres to the edge of the headland, positive on top of it. */
  const ring = [...mesa.outline, mesa.outline[0]];
  function onMesa(x, z) {
    if (x < -1150 || x > 350 || z < -350 || z > 1180) return -400;
    let inside = false;
    for (let i = 1; i < ring.length; i++) {
      const [[ax, az], [bx, bz]] = [ring[i - 1], ring[i]];
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    }
    return (inside ? 1 : -1) * toLine(ring, x, z)[0] + wave(x * 1.6, z * 1.6) * 5;
  }
  /** 0 on the sea side of the headland, 1 where it slopes down to the island. */
  const landward = (x, z) => smooth(150, 330, (x - mesa.center[0]) * mesa.inland[0] + (z - mesa.center[1]) * mesa.inland[1]);

  function getHeight(x, z) {
    let h = open(x, z);
    if (x > -1700 && x < 3100 && z > -3000 && z < 1500) {
      // Harbour: a deep basin, and a village on ground that rises evenly from it.
      const basin = Math.hypot(x - harbour.basin[0], z - harbour.basin[1]) + wave(x, z) * 14;
      if (basin < harbour.radius * 1.9) h = mix(h, Math.min(h, -8), 1 - smooth(harbour.radius * 0.72, harbour.radius * 1.02, basin));
      const town = Math.hypot(x - village[0], z - village[1]);
      if (town < 330 && h > 0) h = mix(h, Math.min(h, 2.6 + Math.max(0, basin - harbour.radius) * 0.062), 1 - smooth(210, 330, town));

      const edge = onMesa(x, z);
      if (edge > -320) {
        // On the sea side the columns of cliffs.js make the edge, so the ground itself stays behind them.
        const inland = landward(x, z);
        const rise = smooth(mix(3, -300, inland), mix(9, 3, inland), edge);
        h = mix(h, mesa.top, rise);
      }
      const fang = stack.radius - Math.hypot(x - stack.center[0], z - stack.center[1]) + wave(x * 2, z * 2) * 5;
      if (fang > 0) h = mix(h, stack.top, smooth(3, 9, fang));

    }
    if (x > 2400 && x < 3500 && z > -3050 && z < -1700) h = crater(x, z, h);
    if (x > -1400 && x < 3000 && z > -2500 && z < -1050) {
      const { d, y } = stream.at(x, z);
      if (d < stream.REACH && h > -3) {
        // Old flows on both sides lie over each other in ropes and folds.
        const field = 1 - smooth(50, 200, d);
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
    const [dx, dz] = [(x - lava.crater[0]) / 330, (z - lava.crater[1]) / 600];
    const inner = 1 - smooth(0.9, 1.08, Math.hypot(dx, dz));
    if (inner <= 0) return h;
    let g = h;
    if (h > lava.level - 4) {
      const [high, ragged] = [46, 13 * wave(x * 0.9, z * 0.9) + 5 * wave(x * 3.7, z * 3.7)];
      const s = (h - lava.level + ragged) / high;
      const k = Math.floor(s);
      g = lava.level + (k + smooth(0.3, 1, s - k) + 0.12 * (s - k)) * high * 0.95 - ragged * 0.5 + 2 * wave(x * 6, z * 6);
      g = Math.max(g, lava.level + 1.2 * wave(x * 5, z * 5));
    } else g = Math.min(h, lava.level - 5);
    for (const [cx, cz, r, tall] of lava.cones) {
      const d = Math.hypot(x - cx, z - cz) * (1 + 0.12 * wave(x * 4, z * 4));
      if (d > r * 1.3) continue;
      const cone = lava.level + tall - (tall + 6) * Math.max(0, (d - r * 0.2) / (r * 0.8)) ** 0.8;
      g = Math.max(g, d < r * 0.2 ? lava.level + tall - 5 * (1 - d / (r * 0.2)) : cone + 1.5 * wave(x * 11, z * 11));
    }
    return mix(h, g, inner);
  }

  const worn = (x, z) => (1 - smooth(120, 200, Math.hypot(x - village[0], z - village[1]))) * smooth(-0.15, 0.3, wave(x * 2.3 + 40, z * 2.3));

  /** Paved or trodden ground, 0..1: above 0.2 no trees, above 0.35 no grass. */
  function bare(x, z) {
    let v = smooth(2, 9, onMesa(x, z));
    if (x > -500 && x < 420 && z > -800 && z < 260) v = Math.max(v, 1 - smooth(5, 9, toLine(road, x, z)[0]));
    v = Math.max(v, 1 - smooth(45, 150, stream.at(x, z).d + wave(x * 2, z * 2) * 25));
    // Nothing grows on the fresh ash of the summit.
    if (x > 1500) v = Math.max(v, smooth(330, 470, open(x, z) + 60 * wave(x * 0.7, z * 0.7)));
    // Nothing tall before the gate, where the stone dragons sit.
    v = Math.max(v, 0.3 * (1 - smooth(85, 105, Math.hypot(x - front[0], z - front[1]))));
    // In the village grass is left between trodden patches, but no trees.
    v = Math.max(v, worn(x, z), 0.3 * (1 - smooth(200, 225, Math.hypot(x - village[0], z - village[1]))));
    return Math.max(v, 1 - smooth(70, 90, Math.hypot(x - stack.center[0], z - stack.center[1])));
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
    // Further out the island takes over again.
    const here = 1 - smooth(300, 1500, Math.max(Math.abs(x), Math.abs(z)) - 1400);
    // Thin soil on young rock: heather and ash instead of meadows.
    blend(out, TONE.heath, 0.6 * here);
    blend(out, TONE.ash, Math.min(0.85, smooth(-0.1, 0.7, patch) * 0.6 + smooth(70, 420, h) * 0.6) * here);
    blend(out, TONE.sand, smooth(5, 2.6, h));
    if (h > 250 && x > 1500) {
      // The summit: ash, and in the crater the layers of older eruptions, red and ochre where the gases come out.
      const top = smooth(300, 520, h);
      blend(out, TONE.ash, top);
      out.wood *= 1 - top;
      out.snow *= 1 - top;
      if (Math.hypot((x - lava.crater[0]) / 330, (z - lava.crater[1]) / 600) < 1) {
        const layer = Math.sin(h * 0.21 + 2.2 * wave(x * 0.6, z * 0.6));
        blend(out, TONE.oxide, 0.75 * smooth(0.25, 0.8, layer));
        blend(out, TONE.basalt, 0.7 * smooth(-0.2, -0.8, layer));
        blend(out, TONE.sulphur, 0.7 * smooth(0.35, 0.75, wave(x * 1.7 + 90, z * 1.7)) * smooth(lava.level + 90, lava.level + 5, h));
        blend(out, TONE.crust, smooth(lava.level + 14, lava.level + 2, h));
      }
    }
    const { d } = stream.at(x, z);
    const near = 1 - smooth(40, 180, d + patch * 30);
    blend(out, TONE.crust, near);
    blend(out, TONE.oxide, 0.5 * near * smooth(0.35, 0.8, wave(x * 1.9 + 30, z * 1.9)));
    out.wood *= 1 - near;
    const edge = onMesa(x, z);
    blend(out, TONE.basalt, smooth(-60, -8, edge) * (1 - landward(x, z)));
    blend(out, TONE.paving, smooth(0, 14, edge) * 0.85);
    out.wood *= 1 - smooth(-90, -10, edge);
    if (x > -500 && x < 420 && z > -800 && z < 260) blend(out, TONE.path, 1 - smooth(5, 9, toLine(road, x, z)[0]));
    if (x > -100 && x < 460 && z > -900 && z < -480) blend(out, TONE.path, 0.85 * worn(x, z));
    if (Math.hypot(x - stack.center[0], z - stack.center[1]) < 90) blend(out, TONE.basalt, 0.9);
  }

  return {
    /** Called once by land.js: `shape(x, z)` is the natural ground, in coordinates of this region. */
    join: (shape) => (open = shape),
    getHeight,
    isWater: (x, z) => getHeight(x, z) < 0,
    paint,
    bare,
    onMesa,
    landward,
    toLine,
    stream,
  };
}
