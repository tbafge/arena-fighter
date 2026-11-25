    // ============================================================================
    // 12. FLUID MULTI-JOINTED KINEMATICS & SMOOTH VOLUME-SHADED DONGHUA RENDERER
    // ============================================================================
    function lerpAngle(curr, target, factor) {
      return curr + (target - curr) * factor;
    }

    function updateSmoothRigKinematics(f, poseState) {
      if (f.clericChannelOn && (poseState === 'IDLE' || poseState === 'MOVE')) poseState = 'CLERIC_PRAYER'; // arms raised while praying
      const r = f.rig;
      const t = f.animTime;
      const dur = Math.max(1, f.stateDuration || 24);
      const prog = Math.min(1, f.stateTimer / dur);
      // Smooth ease-out cubic curve for attack progressions
      const easeOut = 1 - Math.pow(1 - prog, 3);
      // Whip curve: brief anticipation wind-up -> fast strike -> smooth follow-through
      const whip = prog < 0.22
        ? -(prog / 0.22) * 0.45
        : Math.sin(((prog - 0.22) / 0.78) * Math.PI * 0.65);

      // Default fluid idle targets (relaxed, natural breathing & subtle weight shift)
      const idleWave = Math.sin(t * 0.065);
      const idleSecondary = Math.cos(t * 0.065 - 0.6);

      let target = {
        bobY: idleWave * 2.2,
        hipSwayX: idleSecondary * 1.2,
        pelvisTilt: idleSecondary * 0.03,
        spineLean: 0.03 + idleWave * 0.025,
        chestTwist: idleSecondary * 0.06,
        chestBreath: idleWave * 0.018,
        headPitch: -idleWave * 0.035,
        headTilt: -idleSecondary * 0.03,
        legL_hip: -0.08 + idleSecondary * 0.03,
        legL_knee: 0.14 - idleWave * 0.04,
        legL_ankle: -0.05,
        legR_hip: 0.12 - idleSecondary * 0.03,
        legR_knee: 0.10 + idleWave * 0.04,
        legR_ankle: 0.05,
        armBack_shoulder: 0.28 + idleSecondary * 0.08,
        armBack_elbow: -0.52 + idleWave * 0.06,
        armFront_shoulder: -0.22 - idleSecondary * 0.07,
        armFront_elbow: -0.62 - idleWave * 0.05,
        wristAngle: 0.15 + idleWave * 0.05,
        coatFlare: Math.abs(idleSecondary) * 0.15
      };

      let smoothSpeed = 0.18;

      if (poseState === 'MOVE' || poseState === 'STRIDE') {
        // Fluid 4-phase anatomical run/stride cycle with knee lift, push-off & shoulder counter-rotation
        const cyc = t * 0.21;
        const sinC = Math.sin(cyc);
        const cosC = Math.cos(cyc);
        const doubleFreq = Math.sin(cyc * 2);

        target.bobY = -Math.abs(cosC) * 5.2 + doubleFreq * 1.2;
        target.hipSwayX = sinC * 3.5;
        target.pelvisTilt = sinC * 0.08;
        target.spineLean = 0.22 + doubleFreq * 0.04;
        target.chestTwist = -sinC * 0.22;
        target.headPitch = -0.10 - doubleFreq * 0.03;
        target.legL_hip = sinC * 0.68;
        target.legL_knee = Math.max(0.08, -cosC * 0.78 + 0.32);
        target.legL_ankle = cosC * 0.25;
        target.legR_hip = -sinC * 0.68;
        target.legR_knee = Math.max(0.08, cosC * 0.78 + 0.32);
        target.legR_ankle = -cosC * 0.25;
        target.armBack_shoulder = -sinC * 0.55 + 0.2;
        target.armBack_elbow = -0.75 - Math.max(0, sinC) * 0.35;
        target.armFront_shoulder = sinC * 0.55 - 0.15;
        target.armFront_elbow = -0.70 - Math.max(0, -sinC) * 0.35;
        target.wristAngle = 0.25;
        target.coatFlare = 0.55 + Math.abs(sinC) * 0.25;
        smoothSpeed = 0.26;

      } else if (poseState === 'DASH' || poseState === 'CHASE_LEAP' || poseState === 'SPECIAL_DASH') {
        const hover = Math.sin(t * 0.25) * 0.08;
        target.bobY = -7;
        target.spineLean = 0.48 + hover;
        target.chestTwist = 0.25;
        target.headPitch = -0.28;
        target.legL_hip = -0.65;
        target.legL_knee = 0.95;
        target.legR_hip = 0.55;
        target.legR_knee = 0.35;
        target.armBack_shoulder = 0.85;
        target.armBack_elbow = -0.4;
        target.armFront_shoulder = -0.85;
        target.armFront_elbow = -0.35;
        target.wristAngle = -0.45;
        target.coatFlare = 1.1;
        smoothSpeed = 0.28;

      } else if (poseState === 'ATTACK') {
        // Continuous fluid combo demonstration on Forge Turntable
        const atkPhase = (t * 0.075) % (Math.PI * 2);
        const swing = Math.sin(atkPhase);
        const follow = Math.cos(atkPhase);
        target.bobY = -Math.abs(swing) * 3.5;
        target.hipSwayX = swing * 4.5;
        target.spineLean = 0.18 + swing * 0.16;
        target.chestTwist = swing * 0.38;
        target.headPitch = -swing * 0.1;
        target.legL_hip = -0.38 - swing * 0.22;
        target.legL_knee = 0.42;
        target.legR_hip = 0.42 + swing * 0.22;
        target.legR_knee = 0.28;
        target.armBack_shoulder = 0.45 - swing * 0.45;
        target.armBack_elbow = -0.65;
        target.armFront_shoulder = -0.3 + swing * 1.45;
        target.armFront_elbow = -0.45 + Math.max(0, swing) * 0.35;
        target.wristAngle = swing * 0.75 + follow * 0.25;
        target.coatFlare = 0.65 + Math.abs(swing) * 0.35;
        smoothSpeed = 0.22;

      } else if (poseState === 'ATTACK1' || poseState === 'AIR_ATTACK1') {
        target.bobY = -whip * 3;
        target.hipSwayX = whip * 5;
        target.spineLean = 0.22 * whip;
        target.chestTwist = 0.38 * whip;
        target.legL_hip = -0.35;
        target.legL_knee = 0.40;
        target.legR_hip = 0.45 * whip;
        target.legR_knee = 0.25;
        target.armBack_shoulder = 0.55 * whip;
        target.armBack_elbow = -0.65;
        target.armFront_shoulder = -0.65 + whip * 1.75;
        target.armFront_elbow = -0.5 + Math.max(0, whip) * 0.42;
        target.wristAngle = whip * 0.85;
        target.coatFlare = 0.6;
        smoothSpeed = 0.34;

      } else if (poseState === 'ATTACK2' || poseState === 'AIR_ATTACK2') {
        target.bobY = -2;
        target.hipSwayX = -whip * 4;
        target.spineLean = 0.16;
        target.chestTwist = -0.42 * whip;
        target.legL_hip = 0.42 * whip;
        target.legL_knee = 0.25;
        target.legR_hip = -0.35;
        target.legR_knee = 0.45;
        target.armBack_shoulder = -0.35 - whip * 0.45;
        target.armBack_elbow = -0.5;
        target.armFront_shoulder = 1.15 - whip * 2.15;
        target.armFront_elbow = -0.35;
        target.wristAngle = -whip * 0.9;
        target.coatFlare = 0.75;
        smoothSpeed = 0.34;
      } else if (poseState === 'SPECIAL_ORB' || poseState === 'SPECIAL_SANCTUARY' || poseState === 'CLERIC_PRAYER') {
        // Channeling windup followed by release thrust (Cleric prayer: held in the channeling pose)
        const windupFrames = poseState === 'SPECIAL_SANCTUARY' ? 60 : 30;
        const isCharging = poseState === 'CLERIC_PRAYER' || f.stateTimer < windupFrames;
        const chargeRatio = poseState === 'CLERIC_PRAYER' ? 1 : Math.min(1, f.stateTimer / windupFrames);
        target.bobY = isCharging ? -3.5 * chargeRatio : -1.5;
        target.spineLean = isCharging ? -0.14 * chargeRatio : 0.24;
        target.chestTwist = isCharging ? -0.32 * chargeRatio : 0.38;
        target.headPitch = isCharging ? -0.12 : 0.08;
        target.legL_hip = -0.32;
        target.legL_knee = 0.38;
        target.legR_hip = 0.36;
        target.legR_knee = 0.28;
        target.armBack_shoulder = isCharging ? -0.55 * chargeRatio : 0.45;
        target.armBack_elbow = -0.65;
        target.armFront_shoulder = isCharging ? -0.85 * chargeRatio : 0.75;
        target.armFront_elbow = isCharging ? -0.75 : -0.15;
        target.wristAngle = isCharging ? -0.45 : 0.65;
        target.coatFlare = 0.55 + chargeRatio * 0.45;
        smoothSpeed = 0.28;

      } else if (poseState === 'SPECIAL_WHIP_PULL') {
        // Serpent Lasher Q Special: Whip throw extension into sharp backward yank!
        const isYank = f.stateTimer >= 11;
        target.bobY = isYank ? -2.5 : -4.0;
        target.spineLean = isYank ? -0.26 : 0.34;
        target.chestTwist = isYank ? -0.38 : 0.46;
        target.legL_hip = -0.48;
        target.legL_knee = 0.52;
        target.legR_hip = 0.52;
        target.legR_knee = 0.28;
        target.armBack_shoulder = isYank ? 0.65 : -0.35;
        target.armFront_shoulder = isYank ? -0.95 : 1.05;
        target.armFront_elbow = isYank ? -0.85 : -0.12;
        target.wristAngle = isYank ? -0.75 : 0.85;
        target.coatFlare = 0.95;
        smoothSpeed = 0.36;

      } else if (poseState === 'ATTACK3' || poseState === 'ATTACK4' || poseState === 'AIR_ATTACK3' || poseState === 'AIR_FINISHER') {
        target.bobY = -4 * whip;
        target.hipSwayX = whip * ((poseState === 'ATTACK4' || poseState === 'AIR_FINISHER') ? 8 : 6);
        target.spineLean = ((poseState === 'ATTACK4' || poseState === 'AIR_FINISHER') ? 0.36 : 0.28) * whip;
        target.chestTwist = ((poseState === 'ATTACK4' || poseState === 'AIR_FINISHER') ? 0.62 : 0.52) * whip;
        target.legL_hip = -0.48;
        target.legL_knee = 0.52;
        target.legR_hip = 0.55;
        target.legR_knee = 0.22;
        target.armBack_shoulder = 0.75;
        target.armFront_shoulder = -0.95 + whip * 2.35;
        target.armFront_elbow = -0.2;
        target.wristAngle = whip * 1.1;
        target.coatFlare = 0.95;
        smoothSpeed = 0.32;

      } else if (poseState === 'HEAVY_LAUNCH' || poseState === 'ULTIMATE' || poseState === 'DUNK_SLAM' || poseState === 'SPECIAL_SLAM') {
        const pulse = poseState === 'ULTIMATE' ? Math.sin(t * 0.1) * 0.25 : whip;
        target.bobY = -6;
        target.spineLean = 0.34 * pulse;
        target.chestTwist = 0.48 * pulse;
        target.headPitch = -0.18;
        target.legL_hip = -0.55;
        target.legL_knee = 0.65;
        target.legR_hip = 0.58;
        target.legR_knee = 0.30;
        target.armBack_shoulder = 0.85;
        target.armBack_elbow = -0.45;
        target.armFront_shoulder = -1.1 + pulse * 2.5;
        target.armFront_elbow = -0.18;
        target.wristAngle = 0.95 * pulse;
        target.coatFlare = 1.15;
        smoothSpeed = 0.3;

        // Astral Archmage Linear Beam: Point the staff directly along the 360° aim angle!
        if (f.classObj && f.classObj.id === 'MAGE' && poseState === 'HEAVY_LAUNCH') {
          const bAng = (f.activeSlash && f.activeSlash.facing !== undefined) ? f.activeSlash.facing : f.facing;
          const isoDx = (Math.cos(bAng) - Math.sin(bAng)) * COS30;
          const isoDy = (Math.cos(bAng) + Math.sin(bAng)) * SIN30;
          const flipX = f.renderFlip || 1;
          const localAim = Math.atan2(isoDy, isoDx * flipX);
          target.spineLean = 0.14;
          target.armFront_shoulder = localAim - 0.08;
          target.armFront_elbow = -0.12;
          target.wristAngle = 0.06;
          smoothSpeed = 0.45;
        }

      } else if (poseState === 'DUNK_DIVE') {
        // Attacker driving downward head/weapon-first during synchronized meteor dive
        target.bobY = -4;
        target.spineLean = 0.72;
        target.chestTwist = 0.45;
        target.headPitch = 0.32;
        target.legL_hip = -0.78;
        target.legL_knee = 0.85;
        target.legR_hip = 0.52;
        target.legR_knee = 0.42;
        target.armBack_shoulder = 0.95;
        target.armBack_elbow = -0.35;
        target.armFront_shoulder = 1.25;
        target.armFront_elbow = -0.12;
        target.wristAngle = 0.85;
        target.coatFlare = 1.35;
        smoothSpeed = 0.38;

      } else if (poseState === 'DUNK_LAND') {
        // Attacker's grounded 3-point knee-drop finisher pose on their feet, smoothly rising back up
        const rise = prog < 0.45 ? 0 : (prog - 0.45) / 0.55;
        const crouch = 1 - Math.pow(rise, 2);
        target.bobY = 15.5 * crouch;
        target.hipSwayX = 2.5 * crouch;
        target.spineLean = 0.48 * crouch;
        target.chestTwist = 0.28 * crouch;
        target.headPitch = 0.25 * crouch - 0.08 * (1 - crouch);
        target.legL_hip = -0.92 * crouch - 0.08;
        target.legL_knee = 1.18 * crouch + 0.14;
        target.legL_ankle = -0.25 * crouch;
        target.legR_hip = 0.72 * crouch + 0.12;
        target.legR_knee = 0.95 * crouch + 0.10;
        target.legR_ankle = 0.22 * crouch;
        target.armBack_shoulder = 0.65 * crouch + 0.25 * (1 - crouch);
        target.armBack_elbow = -0.45;
        target.armFront_shoulder = 0.82 * crouch - 0.22 * (1 - crouch);
        target.armFront_elbow = -0.25 * crouch - 0.55 * (1 - crouch);
        target.wristAngle = 0.55 * crouch;
        target.coatFlare = 0.85 * (1 - prog);
        smoothSpeed = 0.35;

      } else if (poseState === 'DUNK_VICTIM_DIVE') {
        // Target folded in half while being driven downward from the sky
        target.bobY = 6;
        target.spineLean = -0.68;
        target.chestTwist = -0.35;
        target.headPitch = 0.42;
        target.legL_hip = -0.85;
        target.legL_knee = 0.35;
        target.legR_hip = -0.65;
        target.legR_knee = 0.45;
        target.armBack_shoulder = -1.25;
        target.armBack_elbow = -0.25;
        target.armFront_shoulder = -1.15;
        target.armFront_elbow = -0.25;
        target.coatFlare = 1.25;
        smoothSpeed = 0.38;

      } else if (poseState === 'DUNK_CRATER' || poseState === 'GROUND_BOUNCE') {
        // Target slammed flat onto their back in the floor crater, then rolling back onto their feet
        const getup = prog < 0.62 ? 0 : (prog - 0.62) / 0.38;
        const flat = 1 - Math.pow(getup, 2);
        target.bobY = 25.0 * flat;
        target.pelvisTilt = -1.35 * flat;
        target.spineLean = -1.32 * flat + 0.25 * (1 - flat) * Math.sin(getup * Math.PI);
        target.headPitch = 0.35 * flat;
        target.legL_hip = -0.45 * flat;
        target.legL_knee = 0.55 * flat + 0.2;
        target.legR_hip = 0.25 * flat;
        target.legR_knee = 0.65 * flat + 0.15;
        target.armBack_shoulder = -0.95 * flat + 0.25;
        target.armBack_elbow = -0.35;
        target.armFront_shoulder = 0.75 * flat - 0.2;
        target.armFront_elbow = -0.45;
        target.coatFlare = 0.4 * flat;
        smoothSpeed = 0.36;

      } else if (poseState === 'GUARD' || poseState === 'PARRY' || poseState === 'PARRY_SUCCESS') {
        const brace = Math.sin(t * 0.08) * 0.04;
        target.bobY = 2.5;
        target.spineLean = -0.08 + brace;
        target.chestTwist = -0.18;
        target.legL_hip = -0.42;
        target.legL_knee = 0.48;
        target.legR_hip = 0.38;
        target.legR_knee = 0.38;
        target.armBack_shoulder = -0.45;
        target.armBack_elbow = -0.95;
        target.armFront_shoulder = -0.55 + brace;
        target.armFront_elbow = -0.85;
        target.wristAngle = -0.35;
        target.coatFlare = 0.3;
        smoothSpeed = 0.25;

      } else if (poseState === 'HITSTUN' || poseState === 'HURT' || poseState === 'LAUNCHED' || poseState === 'WALL_SPLAT') {
        const recoil = Math.sin(t * 0.25) * 0.08;
        target.bobY = 3;
        target.spineLean = -0.32 + recoil;
        target.chestTwist = -0.25;
        target.headPitch = 0.28;
        target.legL_hip = 0.25;
        target.legL_knee = 0.55;
        target.legR_hip = -0.2;
        target.legR_knee = 0.45;
        target.armBack_shoulder = 0.65;
        target.armBack_elbow = -0.3;
        target.armFront_shoulder = 0.45;
        target.armFront_elbow = -0.4;
        target.wristAngle = 0.3;
        target.coatFlare = 0.85;
        smoothSpeed = 0.28;
      }

      // SPIRIT GUNSLINGER: braced stance for charged shots + arm-extended pistol aim for every shooting state
      if (f.classObj && f.classObj.id === 'GUNNER') {
        if (poseState === 'SPECIAL_REPULSE' || poseState === 'HEAVY_LAUNCH') {
          // Braced, wide stance for the two charged shots
          target.bobY = -3;
          target.legL_hip = -0.5; target.legL_knee = 0.5;
          target.legR_hip = 0.55; target.legR_knee = 0.3;
        }
        const aimStates = ['ATTACK', 'ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH', 'ULTIMATE',
          'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3', 'AIR_FINISHER', 'CHASE_LEAP', 'DUNK_SLAM', 'SPECIAL_REPULSE'];
        if (aimStates.includes(poseState)) {
          const opp = gameState === 'FORGE' ? null : oppOf(f);
          const atTarget = opp && ['AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3', 'AIR_FINISHER', 'CHASE_LEAP', 'DUNK_SLAM'].includes(poseState);
          let dx, dy, dz;
          if (atTarget) {
            dx = opp.x - f.x; dy = opp.y - f.y; dz = (opp.z + 38) - (f.z + 50);
          } else {
            const a = (gameState !== 'FORGE' && f.gunAim !== undefined) ? f.gunAim : f.facing;
            dx = Math.cos(a) * 100; dy = Math.sin(a) * 100; dz = 0;
          }
          // The puppet is drawn side-on, so always aim forward: floor direction only tilts the arm slightly,
          // while real height difference (airborne targets) raises it fully.
          const floorDy = (dx + dy) * SIN30;
          const planar = Math.hypot((dx - dy) * COS30, floorDy) || 1;
          const phi = Math.atan2(floorDy * 0.3 - dz * Z_SCALE, planar);
          const kick = gunRecoil(f);
          target.spineLean = 0.06;
          target.chestTwist = 0.12;
          target.headPitch = Math.max(-0.35, Math.min(0.3, phi * 0.35));
          // Arm hangs along +y; rotate it onto the aim line (minus the spine lean it inherits)
          target.armFront_shoulder = phi - Math.PI / 2 - target.spineLean - kick * 0.18;
          target.armFront_elbow = -0.06 - kick * 0.22;
          target.wristAngle = Math.PI / 2 - 0.1 - kick * 0.4; // barrel in line with the forearm, kicks up on recoil
          target.armBack_shoulder = 0.5;
          target.armBack_elbow = -0.9;
          smoothSpeed = 0.5;
        } else if (poseState !== 'KO') {
          // Not shooting: "low ready" hold. Whatever the arm does (idle bob, run swing, dash), the wrist turns the
          // pistol so the barrel points forward and down instead of straight up like a sword.
          const LOW_READY = 0.55; // barrel angle below horizontal (radians)
          target.wristAngle = LOW_READY - (target.armFront_shoulder + target.armFront_elbow + (target.spineLean || 0));
        }
      }

      // Exponentially interpolate every joint for silky-smooth transitions
      for (const k in target) {
        r[k] = lerpAngle(r[k], target[k], smoothSpeed);
      }
    }
    // Color utility for authentic 2-tone & 3-tone anime cel-shading
    function shadeHexColor(hex, percent) {
      if (!hex || hex[0] !== '#' || hex.length < 7) return hex || '#1e192b';
      let r = parseInt(hex.slice(1, 3), 16);
      let g = parseInt(hex.slice(3, 5), 16);
      let b = parseInt(hex.slice(5, 7), 16);
      r = Math.min(255, Math.max(0, Math.round(r * (1 + percent))));
      g = Math.min(255, Math.max(0, Math.round(g * (1 + percent))));
      b = Math.min(255, Math.max(0, Math.round(b * (1 + percent))));
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }

    const _fx = { c: document.createElement('canvas'), p1: null, p2: null };
    function _hatch(dir) {
      const k = document.createElement('canvas'); k.width = k.height = 5;
      const q = k.getContext('2d');
      q.strokeStyle = 'rgba(14,6,28,1)'; q.lineWidth = 0.7;
      q.beginPath();
      if (dir) { q.moveTo(0, 5); q.lineTo(5, 0); } else { q.moveTo(0, 0); q.lineTo(5, 5); }
      q.stroke();
      return q.createPattern(k, 'repeat');
    }
    // Detail pass: renders the rig offscreen, adds form shading, rim light, ink hatching and a bold ink outline
    function drawDonghuaFighter(ctx, f, screenX, screenY, scale = 1.0, isGhost = false) {
      if (isGhost) { drawDonghuaFighterRaw(ctx, f, screenX, screenY, scale, true); return; }
      const ss = GFX.supersample; // Supersampling for silky anti-aliased lineart (1.45 on High; lower on slow machines)
      const W = Math.ceil(340 * scale * ss), H = Math.ceil(290 * scale * ss);
      const ox = Math.round(170 * scale * ss), oy = Math.round(215 * scale * ss);
      // Each fighter has its own scratch canvases, so the browser never has to finish one fighter before starting the next
      const buf = f._fxBuf || (f._fxBuf = { c: document.createElement('canvas') });
      const c = buf.c;
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.clearRect(0, 0, W, H);
      _gunMuzzleCapture = f.classObj && f.classObj.id === 'GUNNER' ? { bx: null, by: null } : null;
      // Outfit back layer (wings, halo glow) goes in its own canvas: behind the body, outside the rim-light tint
      // and the ink-outline silhouette (which would turn white feathers beige and show through soft glows)
      const XOB = cfg0Back(f);
      _skipBackLayer = !!XOB;
      drawDonghuaFighterRaw(g, f, ox, oy, scale * ss, false);
      _skipBackLayer = false;
      let backC = null;
      if (XOB) {
        backC = buf.back || (buf.back = document.createElement('canvas'));
        if (backC.width !== W || backC.height !== H) { backC.width = W; backC.height = H; }
        const bg = backC.getContext('2d');
        bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, W, H);
        bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
        drawOutfitBackLayer(bg, f, XOB, ox, oy, scale * ss);
      }
      if (_gunMuzzleCapture && _gunMuzzleCapture.bx !== null && gameState !== 'FORGE') {
        f.muzzleOff = { dx: (_gunMuzzleCapture.bx - ox) / ss / scale, dy: (_gunMuzzleCapture.by - oy) / ss / scale };
      }
      _gunMuzzleCapture = null;
      const cfg = f.config, flip = f.renderFlip || 1;
      if (!_fx.p1) { _fx.p1 = _hatch(0); _fx.p2 = _hatch(1); }
      g.save();
      g.globalCompositeOperation = 'source-atop';
      let gr = g.createLinearGradient(0, oy - 200 * scale * ss, 0, oy + 40 * scale * ss);
      gr.addColorStop(0, 'rgba(255,255,255,0.14)');
      gr.addColorStop(0.45, 'rgba(255,255,255,0.02)');
      gr.addColorStop(1, 'rgba(12,6,28,0.28)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      gr = g.createLinearGradient(ox + flip * 10 * scale * ss, 0, ox + flip * 34 * scale * ss, 0);
      gr.addColorStop(0, cfg.glowColor + '00'); gr.addColorStop(1, cfg.glowColor + '5c');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      gr = g.createLinearGradient(ox - flip * 10 * scale * ss, 0, ox - flip * 32 * scale * ss, 0);
      gr.addColorStop(0, cfg.trimColor + '00'); gr.addColorStop(1, cfg.trimColor + '3d');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalAlpha = 0.065; g.fillStyle = _fx.p1; g.fillRect(0, 0, W, H);
      g.globalAlpha = 0.055; g.fillStyle = _fx.p2; g.fillRect(0, oy - 70 * scale * ss, W, H);
      g.restore();
      // Ink outline: 8 offset copies with a near-sharp dark shadow + the fighter on top (original look).
      // Graphics quality (js/14-main-loop.js) can reduce this to 4 copies on slow machines.
      // KO: the body topples over and fades (death animation).
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const dw = W / ss, dh = H / ss;
      const o = Math.min(2.4, 1.05 + scale * 0.38), d = o * 0.72;
      let px = screenX - ox / ss, py = screenY - oy / ss;
      if (f.state === 'KO' && gameState !== 'FORGE') {
        const t = f.stateTimer || 0;
        const fall = Math.min(1, t / 26);
        const ease = 1 - Math.pow(1 - fall, 3);
        const bounce = fall >= 1 ? Math.sin(Math.min(1, (t - 26) / 10) * Math.PI) * 0.06 * Math.max(0, 1 - (t - 26) / 10) : 0;
        ctx.translate(screenX, screenY);
        ctx.rotate(-(f.renderFlip || 1) * (ease * 1.45 - bounce)); // falls over backwards, settles with a small bounce
        ctx.translate(-screenX, -screenY);
        ctx.globalAlpha *= t > 70 ? Math.max(0.45, 1 - (t - 70) / 90) : 1; // then fades to a translucent body
      }
      if (backC) ctx.drawImage(backC, 0, 0, W, H, px, py, dw, dh);
      const outline = GFX.outlineCopies === 4 ? [[o,0],[-o,0],[0,o],[0,-o]] : [[o,0],[-o,0],[0,o],[0,-o],[d,d],[-d,-d],[d,-d],[-d,d]];
      if (GFX.shadowOutline) {
        // original method: shadowed copies (cheap in software rendering, very expensive on GPU-accelerated canvases)
        ctx.shadowColor = '#140d1e'; ctx.shadowBlur = 0.4;
        for (const s of outline) {
          ctx.shadowOffsetX = s[0]; ctx.shadowOffsetY = s[1];
          ctx.drawImage(c, 0, 0, W, H, px, py, dw, dh);
        }
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
      } else {
        // GPU-friendly: tint the fighter into an ink silhouette once, stamp it at the outline offsets (no shadows/filters)
        const sil = buf.sil || (buf.sil = document.createElement('canvas'));
        if (sil.width !== W || sil.height !== H) { sil.width = W; sil.height = H; }
        const sg = sil.getContext('2d');
        sg.setTransform(1, 0, 0, 1, 0, 0);
        sg.globalCompositeOperation = 'copy';
        sg.drawImage(c, 0, 0);
        sg.globalCompositeOperation = 'source-in';
        sg.fillStyle = '#140d1e';
        sg.fillRect(0, 0, W, H);
        sg.globalCompositeOperation = 'source-over';
        for (const s of outline) ctx.drawImage(sil, 0, 0, W, H, px + s[0], py + s[1], dw, dh);
      }
      ctx.drawImage(c, 0, 0, W, H, px, py, dw, dh);
      ctx.restore();
    }

    // Outfit back layer drawn separately (see drawDonghuaFighter): wings in the spine frame, halo glow in the head frame
    let _skipBackLayer = false;
    function cfg0Back(f) {
      if (!f.config || typeof extraOutfit !== 'function') return null;
      const XO = extraOutfit(f.config, f.config.gender === 'FEMALE');
      return XO && (XO.back || XO.headGlow) ? XO : null;
    }
    function drawOutfitBackLayer(ctx, f, XO, sx, sy, scale) {
      const r = f.rig, cfg = f.config, ink = '#1b1424';
      ctx.save();
      ctx.translate(sx, sy); ctx.scale(scale, scale);
      if (f.iframeTimer > 0) ctx.globalAlpha = 0.68 + Math.sin(f.animTime * 0.8) * 0.18;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.scale(f.renderFlip || 1, 1);
      ctx.translate(r.hipSwayX, r.bobY);
      if (r.pelvisTilt) { ctx.translate(0, -18); ctx.rotate(r.pelvisTilt); ctx.translate(0, 18); }
      const bv = bodyV2For(cfg, false), BO = bodyV2Offsets(bv);
      ctx.translate(0, -BO.dLeg);
      ctx.translate(0, -34); ctx.rotate(r.spineLean); ctx.translate(0, 34);
      ctx.translate(0, -BO.dTop);
      if (XO.back) { ctx.save(); XO.back(ctx, cfg, r, f.animTime, ink, f); ctx.restore(); }
      if (XO.headGlow) { ctx.translate(1.2 + r.chestTwist * 1.4, -74.0 + BO.dHead); ctx.rotate(r.headPitch); if (bv) ctx.scale(bv.H, bv.H); XO.headGlow(ctx, cfg, f.animTime); }
      ctx.restore();
    }

    let _gunMuzzleCapture = null; // set while a Gunner is drawn: receives the pistol muzzle position (see 12d)
    const HAIR_SHOULDER_Y = 13; // head-local y of the shoulder line (head centre -74, shoulders about -61 in body space)
    function drawDonghuaFighterRaw(ctx, f, screenX, screenY, scale = 1.0, isGhost = false) {
      ctx.save();
      ctx.translate(screenX, screenY);
      ctx.scale(scale, scale);

      if (isGhost) {
        ctx.globalAlpha = 0.32;
      } else if (f.iframeTimer > 0) {
        // Subtle translucent cyan-white phase shimmer during 0.3s Dash i-frames
        ctx.globalAlpha = 0.68 + Math.sin(f.animTime * 0.8) * 0.18;
      }

      const cfg = f.config;
      const isFemale = cfg.gender === 'FEMALE';
      const r = f.rig;
      const bv = bodyV2For(cfg, isGhost), BO = bodyV2Offsets(bv); // BODY V2 proportions (12n), null = classic
      _bv = bv; _ov2Cfg = bv ? cfg : null;
      _artMaleDraw = !isFemale && !isGhost;   // art-upgrade passes (see 12n), per gender
      _artFemaleDraw = isFemale && !isGhost;

      // Crisp 2D Anime Lineart Color & Round Stroke Joins (Matches Reference Sheet)
      const inkLine = '#1b1424';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Determine facing orientation in isometric screen space with hysteresis so it never jitters
      const isoDirX = Math.cos(f.facing) - Math.sin(f.facing);
      if (isoDirX < -0.14) f.renderFlip = -1;
      else if (isoDirX > 0.14) f.renderFlip = 1;
      const flipX = f.renderFlip || 1;

      const poseState = gameState === 'FORGE' ? forgePose : ultPoseState(f);

      ctx.scale(flipX, 1);
      ctx.translate(r.hipSwayX, r.bobY);
      if (r.pelvisTilt) {
        ctx.translate(0, -18);
        ctx.rotate(r.pelvisTilt);
        ctx.translate(0, 18);
      }
      if (BO.dLeg) ctx.translate(0, -BO.dLeg); // longer legs (BODY V2): the whole body sits higher, feet stay on the ground

      // Authentic Anime Cel-Shaded Skin Palette derived from customizable skinColor
      const baseSkinHex = cfg.skinColor || (isFemale ? '#ffefe8' : '#f7dac8');
      const skin = {
        base: baseSkinHex,
        shadow: shadeHexColor(baseSkinHex, -0.14),
        deep: shadeHexColor(baseSkinHex, -0.28),
        spec: '#ffffff',
        blush: isFemale ? 'rgba(244, 114, 182, 0.25)' : 'rgba(225, 29, 72, 0.12)'
      };

      const headX = 1.2 + r.chestTwist * 1.4;
      const headY = -74.0 - BO.dTop + BO.dHead;
      const headS = bv ? bv.H : 1;
      const hairClipY = (HAIR_SHOULDER_Y + BO.dHead) / headS; // shoulder line in (scaled) head-local units

      // 0. OUTFIT BACK LAYER (e.g. wings, js/12x) behind everything, in the spine frame
      const XOL = extraOutfit(cfg, isFemale);
      if (XOL && XOL.back && !_skipBackLayer) {
        ctx.save();
        ctx.translate(0, -34); ctx.rotate(r.spineLean); ctx.translate(0, 34);
        if (BO.dTop) ctx.translate(0, -BO.dTop);
        XOL.back(ctx, cfg, r, f.animTime, inkLine, f);
        ctx.restore();
      }

      // 1. BACK FLOWING HAIR TAILS (Anchored in unified Head-Local coordinates so it never detaches!)
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(r.spineLean);
      ctx.translate(0, 34);
      ctx.translate(headX, headY);
      ctx.rotate(r.headPitch * 0.55);
      if (bv) ctx.scale(headS, headS);
      drawHairLayer(ctx, cfg, f.hairSway, f.animTime, 'BACK', inkLine);
      ctx.restore();
      // Long front locks below the shoulder line hang BEHIND the body (otherwise they end up sandwiched between
      // the near arm and the torso); the part above the shoulders is drawn with the face as usual (5C)
      ctx.save();
      ctx.translate(0, -34); ctx.rotate(r.spineLean); ctx.translate(0, 34);
      ctx.translate(headX, headY); ctx.rotate(r.headPitch);
      if (bv) ctx.scale(headS, headS);
      ctx.beginPath(); ctx.rect(-200, hairClipY, 400, 400); ctx.clip();
      drawHairLayer(ctx, cfg, f.hairSway, f.animTime, 'FRONT', inkLine);
      ctx.restore();

      // 2. COAT-TAILS (For longcoat outfits) — BODY V2: hang from the waist, as long as the longer legs
      if (bv) { ctx.save(); ctx.translate(0, -32); ctx.scale(bv.Wl, bv.L); ctx.translate(0, 32); }
      drawCoatTails(ctx, cfg, f.hairSway, r.coatFlare, isFemale, inkLine);
      if (bv) ctx.restore();

      // 3. FAR / FRONT ARM (In 3/4 view, the arm on the far +X side sits behind the chest/bust)
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(r.spineLean);
      ctx.translate(0, 34);
      if (bv) { ctx.translate(0, -BO.dTop - 60); ctx.scale(bv.A, bv.A); ctx.translate(0, 60); }
      drawFarOffhandArm(ctx, cfg, isFemale, r, skin, inkLine);
      ctx.restore();

      // 4. ORGANIC SPINE-PUPPET LEGS (Curved Thighs, Gastrocnemius Calves, Stocking Highlights & Loafers/Boots)
      drawArticulatedLegs(ctx, cfg, isFemale, r, skin, inkLine);

      // 5. SPINE, 3/4 PROFILE TORSO, PLEATED SKIRT/HIP & HEAD HIERARCHY
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(r.spineLean);
      ctx.translate(0, 34);

      // 5A. NECK BASE (Anchored to torso collar so head pitch never disconnects the neck)
      if (bv) { ctx.save(); ctx.translate(0, -BO.dTop + 1.5); }
      drawNeckSegment(ctx, headX, -74.0, skin, inkLine);
      if (bv) ctx.restore();

      // 5B. 3/4 PROFILE TORSO & PLEATED SKIRT / BELT PIECE (Modeled after reference sheet!)
      ctx.save();
      if (bv) { ctx.translate(0, -34); ctx.scale(bv.Wt, bv.T); ctx.translate(0, 34); }
      ctx.scale(1 + r.chestBreath + r.chestTwist * 0.03, 1);
      drawSculptedTorso(ctx, cfg, isFemale, r, skin, inkLine);
      ctx.restore();

      // 5C. HEAD, 3/4 ANIME FACE & FRONT / SIDE-CURL HAIR LOCKS (Unified Head-Local Origin!)
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(r.headPitch);
      if (bv) ctx.scale(headS, headS);
      if (XOL && XOL.headBack) XOL.headBack(ctx, cfg, f.animTime, inkLine);   // e.g. back half of a halo (js/12x)
      if (!isFemale && cfg.hairId === 7 && typeof hairV2Ponytail === 'function' && _hairV2On()) hairV2Ponytail(ctx, f, cfg, headX, headY, r.headPitch + r.spineLean, inkLine); // HAIR V2 (12fb)
      drawMatureHeadAndFace(ctx, cfg, isFemale, f.blinkTimer < 0, poseState, skin, inkLine);
      ctx.save(); ctx.beginPath(); ctx.rect(-200, -400, 400, 400 + hairClipY); ctx.clip(); // above the shoulders only
      drawHairLayer(ctx, cfg, f.hairSway, f.animTime, 'FRONT', inkLine);
      ctx.restore();
      if (XOL && XOL.headFront) XOL.headFront(ctx, cfg, f.animTime, inkLine); // front half of the halo
      ctx.restore();

      // 5D. NEAR / FOREGROUND WEAPON ARM (With Red/Gold Pauldron, Sleeve Cuff Buttons & Hand)
      if (bv) { ctx.save(); ctx.translate(0, -BO.dTop - 60); ctx.scale(bv.A, bv.A); ctx.translate(0, 60); }
      drawWeaponAndFrontArm(ctx, cfg, f.classObj.id, isFemale, r, f.animTime, skin, inkLine, f.activeSlash);
      if (bv) ctx.restore();
      if (typeof drawWhipDrape === 'function') drawWhipDrape(ctx); // idle pose: whip over the shoulder (12d)

      ctx.restore(); // End Spine hierarchy
      _bv = null; _ov2Cfg = null;

      // 6. SAKUGA CRESCENT INK-WASH SLASH SMEAR
      if (f.activeSlash && !isGhost) {
        drawSakugaSlashSmear(ctx, f.activeSlash, cfg.glowColor, cfg.trimColor);
      }

      // 7. GUARD / PARRY ENERGY BARRIER
      if ((poseState === 'GUARD' || poseState === 'PARRY' || poseState === 'PARRY_SUCCESS') && !isGhost) {
        ctx.save();
        const shieldGrad = ctx.createRadialGradient(14, -44, 6, 14, -44, 52);
        shieldGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
        shieldGrad.addColorStop(0.7, cfg.glowColor + '55');
        shieldGrad.addColorStop(1, cfg.glowColor + '00');
        ctx.fillStyle = shieldGrad;
        ctx.beginPath();
        ctx.ellipse(14, -44, 38, 52, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = poseState === 'PARRY_SUCCESS' ? '#f5c542' : cfg.glowColor;
        ctx.lineWidth = poseState === 'PARRY_SUCCESS' ? 3.2 : 1.8;
        ctx.beginPath();
        ctx.ellipse(14, -44, 34, 48, 0, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.restore();
      }

      // 8. TITAN BERSERKER 40% HP SHIELD AURA
      if (f.shieldHp > 0 && !isGhost) {
        ctx.save();
        const sPulse = Math.sin(f.animTime * 0.12) * 2.5;
        const aegisGrad = ctx.createRadialGradient(0, -42, 10, 0, -42, 46 + sPulse);
        aegisGrad.addColorStop(0, 'rgba(245, 197, 66, 0.04)');
        aegisGrad.addColorStop(0.75, 'rgba(245, 197, 66, 0.26)');
        aegisGrad.addColorStop(1, 'rgba(245, 197, 66, 0.0)');
        ctx.fillStyle = aegisGrad;
        ctx.beginPath();
        ctx.ellipse(0, -42, 36 + sPulse * 0.5, 48 + sPulse, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.ellipse(0, -42, 34 + sPulse * 0.4, 46 + sPulse * 0.8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8B. ONMYO MYSTIC 0.5s HOMING ORB WINDUP CHARGE SPHERE
      if (f.state === 'SPECIAL_ORB' && f.stateTimer < 30 && !isGhost) {
        ctx.save();
        const chargeProg = f.stateTimer / 30;
        const rCharge = 6 + chargeProg * 16;
        ctx.translate(18, -46);
        const chargeGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rCharge * 1.4);
        chargeGrad.addColorStop(0, '#ffffff');
        chargeGrad.addColorStop(0.5, cfg.glowColor);
        chargeGrad.addColorStop(1, 'rgba(192, 132, 252, 0)');
        ctx.fillStyle = chargeGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rCharge * 1.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(f.animTime * 0.22);
        ctx.strokeStyle = cfg.trimColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, rCharge, rCharge * 0.42, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. ONMYO MYSTIC 1.25s STUN HALO RINGS ABOVE HEAD
      if (f.isStunned && f.state === 'HITSTUN' && !isGhost) {
        ctx.save();
        ctx.translate(0, -100);
        ctx.scale(1, 0.45);
        ctx.rotate(f.animTime * 0.18);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
        for (let s = 0; s < 3; s++) {
          const ang = (s * Math.PI * 2) / 3;
          ctx.fillStyle = '#f5c542';
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 18, Math.sin(ang) * 18, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }

