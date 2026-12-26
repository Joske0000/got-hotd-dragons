// Small houses for the towns of the north: a foot of field stones, walls of logs or rubble, steep roofs, a chimney
// that smokes, a yard with a fence. `rows` lines the streets of a plan (see plan.js) with them.
import { between } from '../../kings-landing/shared/near.js';
import { dice, edgeOf } from './maths.js';
import { createMudhouse } from './mudhouse.js';
import { createTownhouse } from './townhouse.js';

// With style 'city' they are the tall houses of townhouse.js, with 'mud' those of mudhouse.js; `widths` and `depths` are the least and the most in metres.
export function createHomes(THREE, stage, { colours = {}, stoneShare = 0.35, inset = 2.2, style = 'yard', widths = null, depths = [5.4, 7.6], ...city } = {}) {
  const { kit, mat, add, beside, ground, near, random, shapes } = stage;
  const C = { logs: ['#6b5540', '#5c4a39', '#7a6249', '#66564a'], roofs: ['#5b5147', '#4c4f52', '#66594a', '#494540'], rubble: ['#8a8781', '#7b7872', '#97938b'], doors: ['#4a3a2c', '#5a3328', '#3c4644', '#4d4a35'], ...colours };
  const townhouse = { city: createTownhouse, mud: createMudhouse }[style]?.(THREE, stage, { colours, ...city }) ?? null;
  const logs = kit.planks({ color: 0xffffff }, { size: 4.2, weather: 1 });
  const rubble = kit.masonry({ color: 0xffffff }, { course: 0.42, weather: 1 });
  const shakes = kit.roofing({ color: 0xffffff, side: THREE.DoubleSide }, { size: 6 });
  const built = [];

  const taken = (x, z, r) => built.some((o) => Math.abs(o.x - x) < 30 && Math.abs(o.z - z) < 30 && Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.93);

  // Houses in a row stand wall to wall, so there the plans themselves are compared (separating axes).
  const clash = (x, z, a, w, d) => built.some((o) => {
    const [dx, dz] = [o.x - x, o.z - z];
    if (Math.abs(dx) > 30 || Math.abs(dz) > 30) return false;
    return [a, a + Math.PI / 2, o.a, o.a + Math.PI / 2].every((t) => {
      const [ux, uz] = [Math.cos(t), -Math.sin(t)];
      const half = (b, bw, bd) => (Math.abs(Math.cos(t - b)) * bw + Math.abs(Math.sin(t - b)) * bd) / 2;
      return Math.abs(dx * ux + dz * uz) < half(a, w, d) + half(o.a, o.w, o.d) - 0.35;
    });
  });

  /** A house of w x d metres whose front looks towards `a`. Returns false where it does not fit. */
  function home(x, z, a, w, d, { floors = 1, always = false, smoke = 0.3, sign = false } = {}) {
    const r = Math.hypot(w, d) / 2;
    if (!always && (townhouse ? clash(x, z, a, w, d) : taken(x, z, r))) return false;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ground(...beside(x, z, a, (u * w) / 2, (v * d) / 2)));
    const [low, high] = [Math.min(...corners), Math.max(...corners)];
    if (!always && high - low > 3.4) return false;
    if (townhouse) {
      townhouse(x, z, a, w, d, { low, y: high + 0.3, floors, sign });
      built.push({ x, z, r, a, w, d, y: high + 0.3 });
      return true;
    }
    const roll = dice(Math.round(x), Math.round(z));
    const stone = roll < stoneShare;
    const y = high + 0.35;
    const wallH = 2.7 + 0.5 * dice(z, x);
    const at = (u, v) => beside(x, z, a, u, v);
    const pick = (list, k) => list[Math.floor(dice(x + k, z) * list.length)];
    const wall = stone ? [rubble, pick(C.rubble, 1)] : [logs, pick(C.logs, 2)];
    const upper = [logs, pick(C.logs, 3)];
    add(kit.box, mat.dark, x, low - 1.4, z, w + 0.7, y - low + 1.7, d + 0.7, { ry: a });
    add(kit.box, wall[0], x, y, z, w, wallH, d, { ry: a, color: wall[1] });
    let top = y + wallH;
    let [W, D] = [w, d];
    if (floors > 1) {
      // The upper floor juts out over the street on beams.
      [W, D] = [w + 0.9, d + 0.9];
      add(kit.box, mat.timber, x, top - 0.1, z, W, 0.35, D, { ry: a });
      add(kit.box, upper[0], x, top + 0.2, z, W, 2.6, D, { ry: a, color: upper[1] });
      top += 2.8;
    }
    // Ridge along the longer side.
    const along = W >= D;
    const ry = along ? a : a + Math.PI / 2;
    const [L, S] = along ? [W, D] : [D, W];
    const rise = S * (0.62 + 0.16 * dice(x, z + 5));
    add(kit.prism, upper[0], x, top, z, L - 0.2, rise, S, { ry, color: upper[1] });
    kit.gable(shakes, { x, y: top - 0.25, z, w: L + 1.3, d: S + 1.7, rise: rise + 0.6, ry, thick: 0.32, color: pick(C.roofs, 4) });
    // Gable boards cross over the ridge.
    for (const s of [-1, 1]) {
      const e = beside(x, z, ry, s * (L / 2 + 0.66), 0);
      for (const k of [-1, 1]) add(kit.box, mat.timber, e[0], top + rise + 0.1, e[1], 0.16, 1.5, 0.22, { ry, rx: k * 0.62 });
    }
    const [cu, cv] = [(roll > 0.5 ? 1 : -1) * (W / 2 - 1.1), -D * 0.16];
    const [cx, cz] = at(cu, cv);
    add(kit.box, rubble, cx, y, cz, 1.25, top - y + rise + 1.3, 1.25, { ry: a, color: pick(C.rubble, 5) });
    if (dice(z, x + 3) < smoke) stage.smoke(cx, top + rise + 1.4, cz, { count: 7 });

    const openings = [];
    const window = (u, v, h, b) => {
      const p = at(u, v);
      add(kit.box, mat.timber, p[0], h, p[1], 1.2, 1.15, 0.2, { ry: b });
      add(kit.box, mat.glass, p[0], h + 0.13, p[1], 0.9, 0.88, 0.28, { ry: b, shadow: false });
      openings.push([...p, h, b]);
    };
    const n = Math.max(2, Math.round(w / 2.9));
    const doorAt = Math.floor(dice(x, 2) * n);
    for (const f of [1, -1]) for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * w;
      const b = f > 0 ? a : a + Math.PI;
      if (f > 0 && i === doorAt) {
        const p = at(u, d / 2);
        add(kit.box, mat.timber, p[0], y - 0.1, p[1], 1.5, 2.25, 0.24, { ry: a });
        add(kit.box, mat.plain, p[0], y, p[1], 1.1, 2, 0.34, { ry: a, color: pick(C.doors, 6) });
        for (let k = 0; k < 2; k++) add(kit.box, mat.paving, ...[at(u, d / 2 + 0.5 + k * 0.45)[0], y - 1.6, at(u, d / 2 + 0.5 + k * 0.45)[1]], 1.7, 1.45 - k * 0.22, 0.5, { ry: a });
      } else if (dice(i + x, z + f) > 0.2) window(u, (f * d) / 2, y + 0.95, b);
      if (floors > 1) window(u, (f * D) / 2, y + wallH + 0.95, b);
    }
    for (const s of [-1, 1]) if (d > 5.5) window((s * w) / 2, 0, y + 0.95, a + (s * Math.PI) / 2);
    if (floors > 1 || rise > 4) for (const s of [-1, 1]) {
      const p = beside(x, z, ry, (s * L) / 2, 0);
      add(kit.box, mat.glass, p[0], top + rise * 0.24, p[1], 0.12, 0.8, 0.7, { ry, shadow: false });
    }
    if (roll > 0.6 && w > 7) {
      // A lean-to at the side.
      const s = cu > 0 ? -1 : 1;
      const p = at(s * (w / 2 + 1.3), -d * 0.1);
      add(kit.box, logs, p[0], low - 0.4, p[1], 2.6, y - low + 2, d * 0.62, { ry: a, color: pick(C.logs, 7) });
      add(kit.box, shakes, p[0], y + 1.85, p[1], 3.5, 0.24, d * 0.62 + 0.7, { ry: a, rz: -s * 0.4, color: pick(C.roofs, 8) });
    }
    if (sign) {
      const p = at(w * 0.3, d / 2 + 0.9);
      add(kit.box, mat.timber, p[0], y + 3.2, p[1], 0.14, 0.14, 1.9, { ry: a });
      add(kit.box, mat.plain, p[0], y + 2, p[1], 0.1, 1.1, 1.2, { ry: a, color: '#8c6a3e' });
    }
    built.push({ x, z, r, a, w, d, y });

    near.add(x, y + 2, z, (put, r2) => {
      // Log ends at the corners, shutters, a bench, firewood, icicles along the eaves.
      if (!stone) for (const u of [-1, 1]) for (const v of [-1, 1]) for (let k = 0; k < 9; k++) {
        const out = k % 2;
        const p = at(u * (w / 2 + (out ? 0.16 : 0)), v * (d / 2 + (out ? 0 : 0.16)));
        put('tun', { x: p[0], y: y + 0.16 + k * 0.32, z: p[1], sx: 0.3, sy: 0.42, sz: 0.3, rx: Math.PI / 2, ry: a + (out ? (u * Math.PI) / 2 : v > 0 ? 0 : Math.PI), color: r2.pick(['#8a7050', '#7a6146', '#957b5a']) });
      }
      for (const [px, pz, h, b] of openings) for (const s of [-1, 1]) {
        const p = beside(px, pz, b, s * 0.82, 0.13);
        put('box', { x: p[0], y: h + 0.05, z: p[1], sx: 0.42, sy: 1.05, sz: 0.08, ry: b, color: pick(C.doors, 9) });
      }
      const e = at(-w * 0.28, d / 2 + 0.8);
      const g = ground(...e);
      put('box', { x: e[0], y: g + 0.42, z: e[1], sx: 1.7, sy: 0.1, sz: 0.4, ry: a, color: '#6d563f' });
      for (const u of [-0.65, 0.65]) put('box', { x: at(-w * 0.28 + u, d / 2 + 0.8)[0], y: g - 0.2, z: at(-w * 0.28 + u, d / 2 + 0.8)[1], sx: 0.12, sy: 0.64, sz: 0.34, ry: a, color: '#574431' });
      for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - (row % 2); i++) {
        const p = at(w * 0.12 + i * 0.25 + (row % 2) * 0.12, -d / 2 - 0.65);
        put('tun', { x: p[0], y: ground(...p) + 0.1 + row * 0.21, z: p[1], sx: 0.23, sy: 0.9, sz: 0.23, rx: Math.PI / 2, ry: a, color: r2.pick(['#8d7252', '#a58a66', '#6e563f']) });
      }
      if (stage.snow > 0.3) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
        const p = beside(x, z, ry, ((i + r2()) / 12 - 0.5) * L, s * (S / 2 + 0.72));
        put('cone', { x: p[0], y: top - 0.45, z: p[1], sx: 0.09, sy: -r2.range(0.2, 0.9), sz: 0.09, color: '#d3e5f0' });
      }
    });
    if (dice(x + 9, z) < 0.55) fence(x, z, a, w, d);
    return true;
  }

  /** A yard behind the house with a wattle fence and something in it. */
  function fence(x, z, a, w, d) {
    const deep = 7 + 3 * dice(z, 4);
    const ring = [[-w / 2, -d / 2], [-w / 2 - 0.5, -d / 2 - deep], [w / 2 + 0.5, -d / 2 - deep], [w / 2, -d / 2]].map(([u, v]) => beside(x, z, a, u, v));
    const mid = beside(x, z, a, 0, -d / 2 - deep / 2);
    if (taken(...mid, deep * 0.42)) return;
    near.add(mid[0], ground(...mid), mid[1], (put, r) => {
      for (let s = 1; s < 4; s++) {
        const [p, q] = [ring[s - 1], ring[s]];
        const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5);
        let last = null;
        for (let i = 0; i <= n; i++) {
          const [px, pz] = [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n];
          const y = ground(px, pz);
          put('bar', { x: px, y: y - 0.2, z: pz, sx: 0.11, sy: 1.45 + r.range(-0.1, 0.15), sz: 0.11, rz: r.range(-0.05, 0.05) });
          if (last) for (const h of [0.3, 0.62, 0.94]) put('bar', between([last[0], last[1] + h, last[2]], [px, y + h + r.range(-0.06, 0.06), pz], 0.075));
          last = [px, y, pz];
        }
      }
    });
    const thing = dice(x, 8);
    if (thing < 0.35) stage.woodpile(...mid, a, 3);
    else if (thing < 0.6) stage.barrels(...mid, 4);
    else if (thing < 0.8) {
      const y = ground(...mid);
      add(shapes.dome('pointed'), mat.plain, mid[0], y - 0.1, mid[1], 3.2, 3.4, 3.2, { color: '#a8935c' });
    }
  }

  /** Houses along both sides of the streets. `fits(x, z, r)` can keep places free. */
  function rows({ streets, kept }, { fits = () => true, density = 1, tall = 0.2, gap = [1.2, 5] } = {}) {
    const roads = streets.map((s) => ({ ...edgeOf({ line: s.line, width: s.width }), kind: s.kind, street: s }));
    const onRoad = (x, z, r, own = null) => roads.some(({ edge, box, street }) => street !== own && x > box[0] - r && z > box[1] - r && x < box[2] + r && z < box[3] + r && edge(x, z) > -r);
    for (const street of streets) {
      if (street.empty) continue;
      for (const side of [-1, 1]) {
        let next = 5 + 6 * random();
        let run = 0;
        for (let i = 1; i < street.line.length; i++) {
          const [[ax, az], [bx, bz]] = [street.line[i - 1], street.line[i]];
          const l = Math.hypot(bx - ax, bz - az);
          const [dx, dz] = [(bx - ax) / l, (bz - az) / l];
          while (next < run + l) {
            const main = street.kind === 'main';
            const w = random.range(...(widths ?? [6.2, main ? 12.5 : 10.5]));
            const d = random.range(...depths);
            const t = next - run;
            const off = street.width / 2 + inset + d / 2;
            const [x, z] = [ax + dx * t - dz * side * off, az + dz * t + dx * side * off];
            // The front looks at the street.
            const a = Math.atan2(dz * side, -dx * side) + random.range(-0.07, 0.07);
            next += w * 0.5;
            const r = Math.hypot(w, d) / 2;
            if (random() < density && !kept(x, z, r * 0.8) && fits(x, z, r) && !onRoad(x, z, d / 2 - 0.4) && !(townhouse && onRoad(x, z, Math.max(w, d) / 2 + 0.5, street)) && home(x, z, a, w, d, { floors: (random() < (main ? tall * 2 : tall) ? 2 : 1) + (townhouse ? 1 : 0) + (townhouse && main && random() < 0.35 ? 1 : 0) })) next += w * 0.5 + random.range(...gap);
            else next += 3;
          }
          run += l;
        }
      }
    }
    return built.length;
  }

  return { home, rows, built, taken };
}
