// What grows in the world, for anything that meets it: a dragon that walks through a wood, a fire that spreads.
// Every createTrees() and createGrass() signs in here with its own space; positions in here are world metres.
const lists = new WeakMap();

/**
 * { forests, meadows, scars }: forests are { group, find, hide, show, char, ... } of trees.js, meadows { group, sample }.
 * `scars` remembers trees that were burnt or felled, for when their wood is planted again.
 */
export function plantlifeOf(THREE) {
  if (!lists.has(THREE)) lists.set(THREE, { forests: new Set(), meadows: new Set(), scars: new Scars() });
  return lists.get(THREE);
}

/** Name of a tree ("wood|x,z") -> { char, matrix if it lies }. `past` hands it to world/memory.js in squares. */
class Scars extends Map {
  #squares = new Map(); // square of 200 m -> names of the trees on it
  #news = new Set();
  #squareOf(name) {
    const cut = name.lastIndexOf('|');
    const [x, z] = name.slice(cut + 1).split(',');
    return `${name.slice(0, cut)}|${Math.floor(x / 200)},${Math.floor(z / 200)}`;
  }
  /** Call when something happens to a tree. */
  touch(name) {
    this.#news.add(this.#file(name));
  }
  #file(name) {
    const square = this.#squareOf(name);
    if (!this.#squares.has(square)) this.#squares.set(square, new Set());
    this.#squares.get(square).add(name);
    return square;
  }
  past = {
    take: () => {
      const records = new Map();
      for (const square of this.#news) records.set(square, [...this.#squares.get(square)].map((name) => [name, this.get(name).char, this.get(name).matrix]));
      this.#news.clear();
      return records;
    },
    give: (_, trees) => {
      for (const [name, char, matrix] of trees) {
        this.set(name, { char, matrix });
        this.#file(name);
      }
    },
  };
}

const SIDE = 512;
const CELL = 3; // metres
const COARSE = 4; // cells along one square of the distant map
const CHUNK = 32; // cells along one square of the memory
/**
 * The ground that has burned, as a map every plant and the ground itself look at (burnAt() in wind.js): red is how
 * much is burnt, green how much it glows, blue how much of the snow the heat has melted, all of it for the land round
 * the camera. Alpha is the same land seen from far away: one square for sixteen, so it reaches four times as far, and
 * holds the larger of burnt and melted. Both repeat, so they move along without copying. What is left behind is
 * remembered and comes back with the dragon.
 */
export function createBurnMap(THREE) {
  const data = new Uint8Array(SIDE * SIDE * 4);
  const map = new THREE.DataTexture(data, SIDE, SIDE, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const wrap = (v) => ((v % SIDE) + SIDE) % SIDE;
  let [ci, cj] = [NaN, NaN];
  let [fi, fj] = [NaN, NaN];
  let changed = false;
  let marks = 0; // counts changes, so others can see whether there is anything new
  const HALF = SIDE / 2;
  const slot = (i, j) => (wrap(j) * SIDE + wrap(i)) * 4;

  // ---------- Memory ----------
  const chunks = new Map(); // square of 32 cells -> burnt and melted of each
  const far = new Map(); // coarse square -> how black
  const name = (i, j) => (i + 60000) * 120000 + j + 60000;
  const news = new Set(); // squares that have changed since world/memory.js last asked
  function keep(i, j, n) {
    if (!data[n] && !data[n + 2]) return;
    const key = name(Math.floor(i / CHUNK), Math.floor(j / CHUNK));
    if (!chunks.has(key)) chunks.set(key, new Uint8Array(CHUNK * CHUNK * 2));
    const at = ((j & (CHUNK - 1)) * CHUNK + (i & (CHUNK - 1))) * 2;
    chunks.get(key)[at] = data[n];
    chunks.get(key)[at + 1] = data[n + 2];
  }
  function fetch(i, j, n) {
    data[n] = data[n + 1] = data[n + 2] = 0;
    const chunk = chunks.size && chunks.get(name(Math.floor(i / CHUNK), Math.floor(j / CHUNK)));
    if (!chunk) return;
    const at = ((j & (CHUNK - 1)) * CHUNK + (i & (CHUNK - 1))) * 2;
    data[n] = chunk[at];
    data[n + 2] = chunk[at + 1];
  }
  const inside = (i, j) => i >= ci - HALF && i < ci + HALF && j >= cj - HALF && j < cj + HALF;
  /** Moves the window of the near map to (i, j): keeps what it leaves, fetches what it reaches. */
  function shift(i, j) {
    const [oi, oj] = [ci, cj];
    const old = (a, b) => a >= oi - HALF && a < oi + HALF && b >= oj - HALF && b < oj + HALF;
    const swap = (a, b) => {
      const n = slot(a, b);
      // The cell that lay there before, one window further back.
      const pa = a - SIDE * Math.floor((a - (oi - HALF)) / SIDE);
      const pb = b - SIDE * Math.floor((b - (oj - HALF)) / SIDE);
      keep(pa, pb, n);
      fetch(a, b, n);
    };
    [ci, cj] = [i, j];
    if (!(Math.abs(i - oi) < SIDE && Math.abs(j - oj) < SIDE)) {
      for (let b = j - HALF; b < j + HALF; b++) for (let a = i - HALF; a < i + HALF; a++) swap(a, b);
      return;
    }
    for (let a = i > oi ? oi + HALF : i - HALF; a < (i > oi ? i + HALF : oi - HALF); a++) for (let b = j - HALF; b < j + HALF; b++) if (!old(a, b)) swap(a, b);
    for (let b = j > oj ? oj + HALF : j - HALF; b < (j > oj ? j + HALF : oj - HALF); b++) for (let a = i - HALF; a < i + HALF; a++) if (!old(a, b) && a >= oi - HALF && a < oi + HALF) swap(a, b);
  }
  /** The distant map only has to be laid anew where it comes into reach. */
  function shiftFar(i, j) {
    const old = (a, b) => a >= fi - HALF && a < fi + HALF && b >= fj - HALF && b < fj + HALF;
    for (let b = j - HALF; b < j + HALF; b++) {
      for (let a = i - HALF; a < i + HALF; a++) {
        if (!old(a, b)) data[slot(a, b) + 3] = 0;
      }
    }
    for (const [key, value] of far) {
      const [a, b] = [Math.floor(key / 120000) - 60000, (key % 120000) - 60000];
      if (a >= i - HALF && a < i + HALF && b >= j - HALF && b < j + HALF) data[slot(a, b) + 3] = value;
    }
    [fi, fj] = [i, j];
  }
  function blacken(i, j) {
    const [a, b] = [Math.floor(i / COARSE), Math.floor(j / COARSE)];
    let sum = 0;
    for (let q = 0; q < COARSE; q++) {
      for (let p = 0; p < COARSE; p++) {
        const n = slot(a * COARSE + p, b * COARSE + q);
        sum += Math.max(data[n], data[n + 2]);
      }
    }
    const value = Math.round(sum / (COARSE * COARSE));
    far.set(name(a, b), value);
    data[slot(a, b) + 3] = value;
    news.add(name(Math.floor(i / CHUNK), Math.floor(j / CHUNK)));
  }
  const past = {
    take() {
      const records = new Map();
      for (const key of news) {
        const [a, b] = [(Math.floor(key / 120000) - 60000) * CHUNK, ((key % 120000) - 60000) * CHUNK];
        for (let j = b; j < b + CHUNK; j++) for (let i = a; i < a + CHUNK; i++) if (inside(i, j)) keep(i, j, slot(i, j));
        if (chunks.has(key)) records.set(key, chunks.get(key));
      }
      news.clear();
      return records;
    },
    give(record, chunk) {
      const key = Number(record);
      chunks.set(key, chunk);
      const [a, b] = [(Math.floor(key / 120000) - 60000) * CHUNK, ((key % 120000) - 60000) * CHUNK];
      const sums = new Map();
      for (let n = 0; n < CHUNK * CHUNK; n++) {
        const black = Math.max(chunk[n * 2], chunk[n * 2 + 1]);
        if (!black) continue;
        const square = name(Math.floor((a + (n % CHUNK)) / COARSE), Math.floor((b + Math.floor(n / CHUNK)) / COARSE));
        sums.set(square, (sums.get(square) ?? 0) + black);
      }
      for (const [square, sum] of sums) far.set(square, Math.round(sum / (COARSE * COARSE)));
      marks++;
      changed = true;
    },
  };

  return {
    map,
    CELL,
    SPAN: SIDE * CELL,
    past,
    /** Goes along with the dragon. */
    follow(x, z) {
      const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      if (i === ci && j === cj) return;
      if (Number.isNaN(ci) && !marks) {
        [ci, cj] = [i, j];
        [fi, fj] = [Math.floor(i / COARSE), Math.floor(j / COARSE)];
        return;
      }
      if (!marks) [ci, cj] = [i, j];
      else {
        shift(i, j);
        changed = true;
      }
      const [a, b] = [Math.floor(i / COARSE), Math.floor(j / COARSE)];
      if (Math.abs(a - fi) + Math.abs(b - fj) < 24) return; // never true the first time
      if (!marks) [fi, fj] = [a, b];
      else shiftFar(a, b);
    },
    get marks() {
      return marks;
    },
    inside,
    burnt: (i, j) => data[slot(i, j)] / 255,
    set(i, j, burnt, glow) {
      const n = slot(i, j);
      data[n] = burnt * 255;
      data[n + 1] = glow * 255;
      blacken(i, j);
      marks++;
      changed = true;
    },
    /** How much of the snow at a point of the world is gone, 0..1. */
    melted(x, z) {
      const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      return marks && inside(i, j) ? data[slot(i, j) + 2] / 255 : 0;
    },
    /** Warms the ground round a point; returns how much snow that has taken away, in squares. */
    melt(x, z, radius, amount) {
      const [ci0, cj0] = [x / CELL - 0.5, z / CELL - 0.5];
      const r = radius / CELL;
      let gone = 0;
      for (let j = Math.ceil(cj0 - r); j <= cj0 + r; j++) {
        for (let i = Math.ceil(ci0 - r); i <= ci0 + r; i++) {
          const near = 1 - Math.hypot(i - ci0, j - cj0) / r;
          if (near <= 0 || !inside(i, j)) continue;
          const n = slot(i, j) + 2;
          const before = data[n];
          data[n] = Math.min(255, before + amount * Math.min(1, near * 1.8) * 255);
          if (data[n] === before) continue;
          gone += (data[n] - before) / 255;
          blacken(i, j);
        }
      }
      if (gone) {
        marks++;
        changed = true;
      }
      return gone;
    },
    upload() {
      if (changed) map.needsUpdate = true;
      changed = false;
    },
  };
}
