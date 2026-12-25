// Twelve kinds of trees, grown branch by branch from a few numbers each. Every kind has two different trees, and
// every tree comes with full detail for close by and with a light version for middle range. Leaves and bark share
// one painted texture, so a whole tree is a single mesh. How trees are placed and drawn is in trees.js.
import { createRandom } from './kit.js';

export const TREE = { oak: 0, cypress: 1, pine: 2, birch: 3, orchard: 4, fir: 5, maple: 6, willow: 7, palm: 8, acacia: 9, beech: 10, snag: 11 };
export const VARIANTS = 2;

// Cells of the painted texture, four in a row.
const CELL = { oak: 0, birch: 1, maple: 2, willow: 3, beech: 4, fir: 5, pine: 6, cypress: 7, palm: 8, acacia: 9, blossom: 10, shrub: 11, rough: 12, white: 13, scaly: 14, ringed: 15 };
const GRID = 4;

/**
 * height: metres at size 1; crown: [middle height, radius across, radius up]; trunk: radius at the foot.
 * limbs, boughs, twigs: how many branches grow from the one before. tones: colours a tree of this kind can have.
 */
export const SPECIES = [
  { name: 'oak', grow: 'broad', height: 9.8, crown: [5.7, 4.9, 4.2], trunk: 0.5, fork: 1.9, limbs: 9, boughs: 10, twigs: 4, spray: 1.3, leaf: 'oak', bark: 'rough', wood: '#6b5a49', rise: 0.5, tones: ['#58763a', '#4d6b32', '#678240', '#5b7034'] },
  { name: 'cypress', grow: 'flame', height: 11, crown: [5.7, 1.25, 5.3], trunk: 0.24, sprays: 430, spray: 1.15, leaf: 'cypress', bark: 'rough', wood: '#6a5444', tones: ['#3f5f37', '#4a6a3c', '#37553a'] },
  { name: 'pine', grow: 'broad', height: 11, crown: [8.4, 3.7, 2.3], trunk: 0.36, fork: 5.4, limbs: 8, boughs: 9, twigs: 4, spray: 1.1, leaf: 'pine', bark: 'scaly', wood: '#94715a', rise: 0.25, lean: 0.9, tones: ['#557a44', '#4b7046', '#668448'] },
  { name: 'birch', grow: 'broad', height: 11.8, crown: [7.1, 2.75, 4.8], trunk: 0.2, fork: 2.2, limbs: 13, boughs: 5, twigs: 4, spray: 1.05, leaf: 'birch', bark: 'white', wood: '#e4dfd4', rise: 0.75, droop: 0.55, leader: true, tones: ['#6e8c42', '#7a9446', '#628240', '#87954a'] },
  { name: 'orchard', grow: 'broad', height: 5.2, crown: [3.3, 2.3, 1.9], trunk: 0.18, fork: 1.3, limbs: 7, boughs: 9, twigs: 3, spray: 0.85, leaf: 'blossom', bark: 'rough', wood: '#6a5546', rise: 0.45, tones: ['#7f9a44', '#8fa64c'] },
  { name: 'fir', grow: 'whorl', height: 13, crown: [6.6, 2.75, 6.4], trunk: 0.3, whorls: 27, arms: 7, leaf: 'fir', bark: 'scaly', wood: '#64503f', tones: ['#627f45', '#577541', '#708a4c'] },
  { name: 'maple', grow: 'broad', height: 8.6, crown: [5.0, 4.3, 3.7], trunk: 0.34, fork: 1.6, limbs: 9, boughs: 9, twigs: 4, spray: 1.2, leaf: 'maple', bark: 'ringed', wood: '#6f5f55', rise: 0.45, tones: ['#54743a', '#61803c', '#4c6c36', '#5a7838', '#6f8440', '#8f4a2c'] },
  { name: 'willow', grow: 'broad', height: 9.4, crown: [6.2, 4.4, 2.9], trunk: 0.52, fork: 2.2, limbs: 9, boughs: 8, twigs: 3, spray: 1.2, leaf: 'willow', bark: 'rough', wood: '#6c604f', rise: 0.7, curtain: 3.4, tones: ['#7b9448', '#889e50', '#6f8a46'] },
  { name: 'palm', grow: 'palm', height: 10, crown: [8.4, 3.6, 2.6], trunk: 0.26, fronds: 24, leaf: 'palm', bark: 'ringed', wood: '#8d7455', tones: ['#7c9444', '#8a9a4a', '#6d8a44'] },
  { name: 'acacia', grow: 'broad', height: 7.2, crown: [5.9, 5.0, 0.95], trunk: 0.3, fork: 1.5, limbs: 9, boughs: 9, twigs: 4, spray: 1.15, leaf: 'acacia', bark: 'scaly', wood: '#7a6248', rise: 0.85, tones: ['#8a9448', '#98984c', '#7b8a44'] },
  { name: 'beech', grow: 'broad', height: 13, crown: [7.0, 4.3, 6.0], trunk: 0.42, fork: 2.0, limbs: 13, boughs: 9, twigs: 4, spray: 1.3, leaf: 'beech', bark: 'ringed', wood: '#a39a8c', rise: 0.7, leader: true, tones: ['#577638', '#4e6e34', '#66803e', '#5e7c3a', '#83883e'] },
  { name: 'snag', grow: 'broad', height: 7.5, crown: [4.8, 2.9, 2.6], trunk: 0.36, fork: 2.2, limbs: 6, boughs: 4, twigs: 3, leaf: null, bark: 'rough', wood: '#a3978a', rise: 0.5, gnarl: 2.2, tones: ['#ffffff'] },
];

// ---------- Leaves and bark, painted ----------
export function paintFoliage(THREE, size = 512) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * GRID;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const r = createRandom(11);
  const S = size;
  const grey = (v, warm = 0) => `rgb(${Math.min(255, v * (1 + warm))},${v},${v * (0.86 - warm)})`;

  // One leaf along +y from the origin: outline(ctx, length), a lighter rib and a darker half.
  const outlines = {
    oval: (l, w) => {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(w, l * 0.2, w * 0.9, l * 0.75, 0, l);
      ctx.bezierCurveTo(-w * 0.9, l * 0.75, -w, l * 0.2, 0, 0);
    },
    lobed: (l, w) => {
      ctx.moveTo(0, 0);
      const side = (s) => {
        for (let k = 1; k <= 4; k++) {
          const y = (k / 4.6) * l;
          const reach = w * [0.6, 1, 0.95, 0.6][k - 1];
          ctx.quadraticCurveTo(s * reach * 1.25, y - l * 0.1, s * reach, y + l * 0.03);
          ctx.quadraticCurveTo(s * reach * 0.5, y + l * 0.07, s * reach * 0.42, y + l * 0.1);
        }
      };
      side(1);
      ctx.quadraticCurveTo(w * 0.3, l, 0, l);
      ctx.moveTo(0, 0);
      side(-1);
      ctx.quadraticCurveTo(-w * 0.3, l, 0, l);
    },
    star: (l) => {
      ctx.moveTo(0, 0);
      const c = l * 0.42;
      for (const [a, d] of [[-2.0, 0.42], [-1.62, 0.2], [-0.95, 0.62], [-0.5, 0.27], [0, 0.66], [0.5, 0.27], [0.95, 0.62], [1.62, 0.2], [2.0, 0.42]]) ctx.lineTo(Math.sin(a) * d * l, c + Math.cos(a) * d * l);
      ctx.closePath();
    },
  };
  function leaf(kind, x, y, angle, l, w, v, warm) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle);
    ctx.fillStyle = grey(v, warm);
    ctx.beginPath();
    outlines[kind](l, w);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.17)';
    ctx.fillRect(0, 0, l, l * 1.2);
    ctx.restore();
    ctx.strokeStyle = `rgba(255,255,240,${0.3})`;
    ctx.lineWidth = Math.max(1, l * 0.025);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, l * 0.92);
    if (l > 34) for (let k = 1; k < 5; k++) for (const s of [-1, 1]) {
      ctx.moveTo(0, (k / 5.5) * l);
      ctx.lineTo(s * w * 0.6, (k / 5.5) * l + l * 0.13);
    }
    ctx.stroke();
    ctx.restore();
  }
  const stem = (points, width) => {
    ctx.strokeStyle = '#6b5a48';
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    ctx.stroke();
  };
  const light = (t) => 120 + 125 * (0.2 + 0.8 * t) * r.range(0.72, 1);

  // A twig that forks a few times, with leaves on it; base at the top edge, tip at the bottom.
  function twig(kind, { count, length, width, spread = 0.4, warm = 0.05, layers = 3 }) {
    const arms = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const side = i % 2 ? 1 : -1;
      const from = [S / 2 + Math.sin(t * 5) * 8, S * (0.02 + t * 0.62)];
      const l = S * spread * (1 - t * 0.5) * r.range(0.85, 1.1);
      const a = side * r.range(0.7, 1.15);
      arms.push([from, [from[0] + Math.sin(a) * l, Math.min(S * 0.93, from[1] + Math.cos(a) * l)]]);
    }
    arms.push([[S / 2, 0], [S / 2, S * 0.86]]);
    for (const [a, b] of arms) stem([a, b], 4);
    for (let k = 0; k < layers; k++) {
      for (let i = 0; i < count / layers; i++) {
        const [a, b] = arms[Math.floor(r() * arms.length)];
        const t = Math.sqrt(r.range(0.08, 1));
        const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const way = Math.atan2(b[0] - a[0], b[1] - a[1]) + r.range(-1.25, 1.25);
        const l = length * r.range(0.7, 1.1);
        const end = [x + Math.sin(way) * l, y + Math.cos(way) * l];
        if (end[0] < 6 || end[0] > S - 6 || end[1] < 2 || end[1] > S - 5) continue;
        leaf(kind, x, y, way, l, width * (l / length), light((k + r()) / layers), warm + r.range(-0.05, 0.07));
      }
    }
  }
  const needle = (x, y, a, l, v, w = 2.4) => {
    ctx.strokeStyle = grey(v, -0.03);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * l, y + Math.cos(a) * l);
    ctx.stroke();
  };

  const paint = {
    oak: () => twig('lobed', { count: 150, length: 58, width: 20 }),
    birch: () => twig('oval', { count: 260, length: 32, width: 14, warm: 0.08 }),
    maple: () => twig('star', { count: 120, length: 66, width: 27, warm: 0.02 }),
    beech: () => twig('oval', { count: 190, length: 46, width: 17, warm: 0.04 }),
    shrub: () => twig('oval', { count: 420, length: 38, width: 12, spread: 0.46 }),
    blossom: () => {
      twig('oval', { count: 170, length: 40, width: 13, spread: 0.44 });
      for (let i = 0; i < 260; i++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * S * 0.42;
        const [x, y, q] = [S / 2 + Math.sin(a) * d, S * 0.5 + Math.cos(a) * d, r.range(7, 11)];
        const v = r.range(205, 255);
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = `rgb(${v},${v * 0.985},${v * 0.97})`;
          ctx.beginPath();
          ctx.arc(x + Math.sin(k * 1.257 + a) * q * 0.62, y + Math.cos(k * 1.257 + a) * q * 0.62, q * 0.58, 0, 6.3);
          ctx.fill();
        }
        ctx.fillStyle = '#d8b060';
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    },
    willow: () => {
      // Long hanging strands.
      for (let i = 0; i < 15; i++) {
        const x0 = S * r.range(0.08, 0.92);
        const end = S * r.range(0.6, 0.97);
        const at = (y) => x0 + Math.sin(y * 0.011 + i) * 14;
        stem(Array.from({ length: 12 }, (_, k) => [at((k / 11) * end), (k / 11) * end]), 2.5);
        for (let y = 8; y < end; y += 9) {
          const s = r() < 0.5 ? 1 : -1;
          leaf('oval', at(y), y, s * r.range(0.2, 0.6), r.range(30, 48), 5, light(r()), 0.05);
        }
      }
    },
    acacia: () => {
      for (let i = 0; i < 26; i++) {
        const a = r.range(-1.25, 1.25);
        const from = [S / 2, S * r.range(0.02, 0.5)];
        const l = S * r.range(0.24, 0.44);
        const v = light(i / 26);
        stem([from, [from[0] + Math.sin(a) * l, from[1] + Math.cos(a) * l]], 2.5);
        for (let k = 3; k < 26; k++) for (const s of [-1, 1]) {
          const t = k / 26;
          leaf('oval', from[0] + Math.sin(a) * l * t, from[1] + Math.cos(a) * l * t, a + s * 1.15, 19 * (1.1 - t * 0.5), 3.8, v * r.range(0.85, 1.05), 0.04);
        }
      }
    },
    fir: () => {
      // A flat branch: side shoots on both sides, each thick with needles.
      const shoot = (x, y, a, l, v) => {
        stem([[x, y], [x + Math.sin(a) * l, y + Math.cos(a) * l]], 4);
        for (let k = 0; k < l; k += 3.4) {
          const taper = 1 - (k / l) * 0.45;
          for (const s of [-1, 1]) needle(x + Math.sin(a) * k, y + Math.cos(a) * k, a + s * r.range(0.55, 0.95), 21 * taper * r.range(0.8, 1.1), v * (0.62 + 0.5 * (k / l)) * r.range(0.75, 1.1), 2.8);
        }
        for (let k = 0; k < 7; k++) needle(x + Math.sin(a) * l, y + Math.cos(a) * l, a + r.range(-0.6, 0.6), 15, v * 1.12);
      };
      for (let i = 0; i < 8; i++) {
        const t = i / 8;
        // Not in pairs and not alike, with air between them.
        for (const s of [-1, 1]) shoot(S / 2, S * (0.03 + (t + (s > 0 ? 0.055 : 0)) * 0.8), s * r.range(0.66, 0.98), S * 0.5 * (1 - t * 0.66) * r.range(0.7, 1), 165 + 80 * r());
      }
      shoot(S / 2, 0, 0, S * 0.93, 235);
    },
    pine: () => {
      const tuft = (x, y, a, v) => {
        for (let k = 0; k < 75; k++) needle(x, y, a + r.range(-1.35, 1.35), r.range(50, 88), v * r.range(0.65, 1.1), 2.6);
      };
      for (let i = 0; i < 17; i++) {
        const a = r.range(-1.1, 1.1);
        const l = S * r.range(0.15, 0.62);
        const [x, y] = [S / 2 + Math.sin(a) * l * 0.7, S * 0.06 + Math.cos(a) * l];
        stem([[S / 2, S * 0.02], [x, y]], 5);
        tuft(x, y, a * 0.8, 125 + 110 * (i / 17));
      }
    },
    cypress: () => {
      for (let i = 0; i < 90; i++) {
        const t = r();
        const a = r.range(-0.75, 0.75);
        const [x, y] = [S * (0.5 + r.range(-0.16, 0.16)), S * t * 0.6];
        const l = S * r.range(0.16, 0.36);
        const v = light(i / 90);
        for (let k = 0; k < l; k += 5) {
          const w = 11 * (1 - (k / l) * 0.7);
          ctx.fillStyle = grey(v * r.range(0.75, 1.1), -0.02);
          ctx.beginPath();
          ctx.ellipse(x + Math.sin(a) * k + r.range(-3, 3), Math.min(S - 14, y + Math.cos(a) * k), w * 0.62, 7, -a + r.range(-0.6, 0.6), 0, 6.3);
          ctx.fill();
        }
      }
    },
    palm: () => {
      // A single frond: a strong rib and long, narrow leaflets.
      for (let k = 0; k < 84; k++) {
        const t = k / 84;
        const y = S * (0.05 + t * 0.9);
        const l = S * 0.48 * Math.sin(Math.PI * (0.16 + t * 0.78)) ** 0.7;
        for (const s of [-1, 1]) {
          const a = s * (1.12 - t * 0.62 + r.range(-0.08, 0.08));
          const [ex, ey] = [S / 2 + Math.sin(a) * l, Math.min(S - 3, y + Math.cos(a) * l * 0.8)];
          ctx.fillStyle = grey(light(r()) * 0.95, 0.03);
          ctx.beginPath();
          ctx.moveTo(S / 2, y - 4);
          ctx.quadraticCurveTo((S / 2 + ex) / 2, (y + ey) / 2 - 7, ex, ey);
          ctx.quadraticCurveTo((S / 2 + ex) / 2, (y + ey) / 2 + 5, S / 2, y + 5);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#d8cf9a';
      ctx.fillRect(S / 2 - 5, 0, 10, S * 0.93);
    },
    rough: () => {
      ctx.fillStyle = '#b9b1a8';
      ctx.fillRect(0, 0, S, S);
      // Deep furrows that run together and apart again.
      for (let i = 0; i < 170; i++) {
        const x = r() * S;
        const deep = i % 3;
        ctx.strokeStyle = deep ? `rgba(38,30,26,${r.range(0.3, 0.75)})` : `rgba(244,238,226,${r.range(0.2, 0.55)})`;
        ctx.lineWidth = r.range(2, deep ? 9 : 5);
        ctx.beginPath();
        let y = r.range(-0.3, 1) * S;
        let cx = x;
        ctx.moveTo(cx, y);
        for (let k = 0; k < 6; k++) ctx.lineTo((cx += r.range(-13, 13)), (y += r.range(18, 46)));
        ctx.stroke();
      }
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(35,28,24,${r.range(0.15, 0.45)})`;
        ctx.fillRect(r() * S, r() * S, r.range(8, 30), r.range(1.5, 3.5));
      }
    },
    white: () => {
      ctx.fillStyle = '#efece6';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 190; i++) {
        ctx.fillStyle = `rgba(120,108,98,${r.range(0.1, 0.4)})`;
        ctx.fillRect(r() * S, r() * S, r.range(10, 80), r.range(1, 3));
      }
      for (let i = 0; i < 26; i++) {
        const [x, y, w] = [r() * S, r() * S, r.range(24, 95)];
        ctx.fillStyle = `rgba(28,24,24,${r.range(0.7, 0.95)})`;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y);
        ctx.quadraticCurveTo(x, y - w * 0.3, x + w / 2, y);
        ctx.quadraticCurveTo(x, y + w * 0.12, x - w / 2, y);
        ctx.fill();
      }
    },
    scaly: () => {
      ctx.fillStyle = '#3b302a';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 620; i++) {
        const v = r.range(135, 235);
        ctx.fillStyle = `rgb(${v},${v * 0.95},${v * 0.9})`;
        ctx.beginPath();
        const [x, y, w, h] = [r() * S, r() * S, r.range(12, 30), r.range(18, 46)];
        ctx.roundRect(x, y, w, h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(40,30,26,0.75)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    },
    ringed: () => {
      ctx.fillStyle = '#cfc8be';
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += S / 16) {
        ctx.fillStyle = 'rgba(45,36,30,0.6)';
        ctx.fillRect(0, y, S, 5);
        ctx.fillStyle = 'rgba(255,250,240,0.35)';
        ctx.fillRect(0, y + 5, S, 5);
      }
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = `rgba(${r() < 0.6 ? '50,40,34' : '255,250,240'},${r.range(0.05, 0.3)})`;
        ctx.fillRect(r() * S, r() * S, r.range(2, 5), r.range(5, 40));
      }
    },
  };

  const data = new Uint8Array(4 * (S * GRID) ** 2);
  for (const [name, cell] of Object.entries(CELL)) {
    const [cx, cy] = [(cell % GRID) * S, Math.floor(cell / GRID) * S];
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx, cy, S, S);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.lineCap = 'round';
    paint[name]();
    ctx.restore();
    // Clear pixels take the mean colour of the cell, so leaves have no dark rim from far away.
    const image = ctx.getImageData(cx, cy, S, S).data;
    const mean = [0, 0, 0, 0];
    for (let i = 0; i < image.length; i += 4) if (image[i + 3] > 128) for (let k = 0; k < 4; k++) mean[k] += k < 3 ? image[i + k] : 1;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const from = (y * S + x) * 4;
        const to = ((cy + y) * S * GRID + cx + x) * 4;
        const solid = image[from + 3] > 40;
        for (let k = 0; k < 3; k++) data[to + k] = solid ? image[from + k] : mean[k] / mean[3];
        data[to + 3] = image[from + 3];
      }
    }
  }
  const map = new THREE.DataTexture(data, S * GRID, S * GRID, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

// ---------- Growing ----------
/** Collects triangles. `part` is 0 for bark and 1 for leaves; `flex` how far a point gives way to the wind. */
function sheaf(THREE) {
  const data = { position: [], normal: [], uv: [], color: [], part: [], flex: [] };
  const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const cellUv = (cell, u, w) => {
    const pad = 0.012;
    return [((cell % GRID) + pad + u * (1 - 2 * pad)) / GRID, (Math.floor(cell / GRID) + pad + w * (1 - 2 * pad)) / GRID];
  };
  function vertex(p, n, uv, shade, part, flex) {
    data.position.push(p.x, p.y, p.z);
    data.normal.push(n.x, n.y, n.z);
    data.uv.push(uv[0], uv[1]);
    data.color.push(shade[0], shade[1], shade[2]);
    data.part.push(part);
    data.flex.push(flex);
  }
  const side = v();
  const other = v();
  /** A tapering, bending tube through points [{ p, r }]. */
  function tube(points, sides, cell, tone, flex = [0, 0], shade = 1) {
    const rings = points.map(({ p, r }, i) => {
      const way = points[Math.min(points.length - 1, i + 1)].p.clone().sub(points[Math.max(0, i - 1)].p).normalize();
      side.set(Math.abs(way.y) > 0.95 ? 1 : 0, Math.abs(way.y) > 0.95 ? 0 : 1, 0).cross(way).normalize();
      other.crossVectors(way, side);
      const f = flex[0] + ((flex[1] - flex[0]) * i) / (points.length - 1);
      return Array.from({ length: sides + 1 }, (_, k) => {
        const a = (k / sides) * Math.PI * 2;
        const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        return { p: p.clone().addScaledVector(n, r), n, uv: cellUv(cell, k / sides, i % 2), f };
      });
    });
    const c = tone.map((t) => t * shade);
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++) for (const q of [rings[i - 1][k], rings[i - 1][k + 1], rings[i][k], rings[i][k], rings[i - 1][k + 1], rings[i][k + 1]]) vertex(q.p, q.n, q.uv, c, 0, q.f);
  }
  /**
   * A spray of leaves: a card from `at` along `way`, folded a little along its middle.
   * `round` is the direction from the heart of the crown, which rules the light on it.
   */
  function spray(at, way, face, long, wide, cell, round, shade, flex, folds = true, blend = 0.72, warm = 0) {
    side.crossVectors(way, face).normalize();
    other.crossVectors(side, way).normalize();
    const lift = folds ? wide * 0.16 : 0;
    const points = [-0.5, 0, 0.5].map((u) => [0, 1].map((t) => at.clone().addScaledVector(side, u * wide).addScaledVector(way, t * long).addScaledVector(other, u ? -lift : lift)));
    // The tips are out in the light, the feet of the leaves in the shade of the others.
    const c = [0.7, 1.12].map((k) => [shade * k * (1 + warm), shade * k, shade * k * (1 - warm)]);
    for (const [a, b] of folds ? [[0, 1], [1, 2]] : [[0, 2]]) {
      const n = v().crossVectors(points[b][0].clone().sub(points[a][0]), way).normalize();
      if (n.dot(round) < 0) n.negate();
      n.multiplyScalar(1 - blend).addScaledVector(round, blend).normalize();
      for (const [i, t] of [[a, 0], [b, 0], [a, 1], [a, 1], [b, 0], [b, 1]]) vertex(points[i][t], n, cellUv(cell, i / 2, t), c[t], 1, flex * (0.7 + 0.6 * t));
    }
  }
  /** A strip of leaf that bends along points, for palm fronds. */
  function strip(points, wide, cell, round, shade, fold) {
    const c = [shade, shade, shade];
    const rows = points.map((p, i) => {
      const way = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize();
      side.set(0, 1, 0).cross(way).normalize();
      other.crossVectors(way, side);
      return [-1, 0, 1].map((u) => ({ p: p.clone().addScaledVector(side, (u * wide) / 2).addScaledVector(other, u ? -fold : 0), n: other.clone().addScaledVector(side, u * 0.45).addScaledVector(round, 0.5).normalize(), uv: cellUv(cell, (u + 1) / 2, i / (points.length - 1)), f: 0.4 + (0.9 * i) / points.length }));
    });
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < 2; k++) for (const q of [rows[i - 1][k], rows[i - 1][k + 1], rows[i][k], rows[i][k], rows[i - 1][k + 1], rows[i][k + 1]]) vertex(q.p, q.n, q.uv, c, 1, q.f);
  }
  function build() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['part', 1], ['flex', 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
    g.computeBoundingSphere();
    return g;
  }
  return { v, tube, spray, strip, build };
}

/** Grows one tree. `fine` is the version for close by; both versions grow from the same seed and match in outline. */
function grow(THREE, kind, variant, fine) {
  const s = SPECIES[kind];
  const r = createRandom(1013 * (kind + 1) + variant * 77);
  const { v, tube, spray, strip, build } = sheaf(THREE);
  const bark = CELL[s.bark];
  const leaf = s.leaf ? CELL[s.leaf] : -1;
  const tone = new THREE.Color(s.wood).toArray();
  const [mid, across, up] = s.crown;
  const heart = v(0, mid - up * 0.35, 0);
  const gnarl = s.gnarl ?? 1;
  const flexAt = (p) => Math.min(1.4, Math.hypot(p.x, p.z) / across) * 0.5 + 0.3 * Math.max(0, p.y / s.height);
  // A crown is made of heads of leaves, one at the end of each limb, with dark gaps between them. They are kept in
  // a crown of size one: { x, y, z, r }.
  const heads = Array.from({ length: s.limbs ?? 0 }, (_, i) => {
    const h = 0.94 - (1.8 * (i + 0.5)) / s.limbs;
    const a = i * 2.39996 + variant * 1.3 + r.range(-0.25, 0.25);
    const wide = Math.sqrt(1 - h * h);
    const off = r.range(0.5, 0.64);
    return { x: Math.cos(a) * wide * off, y: h * off, z: Math.sin(a) * wide * off, r: r.range(0.36, 0.5) * (s.limbs > 10 ? 0.92 : 1.04) };
  });
  const inCrown = (c) => v(c.x * across, mid + (c.y < 0 ? c.y * 0.8 : c.y) * up, c.z * across);
  /** Light that reaches a point: little in the heart of the crown, between its heads and under it. */
  const light = (p) => {
    const [x, y, z] = [p.x / across, (p.y - mid) / up, p.z / across];
    let out = 1.15;
    for (const c of heads) out = Math.min(out, Math.hypot(x - c.x, y - c.y, z - c.z) / c.r);
    const d = Math.min(1.1, Math.hypot(x, y, z));
    return Math.min(1.25, 0.2 + 0.42 * d ** 1.6 + 0.4 * Math.min(1.1, out) ** 2 * (0.4 + 0.6 * d) + 0.2 * Math.max(-0.8, y));
  };
  /** A curved path from a to b that sets out in direction `first`. */
  function path(a, b, first, pieces, r0, r1, wobble = 0) {
    const l = a.distanceTo(b);
    const c = a.clone().addScaledVector(first, l * 0.45);
    return Array.from({ length: pieces + 1 }, (_, i) => {
      const t = i / pieces;
      const p = a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t);
      if (i && i < pieces) p.add(v(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).multiplyScalar(wobble * l * 0.06));
      return { p, r: r0 + (r1 - r0) * t ** 0.8 };
    });
  }
  const along = (points, t) => {
    const u = t * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(u));
    return { p: points[i].p.clone().lerp(points[i + 1].p, u - i), r: points[i].r + (points[i + 1].r - points[i].r) * (u - i), way: points[i + 1].p.clone().sub(points[i].p).normalize() };
  };
  // Roots run out over the ground.
  function roots(count = 6) {
    for (let i = 0; i < (fine ? count : 0); i++) {
      const a = (i / count) * 6.28 + r.range(-0.35, 0.35);
      const l = s.trunk * r.range(2.6, 4.2);
      tube([{ p: v(Math.cos(a) * s.trunk * 0.3, s.trunk * 1.7, Math.sin(a) * s.trunk * 0.3), r: s.trunk * 0.5 }, { p: v(Math.cos(a) * l * 0.45, s.trunk * 0.35, Math.sin(a) * l * 0.45), r: s.trunk * 0.32 }, { p: v(Math.cos(a) * l, -0.35, Math.sin(a) * l), r: s.trunk * 0.12 }], 5, bark, tone, [0, 0], 0.8);
    }
  }

  if (s.grow === 'broad') {
    const drift = v(r.range(-1, 1), 0, r.range(-1, 1)).multiplyScalar((s.lean ?? 0.35) * 0.8);
    const top = s.leader ? mid + up * 0.8 : s.fork + (mid - s.fork) * 0.55;
    const pieces = fine ? 9 : 4;
    const trunk = Array.from({ length: pieces + 1 }, (_, i) => {
      const t = i / pieces;
      return {
        p: v(drift.x * t * t + Math.sin(t * 5 + kind + variant) * 0.12 * gnarl * t, -0.5 + (top + 0.5) * t, drift.z * t * t + Math.cos(t * 4 + kind) * 0.12 * gnarl * t),
        r: s.trunk * (1 + 0.55 * Math.max(0, 1 - t * 7)) * (1 - t * (s.leader ? 0.9 : 0.42)),
      };
    });
    tube(trunk, fine ? 11 : 5, bark, tone, [0, 0.25]);
    roots();
    const limbs = [];
    for (let i = 0; i < s.limbs; i++) {
      const a = Math.atan2(heads[i].z, heads[i].x);
      const end = inCrown(heads[i]).add(drift);
      const start = along(trunk, s.leader ? Math.min(0.97, Math.max((s.fork + 0.5) / (top + 0.5), (end.y - (s.rise * across) / 2.2) / (top + 0.5))) : r.range(0.72, 1));
      const out = v(Math.cos(a), s.rise * 1.6, Math.sin(a)).normalize();
      const thick = Math.min(start.r * 0.8, s.trunk * (s.leader ? 0.26 : 0.46));
      const limb = path(start.p, end, out, fine ? 7 : 3, thick, thick * 0.3, gnarl);
      tube(limb, fine ? 6 : 3, bark, tone, [0.1, flexAt(end)], 0.9);
      limbs.push(limb);
    }
    // Boughs fill the heads evenly: each goes for its own spot in one, from the limb that is closest.
    const total = s.limbs * s.boughs;
    for (let i = 0; i < total; i++) {
      {
        const head = heads[i % s.limbs];
        const n = Math.floor(i / s.limbs);
        const deep = n % 5 === 4 ? r.range(0.3, 0.55) : r.range(0.74, 0.98);
        const spotAt = (k) => {
          const h = 1 - (2 * (((n + k * 3.7) % s.boughs) + 0.5)) / s.boughs;
          const a = (n + k * 1.7) * 2.39996 + i * 0.9;
          const wide = Math.sqrt(1 - h * h) * head.r * deep;
          return { x: head.x + Math.cos(a) * wide, y: head.y + h * head.r * deep, z: head.z + Math.sin(a) * wide };
        };
        // Leaves inside another head would never be seen: look for a better spot.
        let best0 = null;
        for (let k = 0, most = -1; k < 4 && most < 0.95; k++) {
          const c = spotAt(k);
          const free = Math.min(...heads.map((o) => (o === head ? 9 : Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z) / o.r)));
          if (free > most) [most, best0] = [free, c];
        }
        const tip = inCrown(best0).add(drift);
        const middle = inCrown(head).add(drift);
        let from = null;
        let best = Infinity;
        for (const limb of limbs) {
          for (let k = 0; k < 5; k++) {
            const at = along(limb, 0.3 + 0.175 * k);
            // Rather from below than from above.
            const d = at.p.distanceTo(tip) + Math.max(0, at.p.y - tip.y) * 0.8;
            if (d < best) [best, from] = [d, at];
          }
        }
        const bough = path(from.p, tip, from.way, fine ? 4 : 1, Math.min(from.r * 0.6, 0.02 + best * 0.022), 0.02, gnarl);
        if (fine || leaf < 0) tube(bough, fine ? 4 : 3, bark, tone, [flexAt(from.p), flexAt(tip)], 0.8);
        for (let k = 0; k < s.twigs; k++) {
          const g = along(bough, k ? r.range(0.45, 1) : 1);
          const round = g.p.clone().sub(middle).normalize().multiplyScalar(0.9).addScaledVector(g.p.clone().sub(heart).normalize(), 0.75).normalize();
          const warm = r.range(-0.1, 0.14);
          const way = v(r.range(-1, 1), r.range(-0.7, 0.8) - (s.droop ?? 0), r.range(-1, 1)).normalize().addScaledVector(round, 0.75).normalize();
          const size = (s.spray ?? 0.8) * r.range(0.8, 1.2);
          const twist = v(r.range(-1, 1), r.range(-0.2, 1), r.range(-1, 1)).normalize();
          const hang = r();
          if (fine) tube([{ p: g.p, r: 0.022 }, { p: g.p.clone().addScaledVector(way, size * 0.6), r: 0.008 }], 3, bark, tone, [flexAt(g.p), flexAt(g.p) + 0.2], 0.75);
          if (leaf < 0) continue;
          const shade = light(g.p.clone().addScaledVector(way, size * 0.5)) * r.range(0.88, 1.1);
          if (s.curtain) {
            // Willow: strands hang from every bough, longer on the outside.
            const long = s.curtain * (0.55 + 0.6 * hang) * Math.min(1.1, 0.45 + Math.hypot(g.p.x, g.p.z) / across);
            const length = Math.min(long, g.p.y - 0.7);
            if (fine || k !== 1) spray(g.p.clone().add(v(0, 0.2, 0)), v(round.x * 0.12, -1, round.z * 0.12).normalize(), v(twist.x, 0, twist.z).normalize(), length, size * (fine ? 1.1 : 1.6), leaf, v(round.x, 0.35, round.z).normalize(), shade, 1.2, fine);
          }
          const flat = s.name === 'acacia';
          const face = flat ? v(twist.x * 0.35, 1, twist.z * 0.35).normalize() : twist;
          const lay = flat ? v(way.x, way.y * 0.2, way.z).normalize() : way;
          if (fine) {
            spray(g.p, lay, face, size * 1.15, size * 1.1, leaf, round, shade, flexAt(g.p) + 0.25, true, 0.72, warm);
            spray(g.p, lay.clone().addScaledVector(twist, 0.45).normalize(), face.clone().cross(lay).normalize().addScaledVector(face, flat ? 1.6 : 0).normalize(), size, size, leaf, round, shade * 0.94, flexAt(g.p) + 0.25, true, 0.72, warm);
          } else if (k % 2 === 0) spray(g.p.clone().addScaledVector(lay, -size * 0.35), lay, face, size * 2, size * 1.85, leaf, round, shade, flexAt(g.p), false, 0.72, warm);
        }
      }
    }
  } else if (s.grow === 'whorl') {
    tube(Array.from({ length: fine ? 8 : 3 }, (_, i, n = fine ? 7 : 2) => ({ p: v(0, -0.5 + (s.height + 0.3) * (i / n), 0), r: s.trunk * (1 - (i / n) * 0.95) })), fine ? 9 : 4, bark, tone, [0, 0.35]);
    roots(5);
    const rows = fine ? s.whorls : Math.round(s.whorls * 0.62);
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.4) / rows;
      const y = 0.9 + (s.height - 1.1) * t ** 0.92;
      const wide = across * (1.03 - t) ** 0.82 * (0.84 + 0.16 * Math.sin(i * 2.4 + variant)) + 0.12;
      const arms = fine ? s.arms : 6;
      for (let k = 0; k < arms; k++) {
        const a = ((k + (i % 2) / 2) / arms) * 6.28 + r.range(-0.2, 0.2) + i * 0.4;
        const l = wide * r.range(0.72, 1.12);
        const out = v(Math.cos(a), 0, Math.sin(a));
        const beside = v(-out.z, 0, out.x);
        // Old boughs hang and lift their tips, young ones point up.
        const dip = -0.42 + 0.75 * t;
        const foot = v(0, y + r.range(-0.12, 0.12), 0);
        const bough = (q) => foot.clone().addScaledVector(out, l * q).add(v(0, l * (dip * q - 0.3 * q * (1 - q)), 0));
        const round = v(out.x, 0.6, out.z).normalize();
        const glow = (0.74 + 0.36 * t) * r.range(0.85, 1.12);
        const warm = r.range(-0.08, 0.1);
        if (fine) {
          tube([0, 0.5, 1].map((q) => ({ p: bough(q * 0.94), r: (0.05 * (1.2 - t) + 0.008) * (1 - 0.85 * q) })), 3, bark, tone, [0.1, 0.8], 0.55);
          // Twigs sit on both sides of the bough and hang a little; the light reaches only the outer ones.
          const pairs = Math.max(1, Math.round(l / 0.4));
          for (let n = 0; n < pairs; n++) {
            const q = 0.16 + (0.8 * (n + r.range(0.1, 0.9))) / pairs;
            const size = Math.min(1.05, 0.42 + l * 0.34 * (1.15 - q)) * r.range(0.85, 1.15);
            for (const d of [-1, 1]) {
              const way = out.clone().multiplyScalar(0.72).addScaledVector(beside, d * r.range(0.6, 1)).add(v(0, dip * 0.45 - r.range(0.05, 0.4) * (1 - t), 0)).normalize();
              spray(bough(q), way, v(r.range(-0.3, 0.3) - out.x * 0.15, 1, r.range(-0.3, 0.3) - out.z * 0.15).normalize(), size, size * 0.74, leaf, round, glow * (0.36 + 0.72 * q), 0.25 + 0.5 * q, true, 0.55, warm);
            }
          }
          const size = Math.min(0.95, 0.45 + l * 0.2);
          spray(bough(0.78), v(out.x, dip + 0.3, out.z).normalize(), v(r.range(-0.2, 0.2), 1, r.range(-0.2, 0.2)).normalize(), size, size * 0.72, leaf, round, glow * 1.14, 0.8, true, 0.55, warm + 0.04);
        } else {
          for (const [q, turn, share] of [[0.08, -0.5, 0.72], [0.12, 0.5, 0.72], [0.45, 0, 0.62]]) {
            const way = out.clone().multiplyScalar(Math.cos(turn)).addScaledVector(beside, Math.sin(turn)).add(v(0, dip * 0.8 + (q > 0.3 ? 0.12 : -0.1), 0)).normalize();
            spray(bough(q), way, v(r.range(-0.3, 0.3), 1, r.range(-0.3, 0.3)).normalize(), l * share + 0.3, l * share * 0.7 + 0.25, leaf, round, glow * (q > 0.3 ? 1.05 : 0.72), 0.5, false, 0.55, warm);
          }
        }
      }
    }
    for (let k = 0; k < 3; k++) spray(v(0, s.height - 1.1, 0), v(0, 1, 0), v(Math.cos(k * 2.1), 0, Math.sin(k * 2.1)), 1.35, 0.8, leaf, v(0, 1, 0), 1.05, 0.5);
  } else if (s.grow === 'flame') {
    tube([{ p: v(0, -0.5, 0), r: s.trunk * 1.3 }, { p: v(0, 1.2, 0), r: s.trunk }, { p: v(0, s.height * 0.85, 0), r: 0.03 }], fine ? 8 : 4, bark, tone, [0, 0.3]);
    roots(4);
    const count = fine ? s.sprays : Math.round(s.sprays * 0.26);
    for (let i = 0; i < count; i++) {
      const t = (i + r()) / count;
      const wide = across * (Math.sin(Math.PI * Math.min(1, 0.13 + t * 0.87)) ** 0.75 + 0.05) * (0.9 + 0.12 * Math.sin(t * 19 + variant * 2));
      const a = i * 2.39996 + r.range(-0.3, 0.3);
      const deep = fine ? r.range(0.45, 0.95) : 0.72;
      const p = v(Math.cos(a) * wide * deep, 0.55 + t * (s.height - 1.6), Math.sin(a) * wide * deep);
      const round = v(Math.cos(a), 0.25, Math.sin(a)).normalize();
      const size = (s.spray ?? 1) * (fine ? 1 : 1.75) * r.range(0.85, 1.2) * (1.05 - t * 0.35);
      spray(p, v(Math.cos(a) * 0.32, 1, Math.sin(a) * 0.32).normalize(), v(Math.cos(a) + r.range(-0.6, 0.6), 0.1, Math.sin(a) + r.range(-0.6, 0.6)).normalize(), size * 1.25, size * 0.85, leaf, round, (0.45 + 0.55 * deep) * r.range(0.85, 1.12), 0.3 + t * 0.4, fine, 0.7);
    }
  } else if (s.grow === 'palm') {
    const bend = v(r.range(0.7, 1.7), 0, r.range(-0.8, 0.8)).multiplyScalar(variant ? 1.2 : 0.5);
    const crownAt = v(bend.x, mid, bend.z);
    const n = fine ? 13 : 5;
    tube(Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return { p: v(bend.x * t * t, -0.5 + (mid + 0.5) * t, bend.z * t * t), r: s.trunk * (1.35 - 0.6 * Math.min(1, t * 4) + (fine && i % 2 ? 0.05 : 0) + (t > 0.93 ? 0.35 : 0)) };
    }), fine ? 11 : 5, bark, tone, [0, 0.5]);
    const fronds = fine ? s.fronds : 15;
    for (let i = 0; i < fronds + (fine ? 7 : 3); i++) {
      const dead = i >= fronds;
      const t = i / fronds;
      const a = i * 2.39996 + r.range(-0.15, 0.15);
      const rise = dead ? -0.9 : 1.15 - 1.75 * t;
      const l = (dead ? 2.1 : 3.9) * r.range(0.88, 1.1);
      const out = v(Math.cos(a), 0, Math.sin(a));
      const points = Array.from({ length: (fine ? 7 : 4) + 1 }, (_, k, m = fine ? 7 : 4) => {
        const q = k / m;
        return crownAt.clone().add(v(0, 0.15, 0)).addScaledVector(out, l * (q * Math.cos(rise * 0.6) - 0.1 * q * q)).add(v(0, l * (Math.sin(rise * 0.9) * q - 0.62 * q * q), 0));
      });
      strip(points, dead ? 0.7 : 1.25, leaf, v(out.x * 0.4, 1, out.z * 0.4).normalize(), dead ? 0.42 : r.range(0.8, 1.1) * (1.05 - t * 0.25), dead ? 0.3 : 0.2);
    }
    // Bunches of dates.
    for (let i = 0; i < (fine ? 4 : 0); i++) {
      const a = i * 1.7 + 0.5;
      tube([{ p: crownAt.clone(), r: 0.04 }, { p: crownAt.clone().add(v(Math.cos(a) * 0.55, -0.35, Math.sin(a) * 0.55)), r: 0.16 }, { p: crownAt.clone().add(v(Math.cos(a) * 0.62, -1.15, Math.sin(a) * 0.62)), r: 0.07 }], 6, bark, [0.36, 0.15, 0.04], [0.3, 0.5]);
    }
  }
  return build();
}

/** Bushes, ferns, saplings, herbs and fallen twigs for the undergrowth, about one metre high. */
export function growShrub(THREE, form) {
  const { v, tube, spray, strip, build } = sheaf(THREE);
  const r = createRandom({ bush: 5, fern: 6, sprig: 7, scrub: 8, sapling: 9, herb: 10, litter: 11 }[form]);
  const bark = new THREE.Color('#6a5846').toArray();
  if (form === 'fern') {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.39996;
      const l = r.range(0.75, 1.05);
      const lift = r.range(0.75, 1.1);
      strip(Array.from({ length: 6 }, (_, k) => v(Math.cos(a) * l * (k / 5), l * (lift * (k / 5) - 0.85 * (k / 5) ** 2), Math.sin(a) * l * (k / 5))), 0.42, CELL.palm, v(0, 1, 0), r.range(0.75, 1.1), 0.04);
    }
  } else if (form === 'sapling') {
    // A young tree: a whip with a few layers of leaves.
    tube([{ p: v(0, -0.05, 0), r: 0.016 }, { p: v(0.03, 0.5, 0.02), r: 0.011 }, { p: v(0, 0.98, 0.04), r: 0.003 }], 5, CELL.ringed, bark, [0, 0.5]);
    for (let i = 0; i < 26; i++) {
      const t = 0.22 + (0.76 * i) / 26;
      const a = i * 2.39996;
      const out = v(Math.cos(a), r.range(0.1, 0.55), Math.sin(a)).normalize();
      const l = 0.36 * (1.12 - t) + 0.12;
      const at = v(0.03 * t, t, 0.03 * t).addScaledVector(out, l * 0.25);
      spray(at, out, v(r.range(-0.4, 0.4), 1, r.range(-0.4, 0.4)).normalize(), l, l * 0.85, CELL.beech, v(out.x * 0.7, 0.8, out.z * 0.7).normalize(), (0.65 + 0.4 * t) * r.range(0.85, 1.15), 0.2 + 0.4 * t, true, 0.6, r.range(-0.08, 0.12));
    }
  } else if (form === 'herb') {
    // Leaves close to the ground, in a loose patch.
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39996;
      const d = 0.42 * Math.sqrt(i / 15);
      const out = v(Math.cos(a + r.range(-0.6, 0.6)), r.range(0.35, 0.95), Math.sin(a + r.range(-0.6, 0.6))).normalize();
      spray(v(Math.cos(a) * d, -0.02, Math.sin(a) * d), out, v(-out.x, 1, -out.z).normalize(), r.range(0.26, 0.42), r.range(0.26, 0.36), i % 3 ? CELL.shrub : CELL.birch, v(out.x * 0.3, 1, out.z * 0.3).normalize(), r.range(0.7, 1.15), 0.25, true, 0.7, r.range(-0.1, 0.1));
    }
  } else if (form === 'litter') {
    // Twigs with dead leaves that lie where they fell.
    for (let i = 0; i < 11; i++) {
      const a = r() * 6.28;
      const d = 0.85 * Math.sqrt(r());
      const way = v(Math.cos(a), r.range(-0.02, 0.06), Math.sin(a)).normalize();
      spray(v(Math.cos(i * 2.4) * d, r.range(0.05, 0.11), Math.sin(i * 2.4) * d), way, v(r.range(-0.15, 0.15), 1, r.range(-0.15, 0.15)).normalize(), r.range(0.4, 0.75), r.range(0.36, 0.6), [CELL.oak, CELL.beech, CELL.maple, CELL.birch][i % 4], v(0, 1, 0), r.range(0.55, 1.1), 0.02, true, 0.8, r.range(-0.1, 0.18));
    }
  } else if (form === 'sprig') {
    for (let i = 0; i < 14; i++) {
      const way = v(r.range(-1, 1), r.range(-0.6, 1), r.range(-1, 1)).normalize();
      spray(way.clone().multiplyScalar(0.06), way, v(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize(), 0.55, 0.5, CELL.shrub, way, r.range(0.7, 1.1), 0.2);
    }
  } else {
    const dry = form === 'scrub';
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996;
      const tip = v(Math.cos(a) * r.range(0.35, 0.75), r.range(0.5, 1), Math.sin(a) * r.range(0.35, 0.75));
      tube([{ p: v(0, -0.1, 0), r: 0.022 }, { p: tip.clone().multiplyScalar(0.5).add(v(0, 0.08, 0)), r: 0.015 }, { p: tip, r: 0.005 }], 3, CELL.rough, bark, [0, 0.5]);
      for (let k = 0; k < (dry ? 3 : 6); k++) {
        const p = tip.clone().multiplyScalar(r.range(0.4, 0.9));
        const round = p.clone().sub(v(0, 0.2, 0)).normalize();
        const way = round.clone().add(v(r.range(-0.6, 0.6), r.range(-0.2, 0.6), r.range(-0.6, 0.6))).normalize();
        spray(p, way, v(r.range(-1, 1), r.range(0, 1), r.range(-1, 1)).normalize(), r.range(0.36, 0.55), 0.42, dry ? CELL.acacia : CELL.shrub, round, 0.45 + 0.6 * p.length(), 0.4);
      }
    }
  }
  return build();
}

const grown = new WeakMap();
/** The two meshes of a tree, grown when first asked for: { near, middle, centre, reach }. */
export function treeShape(THREE, kind, variant) {
  if (!grown.has(THREE)) grown.set(THREE, new Map());
  const store = grown.get(THREE);
  const key = kind * VARIANTS + variant;
  if (!store.has(key)) {
    const near = grow(THREE, kind, variant, true);
    const middle = grow(THREE, kind, variant, false);
    const { center, radius } = near.boundingSphere;
    store.set(key, { near, middle, centre: [center.x, center.y, center.z], reach: radius * 1.02 });
  }
  return store.get(key);
}
