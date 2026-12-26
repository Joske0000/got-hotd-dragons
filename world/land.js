// The shared land between the regions: coasts, mountains, rivers, lakes and climate, worked out from map.json.
// Pure maths without THREE, so the page, its workers and the tests all get exactly the same ground.
// Water level is 0; below 0 is sea, lake or river. Regions sit in it like stones in a ring: inside a region its own
// terrain counts, and round it the two blend into each other. A terrain with a `join` function is different: it is
// handed the natural height of the land there and only adds to it, so it needs no seam at all.
import { createWall } from './wall.js';
import { createRandom } from '../kings-landing/shared/kit.js';
import { TREE } from '../kings-landing/shared/species.js';
import { fieldAt } from './fields.js';

const KM = 1000;
const CELL = 300; // metres between the points of the coarse fields
const SEAT = 1600; // metres over which a region blends into the land round it

export const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/** Gradient noise, about -1..1. Unlike noise from plain grid values it leaves no squares on the ground. */
export function createNoise(seed) {
  const random = createRandom(seed);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const table = Uint8Array.from({ length: 512 }, (_, i) => order[i & 255]);
  const gx = Float64Array.from({ length: 256 }, (_, i) => Math.cos((i / 256) * Math.PI * 2));
  const gz = Float64Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * Math.PI * 2));
  return (x, z) => {
    const i = Math.floor(x);
    const j = Math.floor(z);
    const u = x - i;
    const v = z - j;
    const a = table[(i & 255) + table[j & 255]];
    const b = table[((i + 1) & 255) + table[j & 255]];
    const c = table[(i & 255) + table[(j + 1) & 255]];
    const d = table[((i + 1) & 255) + table[(j + 1) & 255]];
    const s = u * u * u * (u * (u * 6 - 15) + 10);
    const t = v * v * v * (v * (v * 6 - 15) + 10);
    const top = mix(gx[a] * u + gz[a] * v, gx[b] * (u - 1) + gz[b] * v, s);
    const low = mix(gx[c] * u + gz[c] * (v - 1), gx[d] * (u - 1) + gz[d] * (v - 1), s);
    return mix(top, low, t) * 1.45;
  };
}

const toLine = (px, pz, ax, az, bx, bz) => {
  const t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return [Math.hypot(px - ax - (bx - ax) * t, pz - az - (bz - az) * t), t];
};

/**
 * @param map parsed map.json
 * @param seats regions already built: { origin, half_size, outworks?, place, terrain: { getHeight, join?, paint?, bare? } }
 */
export function createLand(map, seats = []) {
  const noise = createNoise(map.seed);
  const HALF = map.half_size_km * KM;
  const N = Math.round((HALF * 2) / CELL) + 1;

  // ---------- Coarse fields: inland distance, mountains, forest, dryness ----------
  const fields = new Float32Array(N * N * 4);
  {
    const inland = new Float32Array(N * N).fill(1e9);
    const inside = new Uint8Array(N * N);
    const at = (i) => i * CELL - HALF;
    const cellOf = (v) => (v + HALF) / CELL;
    const outline = (points, land) => {
      for (let k = 0; k < points.length; k++) {
        const [ax, az] = points[k].map((v) => v * KM);
        const [bx, bz] = points[(k + 1) % points.length].map((v) => v * KM);
        // Every row crossed by this edge flips from outside to inside, or back.
        const low = Math.max(0, Math.ceil(cellOf(Math.min(az, bz))));
        for (let j = low; j < N && at(j) < Math.max(az, bz); j++) {
          const x = ax + ((at(j) - az) / (bz - az)) * (bx - ax);
          for (let i = Math.max(0, Math.ceil(cellOf(x))); i < N; i++) inside[j * N + i] ^= land;
        }
        for (let j = 0, n = 0; j < N; j++) {
          for (let i = 0; i < N; i++, n++) {
            const dx = Math.max(Math.min(ax, bx) - at(i), at(i) - Math.max(ax, bx), 0);
            const dz = Math.max(Math.min(az, bz) - at(j), at(j) - Math.max(az, bz), 0);
            if (dx * dx + dz * dz < inland[n] * inland[n]) inland[n] = Math.min(inland[n], toLine(at(i), at(j), ax, az, bx, bz)[0]);
          }
        }
      }
    };
    for (const points of [...map.coasts, ...map.lakes]) outline(points, 1);
    const patches = (list, x, z) => {
      let best = 0;
      for (const [cx, cz, r] of list) best = Math.max(best, 1 - smooth(0.55, 1.15, Math.hypot(x - cx * KM, z - cz * KM) / (r * KM)));
      return best;
    };
    for (let j = 0, n = 0; j < N; j++) {
      for (let i = 0; i < N; i++, n++) {
        const [x, z] = [at(i), at(j)];
        let mountain = 0;
        for (const { line, width_km, height } of map.ranges) {
          for (let k = 1; k < line.length; k++) {
            const [d] = toLine(x, z, line[k - 1][0] * KM, line[k - 1][1] * KM, line[k][0] * KM, line[k][1] * KM);
            mountain = Math.max(mountain, height * (1 - smooth(0, width_km * KM, d)));
          }
        }
        fields[n * 4] = inside[n] ? inland[n] : -inland[n];
        fields[n * 4 + 1] = mountain;
        fields[n * 4 + 2] = patches(map.forests, x, z);
        fields[n * 4 + 3] = patches(map.drylands, x, z);
      }
    }
  }
  const field = [0, 0, 0, 0];
  const weigh = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];
  function readFields(x, z) {
    const u = Math.min(N - 3, Math.max(1, (x + HALF) / CELL));
    const v = Math.min(N - 3, Math.max(1, (z + HALF) / CELL));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [wu, wv] = [weigh(u - i), weigh(v - j)];
    field[0] = field[1] = field[2] = field[3] = 0;
    for (let b = 0; b < 4; b++) {
      for (let a = 0; a < 4; a++) {
        const w = wu[a] * wv[b];
        const n = ((j + b - 1) * N + i + a - 1) * 4;
        field[0] += fields[n] * w;
        field[1] += fields[n + 1] * w;
        field[2] += fields[n + 2] * w;
        field[3] += fields[n + 3] * w;
      }
    }
  }

  // ---------- Rivers: exact distances, looked up in squares of 2 km ----------
  const BLOCK = 2000;
  const REACH = 2600;
  const courses = new Map();
  for (const { line, width, source } of map.rivers) {
    for (let k = 1; k < line.length; k++) {
      const [ax, az, bx, bz] = [...line[k - 1], ...line[k]].map((v) => v * KM);
      // Rivers that spring in the hills narrow towards their last point.
      const [w0, w1] = source ? [1 - (k - 1) / (line.length - 1), 1 - k / (line.length - 1)] : [1, 1];
      const piece = [ax, az, bx, bz, (width / 2) * mix(0.12, 1, w0), (width / 2) * mix(0.12, 1, w1)];
      for (let i = Math.floor((Math.min(ax, bx) - REACH) / BLOCK); i * BLOCK < Math.max(ax, bx) + REACH; i++) {
        for (let j = Math.floor((Math.min(az, bz) - REACH) / BLOCK); j * BLOCK < Math.max(az, bz) + REACH; j++) {
          const key = i * 4096 + j;
          if (courses.has(key)) courses.get(key).push(piece);
          else courses.set(key, [piece]);
        }
      }
    }
  }
  /** Metres to the nearest river bank, negative on the river. */
  function toRiver(x, z) {
    let best = REACH;
    for (const [ax, az, bx, bz, r0, r1] of courses.get(Math.floor(x / BLOCK) * 4096 + Math.floor(z / BLOCK)) ?? []) {
      const [d, t] = toLine(x, z, ax, az, bx, bz);
      best = Math.min(best, d - mix(r0, r1, t));
    }
    return Math.min(best, REACH);
  }

  const layers = (x, z, count) => {
    let sum = 0;
    let size = 0.5;
    for (let k = 0; k < count; k++) {
      sum += noise(x + k * 17.3, z - k * 9.1) * size;
      // Each layer is turned, so no direction of the grid ever adds up.
      [x, z] = [x * 1.62 + z * 1.18, z * 1.62 - x * 1.18];
      size *= 0.5;
    }
    return sum;
  };
  const ridges = (x, z) => {
    let sum = 0;
    let size = 0.55;
    let carry = 1;
    for (let k = 0; k < 5; k++) {
      const n = (1 - Math.min(1, Math.abs(noise(x - k * 11.7, z + k * 5.3)))) ** 2;
      sum += n * size * carry;
      carry = Math.min(1, n * 1.5);
      [x, z] = [x * 1.66 + z * 1.2, z * 1.66 - x * 1.2];
      size *= 0.4;
    }
    return sum;
  };

  // How far outside the nearest region a point is; 0 inside.
  const seatAt = { seat: null, distance: Infinity };
  function findSeat(x, z) {
    seatAt.seat = null;
    seatAt.distance = Infinity;
    for (const seat of seats) {
      const dx = Math.max(0, Math.abs(x - seat.origin[0]) - seat.half_size[0]);
      const dz = Math.max(0, Math.abs(z - seat.origin[1]) - seat.half_size[1]);
      let d = Math.hypot(dx, dz);
      if (seat.outworks && d > 0) {
        // A part of the region outside its square, such as the volcano of Dragonstone.
        const [x0, z0, x1, z1] = seat.outworks;
        const [lx, lz] = [x - seat.origin[0], z - seat.origin[1]];
        d = Math.min(d, Math.hypot(Math.max(0, x0 - lx, lx - x1), Math.max(0, z0 - lz, lz - z1)));
      }
      if (d < seatAt.distance) [seatAt.seat, seatAt.distance] = [seat, d];
    }
  }

  /** 0..1, how much of a marsh a point is: flat ground between countless pools. */
  function marsh(x, z) {
    let best = 0;
    for (const [cx, cz, r] of map.marshes) {
      const d = Math.hypot(x - cx * KM, z - cz * KM) / (r * KM);
      if (d < 1.5) best = Math.max(best, 1 - smooth(0.55, 1.2, d + 0.25 * noise(x / 1500, z / 1500 + 80)));
    }
    return best;
  }

  /**
   * Sand in the dry south: long dunes across the wind with a gentle side to the west and a steep one to the east,
   * smaller ones on their backs, and hollows between.
   */
  function dunes(x, z) {
    const run = x * 0.93 - z * 0.37;
    const wide = x * 0.37 + z * 0.93;
    const wave = (size, bend, seed) => {
      const at = (run + noise(wide / (size * 2.2) + seed, run / (size * 5)) * size * bend) / size;
      const t = at - Math.floor(at);
      // The crest is sharp, the hollow is round.
      return t < 0.74 ? smooth(0, 0.98, t) / smooth(0, 0.98, 0.74) : (1 - (t - 0.74) / 0.26) ** 1.5;
    };
    const tall = 0.35 + 0.65 * smooth(-0.35, 0.4, noise(x / 1900 + 9, z / 1900));
    return tall * (27 * wave(430, 0.95, 3) * (0.55 + 0.45 * noise(wide / 520, run / 900) + 0.25) + 4.5 * wave(96, 0.8, 17)) * 0.9;
  }

  /** 0..1, how rocky the coast is: cliffs, shingle and stacks where it is 1, sand where it is 0. */
  const rocky = (x, z) => smooth(0.02, 0.3, noise(x / 5200 + 3, z / 5200));
  /** 0..1, how close a volcano is, between `from` and `to` times its width; the rock of its whole island is dark. */
  const ashen = (x, z, from = 1.9, to = 2.4) => {
    let v = 0;
    for (const { at, width_km } of map.volcanoes) v = Math.max(v, 1 - smooth(from, to, Math.hypot(x - at[0] * KM, z - at[1] * KM) / (width_km * KM)));
    return v;
  };
  const roll = (a, b, k) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7 + map.seed) * 43758.5453;
    return v - Math.floor(v);
  };
  /** Height of the cliffs above the beach `inland` metres from the shore: coves and buttresses, with ledges in them. */
  function cliffs(x, z, inland, much) {
    const edge = inland + 44 * noise(x / 150, z / 150) + 20 * noise(x / 52 + 5, z / 52) + 8 * (1 - 2 * Math.abs(noise(x / 21, z / 21 + 9)));
    const t = Math.min(1, Math.max(0, (edge - 16) / (30 + 16 * noise(x / 200, z / 200 + 31)))) * smooth(0, 5, inland);
    if (t === 0) return 0;
    const tall = 42 * (0.85 + 0.75 * noise(x / 520 + 11, z / 520)) * much;
    if (t === 1) return tall;
    // Hard layers stand out as ledges, at heights that wander along the coast.
    const at = t * 3.4 + 0.7 * noise(x / 120, z / 120 + 17);
    const step = Math.floor(at);
    const ledged = (step + smooth(0.12, 0.78, at - step) - 0.7 * noise(x / 120, z / 120 + 17)) / 3.4;
    return tall * Math.min(1, Math.max(0, mix(t, ledged, 0.75 * smooth(0, 0.12, t) * smooth(1, 0.88, t))));
  }
  /** Rocks that the sea has cut off from a rocky coast; `bed` is the height of the sea floor there. */
  let standing = true;
  function stacks(x, z, inland, bed, much) {
    if (!standing || much < 0.35 || inland > -10 || inland < -130) return bed;
    const SIZE = 74;
    const [i, j] = [Math.floor(x / SIZE), Math.floor(z / SIZE)];
    if (roll(i, j, 1) > 0.4 * much) return bed;
    const r = 4 + 9 * roll(i, j, 2) ** 1.6;
    const [dx, dz] = [x - (i + 0.3 + 0.4 * roll(i, j, 3)) * SIZE, z - (j + 0.3 + 0.4 * roll(i, j, 4)) * SIZE];
    const d = Math.hypot(dx * (0.8 + 0.5 * roll(i, j, 5)), dz) + 2.6 * noise(x / 9, z / 9) + 1.1 * noise(x / 3.7, z / 3.7);
    if (d > r * 1.7) return bed;
    const top = (r * (0.8 + 1.7 * roll(i, j, 6)) + 2 * noise(x / 6, z / 6 + 40)) * smooth(-10, -24, inland) * smooth(-130, -100, inland);
    return Math.max(bed, mix(bed, top, 0.85 * smooth(r * 1.12, r * 0.62, d) + 0.15 * smooth(r * 1.7, r, d)));
  }
  const ridge = (x, z) => (1 - Math.min(1, Math.abs(noise(x, z)))) ** 2 - 0.45;

  /** The open land, before building sites and regions are set into it. */
  function shape(x, z, wild) {
    const bend = 0.12 + 0.88 * wild;
    const wx = x + (noise(x / 5200, z / 5200) * 1500 + noise(x / 1700 + 7, z / 1700) * 520 + noise(x / 520, z / 520 + 3) * 110) * bend;
    const wz = z + (noise(x / 5200 + 31, z / 5200) * 1500 + noise(x / 1700, z / 1700 + 23) * 520 + noise(x / 520 + 13, z / 520) * 110) * bend;
    readFields(wx, wz);
    const [inland, mountain] = field;
    const much = inland > -140 ? rocky(x, z) * wild : 0;
    // Off a rocky coast the water is deep sooner.
    if (inland <= 0) return stacks(x, z, inland, Math.max(-45, inland * (0.07 + 0.07 * much * smooth(0, -60, inland))), much);
    const cliff = much > 0 ? cliffs(x, z, inland, much) : 0;
    const rolling = (30 + 45 * smooth(-0.3, 0.6, noise(x / 9000, z / 9000 + 40))) * (layers(x / 2300, z / 2300, 5) + 0.5) * smooth(60, 1700, inland);
    let h = 3 * smooth(0, 60, inland) + 7 * smooth(60, 900, inland) + 16 * smooth(800, 7000, inland) + cliff + rolling * (0.12 + 0.88 * wild);
    if (mountain > 1) {
      const rise = mountain * smooth(100, 2600, inland) * (0.22 + 0.95 * ridges(x / 3600, z / 3600));
      h += rise;
      // High up frost has broken the slopes into ribs and gullies.
      const broken = smooth(170, 620, rise) * wild;
      if (broken > 0) h += broken * (115 * ridge(x / 640 + 3, z / 640) + 46 * ridge(x / 210, z / 210 + 8) + 15 * ridge(x / 71 + 5, z / 71));
    }
    if (field[3] > 0.05) h += field[3] * smooth(200, 1200, inland) * dunes(x, z);
    for (const { at, width_km, height, crater } of map.volcanoes) {
      const d = Math.hypot(wx - at[0] * KM, wz - at[1] * KM);
      if (d > width_km * KM) continue;
      const cone = height * (1 - d / (width_km * KM)) ** 1.5 * (0.86 + 0.28 * ridges(x / 1500, z / 1500));
      const rim = height * (1 - crater / (width_km * KM)) ** 1.5;
      h += d < crater ? mix(rim * 0.62, cone, smooth(crater * 0.45, crater, d)) : cone;
    }
    const wet = marsh(x, z);
    if (wet > 0) h = mix(h, 1.1 + 3.4 * layers(x / 330, z / 330, 4), wet * smooth(0, 300, inland));
    const river = toRiver(x + (wx - x) * 0.6 * wild, z + (wz - z) * 0.6 * wild);
    if (river < REACH) {
      const valley = Math.min(REACH, 160 + h * 2.2);
      h = river <= 0 ? -7 * smooth(0, 45, -river) : Math.min(h, mix(2.6 * smooth(0, 28, river), h, smooth(10, valley, river)));
    }
    return h;
  }

  const wildness = () => (seatAt.seat?.terrain.join ? 1 : smooth(0, SEAT * 2.5, seatAt.distance));
  /**
   * The region whose ground is drawn here with that of the land, if any. Regions with `join` change the natural ground,
   * those with `paint` alone (King's Landing) bring heights of their own.
   */
  const guest = () => {
    const { seat, distance } = seatAt;
    return seat && ((seat.terrain.join && distance < SEAT) || (seat.terrain.paint && distance === 0)) ? seat : null;
  };
  for (const seat of seats) seat.terrain.join?.((x, z) => shape(x + seat.origin[0], z + seat.origin[1], 1));
  // Building sites for places still to come: level ground with a gentle rim.
  const sites = map.places.filter((place) => !seats.some((seat) => seat.place === place.id)).map((place) => {
    const [x, z] = place.at.map((v) => v * KM);
    findSeat(x, z);
    return { ...place, x, z, level: Math.max(9, shape(x, z, wildness())) };
  });

  function bareHeight(x, z) {
    findSeat(x, z);
    const { seat, distance } = seatAt;
    if (distance === 0 || guest()) return seat.terrain.getHeight(x - seat.origin[0], z - seat.origin[1]);
    let h = shape(x, z, wildness());
    for (const site of sites) {
      const [dx, dz] = [x - site.x, z - site.z];
      if (Math.abs(dx) > site.radius * 2.4 || Math.abs(dz) > site.radius * 2.4) continue;
      const near = 1 - smooth(site.radius, site.radius * 2.4, Math.hypot(dx, dz));
      // The sea keeps its shore: only land is levelled.
      if (h > 0) h = mix(h, site.level, near * smooth(0, 1.4, h));
    }
    if (distance < SEAT) h = mix(seat.terrain.getHeight(x - seat.origin[0], z - seat.origin[1]), h, smooth(0, SEAT, distance));
    return h;
  }
  const wall = map.wall ? createWall(map.wall, bareHeight) : null;
  function getHeight(x, z) {
    const h = bareHeight(x, z);
    const drift = wall && h > 0 ? wall.drift(x, z) : 0;
    // Regions lay their own ground, see `foot` of Castle Black.
    return drift ? h + drift * smooth(0, 160, (findSeat(x, z), seatAt.distance)) * smooth(0, 3, h) : h;
  }

  // ---------- Climate and colour ----------
  /** 0 = eternal ice in the north … 1 = desert heat in the south. */
  const { climate } = map;
  const belt = (z) => {
    const at = z / KM;
    let k = 1;
    while (k < climate.length - 1 && climate[k][0] < at) k++;
    const [[from, cold], [to, hot]] = [climate[k - 1], climate[k]];
    return mix(cold, hot, Math.min(1, Math.max(0, (at - from) / (to - from))));
  };
  const warmth = (x, z, h) => belt(z) + noise(x / 7000, z / 7000 + 60) * 0.05 - Math.max(0, h) / 5200;

  const TONES = Object.fromEntries(
    Object.entries({ meadow: '#5c7036', lush: '#4b6730', heath: '#7d7650', tundra: '#7b7a62', dry: '#9a8a52', sand: '#c2a26c', beach: '#a8946c', floor: '#38481f', firs: '#2c3a26', ash: '#4a4541', bed: '#a69a78', shingle: '#7b756b', weed: '#3f4a33', reed: '#5f6336' }).map(([k, v]) => [
      k,
      // sRGB to linear, as THREE.Color would do it.
      [1, 3, 5].map((i) => {
        const c = parseInt(v.slice(i, i + 2), 16) / 255;
        return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }),
    ])
  );
  const blend = (out, tone, t) => {
    if (t <= 0) return;
    out.r = mix(out.r, tone[0], t);
    out.g = mix(out.g, tone[1], t);
    out.b = mix(out.b, tone[2], t);
  };
  /**
   * What grows at a point: colour { r, g, b }, and 0..1 for `snow`, `wood` (forest) and `farm` (fields).
   * `h` is the height there.
   */
  function describe(x, z, h, out) {
    findSeat(x, z);
    const host = guest();
    const distance = seatAt.seat?.terrain.join ? Infinity : seatAt.distance;
    const wander = noise(x / 6100 + 5, z / 6100) * 2600 + noise(x / 1900 + 5, z / 1900) * 900;
    const stray = noise(x / 5300, z / 5300 + 9) * 2600 + noise(x / 1700, z / 1700 + 9) * 900;
    readFields(x + wander, z + stray);
    const [inland, mountain, forest, dryness] = field;
    const warm = warmth(x, z, h);
    const patch = layers(x / 700, z / 700, 3);
    const dry = Math.min(1, dryness * smooth(-0.5, 0.1, patch + dryness - 0.4));
    out.r = TONES.meadow[0];
    out.g = TONES.meadow[1];
    out.b = TONES.meadow[2];
    blend(out, TONES.lush, smooth(-0.2, 0.35, patch));
    blend(out, TONES.heath, smooth(0.42, 0.26, warm) * 0.8 + smooth(350, 800, h) * 0.6);
    blend(out, TONES.tundra, smooth(0.3, 0.17, warm));
    blend(out, TONES.dry, smooth(0.66, 0.8, warm) * 0.9);
    blend(out, TONES.sand, dry);
    const wet = marsh(x, z);
    blend(out, TONES.reed, wet * 0.85);
    let farm = 0;
    for (const [cx, cz, r] of map.farmland) farm = Math.max(farm, 1 - smooth(0.6, 1.1, Math.hypot(x - cx * KM, z - cz * KM) / (r * KM)));
    farm = Math.max(farm, 1 - smooth(0, SEAT * 2, distance)) * smooth(8, 11, h + 5 * smooth(400, 900, inland)) * smooth(170, 70, h) * (1 - dry) * (1 - wet);
    // Beyond the Wall stands an old forest that the cold does not kill.
    const haunted = wall && x > -12500 && x < wall.to ? smooth(200, 900, wall.centre(Math.max(wall.from, x)) - z) * smooth(-97000, -92000, z) : 0;
    out.wood = smooth(0.4, 0.62, forest * 0.8 + haunted * 0.5 + patch * 0.95 + noise(x / 3300 + 70, z / 3300) * 0.3 + smooth(0, 700, mountain) * 0.25) * smooth(5, 14, h) * smooth(900, 560, h + (0.5 - warm) * 900) * Math.max(smooth(0.12, 0.2, warm), haunted) * (1 - dry) * (seatAt.seat?.terrain.join ? 1 : smooth(200, 1500, distance));
    for (const site of sites) {
      const d = Math.hypot(x - site.x, z - site.z);
      if (d < site.radius * 1.5) out.wood *= smooth(site.radius * 0.95, site.radius * 1.4, d);
    }
    if (wall) out.wood *= 1 - wall.cleared(x, z);
    out.farm = farm * (1 - out.wood);
    blend(out, TONES.floor, out.wood * 0.85);
    blend(out, TONES.firs, out.wood * 0.85 * smooth(0.47, 0.37, warm));
    out.ashen = ashen(x, z);
    blend(out, TONES.ash, ashen(x, z, 0.7, 1.15));
    out.crag = rocky(x, z) * wildness();
    blend(out, TONES.beach, smooth(4.5, 2.2, h + patch * 2) * (1 - wet) * (1 - out.crag));
    blend(out, TONES.shingle, smooth(7, 3.5, h + patch * 2) * (1 - wet) * out.crag * 0.9);
    blend(out, TONES.bed, smooth(0.5, -3, h));
    // Beds of weed darken the bottom here and there.
    if (h < -1.5) blend(out, TONES.weed, 0.8 * smooth(0.02, 0.2, noise(x / 46, z / 46 + 31) + 0.5 * noise(x / 13, z / 13 + 7)) * smooth(-1.5, -4, h));
    out.sand = dry;
    out.snow = smooth(0.215, 0.12, warm + patch * 0.09) * smooth(1, 5, h);
    host?.terrain.paint?.(x - host.origin[0], z - host.origin[1], h, out);
    return out;
  }

  const spot = { r: 0, g: 0, b: 0, snow: 0, sand: 0, wood: 0, farm: 0 };
  const field2 = {};
  const treeDice = (a, b, k) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7 + map.seed) * 43758.5453;
    return v - Math.floor(v);
  };
  /** Which tree stands at a point, by climate, by height, by water and by the mood of the wood. */
  function treeKind(x, z, h, warm, pick, wet) {
    const mood = noise(x / 900 + 21, z / 900 + 4) + 0.35 * noise(x / 230, z / 230 + 33);
    const T = TREE;
    if (wet) return warm > 0.72 ? T.palm : warm > 0.3 ? (pick < 0.7 ? T.willow : T.birch) : T.birch;
    if (warm < 0.2) return pick < 0.86 ? T.fir : pick < 0.95 ? T.snag : T.birch;
    if (warm < 0.36) return mood > 0.25 ? (pick < 0.66 ? T.birch : T.fir) : pick < 0.74 ? T.fir : pick < 0.88 ? T.pine : pick < 0.97 ? T.birch : T.snag;
    if (warm > 0.8) return pick < 0.72 ? T.acacia : pick < 0.88 ? T.palm : T.snag;
    if (warm > 0.66) return mood > 0.1 ? (pick < 0.55 ? T.pine : pick < 0.9 ? T.cypress : T.acacia) : pick < 0.4 ? T.cypress : pick < 0.75 ? T.acacia : T.oak;
    if (h > 330) return pick < 0.68 ? T.fir : pick < 0.92 ? T.pine : T.birch;
    if (mood > 0.34) return pick < 0.66 ? T.beech : pick < 0.86 ? T.maple : T.oak;
    if (mood > 0.02) return pick < 0.66 ? T.oak : pick < 0.8 ? T.beech : pick < 0.93 ? T.birch : T.maple;
    if (mood > -0.3) return pick < 0.3 ? T.birch : pick < 0.72 ? T.oak : pick < 0.86 ? T.maple : pick < 0.97 ? T.beech : T.pine;
    return pick < 0.16 ? T.pine : pick < 0.66 ? T.fir : pick < 0.84 ? T.oak : T.birch;
  }
  /**
   * Trees of the square from (x0, z0), `size` metres wide: eight numbers each, x, y, z, kind, size, turn, tint,
   * snow. Kinds are those of kings-landing/shared/species.js.
   */
  function trees(x0, z0, size, step = 11) {
    const list = [];
    const count = Math.round(size / step);
    const [ox, oz] = [Math.round(x0 / step), Math.round(z0 / step)];
    for (let i = ox; i < ox + count; i++) {
      for (let j = oz; j < oz + count; j++) {
        const dice = treeDice(i, j, 3);
        if (dice > 0.95) continue;
        const x = (i + treeDice(i, j, 1)) * step;
        const z = (j + treeDice(i, j, 2)) * step;
        findSeat(x, z);
        const host = guest();
        if (seatAt.distance < 60 && !seatAt.seat.terrain.paint) continue;
        if (host?.terrain.bare?.(x - host.origin[0], z - host.origin[1]) > 0.2) continue;
        // Woods are thick; the open land has single trees and copses, the sand next to none.
        const copse = smooth(0.3, 0.52, noise(x / 210 + 50, z / 210)) * 0.32;
        const most = Math.max(0.95, copse);
        if (dice > most) continue;
        if (wall && treeDice(i, j, 11) < wall.cleared(x, z)) continue;
        const h = getHeight(x, z);
        if (h < 2.6 || h > 1100) continue;
        describe(x, z, h, spot);
        const warm = warmth(x, z, h);
        const wet = h < 16 && (toRiver(x, z) < 70 || marsh(x, z) > 0.5);
        const oasis = spot.sand > 0.4 ? smooth(0.52, 0.62, noise(x / 640 + 8, z / 640)) * 0.6 : 0;
        // Old trees stand in the hedges between the fields.
        const hedge = spot.farm > 0.3 && fieldAt(x, z, field2).edge < 7 ? 0.34 * spot.farm : 0;
        const open = (0.03 + copse * smooth(0.12, 0.2, warm)) * (1 - 0.7 * spot.snow) * (1 - 0.93 * spot.sand) * (1 - 0.75 * spot.farm);
        if (dice > Math.max(spot.wood * 0.95, open, wet ? 0.2 * (1 - spot.snow) : 0, oasis, hedge)) continue;
        if (Math.hypot(getHeight(x + 6, z) - h, getHeight(x, z + 6) - h) > 5) continue;
        if (sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.radius)) continue;
        const kind = oasis > 0.05 ? (treeDice(i, j, 4) < 0.85 ? TREE.palm : TREE.acacia) : treeKind(x, z, h, warm, treeDice(i, j, 4), wet);
        // Trees that have to share the light grow taller; close to the tree line they stay small.
        const grown = (0.72 + 0.62 * treeDice(i, j, 5)) * (spot.wood > 0.4 ? 1.45 : 1.15) * (1 - 0.4 * smooth(650, 1100, h));
        list.push(x, h - 0.12, z, kind, grown, treeDice(i, j, 6) * 6.28, 0.78 + 0.4 * treeDice(i, j, 7), spot.snow > 0.3 ? smooth(0.3, 0.8, spot.snow) : 0);
      }
    }
    return Float32Array.from(list);
  }

  /**
   * What covers the ground at a point: { y, color, height, dense, plume, flowers, bush, fern, scrub, snow, sand,
   * warm, slope } as createMeadow() of kings-landing/shared/plants.js wants it. False on water, rock and building
   * sites of regions.
   */
  const soil = { r: 0, g: 0, b: 0, snow: 0, sand: 0, wood: 0, farm: 0 };
  function growth(x, z, out) {
    findSeat(x, z);
    const host = guest();
    if (seatAt.distance === 0 && !host) return false;
    if (host?.terrain.bare?.(x - host.origin[0], z - host.origin[1]) > 0.35) return false;
    const h = getHeight(x, z);
    if (h < 1.6 || h > 1400) return false;
    const slope = Math.hypot(getHeight(x + 2, z) - h, getHeight(x, z + 2) - h) / 2;
    if (slope > 0.62) return false;
    describe(x, z, h, soil);
    const warm = warmth(x, z, h);
    const { snow, sand, wood, farm } = soil;
    const patch = noise(x / 34, z / 34 + 7);
    const broad = noise(x / 260 + 3, z / 260);
    out.y = h;
    out.slope = slope;
    out.snow = snow;
    out.sand = sand;
    out.warm = warm;
    out.wood = wood;
    out.farm = farm;
    out.r = soil.r * 0.95;
    out.g = soil.g;
    out.b = soil.b * 0.85;
    out.dense = 1;
    out.plume = 0;
    out.height = 0.95 + 0.35 * patch + 0.3 * broad;
    out.flowers = 0.05 + smooth(-0.05, 0.4, patch + 0.35 * broad) * 0.6;
    out.bush = 0.006 + 0.2 * smooth(0.28, 0.5, broad + 0.4 * patch);
    out.fern = 0;
    out.scrub = 0;
    // Tall grass with silver plumes on the warmer open land.
    const tall = smooth(0.02, 0.3, broad + 0.25 * patch) * smooth(0.34, 0.45, warm) * (1 - farm * 0.8);
    out.height += tall * 0.75;
    out.plume = tall * 0.42;
    if (farm > 0.3) {
      out.height = mix(out.height, 0.95, farm);
      out.flowers *= 0.4;
      // The blades have the colour of their crop, so near and far look like the same field.
      const { edge, tone, ploughed, ripe } = fieldAt(x, z, field2);
      const t = 0.8 * smooth(0.3, 0.45, farm);
      out.r = mix(out.r, tone[0], t);
      out.g = mix(out.g, tone[1], t);
      out.b = mix(out.b, tone[2], t);
      if (edge > 5) {
        if (ploughed) [out.dense, out.height] = [0.1, 0.4];
        else if (ripe) [out.plume, out.height, out.flowers] = [0.85, 1.05, 0.02];
      } else {
        out.height *= 1.25;
        out.bush = edge < 3 ? 0.4 : 0.05;
        out.flowers = 0.3;
      }
    }
    if (wood > 0.05) {
      out.height = mix(out.height, 0.55 + 0.25 * patch, wood);
      out.dense = mix(1, 0.85, wood);
      out.r = mix(out.r, 0.12, wood * 0.75);
      out.g = mix(out.g, 0.155, wood * 0.75);
      out.b = mix(out.b, 0.04, wood * 0.75);
      out.plume *= 1 - wood;
      out.flowers = mix(out.flowers, 0.06, wood);
      out.bush = mix(out.bush, 0.16 + 0.3 * smooth(-0.1, 0.35, patch), wood);
      out.fern = wood * (0.22 + 0.3 * smooth(0.3, -0.3, patch));
    }
    if (warm > 0.62) {
      out.scrub = smooth(0.62, 0.8, warm) * 0.05;
      out.flowers *= 1 - smooth(0.62, 0.78, warm);
    }
    if (warm < 0.32) {
      const cold = smooth(0.32, 0.2, warm);
      out.height *= 1 - 0.45 * cold;
      out.plume *= 1 - cold;
      out.flowers *= 1 - 0.7 * cold;
      out.scrub = Math.max(out.scrub, 0.045 * cold * smooth(0, 0.5, patch));
    }
    // Between the stones of a rocky shore there is little soil.
    if (h < 8) out.dense *= 1 - Math.min(1, soil.crag) * smooth(8, 4.5, h) * 0.9;
    if (h < 5) {
      const bank = smooth(5, 3, h) * (1 - sand);
      // Reeds in fresh water, marram grass on the beach.
      const fresh = toRiver(x, z) < 90 || marsh(x, z) > 0.3;
      out.height = mix(out.height, fresh ? 2.3 : 1.15, bank);
      out.plume = mix(out.plume, fresh ? 0.3 : 0.12, bank);
      out.flowers *= 1 - bank;
      if (!fresh) out.dense *= 1 - bank * (0.55 + 0.45 * smooth(0.1, -0.2, patch)) * smooth(1, 4.5, 5.5 - h);
    }
    // Snow and sand leave only tufts in sheltered patches.
    if (snow > 0.15) {
      const buried = smooth(0.15, 0.6, snow);
      out.dense *= mix(1, 0.1 * smooth(0.1, 0.45, patch), buried);
      out.height *= 1 - 0.35 * buried;
      out.flowers *= 1 - buried;
      out.fern *= 1 - buried;
      out.bush *= 1 - buried * 0.6;
      out.scrub *= 1 - buried * 0.45;
      out.r = mix(out.r, 0.4, buried * 0.7);
      out.g = mix(out.g, 0.34, buried * 0.7);
      out.b = mix(out.b, 0.2, buried * 0.7);
    }
    if (sand > 0.05) {
      out.dense *= mix(1, 0.34 * smooth(0.22, 0.5, patch), smooth(0.05, 0.6, sand));
      out.height *= 1 - 0.2 * sand;
      out.plume *= 1 - sand;
      out.flowers *= 1 - sand;
      out.bush *= 1 - sand;
      out.scrub = mix(out.scrub, 0.03 + 0.08 * smooth(0, 0.5, patch), sand) * (1 - smooth(0.2, 0.4, slope));
      out.r = mix(out.r, 0.36, sand * 0.8);
      out.g = mix(out.g, 0.31, sand * 0.8);
      out.b = mix(out.b, 0.13, sand * 0.8);
    }
    return true;
  }

  /** How much of the snow is left lying: people clear and tread it down where they live. */
  function loose(x, z) {
    findSeat(x, z);
    if (seatAt.distance > 0) return 1;
    const host = guest();
    return host ? 0.4 * (1 - Math.min(1, 2 * (host.terrain.bare?.(x - host.origin[0], z - host.origin[1]) ?? 0))) : 0;
  }

  /** 0..1, how much the ground of a town is trodden or paved there. */
  function trodden(x, z) {
    findSeat(x, z);
    const host = guest();
    return host?.terrain.bare?.(x - host.origin[0], z - host.origin[1]) ?? 0;
  }

  /** Runs `work` on a land without rocks in the sea: breakers follow the coast, not every rock. */
  function withoutStacks(work) {
    standing = false;
    try {
      return work();
    } finally {
      standing = true;
    }
  }
  return { getHeight, wall, withoutStacks, describe, loose, trodden, ashen, rocky: (x, z) => {
    findSeat(x, z);
    const host = guest();
    if (seatAt.distance === 0 && !host) return 0;
    return host?.terrain.rocky?.(x - host.origin[0], z - host.origin[1]) ?? rocky(x, z) * wildness();
  }, warmth, trees, growth, toRiver, sites, half: HALF, isWater: (x, z) => getHeight(x, z) < 0 };
}
