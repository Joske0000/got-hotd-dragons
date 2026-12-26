// Buildings that give way. Every module puts its houses, walls and towers together from single pieces (kit.add), so
// nothing has to be described here: the large upright pieces are the bodies of buildings, and whatever stands on,
// in or against such a body belongs to it. A dragon that is heavy enough brings a body down with all its pieces and
// leaves a heap of rubble; one that is too light is held up by it, and can stand on its roof. What stood on a body that
// is gone comes down after it. Fire (blaze.js) blackens bodies, takes their roofs and brings houses down.
// The world remembers: a region that is loaded again gets its ruins back, also on the next visit (memory.js). Bodies are
// known by their place and not by their number, so ruins stay where they are when something else is built in a region.
import { ruinsOf } from '../kings-landing/shared/ruin.js';
import { bodyAt, PARTS } from './body.js';

const G = 9.81;
const BIN = 12; // metres, squares that hold pieces
const YARD = 24; // and those that hold bodies
const FIELD = 64; // and those that hold large pieces
const STONES = 7000;
const BEAMS = 2400;
const WIDE = 9; // metres; pieces longer than that can rest on more than one body
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const key = (x, z, size) => Math.floor(x / size) * 65536 + Math.floor(z / size);

/** Tons a dragon has to weigh to break a body `wide` metres thick that rises `high` metres over the ground. */
export const strength = (wide, high) => 45 + wide * high * (wide < 8 && high > wide * 2.2 ? 0.95 : 0.55);

/** `burning()` gives the houses on fire, as { body, fuel }. */
export function createRuins(THREE, scene, { world, effects, burning = () => [] }) {
  const listeners = ruinsOf(THREE);
  const indexes = new WeakMap(); // region.surface -> index
  const building = new Map(); // region.surface -> { region, work }: a generator, while its index is being made
  const ledger = new Map(); // region id -> { fallen: Map(name of a body -> how), sooty: Map(name -> how black), gutted: Set }
  const news = new Set(); // ids of regions with something new in the ledger
  let recalling = false;
  const nameOf = (b) => (b.name ??= [b.x - b.region.origin[0], b.z - b.region.origin[1], b.lo, b.hi].map((v) => Math.round(v * 10)).join(' '));
  const pageOf = (region) => {
    if (!ledger.has(region.id)) ledger.set(region.id, { fallen: new Map(), sooty: new Map(), gutted: new Set() });
    if (!recalling) news.add(region.id);
    return ledger.get(region.id);
  };
  const falling = [];
  const group = new THREE.Group();
  group.name = 'rubble';
  scene.add(group);
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spread = (r) => (random() - 0.5) * 2 * r;

  // ---------- Rubble ----------
  function broken(geometry, dent) {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 1 + dent * (Math.sin(x * 9.1 + y * 5.3) + Math.sin(z * 8.3 - y * 6.7 + 1));
      p.setXYZ(i, x * k, y * k, z * k);
    }
    const flat = geometry.toNonIndexed();
    flat.computeVertexNormals();
    return flat;
  }
  const heap = (geometry, count, long = false) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.95 }), count);
    mesh.setColorAt(0, new THREE.Color());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    group.add(mesh);
    return { mesh, next: 0, most: count, total: 0, long };
  };
  const stones = heap(broken(new THREE.BoxGeometry(1, 0.7, 0.85, 2, 2, 2), 0.09), STONES);
  const beams = heap(broken(new THREE.BoxGeometry(0.16, 0.16, 1, 1, 1, 3), 0.05), BEAMS, true);

  // ---------- What stands in a region ----------
  const box = new THREE.Box3();
  /** A four-sided column has its corners on the axes: its box would stick out far beyond its walls. */
  function onEdge(geometry, half) {
    const { array } = geometry.attributes.position;
    for (let k = 0; k < array.length; k += 3) if (Math.abs(array[k]) + Math.abs(array[k + 2]) > half * 1.03) return false;
    return true;
  }

  function indexOf(region) {
    if (!region.surface) return null;
    if (!indexes.has(region.surface)) {
      const work = building.get(region.surface)?.work ?? build(region);
      while (!work.next().done);
      building.delete(region.surface);
    }
    return indexes.get(region.surface);
  }
  /** Looks at every piece of a region, a few thousand at a time. */
  function* build(region) {
    const { surface } = region;
    if (!surface) return; // unloaded before the first look
    const [ox, oz] = region.origin;
    const list = [];
    const large = [];
    const bins = new Map();
    const bodies = new Map();
    region.root.updateMatrixWorld(true);
    const meshes = [];
    region.root.traverse((mesh) => mesh.isInstancedMesh && meshes.push(mesh));
    let seen = 0;
    for (const mesh of meshes) {
      if (region.surface !== surface) return; // unloaded meanwhile
      if (!mesh.isInstancedMesh || !mesh.userData.parts || mesh.userData.soft || mesh.material.transparent) continue;
      const { elements: w } = mesh.matrixWorld;
      if (Math.abs(w[0] - 1) > 1e-4 || Math.abs(w[5] - 1) > 1e-4) continue; // pieces of something that is turned as a whole
      mesh.geometry.computeBoundingBox();
      box.copy(mesh.geometry.boundingBox);
      const [bw, bh, bd] = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z];
      const [bx, bz] = [(box.max.x + box.min.x) / 2, (box.max.z + box.min.z) / 2];
      const edge = Math.abs(bw - bd) < 0.01 && onEdge(mesh.geometry, bw / 2);
      const e = mesh.instanceMatrix.array;
      for (let i = 0, o = 0; i < mesh.count; i++, o += 16) {
        if (++seen % 3000 === 0) {
          yield;
          box.copy(mesh.geometry.boundingBox);
        }
        const [x, z] = [e[o + 12] + w[12], e[o + 14] + w[14]];
        const at = key(x, z, BIN);
        const bin = bins.get(at);
        if (bin) bin.push(mesh, i);
        else bins.set(at, [mesh, i]);
        const [sx, sy, sz] = [Math.hypot(e[o], e[o + 1], e[o + 2]), Math.hypot(e[o + 4], e[o + 5], e[o + 6]), Math.hypot(e[o + 8], e[o + 9], e[o + 10])];
        if ((sx * bw > WIDE || sz * bd > WIDE) && Math.max(sx * bw, sz * bd) < 130) large.push(mesh, i, null);
        // Upright and thick enough to be the body of something?
        if (sy * bh < 2.2 || sx * bw < 1.9 || sz * bd < 1.9 || sx * bw > 70 || sz * bd > 70 || Math.abs(e[o + 5]) < sy * 0.96) continue;
        const [a, b] = [e[o + 13] + w[13] + e[o + 5] * box.min.y, e[o + 13] + w[13] + e[o + 5] * box.max.y];
        const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
        const body = {
          mesh, i, lo, hi, gone: false, floor: 0, n: 0, char: 0, region,
          x: x + e[o] * bx + e[o + 8] * bz, z: z + e[o + 2] * bx + e[o + 10] * bz,
          ux: e[o] / sx, uz: e[o + 2] / sx, vx: e[o + 8] / sz, vz: e[o + 10] / sz, hw: (sx * bw) / 2, hd: (sz * bd) / 2,
        };
        if (edge && Math.abs(sx - sz) < sx * 0.01) {
          const { ux, uz, vx, vz } = body;
          const k = Math.SQRT1_2;
          Object.assign(body, { ux: (ux + vx) * k, uz: (uz + vz) * k, vx: (vx - ux) * k, vz: (vz - uz) * k, hw: body.hw * k, hd: body.hd * k });
        }
        body.floor = region.terrain.getHeight(body.x - ox, body.z - oz);
        if (hi - body.floor < 1.8) continue;
        body.high = hi - body.floor;
        body.need = strength(Math.min(body.hw, body.hd) * 2, body.high);
        body.n = list.push(body) - 1;
        if (large[large.length - 3] === mesh && large[large.length - 2] === i) large[large.length - 1] = body;
        const r = Math.hypot(body.hw, body.hd);
        for (let k = Math.floor((body.x - r) / YARD); k <= Math.floor((body.x + r) / YARD); k++) {
          for (let l = Math.floor((body.z - r) / YARD); l <= Math.floor((body.z + r) / YARD); l++) {
            const yard = bodies.get(k * 65536 + l);
            if (yard) yard.push(body);
            else bodies.set(k * 65536 + l, [body]);
          }
        }
      }
    }
    // Every fall asks for the large pieces round it.
    const spans = new Map(); // square of FIELD metres -> pieces
    for (let n = 0; n < large.length; n += 3) {
      const [mesh, i, itself] = [large[n], large[n + 1], large[n + 2]];
      if (itself) continue;
      const [x, z] = [mesh.instanceMatrix.array[i * 16 + 12] + mesh.matrixWorld.elements[12], mesh.instanceMatrix.array[i * 16 + 14] + mesh.matrixWorld.elements[14]];
      const field = key(x, z, FIELD);
      if (!spans.has(field)) spans.set(field, []);
      spans.get(field).push({ mesh, i, x, z });
    }
    const index = { region, bins, bodies, list, spans, ruins: [] };
    indexes.set(surface, index);
    yield* recall(index);
  }
  const here = (x, z) => {
    for (const region of world.regions) {
      if (!region.modules_.length || Math.abs(x - region.origin[0]) > region.half_size[0] || Math.abs(z - region.origin[1]) > region.half_size[1]) continue;
      const index = indexOf(region);
      if (index) return index;
    }
    return null;
  };
  const within = (b, x, z, more = 0) => {
    const [dx, dz] = [x - b.x, z - b.z];
    return Math.abs(dx * b.ux + dz * b.uz) < b.hw + more && Math.abs(dx * b.vx + dz * b.vz) < b.hd + more;
  };

  // ---------- Coming down ----------
  const move = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const axis = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const tint = new THREE.Color();
  const touched = new Map(); // attribute -> pieces that changed
  function mark(attribute, i) {
    const list = touched.get(attribute);
    if (list) list.add(i);
    else touched.set(attribute, new Set([i]));
  }
  /** Sends what has changed to the graphics card, in as few stretches as make sense. */
  function flush() {
    for (const [attribute, list] of touched) {
      const sorted = [...list].sort((a, b) => a - b);
      let first = sorted[0];
      for (let n = 1; n <= sorted.length; n++) {
        if (sorted[n] - sorted[n - 1] < 200) continue;
        attribute.addUpdateRange(first * attribute.itemSize, (sorted[n - 1] - first + 1) * attribute.itemSize);
        first = sorted[n];
      }
      attribute.needsUpdate = true;
    }
    touched.clear();
  }
  function write({ mesh, i }, matrix) {
    matrix.toArray(mesh.instanceMatrix.array, i * 16);
    mark(mesh.instanceMatrix, i);
  }

  /** `high`: from how far up it comes; the height of the body if left out. */
  /** `over`: it lies on top of the walls and not on the ground, so it keeps away from their edges. */
  function rubble(to, body, color, count, ground, dx, dz, speed, high = body.high, over = false) {
    for (let n = 0; n < count; n++) {
      const i = to.next;
      to.total++;
      to.next = (to.next + 1) % to.most;
      to.mesh.count = Math.max(to.mesh.count, i + 1);
      // It breaks out of the walls, mostly at the edges.
      const [u, v] = [spread(1), spread(1)];
      const rim = over ? 0.72 : random() < 0.6 ? 1 / Math.max(Math.abs(u), Math.abs(v), 0.2) : 1;
      const [pu, pv] = [u * rim * body.hw * 0.98, v * rim * body.hd * 0.98];
      const { long } = to;
      const size = long ? 1.6 + random() * 3.4 : (0.28 + random() ** 2.2 * 1.5) * (1 + Math.min(1, body.high / 45));
      m.makeScale(long ? 1 + random() * 1.1 : size, long ? 1 + random() * 0.8 : size, size);
      const [ox, oz] = [body.ux * pu + body.vx * pv, body.uz * pu + body.vz * pv];
      const out = Math.hypot(ox, oz) || 1;
      const force = over ? 0.3 : 0.5 + random() * 2.6;
      tint.copy(color).multiplyScalar(0.62 + random() * 0.55);
      to.mesh.setColorAt(i, tint);
      if (over) (body.litter ??= []).push([to, i, to.total]);
      falling.push({
        mesh: to.mesh, i, base: m.clone(), x: body.x + ox, z: body.z + oz, y: ground + 0.5 + random() ** 1.5 * high * 0.9,
        vx: (ox / out) * force + dx * speed * 0.3 * random(), vz: (oz / out) * force + dz * speed * 0.3 * random(), vy: spread(1.6),
        ax: spread(1), ay: spread(0.6), az: spread(1), angle: random() * 6, spin: 1 + random() * 5, wait: random() * 0.35, ground, rest: long ? 0.1 + random() * 0.6 : size * 0.2, heap: body, bounce: 0.25, age: 0, over,
      });
    }
    to.mesh.instanceColor.needsUpdate = true;
  }

  /** What lay on top of a body goes down with it. */
  function spill(body, ground) {
    for (const p of falling) if (p.over && p.heap === body) Object.assign(p, { over: false, ground });
    for (const [to, i, total] of body.litter ?? []) {
      if (to.total - total >= to.most || falling.some((p) => p.mesh === to.mesh && p.i === i)) continue;
      to.mesh.getMatrixAt(i, m);
      const { 12: x, 13: y, 14: z } = m.elements;
      falling.push({ mesh: to.mesh, i, base: m.clone().setPosition(0, 0, 0), x, y, z, vx: spread(1), vy: 0, vz: spread(1), ax: spread(1), ay: 0, az: spread(1), angle: 0, spin: 1, wait: 0, ground, rest: 0.1 + random() * 0.4, heap: body, bounce: 0, age: 0 });
    }
    body.litter = null;
  }

  /** How high the heap lies at a point of the plan of a body: more in the middle than at the edges. */
  const heapAt = (b, x, z) => {
    const [dx, dz] = [x - b.x, z - b.z];
    const edge = Math.max(Math.abs(dx * b.ux + dz * b.uz) / b.hw, Math.abs(dx * b.vx + dz * b.vz) / b.hd);
    return clamp(b.high * 0.09, 0.4, 2.6) * clamp(1.25 - edge, 0, 1);
  };

  /** Calls `visit(mesh, i, bin, n)` for every piece that belongs to a body. */
  function piecesOf(index, body, visit) {
    const r = Math.hypot(body.hw, body.hd) + 1.5;
    for (let k = Math.floor((body.x - r) / BIN); k <= Math.floor((body.x + r) / BIN); k++) {
      for (let l = Math.floor((body.z - r) / BIN); l <= Math.floor((body.z + r) / BIN); l++) {
        const bin = index.bins.get(k * 65536 + l);
        for (let n = 0; bin && n < bin.length; n += 2) {
          const [mesh, i] = [bin[n], bin[n + 1]];
          if (!mesh) continue;
          const e = mesh.instanceMatrix.array;
          if (within(body, e[i * 16 + 12] + mesh.matrixWorld.elements[12], e[i * 16 + 14] + mesh.matrixWorld.elements[14], 0.9)) visit(mesh, i, bin, n);
        }
      }
    }
  }
  /** What a piece is like: place, size, whether it stands upright, its lowest and highest point, all in world metres. */
  function measure(mesh, i) {
    const e = mesh.instanceMatrix.array;
    const o = i * 16;
    const { min, max } = mesh.geometry.boundingBox;
    const size = [0, 1, 2].map((c) => Math.hypot(e[o + c * 4], e[o + c * 4 + 1], e[o + c * 4 + 2]) * (max.getComponent(c) - min.getComponent(c)));
    const [x, y, z] = [e[o + 12] + mesh.matrixWorld.elements[12], e[o + 13], e[o + 14] + mesh.matrixWorld.elements[14]];
    const upright = Math.abs(e[o + 5]) > 0.9 * Math.hypot(e[o + 4], e[o + 5], e[o + 6]);
    let [low, top] = [y, y];
    for (let c = 0; c < 3; c++) {
      const [a, b] = [e[o + c * 4 + 1] * min.getComponent(c), e[o + c * 4 + 1] * max.getComponent(c)];
      low += Math.min(a, b);
      top += Math.max(a, b);
    }
    return { e, o, x, y, z, size, upright, low, top };
  }
  /** Lets one piece go. `from` is the body it belonged to, `base` what it will lie on; `sags`: a roof that folds down onto its walls. */
  function loosen(mesh, i, from, base, dx, dz, speed, late = 0, sags = false) {
    const { e, o, x, y, z, size, upright } = measure(mesh, i);
    const matrix = new THREE.Matrix4().fromArray(e, o);
    matrix.elements[12] = matrix.elements[13] = matrix.elements[14] = 0;
    const piece = { mesh, i, base: matrix, x, y, z, x0: mesh.matrixWorld.elements[12], z0: mesh.matrixWorld.elements[14], ground: base, age: 0 };
    const a = random() * 6.283;
    if (sags && size[0] * size[2] > 7) {
      Object.assign(piece, { sink: 1.1 + random() * 1.2, ax: Math.cos(a), ay: 0, az: Math.sin(a), lean: random() * 0.05, keep: 0.1 + random() * 0.16, wide: 0.86, wait: late + random() * 0.6 });
    } else if (upright && size[1] > 2 && Math.min(size[0], size[2]) > 1.4) {
      // Walls sink into themselves.
      const drop = Math.max(1, y + size[1] - base);
      Object.assign(piece, { sink: Math.sqrt((2 * drop) / G) * 1.3, ax: Math.cos(a), ay: 0, az: Math.sin(a), lean: 0.05 + random() * 0.16, keep: clamp((from.high * 0.05) / size[1], 0.03, 0.3), wait: late + clamp((y - base) / 60, 0, 0.4) });
    } else {
      const out = Math.hypot(x - from.x, z - from.z) || 1;
      const force = 0.4 + random() * 1.8;
      const long = Math.max(...size);
      Object.assign(piece, {
        vx: ((x - from.x) / out) * force + dx * speed * 0.22, vz: ((z - from.z) / out) * force + dz * speed * 0.22, vy: 0,
        ax: Math.cos(a), ay: spread(0.4), az: Math.sin(a), angle: 0, spin: (0.3 + random()) * clamp(5 / long, 0.12, 2.4), most: long > 3 ? 0.55 : 9,
        wait: late + random() * 0.2 + clamp((y - base) / 90, 0, 0.3), rest: 0.12 + random() * 0.3, heap: from, bounce: 0, over: sags, tiny: size[0] * size[1] * size[2] < 0.05 || mesh.material.emissiveIntensity > 2,
      });
    }
    falling.push(piece);
  }

  const SOOT = [0.93, 0.955, 0.97];
  /** Blackens everything that belongs to a body; `amount` 0..1 is how black it is in the end. */
  function char(body, amount) {
    if (amount - body.char < 0.03) return;
    const index = indexes.get(body.region.surface);
    if (!index) return;
    const share = (1 - amount) / (1 - body.char);
    body.char = amount;
    pageOf(body.region).sooty.set(nameOf(body), amount);
    piecesOf(index, body, (mesh, i) => {
      if (mesh.material.emissiveIntensity > 2) {
        // No lamp burns in a burnt house.
        if (amount > 0.4) write({ mesh, i }, m.makeScale(0, 0, 0));
        return;
      }
      if (!mesh.instanceColor) return;
      const c = mesh.instanceColor.array;
      for (let k = 0; k < 3; k++) c[i * 3 + k] *= Math.max(0.03, 1 - (1 - share) * SOOT[k]);
      mark(mesh.instanceColor, i);
    });
  }

  /**
   * A body comes down with everything on it. `burnt`: fire did it, so more beams than stones are left, all of them
   * black. `still`: it happened long ago, nothing moves any more.
   */
  function collapse(index, body, dx, dz, speed, { burnt = false, still = false, late = 0 } = {}) {
    if (body.gone) return;
    const { region } = index;
    const r = Math.hypot(body.hw, body.hd) + 1.5;
    const ground = body.floor;
    const before = falling.length;
    const page = pageOf(region);
    body.gone = true;
    const went = new Set([body]);
    for (let k = Math.floor((body.x - r) / YARD); k <= Math.floor((body.x + r) / YARD); k++) {
      for (let l = Math.floor((body.z - r) / YARD); l <= Math.floor((body.z + r) / YARD); l++) {
        for (const other of index.bodies.get(k * 65536 + l) ?? []) if (!other.gone && within(body, other.x, other.z, 0.6) && other.hw * other.hd < body.hw * body.hd * 1.7) went.add(other);
      }
    }
    for (const other of went) {
      other.gone = true;
      spill(other, ground);
    }
    tint.set('#ffffff');
    if (body.mesh.instanceColor) body.mesh.getColorAt(body.i, tint);
    const color = tint.clone().multiply(body.mesh.material.color);
    if (burnt) {
      // No stone comes out of a fire white.
      const light = Math.max(color.r, color.g, color.b);
      if (light > 0.1) color.multiplyScalar(0.1 / light);
    }

    piecesOf(index, body, (mesh, i, bin, n) => {
      const { size, low, top } = measure(mesh, i);
      const plan = size[0] * size[2];
      if (plan > body.hw * body.hd * 4 * 2.2 && plan > 40 && (low < ground + 2.5 || rests(index, null, ...planOf(mesh, i), low, null) > 0.3)) return; // the terrace it stands on
      if (top < ground + 0.9) return; // its foundations stay
      bin[n] = null;
      loosen(mesh, i, body, ground, dx, dz, speed, late);
    });

    clearAway(index, body);
    region.surface.lower?.(body.x - region.origin[0], body.z - region.origin[1], r + 1, (x, z) => {
      const [wx, wz] = [x + region.origin[0], z + region.origin[1]];
      return within(body, wx, wz, 1.6) ? region.terrain.getHeight(x, z) + heapAt(body, wx, wz) * 0.5 : null;
    });
    const volume = body.hw * body.hd * 4 * Math.min(body.high, 40);
    const house = body.high < 17 && Math.min(body.hw, body.hd) > 1.9;
    // The rubble of long ago is laid by tend() when the dragon comes near.
    const told = still && page.fallen.get(nameOf(body));
    const how = told || { burnt, dx, dz, stones: stones.total };
    page.fallen.set(nameOf(body), how);
    const lay = ([rocks, planks], many) => {
      rubble(rocks, body, color, Math.round(clamp(volume ** 0.6 * 1.1, 12, 190) * (house ? 0.8 : 1) * (burnt ? 0.55 : 1) * many), ground, dx, dz, speed);
      if (house || burnt) rubble(planks, body, tint.set(burnt ? '#15110e' : '#5d4733').clone(), Math.round(clamp(volume ** 0.5 * 0.7, 6, 26) * (burnt ? 1.6 : 1) * many), ground, dx, dz, speed);
    };
    index.ruins.push({ body, how, lay, pile: null, far: 0 });
    if (!told) lay([stones, beams], still ? 0.6 : 1);
    hang(index, body, went, dx, dz, still);
    if (still) settle(before);
    else effects.collapse?.(body, ground, color, burnt);
  }
  /** What hangs on a body goes with it: small details, flames, smoke. */
  function clearAway(index, body) {
    const zone = { inside: (x, z) => within(body, x, z, 1.4), top: body.hi };
    for (const hear of listeners) hear(zone);
  }
  function settle(from) {
    for (let n = falling.length - 1; n >= from; n--) {
      const p = falling[n];
      p.wait = 0;
      if (p.sink) p.age = p.sink;
      let done = false;
      for (let k = 0; k < 120 && !done; k++) done = advance(p, 0.08);
      draw(p, done);
    }
    falling.length = from;
  }

  /** The roof of a body burns through and falls in; the walls stay. */
  function gut(body, still = false) {
    const index = indexes.get(body.region.surface);
    if (!index || body.gone || body.gutted) return;
    const before = falling.length;
    body.gutted = true;
    pageOf(body.region).gutted.add(nameOf(body));
    // The pieces stay in their bins: they still lie on this body and go down with it later.
    piecesOf(index, body, (mesh, i) => {
      const { size, low, top } = measure(mesh, i);
      if (top < body.hi + 0.6 || low < body.hi - 3 || size[0] * size[2] > body.hw * body.hd * 9) return;
      loosen(mesh, i, body, body.hi, 0, 0, 0, 0, true);
    });
    clearAway(index, body);
    const { origin: [ox, oz], surface } = body.region;
    surface.lower?.(body.x - ox, body.z - oz, Math.hypot(body.hw, body.hd) + 1, (x, z) => (within(body, x + ox, z + oz, 0.2) ? body.hi + heapAt(body, x + ox, z + oz) * 0.5 : null));
    if (still) settle(before);
    else {
      rubble(beams, body, tint.set('#120f0d').clone(), Math.round(clamp((body.hw * body.hd) ** 0.5 * 2.4, 8, 60)), body.hi, 0, 0, 0, 5, true);
      effects.collapse?.({ ...body, high: 6 }, body.hi, tint.set('#3a332d').clone(), true);
    }
  }

  // ---------- What loses its support ----------
  const landAt = ({ region }, x, z) => region.terrain.getHeight(x - region.origin[0], z - region.origin[1]);
  const waiting = []; // bodies that will come down in a moment
  // Only what reaches further down counts as support, or things side by side would hold each other in the air.
  /** How much of a plan (middle, two half axes) rests on bodies other than `self` that reach up to `low`; those in the set `extra` count as standing. */
  function rests(index, self, x, z, ax, az, bx, bz, low, extra) {
    let held = 0;
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const [px, pz] = [x + (ax * i + bx * j) * 0.46, z + (az * i + bz * j) * 0.46];
        if (landAt(index, px, pz) > low - 2.5) {
          held++;
          continue;
        }
        for (const b of index.bodies.get(key(px, pz, YARD)) ?? []) {
          if ((b.gone && !extra?.has(b)) || b === self || b.hi < low - 3.5 || b.lo > low - 1 || !within(b, px, pz, 0.6)) continue;
          held++;
          break;
        }
      }
    }
    return held / 25;
  }
  /** Whether a body stands under or beside a small piece. */
  function held(index, x, z, low) {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const b of index.bodies.get((Math.floor(x / YARD) + i) * 65536 + Math.floor(z / YARD) + j) ?? []) if (!b.gone && b.lo < low - 1 && b.hi > low - 3.5 && within(b, x, z, 1.6)) return true;
    }
    return false;
  }
  /** `plan`: what it is about, if that is a body itself, then the plan and `low` as in rests(). */
  const lost = (index, went, ...plan) => {
    const now = rests(index, ...plan, null);
    return now < 0.36 && rests(index, ...plan, went) - now > 0.07;
  };
  /** Middle and half axes of a piece, as rests() wants them. */
  function planOf(mesh, i) {
    const [e, o] = [mesh.instanceMatrix.array, i * 16];
    const { min, max } = mesh.geometry.boundingBox;
    const [w, d, mx, mz] = [(max.x - min.x) / 2, (max.z - min.z) / 2, (max.x + min.x) / 2, (max.z + min.z) / 2];
    return [e[o + 12] + mesh.matrixWorld.elements[12] + e[o] * mx + e[o + 8] * mz, e[o + 14] + mesh.matrixWorld.elements[14] + e[o + 2] * mx + e[o + 10] * mz, e[o] * w, e[o + 2] * w, e[o + 8] * d, e[o + 10] * d];
  }
  /** `went`: the bodies that have just gone. */
  function hang(index, body, went, dx, dz, still) {
    const r = Math.hypot(body.hw, body.hd) + 2;
    // Towers and upper floors that stood partly on it. (After a while they have their own line in the ledger.)
    if (!still) for (let k = Math.floor((body.x - r - 12) / YARD); k <= Math.floor((body.x + r + 12) / YARD); k++) {
      for (let l = Math.floor((body.z - r - 12) / YARD); l <= Math.floor((body.z + r + 12) / YARD); l++) {
        for (const b of index.bodies.get(k * 65536 + l) ?? []) {
          if (b.gone || b.lo < b.floor + 2.5 || waiting.some((w) => w.b === b)) continue;
          if (Math.hypot(b.x - body.x, b.z - body.z) > r + Math.hypot(b.hw, b.hd)) continue;
          if (lost(index, went, b, b.x, b.z, b.ux * b.hw, b.uz * b.hw, b.vx * b.hd, b.vz * b.hd, b.lo)) waiting.push({ index, b, dx, dz, wait: 0.25 + random() * 0.5 });
        }
      }
    }
    // Battlements, balconies and brackets that stuck out from it and touch nothing else.
    for (let k = Math.floor((body.x - r - 3) / BIN); k <= Math.floor((body.x + r + 3) / BIN); k++) {
      for (let l = Math.floor((body.z - r - 3) / BIN); l <= Math.floor((body.z + r + 3) / BIN); l++) {
        const bin = index.bins.get(k * 65536 + l);
        for (let n = 0; bin && n < bin.length; n += 2) {
          const [mesh, i] = [bin[n], bin[n + 1]];
          if (!mesh) continue;
          const e = mesh.instanceMatrix.array;
          const [x, z] = [e[i * 16 + 12] + mesh.matrixWorld.elements[12], e[i * 16 + 14] + mesh.matrixWorld.elements[14]];
          if (!within(body, x, z, 4.5)) continue;
          const { low, size } = measure(mesh, i);
          const land = landAt(index, x, z);
          if (low < land + 2.5 || low > body.hi + 9 || size[0] * size[2] > 60 || held(index, x, z, low)) continue;
          bin[n] = null;
          loosen(mesh, i, body, land, dx, dz, 0, 0.1);
        }
      }
    }
    // Roofs, floors and beams that ran across from it to something else.
    for (let k = Math.floor((body.x - r - 40) / FIELD); k <= Math.floor((body.x + r + 40) / FIELD); k++) {
      for (let l = Math.floor((body.z - r - 40) / FIELD); l <= Math.floor((body.z + r + 40) / FIELD); l++) {
        for (const { mesh, i, x, z } of index.spans.get(k * 65536 + l) ?? []) {
          if (Math.abs(x - body.x) > r + 40 || Math.abs(z - body.z) > r + 40) continue;
          const bin = index.bins.get(key(x, z, BIN));
          let at = -1;
          for (let k = 0; bin && k < bin.length && at < 0; k += 2) if (bin[k] === mesh && bin[k + 1] === i) at = k;
          if (at < 0) continue; // it lies already
          const { low } = measure(mesh, i);
          const land = landAt(index, x, z);
          if (low < land + 2.5 || !lost(index, went, null, ...planOf(mesh, i), low)) continue;
          bin[at] = null;
          loosen(mesh, i, body, land, dx, dz, 0, 0.15);
        }
      }
    }
  }

  // ---------- What stands on the Wall ----------
  const zones = []; // where it has come down, see breach.js
  const reaches = ({ origin: [ox, oz], half_size: [w, d] }, zone) => zone.x1 > ox - w && zone.x0 < ox + w && zone.z1 > oz - d && zone.z0 < oz + d;
  /** Takes along what stood or hung on the ice, and breaks what the ice falls on. */
  function sink(index, zone, still) {
    const before = falling.length;
    const { region } = index;
    const middle = { x: (zone.x0 + zone.x1) / 2, z: (zone.z0 + zone.z1) / 2, ux: 1, uz: 0, vx: 0, vz: 1, hw: 1, hd: 1, high: 1, lo: 0, hi: 0 };
    const struck = new Set();
    for (let k = Math.floor(zone.x0 / YARD); k <= Math.floor(zone.x1 / YARD); k++) {
      for (let l = Math.floor(zone.z0 / YARD); l <= Math.floor(zone.z1 / YARD); l++) for (const b of index.bodies.get(k * 65536 + l) ?? []) if (!b.gone) struck.add(b);
    }
    for (const b of struck) {
      if (b.lo > zone.cut(b.x, b.z) - 2) b.gone = true; // its pieces go below
      else if (zone.heap(b.x, b.z) > 2.2 && b.lo < b.floor + 6) collapse(index, b, 0, Math.sign(b.z - zone.middle(b.x)) || 1, 3, { still });
    }
    for (let k = Math.floor(zone.x0 / BIN); k <= Math.floor(zone.x1 / BIN); k++) {
      for (let l = Math.floor(zone.z0 / BIN); l <= Math.floor(zone.z1 / BIN); l++) {
        const bin = index.bins.get(k * 65536 + l);
        for (let n = 0; bin && n < bin.length; n += 2) {
          if (!bin[n]) continue;
          const [mesh, i] = [bin[n], bin[n + 1]];
          const { x, z, low, top, size } = measure(mesh, i);
          const cut = zone.cut(x, z);
          if (low < cut - 1.5 && top < cut + 8) continue;
          bin[n] = null;
          loosen(mesh, i, middle, zone.land(x, z) + zone.heap(x, z), 0, Math.sign(z - zone.middle(x)) || 1, 12, clamp((low - cut) / 120, 0, 1));
          const piece = falling[falling.length - 1];
          // Long rails and ropes break up on the way.
          if (Math.max(...size) > 22) piece.tiny = true;
        }
      }
    }
    const [ox, oz] = region.origin;
    const inside = (x, z) => zone.cut(x, z) < Infinity || zone.heap(x, z) > 1.5;
    for (const hear of listeners) hear({ inside, top: Infinity });
    region.surface.lower?.(middle.x - ox, middle.z - oz, Math.max(zone.x1 - zone.x0, zone.z1 - zone.z0) / 2, (x, z) => (zone.cut(x + ox, z + oz) < Infinity ? zone.land(x + ox, z + oz) : null));
    if (still) settle(before);
  }

  /** A region is there again: what was broken lies broken, what was burnt is black. A few ruins at a time. */
  function* recall(index) {
    const { region } = index;
    const { surface } = region;
    for (const zone of zones) if (reaches(region, zone)) sink(index, zone, true);
    const page = ledger.get(region.id);
    if (page) {
      const known = new Map(index.list.map((body) => [nameOf(body), body]));
      const again = (list, act) => (function* () {
        for (const [name, how] of [...list]) {
          if (region.surface !== surface) return; // unloaded meanwhile
          const body = known.get(name);
          if (!body) continue;
          recalling = true;
          try {
            act(body, how);
          } finally {
            recalling = false;
          }
          yield;
        }
      })();
      yield* again(page.sooty, (body, amount) => char(body, amount));
      yield* again(page.gutted.entries(), (body) => gut(body, true));
      yield* again(page.fallen, (body, { burnt, dx, dz }) => collapse(index, body, dx, dz, 0, { burnt, still: true }));
    }
    flush();
  }

  // ---------- Rubble of long ago ----------
  // The stones of a fall lie in a ring: the newest take the place of the oldest. Ruins that have lost theirs, or come
  // from an earlier visit, get a pile of their own, drawn only round the dragon.
  const NEAR = 320;
  const old = [heap(stones.mesh.geometry, 5200), heap(beams.mesh.geometry, 1800, true)];
  const tray = [heap(stones.mesh.geometry, 200), heap(beams.mesh.geometry, 60, true)];
  for (const { mesh } of tray) mesh.visible = false;
  let lying = []; // ruins whose piles are drawn at the moment
  let look = 0;
  /** Lets the stones fall once, unseen, and notes where they come to rest. */
  function pileOf({ body, lay }) {
    const [before, rolled] = [falling.length, seed];
    seed = 1 + (Math.abs(Math.round(body.x * 7919 + body.z * 104729)) % 2147483645); // each time the same
    for (const to of tray) to.next = to.mesh.count = 0;
    lay(tray, 0.85);
    settle(before);
    seed = rolled;
    return tray.map(({ mesh }) => {
      touched.delete(mesh.instanceMatrix);
      return { matrices: mesh.instanceMatrix.array.slice(0, mesh.count * 16), colors: mesh.instanceColor.array.slice(0, mesh.count * 3) };
    });
  }
  function tend(dt, { x, z }) {
    if ((look -= dt) > 0) return;
    look = 0.4;
    const near = [];
    for (const region of world.regions) {
      const index = region.surface && indexes.get(region.surface);
      if (!index?.ruins.length || !region.modules_.length) continue;
      for (const ruin of index.ruins) {
        ruin.far = Math.hypot(ruin.body.x - x, ruin.body.z - z);
        if (ruin.far < NEAR && stones.total - ruin.how.stones > STONES * 0.9) near.push(ruin);
      }
    }
    near.sort((a, b) => a.far - b.far);
    const until = performance.now() + 4;
    for (const ruin of near) {
      if (ruin.pile) continue;
      if (performance.now() > until) {
        look = 0; // the rest in the next picture
        break;
      }
      ruin.pile = pileOf(ruin);
    }
    const drawn = near.filter((ruin) => ruin.pile);
    if (drawn.length === lying.length && drawn.every((ruin) => lying.includes(ruin))) return;
    lying = drawn;
    old.forEach(({ mesh, most }, k) => {
      let n = 0;
      for (const { pile } of drawn) {
        const { matrices, colors } = pile[k];
        const count = Math.min(most - n, colors.length / 3);
        mesh.instanceMatrix.array.set(matrices.subarray(0, count * 16), n * 16);
        mesh.instanceColor.array.set(colors.subarray(0, count * 3), n * 3);
        n += count;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    });
  }

  const up = new THREE.Vector3(0, 1, 0);
  /** Moves a piece on by `dt`; true once it lies. */
  function fall(p, dt) {
    if (p.wait > 0) {
      p.wait -= dt;
      return false;
    }
    const done = advance(p, dt);
    draw(p, done);
    return done || p.age > 9;
  }
  function draw(p, done) {
    if (p.sink) {
      const t = Math.min(1, p.age / p.sink);
      const k = t * t;
      const wide = 1 + ((p.wide ?? 1.1) - 1) * k;
      move.makeScale(wide, 1 + (p.keep - 1) * k, wide).multiply(p.base);
      turn.makeRotationAxis(axis.set(p.ax, 0, p.az), p.lean * k);
      m.multiplyMatrices(turn, move);
      const y = p.y > p.ground ? p.y + (p.ground - p.y) * k : p.y;
      write(p, m.setPosition(p.x - p.x0, y, p.z - p.z0));
      return;
    }
    turn.makeRotationAxis(axis.set(p.ax, p.ay, p.az).lengthSq() > 0.01 ? axis.normalize() : up, p.angle);
    m.multiplyMatrices(turn, p.base);
    if (done && p.tiny) m.makeScale(0, 0, 0);
    write(p, m.setPosition(p.x - (p.x0 ?? 0), p.y, p.z - (p.z0 ?? 0)));
  }
  function advance(p, dt) {
    p.age += dt;
    if (p.sink) return p.age >= p.sink;
    p.vy -= G * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.angle = Math.min(p.most ?? 1e9, p.angle + p.spin * dt);
    // What a roof that falls in throws over the walls goes on down to the street.
    if (p.over && !within(p.heap, p.x, p.z, -0.2)) {
      p.over = false;
      p.ground = Math.min(p.ground, landAt(p.heap, p.x, p.z));
      p.most = 9;
    }
    const floor = p.ground + p.rest + heapAt(p.heap, p.x, p.z);
    let done = false;
    if (p.y < floor && p.vy < 0) {
      p.y = floor;
      if (p.bounce && p.vy < -4) {
        p.vy *= -p.bounce;
        p.vx *= 0.5;
        p.vz *= 0.5;
        p.spin *= 0.5;
      } else done = true;
    }
    return done;
  }

  // ---------- Meeting the dragon ----------
  const balls = Array.from({ length: PARTS }, () => ({ x: 0, z: 0, r: 0 }));
  const met = new Set();
  function collide(dt, state, { stand, wingspan, weight }) {
    const index = here(state.x, state.z);
    if (!index) return;
    const n = bodyAt(state, stand, wingspan, balls);
    const power = weight * (1 + Math.min(60, Math.abs(state.speed)) / 120);
    const [dx, dz] = [Math.sin(state.yaw) * Math.sign(state.speed || 1), Math.cos(state.yaw) * Math.sign(state.speed || 1)];
    const roof = state.landed && state.y - world.ground(state.x, state.z) > 2;
    // The way through a gate stays open from the moment the head is in it until the tail has left it.
    let indoors = world.ceiling(state.x, state.z, state.y) < Infinity;
    if (state.landed) for (const k of [1, 2, 5, 6]) indoors ||= world.ceiling(balls[k].x, balls[k].z, state.y) < Infinity;
    let [px, pz] = [0, 0];
    let held = 0;
    let broke = 0;
    met.clear();
    for (let k = 0; k < n; k++) {
      const { x, z, r } = balls[k];
      // Feet that come down reach further than a dragon that walks.
      const wide = state.touchdown && state.landed ? r * 1.25 : r;
      const under = state.landed ? state.y : state.hip - r * 0.8;
      for (let i = Math.floor((x - wide) / YARD); i <= Math.floor((x + wide) / YARD); i++) {
        for (let j = Math.floor((z - wide) / YARD); j <= Math.floor((z + wide) / YARD); j++) {
          for (const b of index.bodies.get(i * 65536 + j) ?? []) {
            if (b.gone || met.has(b)) continue;
            const [ex, ez] = [x - b.x, z - b.z];
            const [u, v] = [ex * b.ux + ez * b.uz, ex * b.vx + ez * b.vz];
            const [ou, ov] = [Math.abs(u) - b.hw, Math.abs(v) - b.hd];
            const strong = power >= b.need;
            const size = strong ? wide : r * 0.62; // light dragons squeeze through narrow streets
            const away = Math.hypot(Math.max(0, ou), Math.max(0, ov));
            if (away > size) continue;
            if (b.hi < under + (state.landed ? stand * (strong ? 0.12 : roof ? 1.1 : 0.5) : 0) || b.lo > under + stand * 1.7) continue;
            if (strong) {
              met.add(b);
              if (broke < 3) {
                broke++;
                collapse(index, b, dx, dz, Math.min(30, Math.abs(state.speed)));
                state.speed *= 1 - clamp((b.need / power) * 0.45, 0.04, 0.4);
              }
              continue;
            }
            if (indoors) continue;
            // Out by the shortest way.
            const [su, sv] = [Math.sign(u) || 1, Math.sign(v) || 1];
            let [nu, nv, deep] = [0, 0, 0];
            if (away > 0) [nu, nv, deep] = [(Math.max(0, ou) / away) * su, (Math.max(0, ov) / away) * sv, size - away];
            else if (ou > ov) [nu, deep] = [su, size - ou];
            else [nv, deep] = [sv, size - ov];
            const [ax, az] = [(b.ux * nu + b.vx * nv) * deep, (b.uz * nu + b.vz * nv) * deep];
            if (Math.abs(ax) > Math.abs(px)) px = ax;
            if (Math.abs(az) > Math.abs(pz)) pz = az;
            held = Math.max(held, -(ax * dx + az * dz) / deep);
          }
        }
      }
    }
    if (px || pz) {
      const k = Math.min(1, dt * 9);
      state.x += px * k;
      state.z += pz * k;
      if (held > 0) state.speed *= 1 - Math.min(0.9, held * dt * (state.landed ? 7 : 2));
    }
  }

  return {
    get falling() {
      return falling.length;
    },
    /**
     * Whether what stands at a point would give way under a dragon of that weight. Then the ground below counts for it
     * and not the roof.
     */
    yields(x, z, weight) {
      const index = here(x, z);
      let found = false;
      for (const b of index?.bodies.get(key(x, z, YARD)) ?? []) {
        if (b.gone || !within(b, x, z, 0.8)) continue;
        if (b.need > weight) return false;
        found = true;
      }
      return found;
    },
    /** Call when a region has been loaded: finds out bit by bit what stands there, and what lies there since last time. */
    welcome(region) {
      if (region.surface) building.set(region.surface, { region, work: build(region) });
    },
    /** Finishes that at once where there are ruins, for as long as nobody sees the world. */
    async ready() {
      for (const [surface, { region, work }] of building) {
        if (!ledger.has(region.id) && !zones.some((zone) => reaches(region, zone))) continue;
        for (let from = performance.now(); !work.next().done; ) {
          if (performance.now() - from < 40) continue;
          await new Promise((resolve) => setTimeout(resolve, 0));
          from = performance.now();
        }
        building.delete(surface);
      }
    },
    /** What memory.js writes down: one record for each region. */
    past: {
      take() {
        const records = new Map();
        // What is on fire at this moment will have burnt down by the next visit.
        const alight = [...burning()];
        for (const { body } of alight) pageOf(body.region);
        for (const id of news) {
          const { fallen, sooty, gutted } = ledger.get(id);
          records.set(id, { fallen: [...fallen].map(([name, { burnt, dx, dz }]) => [name, burnt, dx, dz]), sooty: [...sooty], gutted: [...gutted] });
        }
        for (const { body, fuel } of alight) {
          const record = records.get(body.region.id);
          if (fuel === 1) record.fallen.push([nameOf(body), true, 0, 0]);
          else record.gutted.push(nameOf(body));
          record.sooty.push([nameOf(body), fuel === 1 ? 0.93 : 0.8]);
        }
        news.clear();
        return records;
      },
      give(id, { fallen, sooty, gutted }) {
        const laid = -1e9; // its stones have still to be laid
        ledger.set(id, { fallen: new Map(fallen.map(([name, burnt, dx, dz]) => [name, { burnt, dx, dz, stones: laid }])), sooty: new Map(sooty), gutted: new Set(gutted) });
      },
    },
    /** Stones and beams of long ago that are drawn at the moment. */
    get piles() {
      return old[0].mesh.count + old[1].mesh.count;
    },
    /** How many buildings have come down. */
    get lost() {
      let sum = 0;
      for (const { fallen } of ledger.values()) sum += fallen.size;
      return sum;
    },
    /** Whether a point of a region (in the world) lies where a building came down: no gate or room is left there. */
    open(region, x, z) {
      if (!ledger.get(region.id)?.fallen.size || !indexes.has(region.surface)) return false;
      for (const b of indexes.get(region.surface).bodies.get(key(x, z, YARD)) ?? []) if (b.gone && b.high > 6 && within(b, x, z, 0.5)) return true;
      return false;
    },
    /** Calls `visit(body)` for the buildings within `reach` metres of a point. */
    near(x, z, reach, visit) {
      const index = here(x, z);
      if (!index) return;
      met.clear();
      for (let i = Math.floor((x - reach) / YARD); i <= Math.floor((x + reach) / YARD); i++) {
        for (let j = Math.floor((z - reach) / YARD); j <= Math.floor((z + reach) / YARD); j++) {
          for (const b of index.bodies.get(i * 65536 + j) ?? []) {
            if (b.gone || met.has(b) || !within(b, x, z, reach)) continue;
            met.add(b);
          }
        }
      }
      for (const b of [...met]) visit(b);
    },
    /** Whether it burns: 1 a house that burns down, 0.5 a great building of which the fire takes the roof, 0 bare stone. */
    fuel(body) {
      if (body.fuel !== undefined) return body.fuel;
      let roof = false;
      piecesOf(indexOf(body.region), body, (mesh, i) => {
        if (roof) return;
        const { size, low, top, upright } = measure(mesh, i);
        const large = size[0] * size[2] > Math.min(12, body.hw * body.hd);
        roof = large && low > body.hi - 2.5 && top > body.hi + 1 && (!upright || mesh.geometry.attributes.surf?.array[0] > 1.5);
      });
      const area = body.hw * body.hd * 4;
      const small = body.high < 17 && area < 700 && Math.min(body.hw, body.hd) > 1.2;
      return (body.fuel = small && (roof || (body.high < 11 && area < 260)) ? 1 : roof ? 0.5 : 0);
    },
    char,
    gut,
    /**
     * The Wall has come down there. `zone`: x0, x1, z0, z1, cut(x, z) the height above which nothing holds any more,
     * heap(x, z) how high ice lies there, land(x, z) the ground, middle(x) the line of the Wall.
     */
    undermine(zone) {
      // First look at the regions as they stand: one that is looked at later finds the zone and lies in ruins at once.
      const near = world.regions.filter((region) => region.modules_.length && region.surface && reaches(region, zone)).map(indexOf);
      zones.push(zone);
      for (const index of near) sink(index, zone, false);
    },
    /** Shutters, doors and signs burn first. */
    strip: (body) => clearAway(indexOf(body.region), body),
    burnDown(body) {
      const index = indexes.get(body.region.surface);
      if (index) collapse(index, body, 0, 0, 0, { burnt: true });
      // Its region has gone meanwhile: it will be found burnt down.
      else if (!body.gone) pageOf(body.region).fallen.set(nameOf(body), { burnt: true, dx: 0, dz: 0, stones: -1e9 });
    },
    /** `state` is the flight state: it loses speed to what it breaks and is pushed aside by what holds. */
    update(dt, state, dragon) {
      if (state) collide(dt, state, dragon);
      for (let n = waiting.length - 1; n >= 0; n--) {
        const { index, b, dx, dz } = waiting[n];
        if ((waiting[n].wait -= dt) > 0) continue;
        waiting.splice(n, 1);
        if (index.region.surface && indexes.get(index.region.surface) === index) collapse(index, b, dx, dz, 1);
      }
      // Regions that have just been loaded, a little per frame.
      for (const [surface, { region, work }] of building) {
        const until = performance.now() + (ledger.has(region.id) ? 3 : 1.5);
        let done = false;
        while (!done && performance.now() < until) done = work.next().done;
        if (done) building.delete(surface);
        break;
      }
      for (let n = falling.length - 1; n >= 0; n--) {
        if (!fall(falling[n], dt)) continue;
        falling[n] = falling[falling.length - 1];
        falling.pop();
      }
      if (state) tend(dt, state);
      flush();
    },
  };
}
