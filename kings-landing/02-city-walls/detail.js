// Close-up layer of the city walls: corbels, arrow loops, coping, uneven stones, ivy, stairs, torches,
// timber hoardings, flags and the watch on the walkway. Empty when the camera is far away.
import { createNear } from '../shared/near.js';

export function createWallDetail(THREE, kit, { walls, towers, gates, height, thickness, terrain, quality, seed }) {
  const leafMap = kit.texture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    let n = 991;
    const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 420; i++) {
      const v = 90 + r() * 150;
      ctx.fillStyle = `rgb(${v * 0.72},${v},${v * 0.5})`;
      ctx.save();
      const a = r() * 6.28;
      const d = Math.sqrt(r()) * 112;
      ctx.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      ctx.rotate(r() * 6.28);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.quadraticCurveTo(9, -4, 5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5, 6);
      ctx.quadraticCurveTo(-9, -4, 0, -9);
      ctx.fill();
      ctx.restore();
    }
  });
  const { box, cylinder, cone } = kit;
  const ball = kit.own(new THREE.IcosahedronGeometry(0.5, 1));
  // A watchman, 1.8 m, looking along +z.
  const guard = kit.merge([
    ...[-1, 1].map((s) => ({ geometry: cylinder, x: s * 0.11, sx: 0.17, sy: 0.85, sz: 0.19, color: '#2a2422' })),
    { geometry: cone, y: 0.62, sx: 0.62, sy: 1.5, sz: 0.5, color: '#55606a' },
    { geometry: box, y: 0.45, z: -0.17, sx: 0.58, sy: 1.02, sz: 0.1, rx: 0.06, color: '#b98f3a' },
    { geometry: ball, y: 1.63, sx: 0.23, sy: 0.28, sz: 0.25, color: '#c79a72' },
    { geometry: ball, y: 1.7, z: -0.01, sx: 0.3, sy: 0.26, sz: 0.32, color: '#8d9298' },
    ...[-1, 1].map((s) => ({ geometry: cylinder, x: s * 0.27, y: 0.85, sx: 0.12, sy: 0.6, sz: 0.13, rz: s * 0.12, color: '#55606a' })),
    { geometry: cylinder, x: 0.36, z: 0.08, sx: 0.045, sy: 2.5, sz: 0.045, color: '#5c432e' },
    { geometry: cone, x: 0.36, y: 2.5, z: 0.08, sx: 0.11, sy: 0.32, sz: 0.05, color: '#c3c8cc' },
  ]);
  const plainColor = kit.material({ color: 0xffffff });
  const near = createNear(THREE, kit, {
    quality,
    radius: 190,
    seed,
    pools: {
      stone: { geometry: box, material: kit.masonry({ color: 0xffffff }, { course: 0.9, weather: 0.6 }), capacity: 14000, shadow: true },
      wood: { geometry: box, material: kit.planks({ color: 0xffffff }), capacity: 2600, shadow: true },
      dark: { geometry: box, material: plainColor, capacity: 1600 },
      ring: { geometry: kit.round(26), material: kit.masonry({ color: 0xffffff }, { course: 0.45 }), capacity: 60, shadow: true },
      ivy: {
        geometry: kit.own(new THREE.PlaneGeometry(1, 1)),
        material: kit.material({ color: 0xffffff, side: THREE.DoubleSide, ...(leafMap && { map: leafMap, alphaTest: 0.4 }) }),
        capacity: 1500,
      },
      flame: { geometry: cone, material: kit.material({ color: '#30160a', emissive: '#ff9330', emissiveIntensity: 2.6 }), capacity: 200 },
      guard: { geometry: guard, material: kit.material({ color: 0xffffff, vertexColors: true }), capacity: 120, shadow: true },
    },
  });

  const tones = ['#b9ab93', '#a3957e', '#8f826d', '#c4b7a0', '#9b8b74'];
  // Loose stones sit exactly on the courses of the texture, which are counted from y = 0.
  const onCourse = (y, course) => Math.round(y / course) * course + 0.03;
  const oak = ['#6b4c32', '#5a3f2a', '#7a5a3c'];

  walls.forEach(({ x, z, dx, dz, length, ry, g, outer }, index) => {
    near.add(x, g + height * 0.6, z, (put, r) => {
      // u along the wall, v up from the ground, o outwards from the wall face (negative side: towards the city).
      const at = (u, v, o, side = outer) => ({ x: x + dx * u - dz * side * (thickness / 2 + o), y: g + v, z: z + dz * u + dx * side * (thickness / 2 + o), ry });
      const top = height;
      for (const side of [outer, -outer]) {
        for (let u = -length / 2 + 0.6; u < length / 2; u += 1.25) {
          put('stone', { ...at(u, top - 0.75, 0.3, side), sx: 0.5, sy: 0.75, sz: 0.7, color: tones[1] });
          put('stone', { ...at(u, top - 1.25, 0.14, side), sx: 0.42, sy: 0.5, sz: 0.35, color: tones[2] });
        }
        put('stone', { ...at(0, top - 7.5, 0.08, side), sx: length + 0.5, sy: 0.45, sz: 0.35, color: tones[3] });
        for (const u of [-length / 4, length / 4]) {
          put('stone', { ...at(u, top + 2.3, 0.2, side), sx: length / 4 + 0.3, sy: 0.28, sz: 1.15, color: tones[3] });
          put('dark', { ...at(u, top + 0.95, 0.61, side), sx: 0.16, sy: 1.05, sz: 0.04, color: '#17120e' });
          put('dark', { ...at(u, top + 1.4, 0.61, side), sx: 0.5, sy: 0.14, sz: 0.04, color: '#17120e' });
        }
        // Stones that stand a little proud of the face.
        for (let n = 0; n < 20; n++) {
          const w = r.range(0.7, 1.7);
          put('stone', { ...at(r.range(-0.5, 0.5) * (length - w), onCourse(g + r.range(0, 11.5), 0.7) - g, 0.02, side), sx: w, sy: 0.64, sz: r.range(0.1, 0.26), color: r.pick(tones) });
        }
        // Sloping foot.
        put('stone', { ...at(0, -1, 0.15, side), sx: length + 0.4, sy: 3.2, sz: 1.1, color: tones[2] });
        put('stone', { ...at(0, 2.2, 0.1, side), sx: length + 0.4, sy: 0.3, sz: 0.75, color: tones[0] });
      }
      // Loops low in the outer face.
      if (index % 2) {
        put('dark', { ...at(0, 8, 0.04), sx: 0.22, sy: 1.8, sz: 0.1, color: '#17120e' });
        for (const s of [-1, 1]) put('stone', { ...at(s * 0.35, 7.8, 0.05), sx: 0.42, sy: 2.2, sz: 0.24, color: tones[3] });
        put('stone', { ...at(0, 9.9, 0.05), sx: 1.4, sy: 0.4, sz: 0.3, color: tones[3] });
      }
      if (r() < 0.2) {
        const centre = r.range(-2, 2);
        const tall = r.range(6, 15);
        const side = r() < 0.6 ? outer : -outer;
        for (let n = 0; n < 46; n++) {
          const v = r() * tall;
          const spread = (1 - v / tall) * 4 + 0.6;
          const s = r.range(1.1, 2);
          put('ivy', { ...at(centre + r.range(-spread, spread), v + 0.4, r.range(0.25, 0.5), side), sx: s, sy: s, rx: r.range(-0.35, 0.35), rz: r() * 6.28, color: r.pick(['#5f7a35', '#4b6630', '#77893f', '#6b5f2c']) });
        }
      }
      if (index % 3 === 0) {
        const p = at(1, top + 2.1, -0.7, -outer);
        put('dark', { ...p, sx: 0.12, sy: 0.9, sz: 0.12, color: '#2b2826' });
        put('flame', { ...p, y: p.y + 0.9, sx: 0.34, sy: 0.75, sz: 0.34 });
      }
      if (index % 4 === 1) put('guard', { x: x + dx * r.range(-3, 3) - dz * outer * 1.8, y: g + top + 0.7, z: z + dz * r.range(-3, 3) + dx * outer * 1.8, ry: Math.atan2(-dz * outer, dx * outer) + r.range(-0.5, 0.5) });
      // Timber hoarding hung over the outer face.
      if (index % 9 === 4) {
        put('wood', { ...at(0, top - 0.5, 1.6), sx: 8, sy: 0.25, sz: 2.6, color: oak[1] });
        put('wood', { ...at(0, top - 0.3, 2.8), sx: 8, sy: 1.5, sz: 0.15, color: oak[0] });
        for (let u = -3.9; u <= 3.9; u += 1.95) {
          put('wood', { ...at(u, top - 0.3, 2.8), sx: 0.22, sy: 3.3, sz: 0.25, color: oak[2] });
          put('wood', { ...at(u, top - 2.6, 1.1), sx: 0.2, sy: 2.9, sz: 0.2, color: oak[2] });
        }
        put('wood', { ...at(0, top + 3, 1.7), sx: 8.6, sy: 0.18, sz: 3.6, color: oak[1] });
      }
      // Stairs down to the city.
      if (index % 14 === 7) {
        for (let n = 0; n < 34; n++) put('stone', { ...at(-9 + n * 0.55, 0, 1.2, -outer), y: Math.min(g, terrain.getHeight(x, z)) - 1, sx: 0.6, sy: 1 + (n + 1) * (top / 34), sz: 2.2, color: tones[n % 2] });
      }
    });
  });

  for (const { x, z, g, h, roofed, slits } of towers) {
    near.add(x, g + h * 0.6, z, (put, r) => {
      const around = (a, v, d) => ({ x: x + Math.cos(a) * d, y: g + v, z: z + Math.sin(a) * d, ry: Math.PI / 2 - a });
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2;
        put('stone', { ...around(a, h - 4.5, 7.5), sx: 0.6, sy: 1.1, sz: 1.3, color: tones[1] });
      }
      for (let i = 0; i < 14; i++) put('stone', { ...around((i / 14) * Math.PI * 2, h + 2.5, 7.6), sx: 1.85, sy: 0.26, sz: 1.5, color: tones[3] });
      for (const v of [11, 20]) put('ring', { x, y: g + v, z, sx: 14.6, sy: 0.55, sz: 14.6, color: tones[3] });
      put('ring', { x, y: g + h - 3.7, z, sx: 16.8, sy: 0.4, sz: 16.8, color: tones[0] });
      for (const [a, level] of slits) {
        for (const s of [-1, 1]) put('stone', { ...around(a + s * 0.085, level - 0.25, 7), sx: 0.45, sy: 2.7, sz: 0.4, color: tones[3] });
        put('stone', { ...around(a, level + 2.2, 7), sx: 1.6, sy: 0.45, sz: 0.5, color: tones[3] });
        put('stone', { ...around(a, level - 0.45, 7), sx: 1.5, sy: 0.3, sz: 0.7, color: tones[0] });
      }
      for (let n = 0; n < 60; n++) put('stone', { ...around(r() * 6.28, onCourse(g + r.range(5, h - 6), 0.6) - g, 6.92), sx: r.range(0.7, 1.4), sy: 0.55, sz: r.range(0.12, 0.3), color: r.pick(tones) });
      const pole = roofed ? h + 10 : h + 0.5;
      put('dark', { x, y: g + pole, z, sx: 0.14, sy: roofed ? 4 : 8, sz: 0.14, color: '#3b2c1f' });
      const flag = g + pole + (roofed ? 2.4 : 6);
      for (let n = 0; n < 5; n++) put('dark', { x: x + 0.45 + n * 0.55, y: flag - n * 0.05, z: z + Math.sin(n * 1.2) * 0.16, sx: 0.58, sy: 1.5 - n * 0.16, sz: 0.05, ry: -Math.cos(n * 1.2) * 0.3, color: n % 2 ? '#7a1a1c' : '#8c2022' });
      if (!roofed) for (const a of [0.8, 3.6]) put('guard', { ...around(a, h + 0.5, 5.4) });
      if (roofed) for (let i = 0; i < 8; i++) put('wood', { ...around((i / 8) * Math.PI * 2, h + 0.4, 5.9), sx: 0.3, sy: 1.1, sz: 0.3, color: oak[0] });
    });
  }

  for (const { y, world, ry } of gates) {
    const c = world(0, 14, 0);
    near.add(c.x, c.y, c.z, (put, r) => {
      const part = (name, px, py, pz, sx, sy, sz, color, extra = {}) => put(name, { ...world(px, py, pz), sx, sy, sz, ry, color, ...extra });
      for (const f of [-1, 1]) {
        for (const side of [-1, 1]) {
          for (const [px, py] of [[side * 7.6, 5]]) {
            part('dark', px, py, f * 8.5, 0.14, 1.1, 0.14, '#2b2826');
            part('flame', px, py + 1.1, f * 8.5, 0.5, 1.1, 0.5, '#ffffff');
          }
          for (let n = 0; n < 30; n++) part('stone', side * 15.5 + r.range(-5.4, 5.4), onCourse(y + r.range(3, 30), 0.6) - y, f * 10.55, r.range(0.7, 1.7), 0.55, r.range(0.12, 0.3), r.pick(tones));
          part('dark', side * 15.5, 27, f * 10.55, 1.4, 4.4, 0.2, '#17120e');
          for (const v of [19.6, 27]) {
            for (const s of [-1, 1]) part('stone', side * 15.5 + s * 0.95, v, f * 10.65, 0.5, 4.8, 0.45, tones[3]);
            part('stone', side * 15.5, v + 4.7, f * 10.65, 2.9, 0.5, 0.6, tones[3]);
          }
          put('guard', { ...world(side * 7.2, 0.1, f * 10.4), ry: ry + (f < 0 ? Math.PI : 0) });
        }
        // Worn paving in the gateway.
        for (let px = -4; px <= 4; px += 2) for (let n = 0; n < 4; n++) part('stone', px + (n % 2) * 0.4, -0.12, f * (1.2 + n * 2), 1.9, 0.2, 1.9, r.pick(tones));
      }
    });
  }

  return near;
}
