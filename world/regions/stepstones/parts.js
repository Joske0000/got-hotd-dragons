// What only the bare islands have: crabs, stakes for the tide, cages on a gallows, black columns, hedgehogs of driftwood,
// huts made of upturned boats and the bones of a whale.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';

export const PIRATES = { coat: '#6a5038', cape: '#8a3a2a', helm: '#8f7f5c' };
export const PIRATE_CLOTHS = ['#7a5a3c', '#8a3a2a', '#5a4a3a', '#a08050', '#3f4a44', '#6a3a4a', '#b09a6c'];
export const SEAFARERS = { coat: '#2f7f86', cape: '#cfdadb', helm: '#c9d2d6' };
export const SEAFARER_CLOTHS = ['#3f6a70', '#8a8578', '#5f7f86', '#a59a82', '#6b5a4c', '#4b5560', '#b8b2a2'];

/** A crab 1 m from foot to foot, looking to +z; it stands on y = 0. */
export function crab(THREE, kit) {
  const s = sculpt(THREE);
  const [shell, pale, dark] = ['#ffffff', '#ffd9b8', '#8a7a70'];
  s.add(new THREE.SphereGeometry(1, 14, 8), (v) => (v.y < 0.17 ? pale : shell), {
    at: [0, 0.2, 0], scale: [0.27, 0.105, 0.19],
    shape: (v) => v.set(v.x * (1 + 0.16 * v.z), v.y * (v.y > 0 ? 1 : 0.7) + 0.05 * Math.sin(v.x * 9) * Math.cos(v.z * 8), v.z),
  });
  for (const d of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const [a, long] = [-0.75 + k * 0.42, 0.95 + 0.12 * Math.sin(k * 1.6)];
      const at = (r, y, w) => [d * Math.cos(a) * r * long, y, -Math.sin(a) * r * long * 0.8, w];
      s.add(pipe(THREE, [at(0.2, 0.18, 0.03), at(0.34, 0.33, 0.034), at(0.47, 0.17, 0.02), at(0.54, 0, 0.005)], 5), k % 2 ? shell : pale);
    }
    s.add(pipe(THREE, [[d * 0.2, 0.19, 0.1, 0.035], [d * 0.33, 0.27, 0.22, 0.04], [d * 0.25, 0.2, 0.35, 0.05]], 6), shell);
    s.add(new THREE.SphereGeometry(1, 9, 6), shell, { at: [d * 0.2, 0.2, 0.42], scale: [0.062, 0.052, 0.1], turn: [0, d * -0.5, 0] });
    for (const u of [-1, 1]) s.add(new THREE.ConeGeometry(0.026, 0.16, 5).rotateX(Math.PI / 2), u > 0 ? dark : pale, { at: [d * 0.15 + u * 0.03, 0.2, 0.53], turn: [0, u * -0.25 + d * -0.4, 0] });
    s.add(new THREE.CylinderGeometry(0.008, 0.01, 0.08, 4), dark, { at: [d * 0.07, 0.3, 0.17] });
    s.add(new THREE.SphereGeometry(0.017, 6, 5), '#1a1512', { at: [d * 0.07, 0.345, 0.17] });
  }
  return kit.own(s.build());
}

/** A stake of about 3.4 m with a cross-piece and ropes that hang loose; `n` makes three of them. */
export function stake(THREE, kit, n = 0) {
  const s = sculpt(THREE);
  const lean = 0.12 * (n - 1);
  s.add(pipe(THREE, [[0, -1.2, 0, 0.17], [0.02, 0.4, 0, 0.16], [lean * 0.5, 2, 0.03, 0.13], [lean, 3.3, 0, 0.1], [lean, 3.5, 0, 0.02]], 7, 5, 0.12), (v) => (v.y < 0.9 ? '#4e5240' : '#8d7a60'));
  if (n !== 1) s.add(pipe(THREE, [[-1.1, 2.5, 0.12, 0.07], [0, 2.62, 0.14, 0.09], [1.05, 2.48 + n * 0.1, 0.12, 0.06]], 6), '#7f6c53');
  for (const [y, r] of [[2.45, 0.21], [2.55, 0.22], [1.1, 0.2], [1.2, 0.2]]) s.add(new THREE.TorusGeometry(r, 0.035, 5, 12).rotateX(Math.PI / 2), '#b3a17a', { at: [lean * 0.6, y, 0.03], turn: [0.1, 0, 0.08] });
  for (const [x, y, long] of [[-0.8, 2.5, 1.2], [0.75, 2.5, 0.8], [0.14, 1.1, 0.9]]) if (n !== 1 || x < 0.2 && x > 0) s.add(pipe(THREE, [[x, y, 0.16, 0.026], [x + 0.06, y - long * 0.5, 0.22, 0.024], [x - 0.03, y - long, 0.17, 0.02]], 4), '#a8966e');
  return kit.own(s.build());
}

/** A post of 7 m with an arm and an empty cage of iron on a chain, the arm to +x. */
export function gibbet(THREE, kit) {
  const s = sculpt(THREE);
  const [oak, iron] = ['#6c5a46', '#4a3a30'];
  s.add(new THREE.CylinderGeometry(0.17, 0.24, 8.4, 7), oak, { at: [0, 2.8, 0] });
  s.add(new THREE.BoxGeometry(3.6, 0.24, 0.26), oak, { at: [1.3, 6.7, 0] });
  s.add(new THREE.BoxGeometry(0.18, 2.3, 0.2), oak, { at: [0.8, 5.9, 0], turn: [0, 0, -0.78] });
  s.add(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 5), iron, { at: [2.6, 6, 0] });
  for (const y of [3.4, 4.1, 4.75]) s.add(new THREE.TorusGeometry(y > 4.5 ? 0.36 : 0.44, 0.03, 5, 14).rotateX(Math.PI / 2), iron, { at: [2.6, y, 0] });
  for (let k = 0; k < 8; k++) {
    const [c, z] = [Math.cos(k * 0.785), Math.sin(k * 0.785)];
    s.add(pipe(THREE, [[2.6, 3.05, 0, 0.022], [2.6 + c * 0.42, 3.4, z * 0.42, 0.022], [2.6 + c * 0.44, 4.1, z * 0.44, 0.022], [2.6 + c * 0.34, 4.8, z * 0.34, 0.022], [2.6, 5.35, 0, 0.022]], 4), iron);
  }
  return kit.own(s.build());
}

/** A six-sided column of basalt, 1 from its middle to a corner and 1 high; corners point to +z and -z. */
export function hexagon(THREE, kit) {
  const g = new THREE.CylinderGeometry(0.965, 1, 1, 6).toNonIndexed().translate(0, 0.5, 0);
  g.computeVertexNormals();
  return kit.own(g);
}

/** Sharpened trunks that cross each other, about 3 high; they point to +z. */
export function hedgehog(THREE, kit) {
  const s = sculpt(THREE);
  const log = (from, to, r, tone) => {
    const part = (t) => from.map((v, i) => v + (to[i] - v) * t);
    s.add(pipe(THREE, [[...part(0), r], [...part(0.5), r * 0.94], [...part(0.86), r * 0.86], [...part(1), 0.015]], 7), (v) => (Math.hypot(...[v.x, v.y, v.z].map((c, i) => c - to[i])) < 0.75 ? '#cdb48c' : tone));
  };
  log([-1.5, -0.6, -1.1], [1.1, 2.6, 1.5], 0.17, '#7d6a50');
  log([1.4, -0.6, -1.1], [-1.2, 2.7, 1.4], 0.16, '#6d5b45');
  log([0, -0.5, -1.9], [0.1, 1.9, 2.4], 0.18, '#857259');
  s.add(pipe(THREE, [[-2.3, 0.95, -0.05, 0.13], [0, 1.05, 0.05, 0.15], [2.3, 0.9, 0, 0.12]], 7), '#75634b');
  for (const x of [-0.3, 0, 0.3]) s.add(new THREE.TorusGeometry(0.3, 0.04, 5, 10), '#a8966e', { at: [x, 1.05, 0.05], turn: [0.3, 1.2, x] });
  return kit.own(s.build());
}

/** Trunk of a palisade, 1 high with its point, 1 thick. */
export function pale(THREE, kit) {
  const s = sculpt(THREE);
  s.add(new THREE.CylinderGeometry(0.46, 0.5, 0.86, 7).translate(0, 0.43, 0), '#ffffff');
  s.add(new THREE.ConeGeometry(0.46, 0.14, 7).translate(0, 0.93, 0), '#ffe6c0');
  return kit.own(s.build());
}

/** Hut under an upturned boat, 13 m long (x), with a door to +z. */
export function boatHut(THREE, kit, n = 0) {
  const s = sculpt(THREE);
  const L = 13;
  const planks = 7;
  const tones = [['#7a6449', '#6b573f', '#87704f'], ['#6d6455', '#7d7261', '#5e564a'], ['#7f5240', '#6b4536', '#8a5e48']][n % 3];
  const half = (t) => [2.9 * (1 - Math.abs(t) ** 2.8) + 0.02, 1.7 + 2.7 * (1 - 0.35 * Math.abs(t) ** 3)];
  const point = (t, b, d) => {
    const [w, high] = half(t);
    return [(t * L) / 2, 1.5 + (high - 1.5) * Math.max(0, Math.cos(b)) ** 0.8, d * w * Math.sin(b) ** 0.72];
  };
  for (let j = 0; j < planks; j++) for (const d of [-1, 1]) {
    const position = [];
    for (let i = 0; i < 18; i++) {
      const [t0, t1] = [(i / 18) * 2 - 1, ((i + 1) / 18) * 2 - 1];
      const [b0, b1] = [(j / planks) * 1.5708, ((j + 1) / planks) * 1.5708];
      const lap = (p) => [p[0], p[1], p[2] + d * 0.07];
      const q = [point(t0, b0, d), point(t1, b0, d), lap(point(t1, b1, d)), lap(point(t0, b1, d))];
      for (const k of d > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) position.push(...q[k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    s.add(g, tones[(j + (d > 0 ? 1 : 0)) % 3]);
  }
  s.add(pipe(THREE, [[-6.9, 2.4, 0, 0.1], [-5, 4, 0, 0.17], [0, 4.5, 0, 0.19], [5, 4, 0, 0.17], [6.9, 2.4, 0, 0.1]], 6), '#4e3f30');
  // It stands on a wall of stones and planks.
  for (const d of [-1, 1]) for (let i = -6; i <= 6; i++) {
    const [w] = half(i / 7);
    if (d > 0 && Math.abs(i) < 1) continue;
    s.add(new THREE.BoxGeometry(1.06, 1.9, 0.45), i % 2 ? '#80695c' : '#6d584e', { at: [(i / 7) * 6.5, 0.65, d * (w - 0.35)], turn: [0, 0, 0.04 * (dice(i, d) - 0.5)] });
  }
  s.add(new THREE.BoxGeometry(1.3, 1.9, 0.12), '#3a2c20', { at: [0, 0.9, 2.4], turn: [0, 0.35, 0] });
  for (const x of [-0.8, 0.8]) s.add(new THREE.BoxGeometry(0.2, 2.2, 0.3), '#4e3f30', { at: [x, 0.9, 2.65] });
  s.add(new THREE.CylinderGeometry(0.2, 0.24, 1.6, 7), '#4a4441', { at: [3.2, 4.4, 0.6] });
  return kit.own(s.build());
}

/** The backbone and ribs of a whale, 24 m long, half in the sand; its head lies at +x. */
export function whaleBones(THREE, kit) {
  const s = sculpt(THREE);
  const bone = (v) => (v.y < 0.5 ? '#cfc4a4' : '#efe8d4');
  for (let k = 0; k < 22; k++) {
    const t = k / 21;
    const x = 9 - t * 21;
    const r = 0.46 * (1 - 0.7 * t);
    s.add(new THREE.CylinderGeometry(r, r, 0.72, 8).rotateZ(Math.PI / 2), bone, { at: [x, 0.35 - 0.3 * t, 0.7 * Math.sin(t * 4)] });
    s.add(new THREE.BoxGeometry(0.3, 1.5 * (1 - 0.8 * t), 0.14), bone, { at: [x, 0.9 - 0.7 * t, 0.7 * Math.sin(t * 4)], turn: [0, 0, 0.3] });
    if (k < 1 || k > 12) continue;
    const high = 4.6 * Math.sin(0.55 + (k / 13) * 2.1);
    for (const d of [-1, 1]) {
      if (dice(k, d) < 0.14) continue;
      const cut = dice(d, k) < 0.25 ? 3 : 5;
      s.add(pipe(THREE, [[0, 0.3, 0, 0.17], [-0.1, 0.5 + high * 0.28, d * high * 0.42, 0.18], [-0.25, high * 0.72, d * high * 0.56, 0.15], [-0.5, high, d * high * 0.42, 0.11], [-0.7, high * 1.08, d * high * 0.2, 0.05]].slice(0, cut).map(([px, y, z, w]) => [px + x, y, z + 0.7 * Math.sin(t * 4), w]), 7), bone);
    }
  }
  s.add(new THREE.SphereGeometry(1, 16, 10), bone, { at: [11.2, 0.6, 0], scale: [2.3, 1.25, 1.7], shape: (v) => v.set(v.x, v.y * (1 - 0.4 * Math.max(0, v.x)), v.z * (1 - 0.35 * Math.max(0, v.x))) });
  for (const d of [-1, 1]) s.add(pipe(THREE, [[10.4, 0.1, d * 1.7, 0.24], [13.5, 0.3, d * 1.9, 0.26], [16.5, 0.5, d * 1.1, 0.2], [18, 0.8, d * 0.25, 0.09]], 8), bone);
  return kit.own(s.build());
}
