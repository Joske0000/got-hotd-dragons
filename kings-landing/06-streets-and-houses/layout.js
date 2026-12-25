// Where houses, lanes and yards go. Main streets are lined with town houses; behind them every district has
// its own direction and is cut by lanes. A plot is a house with a strip in front and a yard behind it.
import { insidePolygon, walk } from '../shared/kit.js';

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

  // ---------- Districts ----------
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  const bounds = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const slums = layout.districts.find((d) => d.id === 'flea_bottom');
  const inSlums = (x, z, margin = 0) => Math.hypot(x - slums.center[0], z - slums.center[1]) < slums.radius + margin;
  const districts = [];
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
      districts.push({ x: px, z: pz, angle, dense: inSlums(px, pz, 80), wealth: random() });
    }
  }
  const angleAt = (x, z) => districts.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)).angle;

  // ---------- Houses along the main streets ----------
  /** build(kind, x, z, angle, w, d) returns false where the ground does not allow a house. */
  function lineStreets(build, onTree) {
    for (const street of layout.streets) {
      const fresh = [];
      for (const [a, b] of lines(street.points)) {
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [dx, dz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
        for (const side of [-1, 1]) {
          const angle = Math.atan2(dz * side, -dx * side);
          for (let t = random.range(4, 12); t < length - 6; ) {
            const w = random.range(7, 11.5);
            const d = random.range(8.5, 11);
            t += w / 2;
            const off = side * (street.width / 2 + 5 + d / 2 + random.range(0, 1.2));
            const [x, z] = [a[0] + dx * t - dz * off, a[1] + dz * t + dx * off];
            // Mostly a passage to the yards between two houses, now and then wall to wall.
            t += w / 2 + (random() < 0.3 ? 0.5 : random.range(1.6, 5));
            if (!inside(x, z) || reserved(x, z, d / 2 - 0.5) || isTaken(x, z, 7) || fresh.some((p) => p.side !== side && Math.hypot(p.x - x, p.z - z) < 13)) continue;
            const kind = inSlums(x, z) ? (random() < 0.5 ? 'hut' : 'cottage') : random() < 0.72 ? 'town' : 'ell';
            if (build(kind, x, z, angle + random.range(-0.03, 0.03), kind === 'hut' ? w * 0.75 : w, kind === 'hut' ? d * 0.75 : d)) fresh.push({ x, z, side });
          }
          for (let t = 12; t < length - 8; t += random.range(11, 17)) {
            const off = side * (street.width / 2 + 2);
            const [x, z] = [a[0] + dx * t - dz * off, a[1] + dz * t + dx * off];
            if (inside(x, z) && !reserved(x, z, 0.5, 1)) onTree(x, z);
          }
        }
      }
      for (const p of fresh) take(p.x, p.z, 8.5);
    }
  }

  // ---------- Lanes with plots on both sides ----------
  /**
   * onPlot({ x, z, angle, w, d, yard, kind }): the house stands at (x, z) looking along `angle`, its yard lies
   * behind it. onLane({ x, z, ry, length, width }) is a piece of lane.
   */
  function fillDistricts(onPlot, onLane) {
    districts.forEach((district, index) => {
      const [c, s] = [Math.cos(district.angle), Math.sin(district.angle)];
      const world = (u, v) => [district.x + c * u + s * v, district.z - s * u + c * v];
      const others = districts.filter((o, i) => i !== index && Math.hypot(o.x - district.x, o.z - district.z) < 900);
      const owns = (x, z, margin) => {
        const mine = Math.hypot(x - district.x, z - district.z);
        return others.every((o) => Math.hypot(x - o.x, z - o.z) - mine > margin);
      };
      const { dense } = district;
      const lane = dense ? 3.6 : random.range(5.5, 7);
      const front = dense ? 0.6 : random.range(1.6, 3.2);
      const deep = dense ? 7 : 10.5;
      const yard = dense ? 2.4 : random.range(7, 12);
      const pitch = lane + 2 * (front + deep + yard);
      for (let v0 = -300; v0 < 300; v0 += pitch) {
        const phase = random.range(0, 6);
        const bend = (u) => Math.sin(u * 0.022 + phase) * (dense ? 2.5 : 4.5);
        const tilt = (u) => Math.atan(Math.cos(u * 0.022 + phase) * 0.022 * (dense ? 2.5 : 4.5));
        for (let u = -310; u < 310; u += 9) {
          const [x, z] = world(u, v0 + bend(u));
          if (inside(x, z) && owns(x, z, -4) && !reserved(x, z, 0, -2)) onLane({ x, z, ry: district.angle - tilt(u), length: 9.4, width: lane });
        }
        for (const side of [-1, 1]) {
          for (let u = -310; u < 310; ) {
            const [px, pz] = world(u + 5, v0);
            const poor = inSlums(px, pz);
            const roll = random();
            const rich = !poor && !dense && district.wealth > 0.55 && roll < 0.1;
            const kind = poor ? (roll < 0.86 ? 'hut' : 'cottage') : rich ? 'manor' : dense ? 'cottage' : roll < 0.42 ? 'cottage' : roll < 0.7 ? 'town' : 'ell';
            const w = { hut: random.range(4, 6.5), cottage: random.range(6.5, 9.5), town: random.range(7, 9.5), ell: random.range(8.5, 12), manor: random.range(15, 18.5) }[kind];
            const d = { hut: random.range(4.5, 6.2), cottage: random.range(5.8, 7.2), town: random.range(7.5, 9.5), ell: random.range(6.5, 8), manor: random.range(8, 9.5) }[kind];
            const gap = poor ? random.range(0.7, 2.6) : rich ? random.range(6, 10) : random.range(2.6, 7.5);
            u += w / 2;
            const v = v0 + bend(u) + side * (lane / 2 + front + d / 2 + (rich ? 7 : random.range(0, poor ? 0.6 : 1.8)));
            const [x, z] = world(u, v);
            const here = u;
            u += w / 2 + gap;
            const reach = Math.max(w, d) / 2 + (rich ? 5 : 0);
            if (random() > 0.95 * density || !inside(x, z) || !owns(x, z, reach + 4) || reserved(x, z, reach) || isTaken(x, z, reach)) continue;
            // The front looks at the lane.
            onPlot({ x, z, angle: district.angle - tilt(here) + (side > 0 ? Math.PI : 0) + random.range(-0.05, 0.05), w, d, gap, yard: yard + (deep - d) * 0.6, kind, poor });
          }
        }
      }
    });
  }

  return { ring, bounds, inside, reserved, take, isTaken, inSlums, slums, angleAt, lineStreets, fillDistricts, walls, segmentDistance, walk };
}
