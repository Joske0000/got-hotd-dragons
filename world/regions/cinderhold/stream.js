// The course of the lava: strands that wind down from the lake in the crater to the sea, step by step over falls.
// Pure maths, shared by the ground (terrain.js), which digs the bed, and by volcano.js, which fills it.
const REACH = 210; // metres to either side in which a strand changes the ground
const CELL = 70;
const STEP = 9; // metres between two points of a strand
const FALL = 95; // metres from one fall to the next

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A smooth curve through the points, with a point about every STEP metres: [x, z, metres from the start]. */
function curve(points) {
  const out = [];
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const spline = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([spline(0), spline(1), 0]);
    }
  }
  out.push([...points.at(-1), 0]);
  for (let i = 1; i < out.length; i++) out[i][2] = out[i - 1][2] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
  return out;
}

/** `natural(x, z)` is the ground before the lava came; it is asked for the first time when a height is needed. */
export function createStream(lava, natural) {
  let strands = null;
  const cells = new Map();
  const key = (i, j) => i * 4096 + j;

  function build() {
    strands = [];
    for (const { points, width } of lava.strands) {
      const line = curve(points);
      const total = line.at(-1)[2];
      // Where it begins and ends in another strand it has the height of that one.
      const meets = (p) => {
        let best = [60, null];
        for (const other of strands) for (const q of other.line) {
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (d < best[0]) best = [d, q[3]];
        }
        return best[1];
      };
      let level = meets(line[0]) ?? lava.level;
      const end = strands.length ? meets(line.at(-1)) : null;
      for (const p of line) {
        level = Math.min(level - 0.004 * STEP, natural(p[0], p[1]) + 0.4);
        // In the sea it sinks out of sight.
        const bed = end === null ? natural(p[0], p[1]) : 1;
        p[3] = bed < 0.4 ? Math.min(0.7, 0.7 + (bed - 0.4) * 0.9) : Math.max(end ?? 0.7, level);
      }
      // Between two falls it runs nearly level, so steep ground becomes a staircase of pools.
      const plain = line.map((p) => p[3]);
      const plainAt = (s) => {
        const i = Math.min(line.length - 2, Math.max(0, line.findIndex((p) => p[2] > s) - 1));
        const t = Math.min(1, Math.max(0, (s - line[i][2]) / (line[i + 1][2] - line[i][2])));
        return plain[i] + (plain[i + 1] - plain[i]) * t;
      };
      for (const p of line) {
        const k = Math.floor(p[2] / FALL);
        if ((k + 1) * FALL > total - 20) continue;
        const [from, to] = [plainAt(k * FALL), plainAt((k + 1) * FALL)];
        const t = p[2] / FALL - k;
        p[3] = from + (to - from) * (0.86 * smooth(0.04, 0.3, t) + 0.14 * t);
      }
      line.forEach((p, i) => {
        const grow = Array.isArray(width) ? width[0] + (width[1] - width[0]) * (p[2] / total) : width;
        // Narrow and fast over a fall, wide in the pools.
        const drop = i ? (line[i - 1][3] - p[3]) / Math.max(1, p[2] - line[i - 1][2]) : 0;
        p[4] = grow * (1 - 0.28 * Math.min(1, drop)) * (1 + 0.16 * Math.sin(p[2] * 0.037 + points.length)) * (p[3] < 0.6 ? 1.35 : 1);
        p[5] = drop;
      });
      const strand = { line, width };
      strands.push(strand);
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]];
        for (let u = Math.floor((Math.min(a[0], b[0]) - REACH) / CELL); u <= Math.floor((Math.max(a[0], b[0]) + REACH) / CELL); u++) {
          for (let v = Math.floor((Math.min(a[1], b[1]) - REACH) / CELL); v <= Math.floor((Math.max(a[1], b[1]) + REACH) / CELL); v++) {
            const k = key(u, v);
            if (!cells.has(k)) cells.set(k, []);
            cells.get(k).push(a, b);
          }
        }
      }
    }
  }

  const hit = { d: Infinity, y: 0, w: 0 };
  return {
    REACH,
    get strands() {
      if (!strands) build();
      return strands;
    },
    /** The nearest lava: { d: metres to its edge (negative inside), y: its surface, w: its width }. */
    at(x, z) {
      if (!strands) build();
      hit.d = Infinity;
      const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (!list) return hit;
      for (let i = 0; i < list.length; i += 2) {
        const [a, b] = [list[i], list[i + 1]];
        const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
        const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        const w = a[4] + (b[4] - a[4]) * t;
        const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - w / 2;
        if (d < hit.d) [hit.d, hit.y, hit.w] = [d, a[3] + (b[3] - a[3]) * t, w];
      }
      return hit;
    },
  };
}
