// Broken rock as a seamless picture: beds and blocks whose faces are tilted planes, split again and again into
// smaller ones, as frost and falls leave them. Red and green hold the slope, blue the tone, alpha how open a
// point is (0 deep in a crack). A worker makes it once, see land-worker.js.
import { createRandom } from '../kings-landing/shared/kit.js';

export const STONE = 512;

export function stoneData() {
  const random = createRandom(411);
  const N = STONE;
  const height = new Float32Array(N * N);
  const tone = new Float32Array(N * N);
  const gap = new Float32Array(N * N).fill(1);
  // Edges are bent a little, by waves that close at the borders of the picture.
  const waves = Array.from({ length: 14 }, () => [Math.round(random.range(-9, 9)), Math.round(random.range(-9, 9)), random() * 6.28, random() * 6.28]);
  const bendX = new Float32Array(N * N);
  const bendY = new Float32Array(N * N);
  for (const [kx, ky, p, q] of waves) {
    const a = 0.006 / (1 + Math.hypot(kx, ky) * 0.35);
    for (let j = 0, n = 0; j < N; j++) {
      for (let i = 0; i < N; i++, n++) {
        const t = ((kx * i + ky * j) / N) * Math.PI * 2;
        bendX[n] += a * Math.sin(t + p);
        bendY[n] += a * Math.sin(t + q);
      }
    }
  }
  // [columns, rows, height, share of edges that stand open]: flat beds first, then upright blocks, then rubble.
  for (const [cols, rows, size, open] of [[3, 7, 1, 0.3], [8, 5, 0.65, 0.22], [15, 21, 0.3, 0.12], [41, 34, 0.14, 0.08], [90, 97, 0.06, 0]]) {
    const cells = Array.from({ length: cols * rows }, () => ({
      x: random.range(0.08, 0.92), y: random.range(0.08, 0.92), h: random() - 0.5, a: random.range(-1, 1) * 1.1, b: random.range(-1, 1) * 1.1, tone: random() - 0.5, open: random(),
    }));
    for (let j = 0, n = 0; j < N; j++) {
      for (let i = 0; i < N; i++, n++) {
        const u = (i / N + bendX[n] + 1) * cols;
        const v = (j / N + bendY[n] + 1) * rows;
        const [cu, cv] = [Math.floor(u), Math.floor(v)];
        let [first, second, own, next, du, dv] = [9, 9, null, null, 0, 0];
        for (let b = -1; b <= 1; b++) {
          for (let a = -1; a <= 1; a++) {
            const cell = cells[((cv + b + rows) % rows) * cols + ((cu + a + cols) % cols)];
            const [ox, oy] = [cu + a + cell.x - u, cv + b + cell.y - v];
            const d = ox * ox + oy * oy;
            if (d < first) [second, next, first, own, du, dv] = [first, own, d, cell, ox, oy];
            else if (d < second) [second, next] = [d, cell];
          }
        }
        height[n] += size * (own.h - own.a * du - own.b * dv);
        tone[n] += own.tone * size;
        if (next && (own.open + next.open) % 1 < open) {
          const wide = 0.07 * (0.4 + own.open);
          const edge = Math.min(1, (Math.sqrt(second) - Math.sqrt(first)) / wide);
          gap[n] = Math.min(gap[n], 1 - (1 - edge) * (size > 0.5 ? 1 : 0.7));
        }
      }
    }
  }
  // What lies lower than its surroundings gets less light and gathers dirt.
  const around = height.slice();
  const row = new Float32Array(N);
  const R = 9;
  for (const [step, line] of [[1, N], [N, 1]]) {
    for (let k = 0; k < N; k++) {
      let sum = 0;
      for (let i = -R; i <= R; i++) sum += around[k * line + ((i + N) % N) * step];
      for (let i = 0; i < N; i++) {
        row[i] = sum / (2 * R + 1);
        sum += around[k * line + ((i + R + 1) % N) * step] - around[k * line + ((i - R + N) % N) * step];
      }
      for (let i = 0; i < N; i++) around[k * line + i * step] = row[i];
    }
  }
  const data = new Uint8Array(N * N * 4);
  const byte = (v) => Math.max(0, Math.min(255, 255 * v));
  for (let j = 0, n = 0; j < N; j++) {
    for (let i = 0; i < N; i++, n++) {
      const at = (a, b) => {
        const m = ((j + b + N) % N) * N + ((i + a + N) % N);
        return height[m] + gap[m] * 0.12;
      };
      // Steps are far steeper than faces: squeezed together so that both can be told apart.
      data[n * 4] = byte(0.5 + 0.5 * Math.tanh((at(1, 0) - at(-1, 0)) * 11));
      data[n * 4 + 1] = byte(0.5 + 0.5 * Math.tanh((at(0, 1) - at(0, -1)) * 11));
      data[n * 4 + 2] = byte(0.5 + tone[n] * 0.42 + (random() - 0.5) * 0.1);
      data[n * 4 + 3] = byte((0.72 + (height[n] - around[n]) * 1.1) * (0.25 + 0.75 * gap[n]));
    }
  }
  return data;
}

/** A heap of stones the surf has rounded, large ones among small ones; the same four channels as above. */
export function shingleData() {
  const random = createRandom(733);
  const N = STONE;
  const height = new Float32Array(N * N).fill(-1);
  const tone = new Float32Array(N * N).fill(0.2);
  const slope = new Float32Array(N * N * 2);
  const lay = (r) => {
    const [cx, cy, turn, flat, own] = [random() * N, random() * N, random() * 6.28, random.range(0.55, 0.95), random()];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    // Large stones stick out, but all of them lie on the same bed.
    const base = random() * 7 - r * 0.25;
    const R = Math.ceil(r);
    for (let j = -R; j <= R; j++) {
      for (let i = -R; i <= R; i++) {
        const u = (i * c + j * s) / r;
        const v = (-i * s + j * c) / (r * flat);
        // Between a circle and a square, as worn stones are.
        const d = Math.abs(u) ** 2.5 + Math.abs(v) ** 2.5;
        if (d >= 1) continue;
        const y = base + r * 0.62 * (1 - d) ** 0.5;
        const n = ((Math.round(cy + j) + N * 2) % N) * N + ((Math.round(cx + i) + N * 2) % N);
        if (y <= height[n]) continue;
        height[n] = y;
        // A pale vein through some of them.
        const vein = own > 0.8 && Math.abs(u + v * 0.5 - 0.2 + 0.06 * Math.sin(v * 9)) < 0.07 ? 0.35 : 0;
        tone[n] = own * 0.75 + vein;
        const steep = Math.min(1.6, 0.62 * d ** 0.6 / Math.max(0.15, (1 - d) ** 0.5));
        const l = Math.hypot(u, v) || 1;
        slope[n * 2] = (-(u * c - v * s) / l) * steep;
        slope[n * 2 + 1] = (-(u * s + v * c) / l) * steep;
      }
    }
  };
  for (const [count, from, to] of [[9000, 4, 8], [2600, 7, 14], [420, 13, 26], [46, 24, 44]]) for (let k = 0; k < count; k++) lay(random.range(from, to));
  const data = new Uint8Array(N * N * 4);
  const byte = (v) => Math.max(0, Math.min(255, 255 * v));
  for (let j = 0, n = 0; j < N; j++) {
    for (let i = 0; i < N; i++, n++) {
      // How far the neighbours rise above a point tells how dark it is there.
      let shade = 0;
      for (let k = 0; k < 8; k++) {
        const m = ((j + Math.round(Math.sin(k * 0.785) * 5) + N) % N) * N + ((i + Math.round(Math.cos(k * 0.785) * 5) + N) % N);
        shade += Math.max(0, Math.min(9, height[m] - height[n]));
      }
      data[n * 4] = byte(0.5 + slope[n * 2] * 0.3);
      data[n * 4 + 1] = byte(0.5 + slope[n * 2 + 1] * 0.3);
      data[n * 4 + 2] = byte(tone[n] + (random() - 0.5) * 0.08);
      data[n * 4 + 3] = byte(1 - shade / 34);
    }
  }
  return data;
}
