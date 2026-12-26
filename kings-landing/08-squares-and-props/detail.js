// Near-camera detail for the crowd and the market: jointed, walking people in place of the simple
// figures, stall keepers, goods on the stalls and spokes on the cart wheels. Six draw calls when close,
// none from far away.
import { createRandom } from '../shared/kit.js';

const HEIGHT = 1.75; // model height

export function createDetail(THREE, kit, { people, stalls, carts, setFar, livery = { coat: '#4a3a22', cape: '#c9a227', helm: '#d4b04a' }, quality = 'medium', seed = 129 }) {
  const reach = { low: 0.7, medium: 1, high: 1.3, extreme: 1.6 }[quality] ?? 1;
  const PEOPLE_RANGE = 100 * reach;
  const STALL_RANGE = 80 * reach;
  const material = kit.material({ color: 0xffffff });
  function pool(geometry, capacity, shadow) {
    const mesh = new THREE.InstancedMesh(kit.own(geometry), material, Math.ceil(capacity * reach * reach));
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    kit.group.add(mesh);
    return mesh;
  }
  const pools = {
    // Tapered body, origin at its foot: tunics, skirts, jars, baskets.
    cloth: pool(new THREE.CylinderGeometry(0.36, 0.5, 1, 12).translate(0, 0.5, 0), 1400, true),
    // Arm or leg, origin at the joint.
    limb: pool(new THREE.CylinderGeometry(0.5, 0.38, 1, 9).translate(0, -0.5, 0), 2000, true),
    head: pool(new THREE.IcosahedronGeometry(1, 2), 500, false),
    lump: pool(new THREE.IcosahedronGeometry(1, 1), 6000, false),
    box: pool(new THREE.BoxGeometry(1, 1, 1), 3500, true),
    cone: pool(new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0), 500, false),
  };

  const local = new THREE.Matrix4();
  const world = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color();

  function compose(out, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    return out.compose(position.set(x, y, z), quaternion.setFromEuler(euler.set(rx, ry, rz)), scale.set(sx, sy, sz));
  }
  function add(name, matrix, color) {
    const mesh = pools[name];
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count, tint.set(color));
    mesh.count++;
  }

  // ---------- People ----------
  const hair = ['#2b1d12', '#4a3320', '#7a5230', '#b98a4a', '#cfc8ba', '#1c1512'];
  const hose = ['#3f3328', '#55483a', '#2f2a26', '#6a5a44'];
  const linen = ['#d9cdb4', '#b8a98c', '#8c5a4a', '#6d7a66'];
  const skins = ['#d9a780', '#c68f68', '#e3b896', '#a9744f', '#8a5a3c'];
  const clothes = ['#7a5a40', '#8c6a4a', '#5f6b52', '#6d5468', '#9a8a70', '#4f5a68', '#8a3f32', '#b09a72'];
  const BOOT = '#2a1f18';

  function look(person) {
    if (person.look) return person.look;
    const r = createRandom(seed * 17 + person.id);
    // `livery.order`: brothers who all wear the same cloak.
    const woman = !person.guard && r() < 0.42 && !livery.order;
    return (person.look = {
      woman,
      hair: r.pick(hair),
      hose: r.pick(hose),
      linen: r.pick(linen),
      hat: !woman && !person.guard && r() < 0.22 && !livery.order,
      sack: !woman && !person.guard && r() < 0.14,
      phase: r() * 6.28,
    });
  }

  const base = new THREE.Matrix4();
  function part(name, color, x, y, z, sx, sy, sz, rx = 0, rz = 0) {
    add(name, world.multiplyMatrices(base, compose(local, x, y, z, sx, sy, sz, rx, 0, rz)), color);
  }

  function figure(person, time) {
    const l = look(person);
    const s = person.scale;
    compose(base, person.x, person.y, person.z, s, s, s, 0, person.yaw);
    const walking = person.walking;
    const step = walking ? Math.sin(person.stride * 4.2 + l.phase) : 0;
    const bob = walking ? Math.abs(Math.cos(person.stride * 4.2 + l.phase)) * 0.035 : Math.sin(time * 1.3 + l.phase) * 0.006;
    const coat = person.guard ? livery.coat : person.color;

    // Legs and boots. A long skirt hides all but the feet.
    for (const side of [-1, 1]) {
      const swing = side * step * (l.woman ? 0.25 : 0.5);
      const x = side * 0.1;
      if (!l.woman) part('limb', l.hose, x, 0.88, 0, 0.19, 0.84, 0.19, swing);
      part('box', BOOT, x, 0.88 - Math.cos(swing) * 0.83, -Math.sin(swing) * 0.84 + 0.05, 0.14, 0.11, 0.27);
    }
    if (l.woman) {
      part('cloth', coat, 0, 0.08 + bob, 0, 0.62, 1, 0.5);
      part('cloth', l.linen, 0, 1.02 + bob, 0, 0.42, 0.44, 0.3);
    } else {
      part('cloth', coat, 0, 0.72 + bob, 0, 0.52, 0.75, 0.36);
      part('box', BOOT, 0, 1.03 + bob, 0, 0.42, 0.07, 0.3);
    }
    // Arms swing against the legs; idle people shift a little.
    for (const side of [-1, 1]) {
      const swing = person.guard && side > 0 ? -0.5 : walking ? -side * step * 0.45 : Math.sin(time * 0.9 + l.phase + side) * 0.07;
      const tilt = side * 0.11;
      const x = side * 0.22;
      const y = 1.42 + bob;
      part('limb', l.woman ? l.linen : coat, x, y, 0, 0.12, 0.58, 0.12, swing, tilt);
      part('lump', person.skin, x + Math.sin(tilt) * 0.62, y - Math.cos(swing) * 0.62, -Math.sin(swing) * 0.62, 0.052, 0.065, 0.052);
    }
    // Head.
    part('head', person.skin, 0, 1.6 + bob, 0, 0.115, 0.135, 0.12);
    if (person.guard) {
      part('cone', livery.helm, 0, 1.66 + bob, 0, 0.16, 0.2, 0.16);
      part('box', livery.cape, 0, 0.9 + bob, -0.22, 0.7, 1.12, 0.05, 0.08);
      part('box', livery.cape, 0, 1.43 + bob, -0.05, 0.6, 0.1, 0.34);
      part('box', '#5a3f2a', 0.36, 1.25, 0.3, 0.045, 2.5, 0.045);
      part('cone', '#b8bcc2', 0.36, 2.5, 0.3, 0.06, 0.28, 0.06);
      return;
    }
    if (l.woman) part('head', l.linen, 0, 1.645 + bob, -0.035, 0.132, 0.125, 0.14);
    else part('lump', l.hair, 0, 1.665 + bob, -0.028, 0.13, 0.105, 0.135);
    if (livery.order) {
      part('box', livery.cape, 0, 0.8 + bob, -0.2, 0.66, 1.2, 0.05, 0.08);
      part('box', livery.order, 0, 1.44 + bob, -0.04, 0.6, 0.14, 0.38);
      if (l.phase < 3) part('head', livery.cape, 0, 1.645 + bob, -0.04, 0.142, 0.15, 0.145);
    }
    if (l.hat) part('cone', '#c2a15a', 0, 1.69 + bob, 0, 0.27, 0.12, 0.27);
    if (l.sack) part('head', '#a89468', 0, 1.36 + bob, -0.27, 0.22, 0.29, 0.17, 0.3);
  }

  // ---------- Stalls and carts ----------
  // Built once per stall when first seen, then copied.
  const produce = [
    ['#b5362a', '#d0682f'],
    ['#c9a23a', '#d8c05a'],
    ['#5f8a34', '#8aa63e'],
    ['#6d2f52', '#8a3f5a'],
  ];
  const cloths = ['#9c3b30', '#c2a15a', '#4d6b7a', '#d8cbb0', '#6e7a45'];

  function dressStall(stall) {
    const r = createRandom(seed * 53 + stall.id);
    const items = [];
    const frame = new THREE.Matrix4().makeRotationAxis(up, stall.ry).setPosition(stall.x, stall.y, stall.z);
    const put = (name, color, u, y, v, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
      items.push([name, new THREE.Matrix4().multiplyMatrices(frame, compose(new THREE.Matrix4(), u, y, v, sx, sy, sz, rx, ry, rz)), color]);
    const front = -stall.back;

    stall.crates.forEach((height, i) => {
      const u = (i - 1) * 0.8;
      const top = 1 + height;
      const kind = Math.floor(r() * 5);
      if (kind === 0 || kind === 4) {
        const colors = r.pick(produce);
        for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) put('lump', r.pick(colors), u - 0.18 + a * 0.18, top + 0.06, -0.27 + b * 0.18, 0.085, 0.085, 0.085, r(), r());
        for (let b = 0; b < 3; b++) put('lump', r.pick(colors), u + r.range(-0.08, 0.08), top + 0.18, -0.18 + b * 0.18, 0.085, 0.085, 0.085, r(), r());
      } else if (kind === 1) {
        for (let b = 0; b < 6; b++) put('lump', r.pick(['#c28a48', '#a8703a', '#d2a05c']), u + ((b % 2) - 0.5) * 0.26, top + 0.06, -0.24 + Math.floor(b / 2) * 0.24, 0.13, 0.075, 0.09, 0, r.range(-0.3, 0.3));
      } else if (kind === 2) {
        for (let b = 0; b < 6; b++) {
          const x = u - 0.22 + b * 0.088;
          put('lump', '#8f9aa0', x, top + 0.035, 0, 0.04, 0.03, 0.24);
          put('lump', '#6f7a82', x, top + 0.035, front * -0.27, 0.06, 0.02, 0.06);
        }
      } else {
        for (let b = 0; b < 5; b++) {
          const x = u + r.range(-0.18, 0.18);
          const z = -0.26 + b * 0.13;
          const size = r.range(0.14, 0.24);
          const clay = r.pick(['#8a4a32', '#a9603f', '#6f4a3a', '#b0794e']);
          put('cloth', clay, x, top, z, size, size * 1.25, size);
          put('cloth', clay, x, top + size * 1.25, z, size * 0.45, size * 0.3, size * 0.45);
        }
      }
    });
    // Scalloped valance along the front of the awning.
    const a = r.pick(cloths);
    const b = r.pick(cloths);
    for (let i = 0; i < 10; i++) put('box', i % 2 ? a : b, -1.35 + i * 0.3, 2.3 - (i % 2) * 0.03, front * 1, 0.27, 0.2 + (i % 2) * 0.06, 0.03);
    // Strings of onions and herbs hanging from the beam.
    for (let i = 0; i < 4; i++) {
      const u = -1.05 + i * 0.68 + r.range(-0.1, 0.1);
      const color = r.pick(['#a9a04a', '#c9b98a', '#7a8a3a', '#9c3b30']);
      put('box', '#3b2c1f', u, 2.22, front * 0.66, 0.015, 0.34, 0.015);
      for (let k = 0; k < 3; k++) put('lump', color, u + r.range(-0.03, 0.03), 2.06 - k * 0.11, front * 0.66, 0.06, 0.07, 0.06);
    }
    // Baskets on the ground in front.
    for (const u of [-0.85, 0.8]) {
      if (r() < 0.35) continue;
      const colors = r.pick(produce);
      put('cloth', '#8a6a3a', u, 0, front * 0.98, 0.55, 0.36, 0.55);
      for (let k = 0; k < 6; k++) put('lump', r.pick(colors), u + r.range(-0.12, 0.12), 0.38 + r.range(0, 0.07), front * 0.98 + r.range(-0.12, 0.12), 0.08, 0.08, 0.08);
    }
    return items;
  }

  function dressCart(cart) {
    const items = [];
    const frame = new THREE.Matrix4().makeRotationAxis(up, cart.ry).setPosition(cart.x, cart.y, cart.z);
    const put = (name, color, u, y, v, sx, sy, sz, rz = 0) =>
      items.push([name, new THREE.Matrix4().multiplyMatrices(frame, compose(new THREE.Matrix4(), u, y, v, sx, sy, sz, 0, 0, rz)), color]);
    for (const v of [-0.87, 1.02]) {
      for (let k = 0; k < 4; k++) put('box', '#8a6a45', -0.4, 0.6, v, 1.14, 0.075, 0.03, (k * Math.PI) / 4);
      put('lump', '#2a2118', -0.4, 0.6, v, 0.13, 0.13, 0.08);
      // Iron tyre as short straight pieces.
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        put('box', '#4a4440', -0.4 + Math.cos(a) * 0.6, 0.6 + Math.sin(a) * 0.6, v, 0.33, 0.07, 0.05, a + Math.PI / 2);
      }
    }
    for (const v of [-0.76, 0.76]) {
      put('box', '#5c432e', 0, 1.42, v, 2.8, 0.08, 0.06);
      for (const u of [-1.35, -0.45, 0.45, 1.35]) put('box', '#4f3a28', u, 1.3, v, 0.08, 0.34, 0.08);
    }
    return items;
  }

  // Stall keepers stand behind their tables and exist only up close.
  const keepers = stalls.map((stall, i) => {
    const r = createRandom(seed * 71 + i);
    const c = Math.cos(stall.ry);
    const s = Math.sin(stall.ry);
    const v = stall.back * 1.15;
    const u = r.range(-0.6, 0.6);
    return {
      id: 100000 + i,
      x: stall.x + u * c + v * s,
      y: stall.y,
      z: stall.z - u * s + v * c,
      yaw: Math.atan2(-stall.back * s, -stall.back * c),
      scale: r.range(1.6, 1.8) / HEIGHT,
      color: r.pick(clothes),
      skin: r.pick(skins),
    };
  });
  stalls.forEach((stall, i) => (stall.id = i));

  // ---------- Level of detail ----------
  const forward = new THREE.Vector3();
  const hidden = new Set();
  let time = 0;
  let filled = false;

  function update(dt, camera) {
    time += dt;
    camera.getWorldDirection(forward).setY(0).normalize();
    const { x: cx, y: cy, z: cz } = camera.position;
    // In range, and not behind the camera (nearby things still count, for their shadows).
    const inRange = (o, range) => {
      const dx = o.x - cx;
      const dz = o.z - cz;
      const flat = dx * dx + dz * dz;
      return flat + (cy - o.y) ** 2 < range * range && (flat < 15 * 15 || dx * forward.x + dz * forward.z > 0);
    };

    for (const mesh of Object.values(pools)) mesh.count = 0;
    let changed = false;
    for (const person of people) {
      if (inRange(person, PEOPLE_RANGE)) {
        figure(person, time);
        setFar(person, false);
        hidden.add(person);
        changed = true;
      } else if (hidden.delete(person)) {
        setFar(person, true);
        changed = true;
      }
    }
    const show = (list, range, dress) => {
      for (const object of list) {
        if (!inRange(object, range)) continue;
        object.items ??= dress(object);
        for (const [name, matrix, color] of object.items) add(name, matrix, color);
      }
    };
    show(stalls, STALL_RANGE, dressStall);
    show(carts, STALL_RANGE, dressCart);
    for (const keeper of keepers) if (inRange(keeper, STALL_RANGE)) figure(keeper, time);

    const any = Object.values(pools).some((mesh) => mesh.count > 0);
    if (any || filled) {
      for (const mesh of Object.values(pools)) {
        for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
          attribute.clearUpdateRanges();
          attribute.addUpdateRange(0, mesh.count * attribute.itemSize);
          attribute.needsUpdate = true;
        }
      }
    }
    filled = any;
    return changed;
  }

  return { update, pools };
}
