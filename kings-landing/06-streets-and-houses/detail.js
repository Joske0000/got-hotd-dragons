// Near-camera detail for the houses: window frames and shutters, doors, timber framing, tile courses
// and clutter. The simple houses stay as they are; this layer is laid over the ones close to where the
// camera looks, and is empty (no draw calls) from high up.
import { createRandom } from '../shared/kit.js';

const MAX_HEIGHT = 90; // camera height above ground where detail switches off
const CELL = 40;

export function createDetail(THREE, kit, terrain, houses, { quality = 'medium', seed = 129 } = {}) {
  const radius = { low: 70, medium: 105, high: 150 }[quality] ?? 105;

  // ---------- Parts ----------
  // A box without its back face: everything here is stuck onto a wall.
  function relief(parts) {
    const position = [];
    const color = [];
    for (const [x0, x1, y0, y1, depth, shade] of parts) {
      const a = [x0, y0, depth], b = [x1, y0, depth], c = [x1, y1, depth], d = [x0, y1, depth];
      const e = [x0, y0, 0], f = [x1, y0, 0], g = [x1, y1, 0], h = [x0, y1, 0];
      for (const [p, q, r, s, side] of [[a, b, c, d, 1], [e, a, d, h, 0.75], [b, f, g, c, 0.75], [d, c, g, h, 1.1], [e, f, b, a, 0.55]]) {
        for (const v of [p, q, r, p, r, s]) {
          position.push(...v);
          color.push(shade * side, shade * side, shade * side);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    g.computeVertexNormals();
    return kit.own(g);
  }
  // Unit window opening: x and y in [-0.5, 0.5], sticking out along +z (metres).
  const windowGeometry = relief([
    [-0.64, 0.64, 0.5, 0.63, 0.2, 1],
    [-0.68, 0.68, -0.63, -0.5, 0.3, 0.9],
    [-0.61, -0.5, -0.5, 0.5, 0.15, 1],
    [0.5, 0.61, -0.5, 0.5, 0.15, 1],
    [-0.04, 0.04, -0.5, 0.5, 0.07, 0.5],
    [-0.5, 0.5, 0.08, 0.15, 0.07, 0.5],
    [-1.12, -0.63, -0.52, 0.52, 0.1, 0.62],
    [0.63, 1.12, -0.52, 0.52, 0.1, 0.62],
  ]);
  // Unit door: x in [-0.5, 0.5], y in [0, 1].
  const doorGeometry = relief([
    [-0.46, -0.17, 0, 0.94, 0.08, 0.62],
    [-0.15, 0.15, 0, 0.94, 0.08, 0.5],
    [0.17, 0.46, 0, 0.94, 0.08, 0.62],
    [-0.62, -0.47, 0, 1, 0.18, 1],
    [0.47, 0.62, 0, 1, 0.18, 1],
    [-0.68, 0.68, 0.95, 1.07, 0.22, 1],
    [-0.7, 0.7, -0.06, 0.04, 0.55, 1.3],
  ]);

  const flat = (params) => kit.material({ color: 0xffffff, ...params });
  function pool(geometry, material, capacity, shadow = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    kit.group.add(mesh);
    return mesh;
  }
  const pools = {
    window: pool(windowGeometry, flat({ vertexColors: true }), 5000),
    door: pool(doorGeometry, flat({ vertexColors: true }), 700),
    beam: pool(kit.own(new THREE.BoxGeometry(1, 1, 1)), flat(), 18000, true),
    barrel: pool(kit.own(new THREE.CylinderGeometry(0.42, 0.42, 1, 8).translate(0, 0.5, 0)), flat(), 600, true),
  };

  // ---------- Placement ----------
  const grid = new Map();
  houses.forEach((house, index) => {
    house.index = index;
    const key = `${Math.floor(house.x / CELL)},${Math.floor(house.z / CELL)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(house);
  });
  function near(x, z, r, visit) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) grid.get(`${i},${j}`)?.forEach(visit);
    }
  }
  function covered(x, z, self) {
    let hit = false;
    near(x, z, 10, (o) => {
      if (hit || o === self) return;
      const c = Math.cos(o.angle);
      const s = Math.sin(o.angle);
      const u = (x - o.x) * c - (z - o.z) * s;
      const v = (x - o.x) * s + (z - o.z) * c;
      hit = Math.abs(u) < o.width / 2 && Math.abs(v) < o.depth / 2;
    });
    return hit;
  }

  const FACES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  // Faces not leaning against a neighbour; worked out once per house.
  function openFaces(house) {
    house.open ??= FACES.filter((face) => {
      const a = house.angle + face;
      const reach = (face % Math.PI === 0 ? house.depth : house.width) / 2 + 0.9;
      return !covered(house.x + Math.sin(a) * reach, house.z + Math.cos(a) * reach, house);
    });
    return house.open;
  }

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color();

  function emit(name, parent, x, y, z, sx, sy, sz, color, rx = 0, rz = 0) {
    const mesh = pools[name];
    if (mesh.count >= mesh.instanceMatrix.count) return;
    local.compose(position.set(x, y, z), quaternion.setFromEuler(euler.set(rx, 0, rz)), scale.set(sx, sy, sz));
    mesh.setMatrixAt(mesh.count, matrix.multiplyMatrices(parent, local));
    mesh.setColorAt(mesh.count, tint.set(color));
    mesh.count++;
  }

  const woods = ['#5a3f2a', '#4a3424', '#6b4c30', '#3f2e22'];
  const shutters = ['#6b4c30', '#7a3b2c', '#46584a', '#3f4f66', '#8a6a3a', '#5a3f2a'];
  const stonework = ['#9a8e7b', '#8b8072', '#a89b86'];
  const cloths = ['#9c3b30', '#c2a15a', '#4d6b7a', '#d8cbb0', '#6e7a45'];
  const faceBase = new THREE.Matrix4();
  const turn = new THREE.Matrix4();

  function dress(house, cameraX, cameraZ) {
    const random = createRandom(seed * 31 + house.index);
    const { width, depth, angle, y, h, rise, storeys, slum, hip } = house;
    const wall = h + 0.4;
    const painted = storeys > 2 ? 3 : 2; // matches the facade texture
    const timber = random() < (slum ? 0.8 : 0.55);
    const wood = random.pick(woods);
    const shutter = random.pick(shutters);
    const stone = random.pick(stonework);
    base.makeRotationAxis(up, angle).setPosition(house.x, y, house.z);

    for (const face of openFaces(house)) {
      const long = face % Math.PI === 0;
      const length = long ? width : depth;
      const out = (long ? depth : width) / 2;
      const a = angle + face;
      // Only faces turned towards the camera.
      if (Math.sin(a) * (cameraX - house.x - Math.sin(a) * out) + Math.cos(a) * (cameraZ - house.z - Math.cos(a) * out) <= 0) continue;
      turn.makeRotationY(face);
      faceBase.multiplyMatrices(base, turn);
      const floor = wall / painted;
      for (let s = 0; s < painted; s++) {
        const sill = wall - floor * (s + 0.7);
        for (const u of [-0.301, -0.004, 0.293]) {
          if (s === painted - 1 && u === -0.004) continue;
          emit('window', faceBase, u * length, sill + floor * 0.21, out, length * 0.117, floor * 0.42, 1, shutter);
        }
        // Storey band.
        emit('beam', faceBase, 0, wall - floor * s - 0.1, out + 0.08, length + 0.2, 0.2, 0.16, timber ? wood : stone);
      }
      emit('door', faceBase, -0.004 * length, 0.4, out, Math.min(1.5, length * 0.17), floor * 0.66 - 0.4, 1, wood);
      // Stone plinth, tall enough to meet sloping ground.
      for (const side of [-1, 1]) emit('beam', faceBase, side * length * 0.3, 0.55, out + 0.09, length * 0.4, 1.1, 0.18, stone);
      for (const side of [-1, 1]) {
        const corner = side * (length / 2 - 0.1);
        if (timber) {
          emit('beam', faceBase, corner, wall / 2, out + 0.07, 0.24, wall, 0.14, wood);
          emit('beam', faceBase, side * length * 0.152, wall / 2, out + 0.06, 0.14, wall, 0.1, wood);
          // Braces in the blank panels beside the outer windows.
          const lean = Math.atan2(length * 0.12, floor);
          for (let s = 0; s < painted - 1; s++) emit('beam', faceBase, side * length * 0.425, wall - floor * (s + 0.5), out + 0.05, 0.13, floor / Math.cos(lean), 0.09, wood, 0, side * lean);
        } else {
          for (let q = 0; q * 0.7 < wall - 0.5; q++) emit('beam', faceBase, corner - side * (q % 2) * 0.14, q * 0.7 + 0.5, out + 0.06, q % 2 ? 0.45 : 0.75, 0.5, 0.14, stone);
        }
      }
      if (!long) continue;
      // Life at street level: awning or hanging sign by the door, barrels and crates.
      const roll = random();
      const lintel = floor * 0.66 + 0.15;
      if (roll < 0.14) {
        emit('beam', faceBase, 0, lintel + 0.25, out + 0.6, Math.min(3.2, length * 0.45), 0.07, 1.25, random.pick(cloths), 0.36);
        for (const side of [-1, 1]) emit('beam', faceBase, side * Math.min(1.5, length * 0.21), lintel / 2, out + 1.1, 0.1, lintel, 0.1, wood);
      } else if (roll < 0.26) {
        const x = length * 0.14;
        emit('beam', faceBase, x, lintel + 0.6, out + 0.45, 0.09, 0.09, 0.9, '#2c2521');
        emit('beam', faceBase, x, lintel + 0.15, out + 0.65, 0.07, 0.6, 0.55, random.pick(shutters));
      }
      for (let n = random() < 0.35 ? 1 + Math.floor(random() * 3) : 0; n > 0; n--) {
        const x = (random() < 0.5 ? -1 : 1) * random.range(0.18, 0.44) * length;
        if (random() < 0.6) emit('barrel', faceBase, x, 0.4, out + 0.55, 0.8, random.range(0.8, 1.05), 0.8, random.pick(woods));
        else emit('beam', faceBase, x, 0.75, out + 0.55, 0.7, 0.7, 0.6, random.pick(['#8a6a43', '#9a7b50', '#6e5438']));
      }
    }

    // ---------- Roof ----------
    const eave = wall;
    tint.set(house.roofColor).multiplyScalar(0.72);
    const dark = tint.getHex();
    if (hip) {
      for (const side of [-1, 1]) {
        emit('beam', base, 0, eave - 0.02, side * depth * 0.56, width * 1.14, 0.16, 0.12, wood);
        emit('beam', base, side * width * 0.56, eave - 0.02, 0, 0.12, 0.16, depth * 1.12, wood);
      }
      emit('beam', base, 0, eave + rise * 1.2 + 0.25, 0, 0.14, 0.6, 0.14, '#3a3431');
      return;
    }
    const pitch = Math.atan2(rise * 1.04, depth * 0.58);
    const slope = Math.hypot(rise * 1.04, depth * 0.58);
    const courses = Math.max(4, Math.round(slope / 0.9));
    for (const side of [-1, 1]) {
      for (let i = 0; i < courses; i++) {
        const t = (i + 0.35) / courses;
        const lift = 0.04;
        emit('beam', base, 0, eave + (-0.04 + 1.04 * t) * rise + Math.cos(pitch) * lift, side * (depth * 0.58 * (1 - t) + Math.sin(pitch) * lift), width * 1.09, 0.07, 0.2, i % 2 ? dark : house.roofColor, side * pitch);
      }
      emit('beam', base, 0, eave - rise * 0.04 - 0.06, side * depth * 0.57, width * 1.1, 0.14, 0.12, wood);
      for (const end of [-1, 1]) emit('beam', base, end * width * 0.54, eave + rise * 0.48, side * depth * 0.29, 0.14, 0.18, slope, wood, side * pitch);
    }
    emit('beam', base, 0, eave + rise + 0.05, 0, width * 1.11, 0.18, 0.32, dark);
    if (house.chimney) {
      const x = width * 0.3;
      emit('beam', base, x, h + rise + 1.27, 0, 1.15, 0.16, 1.15, '#6f604e');
      for (const o of [-0.22, 0.22]) emit('barrel', base, x + o, h + rise + 1.34, 0, 0.32, 0.45, 0.32, '#8a4a32');
    }
    // A dormer on some of the larger roofs.
    if (!slum && width > 8 && random() < 0.28) {
      for (const side of [-1, 1]) {
        const t = 0.3;
        const x = random.range(-0.25, 0.25) * width;
        const z = side * depth * 0.58 * (1 - t);
        const foot = eave + rise * t;
        const front = Math.abs(z) + 0.55;
        emit('beam', base, x, foot + 0.55, z, 1.25, 1.3, 1.1, house.wallColor);
        emit('beam', base, x, foot + 1.28, z + side * 0.05, 1.55, 0.14, 1.35, dark);
        turn.makeRotationY(side > 0 ? 0 : Math.PI);
        faceBase.multiplyMatrices(base, turn);
        emit('window', faceBase, side * x, foot + 0.62, front, 0.55, 0.65, 1, shutter);
      }
    }
  }

  // ---------- Level of detail ----------
  const forward = new THREE.Vector3();
  const last = { x: Infinity, z: Infinity, fx: 0, fz: 0, on: false };

  function update(camera) {
    const { x, y, z } = camera.position;
    const on = y - terrain.getHeight(x, z) < MAX_HEIGHT;
    camera.getWorldDirection(forward).setY(0).normalize();
    if (on === last.on && (!on || (Math.hypot(x - last.x, z - last.z) < 12 && forward.x * last.fx + forward.z * last.fz > 0.9))) return;
    Object.assign(last, { x, z, fx: forward.x, fz: forward.z, on });

    for (const mesh of Object.values(pools)) mesh.count = 0;
    if (on) {
      // Centre the circle ahead of the camera, where it is looking.
      const cx = x + forward.x * radius * 0.6;
      const cz = z + forward.z * radius * 0.6;
      const chosen = [];
      near(cx, cz, radius, (house) => {
        if (Math.hypot(house.x - cx, house.z - cz) < radius) chosen.push(house);
      });
      // Nearest first, so a full pool only ever drops the farthest houses.
      chosen.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
      for (const house of chosen) dress(house, x, z);
    }
    for (const mesh of Object.values(pools)) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }

  return { update, pools };
}
