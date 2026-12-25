// The ground of Cinderhold: the natural island with a basalt headland raised on it, a rock stack in the sea, a
// harbour basin and the bed of a lava stream. Pure maths, used by the page, its workers and the tests.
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
const TONE = Object.fromEntries(Object.entries({ basalt: '#4a474b', ash: '#4d4644', crust: '#272428', path: '#6f665b', sand: '#46424a', heath: '#6b6a45', paving: '#5c585c' }).map(([k, v]) => [k, linear(v)]));

export function createTerrainMath(layout) {
  let open = () => 0;
  const { mesa, stack, harbour, road, lava } = layout;
  const { village } = harbour;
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

      // The lava has built banks for itself and runs between them.
      const [d] = toLine(lava.line, x, z);
      if (d < 190 && h > 0) {
        const bank = lava.width / 2;
        const field = 1 - smooth(60, 190, d);
        h += field * (2.2 + 2.4 * wave(x * 3.1, z * 3.1)) * smooth(0, 6, h);
        h += 3.4 * smooth(bank + 26, bank + 7, d) * smooth(0, 5, h) - 5.4 * smooth(bank + 7, bank - 3, d) * smooth(0, 5, h);
      }
    }
    return h;
  }

  const worn = (x, z) => (1 - smooth(120, 200, Math.hypot(x - village[0], z - village[1]))) * smooth(-0.15, 0.3, wave(x * 2.3 + 40, z * 2.3));

  /** Paved or trodden ground, 0..1: above 0.2 no trees, above 0.35 no grass. */
  function bare(x, z) {
    let v = smooth(2, 9, onMesa(x, z));
    if (x > -500 && x < 420 && z > -800 && z < 260) v = Math.max(v, 1 - smooth(5, 9, toLine(road, x, z)[0]));
    const [d] = toLine(lava.line, x, z);
    v = Math.max(v, 1 - smooth(70, 170, d + wave(x * 2, z * 2) * 25));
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
    const [d] = toLine(lava.line, x, z);
    const near = 1 - smooth(60, 190, d + patch * 30);
    blend(out, TONE.crust, near);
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
  };
}
