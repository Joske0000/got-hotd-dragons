// Farmland: patches with straight edges, each with its own crop, and hedges between them. The ground draws them in
// its shader, trees and grass ask for them here, so this holds the same sums twice: once in JavaScript, once in GLSL.
import { createRandom } from '../kings-landing/shared/kit.js';

export const SIZE = 256;
let noise = null;
/** Soft, seamless clouds of grey for the ground: slope in red and green, value in blue. */
export function detailData() {
  if (noise) return noise;
  const random = createRandom(97);
  const data = new Uint8Array(SIZE * SIZE * 4);
  const fields = [0, 1, 2].map(() => new Float32Array(SIZE * SIZE));
  for (let w = 0; w < 110; w++) {
    const count = 3 + 26 * random() ** 1.5;
    const angle = random() * Math.PI * 2;
    const [kx, kz] = [Math.round(Math.cos(angle) * count), Math.round(Math.sin(angle) * count)];
    const k = Math.hypot(kx, kz);
    if (!k) continue;
    const a = k ** -1.25;
    const phase = random() * 6.28;
    for (let j = 0, n = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE; i++, n++) {
        const t = ((kx * i + kz * j) / SIZE) * Math.PI * 2 + phase;
        const c = Math.cos(t) * a;
        fields[0][n] += c * kx;
        fields[1][n] += c * kz;
        fields[2][n] += Math.sin(t) * a;
      }
    }
  }
  fields.forEach((f, c) => {
    const spread = 2.6 * Math.sqrt(f.reduce((sum, v) => sum + v * v, 0) / f.length);
    for (let n = 0; n < f.length; n++) data[n * 4 + c] = Math.max(0, Math.min(255, 127.5 + (127.5 * f[n]) / spread));
  });
  return (noise = data);
}

const PATCH = 150; // metres, about the width of a field
const BEND = 5300;
/** Colours of the crops up to a share of all fields: grass, hay, ripe corn, ploughed earth, clover, barley. */
const CROPS = [
  [0.25, [0.17, 0.21, 0.045]],
  [0.45, [0.25, 0.23, 0.07]],
  [0.6, [0.36, 0.28, 0.085]],
  [0.72, [0.17, 0.12, 0.065]],
  [0.88, [0.12, 0.19, 0.045]],
  [1.01, [0.2, 0.24, 0.08]],
];

export const FIELDS = `
  // Whole numbers give the same dice on every graphics card and in fields.js.
  vec2 fieldDice(vec2 cell, int salt) {
    uint h = uint(int(cell.x) + 4096) * 73856093u ^ uint(int(cell.y) + 4096) * 19349663u ^ uint(salt) * 83492791u;
    h ^= h >> 13u; h *= 1274126177u; h ^= h >> 16u;
    return vec2(float(h & 1023u), float((h >> 10u) & 1023u)) / 1023.0;
  }
  // Distance to the hedge in metres, and which field it is.
  vec3 fieldAt(vec2 p, vec2 bend) {
    vec2 q = p / ${PATCH}.0 + (bend - 0.5) * 1.5;
    vec2 base = floor(q);
    vec2 owner = base;
    float first = 9.0, second = 9.0;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
      vec2 c = base + vec2(float(a), float(b));
      vec2 o = c + 0.15 + 0.7 * fieldDice(c, 1) - q;
      float far = max(abs(o.x * 0.9 + o.y * 0.25), abs(o.y * 0.9 - o.x * 0.25));
      if (far < first) { second = first; first = far; owner = c; } else second = min(second, far);
    }
    return vec3((second - first) * ${PATCH / 2}.0, owner);
  }
  vec3 cropTone(float crop) {
    return ${CROPS.slice(0, -1).map(([to, c]) => `crop < ${to} ? vec3(${c.join(', ')}) : `).join('')}vec3(${CROPS.at(-1)[1].join(', ')});
  }`;

function dice(x, y, salt) {
  let h = (Math.imul(x + 4096, 73856093) ^ Math.imul(y + 4096, 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return [(h & 1023) / 1023, ((h >>> 10) & 1023) / 1023];
}
/** { edge: metres to the hedge, crop: 0..1, tone: [r, g, b], ploughed, ripe } of the field at a point. */
export function fieldAt(x, z, out = {}) {
  const data = detailData();
  const bend = [0, 0];
  const u = (x / BEND) * SIZE - 0.5;
  const v = (z / BEND) * SIZE - 0.5;
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [f, g] = [u - i, v - j];
  for (let c = 0; c < 2; c++) {
    const at = (a, b) => data[(((b & 255) * SIZE) + (a & 255)) * 4 + c] / 255;
    bend[c] = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  }
  const [qx, qz] = [x / PATCH + (bend[0] - 0.5) * 1.5, z / PATCH + (bend[1] - 0.5) * 1.5];
  const [bx, bz] = [Math.floor(qx), Math.floor(qz)];
  let [first, second, ox, oz] = [9, 9, bx, bz];
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      const d = dice(bx + a, bz + b, 1);
      const [px, pz] = [bx + a + 0.15 + 0.7 * d[0] - qx, bz + b + 0.15 + 0.7 * d[1] - qz];
      const far = Math.max(Math.abs(px * 0.9 + pz * 0.25), Math.abs(pz * 0.9 - px * 0.25));
      if (far < first) [second, first, ox, oz] = [first, far, bx + a, bz + b];
      else second = Math.min(second, far);
    }
  }
  const [crop, turn] = dice(ox, oz, 2);
  out.edge = ((second - first) * PATCH) / 2;
  out.crop = crop;
  out.turn = turn * Math.PI;
  out.tone = CROPS.find(([to]) => crop < to)[1];
  out.ploughed = crop >= 0.6 && crop < 0.72;
  out.ripe = crop >= 0.45 && crop < 0.6;
  return out;
}
