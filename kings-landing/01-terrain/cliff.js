// Sea cliff under the Red Keep: a dense rock face laid over the coarse terrain, a broken shelf at the
// waterline, scrub in the ledges and pale shallows. Purely visual; ground height still comes from terrain.
import { createRandom } from '../shared/kit.js';

export function createCliff(THREE, kit, { layout, terrain, quality, seed }) {
  const random = createRandom(seed + 21);
  const hash = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const ease = (t) => t * t * (3 - 2 * t);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const noise = (x, y) => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [ease(x - ix), ease(y - iy)];
    const a = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
    const b = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
    return a + (b - a) * fy;
  };
  const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 7, y * 2.3) * 0.28 + noise(x * 5.1, y * 5.1 + 3) * 0.17;
  const ridge = (x, y) => 1 - Math.abs(noise(x, y) * 2 - 1);

  // Evenly spaced points along the shore with seaward directions averaged over the corners.
  const FROM = 900;
  const TO = 2110;
  const step = quality === 'low' ? 9 : 4;
  const shore = [];
  const line = layout.water.north_shore;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      if (x >= FROM && x <= TO) shore.push([x, az + ((bz - az) * k) / n]);
    }
  }
  const around = Math.round(36 / step);
  const direction = shore.map((_, i) => {
    const a = shore[Math.max(0, i - around)];
    const b = shore[Math.min(shore.length - 1, i + around)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });

  // Distance from the shore: negative inland, positive out to sea. Rows are densest on the face itself.
  const rows = [];
  for (let d = -250; d < -75; d += quality === 'low' ? 14 : 7) rows.push(d);
  for (let d = -72; d < -30; d += 7) rows.push(d);
  for (let d = -30; d < 26; d += quality === 'low' ? 5 : 1.6) rows.push(d);
  for (let d = 26; d <= 120; d += 7) rows.push(d);

  // Broken blocks: every cell of a jittered grid has its own offset, so the face splits into facets.
  const block = (a, b) => {
    const row = Math.floor(b + noise(a * 0.7, 4) * 0.8);
    return hash(Math.floor(a + hash(row, 5) + noise(b * 1.3, 8) * 0.6), row);
  };
  const { center, footprint } = layout.landmarks.red_keep;
  const ring = layout.walls.segments[0];
  // Room to leave around the castle and the city wall.
  function clearance(x, z) {
    let best = Math.hypot(Math.max(0, Math.abs(x - center[0]) - footprint[0] / 2), Math.max(0, Math.abs(z - center[1]) - footprint[1] / 2));
    for (let i = 1; i < ring.length; i++) {
      const [ax, az] = ring[i - 1];
      const [dx, dz] = [ring[i][0] - ax, ring[i][1] - az];
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return clamp((best - 16) / 30);
  }

  const vertices = shore.map(([sx, sz], i) => {
    const [nx, nz] = direction[i];
    const along = i * step;
    const crest = terrain.getHeight(sx - nx * 55, sz - nz * 55);
    const ends = clamp(Math.min(i, shore.length - 1 - i) / (110 / step));
    const strength = ends * clamp((crest - 6) / 40);
    // Deep gullies run down the face; buttresses stand between them.
    const gully = ridge(along * 0.021, 3.7) * 0.6 + ridge(along * 0.063, 9.1) * 0.4;
    return rows.map((d) => {
      const push = strength * (10 + 17 * gully + 7 * (fbm(along * 0.09, d * 0.05) - 0.5));
      let x = sx + nx * d;
      let z = sz + nz * d;
      const inland = d - push * clamp((d + 72) / 34);
      let y = inland < -1 ? terrain.getHeight(sx + nx * inland, sz + nz * inland) : 2 - (inland + 1) * 1.1;
      const face = clamp((d + 62) / 25) * clamp((crest + 4 - y) / 10 + 0.15) * strength;
      // Ledges: heights gather on uneven steps, then get broken up.
      const ledge = 9 + 4 * noise(along * 0.03, 2);
      const stepped = (Math.floor(y / ledge) + ease(clamp(((y / ledge) % 1) * 1.7 - 0.35))) * ledge;
      if (y > 3) y += (stepped - y) * 0.75 * face + (fbm(along * 0.16, d * 0.17) - 0.5) * 9 * face;
      // The shelf: flat rock just around the waterline, fading out to sea.
      const reach = 25 + 85 * noise(along * 0.011, 5.5);
      const shelf = -2.6 + 5.2 * fbm(along * 0.035, d * 0.045) + 1.2 * noise(along * 0.21, d * 0.2) - 4 * clamp((d - reach * 0.4) / reach);
      if (y < 3) y = Math.max(y, shelf * ends - 3 * (1 - ends));
      if (d <= -72 || strength === 0) {
        // Outcrops between the castle and the edge.
        const crag = Math.max(0, fbm(along * 0.019 + 3, d * 0.021) - 0.45) * (30 + 34 * block(along / 11, d / 9));
        y = terrain.getHeight(x, z) - 0.6 + crag * strength * clearance(x, z);
      } else if (y > 2) {
        const jut = (block(along / 13, y / 15) * 0.6 + block(along / 5.5 + 40, y / 6.5) * 0.4 - 0.4) * 13 * face;
        x += nx * jut;
        z += nz * jut;
      }
      return [x, y + 0.15 * strength, z, along, d];
    });
  });

  const positions = [];
  const uvs = [];
  const colors = [];
  const index = [];
  const high = new THREE.Color('#cfc4b0');
  const low = new THREE.Color('#94897a');
  const wet = new THREE.Color('#453d2f');
  const weed = new THREE.Color('#6c6440');
  const grass = new THREE.Color('#6d7040');
  const color = new THREE.Color();
  const w = rows.length;
  vertices.forEach((column, i) => {
    let run = 0;
    column.forEach(([x, y, z, along, d], j) => {
      const before = column[Math.max(0, j - 1)];
      const after = column[Math.min(w - 1, j + 1)];
      run += Math.hypot(y - before[1], d - before[4]);
      const steep = Math.abs(after[1] - before[1]) / Math.max(1, after[4] - before[4]);
      positions.push(x, y, z);
      uvs.push(along / 26, -run / 26);
      color.copy(low).lerp(high, clamp(fbm(along * 0.05 + 4, y * 0.06) * 1.5 - 0.2));
      if (y > 8) color.lerp(grass, clamp(1.15 - steep * 1.3) * 0.85 * (d < 14 ? 1 : 0.2));
      if (y < 7) color.lerp(weed, clamp((7 - y) / 6) * 0.75);
      if (y < 2) color.lerp(wet, clamp((2 - y) / 1.8) * 0.8);
      color.multiplyScalar(0.85 + 0.3 * noise(along * 0.4, d * 0.4));
      colors.push(color.r, color.g, color.b);
      if (i && j) {
        const c = i * w + j;
        index.push(c - w - 1, c - w, c, c - w - 1, c, c - 1);
      }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();

  // Fissured stone: long, mostly vertical cracks and chipped plates.
  const cracks = kit.texture(1024, 1024, (ctx, W, H) => {
    const r = createRandom(61);
    ctx.fillStyle = '#cfcfcf';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      const v = Math.floor(r.range(150, 250));
      const [x, y, pw, ph] = [r() * W, r() * H, r.range(20, 90), r.range(50, 210)];
      for (const ox of [0, -W]) for (const oy of [0, -H]) {
        ctx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.6)`;
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(x + ox + pw * 0.7, y + oy + ph * 0.1);
        ctx.lineTo(x + ox + pw, y + oy + ph * 0.7);
        ctx.lineTo(x + ox + pw * 0.4, y + oy + ph);
        ctx.lineTo(x + ox - pw * 0.1, y + oy + ph * 0.6);
        ctx.fill();
      }
    }
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = `rgba(50,46,42,${r.range(0.25, 0.75)})`;
      ctx.lineWidth = r.range(1, 5);
      let [x, y] = [r() * W, r() * H];
      const lean = r.range(-0.35, 0.35);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 9; k++) ctx.lineTo((x += lean * 26 + r.range(-9, 9)), (y += r.range(8, 34)));
      ctx.stroke();
    }
  });
  const rock = kit.material({ color: 0xffffff, vertexColors: true, map: cracks, normalMap: kit.normalMap(cracks, 2), side: THREE.DoubleSide, flatShading: true, roughness: 0.97 });
  kit.mesh(g, rock);

  // Scrub: crossed leaf cards rooted on the ledges.
  const leaves = kit.texture(128, 128, (ctx, W, H) => {
    const r = createRandom(8);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 230; i++) {
      const v = r.range(110, 250);
      const a = r() * 6.28;
      const d = Math.sqrt(r()) * 56;
      ctx.fillStyle = `rgb(${v * 0.85},${v},${v * 0.6})`;
      ctx.beginPath();
      ctx.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 5, 2.4, r() * 3, 0, 6.3);
      ctx.fill();
    }
  });
  const card = new THREE.PlaneGeometry(1, 1);
  const bush = kit.merge(Array.from({ length: 15 }, () => {
    const a = random() * 6.28;
    const h = random();
    return { geometry: card, x: Math.cos(a) * 0.42 * (1 - h * 0.5), y: 0.25 + h * 0.65, z: Math.sin(a) * 0.42 * (1 - h * 0.5), sx: 0.9, sy: 0.9, ry: random() * 6.28, rx: random.range(-0.7, 0.7) };
  }));
  // Merging drops texture coordinates; every card is the full picture.
  bush.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: 15 }, () => [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1]).flat(), 2));
  card.dispose();
  const green = kit.material({ color: 0xffffff, side: THREE.DoubleSide, ...(leaves && { map: leaves, alphaTest: 0.4 }) });
  for (let n = 0; n < 1500; n++) {
    const column = vertices[Math.floor(random() * vertices.length)];
    const j = 1 + Math.floor(random() * (w - 14));
    const [x, y, z] = column[j];
    const steep = Math.abs(column[j + 1][1] - column[j - 1][1]) / (column[j + 1][4] - column[j - 1][4]);
    if (y < 9 || steep > 1.5 || clearance(x, z) < 0.5) continue;
    const size = random.range(2.2, 6.5);
    kit.add(bush, green, { x, y: y - 0.4, z, sx: size, sy: size * random.range(0.7, 1.1), sz: size, ry: random() * 6, color: random.pick(['#8a9a4c', '#75893f', '#9aa050', '#667a3c']), shadow: false });
  }

  // Pale shallows, fading out over the deep water.
  const positions2 = [];
  const fade = [];
  const strip = [[0, 0.75], [26, 0.6], [75, 0.28], [170, 0]];
  const corners = line.filter((_, i) => i > 0);
  const out = corners.map((_, i) => {
    const a = corners[Math.max(0, i - 1)];
    const b = corners[Math.min(corners.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
  for (let i = 1; i < corners.length; i++) {
    for (let k = 1; k < strip.length; k++) {
      const at = (c, s) => [corners[c][0] + out[c][0] * strip[s][0], 0.06, corners[c][1] + out[c][1] * strip[s][0]];
      for (const [c, s] of [[i - 1, k - 1], [i - 1, k], [i, k], [i - 1, k - 1], [i, k], [i, k - 1]]) {
        positions2.push(...at(c, s));
        fade.push(0.42, 0.43, 0.32, strip[s][1]);
      }
    }
  }
  const shallow = new THREE.BufferGeometry();
  shallow.setAttribute('position', new THREE.Float32BufferAttribute(positions2, 3));
  shallow.setAttribute('color', new THREE.Float32BufferAttribute(fade, 4));
  shallow.computeVertexNormals();
  const mesh = kit.mesh(shallow, kit.material({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.75, side: THREE.DoubleSide, roughness: 0.35 }));
  mesh.castShadow = false;
  mesh.renderOrder = -1;
}
