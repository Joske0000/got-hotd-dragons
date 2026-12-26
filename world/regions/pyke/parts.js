// What only the reavers of the western isles have: the kraken, bridges of rope that swing in the wind, sheds for ships,
// racks of drying fish and a shrine of bones and driftwood.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';

export const LIVERY = { coat: '#2b2d31', cape: '#3d3a34', helm: '#74777a' };
export const CLOTHS = ['#4a4c4e', '#5d5346', '#39444a', '#6a6255', '#2d2f33', '#54483c', '#737067'];

/** A kraken about 1 wide and high, looking to +z; flat as an emblem, or as deep as it is scaled. */
export function kraken(THREE, kit, skin = '#d8a63a', dark = '#9c7220') {
  const s = sculpt(THREE);
  s.add(new THREE.LatheGeometry([[0.001, 0.5], [0.05, 0.46], [0.1, 0.36], [0.125, 0.24], [0.12, 0.12], [0.085, 0.03], [0.1, -0.03], [0.07, -0.1], [0.001, -0.12]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 30), skin, { shape: (v) => v.multiply(new THREE.Vector3(1 + 0.03 * Math.sin(v.y * 40), 1, 1)) });
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(0.1, 14, 8), dark, { at: [d * 0.085, 0.385, -0.01], turn: [0, 0, d * 0.75], scale: [1.25, 0.62, 0.14] });
    s.add(new THREE.SphereGeometry(0.03, 8, 6), '#1a1512', { at: [d * 0.062, -0.01, 0.075] });
    // Four arms on each side: they reach out, sink and curl up at the end.
    for (let k = 0; k < 4; k++) {
      const out = 0.47 - k * 0.115;
      const low = -0.1 - k * 0.12;
      const z = 0.03 * (k % 2 ? 1 : -1);
      s.add(pipe(THREE, [[d * 0.05, -0.06, z, 0.036], [d * out * 0.55, low + 0.06, z, 0.032], [d * out * 0.95, low - 0.05, z, 0.026], [d * (out + 0.03), low + 0.07, z, 0.02], [d * (out - 0.06), low + 0.11, z, 0.014], [d * (out - 0.085), low + 0.045, z, 0.006]], 10), k % 2 ? dark : skin);
    }
  }
  return kit.own(s.build());
}

/**
 * A bridge of ropes and planks from [x, y, z] to [x, y, z] that sags by `sag` metres. Its ends hang on posts.
 * Returns `update(time)`: the wind swings it about the line between its ends.
 */
export function ropeBridge(THREE, kit, material, from, to, { wide = 2.6, sag = 4, seed = 1 } = {}) {
  const s = sculpt(THREE);
  const [dx, dy, dz] = to.map((v, i) => v - from[i]);
  const long = Math.hypot(dx, dy, dz);
  const drop = (t) => -4 * sag * t * (1 - t);
  const n = Math.round(long / 0.62);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const h = dice(i, seed);
    if (h < 0.05) continue; // one is always missing
    const tilt = Math.atan((-4 * sag * (1 - 2 * t)) / long);
    s.add(new THREE.BoxGeometry(0.46, 0.09, wide * (0.92 + 0.12 * h)), ['#6b5c49', '#7c6d58', '#5a4d3e', '#857866'][i % 4], { at: [t * long, drop(t), 0], turn: [0, 0.09 * (h - 0.5), tilt] });
  }
  const rope = (z, up, r) => s.add(pipe(THREE, Array.from({ length: 9 }, (_, k) => [(k / 8) * long, drop(k / 8) + up, z, r]), 5), '#9a8a68');
  for (const d of [-1, 1]) {
    rope(d * wide * 0.44, -0.1, 0.075);
    rope(d * wide * 0.52, 1.25, 0.065);
    for (let i = 1; i < n; i += 3) {
      const t = i / n;
      s.add(new THREE.CylinderGeometry(0.022, 0.022, 1.36, 4), '#8a7b5c', { at: [t * long, drop(t) + 0.57, d * wide * 0.48], turn: [d * 0.08, 0, 0] });
    }
  }
  const swing = new THREE.Mesh(kit.own(s.build()), material);
  swing.castShadow = swing.receiveShadow = true;
  swing.userData.soft = true;
  const hang = new THREE.Group();
  hang.position.set(...from);
  hang.rotation.order = 'YZX';
  hang.rotation.set(0, -Math.atan2(dz, dx), Math.asin(dy / long));
  hang.add(swing);
  kit.group.add(hang);
  return (time) => {
    const gust = 0.6 + 0.4 * Math.sin(time * 0.23 + seed);
    swing.rotation.x = gust * (0.09 * Math.sin(time * 1.15 + seed * 2) + 0.03 * Math.sin(time * 2.7 + seed));
  };
}

/** Shed for a ship, open towards `a`: low walls of field stones, a roof of turf on bent oak. */
export function shipShed(stage, turf, x, z, a, { w = 9, d = 30 } = {}) {
  const { kit, mat, add, beside, ground } = stage;
  const y = Math.min(ground(...beside(x, z, a, 0, d / 2)), ground(...beside(x, z, a, 0, -d / 2)));
  const at = (u, v) => beside(x, z, a, u, v);
  for (const s of [-1, 1]) {
    add(kit.box, mat.stone, at((s * w) / 2, 0)[0], y - 2, at((s * w) / 2, 0)[1], 1.3, 4.4, d, { ry: a });
    add(kit.box, mat.timber, at(s * (w / 2 - 0.7), d / 2)[0], y - 1, at(s * (w / 2 - 0.7), d / 2)[1], 0.4, 4.4, 0.4, { ry: a });
  }
  add(kit.box, mat.stone, at(0, -d / 2)[0], y - 2, at(0, -d / 2)[1], w + 1.2, 5.4, 1.2, { ry: a });
  kit.gable(turf, { x, y: y + 2.3, z, w: d + 1.6, d: w + 3, rise: 4, ry: a + Math.PI / 2, thick: 0.45 });
  for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) add(kit.box, mat.timber, at(s * w * 0.27, (k / 5 - 0.5) * d)[0], y + 2.2, at(s * w * 0.27, (k / 5 - 0.5) * d)[1], w * 0.66, 0.26, 0.26, { ry: a, rz: -s * 0.72 });
  return y;
}

/** Racks with split fish drying in the wind. */
export function fishRack(stage, x, z, a, long = 9) {
  const { ground, near, beside } = stage;
  near.add(x, ground(x, z), z, (put, r) => {
    for (const v of [0, 2.2]) {
      const posts = Math.round(long / 3);
      for (let k = 0; k <= posts; k++) {
        const [px, pz] = beside(x, z, a, (k / posts - 0.5) * long, v);
        put('bar', { x: px, y: ground(px, pz) - 0.3, z: pz, sx: 0.12, sy: 2.6, sz: 0.12 });
      }
      const y = ground(...beside(x, z, a, 0, v));
      for (const h of [1.3, 2.1]) {
        const [px, pz] = beside(x, z, a, -long / 2, v);
        put('bar', { x: px, y: y + h, z: pz, sx: 0.08, sy: long, sz: 0.08, ry: a, rz: -Math.PI / 2 });
        for (let u = -long / 2 + 0.3; u < long / 2; u += 0.42) {
          const [fx, fz] = beside(x, z, a, u, v);
          put('box', { x: fx, y: y + h - 0.62, z: fz, sx: 0.2, sy: 0.6, sz: 0.05, ry: a + r.range(-0.4, 0.4), color: r.pick(['#b9ae96', '#a59a84', '#c9bfa8', '#8e8574']) });
        }
      }
    }
  });
}
