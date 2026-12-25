/**
 * Drogon — "The Winged Shadow / Balerion Reborn" (Game of Thrones)  [V6]
 * Self-contained procedural Three.js ES module. No imports, no external assets.
 *
 * Contract: export function createDragon(THREE, options = {})
 * Returns { group, update, setPose, setFireBreath, getStats, dispose }
 *
 * Scale: 1 unit = 1 meter.
 *   Total length (nose -> tail tip, idle): 42.0 m
 *   Total wingspan (tip to tip, spread):   64.0 m (32.0 m per wing)
 *   Nominal standing height (shoulder class): 12.5 m — the raised S-curve
 *   neck carries the crown and horn tips above that in idle.
 *   Skull length: 4.2 m
 * Facing +Z, tail towards -Z, talons resting exactly on y = 0.
 * Strict WYVERN anatomy: 2 digitigrade hind legs + 2 bat-like wings (no front limbs).
 *
 * V6 — HBO GoT S7–8 cinema pass:
 *   1. MOUTH: cheek webs only on the rear 35 % of the jaw with a concave free
 *      edge; open view of the grooved tongue, ribbed vaulted palate and a
 *      vertex-graded gullet that glows from deep inside; live gular pouch;
 *      hourglass catenary saliva between the mid canines (r 5–10 mm).
 *   2. SKULL: stamped angular cranium, overhanging brow hoods over deep-set
 *      slit eyes, ~5.6 m twin obsidian horns + crown / temporal / cheek / jaw
 *      / chin horns, stained-root ivory war-canines in dark-plum gums.
 *   3. PLATES: tileable Voronoi armor (registered albedo / bump / roughness,
 *      2048 px) with metric UVs, so plates stay bold and isotropic everywhere.
 *   4. SPINE: tail, torso and neck are ONE skinned hide over the articulated
 *      pivots — V-tapered chest, tucked waist, raised S-curve neck, no
 *      collars, steps or gaps; ventral plates span the underside only.
 *   5. LEGS: one continuous loft per leg, pelvis to foot; heavy splayed toes.
 *   6. WINGS: deep concave plagiopatagium arch into the tail root, leading
 *      edge glued to the arm bones, vessels branching off the finger bones.
 *
 * Kept from earlier versions: seam-safe craggyDisplace(), instanced
 * osteoderms / dermal thorns, 24x16 rippling membrane grids, keratin talon
 * sheaths, corneal domes, turbulent fire breath, outward-winding audit.
 */

const DROGON_META = {
  id: 'drogon',
  name: 'Drogon',
  epithet: 'The Winged Shadow / Balerion Reborn',
  length_m: 42.0,
  wingspan_m: 64.0,
  height_m: 12.5,
  skull_length_m: 4.2,
  wingbeatHz: 0.83,
  colors: {
    primary: 0x18181c,   // Coal Black (V2 scale albedo base)
    accent: 0x8a1c1c,    // Blood-Red Horn & Spine Highlights
    membrane: 0x4d1616,  // Leathery Black-Red with Crimson Veining
    eye: 0xe05a1e,       // Fiery Molten Red-Gold
    fire: 0xff6a00,      // Explosive golden-orange firestream
    tooth: 0xd9d2c3,
    claw: 0x0d0d0f,
    crest: 0x2a0d0d,     // Dark-crimson crest blade / webbing
  },
  roughness: 0.62,
  metalness: 0.16,
};

// Z layout along the spine (meters):
//   hips z = -5.46, withers +2, neck root +4.3, neck 11.1 m along its S-curve,
//   skull 4.2 m => idle nose tip ~ +18.3 ; tail 18.06 m => tip ~ -23.7 ; total ~42.0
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
   * V6 — Bold interlocking obsidian armor plates.
   * One tileable Voronoi plate field drives three registered 2048px maps:
   *   albedo : #141518 crevices -> #2b2d34 charcoal / #3d2424 crimson plates
   *   bump   : beveled crowns, raised axial keels, overlap tilt, pitting
   *   rough  : 0.32 polished crowns vs 0.86 crevices
   * `cells` plates per tile edge; `irregular` 0..1 jitters plate size/shape.
   */
  function makePlateMaps(size, seed, cells, irregular) {
    const none = { map: null, bump: null, rough: null };
    if (typeof document === 'undefined') return none;
    const rnd = seededRandom(seed);
    const n = cells;
    const px = new Float32Array(n * n);
    const py = new Float32Array(n * n);
    const tint = new Float32Array(n * n);   // 0 charcoal .. 1 crimson
    const tone = new Float32Array(n * n);   // per-plate brightness
    const lift = new Float32Array(n * n);   // per-plate height
    const lean = new Float32Array(n * n);   // keel skew
    for (let i = 0; i < n * n; i++) {
      px[i] = 0.5 + (rnd() - 0.5) * irregular;
      py[i] = 0.5 + (rnd() - 0.5) * irregular;
      const k = rnd();
      tint[i] = k > 0.66 ? 0.45 + 0.55 * rnd() : 0.22 * k;
      tone[i] = 0.78 + 0.50 * rnd();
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
        h = Math.max(0, Math.min(1, h));
        const o = (y * size + x) * 4;
        // albedo
        const lit = tone[bi] * (0.76 + 0.66 * h) * (0.90 + 0.20 * mid);
        const tk = Math.min(1, tint[bi] * (0.75 + 0.5 * mid));
        const hi = 34 * keel + 20 * worn * (0.4 + mid);
        const R0 = (0x2b + (0x3d - 0x2b) * tk) * lit + hi;
        const G0 = (0x2d + (0x24 - 0x2d) * tk) * lit + hi * 0.94;
        const B0 = (0x34 + (0x24 - 0x34) * tk) * lit + hi * 0.98;
        const cr = 0.35 + 0.65 * ss(0.0, 0.05, e); // AO sinks below #141518 in the slit
        const A = draw[0];
        A[o] = 0x14 * cr * (1 - bevel) + R0 * bevel;
        A[o + 1] = 0x15 * cr * (1 - bevel) + G0 * bevel;
        A[o + 2] = 0x18 * cr * (1 - bevel) + B0 * bevel;
        A[o + 3] = 255;
        // bump
        const b8 = h * 255;
        const B = draw[1];
        B[o] = B[o + 1] = B[o + 2] = b8;
        B[o + 3] = 255;
        // roughness (0.86 crevice -> 0.32 crown, mottled)
        const pol = Math.max(0, Math.min(1, bevel * (0.62 + 0.38 * crown + 0.25 * keel) - 0.22 * (mid - 0.35) - pit));
        const r8 = (0.86 - 0.54 * pol) * 255;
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
  const MEMBRANE_VEIN_SEED = 0x0d70a6;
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
    grad.addColorStop(0, '#35100f');
    grad.addColorStop(0.45, '#561917');
    grad.addColorStop(0.85, '#4d1616');
    grad.addColorStop(1, '#2a0b0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    leatherGrain(ctx, w, h, 'rgba(20,6,6,0.10)', 'rgba(150,52,44,0.055)', 5200);
    membraneVessels(w, h, {
      fold: (pts, s) => {
        strokePath(ctx, pts, `rgba(10,3,3,${0.13 * s})`, 20, 26);
        strokePath(ctx, pts, `rgba(8,2,2,${0.40 * s})`, 4, 6);
        strokePath(ctx, pts, `rgba(170,66,56,${0.16 * s})`, 3, 4, 6, 0);
      },
      vessel: (pts, width, depth) => {
        if (depth > 0) strokePath(ctx, pts, 'rgba(14,3,3,0.34)', width * 2.3, width * 0.9);
        strokePath(ctx, pts, depth > 1 ? 'rgba(140,27,24,0.86)' : 'rgba(132,31,26,0.62)', width, width * 0.28);
        if (depth > 1) strokePath(ctx, pts, 'rgba(204,66,50,0.36)', width * 0.34, 0.8, -width * 0.14, 0);
      },
    });
    // tough, near-black skin where the membrane grips the finger bones
    const edge = ctx.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, 'rgba(9,5,6,0.85)');
    edge.addColorStop(0.035, 'rgba(9,5,6,0.42)');
    edge.addColorStop(0.13, 'rgba(9,5,6,0)');
    edge.addColorStop(0.87, 'rgba(9,5,6,0)');
    edge.addColorStop(0.965, 'rgba(9,5,6,0.42)');
    edge.addColorStop(1, 'rgba(9,5,6,0.85)');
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

  // Eye: molten amber-red iris, radial fibers, dark limbus, vertical slit
  // pupil (u = 0.25 faces local +Z on a SphereGeometry).
  function drawEye(ctx, w) {
    const h = w;
    const rnd = seededRandom(0xe7e);
    ctx.fillStyle = '#0a0302';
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
    g.addColorStop(0, '#ffb347');
    g.addColorStop(0.30, '#f0701c');
    g.addColorStop(0.62, '#b8320c');
    g.addColorStop(0.88, '#4a1005');
    g.addColorStop(1, '#0a0302');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 150; i++) {
      const a = rnd() * Math.PI * 2;
      const r0 = 0.20 + rnd() * 0.15;
      const r1 = 0.55 + rnd() * 0.38;
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,190,90,0.30)' : 'rgba(60,10,2,0.38)';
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

  const bodyPlates = makePlateMaps(2048, 0x0b51d1a, 8, 0.86);
  const headPlates = makePlateMaps(2048, 0x5ca1e5, 9, 0.98);
  const membraneMap = makeCanvasTexture(2048, drawMembrane, 1, 1);
  const membraneBump = makeCanvasTexture(2048, drawMembraneBump, 1, 1);
  const eyeMap = makeCanvasTexture(512, drawEye, 1, 1);

  // Color maps must be tagged sRGB so coal-black albedo stays dark (data maps stay linear)
  for (const t of [bodyPlates.map, headPlates.map, membraneMap, eyeMap]) {
    if (t) t.colorSpace = THREE.SRGBColorSpace;
  }

  // ------------------------------------------------------------------
  // Materials (PBR: metalness 0.16; roughness carried by roughnessMap)
  // ------------------------------------------------------------------
  const matScale = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bodyPlates.map,
    bumpMap: bodyPlates.bump,
    bumpScale: 0.28,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 1.0 : DROGON_META.roughness,
    metalness: DROGON_META.metalness,
  });
  // V6 — ventral / minor armor: a cooler, slightly darker cut of the SAME
  // plates. (V5.1 multiplied the near-black map by 0x121216 = flat black.)
  const matScaleDark = new THREE.MeshStandardMaterial({
    color: 0xb4b0b4,
    map: bodyPlates.map,
    bumpMap: bodyPlates.bump,
    bumpScale: 0.24,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 1.0 : DROGON_META.roughness,
    metalness: DROGON_META.metalness,
  });
  const matScaleHead = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: headPlates.map,
    bumpMap: headPlates.bump,
    bumpScale: 0.28,
    roughnessMap: headPlates.rough,
    roughness: headPlates.rough ? 1.0 : DROGON_META.roughness,
    metalness: DROGON_META.metalness,
  });
  if (!bodyPlates.map) {
    // no-canvas fallback (tests / workers): keep Drogon's coal-black identity
    matScale.color.setHex(0x2b2d34);
    matScaleDark.color.setHex(0x1f2026);
    matScaleHead.color.setHex(0x2b2d34);
  }
  const matMembrane = new THREE.MeshPhysicalMaterial({
    color: membraneMap ? 0xffffff : DROGON_META.colors.membrane,
    map: membraneMap || null,
    bumpMap: membraneBump || null,
    bumpScale: 0.18,
    roughness: 0.80,
    metalness: 0.0,
    side: THREE.DoubleSide,
    // V6 — restrained crimson fiber sheen (0.85 washed the sails out pink)
    sheen: 0.12,
    sheenColor: new THREE.Color(0x7a1712),
    sheenRoughness: 0.55,
    // blood-lit translucency: the vessels themselves carry the faint glow
    emissive: 0xffffff,
    emissiveMap: membraneMap || null,
    emissiveIntensity: membraneMap ? 0.16 : 0,
  });
  const matHorn = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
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
    color: 0x17161a,
    roughness: 0.30,
    metalness: 0.25,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0x080302,
    emissive: 0xffffff,
    emissiveMap: eyeMap || null,
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.0,
  });
  if (!eyeMap) matEye.emissive.setHex(DROGON_META.colors.eye);
  // V6 — wet fleshy mouth lining (palate vault / jaw floor / cheeks)
  const matMouth = new THREE.MeshPhysicalMaterial({
    color: 0x451318,
    roughness: 0.58,
    metalness: 0.0,
    side: THREE.DoubleSide,
    clearcoat: 0.30,
    clearcoatRoughness: 0.38,
  });
  const matTongue = new THREE.MeshPhysicalMaterial({
    color: 0x66262a,
    roughness: 0.48,
    metalness: 0.0,
    clearcoat: 0.40,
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
  // V6 — pharyngeal furnace: unlit BackSide wall whose vertex colors run from
  // black at the fauces to ember-orange deep in the gullet, so the glow sits
  // DEEP inside instead of reading as a flat orange disc behind the teeth.
  const matPharynx = new THREE.MeshBasicMaterial({
    color: 0x000000,
    vertexColors: true,
    side: THREE.BackSide,
  });
  // V4 — keratin claw-sheath collars (glossy dark keratin)
  const matKeratin = new THREE.MeshPhysicalMaterial({
    color: 0x1b191c,
    roughness: 0.34,
    metalness: 0.20,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  // V6 — faceted obsidian armor plates (vertex colors: charcoal + crimson keel)
  const matOsteoderm = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    bumpMap: bodyPlates.bump,     // hairline cracks + pitting on every plate
    bumpScale: 0.22,
    roughnessMap: bodyPlates.rough,
    roughness: bodyPlates.rough ? 1.0 : 0.42,
    metalness: 0.18,
  });
  // V5.1 — faceted crimson-tinted obsidian dermal thorns / dorsal fins
  const matThorn = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.36,
    metalness: 0.20,
  });
  // V6 — wet dark-plum gums
  const matGum = new THREE.MeshPhysicalMaterial({
    color: 0x3b141f,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
  });
  // V3 — thickened hem along the scalloped wing borders
  const matWingEdge = new THREE.MeshStandardMaterial({
    color: 0x3a1210,
    roughness: 0.58,
    metalness: 0.05,
    side: THREE.DoubleSide,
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
  const PLATE_TILE = 4.6; // meters per 8-plate texture tile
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
   * per-t vertex color (used for ridged horns with crimson tips, fangs, talons).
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
  group.name = 'drogon_root';

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'bodyPivot';
  group.add(bodyPivot);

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
  // Debug bounds box (options.debugBounds): [64.0, 12.5, 42.0], bottom y = 0
  // ------------------------------------------------------------------
  if (opts.debugBounds) {
    const boundsGeo = new THREE.BoxGeometry(64.0, 12.5, 42.0);
    const edges = new THREE.EdgesGeometry(boundsGeo);
    boundsGeo.dispose();
    const boundsMat = new THREE.LineBasicMaterial({ color: 0x33ff66, transparent: true, opacity: 0.4 });
    const bounds = new THREE.LineSegments(edges, boundsMat);
    bounds.name = 'debugBounds';
    bounds.position.set(0, 6.25, 0);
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
  const TAIL_Y = 7.35;
  const tailSegments = [];
  const tailLengths = [2.6, 2.4, 2.2, 2.0, 1.9, 1.8, 1.7, 1.5, 1.2, 0.76];
  tailRoot.position.set(0, TAIL_Y, TORSO_REAR_Z);
  for (let i = 0; i < tailLengths.length; i++) {
    const seg = new THREE.Group();
    seg.name = 'tailSegment' + i;
    if (i > 0) seg.position.z = -tailLengths[i - 1];
    (i === 0 ? tailRoot : tailSegments[i - 1]).add(seg);
    tailSegments.push(seg);
  }

  const NECK_SEGMENTS = 6;
  const NECK_LENGTH = 11.1;
  const neckSegLen = NECK_LENGTH / NECK_SEGMENTS;
  const NECK_ROOT_Y = 8.85;
  const NECK_ROOT_Z = 4.3;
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
  chestBone.position.set(0, 8.1, 0.8);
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
  // V6 — Body rings. Deep V-tapered chest (broad scapulae / pectorals, keel
  // drawn forward), tucked muscular waist, compact hips; the front rises
  // tangentially into the neck. Belly line: hips 5.9 m, waist 6.3 m, chest
  // 5.8 m — no pot-belly in front of the legs.
  // ------------------------------------------------------------------
  const bodyRings = [];
  {
    const N = 12;
    const TAIL_LEN = 18.06;
    for (let k = N; k >= 1; k--) {
      const s = k / N;
      const r = 0.055 + 1.06 * Math.pow(1 - s, 1.12);
      bodyRings.push({
        z: TORSO_REAR_Z - TAIL_LEN * s, cy: TAIL_Y, rx: r, ry: r * 1.08,
        ridge: 0.20 * (1 - s), keel: 0.06 * (1 - s), tendon: 0.035 * (1 - s), sq: 0.96,
      });
    }
    bodyRings.push(
      { z: TORSO_REAR_Z, cy: TAIL_Y, rx: 1.18, ry: 1.27, ridge: 0.24, keel: 0.08, tendon: 0.035, sq: 0.96 },
      { z: -4.2, cy: 7.40, rx: 1.42, ry: 1.46, ridge: 0.27, keel: 0.08, sq: 0.96 },
      { z: -2.9, cy: 7.48, rx: 1.50, ry: 1.46, ridge: 0.28, keel: 0.08, sq: 0.96 },
      { z: -1.6, cy: 7.68, rx: 1.48, ry: 1.42, ridge: 0.30, keel: 0.08, vee: 0.10, sq: 0.95 },
      { z: -0.3, cy: 7.94, rx: 1.72, ry: 1.72, ridge: 0.32, keel: 0.12, vee: 0.22, sq: 0.94 },
      { z: 1.0, cy: 8.12, rx: 2.02, ry: 2.08, ridge: 0.34, keel: 0.18, vee: 0.32, sq: 0.92 },
      { z: 2.2, cy: 8.22, rx: 2.10, ry: 2.18, ridge: 0.34, keel: 0.22, vee: 0.36, sq: 0.92 },
      { z: 3.3, cy: 8.36, rx: 1.92, ry: 2.02, ridge: 0.32, keel: 0.20, vee: 0.32, sq: 0.93 },
      { z: 4.4, cy: 8.62, rx: 1.62, ry: 1.70, ridge: 0.28, keel: 0.14, vee: 0.22, tendon: 0.02, sq: 0.95 },
      { z: 5.5, cy: 8.80, rx: 1.34, ry: 1.40, ridge: 0.24, keel: 0.10, vee: 0.12, tendon: 0.05, sq: 0.97 },
      { z: 6.8, cy: NECK_ROOT_Y, rx: 1.12, ry: 1.18, ridge: 0.22, keel: 0.08, vee: 0.06, tendon: 0.075, sq: 0.98 },
      { z: 8.4, cy: NECK_ROOT_Y, rx: 0.97, ry: 1.04, ridge: 0.20, keel: 0.06, tendon: 0.085, sq: 0.98 },
      { z: 10.0, cy: NECK_ROOT_Y, rx: 0.86, ry: 0.93, ridge: 0.18, keel: 0.05, tendon: 0.085, sq: 0.98 },
      { z: 11.6, cy: NECK_ROOT_Y, rx: 0.78, ry: 0.84, ridge: 0.16, keel: 0.05, tendon: 0.080, sq: 0.98 },
      { z: 13.2, cy: NECK_ROOT_Y, rx: 0.74, ry: 0.79, ridge: 0.15, keel: 0.05, tendon: 0.070, sq: 0.97 },
      { z: 14.6, cy: NECK_ROOT_Y + 0.02, rx: 0.79, ry: 0.80, ridge: 0.14, keel: 0.04, tendon: 0.050, sq: 0.95 },
      { z: HEAD_Z + 0.25, cy: NECK_ROOT_Y + 0.06, rx: 0.84, ry: 0.74, ridge: 0.10, keel: 0.02, tendon: 0.02, sq: 0.92 }
    );
  }
  const bodyStamps = [
    { a: [1.30, 9.45, 1.9], b: [1.95, 8.90, 1.0], r: 1.45, amp: 0.30 },   // scapula + deltoid mass
    { a: [0.75, 6.75, 3.5], b: [1.85, 8.60, 2.2], r: 1.15, amp: 0.27 },   // pectoralis major
    { a: [0.70, 6.35, 1.9], b: [1.80, 7.90, 0.9], r: 0.80, amp: 0.15 },   // lower pectoral strake
    { a: [1.60, 8.95, 0.2], b: [1.20, 8.35, -2.6], r: 1.00, amp: 0.13 },  // latissimus to the hip
    { a: [0.85, 8.20, -3.3], b: [1.35, 7.10, -3.0], r: 1.75, amp: 0.42 }, // haunch swell into the thigh
    { a: [0.80, 7.75, -4.8], b: [0.55, 7.50, -9.0], r: 0.85, amp: 0.11 }, // caudofemoral tail muscle
    { a: [1.40, 7.10, -1.5], r: 1.10, amp: -0.10 },                       // tucked flank hollow
    { a: [1.10, 9.30, 4.2], b: [0.85, 9.35, 6.6], r: 0.75, amp: 0.13 },   // trapezius into the neck
  ];
  for (let i = 0; i < 7; i++) { // ribcage relief
    const z = 1.7 - i * 0.55;
    bodyStamps.push({ a: [1.75, 8.55, z + 0.15], b: [1.45, 6.95, z - 0.30], r: 0.24, amp: 0.060 });
  }
  const bodySurface = (z, a, P, N) => stampedSurface(bodyRings, bodyStamps, z, a, P, N);
  {
    const geo = sculptedLoft(denseRings(bodyRings, 0.195), 68, true, false, 1, 3); // open inside the skull: the gullet runs through
    applyStamps(geo, bodyStamps);
    addSpineSkin(craggyDisplace(geo, 0.050, 1.35, 0.8), matScale, 'torso');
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
      const pitch = 0.20 + 0.135 * r.rx;                // plates grow with the girth
      const half = 0.66 - 0.05 * Math.min(1, Math.max(0, (z - 6) / 6));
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
    addSpineSkin(mergeGeos(geos), matScaleDark, 'ventralPlates');
  }

  // Tail tip: flattened obsidian spade blade (rides the last tail segment)
  {
    const spade = new THREE.Mesh(sculptedLoft([
      { z: 0.35, rx: 0.05, ry: 0.05 },
      { z: 0.05, rx: 0.10, ry: 0.07, ridge: 0.03 },
      { z: -0.30, rx: 0.34, ry: 0.07, ridge: 0.05 },
      { z: -0.62, rx: 0.30, ry: 0.06, ridge: 0.05 },
      { z: -1.05, rx: 0.12, ry: 0.035, ridge: 0.02 },
      { z: -1.45, rx: 0.012, ry: 0.010 },
    ], 16, true, true, 4), matClaw);
    spade.name = 'tailSpade';
    spade.position.z = -tailLengths[tailLengths.length - 1] + 0.95;
    tailSegments[tailSegments.length - 1].add(spade);
  }

  // ------------------------------------------------------------------
  // V6 — Muscular digitigrade hind legs: each leg is ONE continuous loft from
  // inside the pelvis through haunch, knee, calf and hock to the foot.
  // Talon tips rest exactly on world y = 0 (hip pivot at y = 6.4).
  // ------------------------------------------------------------------
  const HIP_X = 1.30;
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
      { p: V(-0.55, 1.15, -0.30), rx: 0.72, rz: 1.05 },
      { p: V(-0.10, 0.15, 0.02), rx: 1.02, rz: 1.46 },
      { p: V(0.28, -0.92, 0.36), rx: 1.00, rz: 1.24 },
      { p: V(0.44, -1.95, 0.60), rx: 0.82, rz: 0.98 },   // knee
      { p: V(0.50, -2.85, 0.30), rx: 0.73, rz: 0.86 },   // gastrocnemius
      { p: V(0.52, -3.68, -0.26), rx: 0.54, rz: 0.64 },
      { p: V(0.54, -4.45, -0.82), rx: 0.38, rz: 0.47 },  // hock
      { p: V(0.56, -5.15, -0.46), rx: 0.37, rz: 0.38 },
      { p: V(0.58, -5.78, 0.04), rx: 0.43, rz: 0.40 },   // foot
      { p: V(0.58, -6.08, 0.42), rx: 0.34, rz: 0.20 },   // instep, buried between the toes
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
      { yaw: side * 0.80, len: 1.30, r: 0.235, talon: 0.80 },   // outer
      { yaw: side * 0.10, len: 1.55, r: 0.255, talon: 0.90 },   // middle
      { yaw: side * -0.58, len: 1.25, r: 0.235, talon: 0.80 },  // inner
      { yaw: Math.PI - side * 0.35, len: 0.72, r: 0.190, talon: 0.62 }, // hallux
    ];
    for (const toe of toes) {
      const d = new THREE.Vector3(Math.sin(toe.yaw), 0, Math.cos(toe.yaw));
      const at = (f, h) => new THREE.Vector3(foot.x, FLOOR + h, foot.z).addScaledVector(d, f);
      const L = toe.len;
      const r = toe.r;
      pivot.add(new THREE.Mesh(
        tubeAlongCurve([at(-0.05, 0.50), at(L * 0.34, 0.50), at(L * 0.66, 0.36), at(L * 0.92, r * 0.98), at(L * 1.05, r * 0.95)],
          (t) => r * (1.12 - 0.26 * t) * (1 + 0.13 * Math.pow(Math.sin(t * Math.PI * 3), 2)) * (t > 0.94 ? 1 - (t - 0.94) * 5 : 1),
          22, 14, null, true, true),
        matScale
      ));
      // plantar pads: flattened cushions kissing the ground under each joint
      for (const f of [0.42, 0.86]) {
        const pad = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 12, 8), matScaleDark);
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
  // V6 — Angular armored Valyrian skull (4.2 m, headGroup-local, +Z = snout).
  // ------------------------------------------------------------------
  const skullRings = [
    { z: -0.62, cy: 0.10, rx: 0.84, ry: 0.70, ridge: 0.12, sq: 0.92 },
    { z: 0.10, cy: 0.20, rx: 1.10, ry: 0.86, ridge: 0.16, vault: 0.10, sq: 0.80 },
    { z: 0.80, cy: 0.20, rx: 1.10, ry: 0.80, ridge: 0.16, vault: 0.22, sq: 0.76 },
    { z: 1.45, cy: 0.12, rx: 0.96, ry: 0.68, ridge: 0.15, vault: 0.27, sq: 0.74 },
    { z: 2.10, cy: 0.02, rx: 0.76, ry: 0.55, ridge: 0.15, vault: 0.27, sq: 0.76 },
    { z: 2.80, cy: -0.05, rx: 0.61, ry: 0.46, ridge: 0.14, vault: 0.24, sq: 0.78 },
    { z: 3.40, cy: -0.07, rx: 0.56, ry: 0.42, ridge: 0.10, vault: 0.20, sq: 0.80 },
    { z: 3.85, cy: -0.10, rx: 0.48, ry: 0.36, ridge: 0.06, vault: 0.12, sq: 0.84 },
    { z: 4.10, cy: -0.16, rx: 0.33, ry: 0.27, ridge: 0.03, vault: 0.05, sq: 0.90 },
    { z: 4.20, cy: -0.21, rx: 0.17, ry: 0.16, sq: 1.0 },
  ];
  const skullStamps = [
    { a: [0.98, 0.34, 1.58], r: 0.42, amp: -0.24 },                       // deep orbit
    { a: [0.80, 0.86, 0.70], b: [0.80, 0.56, 2.05], r: 0.34, amp: 0.15 }, // supraorbital shelf
    { a: [0.76, -0.04, 2.45], b: [1.12, -0.06, 0.55], r: 0.29, amp: 0.19 }, // zygomatic ridge
    { a: [0.92, 0.72, 0.15], r: 0.36, amp: -0.09 },                       // temporal fossa
    { a: [1.05, 0.05, -0.10], r: 0.55, amp: 0.10 },                       // jaw-muscle bulge
    { a: [0.26, 0.56, 2.05], b: [0.23, 0.33, 3.45], r: 0.17, amp: 0.085 }, // paired nasal ridges
    { a: [0.50, 0.12, 2.90], r: 0.32, amp: -0.05 },                       // antorbital hollow
    { a: [0.44, 0.12, 3.62], r: 0.36, amp: 0.13 },                        // flared nostril boss
    { a: [0.50, 0.20, 3.76], r: 0.15, amp: -0.15 },                       // nostril pit
    { a: [0.52, -0.34, 3.55], r: 0.26, amp: 0.06 },                       // war-canine root swell
    { a: [0.60, -0.36, 2.62], r: 0.26, amp: 0.06 },                       // mid-canine root swell
  ];
  const skullSurface = (z, a, P, N) => stampedSurface(skullRings, skullStamps, z, a, P, N);
  {
    const geo = sculptedLoft(denseRings(skullRings, 0.070), 64, true, true, 1, 2);
    applyStamps(geo, skullStamps);
    const skull = new THREE.Mesh(craggyDisplace(geo, 0.026, 3.4, 0.3), matScaleHead);
    skull.name = 'skull';
    headGroup.add(skull);
  }

  /** Match a small tube's plate size to the big skull plates around it. */
  function scaleUv(geo, k) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
    return geo;
  }

  // Hooked premaxillary beak: a low armored lip wedge, not a ball
  headGroup.add(new THREE.Mesh(
    craggyDisplace(sculptedLoft([
      { z: 3.72, cy: -0.10, rx: 0.30, ry: 0.22, sq: 0.80 },
      { z: 4.00, cy: -0.15, rx: 0.29, ry: 0.24, ridge: 0.05, sq: 0.78 },
      { z: 4.20, cy: -0.23, rx: 0.21, ry: 0.23, ridge: 0.05, sq: 0.80 },
      { z: 4.31, cy: -0.33, rx: 0.12, ry: 0.19, ridge: 0.03, sq: 0.85 },
      { z: 4.35, cy: -0.42, rx: 0.04, ry: 0.11, sq: 0.95 },
    ], 24, true, true, 4), 0.016, 5.0, 0.15), matScaleHead
  ));

  // Heavy craggy brow hoods: thick bone eaves roofing the orbit
  for (const s of [-1, 1]) {
    headGroup.add(new THREE.Mesh(
      scaleUv(craggyDisplace(tubeAlongCurve([
        new THREE.Vector3(s * 0.62, 0.46, -0.10),
        new THREE.Vector3(s * 0.80, 0.78, 0.36),
        new THREE.Vector3(s * 0.98, 0.84, 0.90),
        new THREE.Vector3(s * 1.07, 0.70, 1.50),
        new THREE.Vector3(s * 0.90, 0.52, 2.00),
        new THREE.Vector3(s * 0.46, 0.24, 2.62),
      ], (t) => profile([[0, 0.06], [0.22, 0.16], [0.42, 0.21], [0.62, 0.20], [0.85, 0.12], [1, 0.03]], t), 36, 16, null, true, true),
      0.030, 5.0, 0.25), 0.5),
      matScaleHead
    ));
    // flared armored nostril rim + dark opening
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.40, 0.20, 3.98),
        new THREE.Vector3(s * 0.40, 0.33, 3.82),
        new THREE.Vector3(s * 0.49, 0.32, 3.62),
        new THREE.Vector3(s * 0.60, 0.17, 3.60),
        new THREE.Vector3(s * 0.56, 0.05, 3.76),
      ], (t) => 0.058 * Math.sin(Math.PI * (0.15 + 0.7 * t)) + 0.012, 22, 10, null, true, true),
      matScaleHead
    ));
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), matNostril);
    nostril.position.set(s * 0.475, 0.175, 3.77);
    nostril.scale.set(0.75, 0.80, 1.20);
    nostril.rotation.y = s * 0.45;
    headGroup.add(nostril);
  }

  // Deep-set fiery slit eyes under lowered, angry armored lids
  for (const s of [-1, 1]) {
    const R = 0.185;
    const eyePos = new THREE.Vector3(s * 0.740, 0.375, 1.56);
    const yaw = s * 1.02; // gaze: outward + forward
    const eye = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), matEye);
    eye.position.copy(eyePos);
    eye.rotation.y = yaw;
    headGroup.add(eye);
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 20, 14), matCornea);
    cornea.position.copy(eyePos);
    cornea.rotation.y = yaw;
    headGroup.add(cornea);
    // lids = shell caps rolled over the eyeball, slanted down toward the snout
    const lid = (scale, theta, roll, pitch) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(R * scale, 24, 8, 0, Math.PI * 2, 0, theta), matScaleHead);
      m.position.copy(eyePos);
      m.rotation.set(pitch, yaw, roll, 'YXZ');
      headGroup.add(m);
    };
    lid(1.16, 1.32, s * 0.30, 0.10);            // upper: covers the top of the iris
    lid(1.12, 0.98, Math.PI + s * 0.16, 0.0);   // lower
  }

  // V6 — black-obsidian horns: growth rings + carved longitudinal flutes
  const _hornA = new THREE.Color(0x0d0c0f);
  const _hornB = new THREE.Color(0x26222a);
  const _hornC = new THREE.Color(0x5a1414);
  function hornColor(t, col) {
    col.copy(_hornA).lerp(_hornB, 0.35 + 0.35 * Math.sin(t * 46) * (1 - t));
    col.lerp(_hornC, THREE.MathUtils.smoothstep(t, 0.66, 1.0) * 0.75);
  }
  function hornRadius(base, rings) {
    return (t) => {
      const saw = (t * (rings || 14)) % 1; // stepped growth rings, not beads
      return base * Math.pow(1 - t, 0.72) * (1 + 0.085 * (1 - saw) * (1 - t)) + 0.010;
    };
  }
  const H = (pts, base, segs, rad, rings, parent) => {
    (parent || headGroup).add(new THREE.Mesh(
      tubeAlongCurve(pts, hornRadius(base, rings), segs, rad, hornColor, true, true, { amp: 0.07, n: Math.floor(rad / 2) }),
      matHorn
    ));
  };
  for (const s of [-1, 1]) {
    const V = (x, y, z) => new THREE.Vector3(s * x, y, z);
    // twin main horns: ~5.3 m, sweeping up, out and back over the neck
    H([V(0.44, 0.50, 0.70), V(0.74, 1.02, -0.32), V(1.06, 1.38, -1.50), V(1.30, 1.50, -2.80), V(1.36, 1.38, -4.00), V(1.26, 1.10, -4.85)], 0.34, 66, 16, 22);
    // secondary crown pair
    H([V(0.24, 0.72, 0.95), V(0.42, 1.24, 0.02), V(0.56, 1.46, -0.90), V(0.62, 1.48, -1.75)], 0.175, 40, 12, 14);
    // temporal + cheek horns fanning back from the jaw hinge
    H([V(0.66, 0.34, 0.80), V(1.38, 0.62, -0.35), V(1.70, 0.68, -1.25), V(1.84, 0.58, -2.05)], 0.205, 44, 12, 14);
    H([V(0.70, 0.06, 0.75), V(1.42, 0.02, -0.32), V(1.68, -0.08, -1.00), V(1.78, -0.22, -1.55)], 0.160, 34, 12, 12);
    H([V(0.72, -0.16, 0.72), V(1.28, -0.42, -0.12), V(1.46, -0.60, -0.62), V(1.52, -0.80, -1.02)], 0.120, 26, 10, 10);
    // brow-hood spurs
    H([V(0.90, 0.72, 1.32), V(1.18, 1.06, 0.66), V(1.28, 1.16, 0.20)], 0.105, 20, 10, 8);
    H([V(0.98, 0.64, 1.74), V(1.24, 0.92, 1.24), V(1.32, 0.98, 0.92)], 0.075, 16, 9, 7);
  }
  // nasal horn boss on the snout bridge
  H([new THREE.Vector3(0, 0.36, 3.42), new THREE.Vector3(0, 0.58, 3.30), new THREE.Vector3(0, 0.74, 3.06)], 0.105, 16, 10, 7);

  // ------------------------------------------------------------------
  // V6 — Lower jaw. Hinge sits at the mouth corner; opens to ~50 deg.
  // ------------------------------------------------------------------
  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';
  jawPivot.position.set(0, -0.50, 0.12);
  headGroup.add(jawPivot);
  const jawRings = [
    { z: -0.38, cy: -0.20, rx: 0.66, ry: 0.30, sq: 0.88 },
    { z: 0.25, cy: -0.27, rx: 0.88, ry: 0.36, keel: 0.04, trough: 0.16, sq: 0.80 },
    { z: 1.00, cy: -0.29, rx: 0.84, ry: 0.34, keel: 0.05, trough: 0.22, sq: 0.78 },
    { z: 1.75, cy: -0.27, rx: 0.68, ry: 0.29, keel: 0.05, trough: 0.21, sq: 0.80 },
    { z: 2.50, cy: -0.25, rx: 0.54, ry: 0.25, keel: 0.05, trough: 0.18, sq: 0.82 },
    { z: 3.15, cy: -0.26, rx: 0.48, ry: 0.26, keel: 0.07, trough: 0.15, sq: 0.84 }, // chin swell
    { z: 3.62, cy: -0.24, rx: 0.36, ry: 0.22, keel: 0.05, trough: 0.08, sq: 0.90 },
    { z: 3.86, cy: -0.20, rx: 0.18, ry: 0.13, sq: 1.0 },
  ];
  const jawStamps = [
    { a: [0.86, -0.30, 0.45], r: 0.55, amp: 0.08 },                        // masseter
    { a: [0.60, -0.42, 2.9], b: [0.86, -0.46, 0.7], r: 0.20, amp: 0.05 },  // mandibular ridge
    { a: [0.34, -0.42, 3.25], r: 0.26, amp: 0.06 },                        // chin knuckles
  ];
  {
    const geo = sculptedLoft(denseRings(jawRings, 0.085), 52, true, true, 1, 2);
    applyStamps(geo, jawStamps);
    const jaw = new THREE.Mesh(craggyDisplace(geo, 0.022, 3.4, 0.3), matScaleHead);
    jaw.name = 'jaw';
    jawPivot.add(jaw);
  }
  for (const s of [-1, 1]) {
    const V = (x, y, z) => new THREE.Vector3(s * x, y, z);
    // jaw-angle horns + chin spikes (ride the hinge)
    H([V(0.70, -0.34, 0.90), V(1.10, -0.62, 0.20), V(1.24, -0.80, -0.30)], 0.115, 22, 10, 9, jawPivot);
    H([V(0.64, -0.40, 1.42), V(0.94, -0.72, 0.88), V(1.02, -0.90, 0.48)], 0.090, 18, 9, 8, jawPivot);
    H([V(0.26, -0.48, 3.36), V(0.32, -0.74, 3.22), V(0.34, -0.96, 2.92)], 0.085, 18, 9, 8, jawPivot);
    H([V(0.34, -0.50, 2.86), V(0.41, -0.72, 2.70), V(0.44, -0.88, 2.42)], 0.070, 16, 9, 7, jawPivot);
    H([V(0.42, -0.50, 2.34), V(0.49, -0.68, 2.18), V(0.52, -0.80, 1.94)], 0.058, 14, 9, 6, jawPivot);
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
    const palate = new THREE.Mesh(liningSheet(skullRings, -0.45, 4.02, -HALF_PI, 0.80, 64, 16, (z, u) =>
      -0.034 - (0.004 + 0.011 * Math.max(0, Math.min(1, z - 0.6))) * Math.pow(0.5 + 0.5 * Math.sin(z * 19 + u * u * 2.4), 2) * (1 - u * u) - 0.030 * Math.exp(-(u / 0.07) * (u / 0.07))), matMouth);
    palate.name = 'palateLining';
    headGroup.add(palate);
    const floor = new THREE.Mesh(liningSheet(jawRings, 0.10, 3.66, HALF_PI, 0.80, 32, 12, (z, u) =>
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
    jawPivot.add(tongue);
    for (const s of [-1, 1]) {
      jawPivot.add(new THREE.Mesh(tubeAlongCurve([
        new THREE.Vector3(s * 0.05, 0.09, 2.82), new THREE.Vector3(s * 0.09, 0.16, 3.04), new THREE.Vector3(s * 0.17, 0.25, 3.26),
      ], (t) => 0.052 * Math.pow(1 - t, 0.7) + 0.006, 10, 9, null, true, true), matTongue));
    }
  }

  // ------------------------------------------------------------------
  // V6 — Battle-worn ivory fangs. Tooth tables: [z, length]. War-canines
  // alternate with smaller recurved teeth; every tooth gets its own lean,
  // recurve and wear from a hash, so left and right never mirror exactly.
  // ------------------------------------------------------------------
  const toothRoot = new THREE.Color(0x4a3525);
  const toothMid = new THREE.Color(0xa88f6c);
  const toothTip = new THREE.Color(0xd9ccb4);
  function toothColor(seed) {
    const stain = 0.75 + 0.5 * hash01(seed + 3.3);
    return (t, col) => {
      if (t < 0.30) col.copy(toothRoot).lerp(toothMid, t / 0.30);
      else col.copy(toothMid).lerp(toothTip, Math.min(1, (t - 0.30) / (0.38 * stain)));
      col.multiplyScalar(0.92 + 0.08 * Math.sin(t * 34 + seed)); // enamel banding
    };
  }
  /** up = -1 hangs from the maxilla, +1 rises from the mandible. */
  function addTooth(parent, base, s, up, len, seed) {
    const L = len * (0.86 + 0.28 * hash01(seed));
    const outX = s * (0.05 + 0.13 * hash01(seed + 1.7)) * L;
    const zj = (hash01(seed + 2.9) - 0.5) * 0.10 * L;
    const r = 0.030 + 0.125 * L;
    const blunt = hash01(seed + 5.1) < 0.22 ? 0.020 : 0.006; // some tips are worn
    const at = (k, x, z) => new THREE.Vector3(base.x + x, base.y + up * L * k, base.z + z);
    const mesh = new THREE.Mesh(tubeAlongCurve([
      at(-0.12, 0, 0), at(0.24, outX * 0.7, 0.075 * L + zj), at(0.58, outX, 0.070 * L + zj),
      at(0.84, outX * 0.85, -0.045 * L + zj), at(1.0, outX * 0.6, -0.175 * L + zj),
    ], (t) => r * Math.pow(1 - t, 0.70) + blunt * t, L > 0.4 ? 18 : 12, L > 0.4 ? 12 : 9, toothColor(seed), true, true), matTooth);
    parent.add(mesh);
  }
  const UPPER_TEETH = [[3.90, 0.30], [3.62, 0.84], [3.34, 0.34], [3.10, 0.48], [2.84, 0.38], [2.58, 0.72], [2.30, 0.34], [2.06, 0.46], [1.82, 0.30], [1.60, 0.36], [1.40, 0.24], [1.22, 0.22]];
  const LOWER_TEETH = [[3.62, 0.26], [3.36, 0.72], [3.08, 0.32], [2.84, 0.44], [2.58, 0.30], [2.34, 0.60], [2.08, 0.30], [1.84, 0.40], [1.62, 0.26], [1.42, 0.30], [1.24, 0.20]];
  {
    const b = new THREE.Vector3();
    for (const s of [-1, 1]) {
      UPPER_TEETH.forEach(([z, len], i) => {
        rim(skullRings, LIP_A - 0.06, z, s, b);
        addTooth(headGroup, b, s, -1, len, 11 + i * 3.7 + (s > 0 ? 0 : 71));
      });
      LOWER_TEETH.forEach(([z, len], i) => {
        rim(jawRings, LIP_B + 0.08, z, s, b);
        addTooth(jawPivot, b, s, 1, len, 131 + i * 4.3 + (s > 0 ? 0 : 53));
      });
      addTooth(headGroup, b.set(s * 0.11, -0.36, 4.06), s, -1, 0.26, 201 + s);
      addTooth(jawPivot, b.set(s * 0.09, -0.13, 3.74), s, 1, 0.22, 211 + s);
    }
  }
  // Wet dark-plum gums: one continuous festooned band per jaw, swelling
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
      return Math.min(1, 6 * Math.min(t, 1 - t) + 0.25) * (r0 + 0.048 * swell);
    }, 124, 8, null, true, true);
  }
  headGroup.add(new THREE.Mesh(gumBand(skullRings, LIP_A - 0.04, UPPER_TEETH, 0.95, new THREE.Vector3(0, -0.33, 4.12), 0.062), matGum));
  jawPivot.add(new THREE.Mesh(gumBand(jawRings, LIP_B + 0.05, LOWER_TEETH, 0.95, new THREE.Vector3(0, -0.15, 3.80), 0.058), matGum));

  // ------------------------------------------------------------------
  // V6 — Buccal cheek muscle webs, REAR 35 % of the jaw only: from the hinge
  // to the last molars (z <= 1.36 of 3.9 m). The front 65 % of the mouth is
  // open air. The free front edge is drawn back toward the hinge in a
  // concave arc as the jaw drops, like a stretched masseter.
  // ------------------------------------------------------------------
  const CHEW_COLS = 13;
  const CHEW_ROWS = 15;
  const CHEEK_FRONT_Z = 1.34;
  const cheekWebs = [];
  {
    const matCheek = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.55, metalness: 0.0, clearcoat: 0.45, clearcoatRoughness: 0.35, side: THREE.DoubleSide,
    });
    const idx = [];
    for (let r = 0; r < CHEW_ROWS - 1; r++) {
      for (let c = 0; c < CHEW_COLS - 1; c++) {
        const a = r * CHEW_COLS + c;
        const b = a + CHEW_COLS;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const cA = new THREE.Color(0x4c1518);
    const cB = new THREE.Color(0x260a0d);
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
      for (let r = 0; r < CHEW_ROWS; r++) {
        for (let c = 0; c < CHEW_COLS; c++) {
          const vi = r * CHEW_COLS + c;
          tmpC.copy(c % 2 === 0 ? cA : cB).multiplyScalar(0.70 + 0.30 * (c / (CHEW_COLS - 1)));
          col[vi * 3] = tmpC.r;
          col[vi * 3 + 1] = tmpC.g;
          col[vi * 3 + 2] = tmpC.b;
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, matCheek);
      mesh.name = (s < 0 ? 'left' : 'right') + 'CheekWeb';
      mesh.frustumCulled = false;
      headGroup.add(mesh);
      cheekWebs.push({ s, mesh, geo, pos, maxA, jawB });
    }
  }

  // V6 — live gular pouch: scaled throat skin from the jaw underside to the
  // neck, rebuilt every frame so the furnace never shows through a gap.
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
      gular.jaw.push(P.clone().addScaledVector(N, 0.012));
      loftPoint(bodyRings, HEAD_Z - 1.05, a, P);        // rest space -> neckSegment5-local
      gular.neck.push(new THREE.Vector3(P.x * 1.015, (P.y - NECK_ROOT_Y) * 1.015, P.z - (HEAD_Z - neckSegLen)));
      for (let r = 0; r < GULAR_ROWS; r++) {
        uv[(r * GULAR_COLS + c) * 2] = u;
        uv[(r * GULAR_COLS + c) * 2 + 1] = (r / (GULAR_ROWS - 1)) * 0.7;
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
    const mesh = new THREE.Mesh(gular.geo, matScale);
    mesh.name = 'gularPouch';
    mesh.frustumCulled = false;
    headGroup.add(mesh);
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
      headGroup.add(mesh);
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
    _headInv.compose(headGroup.position, headGroup.quaternion, _cheekOne).invert();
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

  // V6 — deep pharyngeal furnace: closed-back BackSide gullet, vertex-graded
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
      col[v * 3 + 1] = 0.003 + Math.pow(d, 2.8) * rib * 0.27;
      col[v * 3 + 2] = 0.002 + Math.pow(d, 4.0) * rib * 0.05;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pharynx = new THREE.Mesh(geo, matPharynx);
    pharynx.name = 'pharynx';
    headGroup.add(pharynx);
  }
  const throatLight = new THREE.PointLight(DROGON_META.colors.fire, 0, 1.6, 2);
  throatLight.position.set(0, -0.74, 0.20);
  headGroup.add(throatLight);
  // ------------------------------------------------------------------
  // PHASE 3 — High-res multi-panel scalloped bat-like wings.
  // Exact 64.0 m spread; articulated shoulder/elbow/wrist + 4 fingers.
  // Membranes: propatagium + 4 panels (flank->f3, f3->f2, f2->f1, f1->f0),
  // each 16x12 cells, driven by ALL finger joint positions per frame.
  // ------------------------------------------------------------------
  const WING_SHOULDER_X = 2.0;
  const WING_SHOULDER_Y = 9.72; // V6: seated ON the broadened shoulder girdle
  const WING_SHOULDER_Z = 1.25;
  const wings = [];
  const MEM_COLS = 25; // 24 cells (V4: 24x16 quads per panel)
  const MEM_ROWS = 17; // 16 cells

  function samplePolyline(pts, v, out) {
    const seg = 3;
    const f = Math.min(0.9999, Math.max(0, v)) * seg;
    const i = Math.floor(f);
    const t = f - i;
    const a = pts[i];
    const b = pts[i + 1];
    out.set(
      a.x + (b.x - a.x) * t,
      a.y + (b.y - a.y) * t,
      a.z + (b.z - a.z) * t
    );
    return out;
  }

  function buildWing(side) {
    const pivot = side < 0 ? leftWingPivot : rightWingPivot;
    pivot.position.set(side * WING_SHOULDER_X, WING_SHOULDER_Y, WING_SHOULDER_Z);

    const elbowPos = new THREE.Vector3(side * 6.8, 1.5, -1.2);
    const wristPos = new THREE.Vector3(side * 8.4, -0.9, 1.8); // elbow-local

    // V6 — muscular humerus rooted INSIDE the shoulder girdle: deltoid cap ->
    // biceps/triceps belly -> elbow condyle (no pipe-like constant tube)
    const humMid = elbowPos.clone().multiplyScalar(0.5);
    humMid.y += 0.30;
    const humPts = [new THREE.Vector3(-side * 1.05, -0.55, -0.05), new THREE.Vector3(side * 0.05, 0, 0), humMid, elbowPos];
    const humR = (t) => profile([[0, 0.98], [0.14, 0.90], [0.30, 0.70], [0.52, 0.66], [0.82, 0.43], [0.94, 0.49], [1, 0.45]], t);
    pivot.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve(humPts, humR, 48, 26, null, true, true), 0.034, 1.8, 0.6),
      matScale
    ));
    thornsAlongCurve(pivot, humPts, humR, 0.24, 0.94, 14,
      [new THREE.Vector3(0, 0.80, -0.60), new THREE.Vector3(side * 0.15, 0.45, -0.89)],
      (t, k) => (0.46 - 0.16 * t) * (0.85 + 0.3 * hash01(k * 2.3 + side * 53)), 0.80);

    // Elbow
    const elbow = new THREE.Group();
    elbow.name = (side < 0 ? 'left' : 'right') + 'Elbow';
    elbow.position.copy(elbowPos);
    pivot.add(elbow);

    // V3 — Curved armored elbow spurs (bone -> crimson gradient), swept
    // backward so they never pierce the propatagium on the leading edge.
    elbow.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.05, -0.05),
        new THREE.Vector3(side * 0.18, -0.42, -0.62),
        new THREE.Vector3(side * 0.30, -0.95, -1.25),
      ], (t) => 0.16 * Math.pow(1 - t, 0.8) + 0.012, 14, 10, hornColor, true, true),
      matHorn
    ));
    elbow.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(side * 0.10, 0.12, 0.05),
        new THREE.Vector3(side * 0.22, -0.18, -0.38),
        new THREE.Vector3(side * 0.30, -0.48, -0.80),
      ], (t) => 0.085 * Math.pow(1 - t, 0.8) + 0.008, 12, 8, hornColor, true, true),
      matHorn
    ));

    // Sculpted forearm: flexor belly near the elbow, tendinous at the wrist
    const foreMid = wristPos.clone().multiplyScalar(0.5);
    foreMid.y += 0.2;
    const foreR = (t) => profile([[0, 0.45], [0.10, 0.49], [0.28, 0.53], [0.62, 0.36], [0.88, 0.27], [1, 0.32]], t);
    const forePts = [new THREE.Vector3(0, 0, 0), foreMid, wristPos];
    elbow.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve(forePts, foreR, 44, 22, null, true, true), 0.026, 2.0, 0.6),
      matScale
    ));
    // V5.1 — forearm trailing spurs + elbow spur cluster
    thornsAlongCurve(elbow, forePts, foreR, 0.10, 0.86, 10,
      [new THREE.Vector3(0, 0.70, -0.72), new THREE.Vector3(side * 0.10, 0.40, -0.92)],
      (t, k) => (0.34 - 0.12 * t) * (0.85 + 0.3 * hash01(k * 4.1 + side * 67)), 0.82);
    for (let k = 0; k < 5; k++) {
      const ed = [
        new THREE.Vector3(side * 0.30, 0.60, -0.75), new THREE.Vector3(side * 0.60, 0.30, -0.75),
        new THREE.Vector3(0, 0.90, -0.40), new THREE.Vector3(side * 0.80, 0.50, -0.30),
        new THREE.Vector3(side * 0.20, 0.20, -1.00),
      ][k].normalize();
      addThorn(elbow, ed.clone().multiplyScalar(0.42), ed, 0.34 + 0.14 * hash01(k + side * 71), 0.85);
    }

    // Wrist + curved wing-thumb claw
    const wrist = new THREE.Group();
    wrist.name = (side < 0 ? 'left' : 'right') + 'Wrist';
    wrist.position.copy(wristPos);
    elbow.add(wrist);
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.30, 0.16, 0.50),
        new THREE.Vector3(side * 0.50, 0.32, 1.00),
        new THREE.Vector3(side * 0.44, 0.34, 1.45),
      ], (t) => 0.15 * Math.pow(1 - t, 0.85) + 0.01, 12, 8, null, true, true),
      matClaw
    ));
    // V3 — Secondary smaller thumb claw beside the main wing claw.
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(side * 0.10, -0.10, 0.08),
        new THREE.Vector3(side * 0.24, 0.00, 0.42),
        new THREE.Vector3(side * 0.30, 0.10, 0.78),
      ], (t) => 0.075 * Math.pow(1 - t, 0.85) + 0.008, 10, 8, null, true, true),
      matClaw
    ));
    // V4 — keratin sheath collars at the base of both wing claws
    {
      const dirM = new THREE.Vector3(side * 0.44, 0.34, 1.45).normalize();
      const qM = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirM);
      const sheathM = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.28, 10, 1, true), matKeratin);
      sheathM.position.set(side * 0.10, 0.05, 0.22);
      sheathM.quaternion.copy(qM);
      wrist.add(sheathM);
      const dirS = new THREE.Vector3(side * 0.24, 0.10, 0.70).normalize();
      const qS = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirS);
      const sheathS = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.20, 10, 1, true), matKeratin);
      sheathS.position.set(side * 0.14, -0.06, 0.16);
      sheathS.quaternion.copy(qS);
      wrist.add(sheathS);
    }

    // 4 elongated wing-finger bones (curved tapered phalanges), wrist-local.
    // V4: chord depth doubled (~2.1x) — tips swept BACK along -Z for broad,
    // dramatic GoT S8 bat-dragon wing sails. X coords unchanged so the
    // wingspan stays EXACTLY 64.0 m (wingtip |x| = 32.0).
    // V5.1: rear fingers swept a further ~0.8 m back => ~13.3 m membrane chord.
    //   f0 tip z = +2.0 | f1 tip z = -3.7 | f2 tip z = -7.95 | f3 tip z = -11.6
    const fingerChains = [
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 4.6, 0.25, 0.55),
        new THREE.Vector3(side * 9.4, 0.15, 1.20),
        new THREE.Vector3(side * 14.8, 0.30, 2.00),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 4.3, 0.05, -1.10),
        new THREE.Vector3(side * 8.4, -0.25, -2.40),
        new THREE.Vector3(side * 12.0, -0.50, -3.70),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 3.7, -0.15, -2.00),
        new THREE.Vector3(side * 6.9, -0.55, -4.85),
        new THREE.Vector3(side * 9.6, -0.90, -7.95),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 2.9, -0.35, -3.20),
        new THREE.Vector3(side * 5.2, -0.85, -7.10),
        new THREE.Vector3(side * 7.2, -1.20, -11.60),
      ],
    ];
    const fingerGroups = [];
    const fingerJoints = []; // wrist-local 4-point polylines (for membrane FK)
    for (let f = 0; f < fingerChains.length; f++) {
      const chain = fingerChains[f];
      const fg = new THREE.Group();
      fg.name = 'wingFinger' + f;
      wrist.add(fg);
      fingerGroups.push(fg);
      fingerJoints.push(chain.map((p) => p.clone()));
      // curved tapered phalanges between consecutive joints
      for (let j = 0; j < chain.length - 1; j++) {
        const a = chain[j];
        const b = chain[j + 1];
        const mid = a.clone().lerp(b, 0.5);
        mid.y += 0.12; // subtle upward bow (camber of the bone)
        const r0 = (f === 0 ? 0.27 : 0.22) - j * 0.055;
        fg.add(new THREE.Mesh(
          tubeAlongCurve([a, mid, b], (t) => (r0 * (1 - 0.34 * t) + 0.02) * (1 + 0.20 * (bump(t, 0, 0.10) + bump(t, 1, 0.10))), 12, 8, null, true, true),
          matScaleDark
        ));
      }
      // V3 — Sculpted armored phalanx knuckle bosses at joints j = 1, 2.
      for (let j = 1; j <= 2; j++) {
        fg.add(spike(
          chain[j].clone().add(new THREE.Vector3(0, 0.09, 0.02)),
          new THREE.Vector3(side * 0.22, 1, 0.10),
          0.085 - j * 0.018, 0.15 - j * 0.03, matScaleDark, 6
        ));
      }
    }

    // V6 — body attachment line ordered FRONT -> REAR (matches finger3 wrist ->
    // tip): armpit, flank, hip, tail root. Seated on the real hide surface.
    const anchorRow = [[1.15, 1.02], [-1.10, 1.12], [-3.60, 1.10], [-6.90, 1.22]].map(([z, delta]) => {
      const p = new THREE.Vector3();
      const n = new THREE.Vector3();
      bodySurface(z, Math.PI / 2 - side * delta, p, n);
      return p.addScaledVector(n, -0.10);
    });

    // ---- High-res membrane panels ----
    // sources return torso-space 4-point polylines each frame.
    const _pa = new THREE.Vector3();
    const _pb = new THREE.Vector3();
    const _base = new THREE.Vector3();
    const _chordA = new THREE.Vector3();
    const _chordB = new THREE.Vector3();
    const _mP = new THREE.Matrix4();
    const _mE = new THREE.Matrix4();
    const _mW = new THREE.Matrix4();
    const _mF = new THREE.Matrix4(); // per-finger-group local matrix (flutter)
    const _one = new THREE.Vector3(1, 1, 1);

    function fingerSource(idx) {
      return (out4) => {
        const joints = fingerJoints[idx];
        // Include the finger group's local matrix so the membrane stays glued
        // to the fluttering finger bones during the fly animation.
        const fg = fingerGroups[idx];
        _mF.compose(fg.position, fg.quaternion, _one);
        for (let k = 0; k < 4; k++) {
          _pt.copy(joints[k]).applyMatrix4(_mF).applyMatrix4(_mW).applyMatrix4(_mE).applyMatrix4(_mP);
          out4[k].copy(_pt);
        }
      };
    }
    function armSource(out4) {
      out4[0].copy(pivot.position);
      out4[1].copy(elbowPos).applyMatrix4(_mP);
      out4[2].copy(wristPos).applyMatrix4(_mE).applyMatrix4(_mP);
      out4[3].copy(out4[2]);
    }
    // Taut straight chord shoulder -> wrist (propatagium front triangle only)
    function chordSource(out4) {
      const sh = _chordA.copy(pivot.position);
      const wr = _chordB.copy(wristPos).applyMatrix4(_mE).applyMatrix4(_mP);
      for (let k = 0; k < 4; k++) {
        const t = k / 3;
        out4[k].copy(sh).lerp(wr, t);
      }
    }
    function flankSource(out4) {
      for (let k = 0; k < 4; k++) out4[k].copy(anchorRow[k]);
    }

    // V6 — `arch`: concave bat-wing scallop. The trailing row is pulled up the
    // bones by `arch` (fraction of the local chord) at mid-span, with a
    // power-sine profile that leaves cusps at the finger tips. The inner
    // plagiopatagium sweeps in one deep arch from finger3 to the tail root.
    const panelDefs = [
      { a: fingerSource(3), b: flankSource, arch: 0.40, archPow: 0.80, skew: 0.10, camber: 0.75, wrinkle: 0.05, arm: true }, // flank -> f3
      { a: fingerSource(3), b: fingerSource(2), arch: 0.17, archPow: 0.75, skew: 0, camber: 0.6, wrinkle: 0.07 }, // f3 -> f2
      { a: fingerSource(2), b: fingerSource(1), arch: 0.17, archPow: 0.75, skew: 0, camber: 0.6, wrinkle: 0.07 }, // f2 -> f1
      { a: fingerSource(1), b: fingerSource(0), arch: 0.16, archPow: 0.75, skew: 0, camber: 0.6, wrinkle: 0.07 }, // f1 -> f0
      { a: armSource, b: chordSource, arch: 0, archPow: 1, skew: 0, camber: 0.35, wrinkle: 0.04 },      // propatagium (shoulder-elbow-wrist only)
    ];

    const panels = [];
    for (let panelIndex = 0; panelIndex < panelDefs.length; panelIndex++) {
      const def = panelDefs[panelIndex];
      const positions = new Float32Array(MEM_ROWS * MEM_COLS * 3);
      const uvs = new Float32Array(MEM_ROWS * MEM_COLS * 2);
      const indices = [];
      for (let r = 0; r < MEM_ROWS - 1; r++) {
        for (let c = 0; c < MEM_COLS - 1; c++) {
          const a = r * MEM_COLS + c;
          const b = a + MEM_COLS;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      for (let r = 0; r < MEM_ROWS; r++) {
        for (let c = 0; c < MEM_COLS; c++) {
          uvs[(r * MEM_COLS + c) * 2] = c / (MEM_COLS - 1);
          uvs[(r * MEM_COLS + c) * 2 + 1] = r / (MEM_ROWS - 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, matMembrane);
      mesh.name = (side < 0 ? 'left' : 'right') + 'WingPanel';
      mesh.frustumCulled = false;
      torsoGroup.add(mesh);
      // V3 — Crimson-veined trailing-edge hem: a raised thickened border that
      // follows the scalloped membrane edge every frame. Only the four
      // scalloped interdigital/flank panels get one; the propatagium's v=1
      // row collapses to the wrist so a hem there would be degenerate.
      let border = null;
      if (panelIndex < 4) {
        const bpos = new Float32Array(MEM_COLS * 3 * 3);
        const buvs = new Float32Array(MEM_COLS * 3 * 2);
        const bidx = [];
        for (let c = 0; c < MEM_COLS; c++) {
          for (let k = 0; k < 3; k++) {
            const vi = c * 3 + k;
            buvs[vi * 2] = c / (MEM_COLS - 1);
            buvs[vi * 2 + 1] = k / 2;
          }
        }
        for (let c = 0; c < MEM_COLS - 1; c++) {
          const a = c * 3;
          const b = (c + 1) * 3;
          for (let k = 0; k < 2; k++) {
            bidx.push(a + k, b + k, a + k + 1, b + k, b + k + 1, a + k + 1);
          }
        }
        const bgeo = new THREE.BufferGeometry();
        bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
        bgeo.setAttribute('uv', new THREE.BufferAttribute(buvs, 2));
        bgeo.setIndex(bidx);
        bgeo.computeVertexNormals();
        const bmesh = new THREE.Mesh(bgeo, matWingEdge);
        bmesh.name = (side < 0 ? 'left' : 'right') + 'WingEdge' + panelIndex;
        bmesh.frustumCulled = false;
        torsoGroup.add(bmesh);
        border = { geo: bgeo, positions: bpos };
      }
      panels.push({ def, geo, positions, border, srcA: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], srcB: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] });
    }

    wings.push({
      side, pivot, elbow, wrist, fingerGroups, fingerJoints, panels, anchorRow, elbowPos,
      humPts, humR, forePts, foreR,
      _pa, _pb, _base, _mP, _mE, _mW,
    });
  }

  const _pt = new THREE.Vector3();
  buildWing(-1);
  buildWing(1);

  /** Per-frame membrane update: FK all joints, rebuild every panel. */
  function updateWingMembranes(foldAmount, time, ripple) {
    const rip = ripple || 0;
    for (const w of wings) {
      w._mP.compose(w.pivot.position, w.pivot.quaternion, _oneVec);
      w._mE.compose(w.elbow.position, w.elbow.quaternion, _oneVec);
      w._mW.compose(w.wrist.position, w.wrist.quaternion, _oneVec);
      _armElbow.copy(w.elbowPos).applyMatrix4(w._mP);

      for (const panel of w.panels) {
        const def = panel.def;
        def.a(panel.srcA);
        def.b(panel.srcB);
        const arr = panel.positions;
        for (let c = 0; c < MEM_COLS; c++) {
          const u = c / (MEM_COLS - 1);
          // chord fraction kept at this column (1 on the bones, 1 - arch mid-span)
          const su = Math.sin(Math.PI * Math.pow(u, 1 - def.skew));
          const keep = 1 - def.arch * Math.pow(Math.max(0, su), def.archPow);
          for (let r = 0; r < MEM_ROWS; r++) {
            const v = r / (MEM_ROWS - 1);
            samplePolyline(panel.srcA, v * keep, w._pa);
            samplePolyline(panel.srcB, v * keep, w._pb);
            w._base.copy(w._pa).lerp(w._pb, u);
            if (def.arm) { // leading row hugs the arm bones: wrist -> elbow -> flank
              const lead = (1 - v) * (1 - v) * (1 - v);
              _armPt.copy(panel.srcA[0]);
              if (u < 0.55) _armPt.lerp(_armElbow, u / 0.55);
              else _armPt.copy(_armElbow).lerp(panel.srcB[0], (u - 0.55) / 0.45);
              _chordPt.copy(panel.srcA[0]).lerp(panel.srcB[0], u);
              w._base.addScaledVector(_armPt.sub(_chordPt), lead);
            }
            // aerodynamic camber (slight droop across the panel)
            w._base.y -= def.camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 0.5;
            // leathery tension wrinkles radiating from the finger bones
            w._base.y += def.wrinkle * Math.sin(u * 20) * (1 - v) * 0.5;
            // V4 — aerodynamic trailing-edge wind ripple (fly only)
            if (rip > 0.01) {
              w._base.y += Math.sin(u * 14 + time * 9) * 0.06 * rip * v;
            }
            // fold sag
            w._base.y -= foldAmount * 0.25 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
            const idx = (r * MEM_COLS + c) * 3;
            arr[idx] = w._base.x;
            arr[idx + 1] = w._base.y;
            arr[idx + 2] = w._base.z;
          }
        }
        panel.geo.attributes.position.needsUpdate = true;
        panel.geo.computeVertexNormals();
        // V3 — rebuild the crimson trailing-edge hem from the last two rows
        // of the membrane grid (in-plane, so the wingspan stays exact).
        if (panel.border) {
          const bp = panel.border.positions;
          const r1 = (MEM_ROWS - 2) * MEM_COLS;
          const r2 = (MEM_ROWS - 1) * MEM_COLS;
          for (let c = 0; c < MEM_COLS; c++) {
            const i1 = (r1 + c) * 3;
            const i2 = (r2 + c) * 3;
            // outward = along the row gradient (wrist -> membrane tip)
            let ox = arr[i2] - arr[i1];
            let oy = arr[i2 + 1] - arr[i1 + 1];
            let oz = arr[i2 + 2] - arr[i1 + 2];
            const ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
            ox /= ol; oy /= ol; oz /= ol;
            // in-plane surface normal from the row tangent (for the raised crest)
            const iP = (r2 + Math.max(0, c - 1)) * 3;
            const iN = (r2 + Math.min(MEM_COLS - 1, c + 1)) * 3;
            const tx = arr[iN] - arr[iP];
            const ty = arr[iN + 1] - arr[iP + 1];
            const tz = arr[iN + 2] - arr[iP + 2];
            let nx = ty * oz - tz * oy;
            let ny = tz * ox - tx * oz;
            let nz = tx * oy - ty * ox;
            const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            nx /= nl; ny /= nl; nz /= nl;
            const px = arr[i2];
            const py = arr[i2 + 1];
            const pz = arr[i2 + 2];
            const o = c * 9;
            // k=0 inner (on membrane), k=1 raised crest, k=2 edge
            bp[o]     = px - ox * 0.130 + nx * 0.015;
            bp[o + 1] = py - oy * 0.130 + ny * 0.015;
            bp[o + 2] = pz - oz * 0.130 + nz * 0.015;
            bp[o + 3] = px - ox * 0.055 + nx * 0.055;
            bp[o + 4] = py - oy * 0.055 + ny * 0.055;
            bp[o + 5] = pz - oz * 0.055 + nz * 0.055;
            bp[o + 6] = px + nx * 0.012;
            bp[o + 7] = py + ny * 0.012;
            bp[o + 8] = pz + nz * 0.012;
          }
          panel.border.geo.attributes.position.needsUpdate = true;
          panel.border.geo.computeVertexNormals();
        }
      }
    }
  }
  const _oneVec = new THREE.Vector3(1, 1, 1);
  const _armElbow = new THREE.Vector3();
  const _armPt = new THREE.Vector3();
  const _chordPt = new THREE.Vector3();
  // ------------------------------------------------------------------
  // V6 — INSTANCED ARMOR. Osteoderms: faceted, keeled obsidian plates that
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
    const cEdge = new THREE.Color(0x0f0f12);
    const cBody = new THREE.Color(0x2b2d34);
    const cKeel = new THREE.Color(0x3d2424);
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
    const addPlate = (anchor, pos, normal, sweep, size, lift) => {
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
      osteoTints.push(rnd() > 0.70 ? [k * 1.25, k * 0.82, k * 0.80] : [k, k, k * 1.03]);
    };
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();

    // spine carpet: staggered roof-tile courses, neck -> back -> tail
    {
      let z = HEAD_Z - 0.75;
      let row = 0;
      while (z > -20.5) {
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
            addPlate(SPINE, P, N, BACK, size * (1 - 0.10 * c) * (0.9 + 0.2 * rnd()));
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
    // skull: crown + snout shield + cheek plates
    for (const s of [-1, 1]) {
      let z = 0.35;
      let row = 0;
      while (z < 3.75) {
        const r = ringAtZ(skullRings, z);
        const size = 0.09 + 0.19 * r.rx;
        for (let c = 0; c < 3; c++) {
          const delta = 0.16 + (c + (row % 2) * 0.5) * (size * 0.92 / r.rx);
          if (z > 0.9 && z < 2.2 && delta > 0.62) continue; // brow hoods live here
          skullSurface(z, angAt(s, delta), P, N);
          addPlate(headGroup, P, N, BACK, size * (0.88 + 0.24 * rnd()), 0.85);
        }
        z += size * 0.88;
        row++;
      }
      for (let i = 0; i < 9; i++) { // labial plates above the upper gum line
        skullSurface(1.35 + i * 0.27, angAt(s, 1.98), P, N);
        addPlate(headGroup, P, N, BACK, 0.27 - i * 0.012, 0.8);
      }
    }
    // upper arm + forearm courses along the leading/top face
    for (const w of wings) {
      for (const seg of [
        { g: w.pivot, pts: w.humPts, r: w.humR, t0: 0.20, t1: 0.93, n: 26, size: 0.50 },
        { g: w.elbow, pts: w.forePts, r: w.foreR, t0: 0.06, t1: 0.94, n: 26, size: 0.36 },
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
    const cBase = new THREE.Color(0x141416);
    const cMid = new THREE.Color(0x2a262b);
    const cTip = new THREE.Color(0x5a1818);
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
    tintTo(1, 1, 1); // limb thorns already seated by the wing builder

    // 1. dorsal fins: one continuous blade row, nape -> withers -> tail whip
    {
      let z = HEAD_Z - 0.55;
      let k = 0;
      while (z > -22.6) {
        const nape = bump(z, 12.5, 4.0);
        const wither = bump(z, 2.4, 3.6);
        const tail = Math.max(0, Math.min(1, (z + 23.4) / 18));
        const h = (0.22 + 0.62 * tail + 0.22 * nape + 0.46 * wither) * (k % 2 ? 0.80 : 1.0) * (0.92 + 0.16 * rnd());
        bodySurface(z, HALF_PI, P, N);
        addThorn(SPINE, P, N, h, 0.52, null, 0.42, 1.9);
        tintTo(1.75, 0.80, 0.80); // red-tinted spinal fins
        z -= 0.20 + 0.36 * h;
        k++;
      }
    }
    // 2. dorsolateral rows — two staggered swept ranks per side, head to tail
    for (const s of [-1, 1]) {
      for (let rank = 0; rank < 2; rank++) {
        let z = HEAD_Z - 0.6 - rank * 0.2;
        while (z > -20.5) {
          const r = ringAtZ(bodyRings, z);
          const wither = bump(z, 2.0, 3.0);
          const h = (0.10 + 0.24 * Math.min(1, r.rx) + 0.24 * wither) * (rank ? 0.78 : 1) * (0.8 + 0.4 * rnd());
          bodySurface(z, angAt(s, (rank ? 0.98 : 0.56) + (rnd() - 0.5) * 0.10), P, N);
          if (!nearWing(s)) addThorn(SPINE, P, N, h, 0.78 + 0.12 * rnd());
          z -= 0.27 + 0.10 * rank + 0.12 * Math.min(1, r.rx);
        }
      }
    }
    tintTo(1.10, 0.95, 0.95);
    // 3. neck: lateral spines riding the crests of both tendon cords
    for (const s of [-1, 1]) {
      for (const delta of [1.12, 1.42, 1.72, 2.08]) {
        for (let k = 0; k < 42; k++) {
          const z = 5.0 + ((k + rnd() * 0.7) / 42) * (HEAD_Z - 6.2);
          bodySurface(z, angAt(s, delta + (rnd() - 0.5) * 0.10), P, N);
          addThorn(SPINE, P, N, (0.22 + 0.17 * rnd()) * (delta > 1.3 && delta < 1.6 ? 0.75 : 1.1), 0.88);
        }
      }
    }
    tintTo(1.25, 0.90, 0.90);
    // 4. shoulder + upper-rib spines, swept back and down
    for (const s of [-1, 1]) {
      for (let k = 0; k < 13; k++) {
        for (let c = 0; c < 6; c++) {
          const z = 4.4 - ((k + 0.5 + (rnd() - 0.5) * 0.8) / 13) * 6.4;
          const delta = 1.05 + ((c + 0.5 + (rnd() - 0.5) * 0.7) / 6) * (z > 1.6 ? 0.85 : 0.35);
          bodySurface(z, angAt(s, delta), P, N);
          if (nearWing(s)) continue;
          addThorn(SPINE, P, N, (0.20 + 0.26 * bump(z, 2.4, 1.8)) * (0.75 + 0.5 * rnd()), 0.80, DOWNBACK);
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
        addThorn(anchor, P, N, (0.34 - 0.30 * (t - 0.14)) * (0.8 + 0.4 * rnd()), 0.80, SW);
      }
      for (let k = 0; k < 16; k++) {
        const t = 0.42 + (k / 15) * 0.36;
        sample(t, -HALF_PI + (k % 2 ? 0.20 : -0.20), P, N);
        addThorn(anchor, P, N, (0.32 - 0.12 * (k / 15)) * (0.85 + 0.3 * rnd()), 0.70, SW);
      }
      for (let k = 0; k < 7; k++) {
        sample(0.345 + 0.075 * rnd(), HALF_PI + (rnd() - 0.5) * 1.5, P, N);
        addThorn(anchor, P, N, 0.20 + 0.12 * rnd(), 0.95, SW);
      }
    }
    tintTo(1, 1, 1);
    // 6. cranial spikes: brow eave, crown, cheek ridge, jaw line
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const t = k / 8;
        P.set(s * (0.88 + 0.22 * Math.sin(t * Math.PI)), 0.98 - 0.36 * t, 0.62 + t * 1.45);
        addThorn(headGroup, P, N.set(s * 0.50, 0.85, 0.05), 0.15 + 0.10 * rnd(), 0.80);
      }
      for (let k = 0; k < 8; k++) {
        skullSurface(-0.45 + k * 0.17, angAt(s, 0.95 + 0.4 * rnd()), P, N);
        addThorn(headGroup, P, N, 0.18 + 0.12 * rnd(), 0.80);
      }
      for (let k = 0; k < 9; k++) {
        skullSurface(0.30 + k * 0.24, angAt(s, 1.62 + 0.05 * (k % 2)), P, N);
        addThorn(headGroup, P, N, 0.21 - 0.012 * k, 0.88);
      }
      for (let k = 0; k < 14; k++) {
        stampedSurface(jawRings, jawStamps, 0.10 + k * 0.23, angAt(s, 2.15), P, N);
        addThorn(jawPivot, P, N, (0.20 - 0.007 * k) * (0.8 + 0.4 * rnd()), 0.92);
      }
    }
    tintTo(1.1, 0.95, 0.95);
  }

  function instancedArmor(geo, mat, anchors, tints, name) {
    const mesh = new THREE.InstancedMesh(geo, mat, anchors.length);
    mesh.name = name;
    mesh.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < anchors.length; i++) mesh.setColorAt(i, c.setRGB(tints[i][0], tints[i][1], tints[i][2]));
    group.add(mesh);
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
    _rootInv.copy(group.matrixWorld).invert();
    for (let b = 0; b < spineBones.length; b++) {
      _boneM[b].multiplyMatrices(spineBones[b].matrixWorld, spineSkeleton.boneInverses[b]).premultiply(_rootInv);
    }
    placeInstances(osteoMesh, osteoAnchors);
    placeInstances(thornMesh, thornAnchors);
    for (const m of spineSkins) { m.boundingBox = null; m.boundingSphere = null; }
  }

  // ------------------------------------------------------------------
  // PHASE 4 — Fire breath emitter (layered cones + pooled ember particles)
  // inside the mouth (headGroup), aimed along +Z.
  // ------------------------------------------------------------------
  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.55, 3.7);
  headGroup.add(fireGroup);

  const flameLayers = [];
  // Layered jagged/twisted turbulent flame ribbon (custom displaced tube along +Z)
  // with animated vertex-twist / scroll turbulence and additive orange-gold glow.
  function makeFlameRibbon(length, radius, color, baseOpacity, twistAmp, jagAmp, spinSpeed, segsH, segsR) {
    const H = segsH || 12;
    const R = segsR || 10;
    const count = (H + 1) * (R + 1);
    const positions = new Float32Array(count * 3);
    const baseZ = new Float32Array(count);
    const baseR = new Float32Array(count);
    const baseA = new Float32Array(count);
    const indices = [];
    let v = 0;
    for (let i = 0; i <= H; i++) {
      const t = i / H;
      const z = t * length;
      // jet profile: narrow at mouth, bell mid, taper at far tip
      const r = radius * (0.15 + Math.sin(Math.PI * t) * 0.95);
      for (let j = 0; j <= R; j++) {
        const a0 = (j / R) * Math.PI * 2;
        // deterministic jagged turbulence on the radius
        const hsh = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
        const n = hsh - Math.floor(hsh);
        const rr = r * (1 + jagAmp * (n - 0.5));
        baseZ[v] = z;
        baseR[v] = rr;
        baseA[v] = a0;
        positions[v * 3] = Math.cos(a0) * rr;
        positions[v * 3 + 1] = Math.sin(a0) * rr;
        positions[v * 3 + 2] = z;
        v++;
      }
    }
    for (let i = 0; i < H; i++) {
      for (let j = 0; j < R; j++) {
        const a = i * (R + 1) + j;
        const b = a + R + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    fireGroup.add(mesh);
    flameLayers.push({
      mesh, mat, geo, positions, baseZ, baseR, baseA,
      baseOpacity, length, twistAmp, spinSpeed,
    });
  }
  makeFlameRibbon(4.5, 0.55, 0xffe3a0, 0.95, 1.2, 0.25, 3.0, 12, 10); // white-gold core
  makeFlameRibbon(6.5, 1.0, 0xffc46b, 0.80, 1.6, 0.30, 3.4, 12, 10); // inner gold
  makeFlameRibbon(9.0, 1.8, 0xff8a1e, 0.65, 2.0, 0.35, 3.8, 14, 10); // mid orange
  makeFlameRibbon(12.0, 3.0, 0xff6a00, 0.50, 2.4, 0.40, 4.2, 14, 12); // outer orange
  makeFlameRibbon(14.0, 4.5, 0xff6a00, 0.35, 2.8, 0.45, 4.6, 16, 12); // wide ~9 m jet

  // Bright orange-gold emissive glow at the flame origin (mouth)
  const flameGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flameGlow.position.set(0, 0, 0.6);
  flameGlow.frustumCulled = false;
  fireGroup.add(flameGlow);

  const EMBER_COUNT = 160;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberCol = new Float32Array(EMBER_COUNT * 3);
  const emberVel = new Float32Array(EMBER_COUNT * 3);
  const emberLife = new Float32Array(EMBER_COUNT);
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.6,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.frustumCulled = false;
  fireGroup.add(embers);
  const EMBER_BASE = { r: 1.0, g: 0.416, b: 0.0 }; // #FF6A00

  // ------------------------------------------------------------------
  // PHASE 4 — Pose system & procedural animation
  // ------------------------------------------------------------------
  const MAX_JAW = 0.87; // ~50 degrees
  // V6 — `neck`: absolute upward pitch (rad) of each of the 6 neck segments;
  // consecutive differences bend the skinned hide. `headPitch`: absolute skull
  // pitch (negative = looking down). Idle = regal raised S-curve, gaze falling
  // on a 1.8 m human in front of the dragon.
  const POSE_PARAMS = {
    idle:   { wingFold: 0.62, flapAmp: 0.05, jawOpen: 0.04, roar: 0.0, bodyPitch: 0.0,   legTuck: 0.0, lunge: 0.0, glow: 0.05, headPitch: -0.27, neck: [0.40, 0.66, 0.70, 0.54, 0.24, -0.06] },
    fly:    { wingFold: 0.02, flapAmp: 0.60, jawOpen: 0.10, roar: 0.0, bodyPitch: 0.10,  legTuck: 1.0, lunge: 0.0, glow: 0.10, headPitch: -0.04, neck: [0.32, 0.52, 0.50, 0.34, 0.12, -0.04] },
    roar:   { wingFold: 0.10, flapAmp: 0.12, jawOpen: 1.00, roar: 1.0, bodyPitch: -0.08, legTuck: 0.0, lunge: 0.0, glow: 0.85, headPitch: 0.32,  neck: [0.46, 0.76, 0.84, 0.74, 0.54, 0.36] },
    attack: { wingFold: 0.30, flapAmp: 0.20, jawOpen: 0.85, roar: 0.3, bodyPitch: 0.0,   legTuck: 0.0, lunge: 1.0, glow: 1.00, headPitch: -0.10, neck: [0.16, 0.18, 0.12, 0.02, -0.08, -0.12] },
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

  function update(dt, state) {
    const step = Math.min(dt || 0, 0.1);
    const speed = (state && state.speed) ? state.speed : 1;
    if (state && state.pose) setPose(state.pose);
    if (state && state.fire !== undefined) setFireBreath(state.fire);

    animTime += step;
    const target = POSE_PARAMS[currentPoseName];
    const k = 1 - Math.pow(0.001, step);
    const ease = Math.min(1, k * 3);
    for (const key in target) {
      if (key === 'neck') for (let i = 0; i < NECK_SEGMENTS; i++) cur.neck[i] = lerp(cur.neck[i], target.neck[i], ease);
      else cur[key] = lerp(cur[key], target[key], ease);
    }

    const fireOn = fireRequested || currentPoseName === 'attack';
    fireIntensity = lerp(fireIntensity, fireOn ? 1 : 0, Math.min(1, step * 4));
    const glowTarget = Math.max(cur.glow, fireIntensity);
    throatGlow = lerp(throatGlow, glowTarget, Math.min(1, step * 5));

    flapPhase += step * Math.PI * 2 * DROGON_META.wingbeatHz * speed;
    const flap = Math.sin(flapPhase);
    const flyInfluence = cur.legTuck;

    // Body: pitches about the hips. V6: the leg pivots counter-rotate and the
    // body is re-seated on them, so planted talons stay at y = 0 exactly.
    const pitch = cur.bodyPitch + Math.sin(flapPhase) * 0.03 * flyInfluence;
    const bob = Math.sin(flapPhase) * 0.35 * flyInfluence;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    bodyPivot.rotation.x = pitch;
    bodyPivot.position.y = bob + HIP_Y - (HIP_Y * cp - HIP_Z * sp);
    bodyPivot.position.z = cur.lunge * 0.7 + HIP_Z - (HIP_Y * sp + HIP_Z * cp);

    // Hind legs tuck in flight, stay vertical while grounded
    const legX = cur.legTuck * 0.9 - pitch * (1 - flyInfluence);
    leftLegPivot.rotation.x = legX;
    rightLegPivot.rotation.x = legX;
    leftLegPivot.rotation.z = -cur.legTuck * 0.15;
    rightLegPivot.rotation.z = cur.legTuck * 0.15;

    // Neck: absolute pitch profile per pose + a slow breathing S-sway
    const swayAmp = 0.035 * (1 - flyInfluence * 0.6);
    let prevPitch = 0;
    for (let i = 0; i < NECK_SEGMENTS; i++) {
      const p = cur.neck[i] + Math.sin(animTime * 1.1 - i * 0.5) * 0.010;
      neckSegments[i].rotation.x = -(p - prevPitch);
      neckSegments[i].rotation.y = Math.sin(animTime * 0.9 + i * 0.6) * swayAmp;
      prevPitch = p;
    }

    // Head: absolute pitch, tremor while roaring; jaw hinge
    headGroup.rotation.x = -(cur.headPitch - prevPitch);
    headGroup.rotation.z = Math.sin(animTime * 30) * 0.012 * cur.roar;
    headGroup.rotation.y = Math.sin(animTime * 24) * 0.008 * cur.roar;
    jawPivot.rotation.x = cur.jawOpen * MAX_JAW;

    // Tail: hangs in a relaxed curve on the ground, streams out in flight;
    // a travelling S-wave runs down it either way
    for (let i = 0; i < tailSegments.length; i++) {
      const t = i / (tailSegments.length - 1);
      tailSegments[i].rotation.y = Math.sin(animTime * 1.3 - i * 0.55) * (0.03 + t * 0.06);
      const droop = i < 3 ? -0.085 : 0.052;
      tailSegments[i].rotation.x = droop * (1 - 0.75 * flyInfluence) + Math.sin(animTime * 1.1 - i * 0.4) * 0.014;
    }

    // Wings: fold + flap with secondary wrist/finger lag (tips trail)
    const fold = cur.wingFold;
    const amp = cur.flapAmp;
    for (const w of wings) {
      const s = w.side;
      w.pivot.rotation.y = s * fold * 0.85;
      w.pivot.rotation.z = s * (flap * amp - fold * 0.10);
      w.elbow.rotation.y = s * fold * 0.45;
      w.elbow.rotation.z = s * (Math.sin(flapPhase - 0.5) * amp * 0.18 + fold * 0.12);
      w.elbow.rotation.x = s * Math.sin(flapPhase - 0.5) * amp * 0.22;
      w.wrist.rotation.y = s * fold * 0.50;
      w.wrist.rotation.z = s * (Math.sin(flapPhase - 1.0) * amp * 0.12);
      w.wrist.rotation.x = s * Math.sin(flapPhase - 1.0) * amp * 0.28;
      for (let f = 0; f < w.fingerGroups.length; f++) {
        w.fingerGroups[f].rotation.x = s * Math.sin(flapPhase - 1.4 - f * 0.25) * amp * 0.30;
        w.fingerGroups[f].rotation.y = s * fold * 0.10;
        w.fingerGroups[f].rotation.z = s * Math.sin(flapPhase - 1.4 - f * 0.25) * amp * 0.06;
      }
    }
    updateWingMembranes(fold, animTime, amp);

    updateMouth();

    // Idle chest breathing — about the body axis, blended into neck and tail
    const breath = (Math.sin(animTime * 1.1) * 0.5 + 0.5) * (1 - flyInfluence);
    chestBone.scale.set(1 + breath * 0.022, 1 + breath * 0.018, 1);

    // Deep throat furnace + molten eye pulse
    matPharynx.color.setScalar(throatGlow * 1.15);
    throatLight.intensity = throatGlow * 3.6;
    matEye.emissiveIntensity = 1.25 + Math.sin(animTime * 2.0) * 0.12 + throatGlow * 0.35;

    // Fire breath rendering
    const firing = fireIntensity > 0.01;
    fireGroup.visible = firing;
    if (firing) {
      for (let i = 0; i < flameLayers.length; i++) {
        const L = flameLayers[i];
        const flick = 0.85 + 0.15 * Math.sin(animTime * 27 + i * 2.1) + 0.08 * Math.sin(animTime * 43 + i);
        const f = fireIntensity;
        L.mesh.scale.set(f * flick, f * flick, f * (0.7 + 0.5 * flick));
        L.mat.opacity = L.baseOpacity * f * flick;
        // animated vertex-twist / scroll turbulence (jagged ribbons churn)
        const arr = L.positions;
        const spin = animTime * L.spinSpeed;
        const bz = L.baseZ;
        const br = L.baseR;
        const ba = L.baseA;
        for (let vi = 0; vi < bz.length; vi++) {
          const z = bz[vi];
          const t = z / L.length;
          const ang = ba[vi] + L.twistAmp * t * spin + i * 0.7;
          const rr = br[vi] * (0.85 + 0.3 * Math.sin(animTime * 22 + z * 1.5 + vi * 0.13));
          arr[vi * 3] = Math.cos(ang) * rr;
          arr[vi * 3 + 1] = Math.sin(ang) * rr;
          arr[vi * 3 + 2] = z;
        }
        L.geo.attributes.position.needsUpdate = true;
      }
      // bright orange-gold emissive glow pulse at the mouth
      const gf = fireIntensity * (0.8 + 0.3 * Math.sin(animTime * 31));
      flameGlow.material.opacity = 0.85 * gf;
      flameGlow.scale.setScalar(0.8 + 0.6 * gf);
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        if (emberLife[i] > 0) {
          emberLife[i] -= step * 1.3;
          emberPos[i3] += emberVel[i3] * step;
          emberPos[i3 + 1] += emberVel[i3 + 1] * step;
          emberPos[i3 + 2] += emberVel[i3 + 2] * step;
          emberVel[i3] *= 1.015;
          emberVel[i3 + 1] += step * 0.6;
          const l = Math.max(0, emberLife[i]) * fireIntensity;
          emberCol[i3] = EMBER_BASE.r * l;
          emberCol[i3 + 1] = EMBER_BASE.g * l;
          emberCol[i3 + 2] = EMBER_BASE.b * l;
          if (emberLife[i] <= 0) { emberCol[i3] = emberCol[i3 + 1] = emberCol[i3 + 2] = 0; }
        } else if (fireIntensity > 0.15 && Math.random() < fireIntensity * 0.4) {
          emberLife[i] = 0.5 + Math.random() * 0.6;
          emberPos[i3] = (Math.random() - 0.5) * 0.6;
          emberPos[i3 + 1] = (Math.random() - 0.5) * 0.6;
          emberPos[i3 + 2] = 0.2 + Math.random() * 0.4;
          emberVel[i3] = (Math.random() - 0.5) * 2.0;
          emberVel[i3 + 1] = (Math.random() - 0.5) * 2.0;
          emberVel[i3 + 2] = 9 + Math.random() * 7;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
    } else {
      for (const L of flameLayers) {
        L.mesh.scale.set(0.0001, 0.0001, 0.0001);
        L.mat.opacity = 0;
      }
      flameGlow.material.opacity = 0;
      flameGlow.scale.setScalar(0.0001);
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        emberLife[i] = 0;
        emberPos[i3] = 0; emberPos[i3 + 1] = 0; emberPos[i3 + 2] = 0;
        emberCol[i3] = 0; emberCol[i3 + 1] = 0; emberCol[i3 + 2] = 0;
      }
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
    }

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
      id: DROGON_META.id,
      name: DROGON_META.name,
      length_m: DROGON_META.length_m,
      wingspan_m: DROGON_META.wingspan_m,
      height_m: DROGON_META.height_m,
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
  // Shadows + initial pose snap
  // ------------------------------------------------------------------
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = opts.castShadow;
      o.receiveShadow = opts.receiveShadow;
    }
  });
  for (const L of flameLayers) { L.mesh.castShadow = false; L.mesh.receiveShadow = false; }
  // V5.1 — translucent saliva filaments must not cast opaque shadow lines
  for (const st of salivaStrands) st.mesh.castShadow = false;
  flameGlow.castShadow = false;
  flameGlow.receiveShadow = false;
  embers.castShadow = false;
  embers.receiveShadow = false;

  update(0);

  return {
    group,
    update,
    setPose,
    setFireBreath,
    getStats,
    dispose,
  };
}
