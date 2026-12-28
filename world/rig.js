// The dragon models know four poses and one wingbeat rate. The world needs more: beats that follow the
// speed and the size, a neck that bows, feet that walk. This adds small hooks to a model while it loads and leaves its file untouched.
// All models share one template, so the same places exist in each; test-world.mjs checks every model.

const HOOKS = [
  // Shared state, declared before the first update() call inside createDragon.
  [/^  function update\(dt, state\) \{$/m, () => `  let motion = { beat: 1, effort: (natural) => natural, hand: null, pose: null, nod: 0 };
  function update(dt, state) {
    if (state && state.motion) motion = state.motion;`],
  // `stroke`: in so many seconds the wings have to be at the top, ready for a strong beat down.
  // No wings beat faster than their length allows (`rate`, see wingbeat() in flight.js).
  [/^    flapPhase \+= step \* (\w+\.wingbeatHz);/m, (_, hz) => `    const rate = Math.min(${hz}, motion.rate ?? Infinity);
    flapPhase += step * rate * motion.beat;
    if (motion.stroke) {
      flapPhase = Math.ceil(flapPhase) + 1 - ((motion.stroke * rate * 1.15) % 1);
      motion.stroke = 0;
    }`],
  // A new pose sets in gently instead of with a jerk.
  [/^    const ease = (1 - Math\.exp\([^;]*\));/m, (_, a) => `    const ease = (${a}) * (motion.soft ?? 1);`],
  [/^    const effort = (THREE\.MathUtils\.smoothstep\([^;]*\));/m, (_, a) => `    const effort = motion.effort(${a});`],
  // Body and legs are posed here, wings and their membranes follow.
  [/^    \/\/ Wings: control/m, (a, _, source) => `    if (motion.pose) motion.pose({
      body: bodyPivot, legs: [leftLegPivot, rightLegPivot], stance: STANCE.knuckle, level: FLIGHT_LEVEL * flyInfluence,
      armor: [osteoAnchors, thornAnchors], fins: ${/^  const fins = \[\];$/m.test(source) ? 'fins' : '[]'},
    });
${a}`],
  // An upright body does not make it look at the sky: the neck bends forward like that of a swan.
  [/^(      neckSegments\[i\]\.rotation\.x = -\(p - prevPitch\));/m, (_, a) => `${a} + (motion.bow ?? 0) / NECK_SEGMENTS;`],
  // The tail has its say last.
  [/^(    updateMouth\(\);)/m, (_, a) => `    motion.tail?.(tailSegments);
${a}`],
  // The head follows what the dragon aims its fire at.
  [/^(    headGroup\.rotation\.x = -\(cur\.headPitch [^;]*\));/m, (_, a) => `${a} + (motion.nod ?? 0);`],
  [/^        _ikT\.copy\(STANCE\.knuckle\);$/m, (a) => `${a}
        if (motion.hand) _ikT.add(motion.hand(s));`],
];

export function addHooks(source) {
  let out = source;
  for (const [pattern, change] of HOOKS) {
    if (!pattern.test(out)) return null;
    out = out.replace(pattern, (match, group) => change(match, group, source));
  }
  return out;
}

/** Imports a dragon module with the hooks; `hooked` is false if the model does not have the usual places. */
export async function loadDragon(url) {
  const source = addHooks(await fetch(url).then((r) => r.text()));
  if (!source) return { ...(await import(url)), hooked: false };
  const blob = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try {
    return { ...(await import(blob)), hooked: true };
  } finally {
    URL.revokeObjectURL(blob);
  }
}
