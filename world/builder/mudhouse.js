// Houses of a desert city: blocks of mud and straw with rounded edges that lean in a little, flat roofs behind a low
// wall, rooms and awnings on top, stairs outside, small domes and towers that catch the wind. They show the street few
// windows. homes.js lines the lanes with them when a town asks for `style: 'mud'`.
import { dice } from './maths.js';

/** Unit block with round corners, narrower above, its roof a hand below the rim. Origin at the foot. */
export function mudBlock(THREE, kit) {
  const side = 4;
  const ring = (scale, y) => {
    const points = [];
    for (let c = 0; c < 4; c++) for (let k = 0; k < side; k++) {
      const a = ((c + k / (side - 1)) * Math.PI) / 2;
      const r = 0.09;
      const [cx, cz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c].map((s) => s * (0.5 - r));
      points.push([(cx + Math.cos(a) * r) * scale, y, (cz + Math.sin(a) * r) * scale]);
    }
    return points;
  };
  const rings = [ring(1, 0), ring(0.955, 0.93), ring(0.94, 0.985), ring(0.9, 1), ring(0.87, 0.985), ring(0.865, 0.9)];
  const position = [];
  const n = side * 4;
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [rings[i - 1][k], rings[i - 1][(k + 1) % n], rings[i][(k + 1) % n], rings[i][k]];
    position.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const top = rings.at(-1);
  for (let k = 0; k < n; k++) position.push(0, top[0][1], 0, ...top[(k + 1) % n], ...top[k]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return kit.own(g);
}

/** Door or window with a round head wider than its jambs, 1 x 1, looking to +z. */
export function keyhole(THREE, kit) {
  const s = new THREE.Shape();
  s.moveTo(-0.39, 0).lineTo(-0.39, 0.5).absarc(0, 0.62, 0.38 / 0.92, Math.PI * 1.09, -Math.PI * 0.09, true).lineTo(0.39, 0).closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.5);
  return kit.own(g);
}

export function createMudhouse(THREE, stage, { colours = {}, domes = 0.14, winds = 0.06, shops = 0.14 } = {}) {
  const { kit, mat, add, beside, near, shapes } = stage;
  const C = {
    walls: ['#d9b27c', '#cfa36c', '#e0bf8e', '#c99a68', '#d8ad84', '#e9d3ad', '#c48f62'],
    doors: ['#3f8a86', '#a8482e', '#6d4a2c', '#3f6a8a', '#8a5a2e', '#c07a2c'],
    cloths: ['#d9742a', '#b83a2a', '#e0b04a', '#8a4a6a', '#e9dcc0', '#3f8a86'],
    ...colours,
  };
  const clay = kit.clay({ color: 0xffffff });
  const cloth = kit.material({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.9 });
  const [block, hole] = [mudBlock(THREE, kit), keyhole(THREE, kit)];

  return function mudhouse(x, z, a, w, d, { low, y, floors = 1, sign = false }) {
    const roll = (k) => dice(Math.round(x * 3) + k * 7, Math.round(z * 3) + k);
    const pick = (list, k) => list[Math.floor(roll(k) * list.length)];
    const at = (u, v) => beside(x, z, a, u, v);
    const put = (geometry, material, u, h, v, sx, sy, sz, extra = {}) => add(geometry, material, at(u, v)[0], h, at(u, v)[1], sx, sy, sz, { ry: a, ...extra });
    const tone = pick(C.walls, 1);
    const high = 3.4 + 0.9 * roll(2);
    put(block, clay, 0, low - 1.2, 0, w, y - low + 1.2 + high, d, { color: tone });
    let top = y + high;
    let [u0, v0, W, D] = [0, 0, w, d];
    // Rooms on the roof, each smaller than the one below and pushed to one side.
    for (let f = 1; f < floors; f++) {
      const [nw, nd] = [W * (0.55 + 0.3 * roll(3 + f)), D * (0.62 + 0.3 * roll(5 + f))];
      u0 += ((W - nw) / 2) * (roll(7 + f) < 0.5 ? -1 : 1) * 0.86;
      v0 += ((D - nd) / 2) * -0.8;
      [W, D] = [nw, nd];
      const h = 2.7 + 0.6 * roll(9 + f);
      put(block, clay, u0, top - 0.5, v0, W, h + 0.5, D, { color: dice(x, f) < 0.7 ? tone : pick(C.walls, 11 + f) });
      top += h;
    }
    const crown = roll(13);
    if (crown < domes) {
      const r = Math.min(W, D) * 0.72;
      add(shapes.dome(roll(14) < 0.5 ? 'round' : 'pointed'), clay, at(u0, v0)[0], top - 0.35, at(u0, v0)[1], r, r * 0.62, r, { color: roll(15) < 0.35 ? '#f0e4cc' : tone });
    } else if (crown < domes + winds) {
      put(block, clay, u0 + W * 0.22, top - 0.6, v0, 2.1, 5.6, 2.1, { color: tone });
      for (const b of [0, 1, 2, 3]) for (const s of [-0.42, 0, 0.42]) {
        const c = at(u0 + W * 0.22, v0);
        const p = beside(...c, a + b * 1.571, s, 0.99);
        add(kit.box, mat.dark, p[0], top + 2.6, p[1], 0.24, 1.7, 0.1, { ry: a + b * 1.571, color: '#2c2018', shadow: false });
      }
    } else if (crown < 0.5) {
      // Shade on the roof: a cloth on four poles.
      const [cu, cv] = floors > 1 ? [-Math.sign(u0 || 1) * w * 0.24, d * 0.08] : [0, 0];
      const roof = y + high - 0.4;
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(kit.cylinder, mat.timber, cu + s * w * 0.18, roof, cv + t * d * 0.24, 0.12, 2.4 - t * 0.25, 0.12, { shadow: false });
      put(kit.box, cloth, cu, roof + 2.35, cv, w * 0.42, 0.07, d * 0.56, { rx: 0.1, color: pick(C.cloths, 16) });
    }
    // Stairs up the side wall.
    if (roll(17) < 0.3 && w > 6) {
      const s = roll(18) < 0.5 ? -1 : 1;
      for (let k = 0; k < 5; k++) put(kit.box, clay, s * (w / 2 + 0.35), low - 0.6, d * 0.4 - k * d * 0.17, 0.9, y - low + 0.6 + (k + 1) * high * 0.18, d * 0.18, { color: tone });
    }
    // The street sees a door and at most a small window high up.
    const doorAt = (roll(19) - 0.5) * w * 0.5;
    const shop = sign || roll(20) < shops;
    const face = d / 2 - 0.02;
    put(hole, clay, doorAt, y - 0.1, face, 1.95, 2.75, 0.3, { color: '#f0e2c6' });
    put(hole, mat.plain, doorAt, y - 0.1, face, 1.4, 2.35, 0.5, { color: pick(C.doors, 21) });
    put(kit.box, clay, doorAt, low - 0.7, d / 2 + 0.55, 2, y - low + 0.62, 0.9, { color: tone });
    if (shop) {
      const u = doorAt > 0 ? -w * 0.22 : w * 0.22;
      put(kit.box, cloth, u, y + 2.5, d / 2 + 1, w * 0.46, 0.06, 2.3, { rx: 0.28, color: pick(C.cloths, 22) });
      for (const s of [-1, 1]) put(kit.cylinder, mat.timber, u + s * w * 0.2, low - 0.3, d / 2 + 1.95, 0.1, y - low + 2.5, 0.1, { shadow: false });
      put(kit.box, mat.wood, u, y, d / 2 + 0.6, w * 0.4, 0.85, 0.9);
    }
    for (let k = 0; k < 3; k++) if (roll(23 + k) < 0.4) {
      const b = a + [Math.PI, Math.PI / 2, -Math.PI / 2][k];
      const p = beside(x, z, b, (roll(26 + k) - 0.5) * 3, (k ? w : d) / 2 - 0.08);
      add(hole, mat.glass, p[0], y + high * 0.58, p[1], 0.62, 0.85, 0.3, { ry: b, shadow: false });
    }
    if (floors > 1) for (const s of [-0.22, 0.22]) put(hole, mat.glass, u0 + s * W, y + high + 0.7, v0 + D / 2 - 0.06, 0.66, 1.15, 0.3, { shadow: false });

    near.add(x, y + 2, z, (lay, r) => {
      // Ends of the roof beams, pots, a rug over the wall, a mat of herbs drying on the roof.
      const n = Math.max(3, Math.round(w / 1.1));
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
        const p = at(((i + 0.5) / n - 0.5) * w * 0.84, s * (d / 2 + 0.02));
        lay('tun', { x: p[0], y: y + high * 0.84, z: p[1], sx: 0.15, sy: 0.55, sz: 0.15, rx: Math.PI / 2, ry: s > 0 ? a : a + Math.PI, color: '#6d5136' });
      }
      for (let k = 0; k < 4; k++) {
        const p = at(doorAt + (k % 2 ? 1 : -1) * r.range(1.3, 1.9), d / 2 + r.range(0.3, 0.8));
        const g = stage.ground(...p);
        const size = r.range(0.4, 0.75);
        const c = r.pick(['#b5673c', '#a85a34', '#c98a5a', '#3f7f86']);
        lay('tun', { x: p[0], y: g, z: p[1], sx: size, sy: size * 0.85, sz: size, color: c });
        lay('tun', { x: p[0], y: g + size * 0.84, z: p[1], sx: size * 0.6, sy: size * 0.3, sz: size * 0.6, color: c });
      }
      if (roll(30) < 0.45) {
        const p = at(-doorAt * 0.8 + 0.6, d / 2 + 0.03);
        const c = pick(C.cloths, 31);
        lay('box', { x: p[0], y: y + high - 1.9, z: p[1], sx: 1.5, sy: 1.8, sz: 0.06, ry: a, color: c });
        for (const h of [0.25, 0.9, 1.5]) lay('box', { x: p[0], y: y + high - 1.9 + h, z: p[1], sx: 1.52, sy: 0.12, sz: 0.09, ry: a, color: '#efe0bd' });
      }
      if (shop) for (let k = 0; k < 6; k++) {
        const p = at((doorAt > 0 ? -w * 0.22 : w * 0.22) + (k / 5 - 0.5) * w * 0.34, d / 2 + 0.6);
        lay('cone', { x: p[0], y: y + 0.86, z: p[1], sx: 0.44, sy: 0.32, sz: 0.44, color: r.pick(['#c8542c', '#d99a2b', '#8a2f2a', '#7a8a3a', '#e0c050']) });
      }
    });
  };
}
