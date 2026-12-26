// Where houses, lanes and yards go. Every district has a character (what stands there, how tall, how much air
// there is between the houses) and its own direction. Main streets are lined first; behind them the districts
// are cut by lanes. A plot is a house with a strip in front and a yard behind it.
import { insidePolygon, walk } from '../shared/kit.js';

// Footprints in metres: [width from, to, depth from, to, wing behind, wing in front].
const SIZES = {
  hut: [4, 6.5, 4.5, 6.2, 1, 0],
  cottage: [6.5, 10, 5.8, 7.2, 1.5, 0],
  longhouse: [14, 20, 6, 7.4, 2, 0],
  smithy: [8, 11, 9, 11, 0, 0],
  round: [10, 13, 5.6, 7, 0, 0],
  narrow: [4.8, 6.3, 8, 10.5, 0, 0.5],
  row: [15, 27, 8.6, 10.6, 0, 0.5],
  town: [7, 10, 7.5, 9.5, 0, 0.5],
  tee: [10, 14, 7, 8.4, 0, 3.6],
  ell: [8.5, 12, 6.5, 8, 7.5, 0],
  tower: [6.4, 8.4, 6.4, 8.4, 0, 0],
  inn: [15, 20, 9, 11, 4, 1.6],
  manor: [16, 20, 8, 9.6, 0, 8],
  court: [21, 27, 20, 24, 0, 0],
};

// mix: share of each kind; gap: metres between neighbours; empty: share of plots left as gardens and orchards;
// tall 0..1: how high people build; straw 0..1: share of thatch; street: mix along the main streets.
const CHARACTERS = {
  core: { lane: 4.6, front: [0.5, 1.2], yard: [5, 7], gap: [0.6, 3.4], empty: 0.07, tall: 0.95, straw: 0.05, roofs: ['red', 'old', 'slate'], mix: { narrow: 26, row: 18, town: 20, tee: 12, ell: 8, tower: 6, inn: 4, cottage: 6 } },
  burgher: { lane: 6.4, front: [1.8, 3.4], yard: [10, 14], gap: [3, 10], empty: 0.15, tall: 0.5, straw: 0.12, roofs: ['red', 'ochre', 'old'], mix: { town: 24, tee: 18, ell: 16, narrow: 9, row: 9, court: 7, inn: 4, tower: 4, round: 2, cottage: 7 } },
  noble: { lane: 7.6, front: [4, 7], yard: [14, 20], gap: [9, 20], empty: 0.22, tall: 0.6, straw: 0, roofs: ['slate', 'ochre', 'slate', 'red'], mix: { court: 28, manor: 28, tower: 14, tee: 16, ell: 14 } },
  green: { lane: 5.4, front: [2.5, 5], yard: [14, 20], gap: [8, 24], empty: 0.32, tall: 0.1, straw: 0.75, roofs: ['ochre', 'old'], mix: { cottage: 36, longhouse: 26, round: 10, ell: 12, tee: 6, smithy: 4, hut: 6 } },
  craft: { lane: 6, front: [1.5, 3], yard: [8, 11], gap: [2.5, 11], empty: 0.15, tall: 0.3, straw: 0.35, roofs: ['old', 'red', 'ochre'], mix: { smithy: 18, longhouse: 13, town: 20, row: 10, ell: 15, narrow: 9, cottage: 11, round: 4 } },
  slum: { lane: 3.6, front: [0.4, 0.9], yard: [2.4, 4], gap: [0.7, 3.6], empty: 0.1, tall: 0.35, straw: 0.5, roofs: ['old', 'old', 'red'], mix: { hut: 66, cottage: 15, narrow: 13, smithy: 4, tower: 2 } },
};
const STREET_MIX = {
  core: { narrow: 34, row: 22, town: 20, tee: 10, inn: 7, tower: 7 },
  burgher: { town: 30, tee: 20, narrow: 18, row: 12, inn: 8, ell: 7, tower: 5 },
  noble: { manor: 24, tee: 26, tower: 20, court: 14, town: 16 },
  green: { cottage: 30, longhouse: 22, ell: 18, inn: 12, round: 8, tee: 10 },
  craft: { smithy: 22, town: 28, row: 14, narrow: 14, longhouse: 10, inn: 12 },
  slum: { hut: 44, cottage: 24, narrow: 26, inn: 6 },
};

export function createPlan({ layout, terrain, random, density = 1 }) {
  const ring = layout.walls.segments[0];
  const marks = layout.landmarks;

  function segmentDistance(x, z, [ax, az], [bx, bz]) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  }
  const lines = (points) => points.slice(1).map((p, i) => [points[i], p]);
  const streets = layout.streets.flatMap((s) => lines(s.points).map(([a, b]) => ({ a, b, width: s.width })));
  const walls = lines([...ring, ring[0]]);
  const inside = (x, z) => insidePolygon(ring, x, z);

  // ---------- What is already taken ----------
  const CELL = 40;
  const taken = new Map();
  const cellsOf = (x, z, r, visit) => {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) visit(`${i},${j}`);
  };
  function take(x, z, r) {
    const spot = { x, z, r };
    cellsOf(x, z, r, (key) => (taken.has(key) ? taken.get(key).push(spot) : taken.set(key, [spot])));
  }
  function isTaken(x, z, r) {
    let hit = false;
    cellsOf(x, z, r, (key) => (hit ||= (taken.get(key) ?? []).some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r)));
    return hit;
  }
  const inRect = (x, z, m, margin) => Math.abs(x - m.center[0]) < m.footprint[0] / 2 + margin && Math.abs(z - m.center[1]) < m.footprint[1] / 2 + margin;
  /** True where nothing may stand; `verge` is the free strip beside the main streets. */
  function reserved(x, z, r, verge = 4) {
    if (terrain.isWater(x, z) || terrain.getHeight(x, z) < 4.5) return true;
    if (inRect(x, z, marks.dragonpit, 26) || inRect(x, z, marks.red_keep, 24)) return true;
    const f = marks.dragonpit.forecourt;
    if (x > f.x[0] - 30 && x < f.x[1] + 10 && z > f.z[0] - 30 && z < f.z[1] + 30) return true;
    if (Math.hypot(x - marks.grand_sept.center[0], z - marks.grand_sept.center[1]) < marks.grand_sept.plaza_radius + r + 3) return true;
    if (layout.squares.some((s) => Math.hypot(x - s.center[0], z - s.center[1]) < s.radius + r + 2)) return true;
    if (streets.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2 + verge + r)) return true;
    return walls.some(([a, b]) => segmentDistance(x, z, a, b) < 9 + r);
  }

  // ---------- Footprints, as turned rectangles that never overlap ----------
  const claims = new Map();
  /** Rectangle of a house with its wings: (x, z) is the middle of the house itself, +v its front. */
  function footprint(kind, x, z, angle, w, d, margin) {
    const [, , , , behind, before] = SIZES[kind];
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const v = (before - behind) / 2;
    return { x: x + s * v, z: z + c * v, c, s, hw: w / 2 + margin, hd: (d + behind + before) / 2 + margin };
  }
  function overlaps(a, b) {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    // Axes of a rectangle: along the front (c, -s) and out of it (s, c).
    for (const r of [a, b]) {
      for (const [ax, az] of [[r.c, -r.s], [r.s, r.c]]) {
        const reach = (q) => Math.abs(ax * q.c - az * q.s) * q.hw + Math.abs(ax * q.s + az * q.c) * q.hd;
        if (Math.abs(dx * ax + dz * az) > reach(a) + reach(b)) return false;
      }
    }
    return true;
  }
  const cells = (r, visit) => cellsOf(r.x, r.z, Math.hypot(r.hw, r.hd), visit);
  function isFree(r) {
    let free = true;
    cells(r, (key) => (free &&= !(claims.get(key) ?? []).some((o) => overlaps(o, r))));
    if (!free) return false;
    for (const u of [-1, 0, 1]) {
      for (const v of [-1, 0, 1]) {
        const [x, z] = [r.x + r.c * u * r.hw + r.s * v * r.hd, r.z - r.s * u * r.hw + r.c * v * r.hd];
        if (!inside(x, z) || reserved(x, z, 0, 2.5) || isTaken(x, z, 1)) return false;
      }
    }
    return true;
  }
  const claim = (r) => cells(r, (key) => (claims.has(key) ? claims.get(key).push(r) : claims.set(key, [r])));

  function choose(mix) {
    let roll = random() * Object.values(mix).reduce((a, b) => a + b);
    for (const [kind, share] of Object.entries(mix)) if ((roll -= share) < 0) return kind;
    return Object.keys(mix)[0];
  }
  const sizeOf = (kind) => {
    const [w0, w1, d0, d1] = SIZES[kind];
    return [random.range(w0, w1), random.range(d0, d1)];
  };

  // ---------- Districts ----------
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  const bounds = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const slums = layout.districts.find((d) => d.id === 'flea_bottom');
  const inSlums = (x, z, margin = 0) => Math.hypot(x - slums.center[0], z - slums.center[1]) < slums.radius + margin;
  const districts = [];
  const distance = (x, z, [cx, cz]) => Math.hypot(x - cx, z - cz);
  // Lords live below the Red Keep and round the sept, merchants and old families by the squares and the main
  // crossings; smiths and carters work near the gates, and towards the walls there are farms and orchards.
  function characterAt(x, z) {
    if (inSlums(x, z, 60)) return 'slum';
    const roll = random();
    if (distance(x, z, marks.red_keep.center) < 620) return roll < 0.7 ? 'noble' : 'burgher';
    if (layout.squares.some((q) => distance(x, z, q.center) < 330)) return roll < 0.75 ? 'core' : 'burgher';
    if (distance(x, z, marks.grand_sept.center) < 420) return roll < 0.55 ? 'noble' : 'core';
    if (layout.walls.gates.some((g) => distance(x, z, g.pos) < 380)) return roll < 0.65 ? 'craft' : 'core';
    if (walls.some(([a, b]) => segmentDistance(x, z, a, b) < 260)) return roll < 0.6 ? 'green' : roll < 0.8 ? 'craft' : 'burgher';
    return roll < 0.22 ? 'core' : roll < 0.62 ? 'burgher' : roll < 0.76 ? 'noble' : roll < 0.9 ? 'green' : 'craft';
  }
  for (let x = bounds[0]; x < bounds[1] + 200; x += 330) {
    for (let z = bounds[2]; z < bounds[3] + 200; z += 300) {
      const px = x + random.range(-110, 110);
      const pz = z + random.range(-100, 100);
      let angle = random.range(-0.5, 0.5);
      let best = 260;
      for (const s of streets) {
        const d = segmentDistance(px, pz, s.a, s.b);
        if (d < best) {
          best = d;
          angle = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
        }
      }
      const name = characterAt(px, pz);
      const character = CHARACTERS[name];
      districts.push({ x: px, z: pz, angle, name, character, style: { roofs: random.pick(character.roofs), straw: character.straw, tall: character.tall } });
    }
  }
  const districtAt = (x, z) => districts.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
  const angleAt = (x, z) => districtAt(x, z).angle;

  // ---------- Houses along the main streets ----------
  /** build(kind, x, z, angle, w, d, style) returns false where the ground does not allow a house. Yields as it goes. */
  function* lineStreets(build, onTree) {
    for (const street of layout.streets) {
      for (const [a, b] of lines(street.points)) {
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [dx, dz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
        for (const side of [-1, 1]) {
          const angle = Math.atan2(dz * side, -dx * side);
          yield;
          for (let t = random.range(4, 12); t < length - 6; ) {
            const { name, style } = districtAt(a[0] + dx * t, a[1] + dz * t);
            const kind = choose(STREET_MIX[name]);
            const [w, d] = sizeOf(kind);
            t += w / 2;
            const setback = name === 'noble' ? random.range(3, 8) : name === 'green' ? random.range(1, 6) : random.range(0, 1.4);
            const off = side * (street.width / 2 + 3.6 + SIZES[kind][5] + d / 2 + setback);
            const [x, z] = [a[0] + dx * t - dz * off, a[1] + dz * t + dx * off];
            // Wall to wall, a passage to the yards, or a garden between two houses.
            const roll = random();
            const close = { core: 0.55, slum: 0.5, burgher: 0.25, craft: 0.25 }[name] ?? 0;
            t += w / 2 + (roll < close ? 0.5 : roll < 0.84 - (close ? 0 : 0.3) ? random.range(1.8, 6) : random.range(9, 20));
            const facing = angle + random.range(-0.03, 0.03);
            const spot = footprint(kind, x, z, facing, w, d, 0.1);
            if (isFree(spot) && build(kind, x, z, facing, w, d, style)) claim(spot);
          }
          for (let t = 12; t < length - 8; t += random.range(11, 17)) {
            const off = side * (street.width / 2 + 2);
            const [x, z] = [a[0] + dx * t - dz * off, a[1] + dz * t + dx * off];
            if (inside(x, z) && !reserved(x, z, 0.5, 1)) onTree(x, z);
          }
        }
      }
    }
  }

  // ---------- Lanes with plots on both sides ----------
  /**
   * onPlot({ x, z, angle, w, d, gap, yard, kind, name, style }): the house stands at (x, z) looking along
   * `angle`, its yard lies behind it; returns false if nothing could be built. A plot without `kind` is a garden.
   * onLane({ x, z, ry, length, width }) is a piece of lane. Yields after every row of houses.
   */
  function* fillDistricts(onPlot, onLane) {
    for (const [index, district] of districts.entries()) {
      const [c, s] = [Math.cos(district.angle), Math.sin(district.angle)];
      const world = (u, v) => [district.x + c * u + s * v, district.z - s * u + c * v];
      const others = districts.filter((o, i) => i !== index && Math.hypot(o.x - district.x, o.z - district.z) < 900);
      const owns = (x, z, margin) => {
        const mine = Math.hypot(x - district.x, z - district.z);
        return others.every((o) => Math.hypot(x - o.x, z - o.z) - mine > margin);
      };
      const { character, name, style } = district;
      const { lane } = character;
      const front = random.range(...character.front);
      const deep = name === 'slum' ? 7 : 10;
      const yard = random.range(...character.yard);
      const half = lane / 2 + front + deep + yard;
      const bow = name === 'slum' ? 2.5 : 5.5;
      const phase = random.range(0, 6);
      // Lanes of a district wind side by side, each a little in its own way.
      for (let v0 = -300; v0 < 300; v0 += half * 2) {
        const own = phase + random.range(-0.25, 0.25);
        const bend = (u) => Math.sin(u * 0.022 + own) * bow;
        const tilt = (u) => Math.atan(Math.cos(u * 0.022 + own) * 0.022 * bow);
        for (let u = -310; u < 310; u += 9) {
          const [x, z] = world(u, v0 + bend(u));
          if (inside(x, z) && owns(x, z, -4) && !reserved(x, z, 0, -2)) onLane({ x, z, ry: district.angle - tilt(u), length: 9.4, width: lane });
        }
        for (const side of [-1, 1]) {
          yield;
          for (let u = -310; u < 310; ) {
            const empty = random() < character.empty || random() > density;
            const kind = empty ? 'cottage' : choose(character.mix);
            const [w, d] = empty ? [random.range(12, 24), deep] : sizeOf(kind);
            const [, , , , , before] = SIZES[kind];
            const gap = random.range(...character.gap);
            u += w / 2;
            const v = v0 + bend(u) + side * (lane / 2 + front + before + d / 2 + random.range(0, front * 0.8));
            const [x, z] = world(u, v);
            const here = u;
            u += w / 2 + gap;
            if (!inside(x, z) || !owns(x, z, 2)) continue;
            // The front looks at the lane.
            const angle = district.angle - tilt(here) + (side > 0 ? Math.PI : 0) + (empty ? 0 : random.range(-0.05, 0.05));
            const spot = footprint(kind, x, z, angle, w, d, 0.4);
            const plot = { x, z, angle, w, d, gap, yard: Math.max(3, yard + deep - d - before), name, style };
            if (empty) {
              if (isFree(spot)) onPlot(plot);
              claim(spot);
            } else if (isFree(spot) && onPlot({ ...plot, kind })) claim(spot);
            else if (w > 9) {
              // Try something smaller where a big house does not fit or the ground is too steep.
              const less = name === 'slum' ? 'hut' : random.pick(['cottage', 'narrow', 'town']);
              const [lw, ld] = sizeOf(less);
              const shift = (side * (ld - d - 2 * before)) / 2;
              const [lx, lz] = [x + s * shift, z + c * shift];
              const tight = footprint(less, lx, lz, angle, lw, ld, 0.4);
              if (isFree(tight) && onPlot({ ...plot, x: lx, z: lz, w: lw, d: ld, gap: gap + w - lw, yard: Math.max(3, yard + deep - ld), kind: less })) claim(tight);
            }
          }
        }
      }
    }
  }

  return { ring, bounds, inside, reserved, take, isTaken, inSlums, slums, angleAt, districtAt, lineStreets, fillDistricts, walls, segmentDistance, walk };
}
