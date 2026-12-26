import { createRandom } from './kit.js';
import { createPools } from './pools.js';
import { onRuin } from './ruin.js';

// A bar from point a to point b, for shapes whose origin is at the base (kit.box, kit.cylinder).
export function between(a, b, thickness = 0.1) {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length = Math.hypot(dx, dy, dz) || 1e-4;
  return { x: a[0], y: a[1], z: a[2], sx: thickness, sy: length, sz: thickness, rx: Math.acos(Math.max(-1, Math.min(1, dy / length))), ry: Math.atan2(dx, dz) };
}

// Points of a slack rope.
export function rope(a, b, sag, pieces = 8) {
  return Array.from({ length: pieces + 1 }, (_, i) => {
    const t = i / pieces;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  });
}

// Detail that exists only around the camera. Register items once; each is a function that puts small parts
// into shared pools. Pools are refilled, nearest item first, when the view has moved: a little per frame, so that
// moving about never stalls. Higher quality reaches further. Empty pools do not draw.
//   pools: { name: { geometry, material, capacity, shadow } }
export function createNear(THREE, kit, { pools: definitions, radius: base = 130, seed = 1, quality = 'medium' }) {
  const reach = { low: 0.7, medium: 1, high: 1.2, extreme: 1.45 }[quality] ?? 1;
  const radius = base * reach;
  const { pool, start, step, busy, raze } = createPools(THREE, kit);
  const pools = {};
  for (const [name, { geometry, material, capacity, shadow = false }] of Object.entries(definitions)) {
    pools[name] = pool(geometry, material, Math.ceil(capacity * Math.max(1, reach * reach)), shadow);
    pools[name].mesh.userData.soft = false;
  }

  let items = [];
  onRuin(THREE, kit, (inside) => {
    items = items.filter((item) => !inside(item.x, item.z));
    raze(inside);
  });
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const tint = new THREE.Color();
  function put(name, { x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, color = '#ffffff' }) {
    const to = pools[name];
    if (to.count >= to.capacity) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    dummy.matrix.toArray(to.matrix, to.count * 16);
    tint.set(color).toArray(to.color, to.count++ * 3);
  }
  function* fill(chosen) {
    for (const [, item] of chosen) {
      item.build(put, createRandom(item.seed));
      yield;
    }
  }

  const forward = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const last = new THREE.Vector3(Infinity, 0, 0);
  let filled = false;
  return {
    pools,
    add: (x, y, z, build) => items.push({ x, y, z, build, seed: seed * 7919 + items.length }),
    update(camera) {
      if (!camera) return;
      camera.getWorldDirection(forward);
      centre.copy(camera.position).addScaledVector(forward, radius * 0.45);
      const moved = centre.distanceTo(last);
      if (busy() && moved < radius) return step(1.2);
      if (moved < base * 0.09) return;
      last.copy(centre);
      const chosen = [];
      for (const item of items) {
        const d = Math.hypot(item.x - centre.x, item.y - centre.y, item.z - centre.z);
        if (d < radius) chosen.push([Math.hypot(item.x - camera.position.x, item.y - camera.position.y, item.z - camera.position.z), item]);
      }
      if (!chosen.length && !filled) return;
      filled = chosen.length > 0;
      chosen.sort((a, b) => a[0] - b[0]);
      start(fill(chosen), { now: moved > radius });
    },
  };
}
