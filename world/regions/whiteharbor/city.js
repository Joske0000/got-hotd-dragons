// Walls and gates of the white city, the sept of snow with its seven statues, the fountain of the old merman, the mint,
// and the farms and windmills that feed it.
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { sails } from '../highgarden/parts.js';
import { CLOTHS, gridOf, LIVERY, merman, seafolk, trident } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 89 } = {}) {
  const { palette: P, walls, sept, fishfoot, mills, farms } = layout;
  const stage = createStage(THREE, {
    id: 'whiteharbor-city', terrain, quality, seed, course: 1.15, moss: 0.4,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8a69e', roof: P.roof, timber: P.timber, wood: '#8a7560', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, tower, hall, slit, people, trees, pane } = stage;
  const { sea, place } = gridOf(layout);
  const snow = kit.masonry({ color: '#f7f8f6', roughness: 0.4 }, { course: 1.2, weather: 0.15 });
  const ice = kit.material({ color: '#e9f0f2', roughness: 0.22, metalness: 0.12 });
  const carved = kit.material({ color: '#ecebe4', vertexColors: true, roughness: 0.55 });
  const worn = kit.material({ color: '#a9b3aa', vertexColors: true, roughness: 0.75 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  const silver = kit.material({ color: P.silver, vertexColors: true, metalness: 0.75, roughness: 0.3 });
  const water = kit.material({ color: '#4d7f86', roughness: 0.06 });
  const emblem = merman(THREE, kit);
  const fork = trident(THREE, kit);

  // ---------- Walls ----------
  const low = (x, z) => Math.min(...[[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([u, v]) => ground(x + u, z + v)));
  const every = walls.lines.flatMap((w) => w.gates);
  for (const { line, gates } of walls.lines) {
    const base = (x, z) => Math.round(low(x, z) / 1.4) * 1.4;
    stage.curtain(line, { base, high: walls.high, thick: walls.thick, foot: 10, guard: 46, closed: false, gaps: gates.map((g) => ({ at: g.at, r: 14.5 })) });
    for (const { at, facing_deg } of gates) {
      const a = (facing_deg * Math.PI) / 180;
      const y = ground(...at);
      stage.gatehouse(...at, a, { y, high: 21, wide: 12, deep: 11, r: 5.8, towers: 28, top: 'both', n: 8 });
      add(emblem, painted, ...[beside(...at, a, 0, 6.3)[0], y + 17.6, beside(...at, a, 0, 6.3)[1]], 5.4, 5.4, 3, { ry: a });
      for (const s of [-1, 1]) {
        const [x, z] = beside(...at, a, s * 13.5, 1.32);
        add(fork, silver, x, y + 41, z, 3.4, 3.4, 3.4, { ry: a });
        add(emblem, painted, ...[beside(x, z, a, 0, 6.6)[0], y + 18.4, beside(x, z, a, 0, 6.6)[1]], 2.9, 2.9, 1.2, { ry: a });
      }
    }
    let left = 34;
    line.slice(1).forEach((q, i) => {
      const p = line[i];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < long; left += 62) {
        const [x, z] = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long];
        if (every.some((g) => Math.hypot(g.at[0] - x, g.at[1] - z) < 30)) continue;
        const k = Math.round(x + z);
        tower(x, z, 4.6, low(x, z), walls.high + 6 + 3 * dice(k), { top: Math.abs(k) % 3 ? 'cone' : 'crown', foot: 9, n: Math.abs(k) % 2 ? 0 : 8, pitch: 2.5 });
      }
      left -= long;
    });
  }
  const [cx, cz] = walls.lines[1].line.at(-1);
  tower(cx, cz, 8, low(cx, cz), 25, { top: 'both', foot: 14, pitch: 2 });

  // ---------- The Sept of the Snows ----------
  {
    const { at: [X, Z], top: Y, radius: R, square } = sept;
    const west = sea - Math.PI / 2; // its door looks at the square
    const SEVEN = (Math.PI * 2) / 7;
    const wide = (r) => (r * 2) / Math.cos(Math.PI / 7);
    const turn = { ry: west + Math.PI / 7 };
    for (let k = 0; k < 4; k++) add(shapes.column(7), k % 2 ? mat.trim : mat.paving, X, Y - 3, Z, wide(R + 3 - k * 0.8), 3.5 + k * 0.45, wide(R + 3 - k * 0.8), turn);
    const F = Y + 1.7;
    add(shapes.column(7), snow, X, F - 1, Z, wide(R - 2), 17, wide(R - 2), turn);
    add(shapes.column(7), mat.trim, X, F + 15.6, Z, wide(R - 1.2), 0.9, wide(R - 1.2), turn);
    add(shapes.column(7, 0.8), mat.roof, X, F + 16.4, Z, wide(R - 2), 3, wide(R - 2), turn);
    add(shapes.column(7), snow, X, F + 16, Z, wide(R - 7), 11, wide(R - 7), turn);
    add(shapes.column(7), mat.trim, X, F + 26.6, Z, wide(R - 6.4), 0.8, wide(R - 6.4), turn);
    const [W, H] = [wide(R - 7) * 0.96, 17];
    add(shapes.dome('round'), ice, X, F + 27.2, Z, W, H, W);
    add(shapes.ribs('round', 14), carved, X, F + 27.2, Z, W * 1.005, H * 1.005, W * 1.005);
    // Lantern with a crystal that gathers the light.
    add(shapes.column(7), snow, X, F + 43.6, Z, 5, 4.4, 5, turn);
    add(shapes.dome('pointed'), ice, X, F + 48, Z, 5.2, 6, 5.2);
    add(kit.cone, silver, X, F + 53.4, Z, 0.7, 5, 0.7);
    const gods = ['staff', 'sword', 'book', 'nothing', 'staff', 'sword', 'book'].map((holds) => shapes.figure(holds));
    for (let k = 0; k < 7; k++) {
      const a = west + k * SEVEN;
      const face = (u, v) => beside(X, Z, a, u, v);
      const r = R - 2;
      const door = k === 0;
      add(pane, mat.trim, face(0, r)[0], F + (door ? 0 : 2.4), face(0, r)[1], 7.4, door ? 13 : 12, 0.7, { ry: a });
      add(pane, door ? mat.timber : mat.glass, face(0, r)[0], F + (door ? 0 : 2.8), face(0, r)[1], 6, door ? 10.5 : 11, 1, { ry: a, shadow: false });
      for (const u of [-5.8, 5.8]) slit(face(u, r)[0], F + 3, face(u, r)[1], a, 1.1, 8);
      for (const u of [-2.6, 2.6]) add(pane, mat.glass, face(u, R - 7)[0], F + 19, face(u, R - 7)[1], 1.8, 6, 0.6, { ry: a, shadow: false });
      // Buttresses at the corners carry the statues of the seven round the foot of the dome.
      const c = a + SEVEN / 2;
      const [bx, bz] = beside(X, Z, c, 0, wide(R - 2) / 2);
      add(kit.box, snow, bx, F - 3, bz, 3.4, 21, 3.4, { ry: c });
      add(shapes.roof(4), mat.roof, bx, F + 18, bz, 5, 6, 5, { ry: c + Math.PI / 4 });
      const [gx, gz] = beside(X, Z, c, 0, wide(R - 6.4) / 2 - 1.3);
      add(kit.box, mat.trim, gx, F + 25.6, gz, 2.8, 2.6, 2.8, { ry: c });
      add(gods[k], carved, gx, F + 28.2, gz, 4, 4, 4, { ry: c });
    }
    for (let k = 0; k < 6; k++) add(kit.box, mat.trim, ...[beside(X, Z, west, 0, R - 0.4 + k)[0], Y - 0.6, beside(X, Z, west, 0, R - 0.4 + k)[1]], 13, 2.3 - k * 0.3, 1.1, { ry: west });
    for (let k = 0; k < 12; k++) {
      const a = k * 0.5236;
      const [x, z] = [square[0] + Math.sin(a) * 27, square[1] + Math.cos(a) * 27];
      if (Math.hypot(x - X, z - Z) < R + 7 || Math.abs((x - square[0]) * Math.cos(sea) - (z - square[1]) * Math.sin(sea) + 6) < 9) continue;
      if (k % 2) trees.push({ x, z, kind: TREE.birch, size: 0.7 });
      else stage.brazier(x, z, 1.3);
    }
    for (let k = 0; k < 8; k++) people.standing.push({ x: beside(X, Z, west, (k % 4) * 2.4 - 3.6, R + 8 + (k % 3))[0], z: beside(X, Z, west, (k % 4) * 2.4 - 3.6, R + 8 + (k % 3))[1], y: Y, yaw: west + Math.PI });
  }

  // ---------- Fishfoot Yard ----------
  {
    const { at: [x, z], top: y } = fishfoot;
    const [fx, fz] = beside(x, z, sea, -15, -4);
    add(shapes.column(8), mat.dark, fx, y - 1, fz, 14, 1.4, 14);
    add(shapes.hoop(8), mat.trim, fx, y + 0.2, fz, 12, 1.3, 12);
    add(shapes.column(8), water, fx, y + 0.2, fz, 11.2, 0.9, 11.2, { shadow: false });
    add(shapes.column(8, 0.8), mat.dark, fx, y, fz, 5, 3, 5);
    add(seafolk(THREE, kit, 'trident'), worn, fx, y + 3, fz, 2.9, 2.9, 2.9, { ry: sea });
    for (let k = 0; k < 4; k++) add(kit.cylinder, ice, fx + Math.sin(k * 1.571) * 3, y + 1, fz + Math.cos(k * 1.571) * 3, 0.12, 1.9, 0.12, { ry: k * 1.571, rx: 0.55, shadow: false });
    // Tables of fish round it.
    for (let k = 0; k < 9; k++) {
      const a = k * 0.698 + 0.3;
      const [tx, tz] = [fx + Math.sin(a) * 11, fz + Math.cos(a) * 11];
      if (Math.abs((tx - x) * Math.cos(sea) - (tz - z) * Math.sin(sea)) < 7) continue;
      stage.near.add(tx, y, tz, (put, r) => {
        put('box', { x: tx, y: y + 0.8, z: tz, sx: 3, sy: 0.12, sz: 1.3, ry: a, color: '#7d6a55' });
        for (const u of [-1.3, 1.3]) put('box', { x: beside(tx, tz, a, u, 0)[0], y, z: beside(tx, tz, a, u, 0)[1], sx: 0.14, sy: 0.8, sz: 1, ry: a, color: '#5d4c3c' });
        for (let i = 0; i < 22; i++) {
          const [px, pz] = beside(tx, tz, a, r.range(-1.35, 1.35), r.range(-0.5, 0.5));
          put('box', { x: px, y: y + 0.92, z: pz, sx: 0.13, sy: 0.08, sz: 0.46, ry: a + r.range(-0.5, 0.5), color: r.pick(['#b7c0c2', '#8f9ca2', '#d0cdbf', '#a87f6a']) });
        }
      });
      people.standing.push({ x: tx + Math.sin(a) * 1.4, z: tz + Math.cos(a) * 1.4, yaw: a + Math.PI });
    }
    // The old mint keeps watch over the yard: thick walls, small windows, a tower for the silver.
    const [mx, mz] = place(98, 128);
    hall(mx, mz, sea - Math.PI / 2, 26, 15, 12, { y: ground(mx, mz), rise: 9, bays: 4, foot: 6 });
    tower(...beside(mx, mz, sea, 9, -14), 5, ground(mx, mz), 25, { n: 4, a: sea, top: 'both', foot: 8, pitch: 2.2 });
  }

  // ---------- Windmills ----------
  const wheel = sails(THREE, kit);
  const turning = mills.map(([x, z, deg], i) => {
    const y = ground(x, z);
    const a = (deg * Math.PI) / 180;
    add(shapes.column(0, 0.72), snow, x, y - 3, z, 9.6, 18, 9.6);
    add(shapes.column(0), mat.dark, x, y - 3, z, 10.4, 4.2, 10.4);
    for (let k = 0; k < 4; k++) for (const h of [4, 9.5]) slit(x + Math.sin(a + k * 1.571) * (4.4 - h * 0.075), y + h, z + Math.cos(a + k * 1.571) * (4.4 - h * 0.075), a + k * 1.571, 0.9, 1.8);
    add(shapes.roof(0), mat.roof, x, y + 14.8, z, 8.4, 6, 8.4);
    add(kit.box, mat.timber, ...[beside(x, z, a, 0, 2.6)[0], y + 16, beside(x, z, a, 0, 2.6)[1]], 0.6, 0.6, 5.4, { ry: a });
    const m = kit.mesh(wheel, painted, beside(x, z, a, 0, 5.1)[0], y + 16.3, beside(x, z, a, 0, 5.1)[1]);
    m.scale.setScalar(11.5);
    m.rotation.order = 'YXZ';
    m.rotation.set(-0.06, a, i);
    hall(...beside(x, z, a, -16, -3), a, 13, 8, 4.2, { rise: 5.4, bays: 2, chimneys: 1 });
    stage.crates(...beside(x, z, a, 7, 4), 6);
    return { m, x, z, speed: 0.44 + 0.12 * dice(i, 8) };
  });
  onRuin(THREE, kit, (inside) => turning.forEach((t) => inside(t.x, t.z) && (t.m.visible = false)));

  // ---------- Farms ----------
  farms.forEach(([x, z, deg], i) => {
    const a = (deg * Math.PI) / 180;
    if (ground(x, z) < 4) return;
    hall(x, z, a, 17 + 4 * dice(i, 1), 8.4, 4.4, { rise: 6.2, bays: 3 });
    const [bx, bz] = beside(x, z, a, 17, -12);
    hall(bx, bz, a + 1.571, 19, 9.6, 4.8, { rise: 7, bays: 3, chimneys: 0, cap: mat.wood });
    for (let k = 0; k < 4; k++) {
      const [hx, hz] = beside(x, z, a, -15 - (k % 2) * 5, -10 + Math.floor(k / 2) * 6);
      add(shapes.dome('pointed'), mat.plain, hx, ground(hx, hz) - 0.2, hz, 4, 4.2, 4, { color: k % 2 ? '#a8935c' : '#97834f' });
    }
    stage.woodpile(...beside(x, z, a, 5, -6), a, 5);
    for (let k = 0; k < 3; k++) {
      const [tx, tz] = beside(x, z, a, -14 + k * 13, 15 + 4 * random());
      trees.push({ x: tx, z: tz, kind: k % 2 ? TREE.orchard : TREE.birch, size: 0.75 });
    }
    people.standing.push({ x: beside(x, z, a, 3, 8)[0], z: beside(x, z, a, 3, 8)[1], yaw: a });
    people.carts.push({ x: beside(x, z, a, 12, 9)[0], z: beside(x, z, a, 12, 9)[1], ry: a });
  });
  people.routes.push([place(60, 660), place(74, 760), place(140, 880)], [place(300, 300), place(360, 300), place(470, 300)]);

  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 12,
    update(dt) {
      for (const t of turning) t.m.rotation.z += dt * t.speed;
    },
  });
}
