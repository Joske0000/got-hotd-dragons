// Things only seafarers build: a horse of the sea in stone and a hull that is still all ribs.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice } from '../../builder/maths.js';

/** Two units tall, upright on its curled tail, looking to +z. */
export function seahorse(THREE, kit) {
  const s = sculpt(THREE);
  const [stone, edge] = ['#ffffff', '#dcdad2'];
  const body = [[0, 0.3, 0.3, 0.03], [0, 0.17, 0.33, 0.045], [0, 0.07, 0.2, 0.06], [0, 0.12, 0.02, 0.08], [0, 0.34, -0.12, 0.11], [0, 0.66, -0.12, 0.16], [0, 0.98, 0.02, 0.23], [0, 1.28, 0.06, 0.22], [0, 1.52, -0.05, 0.14], [0, 1.72, -0.07, 0.13], [0, 1.86, 0.04, 0.14]];
  s.add(pipe(THREE, body, 16), stone);
  for (let i = 3; i < body.length - 2; i++) for (const t of [0, 0.5]) {
    const [p, q] = [body[i], body[i + 1]];
    const [y, z, r] = [1, 2, 3].map((k) => p[k] + (q[k] - p[k]) * t);
    s.add(new THREE.TorusGeometry(r * 0.99, 0.022, 5, 18), edge, { at: [0, y, z], turn: [Math.PI / 2 + Math.atan2(q[2] - p[2], q[1] - p[1]), 0, 0] });
  }
  s.add(pipe(THREE, [[0, 1.86, 0.04, 0.135], [0, 1.83, 0.2, 0.085], [0, 1.76, 0.36, 0.05], [0, 1.72, 0.46, 0.06], [0, 1.71, 0.49, 0.01]], 10), stone);
  for (let k = 0; k < 6; k++) s.add(new THREE.ConeGeometry(0.035, 0.2 - k * 0.012, 6), edge, { at: [0, 1.99 - k * 0.1, 0.02 - k * 0.055], turn: [-0.5 - k * 0.28, 0, 0] });
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(0.03, 8, 6), edge, { at: [d * 0.12, 1.88, 0.11] });
    s.add(new THREE.CircleGeometry(0.24, 9, -0.7, 2.1), edge, { at: [d * 0.16, 1.28, -0.02], turn: [0.3, d * -1.1, 0], scale: [d, 1, 1] });
  }
  // Fin on the back.
  s.add(new THREE.CircleGeometry(0.36, 11, 0.5, 2.1), edge, { at: [0, 0.96, -0.12], turn: [0, Math.PI / 2, 0], scale: [1, 1, 1] });
  return kit.own(s.build());
}

/** A ship of 36 m on the stocks, x to the bow. `stage` 0..1: how many strakes are on. Its keel lies at y = 0. */
export function skeleton(THREE, kit, stage) {
  const s = sculpt(THREE);
  const L = 36;
  const fresh = ['#c79f68', '#bd935c', '#d0aa75', '#b58a55'];
  const half = (t) => [3.5 * (1 - Math.abs(t) ** 2.7), 4.4 + 1.9 * Math.abs(t) ** 3, 0.35 + 1.3 * Math.abs(t) ** 4];
  const point = (t, b, out = 0) => {
    const [w, rail, keel] = half(t);
    return [(t * L) / 2, keel + (rail - keel) * (1 - Math.cos(b)) ** 0.85, w * Math.sin(b) ** 0.7 + out];
  };
  s.add(new THREE.BoxGeometry(L * 0.86, 0.5, 0.45), '#8a6540', { at: [0, 0.25, 0] });
  s.add(pipe(THREE, [[15, 0.4, 0, 0.26], [17.2, 1.8, 0, 0.26], [18.4, 4.2, 0, 0.24], [18.8, 7.6, 0, 0.2]], 7), '#8a6540');
  s.add(pipe(THREE, [[-15, 0.4, 0, 0.26], [-17, 1.8, 0, 0.26], [-18, 4.4, 0, 0.24], [-18.6, 7.2, 0, 0.18]], 7), '#8a6540');
  for (let i = -15; i <= 15; i++) {
    const t = i / 16.4;
    const side = Array.from({ length: 6 }, (_, k) => point(t, 0.12 + (k / 5) * 1.45));
    for (const d of [-1, 1]) s.add(pipe(THREE, side.map(([x, y, z], k) => [x, y + (k === 5 ? 0.7 : 0), z * d, 0.15 - k * 0.012]), 5), fresh[(i + 16) % 4]);
    if (i % 3 === 0 && Math.abs(i) < 14) s.add(new THREE.BoxGeometry(0.22, 0.24, half(t)[0] * 1.9), '#a07a4c', { at: [(t * L) / 2, 3.3, 0] });
  }
  const strakes = 10;
  const on = Math.round(strakes * stage);
  for (let j = 0; j < on; j++) for (const d of [-1, 1]) {
    const position = [];
    const n = 26;
    const ends = j === on - 1 && stage < 1 ? 0.35 + 0.3 * dice(j, d) : 1; // the topmost one is not finished
    for (let i = 0; i < n * ends; i++) {
      const [t0, t1] = [i, i + 1].map((k) => (k / n) * 2 - 1).map((t) => t * 0.985);
      const [b0, b1] = [j, j + 1].map((k) => 0.05 + (k / strakes) * 1.52);
      const q = [point(t0, b0, 0.24), point(t1, b0, 0.24), point(t1, b1, 0.17), point(t0, b1, 0.17)].map(([x, y, z]) => [x, y, z * d]);
      for (const k of d > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) position.push(...q[k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    s.add(g, fresh[(j * 3 + (d > 0 ? 1 : 0)) % 4]);
  }
  return kit.own(s.build());
}
