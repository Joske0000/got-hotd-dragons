import { createKit, createRandom, walk } from '../shared/kit.js';

export function createModule(THREE, { layout, terrain, night = false, seed = 129 } = {}) {
  const kit = createKit(THREE, 'red-keep');
  const random = createRandom(seed);
  const { center, footprint } = layout.landmarks.red_keep;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);
  const [w, d] = footprint;

  const red = kit.material({ color: '#ad6a54', map: kit.blocks(24, 10) });
  const pale = kit.material({ color: '#bd8069', map: kit.blocks(3, 10) });
  const white = kit.material({ color: '#d8d0c0', map: kit.blocks(24, 10) });
  const slate = kit.material({ color: '#4d3a38', roughness: 0.8 });
  const iron = kit.material({ color: '#34302f', metalness: 0.7, roughness: 0.45 });
  const glass = kit.material({ color: '#1b1412', emissive: '#ffb45a', emissiveIntensity: night ? 1.6 : 0 });
  const banner = kit.material({ color: '#5c0f14', side: THREE.DoubleSide });
  const leaves = kit.material({ color: '#4d5a30', flatShading: true });
  const water = kit.material({ color: '#1c1512' });

  const add = (geometry, mat, x, yy, z, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x, y: y + yy, z, sx, sy, sz, ...extra });

  function windows(x, z, size, from, to, faces = 4) {
    for (let v = from; v < to; v += 7) {
      for (let f = 0; f < faces; f++) {
        const a = (f * Math.PI * 2) / faces;
        for (const o of [-size / 5, size / 5]) {
          add(kit.box, glass, x + Math.sin(a) * (size / 2 + 0.05) + Math.cos(a) * o, v, z + Math.cos(a) * (size / 2 + 0.05) - Math.sin(a) * o, 1.1, 2.6, 0.25, { ry: a, shadow: false });
        }
      }
    }
  }

  function crown(x, z, top, size, round, spikes) {
    add(round ? kit.cylinder : kit.box, pale, x, top - 3, z, size + 3, 4, size + 3);
    const r = size / 2 + 1.2;
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      let px;
      let pz;
      if (round) {
        px = Math.cos(t * Math.PI * 2) * r;
        pz = Math.sin(t * Math.PI * 2) * r;
      } else {
        const side = Math.floor(t * 4);
        const u = ((t * 4) % 1) * 2 - 1 + 0.25;
        [px, pz] = [[u * r, r], [r, -u * r], [-u * r, -r], [-r, u * r]][side];
      }
      add(kit.box, pale, x + px, top + 1, z + pz, 1.6, 2, 1.6);
      if (spikes) add(kit.cone, iron, x + px * 1.04, top + 3, z + pz * 1.04, 0.7, 3.6, 0.7, { shadow: false });
    }
  }

  // A tower: shaft with string courses, windows, battlements and an optional spire.
  function tower(x, z, size, height, { round = false, roof = 0, spikes = false, mat = red, base = 0 } = {}) {
    add(round ? kit.cylinder : kit.box, mat, x, base - 8, z, size, height - base + 8, size);
    for (let v = base + 16; v < height - 8; v += 16) add(round ? kit.cylinder : kit.box, pale, x, v, z, size + 1, 0.9, size + 1);
    windows(x, z, size, Math.max(base, 6) + 4, height - 6);
    crown(x, z, height, size, round, spikes);
    if (roof) {
      add(round ? kit.cone : kit.pyramid, slate, x, height + 1, z, size * 0.95, roof, size * 0.95);
      add(kit.cylinder, iron, x, height + roof, z, 0.4, 4, 0.4, { shadow: false });
    }
  }

  // Curtain wall.
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const gateZ = layout.landmarks.red_keep.main_gate[1];
  walk([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], 10, ({ x, z, dx, dz, length, ry }) => {
    if (Math.abs(x - x0) < 1 && Math.abs(z - gateZ) < 18) return;
    const base = terrain.getHeight(x, z) - y;
    add(kit.box, red, x, base - 14, z, length + 0.5, 24 - base + 14, 8, { ry });
    add(kit.box, pale, x, 23.4, z, length + 0.5, 1.2, 9.4, { ry });
    for (const o of [-length / 4, length / 4]) add(kit.box, pale, x + dx * o + dz * 4.2, 24.6, z + dz * o - dx * 4.2, length / 4, 2, 1, { ry });
    add(kit.box, red, x + dz * 4.8, base - 10, z - dx * 4.8, 2.4, 26 - base, 2.4, { ry });
  });

  // Seven drum towers with iron crowns.
  const drums = [[x0, z0, 50], [cx, z0, 42], [x1, z0, 48], [x1, cz, 44], [x1, z1, 55], [cx, z1, 46], [x0, z1, 52]];
  for (const [x, z, h] of drums) {
    tower(x, z, 22, h, { round: true, spikes: true });
    add(kit.cylinder, red, x, -20, z, 27, 26, 27);
  }

  // Barbican and bronze gates.
  for (const side of [-1, 1]) tower(x0, gateZ + side * 17, 15, 42, { roof: 14 });
  add(kit.box, red, x0, 16, gateZ, 12, 18, 20);
  crown(x0, gateZ, 34, 13, false, false);
  const bronze = kit.material({ color: '#72532f', metalness: 0.7, roughness: 0.4 });
  for (const side of [-1, 1]) add(kit.box, bronze, x0 - 5, 0, gateZ + side * 8, 7, 14, 1, { ry: side * 0.5 });
  for (let o = -5; o <= 5; o += 2) add(kit.box, iron, x0, 11, gateZ + o, 0.5, 5, 0.5);
  for (const side of [-1, 1]) add(kit.box, banner, x0 - 7.8, 14, gateZ + side * 17, 0.2, 20, 6);

  // Central keep with its cluster of tall towers, after the House of the Dragon silhouette.
  add(kit.box, red, cx, -4, cz, 100, 52, 70);
  add(kit.box, pale, cx, 47, cz, 104, 2, 74);
  windows(cx, cz, 90, 8, 44, 2);
  for (let o = -44; o <= 44; o += 11) {
    for (const side of [-1, 1]) {
      add(kit.box, red, cx + o, -4, cz + side * 36, 3.4, 44, 4);
      add(kit.pyramid, slate, cx + o, 40, cz + side * 36, 3.6, 6, 4.2);
      add(kit.box, glass, cx + o + 5.5, 12, cz + side * 35.2, 2.4, 8, 0.3, { shadow: false });
      add(kit.box, glass, cx + o + 5.5, 28, cz + side * 35.2, 2.4, 8, 0.3, { shadow: false });
    }
  }
  // The flat-topped great tower is kept free of spikes so a dragon can perch on it.
  tower(cx, cz, 34, 90, { base: 40 });
  tower(cx - 30, cz - 22, 20, 80, { roof: 18, base: 40 });
  tower(cx + 32, cz - 18, 18, 76, { roof: 20 });
  tower(cx + 30, cz + 24, 22, 72, { roof: 14, base: 20 });
  tower(cx - 34, cz + 20, 16, 68, { roof: 16 });
  tower(cx + 4, cz - 34, 12, 70, { roof: 16, round: true });
  tower(cx - 8, cz + 33, 11, 62, { roof: 14, round: true });
  for (const [dx, dz] of [[-17, -17], [17, -17], [17, 17], [-17, 17]]) tower(cx + dx, cz + dz, 8, 82, { round: true, roof: 12, base: 46 });

  // Tower of the Hand, White Sword Tower.
  tower(cx - 118, cz - 78, 26, 75, { round: true, roof: 17 });
  tower(cx - 118, cz - 78, 36, 24, { round: true });
  tower(cx + 140, cz + 92, 17, 52, { mat: white, roof: 16, round: true });

  // Maegor's Holdfast behind a dry moat full of spikes.
  const [mx, mz] = [cx + 105, cz - 62];
  add(kit.box, water, mx, 0.15, mz, 94, 0.2, 84, { shadow: false });
  add(kit.box, red, mx, 0, mz, 70, 30, 60);
  add(kit.box, pale, mx, 29, mz, 73, 2, 63);
  windows(mx, mz, 62, 8, 28, 4);
  for (const [dx, dz] of [[-35, -30], [35, -30], [35, 30], [-35, 30]]) tower(mx + dx, mz + dz, 13, 40, { round: true, roof: 13 });
  for (let i = 0; i < 160; i++) {
    const side = i % 4;
    const u = random.range(-1, 1);
    const off = random.range(3, 10);
    const [px, pz] = [[u * 45, 30 + off], [35 + off, u * 40], [u * 45, -30 - off], [-35 - off, u * 40]][side];
    add(kit.cone, iron, mx + px, 0.2, mz + pz, 0.8, random.range(2.5, 4.5), 0.8, { shadow: false });
  }
  add(kit.box, pale, mx - 45, 1, mz, 22, 1, 6);

  // Great Hall with a steep roof and tall windows.
  const [hx, hz] = [cx - 105, cz + 62];
  add(kit.box, red, hx, -4, hz, 80, 30, 35);
  const gable = new THREE.Shape();
  gable.moveTo(-19, 0).lineTo(19, 0).lineTo(0, 18).closePath();
  const roofGeometry = new THREE.ExtrudeGeometry(gable, { depth: 82, bevelEnabled: false }).translate(0, 0, -41).rotateY(Math.PI / 2);
  kit.mesh(roofGeometry, slate, hx, y + 26, hz);
  for (let o = -35; o <= 35; o += 10) {
    for (const side of [-1, 1]) {
      add(kit.box, glass, hx + o, 6, hz + side * 17.6, 3.6, 16, 0.3, { shadow: false });
      add(kit.box, red, hx + o + 5, -4, hz + side * 19.5, 2.4, 30, 4);
      add(kit.pyramid, pale, hx + o + 5, 26, hz + side * 19.5, 2.8, 7, 4);
    }
  }
  for (const side of [-1, 1]) tower(hx + side * 42, hz - 14, 9, 46, { round: true, roof: 13 });

  // Covered bridges, inner buildings and the garden towards the bay.
  for (const [ax, az, bx, bz, h] of [[cx - 118, cz - 78, cx - 30, cz - 22, 34], [cx + 30, cz + 24, cx + 140, cz + 92, 28], [cx + 32, cz - 18, mx, mz, 36]]) {
    const length = Math.hypot(bx - ax, bz - az);
    const ry = -Math.atan2(bz - az, bx - ax);
    add(kit.box, red, (ax + bx) / 2, h, (az + bz) / 2, length, 5, 6, { ry });
    add(kit.box, slate, (ax + bx) / 2, h + 5, (az + bz) / 2, length, 1.6, 7, { ry });
  }
  for (const [dx, dz, bw, bd, h] of [[-60, -125, 90, 26, 16], [40, -128, 70, 22, 13], [-170, 40, 24, 90, 14], [170, -5, 26, 60, 15], [-10, 122, 80, 22, 12]]) {
    add(kit.box, red, cx + dx, -2, cz + dz, bw, h + 2, bd);
    add(kit.pyramid, slate, cx + dx, h, cz + dz, bw + 3, 9, bd + 3);
    windows(cx + dx, cz + dz, Math.min(bw, bd), 4, h - 2, 4);
  }
  const bush = kit.own(new THREE.IcosahedronGeometry(1, 0));
  for (let i = 0; i < 170; i++) {
    const x = cx + random.range(20, 185);
    const z = cz + random.range(62, 135);
    if (Math.hypot(x - cx - 140, z - cz - 92) < 14 || (Math.abs(x - cx + 10) < 45 && Math.abs(z - cz - 122) < 16)) continue;
    const s = random.range(2, 4.5);
    add(bush, leaves, x, s * 0.9, z, s, s * random.range(0.9, 1.7), s);
  }

  return kit.finish({ anchors: { red_keep_top: kit.anchor(layout, 'red_keep_top') } });
}
