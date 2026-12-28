// Headless check that every dragon walks: node world/test-gait.mjs [dragon ...]
// Lands, stands, walks, runs in a curve and takes off again; planted feet must stay where they stepped.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from '../.smoketest/node_modules/three/build/three.module.js';
import { addHooks } from './rig.js';
import { createMotion } from './gait.js';
import { createFlight, wingbeat } from './flight.js';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const wanted = process.argv.slice(2);
const FLOOR = 10;
let checked = 0;

for (const { id, dimensions, flight: { swiftness } } of JSON.parse(await read('../data/dragons.json')).dragons) {
  if (wanted.length && !wanted.includes(id)) continue;
  const source = await read(`../dragons/${id}/model.js`).catch(() => null);
  if (!source) continue;
  const hooked = addHooks(source);
  assert.ok(hooked, `${id}: the model has the places the hooks need`);
  const { createDragon } = await import(`data:text/javascript;base64,${Buffer.from(hooked).toString('base64')}`);

  const dragon = createDragon(THREE, { initialPose: 'fly' });
  const unit = dragon.group.children[0].scale.y;
  const stand = 6.4 * unit;
  const holder = new THREE.Group();
  holder.rotation.order = 'YXZ';
  const pivot = new THREE.Group();
  pivot.position.y = -stand;
  holder.add(pivot.add(dragon.group));
  const flight = createFlight({ wingspan: dimensions.wingspan_m, swiftness, stand, y: FLOOR + stand * 3 });
  const gait = createMotion(THREE, { rate: wingbeat(dimensions.wingspan_m) });
  const floor = () => FLOOR;
  const { state } = flight;
  const at = new THREE.Vector3();
  let reach = 0; // how far a foot is from its spot, in leg lengths
  let slide = 0; // how far a planted foot moved in one frame, in leg lengths
  let strides = 0;

  function frame(input) {
    const planted = gait.limbs.map((l) => (l.swinging || !l.ready ? null : [l.foot.x, l.foot.z]));
    flight.update(1 / 60, input, floor);
    holder.position.set(state.x, state.hip, state.z);
    holder.rotation.set(-state.pitch, state.yaw, state.roll);
    gait.step(1 / 60, { state, floor });
    dragon.update(1 / 60, { pose: state.landed ? 'idle' : 'fly', motion: gait.motion });
    if (!state.landed || gait.ground < 0.98) return;
    strides += gait.footfalls().length;
    gait.limbs.forEach((limb, i) => {
      if (planted[i] && !limb.swinging) slide = Math.max(slide, Math.hypot(limb.foot.x - planted[i][0], limb.foot.z - planted[i][1]) / stand);
      if (!limb.part.bones) return;
      limb.part.bones[3].getWorldPosition(at).y -= limb.part.ankle * unit;
      reach = Math.max(reach, at.distanceTo(limb.foot) / stand);
    });
  }
  const run = (seconds, input) => {
    for (let i = 0; i < seconds * 60; i++) frame(input);
  };

  for (let i = 0; i < 1800 && !state.landed; i++) frame({ throttle: -1 });
  assert.ok(state.landed, `${id}: lands`);
  run(4, {});
  strides = reach = slide = 0;
  run(5, { throttle: 1 });
  assert.ok(strides >= 5, `${id}: walks step by step (${strides} steps)`);
  assert.ok(slide < 0.002, `${id}: planted feet do not slide (${slide.toFixed(3)})`);
  run(4, { throttle: 1, boost: true, turn: 0.5 });
  assert.ok(reach < 0.12, `${id}: legs reach their feet (${reach.toFixed(3)})`);
  run(8, {});
  assert.ok(gait.limbs.every((l) => !l.swinging), `${id}: stands still`);
  run(2, { climb: 1 });
  assert.ok(!state.landed, `${id}: takes off`);
  dragon.group.traverse((o) => {
    const p = o.geometry?.attributes?.position;
    if (p) assert.ok(p.array.every(Number.isFinite), `${id}: ${o.name || o.type} stays finite`);
  });
  gait.dispose();
  dragon.dispose();
  checked++;
}
console.log(`gait: ok (${checked} dragons)`);
