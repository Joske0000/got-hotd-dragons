import { createKit } from '../shared/kit.js';
import { createNear } from '../shared/near.js';
import { createTrees, TREE } from '../shared/plants.js';
import { figure, SEVEN } from './figures.js';

// Sept on Visenya's Hill, white marble and gold: heptagonal drum and dome, six chapels with domes of their own, a portico
// to the east and a round plaza with the statues of the Seven, fountains and cypresses. The last part of the file is the
// close-up layer.
export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'grand-sept');
  const { center, plaza_radius: plazaRadius } = layout.landmarks.grand_sept;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);

  // Smooth walls of marble on a base of cut blocks.
  const stone = kit.clay({ color: '#d3c6ac', roughness: 0.75 }, { size: 9, weather: 0.5 });
  const base = kit.masonry({ color: '#cfc3aa' }, { course: 1.3, weather: 0.8 });
  const trim = kit.shade(kit.material({ color: '#d8cdb6', roughness: 0.7 }), { weather: 0.5 });
  const marble = kit.shade(kit.material({ color: '#d5cab4', roughness: 0.65 }), { weather: 0.5 });
  const domes = kit.shade(kit.material({ color: '#a9b6b8', roughness: 0.42, metalness: 0.25 }), { weather: 0.7 });
  const veined = kit.shade(kit.material({ color: '#7d7268', roughness: 0.55 }), { weather: 0.4 });
  const gold = kit.material({ color: '#c9a24a', metalness: 0.85, roughness: 0.35 });
  const dark = kit.material({ color: '#2b2520' });
  const glass = kit.glow({ color: '#1f2230', emissive: '#ffc070' });
  const paving = kit.masonry({ color: '#c4b79f' }, { course: 1.8, weather: 0.8 });
  const { pane, frame } = kit.lancet();

  const carved = kit.shade(kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.65, side: THREE.DoubleSide }), { weather: 0.45 });
  const ember = kit.material({ color: '#30160a', emissive: '#ffa040', emissiveIntensity: 2.4 });
  const pool = kit.material({ color: '#4d7f86', roughness: 0.08, metalness: 0.2 });
  const spray = kit.material({ color: '#e8f4f6', transparent: true, opacity: 0.42, roughness: 0.2, depthWrite: false });
  // One jet of a fountain: over the rim of the bowl and down into the basin.
  const jet = kit.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[2.2, 3.5, 0], [2.9, 3.7, 0], [3.6, 2.9, 0], [4.1, 1.4, 0], [4.3, 0, 0]].map((v) => new THREE.Vector3(...v))), 12, 0.075, 5));

  const add = (geometry, mat, dx, dy, dz, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x: cx + dx, y: y + dy, z: cz + dz, sx, sy, sz, ...extra });
  const heptagon = kit.round(7);
  const drum = kit.round(32);
  const half = kit.own(new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2));
  const rib = kit.own(new THREE.TorusGeometry(1, 0.022, 5, 14, Math.PI / 2));

  function window(dx, dy, dz, a, width, height) {
    add(pane, glass, dx - Math.sin(a) * 0.1, dy, dz - Math.cos(a) * 0.1, width, height, 0.3, { ry: a, shadow: false });
    add(frame, trim, dx, dy, dz, width, height, 0.7, { ry: a, shadow: false });
  }
  // Fluted column with base and capital.
  const fluted = kit.own((() => {
    const g = new THREE.CylinderGeometry(0.43, 0.5, 1, 24).translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = Math.round((a / (Math.PI * 2)) * 24) % 2 ? 0.92 : 1;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  })());
  function column(dx, dy, dz, size, height) {
    add(kit.box, marble, dx, dy, dz, size * 1.5, size * 0.3, size * 1.5);
    add(kit.cylinder, marble, dx, dy + size * 0.3, dz, size * 1.25, size * 0.25, size * 1.25, { shadow: false });
    add(fluted, marble, dx, dy + size * 0.5, dz, size, height - size, size);
    add(kit.cylinder, marble, dx, dy + height - size * 0.6, dz, size * 1.25, size * 0.3, size * 1.25, { shadow: false });
    add(kit.box, marble, dx, dy + height - size * 0.35, dz, size * 1.55, size * 0.35, size * 1.55, { shadow: false });
  }

  function dome(dx, dz, base, radius, rise) {
    const spring = base + rise * 0.3 + 1;
    add(drum, stone, dx, base, dz, radius * 2, rise * 0.3, radius * 2);
    add(drum, trim, dx, base + rise * 0.3, dz, radius * 2.15, 1, radius * 2.15);
    add(drum, trim, dx, base + rise * 0.03, dz, radius * 2.08, rise * 0.03, radius * 2.08, { shadow: false });
    add(half, domes, dx, spring, dz, radius, rise * 0.62, radius);
    for (let i = 0; i < 14; i++) add(rib, radius > 15 || i % 2 ? gold : marble, dx, spring, dz, radius * 1.005, rise * 0.625, radius * 1.005, { ry: (i / 14) * Math.PI * 2, shadow: false });
    const top = base + rise * 0.92 + 1;
    // Lantern with its own little columns.
    add(kit.cylinder, dark, dx, top - 1, dz, radius * 0.22, radius * 0.34, radius * 0.22, { shadow: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add(kit.cylinder, trim, dx + Math.cos(a) * radius * 0.15, top - 1, dz + Math.sin(a) * radius * 0.15, radius * 0.04, radius * 0.34, radius * 0.04, { shadow: false });
    }
    add(kit.cylinder, trim, dx, top - 1 + radius * 0.34, dz, radius * 0.4, radius * 0.05, radius * 0.4);
    add(kit.cone, gold, dx, top - 1 + radius * 0.39, dz, radius * 0.3, radius * 0.5, radius * 0.3);
    const count = radius > 15 ? 21 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      window(dx + Math.sin(a) * radius * 0.995, base + rise * 0.08, dz + Math.cos(a) * radius * 0.995, a, radius * 0.1, rise * 0.17);
      const b = ((i + 0.5) / count) * Math.PI * 2;
      add(kit.cylinder, trim, dx + Math.sin(b) * radius * 1.02, base + rise * 0.06, dz + Math.cos(b) * radius * 1.02, radius * 0.06, rise * 0.24, radius * 0.06, { shadow: false });
    }
  }

  // ---------- Building ----------
  add(kit.round(72), paving, 0, -3, 0, plazaRadius * 2, 3.4, plazaRadius * 2);
  // Dark marble laid into the paving: rings, and seven rays that point at the statues.
  const ring = (r, w) => kit.own(new THREE.RingGeometry(r - w / 2, r + w / 2, 90).rotateX(-Math.PI / 2));
  for (const [r, w] of [[73, 1.1], [87, 1.8], [94.5, 0.7]]) add(ring(r, w), veined, 0, 0.43, 0, 1, 1, 1, { shadow: false });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.25;
    add(kit.box, veined, Math.cos(a) * 83.5, 0.36, Math.sin(a) * 83.5, 21, 0.07, i % 2 ? 0.4 : 1, { ry: -a, shadow: false });
  }
  for (let s = 0; s < 6; s++) add(kit.box, s % 2 ? stone : trim, 0, 0, 0, 134 - s * 2.4, 0.42 + s * 0.42, 104 - s * 2.4);
  add(kit.box, stone, 0, 2.5, 0, 106, 18, 56);
  add(kit.box, base, 0, 2.5, 0, 107, 2.6, 57);
  add(kit.box, trim, 0, 5.1, 0, 107.6, 0.35, 57.6, { shadow: false });
  add(heptagon, stone, 0, 2.5, 0, 66, 28, 66);
  add(heptagon, trim, 0, 24.4, 0, 67.6, 0.8, 67.6);
  add(heptagon, trim, 0, 30.5, 0, 70, 1.2, 70);
  add(heptagon, gold, 0, 31.7, 0, 68.4, 0.25, 68.4, { shadow: false });
  add(heptagon, trim, 0, 31.95, 0, 68, 0.6, 68);
  dome(0, 0, 32.5, 24, 23);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    dome(Math.cos(a) * 43, Math.sin(a) * 32, 2.5, 9, 30);
  }
  // Seven slender towers round the great drum.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const [tx, tz] = [Math.sin(a) * 33, Math.cos(a) * 33];
    add(kit.cylinder, stone, tx, 2.5, tz, 5, 43, 5);
    for (let k = 0; k < 8; k++) add(kit.cylinder, trim, tx + Math.cos(k * 0.785) * 2.45, 2.5, tz + Math.sin(k * 0.785) * 2.45, 0.42, 43, 0.42, { shadow: false });
    for (const v of [16, 31, 40, 44.6]) add(kit.cylinder, v === 40 ? gold : trim, tx, v, tz, 5.8, v === 40 ? 0.35 : 0.7, 5.8, { shadow: false });
    for (const v of [19, 26, 34]) for (const o of [-0.4, 0.4]) window(tx + Math.sin(a + o) * 2.5, v, tz + Math.cos(a + o) * 2.5, a + o, 0.9, 3.4);
    for (let k = 0; k < 6; k++) add(kit.cylinder, trim, tx + Math.cos(k * 1.047) * 1.9, 45.5, tz + Math.sin(k * 1.047) * 1.9, 0.5, 4, 0.5, { shadow: false });
    add(kit.cylinder, glass, tx, 45.5, tz, 2, 4, 2, { shadow: false });
    add(kit.cylinder, trim, tx, 49.5, tz, 5.6, 0.7, 5.6);
    add(half, domes, tx, 50.2, tz, 2.5, 3, 2.5);
    for (let k = 0; k < 8; k++) add(rib, gold, tx, 50.2, tz, 2.52, 3.02, 2.52, { ry: k * 0.785, shadow: false });
    add(kit.cone, gold, tx, 53, tz, 0.7, 3.4, 0.7, { shadow: false });
  }
  // Star with seven points, 1 from tip to centre, 1 thick.
  const star = kit.own((() => {
    const shape = new THREE.Shape();
    for (let k = 0; k < 14; k++) {
      const [a, r] = [(k / 14) * Math.PI * 2, k % 2 ? 0.46 : 1];
      shape[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  })());
  for (let u = -48; u <= 48; u += 8) {
    for (const side of [-1, 1]) {
      const a = side > 0 ? 0 : Math.PI;
      window(u, 6.4, side * 28, a, 2.8, 9.6);
      add(kit.box, trim, u, 5.9, side * 28.3, 4.2, 0.5, 1, { shadow: false });
      add(star, gold, u, 18.4, side * 28.04, 0.7, 0.7, 0.18, { ry: a, shadow: false });
      if (u < 48) column(u + 4, 2.5, side * 29.2, 1.5, 18);
    }
  }
  add(kit.box, trim, 0, 20.5, 0, 111, 1.6, 62);
  add(kit.box, gold, 0, 22.1, 0, 109, 0.18, 60, { shadow: false });
  add(kit.box, trim, 0, 22.28, 0, 108, 0.45, 59);
  // Balustrade on the roof with a finial over every column.
  for (const side of [-1, 1]) {
    for (let u = -54; u <= 54; u += 1.35) add(kit.cylinder, trim, u, 22.7, side * 29.2, 0.42, 1.35, 0.42, { shadow: false });
    add(kit.box, trim, 0, 24.05, side * 29.2, 109.4, 0.4, 0.9, { shadow: false });
    for (let u = -52; u <= 52; u += 8) {
      add(kit.box, trim, u, 22.7, side * 29.2, 1.2, 1.9, 1.2);
      add(kit.cone, trim, u, 24.6, side * 29.2, 0.9, 1.9, 0.9, { shadow: false });
      add(half, gold, u, 26.2, side * 29.2, 0.3, 0.4, 0.3, { shadow: false });
    }
  }
  const lift = (side, u, v) => [side * 53.3, u, v];
  for (const side of [-1, 1]) for (const v of [-22, -16, 16, 22]) {
    window(lift(side, 0, v)[0], 6.4, v, (side * Math.PI) / 2, 2.8, 9.6);
    add(kit.box, trim, side * 53.5, 2.5, v + Math.sign(v) * 3, 1, 18, 1.3, { shadow: false });
  }

  // Entrance portico facing the Street of the Sisters (east).
  for (let z = -18; z <= 18; z += 6) for (const x of [61, 55.5]) column(x, 2.5, z, 2.1, 14.5);
  add(kit.box, trim, 58.4, 17, 0, 11.4, 1.1, 42);
  add(kit.box, stone, 58.4, 18.1, 0, 10.6, 1.7, 41.2);
  add(kit.box, trim, 58.4, 19.8, 0, 12, 0.7, 43);
  for (let z = -20; z <= 20; z += 2) add(kit.box, trim, 63.9, 19.3, z, 0.7, 0.5, 0.9, { shadow: false });
  for (let z = -15; z <= 15; z += 6) add(star, gold, 63.7, 18.95, z, 0.6, 0.6, 0.12, { ry: Math.PI / 2, shadow: false });
  kit.add(kit.prism, stone, { x: cx + 58, y: y + 20.5, z: cz, sx: 11, sy: 8.4, sz: 41 });
  kit.gable(domes, { x: cx + 58.3, y: y + 20.3, z: cz, w: 12.4, d: 43.6, rise: 9.1, thick: 0.55 });
  add(star, gold, 63.45, 23.9, 0, 2.7, 2.7, 0.3, { ry: Math.PI / 2, shadow: false });
  for (const side of [-1, 1]) for (const [v, h] of [[6.4, 2.3], [10.6, 1.4]]) add(star, gold, 63.45, 20.9 + h * 0.6, side * v, h * 0.42, h * 0.42, 0.2, { ry: Math.PI / 2, shadow: false });
  add(star, gold, 64, 31.4, 0, 1.9, 1.9, 0.4, { ry: Math.PI / 2 });
  // Doors of bronze in panels, in a frame of dark marble.
  add(kit.box, veined, 53.4, 2.5, 0, 0.8, 13, 11.4, { shadow: false });
  add(kit.box, dark, 53.7, 2.5, 0, 0.5, 11.6, 9.2, { shadow: false });
  for (const side of [-1, 1]) {
    add(kit.box, gold, 53.9, 2.5, side * 2.15, 0.3, 11.2, 4, { shadow: false });
    for (let r = 0; r < 4; r++) for (const o of [-0.95, 0.95]) add(kit.box, dark, 54.02, 3.3 + r * 2.65, side * 2.15 + o, 0.12, 2.1, 1.4, { shadow: false });
    for (let r = 0; r < 4; r++) for (const o of [-0.95, 0.95]) add(star, gold, 54.02, 4.35 + r * 2.65, side * 2.15 + o, 0.42, 0.42, 0.14, { ry: Math.PI / 2, shadow: false });
  }
  for (let s = 0; s < 8; s++) add(kit.box, s % 2 ? stone : trim, 66 + s * 1.1, 0.3, 0, 1.1, 2.2 - s * 0.27, 44);
  for (const side of [-1, 1]) {
    add(kit.box, base, 70, 0.3, side * 23.4, 10, 3, 2.8);
    add(kit.box, trim, 70, 3.3, side * 23.4, 10.6, 0.4, 3.3);
    add(kit.cylinder, trim, 73.5, 3.7, side * 23.4, 0.9, 1.5, 0.9);
    add(kit.cylinder, veined, 73.5, 5.2, side * 23.4, 2.6, 0.7, 2.6);
    add(half, ember, 73.5, 5.8, side * 23.4, 1.1, 0.35, 1.1, { shadow: false });
  }

  // ---------- Fountains on both sides of the way in ----------
  for (const side of [-1, 1]) {
    const [x, z] = [80, side * 38];
    add(kit.round(28), trim, x, 0.3, z, 13, 1.1, 13);
    add(kit.round(28), pool, x, 1.05, z, 11.8, 0.38, 11.8, { shadow: false });
    add(kit.cylinder, marble, x, 0.8, z, 1.4, 3.6, 1.4);
    add(half, marble, x, 5, z, 2.6, -1.3, 2.6);
    add(kit.round(24), pool, x, 4.86, z, 4.7, 0.2, 4.7, { shadow: false });
    add(kit.cylinder, marble, x, 5, z, 0.6, 1.7, 0.6);
    add(star, gold, x, 7.6, z - 0.15, 0.9, 0.9, 0.3);
    for (let k = 0; k < 14; k++) add(jet, spray, x, 1.4, z, 1, 1, 1, { ry: k * 0.449, shadow: false });
  }

  // ---------- Statues of the Seven, looking at the building ----------
  const statues = [];
  SEVEN.forEach((who, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const [x, z] = [Math.cos(a) * 80, Math.sin(a) * 80];
    const ry = Math.atan2(-Math.cos(a), -Math.sin(a));
    add(kit.box, trim, x, 0.3, z, 6, 0.5, 6, { ry });
    add(kit.box, trim, x, 0.8, z, 5.2, 0.5, 5.2, { ry });
    add(kit.box, stone, x, 1.3, z, 4.2, 3.2, 4.2, { ry });
    add(kit.box, trim, x, 4.5, z, 5, 0.6, 5, { ry });
    add(star, gold, x + Math.sin(ry) * 2.1, 2.95, z + Math.cos(ry) * 2.1, 0.85, 0.85, 0.1, { ry, shadow: false });
    add(figure(THREE, kit, who), carved, x, 5.1, z, 4.3, 4.3, 4.3, { ry });
    statues.push([x, z, ry]);
  });

  // Balustrade round the plaza, open to the streets east and west.
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.14) continue;
    const at = [Math.cos(a) * (plazaRadius - 2), Math.sin(a) * (plazaRadius - 2)];
    const ry = Math.PI / 2 - a;
    add(kit.box, marble, at[0], 0.3, at[1], 6.9, 0.35, 0.9, { ry });
    add(kit.box, marble, at[0], 1.5, at[1], 6.9, 0.25, 0.9, { ry });
    if (i % 3 === 0) add(kit.box, marble, at[0], 0.3, at[1], 1.2, 1.9, 1.2, { ry });
    for (let k = -2; k <= 2; k++) add(kit.cylinder, marble, at[0] - Math.sin(a) * k * 1.3, 0.6, at[1] + Math.cos(a) * k * 1.3, 0.34, 0.95, 0.34, { shadow: false });
  }

  // ---------- Close-up layer: paving slabs, stairs, planters, candles, loose stones ----------
  const plain = kit.material({ color: 0xffffff });
  const near = createNear(THREE, kit, {
    quality,
    radius: 130,
    seed,
    pools: {
      stone: { geometry: kit.box, material: kit.masonry({ color: 0xffffff }, { course: 1.2, weather: 0.6 }), capacity: 3000, shadow: true },
      drum: { geometry: kit.cylinder, material: plain, capacity: 700 },
      flame: { geometry: kit.cone, material: kit.material({ color: '#30160a', emissive: '#ffa040', emissiveIntensity: 2.4 }), capacity: 300 },
    },
  });
  const tones = ['#efe6d2', '#ddd1b8', '#cfc2a6', '#e6dbc4'];
  for (let u = -52; u < 56; u += 12) {
    for (const side of [-1, 1]) {
      near.add(cx + u, y + 12, cz + side * 29, (put, r) => {
        for (let k = 0; k < 12; k++) put('stone', { x: cx + u - 5.5 + k, y: y + 19.6, z: cz + side * 30.4, sx: 0.5, sy: 0.9, sz: 0.9, color: tones[0] });
      });
    }
  }
  for (const [x, z, ry] of statues) {
    near.add(cx + x, y + 6, cz + z, (put, r) => {
      const [fx, fz] = [Math.sin(ry), Math.cos(ry)];
      for (let k = 0; k < 16; k++) {
        const side = r.range(-2.6, 2.6);
        const front = r.range(3, 4.4);
        const tall = r.range(0.2, 0.7);
        const at = { x: cx + x + fz * side + fx * front, z: cz + z - fx * side + fz * front };
        put('drum', { ...at, y: y + 0.4, sx: 0.16, sy: tall, sz: 0.16, color: '#efe4c8' });
        put('flame', { ...at, y: y + 0.4 + tall, sx: 0.09, sy: 0.24, sz: 0.09 });
      }
    });
  }
  // Cypresses in tubs of stone round the plaza.
  const trees = [];
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.2) continue;
    const [x, z] = [Math.cos(a) * 91, Math.sin(a) * 91];
    add(kit.box, trim, x, 0.3, z, 3, 1, 3, { ry: -a });
    add(kit.box, dark, x, 1.25, z, 2.5, 0.1, 2.5, { ry: -a, shadow: false });
    trees.push({ x: cx + x, y: y + 1.2, z: cz + z, kind: TREE.cypress, size: 0.62 + 0.1 * Math.sin(i * 5), ry: i, tint: 0.95 + 0.1 * Math.sin(i * 3), snow: 0 });
  }
  const forest = createTrees(THREE, kit, trees, { terrain, quality });

  return kit.finish({
    update(dt, { camera, time = 0 } = {}) {
      near.update(camera);
      if (camera) forest.update(camera, time);
    },
  });
}
