// The black sept full of stars and its square, the garden of the seven shrines over the river, two smaller septs and
// the old bridge between them.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { CLOTHS, LIVERY, star } from './parts.js';

const SEVEN = (Math.PI * 2) / 7;

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 77 } = {}) {
  const { palette: P, sept, shrines, septs } = layout;
  const stage = createStage(THREE, {
    id: 'oldtown-sept', terrain, quality, seed, course: 0.7,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a89f8d', roof: P.roof, timber: P.timber, banner: '#3a4058' },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, pane, ground } = stage;
  const marble = kit.masonry({ color: P.marble, roughness: 0.35 }, { course: 1.5, weather: 0.25 });
  const night = kit.material({ color: '#1b1e29', roughness: 0.25, metalness: 0.25 });
  const silver = kit.material({ color: P.silver, metalness: 0.7, roughness: 0.3 });
  const spark = kit.material({ color: '#f4f6fb', emissive: '#c9d6ff', emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.3 });
  const water = kit.material({ color: '#3f7f86', roughness: 0.06 });
  const hedge = hedgeMaterial(kit);
  const emblem = star(THREE, kit);

  // ---------- The Starry Sept ----------
  {
    const [X, Z] = sept.at;
    const [Y, R] = [sept.top, sept.radius];
    const turn = { ry: Math.PI / 7 };
    const wide = (r) => (r * 2) / Math.cos(Math.PI / 7);
    const N = Z - 22; // it stands at the back of its square
    for (let k = 0; k < 4; k++) add(shapes.column(7), k % 2 ? mat.trim : mat.paving, X, Y - 2, N, wide(R + 5 - k * 1.2), 2.5 + k * 0.5, wide(R + 5 - k * 1.2), turn);
    const F = Y + 2;
    add(shapes.column(7), marble, X, F - 1, N, wide(R - 3), 27, wide(R - 3), turn);
    add(shapes.column(7), silver, X, F + 25.6, N, wide(R - 2.2), 0.9, wide(R - 2.2), turn);
    add(shapes.column(7, 0.72), night, X, F + 26.4, N, wide(R - 2.8), 4, wide(R - 2.8), turn);
    add(shapes.column(7), marble, X, F + 26, N, wide(R - 9), 15, wide(R - 9), turn);
    add(shapes.column(7), silver, X, F + 40.6, N, wide(R - 8.4), 0.8, wide(R - 8.4), turn);
    for (let k = 0; k < 7; k++) {
      const a = k * SEVEN;
      const face = (u, v) => beside(X, N, a, u, v);
      const r = R - 3;
      // Huge windows with silver bars; the one to the south is the door.
      const door = k === 0;
      add(pane, silver, face(0, r)[0], F + (door ? 0 : 3), face(0, r)[1], 11.4, door ? 23 : 20.4, 0.8, { ry: a });
      add(pane, door ? mat.timber : mat.glass, face(0, r)[0], F + (door ? 0 : 3.6), face(0, r)[1], door ? 9 : 10, door ? 14 : 19, 1.2, { ry: a, shadow: false });
      if (door) add(pane, mat.glass, face(0, r)[0], F + 14.4, face(0, r)[1], 6, 7.4, 1.3, { ry: a, shadow: false });
      for (const u of [-2.5, 0, 2.5]) add(kit.box, silver, face(u, r + 0.45)[0], F + (door ? 14.2 : 3.6), face(u, r + 0.45)[1], 0.3, door ? 6 : 17 - Math.abs(u), 0.4, { ry: a });
      if (!door) for (const h of [8, 13]) add(kit.box, silver, face(0, r + 0.45)[0], F + h, face(0, r + 0.45)[1], 10, 0.3, 0.4, { ry: a });
      add(emblem, silver, face(0, r + 0.5)[0], F + 24, face(0, r + 0.5)[1], 2.6, 2.6, 3, { ry: a });
      for (const u of [-3.6, 0, 3.6]) add(pane, mat.glass, face(u, R - 9)[0], F + 30.4, face(u, R - 9)[1], 2.2, 8.4, 0.7, { ry: a, shadow: false });
      // Seven slender towers, one for each face of the god.
      const c = a + SEVEN / 2;
      const [tx, tz] = beside(X, N, c, 0, wide(R - 3) / 2 + 0.6);
      add(shapes.column(7, 0.86), marble, tx, F - 3, tz, 8.4, 45, 8.4, { ry: c });
      for (const h of [14, 28, 41]) add(shapes.column(7), silver, tx, F + h, tz, 8.5 - h * 0.022, 0.6, 8.5 - h * 0.022, { ry: c });
      for (const h of [6, 18, 32]) stage.slit(...[beside(tx, tz, c, 0, 3.7 - h * 0.012)[0], F + h, beside(tx, tz, c, 0, 3.7 - h * 0.012)[1]], c, 1.1, 5);
      add(shapes.dome('pointed'), night, tx, F + 42, tz, 7.8, 9, 7.8);
      add(emblem, spark, tx, F + 52.4, tz, 2.6, 2.6, 2, { ry: c });
      add(kit.cone, silver, tx, F + 50.6, tz, 0.5, 2, 0.5);
    }
    // The dome: night sky with stars.
    const [W, H] = [wide(R - 9) * 0.97, 31];
    add(shapes.dome('pointed'), night, X, F + 41.2, N, W, H, W);
    const profile = [[0.5, 0], [0.505, 0.1], [0.49, 0.26], [0.44, 0.44], [0.35, 0.61], [0.23, 0.77], [0.1, 0.91]];
    for (let k = 0; k < 230; k++) {
      const t = dice(k, 1) ** 1.25 * 5.2 + 0.25;
      const i = Math.floor(t);
      const [r, h] = [0, 1].map((n) => profile[i][n] + (profile[i + 1][n] - profile[i][n]) * (t - i));
      const slope = Math.atan2((profile[i][0] - profile[i + 1][0]) * W, (profile[i + 1][1] - profile[i][1]) * H);
      const a = k * 2.39996;
      const size = 0.7 + 1.7 * dice(k, 4) ** 3;
      add(emblem, spark, X + Math.sin(a) * r * W * 1.004, F + 41.2 + h * H, N + Math.cos(a) * r * W * 1.004, size, size, 1.6, { ry: a, rx: -slope, shadow: false });
    }
    add(shapes.column(7), marble, X, F + 41.2 + H * 0.93, N, 5, 6, 5, turn);
    add(shapes.dome('pointed'), silver, X, F + 47 + H * 0.93, N, 5.6, 6, 5.6);
    add(emblem, spark, X, F + 56 + H * 0.93, N, 5.4, 5.4, 4);
    // Square: a star of silver and black in the paving, lamps, a flight of steps.
    const mid = Z + 36;
    add(shapes.column(0), night, X, Y - 0.6, mid, 40, 0.72, 40, { shadow: false });
    add(emblem, silver, X, Y + 0.12, mid, 37, 37, 0.8, { rx: -Math.PI / 2, shadow: false });
    add(shapes.column(0), mat.trim, X, Y - 0.6, mid, 11, 0.86, 11, { shadow: false });
    for (let k = 0; k < 6; k++) add(kit.box, mat.trim, X, Y - 0.6, N + R + 0.5 + k * 1.1, 17, 2.9 - k * 0.42, 1.2);
    for (let k = 0; k < 14; k++) {
      const a = (k + 0.5) * (Math.PI / 7);
      const [x, z] = [X + Math.sin(a) * 66, Z + Math.cos(a) * 66];
      if (k % 2) trees.push({ x, z, kind: TREE.cypress, size: 1.05 });
      else stage.brazier(x, z, 1.7, Y);
      if (Math.cos(a) > -0.2) people.standing.push({ x: x * 0.98 + X * 0.02, z, yaw: a + Math.PI, guard: k % 4 === 0 });
    }
    for (const s of [-1, 1]) {
      stage.banner(...[beside(X, N, 0, s * 9, R - 2.2)[0], F + 24, beside(X, N, 0, s * 9, R - 2.2)[1]], 0, 3, 17);
      for (let k = 0; k < 4; k++) people.standing.push({ x: X + s * (4 + k * 1.6), z: N + R + 9 + (k % 3), y: Y, yaw: Math.PI });
    }
    people.routes.push(Array.from({ length: 15 }, (_, k) => [X + Math.sin(k * 0.449) * 58, Z + Math.cos(k * 0.449) * 58]), [[X - 26, Z + 56], [X, Z + 14], [X + 26, Z + 56]]);
  }

  // ---------- Two smaller septs ----------
  for (const { at: [x, z], radius: r } of septs) {
    const y = ground(x, z);
    const W = (r * 2) / Math.cos(Math.PI / 7);
    add(shapes.column(7), mat.dark, x, y - 3, z, W + 3, 4, W + 3, { ry: Math.PI / 7 });
    add(shapes.column(7), mat.stone, x, y, z, W, r * 1.05, W, { ry: Math.PI / 7 });
    add(shapes.column(7), mat.trim, x, y + r * 1.05, z, W + 1, 0.8, W + 1, { ry: Math.PI / 7 });
    add(shapes.column(7), mat.stone, x, y + r * 1.05, z, W * 0.7, r * 0.5, W * 0.7, { ry: Math.PI / 7 });
    add(shapes.dome('round'), mat.roof, x, y + r * 1.55, z, W * 0.72, r * 0.78, W * 0.72);
    add(shapes.ribs('round', 7), mat.trim, x, y + r * 1.55, z, W * 0.73, r * 0.79, W * 0.73);
    add(emblem, silver, x, y + r * 2.55, z, r * 0.24, r * 0.24, 1.6);
    add(kit.cylinder, mat.metal, x, y + r * 2.28, z, 0.3, r * 0.22, 0.3);
    for (let k = 0; k < 7; k++) {
      const a = k * SEVEN;
      const [px, pz] = beside(x, z, a, 0, r);
      add(pane, mat.trim, px, y + (k ? 2 : 0.8), pz, r * 0.44, r * 0.74, 0.5, { ry: a });
      add(pane, k ? mat.glass : mat.timber, px, y + (k ? 2.3 : 0.8), pz, r * 0.36, r * 0.66, 0.8, { ry: a, shadow: false });
      const [bx, bz] = beside(x, z, a + SEVEN / 2, 0, W / 2);
      add(kit.box, mat.stone, bx, y - 2, bz, 1.6, r * 0.95 + 2, 2.4, { ry: a + SEVEN / 2 });
      add(shapes.roof(4), mat.trim, bx, y + r * 0.95, bz, 2.2, 3, 2.2, { ry: a + SEVEN / 2 + 0.785 });
      trees.push({ x: x + Math.sin(a + 0.3) * (r + 11), z: z + Math.cos(a + 0.3) * (r + 11), kind: k % 2 ? TREE.beech : TREE.cypress, size: 0.75 });
    }
    // A bell tower beside it.
    const [tx, tz] = beside(x, z, 0.9, 0, r + 6);
    stage.tower(tx, tz, r * 0.2 + 1, y, r * 2.4, { n: 4, a: 0.9, top: 'both', foot: 3, pitch: 2.6 });
  }

  // ---------- The garden of the seven shrines ----------
  {
    const [X, Z] = shrines.at;
    const R = shrines.radius;
    const y = shrines.top;
    add(shapes.column(0), mat.trim, X, y - 0.9, Z, 25, 1.5, 25);
    add(shapes.column(0), water, X, y - 0.9, Z, 23.4, 1.55, 23.4, { shadow: false });
    stage.statue(shapes.figure('nothing'), mat.trim, X, Z, 0, 2, { y, plinth: 2, wide: 1 });
    add(shapes.hoop(0), mat.paving, X, y - 0.5, Z, 46, 0.62, 46, { shadow: false });
    ['book', 'nothing', 'sword', 'staff', 'nothing', 'staff', 'nothing'].forEach((holds, k) => {
      const a = (k + 0.5) * SEVEN;
      const [x, z] = [X + Math.sin(a) * (R - 5), Z + Math.cos(a) * (R - 5)];
      const b = a + Math.PI;
      const g = ground(x, z);
      for (const [w, h] of [[13, 0.5], [11.8, 0.9]]) add(shapes.column(0), mat.paving, x, g - 1, z, w, 1 + h, w);
      for (let c = 0; c < 8; c++) {
        const t = b + (c + 0.5) * 0.785;
        const [px, pz] = [x + Math.sin(t) * 4.9, z + Math.cos(t) * 4.9];
        add(shapes.column(0, 0.84), mat.trim, px, g + 0.8, pz, 0.95, 6.4, 0.95);
        add(kit.box, mat.trim, px, g + 7.1, pz, 1.4, 0.4, 1.4, { ry: t });
      }
      add(shapes.hoop(0), mat.trim, x, g + 7.4, z, 11.6, 1.2, 11.6);
      add(shapes.dome('round'), mat.roof, x, g + 8.5, z, 11.2, 5, 11.2);
      add(emblem, silver, x, g + 14.3, z, 1.8, 1.8, 1.6, { ry: b });
      add(kit.cylinder, mat.metal, x, g + 13.3, z, 0.16, 0.5, 0.16);
      stage.statue(shapes.figure(holds), mat.stone, x, z, b, 1.75, { y: g + 0.7, plinth: 0.8, wide: 1 });
      people.standing.push({ x: x + Math.sin(b) * 7.4, z: z + Math.cos(b) * 7.4, yaw: a });
      // Hedges, flower beds and a cypress on either side.
      for (const s of [-1, 1]) {
        const [hx, hz] = [X + Math.sin(a + s * 0.3) * 29, Z + Math.cos(a + s * 0.3) * 29];
        add(kit.box, hedge, hx, ground(hx, hz) - 0.2, hz, 9, 1.4, 1.6, { ry: a + s * 0.3, color: '#58803c' });
        const [cx, cz] = [X + Math.sin(a + s * 0.27) * (R + 2), Z + Math.cos(a + s * 0.27) * (R + 2)];
        trees.push({ x: cx, z: cz, kind: TREE.cypress, size: random.range(0.8, 1.1) });
        stage.near.add(hx, y, hz, (put, r) => {
          for (let i = 0; i < 46; i++) {
            const [px, pz] = beside(hx, hz, a + s * 0.3, r.range(-4.5, 4.5), r.range(1.1, 3.4));
            put('cone', { x: px, y: ground(px, pz), z: pz, sx: 0.3, sy: r.range(0.4, 0.8), sz: 0.3, color: r.pick(['#e8d9f0', '#8e6bb0', '#f0e2a0', '#6d9a4c', '#7ba854']) });
          }
        });
      }
    });
    people.routes.push(Array.from({ length: 13 }, (_, k) => [X + Math.sin(k * 0.5236) * 21, Z + Math.cos(k * 0.5236) * 21]));
  }

  // ---------- The old bridge between the banks ----------
  {
    const { from, to, arches, wide } = layout.bridge;
    const [p, q] = [from, to].map(([x, z, h]) => [x, h, z]);
    stage.bridge(p, q, { wide, arches, foot: -8, thick: 1.4 });
    const ry = -Math.atan2(q[2] - p[2], q[0] - p[0]);
    for (let k = 1; k < arches; k++) for (const s of [-1, 1]) {
      const [x, h, z] = p.map((v, i) => v + ((q[i] - v) * k) / arches);
      const [px, pz] = beside(x, z, ry, 0, (s * wide) / 2 + s * 0.4);
      add(shapes.column(8), mat.dark, px, -9, pz, 4.2, 9 + h - 0.4, 4.2);
      add(shapes.column(8), mat.trim, px, h - 0.4, pz, 4.4, 0.4, 4.4);
      if (k % 3 === 0) stage.statue(shapes.figure(['staff', 'book', 'sword'][k % 3]), mat.trim, px, pz, ry + (s > 0 ? Math.PI : 0), 1.7, { y: h - 0.6, plinth: 1, wide: 1.2 });
      else if (k % 3 === 1) stage.brazier(px, pz, 1, h);
    }
    for (const v of [-3, 3]) people.routes.push([[p[0], p[2] + v], [q[0], q[2] + v]]);
  }

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 16 });
}
