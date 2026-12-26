// The Citadel: domes and towers on both banks of the river, joined by a bridge that carries halls and houses; sphinxes
// at its gate, the ravens' old keep on an islet, and further down the inn that leans over its orchard.
import { hedgeMaterial, TREE } from '../../../kings-landing/shared/plants.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { armillary, CLOTHS, LIVERY, ravens, sphinx } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 53 } = {}) {
  const { palette: P, citadel } = layout;
  const stage = createStage(THREE, {
    id: 'oldtown-citadel', terrain, quality, seed, course: 0.66, moss: 0.5,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#aea48f', roof: P.roof, timber: P.timber, wood: '#8d7556', banner: '#6f6a5a' },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, tower, hall, pane, ground } = stage;
  const copper = kit.material({ color: P.copper, roughness: 0.55, metalness: 0.35 });
  const jade = kit.material({ color: '#4f8468', roughness: 0.3, metalness: 0.05, vertexColors: true });
  const brass = kit.material({ color: 0xffffff, vertexColors: true, metalness: 0.7, roughness: 0.35 });
  const glassy = kit.material({ color: '#a9cdc6', roughness: 0.08, metalness: 0.3 });
  const old = kit.masonry({ color: '#8d8a7c' }, { course: 0.9, weather: 1.4, moss: 1.8 });
  const plaster = kit.material({ color: '#dfd2b4' });
  const hedge = hedgeMaterial(kit);
  const [beast, rings] = [sphinx(THREE, kit), armillary(THREE, kit)];
  const crowns = [];

  /** A round hall under a copper dome with a ring of columns, a lantern on top and a porch towards `a`. */
  function rotunda(x, z, r, y, a, { high = r * 0.85, kind = 'round', skin = copper } = {}) {
    for (let k = 0; k < 3; k++) add(shapes.column(0), mat.paving, x, y - 3, z, (r + 6 - k * 0.9) * 2, 3.3 + k * 0.4, (r + 6 - k * 0.9) * 2);
    const f = y + 1.1;
    add(shapes.column(0), mat.stone, x, f - 1, z, r * 2, high + 1, r * 2);
    const n = Math.round(r * 1.1) * 2;
    for (let k = 0; k < n; k++) {
      const b = a + ((k + 0.5) / n) * 6.283;
      const [cx, cz] = beside(x, z, b, 0, r + 3.2);
      add(shapes.column(0, 0.85), mat.trim, cx, f, cz, 1.25, high * 0.66, 1.25);
      add(kit.box, mat.trim, cx, f + high * 0.66 - 0.3, cz, 1.8, 0.5, 1.8, { ry: b });
      if (k % 2) {
        const [wx, wz] = beside(x, z, b, 0, r);
        add(pane, mat.glass, wx, f + 1.6, wz, 1.9, high * 0.44, 0.5, { ry: b, shadow: false });
        add(pane, mat.glass, wx, f + high * 0.73, wz, 1.6, high * 0.2, 0.5, { ry: b, shadow: false });
      }
    }
    add(shapes.column(0, 0.86), mat.roof, x, f + high * 0.66, z, (r + 4.4) * 2, 1.6, (r + 4.4) * 2);
    for (const h of [0.92, 1]) add(shapes.column(0), mat.trim, x, f + high * h - 0.6, z, r * 2 + 1.4 * h, 0.7, r * 2 + 1.4 * h);
    const up = r * (kind === 'round' ? 0.92 : 1.2);
    add(shapes.dome(kind), skin, x, f + high, z, r * 1.98, up, r * 1.98);
    add(shapes.ribs(kind, 16), mat.trim, x, f + high, z, r * 1.99, up, r * 1.99);
    const L = f + high + up * 0.965;
    add(shapes.column(8), mat.trim, x, L, z, r * 0.34, r * 0.2, r * 0.34);
    for (let k = 0; k < 8; k++) add(pane, mat.glass, ...[beside(x, z, k * 0.785 + 0.393, 0, r * 0.157)[0], L + 0.4, beside(x, z, k * 0.785 + 0.393, 0, r * 0.157)[1]], r * 0.07, r * 0.15, 0.2, { ry: k * 0.785 + 0.393, shadow: false });
    add(shapes.dome('pointed'), skin, x, L + r * 0.2, z, r * 0.38, r * 0.3, r * 0.38);
    add(kit.cone, mat.metal, x, L + r * 0.48, z, 0.5, 3, 0.5);
    const [px, pz] = beside(x, z, a, 0, r + 4.6);
    hall(px, pz, a, 13, 7, high * 0.66, { y: f - 0.4, rise: 4.2, bays: 3, chimneys: 0, tall: true, foot: 3 });
  }

  /** A tower for those who watch the stars: a turning dome with a slit and a long brass tube. */
  function watch(x, z, r, y, high, a) {
    const top = tower(x, z, r, y, high, { top: 'crown', foot: 14 });
    add(shapes.column(0), mat.stone, x, top, z, r * 1.7, 3.4, r * 1.7);
    add(shapes.dome('round'), copper, x, top + 3.4, z, r * 1.76, r * 1.02, r * 1.76);
    add(kit.box, mat.metal, ...[beside(x, z, a, 0, r * 0.45)[0], top + 3.6, beside(x, z, a, 0, r * 0.45)[1]], r * 0.36, r * 0.86, r * 0.95, { ry: a });
    add(kit.cylinder, kit.material({ color: '#c9a050', metalness: 0.8, roughness: 0.3 }), ...[beside(x, z, a, 0, r * 0.3)[0], top + 3.6 + r * 0.25, beside(x, z, a, 0, r * 0.3)[1]], r * 0.17, r * 1.35, r * 0.17, { ry: a, rx: 0.86 });
  }

  // ---------- The bridge of halls ----------
  {
    const { from, to, arches, wide } = citadel.bridge;
    const [p, q] = [from, to].map(([x, z, h]) => [x, h, z]);
    stage.bridge(p, q, { wide, arches, foot: -8, thick: 2 });
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const on = (d) => p.map((v, i) => v + ((q[i] - v) * d) / long);
    for (let k = 1; k < arches; k++) for (const s of [-1, 1]) {
      const [x, h, z] = on((k * long) / arches);
      if (ground(x, z) > h - 6) continue;
      add(shapes.column(4, 0.4), mat.dark, x, -9, z + s * (wide / 2 - 0.5), 11, h + 5, 12, { ry: Math.PI / 4 });
    }
    const walls = ['#e6dcc6', '#d9c7a0', '#d7cfc0', '#cdb893'];
    const tiles = [mat.roof, kit.roofing({ color: '#7d6a58', side: THREE.DoubleSide }, { size: 5 }), kit.roofing({ color: '#59747a', side: THREE.DoubleSide }, { size: 5 })];
    for (const s of [-1, 1]) for (let d = 16, i = 0; d < long - 16; i++) {
      const w = 10 + 7 * dice(i, s, 3);
      const mid = d + w / 2;
      d += w + (i % 4 === 3 ? 9 : 0.4);
      if (Math.abs(mid - long / 2) < w / 2 + 13) continue;
      const [x, h, z] = on(mid);
      const a = s > 0 ? Math.PI : 0; // they look at the way in the middle
      const v = z + s * (wide / 2 - 3);
      const high = 7 + 3.2 * Math.floor(dice(i, s, 5) * 3);
      hall(x, v, a, w, 6.4, high, { y: h, rise: 4.4 + 2 * dice(i, s), foot: 2.6, chimneys: i % 2, bays: Math.round(w / 3.6), cap: tiles[Math.floor(dice(i, s, 7) * 3)], door: false });
      const front = (u, o = 0) => [x - s * u, v - s * (3.2 + o)];
      add(pane, mat.timber, front(0)[0], h, front(0)[1], 1.8, 3, 0.4, { ry: a });
      // Oriels and closets hang out over the river.
      if (i % 2) {
        const [ox, oz] = [x, v + s * 4];
        add(kit.box, plaster, ox, h + 3, oz, 3.4, 3.4, 2.2, { color: walls[i % 4] });
        kit.gable(mat.roof, { x: ox, y: h + 6.4, z: oz, w: 3, d: 4, rise: 1.6, ry: Math.PI / 2, thick: 0.2 });
        add(kit.box, mat.glass, ox, h + 4, oz + s * 1.08, 2, 1.5, 0.2, { shadow: false });
        for (const u of [-1.3, 1.3]) add(kit.box, mat.timber, ox + u, h + 0.9, oz - s * 0.4, 0.3, 2.9, 0.3, { rx: s * 0.7 });
      }
      if (i % 3 === 0) people.standing.push({ x: front(2, 1.6)[0], z: front(2, 1.6)[1], y: h, yaw: a });
      if (i % 5 === 2) stage.banner(front(w * 0.3)[0], h + high - 0.8, front(w * 0.3)[1], a, 1.8, 5);
    }
    const [gx, gy, gz] = on(long / 2);
    add(shapes.column(8), mat.dark, gx, -9, gz, 42, gy + 8.6, 42, { ry: Math.PI / 8 });
    add(shapes.column(8), mat.paving, gx, gy - 0.5, gz, 42.6, 0.5, 42.6, { ry: Math.PI / 8 });
    stage.gatehouse(gx, gz, Math.PI / 2, { y: gy, high: 22, wide: 10.5, deep: 10, r: 5, top: 'cone', towers: 34 });
    for (const v of [-2.6, 2.6]) people.routes.push([[p[0] + 40, p[2] + v], [gx, gz + v * 0.6], [q[0] - 40, q[2] + v]]);
  }

  // ---------- East bank ----------
  {
    const [x, z] = citadel.east.at;
    const y = citadel.east.top;
    const { at: [gx, gz], facing_deg: f } = citadel.gate;
    const a = (f * Math.PI) / 180;
    const wall = [[232, -400], [240, -470], [198, -503], [72, -503], [32, -478], [32, -402]];
    const south = [[32, -368], [32, -302], [92, -264], [214, -264], [240, -310], [232, -370]];
    for (const line of [wall, south]) stage.curtain(line, { base: y, high: 7, thick: 2.6, foot: 14, guard: 0, closed: false });
    stage.gatehouse(gx, gz, a, { y, high: 22, wide: 11, deep: 11, r: 6, top: 'both', towers: 27 });
    for (const s of [-1, 1]) {
      const [sx, sz] = beside(gx, gz, a, s * 12, 15);
      add(kit.box, mat.dark, sx, ground(sx, sz) - 2, sz, 6.4, 3.6, 13, { ry: a });
      add(kit.box, mat.trim, sx, ground(sx, sz) + 1.6, sz, 5.6, 1.4, 12.2, { ry: a });
      add(beast, jade, sx, ground(sx, sz) + 3, sz, 4.4, 4.4, 4.4, { ry: a });
    }
    // The hearth of the scribes: a long hall whose stalls look at the court.
    hall(x + 6, z + 96, Math.PI, 74, 17, 13, { y, rise: 11, tall: true, chimneys: 4 });
    for (let k = 0; k < 9; k++) people.stalls.push({ x: x - 26 + k * 8, z: z + 80, ry: Math.PI });
    for (let k = 0; k < 16; k++) people.standing.push({ x: x - 30 + k * 4.6, z: z + 76 - (k % 3) * 1.4, yaw: k });
    rotunda(x - 4, z - 72, 22, y, 0, {});
    watch(62, -470, 7.5, y, 46, 0.6);
    tower(214, -478, 7, y, 34, { n: 8, top: 'both', pitch: 2.4 });
    tower(218, -290, 6, y, 40, { top: 'cone', pitch: 2.6 });
    tower(56, -298, 7.5, y, 30, { n: 4, top: 'both', pitch: 1.8 });
    hall(202, z - 62, -Math.PI / 2, 46, 13, 11, { y, rise: 9, chimneys: 2 });
    hall(56, z + 45, Math.PI / 2, 40, 13, 14, { y, rise: 9, chimneys: 2 });
    // The court with the sphere of the heavens.
    add(shapes.column(8), mat.trim, x, y - 0.5, z, 26, 0.85, 26, { ry: Math.PI / 8 });
    add(shapes.column(8), mat.dark, x, y, z, 11, 2.2, 11, { ry: Math.PI / 8 });
    add(rings, brass, x, y + 2.2, z, 5, 5, 5);
    for (let k = 0; k < 8; k++) {
      const b = k * 0.785 + 0.393;
      trees.push({ x: x + Math.sin(b) * 34, z: z + Math.cos(b) * 34, kind: k % 2 ? TREE.beech : TREE.cypress, size: 0.7 });
      if (k % 2) stage.brazier(x + Math.sin(b) * 19, z + Math.cos(b) * 19, 1.2, y);
    }
    people.routes.push(Array.from({ length: 13 }, (_, k) => [x + Math.sin(k * 0.5236) * 24, z + Math.cos(k * 0.5236) * 24]), [[gx - 8, gz], [x + 30, z], [x, z + 28], [40, z + 2]]);
  }

  // ---------- West bank ----------
  {
    const [x, z] = citadel.west.at;
    const y = citadel.west.top;
    stage.curtain([[-482, -400], [-480, -468], [-512, -503], [-600, -503], [-630, -468], [-630, -312], [-600, -270], [-512, -270], [-480, -302], [-482, -370]], { base: y, high: 7, thick: 2.6, foot: 16, guard: 0, closed: false, gaps: [{ at: [-612, -290], r: 10 }] });
    rotunda(x - 10, z - 74, 26, y, 0, { kind: 'pointed', high: 24 });
    watch(-500, -474, 8, y, 58, 2.6);
    tower(-618, -462, 7, y, 44, { n: 8, top: 'cone', pitch: 2.6 });
    tower(-496, -290, 8, y, 38, { n: 4, top: 'both', pitch: 1.7 });
    hall(-612, z + 10, Math.PI / 2, 66, 15, 14, { y, rise: 10, tall: true, chimneys: 2 });
    // A house of glass for herbs from the south.
    const [bx, bz] = [-548, -294];
    add(kit.box, mat.dark, bx, y - 1, bz, 46, 2.2, 15);
    add(kit.box, glassy, bx, y + 1.2, bz, 45, 5, 14);
    kit.gable(glassy, { x: bx, y: y + 6.2, z: bz, w: 45.4, d: 14.6, rise: 5, thick: 0.2 });
    for (let u = -22.5; u <= 22.5; u += 3) {
      for (const s of [-1, 1]) {
        add(kit.box, copper, bx + u, y + 1.2, bz + s * 7.1, 0.3, 5.2, 0.3);
        add(kit.box, copper, bx + u, y + 8.75, bz + s * 3.65, 0.3, 0.3, 9, { rx: s * 0.6 });
      }
    }
    // Beds of healing plants between hedges.
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
      const [px, pz] = [x - 28 + k * 14, z + 22 + i * 14];
      add(kit.box, hedge, px, y - 0.2, pz - 4.6, 10, 1, 0.9, { color: '#55803a' });
      add(kit.box, hedge, px, y - 0.2, pz + 4.6, 10, 1, 0.9, { color: '#55803a' });
      stage.near.add(px, y, pz, (put, r) => {
        for (let n = 0; n < 60; n++) put('cone', { x: px + r.range(-4.6, 4.6), y: y - 0.05, z: pz + r.range(-3.6, 3.6), sx: 0.34, sy: r.range(0.3, 1), sz: 0.34, color: r.pick(['#7d9a4c', '#5f8a4a', '#a7b86a', '#9a7bb8', '#e0c04c', '#d9e0d2']) });
      });
      if (k === 1) people.standing.push({ x: px, z: pz + 6, yaw: i });
    }
    stage.well(x + 30, z + 4, y);
    people.routes.push([[-470, z], [x, z + 6], [-590, z + 60], [-612, -290]]);
  }

  // ---------- The ravens' keep ----------
  const { at: [rx, rz], top: ry } = citadel.ravenry;
  tower(rx - 4, rz - 8, 9.5, ry, 34, { n: 4, a: 0.25, top: 'crown', foot: 12, material: old, batter: 1.2 });
  tower(rx - 14, rz + 4, 5.5, ry, 24, { top: 'broken', foot: 12, material: old });
  hall(rx + 6, rz + 10, 0.25, 19, 10, 9, { y: ry, rise: 7, material: old, foot: 8, chimneys: 1 });
  for (let k = 0; k < 44; k++) add(kit.box, mat.metal, ...[beside(rx - 4, rz - 8, 0.25 + Math.floor(k / 11) * 1.571, (k % 11) * 1.5 - 7.5, 9.6)[0], ry + 22 + (k % 3) * 2.6, beside(rx - 4, rz - 8, 0.25 + Math.floor(k / 11) * 1.571, (k % 11) * 1.5 - 7.5, 9.6)[1]], 0.7, 0.9, 0.3, { ry: 0.25 + Math.floor(k / 11) * 1.571, shadow: false });
  crowns.push(plantWeirwood(THREE, stage, { x: rx + 17, z: rz - 14, yaw: 0.9, size: 0.95, mood: 'sad', seed: 9, count: 220 }));
  const wheel = ravens(THREE, kit, [rx, ry + 40, rz]);
  const planks = ([x0, z0, h0], [x1, z1, h1], wide, step = 7) => {
    stage.bridge([x0, h0, z0], [x1, h1, z1], { wide, material: mat.wood, thick: 0.5 });
    const long = Math.hypot(x1 - x0, z1 - z0);
    const a = Math.atan2(x1 - x0, z1 - z0);
    for (let d = 3; d < long; d += step) for (const s of [-1, 1]) {
      const [px, pz] = beside(x0 + ((x1 - x0) * d) / long, z0 + ((z1 - z0) * d) / long, a, s * (wide / 2 - 0.2), 0);
      add(kit.cylinder, mat.timber, px, -8, pz, 0.6, 9.4 + h0, 0.6);
    }
  };
  planks(citadel.drawbridge.from, citadel.drawbridge.to, 9);
  // The part that can be drawn up hangs on chains from a timber frame.
  {
    const { from: [x0, z0, h0], to: [x1, z1] } = citadel.drawbridge;
    const a = Math.atan2(x1 - x0, z1 - z0);
    const [fx, fz] = beside(x0, z0, a, 0, 5);
    for (const s of [-1, 1]) {
      const [px, pz] = beside(fx, fz, a, s * 5.4, 0);
      add(kit.box, mat.timber, px, -2, pz, 1, h0 + 13, 1, { ry: a });
      add(kit.box, mat.timber, ...[beside(px, pz, a, 0, 3)[0], h0 + 10, beside(px, pz, a, 0, 3)[1]], 0.6, 0.6, 15, { ry: a });
      add(kit.cylinder, mat.metal, ...[beside(px, pz, a, 0, 10)[0], h0, beside(px, pz, a, 0, 10)[1]], 0.16, 10, 0.16, { shadow: false });
    }
    add(kit.box, mat.timber, fx, h0 + 10.6, fz, 12, 1, 1, { ry: a });
  }

  // ---------- The inn on its islet ----------
  {
    const [x, z] = citadel.inn.at;
    const y = citadel.inn.top;
    let [w, d, up, lean] = [15, 9.5, y, 0];
    add(kit.box, mat.dark, x, y - 5, z, w + 0.6, 6, d + 0.6);
    for (let f = 0; f < 4; f++) {
      const c = z + lean;
      add(kit.box, f ? plaster : mat.stone, x, up, c, w, 3.1, d);
      for (const s of [-1, 1]) {
        for (let k = 0; k <= 6; k++) if (f) add(kit.box, mat.timber, x + (k / 6 - 0.5) * w, up, c + (s * d) / 2, 0.28, 3.1, 0.2);
        add(kit.box, mat.timber, x, up - 0.1, c + (s * d) / 2, w + 0.2, 0.32, 0.26);
        for (let k = 0; k < 6; k++) if (dice(k, f, s) > 0.2) add(kit.box, mat.glass, x + ((k + 0.5) / 6 - 0.5) * w, up + 0.95, c + (s * d) / 2, 1.1, 1.35, 0.24, { shadow: false });
        add(kit.box, mat.glass, x + (s * w) / 2, up + 0.95, c, 0.24, 1.35, 1.2, { shadow: false });
      }
      up += 3.1;
      lean += 0.62; // it leans to the south, more with every floor
      w += 0.7;
      d += 0.5;
    }
    add(kit.prism, plaster, x, up, z + lean - 0.6, w - 0.8, 6, d - 0.5);
    kit.gable(mat.roof, { x, y: up - 0.3, z: z + lean - 0.6, w: w + 1, d: d + 1.6, rise: 6.6, thick: 0.35 });
    for (const s of [-1, 1]) {
      add(kit.box, mat.stone, x + s * (w / 2 - 1.5), up, z + lean - 1.5, 1.5, 8.4, 1.5);
      stage.smoke(x + s * (w / 2 - 1.5), up + 8.8, z + lean - 1.5);
    }
    add(pane, mat.timber, x + 2, y, z + 4.8, 2, 3, 0.5);
    add(kit.box, mat.timber, x + 5, y + 3.6, z + 6.2, 0.2, 0.2, 3);
    add(kit.box, plaster, x + 5, y + 1.9, z + 7, 0.16, 1.6, 1.8, { color: '#8c6a3e' });
    for (let k = 0; k < 9; k++) {
      const a = 0.4 + k * 0.62;
      const [tx, tz] = [x + Math.sin(a) * 20, z + Math.cos(a) * 24];
      if (ground(tx, tz) > 2.4) trees.push({ x: tx, z: tz, kind: TREE.orchard, size: 0.85 });
    }
    for (let k = 0; k < 5; k++) {
      const [tx, tz] = [x - 8 + k * 4.4, z + 13 + (k % 2) * 3];
      add(kit.box, mat.wood, tx, y + 0.6, tz, 2.4, 0.16, 1.1);
      add(kit.box, mat.timber, tx, y - 0.2, tz, 1.6, 0.8, 0.24);
      people.standing.push({ x: tx, z: tz + 1.1, yaw: Math.PI }, { x: tx + 0.7, z: tz - 1.1, yaw: 0 });
    }
    planks(citadel.plank.from, citadel.plank.to, 8, 6);
  }

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 12, grow: (forest) => crowns.forEach((crown) => crown(forest)), update: (dt, camera, time) => wheel(time) });
}
