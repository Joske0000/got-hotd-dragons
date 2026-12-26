// What lies behind a mouth in the shared land (see caves.js): walls and vault of bare rock, with teeth of stone.
import { burrowSpace, caveSpace } from './caves.js';
import { dice, mix } from './maths.js';

/** `stone` is the colour of the rock, `glow` of the light that finds its way in (null: none). Returns `hollow(cave, tone)`, which builds the inside of a cave of the layout and returns its caveSpace(), and `hollow.burrow(burrow, tone, soil)`, which does the same for a street from mouth to mouth. */
export function createHollow(THREE, { kit, add }, terrain, { stone = '#b9a88c', glow = '#d9a878' } = {}) {
  // Rock as water and picks have left it: beds, cracks and stains.
  const bare = kit.texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = stone;
    ctx.fillRect(0, 0, w, h);
    const around = (x, y, r, draw) => {
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) draw(x + ox, y + oy);
    };
    for (let i = 0; i < 700; i++) {
      const [x, y, r] = [dice(i, 1) * w, dice(i, 2) * h, 12 + 60 * dice(i, 3)];
      const light = dice(i, 4) < 0.45;
      around(x, y, r * 2, (px, py) => {
        ctx.fillStyle = light ? 'rgba(236,216,176,0.07)' : 'rgba(58,44,30,0.08)';
        ctx.beginPath();
        ctx.ellipse(px, py, r * 1.6, r * 0.5, (dice(i, 5) - 0.5) * 0.7, 0, 7);
        ctx.fill();
      });
    }
    for (let i = 0; i < 90; i++) {
      let [x, y] = [dice(i, 6) * w, dice(i, 7) * h];
      let a = (dice(i, 8) - 0.5) * 1.2 + (i % 4 ? 0 : 1.57);
      for (let k = 0; k < 12; k++) {
        const [nx, ny] = [x + Math.cos(a) * 16, y + Math.sin(a) * 16];
        for (const [o, tone] of [[0, `rgba(38,28,18,${0.5 - k * 0.03})`], [2, `rgba(250,234,200,${0.22 - k * 0.012})`]]) {
          around(x, y, 24, (px, py) => {
            ctx.strokeStyle = tone;
            ctx.lineWidth = 2.6 - k * 0.15;
            ctx.beginPath();
            ctx.moveTo(px, py + o);
            ctx.lineTo(px + nx - x, py + ny - y + o);
            ctx.stroke();
          });
        }
        [x, y, a] = [nx, ny, a + (dice(i, k, 9) - 0.5) * 1.1];
      }
    }
  });
  const rock = kit.material({ color: 0xffffff, vertexColors: true, map: bare, normalMap: kit.normalMap(bare, 3), side: THREE.DoubleSide, roughness: 0.95, emissive: glow ?? 0, emissiveMap: glow ? bare : null, emissiveIntensity: 0.075 });

  const tooth = kit.own(new THREE.ConeGeometry(0.5, 1, 9, 5).rotateX(Math.PI).translate(0, -0.5, 0));
  tooth.setAttribute('color', new THREE.Float32BufferAttribute(new Array(tooth.attributes.position.count * 3).fill(1), 3));

  /** Walls and vault behind a mouth. They begin where the face of the rock is open, and cast the shadow it does not. */
  function hollow(cave, tone, teeth = tone) {
    const space = caveSpace(cave);
    const [ROUND, LONG] = [44, 46];
    const color = new THREE.Color();
    const [position, uv, colors, index] = [[], [], [], []];
    for (let j = 0; j <= LONG; j++) for (let i = 0; i <= ROUND; i++) {
      const across = -Math.cos((i / ROUND) * Math.PI);
      const share = Math.max(0, 1 - Math.abs(across) ** 2.6);
      // Where the face is this high.
      let start = -14;
      const y0 = cave.floor + cave.high * share;
      while (start < 40 && terrain.getHeight(...space.place((across * cave.wide) / 2, start)) < y0) start += 0.5;
      const t = j / LONG;
      const v = start - 0.4 + (cave.deep - start) * t;
      const inner = Math.min(1, j / 5);
      const bump = inner * (2.4 * Math.sin(v * 0.19 + i * 0.7) * Math.sin(i * 0.9 + v * 0.05) + 1.6 * (dice(i, j) - 0.5) + 1.8 * Math.sin(v * 0.43 + i * 1.9));
      const half = (cave.wide / 2) * (1 - inner) + space.half(v) * inner - bump * Math.abs(across);
      const high = cave.high * (1 - inner) + space.height(v) * inner - bump;
      const back = t > 0.94 ? (1 - t) / 0.06 : 1; // the end closes
      const [x, z] = space.place(across * half * Math.sqrt(back), v);
      position.push(x, cave.floor - 3 + (high * share + 3) * (back < 1 ? 0.35 + 0.65 * back : 1), z);
      uv.push(v / 26, (i / ROUND) * 5);
      color.set(tone).multiplyScalar(1.05 + 0.3 * dice(i, j, 3) - 0.25 * t);
      colors.push(color.r, color.g, color.b);
      if (i < ROUND && j < LONG) {
        const n = j * (ROUND + 1) + i;
        index.push(n, n + 1, n + ROUND + 1, n + 1, n + ROUND + 2, n + ROUND + 1);
      }
    }
    // The end itself.
    const last = position.length / 3;
    const [ex, ez] = space.place(0, cave.deep);
    position.push(ex, space.floorAt(cave.deep) + cave.high * 0.2, ez);
    uv.push(0, 0);
    colors.push(0.12, 0.1, 0.08);
    for (let i = 0; i < ROUND; i++) index.push(LONG * (ROUND + 1) + i, LONG * (ROUND + 1) + i + 1, last);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    kit.mesh(g, rock);
    // Teeth of stone hang from the vault, most of them at the mouth.
    for (let k = 0; k < 90; k++) {
      const v = k < 26 ? 17 + 9 * dice(k, 1) : 26 + (cave.deep - 46) * dice(k, 1);
      const across = (dice(k, 2) * 2 - 1) * (k < 26 ? 0.5 : 0.8);
      const y = cave.floor + space.height(v) * (1 - Math.abs(across) ** 2.6);
      const long = (k < 26 ? 6 : 3) + 7 * dice(k, 3) ** 2;
      const wide = long * (0.24 + 0.16 * dice(k, 4));
      const [x, z] = space.place(across * space.half(v), v);
      add(tooth, rock, x, y + 2, z, wide, long + 2, wide, { ry: k, color: teeth });
    }
    return space;
  }

  /** Walls, vault and floor of a burrow; `soil` is the material of its floor. `lit(x, y, z)` says how bright its lamps make a point, 1 being plain. */
  hollow.burrow = (burrow, tone, soil, lit = () => 1) => {
    const space = burrowSpace(burrow);
    const [ROUND, MOUTH] = [44, 26]; // so many metres behind a mouth the walls no longer follow the face
    const rows = Math.round((space.long - 2 * MOUTH) / 3.2);
    const EDGE = 8;
    const color = new THREE.Color();
    const [position, uv, colors, index] = [[], [], [], []];
    const total = rows + 2 * EDGE;
    // Where the face of the rock is as high as the vault, metres in from the mouth at `end`.
    const starts = [0, 1].map((end) => Array.from({ length: ROUND + 1 }, (_, i) => {
      const across = -Math.cos((i / ROUND) * Math.PI);
      const s = (d) => (end ? space.long - d : d);
      const { floor, half, high } = space.at(s(0));
      const y0 = floor + high * Math.max(0, 1 - Math.abs(across) ** 2.6);
      let d = -14;
      while (d < MOUTH - 4 && terrain.getHeight(...space.place(s(d), across * half)) < y0) d += 0.5;
      return d - 0.4;
    }));
    for (let j = 0; j <= total; j++) for (let i = 0; i <= ROUND; i++) {
      const across = -Math.cos((i / ROUND) * Math.PI);
      const share = Math.max(0, 1 - Math.abs(across) ** 2.6);
      const s = j < EDGE ? mix(starts[0][i], MOUTH, j / EDGE) : j > total - EDGE ? space.long - mix(starts[1][i], MOUTH, (total - j) / EDGE) : MOUTH + ((space.long - 2 * MOUTH) * (j - EDGE)) / rows;
      const inner = Math.min(1, Math.min(j, total - j) / 5);
      const bump = inner * (0.9 * Math.sin(s * 0.23 + i * 0.7) * Math.sin(i * 0.9 + s * 0.05) + 0.9 * (dice(i, j) - 0.5) + 0.6 * Math.sin(s * 0.51 + i * 1.9));
      const { floor, half, high } = space.at(s);
      const [x, z] = space.place(s, across * (half - bump * Math.abs(across)));
      position.push(x, floor - 3 + (high - bump) * share + 3 * Math.min(1, share * 9), z);
      uv.push(s / 26, (i / ROUND) * 5);
      color.set(tone).multiplyScalar((0.8 + 0.34 * dice(i, j, 3)) * lit(...position.slice(-3)));
      colors.push(color.r, color.g, color.b);
      if (i < ROUND && j < total) {
        const n = j * (ROUND + 1) + i;
        index.push(n, n + 1, n + ROUND + 1, n + 1, n + ROUND + 2, n + ROUND + 1);
      }
    }
    const sheet = (points, faces, material, extra = {}) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      for (const [name, [data, size]] of Object.entries(extra)) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
      g.setIndex(faces);
      g.computeVertexNormals();
      return kit.mesh(g, material);
    };
    sheet(position, index, rock, { uv: [uv, 2], color: [colors, 3] });
    // The floor, trodden into a shallow trough.
    const [ground, faces, flat, shine] = [[], [], [], []];
    const pieces = Math.round(space.long / 2);
    for (let j = 0; j <= pieces; j++) for (let i = 0; i <= 12; i++) {
      const s = (space.long * j) / pieces;
      const { floor, half } = space.at(s);
      const across = i / 6 - 1;
      const [x, z] = space.place(s, across * half * 0.99);
      ground.push(x, floor + 0.05 + 0.4 * across ** 4 + 0.05 * (dice(i, j, 5) - 0.5), z);
      flat.push(x / 5, z / 5);
      const l = lit(x, floor, z);
      shine.push(l, l, l);
      if (i < 12 && j < pieces) {
        const n = j * 13 + i;
        faces.push(n, n + 13, n + 1, n + 1, n + 13, n + 14);
      }
    }
    sheet(ground, faces, soil, { uv: [flat, 2], color: [shine, 3] }).castShadow = false;
    return space;
  };

  return hollow;
}
