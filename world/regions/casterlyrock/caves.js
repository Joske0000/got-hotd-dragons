// The two caverns of the Rock: the Lion's Mouth, through which one enters, and the harbour that the sea has hollowed out.
import { caveSpace } from '../../builder/caves.js';
import { createFleet } from '../../builder/boats.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { CLOTHS, lion, LIVERY, rampant } from '../lannisport/parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 211 } = {}) {
  const { palette: P, caves } = layout;
  const stage = createStage(THREE, {
    id: 'casterlyrock-caves', terrain, quality, seed, course: 0.9, moss: 0.2,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#a8906b', roof: P.roof, timber: P.timber, banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, random, add, people, flames, pane } = stage;
  const gold = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.32 });
  const carved = kit.material({ color: P.trim, vertexColors: true, roughness: 0.75 });
  const gilt = kit.material({ color: 0xffffff, vertexColors: true, metalness: 0.7, roughness: 0.35 });
  const marble = kit.clay({ color: P.marble, roughness: 0.45 }, { size: 9, weather: 0.25 });
  const water = kit.material({ color: '#17505a', roughness: 0.16, envMapIntensity: 0.3 });
  const sitting = lion(THREE, kit);
  const emblem = rampant(THREE, kit);

  // Rock as water and picks have left it: beds, cracks and stains.
  const bare = kit.texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b9a88c';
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
  const rock = kit.material({ color: 0xffffff, vertexColors: true, map: bare, normalMap: kit.normalMap(bare, 3), side: THREE.DoubleSide, roughness: 0.95, emissive: '#d9a878', emissiveMap: bare, emissiveIntensity: 0.075 });

  const tooth = kit.own(new THREE.ConeGeometry(0.5, 1, 9, 5).rotateX(Math.PI).translate(0, -0.5, 0));
  tooth.setAttribute('color', new THREE.Float32BufferAttribute(new Array(tooth.attributes.position.count * 3).fill(1), 3));

  /** Walls and vault behind a mouth. They begin where the face of the rock is open, and cast the shadow it does not. */
  function hollow(cave, tone) {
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
      add(tooth, rock, x, y + 2, z, wide, long + 2, wide, { ry: k, color: '#c9b08a' });
    }
    return space;
  }

  const spaces = caves.map(caveSpace);

  // ---------- The Lion's Mouth ----------
  const [mouth, haven] = caves;
  {
    const space = hollow(mouth, '#b59a72');
    const F = mouth.floor;
    const { a } = space;
    const put = (geometry, m, u, y, v, sx, sy, sz, extra = {}) => {
      const [x, z] = space.place(u, v);
      add(geometry, m, x, y, z, sx, sy, sz, { ry: a, ...extra });
    };
    // Paving, then the stair on which twenty riders can go side by side, up to the golden gate.
    for (let v = -8; v < 58; v += 6) put(kit.box, mat.paving, 0, F - 1.8, v + 3, space.half(v + 3) * 2 + 5, 2, 6.05);
    const [from, to, up] = [58, 108, 15];
    const STEPS = 30;
    for (let k = 0; k < STEPS; k++) {
      const v = from + ((k + 0.5) / STEPS) * (to - from);
      const y = F + ((k + 1) / STEPS) * up;
      put(kit.box, marble, 0, F - 1, v, 44, y - F + 1.05, (to - from) / STEPS + 0.05);
      if (k % 5 === 4) put(kit.box, gold, 0, y - 0.06, v - 0.8, 44.3, 0.14, 0.3);
      for (const s of [-1, 1]) put(kit.box, mat.dark, s * (22 + (space.half(v) - 20) / 2), F - 1, v, space.half(v) - 17, y - F + 2.6, (to - from) / STEPS + 0.1);
    }
    for (let v = to; v < mouth.deep; v += 6) put(kit.box, mat.paving, 0, F + 10, v + 3, space.half(v + 3) * 2 + 5, 5.05, 6.05);
    // Rows of columns cut out of the rock, a balcony over them, lions and bowls of fire between.
    for (const s of [-1, 1]) {
      for (let v = 14; v < 160; v += 14.5) {
        const y = space.floorAt(v);
        const u = s * Math.min(space.half(v) * 0.7, 29);
        const tall = Math.min(28, F + space.height(v) * (1 - Math.abs(u / space.half(v)) ** 2.6) - y - 1);
        put(shapes.column(8), mat.dark, u, y - 2, v, 6.4, 4, 6.4);
        put(shapes.column(8, 0.86), mat.stone, u, y + 1.8, v, 4.8, tall - 3, 4.8);
        put(shapes.column(8, 1.35), mat.trim, u, y + tall - 1.6, v, 4.6, 3.4, 4.6);
        put(kit.box, gold, u, y + tall - 2.1, v, 4.9, 0.5, 4.9);
        const w = u - s * 4.6;
        if (v > 28 && v < 52) {
          put(kit.box, mat.dark, w, y - 1, v + 7, 4.4, 3.4, 4.4);
          put(sitting, gilt, w, y + 2.4, v + 7, 3, 3, 3, { ry: a - s * 0.35, color: P.gold });
        }
        const [fx, fz] = space.place(w, v);
        put(shapes.column(8, 1.5), mat.metal, w, y, v, 1.2, 2.4, 1.2);
        put(kit.cylinder, mat.embers, w, y + 2.3, v, 1.7, 0.14, 1.7, { shadow: false });
        flames.push([fx, y + 2.5, fz, 0.95]);
        // Tall banners between the columns.
        if (v < 150) {
          const [bx, bz] = space.place(u, v + 7.2);
          stage.banner(bx, y + tall - 3, bz, a - (s * Math.PI) / 2, 4.6, 15);
          const [ex, ez] = space.place(u - s * 0.6, v + 7.2);
          add(emblem, gilt, ex, y + tall - 10, ez, 4.4, 4.4, 1.4, { ry: a - (s * Math.PI) / 2 });
        }
        people.standing.push({ x: space.place(w - s * 3, v + 3)[0], z: space.place(w - s * 3, v + 3)[1], y, yaw: a - (s * Math.PI) / 2, guard: true });
      }
    }
    // The golden gate at the top of the stair.
    const G = F + up;
    const g = 158;
    put(shapes.arch(0.34, 0.5, 0.8), marble, 0, G, g, 40, 34, 5);
    put(shapes.arch(0.4, 0.55, 0.86), gold, 0, G, g - 2.7, 30, 27, 1);
    put(pane, gold, 0, G, g - 1.6, 21, 21.5, 1.6);
    for (const u of [-5.2, 5.2]) for (const h of [3, 9.4]) put(kit.box, mat.dark, u, G + h, g - 2.9, 7.4, 5.2, 0.4);
    put(kit.box, mat.dark, 0, G, g - 3, 0.4, 19, 0.5);
    for (const s of [-1, 1]) {
      put(emblem, gilt, s * 5.2, G + 12, g - 3.4, 9, 9, 3);
      put(shapes.column(0), marble, s * 17.5, G, g - 5, 4, 23, 4);
      put(sitting, gilt, s * 17.5, G + 23, g - 5, 3.2, 3.2, 3.2, { color: P.gold });
      put(kit.box, mat.dark, s * 25, G - 1, 130, 8, 4.5, 8);
      put(sitting, carved, s * 25, G + 3.5, 130, 7, 7, 7, { ry: a - s * 0.5 });
    }
    for (let k = 0; k < 16; k++) {
      const [x, z] = space.place((k % 2 ? 1 : -1) * (5 + (k % 4)), 60 + k * 5.4);
      people.standing.push({ x, z, y: space.floorAt(60 + k * 5.4), yaw: a, guard: true });
    }
    people.routes.push([space.place(-10, -30), space.place(-9, 10), space.place(-8, 54)], [space.place(10, -30), space.place(12, 14), space.place(9, 54)]);
  }

  // ---------- The harbour in the rock ----------
  const fleet = createFleet(THREE, kit, { livery: layout.fleet, random, swell: 0.3, ground: (x, z) => (spaces[1].inside(x, z) ? -9 : terrain.getHeight(x, z)) });
  {
    const space = hollow(haven, '#8f8270');
    const { a } = space;
    const put = (geometry, m, u, y, v, sx, sy, sz, extra = {}) => {
      const [x, z] = space.place(u, v);
      add(geometry, m, x, y, z, sx, sy, sz, { ry: a, ...extra });
    };
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    put(kit.own(g), water, 0, 0.22, haven.deep / 2 + 2, haven.wide * 1.6, 1, haven.deep - 2, { shadow: false });
    for (const s of [-1, 1]) {
      for (let v = 10; v < 124; v += 6) {
        const w = space.half(v);
        put(kit.box, mat.dark, s * (w - 2.5), -8, v, 11, 10.4, 6.05);
        put(kit.box, mat.paving, s * (w - 2.5), 2.3, v, 11, 0.4, 6.05);
        if (v % 12 < 6) put(kit.cylinder, mat.timber, s * (w - 7.4), 2.4, v, 0.6, 1.1, 0.6);
      }
      for (let v = 20; v < 120; v += 17) {
        const [fx, fz] = space.place(s * (space.half(v) - 4), v);
        put(kit.cylinder, mat.metal, s * (space.half(v) - 4), 2.4, v, 0.3, 4, 0.3);
        flames.push([fx, 6.9, fz, 0.6]);
        for (const k of [0, 1.7]) put(kit.box, k ? mat.wood : mat.timber, s * (space.half(v) - 3), 2.6, v + 4 + k, 1.4, 1.2 + k * 0.4, 1.4);
        people.standing.push({ x: space.place(s * (space.half(v) - 6), v + 3)[0], z: space.place(s * (space.half(v) - 6), v + 3)[1], y: 2.6, yaw: a + s, guard: v > 90 });
      }
    }
    // Quay and stair at the back, with a gate into the rock.
    put(kit.box, mat.dark, 0, -8, 126, 44, 10.6, 14);
    for (let k = 0; k < 12; k++) put(kit.box, marble, 0, 0, 122 + k * 0.7, 16, 2.8 + k * 0.42, 0.75);
    put(shapes.arch(0.36, 0.5, 0.8), mat.trim, 0, 7, 131, 18, 16, 3);
    put(pane, mat.timber, 0, 7, 130, 11, 12, 1);
    for (const s of [-1, 1]) put(sitting, carved, s * 12, 2.6, 121, 2.6, 2.6, 2.6);
    // One ship lies inside, others before the mouth.
    for (const [type, u, v, yaw] of [['cog', -8, 62, a + 0.03], ['boat', 9, 34, a - 0.2], ['boat', 11, 80, a + 0.6], ['boat', 4, 100, a + 1.3]]) fleet.float(type, ...space.place(u, v), yaw, { scale: type === 'cog' ? 0.86 : 1 });
    for (const [type, u, v, yaw] of [['galley', 60, -70, a + 1.5], ['galley', -72, -92, a + 1.7], ['cog', 20, -150, a + 0.9], ['cog', -40, -200, a + 1.2], ['galley', 130, -160, a + 1.5], ['cog_sailing', -160, -330, a + 0.6], ['galley_sailing', 180, -420, a - 0.8]]) {
      const [x, z] = space.place(u, v);
      if (terrain.getHeight(x, z) < -6) fleet.float(type, x, z, yaw, { deep: -6 });
    }
    for (let k = 0; k < 18; k++) {
      const [x, z] = space.place(random.range(-170, 170), random.range(-260, -20));
      if (terrain.getHeight(x, z) < -3) fleet.float('boat', x, z, random() * 6.28, { deep: -2 });
    }
  }
  const afloat = fleet.finish();

  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 9,
    update(dt, camera, time) {
      afloat.update(time, camera);
    },
    // Dragons can go in.
    interior(x, z) {
      for (const space of spaces) {
        const found = space.inside(x, z);
        if (found) return found;
      }
      return null;
    },
  });
}
