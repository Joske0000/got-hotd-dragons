// What Mole's Town is made of: turf, crooked planks, sledges and lanterns.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';
import { beam } from '../castleblack/parts.js';

export const CLOTHS = ['#5d5040', '#4a4338', '#6b5a44', '#3f3b36', '#74634c', '#564a4a', '#6a3f34'];
export const LIVERY = { coat: '#1d1e21', cape: '#101113', helm: '#3b3c40', order: '#2c2925' };

/** Half the outline of an earth house `t` of the way back (0 = its front): width and height, 1 at the front. */
const round = (x) => Math.max(0, 1 - Math.abs(x) ** 2.3) ** 0.62;

/** The mound over an earth house: 1 wide, 1 high, 1 deep, open towards +z, its front at the origin. */
export function mound(THREE, kit, seed = 0) {
  const [ROUND, LONG] = [20, 12];
  const position = [];
  const index = [];
  for (let j = 0; j <= LONG; j++) for (let i = 0; i <= ROUND; i++) {
    const t = j / LONG;
    const across = -Math.cos((i / ROUND) * Math.PI);
    const k = Math.sqrt(Math.max(0, 1 - t ** 2.4));
    const bump = 1 + (j ? 0.09 * (dice(i, j, seed) - 0.5) + 0.05 * Math.sin(i * 0.9 + j * 1.3 + seed) : 0.03);
    position.push(across * 0.5 * (0.35 + 0.65 * k) * bump, round(across) * k * bump, -t);
    if (i < ROUND && j < LONG) {
      const n = j * (ROUND + 1) + i;
      index.push(n, n + 1, n + ROUND + 1, n + 1, n + ROUND + 2, n + ROUND + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(position.flatMap((_, i) => (i % 3 ? [] : [position[i], position[i + 2]])), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return kit.own(g);
}

/** The wall of planks that closes the mound: the same outline, a hand thick. */
export function gableEnd(THREE, kit) {
  const s = new THREE.Shape();
  s.moveTo(-0.5, -0.2);
  for (let i = 0; i <= 24; i++) {
    const across = -Math.cos((i / 24) * Math.PI);
    s.lineTo(across * 0.5, round(across) * 0.99);
  }
  s.lineTo(0.5, -0.2);
  return kit.own(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5));
}

/** A sledge 1 long that points to +z, with a load under a sheet or empty. */
export function sledge(THREE, kit, loaded = true) {
  const s = sculpt(THREE);
  const [wood, dark] = ['#7a6146', '#5a4632'];
  for (const u of [-0.17, 0.17]) {
    s.add(pipe(THREE, [[u, 0.02, -0.5, 0.016], [u, 0.015, 0, 0.016], [u, 0.03, 0.4, 0.016], [u, 0.12, 0.53, 0.015], [u, 0.2, 0.5, 0.012]], 6), dark);
    for (const v of [-0.38, -0.05, 0.28]) s.add(new THREE.BoxGeometry(0.025, 0.13, 0.03), dark, { at: [u, 0.08, v] });
  }
  for (let k = 0; k < 7; k++) s.add(new THREE.BoxGeometry(0.42, 0.018, 0.1), k % 2 ? wood : '#86694a', { at: [0, 0.15, -0.42 + k * 0.125] });
  if (loaded) {
    s.add(new THREE.SphereGeometry(0.5, 14, 8, 0, 6.3, 0, 1.57), '#8b7b5e', { at: [0, 0.155, -0.06], scale: [0.4, 0.42, 0.74], shape: (v) => v.multiplyScalar(1 + 0.07 * Math.sin(v.x * 14) * Math.cos(v.z * 11)) });
    for (const v of [-0.24, 0.12]) s.add(pipe(THREE, [[-0.21, 0.16, v, 0.009], [-0.14, 0.31, v, 0.009], [0, 0.365, v, 0.009], [0.14, 0.31, v, 0.009], [0.21, 0.16, v, 0.009]], 5), dark);
  }
  return kit.own(s.build());
}

/** A lantern of iron and glass that hangs at (x, y, z); `material` is what glows in it. */
export function lantern({ kit, mat, add }, x, y, z, material, size = 0.5) {
  add(kit.box, mat.metal, x, y - size * 0.12, z, size * 0.86, size * 0.12, size * 0.86, { shadow: false });
  add(kit.box, material, x, y - size, z, size * 0.6, size * 0.88, size * 0.6, { shadow: false });
  add(kit.box, mat.metal, x, y - size * 1.1, z, size * 0.8, size * 0.12, size * 0.8, { shadow: false });
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(kit.box, mat.metal, x + u * size * 0.33, y - size, z + v * size * 0.33, size * 0.07, size * 0.9, size * 0.07, { shadow: false });
}

/** A shed no bigger than a privy: planks, a roof that leans, a door that stands ajar over stairs going down. */
export function shack(stage, x, z, a, { light, high = 2.9, wide = 2.1, k = 0 } = {}) {
  const { kit, mat, add, beside, ground } = stage;
  const y = ground(x, z);
  const at = (u, v, h) => [beside(x, z, a, u, v)[0], y + h, beside(x, z, a, u, v)[1]];
  const lean = 0.05 * (dice(x, z) - 0.5);
  const planks = Math.round(wide / 0.3);
  for (const s of [-1, 1]) for (let i = 0; i < planks; i++) add(kit.box, mat.wood, ...at((s * wide) / 2, ((i + 0.5) / planks - 0.5) * wide, -0.6), 0.08, high + 0.5 + 0.2 * (i / planks), (wide / planks) * 0.96, { ry: a, rz: lean, color: '#'.concat(['c9c2b8', 'ffffff', 'dcd2c4', 'b5ada2'][Math.floor(dice(i + k, s) * 4)]) });
  for (let i = 0; i < planks; i++) add(kit.box, mat.wood, ...at(((i + 0.5) / planks - 0.5) * wide, -wide / 2, -0.6), (wide / planks) * 0.96, high + 0.5, 0.08, { ry: a, rz: lean });
  for (const s of [-1, 1]) add(kit.box, mat.timber, ...at(s * (wide / 2 - 0.08), wide / 2, -0.6), 0.22, high + 0.75, 0.22, { ry: a, rz: lean });
  add(kit.box, mat.timber, ...at(0, wide / 2, high - 0.25), wide + 0.2, 0.3, 0.2, { ry: a });
  add(kit.box, light, ...at(0, -wide * 0.1, -0.2), wide * 0.72, high * 0.66, 0.06, { ry: a, shadow: false }); // light from below
  add(kit.box, mat.wood, ...at(wide * 0.62, wide * 0.78, -0.05), 0.09, high * 0.8, wide * 0.72, { ry: a + 0.5 });
  add(kit.box, mat.roof, ...at(0, 0.12, high + 0.05), wide + 0.8, 0.16, wide + 1.1, { ry: a, rx: 0.16 });
  add(kit.box, mat.paving, ...at(0, wide / 2 + 0.55, -0.5), wide * 0.9, 0.56, 0.8, { ry: a });
  return { y, at };
}

/** Rails and posts along a line of points on the ground. */
export function fence({ near, ground }, points, { gap = null } = {}) {
  for (let i = 1; i < points.length; i++) {
    const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 9));
    for (let k = 0; k < n; k++) {
      const p = [0, 1, 2, 3, 4].map((q) => [ax + ((bx - ax) * (k + q / 4)) / n, az + ((bz - az) * (k + q / 4)) / n]);
      if (gap && Math.hypot(p[2][0] - gap[0], p[2][1] - gap[1]) < 6) continue;
      near.add(p[2][0], ground(...p[2]), p[2][1], (put, r) => {
        p.forEach(([x, z], q) => {
          const y = ground(x, z);
          put('box', { x, y: y - 0.3, z, sx: 0.15, sy: 1.55 + r.range(-0.12, 0.12), sz: 0.15, ry: r() * 3, rz: r.range(-0.05, 0.05), color: '#6e5a44' });
          if (!q) return;
          const [px, pz] = p[q - 1];
          const [dx, dz] = [x - px, z - pz];
          for (const h of [0.45, 0.95]) put('box', { x: (x + px) / 2, y: (y + ground(px, pz)) / 2 + h + r.range(-0.05, 0.05), z: (z + pz) / 2, sx: Math.hypot(dx, dz) + 0.2, sy: 0.11, sz: 0.07, ry: -Math.atan2(dz, dx), rz: Math.atan2(y - ground(px, pz), Math.hypot(dx, dz)), color: '#7d684f' });
        });
      });
    }
  }
}

/** Posts and slanting beams under a vault, `at(u, h)` gives world positions across and up. */
export function rib(stage, at, { foot, knee, crown, thick = 0.5 }) {
  for (const s of [-1, 1]) {
    beam(stage, at(s * foot[0], -0.4), at(s * foot[0], foot[1]), thick);
    beam(stage, at(s * foot[0], foot[1] - 0.2), at(s * knee[0], knee[1]), thick * 0.9);
    beam(stage, at(s * knee[0], knee[1] - 0.1), at(0, crown), thick * 0.9);
    beam(stage, at(s * foot[0], foot[1] * 0.62), at(s * (foot[0] - (foot[0] - knee[0]) * 0.55), foot[1] + (knee[1] - foot[1]) * 0.42), thick * 0.55);
  }
  beam(stage, at(-knee[0], knee[1]), at(knee[0], knee[1]), thick * 0.8);
}

/** Lets things below the ground be seen by the glow of its fires: every material gives back a share of its own colour. */
export function byFirelight(material, strength = 0.7, tone = '#ffc48f') {
  if (!material.isMeshStandardMaterial || material.emissive.getHex() || material.userData.fire) return;
  material.userData.fire = true;
  material.emissive.set(tone);
  material.emissiveIntensity = strength;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
  };
  material.customProgramCacheKey = () => `firelight|${key}`;
}
