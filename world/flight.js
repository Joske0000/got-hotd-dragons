// Arcade dragon flight and ground movement. Pure maths, no THREE: the dragon faces +Z at yaw 0.
// In the air `y` is the hip, on the ground it is the ground under the feet. `hip` is always the hip height.
// `floor(x, z, y)` is the height of the ground; exactly 0 means the open sea, below 0 the bed of water
// that can be waded or swum through.
// `beat`, `power` and `glide` tell the wings what to do; gait.js turns them into motion.
// Size decides how fast a dragon flies and how fast it beats its wings, `swiftness` is its own character.

const G = 9.81;
const INDOORS = 26; // m/s, the fastest flight inside a building
const UPRIGHT = 0.92; // radians the body rears up when it stands in the air
const WALL = 2.4; // ground that rises more steeply than this is a wall, everything below it is a slope to fly up
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const towards = (from, to, step) => from + clamp(to - from, -step, step);

/**
 * Metres per second: the speed it falls back to, the most without and with a boost. Longer wings carry more and fly
 * faster; from about 96 m on weight and age take back what size would add.
 */
export function speedsOf(wingspan, swiftness = 1) {
  const k = Math.min(1, (wingspan / 96) ** 0.4) * swiftness;
  return { cruise: 55 * k, fast: 95 * k, dash: 170 * k };
}
/** Beats per second of wings that long in level flight: a hatchling flutters, a giant rows. */
export const wingbeat = (wingspan) => 3.2 * wingspan ** -0.36;

export function createFlight({ wingspan = 100, swiftness = 1, stand = clamp(wingspan * 0.09, 0.4, 20), x = 0, y = 100, z = 0, yaw = 0, landed = false } = {}) {
  // Bigger dragons answer more slowly.
  const agility = clamp(Math.sqrt(90 / wingspan), 0.6, 1.5);
  const { cruise, fast, dash } = speedsOf(wingspan, swiftness);
  const slow = cruise * 0.36; // below that it has to beat its wings hard or hang in the air
  // Leg length sets the pace on the ground, as in real animals.
  const pace = Math.sqrt(G * stand);
  const walk = 0.55 * pace;
  const run = 1.15 * pace;
  const touchdownSpeed = clamp(1.25 * pace, 4, 14);
  const flareHeight = Math.max(22, stand * 4);
  // Coming down to land it falls fast and brakes hard on its wings: the last metres go by in a moment, softly.
  const settle = 1 + 0.28 * Math.sqrt(stand); // m/s, how fast the feet meet the ground
  const brake = 7 + 0.45 * stand; // m/s2
  const plunge = 16 + 0.7 * stand; // m/s
  // Lifting or catching its whole weight without the help of speed takes quick, full beats, the more so for the biggest.
  const hurry = clamp(1.35 + 0.3 * Math.sqrt(stand), 1.4, 2.7);
  const state = {
    x, y, z, yaw, pitch: 0, roll: 0, speed: landed ? 0 : cruise, landed,
    hip: landed ? y + stand : y, turnRate: 0, sink: 0, dip: 0, flare: 0, crouch: 0, launch: 0,
    beat: 1, power: 0, glide: 0, touchdown: 0, blocked: false,
    climbing: 0, // 0..1, up a cliff on hands and feet
    skim: 0, // 0..1, the feet drag through the water
    hover: 0, // 0..1, it stands in the air on beating wings
  };
  let holding = false; // it has been told to stop in the air
  let lift = 0; // metres per second up or down while it does
  let held = 0; // seconds the brake has been held since it stopped
  let dipSpeed = 0;
  let drop = 0; // metres per second at which it drops off a quay into the water
  let leap = 0; // extra climb speed after the jump, fades out
  // Heavy dragons take their time: crouch and open the wings, then rise on the first strong beats.
  const gather = clamp(0.2 * Math.sqrt(stand), 0.12, 0.7);
  const rising = clamp(0.32 * Math.sqrt(stand), 0.35, 1.2);
  state.gather = gather;
  let aloft = 9; // seconds since the last jump

  function wings(dt, { throttle, climb, boost }) {
    const effort = throttle > 0 || boost || climb > 0 || leap > 2 || state.crouch > 0.1 || state.flare > 0.3 || holding;
    const diving = state.pitch < -0.15 && throttle <= 0 && !boost;
    let beat = 0.62 + 0.38 * Math.min(1.9, state.speed / cruise);
    if (throttle > 0 || boost) beat += 0.35;
    if (climb > 0) beat += 0.25;
    if (throttle < 0) beat -= 0.3;
    const labour = state.landed ? state.crouch : Math.max(state.flare, clamp((3.4 - aloft) / 1.6, 0, 1));
    if (labour > 0.1) beat = Math.max(beat, beat + (hurry - beat) * labour);
    // Hanging in the air is hard work, but steady: deep strokes, no haste.
    if (!state.landed) beat += (Math.max(beat, 1 + (hurry - 1) * 0.5 + 0.2 * Math.max(0, climb)) - beat) * state.hover;
    state.beat = ease(state.beat, clamp(beat, 0.4, 2.8), labour > 0.1 ? 7 : 2.5, dt);
    state.power = ease(state.power, effort ? 1 : 0, 3, dt);
    state.glide = ease(state.glide, effort ? 0 : diving ? 0.9 : throttle < 0 ? 0.35 : 0, 2, dt);
  }

  function onGround(dt, { turn, climb, throttle, boost }, floor, ceiling, rock) {
    const top = boost ? run : walk;
    const wanted = throttle > 0 ? top : throttle < 0 ? -0.4 * walk : 0;
    // Run-out after landing, braking and speeding up all share one honest acceleration.
    state.speed = towards(state.speed, wanted, 0.45 * G * dt);
    state.turnRate = ease(state.turnRate, -turn * 0.75 * agility, 3, dt);
    state.yaw += state.turnRate * dt;
    state.flare = ease(state.flare, 0, 3, dt);
    state.pitch = ease(state.pitch, 0, 2.6, dt);
    state.roll = ease(state.roll, 0, 4, dt);
    state.hover = ease(state.hover, 0, 5, dt);
    holding = false;
    wings(dt, { throttle: 0, climb: 0, boost: false });

    const nx = state.x + Math.sin(state.yaw) * state.speed * dt;
    const nz = state.z + Math.cos(state.yaw) * state.speed * dt;
    // Inside a building keep the head out of the walls.
    const nose = ceiling(state.x, state.z, state.y) < Infinity ? Math.sign(state.speed) * stand * 1.4 : 0;
    const next = Math.max(floor(nx, nz, state.y), nose ? floor(nx + Math.sin(state.yaw) * nose, nz + Math.cos(state.yaw) * nose, state.y) - stand * 0.3 : -Infinity);
    const here = floor(state.x, state.z, state.y);
    if (state.y - here > Math.max(stand * 2, 15)) {
      // What it stood on has fallen from under it, such as a tower or the Wall: it drops, opens its wings and is off.
      Object.assign(state, { y: state.y + stand - state.dip, landed: false, speed: Math.max(state.speed, slow * 0.7), pitch: -0.25, launch: 0.6, crouch: 0, dip: 0 });
      leap = -4;
      dipSpeed = aloft = 0;
      return;
    }
    // A wall is as steep at a run as it is at a walk, so look a fixed way ahead and not one step. Low doors stop big dragons.
    const probe = stand * 0.27 * Math.sign(state.speed);
    const ahead = floor(nx + Math.sin(state.yaw) * probe, nz + Math.cos(state.yaw) * probe, state.y);
    const low = ceiling(state.x, state.z, state.y) === Infinity && ceiling(nx, nz, state.y) - next < stand * 1.25;
    const steep = Math.max(next, ahead) - here > stand * 0.45;
    // Out of the water it heaves itself onto a quay or a pier, if that is not much higher than its back.
    const quay = here < 0 && Math.max(next, ahead) < Math.max(stand * 1.25, 5.5);
    // Up a cliff or a steep shore it climbs with hands and feet; masonry is nothing to hold on to.
    const climbs = state.speed !== 0 && steep && !low && !nose && (quay || rock(nx, nz) && rock(nx + Math.sin(state.yaw) * probe, nz + Math.cos(state.yaw) * probe));
    if (climbs) {
      const reach = Math.max(0.5, stand * 0.08) * Math.sign(state.speed);
      const grade = Math.max(0.6, (floor(state.x + Math.sin(state.yaw) * reach, state.z + Math.cos(state.yaw) * reach, state.y) - here) / Math.abs(reach));
      const most = Math.max(0.12 * walk, (walk * 0.85) / grade);
      state.speed = clamp(state.speed, -most, most);
    }
    state.climbing = ease(state.climbing, climbs ? 1 : 0, 3, dt);
    state.blocked = ((steep && !climbs) || low) && state.speed !== 0;
    if (state.blocked) state.speed = 0;
    else if (here - next > stand * 1.1 && !(next < 0 && here < Math.max(stand * 2, 6))) {
      // Walked over an edge: open the wings and glide away.
      Object.assign(state, { x: nx, z: nz, y: state.y + stand, landed: false, speed: Math.max(state.speed, slow * 0.7), pitch: -0.1 });
      leap = 0;
      return;
    } else {
      state.x = nx;
      state.z = nz;
      const under = floor(nx, nz, state.y);
      // Off a quay into the water it falls, down a slope it follows the ground.
      drop = under < 0 && state.y > 0.3 ? drop + G * dt : 0;
      if (drop) state.y = Math.max(under, state.y - drop * dt);
      else state.y = Math.abs(under - state.y) < 1e-4 ? under : ease(state.y, under, 7, dt);
    }

    // Legs as a damped spring: they give way under the landing and before a jump.
    const w = 2.4 * Math.sqrt(G / stand);
    dipSpeed += (w * w * (state.crouch * stand * 0.3 - state.dip) - 1.5 * w * dipSpeed) * dt;
    state.dip = clamp(state.dip + dipSpeed * dt, -0.08 * stand, 0.42 * stand);

    state.crouch = climb > 0 ? Math.min(1, state.crouch + dt / gather) : Math.max(0, state.crouch - 4 * dt);
    if (state.crouch >= 1) {
      Object.assign(state, { landed: false, y: state.y + stand - state.dip, launch: 1, crouch: 0, touchdown: 0.5, dip: 0 });
      leap = clamp(1.5 * pace, 5, 17);
      dipSpeed = aloft = 0;
    }
  }

  /** How steeply the nose has to point up to clear the ground of the next few seconds, and how soon that matters. */
  const way = { pitch: 0, soon: 0 };
  function lookAhead(floor, ceiling) {
    way.pitch = way.soon = 0;
    const [sin, cos] = [Math.sin(state.yaw), Math.cos(state.yaw)];
    const reach = Math.max(wingspan * 1.2, state.speed * 3.4);
    // Just off the ground, the ground itself is no obstacle yet.
    const room = stand + (stand * 0.3 + 3) * clamp(aloft / 2.5, 0, 1) ** 2 - stand * 0.3 * state.launch;
    // An opening ahead that is wide and high enough for the wings, such as a cave, is a way in and no wall.
    const opens = (d) => [-0.22, 0, 0.22].every((side) => {
      const u = side * wingspan;
      const [x, z] = [state.x + sin * d + cos * u, state.z + cos * d - sin * u];
      const roof = ceiling(x, z, state.y);
      return roof < Infinity && roof - state.y > stand * 0.7 && roof - floor(x, z, state.y) > stand * 2;
    });
    for (let k = 1; k <= 9; k++) {
      const d = reach * (k / 9) ** 1.5;
      if (opens(d)) return;
      const rise = floor(state.x + sin * d, state.z + cos * d, state.y) + room - state.y;
      if (rise <= 0) continue;
      const pitch = Math.atan2(rise, d);
      if (pitch > way.pitch) [way.pitch, way.soon] = [pitch, 1 - d / reach];
    }
    // A wing that would brush the slope beside the dragon lifts it as well.
    for (const side of [-1, 1]) {
      const d = wingspan * 0.4 * side;
      const rise = floor(state.x + cos * d + sin * stand, state.z - sin * d + cos * stand, state.y) - wingspan * 0.06 - state.y;
      if (rise > 0) [way.pitch, way.soon] = [Math.max(way.pitch, Math.min(0.7, rise / (wingspan * 0.12))), 1];
    }
  }

  function inAir(dt, input, land, ceiling) {
    // In the air water counts by its surface, unless the dragon is about to come down in it.
    const bed = land(state.x, state.z, state.y);
    const floor = state.flare > 0.3 && bed < 0 ? land : (x, z, y) => Math.max(0, land(x, z, y));
    const ground = floor(state.x, state.z, state.y);
    const height = state.y - stand - ground;
    const roof = ceiling(state.x, state.z, state.y);
    const { climb, throttle } = input;
    const boost = input.boost && roof === Infinity;
    let { turn } = input;
    if (roof < Infinity) {
      // Keep a wing's length from the wall: a wall on one side only turns the dragon to the other.
      const wall = [-1, 1].map((side) => floor(state.x - Math.cos(state.yaw) * side * wingspan * 0.55, state.z + Math.sin(state.yaw) * side * wingspan * 0.55, state.y) > state.y - stand * 0.5);
      if (wall[0] !== wall[1]) turn = wall[1] ? -1 : 1;
    }
    // Slowing down near the ground, or sinking gently, means landing.
    const landing = height < flareHeight && !boost && climb <= 0 && leap < 2 && (throttle < 0 || (climb < 0 && throttle === 0 && state.speed < cruise * 0.82));
    state.flare = ease(state.flare, landing ? 1 : 0, 2.6, dt);
    // Braked almost to a stop it stays where it is, rears up and holds itself on its wings until it is sent on.
    if (throttle > 0 || boost || state.launch > 0) holding = false;
    else if (throttle < 0 && state.speed < cruise * 0.6) holding = true;
    state.hover = ease(state.hover, holding && !landing ? 1 : 0, 2.4 * Math.sqrt(agility), dt);

    state.turnRate = ease(state.turnRate, -turn * 0.75 * agility, 5, dt);
    state.yaw += state.turnRate * dt;
    // Rising ground ahead: go up in good time, unless the dragon is meant to come down there.
    if (roof === Infinity && !landing && !holding && !(throttle < 0) && !(climb < 0 && height < flareHeight)) lookAhead(floor, ceiling);
    else way.pitch = way.soon = 0;
    const over = way.pitch > 0.03 ? Math.min(1.2, way.pitch * 1.12 + 0.05) : -Infinity;
    const lifting = over > climb * 0.65;
    aloft += dt;
    state.launch = Math.max(0, state.launch - dt / rising);
    const settled = 1 - 0.8 * state.launch;
    // Low over deep water the feet come down and touch it.
    state.skim = ease(state.skim, bed <= 0 && !landing && height < stand * 0.9 && climb <= 0 && !state.launch ? 1 : 0, 3, dt);
    const low = stand * (1 - 0.3 * state.skim);
    // It rears up to brake and comes level again before the tail would touch.
    const rear = 0.2 + 0.38 * clamp(height / (stand * 1.6), 0, 1);
    // Braking lifts the nose more and more, until the body hangs below the wings.
    const upright = holding ? UPRIGHT : throttle < 0 ? 0.5 * clamp((cruise * 1.1 - state.speed) / (cruise * 0.5), 0, 1) : -Infinity;
    state.pitch = ease(state.pitch, landing ? rear : holding ? upright : Math.max(climb * 0.65, upright, over, state.launch > 0 ? 0.45 * state.launch : -Infinity), (2.2 + (lifting ? 3.5 * way.soon : 0)) * agility * settled, dt);
    state.roll = ease(state.roll, turn * 0.6 * (1 - 0.7 * Math.max(state.flare, state.hover)), 2.5 * agility, dt);

    if (landing) {
      // Out of the air it comes down almost where it hangs, a step or two ahead.
      const goal = holding ? clamp(state.speed, touchdownSpeed * 0.4, touchdownSpeed) : touchdownSpeed;
      state.speed = towards(state.speed, goal, Math.max(12, state.speed * 1.35) * dt);
    } else if (holding) state.speed = ease(state.speed, 0, 1.5, dt);
    else {
      const top = boost ? dash : fast;
      const push = state.speed < top ? 1 : 0;
      const k = cruise / 55;
      state.speed += ((throttle > 0 ? throttle * 28 * push : throttle * Math.max(30, (state.speed / k) * 0.5)) + (boost ? 45 * push : 0) - Math.sin(state.pitch) * (lifting ? 12 : throttle < 0 ? 6 : 22)) * k * dt;
      if (!throttle && !boost) state.speed = ease(state.speed, cruise, 0.25, dt);
      // Strong wingbeats carry it up a mountainside.
      if (lifting && state.speed < cruise * 0.69) state.speed = Math.min(cruise * 0.69, state.speed + 26 * k * dt);
      if (state.launch > 0) state.speed = Math.max(state.speed, Math.min(slow, state.speed + 18 * dt));
      else if (state.speed < slow && state.hover < 0.15) state.speed = Math.min(slow, Math.max(state.speed, Math.min(slow, touchdownSpeed) * 0.8) + 30 * k * dt);
      state.speed = clamp(state.speed, 0, Math.max(top, ease(state.speed, top, 1.5, dt)));
      // Under a roof there is no room to race: circle slowly.
      const hall = Math.min(INDOORS, cruise * 0.8);
      if (roof < Infinity && state.speed > hall) state.speed = ease(state.speed, hall, 3, dt);
    }

    leap *= Math.exp(-1.1 * dt);
    // Flying follows the nose; the flare sinks on beating wings, softer the closer the ground is.
    const cushion = -Math.min(plunge, Math.sqrt(settle * settle + 2 * brake * Math.max(0, height)));
    // In the air on the spot: up and down on the wings alone. Holding the brake on means going down to land, after a
    // moment high up and at once lower down.
    held = holding && throttle < 0 && climb <= 0 ? held + dt : 0;
    const patience = 0.4 + 0.9 * clamp((height - flareHeight) / (flareHeight * 2), 0, 1);
    const wish = climb > 0 ? cruise * 0.3 * climb : climb < 0 ? cruise * 0.32 * climb : held > patience ? -plunge : 0;
    lift = holding ? ease(lift, wish, 2.2, dt) : 0;
    // The legs push for a moment before the jump has its full speed.
    const push = state.launch > 0 ? clamp(((1 - state.launch) * rising) / (gather * 0.6), 0, 1) : 1;
    const climbing = Math.sin(state.pitch) * state.speed + leap * push * push * (3 - 2 * push);
    const level = climbing + (Math.max(lift, cushion) - climbing) * state.hover;
    const vertical = level + (cushion - level) * state.flare;
    state.sink = Math.max(0, -vertical);

    let ahead = Math.cos(state.pitch) * state.speed * dt;
    let nx = state.x + Math.sin(state.yaw) * ahead;
    let nz = state.z + Math.cos(state.yaw) * ahead;
    // Room for the wings under the roof, as far as the building is high enough for it.
    const top = roof - Math.max(stand * 0.8, Math.min(wingspan * 0.3, (roof - ground) * 0.4));
    const indoors = top < Infinity;
    let below = floor(nx, nz, state.y);
    const reach = Math.max(stand * 3, wingspan * 0.35);
    const nose = indoors ? floor(nx + Math.sin(state.yaw) * reach, nz + Math.cos(state.yaw) * reach, state.y) : below;
    // How steep the way is, measured over a few metres so that one pebble is not a wall.
    const stride = Math.max(4, ahead);
    const steep = (floor(state.x + Math.sin(state.yaw) * stride, state.z + Math.cos(state.yaw) * stride, state.y) - ground) / stride;
    state.blocked = (indoors || steep > WALL) && Math.max(below, nose) + stand - state.y > Math.max(stand * 1.2, 6);
    if (state.blocked && indoors) {
      // Nowhere to climb to: slow down and swing round along the wall.
      state.speed = ease(state.speed, touchdownSpeed, 3, dt);
      state.turnRate = (turn > 0 ? -1 : 1) * 1.1 * agility;
      state.yaw += state.turnRate * dt;
      state.pitch = ease(state.pitch, 0, 4, dt);
      state.y = Math.max(ground + stand, Math.min(top, state.y + vertical * dt));
      return wings(dt, { throttle: 0, climb: 1, boost: false });
    }
    if (state.blocked) {
      // A wall: brake against it and climb until the way is free.
      state.speed = ease(state.speed, touchdownSpeed, 4, dt);
      state.pitch = ease(state.pitch, 0.9, 4, dt);
      state.y += (22 + stand) * dt;
      return wings(dt, { throttle: 0, climb: 1, boost: false });
    }
    const touching = !indoors && steep > 0.08 && below + stand * (1 - 0.5 * state.launch) > state.y + vertical * dt;
    if (touching) {
      // Against a slope the way goes along it, never into it.
      ahead /= Math.hypot(1, steep);
      nx = state.x + Math.sin(state.yaw) * ahead;
      nz = state.z + Math.cos(state.yaw) * ahead;
      below = floor(nx, nz, state.y);
      const wishes = throttle > 0 || climb > 0 || boost;
      if (!wishes || throttle < 0) {
        // Nobody asks to go on: throw the wings open, get the feet forward and settle on the mountain.
        state.flare = ease(state.flare, 1, 7, dt);
        state.speed = ease(state.speed, touchdownSpeed * 0.7, 3.2, dt);
        if (state.speed < touchdownSpeed * 1.5) {
          dipSpeed = 0.5 * pace;
          Object.assign(state, { x: nx, z: nz, y: below, landed: true, launch: 0, dip: 0, crouch: 0, touchdown: 0.6 });
          leap = 0;
          return;
        }
      } else state.pitch = ease(state.pitch, Math.min(1.2, Math.atan(steep) + 0.12), 6, dt);
      Object.assign(state, { x: nx, z: nz, y: below + stand });
      return wings(dt, { throttle: 1, climb: 1, boost: false });
    }
    state.x = nx;
    state.z = nz;
    state.y = Math.min(2500, state.y + vertical * dt);
    if (state.y > top) {
      state.y = Math.max(below + stand, top, state.y - 40 * dt);
      state.pitch = Math.min(state.pitch, 0);
    }

    if (state.y < below + low) {
      if (landing && state.speed < Math.max(cruise * 0.65, touchdownSpeed * 1.4)) {
        dipSpeed = Math.min(state.sink + 0.4 * pace, 1.2 * pace);
        Object.assign(state, { landed: true, launch: 0, y: below, dip: 0, crouch: 0, touchdown: clamp(0.35 + state.sink / 8, 0, 1) });
        leap = 0;
        return;
      }
      // Too fast to land: skim the surface.
      state.y = Math.min(below + low, state.y + (state.launch > 0 ? 6 : 50) * dt);
      if (state.pitch < 0) state.pitch = ease(state.pitch, 0, 14, dt);
    }
    wings(dt, input);
  }

  function update(dt, { turn = 0, climb = 0, throttle = 0, boost = false } = {}, floor, ceiling = () => Infinity, rock = () => false) {
    state.touchdown = 0; // 0..1 for the one frame in which the feet hit or leave the ground
    (state.landed ? onGround : inAir)(dt, { turn, climb, throttle, boost }, floor, ceiling, rock);
    state.hip = state.landed ? state.y + stand - state.dip : state.y;
    return state;
  }

  return { state, update, stand, walk, run, cruise, fast, dash };
}
