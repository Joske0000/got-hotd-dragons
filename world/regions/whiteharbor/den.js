// What was here long before the white city: the black den of wolves with a heart tree growing through it, and the ring
// fort on the rock of the seals.
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { plantWeirwood } from '../../builder/weirwood.js';
import { CLOTHS, gridOf, LIVERY, merman, seal } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 101 } = {}) {
  const { palette: P, den, seal_rock: rock } = layout;
  const stage = createStage(THREE, {
    id: 'whiteharbor-den', terrain, quality, seed, course: 1.1, moss: 2.4,
    colours: { stone: P.old, dark: P.old_shade, trim: '#5b5b59', paving: '#6d6b66', roof: '#3a4046', timber: '#4a3d32', wood: '#6d5d4c', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, ground, tower, people } = stage;
  const { sea, east, place } = gridOf(layout);
  const plaster = ['#d9d7cf', '#cfccc2', '#e2e0d8', '#c4c1b7'].map((color) => kit.clay({ color }));
  const caps = ['#4a525a', '#3f474e', '#5b5750', '#48504f'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  const field = kit.masonry({ color: '#77756c' }, { course: 1.4, weather: 1.5, moss: 2.6 });
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  const wet = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.32 });
  const emblem = merman(THREE, kit);

  // ---------- The den of wolves ----------
  let grow;
  {
    const { at: [x, z], top: y, radius: R } = den;
    const spot = (deg, r) => [x + Math.sin((deg * Math.PI) / 180) * r, z + Math.cos((deg * Math.PI) / 180) * r];
    const ring = [12, 62, 118, 165, 214, 262, 318].map((deg, k) => spot(deg, R - 3 * dice(k, 2)));
    const toCity = Math.atan2(place(-110, 90)[0] - x, place(-110, 90)[1] - z);
    const gate = [x + Math.sin(toCity) * (R - 4), z + Math.cos(toCity) * (R - 4)];
    stage.curtain(ring, { base: y, high: 14, thick: 5, foot: 15, guard: 40, gaps: [{ at: gate, r: 8 }] });
    add(shapes.arch(0.24, 0.3, 0.52, true), mat.stone, ...[gate[0], y - 1, gate[1]], 15, 20, 8, { ry: toCity });
    for (const u of [-1.6, 0, 1.6]) add(kit.box, mat.metal, ...[beside(...gate, toCity, u, 0)[0], y + 3, beside(...gate, toCity, u, 0)[1]], 0.2, 7, 0.2, { ry: toCity });
    ring.forEach(([tx, tz], k) => {
      const broken = k === 2 || k === 5;
      const h = broken ? 17 : 22 + 8 * dice(k, 6);
      tower(tx, tz, 5.6 + dice(k, 7), y, h, { top: broken ? 'broken' : k % 3 ? 'crown' : 'both', foot: 16, bands: 40, batter: 1.2 });
      if (broken) for (let i = 0; i < 9; i++) add(kit.box, mat.stone, tx + Math.sin(i * 0.7) * 5.2, y + h - 0.4, tz + Math.cos(i * 0.7) * 5.2, 2.8, 0.8 + 5 * dice(i, k), 1.4, { ry: i * 0.7 });
    });
    // The old hall without a roof: gables and window holes, and limbs of the heart tree growing out of them.
    const a = toCity + 1.2;
    const [hx, hz] = beside(x, z, a, -2, -6);
    for (const s of [-1, 1]) {
      const [gx, gz] = beside(hx, hz, a, s * 14, 0);
      add(shapes.arch(0.12, 0.44, 0.62, true), mat.stone, gx, y - 1, gz, 15, 14, 1.8, { ry: a + 1.571 });
      add(kit.prism, mat.stone, gx, y + 13, gz, 1.8, 8, 15, { ry: a });
      for (let k = 0; k < 4; k++) add(shapes.arch(0.22, 0.4, 0.66, true), mat.stone, ...[beside(hx, hz, a, -10.5 + k * 7, s * 7.2)[0], y - 1, beside(hx, hz, a, -10.5 + k * 7, s * 7.2)[1]], 7.1, 9 + 5 * dice(k, s + 2), 1.6, { ry: a });
    }
    grow = plantWeirwood(THREE, stage, { x: hx, z: hz, yaw: toCity, size: 1.45, mood: 'angry', foot: y, seed: 13, count: 340 });
    tower(...beside(x, z, a, 14, 14), 7.4, y, 36, { n: 4, a, top: 'both', foot: 6, bands: 40, pitch: 1.7 });
    for (const [u, v] of [[-10, 14], [4, 18]]) stage.brazier(...beside(x, z, a, u, v), 1.2, y);
    // Hovels lean against its foot.
    for (let k = 0; k < 7; k++) {
      const b = toCity + (k < 3 ? -0.75 : 0.45) + (k % 3) * 0.24 * (k < 3 ? -1 : 1);
      const [px, pz] = [x + Math.sin(b) * (R + 12), z + Math.cos(b) * (R + 12)];
      const h = ground(px, pz);
      if (h < 2.8) continue;
      add(kit.box, plaster[k % 4], px, h - 1.5, pz, 6, 5.4, 5.4, { ry: b });
      add(kit.box, caps[k % 4], px, h + 4.6, pz, 7, 0.3, 7.4, { ry: b, rx: 0.42 });
      add(kit.box, mat.timber, ...[beside(px, pz, b, 0.8, 2.75)[0], h, beside(px, pz, b, 0.8, 2.75)[1]], 1.1, 2, 0.2, { ry: b });
    }
  }

  // ---------- The rock of the seals ----------
  {
    const { at: [x, z], top: y, radius: R, skerries } = rock;
    // Ring of rough old stones, half fallen, with new works behind it.
    const n = 26;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283;
      const r = R - 13;
      const h = 4 + 5 * dice(k, 1) - (k % 9 === 4 ? 3 : 0);
      add(kit.box, field, x + Math.sin(a) * r, y - 5, z + Math.cos(a) * r, (r * 6.283) / n + 0.4, h + 5, 3.6, { ry: a });
      add(kit.box, field, x + Math.sin(a) * r, y + h - 0.2, z + Math.cos(a) * r, 2.2, 0.8 + dice(k, 2), 3.2, { ry: a + 0.1 });
      if (k % 5 === 0) people.standing.push({ x: x + Math.sin(a) * (r - 3), z: z + Math.cos(a) * (r - 3), y, yaw: a, guard: true });
    }
    const T = tower(x, z, 7, y, 23, { top: 'crown', foot: 6, material: field, batter: 1.22 });
    add(shapes.column(8, 1.25), mat.metal, x, T + 0.4, z, 4, 1.6, 4);
    stage.flames.push([x, T + 1.8, z, 1.6]);
    stage.banner(...[beside(x, z, sea, 0, 7)[0], y + 20, beside(x, z, sea, 0, 7)[1]], sea, 4, 12);
    add(emblem, painted, ...[beside(x, z, sea, 0, 7.7)[0], y + 15, beside(x, z, sea, 0, 7.7)[1]], 3.8, 3.8, 1.2, { ry: sea });
    stage.hall(...beside(x, z, sea, 14, -6), east, 14, 6.4, 3.6, { y, rise: 4, material: field, bays: 2, chimneys: 1 });
    // Scorpions and catapults behind the ring.
    for (let k = 0; k < 6; k++) {
      const a = sea + (k - 2.5) * 0.62;
      const [px, pz] = [x + Math.sin(a) * (R - 19), z + Math.cos(a) * (R - 19)];
      add(kit.box, mat.timber, px, y, pz, 1.6, 1.4, 3.4, { ry: a });
      add(kit.box, mat.wood, px, y + 1.7, pz, 0.5, 0.4, 5.4, { ry: a, rx: -0.18 });
      add(kit.box, mat.timber, ...[beside(px, pz, a, 0, 2)[0], y + 2, beside(px, pz, a, 0, 2)[1]], 5, 0.3, 0.4, { ry: a });
    }
    // Seals by the hundred on every ledge near the water.
    const animal = seal(THREE, kit);
    const coats = ['#6f6a62', '#8a837a', '#4d4a46', '#a39a8c', '#5f5b55'];
    let count = 0;
    for (let k = 0; k < 2600 && count < 170; k++) {
      const [cx, cz, r] = k % 3 ? [x, z, 78] : [...skerries[k % 4][0], skerries[k % 4][1] + 9];
      const [a, d] = [random() * 6.283, Math.sqrt(random()) * r];
      const [px, pz] = [cx + Math.sin(a) * d, cz + Math.cos(a) * d];
      const h = ground(px, pz);
      const slope = Math.max(Math.abs(ground(px + 1, pz) - h), Math.abs(ground(px, pz + 1) - h));
      if (h < 0.9 || h > 6 || slope > 0.5) continue;
      const size = random.range(1, 1.7);
      add(animal, wet, px, h - 0.05, pz, size, size, size, { ry: random() * 6.283, color: coats[count % 5] });
      count++;
    }
    for (let k = 0; k < 70; k++) {
      const a = random() * 6.283;
      const [px, pz] = [x + Math.sin(a) * random.range(60, 90), z + Math.cos(a) * random.range(60, 90)];
      const h = ground(px, pz);
      if (h < -7) continue;
      const size = random.range(2.5, 7);
      add(shapes.rock(k), field, px, Math.max(h, -2), pz, size, size * 0.7, size, { ry: k });
    }
  }

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 6, grow });
}
