    // ============================================================================
    // 12ZE. IDLE POSES (gacha "Idle Pose" effect, 13i): a custom standing pose for your fighter while idle.
    //   Gender-specific: 1-3 male (masculine); female ones later. 0 = the default idle. Drawing only: the pose is blended
    //   onto a copy of the rig while drawing, so the simulation rig (hashed / rolled back) never changes.
    //   Joint signs: hip + = leg forward; shoulder - = arm forward / up; elbow - = forearm bends up; wrist turns the weapon.
    // ============================================================================
    // weapon groups: long weapons rest on the shoulder / stand upright; small ones are held differently
    const _POSE_SMALL = { GUNNER: 1, FAN: 1, ONMYO: 1, WHIPPER: 1 };
    // wrist angle that points the weapon at angle A (0 = forward, + = down, -PI/2 = straight up), given the arm angles
    const _poseWrist = (A, sh, el, lean) => A - (sh + el + lean);
    const IDLE_POSES = {
      // ---- male ----
      1: { gender: 'MALE', name: 'Shoulder Rest', desc: 'Weapon slung over the shoulder, fist on the hip, feet planted wide',
        pose: (t, w, w2, cls) => {
          // hand at chest height in front of the shoulder (never over the face); long weapons lie back over the
          // shoulder, small ones (pistol, fan, orb, whip) are held up beside it
          const sh = -0.12 + w2 * 0.03, el = -2.15, lean = -0.03 + w * 0.015;
          const A = cls === 'WHIPPER' ? 1.25 : cls === 'FAN' ? -2.25 : _POSE_SMALL[cls] ? -1.45 : -2.62; // whip hangs; fan opens behind the shoulder
          return { bobY: 0.6 + w * 1.4, spineLean: lean, chestBreath: 0.02 + w * 0.02, chestTwist: 0.08, headPitch: -0.07, headTilt: 0.04,
            hipSwayX: 0.8, pelvisTilt: 0.02,
            legL_hip: -0.3, legL_knee: 0.12, legL_ankle: 0.18, legR_hip: 0.3, legR_knee: 0.14, legR_ankle: -0.2,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.62, armBack_elbow: -1.35, coatFlare: 0.05 };
        } },
      2: { gender: 'MALE', name: 'Battle Ready', desc: 'Low, wide fighting stance with the guard up',
        pose: (t, w, w2, cls) => {
          // long weapons held up in guard; the pistol aimed forward; fan / orb / whip held out in front
          const sh = -0.95 + w2 * 0.04, el = -0.75, lean = 0.16 + w * 0.02;
          const A = cls === 'GUNNER' ? 0.08 : (_POSE_SMALL[cls] ? -0.6 : -1.25);
          return { bobY: 5.2 + w * 1.2, spineLean: lean, chestBreath: w * 0.03, chestTwist: -0.1, headPitch: -0.12, headTilt: 0,
            hipSwayX: -1.2, pelvisTilt: -0.04,
            legL_hip: -0.55, legL_knee: 0.42, legL_ankle: 0.22, legR_hip: 0.42, legR_knee: 0.62, legR_ankle: -0.3,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: -0.55, armBack_elbow: -2.05, coatFlare: 0.2 };
        } },
      3: { gender: 'MALE', name: 'Stoic Guardian', desc: 'Upright and unmoving, weapon at his side, a hand behind the back',
        pose: (t, w, w2, cls) => {
          // long weapons stand upright beside him (tip up, never through the floor); small ones hang at his side
          const small = _POSE_SMALL[cls];
          const sh = small ? -0.12 : -0.72, el = small ? -0.38 : -0.12, lean = -0.05;   // long weapons: arm out front so the shaft clears the face
          const A = small ? 1.35 : -1.18;   // long weapons: upright but tilted forward, clear of the face
          return { bobY: w * 0.8, spineLean: lean, chestBreath: 0.03 + w * 0.025, chestTwist: 0.04, headPitch: -0.1, headTilt: 0,
            hipSwayX: 0, pelvisTilt: 0,
            legL_hip: -0.16, legL_knee: 0.04, legL_ankle: 0.1, legR_hip: 0.16, legR_knee: 0.04, legR_ankle: -0.1,
            armFront_shoulder: sh, armFront_elbow: el, wristAngle: _poseWrist(A, sh, el, lean),
            armBack_shoulder: 0.95 + w2 * 0.02, armBack_elbow: -1.05, coatFlare: 0.03 };
        } },
      // (female poses come later, with the female visual overhaul)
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
        const t = f.animTime || 0, tg = P.pose(t, Math.sin(t * 0.065), Math.cos(t * 0.065 - 0.6), f.config.classId);
        const orig = f.rig, blended = Object.assign({}, orig), w = st.w * st.w * (3 - 2 * st.w);
        for (const k in tg) if (k in blended) blended[k] = orig[k] + (tg[k] - orig[k]) * w;
        f.rig = blended;
        try { return _draw.apply(this, arguments); } finally { f.rig = orig; }
      };
    })();
