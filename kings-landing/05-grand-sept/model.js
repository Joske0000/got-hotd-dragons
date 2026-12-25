import { createKit } from '../shared/kit.js';
import { createNear } from '../shared/near.js';

// Sept on Visenya's Hill: heptagonal drum and dome, six chapels with domes of their own, a portico to the
// east and a round plaza with statues. The last part of the file is the close-up layer.
export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'grand-sept');
  const { center, plaza_radius: plazaRadius } = layout.landmarks.grand_sept;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);

  const stone = kit.masonry({ color: '#e0d5bd' }, { course: 0.9, weather: 0.9 });
  const trim = kit.masonry({ color: '#efe6d2' }, { course: 1.4, weather: 0.6 });
  const marble = kit.shade(kit.material({ color: '#e6dcc8', roughness: 0.75 }), { weather: 0.6 });
  const roof = kit.roofing({ color: '#a88464', roughness: 0.7 }, { size: 7 });
  const domes = kit.shade(kit.material({ color: '#b9b3a4', roughness: 0.6 }), { weather: 1 });
  const gold = kit.material({ color: '#c9a24a', metalness: 0.85, roughness: 0.35 });
  const dark = kit.material({ color: '#2b2520' });
  const glass = kit.glow({ color: '#1f2230', emissive: '#ffc070' });
  const paving = kit.masonry({ color: '#c4b79f' }, { course: 1.8, weather: 0.8 });
  const { pane, frame } = kit.lancet();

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
    for (let i = 0; i < 14; i++) add(rib, marble, dx, spring, dz, radius * 1.005, rise * 0.625, radius * 1.005, { ry: (i / 14) * Math.PI * 2, shadow: false });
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
  for (let s = 0; s < 4; s++) add(kit.box, trim, 0, 0, 0, 132 - s * 2, 0.7 + s * 0.62, 102 - s * 2);
  add(kit.box, stone, 0, 2.5, 0, 106, 18, 56);
  add(heptagon, stone, 0, 2.5, 0, 66, 28, 66);
  add(heptagon, trim, 0, 30.5, 0, 70, 1.2, 70);
  add(heptagon, trim, 0, 31.7, 0, 68, 0.8, 68);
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
    for (const v of [16, 31, 40]) add(kit.cylinder, trim, tx, v, tz, 5.8, 0.7, 5.8, { shadow: false });
    for (let k = 0; k < 6; k++) add(kit.cylinder, trim, tx + Math.cos(k * 1.047) * 1.9, 45.5, tz + Math.sin(k * 1.047) * 1.9, 0.5, 4, 0.5, { shadow: false });
    add(kit.cylinder, dark, tx, 45.5, tz, 2.4, 4, 2.4, { shadow: false });
    add(kit.cylinder, trim, tx, 49.5, tz, 5.6, 0.7, 5.6);
    add(half, domes, tx, 50.2, tz, 2.5, 3, 2.5);
    add(kit.cone, gold, tx, 53, tz, 0.7, 3.4, 0.7, { shadow: false });
  }
  for (let u = -48; u <= 48; u += 8) {
    for (const side of [-1, 1]) {
      window(u, 5.5, side * 28, side > 0 ? 0 : Math.PI, 2.6, 10.5);
      if (u < 48) column(u + 4, 2.5, side * 29.2, 1.5, 18);
    }
  }
  add(kit.box, trim, 0, 20.5, 0, 111, 1.6, 62);
  add(kit.box, trim, 0, 22.1, 0, 108, 0.6, 59);
  for (const side of [-1, 1]) for (let u = -54; u <= 54; u += 2.4) add(kit.box, trim, u, 22.7, side * 29.8, 0.7, 1.5, 0.7, { shadow: false });
  for (const side of [-1, 1]) add(kit.box, trim, 0, 24.2, side * 29.8, 110, 0.4, 1.1, { shadow: false });

  // Entrance portico facing the Street of the Sisters (east).
  for (let z = -18; z <= 18; z += 6) for (const x of [60, 55.5]) column(x, 2.5, z, 2.1, 14);
  add(kit.box, trim, 58, 16.5, 0, 10, 2.5, 42);
  kit.add(kit.prism, stone, { x: cx + 58, y: y + 19, z: cz, sx: 9, sy: 8, sz: 42 });
  kit.gable(roof, { x: cx + 58, y: y + 18.8, z: cz, w: 11, d: 45, rise: 8.8, thick: 0.5 });
  add(kit.box, dark, 53.2, 2.5, 0, 0.5, 11, 9, { shadow: false });
  for (const side of [-1, 1]) add(kit.box, gold, 53.6, 2.5, side * 2.1, 0.3, 10, 3.8, { shadow: false });
  for (let s = 0; s < 8; s++) add(kit.box, trim, 66 + s * 1.1, 0.3, 0, 1.1, 2.2 - s * 0.27, 44);

  // ---------- Statues of the Seven: a robed figure, each with its own bearing ----------
  const robe = kit.own(new THREE.LatheGeometry([[0, 0], [1.5, 0], [1.35, 1.2], [1.05, 3.4], [0.8, 4.6], [0.95, 5.6], [1.05, 6.2], [0.5, 6.9], [0.32, 7.1]].map(([a, b]) => new THREE.Vector2(a, b)), 16));
  {
    const p = robe.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // Folds, deeper towards the hem; flatter front to back.
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.09 * Math.cos(a * 8) * Math.max(0, 1 - p.getY(i) / 6);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k * 0.78);
    }
    robe.computeVertexNormals();
  }
  const ball = kit.own(new THREE.SphereGeometry(0.5, 14, 10));
  const statues = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const [x, z] = [Math.cos(a) * 80, Math.sin(a) * 80];
    // Facing the building.
    const ry = Math.atan2(-Math.cos(a), -Math.sin(a));
    const [fx, fz] = [Math.sin(ry), Math.cos(ry)];
    const at = (side, up, front) => [x + fz * side + fx * front, up, z - fx * side + fz * front];
    add(kit.box, trim, x, 0.3, z, 5.6, 0.8, 5.6, { ry });
    add(kit.box, stone, x, 1.1, z, 4.4, 3.4, 4.4, { ry });
    add(kit.box, trim, x, 4.5, z, 5.2, 0.8, 5.2, { ry });
    add(robe, marble, x, 5.3, z, 1, 1, 1, { ry });
    add(ball, marble, ...at(0, 12.9, 0.05), 1.05, 1.35, 1.1, { ry });
    add(ball, marble, ...at(0, 13.1, -0.18), 1.4, 1.6, 1.3, { ry });
    for (const side of [-1, 1]) {
      add(kit.cylinder, marble, ...at(side * 1.0, 11.7, 0), 0.62, 2.3, 0.62, { ry, rx: Math.PI - 0.5, rz: 0, shadow: false });
      add(kit.cylinder, marble, ...at(side * 1.0, 9.8, -1.0 + 2), 0.5, 1.5, 0.5, { ry, rx: 0.3, rz: side * 0.75, shadow: false });
    }
    const [hx, , hz] = at(0, 0, 1.45);
    if (i % 3 === 0) add(kit.box, stone, hx, 5.4, hz, 0.35, 5.4, 0.16, { ry });
    else if (i % 3 === 1) add(kit.cylinder, marble, hx, 5.3, hz, 0.22, 8.4, 0.22, { ry });
    else add(ball, marble, hx, 10.4, hz, 0.9, 0.9, 0.9, { ry });
    statues.push([x, z, ry]);
  }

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
      leaf: { geometry: kit.own(new THREE.IcosahedronGeometry(0.5, 1)), material: kit.material({ color: 0xffffff, flatShading: true }), capacity: 260, shadow: true },
      flame: { geometry: kit.cone, material: kit.material({ color: '#30160a', emissive: '#ffa040', emissiveIntensity: 2.4 }), capacity: 300 },
    },
  });
  const tones = ['#efe6d2', '#ddd1b8', '#cfc2a6', '#e6dbc4'];
  for (let u = -52; u < 56; u += 12) {
    for (const side of [-1, 1]) {
      near.add(cx + u, y + 12, cz + side * 29, (put, r) => {
        for (let k = 0; k < 12; k++) put('stone', { x: cx + u - 5.5 + k, y: y + 19.6, z: cz + side * 30.4, sx: 0.5, sy: 0.9, sz: 0.9, color: tones[0] });
        for (let k = 0; k < 16; k++) put('stone', { x: cx + u + r.range(-5, 5), y: Math.round((y + r.range(3.5, 18)) / 0.9) * 0.9 + 0.03, z: cz + side * 28, sx: r.range(1, 2), sy: 0.84, sz: r.range(0.12, 0.3), color: r.pick(tones) });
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
      put('stone', { x: cx + x + fx * 2.25, y: y + 2, z: cz + z + fz * 2.25, sx: 2.6, sy: 1.5, sz: 0.2, ry, color: '#8f866f' });
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const [x, z] = [cx + Math.cos(a) * 91, cz + Math.sin(a) * 91];
    if (Math.abs(Math.sin(a)) < 0.2) continue;
    near.add(x, y, z, (put, r) => {
      put('stone', { x, y: y + 0.3, z, sx: 5, sy: 1, sz: 5, ry: -a, color: tones[1] });
      for (let k = 0; k < 16; k++) {
        const s = r.range(1.2, 2.6);
        put('leaf', { x: x + r.range(-1.7, 1.7), y: y + 1.3 + r.range(0.2, 2.4), z: z + r.range(-1.7, 1.7), sx: s, sy: s * 0.8, sz: s, ry: r() * 6, color: r.pick(['#5f6f38', '#76844a', '#4f6032']) });
      }
    });
  }

  return kit.finish({
    update(dt, { camera } = {}) {
      near.update(camera);
    },
  });
}
