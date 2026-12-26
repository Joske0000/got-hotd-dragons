// What only the castle between the rivers has: its leaping trout, cloth with blue and red waves, wheels in the current.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';

/** Cloth and colours of the lords of the rivers. */
export const LIVERY = { coat: '#2c4f86', cape: '#8f2a2a', helm: '#8a9095' };
export const CLOTHS = ['#5e6b7a', '#7a5a44', '#8a7a5c', '#6a3f38', '#4a5a4a', '#8d8674'];

/** A silver trout that leaps, about one unit long and flat enough for a banner; its head points up to the left. */
export function trout(THREE, kit, tone = '#dfe4e8', shade = '#9aa5ae') {
  const s = sculpt(THREE);
  const flat = { scale: [1, 1, 0.42] };
  const spine = [[-0.43, 0.3, 0.015], [-0.38, 0.27, 0.06], [-0.27, 0.2, 0.1], [-0.12, 0.1, 0.128], [0.04, -0.02, 0.118], [0.18, -0.16, 0.08], [0.26, -0.28, 0.046], [0.29, -0.36, 0.03]];
  s.add(pipe(THREE, spine.map(([x, y, r]) => [x, y, 0, r]), 12), (v) => (v.z > 0.02 && (Math.sin(v.x * 70 + v.y * 40) * Math.sin(v.y * 70 - v.x * 30) > 0.72 || v.x + v.y < -0.12) ? shade : tone), flat);
  const fin = (points) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    s.add(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), shade);
  };
  fin([[0.25, -0.34], [0.47, -0.37], [0.4, -0.45], [0.36, -0.58], [0.22, -0.46], [0.13, -0.52], [0.2, -0.38]]);
  fin([[-0.02, 0.11], [0.16, 0.22], [0.22, 0.1], [0.16, -0.02]]);
  fin([[-0.2, 0.04], [-0.28, -0.12], [-0.17, -0.1], [-0.08, -0.03]]);
  fin([[0.03, -0.12], [-0.02, -0.26], [0.09, -0.24], [0.15, -0.19]]);
  s.add(new THREE.SphereGeometry(0.02, 8, 6), '#1c2228', { at: [-0.345, 0.268, 0.036] });
  s.add(pipe(THREE, [[-0.27, 0.27, 0.036, 0.008], [-0.245, 0.2, 0.042, 0.01], [-0.29, 0.13, 0.036, 0.008]], 5), shade);
  return kit.own(s.build());
}

/** Cloth with blue and red waves. */
export function waves(THREE, kit, blue, red) {
  const map = kit.texture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = blue;
    ctx.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = red;
      ctx.beginPath();
      const y = (k + 0.5) * (h / 4);
      for (let x = 0; x <= w; x += 4) ctx.lineTo(x, y + Math.sin((x / w) * 12.566) * 7);
      for (let x = w; x >= 0; x -= 4) ctx.lineTo(x, y + h / 8 + Math.sin((x / w) * 12.566) * 7);
      ctx.fill();
    }
  });
  return kit.material({ color: 0xffffff, map, side: THREE.DoubleSide, roughness: 0.9 });
}

/** A water wheel round the z axis, radius 1, 0.42 wide. */
export function waterWheel(THREE, kit) {
  const s = sculpt(THREE);
  const n = 18;
  const [dark, oak, wet] = ['#4a3827', '#6d5439', '#3d3a2a'];
  for (const z of [-0.2, 0.2]) {
    s.add(new THREE.TorusGeometry(0.93, 0.03, 5, 40), dark, { at: [0, 0, z] });
    s.add(new THREE.TorusGeometry(0.76, 0.022, 5, 40), dark, { at: [0, 0, z] });
    for (let k = 0; k < 6; k++) s.add(new THREE.BoxGeometry(1.84, 0.045, 0.035), oak, { at: [0, 0, z], turn: [0, 0, (k / 6) * Math.PI] });
  }
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    s.add(new THREE.BoxGeometry(0.25, 0.022, 0.42), k % 3 ? oak : wet, { at: [Math.cos(a) * 0.875, Math.sin(a) * 0.875, 0], turn: [0, 0, a] });
    s.add(new THREE.BoxGeometry(0.02, 0.24, 0.4), wet, { at: [Math.cos(a + 0.12) * 0.765, Math.sin(a + 0.12) * 0.765, 0], turn: [0, 0, a + 0.12] });
  }
  s.add(new THREE.CylinderGeometry(0.075, 0.075, 0.95, 12).rotateX(Math.PI / 2), dark);
  return kit.own(s.build());
}
