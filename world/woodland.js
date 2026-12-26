// Trees that give way. A dragon that walks or flies into a tree bends it; a tree that is bent too far, or hit too
// hard, breaks off above its roots, falls the way it was pushed and stays where it lies. Trees too stout for a small
// dragon hold, and push it aside. Works with every forest that signed in at plantlife.js.
import { plantlifeOf } from '../kings-landing/shared/plantlife.js';
import { pipe, sculpt } from '../kings-landing/shared/sculpt.js';
import { bodyAt, PARTS } from './body.js';
import { treeShape, VARIANTS } from '../kings-landing/shared/species.js';

const MOST = 90; // trees in motion at once
const G = 9.81;

export function createWoodland(THREE, scene, { effects }) {
  const life = plantlifeOf(THREE);
  const moving = new Map(); // block -> Map(i -> tree)
  let count = 0;
  const group = new THREE.Group();
  group.name = 'falling trees';
  scene.add(group);

  // One mesh per kind of tree, filled anew every frame.
  const meshes = new Map();
  function meshOf(form, material) {
    if (!meshes.has(form)) {
      const { near } = treeShape(THREE, Math.floor(form / VARIANTS), form % VARIANTS);
      const mesh = new THREE.InstancedMesh(near, material, 40);
      mesh.setColorAt(0, new THREE.Color());
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.count = 0;
      mesh.visible = false;
      group.add(mesh);
      meshes.set(form, mesh);
    }
    return meshes.get(form);
  }

  // What is left standing: a splintered stump.
  const s = sculpt(THREE);
  const bark = '#5d4b3b';
  s.add(new THREE.CylinderGeometry(1, 1.35, 1, 18, 4, true), bark, { at: [0, 0.4, 0], shape: (v) => new THREE.Vector3(v.x, v.y, v.z).multiply(new THREE.Vector3(1 + 0.1 * Math.sin(Math.atan2(v.z, v.x) * 7), 1, 1 + 0.1 * Math.sin(Math.atan2(v.z, v.x) * 7))) });
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996;
    const r = 0.92 * Math.sqrt((i + 0.5) / 26);
    const tall = 0.25 + 0.75 * Math.abs(Math.sin(i * 7.3)) * (0.4 + r * 0.6);
    s.add(pipe(THREE, [[Math.cos(a) * r, 0.7, Math.sin(a) * r, 0.2], [Math.cos(a) * r * 1.03, 0.85 + tall * 0.5, Math.sin(a) * r * 1.03, 0.12], [Math.cos(a) * r * 1.06, 0.9 + tall, Math.sin(a) * r * 1.06, 0.01]], 5), i % 4 ? '#c69a64' : '#8c6a48');
  }
  const STUMPS = 400;
  const stumps = new THREE.InstancedMesh(s.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), STUMPS);
  stumps.castShadow = stumps.receiveShadow = true;
  stumps.frustumCulled = false;
  stumps.count = 0;
  group.add(stumps);
  let nextStump = 0;

  const m = new THREE.Matrix4();
  const lean = new THREE.Matrix4();
  const shift = new THREE.Matrix4();
  const axis = new THREE.Vector3();
  const size = new THREE.Vector3();

  function wake(forest, block, i, about) {
    if (count >= MOST) return null;
    const { elements } = forest.group.matrixWorld;
    const tree = { forest, block, i, ...about, x: about.x + elements[12], z: about.z + elements[14], ox: elements[12], oz: elements[14], angle: 0, spin: 0, dx: 0, dz: 1, broken: false, rest: 0, hinge: 0, down: 0 };
    if (!moving.has(block)) moving.set(block, new Map());
    moving.get(block).set(i, tree);
    count++;
    forest.hide(block, i);
    return tree;
  }
  function settle(tree) {
    const { forest, block, i } = tree;
    moving.get(block).delete(i);
    if (!moving.get(block).size) moving.delete(block);
    count--;
    if (block.gone) return;
    pose(tree);
    m.elements[12] -= tree.ox;
    m.elements[14] -= tree.oz;
    const color = block.colors.slice(i * 3, i * 3 + 3);
    if (tree.broken) forest.put(block, i, m.elements, color);
    else forest.restore(block, i);
  }
  /** Where a tree is now, into `m`. */
  let kept = 0; // stumps that memory.js knows
  const past = {
    take() {
      if (kept === nextStump) return new Map();
      kept = nextStump;
      return new Map([['stumps', { next: nextStump, matrices: stumps.instanceMatrix.array.slice(0, stumps.count * 16) }]]);
    },
    give(_, { next, matrices }) {
      if (matrices.length > STUMPS * 16) return;
      stumps.instanceMatrix.array.set(matrices);
      stumps.instanceMatrix.needsUpdate = true;
      stumps.count = matrices.length / 16;
      kept = nextStump = next;
    },
  };

  function pose(tree) {
    m.fromArray(tree.matrix);
    m.elements[12] = tree.x;
    m.elements[14] = tree.z;
    if (!tree.angle) return;
    axis.set(tree.dz, 0, -tree.dx);
    lean.makeRotationAxis(axis, tree.angle);
    const y = tree.y + tree.hinge;
    // A broken trunk slides off its stump while it falls.
    m.premultiply(shift.makeTranslation(-tree.x, -y, -tree.z)).premultiply(lean).premultiply(shift.makeTranslation(tree.x + tree.dx * tree.trunk * tree.down, y - tree.hinge * 0.85 * tree.down, tree.z + tree.dz * tree.trunk * tree.down));
  }

  function snap(tree, speed) {
    tree.broken = true;
    tree.hinge = Math.min(1.1, 0.35 + tree.trunk * 1.2);
    tree.spin = Math.max(tree.spin, speed / Math.max(3, tree.height * 0.6));
    const n = nextStump++ % STUMPS;
    m.makeRotationY(tree.x).scale(size.set(tree.trunk * 1.02, tree.hinge * 0.95, tree.trunk * 1.02)).setPosition(tree.x, tree.y + 0.02, tree.z);
    stumps.setMatrixAt(n, m);
    stumps.count = Math.min(STUMPS, nextStump);
    stumps.instanceMatrix.needsUpdate = true;
    effects.splinter?.({ x: tree.x, y: tree.y + tree.hinge, z: tree.z }, tree.trunk, tree.dx, tree.dz);
  }

  /**
   * One body against one tree. `body`: { x, y, z, r, vx, vz, power } with y the middle of the body and r its size.
   * Returns how much of its speed the tree takes, 0..1, and moves the body aside in `body.push` if the tree holds.
   */
  function meet(tree, body, dt) {
    const [dx, dz] = [tree.x - body.x, tree.z - body.z];
    const d = Math.hypot(dx, dz) || 0.01;
    const deep = body.r + tree.trunk - d;
    if (deep <= 0 || tree.broken) return 0;
    const speed = Math.hypot(body.vx, body.vz);
    const [ax, az] = speed > 0.5 ? [dx / d + (body.vx / speed) * 1.4, dz / d + (body.vz / speed) * 1.4] : [dx / d, dz / d];
    const l = Math.hypot(ax, az) || 1;
    const blend = tree.angle < 0.02 ? 1 : 0.15;
    tree.dx += (ax / l - tree.dx) * blend;
    tree.dz += (az / l - tree.dz) * blend;
    const n = Math.hypot(tree.dx, tree.dz) || 1;
    tree.dx /= n;
    tree.dz /= n;
    const height = Math.min(tree.height * 0.8, Math.max(0.8, body.y - tree.y));
    const wanted = Math.atan2(deep, height);
    const holds = tree.trunk > body.power * 1.25;
    // Thin trees are supple, thick ones crack early.
    const limit = holds ? 0.12 : Math.min(0.62, 0.16 + 0.05 / tree.trunk);
    if (!holds && (wanted > limit || speed * body.power > tree.trunk * 34)) {
      snap(tree, Math.max(speed, 2));
      return Math.min(0.5, (tree.trunk / body.power) ** 2 * 0.22);
    }
    if (wanted > tree.angle) {
      tree.spin = Math.max(tree.spin, Math.min(4, (wanted - tree.angle) * 14));
      tree.angle = Math.min(limit, tree.angle + (wanted - tree.angle) * 0.35);
    }
    if (holds) {
      body.push.x -= (dx / d) * deep * 0.5;
      body.push.z -= (dz / d) * deep * 0.5;
      return 4 * dt;
    }
    return 0.35 * dt;
  }

  const bodies = Array.from({ length: PARTS }, () => ({ push: { x: 0, z: 0 } }));
  const origin = { x: 0, z: 0 };
  function collide(dt, state, { stand, wingspan }, floor) {
    const [sin, cos] = [Math.sin(state.yaw), Math.cos(state.yaw)];
    const [vx, vz] = [sin * state.speed, cos * state.speed];
    const under = floor(state.x, state.z, state.y);
    const middle = state.hip;
    if (middle - under > stand + 34) return;
    // Chest, neck, head, folded wings and tail; in the air also the arms of the wings.
    const parts = bodyAt(state, stand, wingspan, bodies);
    for (let k = 0; k < parts; k++) {
      Object.assign(bodies[k], { y: state.landed ? under + stand * 0.75 : middle, vx, vz, power: stand * (state.landed ? 0.13 : 0.16) });
      bodies[k].push.x = bodies[k].push.z = 0;
    }
    for (let k = parts; k < bodies.length; k++) bodies[k].r = -1e4;
    let taken = 0;
    const reach = Math.max(stand * 3.2, wingspan * 0.25) + 2;
    for (const forest of life.forests) {
      const { elements } = forest.group.matrixWorld;
      [origin.x, origin.z] = [elements[12], elements[14]];
      forest.find(state.x - origin.x, state.z - origin.z, reach, (block, i) => {
        const o = i * 16;
        const [tx, tz] = [block.matrices[o + 12] + origin.x, block.matrices[o + 14] + origin.z];
        for (const body of bodies) {
          if (Math.hypot(tx - body.x, tz - body.z) > body.r + 1) continue;
          const about = forest.about(block, i);
          if (about.lies || body.y - body.r * 0.8 > about.y + about.height * 0.85) continue;
          if (Math.hypot(tx - body.x, tz - body.z) > body.r + about.trunk) continue;
          const tree = wake(forest, block, i, about);
          if (tree) taken += meet(tree, body, dt);
          return;
        }
      });
    }
    for (const list of moving.values()) for (const tree of list.values()) {
      if (Math.abs(tree.x - state.x) > reach || Math.abs(tree.z - state.z) > reach) continue;
      for (const body of bodies) if (body.y - body.r * 0.8 < tree.y + tree.height * 0.85) taken += meet(tree, body, dt);
    }
    if (taken) state.speed *= 1 - Math.min(0.6, taken);
    for (const { push } of bodies) {
      state.x += push.x * Math.min(1, dt * 12);
      state.z += push.z * Math.min(1, dt * 12);
    }
  }

  function fall(tree, dt, floor) {
    if (tree.broken) {
      // The ground on that side stops it: a thick crown keeps the trunk off the ground a little.
      const far = tree.height * 0.7;
      const slope = (floor(tree.x + tree.dx * far, tree.z + tree.dz * far, tree.y + 3) - tree.y - tree.hinge) / far;
      const end = Math.PI / 2 - Math.atan(Math.max(-0.6, Math.min(1.2, slope))) - 0.07;
      tree.spin += ((1.5 * G) / tree.height) * Math.sin(Math.max(0.12, tree.angle)) * dt;
      tree.spin *= Math.exp(-0.22 * dt * (1 + tree.spin));
      tree.angle += tree.spin * dt;
      tree.down = Math.min(1, Math.max(0, tree.angle / end - 0.25) * 1.4);
      if (tree.angle >= end) {
        if (tree.spin > 0.5) effects.crash?.({ x: tree.x, z: tree.z, dx: tree.dx, dz: tree.dz }, tree.height, tree.spin, floor);
        tree.angle = end;
        tree.spin *= -0.22;
        if (Math.abs(tree.spin) < 0.09) tree.rest += 1;
      }
      return tree.rest > 6;
    }
    // Bent, not broken: it swings back like a spring.
    const w = 3.6 / Math.sqrt(Math.max(2, tree.height) / 8);
    tree.spin += (-w * w * tree.angle - 0.9 * tree.spin) * dt;
    tree.angle += tree.spin * dt;
    if (tree.angle < 0) {
      tree.angle *= -1;
      tree.spin *= -1;
      tree.dx *= -1;
      tree.dz *= -1;
    }
    tree.rest = tree.angle < 0.012 && Math.abs(tree.spin) < 0.03 ? tree.rest + 1 : 0;
    return tree.rest > 10;
  }

  return {
    past,
    get moving() {
      return count;
    },
    /** Lets a tree fall that way by itself. */
    fell(forest, block, i, dx, dz) {
      const tree = wake(forest, block, i, forest.about(block, i));
      if (!tree) return;
      const l = Math.hypot(dx, dz) || 1;
      Object.assign(tree, { dx: dx / l, dz: dz / l, angle: 0.02 });
      snap(tree, 0.6);
    },
    /** `state` is the flight state; it loses speed to what it breaks. */
    update(dt, state, dragon, floor) {
      if (state) collide(dt, state, dragon, floor);
      for (const mesh of meshes.values()) mesh.count = 0;
      for (const list of [...moving.values()]) {
        for (const tree of [...list.values()]) {
          // The square of trees it stood in has been left behind.
          if (tree.block.gone || fall(tree, dt, floor)) {
            settle(tree);
            continue;
          }
          const mesh = meshOf(tree.form, tree.forest.leaves);
          if (mesh.count >= 40) continue;
          pose(tree);
          m.toArray(mesh.instanceMatrix.array, mesh.count * 16);
          mesh.instanceColor.array.set(tree.block.colors.subarray(tree.i * 3, tree.i * 3 + 3), mesh.count * 3);
          mesh.count++;
        }
      }
      for (const mesh of meshes.values()) {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
