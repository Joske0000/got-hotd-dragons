// Close-up layer of the harbour: coping and mooring gear on the quay, pier planks and ropes, timbering,
// doors and shutters of the warehouses, treadwheels, fish, nets and hoops. Empty when the camera is far away.
import { between, createNear, rope } from '../shared/near.js';

export function createHarbourDetail(THREE, kit, { sites, DECK, quality, seed }) {
  const { box, cone } = kit;
  const drum = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0));
  const line = kit.own(new THREE.CylinderGeometry(0.5, 0.5, 1, 5, 1, true).translate(0, 0.5, 0));
  const net = kit.texture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (let i = -8; i <= 16; i++) {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(i * 16, 0);
        ctx.lineTo(i * 16 + s * 128, 128);
        ctx.stroke();
      }
    }
  });
  const plain = kit.material({ color: 0xffffff });
  const near = createNear(THREE, kit, {
    quality,
    radius: 170,
    seed,
    pools: {
      stone: { geometry: box, material: kit.masonry({ color: 0xffffff }, { course: 0.9, weather: 0.5 }), capacity: 2600, shadow: true },
      wood: { geometry: box, material: kit.planks({ color: 0xffffff }), capacity: 9000, shadow: true },
      plain: { geometry: box, material: plain, capacity: 3000 },
      drum: { geometry: drum, material: plain, capacity: 1600, shadow: true },
      line: { geometry: line, material: plain, capacity: 3200 },
      net: { geometry: kit.own(new THREE.PlaneGeometry(1, 1)), material: kit.material({ color: 0xffffff, side: THREE.DoubleSide, ...(net && { map: net, alphaTest: 0.35 }) }), capacity: 160 },
      lamp: { geometry: cone, material: kit.glow({ color: '#7a5a2c' }), capacity: 120 },
    },
  });

  const ropeColor = '#a8936a';
  const oak = ['#8a6a48', '#765a3c', '#9b7a54', '#6b5036'];
  const strand = (put, points, thickness = 0.09) => points.slice(1).forEach((p, i) => put('line', { ...between(points[i], p, thickness), color: ropeColor }));
  const beam = (put, a, b, t, color) => put('wood', { ...between(a, b, t), color });

  function lantern(put, x, y, z) {
    put('wood', { x, y, z, sx: 0.2, sy: 3.4, sz: 0.2, color: oak[3] });
    beam(put, [x, y + 3.2, z], [x, y + 3.4, z + 0.8], 0.12, oak[3]);
    put('plain', { x, y: y + 2.65, z: z + 0.75, sx: 0.36, sy: 0.05, sz: 0.36, color: '#2b2826' });
    put('lamp', { x, y: y + 2.7, z: z + 0.75, sx: 0.28, sy: 0.5, sz: 0.28 });
    for (const [u, v] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) put('plain', { x: x + u, y: y + 2.65, z: z + 0.75 + v, sx: 0.03, sy: 0.5, sz: 0.03, color: '#2b2826' });
    put('plain', { x, y: y + 3.15, z: z + 0.75, sx: 0.42, sy: 0.07, sz: 0.42, color: '#2b2826' });
  }
  const coil = (put, x, y, z) => [0, 0.1, 0.2].forEach((h, i) => put('drum', { x, y: y + h, z, sx: 1 - i * 0.12, sy: 0.1, sz: 1 - i * 0.12, color: i % 2 ? '#8f7b56' : ropeColor }));

  sites.quay.forEach(({ x, z, dx, dz, length, ry, open }, index) => {
    near.add(x, DECK, z, (put, r) => {
      const at = (u, side, y) => ({ x: x + dx * u - dz * side, y, z: z + dz * u + dx * side, ry });
      for (let u = -length / 2 + 0.9; u < length / 2; u += 1.8) put('stone', { ...at(u, 5.75, DECK + 0.36), sx: 1.72, sy: 0.14, sz: 1.1, color: r.pick(['#b5a88f', '#a3967e', '#c2b59c']) });
      put('stone', { ...at(0, 6.05, 0.9), sx: length, sy: 0.35, sz: 0.3, color: '#9d917b' });
      if (!open) return;
      const ring = at(2, 6.1, 1.6);
      put('plain', { ...ring, sx: 0.5, sy: 0.08, sz: 0.1, color: '#2b2826' });
      for (const s of [-0.22, 0.22]) put('plain', { ...at(2 + s, 6.1, 1.2), sx: 0.07, sy: 0.45, sz: 0.1, color: '#2b2826' });
      // Bollard with a rope, ladder down to the water, lamp.
      put('drum', { ...at(-2.5, 4.6, DECK), sx: 0.6, sy: 0.85, sz: 0.6, color: '#3b3029' });
      put('drum', { ...at(-2.5, 4.6, DECK + 0.8), sx: 0.85, sy: 0.18, sz: 0.85, color: '#4a3d33' });
      if (r() < 0.4) coil(put, ...((p) => [p.x, p.y, p.z])(at(-1.2, 4.2, DECK)));
      if (index % 4 === 0) {
        for (const s of [-0.35, 0.35]) put('wood', { ...at(4 + s, 6.35, -1), sx: 0.12, sy: DECK + 1.6, sz: 0.12, color: oak[1] });
        for (let v = -0.6; v < DECK; v += 0.42) put('wood', { ...at(4, 6.35, v), sx: 0.7, sy: 0.08, sz: 0.1, color: oak[0] });
      }
      if (index % 5 === 2) {
        const p = at(0, 3.6, DECK);
        lantern(put, p.x, p.y, p.z);
      }
    });
  });

  for (const { x, z, length } of sites.piers) {
    for (let from = 0; from < length; from += 15) {
      const to = Math.min(length, from + 15);
      near.add(x, DECK, z + (from + to) / 2, (put, r) => {
        for (let v = from + 0.18; v < to; v += 0.36) {
          if (r() < 0.02) continue;
          put('wood', { x: x + r.range(-0.08, 0.08), y: DECK, z: z + v, sx: 6.2 + r.range(-0.15, 0.2), sy: r.range(0.04, 0.09), sz: 0.32, ry: r.range(-0.01, 0.01), color: r.pick(oak) });
        }
        for (let v = Math.ceil((from - 3) / 7.5) * 7.5 + 3; v < to; v += 7.5) {
          if (v < 0) continue;
          for (const side of [-1, 1]) {
            beam(put, [x + side * 2.7, -0.6, z + v], [x - side * 2.7, DECK - 0.7, z + v], 0.24, oak[3]);
            put('drum', { x: x + side * 2.7, y: DECK, z: z + v, sx: 0.62, sy: 0.95, sz: 0.62, color: '#4a3626' });
            put('drum', { x: x + side * 2.7, y: DECK + 0.6, z: z + v, sx: 0.76, sy: 0.22, sz: 0.76, color: ropeColor });
            if (v + 7.5 < length) strand(put, rope([x + side * 2.7, DECK + 0.7, z + v], [x + side * 2.7, DECK + 0.7, z + v + 7.5], 0.45, 6), 0.07);
          }
        }
        if (from % 30 === 0) lantern(put, x - 2.5, DECK, z + from + 1.2);
        if (r() < 0.6) coil(put, x + r.range(-1.6, 1.6), DECK + 0.08, z + r.range(from + 1, to - 1));
      });
    }
  }

  // Bow and stern lines from every moored ship to the pier beside it.
  for (const ship of sites.moored) {
    const pier = sites.piers.reduce((a, b) => (Math.abs(b.x - ship.x) < Math.abs(a.x - ship.x) ? b : a));
    const half = (ship.type === 'galley' ? 17 : 9.6) * ship.scale;
    near.add(ship.x, 3, ship.z, (put) => {
      for (const end of [-1, 1]) {
        const v = Math.min(pier.length - 1, Math.max(1, ship.z + end * (half - 5) - pier.z));
        const side = Math.sign(ship.x - pier.x);
        strand(put, rope([ship.x - side * 1.4 * ship.scale, 3.7 * ship.scale, ship.z + end * half], [pier.x + side * 2.7, DECK + 0.75, pier.z + v], 0.7, 9), 0.11);
      }
      // Gangplank.
      const side = Math.sign(ship.x - pier.x);
      const beamWidth = (ship.type === 'galley' ? 3.1 : 3.6) * ship.scale;
      if (ship.z < pier.z + pier.length - 2) {
        const a = [pier.x + side * 2.6, DECK + 0.1, ship.z];
        const b = [ship.x - side * beamWidth, (ship.type === 'galley' ? 2.45 : 3.25) * ship.scale, ship.z];
        put('wood', { ...between(a, b), sx: 0.9, color: oak[2] });
      }
    });
  }

  for (const w of sites.warehouses) {
    near.add(w.x, w.low + w.h / 2, w.z, (put, r) => {
      const { x, z, low, h, lower, width, depth, inner, rise, timbered } = w;
      const front = z + inner / 2;
      const dark = '#4f3a28';
      const bar = (bx, by, bz, sx, sy, sz, color = dark) => put('wood', { x: bx, y: by, z: bz, sx, sy, sz, color });
      for (const u of [-width / 4, width / 4]) {
        // Double door: upright boards, frame, straps, ring.
        for (let k = 0; k < 6; k++) bar(x + u - 1.25 + k * 0.5, low, front + 0.19, 0.47, 4, 0.08, r.pick(oak));
        for (const s of [-1, 1]) {
          bar(x + u + s * 1.65, low, front + 0.15, 0.3, 4.4, 0.4);
          for (const v of [0.9, 3.1]) put('plain', { x: x + u + s * 0.75, y: low + v, z: front + 0.25, sx: 1.3, sy: 0.14, sz: 0.05, color: '#2b2826' });
          put('plain', { x: x + u + s * 0.18, y: low + 1.9, z: front + 0.27, sx: 0.1, sy: 0.28, sz: 0.06, color: '#8d8a80' });
        }
        bar(x + u, low + 4.2, front + 0.18, 3.9, 0.4, 0.5);
        put('stone', { x: x + u, y: low - 0.1, z: front + 0.6, sx: 3.8, sy: 0.55, sz: 1.1, color: '#a3967e' });
      }
      const out = depth / 2 + 0.06;
      const sideOut = width / 2 + 0.06;
      const window = (wx, wy, wz, face) => {
        const across = face ? { sx: 0.1, sz: 1.1 } : { sx: 1.1, sz: 0.1 };
        put('plain', { x: wx, y: wy, z: wz, ...across, sy: 1.2, color: '#17120e' });
        const lintel = face ? { sx: 0.24, sz: 1.5 } : { sx: 1.5, sz: 0.24 };
        for (const v of [-0.16, 1.2]) put('wood', { x: wx, y: wy + v, z: wz, ...lintel, sy: 0.18, color: dark });
        for (const s of [-1, 1]) put('wood', { x: wx + (face ? 0 : s * 0.85), y: wy, z: wz + (face ? s * 0.85 : 0), sx: face ? 0.12 : 0.55, sy: 1.2, sz: face ? 0.55 : 0.12, color: '#5e6a55' });
      };
      const upper = low + (timbered ? lower : h * 0.62);
      if (timbered) {
        const tall = h - lower;
        for (const f of [-1, 1]) {
          for (const v of [lower - 0.1, h - 0.3]) bar(x, low + v, z + f * out, width + 0.2, 0.32, 0.2);
          const bays = Math.round(width / 2.6);
          for (let i = 0; i <= bays; i++) bar(x + (i / bays - 0.5) * (width - 0.2), low + lower, z + f * out, 0.24, tall, 0.18);
          for (const s of [-1, 1]) beam(put, [x + s * (width / 2 - 0.2), low + lower, z + f * out], [x + s * (width / 2 - width / bays), low + h, z + f * out], 0.18, dark);
          for (const v of [lower - 0.1, h - 0.3]) bar(x + f * sideOut, low + v, z, 0.2, 0.32, depth + 0.2);
          for (const k of [-0.5, -0.17, 0.17, 0.5]) bar(x + f * sideOut, low + lower, z + k * (depth - 0.2), 0.18, tall, 0.24);
          // Joist ends under the jutting storey.
          for (let u = -width / 2 + 0.6; u < width / 2; u += 1.2) bar(x + u, low + lower - 0.35, z + f * (out - 0.2), 0.25, 0.28, 0.6);
        }
      } else {
        for (const f of [-1, 1]) {
          for (const g of [-1, 1]) for (let v = 0; v < h - 0.4; v += 0.55) put('stone', { x: x + (f * width) / 2 - f * 0.3, y: low + v, z: z + (g * inner) / 2 - g * 0.3, sx: Math.round(v / 0.55) % 2 ? 1 : 0.76, sy: 0.5, sz: Math.round(v / 0.55) % 2 ? 0.76 : 1, color: '#c9bda4' });
          put('stone', { x, y: low - 0.2, z: z + (f * inner) / 2, sx: width + 0.3, sy: 0.9, sz: 0.4, color: '#94886f' });
        }
      }
      for (const u of [-0.36, 0, 0.36]) for (const f of [-1, 1]) window(x + u * width, upper + 0.9, z + f * (out + 0.02), false);
      for (const f of [-1, 1]) window(x + f * (sideOut + 0.02), upper + 0.9, z, true);
      // Roof edges, ridge tiles, loft hatch with a hoist.
      const slope = (y) => [low + h - 0.1 + y * (rise + 0.35), (1 - y) * (depth / 2 + 0.75)];
      for (const e of [-1, 1]) {
        for (const f of [-1, 1]) {
          const [y0, z0] = slope(0);
          const [y1, z1] = slope(1);
          beam(put, [x + e * (width / 2 + 0.68), y0, z + f * z0], [x + e * (width / 2 + 0.68), y1, z + f * z1], 0.22, dark);
        }
        put('plain', { x: x + e * (width / 2 + 0.05), y: low + h + 0.4, z, sx: 0.12, sy: 1.7, sz: 1.3, color: '#17120e' });
        for (const s of [-1, 1]) bar(x + e * (width / 2 + 0.1), low + h + 0.3, z + s * 0.75, 0.2, 1.9, 0.18);
        beam(put, [x, low + h + rise * 0.72, z], [x + e * (width / 2 + 1.7), low + h + rise * 0.72, z], 0.26, dark);
        strand(put, [[x + e * (width / 2 + 1.55), low + h + rise * 0.72, z], [x + e * (width / 2 + 1.55), low + h - 1.6, z]], 0.06);
      }
      for (let u = -width / 2 - 0.4; u < width / 2 + 0.6; u += 0.8) put('plain', { x: x + u, y: low + h + rise + 0.12, z, sx: 0.74, sy: 0.26, sz: 0.5, color: w.roofColor });
      for (const f of [-1, 1]) bar(x, low + h - 0.3, z + f * (depth / 2 + 0.72), width + 1.4, 0.2, 0.16);
    });
  }

  for (const { x, z } of sites.cranes) {
    near.add(x, DECK + 6, z, (put) => {
      for (const s of [-1, 1]) {
        const wx = x + s * 1.9;
        const cy = DECK + 3.4;
        const cz = z - 2.2;
        for (let i = 0; i < 16; i++) {
          const [a, b] = [(i / 16) * 6.2832, ((i + 1) / 16) * 6.2832];
          const p = (angle, r, o = 0) => [wx + o, cy + Math.cos(angle) * r, cz + Math.sin(angle) * r];
          for (const o of [-0.55, 0.55]) beam(put, p(a, 2.3, o), p(b, 2.3, o), 0.16, oak[0]);
          beam(put, p(a, 2.2, -0.55), p(a, 2.2, 0.55), 0.12, oak[2]);
          if (i < 8) for (const o of [-0.55, 0.55]) beam(put, p(a, 2.3, o), p(a + Math.PI, 2.3, o), 0.1, oak[1]);
        }
      }
      beam(put, [x - 2.8, DECK + 3.4, z - 2.2], [x + 2.8, DECK + 3.4, z - 2.2], 0.32, oak[3]);
      put('drum', { x: x, y: DECK + 13.1, z: z + 8.4, sx: 0.7, sy: 0.7, sz: 0.25, color: '#3b3029' });
      for (const [u, v] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) strand(put, [[x + u, DECK + 5, z + 8.4 + v], [x, DECK + 6.4, z + 8.4]], 0.06);
    });
  }

  for (const { x, y, z } of sites.stalls) {
    near.add(x, y + 1, z, (put, r) => {
      for (let i = 0; i < 9; i++) put('plain', { x: x - 2.4 + i * 0.6, y: y + 2.46, z: z + 1.5, sx: 0.58, sy: 0.36, sz: 0.04, color: i % 2 ? '#d8cbb0' : '#8c3a30' });
      for (let i = 0; i < 26; i++) put('plain', { x: x + r.range(-2, 2), y: y + 1.17 + r() * 0.1, z: z + r.range(-0.7, 0.7), sx: 0.12, sy: 0.07, sz: r.range(0.35, 0.6), ry: r.range(-0.7, 0.7), color: r.pick(['#b9c3c8', '#93a1a8', '#c9a58a', '#7f8f96']) });
      for (let i = 0; i < 5; i++) put('drum', { x: x - 1.8 + i * 0.9, y, z: z + 1.5 + r() * 0.3, sx: 0.65, sy: 0.45, sz: 0.65, color: r.pick(['#a58a5a', '#8f754a', '#b79b6a']) });
      for (let i = 0; i < 6; i++) strand(put, [[x - 1.6 + i * 0.64, y + 2.8, z], [x - 1.6 + i * 0.64, y + 2.3, z]], 0.03);
      for (let i = 0; i < 6; i++) put('plain', { x: x - 1.6 + i * 0.64, y: y + 1.85, z, sx: 0.14, sy: 0.5, sz: 0.06, color: '#a9b3b8' });
    });
  }
  for (const { x, y, z } of sites.nets) {
    near.add(x, y + 1, z, (put, r) => {
      for (let i = 0; i < 4; i++) put('net', { x: x - 2.4 + i * 1.6, y: y + 1.5, z: z + r.range(0, 0.25), sx: 1.75, sy: 2, rx: r.range(-0.2, 0.1), color: r.pick(['#8d8262', '#777052']) });
      for (let i = 0; i < 9; i++) put('drum', { x: x - 3 + i * 0.75, y: y + 0.45, z: z + 0.2, sx: 0.2, sy: 0.14, sz: 0.2, color: '#b8763c' });
    });
  }
  for (const [x, y, z, d, h] of sites.barrels) {
    near.add(x, y, z, (put) => {
      for (const v of [0.12, 0.72]) put('drum', { x, y: y + v * h, z, sx: d * 1.04, sy: 0.09, sz: d * 1.04, color: '#2f2b28' });
      put('drum', { x, y: y + h * 0.25, z, sx: d * 1.09, sy: h * 0.45, sz: d * 1.09, color: '#8a6a43' });
    });
  }
  return near;
}
