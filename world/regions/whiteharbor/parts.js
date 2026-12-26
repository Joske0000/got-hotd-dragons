// What only the white city has: mermaids with lamps, merman and trident of its lords, seals.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';

export const LIVERY = { coat: '#1f7f7c', cape: '#16605f', helm: '#c9d2d6' };
export const CLOTHS = ['#5f7f86', '#8a8578', '#3f6a6a', '#a59a82', '#6b5a4c', '#4b5560', '#b8b2a2'];

/** The grid of the city: `place(u, n)` is u metres east along the quay and n metres up the hill. */
export function gridOf({ frame: { at: [x, z], turn_deg } }) {
  const sea = (turn_deg * Math.PI) / 180;
  const [c, s] = [Math.cos(sea), -Math.sin(sea)];
  return { sea, up: sea + Math.PI, east: sea + Math.PI / 2, west: sea - Math.PI / 2, place: (u, n) => [x + u * c + n * s, z + u * s - n * c] };
}

/** One of the sea folk in stone, 2.3 high on a coiled tail, looking to +z. holds: 'bowl' in both arms, or 'trident'. */
export function seafolk(THREE, kit, holds = 'bowl') {
  const s = sculpt(THREE);
  const [stone, edge] = ['#ffffff', '#d3d8d6'];
  const old = holds === 'trident';
  const wide = old ? 1.3 : 1;
  const scales = (v) => (Math.sin(v.y * 34) * Math.sin(Math.atan2(v.x, v.z) * 9 + Math.floor(v.y * 10.8) * 1.571) > 0.35 ? edge : stone);
  // The tail lies in a ring and lifts its fluke behind.
  const tail = [[0.72, 0.62, -0.42, 0.05], [0.8, 0.32, -0.2, 0.09], [0.66, 0.15, 0.22, 0.13], [0.2, 0.14, 0.52, 0.17], [-0.34, 0.17, 0.4, 0.21], [-0.5, 0.24, -0.02, 0.24], [-0.22, 0.42, -0.24, 0.27], [0, 0.78, -0.08, 0.27], [0, 1.12, 0, 0.215 * wide]];
  s.add(pipe(THREE, tail, 16), scales);
  for (const d of [-1, 1]) s.add(new THREE.SphereGeometry(0.24, 12, 8), edge, { at: [0.7 + d * 0.16, 0.86, -0.5], turn: [-0.2, 0, -d * 0.55], scale: [0.55, 1.2, 0.14] });
  for (let k = 0; k < 7; k++) s.add(new THREE.ConeGeometry(0.05, 0.2, 5), edge, { at: [Math.sin(k * 0.898) * 0.23 * wide, 1.08, Math.cos(k * 0.898) * 0.21], turn: [Math.PI, 0, 0] });
  // Body in a close coat of scales, neck and head.
  s.add(pipe(THREE, [[0, 1.05, 0, 0.215 * wide], [0, 1.24, 0.01, 0.17 * wide], [0, 1.46, 0.02, 0.21 * wide], [0, 1.62, 0, 0.2 * wide], [0, 1.72, 0, 0.1], [0, 1.84, 0.01, 0.075]], 18), scales);
  s.add(new THREE.SphereGeometry(0.13, 18, 14), stone, { at: [0, 1.96, 0.03], scale: [0.88, 1.12, 0.98] });
  s.add(new THREE.ConeGeometry(0.022, 0.07, 6), stone, { at: [0, 1.95, 0.165], turn: [0.35, 0, 0] });
  // Hair falls over the back in waves.
  for (let k = -3; k <= 3; k++) s.add(pipe(THREE, [[k * 0.03, 2.1, 0.02, 0.05], [k * 0.05, 2.02, -0.11, 0.07], [k * 0.075, 1.75, -0.18 - 0.02 * (k % 2), 0.075], [k * 0.085, 1.45, -0.24 + 0.03 * (k % 2), 0.06], [k * 0.1, 1.15 + 0.06 * Math.abs(k), -0.25, 0.02]], 7), edge);
  const arm = (d, elbow, hand) => {
    s.add(pipe(THREE, [[d * 0.17 * wide, 1.62, 0, 0.085 * wide], [d * elbow[0], elbow[1], elbow[2], 0.065 * wide], [d * hand[0], hand[1], hand[2], 0.045 * wide]], 9), stone);
    s.add(new THREE.SphereGeometry(0.055 * wide, 9, 7), stone, { at: [d * hand[0], hand[1], hand[2]] });
  };
  if (old) {
    for (let k = -2; k <= 2; k++) s.add(pipe(THREE, [[k * 0.035, 1.9, 0.13, 0.05], [k * 0.05, 1.72, 0.2, 0.055], [k * 0.05, 1.5 + Math.abs(k) * 0.05, 0.25, 0.015]], 7), edge);
    for (let k = 0; k < 9; k++) s.add(new THREE.ConeGeometry(0.028, 0.15, 5), edge, { at: [Math.sin(k * 0.698) * 0.12, 2.13, Math.cos(k * 0.698) * 0.12 + 0.02] });
    arm(1, [0.42, 1.42, 0.16], [0.46, 1.62, 0.4]);
    arm(-1, [0.42, 1.36, 0.02], [0.3, 1.18, 0.24]);
    s.add(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), edge, { at: [0.47, 1.4, 0.42] });
    for (const k of [-1, 0, 1]) s.add(pipe(THREE, [[0.47, 2.5, 0.42, 0.03], [0.47 + k * 0.15, 2.56, 0.42, 0.03], [0.47 + k * 0.16, 2.9 + (k ? 0 : 0.1), 0.42, 0.012]], 6), edge);
  } else {
    arm(1, [0.32, 1.38, 0.2], [0.2, 1.42, 0.44]);
    arm(-1, [0.32, 1.38, 0.2], [0.2, 1.42, 0.44]);
    s.add(new THREE.LatheGeometry([[0.001, 1.34], [0.12, 1.35], [0.26, 1.45], [0.31, 1.56], [0.27, 1.56], [0.2, 1.47], [0.001, 1.44]].map(([r, y]) => new THREE.Vector2(r, y)), 20), edge, { at: [0, 0, 0.52] });
  }
  return kit.own(s.build());
}

/** Emblem of the lords: a merman with a trident before nothing, about 1 high, flat, looking to +z. */
export function merman(THREE, kit) {
  const s = sculpt(THREE);
  const [white, green, dark] = ['#f2f4ef', '#3c9a8c', '#26706a'];
  const flat = [1, 1, 0.45];
  s.add(pipe(THREE, [[0, 0.06, 0, 0.1], [0.02, -0.08, 0, 0.1], [-0.1, -0.22, 0, 0.085], [-0.16, -0.36, 0, 0.06], [-0.05, -0.46, 0, 0.045], [0.12, -0.42, 0, 0.03]], 10), green, { scale: flat });
  for (const d of [-1, 1]) s.add(new THREE.SphereGeometry(0.09, 10, 7), dark, { at: [0.2, -0.4 + d * 0.06, 0], turn: [0, 0, d * 0.55], scale: [1.2, 0.5, 0.25] });
  s.add(pipe(THREE, [[0, 0.05, 0, 0.1], [0, 0.18, 0, 0.12], [0, 0.27, 0, 0.09], [0, 0.32, 0, 0.04]], 10), white, { scale: flat });
  s.add(new THREE.SphereGeometry(0.07, 12, 9), white, { at: [0, 0.39, 0.01], scale: [0.9, 1.1, 0.7] });
  s.add(new THREE.ConeGeometry(0.075, 0.18, 8), green, { at: [0, 0.29, 0.035], turn: [Math.PI, 0, 0], scale: [1, 1, 0.5] });
  s.add(pipe(THREE, [[0.09, 0.24, 0, 0.04], [0.2, 0.16, 0.02, 0.03], [0.27, 0.24, 0.03, 0.028]], 7), white);
  s.add(pipe(THREE, [[-0.09, 0.24, 0, 0.04], [-0.21, 0.12, 0.02, 0.03], [-0.13, 0.04, 0.03, 0.026]], 7), white);
  s.add(new THREE.BoxGeometry(0.028, 0.86, 0.03), '#2b2f31', { at: [0.28, 0.1, 0.03] });
  for (const k of [-1, 0, 1]) s.add(new THREE.ConeGeometry(0.022, 0.18, 5), '#2b2f31', { at: [0.28 + k * 0.065, 0.6, 0.03] });
  s.add(new THREE.BoxGeometry(0.16, 0.026, 0.03), '#2b2f31', { at: [0.28, 0.52, 0.03] });
  return kit.own(s.build());
}

/** Trident for the tips of roofs, 1 high. */
export function trident(THREE, kit) {
  const s = sculpt(THREE);
  s.add(new THREE.CylinderGeometry(0.022, 0.03, 0.62, 7), '#ffffff', { at: [0, 0.31, 0] });
  for (const k of [-1, 0, 1]) s.add(pipe(THREE, [[0, 0.56, 0, 0.028], [k * 0.17, 0.62, 0, 0.026], [k * 0.18, 0.86 + (k ? 0 : 0.1), 0, 0.02], [k * 0.18, 0.94 + (k ? 0 : 0.1), 0, 0.002]], 6), '#ffffff');
  return kit.own(s.build());
}

/** A seal on a rock, 1.7 long, its head up and looking to +z. */
export function seal(THREE, kit) {
  const s = sculpt(THREE);
  const spots = (v) => (Math.sin(v.x * 21 + v.z * 9) * Math.sin(v.z * 17 + v.y * 11) > 0.5 ? '#a9a59c' : '#ffffff');
  s.add(pipe(THREE, [[0, 0.1, -0.86, 0.03], [0, 0.14, -0.6, 0.13], [0, 0.23, -0.2, 0.24], [0, 0.27, 0.2, 0.26], [0, 0.42, 0.48, 0.19], [0, 0.6, 0.6, 0.125], [0, 0.69, 0.71, 0.105], [0, 0.66, 0.83, 0.055], [0, 0.65, 0.87, 0.012]], 14), spots);
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(0.16, 9, 6), '#cfcac0', { at: [d * 0.27, 0.12, 0.28], turn: [0.1, d * 0.5, d * -0.5], scale: [1.4, 0.25, 0.75] });
    s.add(new THREE.SphereGeometry(0.15, 9, 6), '#cfcac0', { at: [d * 0.12, 0.09, -0.95], turn: [0, d * 0.4, 0], scale: [0.5, 0.2, 1.3] });
    s.add(new THREE.SphereGeometry(0.018, 6, 5), '#111111', { at: [d * 0.055, 0.72, 0.785] });
  }
  return kit.own(s.build());
}
