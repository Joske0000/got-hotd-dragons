// The street plan of a town, worked out from its layout. The ground (which paves the streets) and the builders
// (which put houses along them) must agree, so both ask here. Pure maths, the same result every time.
//
// layout.streets    [{ line: [[x, z], ...], width, kind: 'main' | 'lane' | 'path' }] drawn by hand
// layout.districts  [{ outline, angle_deg, spacing, cross, width, wave, ... }] filled with lanes
//                   or { at, rings: [r, ...], spokes, width, from_deg, to_deg } for a town that grew round something
// layout.keep       areas nobody may build a house or a lane on
import { dice, edgeOf } from './maths.js';

const cache = new WeakMap();

export function createPlan(layout) {
  if (cache.has(layout)) return cache.get(layout);
  const keep = (layout.keep ?? []).map((area) => edgeOf(area));
  const kept = (x, z, margin = 0) => keep.some(({ edge, box }) => x > box[0] - margin && z > box[1] - margin && x < box[2] + margin && z < box[3] + margin && edge(x, z) > -margin);
  const streets = (layout.streets ?? []).map((s) => ({ width: 7, kind: 'main', ...s }));

  // Walks along a line and keeps the pieces that lie in the open.
  function lay(points, fits, street) {
    let run = [];
    const close = () => {
      const length = run.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - run[i][0], p[1] - run[i][1]), 0);
      if (length > 34) streets.push({ ...street, line: run });
      run = [];
    };
    for (const p of points) {
      if (fits(...p)) run.push(p);
      else close();
    }
    close();
  }

  (layout.districts ?? []).forEach((district, n) => {
    const { width = 5, wave = 6, spacing = 46, cross = 110 } = district;
    const street = { width, kind: 'lane', district: n };
    if (district.rings) {
      const [cx, cz] = district.at;
      const [from, to] = [((district.from_deg ?? 0) * Math.PI) / 180, ((district.to_deg ?? 360) * Math.PI) / 180];
      const point = (r, a) => {
        const d = r + Math.sin(a * 5 + r) * wave * 0.5 + Math.sin(a * 3 + n) * wave * 0.5;
        return [cx + Math.sin(a) * d, cz + Math.cos(a) * d];
      };
      const fits = (x, z) => !kept(x, z, 4) && (!district.edge || district.edge.edge(x, z) > 3);
      if (district.outline) district.edge = edgeOf({ outline: district.outline });
      for (const r of district.rings) {
        const pieces = Math.ceil(((to - from) * r) / 14);
        lay(Array.from({ length: pieces + 1 }, (_, i) => point(r, from + ((to - from) * i) / pieces)), fits, street);
      }
      const last = district.rings.length - 1;
      for (let i = 0; i < last; i++) {
        const [r0, r1] = [district.rings[i], district.rings[i + 1]];
        const count = Math.max(3, Math.round(((to - from) * r1) / cross));
        for (let k = 0; k < count; k++) {
          const a = from + ((k + 0.3 + 0.4 * dice(k, i, n)) / count) * (to - from);
          lay(Array.from({ length: 6 }, (_, j) => point(r0 + ((r1 - r0) * j) / 5, a + 0.02 * Math.sin(j))), fits, street);
        }
      }
      return;
    }
    const area = edgeOf({ outline: district.outline });
    const a = ((district.angle_deg ?? 0) * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const mid = [(area.box[0] + area.box[2]) / 2, (area.box[1] + area.box[3]) / 2];
    const reach = Math.hypot(area.box[2] - area.box[0], area.box[3] - area.box[1]) / 2;
    const fits = (x, z) => area.edge(x, z) > 3 && !kept(x, z, 4);
    const at = (u, v) => [mid[0] + u * c - v * s, mid[1] + u * s + v * c];
    const bend = (u, k) => Math.sin(u * 0.013 + k * 2.1 + n) * wave + Math.sin(u * 0.031 + k * 1.3) * wave * 0.4;
    for (let v = -reach + spacing * dice(n, 3), k = 0; v < reach; v += spacing * (0.88 + 0.24 * dice(k, n)), k++) {
      const line = [];
      for (let u = -reach; u <= reach; u += 13) line.push(at(u, v + bend(u, k)));
      lay(line, fits, street);
    }
    for (let u = -reach + cross * dice(n, 5), k = 0; u < reach; u += cross * (0.75 + 0.5 * dice(k, n, 2)), k++) {
      const line = [];
      for (let v = -reach; v <= reach; v += 13) line.push(at(u + bend(v, k + 9), v));
      lay(line, fits, street);
    }
  });

  const plan = { streets, kept };
  cache.set(layout, plan);
  return plan;
}
