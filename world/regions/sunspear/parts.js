// What only the hot south has: the sun with a spear through it, arcades of round-headed arches, a dome of gold and
// glass, a keep with the lines of a ship.
import { sculpt } from '../../../kings-landing/shared/sculpt.js';
import { keyhole } from '../../builder/mudhouse.js';

export const LIVERY = { coat: '#dc7a24', cape: '#e9c069', helm: '#d9a93e' };
export const CLOTHS = ['#d9742a', '#e6c98f', '#b8402a', '#f0e4c8', '#3f8a86', '#c89a3a', '#7d4560', '#a86a3c'];

/** Red sun pierced by a golden spear, 1 across (the spear 1.5 long), looking to +z. */
export function sunspear(THREE, kit) {
  const s = sculpt(THREE);
  const [red, dark, gold] = ['#c8301e', '#a32116', '#eab23c'];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const l = k % 2 ? 0.17 : 0.24;
    s.add(new THREE.ConeGeometry(0.055, l, 4), k % 2 ? dark : red, { at: [Math.sin(a) * (0.26 + l / 2), Math.cos(a) * (0.26 + l / 2), 0], turn: [0, 0, -a], scale: [1, 1, 0.4] });
  }
  s.add(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 28).rotateX(Math.PI / 2), red);
  s.add(new THREE.TorusGeometry(0.2, 0.018, 5, 28), dark, { at: [0, 0, 0.03] });
  s.add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8), gold, { at: [0, 0, 0.055], turn: [0, 0, -0.785] });
  s.add(new THREE.ConeGeometry(0.06, 0.24, 4), gold, { at: [0.5, 0.5, 0.055], turn: [0, 0, -0.785], scale: [1, 1, 0.5] });
  return kit.own(s.build());
}

/** Still water over a floor of small tiles, with the net of light the sun draws on it. */
export function pond(kit) {
  const map = kit.texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1f8f97';
    ctx.fillRect(0, 0, w, h);
    const n = 16;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const star = (i % 4 === 0 && j % 4 === 0) || ((i + j) % 4 === 2 && i % 2 === 0);
      ctx.fillStyle = star ? '#d8c98a' : ['#1d868f', '#2a9aa0', '#187884'][(i * 7 + j * 3) % 3];
      ctx.globalAlpha = 0.62;
      ctx.fillRect((i * w) / n + 2, (j * h) / n + 2, w / n - 4, h / n - 4);
    }
    // Cells of light: every pixel close to two of the points at once.
    const points = Array.from({ length: 34 }, (_, k) => [((k * 0.618034) % 1) * w, ((k * 0.754877) % 1) * h]);
    const image = ctx.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let [a, b] = [1e9, 1e9];
      for (const [px, py] of points) {
        const dx = Math.abs(px - x + 9 * Math.sin(y * 0.0491)), dy = Math.abs(py - y + 9 * Math.sin(x * 0.0491));
        const d = Math.hypot(Math.min(dx, w - dx), Math.min(dy, h - dy));
        if (d < a) [a, b] = [d, a];
        else if (d < b) b = d;
      }
      const light = Math.max(0, 1 - (b - a) / 11) ** 2 * 95;
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = Math.min(255, image.data[i + c] + light);
    }
    ctx.putImageData(image, 0, 0);
  });
  return kit.shade(kit.material({ map, normalMap: kit.normalMap(map, 0.5), roughness: 0.05 }), { metric: [6.4, 6.4], grain: 0 });
}

/** Two halves of a dome 1 across and 0.5 high: `n` gores of gold and between them `n` of glass. */
export function gores(THREE, kit, n = 12) {
  const profile = Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * (Math.PI / 2);
    return new THREE.Vector2(Math.max(0.001, Math.cos(t) * 0.5), Math.sin(t) * 0.52);
  });
  return [0, 1].map((part) => {
    const s = sculpt(THREE);
    const piece = Math.PI / n;
    for (let k = 0; k < n; k++) s.add(new THREE.LatheGeometry(profile, 3, (k * 2 + part) * piece, piece), '#ffffff');
    return kit.own(s.build());
  });
}

/**
 * Hull of stone, bow to +z, foot at y = 0. `at(t, h)` gives a place on its side: { x, y, z, a } for t = -1 (stern) … 1
 * and h = 0..1, on the side `s` (1 or -1); `deck` is the height of the deck.
 */
export function hull(THREE, kit, { length, width, high }) {
  const half = (t) => (t > 0 ? (1 - t ** 2.5) ** 0.8 : 1 - 0.3 * Math.abs(t) ** 3) * (width / 2);
  const rail = (t) => high * (1 + 0.32 * Math.max(0, t) ** 3 + 0.42 * Math.max(0, -t - 0.45));
  const point = (t, h, s) => {
    const flare = 0.76 + 0.24 * h ** 1.4;
    return [s * half(t) * flare, rail(t) * h, (t * length) / 2 + Math.max(0, t) ** 2 * h * 9 - Math.max(0, -t) ** 2 * h * 3];
  };
  const [n, rows] = [44, 7];
  const position = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const [t0, t1] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    const q = [point(t0, j / rows, s), point(t1, j / rows, s), point(t1, (j + 1) / rows, s), point(t0, (j + 1) / rows, s)];
    for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) position.push(...q[k]);
  }
  // Transom, and a deck a man's height below the rail.
  for (let j = 0; j < rows; j++) {
    const q = [point(-1, j / rows, -1), point(-1, j / rows, 1), point(-1, (j + 1) / rows, 1), point(-1, (j + 1) / rows, -1)];
    for (const k of [0, 2, 1, 0, 3, 2]) position.push(...q[k]);
  }
  const deck = high * 0.93;
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    const q = [point(t0, 0.93, -1), point(t0, 0.93, 1), point(t1, 0.93, 1), point(t1, 0.93, -1)].map(([x, , z]) => [x, deck, z]);
    for (const k of [0, 1, 2, 0, 2, 3]) position.push(...q[k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  const at = (t, h, s) => {
    const [[x, y, z], [x1, , z1], [x0, , z0]] = [point(t, h, s), point(Math.min(1, t + 0.02), h, s), point(Math.max(-1, t - 0.02), h, s)];
    return { x, y, z, a: Math.atan2(s * (z1 - z0), -s * (x1 - x0)) };
  };
  return { geometry: kit.own(g), at, deck, rail };
}

/** Flat-roofed halls and pavilions of the south: arcades, a band of tiles, stepped battlements, domes in a row. */
export function createSouth(THREE, stage, { tile, dome }) {
  const { kit, mat, add, beside, shapes } = stage;
  const hole = keyhole(THREE, kit);

  /** A row of arches along a wall that looks to `a`: `n` of them `wide` apart, light behind each. */
  function arcade(x, y, z, a, n, wide, high, { light = mat.glass, deep = 0.5 } = {}) {
    for (let k = 0; k < n; k++) {
      const [px, pz] = beside(x, z, a, (k - (n - 1) / 2) * wide, 0);
      add(hole, mat.trim, px, y, pz, wide * 0.92, high * 1.1, deep, { ry: a });
      add(hole, light, px, y, pz, wide * 0.7, high, deep + 0.3, { ry: a, shadow: false });
    }
  }
  function battlements(x, y, z, a, w, d) {
    for (const f of [0, 1, 2, 3]) {
      const b = a + f * 1.571;
      const [long, out] = f % 2 ? [d, w] : [w, d];
      const n = Math.max(2, Math.round(long / 1.9));
      for (let k = 0; k < n; k++) {
        const [px, pz] = beside(x, z, b, ((k + 0.5) / n - 0.5) * long, out / 2 - 0.3);
        add(kit.box, mat.stone, px, y, pz, 1.15, 0.8, 0.55, { ry: b });
        add(kit.box, mat.stone, px, y + 0.8, pz, 0.6, 0.6, 0.55, { ry: b });
      }
    }
  }
  /** A hall `w` wide, `d` deep and `h` high whose front looks to `a`. `domes` of them stand on its roof. */
  function hall(x, z, a, w, d, h, { y, domes = 1, foot = 4, floors = 1, open = false } = {}) {
    add(kit.box, mat.stone, x, y - foot, z, w, h + foot, d, { ry: a });
    add(kit.box, mat.dark, x, y - foot, z, w + 0.7, foot + 0.9, d + 0.7, { ry: a });
    add(kit.box, tile, x, y + h - 1.9, z, w + 0.12, 0.9, d + 0.12, { ry: a });
    add(kit.box, mat.trim, x, y + h - 0.5, z, w + 0.8, 0.55, d + 0.8, { ry: a });
    battlements(x, y + h, z, a, w + 0.7, d + 0.7);
    const storey = (h - 2) / floors;
    for (let f = 0; f < floors; f++) for (const s of [0, 1, 2, 3]) {
      const b = a + s * 1.571;
      const [long, out] = s % 2 ? [d, w] : [w, d];
      const n = Math.max(1, Math.floor(long / (f ? 3 : 4.2)));
      arcade(...[beside(x, z, b, 0, out / 2)[0], y + f * storey + (f ? 0.5 : 0.1), beside(x, z, b, 0, out / 2)[1]], b, n, (long / n) * 0.96, storey * (f ? 0.62 : 0.74), open && !f ? { light: mat.open, deep: 0.7 } : {});
    }
    const along = w > d;
    for (let k = 0; k < domes; k++) {
      const u = ((k + 0.5) / domes - 0.5) * (along ? w : d);
      const [px, pz] = beside(x, z, a, along ? u : 0, along ? 0 : u);
      const r = Math.min(along ? d : w, (along ? w : d) / domes) * (domes % 2 && k === (domes - 1) / 2 ? 0.86 : 0.62);
      add(shapes.column(8), mat.stone, px, y + h - 0.2, pz, r * 1.05, r * 0.24, r * 1.05, { ry: a + 0.393 });
      add(shapes.dome('pointed'), dome, px, y + h + r * 0.22, pz, r, r * 0.66, r);
      add(kit.cone, mat.gilt, px, y + h + r * 0.86, pz, 0.5, r * 0.3, 0.5);
    }
  }
  return { arcade, battlements, hall, hole };
}
