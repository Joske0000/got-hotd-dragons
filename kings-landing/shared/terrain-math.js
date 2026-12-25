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

export function createTerrainMath(layout) {
  const { north_shore: north, south_shore: south } = layout.water;
  const base = layout.city_base_height;

  function isWater(x, z) {
    return z > shoreZ(north, x) && z < shoreZ(south, x);
  }

  function getHeight(x, z) {
    if (isWater(x, z)) return -10;

    let h = base;
    for (const hill of layout.hills) {
      const d = Math.hypot(x - hill.center[0], z - hill.center[1]);
      const s = smooth((hill.outer_radius - d) / (hill.outer_radius - hill.plateau_radius));
      const roughness = 6 * s * (1 - s) * Math.sin(x * 0.037) * Math.cos(z * 0.041);
      h = Math.max(h, base + (hill.peak - base) * s + roughness);
    }

    const toWater = z <= shoreZ(north, x) ? shoreZ(north, x) - z : z - shoreZ(south, x);
    return 2 + (h - 2) * smooth(toWater / 40);
  }

  return { getHeight, isWater };
}
