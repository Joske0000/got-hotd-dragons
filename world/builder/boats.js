// Ships of a harbour: those of King's Landing and some of our own, moored, at anchor or under sail.
import { createShips } from '../../kings-landing/07-harbour/ships.js';
import { signShips, wreck } from '../../kings-landing/shared/afloat.js';
import { pipe, sculpt } from '../../kings-landing/shared/sculpt.js';

const RADIUS = { boat: 4, poleboat: 6, barge: 9, longship: 12, cog: 11, cog_sailing: 11, galley: 22, galley_sailing: 22 };

/** Open hull along x: `half(t)` gives [half width, height of the rail, depth of the keel] for t in -1..1. */
function shell(THREE, length, half, planks = 7) {
  const rows = 26;
  const position = [];
  const point = (i, j, side, inner) => {
    const t = (i / rows) * 2 - 1;
    const [w, rail, keel] = half(t);
    const a = (j / planks) * (Math.PI / 2);
    // Each plank overlaps the one below.
    const lap = inner ? -0.06 : 0.045 * ((j * 2) % 2);
    return [(t * length) / 2, keel + (rail - keel) * (1 - Math.cos(a)) ** 0.82, side * (w * Math.sin(a) ** 0.72 + lap)];
  };
  for (const inner of [false, true]) for (const side of [-1, 1]) for (let i = 0; i < rows; i++) for (let j = 0; j < planks; j++) {
    const [a, b, c, d] = [point(i, j, side, inner), point(i + 1, j, side, inner), point(i + 1, j + 1, side, inner), point(i, j + 1, side, inner)];
    const order = side > 0 !== inner ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    for (const p of order) position.push(...p);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return g;
}

function longship(THREE, near) {
  const s = sculpt(THREE);
  const L = 26;
  const half = (t) => [2.5 * (1 - Math.abs(t) ** 2.6), 1.25 + 2.1 * Math.abs(t) ** 3.4, -0.75 + 1.1 * Math.abs(t) ** 3];
  s.add(shell(THREE, L, half, near ? 9 : 5), '#4a3626');
  s.add(new THREE.BoxGeometry(18, 0.1, 3.6), '#6e543a', { at: [0, 0.35, 0] });
  // Stem and stern curl up; the bow carries a squid's head.
  s.add(pipe(THREE, [[12, 1.6, 0, 0.24], [13.2, 3.4, 0, 0.22], [13.4, 5, 0, 0.2], [13.9, 5.9, 0, 0.34], [14.9, 5.9, 0, 0.26], [15.6, 5.5, 0, 0.03]], 8), '#3a2a1e');
  s.add(pipe(THREE, [[-12, 1.6, 0, 0.24], [-13.2, 3.4, 0, 0.2], [-13.2, 5, 0, 0.16], [-12.6, 5.7, 0, 0.12], [-12.1, 5.3, 0, 0.03]], 8), '#3a2a1e');
  s.add(pipe(THREE, [[0, 0.2, 0, 0.2], [0, 6, 0, 0.17], [0, 11.5, 0, 0.1]], 7), '#7a5a3a');
  s.add(pipe(THREE, [[0.2, 8.9, -5, 0.09], [0.2, 9, 0, 0.13], [0.2, 8.9, 5, 0.09]], 6), '#7a5a3a');
  s.add(pipe(THREE, [[0.25, 8.6, -4.8, 0.2], [0.25, 8.55, -2, 0.3], [0.25, 8.6, 0, 0.26], [0.25, 8.55, 2, 0.3], [0.25, 8.6, 4.8, 0.2]], 8), '#8f8878');
  for (const d of [-1, 1]) {
    for (let k = -7; k <= 7; k++) {
      const [w] = half(k / 9);
      s.add(new THREE.CylinderGeometry(0.44, 0.44, 0.08, near ? 12 : 6), ['#2c2a2c', '#6c6a62', '#4a2f26'][(k + 9) % 3], { at: [k * 1.25, 1.45, d * (w + 0.12)], turn: [Math.PI / 2, 0, 0] });
      if (near) {
        s.add(new THREE.SphereGeometry(0.12, 6, 4), '#a09a8c', { at: [k * 1.25, 1.45, d * (w + 0.17)] });
        s.add(new THREE.CylinderGeometry(0.035, 0.035, 5.4, 5), '#a98a5e', { at: [k * 1.25 - 0.4, 1.02, d * (w * 0.5 + 0.2)], turn: [Math.PI / 2 + d * 0.08, 0, Math.PI / 2 - 0.1] });
      }
    }
    if (near) for (const x of [-9, 9]) s.add(pipe(THREE, [[0, 11.3, 0, 0.025], [x, 1.6, d * 1.3, 0.025]], 4), '#a08a62');
  }
  if (near) {
    for (let k = -6; k <= 6; k += 2) s.add(new THREE.BoxGeometry(0.35, 0.1, 3.7), '#5b442f', { at: [k * 1.25, 0.8, 0] });
    for (const [x, z] of [[-9.5, 0.4], [-9.9, -0.5], [9.4, 0.2]]) s.add(new THREE.CylinderGeometry(0.34, 0.3, 0.8, 10), '#7a5b3c', { at: [x, 0.9, z] });
  }
  return s.build();
}

function poleboat(THREE, near, tone) {
  const s = sculpt(THREE);
  const half = (t) => [1.75 * (1 - Math.abs(t) ** 3.2) + 0.05, 0.8 + 0.75 * Math.abs(t) ** 3, -0.35 + 0.5 * Math.abs(t) ** 4];
  s.add(shell(THREE, 13, half, near ? 6 : 4), tone);
  s.add(new THREE.BoxGeometry(10, 0.08, 2.9), '#a08158', { at: [0, 0.4, 0] });
  // Rounded cabin under mats.
  s.add(new THREE.CylinderGeometry(1.35, 1.35, 5, 14, 1, false, 0, Math.PI), '#b89a62', { at: [-0.8, 0.7, 0], turn: [Math.PI / 2, 0, Math.PI / 2] });
  for (const x of [-3.2, -0.8, 1.6]) s.add(new THREE.TorusGeometry(1.38, 0.06, 5, 14, Math.PI), '#6a4a2e', { at: [x, 0.7, 0], turn: [0, Math.PI / 2, 0] });
  for (const d of [-1, 1]) s.add(new THREE.BoxGeometry(12, 0.09, 0.14), ['#3f7a78', '#a8482e'][d > 0 ? 1 : 0], { at: [0, 0.98, d * 1.72] });
  s.add(pipe(THREE, [[6.2, 1.3, 0, 0.16], [6.9, 2, 0, 0.12], [7, 2.5, 0, 0.2], [6.7, 2.7, 0, 0.02]], 8), '#c79a3c');
  s.add(new THREE.CylinderGeometry(0.05, 0.05, 6, 5), '#b08d5c', { at: [3, 1, 1.3], turn: [0, 0, 1.4] });
  if (near) {
    for (const [x, z, tint] of [[3.2, -0.5, '#b8623a'], [3.7, 0.2, '#c9b07a'], [3.1, 0.5, '#7c8a44'], [-4.6, 0, '#a8714a']]) s.add(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 9), tint, { at: [x, 0.7, z] });
    for (let k = 0; k < 9; k++) s.add(new THREE.SphereGeometry(0.13, 6, 5), '#d98a2e', { at: [3.2 + Math.cos(k * 2.4) * 0.18, 0.98 + (k % 2) * 0.1, -0.5 + Math.sin(k * 2.4) * 0.18] });
  }
  return s.build();
}

function barge(THREE, near) {
  const s = sculpt(THREE);
  const half = (t) => [3.2 * (1 - Math.abs(t) ** 6) + 0.3, 1.25 + 0.5 * Math.abs(t) ** 6, -0.5 + 0.9 * Math.abs(t) ** 8];
  s.add(shell(THREE, 18, half, near ? 6 : 4), '#6b4e35');
  s.add(new THREE.BoxGeometry(16.6, 0.1, 6), '#94774f', { at: [0, 1.05, 0] });
  s.add(new THREE.BoxGeometry(6, 2.3, 4.2), '#8f7350', { at: [-4, 2.2, 0] });
  for (const d of [-1, 1]) s.add(new THREE.BoxGeometry(6.8, 0.14, 2.9), '#a3854f', { at: [-4, 3.85, d * 1.25], turn: [d * 0.5, 0, 0] });
  s.add(new THREE.BoxGeometry(0.1, 1.7, 1), '#33241a', { at: [-0.98, 2, 0.6] });
  for (const [x, z] of [[2, -1.5], [3.4, -1.6], [2.4, 1.4], [5.4, 0.2], [4.6, 1.6]]) s.add(new THREE.BoxGeometry(1.1, 0.9, 1), '#a88a5c', { at: [x, 1.55, z], turn: [0, x, 0] });
  if (near) for (let k = 0; k < 8; k++) s.add(new THREE.CylinderGeometry(0.28, 0.24, 0.62, 9), ['#a8623c', '#8a7050'][k % 2], { at: [6.6 - (k % 4) * 0.62, 1.4, -0.3 + Math.floor(k / 4) * 0.66] });
  return s.build();
}

/** `ground(x, z)`: sea bed. `livery`: colours of the ships, see ships.js. `swell`: how much the sea moves here. */
export function createFleet(THREE, kit, { ground, random, swell = 1, livery = {} }) {
  const lists = {};
  const taken = [];
  const clear = (x, z, r) => taken.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r);
  function float(type, x, z, yaw, { scale = 1, tight = 1, deep = null, color } = {}) {
    const r = RADIUS[type] * scale * 0.62 * tight;
    if (ground(x, z) > (deep ?? (r < 5 ? -1 : -2.6)) || !clear(x, z, r)) return false;
    taken.push({ x, z, r });
    (lists[type] ??= []).push({ x, z, yaw, scale, color, phase: random() * 6.28 });
    return true;
  }
  /** Pulled up on the shore. */
  function beach(type, x, z, yaw, scale = 1) {
    if (!clear(x, z, 4)) return false;
    taken.push({ x, z, r: 4 });
    (lists[type] ??= []).push({ x, z, yaw, scale, phase: 0, beached: ground(x, z) + 0.35 });
    return true;
  }

  function finish() {
    if (!Object.keys(lists).length) return { update() {}, count: 0 };
    const hull = kit.planks({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }, { size: 5, weather: 0, local: true });
    const own = {
      longship: () => [longship(THREE, false), longship(THREE, true)],
      poleboat: () => [poleboat(THREE, false, '#7a5636'), poleboat(THREE, true, '#7a5636')],
      barge: () => [barge(THREE, false), barge(THREE, true)],
    };
    const common = Object.keys(lists).some((name) => !own[name]) ? createShips(THREE, kit, livery) : {};
    const dummy = new THREE.Object3D();
    dummy.rotation.order = 'YXZ';
    const tint = new THREE.Color();
    const crews = Object.entries(lists).map(([name, list]) => {
      const [far, close] = (own[name]?.() ?? common[name]).map((geometry) => {
        const mesh = new THREE.InstancedMesh(kit.own(geometry), hull, list.length);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.setColorAt(0, tint.set('#ffffff'));
        kit.group.add(mesh);
        return mesh;
      });
      return { list, far, close, size: signShips(THREE, kit, name, list), roll: { boat: 0.06, poleboat: 0.03, longship: 0.035 }[name] ?? 0.02, lift: name.startsWith('gal') ? 0.12 : 0.16 };
    });
    function update(time, camera) {
      for (const { list, far, close, size, roll, lift } of crews) {
        far.count = close.count = 0;
        for (const b of list) {
          const w = wreck(b, size);
          if (w.gone) continue;
          const s = b.beached === undefined ? swell : 0;
          dummy.position.set(b.x, (b.beached ?? Math.sin(time * 0.9 + b.phase) * lift * s) - w.down, b.z);
          dummy.rotation.set(b.beached === undefined ? Math.sin(time * 0.7 + b.phase * 1.7) * roll * s + w.heel : 0.16 + w.heel, b.yaw, s * Math.sin(time * 0.55 + b.phase) * 0.012 + w.trim);
          dummy.scale.setScalar(b.scale);
          dummy.updateMatrix();
          const mesh = camera && Math.hypot(camera.position.x - b.x, camera.position.y, camera.position.z - b.z) < 180 ? close : far;
          mesh.setMatrixAt(mesh.count, dummy.matrix);
          mesh.setColorAt(mesh.count++, tint.set(b.color ?? '#ffffff').multiplyScalar(1 - 0.9 * w.char));
        }
        for (const mesh of [far, close]) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
    }
    update(0);
    return { update, count: Object.values(lists).flat().length };
  }
  return { float, beach, clear, taken, lists, finish };
}
