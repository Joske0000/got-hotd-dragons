// The basalt headland and the rock stack: thousands of six-sided columns, broken off at different heights.
import { createKit } from '../../../kings-landing/shared/kit.js';
import { createShapes, dice, hexGrid } from './shapes.js';

export function createModule(THREE, { layout, terrain, quality = 'medium' } = {}) {
  const kit = createKit(THREE, 'cinderhold-cliffs');
  const { hex } = createShapes(THREE, kit);
  const { mesa, stack } = layout;

  // Columns split across into drums, with chipped edges.
  const drums = kit.texture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d2cfd2';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1700; i++) {
      const v = Math.floor(150 + 105 * dice(i, 1));
      ctx.fillStyle = `rgba(${v},${v - 2},${v},0.35)`;
      ctx.fillRect(dice(i, 2) * w, dice(i, 3) * h, 2 + dice(i, 4) * 22, 2 + dice(i, 5) * 34);
    }
    for (let i = 0; i < 9; i++) {
      const y = ((i + dice(i, 6) * 0.6) / 9) * h;
      ctx.fillStyle = `rgba(30,26,30,${0.35 + 0.4 * dice(i, 7)})`;
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, y + 3, w, 2);
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(30,26,30,${0.2 + 0.4 * dice(i, 8)})`;
      ctx.fillRect(dice(i, 9) * w, dice(i, 10) * h, 2, 20 + dice(i, 11) * 90);
    }
  });
  const rock = kit.shade(kit.material({ color: 0xffffff, map: drums, normalMap: kit.normalMap(drums, 2) }), { metric: [9, 26], weather: 1 });

  const pitch = { low: 8, medium: 5.6, high: 4.6, extreme: 3.8 }[quality] ?? 5.6;
  const tones = ['#5d5860', '#4d4950', '#6a656c', '#57525a', '#48444b', '#716b70'];
  function column(x, z, top, foot, i, j, wide = 1) {
    if (top < foot + 0.5) return;
    const size = pitch * 1.19 * wide;
    kit.add(hex, rock, { x, y: foot, z, sx: size, sy: top - foot, sz: size, color: tones[Math.floor(dice(i, j, 3) * tones.length)], tile: 420 });
  }
  function edgeOf(x, z) {
    const fang = stack.radius - Math.hypot(x - stack.center[0], z - stack.center[1]);
    return fang > -70 ? [fang, stack.top] : [terrain.onMesa(x, z), mesa.top];
  }
  const xs = mesa.outline.map((p) => p[0]);
  const zs = mesa.outline.map((p) => p[1]);
  hexGrid(stack.center[0] - 110, Math.min(...zs) - 70, Math.max(...xs) + 70, Math.max(stack.center[1] + 110, Math.max(...zs) + 70), pitch, (x, z, i, j) => {
    const [edge, top] = edgeOf(x, z);
    if (edge < -62 || edge > 13) return;
    const inland = terrain.landward(x, z);
    if (inland > 0.45 && top === mesa.top) return;
    const ground = terrain.getHeight(x, z);
    const foot = Math.min(ground, 0) - 7;
    // Groups of columns broke off together, single ones a little higher or lower.
    const group = dice(Math.round(i / 3), Math.round(j / 3), 1);
    if (edge > -19) {
      const fall = Math.min(1, Math.max(0, (3 - edge) / 21));
      const h = top + 0.4 - (top - Math.max(0, ground * 0.3)) * Math.min(1, fall ** 1.35 * (0.75 + group * 0.65)) - dice(i, j) * (2 + 9 * fall);
      // Where the natural rock is higher it hides them.
      if (edge > 2 || h > ground + 0.5) column(x, z, edge > 2 ? top + 0.35 - dice(i, j) * 0.3 : h, foot, i, j);
    } else {
      // Stumps at the foot, out into the surf.
      const chance = 0.75 * (1 - (-19 - edge) / 43) * (group > 0.35 ? 1 : 0.15);
      if (dice(i, j, 2) > chance || ground > 5) return;
      column(x, z, Math.max(ground, 0) + (dice(i, j) ** 2) * 13 * (1 - (-19 - edge) / 55), foot, i, j);
    }
  });
  return kit.finish();
}
