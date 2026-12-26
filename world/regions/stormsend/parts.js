// Forms that only this castle has: the curtain wall without a corner, the curved horns of the great tower, its stag.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';

/** Cloth and colours of the lords of the storm. */
export const LIVERY = { coat: '#c4942a', cape: '#1d1d1f', helm: '#6c6f73' };
export const CLOTHS = ['#5d5346', '#4a4c4e', '#6a5a3c', '#39444a', '#737067', '#54483c'];

const finish = (THREE, kit, position, uv, index) => {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(1), 1));
  return kit.own(g);
};

/**
 * The curtain wall: an oval with half axes `half` that is `thick[0]` metres thick in the west and `thick[1]` in the
 * east, `high` metres above `yard`, open where |z| < gap on the west side. Its outer face leans back and sweeps out at
 * the foot, so that wind and sea slide off. Returns { outer, inner, walk, at(angle, out, up) }; angles run from east.
 */
export function ovalWall(THREE, kit, { half: [a, b], thick, high, yard, gap, foot = 16 }) {
  const N = 220;
  const start = Math.PI + Math.asin(gap / b);
  const end = Math.PI * 3 - Math.asin(gap / b);
  const thickAt = (t) => thick[0] + ((thick[1] - thick[0]) * (1 + Math.cos(t))) / 2;
  /** `out` metres in front of the outer edge of the walk. */
  const at = (t, out = 0) => {
    const [nx, nz] = [Math.cos(t) / a, Math.sin(t) / b];
    const l = Math.hypot(nx, nz);
    return [Math.cos(t) * a + (nx / l) * out, Math.sin(t) * b + (nz / l) * out];
  };
  const face = (rows, flip) => {
    const [position, uv, index] = [[], [], []];
    let run = 0;
    let last = null;
    for (let i = 0; i <= N; i++) {
      const t = start + ((end - start) * i) / N;
      const here = at(t);
      if (last) run += Math.hypot(here[0] - last[0], here[1] - last[1]);
      last = here;
      rows(t).forEach(([out, y]) => {
        const [x, z] = at(t, out);
        position.push(x, y, z);
        uv.push(run / Math.PI, 0);
      });
      const R = position.length / 3 / (i + 1);
      if (i) for (let j = 0; j < R - 1; j++) {
        const [p, q] = [(i - 1) * R + j, i * R + j];
        index.push(...(flip ? [p, q, p + 1, q, q + 1, p + 1] : [p, p + 1, q, q, p + 1, q + 1]));
      }
    }
    return finish(THREE, kit, position, uv, index);
  };
  const top = yard + high;
  return {
    start, end, thickAt, at,
    outer: face(() => [[9, yard - foot], [6.4, yard - 4], [4.6, yard + 1], [3, yard + 6], [1.8, yard + 13], [0.9, yard + 21], [0.3, top - 2], [0.9, top - 0.6], [0.9, top + 1.5], [-0.5, top + 1.5], [-0.5, top]], false),
    inner: face((t) => [[-thickAt(t), top + 0.9], [-thickAt(t), top - 1.4], [-thickAt(t) - 0.6, yard + 8], [-thickAt(t) - 1.6, yard - 3]], false),
    walk: face((t) => [[-0.4, top], [-thickAt(t) + 0.7, top], [-thickAt(t) + 0.7, top + 0.9], [-thickAt(t), top + 0.9]], false),
  };
}

/**
 * A rib of stone that climbs a wall and ends as a horn. `line` [[out, up, width, depth], ...]: the middle of its
 * cross-section in the plane that points away from the axis of the tower, looking to +z. Only the piece between the
 * points number `from` and `to` is made.
 */
export function horn(THREE, kit, line, from = 0, to = line.length - 1) {
  const smooth = new THREE.CatmullRomCurve3(line.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal');
  const STEPS = (to - from) * 5;
  const rings = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = (from + (i / STEPS) * (to - from)) / (line.length - 1);
    const at = smooth.getPoint(t);
    const way = smooth.getTangent(t);
    const k = Math.min(line.length - 1.001, t * (line.length - 1));
    const [p, q] = [line[Math.floor(k)], line[Math.floor(k) + 1]];
    const [w, d] = [2, 3].map((n) => (p[n] + (q[n] - p[n]) * (k % 1)) / 2);
    // Five sides: a keel points outwards.
    const out = new THREE.Vector3(0, -way.z, way.y);
    rings.push([[-w, -d], [w, -d], [w, d * 0.35], [0, d], [-w, d * 0.35]].map(([u, v]) => new THREE.Vector3(u, at.y + out.y * v, at.z + out.z * v)));
  }
  const [position, uv] = [[], []];
  for (let i = 1; i <= STEPS; i++) {
    let run = 0;
    for (let s = 0; s < 5; s++) {
      const [a, b, c, d] = [rings[i - 1][s], rings[i - 1][(s + 1) % 5], rings[i][(s + 1) % 5], rings[i][s]];
      const wide = a.distanceTo(b) / Math.PI;
      for (const [p, u] of [[a, 0], [b, 1], [c, 1], [a, 0], [c, 1], [d, 0]]) {
        position.push(p.x, p.y, p.z);
        uv.push(run + wide * u, 0);
      }
      run += wide;
    }
  }
  return finish(THREE, kit, position, uv, Array.from({ length: position.length / 3 }, (_, i) => i));
}

/** A crowned stag that rears, about one unit high, flat enough for a banner; it looks to -x. */
export function stag(THREE, kit, tone = '#17181a', crown = '#e0ae35') {
  const s = sculpt(THREE);
  const limb = (points, paint = tone, sides = 8) => s.add(pipe(THREE, points.map(([x, y, r]) => [x, y, 0, r]), sides), paint, { scale: [1, 1, 0.45] });
  limb([[0.2, -0.13, 0.03], [0.15, -0.1, 0.105], [0.04, 0, 0.1], [-0.06, 0.1, 0.105], [-0.1, 0.17, 0.05]]);
  limb([[-0.06, 0.1, 0.085], [-0.13, 0.22, 0.06], [-0.17, 0.32, 0.045]]);
  limb([[-0.15, 0.33, 0.05], [-0.22, 0.31, 0.036], [-0.29, 0.275, 0.02]]);
  limb([[-0.12, 0.34, 0.012], [-0.06, 0.36, 0.022], [-0.03, 0.35, 0.004]]);
  limb([[0.17, -0.14, 0.075], [0.21, -0.27, 0.042], [0.15, -0.36, 0.024], [0.2, -0.49, 0.02], [0.16, -0.5, 0.018]]);
  limb([[0.1, -0.12, 0.06], [0.08, -0.27, 0.036], [0.0, -0.36, 0.022], [0.03, -0.49, 0.02], [-0.01, -0.5, 0.018]]);
  limb([[-0.08, 0.08, 0.055], [-0.2, 0.05, 0.03], [-0.25, -0.05, 0.02], [-0.2, -0.13, 0.017]]);
  limb([[-0.06, 0.04, 0.05], [-0.15, -0.04, 0.028], [-0.16, -0.14, 0.02], [-0.1, -0.2, 0.017]]);
  limb([[0.21, -0.1, 0.03], [0.27, -0.06, 0.024], [0.28, -0.12, 0.004]]);
  // Antlers: two beams with tines.
  for (const [dx, lean] of [[0, 0], [0.035, 0.12]]) {
    const beam = [[-0.16 + dx, 0.36], [-0.1 + dx + lean * 0.3, 0.46], [-0.08 + dx + lean * 0.7, 0.57], [-0.14 + dx + lean, 0.68]];
    limb(beam.map(([x, y], i) => [x, y, 0.02 - i * 0.0045]), tone, 6);
    for (const [k, tx, ty] of [[1, -0.13, 0.07], [2, -0.13, 0.07], [2, 0.09, 0.09]]) limb([[beam[k][0], beam[k][1], 0.014], [beam[k][0] + tx * 0.6, beam[k][1] + ty * 0.5, 0.011], [beam[k][0] + tx, beam[k][1] + ty * 1.5, 0.002]], tone, 6);
  }
  // The crown round its neck of a king to come.
  for (let k = 0; k < 5; k++) s.add(new THREE.ConeGeometry(0.017, 0.055, 4), crown, { at: [-0.185 + k * 0.027, 0.255 + k * 0.012, 0.028], turn: [0, 0, 0.42] });
  s.add(new THREE.BoxGeometry(0.135, 0.022, 0.09), crown, { at: [-0.128, 0.262, 0], turn: [0, 0, 0.42] });
  return kit.own(s.build());
}
