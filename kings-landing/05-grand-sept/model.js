import { createKit } from '../shared/kit.js';

export function createModule(THREE, { layout, terrain } = {}) {
  const kit = createKit(THREE, 'grand-sept');
  const { center, plaza_radius: plazaRadius } = layout.landmarks.grand_sept;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);

  const stone = kit.material({ color: '#d9ccb2', map: kit.blocks(18, 16) });
  const trim = kit.material({ color: '#e6dcc6', map: kit.blocks(2, 8) });
  const roof = kit.material({ color: '#8a6a52', map: kit.blocks(12, 24), roughness: 0.7 });
  const gold = kit.material({ color: '#c9a24a', metalness: 0.85, roughness: 0.35 });
  const dark = kit.material({ color: '#2b2520' });
  const paving = kit.material({ color: '#b9ac94', map: kit.blocks(40, 40) });

  const add = (geometry, mat, dx, dy, dz, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x: cx + dx, y: y + dy, z: cz + dz, sx, sy, sz, ...extra });
  const heptagon = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 7).translate(0, 0.5, 0));
  const half = kit.own(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2));

  function dome(dx, dz, base, radius, rise) {
    add(kit.cylinder, stone, dx, base, dz, radius * 2, rise * 0.3, radius * 2);
    add(kit.cylinder, trim, dx, base + rise * 0.3, dz, radius * 2.15, 1, radius * 2.15);
    add(half, roof, dx, base + rise * 0.3 + 1, dz, radius, rise * 0.62, radius);
    const top = base + rise * 0.92 + 1;
    add(kit.cylinder, trim, dx, top - 1, dz, radius * 0.3, radius * 0.3, radius * 0.3);
    add(kit.cone, gold, dx, top - 1 + radius * 0.3, dz, radius * 0.2, radius * 0.55, radius * 0.2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      add(kit.box, dark, dx + Math.cos(a) * radius, base + rise * 0.08, dz + Math.sin(a) * radius, radius * 0.14, rise * 0.17, 0.3, { ry: Math.PI / 2 - a, shadow: false });
    }
  }

  add(kit.cylinder, paving, 0, -3, 0, plazaRadius * 2, 3.4, plazaRadius * 2);
  add(kit.box, trim, 0, 0, 0, 126, 2.5, 96);
  add(kit.box, stone, 0, 2.5, 0, 106, 18, 56);
  add(heptagon, stone, 0, 2.5, 0, 66, 28, 66);
  add(heptagon, trim, 0, 30.5, 0, 70, 2, 70);
  dome(0, 0, 32.5, 24, 23);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    dome(Math.cos(a) * 43, Math.sin(a) * 32, 2.5, 9, 30);
  }
  for (let u = -48; u <= 48; u += 8) {
    for (const side of [-1, 1]) {
      add(kit.box, dark, u, 6, side * 28.1, 2.6, 10, 0.3, { shadow: false });
      add(kit.box, trim, u + 4, 2.5, side * 28.6, 1.6, 19.5, 1.6);
    }
  }
  add(kit.box, trim, 0, 20.5, 0, 110, 1.6, 60);

  // Entrance portico facing the Street of the Sisters (east).
  for (let z = -18; z <= 18; z += 6) add(kit.cylinder, trim, 60, 2.5, z, 2.2, 14, 2.2);
  add(kit.box, trim, 58, 16.5, 0, 10, 2.5, 42);
  add(kit.pyramid, roof, 58, 19, 0, 11, 8, 44);
  add(kit.box, dark, 53.2, 2.5, 0, 0.5, 11, 9, { shadow: false });
  for (let s = 0; s < 4; s++) add(kit.box, trim, 66 + s * 2.2, 0.3, 0, 2.2, 2 - s * 0.5, 44);

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const x = Math.cos(a) * 80;
    const z = Math.sin(a) * 80;
    add(kit.box, trim, x, 0.3, z, 4.5, 5, 4.5);
    add(kit.cone, stone, x, 5.3, z, 3, 7, 3);
    add(kit.cylinder, stone, x, 11.3, z, 1.4, 1.8, 1.4);
  }
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.14) continue;
    add(kit.box, trim, Math.cos(a) * (plazaRadius - 2), 0.3, Math.sin(a) * (plazaRadius - 2), 4.5, 1.4, 1, { ry: Math.PI / 2 - a });
  }

  return kit.finish();
}
