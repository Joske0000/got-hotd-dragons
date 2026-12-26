// What lies behind a mouth in the shared land (see caves.js): walls and vault of bare rock, with teeth of stone.
import { caveSpace } from './caves.js';
import { dice } from './maths.js';

/** `stone` is the colour of the rock, `glow` of the light that finds its way in. Returns `hollow(cave, tone)`, which builds the inside of a cave of the layout and returns its caveSpace(). */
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
  const rock = kit.material({ color: 0xffffff, vertexColors: true, map: bare, normalMap: kit.normalMap(bare, 3), side: THREE.DoubleSide, roughness: 0.95, emissive: glow, emissiveMap: bare, emissiveIntensity: 0.075 });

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

  return hollow;
}
