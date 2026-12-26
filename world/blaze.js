// Buildings on fire. What a dragon breathes on catches where it was hit; from there the flames run along the eaves and
// up the roof, pass to the next house with the wind, and in the end the house comes down as a black heap that smokes for
// a while. Great buildings lose their roof and keep their walls, bare stone only turns black.
// ruins.js knows the buildings and takes them down; the flames themselves are drawn by fire.js.
const MOST = 80; // buildings on fire at once
const EMBERS = 90; // heaps that still smoulder

export function createBlaze({ buildings, burn, ignite, spark, puffSmoke, warm, random, wind }) {
  const fires = new Map(); // body -> fire
  const heaps = []; // { x, z, y, r, t, lasts, spots }
  const between = (a, b) => a + (b - a) * random();

  /** `x, z`: where it was hit. `vigour`: how many houses further it may run. */
  function light(body, x, z, vigour) {
    const ruins = buildings();
    const known = fires.get(body);
    if (known) {
      known.vigour = Math.max(known.vigour, vigour);
      return;
    }
    if (body.gone || body.gutted || body.char > 0.8 || fires.size >= MOST) return;
    const fuel = ruins.fuel(body);
    if (!fuel) return;
    const area = body.hw * body.hd * 4;
    const [dx, dz] = [x - body.x, z - body.z];
    const from = [Math.max(-1, Math.min(1, (dx * body.ux + dz * body.uz) / body.hw)), Math.max(-1, Math.min(1, (dx * body.vx + dz * body.vz) / body.hd))];
    const tall = Math.min(body.high, body.hi - body.lo);
    const count = Math.round(Math.max(8, Math.min(fuel < 1 ? 64 : 34, 5 + Math.sqrt(area) * 1.25)));
    const spots = Array.from({ length: count }, (_, k) => {
      // Half of them on the roof, the others at the walls, where the windows are.
      const roof = fuel < 1 || k % 2 === 0;
      let [u, v] = [between(-0.9, 0.9), between(-0.9, 0.9)];
      let up = 1;
      if (!roof) {
        if (random() < body.hw / (body.hw + body.hd)) v = random() < 0.5 ? -1.04 : 1.04;
        else u = random() < 0.5 ? -1.04 : 1.04;
        up = between(0.12, 0.85);
      }
      const way = Math.hypot((u - from[0]) * body.hw, (v - from[1]) * body.hd) + (1 - up) * tall * 0.3;
      return { u, v, up, roof, s: random(), late: way / 2.4 + random() * 2 };
    });
    const late = Math.max(...spots.map((s) => s.late));
    fires.set(body, { body, fuel, vigour, spots, t: 0, late, lasts: late + (fuel < 1 ? 26 : 15) + 9 * random() + Math.min(14, area * 0.03), stripped: false, big: Math.min(8.5, 2.6 + Math.sqrt(area) * 0.22) * (fuel < 1 ? 1.15 : 1) });
  }

  /** Something hot of that size is at a point: `heat` 0..1. */
  function touch(x, y, z, size, heat, vigour = 5) {
    const ruins = buildings();
    ruins?.near(x, z, size * 0.4, (body) => {
      if (y - size * 0.55 > body.hi + 5 || y + size * 0.5 < body.lo) return;
      if (ruins.fuel(body)) {
        if (random() < heat) light(body, x, z, vigour);
      } else {
        // Stone turns black, a great tower slower than a hut; ruins.js paints only steps one can see, so the heat is summed here.
        const face = (body.hw + body.hd) * 4 * Math.min(60, body.high);
        body.heat = Math.min(0.72, Math.max(body.heat ?? 0, body.char) + (heat * size * size * 0.22) / Math.max(60, face));
        ruins.char(body, body.heat);
      }
    });
  }

  const place = ({ x, z, ux, uz, vx, vz, hw, hd }, u, v) => [x + ux * u * hw + vx * v * hd, z + uz * u * hw + vz * v * hd];
  /** Darkens the ground under and round a body. */
  function scorch(body, glow) {
    const r = Math.hypot(body.hw, body.hd) + 4;
    const C = burn.CELL;
    for (let i = Math.floor((body.x - r) / C); i <= (body.x + r) / C; i++) {
      for (let j = Math.floor((body.z - r) / C); j <= (body.z + r) / C; j++) {
        if (!burn.inside(i, j)) continue;
        const [dx, dz] = [(i + 0.5) * C - body.x, (j + 0.5) * C - body.z];
        const out = Math.max(Math.abs(dx * body.ux + dz * body.uz) - body.hw, Math.abs(dx * body.vx + dz * body.vz) - body.hd);
        const black = Math.min(0.95, 0.95 - out * 0.2 + 0.25 * (random() - 0.5));
        if (black > burn.burnt(i, j)) burn.set(i, j, black, out < 0 ? glow : 0);
      }
    }
  }

  function step(tick) {
    const ruins = buildings();
    if (!ruins) return;
    for (const [body, fire] of fires) {
      fire.t += tick;
      const { t, lasts, fuel, spots, vigour } = fire;
      const share = t / lasts;
      const area = body.hw * body.hd * 4;
      if (body.gone || share >= 1 || !body.region.surface) {
        fires.delete(body);
        if (!body.gone && fuel === 1) {
          ruins.burnDown(body);
          scorch(body, 0.8);
          for (let k = 0; k < 24; k++) spark(...sparkAt(body, body.floor + body.high * random()), 0.24, 11);
          for (let k = 0; k < 5; k++) puffSmoke(body.x + between(-1, 1) * body.hw, body.floor + 2, body.z + between(-1, 1) * body.hd, 7 + Math.sqrt(area) * 0.3, 0.6, 10 + 6 * random(), 2);
        }
        if (heaps.length >= EMBERS) heaps.shift();
        const on = fuel === 1 || body.gone ? body.floor + 0.6 : body.hi + 0.3;
        heaps.push({ body, y: on, t: 0, lasts: 20 + 22 * random(), spots: Array.from({ length: Math.round(3 + Math.sqrt(area) * 0.35) }, () => [between(-0.85, 0.85), between(-0.85, 0.85), random()]) });
        continue;
      }
      // It blackens in steps, for that touches every piece of it.
      if (Math.floor(t * 1.4) !== Math.floor((t - tick) * 1.4)) ruins.char(body, Math.min(fuel === 1 ? 0.93 : 0.8, share ** 0.8 * 1.35));
      if (!fire.stripped && share > 0.3) {
        fire.stripped = true;
        ruins.strip(body);
        scorch(body, 0);
      }
      if (fuel < 1 && share > 0.62 && !body.gutted) ruins.gut(body);
      const lit = Math.min(1, t / 6) * Math.min(1, (1 - share) * 5);
      if (random() < lit * (0.35 + area * 0.0012)) spark(...sparkAt(body, body.hi + 2 * random()), 0.22, 9);
      if (random() < lit * tick * Math.min(1.5, 0.5 + area * 0.0025)) puffSmoke(...sparkAt(body, body.hi + 2), 5 + Math.sqrt(area) * 0.28 * (0.7 + 0.6 * random()), 0.75, 13 + 8 * random(), 2);
      if (random() < 0.25) warm(...place(body, between(-1.6, 1.6), between(-1.6, 1.6)), 6 + Math.sqrt(area) * 0.4, 0.2);
      if (share < 0.2 || share > 0.9 || vigour < 1) continue;
      // Embers fly to the grass, the trees and the next roof, mostly with the wind.
      if (random() < 0.1) ignite(...place(body, between(-1.5, 1.5), between(-1.5, 1.5)), 4);
      if (random() < 0.085) {
        const a = random() * 6.283;
        const [wx, wz] = [Math.cos(a) + wind[0] * 0.9, Math.sin(a) + wind[1] * 0.9];
        const [px, pz] = place(body, Math.max(-1, Math.min(1, (wx * body.ux + wz * body.uz) * 1.3)), Math.max(-1, Math.min(1, (wx * body.vx + wz * body.vz) * 1.3)));
        const far = between(1, 11);
        ruins.near(px + wx * far, pz + wz * far, 2.5, (next) => next !== body && Math.abs(next.floor - body.floor) < 14 && random() < 0.6 && light(next, px + wx * far, pz + wz * far, vigour - 1));
      }
    }
    for (let n = heaps.length - 1; n >= 0; n--) {
      const heap = heaps[n];
      if ((heap.t += tick) > heap.lasts) heaps.splice(n, 1);
      else if (random() < tick * 0.32 * (1 - heap.t / heap.lasts)) puffSmoke(...sparkAt(heap.body, heap.y + 1), 3 + 3 * random(), 0.42, 10 + 6 * random());
    }
  }
  const sparkAt = (body, y) => {
    const [x, z] = place(body, between(-0.9, 0.9), between(-0.9, 0.9));
    return [x, y, z];
  };

  /** Calls `put(x, y, z, tall, wide, power, seed)` for every flame. */
  function flames(put) {
    for (const [body, { spots, t, lasts, big, fuel }] of fires) {
      const ends = Math.min(1, (lasts - t) * 0.35);
      const tall = Math.min(body.high, body.hi - body.lo);
      for (const { u, v, up, roof, s, late } of spots) {
        const power = Math.min(1, (t - late) * 0.55) * ends;
        if (power <= 0) continue;
        const [x, z] = place(body, u, v);
        // Along the ridge they burn higher than at the eaves.
        const y = roof ? body.hi - 0.4 + (body.gutted ? 0 : Math.min(7, Math.min(body.hw, body.hd) * 1.1) * (1 - Math.min(Math.abs(u) * (body.hw < body.hd ? 1 : 0) + Math.abs(v) * (body.hw < body.hd ? 0 : 1), 1))) : body.hi - tall * (1 - up);
        // Low wide ones that run into each other, and a few that shoot up.
        const shoots = roof && s > 0.72 ? 1.7 : 1;
        put(x, y - (roof ? big * 0.16 : 0), z, big * (roof ? 1.2 : 0.72) * (0.6 + 0.6 * s) * shoots, big * (roof ? 1.25 : 0.55) * (0.75 + 0.5 * ((s * 7) % 1)), power, s, fuel);
      }
    }
    for (const { body, y, t, lasts, spots } of heaps) {
      for (const [u, v, s] of spots) {
        const power = Math.min(1, t) * Math.max(0, 1 - t / (lasts * (0.35 + 0.65 * s)));
        if (power <= 0) continue;
        const [x, z] = place(body, u, v);
        put(x, y, z, 1.4 + 1.5 * s, 1.5 + s, power, s, 0.2);
      }
    }
  }

  return {
    touch,
    step,
    flames,
    get burning() {
      return fires.size;
    },
    /** The fires themselves: { body, fuel, ... }. */
    fires: () => fires.values(),
    get busy() {
      return fires.size + heaps.length > 0;
    },
  };
}
