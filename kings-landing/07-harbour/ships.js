// Ship geometry. Every type comes in a far version and a detailed near version with the same outline.
// x points to the bow, y = 0 is the waterline, z is the beam. Colours are vertex colours.
// `livery`: stripes and wood of the warships, stripes and wood of the merchantmen.
export function createShips(THREE, kit, { war = '#8c2a22', oak = '#6a4630', trade = '#3f5d6e', plank = '#7a5638' } = {}) {
  const unitBox = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const TAR = '#241a13';
  const ROPE = '#a08a62';
  const SPAR = '#7a5a3a';

  function builder() {
    const positions = [];
    const colors = [];
    const cloth = [];
    const tint = new THREE.Color();
    const matrix = new THREE.Matrix4();
    const euler = new THREE.Euler();
    const v = new THREE.Vector3();
    let kind = 0; // 4 leaves out the board pattern, for sails and flags
    const push = (points, color, shade = 1) => {
      tint.set(color).multiplyScalar(shade);
      for (const p of points) {
        positions.push(p[0], p[1], p[2]);
        colors.push(tint.r, tint.g, tint.b);
        cloth.push(kind);
      }
    };
    const quad = (a, b, c, d, color, shade) => push([a, b, c, a, c, d], color, shade);
    // A box placed by its centre.
    function part(x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
      matrix.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(euler.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
      const points = [];
      for (let i = 0; i < 36; i++) points.push(v.fromBufferAttribute(unitBox.attributes.position, i).applyMatrix4(matrix).toArray());
      push(points, color);
    }
    // A round bar from a to b.
    function bar(a, b, r, color, sides = 4, r2 = r) {
      const from = new THREE.Vector3(...a);
      const axis = new THREE.Vector3(...b).sub(from).normalize();
      const p = new THREE.Vector3(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0).cross(axis).normalize();
      const q = axis.clone().cross(p);
      const at = (o, radius, i) => {
        const angle = (i / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
        return [o[0] + p.x * c + q.x * s, o[1] + p.y * c + q.y * s, o[2] + p.z * c + q.z * s];
      };
      for (let i = 0; i < sides; i++) quad(at(a, r, i), at(a, r, i + 1), at(b, r2, i + 1), at(b, r2, i), color);
    }
    const chain = (points, r, color, sides = 3) => points.slice(1).forEach((p, i) => bar(points[i], p, r, color, sides));
    function build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.setAttribute('surf', new THREE.Float32BufferAttribute(cloth, 1));
      g.computeVertexNormals();
      return kit.own(g);
    }
    const plain = (draw) => {
      kind = 4;
      draw();
      kind = 0;
    };
    return { push, quad, part, bar, chain, plain, build };
  }

  // Planked hull with overlapping strakes, a bulwark, a deck and a rail. Returns its shape for fitting things on.
  function hull(s, near, { length, beam, freeboard, draft, bow, stern, rake, transom, deck, wood, deckWood, band }) {
    const width = (t) => (beam / 2) * (t > 0 ? Math.max(0.025, 1 - (2 * t) ** 2.5) : 1 - (1 - transom) * (-2 * t) ** 3);
    const top = (t) => freeboard + (t > 0 ? bow : stern) * Math.abs(2 * t) ** 2.6;
    const point = (t, k, side, out = 0) => {
      const h = top(t);
      const y = h - (h + draft * (1 - 0.6 * (2 * t) ** 4)) * k;
      const x = t * length + rake * (1 - k) * Math.sign(t) * (2 * t) ** 4;
      return [x, y, side * (width(t) * (1 - k ** 2.6) ** 0.75 + out)];
    };
    const n = near ? 26 : 10;
    const strakes = near ? 11 : 4;
    for (let i = 0; i < n; i++) {
      const t0 = i / n - 0.5;
      const t1 = (i + 1) / n - 0.5;
      for (const side of [-1, 1]) {
        for (let j = 0; j < strakes; j++) {
          const k0 = j / strakes;
          const k1 = (j + 1) / strakes;
          const lap = near && j < strakes - 1 ? 0.055 : 0;
          const wet = point((t0 + t1) / 2, (k0 + k1) / 2, 1)[1] < 0.35;
          const painted = band && k0 < 0.27 && k1 > (near ? 0.12 : 0) && k0 >= (near ? 0.17 : 0) && !(!near && j);
          const tone = 0.9 + 0.2 * (((i * 7 + j * 13) % 5) / 5);
          s.quad(point(t0, k0, side), point(t1, k0, side), point(t1, k1, side, lap), point(t0, k1, side, lap), wet ? TAR : painted ? band : wood, near ? tone : 1);
        }
        // Bulwark inside, and the rail on top of it.
        const inner = (t, y) => [point(t, 0, side)[0], y, side * Math.max(0.02, width(t) - 0.14)];
        s.quad(inner(t0, top(t0)), inner(t1, top(t1)), inner(t1, deck), inner(t0, deck), wood, 0.75);
        const rail = (t, o, up) => [point(t, 0, side)[0], top(t) + up, side * Math.max(0.02, width(t) + o)];
        s.quad(rail(t0, 0.1, 0.12), rail(t1, 0.1, 0.12), rail(t1, -0.24, 0.12), rail(t0, -0.24, 0.12), wood, 1.25);
        s.quad(rail(t0, 0.1, 0.12), rail(t1, 0.1, 0.12), rail(t1, 0.1, -0.12), rail(t0, 0.1, -0.12), wood, 1.1);
        if (near && i > 0 && i < n - 1) s.bar([inner(t0, 0)[0], deck, inner(t0, 0)[2]], [inner(t0, 0)[0], top(t0), inner(t0, 0)[2]], 0.08, wood);
      }
      const across = (t, side) => [point(t, 0, side)[0], deck, side * Math.max(0.02, width(t) - 0.14)];
      s.quad(across(t0, -1), across(t1, -1), across(t1, 1), across(t0, 1), deckWood);
    }
    for (let j = 0; j < strakes; j++) {
      s.quad(point(-0.5, j / strakes, -1), point(-0.5, j / strakes, 1), point(-0.5, (j + 1) / strakes, 1), point(-0.5, (j + 1) / strakes, -1), wood, 0.85);
    }
    // Stem, stern post and rudder.
    s.bar(point(0.5, 0.95, 0), [point(0.5, 0, 0)[0] + 0.15, top(0.5) + 0.5, 0], 0.18, wood);
    const back = point(-0.5, 0, 0);
    const blade = length > 15 ? 1.2 : 0.4;
    s.part(back[0] + rake * 0.35 - blade * 0.6, 0.3, 0, blade, top(-0.5) * 0.75 + 0.6, blade * 0.13, '#3b2a1c');
    if (near) for (const y of [0.1, 0.9]) s.part(back[0] + rake * 0.35 - blade * 0.4, y * Math.min(1, blade), 0, blade * 1.15, blade * 0.1, blade * 0.18, '#2b2826');
    return { width, top, deck, x: (t) => point(t, 0, 0)[0] };
  }

  // Mast at x with a yard and a square sail, furled or set.
  function mast(s, near, shape, { x, height, yard, set, stripe, nest = false, drop = 0.62 }) {
    const { deck } = shape;
    const topY = deck + height;
    const yardY = topY - height * 0.1;
    s.bar([x, deck, 0], [x, topY, 0], 0.3, SPAR, near ? 10 : 5, 0.16);
    s.bar([x + 0.35, yardY, -yard / 2], [x + 0.35, yardY, 0], 0.09, SPAR, near ? 6 : 4, 0.17);
    s.bar([x + 0.35, yardY, 0], [x + 0.35, yardY, yard / 2], 0.17, SPAR, near ? 6 : 4, 0.09);
    if (near) for (let y = deck + 1; y < topY - 1; y += 1.8) s.bar([x, y, 0], [x, y + 0.22, 0], 0.33 - 0.12 * ((y - deck) / height), '#2f2620', 8);
    const cream = '#d9ccac';
    if (set) {
      const nu = near ? 14 : 6;
      const nv = near ? 9 : 3;
      const foot = yardY - height * drop;
      const at = (i, j) => {
        const u = (i / nu) * 2 - 1;
        const v = j / nv;
        const belly = Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.08)) * (1 - 0.55 * u * u) * yard * 0.17;
        return [x + 0.55 + belly + (near ? Math.sin(i * 2.4) * 0.05 : 0), yardY - 0.1 - v * (yardY - foot) + 0.5 * v * u * u, u * (yard / 2) * (0.94 + 0.05 * v)];
      };
      // Brighter than the hull: sunlight comes through the cloth.
      s.plain(() => {
        for (let i = 0; i < nu; i++) {
          const striped = stripe && Math.floor((i / nu) * 7) % 2 === 1;
          for (let j = 0; j < nv; j++) s.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), striped ? stripe : cream, 1.7 - (near ? 0.1 * (i % 2) : 0));
        }
      });
      for (const side of [0, nu]) s.bar(at(side, nv), [x - 5, shape.top(0) + 0.1, Math.sign(side - 1) * shape.width(0)], 0.035, ROPE, 3);
      if (near) for (let i = 1; i < nu; i += 2) for (const j of [2, 4]) s.bar(at(i, j), [at(i, j)[0] + 0.12, at(i, j)[1] - 0.7, at(i, j)[2]], 0.02, ROPE, 3);
    } else {
      const n = near ? 14 : 4;
      for (let i = 0; i < n; i++) {
        const z0 = (i / n - 0.5) * yard * 0.92;
        const z1 = ((i + 1) / n - 0.5) * yard * 0.92;
        const thick = (z) => 0.24 + 0.24 * (1 - Math.abs((2 * z) / yard)) + (near ? 0.06 * Math.sin(z * 5) : 0);
        s.bar([x + 0.45, yardY - 0.32, z0], [x + 0.45, yardY - 0.32, z1], thick(z0), stripe && i % 3 === 1 ? stripe : cream, near ? 7 : 5, thick(z1));
        if (near && i) s.bar([x + 0.45, yardY - 0.32, z0 - 0.05], [x + 0.45, yardY - 0.32, z0 + 0.05], thick(z0) + 0.05, '#6b5a3c', 7);
      }
    }
    // Standing rigging: shrouds with ratlines, lifts, braces.
    for (const side of [-1, 1]) {
      const head = [x, topY - height * 0.14, side * 0.15];
      const feet = (near ? [-1.9, -0.9, 0.1, 1.1] : [-1.6, 0.9]).map((o) => [x + o, shape.top((x + o) / 40) + 0.1, side * (shape.width((x + o) / 40) + 0.05)]);
      for (const foot of feet) s.bar(foot, head, near ? 0.035 : 0.06, ROPE, 3);
      if (near) {
        const along = (foot, t) => foot.map((c, i) => c + (head[i] - c) * t);
        for (let t = 0.05; t < 0.92; t += 0.75 / height) s.bar(along(feet[0], t), along(feet[3], t), 0.022, ROPE, 3);
        for (const foot of feet) s.part(foot[0], foot[1] + 0.15, foot[2], 0.18, 0.3, 0.12, '#2f2620');
        s.bar([x, topY - 0.2, 0], [x + 0.35, yardY, (side * yard) / 2], 0.028, ROPE, 3);
        s.bar([x + 0.35, yardY, (side * yard) / 2], [x - 6, shape.top(-0.2), side * shape.width(-0.2)], 0.028, ROPE, 3);
      }
    }
    if (nest) {
      s.bar([x, topY - height * 0.09, 0], [x, topY - height * 0.09 + 1, 0], 0.6, '#5a3f2a', near ? 10 : 6, 0.85);
      if (near) s.bar([x, topY - height * 0.09 + 0.9, 0], [x, topY - height * 0.09 + 1.05, 0], 0.9, '#3b2a1c', 10);
    }
    // Pennant.
    const colour = stripe ?? war;
    const flag = (t) => [x - t * 3.2, topY + 0.5 - t * 0.15, Math.sin(t * 5) * 0.3];
    s.bar([x, topY, 0], [x, topY + 1, 0], 0.05, SPAR, 3);
    const steps = near ? 6 : 2;
    for (let i = 0; i < steps; i++) {
      const [a, b] = [flag(i / steps), flag((i + 1) / steps)];
      const h = (t) => 0.4 * (1 - t);
      s.quad([a[0], a[1] + h(i / steps), a[2]], [b[0], b[1] + h((i + 1) / steps), b[2]], [b[0], b[1] - h((i + 1) / steps), b[2]], [a[0], a[1] - h(i / steps), a[2]], colour);
    }
    return { top: topY, yardY };
  }

  function sailor(s, x, y, z, tunic, turn = 0) {
    s.bar([x, y, z - 0.1], [x, y + 0.8, z - 0.09], 0.09, '#3a2f28', 5);
    s.bar([x, y, z + 0.1], [x, y + 0.8, z + 0.09], 0.09, '#3a2f28', 5);
    s.bar([x, y + 0.7, z], [x, y + 1.42, z], 0.2, tunic, 6, 0.17);
    s.bar([x, y + 1.42, z], [x, y + 1.74, z], 0.1, '#c79a72', 6, 0.11);
    s.bar([x, y + 1.66, z], [x, y + 1.78, z], 0.13, '#4a3422', 6, 0.05);
    for (const side of [-1, 1]) s.bar([x, y + 1.35, z + side * 0.2], [x + Math.cos(turn) * 0.35, y + 0.9 + 0.2 * side, z + side * 0.25 + Math.sin(turn) * 0.3], 0.055, tunic, 4);
  }
  const barrel = (s, x, y, z, color = '#7d5c3a') => {
    s.bar([x, y, z], [x, y + 0.5, z], 0.32, color, 8, 0.4);
    s.bar([x, y + 0.5, z], [x, y + 1, z], 0.4, color, 8, 0.32);
    for (const h of [0.2, 0.75]) s.bar([x, y + h, z], [x, y + h + 0.07, z], 0.4, '#2b2826', 8);
    s.part(x, y + 0.97, z, 0.45, 0.04, 0.45, '#5c432e');
  };
  const coil = (s, x, y, z) => [0, 0.09, 0.18].forEach((h, i) => s.bar([x, y + h, z], [x, y + h + 0.09, z], 0.42 - i * 0.05, ROPE, 9));
  const fence = (s, near, points, y, color) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      s.bar([a[0], y + 0.9, a[1]], [b[0], y + 0.9, b[1]], 0.07, color);
      const n = near ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55)) : 1;
      for (let k = 0; k <= n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        s.bar([p[0], y, p[1]], [p[0], y + 0.9, p[1]], near ? 0.05 : 0.08, color);
      }
    }
  };

  // Oared warship, 38 m.
  function galley(near, set) {
    const s = builder();
    const wood = oak;
    const shape = hull(s, near, { length: 38, beam: 6.4, freeboard: 2.3, draft: 1.3, bow: 1.7, stern: 2.3, rake: 1.6, transom: 0.42, deck: 1.6, wood, deckWood: '#a07c50', band: war });
    // Oars: out when under way, stacked on deck in port.
    for (let i = 0; i < 14; i++) {
      const x = -11 + i * 1.75;
      for (const side of [-1, 1]) {
        const w = shape.width(x / 38);
        if (near) s.part(x, 1.75, side * (w + 0.04), 0.34, 0.34, 0.1, TAR);
        if (set) {
          s.bar([x, 1.75, side * (w - 0.6)], [x - 0.8, -0.15, side * (w + 3.6)], 0.06, '#a98a5e', near ? 5 : 3);
          s.part(x - 0.95, -0.35, side * (w + 4.05), 0.32, 0.07, 1.2, '#a98a5e', side * 0.42);
        } else if (i < 6) s.bar([-9, 1.75 + (i % 2) * 0.14, side * (1.9 + Math.floor(i / 2) * 0.16)], [1.5, 1.75 + (i % 2) * 0.14, side * (1.9 + Math.floor(i / 2) * 0.16)], 0.06, '#a98a5e', near ? 5 : 3);
        if (near) s.part(x + 0.5, 2, side * (w - 1), 0.32, 0.1, 1.5, '#7a5a3a');
      }
    }
    // Stern castle with an awning, forecastle, ram and carved prow.
    s.part(-14.6, 3.2, 0, 7, 3.2, 4.3, '#5e3e2a');
    s.part(-14.6, 4.9, 0, 7.4, 0.18, 4.8, '#8a6842');
    fence(s, near, [[-11.1, -2.2], [-18, -2.2], [-18, 2.2], [-11.1, 2.2]], 5, '#4a3022');
    for (const x of [-17.4, -13.6]) for (const z of [-1.9, 1.9]) s.bar([x, 4.9, z], [x, 7.2, z], 0.07, SPAR);
    const folds = near ? 8 : 4;
    for (let i = 0; i < folds; i++) {
      const [x0, x1] = [-17.7 + (i * 4.4) / folds, -17.7 + ((i + 1) * 4.4) / folds];
      for (const side of [-1, 1]) s.quad([x0, 7.9, 0], [x1, 7.9, 0], [x1, 7.05, side * 2.3], [x0, 7.05, side * 2.3], i % 2 ? war : '#d9ccac');
    }
    s.part(14.6, 2.6, 0, 4, 0.2, 2.6, '#8a6842');
    s.bar([17.6, 0, 0], [21.6, 0.3, 0], 0.42, '#6d5a3c', near ? 8 : 5, 0.12);
    const curl = near ? 11 : 5;
    s.chain(Array.from({ length: curl }, (_, i) => {
      const a = -0.5 + (i / (curl - 1)) * 4.6;
      const r = 1.15 * (1 - (0.68 * i) / (curl - 1));
      return [20.5 + Math.sin(a) * r, 5.3 - Math.cos(a) * r, 0];
    }), 0.17, '#b08a3e', near ? 6 : 4);
    mast(s, near, shape, { x: 4, height: 15.5, yard: 12.5, set, stripe: war, nest: true });
    mast(s, near, shape, { x: -7, height: 12, yard: 9.5, set, stripe: war });
    s.bar([4, 16.2, 0], [20, 4.3, 0], near ? 0.04 : 0.07, ROPE, 3);
    s.bar([-7, 13, 0], [-18, 5.9, 0], near ? 0.04 : 0.07, ROPE, 3);
    if (near) {
      for (const z of [-1.4, 0, 1.4]) s.part(-11.06, 3.3, z, 0.08, z ? 0.7 : 2, z ? 0.6 : 0.95, z ? '#1a1410' : '#3b2a1c');
      for (const side of [-1, 1]) for (const x of [-17, -15.3, -13.6, -12]) {
        s.part(x, 3.7, side * 2.17, 0.7, 0.8, 0.06, '#1a1410');
        s.part(x, 3.22, side * 2.2, 0.95, 0.12, 0.14, '#b08a3e');
        s.part(x, 4.18, side * 2.2, 0.95, 0.12, 0.14, '#b08a3e');
      }
      s.bar([-18.1, 5.9, 0], [-18.9, 6.7, 0], 0.05, '#2b2826');
      s.part(-18.9, 6.5, 0, 0.4, 0.55, 0.4, '#e0b060');
      s.part(-18.9, 6.83, 0, 0.55, 0.12, 0.55, '#2b2826');
      s.part(9.5, 1.72, 0, 2.6, 0.24, 1.8, '#4a3422');
      for (let k = -2; k <= 2; k++) s.part(9.5, 1.88, k * 0.32, 2.5, 0.08, 0.1, '#7a5a3a');
      for (const [x, z] of [[12, 1.2], [12.8, 0.4], [-1.5, -1.3], [-2.4, -0.6]]) barrel(s, x, 1.6, z);
      coil(s, 7, 1.6, 1.3);
      coil(s, 14, 2.7, -0.7);
      s.bar([15.4, 1.2, 2.2], [15.4, 3.2, 2.2], 0.09, '#2b2826');
      s.chain([[14.6, 1.6, 2.2], [15, 1.2, 2.2], [15.8, 1.2, 2.2], [16.2, 1.6, 2.2]], 0.09, '#2b2826', 4);
      [[-14, 5, 0.6], [-1, 1.6, 0.9], [7.6, 1.6, -0.9], [13.8, 2.7, 0.5], [2, 1.6, 1.3]].forEach(([x, y, z], i) => sailor(s, x, y, z, ['#5f6b52', '#8a3f32', '#7a5a40', '#4f5a68', '#b09a72'][i], i * 1.7));
    }
    return s.build();
  }

  // Round-bellied merchant ship, 22 m.
  function cog(near, set) {
    const s = builder();
    const wood = plank;
    const shape = hull(s, near, { length: 22, beam: 7.5, freeboard: 3.1, draft: 1.6, bow: 1.5, stern: 1.2, rake: 1.3, transom: 0.6, deck: 2.2, wood, deckWood: '#a5845a', band: null });
    for (const [x, base, w, l] of [[-8.6, 4.4, 5.4, 5], [8.4, 4.5, 3.6, 3.8]]) {
      s.part(x, base, 0, l, 0.25, w, '#8a6842');
      for (const side of [-1, 1]) for (const e of [-1, 1]) s.bar([x + (e * l) / 2.3, 2.2, side * w * 0.42], [x + (e * l) / 2.3, base, side * w * 0.42], 0.14, wood);
      for (const [px, pz, sx, sz] of [[x, w / 2, l, 0.16], [x, -w / 2, l, 0.16], [x + l / 2, 0, 0.16, w], [x - l / 2, 0, 0.16, w]]) {
        s.part(px, base + 0.5, pz, sx, 0.9, sz, '#5e402a');
        const span = Math.max(sx, sz);
        const teeth = Math.round(span / 1.1);
        if (near) for (let k = 0; k < teeth; k++) {
          const o = ((k + 0.5) / teeth - 0.5) * span;
          s.part(px + (sx > sz ? o : 0), base + 1.18, pz + (sx > sz ? 0 : o), sx > sz ? 0.6 : 0.18, 0.5, sx > sz ? 0.18 : 0.6, '#6e4a30');
        }
      }
    }
    s.part(-8.8, 3.3, 0, 4.2, 2.1, 4.4, '#5e402a');
    s.bar([9.5, 4.8, 0], [15, 7, 0], 0.2, SPAR, near ? 7 : 4, 0.1);
    mast(s, near, shape, { x: 0.4, height: 16.5, yard: 11, set, stripe: trade, nest: true, drop: 0.66 });
    s.bar([0.4, 17, 0], [14.6, 6.9, 0], near ? 0.045 : 0.07, ROPE, 3);
    s.bar([0.4, 17, 0], [-10.8, 5.6, 0], near ? 0.045 : 0.07, ROPE, 3);
    s.part(4.6, 2.75, 1.3, 1.8, 1.1, 1.8, '#9a7b50');
    s.part(-3.4, 2.7, -1.6, 1.6, 1, 1.6, '#7d6a4c');
    if (near) {
      for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
        const x = -7.2 + i * 1.8;
        const w = shape.width(x / 22);
        s.bar([x, 0.4, side * (w * 0.97 + 0.08)], [x, shape.top(x / 22), side * (w + 0.1)], 0.1, '#5a3d28');
      }
      s.part(3.6, 2.32, -1, 2.6, 0.25, 2.2, '#4a3422');
      for (let k = -3; k <= 3; k++) s.part(3.6, 2.48, -1 + k * 0.28, 2.5, 0.08, 0.09, '#8a6842');
      s.bar([-5, 2.8, -1.3], [-5, 2.8, 1.3], 0.26, '#6b4f35', 8);
      for (const side of [-1, 1]) s.part(-5, 2.6, side * 1.4, 0.7, 0.9, 0.2, '#4a3422');
      for (const [x, z] of [[6, -1.7], [6.6, -0.9], [-2, 2.2], [-2.8, 2.3], [5.4, 2.6]]) barrel(s, x, 2.2, z);
      for (const [x, z] of [[-1.4, -2.4], [-0.7, -2.2], [-1.1, -1.7]]) {
        s.bar([x, 2.2, z], [x, 2.6, z], 0.3, '#b8a27a', 6, 0.36);
        s.bar([x, 2.6, z], [x, 3, z], 0.36, '#b8a27a', 6, 0.1);
      }
      coil(s, 2, 2.2, 2);
      coil(s, 8.6, 4.62, 0.8);
      s.part(-6.66, 3.2, 0.9, 0.08, 1.8, 0.9, '#3b2a1c');
      s.part(-6.66, 3.5, -0.9, 0.08, 0.6, 0.6, '#1a1410');
      s.bar([-11.2, 5.5, 0], [-11.9, 6.3, 0], 0.05, '#2b2826');
      s.part(-11.9, 6.1, 0, 0.4, 0.55, 0.4, '#e0b060');
      s.part(-11.9, 6.43, 0, 0.55, 0.12, 0.55, '#2b2826');
      [[-9, 4.52, 0.8], [-1, 2.2, 0.8], [5.8, 2.2, 0.4], [8.4, 4.62, -0.5]].forEach(([x, y, z], i) => sailor(s, x, y, z, ['#6d5468', '#7a5a40', '#b09a72', '#5f6b52'][i], i * 2.1));
    }
    return s.build();
  }

  // Fishing boat and ferry, 7.5 m.
  function boat(near) {
    const s = builder();
    hull(s, near, { length: 7.5, beam: 2.6, freeboard: 0.85, draft: 0.45, bow: 0.55, stern: 0.3, rake: 0.5, transom: 0.55, deck: 0.18, wood: '#80603f', deckWood: '#8a6b45', band: null });
    for (const x of [-2.2, -0.5, 1.2]) s.part(x, 0.62, 0, 0.36, 0.09, 2.2, '#6b4c32');
    for (const side of [-1, 1]) {
      s.bar([-2.6, 0.95, side * 0.62], [1.6, 0.9, side * 0.75], 0.045, '#a98a5e', near ? 5 : 3);
      s.part(-3, 0.95, side * 0.6, 0.9, 0.05, 0.22, '#a98a5e');
    }
    s.bar([1.5, 0.2, 0], [1.5, 4.8, 0], 0.09, SPAR, near ? 6 : 4, 0.05);
    s.bar([2.4, 1.6, 0.1], [0.2, 4.9, 0.1], 0.13, '#cdbf9f', near ? 6 : 4, 0.09);
    if (near) {
      for (const [x, z, r] of [[-2.9, 0, 0.5], [-2.5, 0.35, 0.34], [2.5, 0, 0.36]]) s.bar([x, 0.2, z], [x, 0.62, z], r, '#6f6a52', 7, r * 0.45);
      s.part(0.35, 0.42, 0.4, 0.8, 0.45, 0.6, '#9a7b50');
      for (let k = 0; k < 6; k++) s.part(0.1 + k * 0.1, 0.68, 0.25 + (k % 3) * 0.14, 0.09, 0.05, 0.34, '#a9b3b8');
      coil(s, 2.6, 0.2, 0.1);
      s.bar([1.5, 4.7, 0], [3.8, 1.4, 0], 0.02, ROPE, 3);
      s.bar([1.5, 4.7, 0], [-3.4, 1.1, 0], 0.02, ROPE, 3);
      sailor(s, -1.1, 0.2, 0, '#7a5a40', 0.4);
    }
    return s.build();
  }

  const types = {
    galley: [galley(false, false), galley(true, false)],
    galley_sailing: [galley(false, true), galley(true, true)],
    cog: [cog(false, false), cog(true, false)],
    cog_sailing: [cog(false, true), cog(true, true)],
    boat: [boat(false), boat(true)],
  };
  unitBox.dispose();
  return types;
}
