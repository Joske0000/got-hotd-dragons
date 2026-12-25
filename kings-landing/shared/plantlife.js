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
 * wind.js): red is how much is burnt, green how much it glows. The map repeats, so it moves along without copying.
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
    upload() {
      if (changed) map.needsUpdate = true;
      changed = false;
    },
  };
}
