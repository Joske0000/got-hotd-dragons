// Works out pieces of the shared land away from the page, so flying never stalls: ground tiles, trees, the maps
// of the distance to the coast that the sea needs, and the picture for the world map.
import { packSoil } from '../kings-landing/shared/grass.js';
import { createLand } from './land.js';
import { shingleData, stoneData } from './stone.js';

let land = null;

const jobs = {
  /** A square of ground: `res` × `res` cells and a skirt that hides gaps to coarser neighbours. */
  tile({ x, z, size, res }) {
    const step = size / res;
    const n = res + 3; // one extra point on every side for the slopes
    const heights = new Float32Array(n * n);
    let highest = -Infinity;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) highest = Math.max(highest, (heights[j * n + i] = land.getHeight(x + (i - 1) * step, z + (j - 1) * step)));
    }
    if (highest < -26) return [{ empty: true }, []];
    const side = res + 1;
    const total = side * side + 4 * side;
    const position = new Float32Array(total * 3);
    const normal = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);
    const low = new Float32Array(total);
    const grow = new Uint8Array(total * 4);
    const crag = new Float32Array(total * 2);
    const spot = {};
    const h = (i, j) => heights[(j + 1) * n + i + 1];
    for (let j = 0, k = 0; j < side; j++) {
      for (let i = 0; i < side; i++, k++) {
        const y = h(i, j);
        position.set([i * step, y, j * step], k * 3);
        const gx = (h(i + 1, j) - h(i - 1, j)) / (2 * step);
        const gz = (h(i, j + 1) - h(i, j - 1)) / (2 * step);
        const length = Math.hypot(gx, 1, gz);
        normal.set([-gx / length, 1 / length, -gz / length], k * 3);
        land.describe(x + i * step, z + j * step, y, spot);
        color.set([spot.r, spot.g, spot.b], k * 3);
        grow.set([spot.snow * 255, spot.wood * 255, spot.farm * 255, spot.sand * 255], k * 4);
        crag[k * 2] = spot.crag;
        crag[k * 2 + 1] = spot.ashen;
        // The height this point has on the next coarser grid; the shader slides between the two.
        low[k] = i % 2 && j % 2 ? (h(i + 1, j - 1) + h(i - 1, j + 1)) / 2 : i % 2 ? (h(i - 1, j) + h(i + 1, j)) / 2 : j % 2 ? (h(i, j - 1) + h(i, j + 1)) / 2 : y;
      }
    }
    for (let e = 0, k = side * side; e < 4; e++) {
      for (let i = 0; i < side; i++, k++) {
        const from = [i, side * res + i, i * side, i * side + res][e];
        const drop = step * 1.5 + 2;
        position.set([position[from * 3], position[from * 3 + 1] - drop, position[from * 3 + 2]], k * 3);
        normal.set(normal.subarray(from * 3, from * 3 + 3), k * 3);
        color.set(color.subarray(from * 3, from * 3 + 3), k * 3);
        grow.set(grow.subarray(from * 4, from * 4 + 4), k * 4);
        crag.set(crag.subarray(from * 2, from * 2 + 2), k * 2);
        low[k] = low[from] - drop;
      }
    }
    return [{ position, normal, color, low, grow, crag, highest }, [position, normal, color, low, grow, crag]];
  },

  trees({ x, z, size }) {
    const list = land.trees(x, z, size);
    return [{ list }, [list]];
  },

  /** The maps of the grass for a square of `count` × `count` points; see kings-landing/shared/grass.js. */
  turf({ x, z, count, step }) {
    const soil = new Float32Array(count * count * 4);
    const tone = new Uint8Array(count * count * 4);
    const spot = {};
    for (let j = 0, n = 0; j < count; j++) {
      for (let i = 0; i < count; i++, n += 4) {
        const grows = land.growth(x + (i + 0.5) * step, z + (j + 0.5) * step, spot);
        spot.color = spot;
        packSoil(soil, tone, n, grows ? spot : null, land.getHeight(x + i * step, z + j * step));
      }
    }
    return [{ soil, tone }, [soil, tone]];
  },

  /** Height, how much loose snow lies there, and the slope (as the x and z of an upright vector), for snow.js. */
  snow({ x, z, count, step }) {
    const snow = new Float32Array(count * count * 4);
    const spot = {};
    let most = 0;
    const smooth = (a, b, v) => {
      const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const h = new Float32Array(count * count);
    for (let j = 0, n = 0; j < count; j++) for (let i = 0; i < count; i++, n++) h[n] = land.getHeight(x + i * step, z + j * step);
    for (let j = 0, n = 0; j < count; j++) {
      for (let i = 0; i < count; i++, n++) {
        const gx = (h[n + (i < count - 1 ? 1 : 0)] - h[n - (i ? 1 : 0)]) / (step * (i && i < count - 1 ? 2 : 1));
        const gz = (h[n + (j < count - 1 ? count : 0)] - h[n - (j ? count : 0)]) / (step * (j && j < count - 1 ? 2 : 1));
        const [px, pz] = [x + i * step, z + j * step];
        let lies = 0;
        if (h[n] > 0.5) {
          land.describe(px, pz, h[n], spot);
          lies = smooth(0.4, 0.8, spot.snow) * (1 - smooth(0.4, 0.75, Math.hypot(gx, gz))) * (1 - 0.3 * spot.wood) * land.loose(px, pz);
        }
        most = Math.max(most, lies);
        snow.set([h[n], lies, -gx, -gz], n * 4);
      }
    }
    return [{ snow, most }, [snow]];
  },

  /** Metres to the nearest shore, positive on water, for `count` × `count` points; `open` adds how wide the water is. */
  shore({ x, z, size, count, reach, open }) {
    const step = size / count;
    const total = count * count;
    const heights = new Float32Array(total);
    land.withoutStacks(() => {
      for (let j = 0, n = 0; j < count; j++) for (let i = 0; i < count; i++, n++) heights[n] = land.getHeight(x + (i + 0.5) * step, z + (j + 0.5) * step);
    });
    // Every point passes on the nearest piece of shoreline it knows of, which gives smooth, exact distances.
    const px = new Float32Array(total).fill(1e6);
    const pz = new Float32Array(total).fill(1e6);
    for (let j = 1; j < count - 1; j++) {
      for (let i = 1; i < count - 1; i++) {
        const n = j * count + i;
        const y = heights[n];
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const other = heights[n + di + dj * count];
          if (y < 0 === other < 0) continue;
          const t = y / (y - other);
          if (Math.hypot(di * t, dj * t) < Math.hypot(px[n] - i, pz[n] - j)) [px[n], pz[n]] = [i + di * t, j + dj * t];
        }
      }
    }
    const pull = (n, i, j, m) => {
      if (px[m] < 1e5 && (px[m] - i) ** 2 + (pz[m] - j) ** 2 < (px[n] - i) ** 2 + (pz[n] - j) ** 2) [px[n], pz[n]] = [px[m], pz[m]];
    };
    for (let round = 0; round < 2; round++) {
      for (let j = 1; j < count; j++) {
        for (let i = 1; i < count - 1; i++) for (const m of [-1, -count, -count - 1, -count + 1]) pull(j * count + i, i, j, j * count + i + m);
        for (let i = count - 2; i >= 0; i--) pull(j * count + i, i, j, j * count + i + 1);
      }
      for (let j = count - 2; j >= 0; j--) {
        for (let i = count - 2; i > 0; i--) for (const m of [1, count, count + 1, count - 1]) pull(j * count + i, i, j, j * count + i + m);
        for (let i = 1; i < count; i++) pull(j * count + i, i, j, j * count + i - 1);
      }
    }
    const data = new Float32Array(total * 2);
    for (let j = 0, n = 0; j < count; j++) {
      for (let i = 0; i < count; i++, n++) {
        const d = Math.min(reach, Math.hypot(px[n] - i, pz[n] - j) * step);
        data[n * 2] = (heights[n] < 0 ? d : -d) / reach;
        data[n * 2 + 1] = 1;
      }
    }
    if (open) {
      // Share of water in the surroundings: 1 at sea, small on rivers and lakes.
      const sums = new Float64Array((count + 1) * (count + 1));
      for (let j = 0; j < count; j++) for (let i = 0, row = 0; i < count; i++) sums[(j + 1) * (count + 1) + i + 1] = sums[j * (count + 1) + i + 1] + (row += heights[j * count + i] < 0 ? 1 : 0);
      const r = Math.round(open / step);
      for (let j = 0, n = 0; j < count; j++) {
        for (let i = 0; i < count; i++, n++) {
          const [i0, i1, j0, j1] = [Math.max(0, i - r), Math.min(count, i + r + 1), Math.max(0, j - r), Math.min(count, j + r + 1)];
          const share = (sums[j1 * (count + 1) + i1] - sums[j0 * (count + 1) + i1] - sums[j1 * (count + 1) + i0] + sums[j0 * (count + 1) + i0]) / ((i1 - i0) * (j1 - j0));
          const t = Math.min(1, Math.max(0, (share - 0.28) / 0.27));
          data[n * 2 + 1] = t * t * (3 - 2 * t);
        }
      }
    }
    return [{ data }, [data]];
  },

  stone() {
    const [rock, shingle] = [stoneData(), shingleData()];
    return [{ rock, shingle }, [rock, shingle]];
  },

  /** The whole world from above, as pixels for a canvas. */
  picture({ count }) {
    const step = (land.half * 2) / count;
    const at = (i) => -land.half + (i + 0.5) * step;
    const heights = new Float32Array(count * count);
    for (let j = 0, n = 0; j < count; j++) for (let i = 0; i < count; i++, n++) heights[n] = land.getHeight(at(i), at(j));
    const pixels = new Uint8ClampedArray(count * count * 4);
    const spot = {};
    for (let j = 0, n = 0; j < count; j++) {
      for (let i = 0; i < count; i++, n++) {
        const y = heights[n];
        let tone;
        if (y < 0) {
          const shallow = Math.exp(y / 7);
          tone = [0.03 + 0.07 * shallow, 0.085 + 0.16 * shallow, 0.13 + 0.15 * shallow];
        } else {
          land.describe(at(i), at(j), y, spot);
          const gx = (heights[n + (i < count - 1 ? 1 : 0)] - heights[n - (i ? 1 : 0)]) / (2 * step);
          const gz = (heights[n + (j < count - 1 ? count : 0)] - heights[n - (j ? count : 0)]) / (2 * step);
          const light = 1 + (gx * 1.5 - gz * 1.5) / Math.hypot(gx, gz, 1);
          tone = [spot.r, spot.g, spot.b].map((v, k) => (v + ([0.72, 0.76, 0.8][k] - v) * spot.snow) * Math.max(0.35, light));
          // Aged paper shows through.
          tone = tone.map((v, k) => v * 0.86 + [0.42, 0.33, 0.2][k] * 0.14);
        }
        for (let k = 0; k < 3; k++) pixels[n * 4 + k] = 255 * Math.min(1, tone[k]) ** (1 / 2.2);
        pixels[n * 4 + 3] = 255;
      }
    }
    return [{ pixels }, [pixels]];
  },
};

let ready = null;
self.onmessage = async ({ data: { id, job, options } }) => {
  if (job === 'start') {
    ready = Promise.all(
      options.regions.map(async ({ origin, half_size, outworks, place, layout, terrain }) => ({ origin, half_size, outworks, place, terrain: (await import(new URL(terrain, self.location.href).href)).createTerrainMath(layout) }))
    ).then(
      (seats) => {
        land = createLand(options.map, seats);
        self.postMessage({ state: 'ready' });
        return true;
      },
      (error) => self.postMessage({ state: 'failed', reason: error.message })
    );
    return;
  }
  if (!(await ready)) return;
  const [result, arrays] = jobs[job](options);
  self.postMessage({ id, result }, arrays.map((a) => a.buffer));
};
