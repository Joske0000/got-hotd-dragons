// Single source of truth for ground height. No dependencies, deterministic.

function shoreZ(line, x) {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [x1, z1] = line[i];
    if (x <= x1) {
      const [x0, z0] = line[i - 1];
      return z0 + ((x - x0) / (x1 - x0)) * (z1 - z0);
    }
  }
  return line[line.length - 1][1];
}

const smooth = (t) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Metres to a line of points. */
function away(line, x, z) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [dx, dz] = [line[i][0] - ax, line[i][1] - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

const DEEP = -10; // the bed of the bay and the river
const BEACH = 24; // metres from the waterline in which the ground comes down to it

export function createTerrainMath(layout) {
  const { north_shore: north, south_shore: south } = layout.water;
  const base = layout.city_base_height;

  const [quay0, quay1] = layout.landmarks.harbour.quay_x;

  /** 0 on the river, 1 on the open bay, where the shore is a wide beach. */
  const bay = (x) => smooth((x - 1950) / 250);
  /** 1 along the quay, which stands in deep water. */
  const quay = (x) => smooth((x - quay0 + 80) / 60) * smooth((quay1 + 80 - x) / 60);

  function isWater(x, z) {
    return z > shoreZ(north, x) && z < shoreZ(south, x);
  }

  function getHeight(x, z) {
    const [upper, lower] = [shoreZ(north, x), shoreZ(south, x)];
    if (z > upper && z < lower) {
      const northern = z - upper < lower - z;
      if (Math.min(z - upper, lower - z) > 300) return DEEP;
      // The bed goes down slowly, so that one can wade in and out.
      const t = Math.min(1, away(northern ? north : south, x, z) / (48 + 72 * bay(x)));
      const slope = DEEP * (0.45 * t + 0.55 * smooth(t));
      return northern ? slope + (DEEP - slope) * quay(x) : slope;
    }

    let h = base;
    for (const hill of layout.hills) {
      const d = Math.hypot(x - hill.center[0], z - hill.center[1]);
      const s = smooth((hill.outer_radius - d) / (hill.outer_radius - hill.plateau_radius));
      const roughness = 6 * s * (1 - s) * Math.sin(x * 0.037) * Math.cos(z * 0.041);
      h = Math.max(h, base + (hill.peak - base) * s + roughness);
    }

    const northern = z <= upper;
    const toWater = northern ? upper - z : z - lower;
    const land = 2 + (h - 2) * smooth(toWater / (40 + 55 * bay(x)));
    if (toWater > BEACH * 3) return land;
    return land - 2 * (1 - smooth(away(northern ? north : south, x, z) / BEACH)) * (northern ? 1 - quay(x) : 1);
  }

  return { getHeight, isWater, bay };
}
