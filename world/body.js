// The body of a dragon as a few balls, for whatever it can bump into: trees (woodland.js) and buildings (ruins.js).
// Each part is [forward, sideways, radius], in lengths of the leg (`stand`).
const STANDING = [[0, 0, 0.72], [1.25, 0, 0.5], [2.2, 0, 0.42], [0.35, 0.95, 0.4], [0.35, -0.95, 0.4], [-1.5, 0, 0.42], [-2.7, 0, 0.22]];
const FLYING = [[0, 0, 0.6], [1.6, 0, 0.35], [0, 1, 0.3], [0, -1, 0.3]]; // sideways here: along the arms of the wings

export const PARTS = STANDING.length;

/** Fills `out` (PARTS objects) with { x, z, r } in metres and returns how many parts there are. */
export function bodyAt(state, stand, wingspan, out) {
  const [sin, cos] = [Math.sin(state.yaw), Math.cos(state.yaw)];
  const parts = state.landed ? STANDING : FLYING;
  const across = state.landed ? stand : wingspan * 0.17;
  parts.forEach(([front, side, r], k) => {
    out[k].x = state.x + sin * front * stand + cos * side * across;
    out[k].z = state.z + cos * front * stand - sin * side * across;
    out[k].r = r * stand;
  });
  return parts.length;
}
