/**
 * ============================================================================
 *  VHAGAR — "Queen of All Dragons" (House of the Dragon)  ·  MODEL V2
 *  Procedural Three.js wyvern — self-contained ES module
 *  (dragons/vhagar/model.js) · EXTREME HBO VFX DETAIL edition
 * ============================================================================
 *
 *  CONTRACT (THREEJS_MODULE_CONTRACT.md) — 100% intact from V1:
 *    export function createDragon(THREE, options = {}) -> {
 *      group, update, setPose, setFireBreath, getStats, dispose
 *    }
 *    - THREE is passed in from outside. NO imports, NO external textures,
 *      NO network calls. Every detail is procedural (offscreen CanvasTexture,
 *      safe fallback when `document` is undefined).
 *
 *  SCALE (1 unit = 1 meter, strict):
 *    - Total length (nose -> tail tip along Z): ~90.0 m
 *        breakdown: skull ~8.2 | neck ~19.8 | torso ~23.4 | tail ~38.7
 *    - Total wingspan (tip -> tip along X, spread): 150.0 m (75.0 m / wing)
 *    - Standing height (ground y=0 -> crown/shoulder): 25.0 m
 *    - Facing +Z, tail towards -Z, hind talons resting exactly on y = 0.
 *
 *  ANATOMY (strict wyvern — GoT / House of the Dragon):
 *    - 2 muscular digitigrade HIND LEGS + 2 forelimb BAT-LIKE WINGS.
 *      Absolutely no separate front limbs (never a 6-limbed dragon).
 *
 *  V2 — CINEMA-GRADE PROCEDURAL SCULPT (vs V1):
 *   1. sculptedLoft() everywhere: non-elliptical rings with heavy sagging
 *      belly, broad armored ribcage, pinched dorsal spine ridge, blended
 *      muscular scapulae. 28 overlapping curved chevron ventral scutes
 *      (no BoxGeometry plates). Neck/tail as sculpted flared-collar segments
 *      overlapping backward (z: -0.35) with organic horizontal skin folds
 *      built into the loft radii (no TorusGeometry rings). 40+ weathered,
 *      blunted, chipped osteoderm plates along neck/back/tail.
 *   2. Gnarled iguana-theropod skull as ONE continuous angular sculptedLoft
 *      (cranium + brow + scarred snout seamless), sunken eye sockets, thick
 *      armored scaly eyelids, crooked uneven fangs, curved horns via
 *      tubeAlongCurve (CatmullRomCurve3) with the asymmetric snapped left
 *      stub. CONTINUOUS hanging throat gullet / dewlap drape loft with deep
 *      vertical + horizontal ancient folds (no sphere blobs). CanvasTexture
 *      vertical slit pupils (#A8B058 iris) rotated outward.
 *   3. Wings: sculpted muscular humerus/forearm, curved double wing-claws,
 *      4 curved tapered finger bones (tubeAlongCurve) and 5 HIGH-RES
 *      (18x14) per-frame FK-deformed membrane panels per wing
 *      (propatagium shoulder->elbow->wrist, flank, f3->f2, f2->f1, f1->f0)
 *      driven by shoulder+elbow+wrist+finger matrices so the membrane can
 *      NEVER detach from the bones. Tattered scalloped trailing edges +
 *      alpha-cutout tear holes / claw-rake slits in the 1024 membrane map.
 *   4. Muscular ancient legs: sculpted haunches, calf + Achilles ridge,
 *      gnarled armored knee/shin plates, 3-joint toes, heavy curved sickle
 *      talons resting cleanly on y = 0.00.
 *   5. 1024x1024 synchronized PBR set: albedo (SRGBColorSpace) + strong
 *      bump + roughness (0.60 worn ridges vs 0.94 dusty mossy crevices) +
 *      membrane alpha cutouts, in weathered bronze-olive #3B4A37,
 *      copper-ash #6E5A44, mossy patina and pale old battle scars.
 *
 *  VHAGAR SIGNATURE TRAITS:
 *    - Iconic heavy sagging throat pouch (dewlap) beneath jaw + upper neck.
 *    - Torn/notched/scarred wing trailing edges; mossy ancient hide;
 *      slow menacing wingbeats (~0.35 Hz); blunted broken horns.
 *    - Colors: scales #3B4A37, accents #6E5A44, membrane #4A3F33,
 *      eyes #A8B058 (emissive), fire #FF7A1A (white-hot core).
 *    - PBR targets: roughness 0.82 base, metalness 0.08.
 *
 *  V4 MACRO CINEMA-GRADE UPGRADES (Caraxes-level benchmark):
 *    - ensureOutwardNormals audit on every loft/tube + seamless neck:
 *      1.015x collars, zero contrasting seam rings, organic Komodo/iguana
 *      longitudinal sagging folds (longFold) drifting along the neck.
 *    - ~844 THREE.InstancedMesh battle-chipped beveled 3D osteoderm crusts
 *      (skull/brow/snout, neck ridge, shoulders, flanks, tail).
 *    - Macro ancient face: live-deforming 13x11 striated buccal jaw-hinge
 *      webs + deep pharyngeal tunnel, clearcoat-0.65 moist gums, crooked
 *      fangs, clearcoat-1.0 corneal domes over sunken 512² slit eyes,
 *      5 glistening saliva strands when the jaw opens past 0.25 rad.
 *    - 2048² PBR set + dedicated gnarled cranial map; membrane upgraded to
 *      MeshPhysicalMaterial (sheen 0.60) with alpha-cutout tears preserved;
 *      trailing chord deepened ~25% for colossal tattered sails + fly flutter.
 *    - Keratin claw-sheath collars (talons/dewclaws/wing-claws), sculpted
 *      foot-pad cushions, Aemond's weathered iron/leather war saddle with
 *      rope netting (options.withSaddle !== false).
 * ============================================================================
 */

/* ----------------------------------------------------------------------------
 * Constants & exact metric spec
 * ------------------------------------------------------------------------- */

const TAU = Math.PI * 2;

// V4 global sculpt density multiplier (macro-cinema triangle budget).
const V2_DENSITY = 2.0;

const SPEC = {
  id: 'vhagar',
  name: 'Vhagar',
  LENGTH_M: 90.0,
  WINGSPAN_M: 150.0,
  HEIGHT_M: 25.0,
  SKULL_M: 8.2,
  NECK_M: 19.8,
  TORSO_M: 23.4,
  TAIL_M: 38.7,
  WINGBEAT_HZ: 0.35,          // slow, menacing wingbeat frequency
  JAW_MAX_RAD: 0.87,          // 50 degrees — clean mouth opening, no clipping
  ROUGHNESS: 0.82,
  METALNESS: 0.08,
  TEX_SIZE: 2048, // V4: macro-cinema PBR resolution
  MEMBRANE_GRID: [18, 14],    // 18x14 cells per panel (V2 requirement)
  COLORS: {
    primary: 0x3b4a37,        // weathered bronze-olive & mossy dark green
    secondary: 0x6e5a44,      // muted copper-bronze & ash-gray
    membrane: 0x4a3f33,       // tattered earthy brown-olive
    eye: 0xa8b058,            // pale aged yellow-green (emissive iris)
    flame: 0xff7a1a,          // blinding incandescent orange-gold
    flameCore: 0xfff2d4,      // white-hot core
    scar: 0x4a3b2c,
    tongue: 0x5a3a2a,
    tooth: 0xcfc4a8,
    pupil: 0x0d0d08,
  },
};

/* ----------------------------------------------------------------------------
 * Deterministic pseudo-random (mulberry32) — stable tears, scars, chipping
 * ------------------------------------------------------------------------- */

function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ----------------------------------------------------------------------------
 * Small color helpers for canvas painting
 * ------------------------------------------------------------------------- */

function hexToRgb(hex) {
  return { r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255 };
}

function mixRgb(c1, c2, t) {
  return {
    r: Math.round(c1.r + (c2.r - c1.r) * t),
    g: Math.round(c1.g + (c2.g - c1.g) * t),
    b: Math.round(c1.b + (c2.b - c1.b) * t),
  };
}

function rgbCss(c, alpha) {
  return alpha === undefined
    ? `rgb(${c.r},${c.g},${c.b})`
    : `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function grayCss(v) {
  const g = Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${g},${g},${g})`;
}

/* ----------------------------------------------------------------------------
 * Procedural scale painting — ONE shared scale field drives albedo, bump and
 * roughness so the three maps stay perfectly synchronized (V2 area 5).
 * mode: 'albedo' | 'bump' | 'rough'
 * ------------------------------------------------------------------------- */

function paintScales(ctx, size, baseHex, accentHex, mode, seed, gnarl) {
  const rng = makeRng(seed || 0x5eed1e);
  const base = hexToRgb(baseHex);
  const accent = hexToRgb(accentHex);
  const moss = { r: 74, g: 92, b: 58 };      // mossy ancient patina
  const dark = { r: 26, g: 30, b: 22 };
  const pale = { r: 205, g: 196, b: 172 };   // pale old battle scars

  // Dusty mossy crevices = roughest (0.94); worn ridge centers = 0.60.
  const ROUGH_CREVICE = 240;
  const ROUGH_RIDGE = 153;

  if (mode === 'rough') {
    ctx.fillStyle = grayCss(ROUGH_CREVICE);
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.fillStyle = mode === 'bump' ? grayCss(128) : rgbCss(base);
    ctx.fillRect(0, 0, size, size);
  }

  // Overlapping rows of rounded, weathered scales (reptilian tiling).
  const stepX = size / 60;
  const stepY = size / 79;
  let row = 0;
  for (let y = -stepY; y < size + stepY; y += stepY, row++) {
    const xOff = (row % 2) * stepX * 0.5;
    for (let x = -stepX; x < size + stepX; x += stepX) {
      const cx = x + xOff + (rng() - 0.5) * stepX * 0.13;
      const cy = y + (rng() - 0.5) * stepY * 0.13;
      const r = stepX * (0.42 + rng() * 0.2);
      const tilt = (rng() - 0.5) * 0.5;
      const weather = rng();
      const worn = rng(); // how polished/worn this particular scale is

      if (mode === 'bump') {
        const g = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.12, cx, cy, r);
        g.addColorStop(0, grayCss(226));
        g.addColorStop(0.62, grayCss(150));
        g.addColorStop(1, grayCss(48));
        ctx.fillStyle = g;
      } else if (mode === 'rough') {
        const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        g.addColorStop(0, grayCss(ROUGH_RIDGE + (1 - worn) * 26));
        g.addColorStop(1, grayCss(ROUGH_CREVICE));
        ctx.fillStyle = g;
      } else {
        let c = mixRgb(base, accent, weather * 0.55);
        if (weather > 0.82) c = mixRgb(c, moss, (weather - 0.82) * 2.4);
        if (weather < 0.1) c = mixRgb(c, dark, 0.35);
        ctx.fillStyle = rgbCss(c);
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.8, tilt, 0, TAU);
      ctx.fill();

      if (mode === 'albedo') {
        ctx.strokeStyle = rgbCss(mixRgb(c_forStroke(base, accent, weather, moss, dark), dark, 0.55), 0.55);
        ctx.lineWidth = size / 470;
        ctx.stroke();
      }
    }
  }

  if (mode === 'albedo') {
    // Large-scale weathering: dry copper-bronze patches + moss blooms.
    for (let i = 0; i < 60; i++) {
      const x = rng() * size, y = rng() * size;
      const r = size * (0.028 + rng() * 0.09);
      const dry = rng() > 0.5;
      const c = dry ? mixRgb(accent, base, rng() * 0.5) : mixRgb(moss, base, 0.25 + rng() * 0.4);
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rgbCss(c, 0.32));
      g.addColorStop(1, rgbCss(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    // Old battle scars: thin pale drag-lines across the hide.
    ctx.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      let x = rng() * size, y = rng() * size;
      let ang = rng() * TAU;
      ctx.strokeStyle = rgbCss(mixRgb(accent, pale, 0.55), 0.30);
      ctx.lineWidth = size / 360 + rng() * size / 300;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 4 + Math.floor(rng() * 5);
      for (let s = 0; s < segs; s++) {
        ang += (rng() - 0.5) * 0.9;
        x += Math.cos(ang) * (size * 0.014 + rng() * size * 0.032);
        y += Math.sin(ang) * (size * 0.014 + rng() * size * 0.032);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Fine speckle noise (ancient, dusty hide).
    for (let i = 0; i < 5200; i++) {
      const x = rng() * size, y = rng() * size;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,250,235,0.05)' : 'rgba(10,12,8,0.07)';
      ctx.fillRect(x, y, 1.6, 1.6);
    }
    if (gnarl) {
      // V4: gnarled ancient cranial cracking + mossy crust blooms.
      ctx.strokeStyle = 'rgba(16,18,12,0.5)';
      ctx.lineCap = 'round';
      for (let i = 0; i < 30; i++) {
        let x = rng() * size, y = rng() * size;
        let ang = rng() * TAU;
        ctx.lineWidth = size / 300 + rng() * size / 240;
        ctx.beginPath();
        ctx.moveTo(x, y);
        const segs = 3 + Math.floor(rng() * 4);
        for (let s = 0; s < segs; s++) {
          ang += (rng() - 0.5) * 1.4;
          x += Math.cos(ang) * (size * 0.01 + rng() * size * 0.02);
          y += Math.sin(ang) * (size * 0.01 + rng() * size * 0.02);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        const x = rng() * size, y = rng() * size;
        const r = size * (0.02 + rng() * 0.05);
        const c = mixRgb(moss, base, 0.3 + rng() * 0.4);
        const g2 = ctx.createRadialGradient(x, y, 1, x, y, r);
        g2.addColorStop(0, rgbCss(c, 0.4));
        g2.addColorStop(1, rgbCss(c, 0));
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
    }
  } else if (mode === 'rough') {
    // Crevice network stays rough; a few worn scar trails polish slightly.
    ctx.strokeStyle = grayCss(ROUGH_CREVICE + 8);
    ctx.lineWidth = size / 470;
    for (let y = 0; y < size; y += stepY) {
      ctx.beginPath();
      ctx.moveTo(0, y + stepY * 0.55);
      ctx.lineTo(size, y + stepY * 0.55);
      ctx.stroke();
    }
  }
  // bump mode relies on the per-scale radial gradients alone (strong relief).
}

/** Helper so the albedo stroke can reuse the same blend logic. */
function c_forStroke(base, accent, weather, moss, dark) {
  let c = mixRgb(base, accent, weather * 0.55);
  if (weather > 0.82) c = mixRgb(c, moss, (weather - 0.82) * 2.4);
  if (weather < 0.1) c = mixRgb(c, dark, 0.35);
  return c;
}

/* ----------------------------------------------------------------------------
 * Procedural wing-membrane painting: leathery veins, mossy dust, battle tear
 * holes + claw-rake slits (alpha cutout) at 1024x1024.
 * ------------------------------------------------------------------------- */

function paintMembraneVeins(ctx, size) {
  const rng = makeRng(0x4a3f33);
  const base = hexToRgb(SPEC.COLORS.membrane);
  const veinDark = { r: 42, g: 34, b: 26 };
  const veinLight = mixRgb(base, { r: 122, g: 108, b: 84 }, 0.55);
  const moss = { r: 70, g: 82, b: 52 };

  ctx.fillStyle = rgbCss(base);
  ctx.fillRect(0, 0, size, size);

  // Leathery mottling + dust.
  for (let i = 0; i < 90; i++) {
    const x = rng() * size, y = rng() * size;
    const r = size * (0.02 + rng() * 0.08);
    const roll = rng();
    const c = roll > 0.66 ? mixRgb(base, veinLight, 0.35)
      : roll > 0.33 ? mixRgb(base, veinDark, 0.3)
        : mixRgb(base, moss, 0.3);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rgbCss(c, 0.3));
    g.addColorStop(1, rgbCss(c, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Branching veins crawling out from the wing-root side (canvas bottom).
  function vein(x, y, ang, len, width, depth) {
    if (depth <= 0 || len < 5) return;
    const steps = 3 + Math.floor(rng() * 3);
    ctx.strokeStyle = rgbCss(depth > 1 ? veinDark : mixRgb(veinDark, veinLight, 0.4), 0.5);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      ang += (rng() - 0.5) * 0.8;
      x += Math.cos(ang) * (len / steps);
      y += Math.sin(ang) * (len / steps);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    const branches = depth > 1 ? 2 : 1;
    for (let b = 0; b < branches; b++) {
      vein(x, y, ang + (rng() - 0.5) * 1.6, len * 0.62, width * 0.6, depth - 1);
    }
  }
  for (let i = 0; i < 8; i++) {
    vein(rng() * size, size + 8, -Math.PI / 2 + (rng() - 0.5) * 1.1,
      size * (0.5 + rng() * 0.4), size / 300, 3);
  }

  // Translucent thin-spot highlights (subtle backlit-leather feel).
  for (let i = 0; i < 34; i++) {
    const x = rng() * size, y = rng() * size;
    const r = size * (0.012 + rng() * 0.04);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rgbCss(veinLight, 0.16));
    g.addColorStop(1, rgbCss(veinLight, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

function paintMembraneAlpha(ctx, size) {
  const rng = makeRng(0x7a11ce);
  // Opaque everywhere...
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  // ...except torn holes (alpha-cutout) and claw-rake slits: black = cut.
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  function jaggedBlob(cx, cy, r, points) {
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * TAU;
      const rr = r * (0.55 + rng() * 0.75);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr * (0.7 + rng() * 0.5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // A few big combat/age holes, biased away from the borders.
  const holes = 10;
  for (let i = 0; i < holes; i++) {
    const cx = size * 0.12 + rng() * size * 0.76;
    const cy = size * 0.12 + rng() * size * 0.76;
    jaggedBlob(cx, cy, size * (0.018 + rng() * 0.045), 9 + Math.floor(rng() * 6));
    if (rng() > 0.45) {
      jaggedBlob(cx + (rng() - 0.5) * size * 0.14,
        cy + (rng() - 0.5) * size * 0.14,
        size * (0.008 + rng() * 0.016), 7);
    }
  }
  // Claw-rake slits: long thin parallel cuts, like another dragon's claws.
  ctx.lineCap = 'round';
  for (let rake = 0; rake < 3; rake++) {
    const baseX = size * (0.15 + rng() * 0.6);
    const baseY = size * (0.15 + rng() * 0.6);
    const ang = rng() * TAU;
    for (let k = 0; k < 3 + Math.floor(rng() * 2); k++) {
      let x = baseX + Math.cos(ang + Math.PI / 2) * k * size * 0.035;
      let y = baseY + Math.sin(ang + Math.PI / 2) * k * size * 0.035;
      let a2 = ang + (rng() - 0.5) * 0.25;
      ctx.lineWidth = size * (0.004 + rng() * 0.005);
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 3 + Math.floor(rng() * 3);
      for (let s = 0; s < segs; s++) {
        a2 += (rng() - 0.5) * 0.5;
        x += Math.cos(a2) * (size * 0.03 + rng() * size * 0.05);
        y += Math.sin(a2) * (size * 0.03 + rng() * size * 0.05);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
}

/* ----------------------------------------------------------------------------
 * Eye texture: pale aged yellow-green iris with a vertical slit pupil.
 * Slit is painted at u=0.5 of the sphere UVs; the eye mesh is rotated so the
 * slit faces outward-forward (fierce from side AND front).
 * ------------------------------------------------------------------------- */

function paintEye(ctx, size) {
  const rng = makeRng(0xa8b058);
  const iris = hexToRgb(SPEC.COLORS.eye);
  const irisDeep = mixRgb(iris, { r: 40, g: 44, b: 16 }, 0.55);
  const limbal = { r: 18, g: 20, b: 10 };

  // Aged radial iris.
  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.05,
    size * 0.5, size * 0.5, size * 0.62);
  g.addColorStop(0, rgbCss(mixRgb(iris, { r: 235, g: 235, b: 180 }, 0.35)));
  g.addColorStop(0.45, rgbCss(iris));
  g.addColorStop(0.8, rgbCss(irisDeep));
  g.addColorStop(1, rgbCss(limbal));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Radial aged striations.
  ctx.strokeStyle = rgbCss(irisDeep, 0.5);
  for (let i = 0; i < 90; i++) {
    const a = rng() * TAU;
    const r0 = size * (0.1 + rng() * 0.12);
    const r1 = size * (0.3 + rng() * 0.28);
    ctx.lineWidth = size * (0.004 + rng() * 0.006);
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + Math.cos(a) * r0, size * 0.5 + Math.sin(a) * r0);
    ctx.lineTo(size * 0.5 + Math.cos(a) * r1, size * 0.5 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Vertical slit pupil (centered at u=0.5, v=0.5).
  ctx.fillStyle = '#050503';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.5, size * 0.055, size * 0.34, 0, 0, TAU);
  ctx.fill();
  // Slight slit waver (ancient, irregular).
  ctx.beginPath();
  ctx.ellipse(size * 0.51, size * 0.42, size * 0.03, size * 0.1, 0.2, 0, TAU);
  ctx.fill();

  // Dusty highlight speckle.
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,230,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rng() * size, rng() * size, 1.5, 1.5);
  }
}

function paintSpark(ctx, size) {
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255,255,240,1)');
  g.addColorStop(0.25, 'rgba(255,190,90,0.95)');
  g.addColorStop(0.55, 'rgba(255,122,26,0.55)');
  g.addColorStop(1.0, 'rgba(255,90,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}

/* ----------------------------------------------------------------------------
 * V4: buccal striation map — dark maroon muscle-fiber streaks for the
 * jaw-hinge webs (bump + albedo detail, runs along the fibers).
 * ------------------------------------------------------------------------- */

function paintBuccal(ctx, size) {
  const rng = makeRng(0xb00c1a1);
  // Base: deep moist maroon.
  ctx.fillStyle = '#2c100b';
  ctx.fillRect(0, 0, size, size);
  // Longitudinal fiber streaks (slight diagonal waver).
  for (let i = 0; i < 160; i++) {
    const y0 = rng() * size;
    const w = size * (0.004 + rng() * 0.012);
    const dark = rng() > 0.5;
    ctx.strokeStyle = dark ? 'rgba(12,4,3,0.55)' : 'rgba(120,48,36,0.35)';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(-size * 0.05, y0);
    const segs = 5;
    for (let s2 = 1; s2 <= segs; s2++) {
      const x = (s2 / segs) * size * 1.1;
      const y = y0 + Math.sin(s2 * 1.7 + i) * size * 0.02 + (rng() - 0.5) * size * 0.015;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Moist sheen blotches + dark crease pits.
  for (let i = 0; i < 90; i++) {
    const x = rng() * size, y = rng() * size;
    const r = size * (0.01 + rng() * 0.05);
    const g2 = ctx.createRadialGradient(x, y, 1, x, y, r);
    const c = rng() > 0.5 ? 'rgba(150,70,52,0.16)' : 'rgba(8,3,2,0.3)';
    g2.addColorStop(0, c);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

/* ----------------------------------------------------------------------------
 * createScaleTextures(THREE) — 1024x1024 procedural PBR set.
 * Returns null when `document` is unavailable (server/headless): callers then
 * fall back to plain MeshStandardMaterial colors. Caller disposes all.
 * ------------------------------------------------------------------------- */

function createScaleTextures(THREE) {
  if (typeof document === 'undefined') return null;

  const S = SPEC.TEX_SIZE;
  const registry = [];
  function canvasTexture(size, painter, { srgb = false, repeat = 1 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    painter(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    if (srgb && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    registry.push(tex);
    return tex;
  }

  const C = SPEC.COLORS;
  const out = {
    // Primary hide (#3B4A37): synchronized albedo / bump / roughness set.
    scaleAlbedoPrimary: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'albedo'), { srgb: true }),
    scaleBump: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'bump')),
    scaleRoughness: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'rough')),
    // Secondary accent hide (scutes, eyelids, dewlap) — copper-bronze.
    scaleAlbedoSecondary: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.secondary, C.primary, 'albedo'), { srgb: true }),
    scaleRoughnessSecondary: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.secondary, C.primary, 'rough')),
    // V4: dedicated gnarled ancient cranial map (deep cracking + crusts).
    scaleAlbedoCranial: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'albedo', 0x5eed1f, 1), { srgb: true }),
    // Wing membrane: veined leather albedo + 1024 alpha cutout mask.
    membraneAlbedo: canvasTexture(S, paintMembraneVeins, { srgb: true }),
    membraneAlpha: canvasTexture(S, paintMembraneAlpha),
    // Aged slit-pupil eye (512x512 V4 macro corneal detail).
    eye: canvasTexture(512, paintEye, { srgb: true }),
    // V4: striated dark buccal muscle-fiber map (jaw-hinge webs).
    buccalStriation: canvasTexture(512, paintBuccal, { srgb: true }),
    // Ember particle sprite.
    spark: canvasTexture(64, paintSpark, { srgb: true }),
  };
  out.__registry = registry;
  if (!out.scaleAlbedoPrimary || !out.scaleRoughness || !out.membraneAlbedo || !out.membraneAlpha) return null;
  return out;
}

/* ----------------------------------------------------------------------------
 * createDragon — main factory (V2: Phases 1-4 fused, cinema-grade sculpt)
 * ------------------------------------------------------------------------- */

export function createDragon(THREE, options = {}) {
  const opts = {
    debugBounds: options.debugBounds === true,
    castShadow: options.castShadow !== false,
    receiveShadow: options.receiveShadow !== false,
    initialPose: typeof options.initialPose === 'string' ? options.initialPose : 'idle',
    variant: options.variant || null,
    // V4: Aemond-style weathered war saddle behind the shoulders (opt-out).
    withSaddle: options.withSaddle !== false,
  };

  // Deterministic RNG for Vhagar-specific wear (tears, scars, chipping).
  const rng = makeRng(0x1c7a7);

  // GPU resource registries for a leak-free dispose().
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  function G(geo) { geometries.add(geo); return geo; }
  function M(mat) { materials.add(mat); return mat; }
  function T(tex) { if (tex) textures.add(tex); return tex; }

  const tex = createScaleTextures(THREE);
  if (tex) tex.__registry.forEach(T);

  const C = SPEC.COLORS;

  /* ------------------------------------------------------------------ *
   * Materials — synchronized albedo / bump / roughness PBR set (V2 area 5)
   * roughnessMap encodes absolute roughness (0.60 worn ridges .. 0.94 dusty
   * mossy crevices), so material.roughness = 1.0 lets the map rule.
   * Fallback (no document): plain colors at the 0.82 / 0.08 PBR targets.
   * ------------------------------------------------------------------ */

  function hideMaterial(albedo, rough, bumpScale) {
    return M(new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : C.primary,
      map: tex ? T(albedo) : null,
      bumpMap: tex ? T(tex.scaleBump) : null,
      bumpScale,
      roughnessMap: tex ? T(rough) : null,
      roughness: tex ? 1.0 : SPEC.ROUGHNESS,
      metalness: SPEC.METALNESS,
    }));
  }

  const scaleMatPrimary = hideMaterial(tex ? tex.scaleAlbedoPrimary : null, tex ? tex.scaleRoughness : null, 0.55);
  if (!tex) scaleMatPrimary.color.setHex(C.primary);

  // V4: gnarled ancient cranial hide for the skull + jaw.
  const scaleMatCranial = hideMaterial(tex ? tex.scaleAlbedoCranial : null, tex ? tex.scaleRoughness : null, 0.6);
  if (!tex) scaleMatCranial.color.setHex(C.primary);

  const scaleMatSecondary = hideMaterial(tex ? tex.scaleAlbedoSecondary : null, tex ? tex.scaleRoughnessSecondary : null, 0.4);
  if (!tex) scaleMatSecondary.color.setHex(C.secondary);

  // Weathered bone / horn / claw / osteoderm material (muted copper-bronze).
  const plateMat = M(new THREE.MeshStandardMaterial({
    color: 0x8a7455,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.2,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 0.85 : 0.58,
    metalness: 0.10,
  }));

  const toothMat = M(new THREE.MeshStandardMaterial({ color: C.tooth, roughness: 0.35, metalness: 0.02 }));
  const scarMat = M(new THREE.MeshStandardMaterial({ color: C.scar, roughness: 0.92, metalness: 0.02 }));
  const tongueMat = M(new THREE.MeshStandardMaterial({ color: C.tongue, roughness: 0.55, metalness: 0.02 }));
  const nostrilMat = M(new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.8, metalness: 0.0 }));

  // Tattered leathery wing membrane — V4 physical sheen, DoubleSide,
  // alpha-cutout tear holes preserved (alphaTest 0.5).
  const membraneMat = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0xffffff : C.membrane,
    map: tex ? T(tex.membraneAlbedo) : null,
    alphaMap: tex ? T(tex.membraneAlpha) : null,
    alphaTest: tex ? 0.5 : 0.0,
    side: THREE.DoubleSide,
    roughness: 0.75,
    metalness: 0.05,
    sheen: 0.60,
    sheenColor: 0x6e5a44,
    sheenRoughness: 0.72,
    emissive: 0x2a1a0e,          // subtle backlit-leather / rim feel
    emissiveIntensity: 0.30,
  }));

  // V4: wet glossy corneal eyes — physical clearcoat 1.0 over the 512²
  // cold yellow-green slit-pupil iris; emissive ramps in roar.
  const eyeMat = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0xffffff : 0x23260f,
    map: tex ? T(tex.eye) : null,
    emissive: C.eye,
    emissiveMap: tex ? T(tex.eye) : null,
    emissiveIntensity: 0.65, // V3: cold ancient reptilian eyes (0.65 idle .. 1.2 roar)
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));

  // V4: wet corneal dome sheen layered over each eyeball (glistening film).
  const corneaMat = M(new THREE.MeshPhysicalMaterial({
    color: 0xdfe8d8,
    transparent: true,
    opacity: 0.16,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    depthWrite: false,
    side: THREE.FrontSide,
  }));

  // V4: moist weathered gums seating the fangs (clearcoat 0.65 wet sheen).
  const gumMat = M(new THREE.MeshPhysicalMaterial({
    color: 0x5c2f26,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.25,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.28,
  }));

  // V4: striated dark buccal muscle webs (live-deforming jaw hinge).
  const buccalWebMat = M(new THREE.MeshStandardMaterial({
    color: 0x38150e,
    map: tex ? T(tex.buccalStriation) : null,
    bumpMap: tex ? T(tex.buccalStriation) : null,
    bumpScale: 0.5,
    roughness: 0.52,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));

  // V4: deep dark pharyngeal throat tunnel — moist, near-black.
  const pharynxMat = M(new THREE.MeshPhysicalMaterial({
    color: 0x0d0502,
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.5,
    side: THREE.DoubleSide,
  }));

  // V4: glistening saliva strands (jaw open > 0.25 rad).
  const salivaMat = M(new THREE.MeshPhysicalMaterial({
    color: 0xcfe0cc,
    transparent: true,
    opacity: 0.0,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  }));

  // V4: dark keratin for claw-sheath collars.
  const keratinMat = M(new THREE.MeshStandardMaterial({
    color: 0x453521,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.15,
    roughness: 0.5,
    metalness: 0.05,
  }));

  // V4: Aemond's weathered war-saddle kit (leather / iron / rope).
  const saddleLeatherMat = M(new THREE.MeshStandardMaterial({
    color: 0x33241a,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.3,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const saddleIronMat = M(new THREE.MeshStandardMaterial({
    color: 0x57514a,
    roughness: 0.45,
    metalness: 0.75,
  }));
  const ropeMat = M(new THREE.MeshStandardMaterial({
    color: 0x77643f,
    roughness: 1.0,
    metalness: 0.0,
  }));

  const throatCoreMat = M(new THREE.MeshStandardMaterial({
    color: 0x2a1206,
    emissive: C.flame,
    emissiveIntensity: 0.0,      // ramps up while roaring / breathing fire
    roughness: 0.4,
    metalness: 0.0,
  }));

  /* ------------------------------------------------------------------ *
   * Scene graph skeleton (contract pivots, identical to V1)
   * ------------------------------------------------------------------ */

  const group = new THREE.Group();
  group.name = 'vhagar_root';

  const bodyPivot = new THREE.Group();       // whole-body pitch / lift / bob
  bodyPivot.name = 'bodyPivot';
  group.add(bodyPivot);

  const torsoGroup = new THREE.Group();      // everything attached to the trunk
  torsoGroup.name = 'torsoGroup';
  bodyPivot.add(torsoGroup);

  const pelvisGroup = new THREE.Group();     // tail attachment at the pelvis
  pelvisGroup.name = 'pelvisGroup';
  pelvisGroup.position.set(0, 14.7, -11.3);
  torsoGroup.add(pelvisGroup);

  const neckRoot = new THREE.Group();
  neckRoot.name = 'neckRoot';
  neckRoot.position.set(0, 17.6, 10.9);
  neckRoot.rotation.x = -0.16;               // neck sweeps forward and up
  torsoGroup.add(neckRoot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.name = 'leftWingPivot';
  // V4: wing root tucked forward under the front pauldron (massive shoulder)
  // so the deepened V4 trailing chord keeps the folded idle bbox at 90 m.
  leftWingPivot.position.set(-6.9, 20.2, 6.5);
  torsoGroup.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.name = 'rightWingPivot';
  rightWingPivot.position.set(6.9, 20.2, 6.5);
  torsoGroup.add(rightWingPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.name = 'leftLegPivot';
  leftLegPivot.position.set(-4.9, 13.4, -8.0);
  torsoGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.name = 'rightLegPivot';
  rightLegPivot.position.set(4.9, 13.4, -8.0);
  torsoGroup.add(rightLegPivot);

  const tailRoot = new THREE.Group();
  tailRoot.name = 'tailRoot';
  pelvisGroup.add(tailRoot);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';

  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';

  /* ------------------------------------------------------------------ *
   * Generic helpers
   * ------------------------------------------------------------------ */

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);

  function mesh(geo, mat, name, pos, rot, scl, noShadow) {
    const m = new THREE.Mesh(geo, mat);
    if (name) m.name = name;
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl !== undefined && scl !== null) {
      if (typeof scl === 'number') m.scale.setScalar(scl);
      else m.scale.set(scl[0], scl[1], scl[2]);
    }
    if (noShadow) m.userData.noShadow = true;
    return m;
  }

  /** Sample n points along a polyline (endpoints included). */
  function samplePolyline(pts, n) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]);
      segs.push(d);
      total += d;
    }
    const out = [];
    for (let k = 0; k < n; k++) {
      const target = (k / (n - 1)) * total;
      let acc = 0;
      let si = 0;
      while (si < segs.length - 1 && acc + segs[si] < target) { acc += segs[si]; si++; }
      const t = segs[si] > 0 ? (target - acc) / segs[si] : 0;
      const a = pts[si];
      const b = pts[si + 1];
      out.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ]);
    }
    return out;
  }

  /**
   * V4: enforce 100% outward triangle winding on closed lofts/tubes —
   * sums normal·(pos-center) over all vertices; if negative, flips the
   * index winding and recomputes normals.
   */
  function ensureOutwardNormals(geo) {
    const posAttr = geo.attributes.position;
    const nAttr = geo.attributes.normal;
    if (!posAttr || !nAttr) return geo;
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const cx = (bb.min.x + bb.max.x) / 2;
    const cy = (bb.min.y + bb.max.y) / 2;
    const cz = (bb.min.z + bb.max.z) / 2;
    let sum = 0;
    for (let i = 0; i < posAttr.count; i++) {
      sum += nAttr.getX(i) * (posAttr.getX(i) - cx)
        + nAttr.getY(i) * (posAttr.getY(i) - cy)
        + nAttr.getZ(i) * (posAttr.getZ(i) - cz);
    }
    if (sum < 0 && geo.index) {
      const a = geo.index.array;
      for (let i = 0; i < a.length; i += 3) {
        const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t;
      }
      geo.index.needsUpdate = true;
      geo.computeVertexNormals();
    }
    return geo;
  }

  /**
   * V2 sculpted loft: non-elliptical rings along local +Z.
   * ring: { z, rx, ry, cy, belly, pinch, bulge, fold, longFold, longPhase }
   *  - belly: extra downward stretch of the lower half (sagging gut)
   *  - pinch: dorsal spine-ridge groove pulled into the top centerline
   *  - bulge: lateral muscular flare (scapulae / haunch blend)
   *  - fold:  horizontal skin crease built into the radius at this ring
   *  - longFold/longPhase: V4 longitudinal Komodo/iguana sagging folds
   *    (angular modulation, continuous along the length)
   */
  function sculptedLoft(rings, radialIn, uvTile) {
    const radialSegs = Math.max(6, Math.round(radialIn * V2_DENSITY));
    // Normalize to descending-z order so winding/caps stay consistent.
    const descending = rings[0].z >= rings[rings.length - 1].z;
    const rs = descending ? rings : rings.slice().reverse();
    const pos = [];
    const uv = [];
    const idx = [];
    const nR = rs.length;
    const cum = [0];
    for (let i = 1; i < nR; i++) {
      cum.push(cum[i - 1] + Math.hypot(rs[i].z - rs[i - 1].z, rs[i].cy - rs[i - 1].cy));
    }
    const total = cum[nR - 1] || 1;
    const tile = uvTile || 6;
    for (let i = 0; i < nR; i++) {
      const r = rs[i];
      const belly = r.belly || 0;
      const pinch = r.pinch || 0;
      const bulge = r.bulge || 0;
      const fold = r.fold || 0;
      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * TAU;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        let m = 1;
        m -= pinch * Math.exp(-Math.pow(ca / 0.32, 2)) * Math.max(0, sa);
        m += bulge * Math.exp(-Math.pow((sa - 0.15) / 0.5, 2));
        const lf = r.longFold || 0;
        if (lf) m *= 1 + lf * Math.cos(7 * a + (r.longPhase || 0));
        m *= 1 + fold;
        const x = ca * r.rx * m;
        let y = r.cy + sa * r.ry * m;
        if (sa < 0) y = r.cy + sa * r.ry * m * (1 + belly);
        pos.push(x, y, r.z);
        uv.push((j / radialSegs) * 3, (cum[i] / total) * (total / tile));
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < nR - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    // Caps (front faces +Z, back faces -Z).
    const r0 = rs[0];
    const c0 = pos.length / 3;
    pos.push(0, r0.cy, r0.z);
    uv.push(0.5, 0.5);
    for (let j = 0; j < radialSegs; j++) idx.push(c0, j, j + 1);
    const rN = rs[nR - 1];
    const cN = pos.length / 3;
    pos.push(0, rN.cy, rN.z);
    uv.push(0.5, 0.5);
    const base = (nR - 1) * stride;
    for (let j = 0; j < radialSegs; j++) idx.push(cN, base + j + 1, base + j);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return G(ensureOutwardNormals(g));
  }

  /**
   * V2 tapered tube along a CatmullRomCurve3 through `points` (array of
   * [x,y,z]). radiusFn(t, ca, sa) -> radius, letting the sculpt add muscle
   * bulges / tendons / flares per angle. Used for horns, claws, fingers,
   * limb bones, eyelids, Achilles ridges.
   */
  function tubeAlongCurve(points, radiusFn, tubularIn, radialIn, capStart, capEnd) {
    const tubularSegs = Math.max(4, Math.round(tubularIn * 1.4));
    const radialSegs = Math.max(5, Math.round(radialIn * V2_DENSITY));
    const vs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(vs, false, 'catmullrom', 0.5);
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      const p = curve.getPoint(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * TAU;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const r = Math.max(0.001, radiusFn(t, ca, sa));
        pos.push(
          p.x + (N.x * ca + B.x * sa) * r,
          p.y + (N.y * ca + B.y * sa) * r,
          p.z + (N.z * ca + B.z * sa) * r,
        );
        uv.push((j / radialSegs) * 2, t * 4);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    if (capStart !== false) {
      const cA = pos.length / 3;
      const pA = curve.getPoint(0);
      pos.push(pA.x, pA.y, pA.z);
      uv.push(0.5, 0.5);
      for (let j = 0; j < radialSegs; j++) idx.push(cA, j + 1, j);
    }
    if (capEnd !== false) {
      const cB = pos.length / 3;
      const pB = curve.getPoint(1);
      pos.push(pB.x, pB.y, pB.z);
      uv.push(0.5, 0.5);
      const base = tubularSegs * stride;
      for (let j = 0; j < radialSegs; j++) idx.push(cB, base + j, base + j + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return G(ensureOutwardNormals(g));
  }

  /** Straight tapered limb segment between two points (muscle bulge aware). */
  function limbBetween(a, b, r0, r1, bulgeAt, bulgeAmt, mat, segs, radial) {
    const mid = [
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
    ];
    const pts = bulgeAt
      ? [a, [a[0] + (mid[0] - a[0]) * bulgeAt, a[1] + (mid[1] - a[1]) * bulgeAt, a[2] + (mid[2] - a[2]) * bulgeAt], b]
      : [a, b];
    const geo = tubeAlongCurve(pts, (t) => {
      const base = r0 + (r1 - r0) * t;
      const bump = bulgeAt ? Math.exp(-Math.pow((t - bulgeAt) / 0.28, 2)) * bulgeAmt : 0;
      return base + bump;
    }, segs || 10, radial || 10, true, true);
    return new THREE.Mesh(geo, mat);
  }

  /* ------------------------------------------------------------------ *
   * V2 AREA 1 — Sculpted ancient juggernaut torso
   * non-elliptical sculptedLoft: heavy sagging belly, broad armored
   * ribcage, pinched dorsal spine ridge, blended muscular scapulae.
   * NO SphereGeometry shoulder balls, NO BoxGeometry plates.
   * ------------------------------------------------------------------ */

  const TORSO_RINGS = [
    { z: 11.7, rx: 4.6, ry: 5.2, cy: 17.0, belly: 0.05, pinch: 0.10, bulge: 0.10 },
    { z: 10.6, rx: 5.6, ry: 6.0, cy: 16.9, belly: 0.08, pinch: 0.12, bulge: 0.20 },
    { z: 9.4, rx: 6.4, ry: 6.5, cy: 16.8, belly: 0.10, pinch: 0.14, bulge: 0.24, fold: -0.025 },
    { z: 8.0, rx: 7.1, ry: 6.8, cy: 16.6, belly: 0.12, pinch: 0.15, bulge: 0.20 },
    { z: 6.2, rx: 7.7, ry: 7.0, cy: 16.4, belly: 0.14, pinch: 0.16, bulge: 0.14, fold: -0.02 },
    { z: 4.2, rx: 8.0, ry: 7.1, cy: 16.2, belly: 0.16, pinch: 0.17, bulge: 0.08 },
    { z: 2.0, rx: 8.1, ry: 7.2, cy: 16.0, belly: 0.18, pinch: 0.18, bulge: 0.04, fold: -0.03 },
    { z: 0.0, rx: 8.0, ry: 7.2, cy: 15.9, belly: 0.20, pinch: 0.18, bulge: 0.02 },
    { z: -2.2, rx: 7.7, ry: 7.0, cy: 15.8, belly: 0.18, pinch: 0.17, bulge: 0.0, fold: -0.025 },
    { z: -4.4, rx: 7.2, ry: 6.6, cy: 15.7, belly: 0.15, pinch: 0.16, bulge: 0.0 },
    { z: -6.6, rx: 6.5, ry: 6.1, cy: 15.5, belly: 0.12, pinch: 0.15, bulge: 0.0, fold: -0.02 },
    { z: -8.6, rx: 5.6, ry: 5.4, cy: 15.2, belly: 0.09, pinch: 0.13, bulge: 0.0 },
    { z: -10.2, rx: 4.8, ry: 4.8, cy: 14.9, belly: 0.06, pinch: 0.11, bulge: 0.0 },
    { z: -11.7, rx: 4.3, ry: 4.5, cy: 14.7, belly: 0.04, pinch: 0.10, bulge: 0.0 },
  ];

  /** Interpolated torso profile at any z (descending rings). */
  function torsoProfile(z) {
    const st = TORSO_RINGS;
    if (z >= st[0].z) return st[0];
    if (z <= st[st.length - 1].z) return st[st.length - 1];
    for (let i = 0; i < st.length - 1; i++) {
      if (z <= st[i].z && z >= st[i + 1].z) {
        const t = (st[i].z - z) / (st[i].z - st[i + 1].z);
        const L = (k) => (st[i][k] || 0) + ((st[i + 1][k] || 0) - (st[i][k] || 0)) * t;
        return { z, rx: L('rx'), ry: L('ry'), cy: L('cy'), belly: L('belly'), pinch: L('pinch'), bulge: L('bulge') };
      }
    }
    return st[st.length - 1];
  }
  const torsoBottomY = (z) => {
    const p = torsoProfile(z);
    return p.cy - p.ry * (1 + p.belly);
  };
  const torsoTopY = (z) => {
    const p = torsoProfile(z);
    return p.cy + p.ry * (1 - p.pinch * 0.5);
  };

  const torsoMesh = mesh(
    sculptedLoft(TORSO_RINGS, 36, 7),
    scaleMatPrimary,
    'torso',
  );
  torsoGroup.add(torsoMesh);

  // Muscular chest keel — sculpted loft, not a box.
  torsoGroup.add(mesh(sculptedLoft([
    { z: 10.8, rx: 0.30, ry: 0.7, cy: 11.9, belly: 0 },
    { z: 9.0, rx: 0.55, ry: 1.2, cy: 11.4, belly: 0 },
    { z: 7.0, rx: 0.60, ry: 1.3, cy: 11.2, belly: 0 },
    { z: 5.6, rx: 0.35, ry: 0.8, cy: 11.4, belly: 0 },
  ], 10, 4), scaleMatSecondary, 'chestKeel'));

  /* -- 28 overlapping, weathered curved chevron ventral scutes -- */
  function scuteHalfGeo(w) {
    // One curved half-plate; two mirrored halves form the chevron.
    return sculptedLoft([
      { z: 0.0, rx: w * 0.50, ry: 0.30, cy: 0.0, belly: 0, pinch: 0, bulge: 0 },
      { z: -0.75, rx: w * 0.85, ry: 0.40, cy: -0.07, belly: 0.05, pinch: 0, bulge: 0, fold: -0.05 },
      { z: -1.5, rx: w * 1.05, ry: 0.32, cy: -0.16, belly: 0.05, pinch: 0, bulge: 0 },
    ], 7, 3);
  }
  for (let i = 0; i < 28; i++) {
    const z = 10.2 - i * 0.76;
    const p = torsoProfile(z);
    const w = Math.max(0.8, p.rx * 0.52);
    const y = torsoBottomY(z) + 0.30;
    for (const side of [-1, 1]) {
      const half = mesh(scuteHalfGeo(w), scaleMatSecondary, `bellyScute_${i}_${side > 0 ? 'R' : 'L'}`,
        [side * w * 0.42, y, z], [0.16, side * 0.30, 0], null);
      torsoGroup.add(half);
    }
  }

  /* -- 40+ weathered, blunted, chipped osteoderm dorsal plates -- */
  const osteoGeo = (() => {
    const g = new THREE.CylinderGeometry(0.16, 0.62, 1.0, 5, 3, false);
    const posAttr = g.attributes.position;
    const jr = makeRng(0xc1a7);
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i);
      // Battle-worn chipping: jitter the facets, blunt + notch the tip.
      x += (jr() - 0.5) * 0.10;
      z += (jr() - 0.5) * 0.10;
      if (y > 0.32) {
        y = 0.32 + (y - 0.32) * 0.45;          // blunted crown
        if (jr() > 0.62) y -= 0.10 + jr() * 0.12; // chipped notch
      }
      posAttr.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    g.translate(0, 0.5, 0);
    return G(g);
  })();

  const dorsalRidge = new THREE.InstancedMesh(osteoGeo, plateMat, 32);
  dorsalRidge.name = 'dorsalRidge';
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 32; i++) {
    const z = 10.4 - i * 0.68;
    const h = Math.max(0.7, 2.3 - (i / 31) * 1.6);
    dummy.position.set((rng() - 0.5) * 0.3, torsoTopY(z) - 0.3, z);
    dummy.rotation.set(-0.24 + (rng() - 0.5) * 0.1, (rng() - 0.5) * 0.5, (i % 2 === 0 ? 1 : -1) * 0.07);
    dummy.scale.set(0.9 + rng() * 0.35, h, 0.9 + rng() * 0.35);
    // V4: leave a clean gap in the spine ridge where the war saddle sits.
    if (opts.withSaddle && z > -3.2 && z < 3.8) dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    dorsalRidge.setMatrixAt(i, dummy.matrix);
  }
  dorsalRidge.instanceMatrix.needsUpdate = true;
  torsoGroup.add(dorsalRidge);

  // Pale old battle scars on the flanks (thin sculpted plates).
  const scarPlateGeo = sculptedLoft([
    { z: 0.0, rx: 0.5, ry: 0.16, cy: 0 },
    { z: -1.1, rx: 0.8, ry: 0.2, cy: -0.05, fold: -0.06 },
    { z: -2.2, rx: 0.45, ry: 0.14, cy: -0.08 },
  ], 8, 3);
  torsoGroup.add(mesh(scarPlateGeo, scarMat, 'torsoScar_R', [7.5, 17.2, 2.2], [0.1, -0.35, -0.5], [1.5, 1.4, 1.5]));
  torsoGroup.add(mesh(scarPlateGeo, scarMat, 'torsoScar_L', [-7.4, 15.9, -3.6], [-0.1, 0.4, 0.5], [1.2, 1.1, 1.2]));

  // Secondary osteoderm rows along both flanks (battle-worn, chipped).
  const flankRidge = new THREE.InstancedMesh(osteoGeo, plateMat, 36);
  flankRidge.name = 'flankRidge';
  for (let i = 0; i < 36; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const t = Math.floor(i / 2) / 17;
    const z = 9.5 - t * 19;
    const p = torsoProfile(z);
    dummy.position.set(side * p.rx * 0.9, p.cy + p.ry * 0.18, z);
    dummy.rotation.set(0, side * 0.3, side * -0.95);
    const s = 0.55 + rng() * 0.25;
    dummy.scale.set(s, 0.8 + rng() * 0.4, s);
    dummy.updateMatrix();
    flankRidge.setMatrixAt(i, dummy.matrix);
  }
  flankRidge.instanceMatrix.needsUpdate = true;
  torsoGroup.add(flankRidge);

  // Broad armored ribcage plates blending into the flanks.
  const ribPlateGeo = sculptedLoft([
    { z: 0.0, rx: 0.9, ry: 0.5, cy: 0 },
    { z: -1.2, rx: 1.15, ry: 0.62, cy: -0.1, fold: -0.05 },
    { z: -2.4, rx: 0.8, ry: 0.45, cy: -0.15 },
  ], 8, 3);
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const z = 9.0 - Math.floor(i / 2) * 3.6;
    const p = torsoProfile(z);
    torsoGroup.add(mesh(ribPlateGeo, scaleMatSecondary, `ribPlate_${i}`,
      [side * p.rx * 0.82, p.cy + p.ry * 0.34, z],
      [0, side * 0.4, side * -0.55], [1.1, 1.0, 1.2]));
  }

  // V3: 4 overlapping heavy weathered armored shoulder pauldrons per side.
  const pauldronGeo = sculptedLoft([
    { z: 0.0, rx: 1.6, ry: 1.1, cy: 0 },
    { z: -1.0, rx: 2.3, ry: 1.5, cy: -0.2, fold: -0.04 },
    { z: -2.2, rx: 2.6, ry: 1.7, cy: -0.5, fold: -0.03 },
    { z: -3.4, rx: 2.2, ry: 1.4, cy: -0.8 },
  ], 10, 4);
  for (const side of [-1, 1]) {
    [8.6, 6.4, 4.2, 2.0].forEach((z, pi) => {
      const p = torsoProfile(z);
      torsoGroup.add(mesh(pauldronGeo, scaleMatSecondary, `pauldron_${pi}_${side > 0 ? 'R' : 'L'}`,
        [side * p.rx * 0.72, p.cy + p.ry * 0.62, z],
        [0.15, side * 0.35, side * -0.55], null));
    });
  }

  // V3: sculpted pectoral muscle bands bridging sternum keel -> humerus.
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(tubeAlongCurve(
      [[side * 1.0, 12.6, 10.2], [side * 3.2, 15.5, 9.0], [side * 5.6, 18.6, 6.4]],
      (t) => 0.95 * (1 - t * 0.42) + 0.18,
      10, 9, true, true,
    ), scaleMatPrimary);
    pec.name = `pecBand_${side > 0 ? 'R' : 'L'}`;
    torsoGroup.add(pec);
  }

  // V3: subtle ribcage muscle relief along the heavy flanks.
  for (const side of [-1, 1]) {
    for (let ri = 0; ri < 4; ri++) {
      const z0 = 8.5 - ri * 4.0;
      const z1 = z0 - 3.6;
      const pa = torsoProfile(z0);
      const pb = torsoProfile((z0 + z1) / 2);
      const pc = torsoProfile(z1);
      const rel = new THREE.Mesh(tubeAlongCurve(
        [[side * pa.rx * 0.90, pa.cy + 0.7, z0],
          [side * pb.rx * 0.94, pb.cy + 0.2, (z0 + z1) / 2],
          [side * pc.rx * 0.88, pc.cy - 0.5, z1]],
        (t) => 0.46 * (1 - t * 0.25) + 0.1,
        9, 7, true, true,
      ), scaleMatPrimary);
      rel.name = `ribRelief_${ri}_${side > 0 ? 'R' : 'L'}`;
      torsoGroup.add(rel);
    }
  }

  // V3: deep battle-scar indentations across the torso.
  torsoGroup.add(mesh(scarPlateGeo, scarMat, 'torsoScarDeep_0', [7.0, 18.3, 6.0], [0.2, -0.4, -0.7], [1.8, 1.6, 1.8]));
  torsoGroup.add(mesh(scarPlateGeo, scarMat, 'torsoScarDeep_1', [-7.2, 17.9, 0.5], [-0.1, 0.45, 0.65], [1.6, 1.4, 1.6]));
  torsoGroup.add(mesh(scarPlateGeo, scarMat, 'torsoScarDeep_2', [0.5, 12.0, -6.5], [1.2, 0.2, 0.3], [1.5, 1.3, 1.4]));

  /* ------------------------------------------------------------------ *
   * V4 — AEMOND'S WEATHERED WAR SADDLE (options.withSaddle !== false)
   * Tucked right behind her massive shoulder pauldrons: dark leather
   * side panels, iron pommel/cantle arches, flank girth straps and a
   * rope netting draped over the bare spine gap.
   * ------------------------------------------------------------------ */
  if (opts.withSaddle) {
    const saddle = new THREE.Group();
    saddle.name = 'warSaddle';

    // Weathered leather side panels flanking the spine.
    const panelGeo = sculptedLoft([
      { z: -2.6, rx: 0.55, ry: 0.95, cy: 0 },
      { z: 0.1, rx: 0.80, ry: 1.35, cy: 0.12, fold: -0.05 },
      { z: 2.9, rx: 0.50, ry: 0.90, cy: 0 },
    ], 8, 3);
    for (const side of [-1, 1]) {
      saddle.add(mesh(panelGeo, saddleLeatherMat, `saddlePanel_${side > 0 ? 'R' : 'L'}`,
        [side * 3.15, 22.0, 0.1], [0, 0, side * -0.12], null));
    }

    // Iron pommel (front) + cantle (rear) arches over the bare spine.
    const arches = [[3.0, 1.50, 'saddlePommel'], [-2.7, 1.25, 'saddleCantle']];
    for (const [zz, hh, nm] of arches) {
      const arch = new THREE.Mesh(tubeAlongCurve(
        [[-3.0, 21.6, zz], [-1.6, 21.6 + hh, zz], [0, 21.8 + hh, zz],
          [1.6, 21.6 + hh, zz], [3.0, 21.6, zz]],
        () => 0.15, 10, 7, true, true,
      ), saddleIronMat);
      arch.name = nm;
      saddle.add(arch);
    }

    // Leather girth straps hugging the heavy flanks.
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(tubeAlongCurve(
        [[side * 3.2, 21.3, 0.1], [side * 7.0, 19.0, 0.1],
          [side * 8.15, 16.4, 0.1], [side * 7.7, 13.8, 0.1]],
        (t) => 0.14 * (1 - t * 0.3) + 0.05,
        9, 6, true, true,
      ), saddleLeatherMat);
      strap.name = `saddleStrap_${side > 0 ? 'R' : 'L'}`;
      saddle.add(strap);
    }

    // Rope netting draped over the back (3 longitudinal + 4 transverse).
    for (let r = 0; r < 3; r++) {
      const x = -2 + r * 2;
      const rope = new THREE.Mesh(tubeAlongCurve(
        [[x, 22.3, -3.0], [x * 0.9, 23.0, 0.1], [x, 22.3, 3.2]],
        () => 0.07, 8, 5, true, true,
      ), ropeMat);
      rope.name = `netRopeL${r}`;
      saddle.add(rope);
    }
    for (let r = 0; r < 4; r++) {
      const zz = -2.3 + r * 1.65;
      const rope = new THREE.Mesh(tubeAlongCurve(
        [[-3.3, 22.0, zz], [0, 22.85, zz], [3.3, 22.0, zz]],
        () => 0.07, 8, 5, true, true,
      ), ropeMat);
      rope.name = `netRopeT${r}`;
      saddle.add(rope);
    }

    torsoGroup.add(saddle);
  }

  // V4: irregular beveled battle-chipped 3D weathered osteoderm crust plate.
  const osteoPlateGeo = (() => {
    const g = sculptedLoft([
      { z: 0.0, rx: 0.62, ry: 0.26, cy: 0 },
      { z: -0.3, rx: 0.78, ry: 0.32, cy: -0.04, fold: -0.08 },
      { z: -0.62, rx: 0.46, ry: 0.20, cy: -0.06 },
    ], 5, 2);
    g.rotateX(-Math.PI / 2); // dome along +Y (outward normal)
    const pa = g.attributes.position;
    const jr = makeRng(0xbeef11);
    for (let i = 0; i < pa.count; i++) {
      let x = pa.getX(i);
      let y = pa.getY(i);
      let z = pa.getZ(i);
      x += (jr() - 0.5) * 0.10;
      z += (jr() - 0.5) * 0.10;
      if (y > 0.16 && jr() > 0.68) y -= 0.06 + jr() * 0.08; // chipped bevel
      pa.setXYZ(i, x, y, z);
    }
    pa.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();

  const crustDummy = new THREE.Object3D();
  const crustUp = new THREE.Vector3(0, 1, 0);
  const crustN = new THREE.Vector3();
  const crustSpin = new THREE.Quaternion();
  function placeCrust(im, i, px, py, pz, nx, ny, nz, scale) {
    crustDummy.position.set(px, py, pz);
    crustN.set(nx, ny, nz).normalize();
    crustDummy.quaternion.setFromUnitVectors(crustUp, crustN);
    crustSpin.setFromAxisAngle(crustUp, rng() * TAU);
    crustDummy.quaternion.multiply(crustSpin);
    const s = scale;
    crustDummy.scale.set(s * (0.8 + rng() * 0.5), s, s * (0.8 + rng() * 0.5));
    crustDummy.updateMatrix();
    im.setMatrixAt(i, crustDummy.matrix);
  }

  // V4: 460 crust instances conforming the shoulders / heavy flanks.
  const torsoCrusts = new THREE.InstancedMesh(osteoPlateGeo, plateMat, 460);
  torsoCrusts.name = 'torsoCrusts';
  for (let i = 0; i < 460; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const z = 10.4 - (i % 115) * 0.19;
    const ang = 0.25 + rng() * 1.15; // upper-side band (flank / shoulder)
    const p = torsoProfile(z);
    placeCrust(torsoCrusts, i,
      side * Math.cos(ang) * p.rx * 0.99, p.cy + Math.sin(ang) * p.ry * 0.99, z,
      side * Math.cos(ang), Math.sin(ang), 0,
      0.28 + rng() * 0.42);
  }
  torsoCrusts.instanceMatrix.needsUpdate = true;
  torsoGroup.add(torsoCrusts);

  /* ------------------------------------------------------------------ *
   * Debug scale box [150 x 25 x 90], bottom at y = 0
   * ------------------------------------------------------------------ */

  if (opts.debugBounds) {
    const bbox = new THREE.Box3(
      new THREE.Vector3(-SPEC.WINGSPAN_M / 2, 0, -SPEC.LENGTH_M / 2),
      new THREE.Vector3(SPEC.WINGSPAN_M / 2, SPEC.HEIGHT_M, SPEC.LENGTH_M / 2),
    );
    const helper = new THREE.Box3Helper(bbox, 0x8affc0);
    helper.name = 'debugBounds';
    helper.material.transparent = true;
    helper.material.opacity = 0.35;
    helper.material.depthWrite = false;
    helper.userData.noShadow = true;
    group.add(helper);
  }

  /* ------------------------------------------------------------------ *
   * V2 AREA 4 — Muscular ancient legs
   * sculpted haunches, calf + Achilles tendon ridge, gnarled armored
   * knee/shin plates, 3-joint toes, heavy curved sickle talons on y = 0.
   * ------------------------------------------------------------------ */

  function kneePlateGeo() {
    return sculptedLoft([
      { z: 0.0, rx: 0.85, ry: 0.55, cy: 0 },
      { z: -0.5, rx: 1.05, ry: 0.7, cy: -0.08, fold: -0.06 },
      { z: -1.0, rx: 0.7, ry: 0.5, cy: -0.14 },
    ], 8, 3);
  }

  // V4: sculpted foot-pad cushion (shared, leathery, weathered).
  const footPadGeo = sculptedLoft([
    { z: 0.4, rx: 0.85, ry: 0.42, cy: 0 },
    { z: -0.4, rx: 1.0, ry: 0.5, cy: -0.04, fold: -0.05 },
    { z: -1.2, rx: 0.6, ry: 0.32, cy: -0.08 },
  ], 8, 3);

  // V4: 3D keratin claw-sheath collar — flared sleeve at a claw base.
  const SHEATH_Y = new THREE.Vector3(0, 1, 0);
  function addSheathCollar(parent, base, dir, rFar, rBase, h, name) {
    const geo = G(new THREE.CylinderGeometry(rFar, rBase, h, 7, 1, true));
    geo.translate(0, h * 0.5, 0); // sleeve grows from the base along +Y
    const m = new THREE.Mesh(geo, keratinMat);
    m.name = name;
    m.position.set(base[0], base[1], base[2]);
    m.quaternion.setFromUnitVectors(SHEATH_Y,
      new THREE.Vector3(dir[0], dir[1], dir[2]).normalize());
    parent.add(m);
    return m;
  }

  function buildLeg(side, pivot) {
    const tag = side > 0 ? 'R' : 'L';

    // Massive sculpted haunch / thigh with a muscle bulge.
    const kneePos = [side * 0.5, -5.0, 2.8];
    pivot.add(limbBetween([0, 0.4, 0.1], kneePos, 2.55, 1.7, 0.34, 0.55, scaleMatPrimary, 12, 12));
    pivot.children[pivot.children.length - 1].name = `thigh_${tag}`;

    // Gnarled armored knee plate on the front of the reverse knee.
    pivot.add(mesh(kneePlateGeo(), scaleMatSecondary, `kneePlate_${tag}`,
      [side * 0.75, -4.5, 3.4], [0.9, 0, side * -0.15], null));

    const kneePivot = new THREE.Group();
    kneePivot.name = `kneePivot_${tag}`;
    kneePivot.position.set(kneePos[0], kneePos[1], kneePos[2]);
    pivot.add(kneePivot);

    // Calf: sculpted shin with bulge + Achilles tendon ridge behind.
    const anklePos = [-side * 0.3, -4.6, -4.4];
    const shin = limbBetween([0, 0, 0], anklePos, 1.42, 0.9, 0.42, 0.42, scaleMatPrimary, 12, 12);
    shin.name = `shin_${tag}`;
    kneePivot.add(shin);
    const achilles = limbBetween(
      [0, -0.4, -1.1], [anklePos[0], anklePos[1] + 0.2, anklePos[2] - 0.55],
      0.3, 0.12, null, 0, scaleMatPrimary, 8, 7,
    );
    achilles.name = `achilles_${tag}`;
    kneePivot.add(achilles);

    // Gnarled armored shin plates.
    kneePivot.add(mesh(kneePlateGeo(), scaleMatSecondary, `shinPlateA_${tag}`,
      [side * 0.5, -1.6, 0.9], [1.35, 0, side * -0.1], [0.8, 0.8, 0.9]));
    kneePivot.add(mesh(kneePlateGeo(), scaleMatSecondary, `shinPlateB_${tag}`,
      [side * 0.4, -3.1, 0.1], [1.5, 0, side * -0.12], [0.62, 0.62, 0.7]));

    const anklePivot = new THREE.Group();
    anklePivot.name = `anklePivot_${tag}`;
    anklePivot.position.set(anklePos[0], anklePos[1], anklePos[2]);
    kneePivot.add(anklePivot);

    // Metatarsus: ankle -> foot base (world: side*5.1, 1.1, -7.4).
    const footPos = [0, -2.7, 2.2];
    const meta = limbBetween([0, 0, 0], footPos, 0.86, 0.66, null, 0, scaleMatPrimary, 8, 10);
    meta.name = `metatarsal_${tag}`;
    anklePivot.add(meta);

    // Three forward 3-joint toes with heavy curved sickle talons.
    const knuckles = [
      [side * 1.6, -3.35, 4.4],
      [0, -3.35, 4.75],
      [-side * 1.6, -3.35, 4.4],
    ];
    knuckles.forEach((k, ti) => {
      const j1 = [
        footPos[0] + (k[0] - footPos[0]) * 0.55,
        footPos[1] + (k[1] - footPos[1]) * 0.55 - 0.12,
        footPos[2] + (k[2] - footPos[2]) * 0.55,
      ];
      const j2 = [
        footPos[0] + (k[0] - footPos[0]) * 0.85,
        footPos[1] + (k[1] - footPos[1]) * 0.85 - 0.18,
        footPos[2] + (k[2] - footPos[2]) * 0.85,
      ];
      const seg1 = limbBetween(footPos, j1, 0.5, 0.42, null, 0, scaleMatPrimary, 7, 8);
      seg1.name = `toe${ti}a_${tag}`;
      anklePivot.add(seg1);
      const seg2 = limbBetween(j1, j2, 0.42, 0.3, null, 0, scaleMatPrimary, 7, 8);
      seg2.name = `toe${ti}b_${tag}`;
      anklePivot.add(seg2);
      // Curved sickle talon (tubeAlongCurve, strong downward hook).
      const tip = [k[0] + side * 0.14 * (ti === 0 ? 1 : ti === 2 ? -1 : 0), k[1] - 0.46, k[2] + 1.26];
      const claw = new THREE.Mesh(tubeAlongCurve(
        [j2,
          [j2[0] + (tip[0] - j2[0]) * 0.5, j2[1] - 0.22, j2[2] + (tip[2] - j2[2]) * 0.5],
          [tip[0], tip[1] + 0.1, tip[2] - 0.12],
          tip],
        (t) => 0.26 * (1 - t) + 0.035,
        9, 7, true, true,
      ), plateMat);
      claw.name = `talon_${tag}_${ti}`;
      anklePivot.add(claw);
      // V4: keratin claw-sheath collar around each sickle talon base.
      addSheathCollar(anklePivot, j2,
        [tip[0] - j2[0], tip[1] - j2[1], tip[2] - j2[2]],
        0.17, 0.34, 0.42, `talonSheath_${tag}_${ti}`);
    });

    // V4: sculpted leathery foot-pad cushions between the toes.
    for (let ti = 0; ti < 3; ti++) {
      const k = knuckles[ti];
      anklePivot.add(mesh(footPadGeo, scaleMatSecondary, `footPad_${tag}_${ti}`,
        [k[0] * 0.72, k[1] + 0.34, k[2] - 1.15], [-0.25, 0, 0], [0.5, 0.32, 0.7]));
    }

    // Rear dewclaw (3-joint, slightly raised theropod hallux).
    const dewK = [0, -3.0, -0.35];
    const dew1 = limbBetween(footPos, dewK, 0.4, 0.28, null, 0, scaleMatPrimary, 6, 7);
    dew1.name = `dewToe_${tag}`;
    anklePivot.add(dew1);
    const dewClaw = new THREE.Mesh(tubeAlongCurve(
      [dewK, [dewK[0], dewK[1] - 0.3, dewK[2] - 0.28], [dewK[0], dewK[1] - 0.5, dewK[2] - 0.45]],
      (t) => 0.2 * (1 - t) + 0.03,
      7, 6, true, true,
    ), plateMat);
    dewClaw.name = `dewClaw_${tag}`;
    anklePivot.add(dewClaw);
    // V4: keratin sheath collar on the rear dewclaw too.
    addSheathCollar(anklePivot, dewK, [0, -1, -0.55], 0.13, 0.26, 0.34,
      `dewClawSheath_${tag}`);

    return { kneePivot, anklePivot };
  }

  const leftLeg = buildLeg(-1, leftLegPivot);
  const rightLeg = buildLeg(1, rightLegPivot);

  // Snap both legs so the sickle talon bottoms rest EXACTLY on y = 0.
  group.updateMatrixWorld(true);
  const footBox = new THREE.Box3();
  for (const pivot of [leftLegPivot, rightLegPivot]) {
    footBox.setFromObject(pivot);
    if (Number.isFinite(footBox.min.y)) pivot.position.y -= footBox.min.y;
  }
  group.updateMatrixWorld(true);

  /* ------------------------------------------------------------------ *
   * V2 AREA 1 — Sculpted flared-collar tail & neck segments
   * overlapping backward (z: -0.35) with organic horizontal skin folds
   * built into the loft radii (NO TorusGeometry rings).
   * ------------------------------------------------------------------ */

  function segmentLoft(len, r0, r1, collars) {
    // rings: flared collar overlapping the previous segment (+0.35),
    // then creased rings down to the tip radius.
    const rm = (r0 + r1) * 0.5;
    return sculptedLoft([
      { z: 0.35, rx: r0 * collars, ry: r0 * collars, cy: 0, fold: 0.04 },
      { z: 0.0, rx: r0, ry: r0, cy: 0, fold: -0.02 },
      { z: -len * 0.35, rx: rm * 1.02, ry: rm * 1.02, cy: 0, fold: -0.05 },
      { z: -len * 0.7, rx: rm * 0.94, ry: rm * 0.94, cy: 0, fold: -0.04 },
      { z: -len, rx: r1, ry: r1, cy: 0, fold: -0.02 },
    ], 16, 5);
  }

  function neckSegmentLoft(len, r0, r1, ph) {
    // V4: seamless neck — 1.015x collar, ZERO contrasting fold borders at the
    // segment joints; organic Komodo/iguana longitudinal sagging folds
    // (longFold) drift slowly along the neck instead of dark seam rings.
    const rm = (r0 + r1) * 0.5;
    return sculptedLoft([
      { z: -0.35, rx: r0 * 1.015, ry: r0 * 1.015, cy: 0, fold: 0, longFold: 0.050, longPhase: ph },
      { z: 0.0, rx: r0, ry: r0, cy: 0, fold: 0, longFold: 0.050, longPhase: ph },
      { z: len * 0.35, rx: rm * 1.005, ry: rm * 1.005, cy: 0, fold: 0, longFold: 0.045, longPhase: ph },
      { z: len * 0.7, rx: rm * 0.99, ry: rm * 0.99, cy: 0, fold: 0, longFold: 0.040, longPhase: ph },
      { z: len, rx: r1, ry: r1, cy: 0, fold: 0, longFold: 0.035, longPhase: ph },
    ], 16, 5);
  }

  const scutePlateGeo = sculptedLoft([
    { z: 0.0, rx: 0.8, ry: 0.3, cy: 0 },
    { z: -0.9, rx: 1.0, ry: 0.36, cy: -0.06, fold: -0.06 },
    { z: -1.8, rx: 0.7, ry: 0.26, cy: -0.1 },
  ], 8, 3);

  /* -- Tail: 10 chained sculpted segments (~38.7 m) -- */

  const TAIL_SEG_COUNT = 10;
  const TAIL_SEG_LEN = SPEC.TAIL_M / TAIL_SEG_COUNT; // 3.87 m
  const tailSegments = [];
  const tailBaseRotX = [];
  const tailRadii = [];
  for (let i = 0; i <= TAIL_SEG_COUNT; i++) {
    const t = i / TAIL_SEG_COUNT;
    tailRadii.push(0.14 + 3.41 * Math.pow(1 - t, 1.3));
  }

  let tailParent = tailRoot;
  for (let i = 0; i < TAIL_SEG_COUNT; i++) {
    const seg = new THREE.Group();
    seg.name = `tailSegment_${i}`;
    if (i > 0) seg.position.z = -TAIL_SEG_LEN;
    tailParent.add(seg);
    tailParent = seg;
    tailSegments.push(seg);

    const r0 = tailRadii[i];
    const r1 = tailRadii[i + 1];
    const droop = 0.03 - i * 0.0022;
    seg.rotation.x = droop;
    tailBaseRotX.push(droop);

    const skin = mesh(segmentLoft(TAIL_SEG_LEN, r0, r1, 1.14), scaleMatPrimary, `tailSkin_${i}`);
    seg.add(skin);

    // Dorsal osteoderm plate per segment (chipped, blunted).
    const spikeH = Math.max(0.35, r0 * 1.3);
    const spike = mesh(osteoGeo, plateMat, `tailSpike_${i}`,
      [0, r0 * 0.7, -TAIL_SEG_LEN * 0.45], [-0.3, 0, 0], [Math.max(0.3, r0 * 0.8), spikeH, Math.max(0.3, r0 * 0.8)]);
    seg.add(spike);

    // Ventral scute plates on the heavy base segments.
    if (i < 5) {
      const sc = mesh(scutePlateGeo, scaleMatSecondary, `tailScute_${i}`,
        [0, -r0 * 0.72, -TAIL_SEG_LEN * 0.5], [0, 0, 0], [r0 * 0.9, r0 * 0.7, TAIL_SEG_LEN * 0.55]);
      seg.add(sc);
    }

    // War scars from a century of conflicts.
    if (i === 2 || i === 5 || i === 8) {
      seg.add(mesh(scarPlateGeo, scarMat, `tailScar_${i}`,
        [r0 * 0.62 * (i % 2 ? -1 : 1), r0 * 0.12, -TAIL_SEG_LEN * 0.5],
        [0, 0, 0.4], [Math.max(0.4, r0 * 0.7), Math.max(0.4, r0 * 0.5), r0 * 0.8]));
    }

    // V4: 12 crust instances conforming each tail segment.
    const tailCrusts = new THREE.InstancedMesh(osteoPlateGeo, plateMat, 12);
    tailCrusts.name = `tailCrusts_${i}`;
    for (let ci = 0; ci < 12; ci++) {
      const side = ci % 2 === 0 ? 1 : -1;
      const t = ci / 12;
      const ang = 0.3 + rng() * 1.4;
      const rr = r0 + (r1 - r0) * t;
      placeCrust(tailCrusts, ci,
        side * Math.cos(ang) * rr * 0.99, Math.sin(ang) * rr * 0.99, -TAIL_SEG_LEN * t,
        side * Math.cos(ang), Math.sin(ang), 0,
        0.18 + rng() * 0.3);
    }
    tailCrusts.instanceMatrix.needsUpdate = true;
    seg.add(tailCrusts);
  }

  // Whip tip (curved tube, not a plain cone).
  const lastSeg = tailSegments[TAIL_SEG_COUNT - 1];
  const tipTube = new THREE.Mesh(tubeAlongCurve(
    [[0, 0, -TAIL_SEG_LEN], [0, 0.1, -TAIL_SEG_LEN - 0.9], [0, 0.28, -TAIL_SEG_LEN - 1.7]],
    (t) => 0.13 * (1 - t) + 0.02,
    8, 6, true, true,
  ), plateMat);
  tipTube.name = 'tailTip';
  lastSeg.add(tipTube);

  /* -- Neck: 6 chained sculpted segments (~19.8 m) -- */

  const NECK_SEG_COUNT = 6;
  const NECK_SEG_LEN = SPEC.NECK_M / NECK_SEG_COUNT; // 3.3 m
  const neckSegments = [];
  const neckBaseRotX = [];
  const neckRadii = [];
  // V3: massive seamless neck — wide 4.4 m base at the chest junction
  // tapering smoothly to 2.6 m at the skull (blends into the chest).
  for (let i = 0; i <= NECK_SEG_COUNT; i++) neckRadii.push(4.4 - i * 0.3);

  let neckParent = neckRoot;
  for (let i = 0; i < NECK_SEG_COUNT; i++) {
    const seg = new THREE.Group();
    seg.name = `neckSegment_${i}`;
    if (i > 0) seg.position.z = NECK_SEG_LEN;
    const curl = i === 0 ? 0 : -0.03;
    seg.rotation.x = curl;
    neckParent.add(seg);
    neckParent = seg;
    neckSegments.push(seg);
    neckBaseRotX.push(curl);

    const r0 = neckRadii[i];
    const r1 = neckRadii[i + 1];
    const rm = (r0 + r1) * 0.5;
    const skin = mesh(neckSegmentLoft(NECK_SEG_LEN, r0, r1, i * 0.25), scaleMatPrimary, `neckSkin_${i}`);
    seg.add(skin);

    // V3: longitudinal lateral muscle cords (sternocleidomastoid-equivalents)
    // running the length of every segment -> continuous muscular neck.
    for (const cs of [-1, 1]) {
      const cord = new THREE.Mesh(tubeAlongCurve(
        [[cs * r0 * 0.70, r0 * 0.28, -0.25],
          [cs * rm * 0.78, rm * 0.32, NECK_SEG_LEN * 0.4],
          [cs * r1 * 0.72, r1 * 0.30, NECK_SEG_LEN * 0.95]],
        (t) => 0.46 * (1 - t * 0.35) + 0.14,
        8, 7, true, true,
      ), scaleMatPrimary);
      cord.name = `neckCord_${i}_${cs > 0 ? 'R' : 'L'}`;
      seg.add(cord);
    }

    // Dorsal armored osteoderm plate (ridge runs skull -> back).
    const plateH = Math.max(0.5, r0 * 0.42);
    seg.add(mesh(osteoGeo, plateMat, `neckPlate_${i}`,
      [0, r0 * 0.86, NECK_SEG_LEN * 0.45], [-0.22, 0, 0],
      [Math.max(0.4, r0 * 0.62), plateH, Math.max(0.4, r0 * 0.62)]));

    // Ventral throat scale plate (sculpted, not a box).
    seg.add(mesh(scutePlateGeo, scaleMatSecondary, `neckThroatScale_${i}`,
      [0, -r0 * 0.8, NECK_SEG_LEN * 0.5], [0, 0, 0],
      [r0 * 0.9, r0 * 0.6, NECK_SEG_LEN * 0.5]));

    // V4: 14 crust instances conforming each neck segment.
    const neckCrusts = new THREE.InstancedMesh(osteoPlateGeo, plateMat, 14);
    neckCrusts.name = `neckCrusts_${i}`;
    for (let ci = 0; ci < 14; ci++) {
      const side = ci % 2 === 0 ? 1 : -1;
      const t = (ci / 14) * 0.9 + 0.05;
      const ang = 0.3 + rng() * 1.2;
      const rr = r0 + (r1 - r0) * t;
      placeCrust(neckCrusts, ci,
        side * Math.cos(ang) * rr * 0.99, Math.sin(ang) * rr * 0.99, NECK_SEG_LEN * t,
        side * Math.cos(ang), Math.sin(ang), 0,
        0.16 + rng() * 0.24);
    }
    neckCrusts.instanceMatrix.needsUpdate = true;
    seg.add(neckCrusts);
  }

  /* ------------------------------------------------------------------ *
   * V2 AREA 2 — Gnarled iguana-theropod skull
   * ONE continuous angular sculptedLoft (cranium + brow + scarred snout
   * seamless), sunken eye sockets, armored eyelids, crooked uneven fangs,
   * curved tubeAlongCurve horns with the snapped left stub.
   * ------------------------------------------------------------------ */

  headGroup.position.z = NECK_SEG_LEN;
  headGroup.rotation.x = 0.36;              // levels the snout: menacing, slightly down
  neckSegments[NECK_SEG_COUNT - 1].add(headGroup);

  const SKULL_RINGS = [
    { z: 0.0, rx: 2.70, ry: 2.30, cy: 0.50, bulge: 0.10, pinch: 0.10 },   // occiput / jaw joint
    { z: 1.0, rx: 3.05, ry: 2.60, cy: 0.55, bulge: 0.16, pinch: 0.12 },   // cranium rear
    { z: 1.9, rx: 3.30, ry: 2.70, cy: 0.55, bulge: 0.38, pinch: 0.16 },   // massive gnarly brow
    { z: 2.6, rx: 3.05, ry: 2.45, cy: 0.50, bulge: -0.22, pinch: 0.14 },  // DEEPLY sunken socket
    { z: 3.3, rx: 2.85, ry: 2.15, cy: 0.45, bulge: -0.12, pinch: 0.12 },  // socket rear
    { z: 4.2, rx: 2.35, ry: 1.30, cy: 0.22, bulge: 0.02, pinch: 0.10 },   // squared broad snout
    { z: 5.3, rx: 2.00, ry: 1.05, cy: 0.14, pinch: 0.08 },
    { z: 6.4, rx: 1.55, ry: 0.82, cy: 0.07, pinch: 0.06 },
    { z: 7.4, rx: 1.10, ry: 0.56, cy: 0.00, pinch: 0.04 },
    { z: 8.2, rx: 0.72, ry: 0.36, cy: -0.05, pinch: 0.02 },               // snout tip (8.2 m)
  ];
  const skullProfile = (z) => {
    const st = SKULL_RINGS;
    if (z >= st[st.length - 1].z) return st[st.length - 1];
    if (z <= st[0].z) return st[0];
    for (let i = 0; i < st.length - 1; i++) {
      if (z >= st[i].z && z <= st[i + 1].z) {
        const t = (z - st[i].z) / (st[i + 1].z - st[i].z);
        const L = (k) => (st[i][k] || 0) + ((st[i + 1][k] || 0) - (st[i][k] || 0)) * t;
        return { rx: L('rx'), ry: L('ry'), cy: L('cy') };
      }
    }
    return st[0];
  };

  // Continuous cranium+brow+snout loft (32 radial segments = angular facets).
  headGroup.add(mesh(sculptedLoft(SKULL_RINGS, 32, 4), scaleMatCranial, 'skull'));

  /* -- Sunken sockets: armored scaly eyelids + slit-pupil eyes -- */

  const eyeGeo = G(new THREE.SphereGeometry(0.28, 14, 10)); // V3: ~45% smaller
  for (const side of [-1, 1]) {
    const tag = side > 0 ? 'R' : 'L';
    // Upper armored eyelid: thick scaly tube arcing over the eye.
    const lidUp = new THREE.Mesh(tubeAlongCurve(
      [[side * 1.62, 1.28, 2.28], [side * 2.10, 1.46, 2.70], [side * 2.26, 1.18, 3.12]],
      (t) => 0.17 - 0.08 * t,
      8, 8, true, true,
    ), scaleMatSecondary);
    lidUp.name = `eyelidUp_${tag}`;
    headGroup.add(lidUp);
    // Lower armored eyelid.
    const lidLo = new THREE.Mesh(tubeAlongCurve(
      [[side * 1.72, 0.52, 2.38], [side * 2.14, 0.42, 2.78], [side * 2.20, 0.58, 3.08]],
      (t) => 0.14 - 0.05 * t,
      7, 7, true, true,
    ), scaleMatSecondary);
    lidLo.name = `eyelidLo_${tag}`;
    headGroup.add(lidLo);

    // Eye: RECESSED deep inside the dark orbital socket; CanvasTexture iris
    // with vertical slit pupil rotated OUTWARD (fierce from side AND front).
    const eye = mesh(eyeGeo, eyeMat, `eye_${tag}`,
      [side * 2.10, 0.92, 2.72], [0, side > 0 ? -Math.PI / 4 : -3 * Math.PI / 4, 0], null, true);
    headGroup.add(eye);
    // V4: wet glossy corneal dome over the sunken eyeball (clearcoat 1.0).
    const cornea = mesh(eyeGeo, corneaMat, `cornea_${tag}`,
      [side * 2.10, 0.92, 2.72], [0, side > 0 ? -Math.PI / 4 : -3 * Math.PI / 4, 0],
      [1.09, 1.09, 1.09], true);
    headGroup.add(cornea);
  }

  /* -- Crooked, weathered fangs of uneven lengths -- */

  const fangDownGeo = G(new THREE.ConeGeometry(1, 1, 6));
  fangDownGeo.rotateX(Math.PI);
  fangDownGeo.translate(0, -0.5, 0);
  const fangUpGeo = G(new THREE.ConeGeometry(1, 1, 6));
  fangUpGeo.translate(0, 0.5, 0);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = 3.0 + i * 0.62;
      const p = skullProfile(z);
      const len = 0.42 + rng() * 0.34;           // uneven lengths
      const r = 0.12 - i * 0.006;
      // V4: weathered crooked fangs — asymmetric radii + extra yaw kink.
      headGroup.add(mesh(fangDownGeo, toothMat, `fangUp_${side}_${i}`,
        [side * p.rx * 0.80, p.cy - p.ry * 0.55, z],
        [(rng() - 0.5) * 0.3, (rng() - 0.5) * 0.5, side * (0.10 + rng() * 0.16)],
        [r * (0.8 + rng() * 0.5), len, r * (0.8 + rng() * 0.5)]));
    }
  }

  /* -- Nostrils + snout ridge osteoderms -- */

  for (const side of [-1, 1]) {
    const nost = new THREE.Mesh(tubeAlongCurve(
      [[side * 0.40, 0.42, 7.35], [side * 0.44, 0.55, 7.75]],
      (t) => 0.13 - 0.04 * t,
      4, 6, true, true,
    ), nostrilMat);
    nost.name = `nostril_${side > 0 ? 'R' : 'L'}`;
    headGroup.add(nost);
  }
  for (let i = 0; i < 6; i++) {
    const z = 3.1 + i * 0.86;
    const p = skullProfile(z);
    headGroup.add(mesh(osteoGeo, plateMat, `snoutOsteoderm_${i}`,
      [0, p.cy + p.ry - 0.05, z], [-0.2, 0, 0],
      [0.44 - i * 0.045, 0.58 - i * 0.06, 0.44 - i * 0.045]));
  }

  // V4: 180 crust instances across gnarled skull, brow hoods, snout.
  const skullCrusts = new THREE.InstancedMesh(osteoPlateGeo, plateMat, 180);
  skullCrusts.name = 'skullCrusts';
  for (let i = 0; i < 180; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const z = 0.4 + (i % 45) * 0.165;
    const ang = i % 3 === 0 ? 1.0 + rng() * 0.6 : 0.35 + rng() * 1.25;
    const p = skullProfile(z);
    placeCrust(skullCrusts, i,
      side * Math.cos(ang) * p.rx * 0.99, p.cy + Math.sin(ang) * p.ry * 0.99, z,
      side * Math.cos(ang), Math.sin(ang), 0,
      0.16 + rng() * 0.26);
  }
  skullCrusts.instanceMatrix.needsUpdate = true;
  headGroup.add(skullCrusts);

  /* -- V3: gnarled osteoderm armor bosses: cheeks, mandible, occiput -- */
  for (const side of [-1, 1]) {
    const tag = side > 0 ? 'R' : 'L';
    headGroup.add(mesh(osteoGeo, plateMat, `cheekBossA_${tag}`,
      [side * 2.80, 0.20, 1.5], [0.2, 0, side * -0.85], [0.55, 0.75, 0.55]));
    headGroup.add(mesh(osteoGeo, plateMat, `cheekBossB_${tag}`,
      [side * 2.60, -0.15, 2.5], [0.3, 0, side * -0.95], [0.42, 0.6, 0.42]));
    headGroup.add(mesh(osteoGeo, plateMat, `occiputBoss_${tag}`,
      [side * 0.9, 2.35, -0.6], [-0.5, 0, side * -0.25], [0.5, 0.7, 0.5]));
    jawPivot.add(mesh(osteoGeo, plateMat, `mandibleBossA_${tag}`,
      [side * 1.30, -0.15, 1.0], [0, 0, side * -1.15], [0.34, 0.5, 0.34]));
    jawPivot.add(mesh(osteoGeo, plateMat, `mandibleBossB_${tag}`,
      [side * 1.12, -0.18, 2.4], [0, 0, side * -1.2], [0.3, 0.45, 0.3]));
    jawPivot.add(mesh(osteoGeo, plateMat, `mandibleBossC_${tag}`,
      [side * 0.84, -0.14, 3.8], [0, 0, side * -1.2], [0.26, 0.4, 0.26]));
  }

  /* -- Articulated lower jaw (jawPivot.rotation.x opens up to 50 deg) -- */

  jawPivot.position.set(0, -1.0, 1.7);
  headGroup.add(jawPivot);

  jawPivot.add(mesh(sculptedLoft([
    { z: 0.0, rx: 1.85, ry: 0.95, cy: -0.15 },
    { z: 1.2, rx: 1.70, ry: 0.85, cy: -0.20, fold: -0.03 },
    { z: 2.6, rx: 1.45, ry: 0.66, cy: -0.20 },
    { z: 4.0, rx: 1.15, ry: 0.50, cy: -0.18, fold: -0.03 },
    { z: 5.4, rx: 0.78, ry: 0.36, cy: -0.10 },
    { z: 6.4, rx: 0.42, ry: 0.22, cy: 0.00 },
  ], 20, 3), scaleMatCranial, 'jaw'));

  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 0.8 + i * 0.92;
      const t = z / 6.4;
      const rx = 1.85 + (0.42 - 1.85) * t;
      const ry = 0.95 + (0.22 - 0.95) * t;
      const cy = -0.15 + (0.00 + 0.15) * t;
      const len = 0.34 + rng() * 0.22;
      // V4: crooked asymmetric lower fangs (yaw kink + uneven radii).
      jawPivot.add(mesh(fangUpGeo, toothMat, `fangLow_${side}_${i}`,
        [side * rx * 0.80, cy + ry * 0.60, z],
        [(rng() - 0.5) * 0.28, (rng() - 0.5) * 0.5, side * -(0.08 + rng() * 0.14)],
        [(0.10 - i * 0.005) * (0.8 + rng() * 0.5), len,
          (0.10 - i * 0.005) * (0.8 + rng() * 0.5)]));
    }
  }

  /* -- V4: moist weathered gum / lip ridges (clearcoat 0.65) seating fangs -- */
  for (const side of [-1, 1]) {
    const tag = side > 0 ? 'R' : 'L';
    const gumUp = new THREE.Mesh(tubeAlongCurve(
      [[side * 1.95, -0.30, 3.0], [side * 1.80, -0.38, 4.4], [side * 1.45, -0.34, 5.8],
        [side * 1.02, -0.28, 7.0], [side * 0.72, -0.22, 7.9]],
      (t) => 0.17 * (1 - t * 0.45) + 0.05,
      9, 8, true, true,
    ), gumMat);
    gumUp.name = `gumRidgeUp_${tag}`;
    headGroup.add(gumUp);
    const gumLo = new THREE.Mesh(tubeAlongCurve(
      [[side * 1.50, -0.02, 0.6], [side * 1.38, -0.08, 2.0], [side * 1.08, -0.10, 3.6],
        [side * 0.72, -0.06, 5.0], [side * 0.44, 0.00, 6.2]],
      (t) => 0.15 * (1 - t * 0.45) + 0.04,
      8, 8, true, true,
    ), gumMat);
    gumLo.name = `gumRidgeLo_${tag}`;
    jawPivot.add(gumLo);
  }

  /* -- V3/V4: dark buccal interior + deep pharyngeal throat tunnel -- */
  const buccalMat = pharynxMat; // V4: moist near-black buccal wall
  headGroup.add(mesh(sculptedLoft([
    { z: 0.2, rx: 1.55, ry: 1.15, cy: -0.75 },
    { z: 1.4, rx: 1.40, ry: 1.05, cy: -0.85, fold: -0.04 },
    { z: 2.6, rx: 1.10, ry: 0.85, cy: -0.95 },
  ], 12, 3), buccalMat, 'buccalMembrane'));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(tubeAlongCurve(
      [[side * 1.55, -0.35, 0.7], [side * 1.75, -0.75, 1.6], [side * 1.60, -1.05, 2.6]],
      (t) => 0.55 * (1 - t * 0.45) + 0.1,
      7, 8, true, true,
    ), buccalMat);
    cheek.name = `cheekMembrane_${side > 0 ? 'R' : 'L'}`;
    headGroup.add(cheek);
  }

  // V4: deep sculpted dark pharyngeal throat tunnel (roars into the neck).
  const pharynxTunnel = new THREE.Mesh(tubeAlongCurve(
    [[0, -0.7, 1.6], [0, -1.35, 0.6], [0, -2.1, -0.8], [0, -2.9, -2.4]],
    (t) => 0.72 * (1 - t * 0.42) + 0.1,
    12, 9, true, true,
  ), pharynxMat);
  pharynxTunnel.name = 'pharynxTunnel';
  pharynxTunnel.userData.noShadow = true;
  headGroup.add(pharynxTunnel);

  /* -- V4: live-deforming 13x11 striated buccal jaw-hinge muscle webs -- */
  const buccalWebs = [];
  const BUC_GU = 12, BUC_GV = 10; // 13 x 11 vertices per web
  const JAW_PIVOT_Y = -1.0, JAW_PIVOT_Z = 1.7; // mirrors jawPivot.position

  function buildBuccalWeb(side) {
    const tag = side > 0 ? 'R' : 'L';
    const pos = [];
    const uvs = [];
    const idx = [];
    const meta = []; // per vertex: [ux,uy,uz, ox,oy,oz, u,v]
    for (let iu = 0; iu <= BUC_GU; iu++) {
      for (let iv = 0; iv <= BUC_GV; iv++) {
        const u = iu / BUC_GU;
        const v = iv / BUC_GV;
        // Upper anchor: hard-palate rim behind the upper fangs (head space).
        const ux = side * 1.02;
        const uy = -0.52 - 0.10 * Math.sin(Math.PI * u);
        const uz = 0.5 + u * 2.2;
        // Lower anchor: mandible inner rim (jaw-pivot-local offset).
        const ox = side * 0.88;
        const oy = -0.72;
        const oz = 0.4 + u * 2.0;
        // Bind position (jaw closed) with a whisper of mid-span sag.
        const lx = ox;
        const ly = JAW_PIVOT_Y + oy;
        const lz = JAW_PIVOT_Z + oz;
        pos.push(
          ux + (lx - ux) * v,
          uy + (ly - uy) * v
            - 0.12 * Math.sin(Math.PI * v) * (0.4 + 0.6 * Math.sin(Math.PI * u)),
          uz + (lz - uz) * v,
        );
        uvs.push(u, v);
        meta.push(ux, uy, uz, ox, oy, oz, u, v);
      }
    }
    for (let iu = 0; iu < BUC_GU; iu++) {
      for (let iv = 0; iv < BUC_GV; iv++) {
        const a = iu * (BUC_GV + 1) + iv;
        const b = a + 1;
        const c = a + BUC_GV + 1;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = G(new THREE.BufferGeometry());
    const posAttr = new THREE.Float32BufferAttribute(pos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, buccalWebMat);
    m.name = `buccalWeb_${tag}`;
    m.userData.noShadow = true;
    headGroup.add(m);
    buccalWebs.push({ mesh: m, attr: posAttr, meta });
  }
  buildBuccalWeb(1);
  buildBuccalWeb(-1);

  // Re-deform both webs for the current jaw angle (hinge rotation about X).
  let lastBuccalA = -1;
  function updateBuccalWebs(a) {
    if (Math.abs(a - lastBuccalA) < 0.0015) return;
    lastBuccalA = a;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (const web of buccalWebs) {
      const arr = web.attr.array;
      const meta = web.meta;
      for (let vi = 0, mi = 0; vi < arr.length; vi += 3, mi += 8) {
        const ux = meta[mi], uy = meta[mi + 1], uz = meta[mi + 2];
        const ox = meta[mi + 3], oy = meta[mi + 4], oz = meta[mi + 5];
        const u = meta[mi + 6], v = meta[mi + 7];
        // Rotate the jaw-side offset about the hinge (X axis).
        const ry = oy * ca - oz * sa;
        const rz = oy * sa + oz * ca;
        arr[vi] = ux + (ox - ux) * v;
        arr[vi + 1] = uy + (JAW_PIVOT_Y + ry - uy) * v
          - 0.12 * Math.sin(Math.PI * v) * (0.4 + 0.6 * Math.sin(Math.PI * u));
        arr[vi + 2] = uz + (JAW_PIVOT_Z + rz - uz) * v;
      }
      web.attr.needsUpdate = true;
      web.mesh.geometry.computeVertexNormals();
    }
  }

  /* -- V4: 5 glistening saliva strands (appear when jaw > 0.25 rad) -- */
  const salivaStrands = [];
  const SALIVA_UP = new THREE.Vector3(0, 1, 0);
  const salivaDir = new THREE.Vector3();
  {
    const strandGeo = G(new THREE.CylinderGeometry(0.016, 0.03, 1, 5, 1, true));
    strandGeo.translate(0, 0.5, 0); // base at origin, extends +Y
    const anchors = [
      { s: 1, z: 1.6 }, { s: -1, z: 2.4 }, { s: 1, z: 3.2 },
      { s: -1, z: 4.1 }, { s: 1, z: 5.0 },
    ];
    for (let k = 0; k < anchors.length; k++) {
      const a = anchors[k];
      const p = skullProfile(a.z);
      const up = new THREE.Vector3(a.s * p.rx * 0.5, -0.6, a.z);
      const lo = new THREE.Vector3(a.s * 0.8, 0.3, a.z - JAW_PIVOT_Z);
      const m = new THREE.Mesh(strandGeo, salivaMat);
      m.name = `salivaStrand_${k}`;
      m.userData.noShadow = true;
      m.visible = false;
      headGroup.add(m);
      salivaStrands.push({ mesh: m, up, lo });
    }
  }

  function updateSaliva(a) {
    const o = Math.max(0, Math.min(1, (a - 0.25) / 0.35));
    salivaMat.opacity = o * 0.5;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (const st of salivaStrands) {
      if (o <= 0.02) { st.mesh.visible = false; continue; }
      st.mesh.visible = true;
      const ry = st.lo.y * ca - st.lo.z * sa;
      const rz = st.lo.y * sa + st.lo.z * ca;
      salivaDir.set(st.lo.x, JAW_PIVOT_Y + ry, JAW_PIVOT_Z + rz).sub(st.up);
      const len = Math.max(0.05, salivaDir.length());
      st.mesh.position.copy(st.up);
      st.mesh.quaternion.setFromUnitVectors(SALIVA_UP, salivaDir.normalize());
      st.mesh.scale.set(1, len, 1);
    }
  }

  // Tongue: sculpted flattened loft (no sphere).
  jawPivot.add(mesh(sculptedLoft([
    { z: 1.4, rx: 0.55, ry: 0.16, cy: 0.05 },
    { z: 3.0, rx: 0.80, ry: 0.20, cy: 0.02, fold: -0.04 },
    { z: 4.6, rx: 0.45, ry: 0.14, cy: 0.04 },
  ], 8, 3), tongueMat, 'tongue'));

  /* -- Curved sculpted horns (tubeAlongCurve) + snapped left stub -- */

  const hornR = new THREE.Mesh(tubeAlongCurve(
    [[1.15, 1.75, 0.35], [1.52, 2.60, 0.02], [1.74, 3.30, -0.34], [1.80, 3.88, -0.72]],
    (t) => 0.46 * (1 - t * 0.72) + 0.10,
    10, 8, true, true,
  ), plateMat);
  hornR.name = 'horn_R';
  headGroup.add(hornR);

  const hornL = new THREE.Mesh(tubeAlongCurve(
    [[-1.15, 1.75, 0.35], [-1.50, 2.45, 0.06], [-1.60, 2.82, -0.10]],
    (t) => 0.44 * (1 - t * 0.35) + 0.16,
    7, 8, true, true,
  ), plateMat);
  hornL.name = 'horn_L_stub'; // asymmetric snapped/broken stub (signature)
  headGroup.add(hornL);

  // Cheek osteoderms.
  for (const side of [-1, 1]) {
    headGroup.add(mesh(osteoGeo, plateMat, `cheekOsteo_${side > 0 ? 'R' : 'L'}`,
      [side * 2.35, -0.15, 1.4], [0.3, 0, side * -0.9], [0.5, 0.7, 0.5]));
  }

  /* -- Throat fire glow: PointLight + emissive core inside the jaws -- */

  const throatLight = new THREE.PointLight(C.flame, 0, 90, 1.6);
  throatLight.name = 'throatLight';
  throatLight.position.set(0, -0.5, 0.6); // deep inside the throat
  throatLight.userData.noShadow = true;
  headGroup.add(throatLight);

  // V3: deeply recessed throat core (z = 0.35) — never a floating ball.
  const throatCore = mesh(
    G(new THREE.SphereGeometry(0.75, 10, 8)),
    throatCoreMat,
    'throatCore',
    [0, -0.55, 0.35], null, [0.55, 0.5, 0.8], true,
  );
  headGroup.add(throatCore);

  /* ------------------------------------------------------------------ *
   * V2 AREA 2 — CONTINUOUS sagging throat gullet / dewlap drape
   * ONE organically sculpted hanging loft from beneath the lower jaw all
   * the way down the upper neck, with deep vertical pleats + horizontal
   * ancient folds (NO SphereGeometry blobs).
   * ------------------------------------------------------------------ */

  // V4: scaleMatPrimary-based hanging hide with a weathered mossy-olive
  // patina multiplier — softer, thicker, gravity-weighted ancient pouch.
  // NEVER emissive/orange on the outside (throat light stays recessed).
  const dewlapMat = M(new THREE.MeshStandardMaterial({
    color: tex ? 0x93865f : 0x4f4130,
    map: tex ? T(tex.scaleAlbedoPrimary) : null,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.35,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 1.0 : 0.9,
    metalness: 0.02,
  }));

  const dewlapDrape = new THREE.Mesh(tubeAlongCurve(
    [[0, -2.4, 4.3], [0, -3.6, 2.6], [0, -4.5, 0.4], [0, -4.9, -2.2],
      [0, -5.2, -4.6], [0, -5.6, -7.2], [0, -6.2, -9.8]],
    (t, ca, sa) => {
      // V3: softer, thicker, gravity-weighted ancient pouch; subtle organic
      // folds (0.04) instead of harsh pleated spikes. V4: flares onto chest.
      let r = 1.75 * (1 - 0.28 * t);
      r += 1.15 * Math.exp(-Math.pow((t - 0.45) / 0.30, 2));            // gullet bulge
      r += 0.55 * Math.max(0, t - 0.75) * 4 * 0.3;                      // chest flare
      r *= 1 - 0.04 * Math.abs(Math.sin(t * Math.PI * 4));              // horizontal folds
      r *= 1 + 0.06 * Math.cos(5 * Math.atan2(sa, ca)) *
        (0.35 + 0.65 * Math.sin(Math.PI * t));                          // vertical pleats
      return r;
    },
    22, 14, true, true,
  ), dewlapMat);
  dewlapDrape.name = 'dewlapContinuous';
  dewlapDrape.scale.set(1.3, 1, 1); // widen the hanging sheet
  headGroup.add(dewlapDrape);

  /* ------------------------------------------------------------------ *
   * V2 AREA 3 — High-res multi-panel tattered wings (150.0 m span)
   * Sculpted humerus/forearm, curved double wing-claws, 4 curved tapered
   * finger bones (tubeAlongCurve) and 5 FK-deformed membrane panels per
   * wing (18x14 grid each) driven by shoulder+elbow+wrist+finger matrices
   * so the membrane NEVER detaches from the bones.
   * ------------------------------------------------------------------ */

  // Bind-pose skeleton landmarks (wing-local, +X outward; mirrored by side).
  const WING_S = [0.8, 0.9, 0.6];          // shoulder root
  const WING_E = [15.5, 1.3, -2.8];        // elbow
  const WING_W = [37.0, 2.1, -4.8];        // wrist
  const FINGER_MIDS = [
    [7.0, -0.2, -1.0], [11.5, -0.6, -4.4], [14.0, -1.0, -6.9], [16.0, -1.4, -9.4],
  ];
  const FINGER_TIPS = [
    [13.5, -1.0, -2.1], [22.0, -1.7, -8.4], [27.0, -2.4, -13.4], [31.1, -2.9, -17.8],
  ];

  function rayPoints(k, side) {
    // Finger ray k in wing-local bind space (wrist + wrist-relative curve).
    const m = FINGER_MIDS[k];
    const t = FINGER_TIPS[k];
    return [
      [WING_W[0] * side, WING_W[1], WING_W[2]],
      [(WING_W[0] + m[0]) * side, WING_W[1] + m[1], WING_W[2] + m[2]],
      [(WING_W[0] + t[0]) * side, WING_W[1] + t[1], WING_W[2] + t[2]],
    ];
  }

  function buildWing(side, wingPivot) {
    const tag = side > 0 ? 'R' : 'L';
    const S = WING_S;
    const E = [WING_E[0] * side, WING_E[1], WING_E[2]];
    const Wrel = [WING_W[0] * side - E[0], WING_W[1] - E[1], WING_W[2] - E[2]]; // wrist rel elbow
    const W = [WING_W[0] * side, WING_W[1], WING_W[2]];

    // Sculpted muscular shoulder mass blending into the torso flank.
    const shoulderMass = limbBetween([0, 0.4, 0.4], [E[0] * 0.3, E[1] * 0.3, E[2] * 0.3],
      2.6, 1.9, 0.25, 0.5, scaleMatPrimary, 10, 12);
    shoulderMass.name = `wingShoulder_${tag}`;
    wingPivot.add(shoulderMass);

    // Sculpted humerus with a deltoid bulge.
    const humerus = limbBetween([0, 0, 0], E, 1.5, 1.05, 0.22, 0.5, scaleMatPrimary, 12, 12);
    humerus.name = `humerus_${tag}`;
    wingPivot.add(humerus);

    const elbowPivot = new THREE.Group();
    elbowPivot.name = `elbowPivot_${tag}`;
    elbowPivot.position.set(E[0], E[1], E[2]);
    wingPivot.add(elbowPivot);

    // Sculpted forearm with a flexor bulge.
    const forearm = limbBetween([0, 0, 0], Wrel, 1.0, 0.7, 0.3, 0.3, scaleMatPrimary, 12, 10);
    forearm.name = `forearm_${tag}`;
    elbowPivot.add(forearm);

    const wristPivot = new THREE.Group();
    wristPivot.name = `wristPivot_${tag}`;
    wristPivot.position.set(Wrel[0], Wrel[1], Wrel[2]);
    elbowPivot.add(wristPivot);

    // V3: armored wing-elbow spurs.
    for (let sp = 0; sp < 2; sp++) {
      const spur = new THREE.Mesh(tubeAlongCurve(
        [[0, -0.2 - sp * 0.3, -0.6],
          [side * (1.1 + sp * 0.5), 0.5 + sp * 0.4, -2.0 - sp * 0.4],
          [side * (2.1 + sp * 0.7), 1.3 + sp * 0.5, -3.4 - sp * 0.5]],
        (t) => 0.42 * (1 - t * 0.7) + 0.06,
        7, 7, true, true,
      ), plateMat);
      spur.name = `elbowSpur${sp}_${tag}`;
      elbowPivot.add(spur);
    }
    // V3: phalanx knuckle boss at the wrist.
    wristPivot.add(mesh(osteoGeo, plateMat, `wristKnuckle_${tag}`,
      [0, 0, 0], null, [0.5, 0.6, 0.5]));

    // Curved double wing-claws at the wrist (bat-like thumb claws).
    for (let c = 0; c < 2; c++) {
      const o = c * 0.35;
      const claw = new THREE.Mesh(tubeAlongCurve(
        [[(0.3 + o) * side, -0.2, 0.4],
          [(0.9 + o) * side, -0.9, 1.1],
          [(1.2 + o) * side, -1.6, 1.7]],
        (t) => 0.30 * (1 - t) + 0.04,
        8, 7, true, true,
      ), plateMat);
      claw.name = `wingClaw${c}_${tag}`;
      wristPivot.add(claw);
      // V4: keratin sheath collar around each wing-claw base.
      addSheathCollar(wristPivot,
        [(0.3 + o) * side, -0.2, 0.4],
        [(0.9 + o) * side - (0.3 + o) * side, -0.7, 0.7],
        0.16, 0.32, 0.4, `wingClawSheath${c}_${tag}`);
    }

    // 4 curved tapered finger bones (tubeAlongCurve) on finger pivots.
    const fingerPivots = [];
    for (let k = 0; k < 4; k++) {
      const fp = new THREE.Group();
      fp.name = `fingerPivot${k}_${tag}`;
      wristPivot.add(fp);
      fingerPivots.push(fp);
      const pts = rayPoints(k, side).map((p) => [p[0] - W[0], p[1] - W[1], p[2] - W[2]]);
      const r0 = 0.62 - k * 0.02;
      const bone = new THREE.Mesh(tubeAlongCurve(pts, (t) => r0 * (1 - t * 0.74) + 0.05,
        10, 8, true, true), plateMat);
      bone.name = `finger${k}_${tag}`;
      fp.add(bone);
      // V3: phalanx knuckle boss at every wing-finger joint.
      fp.add(mesh(osteoGeo, plateMat, `phalanxBoss${k}_${tag}`,
        [pts[1][0], pts[1][1], pts[1][2]], null, [0.38, 0.5, 0.38]));
    }

    /* -- Membrane: 5 panels, 18x14 cells each, FK-skinned per vertex -- */

    const [GU, GV] = SPEC.MEMBRANE_GRID; // 18 x 14 cells
    const armL = samplePolyline([[S[0] * side, S[1], S[2]], E, W], GU + 1);
    const innerI = samplePolyline([
      [2.0 * side, -2.4, -0.6], [14 * side, -2.2, -2.8], [30 * side, -2.4, -5.5], W,
    ], GU + 1);
    const backB = samplePolyline([
      [1.5 * side, -4.4, -5.5], [12 * side, -5.3, -6.4], [24 * side, -5.7, -8.5],
      [33 * side, -4.8, -7.0], W,
    ], GU + 1);
    const rays = [0, 1, 2, 3].map((k) => samplePolyline(rayPoints(k, side), GU + 1));
    const rearR = samplePolyline([
      [33 * side, -4.8, -7.0], [46 * side, -5.0, -18.1],
      [57 * side, -4.2, -21.9], [68.1 * side, -0.8, -23.8],
    ], GU + 1);

    // Bind inverse translations for the chain frames (bind rotations = identity).
    // Chains: 0 shoulder, 1 elbow, 2 wrist, 3..6 finger pivots 0..3.
    const biWrist = [-(E[0] + Wrel[0]), -(E[1] + Wrel[1]), -(E[2] + Wrel[2])];
    const biChain = [
      [0, 0, 0],
      [-E[0], -E[1], -E[2]],
      biWrist,
      biWrist, biWrist, biWrist, biWrist,
    ];

    const panels = [];

    function makePanel(name, gridFn, chainFn, tatterFn) {
      // gridFn(u, v) -> [x,y,z] bind position; chainFn(u, v) -> [ca, cb, w];
      // tatterFn(u, v, p) -> mutated p (irregular trailing-edge offsets).
      const pos = [];
      const uvs = [];
      const idx = [];
      const meta = []; // per vertex: vA(3) vB(3) w(1)
      for (let iu = 0; iu <= GU; iu++) {
        for (let iv = 0; iv <= GV; iv++) {
          const u = iu / GU;
          const v = iv / GV;
          const p = gridFn(u, v);
          if (tatterFn) tatterFn(u, v, p);
          const ch = chainFn(u, v);
          const bA = biChain[ch[0]];
          const bB = biChain[ch[1]];
          meta.push(
            p[0] + bA[0], p[1] + bA[1], p[2] + bA[2],
            p[0] + bB[0], p[1] + bB[1], p[2] + bB[2],
            ch[2], ch[0], ch[1],
          );
          pos.push(p[0], p[1], p[2]);
          // Polar bind UVs centered on the wrist -> continuous veins/holes.
          const dx = p[0] - W[0];
          const dz = p[2] - W[2];
          uvs.push(0.5 + Math.atan2(dz, dx) / TAU,
            Math.min(1, Math.hypot(dx, p[1] - W[1], dz) / 75));
        }
      }
      for (let iu = 0; iu < GU; iu++) {
        for (let iv = 0; iv < GV; iv++) {
          const a = iu * (GV + 1) + iv;
          const b = a + 1;
          const c = a + (GV + 1);
          const d = c + 1;
          if (side > 0) idx.push(a, c, b, b, c, d);
          else idx.push(a, b, c, b, d, c); // mirrored winding keeps normals out
        }
      }
      const geo = G(new THREE.BufferGeometry());
      const posAttr = new THREE.Float32BufferAttribute(pos, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, membraneMat);
      m.name = name;
      m.userData.noShadow = true;   // alpha-cutout shadows need custom depth
      m.frustumCulled = false;      // vertices deform every frame
      wingPivot.add(m);
      panels.push({ mesh: m, attr: posAttr, meta: new Float32Array(meta) });
    }

    const lerp3 = (a, b, t) => [
      a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
    ];
    const smooth = (x) => x * x * (3 - 2 * x);

    // P0 propatagium: strictly between shoulder->elbow->wrist (arm) and the
    // inner curve; chains blend shoulder -> elbow across the joint.
    makePanel(`membranePropatagium_${tag}`,
      (u, v) => {
        const i = Math.round(u * GU);
        const p = lerp3(armL[i], innerI[i], v);
        p[1] -= 0.5 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u * 0.9);
        return p;
      },
      (u) => {
        if (u < 0.42) return [0, 0, 0];
        if (u < 0.58) return [0, 1, smooth((u - 0.42) / 0.16)];
        return [1, 1, 0];
      },
      (u, v, p) => {
        if (v > 0.9 && u > 0.1 && u < 0.9) {
          const j1 = (rng() - 0.5) * 1.6;
          p[1] -= Math.abs(j1) * 0.5 + 0.15;
          p[2] += j1 * 0.5;
        }
      });

    // P1 flank panel: inner curve -> rear body margin (tattered B edge);
    // chains blend shoulder -> elbow -> wrist along the span.
    makePanel(`membraneFlank_${tag}`,
      (u, v) => {
        const i = Math.round(u * GU);
        const p = lerp3(innerI[i], backB[i], v);
        p[1] -= 0.9 * Math.sin(Math.PI * v) * Math.pow(Math.sin(Math.PI * u), 0.7);
        return p;
      },
      (u) => {
        if (u < 0.30) return [0, 0, 0];
        if (u < 0.55) return [0, 1, smooth((u - 0.30) / 0.25)];
        if (u < 0.80) return [1, 2, smooth((u - 0.55) / 0.25)];
        return [2, 2, 0];
      },
      (u, v, p) => {
        if (v > 0.88 && u > 0.08 && u < 0.95) {
          // Tattered rear margin: inward-biased irregular offsets (signature).
          const j1 = (rng() - 0.5) * 2.2;
          const j2 = rng() * 1.3;
          p[0] -= side * (0.12 + Math.abs(j1) * 0.4);
          p[2] += j1 * 0.7;
          p[1] -= j2 * 0.7 + 0.18;
        }
      });

    // P2..P4 digit panels between consecutive finger rays (and the rear
    // margin for the outermost), with concave scalloped trailing edges.
    const digitPairs = [[rays[0], rays[1]], [rays[1], rays[2]], [rays[2], rearR]];
    for (let k = 0; k < 3; k++) {
      const [ra, rb] = digitPairs[k];
      makePanel(`membraneDigit${k}_${tag}`,
        (u, v) => {
          const i = Math.round(u * GU);
          const p = lerp3(ra[i], rb[i], v);
          // Concave scallop: pull the free trailing edge toward the wrist.
          const pull = 0.22 * Math.sin(Math.PI * v) * Math.pow(u, 3);
          p[0] += (W[0] - p[0]) * pull;
          p[1] += (W[1] - p[1]) * pull;
          p[2] += (W[2] - p[2]) * pull;
          p[1] -= (0.45 + 0.9 * Math.sin(Math.PI * v)) * Math.pow(u, 0.8) * 0.8;
          return p;
        },
        (u, v) => {
          if (u < 0.15) return [2, 2, v];
          return [3 + k, 3 + k + 1, v];
        },
        (u, v, p) => {
          if (u > 0.92) {
            const j1 = (rng() - 0.5) * 2.0;
            p[1] -= Math.abs(j1) * 0.55 + 0.15;
            p[0] -= side * Math.abs(j1) * 0.3;
            p[2] += j1 * 0.5;
          }
        });
    }

    return {
      shoulder: wingPivot, elbow: elbowPivot, wrist: wristPivot,
      fingerPivots, panels, side,
      chainBindInv: biChain,
      jointPos: { E, Wrel },
    };
  }

  const leftWing = buildWing(-1, leftWingPivot);
  const rightWing = buildWing(1, rightWingPivot);
  const wings = [leftWing, rightWing];

  /* ------------------------------------------------------------------ *
   * PHASE 4 — Fire breath: layered animated cones (white-hot core) +
   * pooled ember particles + smooth throat-light ramp, aimed along +Z
   * from inside the mouth (headGroup local).
   * ------------------------------------------------------------------ */

  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.35, 7.8); // mouth exit, between the teeth
  fireGroup.userData.noShadow = true;
  fireGroup.visible = false;
  headGroup.add(fireGroup);

  function flameCone(radius, height, color, baseOpacity) {
    const g = G(new THREE.ConeGeometry(radius, height, 14, 1, true));
    g.rotateX(-Math.PI / 2);        // apex -> -Z (mouth side)
    g.translate(0, 0, height / 2);  // apex anchored at the emitter origin
    const mat = M(new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const m = new THREE.Mesh(g, mat);
    m.userData.noShadow = true;
    m.visible = false;
    m.scale.setScalar(0.001); // parked tiny until fire is active (clean bounds)
    fireGroup.add(m);
    return { mesh: m, baseOpacity };
  }

  // V3: colossal 35-45 m inferno — 5 twisted, turbulent, rotating flame
  // ribbons (outer billowing incandescent orange-gold sheath, radius 5-7 m)
  // + white-hot inner core.
  const fireRibbons = [];
  const RIBBON_COUNT = 5;
  for (let i = 0; i < RIBBON_COUNT; i++) {
    const phase = (i / RIBBON_COUNT) * TAU;
    const len = 35 + i * 2.5; // 35..45 meters forward
    const pts = [];
    const NS = 10;
    for (let s = 0; s <= NS; s++) {
      const t = s / NS;
      const rad = 5.5 * (1 - 0.72 * t);
      pts.push([
        Math.cos(phase + t * TAU * 1.4) * rad,
        Math.sin(phase + t * TAU * 1.4) * rad * 0.62,
        t * len,
      ]);
    }
    const geo = tubeAlongCurve(pts, (t) => {
      const r = 6.2 * (1 - 0.78 * t) + 1.1 * Math.sin(t * 22 + phase * 3);
      return Math.max(0.25, r);
    }, 26, 10, true, true);
    const mat = M(new THREE.MeshBasicMaterial({
      color: i < 4 ? C.flame : 0xffb03d,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.userData.noShadow = true;
    m.visible = false;
    m.scale.setScalar(0.001); // parked tiny until fire is active (clean bounds)
    fireGroup.add(m);
    fireRibbons.push({ mesh: m, mat, phase, spin: 1.1 + i * 0.28 });
  }

  const flameLayers = [
    flameCone(2.0, 16.0, C.flameCore, 0.85),      // white-hot inner core
  ];

  // Lightweight pooled ember particles (THREE.Points) — 240 roaring sparks.
  const EMBER_COUNT = 240;
  const emberGeo = G(new THREE.BufferGeometry());
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberVel = new Float32Array(EMBER_COUNT * 3);
  const emberLife = new Float32Array(EMBER_COUNT);
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberPos[i * 3] = 0;
    emberPos[i * 3 + 1] = 0; // parked at the emitter origin until active
    emberPos[i * 3 + 2] = 0;
    emberLife[i] = 0;
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = M(new THREE.PointsMaterial({
    size: 1.7,
    map: tex ? T(tex.spark) : null,
    color: C.flame,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.name = 'embers';
  embers.frustumCulled = false;
  embers.userData.noShadow = true;
  fireGroup.add(embers);

  /* ------------------------------------------------------------------ *
   * PHASE 4 — Pose table & animation state
   * ------------------------------------------------------------------ */

  const POSES = {
    //                       bodyY  pitch  fold  flap  tuck neckUp neckExt jaw   headP  glow fire    trem sway bob  breath lungeZ
    idle:   { bodyY: 0.0, bodyPitch: 0.00, fold: 0.42, flap: 0.00, tuck: 0.00, neckUp: 0.15, neckExt: 0.0, jaw: 0.06, headPitch: 0.06,  glow: 0.00, fire: false, tremor: 0.00, sway: 1.00, bob: 0.0, breath: 1.0, lungeZ: 0.0 },
    fly:    { bodyY: 15.0, bodyPitch: 0.10, fold: 0.00, flap: 0.20, tuck: 1.00, neckUp: 0.50, neckExt: 0.0, jaw: 0.14, headPitch: -0.10, glow: 0.15, fire: false, tremor: 0.00, sway: 0.50, bob: 1.4, breath: 0.5, lungeZ: 0.0 },
    roar:   { bodyY: 0.0, bodyPitch: 0.00, fold: 0.06, flap: 0.06, tuck: 0.00, neckUp: 1.00, neckExt: 0.0, jaw: 0.85, headPitch: -0.30, glow: 1.00, fire: false, tremor: 1.00, sway: 0.35, bob: 0.0, breath: 1.4, lungeZ: 0.0 },
    attack: { bodyY: 0.0, bodyPitch: 0.10, fold: 0.22, flap: 0.12, tuck: 0.40, neckUp: 0.20, neckExt: 0.6, jaw: 0.75, headPitch: 0.10,  glow: 1.00, fire: true,  tremor: 0.30, sway: 0.60, bob: 0.0, breath: 1.2, lungeZ: 1.2 },
  };

  let currentPose = POSES[opts.initialPose] ? opts.initialPose : 'idle';
  const P = Object.assign({}, POSES[currentPose]); // current (interpolated) values
  const TARGETS = Object.assign({}, POSES[currentPose]); // pose targets
  let time = 0;
  let fireTarget = POSES[currentPose].fire;
  let fireLevel = 0;
  let snap = true;      // first update snaps to the initial pose instantly
  let disposed = false;

  function setPose(pose) {
    if (disposed || !POSES[pose] || pose === currentPose) return;
    currentPose = pose;
    Object.assign(TARGETS, POSES[pose]);
    fireTarget = POSES[pose].fire;
  }

  function setFireBreath(active) {
    if (disposed) return;
    fireTarget = !!active;
  }

  /* ------------------------------------------------------------------ *
   * PHASE 4 — update(dt, state): full procedural animation
   * state?: { pose?: string, fire?: boolean, speed?: number }
   * Includes the V2 per-frame FK skinning of the 5 membrane panels per
   * wing (shoulder+elbow+wrist+finger chain matrices).
   * ------------------------------------------------------------------ */

  const chainMats = wings.map(() => [
    new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(),
    new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(),
  ]);
  const skinV1 = new THREE.Vector3();
  const skinV2 = new THREE.Vector3();

  function update(dt, state) {
    if (disposed) return;
    dt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const speed = state && typeof state.speed === 'number' && state.speed > 0 ? state.speed : 1;
    time += dt * speed;

    if (state) {
      if (typeof state.pose === 'string' && state.pose !== currentPose) setPose(state.pose);
      if (typeof state.fire === 'boolean') fireTarget = state.fire;
    }

    // Smooth interpolation toward the current pose targets.
    const k = snap ? 1 : 1 - Math.exp(-dt * speed * 3.2);
    for (const key in P) P[key] += (TARGETS[key] - P[key]) * k;
    snap = false;

    fireLevel += ((fireTarget ? 1 : 0) - fireLevel) * Math.min(1, dt * speed * (fireTarget ? 2.4 : 3.0));
    if (!fireTarget && fireLevel < 0.02) fireLevel = 0;

    const flapPhase = time * TAU * SPEC.WINGBEAT_HZ; // ~0.35 Hz — slow, menacing

    // Body: airborne lift, forward pitch, lunge, sinusoidal vertical bobbing.
    bodyPivot.position.y = P.bodyY + (P.bob > 0.01 ? Math.sin(flapPhase - 0.6) * P.bob : 0);
    bodyPivot.position.z = P.lungeZ;
    bodyPivot.rotation.x = P.bodyPitch;

    // Slow rhythmic chest breathing.
    const br = Math.sin(time * 1.5) * 0.013 * P.breath;
    torsoMesh.scale.set(1 + br * 0.6, 1 + br, 1);

    // Hind legs: tucked backward in flight, planted in idle/roar.
    leftLegPivot.rotation.x = P.tuck * 0.9;
    rightLegPivot.rotation.x = P.tuck * 0.9;
    leftLeg.kneePivot.rotation.x = P.tuck * 0.35;
    rightLeg.kneePivot.rotation.x = P.tuck * 0.35;
    leftLeg.anklePivot.rotation.x = -P.tuck * 0.35;
    rightLeg.anklePivot.rotation.x = -P.tuck * 0.35;

    // Wings: fold/spread + flap with elbow & wrist LAG — the outer
    // wingtips trail slightly behind the shoulder stroke. Fold is a rigid
    // sweep about the shoulder; fingers add a whisper of live flutter.
    for (let wi = 0; wi < wings.length; wi++) {
      const w = wings[wi];
      const s = w.side;
      const f = P.fold;
      const shoulderStroke = Math.sin(flapPhase) * P.flap;
      const elbowStroke = Math.sin(flapPhase - 0.45) * P.flap * 0.45;
      const wristStroke = Math.sin(flapPhase - 0.9) * P.flap * 0.40;
      w.shoulder.rotation.z = s * (f * 0.06 + shoulderStroke - 0.05 * (1 - f));
      w.shoulder.rotation.y = s * (f * 1.45 + Math.sin(flapPhase - 0.3) * P.flap * 0.22);
      w.elbow.rotation.z = s * (f * 0.03 + elbowStroke);
      w.elbow.rotation.y = s * (f * 0.10 + elbowStroke * 0.3);
      w.wrist.rotation.z = s * (-f * 0.05 + wristStroke);
      w.wrist.rotation.y = s * (f * 0.12 + wristStroke * 0.3);
      for (let fk = 0; fk < 4; fk++) {
        w.fingerPivots[fk].rotation.z =
          s * 0.02 * P.sway * Math.sin(time * 0.6 + fk * 1.3);
      }

      // -- V2 FK skinning: membrane panels follow the joint chains --
      // Chain frames live in wingPivot-local space: the shoulder IS the
      // wingPivot frame, so chain 0 starts at identity (its pivot offset to
      // the torso must NOT leak into membrane-local coordinates).
      const cm = chainMats[wi];
      w.shoulder.updateMatrix();
      w.elbow.updateMatrix();
      w.wrist.updateMatrix();
      for (let fk = 0; fk < 4; fk++) w.fingerPivots[fk].updateMatrix();
      cm[0].identity();
      cm[1].copy(w.elbow.matrix);
      cm[2].multiplyMatrices(cm[1], w.wrist.matrix);
      for (let fk = 0; fk < 4; fk++) cm[3 + fk].multiplyMatrices(cm[2], w.fingerPivots[fk].matrix);

      for (const panel of w.panels) {
        const arr = panel.attr.array;
        const meta = panel.meta;
        for (let vi = 0, mi = 0; vi < arr.length; vi += 3, mi += 9) {
          const a = meta[mi + 7] | 0;
          const b = meta[mi + 8] | 0;
          skinV1.set(meta[mi], meta[mi + 1], meta[mi + 2]).applyMatrix4(cm[a]);
          skinV2.set(meta[mi + 3], meta[mi + 4], meta[mi + 5]).applyMatrix4(cm[b]);
          const wgt = meta[mi + 6];
          arr[vi] = skinV1.x + (skinV2.x - skinV1.x) * wgt;
          arr[vi + 1] = skinV1.y + (skinV2.y - skinV1.y) * wgt;
          arr[vi + 2] = skinV1.z + (skinV2.z - skinV1.z) * wgt;
          // V4: subtle trailing-edge wind flutter in flight.
          if (P.flap > 0.01) {
            const fl = Math.sin(time * 8 + mi * 0.35) * 0.12 * P.flap;
            arr[vi + 1] += fl * 0.6;
            arr[vi + 2] += fl;
          }
        }
        panel.attr.needsUpdate = true;
        panel.mesh.geometry.computeVertexNormals();
      }
    }

    // Neck: gentle S-wave sway + pose-driven arch / forward extension.
    for (let i = 0; i < neckSegments.length; i++) {
      neckSegments[i].rotation.y = Math.sin(time * 0.55 - i * 0.6) * 0.045 * P.sway;
      neckSegments[i].rotation.x = neckBaseRotX[i]
        - P.neckUp * 0.075 + P.neckExt * 0.045
        + Math.sin(time * 0.4 - i * 0.5) * 0.025 * P.sway;
    }

    // Head: pose pitch + subtle roar tremor.
    headGroup.rotation.x = 0.36 + P.headPitch - P.neckUp * 0.12
      + Math.sin(time * 37) * 0.012 * P.tremor;
    headGroup.rotation.y = Math.sin(time * 29) * 0.010 * P.tremor
      + Math.sin(time * 0.5) * 0.02 * P.sway;
    headGroup.rotation.z = Math.sin(time * 41) * 0.008 * P.tremor;

    // Tail: traveling wave along the segments, whip-flick at the tip.
    for (let i = 0; i < tailSegments.length; i++) {
      const amp = (0.05 + i * 0.004) * P.sway;
      const isTip = i === tailSegments.length - 1;
      tailSegments[i].rotation.y = Math.sin(time * 0.5 - i * 0.5) * amp * (isTip ? 1.7 : 1);
      tailSegments[i].rotation.x = tailBaseRotX[i] + Math.sin(time * 0.35 - i * 0.4) * amp * 0.35;
    }

    // Jaw — clamped to a clean 50-degree opening (no clipping).
    jawPivot.rotation.x = Math.min(SPEC.JAW_MAX_RAD, P.jaw);
    // V4: live striated buccal webs + glistening saliva strands.
    updateBuccalWebs(jawPivot.rotation.x);
    updateSaliva(jawPivot.rotation.x);

    // Throat glow + eyes.
    const glow = Math.max(P.glow, fireLevel);
    throatLight.intensity = glow * 120;
    throatCoreMat.emissiveIntensity = glow * 2.4;
    eyeMat.emissiveIntensity = 0.65 + glow * 0.55 + Math.sin(time * 9) * 0.12 * glow;

    // Fire breath system.
    const fireOn = fireLevel > 0.02;
    fireGroup.visible = fireOn;
    if (fireOn) {
      fireGroup.position.z = 7.8 + Math.sin(time * 23) * 0.15 * fireLevel;
      // Twisted turbulent rotating ribbons.
      for (const rb of fireRibbons) {
        rb.mesh.visible = true;
        rb.mesh.rotation.z = time * rb.spin + rb.phase;
        rb.mesh.rotation.x = Math.sin(time * 7 + rb.phase) * 0.08;
        const s = fireLevel * (0.9 + 0.18 * Math.sin(time * 17 + rb.phase));
        rb.mesh.scale.set(s, s, fireLevel * (0.95 + 0.10 * Math.sin(time * 11 + rb.phase)));
        rb.mat.opacity = (0.28 + 0.10 * Math.sin(time * 23 + rb.phase * 2)) * fireLevel;
      }
      flameLayers.forEach((L, i) => {
        const flick = 1 + 0.16 * Math.sin(time * (19 + i * 4) + i * 2.1)
          + 0.08 * Math.sin(time * 47 + i);
        const s = fireLevel * flick;
        L.mesh.visible = true;
        L.mesh.scale.set(s * (0.9 + 0.25 * Math.sin(time * 13 + i)), s, s);
        L.mesh.rotation.z = Math.sin(time * (7 + i * 3)) * 0.12;
        L.mesh.material.opacity = L.baseOpacity * fireLevel
          * (0.82 + 0.18 * Math.sin(time * 31 + i * 1.7));
      });
      // Pooled ember particles: recycle at the mouth, stream along +Z, fade.
      emberMat.opacity = fireLevel * 0.95;
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        emberLife[i] -= dt * speed;
        if (emberLife[i] <= 0) {
          if (fireLevel > 0.05) {
            emberLife[i] = 0.5 + Math.random() * 0.7;
            emberPos[i3] = (Math.random() - 0.5) * 0.9;
            emberPos[i3 + 1] = (Math.random() - 0.5) * 0.7 - 0.1;
            emberPos[i3 + 2] = Math.random() * 0.6;
            emberVel[i3] = (Math.random() - 0.5) * 3.2;
            emberVel[i3 + 1] = (Math.random() - 0.5) * 2.6 + 0.8;
            emberVel[i3 + 2] = 15 + Math.random() * 11;
          } else {
            emberPos[i3] = 0;
            emberPos[i3 + 1] = 0;
            emberPos[i3 + 2] = 0;
          }
        } else {
          emberVel[i3 + 1] += 2.5 * dt * speed; // hot-gas buoyancy
          emberPos[i3] += emberVel[i3] * dt * speed;
          emberPos[i3 + 1] += emberVel[i3 + 1] * dt * speed;
          emberPos[i3 + 2] += emberVel[i3 + 2] * dt * speed;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;
    } else {
      for (const rb of fireRibbons) {
        rb.mesh.visible = false;
        rb.mat.opacity = 0;
        rb.mesh.scale.setScalar(0.001);
      }
      for (const L of flameLayers) {
        L.mesh.visible = false;
        L.mesh.material.opacity = 0;
        L.mesh.scale.setScalar(0.001);
      }
      emberMat.opacity = 0;
    }
  }

  /* ------------------------------------------------------------------ *
   * getStats — nominal metric spec + ACTUAL traversed triangle count
   * ------------------------------------------------------------------ */

  function getStats() {
    let triangleCount = 0;
    group.traverse((o) => {
      if (o.isMesh || o.isInstancedMesh) {
        const g = o.geometry;
        if (!g) return;
        let tris = 0;
        if (g.index) tris = g.index.count / 3;
        else if (g.attributes && g.attributes.position) tris = g.attributes.position.count / 3;
        triangleCount += tris * (o.isInstancedMesh ? o.count : 1);
      }
    });
    return {
      id: SPEC.id,
      name: SPEC.name,
      length_m: SPEC.LENGTH_M,
      wingspan_m: SPEC.WINGSPAN_M,
      height_m: SPEC.HEIGHT_M,
      triangleCount,
    };
  }

  /* ------------------------------------------------------------------ *
   * Shadow flags (fire, particles, eyes, membranes, debug never cast)
   * ------------------------------------------------------------------ */

  group.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      const noShadow = o.userData.noShadow === true;
      o.castShadow = noShadow ? false : opts.castShadow;
      o.receiveShadow = noShadow ? false : opts.receiveShadow;
    }
  });

  /* ------------------------------------------------------------------ *
   * dispose — release ALL geometries, materials and CanvasTextures
   * ------------------------------------------------------------------ */

  function dispose() {
    if (disposed) return;
    disposed = true;

    group.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      const mats = o.material
        ? (Array.isArray(o.material) ? o.material : [o.material])
        : [];
      for (const m of mats) materials.add(m);
      if (o.isLight && typeof o.dispose === 'function') o.dispose();
    });

    for (const mat of materials) {
      const slots = ['map', 'bumpMap', 'alphaMap', 'emissiveMap', 'normalMap',
        'roughnessMap', 'metalnessMap', 'aoMap', 'specularMap', 'displacementMap', 'lightMap'];
      for (const slot of slots) {
        const t = mat[slot];
        if (t && typeof t.dispose === 'function') textures.add(t);
      }
      mat.dispose();
    }
    for (const g of geometries) g.dispose();
    for (const t of textures) if (typeof t.dispose === 'function') t.dispose();

    geometries.clear();
    materials.clear();
    textures.clear();

    while (group.children.length) group.remove(group.children[0]);
    if (typeof group.removeFromParent === 'function') group.removeFromParent();
  }

  /* ------------------------------------------------------------------ *
   * Public API (THREEJS_MODULE_CONTRACT.md) — 100% intact from V1
   * ------------------------------------------------------------------ */

  return {
    group,
    update,
    setPose,
    setFireBreath,
    getStats,
    dispose,
  };
}








