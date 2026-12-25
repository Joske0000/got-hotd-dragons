// The fishing village below Cinderhold: black stone houses under turf, a mole, landing stages, boats and drying racks.
import { createKit, createRandom, walk } from '../../../kings-landing/shared/kit.js';
import { createNear, between } from '../../../kings-landing/shared/near.js';
import { createShips } from '../../../kings-landing/07-harbour/ships.js';
import { createLife } from './life.js';
import { createShapes, dice } from './shapes.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 73 } = {}) {
  const kit = createKit(THREE, 'cinderhold-harbour');
  const random = createRandom(seed);
  const { hex, taper, face } = createShapes(THREE, kit);
  const { harbour, road } = layout;
  const [hx, hz] = harbour.basin;
  const [vx, vz] = harbour.village;
  const stone = kit.masonry({ color: '#645f67' }, { course: 0.3, weather: 1, moss: 1.5 });
  const pale = kit.masonry({ color: '#a29a90' }, { course: 0.3, weather: 1 });
  const dark = kit.masonry({ color: '#47434a' }, { course: 0.9, weather: 1, moss: 9 });
  const wood = kit.planks({ color: '#7a6350' });
  const tarred = kit.planks({ color: '#463a33' });
  const slate = kit.roofing({ color: '#646a72' }, { size: 4 });
  const turf = kit.shade(kit.material({ color: '#565c36' }), { weather: 1 });
  const glass = kit.glow({ color: '#1a1512', emissive: '#ffa552' });
  const { pane } = kit.lancet();
  const add = (geometry, mat, x, y, z, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x, y, z, sx, sy, sz, ...extra });
  const ground = terrain.getHeight;

  // ---------- Houses in loose rows round the harbour, gables to the water ----------
  const houses = [];
  const near = [];
  function house(x, z, a, w, d) {
    const reach = Math.hypot(w, d) / 2 + 2;
    if (houses.some((o) => Math.hypot(o.x - x, o.z - z) < o.reach + reach - 1)) return false;
    if (terrain.toLine(road, x, z)[0] < 5 + reach * 0.75) return false;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ground(x + (Math.cos(a) * u * w) / 2 + (Math.sin(a) * v * d) / 2, z - (Math.sin(a) * u * w) / 2 + (Math.cos(a) * v * d) / 2));
    const [low, high] = [Math.min(...corners), Math.max(...corners)];
    if (low < 2.4 || high - low > 3.2) return false;
    const kind = random();
    const wall = kind < 0.72 ? stone : pale;
    const cap = random() < 0.62 ? turf : slate;
    const h = 2.9 + random() * 1.3 + (kind > 0.9 ? 2.4 : 0);
    const y = high;
    const rise = d * random.range(0.42, 0.55);
    add(kit.box, dark, x, low - 1.5, z, w + 0.7, y - low + 2.1, d + 0.7, { ry: a });
    add(kit.box, wall, x, y, z, w, h, d, { ry: a });
    add(kit.prism, wall, x, y + h, z, w - 0.2, rise, d, { ry: a });
    kit.gable(cap, { x, y: y + h - 0.2, z, w: w + 0.9, d: d + 1.3, rise: rise + 0.45, ry: a, thick: cap === turf ? 0.5 : 0.24 });
    const at = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
    const [cx, cz] = at(w * (random() < 0.5 ? -0.32 : 0.32), 0);
    add(kit.box, wall, cx, y + h, cz, 1.1, rise + 1.5, 1.1, { ry: a });
    for (const s of [-1, 1]) {
      const n = Math.max(1, Math.floor(w / 3.4));
      for (let i = 0; i < n; i++) {
        const [px, pz] = at(((i + 0.5) / n - 0.5) * w, (s * d) / 2);
        const door = s > 0 && i === Math.floor(n / 2);
        const b = a + (s > 0 ? 0 : Math.PI);
        if (door) add(kit.box, tarred, px, y, pz, 1.2, 2.15, 0.24, { ry: b });
        else {
          add(kit.box, wood, px, y + 0.95, pz, 1.15, 1.2, 0.2, { ry: b });
          add(kit.box, glass, px, y + 1.06, pz, 0.85, 0.96, 0.3, { ry: b, shadow: false });
        }
      }
    }
    houses.push({ x, z, reach });
    near.push({ x, y, z, at, w, d, a });
    return true;
  }
  for (let i = 0; i < 2600 && houses.length < 64; i++) {
    const a = random.range(-0.35, 2.75);
    const r = harbour.radius + 24 + random() ** 1.5 * 170;
    const [x, z] = [hx + Math.sin(a) * r, hz + Math.cos(a) * r];
    if (Math.hypot(x - vx, z - vz) > 190) continue;
    const turn = random() < 0.7 ? a + Math.PI / 2 : a;
    house(x, z, turn + random.range(-0.14, 0.14), random.range(7, 13), random.range(5.2, 7));
  }

  // ---------- Hall of the harbour master, six-sided like the castle ----------
  {
    const [x, z] = harbour.tower;
    const y = Math.max(2, ground(x, z));
    add(hex, dark, x, y - 6, z, 15, 8, 15);
    add(taper, stone, x, y, z, 12, 19, 12);
    add(hex, pale, x, y + 18.6, z, 12.6, 0.8, 12.6);
    add(kit.spire(6), slate, x, y + 19.4, z, 13.4, 10, 13.4);
    for (let k = 0; k < 6; k++) for (const h of [5, 11.5]) add(pane, glass, x + Math.sin(face(k)) * 4.9, y + h, z + Math.cos(face(k)) * 4.9, 0.8, 2.4, 0.3, { ry: face(k), shadow: false });
  }

  // ---------- Mole of basalt blocks with a light at the end ----------
  let last = null;
  walk(harbour.mole, 5, ({ x, z, dx, dz, length, ry }) => {
    add(kit.box, dark, x, -11, z, length + 0.3, 13.4, 9, { ry });
    add(kit.box, stone, x - dz * 3.7, 2.2, z + dx * 3.7, length + 0.2, 1.5, 1.4, { ry });
    for (let k = 0; k < 3; k++) {
      const o = 6 + 4 * random();
      add(hex, dark, x - dz * o + dx * random.range(-2, 2), -10, z + dx * o + dz * random.range(-2, 2), random.range(2.4, 4), random.range(9.5, 13), random.range(2.4, 4), { ry: random() });
    }
    last = [x + (dx * length) / 2, z + (dz * length) / 2];
  });
  add(hex, dark, last[0], -11, last[1], 16, 14, 16);
  add(taper, pale, last[0], 3, last[1], 6, 12, 6);
  add(hex, dark, last[0], 15, last[1], 7.4, 0.8, 7.4);
  add(kit.cylinder, kit.material({ color: '#1a0c06', emissive: '#ff9a3c', emissiveIntensity: 2.2 }), last[0], 15.8, last[1], 2.8, 2, 2.8, { shadow: false });
  for (let k = 0; k < 6; k++) add(kit.box, dark, last[0] + Math.sin(k * 1.0472) * 2.6, 15.8, last[1] + Math.cos(k * 1.0472) * 2.6, 0.5, 2.6, 0.5);
  add(kit.spire(6), slate, last[0], 18.2, last[1], 7.6, 3.4, 7.6);

  // ---------- Quay and landing stages ----------
  const DECK = 2.1;
  const piers = [];
  for (const a of harbour.piers) {
    const [dx, dz] = [-Math.sin(a), -Math.cos(a)];
    // From the first dry point on this ray out into the basin.
    let r = 60;
    while (r < 260 && ground(hx - dx * r, hz - dz * r) < 1.6) r += 1;
    const from = [hx - dx * (r + 4), hz - dz * (r + 4)];
    const length = 62 + 12 * dice(a * 9);
    const ry = -Math.atan2(dz, dx);
    for (let d = 0; d < length; d += 3) {
      const [x, z] = [from[0] + dx * d, from[1] + dz * d];
      add(kit.box, wood, x, DECK - 0.3, z, 3.06, 0.3, 4.2, { ry });
      if (d % 6 === 0) for (const s of [-1, 1]) add(kit.cylinder, tarred, x - dz * s * 2, -9, z + dx * s * 2, 0.45, 9 + DECK + (d % 12 ? 0 : 1.1), 0.45);
    }
    piers.push({ from, dx, dz, length, ry });
  }

  // ---------- Boats ----------
  const hull = kit.planks({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }, { size: 5, weather: 0, local: true });
  const fleet = { boat: [], cog: [], cog_sailing: [] };
  const taken = [];
  function float(type, x, z, yaw, scale = 1) {
    const r = type === 'boat' ? 4 : 11;
    if (taken.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r) || ground(x, z) > (type === 'boat' ? -1.2 : -3)) return;
    taken.push({ x, z, r: r * 0.8 });
    fleet[type].push({ x, z, yaw, scale, phase: random() * 6.28 });
  }
  piers.forEach(({ from, dx, dz, length, ry }, i) => {
    for (const s of [-1, 1]) {
      if ((i + (s > 0 ? 1 : 0)) % 3 === 0) float('cog', from[0] + dx * (length - 13) - dz * s * 6.8, from[1] + dz * (length - 13) + dx * s * 6.8, ry);
      for (let d = 22; d < length; d += 9.5) float('boat', from[0] + dx * d - dz * s * 4, from[1] + dz * d + dx * s * 4, ry + (random() < 0.5 ? Math.PI : 0), random.range(0.9, 1.25));
    }
  });
  for (let i = 0; i < 260 && fleet.boat.length < 44; i++) float('boat', hx + random.range(-560, 110), hz + random.range(-190, 190), random() * 6.28, random.range(0.85, 1.25));
  float('cog_sailing', hx - 420, hz - 60, 2.9);
  float('cog_sailing', hx - 640, hz + 210, 0.4);
  // A few lie on the beach.
  for (let i = 0; i < 90; i++) {
    const a = random.range(-0.3, 2.7);
    for (let r = harbour.radius * 0.7; r < 240; r += 2) {
      const [x, z] = [hx + Math.sin(a) * r, hz + Math.cos(a) * r];
      const h = ground(x, z);
      if (h < 1.5) continue;
      if (h < 3 && fleet.boat.filter((b) => b.beached).length < 11 && taken.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + 5) && piers.every((p) => Math.abs((x - p.from[0]) * p.dz - (z - p.from[1]) * p.dx) > 6)) {
        taken.push({ x, z, r: 4 });
        fleet.boat.push({ x, z, yaw: -a + Math.PI / 2 + random.range(-0.3, 0.3), scale: 1, phase: 0, beached: h + 0.35 });
      }
      break;
    }
  }
  const types = createShips(THREE, kit);
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const crews = Object.entries(fleet).map(([name, list]) => {
    const [far, close] = types[name].map((geometry) => {
      const mesh = new THREE.InstancedMesh(geometry, hull, Math.max(1, list.length));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      kit.group.add(mesh);
      return mesh;
    });
    return { list, far, close, roll: name === 'boat' ? 0.06 : 0.022 };
  });
  function bob(time, camera) {
    for (const { list, far, close, roll } of crews) {
      far.count = close.count = 0;
      for (const b of list) {
        const swell = b.beached ? 0 : 1;
        dummy.position.set(b.x, b.beached ?? Math.sin(time * 0.9 + b.phase) * 0.16, b.z);
        dummy.rotation.set(b.beached ? 0.16 : Math.sin(time * 0.7 + b.phase * 1.7) * roll, b.yaw, swell * Math.sin(time * 0.55 + b.phase) * 0.012);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        const mesh = camera && Math.hypot(camera.position.x - b.x, camera.position.y, camera.position.z - b.z) < 170 ? close : far;
        mesh.setMatrixAt(mesh.count++, dummy.matrix);
      }
      far.instanceMatrix.needsUpdate = close.instanceMatrix.needsUpdate = true;
    }
  }
  bob(0);

  // ---------- Close up: nets, fish on racks, barrels, peat stacks, walls ----------
  const plain = kit.material({ color: 0xffffff });
  const detail = createNear(THREE, kit, {
    radius: 120,
    quality,
    pools: {
      bar: { geometry: kit.cylinder, material: wood, capacity: 2600, shadow: true },
      box: { geometry: kit.box, material: plain, capacity: 3200, shadow: true },
      stone: { geometry: hex, material: stone, capacity: 1600, shadow: true },
    },
  });
  near.forEach(({ x, y, z, at, w, d, a }, i) => {
    detail.add(x, y, z, (put, r) => {
      const spot = (u, v) => {
        const [px, pz] = at(u, v);
        return [px, ground(px, pz), pz];
      };
      // Corner stones, a bench under the window, a fence round a patch of kale.
      for (const u of [-1, 1]) for (const v of [-1, 1]) for (let k = 0; k < 6; k++) {
        const [qx, qz] = at((u * w) / 2 - (k % 2 ? u * 0.18 : 0), (v * d) / 2 - (k % 2 ? 0 : v * 0.18));
        put('box', { x: qx, y: y + k * 0.48, z: qz, sx: k % 2 ? 0.75 : 0.42, sy: 0.45, sz: k % 2 ? 0.42 : 0.75, ry: a, color: r.pick(['#8d8780', '#a29a90', '#79736e']) });
      }
      for (const [u, h] of [[0.75, 0], [-0.75, 0], [0, 2.15]]) put('box', { x: at(u, d / 2 + 0.05)[0], y: y + h, z: at(u, d / 2 + 0.05)[1], sx: h ? 1.85 : 0.22, sy: h ? 0.25 : 2.2, sz: 0.36, ry: a, color: '#5a4736' });
      const seat = spot(w * 0.3, d / 2 + 0.7);
      put('box', { x: seat[0], y: seat[1] + 0.4, z: seat[2], sx: 1.7, sy: 0.09, sz: 0.42, ry: a, color: '#7a6350' });
      for (const u of [-0.65, 0.65]) put('box', { x: at(w * 0.3 + u, d / 2 + 0.7)[0], y: seat[1] - 0.2, z: at(w * 0.3 + u, d / 2 + 0.7)[1], sx: 0.1, sy: 0.62, sz: 0.36, ry: a, color: '#5a4736' });
      if (i % 3 === 0) {
        const plot = (u, v) => spot(u, -d / 2 - 4.4 + v);
        const ring = [[-3.6, -2.8], [3.6, -2.8], [3.6, 2.6], [-3.6, 2.6]];
        ring.forEach(([u0, v0], n) => {
          const [u1, v1] = ring[(n + 1) % 4];
          for (let k = 0; k < 12; k++) {
            const [px, py, pz] = plot(u0 + ((u1 - u0) * k) / 12, v0 + ((v1 - v0) * k) / 12);
            put('bar', { x: px, y: py - 0.2, z: pz, sx: 0.09, sy: r.range(1.05, 1.3), sz: 0.09, rz: r.range(-0.05, 0.05) });
          }
          for (const h of [0.35, 0.8]) {
            const [p, q] = [plot(u0, v0), plot(u1, v1)];
            put('bar', between([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], 0.07));
          }
        });
        for (let k = 0; k < 40; k++) {
          const [px, py, pz] = plot(-3 + (k % 10) * 0.67, -2.1 + Math.floor(k / 10) * 1.3);
          const size = r.range(0.35, 0.6);
          for (const turn of [0, 1.05]) put('box', { x: px, y: py + 0.02, z: pz, sx: size, sy: size * 0.7, sz: size * 0.45, ry: turn + k, color: r.pick(['#4d6b3a', '#5f7d44', '#3f5a34']) });
        }
      }
      // Door step, barrels and peat by the wall.
      const [sx, sz] = at(0, d / 2 + 0.9);
      put('stone', { x: sx, y: ground(sx, sz) - 0.4, z: sz, sx: 1.9, sy: 0.6, sz: 1.5, ry: a });
      for (let k = 0; k < 3; k++) {
        const [bx, bz] = at(-w / 2 + 0.9 + k * 0.9, d / 2 + 0.8);
        put('bar', { x: bx, y: ground(bx, bz) - 0.2, z: bz, sx: 0.7, sy: r.range(0.9, 1.2), sz: 0.7 });
      }
      for (let k = 0; k < 14; k++) {
        const [bx, bz] = at(w / 2 - 0.6 - (k % 5) * 0.42, -d / 2 - 0.6);
        put('box', { x: bx, y: ground(bx, bz) - 0.1 + Math.floor(k / 5) * 0.28, z: bz, sx: 0.4, sy: 0.27, sz: 0.8, ry: a + r.range(-0.1, 0.1), color: '#3d2e24' });
      }
      if (i % 2) return;
      // A rack with split fish.
      const [u0, u1, v] = [-2.6, 2.6, d / 2 + 5];
      const ends = [u0, u1].map((u) => at(u, v)).map(([px, pz]) => [px, ground(px, pz), pz]);
      for (const [px, py, pz] of ends) put('bar', { x: px, y: py - 0.2, z: pz, sx: 0.13, sy: 2.3, sz: 0.13 });
      for (const h of [1.2, 2]) {
        const [p, q] = ends.map(([px, py, pz]) => [px, py + h, pz]);
        put('bar', between(p, q, 0.07));
        for (let k = 1; k < 13; k++) put('box', { x: p[0] + ((q[0] - p[0]) * k) / 13, y: p[1] + ((q[1] - p[1]) * k) / 13 - 0.6, z: p[2] + ((q[2] - p[2]) * k) / 13, sx: 0.2, sy: 0.55, sz: 0.05, ry: a + r.range(-0.4, 0.4), color: r.pick(['#c9bba2', '#b7a78e', '#d5cbb8']) });
      }
    });
  });
  piers.forEach(({ from, dx, dz, length, ry }) => {
    for (let d = 8; d < length; d += 14) {
      const [x, z] = [from[0] + dx * d, from[1] + dz * d];
      detail.add(x, DECK, z, (put, r) => {
        for (let k = 0; k < 4; k++) put(k % 2 ? 'box' : 'bar', { x: x + r.range(-3, 3) * dx - dz * 1.4, y: DECK, z: z + r.range(-3, 3) * dz + dx * 1.4, sx: 0.7, sy: r.range(0.5, 1), sz: 0.7, ry: ry + r(), color: r.pick(['#8a6f50', '#6f5a44', '#a08a6a']) });
      });
    }
  });

  // ---------- People and sheep ----------
  const free = (x, z, r) => ground(x, z) > 2.2 && houses.every((o) => Math.hypot(o.x - x, o.z - z) > o.reach + r);
  const some = (count, r, make, from = 20, to = 190) => {
    const list = [];
    for (let i = 0; i < count * 40 && list.length < count; i++) {
      const [a, d] = [random.range(-0.35, 2.75), harbour.radius + random.range(from, to)];
      const [x, z] = [hx + Math.sin(a) * d, hz + Math.cos(a) * d];
      if (free(x, z, r) && list.every((o) => Math.hypot((o.x ?? o[0]) - x, (o.z ?? o[1]) - z) > r)) list.push(make(x, z, a));
    }
    return list;
  };
  const shore = Array.from({ length: 16 }, (_, k) => [hx + Math.sin(-0.2 + k * 0.18) * (harbour.radius + 17), hz + Math.cos(-0.2 + k * 0.18) * (harbour.radius + 17)]).filter(([x, z]) => ground(x, z) > 1.8);
  const people = createLife(THREE, kit, {
    ground: (x, z) => Math.max(ground(x, z), 0.4),
    routes: [shore, ...(near.length > 2 ? [[near[0].at(0, near[0].d / 2 + 3), near[2].at(0, near[2].d / 2 + 3)]] : [])],
    perRoute: { low: 10, medium: 20, high: 28, extreme: 36 }[quality] ?? 20,
    standing: [
      ...some(46, 2, (x, z) => ({ x, z })),
      ...near.filter((_, i) => i % 3 === 1).map(({ at, w, d, a }) => ({ x: at(w * 0.2, d / 2 + 1.6)[0], z: at(w * 0.2, d / 2 + 1.6)[1], yaw: a })),
      ...piers.flatMap(({ from, dx, dz, length }) => [18, 34, 50].filter((d) => d < length).map((d) => ({ x: from[0] + dx * d, z: from[1] + dz * d, y: DECK }))),
    ],
    stalls: some(9, 6, (x, z, a) => ({ x, z, ry: a }), 12, 40),
    carts: some(8, 6, (x, z, a) => ({ x, z, ry: a + 1.2 }), 16, 120),
    flock: some(60, 3, (x, z) => [x, z], 90, 260),
    quality,
    seed: 61,
  });

  return kit.finish({
    peopleCount: people.count,
    houseCount: houses.length,
    boatCount: Object.values(fleet).flat().length,
    update(dt, { camera, time = 0 } = {}) {
      bob(time, camera);
      detail.update(camera);
      if (camera) people.update(dt, camera);
    },
  });
}
