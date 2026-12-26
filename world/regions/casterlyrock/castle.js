// What is built on the Rock and cut into it: the walled yard before the Lion's Mouth, windows, balconies and arcades in
// the cliffs, the golden gallery on its ledge, the garden on the back, the summer keep and the old ring fort on the head.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { fountain } from '../highgarden/parts.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, lion, LIVERY, rampant } from '../lannisport/parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 223 } = {}) {
  const { palette: P, yard, ledges, caves, rock } = layout;
  const stage = createStage(THREE, {
    id: 'casterlyrock-castle', terrain, quality, seed, course: 1, moss: 0.1,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#b39c76', roof: P.roof, timber: P.timber, wood: '#80633f', banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, add, beside, ground, tower, hall, slit, people, trees, pane, near } = stage;
  const gold = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.32 });
  const gilded = kit.roofing({ color: P.gilded, side: THREE.DoubleSide, metalness: 0.45, roughness: 0.45 }, { size: 6 });
  const gilt = kit.material({ color: 0xffffff, vertexColors: true, metalness: 0.7, roughness: 0.35 });
  const carved = kit.material({ color: P.trim, vertexColors: true, roughness: 0.75 });
  const marble = kit.clay({ color: P.marble, roughness: 0.55 }, { size: 9, weather: 0.5 });
  const water = kit.material({ color: '#3f8f92', roughness: 0.06 });
  const hedge = hedgeMaterial(kit);
  mat.spray ??= kit.material({ color: '#dcecee', transparent: true, opacity: 0.6, roughness: 0.2 });
  const sitting = lion(THREE, kit);
  const lying = lion(THREE, kit, 'lie');
  const emblem = rampant(THREE, kit);
  const flag = (x, y, z, a, w = 4, h = 13) => {
    stage.banner(x, y, z, a, w, h);
    const [px, pz] = beside(x, z, a, 0, 0.6);
    add(emblem, gilt, px, y - h * 0.42, pz, w * 0.95, w * 0.95, 1.2, { ry: a });
  };

  // ---------- The yard before the Lion's Mouth ----------
  {
    const { outline, top: Y, gate } = yard;
    const side = [88, 600];
    stage.curtain([...outline.slice(0, 5), [70, 540]], { base: Y, high: 15, thick: 6, foot: 24, closed: false, guard: 26, gaps: [{ at: gate, r: 17 }, { at: [69, 594], r: 10 }] });
    stage.gatehouse(gate[0], gate[1], 0, { y: Y, high: 26, wide: 15, deep: 15, r: 8, towers: 38, top: 'both', n: 8 });
    add(emblem, gilt, gate[0], Y + 21.5, gate[1] + 8.4, 7, 7, 3);
    stage.gatehouse(69, 594, Math.atan2(side[0] - 0, side[1] - 640) , { y: Y + 2, high: 19, wide: 11, deep: 9, r: 4.4, towers: 25, top: 'both', n: 8, flags: false });
    for (const [x, z, r] of [[-122, 642, 7.5], [-86, 672, 6.5], [66, 640, 6.5], [-128, 536, 8], [72, 534, 7]]) tower(x, z, r, Y, 29, { n: 8, top: 'both', foot: 24, bands: 9 });
    for (const s of [-1, 1]) {
      // Two lions as high as a house keep watch.
      const [x, z] = [caves[0].at[0] + s * 50, 545];
      add(kit.box, mat.dark, x, Y - 1, z, 25, 5, 27);
      add(kit.box, mat.trim, x, Y + 4, z, 23.4, 1.2, 25.4);
      add(sitting, carved, x, Y + 5.2, z, 13, 13, 13, { ry: -s * 0.12 });
      for (let k = 0; k < 9; k++) people.standing.push({ x: caves[0].at[0] + s * (12 + (k % 3) * 2.4), z: 566 + Math.floor(k / 3) * 3, y: Y, yaw: 0, guard: true });
      for (const z2 of [576, 616, 648]) stage.brazier(caves[0].at[0] + s * 26, z2, 1.9, Y);
    }
    // A paved way from the gate to the mouth.
    for (let z = 538; z < 660; z += 6) {
      add(kit.box, mat.paving, caves[0].at[0], Y - 1.8, z + 3, 19, 2, 6.05);
      for (const s of [-1, 1]) add(kit.box, mat.trim, caves[0].at[0] + s * 9.9, Y - 1.8, z + 3, 0.9, 2.1, 6.05);
    }
    for (const u of [-34, 34]) for (let z = 556; z < 640; z += 6) add(kit.box, mat.paving, caves[0].at[0] + u, Y - 1.8, z + 3, 7, 1.95, 6.05);
    hall(-96, 606, Math.PI / 2, 56, 13, 8, { y: Y, rise: 8, bays: 8, foot: 20 });
    hall(54, 556, -Math.PI / 2, 24, 11, 7, { y: Y, rise: 7, bays: 4, foot: 20 });
    stage.well(-66, 618, Y);
    for (const [x, z] of [[-74, 580], [30, 600], [-60, 652], [18, 650]]) {
      stage.barrels(x, z, 7);
      stage.crates(x + 5, z + 3, 7);
    }
    people.carts.push({ x: -58, z: 596, ry: 0.6 }, { x: 22, z: 612, ry: 2.4 });
    people.routes.push([[-36, 700], [-34, 640], [-34, 560]], [[-24, 700], [-22, 640], [-20, 560]], [[-70, 640], [-62, 590], [30, 586], [44, 606]]);
  }

  // The head of a lion looks out of the rock over the mouth.
  {
    const { at: [mx, mz], floor, high } = caves[0];
    const y = floor + high + 13;
    let z = mz + 6;
    while (z > mz - 80 && ground(mx, z) < y + 9) z -= 0.5;
    add(shapes.column(0), mat.dark, mx, y + 9, z + 1.5, 31, 7, 31, { rx: Math.PI / 2 });
    add(shapes.column(0), gold, mx, y + 9, z + 5, 27.5, 4, 27.5, { rx: Math.PI / 2 });
    add(shapes.column(0), mat.banner, mx, y + 9, z + 6, 25, 3.4, 25, { rx: Math.PI / 2 });
    add(emblem, gilt, mx, y + 7.8, z + 9.8, 22, 22, 7);
    for (const s of [-1, 1]) flag(mx + s * 25, y + 20, z + 5, 0, 7.5, 34);
  }

  // ---------- Windows and balconies in the cliffs ----------
  {
    const inWay = (x, y, z) =>
      caves.some(({ at, wide, high, floor }) => Math.hypot(x - at[0], z - at[1]) < wide * 0.85 && y < floor + high + 34) ||
      [ledges.gallery, ledges.terrace, ledges.west].some(({ at, size, top }) => Math.abs(x - at[0]) < size[0] / 2 + 14 && Math.abs(z - at[1]) < size[1] / 2 + 12 && y > top - 5 && y < top + 32);
    const spots = [];
    for (let i = 1; i < rock.spine.length - 1; i++) {
      const [[ax, az], [bx, bz]] = [rock.spine[i - 1], rock.spine[i]];
      const long = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < long; d += 9.5) for (const s of [-1, 1]) spots.push([ax + ((bx - ax) * d) / long, az + ((bz - az) * d) / long, s * (Math.PI / 2) + Math.atan2(bx - ax, bz - az)]);
    }
    for (let k = 0; k <= 30; k++) spots.push([rock.spine[0][0], rock.spine[0][1], (k / 30 - 0.5) * Math.PI]);
    spots.forEach(([cx, cz, a], n) => {
      const [sin, cos] = [Math.sin(a), Math.cos(a)];
      let d = 225;
      for (let y = 26 + 4 * dice(n, 1); y < 285; y += 8.6) {
        while (d > 4 && ground(cx + sin * d, cz + cos * d) < y) d -= 1;
        if (d <= 4) break;
        const [x, z] = [cx + sin * d, cz + cos * d];
        const steep = (ground(x - sin * 4, z - cos * 4) - ground(x + sin * 2, z + cos * 2)) / 6;
        // In bands, as the halls behind them lie, and only where the face is a wall.
        const band = Math.sin(y * 0.11 + n * 0.05) + Math.sin(n * 0.21 + y * 0.03);
        if (steep < 1.7 || band < -0.35 || dice(n, Math.round(y)) < 0.36 || inWay(x, y, z)) continue;
        // Straight to the face: where the ground falls fastest.
        const face = Math.atan2(ground(x - 3, z) - ground(x + 3, z), ground(x, z - 3) - ground(x, z + 3));
        if (Math.abs(Math.atan2(Math.sin(face - a), Math.cos(face - a))) > 1.1) continue;
        const kind = dice(n, Math.round(y), 2);
        const at = (u, v) => beside(x, z, face, u, v);
        const put = (geometry, m, u, h, v, sx, sy, sz, extra = {}) => add(geometry, m, at(u, v)[0], y + h, at(u, v)[1], sx, sy, sz, { ry: face, ...extra });
        if (kind < 0.13) {
          // An arcade with a floor of its own.
          put(kit.box, mat.trim, 0, -1, 0.2, 13.4, 1, 6);
          put(shapes.roof(4), mat.dark, 0, -1, 0.4, 13, -5, 6.6, { ry: face + Math.PI / 4 });
          put(kit.box, mat.dark, 0, 0, -1.2, 12.6, 5.6, 2.6, { color: '#000000' });
          for (let k = 0; k < 4; k++) put(shapes.arch(0.36, 0.5, 0.86), mat.stone, (k - 1.5) * 3.1, 0, 1.6, 3.15, 5.4, 0.8);
          put(kit.box, mat.trim, 0, 5.3, 0.6, 13.4, 0.8, 3.6);
          put(kit.box, mat.stone, 0, 0, 2.6, 13, 1.1, 0.4);
          for (let k = 0; k < 4; k++) put(pane, mat.glass, (k - 1.5) * 3.1, 0.6, 0.16, 1.7, 3.8, 0.3, { shadow: false });
        } else if (kind < 0.3) {
          // A window with a balcony on corbels.
          put(kit.box, mat.trim, 0, -0.6, 1.5, 5, 0.6, 3.4);
          for (const u of [-1.6, 1.6]) put(kit.box, mat.dark, u, -2.3, 0.9, 0.7, 1.8, 2.2);
          for (const [u, v, w, l] of [[0, 3, 5, 0.3], [-2.35, 1.6, 0.3, 3], [2.35, 1.6, 0.3, 3]]) put(kit.box, mat.stone, u, 0, v, w, 1.1, l);
          put(pane, mat.trim, 0, 0, 0.3, 3, 4.8, 0.7);
          put(pane, mat.glass, 0, 0, 0.55, 2.2, 4.2, 0.6, { shadow: false });
          if (kind < 0.17) flag(...[at(0, 3.2)[0], y + 0.4, at(0, 3.2)[1]], face, 2.4, 7);
        } else {
          const two = kind > 0.72;
          for (const u of two ? [-1.5, 1.5] : [0]) {
            put(pane, mat.trim, u, -0.3, 0.1, 2, 4.1, 1.2);
            put(pane, mat.glass, u, 0, 0.2, 1.35, 3.4, 1.2, { shadow: false });
          }
          put(kit.box, mat.trim, 0, -0.7, 0.5, two ? 5.6 : 2.8, 0.4, 1.2);
        }
      }
    });
  }

  // ---------- The golden gallery ----------
  {
    const { at: [x, z], top: Y } = ledges.gallery;
    const east = Math.PI / 2;
    hall(x - 13, z - 4, east, 104, 22, 21, { y: Y, rise: 13, cap: gilded, material: marble, tall: true, bays: 15, chimneys: 0, foot: 10 });
    for (let k = 0; k < 16; k++) add(kit.box, gold, x - 1.4, Y, z - 4 + (k - 7.5) * 6.93, 0.9, 19, 0.9);
    for (const v of [-57, 49]) {
      const top = tower(x - 13, z + v, 8, Y, 36, { n: 8, top: 'both', cap: gilded, foot: 14, bands: 9, pitch: 2.4 });
      add(emblem, gilt, x - 13, top + 1.8, z + v, 4, 4, 2, { ry: east });
      flag(x - 13 + 8.3, Y + 30, z + v, east, 4.4, 17);
    }
    // Terrace with a parapet and lions that look over the land.
    // The road from the yard comes up at one end and leaves at the other.
    for (let k = 3; k < 21; k++) add(kit.box, mat.trim, x + 29.4, Y - 1.5, z - 70 + k * 6, 1, 2.8, 5.2);
    for (let k = 1; k < 5; k++) {
      add(kit.box, mat.dark, x + 26, Y - 1, z - 62 + k * 24, 4.4, 3, 8);
      add(lying, carved, x + 26, Y + 2, z - 62 + k * 24, 2.3, 2.3, 2.3, { ry: east });
      stage.brazier(x + 20, z - 50 + k * 24, 1.4, Y);
      people.standing.push({ x: x + 22, z: z - 56 + k * 24, y: Y, yaw: east, guard: true });
    }
    people.routes.push([[x + 14, z - 66], [x + 13, z + 66]]);
  }
  {
    // A smaller hall and a tower under the chin of the head.
    const { at: [x, z], top: Y } = ledges.terrace;
    hall(x - 6, z + 4, Math.PI / 2, 66, 14, 14, { y: Y, rise: 10, tall: true, bays: 9, foot: 12 });
    tower(x - 6, z - 44, 8.5, Y, 48, { top: 'both', foot: 16, bands: 10, pitch: 2.2 });
    tower(x - 5, z + 50, 6, Y, 27, { n: 8, top: 'both', foot: 16, pitch: 2.2 });
    flag(x + 1.6, Y + 40, z - 44, Math.PI / 2, 4.6, 18);
    for (let k = 0; k < 20; k++) add(kit.box, mat.trim, x + 20.6, Y - 1.5, z - 58 + k * 6, 0.9, 2.7, 5.2);
    // The loggia of the west, from which the lords watch the sun go down.
    const { at: [wx, wz], top: W } = ledges.west;
    const west = -Math.PI / 2;
    hall(wx + 8, wz, west, 88, 15, 16, { y: W, rise: 9, tall: true, bays: 12, chimneys: 3, foot: 14 });
    for (let k = 0; k < 14; k++) add(shapes.arch(0.38, 0.5, 0.88), mat.trim, wx - 5, W, wz + (k - 6.5) * 6.4, 6.45, 10, 1.4, { ry: west });
    add(kit.box, mat.roof, wx - 2.4, W + 10, wz, 7, 0.5, 91);
    for (const v of [-56, 56]) tower(wx + 6, wz + v, 7.5, W, 40, { n: v > 0 ? 8 : 0, top: 'both', foot: 20, bands: 9, pitch: 2.4 });
    for (let k = 0; k < 24; k++) add(kit.box, mat.trim, wx - 20.4, W - 1.5, wz - 69 + k * 6, 0.9, 2.7, 5.2);
    for (let k = 0; k < 5; k++) stage.brazier(wx - 14, wz - 44 + k * 22, 1.3, W);
  }

  // ---------- The summer keep ----------
  {
    const { at: [x, z], top: Y, radius: R } = ledges.keep;
    const ring = Array.from({ length: 12 }, (_, k) => [x + Math.sin(k * 0.5236 + 0.26) * (R - 7), z + Math.cos(k * 0.5236 + 0.26) * (R - 7)]);
    const doors = [[-0.0, 1], [Math.sin(-2.5), Math.cos(-2.5)]].map(([s, c]) => [x + s * (R - 9), z + c * (R - 9), Math.atan2(s, c)]);
    stage.curtain(ring, { base: Y, high: 12, thick: 4.6, foot: 20, guard: 26, gaps: doors.map(([dx, dz]) => ({ at: [dx, dz], r: 12.5 })) });
    for (const [dx, dz, a] of doors) stage.gatehouse(dx, dz, a, { y: Y, high: 20, wide: 11.5, deep: 10, r: 4.8, towers: 29, top: 'both', n: 8 });
    ring.forEach(([tx, tz], k) => {
      if (doors.every(([dx, dz]) => Math.hypot(tx - dx, tz - dz) > 19)) tower(tx, tz, 5, Y, 21 + 5 * dice(k, 7), { n: k % 2 ? 8 : 0, top: 'both', foot: 20, pitch: 2.3 });
    });
    const [kx, kz] = [x + 17, z - 3];
    const one = tower(kx, kz, 15, Y, 50, { n: 4, top: 'crown', foot: 10, bands: 10, material: marble });
    for (const [s, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const t = tower(kx + s * 15, kz + c * 15, 4.4, Y, 60, { n: 8, top: 'both', foot: 10, bands: 10, cap: gilded, pitch: 3 });
      add(shapes.dome('onion'), gold, kx + s * 15, t + 0.6, kz + c * 15, 1.6, 1.6, 1.6);
    }
    const two = tower(kx, kz, 8, one, 17, { n: 8, top: 'both', foot: 1, cap: gilded, pitch: 2.3, material: marble, batter: 1.05 });
    add(emblem, gilt, kx, two + 4, kz, 9, 9, 5, { ry: Math.PI / 2 });
    for (let k = 0; k < 4; k++) flag(...[beside(kx, kz, k * 1.571, 0, 15.3)[0], Y + 43, beside(kx, kz, k * 1.571, 0, 15.3)[1]], k * 1.571, 6, 24);
    hall(x - 40, z + 8, Math.PI / 2, 34, 11, 10, { y: Y, rise: 9, bays: 7 });
    hall(x + 20, z - 38, 0, 24, 10, 8, { y: Y, rise: 8, bays: 4 });
    stage.well(x - 12, z + 30, Y);
    for (const [u, v] of [[-14, 40], [16, 38], [-16, -32], [36, 24]]) stage.brazier(x + u, z + v, 1.5, Y);
    for (const [u, v] of [[-22, 30], [36, 10], [-24, -34]]) stage.barrels(x + u, z + v, 6);
    people.routes.push([[x, z + 58], [x - 6, z + 30], [x - 18, z - 10], [x - 30, z - 40]]);
    for (let k = 0; k < 8; k++) people.standing.push({ x: x - 10 + (k % 4) * 3, z: z + 26 + Math.floor(k / 4) * 3, y: Y, yaw: 0, guard: true });
  }

  // ---------- The old ring fort with the beacon ----------
  {
    const { at: [x, z], top: Y, radius: R } = ledges.crown;
    const ring = Array.from({ length: 9 }, (_, k) => [x + Math.sin(k * 0.698 + 0.35) * (R - 5), z + Math.cos(k * 0.698 + 0.35) * (R - 5)]);
    const gate = [x, z - R + 7];
    stage.curtain(ring, { base: Y, high: 9, thick: 6, foot: 22, material: mat.dark, guard: 22, gaps: [{ at: gate, r: 12.5 }] });
    stage.gatehouse(...gate, Math.PI, { y: Y, high: 19, wide: 11, deep: 9, r: 4.6, towers: 23 });
    ring.forEach(([tx, tz], k) => (k === 4 || k === 3 ? null : tower(tx, tz, 4.8, Y, 15 + 4 * dice(k, 9), { foot: 22, material: mat.dark })));
    const one = tower(x, z + 6, 10, Y, 42, { top: 'crown', foot: 8, bands: 8 });
    const two = tower(x, z + 6, 6.6, one, 15, { top: 'crown', foot: 1, bands: 7, batter: 1.05, material: marble });
    // A lion of gold turns its face to the south, behind it burns the beacon.
    add(shapes.column(8), mat.trim, x, two, z + 6, 7.6, 2, 7.6);
    add(sitting, gilt, x, two + 2, z + 9, 5, 5, 5, { color: P.gold });
    add(shapes.column(8, 1.4), mat.metal, x, two + 2, z + 3, 3.4, 3.4, 3.4);
    add(kit.cylinder, mat.embers, x, two + 5.2, z + 3, 4.2, 0.2, 4.2, { shadow: false });
    stage.flames.push([x, two + 5.6, z + 3, 2.3]);
    for (const s of [-1, 1]) flag(x + s * 5, one - 3, z + 6 + 9.4, 0, 5, 26);
    hall(x - 24, z - 6, Math.PI / 2, 24, 9, 6, { y: Y, rise: 7, bays: 4 });
    stage.brazier(x + 14, z - 18, 1.5, Y);
  }

  // ---------- The garden on the back of the lion ----------
  {
    const { at: [x, z], size: [w, d], top: Y } = ledges.garden;
    fountain(stage, water, x + 34, z, Y, 13);
    add(sitting, gilt, x + 34, Y + 6.6, z, 1.7, 1.7, 1.7, { color: P.gold });
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
      const v = (k - 4) * 18;
      trees.push({ x: x + s * (w / 2 - 6), z: z + v, kind: TREE.cypress, size: 0.75 + 0.2 * dice(k, s) });
      if (k % 2) stage.statue(k % 4 === 1 ? lying : sitting, carved, x + s * (w / 2 - 14), z + v, -s * 1.571, 1.6, { y: Y, plinth: 1.4, wide: k % 4 === 1 ? 2 : 1.4 });
      else add(kit.box, hedge, x + s * (w / 2 - 14), Y - 0.3, z + v, 2, 1.5, 11, { color: '#5b7d3a' });
      near.add(x + s * (w / 2 - 17), Y, z + v, (put, r) => {
        for (let i = 0; i < 50; i++) {
          const [px, pz] = [x + s * (w / 2 - 17) + r.range(-1.6, 1.6), z + v + r.range(-8, 8)];
          put('cone', { x: px, y: ground(px, pz), z: pz, sx: 0.3, sy: r.range(0.4, 0.9), sz: 0.3, color: r.pick(['#c0282a', '#e2b23c', '#d8452e', '#5f8a3f', '#6d9a4c']) });
        }
      });
    }
    // A round temple of columns at the edge.
    const [tx, tz] = [x - 34, z + 58];
    add(shapes.column(0), marble, tx, Y - 1, tz, 17, 2, 17);
    for (let k = 0; k < 9; k++) add(shapes.column(0, 0.86), marble, tx + Math.sin(k * 0.698) * 6.6, Y + 1, tz + Math.cos(k * 0.698) * 6.6, 1.2, 7.4, 1.2);
    add(shapes.hoop(0), mat.trim, tx, Y + 8.4, tz, 15.4, 1.4, 15.4);
    add(shapes.dome('round'), gilded, tx, Y + 9.8, tz, 14.6, 7, 14.6);
    stage.statue(shapes.figure('sword'), carved, tx, tz, 0, 1.6, { y: Y + 1, plinth: 0.8, wide: 1 });
    people.routes.push(Array.from({ length: 13 }, (_, k) => [x + 34 + Math.sin(k * 0.5236) * 13, z + Math.cos(k * 0.5236) * 13]));
    for (let k = 0; k < 7; k++) people.standing.push({ x: x + 20 + 3 * dice(k, 1), z: z - 30 + k * 9, y: Y, yaw: dice(k, 2) * 6 });
  }

  // Parapets where the roads run along the drop, but none across the road where it turns.
  const onWay = (line, own, x, z) => line.slice(1).some(([bx, bz], k) => {
    const [ax, az] = line[k];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return k !== own - 1 && Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 5.5;
  });
  for (const line of layout.roads) for (let i = 1; i < line.length; i++) {
    const [[ax, az, ah], [bx, bz, bh]] = [line[i - 1], line[i]];
    const long = Math.hypot(bx - ax, bz - az);
    const a = -Math.atan2(bz - az, bx - ax);
    for (let d = 3; d < long; d += 6) for (const s of [-1, 1]) {
      const t = d / long;
      const [x, z] = beside(ax + (bx - ax) * t, az + (bz - az) * t, a, 0, s * 5);
      const [ox, oz] = beside(x, z, a, 0, s * 8);
      const y = ah + (bh - ah) * t;
      if (ground(ox, oz) > y - 6 || onWay(line, i, x, z) || Math.hypot(x - 69, z - 594) < 36) continue;
      add(kit.box, mat.dark, x, y - 9, z, 6.1, 9.4, 1.6, { ry: a, rz: Math.atan((bh - ah) / long) });
      add(kit.box, mat.stone, x, y + 0.3, z, 6.1, 1.1, 0.9, { ry: a, rz: Math.atan((bh - ah) / long) });
    }
  }

  const birds = [ravens(THREE, kit, [-60, 300, 300], 60, 190, '#e6e6e0'), ravens(THREE, kit, [-260, 90, -60], 70, 120, '#e6e6e0')];
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 10,
    update(dt, camera, time) {
      for (const fly of birds) fly(time);
    },
  });
}
