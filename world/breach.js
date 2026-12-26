// The Wall under fire: the jet runs along the ice and melts into it, chunks and steam come off, cracks shoot up, and then
// a whole stretch comes down in blocks as big as houses, in a cloud of snow. wounds.js knows how much is left and what
// falls, ice.js draws the hurt Wall; here is all that moves, and the heap that stays.
import { plantlifeOf } from '../kings-landing/shared/plantlife.js';

const BLOCKS = 1100; // of ice that lie about
const WARNING = 1.7; // seconds between the first crack and the fall
const GROWING = 6.5; // seconds until the heap has its height
const G = 9.81;

export function createBreach(THREE, { scene, wall, wounds, ice, ground, effects, ruins, steam }) {
  const group = new THREE.Group();
  group.name = 'breach';
  scene.add(group);
  let seed = 31;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spread = (v) => (random() - 0.5) * 2 * v;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- Blocks ----------
  /** A rough block of ice, about one metre each way. */
  function boulder(k) {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
    const p = g.attributes.position;
    const dice = (x, y, z, n) => Math.abs(Math.sin(x * 91.7 + y * 47.3 + z * 73.1 + n * 17.9 + k * 5.3) * 43758.5453) % 1;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      // Corners have broken off, edges are chipped.
      const rim = [x, y, z].filter((v) => Math.abs(v) > 0.49).length;
      const less = 1 - (rim === 3 ? 0.1 + 0.26 * dice(x, y, z, 1) : rim === 2 ? 0.02 + 0.13 * dice(x, y, z, 2) : 0.05 * dice(x, y, z, 3));
      p.setXYZ(i, x * less, y * less, z * less);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    g.dispose();
    return flat;
  }
  const pools = [0, 1].map((k) => {
    const mesh = new THREE.InstancedMesh(boulder(k), ice.blocks, BLOCKS / 2);
    const home = new THREE.InstancedBufferAttribute(new Float32Array((BLOCKS / 2) * 3), 3);
    mesh.geometry.setAttribute('home', home);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return { mesh, home, next: 0, dirty: false };
  });
  const moving = new Map(); // `pool:instance` -> block
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const still = (block) => {
    const { pool, i } = block;
    pool.mesh.setMatrixAt(i, m.compose(at.set(block.x, block.y, block.z), block.turn, size.set(block.sx, block.sy, block.sz)));
    pool.dirty = true;
  };
  function drop(block) {
    const k = random() < 0.5 ? 0 : 1;
    const pool = pools[k];
    const i = pool.next;
    pool.next = (pool.next + 1) % (BLOCKS / 2);
    pool.mesh.count = Math.max(pool.mesh.count, i + 1);
    const made = { pool, i, turn: new THREE.Quaternion(), axis: new THREE.Vector3(spread(1), spread(0.4), spread(1)).normalize(), spin: 0, vx: 0, vy: 0, vz: 0, wait: 0, hit: 0, small: false, keep: 1, age: 0, ...block };
    // The ice keeps its markings, so at first nothing shows but the cracks.
    pool.home.setXYZ(i, made.x, made.y, made.z);
    pool.home.needsUpdate = true;
    moving.set(`${k}:${i}`, made);
    still(made);
    return made;
  }

  // The ground as it is at this moment, with the heap that grows.
  const lies = (x, z) => Math.max(ground(x, z), wounds.heapTop(x, z));
  function move(block, dt) {
    if ((block.wait -= dt) > 0) return false;
    block.age += dt;
    block.vy -= G * dt;
    block.x += block.vx * dt;
    block.y += block.vy * dt;
    block.z += block.vz * dt;
    if (block.spin) block.turn.premultiply(q.setFromAxisAngle(block.axis, block.spin * dt));
    const half = Math.min(block.sx, block.sy, block.sz) * 0.5;
    const land = lies(block.x, block.z);
    if (block.hit) {
      // It has burst: what is left tumbles on for a moment and comes to rest.
      block.hit += dt;
      const k = Math.min(1, dt * 7);
      for (const side of ['sx', 'sy', 'sz']) block[side] += (block[`${side}1`] - block[side]) * k;
      if (block.y < land + half * 0.45) {
        block.y = land + half * 0.45;
        block.vy = Math.max(0, block.vy);
        const drag = Math.exp(-3.2 * dt);
        block.vx *= drag;
        block.vz *= drag;
        block.spin *= Math.exp(-2.6 * dt);
      }
      still(block);
      return block.hit > 3.4 && wounds.heaps.every((heap) => heap.grown === 1 || Math.abs(heap.x - block.x) > heap.wide + 20);
    }
    if (block.y < land + half * 0.6) {
      block.y = land + half * 0.6;
      const speed = -block.vy;
      block.hit = 0.001;
      for (const side of ['sx', 'sy', 'sz']) block[`${side}1`] = block.small ? block[side] : clamp(block[side] * (0.24 + 0.3 * random()), 1.2, 6.5);
      const out = Math.sign(block.z - wall.centre(block.x)) || 1;
      block.vx = spread(speed * 0.16);
      block.vz = out * speed * (0.05 + 0.2 * random());
      block.vy = speed * 0.06 * random();
      block.spin = (0.6 + 2 * random()) * (random() < 0.5 ? -1 : 1);
      if (!block.small) {
        const wide = Math.max(block.sx, block.sz);
        effects.quake(clamp(wide * speed * 0.0011, 0, 0.5), block);
        if (random() < 0.75) steam(block.x, block.y + 3, block.z + out * 4, 7 + wide * 0.8, 0.62, 6 + 5 * random());
        for (let k = 0; k < 2; k++) {
          const s = 0.8 + 2.4 * random() ** 2;
          drop({ x: block.x + spread(wide * 0.4), y: block.y + 2, z: block.z + spread(wide * 0.4), sx: s * (0.7 + 0.6 * random()), sy: s * 0.8, sz: s, vx: spread(speed * 0.2), vy: speed * (0.1 + 0.2 * random()), vz: out * speed * 0.32 * random() + spread(3), spin: spread(5), small: true });
        }
      } else effects.powder(block, 0.5);
    }
    still(block);
    return block.age > 20;
  }

  // ---------- The heap ----------
  const mounds = [];
  function heapMesh(heap) {
    const { nx, nz, step, x0, z0, rise, land } = heap;
    const place = new Float32Array(nx * nz * 3);
    const raw = new Float32Array(nx * nz * 3);
    const brink = new Float32Array(nx * nz * 2);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const n = j * nx + i;
        place.set([i * step, land[n] + (rise[n] > 0.05 ? rise[n] : -1.2), j * step], n * 3);
        brink.set([30, -60], n * 2);
        raw.set([0, 0.25 + 0.55 * random(), 200], n * 3);
      }
    }
    const index = [];
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const n = j * nx + i;
        if (Math.max(rise[n], rise[n + 1], rise[n + nx], rise[n + nx + 1]) > 0.05) index.push(n, n + nx, n + 1, n + 1, n + nx, n + nx + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(place, 3));
    g.setAttribute('brink', new THREE.BufferAttribute(brink, 2));
    g.setAttribute('raw', new THREE.BufferAttribute(raw, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.boundingSphere.radius += heap.high;
    const mesh = new THREE.Mesh(g, ice.material);
    mesh.position.set(x0, 0, z0);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    mounds.push({ heap, mesh });
    return mesh;
  }

  // ---------- The fall ----------
  let warned = null; // { place, t }
  const falls = []; // those whose snow still flies: { event, t }
  function warn(place) {
    warned = { place, t: 0, next: 0, slopes: wounds.steep(place) };
    ice.crack.value.set(place.from, place.to, place.y, 0.01);
    ice.crackSteep.value.set(...warned.slopes);
  }
  function splinters(dt) {
    const { place, slopes } = warned;
    const high = wounds.now((place.from + place.to) / 2) - place.y;
    const run = high * Math.min(1, (warned.t / WARNING) * 1.25) ** 1.4;
    ice.crack.value.w = Math.max(0.01, run + 2);
    effects.quake(0.1 + 0.22 * (warned.t / WARNING), { x: place.from, y: place.y, z: wall.centre(place.from) });
    // Snow and chips spray out of the tips of the cracks.
    for (warned.next += dt * 26; warned.next > 1; warned.next--) {
      const k = random() < 0.5 ? 0 : 1;
      const up = run * (0.7 + 0.3 * random());
      const x = k ? place.to + up / slopes[1] : place.from - up / slopes[0];
      const y = place.y + up;
      const side = random() < 0.5 ? -1 : 1;
      const z = wall.centre(x) + (side * (wall.half(x, y) + 2)) / wall.slant(x);
      steam(x, y, z, 3 + 3 * random(), 0.5, 2 + 2 * random());
      if (random() < 0.6) chip(x, y, side, 0.6 + 1.6 * random());
    }
  }
  /** A chunk comes off a face. */
  function chip(x, y, side, s) {
    const z = wall.centre(x) + (side * (wall.half(x, y) - wounds.depth(x, y, side) + s * 0.5 + 0.5)) / wall.slant(x);
    drop({ x, y, z, sx: s * (0.6 + 0.8 * random()), sy: s * (0.6 + 0.9 * random()), sz: s * 0.7, vx: spread(1.5), vy: random() * 2, vz: side * (1.5 + 4 * random()), spin: spread(4), small: true });
  }

  function bringDown(place) {
    const event = wounds.collapse(place);
    const { heap, x0, x1 } = event;
    ice.crack.value.w = -1;
    ice.touch(x0 - 4, x1 + 4);
    for (const gate of wounds.shutGates) ice.close(gate);
    heapMesh(heap).position.y = -heap.high;
    // The wall between the old top and the new one, in blocks.
    let area = 0;
    for (let x = x0; x < x1; x += 2) area += 2 * Math.max(0, event.before(x) - event.after(x));
    const s = clamp(Math.sqrt(area / 120), 4, 15);
    const lowest = event.y;
    const tall = Math.max(1, wounds.now((x0 + x1) / 2) - lowest, event.before((x0 + x1) / 2) - lowest);
    /** Splits a piece of the face again and again, never in the middle, until the blocks are small enough. */
    const split = (x, y, w, h, visit) => {
      if (Math.max(w, h) < s * (0.75 + 1.1 * random())) return visit(x, y, w, h);
      const at = 0.3 + 0.4 * random();
      if (w > h * (0.7 + 0.6 * random())) {
        split(x, y, w * at, h, visit);
        split(x + w * at, y, w * (1 - at), h, visit);
      } else {
        split(x, y, w, h * at, visit);
        split(x, y + h * at, w, h * (1 - at), visit);
      }
    };
    let crown = 0;
    for (let x = x0; x < x1; x += 2) crown = Math.max(crown, event.before(x));
    split(x0, lowest - 2, x1 - x0, crown + 1 - lowest, (left, low, w, h) => {
      const [x, y] = [left + w / 2, low + h / 2];
      if (y < event.after(x) - h * 0.1 || low > event.before(x) - 1) return;
      const half = wall.half(x, y);
      const pair = half * 2 > s * 1.2;
      for (const side of pair ? [-1, 1] : [random() < 0.5 ? -1 : 1]) {
        const deep = pair ? half : half * 2;
        const up = clamp((y - lowest) / tall, 0, 1);
        drop({
          x, y, z: wall.centre(x) + (pair ? side * half * 0.5 : 0) / wall.slant(x), sx: w * 1.1, sy: h * 1.1, sz: deep * 1.05,
          // From below upwards: what stood on it follows a moment later, and leans out as it goes.
          wait: up * 1.4 + 0.5 * random(), vz: side * (0.6 + 6 * up * random() + 1.5 * random()), vx: spread(1.4),
          axis: new THREE.Vector3(side, spread(0.35), spread(0.5)).normalize(), spin: 0.05 + 0.45 * random() ** 2,
        });
      }
    });
    ruins.undermine(zoneOf(event));
    bury(heap);
    falls.push({ event, t: 0, next: 0 });
    onFall?.(event);
    effects.quake(1.1, { x: heap.x, y: heap.land[0], z: heap.z });
  }
  /** Where something stood on the ice, hung on it or stands in its way, for ruins.js. */
  function zoneOf({ heap, x0, x1, y: lowest }) {
    // The heap has measured the ground, which is far quicker than asking for it again at every beam.
    const reach = Math.max(...[x0, x1].map((x) => wall.half(x, lowest - 60) + 14));
    const land = (x, z) => {
      const [i, j] = [Math.round((x - heap.x0) / heap.step), Math.round((z - heap.z0) / heap.step)];
      return i >= 0 && j >= 0 && i < heap.nx && j < heap.nz ? heap.land[j * heap.nx + i] : ground(x, z);
    };
    return {
      land,
      x0: Math.min(x0, heap.x - heap.wide) - 4, x1: Math.max(x1, heap.x + heap.wide) + 4, z0: heap.z - heap.reach - 4, z1: heap.z + heap.reach + 4,
      heap: (x, z) => wounds.heapAt(x, z),
      /** The new top of the ice where something has lost its hold, else Infinity. */
      cut(x, z) {
        const off = Math.abs((z - wall.centre(x)) * wall.slant(x));
        return x > x0 - 6 && x < x1 + 6 && off < reach && wounds.drop(x) > 1.5 && off < wall.half(x, land(x, z)) + 14 ? wounds.now(x) : Infinity;
      },
      middle: (x) => wall.centre(x),
    };
  }
  /** Blocks that have long come to rest on a heap. */
  function strew({ wide, reach, x: hx, z: hz }, count) {
    for (let k = 0; k < count; k++) {
      const [x, z] = [hx + spread(wide), hz + spread(reach)];
      if (wounds.heapAt(x, z) < 0.6 && random() < 0.8) continue;
      const s = 0.9 + 4.2 * random() ** 2.4;
      const block = drop({ x, y: lies(x, z) + s * 0.22, z, sx: s * (0.7 + 0.6 * random()), sy: s * 0.8, sz: s });
      block.turn.setFromAxisAngle(block.axis, random() * 6.28);
      still(block);
    }
    moving.clear();
  }
  let onFall = null;
  /** Trees under the ice are gone for good. */
  function bury(heap) {
    const none = new Float32Array(16);
    none[15] = 1;
    for (const forest of plantlifeOf(THREE).forests) {
      const { elements: e } = forest.group.matrixWorld;
      const found = [];
      forest.find(heap.x - e[12], heap.z - e[14], Math.max(heap.wide, heap.reach) + 5, (block, i) => found.push([block, i]));
      for (const [block, i] of found) {
        const { x, y, z } = forest.about(block, i);
        if (wounds.heapAt(x + e[12], z + e[14]) < 1) continue;
        none.set([x, y, z], 12);
        forest.hide(block, i);
        forest.put(block, i, none, block.colors.slice(i * 3, i * 3 + 3));
      }
    }
  }
  /** Snow rolls out from under the ice and towers over it. */
  function cloud(fall, dt) {
    const { event, t } = fall;
    const { heap, x0, x1 } = event;
    const might = clamp(Math.cbrt(event.volume) / 52, 0.3, 1.3);
    for (fall.next += dt * (t < 7 ? 46 : 16) * Math.min(1, 0.25 + t / 1.6) * might; fall.next > 1; fall.next--) {
      const side = random() < 0.5 ? -1 : 1;
      const front = heap.reach * (0.4 + 1.5 * (1 - Math.exp(-t / 3.2)));
      const x = heap.x + spread((x1 - x0) * 0.5 + front * 0.35);
      const z = heap.z + side * front * (0.35 + 0.65 * Math.sqrt(random()));
      if (random() < 0.72) steam(x, lies(x, z) + 2, z, (13 + 17 * random()) * might, 0.78, 8 + 8 * random());
      else steam(heap.x + spread((x1 - x0) * 0.4), event.y + random() * 90 * might * Math.max(0, 1 - t / 7), heap.z + spread(26), (15 + 17 * random()) * might, 0.66, 7 + 7 * random());
    }
  }

  // ---------- Under fire ----------
  let look = 0; // until the next look at what the ice still carries
  let owed = 0;
  let worn = null; // what has melted since the ice was last laid anew
  /**
   * A puff of fire near the Wall: 0 not near it, 1 near it, 2 it burns on the ice and has been turned along it.
   * `p` has x, y, z, vx, vy, vz.
   */
  function meet(p, wide, dt, tell) {
    const d = wall.away(p.x, p.z);
    if (d === null || Math.abs(d) > 60) return 0;
    const top = wounds.now(p.x);
    const side = d < 0 ? -1 : 1;
    const slant = wall.slant(p.x);
    const flat = wall.half(p.x, p.y);
    const off = Math.abs(d);
    if (p.y > top) {
      if (off > flat || p.y - wide * 0.3 > top) return 1;
      // From above it spreads over the walkway.
      p.y = top + wide * 0.3;
      p.vy = Math.abs(p.vy) * 0.1;
    } else {
      const out = off - (flat - wounds.depth(p.x, p.y, side));
      if (out > wide * 0.3) return 1;
      if (top - p.y < 5 && p.vy < 0 && off < flat - 3) p.y = top + wide * 0.3;
      else {
        p.z += (side * (wide * 0.3 - out)) / slant;
        const into = -p.vz * side;
        if (into > 0) {
          p.vz += side * into * 1.03;
          const a = random() * 6.283;
          p.vx += Math.cos(a) * into * 0.5;
          p.vy += Math.sin(a) * into * 0.45 + into * 0.08;
        }
      }
    }
    if (!tell) return 2;
    const heat = 1 - 0.7 * p.age;
    const radius = clamp(wide * 0.62, 3, 17);
    wounds.melt(p.x, Math.min(p.y, top), side, radius, wide * wide * heat * dt * 0.0004 * clamp(wide / 22, 0.45, 1.15));
    worn = worn ? [Math.min(worn[0], p.x - radius), Math.max(worn[1], p.x + radius)] : [p.x - radius, p.x + radius];
    if (random() < 0.05) steam(p.x + spread(radius * 0.6), p.y + spread(radius * 0.4), p.z + side * 2, 3.5 + wide * 0.35, 0.5, 3 + 3.5 * random());
    if (random() < 0.012) chip(p.x + spread(radius), Math.min(top - 2, p.y + radius * random()), side, 0.4 + 1.7 * random() ** 2);
    return 2;
  }

  return {
    /** What fell on an earlier visit lies there. Call once, after memory.js has filled wounds.js and before anything is loaded. */
    recall() {
      for (const event of wounds.events) {
        heapMesh(event.heap);
        strew(event.heap, Math.min(260, (BLOCKS * 0.8) / wounds.events.length));
        ruins.undermine(zoneOf(event));
      }
      for (const gate of wounds.shutGates) ice.close(gate);
      if (wounds.hurt) onFall?.();
    },
    meet,
    /** What fire falls on beside the Wall: the ground or a heap, but not the ice above. */
    lies,
    get falling() {
      return moving.size;
    },
    /** Seconds until something gives way, or null. */
    get warned() {
      return warned && WARNING - warned.t;
    },
    set onFall(f) {
      onFall = f;
    },
    update(dt) {
      if (worn && (owed += dt) > 0.12) {
        ice.touch(worn[0] - 2, worn[1] + 2);
        worn = null;
        owed = 0;
      }
      if (warned) {
        warned.t += dt;
        splinters(dt);
        if (warned.t > WARNING) {
          const { place } = warned;
          warned = null;
          bringDown(place);
        }
      } else if ((look += dt) > 0.3) {
        look = 0;
        const place = wounds.weakest();
        if (place) warn(place);
      }
      for (const { heap, mesh } of mounds) {
        if (heap.grown === 1) continue;
        // It starts when the first blocks strike.
        heap.age = (heap.age ?? -0.6) + dt;
        const t = clamp(heap.age / GROWING, 0, 1);
        heap.grown = heap.age < GROWING ? 1 - (1 - t) ** 1.8 : 1;
        mesh.position.y = (heap.grown - 1) * heap.high * 1.1;
      }
      for (let n = falls.length - 1; n >= 0; n--) {
        const fall = falls[n];
        if ((fall.t += dt) > 13) falls.splice(n, 1);
        else cloud(fall, dt);
      }
      for (const [key, block] of [...moving]) if (move(block, dt)) moving.delete(key);
      for (const pool of pools) {
        if (!pool.dirty) continue;
        pool.mesh.instanceMatrix.needsUpdate = true;
        pool.dirty = false;
      }
    },
    dispose() {
      for (const { mesh } of mounds) mesh.geometry.dispose();
      for (const { mesh } of pools) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      scene.remove(group);
    },
  };
}
