/**
 * ============================================================================
 *  BALERION — "The Black Dread" (House of the Dragon / Game of Thrones)
 *  Procedural Three.js wyvern — self-contained ES module
 *  (dragons/balerion/model.js) · V5 FEATURE-FILM CRAGGY & SPIKY TITAN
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
 *    - Total length (nose -> tail tip along Z): 125.0 m
 *        breakdown: skull ~11.5 | neck ~27.25 | torso ~32.5 | tail ~53.75
 *    - Total wingspan (tip -> tip along X, spread): 205.0 m (102.5 m / wing)
 *    - Standing height (ground y=0 -> crown/shoulder): 34.0 m
 *    - Facing +Z, tail towards -Z, hind talons resting exactly on y = 0.00.
 *    - Wingbeat frequency ~0.30 Hz (gale-force, earth-shaking strokes).
 *
 *  ANATOMY (strict wyvern — GoT / House of the Dragon):
 *    - 2 colossal digitigrade HIND LEGS + 2 Titanic bat-like WINGS.
 *      Absolutely no separate front limbs (never a 6-limbed dragon).
 *
 *  V5 — FEATURE-FILM CRAGGY & SPIKY TITAN (on top of V4):
 *   1. Closed armor scutes, welded seam normals and deterministic
 *      craggyDisplace() hide on torso, neck, tail, haunches and calves
 *      (fades to zero at segment ends).
 *   2. ~800 keeled osteoderms + ~1,200 curved dermal thorns (InstancedMesh),
 *      sampled from the displaced surfaces and parented to animated bones.
 *   3. 68 glossy obsidian fangs, three cheek/jaw spike tiers (30 per side),
 *      fluted + battle-nicked horns, caruncles, furnace-gradient fauces.
 *   4. 24x16 wing panels, deeper f1..f3 chord, elastic propatagial tendon
 *      cords, triple wing-claws.
 *   5. bumpScale 0.20 hide, dedicated membrane height map.
 *   6. 6-8 m billowing fire ribbons; initial pose applied at construction.
 *
 *  V4 — MACRO CINEMA-GRADE UPGRADE (on top of V3 sculpted physique):
 *   1. 100% outward-facing triangle winding audited on sculptedLoft,
 *      tubeAlongCurve, scuteGeometry, crest blades & osteoderm scales.
 *   2. 900 TRUE 3D beveled/keeled obsidian-iron osteoderm armor scales
 *      (InstancedMesh) conformed over skull, brow, snout, neck, pauldrons,
 *      ribcage, haunches & tail dorsal keel for real micro-shadows.
 *   3. Macro face: live 13x11 striated dark-crimson buccal jaw-hinge webs,
 *      deep BackSide pharyngeal furnace tunnel, 512x512 molten amber-red
 *      slit eyes with wet clearcoat-1.0 corneal glass domes, moist
 *      clearcoat-0.65 dark-crimson gums seating glossy obsidian fangs,
 *      6 translucent heat-saliva strands when the jaw opens > 0.25 rad.
 *   4. 2048x2048 synchronized obsidian/iron PBR + dedicated craggier
 *      Valyrian-scarred cranial texture; MeshPhysicalMaterial wing sails
 *      (sheen 0.75 / #6e1a14), ~30% deeper trailing chord, aerodynamic
 *      trailing-edge wind-ripple in flight.
 *   5. Keratin claw-sheath collars on all talons & wing-claws, sculpted
 *      foot-pad cushions, deep healed Valyrian chest/shoulder scars.
 *
 *  V3 — CINEMA-GRADE PROCEDURAL SCULPT (6 UPGRADED AREAS):
 *   1. COLOSSAL APEX TORSO / NECK / TAIL: non-elliptical sculptedLoft with
 *      broad ribcage, deep sternum keel, pinched dorsal ridge, blended
 *      scapulae, deep sternum keel and defined ribcage taper toward the
 *      pelvis (NO round barrel); 4 overlapping swept scapular pauldrons
 *      per side, pectoral muscle bands, 6 curved lateral ribcage ridges
 *      per side, 32 curved chevron ventral scutes; sculpted BACKWARD-
 *      overlapping armored collars with a subtle 1.03x smooth blend
 *      (z: -0.45, ZERO accordion rings / seam gaps), lateral neck tendon
 *      cords, Valyrian battle scars and a CONTINUOUS dense serrated
 *      obsidian dorsal crest (98 curved blades with smoky webbing)
 *      running skull -> neck -> back -> heavy spiked tail-club/spade.
 *   2. MAMMOTH-SWALLOWING 11.5m OBSIDIAN SKULL: one continuous angular
 *      theropod sculptedLoft, overhanging brow shelves, staggered nasal &
 *      forehead armor bosses, flaring nostrils, sculpted gum/lip ridges,
 *      longsword-sized CURVED INTERLOCKING FANGS in dark iron-infused
 *      obsidian black (#18181d, roughness 0.28, metalness 0.45) visible
 *      even when the jaw is closed; crown of 2 titanic swept jagged
 *      primary horns + 2 secondary upper crown horns + 10 swept cheek/jaw
 *      armor spikes per side (tubeAlongCurve with carved growth ridges);
 *      SMALL DEEPLY RECESSED molten amber-red eyes (#D94E1F) in dark
 *      orbital sockets under thick scaly eyelids (256x256 CanvasTexture
 *      vertical slit pupils rotated outward, eye.rotation.y = s * 0.48;
 *      emissiveIntensity 0.9 idle -> 1.8 roar), dark organic buccal /
 *      cheek jaw-hinge membranes (zero hollow gap at 50 degrees open),
 *      sculpted curved palate/jaw lining, muscular forked tongue,
 *      recessed flattened throatCore at z=0.4 deep inside the gullet.
 *   3. TITANIC 205.0m MULTI-PANEL SCALLOPED BAT WINGS: 5 HIGH-RES (20x14)
 *      per-frame FK-deformed BufferGeometry membrane panels per wing
 *      (flank->f3, f3->f2, f2->f1, f1->f0, plus leading-edge propatagium
 *      strictly between shoulder->elbow->wrist chord). FK includes each
 *      fingerGroup's local matrix (_mF) before _mW * _mE * _mP; flankAnchors
 *      strictly FRONT -> REAR to match finger3 (wrist -> rear tip).
 *      Sculpted humerus/forearm, double curved wing-claws, armored elbow
 *      spurs, phalanx knuckle bosses, deep concave scalloped trailing edges
 *      with ancient Valyrian battle-notches.
 *   4. COLOSSAL DIGITIGRADE LEGS: sculpted haunches, calf + Achilles ridge,
 *      overlapping thigh/shin armor, 3-joint toes, curved iron-black
 *      sickle talons resting cleanly on y = 0.00.
 *   5. APOCALYPTIC 50-METER BLACK-AND-CRIMSON FIRE BREATH: 6 layered
 *      animated twisted flame ribbons (45-55 m long, up to 8 m radius)
 *      churning dark obsidian-black smoky-fire intertwined with blinding
 *      molten crimson #FF2A00 + 240 ember sparks + powerful throat
 *      PointLight.
 *   6. 1024x1024 SYNCHRONIZED OBSIDIAN & IRON PBR SET: diamond/hexagonal
 *      scales in #14151a with dry-brushed iron-gray raised keels #3a3e48,
 *      deep #050507 crevices, albedo (SRGBColorSpace) + bump (0.14) +
 *      roughness (0.38 scale crowns vs 0.86 charred ash crevices), subtle
 *      dark-ember sheen (emissive 0x100504, emissiveIntensity 0.16).
 * ============================================================================
 */

/* ----------------------------------------------------------------------------
 * Constants & exact metric spec
 * ------------------------------------------------------------------------- */

const TAU = Math.PI * 2;

const SPEC = {
  id: 'balerion',
  name: 'Balerion',
  LENGTH_M: 125.0,
  WINGSPAN_M: 205.0,
  HEIGHT_M: 34.0,
  SKULL_M: 11.5,
  NECK_M: 27.25,
  TORSO_M: 32.5,
  TAIL_M: 53.75,
  WINGBEAT_HZ: 0.30,          // slow, earth-shaking wingbeats
  JAW_MAX_RAD: (50 * Math.PI) / 180,
  ROUGHNESS: 0.72,
  METALNESS: 0.18,
  TEX_SIZE: 2048,
  MEMBRANE_GRID: [24, 16],    // 24x16 quads per panel
  EMBER_COUNT: 240,
  COLORS: {
    primary: 0x14151a,        // Obsidian Pitch Black
    secondary: 0x2a2d34,      // Charred Charcoal & Iron-Gray
    keel: 0x3d424d,           // Dry-brushed iron-gray raised scale keels
    crevice: 0x050507,        // Deep black scale crevices
    membrane: 0x1a181b,       // Smoky Dark Slate Black
    eye: 0xd94e1f,            // Glowing Molten Amber-Red
    flame: 0xff2a00,          // Intense crimson-red black fire
    flameCore: 0xff5c26,
    smokeCore: 0x08070a,      // Dark obsidian-black smoky-fire core
    obsidian: 0x18181d,       // Iron-infused black bones, fangs, horns, claws
    scar: 0x383a40,
    tongue: 0x3a1815,
    mouth: 0x220b09,
    nostril: 0x070709,
    pupil: 0x0a0403,
    crestWeb: 0x0d0b0f,       // Dark smoky crest webbing
  },
};

/* ----------------------------------------------------------------------------
 * Deterministic 3D value noise for the craggy hide displacement
 * ------------------------------------------------------------------------- */

function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz);
  const mix = (a, b, t) => a + (b - a) * t;
  const plane = (k) => mix(
    mix(hash3(ix, iy, k), hash3(ix + 1, iy, k), fx),
    mix(hash3(ix, iy + 1, k), hash3(ix + 1, iy + 1, k), fx),
    fy,
  );
  return mix(plane(iz), plane(iz + 1), fz);
}

/** Ridged gnarls + mid lumps + fine pitting, roughly -0.6 .. +0.9. */
function craggyNoise(x, y, z) {
  const ridge = 1 - Math.abs(2 * valueNoise(x, y, z) - 1);
  const mid = valueNoise(x * 2.3 + 11, y * 2.3 + 5, z * 2.3 + 7) - 0.5;
  const fine = valueNoise(x * 5.1, y * 5.1, z * 5.1) - 0.5;
  return ridge * ridge * 0.75 + mid * 0.55 + fine * 0.28 - 0.22;
}

/* ----------------------------------------------------------------------------
 * Deterministic pseudo-random (mulberry32) — stable scars, scales, notches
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
  return alpha === undefined
    ? `rgb(${c.r},${c.g},${c.b})`
    : `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function grayCss(v) {
  const g = Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${g},${g},${g})`;
}

/* ----------------------------------------------------------------------------
 * 1024x1024 OBSIDIAN & IRON PBR TEXTURES
 * ONE shared diamond/hexagonal scale field drives albedo, bump and roughness
 * so the three maps stay perfectly synchronized.
 *   roughness: 0.38 (97/255) metallic obsidian scale crowns
 *              0.86 (219/255) charred ash crevices
 * mode: 'albedo' | 'bump' | 'rough'
 * ------------------------------------------------------------------------- */

function paintScales(ctx, size, baseHex, accentHex, mode) {
  const rng = makeRng(0x121316);
  const base = hexToRgb(baseHex);
  const accent = hexToRgb(accentHex);
  const keel = hexToRgb(SPEC.COLORS.keel);
  const crevice = hexToRgb(SPEC.COLORS.crevice);
  const ironGlow = { r: 88, g: 62, b: 56 };
  const scarCol = { r: 126, g: 128, b: 138 };

  const ROUGH_CROWN = 97;     // 0.38 — polished iron-infused obsidian
  const ROUGH_CREVICE = 219;  // 0.86 — charred ash between scales

  if (mode === 'rough') {
    ctx.fillStyle = grayCss(ROUGH_CREVICE);
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.fillStyle = mode === 'bump' ? grayCss(46) : rgbCss(crevice);
    ctx.fillRect(0, 0, size, size);
  }

  // Diamond / hexagonal overlapping scale tiling (staggered rows).
  const cellW = size / 44;
  const cellH = size / 58;
  let row = 0;
  for (let y = -cellH; y < size + cellH; y += cellH * 0.86, row++) {
    const xOff = (row % 2) * cellW * 0.5;
    for (let x = -cellW; x < size + cellW; x += cellW) {
      const cx = x + xOff + (rng() - 0.5) * cellW * 0.12;
      const cy = y + (rng() - 0.5) * cellH * 0.12;
      const hw = cellW * (0.48 + rng() * 0.08);
      const hh = cellH * (0.60 + rng() * 0.10);
      const wear = rng();
      const polish = rng();

      // Pointed hexagonal / diamond scale silhouette.
      const hexPath = () => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh);
        ctx.lineTo(cx + hw, cy - hh * 0.18);
        ctx.lineTo(cx + hw * 0.78, cy + hh * 0.62);
        ctx.lineTo(cx, cy + hh);
        ctx.lineTo(cx - hw * 0.78, cy + hh * 0.62);
        ctx.lineTo(cx - hw, cy - hh * 0.18);
        ctx.closePath();
      };

      if (mode === 'bump') {
        const g = ctx.createLinearGradient(cx - hw * 0.4, cy - hh, cx + hw * 0.4, cy + hh);
        g.addColorStop(0, grayCss(228));
        g.addColorStop(0.5, grayCss(178));
        g.addColorStop(1, grayCss(74));
        hexPath();
        ctx.fillStyle = g;
        ctx.fill();
        // Raised central keel ridge.
        ctx.strokeStyle = grayCss(242);
        ctx.lineWidth = size / 620;
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh * 0.72);
        ctx.lineTo(cx, cy + hh * 0.58);
        ctx.stroke();
      } else if (mode === 'rough') {
        const g = ctx.createRadialGradient(cx, cy - hh * 0.15, hw * 0.08, cx, cy, hh * 1.1);
        g.addColorStop(0, grayCss(ROUGH_CROWN + (1 - polish) * 24));
        g.addColorStop(0.72, grayCss(ROUGH_CROWN + 42));
        g.addColorStop(1, grayCss(ROUGH_CREVICE));
        hexPath();
        ctx.fillStyle = g;
        ctx.fill();
      } else {
        // Obsidian pitch-black scale body with dry-brushed iron-gray keel.
        let c = mixRgb(base, accent, wear * 0.52);
        if (wear > 0.84) c = mixRgb(c, keel, (wear - 0.84) * 2.1);
        if (wear < 0.10) c = mixRgb(c, crevice, 0.75);
        hexPath();
        ctx.fillStyle = rgbCss(c);
        ctx.fill();
        ctx.strokeStyle = rgbCss(crevice, 0.92);
        ctx.lineWidth = size / 560;
        ctx.stroke();
        // Dry-brushed raised iron-gray keel (distance from #121316 black).
        ctx.strokeStyle = rgbCss(mixRgb(accent, keel, 0.45 + polish * 0.45), 0.22 + polish * 0.30);
        ctx.lineWidth = size / 750;
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh * 0.72);
        ctx.lineTo(cx, cy + hh * 0.56);
        ctx.stroke();
        // Subtle dark-ember glint on select iron-rich crowns.
        if (polish > 0.93) {
          ctx.fillStyle = rgbCss(ironGlow, 0.22);
          ctx.beginPath();
          ctx.arc(cx, cy - hh * 0.28, hw * 0.22, 0, TAU);
          ctx.fill();
        }
      }
    }
  }

  if (mode === 'albedo') {
    // Soot & charred patches — never flat crushed black.
    for (let i = 0; i < 72; i++) {
      const x = rng() * size, y = rng() * size;
      const r = size * (0.02 + rng() * 0.09);
      const c = rng() > 0.45 ? mixRgb(accent, keel, rng() * 0.7) : crevice;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rgbCss(c, 0.26));
      g.addColorStop(1, rgbCss(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    // Ancient Valyrian & Aerea battle scars: iron-gray drag-lines.
    ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      let x = rng() * size, y = rng() * size;
      let ang = rng() * TAU;
      ctx.strokeStyle = rgbCss(mixRgb(accent, scarCol, 0.6), 0.30);
      ctx.lineWidth = size / 480 + rng() * size / 360;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 4 + Math.floor(rng() * 5);
      for (let s = 0; s < segs; s++) {
        ang += (rng() - 0.5) * 0.85;
        x += Math.cos(ang) * (size * 0.014 + rng() * size * 0.032);
        y += Math.sin(ang) * (size * 0.014 + rng() * size * 0.032);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Fine ash/ember speckle.
    for (let i = 0; i < 4800; i++) {
      const x = rng() * size, y = rng() * size;
      ctx.fillStyle = rng() > 0.55 ? 'rgba(95,100,115,0.07)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  } else if (mode === 'rough') {
    ctx.strokeStyle = grayCss(ROUGH_CREVICE);
    ctx.lineWidth = size / 520;
    for (let y = 0; y < size; y += cellH * 0.86) {
      ctx.beginPath();
      ctx.moveTo(0, y + cellH * 0.45);
      ctx.lineTo(size, y + cellH * 0.45);
      ctx.stroke();
    }
  }
}

/** Craggier Valyrian-scarred cranial scale field (synchronized PBR modes). */
function paintCranial(ctx, size, mode) {
  paintScales(ctx, size, SPEC.COLORS.primary, SPEC.COLORS.keel, mode);
  const rng = makeRng(0x7a11a4);
  const crevice = hexToRgb(SPEC.COLORS.crevice);
  const iron = hexToRgb(SPEC.COLORS.keel);

  // Deep carved Valyrian fissures + healed battle gouges across the skull hide.
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    let x = rng() * size, y = rng() * size;
    let ang = rng() * TAU;
    const w = size * (0.0025 + rng() * 0.005);
    ctx.lineWidth = w;
    ctx.strokeStyle = mode === 'bump' ? grayCss(28)
      : mode === 'rough' ? grayCss(228)
        : rgbCss(crevice, 0.85);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 4 + Math.floor(rng() * 5);
    for (let s = 0; s < segs; s++) {
      ang += (rng() - 0.5) * 0.7;
      x += Math.cos(ang) * (size * 0.02 + rng() * size * 0.05);
      y += Math.sin(ang) * (size * 0.02 + rng() * size * 0.05);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Raised iron-gray healed lip alongside the fissure.
    if (mode === 'albedo' || mode === 'bump') {
      ctx.lineWidth = w * 0.65;
      ctx.strokeStyle = mode === 'bump' ? grayCss(220) : rgbCss(mixRgb(iron, { r: 150, g: 152, b: 162 }, 0.45), 0.32);
      ctx.beginPath();
      ctx.moveTo(x + w * 1.4, y + w * 1.4);
      ctx.lineTo(x + w * 1.4 + Math.cos(ang) * size * 0.04, y + w * 1.4 + Math.sin(ang) * size * 0.04);
      ctx.stroke();
    }
  }
  // Craggy iron-oxide bosses / pitting.
  for (let i = 0; i < 120; i++) {
    const x = rng() * size, y = rng() * size;
    const r = size * (0.003 + rng() * 0.012);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    if (mode === 'bump') {
      g.addColorStop(0, grayCss(238)); g.addColorStop(1, grayCss(90));
    } else if (mode === 'rough') {
      g.addColorStop(0, grayCss(100)); g.addColorStop(1, grayCss(216));
    } else {
      g.addColorStop(0, rgbCss(mixRgb(iron, { r: 130, g: 132, b: 142 }, 0.4), 0.35));
      g.addColorStop(1, rgbCss(crevice, 0));
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

/* ----------------------------------------------------------------------------
 * 2048x2048 wing membrane: arterial veins + leathery tension creases.
 * Panel UV layout: left/right canvas edges = finger bones, bottom = wrist,
 * top = trailing edge. mode: 'albedo' | 'bump' (same rng -> synchronized).
 * ------------------------------------------------------------------------- */

function paintMembraneVeins(ctx, size, mode) {
  const rng = makeRng(0x1a181b);
  const bump = mode === 'bump'; // linear height map
  const base = bump ? { r: 96, g: 96, b: 96 } : hexToRgb(SPEC.COLORS.membrane);
  const dark = bump ? { r: 34, g: 34, b: 34 } : { r: 5, g: 4, b: 6 };
  const ash = bump ? { r: 184, g: 184, b: 184 } : { r: 112, g: 104, b: 110 };
  const crimson = bump ? { r: 232, g: 232, b: 232 } : { r: 108, g: 24, b: 30 };

  ctx.fillStyle = rgbCss(base);
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const blot = (x, y, r, c, alpha) => {
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rgbCss(c, alpha));
    g.addColorStop(1, rgbCss(c, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  // Smoky leathery mottling.
  for (let i = 0; i < 120; i++) {
    blot(rng() * size, rng() * size, size * (0.02 + rng() * 0.08), rng() > 0.52 ? ash : dark, 0.17);
  }

  // Branching arteries: collect segments first so junctions stay clean.
  const segments = [];
  function grow(x, y, ang, len, width, depth) {
    for (let k = 0; k < 6; k++) {
      ang += (rng() - 0.5) * 0.55;
      ang += (-Math.PI / 2 - ang) * 0.08; // drift toward the trailing edge
      const nx = x + Math.cos(ang) * (len / 6);
      const ny = y + Math.sin(ang) * (len / 6);
      segments.push({ x, y, nx, ny, w: width * (1 - 0.09 * k), depth });
      x = nx;
      y = ny;
      if (depth > 0 && (k === 1 || k === 3)) {
        const turn = (k === 1 ? 1 : -1) * (0.55 + rng() * 0.45);
        grow(x, y, ang + turn, len * 0.52, width * 0.52, depth - 1);
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    grow(size * (0.10 + i * 0.20 + (rng() - 0.5) * 0.08), size, -Math.PI / 2 + (rng() - 0.5) * 0.4,
      size * (0.62 + rng() * 0.3), size / 40, 2);
  }
  for (let i = 0; i < 4; i++) {
    for (const edge of [0, 1]) {
      grow(edge * size, size * (0.22 + i * 0.2 + rng() * 0.08),
        -Math.PI / 2 + (edge ? -1 : 1) * (0.7 + rng() * 0.4), size * (0.26 + rng() * 0.16), size / 90, 1);
    }
  }
  const stroke = (seg, color, alpha, width) => {
    ctx.strokeStyle = rgbCss(color, alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(seg.x, seg.y);
    ctx.lineTo(seg.nx, seg.ny);
    ctx.stroke();
  };
  for (const g of segments) stroke(g, dark, bump ? 0.20 : 0.34, g.w * 2.4); // soft bruised halo
  for (const g of segments) stroke(g, g.depth > 0 ? crimson : ash, g.depth > 0 ? 0.80 : 0.55, g.w);
  for (const g of segments) if (g.depth === 2) stroke(g, ash, 0.35, g.w * 0.22);

  // Tension crease = shadowed fold with a lit ridge beside it, fading outward.
  function crease(x, y, ang, len, width) {
    const pts = [[x, y]];
    for (let k = 1; k <= 7; k++) {
      ang += (rng() - 0.5) * 0.28;
      x += Math.cos(ang) * (len / 7);
      y += Math.sin(ang) * (len / 7);
      pts.push([x, y]);
    }
    for (const [color, alpha, shift] of [[dark, 0.78, 0], [ash, 0.40, width * 0.85]]) {
      for (let k = 0; k < 7; k++) {
        ctx.strokeStyle = rgbCss(color, alpha * (1 - k * 0.1));
        ctx.lineWidth = width * (1 - k * 0.11);
        ctx.beginPath();
        ctx.moveTo(pts[k][0] + shift, pts[k][1]);
        ctx.lineTo(pts[k + 1][0] + shift, pts[k + 1][1]);
        ctx.stroke();
      }
    }
  }
  // Fan from the wrist (the whole bottom edge collapses onto it) ...
  for (let i = 0; i < 24; i++) {
    crease((i + 0.2 + rng() * 0.6) * (size / 24), size, -Math.PI / 2 + (rng() - 0.5) * 0.2,
      size * (0.35 + rng() * 0.6), size * (0.009 + rng() * 0.012));
  }
  // ... and from both finger bones, sweeping toward the trailing edge.
  for (let i = 0; i < 18; i++) {
    for (const edge of [0, 1]) {
      const y = size * (0.08 + (i + rng()) * 0.05);
      const lean = 0.55 + rng() * 0.45;
      crease(edge * size, y, -Math.PI / 2 + (edge ? -lean : lean),
        size * (0.12 + rng() * 0.28), size * (0.007 + rng() * 0.009));
    }
  }

  // Ancient Valyrian battle rakes across the leather.
  for (let i = 0; i < 10; i++) {
    let x = size * (0.05 + rng() * 0.9), y = size * (0.05 + rng() * 0.9);
    let ang = rng() * TAU;
    ctx.strokeStyle = rgbCss(ash, 0.42);
    ctx.lineWidth = size * (0.002 + rng() * 0.003);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < segs; k++) {
      ang += (rng() - 0.5) * 0.5;
      x += Math.cos(ang) * (size * 0.02 + rng() * size * 0.04);
      y += Math.sin(ang) * (size * 0.02 + rng() * size * 0.04);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Pebbled hide grain.
  for (let i = 0; i < 14000; i++) {
    const x = rng() * size, y = rng() * size;
    const r = size * (0.0012 + rng() * 0.0022);
    ctx.fillStyle = rgbCss(rng() > 0.5 ? ash : dark, bump ? 0.35 : 0.14);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Backlit thin spots.
  if (!bump) {
    for (let i = 0; i < 30; i++) {
      blot(rng() * size, rng() * size, size * (0.015 + rng() * 0.045), crimson, 0.14);
    }
  }
}

/* ----------------------------------------------------------------------------
 * Eye texture: molten amber-red iris with vertical slit pupil.
 * Painted at u=0.5, v=0.5; eye mesh rotated outward-forward.
 * ------------------------------------------------------------------------- */

function paintEye(ctx, size) {
  const rng = makeRng(0xd94e1f);
  const iris = hexToRgb(SPEC.COLORS.eye);
  const irisDeep = mixRgb(iris, { r: 58, g: 12, b: 4 }, 0.62);
  const limbal = { r: 18, g: 8, b: 5 };

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.04,
    size * 0.5, size * 0.5, size * 0.62);
  g.addColorStop(0, rgbCss(mixRgb(iris, { r: 255, g: 190, b: 110 }, 0.45)));
  g.addColorStop(0.42, rgbCss(iris));
  g.addColorStop(0.82, rgbCss(irisDeep));
  g.addColorStop(1, rgbCss(limbal));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Fiery radial striations.
  ctx.strokeStyle = rgbCss(irisDeep, 0.55);
  for (let i = 0; i < 110; i++) {
    const a = rng() * TAU;
    const r0 = size * (0.09 + rng() * 0.12);
    const r1 = size * (0.3 + rng() * 0.28);
    ctx.lineWidth = size * (0.003 + rng() * 0.006);
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + Math.cos(a) * r0, size * 0.5 + Math.sin(a) * r0);
    ctx.lineTo(size * 0.5 + Math.cos(a) * r1, size * 0.5 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Vertical slit pupil.
  ctx.fillStyle = '#050202';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.5, size * 0.055, size * 0.34, 0, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,210,150,0.05)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(rng() * size, rng() * size, 1.4, 1.4);
  }
}

/** Pharyngeal furnace emissive gradient: blinding deep (v=0) -> dark at fauces. */
function paintFurnace(ctx, size) {
  const rng = makeRng(0xf1ace);
  const g = ctx.createLinearGradient(0, size, 0, 0);
  g.addColorStop(0, '#ffd9a0');
  g.addColorStop(0.3, '#ff5a1c');
  g.addColorStop(0.65, '#7a1204');
  g.addColorStop(1, '#120201');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(20,2,0,${0.15 + rng() * 0.35})`;
    ctx.fillRect(rng() * size, rng() * size, size * 0.03, size * (0.08 + rng() * 0.2));
  }
}

function paintSpark(ctx, size) {
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255,225,180,1)');
  g.addColorStop(0.22, 'rgba(255,90,30,0.95)');
  g.addColorStop(0.55, 'rgba(255,42,0,0.60)');
  g.addColorStop(1.0, 'rgba(120,10,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}

/* ----------------------------------------------------------------------------
 * createScaleTextures(THREE) — 1024x1024 procedural PBR set.
 * Returns null when `document` is unavailable: callers fall back to plain
 * MeshStandardMaterial colors. Caller disposes every returned texture.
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
    scaleAlbedoPrimary: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'albedo'), { srgb: true }),
    scaleBump: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'bump')),
    scaleRoughness: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.primary, C.secondary, 'rough')),
    scaleAlbedoSecondary: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.secondary, C.keel, 'albedo'), { srgb: true }),
    scaleRoughnessSecondary: canvasTexture(S, (ctx, s) => paintScales(ctx, s, C.secondary, C.keel, 'rough')),
    cranialAlbedo: canvasTexture(S, (ctx, s) => paintCranial(ctx, s, 'albedo'), { srgb: true }),
    cranialBump: canvasTexture(S, (ctx, s) => paintCranial(ctx, s, 'bump')),
    cranialRoughness: canvasTexture(S, (ctx, s) => paintCranial(ctx, s, 'rough')),
    membraneAlbedo: canvasTexture(S, (ctx, s) => paintMembraneVeins(ctx, s, 'albedo'), { srgb: true }),
    membraneBump: canvasTexture(S, (ctx, s) => paintMembraneVeins(ctx, s, 'bump')),
    furnace: canvasTexture(128, paintFurnace, { srgb: true }),
    eye: canvasTexture(512, paintEye, { srgb: true }),
    spark: canvasTexture(64, paintSpark, { srgb: true }),
  };
  // Keep the veins crisp at grazing view angles.
  for (const t of [out.membraneAlbedo, out.membraneBump]) if (t) t.anisotropy = 8;
  out.__registry = registry;
  if (!out.scaleAlbedoPrimary || !out.scaleRoughness || !out.membraneAlbedo) return null;
  return out;
}

/* ----------------------------------------------------------------------------
 * createDragon — main factory (V3 ultra-detail, Phases 1-4 fused)
 * ------------------------------------------------------------------------- */

export function createDragon(THREE, options = {}) {
  const opts = {
    debugBounds: options.debugBounds === true,
    castShadow: options.castShadow !== false,
    receiveShadow: options.receiveShadow !== false,
    initialPose: typeof options.initialPose === 'string' ? options.initialPose : 'idle',
    variant: options.variant || null,
  };

  const rng = makeRng(0x8a1e0);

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
   * Materials — 1024 synchronized PBR + dark-ember sheen (V3 AREA 6)
   * roughnessMap encodes absolute roughness (0.38 crown .. 0.86 crevice),
   * so material.roughness = 1.0 lets the map rule when textures exist.
   * ------------------------------------------------------------------ */

  function hideMaterial(albedo, rough) {
    return M(new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : C.primary,
      map: tex ? T(albedo) : null,
      bumpMap: tex ? T(tex.scaleBump) : null,
      bumpScale: 0.20,
      roughnessMap: tex ? T(rough) : null,
      roughness: tex ? 1.0 : SPEC.ROUGHNESS,
      metalness: SPEC.METALNESS,
      emissive: 0x100504,
      emissiveIntensity: 0.16,
    }));
  }

  const scaleMatPrimary = hideMaterial(tex ? tex.scaleAlbedoPrimary : null, tex ? tex.scaleRoughness : null);
  const scaleMatSecondary = hideMaterial(tex ? tex.scaleAlbedoSecondary : null, tex ? tex.scaleRoughnessSecondary : null);
  if (!tex) scaleMatSecondary.color.setHex(C.secondary);

  // Dedicated craggier Valyrian-scarred cranial hide for skull & jaw.
  const cranialMat = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : C.primary,
    map: tex ? T(tex.cranialAlbedo) : null,
    bumpMap: tex ? T(tex.cranialBump) : null,
    bumpScale: 0.20,
    roughnessMap: tex ? T(tex.cranialRoughness) : null,
    roughness: tex ? 1.0 : SPEC.ROUGHNESS,
    metalness: SPEC.METALNESS + 0.04,
    emissive: 0x100504,
    emissiveIntensity: 0.16,
  }));

  // Iron-infused obsidian: black bones, fangs, horns, claws, crest blades.
  const obsidianMat = M(new THREE.MeshStandardMaterial({
    color: C.obsidian,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.14,
    roughness: 0.28,
    metalness: 0.45,
    emissive: 0x100504,
    emissiveIntensity: 0.16,
  }));

  // Glossy iron-infused obsidian-black fangs.
  const fangMat = M(new THREE.MeshStandardMaterial({
    color: C.obsidian, roughness: 0.26, metalness: 0.45, emissive: 0x100504, emissiveIntensity: 0.16,
  }));

  // Keratin horns: grooves painted per vertex.
  const hornMat = M(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.34, metalness: 0.42, emissive: 0x100504, emissiveIntensity: 0.16,
  }));

  // Instanced armor: vertex colors carry obsidian root -> iron keel / tip.
  const osteoMat = M(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.34, metalness: 0.45, emissive: 0x100504, emissiveIntensity: 0.16,
  }));
  const thornMat = M(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.40, metalness: 0.40, emissive: 0x100504, emissiveIntensity: 0.16,
  }));

  // Armored charcoal / iron-gray scutes & plates.
  const plateMat = M(new THREE.MeshStandardMaterial({
    color: C.secondary,
    bumpMap: tex ? T(tex.scaleBump) : null,
    bumpScale: 0.14,
    roughnessMap: tex ? T(tex.scaleRoughness) : null,
    roughness: tex ? 0.9 : 0.55,
    metalness: 0.30,
    emissive: 0x100504,
    emissiveIntensity: 0.16,
  }));

  const scarMat = M(new THREE.MeshStandardMaterial({ color: C.scar, roughness: 0.88, metalness: 0.14 }));
  const tongueMat = M(new THREE.MeshPhysicalMaterial({
    color: C.tongue, roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.18, metalness: 0.02,
  }));
  // Moist clearcoat dark-crimson gums seating the glossy obsidian fangs.
  const gumMat = M(new THREE.MeshPhysicalMaterial({
    color: 0x3a0d0c, roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.18, metalness: 0.02,
  }));
  const mouthMat = M(new THREE.MeshPhysicalMaterial({
    color: C.mouth, roughness: 0.42, clearcoat: 0.65, clearcoatRoughness: 0.2, metalness: 0.02,
  }));
  // Striated muscle bands come from per-vertex colors on the buccal webs.
  const buccalMat = M(new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.48, clearcoat: 0.45,
    side: THREE.DoubleSide, metalness: 0.02,
  }));
  const nostrilMat = M(new THREE.MeshStandardMaterial({ color: C.nostril, roughness: 0.92, metalness: 0.0 }));
  // Deep pharyngeal throat tunnel — inward-facing glowing furnace interior.
  const pharynxMat = M(new THREE.MeshStandardMaterial({
    color: 0x1a0603,
    emissive: tex ? 0xffffff : C.flame,
    emissiveMap: tex ? T(tex.furnace) : null,
    emissiveIntensity: 0.0,
    side: THREE.BackSide,
    roughness: 0.55,
    metalness: 0.0,
  }));
  const crestWebMat = M(new THREE.MeshStandardMaterial({
    color: C.crestWeb,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.06,
    emissive: 0x100504,
    emissiveIntensity: 0.16,
  }));

  // Smoky dark slate black leathery wing membrane — MeshPhysicalMaterial sheen.
  const membraneMat = M(new THREE.MeshPhysicalMaterial({
    color: tex ? 0xffffff : C.membrane,
    map: tex ? T(tex.membraneAlbedo) : null,
    bumpMap: tex ? T(tex.membraneBump) : null,
    bumpScale: 0.12,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.08,
    sheen: 0.80,
    sheenColor: 0x6e1a14,
    sheenRoughness: 0.58,
    clearcoat: 0.08,
    emissive: 0x160608,
    emissiveIntensity: 0.24,
  }));

  const eyeMat = M(new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : 0x2a0c04,
    map: tex ? T(tex.eye) : null,
    emissive: C.eye,
    emissiveMap: tex ? T(tex.eye) : null,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.0,
  }));

  // Wet glossy corneal glass dome over each molten amber-red slit eye.
  const corneaMat = M(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }));

  // Subtle translucent heat-saliva strands between fangs during roars.
  const salivaMat = M(new THREE.MeshPhysicalMaterial({
    color: 0xffb0a0,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    roughness: 0.12,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }));

  /* ------------------------------------------------------------------ *
   * Scene graph skeleton (contract pivots, 100% intact)
   * ------------------------------------------------------------------ */

  const group = new THREE.Group();
  group.name = 'balerion_root';

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'bodyPivot';
  group.add(bodyPivot);

  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'torsoGroup';
  bodyPivot.add(torsoGroup);

  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = 'pelvisGroup';
  pelvisGroup.position.set(0, 20.0, -8.75);
  torsoGroup.add(pelvisGroup);

  const neckRoot = new THREE.Group();
  neckRoot.name = 'neckRoot';
  neckRoot.position.set(0, 23.2, 22.5);
  torsoGroup.add(neckRoot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.name = 'leftWingPivot';
  leftWingPivot.position.set(-9.5, 27.0, 11.0);
  torsoGroup.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.name = 'rightWingPivot';
  rightWingPivot.position.set(9.5, 27.0, 11.0);
  torsoGroup.add(rightWingPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.name = 'leftLegPivot';
  leftLegPivot.position.set(-8.2, 16.5, -3.5);
  torsoGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.name = 'rightLegPivot';
  rightLegPivot.position.set(8.2, 16.5, -3.5);
  torsoGroup.add(rightLegPivot);

  const tailRoot = new THREE.Group();
  tailRoot.name = 'tailRoot';
  pelvisGroup.add(tailRoot);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';

  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';

  /* ------------------------------------------------------------------ *
   * Generic sculpting helpers (V3 core toolkit)
   * ------------------------------------------------------------------ */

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

  function tagSide(s) { return s > 0 ? 'R' : 'L'; }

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
   * Non-elliptical sculpted loft along local Z.
   * ring: { z, rx, ry, cy, belly, pinch, bulge, fold }
   *  - belly: extra downward stretch of lower half (sternum / sagging gut)
   *  - pinch: dorsal spine-ridge groove pulled into the top centerline
   *  - bulge: lateral muscular flare (scapulae / haunch blend)
   *  - fold:  organic horizontal skin crease built into the radii
   */
  function sculptedLoft(rings, radialSegs, uvTile, subdiv) {
    const descending = rings[0].z >= rings[rings.length - 1].z;
    let rs = descending ? rings : rings.slice().reverse();
    if (subdiv > 1) rs = subdivideRings(rs, subdiv);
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
        m *= 1 + fold;
        const x = ca * r.rx * m;
        let y = r.cy + sa * r.ry * m;
        if (sa > 0) y = r.cy + sa * r.ry * m * (1 - (r.flatTop || 0) * sa * sa);
        else y = r.cy + sa * r.ry * m * (1 + belly);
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
    g.userData.grid = { stride, rows: nR, zs: rs.map((r) => r.z) };
    smoothNormals(g);
    return G(g);
  }

  /** Linear ring subdivision (profile stays identical, vertex density rises). */
  function subdivideRings(rs, n) {
    const keys = ['z', 'rx', 'ry', 'cy', 'belly', 'pinch', 'bulge', 'fold', 'flatTop'];
    const out = [];
    for (let i = 0; i < rs.length - 1; i++) {
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const ring = {};
        for (const key of keys) {
          const a = rs[i][key] || 0;
          ring[key] = a + ((rs[i + 1][key] || 0) - a) * t;
        }
        out.push(ring);
      }
    }
    out.push(rs[rs.length - 1]);
    return out;
  }

  /** computeVertexNormals + weld of the duplicated UV seam column (no crease). */
  function smoothNormals(g) {
    g.computeVertexNormals();
    const { stride, rows } = g.userData.grid;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    for (let i = 0; i < rows; i++) {
      const a = i * stride;
      const b = a + stride - 1;
      v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
  }

  /**
   * Deterministic multi-frequency organic displacement along vertex normals.
   * tOfRow maps a grid row to 0..1 along the segment; displacement fades to
   * zero at both ends so neighbouring collars stay seamless.
   */
  function craggyDisplace(g, amp, freq, tOfRow, fade) {
    const { stride, rows } = g.userData.grid;
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    const f = fade || 0.14;
    const smooth = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
    for (let i = 0; i < rows; i++) {
      const t = tOfRow(i);
      const taper = smooth(t / f) * smooth((1 - t) / f);
      if (taper <= 0) continue;
      for (let j = 0; j < stride; j++) {
        const v = i * stride + j;
        const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
        const nx = nrm.getX(v), ny = nrm.getY(v), nz = nrm.getZ(v);
        const ventral = ny < -0.6 ? 0.35 : 1; // belly stays smoother under the scutes
        const d = amp * taper * ventral * craggyNoise(x * freq + 17.3, y * freq + 5.1, z * freq + 9.7);
        pos.setXYZ(v, x + nx * d, y + ny * d, z + nz * d);
      }
    }
    pos.needsUpdate = true;
    smoothNormals(g);
    return g;
  }

  const craggyLoft = (g, za, zb, amp, freq, fade) =>
    craggyDisplace(g, amp, freq, (i) => (g.userData.grid.zs[i] - za) / (zb - za), fade);
  const craggyTube = (g, amp, freq) =>
    craggyDisplace(g, amp, freq, (i) => i / (g.userData.grid.rows - 1));

  /** Bilinear position + normal at fractional (row, col) of a lofted grid. */
  function surfAt(g, row, col) {
    const { stride, rows } = g.userData.grid;
    const r0 = Math.max(0, Math.min(rows - 2, Math.floor(row)));
    const fr = Math.max(0, Math.min(1, row - r0));
    const wrapped = ((col % (stride - 1)) + (stride - 1)) % (stride - 1);
    const c0 = Math.min(stride - 2, Math.floor(wrapped));
    const fc = Math.max(0, Math.min(1, wrapped - c0));
    const P0 = g.attributes.position, N0 = g.attributes.normal;
    const p = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 2; dc++) {
        const w = (dr ? fr : 1 - fr) * (dc ? fc : 1 - fc);
        const v = (r0 + dr) * stride + c0 + dc;
        p.addScaledVector(t.fromBufferAttribute(P0, v), w);
        n.addScaledVector(t.fromBufferAttribute(N0, v), w);
      }
    }
    return { p, n: n.normalize() };
  }

  /** Surface point of a loft at axial z and ring angle a (0 = +X, PI/2 = top). */
  function loftSurf(g, z, a) {
    const { zs, stride } = g.userData.grid;
    let row = z >= zs[0] ? 0 : zs.length - 1;
    for (let i = 0; i < zs.length - 1; i++) {
      if (z <= zs[i] && z >= zs[i + 1]) {
        row = i + (zs[i] - z) / (zs[i] - zs[i + 1] || 1);
        break;
      }
    }
    return surfAt(g, row, ((((a % TAU) + TAU) % TAU) / TAU) * (stride - 1));
  }

  /** Surface point of a tube at station t on the side facing direction dir. */
  function tubeSurf(g, t, dir) {
    const { stride, rows } = g.userData.grid;
    const row = t * (rows - 1);
    const ri = Math.round(row);
    const nrm = g.attributes.normal;
    let best = 0, bestDot = -Infinity;
    for (let j = 0; j < stride - 1; j++) {
      const v = ri * stride + j;
      const d = nrm.getX(v) * dir[0] + nrm.getY(v) * dir[1] + nrm.getZ(v) * dir[2];
      if (d > bestDot) { bestDot = d; best = j; }
    }
    return surfAt(g, row, best);
  }

  /**
   * Armor plate hugging a lofted surface: rows/cols are sampled straight from
   * the displaced grid so the plate can never float or cut through the hide.
   * v runs front -> rear; `lift` raises the overlapping rear edge.
   */
  function hugPlate(g, rowFront, rowRear, colMid, colHalf, lift, su, sv) {
    const positions = [], uvs = [], indices = [], bottom = [];
    for (let iv = 0; iv <= sv; iv++) {
      const v = iv / sv;
      for (let iu = 0; iu <= su; iu++) {
        const u = iu / su;
        const across = 2 * u - 1;
        const point = (1 - Math.abs(across)) * v * 0.3; // chevron tip trails rearward
        const row = rowFront + (rowRear - rowFront) * (v + point);
        const srf = surfAt(g, row, colMid + across * colHalf * (1 - 0.2 * v));
        const h = 0.06 + lift * (0.25 + 0.75 * v) * Math.cos(across * 1.3);
        positions.push(srf.p.x + srf.n.x * h, srf.p.y + srf.n.y * h, srf.p.z + srf.n.z * h);
        bottom.push(srf.p.x - srf.n.x * 0.12, srf.p.y - srf.n.y * 0.12, srf.p.z - srf.n.z * 0.12);
        uvs.push(u, v);
      }
    }
    for (let iv = 0; iv < sv; iv++) {
      for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu;
        const b = a + su + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return closeShell(positions, uvs, indices, bottom, su, sv);
  }

  const rowAtZ = (g, z) => {
    const { zs } = g.userData.grid;
    for (let i = 0; i < zs.length - 1; i++) {
      if (z <= zs[i] && z >= zs[i + 1]) return i + (zs[i] - z) / (zs[i] - zs[i + 1] || 1);
    }
    return z >= zs[0] ? 0 : zs.length - 1;
  };

  /** Ventral scute wrapped around the underside of a loft (z decreasing = rearward). */
  function bellyPlate(g, zFront, zRear, halfAngle, lift) {
    const perRad = (g.userData.grid.stride - 1) / TAU;
    return hugPlate(g, rowAtZ(g, zFront), rowAtZ(g, zRear), 1.5 * Math.PI * perRad, halfAngle * perRad,
      lift, 10, 4);
  }

  /** Plate on the side of a limb tube facing `dir`, between stations t0..t1. */
  function limbPlate(g, t0, t1, dir, halfCols, lift) {
    const { stride, rows } = g.userData.grid;
    const ri = Math.round(((t0 + t1) / 2) * (rows - 1));
    const nrm = g.attributes.normal;
    let best = 0, bestDot = -Infinity;
    for (let j = 0; j < stride - 1; j++) {
      const v = ri * stride + j;
      const d = nrm.getX(v) * dir[0] + nrm.getY(v) * dir[1] + nrm.getZ(v) * dir[2];
      if (d > bestDot) { bestDot = d; best = j; }
    }
    // Negative half-width keeps the winding outward on tubes (rows run with the axis).
    return hugPlate(g, t0 * (rows - 1), t1 * (rows - 1), best, -halfCols, lift, 8, 5);
  }

  /** Healed gouge following the hide from (z0, a0) to (z1, a1). */
  function hugScar(g, z0, a0, z1, a1, radius) {
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const srf = loftSurf(g, z0 + (z1 - z0) * t, a0 + (a1 - a0) * t + Math.sin(t * 9) * 0.04);
      srf.p.addScaledVector(srf.n, radius * 0.45);
      pts.push([srf.p.x, srf.p.y, srf.p.z]);
    }
    return tubeAlongCurve(pts,
      (t, ca, sa) => radius * (0.25 + 0.85 * Math.sin(Math.PI * t)) * (1 + 0.35 * Math.cos(2 * Math.atan2(sa, ca))),
      16, 8, true, true);
  }

  /** Orient a +Y-domed, +Z-trailing plate onto a surface sample. */
  function seat(m, srf, sink) {
    const zAxis = new THREE.Vector3(0, 0, -1).addScaledVector(srf.n, srf.n.z).normalize();
    const xAxis = new THREE.Vector3().crossVectors(srf.n, zAxis);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, srf.n, zAxis));
    m.rotateX(-0.10); // rear edge lifts over the next plate
    m.position.copy(srf.p).addScaledVector(srf.n, -sink);
    return m;
  }

  /** Concatenate small static geometries into one draw call. */
  function mergeGeos(list) {
    const pos = [], nrm = [], uv = [], idx = [];
    let base = 0;
    for (const g of list) {
      const p = g.attributes.position;
      for (let i = 0; i < p.array.length; i++) pos.push(p.array[i]);
      for (let i = 0; i < p.array.length; i++) nrm.push(g.attributes.normal.array[i]);
      for (let i = 0; i < p.count * 2; i++) uv.push(g.attributes.uv.array[i]);
      for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
      base += p.count;
      geometries.delete(g);
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    out.setIndex(idx);
    return G(out);
  }

  /** Tapered sculpted tube along a CatmullRomCurve3 (horns, claws, muscles, tendons). */
  function tubeAlongCurve(points, radiusFn, tubularSegs, radialSegs, capStart, capEnd) {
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
        idx.push(a, b, c, b, d, c); // outward-facing radial winding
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
    g.userData.grid = { stride, rows: tubularSegs + 1 };
    smoothNormals(g);
    return G(g);
  }

  /** Straight tapered limb/muscle segment between two points (bulge aware). */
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

  /** Curved overlapping chevron armor scute: closed shell (top, underside, rim). */
  function scuteGeometry(w, h, len, segsU, segsV) {
    const su = segsU || 8;
    const sv = segsV || 5;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= sv; iv++) {
      const v = iv / sv;
      for (let iu = 0; iu <= su; iu++) {
        const u = iu / su;
        const across = (2 * u - 1);
        const dome = h * Math.cos(across * 1.15) * (1 - 0.35 * v);
        const chevron = h * 0.7 * (1 - Math.abs(across)) * v; // V pointing backward
        positions.push(across * w * 0.5 * (1 - 0.22 * v), dome, v * len + chevron);
        uvs.push(u, v);
      }
    }
    for (let iv = 0; iv < sv; iv++) {
      for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu;
        const b = a + su + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const thick = Math.max(0.07, h * 0.28);
    const top = (su + 1) * (sv + 1);
    const bottom = [];
    for (let i = 0; i < top; i++) bottom.push(positions[i * 3], positions[i * 3 + 1] - thick, positions[i * 3 + 2]);
    return closeShell(positions, uvs, indices, bottom, su, sv);
  }

  /** Add underside + hard-edged rim to a (su x sv) top sheet. */
  function closeShell(positions, uvs, indices, bottom, su, sv) {
    const top = (su + 1) * (sv + 1);
    const topIdx = indices.length;
    for (let i = 0; i < top; i++) {
      positions.push(bottom[i * 3], bottom[i * 3 + 1], bottom[i * 3 + 2]);
      uvs.push(uvs[i * 2], uvs[i * 2 + 1]);
    }
    for (let i = 0; i < topIdx; i += 3) {
      indices.push(indices[i] + top, indices[i + 2] + top, indices[i + 1] + top);
    }
    // Rim with its own vertices (hard bevel edge), walked around the perimeter.
    const loop = [];
    for (let iu = 0; iu < su; iu++) loop.push(iu);
    for (let iv = 0; iv < sv; iv++) loop.push(iv * (su + 1) + su);
    for (let iu = su; iu > 0; iu--) loop.push(sv * (su + 1) + iu);
    for (let iv = sv; iv > 0; iv--) loop.push(iv * (su + 1));
    const rim = positions.length / 3;
    for (const v of loop) {
      for (const o of [v, v + top]) {
        positions.push(positions[o * 3], positions[o * 3 + 1], positions[o * 3 + 2]);
        uvs.push(uvs[o * 2], uvs[o * 2 + 1]);
      }
    }
    for (let i = 0; i < loop.length; i++) {
      const p0 = rim + i * 2;
      const p1 = rim + ((i + 1) % loop.length) * 2;
      indices.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return G(g);
  }

  /** Backward-swept curved serrated obsidian crest blade (sculpted tube). */
  function crestBlade(h, w, sweep) {
    return tubeAlongCurve(
      [[0, 0, 0], [0, h * 0.42, -sweep * 0.25], [0, h * 0.82, -sweep * 0.72], [0, h, -sweep]],
      (t, ca, sa) => w * (1 - t * 0.86) * (1 + 0.18 * Math.cos(2 * Math.atan2(sa, ca))) + 0.015,
      10, 8, true, true,
    );
  }

  /* ------------------------------------------------------------------ *
   * V3 AREA 1 — COLOSSAL APEX TORSO
   * Non-elliptical sculptedLoft: broad ribcage, deep sternum keel, pinched
   * dorsal ridge, blended scapulae. NO CylinderGeometry pipes, NO
   * BoxGeometry plates, NO SphereGeometry shoulder balls.
   * ------------------------------------------------------------------ */

  const TORSO_RINGS = [
    { z: 23.75, rx: 7.6, ry: 6.2, cy: 22.4, belly: 0.04, pinch: 0.20, bulge: 0.16, flatTop: 0.10 },
    { z: 21.50, rx: 10.2, ry: 7.4, cy: 22.0, belly: 0.07, pinch: 0.22, bulge: 0.24, flatTop: 0.12 },
    { z: 19.00, rx: 12.4, ry: 7.8, cy: 21.6, belly: 0.10, pinch: 0.23, bulge: 0.28, flatTop: 0.14, fold: -0.012 },
    { z: 16.00, rx: 13.6, ry: 8.0, cy: 21.2, belly: 0.12, pinch: 0.24, bulge: 0.22, flatTop: 0.16 },
    { z: 14.25, rx: 13.8, ry: 8.1, cy: 21.1, belly: 0.13, pinch: 0.24, bulge: 0.18, flatTop: 0.16 },
    { z: 12.50, rx: 13.8, ry: 8.2, cy: 21.0, belly: 0.14, pinch: 0.24, bulge: 0.14, flatTop: 0.16, fold: -0.015 },
    { z: 10.25, rx: 13.6, ry: 8.3, cy: 21.0, belly: 0.15, pinch: 0.23, bulge: 0.10, flatTop: 0.16 },
    { z: 8.00, rx: 13.3, ry: 8.4, cy: 20.9, belly: 0.15, pinch: 0.23, bulge: 0.08, flatTop: 0.16 },
    { z: 6.00, rx: 12.8, ry: 8.2, cy: 20.8, belly: 0.15, pinch: 0.23, bulge: 0.06, flatTop: 0.15 },
    { z: 4.00, rx: 12.1, ry: 8.0, cy: 20.7, belly: 0.14, pinch: 0.22, bulge: 0.05, flatTop: 0.14, fold: -0.018 },
    { z: 2.00, rx: 11.3, ry: 7.7, cy: 20.6, belly: 0.13, pinch: 0.22, bulge: 0.03, flatTop: 0.13 },
    { z: 0.00, rx: 10.4, ry: 7.4, cy: 20.5, belly: 0.12, pinch: 0.21, bulge: 0.02, flatTop: 0.12 },
    { z: -1.75, rx: 9.5, ry: 6.9, cy: 20.3, belly: 0.11, pinch: 0.20, bulge: 0.00, flatTop: 0.10 },
    { z: -3.50, rx: 8.6, ry: 6.4, cy: 20.2, belly: 0.10, pinch: 0.20, bulge: 0.00, flatTop: 0.10, fold: -0.012 },
    { z: -6.20, rx: 7.1, ry: 5.6, cy: 20.0, belly: 0.08, pinch: 0.18, bulge: 0.00, flatTop: 0.08 },
    { z: -8.75, rx: 6.2, ry: 5.2, cy: 19.8, belly: 0.05, pinch: 0.16, bulge: 0.00, flatTop: 0.06 },
  ];

  function torsoProfile(z) {
    const st = TORSO_RINGS;
    if (z >= st[0].z) return st[0];
    if (z <= st[st.length - 1].z) return st[st.length - 1];
    for (let i = 0; i < st.length - 1; i++) {
      if (z <= st[i].z && z >= st[i + 1].z) {
        const t = (st[i].z - z) / (st[i].z - st[i + 1].z);
        const L = (k) => (st[i][k] || 0) + ((st[i + 1][k] || 0) - (st[i][k] || 0)) * t;
        return { z, rx: L('rx'), ry: L('ry'), cy: L('cy'), belly: L('belly'), pinch: L('pinch'), bulge: L('bulge'), flatTop: L('flatTop') };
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
    return p.cy + p.ry * (1 - p.pinch * 0.5) * (1 - (p.flatTop || 0));
  };

  const torsoGeo = craggyLoft(sculptedLoft(TORSO_RINGS, 64, 7, 3), -8.75, 23.75, 0.75, 0.30, 0.10);
  const torsoMesh = mesh(torsoGeo, scaleMatPrimary, 'torso');
  torsoGroup.add(torsoMesh);

  // Sleek sternum keel flowing into the neck: smooth spline, no hanging lobe.
  {
    // [rx, ry, z] and keel underside height along the same spline stations.
    const stations = [[0.50, 0.79, 20.4], [1.10, 1.76, 17.5], [1.30, 2.11, 13.0], [1.00, 1.67, 8.5], [0.45, 0.79, 5.0]];
    const underside = [12.5, 10.0, 8.75, 9.65, 10.8];
    const spline = (pts) => new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5,
    );
    const size = spline(stations);
    const low = spline(underside.map((y, i) => [0, y, stations[i][2]]));
    const rings = [];
    for (let i = 0; i <= 16; i++) {
      const r = size.getPoint(i / 16);
      rings.push({ z: r.z, rx: r.x, ry: r.y, cy: low.getPoint(i / 16).y + r.y });
    }
    torsoGroup.add(mesh(sculptedLoft(rings, 30, 4), scaleMatSecondary, 'chestKeel'));
  }

  // 4 overlapping swept armored scapular shoulder pauldrons PER shoulder,
  // seated on the displaced hide (children of the breathing torso mesh).
  const pauldronGeo = scuteGeometry(5.2, 1.15, 3.6, 10, 6);
  const pauldrons = [];
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    for (let k = 0; k < 4; k++) {
      const z = 19.5 - k * 2.3;
      const surf = loftSurf(torsoGeo, z, side > 0 ? 0.68 : Math.PI - 0.68);
      const sc = mesh(pauldronGeo, plateMat, `scapularPauldron_${tag}_${k}`, null, null,
        [1 - k * 0.10, 1 - k * 0.08, 1 - k * 0.07]);
      seat(sc, surf, 0.10);
      torsoMesh.add(sc);
      pauldrons.push(sc);
    }
  }

  // Sculpted pectoral muscle bands bridging chest keel to wing shoulders.
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    for (let b = 0; b < 2; b++) {
      const band = new THREE.Mesh(tubeAlongCurve(
        [[side * (1.5 + b * 0.8), 12.2 + b * 1.4, 17.0],
          [side * (5.0 + b * 0.9), 14.2 + b * 1.6, 15.5],
          [side * 8.8, 21.2 + b * 1.4, 13.2],
          [side * 9.5, 27.0, 11.0]],
        (t) => (0.95 - b * 0.15) * (1 - 0.35 * t) + 0.55 * Math.sin(Math.PI * t),
        16, 12, true, true,
      ), scaleMatPrimary);
      band.name = `pectoralBand_${tag}_${b}`;
      torsoGroup.add(band);
    }
  }

  // 6 curved lateral ribcage muscle ridges per side.
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    for (let k = 0; k < 6; k++) {
      const z = 15.5 - k * 3.4;
      const p = torsoProfile(z);
      const ridge = new THREE.Mesh(tubeAlongCurve(
        [[side * (p.rx * 0.55), p.cy - p.ry * (0.85 + p.belly), z + 0.6],
          [side * (p.rx * 1.03), p.cy - p.ry * 0.10, z],
          [side * (p.rx * 0.88), p.cy + p.ry * 0.68, z - 1.1]],
        (t) => (0.42 + k * 0.02) * (0.6 + 0.65 * Math.sin(Math.PI * t)),
        14, 10, true, true,
      ), scaleMatPrimary);
      ridge.name = `ribRidge_${tag}_${k}`;
      torsoGroup.add(ridge);
    }
  }

  // 32 overlapping curved chevron ventral iron-charcoal scutes, wrapped on the belly.
  for (let i = 0; i < 32; i++) {
    const z = 22.6 - i * 0.96;
    torsoMesh.add(mesh(bellyPlate(torsoGeo, z, z - 1.25, 0.72, 0.42), scaleMatSecondary, `bellyScute_${i}`));
  }

  // Ancient battle scars on the flanks + Valyrian claw-rakes (follow the hide).
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    const fa = (a) => (side > 0 ? a : Math.PI - a);
    torsoMesh.add(mesh(hugScar(torsoGeo, 10.5, fa(0.42), 5.0, fa(-0.12), 0.30), scarMat, `torsoScarA_${tag}`));
    torsoMesh.add(mesh(hugScar(torsoGeo, -0.2, fa(0.50), -5.2, fa(0.10), 0.24), scarMat, `torsoScarB_${tag}`));
    for (let r = 0; r < 3; r++) {
      const z0 = 18.5 - r * 2.4;
      torsoMesh.add(mesh(hugScar(torsoGeo, z0, fa(0.55), z0 - 2.8, fa(-0.28), 0.17), scarMat,
        `valyrianScar_${tag}_${r}`));
    }
  }

  /* ------------------------------------------------------------------ *
   * Debug scale box [205 x 34 x 125], bottom at y = 0
   * ------------------------------------------------------------------ */

  if (opts.debugBounds) {
    const bbox = new THREE.Box3(
      new THREE.Vector3(-SPEC.WINGSPAN_M / 2, 0, -SPEC.LENGTH_M / 2),
      new THREE.Vector3(SPEC.WINGSPAN_M / 2, SPEC.HEIGHT_M, SPEC.LENGTH_M / 2),
    );
    const helper = new THREE.Box3Helper(bbox, 0xff5533);
    helper.name = 'debugBounds';
    helper.material.transparent = true;
    helper.material.opacity = 0.32;
    helper.material.depthWrite = false;
    helper.userData.noShadow = true;
    group.add(helper);
  }

  /* ------------------------------------------------------------------ *
   * V3 AREA 4 — COLOSSAL DIGITIGRADE HIND LEGS
   * Sculpted haunches, calf + Achilles tendon ridge, overlapping armored
   * thigh/shin plates, articulated 3-joint toes, curved iron-black sickle
   * talons resting cleanly on y = 0.00. NO front limbs.
   * ------------------------------------------------------------------ */

  function buildLeg(side, pivot) {
    const tag = tagSide(side);

    // Massive sculpted haunch / thigh with muscular bulge.
    const kneePos = [side * 0.6, -7.0, 4.0];
    const thigh = limbBetween([0, 0.4, 0.1], kneePos, 3.5, 2.25, 0.34, 0.95, scaleMatPrimary, 26, 26);
    craggyTube(thigh.geometry, 0.42, 0.75);
    thigh.name = `thigh_${tag}`;
    pivot.add(thigh);

    // Overlapping armored thigh plates hugging the muscle.
    pivot.add(mesh(limbPlate(thigh.geometry, 0.18, 0.55, [side, 0.45, 0.6], 5, 0.42),
      scaleMatSecondary, `thighPlateA_${tag}`));
    pivot.add(mesh(limbPlate(thigh.geometry, 0.46, 0.80, [side, 0.35, 0.55], 5, 0.36),
      scaleMatSecondary, `thighPlateB_${tag}`));

    const kneePivot = new THREE.Group();
    kneePivot.name = `kneePivot_${tag}`;
    kneePivot.position.set(kneePos[0], kneePos[1], kneePos[2]);
    pivot.add(kneePivot);

    // Calf: sculpted shin with flexor bulge + Achilles tendon ridge behind.
    const anklePos = [-side * 0.4, -6.4, -6.0];
    const shin = limbBetween([0, 0, 0], anklePos, 2.05, 1.3, 0.40, 0.65, scaleMatPrimary, 24, 22);
    craggyTube(shin.geometry, 0.28, 0.95);
    shin.name = `shin_${tag}`;
    kneePivot.add(shin);
    const achilles = new THREE.Mesh(tubeAlongCurve(
      [[0, -0.5, -1.4], [-side * 0.15, -3.1, -3.2], [anklePos[0], anklePos[1] + 0.25, anklePos[2] - 0.7]],
      (t) => 0.42 * (1 - 0.55 * t) + 0.14,
      10, 8, true, true,
    ), scaleMatPrimary);
    achilles.name = `achilles_${tag}`;
    kneePivot.add(achilles);

    // Gnarled armored reverse-knee plate.
    kneePivot.add(mesh(limbPlate(shin.geometry, 0.0, 0.20, [0, 0.4, 1], 5, 0.50), plateMat, `kneePlate_${tag}`));

    // Overlapping armored shin plates + heel spur.
    kneePivot.add(mesh(limbPlate(shin.geometry, 0.16, 0.50, [side * 0.3, 0, 1], 4, 0.32),
      scaleMatSecondary, `shinPlateA_${tag}`));
    kneePivot.add(mesh(limbPlate(shin.geometry, 0.44, 0.78, [side * 0.3, 0, 1], 4, 0.26),
      scaleMatSecondary, `shinPlateB_${tag}`));
    kneePivot.add(new THREE.Mesh(tubeAlongCurve(
      [anklePos, [anklePos[0], anklePos[1] + 0.7, anklePos[2] - 0.9],
        [anklePos[0], anklePos[1] + 1.3, anklePos[2] - 1.8]],
      (t) => 0.55 * (1 - t) + 0.06, 8, 7, true, true,
    ), obsidianMat));

    const anklePivot = new THREE.Group();
    anklePivot.name = `anklePivot_${tag}`;
    anklePivot.position.set(anklePos[0], anklePos[1], anklePos[2]);
    kneePivot.add(anklePivot);

    // Metatarsus: ankle -> foot base.
    const footPos = [0, -3.4, 2.9];
    const meta = limbBetween([0, 0, 0], footPos, 1.25, 0.95, null, 0, scaleMatPrimary, 10, 10);
    meta.name = `metatarsal_${tag}`;
    anklePivot.add(meta);
    // Sculpted plantar foot-pad cushion.
    anklePivot.add(mesh(sculptedLoft([
      { z: 0.8, rx: 0.95, ry: 0.32, cy: 0 },
      { z: 0.0, rx: 1.45, ry: 0.42, cy: -0.06 },
      { z: -0.8, rx: 0.90, ry: 0.30, cy: 0 },
    ], 14, 2), scaleMatSecondary, `footPad_${tag}`,
      [footPos[0], footPos[1] - 0.30, footPos[2]]));

    // Three forward 3-joint toes + massive curved iron-black sickle talons.
    const knuckles = [
      [side * 2.2, -4.1, 5.9],
      [0, -4.1, 6.4],
      [-side * 2.2, -4.1, 5.9],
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
      const s1 = limbBetween(footPos, j1, 0.72, 0.58, null, 0, scaleMatPrimary, 7, 9);
      s1.name = `toe${ti}a_${tag}`;
      anklePivot.add(s1);
      const s2 = limbBetween(j1, j2, 0.58, 0.42, null, 0, scaleMatPrimary, 7, 8);
      s2.name = `toe${ti}b_${tag}`;
      anklePivot.add(s2);
      const s3 = limbBetween(j2, k, 0.42, 0.30, null, 0, scaleMatPrimary, 6, 8);
      s3.name = `toe${ti}c_${tag}`;
      anklePivot.add(s3);

      // Heavy curved sickle talon (tip rests at ground level after snap).
      const tipX = k[0] + side * 0.2 * (ti === 0 ? 1 : ti === 2 ? -1 : 0);
      const tip = [tipX, k[1] - 0.62, k[2] + 1.7];
      const claw = new THREE.Mesh(tubeAlongCurve(
        [j2,
          [j2[0] + (tip[0] - j2[0]) * 0.5, j2[1] - 0.18, j2[2] + (tip[2] - j2[2]) * 0.5],
          [tip[0], tip[1] + 0.12, tip[2] - 0.12],
          tip],
        (t) => 0.38 * (1 - t) + 0.04, 10, 8, true, true,
      ), obsidianMat);
      claw.name = `talon_${tag}_${ti}`;
      anklePivot.add(claw);
      // Keratin claw-sheath collar at the talon root.
      const sheath = new THREE.Mesh(tubeAlongCurve(
        [j2,
          [j2[0] + (tip[0] - j2[0]) * 0.14, j2[1] - 0.05, j2[2] + (tip[2] - j2[2]) * 0.14],
          [j2[0] + (tip[0] - j2[0]) * 0.26, j2[1] - 0.10, j2[2] + (tip[2] - j2[2]) * 0.26]],
        (t) => 0.45 * (1 - 0.22 * t) + 0.04, 5, 9, true, true,
      ), plateMat);
      sheath.name = `talonSheath_${tag}_${ti}`;
      anklePivot.add(sheath);
      // Sculpted foot-pad cushion beneath each toe knuckle.
      anklePivot.add(mesh(sculptedLoft([
        { z: 0.55, rx: 0.30, ry: 0.14, cy: 0 },
        { z: 0.0, rx: 0.48, ry: 0.20, cy: -0.03 },
        { z: -0.55, rx: 0.28, ry: 0.13, cy: 0 },
      ], 10, 2), scaleMatSecondary, `toePad_${tag}_${ti}`,
        [k[0], k[1] - 0.22, k[2]]));
    });

    // Rear dewclaw (3-joint theropod hallux).
    const dewK = [0, -3.7, -0.4];
    const dewToe = limbBetween(footPos, dewK, 0.55, 0.35, null, 0, scaleMatPrimary, 7, 8);
    dewToe.name = `dewToe_${tag}`;
    anklePivot.add(dewToe);
    const dewClaw = new THREE.Mesh(tubeAlongCurve(
      [dewK, [dewK[0], dewK[1] - 0.32, dewK[2] - 0.3], [dewK[0], dewK[1] - 0.7, dewK[2] - 0.65]],
      (t) => 0.3 * (1 - t) + 0.035, 8, 7, true, true,
    ), obsidianMat);
    dewClaw.name = `dewClaw_${tag}`;
    anklePivot.add(dewClaw);
    anklePivot.add(mesh(tubeAlongCurve(
      [dewK, [dewK[0], dewK[1] - 0.09, dewK[2] - 0.09], [dewK[0], dewK[1] - 0.18, dewK[2] - 0.17]],
      (t) => 0.38 * (1 - 0.22 * t), 4, 9, true, true,
    ), plateMat, `dewClawSheath_${tag}`));

    return {
      kneePivot, anklePivot,
      thighGeo: thigh.geometry, shinGeo: shin.geometry, metaGeo: meta.geometry,
    };
  }

  const leftLeg = buildLeg(-1, leftLegPivot);
  const rightLeg = buildLeg(1, rightLegPivot);

  // Snap both legs so the sickle talon bottoms rest EXACTLY on y = 0.00.
  group.updateMatrixWorld(true);
  const footBox = new THREE.Box3();
  for (const pivot of [leftLegPivot, rightLegPivot]) {
    footBox.setFromObject(pivot);
    if (Number.isFinite(footBox.min.y)) pivot.position.y -= footBox.min.y;
  }
  group.updateMatrixWorld(true);

  /* ------------------------------------------------------------------ *
   * V3 AREA 1 (cont.) — Sculpted collared neck & tail segments, lateral
   * tendon cords, Valyrian battle scars, and CONTINUOUS dense serrated
   * obsidian dorsal crest (60+ curved blades + dark smoky webbing).
   * ------------------------------------------------------------------ */

  /** Smooth backward-overlapping collar loft for tail (extends along -Z).
   *  Subtle 1.03x blend + linear taper — ZERO hard bulging accordion rings. */
  function tailSegmentLoft(len, r0, r1) {
    const at = (t) => r0 + (r1 - r0) * t;
    return sculptedLoft([
      { z: 0.45, rx: r0 * 1.03, ry: r0 * 1.03, cy: 0, fold: 0.004 },
      { z: 0.0, rx: r0, ry: r0, cy: 0 },
      { z: -len * 0.22, rx: at(0.22), ry: at(0.22), cy: 0 },
      { z: -len * 0.45, rx: at(0.45), ry: at(0.45), cy: 0 },
      { z: -len * 0.68, rx: at(0.68), ry: at(0.68), cy: 0 },
      { z: -len * 0.88, rx: at(0.88), ry: at(0.88), cy: 0 },
      { z: -len, rx: r1, ry: r1, cy: 0, fold: -0.003 },
    ], r0 > 2 ? 34 : 24, 5, r0 > 2 ? 3 : 2);
  }

  /** Smooth backward-overlapping collar loft for neck (extends along +Z,
   *  collar at z: -0.45 with a subtle 1.03x smooth blend so the neck reads
   *  as ONE colossal continuous muscular pillar). */
  function neckSegmentLoft(len, r0, r1) {
    const at = (t) => r0 + (r1 - r0) * t;
    return sculptedLoft([
      { z: -0.45, rx: r0 * 1.03, ry: r0 * 1.03, cy: 0, fold: 0.004 },
      { z: 0.0, rx: r0, ry: r0, cy: 0 },
      { z: len * 0.22, rx: at(0.22), ry: at(0.22), cy: 0 },
      { z: len * 0.45, rx: at(0.45), ry: at(0.45), cy: 0 },
      { z: len * 0.68, rx: at(0.68), ry: at(0.68), cy: 0 },
      { z: len * 0.88, rx: at(0.88), ry: at(0.88), cy: 0 },
      { z: len, rx: r1, ry: r1, cy: 0, fold: -0.003 },
    ], 36, 5, 3);
  }

  /** Serrated dark smoky webbing ribbon between consecutive crest blades. */
  function crestWebbing(parent, name, bases, heights, sweep) {
    const n = bases.length;
    if (n < 2) return;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i < n; i++) {
      const b = bases[i];
      const h = heights[i];
      // 3 rows: base, mid-web (scalloped), blade join (below blade tip).
      pos.push(b[0], b[1], b[2]); uv.push(i / (n - 1), 0);
      pos.push(b[0], b[1] + h * 0.42, b[2] - sweep * 0.22); uv.push(i / (n - 1), 0.55);
      pos.push(b[0], b[1] + h * 0.72, b[2] - sweep * 0.55); uv.push(i / (n - 1), 1);
    }
    for (let i = 0; i < n - 1; i++) {
      for (let r = 0; r < 2; r++) {
        const a = i * 3 + r;
        const b = a + 3;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    parent.add(mesh(G(g), crestWebMat, name, null, null, null, true));
  }

  /** Add a run of dense backward-swept obsidian crest blades + smoky webbing. */
  function addCrestRun(parent, name, bases, heights, widths, sweep) {
    for (let i = 0; i < bases.length; i++) {
      const b = bases[i];
      parent.add(mesh(
        crestBlade(heights[i], widths[i], sweep), obsidianMat,
        `${name}_blade_${i}`, b, [0, 0, 0],
      ));
    }
    crestWebbing(parent, `${name}_web`, bases, heights, sweep);
  }

  // -- Tail: 10 chained sculpted segments (~53.75 m) + heavy spiked club --
  const TAIL_SEG_COUNT = 10;
  const TAIL_SEG_LEN = SPEC.TAIL_M / TAIL_SEG_COUNT; // 5.375 m
  const tailSegments = [];
  const tailBaseRotX = [];
  const tailRadii = [];
  const tailGeos = [];
  for (let i = 0; i <= TAIL_SEG_COUNT; i++) {
    const t = i / TAIL_SEG_COUNT;
    tailRadii.push(0.22 + 4.78 * Math.pow(1 - t, 1.22));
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
    const droop = 0.015 - i * 0.0015;
    seg.rotation.x = droop;
    tailBaseRotX.push(droop);

    const skin = craggyLoft(tailSegmentLoft(TAIL_SEG_LEN, r0, r1),
      0, -TAIL_SEG_LEN, r0 * 0.10, 2.2 / (r0 + 0.8));
    tailGeos.push(skin);
    seg.add(mesh(skin, scaleMatPrimary, `tailSkin_${i}`));

    // Dense serrated dorsal crest blades + smoky webbing (4 per segment).
    const cb = [];
    const ch = [];
    const cw = [];
    for (let k = 0; k < 4; k++) {
      const z = -TAIL_SEG_LEN * (0.12 + k * 0.24);
      const t = (i + (0.12 + k * 0.24)) / TAIL_SEG_COUNT;
      const rr = tailRadii[0] * Math.pow(1 - t, 1.22);
      cb.push([0, rr * 0.85, z]);
      ch.push(Math.max(0.55, 2.2 * Math.pow(1 - t, 0.9)));
      cw.push(Math.max(0.10, 0.42 * (1 - t * 0.8)));
    }
    addCrestRun(seg, `tailCrest_${i}`, cb, ch, cw, Math.max(0.45, r0 * 0.42));

    // Heavy lateral stone-shattering tail spikes.
    if (i < 8) {
      for (const side of [-1, 1]) {
        const h = Math.max(0.7, r0 * 1.2);
        const sp = new THREE.Mesh(tubeAlongCurve(
          [[side * r0 * 0.8, r0 * 0.05, -TAIL_SEG_LEN * 0.5],
            [side * (r0 * 0.8 + h * 0.45), r0 * 0.15, -TAIL_SEG_LEN * 0.62],
            [side * (r0 * 0.8 + h * 0.85), r0 * 0.35, -TAIL_SEG_LEN * 0.78]],
          (t) => Math.max(0.04, r0 * 0.3 * (1 - t)), 8, 7, true, true,
        ), obsidianMat);
        sp.name = `tailLateralSpike_${tagSide(side)}_${i}`;
        seg.add(sp);
      }
    }

    // Ventral scutes on the heavy base segments, wrapped around the underside.
    if (i < 6) {
      for (let k = 0; k < 3; k++) {
        const z = -TAIL_SEG_LEN * (0.04 + k * 0.32);
        seg.add(mesh(bellyPlate(skin, z, z - TAIL_SEG_LEN * 0.40, 0.75, r0 * 0.07),
          scaleMatSecondary, `tailScute_${i}_${k}`));
      }
    }

    // Ancient Valyrian battle scars.
    if (i === 2 || i === 5 || i === 8) {
      const fa = (a) => (i % 2 ? Math.PI - a : a);
      seg.add(mesh(hugScar(skin, -0.8, fa(0.55), -4.4, fa(0.0), 0.05 + r0 * 0.045), scarMat, `tailScar_${i}`));
    }
  }

  // Heavy spiked tail-club / spade (sculpted loft + radiating obsidian blades).
  const lastTail = tailSegments[TAIL_SEG_COUNT - 1];
  const clubZ = -TAIL_SEG_LEN + 1.8;
  const clubGeo = sculptedLoft([
    { z: clubZ + 1.2, rx: 0.45, ry: 0.45, cy: 0 },
    { z: clubZ + 0.3, rx: 1.35, ry: 1.20, cy: 0, bulge: 0.14 },
    { z: clubZ - 0.6, rx: 1.55, ry: 1.35, cy: 0, bulge: 0.18 },
    { z: clubZ - 1.4, rx: 0.85, ry: 0.75, cy: 0.05 },
    { z: clubZ - 1.8, rx: 0.12, ry: 0.12, cy: 0.10 },
  ], 18, 3);
  lastTail.add(mesh(clubGeo, obsidianMat, 'tailClubSpade'));
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * TAU;
    const blade = new THREE.Mesh(tubeAlongCurve(
      [[Math.cos(a) * 0.9, Math.sin(a) * 0.9, clubZ - 0.2],
        [Math.cos(a) * 2.1, Math.sin(a) * 2.1, clubZ - 0.9],
        [Math.cos(a) * 2.9, Math.sin(a) * 2.9, clubZ - 1.8]],
      (t) => 0.30 * (1 - t) + 0.02, 8, 6, true, true,
    ), obsidianMat);
    blade.name = `tailClubBlade_${s}`;
    lastTail.add(blade);
  }

  // -- Neck: 6 chained sculpted segments (~27.25 m along +Z) --
  const NECK_SEG_COUNT = 6;
  const NECK_SEG_LEN = 4.65; // 27.9 m path -> ~27.25 m along +Z after curl
  const neckSegments = [];
  const neckBaseRotX = [];
  const neckRadii = [];
  const neckGeos = [];
  for (let i = 0; i <= NECK_SEG_COUNT; i++) neckRadii.push(5.5 - i * 0.3833); // 5.5 m -> 3.2 m at skull

  let neckParent = neckRoot;
  for (let i = 0; i < NECK_SEG_COUNT; i++) {
    const seg = new THREE.Group();
    seg.name = `neckSegment_${i}`;
    if (i > 0) seg.position.z = NECK_SEG_LEN;
    const curl = i === 0 ? -0.01 : -0.028;
    seg.rotation.x = curl;
    neckParent.add(seg);
    neckParent = seg;
    neckSegments.push(seg);
    neckBaseRotX.push(curl);

    const r0 = neckRadii[i];
    const r1 = neckRadii[i + 1];
    const skin = craggyLoft(neckSegmentLoft(NECK_SEG_LEN, r0, r1), 0, NECK_SEG_LEN, r0 * 0.085, 0.62);
    neckGeos.push(skin);
    seg.add(mesh(skin, scaleMatPrimary, `neckSkin_${i}`));

    // Lateral muscular neck tendon cords (pillar-like armored neck).
    for (const side of [-1, 1]) {
      const cord = new THREE.Mesh(tubeAlongCurve(
        [[side * r0 * 0.92, r0 * 0.08, -0.2],
          [side * (r0 * 0.95), r0 * 0.04, NECK_SEG_LEN * 0.5],
          [side * r1 * 0.92, r1 * 0.08, NECK_SEG_LEN + 0.2]],
        (t) => 0.36 * (1 - 0.22 * t) + 0.10 * Math.sin(Math.PI * t),
        10, 8, true, true,
      ), scaleMatSecondary);
      cord.name = `neckTendon_${tagSide(side)}_${i}`;
      seg.add(cord);
    }

    // Ventral throat scutes wrapped around the underside.
    for (let k = 0; k < 3; k++) {
      const z = NECK_SEG_LEN * (1.0 - k * 0.32);
      seg.add(mesh(bellyPlate(skin, z, z - NECK_SEG_LEN * 0.40, 0.80, 0.30),
        scaleMatSecondary, `neckThroatScale_${i}_${k}`));
    }

    // Ancient Valyrian battle scars on the neck flanks.
    if (i === 1 || i === 4) {
      const fa = (a) => (i === 1 ? a : Math.PI - a);
      seg.add(mesh(hugScar(skin, 0.7, fa(0.40), 4.1, fa(-0.10), 0.22), scarMat, `neckScar_${i}`));
    }

    // Dense serrated dorsal crest blades + smoky webbing (4 per segment).
    const cb = [];
    const ch = [];
    const cw = [];
    for (let k = 0; k < 4; k++) {
      const z = NECK_SEG_LEN * (0.12 + k * 0.24);
      const rr = r0 + (r1 - r0) * (0.12 + k * 0.24);
      cb.push([0, rr * 0.88, z]);
      ch.push(Math.max(1.1, 2.3 - i * 0.14));
      cw.push(Math.max(0.22, 0.5 - i * 0.03));
    }
    addCrestRun(seg, `neckCrest_${i}`, cb, ch, cw, 1.05);
  }

  // -- Torso dorsal crest: 24 curved blades + smoky webbing from neck to pelvis --
  {
    const cb = [];
    const ch = [];
    const cw = [];
    for (let i = 0; i < 24; i++) {
      const z = 21.8 - i * 1.30;
      cb.push([0, torsoTopY(z) - 0.25, z]);
      ch.push(Math.max(0.9, 6.45 - (i / 23) * 2.0));
      cw.push(Math.max(0.20, 0.52 - (i / 23) * 0.24));
    }
    addCrestRun(torsoGroup, 'backCrest', cb, ch, cw, 1.35);
  }

  /* ------------------------------------------------------------------ *
   * V3 AREA 2 — MAMMOTH-SWALLOWING 11.5m OBSIDIAN SKULL
   * Continuous angular theropod sculptedLoft, overhanging brow shelves,
   * paired staggered armor bosses, flaring nostrils, sculpted gum/lip
   * ridges, longsword-sized CURVED INTERLOCKING OBSIDIAN FANGS visible
   * when closed, crown of horns with carved growth ridges, sunken
   * molten amber-red slit-pupil eyes, forked tongue, recessed throatCore.
   * ------------------------------------------------------------------ */

  headGroup.position.z = NECK_SEG_LEN;
  headGroup.rotation.x = 0.16;
  neckSegments[NECK_SEG_COUNT - 1].add(headGroup);

  const SKULL_RINGS = [
    { z: 0.0, rx: 2.75, ry: 2.40, cy: 0.70, bulge: 0.12, pinch: 0.12 },   // occiput / jaw joint
    { z: 0.7, rx: 2.98, ry: 2.60, cy: 0.78, bulge: 0.16, pinch: 0.13 },
    { z: 1.4, rx: 3.22, ry: 2.80, cy: 0.87, bulge: 0.24, pinch: 0.14 },   // cranium rear
    { z: 2.2, rx: 3.40, ry: 2.92, cy: 0.93, bulge: 0.34, pinch: 0.15 },   // OVERHANGING brow shelf
    { z: 3.0, rx: 3.45, ry: 2.95, cy: 0.95, bulge: 0.36, pinch: 0.16 },   // brow peak
    { z: 3.8, rx: 3.30, ry: 2.70, cy: 0.80, bulge: 0.22, pinch: 0.15 },   // heavy brow front
    { z: 4.5, rx: 3.02, ry: 2.42, cy: 0.65, bulge: -0.14, pinch: 0.13 },  // socket rim
    { z: 5.0, rx: 2.72, ry: 2.10, cy: 0.52, bulge: -0.24, pinch: 0.12 },  // SUNKEN eye socket
    { z: 5.5, rx: 2.58, ry: 1.96, cy: 0.44, bulge: -0.12, pinch: 0.11 },
    { z: 6.2, rx: 2.36, ry: 1.74, cy: 0.36, bulge: -0.04, pinch: 0.10 },  // socket front
    { z: 7.4, rx: 2.05, ry: 1.48, cy: 0.28, bulge: 0.04, pinch: 0.09 },   // brutal snout
    { z: 8.8, rx: 1.58, ry: 1.14, cy: 0.18, bulge: 0.02, pinch: 0.07 },
    { z: 10.2, rx: 1.05, ry: 0.78, cy: 0.08, pinch: 0.05 },
    { z: 11.5, rx: 0.55, ry: 0.44, cy: -0.02, pinch: 0.02 },              // snout tip (11.5 m)
  ];
  function skullProfile(z) {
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
  }

  // ONE continuous angular sculptedLoft (cranium + brow + snout seamless).
  const skullGeo = sculptedLoft(SKULL_RINGS, 44, 4, 2);
  headGroup.add(mesh(skullGeo, cranialMat, 'skull'));

  // Paired STAGGERED nasal-bridge & forehead armor bosses.
  const bossGeo = scuteGeometry(1.55, 0.55, 1.9, 7, 4);
  for (let i = 0; i < 8; i++) {
    const z = 2.2 + i * 1.08;
    const side = i % 2 === 0 ? 1 : -1;
    const boss = mesh(bossGeo, plateMat, `skullBoss_${i}`, null, null,
      [(1 - i * 0.07) * 0.75, 1 - i * 0.06, (1 - i * 0.05) * 0.8]);
    headGroup.add(seat(boss, loftSurf(skullGeo, z, Math.PI / 2 - side * (i < 4 ? 0.30 : 0.22)), 0.12));
  }

  // Sculpted flaring nostrils (curved rim tubes + dark recess).
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    const z = 10.35;
    const p = skullProfile(z);
    const rim = new THREE.Mesh(tubeAlongCurve(
      [[side * (p.rx * 0.45), p.cy + p.ry * 0.85, z - 0.35],
        [side * (p.rx * 0.72), p.cy + p.ry * 0.95, z + 0.05],
        [side * (p.rx * 0.42), p.cy + p.ry * 0.80, z + 0.50]],
      (t) => 0.20 * (1 - 0.35 * t), 8, 7, true, true,
    ), plateMat);
    rim.name = `nostrilRim_${tag}`;
    headGroup.add(rim);
    headGroup.add(mesh(scuteGeometry(0.55, 0.12, 0.7, 5, 3), nostrilMat,
      `nostril_${tag}`, [side * (p.rx * 0.55), p.cy + p.ry * 0.88, z + 0.1],
      [0, 0, side * -0.3]));
  }

  // Sculpted upper gum / lip ridge (curved tube following the snout rim).
  const upperLipPts = [];
  for (let i = 0; i <= 8; i++) {
    const z = 3.2 + i * 1.02;
    const p = skullProfile(z);
    upperLipPts.push([p.rx * 0.92, p.cy - p.ry * 0.55, z]);
  }
  for (const side of [-1, 1]) {
    const lip = new THREE.Mesh(tubeAlongCurve(
      upperLipPts.map((q) => [q[0] * side, q[1], q[2]]),
      (t) => 0.32 * (1 - 0.55 * t), 16, 8, true, true,
    ), gumMat);
    lip.name = `upperLipRidge_${tagSide(side)}`;
    headGroup.add(lip);
  }

  /* -- CANONICAL BALERION DETAIL: longsword-sized CURVED INTERLOCKING
   *    FANGS in dark iron-infused obsidian black (#18181d,
   *    roughness 0.28, metalness 0.45), protruding visibly along the
   *    grimacing jawline even when the mouth is closed. -- */

  /** Moist clearcoat dark-crimson gum collar seating each obsidian fang. */
  function fangGumCollar(base, r, up) {
    const s = up ? 1 : -1;
    return tubeAlongCurve(
      [[base[0], base[1] + s * 0.20, base[2] - 0.05],
        [base[0], base[1], base[2]],
        [base[0], base[1] - s * 0.22, base[2] + 0.04]],
      (t) => r * (1.45 - 0.42 * t), 4, 9, true, true,
    );
  }

  function curvedFang(base, len, radius, curveDir, up) {
    const s = up ? 1 : -1;
    return tubeAlongCurve(
      [base,
        [base[0] + curveDir * 0.12, base[1] + s * len * 0.38, base[2] + len * 0.05],
        [base[0] + curveDir * 0.28, base[1] + s * len * 0.74, base[2] + len * 0.12],
        [base[0] + curveDir * 0.38, base[1] + s * len, base[2] + len * 0.16]],
      (t) => Math.max(0.02, radius * Math.pow(1 - t, 0.85)),
      9, 8, true, true,
    );
  }

  const toothRow = [[], []]; // [upper, lower] needle teeth + gum collars
  const toothGums = [[], []];
  function needleTooth(x, y, z, len, r, up, slot) {
    const base = [x, y, z];
    const s = up ? 1 : -1;
    toothRow[slot].push(tubeAlongCurve(
      [base, [x, y + s * len * 0.55, z + len * 0.08], [x, y + s * len, z + len * 0.22]],
      (t) => Math.max(0.012, r * (1 - t)), 6, 7, true, true,
    ));
    toothGums[slot].push(tubeAlongCurve(
      [[x, y + s * 0.11, z - 0.02], base, [x, y - s * 0.12, z + 0.02]],
      (t) => r * (1.55 - 0.45 * t), 3, 7, true, true,
    ));
  }

  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    // Interleaved needle teeth + premaxillary cluster at the snout tip.
    for (let i = 0; i < 6; i++) {
      const z = 4.0 + i * 0.80;
      if (Math.abs(z - 8.4) < 0.45 || Math.abs(z - 10.1) < 0.4) continue;
      const p = skullProfile(z);
      needleTooth(side * p.rx * 0.86, p.cy - p.ry * 0.62, z, 0.72 + (i % 2) * 0.2, 0.12, false, 0);
    }
    [10.6, 10.98, 11.32].forEach((z, i) => {
      const p = skullProfile(z);
      needleTooth(side * p.rx * 0.74, p.cy - p.ry * 0.62, z, 0.95 - i * 0.17, 0.13 - i * 0.012, false, 0);
    });
    // Great primary fangs (longsword-sized, clearly outside the closed jaw).
    const zF = 8.4;
    const pF = skullProfile(zF);
    const greatBase = [side * pF.rx * 0.95, pF.cy - pF.ry * 0.42, zF];
    headGroup.add(mesh(curvedFang(greatBase, 3.45, 0.52, side * 0.5, false),
      fangMat, `greatFang_${tag}`));
    headGroup.add(mesh(fangGumCollar(greatBase, 0.52, false), gumMat, `fangGum_${tag}_0`));
    // Second oversized canine pair.
    const zF2 = 10.1;
    const pF2 = skullProfile(zF2);
    const foreBase = [side * pF2.rx * 0.96, pF2.cy - pF2.ry * 0.40, zF2];
    headGroup.add(mesh(curvedFang(foreBase, 2.25, 0.36, side * 0.4, false),
      fangMat, `foreFang_${tag}`));
    headGroup.add(mesh(fangGumCollar(foreBase, 0.36, false), gumMat, `fangGum_${tag}_1`));
    // Interlocking upper fang row along the grimacing jawline.
    for (let i = 0; i < 8; i++) {
      const z = 3.6 + i * 0.80;
      if (Math.abs(z - zF) < 0.65 || Math.abs(z - zF2) < 0.55) continue;
      const p = skullProfile(z);
      const len = 1.35 - i * 0.06 + (i % 2) * 0.16;
      const r = 0.25 - i * 0.012;
      const base = [side * p.rx * 0.92, p.cy - p.ry * 0.56, z];
      headGroup.add(mesh(curvedFang(base, len, r, side * 0.2, false),
        fangMat, `upperFang_${tag}_${i}`));
      headGroup.add(mesh(fangGumCollar(base, r, false), gumMat, `upperFangGum_${tag}_${i}`));
    }
  }

  /* -- Crown of Horns (tubeAlongCurve along CatmullRomCurve3 with carved
   *    growth ridges): 2 titanic swept-back jagged primary horns +
   *    2 secondary upper crown horns + 10 swept cheek/jaw armor spikes per
   *    side. -- */

  function ridgedHorn(points, rBase, taper, growthRings) {
    const nicks = Array.from({ length: 7 }, () => ({
      t: 0.10 + rng() * 0.75, a: rng() * TAU - Math.PI, d: 0.12 + rng() * 0.22, w: 0.014 + rng() * 0.018,
    }));
    const geo = tubeAlongCurve(points, (t, ca, sa) => {
      const th = Math.atan2(sa, ca);
      const flute = 1 - 0.22 * Math.pow(0.5 + 0.5 * Math.cos(7 * th), 4); // 7 carved grooves
      const rings = 1 + 0.08 * Math.sin(t * Math.PI * growthRings) * (1 - t * 0.5); // growth ridges
      let nick = 0;
      for (const k of nicks) {
        const da = Math.atan2(Math.sin(th - k.a), Math.cos(th - k.a));
        nick += k.d * Math.exp(-Math.pow((t - k.t) / k.w, 2) - Math.pow(da / 0.55, 2));
      }
      return Math.max(0.02, rBase * (1 - t * taper) * flute * rings * (1 - nick));
    }, 34, 28, true, true);
    // Black groove floors, iron-gray flute crests, charred tips.
    const { stride, rows } = geo.userData.grid;
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const floor = new THREE.Color(0x07070a);
    const crest = new THREE.Color(0x2c2f38);
    const tip = new THREE.Color(0x3a1c18);
    const c = new THREE.Color();
    for (let v = 0; v < count; v++) {
      const i = Math.floor(v / stride);
      const th = ((v % stride) / (stride - 1)) * TAU;
      const t = v < rows * stride ? i / (rows - 1) : 0;
      c.copy(crest).lerp(floor, Math.pow(0.5 + 0.5 * Math.cos(7 * th), 2));
      c.lerp(tip, Math.max(0, t - 0.7) * 2.2).toArray(colors, v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    // 2 titanic swept-back jagged obsidian primary horns.
    headGroup.add(mesh(ridgedHorn([
      [side * 2.25, 2.85, 3.0],
      [side * 3.65, 4.65, 0.4],
      [side * 4.55, 6.05, -2.8],
      [side * 4.85, 6.85, -5.4],
      [side * 4.55, 7.10, -7.4],
    ], 0.92, 0.90, 11), hornMat, `primaryHorn_${tag}`));
    // Jagged barbs along the primary horn.
    for (let b = 0; b < 3; b++) {
      const bx = side * (3.3 + b * 0.55);
      const by = 4.3 + b * 0.85;
      const bz = 0.2 - b * 2.2;
      const barb = new THREE.Mesh(tubeAlongCurve(
        [[bx, by, bz], [bx + side * 0.75, by + 0.95, bz - 0.55], [bx + side * 0.95, by + 1.45, bz - 1.1]],
        (t) => 0.28 * (1 - t) + 0.03, 7, 6, true, true,
      ), obsidianMat);
      barb.name = `primaryHornBarb_${tag}_${b}`;
      headGroup.add(barb);
    }
    // 2 secondary upper crown horns per side.
    headGroup.add(mesh(ridgedHorn([
      [side * 1.35, 3.25, 2.0],
      [side * 1.95, 4.85, -0.6],
      [side * 2.35, 5.85, -3.4],
    ], 0.62, 0.86, 8), hornMat, `secondaryCrownHorn_${tag}`));
    headGroup.add(mesh(ridgedHorn([
      [side * 3.05, 2.15, 1.4],
      [side * 4.35, 3.20, -1.2],
      [side * 5.05, 3.95, -4.0],
    ], 0.58, 0.88, 8), hornMat, `templeCrownHorn_${tag}`));

    // 10 swept cheek / jaw armor spikes per side.
    for (let j = 0; j < 10; j++) {
      const z = 1.4 - j * 0.52;
      const y = 1.6 - j * 0.32;
      const x = side * (2.6 + (j < 5 ? 0.25 : -0.15));
      const len = 1.35 + (j % 3) * 0.35;
      const sp = new THREE.Mesh(tubeAlongCurve(
        [[x, y, z],
          [x + side * len * 0.55, y + 0.15, z - len * 0.45],
          [x + side * len * 0.95, y + 0.45, z - len * 0.95]],
        (t) => 0.30 * (1 - t) + 0.02, 8, 7, true, true,
      ), obsidianMat);
      sp.name = `cheekJawSpike_${tag}_${j}`;
      headGroup.add(sp);
    }
    // Second tier: shorter spikes below, filling the jaw-hinge silhouette.
    for (let j = 0; j < 10; j++) {
      const x = side * (2.75 - j * 0.04);
      const y = 0.55 - j * 0.24;
      const z = 2.5 - j * 0.46;
      const len = 0.85 + ((j + 1) % 3) * 0.28;
      headGroup.add(mesh(tubeAlongCurve(
        [[x - side * 0.3, y, z],
          [x + side * len * 0.55, y - 0.05, z - len * 0.45],
          [x + side * len * 0.85, y + 0.12, z - len * 1.0]],
        (t) => 0.23 * (1 - t) + 0.015, 7, 7, true, true,
      ), obsidianMat, `cheekJawSpike_${tag}_${10 + j}`));
    }
  }

  /* -- Sunken molten amber-red eyes with CanvasTexture vertical slit pupils
   *    rotated forward-outward (eye.rotation.y = s * 0.48), layered armored
   *    eyelids. NO BoxGeometry brows/pupils. -- */

  // SphereGeometry puts the painted pupil on +X; the left eye needs it on -X.
  const eyeGeoR = G(new THREE.SphereGeometry(0.42, 18, 12));
  const eyeGeoL = G(new THREE.SphereGeometry(0.42, 18, 12).rotateY(Math.PI));
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    const eyeGeo = side > 0 ? eyeGeoR : eyeGeoL;
    // Dark craggy orbital rim ringing the eye.
    const gazeC = Math.cos(0.48), gazeS = Math.sin(0.48);
    const rimPts = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * TAU;
      rimPts.push([
        side * (2.10 - 0.52 * Math.cos(a) * gazeS),
        1.92 + 0.50 * Math.sin(a),
        4.82 + 0.56 * Math.cos(a) * gazeC,
      ]);
    }
    headGroup.add(mesh(tubeAlongCurve(rimPts, (t) => 0.17 + 0.05 * Math.sin(t * 40), 24, 8, false, false),
      nostrilMat, `eyeSocket_${tag}`));
    // Scaly armored eyelids tapering into the eye corners.
    const lidUp = new THREE.Mesh(tubeAlongCurve(
      [[side * 2.05, 2.08, 4.05], [side * 2.62, 2.40, 4.50], [side * 2.72, 2.40, 5.05], [side * 2.15, 1.98, 5.58]],
      (t) => 0.04 + 0.21 * Math.sin(Math.PI * t), 16, 9, true, true,
    ), scaleMatSecondary);
    lidUp.name = `eyelidUp_${tag}`;
    headGroup.add(lidUp);
    const lidLo = new THREE.Mesh(tubeAlongCurve(
      [[side * 2.05, 1.80, 4.08], [side * 2.60, 1.47, 4.52], [side * 2.68, 1.47, 5.05], [side * 2.18, 1.78, 5.55]],
      (t) => 0.03 + 0.16 * Math.sin(Math.PI * t), 16, 9, true, true,
    ), scaleMatSecondary);
    lidLo.name = `eyelidLo_${tag}`;
    headGroup.add(lidLo);
    // Heavy overhanging brow hood: thick craggy ridge sweeping back over the eye.
    headGroup.add(mesh(tubeAlongCurve(
      [[side * 1.95, 2.35, 6.1], [side * 2.75, 2.72, 5.1], [side * 3.10, 2.95, 3.9], [side * 3.25, 3.35, 2.4]],
      (t, ca, sa) => (0.20 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.08)))
        * (1 + 0.07 * Math.sin(t * 24) + 0.10 * Math.cos(3 * Math.atan2(sa, ca))),
      22, 14, true, true,
    ), scaleMatPrimary, `browShelf_${tag}`));

    // Small, deeply sunken eye — fierce realistic glow, NOT a protruding orb.
    const eye = mesh(eyeGeo, eyeMat, `eye_${tag}`,
      [side * 2.18, 1.92, 4.82], [0, -side * 0.48, 0], null, true);
    headGroup.add(eye);
    // Wet glossy corneal glass dome (clearcoat 1.0) over the slit eye.
    const cornea = mesh(eyeGeo, corneaMat, `cornea_${tag}`,
      [side * 2.22, 1.92, 4.82], [0, -side * 0.48, 0], 1.08, true);
    headGroup.add(cornea);
    // Sculpted inner tear-duct caruncle.
    headGroup.add(mesh(eyeGeo, gumMat, `caruncle_${tag}`,
      [side * 2.34, 1.74, 5.27], [0, -side * 0.48, 0], [0.55, 0.28, 0.34], true));
  }

  /* -- Articulated lower jaw: jawPivot.rotation.x opens up to 50 degrees -- */

  jawPivot.position.set(0, -1.25, 2.6);
  headGroup.add(jawPivot);

  const JAW_RINGS = [
    { z: 0.0, rx: 2.30, ry: 1.35, cy: -0.25, bulge: 0.08 },
    { z: 2.2, rx: 2.10, ry: 1.15, cy: -0.30, bulge: 0.06, fold: -0.03 },
    { z: 4.4, rx: 1.75, ry: 0.92, cy: -0.30 },
    { z: 6.6, rx: 1.30, ry: 0.68, cy: -0.26, fold: -0.03 },
    { z: 8.4, rx: 0.82, ry: 0.45, cy: -0.18 },
    { z: 9.8, rx: 0.42, ry: 0.26, cy: -0.08 },
  ];
  function jawProfile(z) {
    const st = JAW_RINGS;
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
  }
  jawPivot.add(mesh(sculptedLoft(JAW_RINGS, 24, 3), cranialMat, 'jaw'));

  // Flat ridged palate lining seated just on top of the mandible.
  const palateRings = [];
  for (let i = 0; i <= 12; i++) {
    const z = 0.8 + i * 0.66;
    const p = jawProfile(z);
    palateRings.push({ z, rx: p.rx * 0.74, ry: 0.15, cy: p.cy + p.ry * 0.93, fold: i % 2 ? -0.07 : 0.03 });
  }
  jawPivot.add(mesh(sculptedLoft(palateRings, 18, 2), mouthMat, 'palateLining'));
  for (const side of [-1, 1]) {
    const gum = [];
    for (let i = 0; i <= 6; i++) {
      const z = 0.8 + i * 1.35;
      const p = jawProfile(z);
      gum.push([side * p.rx * 0.86, p.cy + p.ry * 0.55, z]);
    }
    jawPivot.add(mesh(tubeAlongCurve(gum, (t) => 0.26 * (1 - 0.5 * t), 12, 7, true, true),
      gumMat, `lowerGumRidge_${tagSide(side)}`));
  }

  // Lower interlocking curved obsidian fangs.
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    for (let i = 0; i < 8; i++) {
      const z = 1.4 + i * 1.02;
      const p = jawProfile(z);
      const len = 0.95 - i * 0.05 + (i % 2) * 0.14;
      const r = 0.21 - i * 0.011;
      const base = [side * p.rx * 0.88, p.cy + p.ry * 0.60, z];
      jawPivot.add(mesh(curvedFang(base, len, r, side * 0.18, true),
        fangMat, `lowerFang_${tag}_${i}`));
      jawPivot.add(mesh(fangGumCollar(base, r, true), gumMat, `lowerFangGum_${tag}_${i}`));
    }
    for (let i = 0; i < 7; i++) {
      const z = 1.9 + i * 1.02;
      const p = jawProfile(z);
      needleTooth(side * p.rx * 0.84, p.cy + p.ry * 0.66, z, 0.52 + (i % 2) * 0.14, 0.10, true, 1);
    }
    [9.4, 9.72].forEach((z) => {
      const p = jawProfile(z);
      needleTooth(side * p.rx * 0.72, p.cy + p.ry * 0.66, z, 0.6, 0.095, true, 1);
    });
    // Third cheek-armor tier riding the lower mandible.
    for (let k = 0; k < 10; k++) {
      const z = 3.6 - k * 0.38;
      const p = jawProfile(Math.max(0, z));
      const x = side * p.rx * 0.90;
      const y = p.cy - p.ry * 0.40;
      const len = 0.65 + (k % 3) * 0.25 + k * 0.03;
      jawPivot.add(mesh(tubeAlongCurve(
        [[x, y, z],
          [x + side * len * 0.55, y - len * 0.25, z - len * 0.45],
          [x + side * len * 0.75, y - len * 0.30, z - len * 1.0]],
        (t) => 0.20 * (1 - t) + 0.015, 7, 7, true, true,
      ), obsidianMat, `cheekJawSpike_${tag}_${20 + k}`));
    }
  }
  headGroup.add(mesh(mergeGeos(toothRow[0]), fangMat, 'needleFangs_upper'));
  headGroup.add(mesh(mergeGeos(toothGums[0]), gumMat, 'needleGums_upper'));
  jawPivot.add(mesh(mergeGeos(toothRow[1]), fangMat, 'needleFangs_lower'));
  jawPivot.add(mesh(mergeGeos(toothGums[1]), gumMat, 'needleGums_lower'));

  // Muscular forked tongue (base + 2 forks) riding above the palate lining.
  jawPivot.add(mesh(sculptedLoft([
    { z: 1.0, rx: 0.70, ry: 0.34, cy: 1.00 },
    { z: 2.6, rx: 0.92, ry: 0.36, cy: 0.98, pinch: 0.22 },
    { z: 4.4, rx: 0.64, ry: 0.27, cy: 0.82, pinch: 0.24 },
    { z: 5.6, rx: 0.36, ry: 0.18, cy: 0.66, pinch: 0.20 },
  ], 18, 3, 3), tongueMat, 'tongue'));
  for (const side of [-1, 1]) {
    jawPivot.add(mesh(tubeAlongCurve(
      [[side * 0.18, 0.66, 5.4], [side * 0.46, 0.62, 6.4], [side * 0.72, 0.86, 7.2]],
      (t) => 0.20 * (1 - t) + 0.02, 10, 8, true, true,
    ), tongueMat, `tongueFork_${tagSide(side)}`));
  }

  /* -- Dark organic buccal / cheek jaw-hinge muscle membranes connecting
   *    upper and lower jaw corners (ZERO hollow gap at 50° open). Two layers
   *    per side: outer scaly cheek + inner dark buccal lining, deformed
   *    per frame by jawPivot.rotation.x. -- */

  const jawMembranes = [];
  const JM_U = 13, JM_V = 11; // live-deforming 13x11 striated buccal webs
  for (const side of [-1, 1]) {
    const tag = tagSide(side);
    for (let layer = 0; layer < 2; layer++) {
      const positions = new Float32Array(JM_U * JM_V * 3);
      const uvs = new Float32Array(JM_U * JM_V * 2);
      const indices = [];
      for (let r = 0; r < JM_V; r++) {
        for (let c = 0; c < JM_U; c++) {
          const idx = (r * JM_U + c) * 2;
          uvs[idx] = c / (JM_U - 1);
          uvs[idx + 1] = r / (JM_V - 1);
          if (r < JM_V - 1 && c < JM_U - 1) {
            const a = r * JM_U + c;
            const b = a + JM_U;
            if (side > 0) indices.push(a, b, a + 1, a + 1, b, b + 1);
            else indices.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
      }
      const geo = G(new THREE.BufferGeometry());
      if (layer === 1) {
        const colors = new Float32Array(JM_U * JM_V * 3);
        const dark = new THREE.Color(0x1a0405);
        const red = new THREE.Color(0x5c1210);
        const c0 = new THREE.Color();
        for (let r = 0; r < JM_V; r++) {
          for (let c = 0; c < JM_U; c++) {
            const band = Math.pow(0.5 + 0.5 * Math.sin((c / (JM_U - 1)) * Math.PI * 11 + Math.sin(r * 0.9)), 2);
            c0.copy(dark).lerp(red, band).toArray(colors, (r * JM_U + c) * 3);
          }
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      }
      const attr = new THREE.BufferAttribute(positions, 3);
      attr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', attr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, layer === 0 ? scaleMatSecondary : buccalMat);
      m.name = `jawHingeMembrane_${tag}_${layer}`;
      m.frustumCulled = false;
      headGroup.add(m);
      jawMembranes.push({ side, layer, attr, geo, positions });
    }
  }

  const _jmUpper = new THREE.Vector3();
  const _jmLower = new THREE.Vector3();
  function updateJawMembranes(angle) {
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const py = jawPivot.position.y, pz = jawPivot.position.z;
    for (const jm of jawMembranes) {
      const s = jm.side;
      const off = jm.layer === 0 ? 0.18 : -0.18;
      const arr = jm.positions;
      for (let r = 0; r < JM_V; r++) {
        const v = r / (JM_V - 1);
        for (let c = 0; c < JM_U; c++) {
          const u = c / (JM_U - 1);
          // Upper jaw cheek line (headGroup-local), front -> rear.
          _jmUpper.set(
            s * (2.05 + u * 0.90),
            -0.45 + u * 0.60,
            5.90 - u * 4.00,
          );
          // Lower mandible corner line (jawPivot-local), rotated by jaw angle.
          const lx = s * (1.75 + u * 0.40);
          const ly = 0.05 - u * 0.15;
          const lz = 3.40 - u * 4.00;
          _jmLower.set(
            lx,
            ly * ca - lz * sa + py,
            ly * sa + lz * ca + pz,
          );
          const x = _jmUpper.x + (_jmLower.x - _jmUpper.x) * v;
          const y = _jmUpper.y + (_jmLower.y - _jmUpper.y) * v;
          const z = _jmUpper.z + (_jmLower.z - _jmUpper.z) * v;
          const striation = (jm.layer === 0 ? 0.07 : 0.14) * Math.sin(u * Math.PI * 11 + v * 1.6) * Math.sin(Math.PI * v);
          const bulge = (off + (jm.layer === 0 ? 0.42 : -0.10) * Math.sin(Math.PI * v)) * Math.sin(Math.PI * u) + striation;
          const idx = (r * JM_U + c) * 3;
          arr[idx] = x + s * bulge;
          arr[idx + 1] = y;
          arr[idx + 2] = z;
        }
      }
      jm.attr.needsUpdate = true;
      jm.geo.computeVertexNormals();
    }
  }

  /* -- Deep sculpted dark pharyngeal throat tunnel (BackSide glowing
   *    furnace interior) — zero outer-neck bleed. -- */

  headGroup.add(mesh(sculptedLoft([
    { z: 2.55, rx: 1.95, ry: 1.10, cy: -1.55 },
    { z: 1.40, rx: 2.55, ry: 1.90, cy: -0.95, fold: 0.02 },
    { z: 0.40, rx: 2.90, ry: 2.55, cy: -0.45 },
    { z: -0.50, rx: 3.22, ry: 3.18, cy: -0.05 },
  ], 26, 3, 2), scaleMatPrimary, 'gularPouch'));

  const pharynxGeo = tubeAlongCurve(
    [[0, -1.75, 2.66], [0, -1.86, 3.2], [0, -2.0, 3.8], [0, -2.12, 4.5]],
    (t) => 0.95 * (1 - 0.16 * t) + 0.09 * Math.sin(t * Math.PI * 5),
    14, 18, true, false,
  );
  // uv.v = 0..1 along the gullet so the furnace gradient maps back -> front.
  const pharynxUv = pharynxGeo.attributes.uv;
  for (let i = 0; i < pharynxUv.count; i++) pharynxUv.setY(i, pharynxUv.getY(i) / 4);
  headGroup.add(mesh(pharynxGeo, pharynxMat, 'pharyngealTunnel', null, null, null, true));

  /* -- 6 subtle translucent heat-saliva strands stretching between the
   *    upper and lower fangs when jawPivot.rotation.x > 0.25. -- */

  const salivaStrands = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const zAnchor = 4.4 + Math.floor(i / 2) * 2.4;
    const geo = G(new THREE.BufferGeometry());
    const pos = new Float32Array(5 * 4 * 3);
    const idx = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const a = r * 4 + c;
        const a1 = r * 4 + ((c + 1) % 4);
        idx.push(a, a1, a + 4, a1, a1 + 4, a + 4);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, salivaMat);
    m.name = `salivaStrand_${i}`;
    m.visible = false;
    m.frustumCulled = false;
    m.userData.noShadow = true;
    headGroup.add(m);
    salivaStrands.push({ mesh: m, geo, pos, side, zAnchor, r: 0.012 + (i % 3) * 0.003 });
  }

  function updateSaliva(angle, t) {
    const active = angle > 0.25;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const py = jawPivot.position.y, pz = jawPivot.position.z;
    for (let i = 0; i < salivaStrands.length; i++) {
      const st = salivaStrands[i];
      st.mesh.visible = active;
      if (!active) continue;
      const s = st.side;
      const z = st.zAnchor;
      const up = skullProfile(z);
      const upper = new THREE.Vector3(s * up.rx * 0.86, up.cy - up.ry * 0.52, z);
      const lz = Math.min(9.2, z - pz);
      const lp = jawProfile(lz);
      const lower = new THREE.Vector3(
        s * lp.rx * 0.84,
        lp.cy + lp.ry * 0.58 * ca - lz * sa + py,
        lp.cy + lp.ry * 0.58 * sa + lz * ca + pz,
      );
      const arr = st.pos;
      for (let r = 0; r < 5; r++) {
        const v = r / 4;
        const cx = upper.x + (lower.x - upper.x) * v + Math.sin(v * Math.PI) * Math.sin(t * 3 + i) * 0.09;
        const cy = upper.y + (lower.y - upper.y) * v;
        const cz = upper.z + (lower.z - upper.z) * v + Math.sin(v * Math.PI) * 0.14;
        const rr = st.r * (0.5 + 0.5 * Math.sin(v * Math.PI));
        for (let c = 0; c < 4; c++) {
          const a = (c / 4) * TAU;
          const idx = (r * 4 + c) * 3;
          arr[idx] = cx + Math.cos(a) * rr;
          arr[idx + 1] = cy;
          arr[idx + 2] = cz + Math.sin(a) * rr;
        }
      }
      st.geo.attributes.position.needsUpdate = true;
      st.geo.computeVertexNormals();
    }
  }

  /* -- Throat fire glow: PointLight inside the gape, below the palate. -- */

  const throatLight = new THREE.PointLight(C.flame, 0, 9, 1.6);
  throatLight.name = 'throatLight';
  throatLight.position.set(0, -2.15, 4.7);
  throatLight.userData.noShadow = true;
  headGroup.add(throatLight);

  // Skull dorsal crest continuation (10 blades + smoky webbing onto the cranium).
  {
    const cb = [];
    const ch = [];
    const cw = [];
    for (let i = 0; i < 10; i++) {
      const z = 0.8 + i * 0.90;
      const p = skullProfile(z);
      cb.push([0, p.cy + p.ry * 0.95, z]);
      ch.push(Math.max(0.35, 1.45 - i * 0.14));
      cw.push(Math.max(0.10, 0.32 - i * 0.025));
    }
    addCrestRun(headGroup, 'skullCrest', cb, ch, cw, 0.8);
  }

  /* ------------------------------------------------------------------ *
   * V3 AREA 3 — TITANIC 205.0m MULTI-PANEL SCALLOPED BAT WINGS
   * 5 HIGH-RES (20x14) per-frame FK-deformed BufferGeometry membrane panels
   * per wing: flank->f3, f3->f2, f2->f1, f1->f0, plus leading-edge
   * propatagium strictly between shoulder->elbow->wrist chord.
   * FK includes each fingerGroup's local matrix (_mF) before
   * _mW * _mE * _mP. flankAnchors strictly FRONT -> REAR to match finger3
   * (wrist -> rear tip) so the inner panel NEVER twists under the belly.
   * ------------------------------------------------------------------ */

  const WING_S = [0.8, 0.9, 0.6];          // shoulder root (wing-local)
  const WING_E = [21.5, 2.0, -4.0];        // elbow (wing-local)
  const WING_Wrel = [30.0, 1.0, -3.0];     // wrist relative to elbow
  const WING_W = [WING_E[0] + WING_Wrel[0], WING_E[1] + WING_Wrel[1], WING_E[2] + WING_Wrel[2]];

  // Finger rays relative to wrist (k=0 leading edge -> k=3 rear tip).
  // Wide bat fan: f0 reaches the wingtip, f1..f3 sweep ever further back so
  // the sails stay deep and scalloped (f0 tip X fixes the 205.0 m wingspan).
  const FINGER_MIDS = [
    [22.0, -0.9, -0.8], [20.0, -1.2, -7.0], [15.5, -1.4, -12.5], [9.5, -1.6, -15.0],
  ];
  const FINGER_TIPS = [
    [41.39, -3.4, -4.5], [36.0, -3.6, -18.0], [27.5, -3.9, -30.5], [16.5, -4.2, -37.0],
  ];
  // Extra per-finger closing so the fan furls when the wing folds.
  const FINGER_FURL = [-0.09, 0.0, 0.39, 0.68];

  const MEM_ROWS = SPEC.MEMBRANE_GRID[0] + 1; // 24 quads along the finger span
  const MEM_COLS = SPEC.MEMBRANE_GRID[1] + 1; // 16 quads across the chord

  function samplePoly4(src, t, out) {
    const s = Math.max(0, Math.min(0.99999, t)) * 3;
    const i = Math.floor(s);
    const f = s - i;
    out.copy(src[i]).lerp(src[i + 1], f);
  }

  const wings = [];
  const TENDON_ROWS = 25;
  const TENDON_COLS = 7;
  const _tc = new THREE.Vector3();
  const _tt = new THREE.Vector3();
  const _tn = new THREE.Vector3();
  const _tb = new THREE.Vector3();
  const _tUp = new THREE.Vector3(0, 1, 0);

  function buildPrimaryWing(side) {
    const tag = tagSide(side);
    const pivot = side > 0 ? rightWingPivot : leftWingPivot;
    const E = [WING_E[0] * side, WING_E[1], WING_E[2]];
    const Wrel = [WING_Wrel[0] * side, WING_Wrel[1], WING_Wrel[2]];

    // Sculpted muscular shoulder mass blending into the torso flank.
    const shoulderMass = limbBetween(
      [0, 0.5, 0.5], [E[0] * 0.30, E[1] * 0.30, E[2] * 0.30],
      3.9, 2.7, 0.25, 0.9, scaleMatPrimary, 12, 14,
    );
    shoulderMass.name = `wingShoulder_${tag}`;
    pivot.add(shoulderMass);

    // Sculpted muscular humerus with deltoid bulge.
    const humerus = limbBetween([0, 0, 0], E, 2.05, 1.45, 0.24, 0.75, scaleMatPrimary, 14, 12);
    humerus.name = `humerus_${tag}`;
    pivot.add(humerus);

    // Thick scarred leading-edge cartilage blade along the humerus.
    const leadArm = new THREE.Mesh(tubeAlongCurve(
      [[(WING_S[0] + 0.4) * side, WING_S[1] + 0.9, WING_S[2] + 0.5],
        [E[0] * 0.5, E[1] + 1.1, E[2] * 0.5 + 0.8],
        [E[0], E[1] + 0.9, E[2] + 0.6]],
      (t) => 0.75 * (1 - 0.3 * t) * (1 + 0.08 * Math.sin(t * 22)), 14, 8, true, true,
    ), obsidianMat);
    leadArm.name = `leadingEdgeArm_${tag}`;
    pivot.add(leadArm);

    // Raised battle-scar tissue along the leading edge (Valyria / Aerea).
    for (let s = 0; s < 4; s++) {
      const t = 0.22 + s * 0.19;
      pivot.add(mesh(scuteGeometry(1.2, 0.45, 3.0, 6, 3), scarMat,
        `leadingScar_${tag}_${s}`,
        [E[0] * t, E[1] * t + 1.3, E[2] * t + 0.7],
        [0.2, side * 0.2, side * -0.9], [1, 1, 1]));
    }

    const elbow = new THREE.Group();
    elbow.name = `elbowPivot_${tag}`;
    elbow.position.set(E[0], E[1], E[2]);
    pivot.add(elbow);

    // Sculpted forearm with flexor bulge.
    const forearm = limbBetween([0, 0, 0], Wrel, 1.45, 0.98, 0.30, 0.5, scaleMatPrimary, 14, 12);
    forearm.name = `forearm_${tag}`;
    elbow.add(forearm);
    const forearmBlade = mesh(tubeAlongCurve(
      [[0.2 * side, 0.8, 0.4], [Wrel[0] * 0.5, Wrel[1] + 1.0, Wrel[2] * 0.5 + 0.4],
        [Wrel[0], Wrel[1] + 0.8, Wrel[2] + 0.5]],
      (t) => 0.55 * (1 - 0.35 * t), 12, 9, true, true,
    ), obsidianMat, `leadingEdgeForearm_${tag}`);
    elbow.add(forearmBlade);

    // Armored elbow spurs (curved obsidian blades).
    for (let s = 0; s < 2; s++) {
      const spur = new THREE.Mesh(tubeAlongCurve(
        [[0.3 * side, -0.3, -0.3 - s * 0.5],
          [1.4 * side, -1.6 - s * 0.3, -1.4 - s * 0.5],
          [2.1 * side, -2.8 - s * 0.5, -2.6 - s * 0.6]],
        (t) => 0.42 * (1 - t) + 0.03, 9, 7, true, true,
      ), obsidianMat);
      spur.name = `elbowSpur_${tag}_${s}`;
      elbow.add(spur);
    }

    const wrist = new THREE.Group();
    wrist.name = `wristPivot_${tag}`;
    wrist.position.set(Wrel[0], Wrel[1], Wrel[2]);
    elbow.add(wrist);

    // Massive triple curved obsidian wing-claws at the wrist.
    for (let c = 0; c < 3; c++) {
      const o = c * 0.68 - 0.15;
      const claw = new THREE.Mesh(tubeAlongCurve(
        [[(0.5 + o) * side, -0.3, 0.5],
          [(1.6 + o) * side, -1.5, 1.8],
          [(2.4 + o) * side, -3.0, 3.2],
          [(2.6 + o) * side, -3.7, 3.7]],
        (t) => 0.56 * (1 - t) + 0.04, 12, 9, true, true,
      ), obsidianMat);
      claw.name = `wingClaw${c}_${tag}`;
      wrist.add(claw);
      // Keratin claw-sheath collar at the wing-claw base.
      const sheath = new THREE.Mesh(tubeAlongCurve(
        [[(0.5 + o) * side, -0.3, 0.5],
          [(0.9 + o) * side, -0.7, 1.05],
          [(1.2 + o) * side, -1.05, 1.5]],
        (t) => 0.66 * (1 - 0.22 * t) + 0.05, 5, 9, true, true,
      ), plateMat);
      sheath.name = `wingClawSheath_${tag}_${c}`;
      wrist.add(sheath);
    }

    // 4 curved tapered wing-finger bones on individual finger pivots (flutter).
    const fingerGroups = [];
    const fingerJoints = [];
    const knuckleGeo = G(new THREE.SphereGeometry(1, 10, 8));
    for (let k = 0; k < 4; k++) {
      const fg = new THREE.Group();
      fg.name = `fingerGroup${k}_${tag}`;
      wrist.add(fg);
      fingerGroups.push(fg);

      const m = FINGER_MIDS[k];
      const t = FINGER_TIPS[k];
      const joints = [
        [0, 0, 0],
        [m[0] * 0.5 * side, m[1] * 0.5, m[2] * 0.5],
        [m[0] * side, m[1], m[2]],
        [t[0] * side, t[1], t[2]],
      ];
      fingerJoints.push(joints.map((q) => new THREE.Vector3(q[0], q[1], q[2])));

      // Two phalanx segments with carved knuckle bosses at every joint.
      for (let j = 0; j < 3; j++) {
        const a = joints[j];
        const b = joints[j + 1];
        const mid = [a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5 - 0.15, a[2] + (b[2] - a[2]) * 0.5];
        const r0 = (0.85 - k * 0.05) * (1 - j * 0.28);
        const bone = new THREE.Mesh(tubeAlongCurve(
          [a, mid, b], (u) => Math.max(0.04, r0 * (1 - 0.55 * u)), 10, 9, true, true,
        ), obsidianMat);
        bone.name = `finger${k}phalanx${j}_${tag}`;
        fg.add(bone);
        if (j > 0) {
          const boss = mesh(knuckleGeo, plateMat, `knuckleBoss_${tag}_${k}_${j}`,
            [a[0], a[1], a[2]], null, [r0 * 1.35, r0 * 1.0, r0 * 1.25]);
          fg.add(boss);
        }
      }
    }

    /* -- FK membrane sources (true FK including fingerGroup matrix _mF) -- */

    const _mP = new THREE.Matrix4();
    const _mE = new THREE.Matrix4();
    const _mW = new THREE.Matrix4();
    const _mF = new THREE.Matrix4();
    const _pt = new THREE.Vector3();
    const _one = new THREE.Vector3(1, 1, 1);

    // Body-flank attachment row (torsoGroup-local), STRICTLY FRONT -> REAR
    // to match finger3 (wrist -> rear tip) so the inner panel NEVER twists.
    const flankAnchors = [
      new THREE.Vector3(side * 10.0, 28.5, 17.5),
      new THREE.Vector3(side * 12.0, 25.5, 5.5),
      new THREE.Vector3(side * 10.5, 22.5, -5.0),
      new THREE.Vector3(side * 7.2, 20.8, -15.5),
    ];

    function fingerSource(idx) {
      return (out4) => {
        const fg = fingerGroups[idx];
        _mF.compose(fg.position, fg.quaternion, _one);
        const joints = fingerJoints[idx];
        for (let k = 0; k < 4; k++) {
          _pt.copy(joints[k]).applyMatrix4(_mF).applyMatrix4(_mW).applyMatrix4(_mE).applyMatrix4(_mP);
          out4[k].copy(_pt);
        }
      };
    }

    const EVec = new THREE.Vector3(E[0], E[1], E[2]);
    const WrelVec = new THREE.Vector3(Wrel[0], Wrel[1], Wrel[2]);

    function propatagiumArm(out4) {
      const p0 = pivot.position; // shoulder origin in torsoGroup-local
      const p1 = _pt.copy(EVec).applyMatrix4(_mE).applyMatrix4(_mP).clone();
      const p2 = _pt.copy(WrelVec).applyMatrix4(_mW).applyMatrix4(_mE).applyMatrix4(_mP).clone();
      out4[0].copy(p0);
      out4[1].copy(p0).lerp(p1, 0.65);
      out4[2].copy(p1).lerp(p2, 0.45);
      out4[3].copy(p2);
    }

    function propatagiumChord(out4) {
      const p0 = pivot.position;
      const p3 = _pt.copy(WrelVec).applyMatrix4(_mW).applyMatrix4(_mE).applyMatrix4(_mP).clone();
      for (let k = 0; k < 4; k++) {
        out4[k].copy(p0).lerp(p3, k / 3);
        out4[k].z += Math.sin((k / 3) * Math.PI) * 1.4; // leading-edge forward bow
      }
    }

    function flankSource(out4) {
      for (let k = 0; k < 4; k++) out4[k].copy(flankAnchors[k]);
    }

    // 5 panels: flank->f3, f3->f2, f2->f1, f1->f0, propatagium.
    const panelDefs = [
      { a: fingerSource(3), b: flankSource,      scallop: 6.2, camber: 1.3, wrinkle: 0.18, isProp: false, notch: 0.85 },
      { a: fingerSource(3), b: fingerSource(2),  scallop: 5.3, camber: 1.1, wrinkle: 0.16, isProp: false, notch: 0.75 },
      { a: fingerSource(2), b: fingerSource(1),  scallop: 5.3, camber: 1.1, wrinkle: 0.16, isProp: false, notch: 0.75 },
      { a: fingerSource(1), b: fingerSource(0),  scallop: 4.4, camber: 1.0, wrinkle: 0.14, isProp: false, notch: 0.65 },
      { a: propatagiumArm,  b: propatagiumChord, scallop: 0.0, camber: 0.5, wrinkle: 0.05, isProp: true,  notch: 0.0  },
    ];

    const panels = [];
    for (let pi = 0; pi < panelDefs.length; pi++) {
      const def = panelDefs[pi];
      const positions = new Float32Array(MEM_ROWS * MEM_COLS * 3);
      const uvs = new Float32Array(MEM_ROWS * MEM_COLS * 2);
      const indices = [];
      for (let r = 0; r < MEM_ROWS - 1; r++) {
        for (let c = 0; c < MEM_COLS - 1; c++) {
          const a = r * MEM_COLS + c;
          const b = a + MEM_COLS;
          if (side > 0) indices.push(a, b, a + 1, b, b + 1, a + 1);
          else indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      for (let r = 0; r < MEM_ROWS; r++) {
        for (let c = 0; c < MEM_COLS; c++) {
          const idx = (r * MEM_COLS + c) * 2;
          uvs[idx] = pi % 2 ? 1 - c / (MEM_COLS - 1) : c / (MEM_COLS - 1);
          uvs[idx + 1] = r / (MEM_ROWS - 1);
        }
      }
      const geo = G(new THREE.BufferGeometry());
      const posAttr = new THREE.BufferAttribute(positions, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, membraneMat);
      m.name = `wingPanel_${tag}_${pi}`;
      m.userData.castOnly = true; // solid bat-wing ground shadow
      m.frustumCulled = false;
      torsoGroup.add(m);
      panels.push({
        def, geo, positions,
        srcA: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
        srcB: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
        // Ancient Valyrian battle-notches along the trailing edge.
        notches: Array.from({ length: MEM_ROWS }, (_, r) => {
          const v = r / (MEM_ROWS - 1);
          return (rng() - 0.5) * def.notch * Math.pow(v, 2.2) * (rng() > 0.78 ? 3.2 : 1);
        }),
      });
    }

    const tendons = [[1.0, 0.42], [0.55, 0.22]].map(([u, radius], ti) => {
      const positions = new Float32Array(TENDON_ROWS * TENDON_COLS * 3);
      const indices = [];
      for (let r = 0; r < TENDON_ROWS - 1; r++) {
        for (let c = 0; c < TENDON_COLS - 1; c++) {
          const a = r * TENDON_COLS + c;
          const b = a + TENDON_COLS;
          indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      const geo = G(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(positions.length), 3)
        .setUsage(THREE.DynamicDrawUsage));
      geo.setIndex(indices);
      const m = new THREE.Mesh(geo, scarMat);
      m.name = `propatagialTendon_${tag}_${ti}`;
      m.frustumCulled = false;
      m.userData.noShadow = true;
      torsoGroup.add(m);
      return { geo, u, radius };
    });

    wings.push({
      side, pivot, elbow, wrist, fingerGroups, panels, tendons,
      armGeo: leadArm.geometry, forearmGeo: forearmBlade.geometry,
      _mP, _mE, _mW, _mF,
      _pa: new THREE.Vector3(), _pb: new THREE.Vector3(),
      _base: new THREE.Vector3(), _wristT: new THREE.Vector3(), _scDir: new THREE.Vector3(),
    });
  }

  buildPrimaryWing(-1);
  buildPrimaryWing(1);

  /* ------------------------------------------------------------------ *
   * V5 UPGRADE 2 — CONFORMED 3D OSTEODERMS + DERMAL THORNS
   * Every instance is sampled from the displaced surface it sits on
   * (position + normal + rear-facing tangent) and parented to that bone,
   * so nothing floats or slides while the dragon animates.
   * ------------------------------------------------------------------ */

  function coloredGeo(pos, col, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return G(g);
  }
  const pushColor = (arr, hex) => {
    const c = new THREE.Color(hex);
    arr.push(c.r, c.g, c.b);
  };

  /** Jagged, beveled, keeled scale: keel runs along local Z (head -> tail). */
  function makeOsteodermGeo() {
    const segs = 8;
    const pos = [], col = [], idx = [];
    const rings = [
      { y: 0.00, s: 1.00, k: 0.00, c: 0x0b0b0f },
      { y: 0.24, s: 0.78, k: 0.05, c: C.obsidian },
      { y: 0.46, s: 0.38, k: 0.24, c: 0x262a33 },
    ];
    for (const r of rings) {
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * TAU;
        const jag = i % 2 === 0 ? 1.0 : 0.84;
        const keel = i % 4 === 2;
        pos.push(Math.cos(a) * 0.55 * r.s * jag, r.y + (keel ? r.k : 0), Math.sin(a) * 0.74 * r.s * jag);
        pushColor(col, keel && r.y > 0.2 ? C.keel : r.c);
      }
    }
    const cBase = pos.length / 3;
    pos.push(0, 0, 0); pushColor(col, 0x050507);
    const cTop = pos.length / 3;
    pos.push(0, 0.60, 0.05); pushColor(col, C.keel);
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      idx.push(cBase, i, ni);
      idx.push(i, segs + i, ni, ni, segs + i, segs + ni);
      idx.push(segs + i, 2 * segs + i, segs + ni, segs + ni, 2 * segs + i, 2 * segs + ni);
      idx.push(cTop, 2 * segs + ni, 2 * segs + i);
    }
    return coloredGeo(pos, col, idx);
  }

  /** Curved dermal thorn (unit height): obsidian root -> weathered iron tip. */
  function makeThornGeo() {
    const segs = 5;
    const pos = [], col = [], idx = [];
    const rings = [
      { y: 0.00, r: 0.27, c: 0x08080b },
      { y: 0.38, r: 0.15, c: 0x16171d },
      { y: 0.72, r: 0.065, c: 0x3d424d },
    ];
    const bend = (y) => 0.42 * y * y;
    for (const ring of rings) {
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * TAU;
        pos.push(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r + bend(ring.y));
        pushColor(col, ring.c);
      }
    }
    const cBase = pos.length / 3;
    pos.push(0, 0, 0); pushColor(col, 0x050507);
    const tip = pos.length / 3;
    pos.push(0, 1.0, bend(1.0)); pushColor(col, 0x8b8e99);
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      idx.push(cBase, i, ni);
      for (let b = 0; b < rings.length - 1; b++) {
        const o = b * segs;
        idx.push(o + i, o + segs + i, o + ni, o + ni, o + segs + i, o + segs + ni);
      }
      const o = (rings.length - 1) * segs;
      idx.push(tip, o + ni, o + i);
    }
    return coloredGeo(pos, col, idx);
  }

  const osteodermGeo = makeOsteodermGeo();
  const thornGeo = makeThornGeo();
  const fields = new Map(); // bone -> { osteo: [], thorn: [] }
  const rearBody = new THREE.Vector3(0, 0, -1);
  const _ax = new THREE.Vector3();
  const _az = new THREE.Vector3();
  const _basis = new THREE.Matrix4();
  const _rot = new THREE.Matrix4();

  /** Instance matrix: local +Y = surface normal, +Z = toward `rear`. */
  function conform(surf, rear, sx, sy, sz, lean, yaw, sink) {
    _az.copy(rear).addScaledVector(surf.n, -rear.dot(surf.n));
    if (_az.lengthSq() < 1e-4) _az.set(1, 0, 0).addScaledVector(surf.n, -surf.n.x);
    _az.normalize();
    _ax.crossVectors(surf.n, _az);
    const m = new THREE.Matrix4().makeBasis(_ax, surf.n, _az);
    m.multiply(_rot.makeRotationY(yaw));
    m.multiply(_basis.makeRotationX(lean));
    m.scale(_tc.set(sx, sy, sz));
    m.setPosition(_tt.copy(surf.p).addScaledVector(surf.n, -sink));
    return m;
  }

  function field(bone) {
    if (!fields.has(bone)) fields.set(bone, { osteo: [], thorn: [] });
    return fields.get(bone);
  }

  function addOsteo(bone, surf, size, rear) {
    field(bone).osteo.push(conform(surf, rear || rearBody,
      size * (0.9 + rng() * 0.2), size * (0.75 + rng() * 0.3), size * (1.1 + rng() * 0.25),
      -0.14 - rng() * 0.10, (rng() - 0.5) * 0.35, 0.07 * size));
  }

  function addThorn(bone, surf, size, rear, lean) {
    const h = size * (0.8 + rng() * 0.45);
    const w = h * (0.75 + rng() * 0.35);
    field(bone).thorn.push(conform(surf, rear || rearBody,
      w, h, w, (lean === undefined ? 0.55 : lean) + (rng() - 0.5) * 0.25,
      (rng() - 0.5) * 0.3, 0.12 * h));
  }

  /* -- ~800 keeled osteoderms -- */

  // Skull, brow hoods and snout bridge.
  for (let row = 0; row < 16; row++) {
    const z = 0.6 + row * 0.62;
    for (let k = 0; k < 11; k++) {
      const a = -0.18 + (k / 10) * (Math.PI + 0.36) + (row % 2) * 0.09;
      if (z > 3.9 && z < 5.8 && Math.abs(Math.cos(a)) > 0.55 && Math.sin(a) < 0.7) continue; // eyes
      addOsteo(headGroup, loftSurf(skullGeo, z, a), 0.38 + rng() * 0.20);
    }
  }
  // Neck flanks.
  for (let si = 0; si < NECK_SEG_COUNT; si++) {
    for (let row = 0; row < 5; row++) {
      const z = NECK_SEG_LEN * (0.10 + row * 0.20);
      for (let k = 0; k < 6; k++) {
        const a = -0.22 + (k / 5) * (Math.PI + 0.44) + (row % 2) * 0.22;
        addOsteo(neckSegments[si], loftSurf(neckGeos[si], z, a), 0.80 + rng() * 0.40 - si * 0.04);
      }
    }
  }
  // Ribcage, back and shoulders.
  for (let row = 0; row < 21; row++) {
    const z = 22.0 - row * 1.45;
    for (let k = 0; k < 9; k++) {
      const a = -0.20 + (k / 8) * (Math.PI + 0.40) + (row % 2) * 0.17;
      addOsteo(torsoMesh, loftSurf(torsoGeo, z, a), 1.05 + rng() * 0.60);
    }
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 24; k++) {
      const a = 0.30 + rng() * 0.85;
      addOsteo(torsoMesh, loftSurf(torsoGeo, 9.0 + rng() * 13.0, side > 0 ? a : Math.PI - a), 1.2 + rng() * 0.6);
    }
  }
  // Haunches.
  for (const [side, leg, pivot] of [[-1, leftLeg, leftLegPivot], [1, rightLeg, rightLegPivot]]) {
    for (let k = 0; k < 40; k++) {
      const dir = [side * (0.6 + rng() * 0.4), rng() * 1.6 - 0.6, rng() * 1.6 - 0.8];
      addOsteo(pivot, tubeSurf(leg.thighGeo, 0.08 + rng() * 0.80, dir), 0.55 + rng() * 0.40,
        _tb.set(0, 0.7, -0.7).clone());
    }
  }
  // Tail keel and flanks.
  for (let si = 0; si < TAIL_SEG_COUNT; si++) {
    const r = tailRadii[si];
    for (let row = 0; row < 4; row++) {
      const z = -TAIL_SEG_LEN * (0.12 + row * 0.24);
      for (let k = 0; k < 4; k++) {
        const a = -0.05 + (k / 3) * (Math.PI + 0.10) + (row % 2) * 0.3;
        addOsteo(tailSegments[si], loftSurf(tailGeos[si], z, a), Math.max(0.2, r * 0.22 + 0.12));
      }
    }
  }

  /* -- ~1,200 curved dermal thorns -- */

  const HALF = Math.PI / 2;
  const pair = (fn) => { for (const side of [-1, 1]) fn(side, (off) => HALF - side * off); };
  const flank = (side, a) => (side > 0 ? a : Math.PI - a);

  // Rows flanking the serrated dorsal crest: skull -> neck -> back -> tail.
  pair((side, at) => {
    for (let z = 0.3; z <= 6.0; z += 0.72) addThorn(headGroup, loftSurf(skullGeo, z, at(0.42)), 0.62);
    for (let si = 0; si < NECK_SEG_COUNT; si++) {
      for (let k = 0; k < 6; k++) {
        const z = NECK_SEG_LEN * (0.08 + k * 0.165);
        addThorn(neckSegments[si], loftSurf(neckGeos[si], z, at(0.36)), 1.55 - si * 0.09);
        addThorn(neckSegments[si], loftSurf(neckGeos[si], z + 0.35, at(0.66)), 1.05 - si * 0.06);
        if (k < 5) addThorn(neckSegments[si], loftSurf(neckGeos[si], z + 0.2, at(0.95)), 0.72);
      }
    }
    for (let z = 23.0; z >= -8.0; z -= 1.12) {
      addThorn(torsoMesh, loftSurf(torsoGeo, z, at(0.34)), 2.1);
      addThorn(torsoMesh, loftSurf(torsoGeo, z - 0.5, at(0.62)), 1.45);
    }
    for (let k = 0; k < 20; k++) addThorn(torsoMesh, loftSurf(torsoGeo, 21.5 - k * 1.5, at(0.92)), 1.05);
    for (let si = 0; si < TAIL_SEG_COUNT; si++) {
      const r = tailRadii[si];
      for (let k = 0; k < 7; k++) {
        const z = -TAIL_SEG_LEN * (0.08 + k * 0.138);
        addThorn(tailSegments[si], loftSurf(tailGeos[si], z, at(0.42)), Math.max(0.28, r * 0.34));
        if (si < 7 && k < 5) {
          addThorn(tailSegments[si], loftSurf(tailGeos[si], z - 0.4, at(0.78)), Math.max(0.22, r * 0.24));
        }
      }
    }
  });
  // Heavy spiked tail-club.
  for (let ring = 0; ring < 3; ring++) {
    for (let k = 0; k < 10; k++) {
      addThorn(lastTail, loftSurf(clubGeo, clubZ + 0.4 - ring * 0.75, (k + ring * 0.5) / 10 * TAU),
        0.85 - ring * 0.12);
    }
  }

  // Staggered flank spurs: ribcage, pelvic crests, neck and tail.
  pair((side) => {
    [0.20, -0.08, -0.38].forEach((a, row) => {
      for (let k = 0; k < 14; k++) {
        addThorn(torsoMesh, loftSurf(torsoGeo, 20.0 - k * 1.85 - row * 0.6, flank(side, a)), 1.25 - row * 0.2);
      }
    });
    for (let k = 0; k < 18; k++) {
      addThorn(torsoMesh, loftSurf(torsoGeo, -8.4 + (k % 9) * 0.95, flank(side, 0.55 + Math.floor(k / 9) * 0.45)), 1.35);
    }
    for (let si = 0; si < NECK_SEG_COUNT; si++) {
      for (let k = 0; k < 6; k++) {
        addThorn(neckSegments[si],
          loftSurf(neckGeos[si], NECK_SEG_LEN * (0.1 + k * 0.16), flank(side, k % 2 ? -0.28 : 0.08)), 0.85);
      }
    }
    for (let si = 0; si < TAIL_SEG_COUNT; si++) {
      for (let k = 0; k < 3; k++) {
        addThorn(tailSegments[si],
          loftSurf(tailGeos[si], -TAIL_SEG_LEN * (0.18 + k * 0.3), flank(side, k % 2 ? -0.3 : 0.05)),
          Math.max(0.2, tailRadii[si] * 0.28));
      }
    }
  });

  // Studs on the shoulder pauldrons' domes.
  for (const plate of pauldrons) {
    plate.updateMatrix();
    for (let k = 0; k < 6; k++) {
      const across = [-0.5, 0, 0.5][k % 3];
      const v = 0.3 + Math.floor(k / 3) * 0.38;
      const p = new THREE.Vector3(
        across * 2.6 * (1 - 0.22 * v),
        1.15 * Math.cos(across * 1.15) * (1 - 0.35 * v),
        v * 3.6 + 0.8 * (1 - Math.abs(across)) * v,
      ).applyMatrix4(plate.matrix);
      const n = new THREE.Vector3(0, 1, 0).applyQuaternion(plate.quaternion);
      addThorn(torsoMesh, { p, n }, 1.0);
    }
  }

  // Wing-arm leading edges: humerus, forearm, wrist crest.
  for (const w of wings) {
    const out = new THREE.Vector3(w.side, 0, -0.35).normalize();
    for (let k = 0; k < 16; k++) {
      addThorn(w.pivot, tubeSurf(w.armGeo, 0.08 + k * 0.057, [0, 0.55 + (k % 2) * 0.35, 0.85]), 1.35, out);
    }
    for (let k = 0; k < 20; k++) {
      addThorn(w.elbow, tubeSurf(w.forearmGeo, 0.05 + k * 0.047, [0, 0.5 + (k % 2) * 0.4, 0.85]),
        k > 15 ? 1.4 : 0.95, out);
    }
    for (let k = 0; k < 8; k++) {
      const a = -0.6 + k * 0.34;
      const n = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
      addThorn(w.wrist, { p: n.clone().multiplyScalar(0.8), n }, 1.25, out);
    }
  }

  // Outer thighs, knees, shins and ankle spurs.
  const rearLeg = new THREE.Vector3(0, 0.8, -0.6);
  for (const [side, leg, pivot] of [[-1, leftLeg, leftLegPivot], [1, rightLeg, rightLegPivot]]) {
    for (let k = 0; k < 28; k++) {
      addThorn(pivot, tubeSurf(leg.thighGeo, 0.1 + (k % 14) * 0.062, [side, 0.25 + Math.floor(k / 14) * 0.8, 0]),
        1.05, rearLeg);
    }
    for (let k = 0; k < 8; k++) {
      addThorn(leg.kneePivot, tubeSurf(leg.shinGeo, 0.02 + (k % 4) * 0.035, [side * (k < 4 ? 0.5 : -0.2), 0.4, 1]),
        1.15, rearLeg);
    }
    for (let k = 0; k < 18; k++) {
      addThorn(leg.kneePivot,
        tubeSurf(leg.shinGeo, 0.2 + (k % 9) * 0.085, [side, 0, k < 9 ? 0.5 : -0.7]), 0.72, rearLeg);
    }
    for (let k = 0; k < 6; k++) {
      addThorn(leg.anklePivot, tubeSurf(leg.metaGeo, 0.06 + k * 0.1, [side * (k % 2 ? 0.7 : -0.2), -0.5, -0.8]),
        0.75, rearLeg);
    }
  }

  // Brow hoods, snout bridge and mandible studs.
  pair((side) => {
    for (let k = 0; k < 8; k++) {
      addThorn(headGroup, loftSurf(skullGeo, 2.0 + k * 0.32, flank(side, 0.72)), 0.5);
    }
    for (let k = 0; k < 14; k++) {
      addThorn(headGroup, loftSurf(skullGeo, 5.9 + k * 0.36, flank(side, k % 2 ? 1.12 : 0.78)), 0.36);
    }
    for (let k = 0; k < 12; k++) {
      const z = 0.6 + k * 0.68;
      const p = jawProfile(z);
      const n = new THREE.Vector3(side * 0.8, -0.6, 0);
      addThorn(jawPivot, { p: new THREE.Vector3(side * p.rx * 0.82, p.cy - p.ry * 0.55, z), n }, 0.44);
    }
  });

  // Studded jaw-hinge / cheek so no bare dome is left behind the eye.
  pair((side) => {
    for (let k = 0; k < 16; k++) {
      addThorn(headGroup, loftSurf(skullGeo, 0.5 + (k % 8) * 0.48, flank(side, k < 8 ? 0.12 : -0.22)), 0.46);
    }
  });

  const emberTint = new THREE.Color(1.5, 0.62, 0.52); // charred-crimson tips
  const plainTint = new THREE.Color(1, 1, 1);
  function instanceField(bone, name, geo, mat, list, tint) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = `${name}_${bone.name}`;
    for (let i = 0; i < list.length; i++) {
      im.setMatrixAt(i, list[i]);
      if (tint) im.setColorAt(i, rng() > 0.7 ? emberTint : plainTint);
    }
    bone.add(im);
  }
  for (const [bone, f] of fields) {
    if (f.osteo.length) instanceField(bone, 'osteoField', osteodermGeo, osteoMat, f.osteo, false);
    if (f.thorn.length) instanceField(bone, 'thornField', thornGeo, thornMat, f.thorn, true);
  }

  /** Per-frame FK deformation of all 5x24x16 membrane panels per wing. */
  function updateMembranes(foldAmount, time, flyAmount) {
    for (const w of wings) {
      w._mP.compose(w.pivot.position, w.pivot.quaternion, _oneVec);
      w._mE.compose(w.elbow.position, w.elbow.quaternion, _oneVec);
      w._mW.compose(w.wrist.position, w.wrist.quaternion, _oneVec);
      w._wristT.set(0, 0, 0).applyMatrix4(w._mW).applyMatrix4(w._mE).applyMatrix4(w._mP);

      for (const panel of w.panels) {
        panel.def.a(panel.srcA);
        panel.def.b(panel.srcB);
        const arr = panel.positions;
        for (let r = 0; r < MEM_ROWS; r++) {
          const v = r / (MEM_ROWS - 1);
          samplePoly4(panel.srcA, v, w._pa);
          samplePoly4(panel.srcB, v, w._pb);
          for (let c = 0; c < MEM_COLS; c++) {
            const u = c / (MEM_COLS - 1);
            w._base.copy(w._pa).lerp(w._pb, u);
            if (!panel.def.isProp) {
              // Deep concave bat-like scallop pulling toward the wrist.
              const v3 = v * v * v;
              if (v3 > 0.001) {
                w._scDir.subVectors(w._wristT, w._base);
                const len = w._scDir.length() || 1;
                w._scDir.multiplyScalar(1 / len);
                w._base.addScaledVector(w._scDir, panel.def.scallop * Math.sin(Math.PI * u) * v3);
              }
              w._base.y -= panel.def.camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 0.5;
              w._base.y += panel.def.wrinkle * Math.sin(u * 22 + time * 1.4) * (1 - v) * 0.4;
              w._base.y -= foldAmount * 0.45 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
              // Battle-notch irregularity + aerodynamic trailing-edge wind-ripple in fly.
              if (u > 0.78) w._base.y += panel.notches[r] * (u - 0.78) / 0.22;
              if (flyAmount > 0.01) {
                w._base.y += Math.sin(u * 16 - time * 7 + r * 0.45) * 0.85 * flyAmount
                  * Math.pow(v, 2) * Math.sin(Math.PI * u);
              }
            } else {
              w._base.y -= panel.def.camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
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
      updateTendons(w);
    }
  }

  /** Cords riding the propatagium sheet (panel 4: A = arm, B = leading chord). */
  function updateTendons(w) {
    const prop = w.panels[4];
    for (const cord of w.tendons) {
      const pos = cord.geo.attributes.position;
      const nrm = cord.geo.attributes.normal;
      const at = (v, out) => {
        samplePoly4(prop.srcA, v, w._pa);
        samplePoly4(prop.srcB, v, w._pb);
        out.copy(w._pa).lerp(w._pb, cord.u);
        out.y -= prop.def.camber * Math.sin(Math.PI * cord.u) * Math.sin(Math.PI * v);
      };
      for (let r = 0; r < TENDON_ROWS; r++) {
        const v = r / (TENDON_ROWS - 1);
        at(Math.min(1, v + 0.02), _tt);
        at(Math.max(0, v - 0.02), _tc);
        _tt.sub(_tc).normalize();
        _tn.crossVectors(_tt, _tUp).normalize();
        _tb.crossVectors(_tt, _tn);
        at(v, _tc);
        const rad = cord.radius * (1 - 0.45 * v);
        for (let c = 0; c < TENDON_COLS; c++) {
          const a = (c / (TENDON_COLS - 1)) * TAU;
          const i = r * TENDON_COLS + c;
          const nx = _tn.x * Math.cos(a) + _tb.x * Math.sin(a);
          const ny = _tn.y * Math.cos(a) + _tb.y * Math.sin(a);
          const nz = _tn.z * Math.cos(a) + _tb.z * Math.sin(a);
          pos.setXYZ(i, _tc.x + nx * rad, _tc.y + ny * rad, _tc.z + nz * rad);
          nrm.setXYZ(i, nx, ny, nz);
        }
      }
      pos.needsUpdate = true;
      nrm.needsUpdate = true;
    }
  }

  const _oneVec = new THREE.Vector3(1, 1, 1);

  /* ------------------------------------------------------------------ *
   * V3 AREA 5 — APOCALYPTIC BLACK-AND-CRIMSON FIRE BREATH
   * 6 layered animated twisted flame ribbons: churning dark obsidian-black
   * smoky-fire intertwined with blinding molten crimson (#FF2A00), plus
   * 220 ember sparks + powerful throat PointLight. Aimed along +Z.
   * ------------------------------------------------------------------ */

  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.85, 11.0); // mouth exit, between the fangs
  fireGroup.userData.noShadow = true;
  fireGroup.visible = false;
  headGroup.add(fireGroup);

  const flameLayers = [];
  function addTurbulentFlame(length, radius, color, baseOpacity, twistTurns, additive, name, renderOrder) {
    const geo = G(new THREE.ConeGeometry(radius, length, 24, 24, true));
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, length * 0.5);
    // Keep only angular bands so each cone becomes separate twisted ribbons.
    const source = geo.index;
    const kept = [];
    const phase = flameLayers.length * 3;
    for (let i = 0; i < source.count; i += 3) {
      const tri = [source.getX(i), source.getX(i + 1), source.getX(i + 2)];
      const column = Math.min(...tri.map((v) => v % 25));
      if ((column + phase) % 8 < 5) kept.push(...tri);
    }
    geo.setIndex(kept);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const t = z / length;
      const ang = t * TAU * twistTurns;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const th = Math.atan2(y, x);
      const wobble = 1 + 0.24 * Math.sin(t * 14 + th * 3) + 0.14 * Math.sin(t * 31 - th * 5) * t;
      pos.setXYZ(i, (x * ca - y * sa) * wobble, (x * sa + y * ca) * wobble, z);
    }
    pos.needsUpdate = true;
    const mat = M(new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false, // filmic tone mapping would push stacked crimson to yellow
    }));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.frustumCulled = false;
    m.userData.noShadow = true;
    m.visible = false;
    m.scale.setScalar(0.001);
    m.renderOrder = renderOrder || 0;
    fireGroup.add(m);
    flameLayers.push({
      mesh: m, mat, baseOpacity,
      spin: (twistTurns > 0 ? 1 : -1) * (5 + Math.abs(twistTurns) * 3),
    });
  }

  // APOCALYPTIC 50-METER JET — outer billowing smoky-black fire sheath
  // (45–55 m long, radius 5.5–7.5 m) wrapped around blinding crimson core.
  addTurbulentFlame(45.0, 6.0, C.smokeCore, 0.72,  1.0, false, 'smokyBlackCoreRibbon', 3);
  addTurbulentFlame(50.0, 7.0, 0x100c0e,   0.55, -1.4, false, 'smokyBlackCoreRibbon', 14);
  addTurbulentFlame(55.0, 8.0, 0x170e10,   0.56,  1.7, false, 'smokyBlackCoreRibbon', 2);
  // Blinding molten crimson-red (#FF2A00) core ribbons inside the sheath.
  addTurbulentFlame(46.0, 4.0, C.flame, 0.92,  1.2, true, 'crimsonFlameRibbon', 10);
  addTurbulentFlame(52.0, 5.0, 0xe00800, 0.74, -1.7, true, 'crimsonFlameRibbon', 11);
  addTurbulentFlame(55.0, 5.8, 0xb00400, 0.60,  2.1, true, 'crimsonFlameRibbon', 12);

  // 240 pooled crimson-orange ember sparks.
  const EMBER_COUNT = SPEC.EMBER_COUNT;
  const emberGeo = G(new THREE.BufferGeometry());
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberVel = new Float32Array(EMBER_COUNT * 3);
  const emberLife = new Float32Array(EMBER_COUNT);
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = M(new THREE.PointsMaterial({
    size: 3.2,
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
    idle:   { bodyY: 0.0, bodyPitch: 0.00, fold: 0.72, flap: 0.00, tuck: 0.00, neckUp: 0.15, neckExt: 0.0, jaw: 0.05, headPitch: 0.04,  glow: 0.00, fire: false, tremor: 0.00, sway: 1.00, bob: 0.0, breath: 1.0, lungeZ: 0.0 },
    fly:    { bodyY: 20.0, bodyPitch: 0.09, fold: 0.00, flap: 0.16, tuck: 1.00, neckUp: 0.45, neckExt: 0.0, jaw: 0.12, headPitch: -0.10, glow: 0.12, fire: false, tremor: 0.00, sway: 0.50, bob: 1.8, breath: 0.5, lungeZ: 0.0 },
    roar:   { bodyY: 0.0, bodyPitch: 0.00, fold: 0.07, flap: 0.03, tuck: 0.00, neckUp: 0.55, neckExt: 0.0, jaw: 0.86, headPitch: -0.14, glow: 1.00, fire: false, tremor: 1.00, sway: 0.35, bob: 0.0, breath: 1.4, lungeZ: 0.0 },
    attack: { bodyY: 0.0, bodyPitch: 0.10, fold: 0.20, flap: 0.08, tuck: 0.35, neckUp: 0.18, neckExt: 0.65, jaw: 0.78, headPitch: 0.10,  glow: 1.00, fire: true,  tremor: 0.30, sway: 0.60, bob: 0.0, breath: 1.2, lungeZ: 1.8 },
  };

  let currentPose = POSES[opts.initialPose] ? opts.initialPose : 'idle';
  const P = Object.assign({}, POSES[currentPose]);
  const TARGETS = Object.assign({}, POSES[currentPose]);
  let time = 0;
  let fireTarget = POSES[currentPose].fire;
  let fireLevel = fireTarget ? 1.0 : 0; // full-scale jet on frame 0 (initial pose)
  let snap = true;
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
   * PHASE 4 — update(dt, state): procedural animation + FK membrane skin
   * state?: { pose?: string, fire?: boolean, speed?: number }
   * ------------------------------------------------------------------ */

  function update(dt, state) {
    if (disposed) return;
    dt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const speed = state && typeof state.speed === 'number' && state.speed > 0 ? state.speed : 1;
    time += dt * speed;

    if (state) {
      if (typeof state.pose === 'string' && state.pose !== currentPose) setPose(state.pose);
      if (typeof state.fire === 'boolean') fireTarget = state.fire;
    }

    const k = snap ? 1 : 1 - Math.exp(-dt * speed * 3.2);
    for (const key in P) P[key] += (TARGETS[key] - P[key]) * k;
    snap = false;

    if (dt === 0) {
      // Instant snap on frame 0 (no slow ramp from 0.01 when fire is requested).
      fireLevel = fireTarget ? 1.0 : 0;
    } else {
      fireLevel += ((fireTarget ? 1 : 0) - fireLevel) * Math.min(1, dt * speed * (fireTarget ? 2.4 : 3.0));
      if (!fireTarget && fireLevel < 0.02) fireLevel = 0;
    }

    const flapPhase = time * TAU * SPEC.WINGBEAT_HZ; // ~0.30 Hz — earth-shaking

    // Body: airborne lift, forward pitch, lunge, sinusoidal vertical bobbing.
    bodyPivot.position.y = P.bodyY + (P.bob > 0.01 ? Math.sin(flapPhase - 0.6) * P.bob : 0);
    bodyPivot.position.z = P.lungeZ;
    bodyPivot.rotation.x = P.bodyPitch;

    // Slow rhythmic chest breathing.
    const br = Math.sin(time * 1.35) * 0.013 * P.breath;
    torsoMesh.scale.set(1 + br * 0.6, 1 + br, 1);

    // Hind legs: tucked backward in flight, planted in idle/roar.
    leftLegPivot.rotation.x = P.tuck * 0.95;
    rightLegPivot.rotation.x = P.tuck * 0.95;
    leftLeg.kneePivot.rotation.x = P.tuck * 0.38;
    rightLeg.kneePivot.rotation.x = P.tuck * 0.38;
    leftLeg.anklePivot.rotation.x = -P.tuck * 0.35;
    rightLeg.anklePivot.rotation.x = -P.tuck * 0.35;

    // Wings: true bat-like fold at elbow & wrist + flap with secondary LAG.
    for (const w of wings) {
      const s = w.side;
      const f = P.fold;
      const shoulderStroke = Math.sin(flapPhase) * P.flap;
      const elbowStroke = Math.sin(flapPhase - 0.45) * P.flap * 0.42;
      const wristStroke = Math.sin(flapPhase - 0.9) * P.flap * 0.38;
      w.pivot.rotation.z = s * (-0.04 * (1 - f) + shoulderStroke);
      w.pivot.rotation.y = s * (f * 0.18 + Math.sin(flapPhase - 0.3) * P.flap * 0.18);
      w.elbow.rotation.z = s * (f * 0.02 + elbowStroke);
      w.elbow.rotation.y = s * (f * 1.55 + elbowStroke * 0.2);
      w.wrist.rotation.z = s * (-f * 0.03 + wristStroke);
      w.wrist.rotation.y = s * (f * 1.00 + wristStroke * 0.2);
      for (let fk = 0; fk < 4; fk++) {
        w.fingerGroups[fk].rotation.y = s * (0.022 * P.flap * Math.sin(flapPhase - 1.1 - fk * 0.25)
          - f * FINGER_FURL[fk]);
        w.fingerGroups[fk].rotation.z = s * 0.018 * P.sway * Math.sin(time * 0.6 + fk * 1.3);
      }
    }
    // FK-deform all 10 membrane panels (24x16 each) to follow the bone chain.
    updateMembranes(P.fold, time, Math.min(1, P.flap / 0.16));

    // Neck: gentle S-wave sway + pose-driven arch / forward extension.
    for (let i = 0; i < neckSegments.length; i++) {
      neckSegments[i].rotation.y = Math.sin(time * 0.5 - i * 0.58) * 0.04 * P.sway;
      neckSegments[i].rotation.x = neckBaseRotX[i]
        - P.neckUp * 0.068 + P.neckExt * 0.042
        + Math.sin(time * 0.38 - i * 0.48) * 0.022 * P.sway;
    }

    // Head: pose pitch + subtle roar tremor.
    headGroup.rotation.x = 0.16 + P.headPitch - P.neckUp * 0.10
      + Math.sin(time * 35) * 0.012 * P.tremor;
    headGroup.rotation.y = Math.sin(time * 27) * 0.010 * P.tremor
      + Math.sin(time * 0.48) * 0.02 * P.sway;
    headGroup.rotation.z = Math.sin(time * 39) * 0.008 * P.tremor;

    // Tail: traveling wave + whip-flick at the spiked club.
    for (let i = 0; i < tailSegments.length; i++) {
      const amp = (0.045 + i * 0.004) * P.sway;
      const isTip = i === tailSegments.length - 1;
      tailSegments[i].rotation.y = Math.sin(time * 0.48 - i * 0.48) * amp * (isTip ? 1.7 : 1);
      tailSegments[i].rotation.x = tailBaseRotX[i] + Math.sin(time * 0.34 - i * 0.38) * amp * 0.3;
    }

    // Jaw — clamped to a clean 50-degree opening (no clipping).
    jawPivot.rotation.x = Math.min(SPEC.JAW_MAX_RAD, P.jaw);
    updateJawMembranes(jawPivot.rotation.x);
    updateSaliva(jawPivot.rotation.x, time);

    // Throat glow + eyes (fierce realistic glow: 0.9 idle -> 1.8 roar).
    const glow = Math.max(P.glow, fireLevel);
    throatLight.intensity = glow * 55;
    pharynxMat.emissiveIntensity = glow * 1.5;
    eyeMat.emissiveIntensity = 0.9 + glow * 0.9 + Math.sin(time * 9) * 0.08 * glow;

    // Dual-layer black-and-crimson fire breath.
    const fireOn = fireLevel > 0.02;
    fireGroup.visible = fireOn;
    if (fireOn) {
      fireGroup.position.z = 11.0 + Math.sin(time * 23) * 0.2 * fireLevel;
      flameLayers.forEach((L, i) => {
        const flick = 1 + 0.16 * Math.sin(time * (19 + i * 4) + i * 2.1)
          + 0.08 * Math.sin(time * 47 + i);
        const s = fireLevel * flick;
        L.mesh.visible = true;
        L.mesh.scale.set(s * (0.9 + 0.2 * Math.sin(time * 13 + i)), s, s);
        L.mesh.rotation.z = Math.sin(time * L.spin * 0.4 + i) * 0.14;
        L.mesh.material.opacity = L.baseOpacity * fireLevel
          * (0.82 + 0.18 * Math.sin(time * 31 + i * 1.7));
      });
      emberMat.opacity = fireLevel * 0.95;
      for (let i = 0; i < EMBER_COUNT; i++) {
        const i3 = i * 3;
        emberLife[i] -= dt * speed;
        if (emberLife[i] <= 0) {
          if (fireLevel > 0.05) {
            emberLife[i] = 0.5 + Math.random() * 0.8;
            emberPos[i3] = (Math.random() - 0.5) * 1.8;
            emberPos[i3 + 1] = (Math.random() - 0.5) * 1.4 - 0.15;
            emberPos[i3 + 2] = Math.random() * 0.8;
            emberVel[i3] = (Math.random() - 0.5) * 7.5;
            emberVel[i3 + 1] = (Math.random() - 0.5) * 5.5 + 1.2;
            emberVel[i3 + 2] = 30 + Math.random() * 26;
          } else {
            emberPos[i3] = 0; emberPos[i3 + 1] = 0; emberPos[i3 + 2] = 0;
          }
        } else {
          emberVel[i3 + 1] += 3.2 * dt * speed; // hot-gas buoyancy
          emberPos[i3] += emberVel[i3] * dt * speed;
          emberPos[i3 + 1] += emberVel[i3 + 1] * dt * speed;
          emberPos[i3 + 2] += emberVel[i3 + 2] * dt * speed;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;
    } else {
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
      o.receiveShadow = noShadow || o.userData.castOnly ? false : opts.receiveShadow;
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
      if ((o.isLight || o.isInstancedMesh) && typeof o.dispose === 'function') o.dispose();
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

  // Apply the initial pose right away: hosts that frame `headGroup` before the
  // first update() must see the posed skull. `snap` stays armed for setPose().
  update(0);
  snap = true;

  /* ------------------------------------------------------------------ *
   * Public API (THREEJS_MODULE_CONTRACT.md) — 100% intact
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
