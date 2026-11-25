    // ============================================================================
    // 12ZE. IDLE POSES (gacha "Idle Pose" effect, 13i): a custom standing pose for your fighter while idle.
    //   Gender-specific: 1-3 male (masculine); female ones later. 0 = the default idle. Drawing only: the pose is blended
    //   onto a copy of the rig while drawing, so the simulation rig (hashed / rolled back) never changes.
    //   Joint signs: hip + = leg BACK (legL = near leg, legR = far leg: near back + far forward = an open stance); shoulder - = arm forward / up; elbow - = forearm bends up; wrist turns the weapon.
    // ============================================================================
    // weapon groups: long weapons rest on the shoulder / stand upright; small ones are held differently
    const _POSE_SMALL = { GUNNER: 1, FAN: 1, ONMYO: 1, WHIPPER: 1 };
    // wrist angle that points the weapon at angle A (0 = forward, + = down, -PI/2 = straight up), given the arm angles
    const _poseWrist = (A, sh, el, lean) => A - (sh + el + lean);
    // per-weapon angles (0 = forward, + = down, - = up): Easy Stance keeps a diagonal like the default idle,
    // At Ease lowers the weapon forward (small weapons point at the floor in front, the whip hangs)
    const POSE_EASY = { GUNNER: 0.6, WHIPPER: 1.3, FAN: -1.1, ONMYO: -0.4, TITAN: -1.05, MIKO: -1.0, REAPER: -1.0 };
    const POSE_EASE = { KENSEI: 0.45, TITAN: 0.28, MIKO: 0.24, MAGE: 0.38, CLERIC: 0.5, REAPER: 0.16, GUNNER: 0.95, WHIPPER: 1.35, FAN: 0.65, ONMYO: 0.5 };
    const IDLE_POSES = {
      // ---- male ----
      1: { gender: 'MALE', name: 'Shoulder Rest', desc: 'Weapon slung over the shoulder, fist on the hip, feet planted wide',
        weapon: cls => cls === 'FAN' ? { fanClosed: true } : null,
        pose: (t, w, w2, cls) => {
          // hand at chest height in front of the shoulder (never over the face); long weapons and the closed fan lie
          // back over the shoulder. The pistol and the whip hang loosely at the side (a gunslinger's
          // rest) and the orb floats over the palm held out at chest height.
          let sh = -0.12 + w2 * 0.03, el = -2.15, A = -2.62;
          if (cls === 'GUNNER' || cls === 'WHIPPER') { sh = 0.06 + w2 * 0.02; el = -0.28; A = 1.42; }
          else if (cls === 'ONMYO') { sh = -0.78 + w2 * 0.03; el = -0.95; A = -0.55; }
          const lean = -0.03 + w * 0.015;
          return { bobY: 0.6 + w * 1.4, spineLean: lean, chestBreath: 0.02 + w * 0.02, chestTwist: 0.08, headPitch: -0.07, headTilt: 0.04,
            hipSwayX: 0.8, pelvisTilt: 0.02,
            legL_hip: -0.3, legL_knee: 0.12, legL_ankle: 0.18, legR_hip: 0.3, legR_knee: 0.14, legR_ankle: -0.2,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.62, armBack_elbow: -1.35, coatFlare: 0.05 };
        } },
      2: { gender: 'MALE', name: 'Easy Stance', desc: 'Weight on one leg, free hand on the hip, weapon held easy',
        pose: (t, w, w2, cls) => {
          // relaxed weight shift; the weapon keeps the default diagonal (it reads well with every weapon)
          const sh = -0.08 + w2 * 0.03, el = -0.82, lean = -0.03 + w * 0.012;
          const A = POSE_EASY[cls] !== undefined ? POSE_EASY[cls] : -1.0;   // more upright than the default
          return { bobY: 1.2 + w * 1.3, spineLean: lean, chestBreath: w * 0.02, chestTwist: 0.12, headPitch: -0.05, headTilt: -0.09 + w2 * 0.015,
            hipSwayX: -2.6, pelvisTilt: -0.08,
            legL_hip: 0.14, legL_knee: 0.04, legL_ankle: -0.18, legR_hip: -0.3, legR_knee: 0.3, legR_ankle: 0.0,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.6, armBack_elbow: -1.4, coatFlare: 0.04 };
        } },
      3: { gender: 'MALE', name: 'At Ease', desc: 'Upright, chin up, weapon lowered out in front',
        pose: (t, w, w2, cls) => {
          // feet apart, chest open; the weapon points forward and down, away from the legs (never into the floor)
          const sh = -0.3 + w2 * 0.02, el = -0.32, lean = -0.04 + w * 0.01;
          const A = POSE_EASE[cls] !== undefined ? POSE_EASE[cls] : 0.5;
          return { bobY: 0.4 + w * 1.1, spineLean: lean, chestBreath: 0.02 + w * 0.025, chestTwist: 0.05, headPitch: -0.09, headTilt: 0.03,
            hipSwayX: 0.6, pelvisTilt: 0.02,
            legL_hip: -0.2, legL_knee: 0.06, legL_ankle: 0.12, legR_hip: 0.2, legR_knee: 0.08, legR_ankle: -0.12,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.7, armBack_elbow: -1.3, coatFlare: 0.03 };
        } },
      // ---- female: same weapon handling as the male set (it reads well with every weapon), softer body language ----
      4: { gender: 'FEMALE', name: 'Graceful Rest', desc: 'Weapon resting on the shoulder, hip cocked, head tilted',
        weapon: cls => cls === 'FAN' ? { fanClosed: true } : null,
        pose: (t, w, w2, cls) => {
          let sh = -0.12 + w2 * 0.03, el = -2.15, A = -2.62;
          if (cls === 'GUNNER' || cls === 'WHIPPER') { sh = 0.06 + w2 * 0.02; el = -0.28; A = 1.42; }
          else if (cls === 'ONMYO') { sh = -0.78 + w2 * 0.03; el = -0.95; A = -0.55; }
          const lean = -0.02 + w * 0.012;
          return { bobY: 0.6 + w * 1.3, spineLean: lean, chestBreath: w * 0.02, chestTwist: -0.06, headTilt: 0.2 + w2 * 0.02,
            hipSwayX: 4.4 + w2 * 0.4, pelvisTilt: 0.17, spineLean: -0.06 + w * 0.01, headPitch: 0.05,
            // feet close together; far knee bent forward with the heel lifted (weight on the near leg)
            legL_hip: 0.03, legL_knee: 0.02, legL_ankle: -0.02, legR_hip: -0.08, legR_knee: 0.52, legR_ankle: 0.42,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.58, armBack_elbow: -1.5, coatFlare: 0.05 };
        } },
      5: { gender: 'FEMALE', name: 'Hip Sway', desc: 'Weight on one leg, hip popped, free hand on the hip',
        pose: (t, w, w2, cls) => {
          const sh = -0.08 + w2 * 0.03, el = -0.82, lean = -0.03 + w * 0.012;
          const A = POSE_EASY[cls] !== undefined ? POSE_EASY[cls] : -1.0;
          return { bobY: 1.2 + w * 1.3, spineLean: lean, chestBreath: w * 0.02, chestTwist: 0.08, headTilt: -0.2 + w2 * 0.02,
            hipSwayX: -2.6 - w2 * 0.3, pelvisTilt: -0.17, spineLean: 0.02 + w * 0.01, headPitch: 0.06,
            // strong hip pop on the far side; near knee bent and tucked in, toe pointed
            legL_hip: -0.12, legL_knee: 0.4, legL_ankle: -0.12, legR_hip: -0.02, legR_knee: 0.03, legR_ankle: -0.02,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.6, armBack_elbow: -1.45, coatFlare: 0.04 };
        } },
      6: { gender: 'FEMALE', name: 'Poised', desc: 'Upright and elegant, chin lowered, weapon held low in front',
        pose: (t, w, w2, cls) => {
          const sh = -0.3 + w2 * 0.02, el = -0.32, lean = -0.04 + w * 0.01;
          const A = POSE_EASE[cls] !== undefined ? POSE_EASE[cls] : 0.5;
          return { bobY: 0.4 + w * 1.1, spineLean: lean, chestBreath: 0.02 + w * 0.02, chestTwist: 0.04, headPitch: 0.09, headTilt: -0.12,
            hipSwayX: 2.4, pelvisTilt: 0.09, spineLean: -0.05 + w * 0.01,
            // feet together, one knee softly bent in front of the other (a demure stance)
            legL_hip: -0.02, legL_knee: 0.06, legL_ankle: 0.0, legR_hip: -0.05, legR_knee: 0.32, legR_ankle: 0.26,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.66, armBack_elbow: -1.35, coatFlare: 0.03 };
        } },
    };
    let _poseWeapon = null; // weapon hints while a posed fighter is drawn: { fanClosed } (drawing only)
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
        const t = f.animTime || 0, tg = P.pose(t, Math.sin(t * 0.065), Math.cos(t * 0.065 - 0.6), f.config.classId);
        const orig = f.rig, blended = Object.assign({}, orig), w = st.w * st.w * (3 - 2 * st.w);
        for (const k in tg) if (k in blended) blended[k] = orig[k] + (tg[k] - orig[k]) * w;
        f.rig = blended;
        const prevW = _poseWeapon; _poseWeapon = w > 0.5 && P.weapon ? P.weapon(f.config.classId) : null;
        try { return _draw.apply(this, arguments); } finally { f.rig = orig; _poseWeapon = prevW; }
      };
    })();
