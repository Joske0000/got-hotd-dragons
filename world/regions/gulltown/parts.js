// What only the port of the Vale has: arches the sea and the rain have left in the white cliff, the burning tower of its
// lords, gulls in stone and the ribs of whales.
import { pipe, sculpt } from '../../../kings-landing/shared/sculpt.js';
import { dice, wave } from '../../builder/maths.js';

export const LIVERY = { coat: '#b9b4a6', cape: '#c4622a', helm: '#c3c8ca' };
export const CLOTHS = ['#6b7f8c', '#8a8578', '#4f6a78', '#a59a82', '#7a5a4c', '#4b5560', '#b8b2a2'];

/** Broken white rock, in metres; use it with crags(). */
export function chalkRock(THREE, kit, color) {
  const map = kit.texture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e6e6e2';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0, i = 0; y < h; i++) {
      const thick = 10 + dice(i, 1) ** 2 * 44;
      const v = Math.floor(205 + 48 * dice(i, 2));
      ctx.fillStyle = `rgba(${v},${v},${v - 5},0.7)`;
      ctx.fillRect(0, y, w, thick);
      // Thin beds of flint lie in the white.
      ctx.fillStyle = `rgba(70,68,62,${0.12 + 0.3 * dice(i, 3)})`;
      for (let x = 0; x < w; x += 5) if (dice(i, x, 9) > 0.32) ctx.fillRect(x, y + 2 * dice(i, x, 4), 5, 1 + 1.6 * dice(i, x, 5));
      y += thick;
    }
    for (let i = 0; i < 900; i++) {
      const v = Math.floor(165 + 88 * dice(i, 7));
      ctx.fillStyle = `rgba(${v},${v},${v - 6},0.34)`;
      ctx.fillRect(dice(i, 8) * w, dice(i, 9) * h, 1 + dice(i, 10) * 5, 2 + dice(i, 11) * 26);
    }
  });
  return kit.shade(kit.material({ color, map, normalMap: kit.normalMap(map, 2), vertexColors: true, roughness: 0.95 }), { metric: [13, 26], weather: 1, moss: 0.5 });
}

/** Breaks a smooth body into rock: every point moves by up to `much` metres. */
const crags = (much, k) => (v) => {
  const [a, b] = [v.x + v.y * 0.7 + k * 31, v.z - v.y * 0.6 + k * 17];
  const rough = (p, q) => wave(p * 14, q * 14) + 0.55 * wave(p * 47 + 9, q * 47);
  v.x += much * rough(a, b);
  v.y += much * 0.6 * rough(b + 50, a);
  v.z += much * rough(a + 90, b + 20);
  // Beds that stand out and beds the rain has eaten.
  const bed = 1 + 0.05 * Math.sign(Math.sin(v.y * 1.9 + k)) * much;
  v.z *= bed;
  return v;
};

/** An arch of living rock over a way: `span` between its feet, `ceil` metres of room; it looks to +z, its floor is y = 0. Great ones need more, smaller faces: `fine` times as many each way. */
export function naturalArch(THREE, kit, { span, ceil, fine = 1 }, k = 0) {
  const s = sculpt(THREE);
  const thick = [10.5, 9.6, 8.6, 6.8, 6.4, 5, 5.4, 4.4, 5, 5.2, 6.4, 6.2, 8, 8.4, 9.8, 10.2, 11];
  const last = 16 * fine;
  const line = Array.from({ length: last + 1 }, (_, i) => {
    const j = Math.min(15, Math.floor(i / fine));
    const r = thick[j] + (thick[j + 1] - thick[j]) * (i / fine - j);
    const t = (i / last) * Math.PI;
    return [-(span / 2 + r) * Math.cos(t), i === 0 || i === last ? -7 : (ceil + r) * Math.sin(t) ** 0.62, 0, r * 1.02];
  });
  s.add(pipe(THREE, line, 30 * fine).toNonIndexed(), (v) => (v.y > ceil + 6.5 ? '#a9b184' : v.y < 1.5 ? '#c9c7ba' : '#ffffff'), { scale: [1, 1, 1.35], shape: crags(1.2, k) });
  // Blocks that have come down beside it.
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const r = 1.2 + 2.4 * dice(i, k);
    s.add(new THREE.DodecahedronGeometry(r, 1), '#f4f4ef', { at: [side * (span / 2 + 4 + 8 * dice(k, i)), r * 0.3, (dice(i, k, 2) - 0.5) * 24], shape: crags(0.5, i) });
  }
  return kit.own(s.build());
}

/** A pillar the sea has cut from the cliff, one metre across and one high at y = 0..1; four different ones. */
export function seaStack(THREE, kit, n) {
  const s = sculpt(THREE);
  // Half of it is below the water; the waves have hollowed it out where they strike.
  const g = new THREE.CylinderGeometry(0.34, 0.5, 1, 34, 34).translate(0, 0.5, 0).toNonIndexed();
  s.add(g, (v) => (v.y > 0.985 ? '#9fa87a' : v.y < 0.5 ? '#77776c' : '#ffffff'), {
    shape: (v) => {
      const r = Math.hypot(v.x, v.z);
      const [p, q] = r > 1e-6 ? [v.x / r, v.z / r] : [0, 0];
      const face = wave(p * 60 + n * 91, q * 60 + v.y * 70) * 0.38 + wave(p * 190 + n * 37, q * 190 + v.y * 160) * 0.2;
      const bed = 0.028 * Math.sign(Math.sin(v.y * 52 + n * 2 + 1.4 * wave(p * 50, q * 50)));
      const sea = 0.2 * Math.exp(-(((v.y - 0.5) / 0.05) ** 2));
      const lean = 0.16 * (n % 2 ? 1 : -1) * v.y * v.y;
      const pinch = 1 + face + bed - sea;
      return v.set(v.x * pinch + lean, v.y * (v.y > 0.9 ? 1 + 0.05 * wave(v.x * 90 + n * 9, v.z * 90) : 1), v.z * pinch * (0.8 + 0.12 * n));
    },
  });
  return kit.own(s.build());
}

/** The arms of the lords: a white tower that burns, about 1 high and flat, looking to +z. */
export function burningTower(THREE, kit) {
  const s = sculpt(THREE);
  const box = (w, h, x, y, tone, d = 0.1) => s.add(new THREE.BoxGeometry(w, h, d), tone, { at: [x, y, 0] });
  box(0.4, 0.5, 0, 0.27, '#f4f1e8');
  box(0.52, 0.07, 0, 0.05, '#ddd8ca', 0.12);
  box(0.5, 0.07, 0, 0.53, '#ddd8ca', 0.12);
  for (const x of [-0.2, 0, 0.2]) box(0.1, 0.09, x, 0.61, '#f4f1e8');
  for (const [x, y] of [[-0.08, 0.38], [0.1, 0.34], [0, 0.14]]) box(0.06, 0.12, x, y, '#2a211c', 0.13);
  for (const [x, h, r, tone] of [[-0.17, 0.3, 0.09, '#d9531f'], [0.18, 0.34, 0.09, '#d9531f'], [0, 0.52, 0.15, '#e8791f'], [0.03, 0.32, 0.09, '#ffc347'], [-0.09, 0.38, 0.09, '#ef8f28']]) {
    s.add(new THREE.ConeGeometry(r, h, 7), tone, { at: [x, 0.6 + h / 2, 0], scale: [1, 1, 0.4], shape: (v) => v.set(v.x + 0.05 * Math.sin((v.y / h) * 7 + x * 20), v.y, v.z) });
  }
  return kit.own(s.build());
}

/** A gull that spreads its wings, 2 across, looking to +z. */
export function stoneGull(THREE, kit) {
  const s = sculpt(THREE);
  s.add(pipe(THREE, [[0, 0.2, -0.55, 0.03], [0, 0.32, -0.3, 0.13], [0, 0.46, 0, 0.2], [0, 0.66, 0.2, 0.15], [0, 0.84, 0.28, 0.12], [0, 0.88, 0.4, 0.07], [0, 0.85, 0.56, 0.01]], 11), '#ffffff');
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(1, 14, 8), '#f2f2ee', { scale: [0.55, 0.035, 0.2], at: [d * 0.5, 0.86, -0.04], turn: [0.1, 0, d * 0.62] });
    s.add(new THREE.SphereGeometry(1, 12, 8), '#c4c8ca', { scale: [0.3, 0.028, 0.13], at: [d * 0.98, 1.12, -0.1], turn: [0.1, d * 0.3, d * 0.2] });
    s.add(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 6), '#d9a94c', { at: [d * 0.08, 0.16, 0] });
  }
  return kit.own(s.build());
}

/** Jaw of a whale set up as a gate, 1 high. */
export function whaleGate(THREE, kit) {
  const s = sculpt(THREE);
  for (const d of [-1, 1]) s.add(pipe(THREE, [[d * 0.34, -0.1, 0, 0.05], [d * 0.4, 0.3, 0, 0.044], [d * 0.33, 0.68, 0, 0.036], [d * 0.13, 0.94, 0, 0.026], [d * -0.03, 1.02, 0, 0.014]], 8), '#e9e3cf');
  return kit.own(s.build());
}
