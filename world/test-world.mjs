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
const flight = createFlight({ y: 200 });
for (let i = 0; i < 60; i++) flight.update(1 / 60, { turn: 1 }, flat);
assert.ok(flight.state.x < 0 && flight.state.roll > 0, 'right turn goes towards -X when heading +Z');
for (let i = 0; i < 60; i++) flight.update(1 / 60, { climb: 1 }, flat);
assert.ok(flight.state.y > 210, 'climbs');
for (let i = 0; i < 3000 && !flight.state.landed; i++) flight.update(1 / 60, { climb: -1, throttle: -1 }, flat);
assert.ok(flight.state.landed && flight.state.y === 10, 'lands');
flight.update(1 / 60, { climb: 1 }, flat);
assert.ok(!flight.state.landed, 'takes off');
const fast = createFlight({ y: 30 });
for (let i = 0; i < 600; i++) fast.update(1 / 60, { climb: -1, throttle: 1 }, flat);
assert.ok(!fast.state.landed && fast.state.y >= 15, 'skims instead of crashing');
console.log('world and flight: ok');
