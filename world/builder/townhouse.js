// Houses of a great old city: two to four floors of stone, some with timbered upper floors that lean out over the
// street, stepped gables, dormers, stair turrets, arched doors and shops below. homes.js lines the streets with them
// when a town asks for `style: 'city'`.
import { dice } from './maths.js';

export function createTownhouse(THREE, stage, { colours = {}, timbered = 0.28, shops = 0.3, washed = false, pitch = [0.62, 0.24], steps = 0.42 } = {}) {
  const { kit, mat, add, beside, near, shapes, pane } = stage;
  const C = {
    walls: ['#efe3c8', '#e0d2b2', '#f5ecd9', '#d6c8a8', '#ead4aa', '#dcd6c8'],
    plaster: ['#e6dcc6', '#d9c7a0', '#d7cfc0', '#cdb893', '#dcc4ab'],
    roofs: ['#7d8b95', '#6a7780', '#8d9a94', '#8a8078', '#a5765c', '#b58466', '#7f8f7a'],
    doors: ['#64786c', '#85594e', '#66757f', '#8a7050', '#6e6860'],
    ...colours,
  };
  // Blocks of stone, or stone under a coat of whitewash.
  const ashlar = washed ? kit.clay({ color: 0xffffff }, { weather: 0.45 }) : kit.masonry({ color: 0xffffff }, { course: 0.34, weather: 0.6 });
  // Leaded panes catch the sky by day and glow at night.
  const leaded = kit.glow({ color: '#3a3f3f', emissive: '#ffa552', roughness: 0.2, metalness: 0.1 });
  const slates = kit.roofing({ color: 0xffffff, side: THREE.DoubleSide }, { size: 4.5 });

  /** `low` and `y` are the lowest ground below the house and its ground floor; the front looks towards `a`. */
  return function townhouse(x, z, a, w, d, { low, y, floors = 2, smoke = 0.12, sign = false }) {
    const roll = (k) => dice(Math.round(x * 3) + k * 7, Math.round(z * 3) + k);
    const pick = (list, k) => list[Math.floor(roll(k) * list.length)];
    const at = (u, v) => beside(x, z, a, u, v);
    const put = (geometry, material, u, h, v, sx, sy, sz, extra = {}) => add(geometry, material, at(u, v)[0], h, at(u, v)[1], sx, sy, sz, { ry: a, ...extra });
    const tone = pick(C.walls, 1);
    const wood = roll(2) < timbered && floors > 1;
    const first = 3.5;
    const high = 3;
    put(kit.box, mat.dark, 0, low - 1.6, 0, w + 0.5, y - low + 2.3, d + 0.5);
    const stoneTo = wood ? first : first + (floors - 1) * high;
    put(kit.box, ashlar, 0, y, 0, w, stoneTo, d, { color: tone });
    const top = y + first + (floors - 1) * high;
    let [W, D] = [w, d];
    if (wood) {
      [W, D] = [w + 0.1, d + 1];
      put(kit.box, mat.plain, 0, y + first, 0, W, top - y - first, D, { color: pick(C.plaster, 3) });
      for (let f = 1; f < floors; f++) for (const s of [-1, 1]) {
        const h = y + first + (f - 1) * high;
        put(kit.box, mat.timber, 0, h - 0.1, (s * D) / 2, W + 0.16, 0.3, 0.18);
        put(kit.box, mat.timber, 0, h + high - 0.28, (s * D) / 2, W + 0.16, 0.26, 0.16);
        const n = Math.max(2, Math.round(W / 2.2));
        for (let i = 0; i <= n; i++) put(kit.box, mat.timber, (i / n - 0.5) * W, h, (s * D) / 2, 0.22, high, 0.17);
      }
    } else for (let f = 1; f < floors; f++) put(kit.box, mat.trim, 0, y + first + (f - 1) * high - 0.12, 0, W + 0.24, 0.24, D + 0.24, { color: tone });

    // Narrow houses turn their gable to the street.
    const gabled = w < d * 1.12 && roll(4) < 0.75;
    const ry = gabled ? a + Math.PI / 2 : a;
    const [L, S] = gabled ? [D, W] : [W, D];
    const rise = S * (pitch[0] + pitch[1] * roll(5));
    const roof = pick(C.roofs, 6);
    const stepped = !wood && roll(7) < steps;
    add(kit.prism, wood ? mat.plain : ashlar, x, top, z, L - 0.1, rise, S, { ry, color: wood ? pick(C.plaster, 3) : tone });
    kit.gable(slates, { x, y: top - 0.2, z, w: stepped ? L - 0.5 : L + 0.8, d: S + 0.9, rise: rise + 0.35, ry, thick: 0.26, color: roof });
    if (stepped) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const [px, pz] = beside(x, z, ry, s * (L / 2 - 0.12), 0);
      add(kit.box, ashlar, px, top + (k * rise) / 4 - 0.1, pz, 0.6, rise / 4 + 0.75, S * (1 - k * 0.245) + 0.35, { ry, color: tone });
    }

    // Chimneys at the ends of the ridge, with pots.
    for (const s of roll(8) < 0.45 ? [-1, 1] : [roll(9) < 0.5 ? -1 : 1]) {
      const [px, pz] = beside(x, z, ry, s * (L / 2 - 0.9), S * 0.16 * s);
      add(kit.box, ashlar, px, top, pz, 1.1, rise + 1.7, 1.6, { ry, color: tone });
      for (const v of [-0.4, 0.4]) add(kit.cylinder, mat.plain, ...[beside(px, pz, ry, 0, v)[0], top + rise + 1.7, beside(px, pz, ry, 0, v)[1]], 0.36, 0.7, 0.36, { color: '#a06a4c', shadow: false });
      if (dice(px, pz) < smoke) stage.smoke(px, top + rise + 2.4, pz, { count: 7 });
    }
    // Dormers in the slope that looks at the street.
    if (!gabled && w > 8) for (const u of w > 11 ? [-w * 0.27, w * 0.27] : [0]) {
      put(kit.box, mat.plain, u, top + rise * 0.12, D * 0.3, 1.5, 1.7, D * 0.26, { color: pick(C.plaster, 3) });
      kit.gable(slates, { x: at(u, D * 0.3)[0], y: top + rise * 0.12 + 1.6, z: at(u, D * 0.3)[1], w: D * 0.26 + 0.6, d: 2.1, rise: 1.1, ry: a + Math.PI / 2, thick: 0.18, color: roof });
      put(kit.box, leaded, u, top + rise * 0.12 + 0.4, D * 0.43, 0.85, 1.05, 0.12, { shadow: false });
    }
    // A stair turret at a corner of the grander ones.
    if (!wood && floors > 2 && roll(10) < 0.3) {
      const s = roll(11) < 0.5 ? -1 : 1;
      const [px, pz] = at((s * w) / 2, d / 2 - 0.4);
      const tall = top - low + 3.4;
      add(shapes.column(0), ashlar, px, low - 1, pz, 3, tall, 3, { color: tone });
      add(shapes.column(0), mat.trim, px, low + tall - 1.3, pz, 3.4, 0.4, 3.4);
      add(shapes.roof(0), slates, px, low + tall - 1, pz, 4, 4.6, 4, { color: roof });
    }

    // Doors, shops and windows.
    const n = Math.max(2, Math.round(w / 2.7));
    const doorAt = Math.floor(roll(12) * n);
    const shop = roll(13) < shops;
    const openings = [];
    for (const f of [1, -1]) for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * (w - 0.6);
      const b = f > 0 ? a : a + Math.PI;
      if (f > 0 && i === doorAt) {
        put(pane, mat.trim, u, y - 0.1, d / 2, 1.75, 2.75, 0.22);
        put(pane, mat.plain, u, y - 0.1, d / 2, 1.3, 2.45, 0.34, { color: pick(C.doors, 14) });
        put(kit.box, mat.paving, u, low - 0.7, d / 2 + 0.7, 2, y - low + 0.5, 1);
      } else if (f > 0 && shop) {
        put(pane, mat.trim, u, y + 0.35, d / 2, 2.1, 2.7, 0.2);
        put(pane, leaded, u, y + 0.5, d / 2, 1.7, 2.35, 0.3, { shadow: false });
      } else if (roll(i * 2 + f + 20) > 0.16) {
        put(pane, leaded, u, y + 1, (f * d) / 2, 0.95, 1.75, 0.2, { shadow: false });
        openings.push([u, y + 1, (f * d) / 2, b, 1.75, 0]);
      }
      for (let k = 1; k < floors; k++) {
        const h = y + first + (k - 1) * high + 0.85;
        put(wood ? kit.box : pane, leaded, u, h, (f * D) / 2, 0.85, 1.45, 0.22, { shadow: false });
        openings.push([u, h, (f * D) / 2, b, 1.45, k]);
      }
    }
    // Some light from the sides, where no neighbour stands in the way.
    for (const s of [-1, 1]) for (let k = 1; k < floors; k++) for (const v of [-0.24, 0.24]) if (roll(30 + k * 3 + s + v * 9) < 0.42) {
      const [px, pz] = at((s * W) / 2, v * d);
      add(pane, leaded, px, y + first + (k - 1) * high + 0.85, pz, 0.75, 1.4, 0.2, { ry: a + (s * Math.PI) / 2, shadow: false });
    }
    const loft = gabled ? [[0, top + rise * 0.2, D / 2 + (stepped ? 0.12 : 0), a]] : [];
    for (const [u, h, v] of loft) put(pane, leaded, u, h, v, 0.8, 1.4, 0.3, { shadow: false });
    if (sign || shop) {
      put(kit.box, mat.timber, w * 0.36, y + 3.1, d / 2 + 0.8, 0.12, 0.12, 1.6);
      put(kit.box, mat.plain, w * 0.36, y + 2.05, d / 2 + 1, 0.09, 1, 1, { color: pick(['#8c6a3e', '#3f5a70', '#7a3a30', '#4d6a45'], 15) });
    }

    near.add(x, y + 2, z, (lay, r) => {
      const leaf = pick(C.doors, 16);
      const boxes = roll(17) < 0.45;
      for (const [u, h, v, b, tall, floor] of openings) {
        const [px, pz] = at(u, v);
        const side = (s, out) => beside(px, pz, b, s, out);
        lay('box', { x: side(0, 0.14)[0], y: h - 0.16, z: side(0, 0.14)[1], sx: 1.3, sy: 0.16, sz: 0.34, ry: b, color: '#d9cfba' });
        for (const s of [-1, 1]) lay('box', { x: side(s * 0.72, 0.1)[0], y: h, z: side(s * 0.72, 0.1)[1], sx: 0.46, sy: tall * 0.86, sz: 0.07, ry: b, color: leaf });
        lay('box', { x: side(0, 0.12)[0], y: h, z: side(0, 0.12)[1], sx: 0.07, sy: tall * 0.94, sz: 0.06, ry: b, color: '#4a3d30' });
        lay('box', { x: side(0, 0.12)[0], y: h + tall * 0.5, z: side(0, 0.12)[1], sx: 0.86, sy: 0.07, sz: 0.06, ry: b, color: '#4a3d30' });
        if (boxes && floor && v > 0) {
          lay('box', { x: side(0, 0.36)[0], y: h - 0.02, z: side(0, 0.36)[1], sx: 1.05, sy: 0.24, sz: 0.28, ry: b, color: '#6d4f35' });
          for (let k = 0; k < 5; k++) lay('cone', { x: side(-0.4 + k * 0.2, 0.36)[0], y: h + 0.18, z: side(-0.4 + k * 0.2, 0.36)[1], sx: 0.24, sy: r.range(0.2, 0.36), sz: 0.24, color: r.pick(['#c8433b', '#e2b23c', '#5f8a45', '#d98aa0', '#5f8a45']) });
        }
      }
      if (wood) for (let i = 0; i <= n; i++) lay('box', { x: at((i / n - 0.5) * (w - 0.3), d / 2 + 0.25)[0], y: y + first - 0.45, z: at((i / n - 0.5) * (w - 0.3), d / 2 + 0.25)[1], sx: 0.2, sy: 0.4, sz: 0.6, ry: a, color: '#5a4735' });
      if (shop) for (let k = 0; k < 4; k++) {
        const [px, pz] = at((k / 3 - 0.5) * w * 0.7, d / 2 + 0.9);
        lay('tun', { x: px, y: stage.ground(px, pz), z: pz, sx: 0.7, sy: 0.7, sz: 0.7, color: '#8a6c4c' });
        lay('cone', { x: px, y: stage.ground(px, pz) + 0.66, z: pz, sx: 0.62, sy: 0.3, sz: 0.62, color: r.pick(['#c8433b', '#d99a2b', '#6f8f3f', '#d8cfae']) });
      }
      // Lead pipes from the eaves.
      for (const s of [-1, 1]) lay('bar', { x: at(s * (w / 2 - 0.15), d / 2 + 0.12)[0], y, z: at(s * (w / 2 - 0.15), d / 2 + 0.12)[1], sx: 0.12, sy: wood ? first - 0.3 : top - y, sz: 0.12 });
    });
  };
}
