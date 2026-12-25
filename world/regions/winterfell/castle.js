// The castle: two walls with ice between them, the Great Keep over its hot springs, the hall, the old round keep and
// the tower that lightning broke, glass gardens, the crypt, and the wood with the white tree that has a face.
import { edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { TREE } from '../../../kings-landing/shared/plants.js';

const LIVERY = { coat: '#4a4d52', cape: '#6b6f75', helm: '#5b5d60' };
const FURS = ['#4c4238', '#5d5145', '#3d3b3c', '#6a5a4a', '#4a5058', '#57483c', '#6e6458', '#39424a'];

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 67 } = {}) {
  const { palette: P, castle } = layout;
  const stage = createStage(THREE, {
    id: 'winterfell-castle', terrain, quality, seed, snow: 0.72, course: 0.75,
    colours: { stone: P.granite, dark: P.granite_dark, trim: '#9fa0a2', paving: '#77767a', roof: P.slate, timber: P.timber, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, near, people, trees, tower, hall, bridge } = stage;
  const G = castle.top;
  const rad = (deg) => (deg * Math.PI) / 180;

  /** A flat sheet of ice or water within an outline. */
  function sheet(outline, holes, y, material) {
    const path = (points, to) => to.setFromPoints(points.map(([x, z]) => new THREE.Vector2(x, -z)));
    const s = path(outline, new THREE.Shape());
    for (const h of holes) s.holes.push(path(h, new THREE.Path()));
    const m = kit.mesh(new THREE.ShapeGeometry(s, 24).rotateX(-Math.PI / 2), material, 0, y, 0);
    m.castShadow = false;
    return m;
  }
  const ring = ([x, z], r, n = 26) => Array.from({ length: n }, (_, k) => {
    const d = r * (1 + 0.09 * Math.sin(k * 1.7) + 0.06 * Math.sin(k * 2.9));
    return [x + Math.sin((k / n) * 6.283) * d, z + Math.cos((k / n) * 6.283) * d];
  });
  const widen = (points, by) => points.map(([x, z]) => [x * (1 + by / Math.hypot(x, z)), z * (1 + by / Math.hypot(x, z))]);

  // ---------- Walls, moat and gates ----------
  const ice = kit.shade(kit.material({ color: '#8fa9b8', roughness: 0.2 }), { weather: 0.4, snow: 0.3 });
  sheet(widen(castle.moat, 13), [widen(castle.moat, -13)], castle.ice, ice);
  const OUTER = 19;
  const INNER = 27;
  stage.curtain(castle.outer, { base: G, high: OUTER, thick: 5, foot: 12, gaps: castle.gates.map((g) => ({ at: g.outer, r: 15 })), hoard: 9, guard: 40 });
  stage.curtain(castle.inner, { base: G, high: INNER, thick: 6.5, foot: 12, gaps: castle.gates.map((g) => ({ at: g.at, r: 17 })), hoard: 12, guard: 36 });
  castle.outer.forEach(([x, z], i) => tower(x, z, i % 2 ? 7.5 : 8.8, G, OUTER + 7 + (i % 3) * 2, { foot: 13, a: Math.atan2(x, z), n: i % 3 === 1 ? 4 : 0, top: i % 4 === 2 ? 'both' : 'crown' }));
  castle.inner.forEach(([x, z], i) => tower(x, z, i % 2 ? 9 : 10.5, G, INNER + 9 + (i % 4) * 2.5, { foot: 13, a: Math.atan2(x, z), top: i % 3 === 0 ? 'both' : 'crown' }));
  for (const g of castle.gates) {
    const a = rad(g.facing_deg);
    const main = g.id === 'south';
    stage.gatehouse(...g.at, a, { y: G, high: 25, wide: main ? 10 : 7.5, deep: 14, r: main ? 9 : 7.5, towers: INNER + (main ? 12 : 7), top: main ? 'both' : 'crown' });
    stage.gatehouse(...g.outer, a, { y: G, high: 18, wide: main ? 10 : 7.5, deep: 11, r: main ? 7.5 : 6.5, towers: OUTER + (main ? 8 : 5) });
    // The way over the ice between parapets.
    const mid = [0, 1].map((i) => (g.at[i] + g.outer[i]) / 2);
    for (const s of [-1, 1]) add(kit.box, mat.stone, ...[beside(...mid, a, s * 6.6, 0)[0], G - 6, beside(...mid, a, s * 6.6, 0)[1]], 0.8, 7.2, 24, { ry: a });
    if (main) for (const s of [-1, 1]) stage.brazier(...beside(...g.outer, a, s * 11, 12), 1.5);
  }

  // ---------- The Great Keep and what hangs on to it ----------
  hall(30, -52, 0, 46, 28, 31, { y: G, rise: 17, bays: 7, chimneys: 4 });
  for (const [u, v, r, h, top] of [[-23, 14, 6.2, 40, 'both'], [23, 14, 6.2, 43, 'both'], [-23, -14, 6.8, 48, 'both'], [23, -14, 5.6, 38, 'cone']]) tower(30 + u, -52 + v, r, G, h, { top, pitch: 2.2 });
  hall(30, -30, 0, 26, 17, 15, { y: G, rise: 10, bays: 5, tall: true, chimneys: 0 });
  hall(-3, -56, -Math.PI / 2, 24, 15, 19, { y: G, rise: 10, bays: 4, door: false });
  for (const s of [-1, 1]) stage.banner(30 + s * 17.5, G + 27, -37.8, 0, 3.6, 15);
  // Great Hall, armoury with its covered bridge, tower of the healer with the ravens, books and bells.
  hall(-88, 70, Math.PI / 2, 60, 21, 15, { y: G, rise: 15, bays: 8, tall: true, chimneys: 4 });
  tower(-88, 104, 5.5, G, 30, { n: 4, a: Math.PI / 2, top: 'both', pitch: 2.6 });
  hall(112, -14, -Math.PI / 2, 34, 14, 12, { y: G, rise: 9, bays: 5 });
  bridge([53, G + 9, -46], [105, G + 8, -20], { roofed: true, wide: 4.2 });
  for (const t of [0.33, 0.67]) add(kit.box, mat.stone, 53 + 52 * t, G - 2, -46 + 26 * t, 2.4, 9.6, 3.4, { ry: -0.46 });
  tower(88, -64, 7, G, 46, { top: 'both', pitch: 2.4 });
  bridge([55, G + 21, -62], [82, G + 21, -64], { roofed: true, wide: 3.6 });
  tower(176, 58, 7.4, G, 36, { n: 8, top: 'both', pitch: 1.7 });
  tower(-38, -8, 5.4, G, 27, { n: 4, top: 'flat' });
  for (const u of [-1, 1]) for (const v of [-1, 1]) add(kit.box, mat.stone, -38 + u * 4.3, G + 27, -8 + v * 4.3, 1.8, 6, 1.8);
  add(shapes.roof(4), mat.roof, -38, G + 33, -8, 17.5, 12, 17.5, { ry: Math.PI / 4 });
  add(shapes.dome('pointed'), kit.material({ color: '#6b5a3a', metalness: 0.7, roughness: 0.4 }), -38, G + 28.4, -8, 3, 3.4, 3);

  // The covered way from the hall to the keep, kitchens, guest house, bath house, and a wall that parts the wards.
  bridge([-77, G + 5.5, 46], [-10, G + 5.5, -46], { roofed: true, wide: 4.6, arches: 7, foot: G - 1 });
  hall(-58, 18, 2.2, 22, 12, 9, { y: G, rise: 9, bays: 3, chimneys: 4 });
  hall(150, 28, -2.6, 30, 13, 13, { y: G, rise: 10, bays: 5 });
  hall(-134, 34, 0.5, 34, 13, 12, { y: G, rise: 9, bays: 5, chimneys: 3 });
  hall(-126, 92, 1.9, 26, 12, 9, { y: G, rise: 8, bays: 4 });
  hall(74, -98, 0.5, 24, 12, 10, { y: G, rise: 8, bays: 4, chimneys: 2 });
  tower(-150, 62, 6, G, 26, { n: 8, a: 0.4, top: 'cone', pitch: 2.2 });
  tower(152, -8, 5.6, G, 33, { n: 4, a: -1.1, top: 'both', pitch: 2.3 });
  stage.curtain([[60, -64], [100, -110]], { base: G, high: 9, thick: 2.4, foot: 4, guard: 0, closed: false });
  stage.curtain([[118, -2], [146, -6]], { base: G, high: 8, thick: 2.2, foot: 4, guard: 0, closed: false });

  // ---------- First Keep, round and squat, and the broken tower ----------
  tower(122, -92, 18, G, 30.6, { top: 'crown', bands: 8, batter: 1.1 });
  const beast = (() => {
    const s = sculpt(THREE);
    s.add(pipe(THREE, [[0, 0, -0.7, 0.3], [0, 0.15, 0, 0.42], [0, 0.35, 0.7, 0.3], [0, 0.5, 1.1, 0.34], [0, 0.4, 1.6, 0.16], [0, 0.38, 1.75, 0.03]], 10), '#ffffff');
    for (const d of [-1, 1]) {
      s.add(pipe(THREE, [[d * 0.2, 0.75, 1.05, 0.12], [d * 0.28, 1.05, 0.95, 0.02]], 6), '#dddddd');
      s.add(pipe(THREE, [[d * 0.35, 0.1, 0.4, 0.17], [d * 0.42, -0.3, 0.75, 0.12], [d * 0.4, -0.35, 1.05, 0.03]], 7), '#dddddd');
    }
    return kit.own(s.build());
  })();
  const carved = kit.shade(kit.material({ color: '#7b7c80', vertexColors: true }), { weather: 1.2 });
  for (let k = 0; k < 14; k++) add(beast, carved, 122 + Math.sin(k * 0.449) * 20.4, G + 27.4, -92 + Math.cos(k * 0.449) * 20.4, 1.7, 1.7, 1.7, { ry: k * 0.449 });
  {
    const [x, z, r] = [76, -140, 8.6];
    tower(x, z, r, G, 44, { top: 'broken', lit: false });
    // What is left of its head: a jagged ring, open to the sky, blackened.
    const black = kit.masonry({ color: '#37353a' }, { course: 0.7, weather: 1 });
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * 6.283;
      const h = 2 + 13 * Math.max(0, Math.sin(a * 0.5 + 0.4)) ** 3 + 2.4 * random();
      add(kit.box, k % 3 ? mat.stone : black, x + Math.sin(a) * (r - 0.9), G + 43, z + Math.cos(a) * (r - 0.9), 2.6, h, 1.7, { ry: a, rz: random.range(-0.05, 0.05) });
    }
    for (let k = 0; k < 5; k++) add(kit.box, black, x + random.range(-3, 3), G + 43.4, z + random.range(-3, 3), 0.6, random.range(5, 9), 0.6, { rx: random.range(-0.8, 0.8), ry: k });
    for (let k = 0; k < 46; k++) {
      const [a, d] = [random() * 6.283, r + 1 + random() ** 2 * 13];
      const size = random.range(0.6, 2.6);
      add(shapes.rock(k), k % 4 ? mat.stone : black, x + Math.sin(a) * d, G - size * 0.2, z + Math.cos(a) * d, size, size * 0.8, size, { ry: k, rx: random() });
    }
  }

  // ---------- Way down to the crypt, watched by stone lords ----------
  {
    const [x, z, a] = [160, -48, -Math.PI / 2];
    add(shapes.dome('round'), mat.dark, x + 6, G - 1, z, 22, 7, 22);
    add(shapes.arch(0.26, 0.4, 0.72, true), mat.stone, x - 4.6, G - 0.5, z, 9, 7.4, 3.4, { ry: a });
    add(kit.box, mat.metal, x - 4, G - 0.5, z, 5, 5, 0.6, { ry: a });
    for (const v of [5, 11]) for (const s of [-1, 1]) stage.statue(shapes.figure('sword'), carved, ...beside(x - 4, z, a, s * 5.6, v), a - s * 0.7, 1.9, { y: G });
    for (const s of [-1, 1]) stage.brazier(...beside(x - 4, z, a, s * 3.4, 3), 0.9);
  }

  // ---------- Hot springs and glass gardens ----------
  const steam = (x, y, z, extra) => stage.smoke(x, y, z, { spread: 4, rise: 19, drift: [10, 5], size: [4, 17], count: 13, shade: 1.3, thick: 0.8, life: 12, ...extra });
  const spring = kit.material({ color: '#2f5a5c', roughness: 0.06 });
  for (const [x, z, r] of [[-22, -88, 5.5], [-8, -84, 4], [62, -92, 6]]) {
    sheet(ring([x, z], r), [], G + 0.12, spring);
    for (let k = 0; k < 17; k++) {
      const a = (k / 17) * 6.283;
      const size = random.range(0.9, 1.9);
      add(shapes.rock(k), mat.dark, x + Math.sin(a) * (r + 0.4), G - size * 0.3, z + Math.cos(a) * (r + 0.4), size, size * 0.9, size, { ry: k });
    }
    steam(x, G + 0.6, z);
  }
  {
    const pane = kit.material({ color: '#b8d6cb', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false, emissive: '#ffc070', emissiveIntensity: 0.05 });
    const leaf = kit.material({ color: 0xffffff, roughness: 0.9 });
    for (const z of [-150, -134, -118]) {
      const [x, w, d] = [-8, 54, 11];
      for (const s of [-1, 1]) {
        add(kit.box, mat.stone, x, G - 1, z + (s * d) / 2, w, 2.3, 0.6);
        add(kit.box, mat.stone, x + (s * w) / 2, G - 1, z, 0.6, 2.3, d);
        add(kit.box, pane, x, G + 1.3, z + (s * d) / 2, w, 2.5, 0.06, { shadow: false });
        add(kit.box, pane, x + (s * w) / 2, G + 1.3, z, 0.06, 2.5, d, { shadow: false });
        for (let u = -w / 2; u <= w / 2 + 0.1; u += 1.8) {
          add(kit.box, mat.metal, x + u, G + 1.3, z + (s * d) / 2, 0.13, 2.6, 0.13);
          add(kit.box, mat.metal, x + u, G + 3.8, z + (s * d) / 2, 0.12, Math.hypot(d / 2, 4), 0.12, { rx: -s * Math.atan2(d / 2, 4) });
        }
        for (const t of [0, 0.5]) add(kit.box, mat.metal, x, G + 3.8 + 4 * t, z + (s * d * (1 - t)) / 2, w, 0.12, 0.12);
      }
      kit.gable(pane, { x, y: G + 3.8, z, w, d, rise: 4, thick: 0.05, shadow: false });
      add(kit.box, mat.metal, x, G + 7.8, z, w, 0.2, 0.2);
      for (let u = -w / 2 + 2; u < w / 2 - 1; u += 1.15) for (const v of [-3.4, 0, 3.4]) {
        const size = random.range(0.8, 1.7);
        add(shapes.rock(1), leaf, x + u, G + 0.1, z + v, 1.3, size, 1.7, { ry: u, color: random.pick(['#3f6b2c', '#577f35', '#6d8c3c', '#8c5a2c', '#4b7a3a']) });
      }
      steam(x + 20, G + 8, z, { count: 5, spread: 1 });
    }
  }

  // ---------- Houses along the inner wall: guards, stables, kennels, smithy, stores ----------
  const wood = edgeOf({ outline: castle.godswood });
  const full = [[20, 80, 58], [30, -52, 40], [-88, 70, 38], [112, -14, 22], [122, -92, 27], [76, -140, 19], [-58, 18, 14], [150, 28, 17], [-134, 34, 19], [-126, 92, 15], [-150, 62, 9], [152, -8, 8], [74, -98, 14], [-8, -134, 36], [160, -48, 24], [176, 58, 13], [-38, -8, 11], [88, -64, 11], ...castle.gates.map((g) => [...g.at, 30])];
  const kinds = ['stable', 'store', 'smithy', 'guards', 'kennel', 'store'];
  const loop = [...castle.inner, castle.inner[0]];
  let count = 0;
  for (let s = 1; s < loop.length; s++) {
    const [[ax, az], [bx, bz]] = [loop[s - 1], loop[s]];
    const long = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    let a = Math.atan2(-dz, dx);
    if (Math.sin(a) * (ax + bx) + Math.cos(a) * (az + bz) > 0) a += Math.PI;
    for (let t = 24; t < long - 22; t += 23) {
      const [w, d, h] = [random.range(15, 19), random.range(8.5, 10.5), random.range(5, 8.5)];
      const [x, z] = [ax + dx * t + Math.sin(a) * (d / 2 + 6), az + dz * t + Math.cos(a) * (d / 2 + 6)];
      if (wood.edge(x, z) > -10 || full.some(([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r + 8)) continue;
      const kind = kinds[count++ % kinds.length];
      hall(x, z, a, w, d, h, { y: G, rise: d * 0.6, bays: 3, chimneys: kind === 'store' ? 0 : 1 });
      const at = (u, v) => beside(x, z, a, u, d / 2 + v);
      if (kind === 'stable') {
        people.carts.push({ x: at(5, 4)[0], z: at(5, 4)[1], ry: a });
        add(shapes.dome('pointed'), mat.plain, at(-6, 3)[0], G - 0.1, at(-6, 3)[1], 3.6, 3.2, 3.6, { color: '#a8935c' });
      } else if (kind === 'smithy') {
        for (const u of [-3, 3]) add(kit.box, mat.timber, at(u, 5)[0], G, at(u, 5)[1], 0.3, 3.2, 0.3, { ry: a });
        add(kit.box, mat.roof, at(0, 2.6)[0], G + 3.5, at(0, 2.6)[1], 7, 0.25, 5.8, { ry: a, rx: 0.12 });
        add(kit.box, mat.dark, at(-1.6, 2.4)[0], G, at(-1.6, 2.4)[1], 1.9, 1, 1.6, { ry: a });
        add(kit.box, mat.embers, at(-1.6, 2.4)[0], G + 0.98, at(-1.6, 2.4)[1], 1.4, 0.1, 1.1, { ry: a, shadow: false });
        stage.flames.push([at(-1.6, 2.4)[0], G + 1.05, at(-1.6, 2.4)[1], 0.4]);
        add(kit.box, mat.metal, at(1.2, 2.8)[0], G + 0.6, at(1.2, 2.8)[1], 0.9, 0.35, 0.35, { ry: a });
        add(kit.cylinder, mat.timber, at(1.2, 2.8)[0], G, at(1.2, 2.8)[1], 0.7, 0.6, 0.7);
        people.standing.push({ x: at(1.2, 3.8)[0], z: at(1.2, 3.8)[1], yaw: a + Math.PI });
      } else if (kind === 'guards') for (const u of [-3, 0, 3]) people.standing.push({ x: at(u, 5)[0], z: at(u, 5)[1], yaw: a, guard: true });
      else stage.barrels(...at(5, 1.6), 6);
      stage.woodpile(...at(-5, 1.2), a, 3.4);
      stage.crates(...at(6.5, 1.8), 5);
    }
  }

  // ---------- The great yard: practice posts, a well, carts, people ----------
  const yard = castle.yard;
  stage.well(-44, 128, G);
  for (let k = 0; k < 7; k++) {
    // Straw men on posts, for sword practice.
    const [x, z] = [86 + (k % 2) * 4, 44 + k * 5];
    add(kit.cylinder, mat.timber, x, G - 0.3, z, 0.18, 2.2, 0.18);
    add(kit.box, mat.timber, x, G + 1.45, z, 1.5, 0.14, 0.14, { ry: 1.2 });
    add(kit.cylinder, mat.plain, x, G + 0.75, z, 0.55, 0.95, 0.55, { color: '#b29a62' });
    add(kit.cylinder, mat.plain, x, G + 1.8, z, 0.34, 0.4, 0.34, { color: '#a58d58' });
    people.standing.push({ x: x - 1.8, z: z + 0.3, yaw: Math.PI / 2, guard: k % 3 === 0 });
  }
  for (let k = 0; k < 10; k++) {
    const a = k * 0.628 + 0.3;
    const [x, z] = [yard.at[0] + Math.sin(a) * (yard.radius + 1), yard.at[1] + Math.cos(a) * (yard.radius + 1)];
    if (Math.abs(x) > 14 || z < 120) stage.brazier(x, z, 1.1, G);
  }
  people.carts.push({ x: -30, z: 132, ry: 0.5 }, { x: 62, z: 134, ry: 2.2 }, { x: 78, z: 28, ry: 1.2 });
  people.routes.push(
    [[0, 236], [0, 174], [-14, 134], [-52, 90], [-60, 30], [-20, 4], [12, -14]],
    [[250, -16], [208, -15], [150, 18], [96, 70], [60, 128], [0, 150]],
    [[-262, 0], [-190, 0], [-110, 14], [-60, 20], [30, 10], [84, 14]],
    [[60, -90], [60, -112], [40, -108], [-40, -100], [-44, -50], [-54, 4]],
  );

  // ---------- The old wood: a white tree with a face, a black pool, trees that nobody cut ----------
  const [hx, hz] = castle.heart_tree;
  const pond = castle.pond;
  sheet(ring(pond.at, pond.radius + 2.4), [], G - 0.7, kit.material({ color: '#0b1114', roughness: 0.04 }));
  for (let k = 0; k < 30; k++) {
    const a = (k / 30) * 6.283;
    const size = random.range(0.6, 2);
    add(shapes.rock(k), mat.dark, pond.at[0] + Math.sin(a) * (pond.radius + 2.6), G - 0.9, pond.at[1] + Math.cos(a) * (pond.radius + 2.6), size, size * 0.8, size, { ry: k });
  }
  const tips = [];
  {
    const s = sculpt(THREE);
    const bark = (v) => (Math.sin(v.y * 5 + Math.sin(v.x * 4 + v.z * 3) * 2) > 0.86 ? '#cfc8bb' : P.weirwood);
    s.add(pipe(THREE, [[0, -0.6, 0, 2.7], [0, 0.6, 0.05, 2.05], [0.1, 2.6, 0.1, 1.72], [0, 5, 0.05, 1.6], [-0.3, 7.4, -0.2, 1.5], [-0.2, 9.4, 0, 1.1]], 26, 9, 0.1), bark);
    for (let k = 0; k < 11; k++) {
      const a = k * 0.571 + 0.2;
      const l = random.range(3.6, 7);
      const at = (d, y, r) => [Math.sin(a + d * 0.06) * d, y, Math.cos(a + d * 0.06) * d, r];
      s.add(pipe(THREE, [at(1.2, 0.9, 0.75), at(2.2, 0.35, 0.55), at(l * 0.7, 0.02, 0.32), at(l, -0.35, 0.08)], 9), bark);
    }
    const grow = (from, a, tilt, l, r, depth) => {
      const mid = [from[0] + Math.sin(a) * Math.cos(tilt) * l * 0.5, from[1] + Math.sin(tilt) * l * 0.55, from[2] + Math.cos(a) * Math.cos(tilt) * l * 0.5];
      const end = [from[0] + Math.sin(a + 0.25) * Math.cos(tilt) * l, from[1] + Math.sin(tilt) * l * 0.95, from[2] + Math.cos(a + 0.25) * Math.cos(tilt) * l];
      s.add(pipe(THREE, [[...from, r], [...mid, r * 0.74], [...end, r * 0.45]], depth > 1 ? 6 : 10), bark);
      tips.push(end);
      if (depth > 1) tips.push(mid);
      if (depth === 3) return;
      const n = depth ? 3 : 4;
      for (let k = 0; k < n; k++) grow(k % 2 ? end : [0, 1, 2].map((i) => mid[i] * 0.4 + end[i] * 0.6), a + (k - (n - 1) / 2) * 0.75 + random.range(-0.2, 0.2), tilt * 0.7 + random.range(-0.1, 0.4), l * random.range(0.5, 0.68), r * 0.5, depth + 1);
    };
    for (let k = 0; k < 7; k++) grow([0, 6.4 + (k % 3) * 1.3, 0], k * 0.898, 0.35 + (k % 3) * 0.22, random.range(6.2, 8), 0.78, 0);
    // The face: deep eyes, a long mouth, red sap running down.
    const [sap, deep] = ['#7d120e', '#2b0706'];
    const on = (x, y) => [x, y, Math.sqrt(Math.max(0.1, 1.74 ** 2 - x * x)) + 0.02];
    for (const d of [-1, 1]) {
      s.add(new THREE.SphereGeometry(0.3, 12, 8), deep, { at: on(d * 0.58, 3.5), turn: [0, d * 0.35, d * 0.35], scale: [1.15, 0.62, 0.5] });
      s.add(pipe(THREE, [[...on(d * 0.2, 3.72), 0.1], [...on(d * 0.6, 3.92), 0.16], [...on(d * 1.02, 3.66), 0.06]], 8), P.weirwood);
      for (const [o, l] of [[0.42, 1.3], [0.6, 2], [0.76, 0.9]]) s.add(pipe(THREE, [[...on(d * o, 3.36), 0.07], [...on(d * (o + 0.03), 3.36 - l * 0.5), 0.05], [...on(d * o, 3.36 - l), 0.025]], 6), sap);
    }
    s.add(pipe(THREE, [[...on(0, 3.45), 0.07], [on(0, 3)[0], 3, on(0, 3)[2] + 0.12, 0.17], [...on(0, 2.72), 0.1]], 9), P.weirwood);
    s.add(pipe(THREE, [[...on(-0.6, 1.92), 0.05], [...on(-0.32, 2.14), 0.15], [...on(0, 2.2), 0.21], [...on(0.32, 2.14), 0.15], [...on(0.6, 1.92), 0.05]], 9), deep);
    for (const [o, l] of [[-0.25, 0.8], [0.1, 1.2], [0.36, 0.6]]) s.add(pipe(THREE, [[...on(o, 1.95), 0.06], [...on(o, 1.95 - l), 0.02]], 6), sap);
    add(kit.own(s.build()), kit.shade(kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.75 }), { snow: 0.25 }), hx, G - 0.1, hz, 1.25, 1.25, 1.25, { ry: Math.PI / 2 });
  }
  for (let i = 0, n = 0; i < 6000 && n < 175; i++) {
    const [x, z] = [random.range(-206, -50), random.range(-168, -20)];
    if (wood.edge(x, z) < 5 || Math.hypot(x - hx, z - hz) < 15 || Math.hypot(x - pond.at[0], z - pond.at[1]) < pond.radius + 6 || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 6.5)) continue;
    const kind = random.pick([TREE.oak, TREE.oak, TREE.pine, TREE.pine, TREE.fir, TREE.beech, TREE.beech, TREE.snag]);
    trees.push({ x, z, kind, size: random.range(1, 1.6), snow: 0.1 });
    n++;
  }
  for (const [x, z] of [[-36, 30], [150, 100], [-108, 14], [-150, 96], [66, -6]]) trees.push({ x, z, kind: TREE.pine, size: 0.8 });
  people.standing.push({ x: hx + 9, z: hz + 6, yaw: -2 });
  // A low wall keeps the wood from the yard.
  const edge = [...castle.godswood.slice(3), castle.godswood[0]];
  for (let i = 1; i < 4; i++) {
    const [[ax, az], [bx, bz]] = [edge[i - 1], edge[i]];
    const long = Math.hypot(bx - ax, bz - az);
    const ry = -Math.atan2(bz - az, bx - ax);
    for (let t = 2; t < long; t += 4) {
      if (i === 1 && t > 50 && t < 57) continue;
      const [x, z] = [ax + ((bx - ax) * t) / long, az + ((bz - az) * t) / long];
      add(kit.box, mat.stone, x, G - 1, z, 4.1, 4.1, 0.9, { ry });
      add(kit.box, mat.trim, x, G + 3.1, z, 4.1, 0.35, 1.3, { ry });
    }
  }

  return stage.finish({
    livery: LIVERY,
    cloths: FURS,
    perRoute: 13,
    floor: (x, z) => terrain.getHeight(x, z) + 0.04,
    // Red leaves on the white tree, and those it has dropped.
    grow(forest) {
      for (const [x, y, z] of tips) for (let k = 0; k < 5; k++) {
        const size = random.range(1.5, 2.6);
        // The tree stands turned by a quarter and a quarter larger.
        const [px, py, pz] = [x + random.range(-1, 1), y + random.range(-0.9, 0.7), z + random.range(-1, 1)].map((v) => v * 1.25);
        add(forest.sprig, forest.leaves, hx + pz, G + py - size * 0.4, hz - px, size, size, size, { ry: random() * 6.28, rz: random.range(-0.5, 0.5), color: random.pick(['#c22018', '#a81c16', '#d8392a', '#8f1512']) });
      }
      const fallen = kit.material({ color: 0xffffff, side: THREE.DoubleSide });
      for (let k = 0; k < 420; k++) {
        const [a, r] = [random() * 6.283, 2 + Math.sqrt(random()) * 13];
        const [x, z] = [hx + Math.sin(a) * r, hz + Math.cos(a) * r];
        const y = Math.hypot(x - pond.at[0], z - pond.at[1]) < pond.radius + 2 ? G - 0.68 : terrain.getHeight(x, z) + 0.03;
        add(kit.box, fallen, x, y, z, random.range(0.14, 0.34), 0.015, random.range(0.12, 0.26), { ry: random() * 6, shadow: false, color: random.pick(['#a81c16', '#8f1512', '#c22018']) });
      }
    },
  });
}
