/**
 * Drogon — "The Winged Shadow / Balerion Reborn" (Game of Thrones)  [V5.1]
 * Self-contained procedural Three.js ES module. No imports, no external assets.
 *
 * Contract: export function createDragon(THREE, options = {})
 * Returns { group, update, setPose, setFireBreath, getStats, dispose }
 *
 * Scale: 1 unit = 1 meter.
 *   Total length (nose -> tail tip): 42.0 m
 *   Total wingspan (tip to tip):     64.0 m (32.0 m per wing)
 *   Standing height (ground -> shoulder/crown): 12.5 m
 *   Skull length: 4.2 m
 * Facing +Z, tail towards -Z, talons resting exactly on y = 0.
 * Strict WYVERN anatomy: 2 digitigrade hind legs + 2 bat-like wings (no front limbs).
 *
 * V2: cinema-grade procedural geometry — sculpted lofts (no plain cylinders/boxes),
 * continuous serrated dorsal crest, curved tube horns/fangs/talons, high-res
 * multi-panel scalloped wing membranes, 1024px synchronized scale PBR maps.
 *
 * V3: ultra-detail anatomical showcase — armored shoulder pauldrons, ribcage
 * muscle relief, gum-lined fang rows, snout/brow osteoderms, recessed throat
 * glow, wing elbow spurs + knuckle bosses + crimson trailing-edge hems,
 * neck tendon cords, leg armor plating, raised scale-keel highlights.
 *
 * V4: macro cinema-grade — double-depth wing sails (24x16 membrane grids with
 * sheen physical material + wind ripple), outward-facing winding audit,
 * dark pharyngeal throat furnace (no glowing ball), live buccal cheek webs,
 * 850 instanced 3D osteoderms, 2048px multi-scale PBR sets + cranial map,
 * corneal eye domes, wet gums, saliva strands, keratin talon sheaths.
 *
 * V5.1: cinema-grade rugged feature-film parity (S7–8 Drogon) —
 *   1. seam-safe craggyDisplace(): deterministic multi-octave value/trig noise
 *      along outward normals on torso, neck, tail, thighs/calves and wing
 *      humerus/forearm, smoothstep-faded to 0 at every segment end so collars
 *      never crack; lofts gained Catmull-Rom ring subdivision for the relief.
 *   2. ~1,200 instanced 3D dermal thorns (second InstancedMesh) riding the
 *      live skeleton: twin dorsolateral rows, shoulder/flank clusters, neck
 *      tendon + throat-ridge micro-thorns, wing-arm/elbow and leg spurs, brow,
 *      crown, cheek-frill, snout and jaw-line micro-spikes.
 *   3. telescoping neckSegment0 root skirt buried inside the torso + rounded
 *      chest-nose rings => continuous S-curve keel and dorsal line, no step.
 *   4. membrane bump 0.06 -> 0.16 with seeded vein trees shared by albedo and
 *      bump (veins now line up) + leathery fold creases; ~13.3 m wing chord.
 *   5. razor-thin translucent saliva (r 0.012/0.010, opacity 0.30) and a
 *      winding fix: -Z ordered lofts (all 10 tail segments) faced INWARD.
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
//   torso center z=0 (front +5.46 / rear -5.46), neck ~9.24 m, skull 4.2 m
//   => nose tip ~ +18.5 ; tail ~18.06 m => tail tip ~ -23.5 ; total ~42.0
const TORSO_FRONT_Z = 5.46;
const TORSO_REAR_Z = -5.46;
const BODY_AXIS_Y = 7.6;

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
  // Procedural 1024x1024 CanvasTexture generators (safe w/o `document`)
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

  // Diamond/hex reptilian scale rows helper shared by albedo/bump/rough
  function scaleRows(ctx, w, h, mode) {
    const rowH = h / 24;
    const colW = w / 28;
    for (let row = -1; row < h / rowH + 1; row++) {
      const off = (row % 2) * (colW / 2);
      for (let col = -1; col < w / colW + 1; col++) {
        const cx = col * colW + off;
        const cy = row * rowH;
        const rw = colW * 0.62;
        const rh = rowH * 0.72;
        // diamond (rotated square) scale outline
        ctx.beginPath();
        ctx.moveTo(cx, cy - rh);
        ctx.lineTo(cx + rw, cy);
        ctx.lineTo(cx, cy + rh);
        ctx.lineTo(cx - rw, cy);
        ctx.closePath();
        if (mode === 'albedo') {
          const g = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh);
          g.addColorStop(0, '#2b2d34');   // V4: coal-black crown (darkened so the
          g.addColorStop(0.55, '#141419'); // fixed outward normals keep Drogon's
          g.addColorStop(1, '#08080a');   // #18181c identity under the key light)
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = '#050507';    // AO crevice
          ctx.lineWidth = 3;
          ctx.stroke();
          if (Math.random() < 0.08) {
            ctx.fillStyle = 'rgba(155,30,30,0.22)'; // crimson dry-brush accent
            ctx.fill();
          }
          // V3: crisp raised-keel highlight down the diamond center + shadow edge
          ctx.strokeStyle = 'rgba(198,204,218,0.50)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh * 0.80);
          ctx.lineTo(cx, cy + rh * 0.50);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + 2.0, cy - rh * 0.55);
          ctx.lineTo(cx + 2.0, cy + rh * 0.35);
          ctx.stroke();
        } else if (mode === 'bump') {
          const g = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh);
          g.addColorStop(0, '#f2f2f2');   // raised crown
          g.addColorStop(0.6, '#8a8a8a');
          g.addColorStop(1, '#2a2a2a');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = '#0a0a0a';    // sharp scale edge
          ctx.lineWidth = 3.5;
          ctx.stroke();
          // V3: raised keel ridge highlight (white = high) along the diamond spine
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh * 0.78);
          ctx.lineTo(cx, cy + rh * 0.48);
          ctx.stroke();
        } else {
          // roughness: glossy crown (0.42) vs matte crevice (0.88)
          const crown = Math.round(0.42 * 255);
          const matte = Math.round(0.88 * 255);
          const g = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh);
          g.addColorStop(0, `rgb(${crown},${crown},${crown})`);
          g.addColorStop(0.7, `rgb(${matte},${matte},${matte})`);
          g.addColorStop(1, `rgb(${matte},${matte},${matte})`);
          ctx.fillStyle = g;
          ctx.fill();
        }
      }
    }
  }

  function microGrain(ctx, w, h, alpha) {
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = 1 + Math.random() * 2;
      ctx.fillStyle = Math.random() < 0.5
        ? `rgba(255,255,255,${alpha})`
        : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(x, y, s, s);
    }
  }

  function drawScaleAlbedo(ctx, w) {
    const h = w;
    ctx.fillStyle = '#0e0e12';
    ctx.fillRect(0, 0, w, h);
    scaleRows(ctx, w, h, 'albedo');
    // crimson dry-brushing along horizontal ridges
    for (let r = 0; r < 24; r++) {
      const y = (r / 24) * h + h / 48;
      ctx.strokeStyle = 'rgba(138,28,28,0.09)';
      ctx.lineWidth = 2 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + (Math.random() - 0.5) * 4);
      ctx.stroke();
    }
    microGrain(ctx, w, h, 0.05);
  }

  function drawScaleBump(ctx, w) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, w);
    scaleRows(ctx, w, w, 'bump');
    microGrain(ctx, w, w, 0.10);
  }

  function drawScaleRough(ctx, w) {
    ctx.fillStyle = `rgb(${Math.round(0.88 * 255)},${Math.round(0.88 * 255)},${Math.round(0.88 * 255)})`;
    ctx.fillRect(0, 0, w, w);
    scaleRows(ctx, w, w, 'rough');
    microGrain(ctx, w, w, 0.04);
  }

  // V5.1 — deterministic PRNG so the albedo and bump membrane maps draw the
  // SAME vein trees / fold creases (raised bump ridges sit on the red veins).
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
  const MEMBRANE_VEIN_SEED = 0x0d70a6;
  /** Branching vessel trees + long leathery fold creases (style per map). */
  function membraneVeins(ctx, w, h, style) {
    const rnd = seededRandom(MEMBRANE_VEIN_SEED);
    // leathery fold creases: long, gently curving tension folds
    for (let i = 0; i < 16; i++) {
      let x = rnd() * w;
      let y = rnd() * h;
      let a = rnd() * Math.PI * 2;
      const pts = [[x, y]];
      for (let k = 0; k < 7; k++) {
        a += (rnd() - 0.5) * 0.5;
        x += Math.cos(a) * w * 0.05;
        y += Math.sin(a) * h * 0.05;
        pts.push([x, y]);
      }
      style.crease(pts);
    }
    function vein(x, y, angle, len, width, depth) {
      if (depth <= 0 || len < 3) return;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      style.vein(x, y, nx, ny, width, depth);
      vein(nx, ny, angle + (rnd() - 0.5) * 0.9, len * 0.74, width * 0.66, depth - 1);
      vein(nx, ny, angle + (rnd() - 0.5) * 1.5, len * 0.56, width * 0.55, depth - 1);
    }
    for (let i = 0; i < 13; i++) {
      vein(rnd() * w, rnd() * h, rnd() * Math.PI * 2, 70 + rnd() * 60, 6, 6);
    }
  }
  function strokePath(ctx, pts, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.stroke();
  }

  function drawMembrane(ctx, w) {
    const h = w;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#3a1010');
    grad.addColorStop(0.5, '#2c0c0c');
    grad.addColorStop(1, '#3a1010');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // leathery grain
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 2 + Math.random() * 9;
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(24,8,8,0.16)' : 'rgba(112,40,40,0.10)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // V5.1 — branching crimson blood vessels with a dark sunken groove under
    // each trunk (deeper contrast) + dark leathery fold creases
    membraneVeins(ctx, w, h, {
      crease: (pts) => strokePath(ctx, pts, 'rgba(8,2,2,0.34)', 4),
      vein: (x, y, nx, ny, width, depth) => {
        const seg = [[x, y], [nx, ny]];
        if (depth > 3) strokePath(ctx, seg, 'rgba(6,1,1,0.50)', width * 1.9);
        strokePath(ctx, seg, depth > 3 ? 'rgba(176,36,32,0.92)' : 'rgba(204,60,48,0.62)', width);
      },
    });
    // darker tough edges (near finger bones / borders)
    const edge = ctx.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, 'rgba(8,3,3,0.55)');
    edge.addColorStop(0.12, 'rgba(8,3,3,0)');
    edge.addColorStop(0.88, 'rgba(8,3,3,0)');
    edge.addColorStop(1, 'rgba(8,3,3,0.55)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    const edgeV = ctx.createLinearGradient(0, 0, 0, h);
    edgeV.addColorStop(0, 'rgba(8,3,3,0.45)');
    edgeV.addColorStop(0.1, 'rgba(8,3,3,0)');
    edgeV.addColorStop(0.9, 'rgba(8,3,3,0)');
    edgeV.addColorStop(1, 'rgba(8,3,3,0.45)');
    ctx.fillStyle = edgeV;
    ctx.fillRect(0, 0, w, h);
  }

  // V4 — membrane bump companion (raised crimson veins + leathery grain).
  function drawMembraneBump(ctx, w) {
    const h = w;
    ctx.fillStyle = '#7d7d7d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 2 + Math.random() * 8;
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(60,60,60,0.14)' : 'rgba(190,190,190,0.10)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // V5.1 — same seeded vein trees as the albedo: dark groove shoulders +
    // bright raised ridge; fold creases as sunken valleys with a lit lip.
    membraneVeins(ctx, w, h, {
      crease: (pts) => {
        strokePath(ctx, pts, 'rgba(18,18,18,0.55)', 6);
        strokePath(ctx, pts.map((q) => [q[0] + 3, q[1] + 3]), 'rgba(235,235,235,0.30)', 2.5);
      },
      vein: (x, y, nx, ny, width, depth) => {
        const seg = [[x, y], [nx, ny]];
        strokePath(ctx, seg, 'rgba(16,16,16,0.55)', width * 2.3);
        strokePath(ctx, seg, depth > 3 ? 'rgba(255,255,255,0.97)' : 'rgba(240,240,240,0.70)', width);
      },
    });
  }

  // V4 — craggier cranial scale map (irregular skull plates + fissures).
  function drawCranialPlates(ctx, w, mode) {
    const h = w;
    ctx.fillStyle = mode === 'albedo' ? '#0c0c10' : '#808080';
    ctx.fillRect(0, 0, w, h);
    const cols = 14;
    const rows = 12;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const jx = (Math.random() - 0.5) * (w / cols) * 0.7;
        const jy = (Math.random() - 0.5) * (h / rows) * 0.7;
        const cx = (c / cols) * w + jx;
        const cy = (r / rows) * h + jy;
        const rw = (w / cols) * (0.42 + Math.random() * 0.30);
        const rh = (h / rows) * (0.42 + Math.random() * 0.30);
        ctx.beginPath();
        const sides = 5 + Math.floor(Math.random() * 3);
        for (let k = 0; k < sides; k++) {
          const a = (k / sides) * Math.PI * 2 + Math.random() * 0.5;
          const px = cx + Math.cos(a) * rw * (0.7 + Math.random() * 0.5);
          const py = cy + Math.sin(a) * rh * (0.7 + Math.random() * 0.5);
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        if (mode === 'albedo') {
          const g = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh);
          g.addColorStop(0, '#2a2c33');
          g.addColorStop(0.5, '#121216');
          g.addColorStop(1, '#060608');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = '#050507';
          ctx.lineWidth = 3;
          ctx.stroke();
          // keel highlight + fissure
          ctx.strokeStyle = 'rgba(198,204,218,0.42)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh * 0.7);
          ctx.lineTo(cx + (Math.random() - 0.5) * 6, cy + rh * 0.5);
          ctx.stroke();
        } else {
          const g = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh);
          g.addColorStop(0, '#f5f5f5');
          g.addColorStop(0.6, '#8a8a8a');
          g.addColorStop(1, '#242424');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = '#0a0a0a';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh * 0.7);
          ctx.lineTo(cx, cy + rh * 0.5);
          ctx.stroke();
        }
      }
    }
    // hairline fissures
    ctx.strokeStyle = mode === 'albedo' ? 'rgba(0,0,0,0.5)' : 'rgba(20,20,20,0.6)';
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (Math.random() - 0.5) * 90;
        y += (Math.random() - 0.5) * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    microGrain(ctx, w, h, 0.08);
  }
  function drawCranialAlbedo(ctx, w) { drawCranialPlates(ctx, w, 'albedo'); }
  function drawCranialBump(ctx, w) { drawCranialPlates(ctx, w, 'bump'); }

  // Eye: molten red-gold iris with vertical slit pupil (u=0.25 faces +Z)
  function drawEye(ctx, w) {
    const h = w;
    ctx.fillStyle = '#1a0500';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.25;
    const cy = h * 0.5;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, w * 0.20);
    g.addColorStop(0, '#ffd08a');
    g.addColorStop(0.25, '#e05a1e');
    g.addColorStop(0.6, '#8a2a08');
    g.addColorStop(1, '#1a0500');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.20, 0, Math.PI * 2);
    ctx.fill();
    // vertical slit pupil
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.020, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const scaleAlbedo = makeCanvasTexture(2048, drawScaleAlbedo, 3, 3);
  const scaleBump = makeCanvasTexture(2048, drawScaleBump, 3, 3);
  const scaleRough = makeCanvasTexture(2048, drawScaleRough, 3, 3);
  const membraneMap = makeCanvasTexture(2048, drawMembrane, 1, 1);
  const membraneBump = makeCanvasTexture(2048, drawMembraneBump, 1, 1);
  const cranAlbedo = makeCanvasTexture(2048, drawCranialAlbedo, 3, 3);
  const cranBump = makeCanvasTexture(2048, drawCranialBump, 3, 3);
  const eyeMap = makeCanvasTexture(512, drawEye, 1, 1);

  // Color maps must be tagged sRGB so coal-black albedo stays dark (data maps stay linear)
  if (scaleAlbedo) scaleAlbedo.colorSpace = THREE.SRGBColorSpace;
  if (membraneMap) membraneMap.colorSpace = THREE.SRGBColorSpace;
  if (cranAlbedo) cranAlbedo.colorSpace = THREE.SRGBColorSpace;
  if (eyeMap) eyeMap.colorSpace = THREE.SRGBColorSpace;

  // ------------------------------------------------------------------
  // Materials (PBR: metalness 0.16; roughness carried by roughnessMap)
  // ------------------------------------------------------------------
  const matScale = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: scaleAlbedo || null,
    bumpMap: scaleBump || null,
    bumpScale: 0.10,
    roughnessMap: scaleRough || null,
    roughness: 1.0,
    metalness: DROGON_META.metalness,
    // V3: subtle warm dark-charcoal/crimson rim sheen so the sculpted
    // musculature and scale relief read dramatically in dark moody lighting.
    emissive: 0x120606,
    emissiveIntensity: 0.16,
  });
  const matScaleDark = new THREE.MeshStandardMaterial({
    color: 0x121216,
    map: scaleAlbedo || null,
    bumpMap: scaleBump || null,
    bumpScale: 0.08,
    roughnessMap: scaleRough || null,
    roughness: 1.0,
    metalness: DROGON_META.metalness,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: DROGON_META.colors.accent,
    roughness: 0.55,
    metalness: DROGON_META.metalness,
  });
  const matMembrane = new THREE.MeshPhysicalMaterial({
    color: DROGON_META.colors.membrane,
    map: membraneMap || null,
    bumpMap: membraneBump || null,
    bumpScale: 0.16, // V5.1 — was 0.06: vascular ridges + folds read under rim light
    roughness: 0.75,
    metalness: 0.05,
    side: THREE.DoubleSide,
    // V4 — leathery sheen: crimson fiber gloss + faint clearcoat
    sheen: 0.85,
    sheenColor: new THREE.Color(0xc92018),
    sheenRoughness: 0.55,
    clearcoat: 0.08,
    emissive: 0x2a0707,
    emissiveIntensity: 0.25,
  });
  const matHorn = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.22,
  });
  const matTooth = new THREE.MeshStandardMaterial({
    color: DROGON_META.colors.tooth,
    roughness: 0.38,
    metalness: 0.05,
  });
  const matClaw = new THREE.MeshStandardMaterial({
    color: DROGON_META.colors.claw,
    roughness: 0.32,
    metalness: 0.35,
  });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0x1a0500,
    emissive: 0xffffff,
    emissiveMap: eyeMap || null,
    emissiveIntensity: 2.2,
    roughness: 0.25,
    metalness: 0.0,
  });
  const matMouth = new THREE.MeshPhysicalMaterial({
    color: 0x38100e,
    roughness: 0.62,
    metalness: 0.0,
    side: THREE.DoubleSide,
    // V4 — moist palate/tongue sheen
    clearcoat: 0.65,
    clearcoatRoughness: 0.30,
  });
  // V4 — craggier cranial scale material for skull + jaw (separate 2048 maps)
  const matScaleHead = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cranAlbedo || null,
    bumpMap: cranBump || null,
    bumpScale: 0.12,
    roughnessMap: scaleRough || null,
    roughness: 1.0,
    metalness: DROGON_META.metalness,
    emissive: 0x120606,
    emissiveIntensity: 0.16,
  });
  // V4 — wet glossy corneal glass dome over each fiery slit eye
  const matCornea = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  });
  // V4 — translucent saliva strands (only visible while the jaw is wide open)
  // V5.1 — razor-thin wet filaments: lower opacity, glassy roughness.
  const matSaliva = new THREE.MeshPhysicalMaterial({
    color: 0xc9c0b2,
    transparent: true,
    opacity: 0.30,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });
  matSaliva.name = 'saliva';
  // V4 — dark pharyngeal throat furnace: BackSide inner wall glowing from
  // deep inside the jaws (replaces the old floating throatCore sphere).
  const matPharynx = new THREE.MeshStandardMaterial({
    color: 0x140604,
    emissive: DROGON_META.colors.fire,
    emissiveIntensity: 0.0,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.BackSide,
  });
  // V4 — keratin claw-sheath collars (glossy dark keratin)
  const matKeratin = new THREE.MeshPhysicalMaterial({
    color: 0x141416,
    roughness: 0.30,
    metalness: 0.30,
    clearcoat: 0.85,
    clearcoatRoughness: 0.20,
  });
  // V4 — instanced 3D osteoderm armor scales (vertex colors: coal + crimson edge)
  const matOsteoderm = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.50,
    metalness: 0.20,
    emissive: 0x120606,
    emissiveIntensity: 0.16,
  });
  // V5.1 — faceted crimson-tinted obsidian dermal thorns (vertex colors:
  // coal-black base 0x101012 -> charcoal 0x222024 -> dark crimson tip 0x3a1414)
  const matThorn = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.38,
    metalness: 0.24,
    emissive: 0x120606,
    emissiveIntensity: 0.14,
  });
  const matCrest = new THREE.MeshStandardMaterial({
    color: DROGON_META.colors.crest,
    roughness: 0.6,
    metalness: 0.1,
    side: THREE.DoubleSide,
    emissive: 0x1a0505,
    emissiveIntensity: 0.3,
  });
  // V3 — Fleshy gum material for the sculpted lip/gum ridges framing the fangs.
  // V4 — moist: wet clearcoat so gums/palate/tongue catch the key light.
  const matGum = new THREE.MeshPhysicalMaterial({
    color: 0x4a1412,
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.32,
  });
  // V3 — Crimson-veined thickened hem along the scalloped wing borders.
  const matWingEdge = new THREE.MeshStandardMaterial({
    color: 0x6e1a1a,
    map: membraneMap || null,
    roughness: 0.62,
    metalness: 0.08,
    side: THREE.DoubleSide,
    emissive: 0x2a0707,
    emissiveIntensity: 0.32,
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
    return { x, y };
  }

  // V5.1 — Catmull-Rom ring interpolation shared by the subdivided lofts and
  // the surface queries that seat thorns on them (z stays linear/monotone).
  const RING_KEYS = ['cx', 'cy', 'rx', 'ry', 'ridge', 'keel', 'rib', 'scap', 'sq'];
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
    for (const k of ['ridge', 'keel', 'rib', 'scap']) out[k] = Math.max(0, out[k]);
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
   * Lofted sculpted body from a list of rings (V5.1: either +Z or -Z order,
   * optional Catmull-Rom subdivision `subdiv` rows per span).
   * geometry.userData.grid = { stride, rows, axial[] } feeds craggyDisplace().
   */
  function sculptedLoft(rings, radialSegs, capStart, capEnd, subdiv) {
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
    for (let i = 0; i < n; i++) {
      const r = src[i];
      if (i > 0) acc += Math.abs(r.z - src[i - 1].z);
      axial.push(acc);
      for (let j = 0; j <= rs; j++) {
        const t = j / rs;
        const a = t * Math.PI * 2;
        const p = sculptedCross(r, a);
        positions.push(r.cx + p.x, r.cy + p.y, r.z);
        uvs.push(t * 3, (i / (n - 1)) * 3);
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
      uvs.push(0.5, 1);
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
   * The base is sunk below the surface so craggy relief never floats it.
   */
  function addThorn(anchor, pos, normal, height, rake, sweep) {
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
    thornAnchors.push({ anchor, local: new THREE.Matrix4().compose(_thP, _thQ, _thS.set(height, height, height)) });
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

  function sculptedMesh(rings, mat, radialSegs, capStart, capEnd) {
    return new THREE.Mesh(sculptedLoft(rings, radialSegs, capStart, capEnd), mat);
  }

  /**
   * Tapered tube along a CatmullRomCurve3 with per-t radius and optional
   * per-t vertex color (used for ridged horns with crimson tips, fangs, talons).
   */
  function tubeAlongCurve(points, radiusFn, tubularSegs, radialSegs, colorFn, capStart, capEnd) {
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
    for (let i = 0; i <= tub; i++) {
      const t = i / tub;
      // V5.1 — arc-length sampling to match computeFrenetFrames (which is
      // arc-length based); V4's getPoint(t) tilted rings on short thick
      // tubes (fangs) until neighbouring rings folded into inverted faces.
      const P = curve.getPointAt(t);
      if (i > 0) acc += P.distanceTo(prevP);
      prevP.copy(P);
      axial.push(acc);
      const r = radiusFn(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      if (colorFn) colorFn(t, col);
      for (let j = 0; j <= rad; j++) {
        const ang = (j / rad) * Math.PI * 2;
        const cx = Math.cos(ang);
        const sy = Math.sin(ang);
        positions.push(
          P.x + (N.x * cx + B.x * sy) * r,
          P.y + (N.y * cx + B.y * sy) * r,
          P.z + (N.z * cx + B.z * sy) * r
        );
        uvs.push(t * 2, (j / rad) * 2);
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

  /** Curved backward-swept crest blade (flat double-sided ribbon). */
  function crestBlade(len, width, sweep, mat, segs) {
    const seg = segs || 6;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const cy = len * t;
      const cz = -sweep * t * t;                 // backward sweep
      const halfW = width * (1 - t) * (0.4 + 0.6 * (1 - t));
      // 3 columns across width with slight camber
      for (let j = 0; j < 3; j++) {
        const u = j - 1;                          // -1,0,1
        const camber = -0.10 * halfW * (1 - Math.abs(u)) * 0; // flat-ish
        positions.push(u * halfW, cy, cz + camber);
        uvs.push((j / 2), t);
      }
    }
    for (let i = 0; i < seg; i++) {
      for (let j = 0; j < 2; j++) {
        const a = i * 3 + j;
        const b = a + 3;
        // V4 winding audit: flip so the blade front faces +Z (catches the key
        // light); material is DoubleSide either way.
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  /** Curved chevron ventral scute (armored shield shell, double-sided). */
  function scuteGeometry(w, h, len, segsU, segsV) {
    const su = segsU || 6;
    const sv = segsV || 4;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= sv; iv++) {
      const v = iv / sv;
      for (let iu = 0; iu <= su; iu++) {
        const u = iu / su;
        const across = (2 * u - 1);
        const dome = h * Math.cos(across * 1.15) * (1 - 0.35 * v);
        const chevron = h * 0.7 * (1 - Math.abs(across)) * v;  // V pointing backward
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
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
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
  // Shared spine-profile interpolation (for placing scutes / crest)
  // ------------------------------------------------------------------
  function profileAt(rings, z) {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      if (z >= a.z && z <= b.z) {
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

  /** Thin membrane web sail bridging two crest blade bases. */
  function crestWeb(yA, zA, yB, zB, mat) {
    const geo = new THREE.BufferGeometry();
    const midA = yA + (yB - yA) * 0.35;
    const midB = yB + (yA - yB) * 0.35;
    const positions = new Float32Array([
      0, yA, zA,
      0, midA, zA - 0.18,
      0, midB, zB - 0.18,
      0, yB, zB,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  // ------------------------------------------------------------------
  // PHASE 1 — Sculpted torso (~10.92 m): pinched dorsal ridge, broad
  // ribcage, ventral sternum keel, scapulae blended into the loft.
  // ------------------------------------------------------------------
  const torsoRings = [
    { z: TORSO_REAR_Z, cx: 0, cy: BODY_AXIS_Y, rx: 1.45, ry: 1.55, ridge: 0.30, keel: 0.22, rib: 0.08, sq: 1.0 },
    { z: -4.2, cx: 0, cy: BODY_AXIS_Y, rx: 1.85, ry: 1.95, ridge: 0.38, keel: 0.28, rib: 0.14, sq: 1.0 },
    { z: -2.6, cx: 0, cy: BODY_AXIS_Y, rx: 2.15, ry: 2.25, ridge: 0.44, keel: 0.34, rib: 0.20, sq: 0.96 },
    { z: -0.8, cx: 0, cy: BODY_AXIS_Y, rx: 2.42, ry: 2.55, ridge: 0.50, keel: 0.40, rib: 0.26, sq: 0.94 },
    { z: 1.2, cx: 0, cy: BODY_AXIS_Y + 0.1, rx: 2.62, ry: 2.72, ridge: 0.50, keel: 0.46, rib: 0.32, scap: 0.55, sq: 0.92 },
    { z: 3.2, cx: 0, cy: BODY_AXIS_Y + 0.05, rx: 2.35, ry: 2.45, ridge: 0.44, keel: 0.40, rib: 0.26, scap: 0.62, sq: 0.94 },
    // V5.1 — seamless chest-to-neck junction: the withers stay high (dorsal
    // line flows into the neck root skirt instead of dipping under it) and the
    // sternal keel rises through two rounded chest-nose rings tucked beneath
    // the neck — a continuous S-curve with no flat front cap or step.
    { z: 4.6, cx: 0, cy: BODY_AXIS_Y + 0.12, rx: 1.92, ry: 2.12, ridge: 0.36, keel: 0.30, rib: 0.16, scap: 0.42, sq: 0.96 },
    { z: TORSO_FRONT_Z, cx: 0, cy: BODY_AXIS_Y + 0.25, rx: 1.52, ry: 1.85, ridge: 0.26, keel: 0.24, rib: 0.08, scap: 0.20, sq: 1.0 },
    { z: 6.05, cx: 0, cy: BODY_AXIS_Y + 0.45, rx: 1.06, ry: 1.25, ridge: 0.14, keel: 0.14, rib: 0.04, sq: 1.0 },
    { z: 6.45, cx: 0, cy: BODY_AXIS_Y + 0.75, rx: 0.48, ry: 0.55, ridge: 0.05, keel: 0.05, sq: 1.0 },
  ];

  // V5.1 — Catmull-Rom subdivided (x5) 64-sided loft + craggy muscular hide
  const torsoMesh = new THREE.Mesh(
    craggyDisplace(sculptedLoft(torsoRings, 64, true, true, 5), 0.055, 1.1, 0.6),
    matScale
  );
  torsoMesh.name = 'torso';
  torsoGroup.add(torsoMesh);

  // Sculpted pectoral / wing-root muscle bands bridging the sternum keel to
  // the shoulder/humerus so the wing attachment reads powerfully muscled below.
  for (const s of [-1, 1]) {
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.5, BODY_AXIS_Y - 2.35, 2.3),
        new THREE.Vector3(s * 1.2, BODY_AXIS_Y - 0.6, 1.2),
        new THREE.Vector3(s * 1.75, 9.7, -0.4),
      ], (t) => 0.5 * (1 - 0.4 * t) + 0.25 * Math.sin(t * Math.PI), 12, 12, null, true, true),
      matScale
    ));
  }

  // V3 — Layered clavicular pectoral bands (second + third strakes per side)
  // so the chest reads powerfully muscled from below and 3/4 views.
  for (const s of [-1, 1]) {
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.30, BODY_AXIS_Y - 2.05, 3.35),
        new THREE.Vector3(s * 0.95, BODY_AXIS_Y - 0.90, 2.60),
        new THREE.Vector3(s * 1.45, BODY_AXIS_Y + 0.90, 1.40),
      ], (t) => 0.30 * (1 - 0.45 * t) + 0.14 * Math.sin(t * Math.PI), 16, 12, null, true, true),
      matScale
    ));
    torsoGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.55, BODY_AXIS_Y - 2.30, 0.90),
        new THREE.Vector3(s * 1.30, BODY_AXIS_Y - 1.10, 0.20),
        new THREE.Vector3(s * 1.80, BODY_AXIS_Y + 0.40, -0.90),
      ], (t) => 0.24 * (1 - 0.40 * t) + 0.10 * Math.sin(t * Math.PI), 16, 12, null, true, true),
      matScale
    ));
  }

  // V3 — 4 overlapping swept armored scapular osteoderm plates per shoulder,
  // blending the wing root into the back.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = 2.9 - i * 1.25;
      const tr = profileAt(torsoRings, z);
      const topY = tr.cy + tr.ry + tr.ridge * 0.45;
      const plate = new THREE.Mesh(
        scuteGeometry(1.55 - i * 0.16, 0.34 - i * 0.04, 1.75 - i * 0.14, 13, 8),
        matScaleDark
      );
      plate.position.set(s * (1.02 + i * 0.16), topY - 0.08, z);
      plate.rotation.set(-0.05 - i * 0.05, Math.PI - s * 0.16, s * 0.40);
      torsoGroup.add(plate);
    }
  }

  // V3 — 6 subtle curved ribcage / flank muscle ridges per side along the torso.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z0 = 3.6 - i * 1.35;
      const trA = profileAt(torsoRings, z0);
      const trB = profileAt(torsoRings, z0 - 1.15);
      torsoGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * trA.rx * 0.78, BODY_AXIS_Y + 0.90, z0),
          new THREE.Vector3(s * (trA.rx + trB.rx) * 0.52, BODY_AXIS_Y - 0.40, z0 - 0.55),
          new THREE.Vector3(s * trB.rx * 0.70, BODY_AXIS_Y - 1.70, z0 - 1.15),
        ], (t) => 0.13 * (1 - 0.35 * t) + 0.05 * Math.sin(t * Math.PI), 16, 9, null, true, true),
        matScale
      ));
    }
  }

  // 26 overlapping curved chevron ventral scutes (chest -> belly)
  const scuteCount = 26;
  for (let i = 0; i < scuteCount; i++) {
    const z = -5.1 + (i / (scuteCount - 1)) * 10.2;
    const tr = profileAt(torsoRings, z);
    const w = tr.rx * 1.55;
    const scute = new THREE.Mesh(scuteGeometry(w, 0.30, 0.85, 8, 5), matScaleDark);
    scute.position.set(0, tr.cy - tr.ry + 0.16, z - 0.4);
    // V4: flip PI about X so the scute dome (and its outward normals) point
    // DOWN away from the belly instead of into the body cavity.
    scute.rotation.x = Math.PI + (z > 2 ? -0.16 : z < -2 ? 0.12 : 0);
    torsoGroup.add(scute);
  }

  // Continuous serrated dorsal crest on the torso + webbing sails
  const torsoBladeTops = [];
  const torsoBladeCount = 12;
  for (let i = 0; i < torsoBladeCount; i++) {
    const z = -5.1 + (i / (torsoBladeCount - 1)) * 10.2;
    const tr = profileAt(torsoRings, z);
    const topY = tr.cy + tr.ry + tr.ridge * 0.8;
    const h = 0.65 + 0.55 * Math.sin((i / (torsoBladeCount - 1)) * Math.PI);
    const blade = crestBlade(h, 0.24, 0.55, matCrest, 6);
    blade.position.set(0, topY - 0.12, z);
    torsoGroup.add(blade);
    torsoBladeTops.push({ y: topY + h * 0.55, z });
    if (i > 0) {
      const prev = torsoBladeTops[i - 1];
      torsoGroup.add(crestWeb(prev.y, prev.z, topY + h * 0.55, z, matCrest));
    }
  }

  // ------------------------------------------------------------------
  // PHASE 1 — Muscular digitigrade hind legs with sickle talons.
  // Talon arc tips rest exactly on world y = 0 (hip pivot at y = 6.4).
  // ------------------------------------------------------------------
  function buildLeg(side) {
    const pivot = side < 0 ? leftLegPivot : rightLegPivot;
    pivot.position.set(side * 1.55, 6.4, -3.4);

    const hip = new THREE.Vector3(0, 0, 0);
    const knee = new THREE.Vector3(side * 0.35, -2.1, 1.0);
    const ankle = new THREE.Vector3(side * 0.35, -4.5, -0.7);
    const foot = new THREE.Vector3(side * 0.35, -5.85, 0.25);

    // Sculpted haunch (thigh) with muscle bulge (V5.1: denser + craggy hide)
    const haunchMid = hip.clone().lerp(knee, 0.45);
    haunchMid.x += side * 0.18;
    const thighR = (t) => 0.92 * (1 - 0.42 * t) + 0.22 * Math.sin(t * Math.PI);
    pivot.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve([hip, haunchMid, knee], thighR, 28, 24, null, true, true), 0.032, 2.0, 0.6),
      matScale
    ));
    // Calf + Achilles tendon ridge
    const calfMid = knee.clone().lerp(ankle, 0.38);
    calfMid.z -= 0.22;
    const calfR = (t) => 0.5 * (1 - 0.45 * t) + 0.20 * Math.sin(t * Math.PI * 0.9);
    pivot.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve([knee, calfMid, ankle], calfR, 24, 20, null, true, true), 0.024, 2.2, 0.6),
      matScale
    ));

    // V5.1 — dermal spurs swept back along the haunch, shin and knee
    thornsAlongCurve(pivot, [hip, haunchMid, knee], thighR, 0.20, 0.86, 12,
      [new THREE.Vector3(side * 0.75, 0.25, -0.62), new THREE.Vector3(side * 0.35, 0.60, -0.72)],
      (t, k) => (0.36 - 0.12 * t) * (0.85 + 0.3 * hash01(k * 3.1 + side * 17)), 0.80);
    thornsAlongCurve(pivot, [knee, calfMid, ankle], calfR, 0.14, 0.84, 8,
      [new THREE.Vector3(side * 0.55, 0.0, -0.85), new THREE.Vector3(side * 0.85, 0.0, -0.45)],
      (t, k) => (0.26 - 0.10 * t) * (0.85 + 0.3 * hash01(k * 5.7 + side * 29)), 0.85);
    for (let k = 0; k < 5; k++) {
      const kd = [
        new THREE.Vector3(side * 0.60, 0.35, 0.70), new THREE.Vector3(side * 0.90, 0.10, 0.40),
        new THREE.Vector3(side * 0.30, 0.60, 0.75), new THREE.Vector3(side * 0.80, -0.20, 0.55),
        new THREE.Vector3(side * 0.50, 0.20, 0.85),
      ][k].normalize();
      addThorn(pivot, knee.clone().addScaledVector(kd, 0.50), kd, 0.22 + 0.10 * hash01(k + side * 41), 0.90);
    }
    const achilles = hip.clone();
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([
        knee.clone().add(new THREE.Vector3(0, 0, -0.28)),
        ankle.clone().lerp(knee, 0.5).add(new THREE.Vector3(0, 0, -0.30)),
        ankle.clone().add(new THREE.Vector3(0, 0.1, -0.18)),
      ], (t) => 0.14 * (1 - 0.6 * t) + 0.03, 10, 10, null, true, true),
      matScaleDark
    ));
    // Ankle -> metatarsal
    pivot.add(new THREE.Mesh(
      tubeAlongCurve([ankle, ankle.clone().lerp(foot, 0.5), foot], (t) => 0.30 * (1 - 0.25 * t), 10, 10, null, true, true),
      matScaleDark
    ));

    // Armored knee + shin osteoderm scales
    for (let i = 0; i < 3; i++) {
      const p = knee.clone().lerp(ankle, 0.15 + i * 0.22);
      p.x += side * 0.34;
      p.z -= 0.1;
      pivot.add(spike(p, new THREE.Vector3(side * 0.8, 0.25, -0.5), 0.10, 0.34 - i * 0.06, matAccent, 6));
    }
    const kneeSpur = spike(knee.clone().add(new THREE.Vector3(0, 0.1, -0.3)), new THREE.Vector3(0, 0.4, -1), 0.12, 0.5, matAccent, 6);
    pivot.add(kneeSpur);

    // V3 — Overlapping armored thigh scale plates along the front of the haunch.
    for (let i = 0; i < 3; i++) {
      const p = hip.clone().lerp(knee, 0.22 + i * 0.26);
      p.z += 0.58 - i * 0.06;
      p.x += side * 0.08;
      const plate = new THREE.Mesh(scuteGeometry(0.80 - i * 0.10, 0.15, 0.75 - i * 0.09, 10, 6), matScaleDark);
      plate.position.copy(p);
      plate.rotation.set(1.22 + i * 0.08, 0, -side * 0.16);
      pivot.add(plate);
    }
    // V3 — Overlapping armored shin scale plates along the front of the lower leg.
    for (let i = 0; i < 3; i++) {
      const p = knee.clone().lerp(ankle, 0.16 + i * 0.24);
      p.y -= 0.16;
      p.z += 0.40 - i * 0.05;
      const plate = new THREE.Mesh(scuteGeometry(0.62 - i * 0.08, 0.12, 0.58 - i * 0.07, 10, 6), matScaleDark);
      plate.position.copy(p);
      plate.rotation.set(2.05 + i * 0.10, 0, -side * 0.12);
      pivot.add(plate);
    }
    // V3 — Subtle ankle tendon ridges across the front of the ankle joint.
    for (let i = 0; i < 2; i++) {
      pivot.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(side * 0.10, -4.30 - i * 0.22, -0.42),
          new THREE.Vector3(side * 0.35, -4.38 - i * 0.22, -0.28),
          new THREE.Vector3(side * 0.60, -4.30 - i * 0.22, -0.42),
        ], () => 0.05, 8, 6, null, true, true),
        matScaleDark
      ));
    }

    // Articulated 3-joint toes + curved sickle talons (razor tip at y = 0)
    const talonY = -6.4; // world y = 0
    const toes = [
      { dir: new THREE.Vector3(side * 0.55, 0, 1.05), len: 1.0, tipY: talonY },
      { dir: new THREE.Vector3(side * 0.05, 0, 1.15), len: 1.1, tipY: talonY },
      { dir: new THREE.Vector3(side * -0.45, 0, 1.0), len: 0.95, tipY: talonY },
      { dir: new THREE.Vector3(side * 0.25, 0, -0.8), len: 0.7, tipY: talonY + 0.2 }, // rear dewclaw (raised)
    ];
    for (const toe of toes) {
      const base = foot.clone();
      const d = toe.dir.clone().normalize();
      const j1 = base.clone().addScaledVector(d, toe.len * 0.38);
      j1.y -= 0.12;
      const j2 = j1.clone().addScaledVector(d, toe.len * 0.36);
      j2.y -= 0.22;
      const knuckle = j2.clone().addScaledVector(d, toe.len * 0.26);
      knuckle.y = toe.tipY + 0.34;
      pivot.add(new THREE.Mesh(tubeAlongCurve([base, j1], (t) => 0.17 - 0.04 * t, 6, 8, null, true, true), matScaleDark));
      pivot.add(new THREE.Mesh(tubeAlongCurve([j1, j2], (t) => 0.13 - 0.03 * t, 6, 8, null, true, true), matScaleDark));
      pivot.add(new THREE.Mesh(tubeAlongCurve([j2, knuckle], (t) => 0.10 - 0.02 * t, 6, 8, null, true, true), matScaleDark));
      // Curved sickle talon: arcs down then hooks back to a razor point at y = tipY
      const kx = knuckle.x;
      const kz = knuckle.z;
      // V4 — keratin claw-sheath collar at the talon base
      const sheath = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.155, 0.24, 10, 1, true),
        matKeratin
      );
      sheath.position.set(kx, knuckle.y + 0.02, kz + 0.02);
      sheath.rotation.x = -0.25;
      pivot.add(sheath);
      pivot.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(kx, knuckle.y + 0.006, kz),
          new THREE.Vector3(kx, knuckle.y - 0.154, kz + 0.16),
          new THREE.Vector3(kx, toe.tipY + 0.126, kz + 0.24),
          new THREE.Vector3(kx, toe.tipY + 0.036, kz + 0.20),
          new THREE.Vector3(kx, toe.tipY + 0.006, kz + 0.14),
        ], (t) => 0.105 * Math.pow(1 - t, 0.9) + 0.003, 16, 10, null, true, true),
        matClaw
      ));
    }
    // V4 — sculpted plantar foot-pad cushions under the toe bases
    for (let i = 0; i < 3; i++) {
      const toe = toes[i];
      const d = toe.dir.clone().normalize();
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), matScaleDark);
      pad.position.copy(foot).addScaledVector(d, 0.28);
      pad.position.y = -6.30;
      pad.scale.set(1.0, 0.45, 1.35);
      pivot.add(pad);
    }
    return pivot;
  }
  buildLeg(-1);
  buildLeg(1);

  // ------------------------------------------------------------------
  // PHASE 1 — Articulated tail (~18.06 m, 10 segments) with flared
  // armored collars (no visible seams) + continuous crest + sails.
  // ------------------------------------------------------------------
  const tailSegments = [];
  const tailRingSets = []; // V5.1 — per-segment rings for thorn seating
  const tailLengths = [2.6, 2.4, 2.2, 2.0, 1.9, 1.8, 1.7, 1.5, 1.2, 0.76];
  tailRoot.position.set(0, BODY_AXIS_Y - 0.25, TORSO_REAR_Z);
  {
    let parent = tailRoot;
    let r0 = 1.35;
    const tailRadii = [];
    for (let i = 0; i < tailLengths.length; i++) {
      const t = i / (tailLengths.length - 1);
      const r = Math.max(0.07, r0 * (1 - t * 0.94));
      const rNext = Math.max(0.06, r0 * (1 - ((i + 1) / (tailLengths.length - 1)) * 0.94));
      tailRadii.push(r);
      const seg = new THREE.Group();
      seg.name = 'tailSegment' + i;
      if (i === 0) tailRoot.add(seg);
      else { seg.position.set(0, 0, -tailLengths[i - 1]); parent.add(seg); }
      parent = seg;
      tailSegments.push(seg);

      const len = tailLengths[i];
      const ridge = 0.30 * (1 - t * 0.7);
      const rings = [
        { z: 0.16, cx: 0, cy: 0, rx: r * 1.14, ry: r * 1.14, ridge: ridge * 0.6, keel: 0.10 * (1 - t), rib: 0.05, sq: 1.0 },  // flared collar overlap
        { z: 0.0, cx: 0, cy: 0, rx: r, ry: r, ridge, keel: 0.14 * (1 - t), rib: 0.08, sq: 1.0 },
        { z: -len * 0.5, cx: 0, cy: 0, rx: (r + rNext) / 2, ry: (r + rNext) / 2, ridge: ridge * 0.8, keel: 0.10 * (1 - t), rib: 0.06, sq: 1.0 },
        { z: -len, cx: 0, cy: 0, rx: rNext, ry: rNext, ridge: ridge * 0.5, keel: 0.06 * (1 - t), rib: 0.04, sq: 1.0 },
      ];
      tailRingSets.push(rings);
      // V5.1 — subdivided -Z loft (winding now outward) + seam-faded crags;
      // amplitude scales with the radius so the whip tip stays clean.
      seg.add(new THREE.Mesh(
        craggyDisplace(sculptedLoft(rings, 28, false, false, 3), 0.034 * Math.min(1, r / 0.6), 1.7, 0.6),
        matScale
      ));

      // crest blades + webbing along this segment
      const bladeCount = 3;
      const tops = [];
      for (let b = 0; b < bladeCount; b++) {
        const bz = -len * (0.18 + b * 0.30);
        const br = r + (rNext - r) * (0.18 + b * 0.30);
        const topY = br + ridge * 0.7;
        const h = (0.55 * (1 - t * 0.65)) * (1 - b * 0.18);
        const blade = crestBlade(h, 0.16 * (1 - t * 0.5), 0.4, matCrest, 5);
        blade.position.set(0, topY - 0.08, bz);
        seg.add(blade);
        tops.push({ y: topY + h * 0.55, z: bz });
      }
      for (let b = 1; b < tops.length; b++) {
        seg.add(crestWeb(tops[b - 1].y, tops[b - 1].z, tops[b].y, tops[b].z, matCrest));
      }
    }
    // Tail spade at the whip tip
    const spade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.4, 8), matAccent);
    spade.rotation.x = -Math.PI / 2;
    spade.position.set(0, 0, -tailLengths[tailLengths.length - 1] * 0.5 - 0.35);
    tailSegments[tailSegments.length - 1].add(spade);
  }
  // ------------------------------------------------------------------
  // PHASE 2 — Articulated neck (~9.24 m, 6 segments) with flared collars,
  // continuous crest blades + webbing, ventral throat scutes.
  // ------------------------------------------------------------------
  const NECK_SEGMENTS = 6;
  const NECK_LENGTH = 9.24;
  const neckSegLen = NECK_LENGTH / NECK_SEGMENTS;
  const neckSegments = [];
  const neckRingSets = []; // V5.1 — per-segment rings for thorn seating
  const neckRadii = [1.30, 1.18, 1.06, 0.95, 0.85, 0.76, 0.70];

  neckRoot.position.set(0, 9.0, 4.7);
  {
    let parent = neckRoot;
    for (let i = 0; i < NECK_SEGMENTS; i++) {
      const seg = new THREE.Group();
      seg.name = 'neckSegment' + i;
      seg.position.set(0, 0, i === 0 ? 0 : neckSegLen);
      parent.add(seg);
      parent = seg;
      neckSegments.push(seg);

      const rBase = neckRadii[i];
      const rTip = neckRadii[i + 1];
      const ridge = 0.30 - i * 0.03;
      const rings = [
        ...(i === 0 ? [
          // V5.1 — telescoping root skirt (0.62 m) buried INSIDE the torso:
          // its rear ring sits ~0.12 m under the withers, so side and 3/4
          // views show no step, seam line or pinch even when the neck pitches
          // up in roar/fly (the skirt rotates deeper into the chest).
          { z: -0.62, cx: 0, cy: -0.45, rx: 1.58, ry: 1.45, ridge: 0.20, keel: 0.10, rib: 0.06, sq: 1.0 },
          { z: -0.31, cx: 0, cy: -0.20, rx: 1.42, ry: 1.38, ridge: 0.26, keel: 0.12, rib: 0.08, sq: 1.0 },
        ] : [
          { z: -0.18, cx: 0, cy: 0, rx: rBase * 1.12, ry: rBase * 1.12, ridge: ridge * 0.5, keel: 0.10, rib: 0.06, sq: 1.0 }, // collar overlaps BACKWARD over previous segment
        ]),
        { z: 0.0, cx: 0, cy: 0, rx: rBase, ry: rBase, ridge, keel: 0.14, rib: 0.10, sq: 1.0 },
        { z: neckSegLen * 0.5, cx: 0, cy: 0, rx: (rBase + rTip) / 2, ry: (rBase + rTip) / 2, ridge: ridge * 0.85, keel: 0.12, rib: 0.08, sq: 1.0 },
        { z: neckSegLen, cx: 0, cy: 0, rx: rTip, ry: rTip, ridge: ridge * 0.7, keel: 0.10, rib: 0.06, sq: 1.0 },
      ];
      neckRingSets.push(rings);
      // V5.1 — subdivided loft + craggy hide; zero displacement on the whole
      // root skirt (fadeStartOffset) and at both collar ends.
      seg.add(new THREE.Mesh(
        craggyDisplace(sculptedLoft(rings, 32, false, false, 3), 0.038, 1.5, 0.6, i === 0 ? 0.62 : 0),
        matScale
      ));

      // crest blades + webbing (neck region webbing)
      const tops = [];
      for (let b = 0; b < 4; b++) {
        const bz = neckSegLen * (0.12 + b * 0.26);
        const br = rBase + (rTip - rBase) * (0.12 + b * 0.26);
        const topY = br + ridge * 0.7;
        const h = 0.5 - b * 0.05;
        const blade = crestBlade(h, 0.16, 0.42, matCrest, 5);
        blade.position.set(0, topY - 0.06, bz);
        seg.add(blade);
        tops.push({ y: topY + h * 0.55, z: bz });
      }
      for (let b = 1; b < tops.length; b++) {
        seg.add(crestWeb(tops[b - 1].y, tops[b - 1].z, tops[b].y, tops[b].z, matCrest));
      }
      // ventral throat scute
      const scute = new THREE.Mesh(scuteGeometry(rBase * 1.2, 0.16, neckSegLen * 0.8, 5, 3), matScaleDark);
      scute.position.set(0, -(rBase + rTip) / 2 - 0.06, neckSegLen * 0.15);
      scute.rotation.x = Math.PI; // flip so dome faces down
      seg.add(scute);

      // V3 — Lateral muscular tendon cords along both sides of the segment.
      for (const s of [-1, 1]) {
        seg.add(new THREE.Mesh(
          tubeAlongCurve([
            new THREE.Vector3(s * rBase * 0.86, 0.18, 0.12),
            new THREE.Vector3(s * (rBase + rTip) * 0.50, 0.06, neckSegLen * 0.50),
            new THREE.Vector3(s * rTip * 0.86, -0.04, neckSegLen - 0.12),
          ], (t) => 0.115 * (1 - 0.30 * t) + 0.035 * Math.sin(t * Math.PI), 12, 9, null, true, true),
          matScale
        ));
      }
      // V3 — Staggered lateral defensive spikes flanking the crimson dorsal crest.
      for (const s of [-1, 1]) {
        for (let b = 0; b < 3; b++) {
          const bz = neckSegLen * (0.26 + b * 0.26);
          const br = rBase + (rTip - rBase) * (0.26 + b * 0.26);
          seg.add(spike(
            new THREE.Vector3(s * br * 0.72, br * 0.62, bz),
            new THREE.Vector3(s * 0.88, 0.48, -0.18),
            0.065, 0.30 - i * 0.025 - b * 0.03, matScaleDark, 6
          ));
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // PHASE 2 — Fierce angular Valyrian skull (Pixomondo blueprint).
  // ------------------------------------------------------------------
  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0, neckSegLen);
  neckSegments[NECK_SEGMENTS - 1].add(headGroup);
  headGroup.rotation.x = 0.12;

  const skullRings = [
    { z: -0.55, cx: 0, cy: 0.05, rx: 0.72, ry: 0.62, ridge: 0.16, keel: 0.06, sq: 1.0 },
    { z: 0.25, cx: 0, cy: 0.10, rx: 1.02, ry: 0.86, ridge: 0.24, keel: 0.10, rib: 0.06, sq: 0.84 },
    { z: 1.05, cx: 0, cy: 0.08, rx: 0.98, ry: 0.80, ridge: 0.26, keel: 0.12, rib: 0.08, sq: 0.80 },
    { z: 1.95, cx: 0, cy: 0.00, rx: 0.78, ry: 0.62, ridge: 0.20, keel: 0.10, rib: 0.10, sq: 0.82 },
    { z: 2.85, cx: 0, cy: -0.06, rx: 0.60, ry: 0.48, ridge: 0.16, keel: 0.08, rib: 0.16, sq: 0.86 }, // flared nasal bridge
    { z: 3.65, cx: 0, cy: -0.10, rx: 0.46, ry: 0.38, ridge: 0.12, keel: 0.06, rib: 0.12, sq: 0.92 },
    { z: 4.05, cx: 0, cy: -0.13, rx: 0.36, ry: 0.30, ridge: 0.08, keel: 0.05, sq: 0.96 },
    { z: 4.20, cx: 0, cy: -0.18, rx: 0.30, ry: 0.24, ridge: 0.05, keel: 0.04, sq: 1.0 },            // overhang hook base
  ];
  const skull = sculptedMesh(skullRings, matScale, 36, true, true);
  skull.name = 'skull';
  headGroup.add(skull);

  // Hooked overhanging upper snout tip
  headGroup.add(new THREE.Mesh(
    tubeAlongCurve([
      new THREE.Vector3(0, 0.02, 4.05),
      new THREE.Vector3(0, -0.06, 4.30),
      new THREE.Vector3(0, -0.26, 4.34),
      new THREE.Vector3(0, -0.40, 4.20),
    ], (t) => 0.16 * Math.pow(1 - t, 0.9) + 0.01, 10, 8, null, true, true),
    matScaleDark
  ));

  // Nostril ridges + nostril openings on the flared nasal bridge
  for (const s of [-1, 1]) {
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.20, 0.20, 3.30),
        new THREE.Vector3(s * 0.22, 0.24, 3.70),
        new THREE.Vector3(s * 0.18, 0.22, 4.00),
      ], (t) => 0.07 * (1 - 0.4 * t) + 0.01, 8, 6, null, true, true),
      matScaleDark
    ));
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), matMouth);
    nostril.position.set(s * 0.19, 0.20, 3.92);
    headGroup.add(nostril);
  }

  // Sharp swept zygomatic cheek bones
  for (const s of [-1, 1]) {
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.80, 0.05, 1.45),
        new THREE.Vector3(s * 1.15, -0.15, 0.70),
        new THREE.Vector3(s * 1.45, -0.45, -0.30),
        new THREE.Vector3(s * 1.55, -0.62, -1.10),
      ], (t) => 0.17 * Math.pow(1 - t, 0.85) + 0.015, 12, 8, null, true, true),
      matScaleDark
    ));
  }

  // Recessed eye sockets + layered armored eyelids + molten slit-pupil eyes
  const eyeMeshes = [];
  for (const s of [-1, 1]) {
    const ex = s * 0.80;
    // recessed dark socket behind the eye
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), matMouth);
    socket.position.set(s * 0.68, 0.35, 1.30);
    headGroup.add(socket);
    // glowing molten eye with vertical slit pupil (CanvasTexture, no box pupils)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), matEye);
    eye.position.set(ex, 0.36, 1.32);
    // Rotate outward so the CanvasTexture slit pupils read forward-outward
    // like a predatory dragon from front AND 3/4 side views.
    eye.rotation.y = s * 0.48;
    headGroup.add(eye);
    eyeMeshes.push(eye);
    // V4 — wet glossy corneal glass dome over the fiery slit eye
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), matCornea);
    cornea.position.copy(eye.position);
    cornea.rotation.copy(eye.rotation);
    headGroup.add(cornea);
    // layered armored eyelids (upper + lower, two layers each)
    for (let layer = 0; layer < 2; layer++) {
      const off = 0.05 + layer * 0.05;
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * (0.62 - layer * 0.03), 0.52 + off, 1.12),
          new THREE.Vector3(s * (0.80 + off * 0.4), 0.58 + off, 1.32),
          new THREE.Vector3(s * (0.94 + layer * 0.02), 0.50 + off, 1.52),
        ], (t) => 0.05 - layer * 0.012 + 0.01, 8, 6, null, true, true),
        matScaleDark
      ));
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * (0.62 - layer * 0.03), 0.20 - off * 0.6, 1.14),
          new THREE.Vector3(s * (0.80 + off * 0.4), 0.14 - off * 0.6, 1.32),
          new THREE.Vector3(s * (0.94 + layer * 0.02), 0.20 - off * 0.6, 1.50),
        ], (t) => 0.045 - layer * 0.010 + 0.008, 8, 6, null, true, true),
        matScaleDark
      ));
    }
  }

  // Curved horns with carved transverse growth ridges + crimson tips
  function hornColor(t, col) {
    const dark = new THREE.Color(0x1c1a1a);
    const crimson = new THREE.Color(0x8a1c1c);
    const k = THREE.MathUtils.smoothstep(t, 0.70, 0.95);
    col.copy(dark).lerp(crimson, k);
  }
  function ridgeRadius(base) {
    return (t) => base * Math.pow(1 - t, 0.8) * (1 + 0.14 * Math.sin(t * 40));
  }
  for (const s of [-1, 1]) {
    // primary massive swept-back horn
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.50, 0.80, 0.30),
        new THREE.Vector3(s * 0.75, 1.15, -0.50),
        new THREE.Vector3(s * 0.92, 1.35, -1.40),
        new THREE.Vector3(s * 1.02, 1.42, -2.30),
      ], ridgeRadius(0.24), 40, 12, hornColor, true, true),
      matHorn
    ));
    // secondary upper horn
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.28, 0.92, 0.62),
        new THREE.Vector3(s * 0.40, 1.10, 0.00),
        new THREE.Vector3(s * 0.48, 1.18, -0.65),
      ], ridgeRadius(0.13), 26, 10, hornColor, true, true),
      matHorn
    ));
    // 8 swept cheek/jaw frill hornlets per side
    for (let i = 0; i < 8; i++) {
      const bx = s * (0.86 - i * 0.02);
      const by = 0.05 - i * 0.13;
      const bz = 1.45 - i * 0.30;
      const len = 0.55 - i * 0.035;
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(bx, by, bz),
          new THREE.Vector3(bx + s * len * 0.5, by - len * 0.25, bz - len * 0.45),
          new THREE.Vector3(bx + s * len * 0.85, by - len * 0.45, bz - len * 0.95),
        ], ridgeRadius(0.06), 12, 8, hornColor, true, true),
        matHorn
      ));
    }
  }

  // V3 — Paired staggered triangular osteoderm armor bosses along the snout
  // bridge and forehead + sharp brow-ridge hornlets above the armored eyelids.
  {
    // snout bridge: 5 staggered bosses per side following the skull top line
    const bridgeZ = [2.70, 3.05, 3.40, 3.70, 3.95];
    const bridgeY = [0.44, 0.40, 0.34, 0.27, 0.20];
    // forehead: 4 staggered bosses per side
    const foreZ = [0.55, 1.00, 1.50, 2.00];
    const foreY = [0.93, 0.88, 0.78, 0.66];
    for (const s of [-1, 1]) {
      for (let i = 0; i < bridgeZ.length; i++) {
        headGroup.add(spike(
          new THREE.Vector3(s * (0.08 + (i % 2) * 0.14), bridgeY[i] - 0.03, bridgeZ[i]),
          new THREE.Vector3(s * 0.10, 1, -0.25),
          0.09, 0.16, matScaleDark, 3
        ));
      }
      for (let i = 0; i < foreZ.length; i++) {
        headGroup.add(spike(
          new THREE.Vector3(s * (0.14 + (i % 2) * 0.16), foreY[i] - 0.03, foreZ[i]),
          new THREE.Vector3(s * 0.10, 1, -0.20),
          0.10, 0.18, matScaleDark, 3
        ));
      }
      // sharp brow-ridge hornlets above the recessed armored eyelids
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * 0.70, 0.62, 1.10),
          new THREE.Vector3(s * 0.82, 0.82, 0.82),
          new THREE.Vector3(s * 0.90, 0.92, 0.52),
        ], ridgeRadius(0.075), 10, 8, hornColor, true, true),
        matHorn
      ));
      headGroup.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * 0.92, 0.56, 1.42),
          new THREE.Vector3(s * 1.02, 0.72, 1.20),
          new THREE.Vector3(s * 1.08, 0.80, 0.96),
        ], ridgeRadius(0.055), 10, 8, hornColor, true, true),
        matHorn
      ));
    }
  }

  // Curved interlocking fangs — upper skull (canines + serrated mid/rear)
  function fang(base, dirDown, len, r) {
    return new THREE.Mesh(
      tubeAlongCurve([
        base,
        base.clone().add(new THREE.Vector3(0, -len * 0.45, dirDown * 0.10)),
        base.clone().add(new THREE.Vector3(0, -len * 0.8, dirDown * 0.16)),
        base.clone().add(new THREE.Vector3(0, -len, dirDown * 0.10)),
      ], (t) => r * Math.pow(1 - t, 0.85) + 0.006, 12, 8, null, true, true),
      matTooth
    );
  }
  for (const s of [-1, 1]) {
    // prominent curved front canines + secondary canine
    headGroup.add(fang(new THREE.Vector3(s * 0.30, -0.30, 3.55), 1, 0.55, 0.085));
    headGroup.add(fang(new THREE.Vector3(s * 0.42, -0.26, 3.10), 1, 0.42, 0.07));
    // V4: 8 varied serrated mid teeth (interlocking row, alternating lengths)
    for (let i = 0; i < 8; i++) {
      const z = 0.85 + i * 0.30;
      const x = 0.80 - i * 0.055;
      const len = 0.30 - i * 0.022 + (i % 2) * 0.03;
      headGroup.add(fang(new THREE.Vector3(s * x, -0.52 + i * 0.022, z), 1, len, 0.052 - i * 0.002));
    }
    // V4: 3 small rear molars seating into the pharynx mouth corner
    for (let i = 0; i < 3; i++) {
      headGroup.add(fang(new THREE.Vector3(s * (0.52 - i * 0.06), -0.44 + i * 0.02, 0.40 - i * 0.26), 1, 0.14, 0.035));
    }
  }

  // V3 — Sculpted gum / lip ridges framing the roots of the upper fangs so
  // the teeth emerge cleanly from fleshy gums.
  for (const s of [-1, 1]) {
    headGroup.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.80, -0.44, 1.30),
        new THREE.Vector3(s * 0.66, -0.42, 2.10),
        new THREE.Vector3(s * 0.52, -0.38, 2.85),
        new THREE.Vector3(s * 0.36, -0.28, 3.55),
      ], (t) => 0.085 * (1 - 0.45 * t) + 0.02, 16, 10, null, true, true),
      matGum
    ));
  }

  // Sculpted curved inner upper-jaw lining (roof of mouth), no boxes
  const palateRings = [
    { z: 0.4, cx: 0, cy: -0.45, rx: 0.75, ry: 0.14, sq: 1.0 },
    { z: 1.4, cx: 0, cy: -0.52, rx: 0.70, ry: 0.13, sq: 1.0 },
    { z: 2.4, cx: 0, cy: -0.54, rx: 0.55, ry: 0.12, sq: 1.0 },
    { z: 3.2, cx: 0, cy: -0.50, rx: 0.40, ry: 0.10, sq: 1.0 },
    { z: 3.8, cx: 0, cy: -0.44, rx: 0.26, ry: 0.08, sq: 1.0 },
  ];
  const palate = sculptedMesh(palateRings, matMouth, 16, false, false);
  palate.name = 'palateLining';
  headGroup.add(palate);

  // Articulated lower jaw (hinge at rear; opens up to ~50 deg)
  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';
  jawPivot.position.set(0, -0.92, 0.10);
  headGroup.add(jawPivot);

  const jawRings = [
    { z: -0.15, cx: 0, cy: 0, rx: 0.60, ry: 0.30, keel: 0.06, sq: 0.9 },
    { z: 0.60, cx: 0, cy: -0.02, rx: 0.66, ry: 0.28, keel: 0.06, sq: 0.88 },
    { z: 1.50, cx: 0, cy: -0.04, rx: 0.56, ry: 0.24, keel: 0.05, sq: 0.88 },
    { z: 2.40, cx: 0, cy: -0.05, rx: 0.44, ry: 0.20, keel: 0.04, sq: 0.9 },
    { z: 3.10, cx: 0, cy: -0.05, rx: 0.32, ry: 0.16, keel: 0.03, sq: 0.92 },
    { z: 3.55, cx: 0, cy: -0.05, rx: 0.22, ry: 0.12, keel: 0.02, sq: 0.95 },
  ];
  const jaw = sculptedMesh(jawRings, matScale, 26, true, true);
  jaw.name = 'jaw';
  jawPivot.add(jaw);

  // Lower curved fangs (pointing up) + V4 expanded interlocking lower rows
  for (const s of [-1, 1]) {
    // prominent curved front lower canine
    jawPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.26, 0.16, 3.05),
        new THREE.Vector3(s * 0.26, 0.40, 3.12),
        new THREE.Vector3(s * 0.24, 0.58, 3.06),
        new THREE.Vector3(s * 0.22, 0.68, 2.98),
      ], (t) => 0.07 * Math.pow(1 - t, 0.85) + 0.006, 12, 8, null, true, true),
      matTooth
    ));
    // V4: 8 varied interlocking lower mid teeth
    for (let i = 0; i < 8; i++) {
      const z = 0.95 + i * 0.28;
      const x = 0.52 - i * 0.035;
      const len = 0.26 - i * 0.018 + (i % 2) * 0.025;
      jawPivot.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * x, 0.16, z),
          new THREE.Vector3(s * x, 0.16 + len * 0.55, z + 0.05),
          new THREE.Vector3(s * x, 0.16 + len, z + 0.03),
        ], (t) => 0.048 * Math.pow(1 - t, 0.85) + 0.005, 10, 7, null, true, true),
        matTooth
      ));
    }
    // V4: 3 small rear molars
    for (let i = 0; i < 3; i++) {
      jawPivot.add(new THREE.Mesh(
        tubeAlongCurve([
          new THREE.Vector3(s * (0.40 - i * 0.05), 0.14, 0.55 - i * 0.25),
          new THREE.Vector3(s * (0.40 - i * 0.05), 0.24, 0.58 - i * 0.25),
        ], (t) => 0.032 * (1 - t) + 0.004, 6, 6, null, true, true),
        matTooth
      ));
    }
  }
  // V3 — Gum / lip ridge framing the roots of the lower fangs (jaw-local).
  for (const s of [-1, 1]) {
    jawPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(s * 0.50, 0.12, 0.90),
        new THREE.Vector3(s * 0.42, 0.13, 1.70),
        new THREE.Vector3(s * 0.33, 0.14, 2.45),
        new THREE.Vector3(s * 0.26, 0.15, 3.05),
      ], (t) => 0.075 * (1 - 0.45 * t) + 0.018, 16, 10, null, true, true),
      matGum
    ));
  }

  // Sculpted curved inner lower-jaw lining + forked muscular tongue (no boxes)
  const jawLiningRings = [
    { z: 0.3, cx: 0, cy: 0.22, rx: 0.55, ry: 0.10, sq: 1.0 },
    { z: 1.2, cx: 0, cy: 0.24, rx: 0.50, ry: 0.10, sq: 1.0 },
    { z: 2.1, cx: 0, cy: 0.22, rx: 0.40, ry: 0.09, sq: 1.0 },
    { z: 2.9, cx: 0, cy: 0.18, rx: 0.30, ry: 0.08, sq: 1.0 },
    { z: 3.4, cx: 0, cy: 0.14, rx: 0.20, ry: 0.06, sq: 1.0 },
  ];
  const jawFloor = sculptedMesh(jawLiningRings, matMouth, 16, false, false);
  jawFloor.name = 'jawLining';
  jawPivot.add(jawFloor);

  // Forked muscular tongue: two curved tapered tubes splitting at the tip
  for (const s of [-1, 1]) {
    jawPivot.add(new THREE.Mesh(
      tubeAlongCurve([
        new THREE.Vector3(0, 0.05, 0.5),
        new THREE.Vector3(s * 0.06, 0.10, 1.3),
        new THREE.Vector3(s * 0.12, 0.16, 2.1),
        new THREE.Vector3(s * 0.16, 0.26, 2.6),
      ], (t) => 0.16 * Math.pow(1 - t, 0.7) + 0.015, 10, 8, null, true, true),
      matMouth
    ));
  }

  // V4 — Live-deforming buccal cheek muscle webs (13x11 striated dark-crimson
  // grids) stretching between the maxilla rim and jawPivot EVERY frame, so
  // there is ZERO hollow gap even at the 50° open roar.
  const CHEW_COLS = 13;
  const CHEW_ROWS = 11;
  const cheekWebs = [];
  {
    const matCheek = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.70,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const idx = [];
    for (let r = 0; r < CHEW_ROWS - 1; r++) {
      for (let c = 0; c < CHEW_COLS - 1; c++) {
        const a = r * CHEW_COLS + c;
        const b = a + CHEW_COLS;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const cA = new THREE.Color(0x571616);
    const cB = new THREE.Color(0x3a0d0d);
    const tmpC = new THREE.Color();
    for (const s of [-1, 1]) {
      const maxA = [];
      const jawB = [];
      for (let c = 0; c < CHEW_COLS; c++) {
        const t = c / (CHEW_COLS - 1);
        // maxilla (upper lip rim) in head space
        maxA.push(new THREE.Vector3(s * (0.66 - t * 0.34), -0.38 + t * 0.08, 0.45 + t * 2.90));
        // jaw rim in jawPivot-local space (follows the hinge every frame)
        jawB.push(new THREE.Vector3(s * (0.60 - t * 0.34), 0.10, 0.35 + t * 2.85));
      }
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(CHEW_COLS * CHEW_ROWS * 3);
      const col = new Float32Array(CHEW_COLS * CHEW_ROWS * 3);
      const uv = new Float32Array(CHEW_COLS * CHEW_ROWS * 2);
      for (let r = 0; r < CHEW_ROWS; r++) {
        for (let c = 0; c < CHEW_COLS; c++) {
          const vi = r * CHEW_COLS + c;
          tmpC.copy(c % 2 === 0 ? cA : cB).multiplyScalar(1 - 0.30 * (r / (CHEW_ROWS - 1)));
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
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, matCheek);
      mesh.name = (s < 0 ? 'left' : 'right') + 'CheekWeb';
      mesh.frustumCulled = false;
      headGroup.add(mesh);
      cheekWebs.push({ s, mesh, geo, pos, maxA, jawB });
    }
  }

  // V4 — 5 subtle translucent saliva strands between the canines ONLY, shown
  // while the jaw is wide open (jawPivot.rotation.x > 0.25).
  const salivaStrands = [];
  {
    const upAnchors = [
      new THREE.Vector3(-0.30, -0.32, 3.52),
      new THREE.Vector3(0.30, -0.32, 3.52),
      new THREE.Vector3(-0.42, -0.28, 3.07),
      new THREE.Vector3(0.42, -0.28, 3.07),
      new THREE.Vector3(0.00, -0.36, 3.30),
    ];
    const loAnchors = [
      new THREE.Vector3(-0.26, 0.62, 3.00),
      new THREE.Vector3(0.26, 0.62, 3.00),
      new THREE.Vector3(-0.30, 0.42, 2.95),
      new THREE.Vector3(0.30, 0.42, 2.95),
      new THREE.Vector3(0.00, 0.50, 3.10),
    ];
    // V5.1 — razor-thin wet filament (r 0.012 -> 0.010 m), never a thick string
    const strandGeo = new THREE.CylinderGeometry(0.012, 0.010, 1, 6, 1, true);
    strandGeo.translate(0, 0.5, 0); // origin at the upper anchor, grows +Y
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(strandGeo, matSaliva);
      m.frustumCulled = false;
      m.visible = false;
      headGroup.add(m);
      salivaStrands.push({ mesh: m, up: upAnchors[i], lo: loAnchors[i] });
    }
  }
  // per-frame scratch for cheek webs / saliva strands
  const _cheekJM = new THREE.Matrix4();
  const _cheekOne = new THREE.Vector3(1, 1, 1);
  const _cheekB = new THREE.Vector3();
  const _salA = new THREE.Vector3();
  const _salDir = new THREE.Vector3();
  const _salUp = new THREE.Vector3(0, 1, 0);

  // V4 — DELETED the floating throatCore glow sphere. In its place: a deep
  // sculpted dark pharyngeal throat tunnel (BackSide inner furnace wall)
  // running from behind the fauces into the neck, so throatLight washes the
  // teeth & tongue from deep inside with ZERO visible ball.
  const pharynxRings = [
    { z: -1.60, cx: 0, cy: -0.60, rx: 0.70, ry: 0.58, sq: 1.0 },
    { z: -0.90, cx: 0, cy: -0.62, rx: 0.66, ry: 0.54, sq: 1.0 },
    { z: -0.20, cx: 0, cy: -0.60, rx: 0.60, ry: 0.48, sq: 1.0 },
    { z: 0.45, cx: 0, cy: -0.56, rx: 0.52, ry: 0.40, sq: 1.0 },
    { z: 1.05, cx: 0, cy: -0.52, rx: 0.40, ry: 0.30, sq: 1.0 },
  ];
  const pharynx = sculptedMesh(pharynxRings, matPharynx, 16, false, false);
  pharynx.name = 'pharynx';
  headGroup.add(pharynx);
  const throatLight = new THREE.PointLight(DROGON_META.colors.fire, 0, 16, 2);
  throatLight.position.set(0, -0.50, 0.35);
  headGroup.add(throatLight);
  // ------------------------------------------------------------------
  // PHASE 3 — High-res multi-panel scalloped bat-like wings.
  // Exact 64.0 m spread; articulated shoulder/elbow/wrist + 4 fingers.
  // Membranes: propatagium + 4 panels (flank->f3, f3->f2, f2->f1, f1->f0),
  // each 16x12 cells, driven by ALL finger joint positions per frame.
  // ------------------------------------------------------------------
  const WING_SHOULDER_X = 2.0;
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
    pivot.position.set(side * WING_SHOULDER_X, 10.6, -0.8);

    const elbowPos = new THREE.Vector3(side * 6.8, 1.5, -1.2);
    const wristPos = new THREE.Vector3(side * 8.4, -0.9, 1.8); // elbow-local

    // Sculpted muscular humerus (shoulder -> elbow) with muscle bulge
    const humMid = elbowPos.clone().multiplyScalar(0.5);
    humMid.y += 0.35;
    const humR = (t) => 0.55 * (1 - 0.35 * t) + 0.22 * Math.sin(t * Math.PI);
    const humPts = [new THREE.Vector3(0, 0, 0), humMid, elbowPos];
    pivot.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve(humPts, humR, 28, 22, null, true, true), 0.030, 1.8, 0.6),
      matScale
    ));
    // V5.1 — trailing-edge humerus spurs (up/back side, clear of the membranes)
    thornsAlongCurve(pivot, humPts, humR, 0.14, 0.92, 14,
      [new THREE.Vector3(0, 0.80, -0.60), new THREE.Vector3(side * 0.15, 0.45, -0.89)],
      (t, k) => (0.40 - 0.14 * t) * (0.85 + 0.3 * hash01(k * 2.3 + side * 53)), 0.80);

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

    // Sculpted forearm (elbow -> wrist) with bulge
    const foreMid = wristPos.clone().multiplyScalar(0.5);
    foreMid.y += 0.2;
    const foreR = (t) => 0.38 * (1 - 0.4 * t) + 0.16 * Math.sin(t * Math.PI);
    const forePts = [new THREE.Vector3(0, 0, 0), foreMid, wristPos];
    elbow.add(new THREE.Mesh(
      craggyDisplace(tubeAlongCurve(forePts, foreR, 28, 18, null, true, true), 0.024, 2.0, 0.6),
      matScale
    ));
    // V5.1 — forearm trailing spurs + elbow spur cluster
    thornsAlongCurve(elbow, forePts, foreR, 0.10, 0.86, 10,
      [new THREE.Vector3(0, 0.70, -0.72), new THREE.Vector3(side * 0.10, 0.40, -0.92)],
      (t, k) => (0.28 - 0.10 * t) * (0.85 + 0.3 * hash01(k * 4.1 + side * 67)), 0.82);
    for (let k = 0; k < 5; k++) {
      const ed = [
        new THREE.Vector3(side * 0.30, 0.60, -0.75), new THREE.Vector3(side * 0.60, 0.30, -0.75),
        new THREE.Vector3(0, 0.90, -0.40), new THREE.Vector3(side * 0.80, 0.50, -0.30),
        new THREE.Vector3(side * 0.20, 0.20, -1.00),
      ][k].normalize();
      addThorn(elbow, ed.clone().multiplyScalar(0.40), ed, 0.28 + 0.12 * hash01(k + side * 71), 0.85);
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
        const r0 = 0.20 - j * 0.05;
        fg.add(new THREE.Mesh(
          tubeAlongCurve([a, mid, b], (t) => r0 * (1 - 0.55 * t) + 0.02, 10, 10, null, true, true),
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

    // Body-flank anchor line ordered FRONT -> REAR to match finger3 (wrist -> rear tip)
    const anchorRow = [
      new THREE.Vector3(side * 1.9, 9.6, 0.4),
      new THREE.Vector3(side * 2.0, 8.7, -1.3),
      new THREE.Vector3(side * 1.8, 8.1, -3.1),
      new THREE.Vector3(side * 1.4, 7.6, -4.9),
    ];

    // ---- High-res membrane panels ----
    // sources return torso-space 4-point polylines each frame.
    const _pa = new THREE.Vector3();
    const _pb = new THREE.Vector3();
    const _base = new THREE.Vector3();
    const _wristT = new THREE.Vector3();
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

    const panelDefs = [
      { a: fingerSource(3), b: flankSource, scallop: 0.7, camber: 0.5, wrinkle: 0.05 }, // flank -> f3
      { a: fingerSource(3), b: fingerSource(2), scallop: 1.3, camber: 0.6, wrinkle: 0.07 }, // f3 -> f2
      { a: fingerSource(2), b: fingerSource(1), scallop: 1.3, camber: 0.6, wrinkle: 0.07 }, // f2 -> f1
      { a: fingerSource(1), b: fingerSource(0), scallop: 1.3, camber: 0.6, wrinkle: 0.07 }, // f1 -> f0
      { a: armSource, b: chordSource, scallop: 0.25, camber: 0.35, wrinkle: 0.04 },      // propatagium (shoulder-elbow-wrist only)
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
      side, pivot, elbow, wrist, fingerGroups, fingerJoints, panels, anchorRow,
      _pa, _pb, _base, _wristT, _mP, _mE, _mW,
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
      // wrist torso-space (scallop direction reference)
      w._wristT.set(0, 0, 0)
        .applyMatrix4(w._mW).applyMatrix4(w._mE).applyMatrix4(w._mP);

      for (const panel of w.panels) {
        panel.def.a(panel.srcA);
        panel.def.b(panel.srcB);
        const arr = panel.positions;
        for (let r = 0; r < MEM_ROWS; r++) {
          const v = r / (MEM_ROWS - 1);
          samplePolyline(panel.srcA, v, w._pa);
          samplePolyline(panel.srcB, v, w._pb);
          for (let c = 0; c < MEM_COLS; c++) {
            const u = c / (MEM_COLS - 1);
            w._base.copy(w._pa).lerp(w._pb, u);
            // deep concave scalloped trailing edge (bows toward the wrist)
            const v3 = v * v * v;
            if (v3 > 0.001) {
              _scallopDir.subVectors(w._wristT, w._base);
              const dl = _scallopDir.length() || 1;
              _scallopDir.multiplyScalar(1 / dl);
              const d = panel.def.scallop * Math.sin(Math.PI * u) * v3;
              w._base.addScaledVector(_scallopDir, d);
            }
            // aerodynamic camber (slight droop across the panel)
            w._base.y -= panel.def.camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 0.5;
            // leathery tension wrinkles radiating from the finger bones
            w._base.y += panel.def.wrinkle * Math.sin(u * 20) * (1 - v) * 0.5;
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
  const _scallopDir = new THREE.Vector3();
  // ------------------------------------------------------------------
  // V4 — TRUE 3D instanced osteoderm armor scales (~850 instances):
  // beveled, keeled, CLOSED coal-black lofts with crimson edges conforming
  // along skull crown, brow shelves, snout bridge, all 6 neck segments,
  // shoulder pauldrons, torso flanks, haunches and the tail dorsal ridge for
  // real 3D silhouette break-up and micro-shadows. Instance matrices are
  // re-derived every frame from their anchor group so the scales ride the
  // animation instead of sliding off it.
  // ------------------------------------------------------------------
  function osteodermGeometry() {
    const RAD = 10;
    const S = 0.16; // base scale size in meters
    const rings = [
      { z: 0.00, r: 0.55, y: 0.00, keel: 0.00 },
      { z: 0.45, r: 1.00, y: 0.10, keel: 0.55 },
      { z: 0.80, r: 0.55, y: 0.16, keel: 0.30 },
      { z: 1.00, r: 0.16, y: 0.18, keel: 0.10 },
    ];
    const positions = [];
    const colors = [];
    const indices = [];
    const coal = new THREE.Color(0x18181c);
    const coalDark = new THREE.Color(0x0c0c10);
    const crimson = new THREE.Color(0x7a1616);
    const tmpC = new THREE.Color();
    const nR = rings.length;
    for (let i = 0; i < nR; i++) {
      const rg = rings[i];
      for (let j = 0; j <= RAD; j++) {
        const a = (j / RAD) * Math.PI * 2;
        const dTop = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
        const kg = Math.exp(-(dTop / 0.35) * (dTop / 0.35)); // keel ridge on top
        positions.push(
          Math.cos(a) * rg.r * S,
          (rg.y + rg.keel * kg) * S,
          rg.z * S
        );
        const edge = j === 0 || j === RAD / 2; // crimson-edged sides
        tmpC.copy(edge ? crimson : (i === 0 ? coalDark : coal));
        colors.push(tmpC.r, tmpC.g, tmpC.b);
      }
    }
    for (let i = 0; i < nR - 1; i++) {
      for (let j = 0; j < RAD; j++) {
        const a = i * (RAD + 1) + j;
        const b = a + RAD + 1;
        // V4 winding audit: rings ordered +Z, CCW cross-section => outward
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    // closed caps (start faces -Z, tip faces +Z)
    const c0 = positions.length / 3;
    positions.push(0, rings[0].y * S, 0);
    colors.push(coalDark.r, coalDark.g, coalDark.b);
    for (let j = 0; j < RAD; j++) indices.push(c0, j + 1, j);
    const cN = positions.length / 3;
    positions.push(0, rings[nR - 1].y * S, rings[nR - 1].z * S);
    colors.push(coal.r, coal.g, coal.b);
    const start = (nR - 1) * (RAD + 1);
    for (let j = 0; j < RAD; j++) indices.push(cN, start + j, start + j + 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function skullTopAt(z) {
    for (let i = 0; i < skullRings.length - 1; i++) {
      const a = skullRings[i];
      const b = skullRings[i + 1];
      if (z >= a.z && z <= b.z) {
        const t = (z - a.z) / (b.z - a.z || 1);
        return (a.cy + (b.cy - a.cy) * t) + (a.ry + (b.ry - a.ry) * t) + 0.06;
      }
    }
    const last = skullRings[skullRings.length - 1];
    return last.cy + last.ry + 0.06;
  }

  const osteoAnchors = [];
  {
    const _ostY = new THREE.Vector3();
    const _ostZ = new THREE.Vector3();
    const _ostX = new THREE.Vector3();
    const _ostM = new THREE.Matrix4();
    const _ostQ = new THREE.Quaternion();
    const BACK = new THREE.Vector3(0, 0, -1);
    function addOsteo(anchor, pos, normal, sweep, scale) {
      _ostY.copy(normal).normalize();
      _ostZ.copy(sweep || BACK).addScaledVector(_ostY, -(sweep || BACK).dot(_ostY));
      if (_ostZ.lengthSq() < 1e-8) _ostZ.set(0, 0, -1);
      _ostZ.normalize();
      _ostX.crossVectors(_ostY, _ostZ).normalize();
      _ostM.makeBasis(_ostX, _ostY, _ostZ);
      _ostQ.setFromRotationMatrix(_ostM);
      osteoAnchors.push({ anchor, pos: pos.clone(), quat: _ostQ.clone(), scale });
    }
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // skull crown: 70 staggered top-row scales
    for (let i = 0; i < 70; i++) {
      const t = i / 69;
      const z = 0.10 + t * 3.80;
      const x = (i % 2 === 0 ? -0.12 : 0.12) + (hash01(i) - 0.5) * 0.06;
      addOsteo(headGroup, V(x, skullTopAt(z) - 0.02, z), V(x * 0.4, 1, -0.15), BACK, 0.8 + hash01(i + 7) * 0.5);
    }
    // brow shelves + snout bridge, per side
    for (const s of [-1, 1]) {
      for (let i = 0; i < 28; i++) {
        const t = i / 27;
        addOsteo(
          headGroup,
          V(s * (0.62 + t * 0.34), 0.55 + 0.10 * Math.sin(t * Math.PI), 1.05 + t * 0.55),
          V(s * 0.55, 0.75, 0.10), BACK, 0.62 + hash01(i + 13) * 0.25
        );
      }
      for (let i = 0; i < 40; i++) {
        const t = i / 39;
        const z = 2.60 + t * 1.40;
        const x = s * (0.10 + (i % 2) * 0.14) + (hash01(i + 29) - 0.5) * 0.05;
        addOsteo(headGroup, V(x, skullTopAt(z) - 0.02, z), V(s * 0.15, 1, -0.20), BACK, 0.55 + hash01(i + 41) * 0.30);
      }
    }
    // neck: 44 per segment (both sides, staggered rows)
    for (let i = 0; i < NECK_SEGMENTS; i++) {
      const rBase = neckRadii[i];
      const rTip = neckRadii[i + 1];
      for (let k = 0; k < 44; k++) {
        const side = k % 2 === 0 ? -1 : 1;
        const t = Math.floor(k / 2) / 21;
        const z = 0.15 + t * (neckSegLen - 0.30);
        const r = rBase + (rTip - rBase) * t;
        addOsteo(
          neckSegments[i],
          V(side * r * 0.70, r * 0.62, z),
          V(side * 0.72, 0.62, -0.10), BACK,
          0.75 - i * 0.06 + hash01(k + i * 44) * 0.20
        );
      }
    }
    // shoulder pauldrons: 26 per side along the osteoderm plates
    for (const s of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        const z = 2.70 - t * 3.30;
        const tr = profileAt(torsoRings, z);
        const topY = tr.cy + tr.ry + tr.ridge * 0.45;
        addOsteo(
          torsoGroup,
          V(s * (1.05 + t * 0.50), topY - 0.10, z),
          V(s * 0.45, 0.85, -0.10), BACK, 0.85 + hash01(i + 61) * 0.30
        );
      }
    }
    // torso flanks: 100 per side
    for (const s of [-1, 1]) {
      for (let i = 0; i < 100; i++) {
        const t = i / 99;
        const z = 4.00 - t * 8.40;
        const tr = profileAt(torsoRings, z);
        const y = tr.cy - tr.ry * 0.05 + (hash01(i + 97) - 0.5) * 0.9;
        addOsteo(
          torsoGroup,
          V(s * tr.rx * 0.97, y, z),
          V(s * 0.97, 0.10, 0), BACK, 0.75 + hash01(i + 131) * 0.40
        );
      }
    }
    // haunches: 34 per leg along the thigh front-side
    for (const side of [-1, 1]) {
      const anchor = side < 0 ? leftLegPivot : rightLegPivot;
      for (let i = 0; i < 34; i++) {
        const t = 0.15 + (i / 33) * 0.70;
        addOsteo(
          anchor,
          V(side * (0.35 * t + 0.45), -2.1 * t, 1.0 * t + 0.35),
          V(side * 0.80, 0.15, 0.55), BACK, 0.80 + hash01(i + 167) * 0.30
        );
      }
    }
    // tail dorsal ridge: 6 per segment flanking the crest
    for (let i = 0; i < tailSegments.length; i++) {
      const tt = i / (tailLengths.length - 1);
      const r = Math.max(0.07, 1.35 * (1 - tt * 0.94));
      for (let k = 0; k < 6; k++) {
        const side = k % 2 === 0 ? -1 : 1;
        const row = Math.floor(k / 2);
        const z = -tailLengths[i] * (0.25 + row * 0.25);
        addOsteo(
          tailSegments[i],
          V(side * r * 0.55, r * 0.80, z),
          V(side * 0.50, 0.80, 0), BACK,
          0.55 - i * 0.03 + hash01(k + i * 6) * 0.15
        );
      }
    }
  }

  const osteoMesh = new THREE.InstancedMesh(osteodermGeometry(), matOsteoderm, osteoAnchors.length);
  osteoMesh.name = 'osteoderms';
  osteoMesh.frustumCulled = false;
  group.add(osteoMesh);
  const _ostRootInv = new THREE.Matrix4();
  const _ostWorld = new THREE.Matrix4();
  const _ostLocal = new THREE.Matrix4();
  const _ostScaleV = new THREE.Vector3();
  function updateOsteoderms() {
    group.updateMatrixWorld(true);
    _ostRootInv.copy(group.matrixWorld).invert();
    for (let i = 0; i < osteoAnchors.length; i++) {
      const o = osteoAnchors[i];
      _ostLocal.compose(o.pos, o.quat, _ostScaleV.set(o.scale, o.scale, o.scale));
      _ostWorld.multiplyMatrices(o.anchor.matrixWorld, _ostLocal);
      _ostWorld.premultiply(_ostRootInv);
      osteoMesh.setMatrixAt(i, _ostWorld);
    }
    osteoMesh.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------------
  // V5.1 — DENSE 3D DERMAL THORNS (~1,200 instances, 2nd InstancedMesh):
  // sharp, backward-curved faceted horn-thorns (5-sided, 40 tris) in
  // crimson-tinted obsidian. Anchors from the limb builders above + the
  // torso / neck / tail / head populations below; all ride their bone.
  // ------------------------------------------------------------------
  function thornGeometry() {
    const RAD = 5;
    const BASE_R = 0.19;            // base radius as a fraction of height
    const ts = [0, 0.30, 0.60, 0.85];
    const cBase = new THREE.Color(0x101012);
    const cMid = new THREE.Color(0x222024);
    const cTip = new THREE.Color(0x3a1414);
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
    const base = positions.length / 3;
    positions.push(0, 0, 0);
    colors.push(cBase.r, cBase.g, cBase.b);
    for (let j = 0; j < RAD; j++) indices.push(base, j, (j + 1) % RAD);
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
    const SWEEP_DOWNBACK = new THREE.Vector3(0, -0.3, -1).normalize();
    const HALF_PI = Math.PI / 2;
    let seed = 9000;
    const rnd = () => hash01(seed++);
    // angle on a loft: delta = angular distance from the dorsal midline
    const ang = (s, delta) => HALF_PI - s * delta;

    // 1a. Twin dorsolateral rows — neck (13 per side per segment)
    for (let i = 0; i < NECK_SEGMENTS; i++) {
      const rings = neckRingSets[i];
      for (const s of [-1, 1]) {
        for (let k = 0; k < 13; k++) {
          const t = (k + (s > 0 ? 0.5 : 0)) / 13;
          const z = 0.05 + t * (neckSegLen - 0.10);
          loftSurface(rings, z, ang(s, 0.62 + (rnd() - 0.5) * 0.08), P, N);
          addThorn(neckSegments[i], P, N, (0.36 - i * 0.03) * (0.8 + 0.4 * rnd()), 0.70 + 0.15 * rnd());
        }
      }
    }
    // 1b. Twin dorsolateral rows — torso (40 per side, biggest over the withers)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 40; k++) {
        const z = -5.2 + ((k + (s > 0 ? 0.5 : 0)) / 40) * 9.2;
        loftSurface(torsoRings, z, ang(s, 0.55), P, N);
        const h = (0.26 + 0.44 * Math.exp(-((z - 1.6) / 2.4) * ((z - 1.6) / 2.4))) * (0.85 + 0.3 * rnd());
        addThorn(torsoGroup, P, N, h, 0.75 + 0.10 * rnd());
      }
    }
    // 1c. Twin dorsolateral rows — tail (8 per side per segment, tapering)
    for (let i = 0; i < tailSegments.length; i++) {
      const rings = tailRingSets[i];
      const len = tailLengths[i];
      for (const s of [-1, 1]) {
        for (let k = 0; k < 8; k++) {
          const t = (k + (s > 0 ? 0.5 : 0)) / 8;
          const z = -len * (0.04 + 0.92 * t);
          const tt = (i + t) / tailSegments.length;
          loftSurface(rings, z, ang(s, 0.60), P, N);
          addThorn(tailSegments[i], P, N, 0.40 * (1 - tt * 0.78) * (0.85 + 0.3 * rnd()), 0.80);
        }
      }
    }
    // 2. Shoulder pauldron + ribcage flank clusters (swept back & down);
    //    behind the wing root they stay on the upper flank, above the
    //    membrane's body attachment line.
    for (const s of [-1, 1]) {
      for (let k = 0; k < 16; k++) {
        for (let c = 0; c < 10; c++) {
          const z = 4.0 - ((k + 0.5 + (rnd() - 0.5) * 0.8) / 16) * 7.2;
          const dMax = z > 0.8 ? 1.50 : 1.00;
          const delta = 0.78 + ((c + 0.5 + (rnd() - 0.5) * 0.8) / 10) * (dMax - 0.78);
          loftSurface(torsoRings, z, ang(s, delta), P, N);
          const dx = P.x - s * WING_SHOULDER_X;
          const dy = P.y - 10.6;
          const dz = P.z + 0.8;
          if (dx * dx + dy * dy + dz * dz < 1.0) continue; // keep the wing root clean
          const shoulder = Math.exp(-((z - 2.0) / 2.0) * ((z - 2.0) / 2.0));
          const h = (0.22 + 0.42 * shoulder) * (1 - 0.30 * (delta - 0.78) / 0.72) * (0.8 + 0.4 * rnd());
          addThorn(torsoGroup, P, N, h, 0.72, SWEEP_DOWNBACK);
        }
      }
    }
    // 3. Neck tendon side micro-thorns (16/side) + throat-ridge spurs (4/side)
    for (let i = 0; i < NECK_SEGMENTS; i++) {
      const rings = neckRingSets[i];
      for (const s of [-1, 1]) {
        for (let k = 0; k < 16; k++) {
          const z = 0.08 + ((k + rnd() * 0.6) / 16) * (neckSegLen - 0.16);
          loftSurface(rings, z, ang(s, 1.35 + rnd() * 0.65), P, N);
          addThorn(neckSegments[i], P, N, (0.10 + 0.10 * rnd()) * (1 - i * 0.05), 0.90);
        }
        for (let k = 0; k < 4; k++) {
          const z = ((k + 0.5) / 4) * neckSegLen;
          loftSurface(rings, z, ang(s, Math.PI - 0.70), P, N);
          addThorn(neckSegments[i], P, N, 0.12 + 0.06 * rnd(), 1.0);
        }
      }
    }
    // 5. Cranial micro-spikes: brow, crown, cheek frill, snout, jaw line
    for (const s of [-1, 1]) {
      for (let k = 0; k < 10; k++) { // brow shelf
        const t = k / 9;
        P.set(s * (0.60 + t * 0.40), 0.60 + 0.10 * Math.sin(t * Math.PI), 0.95 + t * 0.65);
        addThorn(headGroup, P, N.set(s * 0.55, 0.80, 0.05), 0.10 + 0.08 * rnd(), 0.80);
      }
      for (let k = 0; k < 9; k++) { // crown around the horn roots
        loftSurface(skullRings, -0.45 + (k / 8) * 1.35, ang(s, 0.25 + 0.45 * rnd()), P, N);
        addThorn(headGroup, P, N, 0.12 + 0.10 * rnd(), 0.75);
      }
      thornsAlongCurve(headGroup, [ // cheek frill along the zygomatic arch
        new THREE.Vector3(s * 0.80, 0.05, 1.45),
        new THREE.Vector3(s * 1.15, -0.15, 0.70),
        new THREE.Vector3(s * 1.45, -0.45, -0.30),
        new THREE.Vector3(s * 1.55, -0.62, -1.10),
      ], (t) => 0.17 * Math.pow(1 - t, 0.85) + 0.015, 0.06, 0.94, 12,
      [new THREE.Vector3(s * 0.85, 0.40, 0), new THREE.Vector3(s * 0.70, -0.30, -0.10)],
      (t, k) => (0.22 - 0.08 * t) * (0.8 + 0.4 * hash01(k * 7.3 + s * 83)), 0.85);
      for (let k = 0; k < 8; k++) { // snout flank
        loftSurface(skullRings, 1.9 + (k / 7) * 1.7, ang(s, 1.25), P, N);
        addThorn(headGroup, P, N, 0.06 + 0.05 * rnd(), 0.80);
      }
      for (let k = 0; k < 16; k++) { // jaw line (rides the hinge)
        loftSurface(jawRings, -0.05 + (k / 15) * 2.75, ang(s, 1.95), P, N);
        addThorn(jawPivot, P, N, (0.15 - 0.04 * (k / 15)) * (0.8 + 0.4 * rnd()), 0.95);
      }
    }
  }

  const thornMesh = new THREE.InstancedMesh(thornGeometry(), matThorn, thornAnchors.length);
  thornMesh.name = 'dermalThorns';
  thornMesh.frustumCulled = false;
  group.add(thornMesh);
  const _thWorld = new THREE.Matrix4();
  function updateDermalThorns() {
    // group.matrixWorld / _ostRootInv were refreshed by updateOsteoderms()
    for (let i = 0; i < thornAnchors.length; i++) {
      const o = thornAnchors[i];
      _thWorld.multiplyMatrices(o.anchor.matrixWorld, o.local);
      _thWorld.premultiply(_ostRootInv);
      thornMesh.setMatrixAt(i, _thWorld);
    }
    thornMesh.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------------
  // PHASE 4 — Fire breath emitter (layered cones + pooled ember particles)
  // inside the mouth (headGroup), aimed along +Z.
  // ------------------------------------------------------------------
  const fireGroup = new THREE.Group();
  fireGroup.name = 'fireBreath';
  fireGroup.position.set(0, -0.5, 3.9);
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
  const POSE_PARAMS = {
    idle:   { wingFold: 0.62, flapAmp: 0.05, jawOpen: 0.04, neckArch: 0.15, bodyPitch: 0.0,  legTuck: 0.0, lunge: 0.0, glow: 0.06, neckCurl: 1.0, headPitchRel: 0.0 },
    fly:    { wingFold: 0.02, flapAmp: 0.60, jawOpen: 0.10, neckArch: 0.40, bodyPitch: 0.14, legTuck: 1.0, lunge: 0.0, glow: 0.12, neckCurl: 1.0, headPitchRel: 0.0 },
    roar:   { wingFold: 0.10, flapAmp: 0.12, jawOpen: 1.00, neckArch: 1.00, bodyPitch: -0.10, legTuck: 0.0, lunge: 0.0, glow: 0.85, neckCurl: 0.42, headPitchRel: 0.41 },
    attack: { wingFold: 0.30, flapAmp: 0.20, jawOpen: 0.85, neckArch: 0.25, bodyPitch: 0.0,  legTuck: 0.0, lunge: 1.0, glow: 1.00, neckCurl: 1.0, headPitchRel: 0.0 },
  };
  const VALID_POSES = Object.keys(POSE_PARAMS);

  let currentPoseName = VALID_POSES.includes(opts.initialPose) ? opts.initialPose : 'idle';
  const cur = { ...POSE_PARAMS[currentPoseName] };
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
    for (const key in target) cur[key] = lerp(cur[key], target[key], Math.min(1, k * 3));

    const fireOn = fireRequested || currentPoseName === 'attack';
    fireIntensity = lerp(fireIntensity, fireOn ? 1 : 0, Math.min(1, step * 4));
    const glowTarget = Math.max(cur.glow, fireIntensity);
    throatGlow = lerp(throatGlow, glowTarget, Math.min(1, step * 5));

    flapPhase += step * Math.PI * 2 * DROGON_META.wingbeatHz * speed;
    const flap = Math.sin(flapPhase);
    const flyInfluence = cur.legTuck;

    // Body: pitch pivots near the feet so talons stay grounded when standing
    const pitch = cur.bodyPitch + Math.sin(flapPhase) * 0.03 * flyInfluence;
    const bob = Math.sin(flapPhase) * 0.35 * flyInfluence;
    const grounded = 1 - flyInfluence;
    const PITCH_PIVOT_Z = -2.4;
    bodyPivot.rotation.x = pitch;
    bodyPivot.position.y = bob + PITCH_PIVOT_Z * Math.sin(pitch) * grounded;
    bodyPivot.position.z = cur.lunge * 0.7 + PITCH_PIVOT_Z * (1 - Math.cos(pitch)) * grounded;

    // Hind legs tuck in flight
    leftLegPivot.rotation.x = cur.legTuck * 0.9;
    rightLegPivot.rotation.x = cur.legTuck * 0.9;
    leftLegPivot.rotation.z = -cur.legTuck * 0.15;
    rightLegPivot.rotation.z = cur.legTuck * 0.15;

    // Neck: gentle S-wave sway + arch. V4: neckCurl scales the per-segment
    // curl so the ROAR arcs the neck moderately instead of stacking it into
    // a vertical column (skull used to point straight out of frame).
    const swayAmp = 0.05 * (1 - flyInfluence * 0.6);
    for (let i = 0; i < neckSegments.length; i++) {
      const seg = neckSegments[i];
      seg.rotation.x = -0.038 - cur.neckArch * 0.12 * cur.neckCurl;
      seg.rotation.y = Math.sin(animTime * 1.2 + i * 0.6) * swayAmp;
    }

    // Head: tilt + tremor during roar; jaw open. V4: headPitchRel adds the
    // proud forward-upward skull pitch on top of the neck arc.
    headGroup.rotation.x = 0.12 - cur.neckArch * 0.35 + cur.headPitchRel;
    const roarShake = cur.neckArch > 0.6 ? (cur.neckArch - 0.6) : 0;
    headGroup.rotation.z = Math.sin(animTime * 30) * 0.03 * roarShake;
    headGroup.rotation.y = Math.sin(animTime * 24) * 0.02 * roarShake;
    jawPivot.rotation.x = cur.jawOpen * MAX_JAW;

    // Tail: traveling S-wave
    for (let i = 0; i < tailSegments.length; i++) {
      const t = i / (tailSegments.length - 1);
      tailSegments[i].rotation.y = Math.sin(animTime * 1.6 - i * 0.55) * (0.04 + t * 0.06);
      tailSegments[i].rotation.x = -0.02 + Math.sin(animTime * 1.1 - i * 0.4) * 0.02;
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

    // V4 — buccal cheek webs: stretch maxilla -> jaw anchors every frame so
    // the mouth corner never opens a hollow gap at full jaw rotation.
    {
      const open01 = Math.min(1, Math.max(0, jawPivot.rotation.x / MAX_JAW));
      for (const cw of cheekWebs) {
        _cheekJM.compose(jawPivot.position, jawPivot.quaternion, _cheekOne);
        const p = cw.pos;
        for (let c = 0; c < CHEW_COLS; c++) {
          const A = cw.maxA[c];
          _cheekB.copy(cw.jawB[c]).applyMatrix4(_cheekJM);
          for (let r = 0; r < CHEW_ROWS; r++) {
            const t = r / (CHEW_ROWS - 1);
            const vi = (r * CHEW_COLS + c) * 3;
            const bulge = 0.10 * Math.sin(Math.PI * t) * (1 - 0.55 * open01);
            p[vi]     = A.x + (_cheekB.x - A.x) * t + cw.s * bulge;
            p[vi + 1] = A.y + (_cheekB.y - A.y) * t - 0.04 * Math.sin(Math.PI * t) * open01;
            p[vi + 2] = A.z + (_cheekB.z - A.z) * t;
          }
        }
        cw.geo.attributes.position.needsUpdate = true;
        cw.geo.computeVertexNormals();
      }
    }

    // V4 — saliva strands between canines (jaw wide open only)
    const salivaOn = jawPivot.rotation.x > 0.25;
    if (salivaOn || salivaStrands[0].mesh.visible) {
      _cheekJM.compose(jawPivot.position, jawPivot.quaternion, _cheekOne);
      for (const st of salivaStrands) {
        st.mesh.visible = salivaOn;
        if (!salivaOn) continue;
        _salA.copy(st.lo).applyMatrix4(_cheekJM);
        _salDir.subVectors(_salA, st.up);
        const len = _salDir.length() || 1;
        st.mesh.position.copy(st.up);
        st.mesh.quaternion.setFromUnitVectors(_salUp, _salDir.multiplyScalar(1 / len));
        st.mesh.scale.set(1, len, 1);
      }
    }

    // Idle chest breathing
    const breath = (Math.sin(animTime * 1.1) * 0.5 + 0.5) * (1 - flyInfluence);
    torsoMesh.scale.set(1 + breath * 0.015, 1 + breath * 0.03, 1 + breath * 0.01);

    // Throat glow + molten eye pulse
    matPharynx.emissiveIntensity = throatGlow * 2.2;
    throatLight.intensity = throatGlow * 6.0;
    matEye.emissiveIntensity = 2.2 + Math.sin(animTime * 2.0) * 0.3 + throatGlow * 0.6;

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

    // V4 — re-derive instanced osteoderm matrices so they ride the animation
    updateOsteoderms();
    // V5.1 — same for the dermal thorns (after osteoderms: shares matrixWorld)
    updateDermalThorns();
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
