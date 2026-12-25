// Forms the towns are built of, beyond the box, cylinder and cone of kit.js. Unit size, origin at the foot.
import { sculpt, pipe } from '../../kings-landing/shared/sculpt.js';

export function createShapes(THREE, kit) {
  const made = {};
  const once = (key, make) => (made[key] ??= make());
  const mark = (g, wrap) => g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(wrap), 1));
  const flat = (geometry, wrap) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.computeVertexNormals();
    return kit.own(mark(g, wrap));
  };

  /** Column with n flat sides (n = 0: round); `top` is its width up there. A corner points to +z, a side with half a turn. */
  const column = (n, top = 1) => once(`column${n}/${top}`, () => (n ? flat(new THREE.CylinderGeometry(0.5 * top, 0.5, 1, n).translate(0, 0.5, 0), 1) : kit.round(22, 0.5 * top)));
  const roof = (n) => once(`roof${n}`, () => (n ? flat(new THREE.ConeGeometry(0.5, 1, n, 1, true).translate(0, 0.5, 0), 2) : kit.spire(22)));
  const lathe = (profile, n, wrap = 1) => kit.own(mark(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n), wrap));
  /** Ring wall, a twelfth of the radius thick. */
  const hoop = (n) => once(`hoop${n}`, () => {
    const g = new THREE.LatheGeometry([[0.459, 0], [0.459, 1], [0.5, 1], [0.5, 0], [0.459, 0]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), n || 22);
    return flat(g, 1);
  });
  /** Bell of a roof that sweeps out at the eaves. */
  const flare = (n) => once(`flare${n}`, () => {
    const g = lathe([[0.62, 0], [0.45, 0.12], [0.33, 0.3], [0.2, 0.56], [0.09, 0.82], [0.001, 1]].map(([r, y]) => [r, y]), n || 22, 2);
    return n ? flat(g, 2) : g;
  });
  const PROFILES = {
    round: [[0.5, 0], [0.497, 0.12], [0.47, 0.32], [0.42, 0.52], [0.345, 0.7], [0.24, 0.86], [0.12, 0.965], [0.001, 1]],
    pointed: [[0.5, 0], [0.505, 0.1], [0.49, 0.26], [0.44, 0.44], [0.35, 0.61], [0.23, 0.77], [0.1, 0.91], [0.001, 1]],
    onion: [[0.42, 0], [0.5, 0.1], [0.53, 0.22], [0.5, 0.36], [0.4, 0.5], [0.26, 0.62], [0.13, 0.74], [0.05, 0.87], [0.001, 1]],
    shell: [[0.5, 0], [0.52, 0.08], [0.47, 0.22], [0.43, 0.27], [0.43, 0.33], [0.37, 0.47], [0.32, 0.51], [0.32, 0.57], [0.24, 0.7], [0.18, 0.74], [0.17, 0.79], [0.07, 0.93], [0.001, 1]],
  };
  const dome = (kind = 'round') => once(`dome${kind}`, () => lathe(PROFILES[kind], 28, 2));
  /** Ribs over a dome. */
  const ribs = (kind = 'round', n = 8) => once(`ribs${kind}${n}`, () => {
    const s = sculpt(THREE);
    const p = PROFILES[kind];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      s.add(pipe(THREE, p.map(([r, y], i) => [Math.sin(a) * r * 1.01, y, Math.cos(a) * r * 1.01, 0.017 * (1 - i / (p.length * 1.4))]), 5), '#ffffff');
    }
    return kit.own(s.build());
  });

  const extrude = (outline, segments = 6) => kit.own(new THREE.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false, curveSegments: segments }).translate(0, 0, -0.5));
  /** A block with an opening through it: half width `w`, straight up to `spring`, its crown at `crown`. */
  const arch = (w = 0.36, spring = 0.42, crown = 0.76, pointed = false) => once(`arch${w}/${spring}/${crown}/${pointed}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0).lineTo(-w, 0).lineTo(-w, spring);
    if (pointed) s.quadraticCurveTo(-w, mixed(spring, crown, 0.72), 0, crown).quadraticCurveTo(w, mixed(spring, crown, 0.72), w, spring);
    else s.bezierCurveTo(-w, mixed(spring, crown, 0.74), -w * 0.56, crown, 0, crown).bezierCurveTo(w * 0.56, crown, w, mixed(spring, crown, 0.74), w, spring);
    s.lineTo(w, 0).lineTo(0.5, 0).lineTo(0.5, 1).lineTo(-0.5, 1).closePath();
    return extrude(s, 8);
  });
  const mixed = (a, b, t) => a + (b - a) * t;

  /** A person of stone, 2 units tall, robed and holding what `with` says: staff, sword, book or nothing. Looks to +z. */
  const figure = (holds = 'staff') => once(`figure${holds}`, () => {
    const s = sculpt(THREE);
    const [stone, edge] = ['#ffffff', '#d9d6cf'];
    const folds = (v) => v.multiply(new THREE.Vector3(1 + 0.05 * Math.sin(Math.atan2(v.x, v.z) * 11), 1, 1 + 0.05 * Math.sin(Math.atan2(v.x, v.z) * 11)));
    const robe = new THREE.LatheGeometry([[0.36, 0], [0.33, 0.1], [0.27, 0.5], [0.23, 0.9], [0.235, 1.15], [0.27, 1.4], [0.25, 1.5], [0.12, 1.58], [0.075, 1.62]].map(([r, y]) => new THREE.Vector2(r, y)), 36);
    s.add(robe, stone, { shape: folds, scale: [1, 1, 0.82] });
    s.add(new THREE.SphereGeometry(0.115, 14, 10), stone, { at: [0, 1.74, 0.02], scale: [0.9, 1.15, 1] });
    s.add(new THREE.SphereGeometry(0.15, 14, 8, 0, 6.3, 0, 1.8), edge, { at: [0, 1.75, -0.03], scale: [0.95, 1.12, 1] });
    s.add(pipe(THREE, [[0, 1.6, -0.12, 0.2], [0, 1.2, -0.24, 0.24], [0, 0.6, -0.32, 0.28], [0, 0.05, -0.42, 0.3]], 12, 9), edge);
    for (const d of [-1, 1]) {
      const hand = holds === 'book' ? [d * 0.08, 1.12, 0.34] : d > 0 ? [0.36, 1.24, 0.26] : [-0.2, 1.05, 0.28];
      s.add(pipe(THREE, [[d * 0.22, 1.45, 0, 0.1], [d * 0.33, 1.2, 0.04, 0.09], [...hand, 0.055], [hand[0], hand[1] + 0.02, hand[2] + 0.06, 0.03]], 9), stone);
    }
    if (holds === 'staff') s.add(pipe(THREE, [[0.37, 0, 0.3, 0.03], [0.36, 1.2, 0.3, 0.028], [0.36, 2.1, 0.3, 0.026], [0.36, 2.2, 0.3, 0.07], [0.36, 2.3, 0.3, 0.01]], 8), edge);
    if (holds === 'sword') {
      s.add(new THREE.BoxGeometry(0.07, 1.05, 0.02), edge, { at: [0, 0.6, 0.36] });
      s.add(new THREE.BoxGeometry(0.32, 0.045, 0.05), edge, { at: [0, 1.13, 0.36] });
    }
    if (holds === 'book') s.add(new THREE.BoxGeometry(0.3, 0.05, 0.22), edge, { at: [0, 1.17, 0.38], turn: [0.5, 0, 0] });
    return kit.own(s.build());
  });

  /** Boulder with facets; three different ones. */
  const rock = (n = 0) => once(`rock${n % 3}`, () => {
    const g = new THREE.IcosahedronGeometry(0.5, 2);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + 0.2 * Math.sin(v.x * 9 + n * 2) * Math.cos(v.z * 8 + n) + 0.13 * Math.sin(v.y * 15 + v.x * 6 + n * 5);
      // Broken faces: some directions are cut flat.
      const cut = Math.min(k, 0.43 / Math.max(0.01, Math.abs(v.x * 1.2 + v.y * 0.5 * (n - 1) + v.z * 0.4)));
      v.multiplyScalar(cut);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return flat(g, 4);
  });

  /** Cloth that hangs from its upper edge, 1 x 1, bulging a little. */
  const cloth = () => once('cloth', () => {
    const g = new THREE.PlaneGeometry(1, 1, 4, 10).translate(0, -0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y] = [p.getX(i), p.getY(i)];
      // Swallow tail at the lower end.
      if (y < -0.95) p.setY(i, y + 0.16 * (1 - Math.abs(x) * 2));
      p.setZ(i, 0.05 * Math.sin(y * 9) * -y + 0.03 * Math.cos(x * 9));
    }
    g.computeVertexNormals();
    return kit.own(g);
  });

  return { column, roof, hoop, flare, dome, ribs, arch, figure, rock, cloth, lathe, flat, once };
}
