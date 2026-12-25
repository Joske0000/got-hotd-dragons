/**
 * Vermax — "Jacaerys's Mount" (House of the Dragon)  [V1]
 * Self-contained procedural Three.js ES module. No imports, no external assets.
 *
 * Contract: export function createDragon(THREE, options = {})
 * Returns { group, update, setPose, setFireBreath, getStats, dispose }
 * options: debugBounds, castShadow, receiveShadow, initialPose
 *
 * Scale: 1 unit = 1 meter (at `group`).
 *   Total length (nose -> tail tip, idle): 22.0 m
 *   Total wingspan (tip to tip, spread):   36.0 m
 *   Standing height at the withers:        6.2 m
 *   Skull length: 2.2 m
 * Facing +Z, tail towards -Z, talons resting exactly on y = 0.
 * Strict WYVERN anatomy: 2 digitigrade hind legs + 2 bat-like wings (no front
 * limbs). On the ground he walks on his folded wing-knuckles, like a bat.
 *
 * AUTHORING UNITS: everything below `rig` is sculpted in design units (du),
 * 1 du = 22.0 / 42.8 m = 0.514 m; `rig.scale` turns them into meters.
 *
 * Built on the anatomy and wing physics shared by the whole library (one
 * skinned hide, simulated membranes, bending fingers, wing-knuckle IK).
 * What makes him Vermax:
 *   1. SKULL: short, blunt and boxy, the eyes set far forward: a young head
 *      still growing.
 *   2. NOSE HORNS: a pair of small upright horns on the nose; nobody else has them.
 *   3. HORNS: short reddish horns over the eyes and at the back of the skull.
 *   4. CREST: a salmon-red web between brown spines, down the neck to the back.
 *   5. HIDE: olive green, brown-green along the spine, yellow-green face and throat.
 *   6. SAILS: olive outside, burnt orange on the underside.
 *   7. TAIL: a dark leaf-shaped tip with a fin on either side.
 *   8. MANNER: a stubborn youngster; quick glances, a held stare, a hiss.
 */

const VERMAX_META = {
  id: 'vermax',
  name: 'Vermax',
  epithet: "Jacaerys's Mount",
  length_m: 22.0,
  wingspan_m: 36.0,
  height_m: 6.2,
  skull_length_m: 2.2,
  wingbeatHz: 1.47,
  colors: {
    primary: 0x5a6238,     // Olive Green
    accent: 0xa98c54,      // Yellow-Green & Ochre Throat
    membrane: 0x7a5236,    // Olive outside, burnt orange below
    eye: 0xe3a82b,         // Bright Amber-Yellow
    fire: 0xff7315,        // Bright fiery orange
  },
  roughness: 0.58,
  metalness: 0.12,
};

/** Meters per design unit. */
const DU = VERMAX_META.length_m / 42.8;

// Z layout along the spine (design units): hips z = -5.46, chest +2.5, neck
// root +5.2, neck 10.4; tail 19.72 du => tip ~ -25.2
const TORSO_REAR_Z = -5.46;

export function createDragon(THREE, options = {}) {
  const opts = {
    debugBounds: false,
    castShadow: true,
    receiveShadow: true,
    initialPose: 'idle',
    ...options,
  };

  // ------------------------------------------------------------------
  // Bookkeeping for GPU cleanup
  // ------------------------------------------------------------------
  const textures = new Set();

  // ------------------------------------------------------------------
  // Procedural 2048x2048 CanvasTexture generators (safe w/o `document`)
  // ------------------------------------------------------------------
  function makeCanvasTexture(size, draw, repeatX, repeatY) {
    if (typeof document === 'undefined') return null;
    let canvas;
    try {
      canvas = document.createElement('canvas');
    } catch (e) {
      return null;
    }
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = 8;
    textures.add(tex);
    return tex;
  }

  // V5.1 — deterministic PRNG: every map is reproducible, and the albedo /
  // bump / roughness maps of one material always describe the SAME features.
  function seededRandom(seed) {
    let st = seed >>> 0;
    return () => {
      st = (st + 0x6d2b79f5) >>> 0;
      let t = st;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Interlocking green scales.
   * One tileable Voronoi plate field drives three registered 2048px maps:
   *   albedo : `pal.crev` crevices -> `pal.a` / `pal.b` plates, `pal.hi` keels
   *   bump   : beveled crowns, raised axial keels, overlap tilt, pitting
   *   rough  : 0.36 polished crowns vs 0.88 crevices
   * `pal.wrinkle` 0..1 lays weathered creases over the plates.
   * `cells` plates per tile edge; `irregular` 0..1 jitters plate size/shape.
   */
  function makePlateMaps(size, seed, cells, irregular, pal) {
    const none = { map: null, bump: null, rough: null };
    if (typeof document === 'undefined') return none;
    const rnd = seededRandom(seed);
    const n = cells;
    const ct = pal.contrast === undefined ? 1 : pal.contrast; // plate-to-plate variation
    const px = new Float32Array(n * n);
    const py = new Float32Array(n * n);
    const tint = new Float32Array(n * n);   // 0 pal.a .. 1 pal.b
    const tone = new Float32Array(n * n);   // per-plate brightness
    const lift = new Float32Array(n * n);   // per-plate height
    const lean = new Float32Array(n * n);   // keel skew
    for (let i = 0; i < n * n; i++) {
      px[i] = 0.5 + (rnd() - 0.5) * irregular;
      py[i] = 0.5 + (rnd() - 0.5) * irregular;
      const k = rnd();
      tint[i] = (k > 0.66 ? 0.45 + 0.55 * rnd() : 0.22 * k) * ct + 0.28 * (1 - ct);
      tone[i] = 0.96 + (0.52 * rnd() - 0.26) * ct;
      lift[i] = 0.82 + 0.18 * rnd();
      lean[i] = (rnd() - 0.5) * 0.7;
    }
    // tileable value-noise lattice for pitting / worn mottling
    const G = 256;
    const lat = new Float32Array(G * G);
    for (let i = 0; i < G * G; i++) lat[i] = rnd();
    const noise = (x, y) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const x0 = xi & 255;
      const y0 = (yi & 255) << 8;
      const x1 = (xi + 1) & 255;
      const y1 = ((yi + 1) & 255) << 8;
      const a = lat[y0 + x0] + (lat[y0 + x1] - lat[y0 + x0]) * fx;
      const b = lat[y1 + x0] + (lat[y1 + x1] - lat[y1 + x0]) * fx;
      return a + (b - a) * fy;
    };
    // same lattice, wrapped at (wx, wy): creases that tile
    const crease = (x, y, wx, wy) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const x0 = ((xi % wx) + wx) % wx;
      const y0 = (((yi % wy) + wy) % wy) << 8;
      const x1 = (x0 + 1) % wx;
      const y1 = (((yi + 1) % wy + wy) % wy) << 8;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const a = lat[y0 + x0] + (lat[y0 + x1] - lat[y0 + x0]) * sx;
      const b = lat[y1 + x0] + (lat[y1 + x1] - lat[y1 + x0]) * sx;
      return a + (b - a) * sy;
    };
    const wr = pal.wrinkle || 0;
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const draw = [null, null, null].map(() => new Uint8ClampedArray(size * size * 4));
    const TAU = Math.PI * 2;
    const cdx = new Float32Array(9);
    const cdy = new Float32Array(9);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // periodic domain warp -> chipped, non-straight plate borders
        const wu = u + 0.0060 * Math.sin(TAU * (v * 5 + 0.13)) + 0.0035 * Math.sin(TAU * (v * 13 + u * 6));
        const wv = v + 0.0060 * Math.sin(TAU * (u * 5 + 0.41)) + 0.0035 * Math.sin(TAU * (u * 12 - v * 7));
        const gx = wu * n + n;
        const gy = wv * n + n;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        let best = 1e9;
        let bi = 0;
        let bk = 0;
        for (let k = 0; k < 9; k++) {
          const cx = ix + (k % 3) - 1;
          const cy = iy + ((k / 3) | 0) - 1;
          const id = (cy % n) * n + (cx % n);
          const dx = cx + px[id] - gx;
          const dy = cy + py[id] - gy;
          cdx[k] = dx;
          cdy[k] = dy;
          const d = dx * dx + dy * dy;
          if (d < best) { best = d; bi = id; bk = k; }
        }
        // exact distance to the nearest plate border
        let e = 1e9;
        for (let k = 0; k < 9; k++) {
          if (k === bk) continue;
          const ex = cdx[k] - cdx[bk];
          const ey = cdy[k] - cdy[bk];
          const l = Math.sqrt(ex * ex + ey * ey) || 1;
          const d = ((cdx[k] + cdx[bk]) * ex + (cdy[k] + cdy[bk]) * ey) / (2 * l);
          if (d < e) e = d;
        }
        const lx = -cdx[bk];                       // plate-local, + = right
        const ly = -cdy[bk];                       // plate-local, + = tailward
        const fine = noise(u * 256, v * 256);
        const mid = noise(u * 64 + 7, v * 64 + 3);
        const bevel = ss(0.008, 0.072, e);
        const crown = ss(0.05, 0.40, e);
        const kd = (lx - ly * lean[bi]) / 0.050;
        const keel = Math.exp(-kd * kd) * ss(0.06, 0.20, e);
        const worn = ss(0.045, 0.075, e) * (1 - ss(0.075, 0.15, e)); // chipped rim
        const pit = fine < 0.16 ? (0.16 - fine) * 1.6 : 0;
        let h = bevel * lift[bi] * (0.46 + 0.22 * crown + 0.24 * ly + 0.26 * keel)
          + bevel * (0.09 * (mid - 0.5) + 0.05 * (fine - 0.5) - pit * 0.35);
        // old, weathered skin: long creases that run with the muscles
        let fold = 0;
        if (wr) {
          const bx = 3.0 * crease(u * 6, v * 6, 6, 6);
          const by = 2.2 * crease(u * 7 + 0.5, v * 5, 7, 5);
          fold = 1 - ss(0.0, 0.26, Math.abs(2 * crease(u * 34 + bx, v * 11 + by, 34, 11) - 1));
          fold = Math.max(fold, 0.7 * (1 - ss(0.0, 0.22, Math.abs(2 * crease(u * 71 + bx * 1.7, v * 24 + by, 71, 24) - 1))));
          h *= 1 - 0.62 * wr * fold;
        }
        h = Math.max(0, Math.min(1, h));
        const o = (y * size + x) * 4;
        // albedo
        const lit = tone[bi] * (0.76 + 0.66 * h) * (0.90 + 0.20 * mid) * (1 - 0.42 * wr * fold);
        const tk = Math.min(1, tint[bi] * (0.75 + 0.5 * mid));
        const hi = 30 * keel + 24 * worn * (0.4 + mid);
        const R0 = (pal.a[0] + (pal.b[0] - pal.a[0]) * tk) * lit + hi * pal.hi[0];
        const G0 = (pal.a[1] + (pal.b[1] - pal.a[1]) * tk) * lit + hi * pal.hi[1];
        const B0 = (pal.a[2] + (pal.b[2] - pal.a[2]) * tk) * lit + hi * pal.hi[2];
        const cr = 0.35 + 0.65 * ss(0.0, 0.05, e); // AO sinks into the slit
        const A = draw[0];
        A[o] = pal.crev[0] * cr * (1 - bevel) + R0 * bevel;
        A[o + 1] = pal.crev[1] * cr * (1 - bevel) + G0 * bevel;
        A[o + 2] = pal.crev[2] * cr * (1 - bevel) + B0 * bevel;
        A[o + 3] = 255;
        // bump
        const b8 = h * 255;
        const B = draw[1];
        B[o] = B[o + 1] = B[o + 2] = b8;
        B[o + 3] = 255;
        // roughness (0.88 crevice -> 0.42 crown, mottled)
        const pol = Math.max(0, Math.min(1, bevel * (0.62 + 0.38 * crown + 0.25 * keel) - 0.22 * (mid - 0.35) - pit));
        const r8 = (0.90 + pal.rough * 0.3 - (0.46 - pal.rough) * pol) * 255;
        const C = draw[2];
        C[o] = C[o + 1] = C[o + 2] = r8;
        C[o + 3] = 255;
      }
    }
    const put = (data) => makeCanvasTexture(size, (ctx) => {
      if (!ctx.createImageData || !ctx.putImageData) return;
      const img = ctx.createImageData(size, size);
      img.data.set(data);
      ctx.putImageData(img, 0, 0);
    }, 1, 1);
    return { map: put(draw[0]), bump: put(draw[1]), rough: put(draw[2]) };
  }

  // ------------------------------------------------------------------
  // V6 — wing membrane: vessels leave the finger bones (u = 0 / u = 1 edges),
  // bend smoothly toward the trailing edge (v -> 1) and branch; tension folds
  // fan out from the wrist. Albedo + bump replay the same seeded paths.
  // ------------------------------------------------------------------
  const MEMBRANE_VEIN_SEED = 0x46e137;
  function membraneVessels(w, h, style) {
    const rnd = seededRandom(MEMBRANE_VEIN_SEED);
    const X = (u) => u * w;
    const Y = (v) => (1 - v) * h;      // CanvasTexture flipY: v = 0 is the wrist
    // leathery tension folds: wrist -> trailing edge, gently bowed
    for (let i = 0; i < 15; i++) {
      const u0 = (i + 0.5 + (rnd() - 0.5) * 0.7) / 15;
      const bow = (rnd() - 0.5) * 0.10;
      const v0 = 0.02 + rnd() * 0.25;
      const v1 = 0.70 + rnd() * 0.30;
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        pts.push([X(u0 + bow * Math.sin(t * Math.PI) + 0.006 * Math.sin(t * 17 + i)), Y(v0 + (v1 - v0) * t)]);
      }
      style.fold(pts, 0.5 + 0.5 * rnd());
    }
    // cross-tension creases parallel to the scalloped hem
    for (let i = 0; i < 7; i++) {
      const v0 = 0.45 + i * 0.075 + rnd() * 0.03;
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        pts.push([X(0.04 + 0.92 * t), Y(v0 - 0.05 * Math.sin(t * Math.PI) + 0.004 * Math.sin(t * 23 + i * 2))]);
      }
      style.fold(pts, 0.30 + 0.25 * rnd());
    }
    // one curved vessel: heading eases toward `goal`, branches alternate sides
    function vessel(u, v, ang, goal, len, width, depth) {
      const STEP = 0.0085;
      const steps = Math.max(4, Math.round(len / STEP));
      const wob = rnd() * 6.28;
      const pts = [[X(u), Y(v)]];
      let side = rnd() < 0.5 ? -1 : 1;
      let next = 5 + Math.floor(rnd() * 6);
      const kids = [];
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        ang += (goal - ang) * 0.036 + 0.028 * Math.sin(k * 0.42 + wob);
        u += Math.cos(ang) * STEP;
        v += Math.sin(ang) * STEP;
        pts.push([X(u), Y(v)]);
        if (u < -0.02 || u > 1.02 || v > 1.02 || v < 0) break;
        if (depth > 0 && k === next && t < 0.88) {
          kids.push([u, v, ang + side * (0.55 + rnd() * 0.45), ang + side * 0.25, len * (0.60 - 0.30 * t) * (0.8 + 0.4 * rnd()), width * (1 - 0.6 * t) * 0.62]);
          side = -side;
          next += 6 + Math.floor(rnd() * 7);
        }
      }
      style.vessel(pts, width, depth);
      for (const q of kids) vessel(q[0], q[1], q[2], q[3], q[4], q[5], depth - 1);
    }
    for (const e of [0, 1]) {
      const inward = e === 0 ? 0 : Math.PI;
      const turn = e === 0 ? 1 : -1;
      for (let i = 0; i < 9; i++) {
        const v0 = 0.05 + i * 0.098 + rnd() * 0.03;
        vessel(e + (e ? -0.004 : 0.004), v0,
          inward + turn * (0.34 + rnd() * 0.34), Math.PI / 2 - turn * 0.26,
          0.44 + rnd() * 0.24, 10.5 - i * 0.5, 3);
      }
    }
  }
  function strokePath(ctx, pts, color, w0, w1, dx, dy) {
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ox = dx || 0;
    const oy = dy || 0;
    const n = pts.length - 1;
    const CH = 4; // chunked so the width tapers along the path
    for (let k = 0; k < n; k += CH) {
      const e = Math.min(n, k + CH);
      ctx.lineWidth = Math.max(0.6, w0 + (w1 - w0) * (k / n));
      ctx.beginPath();
      ctx.moveTo(pts[k][0] + ox, pts[k][1] + oy);
      for (let q = k + 1; q <= e; q++) ctx.lineTo(pts[q][0] + ox, pts[q][1] + oy);
      ctx.stroke();
    }
  }
  function leatherGrain(ctx, w, h, dark, light, count) {
    const rnd = seededRandom(0x51ee7);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = rnd() < 0.55 ? dark : light;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 10, 3 + rnd() * 26, (rnd() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMembrane(ctx, w) {
    const h = w;
    const grad = ctx.createLinearGradient(0, h, 0, 0); // wrist (bottom) -> hem (top)
    grad.addColorStop(0, '#383620');
    grad.addColorStop(0.45, '#6e6340');
    grad.addColorStop(0.85, '#5f5636');
    grad.addColorStop(1, '#2f2d1b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    leatherGrain(ctx, w, h, 'rgba(54,47,30,0.12)', 'rgba(255,231,148,0.075)', 5200);
    membraneVessels(w, h, {
      fold: (pts, s) => {
        strokePath(ctx, pts, `rgba(55,48,31,${0.16 * s})`, 20, 26);
        strokePath(ctx, pts, `rgba(50,43,28,${0.36 * s})`, 4, 6);
        strokePath(ctx, pts, `rgba(255,227,145,${0.22 * s})`, 3, 4, 6, 0);
      },
      vessel: (pts, width, depth) => {
        if (depth > 0) strokePath(ctx, pts, 'rgba(71,61,39,0.24)', width * 2.3, width * 0.9);
        strokePath(ctx, pts, depth > 1 ? 'rgba(72,63,40,0.52)' : 'rgba(86,74,48,0.36)', width, width * 0.28);
        if (depth > 1) strokePath(ctx, pts, 'rgba(244,212,136,0.34)', width * 0.34, 0.8, -width * 0.14, 0);
      },
    });
    // tough dark skin where the membrane grips the finger bones
    const edge = ctx.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, 'rgba(47,41,26,0.85)');
    edge.addColorStop(0.035, 'rgba(47,41,26,0.42)');
    edge.addColorStop(0.13, 'rgba(47,41,26,0)');
    edge.addColorStop(0.87, 'rgba(47,41,26,0)');
    edge.addColorStop(0.965, 'rgba(47,41,26,0.42)');
    edge.addColorStop(1, 'rgba(47,41,26,0.85)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  }

  function drawMembraneBump(ctx, w) {
    const h = w;
    ctx.fillStyle = '#7a7a7a';
    ctx.fillRect(0, 0, w, h);
    leatherGrain(ctx, w, h, 'rgba(52,52,52,0.12)', 'rgba(200,200,200,0.09)', 5200);
    membraneVessels(w, h, {
      fold: (pts, s) => {
        strokePath(ctx, pts, `rgba(20,20,20,${0.24 * s})`, 22, 28);
        strokePath(ctx, pts, `rgba(8,8,8,${0.62 * s})`, 5, 8);
        strokePath(ctx, pts, `rgba(240,240,240,${0.36 * s})`, 5, 7, 8, 0);
      },
      vessel: (pts, width, depth) => {
        strokePath(ctx, pts, 'rgba(24,24,24,0.42)', width * 2.4, width * 0.9);
        strokePath(ctx, pts, 'rgba(196,196,196,0.85)', width * 1.25, width * 0.4);
        strokePath(ctx, pts, depth > 1 ? 'rgba(255,255,255,0.96)' : 'rgba(236,236,236,0.75)', width * 0.6, width * 0.2);
      },
    });
  }

  // Sails nicked by scorpion bolts and by Viserion's claws: a 3 x 3 atlas with the odd shallow nick in the hem; one
  // tile per scalloped panel (8) + one clean.
  function drawDamage(ctx, w) {
    const rnd = seededRandom(0x46e7);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#000';
    const T = w / 3;
    for (let tile = 0; tile < 8; tile++) {
      const x0 = (tile % 3) * T;
      const yTop = w - (Math.floor(tile / 3) + 1) * T; // hem of the tile (v = 1)
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, yTop, T, T);
      ctx.clip();
      const X = (u) => x0 + (0.01 + 0.98 * u) * T;
      const Y = (v) => yTop + (0.99 - 0.98 * v) * T;
      const tears = rnd() < 0.70 ? 1 : 2;
      for (let i = 0; i < tears; i++) { // hem tears run up toward the wrist
        const u = 0.12 + 0.76 * ((i + 0.2 + 0.6 * rnd()) / tears);
        const depth = 0.018 + 0.046 * rnd() * rnd();
        const half = 0.010 + 0.014 * rnd();
        const lean = (rnd() - 0.5) * 0.05;
        ctx.beginPath();
        ctx.moveTo(X(u - half), Y(1.03));
        const N = 6;
        for (let k = 1; k <= N; k++) ctx.lineTo(X(u - half * (1 - k / N) + lean * (k / N) + (rnd() - 0.5) * 0.010), Y(1 - depth * (k / N)));
        for (let k = N - 1; k >= 0; k--) ctx.lineTo(X(u + half * (1 - k / N) + lean * (k / N) + (rnd() - 0.5) * 0.010), Y(1 - depth * (k / N)));
        ctx.lineTo(X(u + half), Y(1.03));
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Eye: ember iris, radial fibers, dark limbus, vertical slit
  // pupil (u = 0.25 faces local +Z on a SphereGeometry).
  function drawEye(ctx, w) {
    const h = w;
    const rnd = seededRandom(0xe7e);
    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.25;
    const cy = h * 0.5;
    // SphereGeometry spans 2*PI in u but PI in v => halve the x radius
    const RX = w * 0.125;
    const RY = h * 0.25;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(RX, RY);
    const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    g.addColorStop(0, '#fff0b0');
    g.addColorStop(0.30, '#f0b030');
    g.addColorStop(0.62, '#a86210');
    g.addColorStop(0.88, '#2c0a06');
    g.addColorStop(1, '#07090b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 150; i++) {
      const a = rnd() * Math.PI * 2;
      const r0 = 0.20 + rnd() * 0.15;
      const r1 = 0.55 + rnd() * 0.38;
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,232,150,0.40)' : 'rgba(96,50,8,0.42)';
      ctx.lineWidth = 0.012 + rnd() * 0.018;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a + 0.05) * r1, Math.sin(a + 0.05) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = '#020101';
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.13, 0.80, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const bodyPlates = makePlateMaps(2048, 0x68a9f9, 24, 0.80, { a: [0x3c, 0x3f, 0x22], b: [0x6d, 0x6d, 0x3c], crev: [0x17, 0x17, 0x0e], hi: [1.20, 1.12, 0.72], rough: 0.10, wrinkle: 0.40, contrast: 0.50 });
  const headPlates = makePlateMaps(2048, 0x40aaf4, 40, 0.90, { a: [0x5c, 0x5a, 0x30], b: [0xa3, 0x9c, 0x60], crev: [0x20, 0x1f, 0x12], hi: [1.20, 1.12, 0.72], rough: 0.10, wrinkle: 0.58, contrast: 0.52 });
  const membraneMap = makeCanvasTexture(2048, drawMembrane, 1, 1);
  const membraneBump = makeCanvasTexture(2048, drawMembraneBump, 1, 1);
  const damageMap = makeCanvasTexture(1536, drawDamage, 1, 1);
  if (damageMap) damageMap.channel = 1; // sampled through uv1
  const eyeMap = makeCanvasTexture(512, drawEye, 1, 1);

  // Color maps must be tagged sRGB so the green albedo stays true (data maps stay linear)
  for (const t of [bodyPlates.map, headPlates.map, membraneMap, eyeMap]) {
    if (t) t.colorSpace = THREE.SRGBColorSpace;
  }

  // ------------------------------------------------------------------
  // Materials (PBR: metalness 0.22; roughness carried by roughnessMap)
  // ------------------------------------------------------------------
  /** A faint bloom that shows where the light grazes the plates. */
  function bloomed(mat) {
    mat.sheen = 0.18;
    mat.sheenColor = new THREE.Color(VERMAX_META.colors.accent);
    mat.sheenRoughness = 0.46;
    return mat;
  }
  const matScale = bloomed(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(1.05, 1.05, 1.05),
    map: bodyPlates.map,
    bumpMap: bodyPlates.bump,
    bumpScale: 0.26,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 0.92 : VERMAX_META.roughness,
    metalness: VERMAX_META.metalness,
  }));
  // ventral / minor armor: a lighter cut of the SAME plates
  const matScaleBelly = new THREE.MeshStandardMaterial({
    color: new THREE.Color(2.25, 2.00, 1.75),
    map: bodyPlates.map,
    bumpMap: bodyPlates.bump,
    bumpScale: 0.22,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 1.0 : VERMAX_META.roughness,
    metalness: 0.25,
  });
  // finger bones: black-green
  const matFinger = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.85, 0.76, 0.66),
    map: bodyPlates.map,
    bumpMap: bodyPlates.bump,
    bumpScale: 0.24,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 1.0 : VERMAX_META.roughness,
    metalness: 0.35,
  });
  const matScaleHead = bloomed(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(1.05, 1.05, 1.05),
    map: headPlates.map,
    bumpMap: headPlates.bump,
    bumpScale: 0.20,
    roughnessMap: headPlates.rough,
    roughness: headPlates.rough ? 0.90 : VERMAX_META.roughness,
    metalness: VERMAX_META.metalness,
  }));
  if (!bodyPlates.map) {
    // no-canvas fallback (tests / workers): keep the green identity
    matScale.color.setHex(VERMAX_META.colors.primary);
    matScaleBelly.color.setHex(VERMAX_META.colors.accent);
    matFinger.color.setHex(0x2a3420);
    matScaleHead.color.setHex(VERMAX_META.colors.primary);
  }
  // skin is never pitch black in its own shadow: a trace of bounced light keeps
  // the throat and the chest readable from the front
  for (const [m, maps, k] of [[matScale, bodyPlates, 0.05], [matScaleBelly, bodyPlates, 0.12], [matScaleHead, headPlates, 0.05]]) {
    if (!maps.map) continue;
    m.emissive.setHex(0xffffff);
    m.emissiveMap = maps.map;
    m.emissiveIntensity = k;
  }
  // the one-piece hide: same plates, tinted per vertex (back, flanks, belly, markings)
  const matHide = matScale.clone();
  matHide.vertexColors = true;
  // the head is tinted per vertex: black-green in the folds, pale on the ridges
  const matHead = matScaleHead.clone();
  matHead.vertexColors = true;
  const matGular = matScale.clone(); // throat skin of the jaw
  const matMembrane = new THREE.MeshPhysicalMaterial({
    color: membraneMap ? 0xffffff : VERMAX_META.colors.membrane,
    map: membraneMap || null,
    bumpMap: membraneBump || null,
    bumpScale: 0.16,
    roughness: 0.58,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaMap: damageMap || null,
    alphaTest: damageMap ? 0.5 : 0,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xd8b080),
    sheenRoughness: 0.42,
    // thin skin never goes black in its own shadow
    emissive: 0xffffff,
    emissiveMap: membraneMap || null,
    emissiveIntensity: membraneMap ? 0.10 : 0,
  });
  // TRANSLUCENCY: sunlight that strikes the far side of a sail comes through it,
  // lightest at the thin middle, dark where the skin is thicker.
  // THE TWO SIDES: the skin on the underside of the sail has a colour of its own.
  const twoSided = (mat, dorsal) => {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if ((gl_FrontFacing ? 1.0 : -1.0) * ${dorsal.toFixed(1)} < 0.0) diffuseColor.rgb = dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11)) * vec3(1.62, 0.78, 0.46);`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {
        vec3 thru = mix(vec3(1.70, 0.78, 0.40), vec3(2.40, 1.05, 0.50), smoothstep(0.04, 0.20, diffuseColor.g));
        for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
          float back = saturate(dot(-normal, directionalLights[i].direction));
          reflectedLight.directDiffuse += directionalLights[i].color * diffuseColor.rgb * thru * (1.35 * back * RECIPROCAL_PI);
        }
      }
      #endif`);
  };
  mat.customProgramCacheKey = () => 'vermax-membrane' + dorsal;
  return mat;
  };
  const matMembraneFlip = twoSided(matMembrane.clone(), -1); // panels whose front face looks down
  twoSided(matMembrane, 1);
  const matHorn = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.50,
    metalness: 0.06,
    clearcoat: 0.20,
    clearcoatRoughness: 0.45,
  });
  // V6 — battle-worn ivory: stained root -> worn tip lives in vertex colors
  const matTooth = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.28,
  });
  const matClaw = new THREE.MeshPhysicalMaterial({
    color: 0x241c14,
    roughness: 0.36,
    metalness: 0.10,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0x080302,
    emissive: 0xffffff,
    emissiveMap: eyeMap || null,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.0,
  });
  if (!eyeMap) matEye.emissive.setHex(VERMAX_META.colors.eye);
  // V6 — wet fleshy mouth lining (palate vault / jaw floor / cheeks)
  const matMouth = new THREE.MeshPhysicalMaterial({
    color: 0x431a16,
    emissive: 0x6a1a08, // lit from below by his fire, see update()
    emissiveIntensity: 0,
    roughness: 0.80,
    metalness: 0.0,
    side: THREE.DoubleSide,
    clearcoat: 0.0,
    specularIntensity: 0.18, // no blue-white glare from light grazing the wet floor of the mouth
    clearcoatRoughness: 0.60,
  });
  const matTongue = new THREE.MeshPhysicalMaterial({
    color: 0x5a2a24,
    roughness: 0.60,
    metalness: 0.0,
    clearcoat: 0.0,
    specularIntensity: 0.18,
    clearcoatRoughness: 0.34,
  });
  const matNostril = new THREE.MeshStandardMaterial({ color: 0x050304, roughness: 0.9, metalness: 0.0 });
  // V4 — wet glossy corneal glass dome over each fiery slit eye
  const matCornea = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.12,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });
  // V6 — hair-thin wet saliva filaments (only visible with the jaw wide open)
  const matSaliva = new THREE.MeshPhysicalMaterial({
    color: 0xd8cfc0,
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });
  matSaliva.name = 'saliva';
  // Pharynx: unlit BackSide wall whose vertex colors run from
  // black at the fauces to ember-orange deep in the gullet, so the glow sits
  // DEEP inside instead of reading as a flat orange disc behind the teeth.
  const matPharynx = new THREE.MeshBasicMaterial({
    color: 0x000000,
    vertexColors: true,
    side: THREE.BackSide,
  });
  // the propatagial tendon: skin drawn tight over a cord
  const matTendon = new THREE.MeshStandardMaterial({ color: 0x54502e, roughness: 0.66, metalness: 0.04 });
  // V4 — keratin claw-sheath collars (glossy dark keratin)
  const matKeratin = new THREE.MeshPhysicalMaterial({
    color: 0x3c2c1e,
    roughness: 0.34,
    metalness: 0.20,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  // faceted armor plates (vertex colors: dark edge + pale keel)
  const matOsteoderm = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    bumpMap: bodyPlates.bump,     // hairline cracks + pitting on every plate
    bumpScale: 0.22,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 1.0 : 0.42,
    metalness: 0.14,
  });
  // faceted dermal thorns / dorsal fins: black-green root, bone tip
  const matThorn = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.50,
    metalness: 0.16,
  });
  // V6 — wet dark gums
  const matFin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.0, side: THREE.DoubleSide });
  const matGum = new THREE.MeshPhysicalMaterial({
    color: 0x4a1c1a,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
  });
  // thickened hem along the scalloped wing borders (torn with the membrane)
  const matWingEdge = new THREE.MeshStandardMaterial({
    color: 0x3a3420,
    roughness: 0.62,
    metalness: 0.05,
    side: THREE.DoubleSide,
    alphaMap: damageMap || null,
    alphaTest: damageMap ? 0.5 : 0,
  });
  // ------------------------------------------------------------------
  // Geometry helpers (closures over the passed-in THREE)
  // ------------------------------------------------------------------
  const _up = new THREE.Vector3(0, 1, 0);
  const _v1 = new THREE.Vector3();

  function dAng(a, target) {
    return Math.atan2(Math.sin(a - target), Math.cos(a - target));
  }

  /**
   * Non-elliptical sculpted cross-section point for a ring at angle a.
   * ring: { z, cx, cy, rx, ry, ridge, keel, rib, scap, sq }
   *  - ridge: raised/pinched dorsal spine ridge (top)
   *  - keel:  pronounced ventral sternum keel (bottom)
   *  - rib:   broad muscular ribcage flank bulge (sides)
   *  - scap:  sculpted scapulae blend (upper sides)
   *  - sq:    superellipse angularity (1 = ellipse, <1 = boxy/angular)
   *  - vee:    V6 deep-chest taper (lower half narrows toward the keel)
   *  - tendon: V6 twin longitudinal lateral neck tendon cords
   *  - vault:  V6 concave underside (upper jaw: arched palate)
   *  - trough: V6 concave top (lower jaw: tongue bed)
   */
  function sculptedCross(ring, a) {
    const k = ring.sq || 1;
    const c = Math.cos(a);
    const s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), k) * ring.rx;
    let y = Math.sign(s) * Math.pow(Math.abs(s), k) * ring.ry;

    if (ring.ridge) {
      const dTop = dAng(a, Math.PI / 2);
      const g = Math.exp(-(dTop / 0.5) * (dTop / 0.5));
      y += ring.ridge * g;                       // raised spine ridge
      const dSide = Math.abs(Math.abs(dTop) - 0.55);
      const g2 = Math.exp(-(dSide / 0.35) * (dSide / 0.35));
      x *= 1 - 0.14 * g2;                        // pinch below the ridge
    }
    if (ring.keel) {
      const dBot = dAng(a, -Math.PI / 2);
      const g = Math.exp(-(dBot / 0.45) * (dBot / 0.45));
      y -= ring.keel * g;                        // ventral sternum keel
    }
    if (ring.rib) {
      const dL = dAng(a, Math.PI);
      const dR = dAng(a, 0);
      const g = Math.exp(-(dL / 0.55) * (dL / 0.55)) + Math.exp(-(dR / 0.55) * (dR / 0.55));
      x *= 1 + ring.rib * g * 0.5;
    }
    if (ring.scap) {
      const d1 = dAng(a, Math.PI * 0.74);
      const d2 = dAng(a, Math.PI * 0.26);
      const g = Math.exp(-(d1 / 0.42) * (d1 / 0.42)) + Math.exp(-(d2 / 0.42) * (d2 / 0.42));
      const r = 1 + ring.scap * g * 0.5;
      x *= r;
      y *= r;
    }
    if (ring.vee && s < 0) x *= 1 - ring.vee * Math.pow(-s, 1.3);
    if (ring.tendon) {
      const d = Math.abs(dAng(a, Math.PI / 2));
      const g1 = (d - 1.12) / 0.17;
      const g2 = (d - 1.72) / 0.19;
      const r = 1 + ring.tendon * (Math.exp(-g1 * g1) + 0.85 * Math.exp(-g2 * g2));
      x *= r;
      y *= r;
    }
    if (ring.vault) {
      const d = dAng(a, -Math.PI / 2) / 0.52;
      y += ring.vault * Math.exp(-d * d);
    }
    if (ring.trough) {
      const d = dAng(a, Math.PI / 2) / 0.58;
      y -= ring.trough * Math.exp(-d * d);
    }
    return { x, y };
  }

  // V5.1 — Catmull-Rom ring interpolation shared by the subdivided lofts and
  // the surface queries that seat thorns on them (z stays linear/monotone).
  const RING_KEYS = ['cx', 'cy', 'rx', 'ry', 'ridge', 'keel', 'rib', 'scap', 'sq', 'vee', 'tendon', 'vault', 'trough'];
  function ringVal(r, k) {
    if (r[k] !== undefined) return r[k];
    return k === 'sq' ? 1 : 0;
  }
  function ringBetween(rings, i, t) {
    const n = rings.length;
    const p1 = rings[i];
    const p2 = rings[Math.min(n - 1, i + 1)];
    const out = { z: p1.z + (p2.z - p1.z) * t };
    const t2 = t * t;
    const t3 = t2 * t;
    for (const k of RING_KEYS) {
      const v1 = ringVal(p1, k);
      const v2 = ringVal(p2, k);
      const v0 = i > 0 ? ringVal(rings[i - 1], k) : 2 * v1 - v2;
      const v3 = i + 2 < n ? ringVal(rings[i + 2], k) : 2 * v2 - v1;
      out[k] = 0.5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
    }
    out.rx = Math.max(0.01, out.rx);
    out.ry = Math.max(0.01, out.ry);
    for (const k of ['ridge', 'keel', 'rib', 'scap', 'vee', 'tendon', 'vault', 'trough']) out[k] = Math.max(0, out[k]);
    return out;
  }
  function ringAtZ(rings, z) {
    const n = rings.length;
    for (let i = 0; i < n - 1; i++) {
      const a = rings[i].z;
      const b = rings[i + 1].z;
      if ((z - a) * (z - b) <= 0) return ringBetween(rings, i, (z - a) / ((b - a) || 1));
    }
    return Math.abs(z - rings[0].z) < Math.abs(z - rings[n - 1].z)
      ? ringBetween(rings, 0, 0)
      : ringBetween(rings, n - 2, 1);
  }
  /**
   * Point + true 3D outward normal on a (subdivided) loft at (z, angle a).
   * The normal includes the loft's taper along z (a tapering chest tilts its
   * normal forward), so raked thorns never dip into the skin.
   */
  const _lsA = new THREE.Vector3();
  const _lsB = new THREE.Vector3();
  const _lsTa = new THREE.Vector3();
  const _lsTz = new THREE.Vector3();
  function loftPoint(rings, z, a, out) {
    const r = ringAtZ(rings, z);
    const p = sculptedCross(r, a);
    return out.set(r.cx + p.x, r.cy + p.y, z);
  }
  function loftSurface(rings, z, a, outP, outN) {
    loftPoint(rings, z, a, outP);
    _lsTa.subVectors(loftPoint(rings, z, a + 0.01, _lsA), loftPoint(rings, z, a - 0.01, _lsB));
    _lsTz.subVectors(loftPoint(rings, z + 0.02, a, _lsA), loftPoint(rings, z - 0.02, a, _lsB));
    outN.crossVectors(_lsTa, _lsTz).normalize();
    // orient outward: CCW sweep => in-plane outward is (Ta.y, -Ta.x)
    if (outN.x * _lsTa.y - outN.y * _lsTa.x < 0) outN.negate();
    return outP;
  }

  /** V5.1 — average the duplicated u-seam column normals of a grid geometry. */
  const _seamN = new THREE.Vector3();
  function weldSeamNormals(geo) {
    const g = geo.userData.grid;
    const nrm = geo.attributes.normal;
    if (!g || !nrm) return geo;
    for (let r = 0; r < g.rows; r++) {
      const a = r * g.stride;
      const b = a + g.stride - 1;
      _seamN.set(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize();
      nrm.setXYZ(a, _seamN.x, _seamN.y, _seamN.z);
      nrm.setXYZ(b, _seamN.x, _seamN.y, _seamN.z);
    }
    nrm.needsUpdate = true;
    return geo;
  }

  /**
   * V6 — surface-metric UVs: `uRep` whole plate tiles wrap the girth (so the
   * u seam is invisible) and v advances with the LOCAL circumference, keeping
   * the armor plates isotropic on a 2.3 m chest and on the tail whip alike.
   */
  const PLATE_TILE = 3.7; // du per 9-plate texture tile (smaller plates read as a bigger animal)
  function plateRepeat(meanGirth) { return Math.max(1, Math.round(meanGirth / PLATE_TILE)); }

  /**
   * Lofted sculpted body from a list of rings (V5.1: either +Z or -Z order,
   * optional Catmull-Rom subdivision `subdiv` rows per span).
   * geometry.userData.grid = { stride, rows, axial[] } feeds craggyDisplace().
   */
  function sculptedLoft(rings, radialSegs, capStart, capEnd, subdiv, uRepeat) {
    const rs = radialSegs || 24;
    const sd = Math.max(1, Math.round(subdiv || 1));
    let src = rings;
    if (sd > 1) {
      src = [];
      for (let i = 0; i < rings.length - 1; i++) {
        for (let k = 0; k < sd; k++) src.push(ringBetween(rings, i, k / sd));
      }
      src.push(ringBetween(rings, rings.length - 2, 1));
    }
    const positions = [];
    const uvs = [];
    const indices = [];
    const n = src.length;
    const axial = [];
    let acc = 0;
    let vAcc = 0;
    const girth = (r) => Math.PI * (r.rx + r.ry);
    let mean = 0;
    for (const r of src) mean += girth(r) / n;
    const uRep = uRepeat || plateRepeat(mean);
    for (let i = 0; i < n; i++) {
      const r = src[i];
      if (i > 0) {
        const dz = Math.abs(r.z - src[i - 1].z);
        acc += dz;
        vAcc += dz * uRep / Math.max(0.6, girth(r));
      }
      axial.push(acc);
      for (let j = 0; j <= rs; j++) {
        const t = j / rs;
        const a = t * Math.PI * 2;
        const p = sculptedCross(r, a);
        positions.push(r.cx + p.x, r.cy + p.y, r.z);
        uvs.push(t * uRep, vAcc);
      }
    }
    // V4 winding audit: rings ordered +Z and swept CCW in XY => outward order
    // is (a, a+1, b) / (b, a+1, b+1). V5.1 audit: rings ordered -Z (all tail
    // segments) flip that, so their faces used to point INTO the tail.
    const fwd = src[n - 1].z >= src[0].z;
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < rs; j++) {
        const a = i * (rs + 1) + j;
        const b = a + rs + 1;
        if (fwd) indices.push(a, a + 1, b, b, a + 1, b + 1);
        else indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    if (capStart) {
      const r0 = src[0];
      const ci = positions.length / 3;
      positions.push(r0.cx, r0.cy, r0.z);
      uvs.push(0.5, 0);
      for (let j = 0; j < rs; j++) {
        if (fwd) indices.push(ci, j + 1, j);
        else indices.push(ci, j, j + 1);
      }
    }
    if (capEnd) {
      const rN = src[n - 1];
      const start = (n - 1) * (rs + 1);
      const ci = positions.length / 3;
      positions.push(rN.cx, rN.cy, rN.z);
      uvs.push(0.5, vAcc);
      for (let j = 0; j < rs; j++) {
        if (fwd) indices.push(ci, start + j, start + j + 1);
        else indices.push(ci, start + j + 1, start + j);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.userData.grid = { stride: rs + 1, rows: n, axial };
    geo.computeVertexNormals();
    weldSeamNormals(geo);
    return geo;
  }

  // ------------------------------------------------------------------
  // V5.1 — Deterministic craggy reptilian hide (seam-safe)
  // ------------------------------------------------------------------
  function hash3i(x, y, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }
  /** Smooth trilinear 3D value noise in [-1, 1]. */
  function valueNoise3(x, y, z) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const xf = x - xi;
    const yf = y - yi;
    const zf = z - zi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const w = zf * zf * (3 - 2 * zf);
    const l = (a, b, t) => a + (b - a) * t;
    const x00 = l(hash3i(xi, yi, zi), hash3i(xi + 1, yi, zi), u);
    const x10 = l(hash3i(xi, yi + 1, zi), hash3i(xi + 1, yi + 1, zi), u);
    const x01 = l(hash3i(xi, yi, zi + 1), hash3i(xi + 1, yi, zi + 1), u);
    const x11 = l(hash3i(xi, yi + 1, zi + 1), hash3i(xi + 1, yi + 1, zi + 1), u);
    return l(l(x00, x10, v), l(x01, x11, v), w) * 2 - 1;
  }
  /** 3-octave fBm + ridged crags + trigonometric muscle lumps, ~[-1, 1]. */
  function craggyNoise(x, y, z) {
    let sum = 0;
    let amp = 1;
    let f = 1;
    let norm = 0;
    for (let o = 0; o < 3; o++) {
      sum += amp * valueNoise3(x * f + o * 19.1, y * f + o * 7.3, z * f + o * 11.7);
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    const fbm = (sum / norm) * 1.7;
    const ridged = 1 - 2 * Math.abs(valueNoise3(x * 2.7 + 31.4, y * 2.7 + 8.2, z * 2.7 + 3.9));
    const lumps = Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.3) * Math.sin(y * 1.1 + z * 0.8);
    return Math.max(-1, Math.min(1, 0.55 * fbm + 0.25 * ridged + 0.20 * lumps));
  }
  /**
   * Seam-safe organic cragginess along outward vertex normals.
   *  amp  : peak displacement (m)   freq : noise frequency (1/m)
   *  seamFadeLen : smoothstep fade length (m) from BOTH grid ends — the end
   *                rings stay exactly where V4 had them, so telescoping
   *                collars / joints never crack, pinch or gap in any pose.
   *  fadeStartOffset : extra undisplaced length at the start (neck root skirt)
   * Belly-facing vertices (ny < -0.6) get 35 % so ventral scutes stay seated.
   */
  function craggyDisplace(geo, amp, freq, seamFadeLen = 0.6, fadeStartOffset = 0) {
    const g = geo.userData.grid;
    if (!g) return geo;
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const ax = g.axial;
    const a0 = ax[0];
    const a1 = ax[g.rows - 1];
    const L = Math.max(1e-3, seamFadeLen);
    const ss = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
    for (let r = 0; r < g.rows; r++) {
      const taper = ss((ax[r] - a0 - fadeStartOffset) / L) * ss((a1 - ax[r]) / L);
      if (taper <= 0) continue;
      for (let j = 0; j < g.stride; j++) {
        const v = r * g.stride + j;
        const x = pos.getX(v);
        const y = pos.getY(v);
        const z = pos.getZ(v);
        const nx = nrm.getX(v);
        const ny = nrm.getY(v);
        const nz = nrm.getZ(v);
        const ventral = ny < -0.6 ? 0.35 : 1;
        const d = amp * taper * ventral * craggyNoise(x * freq + 17.3, y * freq + 5.1, z * freq + 9.7);
        pos.setXYZ(v, x + nx * d, y + ny * d, z + nz * d);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals(); // recompute outward normals after displacement
    weldSeamNormals(geo);
    return geo;
  }

  // ------------------------------------------------------------------
  // V5.1 — dermal thorn anchors: filled while the skeleton is built, then
  // consumed by the `dermalThorns` InstancedMesh (re-derived every frame from
  // the anchor bone, so thorns ride idle/fly/roar/attack with zero drift).
  // ------------------------------------------------------------------
  const thornAnchors = [];
  const darkThorns = new Set(); // indices of the dark blades along the finger bones
  const THORN_BACK = new THREE.Vector3(0, 0, -1);
  const _thY = new THREE.Vector3();
  const _thZ = new THREE.Vector3();
  const _thX = new THREE.Vector3();
  const _thP = new THREE.Vector3();
  const _thS = new THREE.Vector3();
  const _thBasis = new THREE.Matrix4();
  const _thQ = new THREE.Quaternion();
  const _thRake = new THREE.Quaternion();
  const _thAxisX = new THREE.Vector3(1, 0, 0);
  /**
   * anchor: bone group; pos/normal in its local space; height (m);
   * rake: backward lean (rad) toward `sweep` (default local -Z).
   * wx / wz: optional width / fore-aft stretch (dorsal fins are thin and long).
   * The base is sunk below the surface so craggy relief never floats it.
   */
  function addThorn(anchor, pos, normal, height, rake, sweep, wx, wz) {
    _thY.copy(normal).normalize();
    const sw = sweep || THORN_BACK;
    _thZ.copy(sw).addScaledVector(_thY, -sw.dot(_thY));
    if (_thZ.lengthSq() < 1e-6) {
      _thZ.set(0, Math.abs(_thY.y) < 0.9 ? 1 : 0, Math.abs(_thY.y) < 0.9 ? 0 : -1);
      _thZ.addScaledVector(_thY, -_thZ.dot(_thY));
    }
    _thZ.normalize();
    _thX.crossVectors(_thY, _thZ).normalize();
    _thBasis.makeBasis(_thX, _thY, _thZ);
    _thQ.setFromRotationMatrix(_thBasis);
    _thQ.multiply(_thRake.setFromAxisAngle(_thAxisX, rake));
    _thP.copy(pos).addScaledVector(_thY, -(0.035 + 0.08 * height));
    thornAnchors.push(bindAnchor(anchor, pos.z, new THREE.Matrix4().compose(_thP, _thQ, _thS.set(height * (wx || 1), height, height * (wz || 1)))));
  }
  /** Seat `count` thorns along a CatmullRom limb curve (matches tubeAlongCurve). */
  function thornsAlongCurve(anchor, pts, radiusFn, t0, t1, count, dirs, hFn, rake) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone()), false, 'catmullrom', 0.5);
    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    for (let k = 0; k < count; k++) {
      const t = t0 + (t1 - t0) * (count > 1 ? k / (count - 1) : 0.5);
      curve.getPointAt(t, P);
      curve.getTangentAt(t, T);
      const dir = dirs[k % dirs.length];
      N.copy(dir).addScaledVector(T, -dir.dot(T)).normalize();
      P.addScaledVector(N, radiusFn(t));
      addThorn(anchor, P, N, hFn(t, k), rake);
    }
  }

  /**
   * Tapered tube along a CatmullRomCurve3 with per-t radius and optional
   * per-t vertex color (used for ridged horns with worn tips, fangs, talons).
   */
  function tubeAlongCurve(points, radiusFn, tubularSegs, radialSegs, colorFn, capStart, capEnd, flute) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone()), false, 'catmullrom', 0.5);
    const tub = tubularSegs || 16;
    const rad = radialSegs || 8;
    const frames = curve.computeFrenetFrames(tub, false);
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const axial = [];
    const col = new THREE.Color();
    const prevP = new THREE.Vector3();
    let acc = 0;
    let vAcc = 0;
    let mean = 0;
    for (let i = 0; i <= tub; i++) mean += Math.PI * 2 * radiusFn(i / tub) / (tub + 1);
    const uRep = plateRepeat(mean);
    for (let i = 0; i <= tub; i++) {
      const t = i / tub;
      // V5.1 — arc-length sampling to match computeFrenetFrames (which is
      // arc-length based); V4's getPoint(t) tilted rings on short thick
      // tubes (fangs) until neighbouring rings folded into inverted faces.
      const P = curve.getPointAt(t);
      const seg = i > 0 ? P.distanceTo(prevP) : 0;
      acc += seg;
      prevP.copy(P);
      axial.push(acc);
      const r = radiusFn(t);
      vAcc += seg * uRep / Math.max(0.6, Math.PI * 2 * r);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      if (colorFn) colorFn(t, col);
      for (let j = 0; j <= rad; j++) {
        const ang = (j / rad) * Math.PI * 2;
        // V6 — optional longitudinal fluting: carved keratin grooves on horns
        const fl = flute ? 1 + flute.amp * (1 - t) * Math.cos(ang * flute.n) : 1;
        const cx = Math.cos(ang) * fl;
        const sy = Math.sin(ang) * fl;
        positions.push(
          P.x + (N.x * cx + B.x * sy) * r,
          P.y + (N.y * cx + B.y * sy) * r,
          P.z + (N.z * cx + B.z * sy) * r
        );
        uvs.push((j / rad) * uRep, vAcc);
        if (colorFn) colors.push(col.r, col.g, col.b);
      }
    }
    for (let i = 0; i < tub; i++) {
      for (let j = 0; j < rad; j++) {
        const a = i * (rad + 1) + j;
        const b = a + rad + 1;
        // V4 winding audit: Frenet frames give B = T x N, so the ring sweep is
        // CCW about the tangent; (a, a+1, b) faces strictly outward.
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    if (capStart) {
      const P0 = curve.getPointAt(0);
      const ci = positions.length / 3;
      positions.push(P0.x, P0.y, P0.z);
      uvs.push(0, 0);
      if (colorFn) { colorFn(0, col); colors.push(col.r, col.g, col.b); }
      for (let j = 0; j < rad; j++) indices.push(ci, j + 1, j);
    }
    if (capEnd) {
      const P1 = curve.getPointAt(1);
      const start = tub * (rad + 1);
      const ci = positions.length / 3;
      positions.push(P1.x, P1.y, P1.z);
      uvs.push(1, 0);
      if (colorFn) { colorFn(1, col); colors.push(col.r, col.g, col.b); }
      for (let j = 0; j < rad; j++) indices.push(ci, start + j, start + j + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.userData.grid = { stride: rad + 1, rows: tub + 1, axial };
    geo.computeVertexNormals();
    weldSeamNormals(geo);
    return geo;
  }

  /** Small cone spike (osteoderms, nostril ridges, frills). */
  function spike(pos, dir, r, h, mat, radial) {
    _v1.copy(dir).normalize();
    const geo = new THREE.ConeGeometry(r, h, radial || 7, 1, false);
    geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.quaternion.setFromUnitVectors(_up, _v1);
    return mesh;
  }  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  /** Smooth piecewise profile through [t, value] knots. */
  function profile(knots, t) {
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[i];
      const b = knots[i + 1];
      if (t <= b[0]) {
        const k = Math.max(0, Math.min(1, (t - a[0]) / ((b[0] - a[0]) || 1)));
        return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k);
      }
    }
    return knots[knots.length - 1][1];
  }

  // ------------------------------------------------------------------
  // V6 — anatomical stamps: soft muscle / bone volumes pressed into a loft
  // along its normals. stamp = { a, b?, r, amp } (capsule a-b, radius r).
  // Defined on +X and mirrored through |x|, so both flanks match exactly.
  // ------------------------------------------------------------------
  function stampAmount(stamps, x, y, z) {
    const px = Math.abs(x);
    let sum = 0;
    for (const s of stamps) {
      const a = s.a;
      let dx = px - a[0];
      let dy = y - a[1];
      let dz = z - a[2];
      if (s.b) {
        const ex = s.b[0] - a[0];
        const ey = s.b[1] - a[1];
        const ez = s.b[2] - a[2];
        const t = Math.max(0, Math.min(1, (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez)));
        dx -= ex * t;
        dy -= ey * t;
        dz -= ez * t;
      }
      const q = (dx * dx + dy * dy + dz * dz) / (s.r * s.r);
      if (q < 1) sum += s.amp * (1 - q) * (1 - q);
    }
    return sum;
  }
  function applyStamps(geo, stamps) {
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const g = geo.userData.grid;
    const count = g.rows * g.stride;
    for (let v = 0; v < count; v++) {
      const x = pos.getX(v);
      const y = pos.getY(v);
      const z = pos.getZ(v);
      const d = stampAmount(stamps, x, y, z);
      if (d !== 0) pos.setXYZ(v, x + nrm.getX(v) * d, y + nrm.getY(v) * d, z + nrm.getZ(v) * d);
    }
    geo.computeVertexNormals();
    return weldSeamNormals(geo);
  }
  /** loftSurface() that also rides the stamped muscle relief. */
  function stampedSurface(rings, stamps, z, a, P, N) {
    loftSurface(rings, z, a, P, N);
    return P.addScaledVector(N, stampAmount(stamps, P.x, P.y, P.z));
  }
  /** Re-sample coarse rings to an even axial step (dense, isotropic quads). */
  function denseRings(rings, step) {
    const out = [];
    for (let i = 0; i < rings.length - 1; i++) {
      const n = Math.max(1, Math.round(Math.abs(rings[i + 1].z - rings[i].z) / step));
      for (let k = 0; k < n; k++) out.push(ringBetween(rings, i, k / n));
    }
    out.push(ringBetween(rings, rings.length - 2, 1));
    return out;
  }

  /**
   * V6 — continuous limb loft: ONE skin from hip to foot with elliptical
   * stations { p, rx (lateral), rz (fore-aft) } and a muscle shape function
   * shape(t, a) (a = 0 lateral +X, PI/2 forward). No joint seams to pinch.
   */
  function limbSampler(stations, shape) {
    const curve = new THREE.CatmullRomCurve3(stations.map((s) => s.p.clone()), false, 'catmullrom', 0.5);
    const rings = stations.map((s, i) => ({ z: i, rx: s.rx, ry: s.rz }));
    const T = new THREE.Vector3();
    const X = new THREE.Vector3();
    const F = new THREE.Vector3();
    return (t, a, P, N) => {
      const u = Math.max(0, Math.min(1, t));
      // section planes follow a smoothed tangent, so neighbouring rings never
      // cross on the inside of the knee / hock bend (no fold, no pinch)
      curve.getPoint(Math.min(1, u + 0.13), T).sub(curve.getPoint(Math.max(0, u - 0.13), P)).normalize();
      curve.getPoint(u, P);
      X.set(1, 0, 0).addScaledVector(T, -T.x).normalize();
      F.crossVectors(T, X).normalize();
      const r = ringAtZ(rings, u * (stations.length - 1));
      const k = shape ? shape(u, a) : 1;
      N.set(0, 0, 0).addScaledVector(X, Math.cos(a) * r.rx * k).addScaledVector(F, Math.sin(a) * r.ry * k);
      P.add(N);
      // ellipse gradient = outward normal of the un-shaped section
      N.set(0, 0, 0).addScaledVector(X, Math.cos(a) / r.rx).addScaledVector(F, Math.sin(a) / r.ry).normalize();
      return P;
    };
  }
  function limbLoft(sample, rows, rad, uRep) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const axial = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const C = new THREE.Vector3();
    const prev = new THREE.Vector3();
    let acc = 0;
    let vAcc = 0;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const row = [];
      C.set(0, 0, 0);
      let girth = 0;
      for (let j = 0; j <= rad; j++) {
        sample(t, (j / rad) * Math.PI * 2, P, N);
        if (j > 0) girth += Math.hypot(P.x - row[row.length - 3], P.y - row[row.length - 2], P.z - row[row.length - 1]);
        row.push(P.x, P.y, P.z);
        if (j < rad) C.addScaledVector(P, 1 / rad);
      }
      const seg = i > 0 ? C.distanceTo(prev) : 0;
      prev.copy(C);
      acc += seg;
      vAcc += seg * uRep / Math.max(0.6, girth);
      axial.push(acc);
      for (const q of row) positions.push(q);
      for (let j = 0; j <= rad; j++) uvs.push((j / rad) * uRep, vAcc);
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < rad; j++) {
        const a = i * (rad + 1) + j;
        const b = a + rad + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1); // X x F = T => CCW about T
      }
    }
    for (const end of [0, 1]) { // closed caps
      const start = end ? rows * (rad + 1) : 0;
      const ci = positions.length / 3;
      C.set(0, 0, 0);
      for (let j = 0; j < rad; j++) C.add(P.fromArray(positions, (start + j) * 3));
      C.multiplyScalar(1 / rad);
      positions.push(C.x, C.y, C.z);
      uvs.push(0.5, end ? vAcc : 0);
      for (let j = 0; j < rad; j++) {
        if (end) indices.push(ci, start + j, start + j + 1);
        else indices.push(ci, start + j + 1, start + j);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.userData.grid = { stride: rad + 1, rows: rows + 1, axial };
    geo.computeVertexNormals();
    return weldSeamNormals(geo);
  }

  /** Merge indexed geometries that share the position / uv layout. */
  function mergeGeos(geos) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (const g of geos) {
      const off = positions.length / 3;
      for (const q of g.attributes.position.array) positions.push(q);
      for (const q of g.attributes.uv.array) uvs.push(q);
      for (const q of g.index.array) indices.push(q + off);
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // ------------------------------------------------------------------
  // Root & pivot hierarchy
  // ------------------------------------------------------------------
  const group = new THREE.Group();
  group.name = 'vermax_root';
  // design units -> meters. Scaled at the very end of the build, so every rest
  // pose, skin bind and surface query below lives in plain design units.
  const rig = new THREE.Group();
  rig.name = 'vermax_rig';
  group.add(rig);

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'bodyPivot';
  rig.add(bodyPivot);

  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'torsoGroup';
  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = 'pelvisGroup';
  const neckRoot = new THREE.Group();
  neckRoot.name = 'neckRoot';
  const tailRoot = new THREE.Group();
  tailRoot.name = 'tailRoot';
  const leftLegPivot = new THREE.Group();
  leftLegPivot.name = 'leftLegPivot';
  const rightLegPivot = new THREE.Group();
  rightLegPivot.name = 'rightLegPivot';
  const leftWingPivot = new THREE.Group();
  leftWingPivot.name = 'leftWingPivot';
  const rightWingPivot = new THREE.Group();
  rightWingPivot.name = 'rightWingPivot';

  bodyPivot.add(torsoGroup, pelvisGroup, leftLegPivot, rightLegPivot, tailRoot, neckRoot);
  torsoGroup.add(leftWingPivot, rightWingPivot);

  // ------------------------------------------------------------------
  // Debug bounds box (options.debugBounds): [55, 10.5, 36] m, bottom y = 0
  // ------------------------------------------------------------------
  if (opts.debugBounds) {
    const boundsGeo = new THREE.BoxGeometry(VERMAX_META.wingspan_m, VERMAX_META.height_m, VERMAX_META.length_m);
    const edges = new THREE.EdgesGeometry(boundsGeo);
    boundsGeo.dispose();
    const boundsMat = new THREE.LineBasicMaterial({ color: 0x33ff66, transparent: true, opacity: 0.4 });
    const bounds = new THREE.LineSegments(edges, boundsMat);
    bounds.name = 'debugBounds';
    bounds.position.set(0, VERMAX_META.height_m / 2, 0);
    group.add(bounds);
  }

  // ------------------------------------------------------------------
  // V6 — SPINE RIG. One continuous hide runs tail tip -> pelvis -> chest ->
  // neck -> skull base and is skinned over the articulated pivots, so there
  // is no collar, step or gap anywhere: the skin itself bends.
  //
  // "Rest space" = bodyPivot space with the spine dead straight along Z. All
  // spine lofts, ventral plates, fins, thorns and osteoderms are authored
  // there; the pivots then pose them.
  // ------------------------------------------------------------------
  const TAIL_Y = 7.36;
  const tailSegments = [];
  const tailLengths = [2.75, 2.6, 2.4, 2.2, 2.1, 2.0, 1.9, 1.70, 1.30, 0.77];
  tailRoot.position.set(0, TAIL_Y, TORSO_REAR_Z);
  for (let i = 0; i < tailLengths.length; i++) {
    const seg = new THREE.Group();
    seg.name = 'tailSegment' + i;
    if (i > 0) seg.position.z = -tailLengths[i - 1];
    (i === 0 ? tailRoot : tailSegments[i - 1]).add(seg);
    tailSegments.push(seg);
  }

  const NECK_SEGMENTS = 7;
  const NECK_LENGTH = 10.4;
  const neckSegLen = NECK_LENGTH / NECK_SEGMENTS;
  const NECK_ROOT_Y = 9.15;
  const NECK_ROOT_Z = 5.2;
  const neckSegments = [];
  neckRoot.position.set(0, NECK_ROOT_Y, NECK_ROOT_Z);
  for (let i = 0; i < NECK_SEGMENTS; i++) {
    const seg = new THREE.Group();
    seg.name = 'neckSegment' + i;
    if (i > 0) seg.position.z = neckSegLen;
    (i === 0 ? neckRoot : neckSegments[i - 1]).add(seg);
    neckSegments.push(seg);
  }
  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0, neckSegLen);
  neckSegments[NECK_SEGMENTS - 1].add(headGroup);
  const HEAD_Z = NECK_ROOT_Z + NECK_LENGTH; // rest-space z of the skull origin

  // breathing chest: scales about the body axis (V5.1 scaled about the ground)
  const chestBone = new THREE.Group();
  chestBone.name = 'chestBone';
  chestBone.position.set(0, 8.3, 0.8);
  torsoGroup.add(chestBone);

  // bones ordered tail tip -> head, joints between neighbours in rest space
  const spineBones = [...tailSegments].reverse();
  spineBones.push(chestBone, ...neckSegments, headGroup);
  const spineJoints = [];
  {
    let z = TORSO_REAR_Z;
    const zs = [z];
    for (let i = 0; i < tailLengths.length - 1; i++) { z -= tailLengths[i]; zs.push(z); }
    zs.reverse(); // joint k sits between bone k and bone k + 1
    for (let i = 0; i <= NECK_SEGMENTS; i++) zs.push(NECK_ROOT_Z + i * neckSegLen);
    for (let k = 0; k < zs.length; k++) {
      const lo = k > 0 ? zs[k] - zs[k - 1] : tailLengths[tailLengths.length - 1];
      const hi = k < zs.length - 1 ? zs[k + 1] - zs[k] : 1.0;
      // blend over (almost) half of each neighbour => curvature spreads evenly
      spineJoints.push({ z: zs[k], lo: Math.min(1.5, lo * 0.49), hi: Math.min(1.5, hi * 0.49) });
    }
  }
  const _sw = { lo: 0, hi: 0, t: 0 };
  function spineWeight(z) {
    for (let k = 0; k < spineJoints.length; k++) {
      const j = spineJoints[k];
      if (z < j.z - j.lo) { _sw.lo = k; _sw.hi = k; _sw.t = 0; return _sw; }
      if (z <= j.z + j.hi) {
        const x = (z - j.z + j.lo) / (j.lo + j.hi);
        _sw.lo = k;
        _sw.hi = k + 1;
        _sw.t = x * x * (3 - 2 * x);
        return _sw;
      }
    }
    _sw.lo = spineJoints.length;
    _sw.hi = _sw.lo;
    _sw.t = 0;
    return _sw;
  }
  group.updateMatrixWorld(true);
  const spineSkeleton = new THREE.Skeleton(spineBones); // inverses = straight rest pose
  const spineSkins = [];
  function addSpineSkin(geo, mat, name) {
    const p = geo.attributes.position;
    const si = new Uint16Array(p.count * 4);
    const sw = new Float32Array(p.count * 4);
    for (let v = 0; v < p.count; v++) {
      const w = spineWeight(p.getZ(v));
      si[v * 4] = w.lo;
      si[v * 4 + 1] = w.hi;
      sw[v * 4] = 1 - w.t;
      sw[v * 4 + 1] = w.t;
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.name = name;
    mesh.frustumCulled = false; // bounds follow the bones, not the rest pose
    bodyPivot.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(spineSkeleton, mesh.matrixWorld);
    spineSkins.push(mesh);
    return mesh;
  }
  /** Instance anchor: a plain bone group, or SPINE = skinned like the hide. */
  const SPINE = { spine: true };
  function bindAnchor(anchor, z, local) {
    if (anchor !== SPINE) return { anchor, local };
    const w = spineWeight(z);
    return { anchor: null, lo: w.lo, hi: w.hi, t: w.t, local };
  }

  // ------------------------------------------------------------------
  // BODY RINGS. A lean young war-dragon: deep chest, tight waist, thick neck. The ribcage is widest high up at the
  // shoulder girdle, narrows to a keel (vee), is drawn up into the waist, and
  // rises tangentially into a thick neck. The withers are the highest point.
  // ------------------------------------------------------------------
  const bodyRings = [];
  {
    const N = 13;
    const TAIL_LEN = 19.72;
    for (let k = N; k >= 1; k--) {
      const s = k / N;
      const r = 0.055 + 1.45 * Math.pow(1 - s, 1.28);
      bodyRings.push({
        z: TORSO_REAR_Z - TAIL_LEN * s, cy: TAIL_Y, rx: r, ry: r * 1.07,
        ridge: 0.26 * (1 - s), keel: 0.06 * (1 - s), tendon: 0.045 * (1 - s), sq: 0.95,
      });
    }
    bodyRings.push(
      { z: TORSO_REAR_Z, cy: TAIL_Y, rx: 1.48, ry: 1.54, ridge: 0.26, keel: 0.07, sq: 0.95 },
      { z: -4.2, cy: 7.46, rx: 1.74, ry: 1.70, ridge: 0.30, keel: 0.07, sq: 0.95 },
      { z: -2.9, cy: 7.68, rx: 1.78, ry: 1.68, ridge: 0.31, keel: 0.07, sq: 0.95 },
      { z: -1.5, cy: 8.06, rx: 1.76, ry: 1.64, ridge: 0.33, keel: 0.07, vee: 0.12, sq: 0.95 },
      { z: 0.0, cy: 8.30, rx: 2.12, ry: 2.08, ridge: 0.36, keel: 0.10, vee: 0.24, sq: 0.94 },
      { z: 1.5, cy: 8.42, rx: 2.50, ry: 2.56, ridge: 0.38, keel: 0.17, vee: 0.36, sq: 0.92 },
      { z: 2.9, cy: 8.48, rx: 2.66, ry: 2.78, ridge: 0.38, keel: 0.23, vee: 0.40, sq: 0.92 },
      { z: 4.2, cy: 8.62, rx: 2.46, ry: 2.54, ridge: 0.36, keel: 0.21, vee: 0.36, sq: 0.93 },
      { z: 5.4, cy: 8.88, rx: 2.08, ry: 2.14, ridge: 0.32, keel: 0.13, vee: 0.24, tendon: 0.03, sq: 0.95 },
      { z: 6.7, cy: 9.06, rx: 1.76, ry: 1.84, ridge: 0.29, keel: 0.09, vee: 0.12, tendon: 0.06, sq: 0.97 },
      { z: 8.1, cy: NECK_ROOT_Y, rx: 1.54, ry: 1.62, ridge: 0.26, keel: 0.08, tendon: 0.07, sq: 0.97 },
      { z: 9.7, cy: NECK_ROOT_Y, rx: 1.41, ry: 1.49, ridge: 0.24, keel: 0.06, tendon: 0.08, sq: 0.97 },
      { z: 11.4, cy: NECK_ROOT_Y, rx: 1.34, ry: 1.41, ridge: 0.22, keel: 0.06, tendon: 0.08, sq: 0.97 },
      { z: 13.0, cy: NECK_ROOT_Y, rx: 1.30, ry: 1.36, ridge: 0.20, keel: 0.05, tendon: 0.07, sq: 0.97 },
      { z: 14.3, cy: NECK_ROOT_Y, rx: 1.29, ry: 1.31, ridge: 0.18, keel: 0.05, tendon: 0.05, sq: 0.96 },
      { z: 15.3, cy: NECK_ROOT_Y + 0.04, rx: 1.24, ry: 1.20, ridge: 0.13, keel: 0.04, tendon: 0.03, sq: 0.94 },
      { z: HEAD_Z + 0.22, cy: NECK_ROOT_Y + 0.10, rx: 1.08, ry: 0.99, ridge: 0.06, keel: 0.02, sq: 0.92 }
    );
  }
  const bodyStamps = [
    { a: [1.78, 10.02, 2.9], b: [2.56, 9.32, 1.9], r: 1.85, amp: 0.48 },  // scapula + deltoid mass
    { a: [0.80, 6.55, 4.4], b: [2.42, 9.00, 3.2], r: 1.45, amp: 0.42 },   // pectoralis major, keel -> shoulder
    { a: [0.62, 6.30, 2.9], b: [2.16, 8.24, 1.6], r: 1.05, amp: 0.23 },   // lower pectoral strake
    { a: [0.0, 6.28, 5.0], b: [0.0, 5.72, 2.6], r: 0.58, amp: -0.12 },    // sternal cleft between the pectorals
    { a: [1.08, 7.70, 5.9], b: [2.06, 9.15, 4.5], r: 1.00, amp: 0.24 },   // brachiocephalic: neck -> shoulder
    { a: [2.00, 9.38, 0.6], b: [1.50, 8.70, -2.6], r: 1.30, amp: 0.20 },  // latissimus to the hip
    { a: [1.18, 8.45, -3.3], b: [1.88, 7.10, -3.0], r: 2.15, amp: 0.54 }, // haunch swell into the thigh
    { a: [1.08, 7.80, -4.8], b: [0.76, 7.52, -9.8], r: 1.08, amp: 0.17 }, // caudofemoral tail muscle
    { a: [1.66, 7.25, -1.3], r: 1.38, amp: -0.16 },                       // tucked flank hollow
    { a: [1.34, 9.98, 4.9], b: [1.00, 10.02, 7.8], r: 0.95, amp: 0.17 }, // trapezius into the neck
  ];
  for (let i = 0; i < 8; i++) { // ribcage relief
    const z = 2.3 - i * 0.56;
    bodyStamps.push({ a: [2.28, 8.95, z + 0.15], b: [1.70, 6.95, z - 0.35], r: 0.28, amp: 0.050 });
  }
  const bodySurface = (z, a, P, N) => stampedSurface(bodyRings, bodyStamps, z, a, P, N);

  {
    const geo = sculptedLoft(denseRings(bodyRings, 0.185), 76, true, false, 1, 3); // open inside the skull: the gullet runs through
    applyStamps(geo, bodyStamps);
    craggyDisplace(geo, 0.050, 1.30, 0.8);
    // countershading: dark along the spine, full colour on the flanks, pale belly.
    // MARKINGS: dark broken streaks on the flanks, pale where the colour has worn
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const back = new THREE.Color(0.62, 0.52, 0.44);
    const flank = new THREE.Color(1.00, 1.00, 1.00);
    const belly = new THREE.Color(2.05, 1.85, 1.60);
    const fleck = new THREE.Color(1.50, 1.30, 0.95);
    const tmp = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      const y = pos.getY(v);
      const z = pos.getZ(v);
      const r = ringAtZ(bodyRings, z);
      const n = 0.5 * valueNoise3(x * 0.9, y * 0.9, z * 0.55);
      const h = (y - r.cy) / r.ry + 0.55 * n;          // -1 belly .. +1 spine
      if (h > 0.1) tmp.copy(flank).lerp(back, THREE.MathUtils.smoothstep(h, 0.15, 0.95));
      else tmp.copy(flank).lerp(belly, THREE.MathUtils.smoothstep(-h, 0.10, 0.80));
      tmp.multiplyScalar(1 + 0.24 * n);
      const wx = 0.9 * valueNoise3(x * 0.55 + 31, y * 0.55, z * 0.40);
      const f1 = Math.abs(valueNoise3(x * 0.35 + 7, (y + z * 0.55) * 0.42 + wx, (z - y * 0.45) * 0.95 + wx));
      const f2 = Math.abs(valueNoise3(x * 0.8 + 19, y * 0.95 - wx, z * 1.35 + 2 * wx));
      const streak = 1 - THREE.MathUtils.smoothstep(f1, 0.04, 0.16);
      const worn = 1 - THREE.MathUtils.smoothstep(f2, 0.02, 0.10);
      const zone = THREE.MathUtils.smoothstep(h, -0.55, 0.0) * (1 - THREE.MathUtils.smoothstep(h, 0.60, 1.10));
      tmp.multiplyScalar(1 - 0.42 * streak * zone).lerp(fleck, 0.26 * worn * zone * (1 - streak));
      col[v * 3] = tmp.r;
      col[v * 3 + 1] = tmp.g;
      col[v * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    addSpineSkin(geo, matHide, 'torso');
  }

  // V6 — flush overlapping ventral plates, throat -> belly -> tail base. They
  // only span the underside (no rings around the neck) and their free edges
  // point tailward like a snake's gastrosteges.
  {
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const SU = 10;
    const rowsV = [[0, 0.004], [0.30, 0.030], [0.72, 0.052], [1.0, 0.062], [1.0, -0.02]];
    const geos = [];
    let z = HEAD_Z - 1.15;
    let i = 0;
    while (z > -8.6) {
      const r = ringAtZ(bodyRings, z);
      const pitch = 0.20 + 0.105 * r.rx;                // plates grow with the girth
      const half = 0.60 - 0.05 * Math.min(1, Math.max(0, (z - 6) / 6));
      const positions = [];
      const uvs = [];
      const indices = [];
      for (const [v, lift] of rowsV) {
        for (let j = 0; j <= SU; j++) {
          const u = (j / SU) * 2 - 1;
          const edge = 1 - Math.pow(Math.abs(u), 5);
          const zz = z + 0.10 * pitch - v * pitch * 1.42 + 0.26 * pitch * u * u; // chevron free edge
          bodySurface(zz, -Math.PI / 2 + u * half, P, N);
          P.addScaledVector(N, 0.012 + (lift * (0.6 + 0.35 * r.rx)) * edge - 0.03 * (1 - edge));
          positions.push(P.x, P.y, P.z);
          uvs.push((u * half * r.rx) / PLATE_TILE + i * 0.37, (v * pitch) / PLATE_TILE + i * 0.23);
        }
      }
      for (let q = 0; q < rowsV.length - 1; q++) {
        for (let j = 0; j < SU; j++) {
          const a = q * (SU + 1) + j;
          const b = a + SU + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1); // rows run -Z
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      geos.push(g);
      z -= pitch;
      i++;
    }
    addSpineSkin(mergeGeos(geos), matScaleBelly, 'ventralPlates');
  }

  /**
   * A crest: skin stretched between swept-back spines. seat(k, P, N) seats the root line for
   * k = 0..1, height(k) = length of the spines, lean = their rake, sag = how deep the rim dips.
   */
  function webbedCrest({ seat, rays, height, lean, web, rim, ray, sag = 0.22, thick = 0.034, ripple = 0.05 }) {
    const SEG = 4;
    const COL = 4;
    const RING = 5;
    const positions = [];
    const colors = [];
    const indices = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const S = new THREE.Vector3();
    const v = new THREE.Vector3();
    const cWeb = new THREE.Color(web);
    const cRim = new THREE.Color(rim);
    const cRay = new THREE.Color(ray);
    const c = new THREE.Color();
    const frameAt = (k) => {
      seat(k, P, N);
      B.set(0, 0, -1).addScaledVector(N, N.z).normalize();
      S.crossVectors(N, B).normalize();
      return height(k);
    };
    const at = (h, u) => v.copy(P).addScaledVector(N, -0.06 + Math.cos(lean) * h * u).addScaledVector(B, Math.sin(lean) * h * u + 0.14 * h * u * u);
    const put = () => { positions.push(v.x, v.y, v.z); colors.push(c.r, c.g, c.b); };
    const rows = rays * SEG;
    for (let i = 0; i <= rows; i++) {
      const slack = Math.sin(Math.PI * (i % SEG) / SEG);   // 0 on a spine .. 1 between two
      const h = frameAt(i / rows) * (1 - sag * slack);
      const wave = ripple * slack * (Math.floor(i / SEG) % 2 ? 1 : -1);
      for (let j = 0; j <= COL; j++) {
        const u = j / COL;
        at(h, u).addScaledVector(S, wave * h * u);
        c.copy(cWeb).lerp(cRim, u).lerp(cRay, 0.55 * (1 - slack)).multiplyScalar(0.80 + 0.30 * slack);
        put();
        if (i < rows && j < COL) {
          const a = i * (COL + 1) + j;
          indices.push(a, a + COL + 1, a + 1, a + 1, a + COL + 1, a + COL + 2);
        }
      }
    }
    for (let r = 0; r <= rays; r++) {
      const h = 1.10 * frameAt(r / rays);
      if (h < 0.05) continue;
      const off = positions.length / 3;
      const w = thick * (0.6 + 0.6 * h);
      for (const t of [0, 0.40, 0.78]) {
        for (let j = 0; j < RING; j++) {
          const a = (j / RING) * Math.PI * 2;
          at(h, t).addScaledVector(S, Math.cos(a) * w * (1 - 0.75 * t)).addScaledVector(B, Math.sin(a) * w * 1.3 * (1 - 0.75 * t));
          c.copy(cRay).multiplyScalar(0.70 + 0.45 * t);
          put();
        }
      }
      for (let q = 0; q < 2; q++) for (let j = 0; j < RING; j++) {
        const a = off + q * RING + j;
        const b = off + q * RING + (j + 1) % RING;
        indices.push(a, a + RING, b, b, a + RING, b + RING);
      }
      at(h, 1);
      c.copy(cRay).multiplyScalar(1.25);
      put();
      for (let j = 0; j < RING; j++) indices.push(off + 2 * RING + j, off + 3 * RING, off + 2 * RING + (j + 1) % RING);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  // THE CREST: a web of skin between dark spines runs down the nape
  addSpineSkin(webbedCrest({
    seat: (k, P, N) => bodySurface(15.7 + (2.2 - (15.7)) * k, Math.PI / 2, P, N),
    rays: 19, height: (k) => 1.30 * Math.pow(Math.sin(Math.PI * (0.20 + 0.78 * k)), 0.8) + 0.10, lean: 0.86, web: 0x96382e, rim: 0xcc6a58, ray: 0x9a4a3a, sag: 0.55, thick: 0.075,
  }), matFin, 'napeCrest');

  // a ribbed fin lies flat on the left of the tail tip
  addSpineSkin(webbedCrest({
    seat: (k, P, N) => bodySurface(-20.6 + (-25.0 - (-20.6)) * k, Math.PI, P, N),
    rays: 7, height: (k) => 1.05 * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.85)), 0.8), lean: 0.95, web: 0x2a2416, rim: 0x6a4a30, ray: 0x3c3420, sag: 0.16,
  }), matFin, 'leftTailFin');
  // a ribbed fin lies flat on the right of the tail tip
  addSpineSkin(webbedCrest({
    seat: (k, P, N) => bodySurface(-20.6 + (-25.0 - (-20.6)) * k, 0, P, N),
    rays: 7, height: (k) => 1.05 * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.85)), 0.8), lean: 0.95, web: 0x2a2416, rim: 0x6a4a30, ray: 0x3c3420, sag: 0.16,
  }), matFin, 'rightTailFin');

  // Tail tip: the whip ends in a keratin lash
  {
    const tip = tailSegments[tailSegments.length - 1];
    const lash = new THREE.Mesh(tubeAlongCurve([
      new THREE.Vector3(0, 0, -0.30), new THREE.Vector3(0, 0.02, -0.72), new THREE.Vector3(0, 0.10, -1.16),
    ], (t) => 0.105 * Math.pow(1 - t, 0.7) + 0.006, 14, 10, null, true, true), matClaw);
    lash.name = 'tailLash';
    tip.add(lash);
  }

  // ------------------------------------------------------------------
  // V6 — Muscular digitigrade hind legs: each leg is ONE continuous loft from
  // inside the pelvis through haunch, knee, calf and hock to the foot.
  // Talon tips rest exactly on world y = 0 (hip pivot at y = 6.4 du).
  // ------------------------------------------------------------------
  const HIP_X = 1.72;
  const HIP_Y = 6.4;
  const HIP_Z = -3.15;
  const legSamplers = {};
  const HALF_PI = Math.PI / 2;
  const bump = (x, c, w) => { const q = (x - c) / w; return Math.exp(-q * q); };
  function buildLeg(side) {
    const pivot = side < 0 ? leftLegPivot : rightLegPivot;
    pivot.position.set(side * HIP_X, HIP_Y, HIP_Z);
    const V = (x, y, z) => new THREE.Vector3(side * x, y, z);
    const stations = [
      { p: V(-0.75, 1.15, -0.30), rx: 0.95, rz: 1.35 },
      { p: V(-0.12, 0.15, 0.02), rx: 1.28, rz: 1.74 },
      { p: V(0.36, -0.92, 0.40), rx: 1.24, rz: 1.50 },
      { p: V(0.56, -1.95, 0.66), rx: 1.01, rz: 1.18 },   // knee
      { p: V(0.62, -2.85, 0.30), rx: 0.89, rz: 1.03 },   // gastrocnemius
      { p: V(0.64, -3.68, -0.32), rx: 0.67, rz: 0.78 },
      { p: V(0.66, -4.45, -0.90), rx: 0.50, rz: 0.60 },  // hock
      { p: V(0.68, -5.10, -0.52), rx: 0.50, rz: 0.51 },
      { p: V(0.70, -5.66, 0.04), rx: 0.62, rz: 0.58 },   // foot
      { p: V(0.70, -5.98, 0.46), rx: 0.48, rz: 0.30 },   // instep, buried between the toes
    ];
    const out = side > 0 ? 0 : Math.PI; // angle of the lateral (outer) face
    const shape = (tt, a) => {
      const t = tt * 9 / 8; // keyed to the hip..foot stations, instep excluded
      const dOut = dAng(a, out);
      const dFront = dAng(a, HALF_PI);
      const dBack = dAng(a, -HALF_PI);
      return 1
        + 0.11 * bump(t, 0.22, 0.13) * bump(dAng(a, HALF_PI + dAng(out, HALF_PI) * 0.5), 0, 0.50) // quadriceps
        + 0.09 * bump(t, 0.20, 0.12) * bump(dBack, 0, 0.55)       // hamstring
        - 0.07 * bump(t, 0.20, 0.14) * bump(dAng(a, out - Math.sign(dAng(HALF_PI, out)) * 0.42), 0, 0.22) // groove
        + 0.10 * bump(t, 0.385, 0.05) * bump(dFront, 0, 0.55)     // kneecap
        + 0.17 * bump(t, 0.50, 0.085) * bump(dBack, 0, 0.62)      // calf belly
        + 0.07 * bump(t, 0.50, 0.10) * bump(dOut, 0, 0.45)
        + 0.24 * bump(t, 0.685, 0.075) * bump(dBack, 0, 0.30)     // Achilles tendon
        + 0.12 * bump(t, 0.755, 0.04) * bump(dBack, 0, 0.60)      // hock point
        + 0.06 * bump(t, 0.90, 0.07) * Math.cos(a * 4);           // metatarsal tendons
    };
    const sample = limbSampler(stations, shape);
    legSamplers[side] = sample;
    const leg = new THREE.Mesh(craggyDisplace(limbLoft(sample, 84, 36, 2), 0.034, 1.9, 0.7), matScale);
    leg.name = (side < 0 ? 'left' : 'right') + 'Leg';
    pivot.add(leg);

    // V6 — wide-splayed heavy toes with knuckles, pads and sickle talons
    const foot = stations[stations.length - 2].p;
    const FLOOR = -HIP_Y; // world y = 0
    const toes = [
      { yaw: side * 0.80, len: 1.62, r: 0.335, talon: 1.05 },   // outer
      { yaw: side * 0.10, len: 1.92, r: 0.360, talon: 1.18 },   // middle
      { yaw: side * -0.58, len: 1.55, r: 0.335, talon: 1.05 },  // inner
      { yaw: Math.PI - side * 0.35, len: 0.95, r: 0.270, talon: 0.82 }, // hallux
    ];
    for (const toe of toes) {
      const d = new THREE.Vector3(Math.sin(toe.yaw), 0, Math.cos(toe.yaw));
      const at = (f, h) => new THREE.Vector3(foot.x, FLOOR + h, foot.z).addScaledVector(d, f);
      const L = toe.len;
      const r = toe.r;
      pivot.add(new THREE.Mesh(
        tubeAlongCurve([at(-0.05, 0.62), at(L * 0.34, 0.62), at(L * 0.66, 0.48), at(L * 0.92, r * 0.98), at(L * 1.05, r * 0.95)],
          (t) => r * (1.12 - 0.26 * t) * (1 + 0.13 * Math.pow(Math.sin(t * Math.PI * 3), 2)) * (t > 0.94 ? 1 - (t - 0.94) * 5 : 1),
          22, 14, null, true, true),
        matScale
      ));
      // plantar pads: flattened cushions kissing the ground under each joint
      for (const f of [0.42, 0.86]) {
        const pad = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 12, 8), matScaleBelly);
        pad.scale.set(0.95, 0.52, 1.25);
        pad.position.copy(at(L * f, r * 0.95 * 0.52 + 0.012));
        pad.rotation.y = toe.yaw;
        pivot.add(pad);
      }
      // keratin cuff + sickle talon: arcs up and over, stabs down to y = 0
      const K = toe.talon;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.60, r * 0.86, 0.22, 14, 1, true), matKeratin);
      cuff.position.copy(at(L * 1.03, r * 1.10));
      // baked rotation: a loose Box3 of the tilted mesh would dip below y = 0
      cuff.geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(d.x, 0.10, d.z).normalize()));
      pivot.add(cuff);
      const TIP = 0.004;
      pivot.add(new THREE.Mesh(
        tubeAlongCurve([
          at(L * 0.98, r * 1.05), at(L * 1.03 + K * 0.30, r * 1.42), at(L * 1.03 + K * 0.64, r * 1.12),
          at(L * 1.03 + K * 0.88, r * 0.52), at(L * 1.03 + K * 0.95, TIP),
        ], (t) => r * 0.66 * Math.pow(1 - t, 0.72) + TIP, 22, 12, null, true, true),
        matClaw
      ));
    }
  }
  buildLeg(-1);
  buildLeg(1);

  // ------------------------------------------------------------------
  // SKULL: a short, deep wedge with a blunt nose. Bone spikes climb the brows, the
  // cheeks break up into smooth knobs, and broad horns splay up and out behind them.
  // Everything below hangs on `cranium`, which only scales (3.6 m, +Z = snout).
  // ------------------------------------------------------------------
  /** Black-green settles in the folds, pale moss on whatever stands proud. */
  function tintHead(geo, base, skullOnly) {
    const p = geo.attributes.position;
    const c = new Float32Array(p.count * 3);
    const tone = new THREE.Color();
    const dark = new THREE.Color(0.55, 0.46, 0.40);
    const socket = new THREE.Color(0.16, 0.12, 0.14);
    const pale = new THREE.Color(1.35, 1.35, 1.05);
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v);
      const y = p.getY(v);
      const z = p.getZ(v);
      const n = valueNoise3(x * 1.7 + 5, y * 1.7, z * 1.4) + 0.5 * valueNoise3(x * 4.4, y * 4.4 + 8, z * 3.8);
      tone.setScalar(base * (1 + 0.16 * n));
      // around and behind the eye, down to the cheek
      const fold = Math.exp(-Math.pow((z - 1.80) / 1.15, 2) - Math.pow((y - 0.22) / 0.42, 2)) * THREE.MathUtils.smoothstep(Math.abs(x), 0.55, 0.85);
      tone.lerp(dark, Math.min(0.85, 0.85 * fold + 0.45 * THREE.MathUtils.smoothstep(n, 0.25, 0.75)));
      tone.lerp(pale, 0.50 * THREE.MathUtils.smoothstep(-n, 0.20, 0.70));
      // the flank of the muzzle is worn pale
      if (skullOnly) tone.lerp(pale, 0.55 * bump(z, 3.40, 0.52) * bump(y, 0.30, 0.26) * (0.65 + 0.5 * n));
      // the socket and the hollow under the brow are almost black
      const gx = THREE.MathUtils.smoothstep(Math.abs(x), 0.50, 0.72) * (skullOnly ? 1 : 0);
      const line = 0.40 + 0.22 * THREE.MathUtils.smoothstep(2.58 - z, 0, 2.1); // climbs toward the nape
      const reach = THREE.MathUtils.smoothstep(z, -0.7, 0.2) * (1 - THREE.MathUtils.smoothstep(z, 2.78, 3.22));
      tone.lerp(socket, 0.95 * gx * reach * Math.exp(-Math.pow((y - line) / 0.32, 2)));
      tone.toArray(c, v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  }
  const SKULL_SCALE = 0.977;       // nape -> nose: 4.38 authored units = 4.28 du = 2.20 m
  const cranium = new THREE.Group();
  cranium.name = 'cranium';
  cranium.scale.set(SKULL_SCALE * 1.03, SKULL_SCALE, SKULL_SCALE); // x may differ: the jaw hinges about x
  cranium.updateMatrix();
  headGroup.add(cranium);
  // Broadening field: fine-tunes how wide / deep the head is along the muzzle
  const FX = (z) => profile([[-0.6, 1.12], [1.05, 1.16], [2.73, 1.24], [3.50, 1.38], [4.2, 1.44]], z);
  const FY = (z) => profile([[-0.6, 1.16], [1.05, 1.22], [2.73, 1.26], [3.50, 1.34], [4.2, 1.34]], z);
  const broad = (p) => new THREE.Vector3(p[0] * FX(p[2]), p[1] * FY(p[2]), p[2]);
  const broadRing = (r) => ({ ...r, cy: r.cy * FY(r.z), rx: r.rx * FX(r.z), ry: r.ry * FY(r.z), ridge: r.ridge ? r.ridge * 1.15 : 0 });
  const broadStamp = (s) => ({ ...s, a: broad(s.a).toArray(), b: s.b ? broad(s.b).toArray() : undefined, r: s.r * 1.12 });
  // top(z) -> ring: the lip line stays level while the bridge falls away to a narrow nose
  const wedge = (z, top, rx, more) => { const ry = (top + 0.375) / 1.67; return { z, cy: top - ry, rx, ry, ...more }; };
  const skullRings = [
    wedge(-0.62, 0.94, 0.95, { ridge: 0.05, sq: 0.90 }),
    wedge(0.13, 1.12, 1.13, { ridge: 0.05, vault: 0.10, sq: 0.80 }),
    wedge(1.05, 1.09, 1.13, { ridge: 0.05, vault: 0.22, sq: 0.76 }),
    wedge(1.91, 0.98, 1.03, { ridge: 0.05, vault: 0.26, sq: 0.75 }),
    wedge(2.68, 0.80, 0.88, { ridge: 0.05, vault: 0.26, sq: 0.76 }),
    wedge(3.00, 0.72, 0.72, { ridge: 0.05, vault: 0.23, sq: 0.77 }),
    wedge(3.36, 0.62, 0.615, { ridge: 0.05, vault: 0.20, sq: 0.77 }),
    wedge(3.73, 0.55, 0.530, { ridge: 0.04, vault: 0.16, sq: 0.74 }),
    wedge(4.00, 0.48, 0.480, { ridge: 0.03, vault: 0.12, sq: 0.72 }),
    wedge(4.17, 0.35, 0.415, { ridge: 0.02, vault: 0.05, sq: 0.72 }),
    wedge(4.31, 0.08, 0.330, { sq: 0.76 }),
    wedge(4.38, -0.11, 0.215, { sq: 0.86 }),
  ].map(broadRing);
  const skullStamps = [
    { a: [0.94, 0.36, 2.57], r: 0.36, amp: -0.27 },                       // deep orbit
    { a: [0.96, 0.02, 2.24], b: [1.10, 0.10, 0.79], r: 0.26, amp: 0.12 }, // cheekbone
    { a: [1.05, -0.04, -0.05], r: 0.56, amp: 0.14 },                      // round jowl
    { a: [0.00, 1.05, 1.71], b: [0.00, 0.80, 3.00], r: 0.26, amp: -0.07 }, // trough between the brows
    { a: [0.62, 0.20, 3.09], b: [0.50, 0.10, 3.69], r: 0.24, amp: -0.075 }, // hollow along the muzzle
    { a: [0.30, 0.44, 3.82], b: [0.52, 0.62, 2.97], r: 0.17, amp: 0.075 }, // nasal ridge, nostril -> brow
    { a: [0.98, -0.10, 1.78], b: [1.10, -0.20, 0.72], r: 0.24, amp: -0.03 }, // sunken cheek
    { a: [0.33, 0.24, 3.86], r: 0.24, amp: 0.085 },                       // flared nostril
    { a: [0.94, -0.34, 1.32], b: [0.60, -0.36, 4.03], r: 0.15, amp: 0.06 }, // full upper lip
  ].map(broadStamp);
  const skullSurface = (z, a, P, N) => stampedSurface(skullRings, skullStamps, z, a, P, N);
  {
    const geo = sculptedLoft(denseRings(skullRings, 0.058), 76, true, true, 1, 2);
    applyStamps(geo, skullStamps);
    const skull = new THREE.Mesh(tintHead(craggyDisplace(geo, 0.024, 3.2, 0.3), 1, true), matHead);
    skull.name = 'skull';
    cranium.add(skull);
  }

  /** Match a small tube's plate size to the big skull plates around it. */
  function scaleUv(geo, k) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
    return geo;
  }

  // THE BROWS: a bony ridge runs from the nose over the eye to the root of the horns
  const BROW = [[0.36, 0.42, 3.54], [0.62, 0.56, 3.15], [0.95, 0.62, 2.73], [1.05, 0.78, 1.95], [1.00, 0.98, 0.99], [0.96, 1.05, 0.07]];
  const browR = (t) => profile([[0, 0.04], [0.16, 0.13], [0.40, 0.22], [0.62, 0.25], [0.84, 0.22], [1, 0.06]], t);
  const browCurve = (s) => new THREE.CatmullRomCurve3(BROW.map((p) => broad([s * p[0], p[1], p[2]])), false, 'catmullrom', 0.5);
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(tintHead(scaleUv(craggyDisplace(tubeAlongCurve(BROW.map((p) => broad([s * p[0], p[1], p[2]])), browR, 70, 16, null, true, true), 0.022, 4.6, 0.25), 0.40), 1.0), matHead);
    brow.name = (s < 0 ? 'left' : 'right') + 'Brow';
    cranium.add(brow);
    // nostril: a big slanted teardrop with a raised rim
    const nA = new THREE.Vector3();
    const nB = new THREE.Vector3();
    skullSurface(3.90, HALF_PI - s * 0.84, nA, nB);
    const along = new THREE.Vector3(0, -0.62, 0.78);
    along.addScaledVector(nB, -along.dot(nB)).normalize();
    const across = new THREE.Vector3().crossVectors(nB, along);
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 14), matNostril);
    nostril.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, across, nB));
    nostril.position.copy(nA).addScaledVector(nB, -0.012);
    nostril.scale.set(1.05, 0.50, 0.22);
    cranium.add(nostril);
    const rimPts = [];
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const e = 0.078 * (1 - 0.30 * Math.cos(a)); // narrower at the lower end
      rimPts.push(nA.clone().addScaledVector(along, 0.158 * Math.cos(a)).addScaledVector(across, e * Math.sin(a)).addScaledVector(nB, 0.002 - 0.06 * Math.cos(a) * Math.cos(a) - 0.03 * Math.sin(a) * Math.sin(a)));
    }
    cranium.add(new THREE.Mesh(tintHead(scaleUv(craggyDisplace(tubeAlongCurve(rimPts, (t) => 0.046 + 0.010 * Math.sin(t * 19), 44, 10, null, true, true), 0.008, 6.0, 0), 0.3), 1.05), matHead));
    // the heavy fold of the lower lid
    cranium.add(new THREE.Mesh(tintHead(scaleUv(craggyDisplace(tubeAlongCurve(
      [[0.74, 0.27, 2.94], [0.87, 0.15, 2.74], [0.95, 0.13, 2.50], [0.99, 0.24, 2.22]].map((p) => broad([s * p[0], p[1], p[2]])),
      (t) => 0.020 + 0.075 * Math.sin(Math.PI * t), 26, 12, null, true, true), 0.010, 6.0, 0.2), 0.3), 1.35), matHead));
  }

  // Ember eyes, deep under the brow
  const matLid = matScaleHead.clone();
  matLid.color.multiplyScalar(0.42);
  for (const s of [-1, 1]) {
    const R = 0.190;
    const eyePos = broad([s * 0.765, 0.350, 2.66]);
    const yaw = s * 1.05; // gaze: outward + forward
    const eye = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), matEye);
    eye.position.copy(eyePos);
    eye.rotation.y = yaw;
    cranium.add(eye);
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 20, 14), matCornea);
    cornea.position.copy(eyePos);
    cornea.rotation.y = yaw;
    cranium.add(cornea);
    // lids = shell caps rolled over the eyeball, slanted down toward the snout
    const lid = (scale, theta, roll, pitch) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(R * scale, 24, 8, 0, Math.PI * 2, 0, theta), matLid);
      m.position.copy(eyePos);
      m.rotation.set(pitch, yaw, roll, 'YXZ');
      cranium.add(m);
    };
    lid(1.16, 1.34, s * 0.26, 0.16);            // upper: slants down toward the snout
    lid(1.12, 0.98, Math.PI + s * 0.16, 0.0);   // lower
  }

  // horn: black-green at the root, then bone-grey: growth rings + carved longitudinal flutes
  const _hornA = new THREE.Color(0x55291f);
  const _hornB = new THREE.Color(0xa05642);
  const _hornC = new THREE.Color(0xd99a80);
  function hornColor(t, col) {
    col.copy(_hornA).lerp(_hornB, THREE.MathUtils.smoothstep(t, 0.02, 0.45));
    col.lerp(_hornC, THREE.MathUtils.smoothstep(t, 0.40, 1.0) * 0.85);
    col.multiplyScalar(0.90 + 0.10 * Math.sin(t * 46 + 3 * Math.sin(t * 11)));
  }
  function hornRadius(base, rings) {
    return (t) => {
      const saw = (t * (rings || 14)) % 1; // stepped growth rings, not beads
      return base * (0.80 * Math.pow(1 - t, 0.80) + 0.20 * Math.pow(1 - t, 3)) * (1 + 0.030 * (1 - saw) * (1 - t)) + 0.008;
    };
  }
  let hornSeed = 0;
  const H = (pts, base, segs, rad, rings, parent) => {
    const geo = tubeAlongCurve(pts, hornRadius(base, rings), segs, rad, hornColor, true, true, { amp: 0.10, n: Math.floor(rad / 2) });
    // keratin fibres: dark grooves, pale ridges, long streaks that come and go
    const c = geo.attributes.color;
    const { stride, rows } = geo.userData.grid;
    const seed = 40 * ++hornSeed;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < stride; j++) {
        const jj = j % (stride - 1);
        const v = i * stride + j;
        const f = (jj % 2 ? 0.62 : 1.08) * (0.82 + 0.36 * hash01(seed + jj)) * (0.92 + 0.22 * valueNoise3(jj * 2.7 + seed, i * 0.22, 0.5));
        c.setXYZ(v, c.getX(v) * f, c.getY(v) * f, c.getZ(v) * f);
      }
    }
    (parent || cranium).add(new THREE.Mesh(geo, matHorn));
  };
  const _hp = new THREE.Vector3();
  const _hn = new THREE.Vector3();
  /** A horn rooted on the skull at (z, delta off the midline): leaves along dir, then bends. x is outward. */
  const hornOn = (s, z, delta, dir, bend, L, r) => {
    skullSurface(z, HALF_PI - s * delta, _hp, _hn);
    const at = (t) => new THREE.Vector3(
      _hp.x + s * (dir[0] * t + bend[0] * t * t) * L, _hp.y + (dir[1] * t + bend[1] * t * t) * L, _hp.z + (dir[2] * t + bend[2] * t * t) * L);
    H([at(-0.26), at(0.30), at(0.66), at(1)], r, Math.round(14 + 9 * L), 12, Math.round(7 + 4 * L));
  };
  for (const s of [-1, 1]) {
    const V = (x, y, z) => new THREE.Vector3(s * x, y, z);
    // the pair of upright horns on the nose
    hornOn(s, 3.60, 0.40, [0.16, 0.96, 0.02], [0.04, 0.0, -0.20], 0.72, 0.135);
    // short horns over the eye and round the back of the skull
    hornOn(s, 2.24, 0.72, [0.30, 0.78, -0.44], [0.02, 0.08, -0.16], 0.62, 0.115);
    hornOn(s, 0.30, 0.66, [0.38, 0.56, -0.66], [0.02, 0.14, -0.10], 1.25, 0.180);
    hornOn(s, 0.20, 1.14, [0.66, 0.24, -0.62], [-0.04, 0.18, -0.10], 1.05, 0.155);
    hornOn(s, 0.30, 1.56, [0.72, -0.06, -0.60], [-0.06, 0.14, -0.10], 0.72, 0.115);
    hornOn(s, 1.30, 0.62, [0.34, 0.68, -0.52], [0.02, 0.08, -0.14], 0.62, 0.100);
  }

  // SCALES OF THE HEAD: every scale is a little swept-back cone. On the muzzle they are low grains, on the
  // cheek teeth, over the eye and toward the horns they grow into spikes.
  /** [{ p, n, w: half width, len, rake: 0 upright .. 1 lying, tone, side }] -> one mesh. */
  const SCALE_TIP = [0.270, 0.270, 0.130];
  function spikeScales(parent, list, name) {
    const positions = [];
    const colors = [];
    const indices = [];
    const X = new THREE.Vector3();
    const Z = new THREE.Vector3();
    const A = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (const k of list) {
      Z.copy(k.sweep || BACKWARD);
      Z.addScaledVector(k.n, -Z.dot(k.n)).normalize();
      X.crossVectors(k.n, Z).normalize();
      A.copy(k.n).multiplyScalar(1 - k.rake).addScaledVector(Z, k.rake).normalize();
      const big = k.len > 0.26;
      const CN = big ? 7 : 5;
      const rings = big ? [[0, 1, 0.10], [0.34, 0.80, 0.30], [0.70, 0.42, 0.72]] : [[0, 1, 0.12], [0.42, 0.72, 0.50]];
      const off = positions.length / 3;
      rings.forEach(([t, r, c], i) => {
        for (let j = 0; j < CN; j++) {
          const b = (j / CN) * Math.PI * 2 + Math.PI / 2;
          v.copy(k.p).addScaledVector(A, t * k.len).addScaledVector(k.n, (i ? 0.30 * k.w : -0.30 * k.w) - 0.10 * k.len * t * t)
            .addScaledVector(X, Math.cos(b) * r * k.w).addScaledVector(Z, Math.sin(b) * r * k.w * (1.25 - 0.35 * t));
          positions.push(v.x, v.y, v.z);
          const q = c * k.tone * (Math.sin(b) > 0.9 ? 0.8 : 1);
          colors.push(SCALE_TIP[0] * q, SCALE_TIP[1] * q, SCALE_TIP[2] * q);
          if (i < rings.length - 1) {
            const a = off + i * CN + j;
            const a1 = off + i * CN + (j + 1) % CN;
            indices.push(a, a + CN, a1, a1, a + CN, a1 + CN);
          }
        }
      });
      const tip = positions.length / 3;
      v.copy(k.p).addScaledVector(A, k.len).addScaledVector(k.n, 0.02 * k.len); // the point hooks up a little
      positions.push(v.x, v.y, v.z);
      colors.push(SCALE_TIP[0] * k.tone, SCALE_TIP[1] * k.tone, SCALE_TIP[2] * k.tone);
      const last = off + (rings.length - 1) * CN;
      for (let j = 0; j < CN; j++) indices.push(last + j, tip, last + (j + 1) % CN);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, matHorn);
    m.name = name;
    parent.add(m);
  }
  const BACKWARD = new THREE.Vector3(0, 0.10, -1).normalize();
  {
    const list = [];
    let seed = 900;
    const rnd = () => hash01(seed++);
    const ss = THREE.MathUtils.smoothstep;
    for (const s of [-1, 1]) {
      const eye = broad([s * 0.80, 0.32, 2.58]);
      const nose = new THREE.Vector3();
      const tmpN = new THREE.Vector3();
      skullSurface(3.90, HALF_PI - s * 0.84, nose, tmpN);
      let z = 4.33;
      let row = 0;
      while (z > -0.35) {
        const back = 1 - ss(z, 0.0, 2.5);               // 0 muzzle .. 1 at the horns
        const w = (0.040 + 0.048 * back);
        const r = ringAtZ(skullRings, z);
        const step = w * 2.5 / r.rx;
        for (let d = 0.10 + (row % 2) * step * 0.5; d < 1.96; d += step) {
          const p = new THREE.Vector3();
          const n = new THREE.Vector3();
          skullSurface(z + (rnd() - 0.5) * w, HALF_PI - s * (d + (rnd() - 0.5) * step * 0.4), p, n);
          const grow = rnd();
          if (p.distanceTo(eye) < 0.36 || p.distanceTo(nose) < 0.22) continue;
          const patch = valueNoise3(p.x * 2.6 + 9 * s, p.y * 2.6, p.z * 2.2);
          if (rnd() < 0.12 + (z > 2.4 && z < 3.8 ? 0.26 : 0) + 0.5 * patch) continue; // worn off in patches
          const cheek = back * bump(d, 1.45, 0.55);
          const crest = ss(z, 2.0, 3.9) * 0 + bump(d, 0.42, 0.20) * (1 - back) * ss(4.0 - z, 0, 1.4);
          const len = w * (1.0 + 0.6 * crest + 0.9 * back + 1.5 * cheek * back) * (0.70 + 0.75 * grow * grow);
          list.push({ p, n, w: w * (0.62 + 0.70 * rnd()), len, rake: 0.80 - 0.22 * cheek - 0.16 * crest + 0.12 * (rnd() - 0.5), tone: (0.60 + 0.22 * back + 0.28 * rnd()) * (1 + 0.45 * patch) });
        }
        z -= w * 2.15;
        row++;
      }
      // the brow: ranks of spikes, small at the nose, tall over the eye, leaning into the horns
      const curve = browCurve(s);
      for (let k = 0; k < 46; k++) {
        const t = 0.02 + 0.96 * (k / 45);
        const rank = k % 3;
        const p = curve.getPointAt(t);
        const a = (rank - 1) * 0.75 + 0.30 * (rnd() - 0.5) + 0.25;
        const n = new THREE.Vector3(s * Math.sin(a), Math.cos(a), 0);
        p.addScaledVector(n, browR(t) * 0.86);
        const len = (0.07 + 0.16 * Math.pow(t, 1.3)) * (rank === 1 ? 1.15 : 0.80) * (0.70 + 0.60 * rnd());
        list.push({ p, n, w: 0.040 + 0.17 * len, len, rake: 0.42 + 0.22 * rnd(), tone: 0.72 + 0.40 * rnd() });
      }
      for (let k = 0; k < 40; k++) {
        const t = 0.05 + 0.90 * ((k + rnd()) / 40);
        const p = curve.getPointAt(t);
        const a = 1.05 + 0.55 * rnd();
        const n = new THREE.Vector3(s * Math.sin(a), Math.cos(a), 0);
        p.addScaledVector(n, browR(t) * 0.92);
        const len = 0.05 + 0.13 * t * (0.6 + rnd());
        list.push({ p, n, w: 0.036 + 0.028 * rnd(), len, rake: 0.78, tone: 0.45 + 0.45 * rnd() });
      }
      // and between the roots of the horns
      for (let k = 0; k < 34; k++) {
        const p = new THREE.Vector3();
        const n = new THREE.Vector3();
        skullSurface(0.85 - 1.25 * rnd(), HALF_PI - s * (0.10 + 1.75 * (k + rnd()) / 34), p, n);
        const len = 0.10 + 0.14 * rnd();
        list.push({ p, n, w: 0.045 + 0.15 * len, len, rake: 0.50 + 0.22 * rnd(), tone: 0.70 + 0.45 * rnd() });
      }
    }
    spikeScales(cranium, list, 'headScales');
  }

  // ------------------------------------------------------------------
  // V6 — Lower jaw. Hinge sits at the mouth corner; opens to ~50 deg.
  // ------------------------------------------------------------------
  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';
  jawPivot.position.set(0, -0.560, 0.12);
  cranium.add(jawPivot);
  const jawRings = [
    { z: -0.38, cy: -0.20, rx: 0.66, ry: 0.30, sq: 0.88 },
    { z: 0.37, cy: -0.27, rx: 0.93, ry: 0.36, keel: 0.04, trough: 0.16, sq: 0.80 },
    { z: 1.35, cy: -0.28, rx: 0.90, ry: 0.46, keel: 0.03, trough: 0.22, sq: 0.80 },
    { z: 2.34, cy: -0.25, rx: 0.79, ry: 0.46, keel: 0.03, trough: 0.22, sq: 0.82 },
    { z: 2.97, cy: -0.23, rx: 0.63, ry: 0.44, keel: 0.03, trough: 0.20, sq: 0.84 },
    { z: 3.44, cy: -0.23, rx: 0.535, ry: 0.44, keel: 0.03, trough: 0.18, sq: 0.86 },
    { z: 3.79, cy: -0.205, rx: 0.445, ry: 0.375, keel: 0.03, trough: 0.14, sq: 0.84 },
    { z: 3.96, cy: -0.165, rx: 0.345, ry: 0.275, trough: 0.08, sq: 0.92 },
    { z: 4.14, cy: -0.13, rx: 0.235, ry: 0.185, sq: 0.90 },
    { z: 4.20, cy: -0.12, rx: 0.11, ry: 0.11, sq: 1.0 },
  ].map((r) => ({ ...r, rx: r.rx * FX(r.z + 0.12), ry: r.ry * 1.22, cy: r.cy * 1.08, trough: r.trough ? r.trough * 1.2 : 0 }));
  const jawStamps = [
    { a: [0.86, -0.30, 0.59], r: 0.55, amp: 0.08 },                        // masseter
    { a: [0.60, -0.42, 3.29], b: [0.86, -0.46, 0.92], r: 0.20, amp: 0.05 },  // mandibular ridge
    { a: [0.34, -0.42, 3.54], r: 0.26, amp: 0.06 },                        // chin knuckles
  ].map((s) => ({ ...s, a: [s.a[0] * FX(s.a[2]), s.a[1] * 1.15, s.a[2]], b: s.b && [s.b[0] * FX(s.b[2]), s.b[1] * 1.15, s.b[2]], r: s.r * 1.1 }));
  {
    const geo = sculptedLoft(denseRings(jawRings, 0.072), 60, true, true, 1, 2);
    applyStamps(geo, jawStamps);
    const jaw = new THREE.Mesh(tintHead(craggyDisplace(geo, 0.020, 3.4, 0.3), 1), matHead);
    jaw.name = 'jaw';
    jawPivot.add(jaw);
  }
  // A loft pinches its texture at the pole, and his nose is blunt enough to show it:
  // nose and chin get a shallow cap with scales laid flat across it
  const bluntCap = (surface, z, cy, zTip) => {
    const RN = 9;
    const CN = 40;
    const positions = [];
    const uvs = [];
    const indices = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    for (let i = 0; i <= RN; i++) {
      const q = i / RN;
      for (let j = 0; j < CN; j++) {
        surface(z, (j / CN) * Math.PI * 2, P, N);
        P.addScaledVector(N, 0.006);
        const x = P.x * q;
        const y = cy + (P.y - cy) * q;
        const n = valueNoise3(x * 5 + 3, y * 5, z);
        positions.push(x, y, zTip + (P.z - zTip) * Math.pow(q, 3.2) + 0.016 * n * (1 - q));
        uvs.push(x / PLATE_TILE * 1.6, y / PLATE_TILE * 1.6);
        if (i < RN) {
          const j1 = (j + 1) % CN;
          const a = i * CN;
          indices.push(a + j, a + CN + j, a + CN + j1, a + j, a + CN + j1, a + j1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new THREE.Mesh(tintHead(g, 1), matHead);
  };
  const noseCap = bluntCap(skullSurface, 4.33, -0.20, 4.40);
  noseCap.name = 'noseCap';
  cranium.add(noseCap);
  const chinCap = bluntCap((z, a, P, N) => stampedSurface(jawRings, jawStamps, z, a, P, N), 4.13, -0.17, 4.235);
  chinCap.name = 'chinCap';
  jawPivot.add(chinCap);
  {
    const list = [];
    let seed = 2900;
    const rnd = () => hash01(seed++);
    for (const s of [-1, 1]) {
      const FAN = new THREE.Vector3(s * 0.42, -0.10, -1).normalize();
      let z = 4.13;
      let row = 0;
      while (z > -0.15) {
        const back = Math.max(0, 1 - z / 3.85);
        const w = 0.042 + 0.044 * back;
        const step = w * 2.5 / ringAtZ(jawRings, z).rx;
        for (let d = 1.36 + (row % 2) * step * 0.5; d < 2.95; d += step) {
          const p = new THREE.Vector3();
          const n = new THREE.Vector3();
          stampedSurface(jawRings, jawStamps, z + (rnd() - 0.5) * w, HALF_PI - s * (d + (rnd() - 0.5) * step * 0.4), p, n);
          const patch = valueNoise3(p.x * 2.4 + 5 * s, p.y * 2.4 + 7, p.z * 1.9);
          if (rnd() < 0.10 + 0.5 * patch) continue;
          const edge = bump(d, 2.02, 0.34);             // the rank along the jawbone stands out
          const tall = rnd();
          const len = w * (1.0 + 1.1 * back + (1.6 + 4.6 * back) * edge * tall);
          list.push({ p, n, w: w * (0.60 + 0.70 * rnd()) + 0.05 * len, len, rake: 0.76 - 0.26 * edge * tall + 0.12 * (rnd() - 0.5), tone: (0.58 + 0.22 * back + 0.28 * rnd()) * (1 + 0.45 * patch), sweep: FAN });
        }
        z -= w * 2.15;
        row++;
      }
    }
    spikeScales(jawPivot, list, 'jawScales');
  }
  { // the crest begins on the crown
    const fin = new THREE.Mesh(webbedCrest({
      seat: (k, P, N) => skullSurface(0.75 + (-0.55 - (0.75)) * k, HALF_PI, P, N),
      rays: 4, height: (k) => 0.30 + 0.60 * k, lean: 0.86, web: 0x96382e, rim: 0xcc6a58, ray: 0x9a4a3a, sag: 0.55, thick: 0.075,
    }), matFin);
    fin.name = 'crownCrest';
    cranium.add(fin);
  }
  // Mouth linings: thin wet sheets that follow the bony vault / tongue bed
  const LIP_A = -0.74;                       // upper lip rim angle on the skull
  const LIP_B = 0.74;                        // lower lip rim angle on the jaw
  function rim(rings, a, z, s, out) {
    const r = ringAtZ(rings, z);
    const p = sculptedCross(r, a);
    return out.set(s * p.x, r.cy + p.y, z);
  }
  function liningSheet(rings, z0, z1, aMid, aHalf, rows, cols, offset) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= rows; i++) {
      const z = z0 + (z1 - z0) * (i / rows);
      const r = ringAtZ(rings, z);
      for (let j = 0; j <= cols; j++) {
        const u = (j / cols) * 2 - 1;
        const p = sculptedCross(r, aMid + u * aHalf);
        positions.push(p.x * 0.985, r.cy + p.y + offset(z, u), z);
        uvs.push(j / cols, i / rows);
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = i * (cols + 1) + j;
        const b = a + cols + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  {
    // vaulted palate: transverse rugae + median raphe
    const palate = new THREE.Mesh(liningSheet(skullRings, -0.45, 4.12, -HALF_PI, 0.80, 64, 16, (z, u) =>
      -0.034 - (0.004 + 0.011 * Math.max(0, Math.min(1, z - 0.6))) * Math.pow(0.5 + 0.5 * Math.sin(z * 19 + u * u * 2.4), 2) * (1 - u * u) - 0.030 * Math.exp(-(u / 0.07) * (u / 0.07))), matMouth);
    palate.name = 'palateLining';
    cranium.add(palate);
    const floor = new THREE.Mesh(liningSheet(jawRings, 0.10, 3.88, HALF_PI, 0.80, 32, 12, (z, u) =>
      0.028 + 0.010 * Math.sin(z * 9) * (1 - u * u)), matMouth);
    floor.name = 'jawLining';
    jawPivot.add(floor);
  }

  // Dark fleshy tongue: deep median groove, papillae ripple, lifted forked tip
  {
    const tongue = new THREE.Mesh(craggyDisplace(sculptedLoft([
      { z: -0.10, cy: -0.16, rx: 0.34, ry: 0.20, sq: 0.95 },
      { z: 0.45, cy: -0.08, rx: 0.42, ry: 0.22, trough: 0.06, sq: 0.90 },
      { z: 1.05, cy: -0.02, rx: 0.40, ry: 0.20, trough: 0.11, sq: 0.88 },
      { z: 1.65, cy: -0.05, rx: 0.33, ry: 0.16, trough: 0.11, sq: 0.88 },
      { z: 2.20, cy: -0.04, rx: 0.26, ry: 0.12, trough: 0.08, sq: 0.90 },
      { z: 2.65, cy: 0.03, rx: 0.19, ry: 0.085, trough: 0.05, sq: 0.92 },
      { z: 2.92, cy: 0.11, rx: 0.12, ry: 0.055, trough: 0.03, sq: 0.95 },
    ], 28, true, true, 7), 0.012, 9.0, 0.2), matTongue);
    tongue.name = 'tongue';
    tongue.scale.x = 1.10;
    jawPivot.add(tongue);
    for (const s of [-1, 1]) {
      jawPivot.add(new THREE.Mesh(tubeAlongCurve([
        new THREE.Vector3(s * 0.05, 0.09, 2.82), new THREE.Vector3(s * 0.09, 0.16, 3.04), new THREE.Vector3(s * 0.17, 0.25, 3.26),
      ], (t) => 0.052 * Math.pow(1 - t, 0.7) + 0.006, 10, 9, null, true, true), matTongue));
    }
  }

  // ------------------------------------------------------------------
  // Ivory teeth, conical and uneven; the front ones show through the lips. Tooth tables: [z, length]. War-canines
  // alternate with smaller recurved teeth; every tooth gets its own lean,
  // recurve and wear from a hash, so left and right never mirror exactly.
  // ------------------------------------------------------------------
  const toothRoot = new THREE.Color(0x6a5a44);
  const toothMid = new THREE.Color(0xbfa676);
  const toothTip = new THREE.Color(0xe6d4a8);
  function toothColor(seed) {
    const stain = 0.75 + 0.5 * hash01(seed + 3.3);
    return (t, col) => {
      if (t < 0.30) col.copy(toothRoot).lerp(toothMid, t / 0.30);
      else col.copy(toothMid).lerp(toothTip, Math.pow(Math.min(1, (t - 0.30) / (0.70 * stain)), 1.6));
      col.multiplyScalar(0.92 + 0.08 * Math.sin(t * 34 + seed)); // enamel banding
    };
  }
  /** up = -1 hangs from the maxilla, +1 rises from the mandible. */
  function addTooth(parent, base, s, up, len, seed) {
    const L = len * (0.74 + 0.46 * hash01(seed));
    const outX = s * (0.05 + 0.13 * hash01(seed + 1.7)) * L;
    const zj = (hash01(seed + 2.9) - 0.5) * 0.10 * L;
    const r = 0.024 + 0.080 * L;
    const blunt = hash01(seed + 5.1) < 0.22 ? 0.020 : 0.006; // some tips are worn
    const at = (k, x, z) => new THREE.Vector3(base.x + x, base.y + up * L * k, base.z + z);
    const mesh = new THREE.Mesh(tubeAlongCurve([
      at(-0.12, 0, 0), at(0.24, outX * 0.7, 0.075 * L + zj), at(0.58, outX, 0.070 * L + zj),
      at(0.84, outX * 0.85, -0.045 * L + zj), at(1.0, outX * 0.6, -0.175 * L + zj),
    ], (t) => r * Math.pow(1 - t, 0.70) + blunt * t, L > 0.4 ? 18 : 12, L > 0.4 ? 12 : 9, toothColor(seed), true, true), matTooth);
    parent.add(mesh);
  }
  const UPPER_TEETH = [[3.98, 0.19], [3.83, 0.32], [3.67, 0.15], [3.52, 0.22], [3.36, 0.14], [3.18, 0.29], [3.01, 0.15], [2.84, 0.20], [2.66, 0.12], [2.47, 0.19], [2.27, 0.11], [2.06, 0.14], [1.84, 0.10]];
  const LOWER_TEETH = [[3.80, 0.29], [3.66, 0.15], [3.50, 0.22], [3.33, 0.12], [3.15, 0.25], [2.96, 0.14], [2.77, 0.20], [2.57, 0.12], [2.36, 0.16], [2.14, 0.11], [1.92, 0.12]];
  {
    const b = new THREE.Vector3();
    for (const s of [-1, 1]) {
      UPPER_TEETH.forEach(([z, len], i) => {
        rim(skullRings, LIP_A - 0.10, z, s, b);
        b.x *= 0.97;
        addTooth(cranium, b, s, -1, len, 11 + i * 3.7 + (s > 0 ? 0 : 71));
      });
      LOWER_TEETH.forEach(([z, len], i) => {
        rim(jawRings, LIP_B + 0.12, z, s, b);
        b.x *= 0.95;
        b.y -= 0.03;
        addTooth(jawPivot, b, s, 1, len, 131 + i * 4.3 + (s > 0 ? 0 : 53));
      });
      addTooth(cranium, b.set(s * 0.09, -0.36, 4.14), s, -1, 0.16, 201 + s);
      addTooth(cranium, b.set(s * 0.21, -0.36, 4.09), s, -1, 0.19, 221 + s);
      addTooth(jawPivot, b.set(s * 0.08, -0.08, 3.92), s, 1, 0.14, 211 + s);
      addTooth(jawPivot, b.set(s * 0.18, -0.08, 3.87), s, 1, 0.15, 231 + s);
    }
  }
  // Wet dark gums: one continuous festooned band per jaw, swelling
  // around every tooth root and closing around the front of the muzzle.
  function gumBand(rings, a, teeth, zBack, front, r0) {
    const pts = [];
    const v = new THREE.Vector3();
    const zMax = teeth[0][0] + 0.02;
    const N = 9;
    for (let i = 0; i <= N; i++) pts.push(rim(rings, a, zBack + (zMax - zBack) * (i / N), 1, v).clone());
    pts.push(front);
    for (let i = N; i >= 0; i--) pts.push(rim(rings, a, zBack + (zMax - zBack) * (i / N), -1, v).clone());
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const q = new THREE.Vector3();
    return tubeAlongCurve(pts, (t) => {
      curve.getPointAt(Math.max(0, Math.min(1, t)), q);
      let swell = 0;
      for (const [z, len] of teeth) swell = Math.max(swell, bump(q.z, z, 0.075 + 0.05 * len) * (0.4 + len));
      return Math.min(1, 6 * Math.min(t, 1 - t) + 0.25) * (r0 + 0.030 * swell);
    }, 124, 8, null, true, true);
  }
  cranium.add(new THREE.Mesh(gumBand(skullRings, LIP_A - 0.04, UPPER_TEETH, 0.95, new THREE.Vector3(0, -0.36, 4.15), 0.034), matGum));
  jawPivot.add(new THREE.Mesh(gumBand(jawRings, LIP_B + 0.05, LOWER_TEETH, 0.95, new THREE.Vector3(0, -0.08, 3.93), 0.030), matGum));

  // ------------------------------------------------------------------
  // Cheek membranes: thin skin stretched from the hinge to the back teeth. The
  // free front edge is drawn back in a concave arc as the jaw drops, and the
  // fire glows through it.
  // ------------------------------------------------------------------
  const CHEW_COLS = 13;
  const CHEW_ROWS = 15;
  const CHEEK_FRONT_Z = 1.60;
  const cheekWebs = [];
  // u = 0 at the hinge .. 1 at the free edge; v along the muscle fibres
  const cheekGlow = makeCanvasTexture(256, (ctx, w) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#ff8a1e');
    g.addColorStop(0.45, '#c8440c');
    g.addColorStop(0.85, '#5c1606');
    g.addColorStop(1, '#2a0a04');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
    const r = seededRandom(0xc4ee);
    for (let i = 0; i < 90; i++) { // muscle fibres and vessels stand dark against the light
      const x = r() * w;
      strokePath(ctx, [[x, 0], [x + (r() - 0.5) * 26, w * 0.35], [x + (r() - 0.5) * 34, w * 0.7], [x + (r() - 0.5) * 20, w]], `rgba(34,6,2,${0.10 + 0.32 * r()})`, 1 + 4 * r(), 1 + 2 * r());
    }
  }, 1, 1);
  if (cheekGlow) cheekGlow.colorSpace = THREE.SRGBColorSpace;
  const matCheek = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.55, metalness: 0.0, clearcoat: 0.45, clearcoatRoughness: 0.35, side: THREE.DoubleSide,
    emissive: 0xffffff, emissiveMap: cheekGlow, emissiveIntensity: 0,
  });
  if (!cheekGlow) matCheek.emissive.setHex(0x7a2408);
  {
    const idx = [];
    for (let r = 0; r < CHEW_ROWS - 1; r++) {
      for (let c = 0; c < CHEW_COLS - 1; c++) {
        const a = r * CHEW_COLS + c;
        const b = a + CHEW_COLS;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const cA = new THREE.Color(0x7a3420);
    const cB = new THREE.Color(0x431a12);
    const tmpC = new THREE.Color();
    for (const s of [-1, 1]) {
      const maxA = [];
      const jawB = [];
      for (let c = 0; c < CHEW_COLS; c++) {
        const t = c / (CHEW_COLS - 1);
        const v = new THREE.Vector3();
        maxA.push(rim(skullRings, LIP_A, -0.34 + t * (CHEEK_FRONT_Z + 0.34), s, v).clone());
        jawB.push(rim(jawRings, LIP_B, -0.37 + t * (CHEEK_FRONT_Z + 0.25), s, v).clone());
      }
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(CHEW_COLS * CHEW_ROWS * 3);
      const col = new Float32Array(CHEW_COLS * CHEW_ROWS * 3);
      const uv = new Float32Array(CHEW_COLS * CHEW_ROWS * 2);
      for (let r = 0; r < CHEW_ROWS; r++) {
        for (let c = 0; c < CHEW_COLS; c++) {
          const vi = r * CHEW_COLS + c;
          tmpC.copy(c % 2 === 0 ? cA : cB).multiplyScalar(0.70 + 0.30 * (c / (CHEW_COLS - 1)));
          col[vi * 3] = tmpC.r;
          col[vi * 3 + 1] = tmpC.g;
          col[vi * 3 + 2] = tmpC.b;
          uv[vi * 2] = c / (CHEW_COLS - 1);
          uv[vi * 2 + 1] = r / (CHEW_ROWS - 1);
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, matCheek);
      mesh.name = (s < 0 ? 'left' : 'right') + 'CheekWeb';
      mesh.frustumCulled = false;
      cranium.add(mesh);
      cheekWebs.push({ s, mesh, geo, pos, maxA, jawB });
    }
  }

  // V6 — live gular pouch: scaled throat skin from the jaw underside to the
  // neck, rebuilt every frame so his fire never shows through a gap.
  const GULAR_COLS = 25;
  const GULAR_ROWS = 11;
  const gular = { jaw: [], neck: [], pos: new Float32Array(GULAR_COLS * GULAR_ROWS * 3), geo: new THREE.BufferGeometry() };
  {
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const uv = new Float32Array(GULAR_COLS * GULAR_ROWS * 2);
    const idx = [];
    for (let c = 0; c < GULAR_COLS; c++) {
      const u = c / (GULAR_COLS - 1);
      const a = Math.PI * (0.94 + 1.12 * u);          // left cheek -> under -> right cheek
      stampedSurface(jawRings, jawStamps, 0.95, a, P, N);
      gular.jaw.push(P.clone().addScaledVector(N, 0.012 - 0.09 * Math.pow(Math.abs(2 * u - 1), 3))); // its sides tuck in behind the mandible
      loftPoint(bodyRings, HEAD_Z - 1.05, a, P);        // rest space -> neckSegment5-local
      gular.neck.push(new THREE.Vector3(P.x * 1.015, (P.y - NECK_ROOT_Y) * 1.015, P.z - (HEAD_Z - neckSegLen)));
      for (let r = 0; r < GULAR_ROWS; r++) {
        uv[(r * GULAR_COLS + c) * 2] = u * 2.4;
        uv[(r * GULAR_COLS + c) * 2 + 1] = (r / (GULAR_ROWS - 1)) * 0.80;
      }
    }
    for (let r = 0; r < GULAR_ROWS - 1; r++) {
      for (let c = 0; c < GULAR_COLS - 1; c++) {
        const a = r * GULAR_COLS + c;
        const b = a + GULAR_COLS;
        idx.push(a, b, a + 1, b, b + 1, a + 1); // rows run -Z, sweep CCW => outward
      }
    }
    gular.geo.setAttribute('position', new THREE.BufferAttribute(gular.pos, 3));
    gular.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    gular.geo.setIndex(idx);
    const mesh = new THREE.Mesh(gular.geo, matGular);
    mesh.name = 'gularPouch';
    mesh.frustumCulled = false;
    cranium.add(mesh);
  }

  // V6 — 5 saliva filaments between the MID canines / premolars. Hourglass
  // radius 0.010 m at the gums -> 0.005 m waist, inward-bowed catenary.
  const SALIVA_R_END = 0.010;
  const SALIVA_R_WAIST = 0.005;
  const SAL_SEGS = 18;
  const SAL_RAD = 6;
  const salivaStrands = [];
  {
    const idx = [];
    for (let i = 0; i < SAL_SEGS; i++) {
      for (let j = 0; j < SAL_RAD; j++) {
        const a = i * (SAL_RAD + 1) + j;
        const b = a + SAL_RAD + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    // [side, upper z, lower z, sag]
    const defs = [[-1, 2.58, 2.34, 0.16], [1, 2.58, 2.34, 0.20], [-1, 2.06, 1.84, 0.13], [1, 2.30, 2.08, 0.15], [1, 1.82, 1.62, 0.10]];
    for (const [s, zu, zl, sag] of defs) {
      const up = rim(skullRings, LIP_A - 0.10, zu, s, new THREE.Vector3());
      const lo = rim(jawRings, LIP_B + 0.12, zl, s, new THREE.Vector3());
      up.y -= 0.16;   // hangs from the inner tooth flank, not the lip skin
      lo.y += 0.14;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((SAL_SEGS + 1) * (SAL_RAD + 1) * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
      geo.setIndex(idx);
      geo.userData.strand = { rEnd: SALIVA_R_END, rWaist: SALIVA_R_WAIST, upperZ: zu, lowerZ: zl };
      const mesh = new THREE.Mesh(geo, matSaliva);
      mesh.frustumCulled = false;
      mesh.visible = false;
      cranium.add(mesh);
      salivaStrands.push({ mesh, geo, pos, up, lo, sag, s });
    }
  }
  const _cheekJM = new THREE.Matrix4();
  const _cheekOne = new THREE.Vector3(1, 1, 1);
  const _cheekB = new THREE.Vector3();
  const _salA = new THREE.Vector3();
  const _headInv = new THREE.Matrix4();

  function updateMouth() {
    _cheekJM.compose(jawPivot.position, jawPivot.quaternion, _cheekOne);
    const open01 = Math.min(1, Math.max(0, jawPivot.rotation.x / MAX_JAW));
    for (const cw of cheekWebs) {
      const p = cw.pos;
      for (let c = 0; c < CHEW_COLS; c++) {
        const A = cw.maxA[c];
        const f = c / (CHEW_COLS - 1);
        _cheekB.copy(cw.jawB[c]).applyMatrix4(_cheekJM);
        for (let r = 0; r < CHEW_ROWS; r++) {
          const t = r / (CHEW_ROWS - 1);
          const arc = Math.sin(Math.PI * t);
          const vi = (r * CHEW_COLS + c) * 3;
          const pull = arc * open01 * f * f;
          p[vi] = A.x + (_cheekB.x - A.x) * t + cw.s * (0.035 * arc * (1 - open01) - 0.10 * pull)
            - cw.s * 0.018 * (c % 2) * arc;                     // muscle striations
          p[vi + 1] = A.y + (_cheekB.y - A.y) * t;
          p[vi + 2] = A.z + (_cheekB.z - A.z) * t - 0.52 * pull; // concave free edge
        }
      }
      cw.geo.attributes.position.needsUpdate = true;
      cw.geo.computeVertexNormals();
    }

    // gular pouch: jaw rim (hinge space) -> neck rim (neckSegment5 space)
    _headInv.compose(headGroup.position, headGroup.quaternion, _cheekOne).multiply(cranium.matrix).invert();
    for (let c = 0; c < GULAR_COLS; c++) {
      _cheekB.copy(gular.jaw[c]).applyMatrix4(_cheekJM);
      _salA.copy(gular.neck[c]).applyMatrix4(_headInv);
      for (let r = 0; r < GULAR_ROWS; r++) {
        const t = r / (GULAR_ROWS - 1);
        const vi = (r * GULAR_COLS + c) * 3;
        const k = 1 + 0.10 * Math.sin(Math.PI * t) + 0.012 * Math.sin(t * 26); // slack folds
        gular.pos[vi] = (_cheekB.x + (_salA.x - _cheekB.x) * t) * k;
        gular.pos[vi + 1] = _cheekB.y + (_salA.y - _cheekB.y) * t;
        gular.pos[vi + 2] = _cheekB.z + (_salA.z - _cheekB.z) * t;
      }
    }
    gular.geo.attributes.position.needsUpdate = true;
    gular.geo.computeVertexNormals();

    const salivaOn = jawPivot.rotation.x > 0.25;
    for (const st of salivaStrands) {
      st.mesh.visible = salivaOn;
      if (!salivaOn) continue;
      _salA.copy(st.lo).applyMatrix4(_cheekJM);
      const dx = _salA.x - st.up.x;
      const dy = _salA.y - st.up.y;
      const dz = _salA.z - st.up.z;
      const nrm = st.geo.attributes.normal.array;
      let v = 0;
      for (let i = 0; i <= SAL_SEGS; i++) {
        const t = i / SAL_SEGS;
        const sag = st.sag * 4 * t * (1 - t);
        const cx = st.up.x + dx * t - st.s * sag;             // bows into the mouth
        const cy = st.up.y + dy * t;
        const cz = st.up.z + dz * t - sag * 0.55;
        const w = 2 * t - 1;
        const r = SALIVA_R_WAIST + (SALIVA_R_END - SALIVA_R_WAIST) * w * w;
        for (let j = 0; j <= SAL_RAD; j++) {
          const a = (j / SAL_RAD) * Math.PI * 2;
          nrm[v] = Math.cos(a);
          nrm[v + 1] = 0;
          nrm[v + 2] = Math.sin(a);
          st.pos[v] = cx + nrm[v] * r;
          st.pos[v + 1] = cy;
          st.pos[v + 2] = cz + nrm[v + 2] * r;
          v += 3;
        }
      }
      st.geo.attributes.position.needsUpdate = true;
      st.geo.attributes.normal.needsUpdate = true;
    }
  }

  // Deep pharynx: closed-back BackSide gullet, vertex-graded
  // from black at the fauces to ember at the bottom of the throat.
  {
    const geo = sculptedLoft([
      { z: -1.60, cy: -0.34, rx: 0.26, ry: 0.24 },
      { z: -1.05, cy: -0.44, rx: 0.42, ry: 0.34 },
      { z: -0.45, cy: -0.58, rx: 0.56, ry: 0.38 },
      { z: 0.10, cy: -0.68, rx: 0.54, ry: 0.42 },
      { z: 0.55, cy: -0.68, rx: 0.58, ry: 0.40 },
    ], 24, true, false, 4);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let v = 0; v < p.count; v++) {
      const d = Math.max(0, Math.min(1, (0.45 - p.getZ(v)) / 1.7)); // 0 fauces .. 1 gullet
      const rib = 0.90 + 0.10 * Math.sin(p.getZ(v) * 17 + p.getX(v) * 3);
      col[v * 3] = 0.010 + Math.pow(d, 1.9) * rib * 0.85;
      col[v * 3 + 1] = 0.003 + Math.pow(d, 2.8) * rib * 0.24;
      col[v * 3 + 2] = 0.002 + Math.pow(d, 4.0) * rib * 0.04;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pharynx = new THREE.Mesh(geo, matPharynx);
    pharynx.name = 'pharynx';
    cranium.add(pharynx);
  }
  const throatLight = new THREE.PointLight(VERMAX_META.colors.fire, 0, 2.2 * DU, 2);
  throatLight.position.set(0, -0.84, 0.20);
  cranium.add(throatLight);
  // ------------------------------------------------------------------
  // WINGS — skeleton. Shoulder -> elbow -> wrist -> 4 fingers of 3 hinged
  // phalanges each. Spread semi-span 35.0 du = 18.0 m.
  // ------------------------------------------------------------------
  const WING_SHOULDER_X = 2.42;
  const WING_SHOULDER_Y = 10.02; // seated IN the shoulder girdle
  const WING_SHOULDER_Z = 2.35;
  const wings = [];
  const MEM_COLS = 25; // across the panel, bone to bone (u)
  const MEM_ROWS = 17; // wrist -> trailing edge (v)
  const MEM_N = MEM_COLS * MEM_ROWS;
  const _one3 = new THREE.Vector3(1, 1, 1);
  const _pt = new THREE.Vector3();

  function samplePolyline(pts, v, out) {
    const f = Math.min(0.9999, Math.max(0, v)) * 3;
    const i = Math.floor(f);
    return out.copy(pts[i]).lerp(pts[i + 1], f - i);
  }

  /** Re-axis a slanted bone mesh so its bounding box hugs it (tight Box3 / culling). */
  function alignToBone(mesh, dir) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
    mesh.geometry.applyQuaternion(mesh.quaternion.clone().invert());
    return mesh;
  }

  function buildWing(side) {
    const label = side < 0 ? 'left' : 'right';
    const pivot = side < 0 ? leftWingPivot : rightWingPivot;
    pivot.position.set(side * WING_SHOULDER_X, WING_SHOULDER_Y, WING_SHOULDER_Z);
    const V = (x, y, z) => new THREE.Vector3(side * x, y, z);

    const elbowPos = V(7.3, 1.25, -1.4);
    const wristPos = V(9.0, -0.8, 2.1); // elbow-local

    // Humerus rooted deep INSIDE the girdle: deltoid cap -> biceps / triceps
    // belly -> elbow condyle. These arms also carry the front of the animal.
    const humPts = [V(-1.25, -0.95, -0.10), V(0.10, 0.02, 0), V(3.7, 0.95, -0.70), elbowPos];
    const humR = (t) => profile([[0, 1.18], [0.14, 1.16], [0.30, 0.96], [0.50, 0.84], [0.80, 0.56], [0.94, 0.66], [1, 0.62]], t);
    pivot.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve(humPts, humR, 52, 30, null, true, true), 0.050, 1.6, 0.6), matScale));
    thornsAlongCurve(pivot, humPts, humR, 0.26, 0.94, 18,
      [V(0, 0.80, -0.60), V(0.15, 0.45, -0.89), V(0, 0.95, 0.10)],
      (t, k) => (0.44 - 0.14 * t) * (0.85 + 0.3 * hash01(k * 2.3 + side * 53)), 0.80);

    const elbow = new THREE.Group();
    elbow.name = label + 'Elbow';
    elbow.position.copy(elbowPos);
    pivot.add(elbow);
    // armored elbow spurs, swept back so they never pierce the propatagium
    for (const [x0, x1, y1, z1, r] of [[0, 0.40, -0.85, -1.75, 0.24], [0.14, 0.42, -0.20, -1.25, 0.15], [-0.10, -0.10, 0.55, -1.30, 0.14]]) {
      elbow.add(new THREE.Mesh(tubeAlongCurve([
        V(x0, 0.05, -0.10), V((x0 + x1) * 0.55, y1 * 0.35, z1 * 0.52), V(x1, y1, z1),
      ], (t) => r * Math.pow(1 - t, 0.8) + 0.012, 16, 10, hornColor, true, true), matHorn));
    }

    // the joint itself: a knobbed ball the two bones roll around when he folds
    const joint = new THREE.Mesh(craggyDisplace(new THREE.SphereGeometry(0.735, 26, 18), 0.05, 1.8, 0.2), matScale);
    joint.name = label + 'ElbowJoint';
    elbow.add(joint);

    // Forearm: flexor belly near the elbow, tendinous toward a heavy wrist
    const forePts = [V(0, 0, 0), wristPos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.22, 0)), wristPos];
    const foreR = (t) => profile([[0, 0.62], [0.10, 0.66], [0.28, 0.70], [0.62, 0.48], [0.86, 0.39], [0.96, 0.49], [1, 0.46]], t);
    elbow.add(alignToBone(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve(forePts, foreR, 52, 26, null, true, true), 0.040, 1.8, 0.6), matScale), wristPos));
    thornsAlongCurve(elbow, forePts, foreR, 0.10, 0.90, 14,
      [V(0, 0.70, -0.72), V(0.10, 0.40, -0.92), V(0, 0.98, 0.05)],
      (t, k) => (0.36 - 0.10 * t) * (0.85 + 0.3 * hash01(k * 4.1 + side * 67)), 0.82);
    for (let k = 0; k < 6; k++) {
      const ed = [V(0.30, 0.60, -0.75), V(0.60, 0.30, -0.75), V(0, 0.90, -0.40), V(0.80, 0.50, -0.30), V(0.20, 0.20, -1.0), V(-0.4, 0.7, -0.6)][k].normalize();
      addThorn(elbow, ed.clone().multiplyScalar(0.60), ed, 0.32 + 0.14 * hash01(k + side * 71), 0.85);
    }

    // Wrist: knuckle he walks on, massive thumb claw + secondary claw (+Z)
    const wrist = new THREE.Group();
    wrist.name = label + 'Wrist';
    wrist.position.copy(wristPos);
    elbow.add(wrist);
    const knuckle = new THREE.Mesh(craggyDisplace(sculptedLoft([
      { z: -0.62, rx: 0.20, ry: 0.18 },
      { z: -0.40, rx: 0.50, ry: 0.44, sq: 0.92 },
      { z: 0.05, rx: 0.64, ry: 0.55, ridge: 0.06, sq: 0.90 },
      { z: 0.46, rx: 0.54, ry: 0.46, sq: 0.90 },
      { z: 0.72, rx: 0.26, ry: 0.22 },
    ], 22, true, true, 5), 0.03, 3.0, 0.2), matScale);
    knuckle.name = label + 'WristKnuckle';
    wrist.add(knuckle);
    for (const [x, y, len, r, out] of [[0.10, -0.02, 2.05, 0.27, 0.30], [0.46, -0.08, 1.35, 0.19, 0.55], [-0.30, -0.08, 1.20, 0.18, -0.25]]) {
      const pts = [V(x, y, 0.30), V(x + out * 0.35, y + 0.20 * len, 0.30 + 0.42 * len), V(x + out * 0.75, y + 0.10 * len, 0.30 + 0.80 * len), V(x + out, y - 0.22 * len, 0.30 + 1.0 * len)];
      wrist.add(new THREE.Mesh(tubeAlongCurve(pts, (t) => r * Math.pow(1 - t, 0.75) + 0.012, 20, 12, null, true, true), matClaw));
      wrist.add(new THREE.Mesh(tubeAlongCurve(pts.slice(0, 2), (t) => r * (1.34 - 0.30 * t), 8, 12, null, true, true), matKeratin));
    }

    const chains = [
      [[0, 0, 0], [5.3, 0.27, 0.28], [10.7, 0.29, 0.09], [15.7, 0.19, -1.00]],
      [[0, 0, 0], [4.75, 0.10, -1.80], [9.2, -0.10, -4.30], [13.0, -0.40, -7.40]],
      [[0, 0, 0], [3.65, -0.05, -3.05], [6.8, -0.40, -6.75], [9.4, -0.85, -10.85]],
      [[0, 0, 0], [2.1, -0.20, -4.15], [3.75, -0.65, -8.85], [4.8, -1.15, -13.55]],
    ];
    // finger = 3 hinged phalanges; `link` = joint-to-joint vectors
    const fingers = chains.map((chain, f) => {
      const J = chain.map((p) => V(p[0], p[1], p[2]));
      const link = [J[1].clone(), J[2].clone().sub(J[1]), J[3].clone().sub(J[2])];
      const hinges = [];
      let parent = wrist;
      for (let j = 0; j < 3; j++) {
        const h = new THREE.Group();
        h.name = `${label}Finger${f}_${j}`;
        if (j > 0) h.position.copy(link[j - 1]);
        parent.add(h);
        hinges.push(h);
        parent = h;
        const r0 = [0.40, 0.33, 0.32, 0.34][f] * [1, 0.70, 0.46][j];
        const r1 = [0.40, 0.33, 0.32, 0.34][f] * [0.70, 0.46, 0.10][j];
        h.add(alignToBone(new THREE.Mesh(tubeAlongCurve(
          [new THREE.Vector3(), link[j].clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.05, 0)), link[j]],
          (t) => (r0 + (r1 - r0) * t) * (0.86 + 0.14 * Math.cos(t * Math.PI * 2)) * (1 + 0.32 * (bump(t, 0, 0.06) + (j < 2 ? bump(t, 1, 0.06) : 0))) + 0.015,
          18, 10, null, true, true), matFinger), link[j]));
        // serrated crest: small dark blades down the back of the finger bone
        {
          const along = link[j].clone().normalize();
          const n = [8, 8, 7][j];
          for (let k = 0; k < n; k++) {
            const t = (k + 0.8) / (n + 0.6);
            const h0 = (0.30 - 0.055 * j - 0.03 * f) * (1 - 0.35 * t * (j === 2 ? 1.6 : 1)) * (k % 2 ? 0.80 : 1);
            const p = link[j].clone().multiplyScalar(t);
            p.y += 0.05 * Math.sin(Math.PI * t) + (r0 + (r1 - r0) * t) * 0.92;
            darkThorns.add(thornAnchors.length);
            addThorn(h, p, new THREE.Vector3(0, 1, 0), h0, 0.70, along, 0.9, 1.7);
          }
        }
        if (j > 0) { // armored knuckle spur on the dorsal side of the joint
          addThorn(h, new THREE.Vector3(0, r0 * 0.9, 0), new THREE.Vector3(0, 1, 0), 0.40 - 0.09 * j, 0.75, link[j].clone().normalize());
        }
      }
      const d = J[3].clone().normalize();
      const flat = Math.hypot(d.x, d.z);
      return {
        hinges, link, tipDir: d,
        flexAxis: new THREE.Vector3(-d.z / flat, 0, d.x / flat), // +angle bends the finger dorsally
        joints: [0, 1, 2, 3].map(() => new THREE.Vector3()),     // torso space, refreshed per frame
        flex: 0, flexV: 0,
      };
    });

    // Body attachment, FRONT -> REAR: armpit, ribs, flank, groin. The sail ends
    // ahead of the haunch, so the thigh moves freely behind it.
    const anchorRow = [[1.60, 1.10], [-0.10, 1.22], [-1.50, 1.36], [-2.55, 1.52]].map(([z, delta]) => {
      const p = new THREE.Vector3();
      const n = new THREE.Vector3();
      bodySurface(z, Math.PI / 2 - side * delta, p, n);
      return p.addScaledVector(n, -0.14);
    });

    const w = {
      side, pivot, elbow, wrist, fingers, anchorRow, elbowPos, wristPos, humPts, humR, forePts, foreR,
      L1: elbowPos.length(), L2: wristPos.length(), panels: [],
      pElbow: new THREE.Vector3(), pWrist: new THREE.Vector3(), restChord: 0,
      mP: new THREE.Matrix4(), mE: new THREE.Matrix4(), mW: new THREE.Matrix4(),
    };
    const fingerSource = (i) => (out4) => { for (let k = 0; k < 4; k++) out4[k].copy(fingers[i].joints[k]); };
    const flankSource = (out4) => { for (let k = 0; k < 4; k++) out4[k].copy(anchorRow[k]); };
    const armSource = (out4) => {
      out4[0].copy(pivot.position);
      out4[1].copy(pivot.position).lerp(w.pElbow, 0.62);
      out4[2].copy(w.pElbow).lerp(w.pWrist, 0.28);
      out4[3].copy(w.pWrist);
    };
    // Propatagial tendon: taut from shoulder to wrist; as the arm flexes it is
    // drawn back toward the elbow instead of hanging in the air.
    const chordSource = (out4) => {
      const ratio = pivot.position.distanceTo(w.pWrist) / (w.restChord || 1);
      const pull = 0.10 + 0.55 * Math.max(0, 1 - ratio);
      for (let k = 0; k < 4; k++) {
        out4[k].copy(pivot.position).lerp(w.pWrist, k / 3);
        if (k === 1 || k === 2) out4[k].lerp(w.pElbow, pull);
      }
    };

    // `arch`: concave scallop of the hem as a fraction of the local chord
    const panelDefs = [
      { a: fingerSource(3), b: flankSource, arch: 0.36, archPow: 0.78, skew: 0.10, arm: true, pleats: 7, pleatCap: 0.045 },
      { a: fingerSource(3), b: fingerSource(2), arch: 0.25, archPow: 0.75, skew: 0, pleats: 5 },
      { a: fingerSource(2), b: fingerSource(1), arch: 0.25, archPow: 0.75, skew: 0, pleats: 5 },
      { a: fingerSource(1), b: fingerSource(0), arch: 0.23, archPow: 0.75, skew: 0, pleats: 5 },
      { a: armSource, b: chordSource, arch: 0, archPow: 1, skew: 0, closed: true, pleats: 3 }, // propatagium
    ];
    const v4 = () => [0, 1, 2, 3].map(() => new THREE.Vector3());
    panelDefs.forEach((def, pi) => {
      const uvs = new Float32Array(MEM_N * 2);
      const uv1 = new Float32Array(MEM_N * 2);
      const indices = [];
      const tile = pi < 4 ? (side < 0 ? 0 : 4) + pi : 8; // battle-damage atlas tile
      const tu = (u) => ((tile % 3) + 0.01 + 0.98 * u) / 3;
      const tv = (v) => (Math.floor(tile / 3) + 0.01 + 0.98 * v) / 3;
      for (let r = 0; r < MEM_ROWS; r++) {
        for (let c = 0; c < MEM_COLS; c++) {
          const i = r * MEM_COLS + c;
          const u = c / (MEM_COLS - 1);
          const v = r / (MEM_ROWS - 1);
          uvs[i * 2] = pi % 2 ? 1 - u : u;
          uvs[i * 2 + 1] = v;
          uv1[i * 2] = tu(u);
          uv1[i * 2 + 1] = tv(v);
          if (r < MEM_ROWS - 1 && c < MEM_COLS - 1) indices.push(i, i + MEM_COLS, i + 1, i + MEM_COLS, i + MEM_COLS + 1, i + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(MEM_N * 3);
      const normals = new Float32Array(MEM_N * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo, matMembrane);
      mesh.name = label + 'WingPanel';
      mesh.frustumCulled = false;
      torsoGroup.add(mesh);
      // thickened hem following the scalloped trailing edge
      let border = null;
      if (pi < 4) {
        const bpos = new Float32Array(MEM_COLS * 9);
        const buv1 = new Float32Array(MEM_COLS * 6);
        const bidx = [];
        for (let c = 0; c < MEM_COLS; c++) {
          for (let k = 0; k < 3; k++) {
            buv1[(c * 3 + k) * 2] = tu(c / (MEM_COLS - 1));
            buv1[(c * 3 + k) * 2 + 1] = tv(0.975 + 0.0125 * k);
            if (c < MEM_COLS - 1 && k < 2) {
              const a = c * 3 + k;
              bidx.push(a, a + 3, a + 1, a + 3, a + 4, a + 1);
            }
          }
        }
        const bgeo = new THREE.BufferGeometry();
        bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3).setUsage(THREE.DynamicDrawUsage));
        bgeo.setAttribute('uv', new THREE.BufferAttribute(buv1, 2));
        bgeo.setAttribute('uv1', new THREE.BufferAttribute(buv1, 2));
        bgeo.setIndex(bidx);
        bgeo.computeVertexNormals();
        const bmesh = new THREE.Mesh(bgeo, matWingEdge);
        bmesh.name = label + 'WingEdge' + pi;
        bmesh.frustumCulled = false;
        torsoGroup.add(bmesh);
        border = { mesh: bmesh, geo: bgeo, positions: bpos };
      }
      w.panels.push({
        def, mesh, geo, positions, normals, border, srcA: v4(), srcB: v4(),
        base: new Float32Array(MEM_N * 3),     // rigid surface spanned by the bones
        prev: new Float32Array(MEM_N * 3),     // same surface one frame ago
        nrm: new Float32Array(MEM_N * 3),      // unit dorsal normal of `base`
        h: new Float32Array(MEM_N),            // billow height along nrm  (state)
        hv: new Float32Array(MEM_N),           // billow velocity          (state)
        air: new Float32Array(MEM_N),          // normal airflow speed at the sheet
        push: new Float32Array(MEM_N),         // gravity + gust drive
        span: new Float32Array(MEM_ROWS),      // current bone-to-bone arc length
        rest: new Float32Array(MEM_ROWS),      // natural (unstretched) length
        ku: new Float32Array(MEM_ROWS),        // spanwise tension
        dorsal: 1, load: 0,
      });
    });

    // leading-edge propatagial tendon cord
    const CORD = 6;
    const cordGeo = new THREE.BufferGeometry();
    const cordPos = new Float32Array(MEM_ROWS * (CORD + 1) * 3);
    const cordIdx = [];
    for (let r = 0; r < MEM_ROWS - 1; r++) {
      for (let c = 0; c < CORD; c++) {
        const a = r * (CORD + 1) + c;
        cordIdx.push(a, a + 1, a + CORD + 1, a + 1, a + CORD + 2, a + CORD + 1);
      }
    }
    cordGeo.setAttribute('position', new THREE.BufferAttribute(cordPos, 3).setUsage(THREE.DynamicDrawUsage));
    cordGeo.setIndex(cordIdx);
    cordGeo.computeVertexNormals();
    const cord = new THREE.Mesh(cordGeo, matTendon);
    cord.name = label + 'PropatagialTendon';
    cord.frustumCulled = false;
    torsoGroup.add(cord);
    w.cord = { geo: cordGeo, pos: cordPos, n: CORD };
    wings.push(w);
  }
  buildWing(-1);
  buildWing(1);

  // ------------------------------------------------------------------
  // WING PHYSICS
  //
  // Every panel is a sheet stretched between two bones. Its shape is the rigid
  // surface spanned by those bones (`base`) plus a simulated billow height h
  // along the surface normal:
  //
  //   h'' = Tu * h_uu + Tv * h_vv + Cp * |Vn - h'| (Vn - h') + g.n + gust
  //
  //   Vn  normal component of the airflow in the frame of the moving sheet
  //       (flight speed + body heave - velocity of the flapping bones). The
  //       quadratic term both fills the sail and damps it.
  //   Tu  spanwise tension: strain-stiffening. The sheet has a natural arc
  //       length; beyond it the tension climbs steeply, so the sail bellies out
  //       to a taut curve and stops. Bones closing => slack => it sags.
  //
  // h = 0 along the bones and the wrist, free at the trailing edge, so the
  // sheet can never leave the skeleton. Integrated with semi-implicit Euler in
  // substeps well inside its stability limit (see MEM_K_MAX).
  // Skin length left over in a folded wing is laid into length-true pleats.
  // ------------------------------------------------------------------
  const GRAVITY = 9.81 / DU;           // du / s^2
  const SAIL_WEIGHT = Math.min(GRAVITY, 11);  // small sails are light for their tension: no slacker than big ones
  const HEAVE = Math.min(GRAVITY, 12);        // how hard a wingbeat lifts the body: a small dragon must not bounce by body lengths
  const MEM_CP = 0.40;                 // aerodynamic pressure / area density
  const MEM_K_SLACK = 260;
  const MEM_K_STRAIN = 80000;
  const MEM_K_MAX = 10000;
  const MEM_KV = 420;                  // chordwise tension
  const MEM_STEP = 1 / 170;            // 4 * (K_MAX + KV) * dt^2 = 1.4 < 4
  const airflow = { speed: 0, heave: 0, time: 0, lift: 0 };

  const _cA = new THREE.Vector3();
  const _cB = new THREE.Vector3();
  const _cC = new THREE.Vector3();
  const _fkM = new THREE.Matrix4();
  const _fkL = new THREE.Matrix4();

  /** Forward kinematics of the whole wing in torso space. */
  function wingFK(w) {
    w.mP.compose(w.pivot.position, w.pivot.quaternion, _one3);
    w.mE.compose(w.elbow.position, w.elbow.quaternion, _one3).premultiply(w.mP);
    w.mW.compose(w.wrist.position, w.wrist.quaternion, _one3).premultiply(w.mE);
    w.pElbow.setFromMatrixPosition(w.mE);
    w.pWrist.setFromMatrixPosition(w.mW);
    for (const f of w.fingers) {
      _fkM.copy(w.mW);
      f.joints[0].copy(w.pWrist);
      for (let j = 0; j < 3; j++) {
        const h = f.hinges[j];
        _fkM.multiply(_fkL.compose(h.position, h.quaternion, _one3));
        f.joints[j + 1].copy(f.link[j]).applyMatrix4(_fkM);
      }
    }
  }

  /** Unit normals of a grid by central differences: n = dP/dv x dP/du. */
  function gridNormals(P, out, sign) {
    const C3 = MEM_COLS * 3;
    for (let r = 0; r < MEM_ROWS; r++) {
      const up = r < MEM_ROWS - 1 ? C3 : 0;
      const dn = r > 0 ? C3 : 0;
      for (let c = 0; c < MEM_COLS; c++) {
        let i = (r * MEM_COLS + c) * 3;
        const o = i;
        // rows that collapse into one joint have no spanwise tangent: borrow
        let ri = c < MEM_COLS - 1 ? 3 : 0;
        let le = c > 0 ? 3 : 0;
        let ux = P[i + ri] - P[i - le];
        let uy = P[i + ri + 1] - P[i - le + 1];
        let uz = P[i + ri + 2] - P[i - le + 2];
        if (ux * ux + uy * uy + uz * uz < 1e-8) {
          const q = r === 0 ? i + C3 : i - C3;
          ux = P[q + ri] - P[q - le]; uy = P[q + ri + 1] - P[q - le + 1]; uz = P[q + ri + 2] - P[q - le + 2];
        }
        const vx = P[i + up] - P[i - dn];
        const vy = P[i + up + 1] - P[i - dn + 1];
        const vz = P[i + up + 2] - P[i - dn + 2];
        const nx = vy * uz - vz * uy;
        const ny = vz * ux - vx * uz;
        const nz = vx * uy - vy * ux;
        const l = sign / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        out[o] = nx * l; out[o + 1] = ny * l; out[o + 2] = nz * l;
      }
    }
  }

  /** Rigid surface spanned by the two bones, with its concave hem. */
  function panelBase(w, p) {
    const def = p.def;
    def.a(p.srcA);
    def.b(p.srcB);
    const B = p.base;
    for (let c = 0; c < MEM_COLS; c++) {
      const u = c / (MEM_COLS - 1);
      const su = Math.max(0, Math.sin(Math.PI * Math.pow(u, 1 - def.skew)));
      const keep = 1 - def.arch * Math.pow(su, def.archPow);
      for (let r = 0; r < MEM_ROWS; r++) {
        const v = r / (MEM_ROWS - 1);
        samplePolyline(p.srcA, v * keep, _cA);
        samplePolyline(p.srcB, v * keep, _cB);
        _cA.lerp(_cB, u);
        if (def.arm) { // leading row hugs the arm: wrist -> elbow -> flank
          const lead = (1 - v) * (1 - v) * (1 - v);
          if (u < 0.55) _cB.copy(p.srcA[0]).lerp(w.pElbow, u / 0.55);
          else _cB.copy(w.pElbow).lerp(p.srcB[0], (u - 0.55) / 0.45);
          _cC.copy(p.srcA[0]).lerp(p.srcB[0], u);
          _cA.addScaledVector(_cB.sub(_cC), lead);
        }
        const i = (r * MEM_COLS + c) * 3;
        B[i] = _cA.x; B[i + 1] = _cA.y; B[i + 2] = _cA.z;
      }
    }
    for (let r = 0; r < MEM_ROWS; r++) {
      let len = 0;
      for (let c = 1; c < MEM_COLS; c++) {
        const i = (r * MEM_COLS + c) * 3;
        len += Math.hypot(B[i] - B[i - 3], B[i + 1] - B[i - 2], B[i + 2] - B[i - 1]);
      }
      p.span[r] = Math.max(0.02, len);
    }
    gridNormals(B, p.nrm, p.dorsal);
  }

  /** Advance the billow of one panel by dt under the current airflow. */
  function panelSimulate(p, dt) {
    const B = p.base;
    const Q = p.prev;
    const n = p.nrm;
    const U = airflow.speed;
    const t = airflow.time;
    const inv = 1 / dt;
    const lastRow = p.def.closed ? MEM_ROWS - 1 : MEM_ROWS;
    for (let i = 0, k = 0; i < MEM_N; i++, k += 3) {
      const lim = 45; // a pose snap must not read as a hurricane
      const vx = Math.max(-lim, Math.min(lim, (B[k] - Q[k]) * inv));
      const vy = Math.max(-lim, Math.min(lim, (B[k + 1] - Q[k + 1]) * inv));
      const vz = Math.max(-lim, Math.min(lim, (B[k + 2] - Q[k + 2]) * inv));
      p.air[i] = -vx * n[k] - (vy + airflow.heave) * n[k + 1] - (vz + U) * n[k + 2];
      // turbulence carried back over the sail by the airstream
      const v = ((i / MEM_COLS) | 0) / (MEM_ROWS - 1);
      const eddy = Math.sin(1.05 * (B[k + 2] + U * 0.62 * t) + 0.55 * B[k]) + 0.6 * Math.sin(2.1 * (B[k + 2] + U * 0.5 * t) - 0.9 * B[k] + 1.7);
      p.push[i] = -SAIL_WEIGHT * n[k + 1] + eddy * (0.35 + 0.030 * U * U * v * v);
    }
    const steps = Math.max(1, Math.ceil(dt / MEM_STEP));
    const s = dt / steps;
    const h = p.h;
    const hv = p.hv;
    for (let q = 0; q < steps; q++) {
      for (let r = 1; r < lastRow; r++) { // strain-stiffening spanwise tension
        let arc = 0;
        const o = r * MEM_COLS;
        for (let c = 1; c < MEM_COLS; c++) { const d = h[o + c] - h[o + c - 1]; arc += d * d; }
        const L = p.span[r] + arc * (MEM_COLS - 1) / (2 * p.span[r]);
        const strain = L / p.rest[r] - 1;
        p.ku[r] = Math.min(MEM_K_MAX, MEM_K_SLACK + MEM_K_STRAIN * Math.max(0, strain));
      }
      for (let r = 1; r < lastRow; r++) {
        const free = r === MEM_ROWS - 1;
        const ku = p.ku[r];
        for (let c = 1; c < MEM_COLS - 1; c++) {
          const i = r * MEM_COLS + c;
          const lu = h[i - 1] - 2 * h[i] + h[i + 1];
          const lv = free ? 2 * (h[i - MEM_COLS] - h[i]) : h[i - MEM_COLS] - 2 * h[i] + h[i + MEM_COLS];
          const rel = p.air[i] - hv[i];
          hv[i] = (hv[i] + s * (ku * lu + MEM_KV * lv + MEM_CP * rel * Math.abs(rel) + p.push[i])) / (1 + 1.1 * s);
        }
      }
      for (let i = MEM_COLS; i < lastRow * MEM_COLS; i++) h[i] += hv[i] * s;
    }
    // what the bones feel: mean pressure on the dorsal normal, and its lift
    let load = 0;
    let lift = 0;
    for (let i = 0; i < MEM_N; i++) {
      const rel = p.air[i] - hv[i];
      const f = MEM_CP * rel * Math.abs(rel);
      load += f;
      lift += f * n[i * 3 + 1] * p.span[(i / MEM_COLS) | 0];
    }
    p.load = load / MEM_N;
    airflow.lift += lift / MEM_N;
  }

  /** Bones + billow + pleats -> vertices, normals, hem. */
  function panelMesh(p) {
    const B = p.base;
    const n = p.nrm;
    const P = p.positions;
    for (let r = 0; r < MEM_ROWS; r++) {
      const v = r / (MEM_ROWS - 1);
      const span = p.span[r];
      const slack = Math.max(0, p.rest[r] / span - 1);
      const lim = 0.02 + 0.34 * span;
      // a sine of k half-waves and height a is longer than its chord by
      // (pi k a / 2W)^2 — invert that for the skin still to be stowed
      const k = p.def.pleats;
      const pleat = Math.min((p.def.pleatCap || 0.13) * span, (2 * span / (Math.PI * k)) * Math.sqrt(slack * 0.45)) * Math.min(1, v * 3.5);
      for (let c = 0; c < MEM_COLS; c++) {
        const i = r * MEM_COLS + c;
        const u = c / (MEM_COLS - 1);
        const d = lim * Math.tanh(p.h[i] / lim) + pleat * Math.sin(Math.PI * k * u);
        P[i * 3] = B[i * 3] + n[i * 3] * d;
        P[i * 3 + 1] = B[i * 3 + 1] + n[i * 3 + 1] * d;
        P[i * 3 + 2] = B[i * 3 + 2] + n[i * 3 + 2] * d;
      }
    }
    gridNormals(P, p.normals, 1);
    p.geo.attributes.position.needsUpdate = true;
    p.geo.attributes.normal.needsUpdate = true;
    p.geo.boundingBox = p.geo.boundingSphere = null; // cached bounds would go stale
    if (!p.border) return;
    p.border.geo.boundingBox = p.border.geo.boundingSphere = null;
    const bp = p.border.positions;
    const r1 = (MEM_ROWS - 2) * MEM_COLS;
    const r2 = (MEM_ROWS - 1) * MEM_COLS;
    for (let c = 0; c < MEM_COLS; c++) {
      const i1 = (r1 + c) * 3;
      const i2 = (r2 + c) * 3;
      let ox = P[i2] - P[i1];
      let oy = P[i2 + 1] - P[i1 + 1];
      let oz = P[i2 + 2] - P[i1 + 2];
      const ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
      ox /= ol; oy /= ol; oz /= ol;
      const nx = p.normals[i2];
      const ny = p.normals[i2 + 1];
      const nz = p.normals[i2 + 2];
      const o = c * 9;
      const put = (q, back, lift) => {
        bp[o + q] = P[i2] - ox * back + nx * lift;
        bp[o + q + 1] = P[i2 + 1] - oy * back + ny * lift;
        bp[o + q + 2] = P[i2 + 2] - oz * back + nz * lift;
      };
      put(0, 0.17, 0.015);
      put(3, 0.075, 0.065);
      put(6, 0, 0.012);
    }
    p.border.geo.attributes.position.needsUpdate = true;
    p.border.geo.computeVertexNormals();
  }

  function cordMesh(w) {
    const p = w.panels[4];
    const { pos, n, geo } = w.cord;
    for (let r = 0; r < MEM_ROWS; r++) {
      const i = (r * MEM_COLS + MEM_COLS - 1) * 3;
      const a = i - (r > 0 ? MEM_COLS * 3 : 0);
      const b = i + (r < MEM_ROWS - 1 ? MEM_COLS * 3 : 0);
      const P = p.positions;
      _cA.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]).normalize();
      _cB.set(-_cA.y, _cA.x, 0).normalize();
      _cC.crossVectors(_cA, _cB);
      const rad = 0.10 + 0.07 * Math.abs(2 * r / (MEM_ROWS - 1) - 1);
      for (let c = 0; c <= n; c++) {
        const ang = (c / n) * Math.PI * 2;
        const cs = Math.cos(ang) * rad;
        const sn = Math.sin(ang) * rad;
        const o = (r * (n + 1) + c) * 3;
        pos[o] = P[i] + _cB.x * cs + _cC.x * sn;
        pos[o + 1] = P[i + 1] + _cB.y * cs + _cC.y * sn;
        pos[o + 2] = P[i + 2] + _cB.z * cs + _cC.z * sn;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }

  // Natural skin lengths are measured once, in the fully spread rest pose
  for (const w of wings) {
    wingFK(w);
    w.restChord = w.pivot.position.distanceTo(w.pWrist);
    for (const p of w.panels) {
      panelBase(w, p);
      let ny = 0;
      for (let i = 1; i < p.nrm.length; i += 3) ny += p.nrm[i];
      p.dorsal = ny < 0 ? -1 : 1;
      if (p.dorsal < 0) p.mesh.material = matMembraneFlip;
      for (let r = 0; r < MEM_ROWS; r++) p.rest[r] = p.span[r] * 1.012; // a touch of belly at rest
    }
  }

  function updateWingMembranes(dt) {
    airflow.lift = 0;
    for (const w of wings) {
      wingFK(w);
      for (const p of w.panels) {
        p.prev.set(p.base);
        panelBase(w, p);
        if (dt > 1e-5) panelSimulate(p, dt);
        panelMesh(p);
      }
      cordMesh(w);
    }
  }

  // ------------------------------------------------------------------
  // WING CONTROL — muscles are second-order followers: each joint chases its
  // target with its own stiffness, so the lag grows from shoulder to finger.
  // ------------------------------------------------------------------
  const wingState = {};
  const QUICK = 1.84; // the faster the wingbeat, the faster the muscles behind it
  function follow(name, target, rate, zeta, dt) {
    const omega = rate * QUICK;
    const s = wingState[name] || (wingState[name] = { x: target, v: 0 });
    const n = Math.max(1, Math.ceil(dt * omega * 4));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      s.v += h * (omega * omega * (target - s.x) - 2 * zeta * omega * s.v);
      s.x += h * s.v;
    }
    return s.x;
  }

  const DOWN = 0.60; // share of the beat spent on the power stroke
  const stroke = { q: 1, down: 0, up: 0 };
  /** q: +1 top .. -1 bottom; down / up: 0..1 intensity of either half-stroke. */
  function sampleStroke(phase) {
    const f = phase - Math.floor(phase);
    if (f < DOWN) {
      stroke.q = Math.cos(Math.PI * f / DOWN);
      stroke.down = Math.sin(Math.PI * f / DOWN);
      stroke.up = 0;
    } else {
      const g = (f - DOWN) / (1 - DOWN);
      stroke.q = -Math.cos(Math.PI * g);
      stroke.down = 0;
      stroke.up = Math.sin(Math.PI * g);
    }
  }

  const _bM1 = new THREE.Matrix4();
  const _bM2 = new THREE.Matrix4();
  const _bx = new THREE.Vector3();
  const _by = new THREE.Vector3();
  const _bz = new THREE.Vector3();
  function frame(dir, up, out) {
    _bx.copy(dir).normalize();
    _bz.crossVectors(_bx, up).normalize();
    _by.crossVectors(_bz, _bx);
    return out.makeBasis(_bx, _by, _bz);
  }
  /** Rotation taking the (dir, up) frame A onto the (dir, up) frame B. */
  function frameToFrame(dA, uA, dB, uB, q) {
    frame(dB, uB, _bM1);
    frame(dA, uA, _bM2).transpose();
    return q.setFromRotationMatrix(_bM1.multiply(_bM2));
  }

  // Ground stance: where the wing-knuckles stand (rig space) and how the four
  // fingers fold back along the forearm, their tips bent up above the back.
  const STANCE = {
    knuckle: new THREE.Vector3(6.0, 0.62, 5.9),
    pole: new THREE.Vector3(0.62, 0.42, -0.72),
    fold: [[0.10, 0.50, -0.86], [0.13, 0.385, -0.91], [0.14, 0.28, -0.95], [0.10, 0.19, -0.98]],
    // the middle and outer joint of each finger bend up, most in the leading one
    curl: [[0.5, 0.4], [0.3, 0.24], [0.125, 0.1], [0, 0]],
  };
  const FAN = [0.34, 0.22, 0.10, 0];           // how far each finger closes on the upstroke
  const FLEX_SHARE = [0.26, 0.36, 0.38];       // bending spread over the 3 hinges
  const Y_UP = new THREE.Vector3(0, 1, 0);
  const Z_FWD = new THREE.Vector3(0, 0, 1);
  const _e = new THREE.Euler();
  const _qA = new THREE.Quaternion();
  const _qB = new THREE.Quaternion();
  const _qS = new THREE.Quaternion();
  const _qF = new THREE.Quaternion();
  const _qW = new THREE.Quaternion();
  const _qBody = new THREE.Quaternion();
  const _ikT = new THREE.Vector3();
  const _ikE = new THREE.Vector3();
  const _ikD = new THREE.Vector3();
  const _ikP = new THREE.Vector3();
  const _ikU = new THREE.Vector3();

  /**
   * ctl: { plant 0..1, mantle 0..1, amp 0..1, tremble, phase, dt }
   * Free-flight joint angles come from the stroke; the stance comes from
   * two-bone IK onto a fixed spot on the ground; `plant` blends the two.
   */
  function poseWings(ctl) {
    const { plant, mantle, amp, dt } = ctl;
    sampleStroke(ctl.phase);
    const { q, down, up } = stroke;
    const m = mantle;
    // shoulder: flap about Z, sweep about Y (+ = back), pronation about X (+ = nose down)
    const shZ = follow('shZ', 0.07 + amp * (0.56 * q + 0.10) + m * 0.42, 13, 0.9, dt);
    const shY = follow('shY', 0.03 + amp * (0.13 * q + 0.20 * up) + m * 0.26, 12, 0.9, dt);
    const shX = follow('shX', amp * (0.17 * down - 0.24 * up) - m * 0.30, 10, 0.85, dt);
    // recovery stroke: elbow and wrist flex, the hand folds and trails
    const elY = follow('elY', -amp * 0.50 * up - m * 0.40, 9, 0.8, dt);
    const elZ = follow('elZ', amp * (0.05 * down - 0.34 * up) - m * 0.10, 8, 0.75, dt);
    const wrY = follow('wrY', amp * 0.62 * up + m * 0.52, 7, 0.72, dt);
    const wrZ = follow('wrZ', amp * (0.04 * down - 0.36 * up) - m * 0.20, 6.5, 0.70, dt);
    const fan = follow('fan', amp * up + m * 0.25, 5.5, 0.68, dt);

    for (const w of wings) {
      const s = w.side;
      const tr = ctl.tremble * Math.sin(airflow.time * 19 + s);
      w.pivot.quaternion.setFromEuler(_e.set(shX, s * shY, s * (shZ + 0.012 * tr), 'ZYX'));
      w.elbow.quaternion.setFromEuler(_e.set(0, s * elY, s * elZ, 'ZYX'));
      w.wrist.quaternion.setFromEuler(_e.set(0, s * wrY, s * (wrZ + 0.02 * tr), 'ZYX'));

      // stance target, brought from the ground into torso space
      if (plant > 0.001) {
        _qBody.copy(bodyPivot.quaternion).invert(); // rig space -> torso space
        _ikT.copy(STANCE.knuckle);
        _ikT.x *= s;
        _ikT.y += 5.0 * plant * (1 - plant); // the hand comes down onto the ground, not up through it
        _ikT.sub(bodyPivot.position).applyQuaternion(_qBody);
        _ikD.subVectors(_ikT, w.pivot.position);
        const reach = (w.L1 + w.L2) * 0.985;
        const D = Math.min(reach, _ikD.length());
        _ikD.normalize();
        const along = (w.L1 * w.L1 + D * D - w.L2 * w.L2) / (2 * D);
        const lift = Math.sqrt(Math.max(0, w.L1 * w.L1 - along * along));
        _ikP.copy(STANCE.pole);
        _ikP.x *= s;
        _ikP.addScaledVector(_ikD, -_ikP.dot(_ikD)).normalize();
        _ikE.copy(w.pivot.position).addScaledVector(_ikD, along).addScaledVector(_ikP, lift);
        _ikT.copy(w.pivot.position).addScaledVector(_ikD, D);

        frameToFrame(w.elbowPos, Y_UP, _ikP.subVectors(_ikE, w.pivot.position), _ikU.set(s * 0.75, 0.66, 0.15), _qS);
        frameToFrame(w.wristPos, Y_UP, _ikP.subVectors(_ikT, _ikE), _ikU.set(s, 0.25, 0.35), _qF);
        frameToFrame(Z_FWD, Y_UP, _ikP.set(s * 0.16, -0.04, 1), Y_UP, _qW).premultiply(_qBody);
        w.pivot.quaternion.slerp(_qS, plant);
        w.elbow.quaternion.slerp(_qB.copy(_qS).invert().multiply(_qF), plant);
        w.wrist.quaternion.slerp(_qB.copy(_qF).invert().multiply(_qW), plant);
      }

      for (let k = 0; k < 4; k++) {
        const f = w.fingers[k];
        // finger bones are springy beams: they bend under the pressure their
        // two neighbouring panels measured last frame
        const load = k === 0 ? w.panels[3].load : k === 3 ? 0.5 * (w.panels[1].load + 0.5 * w.panels[0].load) : 0.5 * (w.panels[3 - k].load + w.panels[4 - k].load);
        const goal = Math.max(-0.30, Math.min(0.42, 0.0040 * load)) * (1 - plant);
        const om = (6.5 - 0.5 * k) * QUICK;
        const n = Math.max(1, Math.ceil(dt * 40 * QUICK));
        for (let i = 0; i < n; i++) {
          f.flexV += (dt / n) * (om * om * (goal - f.flex) - 2 * 0.42 * om * f.flexV);
          f.flex += (dt / n) * f.flexV;
        }
        const h = f.hinges;
        h[0].quaternion.setFromEuler(_e.set(0, s * fan * FAN[k], 0, 'ZYX'));
        if (plant > 0.001) {
          const d = STANCE.fold[k];
          frameToFrame(f.tipDir, Y_UP, _ikP.set(s * d[0], d[1], d[2]), _ikU.set(s, 0.30, 0), _qB).premultiply(_qBody);
          _qA.copy(_qW).invert().multiply(_qB);
          h[0].quaternion.slerp(_qA, plant);
        }
        for (let j = 0; j < 3; j++) {
          _qA.setFromAxisAngle(f.flexAxis, f.flex * FLEX_SHARE[j]);
          if (j === 0) h[0].quaternion.multiply(_qA);
          else h[j].quaternion.setFromAxisAngle(Y_UP, s * STANCE.curl[k][j - 1] * plant).multiply(_qA);
        }
      }
    }
  }
  // ------------------------------------------------------------------
  // V6 — INSTANCED ARMOR. Osteoderms: faceted, keeled green plates that
  // overlap like roof tiles over the back, shoulders, haunches, neck and
  // skull. Dermal thorns: swept-back spines and tall blade-thin dorsal fins.
  // Both ride their bone, or the skinned spine, every frame.
  // ------------------------------------------------------------------
  function osteodermGeometry() {
    // unit plate: width 1 (X), length ~1.25 (Z, + = free edge), height up +Y
    const RAD = 8;
    const rings = [
      { s: 1.00, y: -0.05, z: 0.00 },
      { s: 0.92, y: 0.085, z: 0.02 },
      { s: 0.46, y: 0.150, z: 0.08 },
    ];
    const outline = [];
    for (let j = 0; j < RAD; j++) {
      const a = (j / RAD) * Math.PI * 2;
      const x = Math.sin(a) * 0.50;
      const z = -Math.cos(a) * 0.58;                  // j = 0 front .. j = 4 free tip
      outline.push([x * (j === 3 || j === 5 ? 0.86 : 1), z + (j === 4 ? 0.20 : 0)]);
    }
    const positions = [];
    const colors = [];
    const indices = [];
    const cEdge = new THREE.Color(0x1d1c10);
    const cBody = new THREE.Color(0x565a2e);
    const cKeel = new THREE.Color(0xa09656);
    for (let i = 0; i < rings.length; i++) {
      const rg = rings[i];
      for (let j = 0; j < RAD; j++) {
        const o = outline[j];
        const keel = Math.abs(o[0]) < 0.05 ? 0.05 : 0;
        positions.push(o[0] * rg.s, rg.y + (i ? keel + 0.05 * o[1] : 0), o[1] * rg.s + rg.z);
        const c = i === 0 ? cEdge : (j === 4 && i === 2 ? cKeel : cBody);
        colors.push(c.r, c.g, c.b);
      }
    }
    // outline runs front -> +X -> back => counter-clockwise seen from below
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < RAD; j++) {
        const a = i * RAD + j;
        const a1 = i * RAD + ((j + 1) % RAD);
        indices.push(a, a + RAD, a1, a + RAD, a1 + RAD, a1);
      }
    }
    const top = positions.length / 3;
    positions.push(0, 0.235, 0.16);
    colors.push(cKeel.r, cKeel.g, cKeel.b);
    const last = (rings.length - 1) * RAD;
    for (let j = 0; j < RAD; j++) indices.push(last + j, top, last + ((j + 1) % RAD));
    // no base cap: the sunken rim is always buried in the hide
    const uvs = [];
    for (let v = 0; v < positions.length; v += 3) uvs.push(positions[v] * 0.34 + 0.21, positions[v + 2] * 0.34 + 0.37);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const osteoAnchors = [];
  const osteoTints = [];
  const thornTints = [];
  const angAt = (s, delta) => HALF_PI - s * delta; // delta = angle off the dorsal midline
  {
    const Y = new THREE.Vector3();
    const Z = new THREE.Vector3();
    const X = new THREE.Vector3();
    const M = new THREE.Matrix4();
    const Q = new THREE.Quaternion();
    const T = new THREE.Vector3();
    const BACK = new THREE.Vector3(0, 0, -1);
    let seed = 400;
    const rnd = () => hash01(seed++);
    /** size = plate width (m); sweep = direction of the free edge. */
    const addPlate = (anchor, pos, normal, sweep, size, lift, tint) => {
      Y.copy(normal).normalize();
      Z.copy(sweep || BACK);
      Z.addScaledVector(Y, -Z.dot(Y)).normalize();
      X.crossVectors(Y, Z).normalize();
      Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      T.set((rnd() - 0.5) * 0.10 - 0.05, 0, (rnd() - 0.5) * 0.12);
      Q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(T.x, (rnd() - 0.5) * 0.22, T.z)));
      T.copy(pos).addScaledVector(Y, 0.01 * size);
      osteoAnchors.push(bindAnchor(anchor, pos.z, new THREE.Matrix4().compose(
        T, Q, new THREE.Vector3(size, size * (lift || 1), size * (0.92 + 0.25 * rnd())))));
      const k = 0.66 + 0.46 * rnd();
      osteoTints.push(tint || (rnd() > 0.72 ? [k * 1.26, k * 1.28, k * 1.30] : [k * 0.96, k * 0.98, k]));
    };
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();

    // spine carpet: staggered roof-tile courses, neck -> back -> tail
    {
      let z = HEAD_Z - 0.75;
      let row = 0;
      while (z > -21.6) {
        const r = ringAtZ(bodyRings, z);
        const size = Math.min(0.66, 0.10 + 0.255 * r.rx);
        const cols = z > 5 ? 3 : z > -5.5 ? 4 : z > -13 ? 3 : 2;
        for (const s of [-1, 1]) {
          for (let c = 0; c < cols; c++) {
            const delta = 0.17 + (c + (row % 2) * 0.5) * (size * 0.90 / r.rx);
            bodySurface(z + (rnd() - 0.5) * 0.12 * size, angAt(s, delta), P, N);
            const dx = P.x - s * WING_SHOULDER_X;
            const dy = P.y - WING_SHOULDER_Y;
            const dz = P.z - WING_SHOULDER_Z;
            if (dx * dx + dy * dy + dz * dz < 0.7) continue; // keep the wing root clean
            if (c === 0) addPlate(SPINE, P, N, BACK, size * 1.04, 1.4, [0.62, 0.66, 0.64]);
            else addPlate(SPINE, P, N, BACK, size * (1 - 0.10 * c) * (0.9 + 0.2 * rnd()));
          }
        }
        z -= size * 0.92;
        row++;
      }
    }
    // haunch + shin armor following the continuous leg loft
    for (const side of [-1, 1]) {
      const anchor = side < 0 ? leftLegPivot : rightLegPivot;
      const sample = legSamplers[side];
      const out = side > 0 ? 0 : Math.PI;
      const down = new THREE.Vector3(0, -1, -0.25).normalize();
      for (let i = 0; i < 44; i++) {
        const course = Math.floor(i / 4);
        const t = 0.13 + course * 0.026;
        const a = out + (side > 0 ? 1 : -1) * ((i % 4) - 1.35 + (course % 2) * 0.5) * 0.34;
        sample(t, a, P, N);
        addPlate(anchor, P, N, down, 0.44 - course * 0.012);
      }
      for (let i = 0; i < 18; i++) {   // shin shield down the front
        const t = 0.40 + Math.floor(i / 2) * 0.052;
        sample(t, HALF_PI + ((i % 2) - 0.5) * 0.55, P, N);
        addPlate(anchor, P, N, down, 0.34 - i * 0.008);
      }
      for (let i = 0; i < 12; i++) {   // metatarsal scutes
        const t = 0.86 + Math.floor(i / 2) * 0.026;
        sample(t, HALF_PI + ((i % 2) - 0.5) * 0.7, P, N);
        addPlate(anchor, P, N, down, 0.23);
      }
    }
    // a row of large scales edges both lips
    const OUT = new THREE.Vector3(0, -1, 0);
    const UPW = new THREE.Vector3(0, 1, 0);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 23; k++) {
        const t = 0.90 + 0.12 * rnd();
        skullSurface(0.98 + k * 0.142, angAt(s, 2.03), P, N);
        addPlate(cranium, P, N, OUT, 0.158, 0.40, [1.02 * t, 1.02 * t, 1.06 * t]);
        stampedSurface(jawRings, jawStamps, 0.92 + k * 0.132, angAt(s, 1.12), P, N);
        addPlate(jawPivot, P, N, UPW, 0.148, 0.30, [0.86 * t, 0.86 * t, 0.88 * t]);
      }
    }
    // the breast: long, narrow scales that overlap like feathers
    for (let row = 0; row < 22; row++) {
      const z = 9.6 - row * 0.365;
      const r = ringAtZ(bodyRings, z);
      const n = 11;
      for (let c = 0; c < n; c++) {
        const d = ((c + (row % 2) * 0.5) - n / 2 + 0.25) * 0.44 / r.rx;
        if (Math.abs(d) > 1.5) continue;
        bodySurface(z, -HALF_PI + d, P, N);
        const edge = Math.min(1, Math.pow(Math.abs(d) * r.rx / 2.2, 2) + (row < 5 ? 0.18 * (5 - row) : 0));
        if (rnd() < 0.55 * edge * edge) continue;      // the breast thins out into plain hide
        const t = 0.62 + 0.44 * rnd();
        addPlate(SPINE, P, N, BACK, (0.54 + 0.08 * rnd()) * (1 - 0.25 * edge), 0.75, [(0.98 - 0.30 * edge) * t, 0.84 * t, (0.60 + 0.14 * edge) * t]);
      }
    }
    // upper arm + forearm courses along the leading/top face
    for (const w of wings) {
      for (const seg of [
        { g: w.pivot, pts: w.humPts, r: w.humR, t0: 0.24, t1: 0.93, n: 30, size: 0.68 },
        { g: w.elbow, pts: w.forePts, r: w.foreR, t0: 0.06, t1: 0.94, n: 32, size: 0.52 },
      ]) {
        const curve = new THREE.CatmullRomCurve3(seg.pts.map((p) => p.clone()), false, 'catmullrom', 0.5);
        for (let i = 0; i < seg.n; i++) {
          const t = seg.t0 + (seg.t1 - seg.t0) * (Math.floor(i / 2) / (seg.n / 2 - 1));
          curve.getPointAt(t, P);
          curve.getTangentAt(t, T);
          const dir = T.clone();
          N.set(0, 0.90, i % 2 ? 0.55 : -0.10).addScaledVector(dir, -N.dot(dir)).normalize();
          P.addScaledVector(N, seg.r(t) * 0.99);
          addPlate(seg.g, P, N, dir, seg.size * (1 - 0.25 * t));
        }
      }
    }
  }

  function thornGeometry() {
    const RAD = 5;
    const BASE_R = 0.19;            // base radius as a fraction of height
    const ts = [0, 0.30, 0.60, 0.85];
    const cBase = new THREE.Color(0x24190f);
    const cMid = new THREE.Color(0x6f5a38);
    const cTip = new THREE.Color(0xc08c6a);
    const tmp = new THREE.Color();
    const positions = [];
    const colors = [];
    const indices = [];
    const colAt = (t) => (t < 0.5
      ? tmp.copy(cBase).lerp(cMid, t / 0.5)
      : tmp.copy(cMid).lerp(cTip, (t - 0.5) / 0.5));
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i];
      const r = BASE_R * Math.pow(1 - t, 0.85);
      const zc = 0.28 * t * t;      // curls toward local +Z (the rake / sweep side)
      colAt(t);
      for (let j = 0; j < RAD; j++) {
        // a0 = -PI/2 puts a crease on the leading (-Z) edge; mirror-symmetric in X
        const a = -Math.PI / 2 + (j / RAD) * Math.PI * 2;
        positions.push(Math.cos(a) * r, t, zc + Math.sin(a) * r * 0.8);
        colors.push(tmp.r, tmp.g, tmp.b);
      }
    }
    const nR = ts.length;
    for (let i = 0; i < nR - 1; i++) {
      for (let j = 0; j < RAD; j++) {
        const a = i * RAD + j;
        const a1 = i * RAD + ((j + 1) % RAD);
        const b = a + RAD;
        const b1 = a1 + RAD;
        // rings ordered +Y, cross-section (cos, sin) in XZ => (a, b, a1) faces outward
        indices.push(a, b, a1, b, b1, a1);
      }
    }
    const tip = positions.length / 3;
    positions.push(0, 1, 0.28);
    colAt(1);
    colors.push(tmp.r, tmp.g, tmp.b);
    const last = (nR - 1) * RAD;
    for (let j = 0; j < RAD; j++) indices.push(last + j, tip, last + ((j + 1) % RAD));
    // no base cap: the root is always sunk below the hide
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  {
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const DOWNBACK = new THREE.Vector3(0, -0.3, -1).normalize();
    let seed = 9000;
    const rnd = () => hash01(seed++);
    const nearWing = (s) => {
      const dx = P.x - s * WING_SHOULDER_X;
      const dy = P.y - WING_SHOULDER_Y;
      const dz = P.z - WING_SHOULDER_Z;
      return dx * dx + dy * dy + dz * dz < 1.0;
    };
    const tintTo = (r, g, b) => { while (thornTints.length < thornAnchors.length) thornTints.push([r, g, b]); };
    tintTo(0.8, 0.82, 0.86); // limb thorns already seated by the wing builder
    for (const i of darkThorns) thornTints[i] = [0.55, 0.55, 0.50];

    // 1. dorsal spikes: one continuous row, nape -> withers -> tail whip
    {
      let z = HEAD_Z - 0.55;
      let k = 0;
      while (z > -24.4) {
        const nape = bump(z, 11.0, 5.0);
        const wither = bump(z, 2.4, 3.6);
        const tail = Math.max(0, Math.min(1, (z + 25.2) / 16));
        const h = (0.26 + 0.42 * tail + 0.46 * nape + 0.34 * wither) * (0.85 + 0.30 * rnd());
        bodySurface(z, HALF_PI, P, N);
        if (z < 2.0) addThorn(SPINE, P, N, h, 0.62, null, 0.75, 1.5);
        tintTo(0.95, 0.96, 0.96);
        z -= 0.20 + 0.36 * h;
        k++;
      }
    }
    // 2. one neat dorsolateral rank per side, nape to tail
    for (const s of [-1, 1]) {
      let z = HEAD_Z - 0.6;
      while (z > -20.5) {
        const r = ringAtZ(bodyRings, z);
        const h = (0.10 + 0.17 * Math.min(1, r.rx) + 0.12 * bump(z, 2.0, 3.0)) * (0.88 + 0.24 * rnd());
        bodySurface(z, angAt(s, 0.74 + (rnd() - 0.5) * 0.06), P, N);
        if (!nearWing(s)) addThorn(SPINE, P, N, 1.05 * h, 0.80);
        z -= 0.34 + 0.12 * Math.min(1, r.rx);
      }
    }
    tintTo(0.78, 0.81, 0.86);
    // 3. neck: a single row of fine spines on the crest of each tendon cord
    for (const s of [-1, 1]) {
      for (let k = 0; k < 24; k++) {
        const z = 5.6 + ((k + rnd() * 0.5) / 24) * (HEAD_Z - 6.8);
        bodySurface(z, angAt(s, 1.18 + (rnd() - 0.5) * 0.08), P, N);
        addThorn(SPINE, P, N, 0.17 + 0.10 * rnd(), 0.95);
      }
    }
    // 4. shoulders: short scutes swept back and down over the muscle
    for (const s of [-1, 1]) {
      for (let k = 0; k < 10; k++) {
        for (let c = 0; c < 4; c++) {
          const z = 4.3 - ((k + 0.5 + (rnd() - 0.5) * 0.5) / 10) * 5.6;
          const delta = 1.05 + ((c + 0.5 + (rnd() - 0.5) * 0.5) / 4) * (z > 1.6 ? 0.80 : 0.35);
          bodySurface(z, angAt(s, delta), P, N);
          if (nearWing(s)) continue;
          addThorn(SPINE, P, N, (0.12 + 0.13 * bump(z, 2.4, 1.8)) * (0.8 + 0.4 * rnd()), 0.95, DOWNBACK);
        }
      }
    }
    // 5. haunch, knee, Achilles and hock spurs on the continuous leg loft
    for (const side of [-1, 1]) {
      const anchor = side < 0 ? leftLegPivot : rightLegPivot;
      const sample = legSamplers[side];
      const out = side > 0 ? 0 : Math.PI;
      const toBack = side > 0 ? -1 : 1;
      const SW = new THREE.Vector3(0, -0.55, -1).normalize();
      for (let k = 0; k < 22; k++) {
        const t = 0.14 + (k / 21) * 0.27;
        sample(t, out + toBack * (0.55 + 0.75 * rnd()), P, N);
        addThorn(anchor, P, N, (0.25 - 0.22 * (t - 0.14)) * (0.8 + 0.4 * rnd()), 0.80, SW);
      }
      for (let k = 0; k < 16; k++) {
        const t = 0.42 + (k / 15) * 0.36;
        sample(t, -HALF_PI + (k % 2 ? 0.20 : -0.20), P, N);
        addThorn(anchor, P, N, (0.25 - 0.09 * (k / 15)) * (0.85 + 0.3 * rnd()), 0.70, SW);
      }
      for (let k = 0; k < 7; k++) {
        sample(0.345 + 0.075 * rnd(), HALF_PI + (rnd() - 0.5) * 1.5, P, N);
        addThorn(anchor, P, N, 0.20 + 0.12 * rnd(), 0.95, SW);
      }
    }
    tintTo(1, 1, 1);
    tintTo(0.8, 0.82, 0.8);
    tintTo(0.86, 0.85, 0.82);
    // 8. thorns hang under the chin and the neck
    {
      let z = HEAD_Z - 0.5;
      while (z > 6.2) {
        for (const s of [-1, 1]) {
          bodySurface(z - (s > 0 ? 0.18 : 0), -HALF_PI + s * 0.13, P, N);
          addThorn(SPINE, P, N, (0.30 - 0.014 * (HEAD_Z - z)) * (0.8 + 0.35 * rnd()), 0.72, null, 0.85, 1.15);
        }
        z -= 0.46;
      }
      for (const s of [-1, 1]) {
        for (let k = 0; k < 7; k++) {
          stampedSurface(jawRings, jawStamps, 3.60 - k * 0.44, angAt(s, 2.86), P, N);
          addThorn(jawPivot, P, N, (0.24 + 0.05 * k) * (0.8 + 0.4 * rnd()), 0.70, null, 0.85, 1.0);
        }
      }
    }
    tintTo(0.72, 0.72, 0.68);
  }

  function instancedArmor(geo, mat, anchors, tints, name) {
    const mesh = new THREE.InstancedMesh(geo, mat, anchors.length);
    mesh.name = name;
    mesh.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < anchors.length; i++) mesh.setColorAt(i, c.setRGB(tints[i][0], tints[i][1], tints[i][2]));
    rig.add(mesh);
    return mesh;
  }
  const osteoMesh = instancedArmor(osteodermGeometry(), matOsteoderm, osteoAnchors, osteoTints, 'osteoderms');
  const thornMesh = instancedArmor(thornGeometry(), matThorn, thornAnchors, thornTints, 'dermalThorns');
  const _rootInv = new THREE.Matrix4();
  const _instM = new THREE.Matrix4();
  const _boneM = spineBones.map(() => new THREE.Matrix4());
  function placeInstances(mesh, anchors) {
    const out = mesh.instanceMatrix.array;
    for (let i = 0; i < anchors.length; i++) {
      const o = anchors[i];
      if (o.anchor) {
        _instM.multiplyMatrices(_rootInv, o.anchor.matrixWorld);
      } else { // blended exactly like the skinned hide underneath
        const A = _boneM[o.lo].elements;
        const B = _boneM[o.hi].elements;
        const e = _instM.elements;
        for (let k = 0; k < 16; k++) e[k] = A[k] + (B[k] - A[k]) * o.t;
      }
      _instM.multiply(o.local);
      _instM.toArray(out, i * 16);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingBox = null;      // cached bounds would go stale between poses
    mesh.boundingSphere = null;
  }
  function updateArmor() {
    group.updateMatrixWorld(true);
    _rootInv.copy(rig.matrixWorld).invert();
    for (let b = 0; b < spineBones.length; b++) {
      _boneM[b].multiplyMatrices(spineBones[b].matrixWorld, spineSkeleton.boneInverses[b]).premultiply(_rootInv);
    }
    placeInstances(osteoMesh, osteoAnchors);
    placeInstances(thornMesh, thornAnchors);
    for (const m of spineSkins) { m.boundingBox = null; m.boundingSphere = null; }
  }

  // ------------------------------------------------------------------
  // FIRE — orange-yellow. One pooled plume of billboards: puffs leave
  // the mouth at about 55 m/s, roll up and rise. Premultiplied blending lets the same draw call add light (flame) and
  // take it away (smoke), without sorting.
  // ------------------------------------------------------------------
  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.86, 2.05);
  headGroup.add(fireGroup);

  const PUFFS = 420;
  const FIRE_V0 = 66;          // du / s at the lips
  const FIRE_DRAG = 2.3;       // 1 / s
  const puffLife = new Float32Array(PUFFS);  // remaining, seconds
  const puffSpan = new Float32Array(PUFFS).fill(1);
  const puffVel = new Float32Array(PUFFS * 3);
  const puffPos = new Float32Array(PUFFS * 3);
  const puffData = new Float32Array(PUFFS * 4); // size, age 0..1, spin seed, soot 0/1
  const fireRnd = seededRandom(0xf17e);
  let puffDebt = 0;
  const plumeGeo = new THREE.InstancedBufferGeometry();
  plumeGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  plumeGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const puffPosAttr = new THREE.InstancedBufferAttribute(puffPos, 3).setUsage(THREE.DynamicDrawUsage);
  const puffDataAttr = new THREE.InstancedBufferAttribute(puffData, 4).setUsage(THREE.DynamicDrawUsage);
  plumeGeo.setAttribute('puffPos', puffPosAttr);
  plumeGeo.setAttribute('puffData', puffDataAttr);
  plumeGeo.instanceCount = PUFFS;
  const matFire = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uUnit: { value: DU }, uFire: { value: new THREE.Color(VERMAX_META.colors.fire) } },
    vertexShader: `
      attribute vec3 puffPos;
      attribute vec4 puffData;
      uniform float uUnit;
      varying vec2 vUv2;
      varying vec4 vData;
      void main() {
        vUv2 = position.xy * 2.0;
        vData = puffData;
        vec4 mv = modelViewMatrix * vec4(puffPos, 1.0);
        float a = puffData.z * 6.2831 + puffData.y * (puffData.z - 0.5) * 3.0;
        vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy;
        mv.xy += p * puffData.x * uUnit;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uFire;
      varying vec2 vUv2;
      varying vec4 vData;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float age = vData.y;
        float soot = vData.w * smoothstep(0.30, 0.55, age); // smoke forms in the cloud, never at the lips
        vec2 q = vUv2 * 1.7 + vData.z * 37.0;
        float n = 0.55 * noise(q + uTime * 1.3) + 0.30 * noise(q * 2.3 - uTime * 1.9) + 0.15 * noise(q * 5.1 + uTime * 2.4);
        float body = 1.0 - length(vUv2) - (n - 0.42) * 0.95;
        float mask = smoothstep(0.02, 0.45, body) * smoothstep(1.0, 0.80, length(vUv2));
        float fade = smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.55, 1.0, age));
        float heat = clamp((1.0 - age * 1.30) * (0.40 + 0.90 * body) + (n - 0.5) * 0.55, 0.0, 1.0) * (1.0 - 0.88 * soot);
        vec3 col = uFire * smoothstep(0.06, 0.55, heat) * vec3(1.0, 0.62, 0.30) * 0.78;
        col += vec3(1.0, 0.46, 0.08) * smoothstep(0.38, 0.80, heat) * 0.34;
        col += vec3(1.0, 0.78, 0.34) * smoothstep(0.68, 0.98, heat) * 0.32;
        // the first metres burn gold, orange at the rim
        float root = 1.0 - smoothstep(0.03, 0.20, age);
        col = mix(col, mix(vec3(0.62, 0.07, 0.005), vec3(0.78, 0.36, 0.07), smoothstep(0.35, 0.95, heat)), root);
        col += vec3(0.16, 0.045, 0.0) * soot; // smoke lit from inside stays brown, not olive
        float dark = mix(0.42, 0.55, soot); // how much background the puff swallows
        dark = mix(dark, 0.62, root); // dense at the lips, so stacked puffs keep their color
        float a = mask * fade;
        gl_FragColor = vec4(col * a * 0.62 + vec3(0.010, 0.008, 0.009) * a * dark, a * dark);
        if (a < 0.003) discard;
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
  const plume = new THREE.Mesh(plumeGeo, matFire);
  plume.name = 'firePlume';
  plume.frustumCulled = false;
  plume.renderOrder = 5;
  fireGroup.add(plume);

  // the blaze lights his own jaws, chest and the ground in front of him
  const fireLight = new THREE.PointLight(VERMAX_META.colors.fire, 0, 26 * DU, 2);
  fireLight.position.set(0, 0, 4.0);
  fireGroup.add(fireLight);

  const EMBER_COUNT = 160;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberCol = new Float32Array(EMBER_COUNT * 3);
  const emberVel = new Float32Array(EMBER_COUNT * 3);
  const emberLife = new Float32Array(EMBER_COUNT);
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3).setUsage(THREE.DynamicDrawUsage));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3).setUsage(THREE.DynamicDrawUsage));
  const emberMat = new THREE.PointsMaterial({
    size: 0.045 * DU,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.name = 'fireEmbers';
  embers.frustumCulled = false;
  fireGroup.add(embers);

  const _fireUp = new THREE.Vector3();
  const _fireQ = new THREE.Quaternion();
  function updateFire(step) {
    _fireUp.set(0, 1, 0).applyQuaternion(fireGroup.getWorldQuaternion(_fireQ).invert()); // which way hot gas rises
    puffDebt = Math.min(24, puffDebt + step * 400 * (fireIntensity > 0.12 ? fireIntensity : 0));
    let alive = 0;
    const brake = Math.exp(-FIRE_DRAG * step);
    for (let i = 0; i < PUFFS; i++) {
      const k = i * 3;
      const d = i * 4;
      if (puffLife[i] > 0) {
        puffLife[i] -= step;
        puffPos[k] += puffVel[k] * step;
        puffPos[k + 1] += puffVel[k + 1] * step;
        puffPos[k + 2] += puffVel[k + 2] * step;
        puffVel[k] = puffVel[k] * brake + _fireUp.x * 7 * step; // hot gas rises
        puffVel[k + 1] = puffVel[k + 1] * brake + _fireUp.y * 7 * step;
        puffVel[k + 2] = puffVel[k + 2] * brake + _fireUp.z * 7 * step;
      } else if (puffDebt >= 1) {
        puffDebt -= 1;
        const a = fireRnd() * Math.PI * 2;
        const r = Math.sqrt(fireRnd()) * 0.30;
        const v = FIRE_V0 * (0.72 + 0.36 * fireRnd());
        puffPos[k] = Math.cos(a) * r;
        puffPos[k + 1] = Math.sin(a) * r * 0.7;
        puffPos[k + 2] = v * step * fireRnd();      // no pulsing at low frame rates
        puffVel[k] = Math.cos(a) * r * 20 * (0.4 + fireRnd());
        puffVel[k + 1] = Math.sin(a) * r * 18 * (0.4 + fireRnd());
        puffVel[k + 2] = v;
        puffSpan[i] = puffLife[i] = 0.75 + 0.60 * fireRnd();
        puffData[d + 2] = fireRnd();
        puffData[d + 3] = fireRnd() < 0.10 ? 1 : 0;
      }
      const age = puffLife[i] > 0 ? 1 - puffLife[i] / puffSpan[i] : 1;
      puffData[d] = puffLife[i] > 0 ? (1.25 + 6.6 * Math.pow(age, 1.05)) * (0.85 + 0.35 * puffData[d + 2]) : 0;
      puffData[d + 1] = age;
      if (puffLife[i] > 0) alive++;
    }
    for (let i = 0; i < EMBER_COUNT; i++) {
      const k = i * 3;
      if (emberLife[i] > 0) {
        emberLife[i] -= step * 0.75;
        const wob = Math.sin(animTime * 9 + i * 2.4);
        emberVel[k] += wob * 14 * step;
        for (let c = 0; c < 3; c++) { emberVel[k + c] += _fireUp.getComponent(c) * 4 * step; emberVel[k + c] *= Math.exp(-1.3 * step); emberPos[k + c] += emberVel[k + c] * step; }
        const l = Math.max(0, emberLife[i]) * (0.7 + 0.3 * Math.sin(animTime * 31 + i));
        emberCol[k] = l; emberCol[k + 1] = l * 0.45; emberCol[k + 2] = l * 0.03;
        alive++;
      } else {
        emberCol[k] = emberCol[k + 1] = emberCol[k + 2] = 0;
        emberPos[k] = emberPos[k + 1] = emberPos[k + 2] = 0;
        if (fireIntensity > 0.15 && fireRnd() < step * 11 * fireIntensity) {
          emberLife[i] = 0.7 + 0.6 * fireRnd();
          emberVel[k] = (fireRnd() - 0.5) * 9;
          emberVel[k + 1] = (fireRnd() - 0.35) * 8;
          emberVel[k + 2] = 24 + fireRnd() * 26;
        }
      }
    }
    fireGroup.visible = alive > 0;
    if (alive > 0) {
      puffPosAttr.needsUpdate = true;
      puffDataAttr.needsUpdate = true;
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
      matFire.uniforms.uTime.value = animTime;
    }
    const flick = 0.82 + 0.12 * Math.sin(animTime * 27) + 0.08 * Math.sin(animTime * 43 + 1);
    fireLight.intensity = fireIntensity * flick * 26 * DU * DU;
  }

  // ------------------------------------------------------------------
  // PHASE 4 — Pose system & procedural animation
  // ------------------------------------------------------------------
  const MAX_JAW = 0.87; // ~50 degrees
  // V6 — `neck`: absolute upward pitch (rad) of each of the 7 neck segments;
  // consecutive differences bend the skinned hide. `headPitch`: absolute skull
  // pitch (negative = looking down). Idle = an S-curve, coiled, gaze falling
  // on a 1.8 m human in front of the dragon.
  // plant: weight on the wing-knuckles; mantle: wings raised and spread in
  // threat; flapAmp: wingbeat; fly: airborne; wary: a snapped glance, a held stare, a low hiss.
  // roar: reared up, the mane of spikes framing the open jaws.
  const POSE_PARAMS = {
    idle:   { plant: 1, mantle: 0, flapAmp: 0, fly: 0, wary: 1, jawOpen: 0.05, roar: 0.0, bodyPitch: -0.04, lunge: 0.0, glow: 0.05, headPitch: -0.24, neck: [0.38, 0.68, 0.80, 0.66, 0.30, -0.06, -0.22] },
    fly:    { plant: 0, mantle: 0, flapAmp: 1, fly: 1, wary: 0, jawOpen: 0.05, roar: 0.0, bodyPitch: 0.00, lunge: 0.0, glow: 0.08, headPitch: -0.10, neck: [0.06, 0.12, 0.14, 0.12, 0.05, -0.02, -0.07] },
    roar:   { plant: 0, mantle: 1, flapAmp: 0, fly: 0, wary: 0, jawOpen: 1.00, roar: 1.0, bodyPitch: -0.22, lunge: 0.0, glow: 0.90, headPitch: 0.12,  neck: [0.42, 0.72, 0.84, 0.74, 0.46, 0.20, 0.10] },
    attack: { plant: 1, mantle: 0, flapAmp: 0, fly: 0, wary: 0, jawOpen: 0.90, roar: 0.3, bodyPitch: 0.04,  lunge: 1.4, glow: 1.00, headPitch: -0.12, neck: [0.16, 0.26, 0.24, 0.12, -0.02, -0.10, -0.13] },
  };
  const VALID_POSES = Object.keys(POSE_PARAMS);

  let currentPoseName = VALID_POSES.includes(opts.initialPose) ? opts.initialPose : 'idle';
  const cur = { ...POSE_PARAMS[currentPoseName] };
  cur.neck = cur.neck.slice(); // never mutate the pose table
  let fireRequested = false;
  let fireIntensity = 0;
  let throatGlow = cur.glow;
  let animTime = 0;
  let flapPhase = 0;

  function setPose(pose) {
    if (VALID_POSES.includes(pose)) currentPoseName = pose;
  }
  function setFireBreath(active) {
    fireRequested = !!active;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  /** Plateaus at -1, 0 and +1 with quick, smooth moves in between. */
  function softStep(x) {
    const a = Math.min(1, Math.abs(x));
    return Math.sign(x) * THREE.MathUtils.smoothstep(a, 0.25, 0.85);
  }

  const FLIGHT_SPEED = 23.0;  // du / s, the airflow over the sails
  const FLIGHT_LEVEL = 9.5;   // du above the standing pose, clear of the wingtips
  let heave = 0;              // vertical excursion of the body, driven by lift
  let heaveV = 0;
  let liftMean = 0;
  let simReady = false;

  function update(dt, state) {
    const speed = (state && state.speed > 0) ? state.speed : 1;
    const step = Math.min(Math.max(dt || 0, 0), 0.1) * speed;
    if (state && state.pose) setPose(state.pose);
    if (state && state.fire !== undefined) setFireBreath(state.fire);

    animTime += step * 1.15; // small bodies live faster
    const target = POSE_PARAMS[currentPoseName];
    const ease = 1 - Math.exp(-4.0 * step); // 10 tonnes do not snap into place
    for (const key in target) {
      if (key === 'neck') for (let i = 0; i < NECK_SEGMENTS; i++) cur.neck[i] = lerp(cur.neck[i], target.neck[i], ease);
      else cur[key] = lerp(cur[key], target[key], ease);
    }

    const fireOn = fireRequested || currentPoseName === 'attack';
    fireIntensity = lerp(fireIntensity, fireOn ? 1 : 0, Math.min(1, step * 7));
    // now and then he sinks low, opens his jaws a little and hisses
    const hiss = cur.wary * THREE.MathUtils.smoothstep(Math.sin(animTime * 0.34 - 1.0), 0.62, 0.95);
    const glowTarget = Math.max(cur.glow, fireIntensity);
    throatGlow = lerp(throatGlow, glowTarget, Math.min(1, step * 5));

    const flyInfluence = cur.fly;
    const grounded = 1 - flyInfluence;
    flapPhase += step * VERMAX_META.wingbeatHz;
    // he beats a few times, then rides the glide on locked wings
    const beat = 0.5 + 0.5 * Math.sin(animTime * 0.27 + 0.6);
    const effort = THREE.MathUtils.smoothstep(beat, 0.04, 0.24);

    // Body heave: Newton on the lift the membranes produced last frame, held
    // around the flight level by a soft trim (he flies level on average).
    if (step > 0) {
      liftMean += (airflow.lift - liftMean) * (1 - Math.exp(-step * 0.45));
      const excess = Math.max(-2, Math.min(2.5, airflow.lift / Math.max(8, Math.abs(liftMean)) - 1));
      const n = Math.max(1, Math.ceil(step * 120));
      for (let i = 0; i < n; i++) {
        const h = step / n;
        heaveV += h * (flyInfluence * 0.45 * HEAVE * excess - 1.7 * heave - 1.2 * heaveV);
        heave += h * heaveV;
      }
    }

    // Body pitches about the hips; the leg pivots counter-rotate and the body
    // is re-seated on them, so planted talons stay at y = 0 exactly.
    const pitch = cur.bodyPitch - heaveV * 0.022 * flyInfluence;
    const bank = Math.sin(animTime * 0.31) * 0.055 * flyInfluence;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    bodyPivot.rotation.set(pitch, 0, bank);
    bodyPivot.position.y = (FLIGHT_LEVEL + heave) * flyInfluence + HIP_Y - (HIP_Y * cp - HIP_Z * sp);
    bodyPivot.position.z = cur.lunge * 1.1 * grounded + HIP_Z - (HIP_Y * sp + HIP_Z * cp);

    // Hind legs trail in flight, stay vertical while grounded
    const legX = flyInfluence * (1.50 + 0.03 * Math.sin(flapPhase * Math.PI * 2 - 1.2)) - pitch * grounded;
    leftLegPivot.rotation.x = legX;
    rightLegPivot.rotation.x = legX;
    leftLegPivot.rotation.z = -flyInfluence * 0.10;
    rightLegPivot.rotation.z = flyInfluence * 0.10;

    // Wings: control -> bones -> airflow -> membranes
    airflow.time = animTime;
    airflow.speed = 1.6 + (FLIGHT_SPEED - 1.6) * flyInfluence + 2.2 * cur.mantle;
    airflow.heave = heaveV * flyInfluence;
    poseWings({ plant: cur.plant, mantle: cur.mantle, amp: cur.flapAmp * effort, tremble: cur.roar, phase: flapPhase, dt: step });
    if (!simReady) { // first frame: no previous surface yet, so no velocity
      for (const w of wings) { wingFK(w); for (const p of w.panels) panelBase(w, p); }
      simReady = true;
    }
    updateWingMembranes(step);

    // He snaps his head round, then holds the stare; the head tilts a little.
    const look = cur.wary * softStep(2.4 * Math.sin(animTime * 0.29 + 0.3)) * (1 - 0.8 * hiss);
    const tilt = cur.wary * softStep(1.6 * Math.sin(animTime * 0.41 + 1.9)) * Math.abs(look);

    // Neck: absolute pitch profile per pose + a slow breathing S-sway. In
    // flight it counters the heave, keeping the gaze level like a raptor.
    const swayAmp = 0.026 * (1 - flyInfluence * 0.6);
    let prevPitch = 0;
    for (let i = 0; i < NECK_SEGMENTS; i++) {
      const p = cur.neck[i] - 0.30 * hiss * (i / (NECK_SEGMENTS - 1)) + Math.sin(animTime * 0.8 - i * 0.5) * 0.010 - heaveV * 0.012 * flyInfluence * (i / NECK_SEGMENTS);
      neckSegments[i].rotation.x = -(p - prevPitch);
      neckSegments[i].rotation.y = Math.sin(animTime * 0.55 + i * 0.6) * swayAmp + (i > 2 ? 0.055 * look : 0);
      prevPitch = p;
    }

    // Head: absolute pitch, tremor while roaring; jaw hinge
    headGroup.rotation.x = -(cur.headPitch + 0.16 * hiss - prevPitch);
    headGroup.rotation.z = Math.sin(animTime * 30) * 0.010 * cur.roar + 0.12 * tilt;
    headGroup.rotation.y = Math.sin(animTime * 24) * 0.008 * cur.roar + 0.16 * look;
    jawPivot.rotation.x = (cur.jawOpen + 0.20 * hiss) * MAX_JAW;

    // Tail: hangs in a relaxed curve on the ground, streams out in flight;
    // a travelling S-wave runs down it either way
    for (let i = 0; i < tailSegments.length; i++) {
      const t = i / (tailSegments.length - 1);
      tailSegments[i].rotation.y = Math.sin(animTime * 0.7 - i * 0.55) * (0.03 + t * 0.06);
      const droop = i < 3 ? -0.085 : 0.052;
      tailSegments[i].rotation.x = droop * (1 - 0.75 * flyInfluence) + Math.sin(animTime * 0.6 - i * 0.4) * 0.014
        + heaveV * 0.010 * flyInfluence * t
        - (i < 4 ? pitch * grounded * 0.24 : 0); // rearing up must not drive the tail into the ground
    }

    updateMouth();

    // Idle chest breathing — about the body axis, blended into neck and tail
    const breath = (Math.sin(animTime * 0.75) * 0.5 + 0.5) * grounded;
    chestBone.scale.set(1 + breath * 0.022, 1 + breath * 0.018, 1);

    // Fire glow deep in the throat + ember eyes
    matPharynx.color.setScalar(throatGlow * 1.15);
    throatLight.intensity = throatGlow * 1.7 * DU * DU;
    matMouth.emissiveIntensity = 0.04 + Math.max(0, throatGlow - 0.07) * 0.15;
    matCheek.emissiveIntensity = Math.max(0, throatGlow - 0.07) * 0.85;
    matEye.emissiveIntensity = 1.15 + Math.sin(animTime * 1.3) * 0.06 + throatGlow * 0.35;

    updateFire(step);

    // re-derive instanced armor so plates, fins and thorns ride the hide
    updateArmor();
  }

  // ------------------------------------------------------------------
  // PHASE 4 — Stats & disposal
  // ------------------------------------------------------------------
  function countTriangles() {
    let tris = 0;
    group.traverse((o) => {
      if (o.isMesh && o.geometry) {
        const g = o.geometry;
        let per = 0;
        if (g.index) per = g.index.count / 3;
        else if (g.attributes.position) per = g.attributes.position.count / 3;
        if (o.isInstancedMesh) per *= o.count;
        tris += per;
      }
    });
    return Math.round(tris);
  }

  function getStats() {
    return {
      id: VERMAX_META.id,
      name: VERMAX_META.name,
      length_m: VERMAX_META.length_m,
      wingspan_m: VERMAX_META.wingspan_m,
      height_m: VERMAX_META.height_m,
      triangleCount: countTriangles(),
    };
  }

  function dispose() {
    group.traverse((o) => {
      if (o.isInstancedMesh && o.dispose) o.dispose();
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) {
        for (const key of Object.keys(m)) {
          const val = m[key];
          if (val && val.isTexture) val.dispose();
        }
        m.dispose();
      }
    });
    spineSkeleton.dispose();
    for (const t of textures) t.dispose();
    textures.clear();
    if (group.parent) group.parent.remove(group);
  }

  // ------------------------------------------------------------------
  // Shadows, meters, initial pose snap
  // ------------------------------------------------------------------
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = opts.castShadow;
      o.receiveShadow = opts.receiveShadow;
    }
  });
  // Paper-thin two-sided sheets alias against their own shadow map: they cast
  // shadows on everything else but do not receive any.
  for (const w of wings) for (const p of w.panels) {
    p.mesh.receiveShadow = false;
    if (p.border) p.border.mesh.receiveShadow = false;
  }
  plume.castShadow = false;
  plume.receiveShadow = false;
  // V5.1 — translucent saliva filaments must not cast opaque shadow lines
  for (const st of salivaStrands) st.mesh.castShadow = false;
  embers.castShadow = false;
  embers.receiveShadow = false;

  rig.scale.setScalar(DU); // design units -> meters, after every rest-pose bind
  // Settle the sails before the first frame so they never pop into shape.
  for (let i = 0; i < 90; i++) update(1 / 45);

  return {
    group,
    update,
    setPose,
    setFireBreath,
    getStats,
    dispose,
  };
}
