// Walls and gates of the port of the Vale, the natural arches its streets climb through, the great sept, the house of
// the rich branch of the falcon with its gardens, and the red temple among the traders from over the sea.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { fountain, softly, hedgeRow } from '../highgarden/parts.js';
import { gridOf } from '../whiteharbor/parts.js';
import { burningTower, chalkRock, CLOTHS, LIVERY, naturalArch, stoneGull } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 313 } = {}) {
  const { palette: P, walls, arches, sept, manor, temple, squares } = layout;
  const stage = createStage(THREE, {
    id: 'gulltown-city', terrain, quality, seed, course: 0.9, moss: 0.35,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8a192', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, add, beside, ground, tower, hall, slit, people, trees, pane, flames } = stage;
  const { sea, up, east, west, place } = gridOf(layout);
  const marble = kit.masonry({ color: P.marble, roughness: 0.42 }, { course: 1.3, weather: 0.2 });
  const copper = kit.roofing({ color: P.copper, side: THREE.DoubleSide }, { size: 6 });
  const carved = kit.material({ color: '#efeae0', vertexColors: true, roughness: 0.55 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const crimson = kit.clay({ color: P.red }, { weather: 0.4 });
  const water = kit.material({ color: '#4d7f8c', roughness: 0.06 });
  const spray = kit.material({ color: '#dfeef2', roughness: 0.2, transparent: true, opacity: 0.6 });
  const box = kit.material({ color: '#5f7a3c', roughness: 0.95 });
  const blazon = burningTower(THREE, kit);
  const gull = stoneGull(THREE, kit);
  const hedge = hedgeRow(THREE, kit);

  // ---------- Walls ----------
  const low = (x, z) => Math.min(...[[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([u, v]) => ground(x + u, z + v)));
  const base = (x, z) => Math.round(low(x, z) / 1.4) * 1.4;
  for (const { line, gates } of walls.lines) {
    stage.curtain(line, { base, high: walls.high, thick: walls.thick, foot: 10, guard: 52, closed: false, gaps: gates.map((g) => ({ at: g.at, r: 13.6 })) });
    for (const { at, facing_deg } of gates) {
      const a = (facing_deg * Math.PI) / 180;
      const y = ground(...at);
      stage.gatehouse(...at, a, { y, high: 19, wide: 11, deep: 11, r: 5.4, towers: 26, top: 'both', n: 8 });
      add(blazon, painted, beside(...at, a, 0, 6.2)[0], y + 12.6, beside(...at, a, 0, 6.2)[1], 5, 5, 2.4, { ry: a });
      for (const s of [-1, 1]) add(gull, carved, beside(...at, a, s * 4.6, 5.4)[0], y + 21, beside(...at, a, s * 4.6, 5.4)[1], 1.5, 1.5, 1.5, { ry: a });
    }
  }
  walls.towers.forEach(([x, z], k) => tower(x, z, 4.2 + 0.7 * dice(k, 1), low(x, z), walls.high + 5 + 5 * dice(k, 2), { top: k % 3 ? 'cone' : 'both', foot: 12, n: k % 2 ? 8 : 0, pitch: 2.7 }));

  // ---------- Arches of living rock over the streets ----------
  const chalk = chalkRock(THREE, kit, '#f3f2ec');
  arches.forEach(({ at: [x, z], facing_deg, span, ceil }, k) => {
    const a = (facing_deg * Math.PI) / 180;
    const y = ground(x, z);
    const m = kit.mesh(naturalArch(THREE, kit, { span, ceil }, k), chalk, x, y, z);
    m.rotation.y = a;
    // The street climbs under it: a short piece of the passage for every step.
    for (let v = -18; v <= 18; v += 3) {
      const [px, pz] = beside(x, z, a, 0, v);
      const floor = ground(px, pz);
      stage.passages.push({ x: px, z: pz, a, w: span / 2 - 1.2, d: 1.6, floor, ceiling: y + ceil - 1.4 });
    }
    for (const s of [-1, 1]) for (const v of [-13, 13]) {
      const [tx, tz] = beside(x, z, a, s * (span / 2 - 0.8), v);
      add(kit.box, mat.dark, tx, ground(tx, tz) - 1, tz, 1.2, 2.8, 1.2, { ry: a });
      stage.brazier(tx, tz, 0.9, ground(tx, tz) + 1.8);
    }
    // Pines hold on to its back.
    for (const [u, v, size] of [[-span * 0.62, 2, 0.42], [span * 0.68, -3, 0.5]]) {
      const [tx, tz] = beside(x, z, a, u + (u < 0 ? -9 : 9), v);
      trees.push({ x: tx, z: tz, kind: TREE.pine, size });
    }
  });

  // ---------- The great sept ----------
  {
    const { at: [X, Z], top: Y, radius: R } = sept;
    const SEVEN = (Math.PI * 2) / 7;
    const wide = (r) => (r * 2) / Math.cos(Math.PI / 7);
    const turn = { ry: east + Math.PI / 7 };
    for (let k = 0; k < 4; k++) add(shapes.column(7), k % 2 ? mat.trim : mat.paving, X, Y - 3, Z, wide(R + 5 - k), 3.4 + k * 0.45, wide(R + 5 - k), turn);
    const F = Y + 1.75;
    add(shapes.column(7), marble, X, F - 1, Z, wide(R - 2), 15, wide(R - 2), turn);
    add(shapes.column(7), mat.trim, X, F + 13.4, Z, wide(R - 1.2), 0.9, wide(R - 1.2), turn);
    add(shapes.column(7, 0.62), copper, X, F + 14.2, Z, wide(R - 1.6), 5, wide(R - 1.6), turn);
    add(shapes.column(7), marble, X, F + 15, Z, wide(R - 7), 13, wide(R - 7), turn);
    add(shapes.column(7), mat.trim, X, F + 27.6, Z, wide(R - 6.3), 0.8, wide(R - 6.3), turn);
    add(shapes.dome('pointed'), copper, X, F + 28.3, Z, wide(R - 7) * 0.96, 15, wide(R - 7) * 0.96);
    add(shapes.ribs('pointed', 14), carved, X, F + 28.3, Z, wide(R - 7) * 0.966, 15.1, wide(R - 7) * 0.966);
    add(gull, carved, X, F + 42.6, Z, 2.6, 2.6, 2.6, { ry: sea });
    for (let k = 0; k < 7; k++) {
      const a = east + k * SEVEN;
      const face = (u, v) => beside(X, Z, a, u, v);
      const r = R - 2;
      add(pane, mat.trim, face(0, r)[0], F + (k ? 2.4 : 0), face(0, r)[1], 6.6, k ? 10 : 11, 0.7, { ry: a });
      add(pane, k ? mat.glass : mat.timber, face(0, r)[0], F + (k ? 2.8 : 0), face(0, r)[1], 5.2, k ? 9 : 9, 1, { ry: a, shadow: false });
      for (const u of [-5, 5]) slit(face(u, r)[0], F + 3, face(u, r)[1], a, 1, 7);
      for (const u of [-2.2, 2.2]) add(pane, mat.glass, face(u, R - 7)[0], F + 20, face(u, R - 7)[1], 1.5, 6, 0.6, { ry: a, shadow: false });
      // Slender towers at the corners, joined to the drum by flying arches.
      const c = a + SEVEN / 2;
      const [bx, bz] = beside(X, Z, c, 0, wide(R - 2) / 2 + 0.6);
      add(shapes.column(8), marble, bx, Y - 3, bz, 3.6, 30, 3.6);
      add(shapes.column(8), mat.trim, bx, Y + 26.4, bz, 4.1, 0.6, 4.1);
      add(shapes.roof(8), copper, bx, Y + 27, bz, 4.4, 9, 4.4);
      const [fx, fz] = beside(X, Z, c, 0, wide(R - 4.4) / 2);
      add(kit.box, marble, fx, F + 17.6, fz, 1, 1.3, 6.4, { ry: c, rx: 0.42 });
    }
    for (let k = 0; k < 9; k++) people.standing.push({ x: beside(X, Z, east, (k % 3) * 2.6 - 3, R + 9 + Math.floor(k / 3) * 2)[0], z: beside(X, Z, east, (k % 3) * 2.6 - 3, R + 9 + Math.floor(k / 3) * 2)[1], y: Y, yaw: west });
    for (const u of [-8, 8]) stage.brazier(...beside(X, Z, east, u, R + 6), 1.3, Y);
  }

  // ---------- The rich house and its gardens ----------
  {
    const { at: [X, Z], top: Y } = manor;
    const at = (u, v) => beside(X, Z, sea, u, v);
    // Three wings round a court that is open to the sea, a loggia in front of each.
    hall(...at(0, -26), sea, 46, 12, 12, { y: Y, material: marble, cap: copper, rise: 7, bays: 8, foot: 5, tall: true });
    for (const s of [-1, 1]) {
      hall(...at(s * 27, -8), sea - s * (Math.PI / 2), 30, 11, 9, { y: Y, material: marble, cap: copper, rise: 6, bays: 5, foot: 5 });
      tower(...at(s * 27, -26), 5.4, Y, 24, { n: 8, a: sea, top: 'both', material: marble, cap: copper, foot: 6, pitch: 2.4 });
      for (let k = 0; k < 6; k++) {
        const [px, pz] = at(s * 18.6, -18 + k * 4.4);
        add(shapes.column(0, 0.86), carved, px, Y, pz, 0.8, 4.4, 0.8);
        if (k < 5) add(shapes.arch(0.43, 0.1, 0.82), marble, at(s * 18.6, -15.8 + k * 4.4)[0], Y + 3.9, at(s * 18.6, -15.8 + k * 4.4)[1], 4.4, 2.3, 0.6, { ry: east });
      }
      add(kit.box, copper, at(s * 20, -7)[0], Y + 6.4, at(s * 20, -7)[1], 26, 0.3, 4.2, { ry: east, rx: s * 0.22 });
    }
    // The falcon of the house over the door: here a gull will do for the city and a sky-blue cloth for the family.
    const blue = kit.material({ color: P.sky, roughness: 0.85, side: THREE.DoubleSide });
    for (const u of [-17, -6, 6, 17]) stage.banner(...[at(u, -19.6)[0], Y + 11.4, at(u, -19.6)[1]], sea, 2.4, 7.4, blue);
    const fine = { ...stage, mat: { ...mat, spray } };
    fountain(fine, water, ...[at(0, -4)[0], at(0, -4)[1]], Y, 9, gull);
    // Terraced beds, clipped hedges and rows of trees towards the sea.
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) {
      const [bx, bz] = at(s * 13, 14 + r * 15);
      for (const [u, v, w, turnBy] of [[0, -5.6, 17, 0], [0, 5.6, 17, 0], [-8.5, 0, 11, 1], [8.5, 0, 11, 1]]) {
        const [hx, hz] = beside(bx, bz, sea, u, v);
        add(hedge, box, hx, Y - 0.1, hz, w, 1.1, 1.1, { ry: sea + turnBy * 1.571 });
      }
      add(kit.box, mat.plain, bx, Y - 0.12, bz, 15, 0.35, 9, { ry: sea, color: r ? '#7d6a9a' : '#b8697a', shadow: false });
      trees.push({ x: bx, z: bz, kind: r ? TREE.cypress : TREE.orchard, size: 0.62 });
    }
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) trees.push({ x: at(s * 40, -24 + k * 11)[0], z: at(s * 40, -24 + k * 11)[1], kind: k % 2 ? TREE.cypress : TREE.maple, size: 0.6 + 0.1 * dice(k, s + 2) });
    people.routes.push([at(-4, 4), at(4, 16), at(-3, 34), at(3, 44)]);
    for (const [u, v] of [[-6, 2], [6, 0], [2, 22], [-14, -14]]) people.standing.push({ x: at(u, v)[0], z: at(u, v)[1], y: Y, yaw: sea + u });
  }

  // ---------- The red temple of the traders ----------
  {
    const { at: [X, Z], top: Y } = temple;
    const at = (u, v) => beside(X, Z, sea, u, v);
    for (let k = 0; k < 3; k++) add(kit.box, k % 2 ? crimson : mat.dark, X, Y - 2, Z, 23 - k * 2, 2.7 + k * 0.6, 23 - k * 2, { ry: sea });
    const F = Y + 1.9;
    add(kit.box, crimson, X, F, Z, 14, 10, 14, { ry: sea });
    add(kit.box, mat.dark, X, F + 9.6, Z, 15.4, 0.9, 15.4, { ry: sea });
    add(kit.box, crimson, X, F + 10.4, Z, 10, 5, 10, { ry: sea });
    add(shapes.dome('onion'), copper, X, F + 15.2, Z, 9.4, 9.6, 9.4);
    add(kit.cone, mat.metal, X, F + 24, Z, 0.5, 4.2, 0.5);
    for (const [u, v] of [[-7.6, -7.6], [7.6, -7.6], [7.6, 7.6], [-7.6, 7.6]]) {
      add(shapes.column(8, 0.8), crimson, at(u, v)[0], Y - 1, at(u, v)[1], 3, 17, 3);
      add(shapes.dome('onion'), copper, at(u, v)[0], Y + 16, at(u, v)[1], 3.2, 3.6, 3.2);
    }
    for (let k = 0; k < 4; k++) {
      const a = sea + k * 1.571;
      const f = beside(X, Z, a, 0, 7);
      add(pane, mat.dark, f[0], F, f[1], 5, 7.6, 0.6, { ry: a });
      add(pane, k ? mat.glass : mat.embers, f[0], F, f[1], 3.6, 6.4, 0.9, { ry: a, shadow: false });
    }
    // The fire before its door never goes out.
    const [fx, fz] = at(0, 15);
    add(shapes.column(8), mat.dark, fx, Y - 1, fz, 5, 2.2, 5);
    add(shapes.column(8, 1.3), mat.metal, fx, Y + 1.2, fz, 3.2, 1.4, 3.2);
    add(kit.cylinder, mat.embers, fx, Y + 2.4, fz, 3.8, 0.3, 3.8, { shadow: false });
    flames.push([fx, Y + 2.7, fz, 1.9]);
    for (let k = 0; k < 7; k++) people.standing.push({ x: fx + Math.sin(k * 0.8 + sea - 2.4) * 5.4, z: fz + Math.cos(k * 0.8 + sea - 2.4) * 5.4, y: Y, yaw: k * 0.8 + sea - 2.4 + Math.PI });
  }

  // ---------- The high square and the market ----------
  {
    const { at: [x, z], top } = squares.high;
    // A guildhall with a tall gable faces it, and a gull on a pillar stands in its middle.
    add(shapes.column(8), mat.dark, x, top - 1, z, 6, 2, 6);
    add(shapes.column(0, 0.84), marble, x, top + 1, z, 2.2, 14, 2.2);
    add(kit.box, mat.trim, x, top + 14.8, z, 2.8, 0.7, 2.8, { ry: sea });
    add(gull, carved, x, top + 15.5, z, 3.2, 3.2, 3.2, { ry: sea });
    const [mx, mz] = squares.market.at;
    stage.well(...beside(mx, mz, sea, -9, 6), squares.market.top);
  }
  for (const [u, n] of [[300, 660], [250, 676]]) people.routes.push([place(u, n), place(u + 60, n - 30), place(410, 580)]);

  return softly([box], [hedge], stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 12 }));
}
