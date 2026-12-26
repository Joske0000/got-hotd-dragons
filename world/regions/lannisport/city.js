// Walls and gates of Lannisport, its four squares, the palace on the middle hill, the great sept, the gilded tower of
// the goldsmiths, the towers of the old families, the tourney field and the farms around.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { fountain, tent } from '../highgarden/parts.js';
import { gridOf } from '../whiteharbor/parts.js';
import { CLOTHS, lion, LIVERY, rampant } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 241 } = {}) {
  const { palette: P, walls, palace, sept, squares, towers, field, farms } = layout;
  const stage = createStage(THREE, {
    id: 'lannisport-city', terrain, quality, seed, course: 0.9, moss: 0.1,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#b39a74', roof: P.roof, timber: P.timber, wood: '#8a6a45', banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, random, add, beside, ground, tower, hall, people, trees, pane } = stage;
  const { sea, place } = gridOf(layout);
  const gold = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.3 });
  const gilt = kit.material({ color: 0xffffff, vertexColors: true, metalness: 0.7, roughness: 0.35 });
  const carved = kit.material({ color: P.trim, vertexColors: true, roughness: 0.75 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const marble = kit.clay({ color: P.marble, roughness: 0.5 }, { size: 10, weather: 0.4 });
  const ochre = kit.clay({ color: '#e6bd80' }, { size: 9, weather: 0.6 });
  const green = kit.clay({ color: '#6d8a76', roughness: 0.5 }, { size: 9, weather: 0.3 });
  const tiles = kit.roofing({ color: P.roof, side: THREE.DoubleSide }, { size: 5 });
  const gilded = kit.roofing({ color: P.gilded, side: THREE.DoubleSide, metalness: 0.45, roughness: 0.45 }, { size: 6 });
  const water = kit.material({ color: '#3f8f92', roughness: 0.06 });
  const hedge = hedgeMaterial(kit);
  mat.spray = kit.material({ color: '#e6f4f5', roughness: 0.2 });
  const sitting = lion(THREE, kit);
  const lying = lion(THREE, kit, 'lie');
  const emblem = rampant(THREE, kit);
  const flag = (x, y, z, a, w = 3, h = 10) => {
    stage.banner(x, y, z, a, w, h);
    const [px, pz] = beside(x, z, a, 0, 0.5);
    add(emblem, gilt, px, y - h * 0.42, pz, w * 0.95, w * 0.95, 1, { ry: a });
  };
  const low = (x, z, r = 4) => Math.min(...[[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => ground(x + u, z + v)));

  // ---------- Walls: round towers, square gatehouses, lions beside every gate ----------
  const every = walls.lines.flatMap((w) => w.gates);
  for (const { line, gates } of walls.lines) {
    stage.curtain(line, { base: (x, z) => Math.round(low(x, z) / 1.4) * 1.4, high: walls.high, thick: walls.thick, foot: 10, guard: 40, closed: false, gaps: gates.map((g) => ({ at: g.at, r: 15.5 })) });
    for (const { at, facing_deg } of gates) {
      const a = (facing_deg * Math.PI) / 180;
      const y = ground(...at);
      stage.gatehouse(...at, a, { y, high: 23, wide: 13, deep: 12, r: 6, towers: 32, top: 'both', n: 4 });
      const [ex, ez] = beside(...at, a, 0, 6.9);
      add(shapes.column(0), mat.banner, ex, y + 19, ez, 5.6, 0.8, 5.6, { ry: a, rx: Math.PI / 2 });
      add(emblem, gilt, ex + Math.sin(a) * 0.9, y + 18.8, ez + Math.cos(a) * 0.9, 4.8, 4.8, 2.6, { ry: a });
      for (const s of [-1, 1]) {
        const [x, z] = beside(...at, a, s * 13.6, 12.5);
        const foot = low(x, z, 2);
        add(kit.box, mat.dark, x, foot - 2, z, 6, 5.4, 8, { ry: a });
        add(kit.box, mat.trim, x, foot + 3.4, z, 6.4, 0.5, 8.4, { ry: a });
        add(sitting, carved, x, foot + 3.9, z, 3.6, 3.6, 3.6, { ry: a - s * 0.15 });
      }
    }
    let left = 30;
    line.slice(1).forEach((q, i) => {
      const p = line[i];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < long; left += 58) {
        const [x, z] = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long];
        if (every.some((g) => Math.hypot(g.at[0] - x, g.at[1] - z) < 32)) continue;
        const k = Math.round(x + z);
        tower(x, z, 5.2, low(x, z), walls.high + 7 + 3 * dice(k), { top: k % 3 ? 'both' : 'crown', foot: 9, pitch: 1.5 });
      }
      left -= long;
    });
  }
  for (const corner of [walls.lines[0].line[0], walls.lines[0].line.at(-1)]) tower(...corner, 8.5, low(...corner), 27, { top: 'both', foot: 14, pitch: 1.4 });

  // ---------- The palace on the middle hill ----------
  {
    const { at: [X, Z], top: Y, radius: R, steps } = palace;
    const at = (u, v) => beside(X, Z, sea, u, v); // v towards the sea
    const put = (geometry, m, u, h, v, sx, sy, sz, extra = {}) => add(geometry, m, at(u, v)[0], Y + h, at(u, v)[1], sx, sy, sz, { ry: sea, ...extra });
    // Terrace wall with a parapet.
    const N = 28;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * 6.283;
      const [x, z] = beside(X, Z, a, 0, R - 1);
      if (Math.abs(Math.atan2(Math.sin(a - sea), Math.cos(a - sea))) < 0.17) continue;
      add(kit.box, mat.stone, x, Y - 9, z, (R * 6.283) / N + 0.6, 10.2, 2.6, { ry: a });
      add(kit.box, mat.trim, x, Y + 1.1, z, (R * 6.283) / N + 0.6, 0.4, 3, { ry: a });
      if (k % 4 === 2) add(sitting, carved, x, Y + 1.5, z, 1.7, 1.7, 1.7, { ry: a });
    }
    // The great stair from the square, lions at its foot and head.
    const [[ax, az, ah], [bx, bz, bh]] = steps;
    const long = Math.hypot(bx - ax, bz - az);
    const NS = 46;
    for (let k = 0; k < NS; k++) {
      const t = (k + 0.5) / NS;
      const y = ah + (bh - ah) * ((k + 1) / NS);
      add(kit.box, marble, ax + (bx - ax) * t, y - 3, az + (bz - az) * t, 15, 3.1, long / NS + 0.08, { ry: sea });
      for (const s of [-1, 1]) {
        const [x, z] = beside(ax + (bx - ax) * t, az + (bz - az) * t, sea, s * 8.6, 0);
        add(kit.box, mat.trim, x, y - 5, z, 2, 6.4, long / NS + 0.08, { ry: sea });
      }
    }
    for (const [x, z, y, s] of [[ax, az, ah, 2.8], [bx, bz, bh, 2.8]]) for (const d of [-1, 1]) {
      const [px, pz] = beside(x, z, sea, d * 11.5, 0);
      add(kit.box, mat.dark, px, y - 3, pz, 4.6, 5.6, 6.4, { ry: sea });
      add(sitting, gilt, px, y + 2.6, pz, s, s, s, { ry: sea, color: P.gold });
    }
    // Four wings round a court, three floors, arcades below and a flat eaves of tiles.
    const [W, D, H] = [74, 62, 22];
    const wing = (u, v, w, d, face) => {
      const [x, z] = at(u, v);
      const a = sea + face;
      const p = (geometry, m, i, h, j, sx, sy, sz, extra = {}) => add(geometry, m, beside(x, z, a, i, j)[0], Y + h, beside(x, z, a, i, j)[1], sx, sy, sz, { ry: a, ...extra });
      p(kit.box, mat.stone, 0, -4, 0, w, 11.6, d);
      p(kit.box, ochre, 0, 7.6, 0, w, H - 7.6, d);
      for (const h of [7.4, 14.6, H - 0.4]) p(kit.box, mat.trim, 0, h, 0, w + 0.7, 0.6, d + 0.7);
      kit.gable(tiles, { x, y: Y + H, z, w: w + 2.4, d: d + 2.6, rise: d * 0.26, ry: a, thick: 0.3 });
      add(kit.prism, ochre, x, Y + H, z, w, d * 0.24, d, { ry: a });
      const n = Math.round(w / 4.6);
      for (let k = 0; k < n; k++) {
        const i = ((k + 0.5) / n - 0.5) * w;
        const gate = Math.abs(i) < 6.4 && (face === 0 || face === Math.PI);
        for (const s of [-1, 1]) {
          if (!gate) {
            p(pane, mat.trim, i, 0.6, (s * d) / 2, 2.6, 5, 0.5);
            p(pane, mat.glass, i, 0.9, (s * d) / 2, 1.9, 4.4, 0.8, { shadow: false });
          }
          for (const h of [8.8, 16]) {
            p(pane, mat.trim, i, h - 0.3, (s * d) / 2, 2.5, 4.9, 0.5);
            for (const o of [-0.5, 0.5]) p(pane, mat.glass, i + o, h, (s * d) / 2, 0.85, 4, 0.8, { shadow: false });
          }
        }
      }
    };
    const T = 13;
    wing(0, D / 2 - T / 2, W, T, 0);
    wing(0, -D / 2 + T / 2, W, T, Math.PI);
    wing(-W / 2 + T / 2, 0, D - 2 * T, T, Math.PI / 2);
    wing(W / 2 - T / 2, 0, D - 2 * T, T, -Math.PI / 2);
    // Portal, balcony and arms.
    put(shapes.arch(0.3, 0.5, 0.82), marble, 0, 0, D / 2 + 0.8, 13, 13, 3);
    put(pane, mat.timber, 0, 0, D / 2, 8, 9.6, 1);
    put(kit.box, marble, 0, 13, D / 2 + 1.8, 16, 0.8, 5);
    for (let k = 0; k < 11; k++) put(shapes.column(0), mat.trim, -7.5 + k * 1.5, 13.8, D / 2 + 4, 0.4, 1.2, 0.4);
    put(kit.box, mat.trim, 0, 15, D / 2 + 4, 16, 0.3, 0.6);
    put(emblem, gilt, 0, H + 3, D / 2 + 1.4, 6, 6, 3);
    for (const u of [-28, -17, 17, 28]) flag(at(u, D / 2 + 1)[0], Y + H - 1, at(u, D / 2 + 1)[1], sea, 3.2, 12);
    // Arcades round the court.
    for (const [face, w, off] of [[0, W - 2 * T, -(D / 2 - T) + 2.4], [Math.PI, W - 2 * T, -(D / 2 - T) + 2.4], [Math.PI / 2, D - 2 * T, -(W / 2 - T) + 2.4], [-Math.PI / 2, D - 2 * T, -(W / 2 - T) + 2.4]]) {
      const n = Math.round(w / 4);
      for (let k = 0; k < n; k++) {
        const [x, z] = beside(X, Z, sea + face, ((k + 0.5) / n - 0.5) * w, off + 1.4);
        add(shapes.arch(0.36, 0.5, 0.86), marble, x, Y, z, w / n + 0.03, 6.4, 0.9, { ry: sea + face });
      }
    }
    fountain(stage, water, X, Z, Y, 9);
    add(sitting, gilt, X, Y + 4.6, Z, 1.2, 1.2, 1.2, { ry: sea, color: P.gold });
    // Square towers at the corners, and the drum with the golden dome over the wing at the back.
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      const [x, z] = at((u * W) / 2, (v * D) / 2);
      tower(x, z, 6, Y, v > 0 ? 34 : 29, { n: 4, a: sea, top: 'both', foot: 10, bands: 7, cap: tiles, pitch: 1.1 });
    }
    {
      const [x, z] = at(0, -D / 2 - 6);
      add(kit.box, ochre, x, Y - 6, z, 34, 34, 26, { ry: sea });
      add(kit.box, mat.trim, x, Y + 27.6, z, 35.4, 1, 27.4, { ry: sea });
      add(shapes.column(8), marble, x, Y + 28, z, 25, 11, 25, { ry: sea });
      for (let k = 0; k < 8; k++) {
        const a = sea + (k * Math.PI) / 4;
        add(pane, mat.glass, ...[beside(x, z, a, 0, 12.4)[0], Y + 30, beside(x, z, a, 0, 12.4)[1]], 2.8, 6.4, 0.8, { ry: a, shadow: false });
      }
      add(shapes.hoop(8), mat.trim, x, Y + 38.6, z, 27, 1.1, 27);
      add(shapes.dome('round'), gilded, x, Y + 39.4, z, 24, 15, 24);
      add(shapes.ribs('round', 8), gold, x, Y + 39.4, z, 24.2, 15.1, 24.2);
      add(shapes.column(8), marble, x, Y + 53.6, z, 4.6, 4.4, 4.6);
      add(shapes.dome('pointed'), gold, x, Y + 58, z, 5, 5, 5);
      add(kit.cone, gold, x, Y + 62.6, z, 0.8, 5, 0.8);
    }
    // Gardens on the terrace.
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const [x, z] = at(s * (48 + 5 * (k % 2)), -30 + k * 12);
      if (Math.hypot(x - X, z - Z) > R - 6) continue;
      trees.push({ x, z, kind: k % 2 ? TREE.cypress : TREE.orchard, size: 0.7 });
      const [hx, hz] = at(s * 45, -24 + k * 12);
      add(kit.box, hedge, hx, Y - 0.3, hz, 8, 1.4, 1.6, { ry: sea, color: '#5b7d3a' });
    }
    for (let k = 0; k < 12; k++) people.standing.push({ x: at(-14 + (k % 6) * 5.6, 36 + Math.floor(k / 6) * 8)[0], z: at(-14 + (k % 6) * 5.6, 36 + Math.floor(k / 6) * 8)[1], y: Y, yaw: sea, guard: true });
    people.routes.push([[ax, az], [bx, bz], at(0, 44)], [at(-30, 48), at(30, 48)]);
  }

  // ---------- The great sept: seven sides, a ribbed dome of tiles and a bell tower ----------
  {
    const { at: [X, Z], top: Y, radius: R, square } = sept;
    const west = Math.atan2(square[0] - X, square[1] - Z);
    const SEVEN = (Math.PI * 2) / 7;
    const wide = (r) => (r * 2) / Math.cos(Math.PI / 7);
    const turn = { ry: west + Math.PI / 7 };
    for (let k = 0; k < 4; k++) add(shapes.column(7), k % 2 ? mat.trim : mat.paving, X, Y - 3, Z, wide(R + 3 - k * 0.8), 3.5 + k * 0.45, wide(R + 3 - k * 0.8), turn);
    const F = Y + 1.7;
    // The hill is walled in: a round terrace on blind arches, with a stair from the square.
    for (let k = 0; k < 26; k++) {
      const a = west + ((k + 0.5) / 26) * 6.283;
      if (Math.cos(a - west) > 0.95) continue;
      const [x, z] = beside(X, Z, a, 0, 44.6);
      const foot = Math.min(low(...beside(X, Z, a, 0, 50)), Y - 4);
      const w = (44.6 * 6.283) / 26 + 0.5;
      add(kit.box, mat.stone, x, foot - 3, z, w, Y - foot + 4.1, 3.4, { ry: a });
      add(kit.box, mat.trim, x, Y + 1.1, z, w, 0.4, 3.9, { ry: a });
      const [px, pz] = beside(X, Z, a, 0, 46.4);
      add(shapes.arch(0.34, 0.45, 0.8), mat.dark, px, foot - 1, pz, w, Y - foot - 0.4, 1, { ry: a });
      if (k % 3 === 1) trees.push({ x: beside(X, Z, a, 0, 38)[0], z: beside(X, Z, a, 0, 38)[1], kind: TREE.cypress, size: 0.75 });
    }
    for (let k = 0; k < 24; k++) {
      const t = (k + 0.5) / 24;
      const [x, z] = beside(X, Z, west, 0, 62 - t * 22);
      add(kit.box, marble, x, 26, z, 17, 30.1 + 9 * ((k + 1) / 24) - 26, 0.98, { ry: west });
      for (const s of [-1, 1]) add(kit.box, mat.trim, ...[beside(x, z, west, s * 9.3, 0)[0], 26, beside(x, z, west, s * 9.3, 0)[1]], 1.8, 31.6 + 9 * ((k + 1) / 24) - 26, 0.98, { ry: west });
    }
    for (const s of [-1, 1]) add(lying, carved, ...[beside(X, Z, west, s * 12.6, 63)[0], 30, beside(X, Z, west, s * 12.6, 63)[1]], 2.6, 2.6, 2.6, { ry: west });
    // White marble with green bands.
    add(shapes.column(7), marble, X, F - 1, Z, wide(R - 2), 18, wide(R - 2), turn);
    for (const h of [0.4, 5.6, 15.2]) add(shapes.column(7), green, X, F + h, Z, wide(R - 1.85), 0.7, wide(R - 1.85), turn);
    add(shapes.column(7), mat.trim, X, F + 16.6, Z, wide(R - 1.1), 1, wide(R - 1.1), turn);
    add(shapes.column(7, 0.74), tiles, X, F + 17.5, Z, wide(R - 1.6), 3.4, wide(R - 1.6), turn);
    add(shapes.column(7), marble, X, F + 17, Z, wide(R - 7.4), 14, wide(R - 7.4), turn);
    for (const h of [21.4, 30]) add(shapes.column(7), green, X, F + h, Z, wide(R - 7.25), 0.6, wide(R - 7.25), turn);
    add(shapes.column(7), mat.trim, X, F + 30.8, Z, wide(R - 6.6), 1, wide(R - 6.6), turn);
    const [W, H] = [wide(R - 7) * 0.97, 24];
    add(shapes.dome('pointed'), tiles, X, F + 31.6, Z, W, H, W);
    add(shapes.ribs('pointed', 7), marble, X, F + 31.6, Z, W * 1.012, H * 1.004, W * 1.012, turn);
    add(shapes.column(7), marble, X, F + 53.4, Z, 5.4, 6, 5.4, turn);
    add(shapes.roof(7), gold, X, F + 59.4, Z, 6.6, 7, 6.6, turn);
    add(shapes.dome('onion'), gold, X, F + 65.6, Z, 2, 2.4, 2);
    const gods = ['staff', 'sword', 'book', 'nothing', 'staff', 'sword', 'book'].map((holds) => shapes.figure(holds));
    for (let k = 0; k < 7; k++) {
      const a = west + k * SEVEN;
      const face = (u, v) => beside(X, Z, a, u, v);
      const r = R - 2;
      const door = k === 0;
      add(pane, green, face(0, r)[0], F + (door ? 0 : 6.8), face(0, r)[1], 7.6, door ? 13.4 : 8, 0.7, { ry: a });
      add(pane, door ? gold : mat.glass, face(0, r)[0], F + (door ? 0 : 7.2), face(0, r)[1], 5.8, door ? 10.6 : 7, 1, { ry: a, shadow: false });
      for (const u of [-6.6, 6.6]) {
        add(pane, green, face(u, r)[0], F + 6.8, face(u, r)[1], 3, 7, 0.5, { ry: a });
        add(pane, mat.glass, face(u, r)[0], F + 7.2, face(u, r)[1], 2, 6, 0.8, { ry: a, shadow: false });
      }
      add(shapes.column(0), green, face(0, R - 7.5)[0], F + 26, face(0, R - 7.5)[1], 5.4, 0.9, 5.4, { ry: a, rx: Math.PI / 2 });
      add(shapes.column(0), mat.glass, face(0, R - 7.5)[0], F + 26, face(0, R - 7.5)[1], 4, 1.2, 4, { ry: a, rx: Math.PI / 2, shadow: false });
      const c = a + SEVEN / 2;
      const [bx, bz] = beside(X, Z, c, 0, wide(R - 2) / 2);
      add(kit.box, marble, bx, F - 3, bz, 3.2, 21, 3.2, { ry: c });
      add(gods[k], carved, bx, F + 18, bz, 2.6, 2.6, 2.6, { ry: c });
    }
    for (let k = 0; k < 6; k++) add(kit.box, mat.trim, ...[beside(X, Z, west, 0, R - 0.4 + k)[0], Y - 0.6, beside(X, Z, west, 0, R - 0.4 + k)[1]], 13, 2.3 - k * 0.3, 1.1, { ry: west });
    // The bell tower: striped, open at the top.
    const [tx, tz] = beside(X, Z, west, -30, 6);
    const b = Y - 4;
    for (let k = 0; k < 7; k++) {
      add(kit.box, marble, tx, b + k * 7.4, tz, 10 - k * 0.16, 6.6, 10 - k * 0.16, { ry: west });
      add(kit.box, green, tx, b + k * 7.4 + 6.5, tz, 10.3 - k * 0.16, 1, 10.3 - k * 0.16, { ry: west });
      if (k > 1) for (let f = 0; f < 4; f++) for (const u of [-1.8, 1.8]) {
        const a = west + f * 1.571;
        add(pane, mat.glass, ...[beside(tx, tz, a, u, 4.9 - k * 0.08)[0], b + k * 7.4 + 1.2, beside(tx, tz, a, u, 4.9 - k * 0.08)[1]], 1.5, 4.4, 0.4, { ry: a, shadow: false });
      }
    }
    for (let f = 0; f < 4; f++) add(shapes.arch(0.34, 0.5, 0.86), marble, ...[beside(tx, tz, west + f * 1.571, 0, 4)[0], b + 51.8, beside(tx, tz, west + f * 1.571, 0, 4)[1]], 9, 9.4, 1.2, { ry: west + f * 1.571 });
    add(shapes.dome('round'), gold, tx, b + 54.6, tz, 3, 3, 3);
    add(kit.box, mat.trim, tx, b + 61, tz, 10.6, 1, 10.6, { ry: west });
    add(shapes.roof(4), tiles, tx, b + 62, tz, 14, 6, 14, { ry: west + Math.PI / 4 });
    for (let k = 0; k < 10; k++) people.standing.push({ x: square[0] + 6 * dice(k, 1) - 3, z: square[1] + 14 * dice(k, 2) - 7, yaw: west + Math.PI });
    for (const u of [-18, 18]) for (const v of [-10, 10]) trees.push({ x: beside(...square, west, u, v)[0], z: beside(...square, west, u, v)[1], kind: TREE.cypress, size: 0.8 });
  }

  // ---------- The middle square with a lion in mosaic ----------
  {
    const { at: [x, z], top: y, radius: r } = squares.middle;
    const stones = kit.own(new THREE.CircleGeometry(0.5, 40).rotateX(-Math.PI / 2));
    // Laid close over the paving, in rings.
    [[1.5, '#c8ab7c'], [1.36, '#7a3228'], [1.28, '#c9a65c'], [1.24, '#7a3228']].forEach(([s, color], k) => add(stones, mat.plain, x, y + 0.06 + k * 0.025, z, r * s * 0.74, 1, r * s * 0.74, { color, shadow: false }));
    add(kit.own(emblem.clone().rotateX(-Math.PI / 2)), painted, x + 0.6, y + 0.17, z, 21, 0.2, 21, { ry: sea, shadow: false });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283 + 0.196;
      const [px, pz] = beside(x, z, a, 0, r - 5);
      if (k % 2 && Math.min(...[0, 1, 2, 3].map((f) => Math.abs(Math.sin((a - f * 1.571) / 2)))) > 0.14) {
        add(shapes.column(8), mat.dark, px, y - 1, pz, 2.6, 2.6, 2.6);
        add(shapes.figure(['sword', 'staff', 'book', 'sword'][k % 4]), carved, px, y + 1.6, pz, 1.7, 1.7, 1.7, { ry: a + Math.PI });
      }
    }
    for (const [u, v] of [[-24, 22], [24, 22], [-24, -22], [24, -22]]) people.stalls.push({ x: x + u, z: z + v, ry: Math.atan2(-u, -v) }, { x: x + u * 0.8, z: z + v * 1.2, ry: Math.atan2(-u, -v) });
    people.routes.push(Array.from({ length: 11 }, (_, k) => [x + Math.sin(k * 0.628) * 19, z + Math.cos(k * 0.628) * 19]));
  }

  // ---------- The guild square and the goldsmiths' tower ----------
  {
    const { at: [x, z], top: y } = squares.guild;
    const [gx, gz] = beside(x, z, sea, 17, -17);
    const a = sea;
    add(kit.box, mat.dark, gx, y - 4, gz, 19, 5.4, 19, { ry: a });
    const top = tower(gx, gz, 7.4, y, 50, { n: 4, a, top: 'crown', foot: 6, bands: 8, batter: 1.05, lit: 0.7 });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const q = a + k * 1.571;
      add(kit.box, gold, ...[beside(gx, gz, q, s * 7.2, 7.2)[0], y, beside(gx, gz, q, s * 7.2, 7.2)[1]], 1.3, 49, 1.3, { ry: a });
    }
    for (const h of [12, 26, 40]) add(kit.box, gold, gx, y + h, gz, 15.8, 1, 15.8, { ry: a });
    add(kit.box, marble, gx, top - 0.4, gz, 8.6, 10, 8.6, { ry: a });
    for (let k = 0; k < 4; k++) add(pane, mat.glass, ...[beside(gx, gz, a + k * 1.571, 0, 4.2)[0], top + 1.4, beside(gx, gz, a + k * 1.571, 0, 4.2)[1]], 3.6, 6.6, 0.5, { ry: a + k * 1.571, shadow: false });
    add(kit.box, gold, gx, top + 9.4, gz, 10, 0.9, 10, { ry: a });
    add(shapes.roof(4), gilded, gx, top + 10.2, gz, 13, 15, 13, { ry: a + Math.PI / 4 });
    add(emblem, gilt, gx, top + 28, gz, 5.4, 5.4, 3, { ry: a });
    // Guild halls with loggias round the square.
    for (const [u, v, face, w, cap] of [[-20, 24, Math.PI, 26, tiles], [22, 22, Math.PI, 18, gilded], [-24, -20, 0, 24, tiles]]) {
      const [hx, hz] = beside(x, z, sea, u, v);
      hall(hx, hz, sea + face, w, 12, 11, { y, rise: 4.4, cap, material: ochre, bays: Math.round(w / 4), chimneys: 1, foot: 6 });
      const n = Math.round(w / 3.7);
      for (let k = 0; k < n; k++) {
        const [px, pz] = beside(hx, hz, sea + face, ((k + 0.5) / n - 0.5) * w, 8.6);
        add(shapes.arch(0.36, 0.5, 0.86), marble, px, y, pz, w / n + 0.03, 5.4, 0.9, { ry: sea + face });
      }
      const [rx, rz] = beside(hx, hz, sea + face, 0, 7.4);
      add(kit.box, cap, rx, y + 5.4, rz, w + 0.8, 0.4, 3.6, { ry: sea + face });
    }
    for (let k = 0; k < 9; k++) people.stalls.push({ x: x + Math.sin(k * 0.7) * 11, z: z + Math.cos(k * 0.7) * 11, ry: k * 0.7 + Math.PI });
    for (let k = 0; k < 14; k++) people.standing.push({ x: x + Math.sin(k) * (4 + 5 * dice(k)), z: z + Math.cos(k) * (4 + 5 * dice(k)), yaw: k * 2 });
  }
  for (const [spot, crown] of [[squares.river, 'staff'], [squares.ocean, 'sword']]) {
    const [x, z] = spot.at;
    fountain(stage, water, x, z, spot.top, 7, shapes.figure(crown));
  }

  // ---------- Towers of the old families ----------
  towers.forEach(([x, z, high], k) => {
    const y = ground(x, z);
    const m = k % 3 === 0 ? ochre : mat.stone;
    const top = tower(x, z, 3.6 + 0.8 * dice(k, 1), y, high, { n: 4, a: sea + 0.04 * (dice(k, 2) - 0.5), top: k % 4 === 0 ? 'both' : 'crown', foot: 6, bands: 7, batter: 1.04, material: m, cap: k % 4 === 0 && k % 8 ? gilded : tiles, pitch: 1.4 });
    if (k % 3 === 1) {
      add(shapes.arch(0.34, 0.5, 0.86), mat.trim, x, top - 0.4, z, 3.4, 5, 1.4, { ry: sea });
      add(shapes.dome('round'), gold, x, top + 1.4, z, 1.2, 1.2, 1.2);
    }
    if (k % 2) flag(...[beside(x, z, sea, 0, 4.7)[0], y + high - 5, beside(x, z, sea, 0, 4.7)[1]], sea, 2, 8);
  });

  // ---------- The tourney field ----------
  {
    const { at: [X, Z], top: Y } = field;
    const [cx, cz] = [X + 70, Z];
    const kinds = [['#9c2226', '#e0b550'], ['#8c1c20', '#efe0bd'], ['#d9a936', '#efe0bd'], ['#4f6b8a', '#e6e2d2'], ['#5f7f4a', '#ead9a8']];
    const made = kinds.map(([one, two]) => tent(THREE, kit, one, two));
    // Lists, and a stand under a cloth.
    for (let k = 0; k < 22; k++) {
      add(kit.box, mat.timber, cx, Y - 0.5, cz + (k - 10.5) * 4, 0.3, 2.1, 0.3);
      add(kit.box, mat.plain, cx, Y + 0.7, cz + (k - 10.5) * 4, 0.14, 0.9, 3.9, { color: k % 2 ? '#8c1c20' : '#e0b550' });
    }
    for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) add(kit.box, mat.wood, cx + 13 + k * 1.5, Y - 0.5, cz + (i - 4) * 5, 1.5, 1.4 + k * 0.8, 4.96);
    for (let i = 0; i < 10; i++) for (const u of [12.4, 20.4]) add(kit.box, mat.timber, cx + u, Y - 0.5, cz + (i - 4.5) * 5, 0.3, 8.6, 0.3);
    for (let i = 0; i < 18; i++) add(kit.box, mat.plain, cx + 16.4, Y + 8, cz + (i - 8.5) * 2.5, 9.4, 0.12, 2.5, { color: i % 2 ? '#8c1c20' : '#e8c060' });
    for (let k = 0; k < 40; k++) people.standing.push({ x: cx + 13 + (k % 5) * 1.5, z: cz + (dice(k, 3) - 0.5) * 42, y: Y + 0.9 + (k % 5) * 0.8, yaw: -Math.PI / 2 });
    for (let k = 0; k < 46; k++) {
      const [b, r] = [k * 2.399, 86 + 36 * Math.sqrt(dice(k, 3))];
      const [x, z] = [X + Math.sin(b) * r, Z + Math.cos(b) * r];
      if (x < X + 14 || (x < cx + 26 && x > cx - 8 && Math.abs(z - cz) < 52)) continue;
      const size = k % 7 === 0 ? 10 : 5.5 + 2.6 * dice(k, 4);
      const y = ground(x, z) - 0.1;
      add(made[k % made.length], painted, x, y, z, size, size * 0.92, size, { ry: b });
      if (k % 3 === 0) people.standing.push({ x: x + size * 0.7, z: z + 1, y: y + 0.1, yaw: b }, { x: x + size * 0.7 + 1.3, z: z + 1.5, y: y + 0.1, yaw: b + 3 });
      if (k % 9 === 2) stage.brazier(x + size * 0.8, z - 2, 0.8);
    }
  }

  // ---------- Farms, vines and olives ----------
  farms.forEach(([x, z, deg], i) => {
    const a = (deg * Math.PI) / 180;
    if (ground(x, z) < 4) return;
    hall(x, z, a, 17 + 4 * dice(i, 1), 9, 5, { rise: 3.4, bays: 3, cap: tiles, material: ochre });
    const [bx, bz] = beside(x, z, a, 17, -12);
    hall(bx, bz, a + 1.571, 19, 9.6, 4.8, { rise: 3.8, bays: 3, chimneys: 0, cap: tiles });
    for (let k = 0; k < 7; k++) trees.push({ x: beside(x, z, a, -22 + k * 7, 13)[0], z: beside(x, z, a, -22 + k * 7, 13)[1], kind: TREE.cypress, size: 0.65 + 0.15 * dice(k, i) });
    for (let k = 0; k < 9; k++) {
      // Rows of vines.
      const v = -28 - k * 4;
      for (let j = 0; j < 6; j++) {
        const [px, pz] = beside(x, z, a, -20 + j * 8, v);
        add(kit.box, hedge, px, ground(px, pz) + 0.2, pz, 7.4, 1.5, 0.7, { ry: a, rz: Math.atan((ground(...beside(x, z, a, -17 + j * 8, v)) - ground(...beside(x, z, a, -23 + j * 8, v))) / 6), color: k % 2 ? '#6f8a3c' : '#5f7d38' });
      }
    }
    for (let k = 0; k < 6; k++) trees.push({ x: beside(x, z, a, 34 + (k % 2) * 9, -14 + Math.floor(k / 2) * 10)[0], z: beside(x, z, a, 34 + (k % 2) * 9, -14 + Math.floor(k / 2) * 10)[1], kind: TREE.orchard, size: random.range(0.55, 0.75) });
    stage.woodpile(...beside(x, z, a, 5, -6), a, 5);
    people.standing.push({ x: beside(x, z, a, 3, 8)[0], z: beside(x, z, a, 3, 8)[1], yaw: a });
    people.carts.push({ x: beside(x, z, a, 12, 9)[0], z: beside(x, z, a, 12, 9)[1], ry: a });
  });
  people.routes.push([place(-396, 300), place(-480, 320), place(-560, 300), place(-760, 280)], [place(4, 750), place(20, 860), place(-20, 1000)], [place(438, 300), place(540, 280), place(700, 320)]);

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 16 });
}
