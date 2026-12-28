// Headless check of the world loader and the flight model: node world/test-world.mjs
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from '../.smoketest/node_modules/three/build/three.module.js';
import { createWorld } from './world.js';
import { createRuins, strength } from './ruins.js';
import { createBlaze } from './blaze.js';
import { createKit } from '../kings-landing/shared/kit.js';
import { createTrees } from '../kings-landing/shared/trees.js';
import { createBurnMap, plantlifeOf } from '../kings-landing/shared/plantlife.js';
import { createFlight, speedsOf, wingbeat } from './flight.js';
import { createLand } from './land.js';
import { caveSpace } from './builder/caves.js';
import { createSight } from './sight.js';
import { createWounds } from './wounds.js';
import { createMemory } from './memory.js';

/** A store like that of the browser, see memory.js. */
function shelf() {
  const records = new Map();
  return {
    records,
    all: async () => structuredClone(records),
    async write(list) {
      for (const [key, value] of structuredClone(list)) value === undefined ? records.delete(key) : records.set(key, value);
    },
    clear: async () => records.clear(),
  };
}
const here = new URL('./', import.meta.url);
const loadJson = async (path) => JSON.parse(await readFile(new URL(path, here)));
const loadModule = (path) => import(new URL(path, here));
const config = await loadJson('world.json');
// The template region stands in for a second one, out at sea.
config.regions.push({ id: 'test-island', name: 'Test Island', base: 'regions/test-island/', layout: 'layout.json', terrain: 'terrain.js', origin: [40000, 0], half_size: [800, 800], load_distance: 4500, modules: ['model.js'] });
const errors = [];
const world = await createWorld(THREE, { scene: new THREE.Scene(), config, loadJson, loadModule, onError: (id, e) => errors.push(`${id}: ${e.message}`) });

await world.stream({ x: 0, z: 0 });
assert.deepEqual(world.loaded(), ['kings-landing']);
await world.stream({ x: 40000, z: 0 });
assert.deepEqual(world.loaded(), ['test-island']);
await world.stream({ x: 0, z: 0 });
assert.deepEqual(world.loaded(), ['kings-landing'], 'a region loads again after unloading');
const camera = new THREE.PerspectiveCamera();
world.update(0.016, { camera, time: 1 });
assert.deepEqual(errors, []);
assert.equal(Math.round(world.floor(40000, 0)), 140);
assert.equal(world.floor(54000, 0), 0, 'open sea');

// The shared land: the same everywhere it is worked out, joined to the regions without a step, and ready to build on.
const { land } = world;
const island = createLand(world.map, world.regions);
for (const site of land.sites) {
  assert.ok(site.level >= 9 && Math.abs(land.getHeight(site.x, site.z) - site.level) < 0.01, `${site.name} lies on level land`);
  for (let i = 0; i < 24; i++) {
    const [a, d] = [i * 2.4, site.radius * 0.8 * Math.sqrt(i / 24)];
    const h = land.getHeight(site.x + Math.cos(a) * d, site.z + Math.sin(a) * d);
    assert.ok(Math.abs(h - site.level) < 0.5, `${site.name} is level all over, ${h.toFixed(1)} instead of ${site.level.toFixed(1)}`);
  }
  assert.equal(island.getHeight(site.x + 777, site.z), land.getHeight(site.x + 777, site.z), 'the same land every time');
}
for (const { origin, half_size, id } of world.regions) {
  for (let i = 0; i < 400; i++) {
    const along = (i / 400) * 2 - 1;
    for (const [x, z, dx, dz] of [[along * half_size[0], half_size[1], 0, 1], [along * half_size[0], -half_size[1], 0, -1], [half_size[0], along * half_size[1], 1, 0], [-half_size[0], along * half_size[1], -1, 0]]) {
      // Close together: a cliff may cross the border, a step may not.
      const [inside, outside] = [-0.02, 0.02].map((d) => land.getHeight(origin[0] + x + dx * d, origin[1] + z + dz * d));
      if (inside > 0 === outside > 0) assert.ok(Math.abs(inside - outside) < 1.5, `${id} joins the land at ${x}, ${z}`);
    }
  }
}
assert.ok(land.warmth(0, -85000, 0) < 0.12 && land.warmth(0, 45000, 0) > 0.82, 'cold north, hot south');
let summit = 0;
for (let x = -42000; x < 44000; x += 500) for (let z = -98000; z < 57000; z += 500) summit = Math.max(summit, land.getHeight(x, z));
assert.ok(summit > 1000 && summit < 2300, `mountains stay below the flight ceiling (${summit.toFixed(0)} m)`);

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
// Down works in level flight and also after a take-off.
for (const start of [{ y: 400 }, { y: 10, landed: true }]) {
  const diver = createFlight(start);
  run(diver, 8, { climb: 1, throttle: 1 });
  const high = diver.state.y;
  run(diver, 2, { climb: -1 });
  assert.ok(diver.state.pitch < -0.3 && diver.state.y < high - 20, 'flies down');
}

// Wings follow the speed.
const pace = createFlight({ y: 500 });
const cruise = run(pace, 4, {}).beat;
const fast = run(pace, 4, { throttle: 1, boost: true }).beat;
run(pace, 25, {});
const slow = run(pace, 0.9, { throttle: -1 }).beat;
assert.ok(fast > cruise * 1.5 && slow < cruise * 0.75, `beats faster when speeding up, slower when braking (${slow.toFixed(2)} < ${cruise.toFixed(2)} < ${fast.toFixed(2)})`);

// Every dragon has its own pace: the young are slower than the grown and beat faster, but none flutters like a fly.
{
  const { dragons } = await loadJson('../data/dragons.json');
  const speed = Object.fromEntries(dragons.map((d) => [d.id, speedsOf(d.dimensions.wingspan_m, d.flight.swiftness)]));
  const order = (...ids) => ids.reduce((a, b) => (assert.ok(speed[a].cruise < speed[b].cruise, `${a} is slower than ${b}`), b));
  order('stormcloud', 'tyraxes', 'arrax', 'vhagar', 'vermithor', 'caraxes', 'meleys');
  order('vermax', 'syrax', 'tessarion', 'drogon', 'meleys');
  order('arrax', 'moondancer', 'syrax');
  for (const { id, dimensions: { wingspan_m }, flight: { swiftness } } of dragons) {
    const own = createFlight({ wingspan: wingspan_m, swiftness, y: 900 });
    const { cruise, dash } = speed[id];
    assert.ok(Math.abs(run(own, 6, {}).speed - cruise) < cruise * 0.02, `${id} keeps its speed`);
    const hurried = run(own, 12, { throttle: 1, boost: true });
    assert.ok(Math.abs(hurried.speed - dash) < dash * 0.03, `${id} reaches ${dash.toFixed(0)} m/s (${hurried.speed.toFixed(0)})`);
    const source = await readFile(new URL(`../dragons/${id}/model.js`, here), 'utf8');
    const rate = Math.min(Number(source.match(/wingbeatHz: ([\d.]+)/)[1]), wingbeat(wingspan_m));
    const beats = rate * hurried.beat;
    assert.ok(beats < (wingspan_m > 20 ? 1.8 : 3), `${id} beats its wings ${beats.toFixed(1)} times a second at most`);
  }
}

// Braked high up it stops, rears up and hangs there on beating wings until it is sent on; the brake held on brings it down.
for (const wingspan of [5.5, 30, 100, 205]) {
  const hanger = createFlight({ wingspan, y: 600 });
  const { state, cruise } = hanger;
  run(hanger, 3, {});
  let lowest = Infinity;
  for (let i = 0; i < 60 * 12 && state.speed > cruise * 0.15; i++) {
    run(hanger, 1 / 60, { throttle: -1 });
    lowest = Math.min(lowest, state.y);
  }
  assert.ok(lowest > 590, `${wingspan} m: does not drop while it brakes (${lowest.toFixed(0)} m)`);
  run(hanger, 4, {});
  const [x, y, z] = [state.x, state.y, state.z];
  run(hanger, 10, {});
  assert.ok(Math.hypot(state.x - x, state.z - z) < 2 && Math.abs(state.y - y) < 1.5, `${wingspan} m: stays where it is`);
  assert.ok(state.hover > 0.95 && state.pitch > 0.8 && state.power > 0.95 && state.glide < 0.05 && state.beat > 1.05, `${wingspan} m: upright, with strong beats (${state.beat.toFixed(2)})`);
  assert.ok(run(hanger, 3, { climb: 1 }).y > y + cruise * 0.4 && state.hover > 0.9, `${wingspan} m: rises on the spot`);
  run(hanger, 2, { turn: 1 });
  assert.ok(Math.abs(state.yaw) > 0.8 && Math.abs(state.roll) < 0.35, `${wingspan} m: turns on the spot`);
  const high = state.y;
  assert.ok(run(hanger, 3, { climb: -1 }).y < high - cruise * 0.3, `${wingspan} m: sinks when told to`);
  const level = state.y;
  run(hanger, 6, { throttle: 1 });
  assert.ok(state.hover < 0.02 && state.speed > cruise && Math.abs(state.pitch) < 0.1 && state.y > level - 12, `${wingspan} m: flies on without a drop (${(state.y - level).toFixed(0)} m)`);
  for (let i = 0; i < 60 * 70 && !state.landed; i++) run(hanger, 1 / 60, { throttle: -1 });
  assert.ok(state.landed, `${wingspan} m: comes down in the end`);
}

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
// Bare rock is climbed instead: out of the deep sea, up a cliff of 40 m and on over the land.
const cliff = (x, z) => (z < 30 ? -3 : Math.min(40, (z - 30) * 5));
const swimmer = createFlight({ y: -3, landed: true });
let leapt = 0;
for (let i = 0, y = -3; i < 3600; i++) {
  swimmer.update(1 / 60, { throttle: 1 }, cliff, undefined, () => true);
  leapt = Math.max(leapt, Math.abs(swimmer.state.y - y));
  y = swimmer.state.y;
}
assert.ok(swimmer.state.landed && swimmer.state.z > 60 && swimmer.state.y > 39 && leapt < 1, `climbs out of the sea onto an island (z ${swimmer.state.z.toFixed(0)}, y ${swimmer.state.y.toFixed(0)}, at most ${leapt.toFixed(2)} m at once)`);
const stuck = createFlight({ y: -3, landed: true });
assert.ok(run(stuck, 20, { throttle: 1 }, cliff).z <= 31, 'but not up a wall');
// A quay is a wall, but a low one: small and big dragons heave themselves out of the water onto it, and drop back in.
for (const wingspan of [28, 180]) {
  const quay = (x, z) => (z < 30 || z > 110 ? -6 : 3.2);
  const climber = createFlight({ y: -3, landed: true, wingspan });
  let dry = false;
  for (let i = 0; i < 60 * 60 && climber.state.z < 135; i++) {
    climber.update(1 / 60, { throttle: 1 }, quay);
    dry ||= climber.state.landed && climber.state.y > 3;
  }
  assert.ok(dry, `a dragon of ${wingspan} m gets onto a quay`);
  assert.ok(climber.state.landed && climber.state.z > 110 && climber.state.y < 0, `and off it into the water (z ${climber.state.z.toFixed(0)})`);
}
// Coming down slowly over the sea it lands in it and swims, and it can take off again.
const diver = createFlight({ y: 30 });
assert.ok(run(diver, 14, { climb: -1, throttle: -1 }, () => -3).landed && diver.state.y < -2, 'comes down in the sea');
assert.ok(!run(diver, 3, { climb: 1 }, () => -3).landed && diver.state.y > 5, 'and gets up out of it');
// A river (its bed lies below 0) is waded or swum through to the far bank.
const ford = createFlight({ y: 2, landed: true });
const river = (x, z) => Math.max(-3, Math.min(2, Math.abs(z - 50) / 3 - 5)) || -0.01;
let deepest = 0;
for (let i = 0; i < 1800; i++) {
  ford.update(1 / 60, { throttle: 1 }, river);
  deepest = Math.min(deepest, ford.state.y);
}
assert.ok(ford.state.landed && ford.state.z > 65 && deepest < -2 && Math.abs(ford.state.y - 2) < 0.5, `walks through a river (z ${ford.state.z.toFixed(0)}, down to ${deepest.toFixed(1)})`);
// Low over the open sea the feet reach the water, and the dragon stays in the air.
const reaper = createFlight({ y: 30 });
run(reaper, 10, { climb: -1, throttle: 1 }, () => 0);
assert.ok(!reaper.state.landed && reaper.state.skim > 0.9 && reaper.state.y > 0 && reaper.state.y < reaper.stand, 'feet touch the sea');
const edge = createFlight({ y: 200, landed: true });
assert.ok(!run(edge, 6, { throttle: 1 }, (x, z) => (z > 15 ? 10 : 200)).landed, 'glides off an edge');
run(flight, 1.5, { climb: 1 });
assert.ok(!flight.state.landed && flight.state.y > 20, 'takes off');
// Crouch, jump and climb flow into each other for small and for huge dragons: no leap within one picture.
for (const wingspan of [15, 100, 180]) {
  const riser = createFlight({ wingspan, landed: true, y: 20 });
  let [hip, pitch, speed] = [riser.state.hip, 0, 0];
  for (let i = 0; i < 240; i++) {
    riser.update(1 / 60, { climb: 1 }, () => 20);
    const { state } = riser;
    assert.ok(Math.abs(state.hip - hip) < 0.6 && Math.abs(state.pitch - pitch) < 0.05 && Math.abs(state.speed - speed) < 1, `a dragon of ${wingspan} m takes off smoothly (step ${i})`);
    [hip, pitch, speed] = [state.hip, state.pitch, state.speed];
  }
  assert.ok(!riser.state.landed && riser.state.y > 20 + riser.stand + 5, `a dragon of ${wingspan} m gets off the ground`);
}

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

// Mountains: without a key the dragon rises over them, and it never enters the ground or stops as at a wall.
const mountain = (x, z) => 10 + 900 * Math.max(0, 1 - Math.hypot(x, z - 1500) / 1100) ** 1.3 + 14 * Math.sin(x / 40) * Math.sin(z / 55);
for (const wingspan of [40, 100, 200]) {
  for (const input of [{}, { throttle: 1 }, { throttle: 1, boost: true }, { climb: -1, throttle: 1 }]) {
    const pilot = createFlight({ wingspan, y: 220 });
    let [slowest, sharpest] = [Infinity, 0];
    for (let i = 0; i < (60 * 70 * 55) / pilot.cruise && pilot.state.z < 2700; i++) {
      const [y, pitch] = [pilot.state.y, pilot.state.pitch];
      pilot.update(1 / 60, input, mountain);
      const { state } = pilot;
      assert.ok(state.y - pilot.stand > mountain(state.x, state.z) - 1.5, 'stays out of the mountain');
      slowest = Math.min(slowest, state.speed);
      sharpest = Math.max(sharpest, Math.abs(state.y - y), Math.abs(state.pitch - pitch) * 10);
    }
    assert.ok(pilot.state.z >= 2700 && !pilot.state.landed, `flies over a mountain (${wingspan} m, ${JSON.stringify(input)})`);
    assert.ok(slowest > pilot.cruise * 0.31 && sharpest < 3.4, `without a jolt (${slowest.toFixed(1)} m/s, ${sharpest.toFixed(2)})`);
  }
  // Braking towards it means landing on its side.
  const guestOfSlope = createFlight({ wingspan, y: 330, z: 300 });
  for (let i = 0; i < 60 * 40 && !guestOfSlope.state.landed; i++) guestOfSlope.update(1 / 60, { throttle: -1 }, mountain);
  assert.ok(guestOfSlope.state.landed, 'settles on a mountainside');
}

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

// Cinderhold stands on the natural island: no seam, nothing left of its building site, and a hall to walk into.
await world.stream({ x: 12000, z: -11900 });
assert.deepEqual(world.loaded(), ['cinderhold']);
assert.deepEqual(errors, []);
assert.ok(!land.sites.some((s) => s.id === 'cinderhold'), 'a built place is no longer a building site');
const hold = world.regions.find((r) => r.id === 'cinderhold');
assert.equal(hold.covers, false, 'the shared ground goes on under it');
const wildLand = createLand(world.map, world.regions.filter((r) => r !== hold));
for (const [x, z] of [[13300, -11700], [14400, -12100], [12900, -14500]]) assert.ok(Math.abs(land.getHeight(x, z) - wildLand.getHeight(x, z)) < 0.01, 'away from what was built the island is as it was');
for (const { id, pos, kind } of hold.layout.dragon_anchors) {
  const ground = world.floor(pos[0] + 12000, pos[2] - 11900, pos[1] + 5);
  assert.ok(kind === 'flight' ? pos[1] > ground + 60 : id === 'crown' || Math.abs(pos[1] - ground) < 1.5, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
}
const [vault, yard] = ['vault', 'court'].map((id) => hold.layout[id].center.map((v, i) => v + [12000, -11900][i]));
assert.ok(world.ceiling(...vault, 90) > hold.layout.yard + 20 && world.ceiling(...yard, 90) === Infinity, 'roof over the vault, sky over the court');
const heading = Math.atan2(vault[0] - yard[0], vault[1] - yard[1]);
const keeper = createFlight({ wingspan: 60, stand: 6, x: yard[0], y: world.floor(...yard, 90), z: yard[1], yaw: heading, landed: true });
const walls = (x, z, y) => (world.ceiling(x, z, y) === Infinity && Math.hypot(x - vault[0], z - vault[1]) < 50 ? 140 : world.floor(x, z, y));
for (let i = 0; i < 75 * 60; i++) keeper.update(1 / 60, { throttle: Math.hypot(keeper.state.x - vault[0], keeper.state.z - vault[1]) > 8 ? 1 : 0 }, walls, world.ceiling);
assert.ok(keeper.state.landed && Math.hypot(keeper.state.x - vault[0], keeper.state.z - vault[1]) < 15 && Math.abs(keeper.state.y - hold.layout.yard) < 0.5, 'walks from the court into the vault');
{
  // The stair falls all the way down to the beach, and lava runs out of the crater without ever climbing.
  const { stair } = hold.layout;
  for (const [x, z, y] of stair) assert.ok(Math.abs(hold.terrain.getHeight(x, z) - y) < 1, `the stair lies on its ridge at ${x}, ${z}`);
  for (let i = 1; i < stair.length; i++) assert.ok(stair[i][2] < stair[i - 1][2], 'the stair leads down');
  for (const { line } of hold.terrain.stream.strands) for (let i = 1; i < line.length; i++) assert.ok(line[i][3] <= line[i - 1][3] + 0.01, 'lava flows down');
  const { crater, level } = hold.layout.lava;
  assert.ok(hold.terrain.getHeight(crater[0] - 40, crater[1]) < level && hold.terrain.getHeight(crater[0] - 200, crater[1]) > level + 60, 'a lake of fire within high walls');
}

// Riverrun: a castle with water on all three sides, a level yard and a way in over the bridge.
{
  const [ox, oz] = [-18850, -24800];
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['riverrun']);
  assert.deepEqual(errors, []);
  assert.ok(!land.sites.some((s) => s.id === 'riverrun'), 'a built place is no longer a building site');
  const { layout, terrain } = world.regions.find((r) => r.id === 'riverrun');
  const { castle, dragon_anchors } = layout;
  for (const { id, pos, kind } of dragon_anchors) {
    const ground = world.floor(pos[0] + ox, pos[2] + oz, pos[1] + 5);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : id === 'keep_roof' ? pos[1] > castle.yard + 40 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  const [a, b, c] = castle.corners;
  const middle = [0, 1].map((i) => (a[i] + b[i] + c[i]) / 3);
  for (const [p, q] of [[a, b], [b, c], [c, a]]) {
    // Walk straight out through the middle of a wall: one must get wet.
    const at = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const l = Math.hypot(at[0] - middle[0], at[1] - middle[1]);
    let low = Infinity;
    for (let d = 5; d < 90; d += 2) low = Math.min(low, terrain.getHeight(at[0] + ((at[0] - middle[0]) / l) * d, at[1] + ((at[1] - middle[1]) / l) * d));
    assert.ok(low < -1, `water before the wall (${low.toFixed(1)})`);
  }
  assert.ok(Math.abs(terrain.getHeight(...middle) - castle.yard) < 0.5, 'the yard is level');
}

// Winterfell: made by the shared builder on the natural land. Its moat is dug, its yard is level and open, a dragon
// lands there, walks about and is held by the walls.
{
  const [ox, oz] = [-14300, -66100];
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['winterfell']);
  assert.deepEqual(errors, []);
  assert.ok(!land.sites.some((s) => s.id === 'winterfell'), 'a built place is no longer a building site');
  const { layout, terrain } = world.regions.find((r) => r.id === 'winterfell');
  const { castle, dragon_anchors } = layout;
  for (const { id, pos, kind } of dragon_anchors) {
    const ground = world.floor(pos[0] + ox, pos[2] + oz, pos[1] + 5);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : id === 'first_keep' || Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  for (const [x, z] of castle.moat) assert.ok(terrain.getHeight(x, z) < castle.ice - 1, 'the moat is deeper than its ice');
  for (const { at, outer } of castle.gates) for (const t of [0, 0.5, 1]) assert.ok(Math.abs(terrain.getHeight(at[0] + (outer[0] - at[0]) * t, at[1] + (outer[1] - at[1]) * t) - castle.top) < 0.5, 'a level way over the moat');
  const wild = createLand(world.map, world.regions.filter((r) => r.id !== 'winterfell'));
  for (const [x, z] of [[3200, 0], [-3000, 900], [0, -3300]]) assert.ok(Math.abs(land.getHeight(ox + x, oz + z) - wild.getHeight(ox + x, oz + z)) < 0.01, 'away from the castle the land is as it was');
  const lander = createFlight({ wingspan: 60, stand: 6, x: ox + 20, y: castle.top + 30, z: oz + 95, yaw: Math.PI });
  lander.state.speed = 8;
  for (let i = 0; i < 40 * 60 && !lander.state.landed; i++) lander.update(1 / 60, { throttle: -1, climb: -1 }, world.floor, world.ceiling);
  assert.ok(lander.state.landed, 'lands in the yard');
  const stroll = (size, seconds) => {
    const guest = createFlight({ wingspan: size, x: ox, y: castle.top, z: oz + 140, yaw: 0, landed: true });
    for (let i = 0; i < seconds * 60; i++) guest.update(1 / 60, { throttle: 1 }, world.floor, world.ceiling);
    return guest.state;
  };
  assert.ok(stroll(60, 45).z > oz + 222 && stroll(60, 45).landed, 'walks out through both gates');
  // A wall holds a dragon at a run too, although its edge is a slope in the height map.
  const runner = createFlight({ wingspan: 60, x: 0, y: 50, z: 0, yaw: 0, landed: true });
  for (let i = 0; i < 20 * 60; i++) runner.update(1 / 60, { throttle: 1, boost: true }, (x, z) => 50 + 15 * Math.min(1, Math.max(0, z - 30)), () => Infinity);
  assert.ok(runner.state.y === 50 && runner.state.z < 31, 'does not run up a wall');
}

// The Eyrie: anchors stand on the ground, the pinnacle rises over its basin, the stair and the road can be walked.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'eyrie');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['eyrie']);
  assert.deepEqual(errors, []);
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  const { castle, way, mountain, tarn, keep_below: below } = layout;
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  for (const [x, z] of castle.towers.map((t) => t.at)) assert.ok(at(castle.center[0] + x * 0.9, castle.center[1] + z * 0.9) > castle.top - 6, 'towers stand on the rock');
  assert.ok(castle.top - at(...tarn.at) > 480, 'the falls are high');
  for (const { at: place, level } of Object.values(way)) assert.ok(Math.abs(at(...place) - level) < 0.5, 'waycastles stand level');
  for (const { line } of mountain.ridges) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let d = 0; d < long; d += 2) assert.ok(at(p[0] + ((q[0] - p[0]) * d) / long, p[1] + ((q[1] - p[1]) * d) / long) > p[2] + ((q[2] - p[2]) * d) / long - 7, 'the ridge carries the stair');
  }
  for (const [x, z] of below.moat) assert.ok(at(x, z) < below.water - 1, 'the moat is deeper than its water');
  const road = layout.streets.filter((s) => s.kind === 'main').flatMap((s) => s.line);
  for (let i = 1; i < road.length; i++) {
    const long = Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]);
    if (long > 1) assert.ok(Math.abs(at(...road[i]) - at(...road[i - 1])) / long < 0.3, 'the road is not too steep');
  }
}

// Oldtown: the white tower stands on an island ships can sail round, every bridge meets both banks, the port is deep,
// the squares are level and no house stands in the street or in another house.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'oldtown');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['oldtown']);
  assert.deepEqual(errors, []);
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  const { isle, citadel, bridge, harbour, walls, sept } = layout;
  const total = isle.top + isle.fort.high + isle.tiers.reduce((sum, t) => sum + t.high, 0) + isle.beacon;
  assert.ok(total > 225 && total < 250, `the tower is ${total} m high`);
  for (let i = 1; i < isle.tiers.length; i++) assert.ok(isle.tiers[i - 1].r - isle.tiers[i].r > 3, 'it rises in steps');
  for (let d = 0; d < 360; d += 5) {
    const [s, c] = [Math.sin((d * Math.PI) / 180), Math.cos((d * Math.PI) / 180)];
    assert.ok(Math.abs(at(isle.at[0] + s * 58, isle.at[1] + c * 58) - isle.top) < 1, `the fortress stands level at ${d} degrees`);
    assert.ok(at(isle.at[0] + s * 126, isle.at[1] + c * 126) < -2, `there is water round it at ${d} degrees`);
  }
  for (const { from, to } of [...isle.bridges, citadel.bridge, citadel.drawbridge, citadel.plank, bridge]) {
    for (const [x, z, h] of [from, to]) assert.ok(Math.abs(at(x, z) - h) < 2, `a bridge meets its bank at ${x}, ${z} (${at(x, z).toFixed(1)} for ${h})`);
    assert.ok(at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2) < -1.5, 'and there is water below it');
  }
  for (let i = 1; i < harbour.quay.length; i++) {
    const [p, q] = [harbour.quay[i - 1], harbour.quay[i]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let d = 10; d < long - 10; d += 10) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * d) / long, p[1] + ((q[1] - p[1]) * d) / long];
      assert.ok(Math.abs(at(x, z) - harbour.deck) < 0.6, 'the quay is level');
      assert.ok(at(x + ((q[1] - p[1]) / long) * 34, z - ((q[0] - p[0]) / long) * 34) < -5, `ships can lie at the quay at ${x.toFixed(0)}, ${z.toFixed(0)}`);
    }
  }
  for (const { gates } of walls.lines) for (const { at: [x, z], facing_deg: f } of gates) {
    const a = (f * Math.PI) / 180;
    assert.ok(Math.abs(at(x + Math.sin(a) * 12, z + Math.cos(a) * 12) - at(x - Math.sin(a) * 12, z - Math.cos(a) * 12)) < 3, `the way through the gate at ${x}, ${z} is not steep`);
  }
  for (const [x, z] of [[0, 60], [50, 30], [-50, 30], [0, -55]]) assert.ok(Math.abs(at(sept.at[0] + x, sept.at[1] + z) - sept.top) < 0.5, 'the square of the sept is level');
}

// Sunspear: three walls with three gates in one line and a straight way through them, a palace on a level headland,
// a port ships can reach, garden terraces above the beach, and no lane inside a wall.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'sunspear');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['sunspear']);
  assert.deepEqual(errors, []);
  assert.doesNotThrow(() => structuredClone(layout), 'the layout can be sent to a worker');
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  const { walls, palace, harbour, gardens, streets } = layout;
  assert.deepEqual(walls.map((w) => w.gate[1]), [0, 0, 0], 'the three gates stand in one line');
  assert.equal(palace.gate.at[1], 0, 'and so does the gate of the palace');
  for (let x = -110; x < palace.gate.at[0] + 20; x += 4) for (const z of [-5, 0, 5]) assert.ok(Math.abs(at(x + 4, z) - at(x, z)) / 4 < 0.24, `the way through the gates is not steep at ${x} (${at(x, z).toFixed(1)})`);
  for (let d = 0; d < 360; d += 5) {
    const [s, c] = [Math.sin((d * Math.PI) / 180), Math.cos((d * Math.PI) / 180)];
    assert.ok(Math.abs(at(palace.center[0] + s * palace.size[0], palace.center[1] + c * palace.size[1]) - palace.top) < 1, `the palace wall stands level at ${d} degrees`);
  }
  for (const { name, line } of walls) for (const [x, z] of line) {
    const r = Math.hypot((x - palace.center[0]) / palace.size[0], (z - palace.center[1]) / palace.size[1]);
    assert.ok(r > 1.12, `the ${name} wall keeps clear of the palace`);
  }
  for (const { line } of walls) for (const end of [line[0], line.at(-1)]) assert.ok(at(...end) < 4, 'every wall runs down to the shore');
  for (let i = 1; i < harbour.quay.length; i++) {
    const [p, q] = [harbour.quay[i - 1], harbour.quay[i]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let d = 10; d < long - 10; d += 10) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * d) / long, p[1] + ((q[1] - p[1]) * d) / long];
      assert.ok(Math.abs(at(x, z) - harbour.deck) < 0.6, 'the quay is level');
      assert.ok(at(x + ((q[1] - p[1]) / long) * 34, z - ((q[0] - p[0]) / long) * 34) < -5, `ships can lie at the quay at ${x.toFixed(0)}, ${z.toFixed(0)}`);
    }
  }
  for (const u of [-80, 0, 80]) for (const v of [-70, 0, 70]) assert.ok(Math.abs(at(gardens.at[0] + u, gardens.at[1] + v) - gardens.top) < 0.5, 'the garden terrace is level');
  assert.ok(streets.length > 6);
}

// Pyke: the gate, the bridge and the keeps on their pillars fit the ground the sea has left.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'pyke');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['pyke']);
  assert.deepEqual(errors, []);
  assert.doesNotThrow(() => structuredClone(layout), 'the layout can be sent to a worker');
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  const { castle, harbour, shore } = layout;
  for (const [name, { at: [x, z], radius, top }] of Object.entries(castle.stacks)) {
    for (let d = 0; d < 360; d += 15) {
      const [s, c] = [Math.sin((d * Math.PI) / 180), Math.cos((d * Math.PI) / 180)];
      assert.ok(Math.abs(at(x + s * radius * 0.7, z + c * radius * 0.7) - top) < 1.5, `the ${name} pillar is level at ${d} degrees`);
    }
    // Every pillar stands alone: walking away from it one always comes to the sea.
    const wet = Array.from({ length: 72 }, (_, k) => at(x + Math.sin(k * 0.0873) * (radius + 22), z + Math.cos(k * 0.0873) * (radius + 22)) < 0).filter(Boolean).length;
    assert.ok(wet > 50, `the sea lies round the ${name} pillar (${wet} of 72)`);
  }
  const { from, to } = castle.bridge;
  assert.ok(Math.abs(at(from[0], from[1]) - from[2]) < 1 && Math.abs(at(to[0], to[1]) - to[2]) < 1.5, 'the great bridge rests on rock at both ends');
  assert.ok(at((from[0] + to[0]) / 2, 1) < 0, 'and there is water under it');
  for (let x = 60; x < from[0]; x += 4) assert.ok(Math.abs(at(x + 4, 0) - at(x, 0)) < 1, `the way through the gate is not steep at ${x}`);
  // Nobody walks round the wall: with the gate shut there is no way from the moor into the ward.
  const step = 4;
  const beside = (x, z) => castle.wall.slice(1).some(([bx, bz], i) => {
    const [ax, az] = castle.wall[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 7;
  });
  const seen = new Set(['60,0']);
  for (const spot of seen) {
    const [x, z] = spot.split(',').map(Number);
    for (const [u, v] of [[x + step, z], [x - step, z], [x, z + step], [x, z - step]]) {
      if (u < 40 || u > 340 || Math.abs(v) > 240 || seen.has(`${u},${v}`) || beside(u, v)) continue;
      if (at(u, v) > 1 && Math.abs(at(u, v) - at(x, z)) < step * 1.4) seen.add(`${u},${v}`);
    }
  }
  assert.ok(seen.size > 500 && !seen.has('260,0'), 'the wall closes the headland from cliff to cliff');
  for (const [x, z] of harbour.quay) assert.ok(Math.abs(at(x, z) - harbour.deck) < 0.6, 'the quay is level');
  for (const [x, z] of shore) assert.ok(at(x, z) > -0.5 && at(x, z) < 6, `ships can be drawn up at ${x}, ${z} (${at(x, z).toFixed(1)})`);
}

// The camera stays out of walls, above the land and above the waves.
{
  // A house 10 m wide and 12 m high stands on flat land at 5 m; west of x = -50 lies the sea.
  const ground = (x) => (x < -50 ? -9 : 5);
  const floor = (x, z) => (Math.abs(x) < 5 && Math.abs(z) < 5 ? 17 : Math.max(0, ground(x)));
  const sight = createSight({ ground, floor });
  const point = (x, y, z) => ({ x, y, z, set(a, b, c) { Object.assign(this, { x: a, y: b, z: c }); }, distanceTo: (o) => Math.hypot(o.x - x, o.y - y, o.z - z) });
  assert.ok(Math.abs(sight.free({ x: 20, y: 9, z: 0 }, { x: -1, y: 0, z: 0 }, 40) * 40 - 15) < 0.2, 'the way to the camera ends at the wall');
  assert.equal(sight.free({ x: 20, y: 9, z: 0 }, { x: 1, y: 0, z: 0 }, 40), 1);
  const go = (from, to) => (sight.keepOut(point(...from), to = point(...to)), to);
  assert.ok(go([20, 9, 0], [-20, 9, 0]).x >= 5, 'a free camera does not fly through a house');
  assert.ok(go([20, 9, 0], [20, -30, 0]).y > 6, 'nor under the ground');
  assert.ok(go([-80, 9, 0], [-90, -30, 0]).y >= 3, 'nor under the sea');
  assert.ok(go([20, 9, 0], [3, 9, 12]).z > 11, 'but along a wall');
  assert.ok(sight.room({ x: 6, y: 9, z: 0 }) < 2 && sight.room({ x: 40, y: 9, z: 0 }) === 12);
}
// White Harbor: the city stands behind closed walls, the stair climbs evenly, ships find deep water behind the sea wall.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'whiteharbor');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['whiteharbor']);
  assert.deepEqual(errors, []);
  assert.doesNotThrow(() => structuredClone(layout), 'the layout can be sent to a worker');
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  const { frame, castle, den, walls, harbour, stair, sept, fishfoot, seal_rock: rock } = layout;
  const turn = (-frame.turn_deg * Math.PI) / 180;
  const place = (u, n) => [frame.at[0] + u * Math.cos(turn) + n * Math.sin(turn), frame.at[1] + u * Math.sin(turn) - n * Math.cos(turn)];
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  for (const { name, at: [x, z] } of walls.lines.flatMap((w) => w.gates)) for (const [u, v] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) assert.ok(Math.abs(at(x + u, z + v) - at(x, z)) < 2, `the ${name} stands on even ground`);
  for (const [x, z, h] of stair.line) assert.ok(Math.abs(at(x, z) - h) < 1.6, `the stair lies at ${h} (${at(x, z).toFixed(1)})`);
  for (let n = 80; n < 510; n += 4) {
    const rise = at(...place(-110, n + 4)) - at(...place(-110, n));
    assert.ok(rise > -0.1 && rise < 1.4, `the stair climbs at ${n} (${rise.toFixed(2)})`);
  }
  for (const [name, { at: [x, z], top, radius }] of Object.entries({ castle, sept, fishfoot: { ...fishfoot, radius: 24 }, rock: { ...rock, radius: 26 } })) for (let d = 0; d < 360; d += 20) {
    const h = at(x + Math.sin((d * Math.PI) / 180) * radius, z + Math.cos((d * Math.PI) / 180) * radius);
    assert.ok(Math.abs(h - top) < 1.2, `${name} is level at ${d} degrees (${h.toFixed(1)})`);
  }
  // With the gates shut nobody walks from the fields into the city.
  const step = 4;
  const lines = walls.lines.map((w) => w.line);
  const shut = (x, z) => Math.hypot(x - castle.at[0], z - castle.at[1]) < castle.radius + 2 || Math.hypot(x - den.at[0], z - den.at[1]) < den.radius + 1 || lines.some((line) => line.slice(1).some(([bx, bz], i) => {
    const [ax, az] = line[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 4.5;
  }));
  const key = (u, n) => `${u},${n}`;
  const seen = new Set([key(0, 200)]);
  for (const spot of seen) {
    const [u, n] = spot.split(',').map(Number);
    for (const next of [[u + step, n], [u - step, n], [u, n + step], [u, n - step]]) if (!seen.has(key(...next)) && !shut(...place(...next)) && Math.abs(next[0]) < 420 && Math.abs(next[1] - 340) < 400) seen.add(key(...next));
  }
  assert.ok(seen.size > 8000 && !seen.has(key(400, 300)) && !seen.has(key(0, 720)) && !seen.has(key(0, 0)), `the walls are closed (${seen.size})`);
  for (const [x, z] of harbour.quay) assert.ok(Math.abs(at(x, z) - harbour.deck) < 0.6, 'the quay is level');
  for (let u = -110; u < 240; u += 20) for (const n of [-34, -90]) assert.ok(at(...place(u, n)) < -4, `ships can lie at the quay at ${u}, ${n}`);
  const [p, q] = harbour.moles.map((m) => m.line.at(-1));
  assert.ok(at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) < -5 && Math.hypot(p[0] - q[0], p[1] - q[1]) > 80, 'a ship can sail in between the towers');
}
// Casterly Rock and Lannisport: neighbours that load together. The Rock is as high as told, its caves are open and
// lead on, dragons fly into them; the city stands on even ground behind closed walls.
{
  const [rock, city] = ['casterlyrock', 'lannisport'].map((id) => world.regions.find((r) => r.id === id));
  await world.stream({ x: rock.origin[0], z: rock.origin[1] });
  assert.deepEqual(world.loaded().sort(), ['casterlyrock', 'lannisport']);
  assert.deepEqual(errors, []);
  assert.equal(city.origin[1] - rock.origin[1], rock.half_size[1] + city.half_size[1], 'the two share a border');
  const height = ({ origin: [ox, oz] }) => (x, z) => land.getHeight(ox + x, oz + z);
  for (const region of [rock, city]) {
    assert.doesNotThrow(() => structuredClone(region.layout), 'the layout can be sent to a worker');
    for (const { id, pos, kind } of region.layout.dragon_anchors) {
      const ground = height(region)(pos[0], pos[2]);
      assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
    }
  }
  {
    const at = height(rock);
    const { caves, ledges, roads, rock: { spine }, yard } = rock.layout;
    const crest = Math.max(...spine.map(([x, z]) => at(x, z)));
    assert.ok(crest > 270 && crest < 330, `the head stands ${crest.toFixed(0)} m high`);
    for (const [name, { at: [x, z], size, radius, top }] of Object.entries(ledges)) for (let d = 0; d < 360; d += 30) {
      const [s, c] = [Math.sin((d * Math.PI) / 180), Math.cos((d * Math.PI) / 180)];
      const k = radius ? radius - 4 : Math.min(size[0] / 2 / Math.max(1e-6, Math.abs(s)), size[1] / 2 / Math.max(1e-6, Math.abs(c))) - 4;
      const h = at(x + s * k, z + c * k);
      if (roads.flat().some(([rx, rz]) => Math.hypot(x + s * k - rx, z + c * k - rz) < 16)) continue; // a road comes in
      if (name !== 'gallery' && name !== 'terrace' && name !== 'garden') assert.ok(Math.abs(h - top) < 1.5, `${name} is level at ${d} degrees (${h.toFixed(1)}, not ${top})`);
    }
    assert.ok(Math.abs(at(-60, 600) - yard.top) < 0.5);
    for (const line of roads) for (const [x, z, h] of line.slice(1, -1)) assert.ok(Math.abs(at(x, z) - h) < 2, `the road lies at ${h} at ${x}, ${z} (${at(x, z).toFixed(1)})`);
    const [ox, oz] = rock.origin;
    for (const cave of caves) {
      const space = caveSpace(cave);
      const [mx, mz] = space.place(0, cave.deep * 0.6);
      const inside = world.ceiling(ox + mx, oz + mz, cave.floor + 22);
      assert.ok(inside > cave.floor + 30 && inside < cave.floor + 90, `${cave.name} has a vault (${inside})`);
      assert.ok(world.floor(ox + mx, oz + mz, cave.floor + 22) < cave.floor + 16, `${cave.name} has a floor below the mountain`);
      assert.ok(at(mx, mz) > cave.floor + cave.high, `${cave.name} lies under rock (${at(mx, mz).toFixed(0)})`);
      const [fx, fz] = space.place(0, -30);
      assert.ok(at(fx, fz) < cave.floor + 1, `nothing blocks the way into ${cave.name} (${at(fx, fz).toFixed(1)})`);
      // Flying straight at the mouth a dragon goes in instead of climbing the wall.
      const flight = createFlight({ wingspan: 50, height: 9 });
      const [sx, sz] = space.place(0, -190);
      Object.assign(flight.state, { x: ox + sx, y: cave.floor + 17, z: oz + sz, yaw: space.a + Math.PI, speed: 45, landed: false });
      let found = false;
      for (let i = 0; i < 60 * 7 && !found; i++) {
        flight.update(1 / 60, {}, (x, z, y) => world.floor(x, z, y), (x, z, y) => world.ceiling(x, z, y));
        const { v } = space.find(flight.state.x - ox, flight.state.z - oz);
        found = v > 25 && world.ceiling(flight.state.x, flight.state.z, flight.state.y) < Infinity;
      }
      assert.ok(found, `a dragon flies into ${cave.name}`);
    }
  }
  const at = height(city);
  const { frame, palace, sept, squares, walls, harbour } = city.layout;
  const place = (u, n) => [frame.at[0] + n, frame.at[1] + u];
  for (const { name, at: [x, z] } of walls.lines.flatMap((w) => w.gates)) for (const [u, v] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) assert.ok(Math.abs(at(x + u, z + v) - at(x, z)) < 2, `the ${name} stands on even ground`);
  for (const [name, { at: [x, z], top, radius = 22 }] of Object.entries({ palace: { ...palace, radius: 60 }, sept, ...squares })) for (let d = 0; d < 360; d += 20) {
    if (name === 'palace' && Math.abs(d - 270) < 25) continue; // the stair cuts in
    const h = at(x + Math.sin((d * Math.PI) / 180) * (radius - 2), z + Math.cos((d * Math.PI) / 180) * (radius - 2));
    assert.ok(Math.abs(h - top) < 1.2, `${name} is level at ${d} degrees (${h.toFixed(1)}, not ${top})`);
  }
  // With the gates shut nobody walks from the fields into the city.
  const lines = walls.lines.map((w) => w.line);
  const shut = (x, z) => lines.some((line) => line.slice(1).some(([bx, bz], i) => {
    const [ax, az] = line[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 4.5;
  }));
  const seen = new Set(['0,200']);
  for (const spot of seen) {
    const [u, n] = spot.split(',').map(Number);
    assert.ok(Math.abs(u) < 600 && n > -100 && n < 900, 'the walls of Lannisport have a gap');
    for (const [du, dn] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (!shut(...place(u + du, n + dn))) seen.add(`${u + du},${n + dn}`);
  }
  assert.ok(seen.size > 20000);
  for (let u = -240; u <= 280; u += 40) assert.ok(at(...place(u, -60)) < -5, `ships float before the quay at ${u}`);
  assert.ok(at(...place(45, -400)) < -8, 'the way into the harbour is deep');
  assert.ok(harbour.moles[0].light > 40);
}

// Highgarden: three terraces, ramps that lead through three gates, a maze one can get through, a bridge over deep water.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'highgarden');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['highgarden']);
  assert.deepEqual(errors, []);
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  const { castle, bridge, fields, mills } = layout;
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  const { ringsOf } = await loadModule('regions/highgarden/parts.js');
  const { place } = ringsOf(layout);
  for (const { radius, top } of [castle.outer, castle.middle, castle.inner]) for (let d = 0; d < 360; d += 5) assert.ok(Math.abs(at(...place(d, radius)) - top) < 1.5, `the wall on ${top} m stands level at ${d} degrees`);
  for (const line of castle.ramps) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    assert.ok(Math.abs(q[2] - p[2]) / Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.17, 'no ramp is steep');
    assert.ok(Math.abs(at(q[0], q[1]) - q[2]) < 1.2, `the ramp lies at ${q[2]} m`);
  }
  const { mazeOf } = await loadModule('regions/highgarden/gardens.js');
  const maze = mazeOf(10, 90, { r0: 4, r1: 5, c0: 42, c1: 47 });
  assert.ok(maze.path.length > 60 && maze.inRoom(...maze.path.at(-1)), `a way of ${maze.path.length} rooms leads to the heart of the maze`);
  for (let i = 1; i < maze.path.length; i++) {
    const [[r, c], [r1, c1]] = [maze.path[i - 1], maze.path[i]];
    assert.ok(maze.open(r, c, r1 - r, c1 - c), 'and never through a hedge');
  }
  const { from, to } = bridge;
  const along = (t) => at(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
  assert.ok(Math.abs(along(0) - from[2]) < 2 && Math.abs(along(1) - to[2]) < 2, `the bridge meets both banks (${along(0).toFixed(1)}, ${along(1).toFixed(1)})`);
  assert.ok(along(0.35) < -4 && along(0.6) < -4, 'the river is deep below it');
  for (const { at: [x, z] } of fields) assert.ok(at(x, z) > 20, 'the fields are dry');
  for (const [x, z] of mills) assert.ok(at(x, z) > 40, 'the mills stand high');
}

// Driftmark: the tide cuts the castle's rock off, a causeway and a ramp lead up to it, ships find deep water.
{
  const { origin: [ox, oz], layout } = world.regions.find((r) => r.id === 'driftmark');
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['driftmark']);
  assert.deepEqual(errors, []);
  const at = (x, z) => land.getHeight(ox + x, oz + z);
  const { castle, causeway, mountain, harbour, shipyard } = layout;
  for (const { id, pos, kind } of layout.dragon_anchors) {
    const ground = at(pos[0], pos[2]);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  for (const [x, z] of [...castle.wall, ...castle.towers.map((t) => t.at)]) assert.ok(at(castle.center[0] + x * 0.95, castle.center[1] + z * 0.95) > castle.top - 3, 'walls stand on the rock');
  const steps = (line, by, look) => {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
      for (let d = 0; d < long; d += by) look(p[0] + ux * d, p[1] + uz * d, ux, uz);
    }
  };
  let wet = 0;
  steps(causeway, 5, (x, z, ux, uz) => {
    assert.ok(at(x, z) > 1.8, `the causeway is dry at ${x.toFixed(0)}, ${z.toFixed(0)}`);
    if (at(x - uz * 24, z + ux * 24) < -0.5 && at(x + uz * 24, z - ux * 24) < -0.5) wet++;
  });
  assert.ok(wet > 15, `the sea lies on both sides of it (${wet * 5} m)`);
  let last = null;
  steps(mountain.ridges[0].line, 4, (x, z) => {
    const h = at(x, z);
    assert.ok(last === null || Math.abs(h - last) < 1.5, 'the ramp is even');
    last = h;
  });
  steps(harbour.quay, 10, (x, z, ux, uz) => {
    assert.ok(Math.abs(at(x, z) - harbour.deck) < 0.6, 'the quay is level');
  });
  steps(harbour.quay.slice(1, -1), 10, (x, z, ux, uz) => assert.ok(at(x + uz * 34, z - ux * 34) < -4, 'ships can lie at the quay'));
  assert.ok(at(...shipyard.dock.at) < -4, 'the dock is flooded');
}

// Harrenhal: a dragon walks from the yard out of the gate and into the hall; the piers reach deep water. (Walls and towers
// are solid only where the page draws them from above, so they are not checked here.)
{
  const [ox, oz] = world.regions.find((r) => r.id === 'harrenhal').origin;
  await world.stream({ x: ox, z: oz });
  assert.deepEqual(world.loaded(), ['harrenhal']);
  assert.deepEqual(errors, []);
  const { castle, dragon_anchors, town } = world.regions.find((r) => r.id === 'harrenhal').layout;
  for (const { id, pos, kind } of dragon_anchors) {
    const ground = world.floor(pos[0] + ox, pos[2] + oz, pos[1] + 5);
    assert.ok(kind === 'flight' ? pos[1] > ground + 60 : Math.abs(pos[1] - ground) < 1, `${id} is at the right height (${pos[1]}, ground ${ground.toFixed(1)})`);
  }
  for (const { from, heading_deg, length } of town.piers) {
    const a = (heading_deg * Math.PI) / 180;
    assert.ok(land.getHeight(ox + from[0] + Math.sin(a) * length, oz + from[1] + Math.cos(a) * length) < -2, 'the piers end in deep water');
  }
  const walk = (x, z, yaw, seconds) => {
    const guest = createFlight({ wingspan: 60, x: ox + x, y: castle.top, z: oz + z, yaw, landed: true });
    for (let i = 0; i < seconds * 60; i++) guest.update(1 / 60, { throttle: 1 }, world.floor, world.ceiling);
    return guest.state;
  };
  assert.ok(walk(castle.gate[0], 150, 0, 45).z > oz + castle.gate[1] + 24, 'walks out through the gate');
  const hall = walk(castle.hall.at[0] - 75 + 4 * 9.375, 60, Math.PI, 14);
  assert.ok(hall.z < oz + 22 && hall.z > oz - 20 && Math.abs(hall.y - castle.top) < 1.5, `walks into the hall (${(hall.z - oz).toFixed(1)}, ${hall.y.toFixed(1)})`);
}

// What gives way under whom: a common house of King's Landing, and its wall as measured in the world.
{
  const { dragons } = await loadJson('../data/dragons.json');
  const tons = Object.fromEntries(dragons.map((d) => [d.id, d.dimensions.estimated_weight_tons]));
  const [house, cityWall] = [strength(10, 11), strength(13.8, 20)];
  assert.ok(tons.syrax < strength(3, 4) && tons.caraxes < house && house < tons.silverwing, `a house bears ${house.toFixed(0)} t`);
  assert.ok(tons.vermithor < cityWall && cityWall < tons.vhagar, `the city wall bears ${cityWall.toFixed(0)} t`);
}

// A light dragon walks through a gate, head first and tail last, although the arch above it is one solid block; beside
// the way through it stays outside.
{
  const arch = new THREE.InstancedMesh(new THREE.BoxGeometry(15, 21, 9).translate(0, 10.5, 0), new THREE.MeshBasicMaterial(), 1);
  arch.setMatrixAt(0, new THREE.Matrix4());
  arch.userData.parts = true;
  const root = new THREE.Group().add(arch);
  const region = { id: 'gate', origin: [0, 0], half_size: [200, 200], root, terrain: { getHeight: () => 0 }, surface: () => 0, modules_: [{}] };
  const way = (x, z) => Math.abs(x) < 4.7 && Math.abs(z) < 5.9;
  const ruins = createRuins(THREE, new THREE.Scene(), { effects: {}, world: { regions: [region], ground: () => 0, floor: () => 0, ceiling: (x, z) => (way(x, z) ? 12.6 : Infinity) } });
  const through = (x) => {
    const state = { x, y: 0, z: -30, yaw: 0, speed: 8, landed: true, hip: 5 };
    for (let i = 0; i < 60 * 12; i++) {
      state.speed = Math.min(8, state.speed + 4 / 60);
      state.z += state.speed / 60;
      ruins.update(1 / 60, state, { stand: 5.7, wingspan: 40, weight: 20 });
    }
    return state.z;
  };
  assert.ok(through(0) > 40, 'a light dragon walks through the gate');
  assert.ok(through(-7) < 0, 'and not through the wall beside it');
}

// The Wall: closed from sea to sea, high everywhere, with one way through, and a dragon flies over it.
{
  const layout = await loadJson('./regions/castleblack/layout.json');
  const entry = (await loadJson('./world.json')).regions.find((r) => r.id === 'castleblack');
  const { createTerrainMath } = await import('./builder/ground.js');
  const [ox, oz] = entry.origin;
  const land = createLand(await loadJson('./map.json'), [{ ...entry, terrain: createTerrainMath(layout) }]);
  const { wall } = land;
  for (let x = wall.from; x <= wall.to; x += 50) {
    const z = wall.centre(x);
    const ground = Math.max(0, land.getHeight(x, z));
    assert.ok(wall.crown(x) - ground > 140, `the Wall is only ${(wall.crown(x) - ground).toFixed(0)} m high at ${x}`);
    assert.ok(Math.abs(wall.crown(x + 50) - wall.crown(x)) < 25, `one can walk along the top at ${x}`);
    assert.ok(wall.top(x, z) === wall.crown(x) && wall.top(x, z + 60) < ground, `a wall and not a hill at ${x}`);
  }
  for (const x of [wall.from, wall.to]) for (const side of [-60, 60]) assert.ok(land.getHeight(x, wall.centre(x) + side) < -1, 'it ends in the sea');
  assert.equal(wall.centre(ox), oz + layout.wall.z);
  assert.equal(wall.crown(ox), layout.wall.top);
  for (let x = -300; x <= 300; x += 20) assert.ok(Math.abs(wall.centre(ox + x) - oz - layout.wall.z) < 0.5 && Math.abs(wall.crown(ox + x) - layout.wall.top) < 0.5, 'straight and level above the castle');
  for (const side of [-28, -10, 0, 10, 28]) assert.ok(Math.abs(land.getHeight(ox, oz + layout.wall.z + side) - layout.wall.foot) < 0.6, 'the ground of the tunnel is level');
  assert.equal(wall.gates[0].at, ox);
  let trees = 0;
  let cut = 0;
  for (let k = 0; k < 4; k++) {
    trees += land.trees(-7200 + k * 240, -88800, 240).length;
    cut += land.trees(-7200 + k * 240, -87400, 240).length;
  }
  assert.ok(trees > cut * 6, `forest beyond (${trees}) and cut down near the Wall (${cut})`);

  for (const [stand, wingspan] of [[5.7, 40], [14, 200]]) {
    const flight = createFlight({ wingspan, stand, x: -6000, y: 170, z: -86200, yaw: Math.PI, landed: false });
    const floor = (x, z) => Math.max(0, land.getHeight(x, z), wall.top(x, z));
    let low = Infinity;
    for (let i = 0; i < 60 * 16; i++) {
      flight.update(1 / 60, { turn: 0, climb: 0, throttle: 1, boost: false }, floor, () => Infinity);
      low = Math.min(low, flight.state.y - stand - floor(flight.state.x, flight.state.z));
    }
    assert.ok(flight.state.z < -87100 && low > -1, `a dragon of ${wingspan} m flies over the Wall (z ${flight.state.z.toFixed(0)}, ${low.toFixed(1)} m)`);
  }
}

// Fire on the Wall: it melts into the ice, and where too little is left what is above comes down and leaves a way through.
{
  const land = createLand(await loadJson('./map.json'), []);
  const { wall } = land;
  const ground = (x, z) => Math.max(0, land.getHeight(x, z));
  const wounds = (wall.wounds = createWounds(wall, ground));
  const x = -9000;
  const z = wall.centre(x);
  const foot = ground(x, z);
  const whole = wall.top(x, z);
  assert.equal(whole, wall.crown(x), 'no wound, no change');
  let seconds = 0;
  let place = null;
  for (; !place && seconds < 60; seconds += 0.5) {
    wounds.melt(x, foot + 16, 1, 13, 1.6);
    place = wounds.weakest();
    if (seconds === 1) assert.ok(wounds.depth(x, foot + 16, 1) > 2 && wounds.depth(x, foot + 16, -1) === 0 && wounds.depth(x + 30, foot + 16, 1) === 0 && !place, 'at first there is only a hollow');
  }
  assert.ok(place && seconds > 4 && place.to - place.from >= 14 && place.from > x - 20 && place.to < x + 20, `it gives way where it was burnt (after ${seconds} s)`);
  const { heap, x0, x1, volume } = wounds.collapse(place);
  assert.ok(x1 - x0 > 60 && x1 - x0 < 200, `the breach is ${(x1 - x0).toFixed(0)} m wide`);
  assert.ok(volume > 5e4 && heap.high > 12, `a heap ${heap.high.toFixed(0)} m high`);
  assert.equal(wall.top(x, z + 60), -Infinity, 'the heap grows only while the ice comes down');
  heap.grown = 1;
  assert.ok(wall.top(x, z) < foot + 34 && wall.top(x, z) > foot + 5, `the way through is ${(wall.top(x, z) - foot).toFixed(0)} m up`);
  assert.equal(wall.top(x0 - 20, wall.centre(x0 - 20)), wall.crown(x0 - 20), 'the rest of the Wall stands');
  const over = (d) => Math.max(ground(x, z + d), wall.top(x, z + d));
  for (let d = -110; d < 110; d += 3) assert.ok(Math.abs(over(d + 3) - over(d)) < 5.5, `one can walk through the breach at ${d} (${over(d).toFixed(1)}, ${over(d + 3).toFixed(1)})`);
  for (const [stand, wingspan] of [[5.7, 40], [14, 200]]) {
    const flight = createFlight({ wingspan, stand, x, y: over(120), z: z + 120, yaw: Math.PI, landed: true });
    for (let i = 0; i < 60 * 60 && flight.state.z > z - 120; i++) flight.update(1 / 60, { turn: 0, climb: 0, throttle: 1, boost: false }, (px, pz) => Math.max(ground(px, pz), wall.top(px, pz)), () => Infinity, () => true);
    assert.ok(flight.state.landed && flight.state.z <= z - 120, `a dragon of ${wingspan} m walks through the breach (z ${(flight.state.z - z).toFixed(0)})`);
  }
  // A floor that changes while the dragon stands still, as when a town has just been loaded, must not upset its speed.
  {
    let asked = 0;
    const flight = createFlight({ wingspan: 60, stand: 6, x, y: 10, z, landed: true });
    for (let i = 0; i < 10; i++) flight.update(1 / 60, { turn: 0, climb: 0, throttle: 0, boost: false }, () => (asked++ ? 10 : 18), () => Infinity, () => true);
    assert.equal(flight.state.speed, 0);
  }
  // Whoever stands on the Wall when it gives way flies off instead of dropping with the floor.
  {
    let level = 297;
    const flight = createFlight({ wingspan: 60, stand: 6, x, y: 297, z, yaw: Math.PI, landed: true });
    const step = () => flight.update(1 / 60, { turn: 0, climb: 0, throttle: 0, boost: false }, () => level, () => Infinity, () => false);
    for (let i = 0; i < 30; i++) step();
    assert.ok(flight.state.landed);
    level = 105;
    let deepest = 0;
    for (let i = 0; i < 240; i++) {
      const before = flight.state.y;
      step();
      if (i) deepest = Math.max(deepest, before - flight.state.y);
    }
    assert.ok(!flight.state.landed && flight.state.y > 200 && deepest < 0.7, `it glides (y ${flight.state.y.toFixed(0)}, at most ${(deepest * 60).toFixed(0)} m/s down)`);
  }
  // The next visit finds the same breach, the same hollows and a heap that has long come down.
  {
    const store = shelf();
    await createMemory(store, { wall: wounds.past }).save();
    assert.equal(wounds.past.take().size, 0, 'nothing is written twice');
    const next = createWounds(wall, ground);
    await createMemory(store, { wall: next.past }).recall();
    assert.ok(next.hurt && next.events.length === wounds.events.length && next.past.take().size === 0);
    for (let d = -90; d <= 90; d += 9) {
      assert.equal(next.now(x + d), wounds.now(x + d), 'the top');
      assert.equal(next.depth(x + d, foot + 16, 1), wounds.depth(x + d, foot + 16, 1), 'the hollows');
      assert.equal(next.heapTop(x + d / 2, z + d), wounds.heapTop(x + d / 2, z + d), 'the heap');
    }
  }
  // From above only a notch is melted into the top.
  const high = x + 700;
  for (let i = 0; i < 6; i++) wounds.melt(high, wall.top(high, wall.centre(high)), 1, 10, 1);
  assert.ok(wounds.drop(high) > 3 && wounds.drop(high) < 12 && wounds.drop(high + 40) === 0, `a notch of ${wounds.drop(high).toFixed(1)} m`);
  // The tunnel alone does not weaken it.
  const [gate] = wall.gates;
  wounds.melt(gate.at + 40, foot, 1, 6, 0.1);
  assert.equal(wounds.weakest(), null, 'the Wall carries itself over the tunnel');
}

// Storm's End: a storm that is over the castle and nowhere else, a level yard, the sea round it and a way into the cavern.
{
  const { stormAt } = await import('./weather.js');
  const { caveSpace } = await import('./builder/caves.js');
  const { createTerrainMath } = await import('./builder/ground.js');
  const map = await loadJson('./map.json');
  const layout = await loadJson('./regions/stormsend/layout.json');
  const { regions } = await loadJson('./world.json');
  const entry = regions.find((r) => r.id === 'stormsend');
  const [ox, oz] = entry.origin;
  assert.equal(stormAt(map.storms, ox, oz), 1);
  for (const r of regions) if (r !== entry) assert.equal(stormAt(map.storms, ...r.origin), 0, `no storm over ${r.id}`);
  let last = 1;
  for (let d = 0; d < 9000; d += 100) {
    const storm = stormAt(map.storms, ox - d, oz);
    assert.ok(storm <= last + 1e-9 && last - storm < 0.05, `it gathers slowly (${d} m)`);
    last = storm;
  }

  const land = createLand(map, [{ ...entry, terrain: createTerrainMath(layout) }]);
  const { castle, caves: [cave] } = layout;
  const height = (x, z) => land.getHeight(ox + x, oz + z);
  for (let k = 0; k < 48; k++) {
    const [s, c] = [Math.sin(k * 0.1309), Math.cos(k * 0.1309)];
    for (const r of [0, 0.5, 1]) assert.ok(Math.abs(height(castle.at[0] + c * castle.half[0] * r, castle.at[1] + s * castle.half[1] * r) - castle.yard) < 0.6, 'yard and wall stand level');
  }
  for (const [x, z] of [[430, 0], [300, 260], [300, -260]]) assert.ok(height(x, z) < -8, 'deep water on three sides');
  for (let x = -540; x < 40; x += 20) assert.ok(Math.abs(height(x, 0) - height(x + 20, 0)) < 1.5, 'an even road from the land');

  const space = caveSpace(cave);
  assert.ok(height(...space.place(0, -14)) < -3, 'a boat reaches the mouth');
  assert.ok(height(...space.place(0, 30)) > cave.high * 1.2, 'rock over the vault');
  for (let v = 1; v < cave.deep - 10; v += 5) {
    const found = space.inside(...space.place(0, v));
    assert.ok(found && found.ceiling - found.floor > 20, `room for a dragon ${v} m in`);
  }
}

// King's Landing: the beaches go down into the sea bit by bit, the quay still stands in deep water, and the cliff of the
// Red Keep may be climbed.
{
  const { createTerrainMath } = await import('../kings-landing/shared/terrain-math.js');
  const { edgeOf } = await import('./builder/maths.js');
  const layout = await loadJson('../kings-landing/layout.json');
  const terrain = createTerrainMath(layout);
  const { north_shore: north, south_shore: south } = layout.water;
  const [quay0, quay1] = layout.landmarks.harbour.quay_x;
  for (const [shore, away] of [[north, 1], [south, -1]]) for (const [x, z] of shore) {
    if (Math.abs(x) > 2400 || (shore === north && x > quay0 - 150 && x < quay1 + 150)) continue;
    let last = terrain.getHeight(x, z - away * 30);
    for (let d = -28; d <= 60; d += 2) {
      const h = terrain.getHeight(x, z + away * d);
      assert.ok(Math.abs(h - last) < (d < 0 ? 5 : 2), `no step in the shore at ${x} (${d} m, ${last.toFixed(1)} to ${h.toFixed(1)})`);
      last = h;
    }
  }
  const [band] = layout.cliffs.map(edgeOf);
  assert.ok(band.edge(1300, 1230) > 0 && band.edge(0, 0) < 0, 'the cliff is known as rock');

  // In the world the shared land draws this ground: the same heights wherever something was built on it, evened roads
  // out of the gates, a cliff with ribs and gullies, and no step where the region ends.
  const { createTerrainMath: createGround } = await import('./regions/kings-landing/terrain.js');
  const { surroundings } = await import('./regions/kings-landing/plan.js');
  const ground = createGround(layout);
  const city = edgeOf({ outline: layout.walls.segments[0] });
  const same = (x, z) => Math.abs(ground.getHeight(x, z) - terrain.getHeight(x, z)) < 0.02;
  for (let x = -1700; x < 1700; x += 37) for (let z = -1300; z < 1300; z += 41) if (city.edge(x, z) > 25) assert.ok(same(x, z), `the city stands as it stood at ${x}, ${z}`);
  for (const { center, footprint: [w, d] } of [layout.landmarks.red_keep, layout.landmarks.dragonpit]) {
    for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) assert.ok(same(center[0] + u * w, center[1] + v * d), 'the castle and the pit keep their hills');
  }
  const { streets, town } = surroundings(layout);
  for (const { id, line, width, kind } of streets) for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    for (let d = 0, long = Math.hypot(bx - ax, bz - az); d < long; d += 8) {
      const [x, z] = [ax + ((bx - ax) * d) / long, az + ((bz - az) * d) / long];
      assert.ok(ground.getHeight(x, z) > 0.4, `${id} stays dry at ${x | 0}, ${z | 0}`);
      if (kind === 'main' && width > 8 && city.edge(x, z) < -20) assert.ok(ground.bare(x, z) > 0.35, `no grass on ${id} at ${x | 0}, ${z | 0}`);
    }
  }
  for (const { at: [x, z] } of town.houses) assert.ok(ground.getHeight(x, z) > 1.5 && city.edge(x, z) < -30, `a village house on dry land outside the walls at ${x}, ${z}`);
  const face = [];
  for (let x = 1350; x < 1650; x += 10) face.push(ground.getHeight(x, 1150));
  assert.ok(Math.max(...face) - Math.min(...face) > 12, 'the cliff has ribs and gullies');
  const out = {};
  for (let k = 0; k < 400; k++) {
    const [x, z] = [((k * 733) % 6800) - 3400, ((k * 419) % 5800) - 2900];
    ground.paint(x, z, ground.getHeight(x, z), Object.assign(out, { r: 0.1, g: 0.1, b: 0.1, wood: 0, farm: 0, sand: 0, snow: 0, crag: 0 }));
    assert.ok(Object.entries(out).every(([name, v]) => v >= 0 && v <= (name === 'crag' ? 2 : 1.001)), `what covers the ground at ${x}, ${z}`);
  }
  const region = config.regions.find((r) => r.id === 'kings-landing');
  const [hx, hz] = region.half_size;
  for (let t = -1; t <= 1; t += 0.02) for (const [x, z, u, v] of [[hx, t * hz, 1, 0], [-hx, t * hz, 1, 0], [t * hx, hz, 0, 1], [t * hx, -hz, 0, 1]]) {
    const step = land.getHeight(x + u * 2, z + v * 2) - land.getHeight(x - u * 2, z - v * 2);
    assert.ok(Math.abs(step) < 2.5, `no step where King's Landing ends at ${x | 0}, ${z | 0} (${step.toFixed(1)})`);
  }
}

// Gulltown: three terraces behind closed walls, streets that climb through the arches, a sheltered bay with deep water
// and two mouths beside the island of the sisters.
{
  const { createTerrainMath } = await import('./builder/ground.js');
  const map = await loadJson('./map.json');
  const layout = await loadJson('./regions/gulltown/layout.json');
  const { regions } = await loadJson('./world.json');
  const entry = regions.find((r) => r.id === 'gulltown');
  const land = createLand(map, [{ ...entry, terrain: createTerrainMath(layout) }]);
  const [ox, oz] = entry.origin;
  const height = (x, z) => land.getHeight(ox + x, oz + z);
  const { frame, castle, walls, harbour, arches, sept, manor, temple, quarry, gull_tower: gulls, light, motherhouse: isle, septry, squares } = layout;
  const turn = (frame.turn_deg * Math.PI) / 180;
  const place = (u, n) => [frame.at[0] + u * Math.cos(turn) - n * Math.sin(turn), frame.at[1] - u * Math.sin(turn) - n * Math.cos(turn)];

  for (const [n, low, high] of [[120, 5, 10], [340, 24, 28], [600, 44, 47]]) for (let u = -360; u <= 180; u += 30) {
    const h = height(...place(u, n));
    assert.ok(h > low && h < high, `terrace ${n} is even at ${u} (${h.toFixed(1)})`);
  }
  for (const [name, { at: [x, z], top, r }] of Object.entries({
    castle: { ...castle, r: castle.radius }, sept: { ...sept, r: 24 }, manor: { ...manor, r: 46 }, temple: { ...temple, r: 14 }, gulls: { ...gulls, r: 14 },
    light: { ...light, r: 8 }, septry: { ...septry, r: 14 }, isle: { ...isle, r: 30 }, quarry: { at: quarry.at, top: quarry.floor, r: 40 }, ...Object.fromEntries(Object.entries(squares).map(([k, s]) => [k, { ...s, r: 22 }])),
  })) for (let d = 0; d < 360; d += 20) {
    const [s, c] = [Math.sin((d * Math.PI) / 180), Math.cos((d * Math.PI) / 180)];
    assert.ok(Math.abs(height(x + s * r, z + c * r) - top) < 2.6, `${name} stands level (${d} deg, ${height(x + s * r, z + c * r).toFixed(1)} for ${top})`);
  }
  // The walls meet, or end at the rock of the castle.
  const ends = walls.lines.flatMap(({ line }) => [line[0], line.at(-1)]);
  for (const end of ends) assert.ok(Math.hypot(end[0] - castle.at[0], end[1] - castle.at[1]) < 160 || ends.filter((e) => e !== end).some((e) => Math.hypot(e[0] - end[0], e[1] - end[1]) < 8), 'no gap between the walls');
  // Streets climb evenly through the arches, and the way to the castle has no step.
  for (const { at: [x, z], facing_deg } of arches) {
    const a = (facing_deg * Math.PI) / 180;
    for (let v = -30; v < 30; v += 2) assert.ok(Math.abs(height(x + Math.sin(a) * v, z + Math.cos(a) * v) - height(x + Math.sin(a) * (v + 2), z + Math.cos(a) * (v + 2))) < 1.3, 'an even street under the arch');
  }
  castle.winding.slice(1).forEach((q, k) => {
    const p = castle.winding[k];
    for (let t = 0; t < 1; t += 0.1) {
      const at = (s) => height(p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s);
      assert.ok(Math.abs(at(t) - at(t + 0.1)) < 3, 'an even road to the castle');
    }
  });
  // The bay is deep; ships sail in on both sides of the island.
  for (const [u, n] of [[-200, -150], [0, -200], [200, -150], [-200, -330], [-230, -480], [150, -330], [180, -480], [0, -700]]) assert.ok(height(...place(u, n)) < -8, `deep water at ${u}, ${n}`);
  for (const p of harbour.quay) assert.ok(Math.abs(height(...p) - harbour.deck) < 0.4, 'the quay is level');
  for (const { pos: [x, y, z], kind } of layout.dragon_anchors) if (kind === 'landing') assert.ok(Math.abs(height(x, z) - y) < 0.7, 'landing places stand on the ground');
}

// The Stepstones: a wide beach that sinks slowly into the sea, a lair the greatest dragon fits into, a cave for
// swimmers, an arch to fly through, black columns that go down to the water and ways up both hills.
{
  const { createTerrainMath } = await import('./builder/ground.js');
  const map = await loadJson('./map.json');
  const layout = await loadJson('./regions/stepstones/layout.json');
  const { regions } = await loadJson('./world.json');
  const entry = regions.find((r) => r.id === 'stepstones');
  const place = map.places.find((p) => p.id === 'stepstones');
  assert.deepEqual(place.at.map((v) => Math.round(v * 1000)), entry.origin, 'the map shows them where they are');
  const land = createLand(map, [{ ...entry, terrain: createTerrainMath(layout) }]);
  const [ox, oz] = entry.origin;
  const height = (x, z) => land.getHeight(ox + x, oz + z);
  const { caves, horns, watch, gallows, camp, steps, arch, streets, wrecks, dragon_anchors: anchors } = layout;

  for (const z of [-180, -100, 0, 100, 200, 300]) for (let x = 0; x < 235; x += 5) {
    const h = height(x, z);
    assert.ok(Math.abs(h - height(x + 5, z)) < 0.6, `a gentle beach at ${x}, ${z}`);
    if (x < 100) assert.ok(h > 1.5 && h < 7, `dry sand at ${x}, ${z} (${h.toFixed(1)})`);
  }
  for (const [x, z] of wrecks) assert.ok(height(x, z) > -1.5 && height(x, z) < 6, 'the wrecks lie on the sand');
  for (const cave of caves) {
    const space = caveSpace(cave);
    for (const v of [30, cave.deep * 0.5, cave.deep * 0.8]) assert.ok(height(...space.place(0, v)) > cave.floor + space.height(v), `rock over the ${cave.name}, ${v.toFixed(0)} m in (${height(...space.place(0, v)).toFixed(0)})`);
    const before = height(...space.place(0, -12));
    assert.ok(cave.water ? before < -5 : Math.abs(before - cave.floor) < 1.2, `an open way into the ${cave.name} (${before.toFixed(1)})`);
    for (let v = 2; v < cave.deep - 4; v += 4) assert.ok(space.inside(...space.place(0, v)), `the ${cave.name} is open at ${v}`);
  }
  assert.ok(caves[0].high > 40 && caves[0].wide > 55, 'room for the Black Dread');
  for (const { at: [x, z], top } of [horns.north, horns.south, watch, gallows]) for (let a = 0; a < 6.2; a += 0.7) assert.ok(Math.abs(height(x + Math.sin(a) * 9, z + Math.cos(a) * 9) - top) < 2, 'level ground on the heights');
  // Water under the arch, deep enough beside the landing stage.
  const turn = (arch.facing_deg * Math.PI) / 180;
  for (const v of [-24, 0, 24]) assert.ok(height(arch.at[0] + Math.sin(turn) * v, arch.at[1] + Math.cos(turn) * v) < -6, 'the sea runs through the arch');
  assert.ok(height(camp.pier.from[0] + camp.pier.length, camp.pier.from[1]) < -5, 'ships can lie at the landing stage');
  // The ways up are even and lie on the land, not on dams.
  for (const { line } of streets.slice(6)) line.slice(1).forEach((q, k) => {
    const p = line[k];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let d = 0; d < long - 4; d += 4) {
      const at = (s, u = 0) => height(p[0] + ((q[0] - p[0]) * s - (q[1] - p[1]) * u) / long, p[1] + ((q[1] - p[1]) * s + (q[0] - p[0]) * u) / long);
      assert.ok(Math.abs(at(d) - at(d + 4)) < 2.4, `an even way up at ${p}`);
      for (const side of [-14, 14]) assert.ok(at(d) - at(d, side) < 9, `no dam at ${p} (${(at(d) - at(d, side)).toFixed(1)})`);
    }
  });
  steps.line.slice(1).forEach((q, k) => assert.ok(height(...q) < height(...steps.line[k]) + 0.5, 'the black stairs go down to the sea'));
  for (const { id, pos: [x, y, z], kind } of anchors) if (kind !== 'flight') assert.ok(Math.abs(height(x, z) - y) < 0.7, `${id} stands on the ground (${height(x, z).toFixed(1)})`);
}

// Mole's Town: a street below the hill that is open from mouth to mouth, and a kingsroad without a gap to Castle Black.
{
  const { createTerrainMath } = await import('./builder/ground.js');
  const { burrowSpace } = await import('./builder/caves.js');
  const { edgeOf } = await import('./builder/maths.js');
  const { regions } = await loadJson('./world.json');
  const seats = await Promise.all(['molestown', 'castleblack'].map(async (id) => {
    const layout = await loadJson(`./regions/${id}/layout.json`);
    return { ...regions.find((r) => r.id === id), layout, terrain: createTerrainMath(layout) };
  }));
  const [town, watch] = seats;
  const map = await loadJson('./map.json');
  const land = createLand(map, seats);
  const [ox, oz] = town.origin;
  const height = (x, z) => land.getHeight(ox + x, oz + z);
  const { burrow, caves, streets, dragon_anchors: anchors, turf_houses: turf, shacks, vents } = town.layout;
  const [px, pz] = map.places.find((p) => p.id === town.place).at.map((v) => v * 1000);
  assert.ok(Math.abs(px - ox) < town.half_size[0] && Math.abs(pz - oz) < town.half_size[1], 'the map shows it where it is');
  assert.equal(town.origin[1] - town.half_size[1], watch.origin[1] + watch.half_size[1], 'it borders on Castle Black');
  const [mine, theirs] = [streets[0].line[0], watch.layout.streets[0].line.at(-1)].map(([x, z], k) => [x + seats[k].origin[0], z + seats[k].origin[1]]);
  assert.ok(Math.hypot(mine[0] - theirs[0], mine[1] - theirs[1]) < 3, 'the kingsroad runs on');
  for (const { line } of streets) line.slice(1).forEach(([x, z], k) => {
    const [a, b] = line[k];
    const long = Math.hypot(x - a, z - b);
    for (let d = 0; d < long - 5; d += 5) assert.ok(Math.abs(height(a + ((x - a) * d) / long, b + ((z - b) * d) / long) - height(a + ((x - a) * (d + 5)) / long, b + ((z - b) * (d + 5)) / long)) < 1.6, `an even road at ${a}, ${b}`);
  });

  const space = burrowSpace(burrow);
  assert.ok(space.long > 300, 'most of the town is below ground');
  for (const [end, cave] of caves.entries()) {
    const m = end ? space.long : 0;
    assert.ok(Math.hypot(...space.place(m, 0).map((v, i) => v - cave.at[i])) < 0.5 && Math.abs(space.at(m).floor - cave.floor) < 0.1 && Math.abs(space.at(m).half * 2 - cave.wide) < 0.1, `the ${cave.name} opens into the street`);
    for (const out of [8, 20]) assert.ok(Math.abs(height(cave.at[0], cave.at[1] + out) - cave.floor) < 0.8, `level ground before the ${cave.name}`);
  }
  let last = null;
  for (let m = 1; m < space.long - 1; m += 3) {
    const [x, z] = space.place(m, 0);
    const room = space.inside(x, z);
    assert.ok(room && room.ceiling - room.floor > 14, `room for a dragon ${m} m in`);
    assert.ok(last === null || Math.abs(room.floor - last) < 0.4, `an even floor ${m} m in`);
    last = room.floor;
    for (const side of [-1, 1]) {
      const { half, floor } = space.at(m);
      assert.ok(space.inside(...space.place(m, side * (half - burrow.shelf - 0.5))) && !space.inside(...space.place(m, side * (half - burrow.shelf + 0.5))), `it ends at the houses ${m} m in`);
      if (m > 16 && m < space.long - 16) for (const u of [0, 0.5, 0.8]) assert.ok(height(...space.place(m, side * u * half)) > floor + space.over(m, u * half) + 3, `earth above the street ${m} m in`);
    }
  }
  for (const m of vents) assert.ok(height(...space.place(m, 0)) > space.at(m).floor + 25, 'hoods stand on the hill');
  for (const [x, z] of [...turf, ...shacks]) for (const { line, width } of streets) assert.ok(edgeOf({ line, width }).edge(x, z) < -1.5, `nothing stands in the road at ${x}, ${z}`);
  for (const { id, pos: [x, y, z], kind } of anchors) if (kind !== 'flight') assert.ok(Math.abs(height(x, z) - y) < 0.7, `${id} stands on the ground (${height(x, z).toFixed(1)})`);
}

// A square tower stops a dragon at its walls and not at corners it does not have.
{
  const tower = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 4).translate(0, 0.5, 0), new THREE.MeshBasicMaterial(), 1);
  const wide = 30 * Math.SQRT2;
  tower.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4), new THREE.Vector3(wide, 40, wide)));
  tower.userData.parts = true;
  const region = { id: 'tower', origin: [0, 0], half_size: [200, 200], root: new THREE.Group().add(tower), terrain: { getHeight: () => 0 }, surface: () => 0, modules_: [{}] };
  const ruins = createRuins(THREE, new THREE.Scene(), { effects: {}, world: { regions: [region], ground: () => 0, floor: () => 0, ceiling: () => Infinity } });
  const past = (x) => {
    const state = { x, y: 0, z: -60, yaw: 0, speed: 8, landed: true, hip: 5 };
    for (let i = 0; i < 60 * 16; i++) {
      state.z += 8 / 60;
      ruins.update(1 / 60, state, { stand: 5.7, wingspan: 40, weight: 20 });
    }
    return Math.hypot(state.x - x, state.z - 68); // how far from where it would be on open ground
  };
  assert.ok(past(25) < 0.01, 'the way beside a square tower is free');
  assert.ok(past(14) > 1, 'its walls are solid');
}

// Where the Wall comes down, what stood on it falls, a house under the ice is crushed, and all else stays, also when the
// region is loaded again.
{
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const place = (x, y, z, w, h, d) => new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
  const [HUT, CRUSHED, SAFE, FAR] = [0, 1, 2, 3];
  const pieces = [place(0, 200, 0, 8, 4, 6), place(5, 0, 45, 8, 5, 6), place(5, 0, 120, 8, 5, 6), place(150, 200, 0, 8, 4, 6)];
  const load = () => {
    const mesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial(), pieces.length);
    pieces.forEach((p, i) => mesh.setMatrixAt(i, p));
    mesh.userData.parts = true;
    return { id: 'watch', origin: [0, 0], half_size: [300, 300], root: new THREE.Group().add(mesh), terrain: { getHeight: () => 0 }, surface: Object.assign(() => 0, { lower() {} }), modules_: [{}] };
  };
  const world = { regions: [load()], ground: () => 0, floor: () => 0, ceiling: () => Infinity };
  const ruins = createRuins(THREE, new THREE.Scene(), { world, effects: { collapse() {} } });
  const away = { x: 0, y: 900, z: 900, yaw: 0, speed: 40, landed: false, hip: 900 };
  const pass = (seconds) => {
    for (let i = 0; i < seconds * 30; i++) ruins.update(1 / 30, away, { stand: 5.7, wingspan: 40, weight: 20 });
  };
  const at = (i) => new THREE.Matrix4().fromArray(world.regions[0].root.children[0].instanceMatrix.array, i * 16);
  const height = (i) => at(i).elements[13];
  const stands = (i) => at(i).elements.every((v, k) => Math.abs(v - pieces[i].elements[k]) < 1e-3);
  pass(1);
  const heap = (x, z) => (Math.hypot(x, z) < 60 ? 12 : 0);
  ruins.undermine({ x0: -70, x1: 70, z0: -70, z1: 70, heap, land: () => 0, middle: () => 0, cut: (x, z) => (Math.abs(x) < 60 && Math.abs(z) < 20 ? 30 : Infinity) });
  assert.ok(ruins.falling > 0, 'it begins to fall');
  pass(20);
  const check = (when) => {
    assert.ok(height(HUT) < 20, `the hut on the Wall lies on the heap ${when} (${height(HUT).toFixed(0)} m)`);
    assert.ok(!stands(CRUSHED), `the house under the ice is gone ${when}`);
    assert.ok(stands(SAFE) && stands(FAR), `the others stand ${when}`);
  };
  check('at once');
  world.regions[0] = load();
  ruins.welcome(world.regions[0]);
  pass(2);
  check('after a return');
}

// Fire and ruin: a house burns down, a tower of bare stone only turns black, a roof comes down with the walls that held
// it, and all of it is still so when the region has been unloaded and is loaded again.
{
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const place = (x, y, z, w, h, d) => new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
  const [HOUSE, ROOF, TOWER, WEST, EAST, SLAB] = [0, 1, 2, 3, 4, 5];
  const pieces = [place(0, 0, 0, 8, 5, 6), place(0, 5, 0, 9, 2, 7), place(60, 0, 0, 9, 30, 9), place(-72, 0, 0, 3, 10, 8), place(-48, 0, 0, 3, 10, 8), place(-60, 10, 0, 28, 1.5, 8)];
  const load = (before = []) => {
    const all = [...before, ...pieces];
    const mesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial(), all.length);
    all.forEach((p, i) => mesh.setMatrixAt(i, p));
    mesh.userData.parts = true;
    const root = new THREE.Group().add(mesh);
    return { id: 'hamlet', origin: [0, 0], half_size: [200, 200], root, terrain: { getHeight: () => 0 }, surface: Object.assign(() => 0, { lower() {} }), modules_: [{}] };
  };
  const world = { regions: [load()], ground: () => 0, floor: () => 0, ceiling: () => Infinity };
  const ruins = createRuins(THREE, new THREE.Scene(), { world, effects: {} });
  const top = (i) => {
    const e = world.regions[0].root.children[0].instanceMatrix.array;
    return e[i * 16 + 13] + Math.hypot(e[i * 16 + 4], e[i * 16 + 5], e[i * 16 + 6]);
  };
  const at = (x, z) => {
    let found = null;
    ruins.near(x, z, 1, (b) => (found = b));
    return found;
  };
  const settle = () => {
    for (let i = 0; i < 400; i++) ruins.update(0.05, null, {});
    assert.equal(ruins.falling, 0, 'everything comes to rest');
  };
  assert.deepEqual([ruins.fuel(at(0, 0)), ruins.fuel(at(60, 0))], [1, 0], 'a house burns, a tower of stone does not');

  let seed = 5;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const burn = createBurnMap(THREE);
  burn.follow(0, 0);
  const none = () => {};
  const blaze = createBlaze({ buildings: () => ruins, burn, ignite: none, spark: none, puffSmoke: none, warm: none, random, wind: [1, 0] });
  for (let i = 0; i < 120; i++) {
    blaze.touch(0, 4, 0, 5, 0.5);
    blaze.touch(60, 12, 0, 5, 0.5);
  }
  assert.equal(blaze.burning, 1, 'only the house has caught fire');
  blaze.step(0.1);
  assert.ok(top(HOUSE) === 5, 'it does not come down at once');
  for (let i = 0; i < 900 && blaze.burning; i++) {
    blaze.step(0.1);
    ruins.update(0.1, null, {});
  }
  settle();
  assert.equal(at(0, 0), null, 'the house has burnt down');
  assert.ok(top(HOUSE) < 2 && top(ROOF) < 3.5, `its roof lies on the ground (${top(ROOF).toFixed(1)} m)`);
  assert.ok(burn.burnt(0, 0) > 0.5, 'and the ground is black');
  assert.ok(top(TOWER) === 30 && at(60, 0).char > 0.2, 'the tower stands and is black');

  ruins.burnDown(at(-72, 0));
  ruins.burnDown(at(-48, 0));
  settle();
  assert.ok(top(SLAB) < 3.5, `nothing stays in the air without walls (${top(SLAB).toFixed(1)} m)`);

  const sooty = at(60, 0).char;
  world.regions[0].surface = null;
  world.regions[0] = load();
  ruins.welcome(world.regions[0]);
  settle();
  assert.equal(at(0, 0), null, 'the house is still gone when one comes back');
  assert.ok(top(HOUSE) < 2 && top(ROOF) < 3.5 && top(WEST) < 2 && top(EAST) < 2 && top(SLAB) < 3.5, 'the ruins lie where they lay');
  assert.ok(top(TOWER) === 30 && at(60, 0).char === sooty, 'the soot is still on the tower');
  assert.ok(ruins.open(world.regions[0], -72, 0) && !ruins.open(world.regions[0], 60, 0), 'open sky where a building came down');

  // The next visit: a new page with the same store. Meanwhile something has been built in the hamlet, so every piece has
  // another number, and one house was still on fire when the page was closed.
  const store = shelf();
  await createMemory(store, { ruins: ruins.past }).save();
  assert.equal(ruins.past.take().size, 0, 'nothing is written twice');
  const visit = async (more) => {
    const world2 = { regions: [load(more)], ground: () => 0, floor: () => 0, ceiling: () => Infinity };
    const alight = [];
    const later = createRuins(THREE, new THREE.Scene(), { world: world2, effects: {}, burning: () => alight });
    const memory = createMemory(store, { ruins: later.past });
    await memory.recall();
    later.welcome(world2.regions[0]);
    await later.ready();
    const e = world2.regions[0].root.children[0].instanceMatrix.array;
    return { later, memory, alight, height: (i) => e[i * 16 + 13] + Math.hypot(e[i * 16 + 4], e[i * 16 + 5], e[i * 16 + 6]), body(x, z) {
      let found = null;
      later.near(x, z, 1, (b) => (found = b));
      return found;
    } };
  };
  const more = [place(90, 0, 40, 8, 5, 6), place(-20, 0, 60, 8, 5, 6)];
  const next = await visit(more);
  assert.equal(next.later.lost, ruins.lost, 'as many ruins as before');
  assert.equal(next.later.past.take().size, 0, 'what was only recalled is not written again');
  assert.ok(next.height(2 + HOUSE) < 2 && next.height(2 + WEST) < 2 && next.height(2 + EAST) < 2 && next.height(2 + SLAB) < 3.5, 'the ruins are there on the next visit');
  assert.ok(next.height(2 + TOWER) === 30 && Math.abs(next.body(60, 0).char - sooty) < 1e-6, 'and the soot');
  assert.ok(next.height(0) === 5 && next.height(1) === 5 && next.body(90, 40) && next.body(-20, 60), 'what was built meanwhile stands');
  for (let i = 0; i < 20; i++) next.later.update(0.5, { x: 0, y: 4, z: -30, yaw: 0, speed: 0, landed: true, hip: 5 }, { stand: 5.7, wingspan: 40, weight: 20 });
  assert.ok(next.later.piles > 40, `their rubble lies there again (${next.later.piles} stones)`);
  assert.equal(next.later.falling, 0, 'and nothing moves');
  next.alight.push({ body: next.body(90, 40), fuel: 1 });
  await next.memory.save();
  const last = await visit(more);
  assert.equal(last.body(90, 40), null, 'a house that was on fire has burnt down');
  await last.memory.forget();
  await last.memory.save();
  assert.equal(store.records.size, 0, 'forgotten');
  assert.equal((await visit(more)).later.lost, 0, 'and rebuilt');
}

// Burnt land is remembered, near and from afar.
{
  const burn = createBurnMap(THREE);
  const { data } = burn.map.image;
  burn.follow(0, 0);
  for (let i = 8; i < 16; i++) for (let j = 8; j < 16; j++) burn.set(i, j, 0.8, 1);
  burn.melt(-90, -90, 12, 1);
  const melted = burn.melted(-90, -90);
  const far = () => data[(3 * 512 + 3) * 4 + 3] / 255; // the coarse square round cell 12, 12
  assert.ok(far() > 0.7, 'seen from afar');
  for (let x = 0; x <= 900; x += 45) burn.follow(x, 0);
  assert.ok(!burn.inside(12, 12) && far() > 0.7, 'still seen from 900 m away');
  for (let x = 900; x <= 60000; x += 700) burn.follow(x, 0);
  assert.ok(data.every((v) => v === 0), 'nothing of it 60 km away');
  burn.follow(0, 0);
  assert.ok(Math.abs(burn.burnt(12, 12) - 0.8) < 0.01 && burn.burnt(20, 20) === 0 && far() > 0.7, 'black again after coming back');
  assert.ok(melted > 0.9 && burn.melted(-90, -90) === melted, 'and the snow is still gone');

  const store = shelf();
  await createMemory(store, { land: burn.past }).save();
  for (const [x, z] of [[0, 0], [900, 0]]) {
    const next = createBurnMap(THREE);
    await createMemory(store, { land: next.past }).recall();
    next.follow(x, z);
    const again = next.map.image.data;
    assert.ok(again[(3 * 512 + 3) * 4 + 3] / 255 > 0.7, `burnt land is seen on the next visit from ${x} m`);
    if (!x) assert.ok(Math.abs(next.burnt(12, 12) - 0.8) < 0.01 && next.burnt(20, 20) === 0 && next.melted(-90, -90) === melted && again.every((v, n) => n % 4 !== 1 || v === 0), 'and nothing glows');
  }
}

// Trees that were burnt or felled are so when their wood is planted again.
{
  const wood = (name) => {
    const kit = createKit(THREE, name);
    const forest = createTrees(THREE, kit, [], { terrain: { getHeight: () => 0 }, streaming: true });
    forest.add([0, 1, 2].map((i) => ({ x: 7000 + i * 20, y: 0, z: 4000, kind: 0, size: 1, ry: 0, tint: 1 })));
    const life = [...plantlifeOf(THREE).forests].at(-1);
    const list = [];
    life.find(7020, 4000, 60, (block, i) => list.push({ block, i, about: life.about(block, i) }));
    return { kit, life, trees: list.sort((a, b) => a.about.x - b.about.x) };
  };
  const first = wood('test-wood');
  assert.equal(first.trees.length, 3);
  const [burnt, felled] = first.trees;
  first.life.char(burnt.block, burnt.i, 0.9);
  const lying = new THREE.Matrix4().makeRotationX(1.5).setPosition(7020, 0.3, 4000);
  first.life.put(felled.block, felled.i, lying.elements, [1, 1, 1]);
  first.kit.finish().dispose();
  const again = wood('test-wood');
  assert.equal(again.trees[0].about.char, 1, 'a tree that was on fire has burnt out');
  assert.ok(Math.abs(again.trees[1].block.matrices[again.trees[1].i * 16 + 5] - lying.elements[5]) < 1e-5, 'a felled tree still lies');
  assert.ok(again.trees[2].about.char === 0 && again.trees[2].block.matrices[again.trees[2].i * 16 + 5] > 0.5, 'the others stand and are green');
  const other = wood('another-wood');
  assert.ok(other.trees.every(({ about }) => about.char === 0), 'another wood knows nothing of it');
  again.kit.finish().dispose();
  other.kit.finish().dispose();

  const store = shelf();
  const { scars } = plantlifeOf(THREE);
  await createMemory(store, { trees: scars.past }).save();
  assert.equal(scars.past.take().size, 0);
  const before = new Map(scars);
  scars.clear();
  await createMemory(store, { trees: scars.past }).recall();
  assert.deepEqual([...scars.keys()].sort(), [...before.keys()].sort(), 'the next visit knows the same trees');
  const next = wood('test-wood');
  assert.ok(next.trees[0].about.char > 0.85 && Math.abs(next.trees[1].block.matrices[next.trees[1].i * 16 + 5] - lying.elements[5]) < 1e-5, 'burnt and felled as they were');
  next.kit.finish().dispose();
}

console.log('world and flight: ok');
