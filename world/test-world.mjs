// Headless check of the world loader and the flight model: node world/test-world.mjs
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from '../.smoketest/node_modules/three/build/three.module.js';
import { createWorld } from './world.js';
import { createFlight } from './flight.js';

const here = new URL('./', import.meta.url);
const loadJson = async (path) => JSON.parse(await readFile(new URL(path, here)));
const loadModule = (path) => import(new URL(path, here));
const config = await loadJson('world.json');
const errors = [];
const world = await createWorld(THREE, { scene: new THREE.Scene(), config, loadJson, loadModule, onError: (id, e) => errors.push(`${id}: ${e.message}`) });

await world.stream({ x: 0, z: 0 });
assert.deepEqual(world.loaded(), ['kings-landing']);
await world.stream({ x: 9000, z: -2000 });
assert.deepEqual(world.loaded(), ['test-island']);
await world.stream({ x: 0, z: 0 });
assert.deepEqual(world.loaded(), ['kings-landing'], 'a region loads again after unloading');
const camera = new THREE.PerspectiveCamera();
world.update(0.016, { camera, time: 1 });
assert.deepEqual(errors, []);
assert.equal(Math.round(world.floor(9000, -2000)), 140);
assert.equal(world.floor(20000, 0), 0);

const flat = () => 10;
const run = (flight, seconds, input, floor = flat) => {
  for (let i = 0; i < seconds * 60; i++) flight.update(1 / 60, input, floor);
  return flight.state;
};
const flight = createFlight({ y: 200 });
run(flight, 1, { turn: 1 });
assert.ok(flight.state.x < 0 && flight.state.roll > 0, 'right turn goes towards -X when heading +Z');
run(flight, 1, { climb: 1 });
assert.ok(flight.state.y > 210, 'climbs');

// Wings follow the speed.
const pace = createFlight({ y: 500 });
const cruise = run(pace, 4, {}).beat;
const fast = run(pace, 4, { throttle: 1, boost: true }).beat;
const slow = run(pace, 6, { throttle: -1 }).beat;
assert.ok(fast > cruise * 1.5 && slow < cruise * 0.75, `beats faster when speeding up, slower when braking (${slow.toFixed(2)} < ${cruise.toFixed(2)} < ${fast.toFixed(2)})`);

// Braking alone brings the dragon down; it touches down with speed left and runs it off.
let touchdown = null;
let highest = 0;
for (let i = 0; i < 6000 && !touchdown; i++) {
  flight.update(1 / 60, { throttle: -1 }, flat);
  if (flight.state.landed) touchdown = { ...flight.state };
}
assert.ok(touchdown && touchdown.y === 10, 'lands');
assert.ok(touchdown.speed > 3 && touchdown.speed < 20 && touchdown.sink < 5 && touchdown.touchdown > 0, 'touches down gently with speed to run off');
let hip = touchdown.hip;
for (let i = 0; i < 300; i++) {
  flight.update(1 / 60, {}, flat);
  assert.ok(Math.abs(flight.state.hip - hip) < 0.25, 'the body never jumps');
  hip = flight.state.hip;
  highest = Math.max(highest, flight.state.dip);
}
assert.ok(flight.state.speed === 0 && highest > 0.4, 'legs give way, then the dragon stands');

// On the ground: walk, run, stop at water and walls, jump off.
assert.ok(Math.abs(run(flight, 4, { throttle: 1 }).speed - flight.walk) < 0.01, 'walks');
assert.ok(Math.abs(run(flight, 4, { throttle: 1, boost: true }).speed - flight.run) < 0.01, 'runs');
const wall = createFlight({ y: 10, landed: true });
run(wall, 20, { throttle: 1 }, (x, z) => (z > 30 ? 60 : 10));
assert.ok(wall.state.landed && wall.state.z <= 30, 'a wall stops the walk');
const shore = createFlight({ y: 2, landed: true });
assert.ok(run(shore, 20, { throttle: 1 }, (x, z) => (z > 30 ? 0 : 2)).z <= 30, 'does not walk into the sea');
const edge = createFlight({ y: 200, landed: true });
assert.ok(!run(edge, 6, { throttle: 1 }, (x, z) => (z > 15 ? 10 : 200)).landed, 'glides off an edge');
run(flight, 0.7, { climb: 1 });
assert.ok(!flight.state.landed && flight.state.y > 20, 'takes off');

const skim = createFlight({ y: 30 });
run(skim, 10, { climb: -1, throttle: 1 });
assert.ok(!skim.state.landed && skim.state.y >= 19, 'skims instead of crashing');
const tower = createFlight({ y: 60 });
let step = 0;
for (let i = 0; i < 900; i++) {
  const before = tower.state.y;
  tower.update(1 / 60, {}, (x, z) => (z > 200 && z < 260 ? 160 : 10));
  step = Math.max(step, tower.state.y - before);
}
assert.ok(step < 3 && tower.state.z > 260, 'climbs over a tower in its way without jumping');

// The Dragonpit is hollow: in through the door, round under the dome, back onto the sand and out again.
const pit = [1340, -700];
const arena = world.floor(...pit, 75);
assert.ok(world.ceiling(...pit, 75) > arena + 60 && world.ceiling(...pit, 75) < arena + 130, 'sand below, dome above');
// Without a renderer there is no height map, so the walls round the hollow are put in by hand.
const solid = (x, z, y) => (world.ceiling(x, z, y) === Infinity && Math.abs(x - pit[0]) < 140 && Math.abs(z - pit[1]) < 140 ? arena + 55 : world.floor(x, z, y));
assert.equal(world.ceiling(...pit, 400), Infinity, 'above the dome there is open sky');
const guest = createFlight({ wingspan: 100, stand: 9, x: 1140, y: world.floor(1140, -700), z: -700, yaw: Math.PI / 2, landed: true });
const visit = (seconds, input) => {
  for (let i = 0; i < seconds * 60; i++) {
    const { state } = guest;
    guest.update(1 / 60, input, solid, world.ceiling);
    if (Math.hypot(state.x - pit[0], state.z - pit[1]) < 126) assert.ok(state.hip < world.ceiling(state.x, state.z, state.y), 'stays under the dome');
  }
  return guest.state;
};
assert.ok(Math.abs(visit(35, { throttle: 1 }).y - arena) < 0.5 && Math.hypot(guest.state.x - pit[0], guest.state.z - pit[1]) < 80, 'walks through the door onto the sand');
visit(5, { climb: 1, throttle: 1 });
assert.ok(!guest.state.landed && guest.state.y > arena + 20, 'takes off inside');
for (const turn of [0, 1, 0, -1]) visit(12, { throttle: 1, boost: true, turn, climb: turn ? 0 : 1 });
assert.ok(Math.hypot(guest.state.x - pit[0], guest.state.z - pit[1]) < 126, 'walls hold it inside');
Object.assign(guest.state, { x: 1330, y: arena, z: -700, yaw: -Math.PI / 2, speed: 0, landed: true, turnRate: 0, crouch: 0 });
assert.ok(visit(40, { throttle: 1 }).x < 1200 && guest.state.landed, 'walks out again');

console.log('world and flight: ok');
