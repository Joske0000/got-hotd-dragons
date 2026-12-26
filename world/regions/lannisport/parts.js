// What the lords of the west have everywhere: lions, in stone and in gold, crimson and gold.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';

export const LIVERY = { coat: '#7c1a1e', cape: '#9c2226', helm: '#d8ab4c' };
export const CLOTHS = ['#8a3a32', '#a5813f', '#6f4a3a', '#b09a74', '#5a4a58', '#7a6a4a', '#94604a'];

/** A lion looking to +z, in the colours of `tone`: [body, mane]. pose 'sit' is 2.3 high, 'lie' 1.5 high and 2.9 long. */
export function lion(THREE, kit, pose = 'sit', tone = ['#ffffff', '#dccfae']) {
  const s = sculpt(THREE);
  const [body, mane] = tone;
  const sit = pose === 'sit';
  const ball = (r, at, scale, color = body, turn) => s.add(new THREE.SphereGeometry(r, 16, 12), color, { at, scale, turn });
  // Chest and neck; the head lies in front of a wheel of hair.
  const [hy, hz] = sit ? [1.88, 0.34] : [1.12, 0.98];
  if (sit) {
    s.add(pipe(THREE, [[0, 0.42, -0.52, 0.34], [0, 0.72, -0.3, 0.42], [0, 1.1, -0.02, 0.42], [0, 1.45, 0.12, 0.37], [0, 1.75, 0.18, 0.28]], 16), body);
    for (const d of [-1, 1]) {
      ball(0.36, [d * 0.33, 0.4, -0.38], [0.72, 1.05, 1.25]);
      s.add(pipe(THREE, [[d * 0.4, 0.14, -0.1, 0.16], [d * 0.42, 0.1, 0.28, 0.14], [d * 0.42, 0.09, 0.46, 0.13]], 10), body);
      s.add(pipe(THREE, [[d * 0.24, 1.3, 0.16, 0.2], [d * 0.25, 0.8, 0.34, 0.15], [d * 0.25, 0.3, 0.4, 0.115], [d * 0.25, 0.12, 0.46, 0.14]], 12), body);
      for (let k = -1; k <= 1; k++) ball(0.06, [d * 0.25 + k * 0.07, 0.07, 0.6], [1, 0.9, 1.3]);
    }
    s.add(pipe(THREE, [[0, 0.16, -0.8, 0.08], [0.4, 0.09, -0.92, 0.07], [0.72, 0.08, -0.5, 0.06], [0.76, 0.08, 0.05, 0.05]], 8), body);
    ball(0.12, [0.76, 0.12, 0.14], [0.8, 0.8, 1.5], mane);
  } else {
    s.add(pipe(THREE, [[0, 0.42, -1.12, 0.3], [0, 0.5, -0.7, 0.4], [0, 0.52, 0, 0.38], [0, 0.62, 0.5, 0.42], [0, 0.88, 0.76, 0.34]], 16), body);
    for (const d of [-1, 1]) {
      ball(0.36, [d * 0.3, 0.38, -0.82], [0.7, 1, 1.2]);
      s.add(pipe(THREE, [[d * 0.42, 0.13, -0.8, 0.14], [d * 0.48, 0.1, -0.35, 0.12]], 9), body);
      s.add(pipe(THREE, [[d * 0.3, 0.52, 0.5, 0.2], [d * 0.32, 0.16, 0.72, 0.15], [d * 0.3, 0.12, 1.45, 0.125]], 11), body);
      for (let k = -1; k <= 1; k++) ball(0.06, [d * 0.3 + k * 0.07, 0.08, 1.57], [1, 0.9, 1.3]);
    }
    s.add(pipe(THREE, [[0, 0.3, -1.36, 0.08], [0.35, 0.1, -1.55, 0.07], [0.7, 0.08, -1.2, 0.06]], 8), body);
    ball(0.12, [0.74, 0.1, -1.06], [0.8, 0.8, 1.5], mane);
  }
  ball(0.42, [0, hy - 0.12, hz - 0.2], [1.02, 1.12, 0.86], mane);
  // Thick locks lie back from the face and fall.
  for (let row = 0; row < 4; row++) for (let k = 0; k < 13; k++) {
    const a = ((k + (row % 2) / 2) / 13) * 6.283;
    const [u, v] = [Math.sin(a), Math.cos(a)];
    const r = 0.25 + row * 0.055;
    const z = hz + 0.14 - row * 0.14;
    const at = (d, back, fall) => [u * (r + d), hy - 0.02 + v * (r + d) * 1.05 - fall, z - back];
    s.add(pipe(THREE, [[...at(-0.05, 0, 0), 0.085], [...at(0.07, 0.07, 0.02), 0.095], [...at(0.1, 0.19, 0.09), 0.07], [...at(0.07, 0.3, 0.19), 0.015]], 7), (k + row) % 2 ? body : mane);
  }
  // Locks fall down over the chest.
  for (let k = -2; k <= 2; k++) s.add(pipe(THREE, [[k * 0.09, hy - 0.3, hz + 0.02, 0.1], [k * 0.1, hy - 0.52, hz + 0.02 - 0.02 * Math.abs(k), 0.09], [k * 0.07, hy - 0.8 + Math.abs(k) * 0.07, hz - 0.02, 0.012]], 7), k % 2 ? body : mane);
  ball(0.27, [0, hy, hz + 0.1], [0.92, 1, 0.95]);
  s.add(pipe(THREE, [[0, hy + 0.09, hz + 0.24, 0.1], [0, hy - 0.02, hz + 0.42, 0.105], [0, hy - 0.05, hz + 0.47, 0.06]], 10), body);
  for (const d of [-1, 1]) ball(0.095, [d * 0.075, hy - 0.09, hz + 0.4], [1, 0.8, 1]);
  ball(0.05, [0, hy + 0.02, hz + 0.5], [1.3, 0.8, 0.8], mane);
  ball(0.1, [0, hy - 0.19, hz + 0.32], [1.1, 0.7, 1.1]);
  for (const d of [-1, 1]) {
    ball(0.085, [d * 0.23, hy + 0.24, hz + 0.06], [1, 1, 0.55]);
    ball(0.032, [d * 0.115, hy + 0.07, hz + 0.31], [1, 0.8, 0.8], '#4a3a24');
    s.add(pipe(THREE, [[d * 0.05, hy + 0.12, hz + 0.35, 0.03], [d * 0.17, hy + 0.14, hz + 0.28, 0.025]], 6), body);
  }
  return kit.own(s.build());
}

/** The lion rampant of the shield, about 1 high, flat, looking to +z and walking to -x. */
export function rampant(THREE, kit, tone = ['#e8b545', '#c58f2c']) {
  const s = sculpt(THREE);
  const [gold, deep] = tone;
  const flat = { scale: [1, 1, 0.4] };
  const limb = (...points) => s.add(pipe(THREE, points.map(([x, y, r]) => [x, y, 0, r]), 9), gold, flat);
  limb([0.1, -0.2, 0.1], [0.04, -0.06, 0.1], [0, 0.1, 0.12], [-0.02, 0.24, 0.11], [-0.05, 0.33, 0.07]);
  limb([0.1, -0.2, 0.1], [-0.04, -0.27, 0.07], [0.02, -0.4, 0.04], [-0.1, -0.44, 0.045]);
  limb([0.14, -0.2, 0.09], [0.2, -0.32, 0.055], [0.12, -0.44, 0.04], [0.02, -0.5, 0.045]);
  limb([-0.05, 0.2, 0.07], [-0.2, 0.24, 0.05], [-0.3, 0.33, 0.045]);
  limb([-0.05, 0.1, 0.07], [-0.2, 0.08, 0.05], [-0.33, 0.14, 0.045]);
  limb([0.17, -0.2, 0.035], [0.32, -0.16, 0.03], [0.26, 0.04, 0.026], [0.36, 0.2, 0.024], [0.27, 0.3, 0.02]);
  s.add(new THREE.SphereGeometry(0.055, 9, 7), deep, { at: [0.26, 0.33, 0], scale: [0.9, 1.4, 0.5] });
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * 6.283;
    s.add(new THREE.ConeGeometry(0.05, 0.16, 5), deep, { at: [-0.05 + Math.sin(a) * 0.13, 0.36 + Math.cos(a) * 0.14, -0.01], turn: [0, 0, -a], scale: [1, 1, 0.5] });
  }
  s.add(new THREE.SphereGeometry(0.105, 14, 10), gold, { at: [-0.07, 0.38, 0.015], scale: [1, 1, 0.5] });
  s.add(pipe(THREE, [[-0.12, 0.38, 0.02, 0.06], [-0.21, 0.355, 0.02, 0.035]], 8), gold, flat);
  s.add(new THREE.SphereGeometry(0.014, 6, 5), '#3a2412', { at: [-0.12, 0.41, 0.065] });
  for (const [x, y] of [[-0.33, 0.35], [-0.36, 0.155], [-0.14, -0.44], [-0.02, -0.51]]) for (let k = -1; k <= 1; k++) s.add(new THREE.ConeGeometry(0.014, 0.07, 4), deep, { at: [x - 0.02, y + k * 0.03, 0], turn: [0, 0, 1.57] });
  return kit.own(s.build());
}
