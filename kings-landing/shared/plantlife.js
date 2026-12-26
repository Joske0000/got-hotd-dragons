// What grows in the world, for anything that meets it: a dragon that walks through a wood, a fire that spreads.
// Every createTrees() and createGrass() signs in here with its own space; positions in here are world metres.
const lists = new WeakMap();

/** { forests, meadows }: forests are { group, find, hide, show, char, ... } of trees.js, meadows { group, sample }. */
export function plantlifeOf(THREE) {
  if (!lists.has(THREE)) lists.set(THREE, { forests: new Set(), meadows: new Set() });
  return lists.get(THREE);
}

const SIDE = 512;
const CELL = 3; // metres
/**
 * The ground that has burned round the camera, as a map every plant and the ground itself look at (burnAt() in
 * wind.js): red is how much is burnt, green how much it glows, blue how much of the snow the heat has melted. The map
 * repeats, so it moves along without copying.
 */
export function createBurnMap(THREE) {
  const data = new Uint8Array(SIDE * SIDE * 4);
  const map = new THREE.DataTexture(data, SIDE, SIDE, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const wrap = (v) => ((v % SIDE) + SIDE) % SIDE;
  let ci = NaN;
  let cj = NaN;
  let changed = false;
  let marks = 0; // counts changes, so others can see whether there is anything new
  const HALF = SIDE / 2;
  return {
    map,
    CELL,
    SPAN: SIDE * CELL,
    /** Forgets what is left behind. */
    follow(x, z) {
      const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      if (i === ci && j === cj) return;
      if (marks) {
        const di = Math.min(SIDE, Math.abs(i - ci));
        const dj = Math.min(SIDE, Math.abs(j - cj));
        for (let k = 0; k < di; k++) {
          const column = wrap(i > ci ? i + HALF - 1 - k : i - HALF + k);
          for (let r = 0; r < SIDE; r++) data.fill(0, (r * SIDE + column) * 4, (r * SIDE + column) * 4 + 4);
        }
        for (let k = 0; k < dj; k++) {
          const row = wrap(j > cj ? j + HALF - 1 - k : j - HALF + k);
          data.fill(0, row * SIDE * 4, (row + 1) * SIDE * 4);
        }
        changed = true;
      }
      [ci, cj] = [i, j];
    },
    get marks() {
      return marks;
    },
    inside: (i, j) => i >= ci - HALF && i < ci + HALF && j >= cj - HALF && j < cj + HALF,
    burnt: (i, j) => data[(wrap(j) * SIDE + wrap(i)) * 4] / 255,
    set(i, j, burnt, glow) {
      const n = (wrap(j) * SIDE + wrap(i)) * 4;
      data[n] = burnt * 255;
      data[n + 1] = glow * 255;
      marks++;
      changed = true;
    },
    /** How much of the snow at a point of the world is gone, 0..1. */
    melted(x, z) {
      const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      return marks && this.inside(i, j) ? data[(wrap(j) * SIDE + wrap(i)) * 4 + 2] / 255 : 0;
    },
    /** Warms the ground round a point; returns how much snow that has taken away, in squares. */
    melt(x, z, radius, amount) {
      const [ci0, cj0] = [x / CELL - 0.5, z / CELL - 0.5];
      const r = radius / CELL;
      let gone = 0;
      for (let j = Math.ceil(cj0 - r); j <= cj0 + r; j++) {
        for (let i = Math.ceil(ci0 - r); i <= ci0 + r; i++) {
          const near = 1 - Math.hypot(i - ci0, j - cj0) / r;
          if (near <= 0 || !this.inside(i, j)) continue;
          const n = (wrap(j) * SIDE + wrap(i)) * 4 + 2;
          const now = Math.min(255, data[n] + amount * Math.min(1, near * 1.8) * 255);
          gone += (now - data[n]) / 255;
          data[n] = now;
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
