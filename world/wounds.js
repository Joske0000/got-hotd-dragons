// What fire does to the Wall: hollows melted into both of its faces, places where it has come down, and the heaps of ice
// below them. Pure maths on top of wall.js, used by the page and the tests; breach.js makes it visible, ice.js draws the
// Wall with it. It is there again on the next visit, see memory.js.
const CELL = 2.5; // metres along the Wall
const RISE = 3; // metres of height
const LOWEST = -30;
const SPAN = 14; // so far the ice carries itself over a hole; the tunnel at Castle Black is narrower
const WEAK = 0.4; // share of its thickness below which it carries nothing any more
const DEEPEST = 70;
const STEP = 3; // squares of a heap

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = (i, j) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [smooth(0, 1, x - i), smooth(0, 1, y - j)];
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}

/** `ground(x, z)` is the land without the Wall. */
export function createWounds(wall, ground) {
  const count = Math.ceil((wall.to - wall.from) / CELL) + 2;
  const xOf = (i) => wall.from + i * CELL;
  const drop = new Float32Array(count); // metres that the top has come down
  const hollows = new Map(); // column -> how deep each face has melted there: [north, south]
  let highest = 0;
  for (let x = wall.from; x <= wall.to; x += 100) highest = Math.max(highest, wall.crown(x));
  const rows = Math.ceil((highest + 20 - LOWEST) / RISE) + 2;
  const heaps = [];
  const events = [];
  const shut = new Set(); // gates
  const news = new Set(); // columns that have changed since memory.js last asked
  let kept = 0; // events that it knows
  let hurt = false;
  let dirty = null; // columns that have to be looked at again

  function dropAt(x) {
    const at = clamp((x - wall.from) / CELL, 0, count - 1.001);
    const i = Math.floor(at);
    return mix(drop[i], drop[i + 1], at - i);
  }
  const now = (x) => wall.crown(x) - (hurt ? dropAt(x) : 0);
  /** How deep a face has melted at a height; `side` is -1 for the northern one and 1 for the southern one. */
  function depth(x, y, side) {
    if (!hollows.size) return 0;
    const [u, v] = [(x - wall.from) / CELL, (y - LOWEST) / RISE];
    const [i, j] = [Math.floor(u), clamp(Math.floor(v), 0, rows - 2)];
    const [a, b] = [u - i, clamp(v - j, 0, 1)];
    const [p, q] = [hollows.get(i), hollows.get(i + 1)];
    if (!p && !q) return 0;
    const s = side < 0 ? 0 : 1;
    return mix(p ? mix(p[s][j], p[s][j + 1], b) : 0, q ? mix(q[s][j], q[s][j + 1], b) : 0, a);
  }
  /** Metres of ice left between the two faces; below nothing where there is a hole. */
  const left = (x, y) => 2 * wall.half(x, y) - depth(x, y, -1) - depth(x, y, 1);

  /** Fire on the ice: melts a hollow round a point, or takes the top down where it burns from above. */
  function melt(x, y, side, radius, amount) {
    const r = radius / CELL;
    const at = (x - wall.from) / CELL;
    const [a, b] = [Math.max(1, Math.ceil(at - r)), Math.min(count - 2, Math.floor(at + r))];
    if (b < a) return;
    hurt = true;
    for (let i = a; i <= b; i++) {
      if (!hollows.has(i)) hollows.set(i, [new Float32Array(rows), new Float32Array(rows)]);
      news.add(i);
      const face = hollows.get(i)[side < 0 ? 0 : 1];
      const u = (i - at) / r;
      for (let j = Math.max(0, Math.ceil((y - radius - LOWEST) / RISE)); j < rows && LOWEST + j * RISE <= y + radius; j++) {
        const near = 1 - Math.hypot(u, (LOWEST + j * RISE - y) / radius);
        // Ice has harder and softer layers.
        if (near > 0) face[j] = Math.min(DEEPEST, face[j] + amount * Math.min(1, near * 1.7) * (0.55 + 0.9 * noise(i / 2.7, j / 1.9)));
      }
      const top = now(xOf(i));
      const over = Math.max(0, 1 - Math.hypot(u, (top - y) / radius));
      if (over > 0 && y > top - radius * 0.5) drop[i] = Math.min(wall.crown(xOf(i)) - ground(xOf(i), wall.centre(xOf(i))) + 2, drop[i] + amount * over * 0.8);
    }
    dirty = dirty ? [Math.min(dirty[0], a), Math.max(dirty[1], b)] : [a, b];
  }

  /** The lowest place where the ice cannot carry what is above it any more: { from, to, y }, or null. */
  function weakest() {
    if (!dirty) return null;
    const [a, b] = [Math.max(0, dirty[0] - 8), Math.min(count - 1, dirty[1] + 8)];
    dirty = null;
    const columns = [];
    for (let i = a; i <= b; i++) {
      const x = xOf(i);
      const foot = Math.max(0, ground(x, wall.centre(x)));
      const gate = wall.gates.find((g) => !shut.has(g) && Math.abs(x - g.at) < g.half);
      columns.push({ x, foot, top: now(x), hole: gate ? foot + gate.high : -Infinity });
    }
    for (let j = 0; j < rows; j++) {
      const y = LOWEST + j * RISE;
      let [start, best] = [-1, null];
      columns.forEach(({ x, foot, top, hole }, k) => {
        const weak = y > foot && y < top - 8 && (y < hole || left(x, y) < 2 * wall.half(x, y) * WEAK);
        if (weak && start < 0) start = k;
        if (!weak) start = -1;
        else if ((k - start) * CELL >= SPAN && (!best || k - start > best[1] - best[0])) best = [start, k];
      });
      if (best) return { from: columns[best[0]].x, to: columns[best[1]].x, y };
    }
    return null;
  }

  /** How steep the cracks run up on both sides of a place that gives way: metres of height per metre. */
  const steep = ({ from, to, y }) => [2.1 + 1.5 * hash(Math.round(from), 7), 2.1 + 1.5 * hash(Math.round(to), Math.round(y) + 3)];

  /** Everything above such a place comes down. Returns what has changed, with the heap it leaves. */
  function collapse(place) {
    const { from, to, y } = place;
    const slopes = steep(place);
    hurt = true;
    const cut = (x) => {
      const out = Math.max(0, from - x, x - to);
      const slope = slopes[x < from ? 0 : 1];
      // It breaks in blocks and not along a line.
      const block = Math.floor(out / 8.5 + 0.35 * hash(Math.floor(x / 8.5), 5));
      return y - 1.5 + slope * (0.25 * out + 0.75 * 8.5 * (block + 1.7 * (hash(block, Math.round(x < from ? from : to)) - 0.5) * (block > 0)));
    };
    const first = Math.round((from - wall.from) / CELL);
    let [a, b] = [first, Math.round((to - wall.from) / CELL)];
    const lies = (i) => cut(xOf(i)) < now(xOf(i)) - 1;
    while (a > 1 && first - a < 60 && lies(a - 1)) a--;
    while (b < count - 2 && b - first < 80 && lies(b + 1)) b++;
    const before = new Float32Array(b - a + 1);
    const after = new Float32Array(b - a + 1);
    let volume = 0;
    for (let i = a; i <= b; i++) {
      const x = xOf(i);
      before[i - a] = now(x);
      const bottom = ground(x, wall.centre(x)) - 3;
      after[i - a] = Math.max(bottom, Math.min(before[i - a], cut(x)));
      drop[i] = wall.crown(x) - after[i - a];
      news.add(i);
      volume += (before[i - a] - after[i - a]) * CELL * 2 * wall.half(x, (before[i - a] + after[i - a]) / 2);
    }
    const read = (list, x) => {
      const at = clamp((x - xOf(a)) / CELL, 0, list.length - 1.001);
      return mix(list[Math.floor(at)], list[Math.floor(at) + 1], at % 1);
    };
    const event = { x0: xOf(a), x1: xOf(b), y, volume, before: (x) => read(before, x), after: (x) => read(after, x) };
    settle(event);
    dirty = [a, b];
    return event;
  }
  function settle(event) {
    event.heap = pile(event);
    for (const g of wall.gates) if (g.at > event.x0 - 12 && g.at < event.x1 + 12 && heapAt(g.at, wall.centre(g.at) + 24 / wall.slant(g.at)) > 2.5) shut.add(g);
    events.push(event);
  }
  const past = {
    take() {
      const records = new Map();
      for (const i of news) records.set(`column ${i}`, { drop: drop[i], faces: hollows.get(i) ?? null });
      news.clear();
      for (; kept < events.length; kept++) {
        const { x0, x1, y, volume } = events[kept];
        records.set(`fall ${kept}`, { x0, x1, y, volume });
      }
      return records;
    },
    give(key, value) {
      const [what, n] = key.split(' ');
      if (what === 'column') {
        if (n >= count || (value.faces && value.faces[0].length !== rows)) return;
        drop[n] = value.drop;
        if (value.faces) hollows.set(Number(n), value.faces);
      } else {
        settle({ ...value });
        events.at(-1).heap.grown = 1;
        kept = events.length;
      }
      hurt = true;
    },
  };

  /** The heap that so much ice makes: highest in the middle, running out on both sides of the Wall. */
  function pile({ x0, x1, volume }) {
    const x = (x0 + x1) / 2;
    const high = clamp(0.42 * Math.cbrt(volume), 3, 27);
    const foot = wall.half(x, ground(x, wall.centre(x)));
    const [wide, reach] = [(x1 - x0) * 0.36 + high * 1.1 + 6, foot + high * 1.95];
    const middle = wall.centre(x);
    const heap = { x, z: middle, high, wide, reach, grown: 0, step: STEP, x0: x - wide - STEP, z0: middle - reach - STEP };
    heap.nx = Math.ceil((2 * wide) / STEP) + 3;
    heap.nz = Math.ceil((2 * reach) / STEP) + 3;
    heap.rise = new Float32Array(heap.nx * heap.nz);
    heap.land = new Float32Array(heap.nx * heap.nz);
    for (let j = 0; j < heap.nz; j++) {
      for (let i = 0; i < heap.nx; i++) {
        const [px, pz] = [heap.x0 + i * STEP, heap.z0 + j * STEP];
        const ragged = 0.22 * (noise(px / 19, pz / 19) - 0.5) + 0.1 * (noise(px / 6, pz / 6) - 0.5);
        const r = Math.hypot((px - x) / wide, ((pz - wall.centre(px)) * wall.slant(px)) / reach) + ragged;
        const lumps = 1 + 0.34 * (noise(px / 11 + 40, pz / 11) - 0.5) + 0.2 * (noise(px / 4.5, pz / 4.5 + 70) - 0.5);
        const n = j * heap.nx + i;
        const edge = i === 0 || j === 0 || i === heap.nx - 1 || j === heap.nz - 1;
        heap.rise[n] = edge ? 0 : high * Math.min(1, 1.3 * Math.max(0, 1 - r)) * lumps;
        heap.land[n] = ground(px, pz);
      }
    }
    heaps.push(heap);
    return heap;
  }
  function sample(heap, list, x, z) {
    const [u, v] = [(x - heap.x0) / STEP, (z - heap.z0) / STEP];
    if (u < 0 || v < 0 || u >= heap.nx - 1 || v >= heap.nz - 1) return 0;
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const n = j * heap.nx + i;
    return mix(mix(list[n], list[n + 1], u - i), mix(list[n + heap.nx], list[n + heap.nx + 1], u - i), v - j);
  }
  /** How high ice lies on the ground at a point, once it has all come down. */
  function heapAt(x, z) {
    let high = 0;
    for (const heap of heaps) high = Math.max(high, sample(heap, heap.rise, x, z));
    return high;
  }
  /** The top of the heaps in world height as they are now, or -Infinity beside them. */
  function heapTop(x, z) {
    let top = -Infinity;
    for (const heap of heaps) {
      const rise = sample(heap, heap.rise, x, z) * heap.grown;
      if (rise > 0.05) top = Math.max(top, sample(heap, heap.land, x, z) + rise);
    }
    return top;
  }

  return {
    CELL,
    heaps,
    /** Everything that has come down: { x0, x1, y, volume, heap }, and before(x) and after(x) while it falls. */
    events,
    past,
    get hurt() {
      return hurt;
    },
    now,
    /** How far the top has come down at most within `reach` metres to both sides. */
    drop(x, reach = 0) {
      let most = dropAt(x);
      for (let d = CELL; d <= reach; d += CELL) most = Math.max(most, dropAt(x - d), dropAt(x + d));
      return most;
    },
    depth,
    left,
    melt,
    weakest,
    steep,
    collapse,
    heapAt,
    heapTop,
    /** Whether there is no way through the Wall at a point any more, because its gate lies buried. */
    shut(x, z) {
      for (const g of shut) if (Math.abs(x - g.at) < g.half + 12 && Math.abs(z - wall.centre(x)) < 70) return true;
      return false;
    },
    shutGates: shut,
  };
}
