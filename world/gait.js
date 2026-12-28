// Walking for the shared dragon rig. Every foot is planted at a spot in the world and stays there until it is
// its turn to step, so nothing slides; legs get a knee, a hock and toes, wings walk on their knuckles.
// Lengths inside pose() are the model's design units, everything in step() is metres in the world.

const HIP = 6.4; // design units from the ground to the hip, the same in every model
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/** `rate`: beats per second its wings can do in level flight. */
export function createMotion(THREE, { rate = Infinity } = {}) {
  const V = () => new THREE.Vector3();
  const X = new THREE.Vector3(1, 0, 0);
  const flow = { power: 0, glide: 0 };
  let rig = null;
  let legs = null;
  let hands = null;
  let gathering = false;
  let folded = null; // whether the wings were folded a moment ago
  let ground = 0; // 1 = standing on the feet, 0 = the model's own flying legs
  let moving = 0;
  let running = 0;
  let clock = 0;
  let flare = 0;
  let hover = 0;
  let tilt = 0; // how far the body is reared up while it hovers
  let sway = 0;
  const steps = [];

  const motion = {
    beat: 1,
    rate,
    stroke: 0,
    // Hanging in the air takes deeper strokes than flying along.
    effort: (natural) => mix(mix(natural, 1, flow.power), 0, flow.glide) * (1 + 0.3 * hover),
    hand: null,
    soft: 1, // 0..1, how much of its pace a change of pose has taken up
    nod: 0, // radians the head bends down beyond its pose
    bow: 0, // and the neck
    pose,
    tail,
  };

  /** Under an upright body it hangs down from the hips, curls out behind at the tip and swings with the beats. */
  function tail(segments) {
    if (hover < 0.001) return;
    const last = segments.length - 1;
    segments.forEach((segment, i) => {
      const t = i / last;
      const bend = t < 0.35 ? -0.75 : 1.5 * t;
      segment.rotation.x += (hover / segments.length) * (bend + 0.9 * t * Math.sin(sway * 2.1 - t * 4));
      segment.rotation.y += (hover / segments.length) * 1.1 * t * Math.sin(sway * 1.3 - t * 3.2);
    });
  }

  // ---------- Rig: a skinned leg with four bones instead of one stiff piece ----------
  function buildLeg(pivot, armor, fins) {
    const mesh = pivot.children.find((o) => o.isMesh && /Leg$/.test(o.name));
    const { stride, rows } = mesh.geometry.userData.grid;
    const position = mesh.geometry.attributes.position;
    const centre = [];
    for (let r = 0; r < rows; r++) {
      const c = V();
      for (let j = 0; j < stride - 1; j++) c.add(new THREE.Vector3().fromBufferAttribute(position, r * stride + j));
      centre.push(c.divideScalar(stride - 1));
    }
    // The knee is the foremost point of the upper leg, the hock the rearmost one below it.
    const span = (from, to, score) => {
      let best = Math.round(from * (rows - 1));
      for (let r = best; r <= to * (rows - 1); r++) if (score(centre[r]) > score(centre[best])) best = r;
      return best;
    };
    const kneeRow = span(0.2, 0.5, (c) => c.z);
    const hockRow = span(0.52, 0.8, (c) => -c.z);
    const footRow = Math.round((8 / 9) * (rows - 1));
    const [knee, hock, foot] = [kneeRow, hockRow, footRow].map((r) => centre[r]);

    const weights = (t) => {
      const [a, b, c] = [[kneeRow, 0.075], [hockRow, 0.05], [footRow, 0.035]].map(([row, w]) => smooth(row / (rows - 1) - w, row / (rows - 1) + w, t));
      return [1 - a, a * (1 - b), a * b * (1 - c), a * b * c];
    };
    const along = (p) => {
      let best = 0;
      for (let r = 1; r < rows; r++) if (centre[r].distanceToSquared(p) < centre[best].distanceToSquared(p)) best = r;
      return best / (rows - 1);
    };

    const rest = [V(), knee, hock, foot];
    const bones = rest.map((p, i) => {
      const bone = new THREE.Bone();
      if (i) bone.position.copy(p).sub(rest[i - 1]);
      return bone;
    });
    bones.forEach((bone, i) => (i ? bones[i - 1] : pivot).add(bone));

    const count = position.count;
    const index = new Uint16Array(count * 4);
    const weight = new Float32Array(count * 4);
    for (let v = 0; v < count; v++) {
      index.set([0, 1, 2, 3], v * 4);
      weight.set(weights(Math.min(1, Math.floor(v / stride) / (rows - 1))), v * 4);
    }
    const geometry = mesh.geometry;
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
    const skin = new THREE.SkinnedMesh(geometry, mesh.material);
    skin.name = mesh.name;
    skin.castShadow = mesh.castShadow;
    skin.receiveShadow = mesh.receiveShadow;
    skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -3, 0), 10);
    skin.position.copy(mesh.position);
    skin.quaternion.copy(mesh.quaternion);
    skin.scale.copy(mesh.scale);

    // Toes, pads and talons ride the last bone.
    const finPivots = fins.map((f) => f.pivot);
    for (const child of [...pivot.children]) {
      if (child === mesh || child === bones[0] || finPivots.includes(child)) continue;
      bones[3].add(child);
      child.position.sub(foot);
    }
    pivot.remove(mesh);
    pivot.add(skin);
    pivot.updateWorldMatrix(true, true);
    const skeleton = new THREE.Skeleton(bones);
    skin.bind(skeleton, skin.matrixWorld);

    // Plates and thorns move with the bone under them.
    for (const list of armor) {
      for (const o of list) {
        if (o.anchor !== pivot) continue;
        const p = new THREE.Vector3().setFromMatrixPosition(o.local);
        const w = weights(along(p));
        const i = w.indexOf(Math.max(...w));
        o.anchor = bones[i];
        o.local = o.local.clone().premultiply(new THREE.Matrix4().makeTranslation(-rest[i].x, -rest[i].y, -rest[i].z));
      }
    }

    const seams = fins.filter((f) => f.leg === pivot).map((fin) => ({ fin, rest: fin.anchorsLeg.map((p) => ({ p: p.clone(), w: weights(along(p)) })) }));
    const hockVector = hock.clone();
    const bend = knee.clone().addScaledVector(hockVector, -knee.dot(hockVector) / hockVector.lengthSq()).normalize();
    return {
      pivot, bones, rest, seams, skeleton, bend,
      thigh: knee.clone(), shank: hock.clone().sub(knee), meta: foot.clone().sub(hock),
      side: new THREE.Vector3().crossVectors(knee, hock).normalize(),
      home: new THREE.Vector3(pivot.position.x + foot.x, 0, pivot.position.z + foot.z),
      ankle: foot.y + HIP,
    };
  }

  function build({ body, legs: pivots, stance, armor, fins }) {
    rig = body.parent;
    legs = pivots.map((pivot) => buildLeg(pivot, armor, fins));
    hands = [-1, 1].map((side) => ({ side, home: new THREE.Vector3(side * stance.x, 0, stance.z), offset: V() }));
    // Walking order: hind leg, then the hand on the same side.
    const limb = (part, walk, run, front) => steps.push({ part, walk, run, front, foot: V(), from: V(), swinging: false, u: 0, phase: 0, ready: false });
    limb(legs[0], 0, 0, false);
    limb(hands[0], 0.75, 0.5, true);
    limb(legs[1], 0.5, 0.5, false);
    limb(hands[1], 0.25, 0, true);
    motion.hand = (side) => hands[side < 0 ? 0 : 1].offset;
  }

  // ---------- Feet in the world ----------
  const home = V();
  const drift = V();
  const target = V();
  const centre = V();
  /** Call before dragon.update(); the dragon's parents must already be in place. */
  function step(dt, { state, floor }) {
    motion.beat = state.beat;
    // The wings go up while the legs bend, and beat down as the feet leave the ground.
    if (state.landed && state.crouch > 0.12 && !gathering) motion.stroke = state.gather * (1 - state.crouch);
    gathering = state.landed && state.crouch > 0.12;
    if (folded !== (state.landed && !gathering)) {
      if (folded !== null) motion.soft = 0;
      folded = state.landed && !gathering;
    }
    motion.soft = Math.min(1, motion.soft + dt / (0.12 + 0.35 * state.gather));
    flow.power = state.power;
    flow.glide = state.glide;
    flare = state.landed ? flare * Math.exp(-5 * dt) : Math.max(state.flare, 1.25 * (state.skim ?? 0));
    hover = state.landed ? 0 : state.hover ?? 0;
    tilt = state.pitch;
    sway += dt;
    // Also while it brakes and flares the eyes stay on the way ahead.
    const reared = state.landed ? 0 : Math.max(0, state.pitch) * Math.max(hover, 0.6 * state.flare);
    motion.bow += (0.8 * reared - motion.bow) * (1 - Math.exp(-5 * dt));
    const was = ground;
    ground += ((state.landed ? 1 : 0) - ground) * (1 - Math.exp(-(state.landed ? 9 : 5) * dt));
    if (!rig) return;
    rig.updateWorldMatrix(true, false);
    if (!state.landed) {
      // The feet push off from where they stood and only then follow the body.
      for (const s of steps) {
        s.ready &&= !s.front && ground > 0.02;
        s.swinging = false;
      }
      moving *= Math.exp(-4 * dt);
      if (was < 0.01) ground = 0;
      return;
    }

    const unit = rig.matrixWorld.getMaxScaleOnAxis();
    const leg = HIP * unit;
    const pace = Math.sqrt(9.81 * leg);
    centre.setFromMatrixPosition(rig.matrixWorld);
    const travel = Math.abs(state.speed) + Math.abs(state.turnRate) * 6 * unit;
    const go = travel / pace;
    running = smooth(0.65, 1.05, go);
    const swing = mix(0.27, 0.46, running);
    const stride = leg * mix(0.95, 1.75, smooth(0.15, 1.2, go));
    const active = go > 0.02;
    // Unhurried steps bring the feet back under the body after stopping.
    let restless = false;
    for (const s of steps) {
      home.copy(s.part.home).applyMatrix4(rig.matrixWorld);
      s.off = Math.hypot(s.foot.x - home.x, s.foot.z - home.z);
      if (s.swinging || s.off > leg * 0.12) restless = true;
    }
    const rate = Math.max(active ? travel / stride : 0, restless ? 0.45 * Math.sqrt(9.81 / leg) : 0);
    clock += rate * dt;
    moving += ((active ? Math.min(1, go * 2.2) : 0) - moving) * (1 - Math.exp(-4 * dt));

    for (const s of steps) {
      home.copy(s.part.home).applyMatrix4(rig.matrixWorld);
      const phase = (((clock - mix(s.walk, s.run, running)) % 1) + 1) % 1;
      if (!s.ready) {
        s.foot.set(home.x, 0, home.z);
        Object.assign(s, { ready: true, swinging: false, u: 0, phase });
      }
      const wrapped = phase < s.phase - 0.5;
      s.phase = phase;
      // Setting off, a foot can fall behind before its turn comes; then it steps early.
      const partner = steps.find((other) => other !== s && other.front === s.front);
      // How the ground moves under this foot, and how far the foot has fallen behind along that way.
      const rx = home.x - centre.x;
      const rz = home.z - centre.z;
      drift.set(Math.sin(state.yaw) * state.speed + state.turnRate * rz, 0, Math.cos(state.yaw) * state.speed - state.turnRate * rx);
      const behind = drift.lengthSq() > 1e-6 ? ((home.x - s.foot.x) * drift.x + (home.z - s.foot.z) * drift.z) / drift.length() : 0;
      const late = behind > leg * (partner.swinging ? 0.62 : 0.46);
      if (!s.swinging && ((wrapped && (active || s.off > leg * 0.05)) || late)) {
        s.swinging = true;
        s.u = 0;
        s.from.copy(s.foot);
      }
      let lift = 0;
      if (s.swinging) {
        s.u += (rate * dt) / swing;
        if (s.u >= 1 || rate === 0) {
          s.swinging = false;
          s.landed = true;
        }
        // Land ahead of the resting spot, by half of what the ground will move under the foot.
        target.set(home.x, 0, home.z).addScaledVector(drift, rate > 0 ? ((1 - swing) / rate) * 0.5 : 0);
        const u = smooth(0, 1, s.u);
        s.foot.x = mix(s.from.x, target.x, u);
        s.foot.z = mix(s.from.z, target.z, u);
        lift = Math.sin(Math.PI * Math.min(1, s.u)) * leg * mix(0.17, 0.26, running) * (s.front ? 1.1 : 1);
      }
      // A foot never trails further than the leg can reach.
      const dx = s.foot.x - home.x;
      const dz = s.foot.z - home.z;
      const far = Math.hypot(dx, dz);
      const reach = leg * (s.swinging ? 0.85 : 0.72);
      if (far > reach) {
        s.foot.x = home.x + (dx * reach) / far;
        s.foot.z = home.z + (dz * reach) / far;
      }
      const height = floor(s.foot.x, s.foot.z, state.y);
      // Something much higher than the step is a wall beside the foot, not ground under it.
      const step = height - state.y > 0.6 * leg ? 0 : height - state.y;
      const level = state.y + Math.min(0.3 * leg, Math.max(-0.3 * leg, step));
      s.base = s.base === undefined || !s.swinging ? level : mix(s.base, level, 1 - Math.exp(-12 * dt));
      s.foot.y = s.base + lift;
    }
  }

  // ---------- Pose, called by the model between its body and its wings ----------
  const inverse = new THREE.Matrix4();
  const bodyBack = new THREE.Quaternion();
  const [hip, ankle, hock, knee, d, pole, side, p1, p2] = Array.from({ length: 9 }, V);
  const m1 = new THREE.Matrix4();
  const m2 = new THREE.Matrix4();
  const [q0, q1, q2, q3, q4, air] = Array.from({ length: 6 }, () => new THREE.Quaternion());
  const by = V();
  const bz = V();
  const bx = V();
  const basis = (direction, across, out) => {
    by.copy(direction).normalize();
    bz.crossVectors(across, by).normalize();
    bx.crossVectors(by, bz);
    return out.makeBasis(bx, by, bz);
  };
  const turnTo = (fromDirection, fromSide, toDirection, toSide, out) => {
    basis(toDirection, toSide, m1);
    basis(fromDirection, fromSide, m2).transpose();
    return out.setFromRotationMatrix(m1.multiply(m2));
  };

  function pose(parts) {
    const { body, stance, level } = parts;
    if (!rig) build(parts);
    // The world decides how high the dragon is.
    body.position.y -= level;
    if (moving > 0.001) {
      const c = clock * Math.PI * 2;
      body.position.y += moving * (-0.34 - 0.12 * running + 0.13 * Math.cos(2 * c + 0.6) * (1 + running));
      body.rotation.x += moving * (0.012 + 0.03 * running) * Math.cos(2 * c);
      body.rotation.y += moving * 0.045 * Math.sin(c + 0.5);
      body.rotation.z += moving * 0.04 * Math.sin(c);
    }
    inverse.copy(rig.matrixWorld).invert();
    bodyBack.copy(body.quaternion).invert();

    legs.forEach((leg, i) => {
      const { pivot, bones } = leg;
      // Legs swing forward and open before they touch the ground.
      air.copy(pivot.quaternion);
      if (flare > 0.001) air.slerp(q0.setFromAxisAngle(X, -0.55), flare);
      // On the spot they hang down under the upright body, loose in every joint.
      const dangle = 0.07 * Math.sin(sway * 1.7 + i * 1.9);
      if (hover > 0.001) air.slerp(q0.setFromAxisAngle(X, tilt + 0.12 + dangle), hover * Math.max(0, 1 - flare));
      const loose = Math.max(flare, hover);
      if (ground < 0.002) {
        pivot.quaternion.copy(air);
        bones[1].quaternion.setFromAxisAngle(X, 0.35 * loose);
        bones[2].quaternion.setFromAxisAngle(X, -0.25 * loose + dangle * hover);
        bones[3].quaternion.setFromAxisAngle(X, 0.25 * loose + 0.3 * hover);
      } else {
        const s = steps[i * 2];
        ankle.copy(s.ready ? s.foot : p1.copy(leg.home).applyMatrix4(rig.matrixWorld)).applyMatrix4(inverse);
        ankle.y += leg.ankle;
        hip.copy(pivot.position).applyQuaternion(body.quaternion).add(body.position);
        // The heel peels off behind the body and stays up while the foot swings.
        const behind = (leg.home.z - ankle.z) / HIP;
        const u = s.swinging ? Math.min(1, s.u) : 0;
        const heel = Math.min(0.75, Math.max(-0.12, behind * 0.95)) * (1 - 0.4 * u) + 0.45 * Math.sin(Math.PI * u);
        // Straight-legged dragons run out of leg: the heel then rises as far as it has to.
        const [a, b] = [leg.thigh.length(), leg.shank.length()];
        let angle = heel;
        for (let k = 0; k < 12; k++, angle += 0.09) {
          q3.setFromAxisAngle(X, angle);
          hock.copy(leg.meta).applyQuaternion(q3).negate().add(ankle);
          if (hock.distanceTo(hip) < (a + b) * 0.985) break;
        }
        q4.setFromAxisAngle(X, 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15)));

        d.subVectors(hock, hip);
        const reach = Math.min((a + b) * 0.995, Math.max(Math.abs(a - b) * 1.05, d.length()));
        d.normalize();
        const share = (a * a + reach * reach - b * b) / (2 * reach);
        pole.copy(leg.bend).addScaledVector(d, -leg.bend.dot(d)).normalize();
        knee.copy(hip).addScaledVector(d, share).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - share * share)));
        hock.copy(hip).addScaledVector(d, reach);
        p1.subVectors(knee, hip);
        p2.subVectors(hock, knee);
        side.crossVectors(p1, d).normalize();
        turnTo(leg.thigh, leg.side, p1, side, q1);
        turnTo(leg.shank, leg.side, p2, side, q2);

        pivot.quaternion.copy(air).slerp(q0.copy(bodyBack).multiply(q1), ground);
        bones[1].quaternion.identity().slerp(q0.copy(q1).invert().multiply(q2), ground);
        bones[2].quaternion.identity().slerp(q0.copy(q2).invert().multiply(q3), ground);
        bones[3].quaternion.identity().slerp(q0.copy(q3).invert().multiply(q4), ground);
      }
      // A sail grown onto the leg follows its bends.
      for (const { fin, rest } of leg.seams) {
        const frames = [new THREE.Matrix4()];
        for (let k = 1; k < 4; k++) {
          bones[k].updateMatrix();
          frames[k] = frames[k - 1].clone().multiply(bones[k].matrix);
        }
        rest.forEach(({ p, w }, k) => {
          fin.anchorsLeg[k].set(0, 0, 0);
          w.forEach((amount, bone) => fin.anchorsLeg[k].addScaledVector(p1.copy(p).sub(leg.rest[bone]).applyMatrix4(frames[bone]), amount));
        });
        fin.pivot.position.copy(fin.anchorsLeg[0]);
      }
    });

    hands.forEach((hand, i) => {
      const s = steps[i * 2 + 1];
      if (!s.ready) return hand.offset.multiplyScalar(0.9);
      p1.copy(s.foot).applyMatrix4(inverse);
      return hand.offset.set(hand.side * p1.x - stance.x, p1.y, p1.z - stance.z);
    });
  }

  return {
    motion,
    step,
    /** Feet that came down in the last step(): world positions, for dust. */
    footfalls() {
      const hits = steps.filter((s) => s.landed);
      for (const s of hits) s.landed = false;
      return hits.map((s) => s.foot);
    },
    limbs: steps,
    /** Where the soles of the hind feet are while it flies, in the world. */
    soles: () => (legs ?? []).map(({ bones }) => bones[3].getWorldPosition(V())),
    get ground() {
      return ground;
    },
    dispose() {
      for (const leg of legs ?? []) leg.skeleton.dispose();
    },
  };
}
