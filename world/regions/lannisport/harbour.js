// The harbour of Lannisport: quay and piers, two moles with towers, the great light, and the red fleet of the lions.
import { dice } from '../../builder/maths.js';
import { createPort } from '../../builder/port.js';
import { createStage } from '../../builder/stage.js';
import { ravens } from '../oldtown/parts.js';
import { gridOf } from '../whiteharbor/parts.js';
import { CLOTHS, lion, LIVERY, rampant } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 251 } = {}) {
  const { palette: P, harbour } = layout;
  const stage = createStage(THREE, {
    id: 'lannisport-harbour', terrain, quality, seed, course: 0.9, moss: 0.5,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#ab936e', roof: P.roof, timber: P.timber, wood: '#8a6a45', banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, random, add, beside, tower } = stage;
  const { sea, place } = gridOf(layout);
  const plaster = ['#ecc98c', '#f3dcae', '#dfa572', '#f6e6c6'].map((color) => kit.clay({ color }, { weather: 0.5 }));
  const caps = ['#cf8a5c', '#c27a50', '#d89a6a', '#b9714c'].map((color) => kit.roofing({ color, side: THREE.DoubleSide }, { size: 5 }));
  const gold = kit.material({ color: P.gold, metalness: 0.75, roughness: 0.3 });
  const gilt = kit.material({ color: 0xffffff, vertexColors: true, metalness: 0.7, roughness: 0.35 });
  const marble = kit.clay({ color: P.marble, roughness: 0.5 }, { size: 10, weather: 0.4 });
  const emblem = rampant(THREE, kit);
  const sitting = lion(THREE, kit);
  const { fleet, far } = createPort(THREE, stage, { ...harbour, plaster, caps, livery: layout.fleet });

  harbour.moles.forEach(({ line, light }, i) => {
    stage.curtain(line, { base: 3.6, high: 5, thick: 3, foot: 4, closed: false, guard: 40, gaps: [{ at: line.at(-1), r: 13 }, { at: line[0], r: 6 }] });
    let left = 50;
    line.slice(1).forEach((q, k) => {
      const p = line[k];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < long; left += 62) {
        const [x, z] = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long];
        if (Math.hypot(x - line.at(-1)[0], z - line.at(-1)[1]) < 30) continue;
        add(shapes.column(0), mat.dark, x, -16, z, 15, 19.8, 15);
        tower(x, z, 4.6, 3.6, 13 + 3 * dice(k, i), { top: 'both', foot: 3, pitch: 1.4, batter: 1.15 });
      }
      left -= long;
    });
    // At each end a lion of gold looks out to sea.
    const [ex, ez] = line.at(-1);
    const [lx, lz] = beside(ex, ez, sea, i ? -9 : 9, 7);
    add(shapes.column(8), mat.dark, lx, -14, lz, 13, 18.6, 13);
    add(shapes.column(8), mat.trim, lx, 4.6, lz, 9, 5, 9);
    add(sitting, gilt, lx, 9.6, lz, 4.6, 4.6, 4.6, { ry: sea, color: P.gold });
    stage.banner(...[beside(ex, ez, sea, 0, 5.4)[0], light * 0.72, beside(ex, ez, sea, 0, 5.4)[1]], sea, 3.6, 12);
    add(emblem, gilt, ...[beside(ex, ez, sea, 0, 6)[0], light * 0.72 - 5, beside(ex, ez, sea, 0, 6)[1]], 3.4, 3.4, 1.2, { ry: sea });
  });
  // Before the harbour gate two columns carry a lion and a crown of gold.
  for (const s of [-1, 1]) {
    const [x, z] = place(60 + s * 16, 30);
    add(shapes.column(8), mat.dark, x, 2, z, 5, 2.4, 5);
    add(shapes.column(0, 0.86), marble, x, 4.4, z, 2.6, 17, 2.6);
    add(shapes.column(8, 1.4), mat.trim, x, 21.2, z, 3, 1.6, 3);
    if (s < 0) add(sitting, gilt, x, 22.8, z, 2, 2, 2, { ry: sea, color: P.gold });
    else {
      add(shapes.hoop(8), gold, x, 22.8, z, 3, 1.4, 3);
      for (let k = 0; k < 8; k++) add(kit.cone, gold, x + Math.sin(k * 0.785) * 1.35, 24, z + Math.cos(k * 0.785) * 1.35, 0.7, 1.8, 0.7);
    }
  }

  // Ships at anchor, war galleys in rows to the north, traders to the south.
  for (let row = 0; row < 4; row++) for (let k = 0; k < 8; k++) {
    const [u, n] = [-230 + k * 66 + 20 * (row % 2) + 10 * dice(k, row), -134 - row * 56 - 10 * dice(row, k)];
    const [x, z] = place(u, n);
    if (dice(k, row, 5) < 0.28 || !far(x, z, 26)) continue;
    fleet.float(u < -10 ? 'galley' : 'cog', x, z, sea + (u < -10 ? 0.05 : 1.1 + 0.3 * dice(k, row, 3)), { scale: 1 + 0.2 * dice(k, row, 4), deep: -6 });
  }
  for (const [type, u, n, yaw] of [['galley', -80, -500, 0.2], ['galley', -30, -540, 0.2], ['galley', 20, -580, 0.2], ['cog', 170, -520, 0.7], ['cog', 260, -560, 0.6], ['cog', -260, -480, 0.8], ['cog_sailing', 60, -900, 1.9], ['galley_sailing', 200, -760, -1.2], ['cog_sailing', -240, -820, -0.9], ['galley_sailing', -60, -1010, 1.6]]) {
    fleet.float(type, ...place(u, n), sea + yaw, { deep: -6 });
  }
  for (let i = 0; i < 900 && (fleet.lists.boat?.length ?? 0) < 90; i++) {
    const [x, z] = place(random.range(-300, 330), random.range(-340, -30));
    if (far(x, z, 9)) fleet.float('boat', x, z, random() * 6.283, { scale: random.range(0.9, 1.3), deep: -2 });
  }
  const afloat = fleet.finish();
  const gulls = [ravens(THREE, kit, [place(60, -80)[0], 32, place(60, -80)[1]], 60, 150, '#efeeea'), ravens(THREE, kit, [place(110, -380)[0], 44, place(110, -380)[1]], 40, 60, '#efeeea')];
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, awnings: layout.town.awnings, perRoute: 26,
    update(dt, camera, time) {
      afloat.update(time, camera);
      for (const fly of gulls) fly(time);
    },
  });
}
