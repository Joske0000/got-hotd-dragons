// The workshop of a town: its stone, wood and slate, and the parts castles are put together from. Every part takes
// world positions of the region; angles `a` are where a front looks (0 = south, +z), as everywhere else.
import { createKit, createRandom, walk } from '../../kings-landing/shared/kit.js';
import { createNear } from '../../kings-landing/shared/near.js';
import { createTrees } from '../../kings-landing/shared/plants.js';
import { createFlames, createSmoke } from '../regions/cinderhold/effects.js';
import { createLife } from '../regions/cinderhold/life.js';
import { dice } from './maths.js';
import { createShapes } from './shapes.js';

const COLOURS = { stone: '#8d8c88', dark: '#64635f', trim: '#a9a7a1', paving: '#7f7b74', roof: '#555a60', wood: '#5a4837', timber: '#4a3b2e', banner: '#8b8f94', metal: '#3a3a3c', glow: '#ffa552' };

export function createStage(THREE, { id, terrain, quality = 'medium', seed = 11, snow = 0, colours = {}, moss = null, course = 0.7 }) {
  const kit = createKit(THREE, id, { snow });
  const random = createRandom(seed);
  const shapes = createShapes(THREE, kit);
  const C = { ...COLOURS, ...colours };
  const ground = terrain.getHeight;
  const mat = {
    stone: kit.masonry({ color: C.stone }, { course, weather: 1, moss }),
    dark: kit.masonry({ color: C.dark }, { course: course * 1.5, weather: 1, moss }),
    trim: kit.masonry({ color: C.trim }, { course: course * 0.7, weather: 0.8 }),
    paving: kit.masonry({ color: C.paving }, { course: 1.1, weather: 1 }),
    roof: kit.roofing({ color: C.roof, side: THREE.DoubleSide }, { size: 5 }),
    wood: kit.planks({ color: C.wood }),
    timber: kit.planks({ color: C.timber }),
    metal: kit.material({ color: C.metal, metalness: 0.65, roughness: 0.5 }),
    glass: kit.glow({ color: '#17130f', emissive: C.glow }),
    embers: kit.material({ color: '#160805', emissive: '#ff4a10', emissiveIntensity: 1.4 }),
    banner: kit.material({ color: C.banner, side: THREE.DoubleSide, roughness: 0.9 }),
    plain: kit.material({ color: 0xffffff }),
  };
  const { pane, frame } = kit.lancet();
  const add = (geometry, material, x, y, z, sx, sy, sz, extra = {}) => kit.add(geometry, material, { x, y, z, sx, sy, sz, ...extra });
  /** A place beside (x, z): `u` to the right and `v` in front of something that looks towards `a`. */
  const beside = (x, z, a, u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];

  const trees = [];
  const flames = []; // [x, y, z, size]
  const smokes = [];
  const passages = []; // ways through gates: { x, z, a, w, d, floor, ceiling }
  const people = { routes: [], standing: [], stalls: [], carts: [], flock: [] };

  const near = createNear(THREE, kit, {
    radius: 125,
    quality,
    seed,
    pools: {
      bar: { geometry: kit.cylinder, material: mat.wood, capacity: 3200, shadow: true },
      box: { geometry: kit.box, material: mat.plain, capacity: 5200, shadow: true },
      stone: { geometry: shapes.rock(0), material: mat.stone, capacity: 1500, shadow: true },
      frame: { geometry: frame, material: mat.trim, capacity: 700 },
      cone: { geometry: kit.cone, material: mat.plain, capacity: 1200 },
      tun: { geometry: kit.cylinder, material: mat.plain, capacity: 900, shadow: true },
    },
  });

  /** A flat sheet of ice or water within an outline. */
  function sheet(outline, holes, y, material) {
    const path = (points, to) => to.setFromPoints(points.map(([x, z]) => new THREE.Vector2(x, -z)));
    const s = path(outline, new THREE.Shape());
    for (const h of holes) s.holes.push(path(h, new THREE.Path()));
    const m = kit.mesh(new THREE.ShapeGeometry(s, 24).rotateX(-Math.PI / 2), material, 0, y, 0);
    m.castShadow = false;
    return m;
  }
  /** The shore of a pond. */
  const ring = ([x, z], r, n = 26) => Array.from({ length: n }, (_, k) => {
    const d = r * (1 + 0.09 * Math.sin(k * 1.7) + 0.06 * Math.sin(k * 2.9));
    return [x + Math.sin((k / n) * 6.283) * d, z + Math.cos((k / n) * 6.283) * d];
  });

  // ---------- Openings ----------
  /** A pointed window with a stone frame that is there when one comes close. */
  function slit(x, y, z, a, w = 1, h = 3.4) {
    add(pane, mat.glass, x - Math.sin(a) * 0.14, y, z - Math.cos(a) * 0.14, w, h, 0.3, { ry: a, shadow: false });
    near.add(x, y, z, (put) => put('frame', { x: x - Math.sin(a) * 0.05, y, z: z - Math.cos(a) * 0.05, sx: w * 1.05, sy: h, sz: 0.34, ry: a }));
  }
  function torch(x, y, z, a, size = 0.5) {
    const [tx, tz] = beside(x, z, a, 0, 0.55);
    add(kit.box, mat.metal, ...[beside(x, z, a, 0, 0.3)[0], y - 0.3, beside(x, z, a, 0, 0.3)[1]], 0.12, 0.12, 0.7, { ry: a });
    add(kit.cylinder, mat.timber, tx, y - 0.5, tz, 0.16, 0.8, 0.16);
    flames.push([tx, y + 0.2, tz, size * 0.5]);
  }
  function brazier(x, z, size = 1, y = ground(x, z)) {
    for (let k = 0; k < 3; k++) add(kit.cylinder, mat.metal, x + Math.sin(k * 2.1) * 0.5 * size, y - 0.2, z + Math.cos(k * 2.1) * 0.5 * size, 0.1 * size, 1.5 * size, 0.1 * size);
    add(shapes.column(8, 1.25), mat.metal, x, y + 1.2 * size, z, 1.1 * size, 0.5 * size, 1.1 * size);
    add(kit.cylinder, mat.embers, x, y + 1.62 * size, z, 1.1 * size, 0.12, 1.1 * size, { shadow: false });
    flames.push([x, y + 1.7 * size, z, 0.42 * size]);
  }
  /** A long banner hanging down a wall. */
  function banner(x, y, z, a, w = 2.4, h = 9, material = mat.banner) {
    const [bx, bz] = beside(x, z, a, 0, 0.35);
    add(shapes.cloth(), material, bx, y, bz, w, h, 1, { ry: a });
    add(kit.box, mat.timber, bx, y - 0.05, bz, w + 0.5, 0.16, 0.16, { ry: a });
  }

  // ---------- Towers ----------
  /**
   * A tower of width 2r at (x, z). n = 0 is round, otherwise it has n sides, with a side towards `a`.
   * top: 'crown' (battlements), 'cone', 'both' (a roof within battlements), 'broken' or 'flat'.
   */
  function tower(x, z, r, y, high, { n = 0, a = 0, top = 'crown', foot = 8, material = mat.stone, cap = mat.roof, pitch = 1.9, lit = true, bands = 11, batter = 1.14 } = {}) {
    const shaft = shapes.column(n);
    const ry = a + (n ? Math.PI / n : 0);
    const D = n === 4 ? r * 2 * Math.SQRT2 : r * 2;
    add(shaft, material, x, y - foot, z, D, high + foot, D, { ry });
    add(shapes.column(n, 1 / batter), mat.dark, x, y - foot, z, D * batter, foot + Math.min(6, high * 0.2), D * batter, { ry });
    for (let h = bands; h < high - 4; h += bands) add(shaft, mat.trim, x, y + h, z, D * 1.03, 0.45, D * 1.03, { ry });
    const sides = n || 8;
    if (lit) {
      for (let k = 0; k < sides; k++) {
        const b = a + (k / sides) * Math.PI * 2;
        for (let h = 5; h < high - 5; h += 6.2) if (dice(Math.round(x + k * 9), Math.round(z + h)) > 0.52) slit(x + Math.sin(b) * r * 0.985, y + h, z + Math.cos(b) * r * 0.985, b, 0.6 + r * 0.05, 2.2 + r * 0.08);
      }
    }
    const Y = y + high;
    if (top === 'broken') return Y;
    if (top !== 'flat') {
      // The head juts out on corbels.
      const out = r * 1.13 + 0.5;
      const wide = n === 4 ? out * 2 * Math.SQRT2 : out * 2;
      const count = Math.max(8, Math.round((out * 6.283) / 2.6));
      for (let k = 0; k < count; k++) {
        const b = (k / count) * Math.PI * 2;
        const reach = n === 4 ? out / Math.max(Math.abs(Math.sin(b - a)), Math.abs(Math.cos(b - a))) : out;
        const turn = n === 4 ? a + (Math.round((b - a) / (Math.PI / 2)) * Math.PI) / 2 : b;
        add(kit.box, mat.dark, x + Math.sin(b) * (reach - 0.7), Y - 1.7, z + Math.cos(b) * (reach - 0.7), 0.55, 1.4, 1.1, { ry: turn });
        if (top !== 'cone') add(kit.box, material, x + Math.sin(b) * (reach - 0.4), Y + 1.5, z + Math.cos(b) * (reach - 0.4), 1.45, 1.5, 0.75, { ry: turn });
      }
      add(shaft, mat.trim, x, Y - 0.5, z, wide, 0.9, wide, { ry });
      if (top !== 'cone') {
        const ring = shapes.hoop(n);
        add(ring, material, x, Y + 0.3, z, wide, 1.3, wide, { ry });
      }
      if (top !== 'crown') {
        const lift = top === 'both' ? 2.6 : 0.3;
        const width = top === 'both' ? wide * 0.8 : wide * 1.1;
        if (top === 'both') add(shaft, material, x, Y, z, width * 0.94, 2.8, width * 0.94, { ry });
        const tall = r * pitch;
        add(shapes.roof(n), cap, x, Y + lift, z, width, tall, width, { ry });
        add(kit.cone, mat.metal, x, Y + lift + tall - 0.3, z, 0.4, 2.4, 0.4, { shadow: false });
        return Y + lift + tall;
      }
    }
    return Y;
  }

  // ---------- Curtain walls ----------
  /**
   * A closed wall through `points`. gaps: [{ at: [x, z], r }] are left open for gates.
   * hoard: every so many pieces a timber gallery hangs on the outside.
   */
  function curtain(points, { base, high, thick = 6, foot = 9, gaps = [], material = mat.stone, hoard = 0, guard = 34, closed = true }) {
    const loop = closed ? [...points, points[0]] : points;
    const middle = [0, 1].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);
    let count = 0;
    let sinceGuard = 0;
    for (let s = 1; s < loop.length; s++) {
      walk([loop[s - 1], loop[s]], 7, ({ x, z, dx, dz, length, ry }) => {
        count++;
        if (gaps.some((g) => Math.hypot(x - g.at[0], z - g.at[1]) < g.r)) return;
        const side = (x - middle[0]) * dz - (z - middle[1]) * dx > 0 ? 1 : -1;
        const a = Math.atan2(dz * side, -dx * side);
        const y = typeof base === 'function' ? base(x, z) : base;
        const at = (u, v) => beside(x, z, a, u, v);
        const put = (geometry, m, u, h, v, sx, sy, sz, extra) => add(geometry, m, at(u, v)[0], y + h, at(u, v)[1], sx, sy, sz, { ry: a, ...extra });
        put(kit.box, material, 0, -foot, 0, length + 0.3, high + foot, thick);
        // A sloping foot, courses of paler stone, a walk on top between two parapets.
        put(kit.box, mat.dark, 0, -foot, 0.5, length + 0.3, foot + high * 0.16, thick + 1.6, { rx: 0.03 });
        put(kit.box, mat.trim, 0, high * 0.62, 0, length + 0.3, 0.4, thick + 0.35);
        put(kit.box, mat.trim, 0, high - 0.5, 0, length + 0.3, 0.7, thick + 1.1);
        put(kit.box, material, 0, high + 0.2, thick / 2 + 0.15, length + 0.3, 1.2, 0.8);
        put(kit.box, material, 0, high + 0.2, -thick / 2 - 0.1, length + 0.3, 0.8, 0.5);
        for (const o of [-length / 4, length / 4]) put(kit.box, material, o, high + 1.4, thick / 2 + 0.15, length * 0.29, 1.4, 0.8);
        for (const o of [-length / 3, 0, length / 3]) put(kit.box, mat.dark, o, high - 1.5, thick / 2 + 0.3, 0.6, 1.1, 0.7);
        if (count % 3 === 0) put(kit.box, material, length / 2, -foot, thick / 2 + 0.7, 2.2, foot + high * 0.72, 1.8);
        if (hoard && count % hoard < 3) {
          put(kit.box, mat.wood, 0, high + 0.1, thick / 2 + 1.5, length + 0.1, 0.3, 2.4);
          put(kit.box, mat.timber, 0, high + 0.3, thick / 2 + 2.6, length + 0.1, 2.5, 0.22);
          put(kit.box, mat.roof, 0, high + 3.5, thick / 2 + 0.4, length + 0.3, 0.3, 6.4, { rx: 0.36 });
          for (const o of [-length / 2 + 0.3, 0]) put(kit.box, mat.timber, o, high - 2.2, thick / 2 + 1.2, 0.28, 3, 0.28, { rx: 0.75 });
        }
        near.add(...[at(0, thick / 2)[0], y + high * 0.4, at(0, thick / 2)[1]], (lay, r) => {
          // Loose stones at the foot, a slit for bowmen, icicles where it is cold.
          for (let k = 0; k < 3; k++) {
            const [px, pz] = at(r.range(-3, 3), thick / 2 + r.range(1.4, 3.4));
            const size = r.range(0.3, 1);
            lay('stone', { x: px, y: ground(px, pz) + size * 0.2, z: pz, sx: size, sy: size * 0.7, sz: size, ry: r() * 6 });
          }
          lay('box', { x: at(0, thick / 2 - 0.05)[0], y: y + high * 0.36, z: at(0, thick / 2 - 0.05)[1], sx: 0.22, sy: 1.8, sz: 0.24, ry: a, color: '#141210' });
          if (snow > 0.3) for (let k = 0; k < 9; k++) {
            const [px, pz] = at(r.range(-3.4, 3.4), thick / 2 + 0.5);
            const l = r.range(0.4, 1.7);
            lay('cone', { x: px, y: y + high - 0.45, z: pz, sx: 0.13, sy: -l, sz: 0.13, color: '#cfe2ee' });
          }
        });
        sinceGuard += length;
        if (guard && sinceGuard > guard) {
          sinceGuard = 0;
          const [gx, gz] = at(0, thick * 0.2);
          people.standing.push({ x: gx, z: gz, y: y + high + 0.25, yaw: a, guard: true });
        }
      });
    }
  }

  /** A gate between two towers, looking towards `a`: vault, portcullis, open doors, banners and torches. */
  function gatehouse(x, z, a, { y, high = 20, wide = 8, deep = 13, r = 7.5, top = 'crown', towers = high + 7, n = 0, flags = true } = {}) {
    const at = (u, v) => beside(x, z, a, u, v);
    const span = wide + 5;
    // It reaches past the battlements and the soft edge (a good metre) they have in the height map of the region.
    passages.push({ x, z, a, w: wide / 2 - 0.3, d: deep / 2 + 2.2, floor: y, ceiling: y + high * 0.6 });
    add(shapes.arch(wide / span / 2, 0.36, 0.62, true), mat.stone, x, y, z, span, high, deep, { ry: a });
    add(kit.box, mat.trim, x, y + high, z, span + 1, 0.7, deep + 1.2, { ry: a });
    for (const f of [-1, 1]) {
      const v = f * (deep / 2 + 0.2);
      add(kit.box, mat.stone, at(0, v)[0], y + high + 0.7, at(0, v)[1], span + 1, 1.1, 0.8, { ry: a });
      for (let u = -span / 2 + 0.9; u < span / 2; u += 2.5) add(kit.box, mat.stone, at(u, v)[0], y + high + 1.8, at(u, v)[1], 1.4, 1.3, 0.8, { ry: a });
      for (const u of [-span * 0.2, span * 0.2]) slit(...[at(u, f * deep / 2)[0], y + high * 0.72, at(u, f * deep / 2)[1]], a + (f > 0 ? 0 : Math.PI), 0.9, 3);
    }
    for (const s of [-1, 1]) {
      const [tx, tz] = at(s * (span / 2 + r - 0.8), deep * 0.12);
      tower(tx, tz, r, y, towers, { a, top, n });
      if (flags) banner(...[at(s * (span / 2 + r - 0.8), deep * 0.12 + r + 0.1)[0], y + towers - 5, at(s * (span / 2 + r - 0.8), deep * 0.12 + r + 0.1)[1]], a, 3, 11);
      torch(...[at(s * (wide / 2 + 1.1), deep / 2)[0], y + 4.4, at(s * (wide / 2 + 1.1), deep / 2)[1]], a, 1.1);
      // Doors folded back against the passage.
      const [dx, dz] = at(s * (wide / 2 - 0.35), -deep * 0.2);
      add(kit.box, mat.timber, dx, y, dz, 0.4, high * 0.42, wide * 0.48, { ry: a });
      for (const h of [1.2, high * 0.3]) add(kit.box, mat.metal, dx, y + h, dz, 0.5, 0.3, wide * 0.48, { ry: a });
      for (const v of [2, 6.5]) people.standing.push({ x: at(s * (wide / 2 + 0.6), deep / 2 + v)[0], z: at(s * (wide / 2 + 0.6), deep / 2 + v)[1], yaw: a, guard: true });
    }
    for (let u = -wide / 2 + 0.5; u < wide / 2; u += 0.95) add(kit.box, mat.metal, at(u, deep * 0.3)[0], y + high * 0.38, at(u, deep * 0.3)[1], 0.2, high * 0.26, 0.2, { ry: a });
    for (const h of [0.41, 0.5]) add(kit.box, mat.metal, at(0, deep * 0.3)[0], y + high * h, at(0, deep * 0.3)[1], wide, 0.2, 0.24, { ry: a });
  }

  // ---------- Halls ----------
  /** A long house of stone with buttresses and tall windows; the ridge runs across `a`. */
  function hall(x, z, a, w, d, h, { y = ground(x, z), rise = d * 0.7, cap = mat.roof, material = mat.stone, tall = false, door = true, chimneys = 2, bays = Math.max(1, Math.round(w / 6.5)), foot = 4 } = {}) {
    const at = (u, v) => beside(x, z, a, u, v);
    add(kit.box, material, x, y - foot, z, w, h + foot, d, { ry: a });
    add(kit.box, mat.dark, x, y - foot, z, w + 0.8, foot + 1.4, d + 0.8, { ry: a });
    add(kit.box, mat.trim, x, y + h - 0.6, z, w + 0.7, 0.7, d + 0.7, { ry: a });
    add(kit.prism, material, x, y + h, z, w - 0.4, rise, d, { ry: a });
    kit.gable(cap, { x, y: y + h - 0.2, z, w: w + 1.4, d: d + 2, rise: rise + 0.7, ry: a, thick: 0.4 });
    add(kit.box, mat.trim, x, y + h + rise + 0.55, z, w + 1.6, 0.35, 0.7, { ry: a });
    for (const f of [0, 1]) {
      const b = a + f * Math.PI;
      const v = (f ? -1 : 1) * (d / 2);
      for (let i = 0; i < bays; i++) {
        const u = ((i + 0.5) / bays - 0.5) * w;
        const isDoor = door && !f && i === Math.floor(bays / 2);
        if (tall) {
          if (!isDoor) slit(at(u, v)[0], y + h * 0.26, at(u, v)[1], b, 1.7, h * 0.58);
        } else for (let k = 2; k < h - 2.6; k += 4.6) if (!(isDoor && k < 4)) slit(at(u, v)[0], y + k, at(u, v)[1], b, 1, 2.4);
        if (i) {
          const e = at(u - w / bays / 2, v + (f ? -0.5 : 0.5));
          add(kit.box, material, e[0], y - foot, e[1], 1.3, foot + h * 0.8, 1.7, { ry: a });
          add(kit.box, mat.trim, e[0], y + h * 0.8, e[1], 1.5, 0.35, 1.9, { ry: a });
        }
      }
    }
    // Gables: a round of windows high up.
    for (const s of [-1, 1]) slit(at((s * w) / 2, 0)[0], y + h * 0.55, at((s * w) / 2, 0)[1], a + (s * Math.PI) / 2, 1.5, h * 0.4 + rise * 0.3);
    if (door) {
      const u = ((Math.floor(bays / 2) + 0.5) / bays - 0.5) * w;
      const e = at(u, d / 2 + 0.1);
      add(pane, mat.trim, e[0], y, e[1], 3.9, 5.4, 0.35, { ry: a });
      add(pane, mat.timber, e[0], y, e[1], 3, 4.7, 0.5, { ry: a });
      for (const s of [-1, 1]) torch(...[at(u + s * 2.8, d / 2)[0], y + 3.2, at(u + s * 2.8, d / 2)[1]], a, 0.8);
      for (let k = 0; k < 3; k++) add(kit.box, mat.paving, at(u, d / 2 + 0.6 + k * 0.5)[0], y - 1, at(u, d / 2 + 0.6 + k * 0.5)[1], 4.6, 1.45 - k * 0.15, 0.6, { ry: a });
    }
    for (let i = 0; i < chimneys; i++) {
      const u = (i % 2 ? 1 : -1) * (w / 2 - 1.6 - Math.floor(i / 2) * w * 0.3);
      const e = at(u, d * 0.18 * (i % 2 ? 1 : -1));
      add(kit.box, material, e[0], y + h, e[1], 1.7, rise + 1.6, 1.7, { ry: a });
      add(kit.box, mat.trim, e[0], y + h + rise + 1.5, e[1], 2.1, 0.4, 2.1, { ry: a });
      smoke(e[0], y + h + rise + 2, e[1]);
    }
  }
  function smoke(x, y, z, extra = {}) {
    smokes.push({ at: [x, y, z], spread: 0.4, rise: 34, drift: [30, 14], size: [1.6, 15], life: 15, count: 9, shade: 0.62, glow: 0, thick: 0.42, ...extra });
  }

  /** A bridge from [x, y, z] to [x, y, z] on round arches; roofed ones have posts and a gable. */
  function bridge(from, to, { wide = 5, arches = 1, roofed = false, material = mat.stone, foot = null, thick = 1.2 } = {}) {
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const ry = -Math.atan2(to[2] - from[2], to[0] - from[0]);
    const lift = Math.atan2(to[1] - from[1], long);
    const p = (t) => from.map((v, i) => v + (to[i] - v) * t);
    const [x, y, z] = p(0.5);
    add(kit.box, material, x, y - thick, z, long + 0.6, thick, wide, { ry, rz: lift });
    const a = ry;
    for (const s of [-1, 1]) {
      const [px, pz] = beside(x, z, a, 0, s * (wide / 2 - 0.2));
      if (!roofed) add(kit.box, mat.trim, px, y, pz, long + 0.6, 1.05, 0.4, { ry, rz: lift });
      else {
        add(kit.box, mat.timber, px, y, pz, long, 1.2, 0.22, { ry, rz: lift });
        const posts = Math.ceil(long / 2.4);
        for (let k = 0; k <= posts; k++) {
          const q = p(k / posts);
          const [bx, bz] = beside(q[0], q[2], a, 0, s * (wide / 2 - 0.2));
          add(kit.box, mat.timber, bx, q[1], bz, 0.26, 3.1, 0.26, { ry });
        }
      }
    }
    if (roofed) kit.gable(mat.roof, { x, y: y + 3, z, w: long + 0.8, d: wide + 1.4, rise: wide * 0.5, ry, thick: 0.25 });
    if (foot !== null) {
      const span = long / arches;
      for (let k = 0; k < arches; k++) {
        const q = p((k + 0.5) / arches);
        const high = q[1] - thick - foot;
        add(shapes.arch(0.4, 0.3, 0.86), material, q[0], foot, q[2], span + 0.1, high + 0.2, wide - 0.6, { ry });
      }
    }
  }

  /** Something that stands on a plinth. */
  function statue(geometry, material, x, z, a, size, { y = ground(x, z), plinth = 1.6, wide = 1.4 } = {}) {
    add(kit.box, mat.dark, x, y - 1, z, wide * size + 0.8, 1.4, wide * size + 0.8, { ry: a });
    add(kit.box, mat.trim, x, y + 0.4, z, wide * size, plinth, wide * size, { ry: a });
    add(kit.box, mat.dark, x, y + 0.4 + plinth, z, wide * size + 0.4, 0.3, wide * size + 0.4, { ry: a });
    add(geometry, material, x, y + 0.7 + plinth, z, size, size, size, { ry: a });
  }

  function well(x, z, y = ground(x, z)) {
    add(shapes.hoop(0), mat.stone, x, y - 0.5, z, 3.2, 1.5, 3.2);
    add(kit.cylinder, mat.metal, x, y - 0.4, z, 2.8, 0.7, 2.8, { shadow: false });
    for (const u of [-1.5, 1.5]) add(kit.box, mat.timber, x + u, y, z, 0.24, 3, 0.24);
    add(kit.cylinder, mat.timber, x - 1.5, y + 2.4, z, 0.2, 3, 0.2, { rz: -Math.PI / 2 });
    kit.gable(mat.roof, { x, y: y + 2.9, z, w: 4, d: 2.8, rise: 1.2, thick: 0.16 });
  }

  // ---------- Things people leave about ----------
  const tones = ['#7a5f45', '#8a6c4c', '#6a523c', '#927856'];
  function barrels(x, z, count = 4) {
    near.add(x, ground(x, z), z, (put, r) => {
      for (let i = 0; i < count; i++) {
        const [px, pz] = [x + (i % 2) * 0.95 + r.range(-0.1, 0.1), z + Math.floor(i / 2) * 0.95];
        const y = ground(px, pz);
        const c = r.pick(tones);
        put('tun', { x: px, y, z: pz, sx: 0.72, sy: 1.02, sz: 0.72, color: c });
        for (const h of [0.14, 0.44, 0.76]) put('tun', { x: px, y: y + h, z: pz, sx: 0.77, sy: 0.07, sz: 0.77, color: '#3b3835' });
      }
    });
  }
  function crates(x, z, count = 4) {
    near.add(x, ground(x, z), z, (put, r) => {
      for (let i = 0; i < count; i++) {
        const s = r.range(0.6, 0.95);
        const [px, pz] = [x + (i % 2) * 1.05, z + Math.floor((i % 4) / 2) * 1.05];
        const y = ground(px, pz) + (i > 3 ? 0.8 : 0);
        put('box', { x: px, y, z: pz, sx: s, sy: s * 0.85, sz: s, ry: r.range(-0.2, 0.2), color: r.pick(tones) });
        for (const k of [-1, 1]) put('box', { x: px, y: y + (k > 0 ? s * 0.75 : 0), z: pz, sx: s + 0.05, sy: 0.09, sz: s + 0.05, color: '#54422f' });
      }
    });
  }
  function woodpile(x, z, a, long = 3) {
    near.add(x, ground(x, z), z, (put, r) => {
      for (let row = 0; row < 5; row++) for (let i = 0; i < Math.floor(long / 0.26) - (row % 2); i++) {
        const [px, pz] = beside(x, z, a, -long / 2 + (i + 0.5 + (row % 2) / 2) * 0.26, -0.5);
        put('tun', { x: px, y: ground(x, z) + 0.12 + row * 0.22, z: pz, sx: 0.24, sy: 1, sz: 0.24, rx: Math.PI / 2, ry: a, color: r.pick(['#8d7252', '#a58a66', '#6e563f']) });
      }
    });
  }

  /** Puts everything together. `update(dt, camera, time)` runs with the rest; `grow(forest)` may use its leaves. */
  function finish({ livery, cloths, awnings, perRoute = 12, update = null, treeSnow = snow * 0.8, floor = ground, grow = null, ...rest } = {}) {
    const forest = trees.length || grow ? createTrees(THREE, kit, trees.map((t) => ({ ry: dice(t.x, t.z) * 6.28, tint: 0.85 + 0.3 * dice(t.z, t.x), snow: treeSnow, y: ground(t.x, t.z) - 0.25, ...t })), { terrain, quality }) : null;
    grow?.(forest);
    const life = createLife(THREE, kit, { ground: floor, ...people, perRoute, quality, seed, ...(livery && { livery }), ...(cloths && { cloths }), ...(awnings && { awnings }) });
    const fires = flames.length ? createFlames(THREE, kit, flames) : null;
    const clouds = smokes.length ? createSmoke(THREE, kit, smokes) : null;
    return kit.finish({
      update(dt, { camera, time = 0 } = {}) {
        fires?.update(time);
        clouds?.update(time);
        if (camera) {
          forest?.update(camera, time);
          life.update(dt, camera);
          near.update(camera);
        }
        update?.(dt, camera, time);
      },
      // One can walk through the gates.
      interior(x, z) {
        for (const p of passages) {
          const [dx, dz] = [x - p.x, z - p.z];
          if (Math.hypot(dx, dz) > p.w + p.d) continue;
          if (Math.abs(dx * Math.cos(p.a) - dz * Math.sin(p.a)) < p.w && Math.abs(dx * Math.sin(p.a) + dz * Math.cos(p.a)) < p.d) return p;
        }
        return null;
      },
      ...rest,
    });
  }

  return { kit, random, shapes, mat, add, beside, ground, near, trees, flames, smokes, people, passages, sheet, ring, slit, torch, brazier, banner, tower, curtain, gatehouse, hall, smoke, bridge, statue, well, barrels, crates, woodpile, finish, pane, snow };
}
