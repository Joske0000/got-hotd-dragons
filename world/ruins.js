// Buildings that give way. Every module puts its houses, walls and towers together from single pieces (kit.add), so
// nothing has to be described here: the large upright pieces are the bodies of buildings, and whatever stands on,
// in or against such a body belongs to it. A dragon that is heavy enough brings a body down with all its pieces and
// leaves a heap of rubble; one that is too light is held up by it, and can stand on its roof.
import { ruinsOf } from '../kings-landing/shared/ruin.js';
import { bodyAt, PARTS } from './body.js';

const G = 9.81;
const BIN = 12; // metres, squares that hold pieces
const YARD = 24; // and those that hold bodies
const STONES = 5200;
const BEAMS = 1500;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const key = (x, z, size) => Math.floor(x / size) * 65536 + Math.floor(z / size);

/** Tons a dragon has to weigh to break a body `wide` metres thick that rises `high` metres over the ground. */
export const strength = (wide, high) => 45 + wide * high * (wide < 8 && high > wide * 2.2 ? 0.95 : 0.55);

export function createRuins(THREE, scene, { world, effects }) {
  const listeners = ruinsOf(THREE);
  const indexes = new WeakMap(); // region.surface -> index, so a region that was loaded anew starts whole again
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
  const heap = (geometry, count) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.95 }), count);
    mesh.setColorAt(0, new THREE.Color());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    group.add(mesh);
    return { mesh, next: 0, most: count };
  };
  const stones = heap(broken(new THREE.BoxGeometry(1, 0.7, 0.85, 2, 2, 2), 0.09), STONES);
  const beams = heap(broken(new THREE.BoxGeometry(0.16, 0.16, 1, 1, 1, 3), 0.05), BEAMS);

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
    if (indexes.has(region.surface)) return indexes.get(region.surface);
    const [ox, oz] = region.origin;
    const bins = new Map();
    const bodies = new Map();
    region.root.updateMatrixWorld(true);
    region.root.traverse((mesh) => {
      if (!mesh.isInstancedMesh || !mesh.userData.parts || mesh.userData.soft || mesh.material.transparent) return;
      const { elements: w } = mesh.matrixWorld;
      if (Math.abs(w[0] - 1) > 1e-4 || Math.abs(w[5] - 1) > 1e-4) return; // pieces of something that is turned as a whole
      mesh.geometry.computeBoundingBox();
      box.copy(mesh.geometry.boundingBox);
      const [bw, bh, bd] = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z];
      const [bx, bz] = [(box.max.x + box.min.x) / 2, (box.max.z + box.min.z) / 2];
      const edge = Math.abs(bw - bd) < 0.01 && onEdge(mesh.geometry, bw / 2);
      const e = mesh.instanceMatrix.array;
      for (let i = 0, o = 0; i < mesh.count; i++, o += 16) {
        const [x, z] = [e[o + 12] + w[12], e[o + 14] + w[14]];
        const at = key(x, z, BIN);
        const bin = bins.get(at);
        if (bin) bin.push(mesh, i);
        else bins.set(at, [mesh, i]);
        // Upright and thick enough to be the body of something?
        const [sx, sy, sz] = [Math.hypot(e[o], e[o + 1], e[o + 2]), Math.hypot(e[o + 4], e[o + 5], e[o + 6]), Math.hypot(e[o + 8], e[o + 9], e[o + 10])];
        if (sy * bh < 2.2 || sx * bw < 1.9 || sz * bd < 1.9 || sx * bw > 70 || sz * bd > 70 || Math.abs(e[o + 5]) < sy * 0.96) continue;
        const [a, b] = [e[o + 13] + w[13] + e[o + 5] * box.min.y, e[o + 13] + w[13] + e[o + 5] * box.max.y];
        const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
        const body = {
          mesh, i, lo, hi, gone: false, floor: 0,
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
        const r = Math.hypot(body.hw, body.hd);
        for (let k = Math.floor((body.x - r) / YARD); k <= Math.floor((body.x + r) / YARD); k++) {
          for (let l = Math.floor((body.z - r) / YARD); l <= Math.floor((body.z + r) / YARD); l++) {
            const yard = bodies.get(k * 65536 + l);
            if (yard) yard.push(body);
            else bodies.set(k * 65536 + l, [body]);
          }
        }
      }
    });
    const index = { region, bins, bodies };
    indexes.set(region.surface, index);
    return index;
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
  const touched = new Map(); // attribute -> [first, last]
  function write({ mesh, i }, matrix) {
    matrix.toArray(mesh.instanceMatrix.array, i * 16);
    const range = touched.get(mesh.instanceMatrix);
    if (!range) touched.set(mesh.instanceMatrix, [i, i]);
    else [range[0], range[1]] = [Math.min(range[0], i), Math.max(range[1], i)];
  }

  function rubble(to, body, color, count, ground, dx, dz, speed) {
    for (let n = 0; n < count; n++) {
      const i = to.next;
      to.next = (to.next + 1) % to.most;
      to.mesh.count = Math.max(to.mesh.count, i + 1);
      // It breaks out of the walls, mostly at the edges.
      const [u, v] = [spread(1), spread(1)];
      const rim = random() < 0.6 ? 1 / Math.max(Math.abs(u), Math.abs(v), 0.2) : 1;
      const [pu, pv] = [u * rim * body.hw * 0.98, v * rim * body.hd * 0.98];
      const long = to === beams;
      const size = long ? 1.6 + random() * 3.4 : (0.28 + random() ** 2.2 * 1.5) * (1 + Math.min(1, body.high / 45));
      m.makeScale(long ? 1 + random() * 1.1 : size, long ? 1 + random() * 0.8 : size, size);
      const [ox, oz] = [body.ux * pu + body.vx * pv, body.uz * pu + body.vz * pv];
      const out = Math.hypot(ox, oz) || 1;
      const force = 0.5 + random() * 2.6;
      tint.copy(color).multiplyScalar(0.62 + random() * 0.55);
      to.mesh.setColorAt(i, tint);
      falling.push({
        mesh: to.mesh, i, base: m.clone(), x: body.x + ox, z: body.z + oz, y: ground + 0.5 + random() ** 1.5 * body.high * 0.9,
        vx: (ox / out) * force + dx * speed * 0.3 * random(), vz: (oz / out) * force + dz * speed * 0.3 * random(), vy: spread(1.6),
        ax: spread(1), ay: spread(0.6), az: spread(1), angle: random() * 6, spin: 1 + random() * 5, wait: random() * 0.35, ground, rest: long ? 0.1 + random() * 0.6 : size * 0.2, heap: body, bounce: 0.25, age: 0,
      });
    }
    to.mesh.instanceColor.needsUpdate = true;
  }

  /** How high the heap lies at a point of the plan of a body: more in the middle than at the edges. */
  const heapAt = (b, x, z) => {
    const [dx, dz] = [x - b.x, z - b.z];
    const edge = Math.max(Math.abs(dx * b.ux + dz * b.uz) / b.hw, Math.abs(dx * b.vx + dz * b.vz) / b.hd);
    return clamp(b.high * 0.09, 0.4, 2.6) * clamp(1.25 - edge, 0, 1);
  };

  function collapse(index, body, dx, dz, speed) {
    const { region } = index;
    const r = Math.hypot(body.hw, body.hd) + 1.5;
    const ground = body.floor;
    body.gone = true;
    for (let k = Math.floor((body.x - r) / YARD); k <= Math.floor((body.x + r) / YARD); k++) {
      for (let l = Math.floor((body.z - r) / YARD); l <= Math.floor((body.z + r) / YARD); l++) {
        for (const other of index.bodies.get(k * 65536 + l) ?? []) if (!other.gone && within(body, other.x, other.z, 0.6) && other.hw * other.hd < body.hw * body.hd * 1.7) other.gone = true;
      }
    }
    tint.set('#ffffff');
    if (body.mesh.instanceColor) body.mesh.getColorAt(body.i, tint);
    const color = tint.clone().multiply(body.mesh.material.color);

    for (let k = Math.floor((body.x - r) / BIN); k <= Math.floor((body.x + r) / BIN); k++) {
      for (let l = Math.floor((body.z - r) / BIN); l <= Math.floor((body.z + r) / BIN); l++) {
        const bin = index.bins.get(k * 65536 + l);
        for (let n = 0; bin && n < bin.length; n += 2) {
          const [mesh, i] = [bin[n], bin[n + 1]];
          if (!mesh) continue;
          const e = mesh.instanceMatrix.array;
          const o = i * 16;
          const [x, y, z] = [e[o + 12] + mesh.matrixWorld.elements[12], e[o + 13], e[o + 14] + mesh.matrixWorld.elements[14]];
          if (!within(body, x, z, 0.9)) continue;
          const bounds = mesh.geometry.boundingBox;
          const size = [0, 1, 2].map((c) => Math.hypot(e[o + c * 4], e[o + c * 4 + 1], e[o + c * 4 + 2]) * (bounds.max.getComponent(c) - bounds.min.getComponent(c)));
          const plan = size[0] * size[2];
          if (plan > body.hw * body.hd * 4 * 2.2 && plan > 40) continue; // the terrace it stands on
          const upright = Math.abs(e[o + 5]) > 0.9 * Math.hypot(e[o + 4], e[o + 5], e[o + 6]);
          const top = upright ? y + Math.max(e[o + 5] * bounds.max.y, e[o + 5] * bounds.min.y) : y + size[1] / 2;
          if (top < ground + 0.9) continue; // its foundations stay
          bin[n] = null;
          const base = new THREE.Matrix4().fromArray(e, o);
          base.elements[12] = base.elements[13] = base.elements[14] = 0;
          const piece = { mesh, i, base, x, y, z, x0: mesh.matrixWorld.elements[12], z0: mesh.matrixWorld.elements[14], ground, age: 0 };
          const a = random() * 6.283;
          if (upright && size[1] > 2 && Math.min(size[0], size[2]) > 1.4) {
            // Walls sink into themselves.
            const drop = Math.max(1, y + size[1] - ground);
            Object.assign(piece, { sink: Math.sqrt((2 * drop) / G) * 1.3, ax: Math.cos(a), ay: 0, az: Math.sin(a), lean: 0.05 + random() * 0.16, keep: clamp((body.high * 0.05) / size[1], 0.03, 0.3), wait: clamp((y - ground) / 60, 0, 0.4) });
          } else {
            const out = Math.hypot(x - body.x, z - body.z) || 1;
            const force = 0.4 + random() * 1.8;
            const large = Math.max(...size);
            Object.assign(piece, {
              vx: ((x - body.x) / out) * force + dx * speed * 0.22, vz: ((z - body.z) / out) * force + dz * speed * 0.22, vy: 0,
              ax: Math.cos(a), ay: spread(0.4), az: Math.sin(a), angle: 0, spin: (0.3 + random()) * clamp(5 / large, 0.12, 2.4), most: large > 3 ? 0.55 : 9,
              wait: random() * 0.2 + clamp((y - ground) / 90, 0, 0.3), rest: 0.12 + random() * 0.3, heap: body, bounce: 0, tiny: size[0] * size[1] * size[2] < 0.05 || mesh.material.emissiveIntensity > 2,
            });
          }
          falling.push(piece);
        }
      }
    }

    // What hangs on it goes with it, and the map of what one can stand on is brought up to date.
    const zone = { inside: (x, z) => within(body, x, z, 1.4), top: body.hi };
    for (const hear of listeners) hear(zone);
    region.surface.lower?.(body.x - region.origin[0], body.z - region.origin[1], r + 1, (x, z) => {
      const [wx, wz] = [x + region.origin[0], z + region.origin[1]];
      return within(body, wx, wz, 1.6) ? region.terrain.getHeight(x, z) + heapAt(body, wx, wz) * 0.5 : null;
    });
    const volume = body.hw * body.hd * 4 * Math.min(body.high, 40);
    const house = body.high < 17 && Math.min(body.hw, body.hd) > 1.9;
    rubble(stones, body, color, Math.round(clamp(volume ** 0.6 * 1.1, 12, 190) * (house ? 0.8 : 1)), ground, dx, dz, speed);
    if (house) rubble(beams, body, tint.set('#5d4733').clone(), Math.round(clamp(volume ** 0.5 * 0.7, 6, 26)), ground, dx, dz, speed);
    effects.collapse?.(body, ground, color);
  }

  const up = new THREE.Vector3(0, 1, 0);
  function fall(p, dt) {
    if (p.wait > 0) {
      p.wait -= dt;
      return false;
    }
    p.age += dt;
    if (p.sink) {
      const t = Math.min(1, p.age / p.sink);
      const k = t * t;
      move.makeScale(1 + 0.1 * k, 1 + (p.keep - 1) * k, 1 + 0.1 * k).multiply(p.base);
      turn.makeRotationAxis(axis.set(p.ax, 0, p.az), p.lean * k);
      m.multiplyMatrices(turn, move);
      const y = p.y > p.ground ? p.y + (p.ground - p.y) * k : p.y;
      write(p, m.setPosition(p.x - p.x0, y, p.z - p.z0));
      return t >= 1;
    }
    p.vy -= G * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.angle = Math.min(p.most ?? 1e9, p.angle + p.spin * dt);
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
    turn.makeRotationAxis(axis.set(p.ax, p.ay, p.az).lengthSq() > 0.01 ? axis.normalize() : up, p.angle);
    m.multiplyMatrices(turn, p.base);
    if (done && p.tiny) m.makeScale(0, 0, 0);
    write(p, m.setPosition(p.x - (p.x0 ?? 0), p.y, p.z - (p.z0 ?? 0)));
    return done || p.age > 9;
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
    /** `state` is the flight state: it loses speed to what it breaks and is pushed aside by what holds. */
    update(dt, state, dragon) {
      if (state) collide(dt, state, dragon);
      for (let n = falling.length - 1; n >= 0; n--) {
        if (!fall(falling[n], dt)) continue;
        falling[n] = falling[falling.length - 1];
        falling.pop();
      }
      for (const [attribute, [first, last]] of touched) {
        attribute.addUpdateRange(first * 16, (last - first + 1) * 16);
        attribute.needsUpdate = true;
      }
      touched.clear();
    },
  };
}
