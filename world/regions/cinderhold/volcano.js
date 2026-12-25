// The mountain behind Cinderhold: the lake of fire in its crater, the stream that runs from its flank to the sea,
// the plume above it, steam where the lava meets the water, and vents in the lava field.
import { createKit } from '../../../kings-landing/shared/kit.js';
import { createLava, createSmoke } from './effects.js';

export function createModule(THREE, { layout, terrain } = {}) {
  const kit = createKit(THREE, 'cinderhold-volcano');
  const { lava } = layout;
  const position = [];
  const uv = [];
  const index = [];
  const push = (x, y, z, u, v) => position.push(x, y, z) && uv.push(u, v);

  // The stream, a ribbon that lies in its bed.
  const { line } = lava;
  const ACROSS = 6;
  let run = 0;
  let rows = 0;
  const wide = lava.width + 8;
  const heading = (i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const [from, to] = [heading(i - 1), heading(i)];
    const length = Math.hypot(bx - ax, bz - az);
    const pieces = Math.ceil(length / 11);
    for (let p = i === 1 ? 0 : 1; p <= pieces; p++) {
      const t = p / pieces;
      const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t];
      const [dx, dz] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      const middle = terrain.getHeight(x, z);
      for (let k = 0; k <= ACROSS; k++) {
        const u = (k / ACROSS - 0.5) * wide;
        push(x + dz * u, Math.max(-0.6, middle + 2.1), z - dx * u, u, run + length * t);
      }
      if (rows++) for (let k = 0; k < ACROSS; k++) {
        const [a, b] = [(rows - 2) * (ACROSS + 1) + k, (rows - 1) * (ACROSS + 1) + k];
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    run += length;
  }
  // The lake in the crater.
  const [cx, cz] = lava.crater;
  const level = terrain.getHeight(cx, cz) + lava.lake_depth;
  const centre = position.length / 3;
  push(cx, level, cz, 0, 0);
  for (let k = 0; k <= 40; k++) {
    const a = (k / 40) * Math.PI * 2;
    // Keep u small, so the whole lake counts as the hot middle of a stream.
    push(cx + Math.sin(a) * lava.lake_radius, level, cz + Math.cos(a) * lava.lake_radius, Math.sin(a) * lava.width * 0.3, Math.cos(a) * lava.lake_radius);
    if (k) index.push(centre, centre + k, centre + k + 1);
  }
  const flow = new THREE.BufferGeometry();
  flow.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  flow.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  flow.setIndex(index);
  const stream = createLava(THREE, kit, flow, lava.width);
  stream.mesh.material.side = THREE.DoubleSide;

  const [ex, ez] = line[line.length - 1];
  const vents = [[line[5][0] + 70, line[5][1] + 60], [line[7][0] - 40, line[7][1] - 75], [line[8][0] + 60, line[8][1] + 62], [line[4][0] - 80, line[4][1] - 60]];
  const smoke = createSmoke(THREE, kit, [
    { at: [cx, level + 40, cz], spread: 120, rise: 1500, drift: [2300, 1100], size: [260, 1250], life: 150, count: 90, shade: 0.42, glow: 0.9, thick: 0.62 },
    { at: [ex + 25, 0, ez - 5], spread: 45, rise: 210, drift: [150, 70], size: [34, 190], life: 24, count: 46, shade: 1.05, glow: 0.14, thick: 0.5 },
    { at: [ex + 120, 2, ez - 20], spread: 60, rise: 120, drift: [110, 50], size: [22, 120], life: 19, count: 22, shade: 0.95, glow: 0.12, thick: 0.34 },
    ...vents.map(([x, z]) => ({ at: [x, terrain.getHeight(x, z), z], spread: 7, rise: 95, drift: [60, 28], size: [8, 60], life: 15, count: 14, shade: 0.95, glow: 0.05, thick: 0.36 })),
  ]);
  return kit.finish({
    update(dt, { time = 0 } = {}) {
      stream.update(time);
      smoke.update(time);
    },
  });
}
