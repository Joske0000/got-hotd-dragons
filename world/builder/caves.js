// Caves in the shared land. The land is a sheet of heights and cannot fold over, so a cave is a mouth: the page leaves
// out the part of the rock face in front of it (see ground.js), and the region builds what lies behind.
//
// layout.caves  [{ name, at: [x, z], facing_deg, floor, wide, high, deep, rise: [[metres in, height], ...] }]
//   `at` is the middle of the mouth at the foot of the face, `rise` how the floor climbs inside, `floor` its height at
//   the mouth; with `water: true` the sea reaches in.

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
