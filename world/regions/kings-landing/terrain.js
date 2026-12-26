// The ground of King's Landing in the free-flight world. Its height is that of kings-landing/shared/terrain-math.js, on
// which every house stands; here the cliff below the Red Keep breaks into ribs and ledges, the roads outside the gates
// are evened, and the shared land learns what covers the ground, so that it can draw it (see `paint` in land.js).
import { createTerrainMath as createShape } from '../../../kings-landing/shared/terrain-math.js';
import { createTerrainMath as createTown } from '../../builder/ground.js';
import { dice, edgeOf, mix, smooth } from '../../builder/maths.js';
import { surroundings } from './plan.js';

const linear = (hex) => [1, 3, 5].map((i) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const ease = (t) => t * t * (3 - 2 * t);
function noise(x, z) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [ease(x - i), ease(z - j)];
  return mix(mix(dice(i, j), dice(i + 1, j), u), mix(dice(i, j + 1), dice(i + 1, j + 1), u), v);
}

export function createTerrainMath(layout) {
  const own = createShape(layout);
  const country = surroundings(layout);
  const town = createTown(country);

  // ---------- The cliff ----------
  const shore = layout.water.north_shore.filter(([x]) => x >= 500 && x <= 2170);
  const pieces = shore.slice(1).map((b, k) => {
    const a = shore[k];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, long, out: [-(b[1] - a[1]) / long, (b[0] - a[0]) / long] };
  });
  let sum = 0;
  for (const p of pieces) {
    p.from = sum;
    sum += p.long;
  }
  // The way out to sea turns gradually from one piece of the shore to the next.
  const corners = shore.map((_, k) => {
    const [p, q] = [pieces[Math.max(0, k - 1)], pieces[Math.min(pieces.length - 1, k)]];
    const [x, z] = [p.out[0] + q.out[0], p.out[1] + q.out[1]];
    return [x / Math.hypot(x, z), z / Math.hypot(x, z)];
  });
  const DEEP = 125; // metres from the water in which the cliff differs from the plain slope
  function cliff(x, z, plain) {
    let best = null;
    let near = DEEP;
    pieces.forEach((p, k) => {
      const [dx, dz] = [p.b[0] - p.a[0], p.b[1] - p.a[1]];
      const t = Math.min(1, Math.max(0, ((x - p.a[0]) * dx + (z - p.a[1]) * dz) / (p.long * p.long)));
      const away = Math.hypot(x - p.a[0] - dx * t, z - p.a[1] - dz * t);
      if (away < near) [near, best] = [away, { p, k, t }];
    });
    if (!best) return plain;
    const { p, k, t } = best;
    const [qx, qz] = [mix(p.a[0], p.b[0], t), mix(p.a[1], p.b[1], t)];
    const d = own.isWater(x, z) ? -near : near; // metres inland
    if (d < -46) return plain;
    const [nx, nz] = [mix(corners[k][0], corners[k + 1][0], t), mix(corners[k][1], corners[k + 1][1], t)];
    const s = p.from + p.long * t;
    const crest = own.getHeight(qx - nx * DEEP, qz - nz * DEEP);
    const much = smooth(860, 1010, x) * smooth(2140, 2020, x) * smooth(13, 34, crest);
    if (much <= 0) return plain;
    // Buttresses with gullies between them, the small ones on the big ones.
    const gully = 1 - Math.abs(2 * noise(s / 62, 3.7) - 1);
    const cleft = 1 - Math.abs(2 * noise(s / 19, 8.2) - 1);
    const start = 1 + 27 * gully * gully + 7 * cleft + 5 * noise(s / 6.5, d / 9);
    const wide = 12 + 11 * noise(s / 48, 1.3);
    const top = crest * (0.8 + 0.12 * noise(s / 37, 5.1)) + 4 * noise(x / 12, z / 12) - 2;
    const foot = -4 + 4.6 * smooth(-22, 8, d) + 5 * (noise(x / 11, z / 11) - 0.35) + 1.4 * (noise(x / 3.7, z / 3.7) - 0.5);
    const up = Math.min(1, Math.max(0, (d - start) / wide));
    // Ledges: the height gathers on uneven steps.
    const steps = 3 + Math.floor(3 * noise(s / 90, 7.7));
    const stair = (Math.floor(up * steps) + ease(Math.min(1, ((up * steps) % 1) * 1.9))) / steps;
    let h = mix(foot, top, mix(up, stair, 0.55));
    if (up >= 1) h = mix(top, plain, smooth(start + wide, DEEP, d));
    return mix(plain, mix(plain, h, smooth(-46, -20, d)), much);
  }
  const shape = (x, z) => {
    const h = own.getHeight(x, z);
    return x > 860 && x < 2140 && z > 380 && z < 1400 ? cliff(x, z, h) : h;
  };
  town.join(shape);

  // ---------- What covers it ----------
  const city = edgeOf({ outline: layout.walls.segments[0] });
  const [dirt, grass, dry] = ['#8b7358', '#66763a', '#8d8048'].map(linear);
  const slums = layout.districts[0];
  function paint(x, z, h, out) {
    town.paint(x, z, h, out);
    const within = smooth(-1, 3, city.edge(x, z));
    if (within <= 0) return;
    // Yards and gardens are green, trodden ground shows through; hardly any grass in Flea Bottom.
    const poor = Math.max(0, 1 - Math.hypot(x - slums.center[0], z - slums.center[1]) / (slums.radius * 1.25));
    const green = Math.max(0.06, Math.min(1, 0.3 + 0.75 * noise(x / 46, z / 46) + 0.25 * (noise(x / 9, z / 9) - 0.5) - poor * 1.4));
    const faded = 0.5 * noise(x / 120 + 9, z / 120);
    ['r', 'g', 'b'].forEach((c, k) => (out[c] = mix(out[c], mix(dirt[k], mix(grass[k], dry[k], faded), green), within)));
  }
  // The gardens inside the walls have a meadow of their own, which knows every house (06-streets-and-houses).
  const bare = (x, z) => (city.edge(x, z) > -5 ? 1 : town.bare(x, z));

  const shingle = edgeOf({ line: layout.cliffs[0].line, width: 170 });
  const rocky = (x, z) => smooth(-30, 20, shingle.edge(x, z));

  return { getHeight: town.getHeight, isWater: own.isWater, bay: own.bay, paint, bare, rocky };
}
