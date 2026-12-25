import { createKit, createRandom } from '../shared/kit.js';

// The Dragonpit of House of the Dragon: a square stone base with deep colonnaded loggias, corner
// pavilions and a three-tier rounded dome. Hollow: sand arena, 40 undervaults, stands, royal balcony.
export function createModule(THREE, { layout, terrain, cutaway = false, seed = 129 } = {}) {
  const kit = createKit(THREE, 'dragonpit');
  const random = createRandom(seed);
  const { center, footprint } = layout.landmarks.dragonpit;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);
  const half = footprint[0] / 2;
  const H = 55;

  // ---------- Textures ----------
  // Weathered ashlar: blocks of uneven tone, dark joints and rain streaks.
  const ashlar = (rows, columns, streaks) =>
    kit.texture(512, 512, (ctx, w, h) => {
      const r = createRandom(rows * 131 + columns);
      ctx.fillStyle = '#8b857a';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < rows; row++) {
        for (let col = -1; col < columns; col++) {
          const v = Math.floor(r.range(196, 248));
          ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
          ctx.fillRect((col + (row % 2) / 2) * (w / columns) + 1, row * (h / rows) + 1, w / columns - 2, h / rows - 2);
        }
      }
      for (let i = 0; i < 3500; i++) {
        ctx.fillStyle = `rgba(60,52,42,${r.range(0.04, 0.18)})`;
        ctx.fillRect(r() * w, r() * h, r.range(1, 5), r.range(1, 4));
      }
      for (let i = 0; i < streaks; i++) {
        const x = r() * w;
        const top = r() * h;
        const length = r.range(30, 180);
        const gradient = ctx.createLinearGradient(0, top, 0, top + length);
        gradient.addColorStop(0, `rgba(55,50,40,${r.range(0.12, 0.3)})`);
        gradient.addColorStop(1, 'rgba(55,50,40,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, top, r.range(3, 14), length);
      }
    });

  // Relief from the painted joints, stains from shared/surface.js.
  const carved = ({ map, ...params }, strength = 2.2) => kit.shade(kit.material({ ...params, map, normalMap: kit.normalMap(map, strength) }), { weather: 0.8 });
  const stone = carved({ color: '#a59c8b', map: ashlar(16, 10, 70) });
  const trim = carved({ color: '#b9ae97', map: ashlar(3, 6, 25) });
  const domeStone = carved({ color: '#918a7c', map: ashlar(12, 48, 160), side: THREE.DoubleSide });
  const recess = kit.material({ color: '#241f1b' });
  const seats = carved({ color: '#857a69', map: ashlar(2, 24, 40), side: THREE.DoubleSide });
  const bronze = kit.material({ color: '#7a5a32', metalness: 0.75, roughness: 0.4 });
  const iron = kit.material({ color: '#2f2b29', metalness: 0.6, roughness: 0.55 });
  const wood = kit.material({ color: '#4a3424' });
  const cloth = kit.material({ color: '#6b1418', side: THREE.DoubleSide });
  const flame = kit.material({ color: '#201008', emissive: '#ff8a28', emissiveIntensity: 3 });
  const lattice = kit.material({
    color: '#3a3026',
    emissive: '#ffe2b0',
    emissiveIntensity: 0.55,
    emissiveMap: kit.texture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 5;
      for (let k = -w; k < w * 2; k += 22) {
        ctx.beginPath();
        ctx.moveTo(k, 0);
        ctx.lineTo(k + h, h);
        ctx.moveTo(k, h);
        ctx.lineTo(k + h, 0);
        ctx.stroke();
      }
      ctx.strokeRect(0, 0, w, h);
    }),
  });

  // ---------- Shared shapes ----------
  const lathe = (profile, segments) => kit.own(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), segments));
  // Column of height 1 and shaft diameter 1: moulded base, tapering shaft, capital.
  const column = lathe([[0, 0], [0.74, 0], [0.74, 0.03], [0.58, 0.05], [0.5, 0.08], [0.48, 0.45], [0.41, 0.9], [0.5, 0.92], [0.55, 0.95], [0.72, 0.98], [0.72, 1]], 12);
  const colonnette = lathe([[0, 0], [0.7, 0], [0.5, 0.07], [0.42, 0.9], [0.68, 0.97], [0.68, 1]], 8);

  const add = (mat, dx, dy, dz, sx, sy, sz, ry = 0, geometry = kit.box, extra = {}) => kit.add(geometry, mat, { x: cx + dx, y: y + dy, z: cz + dz, sx, sy, sz, ry, ...extra });

  // ---------- Facades. Faces: 0 south, 1 east, 2 north, 3 west (with the great door). ----------
  for (let face = 0; face < 4; face++) {
    if (cutaway && face === 0) continue;
    const ry = (face * Math.PI) / 2;
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    // u along the face, v up, out from the facade plane (negative is inwards).
    const place = (mat, u, v, out, sx, sy, sz, geometry, extra) => add(mat, u * cos + (half + out) * sin, v, -u * sin + (half + out) * cos, sx, sy, sz, ry, geometry, extra);
    const door = face === 3;
    const arch = (u, v, out, width, height) => {
      place(recess, u, v, out, width, height - width / 2, 0.3, kit.box, { shadow: false });
      // Half-round head: a disc turned to face outwards.
      place(recess, u, v + height - width / 2, out - 0.16, width, 0.3, width, kit.cylinder, { rx: Math.PI / 2, shadow: false });
    };

    // Back wall of the loggias.
    for (const side of [-1, 1]) {
      const inner = door ? 18 : 0;
      place(stone, side * (inner + (half - inner) / 2), -6, -5.75, half - inner, H + 6, 2.5);
    }
    if (door) place(stone, 0, 28, -5.75, 36, H - 28, 2.5);

    // Plinth, floors and cornices between the two storeys.
    for (const side of [-1, 1]) {
      const inner = door ? 18 : 0;
      const u = side * (inner + (half - inner) / 2);
      const length = half - inner;
      place(stone, u, -6, -2.5, length, 14, 7);
      place(trim, u, 8, -1.8, length, 1.2, 7.4);
      for (let k = inner + 6; k < half - 44; k += 9) place(recess, side * k, 1.5, 1.02, 3, 4, 0.3, kit.box, { shadow: false });
    }
    place(trim, 0, 34, -2.4, half * 2 - 4, 2.2, 7.6);
    place(trim, 0, 36.2, -2, half * 2 - 2, 1.6, 8.6);
    place(trim, 0, 49, -2.6, half * 2 - 4, 1.8, 7);
    place(stone, 0, 50.8, -3.2, half * 2 - 6, H - 50.8, 6);
    place(trim, 0, H, -2.4, half * 2, 1.6, 8.4);
    for (let u = -half + 4; u < half - 3; u += 3) {
      place(trim, u, 37.8, 2, 1.2, 1, 1.2, kit.box, { shadow: false });
      place(trim, u, H - 1.1, 1.6, 1.2, 1.1, 1.2, kit.box, { shadow: false });
    }
    // Balustrade on the roof edge.
    for (let u = -half + 3; u < half - 2; u += 4) place(trim, u, H + 1.6, 0.6, 1.4, 2.6, 1.4);
    place(trim, 0, H + 4.2, 0.6, half * 2 - 3, 0.8, 1.8);

    // Main storey: giant columns in front of deep loggias, with arched doors behind.
    for (let u = -94.5; u <= 94.5; u += 9) {
      if (Math.abs(u) < 30) continue;
      place(trim, u, 9.2, -0.6, 2.6, 23.6, 2.6, column);
      place(trim, u, 32.8, -0.6, 3.8, 1.2, 3.8);
    }
    for (let u = -90; u <= 90; u += 9) {
      if (Math.abs(u) < 30) continue;
      arch(u, 9.4, -4.4, 4.6, 15);
      arch(u, 27, -4.4, 2.2, 5);
    }
    // Upper storey: a tight arcade of small columns.
    for (let u = -96; u <= 96; u += 4.8) {
      place(trim, u, 37.8, -0.9, 1.15, 10, 1.15, colonnette);
      place(trim, u, 47.8, -0.9, 1.9, 1.2, 1.9);
      arch(u + 2.4, 38, -4.4, 2.8, 9.2);
    }

    // Central portico.
    const columns = door ? [-26, -21, 21, 26] : [-22, -13, -4.5, 4.5, 13, 22];
    for (const u of columns) {
      place(trim, u, -1, 4, 3.6, 3, 5);
      place(trim, u, 2, 4, 3.4, 30.6, 3.4, column);
      place(trim, u, 32.6, 4, 5, 1.6, 5);
      place(stone, u, -6, 1.5, 5.4, 40, 2);
    }
    place(trim, 0, 34.2, 2.6, 58, 3, 8.4);
    place(trim, 0, 37.2, 3, 60, 1.2, 9.6);
    place(stone, 0, 38.4, 0.4, 46, 17, 3);
    for (let u = -18; u <= 18; u += 7.2) {
      arch(u, 40.5, 2.05, 4, 10);
      place(trim, u + 3.6, 38.4, 2.4, 1.2, 14, 1.2, colonnette);
      place(trim, u - 3.6, 38.4, 2.4, 1.2, 14, 1.2, colonnette);
    }
    place(trim, 0, 55.4, 1.4, 50, 2, 6);
    for (let k = 0; k < 5; k++) place(trim, 0, 57.4 + k * 1.1, 1.4, 44 - k * 9, 1.1, 3.6);

    // Corner pavilions.
    for (const side of [-1, 1]) {
      const u = side * (half - 20);
      place(stone, u, -6, -1, 40, H + 11, 9);
      place(trim, u, -1, 3.8, 42, 9, 1);
      for (const [v, h, depth] of [[8, 1.6, 11], [34, 3.6, 11.6], [49, 1.8, 11], [H + 5, 2.4, 12]]) place(trim, u, v, -0.6, 42, h, depth);
      for (const o of [-18, -6, 6, 18]) {
        place(trim, u + o, 9.6, 3.6, 2.4, 23.2, 2.4, column);
        place(trim, u + o, 37.6, 3.6, 1.8, 10.4, 1.8, column);
      }
      for (const o of [-12, 0, 12]) {
        arch(u + o, 12, 3.55, 4.4, 17);
        arch(u + o, 39, 3.55, 3.4, 8);
        place(recess, u + o, 51.5, 3.6, 2.2, 3, 0.3, kit.box, { shadow: false });
      }
      // Low pointed tip over the outer corner, one per corner of the building.
      if (side === 1) {
        place(stone, side * (half - 6), H + 7.4, -6, 12, 6, 12);
        place(trim, side * (half - 6), H + 13.4, -6, 13, 1.2, 13);
        place(domeStone, side * (half - 6), H + 14.6, -6, 12, 7, 12, kit.pyramid);
      }
    }
    if (door) {
      // Arched portal round the bronze doors.
      for (let a = 0; a <= 16; a++) {
        const t = (a / 16) * Math.PI;
        place(trim, Math.cos(t) * 19.4, 26.6 + Math.sin(t) * 6, 0.4, 4.4, 2.6, 5, kit.box, { rz: t - Math.PI / 2 });
      }
      for (const side of [-1, 1]) place(trim, side * 19.2, -1, -1, 3, 28, 7);
    }
  }

  // Flat roof between the square walls and the round dome.
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-half + 1, -half + 1).lineTo(half - 1, -half + 1).lineTo(half - 1, half - 1).lineTo(-half + 1, half - 1).closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 126, 0, Math.PI * 2, true);
  roofShape.holes.push(hole);
  const roofGeometry = new THREE.ShapeGeometry(roofShape, 96).rotateX(-Math.PI / 2);
  const roofUv = roofGeometry.attributes.uv;
  for (let i = 0; i < roofUv.count; i++) roofUv.setXY(i, roofUv.getX(i) / 40, roofUv.getY(i) / 40);
  if (!cutaway) {
    kit.mesh(roofGeometry, kit.material({ color: '#837a6b', map: ashlar(8, 6, 30), side: THREE.DoubleSide }), cx, y + H, cz);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      add(stone, dx * 116, H, dz * 116, 16, 9, 16, 0, kit.cylinder);
      add(trim, dx * 116, H + 9, dz * 116, 18, 1.5, 18, 0, kit.cylinder);
      add(domeStone, dx * 116, H + 10.5, dz * 116, 15, 8, 15, 0, kit.cone);
    }
  }

  // ---------- Dome: three rounded tiers, top at exactly 110 m (the perch anchor). ----------
  const curve = (r0, r1, h0, h1, steps) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((i / steps) * Math.PI) / 2;
    return [r1 + (r0 - r1) * Math.cos(t), h0 + (h1 - h0) * Math.sin(t)];
  });
  const sections = [
    [[127, H], [127, 61]],
    curve(127, 72, 61, 82, 16),
    [[72, 82], [66, 82]],
    [[66, 82], [66, 90]],
    curve(66, 45, 90, 95, 8),
    [[45, 95], [43, 95]],
    [[43, 95], [43, 97]],
    curve(43, 0, 97, 110, 14).slice(0, -1),
  ];
  const arc = cutaway ? { start: Math.PI / 2, length: Math.PI } : { start: 0, length: Math.PI * 2 };
  {
    // One mesh for all sections; each keeps its own normals, so the ledges stay crisp.
    const positions = [];
    const normals = [];
    const uvs = [];
    for (const section of sections) {
      const part = new THREE.LatheGeometry(section.map(([r, h]) => new THREE.Vector2(r, h)), 128, arc.start, arc.length);
      const flat = part.toNonIndexed();
      positions.push(...flat.attributes.position.array);
      normals.push(...flat.attributes.normal.array);
      uvs.push(...flat.attributes.uv.array);
      part.dispose();
      flat.dispose();
    }
    const dome = new THREE.BufferGeometry();
    dome.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    dome.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    dome.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    kit.mesh(dome, domeStone, cx, y, cz);
  }
  const keepArc = (a) => !cutaway || Math.sin(a) < 0.02;
  const around = (count, offset, visit) => {
    for (let i = 0; i < count; i++) {
      const a = ((i + offset) / count) * Math.PI * 2;
      if (keepArc(a)) visit(a, Math.cos(a), Math.sin(a), i);
    }
  };
  // Ribs following the two large curves.
  for (const [section, count, width] of [[sections[1], 32, 2], [sections[7], 16, 1.4]]) {
    around(count, 0, (a, c, s) => {
      for (let k = 1; k < section.length; k++) {
        const [r0, h0] = section[k - 1];
        const [r1, h1] = section[k];
        const length = Math.hypot(r1 - r0, h1 - h0);
        const r = (r0 + r1) / 2 + 0.3;
        add(trim, c * r, (h0 + h1) / 2 - length / 2, s * r, width, length + 0.4, 1.4, Math.PI / 2 - a, kit.box, { rx: Math.atan2(r1 - r0, h1 - h0), shadow: false });
      }
    });
  }
  // Ring mouldings at every ledge.
  for (const [r, h, count, depth] of [[127.6, 60.2, 96, 2.4], [127.4, 55, 96, 2], [72, 81.4, 64, 2.6], [66.6, 89.4, 64, 2], [45, 94.4, 48, 2], [43.6, 96.6, 48, 1.4]]) {
    around(count, 0.5, (a, c, s) => add(trim, c * r, h, s * r, (Math.PI * 2 * r) / count + 0.3, 1.2, depth, Math.PI / 2 - a, kit.box, { shadow: false }));
  }
  // Windows of the drums: dark slits below, latticed lights higher up.
  around(72, 0.5, (a, c, s) => add(recess, c * 127.1, 56.4, s * 127.1, 4, 3.6, 0.6, Math.PI / 2 - a, kit.box, { shadow: false }));
  around(24, 0.5, (a, c, s) => {
    add(lattice, c * 66, 83.5, s * 66, 7.4, 5.4, 0.9, Math.PI / 2 - a, kit.box, { shadow: false });
    add(trim, c * 66.3, 88.9, s * 66.3, 8.6, 0.9, 1.4, Math.PI / 2 - a, kit.box, { shadow: false });
  });
  around(24, 0, (a, c, s) => add(trim, c * 66.6, 82, s * 66.6, 1.6, 7.6, 1.6, 0, colonnette));
  // Small turrets on the ledges.
  around(8, 0.5, (a, c, s) => {
    add(stone, c * 70, 82, s * 70, 4.6, 10, 4.6, 0, kit.cylinder);
    add(domeStone, c * 70, 92, s * 70, 5.8, 5, 5.8, 0, kit.cone);
  });
  around(16, 0.5, (a, c, s) => {
    add(stone, c * 126, 61, s * 126, 4, 4.5, 4, -a);
    add(trim, c * 126, 65.5, s * 126, 5, 3.4, 5, -a, kit.pyramid);
  });
  // Flat latticed oculus the perched dragon stands on.
  add(lattice, 0, 109.4, 0, 16, 0.6, 16, 0, kit.cylinder, { shadow: false });
  around(12, 0, (a, c, s) => add(trim, c * 8, 108.9, s * 8, 4.4, 1.1, 1.4, Math.PI / 2 - a));

  // ---------- Arena ----------
  const sand = kit.material({
    color: '#a58b63',
    map: kit.texture(512, 512, (ctx, w, h) => {
      const r = createRandom(41);
      ctx.fillStyle = '#e8e2d6';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = Math.floor(r.range(150, 255));
        ctx.fillStyle = `rgba(${v},${v - 8},${v - 20},0.6)`;
        ctx.fillRect(r() * w, r() * h, r.range(1, 4), r.range(1, 3));
      }
      // Scorch marks left by dragon fire.
      for (let i = 0; i < 22; i++) {
        const x = r.range(w * 0.15, w * 0.85);
        const z = r.range(h * 0.15, h * 0.85);
        const radius = r.range(8, 46);
        const burn = ctx.createRadialGradient(x, z, 0, x, z, radius);
        burn.addColorStop(0, `rgba(30,22,16,${r.range(0.3, 0.7)})`);
        burn.addColorStop(1, 'rgba(30,22,16,0)');
        ctx.fillStyle = burn;
        ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
      }
    }),
  });
  kit.mesh(new THREE.CircleGeometry(81, 96).rotateX(-Math.PI / 2), sand, cx, y + 0.3, cz);
  const tiers = [new THREE.Vector2(80, 0), new THREE.Vector2(80, 11)];
  for (let i = 0; i < 16; i++) {
    const r = 82 + i * 3.1;
    const h = 11 + i * 1.9;
    tiers.push(new THREE.Vector2(r + 3.1, h), new THREE.Vector2(r + 3.1, h + 1.9));
  }
  // The stands leave a passage behind the great door.
  const gap = 0.24;
  const west = (3 * Math.PI) / 2;
  const start = cutaway ? Math.PI / 2 : west + gap;
  const length = cutaway ? west - gap - Math.PI / 2 : Math.PI * 2 - gap * 2;
  kit.mesh(new THREE.LatheGeometry(tiers, 128, start, length).toNonIndexed(), seats, cx, y, cz).geometry.computeVertexNormals();
  const westward = (c) => c < -0.96;
  // Stairs up through the stands.
  around(16, 0.5, (a, c, s) => {
    if (westward(c)) return;
    for (let i = 0; i < 32; i++) add(trim, c * (82.6 + i * 1.55), 11 + i * 0.95, s * (82.6 + i * 1.55), 3.2, 0.95, 1.55, Math.PI / 2 - a, kit.box, { shadow: false });
  });
  // Railing on the podium edge.
  around(160, 0, (a, c, s) => {
    if (westward(c)) return;
    add(iron, c * 81, 11, s * 81, 0.3, 2.2, 0.3, 0, kit.box, { shadow: false });
    add(iron, c * 81, 13.2, s * 81, 3.3, 0.3, 0.3, Math.PI / 2 - a, kit.box, { shadow: false });
  });
  // Gallery of columns above the top row.
  around(72, 0.5, (a, c, s) => {
    if (westward(c)) return;
    add(trim, c * 128.5, 39, s * 128.5, 2, 14, 2, 0, column);
    add(trim, c * 128.5, 53, s * 128.5, 11.6, 2, 2.6, Math.PI / 2 - a);
    add(recess, c * 131, 43, s * 131, 5, 8, 0.4, Math.PI / 2 - a, kit.box, { shadow: false });
    if (random() < 0.4) add(flame, c * 128, 47, s * 128, 0.9, 1.7, 0.9, 0, kit.cone, { shadow: false });
  });

  // The way in: walls that rise in steps with the stands, pilasters and torches.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const rise = 12.5 + i * 1.9;
      add(stone, -81.5 - i * 3.1, -1, side * 18.4, 3.1, rise + 1, 1.8);
      add(trim, -81.5 - i * 3.1, rise, side * 18.4, 3.3, 0.7, 2.6, 0, kit.box, { shadow: false });
      if (i % 4 !== 1) continue;
      add(trim, -81.5 - i * 3.1, 0.3, side * 17.4, 1.8, rise - 0.3, 0.9, 0, kit.box, { shadow: false });
      add(iron, -81.5 - i * 3.1, 6.4, side * 16.7, 0.5, 0.9, 0.9, 0, kit.box, { shadow: false });
      add(flame, -81.5 - i * 3.1, 7.2, side * 16.6, 0.8, 1.7, 0.8, 0, kit.cone, { shadow: false });
    }
  }

  // Forty undervaults with arched mouths and iron grilles.
  around(40, 0, (a, c, s) => {
    if (westward(c)) return;
    const x = c * 79.6;
    const z = s * 79.6;
    const ry = Math.PI / 2 - a;
    add(recess, x, 0, z, 9.4, 5.6, 0.6, ry, kit.box, { shadow: false });
    add(recess, c * 79.9, 5.4, s * 79.9, 9.4, 0.6, 7.4, ry, kit.cylinder, { rx: -Math.PI / 2, shadow: false });
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * Math.PI;
      const u = Math.cos(t) * 5.2;
      add(trim, c * 79.4 - s * u, 4.6 + Math.sin(t) * 4.2, s * 79.4 + c * u, 1.9, 1.2, 1.2, ry, kit.box, { shadow: false });
    }
    for (const o of [-3.2, -1.6, 0, 1.6, 3.2]) add(iron, c * 79.1 - s * o, 0, s * 79.1 + c * o, 0.3, 8.2, 0.3, ry, kit.box, { shadow: false });
    for (const v of [2.4, 5.4]) add(iron, c * 79, v, s * 79, 9.4, 0.3, 0.3, ry, kit.box, { shadow: false });
    add(flame, c * 78.6 - s * 6.3, 6.5, s * 78.6 + c * 6.3, 0.8, 1.6, 0.8, 0, kit.cone, { shadow: false });
  });

  // Braziers on tall iron stands round the sand.
  around(12, 0.5, (a, c, s) => {
    if (westward(c)) return;
    const x = c * 73;
    const z = s * 73;
    for (let k = 0; k < 3; k++) {
      const b = (k / 3) * Math.PI * 2;
      add(iron, x + Math.cos(b) * 0.9, 0, z + Math.sin(b) * 0.9, 0.25, 6, 0.25, 0, kit.box, { rz: Math.cos(b) * 0.14, rx: -Math.sin(b) * 0.14 });
    }
    add(iron, x, 6, z, 2.6, 0.9, 2.6, 0, kit.cylinder);
    add(flame, x, 6.8, z, 1.7, 2 + random(), 1.7, 0, kit.cone, { shadow: false });
  });

  // Royal balcony facing the door: platform, rail, canopy with banners, a stair to the sand.
  add(trim, 79, 11, 0, 14, 1.4, 32);
  for (const o of [-13, 0, 13]) add(stone, 76, 0, o, 3, 11, 3, 0, column);
  for (let o = -15.5; o <= 15.5; o += 1.55) add(wood, 72.4, 12.4, o, 0.3, 2.2, 0.3, 0, kit.box, { shadow: false });
  add(wood, 72.4, 14.6, 0, 0.6, 0.4, 32);
  for (const o of [-9, 9]) for (const x of [76, 84]) add(wood, x, 12.4, o, 0.6, 10, 0.6);
  add(cloth, 80, 22.4, 0, 11, 0.5, 21);
  for (let o = -10; o <= 10; o += 2) add(cloth, 74.6, 19.4 + (Math.abs(o) % 4) * 0.25, o, 0.15, 3, 1.7, 0, kit.box, { shadow: false });
  for (const o of [-13.5, 13.5]) add(cloth, 84.5, 13, o, 0.2, 9, 4);
  add(wood, 83, 12.4, 0, 2.4, 1.2, 2.6);
  add(wood, 84, 13.6, 0, 0.5, 3.6, 2.6);
  for (let i = 0; i < 14; i++) add(wood, 72 - i * 0.2, 11.6 - i * 0.85, 18 + i * 1.1, 6, 0.6, 1.4);
  const gowns = [kit.material({ color: '#1f1a1c' }), cloth, kit.material({ color: '#22352b' })];
  for (let i = 0; i < 18; i++) {
    const x = random.range(73.5, 81);
    const z = random.range(-14, 14);
    add(random.pick(gowns), x, 12.4, z, 0.75, 1.5, 0.75, 0, kit.cone);
    add(trim, x, 13.7, z, 0.34, 0.38, 0.34, 0, kit.cylinder, { shadow: false });
  }

  const lights = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const light = new THREE.PointLight('#ff9a40', 2500, 140, 2);
    light.position.set(cx + Math.cos(a) * 68, y + 12, cz + Math.sin(a) * 68);
    kit.group.add(light);
    lights.push(light);
  }

  // ---------- Great bronze doors ----------
  const hinges = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(cx - half + 4, y, cz + side * 18);
    kit.group.add(hinge);
    const leaf = new THREE.Mesh(kit.box, bronze);
    leaf.position.set(0, 0, -side * 9);
    leaf.scale.set(2, 28, 18);
    leaf.castShadow = leaf.receiveShadow = true;
    hinge.add(leaf);
    // Iron bands and rows of studs, instanced per leaf so the doors stay cheap to move.
    const fittings = new THREE.InstancedMesh(kit.box, iron, 4 + 4 * 9 * 2);
    const dummy = new THREE.Object3D();
    let n = 0;
    const fit = (px, py, pz, sx, sy, sz) => {
      dummy.position.set(px, py, pz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      fittings.setMatrixAt(n++, dummy.matrix);
    };
    for (let v = 4; v < 28; v += 7) {
      fit(0, v, -side * 9, 2.5, 1.2, 17.6);
      for (let k = 0; k < 9; k++) {
        fit(-1.15, v + 3, -side * (1.4 + k * 1.9), 0.4, 0.55, 0.55);
        fit(1.15, v + 3, -side * (1.4 + k * 1.9), 0.4, 0.55, 0.55);
      }
    }
    fittings.computeBoundingSphere();
    hinge.add(fittings);
    hinges.push({ hinge, side });
  }

  // ---------- Forecourt: paving, braziers and keepers' posts ----------
  const paving = carved({ color: '#9c8f79', map: ashlar(20, 20, 0) });
  // Flat shapes carry metres as texture coordinates.
  const flags = ashlar(6, 6, 0);
  flags?.repeat.set(1 / 28, 1 / 28);
  add(paving, -half - 60, -3.2, 0, 122, 3.6, 208);
  // The same stones inside, round the sand.
  const inside = new THREE.Shape().moveTo(-half, -half + 8).lineTo(half - 8, -half + 8).lineTo(half - 8, half - 8).lineTo(-half, half - 8);
  inside.holes.push(new THREE.Path().absarc(0, 0, 80.9, 0, Math.PI * 2, true));
  kit.mesh(new THREE.ShapeGeometry(inside, 48).rotateX(-Math.PI / 2), carved({ color: '#8d806b', map: flags }, 1.6), cx, y + 0.32, cz).castShadow = false;
  for (const z of [-90, -45, 45, 90]) {
    for (const x of [-half - 8, -half - 112]) {
      add(trim, x, 0.3, z, 3, 3.5, 3, 0, colonnette);
      add(iron, x, 3.6, z, 3.6, 0.7, 3.6, 0, kit.cylinder);
      add(flame, x, 4.2, z, 2.2, 2 + random(), 2.2, 0, kit.cone, { shadow: false });
    }
  }

  let open = true;
  let amount = 1;
  const swing = () => hinges.forEach(({ hinge, side }) => (hinge.rotation.y = -side * amount * 1.9));
  swing();

  // The hollow inside, for whoever walks or flies through it: floor and ceiling (world heights) at a point,
  // null where there is only solid building. Follows the passage, the sand, the stands and the dome above.
  const under = (r) => {
    if (r < 43) return 97 + 13 * Math.sqrt(1 - (r / 43) ** 2);
    if (r < 66) return 90 + 5 * Math.sqrt(1 - Math.max(0, (r - 45) / 21) ** 2);
    if (r < 72) return 82;
    return 61 + 21 * Math.sqrt(Math.max(0, 1 - ((r - 72) / 55) ** 2));
  };
  function interior(x, z) {
    const dx = x - cx;
    const dz = z - cz;
    const r = Math.hypot(dx, dz);
    if (r < 126) {
      const ceiling = y + under(r) - 1.5;
      if (dx > 72 && dx < 86 && Math.abs(dz) < 16) return { floor: y + 12.4, ceiling };
      if (r < 80 || (dx < 0 && Math.abs(dz) < 17)) return { floor: y + 0.3, ceiling };
      return { floor: y + 11 + Math.max(0, Math.floor((r - 82) / 3.1)) * 1.9, ceiling };
    }
    return amount > 0.9 && dx < 0 && dx > -half - 9 && Math.abs(dz) < 17 ? { floor: y + 0.3, ceiling: y + 27.5 } : null;
  }

  const floor = new THREE.Object3D();
  floor.name = 'dragonpit_floor';
  floor.position.set(cx, y + 0.3, cz);

  return kit.finish({
    update(dt, { time = 0 } = {}) {
      lights.forEach((l, i) => (l.intensity = 2500 * (0.88 + 0.12 * Math.sin(time * 7 + i * 2.1))));
      const target = open ? 1 : 0;
      if (amount === target) return;
      amount = THREE.MathUtils.clamp(amount + Math.sign(target - amount) * dt * 0.25, 0, 1);
      swing();
    },
    anchors: {
      dragonpit_forecourt: kit.anchor(layout, 'dragonpit_forecourt'),
      dragonpit_dome: kit.anchor(layout, 'dragonpit_dome'),
      dragonpit_arena: kit.anchor(layout, 'dragonpit_arena'),
      dragonpit_floor: floor,
    },
    interior,
    setDoorsOpen: (value) => (open = value),
  });
}
