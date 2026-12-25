// Arcade dragon flight. Pure maths, no THREE: the dragon faces +Z at yaw 0.
// In the air `y` is the middle of the body, on the ground it is the feet.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

export function createFlight({ wingspan = 100, x = 0, y = 100, z = 0, yaw = 0, landed = false } = {}) {
  // Bigger dragons answer more slowly.
  const agility = clamp(Math.sqrt(90 / wingspan), 0.6, 1.5);
  const belly = clamp(wingspan * 0.09, 5, 18);
  const state = { x, y, z, yaw, pitch: 0, roll: 0, speed: landed ? 0 : 55, landed };

  function update(dt, input, floor) {
    const { turn = 0, climb = 0, throttle = 0, boost = false } = input;

    if (state.landed) {
      state.yaw -= turn * 0.9 * agility * dt;
      state.speed = ease(state.speed, throttle > 0 ? 14 : 0, 4, dt);
      state.x += Math.sin(state.yaw) * state.speed * dt;
      state.z += Math.cos(state.yaw) * state.speed * dt;
      state.y = floor(state.x, state.z);
      state.pitch = state.roll = 0;
      if (climb > 0) {
        state.landed = false;
        state.y += belly + 12;
        state.speed = 32;
        state.pitch = 0.4;
      }
      return state;
    }

    state.yaw -= turn * 0.75 * agility * dt;
    state.pitch = ease(state.pitch, climb * 0.65, 2.2 * agility, dt);
    state.roll = ease(state.roll, turn * 0.6, 2.5 * agility, dt);

    const top = boost ? 170 : 95;
    state.speed += (throttle * 28 + (boost ? 45 : 0) - Math.sin(state.pitch) * 22) * dt;
    if (!throttle && !boost) state.speed = ease(state.speed, 55, 0.25, dt);
    state.speed = clamp(state.speed, 20, Math.max(top, ease(state.speed, top, 1.5, dt)));

    const ahead = Math.cos(state.pitch) * state.speed * dt;
    state.x += Math.sin(state.yaw) * ahead;
    state.z += Math.cos(state.yaw) * ahead;
    state.y = Math.min(2500, state.y + Math.sin(state.pitch) * state.speed * dt);

    const ground = floor(state.x, state.z);
    if (state.y < ground + belly) {
      // Slow and not pulling up means landing, anything faster skims the surface.
      if (state.speed < 34 && climb <= 0 && ground > 0) {
        state.landed = true;
        state.y = ground;
        state.speed = state.pitch = state.roll = 0;
      } else {
        state.y = ground + belly;
        state.pitch = Math.max(state.pitch, 0);
      }
    }
    return state;
  }

  return { state, update };
}
