// The castle: a curtain wall without a corner for the wind to grip, its gate, the one great drum tower that ends in a
// fist of stone, and the yard between them.
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { TREE } from '../../../kings-landing/shared/plants.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { softly } from '../highgarden/parts.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, horn, LIVERY, ovalWall, stag } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 131 } = {}) {
  const { palette: P, castle } = layout;
  const [cx, cz] = castle.at;
  const Y = castle.yard;
  const stage = createStage(THREE, {
    id: 'stormsend-castle', terrain, quality, seed, course: 0.9, moss: 0.9,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#77766f', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, add, beside, people, flames, near } = stage;
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.8 });
  const beast = stag(THREE, kit);
  const WEST = -Math.PI / 2;

  /** A gold banner with the black stag on it. */
  const flag = (x, y, z, a, w, h) => {
    stage.banner(x, y, z, a, w, h);
    const [sx, sz] = beside(x, z, a, 0, 0.62);
    add(beast, painted, sx, y - h * 0.46, sz, w * 0.92, w * 0.92, 0.6, { ry: a, shadow: false });
  };

  // ---------- The curtain wall ----------
  const wall = ovalWall(THREE, kit, { half: castle.half, thick: castle.thick, high: castle.high, yard: Y, gap: 11 });
  for (const [part, m] of [['outer', mat.stone], ['inner', mat.stone], ['walk', mat.paving]]) kit.mesh(wall[part], m, cx, 0, cz);
  const top = Y + castle.high;
  const round = (t, out) => {
    const [x, z] = wall.at(t, out);
    const [nx, nz] = [Math.cos(t) / castle.half[0], Math.sin(t) / castle.half[1]];
    return { x: cx + x, z: cz + z, a: Math.atan2(nx, nz) };
  };
  {
    let gone = 0;
    let last = round(wall.start, 0);
    let count = 0;
    for (let t = wall.start; t < wall.end; t += 0.002) {
      const p = round(t, 0.2);
      gone += Math.hypot(p.x - last.x, p.z - last.z);
      last = p;
      if (gone < 3) continue;
      gone = 0;
      count++;
      add(kit.box, mat.stone, p.x, top + 1.4, p.z, 1.9, 1.7, 1.4, { ry: p.a });
      if (count % 2 === 0) {
        // Water leaves the walk through spouts, and bowmen have their slits.
        const s = round(t, 1.3);
        add(kit.box, mat.dark, s.x, top - 1.5, s.z, 0.5, 0.5, 1.8, { ry: p.a });
        const w = round(t, 1.7);
        near.add(w.x, Y + 14, w.z, (put) => put('box', { x: w.x, y: Y + 13, z: w.z, sx: 0.26, sy: 2.4, sz: 0.5, ry: p.a, color: '#121212' }));
      }
      if (count % 14 === 7) {
        const g = round(t, -3);
        people.standing.push({ x: g.x, z: g.z, y: top + 0.05, yaw: g.a, guard: true });
      }
      if (count % 28 === 14) {
        const b = round(t, -wall.thickAt(t) / 2);
        stage.brazier(b.x, b.z, 1.5, top);
      }
    }
  }
  // Two stairs climb along the inner face.
  for (const from of [1.16, 2.66]) {
    const STEPS = 60;
    for (let k = 0; k < STEPS; k++) {
      const t = Math.PI * from + (k / STEPS) * 0.52 * (from < 2 ? 1 : -1);
      const p = round(t, -wall.thickAt(t) - 2.2);
      add(kit.box, mat.stone, p.x, Y - 1, p.z, 1.35, 1 + ((k + 1) / STEPS) * castle.high, 4.4, { ry: p.a });
    }
  }

  // ---------- The gate ----------
  {
    const [gx, gz] = castle.gate.at;
    const x = gx + 6;
    stage.gatehouse(x, gz, WEST, { y: Y, high: 26, wide: 9, deep: 17, r: 9, towers: 37, flags: false });
    for (const s of [-1, 1]) flag(...((p) => [p[0], Y + 31, p[1]])(beside(x, gz, WEST, s * 15, 11.4)), WEST, 6, 17);
    add(beast, painted, x - 8.9, Y + 18.6, gz, 5.4, 5.4, 1.4, { ry: WEST });
    for (const s of [-1, 1]) {
      stage.brazier(gx - 14, gz + s * 9, 1.5, Y);
      // Posts with banners stand along the last stretch of the road.
      for (let k = 0; k < 4; k++) {
        const [px, pz] = [gx - 34 - k * 24, gz + s * 11];
        const y = terrain.getHeight(px, pz);
        add(shapes.column(8, 0.8), mat.dark, px, y - 1, pz, 2, 3, 2);
        add(kit.cylinder, mat.timber, px, y, pz, 0.3, 13, 0.3);
        flag(px, y + 12.6, pz, WEST, 2.4, 7);
      }
    }
    people.routes.push([[gx - 70, gz - 2], [gx - 10, gz - 2], [gx + 40, gz - 2], [gx + 76, gz - 9]], [[gx - 60, gz + 2], [gx + 20, gz + 2], [gx + 58, gz + 24], [gx + 60, gz + 60]]);
    people.carts.push({ x: gx - 48, z: gz + 4.5, ry: 1.4 }, { x: gx + 34, z: gz - 22, ry: 0.5 });
  }

  // ---------- The drum tower ----------
  const { at: [dx, dz], radius: R, high: H } = castle.drum;
  const T = Y + H;
  const tips = [];
  {
    const profile = [[R + 7, Y - 8], [R + 4.6, Y + 1], [R + 2.4, Y + 6], [R + 0.8, Y + 14], [R, Y + 24], [R - 0.8, Y + 62], [R - 0.6, Y + 82], [R + 1.2, Y + 91], [R + 4.6, Y + 98], [R + 5.4, Y + 101], [R + 5.4, T + 3], [R + 3.6, T + 3], [R + 3.6, T], [0.01, T]];
    /** Half the width of the tower at height `y`. */
    const radiusAt = (y) => {
      const i = profile.findIndex(([, h]) => h > y);
      const [[r0, h0], [r1, h1]] = [profile[i - 1], profile[i]];
      return r0 + ((r1 - r0) * (y - h0)) / (h1 - h0);
    };
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 96);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * R, 0);
    g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(uv.count).fill(1), 1));
    kit.mesh(g, mat.stone, dx, 0, dz);
    const hoop = (y, r, high = 1, m = mat.trim) => add(shapes.column(0), m, dx, y, dz, r * 2, high, r * 2);
    for (const [y, r] of [[Y + 24, R + 0.6], [Y + 45, R + 0.2], [Y + 66, R + 0.1], [Y + 86, R + 0.7]]) hoop(y, r);
    // Corbels carry the head of the tower.
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      add(kit.box, mat.dark, dx + Math.sin(a) * (R + 3.2), Y + 91.5, dz + Math.cos(a) * (R + 3.2), 1.5, 5.4, 3.6, { ry: a });
      if (k % 4) add(kit.box, mat.stone, dx + Math.sin(a) * (R + 4.6), T + 3, dz + Math.cos(a) * (R + 4.6), 2.5, 2.2, 1.7, { ry: a });
    }
    // The fist: sixteen ribs grow out of the wall and close above the roof like fingers.
    const long = [[R, Y + 58, 2, 1], [R + 1.8, Y + 72, 4.2, 4.6], [R + 4.6, Y + 88, 5.4, 7], [R + 7.6, Y + 101, 6, 8.4], [R + 8.4, Y + 115, 5.4, 7.6], [R + 5.6, Y + 129, 3.8, 5.6], [R - 3, Y + 140, 2, 3], [R - 9, Y + 145, 0.2, 0.3]];
    const short = [[R, Y + 74, 1.4, 1], [R + 2, Y + 86, 3, 4], [R + 6, Y + 100, 4, 5.6], [R + 6.8, Y + 111, 3.4, 4.8], [R + 4, Y + 120, 2, 3], [R - 0.5, Y + 126, 0.2, 0.3]];
    // The tips lean in over the roof; they are no roof themselves, so that a dragon has room between them.
    const fingers = [[horn(THREE, kit, long, 0, 5), horn(THREE, kit, long, 5), mat.dark], [horn(THREE, kit, short, 0, 4), horn(THREE, kit, short, 4), mat.stone]];
    tips.push(...fingers.map((f) => f[1]));
    for (let k = 0; k < 16; k++) {
      const [shaft, tip, m] = fingers[k % 2];
      for (const g of [shaft, tip]) add(g, m, dx, 0, dz, 1, 1, 1, { ry: (k / 16) * Math.PI * 2 });
    }
    // Rows of windows; the hall in the middle has tall ones.
    for (let row = 0; row < 11; row++) {
      const y = Y + 13 + row * 7.2;
      if (row === 5 || row === 6) continue;
      for (let k = 0; k < 24; k++) {
        const a = ((k + (row % 2) / 2) / 24) * Math.PI * 2;
        if (row < 3 && Math.abs(Math.atan2(Math.sin(a - WEST), Math.cos(a - WEST))) < 0.34) continue;
        const r = (radiusAt(y) + radiusAt(y + 3.8)) / 2 + 0.12;
        if (dice(row, k) > 0.24) stage.slit(dx + Math.sin(a) * r, y, dz + Math.cos(a) * r, a, 1.3, 3.8);
      }
    }
    for (let k = 0; k < 16; k++) {
      const a = ((k + 0.5) / 16) * Math.PI * 2;
      stage.slit(dx + Math.sin(a) * (radiusAt(Y + 48) + 0.12), Y + 48, dz + Math.cos(a) * (radiusAt(Y + 48) + 0.12), a, 3, 13);
    }
    // The way up to the door.
    const S = 16;
    for (let k = 0; k < S; k++) add(kit.box, mat.paving, dx - R - 6.5 - (S - k) * 0.95, Y - 1, dz, 1, 1 + ((k + 1) / S) * 5.6, 17 - k * 0.2);
    add(kit.box, mat.paving, dx - R - 3, Y - 1, dz, 8, 6.6, 15);
    add(shapes.arch(0.25, 0.42, 0.72, true), mat.trim, dx - R - 1.4, Y + 5.6, dz, 16, 19, 7, { ry: WEST });
    add(shapes.arch(0.3, 0.42, 0.75, true), mat.dark, dx - R - 5.1, Y + 5.6, dz, 11, 15.2, 0.8, { ry: WEST });
    add(kit.box, mat.timber, dx - R - 1.8, Y + 5.6, dz, 0.8, 12.6, 7.6);
    for (const h of [2, 6, 10]) add(kit.box, mat.metal, dx - R - 2.3, Y + 5.6 + h, dz, 0.3, 0.5, 7.4);
    for (const s of [-1, 1]) {
      stage.brazier(dx - R - 9, dz + s * 10.5, 1.8, Y);
      stage.torch(dx - R - 5.2, Y + 11, dz + s * 6.6, WEST, 1.5);
      const a = WEST + s * 0.42;
      flag(dx + Math.sin(a) * (R + 0.9), Y + 43, dz + Math.cos(a) * (R + 0.9), a, 8.5, 25);
      people.standing.push({ x: dx - R - 7, z: dz + s * 5, y: Y + 5.6, yaw: WEST, guard: true });
    }
    flag(dx + R + 0.9, Y + 43, dz, -WEST, 8.5, 25);
    // On the roof: a fire for the ships, and a stair house.
    add(shapes.column(8, 0.85), mat.dark, dx + 25, T, dz, 13, 3, 13);
    add(shapes.column(8, 1.3), mat.metal, dx + 25, T + 3, dz, 7, 2.6, 7);
    add(kit.cylinder, mat.embers, dx + 25, T + 5.3, dz, 7.6, 0.3, 7.6, { shadow: false });
    for (let k = 0; k < 4; k++) flames.push([dx + 25 + Math.sin(k * 1.571) * (k ? 1.6 : 0), T + 5.6, dz + Math.cos(k * 1.571) * (k ? 1.6 : 0), k ? 1.7 : 2.8]);
    stage.smoke(dx + 25, T + 9, dz, { rise: 46, drift: [70, 26], size: [4, 26], count: 12 });
    stage.tower(dx + 9, dz + 26, 4, T, 9, { n: 8, top: 'cone', foot: 0.5, batter: 1, lit: false });
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + 0.4;
      people.standing.push({ x: dx + Math.sin(a) * (R + 1.4), z: dz + Math.cos(a) * (R + 1.4), y: T, yaw: a, guard: true });
    }
  }

  // ---------- The yard ----------
  /** Along the inner face of the wall: a house with its back to it. */
  const lean = (t, w, d, h, options) => {
    const p = round(Math.PI * t, -wall.thickAt(Math.PI * t) - d / 2 - 3.4);
    stage.hall(p.x, p.z, p.a + Math.PI, w, d, h, { y: Y, ...options });
    return { ...p, a: p.a + Math.PI };
  };
  {
    // Stables, barracks, armoury and kitchen to the north; smithy and granary to the south.
    const stables = lean(1.4, 30, 9, 4.6, { rise: 5.4, bays: 6, chimneys: 0, material: mat.wood });
    for (let k = 0; k < 5; k++) stage.woodpile(...beside(stables.x, stables.z, stables.a, -11 + k * 5.4, 6), stables.a, 2.6);
    lean(1.53, 26, 11, 9, { bays: 5 });
    lean(1.655, 22, 10, 7, { bays: 4 });
    lean(2.345, 24, 11, 8, { bays: 4, chimneys: 3 });
    const smithy = lean(2.79, 16, 9, 4.8, { rise: 5, bays: 3 });
    const [ax, az] = beside(smithy.x, smithy.z, smithy.a, 3, 7);
    stage.brazier(ax, az, 1.6, Y);
    add(kit.box, mat.metal, ax + 2.4, Y, az, 1.3, 1, 0.6, { ry: smithy.a });
    for (const u of [-1.6, 1.8]) people.standing.push({ x: ax + u, z: az + 1.7, yaw: u });
    const store = round(Math.PI * 1.78, -wall.thickAt(Math.PI * 1.78) - 9);
    stage.tower(store.x, store.z, 6.4, Y, 14, { top: 'cone', foot: 2, pitch: 1.5 });
    // The sept: seven sides, seven windows.
    const [sx, sz] = [124, 54];
    stage.tower(sx, sz, 8, Y, 13, { n: 7, a: -2.5, top: 'cone', foot: 3, material: mat.trim, pitch: 1.7, lit: false });
    for (let k = 0; k < 7; k++) {
      const a = -2.5 + (k / 7) * Math.PI * 2;
      const [wx, wz] = [sx + Math.sin(a) * 7.35, sz + Math.cos(a) * 7.35];
      if (k) stage.slit(wx, Y + 3.4, wz, a, 1.8, 7.4);
      else add(kit.box, mat.timber, wx, Y, wz, 2.8, 4.6, 0.6, { ry: a });
    }
    stage.well(204, -72, Y);
    for (const [x, z, n] of [[108, -44, 6], [112, 34, 5], [150, -66, 5], [104, -34, 4], [186, -58, 6]]) stage.crates(x, z, n);
    for (const [x, z, n] of [[116, -48, 6], [176, -62, 4], [106, 42, 5]]) stage.barrels(x, z, n);
    for (const [x, z] of [[118, -16], [118, 16], [166, -30], [170, 32]]) stage.brazier(x, z, 1.3, Y);
    // Men at arms at practice.
    for (let k = 0; k < 6; k++) {
      const [x, z] = [150 + (k % 3) * 6, -46 + Math.floor(k / 3) * 7];
      add(kit.cylinder, mat.timber, x, Y, z, 0.24, 2.2, 0.24);
      add(kit.box, mat.wood, x, Y + 1.4, z, 1.3, 0.2, 0.2, { ry: k });
      people.standing.push({ x: x + 1.5, z: z + 0.4, yaw: -1.4, guard: k % 2 === 0 });
    }
    people.routes.push([[96, -20], [130, -52], [176, -70], [214, -66]], [[100, 18], [140, 26], [186, 48], [226, 66]], Array.from({ length: 13 }, (_, k) => [dx + Math.sin(k * 0.5236) * (R + 10), dz + Math.cos(k * 0.5236) * (R + 10)]));
  }
  // The godswood, small and sheltered: the only place here without wind.
  const grow = plantWeirwood(THREE, stage, { x: 172, z: 68, yaw: 2.6, size: 1.05, mood: 'angry', foot: Y, seed: 17, count: 240 });
  for (let k = 0; k < 9; k++) {
    const a = k * 0.72 + 0.2;
    stage.trees.push({ x: 172 + Math.sin(a) * 18, z: 68 + Math.cos(a) * 17, size: 0.5 + 0.2 * dice(k, 3), kind: k % 3 ? TREE.oak : TREE.birch });
  }

  const birds = [ravens(THREE, kit, [dx, Y + 128, dz], 40, 62), ravens(THREE, kit, [350, 30, 40], 70, 190, '#e4e6e4')];
  const module = stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 11, grow,
    update(dt, camera, time) {
      for (const fly of birds) fly(time);
    },
  });
  softly([], tips, module);
  return module;
}
