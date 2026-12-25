// Plane geometry shared by the ground, the street plan and the builders. No three.js here: workers use it too.
export const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;

/** Gentle waves of about 1 in height, 50..200 m long. */
export const wave = (x, z) => Math.sin(x * 0.031 + Math.sin(z * 0.017) * 1.7) * 0.5 + Math.sin(z * 0.043 + Math.sin(x * 0.023) * 1.3) * 0.32 + Math.sin((x + z) * 0.11) * 0.18;

/** Deterministic value 0..1 for a cell. */
export const dice = (a, b = 0, k = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Nearest point of a polyline: [distance, index + share of the piece]. */
export function toLine(points, x, z) {
  let best = Infinity;
  let along = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const dx = points[i][0] - ax;
    const dz = points[i][1] - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
    if (d < best) {
      best = d;
      along = i - 1 + t;
    }
  }
  return [Math.sqrt(best), along];
}

export function inside(points, x, z) {
  let within = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i];
    const [xj, zj] = points[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) within = !within;
  }
  return within;
}

/**
 * Metres to the edge of an area, positive inside. An area is { at: [x, z], radius } or { at, size: [w, d], turn_deg },
 * { outline: [[x, z], ...] } or { line: [[x, z], ...], width }; `rough` makes its edge wander by that many metres.
 */
export function edgeOf(area) {
  let edge;
  let box;
  if (area.outline) {
    const ring = [...area.outline, area.outline[0]];
    edge = (x, z) => (inside(area.outline, x, z) ? 1 : -1) * toLine(ring, x, z)[0];
    box = bounds(area.outline);
  } else if (area.line) {
    edge = (x, z) => area.width / 2 - toLine(area.line, x, z)[0];
    box = bounds(area.line, area.width / 2);
  } else if (area.size) {
    const a = ((area.turn_deg ?? 0) * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [hw, hd] = area.size.map((v) => v / 2);
    edge = (x, z) => {
      const [dx, dz] = [x - area.at[0], z - area.at[1]];
      const [u, v] = [Math.abs(dx * c - dz * s) - hw, Math.abs(dx * s + dz * c) - hd];
      return -(Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v)));
    };
    const r = Math.hypot(hw, hd);
    box = [area.at[0] - r, area.at[1] - r, area.at[0] + r, area.at[1] + r];
  } else {
    edge = (x, z) => area.radius - Math.hypot(x - area.at[0], z - area.at[1]);
    box = [area.at[0] - area.radius, area.at[1] - area.radius, area.at[0] + area.radius, area.at[1] + area.radius];
  }
  const { rough = 0 } = area;
  return { box: box.map((v, i) => v + (i < 2 ? -rough : rough)), edge: rough ? (x, z) => edge(x, z) + rough * wave(x * 1.7 + 31, z * 1.7) : edge };
}

export function bounds(points, by = 0) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of points) {
    box[0] = Math.min(box[0], x - by);
    box[1] = Math.min(box[1], z - by);
    box[2] = Math.max(box[2], x + by);
    box[3] = Math.max(box[3], z + by);
  }
  return box;
}

/** Things found by place: every thing is listed in the squares its box touches. */
export function createIndex(cell = 40) {
  const cells = new Map();
  const NONE = [];
  return {
    add(box, thing) {
      for (let i = Math.floor(box[0] / cell); i <= Math.floor(box[2] / cell); i++) {
        for (let j = Math.floor(box[1] / cell); j <= Math.floor(box[3] / cell); j++) {
          const key = i * 65536 + j;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(thing);
        }
      }
    },
    at: (x, z) => cells.get(Math.floor(x / cell) * 65536 + Math.floor(z / cell)) ?? NONE,
  };
}
