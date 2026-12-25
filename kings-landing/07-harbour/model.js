import { createKit, createRandom, walk } from '../shared/kit.js';

// River harbour on the north bank of the Blackwater, between the city wall and the water.
// Few materials and no tiling on purpose: the whole module stays under ten draw calls.
export function createModule(THREE, { layout, terrain, seed = 129 } = {}) {
  const kit = createKit(THREE, 'harbour');
  const random = createRandom(seed);
  const [fromX, toX] = layout.landmarks.harbour.quay_x;
  const gate = layout.walls.gates.find((g) => g.id === 'river_gate');
  const ring = layout.walls.segments[0];
  const DECK = 2.5;
  const CORRIDOR = 18; // half width of the free approach to the River Gate

  const solid = kit.material({ color: 0xffffff });
  const stone = kit.material({ color: 0xffffff, map: kit.blocks(6, 8) });

  // North bank: first water point going south from the city.
  function shore(x) {
    let land = gate.pos[1] - 200;
    let water = land;
    while (!terrain.isWater(x, water)) water += 20;
    land = water - 20;
    for (let i = 0; i < 12; i++) {
      const mid = (land + water) / 2;
      if (terrain.isWater(x, mid)) water = mid;
      else land = mid;
    }
    return water;
  }

  function wallDistance(x, z) {
    let best = Infinity;
    for (let i = 1; i < ring.length; i++) {
      const [ax, az] = ring[i - 1];
      const dx = ring[i][0] - ax;
      const dz = ring[i][1] - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best;
  }
  const inCorridor = (x, margin = 0) => Math.abs(x - gate.pos[0]) < CORRIDOR + margin;

  const box = (x, y, z, sx, sy, sz, color, extra = {}, mat = solid) => kit.add(kit.box, mat, { x, y, z, sx, sy, sz, color, ...extra });
  const post = (x, y, z, d, h, color) => kit.add(kit.cylinder, solid, { x, y, z, sx: d, sy: h, sz: d, color });

  // Gable roof: unit triangular prism, ridge along x.
  const prism = (() => {
    const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 1, 0], d = [-0.5, 1, 0], e = [0.5, 0, -0.5], f = [-0.5, 0, -0.5];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, e, f, d, e, d, c, b, e, c, f, a, d].flat(), 3));
    g.computeVertexNormals();
    return kit.own(g);
  })();
  const roof = (x, y, z, sx, sy, sz, color, ry = 0) => kit.add(prism, solid, { x, y, z, sx, sy, sz, color, ry });

  const woods = ['#6b4f35', '#5c432e', '#765a3d', '#4f3a28'];
  const goods = ['#8a6a43', '#9a7b50', '#6e5438', '#7d6a4c'];

  // ---------- Quay ----------
  const quayLine = [];
  for (let x = fromX; x <= toX; x += 20) quayLine.push([x, shore(x)]);
  walk(quayLine, 10, ({ x, z, dx, dz, length, ry }) => {
    // Local +side points south, into the river. Deck runs from 7 m inland to 6 m over the water.
    const at = (side) => [x - dz * side, z + dx * side];
    const [cx, cz] = at(-0.5);
    box(cx, -4, cz, length + 0.4, DECK + 4, 13, '#a79a84', { ry }, stone);
    const [ex, ez] = at(5.8);
    box(ex, DECK, ez, length + 0.4, 0.4, 0.9, '#8d8270', { ry }, stone);
    if (random() < 0.5 && !inCorridor(x)) post(...[at(4.8)[0], DECK, at(4.8)[1]], 0.7, 1.1, '#3b2c1f');
  });

  // ---------- Piers ----------
  const piers = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    let x = fromX + 60 + ((toX - fromX - 120) * i) / (count - 1) + random.range(-12, 12);
    if (inCorridor(x, 30)) x = gate.pos[0] + Math.sign(x - gate.pos[0] || 1) * (CORRIDOR + 32);
    const length = i % 2 ? random.range(30, 55) : random.range(55, 80);
    const z = shore(x) + 5;
    piers.push({ x, z, length });
    box(x, DECK - 0.6, z + length / 2, 6, 0.6, length, random.pick(woods));
    for (let v = 3; v < length; v += 7.5) {
      for (const side of [-2.7, 2.7]) post(x + side, -5, z + v, 0.7, DECK + 5 + (random() < 0.3 ? 1 : 0), '#3b2c1f');
    }
    for (let n = 0; n < 7; n++) {
      const v = random.range(4, length - 3);
      const side = random.range(-2, 2);
      if (random() < 0.5) post(x + side, DECK, z + v, 1, 1.3, random.pick(goods));
      else box(x + side, DECK, z + v, 1.4, 1.1, 1.4, random.pick(goods), { ry: random() });
    }
  }

  // ---------- Warehouses, between the wall and the quay ----------
  const taken = [];
  const free = (x, z, r) => !inCorridor(x, r) && !terrain.isWater(x, z) && wallDistance(x, z) > r + 12 && z > gate.pos[1] - 140 && taken.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r);
  let warehouses = 0;
  for (let i = 0; i < 4000 && warehouses < 40; i++) {
    const x = random.range(fromX + 20, toX - 20);
    const width = random.range(14, 22);
    const depth = random.range(10, 15);
    const z = shore(x) - random.range(18, 75);
    const r = Math.hypot(width, depth) / 2;
    // Outside the wall only: south of it at this x.
    if (!free(x, z, r) || !outside(x, z)) continue;
    taken.push({ x, z, r });
    warehouses++;
    const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => terrain.getHeight(x + (i * width) / 2, z + (j * depth) / 2)));
    const low = Math.min(...corners) - 0.4;
    const h = random.range(5.5, 8) + Math.max(...corners) - low;
    box(x, low, z, width, h, depth, random.pick(['#b3a288', '#9d8c74', '#c2b093', '#8a7a66']), {}, stone);
    roof(x, low + h, z, width + 1.2, random.range(3, 4), depth + 1.2, random.pick([layout.palette.roof_dark, layout.palette.roof_terracotta, '#5a4636']));
    for (const u of [-width / 4, width / 4]) box(x + u, low, z + depth / 2, 3, 4.2, 0.3, '#2c2018');
  }
  function outside(x, z) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, az] = ring[i - 1];
      const [bx, bz] = ring[i];
      if (az > 800 && bz > 800 && (x - ax) * (x - bx) <= 0 && ax !== bx) return z > az + ((x - ax) / (bx - ax)) * (bz - az);
    }
    return false;
  }

  // ---------- Cranes, stalls, nets and cargo ----------
  for (let i = 0; i < 8; i++) {
    let x = fromX + 110 + i * 235 + random.range(-20, 20);
    if (inCorridor(x, 20)) x += 60;
    const z = shore(x) + 1;
    box(x, DECK, z, 3, 1, 3, '#4f3a28');
    box(x, DECK + 1, z, 0.9, 11, 0.9, '#5c432e');
    box(x, DECK + 11.5, z + 3.5, 0.6, 0.6, 10, '#5c432e', { rx: -0.22 });
    box(x, DECK + 5, z + 8, 0.15, 8.4, 0.15, '#2a2118');
    box(x, DECK + 3.4, z + 8, 1.8, 1.6, 1.8, random.pick(goods));
  }

  const spot = (min, max, r) => {
    for (let i = 0; i < 40; i++) {
      const x = random.range(fromX, toX);
      const z = shore(x) - random.range(min, max);
      if (free(x, z, r) && outside(x, z)) return { x, z, y: terrain.getHeight(x, z) };
    }
    return null;
  };

  for (let i = 0; i < 26; i++) {
    // Most stalls crowd both sides of the River Gate approach.
    let p = null;
    if (i < 16) {
      const x = gate.pos[0] + (i % 2 ? 1 : -1) * (CORRIDOR + 6 + Math.floor(i / 4) * 9);
      const z = shore(x) - (i % 4 < 2 ? 11 : 22);
      if (free(x, z, 3.5)) p = { x, z, y: terrain.getHeight(x, z) };
    } else p = spot(10, 30, 4);
    if (!p) continue;
    taken.push({ x: p.x, z: p.z, r: 3.5 });
    box(p.x, p.y, p.z, 4.4, 1, 1.8, random.pick(woods));
    for (const u of [-2.1, 2.1]) for (const v of [-1.1, 1.1]) post(p.x + u, p.y, p.z + v, 0.18, 2.8, '#3b2c1f');
    roof(p.x, p.y + 2.8, p.z, 5, 0.9, 3, random.pick(['#9c3b30', '#c2a15a', '#4d6b7a', '#d8cbb0']));
    for (let n = 0; n < 7; n++) box(p.x - 1.8 + n * 0.6, p.y + 1, p.z + random.range(-0.5, 0.5), 0.45, 0.18, 1, '#8f9aa0', { ry: random.range(-0.4, 0.4) });
  }

  for (let i = 0; i < 24; i++) {
    const p = spot(9, 40, 4);
    if (!p) continue;
    taken.push({ x: p.x, z: p.z, r: 4 });
    for (const u of [-3, 0, 3]) post(p.x + u, p.y - 0.3, p.z, 0.25, 3, '#4f3a28');
    box(p.x, p.y + 0.9, p.z, 6.2, 1.7, 0.08, '#56503f', { rx: 0.12 });
  }

  for (let i = 0; i < 90; i++) {
    const p = spot(8, 45, 2);
    if (!p) continue;
    const barrels = random() < 0.6;
    const color = random.pick(goods);
    for (let n = 0; n < 5; n++) {
      const u = (n % 3) * 1.3;
      const v = Math.floor(n / 3) * 1.3;
      const y = terrain.getHeight(p.x + u, p.z + v) - 0.1;
      if (barrels) post(p.x + u, y, p.z + v, 1.1, 1.4, color);
      else box(p.x + u, y, p.z + v, 1.2, 1.2, 1.2, color, { ry: random.range(-0.2, 0.2) });
    }
  }

  // ---------- Ships: one merged geometry per type, one instanced mesh each ----------
  const hullMaterial = kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, flatShading: true });

  function shipBuilder() {
    const positions = [];
    const colors = [];
    const tint = new THREE.Color();
    const push = (points, color) => {
      tint.set(color);
      for (const p of points) {
        positions.push(...p);
        colors.push(tint.r, tint.g, tint.b);
      }
    };
    const quad = (a, b, c, d, color) => push([a, b, c, a, c, d], color);
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Euler();
    const v = new THREE.Vector3();
    // A box or cylinder placed by its centre.
    function part(source, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
      matrix.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(rotation.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
      const flat = source.index ? source.toNonIndexed() : source.clone();
      const array = flat.attributes.position;
      const points = [];
      for (let i = 0; i < array.count; i++) points.push(v.fromBufferAttribute(array, i).applyMatrix4(matrix).toArray());
      push(points, color);
      flat.dispose();
    }
    function hull(length, beam, freeboard, sheer, color, deck) {
      const stations = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10 - 0.5;
        const w = (beam / 2) * Math.max(0.04, 1 - Math.abs(2 * t) ** 3);
        const top = freeboard + sheer * (2 * t) ** 4;
        const x = t * length;
        stations.push([[x, top, -w], [x, 0.1, -w * 0.82], [x, -1.3, 0], [x, 0.1, w * 0.82], [x, top, w]]);
      }
      for (let i = 1; i < stations.length; i++) {
        const a = stations[i - 1];
        const b = stations[i];
        for (let k = 1; k < 5; k++) quad(a[k - 1], b[k - 1], b[k], a[k], color);
        const inner = (s, side) => [s[0][0], freeboard - 0.35, s[side][2] * 0.96];
        quad(inner(a, 0), inner(b, 0), inner(b, 4), inner(a, 4), deck);
      }
      for (const end of [stations[0], stations[10]]) for (let k = 2; k < 5; k++) push([end[0], end[k - 1], end[k]], color);
    }
    function build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      return kit.own(g);
    }
    return { part, hull, quad, push, build };
  }

  const unitBox = kit.own(new THREE.BoxGeometry(1, 1, 1));
  const pole = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 7));

  function galley() {
    const s = shipBuilder();
    s.hull(38, 6.4, 2.2, 2.2, '#4a3022', '#8a6b45');
    s.part(unitBox, 0, 1.75, 3.15, 27, 0.35, 0.25, '#8c2a22');
    s.part(unitBox, 0, 1.75, -3.15, 27, 0.35, 0.25, '#8c2a22');
    for (let x = -12; x <= 12; x += 2.4) for (const side of [-1, 1]) s.part(unitBox, x, 0.9, side * 4.1, 0.18, 0.18, 4, '#9a7a52', side * 0.42);
    s.part(unitBox, -14, 3.1, 0, 6, 1.8, 4, '#5c3b28');
    s.part(unitBox, 20.2, 0.5, 0, 3.5, 0.5, 0.5, '#5a4a3a');
    for (const [x, h] of [[4, 17], [-7, 13]]) {
      s.part(pole, x, 1.8 + h / 2, 0, 0.55, h, 0.55, '#6b4f35');
      s.part(pole, x, h, 0, 0.3, 12, 0.3, '#5c432e', Math.PI / 2);
      s.part(pole, x, h - 0.6, 0, 1.1, 10.5, 1.1, '#cdbf9f', Math.PI / 2);
    }
    return s.build();
  }

  function cog() {
    const s = shipBuilder();
    s.hull(22, 7.5, 3, 1.4, '#5a3d28', '#8f7049');
    for (const [x, h, w] of [[-8, 2.4, 5], [8.2, 1.6, 4]]) {
      s.part(unitBox, x, 2.7 + h / 2, 0, 4.6, h, w, '#6e4a30');
      for (const side of [-1, 1]) s.part(unitBox, x, 2.95 + h, (side * w) / 2, 4.6, 0.5, 0.25, '#4a3022');
    }
    s.part(pole, 0.5, 10.5, 0, 0.6, 17, 0.6, '#6b4f35');
    s.part(pole, 0.5, 15.5, 0, 0.35, 10, 0.35, '#5c432e', Math.PI / 2);
    s.part(pole, 0.5, 14.8, 0, 1.3, 9, 1.3, '#d6c7a4', Math.PI / 2);
    s.part(pole, 0.5, 18.2, 0, 1.6, 1, 1.6, '#4a3022');
    s.part(unitBox, 4, 3.1, 1.4, 1.8, 1, 1.8, '#9a7b50');
    s.part(unitBox, -3, 3.1, -1.6, 1.6, 1, 1.6, '#7d6a4c');
    return s.build();
  }

  function boat() {
    const s = shipBuilder();
    s.hull(7.5, 2.6, 0.9, 0.5, '#6b4a30', '#8a6b45');
    for (const x of [-1.6, 0.8]) s.part(unitBox, x, 0.8, 0, 0.4, 0.12, 2.2, '#4f3a28');
    s.part(pole, 1.4, 2.6, 0, 0.18, 4.2, 0.18, '#5c432e');
    for (const side of [-1, 1]) s.part(unitBox, -0.6, 0.95, side * 0.6, 3.6, 0.1, 0.14, '#9a7a52', 0, side * 0.12);
    return s.build();
  }

  const fleet = { galley: [], cog: [], boat: [] };
  const afloat = [];
  // A ship fits if the whole hull is over water, clear of piers and of other ships.
  function moor(type, x, z, yaw, length, beam) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const circles = [];
    const n = Math.max(1, Math.ceil(length / beam));
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * length;
      circles.push({ x: x + c * u, z: z - s * u, r: beam / 2 });
    }
    const wet = circles.every((o) => terrain.isWater(o.x, o.z - o.r) && o.z - o.r > shore(o.x) + 6);
    const clear = circles.every((o) => afloat.every((p) => Math.hypot(o.x - p.x, o.z - p.z) > o.r + p.r) && piers.every((p) => Math.abs(o.x - p.x) > 3 + o.r || o.z - o.r > p.z + p.length || o.z + o.r < p.z));
    if (!wet || !clear) return false;
    afloat.push(...circles);
    fleet[type].push({ x, z, yaw, phase: random.range(0, Math.PI * 2) });
    return true;
  }

  function fill(type, total, nominal, beam, [min, max], sites) {
    for (let i = 0; i < 3000 && fleet[type].length < total; i++) {
      const length = random.range(min, max);
      const scale = length / nominal;
      const site = sites(length, beam * scale, fleet[type].length, i);
      if (site && moor(type, site.x, site.z, site.yaw, length, beam * scale)) fleet[type][fleet[type].length - 1].scale = scale;
    }
  }
  const berth = (length, width) => {
    const pier = random.pick(piers);
    const side = random() < 0.5 ? -1 : 1;
    return { x: pier.x + side * (3.6 + width / 2), z: pier.z + length / 2 + random.range(3, 10), yaw: (random() < 0.5 ? 1 : -1) * (Math.PI / 2) };
  };
  const stream = (near, far) => () => {
    const x = random.range(fromX - 100, toX + 100);
    return { x, z: shore(x) + random.range(near, far), yaw: random.range(-0.25, 0.25) + (random() < 0.5 ? Math.PI : 0) };
  };
  // Moor most big ships at the piers; the last few lie out on the river.
  fill('galley', 11, 38, 8, [30, 45], berth);
  fill('galley', 14, 38, 8, [30, 45], stream(130, 280));
  fill('cog', 9, 22, 7.5, [18, 26], berth);
  fill('cog', 12, 22, 7.5, [18, 26], stream(110, 300));
  fill('boat', 40, 7.5, 2.6, [5, 10], stream(9, 22));
  fill('boat', 60, 7.5, 2.6, [5, 10], stream(40, 320));

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const ships = Object.entries({ galley: galley(), cog: cog(), boat: boat() }).map(([type, geometry]) => {
    const mesh = new THREE.InstancedMesh(geometry, hullMaterial, fleet[type].length);
    mesh.name = type;
    mesh.castShadow = mesh.receiveShadow = true;
    kit.group.add(mesh);
    return { mesh, list: fleet[type], roll: type === 'boat' ? 0.07 : 0.025 };
  });

  function bob(time) {
    for (const { mesh, list, roll } of ships) {
      list.forEach((ship, i) => {
        dummy.position.set(ship.x, Math.sin(time * 0.9 + ship.phase) * 0.18, ship.z);
        dummy.rotation.set(Math.sin(time * 0.7 + ship.phase * 1.7) * roll, ship.yaw, Math.sin(time * 0.55 + ship.phase) * 0.012);
        dummy.scale.setScalar(ship.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  bob(0);
  ships.forEach(({ mesh }) => mesh.computeBoundingSphere());

  return kit.finish({
    update(dt, { time = 0 } = {}) {
      bob(time);
    },
    shipCounts: Object.fromEntries(Object.entries(fleet).map(([type, list]) => [type, list.length])),
    pierCount: piers.length,
    warehouseCount: warehouses,
  });
}
