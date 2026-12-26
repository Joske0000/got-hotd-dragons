// The mountain behind Cinderhold: a lake of fire in its crater with small cones that throw lava, the strands that wind
// from a breach in the rim down to the sea, glowing cracks, boulders and spires, the plume above and steam below.
import { createKit } from '../../../kings-landing/shared/kit.js';
import { createFountains, createLava, createSmoke } from './effects.js';
import { createShapes, dice } from './shapes.js';

export function createModule(THREE, { layout, terrain, quality = 'medium' } = {}) {
  const kit = createKit(THREE, 'cinderhold-volcano');
  const { lava } = layout;
  const { stream } = terrain;
  const { strands } = stream;
  const ground = terrain.getHeight;
  const rich = { low: 0.3, medium: 0.6, high: 1, extreme: 1.5 }[quality] ?? 0.6;

  // ---------- Lava ----------
  const WIDTH = 30; // every ribbon has this width in its uv, whatever it measures
  const [position, uv, drop, index] = [[], [], [], []];
  const push = (x, y, z, u, v, steep = 0) => {
    position.push(x, y, z);
    uv.push(u, v);
    drop.push(steep);
  };
  /** `line`: [x, z, metres, y, width, steepness]. */
  function ribbon(line, across, offset = 0) {
    for (let i = 0; i < line.length; i++) {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const [x, z, run, y, w, steep] = line[i];
      const first = position.length / 3;
      for (let k = 0; k <= across; k++) {
        const u = k / across - 0.5;
        push(x + dz * u * (w + 5), y + 0.7 * (1 - 4 * u * u), z - dx * u * (w + 5), u * WIDTH, run + offset, steep);
      }
      if (i) for (let k = 0; k < across; k++) {
        const [p, q] = [first - across - 1 + k, first + k];
        index.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  }
  strands.forEach(({ line }, n) => ribbon(line, 8, n * 730));

  // Cracks in the crust beside the strands, where the glow shows through.
  let seed = 1;
  const random = () => dice(seed++, 3, 7);
  const cracks = Math.round(110 * rich);
  for (let n = 0; n < cracks; n++) {
    const { line } = strands[n % 5 === 4 ? 1 + (n % 3) : 0];
    const from = line[Math.floor((0.12 + 0.86 * random()) * (line.length - 1))];
    const next = line[line.indexOf(from) + 1] ?? line[line.indexOf(from) - 1];
    let way = Math.atan2(next[0] - from[0], next[1] - from[1]) + (random() < 0.5 ? 1 : -1) * (0.5 + random() * 0.9);
    let [x, z] = [from[0] + Math.sin(way) * (from[4] / 2 + 12), from[1] + Math.cos(way) * (from[4] / 2 + 12)];
    const count = 7 + Math.floor(random() * 12);
    const wide = 1.2 + 2.4 * random();
    const crack = [];
    for (let i = 0; i < count; i++) {
      crack.push([x, z, i * 5, ground(x, z) - 0.35, wide * (1 - i / count) - 4, 0]);
      way += (random() - 0.5) * 1.1;
      x += Math.sin(way) * 5;
      z += Math.cos(way) * 5;
    }
    if (crack.every(([a, b]) => ground(a, b) > 1 && stream.at(a, b).d > 3)) ribbon(crack, 2, n * 97);
  }
  const flow = new THREE.BufferGeometry();
  flow.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  flow.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  flow.setAttribute('drop', new THREE.Float32BufferAttribute(drop, 1));
  flow.setIndex(index);
  const river = createLava(THREE, kit, flow, WIDTH);

  // The lake: a flat sheet; its shore is where the ground of the crater rises out of it.
  const [cx, cz] = lava.crater;
  const [rx, rz] = lava.reach;
  const { level } = lava;
  const sheet = new THREE.PlaneGeometry(rx * 1.7, rz * 1.86, 26, 56).rotateX(-Math.PI / 2).translate(cx, level + 0.4, cz);
  const at = sheet.attributes.position;
  const keep = [];
  const wet = Array.from({ length: at.count }, (_, i) => ground(at.getX(i), at.getZ(i)) < level + 1 && Math.hypot((at.getX(i) - cx) / rx, (at.getZ(i) - cz) / rz) < 1);
  // Pieces without a single corner in the lake are left out.
  for (let i = 0; i < sheet.index.count; i += 3) {
    const three = [0, 1, 2].map((k) => sheet.index.getX(i + k));
    if (three.some((k) => wet[k])) keep.push(...three);
  }
  sheet.setIndex(keep);
  for (let i = 0; i < at.count; i++) sheet.attributes.uv.setXY(i, at.getX(i), at.getZ(i));
  sheet.setAttribute('drop', new THREE.Float32BufferAttribute(new Array(at.count).fill(0), 1));
  const lake = createLava(THREE, kit, sheet, 1, { lake: true });

  // ---------- Rock ----------
  const { taper } = createShapes(THREE, kit);
  const boulder = (() => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 0.72 + 0.42 * dice(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50));
      p.setXYZ(i, x * k, y * k * 0.8, z * k);
    }
    g.computeVertexNormals();
    return kit.own(g);
  })();
  const stone = kit.material({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const tint = new THREE.Color();
  function scatter(geometry, list) {
    const mesh = new THREE.InstancedMesh(geometry, stone, list.length);
    list.forEach(({ x, y, z, size, tilt, turn, tone }, i) => {
      m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(tilt[0], turn, tilt[1])), new THREE.Vector3(...size));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, tint.set(tone).multiplyScalar(0.7 + 0.6 * dice(i, 5)));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    kit.group.add(mesh);
  }
  const rocks = [];
  // Along the banks, thrown out of the bed; big ones are rare.
  for (let n = 0; n < 1500 * rich; n++) {
    const { line } = strands[n % 4 === 3 ? 1 + (n % 3) : 0];
    const p = line[Math.floor(random() * line.length)];
    const a = random() * 6.283;
    const r = p[4] / 2 + 5 + 70 * random() ** 2;
    const [x, z] = [p[0] + Math.sin(a) * r, p[1] + Math.cos(a) * r];
    const y = ground(x, z);
    if (stream.at(x, z).d < 3 || y < 1) continue;
    const s = 0.5 + 3.6 * random() ** 4;
    rocks.push({ x, y: y + s * 0.2, z, size: [s * (0.8 + 0.5 * random()), s, s * (0.8 + 0.5 * random())], tilt: [random() * 0.8, random() * 0.8], turn: a, tone: random() < 0.12 ? '#6a4334' : '#3a363a' });
  }
  const spires = [];
  for (let n = 0; n < 1300 * rich; n++) {
    const [a, r] = [random() * 6.283, Math.sqrt(random())];
    const [x, z] = [cx + Math.sin(a) * r * rx * 0.94, cz + Math.cos(a) * r * rz * 0.95];
    const y = ground(x, z);
    if (y < level + 1.5 || y > level + 260) continue;
    if (n % 3) {
      const s = 0.8 + 6 * random() ** 4;
      rocks.push({ x, y: y + s * 0.2, z, size: [s, s, s * 1.2], tilt: [random(), random()], turn: a, tone: random() < 0.25 ? '#6e4a34' : '#48434a' });
      continue;
    }
    // Groups of columns where a bench has broken off.
    for (let k = 0; k < 6; k++) {
      const [px, pz] = [x + ((k % 3) - 1) * 4.6 + (k > 2 ? 2.3 : 0), z + (k > 2 ? 4 : 0)];
      const tall = 7 + 20 * random() ** 1.6;
      spires.push({ x: px, y: ground(px, pz) - 4, z: pz, size: [5.2, tall, 5.2], tilt: [0.05 * (random() - 0.5), 0.05 * (random() - 0.5)], turn: 0, tone: '#4b464c' });
    }
  }
  scatter(boulder, rocks);
  scatter(taper, spires);

  // ---------- Fire and smoke ----------
  const cones = lava.cones.map(([x, z, , tall]) => [x, level + tall - 3, z]);
  const fountains = createFountains(THREE, kit, [
    { at: cones[0], up: 34, spread: 9, count: Math.round(420 * rich), size: 0.95, pulse: 11 },
    { at: cones[1], up: 25, spread: 7, count: Math.round(260 * rich), size: 0.8, pulse: 7 },
    { at: cones[2], up: 17, spread: 5, count: Math.round(90 * rich), size: 0.65, pulse: 5 },
    { at: [cx - 45, level, cz + 40], up: 11, spread: 8, count: Math.round(80 * rich), size: 1.1, pulse: 6 },
    { at: [cx + 50, level, cz - 60], up: 9, spread: 7, count: Math.round(70 * rich), size: 1.1, pulse: 8 },
  ]);
  const mouth = (n) => strands[n].line.at(-1);
  const vents = [0.2, 0.33, 0.45, 0.56, 0.68, 0.79, 0.9].map((t, i) => {
    const p = strands[0].line[Math.floor(t * (strands[0].line.length - 1))];
    const a = i * 2.4;
    return [p[0] + Math.sin(a) * 60, p[1] + Math.cos(a) * 60];
  });
  const steam = (n, spread) => {
    const [x, z] = mouth(n);
    return [
      { at: [x, 0, z], spread, rise: 210, drift: [150, 70], size: [34, 190], life: 24, count: 46, shade: 1.05, glow: 0.14, thick: 0.5 },
      { at: [x + 60, 2, z - 10], spread: spread * 1.3, rise: 120, drift: [110, 50], size: [22, 120], life: 19, count: 22, shade: 0.95, glow: 0.12, thick: 0.34 },
    ];
  };
  // Where it falls it smokes more than elsewhere.
  const falls = strands[0].line.filter((p, i, all) => p[5] > 0.5 && !(all[i - 1]?.[5] > 0.5)).slice(0, 12);
  const smoke = createSmoke(THREE, kit, [
    { at: [cx, level + 60, cz], spread: 110, rise: 1200, drift: [1900, 900], size: [170, 950], life: 150, count: 90, shade: 0.42, glow: 0.9, thick: 0.62 },
    ...cones.slice(0, 3).map(([x, y, z]) => ({ at: [x, y + 6, z], spread: 5, rise: 240, drift: [150, 70], size: [14, 130], life: 26, count: 22, shade: 0.5, glow: 1, thick: 0.4 })),
    ...steam(0, 45),
    ...steam(2, 26),
    ...falls.map(([x, z, , y]) => ({ at: [x, y, z], spread: 12, rise: 80, drift: [60, 28], size: [12, 64], life: 13, count: 9, shade: 0.7, glow: 0.8, thick: 0.26 })),
    ...vents.map(([x, z]) => ({ at: [x, ground(x, z), z], spread: 7, rise: 95, drift: [60, 28], size: [8, 60], life: 15, count: 14, shade: 0.95, glow: 0.05, thick: 0.36 })),
  ]);
  return kit.finish({
    update(dt, { time = 0 } = {}) {
      for (const part of [river, lake, fountains, smoke]) part.update(time);
    },
  });
}
