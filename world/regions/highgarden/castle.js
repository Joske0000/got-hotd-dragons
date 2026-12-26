// The castle: three rings of white wall, each higher than the last, with a way in that winds round the hill; in the
// heart old square towers beside young slender ones, a great hall behind a colonnade, and roses up every wall.
import { walk } from '../../../kings-landing/shared/kit.js';
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { toLine } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { blossoms, fountain, hedgeRow, ringsOf, rose, ROSES, softly } from './parts.js';

const LIVERY = { coat: '#3f8a45', cape: '#d9a936', helm: '#d5d2c6' };
export const CLOTHS = ['#4d8a4a', '#d9a936', '#e9dfc6', '#b0503a', '#7a4a86', '#5b86a8', '#c78a5a'];

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 61 } = {}) {
  const { palette: P, castle } = layout;
  const stage = createStage(THREE, {
    id: 'highgarden-castle', terrain, quality, seed, course: 0.62,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#c4b99f', roof: P.roof, timber: P.timber, wood: '#9a7d58', banner: P.banner, metal: '#6a5a34' },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, tower, hall } = stage;
  const { place, out, ring } = ringsOf(layout);
  mat.stone = kit.masonry({ color: P.stone }, { course: 0.62, weather: 0.45 });
  mat.trim = kit.masonry({ color: P.trim }, { course: 0.45, weather: 0.3 });
  const old = kit.masonry({ color: P.old }, { course: 1.05, weather: 1.3 });
  const gold = kit.material({ color: P.gold, metalness: 0.6, roughness: 0.35 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const water = kit.material({ color: '#3f7f86', roughness: 0.06 });
  mat.spray = kit.material({ color: '#e6f4f5', roughness: 0.2 });
  const emblem = rose(THREE, kit);
  const [row, leafy] = [hedgeRow(THREE, kit), hedgeMaterial(kit)];
  const { spray, climber } = blossoms(THREE, kit);
  const [cx, cz] = castle.center;
  const at = ([x, z]) => [cx + x, cz + z];

  // ---------- Three rings ----------
  const rings = [
    { ...castle.outer, thick: 4.6, towers: 13, r: 5.6, over: 8, deep: 11 },
    { ...castle.middle, thick: 4.8, towers: 10, r: 6, over: 13, deep: 12 },
    { ...castle.inner, thick: 5, towers: 7, r: 6.4, over: 19, deep: 12 },
  ];
  rings.forEach(({ radius, top, high, thick, towers, r, over, deep }, i) => {
    const { at_deg: deg } = castle.gates[i];
    const gate = place(deg, radius);
    const a = out(deg);
    stage.curtain(ring(radius, 48), { base: top, high, thick, foot: 15, gaps: [{ at: gate, r: 14.5 }], guard: 44 });
    stage.gatehouse(...gate, a, { y: top, high: 22, wide: 11, deep, r: 6, towers: 24 + high * 0.6, top: 'cone' });
    add(emblem, painted, ...[beside(...gate, a, 0, deep / 2 + 0.35)[0], top + 18.4, beside(...gate, a, 0, deep / 2 + 0.35)[1]], 5.6, 5.6, 5, { ry: a });
    for (let k = 0; k < towers; k++) {
      const d = deg + ((k + 1) / (towers + 1)) * 360;
      const [x, z] = place(d, radius);
      const tall = high + over * (0.7 + 0.5 * ((k * 5) % 3) / 2);
      if (k % 3 === 1) tower(x, z, r * 1.05, top, tall * 0.86, { n: 4, a: out(d), top: 'crown', foot: 17, material: old });
      else tower(x, z, r, top, tall, { top: k % 2 ? 'both' : 'cone', foot: 17, pitch: 2.4 });
    }
  });

  // The banks below the walls are planted with roses.
  rings.slice(1).forEach(({ radius }, i) => [7, 15, 23].forEach((down, j) => {
    const n = Math.round((radius * 6.283) / 7.2);
    for (let k = 0; k < n; k++) {
      const d = (k / n) * 360;
      const [x, z] = place(d, radius + 3 + down);
      if (k % 9 === j * 3 || castle.ramps.some((line) => toLine(line, x, z)[0] < 9)) continue;
      const y = terrain.getHeight(x, z);
      add(row, leafy, x, y - 0.5, z, 7.4, 1.7, 2, { ry: out(d), color: P.box });
      for (const o of [-1.8, 1.8]) add(spray, mat.plain, ...[beside(x, z, out(d), o, 0)[0], y + 0.2, beside(x, z, out(d), o, 0)[1]], 1, 1, 1.5, { ry: out(d), color: random.pick(ROSES[(k >> 3) % 3 === 0 ? 'red' : 'gold']), shadow: false });
    }
  }));

  // Kerbs along the two ramps, with a lamp now and then.
  for (const line of castle.ramps) {
    let n = 0;
    walk(line.map(([x, z]) => [x, z]), 5, ({ x, z, dx, dz, length, ry }) => {
      n++;
      for (const s of [-1, 1]) {
        const [px, pz] = [x - dz * s * 5.7, z + dx * s * 5.7];
        if (castle.gates.some((g, i) => Math.hypot(px - place(g.at_deg, rings[i].radius)[0], pz - place(g.at_deg, rings[i].radius)[1]) < 15)) continue;
        const y = terrain.getHeight(x, z);
        add(kit.box, mat.dark, px, y - 5, pz, length + 0.7, 5.3, 1.3, { ry });
        add(kit.box, mat.trim, px, y + 0.3, pz, length + 0.7, 0.55, 0.9, { ry });
        if ((n + (s > 0 ? 3 : 0)) % 7 === 0) {
          add(shapes.column(0), mat.trim, px, y, pz, 0.8, 2.6, 0.8);
          stage.flames.push([px, y + 2.8, pz, 0.34]);
        }
      }
    });
    people.routes.push(line.map(([x, z]) => [x, z]));
  }

  // ---------- The heart ----------
  const G = castle.inner.top;
  /** A young tower: slender, with a narrower storey on top and a green spire. */
  function slim([u, v], r, high, a = 0) {
    const [x, z] = at([u, v]);
    const lower = high * 0.7;
    tower(x, z, r, G, lower, { top: 'crown', bands: 12, batter: 1.12, a });
    tower(x, z, r * 0.7, G + lower, high - lower, { top: 'cone', pitch: 5.4, bands: 8, foot: 0, batter: 1.02, a });
    const peak = G + high + r * 0.7 * 5.4;
    add(shapes.dome('onion'), gold, x, peak - 0.3, z, 1.2, 1.6, 1.2);
    add(kit.cylinder, gold, x, peak + 1, z, 0.13, 5, 0.13, { shadow: false });
    add(shapes.cloth(), mat.banner, x + 1.8, peak + 5.6, z, 2.6, 5, 1, { rz: 1.571, shadow: false });
    if (r > 5.4) {
      const [tx, tz] = beside(x, z, a, r * 0.95, 0);
      add(shapes.column(0, 2.2), mat.trim, tx, G + lower - 10, tz, r * 0.3, 3, r * 0.3);
      add(shapes.column(0), mat.stone, tx, G + lower - 7, tz, r * 0.64, 12, r * 0.64);
      add(shapes.roof(0), mat.roof, tx, G + lower + 5, tz, r * 0.84, r * 2, r * 0.84);
    }
    return { p: [x, z], r };
  }
  const squat = ([u, v], r, high, a, top = 'crown') => {
    tower(...at([u, v]), r, G, high, { n: 4, a, top, material: old, bands: 14, batter: 1.1, pitch: 1.3 });
    return { p: at([u, v]), r };
  };
  const T = [
    slim([-62, -34], 6.6, 108, 0.8), slim([14, -90], 5.2, 82), slim([-94, 18], 4.8, 66), slim([66, -72], 5, 74), slim([2, 94], 5, 70), slim([-64, 74], 5.6, 88, 2),
  ];
  const Q = [squat([-88, -20], 9.5, 34, 0.3), squat([-42, -74], 11, 42, -0.5), squat([92, -28], 9, 32, 0.2, 'both'), squat([-90, 52], 8, 28, 0.5)];

  // The great hall looks over the court; a colonnade with statues runs before it.
  const A = Math.PI / 4;
  const [hx, hz] = at([-27, -29]);
  hall(hx, hz, A, 70, 23, 23, { y: G, rise: 17, bays: 9, tall: true, chimneys: 0 });
  const front = (u, v) => beside(hx, hz, A, u, v);
  for (const s of [-1, 1]) {
    const [x, z] = front(s * 36, 6);
    tower(x, z, 4.6, G, 44, { top: 'cone', pitch: 4.2, bands: 10 });
    add(shapes.dome('onion'), gold, x, G + 44 + 4.6 * 4.2, z, 1, 1.5, 1);
    stage.banner(...[front(s * 20, 11.8)[0], G + 21, front(s * 20, 11.8)[1]], A, 3, 13);
  }
  add(emblem, painted, front(0, 11.8)[0], G + 15.6, front(0, 11.8)[1], 6.4, 6.4, 6, { ry: A });
  colonnade(stage, front(-31, 16.5), front(31, 16.5), { y: G, high: 8.4, deep: 5, step: 5.2 });
  for (let k = -5; k <= 5; k += 2) add(shapes.figure(['staff', 'book', 'sword', 'nothing'][Math.abs(k) % 4]), mat.trim, front(k * 5.4, 16.5)[0], G + 9.6, front(k * 5.4, 16.5)[1], 1.7, 1.7, 1.7, { ry: A });
  // The round gable tower of the hall, with a dome like a bud.
  {
    const [x, z] = front(0, -17);
    tower(x, z, 13, G, 34, { top: 'flat', bands: 11, batter: 1.08 });
    for (let k = 0; k < 12; k++) add(shapes.arch(0.34, 0.46, 0.84), mat.trim, x + Math.sin(k * 0.5236) * 13.3, G + 24.6, z + Math.cos(k * 0.5236) * 13.3, 7, 8.4, 1.2, { ry: k * 0.5236 });
    add(shapes.column(0), mat.trim, x, G + 33.6, z, 29.4, 1, 29.4);
    add(shapes.dome('pointed'), mat.roof, x, G + 34.6, z, 26, 22, 26);
    add(shapes.ribs('pointed', 10), gold, x, G + 34.6, z, 26.2, 22.1, 26.2);
    add(shapes.dome('onion'), gold, x, G + 56, z, 2.4, 4.4, 2.4);
  }
  hall(...at([-72, 30]), Math.PI / 2, 34, 13, 13, { y: G, rise: 9, bays: 5 });
  hall(...at([-30, 82]), Math.PI, 44, 13, 12, { y: G, rise: 9, bays: 6 });
  hall(...at([54, -54]), -0.4, 34, 14, 15, { y: G, rise: 10, bays: 5 });
  colonnade(stage, at([-52, 73]), at([-8, 73]), { y: G, high: 6, deep: 4, step: 4.4 });
  colonnade(stage, at([-63.5, 14]), at([-63.5, 46]), { y: G, high: 6, deep: 4, step: 4.4 });

  // Bridges high up between the towers.
  const span = (p, q, up, options = {}) => {
    const d = Math.hypot(q.p[0] - p.p[0], q.p[1] - p.p[1]);
    const u = [(q.p[0] - p.p[0]) / d, (q.p[1] - p.p[1]) / d];
    const end = (t, s, r) => [t[0] + u[0] * s * (r - 0.8), G + up, t[1] + u[1] * s * (r - 0.8)];
    stage.bridge(end(p.p, 1, p.r), end(q.p, -1, q.r), { wide: 3.4, thick: 1, arches: 1, foot: G + up - 1 - (d - p.r - q.r) * 0.28, ...options });
  };
  span(T[0], Q[0], 27);
  span(T[0], Q[1], 34, { roofed: true });
  span(T[2], Q[3], 24);
  span(Q[1], T[1], 36);
  span(T[3], Q[2], 28, { roofed: true });

  // ---------- The court of the rose ----------
  const [yx, yz] = at(castle.court.at);
  const R = castle.court.radius;
  add(shapes.column(0), mat.paving, yx, G - 0.6, yz, R * 2, 0.75, R * 2, { shadow: false });
  add(shapes.hoop(0), mat.trim, yx, G - 0.5, yz, R * 2 + 0.6, 0.72, R * 2 + 0.6);
  add(emblem, painted, yx, G + 0.13, yz, R * 1.25, R * 1.25, 1.2, { rx: -Math.PI / 2, shadow: false, color: '#b5a283' });
  for (let k = 0; k < 28; k++) {
    // A bed of roses round it, open towards hall, gate and houses.
    const a = (k / 28) * 6.283;
    if ([out(60), Math.PI + A, Math.PI, -Math.PI / 2, 2.6].some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.27)) continue;
    const [x, z] = [yx + Math.sin(a) * (R + 2.6), yz + Math.cos(a) * (R + 2.6)];
    add(row, leafy, x, G - 0.1, z, 9, 1.05, 1.7, { ry: a, color: P.box });
    for (const o of [-2.2, 2.2]) add(spray, mat.plain, ...[beside(x, z, a, o, 0)[0], G + 0.1, beside(x, z, a, o, 0)[1]], 1, 1, 1.2, { ry: a, color: random.pick(ROSES.gold), shadow: false });
  }
  for (const a of [out(60) - 0.34, out(60) + 0.34, Math.PI + A - 0.34, Math.PI + A + 0.34]) stage.brazier(yx + Math.sin(a) * (R + 2.6), yz + Math.cos(a) * (R + 2.6), 1.1, G);
  fountain(stage, water, ...at([-22, 48]), G, 9, shapes.figure('nothing'));
  fountain(stage, water, ...at([76, 6]), G, 8, shapes.figure('staff'));
  stage.well(...at([-44, 52]), G);
  stage.barrels(...at([-76, 62]), 6);
  stage.crates(...at([40, -70]), 6);
  for (const [u, v, kind, size] of [[78, -10, 'cypress', 0.55], [84, 4, 'cypress', 0.5], [-46, 8, 'cypress', 0.6], [-46, 20, 'cypress', 0.55], [-40, 32, 'orchard', 0.8], [28, 74, 'orchard', 0.9], [42, 78, 'orchard', 0.8], [22, 86, 'cypress', 0.6], [34, -84, 'orchard', 0.8], [-14, 62, 'cypress', 0.5], [78, -42, 'cypress', 0.6]]) trees.push({ x: cx + u, z: cz + v, kind: TREE[kind], size });
  for (const [u, v, yaw] of [[-8, -14, 0.8], [-16, -4, 0.8], [2, 62, 2.6], [-26, 58, 2], [66, 30, 1], [60, 48, 1], [70, -4, 2], [-50, 28, 1.5], [40, -36, 0], [10, 70, 3]]) people.standing.push({ x: cx + u, z: cz + v, y: G, yaw });
  people.routes.push([[96, 54], [60, 40], [24, 20], [-6, -6]].map(at), [[-46, 62], [-24, 60], [10, 66], [46, 60], [70, 24], [62, -14], [30, -34]].map(at));

  return softly([leafy], [spray, climber], stage.finish({
    livery: LIVERY,
    cloths: CLOTHS,
    perRoute: 12,
    grow(forest) {
      // Ivy, vines and roses climb what stands long enough.
      const green = ['#4c7a34', '#5d8c3e', '#3f6a2d', '#6f9a4a'];
      const climb = (x, z, a, foot, up, roses) => {
        add(row, leafy, x, foot - 0.4, z, random.range(4.6, 6.2), up * random.range(0.75, 1.1), 0.85, { ry: a, color: random.pick(green), shadow: false });
        for (let k = 0; k < 5; k++) {
          const size = random.range(0.9, 1.9);
          const [px, pz] = beside(x, z, a, random.range(-2, 2), 0);
          add(forest.sprig, forest.leaves, px, foot + random() ** 1.4 * up, pz, size, size, size * 0.6, { ry: a, rz: random.range(-0.6, 0.6), color: random.pick(green) });
        }
        if (roses) for (let h = 0; h < up - 2; h += 3.4) add(climber, mat.plain, ...[beside(x, z, a, random.range(-0.8, 0.8), 0.1)[0], foot + h, beside(x, z, a, 0, 0.1)[1]], 1.35, 1, 1, { ry: a, color: random.pick(roses), shadow: false });
      };
      rings.forEach(({ radius, top, high, thick }, i) => {
        const n = Math.round((radius * 6.283) / 5);
        for (let k = 0; k < n; k++) {
          const deg = (k / n) * 360;
          const much = Math.sin(k * 0.13 + i * 2) + 0.5 * Math.sin(k * 0.37);
          if (much < 0.35 || Math.abs(((deg - castle.gates[i].at_deg + 540) % 360) - 180) * radius < 1300) continue;
          climb(...place(deg, radius + thick / 2 + 1.1), out(deg), top - 2, Math.min(high, 5 + much * high * 0.6), i && k % 3 ? ROSES[much > 1 ? 'gold' : 'red'] : i ? ROSES.gold : null);
        }
      });
      for (const { p, r } of [...Q, ...T.slice(0, 3), T[5]]) for (let k = 0; k < 9; k++) {
        const a = 0.4 + k * 0.33 + r;
        climb(p[0] + Math.sin(a) * r * 1.15, p[1] + Math.cos(a) * r * 1.15, a, G, 7 + 11 * random(), k % 2 ? ROSES.gold : null);
      }
      for (let u = -31; u <= 31; u += 5.2) climb(...front(u, 19.2), A, G + 5.5, 3.4, ROSES.gold);
    },
  }));
}

/** A roofed walk on round arches from p to q. */
export function colonnade({ kit, mat, shapes, add, beside }, p, q, { y, high = 6, deep = 4, step = 4.4 }) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const n = Math.round(long / step);
  const ry = -Math.atan2(q[1] - p[1], q[0] - p[0]);
  for (let k = 0; k <= n; k++) {
    const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
    for (const s of [-1, 1]) {
      const [ex, ez] = beside(x, z, ry, 0, (s * deep) / 2);
      add(shapes.column(0, 0.86), mat.trim, ex, y, ez, 0.8, high * 0.56, 0.8);
      add(kit.box, mat.trim, ex, y + high * 0.55, ez, 1.1, 0.35, 1.1, { ry });
      add(kit.box, mat.dark, ex, y - 0.3, ez, 1.2, 0.7, 1.2, { ry });
    }
    if (k === n) continue;
    const [mx, mz] = [x + (q[0] - p[0]) / n / 2, z + (q[1] - p[1]) / n / 2];
    for (const s of [-1, 1]) {
      const [ex, ez] = beside(mx, mz, ry, 0, (s * deep) / 2);
      add(shapes.arch(0.42, 0.06, 0.74, false), mat.stone, ex, y + high * 0.58, ez, long / n + 0.05, high * 0.42, 0.8, { ry });
    }
  }
  const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  add(kit.box, mat.trim, x, y + high, z, long + 1.6, 0.45, deep + 1.7, { ry });
  add(kit.box, mat.stone, x, y + high + 0.45, z, long + 1, 0.7, deep + 1.1, { ry });
}
