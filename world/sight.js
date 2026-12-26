// What a camera may do: it stays out of walls, above the ground and above the waves.
// `floor(x, z, y)` is the highest solid thing below or at a point, `ceiling(x, z, y)` what is overhead inside a
// building, `ground(x, z)` the bare land (below 0 under water).
const STEPS = 20;
const AROUND = Array.from({ length: 8 }, (_, k) => [Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4)]);
const WAVES = 3; // metres above the sea that stay dry

export function createSight({ floor, ground, ceiling = () => Infinity }) {
  /** Is a point inside something, or closer than `margin` to what is below or above it? */
  const blocked = (x, y, z, margin) => y < floor(x, z, y) + margin || y > ceiling(x, z, y) - margin;
  /** The lowest a camera may go: nothing takes it below the land or the waves. With `y` it may be in a cave or a hall. */
  const lowest = (x, z, y, margin = 1.5) => {
    if (y !== undefined && ceiling(x, z, y) < Infinity) return Math.max(floor(x, z, y) + margin, ground(x, z) < 0.5 ? WAVES : 0);
    const land = ground(x, z);
    return Math.max(land + margin, land < 0.5 ? WAVES : 0);
  };

  return {
    blocked,
    lowest,
    /** How much of `distance` along the unit vector `way` is free, 0..1, from `from` on. */
    free(from, way, distance, margin = 2) {
      const open = (t) => !blocked(from.x + way.x * distance * t, from.y + way.y * distance * t, from.z + way.z * distance * t, margin);
      for (let k = 1; k <= STEPS; k++) {
        if (open(k / STEPS)) continue;
        // To the wall itself, or the camera would move in jerks.
        let [near, far] = [(k - 1) / STEPS, k / STEPS];
        for (let i = 0; i < 5; i++) {
          const half = (near + far) / 2;
          if (open(half)) near = half;
          else far = half;
        }
        return near;
      }
      return 1;
    },
    /** Metres to the nearest wall beside a point, at most `most`. */
    room({ x, y, z }, most = 12) {
      for (let d = 0.75; d < most; d *= 2) for (const [u, v] of AROUND) if (floor(x + u * d, z + v * d, y) > y) return d;
      return most;
    },
    /** A free camera went from `last` to `now` (both are points): moves `now` back out of whatever it ran into. */
    keepOut(last, now, margin = 1) {
      const settle = (x, y, z) => {
        const h = Math.max(y, lowest(x, z, y));
        if (blocked(x, h, z, margin)) return false;
        now.set(x, h, z);
        return true;
      };
      const [x, y, z] = [now.x, now.y, now.z];
      const steps = Math.min(24, Math.ceil(last.distanceTo(now) / 2));
      let [cx, cy, cz] = [last.x, last.y, last.z];
      for (let k = 1; k <= steps; k++) {
        const [dx, dy, dz] = [(x - last.x) / steps, (y - last.y) / steps, (z - last.z) / steps];
        // Along the wall where the straight way is closed.
        if (!(settle(cx + dx, cy + dy, cz + dz) || settle(cx + dx, cy + dy, cz) || settle(cx, cy + dy, cz + dz) || settle(cx + dx, cy, cz + dz) || settle(cx, cy, cz))) {
          // Something was built round it.
          now.set(cx, floor(cx, cz) + margin * 2, cz);
        }
        [cx, cy, cz] = [now.x, now.y, now.z];
      }
      if (!steps) settle(x, y, z) || now.set(x, floor(x, z) + margin * 2, z);
    },
  };
}
