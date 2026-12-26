// What the garden castle is made of besides walls: places on its rings, hedges, roses, arbours, tents and mills.
import { sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';

export const ROSES = { gold: ['#f2b51f', '#ffcf45', '#e39a14'], red: ['#c0262d', '#d8433f', '#99182a'], white: ['#fff6e2', '#ffe9d2', '#f6dccf'], vine: ['#5b2a62', '#74407c', '#46204e'] };

/** Places on the rounded rings of the castle: `deg` as angles everywhere (0 south, 90 east), `r` along their mean radius. */
export function ringsOf({ castle: { center: [cx, cz], bulge: [two, three] } }) {
  const shape = (t) => 1 + two * Math.cos(2 * t + 0.5) + three * Math.sin(3 * t);
  const place = (deg, r) => {
    const t = (deg * Math.PI) / 180;
    return [cx + Math.sin(t) * r * shape(t), cz + Math.cos(t) * r * shape(t)];
  };
  const out = (deg) => (deg * Math.PI) / 180; // the way out from there
  const ring = (r, n = 36) => Array.from({ length: n }, (_, k) => place((k * 360) / n, r));
  return { place, out, ring };
}

/** A clipped hedge, 1 x 1 x 1, along x: rounded above and never quite straight. */
export function hedgeRow(THREE, kit) {
  const g = new THREE.BoxGeometry(1, 1, 1, 7, 3, 4).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const wave = 0.045 * Math.sin(x * 17 + z * 5) + 0.035 * Math.sin(x * 31 + y * 9);
    p.setXYZ(i, x, y * (1 - 0.3 * Math.abs(z * 2) ** 3) + (y > 0.5 ? wave : 0), z * (1 - 0.22 * y * y) * (1 + wave * 2));
  }
  g.computeVertexNormals();
  return kit.own(g);
}

/** Blossoms in metres: `spray` lies over 4 m of hedge (1.3 wide), `climber` on 3 x 4 m of wall that looks to +z. */
export function blossoms(THREE, kit) {
  const make = (count, spot) => {
    const s = sculpt(THREE);
    for (let i = 0; i < count; i++) {
      // Open petals with a bud in them; `lean` is how far it has turned from the sky towards +z.
      const [x, y, z, lean] = spot((k) => dice(i, k, count));
      const size = 0.17 + 0.1 * dice(i, 7);
      s.add(new THREE.ConeGeometry(size, size * 0.5, 7, 1, true).translate(0, size * 0.25, 0).rotateX(lean), '#e9e4dc', { at: [x, y, z] });
      s.add(new THREE.ConeGeometry(size * 0.52, size * 0.95, 5, 1, true).translate(0, size * 0.5, 0).rotateX(lean), '#ffffff', { at: [x, y, z] });
    }
    return kit.own(s.build());
  };
  return {
    spray: make(9, (d) => {
      const a = (d(1) - 0.5) * 2.7;
      return [(d(0) - 0.5) * 4, 0.45 + 0.62 * Math.cos(a), 0.62 * Math.sin(a), a];
    }),
    climber: make(17, (d) => [(d(0) - 0.5) * 3 * (1 - 0.4 * d(1)), d(1) * 4, 0.25 + 0.2 * d(2), 1.2]),
  };
}

/** The golden rose, 1 across, looking to +z. */
export function rose(THREE, kit) {
  const s = sculpt(THREE);
  const ring = (n, r, size, z, tones, turn) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + turn;
      s.add(new THREE.SphereGeometry(size, 12, 8), tones[k % tones.length], { at: [Math.sin(a) * r, Math.cos(a) * r, z], scale: [1, 1, 0.35] });
    }
  };
  for (let k = 0; k < 5; k++) {
    const a = ((k + 0.5) / 5) * 6.283;
    s.add(new THREE.ConeGeometry(0.075, 0.3, 4), '#3f7d3a', { at: [Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0], turn: [0, 0, -a], scale: [1, 1, 0.4] });
  }
  ring(5, 0.29, 0.19, 0.02, ['#d99a1c', '#e8ac2a'], 0);
  ring(5, 0.16, 0.135, 0.07, ['#f3c044', '#e9b034'], 0.63);
  s.add(new THREE.SphereGeometry(0.09, 12, 8), '#c07c12', { at: [0, 0, 0.11], scale: [1, 1, 0.5] });
  return kit.own(s.build());
}

/** Round tent 1 wide and 1 high with stripes, a scalloped edge and a ball on top. */
export function tent(THREE, kit, one, two) {
  const s = sculpt(THREE);
  const n = 16;
  for (let k = 0; k < n; k++) {
    const paint = k % 2 ? one : two;
    const piece = [k * (6.283 / n), 6.283 / n];
    s.add(new THREE.CylinderGeometry(0.44, 0.47, 0.5, 2, 1, true, ...piece), paint, { at: [0, 0.25, 0] });
    s.add(new THREE.CylinderGeometry(0.03, 0.5, 0.42, 2, 2, true, ...piece), paint, { at: [0, 0.71, 0], shape: (v) => v.multiply(new THREE.Vector3(v.y < 0.1 && v.y > -0.1 ? 0.86 : 1, 1, v.y < 0.1 && v.y > -0.1 ? 0.86 : 1)) });
    s.add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 2, 1, true, ...piece), k % 2 ? two : one, { at: [0, 0.47, 0] });
  }
  s.add(new THREE.SphereGeometry(0.03, 8, 6), '#e0ac38', { at: [0, 0.94, 0] });
  return kit.own(s.build());
}

/** Four sails of a mill round the z axis, 1 long. */
export function sails(THREE, kit) {
  const s = sculpt(THREE);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const put = (g, tone, x, y, z) => s.add(g.translate(x, y, z).rotateZ(a), tone);
    put(new THREE.BoxGeometry(0.032, 1, 0.032), '#5e4732', 0, 0.5, 0);
    for (let i = 0; i < 9; i++) put(new THREE.BoxGeometry(0.2, 0.012, 0.014), '#6e553d', 0.09, 0.2 + i * 0.095, 0);
    for (const x of [0.1, 0.19]) put(new THREE.BoxGeometry(0.012, 0.8, 0.014), '#6e553d', x, 0.58, 0);
    put(new THREE.PlaneGeometry(0.17, 0.74, 1, 6), '#f3e8d0', 0.105, 0.58, 0.016);
  }
  s.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10).rotateX(Math.PI / 2), '#4b3828');
  return kit.own(s.build());
}

/** Basin with a column, a bowl and falling water; `size` is its width. */
export function fountain(stage, water, x, z, y, size, crown = null) {
  const { add, shapes, mat, kit } = stage;
  add(shapes.hoop(8), mat.trim, x, y - 0.4, z, size, 1.35, size);
  add(shapes.column(8), water, x, y - 0.3, z, size * 0.94, 0.95, size * 0.94, { shadow: false });
  add(shapes.column(0, 0.7), mat.trim, x, y, z, size * 0.13, size * 0.34, size * 0.13);
  add(shapes.column(0, 2.6), mat.trim, x, y + size * 0.26, z, size * 0.17, size * 0.1, size * 0.17);
  add(kit.cylinder, water, x, y + size * 0.352, z, size * 0.4, 0.08, size * 0.4, { shadow: false });
  add(shapes.column(0, 0.6), mat.trim, x, y + size * 0.34, z, size * 0.07, size * 0.2, size * 0.07);
  if (crown) add(crown, mat.trim, x, y + size * 0.52, z, size * 0.11, size * 0.11, size * 0.11);
  for (let k = 0; k < 8; k++) {
    // Thin threads of water from the bowl.
    const a = (k / 8) * 6.283 + 0.2;
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.5) / 4;
      const r = size * (0.215 + 0.1 * t);
      add(kit.box, mat.spray, x + Math.sin(a) * r, y + 0.6 + (size * 0.36 - 0.6) * (1 - ((i + 1) / 4) ** 2), z + Math.cos(a) * r, 0.1 + size * 0.004, size * 0.36 * (((i + 1) / 4) ** 2 - (i / 4) ** 2) + 0.15, 0.1 + size * 0.004, { ry: a, shadow: false });
    }
  }
}

/** Marks what is only leaves: dragons wade through it, and it is no roof to stand on. */
export function softly(materials, geometries, module) {
  module.group.traverse((o) => {
    if (o.isMesh && (materials.includes(o.material) || geometries.includes(o.geometry))) o.userData.soft = true;
  });
  return module;
}
