// Close-up layer of the Red Keep: window tracery and sills, corbels, blind arcades, coping, loose stones,
// torches, flags, guards and courtyard furniture. Empty when the camera is far away.
import { createNear } from '../shared/near.js';

export function createKeepDetail(THREE, kit, { sites, y, center, quality, seed }) {
  const { box, cylinder, cone } = kit;
  const { frame } = kit.lancet();
  const plain = kit.material({ color: 0xffffff });
  const ball = kit.own(new THREE.IcosahedronGeometry(0.5, 1));
  const guard = kit.merge([
    ...[-1, 1].map((s) => ({ geometry: cylinder, x: s * 0.11, sx: 0.17, sy: 0.85, sz: 0.19, color: '#2a2422' })),
    { geometry: cone, y: 0.62, sx: 0.62, sy: 1.5, sz: 0.5, color: '#3c3a3d' },
    { geometry: box, y: 0.4, z: -0.17, sx: 0.6, sy: 1.08, sz: 0.1, rx: 0.06, color: '#7c1c20' },
    { geometry: ball, y: 1.7, sx: 0.3, sy: 0.34, sz: 0.32, color: '#8d9298' },
    ...[-1, 1].map((s) => ({ geometry: cylinder, x: s * 0.27, y: 0.85, sx: 0.12, sy: 0.6, sz: 0.13, rz: s * 0.12, color: '#3c3a3d' })),
    { geometry: cylinder, x: 0.36, z: 0.08, sx: 0.045, sy: 2.5, sz: 0.045, color: '#5c432e' },
    { geometry: cone, x: 0.36, y: 2.5, z: 0.08, sx: 0.11, sy: 0.32, sz: 0.05, color: '#c3c8cc' },
  ]);
  const near = createNear(THREE, kit, {
    quality,
    radius: 180,
    seed,
    pools: {
      frame: { geometry: frame, material: kit.masonry({ color: 0xffffff }, { course: 0.5, weather: 0.5 }), capacity: 700, shadow: true },
      stone: { geometry: box, material: kit.masonry({ color: 0xffffff }, { course: 0.9, weather: 0.6 }), capacity: 11000, shadow: true },
      plain: { geometry: box, material: plain, capacity: 2500 },
      drum: { geometry: cylinder, material: plain, capacity: 500, shadow: true },
      flame: { geometry: cone, material: kit.material({ color: '#30160a', emissive: '#ff9330', emissiveIntensity: 2.6 }), capacity: 160 },
      guard: { geometry: guard, material: kit.material({ color: 0xffffff, vertexColors: true }), capacity: 80, shadow: true },
    },
  });
  const reds = ['#d2a78f', '#c0957e', '#b0866f', '#dcb8a2'];
  const greys = ['#b3ada3', '#a19b91', '#8f8a82', '#c2bcb1'];

  for (const [x, v, z, a, width, height] of sites.windows) {
    near.add(x, v, z, (put) => put('frame', { x, y: v, z, sx: width, sy: height, sz: 0.45, ry: a, color: '#dfc0ac' }));
  }

  for (const t of sites.towers) {
    const tones = t.grey ? greys : reds;
    // A point on the outline of the tower: position, direction and width of one repeat.
    function ring(count, out, visit) {
      if (t.round) {
        const r = t.size / 2 + out;
        const n = Math.max(8, Math.round((r * 6.283) / count));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.2832;
          visit(t.x + Math.sin(a) * r, t.z + Math.cos(a) * r, a, i);
        }
      } else {
        const r = t.size / 2 + out;
        const n = Math.max(2, Math.round((r * 2) / count));
        for (let f = 0; f < 4; f++) {
          const a = (f * Math.PI) / 2;
          for (let i = 0; i < n; i++) {
            const o = ((i + 0.5) / n - 0.5) * r * 2;
            visit(t.x + Math.sin(a) * r + Math.cos(a) * o, t.z + Math.cos(a) * r - Math.sin(a) * o, a, i);
          }
        }
      }
    }
    near.add(t.x, y + t.height * 0.9, t.z, (put, r) => {
      const top = y + t.height;
      ring(1.3, 0.45, (x, z, ry) => {
        put('stone', { x, y: top - 4, z, sx: 0.55, sy: 1, sz: 1.2, ry, color: tones[1] });
        put('stone', { x: x - Math.sin(ry) * 0.25, y: top - 4.6, z: z - Math.cos(ry) * 0.25, sx: 0.4, sy: 0.6, sz: 0.8, ry, color: tones[2] });
      });
      ring(3.4, 0.9, (x, z, ry) => put('stone', { x, y: top + 0.95, z, sx: 3.2, sy: 0.22, sz: 1.3, ry, color: tones[3] }));
      if (t.roof) {
        const tip = top + t.roof + 2;
        for (let n = 0; n < 5; n++) put('plain', { x: t.x + 0.4 + n * 0.5, y: tip - n * 0.05, z: t.z + Math.sin(n * 1.2) * 0.15, sx: 0.53, sy: 1.2 - n * 0.15, sz: 0.05, ry: -Math.cos(n * 1.2) * 0.3, color: n % 2 ? '#5c0f14' : '#7a171c' });
        // Lead ribs and little dormers on the spire.
        const half = t.size * 0.49;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.2832;
          const slope = Math.hypot(half, t.roof);
          put('plain', { x: t.x + Math.sin(a) * half, y: top + 1, z: t.z + Math.cos(a) * half, sx: 0.16, sy: slope, sz: 0.16, rx: -Math.atan2(half, t.roof), ry: a, color: '#8b8f95' });
        }
      } else if (t.size > 12 && t.size < 30) for (const a of [0.7, 3.4]) put('guard', { x: t.x + Math.sin(a) * t.size * 0.38, y: top + 1, z: t.z + Math.cos(a) * t.size * 0.38, ry: a });
      if (r() < 0.8) put('plain', { x: t.x, y: top + 1, z: t.z, sx: 1.4, sy: 0.12, sz: 1.4, color: '#4a3626' });
    });
    // String courses get dentils, the shaft gets stones of uneven depth; one item per storey.
    for (const v of [t.base + 4, ...t.bands]) {
      near.add(t.x, y + v, t.z, (put, r) => {
        if (v !== t.base + 4) ring(1.2, 0.28, (x, z, ry) => put('stone', { x, y: y + v - 0.5, z, sx: 0.5, sy: 0.5, sz: 0.55, ry, color: tones[0] }));
        ring(2.6, 0, (x, z, ry) => {
          for (let k = 0; k < 2; k++) {
            const row = Math.round((y + v + r.range(1.5, 12)) / 0.8) * 0.8 + 0.03;
            if (row > y + t.height - 6) continue;
            put('stone', { x: x + Math.cos(ry) * r.range(-1, 1), y: row, z: z - Math.sin(ry) * r.range(-1, 1), sx: r.range(0.8, 1.7), sy: 0.74, sz: r.range(0.15, 0.4), ry, color: r.pick(tones) });
          }
        });
      });
    }
  }

  sites.curtain.forEach(({ x, z, dx, dz, length, ry }, index) => {
    near.add(x, y + 18, z, (put, r) => {
      const at = (u, v, o, side = 1) => ({ x: x + dx * u + dz * side * (4 + o), y: y + v, z: z + dz * u - dx * side * (4 + o), ry });
      for (const side of [-1, 1]) {
        for (let u = -length / 2 + 0.6; u < length / 2; u += 1.25) put('stone', { ...at(u, 22.5, 0.35, side), sx: 0.55, sy: 0.9, sz: 0.8, color: greys[1] });
        put('stone', { ...at(0, 15, 0.1, side), sx: length + 0.4, sy: 0.45, sz: 0.4, color: greys[3] });
        for (let n = 0; n < 14; n++) put('stone', { ...at(r.range(-0.45, 0.45) * length, Math.round((y + r.range(2, 21)) / 1) - y + 0.03, 0, side), sx: r.range(1, 2.2), sy: 0.94, sz: r.range(0.15, 0.4), color: r.pick(greys) });
      }
      for (const u of [-length / 4, length / 4]) put('stone', { ...at(u, 26.6, 0.2), sx: length / 4 + 0.3, sy: 0.3, sz: 1.4, color: greys[3] });
      put('plain', { ...at(length / 4, 9, 0.03), sx: 0.25, sy: 2, sz: 0.1, color: '#17120e' });
      if (index % 3 === 0) {
        const p = at(1, 6, 0.6, -1);
        put('plain', { ...p, sx: 0.14, sy: 1.1, sz: 0.14, color: '#2b2826' });
        put('flame', { ...p, y: p.y + 1.1, sx: 0.4, sy: 0.9, sz: 0.4 });
      }
      if (index % 5 === 2) put('guard', { ...at(0, 24.6, -1.6), ry: Math.atan2(dz, -dx) });
    });
  });

  // Set-offs, crockets and a niche on every buttress.
  for (const [x, base, z, side] of sites.buttresses) {
    near.add(x, base + 16, z, (put) => {
      for (const v of [6, 13]) put('stone', { x, y: base + v, z, sx: 3.6, sy: 0.6, sz: 5.4, color: reds[0] });
      put('plain', { x, y: base + 8, z: z + side * 2.52, sx: 1.1, sy: 3.4, sz: 0.1, color: '#2a1a14' });
      put('drum', { x, y: base + 8, z: z + side * 2.6, sx: 0.7, sy: 2.3, sz: 0.5, color: '#cfa38c' });
      put('drum', { x, y: base + 10.3, z: z + side * 2.6, sx: 0.4, sy: 0.5, sz: 0.4, color: '#cfa38c' });
    });
  }

  // Courtyards: a well, carts, crates, braziers, soldiers on duty.
  const [cx, cz] = center;
  for (const [dx, dz] of [[-150, -20], [-80, -50], [-70, 14], [-20, 78], [60, 60], [70, -100], [-150, 92], [0, -80]]) {
    near.add(cx + dx, y, cz + dz, (put, r) => {
      const [x, z] = [cx + dx, cz + dz];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.2832;
        put('stone', { x: x + Math.sin(a) * 1.6, y, z: z + Math.cos(a) * 1.6, sx: 0.85, sy: 1.1, sz: 0.4, ry: a, color: r.pick(greys) });
      }
      for (const s of [-1, 1]) put('plain', { x: x + s * 1.6, y, z, sx: 0.2, sy: 3.2, sz: 0.2, color: '#5a3f2a' });
      put('plain', { x, y: y + 3.1, z, sx: 3.8, sy: 0.2, sz: 2.2, color: '#7a4a34' });
      for (let i = 0; i < 9; i++) {
        const a = r() * 6.28;
        const d = r.range(5, 13);
        const s = r.range(0.7, 1.2);
        put(r() < 0.5 ? 'drum' : 'plain', { x: x + Math.sin(a) * d, y: y + 0.2, z: z + Math.cos(a) * d, sx: s, sy: s, sz: s, ry: a, color: r.pick(['#8a6a43', '#6e5438', '#9a7b50']) });
      }
      for (const a of [1, 4]) {
        put('drum', { x: x + Math.sin(a) * 7, y: y + 0.2, z: z + Math.cos(a) * 7, sx: 0.8, sy: 1.1, sz: 0.8, color: '#2b2826' });
        put('flame', { x: x + Math.sin(a) * 7, y: y + 1.3, z: z + Math.cos(a) * 7, sx: 0.7, sy: 1.1, sz: 0.7 });
        put('guard', { x: x + Math.sin(a) * 9, y: y + 0.25, z: z + Math.cos(a) * 9, ry: a });
      }
    });
  }
  return near;
}
