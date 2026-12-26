// Caves in the shared land. The land is a sheet of heights and cannot fold over, so a cave is a mouth: the page leaves
// out the part of the rock face in front of it (see ground.js), and the region builds what lies behind.
//
// layout.caves  [{ name, at: [x, z], facing_deg, floor, wide, high, deep, rise: [[metres in, height], ...] }]
//   `at` is the middle of the mouth at the foot of the face, `rise` how the floor climbs inside, `floor` its height at
//   the mouth; with `water: true` the sea reaches in.
//
// layout.burrow  { line: [[x, z, floor, wide, high], ...], shelf }
//   A street below the ground from one mouth to another, see burrowSpace(). Both mouths are in layout.caves too.
import { mix, smooth, toLine } from './maths.js';

/** Height of the vault over the floor of the mouth, `u` metres from its middle; 0 at the sides. */
export const vault = ({ wide, high }, u) => high * Math.max(0, 1 - Math.abs((2 * u) / wide) ** 2.6);

/** `find(x, z)` gives { u, v } within a cave: metres across (as `beside` of stage.js counts it for something that looks out) and inwards. */
export function caveSpace(cave) {
  const a = (cave.facing_deg * Math.PI) / 180;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const { at: [x0, z0], floor, deep, rise = [[0, 0], [1, 0]] } = cave;
  /** Half the width, `v` metres in: it opens behind the mouth and closes at the back. */
  const half = (v) => {
    const t = Math.min(1, Math.max(0, v / deep));
    return (cave.wide / 2) * (1 + 0.42 * Math.sin(Math.min(1, t * 1.6) * Math.PI) ** 2) * (1 - 0.35 * t ** 6);
  };
  const height = (v) => cave.high * (1 + 0.2 * Math.sin(Math.min(1, Math.max(0, v / deep)) * Math.PI) - 0.12 * Math.max(0, v / deep) ** 4);
  const floorAt = (v) => {
    let i = 1;
    while (i < rise.length - 1 && rise[i][0] < v) i++;
    const [[p, h], [q, k]] = [rise[i - 1], rise[i]];
    return floor + h + (k - h) * Math.min(1, Math.max(0, (v - p) / (q - p)));
  };
  return {
    a,
    half,
    height,
    floorAt,
    place: (u, v) => [x0 + c * u - s * v, z0 - s * u - c * v],
    find: (x, z) => {
      const [dx, dz] = [x - x0, z - z0];
      return { u: dx * c - dz * s, v: -(dx * s + dz * c) };
    },
    /** What a dragon finds inside: { floor, ceiling }, or null outside. */
    inside(x, z) {
      const { u, v } = this.find(x, z);
      if (v < 0 || v > deep - 1.5) return null;
      const w = half(v) - 1.5;
      if (Math.abs(u) > w) return null;
      const h = floorAt(v);
      const ceiling = floor + height(v) * Math.max(0, 1 - Math.abs(u / half(v)) ** 2.6);
      return ceiling - h < 3 ? null : { floor: h, ceiling, bed: cave.water ? -6 : h };
    },
  };
}

/**
 * A street below the ground, `long` metres from its first mouth to its last. `at(s)` is what it is like s metres in:
 * { x, z, a, floor, half, high }, `a` the way it leads. `shelf`: metres along both walls that houses take up.
 */
export function burrowSpace({ line, shelf = 1.5 }) {
  // A smooth curve through the given points, then points on it every STEP metres.
  const STEP = 3;
  const bend = (k, t, i) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => line[Math.min(line.length - 1, Math.max(0, k + o))][i]);
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  };
  const fine = [];
  for (let k = 0; k < line.length - 1; k++) for (let i = 0; i < 40; i++) fine.push([bend(k, i / 40, 0), bend(k, i / 40, 1), ...[2, 3, 4].map((n) => mix(line[k][n], line[k + 1][n], smooth(0, 1, i / 40)))]);
  fine.push(line.at(-1));
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const long = run.at(-1);
  const count = Math.round(long / STEP);
  const points = [];
  for (let i = 0, k = 0; i <= count; i++) {
    const s = (i / count) * long;
    while (k < fine.length - 2 && run[k + 1] < s) k++;
    const t = (s - run[k]) / (run[k + 1] - run[k]);
    points.push(fine[k].map((v, n) => mix(v, fine[k + 1][n], t)));
  }
  const ways = points.map((_, i) => {
    const [p, q] = [points[Math.max(0, i - 1)], points[Math.min(count, i + 1)]];
    return Math.atan2(q[0] - p[0], q[1] - p[1]);
  });
  const box = [0, 1].map((n) => [Math.min(...points.map((p) => p[n] - p[3])), Math.max(...points.map((p) => p[n] + p[3]))]);

  /** Before the first mouth and beyond the last it goes on straight. */
  function at(s) {
    const k = Math.min(count - 1, Math.max(0, Math.floor((s / long) * count)));
    const t = (s / long) * count - k;
    const inner = Math.min(1, Math.max(0, t));
    const turn = Math.atan2(Math.sin(ways[k + 1] - ways[k]), Math.cos(ways[k + 1] - ways[k]));
    const [x, z] = [0, 1].map((n) => mix(points[k][n], points[k + 1][n], t));
    const [floor, wide, high] = [2, 3, 4].map((n) => mix(points[k][n], points[k + 1][n], inner));
    return { x, z, a: ways[k] + turn * inner, floor, half: wide / 2, high };
  }
  const roof = (high, half, u) => high * Math.max(0, 1 - Math.abs(u / half) ** 2.6);
  return {
    long,
    shelf,
    at,
    /** Height of the vault over the floor. */
    over: (s, u) => (({ high, half }) => roof(high, half, u))(at(s)),
    place(s, u) {
      const { x, z, a } = at(s);
      return [x + Math.cos(a) * u, z - Math.sin(a) * u];
    },
    /** What a dragon finds inside: { floor, ceiling }, or null outside. */
    inside(x, z) {
      if (x < box[0][0] || x > box[0][1] || z < box[1][0] || z > box[1][1]) return null;
      const [off, along] = toLine(points, x, z);
      if (along <= 0 || along >= count) return null;
      const { floor, half, high } = at((along / count) * long);
      if (off > half - shelf) return null;
      return { floor, ceiling: floor + roof(high, half, off), bed: floor };
    },
  };
}
