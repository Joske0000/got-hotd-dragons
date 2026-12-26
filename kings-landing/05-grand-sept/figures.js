// The Seven in marble, each with a sign of its own: Father (scales), Mother (child), Warrior (sword and shield), Maid
// (flowers), Smith (hammer), Crone (lantern) and the hooded Stranger. 2 units tall, looking to +z, with vertex colours.
import { pipe, sculpt } from '../shared/sculpt.js';

const STONE = '#d9d0bf';
const SHADE = '#bdb3a0';
const GOLD = '#d2a445';

export const SEVEN = ['father', 'mother', 'warrior', 'maid', 'smith', 'crone', 'stranger'];

export function figure(THREE, kit, who) {
  const s = sculpt(THREE);
  const at = SEVEN.indexOf(who);
  const wide = { father: 1.08, warrior: 1.12, smith: 1.14, maid: 0.9 }[who] ?? 1;
  // A robe that falls in folds, deeper towards the hem.
  const profile = [[0, 0], [0.43, 0], [0.41, 0.12], [0.33, 0.6], [0.235, 1.02], [0.215, 1.12], [0.25, 1.3], [0.27, 1.46], [0.22, 1.58], [0.1, 1.65], [0.085, 1.74]];
  s.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48), STONE, {
    shape(v) {
      const a = Math.atan2(v.z, v.x);
      const low = Math.max(0, 1 - v.y / 1.15);
      const fold = 1 + (0.09 * Math.cos(a * 11 + Math.sin(v.y * 3 + at) * 0.8) + 0.05 * Math.cos(a * 5 + at)) * low + 0.02 * Math.cos(a * 16 + v.y * 9);
      return v.set(v.x * fold * wide, v.y, v.z * fold * 0.74);
    },
  });
  // Sash and its falling ends.
  s.add(new THREE.TorusGeometry(0.225 * wide, 0.028, 6, 26).rotateX(Math.PI / 2), SHADE, { at: [0, 1.08, 0], scale: [1, 1, 0.78] });
  for (const u of [-0.03, 0.035]) s.add(new THREE.BoxGeometry(0.05, 0.42, 0.02), SHADE, { at: [u, 0.88, 0.2], turn: [-0.18, 0, u * 2] });
  // A cloak from the shoulders to the ground.
  s.add(new THREE.CylinderGeometry(0.29 * wide, 0.5, 1.52, 30, 5, true, Math.PI * 0.62, Math.PI * 0.76), who === 'stranger' ? '#bfb7a8' : SHADE, {
    at: [0, 0.77, -0.015],
    shape(v) {
      const a = Math.atan2(v.x, v.z);
      const fold = 1 + 0.07 * Math.cos(a * 13 + at) * (0.8 - v.y);
      return v.set(v.x * fold, v.y, v.z * fold * 0.84);
    },
  });
  s.add(new THREE.SphereGeometry(0.115, 18, 14), STONE, { at: [0, 1.85, 0.012], scale: [0.9, 1.22, 1] });
  s.add(new THREE.ConeGeometry(0.024, 0.07, 5), STONE, { at: [0, 1.845, 0.13], turn: [-0.25, 0, 0] });
  const covered = ['mother', 'crone', 'stranger'].includes(who);
  if (covered) {
    // Hood or veil, open to the front.
    s.add(new THREE.SphereGeometry(who === 'stranger' ? 0.185 : 0.155, 18, 14, Math.PI * 0.82, Math.PI * 1.36), SHADE, { at: [0, 1.86, -0.02], turn: [0, Math.PI / 2 + Math.PI, 0], scale: [1, 1.22, 1.06] });
    s.add(new THREE.CylinderGeometry(0.13, 0.27, 0.36, 18, 1, true, Math.PI * 0.5, Math.PI), SHADE, { at: [0, 1.68, -0.02], scale: [1, 1, 0.9] });
  } else {
    s.add(new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), SHADE, { at: [0, 1.875, -0.018], scale: [0.96, 1.15, 1.02] });
    if (who === 'maid') s.add(pipe(THREE, [[0, 1.9, -0.11, 0.07], [0.02, 1.7, -0.19, 0.065], [-0.01, 1.4, -0.25, 0.045], [0, 1.16, -0.27, 0.015]], 8, 4), SHADE);
  }
  if (who === 'father' || who === 'smith') s.add(new THREE.ConeGeometry(0.085, who === 'father' ? 0.3 : 0.17, 10), SHADE, { at: [0, who === 'father' ? 1.68 : 1.72, 0.085], turn: [Math.PI - 0.12, 0, 0], scale: [1, 1, 0.6] });
  if (who === 'father') for (let k = 0; k < 7; k++) s.add(new THREE.ConeGeometry(0.022, 0.09, 5), GOLD, { at: [Math.sin(k * 0.898) * 0.115, 1.98, Math.cos(k * 0.898) * 0.115] });
  if (who === 'warrior') {
    s.add(new THREE.SphereGeometry(0.145, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), GOLD, { at: [0, 1.86, 0], scale: [0.95, 1.16, 1.05] });
    s.add(new THREE.BoxGeometry(0.02, 0.1, 0.26), GOLD, { at: [0, 2.03, -0.01] });
    for (const d of [-1, 1]) s.add(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), SHADE, { at: [d * 0.29, 1.5, 0], turn: [0, 0, -d * 0.5] });
  }

  // Arms: from the shoulder over the elbow to the hand, in wide sleeves.
  const HANDS = {
    father: [[-0.46, 1.42, 0.26], [0.2, 1.02, 0.3]], mother: [[-0.1, 1.24, 0.3], [0.14, 1.16, 0.31]], warrior: [[-0.12, 1.12, 0.34], [0.42, 1.06, 0.16]], maid: [[-0.1, 1.2, 0.31], [0.1, 1.17, 0.31]],
    smith: [[-0.33, 1.08, 0.25], [0.3, 1.02, 0.2]], crone: [[-0.4, 1.5, 0.3], [0.31, 1.2, 0.24]], stranger: [[-0.1, 1.05, 0.29], [0.1, 1.05, 0.29]],
  }[who];
  HANDS.forEach(([x, y, z], k) => {
    const d = k ? 1 : -1;
    const elbow = [d * 0.35 * wide, Math.min(1.24, (y + 1.3) / 2), 0.05 + z * 0.25];
    s.add(pipe(THREE, [[d * 0.22 * wide, 1.5, 0, 0.085], [...elbow, 0.085], [x * 0.82 + elbow[0] * 0.18, y * 0.82 + elbow[1] * 0.18, z * 0.82, 0.098]], 10, 5, 0.12), STONE);
    s.add(new THREE.SphereGeometry(0.045, 8, 6), STONE, { at: [x, y, z], scale: [0.9, 1.1, 1] });
  });

  const rod = (r, long, tone, x, y, z, turn = [0, 0, 0]) => s.add(new THREE.CylinderGeometry(r, r, long, 8), tone, { at: [x, y, z], turn });
  if (who === 'father') {
    rod(0.012, 0.5, GOLD, -0.46, 1.4, 0.3, [0, 0, Math.PI / 2]);
    rod(0.012, 0.16, GOLD, -0.46, 1.46, 0.3);
    for (const d of [-1, 1]) {
      for (const e of [-0.05, 0.05]) rod(0.005, 0.3, GOLD, -0.46 + d * 0.24 + e * 0.5, 1.26, 0.3, [0, 0, e * 3 * -1]);
      s.add(new THREE.SphereGeometry(0.085, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), GOLD, { at: [-0.46 + d * 0.24, 1.13, 0.3], scale: [1, 0.5, 1] });
    }
  } else if (who === 'mother') {
    s.add(new THREE.SphereGeometry(0.1, 12, 10), SHADE, { at: [0.02, 1.26, 0.32], scale: [1.9, 0.85, 0.9], turn: [0, 0, 0.35] });
    s.add(new THREE.SphereGeometry(0.062, 12, 10), STONE, { at: [0.19, 1.37, 0.33] });
  } else if (who === 'warrior') {
    s.add(new THREE.BoxGeometry(0.05, 1.06, 0.018), '#c8c6c0', { at: [-0.12, 0.56, 0.37] });
    s.add(new THREE.BoxGeometry(0.3, 0.04, 0.05), GOLD, { at: [-0.12, 1.1, 0.37] });
    rod(0.022, 0.2, SHADE, -0.12, 1.21, 0.37);
    s.add(new THREE.SphereGeometry(0.035, 8, 6), GOLD, { at: [-0.12, 1.33, 0.37] });
    s.add(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 28).rotateX(Math.PI / 2), STONE, { at: [0.46, 0.94, 0.16], turn: [0, 0.5, 0] });
    s.add(new THREE.SphereGeometry(0.09, 12, 8), GOLD, { at: [0.48, 0.94, 0.19], scale: [1, 1, 0.5] });
  } else if (who === 'maid') {
    for (let k = 0; k < 16; k++) s.add(new THREE.IcosahedronGeometry(0.045, 1), k % 3 ? STONE : GOLD, { at: [Math.sin(k * 2.4) * 0.1, 1.27 + 0.09 * Math.cos(k * 1.7), 0.36 + Math.cos(k * 2.4) * 0.06] });
    for (let k = 0; k < 9; k++) s.add(new THREE.IcosahedronGeometry(0.032, 0), k % 2 ? GOLD : STONE, { at: [Math.sin(k * 0.7) * 0.125, 1.96, Math.cos(k * 0.7) * 0.125] });
  } else if (who === 'smith') {
    rod(0.024, 0.72, SHADE, -0.33, 0.98, 0.28, [0.12, 0, 0]);
    s.add(new THREE.BoxGeometry(0.28, 0.15, 0.15), GOLD, { at: [-0.33, 1.36, 0.32], turn: [0.12, 0, 0] });
    s.add(new THREE.BoxGeometry(0.34, 0.14, 0.2), SHADE, { at: [0.3, 0.86, 0.26] });
    s.add(new THREE.CylinderGeometry(0.09, 0.15, 0.8, 10), SHADE, { at: [0.3, 0.4, 0.26] });
  } else if (who === 'crone') {
    rod(0.02, 1.34, SHADE, 0.34, 0.62, 0.27, [0.03, 0, -0.03]);
    rod(0.008, 0.16, GOLD, -0.4, 1.46, 0.33);
    s.add(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 7), '#ffd98a', { at: [-0.4, 1.28, 0.33] });
    for (const y of [1.18, 1.38]) s.add(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 7), GOLD, { at: [-0.4, y, 0.33] });
  }
  return kit.own(s.build());
}
