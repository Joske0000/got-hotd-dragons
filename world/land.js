// The shared land between the regions: coasts, mountains, rivers, lakes and climate, worked out from map.json.
// Pure maths without THREE, so the page, its workers and the tests all get exactly the same ground.
// Water level is 0; below 0 is sea, lake or river. Regions sit in it like stones in a ring: inside a region its own
// terrain counts, and round it the two blend into each other. A terrain with a `join` function is different: it is
// handed the natural height of the land there and only adds to it, so it needs no seam at all.
import { createRandom } from '../kings-landing/shared/kit.js';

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
 * @param seats regions already built: { origin, half_size, place, terrain: { getHeight, join?, paint?, bare? } }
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
      const d = Math.hypot(dx, dz);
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

  /** The open land, before building sites and regions are set into it. */
  function shape(x, z, wild) {
    const bend = 0.12 + 0.88 * wild;
    const wx = x + (noise(x / 5200, z / 5200) * 1500 + noise(x / 1700 + 7, z / 1700) * 520 + noise(x / 520, z / 520 + 3) * 110) * bend;
    const wz = z + (noise(x / 5200 + 31, z / 5200) * 1500 + noise(x / 1700, z / 1700 + 23) * 520 + noise(x / 520 + 13, z / 520) * 110) * bend;
    readFields(wx, wz);
    const [inland, mountain] = field;
    if (inland <= 0) return Math.max(-45, inland * 0.07);
    const cliff = 42 * smooth(0.02, 0.3, noise(x / 5200 + 3, z / 5200)) * smooth(4, 75, inland) * wild;
    const rolling = (30 + 45 * smooth(-0.3, 0.6, noise(x / 9000, z / 9000 + 40))) * (layers(x / 2300, z / 2300, 5) + 0.5) * smooth(60, 1700, inland);
    let h = 3 * smooth(0, 60, inland) + 7 * smooth(60, 900, inland) + 16 * smooth(800, 7000, inland) + cliff + rolling * (0.12 + 0.88 * wild);
    if (mountain > 1) h += mountain * smooth(100, 2600, inland) * (0.22 + 0.95 * ridges(x / 3600, z / 3600));
    // Dunes in the dry south.
    if (field[3] > 0.05) h += field[3] * smooth(200, 1200, inland) * 16 * (1 - Math.abs(noise(x / 420 + noise(x / 900, z / 900), z / 1100))) ** 2;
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
  /** The region that is built on natural ground here, if any. */
  const guest = () => (seatAt.distance < SEAT && seatAt.seat.terrain.join ? seatAt.seat : null);
  for (const seat of seats) seat.terrain.join?.((x, z) => shape(x + seat.origin[0], z + seat.origin[1], 1));
  // Building sites for places still to come: level ground with a gentle rim.
  const sites = map.places.filter((place) => !seats.some((seat) => seat.place === place.id)).map((place) => {
    const [x, z] = place.at.map((v) => v * KM);
    findSeat(x, z);
    return { ...place, x, z, level: Math.max(9, shape(x, z, wildness())) };
  });

  function getHeight(x, z) {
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

  // ---------- Climate and colour ----------
  /** 0 = eternal ice in the north … 1 = desert heat in the south. */
  const warmth = (x, z, h) => 0.5 + z / (HALF * 1.86) + noise(x / 7000, z / 7000 + 60) * 0.05 - Math.max(0, h) / 5200;

  const TONES = Object.fromEntries(
    Object.entries({ meadow: '#6f7f3a', lush: '#5d7434', heath: '#7d7650', tundra: '#7b7a62', dry: '#9a8a52', sand: '#c2a26c', beach: '#a8946c', floor: '#38481f', firs: '#2c3a26', ash: '#4a4541', bed: '#6b6a55', reed: '#5f6336' }).map(([k, v]) => [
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
    out.wood = smooth(0.4, 0.62, forest * 0.8 + patch * 0.95 + noise(x / 3300 + 70, z / 3300) * 0.3 + smooth(0, 700, mountain) * 0.25) * smooth(5, 14, h) * smooth(900, 560, h + (0.5 - warm) * 900) * smooth(0.12, 0.2, warm) * (1 - dry) * smooth(200, 1500, distance);
    for (const site of sites) {
      const d = Math.hypot(x - site.x, z - site.z);
      if (d < site.radius * 1.5) out.wood *= smooth(site.radius * 0.95, site.radius * 1.4, d);
    }
    out.farm = farm * (1 - out.wood);
    blend(out, TONES.floor, out.wood * 0.85);
    blend(out, TONES.firs, out.wood * 0.85 * smooth(0.47, 0.37, warm));
    for (const { at, width_km } of map.volcanoes) blend(out, TONES.ash, 1 - smooth(0.7, 1.15, Math.hypot(x - at[0] * KM, z - at[1] * KM) / (width_km * KM)));
    blend(out, TONES.beach, smooth(4.5, 2.2, h + patch * 2) * (1 - wet));
    blend(out, TONES.bed, smooth(0.5, -5, h));
    out.snow = smooth(0.215, 0.12, warm + patch * 0.09) * smooth(1, 5, h);
    host?.terrain.paint?.(x - host.origin[0], z - host.origin[1], h, out);
    return out;
  }

  const spot = { r: 0, g: 0, b: 0, snow: 0, wood: 0, farm: 0 };
  const treeDice = (a, b, k) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7 + map.seed) * 43758.5453;
    return v - Math.floor(v);
  };
  /**
   * Trees of the square from (x0, z0), `size` metres wide: seven numbers each, x, y, z, kind, size, turn, tint.
   * Kinds are those of kings-landing/shared/plants.js.
   */
  function trees(x0, z0, size, step = 24) {
    const list = [];
    const count = Math.round(size / step);
    const [ox, oz] = [Math.round(x0 / step), Math.round(z0 / step)];
    for (let i = ox; i < ox + count; i++) {
      for (let j = oz; j < oz + count; j++) {
        const x = (i + treeDice(i, j, 1)) * step;
        const z = (j + treeDice(i, j, 2)) * step;
        findSeat(x, z);
        const host = guest();
        if (seatAt.distance < 60 && !host) continue;
        if (host?.terrain.bare?.(x - host.origin[0], z - host.origin[1]) > 0.2) continue;
        const h = getHeight(x, z);
        if (h < 3.5 || h > 1100) continue;
        describe(x, z, h, spot);
        const warm = warmth(x, z, h);
        const chance = Math.max(spot.wood * 0.95, 0.035 * (1 - spot.snow) * smooth(0.98, 0.7, warm));
        if (treeDice(i, j, 3) > chance) continue;
        if (Math.hypot(getHeight(x + 6, z) - h, getHeight(x, z + 6) - h) > 5) continue;
        if (sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.radius)) continue;
        const pick = treeDice(i, j, 4);
        const kind = warm < 0.36 ? (pick < 0.85 ? 5 : 3) : warm > 0.7 ? (pick < 0.5 ? 1 : 2) : h > 330 ? (pick < 0.75 ? 5 : 2) : pick < 0.62 ? 0 : pick < 0.84 ? 3 : pick < 0.93 ? 5 : 2;
        list.push(x, h - 0.4, z, kind, (0.9 + 0.6 * treeDice(i, j, 5)) * (spot.wood > 0.4 ? 1.7 : 1.1), treeDice(i, j, 6) * 6.28, 0.78 + 0.4 * treeDice(i, j, 7));
      }
    }
    return Float32Array.from(list);
  }

  return { getHeight, describe, warmth, trees, sites, half: HALF, isWater: (x, z) => getHeight(x, z) < 0 };
}
