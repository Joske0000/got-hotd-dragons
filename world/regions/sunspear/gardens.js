// The garden palace on the beach with its pools, the riding ground of the desert horsemen, and groves of dates and
// blood oranges that live on narrow channels.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { fountain, tent } from '../highgarden/parts.js';
import { CLOTHS, createSouth, LIVERY, pond, sunspear } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 83 } = {}) {
  const { palette: P, gardens, field, groves } = layout;
  const stage = createStage(THREE, {
    id: 'sunspear-gardens', terrain, quality, seed, course: 0.6,
    colours: { stone: P.marble, dark: '#c99f8a', trim: P.marble_trim, paving: '#ebcdb8', roof: P.roof, timber: P.timber, wood: '#94714a', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, people, trees } = stage;
  mat.stone = kit.clay({ color: P.marble }, { size: 12, weather: 0.2 });
  mat.trim = kit.clay({ color: P.marble_trim }, { size: 12, weather: 0.1 });
  mat.gilt = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.28 });
  mat.open = kit.material({ color: '#4a2f22' });
  mat.spray = kit.material({ color: '#e6f4f5', roughness: 0.2 });
  const tile = kit.material({ color: P.tile, roughness: 0.3 });
  const water = pond(kit);
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.7 });
  const cloth = kit.material({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.9 });
  const sun = sunspear(THREE, kit);
  const { hall } = createSouth(THREE, stage, { tile, dome: kit.clay({ color: '#fbe6d2' }, { size: 9 }) });

  const pool = (x, z, w, d, y) => {
    add(kit.box, mat.trim, x, y - 1, z, w + 2.4, 1.5, d + 2.4);
    add(kit.box, tile, x, y - 1, z, w + 0.8, 1.56, d + 0.8);
    add(kit.box, water, x, y - 1, z, w, 1.6, d, { shadow: false });
  };

  // ---------- The Water Gardens ----------
  {
    const { at: [x, z], top: y, low } = gardens;
    const E = Math.PI / 2;
    hall(x - 74, z, E, 112, 20, 13, { y, domes: 5, floors: 2 });
    for (const s of [-1, 1]) {
      hall(x - 18, z + s * 72, s > 0 ? Math.PI : 0, 86, 13, 9, { y, domes: 3, open: true });
      stage.tower(x + 30, z + s * 72, 5, y, 17, { n: 8, top: 'crown', foot: 4 });
      add(shapes.dome('pointed'), tile, x + 30, y + 17.3, z + s * 72, 9, 7, 9);
    }
    pool(x + 4, z, 66, 26, y);
    for (const s of [-1, 1]) {
      pool(x - 12, z + s * 36, 40, 15, y);
      pool(x + 34, z + s * 36, 22, 15, y);
    }
    fountain(stage, water, x + 4, z, y + 0.4, 9);
    for (const s of [-1, 1]) fountain(stage, water, x - 12, z + s * 36, y + 0.4, 6);
    for (let u = -26; u <= 34; u += 6) for (const s of [-1, 1]) {
      // Thin jets in two rows.
      add(kit.cylinder, mat.spray, x + u, y + 0.5, z + s * 9.5, 0.1, 2.4, 0.1, { shadow: false });
      add(kit.cone, mat.spray, x + u, y + 2.4, z + s * 9.5, 0.7, -0.8, 0.7, { shadow: false });
    }
    // Falls from the upper terrace to the lower pools, and steps on to the beach.
    for (const s of [-1, 0, 1]) {
      const pz = z + s * 48;
      pool(x + 116, pz, 26, 34, low);
      add(kit.box, mat.trim, x + 95, low - 2, pz, 3, y - low + 2.5, 9);
      add(kit.box, water, x + 96.7, low, pz, 0.4, y - low + 0.4, 7, { shadow: false });
      add(kit.box, mat.spray, x + 97.4, low + 0.5, pz, 1.4, 0.5, 7.4, { shadow: false });
    }
    for (let v = -84; v <= 84; v += 4.2) {
      if ([-48, 0, 48].every((c) => Math.abs(v - c) > 5.4)) {
        add(shapes.column(8, 0.8), mat.trim, x + 94.6, y, z + v, 0.5, 1.1, 0.5);
        add(kit.box, mat.trim, x + 94.6, y + 1.1, z + v, 0.7, 0.3, 4.3);
      }
    }
    for (const s of [-24, 24]) for (let k = 0; k < 8; k++) add(kit.box, mat.trim, x + 95.5 + k * 0.9, low - 2, z + s, 1, y - low + 1.7 - k * 0.42, 9);
    // Blood oranges, cypresses and palms between the waters.
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) {
      const tx = x - 38 + k * 14.5;
      for (const [v, kind, size] of [[20.6, TREE.orchard, 0.8], [52, k % 3 ? TREE.orchard : TREE.palm, 0.9]]) {
        if (v > 50 && tx > x + 22 && tx < x + 40) continue;
        trees.push({ x: tx, z: z + s * v, kind, size });
        add(shapes.hoop(8), tile, tx, y - 0.3, z + s * v, 2.8, 0.8, 2.8);
        stage.near.add(tx, y, z + s * v, (put, r) => {
          for (let i = 0; i < 9 && kind === TREE.orchard; i++) put('tun', { x: tx + r.range(-0.95, 0.95), y: y + r.range(2.3, 3.3), z: z + s * v + r.range(-0.95, 0.95), sx: 0.15, sy: 0.15, sz: 0.15, color: r.pick(['#d9541e', '#c83a1a', '#e2812a']) });
        });
      }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const [tx, tz] = [x + 74, z + s * (14 + k * 24)];
      for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) add(kit.cylinder, mat.trim, tx + a, y, tz + b, 0.22, 3.8, 0.22);
      add(shapes.roof(4), cloth, tx, y + 3.7, tz, 9.8, 2.4, 9.8, { ry: Math.PI / 4, color: CLOTHS[(k + (s > 0 ? 3 : 0)) % CLOTHS.length] });
      people.standing.push({ x: tx, z: tz, y, yaw: 1.6 }, { x: tx + 1.2, z: tz + 0.8, y, yaw: -1 });
    }
    people.routes.push([[x - 58, z - 26], [x + 60, z - 26], [x + 60, z + 26], [x - 58, z + 26], [x - 58, z - 26]], [[x + 86, z - 76], [x + 86, z + 76]]);
    // Its gate towards the road.
    stage.gatehouse(x - 98, z - 72, -E, { y: ground(x - 98, z - 72), high: 21, wide: 10.5, deep: 9, r: 5, towers: 25 });
    for (const s of [-1, 1]) add(shapes.dome('pointed'), mat.gilt, x - 98 - 1.1, ground(x - 98, z - 72) + 25.3, z - 72 + s * 11.9, 8, 6, 8);
  }

  // ---------- The riding ground ----------
  {
    const { at: [x, z], radius: r } = field;
    const y = ground(x, z);
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2;
      const p = [x + Math.sin(a) * (r - 6), z + Math.cos(a) * (r - 6)];
      if (Math.abs(p[1] - z) < 14) continue;
      add(kit.cylinder, mat.timber, p[0], ground(...p) - 0.4, p[1], 0.26, 1.9, 0.26);
      add(kit.box, mat.wood, p[0], ground(...p) + 1.1, p[1], (r * 6.283) / 72, 0.16, 0.12, { ry: a });
      if (k % 9 === 0) {
        add(kit.cylinder, mat.timber, p[0], ground(...p), p[1], 0.3, 13, 0.3);
        stage.banner(p[0], ground(...p) + 12.6, p[1], a + Math.PI, 2.2, 6.4);
        add(sun, painted, p[0] - Math.sin(a) * 0.9, ground(...p) + 9.6, p[1] - Math.cos(a) * 0.9, 1.9, 1.9, 1, { ry: a + Math.PI });
      }
    }
    const colours = [['#d9661c', '#f0ddb0'], ['#b8301f', '#e2b04a'], ['#2f8f94', '#efe0bd']].map(([a, b]) => tent(THREE, kit, a, b));
    for (let k = 0; k < 22; k++) {
      const a = 2.3 + k * 0.12 + 0.05 * (k % 2);
      const out = r + 16 + (k % 3) * 13;
      const p = [x + Math.sin(a) * out, z + Math.cos(a) * out];
      const size = k % 5 ? random.range(5.5, 8) : 12;
      add(colours[k % 3], painted, p[0], ground(...p) - 0.2, p[1], size, size * 0.85, size);
      if (k % 2) people.standing.push({ x: p[0] + size * 0.7, z: p[1], yaw: a }, { x: p[0] + size * 0.7 + 1, z: p[1] + 0.8, yaw: a + 2 });
      if (k % 4 === 0) stage.brazier(p[0] - size * 0.8, p[1] + 2, 1);
    }
    people.routes.push(Array.from({ length: 25 }, (_, k) => [x + Math.sin(k * 0.2618) * (r - 12), z + Math.cos(k * 0.2618) * (r - 12)]));
    stage.well(x + r + 14, z + 20, ground(x + r + 14, z + 20));
    people.standing.push({ x, z, y, yaw: 1 });
  }

  // ---------- Groves ----------
  groves.forEach(({ at: [x, z], size: [w, d], turn_deg: turn }, i) => {
    const a = -(turn * Math.PI) / 180;
    const { edge } = edgeOf({ at: [x, z], size: [w, d], turn_deg: turn });
    for (let u = -w / 2 + 6; u < w / 2 - 3; u += 8.6) for (let v = -d / 2 + 6; v < d / 2 - 3; v += 11.5) {
      const [px, pz] = beside(x, z, a, u + random.range(-1.6, 1.6), v + random.range(-1.6, 1.6));
      if (edge(px, pz) < 2) continue;
      trees.push({ x: px, z: pz, kind: (Math.floor(v / 23) + i) % 2 ? TREE.palm : TREE.orchard, size: random.range(0.75, 1.1) });
    }
    for (let v = -d / 2 + 11.75; v < d / 2 - 6; v += 23) for (let u = -w / 2 + 5; u < w / 2 - 4; u += 10) {
      const [px, pz] = beside(x, z, a, u + 5, v);
      const y = ground(px, pz);
      add(kit.box, mat.dark, px, y - 0.5, pz, 10.2, 0.62, 1.9, { ry: a, shadow: false });
      add(kit.box, water, px, y - 0.5, pz, 10.2, 0.68, 1.1, { ry: a, shadow: false });
    }
    stage.well(...beside(x, z, a, -w / 2 - 6, 0));
  });

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 16 });
}
