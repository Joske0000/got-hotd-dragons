// The pale castle on its hill: a ring of white walls and slender towers, the merman's great hall under copper, and the
// long white stair that leads up to it between mermaids with bowls of burning oil.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { CLOTHS, gridOf, LIVERY, merman, seafolk, trident } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 83 } = {}) {
  const { palette: P, castle, stair } = layout;
  const stage = createStage(THREE, {
    id: 'whiteharbor-castle', terrain, quality, seed, course: 1.15, moss: 0.3,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8a69e', roof: P.roof, timber: P.timber, wood: '#8a7560', banner: P.banner },
  });
  const { kit, mat, shapes, add, beside, ground, tower, hall, slit, people, trees, pane } = stage;
  const { sea, up, east, west } = gridOf(layout);
  const marble = kit.masonry({ color: P.marble, roughness: 0.42 }, { course: 1.3, weather: 0.22 });
  const copper = kit.roofing({ color: P.copper, side: THREE.DoubleSide }, { size: 6 });
  const carved = kit.material({ color: '#f1f0ea', vertexColors: true, roughness: 0.5 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  const silver = kit.material({ color: P.silver, vertexColors: true, metalness: 0.75, roughness: 0.3 });
  const maid = seafolk(THREE, kit);
  const emblem = merman(THREE, kit);
  const fork = trident(THREE, kit);

  // ---------- The stair ----------
  {
    const { line, wide } = stair;
    const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
    const total = lengths.reduce((a, b) => a + b, 0);
    const at = (d) => {
      let i = 0;
      while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
      return [0, 1].map((k) => line[i][k] + ((line[i + 1][k] - line[i][k]) * d) / lengths[i]);
    };
    // A step wherever the street has risen by a hand and a half.
    let from = 6;
    let y = ground(...at(from));
    for (let d = 6; d < total - 3; d += 0.25) {
      const h = ground(...at(d));
      if (h - y < 0.3 && d - from < 9) continue;
      const [x, z] = at((from + d) / 2);
      add(kit.box, marble, x, y - 1, z, wide, 1.18 + (h - y), d - from + 0.05, { ry: sea });
      from = d;
      y = h;
    }
    // No statue stands where a street crosses the stair.
    const crossing = layout.streets.filter((street) => street.level).map((street) => edgeOf({ line: street.line, width: street.width }));
    for (let d = 14, k = 0; d < total - 8; d += 27, k++) for (const s of [-1, 1]) {
      const [x, z] = beside(...at(d), sea, s * (wide / 2 + 1.1), 0);
      if (crossing.some(({ edge }) => edge(x, z) > -3)) continue;
      const h = ground(x, z);
      add(kit.box, mat.dark, x, h - 1.5, z, 3, 2.3, 3, { ry: sea });
      add(kit.box, mat.trim, x, h + 0.8, z, 2.3, 1.5, 2.3, { ry: sea });
      add(kit.box, marble, x, h + 2.3, z, 2.7, 0.3, 2.7, { ry: sea });
      const size = 1.75;
      add(maid, carved, x, h + 2.6, z, size, size, size, { ry: sea });
      const [fx, fz] = beside(x, z, sea, 0, 0.52 * size);
      add(kit.cylinder, mat.embers, fx, h + 2.6 + 1.46 * size, fz, 0.86, 0.1, 0.86, { shadow: false });
      stage.flames.push([fx, h + 2.6 + 1.5 * size, fz, 0.52]);
    }
    people.routes.push(Array.from({ length: 24 }, (_, k) => beside(...at(8 + (k / 23) * (total - 14)), sea, 3, 0)), Array.from({ length: 24 }, (_, k) => beside(...at(8 + (k / 23) * (total - 14)), sea, -3.6, 0)));
  }

  const [X, Z] = castle.at;
  const Y = castle.top;
  const R = castle.radius;
  /** u to the east, n up the hill, from the middle of the castle. */
  const at = (u, n) => beside(X, Z, sea, u, -n);
  const flag = (x, y, z, a, w = 4, h = 12) => {
    stage.banner(x, y, z, a, w, h);
    const [px, pz] = beside(x, z, a, 0, 0.55);
    add(emblem, painted, px, y - h * 0.44, pz, w * 0.95, w * 0.95, 1.2, { ry: a });
  };
  const tip = (x, y, z, size = 4) => add(fork, silver, x, y - 0.6, z, size, size, size, { ry: sea });

  // ---------- Ring of walls ----------
  const ring = Array.from({ length: 14 }, (_, k) => at(Math.sin((k + 0.5) * 0.4488 + Math.PI) * R, Math.cos((k + 0.5) * 0.4488 + Math.PI) * R));
  const gate = at(0, -R + 1);
  stage.curtain(ring, { base: Y, high: 12, thick: 4.6, foot: 26, gaps: [{ at: gate, r: 15.5 }], guard: 30 });
  stage.gatehouse(...gate, sea, { y: Y, high: 22, wide: 12, deep: 12, r: 5.6, towers: 34, top: 'both', n: 8 });
  add(emblem, painted, ...[beside(...gate, sea, 0, 6.8)[0], Y + 18.6, beside(...gate, sea, 0, 6.8)[1]], 6, 6, 3, { ry: sea });
  for (const s of [-1, 1]) tip(...[beside(...gate, sea, s * 13.3, 1.4)[0], Y + 48.4, beside(...gate, sea, s * 13.3, 1.4)[1]]);
  ring.forEach(([x, z], k) => {
    if (k === 0 || k === 13) return;
    const r = 4.2 + 1.3 * dice(k, 3);
    const high = 21 + 9 * dice(k, 4);
    const top = tower(x, z, r, Y, high, { n: k % 3 ? 0 : 8, top: k % 4 === 1 ? 'both' : 'cone', cap: k % 4 === 1 ? copper : mat.roof, foot: 26, pitch: 3.1, bands: 9, batter: 1.25 });
    tip(x, top + 0.4, z, 3);
  });

  // ---------- The Merman's Court ----------
  {
    const [hx, hz] = at(0, 42);
    const [w, d, h, rise] = [58, 21, 21, 19];
    hall(hx, hz, sea, w, d, h, { y: Y, rise, cap: copper, material: marble, tall: true, bays: 9, chimneys: 0 });
    for (const [u, v] of [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]]) {
      const [x, z] = beside(hx, hz, sea, u, v);
      tip(x, tower(x, z, 2.6, Y, h + 9, { n: 8, top: 'cone', cap: copper, foot: 8, pitch: 4, bands: 7 }), z, 2.6);
    }
    // Porch with a round window over it.
    const [px, pz] = beside(hx, hz, sea, 0, d / 2 + 3);
    add(shapes.arch(0.3, 0.42, 0.74, true), marble, px, Y, pz, 14, 14, 7, { ry: sea });
    kit.gable(copper, { x: px, y: Y + 13.8, z: pz, w: 8, d: 16, rise: 9, ry: sea + Math.PI / 2, thick: 0.4 });
    add(kit.prism, marble, px, Y + 13.8, pz, 7, 8.4, 14, { ry: sea + Math.PI / 2 });
    add(emblem, painted, ...[beside(px, pz, sea, 0, 3.7)[0], Y + 16.8, beside(px, pz, sea, 0, 3.7)[1]], 5, 5, 3, { ry: sea });
    for (let k = 0; k < 7; k++) add(kit.box, mat.trim, ...[beside(px, pz, sea, 0, 3.6 + k * 0.8)[0], Y - 1, beside(px, pz, sea, 0, 3.6 + k * 0.8)[1]], 15 + k * 0.6, 2.2 - k * 0.17, 0.9, { ry: sea });
    for (const s of [-1, 1]) {
      const [x, z] = beside(px, pz, sea, s * 10.5, 4);
      stage.statue(maid, carved, x, z, sea, 2.2, { y: Y, plinth: 1.8, wide: 1 });
      stage.flames.push([...beside(x, z, sea, 0, 1.15).flatMap((v, i) => (i ? [Y + 2.5 + 3.3, v] : [v])), 0.6]);
      for (const u of [14.5, 23]) flag(...[beside(hx, hz, sea, s * u, d / 2 + 1.4)[0], Y + 19.6, beside(hx, hz, sea, s * u, d / 2 + 1.4)[1]], sea, 2.6, 9);
    }
    for (let u = -24; u <= 24; u += 8) tip(...[beside(hx, hz, sea, u, 0)[0], Y + h + rise + 0.8, beside(hx, hz, sea, u, 0)[1]], 2.2);
  }

  // ---------- Great tower and its smaller sister ----------
  {
    const [x, z] = at(-47, 34);
    const one = tower(x, z, 9.4, Y, 45, { top: 'crown', foot: 18, bands: 9, material: marble });
    const two = tower(x, z, 6.4, one, 17, { top: 'both', foot: 1, bands: 7, cap: copper, pitch: 3, material: marble, batter: 1.04 });
    tip(x, two, z, 6);
    for (const [k, a] of [sea, west, east].entries()) flag(...[beside(x, z, a, 0, 9.5)[0], Y + 38 - k, beside(x, z, a, 0, 9.5)[1]], a, 4.4, 17);
    // Turrets that hang from its shoulders.
    for (let k = 0; k < 4; k++) {
      const b = sea + 0.785 + k * 1.571;
      const [tx, tz] = beside(x, z, b, 0, 9.8);
      add(shapes.roof(8), mat.dark, tx, Y + 38, tz, 4.8, -6.4, 4.8);
      tower(tx, tz, 2.1, Y + 38, 13, { n: 8, top: 'cone', foot: 0.4, bands: 20, pitch: 3.6 });
    }
    const [sx, sz] = at(47, 30);
    tip(sx, tower(sx, sz, 6.4, Y, 39, { n: 8, top: 'both', foot: 18, bands: 8, cap: copper, pitch: 3 }), sz, 5);
    stage.bridge([...at(-39, 30)].flatMap((v, i) => (i ? [Y + 15, v] : [v])), [...at(-28, 37)].flatMap((v, i) => (i ? [Y + 15, v] : [v])), { wide: 3.2, roofed: true });
  }

  // ---------- Houses of the court ----------
  hall(...at(-54, -8), east, 30, 11, 9, { y: Y, rise: 9, bays: 5 });
  hall(...at(54, -10), west, 32, 11, 9, { y: Y, rise: 9, bays: 5 });
  hall(...at(-38, -47), east + 0.5, 22, 9, 6, { y: Y, rise: 7, bays: 4 });
  hall(...at(40, -46), west - 0.5, 22, 9, 6, { y: Y, rise: 7, bays: 4, chimneys: 3 });
  {
    // A small sept with seven sides.
    const [x, z] = at(38, 8);
    add(shapes.column(7), marble, x, Y - 1, z, 12, 10, 12);
    add(shapes.column(7), mat.trim, x, Y + 8.8, z, 12.8, 0.6, 12.8);
    add(shapes.dome('pointed'), copper, x, Y + 9.3, z, 11.6, 9, 11.6);
    tip(x, Y + 18, z, 2.4);
    for (let k = 0; k < 7; k++) slit(...[x + Math.sin(k * 0.898) * 5.42, Y + 2, z + Math.cos(k * 0.898) * 5.42], k * 0.898, 1.5, 5.4);
  }
  stage.well(...at(-22, 6), Y);
  for (const [u, n] of [[-30, -30], [32, -28], [-36, 12]]) {
    stage.barrels(...at(u, n), 6);
    stage.crates(...at(u + 4, n + 3), 6);
  }
  for (const [u, n] of [[-20, -62], [22, -62], [-26, 22], [26, 22], [0, -40]]) stage.brazier(...at(u, n), 1.5, Y);
  for (const [u, n] of [[-60, 18], [62, 14], [-62, -30], [58, -40], [20, 64], [-22, 64]]) trees.push({ x: at(u, n)[0], z: at(u, n)[1], kind: n > 60 ? TREE.pine : TREE.birch, size: 0.8 });
  for (let k = 0; k < 12; k++) people.standing.push({ x: at((k % 6) * 2 - 5, -56 + Math.floor(k / 6) * 3)[0], z: at((k % 6) * 2 - 5, -56 + Math.floor(k / 6) * 3)[1], y: Y, yaw: sea, guard: true });
  people.carts.push({ x: at(-30, -20)[0], z: at(-30, -20)[1], ry: 1 });
  people.routes.push([at(-24, -50), at(-30, -10), at(-18, 20), at(18, 20), at(30, -10), at(24, -50), at(-24, -50)], [at(0, -70), at(0, -20), at(4, 24)]);
  add(pane, mat.glass, ...[at(0, 53)[0], Y + 24, at(0, 53)[1]], 5, 9, 0.4, { ry: up, shadow: false });

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 11 });
}
