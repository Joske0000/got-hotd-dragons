// The houses themselves. A house is put together from volumes (a stone ground floor, a jettied timber upper
// floor, wings, gables, dormers, porches, chimney stacks), each an instanced box with a roof. Every volume is
// also recorded for detail.js, which lays windows, beams and clutter over the ones near the camera.
import { createRandom } from '../shared/kit.js';

export const VARIANTS = 4;
// Window openings as fractions of the facade width: [left, width]; the door is the middle one downstairs.
export const OPENINGS = { side: [0.141, 0.117], middle: [0.4375, 0.117], far: [0.734, 0.117], door: [0.42, 0.156] };

export function createHouses(THREE, kit, terrain, random, { tile }) {
  const W = 384; // canvas pixels per facade
  const FLOOR = 192; // canvas pixels per storey

  const openings = (storeys, door, visit) => {
    for (let s = 0; s < storeys; s++) {
      for (const [u, w] of [OPENINGS.side, OPENINGS.middle, OPENINGS.far]) {
        if (door && s === storeys - 1 && u === OPENINGS.middle[0]) visit(OPENINGS.door[0] * W, (s + 0.34) * FLOOR, OPENINGS.door[1] * W, FLOOR * 0.66, true);
        else visit(u * W, (s + 0.28) * FLOOR, w * W, FLOOR * 0.42, false);
      }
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
  const facade = (storeys, { door = false, stone = false }) =>
    kit.texture(W * VARIANTS, FLOOR * storeys, (ctx, w, h) => {
      const r = createRandom(storeys * 17 + (stone ? 5 : 0));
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
        openings(storeys, door, (u, y, width, height, isDoor) => {
          const x = v * W + u;
          // Water runs off the sills and leaves dark tongues.
          const run = ctx.createLinearGradient(0, y + height, 0, y + height + FLOOR * 0.3);
          run.addColorStop(0, 'rgba(70,54,38,0.3)');
          run.addColorStop(1, 'rgba(70,54,38,0)');
          ctx.fillStyle = run;
          ctx.fillRect(x - 4, y + height, width + 8, FLOOR * 0.3);
          ctx.fillStyle = stone ? '#ddd2ba' : '#6a4d36';
          ctx.fillRect(x - 6, y - 8, width + 12, height + 13);
          const glassy = ctx.createLinearGradient(0, y, 0, y + height);
          glassy.addColorStop(0, '#14110f');
          glassy.addColorStop(1, '#41382f');
          ctx.fillStyle = isDoor ? '#4a3524' : glassy;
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
            for (const side of [-23, width + 6]) {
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
    });
  // Window panes only; lit at night, a different handful in every house.
  const panes = (storeys, door) =>
    kit.texture(W * VARIANTS, FLOOR * storeys, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (let v = 0; v < VARIANTS; v++) {
        openings(storeys, door, (u, y, width, height, isDoor) => {
          if (isDoor) return;
          for (const [a, b] of [[0, 0.44], [0.54, 0.46]]) for (const [c, d] of [[0, 0.38], [0.46, 0.54]]) ctx.fillRect(v * W + u + a * width, y + c * height, b * width, d * height);
        });
      }
    });

  const surfaced = (map, strength, extra, effects) => kit.shade(kit.material({ color: 0xffffff, map, normalMap: kit.normalMap(map, strength), ...extra }), { weather: 0.7, ...effects });
  const lived = (storeys, options) => {
    const emissiveMap = panes(storeys, options.door);
    return surfaced(facade(storeys, options), 2.6, emissiveMap && { emissive: '#ffb060', emissiveIntensity: 5, emissiveMap }, { variants: VARIANTS, ...(emissiveMap && { night: true, windows: [3 * VARIANTS, storeys] }) });
  };
  const walls = {
    front: lived(1, { door: true, stone: true }),
    ground: lived(1, { stone: true }),
    upper: [null, lived(1, {}), lived(2, {})],
  };

  // Rounded clay tiles and combed thatch, both in real metres (surf 3: a gable with its ridge along x).
  const tiles = kit.texture(512, 512, (ctx, w, h) => {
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
  });
  const straw = kit.texture(256, 256, (ctx, w, h) => {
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
  });
  const clay = surfaced(tiles, 3, { side: THREE.DoubleSide, roughness: 0.84 }, { metric: [4.4, 4.8] });
  const thatch = surfaced(straw, 3, { side: THREE.DoubleSide, roughness: 1 }, { metric: [3.2, 3.2] });
  const plain = kit.material({ color: 0xffffff });
  const rubble = kit.masonry({ color: 0xffffff }, { course: 0.4 });
  const attics = surfaced(
    kit.texture(256, 128, (ctx, w, h) => {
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
    }),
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
  const hipRoof = (() => {
    const c = [[-0.57, -0.05, 0.6], [0.57, -0.05, 0.6], [0.57, -0.05, -0.6], [-0.57, -0.05, -0.6]];
    const low = c.map(([x, y, z]) => [x, y - 0.07, z]);
    const [a, b] = [[-0.24, 1, 0], [0.24, 1, 0]];
    return shape([[c[0], c[1], b, a], [c[2], c[3], a, b], ...[0, 1, 2, 3].map((i) => [low[i], low[(i + 1) % 4], c[(i + 1) % 4], c[i]])], [[c[1], c[2], b], [c[3], c[0], a]], 3, 5);
  })();
  // Falls towards +z.
  const leanRoof = shape([[[-0.54, -0.12, 0.62], [0.54, -0.12, 0.62], [0.54, 1, -0.5], [-0.54, 1, -0.5]], [[-0.54, -0.2, 0.62], [0.54, -0.2, 0.62], [0.54, -0.12, 0.62], [-0.54, -0.12, 0.62]]], [], 3);

  // ---------- Colours ----------
  const limewash = ['#e8dcc0', '#dfcda6', '#f0e8d6', '#d9bf95', '#e3c6a4', '#cdbd9c', '#e6d3bb', '#d8d3c0', '#e2b999', '#cfd0bd'];
  const groundTone = ['#d9ceb8', '#cbbfa8', '#e2d8c4', '#c2b7a4', '#d6c4a8'];
  const terracotta = ['#c0815a', '#ad6c48', '#cb9468', '#9a5d42', '#b8744c', '#a4735a', '#c98a5c', '#8f5540', '#b5583c', '#8d7a6c'];
  const poorWall = ['#a18d70', '#8d7b62', '#ab9674', '#7f7058'];
  const poorRoof = ['#8a6248', '#75594a', '#94704e', '#6b5342'];
  const strawTone = ['#c3a868', '#b1985e', '#a08a5a', '#cdb67a', '#8f7f58'];

  const records = [];
  // Small parts go into their own batches in smaller tiles, which model.js hides far from the camera.
  const FINE = 375;
  const fine = { box: kit.own(kit.box.clone()), roof: kit.own(gableRoof.clone()) };

  /**
   * One box with a roof. (x, z) is its middle, `y` its foot, `h` the wall height; +z of the volume is its front.
   * roof: gable | hip | lean | none
   */
  function volume({ x, z, y, width, depth, h, angle, storeys = 1, ground = false, door = false, roof = 'gable', rise = depth * 0.5, wall, cover, straw: isStraw = false }) {
    const at = { x, z, ry: angle, tile };
    if (ground) {
      if (door) {
        kit.add(frontOnly, walls.front, { ...at, y, sx: width, sy: h, sz: depth, color: wall });
        kit.add(three, walls.ground, { ...at, y, sx: width, sy: h, sz: depth, color: wall });
      } else kit.add(four, walls.ground, { ...at, y, sx: width, sy: h, sz: depth, color: wall });
    } else kit.add(four, walls.upper[storeys], { ...at, y, sx: width, sy: h, sz: depth, color: wall });
    const mat = isStraw ? thatch : clay;
    if (roof === 'hip') kit.add(hipRoof, mat, { ...at, y: y + h, sx: width, sy: rise, sz: depth, color: cover });
    else if (roof === 'lean') kit.add(leanRoof, mat, { ...at, y: y + h, sx: width, sy: rise, sz: depth, color: cover });
    else if (roof === 'gable') {
      kit.add(gableRoof, mat, { ...at, y: y + h, sx: width, sy: rise, sz: depth, color: cover });
      kit.add(gableEnds, attics, { ...at, y: y + h, sx: width, sy: rise, sz: depth, color: wall, shadow: false });
    }
    const record = { x, z, y, width, depth, h, angle, storeys, ground, door, roof, rise, wall, cover, straw: isStraw, stacks: [], dormers: [] };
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
  function dormer(record, place, u, side, wall, cover) {
    const t = 0.24;
    const v = side * record.depth * 0.5 * (1 - t);
    const y = record.y + record.h + record.rise * t - 0.35;
    const angle = record.angle + (side > 0 ? 0 : Math.PI);
    const deep = Math.min(2.2, record.depth * 0.3);
    const middle = place(u, v - side * deep * 0.32);
    kit.add(fine.box, plain, { ...middle, y, sx: 1.5, sy: 1.45, sz: deep, ry: angle, color: wall, tile: FINE, shadow: false });
    // The little roof runs back into the big one.
    kit.add(fine.roof, clay, { ...middle, y: y + 1.45, sx: deep * 1.15, sy: 0.75, sz: 1.6, ry: angle + Math.PI / 2, color: cover, tile: FINE, shadow: false });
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

  /**
   * Builds a house whose front looks towards local +z. Returns false where the ground is too steep.
   * kind: hut | cottage | town | ell | manor
   */
  function house(kind, x, z, angle, w, d) {
    const place = turned(x, z, angle);
    const [low, high] = relief(place, w, d);
    if (high - low > 4.2) return false;
    // On a slope the house stands on a stone terrace level with the upper side.
    const y = high - low > 0.7 ? high - 0.15 : low - 0.25;
    if (high - low > 0.7) kit.add(kit.box, rubble, { x, z, y: low - 1, sx: w + 1.1, sy: y - low + 1.1, sz: d + 1.1, ry: angle, color: '#b5a78f', tile });
    const wall = random.pick(limewash);
    const base = random.pick(groundTone);
    const cover = random.pick(terracotta);
    const put = (u, v, options) => volume({ ...place(u, v), angle, ...options });

    if (kind === 'hut') {
      const poor = random.pick(poorWall);
      const isStraw = random() < 0.45;
      const roof = random.pick(isStraw ? strawTone : poorRoof);
      const upstairs = random() < 0.35;
      const h = random.range(2.3, 2.8);
      const body = put(0, 0, { y, width: w, depth: d, h, ground: true, door: true, wall: poor, cover: roof, straw: isStraw, roof: upstairs ? 'none' : 'gable', rise: d * random.range(0.4, 0.6) });
      const top = upstairs ? put(0, 0, { y: y + h, width: w + 0.4, depth: d + 0.7, h: 2.3, wall: random.pick(poorWall), cover: roof, straw: isStraw, rise: d * random.range(0.35, 0.55) }) : body;
      if (random() < 0.4) put(0.1 * w, -d / 2 - 1, { y, width: w * 0.7, depth: 2, h: 1.7, angle: angle + Math.PI, ground: true, roof: 'lean', rise: 0.8, wall: poor, cover: random.pick(poorRoof) });
      if (random() < 0.5) stack(top, place, w * 0.32, 0, top.y + top.h - 0.3, top.y + top.h + top.rise + 0.5, 0.7);
      return true;
    }

    if (kind === 'cottage') {
      const isStraw = random() < 0.42;
      const roof = isStraw ? random.pick(strawTone) : cover;
      const h = random.range(2.7, 3.1);
      const rise = d * random.range(0.52, 0.68);
      const body = put(0, 0, { y, width: w, depth: d, h, ground: true, door: true, wall: random() < 0.5 ? wall : base, cover: roof, straw: isStraw, rise });
      const end = random() < 0.5 ? -1 : 1;
      stack(body, place, end * (w / 2 + 0.35), 0, y, y + h + rise + 0.9, 1.1);
      if (random() < 0.55) put(-end * w * 0.12, -d / 2 - 1.3, { y, width: w * random.range(0.45, 0.7), depth: 2.7, h: 2, angle: angle + Math.PI, ground: true, roof: 'lean', rise: 1.1, wall: base, cover: roof, straw: isStraw });
      if (random() < 0.5) {
        // Porch on two posts.
        for (const o of [-0.95, 0.95]) kit.add(fine.box, plain, { ...place(o, d / 2 + 1.45), y, sx: 0.16, sy: 2.3, sz: 0.16, ry: angle, color: '#5b4230', tile: FINE, shadow: false });
        kit.add(fine.roof, isStraw ? thatch : clay, { ...place(0, d / 2 + 0.8), y: y + 2.3, sx: 1.7, sy: 0.9, sz: 2.2, ry: angle + Math.PI / 2, color: roof, tile: FINE });
      }
      if (!isStraw && w > 7.5) for (const u of [-0.25, 0.25]) dormer(body, place, u * w, 1, wall, cover);
      return true;
    }

    // Two and three storey houses: stone below, a jettied floor or two above.
    const h0 = random.range(3, 3.4);
    const tall = kind === 'town' ? (random() < 0.45 ? 2 : 1) : 1;
    const h1 = tall * random.range(2.75, 3.05);
    const jetty = random.range(0.35, 0.6);
    const rise = d * random.range(0.46, 0.66);
    const hip = kind === 'manor' || random() < 0.14;

    if (kind === 'manor') {
      put(0, 0, { y, width: w, depth: d, h: h0 + 0.3, ground: true, door: true, roof: 'none', wall: base });
      const top = put(0, 0, { y: y + h0 + 0.3, width: w + 0.3, depth: d + 0.3, h: h1, roof: 'hip', rise: d * 0.5, wall, cover });
      for (const side of [-1, 1]) {
        const [length, wide] = [random.range(6.5, 8.5), random.range(5.2, 6.2)];
        // Wings reach forward and hold a court between them.
        const at = place(side * (w / 2 - wide / 2 + 0.2), d / 2 + length / 2 - 0.6);
        const turnedBy = angle + (side * Math.PI) / 2;
        volume({ ...at, angle: turnedBy, y, width: length, depth: wide, h: h0, ground: true, roof: 'none', wall: base });
        volume({ ...at, angle: turnedBy, y: y + h0, width: length + 0.5, depth: wide + 0.4, h: 2.6, rise: wide * 0.55, wall, cover });
        stack(top, place, side * w * 0.3, -d * 0.2, top.y + top.h, top.y + top.h + d * 0.5 + 1.5, 1.25);
      }
      for (const u of [-0.17, 0, 0.17]) dormer(top, place, u * w, 1, wall, cover);
      if (random() < 0.5) {
        const p = place(-w / 2 - 0.6, -d / 2 + 0.6);
        const height = h0 + h1 + random.range(4, 7);
        kit.add(kit.cylinder, rubble, { ...p, y: y - 1, sx: 4.4, sy: height + 1, sz: 4.4, color: base, tile });
        kit.add(kit.cone, clay, { ...p, y: y + height, sx: 5.4, sy: 5, sz: 5.4, color: cover, tile });
      }
      return true;
    }

    put(0, 0, { y, width: w, depth: d, h: h0, ground: true, door: true, roof: 'none', wall: base });
    const top = put(0, jetty * 0.4, { y: y + h0, width: w + 0.35, depth: d + jetty, h: h1, storeys: tall, roof: hip ? 'hip' : 'gable', rise, wall, cover });
    stack(top, place, random.range(-0.36, 0.36) * w, -d * 0.16, top.y + h1 + rise * 0.3, top.y + h1 + rise + random.range(0.9, 1.7), 1.05);
    if (random() < 0.35) stack(top, place, (random() < 0.5 ? -1 : 1) * (w / 2 + 0.55), 0, y, top.y + h1 + rise + 0.8, 1.1);

    if (kind === 'ell') {
      const side = random() < 0.5 ? -1 : 1;
      const [length, wide] = [random.range(5, 7.5), Math.min(w * 0.6, random.range(5, 6.4))];
      const at = place(side * (w / 2 - wide / 2), -d / 2 - length / 2 + 0.4);
      const back = angle + Math.PI / 2;
      const single = random() < 0.45;
      volume({ ...at, angle: back, y, width: length + 0.8, depth: wide, h: h0, ground: true, roof: single ? 'gable' : 'none', rise: wide * 0.55, wall: base, cover });
      if (!single) volume({ ...at, angle: back, y: y + h0, width: length + 1, depth: wide + 0.3, h: Math.min(h1, 2.8), rise: wide * 0.55, wall, cover });
    }
    if (hip) return true;
    if (w > 7 && random() < 0.5) {
      // A gable over the front, its ridge at right angles to the main one.
      const wide = w * random.range(0.42, 0.56);
      const u = random.pick([-1, 0, 1]) * (w - wide) * 0.42;
      volume({ ...place(u, d / 4 + 0.35), angle: angle + Math.PI / 2, y: top.y, width: d / 2 + jetty + 0.9, depth: wide, h: h1 + 0.25, storeys: tall, rise: Math.min(rise * 0.85, wide * 0.62), wall, cover });
    } else {
      const count = w > 9 ? 3 : 2;
      for (let i = 0; i < count; i++) if (random() < 0.8) dormer(top, place, ((i + 0.5) / count - 0.5) * w * 0.86, 1, wall, cover);
    }
    return true;
  }

  return { house, records, relief, turned, palette: { terracotta, limewash, groundTone }, materials: { plain, rubble, clay }, fine, FINE };
}
