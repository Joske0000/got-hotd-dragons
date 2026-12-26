// What only the oldest city has: sphinxes, stars of seven points, a sphere of the heavens, ravens.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';

export const LIVERY = { coat: '#c9cbc8', cape: '#7f8a91', helm: '#dfe3e4' };
export const CLOTHS = ['#8f8a7a', '#6d7c86', '#b09a6c', '#7c5a4a', '#5f7462', '#c9bda2', '#574f63'];

/** A lying lion with wings and the head of a queen, 2.6 long and 2 high, looking to +z. */
export function sphinx(THREE, kit) {
  const s = sculpt(THREE);
  const [stone, edge] = ['#ffffff', '#cfd8cc'];
  const ball = (r, at, scale, tone = stone) => s.add(new THREE.SphereGeometry(r, 16, 12), tone, { at, scale });
  s.add(pipe(THREE, [[0, 0.45, -1.15, 0.12], [0, 0.5, -0.95, 0.4], [0, 0.52, -0.5, 0.38], [0, 0.58, 0, 0.36], [0, 0.78, 0.4, 0.36], [0, 1.02, 0.52, 0.24], [0, 1.3, 0.55, 0.13]], 16), stone);
  for (const d of [-1, 1]) {
    ball(0.36, [d * 0.3, 0.36, -0.82], [0.72, 1, 1.25]);
    s.add(pipe(THREE, [[d * 0.42, 0.12, -0.8, 0.13], [d * 0.44, 0.1, -0.35, 0.12], [d * 0.43, 0.09, -0.12, 0.11]], 9), stone);
    s.add(pipe(THREE, [[d * 0.25, 0.72, 0.42, 0.16], [d * 0.27, 0.3, 0.5, 0.14], [d * 0.27, 0.13, 0.75, 0.12], [d * 0.27, 0.11, 1.22, 0.12]], 10), stone);
    ball(0.15, [d * 0.27, 0.12, 1.24], [1, 0.75, 1.2], edge);
    // Folded wings: three rows of feathers.
    for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) {
      const t = k / 6;
      s.add(new THREE.SphereGeometry(0.1, 8, 6), row % 2 ? edge : stone, { at: [d * (0.37 + row * 0.02), 0.98 - row * 0.15 + t * (0.34 - row * 0.12), 0.24 - t * 0.95], turn: [0.35, 0, 0], scale: [0.35, 0.85 - row * 0.1, 2.1] });
    }
  }
  ball(0.2, [0, 1.52, 0.6], [0.88, 1.15, 0.95]);
  ball(0.035, [0, 1.5, 0.79], [1, 1.5, 1]);
  // Headcloth and band.
  s.add(new THREE.CylinderGeometry(0.2, 0.36, 0.62, 14, 1, true, Math.PI * 0.32, Math.PI * 1.36), edge, { at: [0, 1.36, 0.53] });
  s.add(new THREE.SphereGeometry(0.235, 14, 8, 0, 6.3, 0, 1.5), edge, { at: [0, 1.56, 0.56] });
  s.add(new THREE.TorusGeometry(0.215, 0.025, 6, 20), stone, { at: [0, 1.62, 0.57], turn: [Math.PI / 2 - 0.12, 0, 0] });
  s.add(pipe(THREE, [[0, 0.5, -1.15, 0.05], [0.4, 0.2, -1.32, 0.05], [0.62, 0.12, -0.9, 0.05], [0.62, 0.12, -0.55, 0.08]], 7), stone);
  return kit.own(s.build());
}

/** The arms of the city on a banner or a wall: a white tower in steps with a flame on top, `size` metres high. */
export function arms({ add, beside, kit, mat }, x, y, z, a, size) {
  const [px, pz] = beside(x, z, a, 0, 0.12);
  [[0.56, 0], [0.44, 0.2], [0.32, 0.4], [0.2, 0.6]].forEach(([w, h]) => add(kit.box, mat.plain, px, y + h * size, pz, w * size, size * 0.205, 0.12, { ry: a, color: '#f4f0e4', shadow: false }));
  add(kit.cone, mat.plain, px, y + size * 0.82, pz, size * 0.2, size * 0.3, 0.14, { ry: a, color: '#e8862c', shadow: false });
}

/** Star of seven points, 1 across, a tenth thick, looking to +z. */
export function star(THREE, kit) {
  const s = new THREE.Shape();
  for (let k = 0; k < 14; k++) {
    const [r, a] = [k % 2 ? 0.21 : 0.5, (k / 14) * Math.PI * 2];
    s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  s.closePath();
  return kit.own(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }));
}

/** Rings of the heavens on a stand, 2 across, its foot at 0. */
export function armillary(THREE, kit) {
  const s = sculpt(THREE);
  const [gold, dark] = ['#e0b04c', '#8f6b2c'];
  const at = [0, 1.45, 0];
  for (const [r, t, turn] of [[1, 0.045, [0, 0, 0]], [0.97, 0.035, [0, Math.PI / 2, 0]], [1, 0.05, [Math.PI / 2, 0, 0]], [0.93, 0.05, [Math.PI / 2 - 0.41, 0, 0]], [0.62, 0.025, [1.2, 0.5, 0]], [0.42, 0.022, [1.9, -0.4, 0]]]) s.add(new THREE.TorusGeometry(r, t, 7, 40), gold, { at, turn });
  s.add(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 8), dark, { at, turn: [0.41, 0, 0] });
  s.add(new THREE.SphereGeometry(0.17, 16, 12), '#6f9fb5', { at });
  for (const [x, y, z, r] of [[0.6, 1.62, 0.12, 0.06], [-0.3, 1.2, 0.3, 0.05]]) s.add(new THREE.SphereGeometry(r, 10, 8), '#f0e2c0', { at: [x, y, z] });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.785;
    s.add(pipe(THREE, [[Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7, 0.07], [Math.sin(a) * 0.62, 0.3, Math.cos(a) * 0.62, 0.05], [Math.sin(a) * 0.8, 0.8, Math.cos(a) * 0.8, 0.05]], 7), dark);
  }
  return kit.own(s.build());
}

/** Ravens (or, with another `color`, gulls) wheeling round a point. Returns `update(time)`. */
export function ravens(THREE, kit, [x, y, z], count = 28, reach = 34, color = '#14151a') {
  const g = new THREE.BufferGeometry();
  // Two wings, a body and a tail, 1 m across, flying to +z.
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.24, 0.5, 0.13, -0.05, 0, 0, -0.14, 0, 0, 0.24, 0, 0, -0.14, -0.5, 0.13, -0.05, 0, 0.02, 0.38, 0.06, 0, -0.1, -0.06, 0, -0.1, 0, 0, -0.1, 0.09, 0, -0.36, -0.09, 0, -0.36], 3));
  g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(kit.own(g), kit.material({ color, side: THREE.DoubleSide, roughness: 0.6 }), count);
  mesh.userData.soft = true;
  mesh.frustumCulled = false;
  kit.group.add(mesh);
  const spot = new THREE.Object3D();
  spot.rotation.order = 'YXZ';
  return (time) => {
    for (let i = 0; i < count; i++) {
      const [r, way] = [reach * (0.25 + 0.75 * dice(i, 1)), dice(i, 2) < 0.7 ? 1 : -1];
      const a = dice(i, 3) * 6.283 + (time * way * (5 + 3 * dice(i, 4))) / r;
      spot.position.set(x + Math.sin(a) * r, y + 14 * (dice(i, 5) - 0.35) + 2 * Math.sin(time * 0.5 + i), z + Math.cos(a) * r);
      spot.rotation.set(0, a + (way * Math.PI) / 2, way * -0.35);
      spot.scale.set(1.5, 1.5 * (0.4 + 2.2 * Math.sin(time * (7 + (i % 4)) + i)), 1.5);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
