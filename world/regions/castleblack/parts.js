// What the Watch builds: timber galleries, houses of black planks on stone feet, engines of war.
import { dice } from '../../builder/maths.js';

export const LIVERY = { coat: '#1d1e21', cape: '#101113', helm: '#3b3c40', order: '#2c2925' };
export const CLOTHS = ['#1b1c1f', '#24221f', '#161719', '#2b2723', '#1f2226', '#312b25', '#191a1d'];
export const rad = (deg) => (deg * Math.PI) / 180;

/** The colours and the workshop are the same for both modules of the castle. */
export const stageOf = (palette, id, terrain, quality, seed) => ({
  id, terrain, quality, seed, snow: 0.8, course: 0.62,
  colours: { stone: palette.stone, dark: palette.stone_dark, trim: '#7f7f80', paving: '#6a6967', roof: palette.roof, timber: palette.timber, wood: palette.wood, banner: palette.banner },
});

/** A straight piece of timber between two points. */
export function beam({ kit, mat, add }, [ax, ay, az], [bx, by, bz], thick = 0.3, material = mat.timber, wide = thick) {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
  const flat = Math.hypot(dx, dz);
  const long = Math.hypot(flat, dy);
  // Boxes stand on their foot, so the beam is a tall box that leans over.
  add(kit.box, material, ax, ay, az, wide, long, thick, { ry: Math.atan2(dx, dz), rx: Math.atan2(flat, dy) });
}

/** A gallery of two floors along the front `a` of a house: posts, planks, rails and a roof that leans on the wall. */
export function gallery(stage, x, z, a, wide, { y, floors = 2, deep = 3, high = 3.6, stair = 0 } = {}) {
  const { kit, mat, add, beside } = stage;
  const at = (u, v) => beside(x, z, a, u, v);
  const posts = Math.max(2, Math.round(wide / 3.4));
  for (let k = 0; k <= posts; k++) {
    const u = (k / posts - 0.5) * (wide - 0.4);
    add(kit.box, mat.timber, at(u, deep)[0], y - 1, at(u, deep)[1], 0.36, floors * high + 1.2, 0.36, { ry: a });
    for (let f = 1; f <= floors; f++) for (const s of [-1, 1]) if (k + s >= 0 && k + s <= posts) beam(stage, [at(u, deep)[0], y + f * high - 1.1, at(u, deep)[1]], [at(u + s * 0.95, deep)[0], y + f * high - 0.15, at(u + s * 0.95, deep)[1]], 0.18);
  }
  for (let f = 1; f < floors; f++) {
    add(kit.box, mat.wood, at(0, deep / 2)[0], y + f * high - 0.22, at(0, deep / 2)[1], wide, 0.22, deep + 0.3, { ry: a });
    for (const h of [0.55, 1.1]) add(kit.box, mat.timber, at(0, deep)[0], y + f * high + h, at(0, deep)[1], wide, 0.12, 0.12, { ry: a });
    const bars = Math.round(wide / 0.9);
    for (let k = 0; k < bars; k++) add(kit.box, mat.wood, at((k + 0.5) / bars * wide - wide / 2, deep)[0], y + f * high, at((k + 0.5) / bars * wide - wide / 2, deep)[1], 0.09, 1.1, 0.09, { ry: a });
  }
  const top = y + floors * high;
  const lean = Math.atan2(1.5, deep + 0.6);
  add(kit.box, mat.roof, at(0, deep / 2 + 0.25)[0], top + 0.55, at(0, deep / 2 + 0.25)[1], wide + 0.8, 0.22, Math.hypot(deep + 0.9, 1.5), { ry: a, rx: lean });
  if (stair) {
    // An open stair at one end.
    const steps = 14;
    for (let k = 0; k < steps; k++) add(kit.box, mat.wood, at(stair * (wide / 2 + 0.3 + (steps - k) * 0.34), deep * 0.55)[0], y + ((k + 1) / steps) * high - 0.14, at(stair * (wide / 2 + 0.3 + (steps - k) * 0.34), deep * 0.55)[1], 0.42, 0.14, 1.6, { ry: a });
    for (const v of [deep * 0.55 - 0.8, deep * 0.55 + 0.8]) beam(stage, [at(stair * (wide / 2 + 5.4), v)[0], y - 0.2, at(stair * (wide / 2 + 5.4), v)[1]], [at(stair * (wide / 2 + 0.3), v)[0], y + high - 0.2, at(stair * (wide / 2 + 0.3), v)[1]], 0.16, mat.timber, 0.3);
  }
}

/** A house of tarred planks on a foot of stone; the ridge runs across `a`. */
export function lodge(stage, x, z, a, w, d, h, { y, foot = 1.6, rise = d * 0.62, chimneys = 1, door = true, lit = 0.5 } = {}) {
  const { kit, mat, add, beside, slit, smoke, torch } = stage;
  const at = (u, v) => beside(x, z, a, u, v);
  add(kit.box, mat.dark, x, y - 3, z, w + 0.7, 3 + foot, d + 0.7, { ry: a });
  add(kit.box, mat.wood, x, y + foot, z, w, h - foot, d, { ry: a });
  add(kit.prism, mat.wood, x, y + h, z, w - 0.3, rise, d, { ry: a });
  kit.gable(mat.roof, { x, y: y + h - 0.25, z, w: w + 1.8, d: d + 2.2, rise: rise + 0.7, ry: a, thick: 0.42 });
  add(kit.box, mat.timber, x, y + h + rise + 0.5, z, w + 2, 0.34, 0.5, { ry: a });
  const bays = Math.max(2, Math.round(w / 4));
  for (const f of [-1, 1]) {
    for (let k = 0; k <= bays; k++) {
      const e = at((k / bays - 0.5) * w, (f * d) / 2);
      add(kit.box, mat.timber, e[0], y + foot, e[1], 0.42, h - foot, 0.42, { ry: a });
      if (k < bays && !(door && f > 0 && k === bays >> 1) && dice(x + k * 7, z + f) < lit + 0.3) {
        for (let q = foot + 0.6; q < h - 1.8; q += 3.4) slit(...[at(((k + 0.5) / bays - 0.5) * w, (f * d) / 2)[0], y + q, at(((k + 0.5) / bays - 0.5) * w, (f * d) / 2)[1]], a + (f > 0 ? 0 : Math.PI), 0.8, 1.5);
      }
    }
    for (const q of [foot + 0.1, h - 0.4]) add(kit.box, mat.timber, at(0, (f * d) / 2)[0], y + q, at(0, (f * d) / 2)[1], w, 0.34, 0.5, { ry: a });
    // Crossed gable boards at the ends of the ridge.
    for (const s of [-1, 1]) beam(stage, [at((f * (w + 1.7)) / 2, s * (d / 2 + 0.9))[0], y + h - 0.5, at((f * (w + 1.7)) / 2, s * (d / 2 + 0.9))[1]], [at((f * (w + 1.7)) / 2, -s * 0.7)[0], y + h + rise + 1.3, at((f * (w + 1.7)) / 2, -s * 0.7)[1]], 0.26);
    slit(at((f * w) / 2, 0)[0], y + h * 0.7, at((f * w) / 2, 0)[1], a + (f * Math.PI) / 2, 0.9, 1.8);
  }
  if (door) {
    const u = ((bays >> 1) + 0.5) / bays * w - w / 2;
    add(kit.box, mat.timber, at(u, d / 2 + 0.1)[0], y - 0.2, at(u, d / 2 + 0.1)[1], 2.3, 3.2, 0.3, { ry: a });
    add(kit.box, mat.metal, at(u, d / 2 + 0.2)[0], y + 0.8, at(u, d / 2 + 0.2)[1], 2, 0.14, 0.3, { ry: a });
    add(kit.box, mat.metal, at(u, d / 2 + 0.2)[0], y + 2.1, at(u, d / 2 + 0.2)[1], 2, 0.14, 0.3, { ry: a });
    torch(at(u + 1.9, d / 2)[0], y + 2.5, at(u + 1.9, d / 2)[1], a, 0.7);
  }
  for (let k = 0; k < chimneys; k++) {
    const e = at((k % 2 ? -1 : 1) * (w / 2 - 1.8), (k % 2 ? -1 : 1) * d * 0.16);
    add(kit.box, mat.stone, e[0], y + h, e[1], 1.5, rise + 1.5, 1.5, { ry: a });
    smoke(e[0], y + h + rise + 1.8, e[1]);
  }
}

/** A trebuchet about 9 long that throws towards `a`, its arm drawn down. */
export function trebuchet(stage, x, y, z, a, size = 1) {
  const { kit, mat, add, beside, shapes } = stage;
  const at = (u, v, h) => [beside(x, z, a, u * size, v * size)[0], y + h * size, beside(x, z, a, u * size, v * size)[1]];
  for (const s of [-1, 1]) {
    beam(stage, at(s * 1.5, -4.2, 0.35), at(s * 1.5, 3.4, 0.35), 0.45 * size);
    for (const v of [-2.4, 2.2]) beam(stage, at(s * 1.5, v, 0.3), at(s * 1, 0, 5.4), 0.34 * size);
    beam(stage, at(s * 1.5, 0, 0.3), at(s * 1, 0, 5.4), 0.34 * size);
  }
  for (const v of [-4, 0, 3.2]) beam(stage, at(-1.7, v, 0.4), at(1.7, v, 0.4), 0.36 * size);
  beam(stage, at(-1.3, 0, 5.3), at(1.3, 0, 5.3), 0.3 * size, mat.metal);
  beam(stage, at(0, 1.9, 6.9), at(0, -5.6, 1.1), 0.4 * size);
  add(kit.box, mat.dark, ...at(0, 2, 4), 1.7 * size, 2.4 * size, 1.5 * size, { ry: a });
  beam(stage, at(-0.6, 1.95, 6.2), at(-0.6, 1.95, 7), 0.12 * size, mat.metal);
  add(shapes.rock(1), mat.stone, ...at(0, -4.4, 0.9), 0.9 * size, 0.9 * size, 0.9 * size);
}
