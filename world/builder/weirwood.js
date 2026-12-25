// A white tree with red leaves and a face in its trunk. Returns `grow(forest)`, to be given to stage.finish().
import { pipe, sculpt } from '../../kings-landing/shared/sculpt.js';
import { createRandom } from '../../kings-landing/shared/kit.js';

/** `yaw` is where the face looks, `mood` 'sad' or 'angry'. `y(x, z)` is where fallen leaves come to rest. */
export function plantWeirwood(THREE, { kit, add, ground }, { x: hx, z: hz, yaw = 0, size = 1.25, mood = 'sad', seed = 5, snow = 0, foot = ground(hx, hz), rest = ground, fallen: count = 420 }) {
  const random = createRandom(seed);
  const WHITE = '#ece7dd';
  const tips = [];
  const s = sculpt(THREE);
  const bark = (v) => (Math.sin(v.y * 5 + Math.sin(v.x * 4 + v.z * 3) * 2) > 0.86 ? '#cfc8bb' : WHITE);
  s.add(pipe(THREE, [[0, -0.6, 0, 2.7], [0, 0.6, 0.05, 2.05], [0.1, 2.6, 0.1, 1.72], [0, 5, 0.05, 1.6], [-0.3, 7.4, -0.2, 1.5], [-0.2, 9.4, 0, 1.1]], 26, 9, 0.1), bark);
  for (let k = 0; k < 11; k++) {
    const a = k * 0.571 + 0.2;
    const l = random.range(3.6, 7);
    const at = (d, y, r) => [Math.sin(a + d * 0.06) * d, y, Math.cos(a + d * 0.06) * d, r];
    s.add(pipe(THREE, [at(1.2, 0.9, 0.75), at(2.2, 0.35, 0.55), at(l * 0.7, 0.02, 0.32), at(l, -0.35, 0.08)], 9), bark);
  }
  const grow = (from, a, tilt, l, r, depth) => {
    const mid = [from[0] + Math.sin(a) * Math.cos(tilt) * l * 0.5, from[1] + Math.sin(tilt) * l * 0.55, from[2] + Math.cos(a) * Math.cos(tilt) * l * 0.5];
    const end = [from[0] + Math.sin(a + 0.25) * Math.cos(tilt) * l, from[1] + Math.sin(tilt) * l * 0.95, from[2] + Math.cos(a + 0.25) * Math.cos(tilt) * l];
    s.add(pipe(THREE, [[...from, r], [...mid, r * 0.74], [...end, r * 0.45]], depth > 1 ? 6 : 10), bark);
    tips.push(end);
    if (depth > 1) tips.push(mid);
    if (depth === 3) return;
    const n = depth ? 3 : 4;
    for (let k = 0; k < n; k++) grow(k % 2 ? end : [0, 1, 2].map((i) => mid[i] * 0.4 + end[i] * 0.6), a + (k - (n - 1) / 2) * 0.75 + random.range(-0.2, 0.2), tilt * 0.7 + random.range(-0.1, 0.4), l * random.range(0.5, 0.68), r * 0.5, depth + 1);
  };
  for (let k = 0; k < 7; k++) grow([0, 6.4 + (k % 3) * 1.3, 0], k * 0.898, 0.35 + (k % 3) * 0.22, random.range(6.2, 8), 0.78, 0);

  // The face: deep eyes, a mouth, red sap running down.
  const [sap, deep] = ['#7d120e', '#2b0706'];
  const angry = mood === 'angry';
  const on = (x, y) => [x, y, Math.sqrt(Math.max(0.1, 1.74 ** 2 - x * x)) + 0.02];
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(0.3, 12, 8), deep, { at: on(d * 0.58, 3.5), turn: [0, d * 0.35, d * (angry ? 0.55 : 0.35)], scale: [1.2, angry ? 0.5 : 0.62, 0.5] });
    s.add(pipe(THREE, angry ? [[...on(d * 0.12, 3.46), 0.14], [...on(d * 0.6, 3.84), 0.2], [...on(d * 1.1, 4.12), 0.07]] : [[...on(d * 0.2, 3.72), 0.1], [...on(d * 0.6, 3.92), 0.16], [...on(d * 1.02, 3.66), 0.06]], 8), WHITE);
    for (const [o, l] of [[0.42, 1.3], [0.6, 2], [0.76, 0.9]]) s.add(pipe(THREE, [[...on(d * o, 3.36), 0.07], [...on(d * (o + 0.03), 3.36 - l * 0.5), 0.05], [...on(d * o, 3.36 - l), 0.025]], 6), sap);
  }
  s.add(pipe(THREE, [[...on(0, 3.45), 0.07], [on(0, 3)[0], 3, on(0, 3)[2] + 0.12, 0.17], [...on(0, 2.72), 0.1]], 9), WHITE);
  if (angry) {
    // A mouth twisted in hatred, one corner lower than the other.
    s.add(pipe(THREE, [[...on(-0.86, 1.42), 0.03], [...on(-0.6, 1.86), 0.15], [...on(-0.1, 2.08), 0.25], [...on(0.45, 1.95), 0.19], [...on(0.95, 1.62), 0.04]], 10), deep);
    s.add(pipe(THREE, [[...on(-0.8, 1.84), 0.03], [...on(-0.2, 2.42), 0.11], [...on(0.5, 2.24), 0.1], [...on(0.98, 1.86), 0.03]], 9), WHITE);
    s.add(pipe(THREE, [[...on(-0.5, 1.5), 0.03], [...on(0, 1.72), 0.12], [...on(0.55, 1.62), 0.03]], 9), WHITE);
  } else s.add(pipe(THREE, [[...on(-0.6, 1.92), 0.05], [...on(-0.32, 2.14), 0.15], [...on(0, 2.2), 0.21], [...on(0.32, 2.14), 0.15], [...on(0.6, 1.92), 0.05]], 9), deep);
  for (const [o, l] of [[-0.25, 0.8], [0.1, 1.2], [0.36, 0.6]]) s.add(pipe(THREE, [[...on(o, angry ? 1.62 : 1.95), 0.06], [...on(o, (angry ? 1.62 : 1.95) - l), 0.02]], 6), sap);
  add(kit.own(s.build()), kit.shade(kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.75 }), { snow }), hx, foot - 0.1, hz, size, size, size, { ry: yaw });

  const RED = ['#c22018', '#a81c16', '#d8392a', '#8f1512'];
  const [c, w] = [Math.cos(yaw), Math.sin(yaw)];
  return (forest) => {
    for (const [x, y, z] of tips) for (let k = 0; k < 5; k++) {
      const big = random.range(1.2, 2.1) * size;
      const [px, py, pz] = [x + random.range(-1, 1), y + random.range(-0.9, 0.7), z + random.range(-1, 1)].map((v) => v * size);
      add(forest.sprig, forest.leaves, hx + px * c + pz * w, foot + py - big * 0.4, hz - px * w + pz * c, big, big, big, { ry: random() * 6.28, rz: random.range(-0.5, 0.5), color: random.pick(RED) });
    }
    const leaf = kit.material({ color: 0xffffff, side: THREE.DoubleSide });
    for (let k = 0; k < count; k++) {
      const [a, r] = [random() * 6.283, 2 + Math.sqrt(random()) * 10.5 * size];
      const [x, z] = [hx + Math.sin(a) * r, hz + Math.cos(a) * r];
      add(kit.box, leaf, x, rest(x, z) + 0.03, z, random.range(0.14, 0.34), 0.015, random.range(0.12, 0.26), { ry: random() * 6, shadow: false, color: random.pick(RED) });
    }
  };
}
