// Who lives in Cinderhold and what they left lying about: people on their way, guards, sheep, market stalls and
// carts, and the shapes the masons cut: dragons on plinths and dragon heads that spout rain from the towers.
import { createRandom } from '../../../kings-landing/shared/kit.js';
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { createDetail } from '../../../kings-landing/08-squares-and-props/detail.js';

/** A dragon of stone sitting upright, about 10 m tall, its tail laid round its feet; looks along +z. */
export function sittingDragon(THREE) {
  const s = sculpt(THREE);
  const [stone, edge] = ['#ffffff', '#d6d0cc'];
  s.add(pipe(THREE, [[2.7, 0.25, 0.6, 0.05], [3, 0.3, -1.2, 0.2], [2.1, 0.4, -3, 0.38], [0.4, 0.75, -3.3, 0.68], [-0.1, 1.7, -2, 1.15], [0, 3, -0.7, 1.5], [0, 4.6, 0.3, 1.3], [0, 5.9, 0.5, 0.85], [0, 7.1, 0.1, 0.62], [0, 8.1, 0.2, 0.55], [0, 8.6, 0.95, 0.5]], 18), stone);
  // Head: skull, jaws, brows and horns.
  s.add(pipe(THREE, [[0, 8.55, 0.6, 0.45], [0, 8.65, 1.3, 0.56], [0, 8.5, 2, 0.4], [0, 8.38, 2.7, 0.27], [0, 8.33, 3.05, 0.05]], 14), stone);
  s.add(pipe(THREE, [[0, 8.2, 0.9, 0.3], [0, 7.95, 1.7, 0.26], [0, 7.88, 2.6, 0.15], [0, 7.92, 2.8, 0.02]], 12), edge);
  for (const d of [-1, 1]) {
    s.add(pipe(THREE, [[d * 0.32, 8.9, 1, 0.17], [d * 0.55, 9.4, 0.3, 0.13], [d * 0.62, 9.6, -0.6, 0.07], [d * 0.5, 9.95, -1.2, 0.01]], 9), edge);
    s.add(pipe(THREE, [[d * 0.4, 8.6, 0.8, 0.12], [d * 0.85, 8.6, 0.2, 0.07], [d * 1.05, 8.75, -0.3, 0.01]], 7), edge);
    s.add(pipe(THREE, [[d * 0.2, 8.95, 1.65, 0.09], [d * 0.42, 8.98, 1.25, 0.14], [d * 0.45, 8.85, 0.9, 0.08]], 7), edge);
    for (let i = 0; i < 5; i++) s.add(new THREE.ConeGeometry(0.045, 0.2, 5), edge, { at: [d * (0.22 - i * 0.012), 8.13, 1.75 + i * 0.2], turn: [Math.PI, 0, 0] });
    // Legs.
    s.add(pipe(THREE, [[d * 0.9, 4, 0.5, 0.62], [d * 1.25, 2.9, 0.55, 0.5], [d * 1.15, 1.6, 1.05, 0.36], [d * 1.1, 0.5, 1.4, 0.32], [d * 1.12, 0.22, 1.9, 0.28], [d * 1.12, 0.12, 2.3, 0.1]], 12), stone);
    s.add(pipe(THREE, [[d * 0.8, 2, -1.7, 0.95], [d * 1.75, 2.1, -0.9, 0.85], [d * 1.9, 1.3, -0.1, 0.52], [d * 1.8, 0.5, -0.9, 0.36], [d * 1.85, 0.25, 0, 0.32], [d * 1.85, 0.12, 0.7, 0.1]], 12), stone);
    for (const [x, z] of [[1.12, 2.15], [1.85, 0.55]]) for (const t of [-1, 0, 1]) s.add(pipe(THREE, [[d * x + t * 0.18, 0.2, z - 0.1, 0.13], [d * x + t * 0.27, 0.2, z + 0.3, 0.1], [d * x + t * 0.3, 0.02, z + 0.58, 0.01]], 6), edge);
    // Folded wing: arm, fingers, and skin that hangs between them.
    const S = [d * 0.95, 4.9, -0.5];
    const W = [d * 2.5, 8, -1.7];
    const tips = [[d * 1.1, 1.7, -4.7], [d * 1.9, 1.3, -4], [d * 2.5, 1.5, -3.1], [d * 2.6, 2.2, -2.1], [d * 1.6, 3.2, -1.1]];
    s.add(pipe(THREE, [[...S, 0.5], [d * 1.9, 5.5, -1.7, 0.32], [...W, 0.24]], 9), stone);
    s.add(pipe(THREE, [[...W, 0.2], [d * 2.55, 8.7, -1.5, 0.12], [d * 2.4, 9.1, -1, 0.01]], 7), edge);
    for (const t of tips) s.add(pipe(THREE, [[...W, 0.17], [(W[0] + t[0]) / 2 + d * 0.25, (W[1] + t[1]) / 2, (W[2] + t[2]) / 2 - 0.2, 0.12], [...t, 0.03]], 7), edge);
    for (let i = 1; i < tips.length; i++) {
      const g = new THREE.PlaneGeometry(1, 1, 6, 8);
      const [a, b] = [tips[i - 1], tips[i]];
      s.add(g, stone, {
        shape: (v) => {
          const [u, t] = [v.x + 0.5, 0.5 - v.y];
          const sag = Math.sin(u * Math.PI);
          const down = t * (1 - 0.16 * sag);
          const at = (k) => W[k] + (a[k] + (b[k] - a[k]) * u - W[k]) * down;
          return new THREE.Vector3(at(0) - d * 0.25 * sag * t, at(1), at(2) + 0.12 * sag * t);
        },
      });
    }
  }
  // Belly plates and the row of spines.
  for (let i = 0; i < 9; i++) s.add(new THREE.BoxGeometry(1.5 - i * 0.1, 0.12, 0.5), edge, { at: [0, 2.4 + i * 0.5, 0.72 + 0.62 * Math.sin((i / 8) * 2.6) - i * 0.045], turn: [0.35, 0, 0] });
  for (const [y, z, size] of [[8.9, 0.1, 0.4], [8.2, -0.42, 0.45], [7.3, -0.6, 0.5], [6.3, -0.45, 0.6], [5.2, -0.85, 0.7], [4.1, -1.7, 0.75], [3, -2.3, 0.7], [1.9, -3.2, 0.6], [1.2, -3.8, 0.45]]) s.add(new THREE.ConeGeometry(0.16, size * 1.5, 5), edge, { at: [0, y, z], turn: [-1, 0, 0] });
  return s.build();
}

/** Head and neck of a dragon that reaches out of a wall along +z; 1 unit long. */
export function gargoyle(THREE) {
  const s = sculpt(THREE);
  s.add(pipe(THREE, [[0, -0.12, -0.15, 0.2], [0, -0.02, 0.2, 0.15], [0, 0.1, 0.48, 0.12], [0, 0.12, 0.62, 0.14], [0, 0.07, 0.82, 0.09], [0, 0.05, 0.98, 0.03]], 10), '#ffffff');
  s.add(pipe(THREE, [[0, 0.02, 0.55, 0.08], [0, -0.06, 0.75, 0.06], [0, -0.09, 0.92, 0.01]], 8), '#d6d0cc');
  for (const d of [-1, 1]) {
    s.add(pipe(THREE, [[d * 0.08, 0.2, 0.58, 0.045], [d * 0.15, 0.32, 0.4, 0.03], [d * 0.14, 0.42, 0.22, 0.004]], 6), '#d6d0cc');
    s.add(new THREE.ConeGeometry(0.17, 0.42, 3), '#ffffff', { at: [d * 0.17, 0.02, 0.18], turn: [0.6, 0, -d * 1.1], scale: [1, 1, 0.25] });
  }
  return s.build();
}

function sheep(THREE) {
  const s = sculpt(THREE);
  const wool = new THREE.IcosahedronGeometry(1, 4);
  s.add(wool, '#ddd6c6', { at: [0, 0.68, 0], scale: [0.32, 0.31, 0.52], shape: (v) => v.multiplyScalar(1 + 0.07 * Math.sin(v.x * 13) * Math.cos(v.y * 12 + v.z * 9) + 0.05 * Math.sin(v.z * 23 + v.y * 7)) });
  s.add(pipe(THREE, [[0, 0.75, 0.42, 0.13], [0, 0.62, 0.62, 0.1], [0, 0.42, 0.74, 0.07], [0, 0.35, 0.77, 0.01]], 9), '#3a322c');
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(0.07, 6, 4), '#3a322c', { at: [d * 0.13, 0.68, 0.57], scale: [1.2, 0.4, 0.6] });
    for (const z of [-0.3, 0.28]) s.add(new THREE.CylinderGeometry(0.035, 0.03, 0.5, 6), '#3a322c', { at: [d * 0.15, 0.24, z] });
  }
  return s.build();
}

const LIVERY = { coat: '#2f2b30', cape: '#8a2418', helm: '#4c494f' };
const CLOTHS = ['#5d3a34', '#4c4a52', '#6a5a48', '#3f4a44', '#7a4a32', '#57505c', '#80705a', '#7d2e24'];
const AWNINGS = ['#8a2f24', '#c2a15a', '#4d6b62', '#b9ad95'];

/**
 * People and their things. `routes` are lines [[x, z], ...] that people walk up and down, `standing` is a list of
 * { x, z, yaw, guard, y }, `stalls` and `carts` of { x, z, ry }, `flock` of [x, z]. `ground(x, z)` is where feet go.
 */
export function createLife(THREE, kit, { ground, routes = [], perRoute = 12, standing = [], stalls = [], carts = [], flock = [], quality = 'medium', seed = 5, livery = LIVERY, cloths = CLOTHS, awnings = AWNINGS }) {
  const random = createRandom(seed);
  const skins = ['#d9a780', '#c68f68', '#e3b896', '#a9744f'];
  const people = [];
  const person = (x, y, z, yaw, extra = {}) => {
    const p = { id: people.length, x, y, z, yaw, scale: random.range(0.92, 1.06), color: random.pick(cloths), skin: random.pick(skins), guard: false, walking: false, stride: 0, ...extra };
    people.push(p);
    return p;
  };
  for (const { x, z, yaw = random() * 6.28, y = ground(x, z), guard = false } of standing) person(x, y, z, yaw, { guard });
  const walkers = [];
  for (const points of routes) {
    const parts = points.slice(1).map(([x, z], i) => ({ x: points[i][0], z: points[i][1], dx: x - points[i][0], dz: z - points[i][1], l: Math.hypot(x - points[i][0], z - points[i][1]) }));
    const length = parts.reduce((sum, p) => sum + p.l, 0);
    for (let i = 0; i < perRoute; i++) walkers.push({ parts, length, at: random() * length, side: random.range(-2.6, 2.6), speed: random.range(0.8, 1.5) * (i % 2 ? 1 : -1), person: person(0, 0, 0, 0, { walking: true, guard: i % 7 === 3 }) });
  }
  function stride(w, dt) {
    w.at += w.speed * dt;
    if (w.at < 0 || w.at > w.length) {
      w.speed = -w.speed;
      w.at = Math.min(w.length, Math.max(0, w.at));
    }
    let d = w.at;
    const part = w.parts.find((p) => (d -= p.l) <= 0) ?? w.parts.at(-1);
    const t = Math.min(1, 1 + d / part.l);
    const x = part.x + part.dx * t - (part.dz / part.l) * w.side;
    const z = part.z + part.dz * t + (part.dx / part.l) * w.side;
    Object.assign(w.person, { x, z, y: ground(x, z), yaw: Math.atan2(part.dx * w.speed, part.dz * w.speed), stride: w.person.stride + Math.abs(w.speed) * dt });
  }
  for (const w of walkers) stride(w, 0);

  // Simple figures for the distance; detail.js takes over close by.
  const cone = kit.cylinder;
  const body = kit.merge([
    { geometry: cone, sx: 0.5, sy: 1.45, sz: 0.4 },
    { geometry: kit.box, y: 1.42, sx: 0.22, sy: 0.3, sz: 0.24, color: '#e8c8ac' },
  ]);
  const far = new THREE.InstancedMesh(body, kit.material({ color: 0xffffff, vertexColors: true }), Math.max(1, people.length));
  far.frustumCulled = false;
  far.castShadow = far.receiveShadow = true;
  far.userData.soft = true;
  const dummy = new THREE.Object3D();
  const place = (p, scale) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.y = p.yaw;
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    far.setMatrixAt(p.id, dummy.matrix);
  };
  const tint = new THREE.Color();
  for (const p of people) {
    place(p, p.scale);
    far.setColorAt(p.id, tint.set(p.guard ? livery.cape : p.color));
  }
  far.count = people.length;
  kit.group.add(far);
  // Nobody is left standing where a tower or the Wall has come down.
  onRuin(THREE, kit, (inside) => {
    for (let i = people.length - 1; i >= 0; i--) {
      const p = people[i];
      if (p.walking || !inside(p.x, p.z)) continue;
      place(p, 0);
      people.splice(i, 1);
    }
    far.instanceMatrix.needsUpdate = true;
  });

  // Stalls and carts: the frame here, goods and wheels in detail.js.
  const wood = kit.planks({ color: '#6b523d' });
  const cloth = kit.material({ color: 0xffffff });
  const beside = ({ x, z, ry }, u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v];
  for (const s of stalls) {
    s.y = ground(s.x, s.z);
    s.back = 1;
    kit.add(kit.box, wood, { x: s.x, y: s.y + 0.75, z: s.z, sx: 2.6, sy: 0.25, sz: 1.3, ry: s.ry });
    for (const u of [-1.3, 1.3]) for (const v of [-0.7, 0.7]) kit.add(kit.box, wood, { x: beside(s, u, v)[0], y: s.y - 0.2, z: beside(s, u, v)[1], sx: 0.12, sy: 2.7, sz: 0.12, ry: s.ry });
    kit.gable(cloth, { x: s.x, y: s.y + 2.4, z: s.z, w: 3, d: 2, rise: 0.6, ry: s.ry, thick: 0.05, color: random.pick(awnings) });
    s.crates = [-1, 0, 1].map((i) => {
      const height = random.range(0.2, 0.45);
      const [x, z] = beside(s, i * 0.8, 0);
      kit.add(kit.box, wood, { x, y: s.y + 1, z, sx: 0.6, sy: height, sz: 0.8, ry: s.ry });
      return height;
    });
  }
  for (const c of carts) {
    c.y = ground(c.x, c.z);
    kit.add(kit.box, wood, { x: c.x, y: c.y + 0.75, z: c.z, sx: 2.8, sy: 0.55, sz: 1.5, ry: c.ry });
    kit.add(kit.box, cloth, { x: c.x, y: c.y + 1.3, z: c.z, sx: 1.9, sy: random.range(0.3, 0.7), sz: 1.1, ry: c.ry, color: random.pick(['#c2a96a', '#8a7a5a', '#4a4148']) });
    for (const v of [-0.45, 0.45]) kit.add(kit.box, wood, { x: beside(c, 2.2, v)[0], y: c.y + 0.8, z: beside(c, 2.2, v)[1], sx: 1.7, sy: 0.1, sz: 0.1, ry: c.ry });
  }
  if (flock.length) {
    const g = kit.own(sheep(THREE));
    const wool = kit.material({ color: 0xffffff, vertexColors: true });
    for (const [x, z] of flock) {
      const size = random.range(0.85, 1.15);
      kit.add(g, wool, { x, y: ground(x, z), z, sx: size, sy: size, sz: size, ry: random() * 6.28 });
    }
  }

  const detail = createDetail(THREE, kit, {
    people,
    stalls,
    carts,
    setFar: (p, visible) => place(p, visible ? p.scale : 0),
    livery,
    quality,
    seed,
  });
  return {
    count: people.length,
    update(dt, camera) {
      const { x, y, z } = camera.position;
      let moved = false;
      for (const w of walkers) {
        if (Math.hypot(w.person.x - x, w.person.y - y, w.person.z - z) > 420) continue;
        stride(w, dt);
        place(w.person, w.person.scale);
        moved = true;
      }
      if (detail.update(dt, camera) || moved) far.instanceMatrix.needsUpdate = true;
    },
  };
}
