// The houses themselves. A house is put together from volumes (a stone ground floor, a jettied timber upper
// floor, wings, gables, dormers, porches, chimney stacks), each an instanced box with a roof. Every volume is
// also recorded for detail.js, which lays windows, beams and clutter over the ones near the camera.
import { createKit, createRandom } from '../shared/kit.js';

export const VARIANTS = 4;
// How windows sit in a facade. Columns are [left, width] as fractions of its width, `top` and `tall` fractions
// of a storey; with a door, the column door[0] gives way to a door at [door[1], door[2]].
export const LAYOUTS = {
  three: { columns: [[0.141, 0.117], [0.4375, 0.117], [0.734, 0.117]], top: 0.28, tall: 0.42, door: [1, 0.42, 0.156], shutters: true },
  two: { columns: [[0.16, 0.2], [0.64, 0.2]], top: 0.25, tall: 0.46, door: [0, 0.12, 0.23], shutters: true },
  arch: { columns: [[0.155, 0.12], [0.44, 0.12], [0.725, 0.12]], top: 0.14, tall: 0.62, door: [1, 0.42, 0.156], arched: true },
  small: { columns: [[0.2, 0.12], [0.67, 0.12]], top: 0.34, tall: 0.3, door: [1, 0.56, 0.28], shutters: true },
};
// What a wall is made of, with the layouts of its front and back and of its sides.
export const SKINS = {
  stone: ['three', 'three'], // ground floors
  shop: ['two', 'three'], // ground floors of narrow houses
  timber: ['three', 'three'],
  narrow: ['two', 'three'],
  noble: ['arch', 'arch'],
  barn: ['small', 'small'],
};

// The walls the town needs, as [storeys, look]. Painted one by one before the houses are built, see paintHouses().
const LOOKS = [
  [1, { skin: 'stone' }], [1, {}], [1, { door: true, skin: 'stone' }], [1, { door: true, skin: 'stone', layout: 'two' }], [1, { layout: 'two' }],
  [1, { skin: 'noble', layout: 'arch' }], [1, { skin: 'barn', layout: 'small' }], [1, { door: true, skin: 'barn', layout: 'small' }], [2, {}],
];

/** Paints what the houses need, one picture per step, so that flying goes on while a town is being loaded. */
export function* paintHouses(THREE) {
  const kit = createKit(THREE, 'paint');
  const { facade, panes, tiles, straw } = createPaintings(kit);
  for (const [storeys, look] of LOOKS) {
    const map = facade(storeys, look);
    yield;
    kit.normalMap(map, 2.6);
    panes(storeys, look.layout ?? 'three', look.door);
    yield;
  }
  for (const paint of [tiles, straw]) {
    kit.normalMap(paint(), 3);
    yield;
  }
  kit.finish().dispose();
}

function createPaintings(kit) {
  const W = 384; // canvas pixels per facade
  const FLOOR = 192; // canvas pixels per storey

  const openings = (storeys, layout, door, visit) => {
    const { columns, top, tall } = LAYOUTS[layout];
    for (let s = 0; s < storeys; s++) {
      columns.forEach(([u, w], i) => {
        const at = LAYOUTS[layout].door;
        if (door && s === storeys - 1 && i === at[0]) visit(at[1] * W, (s + 0.34) * FLOOR, at[2] * W, FLOOR * 0.66, true);
        else visit(u * W, (s + top) * FLOOR, w * W, FLOOR * tall, false);
      });
    }
  };

  // ---------- Painted facades: four side by side, one per house (see `variants` in shared/surface.js) ----------
  const stain = (ctx, r, w, h, count) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = `rgba(${r() < 0.7 ? '110,85,60' : '255,250,235'},${r.range(0.03, 0.1)})`;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, r.range(8, 46), r.range(6, 26), r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const courses = (ctx, r, x0, y0, width, height, row, colour, rough) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, width, height);
    ctx.clip();
    for (let y = y0; y < y0 + height; y += row) {
      for (let x = x0 - r() * row; x < x0 + width; ) {
        const bw = r.range(rough ? 0.8 : 1.4, rough ? 1.9 : 2.6) * row;
        const v = r.range(0.7, 1.02);
        const warm = r.range(-7, 7);
        ctx.fillStyle = `rgb(${Math.floor(colour[0] * v + warm)},${Math.floor(colour[1] * v)},${Math.floor(colour[2] * v - warm)})`;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, bw - 2, row - 2, rough ? row * 0.34 : 1.5);
        ctx.fill();
        x += bw;
      }
    }
    ctx.restore();
  };
  const facade = (storeys, { door = false, skin = 'timber', layout = 'three' }) => kit.painted(`front ${storeys} ${door} ${skin} ${layout}`, () =>
    kit.texture(W * VARIANTS, FLOOR * storeys, (ctx, w, h) => {
      const stone = skin === 'stone';
      const { arched, shutters } = LAYOUTS[layout];
      const r = createRandom(storeys * 17 + skin.length * 5 + layout.length);
      ctx.fillStyle = '#efe9de';
      ctx.fillRect(0, 0, w, h);
      stain(ctx, r, w, h, 300 * storeys);
      const timber = (points, width) => {
        ctx.strokeStyle = '#5b4230';
        ctx.lineWidth = width;
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      };
      for (let v = 0; v < VARIANTS; v++) {
        const x0 = v * W;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, 0, W, h);
        ctx.clip();
        if (stone) {
          // Fieldstone, dressed stone, plaster over a stone foot, brick.
          ctx.fillStyle = '#8b8171';
          if (v !== 2) ctx.fillRect(x0, 0, W, h);
          if (v === 0) courses(ctx, r, x0, 0, W, h, 15, [216, 206, 186], true);
          if (v === 1) courses(ctx, r, x0, 0, W, h, 24, [226, 216, 196], false);
          if (v === 2) {
            ctx.fillRect(x0, h - 62, W, 62);
            courses(ctx, r, x0, h - 62, W, 62, 16, [208, 198, 180], true);
          }
          if (v === 3) courses(ctx, r, x0, 0, W, h, 8.5, [206, 146, 116], false);
          if (v !== 2) for (const x of [0, W - 30]) for (let y = 0, k = 0; y < h; y += 24, k++) {
            ctx.fillStyle = k % 2 ? '#d9cfb9' : '#cbbfa6';
            ctx.fillRect(x0 + (x ? x - (k % 2) * 10 : 0), y + 1, 30 + (k % 2) * 10, 22);
          }
        } else if (skin === 'noble') {
          // Smooth plaster with a painted frieze, dressed stone, brick with stone bands, plaster with corner stones.
          if (v === 1) {
            ctx.fillStyle = '#9b917f';
            ctx.fillRect(x0, 0, W, h);
            courses(ctx, r, x0, 0, W, h, 27, [232, 224, 206], false);
          }
          if (v === 2) {
            ctx.fillStyle = '#8b7666';
            ctx.fillRect(x0, 0, W, h);
            courses(ctx, r, x0, 0, W, h, 8.5, [208, 142, 110], false);
          }
          if (v === 0) for (let x = 6; x < W; x += 24) {
            ctx.fillStyle = '#b07a52';
            ctx.beginPath();
            ctx.moveTo(x0 + x, 13);
            ctx.lineTo(x0 + x + 9, 4);
            ctx.lineTo(x0 + x + 18, 13);
            ctx.lineTo(x0 + x + 9, 22);
            ctx.fill();
          }
          for (const [y, tall] of [[v ? 0 : 25, v ? 13 : 5], [h - 12, 12], [h * 0.8, 6]]) {
            ctx.fillStyle = '#d8ccb4';
            ctx.fillRect(x0, y, W, tall);
            ctx.fillStyle = 'rgba(60,46,32,0.35)';
            ctx.fillRect(x0, y + tall, W, 3);
          }
          for (const x of [0, W - 26]) for (let y = 0, k = 0; y < h; y += 24, k++) {
            ctx.fillStyle = k % 2 ? '#d9cfb9' : '#c9bda4';
            ctx.fillRect(x0 + (x ? x - (k % 2) * 10 : 0), y + 1, 26 + (k % 2) * 10, 22);
          }
        } else if (skin === 'barn') {
          // Upright boards, weatherboards, logs, boards over a plastered foot.
          const upright = v === 0 || v === 3;
          const [step, from] = [upright ? 17 : v === 2 ? 24 : 15, v === 3 ? h * 0.62 : h];
          for (let q = 0, end = upright ? W : h; q < end; q += step) {
            const tone = r.range(0.72, 1);
            const wood = ctx.createLinearGradient(...(upright ? [x0 + q, 0, x0 + q + step, 0] : [0, q, 0, q + step]));
            const shade = (k) => `rgb(${Math.floor(186 * tone * k)},${Math.floor(156 * tone * k)},${Math.floor(122 * tone * k)})`;
            wood.addColorStop(0, shade(v === 2 ? 0.55 : 1));
            wood.addColorStop(0.4, shade(1.05));
            wood.addColorStop(0.88, shade(v === 2 ? 0.6 : 0.92));
            wood.addColorStop(1, shade(0.3));
            ctx.fillStyle = wood;
            if (upright) ctx.fillRect(x0 + q, 0, step, from);
            else ctx.fillRect(x0, q, W, step);
          }
          for (const u of [0.015, 0.985]) timber([[x0 + u * W, 0], [x0 + u * W, h]], 13);
          timber([[x0, 5], [x0 + W, 5]], 10);
        } else {
          for (let s = 0; s < storeys; s++) {
            const [top, bottom] = [s * FLOOR, (s + 1) * FLOOR];
            const at = (u, k) => [x0 + u * W, top + k * FLOOR];
            if (v === 1) {
              // Close studding.
              for (let u = 0.02; u < 1; u += 0.0685) timber([at(u, 0), at(u, 1)], 8);
              timber([at(0, 0.5), at(1, 0.5)], 7);
            } else if (v === 2) {
              // Big panels with curved braces and crosses.
              for (const u of [0.02, 0.34, 0.66, 0.98]) timber([at(u, 0), at(u, 1)], 13);
              for (const [a, b] of [[0.02, 0.13], [0.98, 0.87], [0.34, 0.41], [0.66, 0.59]]) {
                timber([at(a, 1), at((a + b) / 2 + (b - a) * 0.12, 0.6), at(b, 0)], 9);
                timber([at(a, 0), at(b, 1)], 9);
              }
              timber([at(0, 0.76), at(1, 0.76)], 9);
            } else if (v === 3) {
              for (let i = 0; i < 4; i++) {
                const [px, py, pw, ph] = [x0 + r() * (W - 90), top + r() * (FLOOR - 60), r.range(36, 90), r.range(24, 60)];
                ctx.fillStyle = '#85705c';
                ctx.fillRect(px, py, pw, ph);
                courses(ctx, r, px, py, pw, ph, 7, [200, 146, 114], false);
              }
              for (const u of [0.015, 0.985]) timber([at(u, 0), at(u, 1)], 12);
            }
            timber([[x0, top + 5], [x0 + W, top + 5]], v ? 13 : 9);
            timber([[x0, bottom - 4], [x0 + W, bottom - 4]], v ? 11 : 7);
          }
        }
        ctx.restore();
      }
      for (let i = 0; i < 9000 * storeys; i++) {
        ctx.fillStyle = `rgba(80,62,44,${r.range(0.03, 0.14)})`;
        ctx.fillRect(r() * w, r() * h, r.range(1, 4), r.range(1, 3));
      }
      for (let v = 0; v < VARIANTS; v++) {
        openings(storeys, layout, door, (u, y, width, height, isDoor) => {
          const x = v * W + u;
          const pointed = (grow) => {
            const [l, t, wide, tall] = [x - grow, y - grow, width + grow * 2, height + grow * 2];
            ctx.beginPath();
            ctx.moveTo(l, t + tall);
            ctx.lineTo(l, t + tall * 0.28);
            ctx.quadraticCurveTo(l, t + tall * 0.1, l + wide / 2, t);
            ctx.quadraticCurveTo(l + wide, t + tall * 0.1, l + wide, t + tall * 0.28);
            ctx.lineTo(l + wide, t + tall);
            ctx.fill();
          };
          // Water runs off the sills and leaves dark tongues.
          const run = ctx.createLinearGradient(0, y + height, 0, y + height + FLOOR * 0.3);
          run.addColorStop(0, 'rgba(70,54,38,0.3)');
          run.addColorStop(1, 'rgba(70,54,38,0)');
          ctx.fillStyle = run;
          ctx.fillRect(x - 4, y + height, width + 8, FLOOR * 0.3);
          ctx.fillStyle = stone || arched ? '#ddd2ba' : '#6a4d36';
          if (arched && !isDoor) pointed(8);
          else ctx.fillRect(x - 6, y - 8, width + 12, height + 13);
          const glassy = ctx.createLinearGradient(0, y, 0, y + height);
          glassy.addColorStop(0, '#14110f');
          glassy.addColorStop(1, '#41382f');
          ctx.fillStyle = isDoor ? '#4a3524' : glassy;
          if (arched && !isDoor) {
            pointed(0);
            ctx.fillStyle = '#cfc4ac';
            ctx.fillRect(x + width / 2 - 2, y + height * 0.12, 4, height * 0.88);
            ctx.fillRect(x, y + height * 0.42, width, 3);
            return;
          }
          ctx.fillRect(x, y, width, height);
          ctx.fillStyle = 'rgba(20,14,10,0.7)';
          if (isDoor) {
            for (let k = 9; k < width; k += 9) ctx.fillRect(x + k, y, 1.5, height);
            ctx.fillStyle = '#1e1a17';
            for (const k of [0.2, 0.75]) ctx.fillRect(x, y + height * k, width * 0.8, 4);
          } else {
            // Leaded panes behind a wooden cross.
            ctx.strokeStyle = 'rgba(150,140,120,0.35)';
            ctx.lineWidth = 1;
            for (let k = 7; k < width + height; k += 9) for (const d of [1, -1]) {
              ctx.beginPath();
              ctx.moveTo(x + Math.min(width, k), y + Math.max(0, k - width));
              ctx.lineTo(d > 0 ? x + Math.max(0, k - height) : x + width - Math.max(0, k - height), y + Math.min(height, k));
              ctx.stroke();
            }
            ctx.fillStyle = '#6a5442';
            ctx.fillRect(x + width / 2 - 1.5, y, 3, height);
            ctx.fillRect(x, y + height * 0.4, width, 3);
            ctx.fillStyle = ['#6f7f68', '#8a5a3c', '#7a4034', '#5f6f7c'][v];
            if (shutters) for (const side of [-23, width + 6]) {
              ctx.fillRect(x + side, y - 2, 17, height + 4);
              ctx.save();
              ctx.fillStyle = 'rgba(20,14,10,0.25)';
              for (let k = 6; k < height; k += 6) ctx.fillRect(x + side + 2, y + k, 13, 2);
              ctx.restore();
            }
          }
        });
      }
      if (stone) {
        const damp = ctx.createLinearGradient(0, h - 40, 0, h);
        damp.addColorStop(0, 'rgba(52,56,34,0)');
        damp.addColorStop(1, 'rgba(52,56,34,0.55)');
        ctx.fillStyle = damp;
        ctx.fillRect(0, h - 40, w, 40);
      }
    }));
  // Window panes only; lit at night, a different handful in every house.
  const panes = (storeys, layout, door) => kit.painted(`panes ${storeys} ${layout} ${!!door}`, () =>
    kit.texture(W * VARIANTS, FLOOR * storeys, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (let v = 0; v < VARIANTS; v++) {
        openings(storeys, layout, door, (u, y, width, height, isDoor) => {
          if (isDoor) return;
          for (const [a, b] of [[0, 0.44], [0.54, 0.46]]) for (const [c, d] of [[0, 0.38], [0.46, 0.54]]) ctx.fillRect(v * W + u + a * width, y + c * height, b * width, d * height);
        });
      }
    }));

  // Rounded clay tiles and combed thatch, both in real metres (surf 3: a gable with its ridge along x).
  const tiles = () => kit.painted('round tiles', () => kit.texture(512, 512, (ctx, w, h) => {
    const r = createRandom(3);
    const [rows, columns] = [16, 20];
    const [tw, th] = [w / columns, h / rows];
    ctx.fillStyle = '#6d6058';
    ctx.fillRect(0, 0, w, h);
    for (let row = rows; row >= -1; row--) {
      for (let col = -1; col < columns; col++) {
        const v = Math.floor(createRandom(((row + rows) % rows) * 61 + ((col + columns) % columns)).range(158, 255));
        const x = (col + (row % 2 ? 0.5 : 0)) * tw;
        const y = row * th;
        const round = ctx.createLinearGradient(x, 0, x + tw, 0);
        round.addColorStop(0, `rgb(${v - 70},${v - 78},${v - 84})`);
        round.addColorStop(0.4, `rgb(${v},${v - 6},${v - 12})`);
        round.addColorStop(1, `rgb(${v - 80},${v - 88},${v - 94})`);
        ctx.fillStyle = round;
        ctx.beginPath();
        ctx.roundRect(x + 1, y, tw - 2, th * 1.16, [0, 0, tw * 0.45, tw * 0.45]);
        ctx.fill();
        ctx.fillStyle = 'rgba(30,20,14,0.3)';
        ctx.fillRect(x + 1, y, tw - 2, 4);
      }
    }
    // Moss and lichen in the joints.
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = r() < 0.6 ? `rgba(92,104,52,${r.range(0.1, 0.4)})` : `rgba(226,214,170,${r.range(0.1, 0.35)})`;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, r.range(2, 13), r.range(2, 8), r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }));
  const straw = () => kit.painted('thatch', () => kit.texture(256, 256, (ctx, w, h) => {
    const r = createRandom(8);
    ctx.fillStyle = '#a89c84';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(r.range(105, 255));
      ctx.strokeStyle = `rgba(${v},${v - 10},${v - 34},0.75)`;
      ctx.lineWidth = r.range(0.8, 2.2);
      const [x, y] = [r() * w, r() * h];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + r.range(-3, 3), y + r.range(14, 44));
      ctx.stroke();
    }
    for (const y of [30, 158]) {
      ctx.fillStyle = 'rgba(60,46,26,0.3)';
      ctx.fillRect(0, y, w, 5);
    }
  }));
  return { stain, facade, panes, tiles, straw };
}

/** `colours` replaces any of the lists under "Colours" below, for towns built of other stone, wood and clay. */
export function createHouses(THREE, kit, terrain, random, { tile, colours = {} }) {
  const { stain, facade, panes, tiles, straw } = createPaintings(kit);
  const surfaced = (map, strength, extra, effects) => kit.shade(kit.material({ color: 0xffffff, map, normalMap: kit.normalMap(map, strength), ...extra }), { weather: 0.7, ...effects });
  const lived = (storeys, options) => {
    const { layout = 'three' } = options;
    const emissiveMap = panes(storeys, layout, options.door);
    return surfaced(facade(storeys, options), 2.6, emissiveMap && { emissive: '#ffb060', emissiveIntensity: 5, emissiveMap }, { variants: VARIANTS, ...(emissiveMap && { night: true, windows: [LAYOUTS[layout].columns.length * VARIANTS, storeys] }) });
  };
  const stoneSides = lived(1, { skin: 'stone' });
  const framed = lived(1, {});
  const walls = {
    stone: { front: lived(1, { door: true, skin: 'stone' }), ends: stoneSides, sides: stoneSides },
    shop: { front: lived(1, { door: true, skin: 'stone', layout: 'two' }), ends: stoneSides, sides: stoneSides },
    timber: { ends: framed, sides: framed },
    narrow: { ends: lived(1, { layout: 'two' }), sides: framed },
    noble: (() => {
      const mat = lived(1, { skin: 'noble', layout: 'arch' });
      return { ends: mat, sides: mat };
    })(),
    barn: (() => {
      const mat = lived(1, { skin: 'barn', layout: 'small' });
      return { front: lived(1, { door: true, skin: 'barn', layout: 'small' }), ends: mat, sides: mat };
    })(),
  };
  const twoFloors = lived(2, {});

  const clay = surfaced(tiles(), 3, { side: THREE.DoubleSide, roughness: 0.84 }, { metric: [4.4, 4.8] });
  const thatch = surfaced(straw(), 3, { side: THREE.DoubleSide, roughness: 1 }, { metric: [3.2, 3.2] });
  const slate = kit.roofing({ color: 0xffffff, side: THREE.DoubleSide }, { size: 4 });
  const plain = kit.material({ color: 0xffffff });
  const rubble = kit.masonry({ color: 0xffffff }, { course: 0.4 });
  const attics = surfaced(
    kit.painted('attics', () => kit.texture(256, 128, (ctx, w, h) => {
      const r = createRandom(41);
      ctx.fillStyle = '#e6dece';
      ctx.fillRect(0, 0, w, h);
      stain(ctx, r, w, h, 60);
      ctx.strokeStyle = '#5b4230';
      ctx.lineWidth = 6;
      for (const [a, b, c, d] of [[0, h - 4, w, h - 4], [50, h * 0.52, 206, h * 0.52], [128, 0, 128, h * 0.52], [70, h, 70, h * 0.52], [186, h, 186, h * 0.52], [0, h, 128, 0], [w, h, 128, 0], [32, h, 70, h * 0.72], [224, h, 186, h * 0.72]]) {
        ctx.beginPath();
        ctx.moveTo(a, b);
        ctx.lineTo(c, d);
        ctx.stroke();
      }
      ctx.fillRect(108, h * 0.56, 40, 44);
      ctx.fillStyle = '#5b4230';
      ctx.fillRect(108, h * 0.56, 40, 44);
      ctx.fillStyle = '#1d1611';
      ctx.fillRect(113, h * 0.6, 30, 34);
    })),
    2
  );

  // ---------- Shapes ----------
  function shape(quads, triangles = [], surf = 0, triangleSurf = surf) {
    const p = [];
    const u = [];
    for (const [a, b, c, d] of quads) {
      p.push(...a, ...b, ...c, ...a, ...c, ...d);
      u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    for (const [a, b, c] of triangles) {
      p.push(...a, ...b, ...c);
      u.push(0, 0, 1, 0, 0.5, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    const flat = quads.length * 6;
    g.setAttribute('surf', new THREE.Float32BufferAttribute(Array.from({ length: p.length / 3 }, (_, i) => (i < flat ? surf : triangleSurf)), 1));
    g.computeVertexNormals();
    return kit.own(g);
  }
  const south = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]];
  const east = [[0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5]];
  const northern = [[0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]];
  const west = [[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5]];
  const four = shape([south, east, northern, west]);
  const frontOnly = shape([south]);
  const three = shape([east, northern, west]);
  const ends = shape([south, northern]);
  const back = shape([northern]);
  const flanks = shape([east, west]);
  // Roofs flare out at the eaves and have an edge, so they do not look like folded paper.
  const slopeOf = (x, side) => {
    const at = (z, y, sx) => [sx * x * side, y, z * side];
    return [
      [at(0.5, 0, -1), at(0.5, 0, 1), at(0, 1, 1), at(0, 1, -1)],
      [at(0.64, -0.13, -1), at(0.64, -0.13, 1), at(0.5, 0, 1), at(0.5, 0, -1)],
      [at(0.64, -0.19, -1), at(0.64, -0.19, 1), at(0.64, -0.13, 1), at(0.64, -0.13, -1)],
    ];
  };
  const edge = [-1, 1].flatMap((x) => [-1, 1].map((z) => {
    const q = [[x * 0.545, -0.06, z * 0.5], [x * 0.545, 0, z * 0.5], [x * 0.545, 1, 0], [x * 0.545, 0.94, 0]];
    return x * z > 0 ? q : q.reverse();
  }));
  const gableRoof = shape([...slopeOf(0.545, 1), ...slopeOf(0.545, -1), ...edge], [], 3);
  const gableEnds = shape([], [[[0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 0.97, 0]], [[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 0.97, 0]]]);
  // A gable whose top is cut off by a small hip, as on farmhouses.
  const CLIP = 0.58;
  const halfRoof = (() => {
    const [q, t] = [(1 - CLIP) / 2, []];
    const eaves = [];
    for (const side of [1, -1]) {
      const at = (x, y, z) => [x * side, y, z * side];
      t.push([at(-0.545, 0, 0.5), at(0.545, 0, 0.5), at(0.545, CLIP, q)], [at(-0.545, 0, 0.5), at(0.545, CLIP, q), at(-0.545, CLIP, q)]);
      t.push([at(-0.545, CLIP, q), at(0.545, CLIP, q), at(0.36, 1, 0)], [at(-0.545, CLIP, q), at(0.36, 1, 0), at(-0.36, 1, 0)]);
      t.push([at(0.545, CLIP, q), at(0.545, CLIP, -q), at(0.36, 1, 0)]);
      eaves.push([at(-0.545, -0.13, 0.64), at(0.545, -0.13, 0.64), at(0.545, 0, 0.5), at(-0.545, 0, 0.5)]);
      eaves.push([at(-0.545, -0.2, 0.64), at(0.545, -0.2, 0.64), at(0.545, -0.13, 0.64), at(-0.545, -0.13, 0.64)]);
    }
    return shape(eaves, t, 3);
  })();
  const halfEnds = (() => {
    const g = shape([], [1, -1].flatMap((side) => {
      const at = (y, z) => [0.5 * side, y, z * side];
      return [[at(0, 0.5), at(0, -0.5), at(CLIP, -0.21)], [at(0, 0.5), at(CLIP, -0.21), at(CLIP, 0.21)]];
    }));
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, 0.5 - position.getZ(i) * Math.sign(position.getX(i)), position.getY(i));
    return g;
  })();
  const hipRoof = (() => {
    const c = [[-0.57, -0.05, 0.6], [0.57, -0.05, 0.6], [0.57, -0.05, -0.6], [-0.57, -0.05, -0.6]];
    const low = c.map(([x, y, z]) => [x, y - 0.07, z]);
    const [a, b] = [[-0.24, 1, 0], [0.24, 1, 0]];
    return shape([[c[0], c[1], b, a], [c[2], c[3], a, b], ...[0, 1, 2, 3].map((i) => [low[i], low[(i + 1) % 4], c[(i + 1) % 4], c[i]])], [[c[1], c[2], b], [c[3], c[0], a]], 3, 5);
  })();
  // Falls towards +z.
  const leanRoof = shape([[[-0.54, -0.12, 0.62], [0.54, -0.12, 0.62], [0.54, 1, -0.5], [-0.54, 1, -0.5]], [[-0.54, -0.2, 0.62], [0.54, -0.2, 0.62], [0.54, -0.12, 0.62], [-0.54, -0.12, 0.62]]], [], 3);

  // ---------- Colours ----------
  const limewash = colours.limewash ?? ['#e8dcc0', '#dfcda6', '#f0e8d6', '#d9bf95', '#e3c6a4', '#cdbd9c', '#e6d3bb', '#d8d3c0', '#e2b999', '#cfd0bd'];
  const groundTone = colours.groundTone ?? ['#d9ceb8', '#cbbfa8', '#e2d8c4', '#c2b7a4', '#d6c4a8'];
  // Roofs of a quarter come from the same few kilns and quarries.
  const roofs = {
    red: ['#c0815a', '#ad6c48', '#cb9468', '#9a5d42', '#b8744c', '#a4735a', '#c98a5c'],
    old: ['#94705a', '#806656', '#9c7c62', '#8a7462', '#a5825f', '#77604f'],
    ochre: ['#cda673', '#bc9361', '#d3b282', '#ad8c60', '#c08a5a'],
    slate: ['#8d959c', '#7d868d', '#9a9f9f', '#717c85', '#8c8883'],
    ...colours.roofs,
  };
  const terracotta = roofs.red;
  const poorWall = colours.poorWall ?? ['#a18d70', '#8d7b62', '#ab9674', '#7f7058'];
  const poorRoof = colours.poorRoof ?? ['#8a6248', '#75594a', '#94704e', '#6b5342'];
  const boardTone = colours.boardTone ?? ['#a08a6c', '#8a7358', '#b09a7a', '#776450', '#93806a'];
  const strawTone = colours.strawTone ?? ['#c3a868', '#b1985e', '#a08a5a', '#cdb67a', '#8f7f58'];

  const records = [];
  // Small parts go into their own batches in smaller tiles, which model.js hides far from the camera.
  const FINE = 375;
  const fine = { box: kit.own(kit.box.clone()), roof: kit.own(gableRoof.clone()), drum: kit.own(kit.cylinder.clone()) };

  /**
   * One box with a roof. (x, z) is its middle, `y` its foot, `h` the wall height; +z of the volume is its front.
   *   skin    see SKINS
   *   roof    gable | half | hip | pyramid | lean | none
   *   across  turns the roof, so that the gable looks out of the front
   *   bays    long buildings repeat the facade this many times
   */
  function volume({ x, z, y, width, depth, h, angle, storeys = 1, skin = 'timber', door = false, roof = 'gable', across = false, bays = 1, rise = (across ? width : depth) * 0.5, wall, cover, straw: isStraw = false }) {
    const at = { x, z, ry: angle, tile };
    const record = { x, z, y, width, depth, h, angle, storeys, skin, ground: skin === 'stone' || skin === 'shop', door, roof, across, rise, wall, cover, straw: isStraw, stacks: [], dormers: [], rails: [] };
    if (bays > 1) {
      const part = width / bays;
      const entrance = Math.floor(bays / 2);
      for (let i = 0; i < bays; i++) {
        const u = (i + 0.5) * part - width / 2;
        volume({ x: x + u * Math.cos(angle), z: z - u * Math.sin(angle), y, width: part, depth, h, angle, storeys, skin, door: door && i === entrance, roof: 'none', wall });
      }
      record.open = [[], [], [], []]; // its walls are the parts
    } else {
      const size = { ...at, y, sx: width, sy: h, sz: depth, color: wall };
      const { front, ends: fronts, sides } = walls[skin];
      if (storeys === 2) kit.add(four, twoFloors, size);
      else if (door && front) {
        kit.add(frontOnly, front, size);
        if (fronts === sides) kit.add(three, sides, size);
        else {
          kit.add(back, fronts, size);
          kit.add(flanks, sides, size);
        }
      } else if (fronts === sides) kit.add(four, sides, size);
      else {
        kit.add(ends, fronts, size);
        kit.add(flanks, sides, size);
      }
    }
    if (roof !== 'none') {
      const mat = isStraw ? thatch : roofs.slate.includes(cover) ? slate : clay;
      const top = { ...at, y: y + h, sx: across ? depth : width, sy: rise, sz: across ? width : depth, ry: angle + (across ? Math.PI / 2 : 0), color: cover };
      if (roof === 'pyramid') kit.add(kit.pyramid, mat, { ...top, y: top.y - 0.15, sx: width * 1.2, sz: depth * 1.2 });
      else kit.add({ gable: gableRoof, half: halfRoof, hip: hipRoof, lean: leanRoof }[roof], mat, top);
      if (roof === 'gable' || roof === 'half') kit.add(roof === 'half' ? halfEnds : gableEnds, attics, { ...top, color: wall, shadow: false });
    }
    records.push(record);
    return record;
  }

  // Offsets along the front (u) and out of it (v).
  const turned = (x, z, angle) => {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c });
  };

  function stack(record, place, u, v, foot, top, size = 0.95) {
    kit.add(fine.box, rubble, { ...place(u, v), y: foot, sx: size, sy: top - foot, sz: size, ry: record.angle, color: '#a8967e', tile: FINE });
    record.stacks.push({ ...place(u, v), top, size });
  }
  // Dormers are boarded and weathered, darker than the wall below.
  const shaded = (colour) => `#${new THREE.Color(colour).lerp(new THREE.Color('#6b5138'), 0.5).getHexString()}`;
  /** `u` counts from the middle of the volume. */
  function dormer(record, u, side, wall, cover) {
    const place = turned(record.x, record.z, record.angle);
    const t = 0.24;
    const v = side * record.depth * 0.5 * (1 - t);
    const y = record.y + record.h + record.rise * t - 0.35;
    const angle = record.angle + (side > 0 ? 0 : Math.PI);
    const deep = Math.min(2.2, record.depth * 0.3);
    const middle = place(u, v - side * deep * 0.32);
    kit.add(fine.box, plain, { ...middle, y, sx: 1.5, sy: 1.45, sz: deep, ry: angle, color: shaded(wall), tile: FINE, shadow: false });
    // The little roof runs back into the big one.
    kit.add(fine.roof, roofs.slate.includes(cover) ? slate : clay, { ...middle, y: y + 1.45, sx: deep * 1.15, sy: 0.75, sz: 1.6, ry: angle + Math.PI / 2, color: cover, tile: FINE, shadow: false });
    const face = place(u, v - side * deep * 0.32 + side * (deep / 2 + 0.02));
    kit.add(fine.box, plain, { ...face, y: y + 0.35, sx: 0.8, sy: 0.9, sz: 0.05, ry: angle, color: '#2b241e', tile: FINE, shadow: false });
    record.dormers.push({ ...face, y: y + 0.8, angle });
  }

  /** Ground under the corners of a plot: [lowest, highest]. */
  function relief(place, w, d) {
    let low = Infinity;
    let high = -Infinity;
    for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]]) {
      const p = place(i * w, j * d);
      const h = terrain.getHeight(p.x, p.z);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    return [low, high];
  }

  // ---------- Parts that make a house different from its neighbour ----------
  const small = (place, u, v, angle, y, sx, sy, sz, color, mat = plain, shadow = false) => kit.add(fine.box, mat, { ...place(u, v), y, sx, sy, sz, ry: angle, color, tile: FINE, shadow });
  const WOOD = '#5b4230';

  /** Steps of stone up the gables of a house whose roof runs front to back. */
  function stepped(record, place, u, v, color) {
    const steps = 5;
    const { width, depth, rise } = record;
    const foot = record.y + record.h;
    for (const end of [-1, 1]) {
      const out = v + end * depth * 0.53;
      for (let i = 0; i < steps; i++) {
        // One slab per step, each narrower than the one below.
        small(place, u, out, record.angle, foot + (rise * i) / steps - 0.3, width * (1 - i / steps) + 0.5, rise / steps + 0.75, 0.5, color, rubble, true);
      }
      small(place, u, out + end * 0.27, record.angle, foot + rise * 0.3, 0.8, 1.3, 0.06, '#2b241e');
    }
  }
  /** A wooden gallery along the front at height y. */
  function gallery(record, place, u, v, y, length, covered) {
    small(place, u, v + 0.65, record.angle, y - 0.16, length, 0.18, 1.5, '#7a5d42', plain, true);
    small(place, u, v + 1.32, record.angle, y + 0.92, length, 0.12, 0.12, WOOD);
    const posts = Math.max(2, Math.round(length / 3));
    for (let i = 0; i <= posts; i++) small(place, u + (i / posts - 0.5) * (length - 0.2), v + 1.32, record.angle, covered ? record.y : y - 0.8, 0.16, covered ? y - record.y + 2.5 : 1.8, 0.16, WOOD);
    record.rails.push({ ...place(u, v + 1.32), y, length });
  }
  /** A bay window carried on brackets. */
  function oriel(record, place, u, v, y, cover) {
    const { angle } = record;
    small(place, u, v + 0.45, angle, y, 2.1, 2.1, 1, record.wall, plain, true);
    small(place, u, v + 0.3, angle, y - 0.45, 1.5, 0.45, 0.6, WOOD);
    small(place, u, v + 0.97, angle, y + 0.65, 1.7, 1.15, 0.06, '#2b241e');
    kit.add(fine.roof, roofs.slate.includes(cover) ? slate : clay, { ...place(u, v + 0.35), y: y + 2.1, sx: 1.5, sy: 0.9, sz: 2.2, ry: angle + Math.PI / 2, color: cover, tile: FINE, shadow: false });
    record.dormers.push({ ...place(u, v + 1), y: y + 1.22, angle });
  }
  /** Stairs up a side wall to a door on the first floor. */
  function stairway(record, place, side, y, up) {
    const u = side * (record.width / 2 + 0.6);
    for (let i = 0; i < 8; i++) small(place, u, record.depth * 0.42 - i * 0.62, record.angle, y, 1.1, (up * (i + 1)) / 8, 0.64, '#b5a78f', rubble);
    small(place, u, record.depth * 0.42 - 8 * 0.62 - 0.5, record.angle, y, 1.1, up, 1.7, '#b5a78f', rubble, true);
    small(place, u - side * 0.58, record.depth * 0.42 - 8 * 0.62 - 0.5, record.angle, y + up, 0.08, 2, 1, '#4a3524');
  }
  /** Round tower with a pointed roof, whole or growing out of a corner. */
  function turret(place, u, v, foot, top, size, color, cover, mat = rubble) {
    const p = place(u, v);
    kit.add(kit.cylinder, mat, { ...p, y: foot, sx: size, sy: top - foot, sz: size, color, tile });
    kit.add(kit.cylinder, mat, { ...p, y: top - 0.5, sx: size + 0.4, sy: 0.55, sz: size + 0.4, color, tile, shadow: false });
    kit.add(kit.cone, roofs.slate.includes(cover) ? slate : clay, { ...p, y: top, sx: size * 1.28, sy: size * 1.25, sz: size * 1.28, color: cover, tile });
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + u;
      kit.add(fine.box, plain, { x: p.x + Math.sin(a) * size * 0.49, z: p.z + Math.cos(a) * size * 0.49, y: top - 2.4 - (k % 2) * 2.2, sx: 0.55, sy: 1.25, sz: 0.2, ry: a, color: '#2b241e', tile: FINE, shadow: false });
    }
  }

  const PLAIN_STYLE = { roofs: 'red', straw: 0.4, tall: 0.5 };

  /**
   * Builds a house whose front looks towards local +z. Returns false where the ground is too steep.
   * kind: see SIZES in layout.js. style: { roofs, straw 0..1 share of thatch, tall 0..1 how high people build }
   */
  function house(kind, x, z, angle, w, d, style = PLAIN_STYLE) {
    const place = turned(x, z, angle);
    const [low, high] = relief(place, w, d);
    if (high - low > 4.2) return false;
    // On a slope the house stands on a stone terrace level with the upper side.
    const y = high - low > 0.7 ? high - 0.15 : low - 0.25;
    if (high - low > 0.7) kit.add(kit.box, rubble, { x, z, y: low - 1, sx: w + 1.1, sy: y - low + 1.1, sz: d + 1.1, ry: angle, color: '#b5a78f', tile });
    const wall = random.pick(limewash);
    const base = random.pick(groundTone);
    const anyRoof = () => random.pick(roofs[random() < 0.68 ? style.roofs : random.pick(['red', 'old', 'ochre', 'slate'])]);
    const cover = anyRoof();
    const put = (u, v, options) => volume({ ...place(u, v), angle, ...options });
    const chance = (p) => random() < p;

    if (kind === 'hut') {
      const poor = random.pick(poorWall);
      const isStraw = chance(0.45);
      const roof = random.pick(isStraw ? strawTone : poorRoof);
      const upstairs = chance(0.35);
      const h = random.range(2.2, 2.9);
      const skin = chance(0.45) ? 'barn' : 'stone';
      const body = put(0, 0, { y, width: w, depth: d, h, skin, door: true, wall: skin === 'barn' ? random.pick(boardTone) : poor, cover: roof, straw: isStraw, roof: upstairs ? 'none' : isStraw && chance(0.5) ? 'half' : 'gable', rise: d * random.range(0.4, 0.65) });
      const top = upstairs ? put(0, 0, { y: y + h, width: w + 0.4, depth: d + 0.7, h: 2.3, skin: chance(0.4) ? 'barn' : 'timber', wall: random.pick(poorWall), cover: roof, straw: isStraw, across: chance(0.4), rise: d * random.range(0.35, 0.6) }) : body;
      if (chance(0.4)) put(0.1 * w, -d / 2 - 1, { y, width: w * 0.7, depth: 2, h: 1.7, angle: angle + Math.PI, skin: 'barn', roof: 'lean', rise: 0.8, wall: random.pick(boardTone), cover: random.pick(poorRoof) });
      if (chance(0.5)) stack(top, place, w * 0.32, 0, top.y + top.h - 0.3, top.y + top.h + top.rise + 0.5, 0.7);
      return true;
    }

    if (kind === 'cottage') {
      const isStraw = chance(style.straw);
      const roof = isStraw ? random.pick(strawTone) : cover;
      const h = random.range(2.6, 3.2);
      const rise = d * random.range(0.52, 0.8);
      const body = put(0, 0, { y, width: w, depth: d, h, skin: chance(0.8) ? 'stone' : 'barn', door: true, wall: chance(0.5) ? wall : base, cover: roof, straw: isStraw, roof: chance(0.35) ? 'half' : 'gable', rise });
      const end = chance(0.5) ? -1 : 1;
      stack(body, place, end * (w / 2 + 0.35), 0, y, y + h + rise + 0.9, 1.1);
      if (chance(0.55)) put(-end * w * 0.12, -d / 2 - 1.3, { y, width: w * random.range(0.45, 0.7), depth: 2.7, h: 2, angle: angle + Math.PI, skin: 'stone', roof: 'lean', rise: 1.1, wall: base, cover: roof, straw: isStraw });
      if (chance(0.5)) {
        // Porch on two posts.
        for (const o of [-0.95, 0.95]) small(place, o, d / 2 + 1.45, angle, y, 0.16, 2.3, 0.16, WOOD);
        kit.add(fine.roof, isStraw ? thatch : clay, { ...place(0, d / 2 + 0.8), y: y + 2.3, sx: 1.7, sy: 0.9, sz: 2.2, ry: angle + Math.PI / 2, color: roof, tile: FINE });
      }
      if (!isStraw && w > 7.5) for (const u of [-0.25, 0.25]) dormer(body, u * w, 1, wall, cover);
      return true;
    }

    if (kind === 'longhouse') {
      // One long low roof over people, animals and hay, now and then in two parts.
      const isStraw = chance(0.35 + style.straw * 0.6);
      const roof = isStraw ? random.pick(strawTone) : cover;
      const h = random.range(2.5, 3);
      const split = w * random.range(0.52, 0.68);
      const rise = d * random.range(0.72, 0.92);
      const body = put(-w / 2 + split / 2, 0, { y, width: split, depth: d, h, skin: 'stone', bays: split > 10 ? 2 : 1, door: true, roof: 'half', rise, wall: chance(0.5) ? wall : base, cover: roof, straw: isStraw });
      put(split / 2, 0, { y, width: w - split, depth: d - 0.7, h: h - 0.25, skin: 'barn', door: true, roof: 'half', rise: rise * random.range(0.78, 0.95), wall: random.pick(boardTone), cover: roof, straw: isStraw });
      stack(body, place, -w * 0.2, 0, y + h, y + h + rise + 0.9, 1.1);
      if (chance(0.6)) put(-w * 0.2, -d / 2 - 1.5, { y, width: w * 0.35, depth: 3, h: 1.8, angle: angle + Math.PI, skin: 'barn', roof: 'lean', rise: 1.3, wall: random.pick(boardTone), cover: roof, straw: isStraw });
      return true;
    }

    if (kind === 'smithy') {
      // Workshop with an open shed in front, where the work is done.
      const deep = d * 0.6;
      const h = random.range(3, 3.6);
      const [v0, front] = [-d / 2 + deep / 2, -d / 2 + deep];
      const rise = deep * random.range(0.5, 0.7);
      const body = put(0, v0, { y, width: w, depth: deep, h, skin: 'stone', door: true, rise, roof: chance(0.4) ? 'half' : 'gable', wall: base, cover });
      stack(body, place, w * 0.3, v0, y, y + h + rise + random.range(1.6, 3), 1.7);
      kit.add(leanRoof, clay, { ...place(0, front + d * 0.2), y: y + h - 1.1, sx: w * 0.92, sy: 1.1, sz: d * 0.4, ry: angle, color: anyRoof(), tile });
      for (const o of [-0.44, -0.15, 0.15, 0.44]) small(place, o * w, d / 2 - 0.1, angle, y - 0.8, 0.22, h - 0.3, 0.22, WOOD, plain, true);
      small(place, -w * 0.25, front + 1.4, angle, y, 1.6, 1, 1.1, '#6e6459', rubble);
      small(place, w * 0.2, front + 1.6, angle, y, 0.6, 0.9, 0.9, '#33302e');
      if (chance(0.5)) put(-w / 2 - 1.4, v0, { y, width: deep * 0.8, depth: 2.8, h: 2.1, angle: angle - Math.PI / 2, skin: 'barn', roof: 'lean', rise: 1.2, wall: random.pick(boardTone), cover });
      return true;
    }

    if (kind === 'round') {
      // Old round house or drying tower with a cottage grown onto it.
      const size = Math.min(d, w * 0.55);
      const height = random.range(5, 9);
      const straw = chance(0.4);
      const p = place(-w / 2 + size / 2, 0);
      const tone = random.pick(groundTone);
      kit.add(kit.cylinder, rubble, { ...p, y: y - 0.8, sx: size, sy: height + 0.8, sz: size, color: tone, tile });
      kit.add(kit.cone, straw ? thatch : clay, { ...p, y: y + height - 0.25, sx: size * 1.32, sy: size * random.range(0.75, 1.15), sz: size * 1.32, color: straw ? random.pick(strawTone) : cover, tile });
      for (let k = 0; k < 7; k++) {
        const a = angle + k * 0.9;
        kit.add(fine.box, plain, { x: p.x + Math.sin(a) * size * 0.49, z: p.z + Math.cos(a) * size * 0.49, y: y + 1.4 + (k % 2) * (height - 3.4), sx: 0.8, sy: 1.2, sz: 0.25, ry: a, color: '#2b241e', tile: FINE, shadow: false });
      }
      const wing = w - size + 1;
      const body = put(w / 2 - wing / 2, 0, { y, width: wing, depth: d * 0.72, h: 2.8, skin: 'stone', door: true, wall, cover: straw ? random.pick(strawTone) : cover, straw, roof: 'half', rise: d * 0.45 });
      stack(body, place, w / 2 + 0.3, 0, y, y + 2.8 + d * 0.45 + 0.8, 1);
      return true;
    }

    /** A tall narrow house, on its own or in a row; `floors` above the ground floor. */
    function slim(u, v, width, depth, floors, neighbours = false) {
      const [paint, tiles] = [random.pick(limewash), neighbours ? anyRoof() : cover];
      const masonryFront = chance(0.3);
      const across = !neighbours || chance(0.62);
      let foot = y + random.range(3.1, 3.7);
      put(u, v, { y, width, depth, h: foot - y, skin: 'shop', door: true, roof: 'none', wall: random.pick(groundTone) });
      let top = null;
      for (let f = 1; f <= floors; f++) {
        const last = f === floors;
        const h = random.range(2.6, 3.05);
        const out = masonryFront ? 0 : f * 0.32;
        const span = across ? width : depth + out * 2;
        const roofed = { roof: !across && neighbours ? 'gable' : chance(0.2) ? 'half' : 'gable', across, rise: span * (across ? random.range(0.72, 1.02) : random.range(0.45, 0.62)), cover: tiles };
        top = put(u, v, { y: foot, width: width + (neighbours || masonryFront ? 0 : out), depth: depth + out * 2, h, skin: masonryFront ? 'noble' : 'narrow', wall: paint, ...(last ? (masonryFront && across ? { ...roofed, roof: 'gable' } : roofed) : { roof: 'none' }) });
        if (f === 1 && chance(0.3)) oriel(top, place, u + width * 0.02, v + top.depth / 2, foot + 0.35, tiles);
        foot += h;
      }
      if (masonryFront && across) stepped(top, place, u, v, random.pick(['#d2c4a8', '#b98d70', '#c9bda4']));
      else if (across && top.roof === 'gable') {
        // Beam and hook for hauling goods up to the loft.
        small(place, u, v + top.depth * 0.545 + 0.5, angle, foot + top.rise * 0.72, 0.2, 0.22, 1.5, WOOD);
        small(place, u, v + top.depth * 0.545 + 1.1, angle, foot + top.rise * 0.72 - 1.3, 0.05, 1.3, 0.05, '#8a7a5c');
      } else if (!across) for (const o of [-0.22, 0.22]) dormer(top, o * width, 1, paint, tiles);
      stack(top, place, u + (chance(0.5) ? -0.36 : 0.36) * width, v - depth * 0.22, foot, foot + top.rise * (across ? 0.55 : 0.9) + 1.3, 0.95);
    }

    if (kind === 'narrow') {
      slim(0, 0, w, d, 2 + (chance(style.tall) ? 1 : 0) + (chance(style.tall * 0.3) ? 1 : 0));
      return true;
    }
    if (kind === 'row') {
      const count = Math.max(2, Math.round(w / 5.6));
      const shares = Array.from({ length: count }, () => random.range(0.85, 1.2));
      const sum = shares.reduce((a, b) => a + b);
      let u = -w / 2;
      for (const share of shares) {
        const width = (w * share) / sum;
        slim(u + width / 2, random.range(-0.5, 0.5), width, d - random.range(0, 1.4), 1 + (chance(0.6) ? 1 : 0) + (chance(style.tall * 0.5) ? 1 : 0), true);
        u += width;
      }
      return true;
    }

    if (kind === 'tower') {
      // A family's stone tower, taller than anything around it.
      const floors = 3 + (chance(style.tall) ? 1 : 0);
      const tone = random.pick(groundTone);
      let foot = y + 3.8;
      put(0, 0, { y, width: w, depth: d, h: 3.8, skin: 'stone', door: true, roof: 'none', wall: tone });
      for (let f = 1; f < floors; f++, foot += 3.2) {
        put(0, 0, { y: foot, width: w - 0.1 * f, depth: d - 0.1 * f, h: 3.2, skin: f === floors - 1 || chance(0.5) ? 'noble' : 'stone', roof: 'none', wall: tone });
        small(place, 0, 0, angle, foot - 0.18, w + 0.5, 0.36, d + 0.5, '#d8cdb8', rubble);
      }
      if (chance(0.4)) {
        // A timbered top floor sticks out all round.
        const top = put(0, 0, { y: foot, width: w + 1.3, depth: d + 1.3, h: 2.8, skin: 'timber', roof: chance(0.5) ? 'pyramid' : 'hip', rise: w * random.range(0.7, 1), wall, cover });
        stack(top, place, w * 0.3, -d * 0.25, foot + 2.8, foot + 2.8 + w * 0.75, 1);
      } else {
        for (const [u, v, a, b] of [[0, 1, w + 0.7, 0.5], [0, -1, w + 0.7, 0.5], [1, 0, 0.5, d + 0.7], [-1, 0, 0.5, d + 0.7]]) {
          small(place, (u * w) / 2, (v * d) / 2, angle, foot - 0.3, a, 1, b, tone, rubble, true);
          for (let k = -1.5; k <= 1.5; k++) small(place, (u * w) / 2 + (v ? (k * w) / 3.4 : 0), (v * d) / 2 + (u ? (k * d) / 3.4 : 0), angle, foot + 0.7, v ? 1 : 0.5, 0.75, v ? 0.5 : 1, tone, rubble);
        }
        kit.add(kit.pyramid, roofs.slate.includes(cover) ? slate : clay, { ...place(0, 0), y: foot, sx: w * 0.86, sy: w * random.range(0.55, 0.85), sz: d * 0.86, ry: angle, color: cover, tile });
      }
      if (chance(0.45)) turret(place, w / 2, d / 2, y + 5, foot + random.range(1.5, 3.5), 2.4, tone, cover);
      if (chance(0.6)) {
        const side = chance(0.5) ? -1 : 1;
        const wide = random.range(5, 7);
        put(side * (w / 2 + wide / 2 - 0.2), -d * 0.1, { y, width: wide, depth: d * 0.75, h: 3.3, skin: 'stone', wall: tone, cover, rise: d * 0.42 });
      }
      return true;
    }

    if (kind === 'court') {
      // Four wings round a yard, entered through a gate in the front one.
      const t = random.range(5.8, 6.8);
      const gate = 3.8;
      const h0 = random.range(3.3, 3.8);
      const skin = chance(0.6) ? 'noble' : 'timber';
      const rise = t * random.range(0.5, 0.7);
      const v = d / 2 - t / 2;
      const part = (w - gate) / 2;
      for (const side of [-1, 1]) {
        put(side * (gate / 2 + part / 2), v, { y, width: part, depth: t, h: h0, skin: 'stone', roof: 'none', wall: base });
        for (const f of [-1, 1]) small(place, side * (gate / 2 - 0.2), v + (f * t) / 2, angle, y, 0.7, h0, 0.7, '#d8cdb8', rubble);
        // Side wings, one of them often lower.
        const length = d - 2 * t + 0.8;
        const high = side > 0 || chance(0.5);
        const at = place(side * (w / 2 - t * 0.42), 0);
        const turnedBy = angle + (side * Math.PI) / 2;
        const deep = t * 0.84;
        volume({ ...at, angle: turnedBy, y, width: length, depth: deep, h: h0 - 0.2, skin: 'stone', roof: high ? 'none' : 'gable', rise: deep * 0.6, wall: base, cover });
        if (high) volume({ ...at, angle: turnedBy, y: y + h0 - 0.2, width: length, depth: deep + 0.2, h: 2.7, skin, rise: deep * 0.55, wall, cover });
      }
      const front = put(0, v, { y: y + h0, width: w, depth: t + (skin === 'timber' ? 0.6 : 0), h: 2.9, bays: 3, skin, roof: 'gable', rise, wall, cover });
      put(0, -v, { y, width: w, depth: t, h: h0, skin: 'stone', bays: 2, roof: 'none', wall: base });
      const back = put(0, -v, { y: y + h0, width: w, depth: t + 0.2, h: 3, bays: 2, skin, roof: 'hip', rise: rise * 1.1, wall, cover });
      for (const u of [-0.32, 0.3]) stack(u < 0 ? front : back, place, u * w, u < 0 ? v : -v, y + h0 + 2.9, y + h0 + 3 + rise + 1.3, 1.25);
      for (const u of [-0.3, 0, 0.3]) dormer(front, u * w, 1, wall, cover);
      if (chance(0.65)) turret(place, (chance(0.5) ? -1 : 1) * (w / 2 - 0.5), d / 2 - 0.5, y - 1, y + h0 + random.range(6, 10), random.range(4, 5), base, cover);
      kit.add(fine.drum, rubble, { ...place(0, 0), y: y - 0.5, sx: 2.2, sy: 1.5, sz: 2.2, color: '#c4b79f', tile: FINE });
      return true;
    }

    if (kind === 'inn') {
      const bays = 2;
      const h0 = random.range(3.4, 3.8);
      const floors = 1 + (chance(0.35 + style.tall * 0.5) ? 1 : 0);
      const roof = random.pick(['hip', 'half', 'gable']);
      const rise = d * random.range(0.5, 0.68);
      const ground = put(0, 0, { y, width: w, depth: d, h: h0, bays, skin: 'stone', door: true, roof: 'none', wall: base });
      let foot = y + h0;
      let top = ground;
      for (let f = 1; f <= floors; f++) {
        top = put(0, 0, { y: foot, width: w + f * 0.3, depth: d + f * 0.4, h: 2.9, bays, skin: 'timber', roof: f === floors ? roof : 'none', rise, wall, cover });
        foot += 2.9;
      }
      gallery(ground, place, 0, d / 2 + 0.2, y + h0, w * 0.96, true);
      stack(top, place, -w * 0.3, -d * 0.15, foot, foot + rise + 1.4, 1.3);
      stack(top, place, w * 0.24, -d * 0.15, foot, foot + rise + 1, 1.1);
      if (roof !== 'half') for (const u of [-0.28, 0, 0.28]) dormer(top, u * w, 1, wall, cover);
      // Signboard on a post, and the stable at the back.
      small(place, w * 0.4, d / 2 + 3, angle, y - 0.6, 0.18, 4.6, 0.18, WOOD);
      small(place, w * 0.4 + 0.7, d / 2 + 3, angle, y + 3.7, 1.4, 0.12, 0.12, WOOD);
      small(place, w * 0.4 + 0.8, d / 2 + 3, angle, y + 2.6, 1, 0.95, 0.1, random.pick(['#8a3f2e', '#3f5a78', '#46684e', '#b08d3e']));
      put(-w * 0.25, -d / 2 - 2, { y, width: w * 0.5, depth: 4, h: 2.5, angle: angle + Math.PI, skin: 'barn', door: true, roof: 'lean', rise: 1.7, wall: random.pick(boardTone), cover: anyRoof() });
      return true;
    }

    // Two and three storey houses: stone below, a jettied floor or two above.
    const h0 = random.range(3, 3.5);
    const tall = kind === 'town' ? (chance(0.3 + style.tall * 0.4) ? 2 : 1) : 1;
    const h1 = tall * random.range(2.65, 3.1);
    const jetty = random.range(0.35, 0.6);
    const rise = d * random.range(0.44, 0.74);
    const roof = kind === 'manor' || chance(0.14) ? 'hip' : chance(0.22) ? 'half' : 'gable';

    if (kind === 'manor') {
      const noble = chance(0.6) ? 'noble' : 'timber';
      put(0, 0, { y, width: w, depth: d, h: h0 + 0.3, skin: 'stone', door: true, bays: 3, roof: 'none', wall: base });
      const top = put(0, 0, { y: y + h0 + 0.3, width: w + 0.3, depth: d + 0.3, h: h1, bays: 3, skin: noble, roof: 'hip', rise: d * 0.5, wall, cover });
      for (const side of [-1, 1]) {
        const [length, wide] = [random.range(6.5, 8.5), random.range(5.2, 6.2)];
        // Wings reach forward and hold a court between them.
        const at = place(side * (w / 2 - wide / 2 + 0.2), d / 2 + length / 2 - 0.6);
        const turnedBy = angle + (side * Math.PI) / 2;
        const wing = chance(0.7);
        volume({ ...at, angle: turnedBy, y, width: length, depth: wide, h: h0, skin: 'stone', roof: wing ? 'none' : 'gable', rise: wide * 0.6, wall: base, cover });
        if (wing) volume({ ...at, angle: turnedBy, y: y + h0, width: length + 0.5, depth: wide + 0.4, h: 2.6, skin: noble, rise: wide * 0.55, wall, cover });
        stack(top, place, side * w * 0.3, -d * 0.2, top.y + top.h, top.y + top.h + d * 0.5 + 1.5, 1.25);
      }
      for (const u of [-0.17, 0, 0.17]) dormer(top, u * w, 1, wall, cover);
      if (chance(0.6)) turret(place, -w / 2 - 0.6, -d / 2 + 0.6, y - 1, y + h0 + h1 + random.range(4, 7), 4.4, base, cover);
      return true;
    }

    const ground = put(0, 0, { y, width: w, depth: d, h: h0, skin: 'stone', door: true, roof: 'none', wall: base });
    const upper = chance(0.24) && tall === 1 ? 'noble' : 'timber';
    const top = put(0, jetty * 0.4, { y: y + h0, width: w + 0.35, depth: d + jetty, h: h1, storeys: tall, skin: upper, roof, rise, wall, cover });
    stack(top, place, random.range(-0.36, 0.36) * w, -d * 0.16, top.y + h1 + rise * 0.3, top.y + h1 + rise + random.range(0.9, 1.7), 1.05);
    if (chance(0.35)) stack(top, place, (chance(0.5) ? -1 : 1) * (w / 2 + 0.55), 0, y, top.y + h1 + rise + 0.8, 1.1);

    if (kind === 'tee') {
      // A higher wing with its gable to the street cuts through the house.
      const wide = Math.min(w * 0.46, random.range(4.8, 5.8));
      const u = (chance(0.5) ? -1 : 1) * (w / 2 - wide / 2 - random.range(0, 0.6));
      const forward = random.range(2, 3.6);
      const more = random.range(0.6, 2.2);
      put(u, forward / 2, { y, width: wide, depth: d + forward, h: h0 + 0.1, skin: 'stone', roof: 'none', wall: base });
      const wing = put(u, forward / 2, { y: y + h0 + 0.1, width: wide + 0.4, depth: d + forward + 0.7, h: h1 + more, skin: 'narrow', across: true, rise: wide * random.range(0.65, 0.95), wall, cover });
      if (chance(0.4)) oriel(wing, place, u, d / 2 + forward + 0.35, y + h0 + 0.7, cover);
      return true;
    }
    if (kind === 'ell') {
      const side = chance(0.5) ? -1 : 1;
      const [length, wide] = [random.range(5, 7.5), Math.min(w * 0.6, random.range(5, 6.4))];
      const at = place(side * (w / 2 - wide / 2), -d / 2 - length / 2 + 0.4);
      const back = angle + Math.PI / 2;
      const single = chance(0.45);
      volume({ ...at, angle: back, y, width: length + 0.8, depth: wide, h: h0, skin: 'stone', roof: single ? 'gable' : 'none', rise: wide * 0.55, wall: base, cover });
      if (!single) volume({ ...at, angle: back, y: y + h0, width: length + 1, depth: wide + 0.3, h: Math.min(h1, 2.8), rise: wide * 0.55, wall, cover });
    }
    if (chance(0.2)) gallery(ground, place, 0, d / 2 + jetty * 0.9, y + h0, w * 0.86, false);
    else if (chance(0.22)) stairway(ground, place, chance(0.5) ? -1 : 1, y, h0);
    if (roof !== 'gable') return true;
    if (w > 7 && chance(0.5)) {
      // A gable over the front, its ridge at right angles to the main one.
      const wide = w * random.range(0.42, 0.56);
      const u = random.pick([-1, 0, 1]) * (w - wide) * 0.42;
      volume({ ...place(u, d / 4 + 0.35), angle: angle + Math.PI / 2, y: top.y, width: d / 2 + jetty + 0.9, depth: wide, h: h1 + 0.25, storeys: tall, skin: upper, rise: Math.min(rise * 0.85, wide * 0.62), wall, cover });
    } else {
      const count = w > 9 ? 3 : 2;
      for (let i = 0; i < count; i++) if (chance(0.8)) dormer(top, ((i + 0.5) / count - 0.5) * w * 0.86, 1, wall, cover);
    }
    return true;
  }

  return { house, records, relief, turned, turret, palette: { terracotta, limewash, groundTone, roofs }, materials: { plain, rubble, clay, slate, thatch }, fine, FINE };
}
