// A round island with a flat summit. Coordinates are local to the region.
export function createTerrainMath(layout) {
  const { radius, peak } = layout;

  function getHeight(x, z) {
    const d = Math.hypot(x, z) + 45 * Math.sin(Math.atan2(z, x) * 5) * Math.min(1, Math.hypot(x, z) / radius);
    if (d >= radius) return -10;
    const t = Math.min(1, (radius - d) / (radius - 90));
    return -10 + (peak + 10) * t * t * (3 - 2 * t);
  }

  return { getHeight, isWater: (x, z) => getHeight(x, z) < 0 };
}
