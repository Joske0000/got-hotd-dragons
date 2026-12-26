// Everything on, in and up the Wall: the tunnel with its gates, the stair that climbs the ice in long flights, the
// winch with its iron cage, cells hacked into the ice, and the huts, fires and engines on top.
import { createStage } from '../../builder/stage.js';
import { dice } from '../../builder/maths.js';
import { HALF } from '../../wall.js';
import { onRuin } from '../../../kings-landing/shared/ruin.js';
import { CLOTHS, LIVERY, beam, lodge, stageOf, trebuchet } from './parts.js';

const LEAN = 14 / 213;

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 47 } = {}) {
  const { z: Z, top: TOP, foot: Y } = layout.wall;
  const stage = createStage(THREE, stageOf(layout.palette, 'castleblack-ascent', terrain, quality, seed));
  const { kit, mat, shapes, add, near, people, passages } = stage;
  /** Where the ice begins at a height, on the southern side. */
  const face = (y) => Z + HALF + (TOP - y) * LEAN;

  // ---------- The tunnel ----------
  const [R, HIGH] = [5.6, 13.5];
  const DEEP = face(Y) - Z + 3;
  {
    // Ice all round, worn smooth by a thousand years of wagons.
    const ring = 22;
    const long = 40;
    const at = [];
    const index = [];
    for (let i = 0; i <= long; i++) {
      for (let k = 0; k <= ring; k++) {
        const t = k / ring;
        // Up one side, over the head and down the other.
        const straight = HIGH - R;
        const whole = straight * 2 + Math.PI * R;
        const s = t * whole;
        let [x, y] = [-R, s];
        if (s > straight && s < whole - straight) {
          const a = (s - straight) / R;
          [x, y] = [-Math.cos(a) * R, straight + Math.sin(a) * R];
        } else if (s >= whole - straight) [x, y] = [R, whole - s];
        const rough = 1 + 0.05 * Math.sin(i * 1.7 + k * 2.3) + 0.04 * Math.sin(i * 0.6 - k * 1.1);
        at.push(x * rough * 1.02, Y + Math.max(-1, y * (0.98 + 0.03 * Math.sin(i * 1.1 + k))) - (k % ring ? 0 : 1), Z + (i / long - 0.5) * 2 * (DEEP - 1.5));
        if (i < long && k < ring) {
          const n = i * (ring + 1) + k;
          index.push(n, n + 1, n + ring + 1, n + 1, n + ring + 2, n + ring + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setIndex(index);
    const flat = geometry.toNonIndexed();
    flat.computeVertexNormals();
    const ice = kit.shade(kit.material({ color: '#54788c', roughness: 0.3, emissive: '#071520', side: THREE.DoubleSide }), { weather: 0.6 });
    const tube = kit.mesh(flat, ice);
    tube.castShadow = false;
    onRuin(THREE, kit, (inside) => inside(0, Z + DEEP + 2) && (tube.visible = false));
  }
  passages.push({ x: 0, z: Z, a: 0, w: 4.8, d: DEEP + 6.5, floor: Y, ceiling: Y + 12 });
  for (const s of [-1, 1]) {
    // A frame of black stone and oak at each mouth.
    const z = Z + s * (DEEP + 0.2);
    add(shapes.arch(0.305, 0.42, 0.78), mat.dark, 0, Y - 1, z, 17, 17.6, 4.4);
    add(kit.box, mat.trim, 0, Y + 16.6, z, 18, 0.7, 5);
    for (const u of [-1, 1]) {
      add(kit.box, mat.stone, u * 7.4, Y - 2, z + s * 1.4, 3.4, 15, 3.6);
      add(kit.box, mat.dark, u * 7.4, Y + 13, z + s * 1.4, 3.8, 0.8, 4);
      add(kit.box, mat.timber, u * 5.05, Y, z + s * 4.6, 0.4, 9.6, 5);
      for (const h of [1.4, 5, 8.4]) add(kit.box, mat.metal, u * 5.05, Y + h, z + s * 4.6, 0.55, 0.36, 5);
      stage.brazier(u * 10.4, z + s * 5, 1.4, Y);
      stage.torch(u * 7.4, Y + 5, z + s * 3.2, s > 0 ? 0 : Math.PI, 1.2);
      people.standing.push({ x: u * 6.4, z: z + s * 6.5, yaw: s > 0 ? 0 : Math.PI, guard: true, y: Y });
    }
    // The portcullis is up.
    for (let u = -4.6; u <= 4.6; u += 0.92) add(kit.box, mat.metal, u, Y + 9.6, z, 0.24, 4, 0.24);
    for (const h of [10.4, 11.8]) add(kit.box, mat.metal, 0, Y + h, z, 9.6, 0.24, 0.3);
  }
  // Inside there are two more gates of iron bars, folded back, and fires in niches.
  for (const v of [-9, 9]) {
    for (const u of [-1, 1]) {
      add(kit.box, mat.timber, u * 5.2, Y - 0.5, Z + v, 0.7, 9.6, 0.8);
      for (let k = 0; k < 8; k++) add(kit.box, mat.metal, u * 5.05, Y, Z + v + 0.9 + k * 0.5, 0.12, 7.6, 0.12);
      for (const h of [0.6, 3.8, 7.2]) add(kit.box, mat.metal, u * 5.05, Y + h, Z + v + 2.6, 0.16, 0.2, 4.2);
    }
    add(kit.box, mat.timber, 0, Y + 9.1, Z + v, 10.8, 0.8, 0.8);
  }
  for (const v of [-16, -4, 4, 16]) for (const u of [-1, 1]) stage.torch(u * 5.4, Y + 4, Z + v, (-u * Math.PI) / 2, 0.9);

  // ---------- The stair ----------
  {
    const FLIGHTS = 12;
    const [west, east] = [-104, -72];
    const rise = (TOP - Y) / FLIGHTS;
    const wide = 2.6;
    const lie = (y) => face(y) + 2.9; // its middle: the ice is rough
    for (let f = 0; f < FLIGHTS; f++) {
      const [from, to] = f % 2 ? [west, east] : [east, west];
      const [y0, y1] = [Y + f * rise, Y + (f + 1) * rise];
      const [z0, z1] = [lie(y0), lie(y1)];
      const steps = Math.round(rise / 0.42);
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        add(kit.box, mat.wood, from + (to - from) * t, y0 + rise * ((k + 1) / steps) - 0.13, z0 + (z1 - z0) * t, Math.abs(to - from) / steps + 0.12, 0.13, wide);
      }
      for (const s of [-1, 1]) {
        const v = s * (wide / 2 + 0.05);
        beam(stage, [from, y0 - 0.35, z0 + v], [to, y1 - 0.35, z1 + v], 0.22, mat.timber, 0.5);
        beam(stage, [from, y0 + 1.1, z0 + v], [to, y1 + 1.1, z1 + v], 0.14);
        for (let k = 0; k <= 9; k++) {
          const t = k / 9;
          add(kit.box, mat.timber, from + (to - from) * t, y0 + rise * t - 0.4, z0 + (z1 - z0) * t + v, 0.15, 1.6, 0.15);
        }
      }
      // Beams driven into the ice, with a strut below each.
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        const [x, y, z] = [from + (to - from) * t, y0 + rise * t - 0.6, z0 + (z1 - z0) * t];
        beam(stage, [x, y, z + wide / 2 + 0.3], [x, y, z - 5], 0.34);
        beam(stage, [x, y - 3.4, z - 3.4 + 0.2], [x, y, z + wide / 2], 0.24);
      }
      // A landing where it turns.
      const [lx, lz] = [to + Math.sign(to - from) * 1.9, z1];
      add(kit.box, mat.wood, lx, y1 - 0.2, lz, 4.2, 0.2, wide + 1.4);
      for (const h of [0.55, 1.1]) {
        add(kit.box, mat.timber, lx, y1 + h, lz + wide / 2 + 0.6, 4.2, 0.12, 0.12);
        add(kit.box, mat.timber, lx + Math.sign(to - from) * 2, y1 + h, lz, 0.12, 0.12, wide + 1.2);
      }
      for (const u of [-1.9, 1.9]) {
        add(kit.box, mat.timber, lx + u, y1 - 0.6, lz + wide / 2 + 0.6, 0.2, 1.9, 0.2);
        beam(stage, [lx + u, y1 - 4.6, lz - 3], [lx + u, y1 - 0.3, lz + wide / 2 + 0.4], 0.28);
      }
      if (f % 3 === 2 && f < FLIGHTS - 1) {
        // Shelter from the wind, with a fire.
        kit.gable(mat.roof, { x: lx, y: y1 + 2.7, z: lz, w: 4.8, d: 4.8, rise: 1.3, thick: 0.2 });
        for (const u of [-1.9, 1.9]) add(kit.box, mat.timber, lx + u, y1, lz + wide / 2 + 0.6, 0.2, 2.8, 0.2);
        stage.flames.push([lx, y1 + 0.7, lz - 0.8, 0.3]);
        add(shapes.column(8, 1.25), mat.metal, lx, y1, lz - 0.8, 0.8, 0.7, 0.8);
      }
    }
  }

  // ---------- The winch and its cage ----------
  const X = 34;
  const [low, high] = [[Y + 2.2, face(Y) + 4.6], [TOP + 0.6, face(TOP) + 4.6]];
  for (const s of [-1, 1]) {
    beam(stage, [X + s * 2.5, Y - 1, low[1] - 2.2], [X + s * 2.5, TOP + 1, high[1] - 2.2], 0.55);
    beam(stage, [X + s * 3.6, Y - 1, low[1] - 0.6], [X + s * 3.6, Y + 15, low[1] - 1.6], 0.5);
  }
  for (let y = Y + 5; y < TOP; y += 6) {
    const z = face(y) + 2.4;
    beam(stage, [X - 3, y, z], [X + 3, y, z], 0.32);
    for (const s of [-1, 1]) beam(stage, [X + s * 2.5, y, z], [X + s * 2.5, y - 1.4, z - 4.6], 0.3);
    if (Math.round((y - Y) / 6) % 2) beam(stage, [X - 2.5, y, z - 0.1], [X + 2.5, y + 6, z - 0.5], 0.18);
  }
  // A platform to get in, a roof over it and the great drum with its beam on top.
  add(kit.box, mat.wood, X, Y + 1.5, low[1] + 3.2, 8, 0.3, 3.6);
  for (const u of [-3.8, 3.8]) for (const v of [1.6, 4.8]) add(kit.box, mat.timber, X + u, Y - 1, low[1] + v, 0.36, 7.4, 0.36);
  for (let k = 0; k < 5; k++) add(kit.box, mat.wood, X, Y + 1.5 - (k + 1) * 0.3, low[1] + 5.2 + k * 0.42, 3, 0.16, 0.5);
  kit.gable(mat.roof, { x: X, y: Y + 6.3, z: low[1] + 3.2, w: 9, d: 5, rise: 1.8, thick: 0.25 });
  lodge(stage, X, Z - 0.4, 0, 9.4, 6, 4.6, { y: TOP, foot: 0.6, rise: 3.2, chimneys: 0, door: false });
  for (const s of [-1, 1]) {
    beam(stage, [X + s * 1.9, TOP + 5.4, Z - 2], [X + s * 1.9, TOP + 8.4, high[1] + 1], 0.55);
    beam(stage, [X + s * 1.9, TOP + 0.4, high[1] - 4.4], [X + s * 1.9, TOP + 7.9, high[1]], 0.4);
  }
  beam(stage, [X - 2.6, TOP + 8.4, high[1]], [X + 2.6, TOP + 8.4, high[1]], 0.5);
  add(shapes.column(0), mat.timber, X - 0.35, TOP + 8, high[1], 1.6, 0.7, 1.6, { rz: -Math.PI / 2 });

  const cage = new THREE.Group();
  {
    const put = (material, x, y, z, w, h, d) => {
      const m = kit.mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), material, x, y, z, cage);
      m.userData.soft = true;
    };
    const iron = kit.material({ color: '#2c2c2e', metalness: 0.6, roughness: 0.55 });
    const plank = kit.material({ color: '#4a3d31', roughness: 0.9 });
    put(plank, 0, 0, 0, 4.2, 0.2, 3.2);
    for (const y of [0.2, 1.2, 3]) {
      for (const z of [-1.55, 1.55]) put(iron, 0, y, z, 4.2, 0.12, 0.1);
      for (const x of [-2.05, 2.05]) put(iron, x, y, 0, 0.1, 0.12, 3.1);
    }
    const bars = [];
    for (let k = 0; k <= 10; k++) for (const z of [-1.55, 1.55]) bars.push([-2.05 + k * 0.41, z]);
    for (let k = 1; k < 8; k++) for (const x of [-2.05, 2.05]) bars.push([x, -1.55 + k * 0.39]);
    const grille = new THREE.InstancedMesh(kit.own(new THREE.BoxGeometry(0.06, 2.9, 0.06).translate(0, 1.6, 0)), iron, bars.length);
    bars.forEach(([x, z], i) => grille.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)));
    grille.userData.soft = true;
    cage.add(grille);
    put(iron, 0, 3.05, 0, 0.16, 1.6, 0.16);
    // Two who ride up.
    for (const [x, tone] of [[-0.8, '#17181a'], [0.7, '#1e1d1c']]) {
      const cloak = kit.mesh(new THREE.ConeGeometry(0.42, 1.6, 9).translate(0, 0.8, 0), kit.material({ color: tone, roughness: 1 }), x, 0.2, 0.2, cage);
      const head = kit.mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.material({ color: '#b98f74' }), x, 1.75, 0.2, cage);
      cloak.userData.soft = head.userData.soft = true;
    }
    kit.group.add(cage);
  }
  const rope = kit.mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6).translate(0, -0.5, 0), kit.material({ color: '#5d5142' }), X, TOP + 8.4, high[1]);
  rope.userData.soft = true;
  rope.castShadow = false;
  const [UP, REST] = [46, 9];
  function ride(time) {
    const t = time % (2 * (UP + REST));
    const share = t < UP ? t / UP : t < UP + REST ? 1 : t < 2 * UP + REST ? 1 - (t - UP - REST) / UP : 0;
    // It starts and stops gently.
    const s = share * share * (3 - 2 * share);
    cage.position.set(X, low[0] + (high[0] - low[0]) * s, low[1] + (high[1] - low[1]) * s);
    cage.rotation.z = 0.012 * Math.sin(time * 1.7) * Math.sin(Math.PI * s);
    const [dy, dz] = [TOP + 8.4 - cage.position.y - 4.6, cage.position.z - high[1]];
    rope.scale.y = Math.hypot(dy, dz);
    rope.rotation.x = -Math.atan2(dz, dy);
  }
  ride(0);
  onRuin(THREE, kit, (inside) => inside(X, Z + 24) && (cage.visible = rope.visible = false));

  // ---------- Cells and stores in the ice ----------
  for (let k = 0; k < 6; k++) {
    const x = 92 + k * 7.5;
    const z = face(Y) + 1.4;
    add(kit.box, mat.timber, x, Y - 0.5, z, 2.6, 4, 1.8);
    add(kit.box, mat.metal, x, Y, z + 0.9, 1.7, 3, 0.16);
    add(kit.box, mat.dark, x, Y + 2, z + 1, 0.6, 0.5, 0.12);
  }

  // ---------- On top ----------
  const G = TOP;
  lodge(stage, -14, Z - 1, 0, 11, 6, 4.2, { y: G, foot: 0.6, rise: 3, lit: 0.8 }); // the warming hut
  lodge(stage, 118, Z - 0.6, 0, 8, 5.4, 3.8, { y: G, foot: 0.5, rise: 2.6, lit: 0.8 });
  // A wooden deck joins the end of the stair to the walkway.
  add(kit.box, mat.wood, -88, G - 0.05, Z + 8.4, 38, 0.25, 6.4);
  for (let k = 0; k <= 10; k++) beam(stage, [-106 + k * 3.6, G - 5, face(G - 5) + 0.4], [-106 + k * 3.6, G, Z + 11.4], 0.3);
  for (const h of [0.6, 1.2]) add(kit.box, mat.timber, -88, G + h, Z + 11.5, 38, 0.13, 0.13);
  for (let k = 0; k <= 12; k++) add(kit.box, mat.timber, -107 + k * 3.16, G, Z + 11.5, 0.18, 1.3, 0.18);
  for (const x of [-52, 66, 150]) trebuchet(stage, x, G, Z - 0.5, x > 100 ? Math.PI / 2 : -Math.PI / 2, 1.05);
  // Boards against arrows on the northern edge, and gaps between them.
  for (let x = -150; x < 190; x += 7.2) {
    if (dice(x, 3) < 0.3) continue;
    add(kit.box, mat.wood, x, G + 0.8, Z - HALF + 0.9, 4.4, 2, 0.2, { rx: -0.08 });
    for (const s of [-1.8, 1.8]) beam(stage, [x + s, G, Z - HALF + 2.3], [x + s, G + 2.6, Z - HALF + 0.9], 0.16);
  }
  for (const x of [-140, -74, -36, 8, 52, 92, 136, 178]) stage.brazier(x, Z + (dice(x, 1) - 0.5) * 5, 1.15, G);
  for (const x of [-44, -28, 4, 18, 58, 86, 104, 142]) {
    near.add(x, G, Z + 3, (put, r) => {
      for (let i = 0; i < 6; i++) {
        const [px, pz] = [x + (i % 3) * 0.95, Z + 2.8 + Math.floor(i / 3) * 0.95];
        const c = r.pick(['#5f4d3c', '#6d5844', '#544536']);
        put('tun', { x: px, y: G, z: pz, sx: 0.72, sy: 1.02, sz: 0.72, color: c });
        for (const h of [0.14, 0.76]) put('tun', { x: px, y: G + h, z: pz, sx: 0.77, sy: 0.07, sz: 0.77, color: '#2f2d2b' });
      }
      // Stones to be thrown and sheaves of arrows.
      for (let i = 0; i < 12; i++) put('stone', { x: x + 4 + r.range(-1, 1), y: G - 0.1 + Math.floor(i / 7) * 0.4, z: Z + 3.2 + r.range(-0.9, 0.9), sx: 0.6, sy: 0.55, sz: 0.6, ry: i });
      for (let i = 0; i < 9; i++) put('bar', { x: x - 2 + i * 0.09, y: G, z: Z - 4.4, sx: 0.03, sy: 1.1, sz: 0.03 });
    });
  }
  for (let k = 0; k < 26; k++) {
    const x = -160 + k * 14 + 6 * dice(k, 4);
    if (Math.abs(x + 14) < 8 || Math.abs(x - X) < 7 || Math.abs(x - 118) < 6) continue;
    people.standing.push({ x, z: Z - 3.6 + 1.2 * dice(k, 6), y: G, yaw: Math.PI + (dice(k, 5) - 0.5), guard: k % 3 === 0 });
  }

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, update: (dt, camera, time) => ride(time) });
}
