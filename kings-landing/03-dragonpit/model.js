import { createKit, createRandom } from '../shared/kit.js';

export function createModule(THREE, { layout, terrain, cutaway = false, seed = 129 } = {}) {
  const kit = createKit(THREE, 'dragonpit');
  const random = createRandom(seed);
  const { center, footprint } = layout.landmarks.dragonpit;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);
  const half = footprint[0] / 2;
  const H = 55;
  const wall = 7;

  const stone = kit.material({ color: '#a29580', map: kit.blocks(20, 20) });
  const trim = kit.material({ color: '#b4a78f', map: kit.blocks(2, 10) });
  const domeStone = kit.material({ color: '#8f8473', map: kit.blocks(14, 60), side: THREE.DoubleSide });
  const recess = kit.material({ color: '#2a2420' });
  const sand = kit.material({ color: '#a58b63' });
  const seats = kit.material({ color: '#8d8170', map: kit.blocks(1, 40), side: THREE.DoubleSide });
  const bronze = kit.material({ color: '#7a5a32', metalness: 0.75, roughness: 0.4 });
  const iron = kit.material({ color: '#2f2b29', metalness: 0.6, roughness: 0.55 });
  const flame = kit.material({ color: '#201008', emissive: '#ff8a28', emissiveIntensity: 3 });

  const add = (mat, dx, dy, dz, sx, sy, sz, ry = 0, geometry = kit.box, extra = {}) => kit.add(geometry, mat, { x: cx + dx, y: y + dy, z: cz + dz, sx, sy, sz, ry, ...extra });

  // Facades. Faces: 0 south, 1 east, 2 north, 3 west (the west face carries the great door).
  for (let face = 0; face < 4; face++) {
    if (cutaway && face === 0) continue;
    const ry = (face * Math.PI) / 2;
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    const place = (mat, u, v, out, sx, sy, sz, geometry, extra) => add(mat, u * cos + (half + out) * sin, v, -u * sin + (half + out) * cos, sx, sy, sz, ry, geometry, extra);
    const door = face === 3;
    for (const side of [-1, 1]) {
      const inner = door ? 18 : 0;
      place(stone, side * (inner + (half - inner) / 2), -6, -wall / 2, half - inner, H + 6, wall);
    }
    if (door) place(stone, 0, 28, -wall / 2, 36, H - 28, wall);
    for (const [v, depth, h] of [[0, 4, 5], [27, 2.4, 2.5], [H - 3, 4.5, 4]]) {
      for (const side of [-1, 1]) {
        const inner = door && v < 28 ? 19 : 0;
        place(trim, side * (inner + (half - 40 - inner) / 2), v, depth / 2 - 0.5, half - 40 - inner, h, depth);
      }
    }
    // Two storeys of colonnades with deep arched openings.
    for (let u = -90; u <= 90; u += 12) {
      for (const [base, tall] of [[6, 19], [31, 18]]) {
        if (door && base === 6 && Math.abs(u) < 26) continue;
        place(recess, u, base, 0.15, 7.4, tall - 4, 0.4, kit.box, { shadow: false });
        place(recess, u, base + tall - 4, -0.05, 7.4, 7.4, 0.5, kit.cylinder, { rx: Math.PI / 2, shadow: false });
      }
    }
    for (let u = -96; u <= 96; u += 12) {
      for (const [base, tall] of [[5, 22], [29.5, 22]]) {
        if (door && base === 5 && Math.abs(u) < 24) continue;
        place(trim, u, base, 2.2, 3, tall, 3, kit.cylinder);
        place(trim, u, base + tall - 1.2, 2.2, 4.2, 1.2, 4.2);
      }
    }
    // Corner pavilions with spikes.
    for (const side of [-1, 1]) {
      const u = side * (half - 21);
      place(stone, u, -6, 2, 42, H + 17, 6);
      place(trim, u, H + 11, 2, 45, 3, 9);
      for (const o of [-11, 0, 11]) {
        place(recess, u + o, 12, 5.1, 5, 14, 0.4, kit.box, { shadow: false });
        place(recess, u + o, 36, 5.1, 5, 14, 0.4, kit.box, { shadow: false });
      }
      for (const o of [-19, 19]) place(trim, u + o, H + 14, 3, 5, 15, 5, kit.pyramid);
    }
    for (let u = -90; u <= 90; u += 9) place(trim, u, H + 1, 1, 4, 3.5, 2.5);
    if (door) {
      for (let a = 0; a <= 12; a++) {
        const t = (a / 12) * Math.PI;
        place(trim, Math.cos(t) * 20, 24 + Math.sin(t) * 7, 1.5, 6, 4, 5);
      }
    }
  }

  // Flat roof between the square walls and the round dome.
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-half + 1, -half + 1).lineTo(half - 1, -half + 1).lineTo(half - 1, half - 1).lineTo(-half + 1, half - 1).closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 126, 0, Math.PI * 2, true);
  roofShape.holes.push(hole);
  const roofGeometry = new THREE.ShapeGeometry(roofShape, 64).rotateX(-Math.PI / 2);
  const uv = roofGeometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / half, uv.getY(i) / half);
  if (!cutaway) kit.mesh(roofGeometry, kit.material({ color: '#8b7f6c', side: THREE.DoubleSide }), cx, y + H, cz);

  // Stepped dome in three tiers, open at the top.
  const profile = [
    [127, H], [127, H + 8], [122, H + 8], [118, H + 18], [108, H + 27], [96, H + 32], [96, H + 36],
    [88, H + 36], [78, H + 43], [64, H + 48], [52, H + 50], [52, H + 56], [46, H + 56], [37, H + 63], [24, H + 68], [13, H + 70],
  ].map(([r, h]) => new THREE.Vector2(r, h));
  const arc = cutaway ? { start: Math.PI / 2, length: Math.PI } : { start: 0, length: Math.PI * 2 };
  kit.mesh(new THREE.LatheGeometry(profile, 72, arc.start, arc.length), domeStone, cx, y, cz);
  const keepArc = (a) => !cutaway || Math.sin(a) < 0.02;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    if (!keepArc(a)) continue;
    for (let k = 1; k < profile.length; k++) {
      const p = profile[k - 1];
      const q = profile[k];
      const dr = q.x - p.x;
      const dh = q.y - p.y;
      const length = Math.hypot(dr, dh);
      const r = (p.x + q.x) / 2 + 0.6;
      kit.add(kit.box, trim, { x: cx + Math.cos(a) * r, y: y + (p.y + q.y) / 2, z: cz + Math.sin(a) * r, sx: 2.4, sy: length + 0.5, sz: 2.4, ry: Math.PI / 2 - a, rx: Math.atan2(dr, dh), shadow: false });
    }
  }
  for (const [r, h, size, n] of [[124, H + 8, 7, 24], [93, H + 36, 6, 16], [49, H + 56, 5, 10]]) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      if (!keepArc(a)) continue;
      add(stone, Math.cos(a) * r, h - 2, Math.sin(a) * r, size, size * 1.5, size, -a);
      add(trim, Math.cos(a) * r, h - 2 + size * 1.5, Math.sin(a) * r, size * 1.25, size, size * 1.25, -a, kit.pyramid);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(trim, Math.cos(a) * 12, H + 68, Math.sin(a) * 12, 2, 8, 2, 0, kit.cylinder);
  }
  add(trim, 0, H + 76, 0, 30, 2.5, 30, 0, kit.cylinder);
  add(domeStone, 0, H + 78.5, 0, 24, 7, 24, 0, kit.cone);

  // Arena: sand, a podium wall with 40 undervault gates, then tiered benches.
  kit.mesh(new THREE.CircleGeometry(81, 64).rotateX(-Math.PI / 2), sand, cx, y + 0.3, cz);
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
  kit.mesh(new THREE.LatheGeometry(tiers, 96, start, length), seats, cx, y, cz);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const west = Math.cos(a) < -0.96;
    if (west || !keepArc(a)) continue;
    const x = Math.cos(a) * 79.6;
    const z = Math.sin(a) * 79.6;
    add(recess, x, 0, z, 10, 9, 0.6, Math.PI / 2 - a, kit.box, { shadow: false });
    for (const o of [-3.2, 0, 3.2]) add(iron, x * 0.994 - Math.sin(a) * o, 0, z * 0.994 + Math.cos(a) * o, 0.5, 9, 0.3, Math.PI / 2 - a, kit.box, { shadow: false });
    add(iron, x * 0.994, 4.5, z * 0.994, 10, 0.5, 0.3, Math.PI / 2 - a, kit.box, { shadow: false });
    add(flame, x * 0.985 - Math.sin(a) * 6.3, 6.5, z * 0.985 + Math.cos(a) * 6.3, 0.8, 1.4, 0.8, 0, kit.cone, { shadow: false });
  }
  add(trim, 82, 11, 0, 9, 3, 26);
  for (const o of [-11, -4, 4, 11]) add(bronze, 84, 14, o, 1.2, 9, 1.2, 0, kit.cylinder);
  add(kit.material({ color: '#6b1418' }), 82, 23, 0, 11, 1, 28);

  const lights = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const light = new THREE.PointLight('#ff9a40', 2500, 140, 2);
    light.position.set(cx + Math.cos(a) * 68, y + 12, cz + Math.sin(a) * 68);
    kit.group.add(light);
    lights.push(light);
  }

  // Great bronze doors.
  const hinges = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(cx - half + 4, y, cz + side * 18);
    kit.group.add(hinge);
    const leaf = new THREE.Mesh(kit.box, bronze);
    leaf.position.set(0, 0, -side * 9);
    leaf.scale.set(2, 28, 18);
    leaf.castShadow = true;
    hinge.add(leaf);
    for (let v = 4; v < 28; v += 7) {
      const band = new THREE.Mesh(kit.box, iron);
      band.position.set(0, v, -side * 9);
      band.scale.set(2.5, 1.2, 17.6);
      hinge.add(band);
    }
    hinges.push({ hinge, side });
  }
  for (const u of [-105, -68, 68, 105]) add(iron, -half - 2.2, 0, u, 1, 9, 6);

  // Forecourt paving, braziers and keepers' posts.
  const paving = kit.material({ color: '#9c8f79', map: kit.blocks(24, 24) });
  add(paving, -half - 60, -3.2, 0, 122, 3.6, 208);
  for (const z of [-90, -45, 45, 90]) {
    for (const x of [-half - 8, -half - 112]) {
      add(trim, x, 0.3, z, 3, 3.5, 3, 0, kit.cylinder);
      add(flame, x, 3.8, z, 2.2, 2 + random(), 2.2, 0, kit.cone, { shadow: false });
    }
  }

  let open = true;
  let amount = 1;
  const swing = () => hinges.forEach(({ hinge, side }) => (hinge.rotation.y = -side * amount * 1.9));
  swing();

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
      dragonpit_floor: floor,
    },
    setDoorsOpen: (value) => (open = value),
  });
}
