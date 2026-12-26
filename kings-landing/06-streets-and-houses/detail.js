// Near-camera detail for the houses: window frames and shutters, doors, timber framing, joists, flower boxes,
// ivy, tile courses, chimney pots and clutter. The simple houses stay as they are; this layer is laid over the
// volumes (see houses.js) close to where the camera looks, and is empty (no draw calls) from high up.
import { createRandom } from '../shared/kit.js';
import { createPools } from '../shared/pools.js';
import { onRuin } from '../shared/ruin.js';
import { LAYOUTS, SKINS } from './houses.js';

// Camera height above ground where detail comes in, and where it goes. Far apart, or it would blink with every
// wingbeat of a dragon whose camera happens to be that high.
const COMES = 150;
const GOES = 215;
const CELL = 40;
// Where the openings of every facade are, measured from its centre as fractions of its width; see houses.js.
const FACADES = Object.fromEntries(Object.entries(LAYOUTS).map(([name, { columns, top, tall, door, ...rest }]) => [name, { ...rest, columns: columns.map(([u, w]) => [u + w / 2 - 0.5, w]), middle: top + tall / 2, tall, door: [door[0], door[1] + door[2] / 2 - 0.5, door[2]] }]));
const facadeOf = (volume, index) => FACADES[SKINS[volume.skin][index % 2]];

export function createDetail(THREE, kit, terrain, volumes, { quality = 'medium', seed = 129, sprig, leaves }) {
  const radius = { low: 75, medium: 125, high: 175, extreme: 210 }[quality] ?? 125;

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
  const frame = relief([
    [-0.64, 0.64, 0.5, 0.63, 0.2, 1],
    [-0.68, 0.68, -0.63, -0.5, 0.3, 0.9],
    [-0.61, -0.5, -0.5, 0.5, 0.15, 1],
    [0.5, 0.61, -0.5, 0.5, 0.15, 1],
    [-0.04, 0.04, -0.5, 0.5, 0.07, 0.5],
    [-0.5, 0.5, 0.08, 0.15, 0.07, 0.5],
  ]);
  const shutterPair = relief([-1, 1].flatMap((s) => {
    const [a, b] = s < 0 ? [-1.12, -0.63] : [0.63, 1.12];
    return [[a, b, -0.52, 0.52, 0.08, 0.72], [a, a + 0.07, -0.52, 0.52, 0.13, 1], [b - 0.07, b, -0.52, 0.52, 0.13, 1], [a, b, 0.44, 0.52, 0.13, 1], [a, b, -0.52, -0.44, 0.13, 1], [a, b, -0.05, 0.05, 0.13, 1]];
  }));
  // Unit door: x in [-0.5, 0.5], y in [0, 1].
  const doorGeometry = relief([
    [-0.46, -0.17, 0, 0.94, 0.08, 0.62],
    [-0.15, 0.15, 0, 0.94, 0.08, 0.5],
    [0.17, 0.46, 0, 0.94, 0.08, 0.62],
    [-0.4, 0.4, 0.2, 0.24, 0.12, 0.3],
    [-0.4, 0.4, 0.72, 0.76, 0.12, 0.3],
    [-0.62, -0.47, 0, 1, 0.18, 1],
    [0.47, 0.62, 0, 1, 0.18, 1],
    [-0.68, 0.68, 0.95, 1.07, 0.22, 1],
  ]);

  const steps = relief([
    [-0.8, 0.8, -0.3, -0.02, 0.6, 1],
    [-1.05, 1.05, -0.6, -0.2, 1, 0.92],
  ]);

  const flat = (params) => kit.material({ color: 0xffffff, ...params });
  const { pool, ...work } = createPools(THREE, kit);
  const painted = flat({ vertexColors: true });
  const pointed = kit.own(kit.lancet().frame.clone().translate(0, -0.5, 0).scale(1, 1, 0.22));
  const pools = {
    arch: pool(pointed, flat(), 1500),
    frame: pool(frame, painted, 5000),
    shutter: pool(shutterPair, painted, 3000),
    door: pool(doorGeometry, painted, 500),
    step: pool(steps, painted, 500),
    beam: pool(kit.own(new THREE.BoxGeometry(1, 1, 1)), flat(), 20000, true),
    barrel: pool(kit.own(new THREE.CylinderGeometry(0.42, 0.42, 1, 9).translate(0, 0.5, 0)), flat(), 700, true),
    leaf: pool(sprig, leaves, 3500, true),
  };

  // ---------- Placement ----------
  const grid = new Map();
  volumes.forEach((volume) => {
    const key = `${Math.floor(volume.x / CELL)},${Math.floor(volume.z / CELL)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(volume);
  });
  function near(x, z, r, visit) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) grid.get(`${i},${j}`)?.forEach(visit);
    }
  }
  function covered(x, y, z, self) {
    let hit = false;
    near(x, z, 12, (o) => {
      if (hit || o === self || y < o.y || y > o.y + o.h) return;
      const c = Math.cos(o.angle);
      const s = Math.sin(o.angle);
      const u = (x - o.x) * c - (z - o.z) * s;
      const v = (x - o.x) * s + (z - o.z) * c;
      hit = Math.abs(u) < o.width / 2 && Math.abs(v) < o.depth / 2;
    });
    return hit;
  }

  const FACES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  // For every face the window columns that do not lead into another volume; worked out once.
  function openFaces(volume) {
    volume.open ??= FACES.map((face, index) => {
      const a = volume.angle + face;
      const long = face % Math.PI === 0;
      const reach = (long ? volume.depth : volume.width) / 2 + 0.75;
      const length = long ? volume.width : volume.depth;
      const { columns } = facadeOf(volume, index);
      return columns.map((_, i) => i).filter((i) => !covered(...((u) => [volume.x + Math.sin(a) * reach + Math.cos(a) * u * length, volume.y + volume.h / 2, volume.z + Math.cos(a) * reach - Math.sin(a) * u * length])(columns[i][0]), volume));
    });
    return volume.open;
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
  const shades = new Map(); // parsed colours

  function emit(name, parent, x, y, z, sx, sy, sz, color, rx = 0, rz = 0, ry = 0) {
    const to = pools[name];
    if (to.count >= to.capacity) return;
    local.compose(position.set(x, y, z), quaternion.setFromEuler(euler.set(rx, ry, rz)), scale.set(sx, sy, sz));
    matrix.multiplyMatrices(parent, local).toArray(to.matrix, to.count * 16);
    if (!shades.has(color)) shades.set(color, new THREE.Color(color).toArray());
    to.color.set(shades.get(color), to.count * 3);
    to.count++;
  }

  const woods = ['#5a3f2a', '#4a3424', '#6b4c30', '#3f2e22'];
  const paints = ['#6b4c30', '#8a3f2e', '#46684e', '#3f5a78', '#9a7a3e', '#5a3f2a', '#5f7f80'];
  const stonework = ['#c4b79f', '#b3a78f', '#d2c6ae'];
  const cloths = ['#9c3b30', '#c2a15a', '#4d6b7a', '#d8cbb0', '#6e7a45'];
  const petals = ['#c8402f', '#e0b83c', '#d883a6', '#efe6d8', '#8f6fc0'];
  const ivies = ['#6f8f45', '#557a3a', '#8a9a48', '#a0583a'];
  const faceBase = new THREE.Matrix4();
  const turn = new THREE.Matrix4();

  function dress(volume, cameraX, cameraZ) {
    const random = createRandom(seed * 31 + Math.round(volume.x * 7) * 131 + Math.round(volume.z * 7));
    const { width: wide, depth: deep, angle, y, h, storeys, ground, skin, roof, rise } = volume;
    const dressed = ground || skin === 'noble';
    const wood = random.pick(woods);
    const paint = random.pick(paints);
    const stone = random.pick(stonework);
    const timber = !dressed && skin !== 'barn' && random() < 0.7;
    const ivy = random() < 0.14 ? random.pick(ivies) : null;
    const boxes = !dressed && skin !== 'barn' && random() < 0.4;
    const floor = h / storeys;
    base.makeRotationAxis(up, angle).setPosition(volume.x, y, volume.z);

    openFaces(volume).forEach((open, index) => {
      if (!open.length) return;
      const facade = facadeOf(volume, index);
      const face = FACES[index];
      const long = index % 2 === 0;
      const length = long ? wide : deep;
      const out = (long ? deep : wide) / 2;
      const a = angle + face;
      // Only faces turned towards the camera.
      if (Math.sin(a) * (cameraX - volume.x - Math.sin(a) * out) + Math.cos(a) * (cameraZ - volume.z - Math.cos(a) * out) <= 0) return;
      const whole = open.length === facade.columns.length;
      const front = index === 0;
      const hasDoor = volume.door && front;
      turn.makeRotationY(face);
      faceBase.multiplyMatrices(base, turn);

      for (let s = 0; s < storeys; s++) {
        const centre = h - floor * (s + facade.middle);
        for (const i of open) {
          if (hasDoor && i === facade.door[0]) continue;
          const [u, share] = facade.columns[i];
          const [w, tall] = [length * share, floor * facade.tall];
          if (facade.arched) {
            emit('arch', faceBase, u * length, centre, out, w, tall, 1, stone);
            continue;
          }
          emit('frame', faceBase, u * length, centre, out, w, tall, 1, ground ? stone : wood);
          if (length > 4.4 && facade.shutters) emit('shutter', faceBase, u * length, centre, out, w, tall, 1, paint);
          if (boxes && (front || index === 2)) {
            emit('beam', faceBase, u * length, centre - tall * 0.66, out + 0.28, w * 1.25, 0.24, 0.3, wood);
            const bloom = random.pick(petals);
            for (const o of [-0.35, 0, 0.35]) emit('leaf', faceBase, (u + o * share) * length, centre - tall * 0.66 + 0.24, out + 0.32, 0.5, 0.42, 0.42, o ? bloom : '#7fa04c', 0, 0, random() * 6);
          }
        }
        // Not under eaves, which come down lower than the top of the wall.
        if (whole && (!ground || roof === 'none')) emit('beam', faceBase, 0, h - floor * s - (dressed && roof !== 'none' ? 0.34 : 0.1), out + 0.07, length + 0.2, 0.2, 0.16, dressed ? stone : wood);
      }
      const entry = facade.door[1] * length;
      const doorway = Math.min(skin === 'barn' ? 2.4 : 1.5, facade.door[2] * length);
      if (hasDoor) emit('door', faceBase, entry, 0.25, out, doorway, floor * 0.66 - 0.25, 1, paint);
      if (hasDoor) emit('step', faceBase, entry, 0.25, out, doorway, 1, 1, stone);
      if (!whole) return;

      if (dressed) {
        // Stone foot and corner stones.
        for (const side of [-1, 1]) {
          if (ground) emit('beam', faceBase, side * length * 0.3, 0.2, out + 0.1, length * 0.4, 0.85, 0.2, stone);
          for (let q = 1; q * 0.62 < h - 0.2; q++) emit('beam', faceBase, side * (length / 2 - (q % 2 ? 0.2 : 0.32)), q * 0.62 + 0.1, out + 0.04, q % 2 ? 0.42 : 0.66, 0.5, 0.12, stone);
        }
      } else {
        // Ends of the floor joists that carry the jetty.
        const joists = Math.max(3, Math.round(length / 0.85));
        if (long && skin !== 'barn') for (let i = 0; i <= joists; i++) emit('beam', faceBase, (i / joists - 0.5) * (length - 0.3), -0.08, out - 0.16, 0.15, 0.2, 0.5, wood);
        for (const side of [-1, 1]) {
          emit('beam', faceBase, side * (length / 2 - 0.1), h / 2, out + 0.07, 0.24, h, 0.15, wood);
          if (!timber) continue;
          if (facade.columns.length === 3) emit('beam', faceBase, side * length * 0.152, h / 2, out + 0.05, 0.15, h, 0.1, wood);
          // Braces in the blank panels beside the outer windows.
          const lean = Math.atan2(length * 0.11, floor);
          for (let s = 0; s < storeys; s++) emit('beam', faceBase, side * length * (facade.columns.length === 3 ? 0.425 : 0.07), h - floor * (s + 0.5), out + 0.05, 0.14, floor / Math.cos(lean), 0.09, wood, 0, side * lean);
        }
      }
      if (ivy && random() < 0.6) {
        // Ivy climbs from one corner and thins out towards the top.
        const side = random() < 0.5 ? -1 : 1;
        for (let i = 0; i < 26; i++) {
          const t = random() ** 1.5;
          const reach = (1 - t) * 0.42;
          emit('leaf', faceBase, side * (0.5 - random() * reach) * length, t * h, out + 0.08, random.range(0.9, 1.5), random.range(0.9, 1.5), 0.42, ivy, 0, random() * 6);
        }
      }
      if (!ground || !long || !volume.door) return;

      // Life at street level: awning or hanging sign by the door, barrels, crates, firewood, pots.
      const roll = random();
      const lintel = floor * 0.66 + 0.15;
      if (hasDoor && roll < 0.2) {
        emit('beam', faceBase, entry, lintel + 0.25, out + 0.6, Math.min(3.2, length * 0.45), 0.07, 1.25, random.pick(cloths), 0.36);
        for (const side of [-1, 1]) emit('beam', faceBase, entry + side * Math.min(1.5, length * 0.21), lintel / 2, out + 1.1, 0.1, lintel, 0.1, wood);
      } else if (hasDoor && roll < 0.36) {
        const x = entry + doorway * 0.5 + 0.5;
        emit('beam', faceBase, x, lintel + 0.6, out + 0.45, 0.09, 0.09, 0.9, '#2c2521');
        emit('beam', faceBase, x, lintel + 0.15, out + 0.65, 0.07, 0.6, 0.55, random.pick(paints));
      }
      for (let n = random() < 0.5 ? 1 + Math.floor(random() * 3) : 0; n > 0; n--) {
        const x = (random() < 0.5 ? -1 : 1) * random.range(0.18, 0.44) * length;
        const what = random();
        if (what < 0.4) emit('barrel', faceBase, x, 0.1, out + 0.6, 0.8, random.range(0.8, 1.05), 0.8, random.pick(woods));
        else if (what < 0.65) emit('beam', faceBase, x, 0.45, out + 0.55, 0.7, 0.7, 0.6, random.pick(['#8a6a43', '#9a7b50', '#6e5438']));
        else if (what < 0.85) {
          emit('barrel', faceBase, x, 0.1, out + 0.5, 0.62, 0.45, 0.62, '#a8623f');
          emit('leaf', faceBase, x, 0.75, out + 0.5, 0.8, 0.8, 0.8, random() < 0.5 ? random.pick(petals) : '#7fa04c', 0, 0, random() * 6);
        } else for (let k = 0; k < 9; k++) emit('barrel', faceBase, x + ((k % 3) - 1) * 0.26, 0.24 + Math.floor(k / 3) * 0.24, out + 0.05, 0.3, 0.7, 0.3, k % 2 ? '#8a6f4c' : '#6e5438', Math.PI / 2);
      }
    });

    // ---------- Roof ----------
    for (const { x, z, top, size } of volume.stacks) {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const u = (x - volume.x) * c - (z - volume.z) * s;
      const v = (x - volume.x) * s + (z - volume.z) * c;
      emit('beam', base, u, top - y - 0.45, v, size + 0.16, 0.14, size + 0.16, '#b5a68c');
      emit('beam', base, u, top - y, v, size + 0.3, 0.18, size + 0.3, '#94866f');
      for (const o of [-0.25, 0.25]) emit('barrel', base, u + o * size, top - y + 0.06, v, 0.34, 0.5, 0.34, '#a4573a');
    }
    for (const dormer of volume.dormers) {
      faceBase.makeRotationAxis(up, dormer.angle).setPosition(dormer.x, dormer.y, dormer.z);
      emit('frame', faceBase, 0, 0, 0.02, 0.72, 0.8, 0.6, wood);
    }
    // Balusters of a gallery.
    for (const { x, z, y: foot, length } of volume.rails) {
      faceBase.makeRotationAxis(up, angle).setPosition(x, foot, z);
      const count = Math.round(length / 0.45);
      for (let i = 0; i <= count; i++) emit('beam', faceBase, (i / count - 0.5) * (length - 0.2), 0.48, 0, 0.07, 0.92, 0.07, wood);
    }
    if (roof === 'none') return;
    // From here on the ridge runs along x, whichever way the house looks.
    const [width, depth] = volume.across ? [volume.depth, volume.width] : [volume.width, volume.depth];
    if (volume.across) base.multiply(turn.makeRotationY(Math.PI / 2));
    tint.set(volume.cover);
    tint.multiplyScalar(tint.b > tint.r * 0.85 ? 0.4 : 0.72); // slate is laid flatter than clay
    const dark = tint.getHex();
    if (roof === 'pyramid') return;
    if (roof === 'hip') {
      for (const side of [-1, 1]) {
        emit('beam', base, 0, h - rise * 0.05 - 0.05, side * depth * 0.6, width * 1.15, 0.16, 0.12, wood);
        emit('beam', base, side * width * 0.57, h - rise * 0.05 - 0.05, 0, 0.12, 0.16, depth * 1.2, wood);
        emit('beam', base, side * width * 0.24, h + rise + 0.3, 0, 0.13, 0.75, 0.13, '#3a3431');
      }
      emit('beam', base, 0, h + rise + 0.03, 0, width * 0.5, 0.2, 0.34, dark);
      return;
    }
    if (roof === 'lean') {
      emit('beam', base, 0, h - rise * 0.16, depth * 0.62, width * 1.08, 0.13, 0.1, wood);
      return;
    }
    const pitch = Math.atan2(rise, depth * 0.5);
    const slope = Math.hypot(rise, depth * 0.5);
    const cut = roof === 'half' ? 0.58 : 1; // how far up the gables reach
    const crest = roof === 'half' ? 0.66 : 1;
    for (const side of [-1, 1]) {
      if (!volume.straw) {
        const courses = Math.max(4, Math.round(slope / 0.8));
        for (let i = 0; i < courses; i++) {
          const t = (i + 0.2) / courses;
          emit('beam', base, 0, h + t * rise + Math.cos(pitch) * 0.02, side * (depth * 0.5 * (1 - t) + Math.sin(pitch) * 0.02), width * 1.085 * (t < cut ? 1 : 1 - ((t - cut) / (1 - cut)) * (1 - crest)), 0.05, 0.12, dark, side * pitch);
        }
      }
      emit('beam', base, 0, h - rise * 0.2, side * depth * 0.63, width * 1.09, 0.1, 0.12, wood);
      for (const end of [-1, 1]) emit('beam', base, end * width * 0.55, h + rise * (cut / 2 - 0.03), side * depth * 0.5 * (1 - cut / 2), 0.1, 0.26, slope * cut + 0.1, wood, side * pitch);
    }
    if (volume.straw) {
      // Ridge roll with its pegs.
      emit('barrel', base, -width * 0.555 * crest, h + rise - 0.02, 0, 0.62, width * 1.11 * crest, 0.62, dark, 0, -Math.PI / 2);
      for (const side of [-1, 1]) emit('beam', base, 0, h + rise * 0.86, side * depth * 0.075, width * 1.1 * crest, 0.07, 0.07, wood, side * pitch);
    } else emit('beam', base, 0, h + rise + 0.03, 0, width * 1.1 * crest, 0.18, 0.32, dark);
  }

  // ---------- Level of detail ----------
  function* dressAll(x, z, cx, cz) {
    const chosen = [];
    near(cx, cz, radius, (volume) => {
      if (Math.hypot(volume.x - cx, volume.z - cz) < radius) chosen.push([Math.hypot(volume.x - x, volume.z - z), volume]);
    });
    yield;
    // Nearest first, so a full pool only ever drops the farthest houses.
    chosen.sort((p, q) => p[0] - q[0]);
    for (const [, volume] of chosen) {
      if (!volume.gone) dress(volume, x, z);
      yield;
    }
  }

  onRuin(THREE, kit, (inside) => {
    for (const volume of volumes) if (inside(volume.x, volume.z)) volume.gone = true;
    work.raze(inside);
  });

  const forward = new THREE.Vector3();
  const last = { x: Infinity, z: Infinity, fx: 0, fz: 0, on: false };

  function update(camera) {
    const { x, y, z } = camera.position;
    const on = y - terrain.getHeight(x, z) < (last.on ? GOES : COMES);
    if (!on) {
      if (last.on) work.clear();
      last.on = false;
      return;
    }
    camera.getWorldDirection(forward).setY(0).normalize();
    const moved = Math.hypot(x - last.x, z - last.z);
    if (work.busy() && moved < radius) return work.step(2.5);
    if (last.on && moved < 14 && forward.x * last.fx + forward.z * last.fz > 0.9) return;
    const now = moved > radius;
    Object.assign(last, { x, z, fx: forward.x, fz: forward.z, on });
    // The circle lies ahead of the camera, where it is looking.
    work.start(dressAll(x, z, x + forward.x * radius * 0.6, z + forward.z * radius * 0.6), { now });
  }

  return { update };
}
