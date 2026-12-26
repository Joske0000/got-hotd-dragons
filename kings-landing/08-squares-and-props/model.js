import { createKit, createRandom } from '../shared/kit.js';
import { createDetail } from './detail.js';

// Street life: squares, the dragon statue, market clutter, a crowd and the tourney grounds.
// Everything repeated is instanced without tiling, so the module stays under ten draw calls.
export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'squares-and-props');
  const random = createRandom(seed);
  const solid = kit.material({ color: 0xffffff });
  const WALK_RANGE = 150;
  const PEOPLE = 1500;

  const woods = ['#6b4f35', '#5c432e', '#765a3d', '#4f3a28'];
  const cloths = ['#9c3b30', '#c2a15a', '#4d6b7a', '#d8cbb0', '#6e7a45', '#8a5a7a'];
  const clothes = ['#7a5a40', '#8c6a4a', '#5f6b52', '#6d5468', '#9a8a70', '#4f5a68', '#8a3f32', '#b09a72'];
  const skins = ['#d9a780', '#c68f68', '#e3b896', '#a9744f', '#8a5a3c'];
  const goods = ['#b5542f', '#c9a23a', '#6d8a3a', '#8a6a43', '#9aa0a4', '#7a3b4a'];

  // Fewer sides than the kit cylinder: there are hundreds of barrels and wheels.
  const barrel = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 7).translate(0, 0.5, 0));
  const paved = (x, z) => terrain.getHeight(x, z) + 0.35;
  const box = (x, y, z, sx, sy, sz, color, ry = 0, extra = {}) => kit.add(kit.box, solid, { x, y, z, sx, sy, sz, color, ry, ...extra });
  const drum = (x, y, z, d, h, color, extra = {}) => kit.add(barrel, solid, { x, y, z, sx: d, sy: h, sz: d, color, ...extra });

  const prism = (() => {
    const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 1, 0], d = [-0.5, 1, 0], e = [0.5, 0, -0.5], f = [-0.5, 0, -0.5];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, e, f, d, e, d, c, b, e, c, f, a, d].flat(), 3));
    g.computeVertexNormals();
    return kit.own(g);
  })();
  const roof = (x, y, z, sx, sy, sz, color, ry = 0) => kit.add(prism, solid, { x, y, z, sx, sy, sz, color, ry });

  // Local offsets (u along ry, v across) to world.
  const turn = (x, z, ry) => {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    return (u, v) => [x + u * c + v * s, z - u * s + v * c];
  };

  // ---------- Streets ----------
  const streets = layout.streets.map((s) => {
    const segments = [];
    let length = 0;
    for (let i = 1; i < s.points.length; i++) {
      const [ax, az] = s.points[i - 1];
      const [bx, bz] = s.points[i];
      const l = Math.hypot(bx - ax, bz - az);
      segments.push({ ax, az, dx: (bx - ax) / l, dz: (bz - az) / l, start: length, l });
      length += l;
    }
    return { width: s.width, segments, length };
  });
  function along(street, distance, offset) {
    const s = street.segments.findLast((segment) => segment.start <= distance) ?? street.segments[0];
    const t = distance - s.start;
    return { x: s.ax + s.dx * t - s.dz * offset, z: s.az + s.dz * t + s.dx * offset, dx: s.dx, dz: s.dz };
  }
  function streetDistance(street, x, z) {
    return Math.min(
      ...street.segments.map((s) => {
        const t = Math.min(s.l, Math.max(0, (x - s.ax) * s.dx + (z - s.az) * s.dz));
        return Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t);
      })
    );
  }
  const sept = layout.landmarks.grand_sept;
  const forecourt = layout.landmarks.dragonpit.forecourt;
  // True where clutter would sit on a crossing, a square, a gate or a landmark.
  const blocked = (street, x, z) =>
    streets.some((other) => other !== street && streetDistance(other, x, z) < other.width / 2 + 2) ||
    layout.squares.some((s) => Math.hypot(x - s.center[0], z - s.center[1]) < s.radius + 2) ||
    layout.walls.gates.some((g) => Math.hypot(x - g.pos[0], z - g.pos[1]) < 34) ||
    Math.hypot(x - sept.center[0], z - sept.center[1]) < sept.plaza_radius ||
    (x > forecourt.x[0] && x < forecourt.x[1] && z > forecourt.z[0] && z < forecourt.z[1]);

  // ---------- Props ----------
  // Positions are kept for the near-camera detail. `back` is the side (+/-v) the keeper stands on.
  const stallList = [];
  const cartList = [];
  function stall(x, z, ry, back) {
    const y = paved(x, z);
    const at = turn(x, z, ry);
    box(x, y + 0.75, z, 2.6, 0.25, 1.3, random.pick(woods), ry);
    for (const u of [-1.3, 1.3]) for (const v of [-0.7, 0.7]) box(at(u, v)[0], y - 0.1, at(u, v)[1], 0.12, 2.5, 0.12, '#3b2c1f', ry);
    roof(x, y + 2.4, z, 3, 0.6, 2, random.pick(cloths), ry);
    const crates = [-1, 0, 1].map((i) => {
      const height = random.range(0.2, 0.45);
      box(at(i * 0.8, 0)[0], y + 1, at(i * 0.8, 0)[1], 0.6, height, 0.8, random.pick(goods), ry);
      return height;
    });
    stallList.push({ x, y, z, ry, back, crates });
  }
  function cart(x, z, ry) {
    const y = paved(x, z);
    const at = turn(x, z, ry);
    box(x, y + 0.75, z, 2.8, 0.55, 1.5, random.pick(woods), ry);
    for (const v of [-0.85, 0.85]) drum(at(-0.4, v)[0], y + 0.6, at(-0.4, v)[1], 1.2, 0.16, '#3b2c1f', { ry, rx: Math.PI / 2 });
    for (const v of [-0.45, 0.45]) box(at(2.2, v)[0], y + 0.8, at(2.2, v)[1], 1.7, 0.1, 0.1, '#4f3a28', ry);
    if (random() < 0.7) box(at(-0.3, 0)[0], y + 1.3, at(-0.3, 0)[1], 1.6, random.range(0.4, 0.8), 1.1, random.pick(['#c2a96a', '#8a6a43', '#9a8a70']), ry);
    cartList.push({ x, y, z, ry });
  }
  function barrels(x, z) {
    for (let i = 0; i < 3; i++) {
      const px = x + (i % 2) * 0.75;
      const pz = z + Math.floor(i / 2) * 0.75;
      drum(px, paved(px, pz), pz, 0.65, 0.95, random.pick(woods));
    }
  }
  function laundry(x, z, ry) {
    const y = paved(x, z);
    const at = turn(x, z, ry);
    for (const u of [-3.5, 3.5]) box(at(u, 0)[0], y, at(u, 0)[1], 0.14, 3.2, 0.14, '#3b2c1f', ry);
    box(x, y + 3, z, 7, 0.04, 0.04, '#2a2118', ry);
    for (let u = -2.8; u <= 2.8; u += 1.1) {
      const h = random.range(0.6, 1.2);
      box(at(u, 0)[0], y + 3 - h, at(u, 0)[1], random.range(0.5, 0.85), h, 0.05, random.pick(cloths), ry);
    }
  }

  // Clutter lines both edges of each street; the middle stays free.
  const flea = layout.districts.find((d) => d.id === 'flea_bottom');
  for (const street of streets) {
    for (let d = 12; d < street.length - 12; d += 11) {
      for (const side of [-1, 1]) {
        const p = along(street, d, side * (street.width / 2 - 1.4));
        if (blocked(street, p.x, p.z) || terrain.isWater(p.x, p.z)) continue;
        const ry = -Math.atan2(p.dz, p.dx);
        const roll = random();
        const slum = Math.hypot(p.x - flea.center[0], p.z - flea.center[1]) < flea.radius;
        if (slum && roll < 0.25) laundry(p.x, p.z, ry);
        else if (roll < 0.09 && stallList.length < 130) stall(p.x, p.z, ry, side);
        else if (roll < 0.13 && cartList.length < 68) cart(p.x, p.z, ry);
        else if (roll < 0.19) barrels(p.x, p.z);
      }
    }
  }

  // ---------- Squares ----------
  const paving = kit.masonry({ color: '#bba582' }, { course: 1.1, weather: 0.6, scorch: true });
  const positions = [];
  const uvs = [];
  for (const square of layout.squares) {
    const [cx, cz] = square.center;
    const point = (r, a) => {
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      return [x, terrain.getHeight(x, z) + 0.45, z];
    };
    const rings = Math.ceil(square.radius / 8);
    const sectors = 48;
    for (let i = 0; i < rings; i++) {
      const r0 = (i / rings) * square.radius;
      const r1 = ((i + 1) / rings) * square.radius;
      for (let k = 0; k < sectors; k++) {
        const a0 = (k / sectors) * Math.PI * 2;
        const a1 = ((k + 1) / sectors) * Math.PI * 2;
        const quad = [point(r0, a0), point(r1, a1), point(r1, a0), point(r0, a0), point(r0, a1), point(r1, a1)];
        for (const p of quad) {
          positions.push(...p);
          uvs.push(p[0] / 8, p[2] / 8);
        }
      }
    }
    for (const factor of [0.45, 0.66, 0.87]) {
      const r = square.radius * factor;
      const n = Math.floor((Math.PI * 2 * r) / 5.2);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const x = cx + Math.cos(a) * r;
        const z = cz + Math.sin(a) * r;
        if (streets.some((s) => streetDistance(s, x, z) < s.width / 2 - 1)) continue;
        const roll = random();
        const ry = -a - Math.PI / 2;
        if (roll < 0.66 && stallList.length < 250) stall(x, z, ry, -1);
        else if (roll < 0.72 && cartList.length < 80) cart(x, z, ry);
        else if (roll < 0.82) barrels(x, z);
        else if (roll < 0.86) laundry(x, z, ry);
      }
    }
  }
  const pavingGeometry = new THREE.BufferGeometry();
  pavingGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  pavingGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  pavingGeometry.computeVertexNormals();
  kit.mesh(pavingGeometry, paving).castShadow = false;

  // ---------- Merged geometry helper ----------
  function merge(parts) {
    const position = [];
    const colors = [];
    const matrix = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (const { geometry, at = [0, 0, 0], scale = [1, 1, 1], rotate = [0, 0, 0], shade = 1 } of parts) {
      matrix.compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotate)), new THREE.Vector3(...scale));
      const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      const source = flat.attributes.position;
      for (let i = 0; i < source.count; i++) {
        position.push(...v.fromBufferAttribute(source, i).applyMatrix4(matrix).toArray());
        colors.push(shade, shade, shade);
      }
      flat.dispose();
      geometry.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return kit.own(g);
  }
  const cube = () => new THREE.BoxGeometry(1, 1, 1);

  // ---------- Dragon statue: 6 m pedestal, 8 m dragon ----------
  const statueSquare = layout.squares.find((s) => s.id === 'statue_square');
  {
    const [x, z] = statueSquare.center;
    const y = terrain.getHeight(x, z) + 0.45;
    box(x, y, z, 9, 1, 9, '#8e8474');
    box(x, y + 1, z, 6.5, 4.2, 6.5, '#9c8b74');
    box(x, y + 5.2, z, 7.6, 0.8, 7.6, '#8e8474');

    const tube = (points, radius) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 14, radius, 7);
    const ball = (at, scale) => ({ geometry: new THREE.IcosahedronGeometry(1, 1), at, scale });
    const wing = (side) => {
      const root = [0.3, 4.2, side * 0.8];
      const elbow = [-0.6, 6.6, side * 2.4];
      const tip = [-1.4, 8, side * 3.4];
      const trail = [[-3.6, 5.6, side * 4.2], [-3.4, 4, side * 2.8], [-2.2, 3.2, side * 1]];
      const points = [root, elbow, tip, root, tip, trail[0], root, trail[0], trail[1], root, trail[1], trail[2]].flat();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      return [{ geometry: g }, { geometry: tube([root, elbow, tip], 0.16) }];
    };
    const statue = merge([
      ball([0, 3.1, 0], [2, 1.4, 1.1]),
      { geometry: tube([[1.2, 3.6, 0], [2.6, 5, 0], [2.4, 6.4, 0], [3.4, 7.1, 0]], 0.46) },
      ball([3.8, 7.1, 0], [0.9, 0.5, 0.5]),
      { geometry: new THREE.ConeGeometry(0.34, 1.2, 7), at: [4.9, 7, 0], rotate: [0, 0, -Math.PI / 2] },
      ...[-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.14, 1.2, 5), at: [3, 7.6, s * 0.3], rotate: [0, 0, Math.PI / 3] })),
      { geometry: tube([[-1.5, 2.8, 0], [-3.2, 1.4, 0.4], [-2.6, 0.45, 2.4], [0.4, 0.35, 2.9]], 0.32) },
      ...[-1, 1].flatMap((s) => [
        { geometry: tube([[1, 2.6, s * 0.8], [1.9, 1.6, s * 1.3], [1.7, 0.2, s * 1.4]], 0.34) },
        { geometry: tube([[-1, 2.6, s * 0.8], [-0.4, 1.4, s * 1.5], [-1, 0.2, s * 1.5]], 0.44) },
        ...wing(s),
      ]),
    ]);
    const bronze = kit.material({ color: '#3a3128', metalness: 0.7, roughness: 0.38, side: THREE.DoubleSide, flatShading: true });
    kit.mesh(statue, bronze, x, y + 6, z);
  }

  // ---------- Tourney grounds ----------
  const tourney = layout.landmarks.tourney_grounds;
  const [tx, tz] = tourney.center;
  const ground = terrain.getHeight(tx, tz);
  const seated = [];
  box(tx, ground - 0.5, tz, 116, 0.75, 16, '#b59a6c');
  box(tx, ground + 1.15, tz, 100, 0.3, 0.2, '#e0d3b0');
  for (let u = -50; u <= 50; u += 5) box(tx + u, ground, tz, 0.25, 1.4, 0.25, '#6b4f35');
  for (const [u, side] of [[-27, -1], [27, -1], [-27, 1], [27, 1]]) {
    for (let tier = 0; tier < 5; tier++) {
      const v = side * (15 + tier * 1.6);
      const h = 1 + tier * 0.8;
      box(tx + u, ground, tz + v, 40, h, 1.6, random.pick(woods));
      for (let i = 0; i < 14; i++) seated.push([tx + u - 18.5 + i * 2.8 + random.range(-0.5, 0.5), ground + h, tz + v, side > 0 ? Math.PI : 0]);
    }
    const back = side * 23.4;
    for (const o of [-20, 0, 20]) {
      box(tx + u + o, ground, tz + back, 0.3, 8.2, 0.3, '#3b2c1f');
      box(tx + u + o, ground, tz + side * 14, 0.3, 8.2, 0.3, '#3b2c1f');
    }
    roof(tx + u, ground + 8.2, tz + side * 18.7, 41, 1.8, 10.4, random.pick(['#8c2a22', '#2f4a66', '#c2a15a']));
  }
  let tents = 0;
  for (const end of [-1, 1]) {
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 5; row++) {
        const x = tx + end * (72 + column * 13) + random.range(-2, 2);
        const z = tz + (row - 2) * 27 + random.range(-4, 4);
        const size = random.range(6, 8.5);
        const color = random.pick(cloths);
        const base = terrain.getHeight(x, z) - 0.2;
        drum(x, base, z, size, 2.6, '#d8cbb0');
        kit.add(kit.cone, solid, { x, y: base + 2.6, z, sx: size * 1.15, sy: size * 0.6, sz: size * 1.15, color });
        box(x, base + 2.6 + size * 0.6, z, 0.1, 1.6, 0.1, '#3b2c1f');
        box(x + 0.55, base + 3.4 + size * 0.6, z, 1, 0.6, 0.06, color);
        tents++;
      }
    }
  }
  for (let u = -56; u <= 56; u += 14) {
    for (const v of [-10, 10]) {
      box(tx + u, ground, tz + v, 0.18, 6, 0.18, '#3b2c1f');
      box(tx + u + 0.8, ground + 3.6, tz + v, 1.4, 2.3, 0.06, random.pick(cloths));
    }
  }

  // ---------- Crowd ----------
  // Streets cross in the middle of the statue square, so walkers go round the pedestal.
  function walk({ street, distance, offset }) {
    const p = along(street, distance, offset);
    const [sx, sz] = statueSquare.center;
    const r = Math.hypot(p.x - sx, p.z - sz);
    if (r >= 8) return p;
    const a = r > 0.01 ? Math.atan2(p.z - sz, p.x - sx) : Math.atan2(p.dx, -p.dz);
    return { ...p, x: sx + Math.cos(a) * 8, z: sz + Math.sin(a) * 8 };
  }
  const body = merge([
    { geometry: new THREE.CylinderGeometry(0.2, 0.16, 0.8, 4, 1, true), at: [0, 0.4, 0], rotate: [0, Math.PI / 4, 0], scale: [1.2, 1, 0.8], shade: 0.45 },
    { geometry: cube(), at: [0, 1.12, 0], scale: [0.46, 0.68, 0.27] },
    ...[-0.29, 0.29].map((x) => ({ geometry: cube(), at: [x, 1.12, 0], scale: [0.11, 0.64, 0.14], shade: 0.75 })),
  ]);
  const head = kit.own(new THREE.IcosahedronGeometry(0.15, 0).translate(0, 1.61, 0));
  const bodies = new THREE.InstancedMesh(body, kit.material({ color: 0xffffff, vertexColors: true }), PEOPLE);
  const heads = new THREE.InstancedMesh(head, solid, PEOPLE);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const HEIGHT = 1.75; // model height with the head
  let people = 0;
  const walkers = [];
  const records = [];

  function place(i, x, y, z, yaw, scale) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    heads.setMatrixAt(i, dummy.matrix);
  }
  function person(x, y, z, yaw, color = random.pick(clothes)) {
    if (people >= PEOPLE) return -1;
    const scale = random.range(1.6, 1.85) / HEIGHT;
    const skin = random.pick(skins);
    bodies.setColorAt(people, tint.set(color));
    heads.setColorAt(people, tint.set(skin));
    place(people, x, y, z, yaw, scale);
    records.push({ id: people, x, y, z, yaw, scale, color, skin, guard: color === '#c9a227', walking: false, stride: 0 });
    return people++;
  }

  // Gold cloaks just inside every gate.
  for (const gate of layout.walls.gates) {
    const [gx, gz] = gate.pos;
    const l = Math.hypot(gx, gz);
    const [ix, iz] = [-gx / l, -gz / l];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const depth = 14 + Math.floor(i / 2) * 3;
      const x = gx + ix * depth - iz * side * 6;
      const z = gz + iz * depth + ix * side * 6;
      person(x, paved(x, z), z, Math.atan2(ix, iz), '#c9a227');
    }
  }
  for (const [x, y, z, yaw] of seated) if (random() < 0.8) person(x, y, z, yaw);
  for (const square of layout.squares) {
    for (let i = 0; i < 130; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random.range(0.03, 0.9)) * square.radius;
      const x = square.center[0] + Math.cos(a) * r;
      const z = square.center[1] + Math.sin(a) * r;
      if (square.id === 'statue_square' && r < 8) continue;
      person(x, terrain.getHeight(x, z) + 0.45, z, random() * Math.PI * 2);
    }
  }
  // Everyone left walks the streets, spread by street length.
  const total = streets.reduce((sum, s) => sum + s.length, 0);
  while (people < PEOPLE) {
    let pick = random() * total;
    const street = streets.find((s) => (pick -= s.length) <= 0) ?? streets[0];
    const walker = {
      street,
      distance: random() * street.length,
      offset: random.range(-1, 1) * (street.width / 2 - 3),
      speed: random.range(0.8, 1.5) * (random() < 0.5 ? -1 : 1),
    };
    const p = walk(walker);
    const yaw = Math.atan2(p.dx * walker.speed, p.dz * walker.speed);
    walker.index = person(p.x, paved(p.x, p.z), p.z, yaw);
    walker.scale = random.range(1.6, 1.85) / HEIGHT;
    walker.x = p.x;
    walker.z = p.z;
    walker.person = records[walker.index];
    Object.assign(walker.person, { scale: walker.scale, walking: true });
    walkers.push(walker);
    place(walker.index, p.x, paved(p.x, p.z), p.z, yaw, walker.scale);
  }

  for (const mesh of [bodies, heads]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    kit.group.add(mesh);
  }

  const detail = createDetail(THREE, kit, {
    people: records,
    stalls: stallList,
    carts: cartList,
    // Swaps the simple figure out while the detailed one stands in for it.
    setFar: (p, visible) => place(p.id, p.x, p.y, p.z, p.yaw, visible ? p.scale : 0),
    quality,
    seed,
  });

  return kit.finish({
    update(dt, { camera } = {}) {
      if (!camera) return;
      let moved = false;
      for (const w of walkers) {
        if (Math.hypot(w.x - camera.position.x, camera.position.y, w.z - camera.position.z) > WALK_RANGE) continue;
        w.distance += w.speed * dt;
        if (w.distance < 0 || w.distance > w.street.length) {
          w.speed = -w.speed;
          w.distance = Math.min(w.street.length, Math.max(0, w.distance));
        }
        const p = walk(w);
        w.x = p.x;
        w.z = p.z;
        const y = paved(p.x, p.z);
        const yaw = Math.atan2(p.dx * w.speed, p.dz * w.speed);
        Object.assign(w.person, { x: p.x, y, z: p.z, yaw, stride: w.person.stride + Math.abs(w.speed) * dt });
        place(w.index, p.x, y, p.z, yaw, w.scale);
        moved = true;
      }
      if (detail.update(dt, camera)) moved = true;
      if (moved) bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    },
    counts: { people, walkers: walkers.length, stalls: stallList.length, carts: cartList.length, tents },
  });
}
