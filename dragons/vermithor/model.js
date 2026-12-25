/**
 * ============================================================================
 *  VERMITHOR — "The Bronze Fury" (House of the Dragon)
 *  V6 — True HBO Cinema-Grade Masterpiece
 *  Procedural Three.js wyvern — self-contained ES module
 *  (dragons/vermithor/model.js)
 * ============================================================================
 *
 *  CONTRACT (THREEJS_MODULE_CONTRACT.md):
 *    export function createDragon(THREE, options = {}) -> {
 *      group, update, setPose, setFireBreath, getStats, dispose
 *    }
 *    - THREE is passed in from outside. NO imports, NO external textures,
 *      NO network calls. All textures are procedural CanvasTextures with a
 *      safe fallback when `document` is undefined.
 *
 *  SCALE (1 unit = 1 meter, strict):
 *    - Total length (nose -> tail tip along Z): 78.0 m
 *        breakdown: skull ~7.0 | neck 17.16 | torso 20.28 | tail 33.54
 *    - Total wingspan (tip -> tip along X, spread): 130.0 m (65.0 m / wing)
 *    - Standing height (ground y=0 -> crown/shoulder): 21.5 m
 *    - Facing +Z, tail towards -Z, hind talons resting exactly on y = 0.00.
 *
 *  ANATOMY (strict wyvern — GoT / House of the Dragon):
 *    - 2 massive heavily-muscled digitigrade HIND LEGS + 2 forelimb BAT WINGS.
 *      Absolutely no separate front limbs (never a 6-limbed dragon).
 *
 *  VERMITHOR V6 HBO MASTERPIECE FEATURES:
 *    - Bold 2048x2048 irregular polygonal armored bronze scale textures
 *      (hammered bronze #6b4c2e–#b6864c highlights, deep umber crevices
 *      #26180d, warm parchment-tan ventral scutes, zero burlap repetition).
 *    - Organically sculpted crocodilian/theropod skull & curved upturned
 *      muscular lower jaw (zero boxy plank or floating lip cylinders), flared
 *      armored nostrils, heavy craggy brow hoods, twin sweeping curved fluted
 *      bronze horns, secondary cheek/jaw horns & swept chin beard-spikes.
 *    - 46 asymmetrical battle-worn ivory-amber recurved fangs (#5a4228 root
 *      -> #d8c7a3 tip) seated in dark-plum wet gums, dark burgundy-brown
 *      grooved tongue, dark wet striated 13x11 buccal cheek muscles, deep
 *      BackSide pharyngeal throat furnace glow (#FF8C1A), 5 ultra-delicate
 *      translucent saliva filaments (roar only), and glowing recessed ventral
 *      neck furnace-slit embers (Dragonmont cavern reveal).
 *    - Heavyweight war-dragon proportions: 1.55x thickened muscular thighs,
 *      gluteal pelvic blends, gnarled shins/ankles & wide-splayed talons
 *      grounded at exact y = 0.00m; deep-chested athletic waist-tapered torso
 *      with diagonal latissimus/oblique musculature (zero vertical barrel
 *      hoops) and regal commanding S-curved idle neck posture.
 *    - Anatomical 2048x2048 warm tan-bronze wing membranes with organic
 *      branching vessels from wing bones (zero crossing X lines), elastic
 *      tension folds, deeply scalloped bat-wing plagiopatagium arch fused
 *      seamlessly into pelvis flanks (zero hip gap), strengthened wing bones.
 *    - ~215k–240k triangles kept silky smooth at 60 FPS via InstancedMesh
 *      (1,500+ curved fluted bronze dermal thorns + 850+ 3D bronze osteoderms
 *      + seam-safe multi-octave craggyDisplace).
 * ============================================================================
 */

/* ----------------------------------------------------------------------------
 * Metric spec & palette
 * ------------------------------------------------------------------------- */

const VERMITHOR = {
  id: 'vermithor',
  name: 'Vermithor',
  epithet: 'The Bronze Fury',
  length_m: 78.0,
  wingspan_m: 130.0,
  height_m: 21.5,
  skull_length_m: 7.0,
  neck_m: 17.16,
  torso_m: 20.28,
  tail_m: 33.54,
  wingbeatHz: 0.41,
  jawMaxRad: (49 * Math.PI) / 180,
  roughness: 0.56,
  roughnessCrown: 0.30,
  roughnessCrevice: 0.86,
  metalness: 0.38,
  colors: {
    primary: 0x7b5633,    // Rich Hammered Burnished Bronze
    bronzeMid: 0x6b4c2e,  // Weathered Ancient Bronze
    bronzeHi: 0xa97b46,   // Burnished Tarnished Bronze-Gold Keels
    secondary: 0xb69364,  // Warm Tarnished Tan / Parchment Ventral Scutes
    deepAO: 0x26180d,     // Deep Umber-Bronze Crevices
    membrane: 0x7a5436,   // Warm Translucent Tan-Bronze Leather
    eye: 0xe89825,        // Fierce Molten Amber
    fire: 0xff8c1a,       // Roaring Furnace-Gold & Bronze-Orange
    toothRoot: 0x5a4228,  // Battle-Worn Darkened Root
    toothMid: 0x9f835a,   // Aged Ochre-Ivory Mid Enamel
    toothTip: 0xd8c7a3,   // Weathered Ivory-Amber Fang Tip
    claw: 0x22170f,
    tongue: 0x3a1412,     // Deep Dark Burgundy-Brown Fleshy Tongue
    mouth: 0x210b08,      // Deep Dark Oral Cavity
    gum: 0x381312,        // Dark-Plum Wet Alveolar Gums
    buccal: 0x240b09,     // Dark Wet Striated Crimson-Umber Buccal Muscle
    armor: 0x7a5532,      // Hammered Bronze Snout/Brow Armor Keels
    nostril: 0x0e0906,
    pupil: 0x040302,
    hornBase: 0x2a1b10,
    hornMid: 0x74502f,
    hornTip: 0xb48a58,
    thornBase: 0x2f1d10,
    thornMid: 0x7a5432,
    thornTip: 0xc0965e,
    plate: 0x8e663d,
    crest: 0x835c37,
  },
};

const TAU = Math.PI * 2;

const TORSO_REAR_Z = -5.44;
const TORSO_FRONT_Z = 14.84;
const BODY_HIP_Y = 12.4;
const SHOULDER_X = 5.35;
const SHOULDER_Y = 16.4;
const SHOULDER_Z = 6.2;

/* ----------------------------------------------------------------------------
 * Deterministic pseudo-random (mulberry32)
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
 * Color helpers for canvas painting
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
  if (alpha === undefined) return `rgb(${c.r},${c.g},${c.b})`;
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

/* ----------------------------------------------------------------------------
 * Procedural 2048x2048 Irregular Interlocking Polygonal Armored Bronze Scales
 * Replaces tiny uniform burlap grids with bold, varied-size, overlapping
 * polygonal reptilian armor plates, deep umber crevices, burnished metallic
 * bronze-gold raised keels (#6b4c2e–#b6864c), growth striations & battle scars.
 * variant: 'primary' | 'cranial' | 'secondary' (warm parchment-tan scutes)
 * ------------------------------------------------------------------------- */

function paintScaleMap(ctx, S, mode, variant = 'primary') {
  const primary = variant === 'primary';
  const cranial = variant === 'cranial';
  const secondary = variant === 'secondary';
  const rng = makeRng(primary ? 0x7b5633 : cranial ? 0xc7a9e2 : 0xb69364);
  const sf = S / 1024;

  const gold = hexToRgb(VERMITHOR.colors.bronzeHi);
  const dark = hexToRgb(VERMITHOR.colors.deepAO);
  let base;
  let mid;
  let hi;

  if (primary) {
    base = hexToRgb(VERMITHOR.colors.primary);
    mid = hexToRgb(VERMITHOR.colors.bronzeMid);
    hi = { r: 210, g: 168, b: 112 };
  } else if (cranial) {
    // Rich hammered bronze cranial armor (warm metallic bronze, NOT dark espresso!).
    base = { r: 122, g: 86, b: 50 };
    mid = { r: 96, g: 66, b: 38 };
    hi = { r: 218, g: 178, b: 122 };
  } else {
    // Warm tarnished tan / parchment ventral scute armor.
    base = hexToRgb(VERMITHOR.colors.secondary);
    mid = { r: 146, g: 112, b: 74 };
    hi = { r: 226, g: 196, b: 148 };
  }

  // Deep umber interstitial hide beneath overlapping scales.
  if (mode === 'bump') {
    ctx.fillStyle = '#181818';
  } else if (mode === 'rough') {
    ctx.fillStyle = '#dedede';
  } else {
    ctx.fillStyle = rgbCss(dark);
  }
  ctx.fillRect(0, 0, S, S);

  // Layer 1: Fine granular pebbly reptile skin nestled inside deep crevices.
  const pebbleCount = cranial ? 2400 : 2800;
  for (let i = 0; i < pebbleCount; i++) {
    const px = rng() * S;
    const py = rng() * S;
    const pr = (2.2 + rng() * 5.2) * sf;
    if (mode === 'bump') {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(98,98,98,0.52)' : 'rgba(26,26,26,0.55)';
    } else if (mode === 'rough') {
      ctx.fillStyle = 'rgba(208,208,208,0.50)';
    } else {
      ctx.fillStyle = rng() > 0.45
        ? rgbCss(mixRgb(dark, mid, 0.36), 0.55)
        : rgbCss(dark, 0.60);
    }
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, TAU);
    ctx.fill();
  }

  // Layer 2: Bold, irregular interlocking polygonal reptilian plates & scales.
  // Low-frequency macro cells ensure scales read as heavy armored dragon plates,
  // NEVER fine burlap fabric!
  const cols = cranial ? 13 : secondary ? 10 : 21;
  const rows = cranial ? 16 : secondary ? 20 : 25;
  const cw = S / cols;
  const rh = S / rows;

  // Build deterministic irregular plate descriptors (identical across albedo/bump/rough).
  const plates = [];
  for (let row = -1; row <= rows + 1; row++) {
    const stagger = (row & 1) ? cw * (0.44 + (rng() - 0.5) * 0.14) : 0;
    for (let col = -1; col <= cols + 1; col++) {
      const cx = col * cw + stagger + (rng() - 0.5) * cw * (secondary ? 0.14 : 0.36);
      const cy = row * rh + (rng() - 0.5) * rh * (secondary ? 0.12 : 0.30);
      const isHeroPlate = !secondary && rng() > 0.72;
      const isSmallFiller = !secondary && !isHeroPlate && rng() < 0.22;
      const sizeMul = isHeroPlate ? (1.16 + rng() * 0.24)
        : isSmallFiller ? (0.68 + rng() * 0.18)
          : (0.88 + rng() * 0.26);
      const w = cw * (secondary ? 0.96 : 0.82) * sizeMul;
      const h = rh * (secondary ? 0.82 : 0.86) * sizeMul;
      const tilt = (rng() - 0.5) * (secondary ? 0.08 : 0.28);
      const weather = rng();
      const shine = rng();
      const ridgeOff = (rng() - 0.5) * 0.16;

      // Irregular 7-vertex beveled reptilian polygon (tileable-safe organic facets).
      const vAngs = [-Math.PI * 0.5, -0.95, -0.12, 0.78, Math.PI * 0.5, Math.PI - 0.78, Math.PI + 0.12, Math.PI + 0.95];
      const pts = [];
      for (let vi = 0; vi < vAngs.length; vi++) {
        const a = vAngs[vi] + (rng() - 0.5) * (secondary ? 0.06 : 0.22);
        const radJitter = 0.84 + rng() * 0.30;
        const rx = w * 0.54 * radJitter * (vi === 0 || vi === 4 ? 0.85 : 1.0);
        const ry = h * 0.58 * radJitter * (vi === 2 || vi === 6 ? 0.90 : 1.0);
        pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
      }

      plates.push({ cx, cy, w, h, tilt, weather, shine, isHeroPlate, ridgeOff, pts });
    }
  }

  // Draw plates cleanly with tile wrapping across edges so RepeatWrapping is seamless.
  function drawPlatePath(p, ox, oy) {
    ctx.save();
    ctx.translate(p.cx + ox, p.cy + oy);
    ctx.rotate(p.tilt);
    ctx.beginPath();
    const pts = p.pts;
    const n = pts.length;
    ctx.moveTo((pts[n - 1][0] + pts[0][0]) * 0.5, (pts[n - 1][1] + pts[0][1]) * 0.5);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
    }
    ctx.closePath();

    if (mode === 'bump') {
      const grad = ctx.createRadialGradient(p.w * p.ridgeOff, -p.h * 0.10, p.w * 0.06, 0, 0, Math.max(p.w, p.h) * 0.65);
      grad.addColorStop(0.0, p.isHeroPlate ? '#ffffff' : '#efefef');
      grad.addColorStop(0.52, '#a8a8a8');
      grad.addColorStop(0.86, '#343434');
      grad.addColorStop(1.0, '#090909');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#060606';
      ctx.lineWidth = (cranial ? 4.2 : 3.2) * sf;
      ctx.stroke();

      // Strong raised beveled osteoderm keel ridge.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (p.isHeroPlate ? 3.8 : 2.6) * sf;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.w * p.ridgeOff * 0.5, -p.h * 0.42);
      ctx.quadraticCurveTo(p.w * p.ridgeOff, 0, p.w * p.ridgeOff * 0.3, p.h * 0.36);
      ctx.stroke();

      // Concentric growth ridges on large plates.
      if (p.isHeroPlate || cranial) {
        ctx.strokeStyle = 'rgba(240,240,240,0.42)';
        ctx.lineWidth = 1.6 * sf;
        ctx.beginPath();
        ctx.moveTo(-p.w * 0.30, -p.h * 0.14);
        ctx.quadraticCurveTo(0, -p.h * 0.38, p.w * 0.30, -p.h * 0.14);
        ctx.stroke();
      }
    } else if (mode === 'rough') {
      const crown = Math.round((p.isHeroPlate ? 0.27 : VERMITHOR.roughnessCrown) * 255);
      const midR = Math.round(0.48 * 255);
      const crev = Math.round(VERMITHOR.roughnessCrevice * 255);
      const grad = ctx.createRadialGradient(p.w * p.ridgeOff, -p.h * 0.10, p.w * 0.08, 0, 0, Math.max(p.w, p.h) * 0.65);
      grad.addColorStop(0.0, `rgb(${crown},${crown},${crown})`);
      grad.addColorStop(0.55, `rgb(${midR},${midR},${midR})`);
      grad.addColorStop(1.0, `rgb(${crev},${crev},${crev})`);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = `rgb(${crev},${crev},${crev})`;
      ctx.lineWidth = (cranial ? 4.0 : 3.0) * sf;
      ctx.stroke();
      // Burnished metallic keel has lowest roughness (catches sharp bronze glint!).
      ctx.strokeStyle = 'rgb(56,56,56)';
      ctx.lineWidth = (p.isHeroPlate ? 3.4 : 2.4) * sf;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.w * p.ridgeOff * 0.5, -p.h * 0.42);
      ctx.lineTo(p.w * p.ridgeOff * 0.3, p.h * 0.36);
      ctx.stroke();
    } else {
      // Hammered metallic-bronze multi-stop shading (warm highlights -> deep crevices).
      let cCrown = mixRgb(base, gold, 0.32 + p.shine * 0.34);
      let cMid = mixRgb(mid, base, 0.42 + p.weather * 0.32);
      let cRim = mixRgb(dark, mid, 0.30);
      if (p.weather > 0.78 && !secondary) {
        cCrown = mixRgb(cCrown, dark, 0.34);
        cMid = mixRgb(cMid, dark, 0.40);
      } else if (p.isHeroPlate || p.shine > 0.68) {
        cCrown = mixRgb(cCrown, hi, 0.32);
      }
      const grad = ctx.createLinearGradient(-p.w * 0.18, -p.h * 0.52, p.w * 0.18, p.h * 0.54);
      grad.addColorStop(0.0, rgbCss(cCrown));
      grad.addColorStop(0.48, rgbCss(cMid));
      grad.addColorStop(1.0, rgbCss(cRim));
      ctx.fillStyle = grad;
      ctx.fill();

      // Deep shadowed umber-bronze crevice around every interlocking polygonal plate.
      ctx.strokeStyle = rgbCss(dark, 0.94);
      ctx.lineWidth = (cranial ? 2.8 : 2.4) * sf;
      ctx.stroke();

      // Specular metallic bronze-gold raised osteoderm keel.
      ctx.strokeStyle = rgbCss(mixRgb(gold, hi, 0.35 + p.shine * 0.35), p.isHeroPlate ? 0.72 : 0.52);
      ctx.lineWidth = (p.isHeroPlate ? 3.2 : 2.2) * sf;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.w * p.ridgeOff * 0.5, -p.h * 0.40);
      ctx.quadraticCurveTo(p.w * p.ridgeOff, 0, p.w * p.ridgeOff * 0.3, p.h * 0.34);
      ctx.stroke();

      // Fine keratin bevel rim catchlight along upper plate edge.
      ctx.strokeStyle = rgbCss(hi, p.isHeroPlate ? 0.34 : 0.22);
      ctx.lineWidth = 1.6 * sf;
      ctx.beginPath();
      ctx.moveTo(-p.w * 0.32, -p.h * 0.14);
      ctx.quadraticCurveTo(0, -p.h * 0.40, p.w * 0.32, -p.h * 0.14);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < plates.length; i++) {
    drawPlatePath(plates[i], 0, 0);
  }

  // Layer 3: Broad hammered-bronze patina clouds, ancient battle scars & soot weathering.
  if (mode === 'albedo') {
    for (let i = 0; i < 40; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const r = S * (0.08 + rng() * 0.15);
      const roll = rng();
      const c = roll > 0.52
        ? mixRgb(gold, hi, 0.28)
        : mixRgb(dark, mid, 0.22);
      const g = ctx.createRadialGradient(x, y, 2 * sf, x, y, r);
      g.addColorStop(0, rgbCss(c, roll > 0.52 ? 0.16 : 0.22));
      g.addColorStop(1, rgbCss(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  }

  // Incised ancient dragon battle scars (synchronized in albedo, bump & roughness).
  const scarCount = cranial ? 16 : 12;
  for (let i = 0; i < scarCount; i++) {
    const x0 = rng() * S;
    const y0 = rng() * S;
    const len = S * (0.05 + rng() * 0.12);
    const ang = (rng() - 0.5) * 1.4;
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    const xm = (x0 + x1) * 0.5 + (rng() - 0.5) * 28 * sf;
    const ym = (y0 + y1) * 0.5 + (rng() - 0.5) * 28 * sf;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(xm, ym, x1, y1);
    if (mode === 'albedo') {
      ctx.strokeStyle = rgbCss(dark, 0.65);
      ctx.lineWidth = 3.4 * sf;
      ctx.stroke();
      ctx.strokeStyle = rgbCss(hi, 0.26);
      ctx.lineWidth = 1.4 * sf;
      ctx.stroke();
    } else if (mode === 'bump') {
      ctx.strokeStyle = 'rgba(10,10,10,0.80)';
      ctx.lineWidth = 4.0 * sf;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(222,222,222,0.55)';
      ctx.lineWidth = 3.2 * sf;
      ctx.stroke();
    }
  }

  // Fine organic mineral/patina micro-grain.
  const grainN = mode === 'bump' ? 5000 : 9000;
  for (let i = 0; i < grainN; i++) {
    const x = rng() * S;
    const y = rng() * S;
    if (mode === 'bump') {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.085)';
    } else if (mode === 'rough') {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    } else {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(246,210,152,0.045)' : 'rgba(18,10,5,0.075)';
    }
    ctx.fillRect(x, y, 1.8 * sf, 1.8 * sf);
  }
}

/* ----------------------------------------------------------------------------
 * Procedural 2048x2048 Anatomical Warm Tan-Bronze Wing Membrane Painter
 * - Rich translucent amber-tan centers (#7a5436–#936a43) darkening smoothly to
 *   toughened dark umber-bronze (#3a2314) near wing bones and margins.
 * - Organic curved branching arterial blood vessels & fine capillaries
 *   radiating from the finger bones (u=0, u=1) and wrist/arm root (v=0) —
 *   ZERO artificial straight crossing 'X' lines!
 * - Subtle curved elastic leather tension wrinkles & fine reptilian pores.
 * ------------------------------------------------------------------------- */

function paintMembraneMap(ctx, S, mode) {
  const rng = makeRng(0x7a5436);
  const sf = S / 1024;
  const isBump = mode === 'bump';
  const base = hexToRgb(VERMITHOR.colors.membrane);
  const dark = { r: 58, g: 35, b: 20 };       // #3a2314 near wing bones
  const warm = { r: 160, g: 115, b: 74 };     // sunlit amber-tan center
  const vesselDark = { r: 52, g: 28, b: 16 };
  const vesselGlow = { r: 184, g: 132, b: 84 };

  if (isBump) {
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(0, 0, S, S);
  } else {
    // Translucent warm amber-tan center darkening toward leading root & trailing rim.
    const gV = ctx.createLinearGradient(0, 0, 0, S);
    gV.addColorStop(0.00, '#442b19');
    gV.addColorStop(0.24, '#7f5939');
    gV.addColorStop(0.56, '#906742');
    gV.addColorStop(0.84, '#714e31');
    gV.addColorStop(1.00, '#462c1a');
    ctx.fillStyle = gV;
    ctx.fillRect(0, 0, S, S);

    // Toughened dark umber-bronze bone margins along u=0 and u=1 (finger bones!).
    const gH = ctx.createLinearGradient(0, 0, S, 0);
    gH.addColorStop(0.00, 'rgba(42,24,13,0.74)');
    gH.addColorStop(0.14, 'rgba(58,35,20,0.22)');
    gH.addColorStop(0.32, 'rgba(160,115,74,0.00)');
    gH.addColorStop(0.68, 'rgba(160,115,74,0.00)');
    gH.addColorStop(0.86, 'rgba(58,35,20,0.22)');
    gH.addColorStop(1.00, 'rgba(42,24,13,0.74)');
    ctx.fillStyle = gH;
    ctx.fillRect(0, 0, S, S);
  }

  // Organic leathery translucent mottling & sunlit thin-skin patches.
  for (let i = 0; i < 120; i++) {
    const x = S * (0.12 + rng() * 0.76);
    const y = S * (0.12 + rng() * 0.78);
    const r = S * (0.03 + rng() * 0.10);
    const roll = rng();
    const g = ctx.createRadialGradient(x, y, 2 * sf, x, y, r);
    if (isBump) {
      g.addColorStop(0, roll > 0.5 ? 'rgba(164,164,164,0.18)' : 'rgba(92,92,92,0.18)');
      g.addColorStop(1, 'rgba(124,124,124,0)');
    } else {
      const c = roll > 0.52 ? mixRgb(base, warm, 0.45) : mixRgb(base, dark, 0.38);
      g.addColorStop(0, rgbCss(c, 0.22));
      g.addColorStop(1, rgbCss(c, 0));
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Layer 2: Curved elastic leather tension folds / collagen pleats arching cleanly
  // across the membrane between finger bones (parallel to scalloped trailing edge).
  ctx.lineCap = 'round';
  for (let i = 0; i < 95; i++) {
    const yFrac = 0.06 + (i / 95) * 0.88 + (rng() - 0.5) * 0.012;
    const y0 = yFrac * S;
    const arch = (18 + yFrac * 56 + (rng() - 0.5) * 16) * sf;
    const bright = rng() > 0.5;
    ctx.strokeStyle = isBump
      ? (bright ? 'rgba(192,192,192,0.22)' : 'rgba(62,62,62,0.22)')
      : (bright ? rgbCss(warm, 0.14) : rgbCss(dark, 0.22));
    ctx.lineWidth = (1.1 + rng() * 2.4) * sf;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(S * 0.5, y0 - arch, S, y0 + (rng() - 0.5) * 14 * sf);
    ctx.stroke();
  }

  // Secondary diagonal radial leather stretch folds fanning gently from wing knuckles.
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const xStart = sideIdx === 0 ? 0 : S;
    const dirX = sideIdx === 0 ? 1 : -1;
    for (let k = 0; k < 18; k++) {
      const yStart = S * (0.06 + (k / 18) * 0.72);
      const len = S * (0.14 + rng() * 0.22);
      const yEnd = yStart + S * (0.10 + rng() * 0.18);
      ctx.strokeStyle = isBump ? 'rgba(176,176,176,0.18)' : rgbCss(dark, 0.16);
      ctx.lineWidth = (1.2 + rng() * 2.0) * sf;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart);
      ctx.quadraticCurveTo(xStart + dirX * len * 0.45, yStart + (yEnd - yStart) * 0.35, xStart + dirX * len, yEnd);
      ctx.stroke();
    }
  }

  // Layer 3: Organic anatomical branching blood vessels & delicate capillaries.
  // Each vessel curves smoothly outward from a finger bone or proximal knuckle,
  // bending gently toward the trailing edge and NEVER crossing straight in X shapes!
  function drawOrganicVessel(x, y, ang, segLen, width, depth, targetAng) {
    if (depth <= 0 || segLen < 6 * sf || width < 0.45 * sf) return;
    const steps = 4;
    let cx = x;
    let cy = y;
    let curAng = ang;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const pts = [[cx, cy]];
    for (let s = 0; s < steps; s++) {
      // Gently steer smoothly toward distal trailing direction with organic meander.
      const diff = Math.atan2(Math.sin(targetAng - curAng), Math.cos(targetAng - curAng));
      curAng += diff * 0.24 + (rng() - 0.5) * 0.32;
      const stepD = segLen / steps;
      const nx = cx + Math.cos(curAng) * stepD;
      const ny = cy + Math.sin(curAng) * stepD;
      const mx = (cx + nx) * 0.5 + (rng() - 0.5) * stepD * 0.18;
      const my = (cy + ny) * 0.5 + (rng() - 0.5) * stepD * 0.18;
      ctx.quadraticCurveTo(mx, my, nx, ny);
      cx = nx;
      cy = ny;
      pts.push([cx, cy]);
    }

    if (isBump) {
      ctx.strokeStyle = `rgba(232,232,232,${0.18 + depth * 0.10})`;
      ctx.lineWidth = width * 1.15;
      ctx.stroke();
    } else {
      // Soft backlit translucent halo around major arteries.
      if (depth >= 3) {
        ctx.strokeStyle = rgbCss(vesselGlow, 0.14);
        ctx.lineWidth = width * 2.1;
        ctx.stroke();
      }
      ctx.strokeStyle = rgbCss(vesselDark, 0.18 + depth * 0.11);
      ctx.lineWidth = width;
      ctx.stroke();
    }

    // Spawn 1-2 smaller capillary forks gracefully along the branch.
    const forkCount = depth > 2 ? 2 : 1;
    for (let f = 0; f < forkCount; f++) {
      const origin = f === 0 ? pts[pts.length - 1] : pts[Math.max(1, Math.floor(pts.length * 0.6))];
      const spread = (f === 0 ? (rng() - 0.5) * 0.52 : (rng() > 0.5 ? 1 : -1) * (0.38 + rng() * 0.36));
      drawOrganicVessel(
        origin[0], origin[1],
        curAng + spread,
        segLen * (0.64 + rng() * 0.12),
        width * 0.62,
        depth - 1,
        targetAng
      );
    }
  }

  // Vessels radiating organically inward from LEFT finger bone (u=0 -> rightward & down).
  for (let i = 0; i < 8; i++) {
    const y0 = S * (0.08 + (i / 8) * 0.68 + rng() * 0.04);
    drawOrganicVessel(
      -4 * sf, y0,
      0.28 + rng() * 0.42,
      S * (0.14 + rng() * 0.08),
      (3.4 + rng() * 1.6) * sf,
      4,
      Math.PI * 0.44
    );
  }
  // Vessels radiating organically inward from RIGHT finger bone (u=1 -> leftward & down).
  for (let i = 0; i < 8; i++) {
    const y0 = S * (0.08 + (i / 8) * 0.68 + rng() * 0.04);
    drawOrganicVessel(
      S + 4 * sf, y0,
      Math.PI - (0.28 + rng() * 0.42),
      S * (0.14 + rng() * 0.08),
      (3.4 + rng() * 1.6) * sf,
      4,
      Math.PI * 0.56
    );
  }
  // Proximal vessels fanning gracefully downward from wing-arm root (v=0).
  for (let i = 0; i < 5; i++) {
    const x0 = S * (0.18 + (i / 4) * 0.64 + (rng() - 0.5) * 0.06);
    drawOrganicVessel(
      x0, -4 * sf,
      Math.PI * 0.5 + (rng() - 0.5) * 0.36,
      S * (0.16 + rng() * 0.08),
      (3.6 + rng() * 1.4) * sf,
      4,
      Math.PI * 0.5
    );
  }

  // Layer 4: Fine reptilian leathery micro-grain pores.
  for (let i = 0; i < 12000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const v = rng();
    if (isBump) {
      ctx.fillStyle = v > 0.5 ? 'rgba(225,225,225,0.075)' : 'rgba(28,28,28,0.095)';
    } else {
      ctx.fillStyle = v > 0.5 ? 'rgba(250,218,176,0.04)' : 'rgba(20,11,6,0.07)';
    }
    ctx.fillRect(x, y, 1.8 * sf, 1.8 * sf);
  }
}

/* ----------------------------------------------------------------------------
 * 512x512 dark wet striated crimson-umber buccal jaw-muscle texture (#240b09).
 * ------------------------------------------------------------------------- */

function paintMuscleMap(ctx, S) {
  const rng = makeRng(0x240b09);
  const bg = ctx.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0.0, '#130504');
  bg.addColorStop(0.5, '#250c09');
  bg.addColorStop(1.0, '#120504');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 84; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = S * (0.03 + rng() * 0.10);
    const roll = rng();
    const c = roll > 0.62 ? { r: 58, g: 18, b: 13 }
      : roll > 0.30 ? { r: 16, g: 5, b: 4 }
        : { r: 42, g: 13, b: 10 };
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rgbCss(c, 0.36));
    g.addColorStop(1, rgbCss(c, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Elastic striated muscle fibers running vertically along V (maxilla -> mandible).
  ctx.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const xBase = rng() * S;
    const bright = rng() > 0.46;
    ctx.strokeStyle = bright
      ? `rgba(${72 + Math.floor(rng() * 26)},${20 + Math.floor(rng() * 12)},${15 + Math.floor(rng() * 10)},${0.24 + rng() * 0.22})`
      : `rgba(${10 + Math.floor(rng() * 10)},${3 + Math.floor(rng() * 4)},${3 + Math.floor(rng() * 4)},${0.44 + rng() * 0.26})`;
    ctx.lineWidth = Math.max(1.2, (S / 512) * (1.2 + rng() * 3.8));
    ctx.beginPath();
    ctx.moveTo(xBase, 0);
    ctx.bezierCurveTo(
      xBase + (rng() - 0.5) * S * 0.05, S * 0.33,
      xBase + (rng() - 0.5) * S * 0.05, S * 0.66,
      xBase + (rng() - 0.5) * S * 0.02, S
    );
    ctx.stroke();
  }

  for (let i = 0; i < 3600; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctx.fillStyle = rng() > 0.74 ? 'rgba(180,104,78,0.05)' : 'rgba(8,3,2,0.14)';
    ctx.fillRect(x, y, 1.8, 1.8);
  }
}

/* ----------------------------------------------------------------------------
 * Fierce Molten-Amber 512x512 iris texture (#E89825, SRGBColorSpace) with
 * razor vertical slit pupil centered at u = 0.25 (+Z of SphereGeometry).
 * ------------------------------------------------------------------------- */

function paintEyeIris(ctx, S) {
  const rng = makeRng(0xe89825);
  const cx = S * 0.25;
  const cy = S * 0.5;
  const R = S * 0.19;

  ctx.fillStyle = '#080402';
  ctx.fillRect(0, 0, S, S);

  const halo = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R * 1.28);
  halo.addColorStop(0.0, '#2a1204');
  halo.addColorStop(1.0, '#080402');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.28, 0, TAU);
  ctx.fill();

  const g = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, R);
  g.addColorStop(0.0, '#fff4b8');
  g.addColorStop(0.26, '#ffcb52');
  g.addColorStop(0.58, '#e89825');
  g.addColorStop(0.84, '#a64d0a');
  g.addColorStop(1.0, '#1c0902');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();

  for (let i = 0; i < 160; i++) {
    const a = rng() * TAU;
    const r0 = R * (0.18 + rng() * 0.24);
    const r1 = R * (0.74 + rng() * 0.22);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,234,152,0.40)' : 'rgba(96,42,6,0.48)';
    ctx.lineWidth = Math.max(1, (S / 512) * (0.8 + rng() * 1.5));
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.strokeStyle = '#180903';
  ctx.lineWidth = S * 0.016;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();

  // Sharp vertical reptilian slit pupil.
  ctx.fillStyle = '#040302';
  ctx.beginPath();
  ctx.moveTo(cx, cy - R * 0.88);
  ctx.quadraticCurveTo(cx + R * 0.16, cy, cx, cy + R * 0.88);
  ctx.quadraticCurveTo(cx - R * 0.16, cy, cx, cy - R * 0.88);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,248,220,0.62)';
  ctx.beginPath();
  ctx.ellipse(cx - R * 0.28, cy - R * 0.28, R * 0.085, R * 0.055, -0.45, 0, TAU);
  ctx.fill();
}

/* ----------------------------------------------------------------------------
 * createScaleTextures(THREE) — 2048x2048 procedural PBR texture set.
 * ------------------------------------------------------------------------- */

function createScaleTextures(THREE) {
  if (typeof document === 'undefined') return null;

  const S = 2048;
  const registry = [];

  function makeTexture(painter, {
    srgb = false,
    repeatX = 1,
    repeatY = 1,
    size = S,
    clamp = false,
  } = {}) {
    let canvas;
    try {
      canvas = document.createElement('canvas');
    } catch (e) {
      return null;
    }
    if (!canvas) return null;
    canvas.width = size;
    canvas.height = size;
    let ctx = null;
    try {
      ctx = canvas.getContext('2d');
    } catch (e) {
      ctx = null;
    }
    if (!ctx) return null;
    try {
      painter(ctx, size);
    } catch (e) {
      return null;
    }
    const tex = new THREE.CanvasTexture(canvas);
    if (clamp) {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    } else {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    if (srgb && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 12;
    tex.needsUpdate = true;
    registry.push(tex);
    return tex;
  }

  // Calibrated repeat factors so irregular polygonal scales read BOLD & ORGANIC,
  // never like fine burlap cloth!
  const scaleAlbedoPrimary = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'albedo', 'primary'),
    { srgb: true, repeatX: 2, repeatY: 2 }
  );
  const scaleAlbedoSecondary = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'albedo', 'secondary'),
    { srgb: true, repeatX: 1, repeatY: 2 }
  );
  const scaleBump = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'bump', 'primary'),
    { repeatX: 2, repeatY: 2 }
  );
  const scaleRoughness = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'rough', 'primary'),
    { repeatX: 2, repeatY: 2 }
  );
  const cranialAlbedo = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'albedo', 'cranial'),
    { srgb: true, repeatX: 1, repeatY: 1 }
  );
  const cranialBump = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'bump', 'cranial'),
    { repeatX: 1, repeatY: 1 }
  );
  const cranialRoughness = makeTexture(
    (ctx, s) => paintScaleMap(ctx, s, 'rough', 'cranial'),
    { repeatX: 1, repeatY: 1 }
  );
  const membraneAlbedo = makeTexture(
    (ctx, s) => paintMembraneMap(ctx, s, 'albedo'),
    { srgb: true, repeatX: 1, repeatY: 1 }
  );
  const membraneBump = makeTexture(
    (ctx, s) => paintMembraneMap(ctx, s, 'bump'),
    { repeatX: 1, repeatY: 1 }
  );
  const muscleAlbedo = makeTexture(
    (ctx, s) => paintMuscleMap(ctx, s),
    { srgb: true, size: 512, repeatX: 1, repeatY: 1 }
  );
  const eyeIris = makeTexture(
    (ctx, s) => paintEyeIris(ctx, s),
    { srgb: true, size: 512, clamp: true }
  );

  const out = {
    scaleAlbedoPrimary,
    scaleAlbedoSecondary,
    scaleBump,
    scaleRoughness,
    cranialAlbedo,
    cranialBump,
    cranialRoughness,
    membraneAlbedo,
    membraneBump,
    muscleAlbedo,
    eyeIris,
    registry,
    scaleAlbedo: scaleAlbedoPrimary,
    scaleRough: scaleRoughness,
  };

  if (!scaleAlbedoPrimary || !scaleAlbedoSecondary || !scaleBump || !scaleRoughness
    || !cranialAlbedo || !cranialBump || !cranialRoughness
    || !membraneAlbedo || !membraneBump || !muscleAlbedo || !eyeIris) {
    for (const t of registry) t.dispose();
    return null;
  }
  return out;
}

/* ----------------------------------------------------------------------------
 * createDragon — main factory (V6 True HBO Cinema-Grade Masterpiece)
 * ------------------------------------------------------------------------- */

export function createDragon(THREE, options = {}) {
  const opts = {
    debugBounds: options.debugBounds === true,
    castShadow: options.castShadow !== false,
    receiveShadow: options.receiveShadow !== false,
    initialPose: typeof options.initialPose === 'string' ? options.initialPose : 'idle',
  };

  const C = VERMITHOR.colors;

  // GPU resource registries for leak-free dispose().
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  function G(geo) { geometries.add(geo); return geo; }
  function M(mat) { materials.add(mat); return mat; }
  function T(tex) { if (tex) textures.add(tex); return tex; }

  const tex = createScaleTextures(THREE);
  if (tex) for (const t of tex.registry) T(t);

  const tmpV = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  /* ------------------------------------------------------------------ *
   * PBR Materials — Hammered Burnished Metallic Bronze, Warm Tan Scutes,
   * Dark Burgundy-Brown Wet Mouth/Tongue, Molten Amber Eyes
   * ------------------------------------------------------------------ */

  const matScale = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : C.primary,
    map: tex ? T(tex.scaleAlbedoPrimary) : null,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.24,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 1.0 : VERMITHOR.roughness,
    metalness: VERMITHOR.metalness,
    envMapIntensity: 1.32,
  }));

  const matSkull = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : C.primary,
    map: tex ? T(tex.cranialAlbedo) : null,
    bumpMap: tex ? T(tex.cranialBump) : null,
    bumpScale: 0.28,
    roughnessMap: tex ? T(tex.cranialRoughness) : null,
    roughness: tex ? 1.0 : VERMITHOR.roughness,
    metalness: VERMITHOR.metalness,
    envMapIntensity: 1.35,
  }));

  const matScaleDark = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xcfb89c : 0x5d4126,
    map: tex ? T(tex.scaleAlbedoPrimary) : null,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.20,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 1.0 : 0.62,
    metalness: 0.35,
    envMapIntensity: 1.15,
  }));

  // True 3D sculpted metallic-bronze osteoderm armor scale material.
  const matOsteoderm = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex ? T(tex.cranialAlbedo) : null,
    bumpMap: tex ? T(tex.cranialBump) : null,
    bumpScale: 0.20,
    roughnessMap: tex ? T(tex.cranialRoughness) : null,
    roughness: tex ? 0.94 : VERMITHOR.roughness,
    metalness: 0.38,
    envMapIntensity: 1.30,
  }));

  // V6 Shared 3D curved fluted bronze dermal thorn material.
  const matThorn = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.11,
    roughness: 0.40,
    metalness: 0.38,
    envMapIntensity: 1.25,
  }));

  // Warm tarnished tan / parchment ventral belly & chest scutes.
  const matAccent = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xd9c09c : C.secondary,
    map: tex ? T(tex.scaleAlbedoSecondary) : null,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.16,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 0.96 : 0.60,
    metalness: 0.30,
    envMapIntensity: 1.10,
  }));

  const matPlate = M(new THREE.MeshStandardMaterial({
    color: C.plate,
    bumpMap: tex ? T(tex.cranialBump) : null,
    bumpScale: 0.16,
    roughnessMap: tex ? T(tex.cranialRoughness) : null,
    roughness: tex ? 0.95 : 0.52,
    metalness: 0.40,
    envMapIntensity: 1.25,
  }));

  const matCrest = M(new THREE.MeshStandardMaterial({
    color: C.crest,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.14,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 0.96 : 0.54,
    metalness: 0.38,
    envMapIntensity: 1.22,
  }));

  const matHorn = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: tex ? T(tex.cranialBump) : null,
    bumpScale: 0.08,
    roughness: 0.44,
    metalness: 0.30,
  }));

  const matClaw = M(new THREE.MeshStandardMaterial({
    color: C.claw,
    roughness: 0.28,
    metalness: 0.44,
  }));

  // Battle-worn ivory-amber fangs (stained root -> ochre enamel -> ivory tip).
  const matTooth = M(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.05,
  }));

  // Dark-plum wet alveolar gums framing the fang roots.
  const matGum = M(new THREE.MeshPhysicalMaterial({
    color: C.gum,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.06,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.26,
  }));

  // Dark wet striated crimson-umber buccal cheek muscles (stays deep dark even under keyLight).
  const matBuccal = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0x6e443e : C.buccal,
    map: tex ? T(tex.muscleAlbedo) : null,
    bumpMap: tex ? T(tex.membraneBump) : null,
    bumpScale: 0.08,
    roughness: 0.60,
    metalness: 0.02,
    clearcoat: 0.24,
    clearcoatRoughness: 0.38,
    side: THREE.DoubleSide,
    emissive: 0x070201,
    emissiveIntensity: 0.04,
  }));

  // Outward-wound hammered bronze snout/brow armor keels.
  const matArmor = M(new THREE.MeshStandardMaterial({
    color: C.armor,
    map: tex ? T(tex.cranialAlbedo) : null,
    bumpMap: tex ? T(tex.cranialBump) : null,
    bumpScale: 0.18,
    roughness: 0.52,
    metalness: 0.38,
  }));

  // Warm tan-bronze anatomical leathery wing membrane with rich subsurface sheen.
  const matMembrane = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0xffffff : C.membrane,
    map: tex ? T(tex.membraneAlbedo) : null,
    bumpMap: tex ? T(tex.membraneBump) : null,
    bumpScale: 0.19,
    roughness: 0.70,
    metalness: 0.05,
    side: THREE.DoubleSide,
    sheen: 0.80,
    sheenColor: new THREE.Color(0xc9823e),
    sheenRoughness: 0.54,
    clearcoat: 0.06,
    clearcoatRoughness: 0.52,
    emissive: 0x362010,
    emissiveIntensity: 0.26,
  }));

  const matEye = M(new THREE.MeshStandardMaterial({
    color: 0x1a0c04,
    emissive: 0xffffff,
    emissiveMap: tex ? T(tex.eyeIris) : null,
    emissiveIntensity: 2.1,
    roughness: 0.16,
    metalness: 0.0,
  }));

  const matCornea = M(new THREE.MeshPhysicalMaterial({
    color: 0xffebd0,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.FrontSide,
  }));

  const matMouth = M(new THREE.MeshPhysicalMaterial({
    color: C.mouth,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.05,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.30,
    clearcoatRoughness: 0.36,
    side: THREE.DoubleSide,
  }));

  // Deep dark burgundy-brown fleshy tongue (zero pink/magenta glare!).
  const matTongue = M(new THREE.MeshPhysicalMaterial({
    color: C.tongue,
    map: tex ? T(tex.muscleAlbedo) : null,
    bumpMap: tex ? T(tex.membraneBump) : null,
    bumpScale: 0.09,
    roughness: 0.44,
    metalness: 0.01,
    clearcoat: 0.20,
    clearcoatRoughness: 0.38,
  }));

  // Deep dark pharyngeal throat tunnel (BackSide interior walls).
  const matPharynx = M(new THREE.MeshStandardMaterial({
    color: 0x140604,
    bumpMap: tex ? T(tex.membraneBump) : null,
    bumpScale: 0.10,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.BackSide,
  }));

  // Recessed internal furnace wall deep inside the rear gullet (BackSide).
  const matThroatCore = M(new THREE.MeshStandardMaterial({
    color: 0x1b0703,
    emissive: C.fire,
    emissiveIntensity: 0.0,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.BackSide,
  }));

  // Ultra-delicate glistening translucent saliva filaments (roar only).
  const matSaliva = M(new THREE.MeshPhysicalMaterial({
    color: 0xffe8d2,
    transparent: true,
    opacity: 0.0,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    depthWrite: false,
    emissive: 0x351406,
    emissiveIntensity: 0.16,
  }));

  const matNostril = M(new THREE.MeshStandardMaterial({
    color: C.nostril,
    roughness: 0.88,
    metalness: 0.0,
  }));

  // Recessed ventral neck furnace-slit embers (signature Dragonmont reveal).
  const matThroatSlit = M(new THREE.MeshStandardMaterial({
    color: 0x260f04,
    emissive: C.fire,
    emissiveIntensity: 0.0,
    roughness: 0.42,
    metalness: 0.0,
  }));

  /* ------------------------------------------------------------------ *
   * Color ramps & anatomical sculpting geometry helpers
   * ------------------------------------------------------------------ */

  const hornDark = new THREE.Color(C.hornBase);
  const hornMid = new THREE.Color(C.hornMid);
  const hornTip = new THREE.Color(C.hornTip);

  function hornColor(t, col) {
    if (t < 0.50) col.copy(hornDark).lerp(hornMid, t / 0.50);
    else col.copy(hornMid).lerp(hornTip, (t - 0.50) / 0.50);
  }

  const _cThornRoot = new THREE.Color(C.thornBase);
  const _cThornMid = new THREE.Color(C.thornMid);
  const _cThornTip = new THREE.Color(C.thornTip);

  function thornColor(t, col) {
    if (t < 0.36) col.copy(_cThornRoot).lerp(_cThornMid, THREE.MathUtils.smoothstep(t, 0.04, 0.36));
    else col.copy(_cThornMid).lerp(_cThornTip, THREE.MathUtils.smoothstep(t, 0.36, 0.88));
  }

  const _cToothRoot = new THREE.Color(C.toothRoot);
  const _cToothMid = new THREE.Color(C.toothMid);
  const _cToothTip = new THREE.Color(C.toothTip);

  // Realistic 3-stage battle-worn ivory-amber fang shading across entire length!
  function toothColor(t, col) {
    if (t < 0.48) col.copy(_cToothRoot).lerp(_cToothMid, THREE.MathUtils.smoothstep(t, 0.06, 0.48));
    else col.copy(_cToothMid).lerp(_cToothTip, THREE.MathUtils.smoothstep(t, 0.48, 0.92));
  }

  function angleDelta(a, target) {
    return Math.atan2(Math.sin(a - target), Math.cos(a - target));
  }

  function sculptedCross(ring, a) {
    const k = ring.sq || 1;
    const c = Math.cos(a);
    const s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), k) * ring.rx;
    let y = Math.sign(s) * Math.pow(Math.abs(s), k) * ring.ry;

    if (ring.flatTop && s > 0) {
      y *= 1 - ring.flatTop * Math.pow(s, 2.1);
    }
    if (ring.ridge) {
      const dTop = angleDelta(a, Math.PI / 2);
      const g = Math.exp(-(dTop / 0.48) * (dTop / 0.48));
      y += ring.ridge * g;
      const dSide = Math.abs(Math.abs(dTop) - 0.58);
      const g2 = Math.exp(-(dSide / 0.34) * (dSide / 0.34));
      x *= 1 - 0.14 * g2;
    }
    if (ring.keel) {
      const dBot = angleDelta(a, -Math.PI / 2);
      const g = Math.exp(-(dBot / 0.44) * (dBot / 0.44));
      y -= ring.keel * g;
    }
    if (ring.rib) {
      const dL = angleDelta(a, Math.PI);
      const dR = angleDelta(a, 0);
      const g = Math.exp(-(dL / 0.58) * (dL / 0.58)) + Math.exp(-(dR / 0.58) * (dR / 0.58));
      x *= 1 + ring.rib * g * 0.5;
    }
    if (ring.scap) {
      const d1 = angleDelta(a, Math.PI * 0.74);
      const d2 = angleDelta(a, Math.PI * 0.26);
      const g = Math.exp(-(d1 / 0.42) * (d1 / 0.42)) + Math.exp(-(d2 / 0.42) * (d2 / 0.42));
      const r = 1 + ring.scap * g * 0.5;
      x *= r;
      y *= r;
    }
    if (ring.brow) {
      const d1 = angleDelta(a, Math.PI * 0.78);
      const d2 = angleDelta(a, Math.PI * 0.22);
      const g = Math.exp(-(d1 * d1) / 0.11) + Math.exp(-(d2 * d2) / 0.11);
      x *= 1 + ring.brow * g * 0.36;
      y += ring.brow * g * 0.28;
    }
    if (ring.eyeRecess) {
      const dL = angleDelta(a, Math.PI - 0.30);
      const dR = angleDelta(a, 0.30);
      const g = Math.exp(-(dL * dL) / 0.085) + Math.exp(-(dR * dR) / 0.085);
      x *= 1 - ring.eyeRecess * g * 0.24;
    }
    if (ring.mouthArch) {
      const dBot = angleDelta(a, -Math.PI * 0.5);
      y += ring.mouthArch * Math.exp(-(dBot * dBot) / 0.28);
    }
    if (ring.mouthTrough) {
      const dTop = angleDelta(a, Math.PI * 0.5);
      y -= ring.mouthTrough * Math.exp(-(dTop * dTop) / 0.28);
    }
    return { x, y };
  }

  function profileAt(rings, z) {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      if ((z >= a.z && z <= b.z) || (z <= a.z && z >= b.z)) {
        const t = (z - a.z) / (b.z - a.z || 1);
        const L = (k, def = 0) => (a[k] !== undefined ? a[k] : def) + ((b[k] !== undefined ? b[k] : def) - (a[k] !== undefined ? a[k] : def)) * t;
        return {
          z,
          cx: L('cx'), cy: L('cy'), rx: L('rx'), ry: L('ry'),
          ridge: L('ridge'), keel: L('keel'), rib: L('rib'), scap: L('scap'),
          flatTop: L('flatTop'), brow: L('brow'), eyeRecess: L('eyeRecess'),
          mouthArch: L('mouthArch'), mouthTrough: L('mouthTrough'),
          sq: L('sq', 1.0),
        };
      }
    }
    const forward = (rings[rings.length - 1].z - rings[0].z) >= 0;
    const edge = (forward ? z <= rings[0].z : z >= rings[0].z) ? rings[0] : rings[rings.length - 1];
    return {
      z: edge.z,
      cx: edge.cx || 0, cy: edge.cy || 0, rx: edge.rx, ry: edge.ry,
      ridge: edge.ridge || 0, keel: edge.keel || 0, rib: edge.rib || 0, scap: edge.scap || 0,
      flatTop: edge.flatTop || 0, brow: edge.brow || 0, eyeRecess: edge.eyeRecess || 0,
      mouthArch: edge.mouthArch || 0, mouthTrough: edge.mouthTrough || 0,
      sq: edge.sq || 1.0,
    };
  }

  function subdivideRings(rings, sub = 2) {
    if (sub <= 1 || rings.length < 2) return rings;
    const out = [];
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      for (let s = 0; s < sub; s++) {
        const t = s / sub;
        out.push(profileAt([a, b], a.z + (b.z - a.z) * t));
      }
    }
    out.push(rings[rings.length - 1]);
    return out;
  }

  /** Lofted sculpted mesh with automatically verified outward triangle winding. */
  function sculptedLoft(rings, radialSegs, capStart, capEnd, uvTile) {
    const rs = radialSegs || 24;
    const positions = [];
    const uvs = [];
    const indices = [];
    const n = rings.length;
    const tile = uvTile || 2;
    const forward = (rings[n - 1].z - rings[0].z) >= 0;

    for (let i = 0; i < n; i++) {
      const r = rings[i];
      const cx = r.cx || 0;
      const cy = r.cy || 0;
      for (let j = 0; j <= rs; j++) {
        const t = j / rs;
        const a = t * TAU;
        const p = sculptedCross(r, a);
        positions.push(cx + p.x, cy + p.y, r.z);
        uvs.push(t * tile, (i / Math.max(1, n - 1)) * tile);
      }
    }
    const stride = rs + 1;
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < rs; j++) {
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
      for (let j = 0; j < rs; j++) {
        if (forward) indices.push(ci, j + 1, j);
        else indices.push(ci, j, j + 1);
      }
    }
    if (capEnd) {
      const rN = rings[n - 1];
      const start = (n - 1) * stride;
      const ci = positions.length / 3;
      positions.push(rN.cx || 0, rN.cy || 0, rN.z);
      uvs.push(0.5, 1);
      for (let j = 0; j < rs; j++) {
        if (forward) indices.push(ci, start + j, start + j + 1);
        else indices.push(ci, start + j + 1, start + j);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return G(geo);
  }

  function sculptedMesh(rings, mat, radialSegs, capStart, capEnd, uvTile) {
    return new THREE.Mesh(sculptedLoft(rings, radialSegs, capStart, capEnd, uvTile), mat);
  }

  /** Seam-safe multi-octave organic craggy vertex displacement along normals. */
  function craggyDisplace(geo, amp, freq = 1.6, seamFade = 0.22, seed = 1.0, axis = 'z') {
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    let minA = Infinity;
    let maxA = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const v = axis === 'y' ? pos.getY(i) : axis === 'x' ? pos.getX(i) : pos.getZ(i);
      if (v < minA) minA = v;
      if (v > maxA) maxA = v;
    }
    const span = Math.max(0.001, maxA - minA);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const v = axis === 'y' ? y : axis === 'x' ? x : z;
      const t = (v - minA) / span;
      const env = THREE.MathUtils.smoothstep(t, 0, seamFade) * THREE.MathUtils.smoothstep(1 - t, 0, seamFade);
      if (env <= 0.001) continue;
      const n1 = Math.sin(x * freq * 1.15 + seed) * Math.cos(z * freq * 0.88 - seed * 0.7) * Math.sin(y * freq * 1.05 + 0.6);
      const n2 = Math.sin(z * freq * 2.35 + y * freq * 1.95 + seed * 1.7) * Math.cos(x * freq * 2.65 - z * freq * 1.45);
      const n3 = Math.abs(Math.sin(x * freq * 4.2 + z * freq * 3.7 + y * freq * 3.1)) * 2.0 - 1.0;
      const disp = (n1 * 0.48 + n2 * 0.34 + n3 * 0.18) * amp * env;
      pos.setXYZ(i, x + norm.getX(i) * disp, y + norm.getY(i) * disp, z + norm.getZ(i) * disp);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /** Tapered tube along CatmullRomCurve3 with verified outward winding & fluting. */
  function tubeAlongCurve(
    points,
    radiusFn,
    tubularSegs,
    radialSegs,
    colorFn,
    capStart,
    capEnd,
    fluteAmp = 0.0,
    fluteFreq = 5,
    uvScale = 2.0
  ) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone()), false, 'catmullrom', 0.5);
    const tub = tubularSegs || 10;
    const rad = radialSegs || 8;
    const frames = curve.computeFrenetFrames(tub, false);
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const col = new THREE.Color();
    for (let i = 0; i <= tub; i++) {
      const t = i / tub;
      const P = curve.getPoint(t);
      const baseR = Math.max(0.001, radiusFn(t));
      const N = frames.normals[i];
      const B = frames.binormals[i];
      if (colorFn) colorFn(t, col);
      for (let j = 0; j <= rad; j++) {
        const ang = (j / rad) * TAU;
        const flute = fluteAmp > 0
          ? (1 + fluteAmp * Math.cos(ang * fluteFreq + t * 2.2) * (1 - 0.45 * t))
          : 1.0;
        const r = baseR * flute;
        const cx = Math.cos(ang);
        const sy = Math.sin(ang);
        positions.push(
          P.x + (N.x * cx + B.x * sy) * r,
          P.y + (N.y * cx + B.y * sy) * r,
          P.z + (N.z * cx + B.z * sy) * r
        );
        uvs.push(t * uvScale, (j / rad) * uvScale);
        if (colorFn) colors.push(col.r, col.g, col.b);
      }
    }
    const stride = rad + 1;
    for (let i = 0; i < tub; i++) {
      for (let j = 0; j < rad; j++) {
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
      if (colorFn) {
        colorFn(0, col);
        colors.push(col.r, col.g, col.b);
      }
      for (let j = 0; j < rad; j++) indices.push(ci, j + 1, j);
    }
    if (capEnd) {
      const P1 = curve.getPoint(1);
      const start = tub * stride;
      const ci = positions.length / 3;
      positions.push(P1.x, P1.y, P1.z);
      uvs.push(1, 0);
      if (colorFn) {
        colorFn(1, col);
        colors.push(col.r, col.g, col.b);
      }
      for (let j = 0; j < rad; j++) indices.push(ci, start + j, start + j + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return G(geo);
  }

  /** Solid 3D beveled diamond-section backward-swept dorsal crest blade (outward winding). */
  function crestBlade(len, width, sweep, segs) {
    const seg = segs || 6;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const cy = len * t;
      const cz = -sweep * t * t;
      const halfL = width * Math.pow(1 - t, 1.05) + 0.015;
      const thick = width * 0.28 * (1 - t * 0.85) + 0.012;
      const pts = [
        [0, cy, cz + halfL * 0.55],
        [thick, cy, cz],
        [0, cy, cz - halfL * 1.10],
        [-thick, cy, cz],
        [0, cy, cz + halfL * 0.55],
      ];
      for (let j = 0; j < 5; j++) {
        positions.push(pts[j][0], pts[j][1], pts[j][2]);
        uvs.push(j / 4, t);
      }
    }
    for (let i = 0; i < seg; i++) {
      for (let j = 0; j < 4; j++) {
        const a = i * 5 + j;
        const b = a + 5;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return G(geo);
  }

  /** Curved chevron ventral scute / armor shell (outward dome faces +Y). */
  function scuteGeometry(w, h, len, su, sv) {
    const segU = su || 6;
    const segV = sv || 4;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const across = 2 * u - 1;
        const dome = h * Math.pow(Math.max(0, Math.cos(across * Math.PI * 0.5)), 1.3) * (1 - 0.25 * v);
        const chevron = h * 0.75 * (1 - Math.abs(across)) * v;
        positions.push(across * w * 0.5 * (1 - 0.18 * v), dome, v * len + chevron);
        uvs.push(u, v);
      }
    }
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * (segU + 1) + iu;
        const b = a + segU + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return G(geo);
  }

  const coneGeo = new THREE.ConeGeometry(1, 1, 10, 1, false);
  coneGeo.translate(0, 0.5, 0);
  G(coneGeo);

  const bossGeo = new THREE.SphereGeometry(1, 12, 8);
  G(bossGeo);

  const footPadGeo = new THREE.SphereGeometry(1, 14, 10);
  G(footPadGeo);

  function spikeMesh(basePos, dir, r, h, mat) {
    const m = new THREE.Mesh(coneGeo, mat);
    const d = dir.clone().normalize();
    m.position.copy(basePos);
    m.quaternion.setFromUnitVectors(UP, d);
    m.scale.set(r, h, r);
    return m;
  }

  function bossMesh(pos, sx, sy, sz, mat, rot) {
    const m = new THREE.Mesh(bossGeo, mat);
    m.position.copy(pos);
    m.scale.set(sx, sy, sz);
    if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    return m;
  }

  // Outward-wound angular faceted bronze armor keels.
  const armorKeelGeo = (() => {
    const kz = [0.0, -0.34, -0.68, -1.0];
    const kw = [0.50, 0.41, 0.24, 0.012];
    const kh = [1.0, 0.82, 0.45, 0.03];
    const secs = [];
    for (let i = 0; i < kz.length; i++) {
      secs.push({
        L: [-kw[i], 0, kz[i]],
        R: [kw[i], 0, kz[i]],
        K: [0, kh[i], kz[i]],
      });
    }
    const pos = [];
    const uvs = [];
    const pushV = (p) => {
      pos.push(p[0], p[1], p[2]);
      uvs.push(p[0] + 0.5, -p[2]);
    };
    const tri = (a, b, c) => { pushV(a); pushV(b); pushV(c); };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const s0 = secs[0];
    const sN = secs[secs.length - 1];
    tri(s0.L, s0.R, s0.K);
    for (let i = 0; i < secs.length - 1; i++) {
      const a = secs[i];
      const b = secs[i + 1];
      quad(a.L, a.K, b.K, b.L);
      quad(a.R, b.R, b.K, a.K);
      quad(a.L, b.L, b.R, a.R);
    }
    tri(sN.L, sN.K, sN.R);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return G(geo);
  })();

  function keelMesh(pos, width, height, length, rot) {
    const m = new THREE.Mesh(armorKeelGeo, matArmor);
    m.position.copy(pos);
    m.scale.set(width, height, length);
    if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    return m;
  }

  /* ------------------------------------------------------------------ *
   * 3D Beveled Bronze Osteoderm Scale Instancing + 3D Fluted Bronze
   * Dermal Thorn Instancing Engine (60 FPS via THREE.InstancedMesh)
   * ------------------------------------------------------------------ */

  const osteoScaleGeo = (() => {
    const sections = [
      { z: -1.00, w: 0.030, h: 0.030 },
      { z: -0.66, w: 0.270, h: 0.240 },
      { z: -0.32, w: 0.460, h: 0.420 },
      { z: 0.00, w: 0.330, h: 0.280 },
    ];
    const RAD = 6;
    const ringPoints = (s) => [
      [s.w, -0.040],
      [s.w * 0.78, s.h * 0.36],
      [0, s.h],
      [-s.w * 0.78, s.h * 0.36],
      [-s.w, -0.040],
      [0, -0.120],
    ];
    const positions = [];
    const uvs = [];
    const indices = [];
    const stride = RAD + 1;
    for (let i = 0; i < sections.length; i++) {
      const rp = ringPoints(sections[i]);
      for (let j = 0; j <= RAD; j++) {
        const p = rp[j % RAD];
        positions.push(p[0], p[1], sections[i].z);
        uvs.push(p[0] * 0.9 + 0.5, (sections[i].z + 1) * 0.5);
      }
    }
    for (let i = 0; i < sections.length - 1; i++) {
      for (let j = 0; j < RAD; j++) {
        const a = i * stride + j;
        const b = a + stride;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const r0 = sections[0];
    const ci0 = positions.length / 3;
    positions.push(0, 0.0, r0.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < RAD; j++) indices.push(ci0, j + 1, j);
    const rN = sections[sections.length - 1];
    const base = (sections.length - 1) * stride;
    const ciN = positions.length / 3;
    positions.push(0, 0.0, rN.z);
    uvs.push(0.5, 1);
    for (let j = 0; j < RAD; j++) indices.push(ciN, base + j, base + j + 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return G(geo);
  })();

  // Rugged, broad-based, aggressively swept-back fluted 3D bronze dermal thorn (45 tris/instance).
  const thornUnitGeo = tubeAlongCurve([
    new THREE.Vector3(0, -0.22, 0.10),
    new THREE.Vector3(0, 0.24, -0.10),
    new THREE.Vector3(0, 0.62, -0.46),
    new THREE.Vector3(0, 0.90, -0.94),
  ], (t) => 0.42 * Math.pow(1 - t, 0.84) * (1 + 0.20 * Math.exp(-t * 6)) + 0.014, 4, 5, thornColor, false, true, 0.10, 3);

  const OSTEO_TINTS = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xebd0a8),
    new THREE.Color(0xc8a178),
    new THREE.Color(0xdcb98f),
  ];

  const THORN_TINTS = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xf0d6ae),
    new THREE.Color(0xd2b692),
    new THREE.Color(0xac9276),
  ];

  const thornRng = makeRng(0x74a5b2e);
  const osteoTintRng = makeRng(0xb802a1);
  const _scX = new THREE.Vector3();
  const _scY = new THREE.Vector3();
  const _scZ = new THREE.Vector3();
  const _scFwd = new THREE.Vector3();
  const _scBasis = new THREE.Matrix4();
  const _scDummy = new THREE.Object3D();
  const _tQ = new THREE.Quaternion();
  const _tQ1 = new THREE.Quaternion();
  const _tQ2 = new THREE.Quaternion();
  const _tS = new THREE.Vector3();
  const _tC = new THREE.Color();
  const _tYAxis = new THREE.Vector3(0, 1, 0);
  const _tXAxis = new THREE.Vector3(1, 0, 0);

  const _lfA = new THREE.Vector3();
  const _lfB = new THREE.Vector3();
  const _lfC = new THREE.Vector3();
  const _lfD = new THREE.Vector3();
  const _lfTA = new THREE.Vector3();
  const _lfTZ = new THREE.Vector3();

  function loftSurfaceFrame(rings, z, angle) {
    const forward = (rings[rings.length - 1].z - rings[0].z) >= 0;
    const zLo = Math.min(rings[0].z, rings[rings.length - 1].z) + 0.02;
    const zHi = Math.max(rings[0].z, rings[rings.length - 1].z) - 0.02;
    const zc = Math.min(zHi, Math.max(zLo, z));
    const epsZ = Math.min(0.07, (zHi - zLo) * 0.22);
    const epsA = 0.038;
    const evalAt = (zz, aa, out) => {
      const tr = profileAt(rings, zz);
      const p = sculptedCross(tr, aa);
      return out.set((tr.cx || 0) + p.x, (tr.cy || 0) + p.y, zz);
    };
    const pos = evalAt(zc, angle, new THREE.Vector3());
    evalAt(zc, angle + epsA, _lfA);
    evalAt(zc, angle - epsA, _lfB);
    evalAt(Math.min(zHi, zc + epsZ), angle, _lfC);
    evalAt(Math.max(zLo, zc - epsZ), angle, _lfD);
    _lfTA.subVectors(_lfA, _lfB).normalize();
    _lfTZ.subVectors(_lfC, _lfD).normalize();
    const normal = new THREE.Vector3().crossVectors(_lfTA, _lfTZ).normalize();
    return { pos, normal, tangentZ: _lfTZ.clone(), forward };
  }

  function addOsteodermInstances(parent, defs, name, material) {
    if (!defs.length) return null;
    const inst = new THREE.InstancedMesh(osteoScaleGeo, material || matOsteoderm, defs.length);
    inst.name = name;
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      _scY.copy(d.normal);
      if (_scY.lengthSq() < 1e-8) _scY.set(0, 1, 0);
      _scY.normalize();
      _scFwd.copy(d.forward || _scZ.set(0, 0, 1));
      _scFwd.addScaledVector(_scY, -_scFwd.dot(_scY));
      if (_scFwd.lengthSq() < 1e-5) {
        _scFwd.set(1, 0, 0);
        _scFwd.addScaledVector(_scY, -_scFwd.dot(_scY));
      }
      _scFwd.normalize();
      _scZ.copy(_scFwd);
      _scX.crossVectors(_scY, _scZ).normalize();
      _scBasis.makeBasis(_scX, _scY, _scZ);
      _scDummy.position.copy(d.pos).addScaledVector(_scY, -0.025);
      _scDummy.quaternion.setFromRotationMatrix(_scBasis);
      _scDummy.scale.set(d.width, d.height, d.length);
      _scDummy.updateMatrix();
      inst.setMatrixAt(i, _scDummy.matrix);
      const tint = OSTEO_TINTS[Math.floor(osteoTintRng() * OSTEO_TINTS.length)];
      _tC.copy(tint).offsetHSL(0, (osteoTintRng() - 0.5) * 0.05, (osteoTintRng() - 0.5) * 0.06);
      inst.setColorAt(i, _tC);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    parent.add(inst);
    return inst;
  }

  function createInstancedThorns(parent, name, entries) {
    if (!entries.length) return null;
    const im = new THREE.InstancedMesh(thornUnitGeo, matThorn, entries.length);
    im.name = name;
    for (let i = 0; i < entries.length; i++) {
      im.setMatrixAt(i, entries[i].mat);
      im.setColorAt(i, entries[i].col);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
    return im;
  }

  function makeLoftThornEntry(rings, z, angle, baseW, height, yawJit = 0.22, tiltBack = 0.28, colBias = -1) {
    const fr = loftSurfaceFrame(rings, z, angle);
    _scY.copy(fr.normal).normalize();
    _scZ.copy(fr.tangentZ);
    _scZ.addScaledVector(_scY, -_scZ.dot(_scY));
    if (_scZ.lengthSq() < 1e-5) _scZ.set(0, 0, 1);
    else _scZ.normalize();
    _scX.crossVectors(_scY, _scZ).normalize();
    _scZ.crossVectors(_scX, _scY).normalize();
    _scBasis.makeBasis(_scX, _scY, _scZ);
    _tQ.setFromRotationMatrix(_scBasis);
    _tQ1.setFromAxisAngle(_tYAxis, (thornRng() - 0.5) * yawJit);
    _tQ2.setFromAxisAngle(_tXAxis, -tiltBack + (thornRng() - 0.5) * 0.14);
    _tQ.multiply(_tQ1).multiply(_tQ2);

    const pos = fr.pos.clone().addScaledVector(_scY, -height * 0.06);
    const mat = new THREE.Matrix4().compose(pos, _tQ, _tS.set(baseW, height, baseW * 1.15));
    const idx = colBias >= 0 ? colBias : Math.floor(thornRng() * THORN_TINTS.length);
    const col = _tC.copy(THORN_TINTS[idx]).offsetHSL(0, (thornRng() - 0.5) * 0.05, (thornRng() - 0.5) * 0.06).clone();
    return { mat, col };
  }

  function makeCurveThornEntry(pos, normal, sweepForwardDir, baseW, height, tiltBack = 0.24, colBias = -1) {
    _scY.copy(normal).normalize();
    _scZ.copy(sweepForwardDir).normalize();
    _scX.crossVectors(_scY, _scZ);
    if (_scX.lengthSq() < 1e-4) _scX.set(1, 0, 0);
    else _scX.normalize();
    _scZ.crossVectors(_scX, _scY).normalize();
    _scBasis.makeBasis(_scX, _scY, _scZ);
    _tQ.setFromRotationMatrix(_scBasis);
    _tQ1.setFromAxisAngle(_tYAxis, (thornRng() - 0.5) * 0.24);
    _tQ2.setFromAxisAngle(_tXAxis, -tiltBack + (thornRng() - 0.5) * 0.14);
    _tQ.multiply(_tQ1).multiply(_tQ2);

    const p = pos.clone().addScaledVector(_scY, -height * 0.07);
    const mat = new THREE.Matrix4().compose(p, _tQ, _tS.set(baseW, height, baseW * 1.15));
    const idx = colBias >= 0 ? colBias : Math.floor(thornRng() * THORN_TINTS.length);
    const col = _tC.copy(THORN_TINTS[idx]).offsetHSL(0, (thornRng() - 0.5) * 0.05, (thornRng() - 0.5) * 0.06).clone();
    return { mat, col };
  }

  /* ------------------------------------------------------------------ *
   * Scene graph skeleton (contract pivots)
   * ------------------------------------------------------------------ */

  const group = new THREE.Group();
  group.name = 'vermithor_root';

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'bodyPivot';
  group.add(bodyPivot);

  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'torsoGroup';
  bodyPivot.add(torsoGroup);

  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = 'pelvisGroup';
  pelvisGroup.position.set(0, 12.45, TORSO_REAR_Z);
  torsoGroup.add(pelvisGroup);

  const tailRoot = new THREE.Group();
  tailRoot.name = 'tailRoot';
  tailRoot.position.set(0, -0.05, 0);
  pelvisGroup.add(tailRoot);

  const NECK_ROOT_Y = 14.35;
  const NECK_ROOT_Z = 14.65;
  const neckRoot = new THREE.Group();
  neckRoot.name = 'neckRoot';
  neckRoot.position.set(0, NECK_ROOT_Y, NECK_ROOT_Z);
  torsoGroup.add(neckRoot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.name = 'leftWingPivot';
  leftWingPivot.position.set(-SHOULDER_X, SHOULDER_Y, SHOULDER_Z);
  torsoGroup.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.name = 'rightWingPivot';
  rightWingPivot.position.set(SHOULDER_X, SHOULDER_Y, SHOULDER_Z);
  torsoGroup.add(rightWingPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.name = 'leftLegPivot';
  leftLegPivot.position.set(-3.45, BODY_HIP_Y, -2.5);
  bodyPivot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.name = 'rightLegPivot';
  rightLegPivot.position.set(3.45, BODY_HIP_Y, -2.5);
  bodyPivot.add(rightLegPivot);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';

  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';

  /* ------------------------------------------------------------------ *
   * Debug scale box — [130.0, 21.5, 78.0] centered X/Z, bottom y = 0
   * ------------------------------------------------------------------ */

  if (opts.debugBounds) {
    const boxGeo = new THREE.BoxGeometry(VERMITHOR.wingspan_m, VERMITHOR.height_m, VERMITHOR.length_m);
    const edges = G(new THREE.EdgesGeometry(boxGeo));
    boxGeo.dispose();
    const boundsMat = M(new THREE.LineBasicMaterial({
      color: 0x8affc0,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }));
    const bounds = new THREE.LineSegments(edges, boundsMat);
    bounds.name = 'debugBounds';
    bounds.position.set(0, VERMITHOR.height_m / 2, 0);
    bounds.userData.noShadow = true;
    group.add(bounds);
  }

  /* ==================================================================== *
   * PHASE 1 — ATHLETIC DEEP-CHESTED TORSO (ZERO BARREL HOOPS!),
   *           MASSIVE MUSCULAR HIND LEGS (y = 0.00m EXACT), 12-SEG TAIL
   * ==================================================================== */

  // Deep-chested heavyweight war-dragon torso: massive broad shoulders & deep
  // predatory chest tapering naturally through an athletic waist into powerful
  // muscular hips (ZERO barrel belly!), rising seamlessly to neckRoot!
  const TORSO_RINGS = [
    { z: TORSO_REAR_Z, cy: 12.40, rx: 2.65, ry: 2.75, ridge: 0.40, keel: 0.16, rib: 0.08, sq: 0.96 },
    { z: -4.10, cy: 12.66, rx: 3.32, ry: 3.34, ridge: 0.48, keel: 0.22, rib: 0.14, sq: 0.95 }, // muscular pelvic hip flare
    { z: -2.50, cy: 12.92, rx: 3.86, ry: 3.74, ridge: 0.54, keel: 0.26, rib: 0.18, sq: 0.94 }, // hip cradle
    { z: -0.60, cy: 13.18, rx: 3.92, ry: 3.68, ridge: 0.56, keel: 0.28, rib: 0.20, scap: 0.14, sq: 0.93 }, // athletic waist tuck!
    { z: 1.50, cy: 13.28, rx: 4.32, ry: 4.18, ridge: 0.62, keel: 0.36, rib: 0.26, scap: 0.32, sq: 0.92 },
    { z: 3.60, cy: 13.36, rx: 4.94, ry: 4.78, ridge: 0.68, keel: 0.46, rib: 0.34, scap: 0.54, sq: 0.91 },
    { z: 5.60, cy: 13.42, rx: 5.42, ry: 5.18, ridge: 0.72, keel: 0.54, rib: 0.38, scap: 0.74, sq: 0.90 }, // broad war-dragon chest
    { z: 7.40, cy: 13.46, rx: 5.45, ry: 5.10, ridge: 0.70, keel: 0.52, rib: 0.36, scap: 0.76, sq: 0.90 },
    { z: 9.20, cy: 13.56, rx: 4.96, ry: 4.66, ridge: 0.64, keel: 0.42, rib: 0.28, scap: 0.62, sq: 0.92 },
    { z: 11.00, cy: 13.76, rx: 4.24, ry: 4.02, ridge: 0.56, keel: 0.32, rib: 0.20, scap: 0.40, sq: 0.93 },
    { z: 12.60, cy: 14.02, rx: 3.54, ry: 3.44, ridge: 0.50, keel: 0.24, rib: 0.15, scap: 0.20, sq: 0.95 },
    { z: 13.80, cy: 14.22, rx: 3.04, ry: 3.00, ridge: 0.46, keel: 0.18, rib: 0.12, scap: 0.08, sq: 0.96 },
    { z: NECK_ROOT_Z, cy: NECK_ROOT_Y, rx: 2.75, ry: 2.78, ridge: 0.44, keel: 0.16, rib: 0.12, sq: 0.96 }, // exact 1:1 mate w/ neckRoot!
    { z: 15.22, cy: NECK_ROOT_Y + 0.06, rx: 2.46, ry: 2.50, ridge: 0.36, keel: 0.12, rib: 0.08, sq: 0.98 }, // tucked inside neckSegment0!
  ];

  const torsoGeo = craggyDisplace(
    sculptedLoft(subdivideRings(TORSO_RINGS, 2), 40, true, false, 2),
    0.16, 1.02, 0.18, 1.7, 'z'
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, matScale);
  torsoMesh.name = 'torso';
  torsoGroup.add(torsoMesh);

  // Broad, sweeping, organic diagonal flank musculature (NO vertical barrel hoops!):
  // pectoralis downstroke, latissimus dorsi flight fan, diagonal external obliques,
  // clavicular/trapezius neck fairings, and massive pelvic gluteal bridges!
  for (const s of [-1, 1]) {
    // 1) Clavicular chest-to-neck fairing (flush anterior sweep)
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 2.10, 11.35, 10.60),
        new THREE.Vector3(s * 2.08, 12.35, 12.65),
        new THREE.Vector3(s * 1.76, 13.20, 14.55),
      ], (t) => 0.56 * Math.sin(t * Math.PI) + 0.16, 14, 10, null, true, true),
      matScale
    ));
    // 2) Dorsal trapezius crest sweeping from shoulders into neck base
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 2.85, 17.42, 8.80),
        new THREE.Vector3(s * 2.08, 17.12, 11.90),
        new THREE.Vector3(s * 1.38, 16.56, 14.55),
      ], (t) => 0.70 * Math.sin(t * Math.PI) + 0.18, 14, 10, null, true, true),
      matScale
    ));
    // 3) Sweeping diagonal latissimus dorsi flight-upstroke muscle fan (mid-flank -> wing shoulder!)
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 3.10, 13.65, -1.20),
        new THREE.Vector3(s * 4.25, 14.85, 2.20),
        new THREE.Vector3(s * 5.05, 16.15, 5.45),
      ], (t) => 0.96 * Math.sin(t * Math.PI * 0.88 + 0.14) + 0.30, 16, 12, null, true, true),
      matScale
    ));
    // 4) Broad diagonal external oblique / serratus flank muscle sweep (replaces vertical hoops!)
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 3.35, 13.00, -2.80),
        new THREE.Vector3(s * 3.85, 11.75, 1.40),
        new THREE.Vector3(s * 4.15, 10.65, 5.60),
      ], (t) => 0.82 * Math.sin(t * Math.PI) + 0.24, 16, 11, null, true, true),
      matScaleDark
    ));
    // 5) Powerful pelvic iliac & gluteal muscle mound seamlessly cradling the massive haunch!
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 2.40, 14.45, -0.80),
        new THREE.Vector3(s * 3.55, 13.35, -2.65),
        new THREE.Vector3(s * 2.65, 12.50, -5.20),
      ], (t) => 1.05 * Math.sin(t * Math.PI) + 0.32, 14, 12, null, true, true),
      matScale
    ));
  }

  // Ventral sternal-throat keel fairing blending sternum into lower throat cleanly.
  torsoGroup.add(new THREE.Mesh(
    tubeAlongCurve([
      new THREE.Vector3(0, 9.10, 9.40),
      new THREE.Vector3(0, 10.35, 12.10),
      new THREE.Vector3(0, 11.68, 14.60),
    ], (t) => 0.56 * Math.sin(t * Math.PI) + 0.22, 14, 10, null, true, true),
    matScaleDark
  ));

  // Sleek muscular chest keel ridge (tucked flush into sternum, warm parchment-bronze).
  torsoGroup.add(sculptedMesh([
    { z: 3.2, cy: 8.65, rx: 0.44, ry: 0.44, sq: 1.0 },
    { z: 5.4, cy: 8.38, rx: 0.80, ry: 0.56, sq: 1.0 },
    { z: 7.6, cy: 8.55, rx: 0.86, ry: 0.56, sq: 1.0 },
    { z: 10.0, cy: 9.42, rx: 0.64, ry: 0.44, sq: 1.0 },
    { z: 12.4, cy: 10.68, rx: 0.38, ry: 0.32, sq: 1.0 },
  ], matAccent, 16, true, true, 1.5));

  // Deep pectoralis flight-downstroke muscle bundles bridging sternum to wing humerus.
  const pectoralMuscles = new THREE.Group();
  pectoralMuscles.name = 'pectoralMuscles';
  torsoGroup.add(pectoralMuscles);
  for (const s of [-1, 1]) {
    const bandDefs = [
      [
        new THREE.Vector3(s * 0.60, 8.20, 5.6),
        new THREE.Vector3(s * 1.80, 9.55, 5.9),
        new THREE.Vector3(s * 3.15, 11.55, 6.05),
        new THREE.Vector3(s * 4.65, 14.25, 6.05),
        new THREE.Vector3(s * 5.25, 16.05, 6.15),
      ],
      [
        new THREE.Vector3(s * 0.70, 9.10, 8.6),
        new THREE.Vector3(s * 1.98, 10.45, 8.0),
        new THREE.Vector3(s * 3.25, 12.35, 7.35),
        new THREE.Vector3(s * 4.65, 14.50, 6.85),
        new THREE.Vector3(s * 5.15, 16.15, 6.35),
      ],
    ];
    for (let b = 0; b < bandDefs.length; b++) {
      const band = new THREE.Mesh(
        tubeAlongCurve(
          bandDefs[b],
          (t) => 0.86 * (1 - 0.32 * t) + 0.46 * Math.sin(t * Math.PI) * (b === 0 ? 1 : 0.86),
          16, 12, null, true, true
        ),
        b === 0 ? matScale : matScaleDark
      );
      band.name = 'pectoralMuscle_' + (s < 0 ? 'L' : 'R') + '_' + b;
      pectoralMuscles.add(band);
    }
  }

  // 4 sleek overlapping beveled hammered-bronze shoulder pauldrons hugged tightly to deltoid.
  for (const s of [-1, 1]) {
    const pauldronGroup = new THREE.Group();
    pauldronGroup.name = 'shoulderPauldrons_' + (s < 0 ? 'L' : 'R');
    torsoGroup.add(pauldronGroup);
    for (let k = 0; k < 4; k++) {
      const zStart = 3.65 + k * 1.48;
      const w = 2.75 - k * 0.16;
      const h = 0.36;
      const len = 2.15 - k * 0.06;
      const plate = new THREE.Mesh(scuteGeometry(w, h, len, 10, 6), k % 2 === 0 ? matScaleDark : matSkull);
      plate.name = 'shoulderPauldron_' + (s < 0 ? 'L' : 'R') + '_' + k;
      plate.position.set(s * (3.72 - k * 0.16), 17.34 - k * 0.06, zStart - 0.25);
      plate.rotation.set(0.05 - k * 0.03, s * 0.10, -s * (0.52 + k * 0.025));
      pauldronGroup.add(plate);

      const bossPos = new THREE.Vector3(
        s * (3.72 - k * 0.08),
        17.66 - k * 0.07,
        zStart + len * 0.44
      );
      pauldronGroup.add(bossMesh(bossPos, 0.38, 0.20, 0.50, matPlate, [0.1, s * 0.2, -s * 0.5]));
    }
  }

  // 18 warm tarnished tan-parchment chevron ventral armor scutes tucked tightly to ventral keel.
  for (let i = 0; i < 18; i++) {
    const z = -4.75 + (i / 17) * 18.6;
    const tr = profileAt(TORSO_RINGS, z);
    const w = Math.max(1.65, tr.rx * 1.38);
    const scute = new THREE.Mesh(scuteGeometry(w, 0.24, 1.04, 10, 6), matAccent);
    scute.name = 'bellyScute' + i;
    scute.position.set(0, tr.cy - tr.ry - (tr.keel || 0) * 0.24 + 0.24, z - 0.45);
    scute.rotation.x = Math.PI + (z > 8.5 ? -0.26 : 0);
    torsoGroup.add(scute);
  }

  // Heavy 3D beveled dorsal spine crest blades along the back.
  {
    const dorsalCount = 26;
    for (let i = 0; i < dorsalCount; i++) {
      const t = i / (dorsalCount - 1);
      const z = -5.10 + t * 19.3;
      const tr = profileAt(TORSO_RINGS, z);
      const topY = tr.cy + tr.ry + (tr.ridge || 0) * 0.85;
      const h = (0.98 + 1.06 * Math.sin(t * Math.PI)) * (i % 2 === 0 ? 1.0 : 0.84);
      const blade = new THREE.Mesh(crestBlade(h, 0.44, 0.74, 5), i % 2 === 0 ? matPlate : matCrest);
      blade.position.set(0, topY - 0.16, z);
      torsoGroup.add(blade);
    }
  }

  // Heavy shoulder osteoderm spikes.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const z = 3.8 + k * 2.4;
      const tr = profileAt(TORSO_RINGS, z);
      const base = new THREE.Vector3(s * (tr.rx * 0.68), tr.cy + tr.ry * 0.48 - k * 0.12, z);
      torsoGroup.add(spikeMesh(base, new THREE.Vector3(s * 0.88, 0.38, -0.28), 0.44, 1.02 - k * 0.12, matPlate));
    }
  }

  // V6 CRAGGY 3D BRONZE DERMAL THORNS ON TORSO, SHOULDERS, FLANKS & PELVIS (~360 instances).
  {
    const torsoThornEntries = [];
    const flankDorsalAngs = [0.22, -0.22, 0.54, -0.54];
    for (let rz = -5.1; rz <= 14.0; rz += 0.60) {
      const p = profileAt(TORSO_RINGS, rz);
      for (let ai = 0; ai < flankDorsalAngs.length; ai++) {
        const aOff = flankDorsalAngs[ai];
        const zJit = rz + (ai % 2) * 0.26 + (thornRng() - 0.5) * 0.16;
        if (zJit < -5.2 || zJit > 14.2) continue;
        const ang = Math.PI * 0.5 + aOff + (thornRng() - 0.5) * 0.08;
        const inner = Math.abs(aOff) < 0.34;
        const h = (inner ? 0.80 : 0.56) * (0.78 + thornRng() * 0.40) * (0.68 + 0.36 * (p.rx / 5.4));
        torsoThornEntries.push(makeLoftThornEntry(
          TORSO_RINGS, zJit, ang, h * 0.40, h, 0.22, inner ? 0.34 : 0.40, inner ? 1 : -1
        ));
      }
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 40; k++) {
        const frac = k / 39;
        const rz = 1.6 + frac * 10.6;
        const tier = k % 3;
        const ang = s > 0
          ? (0.42 + tier * 0.26 + (thornRng() - 0.5) * 0.10)
          : (Math.PI - 0.42 - tier * 0.26 + (thornRng() - 0.5) * 0.10);
        const h = (0.52 + 0.42 * Math.sin(frac * Math.PI)) * (0.78 + thornRng() * 0.40);
        torsoThornEntries.push(makeLoftThornEntry(TORSO_RINGS, rz, ang, h * 0.40, h, 0.26, 0.38, k % 2));
      }
      for (let r = 0; r < 52; r++) {
        const frac = r / 51;
        const rz = -5.1 + frac * 16.5;
        const row = r % 3;
        const ang = s > 0
          ? (-0.34 + row * 0.30 + (thornRng() - 0.5) * 0.10)
          : (Math.PI + 0.34 - row * 0.30 + (thornRng() - 0.5) * 0.10);
        const hipBoost = (rz < -1.0 && rz > -5.1) ? 1.40 : 1.0;
        const h = (0.36 + thornRng() * 0.26) * hipBoost;
        torsoThornEntries.push(makeLoftThornEntry(TORSO_RINGS, rz, ang, h * 0.42, h, 0.28, 0.40, 2));
      }
    }
    createInstancedThorns(torsoGroup, 'torsoThorns', torsoThornEntries);
  }

  /* -- TWO MASSIVE, HEAVILY-MUSCLED DIGITIGRADE HIND LEGS (1.55x thickened! y = 0.00m EXACT) -- */
  const legPivots = [];
  function buildLeg(side) {
    const pivot = side < 0 ? leftLegPivot : rightLegPivot;
    const sideNameLeg = side < 0 ? 'L' : 'R';

    const hip = new THREE.Vector3(0, 0.30, 0.10);
    const knee = new THREE.Vector3(side * 1.15, -4.35, 2.15);
    const ankle = new THREE.Vector3(side * 1.05, -8.50, -1.25);
    const foot = new THREE.Vector3(side * 1.05, -10.95, 0.55);
    const talonY = -BODY_HIP_Y;

    // 1) Colossal sculpted haunch / quadriceps-femur powerhouse (1.55x thicker!).
    const haunchMid = hip.clone().lerp(knee, 0.46);
    haunchMid.x += side * 0.48;
    haunchMid.z += 0.36;
    const haunchPts = [hip, haunchMid, knee];
    const haunchGeo = craggyDisplace(
      tubeAlongCurve(haunchPts, (t) => 2.28 * (1 - 0.38 * t) + 0.62 * Math.sin(t * Math.PI), 20, 18, null, true, true),
      0.11, 1.45, 0.22, side > 0 ? 2.4 : 5.7, 'y'
    );
    pivot.add(new THREE.Mesh(haunchGeo, matScale));

    // 2) Bulging rear hamstring & gluteal haunch mass blending seamlessly into pelvis!
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        hip.clone().add(new THREE.Vector3(-side * 0.25, 0.45, -0.95)),
        hip.clone().lerp(knee, 0.42).add(new THREE.Vector3(side * 0.35, -0.15, -1.10)),
        knee.clone().add(new THREE.Vector3(0, -0.25, -0.65)),
      ], (t) => 1.38 * Math.sin(t * Math.PI * 0.88 + 0.14) + 0.58, 16, 14, null, true, true),
      matScaleDark
    ));

    // 3) Heavy sculpted anterior quadriceps armor ridge (flush with thigh contour, zero protruding flaps!).
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        hip.clone().add(new THREE.Vector3(side * 0.45, -0.35, 0.85)),
        hip.clone().lerp(knee, 0.50).add(new THREE.Vector3(side * 0.90, -0.05, 0.95)),
        knee.clone().add(new THREE.Vector3(side * 0.12, 0.12, 0.65)),
      ], (t) => 0.92 * Math.sin(t * Math.PI) + 0.28, 14, 12, null, true, true),
      matScale
    ));

    // V6 craggy outer-thigh, dorsal-haunch & rear-hamstring bronze thorns (38/leg).
    {
      const haunchCurve = new THREE.CatmullRomCurve3(haunchPts);
      const thighThorns = [];
      for (let ti = 0; ti < 38; ti++) {
        const t = 0.08 + (ti / 37) * 0.84;
        const cPt = haunchCurve.getPoint(t);
        const rad = 2.28 * (1 - 0.38 * t) + 0.62 * Math.sin(t * Math.PI);
        const lane = ti % 3;
        const outDir = lane === 0
          ? new THREE.Vector3(side * 0.72, 0.24, 0.65).normalize()
          : lane === 1
            ? new THREE.Vector3(side * 0.96, 0.12, -0.18).normalize()
            : new THREE.Vector3(side * 0.52, -0.10, -0.84).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.92);
        const h = (lane === 2 ? 0.68 : 0.48) * (1 - 0.22 * t) * (0.76 + thornRng() * 0.42);
        thighThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(0, 0.35, 1), h * 0.40, h, 0.30));
      }
      createInstancedThorns(pivot, 'thighThorns_' + sideNameLeg, thighThorns);
    }

    // 4) Massive gnarled muscular calf / shin (1.6x thicker!).
    const calfMid = knee.clone().lerp(ankle, 0.40);
    calfMid.z -= 0.45;
    const calfPts = [knee, calfMid, ankle];
    const calfGeo = craggyDisplace(
      tubeAlongCurve(calfPts, (t) => 1.38 * (1 - 0.38 * t) + 0.42 * Math.sin(t * Math.PI * 0.9), 18, 16, null, true, true),
      0.082, 1.8, 0.22, side > 0 ? 7.1 : 9.8, 'y'
    );
    pivot.add(new THREE.Mesh(calfGeo, matScale));

    // Heavy armored kneecap boss.
    pivot.add(bossMesh(knee.clone().add(new THREE.Vector3(side * 0.12, 0.18, 0.95)), 0.95, 0.88, 0.72, matPlate));

    // V6 craggy knee, outer-shin & rear Achilles bronze thorns (36/leg).
    {
      const calfCurve = new THREE.CatmullRomCurve3(calfPts);
      const shinThorns = [];
      for (let si = 0; si < 36; si++) {
        const t = 0.05 + (si / 35) * 0.86;
        const cPt = calfCurve.getPoint(t);
        const rad = 1.38 * (1 - 0.38 * t) + 0.42 * Math.sin(t * Math.PI * 0.9);
        const lane = si % 3;
        const outDir = lane === 0
          ? new THREE.Vector3(side * 0.46, 0.22, 0.86).normalize()
          : lane === 1
            ? new THREE.Vector3(side * 0.96, 0.08, 0.12).normalize()
            : new THREE.Vector3(side * 0.30, 0.14, -0.94).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.92);
        const h = (lane === 2 ? 0.56 : 0.40) * (1 - 0.26 * t) * (0.78 + thornRng() * 0.40);
        shinThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(0, 0.6, 0.8), h * 0.40, h, 0.30));
      }
      createInstancedThorns(pivot, 'shinThorns_' + sideNameLeg, shinThorns);
    }

    // Thick muscular Achilles tendon ridge.
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        knee.clone().add(new THREE.Vector3(0, 0.1, -0.82)),
        knee.clone().lerp(ankle, 0.5).add(new THREE.Vector3(0, 0, -0.86)),
        ankle.clone().add(new THREE.Vector3(0, 0.1, -0.52)),
      ], (t) => 0.34 * (1 - 0.52 * t) + 0.08, 12, 10, null, true, true),
      matScaleDark
    ));

    // Heavy hock spur + thick gnarled ankle-to-metatarsal pillar (1.6x thicker!).
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        ankle.clone().add(new THREE.Vector3(0, 0.10, -0.40)),
        ankle.clone().add(new THREE.Vector3(side * 0.12, 0.25, -1.15)),
        ankle.clone().add(new THREE.Vector3(side * 0.18, 0.12, -1.75)),
      ], (t) => 0.24 * Math.pow(1 - t, 0.82) + 0.015, 10, 8, hornColor, true, true, 0.06, 4),
      matHorn
    ));

    pivot.add(new THREE.Mesh(
      tubeAlongCurve([ankle, ankle.clone().lerp(foot, 0.5), foot],
        (t) => 0.84 * (1 - 0.18 * t) + 0.12 * Math.sin(t * Math.PI), 14, 12, null, true, true),
      matScaleDark
    ));
    {
      const ankleThorns = [];
      for (let ai = 0; ai < 16; ai++) {
        const t = 0.05 + (ai / 15) * 0.56; // safely clear of y = 0.00m ground contact
        const mp = ankle.clone().lerp(foot, t);
        const rad = 0.84 * (1 - 0.18 * t);
        const sgn = ai % 2 === 0 ? 1 : -1;
        const outDir = new THREE.Vector3(side * sgn * 0.68, 0.34, ai % 3 === 0 ? -0.66 : 0.66).normalize();
        const sPos = mp.clone().addScaledVector(outDir, rad * 0.90);
        const h = (0.34 - 0.08 * t) * (0.80 + thornRng() * 0.38);
        ankleThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(0, 0.7, 0.7), h * 0.42, h, 0.28));
      }
      createInstancedThorns(pivot, 'ankleThorns_' + sideNameLeg, ankleThorns);
    }

    // Heavy armored knee/shin spurs.
    for (let i = 0; i < 3; i++) {
      const p = knee.clone().lerp(ankle, 0.16 + i * 0.22);
      p.x += side * 0.96;
      p.z -= 0.22;
      pivot.add(spikeMesh(p, new THREE.Vector3(side * 0.85, 0.30, -0.45), 0.22, 0.78 - i * 0.10, matPlate));
    }
    pivot.add(spikeMesh(
      knee.clone().add(new THREE.Vector3(0, 0.05, -0.78)),
      new THREE.Vector3(side * 0.22, 0.55, -1.0),
      0.26, 1.05, matPlate
    ));

    // Heavy wide-splayed armored dragon feet: 3 massive forward talons + 1 raised rear dewclaw.
    const toes = [
      { dir: new THREE.Vector3(side * 0.72, 0, 1.02), len: 2.25, tipY: talonY },
      { dir: new THREE.Vector3(side * 0.06, 0, 1.24), len: 2.55, tipY: talonY },
      { dir: new THREE.Vector3(-side * 0.62, 0, 0.98), len: 2.15, tipY: talonY },
      { dir: new THREE.Vector3(side * 0.24, 0, -0.88), len: 1.38, tipY: talonY + 0.58 },
    ];

    const heelPad = new THREE.Mesh(footPadGeo, matScaleDark);
    heelPad.name = 'footPad_heel_' + sideNameLeg;
    heelPad.position.set(foot.x, foot.y - 0.38, foot.z + 0.28);
    heelPad.scale.set(0.92, 0.30, 1.05);
    heelPad.rotation.x = 0.10;
    pivot.add(heelPad);

    for (let toeIdx = 0; toeIdx < toes.length; toeIdx++) {
      const toe = toes[toeIdx];
      const base = foot.clone();
      const d = toe.dir.clone().normalize();
      const j1 = base.clone().addScaledVector(d, toe.len * 0.36);
      j1.y -= 0.24;
      const j2 = j1.clone().addScaledVector(d, toe.len * 0.36);
      j2.y -= 0.36;
      const knuckle = j2.clone().addScaledVector(d, toe.len * 0.28);
      knuckle.y = toe.tipY + 0.84;

      pivot.add(new THREE.Mesh(tubeAlongCurve([base, j1], (t) => 0.44 - 0.08 * t, 10, 9, null, true, true), matScaleDark));
      pivot.add(new THREE.Mesh(tubeAlongCurve([j1, j2], (t) => 0.36 - 0.06 * t, 10, 9, null, true, true), matScaleDark));
      pivot.add(new THREE.Mesh(tubeAlongCurve([j2, knuckle], (t) => 0.29 - 0.05 * t, 10, 9, null, true, true), matScaleDark));

      const toePad = new THREE.Mesh(footPadGeo, matScaleDark);
      toePad.name = 'toePad_' + sideNameLeg + '_' + toeIdx;
      toePad.position.set(
        (j1.x + j2.x + knuckle.x) / 3,
        (j1.y + j2.y + knuckle.y) / 3 - 0.24,
        (j1.z + j2.z + knuckle.z) / 3 + 0.06
      );
      toePad.scale.set(0.38, 0.16, 0.48);
      toePad.rotation.x = 0.12;
      pivot.add(toePad);

      const kx = knuckle.x;
      const kz = knuckle.z;
      const ky = knuckle.y;
      pivot.add(bossMesh(new THREE.Vector3(kx, ky + 0.08, kz), 0.36, 0.30, 0.40, matPlate));

      // Massive curved fluted obsidian-bronze sickle talons.
      const talonGeo = tubeAlongCurve([
        new THREE.Vector3(kx, ky + 0.02, kz),
        new THREE.Vector3(kx + d.x * 0.38, ky - 0.30, kz + d.z * 0.38),
        new THREE.Vector3(kx + d.x * 0.62, toe.tipY + 0.44, kz + d.z * 0.62),
        new THREE.Vector3(kx + d.x * 0.54, toe.tipY + 0.16, kz + d.z * 0.54),
        new THREE.Vector3(kx + d.x * 0.38, toe.tipY + 0.005, kz + d.z * 0.38),
      ], (t) => 0.28 * Math.pow(1 - t, 0.88) + 0.006, 12, 10, null, true, true, 0.07, 4);
      const talon = new THREE.Mesh(talonGeo, matClaw);
      talon.name = 'hindTalon_' + sideNameLeg + '_' + toeIdx;
      pivot.add(talon);

      const talonBase = new THREE.Vector3(kx, ky + 0.02, kz);
      const talonDir = new THREE.Vector3(d.x * 0.38, -0.32, d.z * 0.38).normalize();
      const collar = new THREE.Mesh(
        tubeAlongCurve([
          talonBase.clone().addScaledVector(talonDir, -0.14),
          talonBase.clone().addScaledVector(talonDir, 0.08),
          talonBase.clone().addScaledVector(talonDir, 0.34),
        ], (t) => 0.36 * (1 - 0.32 * t) * (1 + 0.14 * Math.exp(-t * 7)), 10, 9, hornColor, true, true),
        matHorn
      );
      collar.name = 'clawCollar_' + sideNameLeg + '_' + toeIdx;
      pivot.add(collar);
    }
    legPivots.push(pivot);
    return pivot;
  }
  buildLeg(-1);
  buildLeg(1);

  // Snap hind legs so lowest sickle talon tips sit EXACTLY on y = 0.00m.
  group.updateMatrixWorld(true);
  {
    const snapBox = new THREE.Box3();
    for (const lp of legPivots) {
      snapBox.setFromObject(lp);
      if (Number.isFinite(snapBox.min.y)) {
        lp.position.y -= snapBox.min.y;
      }
    }
    group.updateMatrixWorld(true);
  }

  /* -- Articulated 12-segment muscular whip tail (33.54 m) -- */
  const TAIL_SEG_COUNT = 12;
  const TAIL_WEIGHTS = [1.26, 1.20, 1.14, 1.08, 1.02, 0.96, 0.90, 0.84, 0.78, 0.72, 0.66, 0.60];
  const tailWeightSum = TAIL_WEIGHTS.reduce((a, b) => a + b, 0);
  const tailLengths = TAIL_WEIGHTS.map((w) => (w / tailWeightSum) * VERMITHOR.tail_m);
  const tailRadii = [];
  for (let i = 0; i <= TAIL_SEG_COUNT; i++) {
    const t = i / TAIL_SEG_COUNT;
    tailRadii.push(0.10 + 2.55 * Math.pow(1 - t, 1.15));
  }

  const tailSegments = [];
  const tailRingTables = [];
  {
    let parent = tailRoot;
    for (let i = 0; i < TAIL_SEG_COUNT; i++) {
      const seg = new THREE.Group();
      seg.name = 'tailSegment' + i;
      if (i === 0) tailRoot.add(seg);
      else {
        seg.position.set(0, 0, -tailLengths[i - 1]);
        parent.add(seg);
      }
      parent = seg;
      tailSegments.push(seg);

      const t = i / (TAIL_SEG_COUNT - 1);
      const len = tailLengths[i];
      const r = tailRadii[i];
      const rNext = tailRadii[i + 1];
      const ridge = 0.36 * (1 - t * 0.75);
      const rings = [
        { z: -len - 0.32, cy: 0, rx: rNext * 1.08, ry: rNext * 1.10, ridge: ridge * 0.28, keel: 0.04 * (1 - t), rib: 0.03, sq: 0.98 },
        { z: -len, cy: 0, rx: rNext, ry: rNext * 1.02, ridge: ridge * 0.45, keel: 0.05 * (1 - t), rib: 0.04, sq: 0.98 },
        { z: -len * 0.52, cy: 0, rx: (r + rNext) / 2, ry: (r + rNext) / 2 * 1.02, ridge: ridge * 0.78, keel: 0.10 * (1 - t), rib: 0.06, sq: 0.98 },
        { z: 0.0, cy: 0, rx: r, ry: r * 1.02, ridge, keel: 0.14 * (1 - t), rib: 0.08, sq: 0.98 },
        { z: 0.28, cy: 0, rx: r * 1.12, ry: r * 1.14, ridge: ridge * 0.55, keel: 0.10 * (1 - t), rib: 0.04, sq: 0.98 },
      ];
      tailRingTables.push(rings);
      const tailGeo = craggyDisplace(
        sculptedLoft(subdivideRings(rings, 2), 22, false, false, 2),
        0.092 * (1 - t * 0.72), 1.9, 0.24, 3.1 + i * 1.7, 'z'
      );
      seg.add(new THREE.Mesh(tailGeo, matScale));

      for (let b = 0; b < 3; b++) {
        const f = 0.16 + b * 0.31;
        const bz = -len * f;
        const br = r + (rNext - r) * f;
        const h = (0.98 * (1 - t * 0.70)) * (1 - b * 0.14);
        const blade = new THREE.Mesh(crestBlade(h, 0.26 * (1 - t * 0.50), 0.46, 5), matCrest);
        blade.position.set(0, br + ridge * 0.55 - 0.10, bz);
        seg.add(blade);
      }
      for (let s = 0; s < 2; s++) {
        const sc = new THREE.Mesh(scuteGeometry((r + rNext) * 0.74, 0.11, len * 0.42, 6, 4), matAccent);
        sc.position.set(0, -(r + rNext) * 0.5 - 0.02, -len * (0.25 + s * 0.48));
        sc.rotation.x = Math.PI;
        seg.add(sc);
      }

      // V6 craggy dorsolateral bronze thorn rows + lateral caudal keel barbs (~350 total).
      {
        const tailThorns = [];
        const tSpAngs = [0.26, -0.26, 0.72, -0.72, 1.32, -1.32];
        const rowsPerSeg = i < 10 ? 5 : 4;
        for (let row = 0; row < rowsPerSeg; row++) {
          const rf = (row + 0.35) / rowsPerSeg;
          const fz = -len * rf;
          const rr = r + (rNext - r) * rf;
          for (let ai = 0; ai < tSpAngs.length; ai++) {
            if (i >= 10 && ai >= 4) continue;
            const ang = Math.PI * 0.5 + tSpAngs[ai] + (thornRng() - 0.5) * 0.08;
            const isDors = ai < 2;
            const h = Math.max(0.10, rr * (isDors ? 0.44 : 0.30)) * (0.76 + thornRng() * 0.42);
            tailThorns.push(makeLoftThornEntry(
              rings, fz, ang, h * 0.40, h, 0.20, isDors ? 0.34 : 0.40, isDors ? 1 : -1
            ));
          }
        }
        createInstancedThorns(seg, 'tailThorns_' + i, tailThorns);
      }
    }

    const lastLen = tailLengths[tailLengths.length - 1];
    const spade = new THREE.Mesh(coneGeo, matPlate);
    spade.name = 'tailTip';
    spade.position.set(0, 0, -lastLen + 0.12);
    spade.quaternion.setFromUnitVectors(UP, new THREE.Vector3(0, 0, -1));
    spade.scale.set(0.28, 1.15, 0.36);
    tailSegments[tailSegments.length - 1].add(spade);
  }

  /* ==================================================================== *
   * PHASE 2 — 8-SEGMENT SEAMLESS ARMORED NECK, RECESSED FURNACE SLITS,
   *           ORGANIC SCULPTED HBO CROCODILIAN/THEROPOD SKULL & JAW
   * ==================================================================== */

  const NECK_SEG_COUNT = 8;
  const NECK_SEG_LEN = VERMITHOR.neck_m / NECK_SEG_COUNT; // 2.145 m each
  const neckRadii = [2.75, 2.58, 2.41, 2.25, 2.10, 1.96, 1.82, 1.70, 1.60];
  const neckSegments = [];
  const neckRingTables = [];

  {
    let parent = neckRoot;
    for (let i = 0; i < NECK_SEG_COUNT; i++) {
      const seg = new THREE.Group();
      seg.name = 'neckSegment' + i;
      seg.position.set(0, 0, i === 0 ? 0 : NECK_SEG_LEN);
      parent.add(seg);
      parent = seg;
      neckSegments.push(seg);

      const t0 = i / NECK_SEG_COUNT;
      const rBase = neckRadii[i];
      const rTip = neckRadii[i + 1];
      const ridge = 0.44 - t0 * 0.20;
      const len = NECK_SEG_LEN;

      const rings = i === 0
        ? [
          { z: -1.15, cy: -0.14, rx: 2.86, ry: 2.90, ridge: ridge * 0.70, keel: 0.16, rib: 0.10, sq: 0.96 },
          { z: -0.52, cy: -0.06, rx: 2.80, ry: 2.84, ridge: ridge * 0.88, keel: 0.16, rib: 0.11, sq: 0.96 },
          { z: 0.0, cy: 0.0, rx: rBase, ry: 2.78, ridge: 0.44, keel: 0.16, rib: 0.12, sq: 0.96 },
          { z: len * 0.50, cy: 0.0, rx: (rBase + rTip) * 0.5, ry: (2.78 + rTip) * 0.5, ridge: ridge * 0.88, keel: 0.14, rib: 0.10, sq: 0.96 },
          { z: len, cy: 0.0, rx: rTip, ry: rTip, ridge: ridge * 0.74, keel: 0.12, rib: 0.08, sq: 0.96 },
        ]
        : [
          { z: -0.34, cy: 0, rx: rBase * 1.03, ry: rBase * 1.03, ridge: ridge * 0.58, keel: 0.11, rib: 0.08, sq: 0.96 },
          { z: 0.0, cy: 0, rx: rBase, ry: rBase, ridge, keel: 0.14, rib: 0.10, sq: 0.96 },
          { z: len * 0.50, cy: 0, rx: (rBase + rTip) * 0.5, ry: (rBase + rTip) * 0.5, ridge: ridge * 0.86, keel: 0.12, rib: 0.09, sq: 0.96 },
          { z: len, cy: 0, rx: rTip, ry: rTip, ridge: ridge * 0.72, keel: 0.11, rib: 0.08, sq: 0.96 },
        ];
      neckRingTables.push(rings);

      const neckGeo = craggyDisplace(
        sculptedLoft(subdivideRings(rings, 2), 26, false, false, 2),
        0.096 * (1 - t0 * 0.28), 1.85, i === 0 ? 0.38 : 0.24, 5.4 + i * 1.3, 'z'
      );
      seg.add(new THREE.Mesh(neckGeo, matScale));

      for (let b = 0; b < 3; b++) {
        const f = 0.16 + b * 0.32;
        const bz = len * f;
        const br = rBase + (rTip - rBase) * f;
        const h = (1.14 - t0 * 0.44) * (b === 1 ? 1.05 : 0.90);
        const blade = new THREE.Mesh(crestBlade(h, 0.38 - t0 * 0.12, 0.58, 5), matCrest);
        blade.position.set(0, br + ridge * 0.55 - 0.12, bz);
        blade.rotation.x = -0.14;
        seg.add(blade);
      }

      // Warm tarnished tan-bronze ventral throat armor scutes framing the furnace slits.
      for (let s = 0; s < 2; s++) {
        const f = 0.20 + s * 0.54;
        const br = rBase + (rTip - rBase) * f;
        const sc = new THREE.Mesh(scuteGeometry(br * 1.34, 0.12, len * 0.38, 8, 4), matAccent);
        sc.name = 'neckScute_' + i + '_' + s;
        sc.position.set(0, -br - 0.02, len * (f - 0.18));
        sc.rotation.x = Math.PI;
        seg.add(sc);
      }

      // Muscular lateral cervical tendon cords.
      for (const s of [-1, 1]) {
        const cordAngles = [0.28, -0.56];
        for (let cIdx = 0; cIdx < cordAngles.length; cIdx++) {
          const a = cordAngles[cIdx];
          const ang = s > 0 ? a : Math.PI - a;
          const zs = [-0.24, len * 0.34, len * 0.72, len + 0.22];
          const pts = [];
          for (let k = 0; k < zs.length; k++) {
            const fz = Math.min(1, Math.max(0, zs[k] / len));
            const rr = rBase + (rTip - rBase) * fz;
            pts.push(new THREE.Vector3(Math.cos(ang) * rr * 1.01, Math.sin(ang) * rr * 1.01, zs[k]));
          }
          const cord = new THREE.Mesh(
            tubeAlongCurve(pts, (t) => 0.12 + 0.07 * Math.sin(Math.PI * t), 10, 8, null, true, true),
            cIdx === 0 ? matScale : matScaleDark
          );
          cord.name = 'neckTendon_' + (s < 0 ? 'L' : 'R') + '_' + cIdx + '_seg' + i;
          seg.add(cord);
        }
      }

      // V6 craggy twin dorsal flanking rows + lateral bronze neck thorns (56/seg = ~448 total).
      {
        const neckThorns = [];
        const nSpAngs = [0.24, -0.24, 0.58, -0.58, 1.04, -1.04, 1.52, -1.52];
        for (let row = 0; row < 7; row++) {
          const rf = 0.07 + row * 0.145;
          const nz = len * rf;
          const nr = rBase + (rTip - rBase) * rf;
          for (let ai = 0; ai < nSpAngs.length; ai++) {
            const ang = Math.PI * 0.5 + nSpAngs[ai] + (thornRng() - 0.5) * 0.08;
            const zJit = nz + ((ai % 2) - 0.5) * 0.14;
            const isDors = ai < 2;
            const isLat = ai >= 4 && ai < 6;
            const h = nr * (isDors ? 0.38 : isLat ? 0.28 : 0.21) * (0.76 + thornRng() * 0.42);
            neckThorns.push(makeLoftThornEntry(
              rings, zJit, ang, h * 0.40, h, 0.22, isDors ? 0.34 : 0.40, isDors ? 1 : -1
            ));
          }
        }
        createInstancedThorns(seg, 'neckThorns_' + i, neckThorns);
      }
    }
  }

  // CRITICAL VERMITHOR SIGNATURE — Recessed glowing internal furnace-slit embers
  // peeking between ventral neck armor scutes, pulsing #FF8C1A during roar & attack.
  const neckSlitGeo = G(new THREE.SphereGeometry(1, 14, 8));
  const throatSlitSpec = [
    { segIdx: 1, name: 'throatSlit' },
    { segIdx: 2, name: 'throatSlit2' },
    { segIdx: 4, name: 'throatSlit3' },
    { segIdx: 5, name: 'throatSlit4' },
    { segIdx: 6, name: 'throatSlit5' },
  ];
  for (const sp of throatSlitSpec) {
    const seg = neckSegments[sp.segIdx];
    const rMid = (neckRadii[sp.segIdx] + neckRadii[sp.segIdx + 1]) * 0.5;
    const slit = new THREE.Mesh(neckSlitGeo, matThroatSlit);
    slit.name = sp.name;
    slit.scale.set(0.56, 0.075, 0.22);
    slit.position.set(0, -(rMid + 0.055), NECK_SEG_LEN * 0.48);
    slit.userData.noShadow = true;
    seg.add(slit);
  }

  /* -- Head group attached to final neck segment (7.0 m organic armored skull) -- */
  headGroup.position.set(0, 0, NECK_SEG_LEN);
  neckSegments[NECK_SEG_COUNT - 1].add(headGroup);

  jawPivot.position.set(0, -0.88, 0.22);
  headGroup.add(jawPivot);

  // V6 ORGANIC CROCODILIAN/THEROPOD CRANIUM (~7.0 m):
  // Broad heavy temporal cheeks -> sculpted orbital pinch -> gracefully arched
  // armored nasal bridge -> flared muscular canine/nostril muzzle -> hooked beak!
  // Zero boxy plank profile; uvTile = 1.5 prevents burlap repetition!
  const SKULL_RINGS = [
    { z: -0.55, cy: 0.06, rx: 1.54, ry: 1.26, ridge: 0.24, flatTop: 0.10, sq: 0.92 },
    { z: 0.25, cy: 0.28, rx: 2.02, ry: 1.48, ridge: 0.36, flatTop: 0.20, rib: 0.16, brow: 0.24, sq: 0.78 }, // wide muscular cranium
    { z: 1.05, cy: 0.38, rx: 2.00, ry: 1.42, ridge: 0.44, flatTop: 0.24, rib: 0.18, brow: 0.46, eyeRecess: 0.85, mouthArch: 0.42, sq: 0.75 },
    { z: 1.75, cy: 0.34, rx: 1.70, ry: 1.22, ridge: 0.38, flatTop: 0.20, rib: 0.14, brow: 0.54, eyeRecess: 1.05, mouthArch: 0.54, sq: 0.75 }, // brow shelf + eye recess
    { z: 2.55, cy: 0.18, rx: 1.30, ry: 0.98, ridge: 0.32, flatTop: 0.16, rib: 0.20, brow: 0.16, mouthArch: 0.50, sq: 0.80 }, // post-orbital pinch
    { z: 3.55, cy: 0.06, rx: 1.08, ry: 0.84, ridge: 0.28, flatTop: 0.12, rib: 0.24, mouthArch: 0.42, sq: 0.82 }, // arched nasal bridge
    { z: 4.55, cy: -0.05, rx: 0.92, ry: 0.72, ridge: 0.22, rib: 0.26, mouthArch: 0.34, sq: 0.84 }, // maxillary festoon swell
    { z: 5.45, cy: -0.14, rx: 0.84, ry: 0.60, ridge: 0.16, rib: 0.24, mouthArch: 0.24, sq: 0.86 }, // flared canine/nostril muzzle!
    { z: 6.08, cy: -0.24, rx: 0.64, ry: 0.46, ridge: 0.10, mouthArch: 0.12, sq: 0.90 },
    { z: 6.46, cy: -0.34, rx: 0.38, ry: 0.29, ridge: 0.05, sq: 0.96 },
  ];
  const skullGeo = craggyDisplace(
    sculptedLoft(subdivideRings(SKULL_RINGS, 2), 44, true, true, 1.5),
    0.052, 1.8, 0.16, 4.2, 'z'
  );
  const skull = new THREE.Mesh(skullGeo, matSkull);
  skull.name = 'skull';
  headGroup.add(skull);

  // Hooked overhanging armored premaxillary snout beak (noses to ~7.0 m total skull length).
  headGroup.add(new THREE.Mesh(
    tubeAlongCurve([
      new THREE.Vector3(0, -0.28, 6.26),
      new THREE.Vector3(0, -0.40, 6.58),
      new THREE.Vector3(0, -0.60, 6.72),
      new THREE.Vector3(0, -0.78, 6.60),
    ], (t) => 0.26 * Math.pow(1 - t, 0.84) + 0.014, 14, 10, null, true, true),
    matScaleDark
  ));

  // Heavy rugged overhanging bronze brow hoods matching cranial scale density seamlessly!
  for (const s of [-1, 1]) {
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.18, 0.74, 0.36),
        new THREE.Vector3(s * 1.94, 1.16, 1.06),
        new THREE.Vector3(s * 1.92, 1.14, 1.76),
        new THREE.Vector3(s * 1.34, 0.84, 2.58),
      ], (t) => 0.32 * Math.sin(t * Math.PI) + 0.04,
      20, 12, null, true, true, 0.0, 5, 0.42),
      matSkull
    ));
    // Sharp swept bronze brow-horn spur flaring back above the rear orbit.
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.66, 1.06, 1.18),
        new THREE.Vector3(s * 2.08, 1.32, 0.45),
        new THREE.Vector3(s * 2.34, 1.48, -0.35),
      ], (t) => 0.20 * Math.pow(1 - t, 0.80) + 0.014, 14, 9, hornColor, true, true, 0.07, 5),
      matHorn
    ));
  }

  // MASSIVE SWEPT-BACK TWIN CURVED FLUTED BRONZE MAIN HORNS + SECONDARY & TEMPORAL HORNS!
  function mainHornRadius(t) {
    return 0.44 * Math.pow(1 - t, 0.76) * (1 + 0.09 * Math.sin(t * 38) + 0.04 * Math.sin(t * 82)) + 0.016;
  }
  function secondaryHornRadius(t) {
    return 0.25 * Math.pow(1 - t, 0.80) * (1 + 0.08 * Math.sin(t * 32)) + 0.013;
  }
  for (const s of [-1, 1]) {
    // Primary sweeping war-dragon crown horns (thick fluted bronze curving boldly up, out & back!).
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.90, 1.16, 0.38),
        new THREE.Vector3(s * 1.56, 1.82, -0.58),
        new THREE.Vector3(s * 2.12, 2.26, -1.82),
        new THREE.Vector3(s * 2.28, 2.22, -3.12),
      ], mainHornRadius, 30, 14, hornColor, true, true, 0.085, 6),
      matHorn
    ));
    // Secondary dorsal occipital horn pair.
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.56, 1.24, 0.86),
        new THREE.Vector3(s * 0.88, 1.62, 0.10),
        new THREE.Vector3(s * 1.06, 1.78, -0.84),
      ], secondaryHornRadius, 18, 10, hornColor, true, true, 0.065, 5),
      matHorn
    ));
    // Heavy lateral temporal/cheek horn pair sweeping back behind the eye.
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.48, 0.36, 0.48),
        new THREE.Vector3(s * 2.18, 0.32, -0.45),
        new THREE.Vector3(s * 2.66, 0.20, -1.52),
      ], (t) => 0.26 * Math.pow(1 - t, 0.82) + 0.014, 18, 10, hornColor, true, true, 0.07, 5),
      matHorn
    ));
  }

  // Rugged dorsal nasal horn boss.
  headGroup.add(new THREE.Mesh(
    tubeAlongCurve([
      new THREE.Vector3(0, 0.70, 3.32),
      new THREE.Vector3(0, 1.06, 3.36),
      new THREE.Vector3(0, 1.38, 3.16),
      new THREE.Vector3(0, 1.50, 2.88),
    ], (t) => 0.25 * Math.pow(1 - t, 0.82) * (1 + 0.09 * Math.sin(t * 24)) + 0.012, 14, 10, hornColor, true, true, 0.06, 4),
    matHorn
  ));

  // Armored skull midline crest osteoderms.
  const skullCrest = new THREE.Group();
  skullCrest.name = 'skullCrest';
  headGroup.add(skullCrest);
  {
    const crestZ = [-0.15, 0.45, 1.05, 1.65, 2.28, 2.90, 3.55, 4.25];
    for (let i = 0; i < crestZ.length; i++) {
      const z = crestZ[i];
      const tr = profileAt(SKULL_RINGS, z);
      const y = tr.cy + tr.ry + tr.ridge * 0.65;
      const h = 0.44 + 0.36 * Math.sin((i / (crestZ.length - 1)) * Math.PI);
      skullCrest.add(spikeMesh(
        new THREE.Vector3(0, y - 0.16, z),
        new THREE.Vector3(0, 1, -0.62),
        0.26, h, matPlate
      ));
    }
  }

  // Outward-wound sharp angular bronze armor keels across snout bridge & brow shelves.
  const snoutBosses = new THREE.Group();
  snoutBosses.name = 'snoutBosses';
  headGroup.add(snoutBosses);
  {
    const rngB = makeRng(0x5a0b0b);
    const keelRows = [2.56, 3.00, 3.44, 3.88, 4.32, 4.76, 5.18];
    for (let i = 0; i < keelRows.length; i++) {
      const z = keelRows[i];
      const tr = profileAt(SKULL_RINGS, z);
      const stagger = (i % 2 === 0 ? 1 : -1) * 0.05;
      for (const s of [-1, 1]) {
        const x = s * (tr.rx * 0.36 + stagger);
        const domeDrop = Math.pow(Math.abs(x) / Math.max(0.25, tr.rx), 2) * tr.ry * 0.42;
        const y = tr.cy + tr.ry * 0.90 + (tr.ridge || 0) * 0.56 - domeDrop - 0.05;
        const width = 0.30 + rngB() * 0.12;
        const height = 0.15 + rngB() * 0.06;
        const length = 0.60 + rngB() * 0.26;
        const keel = keelMesh(
          new THREE.Vector3(x, y, z + length * 0.34 + (rngB() - 0.5) * 0.06),
          width, height, length,
          [0.08 + (rngB() - 0.5) * 0.07, -s * (0.12 + rngB() * 0.09), s * ((rngB() - 0.5) * 0.14)]
        );
        keel.name = 'snoutKeel_' + i + '_' + (s < 0 ? 'L' : 'R');
        snoutBosses.add(keel);
      }
    }
  }

  const browBosses = new THREE.Group();
  browBosses.name = 'browBosses';
  headGroup.add(browBosses);
  {
    const rngB2 = makeRng(0xb20b0b);
    for (const s of [-1, 1]) {
      const shelf = [
        { x: 1.54, y: 0.84, z: 0.44, w: 0.36, h: 0.16, l: 0.68 },
        { x: 1.88, y: 1.12, z: 0.90, w: 0.42, h: 0.19, l: 0.78 },
        { x: 1.98, y: 1.20, z: 1.42, w: 0.44, h: 0.20, l: 0.82 },
        { x: 1.84, y: 1.12, z: 1.92, w: 0.36, h: 0.16, l: 0.72 },
        { x: 1.54, y: 0.92, z: 2.38, w: 0.28, h: 0.14, l: 0.58 },
      ];
      for (let i = 0; i < shelf.length; i++) {
        const b = shelf[i];
        const keel = keelMesh(
          new THREE.Vector3(s * b.x, b.y - 0.02, b.z + b.l * 0.24),
          b.w * (0.90 + rngB2() * 0.20),
          b.h * (0.88 + rngB2() * 0.22),
          b.l * (0.88 + rngB2() * 0.22),
          [0.08 + (rngB2() - 0.5) * 0.06, -s * (0.14 + rngB2() * 0.08), s * (0.20 + (rngB2() - 0.5) * 0.14)]
        );
        keel.name = 'browKeel_' + (s < 0 ? 'L' : 'R') + '_' + i;
        browBosses.add(keel);
      }
    }
  }

  // Jagged curved cheek / jugal horns sweeping back from the muscular skull sides.
  for (const s of [-1, 1]) {
    const cheek = [
      { z: 0.38, y: -0.02, len: 1.42, r: 0.24 },
      { z: 0.96, y: -0.10, len: 1.20, r: 0.21 },
      { z: 1.52, y: -0.18, len: 0.96, r: 0.18 },
      { z: 0.72, y: 0.28, len: 1.02, r: 0.18 },
    ];
    for (const c of cheek) {
      const tr = profileAt(SKULL_RINGS, c.z);
      const base = new THREE.Vector3(s * (tr.rx * 0.80), c.y, c.z);
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          base,
          base.clone().add(new THREE.Vector3(s * c.len * 0.48, c.y * 0.15, -c.len * 0.48)),
          base.clone().add(new THREE.Vector3(s * c.len * 0.88, c.y * 0.20 - 0.10, -c.len * 0.90)),
        ], (t) => c.r * Math.pow(1 - t, 0.82) + 0.012, 10, 8, hornColor, true, true, 0.065, 4),
        matHorn
      ));
    }
  }

  // Prominent flared armored dragon nostrils (`nares`) with matched cranial scale size!
  for (const s of [-1, 1]) {
    // Raised armored outer nostril scroll hood
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.24, 0.30, 4.92),
        new THREE.Vector3(s * 0.56, 0.38, 5.44),
        new THREE.Vector3(s * 0.52, 0.16, 5.92),
        new THREE.Vector3(s * 0.26, 0.06, 6.08),
      ], (t) => 0.17 * Math.sin(t * Math.PI * 0.86 + 0.18) + 0.045, 16, 10, null, true, true, 0.0, 5, 0.35),
      matSkull
    ));
    // Inner nostril ridge crest
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.20, 0.26, 5.18),
        new THREE.Vector3(s * 0.24, 0.30, 5.66),
        new THREE.Vector3(s * 0.20, 0.14, 5.96),
      ], (t) => 0.09 * (1 - 0.25 * t), 10, 8, null, true, true),
      matPlate
    ));
    // Deep recessed dark oval nasal cavity
    const nostril = new THREE.Mesh(G(new THREE.SphereGeometry(0.18, 14, 10)), matNostril);
    nostril.position.set(s * 0.40, 0.18, 5.82);
    nostril.scale.set(0.84, 0.72, 1.38);
    nostril.rotation.y = s * 0.32;
    headGroup.add(nostril);
  }

  // Deeply hooded fierce molten amber eyes (#E89825) inside sculpted orbital sockets!
  for (const s of [-1, 1]) {
    const socket = new THREE.Mesh(G(new THREE.SphereGeometry(0.38, 14, 10)), matNostril);
    socket.scale.set(0.84, 0.90, 1.18);
    socket.position.set(s * 1.44, 0.62, 1.56);
    headGroup.add(socket);

    const rig = new THREE.Group();
    rig.name = s < 0 ? 'eye_L' : 'eye_R';
    rig.position.set(s * 1.54, 0.63, 1.58);
    const eyeball = new THREE.Mesh(G(new THREE.SphereGeometry(0.26, 24, 18)), matEye);
    eyeball.name = 'eyeball_' + (s < 0 ? 'L' : 'R');
    eyeball.rotation.y = s * 0.54;
    rig.add(eyeball);

    const cornea = new THREE.Mesh(G(new THREE.SphereGeometry(0.275, 24, 16)), matCornea);
    cornea.name = 'cornea_' + (s < 0 ? 'L' : 'R');
    cornea.userData.noShadow = true;
    cornea.renderOrder = 2;
    rig.add(cornea);
    headGroup.add(rig);

    const caruncle = new THREE.Mesh(G(new THREE.SphereGeometry(0.064, 8, 6)), matGum);
    caruncle.position.set(s * 1.46, 0.58, 1.88);
    caruncle.scale.set(0.85, 0.72, 1.30);
    headGroup.add(caruncle);

    // Layered scaly armored upper & lower eyelid folds tightly framing the fierce eye.
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.30, 0.86, 1.18),
        new THREE.Vector3(s * 1.70, 0.92, 1.56),
        new THREE.Vector3(s * 1.70, 0.78, 1.94),
        new THREE.Vector3(s * 1.42, 0.60, 2.12),
      ], (t) => 0.115 * Math.sin(t * Math.PI) + 0.032, 14, 10, null, true, true, 0.0, 5, 0.32),
      matSkull
    ));
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 1.30, 0.42, 1.20),
        new THREE.Vector3(s * 1.66, 0.34, 1.58),
        new THREE.Vector3(s * 1.66, 0.44, 1.92),
        new THREE.Vector3(s * 1.42, 0.54, 2.10),
      ], (t) => 0.105 * Math.sin(t * Math.PI) + 0.028, 14, 10, null, true, true, 0.0, 5, 0.32),
      matScaleDark
    ));
  }

  // Helper: curved, asymmetrical, battle-worn ivory-amber predatory fang seated in dark-plum gums.
  function buildFang(parentObj, base, dirY, len, rad, rakeZ = -0.08, rakeX = 0.0, addCollar = false) {
    const pts = [
      base.clone(),
      base.clone().add(new THREE.Vector3(rakeX * 0.45, dirY * len * 0.38, 0.05 + rakeZ * 0.25)),
      base.clone().add(new THREE.Vector3(rakeX * 0.85, dirY * len * 0.76, 0.01 + rakeZ * 0.70)),
      base.clone().add(new THREE.Vector3(rakeX, dirY * len, rakeZ)),
    ];
    parentObj.add(new THREE.Mesh(
      tubeAlongCurve(pts, (t) => rad * Math.pow(1 - t, 0.80) * (1 + 0.16 * Math.exp(-t * 8)) + 0.005,
        9, 7, toothColor, true, true, 0.05, 4),
      matTooth
    ));
    if (addCollar) {
      const collar = new THREE.Mesh(G(new THREE.TorusGeometry(rad * 1.20, rad * 0.52, 6, 8)), matGum);
      collar.position.set(base.x, base.y + dirY * 0.075, base.z);
      collar.rotation.x = Math.PI * 0.5;
      parentObj.add(collar);
    }
  }

  // UPPER DENTITION: 12 curved, asymmetrical, battle-worn ivory-amber fangs per side (24 upper)
  // Large recurved front & mid war-canines alternating with smaller interstitial teeth!
  const upperTeeth = [
    { z: 6.18, x: 0.28, y: -0.58, len: 0.48, r: 0.072, rakeZ: 0.04, rakeX: 0.03, collar: false },
    { z: 5.80, x: 0.44, y: -0.62, len: 0.84, r: 0.106, rakeZ: -0.10, rakeX: 0.04, collar: true }, // huge primary canine!
    { z: 5.36, x: 0.56, y: -0.66, len: 0.68, r: 0.090, rakeZ: -0.11, rakeX: 0.03, collar: true }, // secondary front canine
    { z: 4.92, x: 0.62, y: -0.68, len: 0.36, r: 0.062, rakeZ: -0.07, rakeX: 0.01, collar: false }, // small interstitial
    { z: 4.46, x: 0.68, y: -0.69, len: 0.64, r: 0.086, rakeZ: -0.12, rakeX: 0.03, collar: true }, // mid carnassial war-fang!
    { z: 4.00, x: 0.74, y: -0.68, len: 0.34, r: 0.060, rakeZ: -0.08, rakeX: 0.01, collar: false },
    { z: 3.54, x: 0.82, y: -0.66, len: 0.56, r: 0.078, rakeZ: -0.12, rakeX: 0.02, collar: true },
    { z: 3.10, x: 0.92, y: -0.63, len: 0.42, r: 0.066, rakeZ: -0.10, rakeX: 0.01, collar: false },
    { z: 2.66, x: 1.02, y: -0.59, len: 0.48, r: 0.070, rakeZ: -0.11, rakeX: 0.01, collar: true },
    { z: 2.26, x: 1.12, y: -0.55, len: 0.34, r: 0.056, rakeZ: -0.08, rakeX: 0.00, collar: false },
    { z: 1.88, x: 1.20, y: -0.52, len: 0.28, r: 0.050, rakeZ: -0.07, rakeX: 0.00, collar: false },
    { z: 1.54, x: 1.26, y: -0.49, len: 0.22, r: 0.044, rakeZ: -0.06, rakeX: 0.00, collar: false },
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < upperTeeth.length; i++) {
      const t = upperTeeth[i];
      // Subtle organic left-right asymmetry (ancient battle-worn predator dentition!)
      const asym = s > 0 ? (1 + ((i % 3) - 1) * 0.05) : (1 - ((i % 3) - 1) * 0.04);
      buildFang(
        headGroup,
        new THREE.Vector3(s * t.x, t.y + 0.05, t.z),
        -1, t.len * asym, t.r, t.rakeZ, s * t.rakeX, t.collar
      );
    }
  }

  // Dark-plum wet upper alveolar gum ridges framing upper tooth roots cleanly.
  const upperGumRidges = new THREE.Group();
  upperGumRidges.name = 'upperGumRidges';
  headGroup.add(upperGumRidges);
  for (const s of [-1, 1]) {
    const pts = upperTeeth.map((t) => new THREE.Vector3(s * (t.x + 0.01), t.y + 0.06, t.z));
    const gum = new THREE.Mesh(
      tubeAlongCurve(pts, (t) => 0.115 + 0.040 * Math.sin(Math.PI * t), 18, 10, null, true, true),
      matGum
    );
    gum.name = 'upperGumRidge_' + (s < 0 ? 'L' : 'R');
    upperGumRidges.add(gum);
  }

  // Vaulted ribbed dark upper palate with anatomical palatal rugae.
  {
    const palRows = 12;
    const palCols = 10;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let r = 0; r <= palRows; r++) {
      const v = r / palRows;
      const z = 1.05 + v * 5.05;
      const p = profileAt(SKULL_RINGS, z);
      const halfW = p.rx * 0.72;
      const ruga = 0.044 * Math.sin(v * Math.PI * 16);
      for (let c = 0; c <= palCols; c++) {
        const u = c / palCols;
        const xNorm = 2 * u - 1;
        const arch = 0.36 * Math.cos(xNorm * Math.PI * 0.5) * (1 - 0.55 * v);
        const y = (p.cy - p.ry * 0.66) + arch + ruga * Math.cos(xNorm * Math.PI * 0.5);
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
    const palate = new THREE.Mesh(palGeo, matMouth);
    palate.name = 'palate';
    headGroup.add(palate);
  }

  // Deep sculpted dark pharyngeal throat tunnel (`BackSide`) + recessed inner
  // furnace wall (`BackSide`) glowing `#FF8C1A` ONLY deep inside the rear gullet!
  const pharynxTunnel = sculptedMesh([
    { z: -1.05, cy: -0.48, rx: 0.48, ry: 0.38, sq: 0.92 },
    { z: -0.40, cy: -0.58, rx: 0.68, ry: 0.50, sq: 0.90 },
    { z: 0.32, cy: -0.64, rx: 0.88, ry: 0.56, sq: 0.88 },
    { z: 1.15, cy: -0.64, rx: 1.00, ry: 0.52, sq: 0.88 },
  ], matPharynx, 24, true, false, 1);
  pharynxTunnel.name = 'pharynxTunnel';
  headGroup.add(pharynxTunnel);

  const throatCore = sculptedMesh([
    { z: -0.98, cy: -0.48, rx: 0.42, ry: 0.32, sq: 0.92 },
    { z: -0.48, cy: -0.56, rx: 0.56, ry: 0.40, sq: 0.90 },
    { z: -0.02, cy: -0.62, rx: 0.62, ry: 0.42, sq: 0.90 },
  ], matThroatCore, 20, true, false, 1);
  throatCore.name = 'throatCore';
  throatCore.userData.noShadow = true;
  headGroup.add(throatCore);

  // Deep-set furnace PointLight nestled FAR back in the pharyngeal throat so
  // molten bronze-orange glow radiates authentically from the gullet without
  // washing over the mid-tongue or buccal edges!
  const throatLight = new THREE.PointLight(C.fire, 0, 22, 2.0);
  throatLight.name = 'throatLight';
  throatLight.position.set(0, -0.56, -0.10);
  throatLight.userData.noShadow = true;
  headGroup.add(throatLight);

  /* -- V6 CURVED MUSCULAR BONE-CRUSHING LOWER MANDIBLE (upturned chin symphysis, zero straight plank!) -- */
  const JAW_RINGS = [
    { z: -0.35, cy: -0.28, rx: 1.38, ry: 0.64, keel: 0.14, sq: 0.84 }, // deep muscular masseter rear angle
    { z: 0.58, cy: -0.52, rx: 1.46, ry: 0.68, keel: 0.16, mouthTrough: 0.28, sq: 0.82 },
    { z: 1.58, cy: -0.54, rx: 1.28, ry: 0.60, keel: 0.14, mouthTrough: 0.28, sq: 0.84 },
    { z: 2.68, cy: -0.44, rx: 1.02, ry: 0.48, keel: 0.12, mouthTrough: 0.24, sq: 0.86 },
    { z: 3.78, cy: -0.32, rx: 0.80, ry: 0.40, keel: 0.10, mouthTrough: 0.16, sq: 0.88 },
    { z: 4.82, cy: -0.18, rx: 0.68, ry: 0.38, keel: 0.10, sq: 0.88 }, // flared muscular canine chin
    { z: 5.62, cy: -0.04, rx: 0.52, ry: 0.32, keel: 0.08, sq: 0.90 }, // upturned armored chin symphysis!
    { z: 6.06, cy: 0.05, rx: 0.34, ry: 0.22, sq: 0.94 },
    { z: 6.26, cy: 0.08, rx: 0.15, ry: 0.11, sq: 0.98 },             // sleek tapered rounded chin prow (zero blunt cap!)
  ];
  const jawGeo = craggyDisplace(
    sculptedLoft(subdivideRings(JAW_RINGS, 2), 34, true, true, 1.5),
    0.040, 2.0, 0.18, 6.8, 'z'
  );
  const jaw = new THREE.Mesh(jawGeo, matSkull);
  jaw.name = 'jaw';
  jawPivot.add(jaw);

  // Dark wet concave floor-of-mouth lining sealing cleanly into rear pharynx.
  const jawLining = sculptedMesh([
    { z: -0.08, cy: -0.04, rx: 0.98, ry: 0.08, sq: 1.0 },
    { z: 1.25, cy: 0.00, rx: 0.96, ry: 0.08, sq: 1.0 },
    { z: 2.45, cy: 0.02, rx: 0.80, ry: 0.07, sq: 1.0 },
    { z: 3.60, cy: 0.04, rx: 0.60, ry: 0.06, sq: 1.0 },
    { z: 4.80, cy: 0.08, rx: 0.44, ry: 0.05, sq: 1.0 },
    { z: 5.65, cy: 0.12, rx: 0.28, ry: 0.04, sq: 1.0 },
  ], matMouth, 20, false, false, 1);
  jawLining.name = 'jawLining';
  jawPivot.add(jawLining);

  // Deep dark burgundy-brown fleshy striated dragon tongue with sculpted median groove
  // (ZERO bright pink/magenta specular streak!).
  const tonguePivot = new THREE.Group();
  tonguePivot.name = 'tonguePivot';
  tonguePivot.position.set(0, 0.02, 0.58);
  jawPivot.add(tonguePivot);

  tonguePivot.add(sculptedMesh([
    { z: 0.00, cy: 0.04, rx: 0.46, ry: 0.17, flatTop: 0.24, mouthTrough: 0.06, sq: 0.88 },
    { z: 1.00, cy: 0.12, rx: 0.38, ry: 0.15, flatTop: 0.26, mouthTrough: 0.06, sq: 0.88 },
    { z: 2.05, cy: 0.16, rx: 0.28, ry: 0.12, flatTop: 0.28, mouthTrough: 0.05, sq: 0.90 },
    { z: 3.05, cy: 0.13, rx: 0.18, ry: 0.08, mouthTrough: 0.03, sq: 0.92 },
    { z: 3.68, cy: 0.09, rx: 0.09, ry: 0.05, sq: 0.94 },
  ], matTongue, 18, true, true, 1));

  for (const s of [-1, 1]) {
    tonguePivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.09, 3.58),
        new THREE.Vector3(s * 0.10, 0.08, 4.02),
        new THREE.Vector3(s * 0.18, 0.06, 4.40),
      ], (t) => 0.070 * (1 - 0.82 * t) + 0.010, 10, 7, null, true, true),
      matTongue
    ));
  }

  // LOWER DENTITION: 11 curved asymmetrical battle-worn ivory-amber fangs per side (22 lower).
  const lowerTeeth = [
    { z: 5.76, x: 0.26, y: 0.16, len: 0.46, r: 0.068, rakeZ: 0.04, rakeX: -0.02, collar: false },
    { z: 5.34, x: 0.39, y: 0.12, len: 0.70, r: 0.090, rakeZ: -0.08, rakeX: -0.03, collar: true }, // huge lower canine!
    { z: 4.86, x: 0.48, y: 0.08, len: 0.42, r: 0.064, rakeZ: -0.07, rakeX: -0.01, collar: false },
    { z: 4.38, x: 0.56, y: 0.06, len: 0.54, r: 0.074, rakeZ: -0.09, rakeX: -0.02, collar: true },
    { z: 3.88, x: 0.66, y: 0.04, len: 0.36, r: 0.058, rakeZ: -0.07, rakeX: -0.01, collar: false },
    { z: 3.38, x: 0.77, y: 0.03, len: 0.48, r: 0.068, rakeZ: -0.09, rakeX: -0.02, collar: true },
    { z: 2.86, x: 0.88, y: 0.03, len: 0.34, r: 0.056, rakeZ: -0.07, rakeX: -0.01, collar: false },
    { z: 2.36, x: 1.00, y: 0.03, len: 0.40, r: 0.060, rakeZ: -0.08, rakeX: -0.01, collar: false },
    { z: 1.88, x: 1.10, y: 0.03, len: 0.30, r: 0.050, rakeZ: -0.07, rakeX: 0.00, collar: false },
    { z: 1.44, x: 1.18, y: 0.02, len: 0.25, r: 0.046, rakeZ: -0.06, rakeX: 0.00, collar: false },
    { z: 1.06, x: 1.24, y: 0.02, len: 0.20, r: 0.040, rakeZ: -0.05, rakeX: 0.00, collar: false },
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < lowerTeeth.length; i++) {
      const t = lowerTeeth[i];
      const asym = s > 0 ? (1 - ((i % 3) - 1) * 0.05) : (1 + ((i % 3) - 1) * 0.04);
      buildFang(
        jawPivot,
        new THREE.Vector3(s * t.x, t.y - 0.05, t.z),
        1, t.len * asym, t.r, t.rakeZ, s * t.rakeX, t.collar
      );
    }
  }

  // Dark-plum wet lower alveolar gum ridges.
  const lowerGumRidges = new THREE.Group();
  lowerGumRidges.name = 'lowerGumRidges';
  jawPivot.add(lowerGumRidges);
  for (const s of [-1, 1]) {
    const pts = lowerTeeth.map((t) => new THREE.Vector3(s * (t.x + 0.01), t.y - 0.01, t.z));
    const gum = new THREE.Mesh(
      tubeAlongCurve(pts, (t) => 0.105 + 0.038 * Math.sin(Math.PI * t), 18, 10, null, true, true),
      matGum
    );
    gum.name = 'lowerGumRidge_' + (s < 0 ? 'L' : 'R');
    lowerGumRidges.add(gum);
  }

  // Rugged swept-back bronze-horn jaw spikes & secondary mandibular horns along lower margin.
  const jawSpikes = new THREE.Group();
  jawSpikes.name = 'jawSpikes';
  jawPivot.add(jawSpikes);
  {
    const spikeZ = [0.45, 1.12, 1.80, 2.48, 3.16, 3.84, 4.50];
    for (const s of [-1, 1]) {
      for (let i = 0; i < spikeZ.length; i++) {
        const z = spikeZ[i];
        const tr = profileAt(JAW_RINGS, z);
        const base = new THREE.Vector3(s * (tr.rx * 0.84), tr.cy - tr.ry * 0.24, z);
        const len = (i === 0 ? 1.15 : 0.84 - i * 0.065);
        const dir = new THREE.Vector3(s * 0.62, -0.34, -0.72).normalize();
        const p1 = base.clone().addScaledVector(dir, len * 0.45);
        const p2 = base.clone().addScaledVector(dir, len * 0.82);
        p2.z -= len * 0.16;
        const p3 = base.clone().addScaledVector(dir, len);
        p3.z -= len * 0.34;
        p3.y -= len * 0.10;
        const spike = new THREE.Mesh(
          tubeAlongCurve([base, p1, p2, p3],
            (t) => (0.17 - i * 0.011) * Math.pow(1 - t, 0.82) + 0.012,
            9, 7, hornColor, true, true, 0.06, 4),
          matHorn
        );
        spike.name = 'jawSpike_' + (s < 0 ? 'L' : 'R') + '_' + i;
        jawSpikes.add(spike);
      }
    }
  }

  // Prominent chin beard-like osteoderms swept back along curved mandible underside.
  const chinBeard = new THREE.Group();
  chinBeard.name = 'chinBeard';
  jawPivot.add(chinBeard);
  {
    const beardDefs = [
      { x: 0.0, z: 5.05, len: 0.78, r: 0.16, out: 0.0 },
      { x: 0.0, z: 4.35, len: 1.14, r: 0.20, out: 0.0 },
      { x: 0.0, z: 3.60, len: 1.32, r: 0.22, out: 0.0 },
      { x: 0.0, z: 2.90, len: 1.08, r: 0.19, out: 0.0 },
      { x: 0.0, z: 2.24, len: 0.84, r: 0.16, out: 0.0 },
      { x: -0.30, z: 4.70, len: 0.62, r: 0.14, out: -1 },
      { x: 0.30, z: 4.70, len: 0.62, r: 0.14, out: 1 },
      { x: -0.34, z: 3.96, len: 0.92, r: 0.16, out: -1 },
      { x: 0.34, z: 3.96, len: 0.92, r: 0.16, out: 1 },
      { x: -0.32, z: 3.22, len: 0.88, r: 0.15, out: -1 },
      { x: 0.32, z: 3.22, len: 0.88, r: 0.15, out: 1 },
      { x: -0.28, z: 2.50, len: 0.66, r: 0.13, out: -1 },
      { x: 0.28, z: 2.50, len: 0.66, r: 0.13, out: 1 },
    ];
    for (const b of beardDefs) {
      const tr = profileAt(JAW_RINGS, b.z);
      const baseY = tr.cy - tr.ry - (tr.keel || 0) * 0.45 + 0.12;
      const base = new THREE.Vector3(b.x, baseY, b.z);
      const dir = new THREE.Vector3(b.out * 0.16, -0.46, -0.85).normalize();
      const root = base.clone().add(new THREE.Vector3(0, 0.12, 0.10));
      const mid1 = base.clone().addScaledVector(dir, b.len * 0.36);
      const mid2 = base.clone().addScaledVector(dir, b.len * 0.74);
      mid2.z -= b.len * 0.05;
      const tip = base.clone().addScaledVector(dir, b.len);
      tip.z -= b.len * 0.20;
      tip.y += b.len * 0.16;
      const spike = new THREE.Mesh(
        tubeAlongCurve(
          [root, mid1, mid2, tip],
          (t) => (b.r * (1 + 0.18 * Math.exp(-t * 9))) * Math.pow(1 - t, 0.82) + 0.014,
          10, 8, hornColor, true, true, 0.06, 4
        ),
        matHorn
      );
      spike.name = 'chinBeardSpike_' + (b.out < 0 ? 'L' : b.out > 0 ? 'R' : 'C') + '_' + b.z.toFixed(2);
      chinBeard.add(spike);
    }
  }

  // V6 DARK WET STRIATED 13x11 FLESHY BUCCAL JAW-HINGE MUSCLE WEBS
  // Seated cleanly behind the rear teeth (no bright vertical edge sticking out!)
  // + organic tapered cheek masseter muscle pad (NO straight horizontal cylinder sticking out!).
  const BUC_U = 13;
  const BUC_V = 11;
  const buccalPanels = [];
  const cheekFlaps = [];
  const _bucUp = new THREE.Vector3();
  const _bucLo = new THREE.Vector3();
  const _bucPt = new THREE.Vector3();

  for (const s of [-1, 1]) {
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.92, -0.38, -0.25),
      new THREE.Vector3(s * 1.18, -0.46, 0.56),
      new THREE.Vector3(s * 1.14, -0.50, 1.38),
      new THREE.Vector3(s * 1.00, -0.54, 2.15),
    ]);
    const lowerCurveLocal = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.88, 0.02, -0.28),
      new THREE.Vector3(s * 1.06, 0.03, 0.48),
      new THREE.Vector3(s * 1.02, 0.04, 1.28),
      new THREE.Vector3(s * 0.90, 0.04, 1.98),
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
    mesh.name = 'buccalMembrane_' + (s < 0 ? 'L' : 'R');
    mesh.frustumCulled = false;
    headGroup.add(mesh);
    buccalPanels.push({ side: s, mesh, geo, positions, upperSamples, lowerSamplesLocal });

    // Organic sculpted cheek masseter pad smoothly hugging the rear jaw hinge.
    const flap = new THREE.Group();
    flap.name = 'cheekFlap_' + (s < 0 ? 'L' : 'R');
    flap.position.set(s * 1.28, -0.62, 0.20);
    headGroup.add(flap);
    flap.add(sculptedMesh([
      { z: -0.72, cx: -s * 0.08, cy: 0.08, rx: 0.24, ry: 0.56, sq: 0.86 },
      { z: -0.05, cx: 0.00, cy: 0.00, rx: 0.28, ry: 0.66, sq: 0.84 },
      { z: 0.58, cx: -s * 0.06, cy: -0.06, rx: 0.20, ry: 0.44, sq: 0.86 },
      { z: 1.05, cx: -s * 0.14, cy: -0.08, rx: 0.04, ry: 0.12, sq: 0.94 },
    ], matSkull, 14, true, true, 0.5));
    cheekFlaps.push(flap);
  }

  const _jawMat = new THREE.Matrix4();
  const _jawOne = new THREE.Vector3(1, 1, 1);

  function updateBuccalMembranes(jawRad) {
    const openFrac = Math.min(1, jawRad / VERMITHOR.jawMaxRad);
    _jawMat.compose(jawPivot.position, jawPivot.quaternion, _jawOne);

    for (let i = 0; i < cheekFlaps.length; i++) {
      cheekFlaps[i].rotation.x = jawRad * 0.44;
    }

    for (let pi = 0; pi < buccalPanels.length; pi++) {
      const P = buccalPanels[pi];
      const s = P.side;
      const arr = P.positions;
      for (let iu = 0; iu < BUC_U; iu++) {
        const u = iu / (BUC_U - 1);
        _bucUp.copy(P.upperSamples[iu]);
        _bucLo.copy(P.lowerSamplesLocal[iu]).applyMatrix4(_jawMat);
        for (let iv = 0; iv < BUC_V; iv++) {
          const v = iv / (BUC_V - 1);
          const sv = Math.sin(Math.PI * v);
          const fold = Math.sin(Math.PI * u) * Math.sin(v * Math.PI * 3.0 + 0.5) * 0.032;
          _bucPt.copy(_bucUp).lerp(_bucLo, v);
          _bucPt.x -= s * ((0.08 + 0.28 * openFrac) * sv * (0.35 + 0.65 * u) + fold);
          _bucPt.z -= (0.14 + 0.62 * openFrac) * sv * (u * u);
          const idx = (iv * BUC_U + iu) * 3;
          arr[idx] = _bucPt.x;
          arr[idx + 1] = _bucPt.y;
          arr[idx + 2] = _bucPt.z;
        }
      }
      P.geo.attributes.position.needsUpdate = true;
      P.geo.computeVertexNormals();
    }
  }

  /* -- 5 ultra-delicate curved glistening roar saliva filaments (jawRad > 0.25) -- */
  const SAL_SEGS = 12;
  const SAL_RAD = 6;
  const salivaGroup = new THREE.Group();
  salivaGroup.name = 'salivaStrands';
  salivaGroup.visible = false;
  headGroup.add(salivaGroup);

  const salivaStrands = [];
  {
    const salDefs = [
      { s: 1, up: upperTeeth[4], lo: lowerTeeth[3], baseR: 0.013, sagIn: 0.11, sagBack: 0.22, phase: 0.5 },
      { s: -1, up: upperTeeth[5], lo: lowerTeeth[4], baseR: 0.011, sagIn: 0.12, sagBack: 0.24, phase: 1.8 },
      { s: 1, up: upperTeeth[6], lo: lowerTeeth[5], baseR: 0.014, sagIn: 0.13, sagBack: 0.26, phase: 3.0 },
      { s: -1, up: upperTeeth[7], lo: lowerTeeth[6], baseR: 0.010, sagIn: 0.12, sagBack: 0.28, phase: 4.3 },
      { s: 1, up: upperTeeth[8], lo: lowerTeeth[7], baseR: 0.010, sagIn: 0.11, sagBack: 0.26, phase: 5.4 },
    ];
    const stride = SAL_RAD + 1;
    for (let si = 0; si < salDefs.length; si++) {
      const sd = salDefs[si];
      const upAnchor = new THREE.Vector3(sd.s * sd.up.x, sd.up.y - sd.up.len * 0.62, sd.up.z);
      const loLocal = new THREE.Vector3(sd.s * sd.lo.x, sd.lo.y + sd.lo.len * 0.62, sd.lo.z);
      const positions = new Float32Array((SAL_SEGS + 1) * stride * 3);
      const indices = [];
      for (let i = 0; i < SAL_SEGS; i++) {
        for (let j = 0; j < SAL_RAD; j++) {
          const a = i * stride + j;
          const b = a + stride;
          indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      const geo = G(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo, matSaliva);
      mesh.name = 'salivaStrand_' + si;
      mesh.frustumCulled = false;
      mesh.userData.noShadow = true;
      mesh.renderOrder = 3;
      salivaGroup.add(mesh);
      salivaStrands.push({ sd, upAnchor, loLocal, geo, positions });
    }
  }

  const _salLo = new THREE.Vector3();
  const _salDir = new THREE.Vector3();
  const _salU = new THREE.Vector3();
  const _salV = new THREE.Vector3();
  const _salCenter = new THREE.Vector3();
  const _salRef = new THREE.Vector3(0, 0, 1);

  function updateSaliva(jawRad, time) {
    const show = jawRad > 0.25;
    salivaGroup.visible = show;
    if (!show) return;
    const visFrac = THREE.MathUtils.smoothstep(jawRad, 0.25, 0.56);
    matSaliva.opacity = 0.30 * visFrac;
    _jawMat.compose(jawPivot.position, jawPivot.quaternion, _jawOne);

    const stride = SAL_RAD + 1;
    for (let si = 0; si < salivaStrands.length; si++) {
      const st = salivaStrands[si];
      const sd = st.sd;
      _salLo.copy(st.loLocal).applyMatrix4(_jawMat);
      _salDir.subVectors(_salLo, st.upAnchor).normalize();
      _salU.crossVectors(_salDir, _salRef);
      if (_salU.lengthSq() < 1e-4) _salU.set(1, 0, 0);
      else _salU.normalize();
      _salV.crossVectors(_salDir, _salU).normalize();

      const arr = st.positions;
      const sway = Math.sin(time * 8.5 + sd.phase) * 0.024 * visFrac;
      for (let i = 0; i <= SAL_SEGS; i++) {
        const t = i / SAL_SEGS;
        const sinT = Math.sin(Math.PI * t);
        _salCenter.copy(st.upAnchor).lerp(_salLo, t);
        _salCenter.x -= sd.s * sd.sagIn * sinT + sway * sinT;
        _salCenter.z -= sd.sagBack * sinT;
        const waist = 0.0034 + sd.baseR * Math.pow(Math.abs(2 * t - 1), 2.5);
        const bead = 0.0028 * Math.exp(-((t - 0.55) * (t - 0.55)) / 0.015);
        const r = waist + bead;
        for (let j = 0; j <= SAL_RAD; j++) {
          const ang = (j / SAL_RAD) * TAU;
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

  /* ==================================================================== *
   * V6 — TRUE 3D SCULPTED BRONZE OSTEODERM ARMOR CARPET (860+ scales)
   *      + CRANIAL / JAW DERMAL THORNS (~70 instances)
   * ==================================================================== */
  {
    const rngO = makeRng(0x0c7e0d);
    const scFwd = new THREE.Vector3(0, 0, 1);
    const pushScaleDef = (defs, pos, normal, forward, width, height, length) => {
      defs.push({
        pos: pos.clone(),
        normal: normal.clone(),
        forward: (forward || scFwd).clone(),
        width,
        height,
        length,
      });
    };

    // 1) Skull crown, snout bridge, lateral snouts & brow shelves
    const skullDefs = [];
    const crownZ = [-0.30, 0.08, 0.46, 0.84, 1.22, 1.60, 1.98, 2.34];
    const crownOff = [-0.95, -0.48, 0.0, 0.48, 0.95];
    for (let r = 0; r < crownZ.length; r++) {
      for (let c = 0; c < crownOff.length; c++) {
        const z = crownZ[r] + (c % 2 === 0 ? 0.05 : -0.05);
        const ang = Math.PI * 0.5 + crownOff[c] + (r % 2 === 0 ? 0.04 : -0.04);
        const fr = loftSurfaceFrame(SKULL_RINGS, z, ang);
        pushScaleDef(skullDefs, fr.pos, fr.normal, scFwd,
          0.26 + rngO() * 0.14, 0.22 + rngO() * 0.12, 0.40 + rngO() * 0.24);
      }
    }
    const snoutRows = 13;
    const snoutOff = [-0.70, -0.23, 0.23, 0.70];
    for (let r = 0; r < snoutRows; r++) {
      const zBase = 2.50 + r * 0.27;
      for (let c = 0; c < snoutOff.length; c++) {
        const z = zBase + (c % 2 === 0 ? 0.045 : -0.045);
        const ang = Math.PI * 0.5 + snoutOff[c] + (r % 2 === 0 ? 0.05 : -0.05);
        // Keep flared nostril hoods unobstructed!
        if (z > 4.90 && Math.abs(snoutOff[c]) > 0.40) continue;
        const fr = loftSurfaceFrame(SKULL_RINGS, z, ang);
        pushScaleDef(skullDefs, fr.pos, fr.normal, scFwd,
          0.22 + rngO() * 0.12, 0.17 + rngO() * 0.09, 0.34 + rngO() * 0.22);
      }
    }
    const snoutLatZ = [2.65, 3.35, 4.05, 4.75];
    for (let r = 0; r < snoutLatZ.length; r++) {
      for (const s of [-1, 1]) {
        for (let c = 0; c < 2; c++) {
          const a = 0.24 + c * 0.46;
          const ang = s > 0 ? a : Math.PI - a;
          const fr = loftSurfaceFrame(SKULL_RINGS, snoutLatZ[r] + (c === 0 ? 0.04 : -0.04), ang);
          pushScaleDef(skullDefs, fr.pos, fr.normal, scFwd,
            0.24 + rngO() * 0.10, 0.17 + rngO() * 0.08, 0.32 + rngO() * 0.16);
        }
      }
    }
    const browPath = [
      { x: 1.44, y: 0.80, z: 0.24 },
      { x: 1.68, y: 0.98, z: 0.60 },
      { x: 1.90, y: 1.12, z: 0.98 },
      { x: 1.98, y: 1.20, z: 1.38 },
      { x: 1.94, y: 1.14, z: 1.76 },
      { x: 1.78, y: 1.04, z: 2.12 },
      { x: 1.54, y: 0.88, z: 2.44 },
    ];
    for (const s of [-1, 1]) {
      for (let i = 0; i < browPath.length; i++) {
        const b = browPath[i];
        const pos = new THREE.Vector3(s * (b.x + (rngO() - 0.5) * 0.04), b.y + 0.05, b.z);
        const normal = new THREE.Vector3(s * 0.52, 0.74, 0.16).normalize();
        pushScaleDef(skullDefs, pos, normal, scFwd,
          0.26 + rngO() * 0.11, 0.18 + rngO() * 0.08, 0.36 + rngO() * 0.20);
      }
    }
    addOsteodermInstances(headGroup, skullDefs, 'osteoScales_skull', matOsteoderm);

    // Lower jaw armored osteoderms (~56 on jawPivot)
    const jawDefs = [];
    const jawAngs = [-0.24, -0.68, -1.16, Math.PI + 0.24, Math.PI + 0.68, Math.PI + 1.16, -Math.PI * 0.5];
    for (let z = 0.45; z <= 5.30; z += 0.66) {
      for (let ai = 0; ai < jawAngs.length; ai++) {
        const fr = loftSurfaceFrame(JAW_RINGS, z + ((ai % 2) - 0.5) * 0.16, jawAngs[ai]);
        const sc = 0.26 + rngO() * 0.11;
        pushScaleDef(jawDefs, fr.pos, fr.normal, scFwd, sc, sc * 0.72, sc * 1.48);
      }
    }
    addOsteodermInstances(jawPivot, jawDefs, 'osteoScales_jaw', matOsteoderm);

    // Cranial & mandible bronze dermal thorns (~70 total)
    const headThorns = [];
    const skullThornZ = [-0.30, 0.12, 0.54, 0.96, 1.38, 1.80, 2.30, 2.90];
    const skullThornAngs = [0.36, -0.36, 0.82, -0.82, 1.32, -1.32];
    for (let r = 0; r < skullThornZ.length; r++) {
      const z = skullThornZ[r];
      for (let ai = 0; ai < skullThornAngs.length; ai++) {
        if (z > 0.88 && z < 2.24 && ai >= 4) continue;
        if (z > 2.24 && ai >= 2) continue;
        const ang = Math.PI * 0.5 + skullThornAngs[ai] + (thornRng() - 0.5) * 0.08;
        const h = (0.38 - r * 0.024) * (0.78 + thornRng() * 0.40);
        headThorns.push(makeLoftThornEntry(SKULL_RINGS, z, ang, h * 0.40, h, 0.20, 0.34, ai < 2 ? 1 : -1));
      }
    }
    createInstancedThorns(headGroup, 'headThorns', headThorns);

    const jawThorns = [];
    for (let z = 0.35; z <= 4.55; z += 0.56) {
      for (const s of [-1, 1]) {
        const ang = s > 0 ? -0.34 : Math.PI + 0.34;
        const h = (0.36 - (z / 5.8) * 0.14) * (0.80 + thornRng() * 0.36);
        jawThorns.push(makeLoftThornEntry(JAW_RINGS, z, ang, h * 0.40, h, 0.18, 0.36, 2));
      }
    }
    createInstancedThorns(jawPivot, 'jawThorns', jawThorns);

    // 2) Neck dorsal & lateral 3D osteoderms (8 segs x 24 = 192)
    for (let i = 0; i < NECK_SEG_COUNT; i++) {
      const seg = neckSegments[i];
      const rings = neckRingTables[i];
      const defs = [];
      for (let r = 0; r < 3; r++) {
        const z = NECK_SEG_LEN * (0.16 + r * 0.34);
        for (let c = 0; c < 8; c++) {
          const off = -1.22 + c * (2.44 / 7);
          const ang = Math.PI * 0.5 + off + (r % 2 === 0 ? 0.03 : -0.03);
          const fr = loftSurfaceFrame(rings, z, ang);
          pushScaleDef(defs, fr.pos, fr.normal, scFwd,
            0.34 + rngO() * 0.15, 0.26 + rngO() * 0.12, 0.48 + rngO() * 0.28);
        }
      }
      addOsteodermInstances(seg, defs, 'osteoScales_neck_' + i, matOsteoderm);
    }

    // 3) Torso shoulder pauldrons + dorsal back flanks (140 on torsoGroup)
    const torsoDefs = [];
    for (const s of [-1, 1]) {
      for (let r = 0; r < 10; r++) {
        const z = 3.30 + r * 0.80;
        for (let c = 0; c < 4; c++) {
          const a = 0.48 + c * 0.27;
          const ang = s > 0 ? a : Math.PI - a;
          const fr = loftSurfaceFrame(TORSO_RINGS, z + (c % 2 === 0 ? 0.04 : -0.04), ang);
          pushScaleDef(torsoDefs, fr.pos, fr.normal, scFwd,
            0.44 + rngO() * 0.22, 0.34 + rngO() * 0.16, 0.66 + rngO() * 0.34);
        }
      }
      for (let r = 0; r < 10; r++) {
        const z = -4.50 + r * 0.82;
        for (let c = 0; c < 3; c++) {
          const a = 1.02 + c * 0.21;
          const ang = s > 0 ? a : Math.PI - a;
          const fr = loftSurfaceFrame(TORSO_RINGS, z + (c % 2 === 0 ? 0.04 : -0.04), ang);
          pushScaleDef(torsoDefs, fr.pos, fr.normal, scFwd,
            0.42 + rngO() * 0.20, 0.32 + rngO() * 0.15, 0.64 + rngO() * 0.30);
        }
      }
    }
    addOsteodermInstances(torsoGroup, torsoDefs, 'osteoScales_torso', matOsteoderm);

    // 4) Massive thickened hind-leg haunches (10 rows x 5 cols x 2 legs = 100)
    for (const s of [-1, 1]) {
      const pivot = s < 0 ? leftLegPivot : rightLegPivot;
      const hip = new THREE.Vector3(0, 0.30, 0.10);
      const knee = new THREE.Vector3(s * 1.15, -4.35, 2.15);
      const haunchMid = hip.clone().lerp(knee, 0.46);
      haunchMid.x += s * 0.48;
      haunchMid.z += 0.36;
      const hCurve = new THREE.CatmullRomCurve3([hip, haunchMid, knee]);
      const axis = knee.clone().sub(hip).normalize();
      const ulat = new THREE.Vector3(s, 0, 0);
      ulat.addScaledVector(axis, -ulat.dot(axis)).normalize();
      const ufront = new THREE.Vector3().crossVectors(axis, ulat).normalize();
      const defs = [];
      for (let r = 0; r < 10; r++) {
        const t = 0.08 + r * 0.088;
        const center = hCurve.getPoint(t);
        const rad = 2.28 * (1 - 0.38 * t) + 0.62 * Math.sin(Math.PI * t);
        for (let c = 0; c < 5; c++) {
          const phi = -1.0 + c * 0.50 + (r % 2 === 0 ? 0.04 : -0.04);
          const radial = new THREE.Vector3()
            .addScaledVector(ulat, Math.cos(phi))
            .addScaledVector(ufront, Math.sin(phi))
            .normalize();
          const pos = center.clone().addScaledVector(radial, rad * 0.96);
          pushScaleDef(defs, pos, radial, axis.clone().negate(),
            0.46 + rngO() * 0.22, 0.34 + rngO() * 0.16, 0.68 + rngO() * 0.34);
        }
      }
      addOsteodermInstances(pivot, defs, 'osteoScales_haunch_' + (s < 0 ? 'L' : 'R'), matOsteoderm);
    }

    // 5) Tail ridge / upper flanks (12 segments x 20 = 240)
    for (let i = 0; i < TAIL_SEG_COUNT; i++) {
      const seg = tailSegments[i];
      const rings = tailRingTables[i];
      const len = tailLengths[i];
      const defs = [];
      for (let r = 0; r < 4; r++) {
        const z = -len * (0.12 + r * 0.24);
        for (let c = 0; c < 5; c++) {
          const off = -1.0 + c * 0.5 + (r % 2 === 0 ? 0.04 : -0.04);
          const ang = Math.PI * 0.5 + off;
          const fr = loftSurfaceFrame(rings, z, ang);
          const scaleK = 1 - (i / TAIL_SEG_COUNT) * 0.65;
          pushScaleDef(defs, fr.pos, fr.normal, scFwd,
            (0.28 + rngO() * 0.16) * scaleK, (0.22 + rngO() * 0.12) * scaleK, (0.44 + rngO() * 0.26) * scaleK);
        }
      }
      addOsteodermInstances(seg, defs, 'osteoScales_tail_' + i, matOsteoderm);
    }
  }

  /* ==================================================================== *
   * PHASE 3 — MASSIVE LOAD-BEARING WAR-DRAGON WINGS (exact 130.0 m span,
   *           ~27 m chord, DEEPLY SCALLOPED BAT-WING PLAGIOPATAGIUM ARCH,
   *           ZERO wing-to-hip gap, organic branching wing vessels!)
   * ==================================================================== */

  const WING_HUMERUS_X = 13.2;
  const WING_FOREARM_X = 15.0;
  const WING_FINGER_X = 31.45; // 5.35 + 13.2 + 15.0 + 31.45 = 65.00 m / wing => 130.0 m exact!
  const MEM_COLS = 22;
  const MEM_ROWS = 16;

  const _pt = new THREE.Vector3();
  const _oneVec = new THREE.Vector3(1, 1, 1);
  const _scallopDir = new THREE.Vector3();

  function samplePolyline(pts, v, out) {
    const seg = pts.length - 1;
    const f = Math.min(0.9999, Math.max(0, v)) * seg;
    const i = Math.floor(f);
    const t = f - i;
    const a = pts[i];
    const b = pts[Math.min(seg, i + 1)];
    out.set(
      a.x + (b.x - a.x) * t,
      a.y + (b.y - a.y) * t,
      a.z + (b.z - a.z) * t
    );
    return out;
  }

  const wings = [];

  function buildWing(side) {
    const pivot = side < 0 ? leftWingPivot : rightWingPivot;
    const sideName = side < 0 ? 'L' : 'R';

    const elbowPos = new THREE.Vector3(side * WING_HUMERUS_X, 1.6, -2.2);
    const wristPos = new THREE.Vector3(side * WING_FOREARM_X, -0.8, 2.6);

    // Massive thickened craggy load-bearing wing humerus (shoulder -> elbow).
    const humMid = elbowPos.clone().multiplyScalar(0.5);
    humMid.y += 0.50;
    const humPts = [new THREE.Vector3(0, 0, 0), humMid, elbowPos];
    const humGeo = craggyDisplace(
      tubeAlongCurve(humPts, (t) => 1.56 * (1 - 0.34 * t) + 0.42 * Math.sin(t * Math.PI), 18, 16, null, true, true),
      0.082, 1.35, 0.20, side > 0 ? 11.2 : 14.8, 'x'
    );
    pivot.add(new THREE.Mesh(humGeo, matScale));

    // Craggy bronze humerus leading & dorsal crest thorns (26/wing).
    {
      const humCurve = new THREE.CatmullRomCurve3(humPts);
      const humThorns = [];
      for (let hi = 0; hi < 26; hi++) {
        const t = 0.08 + (hi / 25) * 0.86;
        const cPt = humCurve.getPoint(t);
        const rad = 1.56 * (1 - 0.34 * t) + 0.42 * Math.sin(t * Math.PI);
        const lane = hi % 2;
        const outDir = lane === 0
          ? new THREE.Vector3(0, 0.82, 0.56).normalize()
          : new THREE.Vector3(0, 0.74, -0.66).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.93);
        const h = (0.60 - 0.14 * t) * (0.76 + thornRng() * 0.44);
        humThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(-side * 0.4, 0, 1), h * 0.38, h, 0.28, lane));
      }
      createInstancedThorns(pivot, 'humerusThorns_' + sideName, humThorns);
    }

    pivot.add(spikeMesh(
      new THREE.Vector3(side * 0.8, 1.35, -0.4),
      new THREE.Vector3(side * 0.45, 0.85, -0.35),
      0.46, 1.25, matPlate
    ));

    // Elbow pivot.
    const elbow = new THREE.Group();
    elbow.name = 'elbowPivot_' + sideName;
    elbow.position.copy(elbowPos);
    pivot.add(elbow);

    // Massive thickened craggy wing forearm (elbow -> wrist).
    const foreMid = wristPos.clone().multiplyScalar(0.5);
    foreMid.y += 0.32;
    const forePts = [new THREE.Vector3(0, 0, 0), foreMid, wristPos];
    const foreGeo = craggyDisplace(
      tubeAlongCurve(forePts, (t) => 1.08 * (1 - 0.38 * t) + 0.26 * Math.sin(t * Math.PI), 18, 14, null, true, true),
      0.062, 1.55, 0.20, side > 0 ? 17.5 : 21.3, 'x'
    );
    elbow.add(new THREE.Mesh(foreGeo, matScale));

    // Craggy bronze forearm leading, dorsal & trailing ulna thorns (38/wing).
    {
      const foreCurve = new THREE.CatmullRomCurve3(forePts);
      const foreThorns = [];
      for (let fi = 0; fi < 38; fi++) {
        const t = 0.05 + (fi / 37) * 0.90;
        const cPt = foreCurve.getPoint(t);
        const rad = 1.08 * (1 - 0.38 * t) + 0.26 * Math.sin(t * Math.PI);
        const lane = fi % 3;
        const outDir = lane === 0
          ? new THREE.Vector3(0, 0.76, 0.65).normalize()
          : lane === 1
            ? new THREE.Vector3(0, 0.96, 0.08).normalize()
            : new THREE.Vector3(0, 0.52, -0.85).normalize();
        const sPos = cPt.clone().addScaledVector(outDir, rad * 0.93);
        const h = (0.50 - 0.16 * t) * (0.76 + thornRng() * 0.44);
        foreThorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(-side * 0.35, 0, 1), h * 0.38, h, 0.28, lane === 0 ? 1 : -1));
      }
      createInstancedThorns(elbow, 'forearmThorns_' + sideName, foreThorns);
    }

    // Heavy elbow olecranon spur.
    elbow.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.16, -0.26),
        new THREE.Vector3(-side * 0.52, 0.48, -1.38),
        new THREE.Vector3(-side * 0.88, 0.36, -2.45),
      ], (t) => 0.32 * Math.pow(1 - t, 0.80) + 0.015, 14, 9, hornColor, true, true, 0.06, 4),
      matHorn
    ));

    // Wrist carpal block + massive double curved wing-thumb claws w/ keratin collars.
    const wrist = new THREE.Group();
    wrist.name = 'wristPivot_' + sideName;
    wrist.position.copy(wristPos);
    elbow.add(wrist);

    const carpalBlock = new THREE.Mesh(G(new THREE.SphereGeometry(0.72, 12, 10)), matScale);
    carpalBlock.scale.set(1.22, 0.86, 1.32);
    wrist.add(carpalBlock);

    const wingClaw = new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.60, 0.38, 1.05),
        new THREE.Vector3(side * 0.92, 0.68, 2.10),
        new THREE.Vector3(side * 0.72, 0.76, 2.95),
      ], (t) => 0.34 * Math.pow(1 - t, 0.85) + 0.014, 16, 10, hornColor, true, true, 0.06, 4),
      matHorn
    );
    wingClaw.name = 'wingClaw_' + sideName;
    wrist.add(wingClaw);

    const wingThumbClaw = new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(side * 0.12, 0.10, 0.12),
        new THREE.Vector3(-side * 0.20, 0.52, 1.02),
        new THREE.Vector3(-side * 0.40, 0.86, 1.85),
        new THREE.Vector3(-side * 0.54, 0.98, 2.50),
      ], (t) => 0.25 * Math.pow(1 - t, 0.85) + 0.012, 14, 9, hornColor, true, true, 0.06, 4),
      matHorn
    );
    wingThumbClaw.name = 'wingThumbClaw_' + sideName;
    wrist.add(wingThumbClaw);

    const mainClawBase = new THREE.Vector3(0, 0, 0);
    const mainClawDir = new THREE.Vector3(side * 0.60, 0.38, 1.05).normalize();
    const wingCollar0 = new THREE.Mesh(
      tubeAlongCurve([
        mainClawBase.clone().addScaledVector(mainClawDir, -0.14),
        mainClawBase.clone().addScaledVector(mainClawDir, 0.10),
        mainClawBase.clone().addScaledVector(mainClawDir, 0.38),
      ], (t) => 0.40 * (1 - 0.34 * t) * (1 + 0.14 * Math.exp(-t * 7)), 12, 10, hornColor, true, true),
      matHorn
    );
    wingCollar0.name = 'wingClawCollar_' + sideName + '_0';
    wrist.add(wingCollar0);

    const thumbBase = new THREE.Vector3(side * 0.12, 0.10, 0.12);
    const thumbDir = new THREE.Vector3(-side * 0.20, 0.52, 1.02).sub(thumbBase).normalize();
    const wingCollar1 = new THREE.Mesh(
      tubeAlongCurve([
        thumbBase.clone().addScaledVector(thumbDir, -0.12),
        thumbBase.clone().addScaledVector(thumbDir, 0.08),
        thumbBase.clone().addScaledVector(thumbDir, 0.32),
      ], (t) => 0.30 * (1 - 0.34 * t) * (1 + 0.14 * Math.exp(-t * 7)), 12, 10, hornColor, true, true),
      matHorn
    );
    wingCollar1.name = 'wingClawCollar_' + sideName + '_1';
    wrist.add(wingCollar1);

    // 4 strengthened elongated wing-finger bones — preserving ~27 m broad chord
    // AND exact 130.0 m wingspan!
    const fingerChains = [
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 10.4, 0.90, 2.20),
        new THREE.Vector3(side * 21.0, 1.20, 3.60),
        new THREE.Vector3(side * WING_FINGER_X, 0.90, 4.40),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 8.9, 0.25, -3.20),
        new THREE.Vector3(side * 18.0, -0.35, -6.00),
        new THREE.Vector3(side * 26.3, -1.00, -8.40),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 7.2, -0.15, -6.80),
        new THREE.Vector3(side * 13.9, -0.90, -12.00),
        new THREE.Vector3(side * 19.6, -1.60, -16.20),
      ],
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 5.2, -0.45, -9.60),
        new THREE.Vector3(side * 9.6, -1.10, -16.80),
        new THREE.Vector3(side * 13.6, -1.80, -22.80),
      ],
    ];

    const fingerGroups = [];
    const fingerJoints = [];
    for (let f = 0; f < fingerChains.length; f++) {
      const chain = fingerChains[f];
      const fg = new THREE.Group();
      fg.name = 'wingFinger_' + sideName + '_' + f;
      wrist.add(fg);
      fingerGroups.push(fg);
      fingerJoints.push(chain.map((p) => p.clone()));

      for (let j = 0; j < chain.length - 1; j++) {
        const a = chain[j];
        const b = chain[j + 1];
        const mid = a.clone().lerp(b, 0.5);
        mid.y += 0.18;
        // Strengthened load-bearing finger bones!
        const r0 = (f === 0 ? 0.42 : 0.35) - j * 0.072;
        const bone = new THREE.Mesh(
          tubeAlongCurve([a, mid, b], (t) => r0 * (1 - 0.54 * t) + 0.032, 10, 9, null, true, true),
          f === 0 ? matScale : matScaleDark
        );
        bone.name = 'wingFingerBone_' + sideName + '_' + f + '_' + j;
        fg.add(bone);

        if (j >= 1) {
          const joint = chain[j];
          const boss = bossMesh(
            joint,
            0.44 - j * 0.055, 0.36 - j * 0.045, 0.48 - j * 0.050,
            matPlate,
            [0, 0, side * 0.2]
          );
          boss.name = 'wingKnuckleBoss_' + sideName + '_' + f + '_' + j;
          fg.add(boss);
          const spur = spikeMesh(
            joint.clone().add(new THREE.Vector3(0, 0.24, 0)),
            new THREE.Vector3(side * 0.18, 0.95, -0.15),
            0.13, 0.42 - j * 0.06, matPlate
          );
          spur.name = 'wingKnuckleSpur_' + sideName + '_' + f + '_' + j;
          fg.add(spur);
        }
      }

      // Craggy bronze leading-edge crest thorns along finger-0 (stops before wingtip -> 130.0m exact!).
      if (f === 0) {
        const f0Curve = new THREE.CatmullRomCurve3(chain);
        const f0Thorns = [];
        for (let ti = 0; ti < 28; ti++) {
          const t = 0.04 + (ti / 27) * 0.80;
          const cPt = f0Curve.getPoint(t);
          const rBone = 0.42 * (1 - 0.62 * t) + 0.05;
          const outDir = new THREE.Vector3(0, 0.72 + (ti % 2) * 0.22, 0.68 - (ti % 2) * 0.22).normalize();
          const sPos = cPt.clone().addScaledVector(outDir, rBone * 0.92);
          const h = (0.40 - 0.22 * t) * (0.78 + thornRng() * 0.42);
          f0Thorns.push(makeCurveThornEntry(sPos, outDir, new THREE.Vector3(-side * 0.5, 0, 0.85), h * 0.38, h, 0.30, 1));
        }
        createInstancedThorns(fg, 'wingLeadThorns_' + sideName, f0Thorns);
      }
    }

    // Body-flank anchor line embedded seamlessly inside the muscular torso & pelvis flanks
    // (ZERO rear wing-to-hip gap in flight or idle!).
    const anchorRow = [
      new THREE.Vector3(side * 4.10, 15.55, 5.80),
      new THREE.Vector3(side * 3.30, 14.20, 1.40),
      new THREE.Vector3(side * 2.55, 13.00, -2.50),
      new THREE.Vector3(side * 1.60, 12.35, -6.40),
    ];

    const _mP = new THREE.Matrix4();
    const _mE = new THREE.Matrix4();
    const _mW = new THREE.Matrix4();
    const _mF = new THREE.Matrix4();

    function fingerSource(idx) {
      return (out4) => {
        const joints = fingerJoints[idx];
        const fg = fingerGroups[idx];
        _mF.compose(fg.position, fg.quaternion, _oneVec);
        for (let k = 0; k < 4; k++) {
          _pt.copy(joints[k])
            .applyMatrix4(_mF)
            .applyMatrix4(_mW)
            .applyMatrix4(_mE)
            .applyMatrix4(_mP);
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
    function chordSource(out4) {
      const sh = _scallopDir.copy(pivot.position);
      const wr = tmpV.copy(wristPos).applyMatrix4(_mE).applyMatrix4(_mP);
      for (let k = 0; k < 4; k++) {
        out4[k].copy(sh).lerp(wr, k / 3);
      }
    }
    function flankSource(out4) {
      for (let k = 0; k < 4; k++) out4[k].copy(anchorRow[k]);
    }

    // Dramatic sweeping bat-wing trailing scallops — especially the inner
    // plagiopatagium arch (panel 0: 10.6 m concave arch from finger3 -> pelvis!).
    const panelDefs = [
      { a: fingerSource(3), b: flankSource, scallop: 10.6, isInner: true, camber: 1.7, wrinkle: 0.10 },
      { a: fingerSource(3), b: fingerSource(2), scallop: 4.6, isInner: false, camber: 1.5, wrinkle: 0.08 },
      { a: fingerSource(2), b: fingerSource(1), scallop: 4.2, isInner: false, camber: 1.4, wrinkle: 0.08 },
      { a: fingerSource(1), b: fingerSource(0), scallop: 3.4, isInner: false, camber: 1.3, wrinkle: 0.08 },
      { a: armSource, b: chordSource, scallop: 0.5, isInner: false, camber: 0.7, wrinkle: 0.05 },
    ];

    const membraneGroup = new THREE.Group();
    membraneGroup.name = 'wingMembrane_' + sideName;
    torsoGroup.add(membraneGroup);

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
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      G(geo);
      const m = new THREE.Mesh(geo, matMembrane);
      m.name = 'wingPanel_' + sideName + '_' + pIdx;
      m.frustumCulled = false;
      membraneGroup.add(m);
      panels.push({
        def,
        geo,
        positions,
        srcA: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
        srcB: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
      });
    }

    // Dynamic taut leading-edge propatagial elastic tendon cord (shoulder -> wrist).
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
    const propCordMesh = new THREE.Mesh(propCordGeo, matScaleDark);
    propCordMesh.name = 'propatagiumCord_' + sideName;
    propCordMesh.frustumCulled = false;
    torsoGroup.add(propCordMesh);

    wings.push({
      side,
      sideName,
      pivot,
      elbow,
      wrist,
      fingerGroups,
      fingerJoints,
      panels,
      anchorRow,
      propCord: { geo: propCordGeo, pos: propCordPos, segs: PROP_SEGS, rad: PROP_RAD },
      _mP,
      _mE,
      _mW,
    });
  }

  buildWing(-1);
  buildWing(1);

  const _pcDir = new THREE.Vector3();
  const _pcU = new THREE.Vector3();
  const _pcV = new THREE.Vector3();
  const _pcBase = new THREE.Vector3();
  const _elbowT = new THREE.Vector3();

  /** Per-frame membrane FK: locked to wing bones & torso flanks with sweeping bat-wing arches. */
  function updateWingMembranes(foldAmount, time, windAmount = 0) {
    for (const w of wings) {
      w._mP.compose(w.pivot.position, w.pivot.quaternion, _oneVec);
      w._mE.compose(w.elbow.position, w.elbow.quaternion, _oneVec);
      w._mW.compose(w.wrist.position, w.wrist.quaternion, _oneVec);

      const wristT = _scallopDir.set(0, 0, 0)
        .applyMatrix4(w._mW)
        .applyMatrix4(w._mE)
        .applyMatrix4(w._mP);
      _elbowT.set(0, 0, 0).applyMatrix4(w._mE).applyMatrix4(w._mP);

      // Update taut leading-edge propatagial elastic tendon cord.
      {
        const pc = w.propCord;
        const p0 = w.pivot.position;
        const p3 = wristT;
        _pcDir.subVectors(p3, p0).normalize();
        _pcU.crossVectors(_pcDir, UP);
        if (_pcU.lengthSq() < 1e-4) _pcU.set(0, 0, 1);
        else _pcU.normalize();
        _pcV.crossVectors(_pcDir, _pcU).normalize();
        const stride = pc.rad + 1;
        for (let i = 0; i <= pc.segs; i++) {
          const t = i / pc.segs;
          _pcBase.copy(p0).lerp(p3, t);
          const r = 0.25 * (1 - 0.35 * t) + 0.07;
          for (let j = 0; j <= pc.rad; j++) {
            const ang = (j / pc.rad) * TAU;
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            const idx = (i * stride + j) * 3;
            pc.pos[idx] = _pcBase.x + (_pcU.x * ca + _pcV.x * sa) * r;
            pc.pos[idx + 1] = _pcBase.y + (_pcU.y * ca + _pcV.y * sa) * r;
            pc.pos[idx + 2] = _pcBase.z + (_pcU.z * ca + _pcV.z * sa) * r;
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
          samplePolyline(panel.srcA, v, tmpV);
          const paX = tmpV.x, paY = tmpV.y, paZ = tmpV.z;
          samplePolyline(panel.srcB, v, tmpV);
          const pbX = tmpV.x, pbY = tmpV.y, pbZ = tmpV.z;
          for (let c = 0; c < MEM_COLS; c++) {
            const u = c / (MEM_COLS - 1);
            let bx = paX + (pbX - paX) * u;
            let by = paY + (pbY - paY) * u;
            let bz = paZ + (pbZ - paZ) * u;
            // Graceful concave bat-wing scalloped trailing arch!
            if (panel.def.isInner) {
              // Plagiopatagium inner sail arches cleanly forward toward the elbow/mid-wing!
              const archU = Math.pow(Math.sin(Math.PI * u), 0.92);
              const archV = Math.pow(v, 2.35);
              if (archV > 0.001) {
                let dx = _elbowT.x - bx;
                let dy = _elbowT.y - by;
                let dz = _elbowT.z - bz;
                const dl = Math.hypot(dx, dy, dz) || 1;
                dx /= dl; dy /= dl; dz /= dl;
                const d = panel.def.scallop * archU * archV * (1 - foldAmount * 0.42);
                bx += dx * d * 0.55;
                by += dy * d * 0.35;
                bz += Math.abs(dz) * d * 0.92;
              }
            } else {
              const v3 = v * v * v;
              if (v3 > 0.001) {
                let dx = wristT.x - bx;
                let dy = wristT.y - by;
                let dz = wristT.z - bz;
                const dl = Math.hypot(dx, dy, dz) || 1;
                dx /= dl; dy /= dl; dz /= dl;
                const d = panel.def.scallop * Math.sin(Math.PI * u) * v3;
                bx += dx * d;
                by += dy * d;
                bz += dz * d;
              }
            }
            by -= panel.def.camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 0.5;
            by += panel.def.wrinkle * Math.sin(u * 16 + time * 1.8 + w.side) * (1 - v) * 0.5;
            by -= foldAmount * 1.5 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
            if (windAmount > 0.001) {
              const edge = Math.sin(Math.PI * u);
              const trail = v * v * (0.35 + 0.65 * v);
              const ripple = Math.sin(time * 4.6 + u * 11.5 + w.side * 1.7 + panel.def.scallop * 0.6);
              const ripple2 = Math.sin(time * 7.3 + u * 19.0 - w.side * 0.9 + v * 3.0);
              const amp = windAmount * edge * trail * (0.26 * ripple + 0.10 * ripple2);
              by += amp;
              bx += amp * 0.35 * Math.cos(time * 3.1 + u * 7.0 + w.side);
              bz -= amp * 0.45;
            }
            const idx = (r * MEM_COLS + c) * 3;
            arr[idx] = bx;
            arr[idx + 1] = by;
            arr[idx + 2] = bz;
          }
        }
        panel.geo.attributes.position.needsUpdate = true;
        panel.geo.computeVertexNormals();
      }
    }
  }

  /* ==================================================================== *
   * PHASE 4 — FIRE BREATH, REGAL S-CURVE POSES, ANIMATION, STATS, DISPOSE
   * ==================================================================== */

  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.40, 5.55);
  fireGroup.visible = false;
  headGroup.add(fireGroup);

  const flameLayers = [];

  function makeFlameRibbon(length, radius, color, baseOpacity, twistAmp, jagAmp, spinSpeed, segsH, segsR) {
    const H = segsH;
    const R = segsR;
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
      const r = radius * (0.12 + Math.sin(Math.PI * t) * 0.96);
      for (let j = 0; j <= R; j++) {
        const a0 = (j / R) * TAU;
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
    G(geo);
    const mat = M(new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.visible = false;
    m.userData.noShadow = true;
    fireGroup.add(m);
    flameLayers.push({
      mesh: m, mat, geo, positions, baseZ, baseR, baseA,
      baseOpacity, length, twistAmp, spinSpeed,
      jagAmp,
      dispAmp: radius * 0.44,
      swirlFreq: 2.1 + spinSpeed * 0.42,
    });
  }

  makeFlameRibbon(7.5, 0.78, 0xfffbe0, 0.95, 1.5, 0.24, 4.2, 14, 10);
  makeFlameRibbon(12.5, 1.45, 0xffd768, 0.86, 1.9, 0.30, 4.6, 16, 10);
  makeFlameRibbon(18.0, 2.40, 0xffb347, 0.72, 2.3, 0.36, 5.0, 18, 12);
  makeFlameRibbon(24.0, 3.60, 0xff8c1a, 0.56, 2.7, 0.42, 5.4, 20, 12);
  makeFlameRibbon(31.0, 5.40, 0xff6a00, 0.38, 3.1, 0.48, 5.8, 22, 12);

  const flameGlow = new THREE.Mesh(
    G(new THREE.SphereGeometry(0.7, 12, 8)),
    M(new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  flameGlow.position.set(0, 0, 0.35);
  flameGlow.scale.set(0.0001, 0.0001, 0.0001);
  flameGlow.frustumCulled = false;
  flameGlow.userData.noShadow = true;
  flameGlow.name = 'flameGlow';
  fireGroup.add(flameGlow);

  const EMBER_COUNT = 200;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberCol = new Float32Array(EMBER_COUNT * 3);
  const emberVel = new Float32Array(EMBER_COUNT * 3);
  const emberLife = new Float32Array(EMBER_COUNT);
  const emberGeo = G(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  const emberMat = M(new THREE.PointsMaterial({
    size: 0.92,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.name = 'embers';
  embers.frustumCulled = false;
  embers.userData.noShadow = true;
  fireGroup.add(embers);
  const EMBER_BASE = hexToRgb(C.fire);
  const emberRng = makeRng(0xfeed1a);

  /* -- Pose parameter table (smoothly lerped in update) --
   * V6 Regal Commanding S-Curve Idle Posture:
   *  - idle: proud raised S-curve neck arch with commanding head gazing forward/slightly down
   *          toward the 1.8m human scale figure (keeping Z ≈ 78m, Y ≈ 21.5m, Min Y = 0.00m!).
   *  - fly:  exact 130.0m wingspan spread, streamlined neck, tucked heavy legs.
   *  - roar: heroic Dragonmont roar centered squarely in `angle=head`.
   *  - attack: forward war-lunge with wide jaws & searing bronze-gold firestorm. */
  const POSE_PARAMS = {
    idle:   { wingFold: 0.62, flapAmp: 0.040, jawOpen: 0.030, neckS: 0.84, neckArch: 0.06, bodyPitch: 0.00,  legTuck: 0.00, lunge: 0.00, altitude: 0.0,  headTilt: 0.17,  glow: 0.04 },
    fly:    { wingFold: 0.00, flapAmp: 0.46,  jawOpen: 0.12,  neckS: 0.20, neckArch: 0.06, bodyPitch: 0.12,  legTuck: 1.00, lunge: 0.00, altitude: 21.0, headTilt: -0.02, glow: 0.12 },
    roar:   { wingFold: 0.10, flapAmp: 0.10,  jawOpen: 0.98,  neckS: 0.85, neckArch: 1.00, bodyPitch: -0.05, legTuck: 0.00, lunge: 0.00, altitude: 0.0,  headTilt: 0.12,  glow: 0.96 },
    attack: { wingFold: 0.26, flapAmp: 0.16,  jawOpen: 0.90,  neckS: 0.30, neckArch: 0.34, bodyPitch: 0.02,  legTuck: 0.00, lunge: 1.00, altitude: 0.0,  headTilt: 0.10,  glow: 1.00 },
  };
  const VALID_POSES = Object.keys(POSE_PARAMS);

  let currentPoseName = VALID_POSES.includes(opts.initialPose) ? opts.initialPose : 'idle';
  const cur = { ...POSE_PARAMS[currentPoseName] };
  let fireRequested = false;
  let fireExplicitOff = false;
  let fireIntensity = 0;
  let throatGlow = cur.glow;
  let animTime = 0;
  let flapPhase = 0;
  let disposed = false;
  let cachedTriangleCount = 0;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function setPose(pose) {
    if (VALID_POSES.includes(pose) && pose !== currentPoseName) {
      currentPoseName = pose;
      fireExplicitOff = false;
    }
  }

  function setFireBreath(active) {
    fireRequested = !!active;
    fireExplicitOff = !fireRequested;
  }

  function update(dt, state) {
    if (disposed) return;
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    const speed = state && typeof state.speed === 'number' && state.speed > 0 ? state.speed : 1;
    if (state && state.pose) setPose(state.pose);
    if (state && state.fire !== undefined) setFireBreath(state.fire);

    animTime += step;
    const target = POSE_PARAMS[currentPoseName];
    const kLerp = step === 0 ? 1 : Math.min(1, (1 - Math.pow(0.001, step)) * 3);
    for (const key in target) {
      cur[key] = lerp(cur[key], target[key], kLerp);
    }

    const fireOn = fireRequested || (currentPoseName === 'attack' && !fireExplicitOff);
    fireIntensity = lerp(fireIntensity, fireOn ? 1 : 0, step === 0 ? 1 : Math.min(1, step * 4));
    const glowTarget = Math.max(cur.glow, fireIntensity);
    throatGlow = lerp(throatGlow, glowTarget, step === 0 ? 1 : Math.min(1, step * 5));

    flapPhase += step * TAU * VERMITHOR.wingbeatHz * speed;
    const flap = Math.sin(flapPhase);
    const flyInfluence = cur.legTuck;
    const grounded = 1 - flyInfluence;

    // Whole-body pitch pivoted cleanly near hind feet so talons stay locked to y = 0.00m.
    const pitch = cur.bodyPitch + Math.sin(flapPhase) * 0.025 * flyInfluence;
    const bob = Math.sin(flapPhase + 0.55) * 1.25 * flyInfluence;
    const PITCH_PIVOT_Z = -2.4;
    bodyPivot.rotation.x = pitch;
    bodyPivot.position.y = cur.altitude + bob + PITCH_PIVOT_Z * Math.sin(pitch) * grounded;
    bodyPivot.position.z = cur.lunge * 1.8 + PITCH_PIVOT_Z * (1 - Math.cos(pitch)) * grounded;

    // Counter-rotate hind legs slightly against grounded bodyPitch so heavy feet stay flat on y=0.
    const legPitchFix = -pitch * grounded;
    leftLegPivot.rotation.x = legPitchFix + cur.legTuck * 0.82;
    rightLegPivot.rotation.x = legPitchFix + cur.legTuck * 0.82;
    leftLegPivot.rotation.z = -cur.legTuck * 0.12;
    rightLegPivot.rotation.z = cur.legTuck * 0.12;
    leftLegPivot.rotation.y = cur.lunge * 0.06;
    rightLegPivot.rotation.y = -cur.lunge * 0.06;

    // V6 REGAL COMMANDING S-CURVED 8-SEGMENT NECK:
    // Lower neck sweeps boldly upward; upper neck arches gracefully forward and
    // downward so Vermithor towers majestically instead of sticking out flat!
    const neckSwayAmp = 0.040 * (1 - flyInfluence * 0.4) * (1 - Math.max(0, cur.neckArch - 0.5));
    for (let i = 0; i < NECK_SEG_COUNT; i++) {
      const frac = i / (NECK_SEG_COUNT - 1);
      const seg = neckSegments[i];
      // Strong regal S-curve: segments 0..3 pitch sharply UP (-), segments 4..7 curl forward (+)
      const sPitch = -Math.cos(frac * Math.PI) * 0.145 * cur.neckS;
      const archPitch = -cur.neckArch * 0.092 * (1 - 1.56 * frac);
      const waveX = Math.sin(animTime * 1.10 + i * 0.42) - Math.sin(i * 0.42);
      const waveY = Math.sin(animTime * 1.10 + i * 0.62) - Math.sin(i * 0.62);
      seg.rotation.x = -0.020 + sPitch + archPitch + waveX * 0.008 * grounded;
      seg.rotation.y = waveY * neckSwayAmp * (0.50 + i * 0.08);
    }

    // Commanding head gaze + roar vocal tremor.
    const roarShake = Math.max(0, (cur.neckArch - 0.55) / 0.45);
    headGroup.rotation.x = cur.headTilt + Math.sin(animTime * 0.9) * 0.012 * grounded;
    headGroup.rotation.z = Math.sin(animTime * 32) * 0.018 * roarShake;
    headGroup.rotation.y = Math.sin(animTime * 25) * 0.014 * roarShake;

    const jawRad = Math.min(VERMITHOR.jawMaxRad, Math.max(0, cur.jawOpen) * VERMITHOR.jawMaxRad);
    jawPivot.rotation.x = jawRad;
    tonguePivot.rotation.x = -0.14 * (jawRad / VERMITHOR.jawMaxRad) + Math.sin(animTime * 16) * 0.022 * roarShake;

    // 12-segment whip tail natural low resting sweep & S-wave.
    for (let i = 0; i < TAIL_SEG_COUNT; i++) {
      const t = i / (TAIL_SEG_COUNT - 1);
      const seg = tailSegments[i];
      const waveY = Math.sin(animTime * 1.45 - i * 0.50) - Math.sin(-i * 0.50);
      const waveX = Math.sin(animTime * 1.05 - i * 0.38) - Math.sin(-i * 0.38);
      seg.rotation.y = waveY * (0.032 + t * 0.062) * (1 - flyInfluence * 0.25);
      seg.rotation.x = -0.006 + waveX * (0.009 + t * 0.008);
    }

    // Wings: fold (idle) / exact 130.0 m spread + heavy flap (fly) with trailing lag.
    const fold = cur.wingFold;
    const amp = cur.flapAmp;
    for (const w of wings) {
      const s = w.side;
      w.pivot.rotation.y = s * fold * 1.15;
      w.pivot.rotation.z = s * (flap * amp - fold * 0.10);
      w.elbow.rotation.y = -s * fold * 1.50;
      w.elbow.rotation.z = s * (Math.sin(flapPhase - 0.5) * amp * 0.18 + fold * 0.12);
      w.elbow.rotation.x = s * Math.sin(flapPhase - 0.5) * amp * 0.20;
      w.wrist.rotation.y = s * fold * 2.10;
      w.wrist.rotation.z = s * Math.sin(flapPhase - 1.0) * amp * 0.12;
      w.wrist.rotation.x = s * Math.sin(flapPhase - 1.0) * amp * 0.26;
      for (let f = 0; f < w.fingerGroups.length; f++) {
        const fg = w.fingerGroups[f];
        fg.rotation.x = s * Math.sin(flapPhase - 1.4 - f * 0.25) * amp * 0.24;
        fg.rotation.y = s * fold * 0.25;
        fg.rotation.z = s * Math.sin(flapPhase - 1.4 - f * 0.25) * amp * 0.045;
      }
    }
    updateWingMembranes(fold, animTime, flyInfluence);

    updateBuccalMembranes(jawRad);
    updateSaliva(jawRad, animTime);

    const breath = (Math.sin(animTime * 1.15) * 0.5 + 0.5) * grounded;
    torsoMesh.scale.set(1 + breath * 0.012, 1 + breath * 0.020, 1 + breath * 0.008);

    // Deep recessed pharyngeal furnace glow + ventral neck furnace slits + molten amber eyes.
    const pulse = 0.86 + 0.14 * Math.sin(animTime * 7.2) + 0.05 * Math.sin(animTime * 13.1);
    matThroatCore.emissiveIntensity = throatGlow * 3.2 * pulse;
    matThroatSlit.emissiveIntensity = throatGlow * 2.5 * pulse;
    throatLight.intensity = throatGlow * 9.5 * pulse;
    matEye.emissiveIntensity = 1.9 + Math.sin(animTime * 2.0) * 0.22 + throatGlow * 0.65;

    // Fire breath rendering (layered ribbons + mouth glow + rising ember pool).
    const firing = fireIntensity > 0.01;
    fireGroup.visible = firing;
    if (firing) {
      const f = fireIntensity;
      for (let i = 0; i < flameLayers.length; i++) {
        const L = flameLayers[i];
        const flick = 0.85 + 0.15 * Math.sin(animTime * 27 + i * 2.1) + 0.08 * Math.sin(animTime * 43 + i);
        L.mesh.visible = true;
        L.mesh.scale.set(f * flick, f * flick, f * (0.72 + 0.48 * flick));
        L.mat.opacity = L.baseOpacity * f * flick;
        const arr = L.positions;
        const spin = animTime * L.spinSpeed;
        const bz = L.baseZ;
        const br = L.baseR;
        const ba = L.baseA;
        for (let vi = 0; vi < bz.length; vi++) {
          const z = bz[vi];
          const t = z / L.length;
          const swirl = spin + i * 1.25;
          const cx = Math.sin(t * L.swirlFreq + swirl * 0.55 + Math.sin(t * 5.0)) * L.dispAmp * t;
          const cy = Math.cos(t * L.swirlFreq * 1.17 + swirl * 0.47 + i) * L.dispAmp * 0.72 * t;
          const cz = Math.sin(t * L.swirlFreq * 0.83 + swirl * 0.31) * L.dispAmp * 0.24 * t;
          const ang = ba[vi] + L.twistAmp * t * spin + i * 0.7 + Math.sin(t * 9.0 + animTime * 3.1) * 0.16;
          const churn = 0.84 + 0.17 * Math.sin(animTime * 24 + z * 1.55 + vi * 0.13)
            + 0.09 * Math.sin(animTime * 39 + z * 2.4 - vi * 0.07);
          const rr = br[vi] * churn;
          arr[vi * 3] = cx + Math.cos(ang) * rr;
          arr[vi * 3 + 1] = cy + Math.sin(ang) * rr;
          arr[vi * 3 + 2] = z + cz;
        }
        L.geo.attributes.position.needsUpdate = true;
      }
      const gf = fireIntensity * (0.8 + 0.3 * Math.sin(animTime * 31));
      flameGlow.material.opacity = 0.55 * gf;
      const gs = Math.max(0.0001, 0.7 + 0.7 * gf);
      flameGlow.scale.set(gs, gs, gs);

      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        if (emberLife[i] > 0) {
          emberLife[i] -= step * 1.05;
          emberVel[i3] += Math.sin(animTime * 6.2 + i * 1.7) * step * 2.0;
          emberVel[i3 + 1] += step * 2.8;
          emberVel[i3 + 2] *= 1.012;
          emberPos[i3] += emberVel[i3] * step;
          emberPos[i3 + 1] += emberVel[i3 + 1] * step;
          emberPos[i3 + 2] += emberVel[i3 + 2] * step;
          const l = Math.max(0, emberLife[i]) * fireIntensity;
          const fl = 0.78 + 0.22 * Math.sin(animTime * 17 + i * 2.3);
          emberCol[i3] = Math.min(1.2, (EMBER_BASE.r / 255) * l * fl);
          emberCol[i3 + 1] = Math.min(1.2, (EMBER_BASE.g / 255) * l * (0.70 + 0.42 * l) * fl);
          emberCol[i3 + 2] = Math.min(1.0, (EMBER_BASE.b / 255) * l * 0.85 * fl);
          if (emberLife[i] <= 0) {
            emberCol[i3] = 0;
            emberCol[i3 + 1] = 0;
            emberCol[i3 + 2] = 0;
          }
        } else if (fireIntensity > 0.15 && emberRng() < fireIntensity * 0.26) {
          emberLife[i] = 0.65 + emberRng() * 0.95;
          emberPos[i3] = (emberRng() - 0.5) * 1.0;
          emberPos[i3 + 1] = (emberRng() - 0.5) * 1.0;
          emberPos[i3 + 2] = 0.2 + emberRng() * 0.8;
          emberVel[i3] = (emberRng() - 0.5) * 3.4;
          emberVel[i3 + 1] = 0.8 + emberRng() * 3.4;
          emberVel[i3 + 2] = 9 + emberRng() * 9;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
    } else {
      for (const L of flameLayers) {
        L.mesh.visible = false;
        L.mesh.scale.set(0.0001, 0.0001, 0.0001);
        L.mat.opacity = 0;
      }
      flameGlow.material.opacity = 0;
      flameGlow.scale.set(0.0001, 0.0001, 0.0001);
      let resetNeeded = false;
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        if (emberLife[i] !== 0 || emberPos[i3 + 2] !== 0 || emberCol[i3] !== 0) resetNeeded = true;
        emberLife[i] = 0;
        emberPos[i3] = 0;
        emberPos[i3 + 1] = 0;
        emberPos[i3 + 2] = 0;
        emberCol[i3] = 0;
        emberCol[i3 + 1] = 0;
        emberCol[i3 + 2] = 0;
      }
      if (resetNeeded) {
        emberGeo.attributes.position.needsUpdate = true;
        emberGeo.attributes.color.needsUpdate = true;
      }
    }
  }

  /* -- Stats & disposal -- */

  function countTriangles() {
    let tris = 0;
    group.traverse((o) => {
      if ((o.isMesh || o.isInstancedMesh) && o.geometry) {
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
    if (cachedTriangleCount === 0) cachedTriangleCount = countTriangles();
    return {
      id: VERMITHOR.id,
      name: VERMITHOR.name,
      length_m: VERMITHOR.length_m,
      wingspan_m: VERMITHOR.wingspan_m,
      height_m: VERMITHOR.height_m,
      triangleCount: cachedTriangleCount,
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    group.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) materials.add(m);
      if (o.isInstancedMesh && typeof o.dispose === 'function') o.dispose();
      if (o.isLight && typeof o.dispose === 'function') o.dispose();
    });
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    geometries.clear();
    materials.clear();
    textures.clear();
    if (group.parent) group.parent.remove(group);
  }

  /* -- Shadows + initial pose snap -- */

  group.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      if (o.userData.noShadow) {
        o.castShadow = false;
        o.receiveShadow = false;
      } else {
        o.castShadow = opts.castShadow;
        o.receiveShadow = opts.receiveShadow;
      }
    }
  });
  fireGroup.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });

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
