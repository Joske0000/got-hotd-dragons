// Forms that only Dragonstone has: towers that widen to a horned crown, the hall that lies in the yard like a sleeping
// dragon, and the tilted plates of rock the island is broken into.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';
import { horn } from '../stormsend/parts.js';

export const LIVERY = { coat: '#2f2b30', cape: '#8a2418', helm: '#4c494f' };
export const CLOTHS = ['#5d3a34', '#4c4a52', '#6a5a48', '#3f4a44', '#57505c', '#80705a'];

/** Outlines of towers: [share of the height, share of the side]. */
const KEEP = [[0, 1], [0.44, 0.84], [0.45, 0.9], [0.58, 0.85], [0.7, 1.02], [0.82, 1.02], [0.9, 1.16], [1, 1.16]];
const BASTION = [[0, 1], [0.66, 0.8], [0.8, 1.02], [1, 1.02]];

/**
 * Builds horned towers. `horned(x, z, a, { side, high, y, foot, keep, lit })` puts up a square one that looks towards
 * `a`; its deck is `high` above `y`. The horns are listed in `soft`: a dragon may sit between them.
 */
export function createHorned(THREE, stage, tooth) {
  const { kit, mat, shapes, add, beside, slit } = stage;
  const soft = [];
  const made = {};
  /** A rib up the corner that ends as a horn, for a tower with side 1 and the given height. */
  const ribs = (name, profile, high) => (made[name] ??= (() => {
    const line = profile.map(([t, s]) => [s * 0.707 - 0.01, t * high, 0.13, 0.12]);
    const [, last] = profile.at(-1);
    const from = line.length - 1;
    line.push([last * 0.707 + 0.035, high + 0.1, 0.14, 0.15], [last * 0.707 + 0.045, high + 0.22, 0.09, 0.1], [last * 0.707 + 0.01, high + 0.36, 0.004, 0.005]);
    const pair = [horn(THREE, kit, line, 0, from), horn(THREE, kit, line, from)];
    soft.push(pair[1]);
    return pair;
  })());

  function horned(x, z, a, { side, high, y, foot = 14, keep = false, lit = 0.5, material = mat.stone }) {
    const profile = keep ? KEEP : BASTION;
    const nominal = keep ? 2.35 : 2;
    const ry = a + Math.PI / 4;
    const block = (y0, s0, y1, s1, m) => add(shapes.column(4, Math.round((s1 / s0) * 100) / 100), m, x, y0, z, s0 * side * Math.SQRT2, y1 - y0, s0 * side * Math.SQRT2, { ry });
    block(y - foot, 1.3, y + high * 0.05, 1.05, mat.dark);
    profile.slice(1).forEach(([t, s], i) => {
      const [t0, s0] = profile[i];
      if (t - t0 > 0.02) block(y + t0 * high, s0, y + t * high, s, material);
      if (s > s0 + 0.05 || t - t0 <= 0.02) block(y + t * high - 0.5, s * 1.03, y + t * high + 0.4, s * 1.03, mat.trim);
    });
    const crown = profile.at(-1)[1] * side;
    const Y = y + high;
    block(Y - 0.4, profile.at(-1)[1] * 1.05, Y + 0.05, profile.at(-1)[1] * 1.05, mat.trim);
    const [shaft, tip] = ribs(keep ? 'keep' : 'bastion', profile, nominal);
    const stretch = high / nominal;
    for (let k = 0; k < 4; k++) {
      for (const g of [shaft, tip]) add(g, mat.dark, x, y, z, side, stretch, side, { ry: ry + (k * Math.PI) / 2 });
      const b = a + (k * Math.PI) / 2;
      // Teeth instead of battlements, and corbels under them.
      const teeth = Math.max(3, Math.round(crown / 3.1));
      for (let i = 0; i < teeth; i++) {
        const u = ((i + 0.5) / teeth - 0.5) * crown * 0.86;
        const [tx, tz] = beside(x, z, b, u, crown / 2 - 0.5);
        add(tooth, material, tx, Y, tz, 1.9, 2.5 + 0.03 * side, 1.3, { ry: b });
        const [cx, cz] = beside(x, z, b, u, crown / 2 + 0.2);
        add(kit.box, mat.dark, cx, Y - 2.3, cz, 0.7, 1.7, 1.1, { ry: b });
      }
      // Two ribs run up each face; between them are the windows.
      const wide = profile[1][1] * side;
      for (const u of [-0.24, 0.24]) {
        const [rx, rz] = beside(x, z, b, u * wide, wide / 2 + 0.2);
        add(shapes.column(4, 0.5), mat.dark, rx, y - foot, rz, side * 0.13, foot + high * profile[1][0], side * 0.17, { ry: b + Math.PI / 4 });
      }
      for (let h = 6; h < high - 6; h += 6.5) {
        const t = h / high;
        const i = profile.findIndex(([v]) => v > t);
        const [[t0, s0], [t1, s1]] = [profile[i - 1], profile[i]];
        const at = (s0 + ((s1 - s0) * (t - t0)) / (t1 - t0)) * side / 2;
        for (const u of side > 18 ? [-0.36, 0, 0.36] : [0]) {
          if (dice(Math.round(x + h * 3), k + u * 9) > lit) continue;
          slit(...((p) => [p[0], y + h, p[1]])(beside(x, z, b, u * wide, at + 0.05)), b, 0.8 + side * 0.012, 2.6 + side * 0.03);
        }
      }
    }
    return Y;
  }
  return { horned, soft };
}

/** One bay of the great hall: a pointed vault 1 long, `wide` and `high`, with walls `thick`. `proud` makes it a rib. */
export function vaultBay(THREE, kit, { wide, high, thick, proud = 0 }) {
  const trace = (path, w, h) => {
    path.moveTo(-w, 0);
    path.lineTo(-w, h * 0.3);
    path.bezierCurveTo(-w, h * 0.66, -w * 0.5, h * 0.9, 0, h);
    path.bezierCurveTo(w * 0.5, h * 0.9, w, h * 0.66, w, h * 0.3);
    path.lineTo(w, 0);
  };
  const s = new THREE.Shape();
  trace(s, wide / 2 + proud, high + proud);
  const inner = new THREE.Path();
  trace(inner, wide / 2 - thick, high - thick);
  const points = inner.getPoints(9).reverse();
  for (const p of points) s.lineTo(p.x, p.y);
  s.closePath();
  return kit.own(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -0.5));
}

/** Stone cut into scales, for everything that is a dragon. */
export function scaled(kit, color) {
  const map = kit.texture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8f8b89';
    ctx.fillRect(0, 0, w, h);
    const [n, r] = [8, w / 8];
    for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) {
      const [x, y] = [(i + (j & 1 ? 0.5 : 0)) * r + r / 2, (j * r) / 2];
      const v = Math.floor(190 + 60 * dice((i + n) % n, (j + n * 2) % (n * 2), 6));
      ctx.fillStyle = `rgb(${v},${v - 3},${v - 6})`;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.52, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(30,26,28,0.75)';
      ctx.stroke();
    }
  });
  return kit.shade(kit.material({ color, map, normalMap: kit.normalMap(map, 2.2), vertexColors: true, roughness: 0.92 }), { metric: [5.5, 5.5], weather: 1 });
}

/** The closed end of the hall, with the same outline. */
export function vaultWall(THREE, kit, { wide, high }) {
  const s = new THREE.Shape();
  s.moveTo(-wide / 2, 0).lineTo(-wide / 2, high * 0.3).bezierCurveTo(-wide / 2, high * 0.66, -wide * 0.25, high * 0.9, 0, high).bezierCurveTo(wide * 0.25, high * 0.9, wide / 2, high * 0.66, wide / 2, high * 0.3).lineTo(wide / 2, 0).closePath();
  return kit.own(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -0.5));
}

/** A plate of the dragon's back: a fin that leans to -z, 1 high. */
export function fin(THREE, kit) {
  const s = new THREE.Shape();
  s.moveTo(-0.42, -0.2).quadraticCurveTo(-0.5, 0.45, -0.62, 1).quadraticCurveTo(0.1, 0.62, 0.5, -0.2).closePath();
  return kit.own(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -0.08).rotateY(-Math.PI / 2));
}

/**
 * The head at the end of the hall: one walks in between its jaws. In metres; the mouth is `wide` across and looks to
 * +z, the face stands on y = 0.
 */
export function mouth(THREE, kit, { wide, high }) {
  const s = sculpt(THREE);
  const [stone, edge] = ['#ffffff', '#cfc8c6'];
  const w = wide / 2;
  for (const d of [-1, 1]) {
    // Jaw from the ground up over the door, brow, cheek and the long horns that lie back over the roof.
    s.add(pipe(THREE, [[d * (w + 2.4), -1, 7, 1.7], [d * (w + 2.7), 3, 5, 2.1], [d * (w + 2.4), high * 0.55, 3.6, 2.4], [d * w * 0.72, high * 0.86, 5.6, 2.5], [d * w * 0.34, high * 0.98, 9.4, 2.1], [d * 1.2, high * 0.93, 12.6, 1.3], [0, high * 0.9, 13.4, 0.5]], 12), stone);
    s.add(pipe(THREE, [[d * w * 0.9, high * 0.92, 5.6, 1.1], [d * w * 0.62, high * 1.13, 6.6, 1.5], [d * w * 0.3, high * 1.12, 9, 0.9], [d * w * 0.16, high * 1.06, 11, 0.3]], 9), edge);
    s.add(pipe(THREE, [[d * w * 0.66, high * 1.08, 4.6, 1.7], [d * w * 0.95, high * 1.32, 0.5, 1.35], [d * w * 1.18, high * 1.42, -5, 0.9], [d * w * 1.12, high * 1.62, -10.5, 0.08]], 10, 7), edge);
    s.add(pipe(THREE, [[d * (w + 3), high * 0.6, 3, 1.3], [d * (w + 6.4), high * 0.72, 0, 0.8], [d * (w + 8.6), high * 0.95, -4, 0.06]], 9), edge);
    s.add(pipe(THREE, [[d * (w + 3), high * 0.3, 4, 1.1], [d * (w + 5.6), high * 0.34, 1.6, 0.6], [d * (w + 7.4), high * 0.46, -1.6, 0.05]], 8), edge);
    // Teeth: long ones in front, shorter ones behind, and those of the lower jaw.
    for (let k = 0; k < 6; k++) {
      const t = k / 5;
      s.add(new THREE.ConeGeometry(0.62 - 0.06 * k, 3.6 - 0.35 * k, 7), '#e6dccb', { at: [d * (0.9 + t * (w * 0.86)), high * (0.86 - 0.05 * t) - 1.5, 12.4 - t * 6.8], turn: [Math.PI, 0, 0] });
    }
    for (let k = 0; k < 3; k++) s.add(new THREE.ConeGeometry(0.6, 2.9 - k * 0.5, 7), '#e6dccb', { at: [d * (w + 1.9), 1.7 + k * 1.2, 8.2 - k * 2.1], turn: [0.25, 0, d * 0.14] });
    s.add(new THREE.SphereGeometry(0.62, 10, 8), edge, { at: [d * 1.15, high * 1.0, 12.3], scale: [1, 0.7, 1.2] });
  }
  s.add(pipe(THREE, [[0, high * 1.04, 1.5, 3], [0, high * 1.1, 5.6, 2.9], [0, high * 1.02, 9.4, 2.1], [0, high * 0.96, 12.6, 1.2]], 12), stone);
  for (let k = 0; k < 4; k++) s.add(new THREE.ConeGeometry(0.7 - k * 0.1, 2.6 - k * 0.45, 5), edge, { at: [0, high * 1.1 + 3.2 - k * 0.9, 3.4 + k * 2.4], turn: [-0.5, 0, 0] });
  return kit.own(s.build());
}

/** A plate of layered rock with a broken upper edge: 1 wide, 1 high, 1 thick, foot at y = 0. Four different ones. */
export function plate(THREE, kit, n) {
  const box = new THREE.BoxGeometry(1, 1, 1, 9, 6, 2).translate(0, 0.5, 0);
  const p = box.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const step = Math.round((x + 0.5) * 9);
    const top = 0.62 + 0.38 * dice(step >> 1, n, 3) - 0.75 * Math.abs(x) ** 2.4 * (1 + dice(n, 5));
    const rough = (k) => dice(Math.round(x * 20) + k, Math.round(y * 20), Math.round(z * 4) + n) - 0.5;
    p.setXYZ(i, x * (1 - 0.16 * y) + 0.05 * rough(1), y * top + (y ? 0.05 * rough(2) : 0), z * (1 - 0.45 * y) + 0.22 * rough(3) + 0.12 * Math.sin(x * 7 + n));
  }
  const g = box.toNonIndexed();
  g.computeVertexNormals();
  return kit.own(g);
}

/** Rock in thin beds, for the plates and the walls of the crag. */
export function beds(kit, color) {
  const map = kit.texture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cfcbca';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0, i = 0; y < h; i++) {
      const thick = 3 + dice(i, 1) ** 2 * 26;
      const v = Math.floor(120 + 125 * dice(i, 2));
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 6},0.75)`;
      ctx.fillRect(0, y, w, thick);
      ctx.fillStyle = `rgba(24,20,22,${0.3 + 0.5 * dice(i, 3)})`;
      ctx.fillRect(0, y, w, 1 + 2 * dice(i, 4));
      // The beds are split across, each at its own places.
      for (let k = 0; k < 6; k++) if (dice(i, k, 5) > 0.45) ctx.fillRect(dice(i, k, 6) * w, y, 1.6, thick);
      y += thick;
    }
    for (let i = 0; i < 1400; i++) {
      const v = Math.floor(130 + 120 * dice(i, 7));
      ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
      ctx.fillRect(dice(i, 8) * w, dice(i, 9) * h, 2 + dice(i, 10) * 16, 1 + dice(i, 11) * 3);
    }
  });
  return (THREE) => kit.shade(kit.material({ color, map, normalMap: kit.normalMap(map, 2.4), side: THREE.FrontSide }), { metric: [9, 17], weather: 1, moss: 0.9 });
}
