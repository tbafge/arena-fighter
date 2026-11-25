    // ============================================================================
    // 5. FIGHTER ENTITY & SONIC BATTLE COMBAT STATE MACHINE
    // ============================================================================
    const BASE_HP = 2000;      // base max HP (doubled from 1000); perks add on top
    // Endless boons (js/13m): stacks per boon id on f.boons; 0 outside Endless
    function boonCount(f, id) { return (f && f.boons && f.boons[id]) || 0; }
    // Base move speed / damage / attack speed from class + perk (+ Endless boons). Everything that drops a temporary
    // buff back to normal calls this, so boons are never lost.
    function fighterBaseStats(f) {
      f.moveSpeed = 5.4 * f.classObj.speedMult * f.perkObj.spdBonus * (1 + 0.08 * boonCount(f, 'SWIFT'));
      f.dmgScale = f.classObj.dmgMult * f.perkObj.dmgBonus * (1 + 0.10 * boonCount(f, 'POWER'));
      f.atkSpeed = (f.classObj.atkSpeed || 1) * (1 + 0.10 * boonCount(f, 'HASTE'));
    }
    class Fighter {
      constructor(slot, config) {
        this.slot = slot; // 0 = player, 1 = opponent (AI bot or training dummy), 2 = ally (2v2), 3 = 2nd opponent (2v2)
        this.team = slot % 2; // team 0 = you (+ ally), team 1 = opponents
        this.target = null;   // current enemy (see js/05b-teams.js)
        this.applyConfig(config);
        this.roundsWon = 0;
        this.resetForRound();
      }

      applyConfig(config) {
        this.config = { ...config };
        this.name = config.name || ['LONG CHEN', 'YUE CHAN', 'ALLY', 'RIVAL'][this.slot] || 'FIGHTER';
        this.gender = config.gender;
        this.classObj = CLASSES.find(c => c.id === config.classId) || CLASSES[0];
        this.perkObj = PERKS.find(p => p.id === config.perkId) || PERKS[0];
        this.maxHp = Math.round(BASE_HP * (this.classObj.hpMult || 1)) + this.perkObj.hpBonus;
        this.boons = {};
        fighterBaseStats(this);
      }

      resetForRound() {
        this.clericRevived = false; // Cleric ult revive: once per ally per round
        this.clericChannelOn = false; this.clericChannel = 0; // Cleric Q prayer channel
        const SPAWNS = [[-240, 200], [240, -200], [-430, -60], [430, 60]];
        const sp = SPAWNS[this.slot] || [0, 0]; // PvE shapes use slots past 3 (placed by 13d)
        this.x = sp[0];
        this.y = sp[1];
        this.target = null;
        this.aiRetarget = 0;
        this.z = 0;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.facing = (typeof isFFA !== 'undefined' && isFFA) ? Math.atan2(-this.y, -this.x) : (this.team === 0 ? -Math.PI / 4 : (3 * Math.PI) / 4);

        this.hp = this.maxHp;
        this.displayDamageHp = this.maxHp;
        this.spirit = 0; // 0..100 — Ultimate meter, full (100) = Ultimate [R] ready
        this.ultPassiveTick = 0;

        // Ultimates (js/08c-ultimates.js)
        this.stunSpentOnLanding = false;
        this.hitStop = 0; // personal freeze frames (see js/06)
        this.ultActive = false;
        this.ultArmor = false;
        this.ultArmorSnap = null;
        this.ultRecastTimer = 0;   // Onmyo: free recast window
        this.atkAcc = 0; this.prevStateTimer = 0; // attack-speed swing clock (11)
        this.fanUltMarks = [];     // Fan: slots Gale Scar hit (the recast's vortex pulls them)
        this.ultMageTimer = 0;     // Mage: Astral Ascension buff
        this.reaperEmpowered = 0;  // Reaper: Harvest Moon (7s)
        this.titanRegen = 0;       // Titan: Rebirth regeneration (10s)
        this.titanRegenTick = 0;
        this.reaperFloat = 0;      // floating after a Reaper launch while Harvest Moon is up
        this.reaperFloatCount = 0;
        this.reaperFloatOwner = null;
        this.reaperFloatAge = 0;
        this.reaperFloatTotal = 0;
        this.reaperSlammed = false;
        this.reapTarget = null;
        this.ultLastState = null;
        this.whipHookedOpp = false;
        if (this.classObj) {       // drop any leftover buff stats
          fighterBaseStats(this);
        }

        // State machine: IDLE, MOVE, DASH, ATTACK1, ATTACK2, ATTACK3, HEAVY_LAUNCH, CHASE_LEAP, DUNK_SLAM, GUARD, PARRY_SUCCESS, HITSTUN, LAUNCHED, WALL_SPLAT, GROUND_BOUNCE, KO
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.stateDuration = 0;

        // Combo & Input buffering during Hit-Stop
        this.comboStep = 0;
        this.bufferedAction = null;
        this.hasHitCurrentSwing = false;
        this.hasHealedCurrentSwing = false;
        this.comboCounter = 0;
        this.comboDamage = 0;
        this.comboResetTimer = 0;

        // Sonic Battle Chase & Wall Tech mechanics
        this.chaseWindowTimer = 0; // Active on attacker when enemy is launched
        this.pendingSkyChase = 0;  // Delays Chase proc until enemy is lifted high in the air by Hammer Slam
        this.bufferedSkyChase = false;
        this.inChaseFollowup = false; // Locks post-chase state so ONLY Dunk Attack can be triggered
        this.skyLaunched = false;  // True when lifted vertically by Hammer Ground Slam
        this.heldByOrbChase = false; // True when telekinetically suspended in mid-air by Onmyo Mystic's Chase
        this.orbSlammed = false;     // True when being slammed into the floor by Onmyo Mystic's Aim Attack
        this.boundByMageSigil = false; // True when locked in mid-air by Astral Archmage's Star-Bind Chase
        this.mageSlammed = false;      // True when being driven into the floor by Astral Archmage's Extinction Starfall Dunk
        this.heldByGunfire = false;    // True when pinned in mid-air by the Spirit Gunslinger's suppressing fire
        this.gunSlammed = false;
        this.repulseGrace = 0;         // Frames of protection from the Gunslinger after being Repulsed (no follow-up launch)       // True when being blasted into the floor by the Gunslinger's explosive round
        this.wallTechWindow = 0;   // Active on victim right around wall collision
        this.jumpsLeft = 2;
        this.dashCooldown = 0;
        this.iframeTimer = 0;      // 0.3s (18 frames) i-frames on Dash/Dodge
        this.wakeUpIframes = false; // set by an Air Finisher: i-frames when getting back up
        this.comboBreakCooldown = 0; // 12 seconds (720 frames at 60fps)
        this.specialCooldown = 0;    // Class Q Special Ability cooldown
        this.zCooldown = 0; this.zRecast = 0; this.zCarry = -1; this.iaidoUsed = false; // Z skill (08g)
        this.slowTimer = 0; this.blindTimer = 0;                                       // Gravity slow / Smite blind
        this.shieldHp = 0;           // Titan Berserker 30% HP Shield
        this.shieldTimer = 0;        // 8 seconds (480 frames) shield duration
        this.maxShieldHp = Math.round(this.maxHp * 0.30);
        this.isStunned = false;      // True when stunned by Onmyo Mystic's Ranged Stun Orb
        this.stunTimer = 0;          // Uncleansable stun timer (75 frames = 1.25s)
        this.dummyResetTimer = 0;    // Timer to return Training Dummy to spawn position
        this.pulledByWhip = false;   // True while being reeled in by Serpent Lasher's Q Whip Pull
        this.whipPullTargetX = 0;
        this.whipPullTargetY = 0;

        // Animation & Rig Physics
        this.animTime = simRand() * 100;
        this.blinkTimer = 120 + Math.floor(fxRand() * 140);
        this.hairSway = 0;
        this.hairVel = 0;
        this.renderFlip = this.team === 0 ? 1 : -1;
        this.afterimages = [];
        this.activeSlash = null;

        // Smooth Spring-Interpolated Joint Kinematics State (eliminates rigid snapping)
        this.rig = {
          bobY: 0,
          hipSwayX: 0,
          pelvisTilt: 0,
          spineLean: 0,
          chestTwist: 0,
          chestBreath: 0,
          headPitch: 0,
          headTilt: 0,
          legL_hip: 0,
          legL_knee: 0,
          legL_ankle: 0,
          legR_hip: 0,
          legR_knee: 0,
          legR_ankle: 0,
          armBack_shoulder: 0.25,
          armBack_elbow: -0.45,
          armFront_shoulder: -0.25,
          armFront_elbow: -0.55,
          wristAngle: 0,
          coatFlare: 0
        };
      }

      get isAirborne() {
        return this.z > 2;
      }
    }
