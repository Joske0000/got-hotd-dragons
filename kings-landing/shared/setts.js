// Paving of the streets and the quay: uneven setts with worn, domed tops and dirt in the joints. One picture covers
// about 12 m; returns the maps for a material.
import { createRandom } from './kit.js';

export function setts(kit) {
  const map = kit.painted('setts', () => kit.texture(1024, 1024, (ctx, w, h) => {
    const r = createRandom(11);
    ctx.fillStyle = '#857a69';
    ctx.fillRect(0, 0, w, h);
    const rows = 30;
    const size = h / rows;
    for (let row = 0; row < rows; row++) {
      const from = r() * w;
      for (let x = 0; x < w - 1; ) {
        let wide = r.range(0.75, 1.5) * size;
        if (w - x - wide < size * 0.7) wide = w - x;
        const v = Math.floor(r.range(168, 240));
        const warm = r.range(4, 22);
        const corner = () => r.range(0.6, 2.8);
        const inset = [corner(), corner(), corner(), corner()];
        const [turn, radius] = [r.range(-0.05, 0.05), r.range(6, 13)];
        for (const left of [from + x, from + x - w]) {
          ctx.save();
          ctx.translate(left + wide / 2, (row + 0.5) * size);
          ctx.rotate(turn);
          for (const [shrink, dark] of [[0, 46], [2, 24], [4.5, 9], [8, 0]]) {
            ctx.fillStyle = `rgb(${v - dark},${v - dark - warm * 0.5},${v - dark - warm})`;
            ctx.beginPath();
            ctx.roundRect(-wide / 2 + inset[0] + shrink, -size / 2 + inset[1] + shrink, wide - inset[0] - inset[2] - shrink * 2, size - inset[1] - inset[3] - shrink * 2, Math.max(2, radius - shrink * 0.5));
            ctx.fill();
          }
          ctx.restore();
        }
        x += wide;
      }
    }
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = r() < 0.6 ? `rgba(60,48,36,${r.range(0.04, 0.24)})` : `rgba(255,248,232,${r.range(0.03, 0.16)})`;
      ctx.fillRect(r() * w, r() * h, r.range(1, 5), r.range(1, 4));
    }
  }));
  return { map, normalMap: kit.normalMap(map, 2.6) };
}
