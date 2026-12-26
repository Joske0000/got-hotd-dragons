// The Wall: a rampart of ice across the whole continent, from sea to sea. Pure maths, used by the page, its workers and
// the tests; ice.js draws it. It runs roughly west to east, so everything about it is a function of x.
//
// map.wall: line [[x, z, crown?], ...] in metres from west to east (a third number fixes the height of the walkway
// between two points that both have one), height above the ground, gates [{ at: x, half, high }].
const STEP = 20;
export const HALF = 7; // half the width on top
const LEAN = 14 / 213; // how much wider it gets on each side per metre further down
const CLEARED = 820; // metres of forest cut down on the far side
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** `ground(x, z)` is the land without the wall. */
export function createWall({ line, height, gates = [] }, ground) {
  // Corners are rounded, but its long straight parts stay straight.
  let points = line.map(([x, z]) => [x, z]);
  for (let round = 0; round < 3; round++) {
    points = points.flatMap(([x, z], i) => {
      if (i === 0 || i === points.length - 1) return [[x, z]];
      return [points[i - 1], points[i + 1]].map(([px, pz]) => {
        const t = Math.min(0.25, 160 / Math.hypot(px - x, pz - z));
        return [mix(x, px, t), mix(z, pz, t)];
      });
    });
  }
  const [from, to] = [points[0][0], points[points.length - 1][0]];
  const count = Math.round((to - from) / STEP) + 1;
  const middle = new Float64Array(count);
  let crown = new Float64Array(count);
  for (let i = 0, k = 1; i < count; i++) {
    const x = from + i * STEP;
    while (k < points.length - 1 && points[k][0] < x) k++;
    const [[ax, az], [bx, bz]] = [points[k - 1], points[k]];
    middle[i] = mix(az, bz, (x - ax) / (bx - ax));
    crown[i] = Math.max(0, ground(x, middle[i])) + height;
  }
  // The walkway does not follow every hollow.
  const lowest = crown.map((v) => v - height * 0.22);
  for (let round = 0; round < 3; round++) {
    const reach = 14;
    crown = crown.map((_, i) => {
      let sum = 0;
      for (let k = -reach; k <= reach; k++) sum += crown[Math.min(count - 1, Math.max(0, i + k))];
      return sum / (2 * reach + 1);
    });
  }
  for (let i = 0; i < count; i++) {
    crown[i] = Math.max(crown[i], lowest[i]);
    const x = from + i * STEP;
    for (let k = 1; k < line.length; k++) {
      const [[ax, , a], [bx, , b]] = [line[k - 1], line[k]];
      if (a === undefined || b === undefined) continue;
      const away = Math.max(0, ax - x, x - bx);
      crown[i] = mix(mix(a, b, Math.min(1, Math.max(0, (x - ax) / (bx - ax)))), crown[i], smooth(0, 700, away));
    }
  }
  const read = (list, x) => {
    const at = Math.min(count - 1.001, Math.max(0, (x - from) / STEP));
    const i = Math.floor(at);
    return mix(list[i], list[i + 1], at - i);
  };
  const [north, south] = [Math.min(...middle), Math.max(...middle)];
  const centre = (x) => read(middle, x);
  const crownAt = (x) => read(crown, x);
  /** Cosine of its direction: what turns metres along z into metres away from it. */
  const slant = (x) => 1 / Math.hypot(1, (centre(x + STEP) - centre(x - STEP)) / (2 * STEP));
  /** Metres from its middle, negative on the far (northern) side; null where there is no wall. */
  function away(x, z) {
    if (x < from || x > to || z < north - CLEARED * 1.2 || z > south + 300) return null;
    return (z - centre(x)) * slant(x);
  }

  // Fire and what it has brought down, see wounds.js; the page puts it in, workers know only the whole Wall.
  let wounds = null;

  return {
    from,
    to,
    gates,
    get wounds() {
      return wounds;
    },
    set wounds(w) {
      wounds = w;
    },
    centre,
    slant,
    crown: crownAt,
    away,
    /** Half its width at height `y`. */
    half: (x, y) => HALF + Math.max(0, crownAt(x) - y) * LEAN,
    /** Its solid surface at a point, or -Infinity beside it. */
    top(x, z) {
      const d = away(x, z);
      if (d === null || Math.abs(d) > 130) return -Infinity;
      const heap = wounds?.heaps.length ? wounds.heapTop(x, z) : -Infinity;
      if (Math.abs(d) > 40) return heap;
      const out = Math.abs(d) - HALF;
      const whole = crownAt(x) - (out > 0 ? out / LEAN : 0);
      return wounds?.hurt ? Math.max(heap, Math.min(whole, wounds.now(x))) : whole;
    },
    /** 0..1, how much of the forest has been cut down there so that nobody comes near unseen. */
    cleared(x, z) {
      const d = away(x, z);
      if (d === null) return 0;
      if (Math.abs(d) < 34) return 1;
      const edge = 60 * Math.sin(x / 170) + 35 * Math.sin(x / 61 + 2);
      return d < 0 ? 1 - smooth(CLEARED * 0.8, CLEARED, -d + edge) : 0.9 * (1 - smooth(40, 170, d + edge * 0.4));
    },
    /** Snow that the wind has piled up at its foot, in metres. */
    drift(x, z) {
      const d = away(x, z);
      if (d === null || Math.abs(d) > 90) return 0;
      return (9 + 4 * Math.sin(x / 43) + 3 * Math.sin(x / 17.3 + 1)) * (1 - smooth(20, 74 + 14 * Math.sin(x / 71), Math.abs(d))) ** 1.5;
    },
  };
}
