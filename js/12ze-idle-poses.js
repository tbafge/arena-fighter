    // ============================================================================
    // 12ZE. IDLE POSES (gacha "Idle Pose" effect, 13i): a custom standing pose for your fighter while idle.
    //   Gender-specific: 1-3 male (masculine), 4-6 female; 0 = the default idle. Drawing only: the pose is blended
    //   onto a copy of the rig while drawing, so the simulation rig (hashed / rolled back) never changes.
    //   Joint signs: hip + = leg forward; shoulder - = arm forward / up; elbow - = forearm bends up; wrist turns the weapon.
    // ============================================================================
    const IDLE_POSES = {
      // ---- male ----
      1: { gender: 'MALE', name: 'Shoulder Rest', desc: 'Weapon slung over the shoulder, fist on the hip, feet planted wide',
        pose: (t, w, w2) => ({ bobY: 0.6 + w * 1.4, spineLean: -0.03 + w * 0.015, chestBreath: 0.02 + w * 0.02, chestTwist: 0.08, headPitch: -0.07, headTilt: 0.04,
          hipSwayX: 0.8, pelvisTilt: 0.02,
          legL_hip: -0.3, legL_knee: 0.12, legL_ankle: 0.18, legR_hip: 0.3, legR_knee: 0.14, legR_ankle: -0.2,
          armFront_shoulder: -0.55 + w2 * 0.03, armFront_elbow: -2.45, wristAngle: 0.45,   // blade back over the shoulder
          armBack_shoulder: 0.62, armBack_elbow: -1.35, coatFlare: 0.05 }) },
      2: { gender: 'MALE', name: 'Battle Ready', desc: 'Low, wide fighting stance with the guard up',
        pose: (t, w, w2) => ({ bobY: 5.2 + w * 1.2, spineLean: 0.16 + w * 0.02, chestBreath: w * 0.03, chestTwist: -0.1, headPitch: -0.12, headTilt: 0,
          hipSwayX: -1.2, pelvisTilt: -0.04,
          legL_hip: -0.55, legL_knee: 0.42, legL_ankle: 0.22, legR_hip: 0.42, legR_knee: 0.62, legR_ankle: -0.3,
          armFront_shoulder: -0.95 + w2 * 0.04, armFront_elbow: -0.75, wristAngle: 0.35,
          armBack_shoulder: -0.55, armBack_elbow: -2.05, coatFlare: 0.2 }) },
      3: { gender: 'MALE', name: 'Stoic Guardian', desc: 'Upright and unmoving, weapon point-down, a hand behind the back',
        pose: (t, w, w2) => ({ bobY: w * 0.8, spineLean: -0.05, chestBreath: 0.03 + w * 0.025, chestTwist: 0.04, headPitch: -0.1, headTilt: 0,
          hipSwayX: 0, pelvisTilt: 0,
          legL_hip: -0.16, legL_knee: 0.04, legL_ankle: 0.1, legR_hip: 0.16, legR_knee: 0.04, legR_ankle: -0.1,
          armFront_shoulder: 0.02, armFront_elbow: -0.25, wristAngle: 1.75,
          armBack_shoulder: 0.95 + w2 * 0.02, armBack_elbow: -1.05, coatFlare: 0.03 }) },
      // ---- female ----
      4: { gender: 'FEMALE', name: 'Hand on Hip', desc: 'Hip popped, a hand resting on it, a playful head tilt',
        pose: (t, w, w2) => ({ bobY: 0.8 + w * 1.4, spineLean: 0.0, chestBreath: w * 0.02, chestTwist: 0.12, headPitch: 0.02, headTilt: 0.13 + w2 * 0.02,
          hipSwayX: 3.6 + w2 * 0.4, pelvisTilt: 0.13,
          legL_hip: -0.06, legL_knee: 0.04, legL_ankle: 0.02, legR_hip: 0.3, legR_knee: 0.38, legR_ankle: -0.1,
          armFront_shoulder: 0.05, armFront_elbow: -0.35, wristAngle: 1.3,
          armBack_shoulder: 0.58, armBack_elbow: -1.5, coatFlare: 0.1 }) },
      5: { gender: 'FEMALE', name: 'Graceful Poise', desc: 'Ankles crossed, weapon held close, chin lowered',
        pose: (t, w, w2) => ({ bobY: 0.5 + w * 1.2, spineLean: -0.04, chestBreath: w * 0.02, chestTwist: -0.06, headPitch: 0.06, headTilt: -0.1,
          hipSwayX: 1.4, pelvisTilt: 0.05,
          legL_hip: -0.1, legL_knee: 0.1, legL_ankle: 0.05, legR_hip: 0.1, legR_knee: 0.26, legR_ankle: 0.15,
          armFront_shoulder: -0.35 + w2 * 0.03, armFront_elbow: -1.4, wristAngle: 1.55,
          armBack_shoulder: -0.45, armBack_elbow: -1.05, coatFlare: 0.06 }) },
      6: { gender: 'FEMALE', name: 'Carefree', desc: 'Weapon slung back over the shoulder, weight on one leg, head tilted',
        pose: (t, w, w2) => ({ bobY: 0.6 + w * 1.6, spineLean: -0.06, chestBreath: w * 0.02, chestTwist: 0.1, headPitch: -0.02, headTilt: 0.16 + w2 * 0.02,
          hipSwayX: -2.6, pelvisTilt: -0.11,
          legL_hip: 0.06, legL_knee: 0.06, legL_ankle: 0, legR_hip: 0.24, legR_knee: 0.32, legR_ankle: -0.08,
          armFront_shoulder: -0.4 + w2 * 0.03, armFront_elbow: -2.3, wristAngle: 0.2,
          armBack_shoulder: -2.95, armBack_elbow: -1.55, coatFlare: 0.06 }) }
    };
    const _POSE_STATE = new WeakMap(); // f -> { w } blend weight (visual only)
    function idlePoseFor(f) {
      if (!f || !f.config || f.isShape) return null;
      let id = f.config.poseId || 0;
      if (typeof turntableDummy !== 'undefined' && f === turntableDummy && typeof forgeGachaPreview !== 'undefined' && forgeGachaPreview && forgeGachaPreview.kind === 'pose') id = forgeGachaPreview.id;
      else if (!(typeof turntableDummy !== 'undefined' && f === turntableDummy) && !(typeof isHuman === 'function' && isHuman(f))) return null; // bots: default idle
      const P = IDLE_POSES[id];
      return P && P.gender === (f.config.gender || 'MALE') ? P : null;
    }
    (function () {
      const _upd = updateSmoothRigKinematics;
      updateSmoothRigKinematics = function (f, poseState) {
        const r = _upd.apply(this, arguments);
        let st = _POSE_STATE.get(f); if (!st) { st = { w: 0 }; _POSE_STATE.set(f, st); }
        const on = poseState === 'IDLE' && !f.clericChannelOn && idlePoseFor(f);
        st.w += ((on ? 1 : 0) - st.w) * (on ? 0.1 : 0.25);
        if (st.w < 0.002) st.w = 0;
        return r;
      };
      const _draw = drawDonghuaFighter;
      drawDonghuaFighter = function (ctx, f, x, y, scale, isGhost) {
        const st = f && _POSE_STATE.get(f), P = st && st.w > 0 && idlePoseFor(f);
        if (!P || isGhost) return _draw.apply(this, arguments);
        const t = f.animTime || 0, tg = P.pose(t, Math.sin(t * 0.065), Math.cos(t * 0.065 - 0.6));
        const orig = f.rig, blended = Object.assign({}, orig), w = st.w * st.w * (3 - 2 * st.w);
        for (const k in tg) if (k in blended) blended[k] = orig[k] + (tg[k] - orig[k]) * w;
        f.rig = blended;
        try { return _draw.apply(this, arguments); } finally { f.rig = orig; }
      };
    })();
