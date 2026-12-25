// Arcade dragon flight and ground movement. Pure maths, no THREE: the dragon faces +Z at yaw 0.
// In the air `y` is the hip, on the ground it is the ground under the feet. `hip` is always the hip height.
// `beat`, `power` and `glide` tell the wings what to do; gait.js turns them into motion.

const G = 9.81;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const towards = (from, to, step) => from + clamp(to - from, -step, step);

export function createFlight({ wingspan = 100, stand = clamp(wingspan * 0.09, 0.4, 20), x = 0, y = 100, z = 0, yaw = 0, landed = false } = {}) {
  // Bigger dragons answer more slowly.
  const agility = clamp(Math.sqrt(90 / wingspan), 0.6, 1.5);
  // Leg length sets the pace on the ground, as in real animals.
  const pace = Math.sqrt(G * stand);
  const walk = 0.55 * pace;
  const run = 1.15 * pace;
  const touchdownSpeed = clamp(1.25 * pace, 4, 14);
  const flareHeight = Math.max(22, stand * 4);
  const state = {
    x, y, z, yaw, pitch: 0, roll: 0, speed: landed ? 0 : 55, landed,
    hip: landed ? y + stand : y, turnRate: 0, sink: 0, dip: 0, flare: 0, crouch: 0,
    beat: 1, power: 0, glide: 0, touchdown: 0, blocked: false,
  };
  let dipSpeed = 0;
  let leap = 0; // extra climb speed after the jump, fades out

  function wings(dt, { throttle, climb, boost }) {
    const effort = throttle > 0 || boost || climb > 0 || leap > 2 || state.flare > 0.3;
    const diving = state.pitch < -0.15 && throttle <= 0 && !boost;
    let beat = 0.62 + (0.38 * state.speed) / 55;
    if (throttle > 0 || boost) beat += 0.35;
    if (climb > 0) beat += 0.25;
    if (throttle < 0) beat -= 0.3;
    if (state.flare > 0.3) beat = 0.95;
    if (leap > 2) beat = 1.6;
    state.beat = ease(state.beat, clamp(beat, 0.4, 2.2), 2.5, dt);
    state.power = ease(state.power, effort ? 1 : 0, 3, dt);
    state.glide = ease(state.glide, effort ? 0 : diving ? 0.9 : throttle < 0 ? 0.35 : 0, 2, dt);
  }

  function onGround(dt, { turn, climb, throttle, boost }, floor) {
    const top = boost ? run : walk;
    const wanted = throttle > 0 ? top : throttle < 0 ? -0.4 * walk : 0;
    // Run-out after landing, braking and speeding up all share one honest acceleration.
    state.speed = towards(state.speed, wanted, 0.45 * G * dt);
    state.turnRate = ease(state.turnRate, -turn * 0.75 * agility, 3, dt);
    state.yaw += state.turnRate * dt;
    state.flare = ease(state.flare, 0, 3, dt);
    state.pitch = ease(state.pitch, 0, 2.6, dt);
    state.roll = ease(state.roll, 0, 4, dt);
    wings(dt, { throttle: 0, climb: 0, boost: false });

    const nx = state.x + Math.sin(state.yaw) * state.speed * dt;
    const nz = state.z + Math.cos(state.yaw) * state.speed * dt;
    const next = floor(nx, nz, state.y);
    const here = floor(state.x, state.z, state.y);
    state.blocked = (next - here > stand * 0.45 || (next <= 0 && here > 0)) && state.speed !== 0;
    if (state.blocked) state.speed = 0;
    else if (here - next > stand * 1.1) {
      // Walked over an edge: open the wings and glide away.
      Object.assign(state, { x: nx, z: nz, y: state.y + stand, landed: false, speed: Math.max(state.speed, 14), pitch: -0.1 });
      leap = 0;
      return;
    } else {
      state.x = nx;
      state.z = nz;
      state.y = Math.abs(next - state.y) < 1e-4 ? next : ease(state.y, next, 7, dt);
    }

    // Legs as a damped spring: they give way under the landing and before a jump.
    const w = 2.4 * Math.sqrt(G / stand);
    dipSpeed += (w * w * (state.crouch * stand * 0.3 - state.dip) - 1.5 * w * dipSpeed) * dt;
    state.dip = clamp(state.dip + dipSpeed * dt, -0.08 * stand, 0.42 * stand);

    state.crouch = climb > 0 ? Math.min(1, state.crouch + dt / clamp(0.1 * Math.sqrt(stand), 0.1, 0.4)) : Math.max(0, state.crouch - 4 * dt);
    if (state.crouch >= 1) {
      Object.assign(state, { landed: false, y: state.y + stand - state.dip, speed: Math.max(state.speed, 14), pitch: 0.35, crouch: 0, touchdown: 0.5, dip: 0 });
      leap = clamp(1.5 * pace, 5, 17);
      dipSpeed = 0;
    }
  }

  function inAir(dt, input, floor) {
    const { turn, climb, throttle, boost } = input;
    const ground = floor(state.x, state.z, state.y);
    const height = state.y - stand - ground;
    // Slowing down near the ground, or sinking gently, means landing.
    const landing = ground > 0 && height < flareHeight && !boost && climb <= 0 && leap < 2 && (throttle < 0 || (climb < 0 && throttle === 0 && state.speed < 45));
    state.flare = ease(state.flare, landing ? 1 : 0, 2.6, dt);

    state.turnRate = ease(state.turnRate, -turn * 0.75 * agility, 5, dt);
    state.yaw += state.turnRate * dt;
    state.pitch = ease(state.pitch, landing ? 0.36 : climb * 0.65, 2.2 * agility, dt);
    state.roll = ease(state.roll, turn * 0.6 * (1 - 0.7 * state.flare), 2.5 * agility, dt);

    if (landing) {
      state.speed = towards(state.speed, touchdownSpeed, Math.max(9, state.speed * 0.9) * dt);
    } else {
      const top = boost ? 170 : 95;
      const push = state.speed < top ? 1 : 0;
      state.speed += ((throttle > 0 ? throttle * 28 * push : throttle * 28) + (boost ? 45 * push : 0) - Math.sin(state.pitch) * 22) * dt;
      if (!throttle && !boost) state.speed = ease(state.speed, 55, 0.25, dt);
      if (state.speed < 20) state.speed = Math.min(20, Math.max(state.speed, touchdownSpeed * 0.8) + 30 * dt);
      state.speed = clamp(state.speed, 0, Math.max(top, ease(state.speed, top, 1.5, dt)));
    }

    leap *= Math.exp(-1.1 * dt);
    // Flying follows the nose; the flare sinks on beating wings, softer the closer the ground is.
    const cushion = -(0.6 + Math.min(1, stand / 6) + clamp(height, 0, flareHeight) * 0.42);
    // Too slow to carry the weight: braking in the air sinks towards a landing.
    const stall = throttle < 0 && climb <= 0 ? 9 * clamp((40 - state.speed) / 18, 0, 1) : 0;
    const climbing = Math.sin(state.pitch) * state.speed + leap - stall;
    const vertical = climbing + (cushion - climbing) * state.flare;
    state.sink = Math.max(0, -vertical);

    const ahead = Math.cos(state.pitch) * state.speed * dt;
    const nx = state.x + Math.sin(state.yaw) * ahead;
    const nz = state.z + Math.cos(state.yaw) * ahead;
    const below = floor(nx, nz, state.y);
    state.blocked = below + stand - state.y > Math.max(stand * 1.2, 6);
    if (state.blocked) {
      // A wall: brake against it and climb until the way is free.
      state.speed = ease(state.speed, touchdownSpeed, 5, dt);
      state.pitch = ease(state.pitch, 0.6, 5, dt);
      state.y += 24 * dt;
      return wings(dt, { throttle: 0, climb: 1, boost: false });
    }
    state.x = nx;
    state.z = nz;
    state.y = Math.min(2500, state.y + vertical * dt);

    if (state.y < below + stand) {
      if (landing && state.speed < 36) {
        dipSpeed = Math.min(state.sink + 0.4 * pace, 1.2 * pace);
        Object.assign(state, { landed: true, y: below, dip: 0, crouch: 0, touchdown: clamp(0.35 + state.sink / 8, 0, 1) });
        leap = 0;
        return;
      }
      // Too fast to land: skim the surface.
      state.y = Math.min(below + stand, state.y + 50 * dt);
      state.pitch = Math.max(state.pitch, 0);
    }
    wings(dt, input);
  }

  function update(dt, { turn = 0, climb = 0, throttle = 0, boost = false } = {}, floor) {
    state.touchdown = 0; // 0..1 for the one frame in which the feet hit or leave the ground
    (state.landed ? onGround : inAir)(dt, { turn, climb, throttle, boost }, floor);
    state.hip = state.landed ? state.y + stand - state.dip : state.y;
    return state;
  }

  return { state, update, stand, walk, run };
}
