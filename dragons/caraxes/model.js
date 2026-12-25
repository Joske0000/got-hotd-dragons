/**
 * ============================================================================
 *  CARAXES — "The Blood Wyrm" (House of the Dragon)  [V5 Craggy & Spiky Feature-Film Final]
 *  Self-contained Three.js ES module: dragons/caraxes/model.js
 * ============================================================================
 *
 *  CONTRACT (THREEJS_MODULE_CONTRACT.md):
 *    export function createDragon(THREE, options = {}) -> {
 *      group, update, setPose, setFireBreath, getStats, dispose
 *    }
 *    - Zero external imports, zero external texture files, zero network calls.
 *    - Multi-scale 2048x2048 procedural PBR maps (body & cranial osteoderm
 *      albedo/bump/roughness, crimson-veined wing membrane, 512x512 molten amber
 *      slit eye, buccal flesh, ember spark) via offscreen CanvasTexture with
 *      safe fallback when `document` is absent.
 *
 *  EXACT METRIC SCALE (1 Three.js unit = 1 meter):
 *    - Total length (nose -> tail tip along Z): 66.0 m
 *        skull 4.8 m | serpentine neck 22.4 m | lean torso 13.2 m | whip tail 25.6 m
 *    - Primary wingspan (tip -> tip along X, spread): 102.0 m (51.0 m / wing)
 *    - Standing height (ground y=0 -> shoulder/crest): 16.0 m
 *    - Facing +Z, tail towards -Z, hind talons resting cleanly on y = 0.00.
 *
 *  CARAXES V4 MACRO FEATURE-FILM ANATOMY (HBO House of the Dragon):
 *    - 800+ true 3D sculpted, beveled, keeled osteoderm armor scales via
 *      THREE.InstancedMesh organically conformed to skull, brow, jaw, all 12
 *      serpentine neck segments, shoulders, torso flanks, legs, and tail.
 *    - Macro close-up face: glossy wet corneal glass domes over 512x512 volcanic
 *      amber slit eyes + tear-duct caruncles, clearcoat moist gums/palate/tongue,
 *      6 dynamic glistening saliva strands stretching during roar (> 0.25 rad),
 *      battle-nicked fluted keratin V-horns, 48+ multi-angle bone-tan cheek/jaw
 *      beard-frill spikes, dynamic buccal cheek membranes (ZERO hinge gap).
 *    - 2048x2048 PBR hide/membrane maps + MeshPhysicalMaterial subsurface crimson
 *      wing sheen + widened ~20m primary wing chord + raised patagial wing tendons
 *      + mutant secondary hind-leg stabilizer wings (four-winged silhouette).
 *    - Hero Valyrian war saddle (InstancedMesh iron studs, embossed Targaryen
 *      crest pommel medallion, quilted thigh-bolsters, buckled girth straps),
 *      keratin claw-sheath collars & sculpted plantar foot pads.
 * ============================================================================
 */

const TAU = Math.PI * 2;

const CARAXES_SPEC = {
  id: 'caraxes',
  name: 'Caraxes',
  epithet: 'The Blood Wyrm',
  length_m: 66.0,
  wingspan_m: 102.0,
  height_m: 16.0,
  skull_length_m: 4.8,
  neck_length_m: 22.4,
  torso_length_m: 13.2,
  tail_length_m: 25.6,
  wingbeatHz: 0.58,
  jawMaxRad: 0.86,
  roughness: 0.55,
  metalness: 0.15,
  colors: {
    primary: 0x8c1919,      // Deep Blood Crimson & Scarlet
    secondary: 0x4a0e0e,    // Dark Oxblood & Charred Black-Red
    scarlet: 0xc93b20,      // Fiery Burnt-Scarlet osteoderm crowns
    membrane: 0x6b1414,     // Veined Dark Crimson-Red
    hornRoot: 0x3b1210,
    hornMid: 0x5c3728,
    hornBone: 0xa18663,     // Weathered bone-tan cheek/jaw spikes & tips
    eye: 0xf5a623,          // Piercing Burning Yellow-Orange
    flame: 0xff3b00,        // Intense scorching crimson-orange fire
    flameCore: 0xffe49e,
    toothRoot: 0x5d392b,
    toothTip: 0xe6dcc4,
    gum: 0x4f0d12,
    buccal: 0x5e1116,
    claw: 0x161110,
    saddle: 0x251e1a,
    saddleTrim: 0x44352c,
    iron: 0x42464d,
  },
};

/* ----------------------------------------------------------------------------
 * Deterministic PRNG (mulberry32) so textures & micro-details are reproducible
 * ------------------------------------------------------------------------- */
function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ----------------------------------------------------------------------------
 * Procedural 2048x2048 Ultra-Sharp PBR CanvasTexture Generators (V4 Macro Detail)
 * ------------------------------------------------------------------------- */
function createProceduralTextures(THREE) {
  if (typeof document === 'undefined') return null;

  const created = [];
  function makeTex(size, drawFn, { srgb = false, rx = 1, ry = 1 } = {}) {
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
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 12;
    if (srgb && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  }

  /**
   * 2048x2048 Multi-scale reptilian hide: granular dermis -> overlapping keeled
   * scales -> larger armored osteoderm clusters -> ancient battle scars & grime.
   */
  function paintScaleGrid(ctx, size, mode, cranial = false) {
    const rng = makeRng(cranial ? 0xca7a8e1 : 0xc42a7e5);
    const sf = size / 1024; // resolution scale factor (2.0 at 2048)

    // Base dermis beneath scales
    if (mode === 'albedo') {
      ctx.fillStyle = cranial ? '#2b0908' : '#320909';
    } else if (mode === 'bump') {
      ctx.fillStyle = '#181818';
    } else {
      ctx.fillStyle = 'rgb(230,230,230)';
    }
    ctx.fillRect(0, 0, size, size);

    // Layer 1: Fine granular micro-scales / pebbly interstitial skin
    const microCount = cranial ? 3400 : 2600;
    for (let i = 0; i < microCount; i++) {
      const mx = rng() * size;
      const my = rng() * size;
      const mr = (1.8 + rng() * 3.8) * sf;
      if (mode === 'albedo') {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(92,22,18,0.46)' : 'rgba(28,6,6,0.56)';
      } else if (mode === 'bump') {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(128,128,128,0.48)' : 'rgba(38,38,38,0.48)';
      } else {
        ctx.fillStyle = 'rgba(205,205,205,0.45)';
      }
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, TAU);
      ctx.fill();
    }

    // Layer 2: Primary interlocking keeled osteoderm scales (ultra-sharp at 2048!)
    const rows = cranial ? 30 : 36;
    const cols = cranial ? 32 : 40;
    const rowH = size / rows;
    const colW = size / cols;

    for (let r = -1; r <= rows + 1; r++) {
      const offX = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols + 1; c++) {
        const jx = (rng() - 0.5) * colW * (cranial ? 0.24 : 0.17);
        const jy = (rng() - 0.5) * rowH * (cranial ? 0.22 : 0.15);
        const cx = c * colW + offX + jx;
        const cy = r * rowH + jy;
        const isLargeOsteo = rng() > 0.80;
        const scaleBoost = isLargeOsteo ? 1.18 : 1.0;
        const rw = colW * (0.55 + rng() * 0.12) * scaleBoost;
        const rh = rowH * (0.68 + rng() * 0.12) * scaleBoost;
        const v = rng();

        // Angular polygonal-diamond armored scale silhouette
        ctx.beginPath();
        ctx.moveTo(cx, cy - rh);
        ctx.quadraticCurveTo(cx + rw * 0.96, cy - rh * 0.22, cx + rw * 0.78, cy + rh * 0.48);
        ctx.lineTo(cx + rw * 0.14, cy + rh * 0.96);
        ctx.lineTo(cx - rw * 0.14, cy + rh * 0.96);
        ctx.lineTo(cx - rw * 0.78, cy + rh * 0.48);
        ctx.quadraticCurveTo(cx - rw * 0.96, cy - rh * 0.22, cx, cy - rh);
        ctx.closePath();

        if (mode === 'albedo') {
          const g = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh);
          if (v > (cranial ? 0.62 : 0.72) || isLargeOsteo) {
            // Fiery burnt-scarlet / volcanic terracotta osteoderm highlight (HBO ref!)
            g.addColorStop(0.0, cranial ? '#e35d32' : '#d64526');
            g.addColorStop(0.42, cranial ? '#a4281b' : '#9c1f1a');
            g.addColorStop(0.82, '#541110');
            g.addColorStop(1.0, '#2a0707');
          } else if (v < 0.22) {
            // Charred dark oxblood / smoked crimson scale
            g.addColorStop(0.0, '#6a1917');
            g.addColorStop(0.50, '#420d0d');
            g.addColorStop(1.0, '#1c0405');
          } else {
            // Signature Caraxes deep blood-crimson scale
            g.addColorStop(0.0, cranial ? '#b33022' : '#af261e');
            g.addColorStop(0.52, '#7b1615');
            g.addColorStop(1.0, '#2f0708');
          }
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = 'rgba(14,2,3,0.94)';
          ctx.lineWidth = (cranial ? 2.9 : 2.5) * sf;
          ctx.stroke();

          // Fine concentric keratin growth striation inside macro scales
          if (isLargeOsteo || v > 0.60) {
            ctx.beginPath();
            ctx.moveTo(cx - rw * 0.56, cy - rh * 0.34);
            ctx.quadraticCurveTo(cx, cy - rh * 0.90, cx + rw * 0.56, cy - rh * 0.34);
            ctx.strokeStyle = cranial ? 'rgba(222,138,100,0.30)' : 'rgba(214,96,64,0.24)';
            ctx.lineWidth = 1.3 * sf;
            ctx.stroke();
          }

          // Sharp central osteoderm keel highlight
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh * 0.76);
          ctx.lineTo(cx, cy + rh * 0.68);
          ctx.strokeStyle = (v > 0.65 || isLargeOsteo)
            ? 'rgba(248,122,72,0.46)'
            : 'rgba(194,60,44,0.28)';
          ctx.lineWidth = (isLargeOsteo ? 2.1 : 1.5) * sf;
          ctx.stroke();
        } else if (mode === 'bump') {
          const g = ctx.createRadialGradient(cx, cy - rh * 0.18, rw * 0.06, cx, cy, Math.max(rw, rh));
          g.addColorStop(0.0, isLargeOsteo ? '#ffffff' : '#f0f0f0');
          g.addColorStop(0.55, '#a4a4a4');
          g.addColorStop(0.90, '#282828');
          g.addColorStop(1.0, '#0a0a0a');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = '#050505';
          ctx.lineWidth = 3.0 * sf;
          ctx.stroke();

          // Pronounced raised keel ridge + micro-creases
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh * 0.78);
          ctx.lineTo(cx, cy + rh * 0.68);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = (isLargeOsteo ? 2.4 : 1.8) * sf;
          ctx.stroke();
        } else {
          // Roughness: glossy worn scale crowns (0.28-0.38) vs matte crevices (0.88)
          const g = ctx.createRadialGradient(cx, cy - rh * 0.18, rw * 0.08, cx, cy, Math.max(rw, rh));
          g.addColorStop(0.0, isLargeOsteo ? 'rgb(74,74,74)' : 'rgb(88,88,88)');
          g.addColorStop(0.62, 'rgb(162,162,162)');
          g.addColorStop(1.0, 'rgb(232,232,232)');
          ctx.fillStyle = g;
          ctx.fill();
        }
      }
    }

    // Layer 3: Organic fiery dorsal mottling, soot weathering & battle scars
    if (mode === 'albedo') {
      for (let i = 0; i < 90; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const rad = (24 + rng() * 88) * sf;
        const g = ctx.createRadialGradient(x, y, 2 * sf, x, y, rad);
        const roll = rng();
        if (roll > 0.55) g.addColorStop(0, 'rgba(218,64,34,0.18)');
        else if (roll > 0.25) g.addColorStop(0, 'rgba(18,3,4,0.28)');
        else g.addColorStop(0, 'rgba(128,88,68,0.12)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, TAU);
        ctx.fill();
      }
    }

    // Subtle weathered battle scars (incised in both albedo and bump)
    const scarCount = cranial ? 12 : 16;
    for (let s = 0; s < scarCount; s++) {
      const sx = rng() * size;
      const sy = rng() * size;
      const ang = (rng() - 0.5) * 1.4;
      const len = (40 + rng() * 115) * sf;
      const ex = sx + Math.cos(ang) * len;
      const ey = sy + Math.sin(ang) * len;
      const mx = (sx + ex) * 0.5 + (rng() - 0.5) * 24 * sf;
      const my = (sy + ey) * 0.5 + (rng() - 0.5) * 24 * sf;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      if (mode === 'albedo') {
        ctx.strokeStyle = 'rgba(20,3,4,0.65)';
        ctx.lineWidth = 3.0 * sf;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(184,96,74,0.26)';
        ctx.lineWidth = 1.2 * sf;
        ctx.stroke();
      } else if (mode === 'bump') {
        ctx.strokeStyle = 'rgba(10,10,10,0.78)';
        ctx.lineWidth = 3.4 * sf;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(218,218,218,0.52)';
        ctx.lineWidth = 3.0 * sf;
        ctx.stroke();
      }
    }

    // Ultra-fine macro micro-grain noise
    const grainAlpha = mode === 'bump' ? 0.09 : 0.045;
    const gDot = 1.5 * sf;
    for (let i = 0; i < 13000; i++) {
      ctx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${grainAlpha})` : `rgba(0,0,0,${grainAlpha})`;
      ctx.fillRect(rng() * size, rng() * size, gDot, gDot);
    }
  }

  function paintMembrane(ctx, size, isBump) {
    const rng = makeRng(0x6b1414);
    const sf = size / 1024;
    if (isBump) {
      ctx.fillStyle = '#787878';
      ctx.fillRect(0, 0, size, size);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0.0, '#440b0b');
      grad.addColorStop(0.38, '#8c1e1b');
      grad.addColorStop(0.78, '#721515');
      grad.addColorStop(1.0, '#300707');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // Leathery cellular grain + warm crimson backlit mottling
    for (let i = 0; i < 2800; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = (1.8 + rng() * 14) * sf;
      ctx.fillStyle = isBump
        ? (rng() > 0.5 ? 'rgba(225,225,225,0.09)' : 'rgba(25,25,25,0.10)')
        : (rng() > 0.48 ? 'rgba(198,48,32,0.13)' : 'rgba(24,4,5,0.17)');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }

    // Stretched collagen tension striations running across span
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * size;
      ctx.strokeStyle = isBump ? 'rgba(214,214,214,0.16)' : 'rgba(34,6,6,0.22)';
      ctx.lineWidth = (0.7 + rng() * 2.2) * sf;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.33, y + (rng() - 0.5) * 20 * sf, size * 0.66, y + (rng() - 0.5) * 20 * sf, size, y);
      ctx.stroke();
    }

    // Multi-tier branching arterial blood vessels (ultra-crisp 2K capillary web!)
    function branch(x, y, ang, len, w, depth) {
      if (depth <= 0 || len < 4 * sf) return;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = isBump
        ? `rgba(244,244,244,${0.26 + depth * 0.08})`
        : (depth > 3 ? 'rgba(222,50,34,0.80)' : 'rgba(240,82,52,0.48)');
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.stroke();
      branch(nx, ny, ang + (rng() - 0.5) * 0.82, len * 0.73, w * 0.68, depth - 1);
      branch(nx, ny, ang + (rng() - 0.5) * 1.42, len * 0.56, w * 0.56, depth - 1);
    }
    for (let i = 0; i < 18; i++) {
      branch(rng() * size, rng() * size * 0.24, Math.PI * 0.5 + (rng() - 0.5) * 0.78, (72 + rng() * 68) * sf, 5.2 * sf, 5);
    }

    // Toughened darkened leathery margins near wing bones + trailing edge soot
    if (!isBump) {
      const edgeX = ctx.createLinearGradient(0, 0, size, 0);
      edgeX.addColorStop(0.0, 'rgba(16,3,3,0.68)');
      edgeX.addColorStop(0.11, 'rgba(16,3,3,0)');
      edgeX.addColorStop(0.89, 'rgba(16,3,3,0)');
      edgeX.addColorStop(1.0, 'rgba(16,3,3,0.68)');
      ctx.fillStyle = edgeX;
      ctx.fillRect(0, 0, size, size);

      const edgeY = ctx.createLinearGradient(0, size * 0.84, 0, size);
      edgeY.addColorStop(0.0, 'rgba(14,2,2,0)');
      edgeY.addColorStop(1.0, 'rgba(14,2,2,0.52)');
      ctx.fillStyle = edgeY;
      ctx.fillRect(0, size * 0.84, size, size * 0.16);
    }
  }

  function paintBuccalFlesh(ctx, size) {
    const rng = makeRng(0x5e1116);
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0.0, '#3a080c');
    g.addColorStop(0.5, '#6c141c');
    g.addColorStop(1.0, '#34070a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Elastic striated jaw-muscle fibers stretching top-to-bottom
    for (let i = 0; i < 140; i++) {
      const x = rng() * size;
      ctx.strokeStyle = rng() > 0.45 ? 'rgba(148,36,42,0.34)' : 'rgba(26,4,6,0.42)';
      ctx.lineWidth = 1.5 + rng() * 4.0;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rng() - 0.5) * 26, size * 0.35, x + (rng() - 0.5) * 26, size * 0.65, x, size);
      ctx.stroke();
    }
  }

  function paintEye(ctx, size) {
    ctx.fillStyle = '#140402';
    ctx.fillRect(0, 0, size, size);
    // Painted at u = 0.25 (+Z pole of SphereGeometry); eye meshes rotate outward per side
    const cx = size * 0.25;
    const cy = size * 0.5;
    const rad = size * 0.175;

    // Dark fiery sclera shadow halo
    const halo = ctx.createRadialGradient(cx, cy, rad * 0.75, cx, cy, rad * 1.28);
    halo.addColorStop(0.0, '#300b02');
    halo.addColorStop(1.0, '#0d0201');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 1.28, 0, TAU);
    ctx.fill();

    // Molten fiery amber-gold iris
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0.0, '#fff7c4');
    g.addColorStop(0.24, '#f8b92e');
    g.addColorStop(0.58, '#e07a14');
    g.addColorStop(0.86, '#962f06');
    g.addColorStop(1.0, '#1e0502');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, TAU);
    ctx.fill();

    // Fine radial volcanic iris fibers & golden flecks
    const rng = makeRng(0xee5511);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU + (rng() - 0.5) * 0.04;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,235,140,0.42)' : 'rgba(72,14,0,0.36)';
      ctx.lineWidth = 1.0 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rad * 0.18, cy + Math.sin(a) * rad * 0.18);
      ctx.lineTo(cx + Math.cos(a) * rad * (0.85 + rng() * 0.12), cy + Math.sin(a) * rad * (0.85 + rng() * 0.12));
      ctx.stroke();
    }

    // Razor vertical reptilian slit pupil with subtle bright rim
    ctx.fillStyle = '#040202';
    ctx.beginPath();
    ctx.moveTo(cx, cy - rad * 0.86);
    ctx.quadraticCurveTo(cx + rad * 0.16, cy, cx, cy + rad * 0.86);
    ctx.quadraticCurveTo(cx - rad * 0.16, cy, cx, cy - rad * 0.86);
    ctx.closePath();
    ctx.fill();

    // Subtle corneal catchlight
    ctx.fillStyle = 'rgba(255,250,230,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - rad * 0.24, cy - rad * 0.26, rad * 0.09, rad * 0.06, -0.4, 0, TAU);
    ctx.fill();
  }

  function paintSpark(ctx, size) {
    const c = size * 0.5;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0.0, 'rgba(255,250,220,1)');
    g.addColorStop(0.28, 'rgba(255,130,30,0.92)');
    g.addColorStop(0.62, 'rgba(255,59,0,0.52)');
    g.addColorStop(1.0, 'rgba(180,20,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const out = {
    scaleAlbedo: makeTex(2048, (ctx, s) => paintScaleGrid(ctx, s, 'albedo', false), { srgb: true, rx: 3, ry: 3 }),
    scaleBump: makeTex(2048, (ctx, s) => paintScaleGrid(ctx, s, 'bump', false), { rx: 3, ry: 3 }),
    scaleRough: makeTex(2048, (ctx, s) => paintScaleGrid(ctx, s, 'rough', false), { rx: 3, ry: 3 }),
    headAlbedo: makeTex(2048, (ctx, s) => paintScaleGrid(ctx, s, 'albedo', true), { srgb: true, rx: 2, ry: 2 }),
    headBump: makeTex(2048, (ctx, s) => paintScaleGrid(ctx, s, 'bump', true), { rx: 2, ry: 2 }),
    headRough: makeTex(2048, (ctx, s) => paintScaleGrid(ctx, s, 'rough', true), { rx: 2, ry: 2 }),
    membraneAlbedo: makeTex(2048, (ctx, s) => paintMembrane(ctx, s, false), { srgb: true }),
    membraneBump: makeTex(2048, (ctx, s) => paintMembrane(ctx, s, true)),
    buccalMap: makeTex(512, paintBuccalFlesh, { srgb: true }),
    eyeMap: makeTex(512, paintEye, { srgb: true }),
    sparkMap: makeTex(64, paintSpark, { srgb: true }),
    __all: created,
  };
  return out;
}

/* ----------------------------------------------------------------------------
 * Main Factory: createDragon(THREE, options)
 * ------------------------------------------------------------------------- */
export function createDragon(THREE, options = {}) {
  const opts = {
    debugBounds: options.debugBounds === true,
    castShadow: options.castShadow !== false,
    receiveShadow: options.receiveShadow !== false,
    initialPose: typeof options.initialPose === 'string' ? options.initialPose : 'idle',
    withSaddle: options.withSaddle !== false,
  };

  const C = CARAXES_SPEC.colors;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  const G = (geo) => { geometries.add(geo); return geo; };
  const M = (mat) => { materials.add(mat); return mat; };
  const T = (tex) => { if (tex) textures.add(tex); return tex; };

  const tex = createProceduralTextures(THREE);
  if (tex) tex.__all.forEach(T);

  /* ------------------------------------------------------------------ *
   * PBR Materials
   * ------------------------------------------------------------------ */
  const matScale = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : C.primary,
    map: tex ? tex.scaleAlbedo : null,
    bumpMap: tex ? tex.scaleBump : null,
    bumpScale: 0.23,
    roughnessMap: tex ? tex.scaleRough : null,
    roughness: tex ? 1.0 : CARAXES_SPEC.roughness,
    metalness: 0.16,
    emissive: 0x1a0302,
    emissiveIntensity: 0.10,
  }));

  const matHeadScale = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : C.primary,
    map: tex ? tex.headAlbedo : null,
    bumpMap: tex ? tex.headBump : null,
    bumpScale: 0.22,
    roughnessMap: tex ? tex.headRough : null,
    roughness: tex ? 1.0 : 0.52,
    metalness: 0.14,
    emissive: 0x1c0403,
    emissiveIntensity: 0.10,
  }));

  const matOxblood = M(new THREE.MeshStandardMaterial({
    color: tex ? 0x9c5654 : C.secondary,
    map: tex ? tex.scaleAlbedo : null,
    bumpMap: tex ? tex.scaleBump : null,
    bumpScale: 0.19,
    roughnessMap: tex ? tex.scaleRough : null,
    roughness: tex ? 1.0 : 0.72,
    metalness: 0.08,
    emissive: 0x120202,
    emissiveIntensity: 0.08,
  }));

  const matScarletPlate = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xd87a62 : C.scarlet,
    map: tex ? tex.headAlbedo : null,
    bumpMap: tex ? tex.headBump : null,
    bumpScale: 0.12,
    roughnessMap: tex ? tex.headRough : null,
    roughness: tex ? 0.95 : 0.56,
    metalness: 0.14,
    emissive: 0x1e0402,
    emissiveIntensity: 0.08,
  }));

  const matMembrane = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0xffffff : C.membrane,
    map: tex ? tex.membraneAlbedo : null,
    bumpMap: tex ? tex.membraneBump : null,
    bumpScale: 0.08,
    roughness: 0.64,
    metalness: 0.04,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xff381c),
    sheenRoughness: 0.55,
    clearcoat: 0.10,
    clearcoatRoughness: 0.45,
    side: THREE.DoubleSide,
    emissive: 0x450a07,
    emissiveIntensity: 0.36,
  }));

  const matOsteoInstanced = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex ? tex.headAlbedo : null,
    bumpMap: tex ? tex.headBump : null,
    bumpScale: 0.20,
    roughnessMap: tex ? tex.headRough : null,
    roughness: tex ? 0.92 : 0.48,
    metalness: 0.15,
    emissive: 0x1c0402,
    emissiveIntensity: 0.08,
  }));

  const matThorn = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: tex ? tex.headBump : null,
    bumpScale: 0.08,
    roughness: 0.42,
    metalness: 0.14,
    emissive: 0x200503,
    emissiveIntensity: 0.12,
  }));

  const matCrestWeb = M(new THREE.MeshStandardMaterial({
    color: 0x621210,
    roughness: 0.64,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: 0x360705,
    emissiveIntensity: 0.40,
  }));

  const matHorn = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: tex ? tex.headBump : null,
    bumpScale: 0.05,
    roughness: 0.46,
    metalness: 0.12,
  }));

  const matTooth = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.06,
  }));

  const matClaw = M(new THREE.MeshStandardMaterial({
    color: C.claw,
    roughness: 0.26,
    metalness: 0.34,
  }));

  const matEye = M(new THREE.MeshStandardMaterial({
    color: 0x260800,
    emissive: 0xffffff,
    emissiveMap: tex ? tex.eyeMap : null,
    emissiveIntensity: 2.2,
    roughness: 0.14,
    metalness: 0.0,
  }));

  // Glossy wet corneal glass dome over volcanic amber slit eyes (lifelike specular catchlights!)
  const matCornea = M(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    depthWrite: false,
  }));

  // Moist glossy oral mucosa, gums, palate, buccal muscle & forked tongue (MeshPhysicalMaterial clearcoat!)
  const matMouth = M(new THREE.MeshPhysicalMaterial({
    color: 0x3b090e,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.65,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
  }));

  const matGum = M(new THREE.MeshPhysicalMaterial({
    color: C.gum,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
  }));

  const matBuccal = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0xffffff : C.buccal,
    map: tex ? tex.buccalMap : null,
    roughness: 0.40,
    metalness: 0.03,
    clearcoat: 0.65,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
    emissive: 0x1c0305,
    emissiveIntensity: 0.20,
  }));

  const matSaliva = M(new THREE.MeshPhysicalMaterial({
    color: 0xffece8,
    transparent: true,
    opacity: 0.0,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    depthWrite: false,
    emissive: 0x4f1208,
    emissiveIntensity: 0.28,
  }));

  const matCrestGold = M(new THREE.MeshStandardMaterial({
    color: 0x8f2018,
    roughness: 0.36,
    metalness: 0.58,
  }));

  const matThroatCore = M(new THREE.MeshStandardMaterial({
    color: 0x1d0403,
    emissive: C.flame,
    emissiveIntensity: 0.0,
    roughness: 0.75,
    metalness: 0.0,
    side: THREE.BackSide,
  }));

  const matSaddle = M(new THREE.MeshStandardMaterial({
    color: C.saddle,
    bumpMap: tex ? tex.membraneBump : null,
    bumpScale: 0.05,
    roughness: 0.82,
    metalness: 0.08,
  }));

  const matSaddleTrim = M(new THREE.MeshStandardMaterial({
    color: C.saddleTrim,
    roughness: 0.72,
    metalness: 0.14,
  }));

  const matIron = M(new THREE.MeshStandardMaterial({
    color: C.iron,
    roughness: 0.38,
    metalness: 0.76,
  }));

  /* ------------------------------------------------------------------ *
   * Procedural Sculpting Geometry Helpers
   * ------------------------------------------------------------------ */
  function dAng(a, target) {
    return Math.atan2(Math.sin(a - target), Math.cos(a - target));
  }

  /**
   * Sculpted non-elliptical anatomical cross-section loft along Z.
   * ring: { z, cx, cy, rx, ry, ridge, keel, rib, scap, flatTop, brow,
   *         mouthArch, mouthTrough, sq }
   */
  function sculptedLoft(rings, radialSegs = 32, capStart = true, capEnd = true) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const n = rings.length;

    for (let i = 0; i < n; i++) {
      const r = rings[i];
      const k = r.sq || 1.0;
      for (let j = 0; j <= radialSegs; j++) {
        const t = j / radialSegs;
        const a = t * TAU;
        const cs = Math.cos(a);
        const sn = Math.sin(a);
        let x = Math.sign(cs) * Math.pow(Math.abs(cs), k) * r.rx;
        let y = Math.sign(sn) * Math.pow(Math.abs(sn), k) * r.ry;

        if (r.flatTop && sn > 0) {
          y *= 1 - r.flatTop * Math.pow(sn, 2.1);
        }
        if (r.ridge) {
          const dTop = dAng(a, Math.PI * 0.5);
          y += r.ridge * Math.exp(-(dTop * dTop) / 0.19);
          const dPinch = Math.abs(Math.abs(dTop) - 0.54);
          x *= 1 - 0.13 * Math.exp(-(dPinch * dPinch) / 0.11);
        }
        if (r.keel) {
          const dBot = dAng(a, -Math.PI * 0.5);
          y -= r.keel * Math.exp(-(dBot * dBot) / 0.18);
        }
        if (r.rib) {
          const dL = dAng(a, Math.PI);
          const dR = dAng(a, 0);
          const g = Math.exp(-(dL * dL) / 0.28) + Math.exp(-(dR * dR) / 0.28);
          x *= 1 + r.rib * g * 0.42;
        }
        if (r.scap) {
          const d1 = dAng(a, Math.PI * 0.74);
          const d2 = dAng(a, Math.PI * 0.26);
          const g = Math.exp(-(d1 * d1) / 0.16) + Math.exp(-(d2 * d2) / 0.16);
          x *= 1 + r.scap * g * 0.45;
          y *= 1 + r.scap * g * 0.35;
        }
        if (r.brow) {
          // Overhanging supraorbital brow shelves at upper-left/right angles
          const d1 = dAng(a, Math.PI * 0.78);
          const d2 = dAng(a, Math.PI * 0.22);
          const g = Math.exp(-(d1 * d1) / 0.10) + Math.exp(-(d2 * d2) / 0.10);
          x *= 1 + r.brow * g * 0.36;
          y += r.brow * g * 0.24;
        }
        if (r.eyeRecess) {
          // Sculpted concave orbital socket beneath the overhanging brow shelf
          const dL = dAng(a, Math.PI - 0.32);
          const dR = dAng(a, 0.32);
          const g = Math.exp(-(dL * dL) / 0.085) + Math.exp(-(dR * dR) / 0.085);
          x *= 1 - r.eyeRecess * g * 0.24;
        }
        if (r.mouthArch) {
          // Vaulted upper oral palate cavity on ventral side of snout
          const dBot = dAng(a, -Math.PI * 0.5);
          y += r.mouthArch * Math.exp(-(dBot * dBot) / 0.26);
        }
        if (r.mouthTrough) {
          // Concave floor-of-mouth trough on dorsal side of mandible
          const dTop = dAng(a, Math.PI * 0.5);
          y -= r.mouthTrough * Math.exp(-(dTop * dTop) / 0.26);
        }

        positions.push((r.cx || 0) + x, (r.cy || 0) + y, r.z);
        uvs.push(t * 3, (i / Math.max(1, n - 1)) * 3);
      }
    }

    const stride = radialSegs + 1;
    const forward = (rings[n - 1].z - rings[0].z) >= 0;
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = a + stride;
        if (forward) indices.push(a, a + 1, b, a + 1, b + 1, b);
        else indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    if (capStart) {
      const r0 = rings[0];
      const ci = positions.length / 3;
      positions.push(r0.cx || 0, r0.cy || 0, r0.z);
      uvs.push(0.5, 0);
      for (let j = 0; j < radialSegs; j++) {
        if (forward) indices.push(ci, j + 1, j);
        else indices.push(ci, j, j + 1);
      }
    }
    if (capEnd) {
      const rN = rings[n - 1];
      const base = (n - 1) * stride;
      const ci = positions.length / 3;
      positions.push(rN.cx || 0, rN.cy || 0, rN.z);
      uvs.push(0.5, 1);
      for (let j = 0; j < radialSegs; j++) {
        if (forward) indices.push(ci, base + j, base + j + 1);
        else indices.push(ci, base + j + 1, base + j);
      }
    }

    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Curved sculpted tube along CatmullRomCurve3 with variable radius,
   * optional cross-section fluting (horns/claws) & vertex colors.
   */
  function tubeAlongCurve(
    points,
    radiusFn,
    tubSegs = 16,
    radSegs = 10,
    colorFn = null,
    capStart = true,
    capEnd = true,
    fluteAmp = 0.0,
    fluteFreq = 5,
  ) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone()), false, 'catmullrom', 0.5);
    const frames = curve.computeFrenetFrames(tubSegs, false);
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const col = new THREE.Color();

    for (let i = 0; i <= tubSegs; i++) {
      const t = i / tubSegs;
      const P = curve.getPoint(t);
      const baseR = Math.max(0.002, radiusFn(t));
      const N = frames.normals[i];
      const B = frames.binormals[i];
      if (colorFn) colorFn(t, col);
      for (let j = 0; j <= radSegs; j++) {
        const ang = (j / radSegs) * TAU;
        const flute = fluteAmp > 0 ? (1 + fluteAmp * Math.cos(ang * fluteFreq + t * 2.4) * (1 - 0.5 * t)) : 1.0;
        const r = baseR * flute;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        positions.push(
          P.x + (N.x * ca + B.x * sa) * r,
          P.y + (N.y * ca + B.y * sa) * r,
          P.z + (N.z * ca + B.z * sa) * r,
        );
        uvs.push(t * 2, j / radSegs);
        if (colorFn) colors.push(col.r, col.g, col.b);
      }
    }

    const stride = radSegs + 1;
    for (let i = 0; i < tubSegs; i++) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * stride + j;
        const b = a + stride;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    if (capStart) {
      const P0 = curve.getPoint(0);
      const ci = positions.length / 3;
      positions.push(P0.x, P0.y, P0.z);
      uvs.push(0, 0);
      if (colorFn) { colorFn(0, col); colors.push(col.r, col.g, col.b); }
      for (let j = 0; j < radSegs; j++) indices.push(ci, j + 1, j);
    }
    if (capEnd) {
      const P1 = curve.getPoint(1);
      const base = tubSegs * stride;
      const ci = positions.length / 3;
      positions.push(P1.x, P1.y, P1.z);
      uvs.push(1, 0);
      if (colorFn) { colorFn(1, col); colors.push(col.r, col.g, col.b); }
      for (let j = 0; j < radSegs; j++) indices.push(ci, base + j, base + j + 1);
    }

    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /** Curved overlapping chevron ventral scute plate (outward normal faces -Y unless faceUp=true). */
  function scuteGeometry(w, h, len, su = 7, sv = 3, faceUp = false) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= sv; iv++) {
      const v = iv / sv;
      for (let iu = 0; iu <= su; iu++) {
        const u = iu / su;
        const across = 2 * u - 1;
        const dome = h * Math.cos(across * 1.18) * (1 - 0.3 * v);
        const chev = h * 0.72 * (1 - Math.abs(across)) * v;
        positions.push(across * w * 0.5 * (1 - 0.16 * v), -dome, v * len - chev);
        uvs.push(u, v);
      }
    }
    for (let iv = 0; iv < sv; iv++) {
      for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu;
        const b = a + su + 1;
        if (faceUp) indices.push(a, b, a + 1, b, b + 1, a + 1);
        else indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /** Beveled polygonal osteoderm armor tile (for HBO forehead/snout/shoulder armor). */
  function osteodermTile(w, h, len, keel = 0.30) {
    return sculptedLoft([
      { z: -len * 0.50, cx: 0, cy: 0, rx: w * 0.36, ry: h * 0.28, ridge: h * keel * 0.35, sq: 0.80 },
      { z: -len * 0.14, cx: 0, cy: h * 0.14, rx: w * 0.52, ry: h * 0.48, ridge: h * keel, sq: 0.78 },
      { z: len * 0.20,  cx: 0, cy: h * 0.10, rx: w * 0.46, ry: h * 0.42, ridge: h * keel * 0.80, sq: 0.80 },
      { z: len * 0.50,  cx: 0, cy: 0, rx: w * 0.24, ry: h * 0.22, ridge: h * keel * 0.20, sq: 0.86 },
    ], 12, true, true);
  }

  /** Swept-back curved dorsal crest blade (with subtle beveled spine ridge). */
  function crestBlade(height, baseHalfW, sweepBack, mat, segs = 7) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = height * t;
      const z = -sweepBack * t * t;
      const hw = baseHalfW * Math.pow(1 - t, 1.12);
      const thick = 0.055 * (1 - t * 0.85);
      // 5-vertex diamond blade cross-section per row for clean shading on both sides
      const pts = [
        [0, y, z + hw * 0.55],
        [thick, y, z],
        [0, y, z - hw * 1.15],
        [-thick, y, z],
        [0, y, z + hw * 0.55],
      ];
      for (let j = 0; j < 5; j++) {
        positions.push(pts[j][0], pts[j][1], pts[j][2]);
        uvs.push(j / 4, t);
      }
    }
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < 4; j++) {
        const a = i * 5 + j;
        const b = a + 5;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  /** Scalloped translucent crimson membrane web bridging consecutive dorsal crest blades. */
  function crestWeb(yBaseA, yTipA, zA, yBaseB, yTipB, zB, mat) {
    const segs = 6;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const z = zA + (zB - zA) * u;
      const yb = yBaseA + (yBaseB - yBaseA) * u;
      const yt = yTipA + (yTipB - yTipA) * u - 0.16 * Math.sin(u * Math.PI);
      positions.push(0, yb, z);
      uvs.push(u, 0);
      positions.push(0, yt, z - 0.18 * (1 - 0.3 * Math.sin(u * Math.PI)));
      uvs.push(u, 1);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  function profileAt(rings, z) {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      if ((z >= a.z && z <= b.z) || (z <= a.z && z >= b.z)) {
        const t = (z - a.z) / (b.z - a.z || 1);
        return {
          rx: a.rx + (b.rx - a.rx) * t,
          ry: a.ry + (b.ry - a.ry) * t,
          cy: (a.cy || 0) + ((b.cy || 0) - (a.cy || 0)) * t,
          ridge: (a.ridge || 0) + ((b.ridge || 0) - (a.ridge || 0)) * t,
        };
      }
    }
    const last = rings[rings.length - 1];
    return { rx: last.rx, ry: last.ry, cy: last.cy || 0, ridge: last.ridge || 0 };
  }

  // Color gradients: dark crimson root -> weathered charred mid -> bone-tan tips
  const _cRoot = new THREE.Color(C.hornRoot);
  const _cMid = new THREE.Color(C.hornMid);
  const _cBone = new THREE.Color(C.hornBone);
  const _cScar = new THREE.Color(C.scarlet);
  const _cToothRoot = new THREE.Color(C.toothRoot);
  const _cToothTip = new THREE.Color(C.toothTip);

  function hornColorFn(t, col) {
    if (t < 0.45) {
      col.copy(_cRoot).lerp(_cMid, THREE.MathUtils.smoothstep(t, 0.08, 0.45));
    } else {
      col.copy(_cMid).lerp(_cBone, THREE.MathUtils.smoothstep(t, 0.45, 0.88));
    }
  }
  const _cBrowRoot = new THREE.Color(0x521512);
  function browHornColorFn(t, col) {
    if (t < 0.36) {
      col.copy(_cBrowRoot).lerp(_cMid, THREE.MathUtils.smoothstep(t, 0.04, 0.36));
    } else {
      col.copy(_cMid).lerp(_cBone, THREE.MathUtils.smoothstep(t, 0.36, 0.86));
    }
  }
  function toothColorFn(t, col) {
    col.copy(_cToothRoot).lerp(_cToothTip, THREE.MathUtils.smoothstep(t, 0.04, 0.42));
  }
  // Organic irregular bony growth rings + optional asymmetric battle-nicks (ancient Blood Wyrm keratin!)
  function gnarledHornRadius(base, freqA = 44, freqB = 96, nickT = -1, nickDepth = 0.0) {
    return (t) => {
      const taper = Math.pow(1 - t, 0.78);
      const flareBase = 1 + 0.24 * Math.exp(-t * 9.0);
      const annuli = 1 + 0.058 * Math.sin(t * freqA) + 0.036 * Math.sin(t * freqB + 1.4) + 0.018 * Math.sin(t * 168 + 0.7);
      const nick = nickT > 0 ? (1 - nickDepth * Math.exp(-((t - nickT) * (t - nickT)) / 0.00085)) : 1.0;
      return base * taper * flareBase * annuli * nick + 0.007;
    };
  }
  function ridgedRadius(base, rings = 20) {
    return (t) => base * Math.pow(1 - t, 0.84) * (1 + 0.065 * Math.sin(t * rings)) + 0.006;
  }

  /* ------------------------------------------------------------------ *
   * V4 TRUE 3D SCULPTED OSTEODERM ARMOR SCALE INSTANCING ENGINE
   *   Single shared beveled keeled 3D osteoderm BufferGeometry (64 tris)
   *   + exact loft-surface evaluator so every scale hugs & aligns cleanly
   *   with local surface normal & flow tangent (60 FPS via InstancedMesh!)
   * ------------------------------------------------------------------ */
  const osteoRng = makeRng(0xca7a4e4);
  const osteoUnitGeo = sculptedLoft([
    { z: -0.52, cx: 0, cy: 0.02, rx: 0.22, ry: 0.14, ridge: 0.08, sq: 0.80 },
    { z: -0.14, cx: 0, cy: 0.14, rx: 0.50, ry: 0.28, ridge: 0.28, sq: 0.74 },
    { z:  0.22, cx: 0, cy: 0.10, rx: 0.44, ry: 0.24, ridge: 0.22, sq: 0.76 },
    { z:  0.52, cx: 0, cy: 0.01, rx: 0.18, ry: 0.10, ridge: 0.06, sq: 0.86 },
  ], 8, true, true);

  function evalRingPoint(r, a, out) {
    const k = r.sq || 1.0;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    let x = Math.sign(cs) * Math.pow(Math.abs(cs), k) * r.rx;
    let y = Math.sign(sn) * Math.pow(Math.abs(sn), k) * r.ry;
    if (r.flatTop && sn > 0) y *= 1 - r.flatTop * Math.pow(sn, 2.1);
    if (r.ridge) {
      const dTop = dAng(a, Math.PI * 0.5);
      y += r.ridge * Math.exp(-(dTop * dTop) / 0.19);
      const dPinch = Math.abs(Math.abs(dTop) - 0.54);
      x *= 1 - 0.13 * Math.exp(-(dPinch * dPinch) / 0.11);
    }
    if (r.keel) {
      const dBot = dAng(a, -Math.PI * 0.5);
      y -= r.keel * Math.exp(-(dBot * dBot) / 0.18);
    }
    if (r.rib) {
      const dL = dAng(a, Math.PI);
      const dR = dAng(a, 0);
      const g = Math.exp(-(dL * dL) / 0.28) + Math.exp(-(dR * dR) / 0.28);
      x *= 1 + r.rib * g * 0.42;
    }
    if (r.scap) {
      const d1 = dAng(a, Math.PI * 0.74);
      const d2 = dAng(a, Math.PI * 0.26);
      const g = Math.exp(-(d1 * d1) / 0.16) + Math.exp(-(d2 * d2) / 0.16);
      x *= 1 + r.scap * g * 0.45;
      y *= 1 + r.scap * g * 0.35;
    }
    if (r.brow) {
      const d1 = dAng(a, Math.PI * 0.78);
      const d2 = dAng(a, Math.PI * 0.22);
      const g = Math.exp(-(d1 * d1) / 0.10) + Math.exp(-(d2 * d2) / 0.10);
      x *= 1 + r.brow * g * 0.36;
      y += r.brow * g * 0.24;
    }
    if (r.eyeRecess) {
      const dL = dAng(a, Math.PI - 0.32);
      const dR = dAng(a, 0.32);
      const g = Math.exp(-(dL * dL) / 0.085) + Math.exp(-(dR * dR) / 0.085);
      x *= 1 - r.eyeRecess * g * 0.24;
    }
    if (r.mouthArch) {
      const dBot = dAng(a, -Math.PI * 0.5);
      y += r.mouthArch * Math.exp(-(dBot * dBot) / 0.26);
    }
    if (r.mouthTrough) {
      const dTop = dAng(a, Math.PI * 0.5);
      y -= r.mouthTrough * Math.exp(-(dTop * dTop) / 0.26);
    }
    return out.set((r.cx || 0) + x, (r.cy || 0) + y, r.z);
  }

  function interpRing(rings, z) {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      if ((z >= a.z && z <= b.z) || (z <= a.z && z >= b.z)) {
        const t = (z - a.z) / (b.z - a.z || 1);
        const mix = (k, def = 0) => (a[k] !== undefined ? a[k] : def) + ((b[k] !== undefined ? b[k] : def) - (a[k] !== undefined ? a[k] : def)) * t;
        return {
          z,
          cx: mix('cx'), cy: mix('cy'), rx: mix('rx'), ry: mix('ry'),
          ridge: mix('ridge'), keel: mix('keel'), rib: mix('rib'), scap: mix('scap'),
          flatTop: mix('flatTop'), brow: mix('brow'), eyeRecess: mix('eyeRecess'),
          mouthArch: mix('mouthArch'), mouthTrough: mix('mouthTrough'), sq: mix('sq', 1.0),
        };
      }
    }
    return rings[rings.length - 1];
  }

  const _oP = new THREE.Vector3();
  const _oPz1 = new THREE.Vector3();
  const _oPz2 = new THREE.Vector3();
  const _oPa1 = new THREE.Vector3();
  const _oPa2 = new THREE.Vector3();
  const _oTz = new THREE.Vector3();
  const _oTa = new THREE.Vector3();
  const _oN = new THREE.Vector3();
  const _oB = new THREE.Vector3();
  const _oM = new THREE.Matrix4();
  const _oQ = new THREE.Quaternion();
  const _oS = new THREE.Vector3();
  const _oC = new THREE.Color();
  const _oPitchQ = new THREE.Quaternion();
  const _oPitchAxis = new THREE.Vector3(1, 0, 0);

  // Multipliers applied on top of 2048x2048 crimson headAlbedo (avoid double-darkening!)
  const OSTEO_PALETTE = [
    new THREE.Color(0xffffff), // pure 2K blood-crimson scale
    new THREE.Color(0xffbfa0), // fiery burnt-scarlet osteoderm crown (HBO ref!)
    new THREE.Color(0xd29892), // subtle shadowed oxblood variation
    new THREE.Color(0xf2a992), // warm terracotta crest highlight
  ];

  function createInstancedOsteoderms(parentObj, name, entries) {
    if (!entries.length) return null;
    const im = new THREE.InstancedMesh(osteoUnitGeo, matOsteoInstanced, entries.length);
    im.name = name;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      im.setMatrixAt(i, e.mat);
      im.setColorAt(i, e.col);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parentObj.add(im);
    return im;
  }

  function makeLoftScaleEntry(rings, z, angle, sx, sy, sz, embedFrac = 0.30, pitchLift = 0.08, colBias = -1) {
    const forward = (rings[rings.length - 1].z - rings[0].z) >= 0;
    const dz = forward ? 0.08 : -0.08;
    const da = 0.04;
    evalRingPoint(interpRing(rings, z), angle, _oP);
    evalRingPoint(interpRing(rings, z + dz), angle, _oPz2);
    evalRingPoint(interpRing(rings, z - dz), angle, _oPz1);
    evalRingPoint(interpRing(rings, z), angle + da, _oPa2);
    evalRingPoint(interpRing(rings, z), angle - da, _oPa1);

    _oTz.subVectors(_oPz2, _oPz1).normalize();
    _oTa.subVectors(_oPa2, _oPa1).normalize();
    if (forward) _oN.crossVectors(_oTa, _oTz).normalize();
    else _oN.crossVectors(_oTz, _oTa).normalize();
    _oB.crossVectors(_oN, _oTz).normalize();
    _oTz.crossVectors(_oB, _oN).normalize();

    _oM.makeBasis(_oB, _oN, _oTz);
    _oQ.setFromRotationMatrix(_oM);
    if (pitchLift !== 0) {
      _oPitchQ.setFromAxisAngle(_oPitchAxis, (forward ? -1 : 1) * pitchLift);
      _oQ.multiply(_oPitchQ);
    }
    const pos = _oP.clone().addScaledVector(_oN, -sy * embedFrac);
    const mat = new THREE.Matrix4().compose(pos, _oQ, _oS.set(sx, sy, sz));
    const paletteIdx = colBias >= 0 ? colBias : Math.floor(osteoRng() * OSTEO_PALETTE.length);
    const col = _oC.copy(OSTEO_PALETTE[paletteIdx]).offsetHSL(0, (osteoRng() - 0.5) * 0.06, (osteoRng() - 0.5) * 0.08).clone();
    return { mat, col };
  }

  function makeCurveScaleEntry(pos, normal, forwardDir, sx, sy, sz, embedFrac = 0.28, pitchLift = 0.08, colBias = -1) {
    _oN.copy(normal).normalize();
    _oTz.copy(forwardDir).normalize();
    _oB.crossVectors(_oN, _oTz).normalize();
    _oTz.crossVectors(_oB, _oN).normalize();
    _oM.makeBasis(_oB, _oN, _oTz);
    _oQ.setFromRotationMatrix(_oM);
    if (pitchLift !== 0) {
      _oPitchQ.setFromAxisAngle(_oPitchAxis, -pitchLift);
      _oQ.multiply(_oPitchQ);
    }
    const p = pos.clone().addScaledVector(_oN, -sy * embedFrac);
    const mat = new THREE.Matrix4().compose(p, _oQ, _oS.set(sx, sy, sz));
    const paletteIdx = colBias >= 0 ? colBias : Math.floor(osteoRng() * OSTEO_PALETTE.length);
    const col = _oC.copy(OSTEO_PALETTE[paletteIdx]).offsetHSL(0, (osteoRng() - 0.5) * 0.06, (osteoRng() - 0.5) * 0.08).clone();
    return { mat, col };
  }

  /* ------------------------------------------------------------------ *
   * V5 ORGANIC CRAGGY DISPLACEMENT & 3D DERMAL THORN / SPIKE INSTANCING
   *   - subdivideRings: adds smooth longitudinal rings for craggy skin relief
   *   - craggyDisplace: deterministic 3-octave normal displacement with
   *     smooth zero-fade at joint seams so segments stay 100% seamless!
   *   - thornUnitGeo (45 tris) + InstancedMesh builders for jagged body spikes
   * ------------------------------------------------------------------ */
  function subdivideRings(rings, sub = 2) {
    if (sub <= 1 || rings.length < 2) return rings;
    const out = [];
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      for (let s = 0; s < sub; s++) {
        const t = s / sub;
        const z = a.z + (b.z - a.z) * t;
        out.push(interpRing([a, b], z));
      }
    }
    out.push(rings[rings.length - 1]);
    return out;
  }

  function craggyDisplace(geo, amp, freq = 2.4, seamFade = 0.22, seed = 1.0, axis = 'z') {
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    let minA = Infinity;
    let maxA = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const v = axis === 'y' ? pos.getY(i) : pos.getZ(i);
      if (v < minA) minA = v;
      if (v > maxA) maxA = v;
    }
    const span = Math.max(0.001, maxA - minA);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const v = axis === 'y' ? y : z;
      const t = (v - minA) / span;
      const env = THREE.MathUtils.smoothstep(t, 0, seamFade) * THREE.MathUtils.smoothstep(1 - t, 0, seamFade);
      if (env <= 0.001) continue;
      const n1 = Math.sin(x * freq * 1.15 + seed) * Math.cos(z * freq * 0.88 - seed * 0.7) * Math.sin(y * freq * 1.05 + 0.6);
      const n2 = Math.sin(z * freq * 2.35 + y * freq * 1.95 + seed * 1.7) * Math.cos(x * freq * 2.65 - z * freq * 1.45);
      const n3 = Math.abs(Math.sin(x * freq * 4.3 + z * freq * 3.8 + y * freq * 3.2)) * 2.0 - 1.0;
      const disp = (n1 * 0.48 + n2 * 0.34 + n3 * 0.18) * amp * env;
      pos.setXYZ(i, x + norm.getX(i) * disp, y + norm.getY(i) * disp, z + norm.getZ(i) * disp);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  const thornRng = makeRng(0x5b1ce77);
  const _cThornRoot = new THREE.Color(0x6e1512);
  const _cThornMid = new THREE.Color(0x9e321e);
  const _cThornTip = new THREE.Color(0xc4a478); // weathered bone-tan edge wear catching crisp rim-light!
  function thornColorFn(t, col) {
    if (t < 0.35) col.copy(_cThornRoot).lerp(_cThornMid, THREE.MathUtils.smoothstep(t, 0.05, 0.35));
    else col.copy(_cThornMid).lerp(_cThornTip, THREE.MathUtils.smoothstep(t, 0.35, 0.90));
  }

  // Crisp shared 3D curved dermal thorn/spike geometry (45 tris/instance: capStart=false, embedded root!)
  const thornUnitGeo = tubeAlongCurve([
    new THREE.Vector3(0, -0.22, 0.08),
    new THREE.Vector3(0, 0.28, -0.06),
    new THREE.Vector3(0, 0.70, -0.34),
    new THREE.Vector3(0, 1.05, -0.72),
  ], (t) => 0.32 * Math.pow(1 - t, 0.85) * (1 + 0.22 * Math.exp(-t * 6)) + 0.012, 4, 5, thornColorFn, false, true, 0.08, 3);

  const THORN_TINTS = [
    new THREE.Color(0xffffff), // classic crimson->bone tip
    new THREE.Color(0xffd2b8), // warm fiery burnt-scarlet edge highlight
    new THREE.Color(0xdcb4a2), // weathered ash-crimson thorn
    new THREE.Color(0xbfa096), // charred darker dorsal spur
  ];

  const _tQ1 = new THREE.Quaternion();
  const _tQ2 = new THREE.Quaternion();
  const _tYAxis = new THREE.Vector3(0, 1, 0);
  const _tZAxis = new THREE.Vector3(0, 0, 1);

  function createInstancedThorns(parentObj, name, entries) {
    if (!entries.length) return null;
    const im = new THREE.InstancedMesh(thornUnitGeo, matThorn, entries.length);
    im.name = name;
    for (let i = 0; i < entries.length; i++) {
      im.setMatrixAt(i, entries[i].mat);
      im.setColorAt(i, entries[i].col);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parentObj.add(im);
    return im;
  }

  /**
   * Place a swept-back 3D dermal thorn cleanly on any loft surface.
   * Always sweeps rearward toward -Z (tail direction), regardless of forward/backward ring order!
   */
  function makeLoftThornEntry(rings, z, angle, baseW, height, yawJit = 0.22, tiltBack = 0.14, colBias = -1) {
    const forward = (rings[rings.length - 1].z - rings[0].z) >= 0;
    const dz = forward ? 0.08 : -0.08;
    const da = 0.04;
    evalRingPoint(interpRing(rings, z), angle, _oP);
    evalRingPoint(interpRing(rings, z + dz), angle, _oPz2);
    evalRingPoint(interpRing(rings, z - dz), angle, _oPz1);
    evalRingPoint(interpRing(rings, z), angle + da, _oPa2);
    evalRingPoint(interpRing(rings, z), angle - da, _oPa1);

    _oTz.subVectors(_oPz2, _oPz1).normalize();
    _oTa.subVectors(_oPa2, _oPa1).normalize();
    if (forward) {
      _oN.crossVectors(_oTa, _oTz).normalize();
    } else {
      _oN.crossVectors(_oTz, _oTa).normalize();
      _oTz.negate(); // flip so +Z local always points HEAD-ward (+Z world), making thorn curve toward TAIL (-Z world)!
    }
    _oB.crossVectors(_oN, _oTz).normalize();
    _oTz.crossVectors(_oB, _oN).normalize();

    _oM.makeBasis(_oB, _oN, _oTz);
    _oQ.setFromRotationMatrix(_oM);
    // Natural organic craggy yaw & rake jitter
    _tQ1.setFromAxisAngle(_tYAxis, (thornRng() - 0.5) * yawJit);
    _tQ2.setFromAxisAngle(_oPitchAxis, -tiltBack + (thornRng() - 0.5) * 0.14);
    _oQ.multiply(_tQ1).multiply(_tQ2);

    const pos = _oP.clone().addScaledVector(_oN, -height * 0.05);
    const mat = new THREE.Matrix4().compose(pos, _oQ, _oS.set(baseW, height, baseW * 1.15));
    const idx = colBias >= 0 ? colBias : Math.floor(thornRng() * THORN_TINTS.length);
    const col = _oC.copy(THORN_TINTS[idx]).offsetHSL(0, (thornRng() - 0.5) * 0.05, (thornRng() - 0.5) * 0.06).clone();
    return { mat, col };
  }

  /**
   * Place a swept-back 3D dermal thorn on a limb/wing curve (sweeps cleanly along -sweepDir).
   */
  function makeCurveThornEntry(pos, normal, sweepForwardDir, baseW, height, tiltBack = 0.16, colBias = -1) {
    _oN.copy(normal).normalize();
    _oTz.copy(sweepForwardDir).normalize();
    _oB.crossVectors(_oN, _oTz);
    if (_oB.lengthSq() < 1e-4) _oB.set(1, 0, 0);
    else _oB.normalize();
    _oTz.crossVectors(_oB, _oN).normalize();

    _oM.makeBasis(_oB, _oN, _oTz);
    _oQ.setFromRotationMatrix(_oM);
    _tQ1.setFromAxisAngle(_tYAxis, (thornRng() - 0.5) * 0.24);
    _tQ2.setFromAxisAngle(_oPitchAxis, -tiltBack + (thornRng() - 0.5) * 0.14);
    _oQ.multiply(_tQ1).multiply(_tQ2);

    const p = pos.clone().addScaledVector(_oN, -height * 0.06);
    const mat = new THREE.Matrix4().compose(p, _oQ, _oS.set(baseW, height, baseW * 1.15));
    const idx = colBias >= 0 ? colBias : Math.floor(thornRng() * THORN_TINTS.length);
    const col = _oC.copy(THORN_TINTS[idx]).offsetHSL(0, (thornRng() - 0.5) * 0.05, (thornRng() - 0.5) * 0.06).clone();
    return { mat, col };
  }

  /* ------------------------------------------------------------------ *
   * Root Hierarchy
   * ------------------------------------------------------------------ */
  const group = new THREE.Group();
  group.name = 'caraxes_root';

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

  /* ------------------------------------------------------------------ *
   * Debug Scale Box [102.0 x 16.0 x 66.0], bottom at y = 0
   * ------------------------------------------------------------------ */
  if (opts.debugBounds) {
    const boxGeo = new THREE.BoxGeometry(CARAXES_SPEC.wingspan_m, CARAXES_SPEC.height_m, CARAXES_SPEC.length_m);
    const edges = G(new THREE.EdgesGeometry(boxGeo));
    boxGeo.dispose();
    const bMat = M(new THREE.LineBasicMaterial({ color: 0xff5555, transparent: true, opacity: 0.4 }));
    const helper = new THREE.LineSegments(edges, bMat);
    helper.name = 'debugBounds';
    helper.position.set(0, CARAXES_SPEC.height_m * 0.5, 0);
    helper.userData.noShadow = true;
    group.add(helper);
  }

  /* ------------------------------------------------------------------ *
   * 1. LEAN SINUOUS TORSO (~13.2 m: z = -6.6 -> +6.6, axis y = 9.4)
   *    Blended wing-root musculature (pectoralis + latissimus + deltoid),
   *    sculpted ribcage relief, armored scapular pauldrons, Daemon's saddle
   * ------------------------------------------------------------------ */
  const TORSO_FRONT_Z = 6.6;
  const TORSO_REAR_Z = -6.6;
  const BODY_Y = 9.4;

  const torsoRings = [
    { z: TORSO_REAR_Z, cx: 0, cy: BODY_Y - 0.40, rx: 1.35, ry: 1.45, ridge: 0.34, keel: 0.18, rib: 0.08, sq: 0.98 },
    { z: -5.4, cx: 0, cy: BODY_Y - 0.30, rx: 1.58, ry: 1.66, ridge: 0.40, keel: 0.22, rib: 0.12, sq: 0.96 },
    { z: -4.2, cx: 0, cy: BODY_Y - 0.20, rx: 1.78, ry: 1.88, ridge: 0.46, keel: 0.25, rib: 0.16, sq: 0.95 },
    { z: -2.8, cx: 0, cy: BODY_Y - 0.12, rx: 1.94, ry: 2.08, ridge: 0.52, keel: 0.30, rib: 0.22, sq: 0.94 },
    { z: -1.4, cx: 0, cy: BODY_Y + 0.00, rx: 2.16, ry: 2.30, ridge: 0.56, keel: 0.38, rib: 0.26, scap: 0.28, sq: 0.92 },
    { z: 0.0,  cx: 0, cy: BODY_Y + 0.16, rx: 2.40, ry: 2.55, ridge: 0.58, keel: 0.48, rib: 0.30, scap: 0.48, sq: 0.91 },
    { z: 1.6,  cx: 0, cy: BODY_Y + 0.35, rx: 2.58, ry: 2.78, ridge: 0.56, keel: 0.58, rib: 0.32, scap: 0.68, sq: 0.89 },
    { z: 3.0,  cx: 0, cy: BODY_Y + 0.32, rx: 2.42, ry: 2.60, ridge: 0.52, keel: 0.52, rib: 0.26, scap: 0.60, sq: 0.90 },
    { z: 4.4,  cx: 0, cy: BODY_Y + 0.18, rx: 2.06, ry: 2.20, ridge: 0.42, keel: 0.36, rib: 0.18, scap: 0.36, sq: 0.93 },
    { z: 5.5,  cx: 0, cy: BODY_Y + 0.06, rx: 1.74, ry: 1.86, ridge: 0.36, keel: 0.26, rib: 0.14, scap: 0.18, sq: 0.95 },
    { z: 6.48, cx: 0, cy: BODY_Y - 0.02, rx: 1.46, ry: 1.54, ridge: 0.30, keel: 0.18, rib: 0.09, sq: 0.95 }, // exact 1:1 mate w/ neckRoot
    { z: 6.84, cx: 0, cy: BODY_Y - 0.04, rx: 1.32, ry: 1.40, ridge: 0.24, keel: 0.14, rib: 0.06, sq: 0.96 }, // tucked inside neckSegment_0!
  ];

  const torsoGeo = craggyDisplace(sculptedLoft(subdivideRings(torsoRings, 2), 40, true, false), 0.095, 1.45, 0.16, 1.3, 'z');
  const torsoMesh = new THREE.Mesh(torsoGeo, matScale);
  torsoMesh.name = 'torso';
  torsoGroup.add(torsoMesh);

  // Smooth sculpted clavicular / lower-neck ventral & dorsal muscle fairings bridging chest -> neck seamlessly!
  for (const s of [-1, 1]) {
    // Clavicular ventral-lateral chest-to-neck muscle fairing
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.95, BODY_Y - 1.45, 4.10),
        new THREE.Vector3(s * 1.15, BODY_Y - 0.92, 5.45),
        new THREE.Vector3(s * 0.92, BODY_Y - 0.56, 6.62),
      ], (t) => 0.46 * Math.sin(t * Math.PI) + 0.10, 12, 10, null, true, true),
      matScale,
    ));
    // Dorsal trapezius muscle fairing bridging anterior shoulders into base of neck
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.42, BODY_Y + 1.55, 3.80),
        new THREE.Vector3(s * 1.04, BODY_Y + 1.24, 5.40),
        new THREE.Vector3(s * 0.68, BODY_Y + 0.96, 6.62),
      ], (t) => 0.42 * Math.sin(t * Math.PI) + 0.10, 12, 10, null, true, true),
      matScale,
    ));
  }
  // Ventral sternal-throat keel fairing blending bottom of chest smoothly into lower neck
  torsoGroup.add(new THREE.Mesh(
    tubeAlongCurve([
      new THREE.Vector3(0, BODY_Y - 2.38, 3.85),
      new THREE.Vector3(0, BODY_Y - 1.84, 5.35),
      new THREE.Vector3(0, BODY_Y - 1.48, 6.62),
    ], (t) => 0.48 * Math.sin(t * Math.PI) + 0.14, 12, 10, null, true, true),
    matOxblood,
  ));

  // Sculpted wing-root musculature (pectoralis major, latissimus dorsi, deltoid cap) + ribcage + pauldrons
  for (const s of [-1, 1]) {
    // 1) Deep pectoralis flight-downstroke muscle bundle bridging sternum keel to wing shoulder
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.28, BODY_Y - 2.35, 3.2),
        new THREE.Vector3(s * 1.48, BODY_Y - 0.85, 2.5),
        new THREE.Vector3(s * 2.38, BODY_Y + 0.95, 1.8),
        new THREE.Vector3(s * 2.58, BODY_Y + 2.22, 1.3),
      ], (t) => 0.72 * Math.sin(t * Math.PI * 0.86 + 0.18) + 0.26, 14, 12, null, true, true),
      matScale,
    ));

    // 2) Secondary anterior sternal pectoral strap
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.32, BODY_Y - 1.80, 4.7),
        new THREE.Vector3(s * 1.52, BODY_Y - 0.15, 3.6),
        new THREE.Vector3(s * 2.40, BODY_Y + 1.85, 2.0),
      ], (t) => 0.46 * Math.sin(t * Math.PI * 0.9 + 0.12) + 0.18, 12, 10, null, true, true),
      matOxblood,
    ));

    // 3) Latissimus dorsi flight-upstroke muscle fan sweeping from mid-back ribs up into wing shoulder
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.45, BODY_Y + 1.05, -2.8),
        new THREE.Vector3(s * 2.18, BODY_Y + 1.65, -0.8),
        new THREE.Vector3(s * 2.52, BODY_Y + 2.28, 0.95),
      ], (t) => 0.56 * Math.sin(t * Math.PI * 0.85 + 0.2) + 0.20, 12, 10, null, true, true),
      matScale,
    ));

    // 4) Deltoid shoulder cuff smoothly wrapping the humerus root
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.85, BODY_Y + 2.45, 2.0),
        new THREE.Vector3(s * 2.55, BODY_Y + 2.42, 1.2),
        new THREE.Vector3(s * 2.15, BODY_Y + 2.10, 0.1),
      ], (t) => 0.62 * Math.sin(t * Math.PI) + 0.24, 10, 10, null, true, true),
      matScale,
    ));

    // 5) Armored scapular pauldrons (5 overlapping beveled osteoderm shields)
    for (let k = 0; k < 5; k++) {
      const shPlate = new THREE.Mesh(
        osteodermTile(1.36 - k * 0.14, 0.30 - k * 0.02, 1.32 - k * 0.12, 0.40),
        k % 2 === 0 ? matScarletPlate : matHeadScale,
      );
      shPlate.position.set(s * (2.26 - k * 0.14), BODY_Y + 2.40 - k * 0.22, 2.65 - k * 0.88);
      shPlate.rotation.set(0.22 - k * 0.04, s * (-0.38 - k * 0.04), s * (-0.78 + k * 0.06));
      torsoGroup.add(shPlate);
    }

    // 6) Sculpted lateral ribcage relief (7 ribs along lean sinuous flanks)
    for (let r = 0; r < 7; r++) {
      const rz = 1.1 - r * 0.96;
      const pr = profileAt(torsoRings, rz);
      torsoGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * pr.rx * 0.74, pr.cy + pr.ry * 0.48, rz + 0.24),
          new THREE.Vector3(s * pr.rx * 1.03, pr.cy + 0.04, rz),
          new THREE.Vector3(s * pr.rx * 0.70, pr.cy - pr.ry * 0.56, rz - 0.34),
        ], (t) => (0.17 - r * 0.008) * Math.sin(t * Math.PI) + 0.04, 8, 7, null, true, true),
        matOxblood,
      ));
    }

    // 7) Pelvic iliac crest flare blending torso into muscular haunches
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.15, BODY_Y + 0.65, -3.2),
        new THREE.Vector3(s * 1.78, BODY_Y - 0.05, -4.3),
        new THREE.Vector3(s * 1.32, BODY_Y - 0.55, -5.6),
      ], (t) => 0.48 * Math.sin(t * Math.PI) + 0.18, 10, 8, null, true, true),
      matScale,
    ));
  }

  // 28 overlapping curved chevron ventral belly scutes (outward normals face down -Y!)
  const scuteCount = 28;
  for (let i = 0; i < scuteCount; i++) {
    const z = -6.15 + (i / (scuteCount - 1)) * 12.3;
    const p = profileAt(torsoRings, z);
    const sc = new THREE.Mesh(scuteGeometry(p.rx * 1.50, 0.26, 0.88, 7, 3, false), matOxblood);
    sc.position.set(0, p.cy - p.ry + 0.15, z - 0.40);
    sc.rotation.x = z > 2.5 ? -0.14 : z < -2.5 ? 0.10 : 0;
    torsoGroup.add(sc);
  }

  // Staggered serrated dorsal crest blades + translucent crimson sail webbing + textured flanking osteoderms
  const torsoBlades = [];
  for (let i = 0; i < 16; i++) {
    const frac = i / 15;
    const z = -6.25 + frac * 12.5;
    const p = profileAt(torsoRings, z);
    const topY = p.cy + p.ry + p.ridge * 0.80;
    const h = (0.76 + 0.78 * Math.sin(frac * Math.PI)) * (i % 2 === 0 ? 1.0 : 0.82);
    const blade = crestBlade(h, 0.21, 0.68, matScarletPlate, 6);
    blade.position.set(0, topY - 0.10, z);
    torsoGroup.add(blade);
    torsoBlades.push({ baseY: topY - 0.04, tipY: topY + h * 0.66, z });
    if (i > 0) {
      const prev = torsoBlades[i - 1];
      torsoGroup.add(crestWeb(prev.baseY, prev.tipY, prev.z, topY - 0.04, topY + h * 0.66, z, matCrestWeb));
    }
    // Subtle flush dorsal armor scales flanking the main spine (textured dark crimson, no polka dots!)
    if (i % 2 === 0) {
      for (const s of [-1, 1]) {
        const dorPlate = new THREE.Mesh(osteodermTile(0.42, 0.15, 0.64, 0.42), matHeadScale);
        dorPlate.position.set(s * (0.48 + p.rx * 0.14), topY - 0.26, z);
        dorPlate.rotation.set(0.05, s * -0.12, s * -0.38);
        torsoGroup.add(dorPlate);
      }
    }
  }

  // V4 TRUE 3D INSTANCED OSTEODERMS ON TORSO, SHOULDERS & FLANKS (~180 instances!)
  {
    const torsoEntries = [];
    // 1) Staggered dorsal & dorsolateral armor rows running along entire torso
    const dAngles = [0.22, 0.48, 0.78, 1.15, -0.22, -0.48, -0.78, -1.15];
    for (let rz = -5.8; rz <= 5.8; rz += 0.92) {
      const p = profileAt(torsoRings, rz);
      for (let ai = 0; ai < dAngles.length; ai++) {
        const aOff = dAngles[ai];
        // Skip under saddle seat area (z in [2.6, 5.4] near dorsal top)
        if (opts.withSaddle && rz > 2.5 && rz < 5.5 && Math.abs(aOff) < 0.65) continue;
        const ang = Math.PI * 0.5 + aOff + (osteoRng() - 0.5) * 0.08;
        const zJit = rz + (ai % 2) * 0.36 + (osteoRng() - 0.5) * 0.14;
        if (zJit < -6.1 || zJit > 6.1) continue;
        const isDorsal = Math.abs(aOff) < 0.55;
        const szScale = (isDorsal ? 0.62 : 0.48) * (0.86 + osteoRng() * 0.30) * (p.rx / 2.2);
        torsoEntries.push(makeLoftScaleEntry(
          torsoRings, zJit, ang,
          szScale * 0.85, szScale * (isDorsal ? 0.42 : 0.30), szScale * 1.15,
          0.34, 0.10, isDorsal ? 1 : -1,
        ));
      }
    }
    // 2) Heavy shoulder-pauldron & wing-root osteoderm clusters on both flanks
    for (const s of [-1, 1]) {
      for (let k = 0; k < 20; k++) {
        const frac = k / 19;
        const rz = -1.2 + frac * 5.6;
        const ang = s > 0
          ? (0.35 + (k % 4) * 0.24 + (osteoRng() - 0.5) * 0.08)
          : (Math.PI - 0.35 - (k % 4) * 0.24 + (osteoRng() - 0.5) * 0.08);
        const sc = 0.54 + 0.24 * Math.sin(frac * Math.PI);
        torsoEntries.push(makeLoftScaleEntry(
          torsoRings, rz, ang,
          sc * 0.90, sc * 0.38, sc * 1.15,
          0.32, 0.12, k % 2 === 0 ? 1 : 0,
        ));
      }
      // 3) Lower lateral flank / ribcage osteoderm ridge scales
      for (let r = 0; r < 14; r++) {
        const rz = -5.4 + (r / 13) * 8.6;
        const ang = s > 0
          ? (-0.15 + (r % 2) * 0.26 + (osteoRng() - 0.5) * 0.06)
          : (Math.PI + 0.15 - (r % 2) * 0.26 + (osteoRng() - 0.5) * 0.06);
        const sc = 0.42 + osteoRng() * 0.16;
        torsoEntries.push(makeLoftScaleEntry(
          torsoRings, rz, ang,
          sc * 0.82, sc * 0.26, sc * 1.05,
          0.36, 0.07, 2,
        ));
      }
    }
    createInstancedOsteoderms(torsoGroup, 'torsoOsteoderms', torsoEntries);
  }

  // V5 CRAGGY 3D BODY THORNS & SPIKES ON TORSO, SHOULDERS, RIBCAGE FLANKS & PELVIS (~285 instances!)
  {
    const torsoThornEntries = [];
    // 1) Twin parallel dorsolateral flanking spike rows framing the main back crest (jagged HBO silhouette!)
    const flankDorsalAngs = [0.24, -0.24, 0.56, -0.56];
    for (let rz = -6.2; rz <= 6.0; rz += 0.52) {
      const p = profileAt(torsoRings, rz);
      for (let ai = 0; ai < flankDorsalAngs.length; ai++) {
        const aOff = flankDorsalAngs[ai];
        // Keep Daemon's saddle seat clear!
        if (opts.withSaddle && rz > 2.4 && rz < 5.6 && Math.abs(aOff) < 0.72) continue;
        const zJit = rz + (ai % 2) * 0.22 + (thornRng() - 0.5) * 0.14;
        if (zJit < -6.3 || zJit > 6.2) continue;
        const ang = Math.PI * 0.5 + aOff + (thornRng() - 0.5) * 0.07;
        const inner = Math.abs(aOff) < 0.35;
        const h = (inner ? 0.56 : 0.38) * (0.76 + thornRng() * 0.44) * (0.72 + 0.36 * (p.rx / 2.5));
        const bw = h * (inner ? 0.36 : 0.34);
        torsoThornEntries.push(makeLoftThornEntry(torsoRings, zJit, ang, bw, h, 0.24, inner ? 0.18 : 0.26, inner ? 1 : -1));
      }
    }
    // 2) Shoulder pauldron & deltoid wing-root craggy spine clusters
    for (const s of [-1, 1]) {
      for (let k = 0; k < 28; k++) {
        const frac = k / 27;
        const rz = -1.6 + frac * 6.0;
        const tier = k % 3;
        const ang = s > 0
          ? (0.42 + tier * 0.26 + (thornRng() - 0.5) * 0.10)
          : (Math.PI - 0.42 - tier * 0.26 + (thornRng() - 0.5) * 0.10);
        const h = (0.34 + 0.28 * Math.sin(frac * Math.PI)) * (0.78 + thornRng() * 0.44);
        torsoThornEntries.push(makeLoftThornEntry(torsoRings, rz, ang, h * 0.36, h, 0.28, 0.26, k % 2));
      }
      // 3) Rough lateral ribcage flank spurs & pelvic iliac hip crest thorns
      for (let r = 0; r < 38; r++) {
        const frac = r / 37;
        const rz = -6.1 + frac * 9.8;
        const row = r % 3;
        const ang = s > 0
          ? (-0.34 + row * 0.30 + (thornRng() - 0.5) * 0.09)
          : (Math.PI + 0.34 - row * 0.30 + (thornRng() - 0.5) * 0.09);
        const hipBoost = (rz < -3.0 && rz > -5.8) ? 1.35 : 1.0;
        const h = (0.22 + thornRng() * 0.18) * hipBoost;
        torsoThornEntries.push(makeLoftThornEntry(torsoRings, rz, ang, h * 0.42, h, 0.30, 0.30, 2));
      }
    }
    createInstancedThorns(torsoGroup, 'torsoThorns', torsoThornEntries);
  }

  // HERO DAEMON TARGARYEN VALYRIAN WAR SADDLE (V4: InstancedMesh iron studs, embossed Targaryen pommel medallion, thigh-bolsters & buckled girth straps!)
  if (opts.withSaddle) {
    const saddleGroup = new THREE.Group();
    saddleGroup.name = 'valyrianSaddle';

    // Sculpted quilted leather saddle seat with armored rear cantle & tall front pommel
    const seat = new THREE.Mesh(
      sculptedLoft([
        { z: 2.65, cx: 0, cy: 12.62, rx: 0.96, ry: 0.66, sq: 0.78 }, // sculpted high rear cantle
        { z: 3.15, cx: 0, cy: 12.22, rx: 1.06, ry: 0.36, sq: 0.82 },
        { z: 3.85, cx: 0, cy: 12.14, rx: 1.10, ry: 0.32, sq: 0.82 }, // deep leather seat trough
        { z: 4.55, cx: 0, cy: 12.20, rx: 1.06, ry: 0.35, sq: 0.82 },
        { z: 5.20, cx: 0, cy: 12.56, rx: 0.94, ry: 0.58, sq: 0.78 }, // raised front pommel
        { z: 5.55, cx: 0, cy: 12.78, rx: 0.72, ry: 0.42, sq: 0.76 }, // horned pommel peak
      ], 24, true, true),
      matSaddle,
    );
    saddleGroup.add(seat);

    // Quilted leather bolster rolls
    for (let q = 0; q < 5; q++) {
      const qz = 3.18 + q * 0.40;
      const quilt = new THREE.Mesh(G(new THREE.CylinderGeometry(0.105, 0.105, 1.52, 8)), matSaddleTrim);
      quilt.rotation.z = Math.PI * 0.5;
      quilt.position.set(0, 12.40, qz);
      saddleGroup.add(quilt);
    }

    // Embossed circular Targaryen three-headed dragon crest medallion on front pommel face!
    {
      const medGroup = new THREE.Group();
      medGroup.name = 'targaryenMedallion';
      medGroup.position.set(0, 12.90, 5.56);
      medGroup.rotation.x = -0.32;
      saddleGroup.add(medGroup);

      // Hammered Valyrian iron bezel ring
      medGroup.add(new THREE.Mesh(G(new THREE.TorusGeometry(0.32, 0.048, 8, 20)), matIron));
      // Crimson-enamel embossed shield disc
      const disc = new THREE.Mesh(G(new THREE.CylinderGeometry(0.30, 0.31, 0.055, 18)), matCrestGold);
      disc.rotation.x = Math.PI * 0.5;
      medGroup.add(disc);
      // Central boss + 3 coiled radiating dragon-head crest arms
      const boss = new THREE.Mesh(G(new THREE.SphereGeometry(0.085, 8, 6)), matIron);
      boss.position.z = 0.032;
      boss.scale.set(1, 1, 0.55);
      medGroup.add(boss);
      for (let h = 0; h < 3; h++) {
        const a0 = (h / 3) * TAU + Math.PI * 0.5;
        medGroup.add(new THREE.Mesh(
          tubeAlongCurve([
            new THREE.Vector3(Math.cos(a0) * 0.05, Math.sin(a0) * 0.05, 0.035),
            new THREE.Vector3(Math.cos(a0 + 0.45) * 0.16, Math.sin(a0 + 0.45) * 0.16, 0.045),
            new THREE.Vector3(Math.cos(a0 + 0.92) * 0.24, Math.sin(a0 + 0.92) * 0.24, 0.036),
          ], (t) => 0.034 * (1 - 0.5 * t) + 0.01, 8, 6, null, true, true),
          matIron,
        ));
      }
    }

    for (const s of [-1, 1]) {
      // Iron pommel grip horns (where Daemon latches on in aerial dives)
      saddleGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * 0.48, 12.82, 5.25),
          new THREE.Vector3(s * 0.78, 13.18, 5.38),
          new THREE.Vector3(s * 0.86, 13.38, 5.05),
        ], (t) => 0.085 * (1 - 0.55 * t) + 0.02, 10, 8, null, true, true),
        matIron,
      ));
      // Layered padded leather thigh-bolsters flanking rider's knees
      saddleGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * 0.96, 12.46, 4.95),
          new THREE.Vector3(s * 1.16, 12.22, 4.25),
          new THREE.Vector3(s * 1.06, 12.34, 3.25),
        ], (t) => 0.20 * Math.sin(t * Math.PI * 0.85 + 0.15) + 0.08, 10, 9, null, true, true),
        matSaddleTrim,
      ));
      // Dual overlapping leather saddle flank skirts
      const skirtOuter = new THREE.Mesh(scuteGeometry(1.18, 0.15, 1.92, 6, 4, true), matSaddle);
      skirtOuter.position.set(s * 1.16, 11.76, 3.12);
      skirtOuter.rotation.set(0.06, 0, s * -1.08);
      saddleGroup.add(skirtOuter);

      const skirtInner = new THREE.Mesh(scuteGeometry(0.92, 0.12, 1.56, 6, 3, true), matSaddleTrim);
      skirtInner.position.set(s * 1.24, 11.96, 3.30);
      skirtInner.rotation.set(0.06, 0, s * -1.04);
      saddleGroup.add(skirtInner);

      // Forged rectangular iron girth buckles on flank girth straps (rear & mid)
      for (const bz of [3.10, 4.18]) {
        const bp = profileAt(torsoRings, bz);
        const buckle = new THREE.Mesh(G(new THREE.TorusGeometry(0.16, 0.036, 6, 4)), matIron);
        buckle.position.set(s * (bp.rx * 1.04), bp.cy + 0.35, bz);
        buckle.rotation.set(0, Math.PI * 0.5, Math.PI * 0.25);
        saddleGroup.add(buckle);
      }
      // Diagonal breastcollar shoulder buckle where front strap meets chest harness
      const frontBuckle = new THREE.Mesh(G(new THREE.TorusGeometry(0.15, 0.034, 6, 4)), matIron);
      frontBuckle.position.set(s * 1.78, BODY_Y + 0.85, 5.42);
      frontBuckle.rotation.set(0.32, s * 0.28 + Math.PI * 0.5, Math.PI * 0.25);
      saddleGroup.add(frontBuckle);
    }

    // 2 subtly angled girth straps (rear + mid) + DIAGONAL FORWARD-SWEPT BREASTCOLLAR HARNESS (HBO Daemon saddle — zero vertical cut seam!)
    const studPositions = [];
    for (const [zOff, tiltX] of [[3.10, 0.07], [4.18, 0.11]]) {
      const p = profileAt(torsoRings, zOff);
      const maxR = Math.max(p.rx, p.ry);
      const strap = new THREE.Mesh(G(new THREE.TorusGeometry(maxR * 1.032, 0.10, 8, 36)), matIron);
      strap.position.set(0, p.cy, zOff);
      strap.rotation.x = tiltX;
      strap.scale.set(p.rx / maxR, p.ry / maxR, 1);
      saddleGroup.add(strap);

      for (let rv = 0; rv < 18; rv++) {
        const ang = (rv / 18) * TAU;
        const ly = Math.sin(ang) * p.ry * 1.065;
        studPositions.push(new THREE.Vector3(
          Math.cos(ang) * p.rx * 1.065,
          p.cy + ly * Math.cos(tiltX),
          zOff + ly * Math.sin(tiltX),
        ));
      }
    }

    // Swept diagonal equestrian-style breastcollar strap: pommel -> diagonally forward-downward over shoulders -> chest keel medallion!
    for (const s of [-1, 1]) {
      const collarPts = [
        new THREE.Vector3(s * 0.72, 12.22, 5.05),
        new THREE.Vector3(s * 1.72, 10.95, 5.42),
        new THREE.Vector3(s * 1.82, 9.45, 5.78),
        new THREE.Vector3(s * 1.24, 8.20, 6.08),
        new THREE.Vector3(s * 0.10, 7.66, 6.26),
      ];
      saddleGroup.add(new THREE.Mesh(
        tubeAlongCurve(collarPts, () => 0.095, 16, 8, null, true, true),
        matIron,
      ));
      const collarCurve = new THREE.CatmullRomCurve3(collarPts);
      for (let rv = 1; rv < 11; rv++) {
        const cp = collarCurve.getPoint(rv / 11);
        studPositions.push(cp.clone().add(new THREE.Vector3(s * 0.055, 0.015, 0.045)));
      }
    }
    // Forged iron breastplate chest-ring & ventral martingale strap linking breastcollar back under sternum to mid girth!
    const chestRing = new THREE.Mesh(G(new THREE.TorusGeometry(0.24, 0.055, 8, 16)), matIron);
    chestRing.position.set(0, 7.65, 6.32);
    chestRing.rotation.x = 0.55;
    saddleGroup.add(chestRing);
    saddleGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 7.62, 6.22),
        new THREE.Vector3(0, 7.22, 5.20),
        new THREE.Vector3(0, 7.05, 4.10),
      ], () => 0.082, 10, 7, null, true, true),
      matIron,
    ));

    // Additional decorative iron studs along cantle rim & pommel arch
    for (let c = 0; c < 18; c++) {
      const ang = (c / 17) * Math.PI;
      studPositions.push(new THREE.Vector3(Math.cos(ang) * 0.92, 12.68 + Math.sin(ang) * 0.62, 2.72));
      studPositions.push(new THREE.Vector3(Math.cos(ang) * 0.88, 12.60 + Math.sin(ang) * 0.56, 5.24));
    }
    const studGeo = G(new THREE.SphereGeometry(0.052, 6, 5));
    const studInst = new THREE.InstancedMesh(studGeo, matIron, studPositions.length);
    studInst.name = 'saddleIronStuds';
    const _stM = new THREE.Matrix4();
    for (let si = 0; si < studPositions.length; si++) {
      _stM.makeTranslation(studPositions[si].x, studPositions[si].y, studPositions[si].z);
      studInst.setMatrixAt(si, _stM);
    }
    studInst.instanceMatrix.needsUpdate = true;
    saddleGroup.add(studInst);

    // Hanging iron stirrup chains + forged Valyrian stirrup irons on both flanks
    for (const s of [-1, 1]) {
      for (let lk = 0; lk < 6; lk++) {
        const link = new THREE.Mesh(G(new THREE.TorusGeometry(0.115, 0.032, 6, 10)), matIron);
        link.position.set(s * (1.26 + lk * 0.08), 11.78 - lk * 0.24, 4.18 - lk * 0.02);
        link.rotation.y = lk % 2 === 0 ? 0.12 : Math.PI * 0.5 + 0.12;
        saddleGroup.add(link);
      }
      // Forged stirrup loop at bottom of chain
      const stirrup = new THREE.Mesh(G(new THREE.TorusGeometry(0.20, 0.038, 6, 12)), matIron);
      stirrup.position.set(s * 1.78, 10.22, 4.02);
      stirrup.rotation.y = Math.PI * 0.5;
      saddleGroup.add(stirrup);
    }

    torsoGroup.add(saddleGroup);
  }

  /* ------------------------------------------------------------------ *
   * 2. DIGITIGRADE HIND LEGS + ICONIC SECONDARY HIND-LEG STABILIZER WINGS
   *    High-res (16x12 quad panels) with animated trailing wind-ripple!
   * ------------------------------------------------------------------ */
  const HIND_ROWS = 17;
  const HIND_COLS = 13;
  const hindWings = [];
  const legs = [];

  function buildLegWithHindWing(side) {
    const tag = side > 0 ? 'R' : 'L';
    const pivot = side < 0 ? leftLegPivot : rightLegPivot;
    pivot.position.set(side * 1.75, 8.2, -4.3);

    const hip = new THREE.Vector3(0, 0, 0);
    const kneePos = new THREE.Vector3(side * 0.45, -2.7, 1.45);
    const anklePos = new THREE.Vector3(side * 0.45, -5.8, -1.05);
    const footPos = new THREE.Vector3(side * 0.45, -7.55, 0.45);

    // Muscular haunch (quadriceps + hamstring sculpted blend with organic craggy relief!)
    const thighMid = hip.clone().lerp(kneePos, 0.45).add(new THREE.Vector3(side * 0.26, 0.12, 0.28));
    const thighGeo = craggyDisplace(
      tubeAlongCurve([hip, thighMid, kneePos], (t) => 1.12 * (1 - 0.42 * t) + 0.28 * Math.sin(t * Math.PI), 18, 18, null, true, true),
      0.062, 2.2, 0.22, side > 0 ? 2.1 : 5.3, 'y',
    );
    pivot.add(new THREE.Mesh(thighGeo, matScale));
    // Rear hamstring muscle bulge
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        hip.clone().add(new THREE.Vector3(side * 0.08, -0.25, -0.55)),
        hip.clone().lerp(kneePos, 0.48).add(new THREE.Vector3(side * 0.18, -0.20, -0.45)),
        kneePos.clone().add(new THREE.Vector3(0, -0.10, -0.25)),
      ], (t) => 0.62 * Math.sin(t * Math.PI) + 0.22, 12, 12, null, true, true),
      matOxblood,
    ));
    // Thigh osteoderm armor plates + V4 instanced 3D thigh osteoderm cluster (20/leg)
    for (let k = 0; k < 3; k++) {
      const tp = hip.clone().lerp(kneePos, 0.22 + k * 0.26);
      const plate = new THREE.Mesh(osteodermTile(0.76 - k * 0.10, 0.22, 0.84 - k * 0.08, 0.48), matScarletPlate);
      plate.position.set(tp.x + side * (0.82 - k * 0.10), tp.y + 0.12, tp.z + 0.35);
      plate.rotation.set(0.65, side * -0.45, side * -0.75);
      pivot.add(plate);
    }
    {
      const thighCurve = new THREE.CatmullRomCurve3([hip, thighMid, kneePos]);
      const thighEntries = [];
      for (let ti = 0; ti < 20; ti++) {
        const t = 0.12 + (ti / 19) * 0.78;
        const cPt = thighCurve.getPoint(t);
        const cTan = thighCurve.getTangent(t);
        const rad = 1.12 * (1 - 0.42 * t) + 0.28 * Math.sin(t * Math.PI);
        const ang = (ti % 4 - 1.5) * 0.48;
        const outDir = new THREE.Vector3(side * Math.cos(ang), 0.25 * Math.sin(ang), Math.sin(ang)).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.96);
        const sc = (0.44 - 0.12 * t) * (0.88 + osteoRng() * 0.26);
        thighEntries.push(makeCurveScaleEntry(sPos, outDir, cTan, sc * 0.85, sc * 0.34, sc * 1.10, 0.32, 0.10));
      }
      createInstancedOsteoderms(pivot, `thighOsteo_${tag}`, thighEntries);

      // V5 craggy outer-thigh, dorsal-haunch & rear-hamstring thorns (34/leg)
      const thighThorns = [];
      for (let ti = 0; ti < 34; ti++) {
        const t = 0.08 + (ti / 33) * 0.84;
        const cPt = thighCurve.getPoint(t);
        const rad = 1.12 * (1 - 0.42 * t) + 0.28 * Math.sin(t * Math.PI);
        const lane = ti % 3; // 0: outer-anterior quad, 1: outer-lateral haunch, 2: rear hamstring spur ridge
        const outDir = lane === 0
          ? new THREE.Vector3(side * 0.72, 0.25, 0.65).normalize()
          : lane === 1
            ? new THREE.Vector3(side * 0.96, 0.12, -0.18).normalize()
            : new THREE.Vector3(side * 0.55, -0.10, -0.82).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.95);
        const h = (lane === 2 ? 0.42 : 0.30) * (1 - 0.25 * t) * (0.76 + thornRng() * 0.44);
        thighThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(0, 0.35, 1), h * 0.38, h, 0.22));
      }
      createInstancedThorns(pivot, `thighThorns_${tag}`, thighThorns);
    }

    // Knee pivot -> armored kneecap + calf + Achilles tendon
    const kneePivot = new THREE.Group();
    kneePivot.name = `kneePivot_${tag}`;
    kneePivot.position.copy(kneePos);
    pivot.add(kneePivot);

    // Armored knee osteoderm spur
    const kneeCap = new THREE.Mesh(osteodermTile(0.62, 0.28, 0.72, 0.6), matScarletPlate);
    kneeCap.position.set(0, 0.12, 0.48);
    kneeCap.rotation.x = 0.72;
    kneePivot.add(kneeCap);

    const ankleLocal = anklePos.clone().sub(kneePos);
    const calfMid = ankleLocal.clone().multiplyScalar(0.42).add(new THREE.Vector3(0, 0.06, -0.34));
    const calfGeo = craggyDisplace(
      tubeAlongCurve([new THREE.Vector3(0, 0, 0), calfMid, ankleLocal], (t) => 0.64 * (1 - 0.44 * t) + 0.24 * Math.sin(t * Math.PI), 16, 16, null, true, true),
      0.048, 2.5, 0.22, side > 0 ? 7.2 : 9.4, 'y',
    );
    kneePivot.add(new THREE.Mesh(calfGeo, matScale));
    // Prominent Achilles tendon cord
    kneePivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, -0.10, -0.34),
        ankleLocal.clone().multiplyScalar(0.54).add(new THREE.Vector3(0, 0, -0.40)),
        ankleLocal.clone().add(new THREE.Vector3(0, 0.14, -0.22)),
      ], (t) => 0.16 * (1 - 0.55 * t) + 0.045, 12, 10, null, true, true),
      matOxblood,
    ));

    // V4 instanced 3D shin osteoderm scales along anterior/lateral calf (16/leg)
    {
      const shinCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), calfMid, ankleLocal]);
      const shinEntries = [];
      for (let si = 0; si < 16; si++) {
        const t = 0.14 + (si / 15) * 0.76;
        const cPt = shinCurve.getPoint(t);
        const cTan = shinCurve.getTangent(t);
        const rad = 0.64 * (1 - 0.44 * t) + 0.24 * Math.sin(t * Math.PI);
        const ang = (si % 3 - 1) * 0.55;
        const outDir = new THREE.Vector3(side * Math.sin(ang + 0.5), 0.12, Math.cos(ang)).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.94);
        const sc = (0.34 - 0.10 * t) * (0.86 + osteoRng() * 0.26);
        shinEntries.push(makeCurveScaleEntry(sPos, outDir, cTan, sc * 0.85, sc * 0.30, sc * 1.05, 0.34, 0.08));
      }
      createInstancedOsteoderms(kneePivot, `shinOsteo_${tag}`, shinEntries);

      // V5 craggy knee, outer-shin & rear-Achilles thorns (34/leg)
      const shinThorns = [];
      for (let si = 0; si < 34; si++) {
        const t = 0.06 + (si / 33) * 0.86;
        const cPt = shinCurve.getPoint(t);
        const rad = 0.64 * (1 - 0.44 * t) + 0.24 * Math.sin(t * Math.PI);
        const lane = si % 3;
        const outDir = lane === 0
          ? new THREE.Vector3(side * 0.45, 0.22, 0.86).normalize() // anterior knee/shin ridge
          : lane === 1
            ? new THREE.Vector3(side * 0.96, 0.08, 0.12).normalize() // outer lateral calf
            : new THREE.Vector3(side * 0.32, 0.14, -0.94).normalize(); // jagged rear Achilles spurs
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.94);
        const h = (lane === 2 ? 0.36 : 0.25) * (1 - 0.30 * t) * (0.78 + thornRng() * 0.42);
        shinThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(0, 0.6, 0.8), h * 0.38, h, 0.24));
      }
      createInstancedThorns(kneePivot, `shinThorns_${tag}`, shinThorns);
    }

    // Ankle pivot -> metatarsal + hock spur + 3-joint toes + curved sickle talons
    const anklePivot = new THREE.Group();
    anklePivot.name = `anklePivot_${tag}`;
    anklePivot.position.copy(ankleLocal);
    kneePivot.add(anklePivot);

    // Armored ankle hock spur
    anklePivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.08, -0.18),
        new THREE.Vector3(0, 0.16, -0.58),
        new THREE.Vector3(0, 0.08, -0.92),
      ], ridgedRadius(0.12, 10), 8, 7, hornColorFn, true, true),
      matHorn,
    ));

    const footLocal = footPos.clone().sub(anklePos);
    anklePivot.add(new THREE.Mesh(
      tubeAlongCurve([new THREE.Vector3(0, 0, 0), footLocal.clone().multiplyScalar(0.5), footLocal], (t) => 0.38 * (1 - 0.22 * t), 12, 12, null, true, true),
      matOxblood,
    ));
    // Anterior metatarsal scute armor bands + V5 upper-ankle/metatarsal dorsal spurs (16/leg, safely clear of y=0!)
    for (let ms = 0; ms < 4; ms++) {
      const mp = footLocal.clone().multiplyScalar(0.18 + ms * 0.22);
      const band = new THREE.Mesh(osteodermTile(0.46, 0.12, 0.34, 0.4), matScarletPlate);
      band.position.set(mp.x, mp.y + 0.14, mp.z + 0.22);
      band.rotation.x = 0.85;
      anklePivot.add(band);
    }
    {
      const ankleThorns = [];
      for (let ai = 0; ai < 16; ai++) {
        const t = 0.06 + (ai / 15) * 0.62; // keep strictly on upper hock/metatarsal well above ground!
        const mp = footLocal.clone().multiplyScalar(t);
        const rad = 0.38 * (1 - 0.22 * t);
        const sgn = ai % 2 === 0 ? 1 : -1;
        const outDir = new THREE.Vector3(side * sgn * 0.65, 0.32, ai % 3 === 0 ? -0.68 : 0.68).normalize();
        const sPos = mp.clone().addScaledVector(outDir, rad * 0.92);
        const h = (0.22 - 0.06 * t) * (0.80 + thornRng() * 0.38);
        ankleThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(0, 0.7, 0.7), h * 0.40, h, 0.22));
      }
      createInstancedThorns(anklePivot, `ankleThorns_${tag}`, ankleThorns);
    }

    // Sculpted plantar central metatarsal foot-pad cushion (sits cleanly above talon tips!)
    const heelPad = new THREE.Mesh(G(new THREE.SphereGeometry(0.32, 10, 8)), matOxblood);
    heelPad.position.set(footLocal.x, footLocal.y - 0.24, footLocal.z + 0.06);
    heelPad.scale.set(1.22, 0.52, 1.35);
    anklePivot.add(heelPad);

    const toeSpecs = [
      { dir: new THREE.Vector3(side * 0.52, 0, 1.05), len: 1.35, raised: 0.0 },
      { dir: new THREE.Vector3(side * 0.04, 0, 1.18), len: 1.55, raised: 0.0 },
      { dir: new THREE.Vector3(side * -0.44, 0, 1.02), len: 1.30, raised: 0.0 },
      { dir: new THREE.Vector3(side * 0.18, 0, -0.85), len: 0.85, raised: 0.28 },
    ];
    for (const ts of toeSpecs) {
      const d = ts.dir.clone().normalize();
      const j1 = footLocal.clone().addScaledVector(d, ts.len * 0.38).add(new THREE.Vector3(0, -0.14, 0));
      const j2 = j1.clone().addScaledVector(d, ts.len * 0.36).add(new THREE.Vector3(0, -0.22, 0));
      const kn = j2.clone().addScaledVector(d, ts.len * 0.26).add(new THREE.Vector3(0, -0.12 + ts.raised, 0));
      anklePivot.add(new THREE.Mesh(tubeAlongCurve([footLocal, j1], (t) => 0.21 - 0.04 * t, 8, 10, null, true, true), matOxblood));
      anklePivot.add(new THREE.Mesh(tubeAlongCurve([j1, j2], (t) => 0.17 - 0.03 * t, 8, 10, null, true, true), matOxblood));
      anklePivot.add(new THREE.Mesh(tubeAlongCurve([j2, kn], (t) => 0.135 - 0.03 * t, 8, 10, null, true, true), matOxblood));
      // Toe knuckle bosses
      for (const kp of [j1, j2]) {
        const kb = new THREE.Mesh(G(new THREE.SphereGeometry(0.16, 8, 6)), matScarletPlate);
        kb.position.copy(kp);
        kb.scale.set(1.1, 0.85, 1.15);
        anklePivot.add(kb);
      }
      // Sculpted digital plantar pad cushion beneath each toe joint
      const toePad = new THREE.Mesh(G(new THREE.SphereGeometry(0.155, 8, 6)), matOxblood);
      toePad.position.set(j1.x, j1.y - 0.14, j1.z);
      toePad.scale.set(1.05, 0.56, 1.25);
      anklePivot.add(toePad);

      // Keratin claw-sheath collar gripping base of each sickle talon!
      anklePivot.add(new THREE.Mesh(
        tubeAlongCurve([
          kn.clone().addScaledVector(d, -0.06).add(new THREE.Vector3(0, 0.02, 0)),
          kn.clone().addScaledVector(d, 0.06).add(new THREE.Vector3(0, -0.03, 0)),
          kn.clone().addScaledVector(d, 0.14).add(new THREE.Vector3(0, -0.08, 0)),
        ], (t) => 0.155 * (1 - 0.28 * t) + 0.02, 6, 8, hornColorFn, true, true),
        matHorn,
      ));

      // Fluted curved sickle talon
      anklePivot.add(new THREE.Mesh(
        tubeAlongCurve([
          kn.clone(),
          kn.clone().addScaledVector(d, 0.24).add(new THREE.Vector3(0, -0.18, 0)),
          kn.clone().addScaledVector(d, 0.36).add(new THREE.Vector3(0, -0.44, 0)),
          kn.clone().addScaledVector(d, 0.24).add(new THREE.Vector3(0, -0.58, 0)),
        ], (t) => 0.125 * Math.pow(1 - t, 0.86) + 0.005, 14, 10, null, true, true, 0.06, 4),
        matClaw,
      ));
    }

    // --- CARAXES SIGNATURE: SECONDARY HIND-LEG STABILIZER WINGS (16x12 quad panels!) ---
    const hindWingPivot = new THREE.Group();
    hindWingPivot.name = `hindWing${side < 0 ? 'Left' : 'Right'}`;
    hindWingPivot.position.set(side * 0.30, -0.55, -0.32);
    kneePivot.add(hindWingPivot);

    // Muscular lateral fairing root blending hind-wing rays organically into shin
    hindWingPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.45, 0.25),
        new THREE.Vector3(side * 0.42, -0.35, -0.35),
        new THREE.Vector3(side * 0.25, -1.25, -0.95),
      ], (t) => 0.36 * Math.sin(t * Math.PI) + 0.12, 10, 10, null, true, true),
      matScale,
    ));

    // Leading-edge hind-wing spur claw
    hindWingPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(side * 1.1, 0.10, -0.35),
        new THREE.Vector3(side * 1.65, 0.28, 0.12),
        new THREE.Vector3(side * 2.05, 0.25, 0.48),
      ], ridgedRadius(0.11, 10), 8, 7, hornColorFn, true, true),
      matHorn,
    ));

    // 4 elongated stabilizer fin-rays fanning outward & backward (lifted cleanly above y=0 in idle!)
    const rayPts = [
      [
        new THREE.Vector3(0, 0.15, 0),
        new THREE.Vector3(side * 3.9, 0.25, -1.55),
        new THREE.Vector3(side * 8.0, 0.05, -3.35),
        new THREE.Vector3(side * 11.6, -0.25, -5.25),
      ],
      [
        new THREE.Vector3(0, -0.25, -0.35),
        new THREE.Vector3(side * 3.3, -0.38, -2.45),
        new THREE.Vector3(side * 6.6, -0.65, -4.75),
        new THREE.Vector3(side * 9.3, -0.95, -7.25),
      ],
      [
        new THREE.Vector3(0, -0.65, -0.72),
        new THREE.Vector3(side * 2.3, -0.90, -3.10),
        new THREE.Vector3(side * 4.4, -1.20, -5.55),
        new THREE.Vector3(side * 6.1, -1.48, -8.15),
      ],
      [
        new THREE.Vector3(0, -1.05, -1.0),
        new THREE.Vector3(side * 0.7, -1.42, -2.75),
        new THREE.Vector3(side * 1.1, -1.75, -4.75),
        new THREE.Vector3(side * 1.2, -1.98, -6.85),
      ],
    ];
    for (let r = 0; r < rayPts.length; r++) {
      hindWingPivot.add(new THREE.Mesh(
        tubeAlongCurve(rayPts[r], (t) => (0.17 - r * 0.032) * (1 - 0.72 * t) + 0.02, 14, 9, null, true, true),
        matOxblood,
      ));
    }

    // 3 high-resolution (16x12 quad = 17x13 vertex) scalloped crimson stabilizer panels
    const hindPanels = [];
    function buildHindPanel(ptsA, ptsB, scallopAmp, panelIdx) {
      const curveA = new THREE.CatmullRomCurve3(ptsA);
      const curveB = new THREE.CatmullRomCurve3(ptsB);
      const basePos = new Float32Array(HIND_ROWS * HIND_COLS * 3);
      const livePos = new Float32Array(HIND_ROWS * HIND_COLS * 3);
      const uvs = new Float32Array(HIND_ROWS * HIND_COLS * 2);
      const indices = [];
      const pA = new THREE.Vector3();
      const pB = new THREE.Vector3();
      const p = new THREE.Vector3();

      for (let r = 0; r < HIND_ROWS; r++) {
        const v = r / (HIND_ROWS - 1);
        curveA.getPoint(v, pA);
        curveB.getPoint(v, pB);
        for (let c = 0; c < HIND_COLS; c++) {
          const u = c / (HIND_COLS - 1);
          p.copy(pA).lerp(pB, u);
          const sc = scallopAmp * Math.sin(Math.PI * u) * (v * v * v);
          p.x -= side * sc * 0.68;
          p.z += sc * 0.70;
          p.y -= 0.24 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
          const idx = (r * HIND_COLS + c) * 3;
          basePos[idx] = livePos[idx] = p.x;
          basePos[idx + 1] = livePos[idx + 1] = p.y;
          basePos[idx + 2] = livePos[idx + 2] = p.z;
          const uidx = (r * HIND_COLS + c) * 2;
          uvs[uidx] = u;
          uvs[uidx + 1] = v;
        }
      }
      for (let r = 0; r < HIND_ROWS - 1; r++) {
        for (let c = 0; c < HIND_COLS - 1; c++) {
          const a = r * HIND_COLS + c;
          const b = a + HIND_COLS;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const geo = G(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(livePos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, matMembrane);
      m.name = `hindWingMembrane_${tag}_${panelIdx}`;
      hindWingPivot.add(m);
      hindPanels.push({ geo, basePos, livePos, panelIdx });
    }

    buildHindPanel(rayPts[0], rayPts[1], 1.20, 0);
    buildHindPanel(rayPts[1], rayPts[2], 1.10, 1);
    buildHindPanel(rayPts[2], rayPts[3], 0.92, 2);

    hindWings.push({ side, pivot: hindWingPivot, panels: hindPanels });
    legs.push({ side, pivot, kneePivot, anklePivot });
  }

  buildLegWithHindWing(-1);
  buildLegWithHindWing(1);

  // Snap both hind legs so curved sickle talon tips rest EXACTLY on y = 0.00!
  group.updateMatrixWorld(true);
  const snapBox = new THREE.Box3();
  for (const leg of legs) {
    snapBox.setFromObject(leg.anklePivot);
    if (Number.isFinite(snapBox.min.y)) {
      leg.pivot.position.y -= snapBox.min.y;
    }
  }
  group.updateMatrixWorld(true);

  /* ------------------------------------------------------------------ *
   * 3. ULTRA-LONG WHIP TAIL (~25.6 m, 12 sculpted segments w/ collars,
   *    staggered dorsal crest sail, flanking osteoderms, & whip-spade)
   * ------------------------------------------------------------------ */
  const TAIL_SEGS = 12;
  const tailLens = [2.95, 2.75, 2.65, 2.45, 2.35, 2.25, 2.15, 2.05, 1.95, 1.85, 1.65, 1.55]; // exact 66.0m total Z in idle!
  const tailSegments = [];
  tailRoot.position.set(0, BODY_Y - 0.4, TORSO_REAR_Z);
  {
    let parent = tailRoot;
    for (let i = 0; i < TAIL_SEGS; i++) {
      const t0 = i / TAIL_SEGS;
      const t1 = (i + 1) / TAIL_SEGS;
      const r0 = Math.max(0.08, 1.32 * Math.pow(1 - t0, 1.24));
      const r1 = Math.max(0.05, 1.32 * Math.pow(1 - t1, 1.24));
      const len = tailLens[i];

      const seg = new THREE.Group();
      seg.name = `tailSegment_${i}`;
      if (i === 0) tailRoot.add(seg);
      else { seg.position.set(0, 0, -tailLens[i - 1]); parent.add(seg); }
      parent = seg;
      tailSegments.push(seg);

      const ridge = 0.30 * (1 - t0 * 0.72);
      const rings = [
        { z: 0.24, cx: 0, cy: 0, rx: r0 * 1.12, ry: r0 * 1.12, ridge: ridge * 0.6, keel: 0.08 * (1 - t0), sq: 0.96 },
        { z: 0.0, cx: 0, cy: 0, rx: r0, ry: r0, ridge, keel: 0.12 * (1 - t0), rib: 0.08, sq: 0.96 },
        { z: -len * 0.5, cx: 0, cy: 0, rx: (r0 + r1) * 0.5, ry: (r0 + r1) * 0.5, ridge: ridge * 0.8, keel: 0.09 * (1 - t0), sq: 0.96 },
        { z: -len, cx: 0, cy: 0, rx: r1, ry: r1, ridge: ridge * 0.55, keel: 0.05 * (1 - t0), sq: 0.96 },
      ];
      const tailSegGeo = craggyDisplace(
        sculptedLoft(subdivideRings(rings, 2), 20, false, false),
        0.056 * (1 - t0 * 0.70), 2.4, 0.24, 3.1 + i * 1.7, 'z',
      );
      seg.add(new THREE.Mesh(tailSegGeo, matScale));

      // Ventral caudal scutes
      const sc = new THREE.Mesh(scuteGeometry(r0 * 1.32, 0.14 * (1 - t0 * 0.55), len * 0.92, 5, 2, false), matOxblood);
      sc.position.set(0, -(r0 + r1) * 0.48 + 0.04, -len * 0.94);
      seg.add(sc);

      // Continuous dorsal crest blades + translucent crimson webbing + flush lateral osteoderms
      const tops = [];
      for (let b = 0; b < 3; b++) {
        const frac = 0.16 + b * 0.32;
        const bz = -len * frac;
        const br = r0 + (r1 - r0) * frac;
        const topY = br + ridge * 0.75;
        const h = (0.62 * (1 - t0 * 0.65)) * (1 - b * 0.10);
        const blade = crestBlade(h, 0.14 * (1 - t0 * 0.52), 0.44, matScarletPlate, 5);
        blade.position.set(0, topY - 0.06, bz);
        seg.add(blade);
        tops.push({ baseY: topY - 0.03, tipY: topY + h * 0.62, z: bz });
      }
      for (let b = 1; b < tops.length; b++) {
        seg.add(crestWeb(tops[b - 1].baseY, tops[b - 1].tipY, tops[b - 1].z, tops[b].baseY, tops[b].tipY, tops[b].z, matCrestWeb));
      }
      if (i < 8) {
        for (const s of [-1, 1]) {
          const latOsteo = new THREE.Mesh(osteodermTile(0.26 * (1 - t0 * 0.5), 0.10 * (1 - t0 * 0.4), 0.55, 0.4), matHeadScale);
          latOsteo.position.set(s * r0 * 0.84, r0 * 0.35, -len * 0.45);
          latOsteo.rotation.z = s * -0.95;
          seg.add(latOsteo);
        }
      }

      // V4 instanced 3D caudal osteoderms along dorsal & dorsolateral whip tail (~110 instances total!)
      if (i < 10) {
        const tailEntries = [];
        const tAngs = [0.36, -0.36, 0.88, -0.88];
        for (let r = 0; r < 3; r++) {
          const fz = -len * (0.16 + r * 0.33);
          const rr = r0 + (r1 - r0) * (0.16 + r * 0.33);
          for (let ai = 0; ai < tAngs.length; ai++) {
            const ang = Math.PI * 0.5 + tAngs[ai] + (osteoRng() - 0.5) * 0.08;
            const sc = Math.max(0.14, rr * 0.38) * (0.85 + osteoRng() * 0.28);
            tailEntries.push(makeLoftScaleEntry(
              rings, fz, ang,
              sc * 0.85, sc * 0.32, sc * 1.15,
              0.34, 0.09, Math.abs(tAngs[ai]) < 0.5 ? 1 : -1,
            ));
          }
        }
        createInstancedOsteoderms(seg, `tailOsteo_${i}`, tailEntries);
      }

      // V5 craggy dorsolateral flanking spike rows + lateral caudal keel barbs down all 12 tail segments (~300 total!)
      {
        const tailThornEntries = [];
        const tSpAngs = [0.28, -0.28, 0.74, -0.74, 1.32, -1.32];
        const rowsPerSeg = i < 9 ? 4 : 3;
        for (let r = 0; r < rowsPerSeg; r++) {
          const rf = (r + 0.35) / rowsPerSeg;
          const fz = -len * rf;
          const rr = r0 + (r1 - r0) * rf;
          for (let ai = 0; ai < tSpAngs.length; ai++) {
            if (i >= 9 && ai >= 4) continue;
            const ang = Math.PI * 0.5 + tSpAngs[ai] + (thornRng() - 0.5) * 0.08;
            const isDors = ai < 2;
            const h = Math.max(0.08, rr * (isDors ? 0.52 : 0.34)) * (0.76 + thornRng() * 0.44);
            tailThornEntries.push(makeLoftThornEntry(
              rings, fz, ang, h * 0.36, h, 0.20, isDors ? 0.22 : 0.30, isDors ? 1 : -1,
            ));
          }
        }
        createInstancedThorns(seg, `tailThorns_${i}`, tailThornEntries);
      }
    }

    // Sleek elongated tapered whip-spade fin at tail tip (no protruding cross-stick!)
    const lastTail = tailSegments[TAIL_SEGS - 1];
    const tailTipZ = -tailLens[TAIL_SEGS - 1] + 0.16;
    const dorsalSpade = crestBlade(1.90, 0.36, 0.0, matScarletPlate, 7);
    dorsalSpade.rotation.x = -Math.PI * 0.5;
    dorsalSpade.position.set(0, 0.02, tailTipZ);
    lastTail.add(dorsalSpade);

    const ventralSpade = crestBlade(1.15, 0.24, 0.0, matCrestWeb, 6);
    ventralSpade.rotation.set(-Math.PI * 0.5, 0, Math.PI);
    ventralSpade.position.set(0, -0.02, tailTipZ + 0.25);
    lastTail.add(ventralSpade);
  }

  /* ------------------------------------------------------------------ *
   * 4. HYPER-ELONGATED SERPENTINE NECK (~22.4 m, 12 sculpted segments)
   *    Organic tracheal throat rings, sternocleidomastoid muscle ridges,
   *    staggered dorsal crest + crimson webbing, lateral serrated frills
   * ------------------------------------------------------------------ */
  const NECK_SEGS = 12;
  const NECK_SEG_LEN = CARAXES_SPEC.neck_length_m / NECK_SEGS; // ~1.867 m each
  const neckSegments = [];
  neckRoot.position.set(0, BODY_Y - 0.02, TORSO_FRONT_Z - 0.12);

  {
    let parent = neckRoot;
    for (let i = 0; i < NECK_SEGS; i++) {
      const t0 = i / NECK_SEGS;
      const t1 = (i + 1) / NECK_SEGS;
      const r0 = 1.44 - 0.64 * t0 + 0.06 * Math.sin(t0 * Math.PI);
      const r1 = 1.44 - 0.64 * t1 + 0.06 * Math.sin(t1 * Math.PI);

      const seg = new THREE.Group();
      seg.name = `neckSegment_${i}`;
      seg.position.set(0, 0, i === 0 ? 0 : NECK_SEG_LEN);
      parent.add(seg);
      parent = seg;
      neckSegments.push(seg);

      const ridge = 0.28 * (1 - t0 * 0.32);
      const rings = i === 0
        ? [
          // Rear internal skirt tucked strictly INSIDE torsoMesh (~0.88-0.93x torso radius -> ZERO intersection rim!)
          { z: -0.92, cx: 0, cy: 0.04, rx: 1.48, ry: 1.56, ridge: ridge * 0.72, keel: 0.18, rib: 0.08, sq: 0.95 },
          { z: -0.44, cx: 0, cy: 0.02, rx: 1.47, ry: 1.55, ridge: ridge * 0.88, keel: 0.18, rib: 0.09, sq: 0.95 },
          // Exact 1:1 tangential mate at neckRoot (z = 0.0 -> torso z = 6.48: rx=1.46, ry=1.54!)
          { z: 0.0,   cx: 0, cy: 0.00, rx: 1.46, ry: 1.54, ridge: 0.30, keel: 0.18, rib: 0.09, sq: 0.95 },
          { z: NECK_SEG_LEN * 0.5, cx: 0, cy: 0, rx: (r0 + r1) * 0.5, ry: (r0 + r1) * 0.52, ridge: ridge * 0.88, keel: 0.14, rib: 0.09, sq: 0.95 },
          { z: NECK_SEG_LEN, cx: 0, cy: 0, rx: r1, ry: r1, ridge: ridge * 0.72, keel: 0.10, sq: 0.95 },
        ]
        : [
          { z: -0.22, cx: 0, cy: 0, rx: r0 * 1.04, ry: r0 * 1.04, ridge: ridge * 0.55, keel: 0.08, sq: 0.96 },
          { z: 0.0, cx: 0, cy: 0, rx: r0, ry: r0, ridge, keel: 0.14, rib: 0.10, sq: 0.95 },
          { z: NECK_SEG_LEN * 0.5, cx: 0, cy: 0, rx: (r0 + r1) * 0.5, ry: (r0 + r1) * 0.5, ridge: ridge * 0.88, keel: 0.12, rib: 0.09, sq: 0.95 },
          { z: NECK_SEG_LEN, cx: 0, cy: 0, rx: r1, ry: r1, ridge: ridge * 0.72, keel: 0.10, sq: 0.95 },
        ];
      const neckSegGeo = craggyDisplace(
        sculptedLoft(subdivideRings(rings, 2), 24, false, false),
        0.058 * (1 - t0 * 0.25), 2.5, i === 0 ? 0.38 : 0.24, 5.4 + i * 1.3, 'z',
      );
      seg.add(new THREE.Mesh(neckSegGeo, matScale));

      // Sculpted organic tracheal cartilage throat rings (3 ventral half-rings per segment!)
      for (let tr = 0; tr < 3; tr++) {
        const tf = 0.16 + tr * 0.33;
        const tz = NECK_SEG_LEN * tf;
        const trR = r0 + (r1 - r0) * tf;
        const pts = [];
        for (let aIdx = 0; aIdx <= 6; aIdx++) {
          const ang = -Math.PI * 0.86 + (aIdx / 6) * (Math.PI * 0.72);
          pts.push(new THREE.Vector3(Math.cos(ang) * trR * 0.98, Math.sin(ang) * trR * 1.03, tz + Math.sin(ang) * 0.06));
        }
        seg.add(new THREE.Mesh(
          tubeAlongCurve(pts, (t) => (0.082 - t0 * 0.026) * Math.sin(t * Math.PI) + 0.022, 8, 6, null, true, true),
          matOxblood,
        ));
      }

      // Sternocleidomastoid & upper cervical lateral muscle ridges
      for (const s of [-1, 1]) {
        // Lower ventral-lateral sternocleidomastoid cord
        seg.add(new THREE.Mesh(
          tubeAlongCurve([
            new THREE.Vector3(s * r0 * 0.94, -0.22 * r0, -0.05),
            new THREE.Vector3(s * (r0 + r1) * 0.51, -0.28 * (r0 + r1) * 0.5, NECK_SEG_LEN * 0.5),
            new THREE.Vector3(s * r1 * 0.94, -0.22 * r1, NECK_SEG_LEN + 0.05),
          ], () => 0.13 * (1 - t0 * 0.32), 8, 6, null, false, false),
          matOxblood,
        ));
        // Upper dorsolateral cervical muscle ridge
        seg.add(new THREE.Mesh(
          tubeAlongCurve([
            new THREE.Vector3(s * r0 * 0.74, 0.52 * r0, -0.05),
            new THREE.Vector3(s * (r0 + r1) * 0.40, 0.56 * (r0 + r1) * 0.5, NECK_SEG_LEN * 0.5),
            new THREE.Vector3(s * r1 * 0.74, 0.52 * r1, NECK_SEG_LEN + 0.05),
          ], () => 0.12 * (1 - t0 * 0.30), 8, 6, null, false, false),
          matScale,
        ));
      }

      // Staggered dorsal crest blades + translucent crimson crest webbing
      const tops = [];
      for (let b = 0; b < 3; b++) {
        const bf = 0.16 + b * 0.33;
        const bz = NECK_SEG_LEN * bf;
        const br = r0 + (r1 - r0) * bf;
        const topY = br + ridge * 0.76;
        const h = (0.50 - t0 * 0.16) * (b === 1 ? 1.08 : 0.90);
        const blade = crestBlade(h, 0.13, 0.38, matScarletPlate, 5);
        blade.position.set(0, topY - 0.05, bz);
        seg.add(blade);
        tops.push({ baseY: topY - 0.03, tipY: topY + h * 0.62, z: bz });
      }
      for (let b = 1; b < tops.length; b++) {
        seg.add(crestWeb(tops[b - 1].baseY, tops[b - 1].tipY, tops[b - 1].z, tops[b].baseY, tops[b].tipY, tops[b].z, matCrestWeb));
      }

      // Flush textured cervical dorsal osteoderms flanking the spine
      for (const s of [-1, 1]) {
        const neckPlate = new THREE.Mesh(osteodermTile(0.32 * (1 - t0 * 0.25), 0.11, 0.62, 0.40), matHeadScale);
        neckPlate.position.set(s * r0 * 0.48, r0 * 0.80, NECK_SEG_LEN * 0.5);
        neckPlate.rotation.z = s * -0.48;
        seg.add(neckPlate);
      }

      // Caraxes HBO signature: lateral serrated neck frill ridge & bone-tan spines along mid-to-upper neck!
      if (i >= 3) {
        const frillBoost = (i - 2) / 9;
        for (const s of [-1, 1]) {
          // Fleshy lateral frill keel supporting the serrated spines
          seg.add(new THREE.Mesh(
            tubeAlongCurve([
              new THREE.Vector3(s * r0 * 0.96, -0.02, 0.0),
              new THREE.Vector3(s * (r0 + r1) * 0.53 + s * 0.08 * frillBoost, -0.05, NECK_SEG_LEN * 0.5),
              new THREE.Vector3(s * r1 * 0.96, -0.02, NECK_SEG_LEN),
            ], () => 0.08 + 0.04 * frillBoost, 6, 5, null, false, false),
            matOxblood,
          ));
          const spikeCount = i >= 8 ? 3 : 2;
          for (let f = 0; f < spikeCount; f++) {
            const ff = (f + 0.4) / spikeCount;
            const fz = NECK_SEG_LEN * ff;
            const fr = r0 + (r1 - r0) * ff;
            const spLen = 0.42 + 0.34 * frillBoost + (f % 2) * 0.08;
            seg.add(new THREE.Mesh(
              tubeAlongCurve([
                new THREE.Vector3(s * fr * 0.94, -0.02, fz),
                new THREE.Vector3(s * (fr + spLen * 0.58), -0.10 - spLen * 0.14, fz - spLen * 0.42),
                new THREE.Vector3(s * (fr + spLen * 0.92), -0.18 - spLen * 0.24, fz - spLen * 0.82),
              ], ridgedRadius(0.058 + 0.022 * frillBoost, 12), 7, 6, hornColorFn, true, true),
              matHorn,
            ));
          }
        }
      }

      // 2 overlapping ventral throat scutes per segment
      for (let vs = 0; vs < 2; vs++) {
        const vf = vs * 0.48;
        const vr = r0 + (r1 - r0) * vf;
        const sc = new THREE.Mesh(scuteGeometry(vr * 1.26, 0.14, NECK_SEG_LEN * 0.52, 6, 2, false), matOxblood);
        sc.position.set(0, -vr + 0.05, NECK_SEG_LEN * (0.04 + vf));
        seg.add(sc);
      }

      // V4 instanced 3D cervical osteoderm armor scales along all 12 serpentine neck segments (21/seg = 252!)
      {
        const neckEntries = [];
        const nAngs = [0.28, -0.28, 0.62, -0.62, 0.98, -0.98, 1.34, -1.34];
        for (let r = 0; r < 3; r++) {
          const rf = 0.14 + r * 0.34;
          const nz = NECK_SEG_LEN * rf;
          const nr = r0 + (r1 - r0) * rf;
          for (let ai = 0; ai < nAngs.length; ai++) {
            // Skip bottom-most row on alternating rows to keep natural staggered density (~21/seg)
            if (r === 1 && ai >= 6) continue;
            const ang = Math.PI * 0.5 + nAngs[ai] + (osteoRng() - 0.5) * 0.08;
            const zJit = nz + ((ai % 2) - 0.5) * 0.16;
            const isTop = Math.abs(nAngs[ai]) < 0.50;
            const sc = nr * (isTop ? 0.34 : 0.27) * (0.86 + osteoRng() * 0.28);
            neckEntries.push(makeLoftScaleEntry(
              rings, zJit, ang,
              sc * 0.88, sc * (isTop ? 0.36 : 0.28), sc * 1.22,
              0.34, 0.10, isTop ? 1 : -1,
            ));
          }
        }
        createInstancedOsteoderms(seg, `neckOsteo_${i}`, neckEntries);
      }

      // V5 craggy dorsolateral flanking spike rows & lateral neck dermal thorns across all 12 serpentine neck segments (~384 total!)
      {
        const neckThornEntries = [];
        const nSpAngs = [0.24, -0.24, 0.62, -0.62, 1.12, -1.12, 1.62, -1.62];
        for (let r = 0; r < 4; r++) {
          const rf = 0.12 + r * 0.25;
          const nz = NECK_SEG_LEN * rf;
          const nr = r0 + (r1 - r0) * rf;
          for (let ai = 0; ai < nSpAngs.length; ai++) {
            const ang = Math.PI * 0.5 + nSpAngs[ai] + (thornRng() - 0.5) * 0.08;
            const zJit = nz + ((ai % 2) - 0.5) * 0.12;
            const isDors = ai < 2;
            const isLat = ai >= 4 && ai < 6;
            const h = nr * (isDors ? 0.42 : isLat ? 0.30 : 0.22) * (0.76 + thornRng() * 0.44);
            neckThornEntries.push(makeLoftThornEntry(
              rings, zJit, ang, h * 0.36, h, 0.22, isDors ? 0.20 : 0.28, isDors ? 1 : -1,
            ));
          }
        }
        createInstancedThorns(seg, `neckThorns_${i}`, neckThornEntries);
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * 5. CLOSE-UP CINEMA-GRADE SKULL & ARTICULATED JAW (~4.8 m)
   *    HBO ref 01_main.jpg & 02_ref_1.png fidelity:
   *    - Broad angular armored cranium & overhanging brow hoods
   *    - Vaulted palate with palatal rugae + recessed dark pharynx tunnel
   *    - Dynamic stretching buccal/jaw-hinge cheek membranes (ZERO gaps!)
   *    - 50 varied root-tinted fangs/needle teeth seated cleanly in gums
   *    - Organically gnarled fluted V-horns + 36 tiered beard-frill spikes
   *    - Deeply recessed fiery amber-gold slit eyes with crisp eyelid folds
   * ------------------------------------------------------------------ */
  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0, NECK_SEG_LEN);
  neckSegments[NECK_SEGS - 1].add(headGroup);

  // Broad angular diamond cranium tapering to muscular canine snout with vaulted upper oral cavity
  const skullRings = [
    { z: -0.60, cx: 0, cy: 0.04, rx: 0.86, ry: 0.72, ridge: 0.14, flatTop: 0.12, sq: 0.90 },
    { z: 0.05,  cx: 0, cy: 0.16, rx: 1.24, ry: 0.94, ridge: 0.16, flatTop: 0.24, rib: 0.14, brow: 0.20, sq: 0.74 },
    { z: 0.75,  cx: 0, cy: 0.16, rx: 1.32, ry: 0.92, ridge: 0.14, flatTop: 0.26, rib: 0.16, brow: 0.34, mouthArch: 0.24, sq: 0.72 },
    { z: 1.45,  cx: 0, cy: 0.12, rx: 1.18, ry: 0.84, ridge: 0.14, flatTop: 0.24, rib: 0.12, brow: 0.40, eyeRecess: 1.0, mouthArch: 0.34, sq: 0.72 }, // heavy brow shelf + orbital socket
    { z: 1.85,  cx: 0, cy: 0.08, rx: 1.04, ry: 0.75, ridge: 0.14, flatTop: 0.20, rib: 0.12, brow: 0.30, eyeRecess: 0.85, mouthArch: 0.33, sq: 0.75 },
    { z: 2.25,  cx: 0, cy: 0.03, rx: 0.88, ry: 0.66, ridge: 0.15, flatTop: 0.16, rib: 0.16, brow: 0.10, mouthArch: 0.30, sq: 0.78 },
    { z: 2.85,  cx: 0, cy: -0.01, rx: 0.74, ry: 0.56, ridge: 0.14, flatTop: 0.14, rib: 0.18, mouthArch: 0.26, sq: 0.82 },
    { z: 3.55,  cx: 0, cy: -0.02, rx: 0.62, ry: 0.48, ridge: 0.14, flatTop: 0.10, rib: 0.20, mouthArch: 0.20, sq: 0.82 },
    { z: 4.22,  cx: 0, cy: 0.02, rx: 0.52, ry: 0.42, ridge: 0.12, rib: 0.18, mouthArch: 0.14, sq: 0.84 }, // muscular canine muzzle
    { z: 4.62,  cx: 0, cy: -0.01, rx: 0.40, ry: 0.33, ridge: 0.08, mouthArch: 0.08, sq: 0.88 },
    { z: 4.82,  cx: 0, cy: -0.06, rx: 0.24, ry: 0.22, sq: 0.94 },
  ];
  const skullMesh = new THREE.Mesh(sculptedLoft(skullRings, 44, true, true), matHeadScale);
  skullMesh.name = 'skull';
  headGroup.add(skullMesh);

  // V4 TRUE 3D INSTANCED FACIAL OSTEODERM ARMOR MOSAIC (~170 scales on cranium, forehead, brow & snout!)
  {
    const headEntries = [];
    // 1) Broad diamond forehead & nasal bridge crown scales (HBO 02_ref_1.png terracotta-scarlet armor mosaic!)
    for (let z = -0.35; z <= 4.15; z += 0.34) {
      const p = profileAt(skullRings, z);
      const isCrown = z < 2.2;
      const latAngles = isCrown
        ? [0.0, 0.22, -0.22, 0.46, -0.46, 0.72, -0.72, 1.02, -1.02, 1.32, -1.32]
        : [0.0, 0.28, -0.28, 0.60, -0.60, 0.96, -0.96, 1.28, -1.28];
      for (let ai = 0; ai < latAngles.length; ai++) {
        const aOff = latAngles[ai];
        const ang = Math.PI * 0.5 + aOff + (osteoRng() - 0.5) * 0.06;
        const zJit = z + ((ai % 2) - 0.5) * 0.14;
        if (zJit < -0.45 || zJit > 4.25) continue;
        // Skip carved orbital eye sockets & nostrils cleanly!
        if (zJit > 1.15 && zJit < 2.15 && Math.abs(aOff) > 0.75 && Math.abs(aOff) < 1.38) continue;
        if (zJit > 3.72 && Math.abs(aOff) > 0.18 && Math.abs(aOff) < 0.92) continue;

        const centerBoost = Math.abs(aOff) < 0.35 ? 1.18 : (Math.abs(aOff) < 0.80 ? 1.0 : 0.78);
        const taper = 0.56 + 0.44 * Math.max(0, 1 - zJit / 4.6);
        const baseS = 0.28 * centerBoost * taper * (0.86 + osteoRng() * 0.28);
        const colBias = Math.abs(aOff) < 0.55 ? (osteoRng() > 0.38 ? 1 : 0) : (osteoRng() > 0.5 ? 0 : 2);
        headEntries.push(makeLoftScaleEntry(
          skullRings, zJit, ang,
          baseS * 0.92, baseS * (Math.abs(aOff) < 0.5 ? 0.32 : 0.26), baseS * 1.18,
          0.36, 0.07, colBias,
        ));
      }
    }
    // 2) Rugged armored osteoderm scales lining the upper brow shelves
    for (const s of [-1, 1]) {
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.66, 0.84, 0.70),
        new THREE.Vector3(s * 1.24, 0.86, 1.38),
        new THREE.Vector3(s * 1.16, 0.74, 1.88),
        new THREE.Vector3(s * 0.70, 0.46, 2.46),
      ]);
      for (let bi = 0; bi < 7; bi++) {
        const bt = 0.12 + (bi / 6) * 0.74;
        const bPt = browCurve.getPoint(bt);
        const bTan = browCurve.getTangent(bt);
        const bRad = 0.24 * Math.sin(bt * Math.PI) + 0.024;
        const bNorm = new THREE.Vector3(s * 0.45, 0.88, 0.08).normalize();
        const sPos = bPt.clone().addScaledVector(bNorm, bRad * 0.84);
        const sc = (0.24 + 0.06 * Math.sin(bt * Math.PI)) * (0.9 + osteoRng() * 0.2);
        headEntries.push(makeCurveScaleEntry(sPos, bNorm, bTan, sc * 0.95, sc * 0.34, sc * 1.15, 0.35, 0.12, 1));
      }
    }
    createInstancedOsteoderms(headGroup, 'headOsteoderms', headEntries);
  }

  // Flush layered facial osteoderm armor tile mosaic across broad forehead, crown & nasal bridge (HBO 02_ref_1.png!)
  const crownTileZ = [0.10, 0.62, 1.14, 1.66, 2.16, 2.64, 3.12, 3.60];
  for (let i = 0; i < crownTileZ.length; i++) {
    const pz = crownTileZ[i];
    const p = profileAt(skullRings, pz);
    const tileW = p.rx * (i < 4 ? 0.50 : 0.42);
    const tileH = i < 4 ? 0.065 : 0.052;
    const tileL = i < 4 ? 0.52 : 0.44;
    const plate = new THREE.Mesh(osteodermTile(tileW, tileH, tileL, 0.20), i % 2 === 0 ? matScarletPlate : matHeadScale);
    plate.position.set(0, p.cy + p.ry * 0.70, pz);
    plate.rotation.x = i < 2 ? -0.04 : 0.07;
    headGroup.add(plate);

    // Paired flush flanking cranial osteoderm scales embedded cleanly into skull surface
    if (i < 5) {
      for (const s of [-1, 1]) {
        const flankTile = new THREE.Mesh(
          osteodermTile(p.rx * 0.36, tileH * 0.76, tileL * 0.84, 0.20),
          (i + (s > 0 ? 1 : 0)) % 2 === 0 ? matHeadScale : matScarletPlate,
        );
        flankTile.position.set(s * p.rx * 0.40, p.cy + p.ry * 0.60, pz - 0.06);
        flankTile.rotation.set(0.06, s * -0.10, s * -0.44);
        headGroup.add(flankTile);
      }
    }
  }

  // Prominent forward-flaring canine nostrils (distinct HBO reference trait!)
  for (const s of [-1, 1]) {
    // Raised outer fleshy-scaly nostril scroll ring
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.16, 0.30, 3.82),
        new THREE.Vector3(s * 0.34, 0.34, 4.18),
        new THREE.Vector3(s * 0.32, 0.20, 4.54),
        new THREE.Vector3(s * 0.17, 0.15, 4.62),
      ], (t) => 0.115 * Math.sin(t * Math.PI * 0.85 + 0.2) + 0.035, 14, 10, null, true, true),
      matHeadScale,
    ));
    // Inner nostril rim boss
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.12, 0.25, 4.10),
        new THREE.Vector3(s * 0.14, 0.28, 4.44),
        new THREE.Vector3(s * 0.13, 0.18, 4.60),
      ], (t) => 0.065 * (1 - 0.25 * t), 8, 8, null, true, true),
      matScarletPlate,
    ));
    // Deep recessed dark oval nasal cavity (prominent forward-flaring HBO canine nostril!)
    const cav = new THREE.Mesh(G(new THREE.SphereGeometry(0.120, 12, 10)), matMouth);
    cav.scale.set(0.82, 0.74, 1.30);
    cav.position.set(s * 0.235, 0.225, 4.54);
    cav.rotation.y = s * 0.26;
    headGroup.add(cav);
  }

  // Heavy gnarled overhanging brow plates, organically fluted V-horns, deeply recessed amber slit eyes & upper cheek frill!
  const cheekFlaps = [];
  for (const s of [-1, 1]) {
    // 1) Heavy armored supraorbital brow hood tapering seamlessly into cranium & snout (zero blunt cap!)
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.66, 0.84, 0.70),
        new THREE.Vector3(s * 1.24, 0.86, 1.38),
        new THREE.Vector3(s * 1.16, 0.74, 1.88),
        new THREE.Vector3(s * 0.70, 0.46, 2.46),
      ], (t) => 0.24 * Math.sin(t * Math.PI) + 0.024, 16, 12, null, true, true),
      matHeadScale,
    ));

    // 2) PRIMARY GNARLED FLUTED V-HORN w/ finer 7-flute keratin grooves & asymmetric battle-nicks!
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.74, 0.84, 1.24),
        new THREE.Vector3(s * 1.18, 1.32, 0.52),
        new THREE.Vector3(s * 1.64, 1.84, -0.28),
        new THREE.Vector3(s * 2.04, 2.30, -1.04),
        new THREE.Vector3(s * 2.26, 2.54, -1.52),
      ], gnarledHornRadius(0.28, 52, 110, s > 0 ? 0.56 : 0.38, s > 0 ? 0.15 : 0.12), 46, 16, browHornColorFn, true, true, 0.088, 7),
      matHorn,
    ));
    // Basal bony horn-crown collar + rough bony knob spur near V-horn root
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.94, 0.98, 0.88),
        new THREE.Vector3(s * 1.36, 1.18, 0.48),
        new THREE.Vector3(s * 1.62, 1.28, 0.12),
      ], gnarledHornRadius(0.12, 24, 52), 12, 8, hornColorFn, true, true, 0.07, 5),
      matHorn,
    ));

    // 3) Secondary rear occipital cranial horn
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.62, 0.84, 0.22),
        new THREE.Vector3(s * 0.92, 1.18, -0.58),
        new THREE.Vector3(s * 1.16, 1.40, -1.48),
      ], gnarledHornRadius(0.16, 30, 64), 22, 10, hornColorFn, true, true, 0.07, 6),
      matHorn,
    ));
    // Tertiary lower temporal cranial horn behind eye
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.98, 0.48, 0.42),
        new THREE.Vector3(s * 1.36, 0.58, -0.22),
        new THREE.Vector3(s * 1.62, 0.62, -0.88),
      ], gnarledHornRadius(0.11, 20, 44), 14, 8, hornColorFn, true, true, 0.06, 5),
      matHorn,
    ));

    // 4) DEEPLY RECESSED FIERY AMBER-GOLD SLIT EYE + WET GLOSSY CORNEAL DOME + TEAR-DUCT CARUNCLE
    const socket = new THREE.Mesh(G(new THREE.SphereGeometry(0.26, 12, 10)), matMouth);
    socket.scale.set(0.82, 0.90, 1.18);
    socket.position.set(s * 0.94, 0.40, 1.65);
    headGroup.add(socket);

    const eye = new THREE.Mesh(G(new THREE.SphereGeometry(0.195, 20, 16)), matEye);
    eye.position.set(s * 1.02, 0.41, 1.68);
    eye.rotation.y = s * 0.58; // fierce outward-forward predatory gaze
    headGroup.add(eye);

    // Glossy clearcoat wet corneal lens dome for lifelike studio catchlights
    const cornea = new THREE.Mesh(G(new THREE.SphereGeometry(0.206, 20, 16)), matCornea);
    cornea.position.copy(eye.position);
    cornea.rotation.copy(eye.rotation);
    cornea.userData.noShadow = true;
    headGroup.add(cornea);

    // Sculpted moist inner tear-duct caruncle at anterior orbital corner
    const caruncle = new THREE.Mesh(G(new THREE.SphereGeometry(0.052, 8, 6)), matGum);
    caruncle.position.set(s * 0.97, 0.38, 1.94);
    caruncle.scale.set(0.85, 0.72, 1.30);
    headGroup.add(caruncle);

    // Sculpted thick scaly upper eyelid fold curving cleanly over top of eyeball
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.90, 0.56, 1.38),
        new THREE.Vector3(s * 1.14, 0.60, 1.66),
        new THREE.Vector3(s * 1.10, 0.52, 1.92),
        new THREE.Vector3(s * 0.92, 0.40, 2.06),
      ], (t) => 0.082 * Math.sin(t * Math.PI) + 0.020, 12, 9, null, true, true),
      matHeadScale,
    ));
    // Sculpted lower eyelid fold + suborbital scaly cheekbone rim
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.90, 0.25, 1.40),
        new THREE.Vector3(s * 1.13, 0.22, 1.67),
        new THREE.Vector3(s * 1.08, 0.27, 1.92),
        new THREE.Vector3(s * 0.92, 0.35, 2.06),
      ], (t) => 0.078 * Math.sin(t * Math.PI) + 0.020, 12, 9, null, true, true),
      matOxblood,
    ));

    // 5) Sculpted muscular upper maxillary lip rim framing the dentition cleanly
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.92, -0.46, 1.15),
        new THREE.Vector3(s * 0.78, -0.43, 2.25),
        new THREE.Vector3(s * 0.60, -0.37, 3.35),
        new THREE.Vector3(s * 0.46, -0.31, 4.18),
        new THREE.Vector3(s * 0.22, -0.24, 4.66),
      ], (t) => 0.125 * (1 - 0.36 * t) + 0.032, 16, 9, null, true, true),
      matHeadScale,
    ));

    // Sculpted inner upper dark-crimson alveolar gum-socket ridge (tucked cleanly inside lip!)
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.74, -0.46, 1.38),
        new THREE.Vector3(s * 0.64, -0.42, 2.38),
        new THREE.Vector3(s * 0.48, -0.36, 3.40),
        new THREE.Vector3(s * 0.36, -0.31, 4.18),
        new THREE.Vector3(s * 0.16, -0.26, 4.60),
      ], (t) => 0.095 * (1 - 0.32 * t) + 0.028, 14, 8, null, true, true),
      matGum,
    ));

    // 6) UPPER CHEEK BEARD-FRILL PAD + 10 MULTI-TIERED BONE-TAN SPIKES PER SIDE!
    const upperCheekPad = new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.86, 0.08, 1.65),
        new THREE.Vector3(s * 1.14, -0.08, 0.92),
        new THREE.Vector3(s * 1.18, -0.22, 0.18),
        new THREE.Vector3(s * 0.90, -0.24, -0.48),
      ], (t) => 0.25 * Math.sin(t * Math.PI) + 0.025, 12, 9, null, true, true),
      matOxblood,
    );
    headGroup.add(upperCheekPad);

    // 14 varied multi-angle weathered bone-tan cheek & ear/temporal beard-frill spikes rooted into upperCheekPad (HBO 02_ref_1.png!)
    const upperSpikeSpecs = [
      { bx: 0.96, by: 0.12, bz: 1.48, len: 0.56, r: 0.082, dy: -0.12, dz: -0.58 },
      { bx: 1.06, by: 0.04, bz: 1.16, len: 0.74, r: 0.096, dy: -0.18, dz: -0.66 },
      { bx: 1.12, by: -0.05, bz: 0.82, len: 0.90, r: 0.106, dy: -0.24, dz: -0.74 },
      { bx: 1.14, by: -0.14, bz: 0.46, len: 0.96, r: 0.110, dy: -0.30, dz: -0.78 },
      { bx: 1.08, by: -0.20, bz: 0.08, len: 0.88, r: 0.102, dy: -0.32, dz: -0.82 },
      { bx: 0.96, by: -0.22, bz: -0.28, len: 0.72, r: 0.088, dy: -0.28, dz: -0.84 },
      // Secondary upper cheek tier (overlapping naturally)
      { bx: 1.04, by: 0.22, bz: 1.02, len: 0.58, r: 0.075, dy: -0.02, dz: -0.65 },
      { bx: 1.12, by: 0.14, bz: 0.64, len: 0.70, r: 0.084, dy: -0.08, dz: -0.72 },
      { bx: 1.10, by: 0.04, bz: 0.24, len: 0.72, r: 0.082, dy: -0.14, dz: -0.78 },
      { bx: 1.00, by: -0.04, bz: -0.16, len: 0.62, r: 0.074, dy: -0.16, dz: -0.80 },
      // Tertiary ear-crest & flared lower-cheek micro-spurs (rich multi-angle HBO silhouette!)
      { bx: 1.06, by: 0.30, bz: 0.78, len: 0.48, r: 0.068, dy: 0.14, dz: -0.62 },
      { bx: 1.08, by: 0.24, bz: 0.38, len: 0.54, r: 0.072, dy: 0.10, dz: -0.70 },
      { bx: 1.08, by: -0.24, bz: 0.92, len: 0.52, r: 0.072, dy: -0.44, dz: -0.52 },
      { bx: 1.08, by: -0.30, bz: 0.52, len: 0.64, r: 0.080, dy: -0.48, dz: -0.62 },
    ];
    for (const sp of upperSpikeSpecs) {
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * sp.bx, sp.by, sp.bz),
          new THREE.Vector3(s * (sp.bx + sp.len * 0.54), sp.by + sp.len * sp.dy * 0.55, sp.bz + sp.len * sp.dz * 0.48),
          new THREE.Vector3(s * (sp.bx + sp.len * 0.94), sp.by + sp.len * sp.dy, sp.bz + sp.len * sp.dz),
        ], ridgedRadius(sp.r, 14), 8, 6, hornColorFn, true, true, 0.05, 4),
        matHorn,
      ));
    }

    // 7) Sleek tapered outer jaw-hinge masseter muscle pad (hugs rear hinge cleanly, NEVER protrudes!)
    const cheekFlap = new THREE.Group();
    cheekFlap.name = `cheekFlap_${s > 0 ? 'R' : 'L'}`;
    cheekFlap.position.set(s * 0.84, -0.56, 0.18);
    headGroup.add(cheekFlap);

    const flapMesh = new THREE.Mesh(
      sculptedLoft([
        { z: -0.52, cx: -s * 0.06, cy: 0.06, rx: 0.14, ry: 0.36, sq: 0.86 },
        { z: -0.06, cx: 0, cy: 0.00, rx: 0.18, ry: 0.44, sq: 0.84 },
        { z: 0.42,  cx: -s * 0.02, cy: -0.04, rx: 0.14, ry: 0.32, sq: 0.86 },
        { z: 0.78,  cx: -s * 0.08, cy: -0.06, rx: 0.04, ry: 0.10, sq: 0.94 },
      ], 12, true, true),
      matHeadScale,
    );
    cheekFlap.add(flapMesh);
    cheekFlaps.push(cheekFlap);
  }

  // Sculpted vaulted dark-crimson upper palate with anatomical palatal rugae (ribbed roof-of-mouth!)
  {
    const palRows = 10;
    const palCols = 10;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let r = 0; r <= palRows; r++) {
      const v = r / palRows;
      const z = 0.85 + v * 3.65;
      const p = profileAt(skullRings, z);
      const halfW = p.rx * 0.72;
      const ruga = 0.032 * Math.sin(v * Math.PI * 14);
      for (let c = 0; c <= palCols; c++) {
        const u = c / palCols;
        const xNorm = 2 * u - 1;
        const arch = 0.24 * Math.cos(xNorm * Math.PI * 0.5) * (1 - 0.55 * v);
        const y = (p.cy - p.ry * 0.62) + arch + ruga * Math.cos(xNorm * Math.PI * 0.5);
        positions.push(xNorm * halfW, y, z);
        uvs.push(u, v);
      }
    }
    for (let r = 0; r < palRows; r++) {
      for (let c = 0; c < palCols; c++) {
        const a = r * (palCols + 1) + c;
        const b = a + (palCols + 1);
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const palGeo = G(new THREE.BufferGeometry());
    palGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    palGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    palGeo.setIndex(indices);
    palGeo.computeVertexNormals();
    headGroup.add(new THREE.Mesh(palGeo, matMouth));
  }

  // Deep recessed dark muscular pharyngeal throat tunnel + inner glowing magma lining (NEVER a floating sphere!)
  {
    const gulletRings = [
      { z: -0.58, cx: 0, cy: -0.34, rx: 0.44, ry: 0.36, sq: 0.92 },
      { z: -0.18, cx: 0, cy: -0.44, rx: 0.56, ry: 0.44, sq: 0.90 },
      { z: 0.32,  cx: 0, cy: -0.50, rx: 0.68, ry: 0.48, sq: 0.88 },
      { z: 0.88,  cx: 0, cy: -0.50, rx: 0.72, ry: 0.44, sq: 0.88 },
    ];
    const gulletMesh = new THREE.Mesh(sculptedLoft(gulletRings, 20, true, false), matMouth);
    gulletMesh.name = 'pharynxTunnel';
    headGroup.add(gulletMesh);

    // Recessed inner furnace wall deep inside the rear gullet (BackSide concave wall, invisible when closed, warm fiery throat glow when roaring!)
    const furnaceRings = [
      { z: -0.54, cx: 0, cy: -0.34, rx: 0.40, ry: 0.32, sq: 0.92 },
      { z: -0.22, cx: 0, cy: -0.42, rx: 0.50, ry: 0.38, sq: 0.90 },
      { z: 0.14,  cx: 0, cy: -0.47, rx: 0.54, ry: 0.38, sq: 0.90 },
    ];
    const throatCore = new THREE.Mesh(sculptedLoft(furnaceRings, 18, true, false), matThroatCore);
    throatCore.name = 'throatCore';
    throatCore.userData.noShadow = true;
    headGroup.add(throatCore);
  }

  // Helper: Sculpted root-tinted curved predatory dragon fang with optional fleshy gum collar
  function buildTooth(parentObj, base, dirY, len, rad, rakeZ = -0.05, rakeX = 0.0, addCollar = false) {
    const mesh = new THREE.Mesh(
      tubeAlongCurve([
        base.clone(),
        base.clone().add(new THREE.Vector3(rakeX * 0.45, dirY * len * 0.42, 0.035 + rakeZ * 0.2)),
        base.clone().add(new THREE.Vector3(rakeX * 0.82, dirY * len * 0.78, 0.01 + rakeZ * 0.65)),
        base.clone().add(new THREE.Vector3(rakeX, dirY * len, rakeZ)),
      ], (t) => rad * Math.pow(1 - t, 0.82) + 0.004, 8, 6, toothColorFn, true, true),
      matTooth,
    );
    parentObj.add(mesh);

    if (addCollar) {
      const collar = new THREE.Mesh(G(new THREE.TorusGeometry(rad * 1.15, rad * 0.48, 5, 8)), matGum);
      collar.position.set(base.x, base.y + dirY * 0.055, base.z);
      collar.rotation.x = Math.PI * 0.5;
      parentObj.add(collar);
    }
  }

  // UPPER DENTITION: 13 varied feral teeth per side (26 total), roots embedded cleanly inside gum ridge!
  const upperArcade = [
    // { z, len, rad, rakeZ, insetFrac, collar }
    { z: 4.54, len: 0.30, rad: 0.044, rakeZ: 0.02, inset: 0.58, collar: false }, // front premaxillary incisor
    { z: 4.34, len: 0.36, rad: 0.050, rakeZ: 0.00, inset: 0.65, collar: false },
    { z: 4.06, len: 0.54, rad: 0.068, rakeZ: -0.06, inset: 0.68, collar: true }, // primary upper canine
    { z: 3.74, len: 0.45, rad: 0.058, rakeZ: -0.06, inset: 0.70, collar: true }, // secondary upper canine
    { z: 3.44, len: 0.30, rad: 0.044, rakeZ: -0.05, inset: 0.71, collar: false },
    { z: 3.18, len: 0.35, rad: 0.048, rakeZ: -0.06, inset: 0.72, collar: false },
    { z: 2.92, len: 0.27, rad: 0.042, rakeZ: -0.05, inset: 0.72, collar: false },
    { z: 2.66, len: 0.34, rad: 0.048, rakeZ: -0.06, inset: 0.72, collar: true },
    { z: 2.40, len: 0.28, rad: 0.044, rakeZ: -0.05, inset: 0.72, collar: false },
    { z: 2.15, len: 0.31, rad: 0.046, rakeZ: -0.06, inset: 0.71, collar: false },
    { z: 1.90, len: 0.25, rad: 0.042, rakeZ: -0.05, inset: 0.70, collar: false },
    { z: 1.66, len: 0.22, rad: 0.039, rakeZ: -0.05, inset: 0.69, collar: false },
    { z: 1.44, len: 0.18, rad: 0.036, rakeZ: -0.04, inset: 0.68, collar: false },
  ];
  for (const s of [-1, 1]) {
    for (const td of upperArcade) {
      const p = profileAt(skullRings, td.z);
      const gumY = p.cy - p.ry * 0.74 + 0.06; // root embedded 0.06m above gum surface
      const tx = s * p.rx * td.inset;
      buildTooth(headGroup, new THREE.Vector3(tx, gumY, td.z), -1, td.len, td.rad, td.rakeZ, s * 0.015, td.collar);
    }
  }

  // ARTICULATED LOWER JAW (jawPivot opens smoothly up to 49 deg)
  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';
  jawPivot.position.set(0, -0.84, 0.28);
  headGroup.add(jawPivot);

  const jawRings = [
    { z: -0.35, cx: 0, cy: 0.04, rx: 0.86, ry: 0.44, keel: 0.10, sq: 0.84 },
    { z: 0.35,  cx: 0, cy: -0.01, rx: 0.88, ry: 0.40, keel: 0.11, mouthTrough: 0.18, sq: 0.82 },
    { z: 1.15,  cx: 0, cy: -0.04, rx: 0.78, ry: 0.34, keel: 0.10, mouthTrough: 0.20, sq: 0.82 },
    { z: 2.00,  cx: 0, cy: -0.05, rx: 0.64, ry: 0.29, keel: 0.09, mouthTrough: 0.18, sq: 0.84 },
    { z: 2.85,  cx: 0, cy: -0.05, rx: 0.50, ry: 0.25, keel: 0.08, mouthTrough: 0.14, sq: 0.86 },
    { z: 3.60,  cx: 0, cy: -0.02, rx: 0.39, ry: 0.22, keel: 0.07, mouthTrough: 0.09, sq: 0.86 },
    { z: 4.06,  cx: 0, cy: 0.03, rx: 0.29, ry: 0.19, keel: 0.05, sq: 0.88 },
    { z: 4.26,  cx: 0, cy: 0.06, rx: 0.18, ry: 0.14, sq: 0.92 }, // strong armored canine chin upturn
  ];
  jawPivot.add(new THREE.Mesh(sculptedLoft(jawRings, 34, true, true), matHeadScale));

  // V4 TRUE 3D INSTANCED LOWER-JAW OSTEODERMS (~56 armored scales along mandible & chin!)
  {
    const jawEntries = [];
    const jAngles = [-0.25, -0.68, -1.18, Math.PI + 0.25, Math.PI + 0.68, Math.PI + 1.18, -Math.PI * 0.5];
    for (let z = 0.25; z <= 3.75; z += 0.44) {
      const jp = profileAt(jawRings, z);
      for (let ai = 0; ai < jAngles.length; ai++) {
        const ang = jAngles[ai] + (osteoRng() - 0.5) * 0.06;
        const zJit = z + ((ai % 2) - 0.5) * 0.16;
        if (zJit < 0.05 || zJit > 3.92) continue;
        const sc = Math.max(0.11, jp.rx * 0.30) * (0.86 + osteoRng() * 0.26);
        jawEntries.push(makeLoftScaleEntry(
          jawRings, zJit, ang,
          sc * 0.90, sc * 0.28, sc * 1.18,
          0.36, 0.06, ai === 6 ? 1 : -1,
        ));
      }
    }
    createInstancedOsteoderms(jawPivot, 'jawOsteoderms', jawEntries);
  }

  // Lower jaw floor-of-mouth dark crimson mucosa + inner alveolar gum ridges + armored jawline osteoderms
  for (const s of [-1, 1]) {
    // Sculpted inner lower gum-socket ridge
    jawPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.60, 0.14, 0.98),
        new THREE.Vector3(s * 0.48, 0.14, 2.05),
        new THREE.Vector3(s * 0.36, 0.13, 3.05),
        new THREE.Vector3(s * 0.25, 0.15, 3.82),
        new THREE.Vector3(s * 0.12, 0.17, 4.10),
      ], (t) => 0.082 * (1 - 0.30 * t) + 0.024, 14, 8, null, true, true),
      matGum,
    ));

    // Lower armored jawline osteoderm tiles
    for (let jTile = 0; jTile < 5; jTile++) {
      const tz = 0.75 + jTile * 0.68;
      const jp = profileAt(jawRings, tz);
      const plate = new THREE.Mesh(osteodermTile(0.28, 0.10, 0.56, 0.44), matOxblood);
      plate.position.set(s * jp.rx * 0.88, jp.cy - 0.06, tz);
      plate.rotation.set(0.02, s * -0.12, s * -1.35);
      jawPivot.add(plate);
    }

    // LOWER JAW BEARD-FRILL PAD + 8 VARIED BONE-TAN BEARD SPIKES PER SIDE (moves organically with jaw!)
    jawPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.72, -0.10, -0.05),
        new THREE.Vector3(s * 0.74, -0.16, 1.05),
        new THREE.Vector3(s * 0.56, -0.18, 2.15),
        new THREE.Vector3(s * 0.30, -0.14, 3.25),
      ], (t) => 0.18 * Math.sin(t * Math.PI) + 0.022, 12, 9, null, true, true),
      matOxblood,
    ));

    const lowerSpikeSpecs = [
      { bx: 0.78, by: -0.14, bz: 0.06, len: 0.86, r: 0.095, dy: -0.42, dz: -0.70 },
      { bx: 0.78, by: -0.18, bz: 0.46, len: 0.82, r: 0.092, dy: -0.45, dz: -0.66 },
      { bx: 0.74, by: -0.20, bz: 0.88, len: 0.74, r: 0.086, dy: -0.46, dz: -0.60 },
      { bx: 0.68, by: -0.20, bz: 1.32, len: 0.64, r: 0.078, dy: -0.46, dz: -0.54 },
      { bx: 0.60, by: -0.20, bz: 1.76, len: 0.54, r: 0.070, dy: -0.45, dz: -0.48 },
      { bx: 0.50, by: -0.18, bz: 2.22, len: 0.44, r: 0.060, dy: -0.44, dz: -0.42 },
      { bx: 0.40, by: -0.16, bz: 2.72, len: 0.36, r: 0.052, dy: -0.42, dz: -0.35 },
      { bx: 0.28, by: -0.14, bz: 3.24, len: 0.30, r: 0.044, dy: -0.40, dz: -0.26 },
      // Secondary outer-mandible flared sub-beard spurs
      { bx: 0.80, by: -0.04, bz: 0.28, len: 0.66, r: 0.078, dy: -0.22, dz: -0.68 },
      { bx: 0.72, by: -0.08, bz: 0.76, len: 0.56, r: 0.070, dy: -0.25, dz: -0.62 },
    ];
    for (const sp of lowerSpikeSpecs) {
      jawPivot.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * sp.bx, sp.by, sp.bz),
          new THREE.Vector3(s * (sp.bx + sp.len * 0.52), sp.by + sp.len * sp.dy * 0.52, sp.bz + sp.len * sp.dz * 0.48),
          new THREE.Vector3(s * (sp.bx + sp.len * 0.88), sp.by + sp.len * sp.dy, sp.bz + sp.len * sp.dz),
        ], ridgedRadius(sp.r, 12), 7, 6, hornColorFn, true, true, 0.05, 4),
        matHorn,
      ));
    }
  }

  // Chin median osteoderm beard spikes (3 staggered weathered bone-tan spurs beneath chin!)
  for (let cs = 0; cs < 3; cs++) {
    const cz = 3.92 - cs * 0.52;
    const clen = 0.42 - cs * 0.05;
    jawPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, -0.18 - cs * 0.02, cz),
        new THREE.Vector3(0, -0.18 - clen * 0.62, cz - clen * 0.28),
        new THREE.Vector3(0, -0.18 - clen * 0.96, cz - clen * 0.72),
      ], ridgedRadius(0.068 - cs * 0.008, 10), 7, 6, hornColorFn, true, true),
      matHorn,
    ));
  }

  // LOWER DENTITION: 12 varied interlocking teeth per side (24 total), cleanly seated in lower gum ridge!
  const lowerArcade = [
    { z: 4.02, len: 0.28, rad: 0.042, rakeZ: 0.02, inset: 0.58, collar: false },
    { z: 3.80, len: 0.46, rad: 0.060, rakeZ: -0.04, inset: 0.68, collar: true }, // prominent lower canine
    { z: 3.50, len: 0.36, rad: 0.050, rakeZ: -0.05, inset: 0.70, collar: false },
    { z: 3.22, len: 0.28, rad: 0.043, rakeZ: -0.05, inset: 0.71, collar: false },
    { z: 2.94, len: 0.33, rad: 0.046, rakeZ: -0.05, inset: 0.72, collar: true },
    { z: 2.66, len: 0.26, rad: 0.042, rakeZ: -0.05, inset: 0.72, collar: false },
    { z: 2.38, len: 0.31, rad: 0.045, rakeZ: -0.05, inset: 0.72, collar: false },
    { z: 2.12, len: 0.25, rad: 0.041, rakeZ: -0.05, inset: 0.72, collar: false },
    { z: 1.86, len: 0.28, rad: 0.043, rakeZ: -0.05, inset: 0.71, collar: false },
    { z: 1.62, len: 0.23, rad: 0.039, rakeZ: -0.04, inset: 0.70, collar: false },
    { z: 1.38, len: 0.20, rad: 0.036, rakeZ: -0.04, inset: 0.69, collar: false },
    { z: 1.16, len: 0.17, rad: 0.034, rakeZ: -0.04, inset: 0.68, collar: false },
  ];
  for (const s of [-1, 1]) {
    for (const td of lowerArcade) {
      const jp = profileAt(jawRings, td.z);
      const gumY = jp.cy + jp.ry * 0.62 - 0.05; // root cleanly embedded below lower gum rim!
      const tx = s * jp.rx * td.inset;
      buildTooth(jawPivot, new THREE.Vector3(tx, gumY, td.z), 1, td.len, td.rad, td.rakeZ, -s * 0.012, td.collar);
    }
  }

  // Concave dark floor-of-mouth mucosa lining inside mandible (seals all the way to rear pharynx!)
  const floorMouth = new THREE.Mesh(scuteGeometry(1.18, 0.08, 3.85, 6, 4, true), matMouth);
  floorMouth.position.set(0, 0.16, -0.15);
  jawPivot.add(floorMouth);

  // Sculpted arched muscular forked serpent-dragon tongue (articulated subtly during roar!)
  const tonguePivot = new THREE.Group();
  tonguePivot.name = 'tonguePivot';
  tonguePivot.position.set(0, 0.12, 0.52);
  jawPivot.add(tonguePivot);

  const tongueBody = new THREE.Mesh(
    sculptedLoft([
      { z: 0.00, cx: 0, cy: 0.04, rx: 0.34, ry: 0.15, flatTop: 0.22, sq: 0.88 },
      { z: 0.68, cx: 0, cy: 0.12, rx: 0.29, ry: 0.13, flatTop: 0.25, sq: 0.88 },
      { z: 1.38, cx: 0, cy: 0.16, rx: 0.22, ry: 0.10, flatTop: 0.26, sq: 0.90 },
      { z: 2.08, cx: 0, cy: 0.12, rx: 0.14, ry: 0.07, sq: 0.92 },
      { z: 2.55, cx: 0, cy: 0.08, rx: 0.075, ry: 0.045, sq: 0.94 },
    ], 16, true, true),
    matBuccal,
  );
  tonguePivot.add(tongueBody);

  // Ventral lingual frenulum cord anchoring tongue smoothly to floor of mouth
  tonguePivot.add(new THREE.Mesh(
    tubeAlongCurve([
      new THREE.Vector3(0, -0.02, 0.65),
      new THREE.Vector3(0, 0.04, 1.30),
      new THREE.Vector3(0, 0.08, 1.85),
    ], (t) => 0.065 * (1 - 0.5 * t), 8, 6, null, true, true),
    matMouth,
  ));
  // Forked serpent tips
  for (const s of [-1, 1]) {
    tonguePivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.08, 2.48),
        new THREE.Vector3(s * 0.08, 0.07, 2.86),
        new THREE.Vector3(s * 0.15, 0.04, 3.22),
      ], (t) => 0.055 * (1 - 0.82 * t) + 0.008, 10, 7, null, true, true),
      matBuccal,
    ));
  }

  // DYNAMIC STRETCHING BUCCAL / JAW-HINGE CHEEK MUSCLE MEMBRANES (ZERO hollow gap in 50 deg roar!)
  const BUC_U = 13; // front-to-back segments
  const BUC_V = 11; // upper-to-lower stretch segments
  const buccalMembranes = [];
  const _mJaw = new THREE.Matrix4();
  const _bucUp = new THREE.Vector3();
  const _bucLo = new THREE.Vector3();
  const _bucPt = new THREE.Vector3();

  for (const s of [-1, 1]) {
    // Upper maxillary attachment curve (headGroup space, rooted deep behind rear hinge to lip corner)
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.68, -0.32, -0.22),
      new THREE.Vector3(s * 0.80, -0.44, 0.62),
      new THREE.Vector3(s * 0.75, -0.46, 1.42),
      new THREE.Vector3(s * 0.66, -0.44, 2.12),
    ]);
    // Lower mandibular ramus attachment curve (jawPivot local space, seated cleanly into floor-of-mouth)
    const lowerCurveLocal = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.64, 0.06, -0.34),
      new THREE.Vector3(s * 0.68, 0.10, 0.42),
      new THREE.Vector3(s * 0.62, 0.12, 1.15),
      new THREE.Vector3(s * 0.54, 0.14, 1.80),
    ]);
    const upperSamples = [];
    const lowerSamplesLocal = [];
    for (let iu = 0; iu < BUC_U; iu++) {
      const u = iu / (BUC_U - 1);
      upperSamples.push(upperCurve.getPoint(u));
      lowerSamplesLocal.push(lowerCurveLocal.getPoint(u));
    }

    const positions = new Float32Array(BUC_U * BUC_V * 3);
    const uvs = new Float32Array(BUC_U * BUC_V * 2);
    const indices = [];
    for (let iv = 0; iv < BUC_V; iv++) {
      for (let iu = 0; iu < BUC_U; iu++) {
        uvs[(iv * BUC_U + iu) * 2] = iu / (BUC_U - 1);
        uvs[(iv * BUC_U + iu) * 2 + 1] = iv / (BUC_V - 1);
      }
    }
    for (let iv = 0; iv < BUC_V - 1; iv++) {
      for (let iu = 0; iu < BUC_U - 1; iu++) {
        const a = iv * BUC_U + iu;
        const b = a + BUC_U;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, matBuccal);
    mesh.name = `buccalMembrane_${s > 0 ? 'R' : 'L'}`;
    mesh.frustumCulled = false;
    headGroup.add(mesh);
    buccalMembranes.push({ side: s, geo, positions, upperSamples, lowerSamplesLocal });
  }

  function updateBuccalMembranes(jawRad) {
    const openFrac = Math.min(1, jawRad / CARAXES_SPEC.jawMaxRad);
    _mJaw.compose(jawPivot.position, jawPivot.quaternion, _oneVec);

    for (let fIdx = 0; fIdx < cheekFlaps.length; fIdx++) {
      cheekFlaps[fIdx].rotation.x = jawRad * 0.44;
    }

    for (const bm of buccalMembranes) {
      const s = bm.side;
      const arr = bm.positions;
      for (let iu = 0; iu < BUC_U; iu++) {
        const u = iu / (BUC_U - 1);
        _bucUp.copy(bm.upperSamples[iu]);
        _bucLo.copy(bm.lowerSamplesLocal[iu]).applyMatrix4(_mJaw);
        for (let iv = 0; iv < BUC_V; iv++) {
          const v = iv / (BUC_V - 1);
          const sv = Math.sin(Math.PI * v);
          _bucPt.copy(_bucUp).lerp(_bucLo, v);
          // Concave inward muscular draw & elastic backward-curved lip commissure edge!
          _bucPt.x -= s * (0.04 + 0.14 * openFrac) * sv * (0.35 + 0.65 * u);
          _bucPt.z -= (0.08 + 0.34 * openFrac) * sv * (u * u);
          const idx = (iv * BUC_U + iu) * 3;
          arr[idx] = _bucPt.x;
          arr[idx + 1] = _bucPt.y;
          arr[idx + 2] = _bucPt.z;
        }
      }
      bm.geo.attributes.position.needsUpdate = true;
      bm.geo.computeVertexNormals();
    }
  }

  // V4 DYNAMIC GLISTENING ROAR SALIVA STRANDS (5 subtle curved filaments seated along mid/rear fangs, visible ONLY when jawRad > 0.25!)
  const SALIVA_SEGS = 10;
  const SALIVA_RAD = 6;
  const salivaGroup = new THREE.Group();
  salivaGroup.name = 'roarSalivaStrands';
  salivaGroup.visible = false;
  headGroup.add(salivaGroup);

  const salivaStrands = [];
  const salivaDefs = [
    // { s, upZ, loZ, inset, sagIn, sagBack, phase }
    { s:  1, upZ: 3.18, loZ: 2.94, inset: 0.69, sagIn: 0.08, sagBack: 0.16, phase: 0.4 },
    { s: -1, upZ: 2.92, loZ: 2.66, inset: 0.69, sagIn: 0.08, sagBack: 0.16, phase: 1.9 },
    { s:  1, upZ: 2.40, loZ: 2.12, inset: 0.70, sagIn: 0.10, sagBack: 0.20, phase: 2.9 },
    { s: -1, upZ: 2.15, loZ: 1.86, inset: 0.70, sagIn: 0.10, sagBack: 0.20, phase: 4.2 },
    { s:  1, upZ: 1.90, loZ: 1.62, inset: 0.69, sagIn: 0.09, sagBack: 0.22, phase: 5.1 },
  ];
  for (let si = 0; si < salivaDefs.length; si++) {
    const sd = salivaDefs[si];
    const upP = profileAt(skullRings, sd.upZ);
    const loP = profileAt(jawRings, sd.loZ);
    const upAnchor = new THREE.Vector3(sd.s * upP.rx * sd.inset, upP.cy - upP.ry * 0.84, sd.upZ);
    const loLocal = new THREE.Vector3(sd.s * loP.rx * sd.inset, loP.cy + loP.ry * 0.74, sd.loZ);
    const positions = new Float32Array((SALIVA_SEGS + 1) * (SALIVA_RAD + 1) * 3);
    const indices = [];
    const stride = SALIVA_RAD + 1;
    for (let i = 0; i < SALIVA_SEGS; i++) {
      for (let j = 0; j < SALIVA_RAD; j++) {
        const a = i * stride + j;
        const b = a + stride;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = G(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, matSaliva);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    salivaGroup.add(mesh);
    salivaStrands.push({ sd, upAnchor, loLocal, geo, positions });
  }

  const _salLo = new THREE.Vector3();
  const _salDir = new THREE.Vector3();
  const _salU = new THREE.Vector3();
  const _salV = new THREE.Vector3();
  const _salCenter = new THREE.Vector3();
  const _salRef = new THREE.Vector3(0, 0, 1);

  function updateSalivaStrands(jawRad, time) {
    const show = jawRad > 0.25;
    salivaGroup.visible = show;
    if (!show) return;
    const visFrac = THREE.MathUtils.smoothstep(jawRad, 0.25, 0.55);
    matSaliva.opacity = 0.24 * visFrac;
    _mJaw.compose(jawPivot.position, jawPivot.quaternion, _oneVec);

    const stride = SALIVA_RAD + 1;
    for (let si = 0; si < salivaStrands.length; si++) {
      const st = salivaStrands[si];
      const sd = st.sd;
      _salLo.copy(st.loLocal).applyMatrix4(_mJaw);
      _salDir.subVectors(_salLo, st.upAnchor).normalize();
      _salU.crossVectors(_salDir, _salRef);
      if (_salU.lengthSq() < 1e-4) _salU.set(1, 0, 0);
      else _salU.normalize();
      _salV.crossVectors(_salDir, _salU).normalize();

      const arr = st.positions;
      const sway = Math.sin(time * 9.5 + sd.phase) * 0.018 * visFrac;
      for (let i = 0; i <= SALIVA_SEGS; i++) {
        const t = i / SALIVA_SEGS;
        const sinT = Math.sin(Math.PI * t);
        _salCenter.copy(st.upAnchor).lerp(_salLo, t);
        _salCenter.x -= sd.s * sd.sagIn * sinT + sway * sinT;
        _salCenter.z -= sd.sagBack * sinT;
        // Delicate stretched translucent filament waist + subtle glistening bead
        const waist = 0.0028 + 0.0095 * Math.pow(Math.abs(2 * t - 1), 2.6);
        const bead = 0.0028 * Math.exp(-((t - 0.54) * (t - 0.54)) / 0.016);
        const r = waist + bead;
        for (let j = 0; j <= SALIVA_RAD; j++) {
          const ang = (j / SALIVA_RAD) * TAU;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const idx = (i * stride + j) * 3;
          arr[idx] = _salCenter.x + (_salU.x * ca + _salV.x * sa) * r;
          arr[idx + 1] = _salCenter.y + (_salU.y * ca + _salV.y * sa) * r;
          arr[idx + 2] = _salCenter.z + (_salU.z * ca + _salV.z * sa) * r;
        }
      }
      st.geo.attributes.position.needsUpdate = true;
      st.geo.computeVertexNormals();
    }
  }

  // Warm furnace PointLight illuminating palate, teeth & tongue from deep inside throat
  const throatLight = new THREE.PointLight(C.flame, 0, 28, 1.7);
  throatLight.position.set(0, -0.48, 1.65);
  throatLight.userData.noShadow = true;
  headGroup.add(throatLight);

  /* ------------------------------------------------------------------ *
   * 6. PRIMARY WINGS (EXACT 102.0 m SPAN = 51.0 m / WING)
   *    5 high-res (24x16 quads = 25x17 verts) FK-deformed scalloped panels
   *    per wing, INCLUDING fingerGroup matrices, true propatagium, animated
   *    wind-ripple trailing edges in flight, elbow spurs, knuckle bosses,
   *    and curved triple wing-claws!
   * ------------------------------------------------------------------ */
  const WING_SHOULDER_X = 2.3;
  const MEM_ROWS = 17; // 16 quads root -> trailing edge
  const MEM_COLS = 25; // 24 quads finger -> finger
  const wings = [];

  function samplePoly(pts, v, out) {
    const seg = pts.length - 1;
    const f = Math.min(0.9999, Math.max(0, v)) * seg;
    const i = Math.floor(f);
    const t = f - i;
    const a = pts[i];
    const b = pts[i + 1];
    out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
    return out;
  }

  function buildPrimaryWing(side) {
    const tag = side > 0 ? 'R' : 'L';
    const pivot = side < 0 ? leftWingPivot : rightWingPivot;
    pivot.position.set(side * WING_SHOULDER_X, BODY_Y + 2.3, 1.2);

    // Shoulder -> Elbow -> Wrist -> Finger 0 tip reaches |x| = 51.0 m EXACTLY!
    // 2.3 + 10.7 + 13.8 + 24.2 = 51.0 m per wing => 102.0 m total wingspan!
    const elbowPos = new THREE.Vector3(side * 10.7, 1.9, -1.8);
    const wristPos = new THREE.Vector3(side * 13.8, -1.1, 2.4);

    // Muscular humerus + biceps/triceps relief + V5 craggy humerus crest thorns (24/wing)
    const humMid = elbowPos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.48, 0.22));
    const humGeo = craggyDisplace(
      tubeAlongCurve([new THREE.Vector3(0, 0, 0), humMid, elbowPos],
        (t) => 0.80 * (1 - 0.36 * t) + 0.28 * Math.sin(t * Math.PI), 18, 16, null, true, true),
      0.048, 1.8, 0.20, side > 0 ? 11.2 : 14.8, 'z',
    );
    pivot.add(new THREE.Mesh(humGeo, matScale));
    {
      const humCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), humMid, elbowPos]);
      const humThorns = [];
      for (let hi = 0; hi < 24; hi++) {
        const t = 0.08 + (hi / 23) * 0.86;
        const cPt = humCurve.getPoint(t);
        const rad = 0.80 * (1 - 0.36 * t) + 0.28 * Math.sin(t * Math.PI);
        const lane = hi % 2; // 0: dorsal-leading crest, 1: dorsal-rear ridge
        const outDir = lane === 0
          ? new THREE.Vector3(0, 0.82, 0.56).normalize()
          : new THREE.Vector3(0, 0.74, -0.66).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.94);
        const h = (0.38 - 0.10 * t) * (0.76 + thornRng() * 0.44);
        humThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(-side * 0.4, 0, 1), h * 0.36, h, 0.24, lane));
      }
      createInstancedThorns(pivot, `humerusThorns_${tag}`, humThorns);
    }
    // Anterior biceps / patagial flexor ridge along leading edge of humerus
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.12, 0.42),
        humMid.clone().add(new THREE.Vector3(0, -0.08, 0.44)),
        elbowPos.clone().add(new THREE.Vector3(0, -0.06, 0.28)),
      ], (t) => 0.32 * Math.sin(t * Math.PI) + 0.10, 12, 10, null, true, true),
      matOxblood,
    ));

    const elbow = new THREE.Group();
    elbow.name = `elbow_${tag}`;
    elbow.position.copy(elbowPos);
    pivot.add(elbow);

    // Armored elbow olecranon + large serrated wing-elbow spur + secondary spur
    const elbowBoss = new THREE.Mesh(osteodermTile(0.85, 0.42, 1.05, 0.55), matScarletPlate);
    elbowBoss.position.set(0, 0.28, -0.25);
    elbow.add(elbowBoss);

    elbow.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.14, -0.18),
        new THREE.Vector3(side * -0.45, 0.36, -1.25),
        new THREE.Vector3(side * -0.82, 0.24, -2.35),
      ], gnarledHornRadius(0.24, 20, 44), 16, 10, hornColorFn, true, true, 0.06, 4),
      matHorn,
    ));
    elbow.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, -0.05, -0.22),
        new THREE.Vector3(side * -0.26, -0.12, -0.92),
        new THREE.Vector3(side * -0.46, -0.20, -1.52),
      ], ridgedRadius(0.13, 12), 10, 7, hornColorFn, true, true),
      matHorn,
    ));

    // Muscular forearm (radius + ulna muscular taper + V5 craggy dorsal/leading forearm crest thorns 36/wing!)
    const foreMid = wristPos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.28, 0.18));
    const foreGeo = craggyDisplace(
      tubeAlongCurve([new THREE.Vector3(0, 0, 0), foreMid, wristPos],
        (t) => 0.54 * (1 - 0.40 * t) + 0.20 * Math.sin(t * Math.PI), 18, 14, null, true, true),
      0.036, 2.0, 0.20, side > 0 ? 17.5 : 21.3, 'z',
    );
    elbow.add(new THREE.Mesh(foreGeo, matScale));
    {
      const foreCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), foreMid, wristPos]);
      const foreThorns = [];
      for (let fi = 0; fi < 36; fi++) {
        const t = 0.05 + (fi / 35) * 0.90;
        const cPt = foreCurve.getPoint(t);
        const rad = 0.54 * (1 - 0.40 * t) + 0.20 * Math.sin(t * Math.PI);
        const lane = fi % 3;
        const outDir = lane === 0
          ? new THREE.Vector3(0, 0.76, 0.65).normalize() // leading crest
          : lane === 1
            ? new THREE.Vector3(0, 0.96, 0.08).normalize() // dorsal ridge
            : new THREE.Vector3(0, 0.52, -0.85).normalize(); // trailing elbow/ulna spurs
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.94);
        const h = (0.34 - 0.12 * t) * (0.76 + thornRng() * 0.44);
        foreThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(-side * 0.35, 0, 1), h * 0.36, h, 0.24, lane === 0 ? 1 : -1));
      }
      createInstancedThorns(elbow, `forearmThorns_${tag}`, foreThorns);
    }
    // Armored osteoderm ridges along forearm leading crest + V4 raised forearm extensor tendon cord!
    for (let fa = 0; fa < 4; fa++) {
      const fpos = elbowPos.clone().multiplyScalar(0).lerp(wristPos, 0.18 + fa * 0.22);
      const plate = new THREE.Mesh(osteodermTile(0.62 - fa * 0.06, 0.18, 0.52, 0.5), matScarletPlate);
      plate.position.set(fpos.x, fpos.y + 0.42 - fa * 0.04, fpos.z + 0.24);
      plate.rotation.set(0.2, side * 0.25, side * -0.2);
      elbow.add(plate);
    }
    // Raised forearm extensor patagial tendon cord running into wrist carpal block
    elbow.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.18, 0.34),
        foreMid.clone().add(new THREE.Vector3(0, 0.14, 0.38)),
        wristPos.clone().add(new THREE.Vector3(0, 0.08, 0.26)),
      ], (t) => 0.14 * (1 - 0.35 * t) + 0.04, 14, 8, null, true, true),
      matOxblood,
    ));

    // Wrist carpal block + curved TRIPLE wing-claws w/ V4 keratin claw-sheath collars!
    const wrist = new THREE.Group();
    wrist.name = `wrist_${tag}`;
    wrist.position.copy(wristPos);
    elbow.add(wrist);

    const carpalBlock = new THREE.Mesh(G(new THREE.SphereGeometry(0.46, 12, 10)), matScale);
    carpalBlock.scale.set(1.25, 0.92, 1.35);
    wrist.add(carpalBlock);

    // Keratin claw-sheath collars gripping base of all 3 wing-claws!
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.04, 0.02),
        new THREE.Vector3(side * 0.24, 0.16, 0.42),
      ], (t) => 0.26 * (1 - 0.24 * t), 6, 8, hornColorFn, true, true),
      matHorn,
    ));
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, -0.09, 0.02),
        new THREE.Vector3(side * 0.14, 0.01, 0.34),
      ], (t) => 0.18 * (1 - 0.25 * t), 6, 8, hornColorFn, true, true),
      matHorn,
    ));
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(side * -0.14, -0.14, 0.06),
        new THREE.Vector3(side * -0.18, -0.08, 0.30),
      ], (t) => 0.135 * (1 - 0.25 * t), 5, 7, hornColorFn, true, true),
      matHorn,
    ));

    // Primary curved wing-thumb sickle claw
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.06, 0.06),
        new THREE.Vector3(side * 0.46, 0.28, 0.80),
        new THREE.Vector3(side * 0.72, 0.52, 1.62),
        new THREE.Vector3(side * 0.56, 0.50, 2.32),
      ], (t) => 0.22 * Math.pow(1 - t, 0.82) + 0.012, 14, 10, null, true, true, 0.06, 4),
      matClaw,
    ));
    // Secondary wing-claw
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, -0.08, 0.04),
        new THREE.Vector3(side * 0.26, 0.08, 0.64),
        new THREE.Vector3(side * 0.36, 0.20, 1.32),
        new THREE.Vector3(side * 0.28, 0.14, 1.64),
      ], (t) => 0.145 * Math.pow(1 - t, 0.84) + 0.01, 12, 8, null, true, true),
      matClaw,
    ));
    // Tertiary inner carpal spur claw
    wrist.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(side * -0.14, -0.14, 0.08),
        new THREE.Vector3(side * -0.22, -0.02, 0.56),
        new THREE.Vector3(side * -0.18, 0.04, 0.98),
      ], (t) => 0.105 * Math.pow(1 - t, 0.85) + 0.008, 10, 7, null, true, true),
      matClaw,
    ));

    // 4 curved wing-finger phalanx chains (wrist-local; finger 0 tip x = side * 24.2 -> world |x| = 51.0 m!)
    const fingerChains = [
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 7.8, 0.45, 1.4),
        new THREE.Vector3(side * 16.0, 0.35, 2.4),
        new THREE.Vector3(side * 24.2, 0.40, 3.0),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 7.2, 0.10, -2.6),
        new THREE.Vector3(side * 14.2, -0.45, -4.6),
        new THREE.Vector3(side * 20.2, -0.85, -6.0),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 6.0, -0.25, -5.6),
        new THREE.Vector3(side * 11.4, -0.95, -9.4),
        new THREE.Vector3(side * 15.8, -1.55, -12.2),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 4.4, -0.55, -7.8),
        new THREE.Vector3(side * 8.0, -1.35, -13.0),
        new THREE.Vector3(side * 10.8, -2.05, -17.2),
      ],
    ];

    const fingerGroups = [];
    const fingerJoints = [];
    for (let f = 0; f < fingerChains.length; f++) {
      const chain = fingerChains[f];
      const fg = new THREE.Group();
      fg.name = `wingFinger_${tag}_${f}`;
      wrist.add(fg);
      fingerGroups.push(fg);
      fingerJoints.push(chain.map((p) => p.clone()));
      for (let j = 0; j < chain.length - 1; j++) {
        const a = chain[j];
        const b = chain[j + 1];
        const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.18, 0));
        const r0 = (f === 0 ? 0.28 : 0.24) - j * 0.062;
        fg.add(new THREE.Mesh(
          tubeAlongCurve([a, mid, b], (t) => r0 * (1 - 0.50 * t) + 0.025, 12, 10, null, true, true),
          f === 0 ? matScale : matOxblood,
        ));
        // Textured armored phalanx knuckle boss + bony joint spur at each wing-finger articulation
        if (j > 0) {
          const boss = new THREE.Mesh(G(new THREE.SphereGeometry(r0 * 1.24, 8, 6)), matOxblood);
          boss.position.copy(a);
          boss.scale.set(1.45, 0.86, 1.08);
          fg.add(boss);

          const spur = new THREE.Mesh(
            tubeAlongCurve([
              a.clone(),
              a.clone().add(new THREE.Vector3(side * 0.16, 0.18, -0.14)),
            ], (t) => r0 * 0.38 * (1 - t) + 0.01, 5, 5, hornColorFn, true, true),
            matHorn,
          );
          fg.add(spur);
        }
      }
      // Raised proximal metacarpal wing-tendon cord fanning out from wrist along finger base!
      const fBase = chain[0];
      const fMid1 = chain[0].clone().lerp(chain[1], 0.62);
      fg.add(new THREE.Mesh(
        tubeAlongCurve([
          fBase.clone().add(new THREE.Vector3(0, 0.22, 0.10)),
          fMid1.clone().add(new THREE.Vector3(0, 0.24, 0.04)),
          chain[1].clone().add(new THREE.Vector3(0, 0.06, 0)),
        ], (t) => (0.14 - f * 0.015) * (1 - 0.55 * t) + 0.025, 8, 7, null, true, true),
        matOxblood,
      ));

      // Curved distal wing-finger claw tip
      const tip = chain[chain.length - 1];
      const prev = chain[chain.length - 2];
      const dir = tip.clone().sub(prev).normalize();
      fg.add(new THREE.Mesh(
        tubeAlongCurve([
          tip.clone(),
          tip.clone().addScaledVector(dir, 0.55).add(new THREE.Vector3(0, -0.08, 0)),
        ], (t) => 0.065 * (1 - t) + 0.006, 6, 6, null, true, true),
        matClaw,
      ));

      // V5 craggy leading-edge crest thorns along primary wing-finger 0 (26/wing, keeping |x|=51m exact!)
      if (f === 0) {
        const f0Curve = new THREE.CatmullRomCurve3(chain);
        const f0Thorns = [];
        for (let ti = 0; ti < 26; ti++) {
          const t = 0.04 + (ti / 25) * 0.82; // stop before wingtip so wingspan remains 102.0m exact!
          const cPt = f0Curve.getPoint(t);
          const rBone = 0.28 * (1 - 0.65 * t) + 0.04;
          const outDir = new THREE.Vector3(0, 0.72 + (ti % 2) * 0.22, 0.68 - (ti % 2) * 0.22).normalize();
          const sPos = cPt.clone().addScaledVector(outDir, rBone * 0.92);
          const h = (0.28 - 0.16 * t) * (0.78 + thornRng() * 0.42);
          f0Thorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(-side * 0.5, 0, 0.85), h * 0.36, h, 0.26, 1));
        }
        createInstancedThorns(fg, `wingLeadThorns_${tag}`, f0Thorns);
      }
    }

    // Body-flank attachment row (torso-local, trailing rear to shoulder root)
    const flankAnchors = [
      new THREE.Vector3(side * 1.95, BODY_Y + 1.55, 0.65),
      new THREE.Vector3(side * 1.85, BODY_Y + 0.60, -1.65),
      new THREE.Vector3(side * 1.55, BODY_Y - 0.22, -4.05),
      new THREE.Vector3(side * 1.32, BODY_Y - 0.60, -6.20),
    ];

    const _mP = new THREE.Matrix4();
    const _mE = new THREE.Matrix4();
    const _mW = new THREE.Matrix4();
    const _mF = new THREE.Matrix4();
    const _pt = new THREE.Vector3();

    // True FK including fingerGroup local rotation (ZERO detachment in flight!)
    function fingerSource(idx) {
      return (out4) => {
        const fg = fingerGroups[idx];
        _mF.compose(fg.position, fg.quaternion, _oneVec);
        const joints = fingerJoints[idx];
        for (let k = 0; k < 4; k++) {
          _pt.copy(joints[k]).applyMatrix4(_mF).applyMatrix4(_mW).applyMatrix4(_mE).applyMatrix4(_mP);
          out4[k].copy(_pt);
        }
      };
    }

    // True leading-edge propatagium: shoulder -> elbow -> wrist vs shoulder -> wrist chord!
    function propatagiumArm(out4) {
      const p0 = pivot.position;
      const p1 = _pt.copy(elbowPos).applyMatrix4(_mP).clone();
      const p2 = _pt.copy(wristPos).applyMatrix4(_mE).applyMatrix4(_mP).clone();
      out4[0].copy(p0);
      out4[1].copy(p0).lerp(p1, 0.65);
      out4[2].copy(p1).lerp(p2, 0.45);
      out4[3].copy(p2);
    }
    function propatagiumChord(out4) {
      const p0 = pivot.position;
      const p3 = _pt.copy(wristPos).applyMatrix4(_mE).applyMatrix4(_mP).clone();
      for (let k = 0; k < 4; k++) {
        out4[k].copy(p0).lerp(p3, k / 3);
        out4[k].z += Math.sin((k / 3) * Math.PI) * 0.95;
      }
    }
    function flankSource(out4) {
      for (let k = 0; k < 4; k++) out4[k].copy(flankAnchors[k]);
    }

    const panelDefs = [
      { a: fingerSource(3), b: flankSource,      scallop: 2.25, camber: 0.80, ripple: 0.24, isProp: false },
      { a: fingerSource(3), b: fingerSource(2),  scallop: 2.55, camber: 0.88, ripple: 0.28, isProp: false },
      { a: fingerSource(2), b: fingerSource(1),  scallop: 2.55, camber: 0.88, ripple: 0.28, isProp: false },
      { a: fingerSource(1), b: fingerSource(0),  scallop: 2.30, camber: 0.82, ripple: 0.24, isProp: false },
      { a: propatagiumArm,  b: propatagiumChord, scallop: 0.00, camber: 0.26, ripple: 0.06, isProp: true  },
    ];

    const panels = [];
    for (let pIdx = 0; pIdx < panelDefs.length; pIdx++) {
      const def = panelDefs[pIdx];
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
      const geo = G(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, matMembrane);
      mesh.name = `wingPanel_${tag}_${pIdx}`;
      mesh.frustumCulled = false;
      torsoGroup.add(mesh);
      panels.push({
        def, pIdx, geo, positions,
        srcA: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
        srcB: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
      });
    }

    // Dynamic taut leading-edge propatagial elastic tendon cord (shoulder -> wrist!)
    const PROP_SEGS = 12;
    const PROP_RAD = 6;
    const propCordPos = new Float32Array((PROP_SEGS + 1) * (PROP_RAD + 1) * 3);
    const propCordIdx = [];
    const propStride = PROP_RAD + 1;
    for (let i = 0; i < PROP_SEGS; i++) {
      for (let j = 0; j < PROP_RAD; j++) {
        const a = i * propStride + j;
        const b = a + propStride;
        propCordIdx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const propCordGeo = G(new THREE.BufferGeometry());
    propCordGeo.setAttribute('position', new THREE.BufferAttribute(propCordPos, 3));
    propCordGeo.setIndex(propCordIdx);
    const propCordMesh = new THREE.Mesh(propCordGeo, matOxblood);
    propCordMesh.name = `propatagiumCord_${tag}`;
    propCordMesh.frustumCulled = false;
    torsoGroup.add(propCordMesh);

    wings.push({
      side, pivot, elbow, wrist, fingerGroups, panels,
      propCord: { geo: propCordGeo, pos: propCordPos, segs: PROP_SEGS, rad: PROP_RAD },
      _mP, _mE, _mW,
      _pa: new THREE.Vector3(),
      _pb: new THREE.Vector3(),
      _base: new THREE.Vector3(),
      _wristT: new THREE.Vector3(),
    });
  }

  const _oneVec = new THREE.Vector3(1, 1, 1);
  const _scDir = new THREE.Vector3();
  const _pcDir = new THREE.Vector3();
  const _pcU = new THREE.Vector3();
  const _pcV = new THREE.Vector3();
  const _pcUp = new THREE.Vector3(0, 1, 0);

  buildPrimaryWing(-1);
  buildPrimaryWing(1);

  function updatePrimaryMembranes(foldAmount, flyMix, time) {
    for (const w of wings) {
      w._mP.compose(w.pivot.position, w.pivot.quaternion, _oneVec);
      w._mE.compose(w.elbow.position, w.elbow.quaternion, _oneVec);
      w._mW.compose(w.wrist.position, w.wrist.quaternion, _oneVec);
      w._wristT.set(0, 0, 0).applyMatrix4(w._mW).applyMatrix4(w._mE).applyMatrix4(w._mP);

      // Update taut leading-edge propatagial elastic tendon cord
      {
        const pc = w.propCord;
        const p0 = w.pivot.position;
        const p3 = w._wristT;
        _pcDir.subVectors(p3, p0).normalize();
        _pcU.crossVectors(_pcDir, _pcUp);
        if (_pcU.lengthSq() < 1e-4) _pcU.set(0, 0, 1);
        else _pcU.normalize();
        _pcV.crossVectors(_pcDir, _pcU).normalize();
        const stride = pc.rad + 1;
        for (let i = 0; i <= pc.segs; i++) {
          const t = i / pc.segs;
          w._base.copy(p0).lerp(p3, t);
          w._base.z += Math.sin(t * Math.PI) * 0.95;
          const r = 0.16 * (1 - 0.35 * t) + 0.045;
          for (let j = 0; j <= pc.rad; j++) {
            const ang = (j / pc.rad) * TAU;
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            const idx = (i * stride + j) * 3;
            pc.pos[idx] = w._base.x + (_pcU.x * ca + _pcV.x * sa) * r;
            pc.pos[idx + 1] = w._base.y + (_pcU.y * ca + _pcV.y * sa) * r;
            pc.pos[idx + 2] = w._base.z + (_pcU.z * ca + _pcV.z * sa) * r;
          }
        }
        pc.geo.attributes.position.needsUpdate = true;
        pc.geo.computeVertexNormals();
      }

      for (const panel of w.panels) {
        panel.def.a(panel.srcA);
        panel.def.b(panel.srcB);
        const arr = panel.positions;
        for (let r = 0; r < MEM_ROWS; r++) {
          const v = r / (MEM_ROWS - 1);
          const v3 = v * v * v;
          samplePoly(panel.srcA, v, w._pa);
          samplePoly(panel.srcB, v, w._pb);
          for (let c = 0; c < MEM_COLS; c++) {
            const u = c / (MEM_COLS - 1);
            const sinU = Math.sin(Math.PI * u);
            const sinV = Math.sin(Math.PI * v);
            w._base.copy(w._pa).lerp(w._pb, u);
            if (!panel.def.isProp) {
              if (v3 > 0.001) {
                _scDir.subVectors(w._wristT, w._base);
                const len = _scDir.length() || 1;
                _scDir.multiplyScalar(1 / len);
                w._base.addScaledVector(_scDir, panel.def.scallop * sinU * v3);
              }
              // Aerodynamic airfoil camber + subtle animated wind-ripple wave along trailing edge in flight!
              w._base.y -= panel.def.camber * sinU * sinV * 0.50;
              const trailingRipple = panel.def.ripple * flyMix * sinU * (v * v) *
                (Math.sin(u * 12.0 - time * 9.5 + panel.pIdx * 1.4) + 0.45 * Math.sin(v * 14.0 - time * 13.0));
              const idleCrease = 0.07 * Math.sin(u * 20.0 + time * 1.2) * (1 - v) * 0.4;
              w._base.y += trailingRipple + idleCrease;
              w._base.y -= foldAmount * 0.42 * sinU * sinV;
            } else {
              w._base.y -= panel.def.camber * sinU * sinV;
              w._base.y += panel.def.ripple * flyMix * sinU * sinV * Math.sin(u * 10.0 - time * 8.0);
            }
            const idx = (r * MEM_COLS + c) * 3;
            arr[idx] = w._base.x;
            arr[idx + 1] = w._base.y;
            arr[idx + 2] = w._base.z;
          }
        }
        panel.geo.attributes.position.needsUpdate = true;
        panel.geo.computeVertexNormals();
      }
    }
  }

  function updateHindMembranes(flyMix, time) {
    if (flyMix < 0.01) return;
    for (const hw of hindWings) {
      for (const panel of hw.panels) {
        const bp = panel.basePos;
        const lp = panel.livePos;
        for (let r = 0; r < HIND_ROWS; r++) {
          const v = r / (HIND_ROWS - 1);
          const v2 = v * v;
          for (let c = 0; c < HIND_COLS; c++) {
            const u = c / (HIND_COLS - 1);
            const idx = (r * HIND_COLS + c) * 3;
            const wave = 0.16 * flyMix * Math.sin(Math.PI * u) * v2 *
              Math.sin(u * 10.0 - time * 10.5 + panel.panelIdx * 1.6);
            lp[idx] = bp[idx];
            lp[idx + 1] = bp[idx + 1] + wave;
            lp[idx + 2] = bp[idx + 2];
          }
        }
        panel.geo.attributes.position.needsUpdate = true;
        panel.geo.computeVertexNormals();
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * 7. TURBULENT SCORCHING CRIMSON-ORANGE FIRE BREATH (#FF3B00)
   *    5 twisted layered flame ribbons + 240 pooled rising ember sparks
   * ------------------------------------------------------------------ */
  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.42, 4.42);
  fireGroup.visible = false;
  headGroup.add(fireGroup);

  const flameLayers = [];
  function addTurbulentFlame(length, radius, color, baseOpacity, twistTurns, segsH = 16) {
    const geo = G(new THREE.ConeGeometry(radius, length, 16, segsH, true));
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, length * 0.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = z / length;
      const ang = t * TAU * twistTurns;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const wobble = 1 + 0.22 * Math.sin(t * 14 + Math.atan2(y, x) * 3);
      pos.setXYZ(i, (x * ca - y * sa) * wobble, (x * sa + y * ca) * wobble, z);
    }
    pos.needsUpdate = true;
    const mat = M(new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    mesh.scale.setScalar(0.0001);
    fireGroup.add(mesh);
    flameLayers.push({ mesh, mat, baseOpacity, spin: (twistTurns > 0 ? 1 : -1) * (5 + Math.abs(twistTurns) * 3) });
  }

  addTurbulentFlame(6.5,  0.72, C.flameCore, 0.95,  0.8);
  addTurbulentFlame(10.5, 1.65, 0xff8c1a,    0.72, -1.1);
  addTurbulentFlame(15.0, 2.90, C.flame,     0.52,  1.4);
  addTurbulentFlame(18.5, 4.10, 0xd91c00,    0.34, -1.6);
  addTurbulentFlame(21.0, 4.90, 0x8f0d00,    0.20,  0.9);

  const EMBER_COUNT = 240;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberCol = new Float32Array(EMBER_COUNT * 3);
  const emberVel = new Float32Array(EMBER_COUNT * 3);
  const emberLife = new Float32Array(EMBER_COUNT);
  const emberGeo = G(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  const emberMat = M(new THREE.PointsMaterial({
    size: 0.95,
    map: tex ? tex.sparkMap : null,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.frustumCulled = false;
  embers.userData.noShadow = true;
  fireGroup.add(embers);

  /* ------------------------------------------------------------------ *
   * 8. PROCEDURAL ANIMATION ENGINE (idle, fly, roar, attack)
   * ------------------------------------------------------------------ */
  const POSES = {
    idle:   { bodyY: 0.0,  pitch: 0.00,  fold: 0.58, flap: 0.04, hindFlare: 0.10, jaw: 0.05, neckS: 0.86, neckArch: 0.10, tuck: 0.0, lunge: 0.0, glow: 0.06, fire: false },
    fly:    { bodyY: 9.0,  pitch: 0.10,  fold: 0.00, flap: 0.58, hindFlare: 1.00, jaw: 0.10, neckS: 0.34, neckArch: 0.08, tuck: 1.0, lunge: 0.0, glow: 0.15, fire: false },
    roar:   { bodyY: 0.0,  pitch: -0.05, fold: 0.16, flap: 0.10, hindFlare: 0.42, jaw: 0.96, neckS: 0.72, neckArch: 1.00, tuck: 0.0, lunge: 0.0, glow: 0.92, fire: false },
    attack: { bodyY: 0.0,  pitch: 0.06,  fold: 0.26, flap: 0.18, hindFlare: 0.55, jaw: 0.86, neckS: 0.24, neckArch: 0.34, tuck: 0.0, lunge: 1.4, glow: 1.00, fire: true  },
  };

  let currentPose = POSES[opts.initialPose] ? opts.initialPose : 'idle';
  const cur = { ...POSES[currentPose] };
  let fireRequested = POSES[currentPose].fire;
  let fireLevel = 0;
  let throatGlow = cur.glow;
  let animTime = 0;
  let flapPhase = 0;
  let disposed = false;

  function setPose(pose) {
    if (disposed || !POSES[pose]) return;
    currentPose = pose;
    fireRequested = POSES[pose].fire;
  }

  function setFireBreath(active) {
    if (disposed) return;
    fireRequested = !!active;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function update(dt, state) {
    if (disposed) return;
    const step = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const speed = state && typeof state.speed === 'number' && state.speed > 0 ? state.speed : 1;
    if (state) {
      if (typeof state.pose === 'string' && POSES[state.pose]) setPose(state.pose);
      if (typeof state.fire === 'boolean') setFireBreath(state.fire);
    }

    animTime += step * speed;
    const target = POSES[currentPose];
    const k = step === 0 ? 1 : 1 - Math.exp(-step * speed * 4.2);
    for (const key in target) {
      if (typeof target[key] === 'number') cur[key] = lerp(cur[key], target[key], k);
    }

    const fireOn = fireRequested || currentPose === 'attack';
    fireLevel = lerp(fireLevel, fireOn ? 1 : 0, step === 0 ? 1 : Math.min(1, step * speed * 4.5));
    if (!fireOn && fireLevel < 0.015) fireLevel = 0;
    throatGlow = lerp(throatGlow, Math.max(cur.glow, fireLevel), step === 0 ? 1 : Math.min(1, step * speed * 5.0));

    flapPhase += step * speed * TAU * CARAXES_SPEC.wingbeatHz;
    const flap = Math.sin(flapPhase);
    const flyMix = cur.tuck;
    const grounded = 1 - flyMix;

    // Body pitch pivoted cleanly near hind feet so standing talons remain locked to y = 0.00
    const pitch = cur.pitch + Math.sin(flapPhase) * 0.03 * flyMix;
    const bob = Math.sin(flapPhase - 0.5) * 0.75 * flyMix;
    const PITCH_Z = -4.0;
    bodyPivot.rotation.x = pitch;
    bodyPivot.position.y = cur.bodyY + bob + PITCH_Z * Math.sin(pitch) * grounded;
    bodyPivot.position.z = cur.lunge + PITCH_Z * (1 - Math.cos(pitch)) * grounded;

    // Hind legs tuck cleanly in flight
    for (const leg of legs) {
      leg.pivot.rotation.x = cur.tuck * 1.05;
      leg.kneePivot.rotation.x = cur.tuck * 0.28;
      leg.anklePivot.rotation.x = -cur.tuck * 0.40;
    }

    // Secondary Hind-Leg Stabilizer Wings flare wide in flight & fold neatly above ground when standing
    for (const hw of hindWings) {
      const s = hw.side;
      hw.pivot.rotation.y = s * ((1 - cur.hindFlare) * 0.95);
      hw.pivot.rotation.z = s * (Math.sin(flapPhase - 1.1) * 0.14 * cur.hindFlare - (1 - cur.hindFlare) * 0.16);
    }
    updateHindMembranes(flyMix, animTime);

    // Hyper-elongated serpentine neck: coiled cobra S-arch in idle/roar, streamlined in flight
    for (let i = 0; i < NECK_SEGS; i++) {
      const frac = i / (NECK_SEGS - 1);
      const seg = neckSegments[i];
      // Lower neck rises boldly, upper neck curves forward like a striking viper
      const sPitch = -Math.cos(frac * Math.PI) * 0.125 * cur.neckS;
      const archPitch = -cur.neckArch * 0.105 * (1 - 1.62 * frac);
      seg.rotation.x = sPitch + archPitch + Math.sin(animTime * 0.9 - i * 0.45) * 0.014;
      seg.rotation.y = Math.sin(animTime * 1.15 - i * 0.48) * (0.042 + 0.032 * cur.neckS);
    }

    // Head counter-pitch keeps roaring snout centered & menacing + eerie vocal tremor
    const roarTremor = cur.neckArch > 0.65 ? (cur.neckArch - 0.65) : 0;
    headGroup.rotation.x = 0.14 - cur.neckArch * 0.22 + Math.sin(animTime * 42) * 0.014 * roarTremor;
    headGroup.rotation.y = Math.sin(animTime * 34) * 0.016 * roarTremor;
    headGroup.rotation.z = Math.sin(animTime * 48) * 0.018 * roarTremor;

    const jawRad = Math.min(CARAXES_SPEC.jawMaxRad, cur.jaw * CARAXES_SPEC.jawMaxRad);
    jawPivot.rotation.x = jawRad;
    // Muscular tongue arches subtly during roar/attack
    tonguePivot.rotation.x = -0.14 * (jawRad / CARAXES_SPEC.jawMaxRad) + Math.sin(animTime * 16) * 0.025 * roarTremor;
    // Live-deform dynamic buccal/jaw-hinge cheek membranes & glistening roar saliva strands!
    updateBuccalMembranes(jawRad);
    updateSalivaStrands(jawRad, animTime);

    // Ultra-long whip tail S-wave
    for (let i = 0; i < TAIL_SEGS; i++) {
      const frac = i / (TAIL_SEGS - 1);
      tailSegments[i].rotation.y = Math.sin(animTime * 1.45 - i * 0.52) * (0.04 + frac * 0.085);
      tailSegments[i].rotation.x = -0.018 + Math.sin(animTime * 1.0 - i * 0.42) * 0.022;
    }

    // Primary wings: athletic wyvern fold + realistic 0.58 Hz flap with wrist/finger trailing lag
    const fold = cur.fold;
    const amp = cur.flap;
    for (const w of wings) {
      const s = w.side;
      w.pivot.rotation.y = s * fold * 0.84;
      w.pivot.rotation.z = s * (flap * amp - fold * 0.22);
      w.elbow.rotation.y = s * fold * 0.46;
      w.elbow.rotation.z = s * (Math.sin(flapPhase - 0.45) * amp * 0.20 - fold * 0.10);
      w.elbow.rotation.x = s * Math.sin(flapPhase - 0.45) * amp * 0.20;
      w.wrist.rotation.y = s * fold * 0.48;
      w.wrist.rotation.z = s * (Math.sin(flapPhase - 0.90) * amp * 0.14 - fold * 0.14);
      w.wrist.rotation.x = s * Math.sin(flapPhase - 0.90) * amp * 0.24;
      for (let f = 0; f < w.fingerGroups.length; f++) {
        w.fingerGroups[f].rotation.x = s * Math.sin(flapPhase - 1.35 - f * 0.22) * amp * 0.26;
        w.fingerGroups[f].rotation.y = s * fold * 0.08;
        w.fingerGroups[f].rotation.z = s * Math.sin(flapPhase - 1.35 - f * 0.22) * amp * 0.06;
      }
    }
    updatePrimaryMembranes(fold, flyMix, animTime);

    // Subtle chest breathing
    const breath = (Math.sin(animTime * 1.2) * 0.5 + 0.5) * grounded;
    torsoMesh.scale.set(1 + breath * 0.016, 1 + breath * 0.028, 1 + breath * 0.01);

    // Deep recessed throat furnace glow & fierce eye ember pulse
    matThroatCore.emissiveIntensity = throatGlow * 2.8;
    throatLight.intensity = throatGlow * 12.5;
    matEye.emissiveIntensity = 2.2 + Math.sin(animTime * 2.4) * 0.25 + throatGlow * 0.65;

    // Turbulent fire breath + embers
    const firing = fireLevel > 0.015;
    fireGroup.visible = firing;
    if (firing) {
      for (let i = 0; i < flameLayers.length; i++) {
        const L = flameLayers[i];
        const flick = 0.86 + 0.14 * Math.sin(animTime * 29 + i * 2.3) + 0.07 * Math.sin(animTime * 47 + i);
        L.mesh.scale.set(fireLevel * flick, fireLevel * flick, fireLevel * (0.75 + 0.42 * flick));
        L.mesh.rotation.z += step * speed * L.spin;
        L.mat.opacity = L.baseOpacity * fireLevel * flick;
      }
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        if (emberLife[i] > 0) {
          emberLife[i] -= step * speed * 1.25;
          emberPos[i3] += emberVel[i3] * step * speed;
          emberPos[i3 + 1] += emberVel[i3 + 1] * step * speed;
          emberPos[i3 + 2] += emberVel[i3 + 2] * step * speed;
          emberVel[i3 + 1] += step * speed * 1.4;
          const l = Math.max(0, emberLife[i]) * fireLevel;
          emberCol[i3] = 1.0 * l;
          emberCol[i3 + 1] = 0.28 * l;
          emberCol[i3 + 2] = 0.03 * l;
        } else if (fireLevel > 0.1 && Math.random() < fireLevel * 0.45) {
          emberLife[i] = 0.45 + Math.random() * 0.65;
          emberPos[i3] = (Math.random() - 0.5) * 0.7;
          emberPos[i3 + 1] = (Math.random() - 0.5) * 0.6;
          emberPos[i3 + 2] = Math.random() * 0.5;
          emberVel[i3] = (Math.random() - 0.5) * 3.0;
          emberVel[i3 + 1] = (Math.random() - 0.5) * 2.6 + 0.5;
          emberVel[i3 + 2] = 14 + Math.random() * 10;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
    } else {
      for (const L of flameLayers) {
        L.mesh.scale.setScalar(0.0001);
        L.mat.opacity = 0;
      }
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        emberLife[i] = 0;
        emberPos[i3] = emberPos[i3 + 1] = emberPos[i3 + 2] = 0;
        emberCol[i3] = emberCol[i3 + 1] = emberCol[i3 + 2] = 0;
      }
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
    }
  }

  /* ------------------------------------------------------------------ *
   * Stats, Shadows, and Clean GPU Disposal
   * ------------------------------------------------------------------ */
  function getStats() {
    let triangleCount = 0;
    group.traverse((o) => {
      if ((o.isMesh || o.isInstancedMesh) && o.geometry) {
        const g = o.geometry;
        let tris = 0;
        if (g.index) tris = g.index.count / 3;
        else if (g.attributes && g.attributes.position) tris = g.attributes.position.count / 3;
        triangleCount += tris * (o.isInstancedMesh ? o.count : 1);
      }
    });
    return {
      id: CARAXES_SPEC.id,
      name: CARAXES_SPEC.name,
      length_m: CARAXES_SPEC.length_m,
      wingspan_m: CARAXES_SPEC.wingspan_m,
      height_m: CARAXES_SPEC.height_m,
      triangleCount: Math.round(triangleCount),
    };
  }

  group.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      const noShadow = o.userData.noShadow === true;
      o.castShadow = noShadow ? false : opts.castShadow;
      o.receiveShadow = noShadow ? false : opts.receiveShadow;
    }
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    group.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) materials.add(m);
      if (o.isInstancedMesh && typeof o.dispose === 'function') o.dispose();
      if (o.isLight && typeof o.dispose === 'function') o.dispose();
    });
    for (const mat of materials) {
      for (const k of Object.keys(mat)) {
        const v = mat[k];
        if (v && v.isTexture && typeof v.dispose === 'function') textures.add(v);
      }
      mat.dispose();
    }
    for (const g of geometries) g.dispose();
    for (const t of textures) t.dispose();
    geometries.clear();
    materials.clear();
    textures.clear();
    if (group.parent) group.parent.remove(group);
  }

  // Snap to initial pose immediately (zero first-frame pop)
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
