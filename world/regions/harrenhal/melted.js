// Stone that dragonfire has made to run: towers that lean and sag, walls with slumped tops, and the drips on them.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { createRandom } from '../../../kings-landing/shared/kit.js';
import { inside, mix, smooth } from '../../builder/maths.js';

const TAU = Math.PI * 2;
/** Roughens a finished shape along its normals, so that slag does not look like a cable. */
function lumpy(g, much) {
  const [p, n] = [g.attributes.position, g.attributes.normal];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const d = much * (Math.sin(x * 1.1 + y * 0.7) * Math.sin(z * 1.3 - y * 0.5) + 0.55 * Math.sin(x * 2.7 + 1) * Math.sin(y * 1.9 + z * 2.3));
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d * 0.5, z + n.getZ(i) * d);
  }
  return g;
}

const COURSE = 17.6; // metres after which the masonry repeats

function build(THREE, position, uv, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(position.length / 3).fill(1), 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * A round tower, its foot at height 0. `bend` [x, z] is how far its head has sunk to a side, `slump` how much of its
 * height is gone at the angle `low`. Returns { shell, slag, at(angle, height, out), rim(angle), floor }.
 */
export function meltedTower(THREE, { R, H, bend = [0, 0], slump = 0.2, low = 0, foot = 14, drips = 26, columns = 84, rows = 60, seed = 1 }) {
  const random = createRandom(seed);
  const p = [1, 2, 3, 4, 5].map(() => random() * TAU);
  const rim = (a) => {
    const away = Math.abs(Math.atan2(Math.sin(a - low), Math.cos(a - low)));
    return H * (1 - slump * smooth(1.7, 0.1, away) - 0.045 * (0.5 + 0.5 * Math.sin(a * 3 + p[0])) - 0.022 * Math.sin(a * 8 + p[1]));
  };
  const radius = (a, y) => {
    const t = Math.max(0, y / H);
    // It narrows upwards, then the soft stone has sunk into a collar.
    const collar = smooth(0.5, 0.86, t) * (1 - 0.5 * smooth(0.9, 1, t));
    return R * (1.12 - 0.3 * t ** 0.8 + collar * 0.1 * (1 + 0.8 * Math.sin(a * 4 + p[2]))) + t * (1.5 * Math.sin(a * 9 + y * 0.05 + p[3]) + 0.8 * Math.sin(a * 17 - y * 0.09 + p[4]));
  };
  const at = (a, y, out = 0) => {
    const t = Math.max(0, y / H) ** 2;
    const r = radius(a, y) + out;
    return [bend[0] * t + Math.sin(a) * r, y, bend[1] * t + Math.cos(a) * r];
  };
  let lowest = Infinity;
  for (let k = 0; k < 60; k++) lowest = Math.min(lowest, rim((k / 60) * TAU));
  const floor = lowest - 5;

  const [position, uv, index] = [[], [], []];
  const around = (Math.round((TAU * R) / COURSE) * COURSE) / Math.PI;
  const strip = (from, count, point, flip) => {
    const first = position.length / 3;
    for (let i = 0; i <= count; i++) for (let k = 0; k <= columns; k++) {
      position.push(...point(i / count, (k / columns) * TAU));
      uv.push((k / columns) * around, 0);
    }
    for (let i = 0; i < count; i++) for (let k = 0; k < columns; k++) {
      const [a, b, c, d] = [first + i * (columns + 1) + k, first + i * (columns + 1) + k + 1, first + (i + 1) * (columns + 1) + k + 1, first + (i + 1) * (columns + 1) + k];
      index.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    }
    return first;
  };
  const starts = [
    [strip(0, rows, (t, a) => at(a, mix(-foot, rim(a), t))), rows],
    [strip(0, 1, (t, a) => at(a, rim(a) - t * 1.2, -t * 5)), 1],
    [strip(0, 3, (t, a) => at(a, mix(rim(a) - 1.2, floor, t), -5)), 3],
    [strip(0, 4, (t, a) => { const e = at(a, floor, -5); const c = bend.map((v) => v * (floor / H) ** 2); return [mix(e[0], c[0], t), floor + 0.5 * Math.sin(a * 3 + t * 5) * t * (1 - t), mix(e[2], c[1], t)]; }), 4],
  ];
  const shell = build(THREE, position, uv, index);
  // No seam where the end meets the beginning.
  const n = shell.attributes.normal;
  for (const [first, count] of starts) for (let i = 0; i <= count; i++) {
    const [a, b] = [first + i * (columns + 1), first + i * (columns + 1) + columns];
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }

  const s = sculpt(THREE);
  const lip = [];
  for (let k = 0; k <= 44; k++) {
    const a = (k / 44) * TAU;
    lip.push([...at(a, rim(a) - 0.6, -2.4), R * 0.1 * (0.85 + 0.3 * Math.sin(k * 2.3 + p[1]))]);
  }
  s.add(pipe(THREE, lip, 10), '#ffffff');
  for (let k = 0; k < drips; k++) {
    const a = ((k + random.range(-0.35, 0.35)) / drips) * TAU;
    const long = rim(a) * (0.07 + 0.5 * random() ** 2.4);
    const thick = R * random.range(0.05, 0.14);
    const line = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const y = rim(a) - 0.4 - long * t;
      line.push([...at(a + 0.05 * Math.sin(t * 3 + k), y, -thick * 0.25), thick * (i === 12 ? 0.1 : 1.15 - 0.6 * t + 0.35 * smooth(0.7, 0.92, t))]);
    }
    s.add(pipe(THREE, line, 8), random() < 0.5 ? '#ffffff' : '#c9c4c4');
  }
  return { shell, slag: lumpy(s.build(), R * 0.016), at, rim, floor };
}

/**
 * A curtain wall round `points`. `height(x, z)` is its height there (0: breached), gaps [{ at, r }] stay open.
 * Returns { shells, slag, walk } - `walk` lists places on top: { x, z, y, a }.
 */
export function meltedWall(THREE, points, { height, thick = 12, foot = 12, gaps = [], step = 4, seed = 3 }) {
  const random = createRandom(seed);
  const loop = [...points, points[0]];
  const line = [];
  for (let i = 1; i < loop.length; i++) {
    const [[ax, az], [bx, bz]] = [loop[i - 1], loop[i]];
    const pieces = Math.round(Math.hypot(bx - ax, bz - az) / step);
    for (let k = 0; k < pieces; k++) line.push([mix(ax, bx, k / pieces), mix(az, bz, k / pieces)]);
  }
  const N = line.length;
  const get = (i) => line[((i % N) + N) % N];
  const turn = inside(points, get(1)[0] + (get(2)[1] - get(0)[1]) * 0.2, get(1)[1] - (get(2)[0] - get(0)[0]) * 0.2) ? -1 : 1;
  let run = 0;
  const spots = line.map((p, i) => {
    const [a, b] = [get(i - 3), get(i + 3)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i) run += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
    const out = [((b[1] - a[1]) / l) * turn, (-(b[0] - a[0]) / l) * turn];
    return { x: p[0], z: p[1], out, run, h: Math.max(0.5, height(...p)), open: gaps.some((g) => Math.hypot(p[0] - g.at[0], p[1] - g.at[1]) < g.r) };
  });
  spots.push({ ...spots[0], run: run + step });
  const T = thick / 2;
  const PROFILE = [[T + 1.6, -1], [T + 1.2, 0.02], [T + 0.5, 0.34], [T + 0.1, 0.66], [T + 0.5, 0.84], [T + 1.2, 0.93], [T + 0.6, 1], [T - 0.6, 1.005], [T - 1, 0.96], [-T + 0.6, 0.955], [-T - 0.5, 0.92], [-T - 0.1, 0.6], [-T - 0.6, 0], [-T - 0.9, -1]];
  const place = (q, k, h = q.h) => {
    const [v, t] = PROFILE[k];
    const sag = (t > 0.5 ? 0.7 : 0.35) * Math.sin(q.run * 0.21 + k * 0.9) + (t > 0.5 ? 0.5 * Math.sin(q.run * 0.53 + k) : 0);
    const d = v + Math.sign(v) * sag;
    return [q.x + q.out[0] * d, t < 0 ? -foot : t * h, q.z + q.out[1] * d];
  };
  // Where it is broken it goes down in steps, each with a torn end.
  const torn = (i) => { const [p, q] = [spots[(i + N) % N], spots[((i + N) % N) + 1]]; return Math.abs(p.h - q.h) > 2.2; };
  const shells = [];
  const s = [];
  const walk = [];
  for (let from = 0; from < N; from += 40) {
    const to = Math.min(N, from + 40);
    const [position, uv, index] = [[], [], []];
    for (let i = from; i < to; i++) {
      const [p, q] = [spots[i], spots[i + 1]];
      if (p.open || q.open) continue;
      const level = torn(i) ? (p.h + q.h) / 2 : undefined;
      for (let k = 0; k < PROFILE.length - 1; k++) {
        const first = position.length / 3;
        for (const [a, j] of [[p, k], [q, k], [q, k + 1], [p, k + 1]]) {
          position.push(...place(a, j, level));
          uv.push(a.run / Math.PI, 0);
        }
        index.push(...(turn > 0 ? [first, first + 2, first + 1, first, first + 3, first + 2] : [first, first + 1, first + 2, first, first + 2, first + 3]));
      }
      for (const [end, next] of [[p, i - 1], [q, i + 1]]) {
        if (level === undefined && !torn(next)) continue;
        for (let k = 0; k < 6; k++) {
          const first = position.length / 3;
          for (const j of [k, 13 - k, 12 - k, k + 1]) {
            position.push(...place(end, j, level));
            uv.push(PROFILE[j][0] / Math.PI, 0);
          }
          index.push(...((turn > 0) === (end === p) ? [first, first + 1, first + 2, first, first + 2, first + 3] : [first, first + 2, first + 1, first, first + 3, first + 2]));
        }
      }
      if (p.h > 30) walk.push({ x: p.x, z: p.z, y: p.h * 0.957, a: Math.atan2(...p.out), h: p.h, run: p.run });
    }
    if (!index.length) continue;
    shells.push(build(THREE, position, uv, index));
    const drops = sculpt(THREE);
    for (let i = from; i < to; i += 2) {
      const p = spots[i];
      if (p.open || p.h < 9 || random() < 0.25) continue;
      const long = p.h * (0.08 + 0.6 * random() ** 2);
      const thick = random.range(0.7, 2.2);
      const pts = [];
      for (let k = 0; k <= 5; k++) {
        const y = p.h * 0.985 - (long * k) / 5;
        const d = T + 0.45 + 0.7 * smooth(0.6, 0.93, y / p.h) + thick * -0.25 - (k ? 0 : thick * 1.3);
        pts.push([p.x + p.out[0] * d, y, p.z + p.out[1] * d, thick * [1.5, 1.3, 0.9, 0.68, 0.85, 0.1][k]]);
      }
      drops.add(pipe(THREE, pts, 7), random() < 0.5 ? '#ffffff' : '#c4bfbf');
    }
    s.push(lumpy(drops.build(), 0.3));
  }
  return { shells, slag: s, walk };
}
