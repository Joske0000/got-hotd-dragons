// The shipyard: three hulls on the stocks, each further on than the last, a flooded dock with a ship that is being
// mended, sheds, saw pits, stacks of oak and kettles of pitch.
import { between } from '../../../kings-landing/shared/near.js';
import { createFleet } from '../../builder/boats.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { crane } from '../../builder/port.js';
import { skeleton } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 41 } = {}) {
  const { palette: P, shipyard } = layout;
  const stage = createStage(THREE, {
    id: 'driftmark-shipyard', terrain, quality, seed, course: 0.7, moss: 1.4,
    colours: { stone: P.grey, dark: P.grey_dark, trim: '#cfc7b5', paving: '#8c8374', roof: '#c4ab84', timber: '#86694c', wood: '#a88659', banner: P.banner },
  });
  const { kit, mat, add, beside, people, near, random } = stage;
  const height = terrain.getHeight;
  const Y = 3.6;
  const fresh = kit.planks({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }, { size: 5, weather: 0, local: true });
  const beam = (a, b, thick, material = mat.timber) => kit.add(kit.box, material, between(a, b, thick));

  // ---------- Slipways ----------
  const DROP = 0.05; // the stocks slope to the water
  shipyard.slips.forEach(({ at: [x, z], stage: done }, i) => {
    for (const s of [-1, 1]) {
      beam([x - 24, Y + 1.1, z + s * 1.5], [x + 92, Y - 7.2, z + s * 1.5], 0.8);
      for (let k = 0; k < 9; k++) add(kit.cylinder, mat.timber, x + 58 + k * 4, -9, z + s * 1.5, 0.5, 10.4 - k * 0.28, 0.5);
    }
    for (let k = -11; k <= 15; k++) add(kit.box, mat.wood, x + k * 2.2, Math.max(Y - 0.2, height(x + k * 2.2, z)), z, 0.5, 0.6, 5.4);
    const hull = kit.mesh(skeleton(THREE, kit, done), fresh, x, Y + 1.5, z);
    hull.rotation.z = -DROP;
    // Shores that hold the hull upright, and scaffolds round it.
    for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) {
      const px = x + k * 2.9;
      const wide = 3.6 * (1 - Math.abs(k / 6.2) ** 2.7);
      beam([px, Y - 0.2, z + s * (wide + 3.4)], [px, Y + 4 - k * 0.14, z + s * (wide + 0.2)], 0.24);
      if (k % 2 === 0) {
        for (const o of [4.4, 6.6]) add(kit.cylinder, mat.wood, px, Y - 0.3, z + s * o, 0.2, 7, 0.2);
        if (k < 4) for (const h of [2.6, 5]) add(kit.box, mat.wood, px + 2.9, Y + h, z + s * 5.5, 5.9, 0.14, 2.3);
        people.standing.push({ x: px + 1.4, z: z + s * 5.4, y: Y + (k % 4 ? 2.75 : 5.15), yaw: s > 0 ? Math.PI : 0 });
      }
    }
    if (i !== 1) crane(stage, x + 12, z + (i ? 11 : -11), i ? Math.PI : 0, Y, 1);
  });

  // ---------- The flooded dock ----------
  const fleet = createFleet(THREE, kit, { livery: layout.fleet, ground: height, random, swell: 0.15 });
  {
    const { at: [x, z], size: [w, d] } = shipyard.dock;
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(kit.box, mat[k % 2 ? 'stone' : 'dark'], x - 9, -8, z + s * (d / 2 + 0.6 + k * 0.9), w - 10, 8 + Y - 2.7 + k * 0.95, 1.1);
    for (let k = 0; k < 4; k++) add(kit.box, mat[k % 2 ? 'stone' : 'dark'], x - w / 2 - 17 - k * 0.9, -8, z, 1.1, 8 + Y - 2.7 + k * 0.95, d + 6);
    fleet.float('galley', x - 12, z, 0, { scale: 1.25, tight: 0.3 });
    for (const s of [-1, 1]) {
      // The gates stand open against the walls.
      add(kit.box, mat.timber, x + w / 2 - 19, -6, z + s * (d / 2 + 0.2), 11, 8.6, 0.7, { ry: s * 0.12 });
      for (const h of [-1, 1.6]) add(kit.box, mat.metal, x + w / 2 - 19, h, z + s * (d / 2 + 0.2), 11.1, 0.3, 0.86, { ry: s * 0.12 });
      for (let k = 0; k < 6; k++) {
        const px = x - 34 + k * 9;
        beam([px, Y - 0.6, z + s * (d / 2 + 0.6)], [px, 2.6, z + s * 4.6], 0.3, mat.wood);
        if (k % 2) people.standing.push({ x: px + 3, z: z + s * (d / 2 + 5), y: Y, yaw: s > 0 ? Math.PI : 0 });
      }
    }
    crane(stage, x - 20, z + d / 2 + 6, Math.PI, Y, 1.15);
    for (const s of [-1, 1]) add(stage.shapes.cloth(), mat.banner, x + w / 2 - 12, Y + 9, z + s * (d / 2 + 6), 2, 6, 1, { ry: 1.571 });
    for (const s of [-1, 1]) add(kit.cylinder, mat.timber, x + w / 2 - 12, Y - 0.4, z + s * (d / 2 + 6), 0.3, 9.8, 0.3);
  }
  for (const [x, z] of [[700, 700], [712, 742], [690, 882], [740, 800]]) fleet.float('boat', x, z, dice(x) * 6, { scale: 1.2 });
  fleet.float('cog', 770, 660, 1.2, { scale: 1.1 });
  const afloat = fleet.finish();

  // ---------- Sheds: roofs on posts over long work, and closed lofts for ropes and sails ----------
  const shed = (x, z, a, w, d) => {
    const y = Math.max(Y, height(x, z));
    for (let k = 0; k <= Math.round(w / 5); k++) for (const v of [-1, 1]) {
      const [px, pz] = beside(x, z, a, -w / 2 + (k * w) / Math.round(w / 5), (v * d) / 2);
      add(kit.box, mat.timber, px, y - 1, pz, 0.45, 6.2, 0.45, { ry: a });
    }
    kit.gable(mat.roof, { x, y: y + 5, z, w: w + 2, d: d + 2.4, rise: d * 0.42, ry: a, thick: 0.3 });
    near.add(x, y, z, (put, r) => {
      for (let k = 0; k < 14; k++) {
        const [px, pz] = beside(x, z, a, r.range(-w * 0.42, w * 0.42), r.range(-d * 0.3, d * 0.3));
        put('box', { x: px, y, z: pz, sx: r.range(3, 6), sy: r.range(0.25, 0.6), sz: r.range(0.3, 0.7), ry: a + r.range(-0.12, 0.12), color: r.pick(['#c79f68', '#b58a55', '#d3b17e']) });
      }
      for (let k = 0; k < 60; k++) {
        const [px, pz] = beside(x, z, a, r.range(-w / 2, w / 2), r.range(-d / 2 - 1, d / 2 + 1));
        put('box', { x: px, y: y + 0.02, z: pz, sx: r.range(0.1, 0.3), sy: 0.03, sz: 0.08, ry: r() * 6, color: '#dcc190' });
      }
    });
    for (let k = 0; k < 3; k++) people.standing.push({ x: beside(x, z, a, k * 6 - 6, 1.5)[0], z: beside(x, z, a, k * 6 - 6, 1.5)[1], y, yaw: a + k * 2 });
  };
  shed(436, 712, Math.PI / 2, 26, 12);
  shed(436, 762, Math.PI / 2, 30, 12);
  shed(436, 812, Math.PI / 2, 26, 12);
  stage.hall(398, 718, Math.PI / 2, 40, 11, 7, { y: Y, rise: 7, bays: 7, chimneys: 1 });
  stage.hall(398, 852, Math.PI / 2, 52, 9, 5, { y: Y, rise: 6, bays: 9, chimneys: 0 });

  // Stacks of trunks and planks, and pitch kettles that smoke.
  for (const [x, z, a] of [[462, 690, 0.1], [474, 872, 0.2], [498, 876, 0.1], [424, 884, 0.05], [540, 694, 0]]) {
    for (let row = 0; row < 4; row++) for (let k = 0; k < 6 - row; k++) {
      const [px, pz] = beside(x, z, a, 0, (k - (5 - row) / 2) * 1.15);
      add(kit.cylinder, mat.wood, beside(px, pz, a, -6, 0)[0], Y + 0.5 + row * 0.98, beside(px, pz, a, -6, 0)[1], 1.1, 12, 1.1, { rz: -Math.PI / 2, ry: 0 });
    }
  }
  for (const [x, z] of [[486, 738], [486, 778], [540, 868]]) {
    stage.brazier(x, z, 1.3, Y);
    add(stage.shapes.column(0, 1.2), mat.metal, x, Y + 2.3, z, 1.7, 1.3, 1.7);
    stage.smoke(x, Y + 3.8, z, { shade: 0.28, count: 7, size: [1, 10] });
    stage.barrels(x + 2.6, z + 1, 6);
  }
  people.routes.push([[410, 690], [462, 700], [470, 736], [470, 800], [450, 838], [420, 846]], [[470, 736], [486, 776], [496, 816]]);
  for (const [x, z, ry] of [[416, 744, 0], [450, 846, 1.2], [470, 712, 2]]) people.carts.push({ x, z, ry });

  return stage.finish({ perRoute: 14, update: (dt, camera, time) => afloat.update(time, camera) });
}
